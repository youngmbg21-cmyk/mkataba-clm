/* DEEP CHECK ROUND 7 — fresh eyes (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-fe-r7-purposeless-link-signs.test.js
   THE PROMISE: only a signing link signs; a review (negotiation) link never carries a signature.
   THE FAULT: POST /api/shares still mints a link with NO purpose today (purp null). Every other route reads such a
   link as a negotiation link (sharePurposeOf → 'negotiate'), but respond refuses a signature only on an EXPLICIT
   'negotiate' — so a link minted now with no purpose skips every signing-link wall at the mint (binding, turn,
   approvals, 'they run the signing') and signs. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, mint, signOn, ours, grace, get } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });

test('fe-r7 a link minted today with no purpose cannot sign', async () => {
  const id = 'MK-R7P';
  await make(W, id, [grace({ order: 1 }), ours(W, { order: 2 })]);
  const link = await mint(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' }, null);
  assert.equal(link.status, 200, 'the link is minted: ' + link.text);
  const r = await signOn(h, link.json.token);
  const [c] = await get(W.admin, id);
  assert.notEqual(r.status, 200, 'a link that is not a signing link signed');
  assert.equal((c.signatures || []).length, 0, 'their signature was filed off a link with no purpose');
});
