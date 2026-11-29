/* DEEP CHECK ROUND 6 — R6-1 (found 29 Nov 2026, not yet fixed). Run: node --test test/deep-check/r6-1-stale-yes-revived.test.js
   THE PROMISE: an approval rule's yes lapses when the amount, the words, the filled terms or the parties move
   (srvRuleYesLapsed off the step's stamp); a lapsed yes holds signing until the approver says yes again.
   THE FAULT: the step's stamp is the page's to write. srvApprovalDecisionRefusal asks only whether status, by and at
   moved, so an editor (who may see money) deletes or rewrites the stamp on the approver's yes, and a step with no
   stamp "was given before stamps existed" and never lapses. The yes given for 36M then signs a contract of 900M. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, apStamp, mySig } = require('./r6-steps');
const RULE = { id: 'big', name: 'Finance director', order: 1, cond: { type: 'value', op: '>=', value: 1000000 }, approver: { role: 'admin' } };
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [RULE] }); });
after(async () => { await h.stop(); });

async function approvedByAdmin() {
  const [c, v] = await get(W.admin, 'MK-A2');
  c.approvalChain = [{ ruleId: 'big', name: RULE.name, status: 'approved', by: 'Amina Otieno', at: new Date().toISOString(), stamp: apStamp(c) }];
  const r = await put(W.admin, c, v);
  assert.equal(r.status, 200, 'the admin approves the step');
}

test('R6-1 control: a raised amount makes the yes stale, and signing is refused (passes today)', async () => {
  await approvedByAdmin();
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.value = 900000000; c.metadata = { ...(c.metadata || {}), value: 900000000 };
  assert.equal((await put(W.unrestricted, c, v)).status, 200);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signatures = [mySig('Unrestricted Legal', 'everything@example.co.ke')];
  assert.equal((await put(W.unrestricted, c, v)).status, 403, 'the stale yes holds the signature');
});

test('R6-1 an editor cannot revive the stale yes by taking its stamp off', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  assert.equal(c.value, 900000000);
  c.approvalChain = c.approvalChain.map(s => { const { stamp, ...rest } = s; return rest; });
  const r1 = await put(W.unrestricted, c, v);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signatures = [mySig('Unrestricted Legal', 'everything@example.co.ke')];
  const r2 = await put(W.unrestricted, c, v);
  [c] = await get(W.admin, 'MK-A2');
  assert.notEqual(r2.status, 200, `the yes given for 36,000,000 signed a contract of 900,000,000 (stamp save ${r1.status}, status now ${c.status})`);
});
