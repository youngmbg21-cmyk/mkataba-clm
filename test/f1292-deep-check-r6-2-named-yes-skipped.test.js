/* DEEP CHECK ROUND 6 — R6-2 (found and FIXED 29 Nov 2026, "Deep Check: fix round 6"). Run: node --test test/f1292-deep-check-r6-2-named-yes-skipped.test.js
   THE PROMISE: a person marked "approval before signing" (Settings › People: approver, always) does not sign until their
   approver says yes (js/signapproval.js saNeeds; server srvSignApprovalRefusal at every door that starts signing).
   THE FAULT: saNeeds finds the marked person only as the contract's owner or as a row of ours on the signing route. The
   signature itself is never asked whose it is. So the marked person signs a contract that has no route row for them —
   no route at all, or after taking their own row off it in an earlier save — and no approval is owed. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, mySig } = require('./f1292-deep-check-r6-steps');
let h, W;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  const me = await W.admin.json('/api/bootstrap');
  const adminId = me.me.id;
  const r = await W.admin.raw('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { overseerId: adminId, overseerOn: 'always' } });
  assert.equal(r.status, 200, 'the admin marks Unrestricted Legal: approval before signing, from the admin');
});
after(async () => { await h.stop(); });

test('R6-2 control: named on the route, the marked person cannot sign without the yes (passes today)', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signerPlan = [{ id: 'us1', party: 'internal', order: 1, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false },
    { id: 'th1', party: 'counterparty', order: 2, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false }];
  assert.equal((await put(W.unrestricted, c, v)).status, 200);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signatures = [mySig('Unrestricted Legal', 'everything@example.co.ke')];
  c.signerPlan[0].signed = true;
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 403, 'held for the approver');
});

test('R6-2 …nor by taking their own row off the route first', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signerPlan = [{ id: 'us9', party: 'internal', order: 1, name: 'Amina Otieno', email: 'admin@example.co.ke', signed: false },
    { id: 'th1', party: 'counterparty', order: 2, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false }];
  assert.equal((await put(W.unrestricted, c, v)).status, 200, 'their own row is taken off (nothing signed yet); the admin signs for us');
  [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signatures = [mySig('Unrestricted Legal', 'everything@example.co.ke')];
  const r = await put(W.unrestricted, c, v);
  [c] = await get(W.admin, 'MK-A2');
  assert.notEqual(r.status, 200, `the marked person signed with no approval asked (status now ${c.status}, signatures ${(c.signatures || []).length})`);
});
