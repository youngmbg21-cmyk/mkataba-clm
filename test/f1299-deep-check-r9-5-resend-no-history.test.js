/* DEEP CHECK ROUND 9 — R9-5 (found 29 Nov 2026, not fixed). Run: node --test test/f1299-deep-check-r9-5-resend-no-history.test.js
   THE PROMISE: every act leaves a record the server writes (Flow rule 8); a reminder is a send ("A REMINDER IS A
   SEND", the route's own words) — "when did we chase them?" is answered in History.
   THE FAULT: the Shares row's Resend (POST /api/shares/:token/resend) mails the other side and writes nothing on the
   contract's trail; the page's press writes nothing either. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1299-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

test('R9-5 a reminder sent from the Shares row is said in History', async () => {
  const id = 'MK-R95';
  await S.make(W, id, []);
  const m = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(m.status, 200, m.text);
  const before = (await S.trail(W, id)).length;
  await new Promise(res => setTimeout(res, 20));
  h.mail.sent.length = 0;
  const r = await W.unrestricted.raw('/api/shares/' + m.json.token + '/resend', { method: 'POST', body: {} });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.json.emailSent, true, 'the reminder went');
  const after = await S.trail(W, id);
  assert.ok(after.length > before, `the reminder to Grace left no line in History (${before} lines before, ${after.length} after)`);
});
