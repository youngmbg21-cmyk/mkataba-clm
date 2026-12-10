/* E16 — BROWSER ATTACKS: a read-only audit (8 Dec 2026). Each test runs against a throwaway local HaTi (temp data
   folder, fake AI, no email) and, where the attack lives in a browser, against a REAL Chromium driven by Playwright.
   They PROVE what the code does today. A test that documents a weakness asserts the weakness and says so in its name
   ("GAP:"); when the weakness is fixed the test is FLIPPED, never deleted: its name says "FIXED (was GAP …)" and it
   asserts the fix.

   WHERE THE BROWSER COMES FROM: CHROMIUM_BIN, else /opt/pw-browsers/chromium (the cloud sessions' copy), else the copy
   `npx playwright-core install chromium` puts in the registry. With none of them the browser tests FAIL and say so —
   they are never skipped. GitHub's node-suite job installs the registry copy before the suite runs (E16 B6, 10 Dec 2026).

   THE FIXES (10 Dec 2026, E16 B1–B6): every screen escaper cleans quotes too (B1), the page rules let no script run
   that HaTi did not ship (B2), a change must come from HaTi's own page (B3), a saved signature belongs to one person
   (B4), the secure redirect goes to HaTi's own address (B5), and CI has the browser (B6). Each GAP below is flipped.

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

/* EVERY QUOTE-BLIND ESCAPER (E16 B1): a cleaner that turns & < > into entities but leaves " and ' alone. Each one
   found, named by the nearest definition before it, and every call to it inside its own scope checked: does the call
   sit inside a quoted attribute (title="${x(…)}")? Text between tags is safe with it; an attribute is not. */
function quoteBlindEscapers() {
  const files = []; const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
    const r = d + '/' + e.name; if (e.isDirectory()) walk(r); else if (r.endsWith('.js') && !/\/vendor\//.test(r)) files.push(r); } };
  walk('js'); files.push('server/server.js');
  const inAttr = (src, i) => { const lt = src.lastIndexOf('<', i), gt = src.lastIndexOf('>', i); if (lt <= gt) return false;
    const seg = src.slice(lt, i); const eq = Math.max(seg.lastIndexOf('="'), seg.lastIndexOf("='")); if (eq < 0) return false;
    return !seg.slice(eq + 2).includes(seg[eq + 1]); };
  const START = /replace\(\s*\/\[&<>\]\/g|replace\(\s*\/&\/g,\s*['"]&amp;['"]\s*\)/g;
  const out = [];
  for (const f of files) {
    const src = read(f);
    for (const m of src.matchAll(START)) {
      let end = m.index;
      for (;;) { const nl = src.indexOf('\n', end); if (nl < 0 || !/^\s*\.replace\(/.test(src.slice(nl + 1, nl + 200))) { end = nl < 0 ? src.length : nl; break; } end = nl + 1; }
      if (/&quot;|&#34;|&#x22;/.test(src.slice(m.index, end))) continue;
      const before = src.slice(Math.max(0, m.index - 260), m.index);
      const dm = [...before.matchAll(/(?:(?:const|let|var)\s+([\w$]+)\s*=|function\s+([\w$]+)\s*\()/g)].pop();
      const name = dm ? (dm[1] || dm[2]) : '(inline)';
      let attr = 0;
      if (dm) {
        const at = m.index - before.length + dm.index;
        const indent = (src.slice(src.lastIndexOf('\n', at) + 1, at).match(/^\s*/) || [''])[0].length;
        let e2 = src.length; if (indent > 0) { const re = new RegExp('\\n {0,' + (indent - 1) + '}\\S', 'g'); re.lastIndex = at; const mm = re.exec(src); if (mm) e2 = mm.index; }
        const re2 = new RegExp('(?<![\\w$.])' + name.replace(/\$/g, '\\$') + '\\(', 'g'); re2.lastIndex = end; let k;
        while ((k = re2.exec(src)) && k.index < e2) if (inAttr(src, k.index)) attr++;
      }
      out.push({ f, name, attr });
    }
  }
  return out;
}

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
      if ((n.startsWith('on') && (v.includes('__pwn') || v.includes('X19wd24'))) || (/^(href|src|action|formaction|srcdoc)$/.test(n) && /^\s*javascript:/i.test(v)))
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
async function startHttpsHati(env = {}) {
  const { spawn } = require('node:child_process');
  const os = require('node:os');
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-e16-'));
  const proc = spawn(process.execPath, [path.join(ROOT, 'server', 'server.js')], { env: { ...process.env, PORT: '0', HATI_DATA: dataDir,
    HATI_SECRET_KEY: require('node:crypto').randomBytes(32).toString('hex'), ANTHROPIC_API_KEY: '', RESEND_API_KEY: '', MAPPER_TOKEN: '',
    HATI_AGENTS_AUTO: 'off', HATI_TWO_STEP_REQUIRED: 'off', HATI_READ_GATE: 'off', HTTPS: 'true', TRUST_PROXY: '', APP_URL: '', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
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

/* THE REAL SEND SCREEN, opened as its own door opens it and filled as a person fills it (a name, an address, Negotiate),
   until the note box and Jambo's "Write it for me" are on screen */
async function openSendScreen(pg, id = 'MK-A2') {
  await pg.evaluate(async i => { const c = getContract(i); if (c._light && window.ensureFull) await ensureFull(c); try { closeModal(); } catch (_) { /* none open */ } openShareModal(c); }, id);
  await pg.waitForSelector('#sh-letter', { timeout: 15000 });
  await pg.fill('#sh-name', 'Erik Lund').catch(() => {});
  await pg.fill('#sh-email', 'erik@acme.example').catch(() => {});
  await pg.evaluate(() => { for (const q of ['[data-share-ch="email"]', '[data-share-purpose="negotiate"]']) { const b = document.querySelector(q); if (b && !b.disabled) b.click(); } });
  await pg.waitForSelector('[data-sh-nl-write]', { state: 'visible', timeout: 15000 });
}

/* ---------- another website ---------- */
let EVIL = null;   // a second site: localhost:<port> — a different SITE from 127.0.0.1, as another domain would be
function evilSite(pages) {
  return new Promise(res => {
    const s = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(pages[q.url.split('?')[0]] || 'evil'); });
    s.listen(0, '127.0.0.1', () => res({ base: 'http://localhost:' + s.address().port, stop: () => new Promise(z => s.close(z)), pages }));
  });
}
after(async () => { if (EVIL) await EVIL.stop(); });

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
  const r = await ctx.request.post(h.base + '/api/login', { data: { email, password: PASS[email] }, headers: { Origin: h.base } });   // a browser's sign-in form says where it is (E16 B3)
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
  test('1.0 control: the two detectors DO see a planted handler, so "nothing ran" below means something (re-pointed: on a page WITHOUT HaTi\'s rules, which now stop it, B2)', async () => {
    EVIL = EVIL || await evilSite({});
    EVIL.pages['/plain'] = '<p>a page with no rules</p>';
    const ran = []; const ctx = await watchedContext(await browser(), 'control', ran); const pg = await ctx.newPage();
    await pg.goto(EVIL.base + '/plain');
    await pg.evaluate(p => { document.body.insertAdjacentHTML('beforeend', p); }, P(999));
    await settle(pg, 800);
    assert.ok(ran.some(r => r[1] === 999), 'the binding saw the handler run: ' + JSON.stringify(ran));
    assert.ok((await planted(pg)).length >= 2, 'the observer saw both planted elements');
    await ctx.close();
    /* and on HaTi's own page the observer still sees a planted element (the rules stop it RUNNING, 3.3) */
    const ran2 = []; const { ctx: c2, pg: p2 } = await adminPage(ran2);
    await p2.goto(h.base + '/');
    await p2.evaluate(p => { document.body.insertAdjacentHTML('beforeend', p); }, P(998));
    await settle(p2, 800);
    assert.ok((await planted(p2)).length >= 2, 'the observer works on HaTi\'s page too');
    await c2.close();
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

  test('1.2 FIXED (was GAP: the template name reached the page live, 1.2b): the main app, every page and a planted contract\'s tabs and panels — nothing planted runs or reaches the page', async () => {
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
    assert.deepEqual(live, [], 'a planted handler reached the live page (the template name included, 1.2b)');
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

  test('1.2b FIXED (was GAP, HIGH: a template\'s name broke out of its hover title and RAN on a mouse move): the name is words, in the title and on the page', async () => {
    const name = 'Tpl Q" onmouseover="__pwn(66)" style="position:fixed;inset:0;z-index:99999;opacity:0.01';
    const shown = 'Avtal "Ström & Söner" — \'Åsa\' 🚀 <b>fet</b>';
    const made = await W.admin.json('/api/templates', { method: 'POST', body: { name, description: 'd', category: 'sales' } });
    assert.ok(made.template && made.template.name === name, 'the name is stored as typed (quotes kept, nothing stripped)');
    const made2 = await W.admin.json('/api/templates', { method: 'POST', body: { name: shown, description: 'd', category: 'sales' } });
    assert.equal(made2.template && made2.template.name, shown);
    for (const who of ['everything@example.co.ke', 'admin@example.co.ke']) {      // ANOTHER person, then the author's admin
      const ran = []; const { ctx, pg } = await adminPage(ran, who);
      await pg.goto(h.base + '/'); await settle(pg, 2500);
      await pg.evaluate(() => { try { setView('templates'); } catch (_) { /* fine */ } }); await settle(pg, 2000);
      await pg.mouse.move(300, 300); await pg.mouse.move(700, 450); await pg.mouse.move(1000, 600); await settle(pg, 800);
      assert.deepEqual(ran, [], who + ': nothing ran: ' + JSON.stringify(ran));
      assert.deepEqual(await planted(pg), [], who + ': nothing planted');
      const back = await pg.evaluate(([a, b]) => {
        const titles = Array.from(document.querySelectorAll('[title]')).map(e => e.getAttribute('title'));
        return { a: titles.includes(a), b: titles.includes(b), text: document.body.innerText };
      }, [name, shown]);
      assert.ok(back.a, who + ': the hover title reads back the planted name exactly, as words');
      assert.ok(back.b, who + ': quotes, &, Swedish letters, emoji and < > read back exactly in the title');
      assert.ok(back.text.includes(shown), who + ': the name is on the page as plain words: ' + shown);
      await ctx.close();
    }
    /* the cause is gone: the Templates page's escaper cleans quotes */
    assert.match(read('js/views/library.js'), /const _tplEsc=s=>String\(s\|\|''\)\.replace\(\/\[&<>"'\]\/g/);
  });

  test('1.2c FIXED (was GAP, HIGH: Jambo\'s drafted note went into a button attribute unescaped for quotes): on the REAL Send screen a planted note is harmless words', async () => {
    const NOTE = 'Thank you for the redlines on payment. We accept "net 45" as discussed" onmouseover="__pwn(77)" style="position:fixed;inset:0;z-index:99999;opacity:0.01 and \'Åsa\' & 🚀 agree.';
    /* a world whose AI stand-in streams its answer as the provider does, so Jambo's real path is driven end to end */
    const ai = await H.startScriptedAi();
    const hj = await H.startHati({ ANTHROPIC_BASE_URL: ai.base });
    try {
      await H.seedWorkspace(hj, { approvalRules: [] });
      const turn = [{ type: 'tool_use', id: 'tu_n', name: 'deliver_answer', input: { answer: 'Here is the note.', note: NOTE, citations: [] } }];
      ai.script(turn, turn, turn, turn);
      const ran = []; const ctx = await watchedContext(await browser(), 'send', ran);
      assert.equal((await ctx.request.post(hj.base + '/api/login', { data: { email: 'admin@example.co.ke', password: 'adminpassword1' }, headers: { Origin: hj.base } })).status(), 200);
      const pg = await ctx.newPage();
      await pg.goto(hj.base + '/'); await settle(pg, 2500);
      /* the real Send screen, opened the way its own doors open it */
      await openSendScreen(pg);
      /* the real "Write it for me" press: Jambo is asked through the server, the stand-in answers with the planted note */
      await pg.click('[data-sh-nl-write]');
      const card = await pg.waitForFunction(() => document.body.innerText.includes('net 45'), null, { timeout: 45000 }).then(() => true, () => false);
      assert.ok(card, 'Jambo\'s drafted note reached the real Send screen (the path was really driven)');
      for (const [x, y] of [[200, 200], [600, 400], [1000, 500], [1300, 700]]) await pg.mouse.move(x, y);
      await settle(pg, 800);
      assert.deepEqual(ran, [], 'nothing the AI wrote ran: ' + JSON.stringify(ran));
      assert.deepEqual(await planted(pg), [], 'no handler planted on the Send screen or in Jambo\'s panel');
      const words = await pg.evaluate(() => document.body.innerText);
      assert.ok(words.includes('"net 45" as discussed"'), 'the note shows its quotes as words');
      assert.ok(words.includes('\'Åsa\' & 🚀'), 'Swedish letters, & and emoji show as words');
      /* its Put-in press puts the words in the note box exactly */
      const put = await pg.$('[data-ig-note-put], [data-ai-send-note]');
      if (put) { await put.click(); await settle(pg, 600); assert.equal(await pg.inputValue('#sh-summary'), NOTE, 'the note box holds the words exactly'); }
      assert.deepEqual(ran, []);
      await ctx.close();
    } finally { await hj.stop(); await ai.stop(); }
    /* the string-building itself, under the real Send screen's own shareScreenSays, never makes a live attribute */
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    await openSendScreen(pg);
    const html = await pg.evaluate(n => window.aiSendNoteHtml(n), NOTE);
    assert.ok(html.includes('data-ai-send-words='), 'the real Send screen was open, so the button was built');
    assert.doesNotMatch(html, /onmouseover="__pwn/, 'no live attribute in what HaTi built');
    await pg.evaluate(x => { document.body.insertAdjacentHTML('beforeend', x); }, html);
    await pg.mouse.move(200, 200); await pg.mouse.move(600, 400); await settle(pg, 600);
    assert.deepEqual(ran, []); assert.deepEqual(await planted(pg), []);
    assert.equal(await pg.evaluate(() => document.querySelector('body > .ai-send-note [data-ai-send-words]').getAttribute('data-ai-send-words')), NOTE);
    await ctx.close();
  });

  test('1.2d FIXED (was GAP: quote-blind escapers fed quoted attributes in many places): none feeds an attribute now; the few left build contract wording only', () => {
    const qb = quoteBlindEscapers();
    console.log('E16 quote-blind escapers left:', JSON.stringify(qb.map(x => `${x.f} ${x.name} attr=${x.attr}`)));
    assert.deepEqual(qb.filter(x => x.attr), [], 'a quote-blind escaper\'s output lands inside a quoted attribute');
    /* the ones left on purpose — each builds a contract's own wording (text between tags, never an attribute),
       stored and fingerprinted as it stands, so its bytes are not changed */
    const LEFT = ['js/docx.js esc', 'js/docx.js escM', 'js/docx.js mk', 'js/docx.js e', 'js/negotiation.js _negoEsc', 'js/negotiation.js e',
      'js/pdfrich.js escText', 'js/richdoc.js esc', 'js/templateform.js TPLFORM_ESC', 'js/views/clauseeditor.js _cee',
      'js/views/contract.js esc', 'js/views/templatebuilder.js tbEscText', 'js/views/templatebuilder.js w', 'server/server.js esc', 'server/server.js html'];
    assert.deepEqual([...new Set(qb.map(x => `${x.f} ${x.name}`))].sort(), LEFT.slice().sort(), 'a new quote-blind escaper appeared, or one was fixed: update this list with its reason');
    /* the old "module-wide quote-blind escaper used in an attribute" inventory reads empty */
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
    assert.deepEqual(modLevel, []);
    /* no attribute is filled unquoted or single-quoted from data, where a quote-safe escaper would not be enough */
    const all = files.filter(f => !/\/vendor\//.test(f)).map(read).join('\n');
    assert.equal((all.match(/ (title|value|href|src|alt|class|id|style|data-[a-z-]+|aria-[a-z-]+)=\$\{/g) || []).length, 0, 'unquoted attribute');
    assert.equal((all.match(/[a-z]='\$\{/g) || []).length, 0, 'single-quoted attribute');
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

  test('1.9 FIXED (was GAP, low: the agreed-Word-file "open" window wrote the stored file address into HTML unescaped): the frame is built by the DOM', async () => {
    const src = read('js/views/handover.js');
    assert.doesNotMatch(src, /w\.document\.write\(`<iframe src="\$\{url\}"/, 'no address written into HTML');
    assert.match(src, /createElement\('iframe'\)[\s\S]{0,80}fr\.src = String\(url\)/, 'the address is set as a property, never parsed as markup');
    /* in a real browser: an address that would break out of src="…" opens nothing live */
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    const popups = [];
    ctx.on('page', p => popups.push(p));
    /* the stored file record as the server would hand it back, its address carrying a quote and markup */
    const BAD = 'data:application/octet-stream;base64,AAAA" onload="__pwn(91)"><img src=x onerror=__pwn(92)>';
    await pg.route('**/api/files/e16-bad', r => r.fulfill({ status: 200, contentType: 'application/json',
      body: JSON.stringify({ id: 'e16-bad', name: 'x.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', dataUrl: BAD }) }));
    await pg.evaluate(() => window.outsideOpenFile('e16-bad', 'x.docx'));
    await settle(pg, 1500);
    assert.ok(popups.length >= 1, 'the window opened (the path was really driven)');
    for (const p of popups) assert.equal(await p.evaluate(() => (document.querySelector('iframe') || {}).src || null).catch(() => 'gone'), BAD, 'the frame\'s address is the stored address, whole, as one value');
    for (const p of popups) { assert.deepEqual(await planted(p), [], 'nothing planted in the new window'); }
    assert.deepEqual(ran, [], 'nothing ran: ' + JSON.stringify(ran));
    await ctx.close();
  });
});

/* ================================================================================ STEP 2: CROSS-SITE REQUEST FORGERY */

describe('E16 step 2 — another website acting as the signed-in person (CSRF), CORS, redirects', () => {
  test('2.1 the session cookie is HttpOnly and SameSite=Lax; Secure and HSTS are added when HTTPS is on', async () => {
    const login = await h.client('x').raw('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
    const sc = login.headers.get('set-cookie') || '';
    assert.match(sc, /HttpOnly/); assert.match(sc, /SameSite=Lax/);
    assert.doesNotMatch(sc, /Secure/, 'plain http locally');
    const hs = await startHttpsHati();
    try {
      const r = await fetch(hs.base + '/api/setup', { method: 'POST', headers: { 'X-Forwarded-Proto': 'https', 'Content-Type': 'application/json', Origin: hs.base },
        body: JSON.stringify({ org: 'S Ltd', name: 'Sam', email: 'sam@s.example', password: 'sam-password-1', data: { uid: 1, contracts: [], settings: {} } }) });
      assert.equal(r.status, 200, 'set-up over https');
      assert.match(r.headers.get('set-cookie') || '', /HttpOnly; Path=\/; Max-Age=\d+; SameSite=Lax; Secure$/);
      assert.match(r.headers.get('strict-transport-security') || '', /max-age=\d+/);
    } finally { await hs.stop(); }
  });

  test('2.2 a form on another site that POSTs to HaTi is refused (re-pointed, B3: the Origin wall answers 403 before the missing cookie\'s 401) — the person stays signed in', async () => {
    EVIL = EVIL || await evilSite({});
    EVIL.pages['/csrf'] = `<form id=f method=POST action="${h.base}/api/logout"></form>`
      + `<form id=g method=POST enctype="text/plain" action="${h.base}/api/me/items"><input name='{"kind":"note","item":{"body":"forged","x":"' value='"}}'></form>`
      + '<script>document.getElementById("f").submit()</script>';
    const b = await browser(); const ctx = await b.newContext();
    await signIn(ctx, 'everything@example.co.ke');
    const pg = await ctx.newPage();
    const [resp] = await Promise.all([pg.waitForResponse(r => r.url().endsWith('/api/logout'), { timeout: 15000 }), pg.goto(EVIL.base + '/csrf')]);
    assert.equal(resp.status(), 403, 'the cross-site POST is refused at the Origin wall');
    assert.match(await resp.text(), /did not come from HaTi/);
    EVIL.pages['/csrf2'] = EVIL.pages['/csrf'].replace('getElementById("f")', 'getElementById("g")');
    const [r2] = await Promise.all([pg.waitForResponse(r => r.url().endsWith('/api/me/items'), { timeout: 15000 }), pg.goto(EVIL.base + '/csrf2')]);
    assert.equal(r2.status(), 403, 'a text/plain "JSON" form is refused too');
    const me = await ctx.request.get(h.base + '/api/bootstrap');
    assert.equal(me.status(), 200, 'the session survived');
    /* control: a top-level GET from the other site DOES carry the cookie (SameSite=Lax), which is why no GET may change data (2.5) */
    EVIL.pages['/nav'] = `<script>location.href=${JSON.stringify(h.base + '/api/bootstrap')}</script>`;
    const [r3] = await Promise.all([pg.waitForResponse(r => r.url().endsWith('/api/bootstrap'), { timeout: 15000 }), pg.goto(EVIL.base + '/nav')]);
    assert.equal(r3.status(), 200, 'a link from another site opens HaTi signed in');
    await ctx.close();
  });

  test('2.3 FIXED (was GAP: the server never checked Origin; SameSite=Lax was the only wall): a change from another website is refused 403, from HaTi\'s own page it goes through', async () => {
    const note = { kind: 'note', item: { body: 'written from somewhere' } };
    const evil = await W.admin.raw('/api/me/items', { method: 'POST', headers: { Origin: 'https://evil.example', Referer: 'https://evil.example/x', 'Sec-Fetch-Site': 'cross-site' }, body: note });
    assert.equal(evil.status, 403, 'another site: ' + evil.text.slice(0, 120));
    assert.match(evil.text, /did not come from HaTi/, 'the refusal says why, in words');
    const viaReferer = await W.admin.raw('/api/me/items', { method: 'POST', headers: { Origin: undefined, Referer: 'https://evil.example/page' }, body: note });
    assert.equal(viaReferer.status, 403, 'no Origin, another site\'s Referer');
    const nul = await W.admin.raw('/api/me/items', { method: 'POST', headers: { Origin: 'null' }, body: note });
    assert.equal(nul.status, 403, 'a sandboxed frame or data: page says "null"');
    const lookalike = await W.admin.raw('/api/me/items', { method: 'POST', headers: { Origin: h.base + '.evil.example' }, body: note });
    assert.equal(lookalike.status, 403, 'an address that only starts like ours');
    const silent = await W.admin.raw('/api/me/items', { method: 'POST', headers: { Origin: undefined }, body: note });
    assert.equal(silent.status, 403, 'signed in and says nothing: refused');
    const anonSilent = await h.client('nobody').raw('/api/login', { method: 'POST', headers: { Origin: undefined }, body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
    assert.equal(anonSilent.status, 403, 'NOT signed in and says nothing: refused too (only the listed doors are free)');
    const own = await W.admin.raw('/api/me/items', { method: 'POST', body: note });
    assert.equal(own.status, 200, 'HaTi\'s own page: ' + own.text.slice(0, 120));
    const ownRef = await W.admin.raw('/api/me/items', { method: 'POST', headers: { Origin: undefined, Referer: h.base + '/#home' }, body: note });
    assert.equal(ownRef.status, 200, 'no Origin but our own Referer (an older browser)');
    /* GET is never refused: a link from another site still opens HaTi (2.2), and no GET changes data (2.5) */
    assert.equal((await W.admin.raw('/api/bootstrap', { headers: { Origin: 'https://evil.example' } })).status, 200);
    /* the one door free of the check, and why: the Mailroom checks its own key and no browser calls it */
    const mail = await fetch(h.base + '/api/mailroom', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.notEqual(mail.status, 403, 'the Mailroom is reached and answers by its own key check (' + mail.status + ')');
    assert.match(SERVER, /function originGuard\(req, res, next\)/);
    assert.doesNotMatch(SERVER, /SameSite=None/, 'SameSite was not weakened');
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

  test('2.7 the Origin check for EVERY ROLE: signed out, Viewer, Editor, Admin, the other side on a link, a signer on a link, a removed admin — another site is refused, our own page is not', async () => {
    const EV = { Origin: 'https://evil.example' };
    const wall = r => r.status === 403 && /did not come from HaTi/.test(r.text);
    const rows = [];
    const check = async (who, client, url, body, method = 'POST') => {
      const bad = await client.raw(url, { method, headers: EV, body });
      const good = await client.raw(url, { method, body });
      rows.push(`${who}: evil ${bad.status}, own ${good.status}`);
      assert.ok(wall(bad), `${who}: another site refused (${bad.status} ${bad.text.slice(0, 80)})`);
      assert.ok(!wall(good), `${who}: HaTi's own page passes the Origin check (${good.status} ${good.text.slice(0, 80)})`);
    };
    /* signed out: the sign-in form itself (login forgery) */
    await check('signed out', h.client('e16-anon'), '/api/login', { email: 'admin@example.co.ke', password: 'wrong-password-x' });
    /* a Viewer */
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'viewer@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    const viewer = h.client('viewer@example.co.ke');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'viewer@example.co.ke', password: 'temporary-pass-1' } });
    await viewer.raw('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    await check('Viewer', viewer, '/api/me/items', { kind: 'note', item: { body: 'v' } });
    await check('Editor', W.unrestricted, '/api/me/items', { kind: 'note', item: { body: 'e' } });
    await check('Admin', W.admin, '/api/me/items', { kind: 'note', item: { body: 'a' } });
    /* the other side, on their negotiation link (no account, the token is their sign-in) */
    await check('the other side', h.client('e16-outsider'), '/api/shares/' + shareTok + '/messages', { author: 'Erik', body: 'hello', topic: 'contract' });
    /* a signer on a sign link */
    await H.nameASigner(W.admin, 'MK-B2');
    const sl = await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', purpose: 'sign', purposeChosen: 'sign', org: 'Highland Corporate Ltd', at: new Date().toISOString(),
        contract: { id: 'MK-B2', name: 'Signing', docText: 'Article 1\n\nAgreed wording.' } },
      channel: 'link', recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, purpose: 'sign', signerId: 'sg-cp-1' } });
    assert.ok(sl.token, 'a real sign link was made: ' + JSON.stringify(sl).slice(0, 160));
    await check('a signer on a link', h.client('e16-signer'), '/api/shares/' + sl.token + '/respond',
      { v: 1, kind: 'hati-response', id: 'MK-B2', action: 'comment', name: 'Grace Njeri', comment: 'A question first.', at: new Date().toISOString() });
    /* a removed admin, whose old cookie is still in their browser */
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Gone Admin', email: 'gone@example.co.ke', role: 'admin', password: 'temporary-pass-1' } });
    const gone = h.client('gone@example.co.ke');
    await gone.json('/api/login', { method: 'POST', body: { email: 'gone@example.co.ke', password: 'temporary-pass-1' } });
    const goneId = (await W.admin.json('/api/bootstrap')).users.find(u => u.email === 'gone@example.co.ke').id;
    await W.admin.json('/api/users/' + goneId, { method: 'DELETE' });
    const gBad = await gone.raw('/api/me/items', { method: 'POST', headers: EV, body: { kind: 'note', item: { body: 'g' } } });
    const gOwn = await gone.raw('/api/me/items', { method: 'POST', body: { kind: 'note', item: { body: 'g' } } });
    rows.push(`removed admin: evil ${gBad.status}, own ${gOwn.status}`);
    assert.ok(wall(gBad), 'a removed admin\'s old cookie from another site: refused at the Origin wall');
    assert.equal(gOwn.status, 401, 'and from our own page: no longer signed in');
    console.log('E16 Origin check by role:', JSON.stringify(rows));
  });

  test('2.8 route by route: EVERY change door (POST, PUT, PATCH, DELETE) refuses another website and a request that says nothing, but the listed free doors', async () => {
    const routes = []; const re = /^app\.(post|put|patch|delete)\(\s*['"`]([^'"`]+)/gm; let m;
    while ((m = re.exec(SERVER))) routes.push({ m: m[1].toUpperCase(), p: m[2] });
    assert.ok(routes.length >= 230, 'every change door found: ' + routes.length);
    const FREE = new Set(['POST /api/mailroom', 'POST /r/:token']);
    const open = [];
    for (const r of routes) {
      const url = r.p.replace(/:[A-Za-z_]+(\([^)]*\))?\??/g, 'e16x');
      const key = r.m + ' ' + r.p;
      for (const headers of [{ Origin: 'https://evil.example' }, { Origin: undefined }, { Origin: 'null' }]) {
        const x = await W.admin.raw(url, { method: r.m, headers, body: {} });
        const refused = x.status === 403 && /did not come from HaTi/.test(x.text);
        if (FREE.has(key)) { if (refused) open.push('FREE BUT REFUSED ' + key); }
        else if (!refused) open.push(`${key} [${headers.Origin}] → ${x.status}`);
      }
    }
    console.log('E16 change doors checked:', routes.length, '— free of the check:', JSON.stringify([...FREE]));
    assert.deepEqual(open, [], 'a change door another site or a silent request reaches');
  });

  test('2.6 FIXED (was GAP, low: the HTTPS redirect trusted the Host header): the secure redirect goes to HaTi\'s own address, never the one the request brought', async () => {
    assert.equal((SERVER.match(/res\.redirect\(/g) || []).length, 2);
    const t = await fetch(h.base + '/track/' + 'c'.repeat(40), { redirect: 'manual' });
    assert.equal(t.status, 404, 'an unknown tracking link goes nowhere');
    const ask = (hs, host) => new Promise((res, rej) => {
      http.get({ host: '127.0.0.1', port: hs.port, path: '/x?y=1', headers: { Host: host, 'X-Forwarded-Proto': 'http' } }, x => { x.resume(); res(x); }).on('error', rej);
    });
    const withApp = await startHttpsHati({ APP_URL: 'https://hati.example' });
    try {
      const r = await ask(withApp, 'evil.example');
      assert.equal(r.statusCode, 301);
      assert.equal(r.headers.location, 'https://hati.example/x?y=1', 'HaTi\'s configured address, the Host header ignored');
    } finally { await withApp.stop(); }
    const noApp = await startHttpsHati();
    try {
      const r = await ask(noApp, 'evil.example');
      assert.equal(r.statusCode, 400, 'with no address configured, no redirect is guessed');
      assert.equal(r.headers.location, undefined);
      /* Deep Check: the host's health check on plain http is answered, never refused (a refused one fails a deploy) */
      const hc = await new Promise((res, rej) => http.get({ host: '127.0.0.1', port: noApp.port, path: '/api/status', headers: { 'X-Forwarded-Proto': 'http' } }, x => { x.resume(); res(x); }).on('error', rej));
      assert.equal(hc.statusCode, 200, 'the health check is answered on http');
    } finally { await noApp.stop(); }
    /* Deep Check: with no APP_URL, the address the HOST gives HaTi (Render's RENDER_EXTERNAL_URL) is HaTi's own */
    const onRender = await startHttpsHati({ RENDER_EXTERNAL_URL: 'https://hati-own.example' });
    try {
      const r = await ask(onRender, 'evil.example');
      assert.equal(r.statusCode, 301);
      assert.equal(r.headers.location, 'https://hati-own.example/x?y=1', 'the platform\'s address for HaTi, the Host header ignored');
    } finally { await onRender.stop(); }
    /* the links HaTi writes into mail and pages never take their address from the Host header in production */
    assert.equal((SERVER.match(/req\.get\('host'\)|req\.headers\.host/g) || []).length, 2, 'the Host header is read in two places: reqOrigin and the Origin check');
    assert.match(SERVER, /const reqOrigin = req => \(req && process\.env\.NODE_ENV !== 'production'\)/);
  });
});

/* =========================================================================== STEP 3: CONTENT SECURITY POLICY, SCRIPTS */
describe('E16 step 3 — the page rules (CSP) and outside scripts', () => {
  test('3.1 FIXED (was GAP: scripts allowed \'unsafe-inline\', so ANY escaping slip ran): the policy in full — scripts are HaTi\'s own files and its two inline scripts by fingerprint, nothing else', async () => {
    const r = await fetch(h.base + '/');
    const csp = r.headers.get('content-security-policy');
    console.log('E16 CSP:', csp);
    /* the fingerprints are worked out HERE from index.html as it stands, not copied from the server */
    const idx = read('index.html');
    const inline = [...idx.matchAll(/<script(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
    assert.equal(inline.length, 2, 'index.html carries two inline scripts (old theme keys cleared; the Tailwind note)');
    const hashes = inline.map(x => "'sha256-" + require('node:crypto').createHash('sha256').update(x, 'utf8').digest('base64') + "'");
    assert.equal(csp, ["default-src 'self'", ["script-src 'self'", ...hashes, "'wasm-unsafe-eval' blob:"].join(' '), "worker-src 'self' blob:",
      "style-src 'self' 'unsafe-inline'", "font-src 'self' data:", "img-src 'self' data: blob:", "frame-src 'self' blob:",
      "connect-src 'self' blob: data: https://api.anthropic.com", "frame-ancestors 'self'", "base-uri 'self'", "form-action 'self'",
      "object-src 'none'"].join('; '));
    assert.doesNotMatch(csp, /'unsafe-eval'/);
    assert.doesNotMatch(csp, /script-src [^;]*'unsafe-inline'/, 'no inline handler or planted script may run');
    assert.doesNotMatch(csp, /script-src [^;]*'unsafe-hashes'/, 'no handler allowed by hash either');
    /* what is left (said, not hidden): styles still allow inline — thousands of style="" attributes; CSS cannot run code */
    assert.match(csp, /style-src 'self' 'unsafe-inline'/);
    /* and the rule set is the same on the public pages: the other side's page, the status page, the request check */
    for (const u of ['/deal/' + statusTok, '/api/bootstrap', '/js/app.js', '/r/' + 'a'.repeat(48)]) assert.equal((await fetch(h.base + u)).headers.get('content-security-policy'), csp, u);
    /* no inline handler or javascript: address is left in what HaTi ships, so none needs the rule loosened */
    const files = []; const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
      const rel = d + '/' + e.name; if (e.isDirectory()) { if (!/vendor/.test(e.name)) walk(rel); } else if (rel.endsWith('.js')) files.push(rel); } };
    walk('js');
    const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const handlers = files.flatMap(f => (strip(read(f)).match(/<[a-z][^<>]*\s on[a-z]+\s*=\s*["'][^"']*["']/gi) || []).map(x => f + ': ' + x.slice(0, 60)));
    assert.deepEqual(handlers, [], 'an inline on…= handler in HaTi\'s own markup');
    assert.equal((strip(idx).match(/\son[a-z]+\s*=\s*["']/gi) || []).length, 0, 'none in index.html');
    /* the pages the server builds itself, fetched: none carries an inline script or handler */
    for (const u of ['/deal/' + statusTok, '/r/' + 'a'.repeat(48), '/track/' + 'b'.repeat(40), '/deal/nope']) {
      const page = await (await fetch(h.base + u)).text();
      assert.equal((page.match(/<script\b(?![^>]*\bsrc=)/gi) || []).length, 0, u + ': no inline script');
      assert.equal((page.match(/<[a-z][^>]*\son[a-z]+\s*=/gi) || []).length, 0, u + ': no inline handler');
    }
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

  test('3.3 FIXED (was GAP: an inline handler ran under the live policy): in a real browser, a planted handler and a planted script do NOT run; HaTi\'s own scripts do', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    const blocked = []; pg.on('console', m => { if (/Content Security Policy/i.test(m.text())) blocked.push(m.text().slice(0, 120)); });
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    assert.equal(await pg.evaluate(() => typeof window.setView), 'function', 'HaTi\'s own scripts ran (the page works)');
    await pg.evaluate(() => localStorage.setItem('hati-dark', '1')); await pg.reload(); await settle(pg, 2000);
    assert.equal(await pg.evaluate(() => localStorage.getItem('hati-dark')), null, 'its first inline script (allowed by fingerprint) ran and cleared the old key');
    await pg.evaluate(() => {
      const d = document.createElement('div'); d.innerHTML = '<img src=x onerror=__pwn(301)><svg onload=__pwn(302)></svg>'; document.body.appendChild(d);
      const s = document.createElement('script'); s.textContent = '__pwn(303)'; document.body.appendChild(s);
      const a = document.createElement('a'); a.href = 'javascript:__pwn(304)'; a.id = 'e16-js'; a.textContent = 'x'; document.body.appendChild(a);
    });
    await pg.click('#e16-js').catch(() => {});
    await settle(pg, 800);
    assert.deepEqual(ran, [], 'nothing planted ran: ' + JSON.stringify(ran));
    assert.ok(blocked.length >= 1, 'the browser said the page rules stopped it: ' + JSON.stringify(blocked.slice(0, 2)));
    /* the same on the other side's page and the status page */
    for (const u of ['/#share=t:' + shareTok, '/deal/' + statusTok]) {
      const r2 = []; const c2 = await watchedContext(await browser(), 'pub', r2); const p2 = await c2.newPage();
      await p2.goto(h.base + u); await settle(p2, 2000);
      await p2.evaluate(() => { const d = document.createElement('div'); d.innerHTML = '<img src=x onerror=__pwn(311)>'; document.body.appendChild(d); });
      await settle(p2, 600);
      assert.deepEqual(r2, [], u + ': nothing planted ran');
      await c2.close();
    }
    /* a press that used to be an inline handler still works through its replacement (Close on a pop-up) */
    await pg.evaluate(() => { openModal('<div><p id="e16-m">x</p><button id="e16-close" data-press="close-modal">Close</button></div>'); });
    await pg.waitForSelector('#e16-m', { timeout: 5000 });
    await pg.click('#e16-close'); await settle(pg, 600);
    assert.equal(await pg.$('#e16-m'), null, 'the Close press closed the pop-up');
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

  test('5.4 FIXED (was GAP: a saved signature stayed after sign-out and was OFFERED to the next person): two people on one browser — sign-out clears it, a different person is never offered it, the same person still is', async () => {
    const SIG = { form: 'typed', typedName: 'Amina Otieno', image: 'data:image/png;base64,iVBORw0KGgo=' };
    const offered = pg => pg.evaluate(() => { window.openSignaturePad({ name: 'X' }); const on = !!document.querySelector('#sig-pad [data-sig-tab="saved"]'); try { closeModal(); } catch (_) { /* fine */ } return on; });
    const stored = pg => pg.evaluate(() => localStorage.getItem('hati_saved_sig'));
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    /* control: the same person keeps their own signature across a reload */
    await pg.evaluate(s => window.setSavedSignature(s), SIG);
    assert.match(String(await stored(pg)), /Amina Otieno/);
    await pg.reload(); await settle(pg, 2500);
    assert.equal(await offered(pg), true, 'CONTROL: the person who saved it is offered it again');
    /* Deep Check (B4 sibling): the template builder's unsaved drafts are one person's words too */
    const drafts = p => p.evaluate(() => localStorage.getItem('hati.v1.tbDrafts'));
    await pg.evaluate(() => localStorage.setItem('hati.v1.tbDrafts', JSON.stringify({ x: { body: 'Amina\'s unsaved clause' } })));
    await pg.reload(); await settle(pg, 2500);
    assert.match(String(await drafts(pg)), /unsaved clause/, 'CONTROL: the same person keeps their unsaved drafts across a reload');
    /* 1 — sign-out clears it */
    await pg.evaluate(() => { try { logout(); } catch (_) { /* reloads */ } });
    await pg.waitForLoadState('load'); await settle(pg, 1500);
    assert.equal(await stored(pg), null, 'sign-out removed the saved signature from the browser');
    assert.equal(await drafts(pg), null, 'sign-out removed the unsaved template drafts too');
    /* 2 — no sign-out at all (a session that ran out, a shared desk): a DIFFERENT person signs in on the same browser */
    await signIn(ctx, 'admin@example.co.ke');
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    await pg.evaluate(s => window.setSavedSignature(s), SIG);
    await pg.evaluate(() => localStorage.setItem('hati.v1.tbDrafts', JSON.stringify({ x: { body: 'first person draft' } })));
    await ctx.clearCookies();
    await signIn(ctx, 'everything@example.co.ke');
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    assert.equal(await stored(pg), null, 'the first person\'s signature is gone the moment another person signs in');
    assert.equal(await drafts(pg), null, 'and so are their unsaved template drafts');
    assert.equal(await offered(pg), false, 'the pad does not offer the previous person\'s signature');
    await ctx.close();
    /* 3 — the other side on two links in one browser: a signature saved on one link is not offered on another */
    const c3 = await (await browser()).newContext(); const p3 = await c3.newPage();
    await p3.goto(h.base + '/#share=t:' + shareTok); await settle(p3, 3500);
    await p3.evaluate(s => window.setSavedSignature(s), { ...SIG, typedName: 'Erik on link one' });
    assert.match(String(await stored(p3)), /Erik on link one/);
    assert.notEqual(await p3.evaluate(() => window.getSavedSignature()), null, 'CONTROL: the same link reads it back');
    await p3.goto(h.base + '/#share=t:' + statusTok); await p3.reload(); await settle(p3, 2500);
    assert.equal(await p3.evaluate(() => window.getSavedSignature()), null, 'another link in the same browser is not offered it');
    await c3.close();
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

/* ======================================================= STEP 6: THE ITEMS NOT CHECKED BEFORE, NOW TESTED BY RUNNING */
/* A PDF made here, byte by byte: its text and its title carry the planted text, and it asks the reader to run a script
   when opened (OpenAction JavaScript) — the trick a hostile PDF uses. */
function hostilePdf(text, title, { script = true } = {}) {
  const pdfStr = s => '(' + String(s).replace(/[\\()]/g, m => '\\' + m) + ')';
  /* enough ordinary wording around the planted line that the reader takes it for a document, not a scan */
  const lines = ['SUPPLY AGREEMENT', '1. Supply. The Supplier shall deliver the goods described in the order each week.', text,
    '2. Payment. The Buyer shall pay each invoice within thirty (30) days of receiving it.', '3. Term. This agreement runs for one year from signature.',
    '4. Notices. Notices are given in writing to the addresses above.', '5. Law. This agreement is governed by the laws of Kenya.'];
  const content = 'BT /F1 11 Tf 14 TL 60 760 Td ' + lines.map(l => `${pdfStr(l)} Tj T*`).join(' ') + ' ET';
  const objs = [
    script ? '<< /Type /Catalog /Pages 2 0 R /OpenAction 6 0 R >>' : '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    script ? `<< /S /JavaScript /JS ${pdfStr('__pwn(777)')} >>` : '<< >>',
    `<< /Title ${pdfStr(title)} /Author ${pdfStr(title)} >>`,
  ];
  let out = '%PDF-1.4\n'; const at = [];
  objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + at.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('');
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}
async function uploadThroughTheScreen(pg, file) {
  await pg.evaluate(() => openUploadModal());
  await pg.waitForSelector('#up-file', { state: 'attached', timeout: 10000 });
  await (await pg.$('#up-file')).setInputFiles(file);
  const got = await pg.waitForFunction(() => document.querySelector('#up-go, #up-next') ? 'ready'
    : ((document.getElementById('modal-root') || document.body).innerText.match(/was not taken[^\n]*|runs script[^\n]*/) || [null])[0], null, { timeout: 20000 }).then(x => x.jsonValue());
  if (got !== 'ready') return { refused: got };
  await pg.fill('#up-cp', 'Acme Ltd').catch(() => {});
  await pg.click('#up-next').catch(() => {});
  const t = await pg.$('#up-triage'); if (t && await t.isChecked()) await t.uncheck();
  await pg.waitForSelector('#up-go', { timeout: 10000 });
  await pg.click('#up-go');
  /* filed (its id), or refused where the person looks (the words HaTi said) */
  return pg.waitForFunction(n => { const c = (state.contracts || []).find(x => (x.upload || {}).fileName === n); if (c) return c.id;
    const said = (document.body.innerText.match(/[^\n]*(was not taken|runs script|never stores programs)[^\n]*/g) || []).find(x => x.includes(n)) || null;
    return said ? { refused: said } : null; }, file.name, { timeout: 20000 }).then(r => r.jsonValue());
}

describe('E16 step 6 — the items the first round did not run', () => {
  test('6.1 the sign link\'s own page: planted names show as words, nothing runs', async () => {
    await H.nameASigner(W.admin, 'MK-X1');
    const full = await W.admin.json('/api/contracts/MK-X1'); delete full._v;
    const sl = await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', v: 1, purpose: 'sign', purposeChosen: 'sign', org: 'Highland ' + P(3), contract: full },
      channel: 'link', recipient: { name: 'Grace ' + P(4), email: 'grace@client.co.ke' }, purpose: 'sign', signerId: 'sg-cp-1', message: 'Please sign ' + P(5) } });
    assert.ok(sl.token, 'a real sign link: ' + JSON.stringify(sl).slice(0, 160));
    const ran = []; const ctx = await watchedContext(await browser(), 'sign', ran); const pg = await ctx.newPage();
    await pg.goto(h.base + '/#share=t:' + sl.token); await settle(pg, 5000);
    for (const t of ['Signing', 'Sign']) { try { await pg.getByText(t, { exact: true }).first().click({ timeout: 2500 }); } catch (_) { /* fine */ } await settle(pg, 1200); }
    const text = await pg.textContent('body');
    assert.ok(/Z[1-5]"'><img/.test(text), 'the planted words reached the sign page as words');
    assert.deepEqual(ran, []); assert.deepEqual(await planted(pg), []);
    await ctx.close();
  });

  test('6.2 the approval link, the advice tracker, the request check and the deal page inside another site\'s frame: empty', async () => {
    const adv = await h.client('e16-adv').json('/api/advice/requests', { method: 'POST', body: { service: 'review',
      name: 'Nora ' + P(80), email: 'nora@client.example', company: 'Co ' + P(81), contractName: 'Deal ' + P(82), description: 'Please read ' + P(83) } });
    const advTok = adv.request && adv.request.token;
    assert.ok(advTok, 'an advice request was made: ' + JSON.stringify(adv).slice(0, 160));
    EVIL = EVIL || await evilSite({});
    const targets = ['/#contract=MK-X1&tab=sign&go=approval', '/#advice=t:' + advTok, '/r/' + 'a'.repeat(48), '/deal/' + statusTok];
    EVIL.pages['/frame2'] = targets.map((t, i) => `<iframe id=f${i} src="${h.base}${t}" width=400 height=300></iframe>`).join('');
    const b = await browser(); const ctx = await b.newContext();
    await signIn(ctx, 'admin@example.co.ke');
    const pg = await ctx.newPage();
    await pg.goto(EVIL.base + '/frame2'); await settle(pg, 3000);
    const frames = pg.frames().filter(f => f !== pg.mainFrame());
    assert.equal(frames.length, targets.length);
    for (const f of frames) {
      let txt = ''; try { txt = await f.evaluate(() => document.body ? document.body.innerText : ''); } catch (_) { txt = ''; }
      assert.ok(!/HaTi|Supply|Nora|Approve|Where the deal stands/.test(txt), 'painted inside the other site: ' + f.url() + ' ' + txt.slice(0, 60));
    }
    await ctx.close();
  });

  test('6.3 the advice tracker page (no account): what the customer typed shows as words, nothing runs', async () => {
    const service = Object.keys((await (await fetch(h.base + '/api/advice/rates')).json()).eta)[0];
    const adv = await h.client('e16-adv2').json('/api/advice/requests', { method: 'POST', body: { service,
      name: 'Nora ' + P(84), email: 'nora@client.example', company: 'Co ' + P(85), contractName: 'Deal ' + P(86), description: 'Please read ' + P(87) } });
    const ran = []; const ctx = await watchedContext(await browser(), 'advice', ran); const pg = await ctx.newPage();
    await pg.goto(h.base + '/#advice=t:' + adv.request.token); await settle(pg, 3500);
    const text = await pg.textContent('body');
    assert.ok(/Z8[4-7]"'><img/.test(text), 'the planted words reached the tracker as words');
    assert.deepEqual(ran, []); assert.deepEqual(await planted(pg), []);
    await ctx.close();
  });

  test('6.4 PDFs through the REAL upload screen: one that asks to run a script is refused at the door; one whose text and title are planted is filed and shows them as words', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    const bad = await uploadThroughTheScreen(pg, { name: 'Their_paper_with_script.pdf', mimeType: 'application/pdf', buffer: hostilePdf('Clause ' + P(90), 'Title ' + P(91)) });
    assert.ok(bad && bad.refused, 'the PDF that asks to run a script was refused on the screen: ' + JSON.stringify(bad));
    await pg.evaluate(() => { try { closeModal(); } catch (_) { /* fine */ } });
    const id = await uploadThroughTheScreen(pg, { name: 'Their_paper.pdf', mimeType: 'application/pdf', buffer: hostilePdf('Clause ' + P(92), 'Title ' + P(93), { script: false }) });
    assert.ok(typeof id === 'string', 'the plain PDF was filed through the upload screen: ' + JSON.stringify(id));
    await pg.goto(h.base + '/#contract=' + id); await settle(pg, 4000);
    await pg.mouse.move(500, 400); await pg.mouse.move(900, 500); await settle(pg, 600);
    const text = await pg.textContent('body');
    assert.ok(text.includes('Z92"\'><img'), 'the PDF\'s text reached the paper as words');
    assert.deepEqual(ran, [], 'nothing ran: ' + JSON.stringify(ran));
    assert.deepEqual(await planted(pg), []);
    await ctx.close();
  });

  test('6.5 click-through: the other side\'s file name becomes a contract name, then a template name — words everywhere, nothing runs', async () => {
    const { mkDocx, para } = require('../test/docxfix');
    /* the handler names the detector through atob, so the file-title cleaner (underscores to spaces) cannot defuse it */
    const theirName = 'Avtal Q" onmouseover="window[atob(\'X19wd24=\')](95)" style="position:fixed;inset:0;z-index:99999;opacity:0.01" x=\'Ö & 🚀';
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    const id = await uploadThroughTheScreen(pg, { name: theirName + '.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from(mkDocx([para('1. Supply. The supplier delivers each week.'), para('2. Payment. Within thirty days.')].join(''))) });
    assert.ok(typeof id === 'string', 'their Word file was filed through the upload screen: ' + JSON.stringify(id));
    const named = await pg.evaluate(i => getContract(i).name, id);
    assert.equal(named, theirName, 'the contract carries their file\'s name, quotes and all');
    /* the act behind "Save as template" (the same call its button makes) */
    await pg.evaluate(async i => { try { await nsCtrMake(getContract(i)); } catch (_) { /* the builder opens; fine */ } }, id);
    await settle(pg, 2500);
    const tpl = (await W.admin.json('/api/templates')).templates || [];
    assert.ok(tpl.some(t => String(t.name || '').startsWith('Avtal Q"')), 'a template was made under their name: ' + JSON.stringify(tpl.map(t => t.name)).slice(0, 200));
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    await pg.evaluate(() => { try { setView('templates'); } catch (_) { /* fine */ } }); await settle(pg, 2500);
    await pg.mouse.move(300, 300); await pg.mouse.move(700, 450); await pg.mouse.move(1100, 600); await settle(pg, 800);
    const text = await pg.evaluate(() => document.body.innerText);
    assert.ok(text.includes('Avtal Q"'), 'the template from their paper is listed under their name, as words');
    await pg.goto(h.base + '/#contract=' + id); await settle(pg, 3000);
    await pg.mouse.move(400, 300); await pg.mouse.move(900, 500); await settle(pg, 600);
    assert.deepEqual(ran, [], 'nothing ran: ' + JSON.stringify(ran));
    assert.deepEqual(await planted(pg), []);
    await ctx.close();
  });

  test('6.6 file downloads: a stored file comes back as data (JSON), never as a page; exports are attachments; every answer says nosniff', async () => {
    const refused = await W.admin.raw('/api/files', { method: 'POST', body: { name: 'paper.pdf', mime: 'application/pdf', dataUrl: 'data:application/pdf;base64,' + hostilePdf('x', 'y').toString('base64') } });
    assert.equal(refused.status, 400, 'a PDF that asks to run a script is never stored');
    const up = await W.admin.json('/api/files', { method: 'POST', body: { name: 'paper.pdf', mime: 'application/pdf', dataUrl: 'data:application/pdf;base64,' + hostilePdf('x', 'y', { script: false }).toString('base64') } });
    const fid = up.id || (up.file && up.file.id);
    assert.ok(fid, 'a PDF was stored: ' + JSON.stringify(up).slice(0, 120));
    const got = await W.admin.raw('/api/files/' + fid);
    assert.equal(got.status, 200);
    assert.match(got.headers.get('content-type') || '', /^application\/json/);
    assert.equal(got.headers.get('x-content-type-options'), 'nosniff');
    const csv = await W.admin.raw('/api/export/contracts.csv');
    assert.equal(csv.status, 200);
    assert.match(csv.headers.get('content-disposition') || '', /^attachment;/);
    assert.equal(csv.headers.get('x-content-type-options'), 'nosniff');
    for (const as of ['csv', 'pdf']) {
      const t = await W.admin.raw('/api/trail/export?as=' + as);
      if (t.status === 200) { assert.match(t.headers.get('content-disposition') || '', /^attachment;/, 'trail ' + as); assert.equal(t.headers.get('x-content-type-options'), 'nosniff'); }
    }
    assert.equal((await W.admin.raw('/api/files/nope')).status, 404, 'no file, no answer');
    assert.equal((await fetch(h.base + '/api/files/' + fid)).status, 401, 'signed out: refused');
  });

  test('6.7 what the browser keeps: every key in local and session storage and every cookie, listed; after sign-out no contract words and no signature are left', async () => {
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    for (const u of ['/#contract=MK-X1', '/#contract=MK-X1&tab=history']) { await pg.goto(h.base + u); await settle(pg, 2500); }
    await pg.evaluate(() => { try { setView('templates'); } catch (_) { /* fine */ } }); await settle(pg, 1200);
    await pg.evaluate(() => window.setSavedSignature({ form: 'typed', typedName: 'Amina Otieno', image: 'data:image/png;base64,iVBORw0KGgo=' }));
    const dump = () => pg.evaluate(async () => ({
      local: Object.keys(localStorage).sort(), session: Object.keys(sessionStorage).sort(),
      localText: Object.keys(localStorage).map(k => localStorage.getItem(k)).join('\n'),
      sessionText: Object.keys(sessionStorage).map(k => sessionStorage.getItem(k)).join('\n'),
      dbs: (indexedDB.databases ? (await indexedDB.databases()).map(d => d.name) : []), cookie: document.cookie }));
    const before = await dump();
    console.log('E16 browser storage while signed in:', JSON.stringify({ local: before.local, session: before.session, dbs: before.dbs, cookie: before.cookie }));
    const cookies = (await ctx.cookies()).map(c => `${c.name} httpOnly=${c.httpOnly} sameSite=${c.sameSite}`);
    console.log('E16 cookies:', JSON.stringify(cookies));
    assert.ok(cookies.every(c => /httpOnly=true/.test(c)), 'every cookie HaTi sets is out of page script\'s reach');
    await pg.evaluate(() => { try { logout(); } catch (_) { /* reloads */ } });
    await pg.waitForLoadState('load'); await settle(pg, 2000);
    const after = await dump();
    console.log('E16 browser storage after sign-out:', JSON.stringify({ local: after.local, session: after.session, dbs: after.dbs }));
    assert.equal(after.local.includes('hati_saved_sig'), false, 'the saved signature is gone');
    for (const w of ['Supply Z1', 'Acme Z2', 'Amina Otieno', 'Net-60']) {
      assert.ok(!after.localText.includes(w) && !after.sessionText.includes(w), `"${w}" is still kept in the browser after sign-out`);
    }
    assert.deepEqual(after.dbs, [], 'no browser database is left');
    assert.equal((await ctx.cookies()).filter(c => /hati/i.test(c.name)).length, 0, 'the session cookie is gone');
    await ctx.close();
  });

  test('6.8 every email HaTi SENDS (the real HTML, as the mail service gets it) shows planted names as words, opened in a real browser; the mail and PDF builders, counted', async () => {
    const hm = await H.startHatiWithMail();
    try {
      const Wm = await H.seedWorkspace(hm, { approvalRules: [] });
      await Wm.restricted.json('/api/intake', { method: 'POST', body: { title: 'NDA ' + P(60), need: 'Need ' + P(61), counterparty: 'Rift ' + P(62) } });
      const full = await Wm.admin.json('/api/contracts/MK-A2'); delete full._v;
      await Wm.admin.json('/api/contracts/MK-A2', { method: 'PUT', body: { contract: { ...full, name: 'Supply ' + P(1), counterparty: 'Acme ' + P(2) }, baseVersion: (await Wm.admin.json('/api/contracts/MK-A2'))._v } });
      const again = await Wm.admin.json('/api/contracts/MK-A2'); delete again._v;
      const sh = await Wm.admin.json('/api/shares', { method: 'POST', body: { payload: { kind: 'hati-share', v: 1, contract: again, org: 'Highland ' + P(3) },
        channel: 'email', recipient: { name: 'Erik ' + P(4), email: 'erik@acme.example' }, purpose: 'negotiate', message: 'Hello ' + P(5) } });
      await hm.client('e16-out').json('/api/shares/' + sh.token + '/messages', { method: 'POST', body: { author: 'Erik ' + P(40), body: 'Msg ' + P(41), topic: 'contract' } });
      await new Promise(r => setTimeout(r, 1500));
      console.log('E16 mail sent:', JSON.stringify(hm.mail.sent.map(m => [m.subject, !!(m.body && m.body.html)])).slice(0, 600));
      const mails = hm.mail.sent.filter(m => m.body && m.body.html);
      console.log('E16 HTML emails sent in this world:', mails.length, JSON.stringify(mails.map(m => m.subject)).slice(0, 300));
      assert.ok(mails.length >= 1, 'mail was sent with an HTML body');
      for (const m of hm.mail.sent) assert.ok(!/<img src=x onerror|<svg onload/i.test(String(m.body && m.body.html || '')), 'no live tag in ' + m.subject);
      assert.ok(mails.some(m => /Z\d/.test(m.body.html)), 'CONTROL: a planted name reached an email');
      const ran = []; const ctx = await watchedContext(await browser(), 'mail', ran); const pg = await ctx.newPage();
      for (const m of mails) {
        await pg.setContent(m.body.html); await pg.mouse.move(300, 300); await pg.mouse.move(700, 500); await settle(pg, 300);
        assert.deepEqual(await planted(pg), [], 'an email planted a handler: ' + m.subject);
      }
      assert.deepEqual(ran, [], 'nothing in any email ran (opened with no page rules at all, as a mail reader might)');
      await ctx.close();
    } finally { await hm.stop(); }
    /* the count of every place a mail or PDF builder puts text in (server): interpolations inside those builders */
    const mailFns = [...SERVER.matchAll(/^(?:async )?function (\w*(?:[Mm]ail|Email|Letter|Pdf)\w*)\(/gm)].map(m => m[1]);
    let holes = 0, escd = 0;
    for (const n of mailFns) {
      const i = SERVER.indexOf('function ' + n + '('); const j = SERVER.indexOf('\nfunction ', i + 10); const body = SERVER.slice(i, j > 0 ? j : i + 4000);
      for (const m of body.matchAll(/\$\{([^}]{1,120})\}/g)) { holes++; if (/(esc|Esc|escape)\w*\(/.test(m[1])) escd++; }
    }
    console.log('E16 mail and PDF builders:', mailFns.length, 'places text goes in:', holes, 'through an escaper by name:', escd);
    assert.ok(mailFns.length >= 10 && holes > 0, 'the builders were found and counted');
    /* a PDF HaTi writes (the trail export): it asks no reader to run anything */
    const t = await fetch(h.base + '/api/trail/export?as=pdf', { headers: { Cookie: W.admin.cookie } });
    if (t.status === 200) assert.doesNotMatch(Buffer.from(await t.arrayBuffer()).toString('latin1'), /\/JavaScript|\/JS\s*\(|\/OpenAction|\/Launch/);
  });

  test('6.9 the stream\'s colour, id and icon (B1 sibling): a planted value is refused by the server and never painted', async () => {
    const bad = [{ id: 'cf_ok', name: 'Fine', color: '#0e7490', ic: 'folder' },
      { id: 'cf_x" onmouseover="__pwn(97)', name: 'Bad id', color: '#be123c' },
      { id: 'cf_col', name: 'Bad colour', color: 'red;background:url(javascript:__pwn(98))" onmouseover="__pwn(99)', ic: 'folder"><img src=x onerror=__pwn(96)>' }];
    const r = await W.admin.raw('/api/settings/filing', { method: 'PUT', body: { valueStreams: bad } });
    assert.ok(r.status === 200 || r.status === 428, 'saved (or asks a current password): ' + r.status + ' ' + r.text.slice(0, 80));
    const settingsNow = async () => ((await W.admin.json('/api/bootstrap')).settings || {});
    const st = (await settingsNow()).valueStreams || [];
    if (r.status === 200) {
      assert.ok(st.some(v => v.id === 'cf_ok' && v.color === '#0e7490'), 'a plain stream is kept whole');
      assert.ok(!st.some(v => /__pwn/.test(JSON.stringify(v))), 'no planted shape was stored: ' + JSON.stringify(st));
    }
    /* the whole-settings save is held to the same shapes */
    const all = await settingsNow();
    await W.admin.raw('/api/settings', { method: 'PUT', body: { ...all, valueStreams: bad } });
    const st2 = (await settingsNow()).valueStreams || [];
    assert.ok(!st2.some(v => /__pwn/.test(JSON.stringify(v))), 'the whole-settings save stored no planted shape');
    /* and a browser holding an old planted copy paints nothing live */
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2000);
    await pg.evaluate(v => { localStorage.setItem('hati.v1.folders', JSON.stringify(v)); }, bad);
    await pg.evaluate(v => { try { state.settings.valueStreams = v; foldersFromSettings && foldersFromSettings(); } catch (_) { /* fine */ } }, bad);
    for (const v of ['register', 'templates', 'settings']) { await pg.evaluate(x => { try { setView(x); } catch (_) { /* fine */ } }, v); await settle(pg, 1200); }
    await pg.mouse.move(300, 300); await pg.mouse.move(800, 500); await settle(pg, 600);
    assert.deepEqual(ran, []); assert.deepEqual(await planted(pg), []);
    await ctx.close();
  });
  test('6.10 a logo\'s address (Deep Check, B1 sibling): a planted logo address cannot close its attribute in any page that draws a logo', async () => {
    const BAD = 'data:image/png;base64,AA" data-e16-logo="1" onerror="__pwn(95)';
    const ran = []; const { ctx, pg } = await adminPage(ran);
    await pg.goto(h.base + '/'); await settle(pg, 2500);
    const out = await pg.evaluate(bad => {
      const b = { logoUrl: bad, logoBlackUrl: bad, companyName: 'Acme "Ltd" & Söner 🙂', designId: (window.DOC_DESIGNS && DOC_DESIGNS[0] && DOC_DESIGNS[0].id) || null, logoPos: 'footer' };
      const c = { templateForm: {}, branding: b };
      const box = document.createElement('div'); document.body.appendChild(box);
      const parts = [];
      try { parts.push(window.templateBrandingHeaderHtml(c, {})); } catch (e) { parts.push('ERR ' + e.message); }
      try { parts.push(window.docDesignHeaderHtml(b, c, {})); } catch (e) { parts.push('ERR ' + e.message); }
      try { parts.push(window.docDesignFooterHtml(b, c, {})); } catch (e) { parts.push('ERR ' + e.message); }
      box.innerHTML = parts.join('');
      return { planted: box.querySelectorAll('[data-e16-logo]').length, srcs: [...box.querySelectorAll('img')].map(i => i.getAttribute('src')), errs: parts.filter(p => /^ERR /.test(p)), name: box.textContent.includes('Acme "Ltd" & Söner 🙂') };
    }, BAD);
    assert.deepEqual(out.errs, [], 'every logo builder ran');
    assert.equal(out.planted, 0, 'no planted attribute reached the page: ' + JSON.stringify(out));
    for (const src of out.srcs) assert.equal(src, BAD, 'a drawn logo carries the whole stored address as one value, never cut into attributes');
    assert.equal(out.name, true, 'the company name shows as written');
    await settle(pg, 600);
    assert.deepEqual(ran, []);
    /* every page-built picture address goes through a cleaner: none is written raw */
    const raw = []; const files = [];
    const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
      const r = d + '/' + e.name; if (e.isDirectory()) walk(r); else if (r.endsWith('.js') && !/\/vendor\//.test(r)) files.push(r); } };
    walk('js'); files.push('server/server.js');
    for (const file of files) {
      const src = read(file);
      for (const m of src.matchAll(/\b(?:src|href)="\$\{([^}]*)\}/g)) if (!/^\s*(?:[\w.]*(?:[Ee]sc|E|Attr|attr)\w*\(|e\(|eh\(|JAMBO_FACE|window\.sigImageSrc\?sigImageSrc\(saved\.image\)|String\(s\.image\))/.test(m[1])) raw.push(file + ': ' + m[1]);
    }
    assert.deepEqual(raw, [], 'picture and link addresses written raw into a page');
  });
});
