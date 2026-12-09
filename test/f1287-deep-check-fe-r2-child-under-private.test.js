/* DEEP CHECK ROUND 2, FRESH EYES — R2-9 (found 29 Nov 2026; red on today's code). Run: node --test --test-reporter=spec test/f1287-deep-check-fe-r2-child-under-private.test.js
   FRESH EYES — creating a contract filed UNDER another skips every parent
   check (the creation case is not caught), so a member who cannot see MK-B1
   (private stream, or simply another stream) can file a child under it. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, fixtureContract } = require('./helpers');
let h, W;
before(async () => {
  h = await startHati();
  W = await seedWorkspace(h, { approvalRules: [] });
  const r = await W.admin.raw('/api/private-streams/sales', { method: 'PUT', body: { on: true, ids: [String(W.users.unrestricted.id)] } });
  assert.equal(r.status, 200, r.text);
});
after(async () => { await h.stop(); });

test('a restricted member cannot file a new contract under a private contract they cannot see', async () => {
  const c = { ...fixtureContract('MK-X9', 'Amendment 1', 'Navira Supermarkets', 'proc', 0, 'Draft'), parentId: 'MK-B1', relation: 'amendment' };
  const r = await W.restricted.raw('/api/contracts/MK-X9', { method: 'PUT', body: { contract: c, baseVersion: 0 } });
  // the same request on an EXISTING contract answers 404 "does not exist, or is not one you can see"
  assert.notEqual(r.status, 200, 'saved: MK-X9 is now filed under the private MK-B1');
});

test('a new contract may even name a parent that does not exist (no parent check at all on creation)', async () => {
  const mk = (id, parent) => ({ ...fixtureContract(id, 'probe', '', 'proc', 0, 'Draft'), parentId: parent, relation: 'amendment' });
  const ghost = await W.restricted.raw('/api/contracts/MK-P1', { method: 'PUT', body: { contract: mk('MK-P1', 'MK-NOPE'), baseVersion: 0 } });
  assert.notEqual(ghost.status, 200, 'a child of an id that does not exist is saved too (status ' + ghost.status + ')');
});
