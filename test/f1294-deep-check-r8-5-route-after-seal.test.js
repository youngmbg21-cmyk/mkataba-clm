/* DEEP CHECK ROUND 8 — R8-5 (found and FIXED 29 Nov 2026, "Deep Check: fix round 8"). Run: node --test test/f1294-deep-check-r8-5-route-after-seal.test.js
   THE PROMISE: an executed record is frozen — "Anything that alters WHAT WAS SIGNED is rejected" — and a signature
   given is taken away only by starting the signing again (R5-6), never on an executed record.
   THE FAULT: the signing route (signerPlan) is not on EXECUTED_IMMUTABLE, and the "lost a signed step" guard asks
   only a record not yet executed. A save on a sealed contract un-ticks both steps and swaps the mark kept on a step
   (the image of Grace's signature): stored. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('R8-5 a sealed contract\'s signing steps are not un-ticked or re-marked by a save', async () => {
  const id = 'MK-R85';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  assert.equal((await S.signOurs(W, id)).status, 200);
  await S.theySign(h, W, id);
  let [c, v] = await S.get(W.unrestricted, id);
  assert.equal(c.status, 'Signed');
  c.signerPlan = c.signerPlan.map(x => ({ ...x, signed: false, at: null, by: null, signature: x.party === 'counterparty' ? { form: 'typed', typedName: 'Someone Else' } : x.signature }));
  const r = await S.put(W.unrestricted, c, v);
  [c] = await S.get(W.admin, id);
  assert.notEqual(r.status, 200, 'stored on the sealed record: ' + JSON.stringify(c.signerPlan.map(x => [x.name, x.signed, x.signature && x.signature.typedName])));
});
