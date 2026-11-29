/* DEEP CHECK ROUND 7 — fresh eyes (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-fe-r7-our-signature-out-of-turn.test.js
   THE PROMISE: our signers sign in the app, each by the person the step names AND IN THEIR TURN.
   THE FAULT: PUT /api/contracts/:id asks who a newly signed step names, never whose turn it is. The page refuses
   (signBlockers' 'turn' row) but the server takes: our signature before their first-in-order signer; our second
   signer before our first; and a colleague who is on no step at all signing (no step ticked). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, ourSig, ours, grace, get, put, iso } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });

test('fe-r7 our signature before the counterparty who signs first is refused', async () => {
  const id = 'MK-R7O1';
  await make(W, id, [grace({ order: 1 }), ours(W, { order: 2 })]);
  const [c, v] = await get(W.unrestricted, id);
  c.signatures = [ourSig('Unrestricted Legal', 'everything@example.co.ke')];
  c.signerPlan = c.signerPlan.map(x => x.id === 'us1' ? { ...x, signed: true, at: iso() } : x);
  const r = await put(W.unrestricted, c, v);
  assert.notEqual(r.status, 200, 'our signatory signed before Grace, who signs first: ' + r.text);
});

test('fe-r7 our second signer before our first is refused', async () => {
  const id = 'MK-R7O2';
  await make(W, id, [ours(W, { order: 1 }), { id: 'us2', party: 'internal', memberId: W.users.novalues.id, name: 'No Values Legal', email: 'novalues@example.co.ke', order: 2, signed: false }, grace({ order: 3 })]);
  const [c, v] = await get(W.novalues, id);
  c.signatures = [ourSig('No Values Legal', 'novalues@example.co.ke')];
  c.signerPlan = c.signerPlan.map(x => x.id === 'us2' ? { ...x, signed: true, at: iso() } : x);
  const r = await put(W.novalues, c, v);
  assert.notEqual(r.status, 200, 'step 2 signed before step 1: ' + r.text);
});

test('fe-r7 a colleague on no step of the route cannot sign for our side', async () => {
  const id = 'MK-R7O3';
  await make(W, id, [ours(W, { order: 1 }), grace({ order: 2 })]);
  const [c, v] = await get(W.novalues, id);
  c.signatures = [ourSig('No Values Legal', 'novalues@example.co.ke')];
  const r = await put(W.novalues, c, v);
  const [s] = await get(W.admin, id);
  assert.notEqual(r.status, 200, 'a signature by somebody the route does not name was stored');
  assert.equal((s.signatures || []).length, 0, 'stored: ' + JSON.stringify(s.signatures.map(x => x.name)));
});
