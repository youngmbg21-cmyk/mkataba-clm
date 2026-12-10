/* DEEP CHECK ROUND 11 — R11-2 (found 30 Nov 2026). Run: node --test test/f1305-deep-check-r11-2-duties-open-on-our-desk.test.js
   THE PROMISE: Where we are and its Who does what are the OVERLAP — what every party may see; a change still on our
   desk (held by review, a contributor's suggestion, never sent) never reaches the other side, not even as a hint; a
   refusal says why and what to do, and its way forward leads somewhere real.
   THE FAULT: their Who does what reads a clause as "Wording open — settled in Redlines" from EVERY pending change on
   our record (dutyOpenNums over c.changes), sent or not. A change we have not sent tells them that clause 1 is being
   argued, their Agree is refused ("still being argued in Redlines"), and their Redlines has nothing on clause 1. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');
const { make } = require('./f1293-deep-check-fe-r7-steps');
let h, W, tok, key;
const ID = 'MK-R112';
const triage = { steps: { oblig: { ok: true, found: [{ desc: 'Nandi Dairy delivers milk every morning', quote: 'Nandi Dairy delivers milk.', clause: '1', party: 'them' }] } } };
const unsent = { id: 'ch_desk', status: 'pending', authorSide: 'owner', clauseNumber: '1', clauseLabel: '1. Delivery', kind: 'edit',
  original: 'Nandi Dairy delivers milk.', proposed: 'Nandi Dairy delivers milk by 6 am.', createdAt: new Date().toISOString() };
const call = (path, method, body) => fetch(h.base + '/api/shares/' + tok + path, { method: method || 'GET',
  headers: { 'content-type': 'application/json', Origin: h.base }, body: body ? JSON.stringify(body) : undefined }).then(async r => ({ status: r.status, text: await r.text() }));
const getJson = async () => { const r = await fetch(h.base + '/api/shares/' + tok); return r.json(); };
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  await make(W, ID, [], { triage, changes: [unsent] });
  /* the link they hold carries no change: the one on clause 1 never left our desk */
  const s = await W.admin.raw('/api/shares', { method: 'POST', body: { payload: { kind: 'hati-share', purpose: 'negotiate', purposeChosen: 'negotiate',
    contract: { id: ID, name: 'Milk supply', changes: [] } }, channel: 'link', recipient: { name: 'Grace Njeri' }, durable: true, purpose: 'negotiate' } });
  assert.equal(s.status, 200, s.text); tok = s.json.token;
});
after(async () => { if (h) await h.stop(); });

test('R11-2 [control] the duty is on their page', async () => {
  const j = await getJson();
  assert.ok(j.duties && j.duties.read && j.duties.rows.length === 1, JSON.stringify(j.duties));
  key = j.duties.rows[0].key;
});
test('R11-2 a change still on our desk does not read as "Wording open" on their page', async () => {
  const j = await getJson();
  assert.notEqual(j.duties.rows[0].state, 'open', 'their page says clause 1 is argued in Redlines over a change they were never sent');
});
test('R11-2 and their Agree is not refused over it', async () => {
  const j = await getJson(); key = j.duties.rows[0].key;
  const r = await call('/duties', 'POST', { key, answer: 'yes' });
  assert.equal(r.status, 200, 'their answer was refused over a change they were never sent: ' + r.text.slice(0, 200));
});
