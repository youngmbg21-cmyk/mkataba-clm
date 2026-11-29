/* DEEP CHECK ROUND 7 — R7-3 (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-r7-3-link-with-no-purpose-signs.test.js
   THE PROMISE: a review link cannot sign. Every server reading of a link with no stored purpose calls it a review link
   (sharePurposeOf → 'negotiate'), and so do the mint's sign checks — none is asked of it.
   THE FAULT: POST /api/shares stores purpose NULL when neither the payload nor the body names one, and the respond
   route asks the RAW column (`String(s.purpose || '') === 'negotiate'`), so that "review" link signs. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1293-deep-check-r7-steps');
let h, W;
before(async () => { h = await S.startHati(); W = await S.seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R7-3 a link minted with no purpose (read as a review link) cannot sign', async () => {
  const id = 'MK-R73';
  await S.create(W, S.base(id, [{ ...S.theirs, order: 1 }, { ...S.ours(W), order: 2 }]));
  const l = await S.mint(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' }, null);
  assert.equal(l.status, 200, l.text);
  const r = await S.signOn(h, l.json.token, 'grace@client.co.ke');
  const [c] = await S.get(W.admin, id);
  assert.notEqual(r.status, 200, `a link the server calls a review link signed: ${c.signatures.length} signature(s), Grace's step ${c.signerPlan[0].signed ? 'ticked' : 'open'}`);
});
