/* DEEP CHECK ROUND 28 — FRESH EYES (separate reviewer, 30 Nov 2026) — Settings and people.
   Run: node --test --test-reporter=spec test/f1343-deep-check-fe-r28-settings-people.test.js

   Each test below was RED on origin/main before the fix (1fa687bba).
   R28-FE1  An account still on an admin's temporary password spent Jambo's allowance (chat, search, graph, the Board's
            analyst, plan, settings-why): the person the account names had not yet chosen their password.
   R28-FE2  The same account wrote the company's value streams and template list (PUT /api/settings/filing and
            /api/settings/templates ask templateManager, which never asked the password).
   R28-FE3  A removed member's open "Ask an admin" stayed open: in every admin's Needs you, mailed again every three
            days, and its answer mailed nobody.
   R28-FE4  An admin adding a member, changing a member's grants, their streams, clearing their two-step or sending
            the invitation again left no line on the company trail. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

const day = off => new Date(Date.now() + off * 864e5).toISOString().slice(0, 10);
async function trailText() {
  const r = await W.admin.raw(`/api/trail/export?from=${day(-1)}&to=${day(1)}&as=csv`);
  assert.equal(r.status, 200);
  return r.text;
}
/* a colleague whose password an admin has just reset: signed in on the temporary one, not yet changed */
async function onTemporary(email) {
  const made = await W.admin.json('/api/users', { method: 'POST', body: { name: 'Temp ' + email.split('@')[0], email, role: 'legal', password: 'temporary-pass-1' } });
  const c = h.client(email);
  await c.json('/api/login', { method: 'POST', body: { email, password: 'temporary-pass-1' } });
  return { c, id: made.user.id };
}

test('R28-FE1: on a temporary password, Jambo spends nothing', async () => {
  const { c } = await onTemporary('temp-ai@example.co.ke');
  const asks = [
    ['/api/ai/chat', { messages: [{ role: 'user', content: 'hello' }] }],
    ['/api/ai/chat/stream', { messages: [{ role: 'user', content: 'hello' }] }],
    ['/api/ai/search', { q: 'supply' }],
    ['/api/ai/graph', { q: 'by stream' }],
    ['/api/board/analyst', { q: 'how are we doing' }],
    ['/api/ai/plan', { q: 'plan my week' }],
    ['/api/ai/settings-why', { q: 'why' }],
  ];
  for (const [path, body] of asks) {
    const r = await c.raw(path, { method: 'POST', body });
    const j = r.json || {};
    assert.equal(r.status, 403, path + ' answered ' + r.status + ' on a temporary password');
    assert.equal(j.mustChangePassword, true, path + ' did not say why');
  }
});

test('R28-FE2: on a temporary password, the filing lists and the template list are not written', async () => {
  const { c } = await onTemporary('temp-filing@example.co.ke');
  const f = await c.raw('/api/settings/filing', { method: 'PUT', body: { valueStreams: [{ id: 'x1', name: 'Typed under a temp password' }], templateCategories: [] } });
  assert.equal(f.status, 403, 'value streams were written on a temporary password (' + f.status + ')');
  const t = await c.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [] } });
  assert.equal(t.status, 403, 'the template list was written on a temporary password (' + t.status + ')');
});

test('R28-FE3: removing a member closes their open "Ask an admin"', async () => {
  const email = 'asker@example.co.ke';
  const made = await W.admin.json('/api/users', { method: 'POST', body: { name: 'Asker Person', email, role: 'legal', password: 'temporary-pass-1' } });
  const c = h.client(email);
  await c.json('/api/login', { method: 'POST', body: { email, password: 'temporary-pass-1' } });
  await c.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
  const ask = await c.json('/api/settings-asks', { method: 'POST', body: { what: 'Turn on the review step', why: 'we need it', panel: 'review' } });
  assert.ok(ask.ask && ask.ask.id);
  const del = await W.admin.raw('/api/users/' + made.user.id, { method: 'DELETE' });
  assert.equal(del.status, 200);
  const dj = del.json || {};
  const asks = (await W.admin.json('/api/settings-asks')).asks || [];
  const still = asks.find(a => a.id === ask.ask.id && a.status === 'open');
  assert.ok(!still, 'the removed member\'s ask is still open for the admins to answer');
  assert.match(String(dj.handedOn || ''), /ask/i, 'the admin was not told the ask was closed');
});

test('R28-FE4: every people act an admin takes is a line on the trail', async () => {
  const made = await W.admin.json('/api/users', { method: 'POST', body: { name: 'Trail Person', email: 'trail@example.co.ke', role: 'legal', password: 'temporary-pass-1' } });
  const id = made.user.id;
  assert.equal((await W.admin.raw('/api/users/' + id, { method: 'PATCH', body: { signCap: 5000000, canViewValues: false } })).status, 200);
  assert.equal((await W.admin.raw('/api/settings/folder-access', { method: 'PUT', body: { userId: id, folders: ['proc'] } })).status, 200);
  assert.equal((await W.admin.raw('/api/users/' + id + '/invite', { method: 'POST' })).status, 200);
  const csv = await trailText();
  const lines = csv.split('\n').filter(l => l.includes('Trail Person'));
  assert.ok(lines.some(l => /Member added/.test(l)), 'adding a member left no trail line');
  assert.ok(lines.some(l => /Grants changed/.test(l) && /signing limit/i.test(l)), 'a grant changed left no trail line');
  assert.ok(lines.some(l => /Streams changed/.test(l)), 'a member\'s streams changed left no trail line');
  assert.ok(lines.some(l => /Invitation sent again/.test(l)), 'the invitation sent again left no trail line');
  assert.ok(!/temporary-pass-1/.test(csv), 'a password reached the trail');
});
