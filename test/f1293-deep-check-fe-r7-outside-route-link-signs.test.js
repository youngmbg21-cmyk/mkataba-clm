/* DEEP CHECK ROUND 7 — fresh eyes (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-fe-r7-outside-route-link-signs.test.js
   THE PROMISE: where THEY run the signing (signRoute 'outside') there is no HaTi signing link.
   THE FAULT: only the MINT asks it. A signing link issued before the route was switched to 'outside' still signs
   on HaTi: respond asks the handover, never the route. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, mint, signOn, ours, grace, get, put } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });

test('fe-r7 a signing link minted before "they run the signing" signs nothing afterwards', async () => {
  const id = 'MK-R7X';
  await make(W, id, [grace({ order: 1 }), ours(W, { order: 2 })]);
  const link = await mint(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(link.status, 200, link.text);
  let [c, v] = await get(W.unrestricted, id);
  c.signRoute = 'outside';
  assert.equal((await put(W.unrestricted, c, v)).status, 200, 'the route is switched to theirs');
  const r = await signOn(h, link.json.token);
  [c] = await get(W.admin, id);
  assert.notEqual(r.status, 200, 'a HaTi signing link signed a contract whose signing they run');
  assert.equal((c.signatures || []).length, 0);
});
