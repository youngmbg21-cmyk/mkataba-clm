/* RULES 12 AND 13 — A SIGNED MAILROOM POST IS TAKEN ONCE (security round 2, 8 Dec 2026).
   The signed way (X-HaTi-Timestamp + X-HaTi-Signature) refused a post older than five minutes, but INSIDE those five
   minutes the very same signed post could be sent again and was taken again (an email with no Message-ID filed twice).
   Now each accepted signature is remembered — a hash of it, with the moment its time stamp runs out — in the database
   (mailroom_signatures), so the same signature a second time is refused 409, said in plain words, and written to
   mailroom_log as a refusal. Old rows are swept. Kept in the database, not memory, so a restart forgets nothing.
   These tests attack from angles the independent check did not: the same body RE-SIGNED with a new time stamp (a new
   delivery — taken — while the Message-ID repeat check still files nothing new), a replay AFTER A RESTART, and the
   remembered row itself (only a hash is kept, never the signature). Every test here was RED at the parent. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const KEY = 'rule12-13-replay-mailroom-key-00000001';
const SECRET = crypto.createHash('sha256').update(KEY, 'utf8').digest('hex');
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF').toString('base64');
const mail = (id, subject) => ({ from: 'someone@supplier.example', subject, ...(id ? { messageId: id } : {}),
  attachments: [{ filename: 'contract.pdf', contentType: 'application/pdf', content: PDF }] });
const sign = (body, at = String(Math.floor(Date.now() / 1000))) => {
  const text = JSON.stringify(body);
  return { at, text, sig: 'sha256=' + crypto.createHmac('sha256', SECRET).update(at + '.' + text).digest('hex') };
};
const send = async (base, s) => {
  const res = await fetch(base + '/api/mailroom', { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-HaTi-Signature': s.sig, 'X-HaTi-Timestamp': s.at }, body: s.text });
  const t = await res.text(); let json = null; try { json = JSON.parse(t); } catch (_) {}
  return { status: res.status, json, text: t };
};
const withDb = (dir, fn) => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); try { return fn(d); } finally { d.close(); } };
const filed = (dir, subject) => withDb(dir, d => d.prepare('SELECT json FROM contracts').all().map(r => JSON.parse(r.json))
  .filter(c => ((c.migration || {}).mailroom || {}).subject === subject).length);
const refusals = dir => withDb(dir, d => d.prepare('SELECT why FROM mailroom_log ORDER BY id').all().map(r => r.why));

describe('Rules 12/13 — a signed Mailroom post is taken once', () => {
  let h, W;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
    assert.equal(r.status, 200);
  });
  after(async () => { await h.stop(); });

  test('the same signed post sent twice: the first files, the second is refused in plain words and logged', async () => {
    const s = sign(mail(null, 'replay once'));
    const a = await send(h.base, s);
    assert.equal(a.status, 200, a.text); assert.equal(a.json.filed, 1);
    const before = refusals(h.dataDir).length;
    const b = await send(h.base, s);
    assert.ok(b.status === 409 || b.status === 401, 'the replay was answered ' + b.status + ' ' + b.text.slice(0, 160));
    assert.match(String(b.json && b.json.error), /already/i, 'the refusal says why in a plain sentence');
    assert.equal(filed(h.dataDir, 'replay once'), 1, 'one draft for one signed post');
    const log = refusals(h.dataDir);
    assert.equal(log.length, before + 1, 'the replay is written to mailroom_log');
    assert.match(log[log.length - 1], /replay|already/i);
  });

  test('the same body RE-SIGNED with a new time stamp is a new delivery — taken — and its Message-ID still files nothing new', async () => {
    const body = mail('<resigned@supplier.example>', 'resigned');
    const nowS = Math.floor(Date.now() / 1000);
    const a = await send(h.base, sign(body, String(nowS - 5)));
    assert.equal(a.status, 200, a.text); assert.equal(a.json.filed, 1);
    const b = await send(h.base, sign(body, String(nowS)));
    assert.equal(b.status, 200, 'a fresh signature is not a replay: ' + b.text.slice(0, 160));
    assert.equal(b.json.filed, 0); assert.equal(b.json.duplicate, true, 'the Message-ID repeat check still holds');
    assert.equal(filed(h.dataDir, 'resigned'), 1);
  });

  test('the same signature with its time stamp written another way (ISO) does not slip past: it is a wrong signature', async () => {
    const at = String(Math.floor(Date.now() / 1000));
    const s = sign(mail(null, 'iso twin'), at);
    assert.equal((await send(h.base, s)).status, 200);
    const twin = await send(h.base, { ...s, at: new Date(Number(at) * 1000).toISOString() });
    assert.equal(twin.status, 401);
    assert.equal(filed(h.dataDir, 'iso twin'), 1);
  });

  test('six copies of one signed post sent at once: exactly one is taken', async () => {
    const s = sign(mail(null, 'parallel signed'));
    const rs = await Promise.all(Array.from({ length: 6 }, () => send(h.base, s)));
    assert.equal(rs.filter(r => r.status === 200).length, 1, rs.map(r => r.status).join(','));
    assert.equal(filed(h.dataDir, 'parallel signed'), 1);
  });

  test('only a hash of the signature is kept, with when it runs out, and rows past their time are swept', async () => {
    const s = sign(mail(null, 'kept as hash'));
    assert.equal((await send(h.base, s)).status, 200);
    const hex = s.sig.slice(7);
    const rows = withDb(h.dataDir, d => d.prepare('SELECT * FROM mailroom_signatures').all());
    assert.ok(rows.length >= 1);
    assert.equal(JSON.stringify(rows).includes(hex), false, 'the signature itself is never stored');
    const nowS = Date.now() / 1000;
    assert.ok(rows.every(r => r.expires > nowS && r.expires <= nowS + 2 * 300), 'each row runs out with its time stamp');
    withDb(h.dataDir, d => d.prepare('INSERT INTO mailroom_signatures (sig_hash, expires) VALUES (?,?)').run('stale-row', 1));
    assert.equal((await send(h.base, sign(mail(null, 'sweeps')))).status, 200);
    assert.equal(withDb(h.dataDir, d => d.prepare("SELECT COUNT(*) n FROM mailroom_signatures WHERE sig_hash='stale-row'").get().n), 0,
      'a row past its time is swept');
  });
});

describe('Rules 12/13 — ATTACK (restart): a replay after the server restarts is still refused', () => {
  test('a signed post taken before a restart is refused when sent again after it', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-r12r-'));
    let h1 = await H.startHati({ HATI_DATA: dir }), h2 = null;
    try {
      const W = await H.seedWorkspace(h1, { approvalRules: [] });
      await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
      const s = sign(mail(null, 'across a restart'));
      const a = await send(h1.base, s);
      assert.equal(a.status, 200, a.text);
      h1.proc.kill('SIGKILL'); await new Promise(r => h1.proc.on('exit', r)); await h1.ai.stop();
      const was = h1; h1 = null; try { fs.rmSync(was.dataDir, { recursive: true, force: true }); } catch (_) {}
      h2 = await H.startHati({ HATI_DATA: dir });
      const b = await send(h2.base, s);
      assert.ok(b.status === 409 || b.status === 401, 'after a restart the replay was answered ' + b.status + ' ' + b.text.slice(0, 160));
      assert.equal(filed(dir, 'across a restart'), 1);
    } finally {
      if (h1) await h1.stop(); if (h2) await h2.stop();
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
    }
  });
});
