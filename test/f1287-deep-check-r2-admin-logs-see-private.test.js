/* DEEP CHECK ROUND 2 — R2-5 — Streams and private streams (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/f1287-deep-check-r2-admin-logs-see-private.test.js

   THE PROMISE: a private stream is seen only by the people it names, ADMINS INCLUDED.
   THE FAULT: two admin-only logs read every row with no wall. GET /api/outbox (drawn in Settings, the email
   panel's list: subject on screen, body in the reply) returns mail about a private contract — its name, its party,
   the colleague's note. GET /api/ai/log returns every person's Jambo question and answer and the contracts cited.
   An admin the stream does not name reads both. FAILS today. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHatiWithMail, seedWorkspace, FOLDER_B } = require('./helpers');

let h, W;
before(async () => {
  h = await startHatiWithMail(); W = await seedWorkspace(h, { approvalRules: [] });
  const uid = String(W.users.unrestricted.id), nid = String(W.users.novalues.id);
  const p = await W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body: { on: true, ids: [uid, nid] } });
  assert.equal(p.status, 200, p.text);
  /* two named colleagues work on the private contract: a pass (one mail) and a question to Jambo */
  const pass = await W.unrestricted.raw('/api/contracts/MK-B2/pass', { method: 'POST', body: { memberId: nid, note: 'Please look at the listing fee' } });
  assert.equal(pass.status, 200, pass.text);
  const chat = await W.unrestricted.raw('/api/ai/chat', { method: 'POST', body: { q: 'Summarise Retail Supply — Coast', contractId: 'MK-B2',
    messages: [{ role: 'user', content: 'Summarise Retail Supply — Coast' }] } });
  assert.equal(chat.status, 200, chat.text);
});
after(async () => { await h.stop(); });

test('control: the admin the stream does not name cannot open the contract', async () => {
  assert.equal((await W.admin.raw('/api/contracts/MK-B2')).status, 404);
});

test('the outbox does not show that admin mail about the private contract (red before the fix)', async () => {
  const r = await W.admin.raw('/api/outbox');
  assert.equal(r.status, 200);
  assert.doesNotMatch(r.text, /Retail Supply|Naivas|MK-B2/, 'the outbox shows the private contract to an admin it does not name');
});

test('Jambo\'s question log does not show that admin the private contract (red before the fix)', async () => {
  const r = await W.admin.raw('/api/ai/log');
  assert.equal(r.status, 200);
  assert.doesNotMatch(r.text, /Retail Supply|Naivas|MK-B2/, 'the question log shows the private contract to an admin it does not name');
});
