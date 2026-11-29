/* DEEP CHECK ROUND 6 — R6-6 (found 29 Nov 2026, not yet fixed). Run: node --test test/deep-check/r6-6-pasted-code-skips-check.test.js
   THE PROMISE: the check before signing is asked at EVERY door that takes a signature — ours on a save, theirs on their
   link (POST /api/shares/:token/respond refuses with "not ready" while it is open), and the issuing of a signing link.
   THE FAULT: their signature has a second door — a response code pasted by one of us when their page could not reach us
   (`viaCode`, R5-1). The save route asks the check only of a signature of OURS (srvOurSigningAdds), so the pasted
   signature of theirs is stored while the workspace's "require" check is open; their own link would have refused it.
   The same door skips "nobody signs over a point still waiting on them" (srvSignOpenAsks). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso } = require('./r6-steps');
let h, W;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/settings', { method: 'PUT', body: { signCheckGate: 'require', approvalRules: [] } });
});
after(async () => { await h.stop(); });

test('R6-6 control: the "require" check holds our own signature on MK-B2 (passes today)', async () => {
  const [c, v] = await get(W.unrestricted, 'MK-B2');
  c.signatures = [{ party: 'internal', name: 'Unrestricted Legal', email: 'everything@example.co.ke', at: iso(), method: 'session-authenticated', form: 'typed' }];
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 403, r.text);
  assert.match(r.json.error, /check before signing/);
});

test('R6-6 a pasted signature of theirs is refused while the check before signing is open', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signerPlan = [{ id: 'th1', party: 'counterparty', order: 1, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false },
    { id: 'us1', party: 'internal', order: 2, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false }];
  assert.equal((await put(W.unrestricted, c, v)).status, 200);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  const at = iso();
  c.signatures = [{ party: 'counterparty', name: 'Grace Njeri', email: 'grace@client.co.ke', at, method: 'otp-verified', form: 'typed', viaCode: true }];
  c.signerPlan[0].signed = true; c.signerPlan[0].at = at;
  const r = await put(W.unrestricted, c, v);
  [c] = await get(W.admin, 'MK-A2');
  assert.notEqual(r.status, 200, `their signature stored past the "require" check (no standards review on file); signatures now ${(c.signatures || []).length}`);
});
