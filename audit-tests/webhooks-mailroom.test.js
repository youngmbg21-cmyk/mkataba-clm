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
    const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '' } } });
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
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY2, folder: '' } } })).status, 200);
    try {
      assert.equal((await byKey(h.base, mail('old-key-after'))).status, 401);
      assert.equal((await sendSigned(h.base, signed(mail('old-key-signed')))).status, 401);
      assert.equal((await byKey(h.base, mail('new-key-after'), KEY2)).status, 200);
      assert.equal(filed(h.dataDir, 'old-key-after').length + filed(h.dataDir, 'old-key-signed').length, 0);
    } finally {
      assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '' } } })).status, 200);
    }
  });

  test('2.1 GAP (forged From): a key-holding post that claims to come FROM an admin is filed with that admin as its owner, "they sent it" — the From line is never verified', async () => {
    const r = await byKey(h.base, mail('forged-from-admin', { from: 'Amina Otieno <admin@example.co.ke>', replyTo: 'attacker@evil.example' }));
    assert.equal(r.status, 200, r.text);
    const [c] = filed(h.dataDir, 'forged-from-admin');
    assert.ok(c, 'filed');
    assert.equal(c.owner && c.owner.name, 'Amina Otieno', 'the forged From picked the owner');
    assert.match(c.audit[0].detail, /admin@example\.co\.ke/, 'the trail says it arrived from the admin');
    assert.match(c.audit[0].detail, /they sent it/, 'and that the admin sent it');
    assert.ok(!JSON.stringify(c).includes('attacker@evil.example'), 'a reply-to in the body is not stored anywhere');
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

  test('2.2 CONSTANT TIME (code-read): the key and the signature are compared with timingSafeEqual; the Pulse token compare leaks only its length', () => {
    const fnOf = name => { const i = SERVER_SRC.indexOf('function ' + name + '('); assert.ok(i > 0, name); return SERVER_SRC.slice(i, SERVER_SRC.indexOf('\n}\n', i)); };
    assert.match(fnOf('mailroomKeyOk'), /timingSafeEqual/);
    assert.match(fnOf('mailroomSignatureWhy'), /timingSafeEqual/);
    assert.match(SERVER_SRC, /const safeEq = \(a, b\) => a\.length === b\.length && crypto\.timingSafeEqual/, 'safeEq returns early on a length difference (length is the only leak)');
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

  test('2.3 GAP (known open item, needs the owner): a key-carrying email with NO Message-ID sent twice files two drafts; the reply says it could not check', async () => {
    const a = await byKey(h.base, mail('no-mid-twice'));
    const b = await byKey(h.base, mail('no-mid-twice'));
    assert.equal(a.json.filed, 1); assert.equal(b.json.filed, 1);
    assert.equal(b.json.repeatChecked, false);
    assert.equal(filed(h.dataDir, 'no-mid-twice').length, 2);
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

  test('2.5 GAP (nested archive): a .docx whose word/document.xml is itself a zip carrying a program is FILED — only the outer archive is looked inside (also covered by the uploads audit, E12)', async () => {
    const inner = zipOf([['payload.exe', Buffer.concat([Buffer.from('MZ'), crypto.randomBytes(64)])]]);
    const outer = zipOf([['[Content_Types].xml', '<Types/>'], ['word/document.xml', inner, true]]);   // compressed, as every real .docx is
    const r = await byKey(h.base, { from: 'a@b.example', subject: 'nested-zip', attachments: [{ filename: 'nested.docx', content: outer.toString('base64') }] });
    assert.equal(r.status, 200, r.text.slice(0, 200));
    assert.equal(r.json.filed, 1, 'the nested program went in unseen: ' + JSON.stringify(r.json));
  });

  test('2.5 MANY TINY ATTACHMENTS: 5,000 of them are answered under a second; ten are looked at, the rest named in `skipped` (the reply grows with the count)', async () => {
    const atts = Array.from({ length: 5000 }, (_, i) => ({ filename: 'f' + i + '.pdf', content: 'QQ==' }));
    const r = await byKey(h.base, { from: 'a@b.example', subject: 'many-tiny', attachments: atts });
    assert.ok(r.status === 200 || r.status === 202, r.text.slice(0, 200));
    assert.ok(r.ms < 1000, 'answered in ' + r.ms + ' ms');
    if (r.status === 200) assert.equal(r.json.skipped.length, 5000, 'every attachment is accounted for, none silently dropped');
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
    assert.equal((await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '' } } })).status, 200);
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

  test('3.1 SSRF BY A NAME (DNS points at this machine): registered as a name, refused at send time — the local listener sees NO connection', async (t) => {
    let name = null;
    for (const n of ['vm', 'runsc', 'ip6-localhost', 'ip6-loopback']) {
      const a = await dns.promises.lookup(n, { all: true }).catch(() => []);
      if (a.length && a.every(x => x.address === '127.0.0.1' || x.address === '::1')) { name = n; break; }
    }
    if (!name) { t.skip('no name on this machine resolves only to loopback'); return; }
    let hits = 0;
    const srv = net.createServer(s => { hits++; s.destroy(); });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const port = srv.address().port;
    try {
      const hook = await W.admin.json('/api/webhooks', { method: 'POST', body: { url: `https://${name}:${port}/hook`, events: ['intake.requested'] } });
      assert.ok(hook.webhook, 'a name is accepted at registration (it is judged when it is resolved): ' + JSON.stringify(hook));
      await W.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'SSRF name', need: 'Fire the webhook.' } });
      const done = await until(async () => {
        const w = (await W.admin.json('/api/webhooks')).webhooks.find(x => x.id === hook.webhook.id);
        return w && w.lastAt ? w : null;
      }, 20000);
      assert.ok(done, 'a delivery was tried');
      assert.equal(done.lastOk, false);
      assert.equal(hits, 0, 'nothing reached the local port');
      await W.admin.raw('/api/webhooks/' + hook.webhook.id, { method: 'DELETE' });
    } finally { srv.close(); }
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
    assert.ok(!/fetch\(\s*(req\.body|b\.url|url\b)/.test(SERVER_SRC), 'no route fetches a URL a person typed');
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
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '' } } });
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
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '' } } });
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

  test('4.2 GAP (crash + no Message-ID): the sender\'s retry of an email with no Message-ID, after a crash, files it a second time', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-wm-'));
    let h1 = await H.startHati({ HATI_DATA: dir, HATI_JOB_RETRY_MS: '60000' }), h2 = null;
    try {
      const W = await H.seedWorkspace(h1, { approvalRules: [] });
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '' } } });
      /* the disk refuses the filing for a moment, so the email waits in the queue when the server dies */
      withDb(dir, d => d.exec(`CREATE TRIGGER t_hold BEFORE INSERT ON contracts WHEN NEW.json LIKE '%crash-no-mid%' BEGIN SELECT RAISE(ABORT, 'disk trouble'); END`));
      const r = await byKey(h1.base, mail('crash-no-mid'));
      assert.ok(r.json && r.json.job, r.text.slice(0, 160));
      h1.proc.kill('SIGKILL'); await new Promise(res => h1.proc.on('exit', res)); await h1.ai.stop();
      const was = h1; h1 = null; try { fs.rmSync(was.dataDir, { recursive: true, force: true }); } catch (_) { /* gone */ }
      withDb(dir, d => d.exec('DROP TRIGGER t_hold'));
      h2 = await H.startHati({ HATI_DATA: dir });
      const again = await byKey(h2.base, mail('crash-no-mid'));   // the sender's retry
      assert.equal(again.status, 200);
      assert.ok(await until(() => filed(dir, 'crash-no-mid').length === 2, 20000), 'filed twice: ' + filed(dir, 'crash-no-mid').length);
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
      assert.equal((await fetch(h.base + '/api/jobs/jb_any/retry', { method: 'POST' })).status, 401);
      assert.equal((await W.admin.raw('/api/jobs')).status, 200);
    } finally { await h.stop(); }
  });
});
