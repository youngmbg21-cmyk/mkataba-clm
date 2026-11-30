/* DEEP CHECK ROUND 10 — the other half of R10-1 … R10-4 (fixed 30 Nov 2026). Run: node --test test/f1302-deep-check-r10-the-proved-guest-gets-in.test.js
   The code is asked on every door a link opens; the guest who PROVED it still gets through every one of them, with the
   proof their page carries on every call (the X-Hati-Ticket header, js/api.js), and an answer from them is recorded as
   verified. And the page's one api() does carry it. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('./f1302-deep-check-r10-steps');
let h, W, token, ticket;
const codeFrom = m => ((m.text || '') + ' ' + (m.subject || '')).match(/\b(\d{6})\b/)[1];
before(async () => {
  ({ h, W, token } = await S.codeWorld('MK-R10G'));
  await S.codeOn(W);
  h.mail.sent.length = 0;
  assert.equal((await S.stranger(h, token, '/otp', { method: 'POST', body: { for: 'open' } })).status, 200);
  const v = await S.stranger(h, token, '/verify-otp', { method: 'POST', body: { code: codeFrom(h.mail.sent[h.mail.sent.length - 1]) } });
  assert.equal(v.status, 200, v.text); ticket = v.json.verify;
});
after(async () => { await h.stop(); });
const asGuest = (p, opts = {}) => S.stranger(h, token, p, { ...opts, headers: { 'X-Hati-Ticket': ticket } });

test('the proved guest opens the contract, writes a note, closes it and makes a reading copy', async () => {
  assert.equal((await asGuest('')).status, 200);
  const n = await asGuest('/messages', { method: 'POST', body: { author: 'Grace Njeri', topic: 'general', body: 'A question on clause 2.' } });
  assert.equal(n.status, 200, n.text);
  const mid = n.json.message.channelId || n.json.message.id;
  assert.equal((await asGuest('/messages/' + mid, { method: 'PATCH', body: { done: true } })).status, 200);
  assert.equal((await asGuest('/derive-view', { method: 'POST', body: { name: 'Her lawyer' } })).status, 200);
});
test('the proved guest\'s answer is taken and recorded as verified', async () => {
  const r = await asGuest('/respond', { method: 'POST', body: { kind: 'hati-response', action: 'decline', name: 'Grace Njeri', comment: 'Not this year.' } });
  assert.equal(r.status, 200, r.text);
  const resp = JSON.parse(S.shareRow(h, token).response);
  assert.equal(resp.verified, true, 'the answer is said to be unverified though she proved the code');
});
test('a wrong proof is refused, with the masked address and nothing else', async () => {
  const r = await S.stranger(h, token, '/messages', { method: 'POST', body: { topic: 'general', body: 'x' }, headers: { 'X-Hati-Ticket': 'nope' } });
  assert.equal(r.status, 401);
  assert.equal(r.json.needsCode, true);
  assert.ok(!r.json.messages, 'no room handed back');
});
test('the page\'s one api() carries the proof on every call to its link', () => {
  const A = fs.readFileSync(path.join(__dirname, '..', 'js', 'api.js'), 'utf8');
  const fn = A.slice(A.indexOf('async function api('), A.indexOf('let data=null'));
  assert.match(fn, /X-Hati-Ticket/);
  assert.match(fn, /portalTicket/);
});
