/* FRESH EYES ON THE R7 FIXES (29 Nov 2026). Run: node --test test/f1293-deep-check-fe2-r7-restart-with-filled-spot.test.js
   THE PROMISE (R7-12 fix, srvSignSpotRefusal): only a mark PUT, CHANGED OR CLEARED by its own signer is asked.
   THE BREAK: Restart signing (signingRestart, js/approvals.js) mints fresh row ids, remaps every spot's signerId to
   the new id and CLEARS every drawn mark. The server reads the caller's seat off the STORED route (old ids) and
   compares it to the spot's NEW signerId, so any restart on a paper where a place was filled is refused — even
   by the very person whose mark it was. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, ours, grace, get, put, iso } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });
const IMG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

test('fe2-r7 restarting the signing with a filled place on the paper is not refused', async () => {
  const id = 'MK-FE2RS';
  await make(W, id, [ours(W, { order: 1 }), grace({ order: 2 })], { signSpots: [{ id: 'sp1', clauseId: 'c1', signerId: 'us1', kind: 'signature' }] });
  let [c, v] = await get(W.unrestricted, id);
  c.signSpots = c.signSpots.map(s => ({ ...s, image: IMG, form: 'draw', at: iso(), by: 'Unrestricted Legal' }));
  assert.equal((await put(W.unrestricted, c, v)).status, 200, 'my own place, filled by me');
  [c, v] = await get(W.unrestricted, id);
  /* signingRestart, as the page does it */
  const remap = {};
  c.signerPlan = c.signerPlan.map((s, i) => { const nid = 'sg_new' + i; remap[s.id] = nid; return { ...s, id: nid, order: i + 1, signed: false, at: null, by: null, signature: null }; });
  c.signatures = [];
  c.signSpots = c.signSpots.map(s => { const n = { ...s, signerId: remap[s.signerId] || s.signerId }; delete n.image; delete n.form; delete n.at; delete n.by; return n; });
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 200, 'the restart was refused: ' + r.text);
});
