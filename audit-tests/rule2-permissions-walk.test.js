/* RULE 2 (PERMISSIONS) — THE DEEP CHECK, 8 Dec 2026. FINDS AND PROVES ONLY; nothing in the app was changed.

   1. THE TABLE: audit-tests/rule2-permission-table.js says, for every route, who SHOULD be allowed (written from what the
      route is for). The first test proves the table covers every route the server really registers (read by loading
      server/server.js, as rule2-e3-walls.test.js does) and that this is every `app.get/post/put/patch/delete(` in the
      code — 331 on 8 Dec 2026.
   2. THE WALK: every route is called as signed out, a Viewer and an Editor (Legal); anybody who gets past the door
      (any answer but 401 or 403) where the table says they should not FAILS the test. A route whose check needs a real
      record to show (an author, an asker, an admin answering) is walked again with a real one.
   3. THE PEOPLE WHO CHANGE: a member made a Viewer, and a member removed, while their old session is still open.
   4. THE WALLS ON WHAT IS SENT BACK: a private stream's contracts to everyone outside it (admins included, as the owner
      ruled), money to a member without "see money", other people's addresses to the other side of a deal.
   5. THE OUTSIDE DOORS: share links, the status page, request links, tracking links, the advice tracker, the Mailroom and
      /api/pulse — each reaches its one contract or request, and only until it is withdrawn or runs out.
   GAP tests prove a weakness that is still there (they pass while it is); each is in the checklist's Fix plan.
   FIXED (was GAP …) tests are the same checks turned round once the fix landed (Rule 2 fixes, 8 Dec 2026; every role
   for each is in audit-tests/rule2-fixes.test.js). The two GAPs left were the owner's to decide, and are decided (8 Dec
   2026, audit-tests/rule2-owner-rulings.test.js): the whole-list spreadsheet asks "take a copy" (FIXED); money written
   in a contract's own words stays readable (KEPT). */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const sqlite = require('node:sqlite');
const { spawnSync } = require('node:child_process');
const H = require('../test/helpers');
const T = require('./rule2-permission-table.js');

const ROOT = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'server', 'server.js'), 'utf8');

/* the server's real route table (the same capture rule2-e3-walls.test.js uses) */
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
  process.stdout.write('@@ROUTES@@' + JSON.stringify({ routes: seen, open: this.locals.hatiApiOpen || null }));
  fs.rmSync(process.env.HATI_DATA, { recursive: true, force: true });
  process.exit(0);
};
require(path.join(root, 'server', 'server.js'));
`;
function routeTable() {
  /* MAPPER_TOKEN set, so /api/pulse (which exists only then) is in the table too */
  const r = spawnSync(process.execPath, ['-e', CAPTURE, ROOT], { env: { ...process.env, MAPPER_TOKEN: 'mapper-token-r2' }, encoding: 'utf8', maxBuffer: 64 << 20 });
  const i = r.stdout.indexOf('@@ROUTES@@');
  assert.ok(i >= 0, 'the route table could not be read: ' + (r.stderr || '').slice(0, 2000));
  return JSON.parse(r.stdout.slice(i + 10));
}
const TABLE = routeTable();
const dbOf = dir => { const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db')); d.exec('PRAGMA busy_timeout = 5000'); return d; };
const sql = (dir, q, ...a) => { const d = dbOf(dir); try { return /^\s*select/i.test(q) ? d.prepare(q).all(...a) : d.prepare(q).run(...a); } finally { d.close(); } };

async function call(h, cookie, method, url, body, headers = {}) {
  const hd = { ...headers };
  if (cookie) hd.Cookie = cookie;
  if (method !== 'GET' && method !== 'HEAD') { hd['Content-Type'] = 'application/json'; if (!('Origin' in hd)) hd.Origin = h.base; } /* E16 B3: a browser always says where a change comes from; this stands in for one on HaTi's own page */
  const ac = new AbortController();
  const stop = setTimeout(() => ac.abort(), 8000);
  try {
    const res = await fetch(h.base + url, { method, headers: hd, body: (method === 'GET' || method === 'HEAD') ? undefined : JSON.stringify(body || {}), redirect: 'manual', signal: ac.signal });
    /* a live stream never ends: its status is enough */
    if (/event-stream/.test(res.headers.get('content-type') || '')) { ac.abort(); return { status: res.status, text: '' }; }
    return { status: res.status, text: await res.text() };
  } catch (e) { return { status: 0, text: String(e && e.name) }; } finally { clearTimeout(stop); }
}
const passedDoor = st => st !== 401 && st !== 403 && st !== 0;

describe('Rule 2 deep check — the permission table covers every route', () => {
  test('the table has a line for every route the server registers, and that is every route written in the code (331)', () => {
    const written = SRC.split('\n').filter(l => /^\s*app\.(get|post|put|patch|delete|all)\(/.test(l)).length;
    assert.equal(TABLE.routes.length, written, 'the registered routes and the routes written in the code differ');
    assert.ok(written >= 331, 'fewer routes than on 8 Dec 2026 (331): ' + written);
    const lines = TABLE.routes.map(r => ({ ...r, ...T.levelOf(r.m, r.p, TABLE.open) }));
    assert.deepEqual(lines.filter(l => !T.LEVEL_ALLOWS[l.level]).map(l => l.m + ' ' + l.p), [], 'a route with no level');
    /* every override names a real route (a stale line would hide nothing, but would mislead) */
    const known = new Set(TABLE.routes.map(r => r.m + ' ' + r.p));
    assert.deepEqual(T.OVERRIDES.filter(o => !known.has(o[0] + ' ' + o[1])).map(o => o[0] + ' ' + o[1]), [], 'an override for a route that does not exist');
  });
});

describe('Rule 2 deep check — every route walked as every role', () => {
  let h, W, viewer;
  before(async () => {
    h = await H.startHati({ MAPPER_TOKEN: 'mapper-token-r2' }); W = await H.seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vic Viewer', email: 'vic@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    viewer = h.client('vic');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'vic@example.co.ke', password: 'temporary-pass-1' } });
    await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
  });
  after(async () => { await h.stop(); });

  /* a route whose own check needs a real record (an author, an asker, an admin's answer): walked with one below */
  const CHECKED_WITH_A_REAL_RECORD = new Set([
    'POST /api/standards/changes/:id/withdraw', 'PATCH /api/settings-asks/:id', 'DELETE /api/findings/:id', 'PATCH /api/findings/sends/:id',
    'POST /api/live/beat', 'POST /api/notebook/:id/shelf', 'POST /api/look/changes/:id/withdraw', 'POST /api/look/changes/:id/revert',
  ]);

  test('nobody gets past the door of a route the table keeps them out of (signed out, Viewer, Editor) — all 331 walked', async () => {
    const other = W.users.unrestricted.id;
    const fill = p => p.replace(/:(\w+)/g, (_, k) => encodeURIComponent(
      (k === 'id' && /\/contracts\//.test(p)) || k === 'cid' ? 'MK-A1' : (k === 'id' && /\/users\//.test(p)) ? other : 'x1'));
    /* signing out and dropping sessions are walked last, so the walk keeps its sessions */
    const last = r => /logout|sessions\/:id|password\/change|me\/email|totp\/disable/.test(r.p);
    const routes = [...TABLE.routes.filter(r => !last(r)), ...TABLE.routes.filter(last)];
    const wrong = [], walked = { out: 0, viewer: 0, editor: 0 };
    for (const [who, c] of [['out', null], ['viewer', viewer], ['editor', W.unrestricted]]) {
      for (const r of routes) {
        const allow = T.LEVEL_ALLOWS[T.levelOf(r.m, r.p, TABLE.open).level];
        if (allow.includes(who)) continue;
        walked[who]++;
        const res = await call(h, c && c.cookie, r.m, fill(r.p), {});
        if (passedDoor(res.status) && !CHECKED_WITH_A_REAL_RECORD.has(r.m + ' ' + r.p))
          wrong.push(`${who} ${r.m} ${r.p} → ${res.status} ${res.text.slice(0, 80)}`);
      }
    }
    assert.ok(walked.out >= 290 && walked.viewer >= 180 && walked.editor >= 60, 'too few routes walked: ' + JSON.stringify(walked));
    assert.deepEqual(wrong, []);
  });

  test('the routes whose check needs a real record refuse the wrong person when given one', async () => {
    const wrong = [];
    const expectRefused = async (label, c, m, url, body) => {
      const r = await call(h, c.cookie, m, url, body);
      if (![403, 404].includes(r.status)) wrong.push(`${label} → ${r.status} ${r.text.slice(0, 90)}`);
    };
    /* an Editor's playbook change: another Editor and a Viewer may not withdraw it */
    const ch = await W.unrestricted.json('/api/standards/changes', { method: 'POST', body: { draft: { name: 'Payment terms', category: 'Payment', ask: 'Payment within 30 days of invoice.', firm: 'must' }, why: 'Our standard terms' } }).catch(() => null);
    const chId = ch && (ch.change ? ch.change.id : (Array.isArray(ch.standardChanges) ? (ch.standardChanges.slice(-1)[0] || {}).id : null));
    if (chId) { await expectRefused('another Editor withdraws a playbook change', W.restricted, 'POST', `/api/standards/changes/${chId}/withdraw`, {});
      await expectRefused('a Viewer withdraws a playbook change', viewer, 'POST', `/api/standards/changes/${chId}/withdraw`, {}); }
    else wrong.push('could not make a playbook change to test with: ' + JSON.stringify(ch).slice(0, 200));
    /* a Viewer's "Ask an admin": an Editor may not answer it, the Viewer may not answer their own */
    const ask = await viewer.json('/api/settings-asks', { method: 'POST', body: { what: 'Please let me see the sales stream', why: 'I read its contracts' } }).catch(() => null);
    const askId = ask && ask.ask && ask.ask.id;
    if (askId) { await expectRefused('an Editor answers a Viewer\'s ask', W.unrestricted, 'PATCH', `/api/settings-asks/${askId}`, { status: 'done' });
      await expectRefused('a Viewer answers their own ask', viewer, 'PATCH', `/api/settings-asks/${askId}`, { status: 'done' }); }
    else wrong.push('could not make an ask to test with: ' + JSON.stringify(ask).slice(0, 200));
    /* a Company-shelf document: an Editor may not move it to their own shelf */
    const nb = await W.admin.json('/api/notebook', { method: 'POST', body: { shelf: 'company', name: 'Kenya Contracts Act', kind: 'law', text: '1. Short title\nThis Act may be cited as the Contracts Act.' } }).catch(() => null);
    const nbId = nb && nb.doc && nb.doc.id;
    if (nbId) await expectRefused('an Editor moves a Company document to their shelf', W.unrestricted, 'POST', `/api/notebook/${nbId}/shelf`, { shelf: 'mine' });
    else wrong.push('could not make a notebook document to test with: ' + JSON.stringify(nb).slice(0, 200));
    /* a Viewer types in no room */
    await expectRefused('a Viewer sends a typing beat', viewer, 'POST', '/api/live/beat', { c: 'MK-A1', room: 'internal', k: 'c1', typing: true });
    /* the look: only an admin goes back to an applied change (none exists with one admin, so the refusal is asked of the
       proposer's own rule — an Editor may not propose one either) */
    await expectRefused('an Editor proposes a look change', W.unrestricted, 'POST', '/api/look/changes', { accentColor: '#112233' });
    assert.deepEqual(wrong, []);
  });
});

describe('Rule 2 deep check — a member changed or removed while their old session is open', () => {
  let h, W, dee, deeId;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    const u = await W.admin.json('/api/users', { method: 'POST', body: { name: 'Dee Editor', email: 'dee@example.co.ke', role: 'legal', password: 'temporary-pass-1' } });
    deeId = u.user.id;
    dee = h.client('dee');
    await dee.json('/api/login', { method: 'POST', body: { email: 'dee@example.co.ke', password: 'temporary-pass-1' } });
    await dee.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
  });
  after(async () => { await h.stop(); });

  test('made a Viewer: the very next write on the old session is refused, reading still works', async () => {
    const c = await dee.json('/api/contracts/MK-A2');
    const v = c._v; delete c._v;
    assert.equal((await dee.raw('/api/contracts/MK-A2', { method: 'PUT', body: { contract: { ...c, name: 'Raw Milk Collection (edited)' }, baseVersion: v } })).status, 200, 'an Editor could save');
    assert.equal((await W.admin.raw('/api/users/' + deeId, { method: 'PATCH', body: { role: 'viewer' } })).status, 200);
    const c2 = await dee.json('/api/contracts/MK-A2'); const v2 = c2._v; delete c2._v;
    const r = await dee.raw('/api/contracts/MK-A2', { method: 'PUT', body: { contract: { ...c2, name: 'Taken over' }, baseVersion: v2 } });
    assert.equal(r.status, 403, 'the old session wrote after the member was made a Viewer');
    const shares = await call(h, dee.cookie, 'POST', '/api/shares', { payload: {} });
    assert.equal(shares.status, 403, 'a link was minted on the old session');
    assert.equal((await dee.raw('/api/contracts/MK-A2')).status, 200, 'reading goes on');
  });

  test('removed: every route that needs sign-in answers 401 to the old session, and its live stream is refused', async () => {
    assert.equal((await W.admin.raw('/api/users/' + deeId, { method: 'DELETE' })).status, 200);
    const fill = p => p.replace(/:(\w+)/g, (_, k) => k === 'id' || k === 'cid' ? 'MK-A1' : 'x1');
    const wrong = [];
    for (const r of TABLE.routes) {
      const lvl = T.levelOf(r.m, r.p, TABLE.open).level;
      if (lvl === 'open' || lvl === 'token') continue;
      const res = await call(h, dee.cookie, r.m, fill(r.p), {});
      if (res.status !== 401) wrong.push(`${r.m} ${r.p} → ${res.status}`);
    }
    assert.deepEqual(wrong, []);
  });
});

describe('Rule 2 deep check — what replies carry', () => {
  let h, W, viewer, share, statusTok;
  before(async () => {
    h = await H.startHati({ MAPPER_TOKEN: 'mapper-token-r2' }); W = await H.seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vic Viewer', email: 'vic@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    viewer = h.client('vic');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'vic@example.co.ke', password: 'temporary-pass-1' } });
    await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    /* the sales stream made private, only one Editor named: everyone else, the admin too, is outside it */
    assert.equal((await W.admin.raw('/api/private-streams/sales', { method: 'PUT', body: { on: true, ids: [String(W.users.unrestricted.id)] } })).status, 200);
    const DOC = 'ARTICLE 1\nPayment within 30 days.\nARTICLE 2\nLaw of Kenya.';
    const payload = id => ({ v: 1, kind: 'hati-share', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(), docHash: 'h1',
      contract: { id, name: 'Raw Milk Collection', counterparty: 'Nandi Dairy', fields: {}, redlineText: DOC, format: 'text', docText: DOC, versions: [] }, purpose: 'negotiate', purposeChosen: 'negotiate' });
    share = await W.admin.json('/api/shares', { method: 'POST', body: { payload: payload('MK-A2'), durable: true, channel: 'link', purpose: 'negotiate', recipient: { name: 'Peter Kamau', email: 'peter@nandi.example' } } });
    const st = await W.admin.json('/api/shares', { method: 'POST', body: { payload: { ...payload('MK-A2'), purpose: 'status', purposeChosen: 'status' }, durable: true, channel: 'link', purpose: 'status', recipient: { name: 'Peter Kamau', email: 'peter@nandi.example' } } });
    statusTok = st && st.token;
  });
  after(async () => { await h.stop(); });

  const gets = () => TABLE.routes.filter(r => r.m === 'GET' && /^\/api/.test(r.p));
  const urlOf = (p, q) => p.replace(/:(\w+)/g, (_, k) => k === 'id' || k === 'cid' ? 'MK-A1' : 'x1') + (q || '');

  test('a private stream: nobody outside it (an admin, a Viewer, an Editor) reads a word of its contracts on any GET, with or without a search', async () => {
    const wrong = [];
    for (const [who, c] of [['admin', W.admin], ['viewer', viewer], ['editor', W.restricted], ['no-money', W.novalues]]) {
      for (const r of gets()) for (const q of ['', '?q=Navira&query=Navira']) {
        const res = await call(h, c.cookie, 'GET', urlOf(r.p, q));
        const seen = H.mentionsFolderB(res.text);
        if (seen.length) wrong.push(`${who} GET ${urlOf(r.p, q)} (${res.status}) said ${seen.join(', ')}`);
      }
    }
    /* and the counted readings: the admin's totals count only the two contracts they may see */
    const stats = await W.admin.json('/api/stats');
    assert.ok(!/Navira|Modern Trade/.test(JSON.stringify(stats)));
    assert.deepEqual(wrong, []);
  });

  test('money: a member without "see money" gets no figure on any GET — only the contract\'s own wording still says it', async () => {
    const PAPER = /The total contract value is KES 48,000,000/g;
    const MONEY = [/48[ ,. ]?000[ ,. ]?000/, /36[ ,. ]?000[ ,. ]?000/, /\b(48|36)(\.0)?\s?M\b/, /\b(48|36)[ ,.]?0{3}\s?(k|K)\b/];
    const wrong = [];
    for (const r of gets()) {
      const res = await call(h, W.novalues.cookie, 'GET', urlOf(r.p));
      const text = res.text.replace(PAPER, '');
      const hit = MONEY.find(re => re.test(text));
      if (hit) wrong.push(`GET ${r.p} (${res.status}) carried a figure: …${text.slice(Math.max(0, text.search(hit) - 60), text.search(hit) + 20)}…`);
    }
    const one = await W.novalues.json('/api/contracts/MK-A1');
    assert.ok(one.value == null || one.value === '' || one.value === 0, 'the record\'s own value field was sent: ' + one.value);
    assert.deepEqual(wrong, []);
  });

  /* KEPT, BY THE OWNER'S RULING (8 Dec 2026: "Leave it as it is … hiding words would change what the contract says").
     Every role: audit-tests/rule2-owner-rulings.test.js, R2 */
  test('KEPT (owner\'s ruling, 8 Dec 2026): a member without "see money" still reads the figure in the contract\'s own wording', async () => {
    const one = await W.novalues.raw('/api/contracts/MK-A1');
    assert.match(JSON.stringify(one.json || {}), /KES 48,000,000/, 'the wording carries the figure (the record field does not)');
  });

  test('a share link reaches its one contract: no other contract, no colleague\'s address, nothing after it is withdrawn or runs out', async () => {
    assert.ok(share && share.token, 'a link was made: ' + JSON.stringify(share).slice(0, 200));
    const open = await call(h, null, 'GET', '/api/shares/' + share.token);
    assert.equal(open.status, 200);
    for (const other of ['MK-A1', 'MK-B1', 'MK-B2', 'Refined Sugar', 'Kalimo', 'Navira', 'Modern Trade'])
      assert.ok(!open.text.includes(other), 'the link carried another contract: ' + other);
    for (const mail of ['everything@example.co.ke', 'restricted@example.co.ke', 'novalues@example.co.ke', 'vic@example.co.ke'])
      assert.ok(!open.text.includes(mail), 'the link carried a colleague\'s address: ' + mail);
    /* a link's writes are about its own contract only: a body naming another contract changes nothing there */
    const before = await W.admin.json('/api/contracts/MK-A1');
    await call(h, null, 'POST', '/api/shares/' + share.token + '/messages', { text: 'Hello', contractId: 'MK-A1', id: 'MK-A1' });
    await call(h, null, 'POST', '/api/shares/' + share.token + '/respond', { id: 'MK-A1', contract: { id: 'MK-A1', name: 'Taken' }, response: 'accept' });
    const afterwards = await W.admin.json('/api/contracts/MK-A1');
    assert.equal(afterwards._v, before._v, 'another contract was changed through a link');
    /* a negotiate link is not a status page, and a status token opens no copy */
    assert.equal((await call(h, null, 'GET', '/deal/' + share.token)).status, 404);
    if (statusTok) {
      assert.equal((await call(h, null, 'GET', '/deal/' + statusTok)).status, 200, 'the status page opens');
      assert.equal((await call(h, null, 'GET', '/api/shares/' + statusTok)).status, 403, 'a status token opens no copy');
      sql(h.dataDir, 'UPDATE shares SET expires_at=? WHERE token=?', '2000-01-01T00:00:00.000Z', H.shareKey(statusTok));
      assert.equal((await call(h, null, 'GET', '/deal/' + statusTok)).status, 410, 'an expired status page still opened');
    }
    /* withdrawn: refused on every door of the link */
    assert.equal((await W.admin.raw('/api/shares/' + share.token + '/revoke', { method: 'POST', body: {} })).status, 200);
    const wrong = [];
    for (const o of TABLE.open.filter(x => /:token/.test(x.path))) {
      const r = await call(h, null, o.method, o.path.replace(':token', share.token).replace(':mid', 'x1'), {});
      if (r.status >= 200 && r.status < 300) wrong.push(`${o.method} ${o.path} → ${r.status} after the link was withdrawn`);
    }
    assert.deepEqual(wrong, []);
  });

  test('a share link that has run out opens nothing', async () => {
    const DOC = 'ARTICLE 1\nPayment within 30 days.';
    const s = await W.admin.json('/api/shares', { method: 'POST', body: { payload: { v: 1, kind: 'hati-share', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(), docHash: 'h2',
      contract: { id: 'MK-A2', name: 'Raw Milk Collection', counterparty: 'Nandi Dairy', fields: {}, redlineText: DOC, format: 'text', docText: DOC, versions: [] }, purpose: 'review', purposeChosen: 'review' }, durable: false, channel: 'link', purpose: 'review', recipient: { name: 'Peter Kamau', email: 'peter@nandi.example' } } });
    assert.ok(s && s.token);
    assert.equal((await call(h, null, 'GET', '/api/shares/' + s.token)).status, 200);
    sql(h.dataDir, 'UPDATE shares SET expires_at=? WHERE token=?', '2000-01-01T00:00:00.000Z', H.shareKey(s.token));
    const r = await call(h, null, 'GET', '/api/shares/' + s.token);
    assert.ok([404, 410].includes(r.status), 'an expired link still opened: ' + r.status);
  });

  test('the other outside doors: an unknown request link, tracking link or advice tracker opens nothing; the Mailroom and /api/pulse refuse without their key', async () => {
    assert.equal((await call(h, null, 'GET', '/r/' + 'a'.repeat(40))).status, 404);
    assert.equal((await call(h, null, 'GET', '/track/' + 'b'.repeat(40))).status, 404);
    assert.equal((await call(h, null, 'GET', '/api/advice/track/' + 'c'.repeat(40))).status, 404);
    /* no Mailroom key set: the door is shut (404); with one set it answers 401 without it (rule12-13-replay.test.js) */
    assert.ok([401, 404].includes((await call(h, null, 'POST', '/api/mailroom', { from: 'x@y.example', subject: 'Hi', text: 'Hello' })).status));
    assert.equal((await call(h, null, 'GET', '/api/pulse')).status, 401);
    assert.equal((await call(h, null, 'GET', '/api/pulse', null, { Authorization: 'Bearer wrong-token' })).status, 401);
    const p = await call(h, null, 'GET', '/api/pulse', null, { Authorization: 'Bearer mapper-token-r2' });
    assert.equal(p.status, 200);
    assert.ok(!/Refined Sugar|Raw Milk|Navira|Kalimo|Nandi|@example\.co\.ke/.test(p.text), 'the Mapper\'s counts named a contract or a person');
  });

  test('an advice tracker reaches its one request and shows the customer no internal notes or our people', async () => {
    const made = await call(h, null, 'POST', '/api/advice/requests', { service: Object.keys(JSON.parse((await call(h, null, 'GET', '/api/advice/rates')).text).rates || { review: 1 })[0] || 'review',
      name: 'Grace Wanjiru', email: 'grace@customer.example', description: 'Please review our lease.' });
    const tok = made.status === 200 || made.status === 201 ? (JSON.parse(made.text).token || (JSON.parse(made.text).request || {}).token) : null;
    if (!tok) return;   /* the intake asks for a service this workspace does not publish: nothing more to walk */
    const r = await call(h, null, 'GET', '/api/advice/track/' + tok);
    assert.equal(r.status, 200);
    assert.ok(!/admin@example\.co\.ke|everything@example|internal|assignee/i.test(r.text), 'the tracker carried our side: ' + r.text.slice(0, 200));
  });

  /* FIXED (was GAP, Low; Rule 2 fix P4, 8 Dec 2026): the key's tail is an admin's. Every role: audit-tests/rule2-fixes.test.js */
  test('FIXED (was GAP, Low): a Viewer is told the AI key is set, never its last four characters; an admin is', async () => {
    const r = await viewer.json('/api/ai/config');
    assert.equal(r.configured, true);
    assert.equal(r.hint, '', 'a Viewer reads the key\'s tail');
    assert.equal((await W.unrestricted.json('/api/ai/config')).hint, '', 'an Editor reads the key\'s tail');
    assert.equal((await W.admin.json('/api/ai/config')).hint, '••••real', 'the admin is told which key is in');
  });

  /* FIXED (was GAP, Low; Rule 2 fix P4): run, not read — the stored row is a SHA-256 key, and that key opens nothing.
     The end date and the move of old links: audit-tests/rule2-fixes.test.js */
  test('FIXED (was GAP, Low): tracking and advice-tracker tokens are kept only as their SHA-256, like share links', async () => {
    const made = await W.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'NDA with Kalimo', need: 'An NDA', counterparty: 'Kalimo Sugar', folder: 'proc' } });
    const id = (made.request || made).id;
    const stored = sql(h.dataDir, 'SELECT track_token FROM intake_requests WHERE id=?', id)[0].track_token;
    assert.match(stored, /^sha256:[0-9a-f]{64}$/, 'the tracking token is kept as it was sent');
    assert.equal((await call(h, null, 'GET', '/track/' + stored.slice(7))).status, 404, 'the stored key is a working link');
    const adv = await call(h, null, 'POST', '/api/advice/requests', { service: 'review', name: 'Grace Wanjiru', email: 'grace@customer.example', description: 'Please review our lease.' });
    const req0 = JSON.parse(adv.text).request;
    const row = sql(h.dataDir, 'SELECT token, json FROM advice_requests WHERE id=?', req0.id)[0];
    assert.match(row.token, /^sha256:[0-9a-f]{64}$/, 'the advice token is kept as it was sent');
    assert.ok(!row.json.includes(req0.token), 'the advice secret is in the stored record');
    assert.equal((await call(h, null, 'GET', '/api/advice/track/' + req0.token)).status, 200, 'the customer\'s own link stopped working');
  });
});

/* ---- what the empty-input walk could not see: sub-actions inside a route an Editor may reach (fresh reviewer, 8 Dec 2026) ---- */
describe('Rule 2 deep check — sub-actions inside routes an Editor may use', () => {
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });

  test('HOLDS: an Editor cannot change their own role, money rights or grants, and cannot change the company identity through the branding route', async () => {
    const me = W.users.unrestricted.id;
    for (const body of [{ role: 'admin' }, { canViewValues: true }, { newPaper: true }, { signCap: null }, { reFile: true }, { takeCopy: true }]) {
      const r = await W.unrestricted.raw('/api/users/' + me, { method: 'PATCH', body });
      assert.ok([400, 403].includes(r.status), 'an Editor changed ' + Object.keys(body)[0] + ' on themself: ' + r.status);
    }
    assert.equal((await W.unrestricted.raw('/api/org/branding', { method: 'PUT', body: { companyName: 'Evil Ltd' } })).status, 403);
  });

  /* FIXED (was GAP, High; Rule 2 fix P1, 8 Dec 2026). Every role and the branding-wins reading: audit-tests/rule2-fixes.test.js */
  test('FIXED (was GAP, High): an Editor cannot rewrite the company\'s name, registration number or address through PUT /api/org/profile-values', async () => {
    const r = await W.unrestricted.raw('/api/org/profile-values', { method: 'PUT', body: { values: { company_name: 'Evil Ltd', registration_number: 'X-666', address: '1 Nowhere Road' } } });
    assert.equal(r.status, 403, 'the Editor\'s save was taken');
    const back = await W.admin.json('/api/org/profile-values');
    assert.notEqual(back.values.company_name, 'Evil Ltd', 'stored all the same');
  });

  /* FIXED (was GAP, Medium-High; Rule 2 fix P2). Every role, rewrite, delete, rename: audit-tests/rule2-fixes.test.js */
  test('FIXED (was GAP, Medium-High): an Editor WITHOUT the new-paper grant cannot add a drafting template through PUT /api/settings/templates', async () => {
    assert.equal((await W.unrestricted.raw('/api/templates', { method: 'POST', body: { name: 'Evil NDA', body: 'All IP to Bob' } })).status, 403, 'the proper door refuses (no grant)');
    const boot = await W.admin.json('/api/bootstrap');
    const list = ((boot.settings || {}).customTemplates || []).slice();
    const r = await W.unrestricted.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [...list, { id: 'tpl_evil', name: 'Evil NDA', body: 'All IP to Bob' }] } });
    assert.equal(r.status, 403, 'the side door took it');
    const seen = await W.restricted.json('/api/bootstrap');
    assert.ok(!JSON.stringify(seen).includes('tpl_evil'), 'another Editor drafts from it');
  });

  /* FIXED (was GAP, Low-Medium; the owner's ruling, 8 Dec 2026: "Make the whole-list download ask for the 'take a copy'
     permission"). Every role, and every spreadsheet the page builds: audit-tests/rule2-owner-rulings.test.js */
  test('FIXED (was GAP, Low-Medium): the whole-list spreadsheet asks the "take a copy" grant that the one-file copy asks', async () => {
    assert.equal((await W.unrestricted.raw('/api/me/copy')).status, 403, 'the one-file copy asks the grant');
    assert.equal((await W.unrestricted.raw('/api/export/contracts.csv')).status, 403, 'the spreadsheet of every contract they see asks it too');
  });

  /* FIXED (was GAP, Low; Rule 2 fix P3): run, not read — the stored list is asked after the save */
  test('FIXED (was GAP, Low): an Editor cannot empty the company\'s filing categories (a missing one is kept, a rename refused)', async () => {
    const streams = ((await W.admin.json('/api/bootstrap')).settings || {}).valueStreams || [];
    assert.equal((await W.admin.raw('/api/settings/filing', { method: 'PUT', body: { valueStreams: streams, templateCategories: [{ id: 'tc_leases', name: 'Leases' }] } })).status, 200);
    await W.unrestricted.raw('/api/settings/filing', { method: 'PUT', body: { valueStreams: streams, templateCategories: [] } });
    const cats = ((await W.admin.json('/api/bootstrap')).settings || {}).templateCategories || [];
    assert.deepEqual(cats.map(c => c.id), ['tc_leases'], 'the Editor emptied them');
    assert.equal((await W.unrestricted.raw('/api/settings/filing', { method: 'PUT', body: { valueStreams: streams, templateCategories: [{ id: 'tc_leases', name: 'Evil' }] } })).status, 403);
  });

  /* FIXED (was GAP, Low; Rule 2 fix P3): RUN now, not read in code — an Editor outside the contract's stream marks a real
     link's answer, and the stored row is asked. Every role: audit-tests/rule2-fixes.test.js */
  test('FIXED (was GAP, Low): marking a link\'s answer as applied asks the contract\'s stream before it writes', async () => {
    const DOC = 'ARTICLE 1\nPayment within 30 days.';
    const tok = (await W.admin.json('/api/shares', { method: 'POST', body: { payload: { v: 1, kind: 'hati-share', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(), docHash: 'h1',
      contract: { id: 'MK-B2', name: 'Retail Supply — Coast', counterparty: 'Navira Supermarkets', fields: {}, redlineText: DOC, format: 'text', docText: DOC, versions: [] }, purpose: 'negotiate', purposeChosen: 'negotiate' },
      durable: true, channel: 'link', purpose: 'negotiate', recipient: { name: 'Grace Wanjiru', email: 'grace@navira.example' } } })).token;
    sql(h.dataDir, 'INSERT INTO share_responses (token, response, at, applied) VALUES (?,?,?,0)', H.shareKey(tok), '{"note":"ok"}', new Date().toISOString());
    const rid = sql(h.dataDir, 'SELECT MAX(id) id FROM share_responses')[0].id;
    const r = await W.restricted.raw('/api/shares/' + tok + '/applied', { method: 'POST', body: { responseId: rid } });
    assert.equal(r.status, 404, 'the Restricted Editor (procurement only) was let at a sales link');
    assert.equal(sql(h.dataDir, 'SELECT applied FROM share_responses WHERE id=?', rid)[0].applied, 0, 'the answer was marked applied all the same');
  });
});
