/* DEEP CHECK ROUND 6 — fresh eyes on the fixes (29 Nov 2026). Run: node --test test/f1292-deep-check-fe2-r6-marked-signs-second.test.js
   THE PROMISE (R6-2's fix): a person marked "approval before signing" is asked for their approver's yes when THEY sign,
   on the route or not (saNeeds opts.signers).
   THE HOLE: the PUT asks it inside "AND APPROVAL BEFORE SIGNING, ON A SAVE THAT STARTS SIGNING" — only while signing has
   not started (saStarted). On a counterparty-first route their signature starts it, and the signing link was minted
   asking the ROUTE's people only. The marked person, not on the route, then signs with no yes asked. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, mySig } = require('./f1292-deep-check-r6-steps');
let h, W;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  const me = await W.admin.json('/api/bootstrap');
  const r = await W.admin.raw('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { overseerId: me.me.id, overseerOn: 'always' } });
  assert.equal(r.status, 200);
});
after(async () => { await h.stop(); });

test('fe2-r6 the marked person signing after the counterparty is still asked for the yes', async () => {
  const id = 'MK-FE2';
  const c0 = { id, name: 'Milk supply', counterparty: 'Nandi Dairy', folder: 'proc', status: 'Under Review', value: 6000000,
    valueType: 'standard', template: null, redlineText: 'SUPPLY\n\n1. Nandi Dairy delivers milk.', format: 'text',
    fields: {}, metadata: { currency: 'KES' }, audit: [], signatures: [], rounds: [], obligations: [],
    signerPlan: [
      { id: 'cp1', party: 'counterparty', order: 1, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false },
      { id: 'us9', party: 'internal', order: 2, name: 'Amina Otieno', email: 'admin@example.co.ke', signed: false }] };
  assert.equal((await W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: c0, baseVersion: 0 } })).status, 200);
  const link = await W.admin.json('/api/shares', { method: 'POST', body: {
    payload: { kind: 'hati-share', purpose: 'sign', purposeChosen: 'sign', contract: { id, name: 'x' } },
    recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, channel: 'link', purpose: 'sign' } });
  assert.ok(link.token, JSON.stringify(link));
  const r1 = await h.client('grace').raw('/api/shares/' + link.token + '/respond', { method: 'POST', body: {
    kind: 'hati-response', id, action: 'sign', name: 'Grace Njeri', email: 'grace@client.co.ke', signature: { type: 'type', value: 'Grace Njeri' } } });
  assert.equal(r1.status, 200, JSON.stringify(r1.json));
  let [c, v] = await get(W.unrestricted, id);
  c.signatures = (c.signatures || []).concat([mySig('Unrestricted Legal', 'everything@example.co.ke')]);
  const r = await put(W.unrestricted, c, v);
  assert.notEqual(r.status, 200, 'the marked person signed after their signature with no approval asked');
});
