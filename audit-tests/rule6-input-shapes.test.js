/* SECURITY ROUND 2 — RULE 6 (7 Dec 2026): DEFINE AND CHECK THE SHAPE OF ALL INCOMING DATA.
   Rule: every piece of incoming data (forms, uploads, webhooks, other systems) has a defined shape and is checked at
   the start, before any business logic runs. Proof: each incoming payload has a declared shape and a check that runs
   while the app is live; tests send missing, extra and wrong-type fields and get a 400. Fix needed: a schema check per
   route that refuses unknown and wrong-type fields with 400.

   What this file proves, against the REAL route table read off server/server.js (every app.post/put/patch/delete):
   6.1  every write route has a shape in BODY_SHAPES, and the table names no route that does not exist;
   6.2  ATTACK, every write route: an unknown field is refused 400 with a plain sentence, nothing done;
   6.3  ATTACK, every write route that takes a field: a value of the wrong kind is refused 400, never a 500;
   6.4  ATTACK, every write route that takes a text or a list: a huge one is refused 400;
   6.5  ATTACK, every write route: a body that is a list, not named fields, is refused 400;
   6.6  a crafted extra field — "role":"admin" and the like — is not stored: the person's own prefs, a guest's answer
        stamped as "verified", a nested __proto__;
   6.7  an open record (a contract's save) still has its top level checked; a normal save still works;
   6.8  missing fields still answer 400 in the route's own words (the route's check stands, unchanged);
   6.9  the refusal is said in Swedish too (srvMsg reads the four sentences). */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../test/helpers');

const SRV = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
const UNKNOWN = 'rule6NotAField';

/* the real route table: every write route the server registers */
const WRITE_ROUTES = [...SRV.matchAll(/^\s*app\.(post|put|patch|delete)\(\s*'([^']+)'/gm)].map(m => ({ method: m[1].toUpperCase(), path: m[2] }));
/* the shape table, read off the server's own source (null where there is none) */
function shapesOf(src) {
  const a = src.indexOf('const BODY_SHAPES = {');
  if (a < 0) return null;
  const b = src.indexOf('\n};\n', a);
  return (0, eval)('(' + src.slice(a + 'const BODY_SHAPES = '.length, b + 2) + ')');
}
const SHAPES = shapesOf(SRV);
const limitOf = name => { const m = new RegExp('\\b' + name + ' = (\\d+)').exec(SRV); return m ? Number(m[1]) : null; };
const STR_MAX = limitOf('SHAPE_STR_MAX'), ARR_MAX = limitOf('SHAPE_ARR_MAX');
const keyOf = r => r.method + ' ' + r.path;
const urlOf = p => p.replace(/:[A-Za-z]+/g, 'rule6-x');
const kindsOf = spec => String(typeof spec === 'object' ? (spec.$kind || 'obj') : spec).split('|');
/* a value no kind in the list takes */
function wrongFor(kinds) {
  if (kinds.includes('json') || kinds.includes('own')) return undefined;
  if (!kinds.includes('obj')) return { rule6: 'an object where none belongs' };
  if (!kinds.includes('arr')) return ['a list where none belongs'];
  if (!kinds.includes('num')) return 6;
  if (!kinds.includes('bool')) return true;
  return 'text';
}
async function probeAll(c, bodyFor) {
  const out = [];
  for (const r of WRITE_ROUTES) {
    const body = bodyFor(r);
    if (body === undefined) continue;
    const x = await c.raw(urlOf(r.path), { method: r.method, body });
    out.push({ key: keyOf(r), status: x.status, json: x.json || {}, text: x.text });
  }
  return out;
}
const said = rows => rows.slice(0, 12).map(r => `${r.key} → ${r.status} ${String(r.text).slice(0, 90)}`).join('\n  ');

describe('Rule 6 — every write route checks the shape of what it receives', () => {
  test('6.1 every write route of the real route table has a shape, and the table names no route that is not there', () => {
    assert.ok(WRITE_ROUTES.length > 200, 'the route table was read: ' + WRITE_ROUTES.length);
    assert.ok(SHAPES, `server/server.js defines no BODY_SHAPES: none of its ${WRITE_ROUTES.length} write routes has a declared shape`);
    const keys = new Set(WRITE_ROUTES.map(keyOf));
    const missing = [...keys].filter(k => !SHAPES[k]);
    const dead = Object.keys(SHAPES).filter(k => !keys.has(k));
    assert.deepEqual(missing, [], 'write routes without a shape');
    assert.deepEqual(dead, [], 'shapes for routes that do not exist');
    /* and the server refuses to start with either: the gate throws on a missing shape, the book check on a dead one */
    assert.match(SRV, /if \(!shape\) throw new Error\(`Rule 6: the write route/);
    assert.match(SRV, /BODY_SHAPES names write routes that do not exist/);
    /* an open record is the exception, and says why beside it */
    const open = Object.entries(SHAPES).filter(([, s]) => s.$open || Object.values(s).some(v => v && typeof v === 'object' && v.$open));
    for (const [k, s] of open) {
      const why = s.$open || Object.values(s).find(v => v && typeof v === 'object' && v.$open).$open;
      assert.ok(typeof why === 'string' && why.length > 40, k + ' is open and says why');
    }
    assert.deepEqual(open.map(([k]) => k).sort(), ['POST /api/mailroom', 'PUT /api/contracts/:id', 'PUT /api/settings'], 'only these take an open record');
  });

  test('6.1b the fields held for the owner (sent by an existing test, never read by the route) are named, and only shrink', () => {
    assert.ok(SHAPES, 'no shapes to read');
    assert.match(SRV, /HELD, WAITING FOR THE OWNER/, 'the held list says why beside it');
    const held = [];
    for (const [k, s] of Object.entries(SHAPES)) for (const f of Object.keys(s.$held || {})) held.push(k + ' ' + f);
    /* the list the owner is asked about (Rule 6 report): a field may leave it, never join it */
    const ASKED = ['PATCH /api/intake/:id email', 'PATCH /api/intake/:id to', 'POST /api/ai/breakdown point', 'POST /api/ai/chat q',
      'POST /api/board/feedback by_id', 'POST /api/board/feedback by_name', 'POST /api/clashes/seen keys', 'POST /api/contracts/:id/chase firm',
      'POST /api/contracts/:id/mention replyTo', 'POST /api/contracts/:id/sign-approval-notify id', 'POST /api/home/gifts value',
      'POST /api/me/email id', 'POST /api/settings-asks to', 'POST /api/shares recipient', 'POST /api/shares replyTo', 'POST /api/shares reply_to', 'POST /api/shares text',
      'POST /api/shares/:token/messages partyId', 'POST /api/shares/:token/otp email', 'POST /api/shares/:token/respond signature',
      'POST /api/shares/:token/respond signerId', 'POST /api/shares/:token/respond token', 'POST /api/templates blocks',
      'POST /api/templates/upload pageCount', 'POST /api/templates/upload sourceType', 'POST /api/users/:id/invite to', 'PUT /api/agents/:k/settings levelBy'];
    const joined = held.filter(x => !ASKED.includes(x));
    assert.deepEqual(joined, [], 'a field joined the held list');
    assert.ok(held.length <= ASKED.length);
  });
});

describe('Rule 6 — the attack, on every write route', () => {
  /* one fresh server per probe: each workspace starts with its own rate counts, so a route's limiter never answers
     before the check does */
  const runs = {};
  const fresh = async () => { const h = await H.startHati(); const W = await H.seedWorkspace(h, { approvalRules: [] }); return { h, W }; };
  after(async () => { for (const r of Object.values(runs)) await r.h.stop(); });

  test('6.2 ATTACK: an unknown field is refused 400 with a plain sentence on every write route', async () => {
    runs.unknown = await fresh();
    /* a route whose WHOLE body is an open record (6.1 names the two and why) takes a well-named field it does not
       know by design; it still refuses a key that is no field name at all, and the machinery keys (6.6c) */
    const topOpen = r => !!(SHAPES && SHAPES[keyOf(r)] && SHAPES[keyOf(r)].$open);
    const ODD = 'not a field name!';
    const rows = await probeAll(runs.unknown.W.admin, r => (topOpen(r) ? { [ODD]: 'x' } : { [UNKNOWN]: 'x' }));
    assert.equal(rows.length, WRITE_ROUTES.length);
    const want = k => (SHAPES && SHAPES[k] && SHAPES[k].$open ? ODD : UNKNOWN);
    const let_in = rows.filter(r => !(r.status === 400 && r.json.kind === 'shape' && r.json.field === want(r.key)));
    assert.equal(let_in.length, 0, `${let_in.length} of ${rows.length} write routes did not refuse an unknown field:\n  ${said(let_in)}`);
    for (const r of rows) assert.equal(r.json.error, `HaTi does not take “${want(r.key)}” here, so nothing was saved.`, r.key);
    assert.equal(rows.filter(r => want(r.key) === ODD).length, 2, 'only the two open books take a field they do not name');
  });

  test('6.3 ATTACK: a value of the wrong kind is refused 400 — never a 500 — on every write route that takes a field', async () => {
    assert.ok(SHAPES, 'no shapes to read');
    runs.kind = await fresh();
    const asked = {};
    const rows = await probeAll(runs.kind.W.admin, r => {
      const shape = SHAPES[keyOf(r)] || {};
      const f = Object.keys(shape).find(k => k[0] !== '$' && wrongFor(kindsOf(shape[k])) !== undefined);
      if (!f) return undefined;
      asked[keyOf(r)] = f;
      return { [f]: wrongFor(kindsOf(shape[f])) };
    });
    assert.ok(rows.length > 150, 'routes probed: ' + rows.length);
    const bad = rows.filter(r => !(r.status === 400 && r.json.kind === 'shape' && r.json.field === asked[r.key]));
    assert.equal(bad.length, 0, `${bad.length} of ${rows.length} routes took a wrong kind:\n  ${said(bad)}`);
    assert.equal(rows.filter(r => r.status >= 500).length, 0);
  });

  test('6.3b ATTACK: a field whose kind the route checks itself ("own") still answers a wrong kind with 400, never a 500', async () => {
    assert.ok(SHAPES, 'no shapes to read');
    const own = [];
    for (const r of WRITE_ROUTES) for (const [f, k] of Object.entries(SHAPES[keyOf(r)] || {})) if (f[0] !== '$' && kindsOf(k).includes('own')) own.push([r, f]);
    assert.ok(own.length >= 10, 'the own-checked fields: ' + own.length);
    const c = runs.kind.W.admin, bad = [];
    for (const [r, f] of own) {
      const x = await c.raw(urlOf(r.path), { method: r.method, body: { [f]: 6 } });
      if (x.status !== 400) bad.push(`${keyOf(r)} ${f} → ${x.status} ${String(x.text).slice(0, 80)}`);
    }
    assert.deepEqual(bad, [], 'every own-checked field refuses a wrong kind itself');
  });

  test('6.4 ATTACK: a text past SHAPE_STR_MAX or a list past SHAPE_ARR_MAX is refused 400 on every route that takes one', async () => {
    assert.ok(SHAPES && STR_MAX && ARR_MAX, 'the limits are named');
    runs.long = await fresh();
    const asked = {};
    const rows = await probeAll(runs.long.W.admin, r => {
      const shape = SHAPES[keyOf(r)] || {};
      const s = Object.keys(shape).find(k => k[0] !== '$' && kindsOf(shape[k]).includes('str') && !kindsOf(shape[k]).some(x => x === 'text' || x === 'json'));
      const a = Object.keys(shape).find(k => k[0] !== '$' && kindsOf(shape[k]).includes('arr') && !kindsOf(shape[k]).includes('json'));
      if (s) { asked[keyOf(r)] = s; return { [s]: 'x'.repeat(STR_MAX + 1) }; }
      if (a) { asked[keyOf(r)] = a; return { [a]: new Array(ARR_MAX + 1).fill(0) }; }
      return undefined;
    });
    assert.ok(rows.length > 150, 'routes probed: ' + rows.length);
    const bad = rows.filter(r => !(r.status === 400 && r.json.kind === 'shape' && r.json.field === asked[r.key] && /longer than HaTi takes/.test(r.json.error)));
    assert.equal(bad.length, 0, `${bad.length} of ${rows.length} routes took a huge value:\n  ${said(bad)}`);
  });

  test('6.5 ATTACK: a body that is a list, not named fields, is refused 400 on every write route', async () => {
    runs.list = await fresh();
    const rows = await probeAll(runs.list.W.admin, () => [{ role: 'admin' }]);
    const bad = rows.filter(r => !(r.status === 400 && r.json.kind === 'shape'));
    assert.equal(bad.length, 0, `${bad.length} of ${rows.length} routes took a list as their body:\n  ${said(bad)}`);
  });
});

describe('Rule 6 — what a crafted field used to do, and does not now', () => {
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });

  test('6.6a "role":"admin" in a person\'s own prefs is refused and never stored', async () => {
    const roleWas = (await W.unrestricted.json('/api/bootstrap')).me.role;
    const r = await W.unrestricted.raw('/api/me/prefs', { method: 'PUT', body: { jamboChips: true, role: 'admin' } });
    assert.equal(r.status, 400, r.text);
    assert.equal(r.json.field, 'role');
    const me = (await W.unrestricted.json('/api/bootstrap')).me;
    assert.notEqual(me.role, 'admin');
    assert.equal(me.role, roleWas);
    assert.ok(!('role' in (me.prefs || {})), 'nothing called role in their prefs');
    assert.notEqual((me.prefs || {}).jamboChips, true, 'and nothing else of that request was saved either');
    /* the same request without the extra field is taken */
    const ok = await W.unrestricted.raw('/api/me/prefs', { method: 'PUT', body: { jamboChips: true } });
    assert.equal(ok.status, 200, ok.text);
  });

  test('6.6b another angle, the guest: an answer that says it was verified, and from where, is refused', async () => {
    const share = await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', purpose: 'negotiate', purposeChosen: 'negotiate', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno',
        at: new Date().toISOString(), contract: { id: 'MK-A2', name: 'Raw Milk Collection', docText: 'Article 1\n\nWording.' } },
      channel: 'link', durable: true, purpose: 'negotiate', recipient: { name: 'Erik', email: 'erik@n.se' }, expiryDays: 7 } });
    const token = share.token || (share.share && share.share.token);
    assert.ok(token, 'a link: ' + JSON.stringify(share).slice(0, 200));
    const guest = h.client('guest');
    const forged = await guest.raw(`/api/shares/${token}/respond`, { method: 'POST', body: {
      kind: 'hati-response', id: 'MK-A2', action: 'accept', name: 'Them', verified: true, verifiedEmail: 'boss@them.example', ip: '1.2.3.4' } });
    assert.equal(forged.status, 400, forged.text);
    assert.equal(forged.json.field, 'verified');
    const plain = await guest.raw(`/api/shares/${token}/respond`, { method: 'POST', body: { kind: 'hati-response', id: 'MK-A2', action: 'accept', name: 'Them' } });
    assert.notEqual((plain.json || {}).kind, 'shape', 'their real answer is not refused for its shape: ' + plain.text);
    assert.ok(plain.status < 500, plain.text);
  });

  test('6.6c a key that reaches an object\'s machinery (__proto__, constructor) is refused at any depth', async () => {
    const r1 = await W.admin.raw('/api/me/items', { method: 'POST', body: JSON.parse('{"kind":"note","item":{"title":"x","__proto__":{"isAdmin":true}}}') });
    assert.equal(r1.status, 400, r1.text);
    assert.equal(r1.json.field, '__proto__');
    const r2 = await W.admin.raw('/api/me/items', { method: 'POST', body: { kind: 'note', item: { a: [{ constructor: { prototype: 1 } }] } } });
    assert.equal(r2.status, 400, r2.text);
  });

  test('6.7 an open record: a contract\'s save still checks its top level, and a normal save is taken', async () => {
    const full = await W.admin.json('/api/contracts/MK-A2');
    const v = full._v; delete full._v;
    const wrong = await W.admin.raw('/api/contracts/MK-A2', { method: 'PUT', body: { contract: { ...full, name: { evil: 1 } }, baseVersion: v } });
    assert.equal(wrong.status, 400, wrong.text);
    assert.equal(wrong.json.field, 'contract.name');
    const oddKey = await W.admin.raw('/api/contracts/MK-A2', { method: 'PUT', body: { contract: { ...full, 'not a name!': 1 }, baseVersion: v } });
    assert.equal(oddKey.status, 400, oddKey.text);
    const extra = await W.admin.raw('/api/contracts/MK-A2', { method: 'PUT', body: { contract: full, baseVersion: v, role: 'admin' } });
    assert.equal(extra.status, 400, extra.text);
    assert.equal(extra.json.field, 'role');
    const ok = await W.admin.raw('/api/contracts/MK-A2', { method: 'PUT', body: { contract: { ...full, name: full.name + ' (r6)' }, baseVersion: v } });
    assert.equal(ok.status, 200, ok.text);
  });

  test('6.8 a missing field still answers 400 in the route\'s own words', async () => {
    const a = await W.admin.raw('/api/users', { method: 'POST', body: {} });
    assert.equal(a.status, 400); assert.notEqual(a.json.kind, 'shape');
    const b = await W.admin.raw('/api/intake', { method: 'POST', body: { title: 'Only a title' } });
    assert.equal(b.status, 400); assert.notEqual(b.json.kind, 'shape');
    const c = await W.admin.raw('/api/settings/fx-rates', { method: 'PUT', body: {} });
    assert.equal(c.status, 400); assert.notEqual(c.json.kind, 'shape');
  });

  test('6.9 the four refusals are read back in the reader\'s language (srvMsg, both books)', () => {
    const I = require('../js/i18n.js');
    const was = global.currentUser;
    try {
      global.currentUser = () => ({ lang: 'sv' });
      assert.equal(I.srvMsg(`HaTi does not take “${UNKNOWN}” here, so nothing was saved.`), `HaTi tar inte emot ”${UNKNOWN}” här, så inget sparades.`);
      assert.equal(I.srvMsg('“note” is not the right kind of value here, so nothing was saved.'), '”note” är inte rätt sorts värde här, så inget sparades.');
      assert.equal(I.srvMsg('“note” is longer than HaTi takes here, so nothing was saved.'), '”note” är längre än HaTi tar emot här, så inget sparades.');
      assert.equal(I.srvMsg('HaTi could not read this request: it should be a set of named fields.'), 'HaTi kunde inte läsa den här begäran: den ska vara en uppsättning namngivna fält.');
    } finally { global.currentUser = was; }
  });
});
