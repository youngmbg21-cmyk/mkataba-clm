/* DEEP CHECK ROUND 8 — R8-4 (found and FIXED 29 Nov 2026, "Deep Check: fix round 8"). Run: node --test test/f1294-deep-check-r8-4-copies-receipt-page-word.test.js
   THE PROMISE: "sent" means sent — the executed copies go out when the last signature lands, and the receipt
   (c.distribution: who got it, delivered or not) is what the server did (the nine flow rules, 8).
   THE FAULT: the receipt is any save's to write. A save made before the last signature carrying a receipt that says
   "executed copy delivered" stops the server ever sending the copies (srvSendExecutedCopies returns on a stored
   fully:true), and the record shows them delivered to everyone; after the seal, a later-dated receipt replaces the
   server's own the same way. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('R8-4 the executed copies go when the last signature lands, whatever a save said before', async () => {
  const id = 'MK-R84';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  const fake = { at: '2099-01-01T00:00:00.000Z', triggeredBy: 'auto', fully: true,
    recipients: [{ name: 'Grace Njeri', email: 'grace@client.co.ke', party: 'counterparty', status: 'delivered' }] };
  assert.equal((await S.signOurs(W, id, { distribution: fake })).status, 200);
  await S.theySign(h, W, id);
  await S.wait(800);
  const [c] = await S.get(W.admin, id);
  assert.equal(c.status, 'Signed');
  const sent = S.outbox(h).filter(m => /Fully executed/.test(m.subject || '') && /Milk supply MK-R84/.test(m.subject || ''));
  assert.ok(sent.length > 0, `no executed copy went to anybody; the record says: ${JSON.stringify(c.distribution)}`);
});

test('R8-4b a save cannot write a later receipt over the server\'s own', async () => {
  const id = 'MK-R84';
  let [c, v] = await S.get(W.unrestricted, id);
  const before = JSON.stringify(c.distribution);
  c.distribution = { at: '2099-02-01T00:00:00.000Z', triggeredBy: 'manual', fully: true,
    recipients: [{ name: 'Grace Njeri', email: 'grace@client.co.ke', party: 'counterparty', status: 'delivered' }] };
  await S.put(W.unrestricted, c, v);
  [c] = await S.get(W.admin, id);
  assert.equal(JSON.stringify(c.distribution), before, 'the receipt now reads what the save said: ' + JSON.stringify(c.distribution));
});
