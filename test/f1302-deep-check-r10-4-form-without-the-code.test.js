/* DEEP CHECK ROUND 10 — R10-4 (found 30 Nov 2026). Run: node --test test/f1302-deep-check-r10-4-form-without-the-code.test.js
   THE PROMISE: a link that asks a code does nothing for somebody who has not proved the guest's inbox.
   THE FAULT: POST /api/shares/:token/template-values asks no code: a forwarded holder fills the guest's form, and is
   handed back every value the guest typed. */
const { test, before, after } = require('node:test');
const { shareKey } = require('./helpers');
const assert = require('node:assert/strict');
const S = require('./f1302-deep-check-r10-steps');
let h, W, token;
before(async () => {
  ({ h, W, token } = await S.codeWorld('MK-R104'));
  /* the form rides the link's copy, as the send screen puts it there */
  const p = JSON.parse(S.shareRow(h, token).payload);
  p.contract.templateForm = { fields: [{ fieldKey: 'bank_account', label: 'Bank account', fieldType: 'text', control: 'text' }],
    values: { bank_account: 'KZB 0123456789' } };
  S.sql(h, 'UPDATE shares SET payload=? WHERE token=?', JSON.stringify(p), shareKey(token));
  await S.codeOn(W);
});
after(async () => { await h.stop(); });

test('R10-4 a forwarded holder cannot read or fill the guest\'s form without the code', async () => {
  const door = await S.stranger(h, token);
  assert.equal(door.status, 401, 'the contract asks the code: ' + door.text.slice(0, 200));
  const r = await S.stranger(h, token, '/template-values', { method: 'POST', body: { values: { bank_account: 'EVIL 999' } } });
  assert.notEqual(r.status, 200, 'the form was filled and its values handed back without the code: ' + r.text.slice(0, 300));
});
