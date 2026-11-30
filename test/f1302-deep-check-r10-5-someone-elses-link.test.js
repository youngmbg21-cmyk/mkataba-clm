/* DEEP CHECK ROUND 10 — R10-5 (found 30 Nov 2026). Run: node --test test/f1302-deep-check-r10-5-someone-elses-link.test.js
   THE PROMISE: each named guest has their own link and their own code ("the guest list", 4 Oct 2026); a note mailed to
   the other side carries "the standing share link THEY ALREADY HOLD" (the mention route's own words).
   THE FAULT: the mention mail (and the duty chase, by the same query) carries the NEWEST standing link on the contract,
   whoever it was made for. Grace is mailed Peter's link: with the code on it asks Peter's inbox and never opens for
   her; with it off she reads and writes as Peter. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1302-deep-check-r10-steps');
let h, W, graceTok, peterTok;
const id = 'MK-R105';
before(async () => {
  ({ h, W } = await S.worldMail());
  await S.make(W, id, [S.grace(), S.peter()]);
  const g = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(g.status, 200, g.text); graceTok = g.json.token;
  await new Promise(r => setTimeout(r, 15));
  const p = await S.sendTo(W, id, { name: 'Peter Mwangi', email: 'peter@client.co.ke' });
  assert.equal(p.status, 200, p.text); peterTok = p.json.token;
});
after(async () => { await h.stop(); });

test('R10-5 a note mailed to Grace carries Grace\'s own link, never Peter\'s', async () => {
  h.mail.sent.length = 0;
  /* RE-POINTED 30 Nov 2026 (Deep Check round 15, fresh eyes FE15-1): the other side is mailed only a shared note that crossed */
  await W.unrestricted.raw('/api/contracts/' + id + '/messages', { method: 'POST', body: { topic: 'contract', body: 'See clause 2.', meta: { id: 'r10-n1' } } });
  const r = await W.unrestricted.raw('/api/contracts/' + id + '/mention', { method: 'POST', body: { people: [{ id: 'cp1', name: 'Grace Njeri' }], noteId: 'r10-n1', note: 'See clause 2.' } });
  assert.equal(r.status, 200, r.text);
  const m = h.mail.sent.find(x => /grace@client/.test(JSON.stringify(x.to || x)));
  assert.ok(m, 'Grace was mailed: ' + JSON.stringify(r.json).slice(0, 300));
  const body = JSON.stringify(m);
  assert.ok(!body.includes(peterTok), 'Grace was mailed Peter\'s own link');
  assert.ok(body.includes(graceTok), 'and not her own');
});
/* FRESH EYES ON THE FIXES (30 Nov 2026): their own link is one they can answer through, where they hold one */
test('R10-5 a read-only copy made for Grace later does not stand in for her negotiation link', async () => {
  const v = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' }, { purpose: 'view', durable: true, channel: 'link' });
  assert.equal(v.status, 200, v.text);
  h.mail.sent.length = 0;
  await W.unrestricted.raw('/api/contracts/' + id + '/messages', { method: 'POST', body: { topic: 'contract', body: 'Again.', meta: { id: 'r10-n2' } } });
  const r = await W.unrestricted.raw('/api/contracts/' + id + '/mention', { method: 'POST', body: { people: [{ id: 'cp1', name: 'Grace Njeri' }], noteId: 'r10-n2', note: 'Again.' } });
  assert.equal(r.status, 200, r.text);
  const m = h.mail.sent.find(x => /grace@client/.test(JSON.stringify(x.to || x)));
  assert.ok(JSON.stringify(m).includes(graceTok), 'her negotiation link');
  assert.ok(!JSON.stringify(m).includes(v.json.token), 'not the read-only copy');
});
