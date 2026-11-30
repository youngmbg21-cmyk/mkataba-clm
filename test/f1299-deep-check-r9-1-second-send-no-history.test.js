/* DEEP CHECK ROUND 9 — R9-1 (found 29 Nov 2026, not fixed). Run: node --test test/f1299-deep-check-r9-1-second-send-no-history.test.js
   THE PROMISE: every send leaves a line in the contract's History that the server writes ("Every act leaves a record the
   server writes"; POST /api/shares: "Every route in, including any added later, is recorded by construction").
   THE FAULT: the route writes its line only if no "Shared" line was written in the last two minutes. The page writes
   its own line AFTER the route answers, so a desktop send gets two lines for one send, and a second send inside two
   minutes (the phone's sheet, a second person) gets none: Peter's link left the building and History never says so. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1299-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

test('R9-1 two sends to two people a minute apart leave two lines in History', async () => {
  const id = 'MK-R91';
  await S.make(W, id, []);
  const a = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(a.status, 200, a.text);
  const b = await S.sendTo(W, id, { name: 'Peter Mwangi', email: 'peter@client.co.ke' });
  assert.equal(b.status, 200, b.text);
  assert.equal(h.mail.sent.filter(m => /peter@client/.test(m.to)).length, 1, 'Peter\'s email really went');
  const lines = await S.sharedLines(W, id);
  assert.ok(lines.some(l => /Peter Mwangi|peter@client/.test(String(l.detail))),
    `History says nothing about the send to Peter; its Shared lines: ${JSON.stringify(lines.map(l => l.detail))}`);
});
