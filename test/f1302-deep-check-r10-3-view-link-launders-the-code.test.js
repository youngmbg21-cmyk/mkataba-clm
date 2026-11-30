/* DEEP CHECK ROUND 10 — R10-3 (found 30 Nov 2026). Run: node --test test/f1302-deep-check-r10-3-view-link-launders-the-code.test.js
   THE PROMISE: a link that asks a code opens for nobody who has not proved the guest's inbox.
   THE FAULT: POST /api/shares/:token/derive-view asks no code. A forwarded holder, refused the contract (401), mints
   a reading copy from the same link — a view link with no address, so it asks no code — and opens the contract on it. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1302-deep-check-r10-steps');
let h, W, token;
before(async () => { ({ h, W, token } = await S.codeWorld('MK-R103')); await S.codeOn(W); });
after(async () => { await h.stop(); });

test('R10-3 a forwarded holder cannot mint an open reading copy round the code', async () => {
  const door = await S.stranger(h, token);
  assert.equal(door.status, 401, 'the contract asks the code: ' + door.text.slice(0, 200));
  const d = await S.stranger(h, token, '/derive-view', { method: 'POST', body: { name: 'Me' } });
  assert.notEqual(d.status, 200, 'a reading copy was minted without the code: ' + d.text.slice(0, 200));
  const open = await S.stranger(h, d.json && d.json.token ? d.json.token : 'none');
  assert.notEqual(open.status, 200, 'the reading copy opened the contract with no code');
});
