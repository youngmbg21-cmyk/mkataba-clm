/* DEEP CHECK ROUND 9 — R9-4 (found 29 Nov 2026, not fixed). Run: node --test test/f1299-deep-check-r9-4-reminder-stamped-unsent.test.js
   THE PROMISE: "sent" means sent — `reminded_at` "means a reminder went" (runShareNudges' own words).
   THE FAULT: the overnight reminder does not wait for the provider: it stamps reminded_at whatever happened, so a
   refused reminder is recorded as gone and never tried again. */
const { test, before, after } = require('node:test');
const { shareKey } = require('./helpers');
const assert = require('node:assert/strict');
const S = require('./f1299-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

test('R9-4 a reminder the provider refused is not recorded as sent', async () => {
  const id = 'MK-R94';
  await S.make(W, id, []);
  const m = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(m.status, 200, m.text); assert.equal(m.json.emailSent, true, 'the link went');
  const old = new Date(Date.now() - 6 * 86400000).toISOString();
  S.sql(h, 'UPDATE shares SET sent_at=?, created_at=? WHERE token=?', old, old, shareKey(m.json.token));
  h.mail.setMode('refuse');
  h.mail.sent.length = 0;
  const r = await W.admin.raw('/api/reminders/run', { method: 'POST', body: {} });
  assert.equal(r.status, 200, r.text);
  await new Promise(res => setTimeout(res, 400));
  h.mail.setMode('ok');
  assert.ok(h.mail.sent.some(x => /grace@client/.test(x.to)), 'the reminder was tried');
  const row = S.shareRow(h, m.json.token);
  assert.equal(row.reminded_at, null, `the refused reminder is stamped as sent (reminded_at ${row.reminded_at}); it will never be tried again`);
});
