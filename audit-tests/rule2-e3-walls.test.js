/* SECURITY ROUND 2 — RULE 2 (DENY BY DEFAULT) AND EXTRA E3 (WALL TESTS ON EVERY ROUTE), 7 Dec 2026.
   Rule 2's Proof: "a test walks all the routes signed out and expects 401 except the listed public ones."
   E3's fix: "keep wall tests on every route."

   NOT A HAND-COPIED LIST. Every walk below reads the server's REAL route table: server/server.js is loaded in a child
   process with Express's route methods watched (routeTable), exactly as the server registers them, together with the
   names of the guards each route was given and the server's own open (no sign-in) list, app.locals.hatiApiOpen. A
   route added tomorrow is walked tomorrow without anyone touching this file.

   Also attacked from other angles: a forged and an expired session cookie, a path that does not exist, odd spellings of
   a path, an unguarded route planted into the real server (at run time, and before start-up), a Viewer and an Editor
   on every route their role may not use, a member outside a stream on every route that names a contract and on every
   reading, and every planted secret looked for in every GET reply of every role (the whole-workspace ZIP unpacked). */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const sqlite = require('node:sqlite');
const { spawnSync } = require('node:child_process');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const SERVER = path.join(ROOT, 'server', 'server.js');

/* The longest the open list may ever be: the 26 routes that were open when deny-by-default was built (7 Dec 2026).
   It ONLY SHRINKS — the owner's rule: never make the public-route list longer to pass a test. */
const OPEN_MAX = 26;

/* ---- the server's real route table, read by loading it ---- */
const CAPTURE = `
const path = require('path'), os = require('os'), fs = require('fs');
const root = process.argv[1];
process.env.HATI_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-routes-'));
process.env.PORT = '0'; process.env.HATI_AGENTS_AUTO = 'off';
const express = require(require.resolve('express', { paths: [root] }));
const seen = [];
for (const verb of ['get', 'post', 'put', 'patch', 'delete', 'all']) {
  const base = express.application[verb], key = Symbol(verb);
  Object.defineProperty(express.application, verb, { configurable: true,
    get() { return this[key] || base; },
    set(fn) { this[key] = function (route, ...hs) {
      if (!(verb === 'get' && arguments.length === 1)) seen.push({ m: verb.toUpperCase(), p: String(route), mw: hs.map(h => (h && h.name) || '') });
      return fn.apply(this, arguments); }; } });
}
express.application.listen = function () {
  const open = this.locals.hatiApiOpen;
  process.stdout.write('@@ROUTES@@' + JSON.stringify({ routes: seen, open: open === undefined ? null : open }));
  fs.rmSync(process.env.HATI_DATA, { recursive: true, force: true });
  process.exit(0);
};
require(path.join(root, 'server', 'server.js'));
`;
function routeTable(env = {}) {
  const r = spawnSync(process.execPath, ['-e', CAPTURE, ROOT], { env: { ...process.env, MAPPER_TOKEN: '', ...env }, encoding: 'utf8', maxBuffer: 64 << 20 });
  const i = r.stdout.indexOf('@@ROUTES@@');
  assert.ok(i >= 0, 'the route table could not be read: ' + (r.stderr || '').slice(0, 2000));
  return JSON.parse(r.stdout.slice(i + 10));
}
const isApi = p => /^\/api(\/|$)/.test(p);
const openKey = (m, p) => m + ' ' + p;
const fill = (p, vals = {}) => p.replace(/:(\w+)/g, (_, k) => encodeURIComponent(vals[k] != null ? vals[k] : 'x1'));
const GUARD_NAMES = ['auth', 'editor', 'admin', 'templateManager', 'paperMaker'];

/* RFC 6238 code, so a real two-step secret can be planted */
function b32dec(s) { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = '', out = [];
  for (const ch of String(s).replace(/=+$/, '').toUpperCase()) bits += A.indexOf(ch).toString(2).padStart(5, '0');
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); }
function totp(secret) { const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hm = crypto.createHmac('sha1', b32dec(secret)).update(c).digest(); const o = hm[hm.length - 1] & 15;
  return String(((hm.readUInt32BE(o) & 0x7fffffff) % 1e6)).padStart(6, '0'); }

/* every text a reply carries, a ZIP unpacked entry by entry */
async function replyText(res) {
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length >= 4 && buf.readUInt32LE(0) === 0x04034b50) {
    const parts = []; let off = 0;
    while (off + 30 <= buf.length && buf.readUInt32LE(off) === 0x04034b50) {
      const method = buf.readUInt16LE(off + 8), csize = buf.readUInt32LE(off + 18), nlen = buf.readUInt16LE(off + 26), xlen = buf.readUInt16LE(off + 28);
      const raw = buf.subarray(off + 30 + nlen + xlen, off + 30 + nlen + xlen + csize);
      parts.push((method === 8 ? zlib.inflateRawSync(raw) : raw).toString('utf8'));
      off += 30 + nlen + xlen + csize;
    }
    return parts.join('\n');
  }
  return buf.toString('utf8');
}
async function call(h, cookie, method, url, body) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (method !== 'GET' && method !== 'HEAD') { headers['Content-Type'] = 'application/json'; headers.Origin = h.base; } /* E16 B3: a browser always says where a change comes from; this stands in for one on HaTi's own page */
  const ac = new AbortController();
  const res = await fetch(h.base + url, { method, headers, body: (method === 'GET' || method === 'HEAD') ? undefined : JSON.stringify(body || {}), redirect: 'manual', signal: ac.signal });
  /* a live stream (GET /api/live) never ends: what it sends in its first second is read, then it is closed */
  if (/event-stream/.test(res.headers.get('content-type') || '')) {
    const reader = res.body.getReader(), dec = new TextDecoder(); let text = '';
    const stop = setTimeout(() => ac.abort(), 1000);
    try { for (;;) { const { done, value } = await reader.read(); if (done) break; text += dec.decode(value, { stream: true }); } }
    catch (_) { /* closed by the timer, as meant */ } finally { clearTimeout(stop); }
    return { status: res.status, text };
  }
  return { status: res.status, text: await replyText(res) };
}

const TABLE = routeTable();
const API = TABLE.routes.filter(r => isApi(r.p));

describe('Rule 2 — every /api route refuses by default unless it asks sign-in or is on the short open list', () => {
  test('the inventory: the real route table is read, and it is the whole of /api (sanity: hundreds of routes, the known ones among them)', () => {
    assert.ok(API.length >= 300, 'only ' + API.length + ' /api routes were read');
    for (const k of ['GET /api/bootstrap', 'PUT /api/contracts/:id', 'POST /api/login', 'GET /api/export/workspace.zip'])
      assert.ok(API.some(r => openKey(r.m, r.p) === k), k + ' is missing from the table');
  });

  test('the server publishes its open list, each entry a real route with a reason, and it is no longer than ' + OPEN_MAX, () => {
    assert.ok(Array.isArray(TABLE.open), 'the server keeps no open list (app.locals.hatiApiOpen) — nothing says which routes may be used signed out');
    assert.ok(TABLE.open.length <= OPEN_MAX, 'the open list grew to ' + TABLE.open.length + ' (it only shrinks)');
    for (const o of TABLE.open) {
      assert.ok(o && /^(GET|POST|PUT|PATCH|DELETE)$/.test(o.method) && isApi(o.path), 'a malformed open entry: ' + JSON.stringify(o));
      assert.ok(typeof o.why === 'string' && o.why.trim().length >= 20, 'an open route without its reason: ' + o.method + ' ' + o.path);
      if (o.onlyIf) continue;   // a route that exists only when its setting is on (the Mapper's pulse)
      assert.ok(API.some(r => r.m === o.method && r.p === o.path), 'the open list names a route that does not exist: ' + o.method + ' ' + o.path);
    }
  });

  test('every /api route either has the sign-in guard in its chain or is on the open list — none is left to chance', () => {
    assert.ok(Array.isArray(TABLE.open), 'no open list');
    const open = new Set(TABLE.open.map(o => openKey(o.method, o.path)));
    const loose = API.filter(r => !open.has(openKey(r.m, r.p)) && !r.mw.includes('auth')).map(r => openKey(r.m, r.p));
    assert.deepEqual(loose, [], 'routes reachable signed out that are not on the open list');
  });

  describe('walking the real server signed out', () => {
    let h, W, expiredCookie;
    before(async () => {
      h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
      /* an EXPIRED session: a real one whose expiry is moved into the past in the database */
      const c = h.client('expiring');
      await c.json('/api/login', { method: 'POST', body: { email: 'everything@example.co.ke', password: 'their-own-pass-9' } });
      const token = c.cookie.split('=')[1];
      const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
      /* the sessions table keeps the token's hash (E1), never the token: the row is found by it, and the move must land */
      const key = 'sha256:' + crypto.createHash('sha256').update(token).digest('hex');
      try { assert.equal(d.prepare('UPDATE sessions SET expires_at=? WHERE token=?').run(new Date(Date.now() - 60000).toISOString(), key).changes, 1, 'the session was found and moved into the past'); } finally { d.close(); }
      expiredCookie = c.cookie;
    });
    after(async () => { await h.stop(); });
    const closed = () => { const open = new Set((TABLE.open || []).map(o => openKey(o.method, o.path))); return API.filter(r => !open.has(openKey(r.m, r.p))); };

    test('every non-open /api route answers 401 to a request with no cookie', async () => {
      const wrong = [];
      for (const r of closed()) {
        const res = await call(h, null, r.m, fill(r.p, { id: 'MK-A1', cid: 'MK-A1' }));
        if (res.status !== 401) wrong.push(`${r.m} ${r.p} → ${res.status}`);
      }
      assert.deepEqual(wrong, []);
      assert.ok(closed().length >= 280, 'the walk covered only ' + closed().length + ' routes');
    });

    test('a forged session cookie and an expired real one get 401 on every non-open route too', async () => {
      const wrong = [];
      for (const r of closed()) for (const cookie of ['hati_session=' + crypto.randomBytes(24).toString('hex'), expiredCookie]) {
        const res = await call(h, cookie, r.m, fill(r.p, { id: 'MK-A1', cid: 'MK-A1' }));
        if (res.status !== 401) wrong.push(`${r.m} ${r.p} (${cookie === expiredCookie ? 'expired' : 'forged'}) → ${res.status}`);
      }
      assert.deepEqual(wrong, []);
    });

    test('deny by default: every method on a served path is refused (401), not only the ones a route was written for', async () => {
      for (const [m, p] of [['PATCH', '/api/status'], ['DELETE', '/api/login'], ['PUT', '/api/bootstrap'], ['POST', '/api/contracts/MK-A1'],
        ['DELETE', '/api/shares/tok_unknown000'], ['OPTIONS', '/api/users']]) {
        const res = await call(h, null, m, p);
        assert.equal(res.status, 401, `${m} ${p} → ${res.status}`);
      }
      /* an address nothing serves keeps its plain JSON 404 (f1397 #9), saying nothing else */
      const none = await call(h, null, 'GET', '/api/nothing-here');
      assert.equal(none.status, 404); assert.deepEqual(JSON.parse(none.text), { error: 'Not found' });
    });

    test('odd spellings of a closed path are refused too (upper case, trailing slash, double slash, encoded, HEAD, OPTIONS)', async () => {
      const tries = [['GET', '/API/contracts'], ['GET', '/Api/Bootstrap'], ['GET', '/api/contracts/'], ['GET', '/api//contracts'],
        ['GET', '/api/%63ontracts'], ['HEAD', '/api/contracts'], ['OPTIONS', '/api/contracts'], ['GET', '/api/contracts?x=/api/status'],
        ['GET', '/api/status/../contracts'], ['PUT', '/api/contracts/MK-A1/'], ['GET', '/api/export/workspace.zip/']];
      for (const [m, p] of tries) {
        const res = await call(h, null, m, p);
        assert.ok(res.status === 401 || res.status === 404, `${m} ${p} → ${res.status}`);
        assert.ok(!/Refined Sugar Supply|Kalimo/.test(res.text), `${m} ${p} leaked a contract`);
      }
    });

    test('the open routes still work signed out (nothing over-blocked): status, a wrong sign-in, an unknown link, the rate card', async () => {
      assert.equal((await call(h, null, 'GET', '/api/status')).status, 200);
      assert.equal((await call(h, null, 'POST', '/api/login', { email: 'nobody@example.co.ke', password: 'wrong-password-1' })).status, 401);
      assert.equal((await call(h, null, 'GET', '/api/shares/tok_unknown000')).status, 404);
      assert.equal((await call(h, null, 'GET', '/api/advice/rates')).status, 200);
      assert.equal((await call(h, null, 'POST', '/api/password/reset-request', { email: 'nobody@example.co.ke' })).status, 200);
    });
  });

  describe('a route somebody adds without a sign-in check', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-plant-'));
    after(() => fs.rmSync(dir, { recursive: true, force: true }));
    /* LATE: added to the real server as it starts listening, placed among the /api routes, after any start-up check.
       Only the run-time wall can stop it. */
    const late = path.join(dir, 'late.js');
    fs.writeFileSync(late, `
const express = require(require.resolve('express', { paths: [${JSON.stringify(ROOT)}] }));
const listen = express.application.listen;
express.application.listen = function (...a) {
  this.get('/api/zz-planted', (req, res) => res.json({ planted: 'reachable signed out' }));
  const st = this._router.stack, layer = st.pop();
  const at = st.findIndex(l => l.route && l.route.path === '/api/status');
  st.splice(at, 0, layer);
  return listen.apply(this, a);
};`);
    /* EARLY: added beside /api/status while the server registers its routes, before it starts */
    const early = path.join(dir, 'early.js');
    fs.writeFileSync(early, `
const express = require(require.resolve('express', { paths: [${JSON.stringify(ROOT)}] }));
const base = express.application.get, key = Symbol('get');
Object.defineProperty(express.application, 'get', { configurable: true,
  get() { return this[key] || base; },
  set(fn) { this[key] = function (route, ...hs) {
    const out = fn.apply(this, arguments);
    if (route === '/api/status') fn.call(this, '/api/zz-forgotten', (req, res) => res.json({ planted: 'forgotten guard' }));
    return out; }; } });`);

    test('planted at run time: it answers 401 signed out — the wall stands in front of every /api route', async () => {
      const h = await H.startHati({ NODE_OPTIONS: '--require ' + late });
      try {
        const res = await h.client('anon').raw('/api/zz-planted');
        assert.equal(res.status, 401, 'an unguarded route answered ' + res.status + ': ' + res.text.slice(0, 120));
        assert.ok(!res.text.includes('reachable signed out'));
      } finally { await h.stop(); }
    });

    test('planted before start-up: the server refuses to start and names the route', () => {
      const data = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-early-'));
      try {
        const r = spawnSync(process.execPath, ['--require', early, SERVER], { env: { ...process.env, PORT: '0', HATI_DATA: data, HATI_AGENTS_AUTO: 'off', MAPPER_TOKEN: '' }, encoding: 'utf8', timeout: 20000 });
        assert.notEqual(r.status, 0, 'the server started with an unguarded route (it was still running after 20 s or exited cleanly)');
        assert.match(r.stderr, /GET \/api\/zz-forgotten/, 'the refusal does not name the route');
      } finally { fs.rmSync(data, { recursive: true, force: true }); }
    });
  });
});

describe('E3 — the walls inside a company, proven on every route', () => {
  let h, W, viewer, editor2;
  const AI_KEY = 'sk-ant-walls-' + crypto.randomBytes(12).toString('hex');
  const MAIL_KEY = 're_walls' + crypto.randomBytes(10).toString('hex');
  const ROOM_KEY = 'walls-mailroom-key-' + crypto.randomBytes(10).toString('hex');
  const secrets = new Map();   // value → what it is
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vic Viewer', email: 'vic@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    viewer = h.client('vic');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'vic@example.co.ke', password: 'temporary-pass-1' } });
    await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    /* the secrets a company holds, planted for real */
    await W.admin.json('/api/ai/config', { method: 'PUT', body: { key: AI_KEY } });
    await W.admin.json('/api/mail/config', { method: 'PUT', body: { key: MAIL_KEY } });
    await W.admin.json('/api/settings', { method: 'PUT', body: { mailroom: { key: ROOM_KEY, folder: '', plainKey: true } } });
    const hook = await W.admin.json('/api/webhooks', { method: 'POST', body: { url: 'https://hooks.example.com/hati', events: ['contract.signed'] } }).catch(() => null);
    await W.admin.json('/api/push/key');
    await W.unrestricted.json('/api/password/reset-request', { method: 'POST', body: { email: 'novalues@example.co.ke' } }).catch(() => {});
    /* two-step on for one member, pending for another */
    const st = await W.unrestricted.json('/api/me/totp/start', { method: 'POST', body: {} });
    await W.unrestricted.json('/api/me/totp/verify', { method: 'POST', body: { code: totp(st.secret) } });
    await W.novalues.json('/api/me/totp/start', { method: 'POST', body: {} });
    editor2 = W.unrestricted;
    secrets.set(AI_KEY, 'the AI key'); secrets.set(MAIL_KEY, 'the mail key'); secrets.set(ROOM_KEY, 'the Mailroom key');
    if (hook && hook.secret) secrets.set(hook.secret, 'a webhook signing secret');
    const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try {
      for (const u of d.prepare('SELECT hash, salt, totp_secret, totp_pending, totp_recovery FROM users').all()) {
        for (const [k, v] of Object.entries(u)) if (v && String(v).length >= 12) secrets.set(String(v), 'users.' + k);
        try { for (const x of JSON.parse(u.totp_recovery || '[]')) if (x) secrets.set(String(x), 'a recovery code hash'); } catch (_) { /* none */ }
      }
      for (const s of d.prepare('SELECT token FROM sessions').all()) secrets.set(s.token, 'a session token');
      for (const r of d.prepare('SELECT token_hash FROM resets').all()) if (r.token_hash) secrets.set(r.token_hash, 'a password-reset token hash');
      for (const w of d.prepare('SELECT secret FROM webhooks').all()) if (w.secret) secrets.set(w.secret, 'a webhook signing secret');
      const set = k => { const r = d.prepare('SELECT json FROM settings WHERE key=?').get(k); return r ? JSON.parse(r.json) : null; };
      const vapid = set('pushVapid'); if (vapid && vapid.priv) secrets.set(vapid.priv, 'the push private key');
      const app = set('appSettings') || {}; if (app.mailroom && app.mailroom.keyHash) {
        secrets.set(app.mailroom.keyHash, 'the Mailroom fingerprint'); secrets.set(String(app.mailroom.keyHash).replace(/^sha256:/, ''), 'the Mailroom fingerprint');
      }
    } finally { d.close(); }
  });
  after(async () => { await h.stop(); });
  const has = (r, name) => r.mw.includes(name);

  test('a Viewer is refused (403) by every route whose guard is Editor, Admin or a template manager — every one walked', async () => {
    const walled = API.filter(r => has(r, 'editor') || has(r, 'admin') || has(r, 'templateManager') || has(r, 'paperMaker'));
    assert.ok(walled.length >= 150, 'only ' + walled.length + ' walled routes were found');
    const wrong = [];
    for (const r of walled) {
      const res = await call(h, viewer.cookie, r.m, fill(r.p, { id: 'MK-A1', cid: 'MK-A1' }));
      if (res.status !== 403) wrong.push(`${r.m} ${r.p} → ${res.status}`);
    }
    assert.deepEqual(wrong, []);
  });

  test('an Editor (not an admin) is refused (403) by every Admin route — every one walked', async () => {
    const walled = API.filter(r => has(r, 'admin'));
    assert.ok(walled.length >= 60);
    const wrong = [];
    for (const r of walled) {
      const res = await call(h, editor2.cookie, r.m, fill(r.p, { id: 'MK-A1', cid: 'MK-A1' }));
      if (res.status !== 403) wrong.push(`${r.m} ${r.p} → ${res.status}`);
    }
    assert.deepEqual(wrong, []);
  });

  test('a member outside a stream: every route that names a contract refuses a contract in that stream, and nothing changes on it', async () => {
    const named = API.filter(r => /^\/api\/(contracts\/:id|columns\/(facts|unusual)\/:cid)(\/|$)/.test(r.p));
    assert.ok(named.length >= 30, 'only ' + named.length + ' contract routes');
    const before = await W.admin.json('/api/contracts/MK-B1');
    const wrong = [];
    /* A HIDDEN CONTRACT ANSWERS EXACTLY AS ONE THAT DOES NOT EXIST: refused (a few routes read the shape of the
       request first and say 400 — the same 400 for any id, so it tells nothing), word for word the same reply as for
       an id nobody has, and never a word of the hidden deal */
    const sameAs = t => String(t).split('MK-B1').join('<id>').split('MK-NONE-0').join('<id>');
    for (const r of named) {
      const res = await call(h, W.restricted.cookie, r.m, fill(r.p, { id: 'MK-B1', cid: 'MK-B1' }), {});
      const none = await call(h, W.restricted.cookie, r.m, fill(r.p, { id: 'MK-NONE-0', cid: 'MK-NONE-0' }), {});
      if (![400, 403, 404].includes(res.status)) wrong.push(`${r.m} ${r.p} → ${res.status}`);
      if (res.status !== none.status || sameAs(res.text) !== sameAs(none.text)) wrong.push(`${r.m} ${r.p} answers a hidden contract (${res.status}) unlike a missing one (${none.status})`);
      const seen = H.mentionsFolderB(res.text);
      if (seen.length) wrong.push(`${r.m} ${r.p} said ${seen.join(', ')}`);
    }
    /* and the routes that read the request's shape first, given a well-formed request, reach the wall: 404 */
    for (const [m, p, body] of [['PUT', '/api/contracts/MK-B1', { contract: { id: 'MK-B1', name: 'Taken over', folder: 'sales' }, baseVersion: before._v }],
      ['POST', '/api/contracts/MK-B1/lock', { clauseId: 'c1' }], ['POST', '/api/contracts/MK-B1/handover', { act: 'hand' }],
      ['POST', '/api/contracts/MK-B1/sign-approval-notify', { kind: 'ask', id: 'x1' }]]) {
      const res = await call(h, W.restricted.cookie, m, p, body);
      if (res.status !== 404) wrong.push(`${m} ${p} (a well-formed request) → ${res.status}`);
    }
    assert.deepEqual(wrong, []);
    const afterwards = await W.admin.json('/api/contracts/MK-B1');
    assert.equal(afterwards._v, before._v, 'the hidden contract was changed by a member who cannot see it');
    assert.equal(afterwards.status, before.status);
  });

  test('a member outside a stream: no reading at all (every GET /api route) names anything from that stream', async () => {
    const gets = API.filter(r => r.m === 'GET' && r.mw.includes('auth'));
    const wrong = [];
    for (const r of gets) {
      const res = await call(h, W.restricted.cookie, 'GET', fill(r.p, { id: 'MK-A1', cid: 'MK-A1' }));
      const seen = H.mentionsFolderB(res.text);
      if (seen.length) wrong.push(`${r.p} (${res.status}) said ${seen.join(', ')}`);
    }
    assert.deepEqual(wrong, []);
  });

  test('no secret or key leaves in any GET reply, to any role — every GET /api route walked as Viewer, Editor and Admin', async () => {
    assert.ok(secrets.size >= 12, 'too few secrets were planted to prove anything: ' + secrets.size);
    const gets = API.filter(r => r.m === 'GET');
    const wrong = [];
    for (const [who, c] of [['viewer', viewer], ['editor', editor2], ['admin', W.admin]]) {
      for (const r of gets) {
        const res = await call(h, c.cookie, 'GET', fill(r.p, { id: 'MK-A1', cid: 'MK-A1' }));
        for (const [v, what] of secrets) if (res.text.includes(v)) wrong.push(`${who} GET ${r.p} carried ${what}`);
      }
    }
    assert.deepEqual(wrong, []);
  });

  test('no secret in the replies of the open routes either (signed out)', async () => {
    const wrong = [];
    for (const o of (TABLE.open || [])) {
      const res = await call(h, null, o.method, fill(o.path), {});
      for (const [v, what] of secrets) if (res.text.includes(v)) wrong.push(`${o.method} ${o.path} carried ${what}`);
    }
    assert.ok((TABLE.open || []).length > 0, 'no open list to walk');
    assert.deepEqual(wrong, []);
  });
});
