/* DEEP CHECK ROUND 10 (fresh eyes) — found 30 Nov 2026 (the same fault as R10-5, seen on its own; fixed with it).
   Run: node --test test/f1302-deep-check-fe-r10-wrong-guests-link.test.js
   THE PROMISE: each named guest has their own link and their own code; nothing addressed to one person is handed to another.
   THE FAULT: two emails to the other side picked "the newest standing link on the contract", whoever it was made for:
   tagging a person of theirs in a note (POST /api/contracts/:id/mention) and chasing one of their contacts about a duty
   (POST /api/contracts/:id/chase). Peter was mailed GRACE's link — her copy, her room of notes, her answers — and where
   the link code is on, the code that link asks for goes to Grace's inbox, so Peter's button opens nothing. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1302-deep-check-fe-r10-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

/* Peter's link made first, Grace's after it: Grace's is the newest */
async function twoGuests(id, over) {
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 }), S.peter({ order: 3 })], over);
  const peterTok = await S.namedLink(W, id, 'negotiate', { name: 'Peter Mwangi', email: 'peter@client.co.ke' });
  S.sql(h, 'UPDATE shares SET created_at=? WHERE token=?', new Date(Date.now() - 86400000).toISOString(), peterTok);
  const graceTok = await S.namedLink(W, id, 'negotiate', { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  return { peterTok, graceTok };
}
const toPeter = () => h.mail.sent.filter(m => /peter@client/.test(m.to));

test('FE-R10 a note that tags Peter does not mail him Grace\'s link', async () => {
  const { graceTok, peterTok } = await twoGuests('MK-R10M');
  h.mail.sent.length = 0;
  /* RE-POINTED 30 Nov 2026 (Deep Check round 15, fresh eyes FE15-1): the other side is mailed only a shared note that crossed */
  await W.unrestricted.raw('/api/contracts/' + 'MK-R10M' + '/messages', { method: 'POST', body: { topic: 'contract', body: 'See clause 2', meta: { id: 'r10m-n1' } } });
  const r = await W.unrestricted.raw('/api/contracts/MK-R10M/mention', { method: 'POST', body: { people: [{ id: 'cp2', name: 'Peter Mwangi' }], noteId: 'r10m-n1', note: 'See clause 2' } });
  assert.equal(r.status, 200, r.text.slice(0, 200));
  const mails = toPeter();
  assert.equal(mails.length, 1, 'Peter is mailed (the check can see the mail)');
  assert.ok(!JSON.stringify(mails[0]).includes(graceTok), 'Peter\'s mail carries Grace\'s own link');
  assert.ok(JSON.stringify(mails[0]).includes(peterTok), 'and his own link (fixed 30 Nov 2026)');
});

test('FE-R10 a chase to Peter does not mail him Grace\'s link', async () => {
  const { graceTok, peterTok } = await twoGuests('MK-R10C', {
    participants: [{ id: 'pp', role: 'negotiate', name: 'Peter Mwangi', email: 'peter@client.co.ke' }],
    obligations: [{ id: 'o1', party: 'theirs', desc: 'Deliver the first batch', status: 'open' }] });
  h.mail.sent.length = 0;
  const r = await W.unrestricted.raw('/api/contracts/MK-R10C/chase', { method: 'POST', body: { obligationId: 'o1', contactId: 'pp' } });
  assert.equal(r.status, 200, r.text.slice(0, 200));
  const mails = toPeter();
  assert.equal(mails.length, 1, 'Peter is chased (the check can see the mail): ' + r.text.slice(0, 200));
  assert.ok(!JSON.stringify(mails[0]).includes(graceTok), 'Peter\'s chase carries Grace\'s own link');
  assert.ok(JSON.stringify(mails[0]).includes(peterTok), 'and his own link (fixed 30 Nov 2026)');
});
