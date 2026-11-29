/* DEEP CHECK ROUND 5 — R5-8 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 5"); red at the parent: test/*.test.js did not reach test/deep-check). Run: node --test test/f1291-deep-check-r5-8-trail-in-anothers-name.test.js
   THE PROMISE: the trail is evidence; "every act leaves a record the server writes" (flow rule 8).
   THE FAULT: the append-only guard keeps old lines but takes every NEW line as the page wrote it, `user` included — an editor
   adds "Amina Otieno — Approved" and it stands in the trail as hers. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso } = require('./f1291-deep-check-r5-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R5-8 a line an editor adds to the trail is not stored in the admin\'s name', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-B1');
  c.audit = (c.audit || []).concat([{ at: iso(), user: 'Amina Otieno', action: 'Approved', detail: 'Amina approved this for signature' }]);
  await put(W.unrestricted, c, v);
  [c] = await get(W.admin, 'MK-B1');
  const forged = (c.audit || []).find(a => a.action === 'Approved' && a.user === 'Amina Otieno');
  assert.ok(!forged, 'the trail holds a line in the admin\'s name that she never wrote');
});
