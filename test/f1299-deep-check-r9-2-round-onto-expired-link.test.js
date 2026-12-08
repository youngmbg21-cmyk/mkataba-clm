/* DEEP CHECK ROUND 9 — R9-2 (found 29 Nov 2026, not fixed). Run: node --test test/f1299-deep-check-r9-2-round-onto-expired-link.test.js
   THE PROMISE: "sent" means sent — a round is recorded as reaching them only when it can.
   THE FAULT: PUT /api/shares/:token/payload (the route every round after the first travels on) never asks whether the
   standing link has run out. A round sent onto an expired link is mailed ("Open the same link you already have"),
   stamped sent, and the page reads it as reached — while the link answers 410 "This share link has expired". */
const { test, before, after } = require('node:test');
const { shareKey } = require('./helpers');
const assert = require('node:assert/strict');
const S = require('./f1299-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

test('R9-2 a round is not sent onto a standing link that has run out', async () => {
  const id = 'MK-R92';
  await S.make(W, id, []);
  const m = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(m.status, 200, m.text);
  const tok = m.json.token;
  S.sql(h, 'UPDATE shares SET expires_at=? WHERE token=?', new Date(Date.now() - 86400000).toISOString(), shareKey(tok));
  const open = await h.client('them').raw('/api/shares/' + tok);
  assert.equal(open.status, 410, 'their link has run out');
  h.mail.sent.length = 0;
  const r = await W.unrestricted.raw('/api/shares/' + tok + '/payload', { method: 'PUT', body: {
    payload: { kind: 'hati-share', contract: { id, name: 'Milk supply' } }, notify: 'turn', turn: { changes: 2 } } });
  const mailed = h.mail.sent.filter(x => /grace@client/.test(x.to));
  assert.ok(r.status !== 200 && !mailed.length,
    `a round onto an expired link answered ${r.status}, emailed ${mailed.length} time(s) ("${mailed[0] && mailed[0].subject}"), emailSent=${r.json && r.json.emailSent}`);
});
