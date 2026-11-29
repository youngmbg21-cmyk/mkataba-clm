/* DEEP CHECK ROUND 5 — R5-9 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 5"); red at the parent: test/*.test.js did not reach test/deep-check). Run: node --test test/f1291-deep-check-r5-9-owner-taken-then-reopened.test.js
   THE PROMISE (B14): a closed (Declined) deal is reopened by its owner or an admin only.
   THE FAULT: `owner` is guarded only against naming a Viewer (srvViewerNamedRefusal); any editor saves themself as owner, and
   the next save reopens the deal as "the owner". Two requests. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put } = require('./f1291-deep-check-r5-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R5-9 an editor cannot make themself owner of a colleague\'s declined deal and reopen it', async () => {
  const me = W.users.unrestricted, adminId = (await W.admin.json('/api/bootstrap')).me.id;
  let [c, v] = await get(W.admin, 'MK-B2'); c.status = 'Declined'; c.owner = { id: adminId, name: 'Amina Otieno' };
  assert.equal((await put(W.admin, c, v)).status, 200, 'setup: the admin declines her deal');
  [c, v] = await get(W.unrestricted, 'MK-B2'); c.owner = { id: me.id, name: 'Unrestricted Legal' };
  const take = await put(W.unrestricted, c, v);
  [c, v] = await get(W.unrestricted, 'MK-B2'); c.status = 'Draft'; c.reopened = { why: 'mine now', by: { id: me.id, name: 'Unrestricted Legal' } };
  const reopen = await put(W.unrestricted, c, v);
  assert.ok(take.status !== 200 || reopen.status !== 200, 'the deal was taken over and reopened by someone who is neither owner nor admin');
});
