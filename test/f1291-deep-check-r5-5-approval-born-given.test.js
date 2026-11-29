/* DEEP CHECK ROUND 5 — R5-5 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 5"); red at the parent: test/*.test.js did not reach test/deep-check). Run: node --test test/f1291-deep-check-r5-5-approval-born-given.test.js
   THE PROMISE: an approval step is decided by the approver its rule names, in their own name (srvApprovalDecisionRefusal).
   THE FAULT: that check runs only `if (prev)` — on a contract that already exists. A NEW contract is stored carrying the
   admin's "approved" (no stamp, so it never lapses: srvRuleYesLapsed), and the editor then signs past the rule. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso } = require('./f1291-deep-check-r5-steps');
const RULE = { id: 'big', name: 'Finance director', order: 1, cond: { type: 'value', op: '>=', value: 1000000 }, approver: { role: 'admin' } };
const yes = () => [{ ruleId: 'big', status: 'approved', by: 'Amina Otieno', at: iso() }];
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [RULE] }); });
after(async () => { await h.stop(); });

test('R5-5 control: on an existing contract the editor cannot write the admin\'s yes (passes today)', async () => {
  const [c, v] = await get(W.unrestricted, 'MK-A2'); c.approvalChain = yes();
  assert.equal((await put(W.unrestricted, c, v)).status, 403);
});

test('R5-5 …nor on a new one, and cannot sign past the rule', async () => {
  const nc = { id: 'MK-950', name: 'New big', counterparty: 'Acme', folder: 'proc', value: 50000000, valueType: 'standard', status: 'Under Review',
    template: 'RM', fields: {}, metadata: { value: 50000000, currency: 'KES' }, audit: [], signatures: [], approvalChain: yes() };
  const r1 = await put(W.unrestricted, nc, 0);
  let signed = 0;
  if (r1.status === 200) {
    const [c, v] = await get(W.unrestricted, 'MK-950');
    c.signatures = [{ party: 'internal', name: 'Unrestricted Legal', email: 'everything@example.co.ke', at: iso(), method: 'session-authenticated', form: 'typed' }];
    signed = (await put(W.unrestricted, c, v)).status;
  }
  assert.notEqual(r1.status, 200, 'a new contract was stored with the admin\'s yes written by an editor');
  assert.notEqual(signed, 200, 'and it was then signed past the approval rule');
});
