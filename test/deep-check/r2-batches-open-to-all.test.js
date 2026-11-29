/* DEEP CHECK ROUND 2 — R2-11 — found on the way (29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/deep-check/r2-batches-open-to-all.test.js

   THE PROMISE: what one person's import holds (file names, contracts made) is not read or removed by another
   person who may not see it; old routes nothing uses do not linger.
   THE FAULT: the import "batches" routes (/api/batches…) have no wall and no user: GET /api/batches/unfinished
   returns everyone's running batches with their rows to ANY signed-in member (a Viewer too), and any editor may
   DELETE or PATCH anyone's batch. No screen in HaTi calls them any more. FAILS today. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('../helpers');

let h, W, viewer;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'viewer@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
  viewer = h.client('viewer@example.co.ke');
  await viewer.json('/api/login', { method: 'POST', body: { email: 'viewer@example.co.ke', password: 'temporary-pass-1' } });
  await viewer.raw('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
  const b = await W.unrestricted.raw('/api/batches', { method: 'POST', body: { id: 'b1', rows: [{ file: 'Naivas secret listing.pdf', id: 'MK-B9' }] } });
  assert.equal(b.status, 200, b.text);
});
after(async () => { await h.stop(); });

test('a Viewer does not read another person\'s import batch (red before the fix)', async () => {
  const r = await viewer.raw('/api/batches/unfinished');
  assert.doesNotMatch(r.text, /Naivas secret listing/, 'a Viewer reads a colleague\'s import: ' + r.text.slice(0, 200));
});

test('another editor does not delete someone else\'s batch (red before the fix)', async () => {
  const r = await W.restricted.raw('/api/batches/b1', { method: 'DELETE' });
  assert.notEqual(r.status, 200, 'a colleague\'s batch was deleted by another editor');
});
