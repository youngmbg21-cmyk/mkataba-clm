/* DEEP CHECK ROUND 7 — R7-4 (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-r7-4-outside-route-old-link-signs.test.js
   THE PROMISE: where THEY run the signing, "a signing link is never issued" — the agreed words go as a Word file and
   nothing is signed on a HaTi link.
   THE FAULT: the mint refuses a NEW signing link on signRoute 'outside', but switching to 'outside' leaves a signing
   link already sent alive, and the respond route asks only a LIVE handover — so the old link signs on HaTi. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1293-deep-check-r7-steps');
let h, W;
before(async () => { h = await S.startHati(); W = await S.seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R7-4 a signing link sent before "they run the signing" was chosen signs nothing after it', async () => {
  const id = 'MK-R74';
  await S.create(W, S.base(id, [{ ...S.theirs, order: 1 }, { ...S.ours(W), order: 2 }]));
  const l = await S.mint(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(l.status, 200, l.text);
  let [c, v] = await S.get(W.unrestricted, id);
  c.signRoute = 'outside';
  assert.equal((await S.put(W.unrestricted, c, v)).status, 200, 'they run the signing now');
  const r = await S.signOn(h, l.json.token, 'grace@client.co.ke');
  [c] = await S.get(W.admin, id);
  assert.notEqual(r.status, 200, `signed on a HaTi link on a contract they sign elsewhere (${c.signatures.length} signature on record)`);
});
