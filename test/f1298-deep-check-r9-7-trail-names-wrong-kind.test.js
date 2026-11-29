/* DEEP CHECK ROUND 9 — R9-7 (found 29 Nov 2026, not fixed). Run: node --test test/f1298-deep-check-r9-7-trail-names-wrong-kind.test.js
   THE PROMISE: the History line says what was sent ("When did we send this to them, and who sent it?").
   THE FAULT: the route's own line knows three kinds — Signing, Read-only, everything else "Negotiation". A status
   page link (which carries no contract) and an adviser's link are written as "Negotiation link … sent". */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1298-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

test('R9-7 a status page link is not written as a negotiation link', async () => {
  const id = 'MK-R97';
  await S.make(W, id, []);
  const r = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' }, { purpose: 'status', durable: false });
  assert.equal(r.status, 200, r.text);
  const lines = await S.sharedLines(W, id);
  assert.ok(lines.length, 'a line was written');
  assert.ok(!lines.some(l => /^Negotiation/.test(String(l.detail))), `History calls the status link: ${JSON.stringify(lines.map(l => l.detail))}`);
});
