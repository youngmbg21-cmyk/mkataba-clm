/* FRESH EYES, ROUND 1 — R1-3 (held requests; the stand-in half is also r1-made-viewer-keeps-stand-in) — Viewers and who may act (found 29 Nov 2026, FIXED 29 Nov 2026; red at the parent).
   Run: node --test --test-reporter=spec test/f1286-deep-check-fe-r1-viewer-hand-on.test.js

   THE PROMISE: a Viewer is never named to do work, and someone MADE a Viewer has their work handed on
   (srvViewerHandOn: approver/backup/reviewer links cleared, approval rules to the admins, contracts counted).
   THE FAULT: two kinds of naming are left behind. (a) A colleague's AWAY rule that names them as the stand-in
   keeps running — PUT /api/me/away refuses a Viewer, but the hand-on never ends a rule already set, and
   awayCovers asks no role, so the absent person's approvals and reviews are "covered" by someone who cannot
   answer them. (b) A REQUEST they hold (intake assignee) stays theirs — PATCH /api/intake refuses to name a
   Viewer, yet the hand-on neither moves nor counts it. The admin's sentence says neither. FAILS today. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

const day = off => new Date(Date.now() + off * 864e5).toISOString().slice(0, 10);

test('control: an away rule cannot NAME a Viewer as stand-in', async () => {
  await W.admin.json('/api/users/' + W.users.novalues.id, { method: 'PATCH', body: { role: 'viewer' } });
  const r = await W.restricted.raw('/api/me/away', { method: 'PUT', body: { from: day(0), to: day(5), deputyId: W.users.novalues.id } });
  assert.equal(r.status, 400);
});

test('a stand-in made a Viewer no longer answers for the absent colleague (red before the fix)', async () => {
  const set = await W.restricted.raw('/api/me/away', { method: 'PUT', body: { from: day(0), to: day(5), deputyId: W.users.unrestricted.id } });
  assert.equal(set.status, 200, 'the away rule was set while the stand-in was an Editor');
  const p = await W.admin.json('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { role: 'viewer' } });
  const mine = await W.restricted.json('/api/me/away');
  const still = mine.mine && String(mine.mine.deputyId) === String(W.users.unrestricted.id);
  assert.ok(!still, 'the absent person\'s approvals are still "covered" by a Viewer; admin was told: ' + JSON.stringify(p.handedOn || ''));
});

test('a request held by someone made a Viewer is handed on, or at least said (red before the fix)', async () => {
  // a fresh Editor to hold the request
  const created = await W.admin.json('/api/users', { method: 'POST', body: { name: 'Holder Legal', email: 'holder@example.co.ke', role: 'legal', password: 'temporary-pass-1' } });
  const holder = created.user;
  const raised = await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'A supply deal', need: 'We need a supply agreement drafted.' } });
  const id = raised.request ? raised.request.id : raised.id;
  assert.ok(id, 'request raised: ' + JSON.stringify(raised).slice(0, 200));
  const take = await W.admin.raw('/api/intake/' + id, { method: 'PATCH', body: { status: 'open', assignee: holder.id } });
  assert.equal(take.status, 200, 'the request was given to an Editor');
  const p = await W.admin.json('/api/users/' + holder.id, { method: 'PATCH', body: { role: 'viewer' } });
  const list = await W.admin.json('/api/intake');
  const rows = Array.isArray(list) ? list : (list.requests || list.rows || []);
  const row = rows.find(r => r.id === id);
  const stillHeld = row && row.assignee && String(row.assignee.id) === String(holder.id);
  const said = /request/i.test(String(p.handedOn || ''));
  assert.ok(!stillHeld || said, 'a Viewer still holds an open request and the admin was not told; handedOn: ' + JSON.stringify(p.handedOn || ''));
});
