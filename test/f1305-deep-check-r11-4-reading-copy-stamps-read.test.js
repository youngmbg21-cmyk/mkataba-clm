/* DEEP CHECK ROUND 11 — R11-4 (found 30 Nov 2026). Run: node --test test/f1305-deep-check-r11-4-reading-copy-stamps-read.test.js
   THE PROMISE: "read" on our note is written only when THEIR page shows it to them (live notes B: "the first time their
   page shows one of our delivered notes"); a read-only link writes nothing; reading must not write.
   THE FAULT: the read stamp's route (POST /api/shares/:token/read) asks the live doors' walls without the write wall,
   so a reading copy — the view link a guest hands to anybody, which shows no notes at all — stamps "Read" on our
   notes to them. Our side then reads "Grace has read it" about a note nobody on their side has seen. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');
const { make } = require('./f1293-deep-check-fe-r7-steps');
let h, W, tok, view, mid;
const ID = 'MK-R114';
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  await make(W, ID, []);
  const s = await W.admin.raw('/api/shares', { method: 'POST', body: { payload: { kind: 'hati-share', purpose: 'negotiate', purposeChosen: 'negotiate',
    contract: { id: ID, name: 'Milk supply' } }, channel: 'link', recipient: { name: 'Grace Njeri' }, durable: true, purpose: 'negotiate' } });
  assert.equal(s.status, 200, s.text); tok = s.json.token;
  const m = await W.admin.raw('/api/contracts/' + ID + '/messages', { method: 'POST', body: { topic: 'general', body: 'Can you live with 45 days?' } });
  assert.equal(m.status, 200, m.text); mid = m.json.message.id;
  const v = await fetch(h.base + '/api/shares/' + tok + '/derive-view', { method: 'POST', headers: { 'content-type': 'application/json', Origin: h.base }, body: JSON.stringify({ name: 'Board' }) });
  const vj = await v.json(); assert.equal(v.status, 200, JSON.stringify(vj)); view = vj.token;
});
after(async () => { if (h) await h.stop(); });

test('R11-4 a reading copy cannot stamp "read" on our note', async () => {
  const r = await fetch(h.base + '/api/shares/' + view + '/read', { method: 'POST', headers: { 'content-type': 'application/json', Origin: h.base }, body: JSON.stringify({ ids: [mid] }) });
  const txt = await r.text();
  assert.ok(!(r.status === 200 && /"stamped":1/.test(txt)), 'a reading copy stamped our note read: ' + txt);
  const msgs = (await W.admin.json('/api/contracts/' + ID + '/messages')).messages;
  const m = msgs.find(x => String(x.id) === String(mid));
  assert.ok(!(m && m.meta && m.meta.readAt), 'our note reads "Read" though only a reading copy touched it');
});
test('R11-4 nor tell our side it is typing in their room', async () => {
  const r = await fetch(h.base + '/api/shares/' + view + '/live/beat', { method: 'POST', headers: { 'content-type': 'application/json', Origin: h.base }, body: JSON.stringify({ k: 'general', typing: true }) });
  assert.notEqual(r.status, 204, 'a reading copy\'s "typing" was passed to our side');
});
test('R11-4 [control] their own link stamps it', async () => {
  const r = await fetch(h.base + '/api/shares/' + tok + '/read', { method: 'POST', headers: { 'content-type': 'application/json', Origin: h.base }, body: JSON.stringify({ ids: [mid] }) });
  assert.equal(r.status, 200, await r.text());
});
