/* DEEP CHECK ROUND 1 — R1-2 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 1"); red at the parent:
   test/*.test.js does not reach this folder). Run: node --test test/f1286-deep-check-r1-signing-cap-method.test.js

   THE PROMISE: a person with a signing limit cannot sign a contract worth more than it; the SERVER is the wall.
   THE FAULT: PUT /api/contracts/:id asks the limit (and "where you may sign", and the check before signing)
   only of a NEW signature whose method is 'session-authenticated'. The same signature, sent with any other
   method word, is stored — and the seal reads route rows and signatures whatever their method (srvSealWanted).
   Each test below FAILS on today's code (expects 403, gets 200). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

async function sign(client, id, method) {
  const full = await client.json('/api/contracts/' + id);
  const baseVersion = full._v; delete full._v;
  full.signatures = (full.signatures || []).concat([{ party: 'internal-planned', name: 'Unrestricted Legal',
    email: 'everything@example.co.ke', at: new Date().toISOString(), method, form: 'typed' }]);
  return client.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: full, baseVersion } });
}

test('R1-2a the signing limit refuses the app\'s own signature (control: passes today)', async () => {
  await W.admin.json('/api/settings', { method: 'PUT', body: { signCap: { on: true }, approvalRules: [] } });
  await W.admin.json('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { signCap: 1000 } });
  const r = await sign(W.unrestricted, 'MK-A2', 'session-authenticated');
  assert.equal(r.status, 403);
});

test('R1-2b …and the same signature with another method word is refused too (red before the fix)', async () => {
  const r = await sign(W.unrestricted, 'MK-B2', 'typed');
  assert.equal(r.status, 403, 'a 36,000,000+ contract took a signature from someone capped at 1,000');
});

test('R1-2c "where you may sign" holds the same way (red before the fix)', async () => {
  await W.admin.json('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { signCap: 'none' } });
  await W.admin.json('/api/settings', { method: 'PUT', body: { signCap: { on: false }, signFolders: { on: true, by: { [W.users.unrestricted.id]: ['__nowhere__'] } }, approvalRules: [] } });
  const ok = await sign(W.unrestricted, 'MK-A2', 'session-authenticated');
  assert.equal(ok.status, 403, 'control: the app\'s own signature is refused');
  const r = await sign(W.unrestricted, 'MK-A2', 'drawn');
  assert.equal(r.status, 403, 'a signature in a folder they may not sign in was stored');
});
