/* DEEP CHECK ROUND 7 — fresh eyes (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-fe-r7-signspot-fill-not-mine.test.js
   THE PROMISE: a mark placed on the paper (c.signSpots) is filled only by the signer it is placed for (the page:
   signSpotFill → signSpotIsMine), and once sealed it is "the marks it was sealed with".
   THE FAULT: the server asks nothing of a spot's fill — any editor's save writes an image (any string, an outside
   URL included) into Grace's spot and a colleague's, "by Grace Njeri"; it then paints on the paper as her mark
   and is frozen into the executed record. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, ours, grace, get, put, iso } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });

test('fe-r7 an editor cannot fill somebody else\'s place on the paper', async () => {
  const id = 'MK-R7M';
  await make(W, id, [ours(W, { order: 1 }), grace({ order: 2 })],
    { signSpots: [{ id: 'sp1', clauseId: 'c1', signerId: 'cp1' }, { id: 'sp2', clauseId: 'c2', signerId: 'us1' }] });
  let [c, v] = await get(W.novalues, id);
  c.signSpots = c.signSpots.map(s => ({ ...s, image: 'https://tracker.example.com/p.png', form: 'drawn', at: iso(), by: 'Grace Njeri' }));
  const r = await put(W.novalues, c, v);
  [c] = await get(W.admin, id);
  assert.notEqual(r.status, 200, 'stored: ' + JSON.stringify(c.signSpots.map(s => [s.signerId, s.image, s.by])));
});
