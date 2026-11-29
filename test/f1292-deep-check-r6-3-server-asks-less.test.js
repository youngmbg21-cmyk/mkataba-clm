/* DEEP CHECK ROUND 6 — R6-3 (found and FIXED 29 Nov 2026, "Deep Check: fix round 6"). Run: node --test test/f1292-deep-check-r6-3-server-asks-less.test.js
   THE PROMISE: signBlockers(c) is the ONE list before a signature, and Flow rule 5 says the check is on the server:
   nobody signs over an open negotiation, without signers named, or with the paper's blanks still owed.
   THE FAULT: PUT /api/contracts/:id asks a new signature of ours only the hold, the signing limit, the sign streams,
   the check before signing and the approvals. The negotiation (srvNegotiationOpen, asked at the handover and, for
   their asks, at the counterparty's door) is never asked of our own signature; nor is a signing route; nor the blanks.
   The page draws Sign grey for each; a save sent without the page signs and seals. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso, mySig } = require('./f1292-deep-check-r6-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R6-3 our signature is refused while a change in the negotiation is still open', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.redlineText = 'Article 1\n\nNandi Dairy delivers milk.\n\nArticle 2\n\nPayment within thirty days.'; c.format = 'text';
  c.negotiation = { round: 1, status: 'open' };
  c.changes = [{ id: 'chg1', clauseId: 'c2', kind: 'edit', status: 'pending', side: 'counterparty', by: 'Grace Njeri', at: iso(),
    before: 'Payment within thirty days.', after: 'Payment within ninety days.' }];
  c.signerPlan = [{ id: 'us1', party: 'internal', order: 1, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false }];
  const r0 = await put(W.unrestricted, c, v);
  assert.equal(r0.status, 200, 'a contract with their ask still open: ' + r0.status);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  assert.equal((c.changes || []).filter(x => x.status === 'pending').length, 1, 'the ask is stored as open');
  c.signatures = [mySig('Unrestricted Legal', 'everything@example.co.ke')];
  c.signerPlan[0].signed = true; c.signerPlan[0].at = iso();
  const r = await put(W.unrestricted, c, v);
  [c] = await get(W.admin, 'MK-A2');
  assert.notEqual(r.status, 200, `signed and ${c.status === 'Signed' ? 'SEALED' : 'stored'} with their ask still unanswered (status ${c.status})`);
});

test('R6-3 a route naming only our side is not a signing: one signature of ours does not seal the contract', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-B2');
  c.redlineText = 'Article 1\n\nNaivas lists the goods.'; c.format = 'text';
  c.signerPlan = [{ id: 'us2', party: 'internal', order: 1, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false }];
  const r0 = await put(W.unrestricted, c, v);
  assert.equal(r0.status, 200, 'route save: ' + r0.text);
  [c, v] = await get(W.unrestricted, 'MK-B2');
  c.signatures = [mySig('Unrestricted Legal', 'everything@example.co.ke')];
  c.signerPlan[0].signed = true; c.signerPlan[0].at = iso();
  const r = await put(W.unrestricted, c, v);
  [c] = await get(W.admin, 'MK-B2');
  assert.notEqual(c.status, 'Signed', `sealed as executed with only our signature — Naivas never signed (route save ${r0.status}, sign ${r.status})`);
});

test('R6-3 our signature is refused where nobody is named to sign (the page asks "Add signers" first)', async () => {
  const nc = { id: 'MK-960', name: 'Small supply', counterparty: 'Acme', folder: 'proc', value: 100000, valueType: 'standard', status: 'Under Review',
    redlineText: 'Article 1\n\nAcme supplies.', format: 'text', fields: {}, metadata: { value: 100000, currency: 'KES' }, audit: [], signatures: [] };
  const r0 = await put(W.unrestricted, nc, 0);
  assert.equal(r0.status, 200, 'new contract: ' + r0.text);
  let [c, v] = await get(W.unrestricted, 'MK-960');
  c.signatures = [mySig('Unrestricted Legal', 'everything@example.co.ke')];
  const r = await put(W.unrestricted, c, v);
  [c] = await get(W.admin, 'MK-960');
  assert.notEqual(r.status, 200, `signed with no signing route at all (status ${c.status})`);
});
