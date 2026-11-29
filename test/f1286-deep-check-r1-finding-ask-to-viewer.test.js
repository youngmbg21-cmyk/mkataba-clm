/* DEEP CHECK ROUND 1 — R1-4 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 1"); red at the parent).
   Run: node --test test/f1286-deep-check-r1-finding-ask-to-viewer.test.js

   THE PROMISE: a Viewer is never asked for work and never mailed for it; every hand-off is tracked until answered.
   THE FAULT: POST /api/findings/:id/send puts a QUESTION on an Explorer finding to any colleague who can see it —
   a Viewer too — and mails it, then runFindingAskReminders mails it again every few days. The only way to answer,
   POST /api/findings/:id/notes, carries `editor`, so the Viewer can never answer: the question stays open and
   keeps mailing for ever. FAILS on today's code. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W, viewer, vid;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  const made = await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'vera@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
  vid = made.user.id;
  viewer = h.client('vera@example.co.ke');
  await viewer.json('/api/login', { method: 'POST', body: { email: 'vera@example.co.ke', password: 'temporary-pass-1' } });
  await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
});
after(async () => { await h.stop(); });

test('R1-4 a question on a finding is never put to a Viewer who cannot answer it (red before the fix)', async () => {
  const f = await W.admin.json('/api/findings', { method: 'POST', body: { title: 'Dairy contracts end together', contracts: ['MK-A2'] } });
  const id = f.finding.id;
  const reply = await viewer.raw('/api/findings/' + id + '/notes', { method: 'POST', body: { text: 'Seen' } });
  assert.equal(reply.status, 403, 'control: a Viewer cannot answer on a finding');
  const sent = await W.admin.raw('/api/findings/' + id + '/send', { method: 'POST', body: { to: vid, ask: 'Can you check the renewal dates?' } });
  assert.notEqual(sent.status, 200, 'a question a Viewer can never answer was put to them (and mailed)');
});
