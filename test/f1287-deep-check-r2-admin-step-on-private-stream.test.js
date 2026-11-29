/* DEEP CHECK ROUND 2 — R2-10 — Streams and private streams (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/f1287-deep-check-r2-admin-step-on-private-stream.test.js

   THE PROMISE: a refusal says why and what to do next; nothing starts that can never finish.
   THE FAULT: an approval rule answered by "an admin" on a contract in a private stream that names no admin can
   never be answered — no admin may open the contract — and nobody is told: the step's mail goes to no one
   (saMailTo leaves every admin out), and Remind refuses with the wrong reason, "Nobody who approves this step can
   be reached by email", which sends the reader to check addresses. Making the stream private said nothing either.
   FAILS today. The fix needs the owner's decision (warn when the stream is made private, route the step to a
   named person, or say it on the contract). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, FOLDER_B } = require('./helpers');

let h, W, made;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/settings', { method: 'PUT', body: { approvalRules: [{ id: 'r10', order: 1, name: 'Over 10 M',
    cond: { type: 'value', op: '>=', value: 10000000 }, approver: { kind: 'role', role: 'admin' } }] } });
  made = await W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body: { on: true, ids: [String(W.users.unrestricted.id)] } });
  assert.equal(made.status, 200, made.text);
});
after(async () => { await h.stop(); });

test('control: no admin can open the contract whose step only an admin may answer', async () => {
  assert.equal((await W.admin.raw('/api/contracts/MK-B2')).status, 404);
});

test('Remind names the real reason: no admin is named on the private stream (red before the fix)', async () => {
  const r = await W.unrestricted.raw('/api/contracts/MK-B2/rule-remind', { method: 'POST', body: {} });
  assert.equal(r.status, 409, r.text);
  assert.doesNotMatch(r.text, /by email/, 'the refusal blames email addresses, not the private stream: ' + r.text);
  assert.match(r.text, /private|named/i, 'the refusal does not say the stream names nobody who may approve');
});

test('making the stream private says that its admin approval steps will have nobody to answer them (red before the fix)', () => {
  assert.match(made.text, /approv/i, 'the save said nothing: ' + made.text.slice(0, 200));
});
