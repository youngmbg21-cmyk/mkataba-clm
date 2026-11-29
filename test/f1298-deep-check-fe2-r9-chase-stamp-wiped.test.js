/* DEEP CHECK ROUND 9, FRESH EYES ON THE FIXES (29 Nov 2026). Run: node --test test/f1298-deep-check-fe2-r9-chase-stamp-wiped.test.js
   THE FIX (R9-15): the chase route stamps the duty `chaseMailedAt` once the provider took the first letter, and only
   that stamp lets the firmer second letter go ("We wrote to you on …").
   THE FAULT: the stamp is written into the stored JSON without moving the contract's version, and the contract PUT
   takes `obligations` whole from the page — so any copy opened before the chase (a colleague's tab, the presser's own
   save in flight) saves straight over it with no conflict, and the next chase sends the FIRST letter again. The same
   PUT lets a page write `chaseMailedAt` itself, so the firmer letter's "We wrote to you on" is again the browser's word. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1298-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });
const duty = { id: 'ob-cert', desc: 'Deliver the insurance certificate', due: '2026-01-15', party: 'theirs', status: 'open' };

test('FE2-R9 a copy saved after the chase does not wipe the stamp of the letter that left', async () => {
  const id = 'MK-FE2CH1';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { counterpartyEmail: 'grace@client.co.ke', obligations: [duty] });
  const [stale, v] = await S.get(W.admin, id);          // a colleague's open copy, read before the chase
  h.mail.setMode('ok'); h.mail.sent.length = 0;
  const r = await W.unrestricted.raw('/api/contracts/' + id + '/chase', { method: 'POST', body: { obligationId: 'ob-cert' } });
  assert.equal(r.json.emailSent, true, 'the first chase went');
  const [after1] = await S.get(W.admin, id);
  assert.ok(after1.obligations.find(o => o.id === 'ob-cert').chaseMailedAt, 'the route stamped the letter that left');
  /* the colleague edits something unrelated and saves their copy */
  stale.notes = 'checked the duty list';
  const p = await S.put(W.admin, stale, v);
  const [now] = await S.get(W.admin, id);
  const kept = !!now.obligations.find(o => o.id === 'ob-cert').chaseMailedAt;
  assert.ok(p.status === 409 || kept, 'an older copy saved over the route\'s stamp with no conflict — the next chase sends the first letter again');
});

test('FE2-R9 the page cannot write the "first letter left" stamp itself', async () => {
  const id = 'MK-FE2CH2';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { counterpartyEmail: 'grace@client.co.ke', obligations: [duty] });
  const [c, v] = await S.get(W.admin, id);
  c.obligations = c.obligations.map(o => o.id === 'ob-cert' ? { ...o, chaseMailedAt: '2026-01-02' } : o);
  await S.put(W.admin, c, v);
  h.mail.setMode('ok'); h.mail.sent.length = 0;
  await W.unrestricted.raw('/api/contracts/' + id + '/chase', { method: 'POST', body: { obligationId: 'ob-cert' } });
  const m = h.mail.sent.filter(x => /grace@client/.test(x.to));
  assert.equal(m.length, 1, 'the chase went');
  assert.doesNotMatch(m[0].text, /We wrote to you on/, 'the firmer letter quoted a first letter the server never sent — the stamp came from the page');
});
