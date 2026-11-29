/* DEEP CHECK ROUND 4 — R4-8/R4-9, the fix's transport (29 Nov 2026).
   Run: node --test --test-reporter=spec test/f1289-deep-check-r4-rule-state-reaches-the-screen.test.js
   A reader without money rights is sent what the value DECIDES (srvValueRuleState → `_ruleState`): which value rules
   apply, whether the review applies by value, whether their own signing limit is passed — never the figure. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => {
  const approvalRules = [{ id: 'big', name: 'Above 50M', cond: { type: 'value', op: '>=', value: 50000000 }, approver: { role: 'admin' }, order: 1 }];
  h = await startHati(); W = await seedWorkspace(h, { approvalRules });
  await W.admin.json('/api/settings', { method: 'PUT', body: { approvalRules, signCap: { on: true }, reviewGate: { on: true, when: 'value', value: 60000000 } } });
  await W.admin.json('/api/users/' + W.users.novalues.id, { method: 'PATCH', body: { signCap: 1000 } });
});
after(async () => { await h.stop(); });

test('the record and the list carry the answers, never the figure', async () => {
  const r = await W.novalues.raw('/api/contracts/MK-B2');
  assert.deepEqual(r.json._ruleState, { rules: ['big'], review: true, cap: 'over' });
  assert.ok(!/78000000/.test(r.text), 'no figure');
  const a2 = await W.novalues.json('/api/contracts/MK-A2');
  assert.deepEqual(a2._ruleState.rules, [], '36M is under the rule');
  assert.equal(a2._ruleState.review, false);
  const l = await W.novalues.json('/api/contracts?limit=200');
  const row = (l.contracts || l.rows || l).find(c => c.id === 'MK-B2');
  assert.deepEqual(row._ruleState.rules, ['big']);
  const adm = await W.admin.json('/api/contracts/MK-B2');
  assert.equal(adm._ruleState, undefined, 'a reader with money measures it on their own screen');
});
