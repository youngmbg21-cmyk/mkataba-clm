/* SECRETS AUDIT — E11 "Secrets" and E2 "Encryption", the parallel run of 8 Dec 2026 (branch claude/hati-secrets-audit-74s38a).
   A read-only audit: nothing in the app was changed. Each test proves one thing by RUNNING it against a real server.
   House style (audit-tests/rule16-loops.test.js): "HOLDS" proves a protection works today; "GAP" asserts a weakness that
   still exists, so it PASSES while the weakness is there and must be FLIPPED to "FIXED (was GAP …)" by the fix, never
   deleted; "OWNER RULING" pins a behaviour that only the owner can call right or wrong.
   What this file does NOT repeat (already proved elsewhere): the sealing of the AI key, the mail key, webhook and two-step
   secrets and stored files, and the key change with HATI_SECRET_KEY_PREVIOUS (audit-tests/E11-E2-secrets-at-rest.test.js);
   share-link tokens stored hashed (audit-tests/e8-link-tokens-hashed.test.js); the Mailroom fingerprint being the signing
   secret (audit-tests/independent-check-r12-r13.test.js — also covered by the webhooks and Mailroom audit).
   NO TEST PRINTS A SECRET: a failing assertion names the place and the kind of secret, never its value. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const SERVER_SRC = fs.readFileSync(path.join(ROOT, 'server', 'server.js'), 'utf8');

/* every byte the database keeps: main file and write-ahead log, read raw (a secret in a free page counts) */
const rawDb = dir => Buffer.concat(['hati.db', 'hati.db-wal', 'hati.db-shm']
  .map(f => { try { return fs.readFileSync(path.join(dir, f)); } catch (_) { return Buffer.alloc(0); } }));
const fileHolds = (buf, s) => buf.includes(Buffer.from(String(s), 'utf8'));
const withDb = (dir, fn) => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); try { d.exec('PRAGMA busy_timeout = 5000'); return fn(d); } finally { d.close(); } };
const unzipTexts = buf => {
  const out = []; let off = 0;
  while (off + 30 <= buf.length && buf.readUInt32LE(off) === 0x04034b50) {
    const method = buf.readUInt16LE(off + 8), csize = buf.readUInt32LE(off + 18), nlen = buf.readUInt16LE(off + 26), xlen = buf.readUInt16LE(off + 28);
    const data = buf.subarray(off + 30 + nlen + xlen, off + 30 + nlen + xlen + csize);
    out.push(method === 8 ? zlib.inflateRawSync(data) : data);
    off += 30 + nlen + xlen + csize;
  }
  return out;
};
/* the RFC 6238 code, worked out here independently of the server */
const B32A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32decode = s => { let bits = 0, val = 0; const out = [];
  for (const ch of String(s).toUpperCase().replace(/[^A-Z2-7]/g, '')) { val = (val << 5) | B32A.indexOf(ch); bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out); };
const totp = secret => { const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = crypto.createHmac('sha1', b32decode(secret)).update(msg).digest(); const o = h[h.length - 1] & 0xf;
  return String((((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, '0'); };
const cookieValue = c => String(c.cookie || '').split('=').slice(1).join('=');
const tokenKey = t => 'sha256:' + crypto.createHash('sha256').update(String(t)).digest('hex');
const RESET_RE = /#reset=(r_[0-9a-f]+)\.([0-9a-f]{32})/;
const until = async (fn, ms = 9000) => { const end = Date.now() + ms;
  for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await new Promise(r => setTimeout(r, 100)); } };

/* a member who can act (password changed off the temporary one) */
async function addMember(h, admin, { name, email, role, password = 'their-own-pass-9' }) {
  const made = await admin.json('/api/users', { method: 'POST', body: { name, email, role, password: 'temporary-pass-1' } });
  const c = h.client(email);
  await c.json('/api/login', { method: 'POST', body: { email, password: 'temporary-pass-1' } });
  await c.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password } });
  return { client: c, user: made.user };
}

const AI_KEY = 'sk-ant-AUDIT-ai-' + crypto.randomBytes(10).toString('hex');
const MAIL_KEY = 're_AUDITmail' + crypto.randomBytes(10).toString('hex');
const MAILROOM_KEY = 'audit-mailroom-key-' + crypto.randomBytes(10).toString('hex');
const MAILROOM_FP_HEX = crypto.createHash('sha256').update(MAILROOM_KEY, 'utf8').digest('hex');

/* ---------- 1. what each seat's browser is handed, and what the server keeps ---------- */
describe('E11 secrets audit — what reaches a browser, what the database and the log keep', () => {
  let h, W, viewer, admin2, hookSecret, tsSecret, mail;
  before(async () => {
    mail = await H.startMailStub();
    /* the mail key is the STORED one (typed on the screen), pointed at the stand-in so nothing leaves this machine */
    h = await H.startHati({ RESEND_API_KEY: '', RESEND_BASE_URL: mail.base, EMAIL_FROM: 'HaTi <hello@hati.test>' });
    W = await H.seedWorkspace(h, { approvalRules: [] });
    viewer = await addMember(h, W.admin, { name: 'Vera Viewer', email: 'viewer@example.co.ke', role: 'viewer' });
    admin2 = await addMember(h, W.admin, { name: 'Second Admin', email: 'admin2@example.co.ke', role: 'admin' });
    await W.admin.json('/api/ai/config', { method: 'PUT', body: { key: AI_KEY } });
    await W.admin.json('/api/mail/config', { method: 'PUT', body: { key: MAIL_KEY } });
    const mr = await W.admin.raw('/api/settings', { method: 'PUT', body: { mailroom: { key: MAILROOM_KEY, folder: '' } } });
    assert.ok(mr.status < 300, 'the Mailroom key could be set');
    /* TEST-NET-1: nothing answers there, so no delivery ever lands anywhere */
    const hook = await W.admin.json('/api/webhooks', { method: 'POST', body: { url: 'https://192.0.2.1/audit-hook', events: ['intake.requested'] } });
    hookSecret = hook.secret;
    tsSecret = (await W.unrestricted.json('/api/me/totp/start', { method: 'POST', body: {} })).secret;
    assert.ok(hookSecret && tsSecret, 'a webhook secret and a two-step secret exist to look for');
  });
  after(async () => { await h.stop(); await mail.stop(); });

  test('HOLDS: every GET /api route (those with an :id asked with a real one), asked as Viewer, Editor and Admin, hands no key, secret, fingerprint, sealed value or other person\'s session to the browser', async () => {
    /* the list is read off the server's own source, so a route added later is swept too */
    /* routes with ONE :id are asked with a real contract id and a real person id (another person's, for the seat) */
    const all = [...new Set([...SERVER_SRC.matchAll(/app\.get\(\s*'(\/api\/[^'*]*)'/g)].map(m => m[1]))]
      .filter(p => !/\/live\b|\/stream\b|\/events\b/.test(p));
    const ids = ['MK-A2', W.users.unrestricted.id, admin2.user.id];
    const routes = all.flatMap(p => { const n = (p.match(/:/g) || []).length; return n === 0 ? [p] : n === 1 && /\/:id(\/|$)/.test(p) ? ids.map(i => p.replace(':id', i)) : []; });
    assert.ok(routes.length > 50, 'the route list was read (' + routes.length + ')');
    const seats = { viewer: viewer.client, editor: W.unrestricted, admin: W.admin };
    const cookies = { viewer: cookieValue(viewer.client), editor: cookieValue(W.unrestricted), admin: cookieValue(W.admin), admin2: cookieValue(admin2.client) };
    const always = { 'AI key': AI_KEY, 'mail key': MAIL_KEY, 'webhook secret': hookSecret, 'two-step secret': tsSecret,
      'Mailroom key': MAILROOM_KEY, 'Mailroom fingerprint': MAILROOM_FP_HEX, 'test server master key': 'enc:v1:' };
    const bad = [], lost = []; let asked = 0;
    for (const [seat, c] of Object.entries(seats)) {
      for (const p of routes) {
        let res; try { res = await fetch(h.base + p, { headers: { Cookie: c.cookie }, signal: AbortSignal.timeout(8000) }); } catch (_) { lost.push(seat + ' ' + p); continue; }
        asked++;
        const buf = Buffer.from(await res.arrayBuffer());
        const text = (buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50 ? unzipTexts(buf) : [buf]).map(b => b.toString('utf8')).join('\n');
        for (const [kind, s] of Object.entries(always)) if (text.includes(s)) bad.push(`${seat} ${p}: ${kind}`);
        for (const [whose, ck] of Object.entries(cookies)) {
          if (ck && text.includes(ck)) bad.push(`${seat} ${p}: ${whose}'s session cookie`);
          if (ck && text.includes(tokenKey(ck).slice(7))) bad.push(`${seat} ${p}: ${whose}'s stored session key`);
        }
        /* the last four characters are an admin's (Rule 2 fix P4); every other seat is told only that a key is set */
        if (seat !== 'admin' && (text.includes('••••' + AI_KEY.slice(-4)) || text.includes('…' + MAIL_KEY.slice(-4))))
          bad.push(`${seat} ${p}: last four characters of a key`);
      }
    }
    assert.ok(asked > 300, 'the sweep really asked (' + asked + ' answers read)');
    assert.ok(lost.length <= 3, 'answers that never came (a sweep that skips is no sweep): ' + lost.join(', '));
    assert.deepEqual(bad, [], 'a secret reached a browser');
  });

  test('HOLDS: the database file keeps no session cookie, only its SHA-256 key — a copy of the file signs nobody in', () => {
    const buf = rawDb(h.dataDir);
    for (const c of [W.admin, W.unrestricted, viewer.client, admin2.client]) {
      const ck = cookieValue(c);
      assert.ok(ck.length >= 32, 'a session cookie to look for');
      assert.equal(fileHolds(buf, ck), false, 'a plain session cookie is in the database file');
      assert.equal(withDb(h.dataDir, d => !!d.prepare('SELECT 1 FROM sessions WHERE token=?').get(tokenKey(ck))), true, 'its hash is the stored key');
    }
  });

  test('FIXED (was GAP High, S1): a password-reset email\'s live link is no longer kept in the database (the outbox keeps "…"); the reset table keeps only its hash', async () => {
    await h.client('anon').json('/api/password/reset-request', { method: 'POST', body: { email: 'everything@example.co.ke' } });
    const m = await until(() => mail.sent.map(s => RESET_RE.exec(s.text)).filter(Boolean).pop());
    assert.ok(m, 'the reset email went out');
    const [, id, token] = m;
    /* the reset table does it right: only a hash */
    const row = withDb(h.dataDir, d => d.prepare('SELECT token_hash FROM resets WHERE id=?').get(id));
    assert.notEqual(row.token_hash, token);
    /* the outbox row of the SENT email keeps "…" where the secret was (outboxKeep), so the file holds no part of it */
    const buf = rawDb(h.dataDir);
    assert.equal(fileHolds(buf, token), false, 'the reset link\'s secret is in the database file');
    const ob = withDb(h.dataDir, d => d.prepare("SELECT body, dev_hint, reveal_sealed FROM outbox WHERE to_addr='everything@example.co.ke' AND body LIKE ? ORDER BY created_at DESC").get('%#reset=' + id + '.%'));
    assert.ok(ob && ob.body.includes('#reset=' + id + '.…'), 'the outbox row says a link went, written "…"');
    assert.equal(ob.reveal_sealed, null, 'a mail that WENT keeps no sealed copy either');
  });

  test('FIXED (was GAP High, S1): a second admin no longer reads another admin\'s live reset link on the outbox page, so cannot set that admin\'s password with it', async () => {
    mail.reset();
    await h.client('anon').json('/api/password/reset-request', { method: 'POST', body: { email: 'admin@example.co.ke' } });
    const m = await until(() => mail.sent.map(s => RESET_RE.exec(s.text)).filter(Boolean).pop());
    assert.ok(m, 'the reset email went to the first admin');
    const ob = await admin2.client.json('/api/outbox');
    const item = (ob.items || []).find(i => i.to_addr === 'admin@example.co.ke' && /#reset=/.test(i.body || ''));
    assert.ok(item, 'the outbox still says the reset email went');
    assert.equal(JSON.stringify(ob).includes(m[2]), false, 'the outbox page carries the first admin\'s reset secret');
    assert.equal(item.revealable, false, 'a mail that went has no link to show');
    assert.equal((await admin2.client.raw('/api/outbox/' + item.id + '/reveal', { method: 'POST', body: {} })).status, 410, 'Show link opens nothing for a sent mail');
    /* a guess from what the page shows ("…") sets nothing */
    const r = await h.client('anon').raw('/api/password/reset', { method: 'POST', body: { token: m[1] + '.…', password: 'Taken-over-by-admin2-77' } });
    assert.equal(r.status, 400);
    assert.equal((await h.client('x').raw('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } })).status, 200, 'the first admin\'s own password still works');
  });

  test('FIXED (was GAP Medium, S1): a new member\'s invite link (good for 7 days) is no longer kept in the outbox of the database', async () => {
    mail.reset();
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Ina Invited', email: 'invited@example.co.ke', role: 'legal' } });
    const m = await until(() => mail.sent.map(s => RESET_RE.exec(s.text)).filter(Boolean).pop());
    assert.ok(m, 'the welcome with its link went out');
    const [, id, token] = m;
    const row = withDb(h.dataDir, d => d.prepare('SELECT expires, used FROM resets WHERE id=?').get(id));
    assert.equal(row.used, 0);
    assert.ok(row.expires - Date.now() > 6 * 864e5, 'the link lives about a week');
    assert.equal(fileHolds(rawDb(h.dataDir), token), false, 'the invite link\'s secret is in the database file');
  });

  test('FIXED (was GAP High, S1): the backup copy of the database no longer carries the live reset link (the Mailroom fingerprint part stays a GAP: see the next test)', async () => {
    mail.reset();
    await h.client('anon').json('/api/password/reset-request', { method: 'POST', body: { email: 'novalues@example.co.ke' } });
    const m = await until(() => mail.sent.map(s => RESET_RE.exec(s.text)).filter(Boolean).pop());
    const b = await W.admin.json('/api/backups', { method: 'POST', body: {} });
    assert.ok(b.backup && b.backup.file && !b.backup.error, 'a backup was taken');
    const file = fs.readFileSync(path.join(h.dataDir, 'backups', b.backup.file));
    /* what the backup must not hold, and does not */
    for (const s of [AI_KEY, MAIL_KEY, hookSecret, tsSecret, MAILROOM_KEY]) assert.equal(fileHolds(file, s), false, 'a sealed secret is in plain in the backup');
    assert.equal(fileHolds(file, m[2]), false, 'the live reset link\'s secret is in the backup');
  });

  /* split out of the test above when S1 closed its reset-link half (never deleted): the owner's ruling is that the Mailroom
     fix covers the Mailroom key, so this half stays a GAP here */
  test('GAP (Medium, also covered by the Mailroom audit — the owner: "the Mailroom fix covers it"): the backup copy carries the Mailroom fingerprint, which is its signing secret', async () => {
    const b = await W.admin.json('/api/backups', { method: 'POST', body: {} });
    const file = fs.readFileSync(path.join(h.dataDir, 'backups', b.backup.file));
    assert.equal(fileHolds(file, MAILROOM_FP_HEX), true, 'the Mailroom fingerprint is no longer in the backup — flip to FIXED');
  });

  test('HOLDS: a whole working session — keys saved, two-step started, a webhook made, links and resets sent — writes no secret, cookie or link token to the server\'s log', async () => {
    const tok = (await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', purpose: 'view', org: 'Highland', contract: (await W.admin.json('/api/contracts/MK-A2')) },
      recipient: { name: 'Reader', email: 'reader@example.co.ke' }, channel: 'link', purpose: 'view' } })).token;
    assert.equal((await h.client('anon').raw('/api/shares/' + tok)).status, 200);
    const resets = mail.sent.map(s => RESET_RE.exec(s.text)).filter(Boolean).map(m => m[2]);
    const log = h.log();
    const look = { 'AI key': AI_KEY, 'mail key': MAIL_KEY, 'webhook secret': hookSecret, 'two-step secret': tsSecret, 'Mailroom key': MAILROOM_KEY,
      'Mailroom fingerprint': MAILROOM_FP_HEX, 'share token': tok, 'admin cookie': cookieValue(W.admin), 'viewer cookie': cookieValue(viewer.client) };
    resets.forEach((t, i) => { look['reset token ' + (i + 1)] = t; });
    const found = Object.entries(look).filter(([, s]) => s && log.includes(s)).map(([k]) => k);
    assert.deepEqual(found, [], 'the server log carries a secret');
  });

  test('FIXED (was GAP (Low): a link page that failed wrote the link\'s plain token into the server log — srvFailReply logged the raw path; the error handler\'s logPathOf masked it)', async () => {
    const tok = (await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', purpose: 'view', org: 'Highland', contract: (await W.admin.json('/api/contracts/MK-A2')) },
      recipient: { name: 'Reader', email: 'reader2@example.co.ke' }, channel: 'link', purpose: 'view' } })).token;
    /* the stored copy is broken on purpose, so the page's own read of it fails (a 500 with a reference) */
    withDb(h.dataDir, d => d.prepare("UPDATE shares SET payload='{broken' WHERE token=?").run(tokenKey(tok)));
    const r = await h.client('anon').raw('/api/shares/' + tok);
    assert.equal(r.status, 500);
    assert.equal(r.text.includes(tok), false, 'the reply itself carries no token');
    assert.equal(h.log().includes(tok), false, 'the server log carries the link\'s plain token');
    assert.match(h.log(), /GET \/api\/shares\/:token failed — reference ERR-/, 'the failure is still logged, the token masked');
  });

  test('FIXED (was GAP (Low): two-step recovery codes were 40-bit codes kept as a plain fast SHA-256 with no salt — a copy of the database could find them by brute force)', async () => {
    const code = totp(tsSecret);
    const v = await W.unrestricted.json('/api/me/totp/verify', { method: 'POST', body: { code } });
    assert.equal(v.recovery.length, 10);
    assert.ok(v.recovery.every(c => /^[A-Z2-7]{4}(-[A-Z2-7]{4}){3}$/.test(c)), 'each code is 16 base-32 characters = 80 bits');
    const stored = withDb(h.dataDir, d => JSON.parse(d.prepare("SELECT totp_recovery FROM users WHERE email='everything@example.co.ke'").get().totp_recovery));
    const fast = c => crypto.createHash('sha256').update(c).digest('hex');
    assert.equal(stored.v, 2, 'stored as the salted kind');
    assert.ok(/^[0-9a-f]{32}$/.test(stored.salt), 'a random salt per set');
    const plain = v.recovery[0].replace(/-/g, '');
    assert.equal(JSON.stringify(stored).includes(fast(plain)), false, 'no unsalted SHA-256 of a code is stored');
    assert.equal(JSON.stringify(stored).includes(fast(v.recovery[0])), false, 'no unsalted SHA-256 of a code is stored');
    assert.equal(stored.hashes.includes(crypto.scryptSync(plain, stored.salt, 32).toString('hex')), true, 'the fingerprint is scrypt under the salt');
    assert.equal(fileHolds(rawDb(h.dataDir), v.recovery[0]) || fileHolds(rawDb(h.dataDir), plain), false, 'the codes themselves are not stored');
  });
});

/* ---------- 2. sessions and people who leave ---------- */
describe('E11 secrets audit — sessions end when they should', () => {
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });

  test('HOLDS: a password change ends every other session of that person; the one that changed it keeps working', async () => {
    const email = 'everything@example.co.ke';
    const other = h.client('laptop-2');
    await other.json('/api/login', { method: 'POST', body: { email, password: 'their-own-pass-9' } });
    assert.equal((await other.raw('/api/sessions')).status, 200);
    await W.unrestricted.json('/api/password/change', { method: 'POST', body: { current: 'their-own-pass-9', password: 'a-brand-new-pass-42' } });
    assert.equal((await other.raw('/api/sessions')).status, 401, 'the other laptop is signed out');
    assert.equal((await W.unrestricted.raw('/api/sessions')).status, 200, 'the one that changed it keeps working');
  });

  test('HOLDS: a removed person\'s session stops at once, and their unused reset link stops working', async () => {
    await h.client('anon').json('/api/password/reset-request', { method: 'POST', body: { email: 'restricted@example.co.ke' } });
    /* no mail service: the link waits SEALED in the outbox, and an admin's Show link opens it (S1) */
    const ob = await W.admin.json('/api/outbox');
    const item = (ob.items || []).find(i => i.to_addr === 'restricted@example.co.ke' && i.revealable);
    assert.ok(item, 'their reset email waits in the outbox with a link to show');
    const shown = await W.admin.json('/api/outbox/' + item.id + '/reveal', { method: 'POST', body: {} });
    const m = RESET_RE.exec(shown.hint || shown.body || '');
    assert.ok(m, 'their reset link (no mail service: shown from the outbox) to try after they go');
    assert.equal((await W.restricted.raw('/api/sessions')).status, 200);
    const r = await W.admin.raw('/api/users/' + W.users.restricted.id, { method: 'DELETE', body: {} });
    assert.ok(r.status < 300, 'removed (' + r.status + ')');
    assert.equal((await W.restricted.raw('/api/sessions')).status, 401, 'their open session is dead');
    const use = await h.client('anon').raw('/api/password/reset', { method: 'POST', body: { token: m[1] + '.' + m[2], password: 'Back-in-after-removal-1' } });
    assert.equal(use.status, 400, 'their reset link does nothing');
    assert.equal((await W.admin.raw('/api/outbox/' + item.id + '/reveal', { method: 'POST', body: {} })).status, 410, 'and Show link opens nothing once they are gone');
    /* with no mail service the link waits in the outbox for an admin — it is not printed to the log as well */
    assert.equal(h.log().includes(m[2]), false, 'a reset token is in the server log');
  });

  test('HOLDS: changing the master key with the WRONG old key named fails safe — the server starts, nothing sealed is opened or guessed, and no key is kept in plain', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-secrets-audit-'));
    const OLD = crypto.randomBytes(32).toString('hex'), NEW = crypto.randomBytes(32).toString('hex'), WRONG = crypto.randomBytes(32).toString('hex');
    const h1 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: OLD });
    const W1 = await H.seedWorkspace(h1, { approvalRules: [] });
    await W1.admin.json('/api/ai/config', { method: 'PUT', body: { key: AI_KEY } });
    h1.proc.kill('SIGKILL'); await new Promise(r => h1.proc.on('exit', r)); await h1.ai.stop();
    const sealedBefore = withDb(dir, d => d.prepare("SELECT json FROM settings WHERE key='aiKey'").get().json);
    const h2 = await H.startHati({ HATI_DATA: dir, HATI_SECRET_KEY: NEW, HATI_SECRET_KEY_PREVIOUS: WRONG });
    try {
      const a = h2.client('admin'); await a.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
      assert.equal((await a.json('/api/ai/config')).source, 'env', 'the stored key is refused, so the server falls back to its own environment key');
      assert.match(h2.log(), /\[secrets\].*(do not open|does not open)/, 'the log says a stored value does not open');
      assert.equal(h2.log().includes(OLD) || h2.log().includes(NEW) || h2.log().includes(WRONG), false, 'a master key is in the log');
      const sealedAfter = withDb(dir, d => d.prepare("SELECT json FROM settings WHERE key='aiKey'").get().json);
      assert.equal(sealedAfter, sealedBefore, 'what does not open is left as it was (so the right old key can still move it later)');
      assert.equal(fileHolds(rawDb(dir), AI_KEY), false, 'the AI key is in plain in the database');
    } finally { await h2.stop(); try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
  });

  /* REPLACED BY THE OWNER'S RULING OF 9 Dec 2026 (S8: "When an admin is removed or downgraded, pause the webhooks and AI key
     they set"). It pinned the old reading — "they keep working after that admin is removed". */
  test('OWNER RULING (S8, 9 Dec 2026; was: they keep working): a webhook and the AI key an admin set are PAUSED when that admin is removed, until another admin confirms or replaces them', async () => {
    const a2 = await addMember(h, W.admin, { name: 'Leaving Admin', email: 'leaving@example.co.ke', role: 'admin' });
    await a2.client.json('/api/ai/config', { method: 'PUT', body: { key: AI_KEY } });
    const hook = await a2.client.json('/api/webhooks', { method: 'POST', body: { url: 'https://192.0.2.1/leaver-hook', events: ['intake.requested'] } });
    const r = await W.admin.raw('/api/users/' + a2.user.id, { method: 'DELETE', body: {} });
    assert.ok(r.status < 300, 'removed (' + r.status + ')');
    const list = await W.admin.json('/api/webhooks');
    const still = (list.webhooks || list.items || list).find(w => w.id === hook.webhook.id);
    assert.ok(still && still.active === false && still.paused && still.paused.why === 'removed', 'the leaver\'s webhook is paused, and says why');
    const cfg = await W.admin.json('/api/ai/config');
    assert.notEqual(cfg.source, 'settings', 'the key the leaver typed is no longer the one in use');
    assert.ok(cfg.paused && cfg.paused.name === 'Leaving Admin', 'the admins are told whose key waits');
  });
});

/* ---------- 3. the host side: tokens in web addresses, the Mapper token, the browser's code ---------- */
describe('E11 secrets audit — links, the Mapper token and the page\'s own code', () => {
  /* updated by S6 (9 Dec 2026): it pinned "send only the site's origin onward"; these pages now send NO referrer at all */
  test('HOLDS: a page opened from a link with a token in its address tells the browser to send no referrer onward (S6; was: only the site\'s origin), and loads nothing from another site', async () => {
    const h = await H.startHati();
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      const tok = (await W.admin.json('/api/shares', { method: 'POST', body: {
        payload: { kind: 'hati-share', purpose: 'view', org: 'Highland', contract: (await W.admin.json('/api/contracts/MK-A2')) },
        recipient: { name: 'Reader', email: 'reader@example.co.ke' }, channel: 'link', purpose: 'view' } })).token;
      for (const p of ['/deal/' + tok, '/track/' + 'a'.repeat(40), '/r/' + 'b'.repeat(48), '/api/shares/' + tok]) {
        const r = await fetch(h.base + p);
        assert.equal(r.headers.get('referrer-policy'), 'no-referrer', p.replace(/[0-9a-zA-Z_-]{16,}/, ':token') + ': the token stays off other pages');
        const csp = r.headers.get('content-security-policy') || '';
        assert.match(csp, /default-src 'self'/, p.replace(/[0-9a-zA-Z_-]{16,}/, ':token'));
        const body = await r.text();
        assert.equal(/<(script|link|img)[^>]+(src|href)="https?:\/\//i.test(body), false, p.replace(/[0-9a-zA-Z_-]{16,}/, ':token') + ': loads something from another site');
      }
    } finally { await h.stop(); }
  });

  test('FIXED (was GAP (Medium): with HATI_SECRET_KEY unset — even in production — the master key was kept as a file in the SAME folder as the database and its backups, so one copy of that disk opened every sealed secret)', async () => {
    /* live: the server refuses to start without the host's key, and says what to do */
    const got = await H.startHati({ HATI_SECRET_KEY: '', NODE_ENV: 'production' }).then(async h => { await h.stop(); return null; }, e => e);
    assert.ok(got, 'the server started in production without HATI_SECRET_KEY');
    assert.match(String(got.message), /HATI_SECRET_KEY is not set, so it stops here/);
    /* local: a key file still, but in a folder of its own — never beside the database and its backups */
    const h = await H.startHati({ HATI_SECRET_KEY: '' });
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      const b = await W.admin.json('/api/backups', { method: 'POST', body: {} });
      assert.ok(b.backup && b.backup.file, 'a backup was taken');
      const names = fs.readdirSync(h.dataDir);
      assert.ok(names.includes('hati.db') && names.includes('backups'), 'the data folder was read');
      assert.equal(names.includes('hati-secret.key'), false, 'the key file sits beside the database and its backups');
      assert.ok(fs.existsSync(path.join(h.dataDir + '-key', 'hati-secret.key')), 'it is in a folder of its own');
      assert.match(h.log(), /HATI_SECRET_KEY is not set \(local mode\)/, 'and the server warns');
    } finally { await h.stop(); }
  });

  test('FIXED (was GAP (Low): answers that carry a live secret or a link\'s page were not marked "do not store" for the browser\'s cache)', async () => {
    const h = await H.startHati();
    try {
      const W = await H.seedWorkspace(h, { approvalRules: [] });
      const tok = (await W.admin.json('/api/shares', { method: 'POST', body: {
        payload: { kind: 'hati-share', purpose: 'view', org: 'Highland', contract: (await W.admin.json('/api/contracts/MK-A2')) },
        recipient: { name: 'Reader', email: 'reader@example.co.ke' }, channel: 'link', purpose: 'view' } })).token;
      const noStore = r => /no-store/.test(r.headers.get('cache-control') || '');
      const seen = {};
      seen['/api/shares/:token'] = noStore(await fetch(h.base + '/api/shares/' + tok));
      seen['/deal/:token'] = noStore(await fetch(h.base + '/deal/' + tok));
      seen['/api/outbox'] = noStore(await W.admin.raw('/api/outbox'));
      seen['POST /api/me/totp/start'] = noStore(await W.unrestricted.raw('/api/me/totp/start', { method: 'POST', body: {} }));
      /* the two pages that already do it, for contrast */
      seen['/track/:token'] = noStore(await fetch(h.base + '/track/' + 'a'.repeat(40)));
      assert.deepEqual(seen, { '/api/shares/:token': true, '/deal/:token': true, '/api/outbox': true, 'POST /api/me/totp/start': true, '/track/:token': true },
        'an answer that carries a secret does not say no-store');
    } finally { await h.stop(); }
  });

  /* S6, 9 Dec 2026 — the owner's decision: the tokens stay in the address; those pages now send no referrer and say
     no-store, our own log masks them and the server keeps only fingerprints (proved in secrets-fixes.test.js, "S6").
     What stays is the HOST's request log (Render keeps the path) and the browser's history: a host item, so this stays a GAP. */
  test('GAP (Low; S6 done as decided — the host\'s request log is a host item): tokens travel in web addresses (the path), where the host\'s request log and browser history keep them — 24 paths', () => {
    const routes = [...new Set([...SERVER_SRC.matchAll(/app\.(?:get|post|put|patch|delete)\(\s*'([^']*:(?:token)[^']*)'/g)].map(m => m[1]))];
    assert.ok(routes.length >= 24, 'routes with a token in their address are still there (' + routes.length + ') — when they move to a header, flip to FIXED');
    assert.ok(routes.includes('/deal/:token') && routes.includes('/track/:token') && routes.includes('/r/:token'), 'pages a person opens from an email');
  });

  test('HOLDS: the Mapper\'s token opens /api/pulse only when exact, and is never written to the log', async () => {
    const MT = 'audit-mapper-token-' + crypto.randomBytes(12).toString('hex');
    const h = await H.startHati({ MAPPER_TOKEN: MT });
    try {
      assert.equal((await fetch(h.base + '/api/pulse')).status, 401);
      assert.equal((await fetch(h.base + '/api/pulse', { headers: { Authorization: 'Bearer ' + MT.slice(0, -1) + 'x' } })).status, 401);
      assert.equal((await fetch(h.base + '/api/pulse', { headers: { Authorization: 'Bearer ' + MT } })).status, 200);
      assert.equal(h.log().includes(MT), false, 'the Mapper token is in the log');
    } finally { await h.stop(); }
    const h2 = await H.startHati();
    try { assert.notEqual((await fetch(h2.base + '/api/pulse', { headers: { Authorization: 'Bearer ' } })).status, 200, 'unset, the door is shut'); }
    finally { await h2.stop(); }
  });

  test('HOLDS: the browser\'s code and the tracked files carry no key, no host secret name being read, and no database, key or .env file', () => {
    const files = require('node:child_process').execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
    const banned = files.filter(f => /(^|\/)\.env$|(^|\/)\.env\.(?!example$)|\.db(-wal|-shm)?$|\.sqlite3?$|\.pem$|\.p12$|\.pfx$|(^|\/)id_rsa|hati-secret\.key$/.test(f));
    assert.deepEqual(banned, [], 'a file that must never be committed is tracked');
    const page = files.filter(f => /^(js\/.*\.js|index\.html)$/.test(f));
    assert.ok(page.length > 50, 'the page\'s code was read (' + page.length + ' files)');
    const KEY_SHAPES = [/sk-ant-api\d{2}-[A-Za-z0-9_-]{20,}/, /\bre_[A-Za-z0-9]{20,}/, /AKIA[0-9A-Z]{16}/, /gh[pousr]_[A-Za-z0-9]{30,}/,
      /BEGIN [A-Z ]*PRIVATE KEY/, /whsec_[A-Za-z0-9]{20,}/, /AIza[0-9A-Za-z_-]{35}/];
    const ENV_SECRETS = /(HATI_SECRET_KEY|RESEND_API_KEY|ANTHROPIC_API_KEY|MAPPER_TOKEN|VAPID_PRIVATE_KEY|HATI_BACKUP_S3_SECRET)/;
    const hits = [];
    for (const f of page) {
      const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
      for (const re of KEY_SHAPES) if (re.test(t)) hits.push(f + ': ' + re.source.slice(0, 12));
      if (/process\.env/.test(t) && ENV_SECRETS.test(t)) hits.push(f + ': reads a host secret');
    }
    assert.deepEqual(hits, [], 'the page carries a secret');
  });

  test('FIXED (was GAP Low, local mode only, S7): with no server, the page holds the person\'s own AI key in the tab\'s memory only — never in the browser\'s storage, and a key an older HaTi stored there is removed on load', () => {
    const store = { 'hati.v1.aikey': 'sk-ant-OLDSTORED-' + crypto.randomBytes(6).toString('hex') };
    const localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
    const el = () => ({ addEventListener(){}, querySelectorAll(){ return []; }, querySelector(){ return null; }, innerHTML: '', value: '', style: {}, textContent: '',
      classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } }, appendChild(){}, setAttribute(){}, focus(){} });
    const sb = { console, Date, Math, JSON, Number, String, Object, Array, Boolean, RegExp, Set, Map, Error, isNaN, parseInt, parseFloat, setTimeout, Promise,
      document: { getElementById: () => el(), querySelector: () => null, querySelectorAll: () => [], addEventListener(){}, createElement: () => el(), head: el(), body: el() },
      state: { contracts: [], view: '' }, icon: () => '', esc: x => String(x), toast(){}, getContract(){ return null; }, currentUser(){ return { name: 'You' }; },
      API_MODE(){ return false; }, innerWidth: 1400, addEventListener(){}, localStorage,
      lsGet: k => localStorage.getItem(k), lsSet: (k, v) => localStorage.setItem(k, v), getOrg: () => null, persist(){} };
    sb.window = sb; require('node:vm').createContext(sb);
    for (const f of ['js/i18n.js', 'js/jurisdiction.js', 'js/ai.js']) require('node:vm').runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sb, { filename: f });
    assert.equal('hati.v1.aikey' in store, false, 'an older stored key is still in the browser\'s storage after load');
    assert.equal(sb._localAiKey(), '', 'the old stored key is not read in as the key');
    const KEY = 'sk-ant-SITTING-' + crypto.randomBytes(6).toString('hex');
    sb.localAiKeySet(KEY);
    assert.equal(sb._localAiKey(), KEY, 'the key typed this sitting is used');
    assert.equal(Object.values(store).some(v => String(v).includes(KEY)), false, 'the key was written to the browser\'s storage');
  });

  test('OWNER RULING (S7, 9 Dec 2026: "keep the AI key in memory for the session only … with a note in local mode"): with no server, local mode still sends the key from the page to the provider', () => {
    const ai = fs.readFileSync(path.join(ROOT, 'js', 'ai.js'), 'utf8');
    assert.match(ai, /anthropic-dangerous-direct-browser-access/, 'and sent straight from the page');
    const csp = (SERVER_SRC.match(/"connect-src[^"]*"/) || [''])[0];
    assert.match(csp, /https:\/\/api\.anthropic\.com/, 'the served page is allowed to call the provider directly');
  });
});
