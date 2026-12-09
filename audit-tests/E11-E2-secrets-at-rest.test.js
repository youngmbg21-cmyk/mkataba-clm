/* SECURITY ROUND 2 — E11 "Secrets" and E2 "Encryption" (7 Dec 2026).
   E11: the AI key, the mail key, webhook signing secrets and two-step (TOTP) secrets were kept readable in the database.
   E2: uploaded file bytes (the files table, a request's attachments) were stored unencrypted.
   The fix: ONE master key from the host's secret store (HATI_SECRET_KEY), every stored secret and every stored file
   sealed with it (AES-256-GCM, authenticated, bound to the row it belongs to), opened only where it is used. Older
   plain values are sealed on start. Without the variable a key file outside the database is made (0600) and the
   server says so; it never keeps a secret in plain.
   Every check here reads the RAW database files (hati.db, its -wal) byte for byte, not through SQL, so a secret
   sitting in a free page or the write-ahead log is caught too. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

/* RFC 6238, independently of the server (as f217 does) */
const B32A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32decode = s => { let bits = 0, val = 0; const out = [];
  for (const ch of String(s).toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    val = (val << 5) | B32A.indexOf(ch); bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out); };
const b32encode = buf => { let bits = 0, val = 0, out = '';
  for (const b of buf) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += B32A[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32A[(val << (5 - bits)) & 31];
  return out; };
const totp = (secret, offset = 0) => {
  const step = Math.floor(Date.now() / 30000) + offset;
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac('sha1', b32decode(secret)).update(msg).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1e6).padStart(6, '0');
};

/* every byte the database keeps, main file and write-ahead log */
const rawDb = dir => Buffer.concat(['hati.db', 'hati.db-wal', 'hati.db-shm']
  .map(f => { try { return fs.readFileSync(path.join(dir, f)); } catch (_) { return Buffer.alloc(0); } }));
const holds = (dir, s) => rawDb(dir).includes(Buffer.from(String(s), 'utf8'));
const withDb = (dir, fn) => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); try { return fn(d); } finally { d.close(); } };
/* flip one character of a sealed value, keeping it the same shape */
const flip = s => { const i = s.length - 6; return s.slice(0, i) + (s[i] === 'A' ? 'B' : 'A') + s.slice(i + 1); };
const unzipTexts = buf => {
  const out = []; let off = 0;
  while (off + 30 <= buf.length && buf.readUInt32LE(off) === 0x04034b50) {
    const method = buf.readUInt16LE(off + 8), csize = buf.readUInt32LE(off + 18), nlen = buf.readUInt16LE(off + 26), xlen = buf.readUInt16LE(off + 28);
    const data = buf.subarray(off + 30 + nlen + xlen, off + 30 + nlen + xlen + csize);
    out.push((method === 8 ? zlib.inflateRawSync(data) : data));
    off += 30 + nlen + xlen + csize;
  }
  return out;
};
const loginTwoStep = async (h, email, password, code) => {
  const c = h.client('ts-' + Math.random());
  const r = await c.json('/api/login', { method: 'POST', body: { email, password } });
  assert.equal(r.twoStep, true, 'the password alone is half a sign-in');
  return c.raw('/api/login/totp', { method: 'POST', body: { ticket: r.ticket, code } });
};
const until = async (fn, ms = 9000) => { const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, 100)); } };

const AI_KEY = 'sk-ant-E11-ai-key-' + crypto.randomBytes(8).toString('hex');
const MAIL_KEY = 're_E11mailkey' + crypto.randomBytes(8).toString('hex');
const EMAIL = 'everything@example.co.ke', PASS = 'their-own-pass-9';
const ASK = { question: 'Which contracts supply sugar?', candidates: [{ id: 'X-1', name: 'Supply', counterparty: 'Them', text: 'The supplier supplies sugar.' }] };

describe('E11 — every stored secret is sealed with the host\'s key, and still works', () => {
  let h, W, hookSecret, hookId, tsSecret;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/ai/config', { method: 'PUT', body: { key: AI_KEY } });
    await W.admin.json('/api/mail/config', { method: 'PUT', body: { key: MAIL_KEY } });
    /* TEST-NET-1: a public-looking address nothing answers, so a delivery is attempted (signed) and fails on the wire */
    const hook = await W.admin.json('/api/webhooks', { method: 'POST', body: { url: 'https://192.0.2.1/e11-hook', events: ['intake.requested'] } });
    hookSecret = hook.secret; hookId = hook.webhook.id;
    const start = await W.unrestricted.json('/api/me/totp/start', { method: 'POST', body: {} });
    tsSecret = start.secret;
  });
  after(async () => { await h.stop(); });

  test('a two-step secret waiting to be confirmed is already sealed in the database', () => {
    assert.match(tsSecret, /^[A-Z2-7]{32}$/);
    assert.equal(holds(h.dataDir, tsSecret), false, 'the pending two-step secret sits readable in the database file');
    const row = withDb(h.dataDir, d => d.prepare('SELECT totp_pending FROM users WHERE email=?').get(EMAIL));
    assert.match(String(row.totp_pending), /^enc:v1:/, 'stored sealed');
  });

  test('confirming two-step keeps it sealed, and signing in with a code still works', async () => {
    await W.unrestricted.json('/api/me/totp/verify', { method: 'POST', body: { code: totp(tsSecret) } });
    assert.equal(holds(h.dataDir, tsSecret), false, 'the two-step secret sits readable in the database file');
    const ok = await loginTwoStep(h, EMAIL, PASS, totp(tsSecret));
    assert.equal(ok.status, 200, 'a real code from the authenticator signs in');
    const bad = await loginTwoStep(h, EMAIL, PASS, totp(tsSecret) === '000000' ? '111111' : '000000');
    assert.equal(bad.status, 401, 'a wrong code still does not');
  });

  test('the database file holds none of the plain secrets (AI key, mail key, webhook secret, two-step secret)', () => {
    for (const [what, s] of [['AI key', AI_KEY], ['mail key', MAIL_KEY], ['webhook secret', hookSecret], ['two-step secret', tsSecret]])
      assert.equal(holds(h.dataDir, s), false, `the ${what} sits readable in the database file`);
    withDb(h.dataDir, d => {
      assert.match(JSON.parse(d.prepare("SELECT json FROM settings WHERE key='aiKey'").get().json), /^enc:v1:/);
      assert.match(JSON.parse(d.prepare("SELECT json FROM settings WHERE key='mailKey'").get().json), /^enc:v1:/);
      assert.match(d.prepare('SELECT secret FROM webhooks WHERE id=?').get(hookId).secret, /^enc:v1:/);
      assert.match(d.prepare('SELECT totp_secret FROM users WHERE email=?').get(EMAIL).totp_secret, /^enc:v1:/);
    });
  });

  test('the AI and mail settings still read back as set, from settings, with the right last four characters', async () => {
    const ai = await W.admin.json('/api/ai/config');
    assert.equal(ai.configured, true); assert.equal(ai.source, 'settings');
    const ob = await W.admin.json('/api/outbox');
    assert.equal(ob.mail.configured, true); assert.equal(ob.mail.source, 'settings');
    assert.equal(ob.mail.hint, '…' + MAIL_KEY.slice(-4), 'the mail key opened is the key saved');
  });

  test('the AI key that reaches the provider is the key the admin saved (opened only when used)', async () => {
    /* the harness's own environment key is test-key-not-real; a stored key wins over it, so the call carries ours */
    const before = h.ai.calls.length;
    await W.admin.raw('/api/ai/search', { method: 'POST', body: ASK });
    const calls = h.ai.calls.slice(before);
    assert.ok(calls.length >= 1, 'an AI route reached the provider');
    assert.ok(calls.every(c => c.headers && c.headers['x-api-key'] === AI_KEY), 'the provider was sent the saved key');
  });

  test('a webhook is still signed: the delivery passes the secret and goes out (then fails on the wire, nothing answers)', async () => {
    await W.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'E11 hook', need: 'A request so the hook fires.' } });
    const row = await until(async () => { const l = await W.admin.json('/api/webhooks'); const w = l.webhooks.find(x => x.id === hookId);
      return w && w.lastAt ? w : null; });
    assert.ok(row, 'the webhook fired');
    assert.doesNotMatch(row.lastStatus, /signing secret/, 'the sealed secret opened and signed the delivery');
    assert.doesNotMatch(row.lastStatus, /address refused/);
  });

  test('no browser is handed a secret, nor its sealed form', async () => {
    const routes = ['/api/bootstrap', '/api/ai/config', '/api/outbox', '/api/webhooks', '/api/me/totp', '/api/brain', '/api/me/copy',
      '/api/export/workspace.zip', '/api/trail/export', '/api/access-check'];
    for (const who of ['admin', 'unrestricted', 'novalues']) {
      for (const p of routes) {
        const res = await fetch(h.base + p, { headers: { Cookie: W[who].cookie } });
        const buf = Buffer.from(await res.arrayBuffer());
        const parts = buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50 ? unzipTexts(buf) : [buf];
        const text = parts.map(b => b.toString('utf8')).join('\n');
        for (const s of [AI_KEY, MAIL_KEY, hookSecret, tsSecret]) assert.equal(text.includes(s), false, `${who} ${p} carries a secret`);
        assert.equal(text.includes('enc:v1:'), false, `${who} ${p} carries a sealed secret`);
      }
    }
  });

  test('ATTACK (tampered): a changed sealed AI key is refused, never used — the server falls back to its own environment key', async () => {
    withDb(h.dataDir, d => { const v = JSON.parse(d.prepare("SELECT json FROM settings WHERE key='aiKey'").get().json);
      d.prepare("UPDATE settings SET json=? WHERE key='aiKey'").run(JSON.stringify(flip(v))); });
    const ai = await W.admin.json('/api/ai/config');
    assert.equal(ai.source, 'env', 'the tampered stored key is treated as no key');
    const before = h.ai.calls.length;
    await W.admin.raw('/api/ai/search', { method: 'POST', body: ASK });
    const calls = h.ai.calls.slice(before);
    assert.ok(calls.length >= 1, 'the environment key answered');
    assert.ok(calls.every(c => c.headers['x-api-key'] !== AI_KEY && !String(c.headers['x-api-key']).startsWith('enc:')),
      'neither the old key nor the tampered text reached the provider');
    assert.match(h.log(), /\[secrets\].*settings:aiKey/, 'the refusal is said in the server log');
  });

  test('ATTACK (tampered): a changed sealed mail key reads as no key set from settings', async () => {
    withDb(h.dataDir, d => { const v = JSON.parse(d.prepare("SELECT json FROM settings WHERE key='mailKey'").get().json);
      d.prepare("UPDATE settings SET json=? WHERE key='mailKey'").run(JSON.stringify(flip(v))); });
    const ob = await W.admin.json('/api/outbox');
    assert.equal(ob.mail.configured, false); assert.notEqual(ob.mail.source, 'settings');
  });

  test('ATTACK (planted in plain): a key written straight into the database unsealed is not used', async () => {
    withDb(h.dataDir, d => d.prepare("UPDATE settings SET json=? WHERE key='aiKey'").run(JSON.stringify('sk-ant-planted-plain-0000')));
    const ai = await W.admin.json('/api/ai/config');
    assert.equal(ai.source, 'env', 'a plain value planted after start is refused, not believed');
  });

  test('ATTACK (swapped rows): one person\'s sealed two-step secret moved onto another account does not open there', async () => {
    /* the admin enrols too, then the admin's sealed secret is copied over the colleague's: it is bound to its own row */
    const s2 = (await W.admin.json('/api/me/totp/start', { method: 'POST', body: {} })).secret;
    await W.admin.json('/api/me/totp/verify', { method: 'POST', body: { code: totp(s2) } });
    withDb(h.dataDir, d => { const a = d.prepare("SELECT totp_secret FROM users WHERE email='admin@example.co.ke'").get().totp_secret;
      d.prepare('UPDATE users SET totp_secret=? WHERE email=?').run(a, EMAIL); });
    const r = await loginTwoStep(h, EMAIL, PASS, totp(s2));
    assert.equal(r.status, 401, 'the admin\'s code opened the colleague\'s account through a moved secret');
  });

  test('ATTACK (tampered): a changed sealed two-step secret refuses every code — it never lets anyone in', async () => {
    const r0 = await loginTwoStep(h, 'admin@example.co.ke', 'adminpassword1', '123456');
    assert.equal(r0.status, 401);
    withDb(h.dataDir, d => { const v = d.prepare("SELECT totp_secret FROM users WHERE email='admin@example.co.ke'").get().totp_secret;
      d.prepare("UPDATE users SET totp_secret=? WHERE email='admin@example.co.ke'").run(flip(v)); });
    for (const code of ['000000', '123456']) {
      const r = await loginTwoStep(h, 'admin@example.co.ke', 'adminpassword1', code);
      assert.equal(r.status, 401);
    }
  });

  test('ATTACK (tampered): a changed sealed webhook secret signs nothing, and says why', async () => {
    withDb(h.dataDir, d => { const v = d.prepare('SELECT secret FROM webhooks WHERE id=?').get(hookId).secret;
      d.prepare('UPDATE webhooks SET secret=?, last_at=NULL WHERE id=?').run(flip(v), hookId); });
    await W.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'E11 hook 2', need: 'Fire again.' } });
    const row = await until(async () => { const l = await W.admin.json('/api/webhooks'); const w = l.webhooks.find(x => x.id === hookId);
      return w && w.lastAt ? w : null; });
    assert.ok(row, 'the webhook was tried');
    assert.match(row.lastStatus, /signing secret could not be opened/);
  });
});

describe('E2 — stored files are sealed at rest and still open', () => {
  let h, W;
  const MARK = 'E2-FILE-MARKER-' + crypto.randomBytes(6).toString('hex') + ' the plain words of an uploaded contract.';
  const dataUrl = 'data:text/plain;base64,' + Buffer.from(MARK).toString('base64');
  const IK_MARK = 'E2-INTAKE-' + crypto.randomBytes(6).toString('hex') + ' a brief the asker attached.';
  let fileId, ikId, ikFid;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    fileId = (await W.admin.json('/api/files', { method: 'POST', body: { name: 'e2.txt', mime: 'text/plain', dataUrl } })).id;
    const ik = await W.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'E2 request', need: 'With a file.',
      files: [{ name: 'brief.txt', mime: 'text/plain', dataUrl: 'data:text/plain;base64,' + Buffer.from(IK_MARK).toString('base64') }] } });
    ikId = ik.request ? ik.request.id : ik.id;
    const one = await W.unrestricted.json('/api/intake');
    const rq = (one.requests || one.items || one).find(x => x.id === ikId);
    ikFid = rq.files[0].id;
  });
  after(async () => { await h.stop(); });

  test('the database file holds neither the uploaded bytes nor their base64', () => {
    assert.ok(fileId, 'the upload answered with an id');
    for (const s of [MARK, dataUrl, Buffer.from(MARK).toString('base64'), IK_MARK, Buffer.from(IK_MARK).toString('base64')])
      assert.equal(holds(h.dataDir, s), false, 'a stored file sits readable in the database file');
  });

  test('the file opens again, byte for byte, for the person allowed to read it', async () => {
    const f = await W.admin.json('/api/files/' + fileId);
    assert.equal(f.dataUrl, dataUrl);
    const res = await fetch(h.base + `/api/intake/${ikId}/files/${ikFid}`, { headers: { Cookie: W.unrestricted.cookie } });
    assert.equal(res.status, 200);
    assert.equal(Buffer.from(await res.arrayBuffer()).toString('utf8'), IK_MARK);
  });

  test('the admin\'s whole-workspace download carries the file opened (a backup is still a backup)', async () => {
    const res = await fetch(h.base + '/api/export/workspace.zip', { headers: { Cookie: W.admin.cookie } });
    const parts = unzipTexts(Buffer.from(await res.arrayBuffer())).map(b => b.toString('utf8'));
    assert.ok(parts.includes(MARK), 'the uploaded file is in the download, readable');
  });

  test('ATTACK (tampered): a changed stored file is refused, not served', async () => {
    withDb(h.dataDir, d => { const r = d.prepare('SELECT data FROM files WHERE id=?').get(fileId);
      const b = Buffer.from(r.data); b[b.length - 3] ^= 0x01; d.prepare('UPDATE files SET data=? WHERE id=?').run(b, fileId); });
    const r = await W.admin.raw('/api/files/' + fileId);
    assert.notEqual(r.status, 200, 'a tampered file was served');
    assert.equal(r.text.includes('E2-FILE-MARKER'), false);
    withDb(h.dataDir, d => { const r2 = d.prepare('SELECT data FROM intake_files WHERE id=?').get(ikFid);
      const b = Buffer.from(r2.data); b[b.length - 2] ^= 0x01; d.prepare('UPDATE intake_files SET data=? WHERE id=?').run(b, ikFid); });
    const res = await fetch(h.base + `/api/intake/${ikId}/files/${ikFid}`, { headers: { Cookie: W.unrestricted.cookie } });
    assert.notEqual(res.status, 200, 'a tampered attachment was served');
  });

  test('ATTACK (planted in plain): a file row written straight into the database unsealed is not served as if it were sealed', async () => {
    withDb(h.dataDir, d => d.prepare('INSERT INTO files (id,name,mime,data,created_at) VALUES (?,?,?,?,?)')
      .run('f_planted', 'x.txt', 'text/plain', 'data:text/plain;base64,' + Buffer.from('planted').toString('base64'), new Date().toISOString()));
    const r = await W.admin.raw('/api/files/f_planted');
    assert.notEqual(r.status, 200);
  });
});

describe('E11/E2 — what an older HaTi kept in plain is sealed on start, and keeps working', () => {
  test('plain AI key, mail key, webhook secret, two-step secret and files → after a restart none is readable, all work', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-e11-'));
    const KEY = crypto.randomBytes(32).toString('hex');
    const h1 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: KEY });
    const W1 = await H.seedWorkspace(h1, { approvalRules: [] });
    const ikId = (await W1.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'old', need: 'old request' } })).request;
    void ikId;
    h1.proc.kill('SIGKILL'); await new Promise(r => h1.proc.on('exit', r)); await h1.ai.stop();
    const LEG = { ai: 'sk-ant-legacy-' + crypto.randomBytes(6).toString('hex'), mail: 're_legacy' + crypto.randomBytes(6).toString('hex'),
      hook: 'legacyhook' + crypto.randomBytes(12).toString('hex'), ts: b32encode(crypto.randomBytes(20)),
      file: 'LEGACY-FILE-' + crypto.randomBytes(6).toString('hex'), ik: 'LEGACY-IK-' + crypto.randomBytes(6).toString('hex') };
    const reqId = withDb(dir, d => {
      d.prepare("INSERT INTO settings (key,json) VALUES ('aiKey',?) ON CONFLICT(key) DO UPDATE SET json=excluded.json").run(JSON.stringify(LEG.ai));
      d.prepare("INSERT INTO settings (key,json) VALUES ('mailKey',?) ON CONFLICT(key) DO UPDATE SET json=excluded.json").run(JSON.stringify(LEG.mail));
      d.prepare(`INSERT INTO webhooks (id,url,secret,events,active,created_by,created_at) VALUES ('wh_legacy','https://192.0.2.1/h',?,'["intake.requested"]',1,'t',?)`)
        .run(LEG.hook, new Date().toISOString());
      d.prepare('UPDATE users SET totp_secret=? WHERE email=?').run(LEG.ts, EMAIL);
      d.prepare('INSERT INTO files (id,name,mime,data,created_at) VALUES (?,?,?,?,?)')
        .run('f_legacy', 'l.txt', 'text/plain', 'data:text/plain;base64,' + Buffer.from(LEG.file).toString('base64'), new Date().toISOString());
      const r = d.prepare('SELECT id FROM intake_requests LIMIT 1').get();
      d.prepare('INSERT INTO intake_files (id,request_id,name,mime,size,data,created_at) VALUES (?,?,?,?,?,?,?)')
        .run('IKF-legacy', r.id, 'b.txt', 'text/plain', LEG.ik.length, Buffer.from(LEG.ik), new Date().toISOString());
      return r.id;
    });
    assert.ok(holds(dir, LEG.ai), 'the stage really holds a plain key before the restart');
    const h2 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: KEY });
    try {
      for (const [what, s] of Object.entries(LEG))
        assert.equal(holds(dir, s), false, `the legacy ${what} is still readable in the database file after the start-up pass`);
      assert.equal(holds(dir, Buffer.from(LEG.file).toString('base64')), false);
      const admin = h2.client('admin');
      await admin.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
      assert.equal((await admin.json('/api/ai/config')).source, 'settings');
      const ob = await admin.json('/api/outbox');
      assert.equal(ob.mail.source, 'settings'); assert.equal(ob.mail.hint, '…' + LEG.mail.slice(-4));
      assert.equal((await loginTwoStep(h2, EMAIL, PASS, totp(LEG.ts))).status, 200, 'two-step still signs in after the move');
      assert.equal((await admin.json('/api/files/f_legacy')).dataUrl, 'data:text/plain;base64,' + Buffer.from(LEG.file).toString('base64'));
      const res = await fetch(h2.base + `/api/intake/${reqId}/files/IKF-legacy`, { headers: { Cookie: admin.cookie } });
      assert.equal(Buffer.from(await res.arrayBuffer()).toString('utf8'), LEG.ik);
    } finally { await h2.stop(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  });

  test('changing the key: with the old one named as HATI_SECRET_KEY_PREVIOUS, everything is moved to the new key on start', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-e11-'));
    const OLD = crypto.randomBytes(32).toString('hex'), NEW = crypto.randomBytes(32).toString('hex');
    const h1 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: OLD });
    const W1 = await H.seedWorkspace(h1, { approvalRules: [] });
    await W1.admin.json('/api/ai/config', { method: 'PUT', body: { key: AI_KEY } });
    h1.proc.kill('SIGKILL'); await new Promise(r => h1.proc.on('exit', r)); await h1.ai.stop();
    const sealedOld = withDb(dir, d => JSON.parse(d.prepare("SELECT json FROM settings WHERE key='aiKey'").get().json));
    /* the new key alone cannot open what the old one sealed — refused, not guessed */
    const h2 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: NEW });
    try {
      const a = h2.client('admin'); await a.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
      assert.equal((await a.json('/api/ai/config')).source, 'env');
    } finally { h2.proc.kill('SIGKILL'); await new Promise(r => h2.proc.on('exit', r)); await h2.ai.stop(); }
    const h3 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: NEW, HATI_SECRET_KEY_PREVIOUS: OLD });
    try {
      const a = h3.client('admin'); await a.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
      assert.equal((await a.json('/api/ai/config')).source, 'settings');
      const sealedNew = withDb(dir, d => JSON.parse(d.prepare("SELECT json FROM settings WHERE key='aiKey'").get().json));
      assert.notEqual(sealedNew, sealedOld, 'resealed under the new key');
      assert.equal(holds(dir, AI_KEY), false);
    } finally { await h3.stop(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  });
});

describe('E11 — when HATI_SECRET_KEY is missing or too short', () => {
  /* updated by S2 (secrets audit, 9 Dec 2026): the key file was made INSIDE the data folder (<HATI_DATA>/hati-secret.key);
     in local mode it is now made in a folder of its own beside it (<HATI_DATA>-key/), apart from the database and backups */
  test('missing (local mode): a key file is made OUTSIDE the database and its folder (0600), the server says so, and secrets are still sealed', async () => {
    const h = await H.startHati({ HATI_SECRET_KEY: '' });
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      const file = path.join(h.dataDir + '-key', 'hati-secret.key');
      assert.ok(fs.existsSync(file), 'the key file was made');
      assert.equal(fs.existsSync(path.join(h.dataDir, 'hati-secret.key')), false, 'and not in the data folder');
      assert.equal(fs.statSync(file).mode & 0o777, 0o600, 'readable by the server\'s own user only');
      assert.match(h.log(), /HATI_SECRET_KEY is not set/, 'the server says the key is not in the host\'s secret store');
      await W.admin.json('/api/ai/config', { method: 'PUT', body: { key: AI_KEY } });
      assert.equal(holds(h.dataDir, AI_KEY), false);
      assert.equal(holds(h.dataDir, fs.readFileSync(file, 'utf8').trim()), false, 'the key itself is not in the database');
      assert.equal((await W.admin.json('/api/ai/config')).source, 'settings');
    } finally { await h.stop(); }
  });

  test('missing, then set: the key file\'s secrets are moved to the host\'s key on the next start', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-e11-'));
    const h1 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: '' });
    const W1 = await H.seedWorkspace(h1, { approvalRules: [] });
    await W1.admin.json('/api/ai/config', { method: 'PUT', body: { key: AI_KEY } });
    h1.proc.kill('SIGKILL'); await new Promise(r => h1.proc.on('exit', r)); await h1.ai.stop();
    const before = withDb(dir, d => JSON.parse(d.prepare("SELECT json FROM settings WHERE key='aiKey'").get().json));
    const h2 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: crypto.randomBytes(32).toString('hex') });
    try {
      const a = h2.client('admin'); await a.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
      assert.equal((await a.json('/api/ai/config')).source, 'settings');
      assert.notEqual(withDb(dir, d => JSON.parse(d.prepare("SELECT json FROM settings WHERE key='aiKey'").get().json)), before);
    } finally { await h2.stop(); for (const d of [dir, dir + '-key']) { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} } }
  });

  test('too short: the server refuses to start and says why (an odd value, never silently weak)', async () => {
    /* a server that starts anyway is stopped here, so the failure reports instead of hanging the run */
    const got = await H.startHati({ HATI_SECRET_KEY: 'short-key' }).then(async h => { await h.stop(); return null; }, e => e);
    assert.ok(got, 'the server started with a 9-character key');
    assert.match(String(got.message), /HATI_SECRET_KEY must be at least 32 characters/);
  });
});
