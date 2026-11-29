/* DEEP CHECK ROUND 6 — fresh eyes on the fixes (29 Nov 2026). Run: node --test test/f1292-deep-check-fe2-r6-paste-unsent-draft.test.js
   A FAULT THE FIX CAUSES (R6-6): a pasted response code is meant to be asked what THEIR link asks. Their link refuses
   only over our asks it was SENT (srvSignOpenAsks reads the link's payload). The paste counts every pending change of
   ours — a draft still on our own desk, never sent — and refuses with "One of our asks is still waiting on their
   answer", which is not true: they have never seen it. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso } = require('./f1292-deep-check-r6-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('fe2-r6 their pasted signature is not refused over a draft of ours that never went to them', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.redlineText = 'Article 1\n\nNandi Dairy delivers milk.\n\nArticle 2\n\nPayment within thirty days.'; c.format = 'text';
  c.signerPlan = [{ id: 'th1', party: 'counterparty', order: 1, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false },
    { id: 'us1', party: 'internal', order: 2, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false }];
  c.negotiation = { round: 1, status: 'open' };
  c.changes = [{ id: 'chg9', clauseId: 'c2', kind: 'edit', status: 'pending', side: 'owner', authorSide: 'owner', by: 'Unrestricted Legal',
    at: iso(), before: 'Payment within thirty days.', after: 'Payment within fourteen days.' }];
  assert.equal((await put(W.unrestricted, c, v)).status, 200);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  const at = iso();
  c.signatures = [{ party: 'counterparty', name: 'Grace Njeri', email: 'grace@client.co.ke', at, method: 'otp-verified', form: 'typed', viaCode: true }];
  c.signerPlan[0].signed = true; c.signerPlan[0].at = at;
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 200, `refused: ${r.json && r.json.error}`);
});
