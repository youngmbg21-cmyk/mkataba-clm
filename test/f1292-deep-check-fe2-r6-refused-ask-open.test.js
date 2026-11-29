/* DEEP CHECK ROUND 6 — fresh eyes on the fixes (29 Nov 2026). Run: node --test test/f1292-deep-check-fe2-r6-refused-ask-open.test.js
   THE PROMISE (R6-3's fix): the server asks a signature of ours what signBlockers asks — nobody signs while the
   negotiation is unsettled. The page's list (negoSigningBlockers → negoAlignment) holds Sign over a REFUSED ask nobody
   has withdrawn ("a refused ask … is not agreement, and sealing over it records agreement where there is a live
   disagreement").
   THE HOLE: srvNegotiationOpen counts only pending / countered / status-less changes, so the save signs — and with
   both sides' signatures, seals — over their refused, unwithdrawn ask. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso, signOurs } = require('./f1292-deep-check-r6-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('fe2-r6 our signature is refused over their refused ask that was never withdrawn', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.redlineText = 'Article 1\n\nNandi Dairy delivers milk.\n\nArticle 2\n\nPayment within thirty days.'; c.format = 'text';
  c.negotiation = { round: 1, status: 'open' };
  c.changes = [{ id: 'chg1', clauseId: 'c2', kind: 'edit', status: 'rejected', side: 'counterparty', authorSide: 'counterparty',
    by: 'Grace Njeri', at: iso(), before: 'Payment within thirty days.', after: 'Payment within ninety days.' }];
  assert.equal((await put(W.unrestricted, c, v)).status, 200);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  signOurs(W, c);
  const r = await put(W.unrestricted, c, v);
  assert.notEqual(r.status, 200, 'signed with their refused ask still standing (never withdrawn)');
});
