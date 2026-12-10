/* READ-ONLY SECURITY AUDIT TESTS (7 Dec 2026). Each test runs against a throwaway local HaTi
   (temp data folder, fake AI, no email). They PROVE what the code does today; a test that
   documents a weakness asserts the weakness and says so in its name ("GAP:"). A GAP that has since been
   fixed is FLIPPED, never deleted: its name says "FIXED (was GAP …)" and it asserts the fix. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

describe('Rule 1 — two companies on two HaTi servers never see each other', () => {
  let A, B, WA, WB;
  before(async () => {
    A = await H.startHati(); WA = await H.seedWorkspace(A, { approvalRules: [] });
    B = await H.startHati();
    const bAdmin = B.client('b-admin');
    await bAdmin.json('/api/setup', { method: 'POST', body: { org: 'Company B Ltd', name: 'Bea B', email: 'bea@companyb.example',
      password: 'companyb-password-1', data: { uid: 300, contracts: [{ id: 'MK-BONLY', name: 'Company B secret deal', counterparty: 'X', folder: 'proc',
        status: 'Draft', value: 1, audit: [], signatures: [], comments: [], obligations: [], rounds: [] }], settings: {} } } });
    WB = bAdmin;
  });
  after(async () => { await A.stop(); await B.stop(); });

  test('Company A admin cookie presented to Company B server is refused 401', async () => {
    const r = await fetch(B.base + '/api/contracts/MK-BONLY', { headers: { Cookie: WA.admin.cookie } });
    assert.equal(r.status, 401);
  });
  test('Company A admin asking its own server for Company B contract id gets 404 (it does not exist there)', async () => {
    const r = await WA.admin.raw('/api/contracts/MK-BONLY');
    assert.equal(r.status, 404);
  });
  test('Company B admin reads own contract (control)', async () => {
    const r = await WB.raw('/api/contracts/MK-BONLY');
    assert.equal(r.status, 200);
  });
  test('inside one company: a stream-restricted member asking for another stream contract gets 404', async () => {
    const r = await WA.restricted.raw('/api/contracts/MK-B1');
    assert.equal(r.status, 404);
  });
  test('a second /api/setup (a second company on the same server) is refused 409', async () => {
    const r = await A.client('intruder').raw('/api/setup', { method: 'POST', body: { org: 'Other Co', name: 'Eve', email: 'eve@other.example', password: 'other-password-123' } });
    assert.equal(r.status, 409);
  });
});

describe('Rule 2 / Rule 9 — server-side role checks and honest codes', () => {
  let h, W, viewer, viewerId;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    viewerId = (await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'viewer@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } })).user.id;
    viewer = h.client('viewer');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'viewer@example.co.ke', password: 'temporary-pass-1' } });
    await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'viewer-own-pass-9' } });
  });
  after(async () => { await h.stop(); });

  test('not signed in → 401 on contract list, one contract, save, delete, export', async () => {
    const anon = h.client('anon');
    for (const [m, p] of [['GET', '/api/contracts'], ['GET', '/api/contracts/MK-A2'], ['PUT', '/api/contracts/MK-A2'],
      ['DELETE', '/api/contracts/MK-A2'], ['GET', '/api/export/contracts.csv'], ['GET', '/api/export/workspace.zip'], ['POST', '/api/shares']]) {
      const r = await anon.raw(p, { method: m, body: m === 'GET' || m === 'DELETE' ? undefined : {} });
      assert.equal(r.status, 401, `${m} ${p} gave ${r.status}`);
    }
  });
  test('viewer editing a contract → 403', async () => {
    const full = await viewer.json('/api/contracts/MK-A2'); const v = full._v; delete full._v;
    full.name = 'Viewer changed this';
    const r = await viewer.raw('/api/contracts/MK-A2', { method: 'PUT', body: { contract: full, baseVersion: v } });
    assert.equal(r.status, 403);
  });
  test('viewer deleting a contract → 403', async () => {
    const r = await viewer.raw('/api/contracts/MK-A2', { method: 'DELETE' });
    assert.equal(r.status, 403);
  });
  test('viewer making a share/sign link → 403', async () => {
    const r = await viewer.raw('/api/shares', { method: 'POST', body: { contractId: 'MK-A2', kind: 'sign' } });
    assert.equal(r.status, 403);
  });
  test('non-admin downloading the whole workspace → 403', async () => {
    const r = await W.unrestricted.raw('/api/export/workspace.zip');
    assert.equal(r.status, 403);
  });
  test('viewer promoting themself to admin → refused', async () => {
    const id = viewerId;
    const r = await viewer.raw('/api/users/' + id, { method: 'PATCH', body: { role: 'admin' } });
    assert.ok(r.status === 403 || r.status === 400, 'got ' + r.status);
    const boot = await W.admin.json('/api/bootstrap');
    const row = JSON.stringify(boot).includes(id) ? (boot.users || boot.team || []).find(u => u.id === id) : null;
    if (row) assert.equal(row.role, 'viewer');
  });
  test('Rule 9: a contract that does not exist and one in a hidden stream give the SAME 404 answer', async () => {
    const a = await W.restricted.raw('/api/contracts/MK-NOPE-999');
    const b = await W.restricted.raw('/api/contracts/MK-B1');
    assert.equal(a.status, 404); assert.equal(b.status, 404);
    assert.equal(a.text, b.text);
  });
  test('Rule 11: broken JSON body → 400, not 200 or 500', async () => {
    const r = await fetch(h.base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: h.base }, body: '{bad' });
    assert.equal(r.status, 400);
  });
});

describe('Rule 8 — a signed contract and its history cannot be changed, not even by an admin', () => {
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });

  test('admin changing the wording / value of signed MK-A1 does not stick', async () => {
    const full = await W.admin.json('/api/contracts/MK-A1'); const v = full._v; delete full._v;
    const before = { text: full.redlineText, value: full.value, status: full.status };
    full.redlineText = 'REWRITTEN BY ADMIN'; full.value = 1; full.status = 'Draft';
    const r = await W.admin.raw('/api/contracts/MK-A1', { method: 'PUT', body: { contract: full, baseVersion: v } });
    const now = await W.admin.json('/api/contracts/MK-A1');
    assert.ok(r.status >= 400 || (now.redlineText === before.text && now.value === before.value && now.status === before.status),
      'status ' + r.status + ' stored ' + JSON.stringify({ t: now.redlineText, v: now.value, s: now.status }));
    assert.equal(now.redlineText, before.text); assert.equal(now.value, before.value); assert.equal(now.status, before.status);
  });
  test('admin shortening the history trail of a contract does not stick', async () => {
    const full = await W.admin.json('/api/contracts/MK-A2'); const v = full._v; delete full._v;
    const n = (full.audit || []).length; assert.ok(n >= 1);
    full.audit = [];
    await W.admin.raw('/api/contracts/MK-A2', { method: 'PUT', body: { contract: full, baseVersion: v } });
    const now = await W.admin.json('/api/contracts/MK-A2');
    assert.ok((now.audit || []).length >= n, 'trail shortened to ' + (now.audit || []).length);
  });
  test('admin deleting a signed contract → refused', async () => {
    const r = await W.admin.raw('/api/contracts/MK-A1', { method: 'DELETE' });
    assert.equal(r.status, 409);
  });
  test('FIXED (was GAP: the history lives inside the contract row; the database itself does not stop an UPDATE (no append-only table, no trigger)) — every change to contracts is written by a trigger into contract_history, and the database refuses UPDATE and DELETE of that table', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
    assert.equal(/CREATE TRIGGER[^`]*contracts/i.test(src), true, 'no trigger on contracts — rule 8 regressed');
    const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try {
      assert.ok(d.prepare("SELECT COUNT(*) n FROM contract_history WHERE contract_id='MK-A2'").get().n >= 1, 'no history rows for MK-A2');
      assert.throws(() => d.prepare("UPDATE contract_history SET changes='{}' WHERE contract_id='MK-A2'").run(), /add-only/);
      assert.throws(() => d.prepare("DELETE FROM contract_history WHERE contract_id='MK-A2'").run(), /add-only/);
    } finally { d.close(); }
  });
});

describe('Rule 7 — a saved contract survives a server restart', () => {
  test('save, kill the server, start a new one on the same data folder, contract is still there', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-audit-'));
    const h1 = await H.startHati({ HATI_DATA: dir });
    const W = await H.seedWorkspace(h1, { approvalRules: [] });
    const full = await W.admin.json('/api/contracts/MK-A2'); const v = full._v; delete full._v;
    full.name = 'Saved before restart';
    await W.admin.json('/api/contracts/MK-A2', { method: 'PUT', body: { contract: full, baseVersion: v } });
    h1.proc.kill('SIGKILL'); await new Promise(r => h1.proc.on('exit', r)); await h1.ai.stop();
    const h2 = await H.startHati({ HATI_DATA: dir });
    try {
      const c = h2.client('admin2');
      await c.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
      const back = await c.json('/api/contracts/MK-A2');
      assert.equal(back.name, 'Saved before restart');
    } finally { await h2.stop(); }
  });
});

describe('Rules 12 / 13 / 14 — the one inbound webhook (the Mailroom)', () => {
  let h, W;
  const KEY = 'audit-mailroom-key-0123456789';
  const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF').toString('base64');
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
  });
  after(async () => { await h.stop(); });
  const post = (key, body) => h.client('mail').raw('/api/mailroom', { method: 'POST', headers: key ? { 'x-hati-mailroom-key': key } : {}, body });
  const email = { from: 'someone@supplier.example', subject: 'Contract', messageId: '<same-id@supplier.example>',
    attachments: [{ filename: 'contract.pdf', contentType: 'application/pdf', content: PDF }] };
  const mail = (id, subject) => ({ from: 'someone@supplier.example', subject: subject || 'Contract ' + id, ...(id ? { messageId: '<' + id + '@supplier.example>' } : {}),
    attachments: [{ filename: 'contract.pdf', contentType: 'application/pdf', content: PDF }] });
  /* the signed way: HMAC-SHA256 over "timestamp.body", keyed with the SHA-256 fingerprint of the key (the only form
     HaTi keeps), sent as X-HaTi-Timestamp + X-HaTi-Signature: sha256=<hex> — the shape of HaTi's own outgoing webhooks */
  const secretOf = k => crypto.createHash('sha256').update(k, 'utf8').digest('hex');
  const signed = async (body, { key = KEY, at = Math.floor(Date.now() / 1000), sig, bodyText } = {}) => {
    const text = bodyText != null ? bodyText : JSON.stringify(body);
    const s = sig != null ? sig : 'sha256=' + crypto.createHmac('sha256', secretOf(key)).update(at + '.' + text).digest('hex');
    const headers = { 'Content-Type': 'application/json', ...(s ? { 'X-HaTi-Signature': s } : {}), ...(at != null && at !== '' ? { 'X-HaTi-Timestamp': String(at) } : {}) };
    const res = await fetch(h.base + '/api/mailroom', { method: 'POST', headers, body: JSON.stringify(body) });
    const t = await res.text(); let json = null; try { json = JSON.parse(t); } catch (_) {}
    return { status: res.status, json, text: t };
  };
  const refusals = () => { const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try { return d.prepare('SELECT why FROM mailroom_log').all().map(r => r.why); } finally { d.close(); } };
  const filedBySubject = async subject => { const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try { return d.prepare('SELECT json FROM contracts').all().map(r => JSON.parse(r.json))
      .filter(c => ((c.migration || {}).mailroom || {}).subject === subject).length; } finally { d.close(); } };

  test('missing key → 401, nothing filed', async () => {
    const r = await post(null, email); assert.equal(r.status, 401);
  });
  test('wrong key → 401, nothing filed', async () => {
    const r = await post('wrong-key', email); assert.equal(r.status, 401);
  });
  test('the plain key alone is still accepted (owner: "Key + signature both OK")', async () => {
    const r = await post(KEY, mail('plain-1')); assert.equal(r.status, 200); assert.equal(r.json.filed, 1);
  });
  test('Rule 12: a correctly signed, fresh message is accepted', async () => {
    const r = await signed(mail('signed-ok')); assert.equal(r.status, 200, r.text); assert.equal(r.json.filed, 1);
  });
  test('Rule 12: a WRONG signature → 401, nothing filed, and the refusal is logged', async () => {
    const before = refusals().length;
    const r = await signed(mail('signed-bad'), { key: 'not-the-key-at-all-000000000' });
    assert.equal(r.status, 401);
    assert.equal(refusals().length, before + 1, 'the refusal is written to the mailroom_log table');
    assert.match(h.log(), /\[mailroom\] refused/);
  });
  test('Rule 12: a signature over DIFFERENT words than were sent → 401', async () => {
    const r = await signed(mail('signed-tampered'), { bodyText: JSON.stringify(mail('something-else')) });
    assert.equal(r.status, 401);
  });
  test('Rule 12: an OLD time stamp (10 minutes ago), correctly signed → 401 (a captured message cannot be replayed)', async () => {
    const r = await signed(mail('signed-old'), { at: Math.floor(Date.now() / 1000) - 600 });
    assert.equal(r.status, 401); assert.match(refusals().slice(-1)[0] || '', /old|time/i);
  });
  test('Rule 12: a signature with NO time stamp → 401', async () => {
    const r = await signed(mail('signed-no-time'), { at: '' , sig: 'sha256=' + 'ab'.repeat(32) });
    assert.equal(r.status, 401);
  });
  test('Rule 12: a signature header but an empty signature → 401', async () => {
    const r = await signed(mail('signed-empty'), { sig: 'sha256=' });
    assert.equal(r.status, 401);
  });
  test('FIXED (rule 13; was GAP "the SAME email delivered twice is filed twice"): the same email twice is filed ONCE', async () => {
    const a = await post(KEY, email); const b = await post(KEY, email);
    assert.equal(a.json.filed, 1); assert.equal(b.json.filed, 0);
    assert.equal(b.json.duplicate, true);
    assert.deepEqual(b.json.ids, a.json.ids, 'the repeat answers with the draft the first delivery made');
    assert.equal(await filedBySubject('Contract'), 1, 'one draft in the book for one email');
  });
  test('Rule 13: the same Message-ID, once plain and once signed, with or without <>, makes ONE record', async () => {
    const first = await post(KEY, mail('twice-mixed', 'Twice mixed'));
    const again = await signed({ ...mail('twice-mixed', 'Twice mixed'), messageId: 'twice-mixed@supplier.example' });
    const third = await post(KEY, { ...mail(null, 'Twice mixed'), message_id: '<twice-mixed@supplier.example>' });
    assert.equal(first.json.filed, 1); assert.equal(again.json.filed, 0); assert.equal(third.json.filed, 0);
    assert.equal(await filedBySubject('Twice mixed'), 1);
  });
  test('Rule 13: the message ids live in the database under a "must be unique" rule', () => {
    const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try {
      const sql = (d.prepare("SELECT sql FROM sqlite_master WHERE name='mailroom_messages'").get() || {}).sql || '';
      assert.match(sql, /message_id\s+TEXT\s+PRIMARY KEY/i);
      assert.throws(() => d.prepare('INSERT INTO mailroom_messages (message_id, at, ids) VALUES (?,?,?)').run('same-id@supplier.example', 'x', '[]'), /UNIQUE|constraint/i);
    } finally { d.close(); }
  });
  test('Rule 13: the Message-ID is found however the email service names it (any case, or in a headers list)', async () => {
    const a = await post(KEY, { ...mail(null, 'Header list'), headers: [{ name: 'Message-ID', value: '<hdr-list@supplier.example>' }] });
    const b = await post(KEY, { ...mail(null, 'Header list'), MESSAGEID: 'hdr-list@supplier.example' });
    const c = await post(KEY, { ...mail(null, 'Header list'), headers: { 'message-id': '<hdr-list@supplier.example>' } });
    assert.equal(a.json.filed, 1); assert.equal(b.json.filed, 0); assert.equal(c.json.filed, 0);
    assert.equal(await filedBySubject('Header list'), 1);
  });
  test('Rule 13 (owner: "Accept it, say so"; W1, 9 Dec 2026: "fingerprint it"): an email with NO Message-ID is filed, and the reply says a repeat is checked by its fingerprint instead', async () => {
    const r = await post(KEY, mail(null, 'No id here'));
    /* was repeatChecked false ("could not check"); now checked by the email's fingerprint, and the note says so */
    assert.equal(r.json.filed, 1); assert.equal(r.json.repeatChecked, true); assert.equal(r.json.checkedBy, 'fingerprint'); assert.match(r.json.note || '', /Message-ID/);
  });
});

describe('Rule 16 — sign-in guessing is limited', () => {
  let h;
  before(async () => { h = await H.startHati(); await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });
  test('wrong passwords are refused with 429 after the limit', async () => {
    const c = h.client('guesser'); let last = 0;
    for (let i = 0; i < 12; i++) last = (await c.raw('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'wrong-' + i } })).status;
    assert.equal(last, 429);
  });
});

describe('Rule 12 / E11 — the Mailroom secret key never leaves the server, and is not kept in plain', () => {
  let h, W, viewer;
  const KEY = 'audit-mailroom-secret-key-XYZ987';
  const FP = crypto.createHash('sha256').update(KEY, 'utf8').digest('hex');
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vic Viewer', email: 'vic@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    viewer = h.client('vic');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'vic@example.co.ke', password: 'temporary-pass-1' } });
  });
  after(async () => { await h.stop(); });
  test('FIXED (was GAP): a Viewer\'s start-up data no longer carries the Mailroom key', async () => {
    const r = await viewer.raw('/api/bootstrap');
    assert.equal(r.status, 200);
    assert.equal(r.text.includes(KEY), false, 'the key reached a Viewer');
    assert.equal(r.text.includes(FP), false, 'the key\'s fingerprint (the signing secret) reached a Viewer');
  });
  test('FIXED (was GAP): a non-admin member\'s start-up data no longer carries it either', async () => {
    const r = await W.unrestricted.raw('/api/bootstrap');
    assert.equal(r.text.includes(KEY), false);
    assert.equal(r.text.includes(FP), false);
  });
  test('an admin\'s start-up data does not carry the key or its fingerprint either — only that the Mailroom is on', async () => {
    const r = await W.admin.raw('/api/bootstrap');
    assert.equal(r.text.includes(KEY), false); assert.equal(r.text.includes(FP), false);
    assert.equal(r.json.settings.mailroom.on, true);
  });
  test('the admin\'s whole-workspace download does not carry the key or its fingerprint', async () => {
    const res = await fetch(h.base + '/api/export/workspace.zip', { headers: { Cookie: W.admin.cookie } });
    assert.equal(res.status, 200);
    const zip = Buffer.from(await res.arrayBuffer());
    let off = 0, seen = 0;
    while (zip.readUInt32LE(off) === 0x04034b50) {
      const csize = zip.readUInt32LE(off + 18), nlen = zip.readUInt16LE(off + 26), xlen = zip.readUInt16LE(off + 28);
      const data = zlib.inflateRawSync(zip.subarray(off + 30 + nlen + xlen, off + 30 + nlen + xlen + csize)).toString('utf8');
      assert.equal(data.includes(KEY), false); assert.equal(data.includes(FP), false);
      off += 30 + nlen + xlen + csize; seen++;
    }
    assert.ok(seen >= 3);
  });
  test('the database keeps only a scrambled fingerprint — the plain key is nowhere in the file', () => {
    const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try {
      const all = d.prepare('SELECT json FROM settings').all().map(r => r.json).join('\n');
      assert.equal(all.includes(KEY), false);
      assert.equal(JSON.parse(d.prepare("SELECT json FROM settings WHERE key='appSettings'").get().json).mailroom.keyHash, 'sha256:' + FP);
    } finally { d.close(); }
  });
  test('an admin saving another setting (the browser no longer holds the key) keeps the Mailroom on and its key working', async () => {
    const boot = await W.admin.json('/api/bootstrap');
    await W.admin.json('/api/settings', { method: 'PUT', body: { ...boot.settings, mailroom: { ...boot.settings.mailroom, folder: '' } } });
    const r = await h.client('m2').raw('/api/mailroom', { method: 'POST', headers: { 'x-hati-mailroom-key': KEY }, body: { from: 'a@b.example', subject: 'still on', attachments: [] } });
    assert.equal(r.status, 200);
  });
  test('a body cannot plant its own fingerprint (only a key typed by an admin is turned into one)', async () => {
    await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { keyHash: 'sha256:' + '00'.repeat(32), folder: '', plainKey: true } } });
    const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try { assert.equal(JSON.parse(d.prepare("SELECT json FROM settings WHERE key='appSettings'").get().json).mailroom.keyHash, 'sha256:' + FP); } finally { d.close(); }
  });
  test('a key shorter than 24 characters is refused by the server (400), the old key stands', async () => {
    const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: 'short', folder: '' } } });
    assert.equal(r.status, 400);
    const ok = await h.client('m3').raw('/api/mailroom', { method: 'POST', headers: { 'x-hati-mailroom-key': KEY }, body: { from: 'a@b.example', subject: 'x', attachments: [] } });
    assert.equal(ok.status, 200);
  });
  test('a non-admin cannot set or change the key (403)', async () => {
    const r = await W.unrestricted.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: 'x'.repeat(30) } } });
    assert.equal(r.status, 403);
  });
  test('turning it off ({ off: true }) closes the door (404)', async () => {
    await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { off: true } } });
    const r = await h.client('m4').raw('/api/mailroom', { method: 'POST', headers: { 'x-hati-mailroom-key': KEY }, body: { from: 'a@b.example', subject: 'x', attachments: [] } });
    assert.equal(r.status, 404);
  });
});

describe('Rule 12 — nobody can plant a fingerprint, and a save answers without the key', () => {
  test('a first set-up whose settings carry a fingerprint of its own does not switch the Mailroom on', async () => {
    const h = await H.startHati();
    try {
      const KEY = 'planted-key-for-the-mailroom-000000';
      const fp = 'sha256:' + crypto.createHash('sha256').update(KEY, 'utf8').digest('hex');
      await h.client('a').json('/api/setup', { method: 'POST', body: { org: 'Planted Ltd', name: 'Pat', email: 'pat@example.co.ke',
        password: 'adminpassword1', data: { uid: 1, contracts: [], settings: { mailroom: { keyHash: fp, plainKey: true } } } } });
      const r = await h.client('m').raw('/api/mailroom', { method: 'POST', headers: { 'x-hati-mailroom-key': KEY }, body: { from: 'a@b.example', subject: 'x', attachments: [] } });
      assert.equal(r.status, 404, 'a planted fingerprint opened the Mailroom');
    } finally { await h.stop(); }
  });
  test('a settings save answers with the Mailroom as stored (who saved it) and never the key or its fingerprint', async () => {
    const h = await H.startHati();
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      const KEY = 'answer-key-for-the-mailroom-0000000';
      const fp = crypto.createHash('sha256').update(KEY, 'utf8').digest('hex');
      const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: KEY, folder: '', plainKey: true } } });
      assert.equal(r.status, 200);
      assert.equal(r.text.includes(KEY), false); assert.equal(r.text.includes(fp), false);
      assert.equal(r.json.mailroom.on, true); assert.ok(r.json.mailroom.savedById);
    } finally { await h.stop(); }
  });
});

describe('Rule 12 — a key saved in plain by an older HaTi is turned into a fingerprint on start, and keeps working', () => {
  test('plain key in the database → after a restart only the fingerprint is kept, and mail with the key is still accepted', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-audit-'));
    const KEY = 'legacy-plain-mailroom-key-0123456789';
    const h1 = await H.startHati({ HATI_DATA: dir });
    await H.seedWorkspace(h1, { approvalRules: [] });
    h1.proc.kill('SIGKILL'); await new Promise(r => h1.proc.on('exit', r)); await h1.ai.stop();
    { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db'));
      const st = JSON.parse(d.prepare("SELECT json FROM settings WHERE key='appSettings'").get().json);
      st.mailroom = { key: KEY, folder: '' };
      d.prepare("UPDATE settings SET json=? WHERE key='appSettings'").run(JSON.stringify(st)); d.close(); }
    const h2 = await H.startHati({ HATI_DATA: dir });
    try {
      const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db'));
      try { assert.equal(d.prepare('SELECT json FROM settings').all().map(r => r.json).join('\n').includes(KEY), false); } finally { d.close(); }
      const r = await h2.client('m').raw('/api/mailroom', { method: 'POST', headers: { 'x-hati-mailroom-key': KEY }, body: { from: 'a@b.example', subject: 'x', attachments: [] } });
      assert.equal(r.status, 200);
    } finally { await h2.stop(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  });
});
