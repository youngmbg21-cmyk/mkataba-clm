/* SECURITY ROUND 2 — E1 "Sign-in security" (7 Dec 2026).
   The checklist's Fix needed: "Two-step on for admins; idle timeout; store session tokens hashed."
   These prove the two parts built here, each from the outside (real requests against a throwaway HaTi) and by reading
   the database file itself:
     · the database holds no session token a browser carries — only its SHA-256;
     · a session written in plain by an older server still signs in after the upgrade, and is stored hashed from then;
     · a session nobody has used for SESSION_IDLE (12 hours) is refused everywhere a session is read;
     · what the database holds (the hash) is worth nothing as a cookie.
   "Two-step on for admins" is NOT built here: turning it on by default turns an existing test red (f1396 "off for now
   (owner, 2 Dec 2026)…"), so it waits for the owner. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const dbOf = dir => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); d.exec('PRAGMA busy_timeout = 5000'); return d; };
const sql = (dir, q, ...args) => { const d = dbOf(dir); try { return /^\s*select/i.test(q) ? d.prepare(q).all(...args) : d.prepare(q).run(...args); } finally { d.close(); } };
/* every byte the database keeps, the write-ahead log included */
const dbBytes = dir => ['hati.db', 'hati.db-wal'].map(f => { try { return fs.readFileSync(path.join(dir, f)).toString('latin1'); } catch (_) { return ''; } }).join('\n');
const cookieVal = c => String(c.cookie || '').replace(/^hati_session=/, '');
const asCookie = v => ({ headers: { Cookie: 'hati_session=' + v } });

describe('E1 — session tokens are stored hashed, idle sessions end', () => {
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });

  test('the sessions table holds no token a browser carries, only its SHA-256', async () => {
    const tok = cookieVal(W.admin);
    assert.ok(tok.length >= 32, 'signed in');
    const rows = sql(h.dataDir, 'SELECT token FROM sessions');
    assert.ok(rows.length >= 2, 'several people are signed in');
    assert.equal(rows.filter(r => r.token === tok).length, 0, 'the cookie value is not a stored row');
    const want = crypto.createHash('sha256').update(tok).digest('hex');
    assert.equal(rows.filter(r => String(r.token).includes(want)).length, 1, 'its SHA-256 is');
    for (const c of [W.admin, W.legal, W.restricted, W.novalues].filter(Boolean))
      assert.ok(!dbBytes(h.dataDir).includes(cookieVal(c)), 'no signed-in cookie anywhere in the database file');
  });

  test('a stolen hash, presented as the cookie, is refused (401) — on an /api route and on /api/status', async () => {
    const stored = sql(h.dataDir, 'SELECT token, user_id FROM sessions').map(r => r.token);
    for (const s of stored) {
      const r = await fetch(h.base + '/api/bootstrap', asCookie(s));
      assert.equal(r.status, 401, 'the stored value is not a key');
      const bare = String(s).replace(/^[a-z0-9]+:/, '');
      assert.equal((await fetch(h.base + '/api/bootstrap', asCookie(bare))).status, 401, 'nor its bare hex');
      const st = await (await fetch(h.base + '/api/status', asCookie(s))).json();
      assert.equal(st.authed, false);
    }
    assert.equal((await W.admin.raw('/api/bootstrap')).status, 200, 'the real cookie still works (control)');
  });

  test('an odd cookie (empty, missing, very long) is refused and creates nothing', async () => {
    const before = sql(h.dataDir, 'SELECT COUNT(*) n FROM sessions')[0].n;
    for (const v of ['', 'x', '0'.repeat(4000)]) assert.equal((await fetch(h.base + '/api/bootstrap', asCookie(v))).status, 401);
    assert.equal((await fetch(h.base + '/api/bootstrap')).status, 401);
    assert.equal(sql(h.dataDir, 'SELECT COUNT(*) n FROM sessions')[0].n, before);
  });

  test('the sessions list names each session by a short id that is not the token, and revoking by it works', async () => {
    const c = h.client('second');
    await c.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
    const list = (await W.admin.json('/api/sessions')).sessions;
    assert.ok(list.length >= 2);
    for (const s of list) {
      assert.ok(!cookieVal(c).startsWith(s.id) && !cookieVal(W.admin).startsWith(s.id), 'no short id is the start of a real token');
    }
    const mine = list.find(s => s.current); assert.ok(mine, 'the current session is marked');
    const other = (await c.json('/api/sessions')).sessions.find(s => s.current);
    const del = await W.admin.raw('/api/sessions/' + other.id, { method: 'DELETE' });
    assert.equal(del.status, 200); assert.equal(del.json.wasCurrent, false);
    assert.equal((await c.raw('/api/bootstrap')).status, 401, 'the revoked session is gone');
    assert.equal((await W.admin.raw('/api/bootstrap')).status, 200);
  });

  test('a session unused for 12 hours is refused (401) and removed; one used an hour ago still works', async () => {
    const c = h.client('idle');
    await c.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
    const key = crypto.createHash('sha256').update(cookieVal(c)).digest('hex');
    const ago = hrs => new Date(Date.now() - hrs * 3600e3).toISOString();
    sql(h.dataDir, 'UPDATE sessions SET last_seen=? WHERE token LIKE ?', ago(1), '%' + key);
    assert.equal((await c.raw('/api/bootstrap')).status, 200, 'an hour is not idle');
    sql(h.dataDir, 'UPDATE sessions SET last_seen=? WHERE token LIKE ?', ago(12.1), '%' + key);
    const r = await c.raw('/api/bootstrap');
    assert.equal(r.status, 401); assert.match(String(r.json && r.json.error), /sign in again/i);
    assert.equal(sql(h.dataDir, 'SELECT COUNT(*) n FROM sessions WHERE token LIKE ?', '%' + key)[0].n, 0, 'the idle row is deleted');
    /* the other doors read the same rule: an idle session is nobody on /api/status too (a fresh one, made idle) */
    const c2 = h.client('idle2');
    await c2.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
    const key2 = crypto.createHash('sha256').update(cookieVal(c2)).digest('hex');
    sql(h.dataDir, 'UPDATE sessions SET last_seen=? WHERE token LIKE ?', ago(12.1), '%' + key2);
    const st = await (await fetch(h.base + '/api/status', { headers: { Cookie: c2.cookie } })).json();
    assert.equal(st.authed, false, '/api/status does not count an idle session as signed in');
    assert.equal((await c2.raw('/api/bootstrap')).status, 401);
  });

  test('a session with no last_seen at all falls back to when it was made (an old row cannot dodge the idle rule)', async () => {
    const c = h.client('old-row');
    await c.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
    const key = crypto.createHash('sha256').update(cookieVal(c)).digest('hex');
    sql(h.dataDir, 'UPDATE sessions SET last_seen=NULL, created_at=? WHERE token LIKE ?', new Date(Date.now() - 13 * 3600e3).toISOString(), '%' + key);
    assert.equal((await c.raw('/api/bootstrap')).status, 401);
  });
});

describe('E1 — a session written in plain by an older server keeps working after the upgrade', () => {
  let h, h2, dir;
  after(async () => { try { if (h2) await h2.stop(); } finally { if (dir) fs.rmSync(dir, { recursive: true, force: true }); } });

  test('plain row → restart → the same cookie signs in, and the database now holds only its hash', async () => {
    h = await H.startHati(); const W = await H.seedWorkspace(h, { approvalRules: [] });
    dir = h.dataDir;
    const adminId = sql(dir, "SELECT id FROM users WHERE role='admin'")[0].id;
    const plain = crypto.randomBytes(24).toString('hex');
    const t = new Date().toISOString();
    sql(dir, 'INSERT INTO sessions (token,user_id,created_at,expires_at,last_seen) VALUES (?,?,?,?,?)',
      plain, adminId, t, new Date(Date.now() + 86400e3).toISOString(), t);
    void W;
    h.proc.kill('SIGKILL'); await new Promise(r => h.proc.on('exit', r)); await h.ai.stop();
    h2 = await H.startHati({ HATI_DATA: dir });
    const r = await fetch(h2.base + '/api/bootstrap', asCookie(plain));
    assert.equal(r.status, 200, 'the old session still works');
    assert.equal(sql(dir, 'SELECT COUNT(*) n FROM sessions WHERE token=?', plain)[0].n, 0, 'no row keeps the plain token');
    assert.ok(!dbBytes(dir).includes(plain), 'nor anywhere in the file');
    const rows = sql(dir, 'SELECT token FROM sessions');
    const stored = rows.map(x => x.token).find(x => x.includes(crypto.createHash('sha256').update(plain).digest('hex')));
    assert.ok(stored, 'its hash is stored');
    assert.equal((await fetch(h2.base + '/api/bootstrap', asCookie(stored))).status, 401, 'and the hash is no key');
  });
});
