/* DEEP CHECK ROUND 12 — R12-2 (found 30 Nov 2026). Run: node --test test/f1307-deep-check-r12-2-a-change-after-the-first-signature.test.js
   THE PROMISE: the funnel's executed-wording freeze — once anybody has signed, no change is filed and none is decided
   (negoFileChange and negoResolve both refuse on negoWordingFrozen = executed || any signature). THE SERVER IS THE
   WALL: a rule kept only in the browser holds until somebody sends the request themselves.
   THE FAULT: between the first signature and the last, PUT /api/contracts/:id freezes the stored wording
   (SIGNED_WORDING_FROZEN: body, redlineText, format, upload) but not the negotiation's record: a save may file a new
   change on the signed wording, or mark a change accepted, and the record then claims an ask (or an agreement)
   about words that one party has already signed. On the executed record the changes are frozen (EXECUTED_IMMUTABLE);
   on the half-signed one, which the funnel freezes the same, they are not. Red on origin/main ce1edc279. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, signOurs, iso } = require('./f1292-deep-check-r6-steps');
let h, W;
const BODY = 'SUPPLY\n\n1. Nandi Dairy delivers milk.\n\n2. Payment within thirty days.';
const base = id => ({ id, name: 'Milk supply ' + id, counterparty: 'Nandi Dairy', folder: 'proc', status: 'Under Review',
  value: 600000, valueType: 'standard', template: null, redlineText: BODY, format: 'text', fields: {},
  metadata: { currency: 'KES' }, audit: [], signatures: [], rounds: [], obligations: [], changes: [] });
const change = (over = {}) => ({ id: 'CHG-001', clauseId: 'cl_2', changeType: 'modify', oldText: 'Payment within thirty days.',
  newText: 'Payment within ninety days.', status: 'pending', authorSide: 'owner', author: 'Unrestricted Legal',
  hash: 'h1', createdAt: iso(), roundN: 1, revisions: [], ...over });
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { if (h) await h.stop(); });

async function halfSigned(id, changes = []) {
  const r0 = await put(W.unrestricted, { ...base(id), changes }, 0);
  assert.equal(r0.status, 200, 'stored: ' + r0.text);
  const [c, v] = await get(W.unrestricted, id);
  const r1 = await put(W.unrestricted, signOurs(W, c), v);
  assert.equal(r1.status, 200, 'our signature goes on: ' + r1.text);
  return get(W.unrestricted, id);
}

test('R12-2 a new change cannot be filed on wording one party has signed', async () => {
  const [c, v] = await halfSigned('MK-R122A');
  c.changes = [change()];
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 409, 'a change was filed on signed wording: ' + r.status + ' ' + r.text);
});

test('R12-2 nor a decision on a change moved once one party has signed', async () => {
  const [c, v] = await halfSigned('MK-R122B', [change({ status: 'accepted', authorSide: 'counterparty', author: 'Nandi Dairy' })]);
  c.changes = c.changes.map(x => ({ ...x, status: 'rejected' }));
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 409, 'an accepted change was turned to refused after the first signature: ' + r.status + ' ' + r.text);
});

test('R12-2 [control] every other save between signatures still passes', async () => {
  const [c, v] = await halfSigned('MK-R122C', [change({ status: 'accepted', authorSide: 'counterparty', author: 'Nandi Dairy' })]);
  c.metadata = { ...(c.metadata || {}), note: 'filed in the blue folder' };
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 200, r.text);
});
