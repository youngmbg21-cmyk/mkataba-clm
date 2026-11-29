/* DEEP CHECK ROUND 5 — R5-4 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 5"); red at the parent: test/*.test.js did not reach test/deep-check). Run: node --test test/f1291-deep-check-r5-4-signing-in-a-colleagues-name.test.js
   THE PROMISE: "a signature made in this app names the person who made it" — nobody signs for a colleague.
   THE FAULT: the guard asks only a signature whose method is 'session-authenticated' (inAppSig) and only a route row that
   carries a memberId (the reserved-step guard). The same signature with method 'typed', or the colleague's route row with no
   memberId (how a row typed by hand, and nameASigner's, stand) marked signed, is stored in the colleague's name.
   (Round 1 noted the method half for round 7; it is this round's wall.) */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, nameASigner, get, put, iso } = require('./f1291-deep-check-r5-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R5-4a a "typed" signature in the admin\'s name, saved by an editor, is refused', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signatures = [{ party: 'internal', name: 'Amina Otieno', email: 'admin@example.co.ke', at: iso(), method: 'typed', form: 'typed' }];
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 403, 'a signature in a colleague\'s name was stored');
});

test('R5-4b the admin\'s route row cannot be marked signed by an editor', async () => {
  await nameASigner(W.admin, 'MK-B2');
  let [c, v] = await get(W.unrestricted, 'MK-B2');
  c.signerPlan = c.signerPlan.map(s => s.party === 'internal' ? { ...s, signed: true, at: iso(), by: 'Amina Otieno' } : s);
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 403, 'the admin\'s step was marked signed by someone else');
});
