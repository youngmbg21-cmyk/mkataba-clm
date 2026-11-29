/* DEEP CHECK ROUND 6 — fresh eyes (found 29 Nov 2026, not fixed). Run: node --test test/deep-check/fe-r6-foreign-law-dismissed.test.js
   THE PROMISE: the approval rule "foreign governing law" holds signing until its approver says yes.
   THE FAULT (R6-5's root, a second store): srvForeignLaw reads c.scan — the risk scan's findings and its `dismissed`
   list — and the save route takes c.scan as the page sends it. An editor dismisses (or deletes) the 't-law' finding in
   one ordinary save; the rule no longer matches either record of the next save, and that save signs. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, mySig } = require('./r6-steps');
const RULE = { id: 'law', name: 'Legal on foreign law', order: 1, cond: { type: 'foreignLaw' }, approver: { kind: 'role', role: 'admin' } };
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [RULE] }); });
after(async () => { await h.stop(); });
const scan = () => ({ at: new Date().toISOString(), findings: [{ id: 't-law', title: 'Governed by the laws of England', severity: 'high' }], dismissed: [] });

test('fe-r6 control: the foreign-law finding holds our signature (passes today)', async () => {
  let [c, v] = await get(W.admin, 'MK-A2'); c.scan = scan();
  assert.equal((await put(W.admin, c, v)).status, 200);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signatures = [mySig('Unrestricted Legal', 'everything@example.co.ke')];
  assert.equal((await put(W.unrestricted, c, v)).status, 403);
});
test('fe-r6 an editor cannot lift the foreign-law rule by dismissing the scan finding in a save', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.scan.dismissed = ['t-law'];
  assert.equal((await put(W.unrestricted, c, v)).status, 200, 'the dismissal is stored');
  [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signatures = [mySig('Unrestricted Legal', 'everything@example.co.ke')];
  const r = await put(W.unrestricted, c, v);
  const [s] = await get(W.admin, 'MK-A2');
  assert.notEqual(r.status, 200, `signed with the foreign-law step never approved (status now ${s.status})`);
});
