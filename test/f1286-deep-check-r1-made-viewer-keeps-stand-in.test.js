/* DEEP CHECK ROUND 1 — R1-3 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 1"); red at the parent).
   Run: node --test test/f1286-deep-check-r1-made-viewer-keeps-stand-in.test.js

   THE PROMISE: someone made a Viewer has their work handed on, and the admin is told what was held
   (srvViewerHandOn: "made Viewer → srvViewerHandOn"). A Viewer can never be named a stand-in
   (PUT /api/me/away refuses one).
   THE FAULT: a colleague's AWAY RULE naming them as stand-in is neither ended nor said. After the role
   change the rule still stands, so the away person's approvals and reviews are "covered" by someone who
   may answer none of them (srvUserCanApprove refuses every Viewer) — nobody answers until the rule ends.
   FAILS on today's code. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

test('R1-3 a stand-in made a Viewer: the away rule is ended or the admin is told (red before the fix)', async () => {
  const put = await W.unrestricted.raw('/api/me/away', { method: 'PUT', body: { from: day(0), to: day(5), deputyId: W.users.restricted.id } });
  assert.equal(put.status, 200, 'control: an Editor may name an Editor to stand in');
  const r = await W.admin.json('/api/users/' + W.users.restricted.id, { method: 'PATCH', body: { role: 'viewer' } });
  const away = await W.unrestricted.json('/api/me/away');
  const stillNamed = !!(away.mine && String(away.mine.deputyId || away.mine.deputy_id || (away.mine.deputy && away.mine.deputy.id) || '') === String(W.users.restricted.id))
    || JSON.stringify(away.mine || {}).includes('Restricted Legal');
  const told = /stand|away|answer/i.test(String(r.handedOn || ''));
  assert.ok(!stillNamed || told, 'the away rule still names a Viewer as stand-in, and the hand-on said nothing: ' + JSON.stringify({ mine: away.mine, handedOn: r.handedOn || null }));
});
