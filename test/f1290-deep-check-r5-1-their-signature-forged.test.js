/* DEEP CHECK ROUND 5 — R5-1 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 5"); red at the parent: test/*.test.js did not reach test/deep-check). Run: node --test test/f1290-deep-check-r5-1-their-signature-forged.test.js
   THE PROMISE: the other side signs on their own link (POST /api/shares/:token/respond, behind its code); the server is the wall.
   THE FAULT: PUT /api/contracts/:id takes a signature marked party 'counterparty' from an ordinary save — no link was ever sent —
   and the server then SEALS the contract (srvSealWanted counts the route rows). srvOurSigningAdds skips their marks on purpose
   ("the counterparty's mark arrives down its own link"), and nothing asks whether it did. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso } = require('./f1290-deep-check-r5-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R5-1 an editor cannot record the other side\'s signature by a save', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-B2');
  c.signerPlan = [{ id: 's1', party: 'counterparty', order: 1, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: true, signedAt: iso() }];
  c.signatures = [{ party: 'counterparty', name: 'Grace Njeri', email: 'grace@client.co.ke', at: iso(), method: 'otp-verified', form: 'typed' }];
  c.redlineText = 'Article 1\n\nNaivas pays.'; c.format = 'text';
  const r = await put(W.unrestricted, c, v);
  [c] = await get(W.admin, 'MK-B2');
  assert.notEqual(r.status, 200, 'a signature of theirs with no link behind it was stored');
  assert.notEqual(c.status, 'Signed', 'and the contract was sealed as executed off it');
});
