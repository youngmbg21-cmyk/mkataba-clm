/* SECURITY ROUND 2 — DEEP CHECK FIXES (8 Dec 2026).
   An independent reviewer read tonight's security work and found five gaps. Each is proved here through the REAL
   server (its routes, its database file read byte for byte, a real process killed) or the REAL browser files run in a
   sandbox with the one shared money core (js/jurisdiction.js). Nothing inside the server is mocked; the crash and the
   failing clear are made by the database itself (a trigger the test adds to the live file), never by a test-only branch.
   1. E11  — the phone-alert private key (pushVapid) is sealed at rest like the AI and mail keys, and push still signs.
   2. Rule 5 — the money sums the earlier work missed count in whole cents (0.1 + 0.2 = 0.3, through the real route).
   3. Rules 6 + 12 — the Mailroom, when on, answers "who are you?" before it reads the body's shape, and writes every
      refusal down; a share link's token is checked before any file in the body is scanned. (With the Mailroom OFF an
      odd body is still 400, not 404: two existing tests pin that — waiting for the owner.)
   4. Rule 13 — the Mailroom marks its job done in the same transaction that files the email: a crash between the two
      can no longer file an email with no Message-ID twice.
   5. Rule 8 — a failed clear of "who is writing" is said in the log and can never pin that person on a later write from
      outside the app; the start-up clears a writer an older run left behind.
   Every test here was RED at the parent (c191b76) but the source guard marked "(guard)". */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const http = require('node:http');
const crypto = require('node:crypto');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const rawDb = dir => Buffer.concat(['hati.db', 'hati.db-wal', 'hati.db-shm']
  .map(f => { try { return fs.readFileSync(path.join(dir, f)); } catch (_) { return Buffer.alloc(0); } }));
const holds = (dir, s) => rawDb(dir).includes(Buffer.from(String(s), 'utf8'));
const withDb = (dir, fn) => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); d.exec('PRAGMA busy_timeout = 5000');
  try { return fn(d); } finally { d.close(); } };
const until = async (fn, ms = 15000, step = 50) => { const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, step)); } };
const killed = async h => { h.proc.kill('SIGKILL'); if (h.proc.exitCode == null) await new Promise(r => h.proc.on('exit', r)); await h.ai.stop(); };
const signIn = async (h, email = 'admin@example.co.ke', password = 'adminpassword1') => {
  const c = h.client('c-' + Math.random()); await c.json('/api/login', { method: 'POST', body: { email, password } }); return c; };
const b64u = b => Buffer.from(b).toString('base64url');

/* ======================================================================================================== 1. E11 */
/* A PHONE AND A PUSH SERVICE, as f865 has them: the service checks HaTi's VAPID signature the way a real one does */
function makePhone() { const ec = crypto.createECDH('prime256v1'); ec.generateKeys(); const auth = crypto.randomBytes(16);
  return { keys: { p256dh: b64u(ec.getPublicKey()), auth: b64u(auth) } }; }
function startPushService() {
  const got = [];
  const server = http.createServer((req, res) => { const parts = []; req.on('data', d => parts.push(d));
    req.on('end', () => { got.push({ url: req.url, headers: req.headers }); res.writeHead(201); res.end(); }); });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r({ base: 'http://127.0.0.1:' + server.address().port, got,
    stop: () => new Promise(x => server.close(x)) })));
}
function vapidOk(headers, pub, origin) {
  const m = /^vapid t=([^,]+), k=(.+)$/.exec(String(headers.authorization || ''));
  if (!m || m[2] !== pub) return false;
  const [hd, p, sig] = m[1].split('.');
  const key = Buffer.from(pub, 'base64url');
  const verifier = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64u(key.subarray(1, 33)), y: b64u(key.subarray(33)) } });
  const ok = crypto.verify('sha256', Buffer.from(hd + '.' + p), { key: verifier, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url'));
  return ok && JSON.parse(Buffer.from(p, 'base64url')).aud === origin;
}
const vapidRow = dir => withDb(dir, d => { const r = d.prepare("SELECT json FROM settings WHERE key='pushVapid'").get(); return r ? JSON.parse(r.json) : null; });

describe('E11 — the phone-alert private key is sealed at rest, and push still signs', () => {
  let push;
  before(async () => { push = await startPushService(); });
  after(async () => { await push.stop(); });

  test('a key HaTi makes is stored sealed (only the public half readable), and the first alert is signed with it', async () => {
    const h = await H.startHati({ PUSH_ENDPOINT_TEST_PREFIX: push.base });
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      const pub = (await W.admin.json('/api/push/key')).key;
      const row = vapidRow(h.dataDir);
      assert.equal(row.pub, pub, 'the public half is kept as it is (it is handed to every browser)');
      assert.match(String(row.priv), /^enc:v1:/, 'the private half is stored sealed, not as the raw key: ' + String(row.priv).slice(0, 12));
      const n = push.got.length;
      const r = await W.admin.json('/api/push/subscribe', { method: 'POST', body: { endpoint: push.base + '/ep/fresh', keys: makePhone().keys } });
      assert.equal(r.delivered, true, 'the first alert still goes');
      assert.ok(vapidOk(push.got[n].headers, pub, push.base), 'and the push service can still tell it is HaTi');
    } finally { await h.stop(); }
  });

  test('a key an older HaTi kept in plain is sealed on start: the raw database (and its log) no longer holds it, the same key still signs', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-dc-e11-'));
    const KEY = crypto.randomBytes(32).toString('hex');
    const env = { HATI_DATA: dir, HATI_SECRET_KEY: KEY, PUSH_ENDPOINT_TEST_PREFIX: push.base };
    const h1 = await H.startHati(env);
    await H.seedWorkspace(h1, { approvalRules: [] });
    await killed(h1);
    const ec = crypto.createECDH('prime256v1'); ec.generateKeys();
    const LEG = { pub: b64u(ec.getPublicKey()), priv: b64u(ec.getPrivateKey()) };
    withDb(dir, d => d.prepare("INSERT INTO settings (key,json) VALUES ('pushVapid',?) ON CONFLICT(key) DO UPDATE SET json=excluded.json")
      .run(JSON.stringify(LEG)));
    assert.ok(holds(dir, LEG.priv), 'the stage really holds the plain private key before the restart');
    const h2 = await H.startHati(env);
    try {
      assert.equal(holds(dir, LEG.priv), false, 'the plain private key is still readable in hati.db / -wal after the start-up pass');
      const row = vapidRow(dir);
      assert.match(String(row.priv), /^enc:v1:/);
      const admin = await signIn(h2);
      assert.equal((await admin.json('/api/push/key')).key, LEG.pub, 'the same key pair, not a new one');
      const n = push.got.length;
      const r = await admin.json('/api/push/subscribe', { method: 'POST', body: { endpoint: push.base + '/ep/legacy', keys: makePhone().keys } });
      assert.equal(r.delivered, true);
      assert.ok(vapidOk(push.got[n].headers, LEG.pub, push.base), 'signed with the key that was sealed, opened only to sign');
    } finally { await h2.stop(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  });

  test('ATTACK (tampered): a changed sealed private key is refused — nothing is signed with it, and it is never quietly replaced', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-dc-e11-'));
    const KEY = crypto.randomBytes(32).toString('hex');
    const env = { HATI_DATA: dir, HATI_SECRET_KEY: KEY, PUSH_ENDPOINT_TEST_PREFIX: push.base };
    const h1 = await H.startHati(env);
    const W1 = await H.seedWorkspace(h1, { approvalRules: [] });
    await W1.admin.json('/api/push/key');
    await killed(h1);
    const row = vapidRow(dir);
    assert.match(String(row.priv), /^enc:v1:/, 'sealed to begin with');
    const i = row.priv.length - 6;
    const bad = { ...row, priv: row.priv.slice(0, i) + (row.priv[i] === 'A' ? 'B' : 'A') + row.priv.slice(i + 1) };
    withDb(dir, d => d.prepare("UPDATE settings SET json=? WHERE key='pushVapid'").run(JSON.stringify(bad)));
    const h2 = await H.startHati(env);
    try {
      const admin = await signIn(h2);
      const n = push.got.length;
      const k = await admin.raw('/api/push/key');
      assert.notEqual(k.status, 200, 'no key is handed out for a private half that does not open');
      const s = await admin.raw('/api/push/subscribe', { method: 'POST', body: { endpoint: push.base + '/ep/tampered', keys: makePhone().keys } });
      assert.notEqual(s.json && s.json.delivered, true, 'nothing is delivered');
      assert.equal(push.got.length, n, 'nothing was signed and sent');
      assert.deepEqual(vapidRow(dir), bad, 'the stored value is left as it is (refused where read), never overwritten by a new key');
    } finally { await h2.stop(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  });
});

/* ======================================================================================================= 2. Rule 5 */
/* the browser's own files, run in a sandbox beside the one money core they read */
function browserBox(files, extra = {}) {
  const box = { console, Intl, Date, Math, JSON, Number, String, Array, Object, Map, Set, BigInt, ...extra };
  box.window = box; box.globalThis = box;
  vm.createContext(box);
  for (const f of ['js/jurisdiction.js', ...files]) vm.runInContext(read(f), box, { filename: f });
  box.fxSetHomeReader(() => 'KES'); box.fxSetRatesReader(() => ({}));
  return box;
}
const twoCents = (id, value, extra) => ({ id, name: 'Deal ' + id, counterparty: 'Party ' + id, status: 'Signed', folder: 'proc', value,
  metadata: { value, currency: 'KES' }, ...(extra || {}) });

describe('Rule 5 — the sums the earlier work missed count in whole cents', () => {
  test('GET /api/book/snapshots: 0.10 in one stream and 0.20 in another add to exactly 0.30 (the real route)', async () => {
    const h = await H.startHati();
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [], contracts: [
        H.fixtureContract('DC-M1', 'Ten cents', 'Kalimo Sugar', H.FOLDER_A, 0.1, 'Signed'),
        H.fixtureContract('DC-M2', 'Twenty cents', 'Navira Supermarkets', H.FOLDER_B, 0.2, 'Signed'),
      ] });
      const snaps = (await W.admin.json('/api/book/snapshots')).snapshots;
      assert.ok(snaps.length >= 1, 'this month\'s picture is taken');
      const last = snaps[snaps.length - 1];
      assert.equal(last.byFolder[H.FOLDER_A].value, 0.1); assert.equal(last.byFolder[H.FOLDER_B].value, 0.2);
      assert.equal(last.value, 0.3, 'the book\'s total across streams: ' + last.value);
    } finally { await h.stop(); }
  });

  test('the chart\'s "Other" slice and a stream\'s value (js/aichart.js) add 0.1 + 0.2 to 0.3', () => {
    const cs = [];
    for (let i = 0; i < 10; i++) cs.push(twoCents('BIG' + i, 1000 + i));
    cs.push(twoCents('T1', 0.1), twoCents('T2', 0.2));
    const box = browserBox(['js/aichart.js'], { state: { contracts: cs }, FOLDERS: { proc: { name: 'Procurement' } } });
    const rows = box._acBreakdownRows('counterparty', 'value');
    const other = rows.find(r => r.label === 'Other');
    assert.ok(other, 'the tail is folded into Other');
    assert.equal(other.value, 0.3, 'Other: ' + other.value);
    const s = box._acBreakdownRows('stream', 'value');
    assert.equal(s.find(r => r.label === 'Procurement').value, cs.reduce((a, c) => box.fxPlus(a, c.value), 0));
  });

  test('the Home map\'s stage total (js/views/home.js hmMapData) is exact', () => {
    const box = browserBox(['js/views/home.js']);
    const d = box.hmMapData({ money: true, cs: [], book: [], stages: [{ k: 'drafting', n: 1, val: 0.1 }, { k: 'review', n: 1, val: 0.2 }] });
    assert.equal(d.total.v, 0.3, 'total: ' + d.total.v);
  });

  test('a duty band\'s money and the money roll (js/obligations.js) add 0.1 + 0.2 to 0.3', () => {
    const box = browserBox(['js/obligations.js'], { daysUntil: () => 365 });   // a date reader the duty's state asks: far off, open
    const obs = [{ id: 'o1', amount: 0.1, status: 'open', due: '2099-01-01' }, { id: 'o2', amount: 0.2, status: 'open', due: '2099-01-01' }];
    assert.equal(box.obligationBandTotal(obs), 0.3);
    const roll = box.obligationRoll(obs);
    assert.equal(roll.committed, 0.3); assert.equal(roll.outstanding, 0.3);
  });

  test('ODD VALUES: a party list\'s sum with no list reader (js/views/customers.js cuSum) and an empty or missing value add nothing', () => {
    const box = browserBox(['js/views/customers.js']);
    assert.equal(box.cuSum([{ value: 0.1 }, { value: 0.2 }, { value: '' }, {}, null]), 0.3);
  });

  test('every money sum the reviewer named, and every other one the sweep found, now goes through the exact helpers', () => {
    /* each site's old float expression — gone; and its region reads fxPlus / fxMinor */
    const gone = [
      ['server/server.js', 'value += x.value'],
      ['js/views/calendar.js', 'inBand.reduce((s,r)=>s+(r.value||0),0)'],
      ['js/views/home.js', 'stages.reduce((a,s)=>a+(s.v||0),0)'],
      ['js/aichart.js', 'rows.slice(AC_BD_TOPN).reduce((s, r) => s + r.value, 0)'],
      ['js/aichart.js', 'reduce((s, c) => s + _acVal(c), 0)'],
      ['js/payterms.js', 'S.value += w'],
      ['js/payterms.js', 'S.rows.reduce((a, r) => a + r.value, 0)'],
      ['js/payterms.js', 'value:rows.reduce((a, r) => a + r.value, 0)'],
      ['js/lesson.js', 's + (Number(c.value) || 0)'],
      ['js/lesson.js', 't + (Number(c.value) || 0)'],
      ['js/obligations.js', 'committed += n'],
      ['js/obligations.js', 'sum + n'],
      ['js/views/portfolio.js', 'rows.reduce((a,r)=>a+r.v,0)'],
      ['js/views/portfolio.js', 'hi.reduce((a,p)=>a+p.v,0)'],
      ['js/views/portfolio.js', 'a+pfRetVal(c)'],
      ['js/views/portfolio.js', 'reduce((a,p)=>a+p.total,0)'],
      ['js/views/register.js', 'rows.reduce((t,x)=>t+(x.r.val||0),0)'],
      ['js/views/intelligence.js', 'v+=n; any=true;'],
      ['js/views/intelligence.js', 'cv+=x.v||0'],
      ['js/views/homeboard.js', 'e.v += val(c)'],
      ['js/views/homeboard.js', 'r.v += val(c)'],
      ['js/views/homeboard.js', 't.y += (p.y || 0)'],
      ['js/views/homeboard.js', 'v: left.reduce((a, r) => a + r.v, 0)'],
      ['js/views/homeboard.js', 'rows.reduce((a, r) => a + r.value, 0)'],
      ['js/views/homeboard.js', 'S.rows.reduce((a, r) => a + (r.value || 0), 0)'],
      ['js/views/homeboard.js', 'items.reduce((a, it) => a + it.v, 0)'],
      ['js/views/homeboard.js', 'groups.reduce((a, g) => a + g.v, 0)'],
      ['js/views/homeboard.js', 'rows.reduce((a, r) => a + (r.v || 0), 0)'],
      ['js/views/homeboard.js', 'a + (money ? r.v : r.n)'],
      ['js/views/homeboard.js', 'a + (money ? t.y : t.k)'],
      ['js/views/homeboard.js', 'a + (money ? g.v : g.n)'],
      ['js/views/homeboard.js', 'cols.reduce((a, c) => a + (c.y || 0), 0)'],
      ['js/views/customers.js', 's + Number((c && c.value) || 0)'],
    ];
    const left = gone.filter(([f, s]) => read(f).includes(s)).map(([f, s]) => f + ': ' + s);
    assert.deepEqual(left, [], 'float money sums still there');
  });
});

/* ================================================================================================= 3. Rules 6 + 12 */
const ROOM_KEY = 'deepcheck-mailroom-key-0000000000000001';
const roomPost = (base, body, headers = {}) => fetch(base + '/api/mailroom', { method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) })
  .then(async r => ({ status: r.status, text: await r.text() }));
const roomLog = dir => withDb(dir, d => d.prepare('SELECT why FROM mailroom_log ORDER BY id').all().map(r => r.why));
const ODD = [{ from: 5 }, { attachments: 'not a list' }, [1, 2, 3], { subject: { nested: true } }, { headers: 7 }];

/* NOT BUILT, waits for the owner: with the Mailroom OFF an odd body is still answered 400 (the shape gate) rather than
   404 — audit-tests/rule6-input-shapes 6.2–6.5 pin a 400 from EVERY write route, and test/f323 2b pins the route's own
   404 line; changing either is the owner's call. */
describe('Rules 6 + 12 — with the Mailroom on, it asks "who?" before the body\'s shape, and writes every refusal down', () => {
  test('the Mailroom ON, no key (or a wrong one): 401 and written to mailroom_log — never a 400 that skips the log', async () => {
    const h = await H.startHati(); const W = await H.seedWorkspace(h, { approvalRules: [] });
    try {
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: ROOM_KEY, folder: '', plainKey: true } } });
      const n0 = roomLog(h.dataDir).length;
      for (const b of ODD) { const r = await roomPost(h.base, b); assert.equal(r.status, 401, JSON.stringify(b) + ' → ' + r.status + ' ' + r.text.slice(0, 120)); }
      const r2 = await roomPost(h.base, { from: 9 }, { 'X-HaTi-Mailroom-Key': 'wrong-key-wrong-key' });
      assert.equal(r2.status, 401);
      const log = roomLog(h.dataDir).slice(n0);
      assert.equal(log.length, ODD.length + 1, 'each refusal written down: ' + JSON.stringify(log));
      assert.ok(log.every(w => /no key|wrong key/.test(w)), JSON.stringify(log));
    } finally { await h.stop(); }
  });

  test('the Mailroom ON, the right key, an odd body: refused 400 in plain words — and written to mailroom_log too', async () => {
    const h = await H.startHati(); const W = await H.seedWorkspace(h, { approvalRules: [] });
    try {
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: ROOM_KEY, folder: '', plainKey: true } } });
      const n0 = roomLog(h.dataDir).length;
      const r = await roomPost(h.base, { from: 5, subject: 'odd' }, { 'X-HaTi-Mailroom-Key': ROOM_KEY });
      assert.equal(r.status, 400, r.text);
      const log = roomLog(h.dataDir).slice(n0);
      assert.equal(log.length, 1, 'the shape refusal is written down: ' + JSON.stringify(log));
      assert.match(log[0], /shape|from/i);
      const ok = await roomPost(h.base, { from: 'a@b.example', subject: 'fine', attachments: [] }, { 'X-HaTi-Mailroom-Key': ROOM_KEY });
      assert.equal(ok.status, 200, 'a well-formed post with the key is still taken: ' + ok.text);
    } finally { await h.stop(); }
  });
});

const SCANNER = `
const http = require('http');
const srv = http.createServer((req, res) => { const parts = []; req.on('data', d => parts.push(d)); req.on('end', () => {
  process.stdout.write('scanned\\n'); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"clean":true}'); }); });
srv.listen(0, '127.0.0.1', () => process.stdout.write('port ' + srv.address().port + '\\n'));`;
function countingScanner() {
  const { spawn } = require('node:child_process');
  return new Promise(resolve => {
    const p = spawn(process.execPath, ['-e', SCANNER], { stdio: ['ignore', 'pipe', 'inherit'] });
    const S = { n: 0, proc: p, stop: () => new Promise(r => { p.once('exit', r); p.kill(); }) }; let out = '';
    p.stdout.on('data', d => { out += d; let i; while ((i = out.indexOf('\n')) >= 0) { const line = out.slice(0, i); out = out.slice(i + 1);
      const m = /^port (\d+)/.exec(line); if (m) { S.port = Number(m[1]); resolve(S); } if (line === 'scanned') S.n++; } });
  });
}
const PNG = () => Buffer.concat([Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4f50000000049454e44ae426082', 'hex'),
  crypto.randomBytes(8)]);
const respondBody = () => ({ kind: 'hati-response', action: 'decline', name: 'Grace Njeri', email: 'grace@client.co.ke',
  signatureImage: 'data:image/png;base64,' + PNG().toString('base64'), signatureForm: 'upload' });

describe('Rule 12 — a share link\'s token is checked before any file in the body is scanned', () => {
  let h, W, av;
  before(async () => { av = await countingScanner(); h = await H.startHati({ FILE_SCAN_URL: 'http://127.0.0.1:' + av.port + '/scan' });
    W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); await av.stop(); });

  test('the stand-in scanner really counts: a signed-in upload is scanned once', async () => {
    const n = av.n;
    const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n%' + crypto.randomBytes(6).toString('hex') + '\n'), Buffer.from('1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF')]);
    const r = await W.admin.raw('/api/files', { method: 'POST', body: { name: 'a.pdf', mime: 'application/pdf', dataUrl: 'data:application/pdf;base64,' + pdf.toString('base64') } });
    assert.equal(r.status, 200, r.text);
    assert.equal(await until(() => av.n === n + 1, 3000), true, 'scanned ' + (av.n - n));
  });

  test('a made-up token with a signature image: 404 — and the scanner was never asked', async () => {
    const n = av.n;
    const r = await h.client('them-a').raw('/api/shares/' + crypto.randomBytes(24).toString('hex') + '/respond', { method: 'POST', body: respondBody() });
    assert.equal(r.status, 404, r.text);
    await new Promise(x => setTimeout(x, 300));
    assert.equal(av.n, n, 'a file was scanned for a link that does not exist');
  });

  test('ODD TOKEN (one character, nothing like a token): 404 before any file is read or scanned', async () => {
    const n = av.n;
    const r = await h.client('them-b').raw('/api/shares/x/respond', { method: 'POST', body: respondBody() });
    assert.equal(r.status, 404, r.text);
    await new Promise(x => setTimeout(x, 300));
    assert.equal(av.n, n);
  });
});

/* ====================================================================================================== 4. Rule 13 */
describe('Rule 13 — the Mailroom files and marks its job done in one transaction', () => {
  test('killed right after the filing commits (before a separate "done" could be written): after the restart the email is filed ONCE', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-dc-r13-'));
    const KEY = crypto.randomBytes(32).toString('hex');
    const env = { HATI_DATA: dir, HATI_SECRET_KEY: KEY };
    const subject = 'crash point ' + crypto.randomBytes(4).toString('hex');
    const h1 = await H.startHati(env);
    const W1 = await H.seedWorkspace(h1, { approvalRules: [] });
    await W1.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: ROOM_KEY, folder: '', plainKey: true } } });
    /* THE CRASH POINT, made by the database: the statement that marks a Mailroom job done is held (a long count), so
       the server is caught between a committed filing and its job's "done" — and is killed there */
    withDb(dir, d => {
      d.exec('CREATE TABLE IF NOT EXISTS dc_pad (x INTEGER)');
      d.exec('BEGIN'); const ins = d.prepare('INSERT INTO dc_pad (x) VALUES (?)'); for (let i = 0; i < 6000; i++) ins.run(i); d.exec('COMMIT');
      /* a few seconds of counting, then the statement goes on as written */
      d.exec(`CREATE TRIGGER dc_hold_done BEFORE UPDATE OF status ON jobs WHEN NEW.status = 'done' AND OLD.kind = 'mailroom'
        BEGIN SELECT count(*) FROM dc_pad a, dc_pad b WHERE a.x + b.x < 0; END`);
    });
    const filed = () => withDb(dir, d => d.prepare('SELECT json FROM contracts').all().map(r => JSON.parse(r.json))
      .filter(c => ((c.migration || {}).mailroom || {}).subject === subject).length);
    const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF').toString('base64');
    roomPost(h1.base, { from: 'someone@supplier.example', subject, attachments: [{ filename: 'contract.pdf', contentType: 'application/pdf', content: PDF }] },
      { 'X-HaTi-Mailroom-Key': ROOM_KEY }).catch(() => null);   // no Message-ID: nothing but the job's state can keep it from filing twice
    const seen = await until(() => filed() >= 1, 20000, 20);
    await killed(h1);
    assert.ok(seen, 'the filing was committed before the kill');
    withDb(dir, d => { d.exec('DROP TRIGGER IF EXISTS dc_hold_done'); d.exec('DROP TABLE IF EXISTS dc_pad'); });
    const h2 = await H.startHati(env);
    try {
      /* the queue settles: no Mailroom job left waiting or running */
      await until(() => withDb(dir, d => d.prepare("SELECT COUNT(*) n FROM jobs WHERE kind='mailroom' AND status IN ('queued','running')").get().n === 0), 20000, 100);
      await new Promise(r => setTimeout(r, 500));
      assert.equal(filed(), 1, 'the email was filed ' + filed() + ' times');
    } finally { await h2.stop(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  });
});

/* ======================================================================================================= 5. Rule 8 */
const lastHistory = (dir, id) => withDb(dir, d => { const r = d.prepare('SELECT actor FROM contract_history WHERE contract_id=? ORDER BY id DESC LIMIT 1').get(id);
  return r ? (r.actor ? JSON.parse(r.actor) : null) : undefined; });
const outsideWrite = (dir, id, name) => withDb(dir, d => d.prepare("UPDATE contracts SET json=json_set(json,'$.name',?) WHERE id=?").run(name, id));
const save = async (client, id, edit) => {
  const full = await client.json('/api/contracts/' + id); const v = full._v; delete full._v; edit(full);
  return client.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: full, baseVersion: v } });
};

describe('Rule 8 — "who is writing" is never left behind to be pinned on a later write from outside', () => {
  test('a clear that fails is said in the log, and the writer is not left set: a later outside write is written down by nobody known', async () => {
    const h = await H.startHati(); const W = await H.seedWorkspace(h, { approvalRules: [] });
    try {
      withDb(h.dataDir, d => d.exec(`CREATE TRIGGER dc_no_clear BEFORE UPDATE ON history_actor WHEN NEW.actor IS NULL
        BEGIN SELECT RAISE(ABORT, 'deep check: the clear is refused'); END`));
      await save(W.admin, 'MK-A2', c => { c.name = 'Renamed while the clear fails'; });
      withDb(h.dataDir, d => d.exec('DROP TRIGGER dc_no_clear'));
      const pinned = withDb(h.dataDir, d => (d.prepare('SELECT actor FROM history_actor WHERE id=1').get() || {}).actor || null);
      assert.equal(pinned, null, 'a writer is left set in the database: ' + pinned);
      outsideWrite(h.dataDir, 'MK-A2', 'Changed straight in the file');
      assert.equal(lastHistory(h.dataDir, 'MK-A2'), null, 'the outside write was pinned on someone');
      assert.match(h.log(), /history|who (is|was) writing|writer/i, 'the failed clear is said in the server\'s log');
      assert.match(h.log(), /reference ERR-/);
    } finally { await h.stop(); }
  });

  test('ANOTHER ANGLE (a writer an older run left behind): cleared on start, so the next outside write names nobody', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-dc-r8-'));
    const KEY = crypto.randomBytes(32).toString('hex');
    const env = { HATI_DATA: dir, HATI_SECRET_KEY: KEY };
    const h1 = await H.startHati(env); await H.seedWorkspace(h1, { approvalRules: [] });
    await killed(h1);
    withDb(dir, d => d.prepare('INSERT INTO history_actor (id, actor) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET actor=excluded.actor')
      .run(JSON.stringify({ kind: 'user', id: 'u_ghost', name: 'Left behind' })));
    const h2 = await H.startHati(env);
    try {
      outsideWrite(dir, 'MK-A1', 'Changed straight in the file after a restart');
      assert.equal(lastHistory(dir, 'MK-A1'), null, 'pinned on the writer an older run left behind');
    } finally { await h2.stop(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  });

  test('(guard) every statement that writes the contracts table is one the history wrapper sees — none is run by .get/.all/.iterate', () => {
    const src = read('server/server.js');
    const bad = [];
    const re = /prepare\(\s*([`'"])\s*(INSERT|REPLACE|UPDATE|DELETE)\b((?:(?!\1)[\s\S])*?)\1\s*\)\s*\.(\w+)\(/g;
    let m;
    while ((m = re.exec(src))) if (/\bcontracts\b(?!_)/.test(m[3]) && m[4] !== 'run') bad.push(m[0].slice(0, 80));
    assert.deepEqual(bad, []);
    assert.match(src, /if \(p === 'run' \|\| p === 'get' \|\| p === 'all'\)/, 'the wrapper covers run, get and all');
  });
});
