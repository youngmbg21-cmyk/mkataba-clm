/* DRAFT FROM A SENTENCE — driven where the reader stands
   ======================================================
   Owner-asked 9 Sep 2026: "start on 1. But I need this to be an option and
   not the default when you click on draft template."

   WHY THIS FILE EXISTS AND f270 IS NOT ENOUGH. f270 can ask what the reading
   returns and what the route answers; it cannot ask the four things that
   decide whether this works at all:
     · is the new row VISIBLE PIXELS in the menu, and is the first row still
       first and still the ordinary picker (the owner's own condition);
     · does a REAL press open the sentence screen;
     · does the fill screen ARRIVE PRE-FILLED — which is the whole feature,
       and is a value painted into an input rather than a fact in a variable;
     · does pressing Create through it make an ordinary contract.
   Every one of those is a journey, and jsdom lays nothing out.

   THE ANSWER IS SCRIPTED THROUGH THE REAL SERVER PATH, never staged as
   markup: the browser posts to /api/ai/draft, the route shapes the answer and
   drops what the chosen template does not ask for, and the screen reads what
   comes back. That is the path a customer takes.

   Screenshots land in test/chromium/shots/draft-from-a-sentence/.
   Run: node test/chromium/draft-from-a-sentence-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, startScriptedAi, seedWorkspace } = require('../helpers');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const OUT = path.join(__dirname, 'shots', 'draft-from-a-sentence');
fs.mkdirSync(OUT, { recursive: true });

let failures = 0;
const check = (ok, what, detail) => {
  console.log((ok ? '  ok  ' : '  FAIL') + ' — ' + what + (detail ? ` [${detail}]` : ''));
  if (!ok) failures++;
};

/* On screen, not merely in the markup — f180's rule. */
const visible = (page, sel) => page.evaluate(s => {
  const el = document.querySelector(s);
  if (!el) return false;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return false;
  for (let n = el; n && n !== document.body; n = n.parentElement){
    const st = getComputedStyle(n);
    if (st.display === 'none' || st.visibility === 'hidden' || n.hidden) return false;
  }
  return true;
}, sel);

const tool = input => [{ type: 'tool_use', id: 'tu_draft', name: 'draft_from_sentence', input }];

/* EVERY DRIVEN HALF IS GUARDED, so a build WITHOUT this feature reports its
   failures rather than timing out on a control that is not there. A probe
   that throws proves nothing — the file's own founding rule, and this one is
   run against the parent commit before it is trusted. */
async function press(page, sel, what){
  const there = await page.$(sel);
  if (!there){ check(false, what + ' — the control is not on the page', sel); return false; }
  await page.click(sel);
  return true;
}

(async () => {
  const ai = await startScriptedAi();
  const h = await startHati({ ANTHROPIC_BASE_URL: ai.base });
  await seedWorkspace(h);
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  await page.goto(h.base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.fill('#li-email', 'admin@example.co.ke');
  await page.fill('#li-pass', 'adminpassword1');
  await page.click('#li-go');
  await page.waitForTimeout(2400);

  /* ============ 1. THE + BUTTON — ONE SCREEN, EVERY DOOR ON IT ============
     RE-POINTED 21 Sep 2026: the four-row menu is retired for the New agreement
     pop-up (Young: "you have not implemented pop ups like this"). What this
     section pinned survives: "Draft from a template" is still the first thing
     a reader meets — the paper is on the screen — and the sentence box is an
     OPTION beside it, never the default: nothing is asked of Copilot until
     the reader types and presses Find. */
  await page.evaluate(() => window.setView('register'));
  await page.waitForTimeout(900);
  await page.evaluate(() => window.openNewMenu(document.querySelector('[data-page-new]')));
  await page.waitForTimeout(500);
  /* 23 Sep 2026: the button opens two doors first (openNewDoors); this presses Draft from HaTi. */
  await page.click('[data-nd-door="draft"]').catch(() => {});
  await page.waitForTimeout(700);

  const menu = await page.evaluate(() => {
    const root = document.getElementById('na-root');
    return { popup: !!root, menuOpen: !document.getElementById('new-menu').classList.contains('hidden'),
      pick: !!document.getElementById('wz-pick'), say: !!document.getElementById('dr-say'),
      doors: document.querySelectorAll('[data-wz-tid],[data-wz-lib],[data-wz-mine]').length,
      upload: !!document.getElementById('na-upload'), imp: !!document.getElementById('na-import'),
      offer: !!document.getElementById('dr-found') };
  });
  check(menu.popup && !menu.menuOpen, '1a the + button opens the pop-up, not a menu', JSON.stringify(menu));
  check(menu.pick && menu.doors >= 4, '1b the template picker is ON the screen — the first thing a reader meets', `${menu.doors} doors`);
  check(menu.say, '1c the sentence box reads beside it');
  check(await visible(page, '#dr-say'), '1d and it is visible pixels, not markup behind something');
  /* REVERSED 23 Sep 2026 (Young: "remove the Upload it link") — upload is a door in front of this screen (openNewDoors). */
  /* REVERSED 12 Oct 2026 (the Search list): import left this screen too — it has its own door on the rail. */
  check(!menu.upload && !menu.imp, '1e no second door to upload or import on this screen');
  await page.screenshot({ path: path.join(OUT, 'menu.png') });

  /* ============ 2. THE SENTENCE BOX ============
     RE-POINTED 28 Nov 2026 ("one press fills the form", owner's pick): there is no Find and no recommendation card
     any more. The ask box's own arrow (Enter) matches the words at once, then has Jambo fill the empty boxes of the
     paper — ONE press, ONE call. Every claim below is the old one, asked of that one press. */
  const until = async (fn, arg, ms = 10000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await page.evaluate(fn, arg).catch(() => null); if (v) return v; await page.waitForTimeout(120); } return null; };
  const screen = await page.evaluate(() => ({
    say: !!document.getElementById('dr-say'),
    arrow: !!document.getElementById('na-reask'),
    find: !!document.getElementById('dr-read'),
    pick: !!document.getElementById('wz-pick'),
    picked: !!(document.getElementById('na-root') || { classList: { contains: () => false } }).classList.contains('is-picked'),
  }));
  check(screen.say, '2a a sentence box, not a menu');
  check(screen.arrow && !screen.find, '2b one arrow beside it, no separate Find to press first', JSON.stringify(screen));
  check(screen.pick, '2c the ordinary picker is on the same screen');
  check(!screen.picked, '2d and nothing is picked before anything is asked');
  check(await visible(page, '#dr-say'), '2e the box is on screen');
  await page.screenshot({ path: path.join(OUT, 'sentence.png') });

  /* THE CANDIDATES ARE THIS WORKSPACE'S OWN PAPER. Read off the live page
     rather than assumed: the whole safety of the feature is that a model
     never writes a clause, it picks one of these. */
  const cands = await page.evaluate(() => (window.draftCandidates
    ? window.draftCandidates() : []).map(c => ({ kind: c.kind, id: c.id, n: c.fields.length })));
  check(cands.length >= 10 && cands.every(c => c.kind === 'builtin' || c.kind === 'mine' || c.kind === 'lib'),
    '2f every candidate is a template this workspace already has', `${cands.length} offered`);
  check(cands.some(c => c.id === 'RM' && c.n > 0),
    '2g and each carries its own questions', JSON.stringify(cands.find(c => c.id === 'RM') || null));

  /* ============ 3. ONE PRESS: THE WORDS MATCHED, THEN JAMBO FILLS THE GAPS ============ */
  ai.reset();
  ai.script(tool({ templateId: 'RM', why: 'You described a supply agreement, which is what this template drafts.',
    fields: [{ key: 'counterparty', value: 'Nandi Dairy', quote: 'Nandi Dairy' },
             { key: 'payDays', value: '45', quote: '45-day payment' },
             { key: 'governingLaw', value: 'Kenya', quote: '' }] }));
  if (screen.say){ await page.fill('#dr-say', 'Raw material supply agreement with Nandi Dairy for fresh milk, two years, 45-day payment'); await page.focus('#dr-say'); await page.keyboard.press('Enter'); }
  /* the sheet comes back on the sentence, a paper chosen, and Jambo's read ended (the line under the box gone quiet) */
  const fill = await until(() => { const r = document.getElementById('na-root'); const say = document.getElementById('na-jb-say');
    if (!r || !r.classList.contains('is-picked') || r.querySelector('.na-kt-r.is-jb-wait') || (say && !say.hidden && /is-busy/.test(say.className))) return null;
    const v = sfx => { const el = document.querySelector(`#na-form [id$="-${sfx}"]`); return el ? el.value : null; };
    return { card: (document.getElementById('na-card-name') || {}).textContent || '', cp: v('counterparty'), pay: v('payDays'), val: v('value'),
      stray: !!document.querySelector('#na-form [id$="-governingLaw"]'), say: !!document.getElementById('dr-say'),
      create: !!document.getElementById('na-create'), cpId: (document.querySelector('#na-form [id$="-counterparty"]') || {}).id || '' }; }, null, 20000) || {};
  check(/Raw Material Supply/i.test(fill.card || ''), '3a the paper chosen is the one the sentence asks for', fill.card);
  check(fill.cp === 'Nandi Dairy', '3b the counterparty arrives filled in', String(fill.cp));
  check(fill.pay === '45', '3c and so does the payment window it read', String(fill.pay));
  check(fill.val === '' || fill.val === '0' || fill.val == null, '3d what the sentence did not say arrives blank', String(fill.val));
  check(!fill.stray, '3e a key this template does not ask for reached no box');
  check(ai.calls.length === 1, '3f one press, one call to the model', String(ai.calls.length));
  check(fill.create && fill.say, '3g it lands in the one sheet, the box still there to change the ask');
  check(!!fill.cpId && await visible(page, '#' + fill.cpId), '3h the filled box is on screen, not in a variable');
  await page.screenshot({ path: path.join(OUT, 'prefilled.png') });

  /* ============ 4. THE VALUES ARE EDITABLE — the reader confirms rather than accepts ============ */
  if (fill.cpId) await page.fill('#' + fill.cpId, 'Nandi Dairy Cooperative Ltd');
  const edited = fill.cpId ? await page.evaluate(id => (document.getElementById(id) || {}).value || null, fill.cpId) : null;
  check(edited === 'Nandi Dairy Cooperative Ltd', '4 every value can be overtyped', edited);

  /* ============ 5. AND IT CREATES AN ORDINARY CONTRACT ============ */
  /* Create waits for a stream (the one sheet's own rule): the first one offered is chosen, as a reader would */
  await page.evaluate(() => { const sb = typeof naStreamBox === 'function' ? naStreamBox(document.getElementById('na-form')) : null;
    if (sb){ const op = [...sb.options].find(o => o.value && o.value !== '__new__'); if (op){ sb.value = op.value; sb.dispatchEvent(new Event('change', { bubbles: true })); } } });
  await until(() => { const b = document.getElementById('na-create'); return b && !b.disabled ? true : null; }, null, 4000);
  const before = await page.evaluate(() => (window.state.contracts || []).length);
  await press(page, '#na-create', '5 create the draft');
  await until(n => (window.state.contracts || []).length > n ? true : null, before, 6000);
  const made = await page.evaluate(() => {
    const c = (window.state.contracts || [])[0] || null;
    return c ? { n: window.state.contracts.length, id: c.id, cp: c.counterparty,
      tpl: c.template, status: c.status, audit: (c.audit || []).map(a => a.action) } : null;
  });
  check(made && made.n === before + 1, '5a one contract, created', made && `${before} → ${made.n}`);
  check(made && made.tpl === 'RM', '5b from the paper the sentence chose', made && String(made.tpl));
  check(made && made.cp === 'Nandi Dairy Cooperative Ltd',
    '5c carrying what the reader confirmed, not what the model first said', made && made.cp);
  check(made && made.status === 'Draft', '5d as an ordinary draft', made && made.status);
  check(made && made.audit.some(a => /creat/i.test(a)),
    '5e with the ordinary creation audit line', made && made.audit.join(', '));
  await page.screenshot({ path: path.join(OUT, 'created.png') });

  /* ============ 6. NOTHING FITS ============ */
  /* An honest "nothing here matches" is a better answer than a template the
     reader then has to undo — and it must create nothing. NOTHING FITS → FROM NOTHING (owner, 3 Dec 2026; MAP-HISTORY
     "A CONTRACT FROM NOTHING", B): no paper is stretched to; the sheet opens Create a template's From nothing with the
     words carried, Propose the sections the way on, Our paper's own picker still a tab away. */
  await page.evaluate(() => window.setView('register'));
  await page.waitForTimeout(700);
  const had = await page.evaluate(() => (window.state.contracts || []).length);
  ai.reset();
  ai.script(tool({ templateId: '', why: '', fields: [] }));
  await page.evaluate(() => window.openDraftFromSentence && window.openDraftFromSentence());
  await until(() => !!document.getElementById('dr-say'), null, 5000);
  if (await page.$('#dr-say')){ await page.fill('#dr-say', 'A shareholders agreement for a new joint venture'); await page.focus('#dr-say'); await page.keyboard.press('Enter'); }
  const none = await until(() => { const r = document.getElementById('na-root'); const say = document.getElementById('nss-say');
    if (!r || !say) return null;
    return { said: say.value || '', picked: r.classList.contains('is-picked'),
      go: !!document.querySelector('[data-nss-go]'),
      /* the Our paper tab is ON SCREEN (a hidden list proves nothing): the topmost thing at its middle is the tab */
      pick: (() => { const t = document.querySelector('[data-na-paper="ours"]'); if (!t) return false; const b = t.getBoundingClientRect();
        const at = b.width > 0 && document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!(at && t.contains(at)); })(),
      n: (window.state.contracts || []).length }; }, null, 15000) || { said: '', picked: null, go: false, pick: false, n: -1 };
  check(/shareholders agreement/i.test(none.said) && none.picked === false,
    '6a nothing fits: no paper is stretched to; From nothing opens with the words carried', JSON.stringify(none).slice(0, 120));
  check(none.go && none.pick, '6b the way forward is on the same screen: Propose the sections, Our paper a tab away');
  check(none.n === had, '6c and nothing was created', `${had} → ${none.n}`);
  await page.screenshot({ path: path.join(OUT, 'nothing-fits.png') });

  /* ============ 7. THE WAY BACK IS A DOOR ON THE SAME SCREEN ============
     RE-POINTED 21 Sep 2026: there is no "pick a template myself" press any
     more because the picker never left the screen — pressing a chip after a
     refusal lights it and its questions arrive in the card. */
  /* RE-POINTED 5 Dec 2026: nothing fits now lands on From nothing (step 6), so the way back is PRESSED as a person
     does — the Our paper tab, then the chip — and the chip must be on screen before it is pressed */
  if (await page.$('[data-na-paper="ours"]')) await page.click('[data-na-paper="ours"]');
  await until(() => { const c = document.querySelector('[data-wz-tid="ND"]'); if (!c) return null; const b = c.getBoundingClientRect();
    const at = b.width > 0 && document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return at && c.contains(at) ? true : null; }, null, 5000);
  let pressed = true; try { await page.click('[data-wz-tid="ND"]', { timeout: 5000 }); } catch (_){ pressed = false; }
  await page.waitForTimeout(400);
  const back = await page.evaluate(pressed => {
    const chip = document.querySelector('[data-wz-tid="ND"]'); if (!chip || !pressed) return { chip: false };
    return { chip: true, on: chip.classList.contains('on'), name: (document.getElementById('na-card-name') || {}).textContent || '',
      boxes: document.querySelectorAll('#na-form input,#na-form select').length, say: !!document.getElementById('dr-say') };
  }, pressed);
  check(back.chip && back.on && /NDA|Non-Disclosure/i.test(back.name) && back.boxes > 0 && back.say,
    '7a picking a template after a refusal lights it and draws its questions, with the box still there', JSON.stringify(back));

  console.log('');
  console.log(failures ? `${failures} check(s) FAILED` : 'all checks passed');
  console.log('screenshots → test/chromium/shots/draft-from-a-sentence');
  await browser.close();
  await h.stop();
  await ai.stop();
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
