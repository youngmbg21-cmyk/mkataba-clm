/* DEEP CHECK ROUND 4 — R4 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-r4-signcap-refusal-says-the-value.test.js
   THE PROMISE: a person without money rights is never told a contract's amount, by any road.
   THE FAULT: PUT /api/contracts/:id refuses a capped signer with "This contract is 78000000 and your
   signing limit is 1000" and a `contractValue` key — to a signer who may not see money. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('the signing-limit refusal to a reader without money names no amount', async () => {
  await W.admin.json('/api/settings', { method: 'PUT', body: { signCap: { on: true }, approvalRules: [] } });
  await W.admin.json('/api/users/' + W.users.novalues.id, { method: 'PATCH', body: { signCap: 1000 } });
  const full = await W.novalues.json('/api/contracts/MK-B2');
  assert.equal(full.value, undefined, 'control: the record they read carries no value');
  const baseVersion = full._v; delete full._v;
  full.signatures = [{ party: 'internal-planned', name: 'No Values Legal', email: 'novalues@example.co.ke',
    at: new Date().toISOString(), method: 'session-authenticated', form: 'typed' }];
  const r = await W.novalues.raw('/api/contracts/MK-B2', { method: 'PUT', body: { contract: full, baseVersion } });
  assert.equal(r.status, 403, 'control: the limit refuses');
  assert.ok(!/78[,. ]?000[,. ]?000/.test(r.text), 'the refusal told a reader without money rights the amount: ' + r.text.slice(0, 220));
});
