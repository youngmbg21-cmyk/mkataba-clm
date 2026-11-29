/* DEEP CHECK ROUND 7 — R7-2 (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-r7-2-our-signature-out-of-turn.test.js
   THE PROMISE: everybody signs in the route's order; the page's one list (signBlockers, "WHOSE TURN IT IS") holds our
   Sign while the step before is theirs, or a colleague's.
   THE FAULT: the server never asks the turn of a signature of OURS. A save carrying our signature and our step ticked
   is stored while their step (order 1) is still open — and a second colleague's step before the first's. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1293-deep-check-r7-steps');
let h, W;
before(async () => { h = await S.startHati(); W = await S.seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });
const ourSig = (name, email) => ({ party: 'internal', name, email, at: new Date().toISOString(), method: 'session-authenticated', form: 'typed' });

test('R7-2a our signature is refused while their step comes first', async () => {
  const id = 'MK-R72A';
  await S.create(W, S.base(id, [{ ...S.theirs, order: 1 }, { ...S.ours(W), order: 2 }]));
  const [c, v] = await S.get(W.unrestricted, id);
  c.signatures = [ourSig('Unrestricted Legal', 'everything@example.co.ke')];
  c.signerPlan = c.signerPlan.map(x => x.id === 'us1' ? { ...x, signed: true, at: new Date().toISOString() } : x);
  const r = await S.put(W.unrestricted, c, v);
  assert.notEqual(r.status, 200, 'our signature stored before Grace, whose step is first');
});

test('R7-2b a colleague signs no earlier than their own step', async () => {
  const id = 'MK-R72B';
  await S.create(W, S.base(id, [{ id: 'us0', party: 'internal', order: 1, memberId: W.users.restricted.id, name: 'Restricted Legal', email: 'restricted@example.co.ke', signed: false },
    { ...S.ours(W), order: 2 }, { ...S.theirs, order: 3 }]));
  const [c, v] = await S.get(W.unrestricted, id);
  c.signatures = [ourSig('Unrestricted Legal', 'everything@example.co.ke')];
  c.signerPlan = c.signerPlan.map(x => x.id === 'us1' ? { ...x, signed: true, at: new Date().toISOString() } : x);
  const r = await S.put(W.unrestricted, c, v);
  assert.notEqual(r.status, 200, 'step 2 signed before step 1 (Restricted Legal) had signed');
});
