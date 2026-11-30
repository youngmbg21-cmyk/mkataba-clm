/* DEEP CHECK ROUND 10 — R10-2 (found 30 Nov 2026). Run: node --test test/f1302-deep-check-r10-2-answers-without-the-code.test.js
   THE PROMISE: a named guest's link that asks a code does nothing for somebody who has not proved the guest's inbox.
   THE FAULT: POST /api/shares/:token/respond asks the code only to SIGN. A forwarded holder, refused the contract,
   declines the deal (or accepts it, or answers every change) in the guest's name — recorded as the guest's answer. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1302-deep-check-r10-steps');
let h, W, token;
before(async () => { ({ h, W, token } = await S.codeWorld('MK-R102')); await S.codeOn(W); });
after(async () => { await h.stop(); });

test('R10-2 a forwarded holder cannot decline the deal in the guest\'s name without the code', async () => {
  const door = await S.stranger(h, token);
  assert.equal(door.status, 401, 'the contract asks the code: ' + door.text.slice(0, 200));
  const r = await S.stranger(h, token, '/respond', { method: 'POST', body: { kind: 'hati-response', action: 'decline', name: 'Grace Njeri', comment: 'No deal.' } });
  assert.notEqual(r.status, 200, 'their answer was recorded without the code: ' + r.text.slice(0, 300));
  assert.equal(S.shareRow(h, token).response, null, 'the link carries a decline nobody proved');
});
