/* DEEP CHECK ROUND 9, FRESH EYES (found 29 Nov 2026, not fixed). Run: node --test test/f1298-deep-check-fe-r9-resend-deal-over.test.js
   THE PROMISE: a reminder is a send, and "a reminder about a deal that is over is not sent" — the overnight nudge
   (runShareNudges) asks the STORED contract and skips one that is signed, declined, archived or held.
   THE FAULT: the Shares row's Resend (POST /api/shares/:token/resend) asks only the hold and the desk, and both are
   skipped once the contract is sealed. So on a declined or archived deal — or a signed one — the press still mails
   the other side "Reminder: … is waiting for your response" with a live link. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1298-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

async function sentThenOver(id, over) {
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  const r = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(r.status, 200, r.text);
  const [row] = S.sql(h, 'SELECT json FROM contracts WHERE id=?', id);
  S.sql(h, 'UPDATE contracts SET json=? WHERE id=?', JSON.stringify({ ...JSON.parse(row.json), ...over }), id);
  return r.json.token;
}
for (const [name, over] of [['declined', { status: 'Declined' }], ['archived', { archived: true }],
  ['signed', { status: 'Signed', execution: { at: new Date().toISOString(), method: 'hati' } }]]) {
  test(`FE-R9 Resend on a ${name} deal mails nothing`, async () => {
    const tok = await sentThenOver('MK-FERS-' + name.toUpperCase(), over);
    h.mail.sent.length = 0;
    const r = await W.unrestricted.raw('/api/shares/' + tok + '/resend', { method: 'POST', body: {} });
    const m = h.mail.sent.filter(x => /grace@client/.test(x.to));
    assert.equal(m.length, 0, `Resend (${r.status}) on a ${name} deal mailed the other side: "${m[0] && m[0].subject}"`);
  });
}
