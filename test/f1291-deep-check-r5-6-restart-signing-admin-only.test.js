/* DEEP CHECK ROUND 5 — R5-6 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 5"); red at the parent: test/*.test.js did not reach test/deep-check). Run: node --test test/f1291-deep-check-r5-6-restart-signing-admin-only.test.js
   THE PROMISE: starting the signing again discards signatures already given — the page offers it to an admin only
   ("ap_restart_admin_only", js/approvals.js); the server is the wall.
   THE FAULT: PUT /api/contracts/:id accepts the restart (every mark gone, rows re-issued) from any editor; it recognises a
   restart only by its result and never asks who. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso } = require('./f1291-deep-check-r5-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R5-6 an editor cannot throw away the admin\'s signature by restarting the signing', async () => {
  const adminId = (await W.admin.json('/api/bootstrap')).me.id;
  let [c, v] = await get(W.admin, 'MK-A2');
  c.signerPlan = [{ id: 'r1', party: 'internal', order: 1, name: 'Amina Otieno', email: 'admin@example.co.ke', memberId: adminId, signed: true, at: iso() },
    { id: 'r2', party: 'counterparty', order: 2, name: 'Grace', email: 'g@client.co.ke', signed: false }];
  assert.equal((await put(W.admin, c, v)).status, 200, 'setup: the admin signs');
  [c, v] = await get(W.unrestricted, 'MK-A2');
  c.signerPlan = c.signerPlan.map((s, i) => ({ ...s, id: 'n' + i, signed: false, at: null, by: null }));
  c.signatures = [];
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 403, 'an editor discarded a colleague\'s signature');
});
