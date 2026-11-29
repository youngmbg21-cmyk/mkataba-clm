/* DEEP CHECK ROUND 7 — fresh eyes (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-fe-r7-durable-link-two-rows.test.js
   THE PROMISE: a signing link belongs to ONE signer row.
   THE FAULT: POST /api/shares takes `durable: true` on a signing link, and a durable link answers again and again;
   unbound, each answer is filed on whichever counterparty step is next. One link signs Grace's step and then
   Peter's, both times in Grace's name. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, mint, signOn, ours, grace, peter, get } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });

test('fe-r7 one signing link never signs two steps of the route', async () => {
  const id = 'MK-R7D';
  await make(W, id, [grace({ order: 1 }), peter({ order: 2 }), ours(W, { order: 3 })]);
  const link = await mint(W, id, { name: 'Grace Njeri' }, 'sign', { durable: true });
  assert.equal(link.status, 200, link.text);
  assert.equal((await signOn(h, link.json.token, 'grace@client.co.ke')).status, 200, 'Grace signs');
  const again = await signOn(h, link.json.token, 'peter@client.co.ke', 'Grace Njeri');
  const [c] = await get(W.admin, id);
  const p = c.signerPlan.find(x => x.id === 'cp2');
  assert.notEqual(again.status, 200, 'the same link signed a second time');
  assert.ok(!p.signed, `Peter's step was ticked by ${p.by} off Grace's link`);
});
