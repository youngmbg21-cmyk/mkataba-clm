/* DEEP CHECK ROUND 7 — fresh eyes (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-fe-r7-restart-old-link.test.js
   THE PROMISE: starting the signing again retires every outstanding link ("Any signing link already sent no longer
   works", signingRestart's own audit line).
   THE FAULT: the restart retires a link only by changing the row ids its BINDING points at. A link minted with no
   address is bound to nothing, so after an admin's restart it still signs — and is filed on the NEW route's step. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, mint, signOn, ours, grace, get, put } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });

test('fe-r7 a signing link sent before the restart signs nothing after it', async () => {
  const id = 'MK-R7R';
  await make(W, id, [grace({ order: 1 }), ours(W, { order: 2 })]);
  const old = await mint(W, id, { name: 'Grace Njeri' });
  const bound = await mint(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal((await signOn(h, bound.json.token)).status, 200, 'Grace signs on her bound link');
  let [c, v] = await get(W.admin, id);
  c.signatures = [];
  c.signerPlan = c.signerPlan.map((x, i) => ({ ...x, id: 'sg_new' + i, signed: false, at: null, by: null, signature: null }));
  assert.equal((await put(W.admin, c, v)).status, 200, 'an admin starts the signing again');
  const r = await signOn(h, old.json.token);
  [c] = await get(W.admin, id);
  assert.notEqual(r.status, 200, 'a link sent before the restart signed after it');
  assert.equal((c.signatures || []).length, 0, 'filed on the new route: ' + JSON.stringify(c.signerPlan.map(x => [x.id, x.signed, x.by])));
});
