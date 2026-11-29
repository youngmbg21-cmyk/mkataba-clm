/* DEEP CHECK ROUND 2 — R2-7 — Streams and private streams (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/f1287-deep-check-r2-reset-password-reads-private.test.js

   THE PROMISE: a private stream is seen only by the people it names, admins included; an admin who wants in
   adds themself, which is recorded on the stream and told to the people named.
   THE FAULT: POST /api/users/:id/reset-password (f1236) lets an admin the stream does not name set a named
   colleague's temporary password, sign in as them and read the stream. The colleague is mailed "your password was
   reset", but the stream records nothing, its other people are told nothing, and every open is written under the
   colleague's name. FAILS today: the reset neither is refused nor leaves a line on the stream. Needs the owner's
   decision (refuse it, require the self-add first, or record and tell). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, FOLDER_B } = require('./helpers');

let h, W, uid;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  uid = String(W.users.unrestricted.id);
  const nid = String(W.users.novalues.id);
  assert.equal((await W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body: { on: true, ids: [uid, nid] } })).status, 200);
});
after(async () => { await h.stop(); });

test('control: the admin cannot open the private contract', async () => {
  assert.equal((await W.admin.raw('/api/contracts/MK-B1')).status, 404);
});

test('resetting a named colleague\'s password is refused, or recorded on the stream (red before the fix)', async () => {
  const r = await W.admin.raw('/api/users/' + uid + '/reset-password', { method: 'POST', body: { password: 'admin-knows-it-1' } });
  if (r.status !== 200) return;   // refused: the promise holds
  const as = h.client('everything@example.co.ke');
  await as.json('/api/login', { method: 'POST', body: { email: 'everything@example.co.ke', password: 'admin-knows-it-1' } });
  await as.raw('/api/password/change', { method: 'POST', body: { current: 'admin-knows-it-1', password: 'admin-chose-this-9' } });
  const read = await as.raw('/api/contracts/MK-B1');
  const streams = (await W.admin.json('/api/private-streams')).streams || {};
  const log = ((streams[FOLDER_B] || {}).log || []).map(e => e.act);
  assert.ok(read.status !== 200 || log.some(a => !['add', 'self', 'remove', 'on', 'off'].includes(a)),
    'an admin the stream does not name read MK-B1 as a named colleague (' + read.status + '); the stream recorded only ' + JSON.stringify(log));
});
