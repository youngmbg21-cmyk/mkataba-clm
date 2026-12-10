/* DEEP CHECK ROUND 11 — R11-1 (found 30 Nov 2026). Run: node --test test/f1305-deep-check-r11-1-done-hands-over-any-note.test.js
   THE PROMISE: a link reads and touches only its own room — an adviser's notes are the adviser's alone, the other side
   never sees one; another party's room is that party's; no link is ever handed another link's key.
   THE FAULT: "Done" from their page (PATCH /api/shares/:token/messages/:mid) finds the note by its number on the
   whole contract and asks no room (only their team's room is walled). The other side marks an adviser's note Done,
   and the answer hands back the whole stored row: the adviser's words AND the adviser's link token — which opens
   the adviser's link. The adviser does the same to the other side's notes. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');
const { make } = require('./f1293-deep-check-fe-r7-steps');
let h, W, cpTok, adTok, adNote, cpNote;
const share = body => W.admin.raw('/api/shares', { method: 'POST', body });
const env = (purpose, extra) => ({ v: 1, kind: 'hati-share', purpose, purposeChosen: purpose, org: 'Highland Corporate Ltd',
  sharedBy: 'Amina Otieno', at: new Date().toISOString(),
  contract: { id: 'MK-R111', name: 'Raw Milk Collection', redlineText: 'Article 1\n\nWords.', format: 'text', ...extra } });
const call = (tok, path, method, body) => fetch(h.base + '/api/shares/' + tok + path, { method,
  headers: { 'content-type': 'application/json', Origin: h.base }, body: JSON.stringify(body) }).then(async r => ({ status: r.status, text: await r.text() }));
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  await make(W, 'MK-R111', []);
  const cp = await share({ payload: env('negotiate'), channel: 'link', recipient: { name: 'Nandi Dairy' }, durable: true, purpose: 'negotiate' });
  assert.equal(cp.status, 200, cp.text); cpTok = cp.json.token;
  const ad = await share({ payload: env('advise', { adviseOn: ['cl_1'], adviseBody: '<p>Article 1</p>' }),
    channel: 'link', recipient: { name: 'Outside Counsel' }, durable: true, purpose: 'advise' });
  assert.equal(ad.status, 200, ad.text); adTok = ad.json.token;
  const a = await call(adTok, '/messages', 'POST', { topic: 'general', body: 'ADVICE: do not give them 45 days', author: 'Counsel' });
  assert.equal(a.status, 200, a.text); adNote = JSON.parse(a.text).message.id;
  const c = await call(cpTok, '/messages', 'POST', { topic: 'general', body: 'FROM-NANDI: our floor is 40', author: 'Nandi' });
  assert.equal(c.status, 200, c.text); cpNote = JSON.parse(c.text).message.id;
});
after(async () => { if (h) await h.stop(); });

test('R11-1 the other side cannot mark an adviser\'s note Done, nor be handed its words or its link', async () => {
  const r = await call(cpTok, '/messages/' + adNote, 'PATCH', { done: true });
  assert.ok(!r.text.includes('ADVICE:'), 'the adviser\'s words were handed to the other side: ' + r.text.slice(0, 300));
  assert.ok(!r.text.includes(adTok), 'the adviser\'s link token was handed to the other side');
  assert.notEqual(r.status, 200, 'the other side marked the adviser\'s note Done');
});
test('R11-1 an adviser cannot mark the other side\'s note Done, nor be handed it', async () => {
  const r = await call(adTok, '/messages/' + cpNote, 'PATCH', { done: true });
  assert.ok(!r.text.includes('FROM-NANDI'), 'the other side\'s words were handed to the adviser: ' + r.text.slice(0, 300));
  assert.ok(!r.text.includes(cpTok), 'the other side\'s link token was handed to the adviser');
  assert.notEqual(r.status, 200, 'the adviser marked the other side\'s note Done');
});
test('R11-1 [control] the other side marks its own room\'s note Done, and its answer carries no link token', async () => {
  const r = await call(cpTok, '/messages/' + cpNote, 'PATCH', { done: true });
  assert.equal(r.status, 200, r.text);
  assert.ok(!r.text.includes('"token"'), 'a link token rides the answer: ' + r.text.slice(0, 300));
});
