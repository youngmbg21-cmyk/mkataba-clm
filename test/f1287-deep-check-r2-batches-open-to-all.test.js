/* DEEP CHECK ROUND 2 — R2-11 — found on the way (29 Nov 2026; red at the parent; each batch now its starter's).
   Run: node --test --test-reporter=spec test/f1287-deep-check-r2-batches-open-to-all.test.js

   THE PROMISE: what one person's import holds (file names, contracts made) is not read or removed by another
   person who may not see it; old routes nothing uses do not linger.
   THE FAULT: the import "batches" routes (/api/batches…) have no wall and no user: GET /api/batches/unfinished
   returns everyone's running batches with their rows to ANY signed-in member (a Viewer too), and any editor may
   DELETE or PATCH anyone's batch. No screen in HaTi calls them any more. FAILS today. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W, viewer;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'viewer@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
  viewer = h.client('viewer@example.co.ke');
  await viewer.json('/api/login', { method: 'POST', body: { email: 'viewer@example.co.ke', password: 'temporary-pass-1' } });
  await viewer.raw('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
  const b = await W.unrestricted.raw('/api/batches', { method: 'POST', body: { id: 'b1', rows: [{ file: 'Navira secret listing.pdf', id: 'MK-B9' }] } });
  assert.equal(b.status, 200, b.text);
});
after(async () => { await h.stop(); });

/* EACH BATCH IS ITS STARTER'S (29 Nov 2026; the import page's interrupted-import notice still reads it). Red at the
   parent: any member read every batch, any editor deleted anyone's. */
test('control: the starter reads their own interrupted import', async () => {
  const r = await W.unrestricted.json('/api/batches/unfinished');
  assert.ok((r.batches || []).some(b => b.id === 'b1'));
});

test('a Viewer does not read another person\'s import batch', async () => {
  const r = await viewer.raw('/api/batches/unfinished');
  assert.doesNotMatch(r.text, /Navira secret listing/, 'a Viewer reads a colleague\'s import: ' + r.text.slice(0, 200));
});

test('another editor neither changes nor deletes someone else\'s batch', async () => {
  assert.equal((await W.restricted.raw('/api/batches/b1', { method: 'PATCH', body: { status: 'done' } })).status, 404);
  await W.restricted.raw('/api/batches/b1', { method: 'DELETE' });
  assert.ok(((await W.unrestricted.json('/api/batches/unfinished')).batches || []).some(b => b.id === 'b1'), 'a colleague deleted it');
  const over = await W.restricted.raw('/api/batches', { method: 'POST', body: { id: 'b1', rows: [] } });
  assert.equal(over.status, 404, 'a colleague wrote over it');
});
