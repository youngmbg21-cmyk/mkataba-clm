/* DEEP CHECK ROUND 5 — R5-2 and R5-3 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 5"); red at the parent: test/*.test.js did not reach test/deep-check). Run: node --test test/f1291-deep-check-r5-2-signed-without-a-signature.test.js
   THE PROMISE: a contract becomes Signed by being signed — the signing limit, the streams a person may sign in and the check
   before signing are asked; the SERVER seals, from its own frozen copy (D4: "a browser no longer seals").
   R5-2: a save that only sets status 'Signed' (no signature, no route row) is stored; the three signing guards ask only
   srvOurSigningAdds, which is false. The record is then executed for good, frozen, undeletable, with nobody's signature.
   R5-3: on such a record SEAL_ACQUIRABLE lets the next save write its OWN hash and frozen copy (execution.html) — words that were
   never on the contract. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso } = require('./f1291-deep-check-r5-steps');
let h, W;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/settings', { method: 'PUT', body: { signCap: { on: true }, approvalRules: [] } });
  await W.admin.json('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { signCap: 1000 } });
});
after(async () => { await h.stop(); });

test('R5-2 a person capped at 1,000 cannot mark a 36,000,000 contract Signed with no signature', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.status = 'Signed';
  const r = await put(W.unrestricted, c, v);
  assert.notEqual(r.status, 200, 'status Signed was stored with no signature, past the signing limit');
});

test('R5-3 a save cannot write its own seal and frozen copy', async () => {
  /* MK-B1 is a record marked Signed and not sealed (the fixture's own shape; the shape R5-2 left behind) */
  let [c, v] = await get(W.admin, 'MK-B1');
  assert.ok(c.status === 'Signed' && !c.hash, 'setup: signed, not sealed');
  c.hash = 'abc123'; c.signedAt = '1 Jan 2026';
  c.execution = { at: iso(), html: '<p>Entirely different words: Nandi Dairy pays KES 1.</p>', textHash: 'x' };
  const r = await put(W.unrestricted, c, v);
  [c] = await get(W.admin, 'MK-B1');
  assert.notEqual(r.status, 200, 'a seal made by the page was taken');
  assert.ok(!/KES 1\./.test((c.execution && c.execution.html) || ''), 'the stored frozen copy is words never on the contract');
});
