/* FRESH EYES ON THE R7 FIXES (29 Nov 2026). Run: node --test test/f1293-deep-check-fe2-r7-address-added-kills-link.test.js
   THE PROMISE (R7-8): a signing link signs only while its step still names the person it was ISSUED TO.
   THE BREAK: signer_was is taken from the ROW, not from where the link went. Grace's step has no address, so the
   link goes to the address typed in the dialog (the dialog says "add one, or type the address below"). When the
   sender then puts that SAME address on Grace's step, the save retires her link (srvRetireSignLinks) and the respond
   route refuses it — though the step still names exactly the person it was sent to. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, mint, signOn, ours, grace, get, put } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });

test('fe2-r7 adding her own address to Grace\'s step leaves her link working', async () => {
  const id = 'MK-FE2AA';
  await make(W, id, [grace({ order: 1, email: '' }), ours(W, { order: 2 })]);
  const link = await mint(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(link.status, 200, link.text);
  assert.equal(link.json.signerId, 'cp1');
  let [c, v] = await get(W.unrestricted, id);
  c.signerPlan = c.signerPlan.map(x => x.id === 'cp1' ? { ...x, email: 'grace@client.co.ke' } : x);
  assert.equal((await put(W.unrestricted, c, v)).status, 200);
  const r = await signOn(h, link.json.token, 'grace@client.co.ke', 'Grace Njeri');
  assert.equal(r.status, 200, 'Grace\'s own link died when her own address was added to her step: ' + r.status + ' ' + r.text);
});
