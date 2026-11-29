/* DEEP CHECK ROUND 9, FRESH EYES (found 29 Nov 2026, not fixed). Run: node --test test/f1298-deep-check-fe-r9-reminder-names-held-asks.test.js
   THE PROMISE: what leaves is only what may cross (Deep Check R3, "what leaves, every door"): a change held by an
   internal reviewer, one a colleague only suggested, or one never sent never travels — the link's copy is stripped
   (srvLinkStrip) and "waiting on them" counts only what went.
   THE FAULT: the reminder letter (srvReminderMail, used by Resend once the link has been opened) lists "answers wait
   on you: <clause> and <clause>" from EVERY pending change of ours on the STORED contract — held, suggested and
   never-sent alike — not from what the link carried. So the reminder tells the other side the names of clauses we
   are holding back, and asks them to answer points they have never been shown. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1298-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

test('FE-R9 a reminder names only the asks their link carries', async () => {
  const id = 'MK-FERM';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  const r = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(r.status, 200, r.text);
  const tok = r.json.token;
  /* they opened it; since then a colleague drafted a change a reviewer is HOLDING, and one only suggested */
  S.sql(h, 'UPDATE shares SET first_opened_at=? WHERE token=?', new Date().toISOString(), tok);
  const [row] = S.sql(h, 'SELECT json FROM contracts WHERE id=?', id);
  const c = JSON.parse(row.json);
  const at = new Date().toISOString();
  c.changes = [
    { id: 'chH', clauseId: 'c2', clauseLabel: 'Secret indemnity', authorSide: 'owner', status: 'pending', createdAt: at,
      review: { verdict: 'held', by: 'Reviewer', at } },
    { id: 'chS', clauseId: 'c1', clauseLabel: 'Walk-away price', authorSide: 'owner', status: 'pending', createdAt: at,
      suggested: { by: 'Contributor', at } }];
  S.sql(h, 'UPDATE contracts SET json=? WHERE id=?', JSON.stringify(c), id);
  h.mail.sent.length = 0;
  const rs = await W.unrestricted.raw('/api/shares/' + tok + '/resend', { method: 'POST', body: {} });
  assert.equal(rs.status, 200, rs.text);
  const m = h.mail.sent.filter(x => /grace@client/.test(x.to));
  assert.equal(m.length, 1, 'the reminder went');
  const words = m[0].text + '\n' + (m[0].html || '');
  assert.doesNotMatch(words, /Secret indemnity/, 'the reminder names a change an internal reviewer is holding back');
  assert.doesNotMatch(words, /Walk-away price/, 'the reminder names a change a colleague only suggested');
});
