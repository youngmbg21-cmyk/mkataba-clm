/* DEEP CHECK ROUND 6 — fresh eyes (found and FIXED 29 Nov 2026). Run: node --test test/f1292-deep-check-fe-r6-value-after-their-signature.test.js
   THE PROMISE: an approval rule (value above X) holds every signature until its approver says yes; a yes lapses when
   the amount moves.
   THE FAULT: the rules are asked only while signing "has not started" (saStarted). Once THEIR signature is in, the
   value stays open on a paper with stored wording (only the words freeze), and our signature is asked no rule at all —
   so the value is raised past the rule after they sign and we sign and seal with no approval. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put } = require('./f1292-deep-check-r6-steps');
const RULE = { id: 'big', name: 'Finance director', order: 1, cond: { type: 'value', op: '>=', value: 50000000 }, approver: { kind: 'role', role: 'admin' } };
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [RULE] }); });
after(async () => { await h.stop(); });

test('fe-r6 value raised after their signature: our signature is still held by the rule the new value engages', async () => {
  const id = 'MK-FE1';
  const c0 = { id, name: 'Milk supply', counterparty: 'Nandi Dairy', folder: 'proc', status: 'Under Review', value: 6000000,
    valueType: 'standard', template: null, redlineText: 'SUPPLY\n\n1. Nandi Dairy delivers milk.\n\n2. Payment within thirty days.', format: 'text',
    fields: {}, metadata: { currency: 'KES' }, audit: [], signatures: [], rounds: [], obligations: [],
    signerPlan: [
      { id: 'cp1', party: 'counterparty', order: 1, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false },
      { id: 'us1', party: 'internal', order: 2, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false }] };
  assert.equal((await W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: c0, baseVersion: 0 } })).status, 200);
  const link = await W.unrestricted.json('/api/shares', { method: 'POST', body: {
    payload: { kind: 'hati-share', purpose: 'sign', purposeChosen: 'sign', contract: { id, name: 'x' } },
    recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, channel: 'link', purpose: 'sign' } });
  assert.ok(link.token, 'a signing link at 6,000,000 (no rule matches): ' + JSON.stringify(link));
  const r1 = await h.client('grace').raw('/api/shares/' + link.token + '/respond', { method: 'POST', body: {
    kind: 'hati-response', id, action: 'sign', name: 'Grace Njeri', email: 'grace@client.co.ke', signature: { type: 'type', value: 'Grace Njeri' } } });
  assert.equal(r1.status, 200, 'they sign: ' + JSON.stringify(r1.json));
  let [c, v] = await get(W.unrestricted, id);
  assert.ok(c.signerPlan.find(x => x.id === 'cp1').signed, 'their signature is filed on the record');
  c.value = 900000000; c.metadata = { ...(c.metadata || {}), value: 900000000 };
  const moved = await put(W.unrestricted, c, v);
  /* FIXED (R6-7, owner's ruling): the value is fixed from the first signature — the move itself is refused */
  assert.equal(moved.status, 409, 'the value is fixed once they have signed: ' + moved.text);
  assert.match(moved.json.error, /value/);
  [c, v] = await get(W.unrestricted, id);
  assert.equal(c.value, 6000000, 'the stored value did not move');
  c.value = 900000000; c.metadata = { ...(c.metadata || {}), value: 900000000 };
  c.signerPlan = c.signerPlan.map(x => x.id === 'us1' ? { ...x, signed: true, signedAt: new Date().toISOString() } : x);
  c.signatures = (c.signatures || []).concat([{ party: 'internal', name: 'Unrestricted Legal', email: 'everything@example.co.ke', at: new Date().toISOString(), method: 'session-authenticated', form: 'typed' }]);
  const r = await put(W.unrestricted, c, v);
  const [s] = await get(W.admin, id);
  assert.notEqual(r.status, 200, `our signature at 900,000,000 went through with the Finance director step never asked (status now ${s.status})`);
});
