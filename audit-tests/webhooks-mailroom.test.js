/* WEBHOOKS AND THE MAILROOM — ATTACK TESTS (security audit, Rules 12, 13 and 14, 8 Dec 2026).
   A read-only audit: no app code changed. Every door where an outside system sends INTO HaTi (POST /api/mailroom,
   GET /api/pulse, POST /api/push/subscribe) and every door where HaTi sends OUT (customer webhooks, mail, AI, the
   virus scanner, phone alerts, backups) is attacked here, on a local test server with test keys only.
   A test named "GAP" PASSES WHILE THE WEAKNESS IS THERE: it proves the finding by running it. When the fix lands it
   turns red, and is then rewritten as the fix's own test (the audit's Fix plan names which). Everything else is a
   guard that holds today. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const dns = require('node:dns');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const KEY = 'webhooks-mailroom-audit-key-0000000001';
const KEY2 = 'webhooks-mailroom-audit-key-0000000002';
const secretOf = k => crypto.createHash('sha256').update(k, 'utf8').digest('hex');
const SERVER_SRC = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
const pdf = (tag = '') => Buffer.from('%PDF-1.4\n% ' + tag + ' ' + crypto.randomBytes(6).toString('hex') + '\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF').toString('base64');
/* a PDF of about n bytes that does not compress; no "/" so the script check never trips on chance bytes */
const bigPdf = n => { const r = crypto.randomBytes(Math.max(0, n - 9)); for (let i = 0; i < r.length; i++) if (r[i] === 0x2F) r[i] = 0x2E;
  return Buffer.concat([Buffer.from('%PDF-1.4\n'), r]).toString('base64'); };
const mail = (subject, extra = {}) => ({ from: 'someone@supplier.example', subject,
  attachments: [{ filename: 'contract.pdf', contentType: 'application/pdf', content: pdf(subject) }], ...extra });
const withDb = (dir, fn) => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); try { return fn(d); } finally { d.close(); } };
const filed = (dir, subject) => withDb(dir, d => d.prepare('SELECT json FROM contracts').all().map(r => JSON.parse(r.json))
  .filter(c => ((c.migration || {}).mailroom || {}).subject === subject));
const logCount = dir => withDb(dir, d => d.prepare('SELECT COUNT(*) n FROM mailroom_log').get().n);
const until = async (fn, ms = 20000, step = 100) => { const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, step)); } };
const wait = ms => new Promise(r => setTimeout(r, ms));

/* one POST to the Mailroom; headers and path free, so each attack can be sent exactly as an outsider would */
async function post(base, { body, headers = {}, url = '/api/mailroom', raw = false } = {}) {
  const text = raw ? body : JSON.stringify(body);
  const t0 = Date.now();
  const res = await fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: text });
  const ms = Date.now() - t0;
  const t = await res.text(); let json = null; try { json = JSON.parse(t); } catch (_) { /* not JSON */ }
  return { status: res.status, json, text: t, ms };
}
const byKey = (base, body, key = KEY) => post(base, { body, headers: { 'x-hati-mailroom-key': key } });
function signed(body, { at = String(Math.floor(Date.now() / 1000)), key = KEY } = {}) {
  const text = JSON.stringify(body);
  return { text, at, sig: 'sha256=' + crypto.createHmac('sha256', secretOf(key)).update(at + '.' + text).digest('hex') };
}
const sendSigned = (base, s, extra = {}) => post(base, { body: s.text, raw: true,
  headers: { 'X-HaTi-Signature': s.sig, 'X-HaTi-Timestamp': s.at, ...extra } });

/* the head of a real Windows program: "MZ", the place of its "PE" header at 0x3C, and the header itself there */
const exeBytes = (n = 64) => { const b = Buffer.concat([Buffer.alloc(0x44), crypto.randomBytes(n)]);
  b.write('MZ', 0, 'latin1'); b.writeUInt32LE(0x40, 0x3C); b.write('PE\0\0', 0x40, 'latin1'); return b; };
/* a stored (uncompressed) zip, written by hand so the test needs no library */
function zipOf(entries) {
  const locals = [], centrals = []; let off = 0;
  for (const [name, data0, deflate] of entries) {
    const n = Buffer.from(name, 'utf8'), raw = Buffer.from(data0), crc = zlib.crc32(raw);
    const data = deflate ? zlib.deflateRawSync(raw) : raw, method = deflate ? 8 : 0;
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(method, 8); lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(n.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(method, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(n.length, 28);
    ch.writeUInt32LE(off, 42);
    locals.push(lh, n, data); centrals.push(ch, n); off += 30 + n.length + data.length;
  }
  const cd = Buffer.concat(centrals), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...locals, cd, end]);
}

/* ═══ STEP 2 — THE INBOUND DOOR: POST /api/mailroom ═══════════════════════════════════════════════════════════════ */
describe('Mailroom (inbound) — forged senders, signatures, once-only, shape, loops, where it lands', () => {
  let h, W;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
    assert.equal(r.status, 200);
  });
  after(async () => { await h.stop(); });

  test('2.1 FORGED SENDER: no key, a wrong key, the key in the URL, the key in the body, the key in another header — all 401, logged, nothing filed', async () => {
    const before0 = logCount(h.dataDir);
    const tries = [
      post(h.base, { body: mail('forged-none') }),
      post(h.base, { body: mail('forged-wrong'), headers: { 'x-hati-mailroom-key': KEY + 'x' } }),
      post(h.base, { body: mail('forged-url'), url: '/api/mailroom?key=' + encodeURIComponent(KEY) + '&x-hati-mailroom-key=' + encodeURIComponent(KEY) }),
      post(h.base, { body: { ...mail('forged-body'), key: KEY, 'x-hati-mailroom-key': KEY, mailroomKey: KEY } }),
      post(h.base, { body: mail('forged-auth'), headers: { Authorization: 'Bearer ' + KEY } }),
      post(h.base, { body: mail('forged-cookie'), headers: { Cookie: 'x-hati-mailroom-key=' + KEY } }),
      post(h.base, { body: mail('forged-fp'), headers: { 'x-hati-mailroom-key': 'sha256:' + secretOf(KEY) } }),
    ];
    const out = [];
    for (const t of tries) out.push(await t);
    for (const r of out) assert.equal(r.status, 401, r.text.slice(0, 120));
    for (const s of ['forged-none', 'forged-wrong', 'forged-url', 'forged-body', 'forged-auth', 'forged-cookie', 'forged-fp'])
      assert.equal(filed(h.dataDir, s).length, 0, s + ' was filed');
    assert.equal(logCount(h.dataDir), before0 + tries.length, 'every refusal is written to mailroom_log');
  });

  test('2.1 OLD KEY: after an admin sets a new key, the old key and a post signed with the old key are both refused', async () => {
    assert.equal((await byKey(h.base, mail('old-key-before'))).status, 200);
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY2, folder: '', plainKey: true } } })).status, 200);
    try {
      assert.equal((await byKey(h.base, mail('old-key-after'))).status, 401);
      assert.equal((await sendSigned(h.base, signed(mail('old-key-signed')))).status, 401);
      assert.equal((await byKey(h.base, mail('new-key-after'), KEY2)).status, 200);
      assert.equal(filed(h.dataDir, 'old-key-after').length + filed(h.dataDir, 'old-key-signed').length, 0);
    } finally {
      assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } })).status, 200);
    }
  });

  test('2.1 FIXED (was GAP forged From): a key-holding post that claims to come FROM an admin is filed as from an UNVERIFIED address — never given to the admin because of it; the trail says "(not verified)" (W2)', async () => {
    const r = await byKey(h.base, mail('forged-from-admin', { from: 'Amina Otieno <admin@example.co.ke>', replyTo: 'attacker@evil.example' }));
    assert.equal(r.status, 200, r.text);
    const [c] = filed(h.dataDir, 'forged-from-admin');
    assert.ok(c, 'filed (owner: unverified, not refused)');
    assert.doesNotMatch(c.audit[0].detail, /they sent it/, 'the forged From did not pick the owner');
    assert.match(c.audit[0].detail, /from Amina Otieno <admin@example\.co\.ke> \(not verified\)/, 'the trail says the sender was not verified');
    assert.equal(c.migration.mailroom.fromVerified, false);
    assert.ok(!JSON.stringify(c).includes('attacker@evil.example'), 'a reply-to in the body is not stored anywhere');
  });

  test('2.1 W2 VERIFIED ONLY WITH BOTH: a listed address with dmarc=pass is the sender; listed without the pass, or passed but not listed, or a pass for another domain, or a pass only lower down — all unverified', async () => {
    const auth = v => ({ headers: [{ name: 'Authentication-Results', value: v }] });
    const set = (list, asid = 'mx.example') => W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { panel: true, verifiedSenders: list, authServId: asid } } });
    assert.equal((await set(['admin@example.co.ke'])).status, 200);
    try {
      const PASS = 'mx.example; spf=pass; dkim=pass; dmarc=pass header.from=example.co.ke';
      const cases = [
        ['ver-both', 'Amina <admin@example.co.ke>', auth(PASS), true],
        ['ver-no-auth', 'Amina <admin@example.co.ke>', {}, false],
        ['ver-fail', 'Amina <admin@example.co.ke>', auth('mx.example; dmarc=fail header.from=example.co.ke'), false],
        ['ver-other-domain', 'Amina <admin@example.co.ke>', auth('mx.example; dmarc=pass header.from=evil.example'), false],
        ['ver-lower-down', 'Amina <admin@example.co.ke>', { headers: [{ name: 'Authentication-Results', value: 'mx.example; dmarc=fail' }, { name: 'Authentication-Results', value: PASS }] }, false],
        ['ver-not-listed', 'Legal <unrestricted@example.co.ke>', auth('mx.example; dmarc=pass header.from=example.co.ke'), false],
        /* Deep Check, 9 Dec 2026: a pass written by the sender under another name is not the admin's service's check */
        ['ver-forged-name', 'Amina <admin@example.co.ke>', auth('attacker.example; dmarc=pass header.from=example.co.ke'), false],
        ['ver-forged-first', 'Amina <admin@example.co.ke>', { headers: [{ name: 'Authentication-Results', value: 'evil.example; dmarc=pass header.from=example.co.ke' }, { name: 'Authentication-Results', value: 'mx.example; dmarc=fail' }] }, false],
      ];
      for (const [subject, from, extra, want] of cases) {
        const r = await byKey(h.base, mail(subject, { from, ...extra }));
        assert.equal(r.json.filed, 1, subject + ': ' + r.text.slice(0, 160));
        const [c] = filed(h.dataDir, subject);
        assert.equal(c.migration.mailroom.fromVerified, want, subject);
        assert.equal(/they sent it/.test(c.audit[0].detail), want, subject + ': ' + c.audit[0].detail);
        assert.match(c.audit[0].detail, want ? /\(verified\)/ : /\(not verified\)/, subject);
      }
      /* no check name set: nobody is verified, whatever the line says */
      assert.equal((await set(['admin@example.co.ke'], '')).status, 200);
      const r0 = await byKey(h.base, mail('ver-no-name', { from: 'Amina <admin@example.co.ke>', ...auth(PASS) }));
      assert.equal(r0.json.filed, 1, r0.text.slice(0, 160));
      assert.equal(filed(h.dataDir, 'ver-no-name')[0].migration.mailroom.fromVerified, false);
      assert.equal((await set(['admin@example.co.ke'], 'not a host!')).status, 400, 'a check name is a host name');
    } finally { await set([]); }
  });

  test('2.2 SIGNATURE CANNOT BE SKIPPED: re-ordered fields, extra spaces, a changed content type, an empty or doubled signature header — all 401', async () => {
    const body = mail('sig-skip', { messageId: '<sig-skip@supplier.example>' });
    const s = signed(body);
    const reordered = JSON.stringify({ attachments: body.attachments, subject: body.subject, from: body.from, messageId: body.messageId });
    const spaced = JSON.stringify(body, null, 2);
    const results = [
      await post(h.base, { body: reordered, raw: true, headers: { 'X-HaTi-Signature': s.sig, 'X-HaTi-Timestamp': s.at } }),
      await post(h.base, { body: spaced, raw: true, headers: { 'X-HaTi-Signature': s.sig, 'X-HaTi-Timestamp': s.at } }),
      await post(h.base, { body: s.text, raw: true, headers: { 'Content-Type': 'text/plain', 'X-HaTi-Signature': s.sig, 'X-HaTi-Timestamp': s.at } }),
      await post(h.base, { body: s.text, raw: true, headers: { 'X-HaTi-Signature': '', 'X-HaTi-Timestamp': s.at, 'x-hati-mailroom-key': KEY } }),
      await post(h.base, { body: s.text, raw: true, headers: { 'X-HaTi-Signature': s.sig + ', ' + s.sig, 'X-HaTi-Timestamp': s.at } }),
      await post(h.base, { body: s.text, raw: true, headers: { 'X-HaTi-Signature': 'sha1=' + s.sig.slice(7, 47), 'X-HaTi-Timestamp': s.at } }),
    ];
    for (const r of results) assert.equal(r.status, 401, r.text.slice(0, 120));
    assert.equal(filed(h.dataDir, 'sig-skip').length, 0);
  });

  test('2.2 REPLAY AFTER THE WINDOW: a genuine signed post six minutes old is refused 401 and files nothing', async () => {
    const s = signed(mail('sig-old'), { at: String(Math.floor(Date.now() / 1000) - 360) });
    const r = await sendSigned(h.base, s);
    assert.equal(r.status, 401);
    assert.equal(filed(h.dataDir, 'sig-old').length, 0);
  });

  test('2.2 CONSTANT TIME (code-read; FIXED was "the Pulse token compare leaks its length", W7): the key and the signature are compared with timingSafeEqual; safeEq fingerprints both sides first', () => {
    const fnOf = name => { const i = SERVER_SRC.indexOf('function ' + name + '('); assert.ok(i > 0, name); return SERVER_SRC.slice(i, SERVER_SRC.indexOf('\n}\n', i)); };
    assert.match(fnOf('mailroomKeyOk'), /timingSafeEqual/);
    assert.match(fnOf('mailroomSignatureWhy'), /timingSafeEqual/);
    assert.doesNotMatch(SERVER_SRC, /const safeEq = \(a, b\) => a\.length === b\.length/, 'safeEq no longer returns early on a length difference');
    assert.match(SERVER_SRC, /const safeEq = \(a, b\) => crypto\.timingSafeEqual\(crypto\.createHash\('sha256'\)/, 'both sides are fingerprinted, so every compare is 32 bytes against 32');
  });

  test('2.3 RACE: the same signed post sent five times at once — exactly one 200, the rest 409, ONE draft', async () => {
    const s = signed(mail('race-signed'));
    const rs = await Promise.all([1, 2, 3, 4, 5].map(() => sendSigned(h.base, s)));
    const codes = rs.map(r => r.status).sort();
    assert.deepEqual(codes, [200, 409, 409, 409, 409], JSON.stringify(codes));
    assert.equal(filed(h.dataDir, 'race-signed').length, 1);
  });

  test('2.3 REPLAY WITH THE SIGNATURE IN CAPITALS: the same signature written in upper-case hex is still a replay (409)', async () => {
    const s = signed(mail('replay-caps'));
    assert.equal((await sendSigned(h.base, s)).status, 200);
    const caps = await sendSigned(h.base, { ...s, sig: 'SHA256=' + s.sig.slice(7).toUpperCase() });
    assert.equal(caps.status, 409, caps.text.slice(0, 120));
    assert.equal(filed(h.dataDir, 'replay-caps').length, 1);
  });

  test('2.3 MESSAGE-ID SPELLINGS: spaces and angle brackets are folded to one id (filed once) — the stored ids carry a PRIMARY KEY', async () => {
    assert.equal((await byKey(h.base, mail('mid-space', { messageId: '<mid-space@x.example>' }))).json.filed, 1);
    const again = await byKey(h.base, mail('mid-space', { headers: [{ name: 'Message-ID', value: '  < mid-space@x.example >  ' }] }));
    assert.equal(again.status, 200); assert.equal(again.json.filed, 0); assert.equal(again.json.duplicate, true);
    assert.equal(filed(h.dataDir, 'mid-space').length, 1);
    const ddl = withDb(h.dataDir, d => d.prepare("SELECT sql FROM sqlite_master WHERE name='mailroom_messages'").get().sql);
    assert.match(ddl, /message_id TEXT PRIMARY KEY/);
  });

  test('2.3 FIXED (was GAP Message-ID capitals): the same Message-ID with different capitals is the SAME email — filed once, the repeat answered as a duplicate; the id is stored cleaned (W4)', async () => {
    assert.equal((await byKey(h.base, mail('mid-caps', { messageId: '<Mid-Caps@X.Example>' }))).json.filed, 1);
    const b = await byKey(h.base, mail('mid-caps', { messageId: '<mid-caps@x.example>' }));
    assert.equal(b.status, 200);
    assert.equal(b.json.filed, 0, 'not filed again: ' + b.text.slice(0, 160));
    assert.equal(b.json.duplicate, true);
    const c = await byKey(h.base, mail('mid-caps', { headers: [{ name: 'message-id', value: ' <MID-CAPS@x.EXAMPLE> ' }] }));
    assert.equal(c.json.filed, 0); assert.equal(c.json.duplicate, true);
    assert.equal(filed(h.dataDir, 'mid-caps').length, 1);
    const ids = withDb(h.dataDir, d => d.prepare("SELECT message_id FROM mailroom_messages WHERE message_id LIKE '%mid-caps%'").all().map(r => r.message_id));
    assert.deepEqual(ids, ['mid-caps@x.example'], 'stored trimmed, without brackets, in small letters');
  });

  test('2.3 FIXED (was GAP known open item): a key-carrying email with NO Message-ID sent twice files ONE draft — known by its fingerprint (sender, date, subject, words, attachments); a changed one still files (W1)', async () => {
    const once = mail('no-mid-twice');   // ONE email, sent twice as it was (mail() makes new bytes each call)
    const a = await byKey(h.base, once);
    const b = await byKey(h.base, once);
    assert.equal(a.json.filed, 1); assert.equal(b.json.filed, 0, b.text.slice(0, 200));
    assert.equal(b.json.duplicate, true); assert.equal(b.json.repeatChecked, true); assert.equal(b.json.checkedBy, 'fingerprint');
    assert.deepEqual(b.json.ids, a.json.ids, 'the repeat names the drafts the first filed');
    assert.equal(filed(h.dataDir, 'no-mid-twice').length, 1);
    /* not one email: a different word, date, sender or file is a different email and files */
    const base = mail('no-mid-other');
    const variants = [base, { ...base, text: 'see attached' }, { ...base, date: 'Tue, 8 Dec 2026 10:00:00 +0000' },
      { ...base, from: 'other@supplier.example' }, { ...base, attachments: [{ ...base.attachments[0], filename: 'other-name.pdf' }] }];
    for (const v of variants) assert.equal((await byKey(h.base, v)).json.filed, 1, JSON.stringify(Object.keys(v)));
    assert.equal(filed(h.dataDir, 'no-mid-other').length, variants.length);
    const fps = withDb(h.dataDir, d => d.prepare("SELECT message_id FROM mailroom_messages WHERE message_id LIKE 'fp:%'").all());
    assert.ok(fps.every(r => /^fp:[0-9a-f]{64}$/.test(r.message_id)), 'kept as "fp:" + SHA-256, in the same table and the same must-be-unique rule');
  });

  test('2.3 W1 A FORGED "fp:" MESSAGE-ID CANNOT TAKE A FINGERPRINT\'S PLACE: it is kept under "id:"', async () => {
    const r = await byKey(h.base, mail('fp-forged', { messageId: '<fp:' + '0'.repeat(64) + '>' }));
    assert.equal(r.json.filed, 1);
    assert.equal(r.json.messageId, 'id:fp:' + '0'.repeat(64));
  });

  test('2.5 SIZE: a body over 32 MB is refused 413 at once (the length header, then a gzip bomb), nothing filed', async () => {
    const huge = '{"subject":"too-big","attachments":[{"filename":"a.pdf","content":"' + 'A'.repeat(33 * 1024 * 1024) + '"}]}';
    const r = await post(h.base, { body: huge, raw: true, headers: { 'x-hati-mailroom-key': KEY } });
    assert.equal(r.status, 413, r.text.slice(0, 120));
    assert.ok(r.ms < 3000, 'refused in ' + r.ms + ' ms');
    /* 40 MB of nothing, sent compressed as 40 KB: the limit counts what it inflates to */
    const bomb = zlib.gzipSync(Buffer.from('{"subject":"bomb","x":"' + ' '.repeat(40 * 1024 * 1024) + '"}'));
    const t0 = Date.now();
    const res = await fetch(h.base + '/api/mailroom', { method: 'POST', body: bomb,
      headers: { 'Content-Type': 'application/json', 'Content-Encoding': 'gzip', 'x-hati-mailroom-key': KEY } });
    await res.text();
    assert.equal(res.status, 413, 'the gzip bomb answered ' + res.status);
    assert.ok(Date.now() - t0 < 5000, 'bomb refused in ' + (Date.now() - t0) + ' ms');
    assert.equal(filed(h.dataDir, 'too-big').length + filed(h.dataDir, 'bomb').length, 0);
  });

  test('2.5 SHAPE: a header over 16 KB is 431; a program named .pdf, an empty zip, a zip carrying a program, a body that is not UTF-8 — none filed, no 500', async () => {
    const longHeader = await post(h.base, { body: mail('long-header'), headers: { 'x-hati-mailroom-key': KEY, 'X-Junk': 'a'.repeat(20000) } });
    assert.equal(longHeader.status, 431);
    const exe = Buffer.concat([Buffer.from('MZ'), crypto.randomBytes(200)]).toString('base64');
    const emptyZip = zipOf([]).toString('base64');
    const evilZip = zipOf([['word/document.xml', '<w/>'], ['word/run.exe', 'MZ...']]).toString('base64');
    const r = await byKey(h.base, { from: 'a@b.example', subject: 'odd-files', attachments: [
      { filename: 'contract.pdf', contentType: 'application/pdf', content: exe },
      { filename: 'contract.docx', content: emptyZip },
      { filename: 'contract2.docx', content: evilZip },
      { filename: 'notbase64.pdf', content: '!!!***' },
    ] });
    assert.equal(r.status, 200, r.text.slice(0, 200));
    assert.equal(r.json.filed, 0, 'nothing filed: ' + JSON.stringify(r.json.skipped));
    assert.equal(r.json.skipped.length, 4);
    const bad = Buffer.concat([Buffer.from('{"subject":"bad-utf8","from":"'), Buffer.from([0xC3, 0x28, 0xFF, 0xFE]), Buffer.from('"}')]);
    const u = await fetch(h.base + '/api/mailroom', { method: 'POST', body: bad, headers: { 'Content-Type': 'application/json; charset=utf-8', 'x-hati-mailroom-key': KEY } });
    assert.ok(u.status < 500, 'not-UTF-8 answered ' + u.status);
  });

  test('2.5 FIXED (was GAP nested archive): a .docx whose word/document.xml is itself a zip carrying a program is REFUSED — every part is looked at one level down, in memory (W5; the same gate as the uploads, E12)', async () => {
    const inner = zipOf([['payload.exe', exeBytes()]]);
    const outer = zipOf([['[Content_Types].xml', '<Types/>'], ['word/document.xml', inner, true]]);   // compressed, as every real .docx is
    const r = await byKey(h.base, { from: 'a@b.example', subject: 'nested-zip', attachments: [{ filename: 'nested.docx', content: outer.toString('base64') }] });
    assert.equal(r.status, 200, r.text.slice(0, 200));
    assert.equal(r.json.filed, 0, 'the nested archive was filed: ' + JSON.stringify(r.json));
    assert.match(JSON.stringify(r.json.skipped), /archive/i, 'and the reason is said');
    assert.equal(filed(h.dataDir, 'nested-zip').length, 0);
  });

  test('2.5 W5 ONE LEVEL DOWN, EVERY KIND: a part that is a program (any name, packed or not), a script, a gzip, a 7z, an Office container, a zip past its part count or swelling like a bomb — all refused; a plain Word file is filed', async () => {
    const mz = exeBytes();
    const docx = parts => zipOf([['[Content_Types].xml', '<Types/>'], ['word/document.xml', '<w:document/>', true], ...parts]).toString('base64');
    const bad = {
      'w5-exe-named-xml': docx([['word/media/image1.xml', mz, true]]),
      'w5-exe-stored': docx([['word/styles.xml', mz]]),
      'w5-script': docx([['word/footer1.xml', '#!/bin/sh\nrm -rf /', true]]),
      'w5-gzip': docx([['word/fontTable.xml', zlib.gzipSync(Buffer.from('x'.repeat(100))), false]]),
      'w5-7z': docx([['word/settings.xml', Buffer.concat([Buffer.from([0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C]), crypto.randomBytes(20)])]]),
      'w5-ole': docx([['word/embeddings/oleObject1.bin', Buffer.concat([Buffer.from([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]), Buffer.alloc(100)])]]),
      'w5-bomb': docx([['word/huge.xml', Buffer.alloc(30 * 1024 * 1024, 0x20), true]]),
      'w5-parts': docx(Array.from({ length: 2001 }, (_, i) => ['word/p' + i + '.xml', 'x'])),
    };
    for (const [subject, content] of Object.entries(bad)) {
      const r = await byKey(h.base, { from: 'a@b.example', subject, attachments: [{ filename: subject + '.docx', content }] });
      assert.equal(r.status, 200, subject + ': ' + r.text.slice(0, 200));
      assert.equal(r.json.filed, 0, subject + ' was filed');
      assert.equal(filed(h.dataDir, subject).length, 0, subject);
    }
    /* a Word file as Word writes it: every part packed, a picture in word/media, relations, document properties */
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), crypto.randomBytes(300)]);
    const real = docx([['_rels/.rels', '<Relationships/>', true], ['word/_rels/document.xml.rels', '<Relationships/>', true],
      ['word/styles.xml', '<w:styles/>', true], ['word/media/image1.png', png, true], ['docProps/core.xml', '<cp:coreProperties/>', true]]);
    const good = await byKey(h.base, { from: 'a@b.example', subject: 'w5-plain', attachments: [{ filename: 'plain.docx', content: real }] });
    assert.equal(good.json.filed, 1, 'a plain Word file still files: ' + good.text.slice(0, 200));
    /* CHANCE BYTES ARE NOT A PROGRAM (Deep Check, 9 Dec 2026): a scrambled embedded font may start "MZ", "1F 8B" or "#!"
       by chance; only a real program's PE header, gzip's method byte or a script's path is refused */
    const chance = docx([['word/fonts/font1.odttf', Buffer.concat([Buffer.from('MZ'), Buffer.alloc(0x3E, 0x41), crypto.randomBytes(200)])],
      ['word/fonts/font2.odttf', Buffer.concat([Buffer.from([0x1F, 0x8B, 0x41]), crypto.randomBytes(200)])],
      ['word/fonts/font3.odttf', Buffer.concat([Buffer.from('#!A'), crypto.randomBytes(200)])]]);
    const fonts = await byKey(h.base, { from: 'a@b.example', subject: 'w5-fonts', attachments: [{ filename: 'fonts.docx', content: chance }] });
    assert.equal(fonts.json.filed, 1, 'chance bytes in fonts are not refused: ' + fonts.text.slice(0, 200));
    /* THE SAME GATE AT EVERY DOOR: the ordinary upload refuses the nested one and keeps the plain one */
    const inner = zipOf([['payload.exe', mz]]);
    const nested = zipOf([['[Content_Types].xml', '<Types/>'], ['word/document.xml', inner, true]]).toString('base64');
    const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    const up = await W.admin.raw('/api/files', { method: 'POST', body: { name: 'nested.docx', mime: DOCX, dataUrl: 'data:' + DOCX + ';base64,' + nested } });
    assert.ok(up.status >= 400 && up.status < 500, 'the upload door answered ' + up.status);
    const ok = await W.admin.raw('/api/files', { method: 'POST', body: { name: 'plain.docx', mime: DOCX, dataUrl: 'data:' + DOCX + ';base64,' + real } });
    assert.equal(ok.status, 200, ok.text.slice(0, 200));
  });


  test('2.5 FIXED (was: the reply grows with the count) MANY TINY ATTACHMENTS: 5,000 of them are answered under a second; ten are looked at, at most ten refusals are named and `skippedCount` says all 5,000 (W6)', async () => {
    const atts = Array.from({ length: 5000 }, (_, i) => ({ filename: 'f' + i + '.pdf', content: 'QQ==' }));
    const r = await byKey(h.base, { from: 'a@b.example', subject: 'many-tiny', attachments: atts });
    assert.ok(r.status === 200 || r.status === 202, r.text.slice(0, 200));
    assert.ok(r.ms < 1000, 'answered in ' + r.ms + ' ms');
    let out = r.json;
    if (r.status === 202) {   // still being filed: its job's own answer, once done
      assert.ok(await until(() => withDb(h.dataDir, d => (d.prepare('SELECT status FROM jobs WHERE id=?').get(r.json.job) || {}).status) === 'done'
        || withDb(h.dataDir, d => (d.prepare('SELECT status FROM jobs WHERE id=?').get(r.json.job) || {}).status) === 'failed', 20000));
      out = JSON.parse(withDb(h.dataDir, d => d.prepare('SELECT result FROM jobs WHERE id=?').get(r.json.job).result) || '{}') || {};
    }
    assert.ok(out.skipped.length <= 10, 'at most ten named: ' + out.skipped.length);
    assert.equal(out.skippedCount, 5000, 'every attachment is accounted for, none silently dropped');
    assert.ok(r.text.length < 4000, 'the reply stays small: ' + r.text.length + ' characters');
  });

  test('2.5 W6 THE REFUSALS THAT MATTER ARE NAMED FIRST: 25 attachments, the second a program — the program is named before any "more than ten" line, and the count says all of them', async () => {
    const atts = Array.from({ length: 25 }, (_, i) => ({ filename: 'part' + i + '.pdf', contentType: 'application/pdf', content: pdf('order-' + i) }));
    atts[1] = { filename: 'invoice.exe', content: exeBytes(200).toString('base64') };
    const r = await byKey(h.base, { from: 'a@b.example', subject: 'skipped-order', attachments: atts });
    assert.ok(r.status === 200 || r.status === 202, r.text.slice(0, 200));
    let out = r.json;
    if (r.status === 202) {
      assert.ok(await until(() => ['done', 'failed'].includes(withDb(h.dataDir, d => (d.prepare('SELECT status FROM jobs WHERE id=?').get(r.json.job) || {}).status)), 20000));
      out = JSON.parse(withDb(h.dataDir, d => d.prepare('SELECT result FROM jobs WHERE id=?').get(r.json.job).result) || '{}') || {};
    }
    assert.equal(out.skipped[0].name, 'invoice.exe', 'the program is named first: ' + JSON.stringify(out.skipped.slice(0, 2)));
    assert.equal(out.skipped.length, 10);
    assert.equal(out.skippedCount, 16, 'the program and the fifteen past the tenth');
  });

  test('2.7 LOOPS: filing an email (even an out-of-office auto-reply) sends no mail back — nothing in the outbox, so no mail loop can start', async () => {
    const before0 = withDb(h.dataDir, d => d.prepare('SELECT COUNT(*) n FROM outbox').get().n);
    const r = await byKey(h.base, mail('Automatic reply: Out of office', { headers: { 'Auto-Submitted': 'auto-replied', 'X-Autoreply': 'yes', Precedence: 'auto_reply' } }));
    assert.equal(r.status, 200);
    await wait(500);
    assert.equal(withDb(h.dataDir, d => d.prepare('SELECT COUNT(*) n FROM outbox').get().n), before0, 'HaTi sent nothing back');
    /* there is no auto-reply guard: the out-of-office mail is filed as a document like any other */
    assert.equal(filed(h.dataDir, 'Automatic reply: Out of office').length, 1);
  });

  test('2.8 WHERE IT LANDS: a sender cannot choose the stream, the contract, the owner, the status or the id by the subject or extra body fields', async () => {
    const r = await byKey(h.base, mail('folder: Private stream; contract MK-1; status Signed', {
      folder: 'Private', stream: 'Private', contractId: 'MK-1', parentId: 'MK-1', relation: 'amendment', id: 'MK-HACK',
      owner: { id: 'u_x', name: 'Attacker' }, status: 'Signed', to: 'private-stream@hati.example' }));
    assert.equal(r.status, 200, r.text);
    const [c] = filed(h.dataDir, 'folder: Private stream; contract MK-1; status Signed');
    assert.ok(c);
    assert.equal(c.folder, '', 'the Mailroom\'s own stream (set by an admin), not the sender\'s');
    assert.equal(c.status, 'Draft'); assert.notEqual(c.id, 'MK-HACK'); assert.ok(!c.parentId);
    assert.notEqual(c.owner && c.owner.name, 'Attacker');
    assert.ok(c.migration.needsReview, 'it waits for a person on the Import queue');
  });

  test('3.1 PUSH (outbound address chosen by a member): an alert address outside the four push services is refused 400', async () => {
    for (const ep of ['https://127.0.0.1/push', 'https://169.254.169.254/latest', 'https://fcm.googleapis.com:8443/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.example/x']) {
      const r = await W.unrestricted.raw('/api/push/subscribe', { method: 'POST', body: { endpoint: ep, keys: { p256dh: 'x', auth: 'y' } } });
      assert.equal(r.status, 400, ep);
    }
  });
});

/* ═══ STEP 2.6 — GUESSING THE KEY ═════════════════════════════════════════════════════════════════════════════════ */
describe('Mailroom (inbound) — guessing the key', () => {
  let h, W;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } })).status, 200);
  });
  after(async () => { await h.stop(); });

  test('2.6 GUESSING: 120 wrong keys an hour from one address, then 429 — every wrong one logged; a short key cannot be set', async () => {
    const short = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: 'short-key', folder: '' } } });
    assert.equal(short.status, 400, 'a key under 24 characters is refused');
    const codes = [];
    for (let i = 0; i < 121; i++) codes.push((await post(h.base, { body: { subject: 'g' }, headers: { 'x-hati-mailroom-key': 'guess-' + i + '-xxxxxxxxxxxxxxxxxx' } })).status);
    assert.equal(codes.filter(c => c === 401).length, 120);
    assert.equal(codes[120], 429, 'the 121st try is turned away');
    assert.equal(logCount(h.dataDir), 120, 'each wrong key is in mailroom_log');
    /* the counter is per address (clientIp) and counts genuine mail too: a sender on the SAME address is now refused for
       the hour. The real mail service posts from its own addresses, so a guesser elsewhere does not lock it out — unless
       the proxy setting (TRUST_PROXY / HTTPS) is wrong and every caller shares the proxy's address. */
    assert.equal((await byKey(h.base, mail('genuine-after-guessing'))).status, 429, 'the right key from the guesser\'s own address is refused too');
  });
});

/* ═══ STEP 3 — THE OUTBOUND DOOR: CUSTOMER WEBHOOKS ═════════════════════════════════════════════════════════════════ */
/* ═══ W1 / W2 — THE PLAIN KEY'S SWITCH, THE TRUSTED SENDERS, AND EVERY ROLE AT THE DOOR (fix round, 9 Dec 2026) ═══ */
describe('Mailroom — the plain key is off for a new set-up, kept on for an old one, and only an admin changes it', () => {
  let h, W, viewer;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'viewer@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    viewer = h.client('viewer@example.co.ke');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'viewer@example.co.ke', password: 'temporary-pass-1' } });
    await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '' } } })).status, 200);
  });
  after(async () => { await h.stop(); });
  const stored = () => withDb(h.dataDir, d => JSON.parse(d.prepare("SELECT json FROM settings WHERE key='appSettings'").get().json).mailroom);

  test('W1 A NEW MAILROOM: the plain key is OFF — a post with the right key alone is refused 401, written down, nothing filed; a signed post is filed', async () => {
    assert.equal(stored().plainKey, false);
    const n0 = logCount(h.dataDir);
    const r = await byKey(h.base, mail('plain-off'));
    assert.equal(r.status, 401, r.text);
    assert.equal(filed(h.dataDir, 'plain-off').length, 0);
    assert.equal(logCount(h.dataDir), n0 + 1);
    assert.match(withDb(h.dataDir, d => d.prepare('SELECT why FROM mailroom_log ORDER BY rowid DESC LIMIT 1').get().why), /plain key switched off/);
    const ok = await sendSigned(h.base, signed(mail('signed-while-plain-off')));
    assert.equal(ok.status, 200, ok.text); assert.equal(ok.json.filed, 1);
  });

  test('W1 EVERY ROLE AT THE DOOR: signed out / wrong key / Viewer\'s or Editor\'s session cookie — 401; the admin\'s session is no key either; valid signature 200; plain key 200 only while switched on', async () => {
    const bodyOf = t => mail(t);
    assert.equal((await post(h.base, { body: bodyOf('door-none') })).status, 401, 'signed out, no key');
    assert.equal((await byKey(h.base, bodyOf('door-wrong'), KEY + 'x')).status, 401, 'wrong key');
    for (const [who, c] of [['viewer', viewer], ['editor', W.unrestricted], ['admin', W.admin]])
      assert.equal((await c.raw('/api/mailroom', { method: 'POST', body: bodyOf('door-' + who) })).status, 401, who + ': a session is not the Mailroom\'s key');
    assert.equal((await sendSigned(h.base, signed(bodyOf('door-signed')))).status, 200, 'valid signature');
    assert.equal((await byKey(h.base, bodyOf('door-plain-off'))).status, 401, 'plain key, switched off');
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { panel: true, plainKey: true } } })).status, 200);
    try {
      assert.equal(stored().plainKey, true);
      const on = await byKey(h.base, bodyOf('door-plain-on'));
      assert.equal(on.status, 200, on.text); assert.equal(on.json.filed, 1, 'plain key, switched on');
      assert.equal((await byKey(h.base, bodyOf('door-plain-on-wrong'), KEY + 'x')).status, 401, 'switched on, the key still has to be right');
    } finally { assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { panel: true, plainKey: false } } })).status, 200); }
    for (const t of ['door-none', 'door-wrong', 'door-viewer', 'door-editor', 'door-admin', 'door-plain-off', 'door-plain-on-wrong']) assert.equal(filed(h.dataDir, t).length, 0, t);
  });

  test('W1/W2 ONLY AN ADMIN SWITCHES IT OR LISTS SENDERS: an Editor and a Viewer are refused 403 and the stored setting is unchanged; a non-admin reads only "on"', async () => {
    const before0 = JSON.stringify(stored());
    for (const [who, c] of [['editor', W.unrestricted], ['viewer', viewer]]) {
      for (const body of [{ mailroom: { panel: true, plainKey: true } }, { mailroom: { panel: true, verifiedSenders: ['evil@evil.example'] } }]) {
        const r = await c.raw('/api/settings', { method: 'PUT', body });
        assert.ok(r.status === 403, who + ' got ' + r.status);
      }
      const b = await c.json('/api/bootstrap');
      assert.deepEqual((b.settings || {}).mailroom, { on: true }, who + ' reads only whether it is on');
    }
    assert.equal(JSON.stringify(stored()), before0);
    const signedOut = await fetch(h.base + '/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json', Origin: h.base }, body: JSON.stringify({ mailroom: { panel: true, plainKey: true } }) });
    assert.equal(signedOut.status, 401);
  });

  test('A STALE PAGE NEVER CHANGES THE MAILROOM (Deep Check): a save of other settings carrying an old copy of the Mailroom keeps the plain key, trusted list and check name as stored; only the Mailroom\'s own Save changes them', async () => {
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { panel: true, plainKey: false, verifiedSenders: ['amina@example.co.ke'], authServId: 'mx.example' } } })).status, 200);
    const now0 = stored();
    /* admin B's page, opened earlier, still holds the plain key on and another list: B saves some other setting */
    const boot = await W.admin.json('/api/bootstrap');
    const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { ...boot.settings, mailroom: { ...boot.settings.mailroom, plainKey: true, verifiedSenders: ['old@example.co.ke'], authServId: 'old.example', folder: 'x' } } });
    assert.equal(r.status, 200, r.text.slice(0, 200));
    const after0 = stored();
    for (const k of ['plainKey', 'verifiedSenders', 'authServId', 'folder', 'savedById']) assert.deepEqual(after0[k], now0[k], k + ' kept');
    assert.equal((await byKey(h.base, mail('stale-save-plain'))).status, 401, 'the plain key stays off');
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { panel: true, verifiedSenders: [], authServId: '' } } })).status, 200);
  });

  test('W2 THE TRUSTED LIST: cleaned to small letters, bad addresses dropped, more than 50 refused; a save without it keeps it', async () => {
    const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { panel: true, verifiedSenders: [' Amina@Example.CO.KE ', 'not-an-address', 'amina@example.co.ke'] } } });
    assert.equal(r.status, 200);
    assert.deepEqual(stored().verifiedSenders, ['amina@example.co.ke']);
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { folder: '' } } })).status, 200);
    assert.deepEqual(stored().verifiedSenders, ['amina@example.co.ke'], 'kept');
    const many = Array.from({ length: 51 }, (_, i) => 'p' + i + '@example.co.ke');
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { panel: true, verifiedSenders: many } } })).status, 400);
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { panel: true, verifiedSenders: [] } } })).status, 200);
  });
});

describe('Mailroom — the start-up changes only ADD (W1 plain key kept for an existing Mailroom, W4 a cleaned twin for an old Message-ID), proved on a copy of existing data', () => {
  test('an older database: its Mailroom keeps the plain key (switched on, with the switch), its stored Message-IDs stay as they were and gain cleaned twins; nothing is removed', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-wm-mig-'));
    const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-wm-copy-'));
    let h1 = await H.startHati({ HATI_DATA: dir }), h2 = null;
    try {
      const W = await H.seedWorkspace(h1, { approvalRules: [] });
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '' } } });
      await h1.stop(); h1 = null;
      /* made to look as an older HaTi left it: no plainKey field, one id kept in its own capitals and brackets */
      withDb(dir, d => {
        const row = JSON.parse(d.prepare("SELECT json FROM settings WHERE key='appSettings'").get().json);
        delete row.mailroom.plainKey; delete row.mailroom.verifiedSenders;
        d.prepare("UPDATE settings SET json=? WHERE key='appSettings'").run(JSON.stringify(row));
        d.prepare('INSERT INTO mailroom_messages (message_id, at, ids) VALUES (?,?,?)').run('Old-ID@Supplier.Example', '2026-11-01T00:00:00.000Z', '["MK-OLD"]');
        d.prepare("DELETE FROM store WHERE key='mailroomIdsCleaned'").run();   // an older HaTi never made the clean-up's mark
        d.prepare('INSERT INTO mailroom_messages (message_id, at, ids) VALUES (?,?,?)').run('already-clean@x.example', '2026-11-02T00:00:00.000Z', '["MK-OLD2"]');
      });
      /* the proof runs on a COPY of that data, as a host would before upgrading */
      for (const f of fs.readdirSync(dir)) { const s0 = path.join(dir, f); if (fs.statSync(s0).isFile()) fs.copyFileSync(s0, path.join(copy, f)); }
      const tablesBefore = withDb(copy, d => d.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name).sort());
      const msgsBefore = withDb(copy, d => d.prepare('SELECT message_id, at, ids FROM mailroom_messages ORDER BY message_id').all());
      const setBefore = withDb(copy, d => JSON.parse(d.prepare("SELECT json FROM settings WHERE key='appSettings'").get().json));
      h2 = await H.startHati({ HATI_DATA: copy });
      const setAfter = withDb(copy, d => JSON.parse(d.prepare("SELECT json FROM settings WHERE key='appSettings'").get().json));
      assert.equal(setAfter.mailroom.plainKey, true, 'an existing Mailroom keeps taking its key (owner: "Keep it on for them")');
      for (const [k, v] of Object.entries(setBefore.mailroom)) assert.deepEqual(setAfter.mailroom[k], v, 'kept: ' + k);
      const msgsAfter = withDb(copy, d => d.prepare('SELECT message_id, at, ids FROM mailroom_messages ORDER BY message_id').all());
      for (const r of msgsBefore) assert.ok(msgsAfter.some(x => x.message_id === r.message_id && x.at === r.at && x.ids === r.ids), 'kept as it was: ' + r.message_id);
      assert.ok(msgsAfter.some(x => x.message_id === 'old-id@supplier.example' && x.ids === '["MK-OLD"]'), 'a cleaned twin was added');
      assert.equal(msgsAfter.length, msgsBefore.length + 1, 'only the one twin was added');
      const tablesAfter = withDb(copy, d => d.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name));
      for (const t of tablesBefore) assert.ok(tablesAfter.includes(t), 'table kept: ' + t);
      /* and the old email, sent again in other capitals, is known */
      const again = await byKey(h2.base, mail('old-id-again', { messageId: '<OLD-id@supplier.EXAMPLE>' }));
      assert.equal(again.status, 200, again.text); assert.equal(again.json.duplicate, true);
      /* a second start adds nothing more */
      await h2.stop(); h2 = await H.startHati({ HATI_DATA: copy });
      assert.equal(withDb(copy, d => d.prepare('SELECT COUNT(*) n FROM mailroom_messages').get().n), msgsAfter.length);
    } finally {
      if (h1) await h1.stop(); if (h2) await h2.stop();
      for (const d0 of [dir, copy]) try { fs.rmSync(d0, { recursive: true, force: true }); } catch (_) { /* gone */ }
    }
  });
});

/* ═══ W7 — OUTGOING MAIL IS KEPT AND TRIED AGAIN, NOT TRIED ONCE (fix round, 9 Dec 2026) ═══ */
describe('Outgoing mail — a first try that fails is kept, tried again with growing waits, then waits on the failed list', () => {
  let h, W, n = 0;
  before(async () => { h = await H.startHatiWithMail({ mode: 'dead' }, { HATI_JOB_RETRY_MS: '200' }); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });
  const outboxOf = to => withDb(h.dataDir, d => d.prepare('SELECT o.*, j.status job_status, j.tries job_tries FROM outbox o LEFT JOIN jobs j ON j.id=o.job_id WHERE o.to_addr=? ORDER BY o.created_at').all(to));
  const invite = async () => { const email = 'w7-' + (++n) + '@example.co.ke';
    const r = await W.admin.raw('/api/users', { method: 'POST', body: { name: 'W7 Person ' + n, email, role: 'legal', password: 'temporary-pass-1' } });
    assert.ok(r.status === 200 || r.status === 201, r.text.slice(0, 200)); return { email, r }; };

  test('W7 THE FIRST TRY FAILS, A LATER ONE SENDS: the provider is unreachable, the email is kept (sealed) and sent once it is back — exactly once', async () => {
    h.mail.setMode('dead');
    const { email, r } = await invite();
    assert.equal(r.json.emailSent, false); assert.equal(r.json.emailRetrying, true, 'the answer says it will be tried again');
    const [row] = outboxOf(email);
    assert.ok(row && row.job_id, 'its job rides the outbox row'); assert.equal(row.sent, 0);
    const pl = withDb(h.dataDir, d => d.prepare('SELECT payload FROM job_payloads WHERE id=?').get(row.job_id).payload);
    assert.ok(!Buffer.from(pl).toString('latin1').includes(email), 'the kept email is sealed, not readable in the database');
    h.mail.setMode('ok');
    assert.ok(await until(() => (outboxOf(email)[0] || {}).sent === 1, 20000), 'sent on a later try');
    const after0 = outboxOf(email)[0];
    assert.match(after0.detail, /Sent on try [2-9]/);
    assert.equal(after0.job_status, 'done');
    await wait(800);
    assert.equal(h.mail.sent.filter(m => m.to === email).length, 1, 'it arrived once');
    assert.equal(withDb(h.dataDir, d => d.prepare('SELECT COUNT(*) n FROM job_payloads WHERE id=?').get(after0.job_id).n), 0, 'what it carried is gone once sent');
  });

  test('W7 NEVER LOST: still unreachable after every try, it waits on the failed list (said on its outbox row); an admin\'s Try again sends it; an Editor may not', async () => {
    h.mail.setMode('dead');
    const { email } = await invite();
    const jid = outboxOf(email)[0].job_id;
    assert.ok(await until(() => (outboxOf(email)[0] || {}).job_status === 'failed', 60000), 'on the failed list after its tries');
    const row = outboxOf(email)[0];
    assert.equal(row.job_tries, 5); assert.match(row.detail, /stopped trying after 6 tries/);
    const list = await W.admin.json('/api/jobs?status=failed');
    assert.ok((list.jobs || []).some(j => j.id === jid && j.kind === 'mail'), 'on the admin\'s failed list');
    const ob = await W.admin.json('/api/outbox');
    assert.ok(ob.items.some(i => i.job_id === jid && i.job_status === 'failed'), 'the outbox list carries it, with Try again');
    assert.equal((await W.unrestricted.raw('/api/jobs/' + jid + '/retry', { method: 'POST', body: {} })).status, 403, 'an Editor may not');
    h.mail.setMode('ok');
    assert.equal((await W.admin.raw('/api/jobs/' + jid + '/retry', { method: 'POST', body: {} })).status, 200);
    assert.ok(await until(() => (outboxOf(email)[0] || {}).sent === 1, 20000), 'sent after Try again');
  });

  test('W7 NOT TWICE WHILE KEPT (Deep Check): the same email asked again while it is still being tried joins that try — it arrives once; the job list names the outbox row, not the address; the Mailroom\'s list holds no mail', async () => {
    h.mail.setMode('dead');
    const ed = W.users.unrestricted;
    const cid = 'MK-A2';
    const body = { toId: String(ed.id), ids: [cid], lines: ['W7 one line ' + crypto.randomBytes(4).toString('hex')], note: 'same twice' };
    const a = await W.admin.json('/api/calendar/share', { method: 'POST', body });
    const b = await W.admin.json('/api/calendar/share', { method: 'POST', body });
    assert.equal(a.emailSent, false); assert.equal(b.emailSent, false);
    const rows = outboxOf(ed.email).filter(o => o.job_id && /calendar/.test(o.subject));
    assert.equal(rows.length, 1, 'one kept email, not two');
    const jobs = await W.admin.json('/api/jobs?kind=mail');
    const j = jobs.jobs.find(x => x.id === rows[0].job_id);
    assert.ok(j, 'listed under its kind'); assert.ok(!String(j.about).includes(ed.email), 'the job list names no address: ' + j.about);
    assert.match(String(j.about), new RegExp(rows[0].id));
    const mr = await W.admin.json('/api/jobs?status=queued&kind=mailroom');
    assert.ok(!(mr.jobs || []).some(x => x.kind !== 'mailroom'), 'the Mailroom panel\'s list is its own');
    h.mail.setMode('ok');
    assert.ok(await until(() => (outboxOf(ed.email).find(o => o.id === rows[0].id) || {}).sent === 1, 20000), 'sent on a later try');
    await wait(800);
    const got = h.mail.sent.filter(m => m.to === ed.email && /calendar/.test(m.subject));
    assert.equal(got.length, 1, 'it arrived once');
    assert.equal(got[0].headers['idempotency-key'], 'hati-' + rows[0].id, 'every try of it carries one key, so a late answer is not sent twice');
  });

  test('W7 A LINK\'S EMAIL, KEPT: the link says "not delivered yet", is not "bounced", Send again waits (409); once the queue sends it the link reads sent', async () => {
    h.mail.setMode('dead');
    const email = 'w7-link@example.co.ke';
    const r = await W.admin.json('/api/shares', { method: 'POST', body: { payload: { kind: 'hati-share', org: 'Highland Corporate Ltd',
      contract: { id: 'MK-A2', name: 'Mkataba Logistics', counterparty: 'Mkataba LLC' } }, channel: 'email', recipient: { name: 'Guliz Cetin', email } } });
    assert.equal(r.emailSent, false);
    const tok = withDb(h.dataDir, d => d.prepare('SELECT token, send_error, sent_at FROM shares WHERE recipient_email=? ORDER BY created_at DESC LIMIT 1').get(email));
    assert.match(String(tok.send_error), /trying again/); assert.equal(tok.sent_at, null);
    const again = await W.admin.raw('/api/shares/' + r.token + '/resend', { method: 'POST', body: {} });
    assert.equal(again.status, 409, 'no second email while the first is kept: ' + again.text.slice(0, 200));
    h.mail.setMode('ok');
    assert.ok(await until(() => withDb(h.dataDir, d => d.prepare('SELECT sent_at FROM shares WHERE token=?').get(tok.token).sent_at), 20000), 'the link learns it went');
    assert.equal(withDb(h.dataDir, d => d.prepare('SELECT send_error FROM shares WHERE token=?').get(tok.token).send_error), null);
    await wait(500);
    assert.equal(h.mail.sent.filter(m => m.to === email).length, 1, 'it arrived once');
  });

  test('W7 A REFUSAL NO RETRY CHANGES IS SAID AT ONCE: a 4xx from the provider keeps no job; a 503 or 429 does', async () => {
    h.mail.setMode('refuse', { status: 422 });
    const a = await invite();
    assert.equal(outboxOf(a.email)[0].job_id, null, 'nothing kept for a 422');
    assert.ok(!a.r.json.emailRetrying);
    for (const st of [503, 429]) {
      h.mail.setMode('refuse', { status: st });
      const b = await invite();
      assert.ok(outboxOf(b.email)[0].job_id, st + ' is kept to try again');
    }
    h.mail.setMode('ok');
  });
});

describe('Webhooks (outbound) — SSRF, the secret, retries and lanes', () => {
  let h, W, viewer;
  before(async () => {
    h = await H.startHati({ HATI_JOB_RETRY_MS: '100' }); W = await H.seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'viewer@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    viewer = h.client('viewer@example.co.ke');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'viewer@example.co.ke', password: 'temporary-pass-1' } });
    await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
  });
  after(async () => { await h.stop(); });

  test('3.1 SSRF AT REGISTRATION: every spelling of a local, private or metadata address is refused 400 (and only 20 address changes an hour)', async () => {
    const urls = ['http://example.com/hook', 'https://localhost/h', 'https://LOCALHOST./h', 'https://127.0.0.1/h', 'https://127.1/h',
      'https://2130706433/h', 'https://0x7f000001/h', 'https://0177.0.0.1/h', 'https://0.0.0.0/h', 'https://[::1]/h', 'https://[::]/h',
      'https://[::ffff:127.0.0.1]/h', 'https://[::ffff:7f00:1]/h', 'https://[64:ff9b::7f00:1]/h', 'https://[2002:7f00:1::]/h', 'https://[fd00::1]/h',
      'https://[fe80::1]/h', 'https://169.254.169.254/latest/meta-data', 'https://10.0.0.5/h', 'https://172.16.0.1/h', 'https://192.168.1.1/h',
      'https://100.64.0.1/h', 'https://metadata.google.internal/h', 'https://db.internal./h', 'https://printer.local/h',
      'https://user:pw@example.com/h', 'file:///etc/passwd', 'gopher://example.com/'];
    /* POST /api/webhooks takes 20 tries an hour from one admin (rlHookAdd), refusals included: a second server takes the rest */
    const h2 = await H.startHati(); const W2 = await H.seedWorkspace(h2, { approvalRules: [] });
    const let_in = [];
    try {
      for (let i = 0; i < urls.length; i++) {
        const c = i < 14 ? W.admin : W2.admin;
        const r = await c.raw('/api/webhooks', { method: 'POST', body: { url: urls[i], events: ['intake.requested'] } });
        if (r.status !== 400) let_in.push(urls[i] + ' → ' + r.status);
      }
      assert.deepEqual(let_in, [], 'let in: ' + let_in.join(', '));
      const codes = [];
      for (let i = 0; i < 8; i++) codes.push((await W2.admin.raw('/api/webhooks', { method: 'POST', body: { url: 'https://127.0.0.' + (i + 2) + '/h', events: ['intake.requested'] } })).status);
      assert.equal(codes.filter(x => x === 429).length, 2, 'the 21st and 22nd address change in an hour are turned away: ' + codes.join(','));
    } finally { await h2.stop(); }
  });

  test('3.1 SSRF BY A NAME (DNS points at this machine; FIXED was "skipped where no such name exists"): registered as a name, refused at send time — a REAL local listener sees NO connection; the name comes from the fake DNS, so this never skips', async () => {
    let hits = 0;
    const srv = net.createServer(s0 => { hits++; s0.destroy(); });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const port = srv.address().port;
    const flog = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hati-fn-')), 'net.log');
    const hf = await H.startHati({ NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + JSON.stringify(path.join(__dirname, 'fake-net.js'))).trim(), FAKE_NET_LOG: flog,
      FAKE_NET_DNS: JSON.stringify({ 'here.hati-test.example': ['127.0.0.1'] }), FAKE_NET_HOSTS: JSON.stringify({ 'here.hati-test.example': { real: true } }) });
    try {
      const Wf = await H.seedWorkspace(hf, { approvalRules: [] });
      const hook = await Wf.admin.json('/api/webhooks', { method: 'POST', body: { url: `https://here.hati-test.example:${port}/hook`, events: ['intake.requested'] } });
      assert.ok(hook.webhook, 'a name is accepted at registration (it is judged when it is resolved): ' + JSON.stringify(hook));
      await Wf.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'SSRF name', need: 'Fire the webhook.' } });
      const done = await until(async () => {
        const w = (await Wf.admin.json('/api/webhooks')).webhooks.find(x => x.id === hook.webhook.id);
        return w && w.lastAt ? w : null;
      }, 20000);
      assert.ok(done, 'a delivery was tried');
      assert.equal(done.lastOk, false);
      assert.equal(hits, 0, 'nothing reached the local port');
      assert.ok(fs.readFileSync(flog, 'utf8').includes('"lookup":"here.hati-test.example"'), 'the guard asked for the name and was answered this machine — and refused it');
    } finally { srv.close(); await hf.stop(); }
  });

  test('3.2 THE SECRET: shown once at creation, never listed; the address cannot be changed in place (a new address = a new row and a new secret)', async () => {
    const a = await W.admin.json('/api/webhooks', { method: 'POST', body: { url: 'https://hooks.example.com/a', events: ['contract.signed'] } });
    assert.ok(a.secret && a.secret.length >= 24);
    const list = await W.admin.raw('/api/webhooks');
    assert.ok(!list.text.includes(a.secret), 'the list never carries the secret');
    for (const m of ['PUT', 'PATCH']) {
      const r = await W.admin.raw('/api/webhooks/' + a.webhook.id, { method: m, body: { url: 'https://other.example.com/b' } });
      assert.ok(r.status === 404 || r.status === 405, m + ' answered ' + r.status);
    }
    const raw = withDb(h.dataDir, d => d.prepare('SELECT secret FROM webhooks WHERE id=?').get(a.webhook.id).secret);
    assert.ok(!raw.includes(a.secret), 'the secret is sealed at rest');
    await W.admin.raw('/api/webhooks/' + a.webhook.id, { method: 'DELETE' });
  });

  test('3.2 WHO: a Viewer and an Editor cannot list, add or delete webhooks (403); nobody signed in gets 401', async () => {
    for (const c of [viewer, W.unrestricted]) {
      assert.equal((await c.raw('/api/webhooks')).status, 403);
      assert.equal((await c.raw('/api/webhooks', { method: 'POST', body: { url: 'https://hooks.example.com/z', events: ['contract.signed'] } })).status, 403);
      assert.equal((await c.raw('/api/webhooks/wh_x', { method: 'DELETE' })).status, 403);
    }
    assert.equal((await fetch(h.base + '/api/webhooks')).status, 401);
  });

  test('3.2 RETRIES AND LANES: two dead addresses — each delivery its own job in its own lane, tried up to 4 times with growing waits, then listed failed', async () => {
    const a = await W.admin.json('/api/webhooks', { method: 'POST', body: { url: 'https://hati-dead-a.invalid/h', events: ['intake.requested'] } });
    const b = await W.admin.json('/api/webhooks', { method: 'POST', body: { url: 'https://hati-dead-b.invalid/h', events: ['intake.requested'] } });
    await W.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'Two lanes', need: 'Fire both.' } });
    const rows = await until(() => {
      const r = withDb(h.dataDir, d => d.prepare("SELECT lane, status, tries, max_tries FROM jobs WHERE kind='webhook' AND lane IN (?,?)").all('webhook:' + a.webhook.id, 'webhook:' + b.webhook.id));
      return r.length === 2 && r.every(x => x.status === 'failed') ? r : null;
    }, 30000);
    assert.ok(rows, 'both deliveries ended on the failed list');
    assert.equal(new Set(rows.map(r => r.lane)).size, 2, 'one lane per address');
    for (const r of rows) { assert.equal(r.max_tries, 4); assert.equal(r.tries, 4); }
    assert.match(SERVER_SRC, /const jobBackoff = n => Math\.min\(JOB_RETRY_CAP_MS, JOB_RETRY_MS \* Math\.pow\(4/, 'waits grow four times each try, capped');
  });

  test('3.2/3.3 SIGNED, TIMED AND BOUNDED (code-read): each delivery carries a time stamp, a delivery id and an HMAC over both; 4 s timeout; no redirect follow; reply read capped at 8 KB', () => {
    const i = SERVER_SRC.indexOf('async function webhookDeliver('), fn = SERVER_SRC.slice(i, SERVER_SRC.indexOf('\n}\n', i));
    assert.match(fn, /'X-HaTi-Timestamp': at/); assert.match(fn, /'X-HaTi-Delivery': delivery/);
    assert.match(fn, /createHmac\('sha256', r\.secret\)\.update\(at \+ '\.' \+ body\)/);
    const j = SERVER_SRC.indexOf('function webhookPost('), post0 = SERVER_SRC.slice(j, SERVER_SRC.indexOf('\n}\n', j));
    assert.match(post0, /require\('node:https'\)\.request/, 'node https: it never follows a redirect');
    assert.match(post0, /lookup: webhookGuardedLookup/); assert.match(post0, /seen > 8192/); assert.match(post0, /setTimeout\(WEBHOOK_TIMEOUT_MS/);
    assert.match(SERVER_SRC, /const WEBHOOK_TIMEOUT_MS = 4000;/);
  });

  test('3.3 EVERY OTHER OUTBOUND CALL HAS A TIMEOUT (code-read): mail, AI (both ways), the virus scanner, phone alerts, the off-site backup', () => {
    const calls = [...SERVER_SRC.matchAll(/await fetch\(|= fetch\(|\bfetch\(ANTHROPIC/g)].map(m => m.index);
    assert.ok(calls.length >= 6, 'found ' + calls.length + ' fetch calls');
    const bare = calls.filter(i => !/AbortSignal|signal:/.test(SERVER_SRC.slice(i, i + 1600)));
    assert.deepEqual(bare, [], 'a fetch with no time limit near offset(s) ' + bare.join(','));
    /* web look-ups are Anthropic's own server-side web_search tool: HaTi itself fetches no web page */
    /* no fetch of a bare `url` at all: an address that is a setting (the Rule 8 outside anchor) goes out through
       webhookPost, the guarded door, like a webhook (the exception this check once made for it is gone, 9 Dec 2026) */
    const typed = [...SERVER_SRC.matchAll(/fetch\(\s*(req\.body|b\.url|url\b)/g)];
    assert.deepEqual(typed.map(m => m.index), [], 'no route fetches a URL a person typed');
  });
});

/* ═══ THE READ-ONLY ITEMS, NOW RUN (fix round, 9 Dec 2026): a fake network at the function boundary (audit-tests/fake-net.js,
   loaded into the test server only) — the server's own address guard is never loosened, nor switched by any setting ═══ */
describe('Webhooks and secrets — proved by running, through a fake network the guard still judges', () => {
  const FAKE = path.join(__dirname, 'fake-net.js');
  const PUBLIC = '93.184.216.34';   // a public address the guard lets through; no socket is ever opened to it
  let h, W, dir, LOG, TSE;
  before(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-fakenet-'));
    LOG = path.join(dir, 'net.log'); TSE = path.join(dir, 'tse.log');
    h = await H.startHati({
      NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + JSON.stringify(FAKE)).trim(),
      FAKE_NET_LOG: LOG, FAKE_NET_TSE: TSE, HATI_JOB_RETRY_MS: '100', MAPPER_TOKEN: 'pulse-token-for-the-fake-net-0000000001',
      FAKE_NET_DNS: JSON.stringify({
        'hook-a.hati-test.example': [PUBLIC], 'fast.hati-test.example': [PUBLIC], 'slow.hati-test.example': [PUBLIC],
        'rebind.hati-test.example': [[PUBLIC], ['127.0.0.1']],            // public when checked once, this machine on the next lookup
        'mixed.hati-test.example': [PUBLIC, '10.0.0.7'],                  // one private answer among public ones
        'meta.hati-test.example': ['169.254.169.254'], 'v6.hati-test.example': ['::1'], 'loop.hati-test.example': ['127.0.0.1'],
        'big.hati-test.example': [PUBLIC],
      }),
      FAKE_NET_HOSTS: JSON.stringify({ 'slow.hati-test.example': { delayMs: 15000 }, 'big.hati-test.example': { bodyBytes: 20000 } }),
    });
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) { /* gone */ } });
  const delivered = host => (fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []).filter(x => x.host === host && !x.lookup);
  const hookAt = async (host, events = ['intake.requested']) => {
    const r = await W.admin.json('/api/webhooks', { method: 'POST', body: { url: `https://${host}/in`, events } });
    assert.ok(r.webhook, JSON.stringify(r)); return r; };
  const fire = title => W.unrestricted.json('/api/intake', { method: 'POST', body: { title, need: 'Fire the webhooks.' } });
  const drop = id => W.admin.raw('/api/webhooks/' + id, { method: 'DELETE' });
  const lastOf = async id => { const w = (await W.admin.json('/api/webhooks')).webhooks.find(x => x.id === id); return w && w.lastAt ? w : null; };

  test('3.2 THE SIGNATURE, CHECKED AS A RECEIVER WOULD (was code-read): HMAC-SHA256 of "timestamp.body" with the secret shown once, hex, after "sha256=" — the documented method matches; a changed body or stamp does not', async () => {
    const a = await hookAt('hook-a.hati-test.example');
    try {
      const t0 = Date.now();
      await fire('Signed delivery');
      assert.ok(await until(() => delivered('hook-a.hati-test.example').length >= 1, 20000), 'delivered through the fake network');
      const [d] = delivered('hook-a.hati-test.example');
      assert.equal(d.address, PUBLIC, 'the guard approved the address it was given');
      const hd = Object.fromEntries(Object.entries(d.headers).map(([k, v]) => [k.toLowerCase(), String(v)]));
      const at = hd['x-hati-timestamp'];
      const want = 'sha256=' + crypto.createHmac('sha256', a.secret).update(at + '.' + d.body).digest('hex');
      assert.equal(hd['x-hati-signature'], want, 'the documented method gives the signature that was sent');
      assert.ok(Math.abs(Date.parse(at) - t0) < 60000, 'the time stamp is now');
      assert.match(hd['x-hati-delivery'], /^dl_/); assert.equal(JSON.parse(d.body).delivery, hd['x-hati-delivery'], 'the id is inside what is signed');
      const forged = 'sha256=' + crypto.createHmac('sha256', a.secret).update(at + '.' + d.body.replace('intake.requested', 'contract.signed')).digest('hex');
      assert.notEqual(hd['x-hati-signature'], forged, 'a changed body does not verify');
      assert.notEqual(hd['x-hati-signature'], 'sha256=' + crypto.createHmac('sha256', a.secret).update('2020-01-01T00:00:00.000Z.' + d.body).digest('hex'), 'nor a changed stamp');
    } finally { await drop(a.webhook.id); }
  });

  test('3.3 A SLOW ADDRESS HOLDS NOBODY UP (was code-read): an address that never answers is cut at 4 s; the fast address, fired by the same event, is delivered on time', async () => {
    const slow = await hookAt('slow.hati-test.example'), fast = await hookAt('fast.hati-test.example');
    try {
      const t0 = Date.now();
      await fire('Slow and fast');
      assert.ok(await until(() => delivered('fast.hati-test.example').length >= 1, 10000), 'the fast address was delivered');
      const [d] = delivered('fast.hati-test.example');
      assert.ok(d.answeredAt - t0 < 2500, 'on time, not behind the slow one: ' + (d.answeredAt - t0) + ' ms');
      const s = await until(() => lastOf(slow.webhook.id), 12000);
      assert.ok(s, 'the slow one was given up on');
      assert.equal(s.lastOk, false); assert.match(s.lastStatus, /not delivered/);
      assert.equal(delivered('slow.hati-test.example').length, 0, 'nothing from the slow address counted as delivered');
    } finally { await drop(slow.webhook.id); await drop(fast.webhook.id); }
  });

  test('3.3b A LONG ANSWER NEVER HOLDS AN ADDRESS (9 Dec 2026): a receiver that answers past the 8 KB cap is settled on its status line, and its next event still goes', async () => {
    const big = await hookAt('big.hati-test.example');
    try {
      await fire('Long answer one');
      const w = await until(() => lastOf(big.webhook.id), 10000);
      assert.ok(w, 'the delivery settled (it hung for ever: the reply was destroyed and neither end nor error came)');
      assert.equal(w.lastOk, true, 'a 200 is a 200: ' + w.lastStatus);
      await fire('Long answer two');
      assert.ok(await until(() => delivered('big.hati-test.example').length >= 2, 10000), 'the next event to that address was delivered: its lane was not held');
    } finally { await drop(big.webhook.id); }
  });

  test('3.1 SSRF BY A NAME, NEVER SKIPPED (was skipped when no local name existed): names that point at this machine, a private network, the cloud metadata address, or rebind after the first check — accepted as names, refused on the socket, nothing delivered', async () => {
    for (const host of ['loop.hati-test.example', 'v6.hati-test.example', 'meta.hati-test.example', 'mixed.hati-test.example']) {
      const hk = await hookAt(host);
      try {
        await fire('SSRF ' + host);
        const w = await until(() => lastOf(hk.webhook.id), 20000);
        assert.ok(w, host + ': a delivery was tried');
        assert.equal(w.lastOk, false, host);
        assert.equal(delivered(host).length, 0, host + ': nothing reached it');
        assert.ok(fs.readFileSync(LOG, 'utf8').includes('"lookup":"' + host + '"'), host + ': the guard really asked');
      } finally { await drop(hk.webhook.id); }
    }
    /* REBINDING: the name answers a public address for the first delivery, then this machine — every delivery is judged
       on its own socket, so the second is refused though the first went */
    const rb = await hookAt('rebind.hati-test.example');
    try {
      await fire('Rebind one');
      assert.ok(await until(() => delivered('rebind.hati-test.example').length === 1, 20000), 'the first delivery, while public, went');
      await fire('Rebind two');
      assert.ok(await until(async () => { const w = await lastOf(rb.webhook.id); return w && w.lastOk === false ? w : null; }, 20000), 'the second was refused');
      assert.equal(delivered('rebind.hati-test.example').length, 1, 'nothing reached the rebound address');
    } finally { await drop(rb.webhook.id); }
    assert.ok(SERVER_SRC.includes('lookup: webhookGuardedLookup'), 'the guard on the socket is the one the server uses');
    /* no setting reaches the guard: neither function reads the environment or the settings */
    for (const fn of ['webhookGuardedLookup', 'webhookUrlRefusal', 'ipIsPrivate']) {
      const i = SERVER_SRC.indexOf('function ' + fn + '('), body = SERVER_SRC.slice(i, SERVER_SRC.indexOf('\n}\n', i));
      assert.ok(i > 0, fn); assert.ok(!/process\.env|getSetting\(/.test(body), fn + ' reads no switch');
    }
  });

  test('2.2 CONSTANT TIME, PROVED BY RUNNING (was code-read): every key and signature path calls timingSafeEqual — right, wrong and wrong-length keys, signatures, the Pulse token, a password', async () => {
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } })).status, 200);
    const count = () => (fs.existsSync(TSE) ? fs.readFileSync(TSE, 'utf8').split('\n').filter(Boolean).length : 0);
    const paths = [
      ['mailroom key, right', () => byKey(h.base, mail('tse-1'))],
      ['mailroom key, wrong', () => byKey(h.base, mail('tse-2'), KEY.replace(/.$/, 'X'))],
      ['mailroom key, wrong length', () => byKey(h.base, mail('tse-3'), KEY + 'longer')],
      ['mailroom signature, right', () => sendSigned(h.base, signed(mail('tse-4')))],
      ['mailroom signature, wrong', () => sendSigned(h.base, { ...signed(mail('tse-5')), sig: 'sha256=' + '0'.repeat(64) })],
      ['pulse token, right', () => fetch(h.base + '/api/pulse', { headers: { Authorization: 'Bearer pulse-token-for-the-fake-net-0000000001' } })],
      ['pulse token, wrong length', () => fetch(h.base + '/api/pulse', { headers: { Authorization: 'Bearer short' } })],
      ['password, wrong', () => fetch(h.base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: h.base }, body: JSON.stringify({ email: 'admin@example.co.ke', password: 'not-the-password' }) })],
    ];
    for (const [name, run] of paths) {
      const n0 = count();
      const r = await run(); if (r && typeof r.text === 'function') await r.text().catch(() => {});
      assert.ok(count() > n0, name + ': no constant-time compare ran');
    }
  });
});

/* ═══ STEP 2 — GET /api/pulse (off unless MAPPER_TOKEN is set) ════════════════════════════════════════════════════ */
describe('Pulse (inbound read-only feed)', () => {
  test('2.1/2.6 OFF by default (404); ON with a token: no token, a wrong token, the token in the URL — 401; the 31st call in 15 minutes 429; never a secret in the answer', async () => {
    const off = await H.startHati();
    try { assert.equal((await fetch(off.base + '/api/pulse')).status, 404); } finally { await off.stop(); }
    const TOKEN = 'pulse-audit-token-' + crypto.randomBytes(8).toString('hex');
    const h = await H.startHati({ MAPPER_TOKEN: TOKEN });
    try {
      const get = (q = '', auth) => fetch(h.base + '/api/pulse' + q, auth ? { headers: { Authorization: auth } } : {});
      assert.equal((await get()).status, 401);
      assert.equal((await get('', 'Bearer ' + TOKEN + 'x')).status, 401);
      assert.equal((await get('?token=' + TOKEN)).status, 401);
      assert.equal((await get('', TOKEN)).status, 401, 'the bare token without "Bearer "');
      const ok = await get('', 'Bearer ' + TOKEN);
      assert.equal(ok.status, 200);
      const body = await ok.text();
      assert.ok(!body.includes(TOKEN) && !/sk-ant|"key"/i.test(body), 'no token or key in the answer');
      const codes = [];
      for (let i = 0; i < 27; i++) codes.push((await get('', 'Bearer ' + TOKEN)).status);
      assert.equal(codes[codes.length - 1], 429, 'the 31st call is refused: ' + codes.join(','));
    } finally { await h.stop(); }
  });
});

/* ═══ STEP 4 — RULE 14: REPLY SPEED, THE QUEUE, A KILL MID-JOB ══════════════════════════════════════════════════════ */
describe('Rule 14 — reply speed and the stored queue', () => {
  test('4.1 SPEED: ten attachments of 2.2 MB (about 29 MB) by the signed way are answered in under a second', async () => {
    const h = await H.startHati(); const W = await H.seedWorkspace(h, { approvalRules: [] });
    try {
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
      const body = { from: 'a@b.example', subject: 'speed-signed', messageId: '<speed@b.example>',
        attachments: Array.from({ length: 10 }, (_, i) => ({ filename: `s${i}.pdf`, content: bigPdf(Math.round(2.2 * 1024 * 1024)) })) };
      const s = signed(body);
      const r = await sendSigned(h.base, s);
      assert.ok(r.status === 200 || r.status === 202, r.text.slice(0, 200));
      assert.ok(r.ms < 1000, 'answered in ' + r.ms + ' ms');
      console.log('# measured: 29 MB signed email answered in ' + r.ms + ' ms (' + r.status + ')');
      assert.ok(await until(() => filed(h.dataDir, 'speed-signed').length === 10, 30000), 'then all ten filed');
    } finally { await h.stop(); }
  });

  test('4.2 KILLED MID-JOB: the server is killed the moment a big email is answered; after the restart it is filed exactly once, and the sender\'s retry files nothing more', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-wm-'));
    let h1 = await H.startHati({ HATI_DATA: dir }), h2 = null;
    try {
      const W = await H.seedWorkspace(h1, { approvalRules: [] });
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
      const body = { from: 'a@b.example', subject: 'killed-mid-job', messageId: '<killed@b.example>',
        attachments: Array.from({ length: 7 }, (_, i) => ({ filename: `k${i}.pdf`, content: bigPdf(3 * 1024 * 1024) })) };
      const r = await byKey(h1.base, body);
      h1.proc.kill('SIGKILL'); await new Promise(res => h1.proc.on('exit', res)); await h1.ai.stop();
      const was = h1; h1 = null; try { fs.rmSync(was.dataDir, { recursive: true, force: true }); } catch (_) { /* gone */ }
      assert.ok(r.status === 200 || r.status === 202, r.text.slice(0, 160));
      const atKill = filed(dir, 'killed-mid-job').length;
      h2 = await H.startHati({ HATI_DATA: dir });
      assert.ok(await until(() => filed(dir, 'killed-mid-job').length === 7, 30000), 'filed after the restart (was ' + atKill + ' at the kill)');
      /* the sending service did not see a clear answer and sends the same email again */
      const again = await byKey(h2.base, body);
      assert.equal(again.status, 200); assert.equal(again.json.filed, 0);
      await wait(800);
      assert.equal(filed(dir, 'killed-mid-job').length, 7, 'exactly once');
      const states = withDb(dir, d => d.prepare("SELECT status FROM jobs WHERE kind='mailroom'").all().map(x => x.status));
      assert.ok(states.every(s => s === 'done'), 'no job stuck: ' + states.join(','));
    } finally {
      if (h1) await h1.stop(); if (h2) await h2.stop();
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) { /* gone */ }
    }
  });

  test('4.2 FIXED (was GAP crash + no Message-ID): the sender\'s retry of an email with no Message-ID, after a crash, is the same email — filed ONCE between the saved copy and the retry (W3)', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-wm-'));
    let h1 = await H.startHati({ HATI_DATA: dir, HATI_JOB_RETRY_MS: '60000' }), h2 = null;
    try {
      const W = await H.seedWorkspace(h1, { approvalRules: [] });
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
      /* the disk refuses the filing for a moment, so the email waits in the queue when the server dies */
      withDb(dir, d => d.exec(`CREATE TRIGGER t_hold BEFORE INSERT ON contracts WHEN NEW.json LIKE '%crash-no-mid%' BEGIN SELECT RAISE(ABORT, 'disk trouble'); END`));
      const email = mail('crash-no-mid');   // ONE email: the retry carries the very same bytes
      const r = await byKey(h1.base, email);
      assert.ok(r.json && r.json.job, r.text.slice(0, 160));
      h1.proc.kill('SIGKILL'); await new Promise(res => h1.proc.on('exit', res)); await h1.ai.stop();
      const was = h1; h1 = null; try { fs.rmSync(was.dataDir, { recursive: true, force: true }); } catch (_) { /* gone */ }
      withDb(dir, d => d.exec('DROP TRIGGER t_hold'));
      h2 = await H.startHati({ HATI_DATA: dir });
      const again = await byKey(h2.base, email);   // the sender's retry
      assert.equal(again.status, 200);
      assert.ok(await until(() => filed(dir, 'crash-no-mid').length >= 1, 20000), 'filed: ' + filed(dir, 'crash-no-mid').length);
      /* both the saved copy (re-queued at start) and the retry have run to their end */
      assert.ok(await until(() => withDb(dir, d => d.prepare("SELECT COUNT(*) n FROM jobs WHERE kind='mailroom' AND status IN ('queued','running')").get().n) === 0, 20000), 'the queue settled');
      assert.equal(filed(dir, 'crash-no-mid').length, 1, 'filed once, not twice');
    } finally {
      if (h1) await h1.stop(); if (h2) await h2.stop();
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) { /* gone */ }
    }
  });

  test('4.3 WHO SEES AND RETRIES JOBS: a Viewer and an Editor get 403 on the list and on Try again; nobody signed in 401', async () => {
    const h = await H.startHati(); const W = await H.seedWorkspace(h, { approvalRules: [] });
    try {
      await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'viewer@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
      const v = h.client('viewer@example.co.ke');
      await v.json('/api/login', { method: 'POST', body: { email: 'viewer@example.co.ke', password: 'temporary-pass-1' } });
      await v.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
      for (const c of [v, W.unrestricted]) {
        assert.equal((await c.raw('/api/jobs')).status, 403);
        assert.equal((await c.raw('/api/jobs?status=failed')).status, 403);
        assert.equal((await c.raw('/api/jobs/jb_any/retry', { method: 'POST', body: {} })).status, 403);
      }
      assert.equal((await fetch(h.base + '/api/jobs')).status, 401);
      assert.equal((await fetch(h.base + '/api/jobs/jb_any/retry', { method: 'POST', headers: { Origin: h.base } })).status, 401);
      assert.equal((await W.admin.raw('/api/jobs')).status, 200);
    } finally { await h.stop(); }
  });
});

describe('W3 + Rule 15 — the fingerprint is made only for an email with no Message-ID', () => {
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  test('an email WITH a Message-ID never has every attachment decoded and hashed a second time', () => {
    const heavy = strip(fs.readFileSync(path.join(__dirname, '..', 'server', 'heavy.js'), 'utf8'));
    const read = heavy.slice(heavy.indexOf('mailroomRead({'), heavy.indexOf('mailroomFp({'));
    assert.ok(read.length > 100, 'the reading step is found, and comes before the fingerprint step');
    assert.ok(!/mailroomFingerprintOf\(/.test(read), 'the reading step (run for every email) makes no fingerprint');
    const run = strip(SERVER_SRC).slice(strip(SERVER_SRC).indexOf('async function mailroomJobRun('));
    const body = run.slice(0, run.indexOf('\n}\n'));
    assert.match(body, /const messageId = mailroomMessageIdOf\(b\);[\s\S]*messageId \? null : \(await heavyWork\.heavyRun\('mailroomFp'/,
      'the fingerprint is asked for only when the email has no Message-ID');
  });
});
