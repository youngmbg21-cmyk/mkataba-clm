/* FRESH EYES, ROUND 1 — R1-1 — Viewers and who may act (found 29 Nov 2026, FIXED 29 Nov 2026; red at the parent).
   Run: node --test --test-reporter=spec test/f1286-deep-check-fe-r1-self-grant-standards.test.js

   THE PROMISE: a per-person grant is set only by an admin (CLAUDE.md "PER-PERSON GRANTS (admin-only)";
   the route's own comment: "somebody who could tick their own box is not governed by the rule").
   THE FAULT: PATCH /api/users/:id lets a non-admin through when it is their OWN row and the body carries a
   title or a name — and the list of grants that must NOT ride along forgets `decideStandards` (hasStd).
   So an Editor sends { title, decideStandards: true } for themself, the tick is stored, and from then on
   they approve colleagues' changes to the Playbook. FAILS on today's code. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('control: an Editor cannot tick their own re-file grant (refused today)', async () => {
  const me = W.users.unrestricted.id;
  const r = await W.unrestricted.raw('/api/users/' + me, { method: 'PATCH', body: { title: 'Counsel', reFile: true } });
  assert.equal(r.status, 403);
});

test('an Editor cannot tick their own "decide standards" grant by sending it with their title (red before the fix)', async () => {
  const me = W.users.unrestricted.id;
  const r = await W.unrestricted.raw('/api/users/' + me, { method: 'PATCH', body: { title: 'Counsel', decideStandards: true } });
  assert.equal(r.status, 403, 'an Editor granted themself the right to decide Playbook changes');
});

test('…and so cannot then approve a colleague\'s change to the Playbook (red before the fix)', async () => {
  const me = W.users.unrestricted.id;
  await W.unrestricted.raw('/api/users/' + me, { method: 'PATCH', body: { title: 'Counsel', decideStandards: true } });
  const prop = await W.restricted.json('/api/standards/changes', { method: 'POST', body: {
    draft: { name: 'Fresh eyes topic', category: 'Fresh eyes topic', ask: 'We ask for thirty days.' }, why: 'test',
    baseLibrary: [], basePlaybook: {} } });
  assert.ok(prop && prop.change && prop.change.id, 'the colleague\'s proposal was stored: ' + JSON.stringify(prop).slice(0, 200));
  const d = await W.unrestricted.raw('/api/standards/changes/' + prop.change.id + '/decide', { method: 'POST', body: { yes: true } });
  assert.equal(d.status, 403, 'a self-granted Editor approved a change to the Playbook');
});
