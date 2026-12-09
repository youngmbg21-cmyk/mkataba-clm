#!/usr/bin/env node
/* THE BETA TEST, PLAYED BY CLAUDE (owner, 1 Dec 2026: "i want claude to do the testing",
   on GitHub, with the real Jambo, the top three kinds of user first).

   A MEASURING INSTRUMENT, NOT A TEST: it never fails a run. It starts HaTi with a realistic
   company (test/nav-world.js plus one contract under negotiation), then hands the browser to
   Claude, who plays one kind of user at a time. Each step Claude sees what that person would
   see — a picture of the screen with every pressable thing numbered — and chooses ONE thing to
   do: press, type, scroll, a key, or say the task is done (or that they give up). Nothing in
   this script knows the way: Claude finds it, as a person would, by clicking or by asking Jambo.

   Counted for every task: presses, typing, questions asked of Jambo, steps, seconds, errors on
   the page, whether HaTi agrees the task was done (where that can be read), and the tester's
   own words on what was hard and one idea to make it easier. Written to report.md and
   report.json (+ a picture of where each task ended) in BETA_OUT.

   NEEDS a Claude key: ANTHROPIC_API_KEY (GitHub: the repository secret of the same name). Without
   one it says so in the report and stops — it never pretends. Jambo answers for real with the
   same key (owner's choice), so a run spends a little AI credit.

     ANTHROPIC_API_KEY=… node test/chromium/_audit/beta-test.js
     BETA_ONLY=first|manager|theirs   one kind of user
     BETA_STEPS=25                    most steps a task may take before it counts as stuck */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati } = require('../../helpers');
const { seedNavWorld, SUPPLY_BODY } = require('../../nav-world');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const KEY = process.env.ANTHROPIC_API_KEY || process.env.HATI_ANTHROPIC_API_KEY || '';
const AI_BASE = String(process.env.BETA_AI_BASE || 'https://api.anthropic.com').replace(/\/+$/, '');
const MODEL = process.env.BETA_MODEL || 'claude-opus-5-5';
const OUT = process.env.BETA_OUT || path.join(os.tmpdir(), 'hati-beta');
const ONLY = process.env.BETA_ONLY || '';
const MAX_STEPS = Number(process.env.BETA_STEPS) || 25;
const VIEW = { width: 1440, height: 780 };   // the owner's first screen

fs.mkdirSync(OUT, { recursive: true });

/* ---------- the company the testers work in ---------- */
const MILK_BODY = SUPPLY_BODY
  .replace('REFINED SUGAR SUPPLY AGREEMENT', 'MILK SUPPLY AGREEMENT')
  .replace(/Kalimo Sugar/g, 'Nandi Dairy')
  .replace('refined sugar', 'fresh milk')
  .replace('Sugar that does not', 'Milk that does not');
const MILK = { id: 'MK-BT1', name: 'Milk Supply Agreement', counterparty: 'Nandi Dairy' };

async function seedBetaWorld(h){
  const W = await seedNavWorld(h);
  const { fixtureContract, putFixture } = require('../../helpers');
  const c = Object.assign(fixtureContract(MILK.id, MILK.name, MILK.counterparty, 'proc', 36000000, 'Under Review', MILK_BODY),
    { type: 'Supply agreement', counterpartyEmail: 'erik@nandi.example' });
  await putFixture(h, W.admin, c);
  /* the link the other side opens, made as the other browser checks make it */
  const share = await W.admin.json('/api/shares', { method: 'POST', body: { durable: true, channel: 'link', purpose: 'negotiate',
    recipient: { name: 'Erik Kiprop', email: 'erik@nandi.example' },
    payload: { v: 1, kind: 'hati-share', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(), docHash: 'h1',
      purpose: 'negotiate', purposeChosen: 'negotiate',
      contract: { id: MILK.id, name: MILK.name, counterparty: MILK.counterparty, fields: {}, redlineText: MILK_BODY, format: 'text', docText: MILK_BODY, versions: [] } } } });
  return Object.assign(W, { shareToken: share && share.token });
}

/* ---------- the three kinds of user, and what each is asked to do ----------
   `check` (optional) is read inside HaTi after the tester says "done": HaTi's own answer to
   "did it happen?". Where none is written, the report says "not checked", never "yes". */
const PERSONAS = [
  { key: 'first', name: 'Grace — first day at work',
    who: 'You are Grace Wanjiru, a lawyer at Highland Corporate Ltd. Today is your first day and you have NEVER used HaTi before. Nobody trained you. Your email is grace@example.co.ke; the temporary password an admin gave you is temporary-pass-1. If HaTi asks you to choose your own password, choose graces-own-pass-7. Behave like a real newcomer: read what is on the screen, and use the assistant (Jambo) if a real newcomer would.',
    start: 'login',
    tasks: [
      { id: 'A1', goal: 'Sign in and get your account ready so you can start working.',
        check: () => !!(window.currentUser && currentUser()) },
      { id: 'A2', goal: 'Find out what HaTi thinks you should do first today.' },
      { id: 'A3', goal: 'Open the Refined Sugar Supply contract with Kalimo Sugar.',
        check: () => typeof deskKeyNow === 'function' && deskKeyNow() === 'c:MK-A1' },
      { id: 'A4', goal: 'Find out how to upload a new contract from your computer. Get as far as the place where you would choose the file, but do NOT upload anything.' },
      { id: 'A5', goal: 'Find out which contracts end before the end of this quarter. Say their names when you are done.' },
    ] },
  { key: 'manager', name: 'Amina — contract manager',
    who: 'You are Amina Otieno, the contract manager (and admin) at Highland Corporate Ltd. You use HaTi every week and know roughly what it does, but you are busy and want the quickest way. You are already signed in.',
    start: 'admin',
    tasks: [
      { id: 'B1', goal: 'Open the Milk Supply Agreement with Nandi Dairy and find the clause about payment.',
        check: () => typeof deskKeyNow === 'function' && deskKeyNow() === 'c:MK-BT1' },
      { id: 'B2', goal: 'In the Milk Supply Agreement, change the payment clause so the buyer pays within 45 days instead of 30, and save that change.',
        check: () => { const c = typeof getContract === 'function' && getContract('MK-BT1'); return !!(c && /45|forty-five/i.test(JSON.stringify(c.changes || []))); } },
      { id: 'B3', goal: 'Find the duty "Deposit payment to Kalimo" and mark it as done.',
        check: () => { const c = typeof getContract === 'function' && getContract('MK-A1'); const o = c && (c.obligations || []).find(x => x.id === 'ob-dep'); return !!(o && /done|met|complete/i.test(String(o.status))); } },
      { id: 'B4', goal: 'Ask Jambo which contracts need your attention this week, then open the one that is most urgent.' },
      { id: 'B5', goal: 'Send the Milk Supply Agreement to Nandi Dairy (Erik Kiprop, erik@nandi.example) so they can review your change.' },
    ] },
  { key: 'theirs', name: 'Erik — the other side (Nandi Dairy)',
    who: 'You are Erik Kiprop at Nandi Dairy. Highland Corporate Ltd sent you a link to review their Milk Supply Agreement. You have never seen HaTi and you do not have an account; you only have this link. You are careful and a little impatient.',
    start: 'share',
    tasks: [
      { id: 'C1', goal: 'Read the contract you were sent and find the clause about payment.' },
      { id: 'C2', goal: 'You do not agree with the liability clause. Propose that liability is capped at twenty-four months of fees instead of twelve.' },
      { id: 'C3', goal: 'Send your proposed change back to Highland.' },
      { id: 'C4', goal: 'Leave a note for Highland asking when they want to sign.' },
    ] },
];

/* ---------- what the tester sees: every pressable thing, numbered ---------- */
function readScreen(){
  const SEL = 'button,a[href],[role=button],[role=tab],[role=menuitem],[role=option],[role=link],[role=checkbox],[role=switch],input:not([type=hidden]),textarea,select,[contenteditable=""],[contenteditable=true],summary';
  const W = window.innerWidth, H = window.innerHeight;
  const seen = [];
  for (const el of document.querySelectorAll('body *')){
    if (el.closest('#__bt_marks')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4 || r.bottom <= 0 || r.right <= 0 || r.top >= H || r.left >= W) continue;
    const isSel = el.matches(SEL);
    const cs = getComputedStyle(el);
    const ptr = !isSel && cs.cursor === 'pointer' && !(el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer');
    if (!isSel && !ptr) continue;
    if (cs.visibility === 'hidden' || Number(cs.opacity) === 0 || cs.pointerEvents === 'none' || el.closest('[inert]')) continue;
    const cx = Math.min(W - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(H - 1, Math.max(0, r.top + r.height / 2));
    const hit = document.elementFromPoint(cx, cy);
    if (!hit || !(hit === el || el.contains(hit) || hit.contains(el))) continue;
    seen.push(el);
  }
  /* a box inside a pressable row with the same words is one thing, not two: keep the inner one */
  const words = el => {
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable)
      return (el.getAttribute('aria-label') || el.placeholder || el.title || el.name || '').trim();
    return (el.getAttribute('aria-label') || el.innerText || el.title || el.value || '').replace(/\s+/g, ' ').trim();
  };
  const list = seen.filter(el => !seen.some(o => o !== el && el.contains(o) && words(o) === words(el))).slice(0, 140);
  window.__bt = list;
  const isField = el => /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable;
  const isJambo = el => isField(el) && (['igd-input', 'jl-q'].includes(el.id)
    || !!el.closest('#ig-dock, #ins-panel, #ai-panel, .jl-foot, .igd-foot, [class*="jb-"], [class*="jambo"]')
    || /jambo/i.test(el.placeholder || ''));
  const rows = list.map((el, i) => {
    const kind = el.tagName === 'SELECT' ? 'dropdown' : isField(el) ? 'text box' : el.matches('[role=tab]') ? 'tab' : el.tagName === 'A' ? 'link' : 'button';
    const val = isField(el) && el.tagName !== 'SELECT' ? String(el.value || el.innerText || '').trim().slice(0, 40) : '';
    return `${i + 1}. ${kind}${isJambo(el) ? ' [JAMBO BOX]' : ''}: "${words(el).slice(0, 80) || '(no words)'}"${val ? ` (holds: "${val}")` : ''}`;
  });
  /* the numbers drawn on the picture, taken off again once it is taken */
  const marks = document.createElement('div'); marks.id = '__bt_marks';
  marks.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647';
  list.forEach((el, i) => {
    const r = el.getBoundingClientRect(), b = document.createElement('div');
    b.textContent = String(i + 1);
    b.style.cssText = `position:fixed;left:${Math.max(0, r.left)}px;top:${Math.max(0, r.top)}px;font:bold 10px/12px sans-serif;background:#d40;color:#fff;padding:0 2px;border-radius:2px;outline:1px solid #d40`;
    marks.appendChild(b);
  });
  document.body.appendChild(marks);
  const where = [document.title, (window.state && state.view) ? 'page: ' + state.view : ''].filter(Boolean).join(' · ');
  return { rows, where, jambo: list.map((el, i) => isJambo(el) ? i + 1 : 0).filter(Boolean) };
}

/* ---------- Claude, the tester ---------- */
const ACTION_SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['see', 'action', 'target', 'text', 'enter', 'key', 'verdict', 'hard', 'idea'],
  properties: {
    see: { type: 'string', description: 'One short sentence: what you see and what you will do next.' },
    action: { type: 'string', enum: ['press', 'type', 'scroll_down', 'scroll_up', 'key', 'done', 'give_up'] },
    target: { type: 'integer', description: 'The number of the thing to press or type into; 0 when none.' },
    text: { type: 'string', description: 'What to type (action "type"); empty otherwise.' },
    enter: { type: 'boolean', description: 'Press Enter after typing.' },
    key: { type: 'string', description: 'For action "key": Escape, Tab, Enter, ArrowDown or ArrowUp. Empty otherwise.' },
    verdict: { type: 'string', description: 'Only with done or give_up: what you achieved, in plain words.' },
    hard: { type: 'string', description: 'Only with done or give_up: what was confusing or slow, as this person would say it.' },
    idea: { type: 'string', description: 'Only with done or give_up: one change to HaTi that would have made this easier.' },
  },
};

const SYSTEM = [
  'You are a beta tester for HaTi, a contract-management web app. You play one real person and try to finish one task at a time, only by looking at the screen like that person would.',
  'Each turn you get: a picture of the screen with small orange numbers on every pressable thing, the same list in words, and what you have done so far on this task.',
  'Choose exactly ONE next action. Press things by their number. To type, give the number of a text box. A box marked [JAMBO BOX] belongs to Jambo, HaTi\'s assistant, who understands plain words: use it whenever the person you play would rather ask than hunt.',
  'Stay in character: do not use knowledge of how HaTi is built, do not guess hidden pages, and do not change things the task did not ask for. If a pop-up asks you something, answer it the way this person would.',
  'Say "done" as soon as the task is finished and visible on screen. Say "give_up" if a real person would have given up by now (going round in circles, or nothing on screen helps).',
  'When you say done or give_up, fill verdict, hard and idea in short, plain English for a non-developer. Otherwise leave them empty.',
].join('\n');

let aiSpend = { in: 0, out: 0, calls: 0 };
async function claude(messages, { schema, maxTokens = 4000 } = {}){
  const body = { model: MODEL, max_tokens: maxTokens, system: SYSTEM, messages, output_config: { effort: 'medium' } };
  if (schema) body.output_config.format = { type: 'json_schema', schema };
  for (let attempt = 0; attempt < 3; attempt++){
    try {
      const r = await fetch(AI_BASE + '/v1/messages', { method: 'POST',
        headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 429 || r.status >= 500){ await new Promise(res => setTimeout(res, 4000 * (attempt + 1))); continue; }
      if (!r.ok) throw new Error('Claude said ' + r.status + ': ' + JSON.stringify(j.error || j).slice(0, 300));
      aiSpend.calls++; aiSpend.in += (j.usage && j.usage.input_tokens) || 0; aiSpend.out += (j.usage && j.usage.output_tokens) || 0;
      if (j.stop_reason === 'refusal') throw new Error('Claude declined this step');
      const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      return schema ? JSON.parse(text) : text;
    } catch (e){
      if (attempt === 2) throw e;
      await new Promise(res => setTimeout(res, 3000));
    }
  }
  throw new Error('Claude could not be reached');
}

/* ---------- the page settles: bounded, asking for the state, never a fixed pause ---------- */
async function settle(page){
  await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
  for (let i = 0; i < 100; i++){   // at most about 30 s while Jambo is still working
    const busy = await page.evaluate(() => !!((window.ai && ai.busy) || (window.intel && intel.busy) || document.querySelector('.jb-wait-row'))).catch(() => false);
    if (!busy) break;
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(500);
}
const lastJambo = page => page.evaluate(() => { const t = [...document.querySelectorAll('.jb-turn')].pop(); return t ? t.innerText.replace(/\s+/g, ' ').trim().slice(0, 400) : ''; }).catch(() => '');

/* ---------- one task, played ---------- */
async function playTask(page, persona, task, errors){
  const t0 = Date.now();
  const R = { id: task.id, goal: task.goal, presses: 0, typed: 0, jamboAsks: 0, scrolls: 0, keys: 0, steps: 0, trail: [], jamboSaid: [], errors: 0 };
  const errBefore = errors.length;
  const done = [];
  for (let step = 1; step <= MAX_STEPS; step++){
    R.steps = step;
    const scr = await page.evaluate(readScreen).catch(e => ({ rows: [], where: 'could not read the page: ' + e.message, jambo: [] }));
    const pic = await page.screenshot({ type: 'jpeg', quality: 70 }).catch(() => null);
    await page.evaluate(() => { const m = document.getElementById('__bt_marks'); if (m) m.remove(); }).catch(() => {});
    const content = [];
    if (pic) content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: pic.toString('base64') } });
    content.push({ type: 'text', text: [
      'WHO YOU ARE: ' + persona.who,
      'YOUR TASK: ' + task.goal,
      'WHERE YOU ARE: ' + (scr.where || '(unknown)'),
      'WHAT YOU HAVE DONE ON THIS TASK SO FAR:', done.length ? done.slice(-14).join('\n') : '(nothing yet)',
      'PRESSABLE THINGS ON SCREEN:', scr.rows.join('\n') || '(none found)',
      `This is step ${step} of at most ${MAX_STEPS}.`,
    ].join('\n') });
    let a;
    try { a = await claude([{ role: 'user', content }], { schema: ACTION_SCHEMA }); }
    catch (e){ R.result = 'tester error'; R.verdict = String(e.message || e); break; }
    const label = n => (scr.rows[n - 1] || '').replace(/^\d+\.\s*/, '');
    if (a.action === 'done' || a.action === 'give_up'){
      R.result = a.action === 'done' ? 'done' : 'gave up';
      Object.assign(R, { verdict: a.verdict, hard: a.hard, idea: a.idea });
      break;
    }
    let line = `step ${step}: `;
    try {
      if (a.action === 'press' || a.action === 'type'){
        const box = await page.evaluate(n => { const el = (window.__bt || [])[n - 1]; if (!el || !el.isConnected) return null; el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, tag: el.tagName, ce: el.isContentEditable }; }, a.target);
        if (!box){ line += `tried #${a.target} but it was gone`; done.push(line); R.trail.push(line); continue; }
        if (a.action === 'press' && box.tag === 'SELECT'){
          line += `opened the dropdown ${label(a.target)}`;
          await page.mouse.click(box.x, box.y);
        } else if (a.action === 'press'){
          await page.mouse.click(box.x, box.y); R.presses++;
          line += `pressed ${label(a.target)}`;
        } else {
          await page.mouse.click(box.x, box.y); R.presses++;
          if (!box.ce) await page.keyboard.press('ControlOrMeta+A').catch(() => {});
          await page.keyboard.type(String(a.text || ''), { delay: 8 });
          R.typed++;
          const isJambo = scr.jambo.includes(a.target);
          if (a.enter){ await page.keyboard.press('Enter'); if (isJambo) R.jamboAsks++; }
          line += `typed "${String(a.text).slice(0, 80)}" into ${label(a.target)}${a.enter ? ' and pressed Enter' : ''}`;
          if (isJambo && a.enter){ await settle(page); const said = await lastJambo(page); if (said) R.jamboSaid.push({ asked: a.text, said }); }
        }
      } else if (a.action === 'scroll_down' || a.action === 'scroll_up'){
        await page.mouse.move(VIEW.width / 2, VIEW.height / 2); await page.mouse.wheel(0, a.action === 'scroll_down' ? 500 : -500); R.scrolls++;
        line += a.action === 'scroll_down' ? 'scrolled down' : 'scrolled up';
      } else if (a.action === 'key'){
        await page.keyboard.press(a.key || 'Escape'); R.keys++;
        line += `pressed the ${a.key || 'Escape'} key`;
      }
    } catch (e){ line += ' — that did not work: ' + String(e.message || e).slice(0, 120); }
    await settle(page);
    line += ` (thinking: ${String(a.see || '').slice(0, 140)})`;
    done.push(line); R.trail.push(line);
  }
  if (!R.result){ R.result = 'stuck'; R.verdict = `Still not finished after ${MAX_STEPS} steps.`; }
  R.seconds = Math.round((Date.now() - t0) / 1000);
  R.errors = errors.length - errBefore;
  if (task.check) R.hatiAgrees = await page.evaluate(`(${task.check.toString()})()`).catch(() => null);
  await page.screenshot({ path: path.join(OUT, `${task.id}-end.png`) }).catch(() => {});
  console.log(`${task.id} ${R.result} — ${R.presses} presses, ${R.typed} typed, ${R.jamboAsks} Jambo, ${R.steps} steps, ${R.seconds}s`);
  return R;
}

/* ---------- the report, in plain words ---------- */
function reportMd(results, summary, note){
  const L = [];
  L.push('# HaTi beta test — played by Claude', '');
  /* which HaTi was tested, so two runs can be compared (GitHub gives the commit; a local run says so) */
  const sha = String(process.env.GITHUB_SHA || '').slice(0, 7), ref = String(process.env.GITHUB_REF_NAME || '');
  L.push(`Run on ${new Date().toISOString().slice(0, 10)}, screen ${VIEW.width}×${VIEW.height}, Jambo answering with real AI${sha ? `, HaTi at ${sha}${ref ? ` (${ref})` : ''}` : ', a local copy of HaTi'}.`, '');
  if (note) L.push('**' + note + '**', '');
  if (summary) L.push('## What to improve first', '', summary, '');
  for (const p of results){
    L.push(`## ${p.name}`, '');
    L.push('| Task | Result | Presses | Typed | Asked Jambo | Steps | Seconds | HaTi agrees |', '|---|---|---:|---:|---:|---:|---:|---|');
    for (const t of p.tasks)
      L.push(`| ${t.id} ${t.goal.replace(/\|/g, '/')} | ${t.result} | ${t.presses} | ${t.typed} | ${t.jamboAsks} | ${t.steps} | ${t.seconds} | ${t.hatiAgrees === undefined ? 'not checked' : t.hatiAgrees ? 'yes' : 'NO'} |`);
    L.push('');
    for (const t of p.tasks){
      L.push(`### ${t.id} — ${t.result}`, '');
      if (t.verdict) L.push('- **What happened:** ' + t.verdict);
      if (t.hard) L.push('- **What was hard:** ' + t.hard);
      if (t.idea) L.push('- **Idea:** ' + t.idea);
      if (t.errors) L.push(`- **Errors on the page:** ${t.errors}`);
      for (const j of t.jamboSaid) L.push(`- **Asked Jambo:** "${j.asked}" → "${j.said.slice(0, 200)}"`);
      L.push('', '<details><summary>Every step</summary>', '', ...t.trail.map(s => '- ' + s), '', '</details>', '');
    }
  }
  L.push(`_Tester used ${aiSpend.calls} Claude calls (${aiSpend.in} words-in tokens, ${aiSpend.out} out). Jambo's own AI use is on HaTi's spending page._`);
  return L.join('\n');
}

async function main(){
  if (!KEY){
    const note = 'Not run: there is no Claude key. On GitHub, add a repository secret named ANTHROPIC_API_KEY (Settings → Secrets and variables → Actions), then run "beta test" again.';
    fs.writeFileSync(path.join(OUT, 'report.md'), reportMd([], '', note));
    console.log(note);
    return;
  }
  const h = await startHati({ ANTHROPIC_BASE_URL: AI_BASE, ANTHROPIC_API_KEY: KEY, AI_RATE_DEEP: '5000', AI_RATE_LIGHT: '5000' });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const results = [];
  try {
    const W = await seedBetaWorld(h);
    for (const persona of PERSONAS){
      if (ONLY && ONLY !== persona.key) continue;
      const ctx = await browser.newContext({ viewport: VIEW });
      const page = await ctx.newPage();
      ctx.on('page', p => { if (p !== page) setTimeout(() => p.close().catch(() => {}), 50); });
      const errors = [];
      page.on('pageerror', e => errors.push(String(e && e.message || e)));
      if (persona.start === 'share'){
        await page.goto(h.base + '/#share=t:' + W.shareToken, { waitUntil: 'networkidle' });
      } else {
        await page.goto(h.base + '/', { waitUntil: 'networkidle' });
        if (persona.start === 'admin'){
          await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
          await page.waitForFunction(() => !!(window.currentUser && currentUser() && window.state && state.contracts && state.contracts.length), null, { timeout: 30000 }).catch(() => {});
        }
      }
      await settle(page);
      const P = { key: persona.key, name: persona.name, tasks: [] };
      for (const task of persona.tasks) P.tasks.push(await playTask(page, persona, task, errors));
      results.push(P);
      await ctx.close();
    }
    /* one plain summary over every tester's words */
    let summary = '';
    try {
      const words = results.map(p => p.name + ':\n' + p.tasks.map(t => `${t.id} (${t.result}, ${t.presses} presses, ${t.jamboAsks} Jambo): hard: ${t.hard || '-'}; idea: ${t.idea || '-'}`).join('\n')).join('\n\n');
      summary = await claude([{ role: 'user', content: 'These are beta testers\' results in HaTi. Write for the owner, who is not a developer: the five changes that would help most, most important first, each one short sentence saying what to change and which kind of user it helps. Then one sentence on how well Jambo did. Plain English, no technical words.\n\n' + words }], { maxTokens: 3000 });
    } catch (e){ summary = '(The summary could not be written: ' + e.message + ')'; }
    fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ results, aiSpend }, null, 2));
    fs.writeFileSync(path.join(OUT, 'report.md'), reportMd(results, summary));
    /* the whole report in the run's log too: the log is the one place it can always be read (owner, 1 Dec 2026) */
    console.log('\n===== BETA REPORT START =====\n' + reportMd(results, summary) + '\n===== BETA REPORT END =====');
    console.log('\nReport: ' + path.join(OUT, 'report.md'));
  } catch (e){
    console.log('The beta test stopped early: ' + (e.stack || e));
    fs.writeFileSync(path.join(OUT, 'report.md'), reportMd(results, '', 'The beta test stopped early: ' + String(e.message || e)));
  } finally {
    await browser.close().catch(() => {});
    await h.stop().catch(() => {});
  }
}

module.exports = { seedBetaWorld, PERSONAS, readScreen };
if (require.main === module) main();
