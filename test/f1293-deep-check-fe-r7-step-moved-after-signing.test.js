/* DEEP CHECK ROUND 7 — fresh eyes (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-fe-r7-step-moved-after-signing.test.js
   THE PROMISE: the first signature shuts the route; changing who signs or in what order needs an admin's restart.
   THE FAULT: the lock compares each row's id, party, name, email, order and memberId — not its `step`, which is
   what the turn is read from (srvSignStep). After Grace signs, an editor moves Peter's step forward and Peter
   signs before our signatory, the route never restarted. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, mint, signOn, ours, grace, peter, get, put } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });

test('fe-r7 the order cannot be moved by `step` once somebody has signed', async () => {
  const id = 'MK-R7T';
  await make(W, id, [grace({ order: 1 }), ours(W, { order: 2 }), peter({ order: 3 })]);
  const lg = await mint(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  const lp = await mint(W, id, { name: 'Peter Mwangi', email: 'peter@client.co.ke' });
  assert.equal(lp.json.heldForTurn, true, 'Peter\'s link waits for his turn');
  assert.equal((await signOn(h, lg.json.token)).status, 200, 'Grace signs');
  let [c, v] = await get(W.unrestricted, id);
  c.signerPlan = c.signerPlan.map(x => x.id === 'cp2' ? { ...x, step: 1 } : x);
  const moved = await put(W.unrestricted, c, v);
  const r = await signOn(h, lp.json.token, 'peter@client.co.ke', 'Peter Mwangi');
  [c] = await get(W.admin, id);
  assert.equal(moved.status, 409, 'the order moved after the first signature with no restart');
  assert.notEqual(r.status, 200, 'Peter signed before our signatory: ' + JSON.stringify(c.signerPlan.map(x => [x.id, x.signed])));
});
