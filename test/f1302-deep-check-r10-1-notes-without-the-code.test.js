/* DEEP CHECK ROUND 10 — R10-1 (found 30 Nov 2026). Run: node --test test/f1302-deep-check-r10-1-notes-without-the-code.test.js
   THE PROMISE: where the company asks a code (Settings, link code on), a named guest's link opens for nobody who has
   not proved the guest's inbox — "a link addressed to Elin opened for anybody she forwarded it to" is what it closed.
   THE FAULT: the note routes on a link ask no code. A forwarded holder, refused the contract (401), posts a note as the
   guest, marks a note Done, and is handed back every note in the room. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1302-deep-check-r10-steps');
let h, W, token, mid;
before(async () => {
  ({ h, W, token } = await S.codeWorld('MK-R101'));
  /* a note already in Grace's room, written before the code was switched on */
  const first = await S.stranger(h, token, '/messages', { method: 'POST', body: { author: 'Grace Njeri', topic: 'general', body: 'Our pricing floor is 40.' } });
  assert.equal(first.status, 200, first.text);
  mid = first.json.message && (first.json.message.channelId || first.json.message.id);
  await S.codeOn(W);
});
after(async () => { await h.stop(); });

test('R10-1 the contract itself asks the code (the check can see the door)', async () => {
  const r = await S.stranger(h, token);
  assert.equal(r.status, 401, r.text.slice(0, 200));
});
test('R10-1 a forwarded holder cannot post a note in the guest\'s name, nor read the room, without the code', async () => {
  const r = await S.stranger(h, token, '/messages', { method: 'POST', body: { topic: 'general', body: 'We accept everything.' } });
  assert.notEqual(r.status, 200, 'a note was filed in Grace\'s name and the room handed back: ' + r.text.slice(0, 300));
});
test('R10-1 nor mark a note Done without the code', async () => {
  const r = await S.stranger(h, token, '/messages/' + mid, { method: 'PATCH', body: { done: true } });
  assert.notEqual(r.status, 200, 'a note was marked Done and the room handed back: ' + r.text.slice(0, 300));
});
