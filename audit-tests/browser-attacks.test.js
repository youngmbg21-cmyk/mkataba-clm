/* E16 — BROWSER ATTACKS: a read-only audit (8 Dec 2026). Each test runs against a throwaway local HaTi (temp data
   folder, fake AI, no email) and, where the attack lives in a browser, against a REAL Chromium driven by Playwright.
   They PROVE what the code does today. A test that documents a weakness asserts the weakness and says so in its name
   ("GAP:"); when the weakness is fixed the test is FLIPPED, never deleted: its name says "FIXED (was GAP …)" and it
   asserts the fix.

   WHERE THE BROWSER COMES FROM: CHROMIUM_BIN, else /opt/pw-browsers/chromium (the cloud sessions' copy), else the copy
   `npx playwright-core install chromium` puts in the registry. With none of them the browser tests FAIL and say so —
   they are never skipped. (GitHub's node-suite job installs no browser today: see the E16 row's "Fix needed".)

   THE PLANTED TEXT. Every field the other side, a colleague, an upload or the AI can write is given
     Z<n>"'><img src=x onerror=__pwn(<n>)><svg onload=__pwn(<n>.5)>
   — it breaks out of a double- or single-quoted attribute and plants two handlers. Two detectors watch: __pwn is a
   binding into this test (a handler that RAN), and a MutationObserver records any element that reaches the live page
   carrying a handler or javascript: address that names __pwn (a handler that was PLANTED, even one that never fired).
   A positive control proves the detectors see a planted handler before any "nothing ran" is believed. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SERVER = read('server/server.js');

/* ---------- the browser ---------- */
const { chromium } = require('playwright-core');
function chromiumPath() {
  const cands = [process.env.CHROMIUM_BIN, '/opt/pw-browsers/chromium'];
  try { cands.push(chromium.executablePath()); } catch (_) { /* no registry copy */ }
  const hit = cands.find(p => p && fs.existsSync(p));
  if (!hit) throw new Error('E16 needs a Chromium: set CHROMIUM_BIN or run "npx playwright-core install chromium". Not skipped — failed.');
  return hit;
}
let BROWSER = null;
async function browser() {
  if (!BROWSER) BROWSER = await chromium.launch({ executablePath: chromiumPath(), args: ['--no-sandbox'] });
  return BROWSER;
}
after(async () => { if (BROWSER) await BROWSER.close(); });

/* ---------- the planted text and the two detectors ---------- */
const P = n => `Z${n}"'><img src=x onerror=__pwn(${n})><svg onload=__pwn(${n}.5)>`;
const WATCH = () => {
  window.__planted = [];
  const look = el => {
    if (!el || el.nodeType !== 1) return;
    for (const a of Array.from(el.attributes || [])) {
      const n = a.name.toLowerCase(), v = String(a.value || '');
      if ((n.startsWith('on') && v.includes('__pwn')) || (/^(href|src|action|formaction|srcdoc)$/.test(n) && /^\s*javascript:/i.test(v)))
        window.__planted.push(el.tagName + '[' + n + '=' + v.slice(0, 40) + ']');
    }
    if (el.tagName === 'SCRIPT' && /__pwn/.test(el.textContent || '')) window.__planted.push('SCRIPT');
  };
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) {
    if (n.nodeType !== 1) continue; look(n); n.querySelectorAll && n.querySelectorAll('*').forEach(look);
  } }).observe(document, { childList: true, subtree: true });
};
async function watchedContext(b, label, ran) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.exposeBinding('__pwn', (src, n) => ran.push([label, n, src.frame ? src.frame.url() : '']));
  await ctx.addInitScript(WATCH);
  return ctx;
}
const planted = async pg => { try { return await pg.evaluate(() => window.__planted || []); } catch (_) { return ['(page gone)']; } };
const settle = (pg, ms = 1800) => pg.waitForTimeout(ms);   // waiting for an ABSENCE: nothing must run in this time


/* A HaTi that believes it sits behind TLS (HTTPS=true). The shared helper cannot start one: its health check is
   (rightly) redirected to https://. This one asks with X-Forwarded-Proto: https, as Render's proxy does. */
async function startHttpsHati() {
  const { spawn } = require('node:child_process');
  const os = require('node:os');
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-e16-'));
  const proc = spawn(process.execPath, [path.join(ROOT, 'server', 'server.js')], { env: { ...process.env, PORT: '0', HATI_DATA: dataDir,
    HATI_SECRET_KEY: require('node:crypto').randomBytes(32).toString('hex'), ANTHROPIC_API_KEY: '', RESEND_API_KEY: '', MAPPER_TOKEN: '',
    HATI_AGENTS_AUTO: 'off', HATI_TWO_STEP_REQUIRED: 'off', HATI_READ_GATE: 'off', HTTPS: 'true', TRUST_PROXY: '' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let port = null; const out = [];
  proc.stdout.on('data', d => { const t = String(d); out.push(t); const m = /http:\/\/localhost:(\d+)/.exec(t); if (m) port = Number(m[1]); });
  proc.stderr.on('data', d => out.push(String(d)));
  const until = Date.now() + 30000;
  for (;;) {
    if (Date.now() > until) { proc.kill('SIGKILL'); throw new Error('HTTPS HaTi did not start: ' + out.join('').slice(-400)); }
    if (port) { try { const r = await fetch(`http://127.0.0.1:${port}/api/status`, { headers: { 'X-Forwarded-Proto': 'https' } }); if (r.ok) break; } catch (_) { /* not yet */ } }
    await new Promise(r => setTimeout(r, 80));
  }
  return { base: `http://127.0.0.1:${port}`, port,
    stop: async () => { proc.kill('SIGKILL'); await new Promise(r => proc.on('exit', r)); fs.rmSync(dataDir, { recursive: true, force: true }); } };
}

/* ---------- one world for the browser tests ---------- */
const BASE = '1. Payment. All invoices are payable within thirty (30) days.\n\n2. Term. This agreement runs one year.';
let h, W, shareTok, statusTok, intakeId;
const views = ['dashboard', 'register', 'workspace', 'reads', 'migration', 'intake', 'approvals', 'templates', 'playbook',
  'obligations', 'mynotes', 'advice', 'directory', 'settings', 'notebook', 'jambo', 'handbook', 'folder', 'flowmap',
  'customers', 'calendar', 'agents', 'brain', 'team'];

before(async () => {
  h = await H.startHati();
  W = await H.seedWorkspace(h, { approvalRules: [] });
  const c = H.fixtureContract('MK-X1', 'Supply ' + P(1), 'Acme ' + P(2), 'proc', 1000, 'Under Review', BASE);
  c.comments = [{ id: 'cm1', text: P(5), user: P(6), at: new Date().toISOString() }];
  c.obligations = [{ id: 'ob1', title: P(7), text: P(7), due: '2027-01-01', party: 'us' }];
  c.parties = [{ id: 'p1', name: P(11), role: 'counterparty' }];
  c.codeName = P(12);
  c.fields = { value: '1000', note: P(13) };
  const rich = H.fixtureContract('MK-X2', 'Rich ' + P(19), 'Beta Ltd', 'proc', 1000, 'Under Review');
  rich.redlineText = `<p>Para ${P(20)}</p><p><a href="javascript:__pwn(21)">read more</a><img src=x onerror=__pwn(22)>`
    + '<iframe srcdoc="<script>parent.__pwn(23)</script>"></iframe><math><mi xlink:href="javascript:__pwn(24)">x</mi></math>'
    + '<noscript><p title="</noscript><img src=x onerror=__pwn(25)>"></noscript><style>@import "x"</style></p>';
  rich.format = 'rich';
  for (const x of [c, rich]) await W.admin.json('/api/contracts/' + x.id, { method: 'PUT', body: { contract: x, baseVersion: 0 } });

  /* a negotiation link to the other side, and their answer coming back through it — the attacker's own path */
  const full = await W.admin.json('/api/contracts/MK-X1'); delete full._v;
  const sh = await W.admin.json('/api/shares', { method: 'POST', body: {
    payload: { kind: 'hati-share', v: 1, contract: full, org: 'Highland ' + P(3) }, channel: 'link',
    recipient: { name: 'Erik ' + P(4), email: 'erik@acme.example' }, purpose: 'negotiate', message: 'Hello ' + P(5) } });
  shareTok = sh.token;
  const anon = h.client('outsider');
  await anon.json('/api/shares/' + shareTok + '/respond', { method: 'POST', body: { v: 1, kind: 'hati-response', id: 'MK-X1',
    action: 'changes', name: 'Erik ' + P(31), title: 'Counsel ' + P(32), comment: 'Net-60 ' + P(33),
    proposedText: BASE.replace('thirty (30) days', 'sixty ' + P(30) + ' days'), baseText: BASE,
    clauseNotes: [{ before: '1. Payment. All invoices are payable within thirty (30) days.',
      after: '1. Payment. All invoices are payable within sixty ' + P(30) + ' days.', note: 'AP ' + P(34) }],
    at: new Date().toISOString() } });
  await anon.json('/api/shares/' + shareTok + '/messages', { method: 'POST', body: {
    author: 'Erik ' + P(40), body: 'Msg ' + P(41), topic: 'contract', topicLabel: 'T ' + P(42) } });
  /* a public status page (/deal/:token) */
  const st = await W.admin.json('/api/shares', { method: 'POST', body: {
    payload: { v: 1, kind: 'hati-share', purpose: 'status', purposeChosen: 'status', org: 'Highland ' + P(50), contract: full },
    channel: 'link', recipient: { name: 'Nordfrakt ' + P(51) }, purpose: 'status' } });
  statusTok = st.token;
  /* colleagues' text: a request, a template, a notebook document, a party record, a private note, a person's name */
  intakeId = (await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'NDA ' + P(60), need: 'Need ' + P(61),
    counterparty: 'Rift ' + P(62), files: [{ name: 'brief ' + P(63) + '.txt', mime: 'text/plain',
      dataUrl: 'data:text/plain;base64,' + Buffer.from('plain words').toString('base64') }] } })).request.id;
  await W.admin.raw('/api/templates', { method: 'POST', body: { name: 'Tpl ' + P(64), description: 'Desc ' + P(65), category: 'sales' } });
  await W.admin.raw('/api/notebook', { method: 'POST', body: { shelf: 'company', name: 'Law ' + P(66), kind: 'law', text: '1. Section ' + P(67) } });
  await W.admin.raw('/api/party-records', { method: 'PUT', body: { name: 'Acme ' + P(2), city: 'City ' + P(68), orgNo: 'X1' } });
  await W.admin.raw('/api/me/items', { method: 'POST', body: { kind: 'note', item: { body: 'Note ' + P(69), contractId: 'MK-X1' } } });
  await W.admin.raw('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { name: 'Pat ' + P(70) } });
});
after(async () => { if (h) await h.stop(); });

/* signed in THROUGH THE BROWSER: the cookie is the one the server's Set-Cookie made, with its own HttpOnly and
   SameSite — never one handed to the browser by the test with flags of the test's choosing */
const PASS = { 'admin@example.co.ke': 'adminpassword1', 'everything@example.co.ke': 'their-own-pass-9' };
async function signIn(ctx, email) {
  const r = await ctx.request.post(h.base + '/api/login', { data: { email, password: PASS[email] } });
  assert.equal(r.status(), 200, 'browser sign-in');
}
async function adminPage(ran, email = 'admin@example.co.ke') {
  const b = await browser();
  const ctx = await watchedContext(b, 'app', ran);
  await signIn(ctx, email);
  const pg = await ctx.newPage();
  pg.on('dialog', d => { ran.push(['dialog', d.message()]); d.dismiss().catch(() => {}); });
  return { ctx, pg };
}

/* ======================================================================================== STEP 1: CROSS-SITE SCRIPTING */
describe('E16 step 1 — planted code in text (XSS)', () => {
  test('1.0 control: the two detectors DO see a planted handler, so "nothing ran" below means something', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/');
    await pg.evaluate(p => { document.body.insertAdjacentHTML('beforeend', p); }, P(999));
    await settle(pg, 800);
    assert.ok(ran.some(r => r[1] === 999), 'the binding saw the handler run: ' + JSON.stringify(ran));
    assert.ok((await planted(pg)).length >= 2, 'the observer saw both planted elements');
    await ctx.close();
  });

  test('1.1 inventory: every place browser code writes HTML, counted (the audit checks escaping by test, not by eye)', () => {
    const js = []; const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
      const rel = d + '/' + e.name; if (e.isDirectory()) walk(rel); else if (rel.endsWith('.js')) js.push(read(rel)); } };
    walk('js');
    const all = js.join('\n');
    const count = re => (all.match(re) || []).length;
    const sinks = { innerHTML: count(/\.innerHTML\s*=/g), outerHTML: count(/\.outerHTML\s*=/g),
      insertAdjacentHTML: count(/insertAdjacentHTML\(/g), documentWrite: count(/document\.write\(/g), srcdoc: count(/\.srcdoc\s*=/g),
      newFunction: count(/new Function\(/g), eval: count(/\beval\(/g) };
    const escapes = { esc: count(/\$\{esc\(/g), E: count(/\$\{E\(/g), e: count(/\$\{e\(/g), _esc: count(/\$\{_esc\(/g) };
    console.log('E16 sinks', JSON.stringify(sinks), 'escape calls in templates', JSON.stringify(escapes));
    assert.ok(sinks.innerHTML > 900, 'about a thousand innerHTML writes — far too many to clear by reading; the sweep below tests them');
    assert.equal(sinks.eval, 0); assert.equal(sinks.srcdoc, 0);
    /* the one shared escaper covers all five characters that matter in text AND in quoted attributes */
    assert.match(read('js/components.js'), /function esc\(s\)\{ return String\(s==null\?'':s\)\.replace\(\/\[&<>"'\]\/g/);
    /* server-built pages: nothing writes HTML from the request without an escaper */
    assert.equal((SERVER.match(/\.innerHTML\s*=/g) || []).length, 0);
  });

  test('1.2 the main app, every page and a planted contract\'s tabs and panels: nothing planted runs; GAP: only the template name reaches the page live (1.2b)', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    const seen = [];
    await pg.goto(h.base + '/'); await settle(pg, 3000);
    for (const v of views) {
      await pg.evaluate(x => { try { setView(x); } catch (_) { /* a page that cannot open here is fine */ } }, v);
      await settle(pg, 900);
    }
    for (const u of ['MK-X1', 'MK-X1&tab=history', 'MK-X1&tab=redline', 'MK-X1&tab=oblig', 'MK-X1&tab=details', 'MK-X2', 'MK-X2&tab=redline']) {
      await pg.goto(h.base + '/#contract=' + u); await settle(pg, 2500);
      for (const face of ['alerts', 'notes', 'activity']) {
        await pg.evaluate(f => { try { openPanel(f); } catch (_) { /* fine */ } }, face); await settle(pg, 700);
      }
      seen.push(await pg.textContent('body'));
    }
    await pg.goto(h.base + '/#request=' + intakeId); await settle(pg, 2500); seen.push(await pg.textContent('body'));
    const text = seen.join(' ');
    assert.deepEqual(ran, [], 'a planted handler RAN: ' + JSON.stringify(ran));
    const live = await planted(pg);
    console.log('E16 live planted elements in the sweep:', JSON.stringify(live));
    assert.deepEqual(live.filter(x => !/__pwn\(64/.test(x)), [], 'a planted handler reached the live page (other than the template name, 1.2b)');
    assert.ok(live.some(x => /__pwn\(64/.test(x)), 'GAP 1.2b: the template name\'s handlers DID reach the page (Templates page)');
    for (const n of [1, 2]) assert.ok(text.includes('Z' + n + '"\'><img'), `planted text Z${n} was on screen as words (proves the sweep reached it)`);
    await ctx.close();
  });

  test('1.3 what the OTHER SIDE wrote (their name, title, reason, notes, messages) is shown to us as words, never run', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/#contract=MK-X1'); await settle(pg, 3000);
    for (const t of ['Answer the redlines', 'Notes']) {
      try { await pg.getByText(t, { exact: true }).first().click({ timeout: 3000 }); } catch (_) { /* not on this face */ }
      await settle(pg, 1500);
    }
    /* their room in the notes */
    try { await pg.getByText(/Acme Z2/).first().click({ timeout: 3000 }); } catch (_) { /* fine */ }
    await settle(pg, 1500);
    let text = await pg.textContent('body');
    await pg.goto(h.base + '/#contract=MK-X1&tab=history'); await settle(pg, 2500);
    text += await pg.textContent('body');
    assert.deepEqual(ran, []);
    assert.deepEqual(await planted(pg), []);
    assert.ok(text.includes('Z31"\'><img'), 'their name reached our screen as words');
    await ctx.close();
  });

  test('1.2b GAP (HIGH): a template\'s name breaks out of its hover title on the Templates page — a planted handler RUNS on a mouse move', async () => {
    const name = 'Tpl Q" onmouseover="__pwn(66)" style="position:fixed;inset:0;z-index:99999;opacity:0.01';
    const made = await W.admin.json('/api/templates', { method: 'POST', body: { name, description: 'd', category: 'sales' } });
    assert.ok(made.template && made.template.name === name, 'the name is stored as typed');
    const ran = []; const { ctx, pg } = await adminPage(ran, 'everything@example.co.ke');   // ANOTHER person opens the page
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    await pg.evaluate(() => { try { setView('templates'); } catch (_) { /* fine */ } }); await settle(pg, 2000);
    await pg.mouse.move(300, 300); await pg.mouse.move(700, 450); await settle(pg, 800);
    assert.ok(ran.some(r => r[1] === 66), 'GAP: the colleague\'s browser ran the template author\'s code: ' + JSON.stringify(ran));
    /* the cause, one escaper short of quotes, used in a quoted attribute */
    assert.match(read('js/views/library.js'), /const _tplEsc=s=>String\(s\|\|''\)\.replace\(\/\[&<>\]\/g/);
    assert.match(read('js/views/library.js'), /title="\$\{_tplEsc\(x\.c\.name\)\}"/);
    await ctx.close();
  });

  test('1.2c GAP (HIGH): Jambo\'s drafted note to the other side goes into a button attribute unescaped for quotes — AI text can plant a handler', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    /* the Send screen is open (stood in for: shareScreenSays answers as it does there); the string-building is HaTi's own */
    const html = await pg.evaluate(() => {
      window.shareScreenSays = () => ({ contractId: 'MK-X1', noteMax: 4000 });
      return window.aiSendNoteHtml('Dear Erik, thank you for the redlines on payment. We accept "net 45" as discussed" onmouseover="__pwn(77)" style="position:fixed;inset:0;z-index:99999;opacity:0.01');
    });
    assert.match(html, /onmouseover="__pwn\(77\)"/, 'the AI words came out as a live attribute');
    await pg.evaluate(x => { document.body.insertAdjacentHTML('beforeend', x); }, html);
    await pg.mouse.move(200, 200); await pg.mouse.move(600, 400); await settle(pg, 600);
    assert.ok(ran.some(r => r[1] === 77), 'GAP: a mouse move ran the AI-planted handler');
    await ctx.close();
  });

  test('1.2d inventory GAP: quote-blind escapers (they escape & < > but not quotes) feed quoted attributes in many places', () => {
    const files = []; const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
      const rel = d + '/' + e.name; if (e.isDirectory()) walk(rel); else if (rel.endsWith('.js')) files.push(rel); } };
    walk('js');
    const modLevel = [];
    for (const f of files) {
      const src = read(f);
      for (const m of src.matchAll(/^const ([A-Za-z_$][\w$]*)\s*=\s*\(?\w+\)?\s*=>\s*String\([^\n]{0,40}\)\.replace\(\/\[&<>\]\/g/gm)) {
        const n = m[1]; const uses = (src.match(new RegExp('=["\']\\$\\{' + n.replace(/\$/g, '\\$') + '\\(', 'g')) || []).length;
        if (uses) modLevel.push(`${f} ${n} ${uses}`);
      }
    }
    console.log('E16 module-wide quote-blind escapers used in attributes:', JSON.stringify(modLevel));
    assert.ok(modLevel.some(x => /library\.js _tplEsc/.test(x)), 'library.js');
    assert.ok(modLevel.some(x => /ai\.js _aiEsc/.test(x)), 'ai.js');
  });

  test('1.4 the other side\'s page (no HaTi account): our planted names show as words, nothing runs', async () => {
    const ran = []; const b = await browser();
    const ctx = await watchedContext(b, 'portal', ran);
    const pg = await ctx.newPage();
    await pg.goto(h.base + '/#share=t:' + shareTok); await settle(pg, 5000);
    const text = await pg.textContent('body');
    assert.ok(text.includes('Z1"\'><img') || text.includes('Z2"\'><img'), 'the planted contract name reached their page');
    assert.deepEqual(ran, []); assert.deepEqual(await planted(pg), []);
    await ctx.close();
  });

  test('1.5 server-built public pages: /deal/:token escapes every planted field; /r and /track never echo the address', async () => {
    const r = await fetch(h.base + '/deal/' + statusTok);
    const html = await r.text();
    assert.equal(r.status, 200);
    assert.ok(!/<img src=x onerror/i.test(html) && !/<svg onload/i.test(html), 'no live tag in the page source');
    assert.match(html, /Z1&quot;&#39;&gt;&lt;img|Z1&quot;'&gt;&lt;img|Z1&#34;/, 'the name is in the page, escaped');
    const ran = []; const ctx = await watchedContext(await browser(), 'deal', ran); const pg = await ctx.newPage();
    await pg.goto(h.base + '/deal/' + statusTok); await settle(pg, 1000);
    assert.deepEqual(ran, []); assert.deepEqual(await planted(pg), []);
    await ctx.close();
    for (const u of ['/r/' + 'a'.repeat(48), '/track/' + 'b'.repeat(40), '/deal/%3Cimg%20src%3Dx%20onerror%3D1%3E']) {
      const x = await (await fetch(h.base + u)).text();
      assert.ok(!/<img src=x onerror=1>/.test(x), u + ' echoes nothing');
    }
  });

  test('1.6 the rich-text cleaner, in a real browser, against the classic tricks: nothing live survives', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    const CORPUS = [
      '<img src=x onerror=__pwn(101)>', '<svg><script>__pwn(102)</script></svg>', '<a href="javascript:__pwn(103)">a</a>',
      '<a href="  JaVaScRiPt:__pwn(104)">a</a>', '<a href="java&#x09;script:__pwn(105)">a</a>', '<iframe src="javascript:__pwn(106)">',
      '<math><mtext><table><mglyph><style><img src=x onerror=__pwn(107)>', '<noscript><p title="</noscript><img src=x onerror=__pwn(108)>">',
      '<form><button formaction="javascript:__pwn(109)">x</button></form>', '<details open ontoggle=__pwn(110)>', '<p style="background:url(javascript:__pwn(111))">x</p>',
      '<object data="data:text/html,<script>__pwn(112)</script>">', '<base href="javascript:__pwn(113)//">', '<p><span class="x" onclick=__pwn(114)>y</span></p>',
      '<table background="javascript:__pwn(115)"><tr><td>x</td></tr></table>', '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">d</a>',
    ];
    const out = await pg.evaluate(list => list.map(x => window.sanitizeRich(x)), CORPUS);
    const live = out.filter(x => /\son\w+\s*=|javascript:|<script|<iframe|<object|<base|<style|formaction|data:text\/html/i.test(x));
    assert.deepEqual(live, [], 'a live part survived the cleaner');
    /* and written into the page, nothing runs */
    await pg.evaluate(list => { const d = document.createElement('div'); d.innerHTML = list.join(''); document.body.appendChild(d); }, out);
    await settle(pg, 800);
    assert.deepEqual(ran, []); assert.deepEqual(await planted(pg), []);
    await ctx.close();
  });

  test('1.7 Jambo\'s answers (AI output): a javascript: link is not made a link and raw HTML is shown as words', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    const fn = 'aiRichText';   // js/aimd.js: the renderer every Jambo answer goes through
    assert.equal(await pg.evaluate(f => typeof window[f], fn), 'function');
    const html = await pg.evaluate(([f, s]) => String(window[f](s)), [fn,
      'See [the clause](javascript:__pwn(201)) and [x]( JAVASCRIPT:__pwn(202)) <img src=x onerror=__pwn(203)> **bold** [ok](https://example.com)']);
    assert.ok(!/href="\s*javascript:/i.test(html), 'no javascript: link');
    assert.ok(!/<img src=x/i.test(html), 'raw HTML escaped');
    assert.match(html, /href="https:\/\/example\.com"/, 'an ordinary link still works (proves the renderer ran)');
    await pg.evaluate(x => { document.body.insertAdjacentHTML('beforeend', x); }, html); await settle(pg, 600);
    assert.deepEqual(ran, []);
    await ctx.close();
  });

  test('1.8 uploads: an attachment comes back as a download with nosniff; the preview frame is forced to plain text', async () => {
    const reqs = await W.admin.json('/api/intake');
    const row = reqs.requests.find(r => r.id === intakeId);
    assert.ok(row && row.files && row.files[0], 'the attachment was kept');
    /* a web page dressed as a .txt is refused at the door, by its bytes */
    const disguised = await W.restricted.raw('/api/intake', { method: 'POST', body: { title: 'x', need: 'y', files: [{ name: 'brief.txt',
      mime: 'text/plain', dataUrl: 'data:text/plain;base64,' + Buffer.from('<html><script>__pwn(63)</script></html>').toString('base64') }] } });
    assert.equal(disguised.status, 400, 'HTML inside a .txt is refused: ' + disguised.text.slice(0, 120));
    const got = await W.admin.raw(`/api/intake/${intakeId}/files/${row.files[0].id}`);
    assert.equal(got.status, 200);
    assert.match(got.headers.get('content-disposition') || '', /^attachment;/, 'saved, never shown');
    assert.equal(got.headers.get('x-content-type-options'), 'nosniff');
    console.log('E16 attachment served as Content-Type:', got.headers.get('content-type'));
    /* a contract file claiming text/html: the browser's preview frame is built as text/plain */
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    assert.equal(await pg.evaluate(() => window.docSafeMime('text/html')), 'text/plain;charset=utf-8');
    assert.equal(await pg.evaluate(() => window.docSafeMime('image/svg+xml')), 'application/octet-stream');
    await ctx.close();
    /* the document store refuses a web page by name and by bytes */
    const b64 = s => Buffer.from(s).toString('base64');
    const asHtml = await W.admin.raw('/api/files', { method: 'POST', body: { name: 'page.html', mime: 'text/html', dataUrl: 'data:text/html;base64,' + b64('<script>x</script>') } });
    assert.ok(asHtml.status >= 400, 'an .html file is refused: ' + asHtml.status);
    const svg = await W.admin.raw('/api/files', { method: 'POST', body: { name: 'pic.svg', mime: 'image/svg+xml', dataUrl: 'data:image/svg+xml;base64,' + b64('<svg onload="x()"/>') } });
    assert.ok(svg.status >= 400, 'an .svg file is refused: ' + svg.status);
  });

  test('1.9 GAP (low, insiders only): the agreed-Word-file "open" window writes the stored file address into HTML unescaped', () => {
    const src = read('js/views/handover.js');
    assert.match(src, /w\.document\.write\(`<iframe src="\$\{url\}"/, 'url (the stored data: address) goes in without esc()');
  });
});

/* ================================================================================ STEP 2: CROSS-SITE REQUEST FORGERY */
let EVIL = null;   // a second site: localhost:<port> — a different SITE from 127.0.0.1, as another domain would be
function evilSite(pages) {
  return new Promise(res => {
    const s = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(pages[q.url.split('?')[0]] || 'evil'); });
    s.listen(0, '127.0.0.1', () => res({ base: 'http://localhost:' + s.address().port, stop: () => new Promise(z => s.close(z)), pages }));
  });
}
after(async () => { if (EVIL) await EVIL.stop(); });

describe('E16 step 2 — another website acting as the signed-in person (CSRF), CORS, redirects', () => {
  test('2.1 the session cookie is HttpOnly and SameSite=Lax; Secure and HSTS are added when HTTPS is on', async () => {
    const login = await h.client('x').raw('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
    const sc = login.headers.get('set-cookie') || '';
    assert.match(sc, /HttpOnly/); assert.match(sc, /SameSite=Lax/);
    assert.doesNotMatch(sc, /Secure/, 'plain http locally');
    const hs = await startHttpsHati();
    try {
      const r = await fetch(hs.base + '/api/setup', { method: 'POST', headers: { 'X-Forwarded-Proto': 'https', 'Content-Type': 'application/json' },
        body: JSON.stringify({ org: 'S Ltd', name: 'Sam', email: 'sam@s.example', password: 'sam-password-1', data: { uid: 1, contracts: [], settings: {} } }) });
      assert.equal(r.status, 200, 'set-up over https');
      assert.match(r.headers.get('set-cookie') || '', /HttpOnly; Path=\/; Max-Age=\d+; SameSite=Lax; Secure$/);
      assert.match(r.headers.get('strict-transport-security') || '', /max-age=\d+/);
    } finally { await hs.stop(); }
  });

  test('2.2 a form on another site that POSTs to HaTi arrives WITHOUT the cookie (401) — the person stays signed in', async () => {
    EVIL = EVIL || await evilSite({});
    EVIL.pages['/csrf'] = `<form id=f method=POST action="${h.base}/api/logout"></form>`
      + `<form id=g method=POST enctype="text/plain" action="${h.base}/api/me/items"><input name='{"kind":"note","item":{"body":"forged","x":"' value='"}}'></form>`
      + '<script>document.getElementById("f").submit()</script>';
    const b = await browser(); const ctx = await b.newContext();
    await signIn(ctx, 'everything@example.co.ke');
    const pg = await ctx.newPage();
    const [resp] = await Promise.all([pg.waitForResponse(r => r.url().endsWith('/api/logout'), { timeout: 15000 }), pg.goto(EVIL.base + '/csrf')]);
    assert.equal(resp.status(), 401, 'the cross-site POST came without the cookie');
    EVIL.pages['/csrf2'] = EVIL.pages['/csrf'].replace('getElementById("f")', 'getElementById("g")');
    const [r2] = await Promise.all([pg.waitForResponse(r => r.url().endsWith('/api/me/items'), { timeout: 15000 }), pg.goto(EVIL.base + '/csrf2')]);
    assert.equal(r2.status(), 401, 'a text/plain "JSON" form is refused too');
    const me = await ctx.request.get(h.base + '/api/bootstrap');
    assert.equal(me.status(), 200, 'the session survived');
    /* control: a top-level GET from the other site DOES carry the cookie (SameSite=Lax), which is why no GET may change data (2.5) */
    EVIL.pages['/nav'] = `<script>location.href=${JSON.stringify(h.base + '/api/bootstrap')}</script>`;
    const [r3] = await Promise.all([pg.waitForResponse(r => r.url().endsWith('/api/bootstrap'), { timeout: 15000 }), pg.goto(EVIL.base + '/nav')]);
    assert.equal(r3.status(), 200, 'a link from another site opens HaTi signed in');
    await ctx.close();
  });

  test('2.3 GAP: the server itself never checks Origin — a request carrying the cookie from any origin is obeyed (protection rests on SameSite=Lax alone)', async () => {
    const r = await W.admin.raw('/api/me/items', { method: 'POST', headers: { Origin: 'https://evil.example', Referer: 'https://evil.example/x', 'Sec-Fetch-Site': 'cross-site' },
      body: { kind: 'note', item: { body: 'written from evil.example' } } });
    assert.equal(r.status, 200, 'accepted: ' + r.text.slice(0, 120));
    assert.equal((SERVER.match(/req\.headers\.origin|headers\['origin'\]|sec-fetch-site/gi) || []).length, 0, 'no Origin / Sec-Fetch-Site check anywhere');
    assert.equal((SERVER.match(/csrf/gi) || []).length, 0, 'no anti-forgery token');
  });

  test('2.4 CORS: no origin is allowed to read HaTi with the person\'s cookie (no Access-Control-Allow-* at all)', async () => {
    const pre = await fetch(h.base + '/api/contracts', { method: 'OPTIONS', headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'content-type' } });
    assert.equal(pre.headers.get('access-control-allow-origin'), null);
    assert.equal(pre.headers.get('access-control-allow-credentials'), null);
    assert.equal((SERVER.match(/Access-Control-Allow/g) || []).length, 0);
    EVIL = EVIL || await evilSite({});
    EVIL.pages['/read'] = '<p>x</p>';
    const b = await browser(); const ctx = await b.newContext();
    await signIn(ctx, 'admin@example.co.ke');
    const pg = await ctx.newPage(); await pg.goto(EVIL.base + '/read');
    const got = await pg.evaluate(async u => { try { const r = await fetch(u + '/api/contracts', { credentials: 'include' }); return 'READ ' + (await r.text()).slice(0, 40); } catch (e) { return 'blocked'; } }, h.base);
    assert.equal(got, 'blocked', 'the other site could not read the contract list');
    await ctx.close();
  });

  test('2.5 GET routes change no record: the only writes inside GET handlers are "it was opened" and export log lines', () => {
    const lines = SERVER.split('\n'); const starts = [];
    lines.forEach((l, i) => { const m = /^app\.(get|post|put|patch|delete|all|use)\(\s*['"`]([^'"`]+)/.exec(l); if (m) starts.push({ i, m: m[1], p: m[2] }); });
    const writes = {};
    starts.forEach((s, k) => {
      if (s.m !== 'get') return;
      let end = k + 1 < starts.length ? starts[k + 1].i : lines.length;
      for (let j = s.i + 1; j < end; j++) if (/^(function |async function |const |let |\/\*)/.test(lines[j])) { end = j; break; }
      const body = lines.slice(s.i, end).join('\n');
      const w = body.match(/\b(INSERT|UPDATE|DELETE FROM|REPLACE INTO)\s+(OR \w+ )?(INTO )?(\w+)/g);
      if (w) writes[s.p] = [...new Set(w.map(x => x.split(/\s+/).pop()))].sort();
    });
    console.log('E16 GET routes that write:', JSON.stringify(writes));
    const LOG_TABLES = new Set(['engagement', 'shares', 'trail_exports', 'role_changes', 'book_readings', 'renewal_advice', 'private_opens', 'access_log']);
    for (const [p, tabs] of Object.entries(writes)) for (const t of tabs)
      assert.ok(LOG_TABLES.has(t), `GET ${p} writes ${t} — not a log line`);
  });

  test('2.6 redirects: only two in the server; /track sends to a path on HaTi; GAP (low): the HTTPS redirect trusts the Host header', async () => {
    assert.equal((SERVER.match(/res\.redirect\(/g) || []).length, 2);
    const t = await fetch(h.base + '/track/' + 'c'.repeat(40), { redirect: 'manual' });
    assert.equal(t.status, 404, 'an unknown tracking link goes nowhere');
    const hs = await startHttpsHati();
    try {
      const r = await new Promise((res, rej) => {
        http.get({ host: '127.0.0.1', port: hs.port, path: '/x', headers: { Host: 'evil.example', 'X-Forwarded-Proto': 'http' } }, x => res(x)).on('error', rej);
      });
      assert.equal(r.statusCode, 301);
      assert.equal(r.headers.location, 'https://evil.example/x', 'GAP: the address is built from the Host header the request brought');
    } finally { await hs.stop(); }
  });
});

/* =========================================================================== STEP 3: CONTENT SECURITY POLICY, SCRIPTS */
describe('E16 step 3 — the page rules (CSP) and outside scripts', () => {
  test('3.1 the policy, in full: no outside host, no eval; GAP: scripts allow \'unsafe-inline\', so ANY escaping slip runs', async () => {
    const r = await fetch(h.base + '/');
    const csp = r.headers.get('content-security-policy');
    console.log('E16 CSP:', csp);
    assert.equal(csp, ["default-src 'self'", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:", "worker-src 'self' blob:",
      "style-src 'self' 'unsafe-inline'", "font-src 'self' data:", "img-src 'self' data: blob:", "frame-src 'self' blob:",
      "connect-src 'self' blob: data: https://api.anthropic.com", "frame-ancestors 'self'", "base-uri 'self'", "form-action 'self'",
      "object-src 'none'"].join('; '));
    assert.doesNotMatch(csp, /'unsafe-eval'/);
    assert.match(csp, /script-src [^;]*'unsafe-inline'/, 'GAP: inline handlers are allowed to run');
    /* and the rule set is the same on the public pages */
    for (const u of ['/deal/' + statusTok, '/api/bootstrap', '/js/app.js']) assert.equal((await fetch(h.base + u)).headers.get('content-security-policy'), csp, u);
  });

  test('3.2 no outside script, style or font is loaded, so integrity checks (SRI) have nothing to guard', () => {
    const idx = read('index.html');
    const ext = (idx.match(/<(script|link)\b[^>]*(src|href)=["']https?:\/\/[^"']+/gi) || []).filter(x => !/rel=["']?(canonical|preconnect)/i.test(x));
    assert.deepEqual(ext, []);
    const imp = []; const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
      const rel = d + '/' + e.name; if (e.isDirectory()) walk(rel); else if (rel.endsWith('.js')) {
        const s = read(rel); const m = s.match(/import\s*\(?\s*['"]https?:\/\/[^'"]+|importScripts\(\s*['"]https?:/g); if (m) imp.push(rel + ': ' + m[0]); } } };
    walk('js');
    assert.deepEqual(imp, [], 'no module imported from another host');
  });

  test('3.3 inline script in a page whose policy names no hash would run: proven in the browser that \'unsafe-inline\' is live', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 1500);
    await pg.evaluate(() => { const d = document.createElement('div'); d.innerHTML = '<img src=x onerror=__pwn(301)>'; document.body.appendChild(d); });
    await settle(pg, 600);
    assert.ok(ran.some(r => r[1] === 301), 'GAP: an inline handler ran under the live policy — the policy is no second wall');
    await ctx.close();
  });
});

/* =================================================================================================== STEP 4: CLICKJACKING */
describe('E16 step 4 — HaTi inside another site\'s frame', () => {
  test('4.1 X-Frame-Options SAMEORIGIN and frame-ancestors \'self\' on the app, the share page, the status page, sign-in and the API', async () => {
    for (const u of ['/', '/#share=t:' + shareTok, '/deal/' + statusTok, '/api/bootstrap', '/r/' + 'a'.repeat(48)]) {
      const r = await fetch(h.base + u.replace(/#.*/, ''));
      assert.equal(r.headers.get('x-frame-options'), 'SAMEORIGIN', u);
      assert.match(r.headers.get('content-security-policy') || '', /frame-ancestors 'self'/, u);
    }
  });

  test('4.2 in a real browser, another site\'s frames of the app, the signing/share page and the status page stay empty', async () => {
    EVIL = EVIL || await evilSite({});
    const targets = ['/', '/#share=t:' + shareTok, '/deal/' + statusTok];
    EVIL.pages['/frame'] = targets.map((t, i) => `<iframe id=f${i} src="${h.base}${t}" width=400 height=300></iframe>`).join('')
      + '<iframe id=own src="/own" width=100 height=100></iframe>';
    EVIL.pages['/own'] = '<p id=x>own page</p>';
    const b = await browser(); const ctx = await b.newContext();
    await signIn(ctx, 'admin@example.co.ke');
    const pg = await ctx.newPage();
    await pg.goto(EVIL.base + '/frame'); await settle(pg, 3000);
    const frames = pg.frames().filter(f => f !== pg.mainFrame());
    const own = frames.find(f => f.url().endsWith('/own'));
    assert.ok(own && /own page/.test(await own.textContent('body')), 'control: a frame that may be framed does load');
    const hati = frames.filter(f => !f.url().endsWith('/own'));
    assert.equal(hati.length, 3);
    for (const f of hati) {
      let txt = ''; try { txt = await f.evaluate(() => document.body ? document.body.innerText : ''); } catch (_) { txt = ''; }
      assert.ok(!/HaTi|Supply|Erik|Where the deal stands/.test(txt), 'HaTi content painted inside the other site: ' + f.url() + ' ' + txt.slice(0, 60));
    }
    await ctx.close();
  });
});

/* =========================================================================================== STEP 5: OTHER BROWSER RISKS */
describe('E16 step 5 — messages between windows, what the browser keeps, sign-out', () => {
  test('5.1 postMessage: one listener in HaTi, and it only follows an address on HaTi\'s own origin', () => {
    const hits = []; const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
      const rel = d + '/' + e.name; if (e.isDirectory()) walk(rel); else if (rel.endsWith('.js')) {
        const s = read(rel); const n = (s.match(/addEventListener\(\s*['"]message['"]|onmessage\s*=/g) || []).length; if (n) hits.push(rel + ':' + n); } } };
    walk('js');
    hits.push(...((read('index.html').match(/addEventListener\(\s*['"]message['"]/g) || []).map(() => 'index.html')));
    assert.deepEqual(hits.filter(x => !/^js\/(vendor|ocr|pdf)/.test(x)), ['js/push.js:1']);
    assert.match(read('js/push.js'), /x\.origin === location\.origin\) location\.href = x\.href/);
  });

  test('5.2 the service worker caches nothing and answers no fetch, so no contract survives sign-out in it', () => {
    const sw = read('js/push-sw.js');
    assert.doesNotMatch(sw, /addEventListener\(\s*['"]fetch['"]|caches\./);
  });

  test('5.3 GAP: contract answers carry no "no-store" — the browser may keep contract JSON on disk after sign-out', async () => {
    const r = await W.admin.raw('/api/contracts/MK-X1');
    assert.equal(r.status, 200);
    const cc = r.headers.get('cache-control');
    assert.ok(!/no-store/.test(cc || ''), 'GAP: Cache-Control is ' + JSON.stringify(cc));
  });

  test('5.4 GAP: a saved signature stays in the browser after sign-out and is OFFERED to the next person who signs there', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    await pg.evaluate(() => window.setSavedSignature({ form: 'typed', typedName: 'Amina Otieno', image: 'data:image/png;base64,iVBORw0KGgo=' }));
    await pg.evaluate(() => { try { logout(); } catch (_) { /* reloads */ } });
    await pg.waitForLoadState('load'); await settle(pg, 1500);
    /* someone else signs in on the same browser */
    await signIn(ctx, 'everything@example.co.ke');
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    const kept = await pg.evaluate(() => localStorage.getItem('hati_saved_sig'));
    assert.match(String(kept), /Amina Otieno/, 'the first person\'s signature is still stored');
    const offered = await pg.evaluate(() => { window.openSignaturePad({ name: 'Pat' }); return !!document.querySelector('#sig-pad [data-sig-tab="saved"]'); });
    assert.equal(offered, true, 'GAP: the pad offers the previous person\'s signature');
    await ctx.close();
  });

  test('5.5 after sign-out, Back does not bring the contract back on screen', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/#contract=MK-X1'); await settle(pg, 3000);
    assert.ok((await pg.textContent('body')).includes('Z1'), 'the contract was on screen');
    await pg.evaluate(() => { try { logout(); } catch (_) { /* reloads */ } });
    await pg.waitForLoadState('load'); await settle(pg, 2000);
    await pg.goBack().catch(() => {}); await settle(pg, 2500);
    const txt = await pg.textContent('body');
    assert.ok(!txt.includes('Supply Z1'), 'Back showed the contract after sign-out');
    await ctx.close();
  });

  test('5.6 the session cookie is out of reach of page script (document.cookie has no session)', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 1500);
    const name = W.admin.cookie.split('=')[0];
    assert.ok(!(await pg.evaluate(() => document.cookie)).includes(name + '='));
    await ctx.close();
  });
});
