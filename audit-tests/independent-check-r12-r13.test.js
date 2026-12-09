/* INDEPENDENT CHECK OF RULES 12 AND 13 (7 Dec 2026). Written by a separate session that did not build the fix
   (pull request #1222). Each test attacks the Mailroom fix from an angle the fixer's own tests do not take: other
   routes, other roles, odd values, parallel requests, direct database access. Same convention as
   security-audit.test.js: a test named "GAP:" asserts a weakness that still exists today, so it PASSES while the
   weakness stands and must be flipped (never deleted) once it is fixed. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF').toString('base64');
const fp = k => crypto.createHash('sha256').update(k, 'utf8').digest('hex');

describe('Independent check — Rules 12 and 13 (the Mailroom)', () => {
  let h, W;
  const KEY = 'independent-check-mailroom-key-0001';
  const FP = fp(KEY);
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
    assert.equal(r.status, 200, 'setting the Mailroom key');
  });
  after(async () => { await h.stop(); });

  const mail = (id, subject) => ({ from: 'someone@supplier.example', subject, ...(id != null ? { messageId: id } : {}),
    attachments: [{ filename: 'contract.pdf', contentType: 'application/pdf', content: PDF }] });
  const byKey = (body, key = KEY) => h.client('mail').raw('/api/mailroom', { method: 'POST', headers: { 'x-hati-mailroom-key': key }, body });
  const signedWith = async (secretHex, body, at = String(Math.floor(Date.now() / 1000)), extra = {}) => {
    const text = JSON.stringify(body);
    const sig = 'sha256=' + crypto.createHmac('sha256', secretHex).update(at + '.' + text).digest('hex');
    const res = await fetch(h.base + '/api/mailroom', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-HaTi-Signature': sig, 'X-HaTi-Timestamp': at, ...extra }, body: text });
    const t = await res.text(); let json = null; try { json = JSON.parse(t); } catch (_) {}
    return { status: res.status, json, text: t };
  };
  const db = fn => { const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db')); try { return fn(d); } finally { d.close(); } };
  const storedHash = () => db(d => (JSON.parse(d.prepare("SELECT json FROM settings WHERE key='appSettings'").get().json).mailroom || {}).keyHash);
  const filed = subject => db(d => d.prepare('SELECT json FROM contracts').all().map(r => JSON.parse(r.json))
    .filter(c => ((c.migration || {}).mailroom || {}).subject === subject).length);
  /* every text a response carries, a ZIP's entries inflated */
  const textsOf = async res => {
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50) {
      const out = []; let off = 0;
      while (off + 30 <= buf.length && buf.readUInt32LE(off) === 0x04034b50) {
        const method = buf.readUInt16LE(off + 8), csize = buf.readUInt32LE(off + 18), nlen = buf.readUInt16LE(off + 26), xlen = buf.readUInt16LE(off + 28);
        const data = buf.subarray(off + 30 + nlen + xlen, off + 30 + nlen + xlen + csize);
        out.push((method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8'));
        off += 30 + nlen + xlen + csize;
      }
      return out.join('\n');
    }
    return buf.toString('utf8');
  };

  test('Rule 12 attack (other routes): no admin-readable route hands out the key or its fingerprint', async () => {
    const routes = ['/api/bootstrap', '/api/ai/config', '/api/me/copy', '/api/trail/summary', '/api/trail/export', '/api/outbox',
      '/api/access-check', '/api/look/changes', '/api/settings-asks', '/api/activity', '/api/brain', '/api/org/branding',
      '/api/export/workspace.zip', '/api/export/contracts.csv', '/api/stats', '/api/ai/usage'];
    const read = { admin: [], unrestricted: [] };
    for (const who of ['admin', 'unrestricted']) {
      for (const p of routes) {
        const res = await fetch(h.base + p, { headers: { Cookie: W[who].cookie } });
        if (res.status === 200) read[who].push(p);
        const body = await textsOf(res);
        assert.equal(body.includes(KEY), false, `${who} ${p} (${res.status}) carries the Mailroom key`);
        assert.equal(body.includes(FP), false, `${who} ${p} (${res.status}) carries the key's fingerprint (the signing secret)`);
      }
    }
    /* the sweep must really have read these routes, not been turned away at the door */
    assert.ok(read.admin.length >= 12, 'admin read only ' + read.admin.join(', '));
    assert.ok(read.unrestricted.includes('/api/bootstrap'), 'editor read ' + read.unrestricted.join(', '));
  });

  test('Rule 12 attack (another role, another route): an Editor cannot set the key through the template-manager settings routes', async () => {
    const before = storedHash();
    const ATTACK = 'editor-planted-mailroom-key-000000001';
    await W.unrestricted.raw('/api/settings/filing', { method: 'PUT', body: { valueStreams: [], templateCategories: [], mailroom: { key: ATTACK } } });
    await W.unrestricted.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [], mailroom: { key: ATTACK } } });
    await W.unrestricted.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: ATTACK } } });
    assert.equal(storedHash(), before, 'the stored fingerprint moved');
    assert.equal((await byKey(mail(null, 'editor attack'), ATTACK)).status, 401);
  });

  test('Rule 12 attack (odd values): a settings save with key 0, null, an array, an object or only spaces neither switches the Mailroom off nor changes its key', async () => {
    const before = storedHash();
    for (const key of [0, null, ['x'.repeat(40)], { k: 'x'.repeat(40) }, ' '.repeat(40), '', false]) {
      const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key, folder: '', plainKey: true } } });
      assert.ok(r.status === 200 || r.status === 400, `key ${JSON.stringify(key)} gave ${r.status}`);
      assert.equal(storedHash(), before, `key ${JSON.stringify(key)} moved the stored fingerprint`);
    }
    assert.equal((await byKey({ from: 'a@b.example', subject: 'x', attachments: [] })).status, 200, 'the real key stopped working');
  });

  test('Rule 12 attack (odd time stamps): 0, an hour ahead, an hour old, spaces, a 13-digit millisecond stamp are all refused; a fresh ISO time is accepted', async () => {
    const nowS = Math.floor(Date.now() / 1000);
    for (const at of ['0', String(nowS + 3600), String(nowS - 3600), '   ', String(Date.now()), '-1', 'yesterday']) {
      const r = await signedWith(FP, mail(null, 'odd stamp ' + at), at);
      assert.equal(r.status, 401, `time stamp ${JSON.stringify(at)} gave ${r.status}`);
    }
    const iso = new Date().toISOString();
    const ok = await signedWith(FP, mail('<iso-stamp@supplier.example>', 'iso stamp'), iso);
    assert.equal(ok.status, 200, ok.text);
  });

  test('Rule 12 attack (signature wins over key): a correct key header beside a wrong signature is refused', async () => {
    const r = await signedWith(fp('not-the-key-0000000000000000'), mail(null, 'both headers'), undefined, { 'x-hati-mailroom-key': KEY });
    assert.equal(r.status, 401);
    assert.equal(filed('both headers'), 0);
  });

  test('Rule 12 attack (not JSON): a signed post sent as text/plain is refused, not filed unchecked', async () => {
    const at = String(Math.floor(Date.now() / 1000));
    const text = JSON.stringify(mail(null, 'plain text body'));
    const sig = 'sha256=' + crypto.createHmac('sha256', FP).update(at + '.' + text).digest('hex');
    const res = await fetch(h.base + '/api/mailroom', { method: 'POST', headers: { 'Content-Type': 'text/plain', 'X-HaTi-Signature': sig, 'X-HaTi-Timestamp': at }, body: text });
    assert.equal(res.status, 401);
  });

  test('GAP (Rule 12): the signing secret is the fingerprint stored in the database — anyone who can read the database file can sign a post HaTi accepts', async () => {
    const stolen = String(storedHash()).replace(/^sha256:/, '');
    const r = await signedWith(stolen, mail('<db-reader@attacker.example>', 'signed from a stolen database'));
    assert.equal(r.status, 200, 'a post signed with the fingerprint read from the database was refused — re-check rule 12');
    assert.equal(r.json.filed, 1);
  });

  test('FIXED (was GAP (Rules 12/13): "the key way has no time stamp, so the same key-carrying email with no Message-ID, sent again later, is filed AGAIN"): the repeat is known by its fingerprint and files nothing', async () => {
    const a = await byKey(mail(null, 'replayed by key'));
    const b = await byKey(mail(null, 'replayed by key'));
    assert.equal(a.json.filed, 1); assert.equal(b.json.filed, 0); assert.equal(b.json.duplicate, true);
    assert.equal(filed('replayed by key'), 1, 'the replay filed a second draft');
  });

  test('FIXED (was GAP (Rules 12/13): "inside the five-minute window, a captured SIGNED post with no Message-ID can be sent again and files twice"): the replay is refused and files nothing', async () => {
    const body = mail(null, 'signed replay');
    const at = String(Math.floor(Date.now() / 1000));
    const a = await signedWith(FP, body, at); const b = await signedWith(FP, body, at);
    assert.equal(a.status, 200);
    assert.ok(b.status === 409 || b.status === 401, 'the replay was answered ' + b.status);
    assert.match(String(b.json && b.json.error), /already/i, 'the refusal says why in a plain sentence');
    assert.equal(filed('signed replay'), 1, 'the replay filed a second draft');
  });

  test('Rule 13 attack (parallel): the same email sent six times at once files ONE draft', async () => {
    const body = mail('<parallel-6@supplier.example>', 'parallel six');
    const rs = await Promise.all(Array.from({ length: 6 }, () => byKey(body)));
    assert.ok(rs.every(r => r.status === 200), rs.map(r => r.status).join(','));
    assert.equal(rs.reduce((n, r) => n + (r.json.filed || 0), 0), 1);
    assert.equal(filed('parallel six'), 1);
  });

  test('Rule 13 attack (odd values): an empty or "<>" Message-ID is treated as none — it never becomes one shared id that swallows later emails', async () => {
    const a = await byKey(mail('<>', 'empty id one'));
    const b = await byKey(mail('<>', 'empty id two'));
    const c = await byKey(mail('   ', 'empty id three'));
    /* updated 9 Dec 2026 (W1): was repeatChecked false — an email with no Message-ID is now checked by its fingerprint */
    for (const r of [a, b, c]) { assert.equal(r.json.filed, 1); assert.equal(r.json.repeatChecked, true); assert.equal(r.json.checkedBy, 'fingerprint'); }
    assert.equal(db(d => d.prepare("SELECT COUNT(*) n FROM mailroom_messages WHERE message_id IN ('', '<>')").get().n), 0);
  });

  test('Rule 13 attack (failed first delivery): an email that filed nothing is not remembered, so its retry still files', async () => {
    const id = '<retry-after-nothing@supplier.example>';
    const bad = await byKey({ ...mail(id, 'retry after nothing'), attachments: [{ filename: 'x.pdf', content: Buffer.from('not a document').toString('base64') }] });
    assert.equal(bad.json.filed, 0);
    const good = await byKey(mail(id, 'retry after nothing'));
    assert.equal(good.json.filed, 1);
    const again = await byKey(mail(id, 'retry after nothing'));
    assert.equal(again.json.filed, 0); assert.equal(again.json.duplicate, true);
  });
});
