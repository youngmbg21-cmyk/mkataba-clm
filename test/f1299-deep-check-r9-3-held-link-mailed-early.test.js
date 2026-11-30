/* DEEP CHECK ROUND 9 — R9-3 (found 29 Nov 2026, not fixed). Run: node --test test/f1299-deep-check-r9-3-held-link-mailed-early.test.js
   THE PROMISE: a signing link whose turn has not come is made but NOT delivered — "Emailing it now would invite a
   signature the respond route is going to refuse"; it goes when the signer before them finishes.
   THE FAULT: two other doors mail it anyway: the Shares row's Resend (POST /api/shares/:token/resend) and the
   overnight reminder (runShareNudges), which reads an unsent link's made-day as its sent-day. Grace gets "waiting
   for you" with a link that opens on a holding page while our signatory has not signed. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1299-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

async function heldLink(id) {
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  const m = await S.mint(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' }, 'sign', { channel: 'email', signerId: 'cp1' });
  assert.equal(m.status, 200, m.text);
  assert.equal(m.json.heldForTurn, true, 'held: our signatory signs first');
  assert.equal(h.mail.sent.filter(x => /grace@client/.test(x.to)).length, 0, 'not mailed when made');
  return m.json.token;
}

test('R9-3a Resend on a signing link held for its turn sends nothing', async () => {
  h.mail.sent.length = 0;
  const tok = await heldLink('MK-R93A');
  const r = await W.unrestricted.raw('/api/shares/' + tok + '/resend', { method: 'POST', body: {} });
  const mailed = h.mail.sent.filter(x => /grace@client/.test(x.to));
  assert.equal(mailed.length, 0, `Resend (${r.status}) mailed a held signing link out of turn: "${mailed[0] && mailed[0].subject}"`);
});

test('R9-3b the overnight reminder does not mail a signing link held for its turn', async () => {
  h.mail.sent.length = 0;
  const tok = await heldLink('MK-R93B');
  const old = new Date(Date.now() - 6 * 86400000).toISOString();
  S.sql(h, 'UPDATE shares SET created_at=? WHERE token=?', old, tok);
  const r = await W.admin.raw('/api/reminders/run', { method: 'POST', body: {} });
  assert.equal(r.status, 200, r.text);
  await new Promise(res => setTimeout(res, 400));
  const mailed = h.mail.sent.filter(x => /grace@client/.test(x.to));
  assert.equal(mailed.length, 0, `the overnight reminder mailed a held signing link out of turn: "${mailed[0] && mailed[0].subject}"`);
});
