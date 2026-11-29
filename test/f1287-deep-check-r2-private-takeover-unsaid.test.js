/* DEEP CHECK ROUND 2 — R2-6 — Streams and private streams (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/f1287-deep-check-r2-private-takeover-unsaid.test.js

   THE PROMISE (owner's decision 1, 17 Oct 2026): an admin may add themself to a private stream, and that is
   RECORDED and TOLD to the people already named; every open of a private contract is recorded in its History.
   THE FAULT: (a) one save that names the admin AND removes the people named tells nobody — psNewsFor tells only
   people still named, and the removed ones are not; (b) turning the stream OFF is told to nobody, and while it is
   off nothing is recorded: psRecordOpen and psTrailFor answer only for a stream that is on, so an admin can turn it
   off, read, and turn it on, and the History shows no open by them. FAILS today. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, FOLDER_B } = require('./helpers');

let h, W, adminId, uid;
const ps = body => W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body });
const newsOf = async cl => ((await cl.json('/api/bootstrap')).me || {}).streamNews || [];
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  adminId = String((await W.admin.json('/api/bootstrap')).me.id); uid = String(W.users.unrestricted.id);
  assert.equal((await ps({ on: true, ids: [uid] })).status, 200);
});
after(async () => { await h.stop(); });

test('control: an admin adding themself beside the named person is told to them', async () => {
  assert.equal((await ps({ on: true, ids: [uid, adminId] })).status, 200);
  assert.ok((await newsOf(W.unrestricted)).some(n => n.who && n.who.id === adminId), 'the self-add reaches the named person');
  assert.equal((await ps({ on: true, ids: [uid] })).status, 200);   // back as it was
  await W.unrestricted.raw('/api/private-streams/' + FOLDER_B + '/seen', { method: 'POST', body: {} });
});

test('(a) an admin who names themself and removes the others in one save is told to someone (red before the fix)', async () => {
  assert.equal((await ps({ on: true, ids: [adminId] })).status, 200);
  assert.equal((await W.unrestricted.raw('/api/contracts/MK-B1')).status, 404, 'the named person is shut out');
  const news = await newsOf(W.unrestricted);
  assert.ok(news.some(n => n.who && n.who.id === adminId), 'the person removed by the take-over is told nothing: ' + JSON.stringify(news));
  assert.equal((await ps({ on: true, ids: [uid] })).status, 200);   // back as it was
});

test('(b) an admin who turns the stream off, reads, and turns it on leaves an open in the History (red before the fix)', async () => {
  assert.equal((await ps({ on: false, ids: [uid] })).status, 200);
  assert.equal((await W.admin.raw('/api/contracts/MK-B1')).status, 200, 'with the stream off the admin reads it');
  assert.equal((await ps({ on: true, ids: [uid] })).status, 200);
  const c = await W.unrestricted.json('/api/contracts/MK-B1');
  const opens = c._opens || [];
  assert.ok(opens.some(o => o.by && o.by.id === adminId), 'the admin\'s read while it was off is in no History: ' + JSON.stringify(opens));
});

test('(b2) turning the stream off is told to the people it named (red before the fix)', async () => {
  await W.unrestricted.raw('/api/private-streams/' + FOLDER_B + '/seen', { method: 'POST', body: {} });
  assert.equal((await ps({ on: false, ids: [uid] })).status, 200);
  const boot = await W.unrestricted.json('/api/bootstrap');
  const said = JSON.stringify((boot.me || {}).streamNews || []);
  assert.match(said, /off|open/i, 'nobody named is told their private stream was opened to everyone: ' + said);
});
