/* DEEP CHECK ROUND 5 — R5-10, R5-11, R5-12 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 5"); red at the parent: test/*.test.js did not reach test/deep-check). Run: node --test test/f1291-deep-check-r5-10-small-walls.test.js
   R5-10: the delete route's own note says "the interface's 'only drafts can be deleted' rule has to hold here too", and the
   page deletes only Draft and Under Review (contractDeletable); the server deletes a Declined deal (anything unsigned).
   R5-11: any status word is stored ('Whatever'); every screen reads STATUS_META's three plus Declined.
   R5-12: "THE COUNTERS ONLY EVER GO UP" — a save carrying uid 1e999 (JSON's Infinity) sets the counter BACK to its start. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put } = require('./f1291-deep-check-r5-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R5-10 a Declined deal is not deleted', async () => {
  let [c, v] = await get(W.admin, 'MK-A2'); c.status = 'Declined';
  assert.equal((await put(W.admin, c, v)).status, 200, 'setup');
  const r = await W.unrestricted.raw('/api/contracts/MK-A2', { method: 'DELETE' });
  assert.notEqual(r.status, 200, 'a closed deal was deleted; the page deletes only drafts');
});

test('R5-11 a status the product does not know is refused', async () => {
  const [c, v] = await get(W.unrestricted, 'MK-B2'); c.status = 'Whatever';
  assert.equal((await put(W.unrestricted, c, v)).status, 400, 'status "Whatever" was stored');
});

test('R5-12 the id counter never goes down', async () => {
  const before = (await W.admin.json('/api/bootstrap')).uid;
  const [c, v] = await get(W.unrestricted, 'MK-B1');
  await fetch(h.base + '/api/contracts/MK-B1', { method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: W.unrestricted.cookie },
    body: JSON.stringify({ contract: c, baseVersion: v }).replace(/}$/, ',"uid":1e999}') });
  const after_ = (await W.admin.json('/api/bootstrap')).uid;
  assert.ok(after_ >= before, `the counter went from ${before} to ${after_}`);
});
