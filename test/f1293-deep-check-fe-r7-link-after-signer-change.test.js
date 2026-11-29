/* DEEP CHECK ROUND 7 — fresh eyes (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-fe-r7-link-after-signer-change.test.js
   THE PROMISE: a signing link belongs to ONE signer of the stored route; a link minted before the route changed
   signs nobody else's step (never re-filed on another row).
   THE FAULTS: (1) the signer editor keeps a row's id when the person on it is replaced (saveSignerPlan), and the
   bound link follows the ID — so Grace's link, minted before her row was given to Peter, signs Peter's step in
   Grace's name. (2) an unbound link (minted with no address) signs whichever counterparty row is next, so after
   the route moves to a new signer the old link files its holder's signature on the new signer's step. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, mint, signOn, ours, grace, peter, get, put } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });

test('fe-r7 a bound link minted for Grace does not sign after her row is given to Peter', async () => {
  const id = 'MK-R7S1';
  await make(W, id, [grace({ order: 1 }), ours(W, { order: 2 })]);
  const link = await mint(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(link.json.signerId, 'cp1', 'the link is bound to Grace\'s row');
  let [c, v] = await get(W.unrestricted, id);
  c.signerPlan = c.signerPlan.map(x => x.id === 'cp1' ? { ...x, name: 'Peter Mwangi', email: 'peter@client.co.ke' } : x);
  assert.equal((await put(W.unrestricted, c, v)).status, 200, 'nobody has signed: the route may change');
  const r = await signOn(h, link.json.token);
  [c] = await get(W.admin, id);
  const row = c.signerPlan.find(x => x.id === 'cp1');
  assert.notEqual(r.status, 200, 'Grace\'s old link signed');
  assert.ok(!row.signed, `Peter's step was ticked signed by ${row.by}`);
});

test('fe-r7 an unbound link minted before the route changed does not sign the new signer\'s step', async () => {
  const id = 'MK-R7S2';
  await make(W, id, [grace({ order: 1 }), ours(W, { order: 2 })]);
  const link = await mint(W, id, { name: 'Grace Njeri' });
  assert.equal(link.status, 200, link.text);
  let [c, v] = await get(W.unrestricted, id);
  c.signerPlan = [peter({ order: 1 }), ours(W, { order: 2 })];
  assert.equal((await put(W.unrestricted, c, v)).status, 200, 'nobody has signed: the route may change');
  const r = await signOn(h, link.json.token, 'peter@client.co.ke', 'Grace Njeri');
  [c] = await get(W.admin, id);
  const row = c.signerPlan.find(x => x.id === 'cp2');
  assert.notEqual(r.status, 200, 'the link minted for Grace signed after the route named Peter');
  assert.ok(!row.signed, `Peter's step was ticked signed by ${row.by}`);
});
