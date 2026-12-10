'use strict';
/* SECURITY ROUND 2 — RULE 16, THE LOOP CHECK (8 Dec 2026): "every loop has a clear end". HaTi is ONE Node process: one
   endless or very long run freezes every person on the platform. This file is the attack half of that check (the
   findings and the search commands are in the checklist doc, Audit results, Rule 16). Nothing is fixed here.
   House style: a test that documents a weakness asserts the weakness and says so in its name ("GAP:"); when the fix
   lands it is FLIPPED to "FIXED (was GAP …)", never deleted. A test that proves something already holds says "HOLDS". */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../test/helpers');
const { makeZip } = require('../server/heavy.js');

const ROOT = path.join(__dirname, '..');
const SERVER = fs.readFileSync(path.join(ROOT, 'server', 'server.js'), 'utf8');
const bodyOfFn = (src, head) => { const at = src.indexOf(head); assert.ok(at > -1, 'no ' + head); let d = 0, started = false;
  for (let i = src.indexOf('{', at); i < src.length; i++) { if (src[i] === '{') { d++; started = true; } else if (src[i] === '}') { d--; if (started && !d) return src.slice(at, i + 1); } } throw new Error('unbalanced ' + head); };
const DOCX = 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,';
const docx = xml => makeZip([{ name: '[Content_Types].xml', data: Buffer.from('<Types/>') }, { name: 'word/document.xml', data: Buffer.from(xml) }]);

/* the slowest answer to /api/status while `work()` runs: how long the whole server could not answer anyone else */
async function stallWhile(h, work) {
  let done = false, max = 0;
  const ping = (async () => { while (!done) { const a = Date.now(); try { await fetch(h.base + '/api/status'); } catch (_) {} max = Math.max(max, Date.now() - a); await new Promise(r => setTimeout(r, 10)); } })();
  const t0 = Date.now(); const out = await work(); const took = Date.now() - t0; done = true; await ping;
  return { out, took, stall: max };
}

describe('Rule 16 — loops over data the server is given', () => {
  let h, W, ai;
  before(async () => { ai = await H.startScriptedAi(); h = await H.startHati({ ANTHROPIC_BASE_URL: ai.base }); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); await ai.stop(); });
  const alive = async () => (await fetch(h.base + '/api/status')).status === 200;

  /* ---- 1  circular references ---- */
  test('HOLDS: a contract cannot be filed under itself, nor under its own child (no circle of parents can be made)', async () => {
    const mk = (id, parentId) => Object.assign(H.fixtureContract(id, 'Loop ' + id, 'Nordkust Industri AB', H.FOLDER_A, 1000, 'Draft', 'ARTICLE 1\nWords.'), parentId ? { parentId, relation: 'amendment' } : {});
    assert.equal((await W.admin.raw('/api/contracts/MK-L1', { method: 'PUT', body: { contract: mk('MK-L1'), baseVersion: 0 } })).status, 200);
    assert.equal((await W.admin.raw('/api/contracts/MK-L2', { method: 'PUT', body: { contract: mk('MK-L2', 'MK-L1'), baseVersion: 0 } })).status, 200);
    const got = await W.admin.json('/api/contracts/MK-L1');
    const circle = await W.admin.raw('/api/contracts/MK-L1', { method: 'PUT', body: { contract: Object.assign({}, got.contract || got, { parentId: 'MK-L2', relation: 'amendment' }), baseVersion: got.version != null ? got.version : 1 } });
    assert.equal(circle.status, 400, 'its own child as parent: ' + circle.text.slice(0, 100));
    const self = await W.admin.raw('/api/contracts/MK-L3', { method: 'PUT', body: { contract: mk('MK-L3', 'MK-L3'), baseVersion: 0 } });
    assert.equal(self.status, 400, 'itself as parent: ' + self.text.slice(0, 100));
    const t0 = Date.now();
    for (const p of ['/api/bootstrap', '/api/contracts?limit=50&offset=0', '/api/contracts/MK-L1', '/api/status']) assert.ok((await W.admin.raw(p)).status < 500, p);
    assert.ok(Date.now() - t0 < 5000 && await alive());
  });

  /* ---- 2  a body nested far deeper than any real record ---- */
  test('HOLDS: a record field nested 20,000 levels deep is refused at once (400), anywhere a record carries free-form data', async () => {
    const deep = '{"a":'.repeat(20000) + '1' + '}'.repeat(20000);
    for (const k of ['metadata', 'comments', 'changes', 'negotiation', 'audit', 'fields']) {
      const body = '{"contract":{"id":"MK-D-' + k + '","name":"Deep","counterparty":"X","folder":"proc","status":"Draft","' + k + '":' + deep + '},"baseVersion":0}';
      const t0 = Date.now();
      const r = await fetch(h.base + '/api/contracts/MK-D-' + k, { method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: W.admin.cookie, Origin: h.base }, body });
      const text = await r.text();
      assert.equal(r.status, 400, k + ': ' + r.status + ' ' + text.slice(0, 80));
      assert.ok(Date.now() - t0 < 2000, k + ' answered in ' + (Date.now() - t0) + ' ms');
    }
    assert.ok(await alive() && (await W.admin.raw('/api/bootstrap')).status === 200);
  });

  /* ---- 3  an outside service that always says "there is more" ---- */
  test('HOLDS: a model that asks for another tool turn forever is stopped after AI_CHAT_STEPS', async () => {
    ai.reset();
    let n = 0; for (let i = 0; i < 40; i++) ai.script(() => ({ content: [{ type: 'tool_use', id: 'tu_loop_' + (n++), name: 'search_hati', input: { query: 'supply' } }], stopReason: 'tool_use' }));
    const r = await W.admin.raw('/api/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'find supply' }], context: {} } });
    const m = /const AI_CHAT_STEPS = (\d+);/.exec(SERVER); const steps = Number(m && m[1]);
    assert.ok(steps > 0 && steps <= 12, 'the ceiling exists and is small: ' + steps);
    assert.ok(ai.calls.length >= 3, 'the loop really ran: ' + ai.calls.length + ' calls, answer ' + r.status + ' ' + r.text.slice(0, 80));
    assert.ok(ai.calls.length <= steps + 2, `the provider was asked ${ai.calls.length} times (ceiling ${steps}); the answer was ${r.status}`);
    assert.ok(r.status < 500 || /ERR-/.test(r.text));
  });
  test('HOLDS: a web lookup the provider keeps pausing is continued three times at most', async () => {
    const c = H.fixtureContract('MK-LK', 'Lookup', 'Nordkust Industri AB', H.FOLDER_A, 1000, 'Draft', 'ARTICLE 1\nWords.');
    assert.equal((await W.admin.raw('/api/contracts/MK-LK', { method: 'PUT', body: { contract: c, baseVersion: 0 } })).status, 200);
    ai.reset();
    for (let i = 0; i < 30; i++) ai.script(() => ({ content: [{ type: 'text', text: 'FACT: more to come' }], stopReason: 'pause_turn' }));
    const r = await W.admin.raw('/api/party-records/lookup', { method: 'POST', body: { name: 'Nordkust Industri AB', again: true } });
    assert.ok(r.status < 500 || /ERR-/.test(r.text), 'answered: ' + r.status);
    assert.ok(ai.calls.length >= 2, 'the loop really ran: ' + ai.calls.length + ' calls, answer ' + r.status + ' ' + r.text.slice(0, 80));
    assert.ok(ai.calls.length <= 3, 'the provider was asked ' + ai.calls.length + ' times (a ceiling of 3)');
  });

  /* ---- 4  the Word file: a tiny file that held every person's request (FIXED, 8 Dec 2026 round 2) ---- */
  test('FIXED (was GAP): a 0.6 KB Word file of unclosed tags no longer holds the server, however many tags', async () => {
    const run = async n => stallWhile(h, () => W.admin.raw('/api/templates/upload', { method: 'POST', body: { dataUrl: DOCX + docx('<w:p>'.repeat(n)).toString('base64'), fileName: 'x.docx' } }));
    const a = await run(40000), b = await run(400000);
    assert.equal(a.out.status, 400, 'refused ("no readable text"): ' + a.out.text.slice(0, 100));
    assert.equal(b.out.status, 400);
    assert.ok(b.stall < 600, `400,000 opening tags stopped the server answering anyone for ${b.stall} ms (was seconds at 40,000)`);
    assert.ok(b.took < 3000, `the refusal took ${b.took} ms`);
    assert.ok(await alive());
  });
  test('FIXED (was GAP): the other readers of Word markup (table rows, cells, struck-out words, tabs) also read it once', async () => {
    const run = n => stallWhile(h, () => W.admin.raw('/api/templates/upload', { method: 'POST', body: { dataUrl: DOCX + docx('<w:tbl><w:tr><w:tc><w:p><w:t>' + '<w:tr '.repeat(n) + '<w:tc '.repeat(n) + '<w:t '.repeat(n) + '<w:tab '.repeat(n)).toString('base64'), fileName: 'y.docx' } }));
    const b = await run(60000);
    assert.ok(b.stall < 600, `rows, cells, text runs and tabs left unclosed held the server ${b.stall} ms`);
    assert.ok(await alive());
  });
  test('FIXED (was GAP): a zip that unpacks to far more than it weighs is refused in plain words, not unpacked in full', async () => {
    const big = makeZip([{ name: '[Content_Types].xml', data: Buffer.from('<Types/>') }, { name: 'word/document.xml', data: Buffer.alloc(80 * 1024 * 1024) }]);
    assert.ok(big.length < 400 * 1024, 'the file is small: ' + big.length + ' bytes');
    const r = await stallWhile(h, () => W.admin.raw('/api/templates/upload', { method: 'POST', body: { dataUrl: DOCX + big.toString('base64'), fileName: 'bomb.docx' } }));
    assert.equal(r.out.status, 400, r.out.status + ' ' + r.out.text.slice(0, 120));
    /* 9 Dec 2026: the one file gate now looks BEFORE the template reader unpacks anything, so a zip bomb is refused by the
       gate from the zip's own list (fileZipInspect), in its own plain words, without being opened at all */
    assert.match(r.out.text, /a zip part that swells far past its packed size \(a zip bomb\)/);
    assert.equal(JSON.parse(r.out.text).fileRefused, true, 'refused by the gate, before the reader');
    assert.ok(await alive());
    /* and a file the gate lets through (it swells about 55 times, under its limit) that still unpacks past the reader's
       own ceiling is refused by the reader, in its plain words: the ceiling still holds behind the gate */
    const parts = []; for (let i = 0; i < 1280; i++) parts.push(require('node:crypto').randomBytes(1024), Buffer.alloc(63 * 1024));
    const wide = makeZip([{ name: '[Content_Types].xml', data: Buffer.from('<Types/>') }, { name: 'word/document.xml', data: Buffer.concat(parts) }]);
    const r2 = await stallWhile(h, () => W.admin.raw('/api/templates/upload', { method: 'POST', body: { dataUrl: DOCX + wide.toString('base64'), fileName: 'wide.docx' } }));
    assert.equal(r2.out.status, 400, r2.out.status + ' ' + r2.out.text.slice(0, 160));
    assert.match(r2.out.text, /unpacks to more than HaTi will read/);
    assert.ok(await alive());
    const bare = []; SERVER.split('\n').forEach((l, i) => { if (/inflate(Raw)?Sync\(/.test(l) && !/maxOutputLength/.test(l)) bare.push(i + 1); });
    assert.deepEqual(bare, [], 'every unpack call has an output limit; without: lines ' + bare.join(', '));
  });

  /* ---- 5  a mail service that never answers ---- */
  test('FIXED (was GAP): a mail provider that takes the call and never answers is given up on, and said so', async () => {
    const hm = await H.startHatiWithMail({ mode: 'hang' }, { MAIL_HTTP_TIMEOUT_MS: '1500' });
    try {
      const Wm = await H.seedWorkspace(hm);
      const t0 = Date.now();
      const r = await Wm.admin.json('/api/shares', { method: 'POST', body: { payload: { kind: 'hati-share', org: 'Highland Corporate Ltd', contract: { id: 'MK-A2', name: 'Mkataba Logistics', counterparty: 'Mkataba LLC' } }, channel: 'email', recipient: { name: 'Guliz Cetin', email: 'someone@example.com' } } });
      assert.ok(Date.now() - t0 < 12000, 'answered in ' + (Date.now() - t0) + ' ms');
      assert.equal(r.emailSent, false, 'a send that got no answer must not read as sent');
      assert.ok(/reach/i.test(String(r.emailError || '')), 'said: ' + r.emailError);
    } finally { await hm.stop(); }
  });
  test('FIXED (was GAP): a Jambo answer has a deadline of its own, beside the person\'s Stop', () => {
    const at = SERVER.indexOf('async function anthropicMessagesStream('); assert.ok(at > -1);
    const fn = SERVER.slice(at, at + 2500);
    assert.ok(/AbortSignal\.timeout\(AI_STREAM_MAX_MS\)/.test(fn) && /AbortSignal\.any\(/.test(fn));
  });

  /* ---- 6  wording of repeated "<" (the search-index text strip, richBodyToSearchText) ---- */
  test('FIXED (was GAP): a saved contract whose wording is repeated "<" no longer holds the server', async () => {
    const save = (id, n) => { const c = H.fixtureContract(id, 'Angle ' + n, 'Nordkust Industri AB', H.FOLDER_A, 1000, 'Draft', 'ARTICLE 1\nWords.'); c.format = 'rich'; c.redlineText = '<'.repeat(n);
      return W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: c, baseVersion: 0 } }); };
    const a = await stallWhile(h, () => save('MK-RX-1', 60000));
    const b = await stallWhile(h, () => save('MK-RX-2', 400000));
    assert.ok([200, 400, 413].includes(a.out.status) && await alive(), 'server still up: ' + a.out.status);
    assert.ok(b.stall < 600, 'the server could not answer anyone for ' + b.stall + ' ms (400,000 characters)');
  });
  test('FIXED (was GAP): the same text through the other markup readers (seal text, approval text, wording of a PDF, the safe copy) is read once', () => {
    const seal = require('../js/sealtext.js'), sa = require('../js/signapproval.js'), outside = require('../js/outside.js'), ds = require('../js/dealstands.js');
    const t = fn => { const t0 = Date.now(); fn(); return Date.now() - t0; };
    const lt = '<'.repeat(400000), cm = '<!--'.repeat(100000), tg = '<a'.repeat(200000), sp = ' '.repeat(200000) + 'x';
    assert.ok(t(() => { seal.sealPlainText(lt); seal.sealPlainText(cm); seal.sealPlainText(tg); }) < 1500, 'sealPlainText');
    assert.ok(t(() => { sa.saText(lt); sa.saText(tg); }) < 1500, 'saText');
    assert.ok(t(() => { ds.dpBlankLeft({ redlineText: lt, format: 'rich' }); }) < 1500, 'dpBlankLeft');
    assert.ok(t(() => { const f = outside.ohAgreedParas; f(sp); f('page ' + sp); }) < 1500, 'furniture lines of spaces');
  });
  test('FIXED (was GAP): a long "address" is not read again from every letter (the `.+@.+\\..+` test took the cube of its length)', async () => {
    const t0 = Date.now();
    const r = await W.admin.raw('/api/shares', { method: 'POST', body: { payload: { kind: 'hati-share', org: 'x', contract: { id: 'MK-A2', name: 'x', counterparty: 'x' } }, channel: 'email', recipient: { name: 'x', email: 'a'.repeat(190) + '@'.repeat(5) + 'a.'.repeat(0) } } });
    assert.ok(Date.now() - t0 < 2000 && r.status < 500, 'answered ' + r.status + ' in ' + (Date.now() - t0) + ' ms');
    assert.equal((SERVER.match(/\/\.\+@\.\+\\\.\.\+\//g) || []).length, 1, 'the old pattern stays only in the comment that explains it');
  });

  /* ---- 7  words lined up one by one (the Word file they signed) ---- */
  test('FIXED (was GAP): two very long paragraphs are not lined up word by word (a table of 400 million cells)', () => {
    const { ohLcsOps } = require('../js/outside.js');
    const a = Array.from({ length: 20000 }, (_, i) => 'w' + i), b = Array.from({ length: 20000 }, (_, i) => 'v' + i);
    const t0 = Date.now(); const r = ohLcsOps(a, b); const ms = Date.now() - t0;
    assert.ok(ms < 1000, 'took ' + ms + ' ms');
    assert.equal(r.ops.length, 40000); assert.ok(r.ops.every(o => o.t === 'd' || o.t === 'i'), 'read as taken out and put in again, never as kept');
    const small = ohLcsOps(['a', 'b', 'c'], ['a', 'x', 'c']);
    assert.deepEqual(small.ops.map(o => o.t), ['k', 'd', 'i', 'k'], 'small paragraphs are still lined up');
  });

  /* ---- 8  the sweeps that read the whole book ---- */
  test('FIXED (was GAP): the reminders and the daily brief read a book of 6,000 contracts without holding the server', async () => {
    const sqlite = require('node:sqlite');
    const body = ('ARTICLE 1\nPayment within 30 days of invoice.\nARTICLE 2\nThis agreement renews automatically for one year unless either party gives 60 days notice.\n').repeat(60);
    const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db')); d.exec('PRAGMA busy_timeout=5000; BEGIN');
    const ins = d.prepare('INSERT INTO contracts (id,json,name,counterparty,folder,status,value,expiry,is_upload,seq,version,updated_at,parent_id,contract_no) VALUES (?,?,?,?,?,?,?,?,0,?,1,?,NULL,NULL)');
    const base = (d.prepare('SELECT MAX(seq) m FROM contracts').get() || {}).m || 0;
    for (let k = 0; k < 6000; k++) { const c = H.fixtureContract('MK-S' + k, 'Supply ' + k, 'Party ' + (k % 300), H.FOLDER_A, 1000 + k, 'Signed', body);
      c.expiry = new Date(Date.now() + (k % 120) * 864e5).toISOString().slice(0, 10); c.signedAt = new Date().toISOString(); c.obligations = [{ id: 'ob' + k, title: 'Pay', due: c.expiry, status: 'open', side: 'us' }];
      ins.run(c.id, JSON.stringify(c), c.name, c.counterparty, c.folder, 'Signed', c.value, c.expiry, base + k + 1, new Date().toISOString()); }
    d.exec('COMMIT'); d.close();
    const rem = await stallWhile(h, () => W.admin.raw('/api/reminders/run', { method: 'POST', body: {} }));
    assert.equal(rem.out.status, 200, rem.out.text.slice(0, 120));
    assert.ok(rem.stall < 700, `the reminders held the server ${rem.stall} ms over a run of ${rem.took} ms (was 3,300 ms at 5,000 contracts)`);
    const brief = await stallWhile(h, () => W.admin.raw('/api/daily-brief/run', { method: 'POST', body: {} }));
    assert.equal(brief.out.status, 200); assert.ok(brief.stall < 700, `the daily brief held the server ${brief.stall} ms`);
    const prep = await stallWhile(h, () => W.admin.raw('/api/renewal-prep/run', { method: 'POST', body: {} }));
    assert.ok(prep.out.status < 500); assert.ok(prep.stall < 700, `renewal prep held the server ${prep.stall} ms`);
    const again = await Promise.all([W.admin.raw('/api/reminders/run', { method: 'POST', body: {} }), W.admin.raw('/api/reminders/run', { method: 'POST', body: {} })]);
    assert.ok(again.every(x => x.status === 200) && again.some(x => /"busy":true/.test(x.text)), 'a second run while one is going says it is busy and does not start over');
  });

  /* ---- 9  one person opening streams without end ---- */
  test('FIXED (was GAP): one person can hold 20 live streams; a 21st closes their oldest instead of adding another', async () => {
    const opened = [];
    const open = async () => { const ac = new AbortController(); const r = await fetch(h.base + '/api/live', { headers: { Cookie: W.admin.cookie }, signal: ac.signal }); const reader = r.body.getReader(); await reader.read(); opened.push({ ac, reader }); return reader; };
    try {
      const first = await open();
      for (let i = 0; i < 20; i++) await open();
      const end = await Promise.race([first.read().then(x => x.done), new Promise(r => setTimeout(() => r('still open'), 4000))]);
      assert.equal(end, true, 'the oldest stream was closed: ' + end);
    } finally { opened.forEach(o => { try { o.ac.abort(); } catch (_) { /* closed */ } }); }
  });

  /* ---- 10  the safety net: a frozen line ends the process ---- */
  test('HOLDS: the freeze watchdog ends a process whose main line stops, and leaves a healthy one alone', async () => {
    const { spawn } = require('node:child_process');
    const run = (code, ms) => new Promise(resolve => { const c = spawn(process.execPath, ['-e', code], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }); let err = ''; c.stderr.on('data', d => { err += d; });
      const t = setTimeout(() => { c.kill('SIGTERM'); }, ms); c.on('exit', (code2, sig) => { clearTimeout(t); resolve({ code2, sig, err }); }); });
    const start = "require('./server/watchdog.js').startWatchdog({ seconds: 2, beatMs: 200, everyMs: 300 });";
    const frozen = await run(start + 'setTimeout(() => { for (;;) {} }, 500);', 15000);
    assert.equal(frozen.sig, 'SIGKILL', 'a frozen line was ended: ' + JSON.stringify(frozen));
    assert.match(frozen.err, /\[watchdog\]/);
    const healthy = await run(start + 'setInterval(() => {}, 100);', 5000);
    assert.equal(healthy.sig, 'SIGTERM', 'a healthy process was left alone: ' + JSON.stringify(healthy));
    const off = require('../server/watchdog.js').startWatchdog({ seconds: 0 });
    assert.equal(off, false, '0 turns it off');
  });

  test('HOLDS: a job that asked the watchdog for time (the backup) is not ended; the backup asks for it', async () => {
    const { spawn } = require('node:child_process');
    const run = (code, ms) => new Promise(resolve => { const c = spawn(process.execPath, ['-e', code], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }); let err = ''; c.stderr.on('data', d => { err += d; });
      const t = setTimeout(() => { c.kill('SIGTERM'); }, ms); c.on('exit', (code2, sig) => { clearTimeout(t); resolve({ code2, sig, err }); }); });
    const w = "const W = require('./server/watchdog.js'); W.startWatchdog({ seconds: 2, beatMs: 200, everyMs: 300 });";
    const graced = await run(w + "setTimeout(() => { W.watchdogGrace(60000); const e = Date.now() + 5000; while (Date.now() < e) {} setInterval(() => {}, 100); }, 500);", 9000);
    assert.equal(graced.sig, 'SIGTERM', 'a job that asked for time was left alone: ' + JSON.stringify(graced));
    assert.match(SERVER, /watchdogGrace\(/, 'backupNow asks for time before VACUUM INTO');
  });

  test('FIXED (was GAP): the file sniffer and the template-from-contract span swap no longer search again and again', () => {
    assert.match(SERVER, /function fileTagHas\(/);
    assert.match(SERVER, /srvSpanSwap\(html,/);
    const m = SERVER.match(/function fileTagHas[\s\S]*?\n\}/);
    assert.ok(m, 'fileTagHas found');
    const fileTagHas = new Function(m[0] + '; return fileTagHas;')();
    const big = '<img '.repeat(100000), t0 = Date.now();
    assert.equal(fileTagHas(big, /<img\s/gi, /\son[a-z]+\s*=/i), false);
    assert.equal(fileTagHas('<img src=x onerror=alert(1)>', /<img\s/gi, /\son[a-z]+\s*=/i), true);
    assert.ok(Date.now() - t0 < 600, 'fast on 100k repeats: ' + (Date.now() - t0) + ' ms');
  });

  /* ---- 11  the small ones, pinned in the code they live in ---- */
  test('FIXED (was GAP): the small ones — working-day walk, monthly-report note, uncaught errors, one start of the watchdog', () => {
    assert.match(bodyOfFn(SERVER, 'function adviceAddBusinessDays('), /Math\.min\(Number\(days\) \|\| 0, 2600\)/);
    assert.match(bodyOfFn(SERVER, 'async function monthlyReportSweep('), /srvOnceTake\('mrfail:'/);
    assert.match(SERVER, /process\.on\('uncaughtException'/);
    assert.match(SERVER, /require\('\.\/watchdog\.js'\)\.startWatchdog\(\)/);
    assert.match(bodyOfFn(SERVER, 'function liveOpen('), /LIVE_PER_KEY_MAX/);
  });
});
