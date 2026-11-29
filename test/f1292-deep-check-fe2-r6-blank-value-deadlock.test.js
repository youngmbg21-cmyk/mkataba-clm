/* DEEP CHECK ROUND 6 — fresh eyes on the fixes (29 Nov 2026). Run: node --test test/f1292-deep-check-fe2-r6-blank-value-deadlock.test.js
   A FAULT THE FIX CAUSES (R6-7): a signing link may be minted, and signed by them first, on a money contract whose value
   is still blank (nothing at POST /api/shares or their sign door asks for the value). Our own Sign is held by
   contractReadiness's 'value' row ("fill in the value") until the value is typed — and since R6-7 the value is fixed
   at 0 from their signature, so the save that types it is refused 409. Our signature can then never be given without
   restarting the signing they already did. Either the blank must be fillable once, or the link must not go out with
   the value owed — the owner's call. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./f1292-deep-check-r6-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('fe2-r6 a blank value can still be filled in (or the signing link is refused) after they sign first', async () => {
  const id = 'MK-FE3';
  const c0 = { id, name: 'Milk supply', counterparty: 'Nandi Dairy', folder: 'proc', status: 'Under Review', value: 0,
    valueType: 'standard', template: null, redlineText: 'SUPPLY\n\n1. Nandi Dairy delivers milk.', format: 'text',
    fields: {}, metadata: { currency: 'KES' }, audit: [], signatures: [], rounds: [], obligations: [],
    signerPlan: [
      { id: 'cp1', party: 'counterparty', order: 1, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false },
      { id: 'us1', party: 'internal', order: 2, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false }] };
  assert.equal((await W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: c0, baseVersion: 0 } })).status, 200);
  const link = await W.unrestricted.raw('/api/shares', { method: 'POST', body: {
    payload: { kind: 'hati-share', purpose: 'sign', purposeChosen: 'sign', contract: { id, name: 'x' } },
    recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, channel: 'link', purpose: 'sign' } });
  /* FIXED (owner's pick, "Refuse the link"): no signing link goes out while the value is owed — so nobody signs first */
  assert.equal(link.status, 409, 'the signing link is refused while the value is owed: ' + link.text);
  assert.equal(link.json.valueOwed, true);
});
