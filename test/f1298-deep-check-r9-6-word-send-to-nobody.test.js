/* DEEP CHECK ROUND 9 — R9-6 (found 29 Nov 2026, not fixed). Run: node --test test/f1298-deep-check-r9-6-word-send-to-nobody.test.js
   THE PROMISE: a send by email needs an address ("A valid recipient email is required to send by email"); the Word
   channel is an email with the file attached.
   THE FAULT: the route asks the address only of the email channel. A Word send with no address is stored as a round
   that left, the provider is called with an empty "to", and the trail says "NOT sent by email — <the provider's
   words>" instead of "no address". */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1298-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

test('R9-6 a Word file with no address is refused, not tried', async () => {
  const id = 'MK-R96';
  await S.make(W, id, []);
  h.mail.sent.length = 0;
  const r = await S.sendTo(W, id, { name: 'Grace Njeri', email: '' }, { channel: 'word', durable: false,
    extra: { file: { filename: 'x.docx', content: Buffer.from('PK fake docx').toString('base64') } } });
  assert.equal(r.status, 400, `a Word send to nobody answered ${r.status}; the provider was called ${h.mail.sent.length} time(s) with to=${JSON.stringify(h.mail.sent.map(x => x.to))}`);
});
