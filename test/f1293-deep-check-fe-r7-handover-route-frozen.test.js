/* DEEP CHECK ROUND 7 — fresh eyes (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-fe-r7-handover-route-frozen.test.js
   THE PROMISE: after the handover (POST /api/contracts/:id/handover) the words, the value AND THE ROUTE are frozen.
   THE FAULT: the PUT guard freezes HANDOVER_FROZEN + signRoute (words, value) but not signerPlan: who signs is
   changed while the paper is out with them, with no reopen. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, ours, grace, get, put, iso } = require('./f1293-deep-check-fe-r7-steps');
const { mkDocx, para } = require('./docxfix');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });
const AG = ['SUPPLY', '1. Nandi Dairy delivers milk.', '2. Payment within thirty days.'];

test('fe-r7 the signing route cannot change while the paper is handed over', async () => {
  const id = 'MK-R7H';
  await make(W, id, [ours(W, { order: 1 }), grace({ order: 2 })], { signRoute: 'outside', redlineText: AG.join('\n') });
  const hand = await W.unrestricted.raw('/api/contracts/' + id + '/handover', { method: 'POST', body: { act: 'hand',
    how: { kind: 'email', at: iso().slice(0, 10) }, channel: 'download', to: { name: '', email: '' }, note: '', agreedHash: 'h',
    agreedWords: 12, version: 1, signatoryId: 'us1', file: { filename: id + '-agreed.docx', content: Buffer.from(mkDocx(AG.map(l => para(l)).join(''))).toString('base64') } } });
  assert.equal(hand.status, 200, 'handed over: ' + hand.text);
  const [c, v] = await get(W.unrestricted, id);
  c.signerPlan = c.signerPlan.map(x => x.id === 'cp1' ? { ...x, name: 'Peter Mwangi', email: 'peter@client.co.ke' } : x)
    .concat([{ id: 'us2', party: 'internal', order: 3, memberId: W.users.novalues.id, name: 'No Values Legal', email: 'novalues@example.co.ke', signed: false }]);
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 409, 'the route moved while the paper is out with them: ' + r.text);
});
