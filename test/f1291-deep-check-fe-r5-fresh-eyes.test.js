/* DEEP CHECK ROUND 5 — fresh eyes' own findings (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 5"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1291-deep-check-fe-r5-fresh-eyes.test.js
   R5-13: a NEW contract stored already Signed, with the maker's own signature, past an open approval rule — every check that
          reads the stored record runs only `if (prev)` (same root as R5-5).
   R5-14: a value sent as text with commas ('36,000,000') reads as NaN: the approval rule never matches and the signing limit
          sees no money passing (srvRuleMatches, moneyPasses), so both let the signature through.
   R5-15: a hold's own record (who, when, why) is rewritten by an editor without the hold grant — the guard asks only whether a
          hold exists (was !== now).
   R5-16: POST /api/password/change answers wrong guesses at the current password for ever (no limit, no count). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso } = require('./f1291-deep-check-r5-steps');
const RULE = { id: 'big', name: 'Finance director', order: 1, cond: { type: 'value', op: '>=', value: 1000000 }, approver: { role: 'admin' } };
const mySig = () => [{ party: 'internal', name: 'Unrestricted Legal', email: 'everything@example.co.ke', at: iso(), method: 'session-authenticated', form: 'typed' }];
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [RULE] }); });
after(async () => { await h.stop(); });

test('R5-13 a new contract cannot be born Signed past an open approval rule', async () => {
  const nc = { id: 'MK-970', name: 'Born signed', counterparty: 'Acme', folder: 'proc', value: 36000000, valueType: 'standard', status: 'Signed',
    template: 'RM', fields: {}, metadata: { value: 36000000, currency: 'KES' }, audit: [], signatures: mySig() };
  assert.notEqual((await put(W.unrestricted, nc, 0)).status, 200, 'born Signed with the approval step never given');
});

test('R5-14 a value written "36,000,000" does not switch off the approval rule', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.value = '36,000,000';
  const r1 = await put(W.unrestricted, c, v);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signatures = mySig();
  const r2 = await put(W.unrestricted, c, v);
  assert.ok(r1.status !== 200 || r2.status !== 200, 'signed past "value ≥ 1,000,000 needs an admin" by writing the amount with commas');
});

test('R5-15 an editor without the hold grant cannot rewrite a hold', async () => {
  let [c, v] = await get(W.admin, 'MK-B2');
  c.hold = { at: iso(), by: 'Amina Otieno', reason: 'Dispute with Navira' };
  assert.equal((await put(W.admin, c, v)).status, 200, 'setup: the admin holds it');
  [c, v] = await get(W.unrestricted, 'MK-B2');
  c.hold = { at: '2020-01-01T00:00:00.000Z', by: 'Unrestricted Legal', reason: 'nothing to see' };
  assert.equal((await put(W.unrestricted, c, v)).status, 403, 'the hold\'s who, when and why were rewritten');
});

test('R5-16 guesses at the current password are limited', async () => {
  let last = 0;
  for (let i = 0; i < 25; i++) last = (await W.unrestricted.raw('/api/password/change', { method: 'POST', body: { current: 'wrong-' + i, password: 'brand-new-pass-77' } })).status;
  assert.equal(last, 429, '25 wrong guesses, still answered');
});
