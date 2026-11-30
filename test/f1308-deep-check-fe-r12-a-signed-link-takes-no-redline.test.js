/* DEEP CHECK ROUND 12 — fresh eyes (separate reviewer, 30 Nov 2026). Run: node --test test/f1308-deep-check-fe-r12-a-signed-link-takes-no-redline.test.js
   THE PROMISE: once anybody has signed, no change can be added or decided — in the browser AND on the server.
   THE FAULT: the counterparty's answer route (POST /api/shares/:token/respond) refused only an EXECUTED contract, a
   handover or a link retired by a signing link. Between the first signature and the last, a negotiation link still
   took proposed wording and decisions, said "ok" to the other side, and our browser then refused every one of them
   quietly (the funnel's freeze) — their redline was "sent" and never landed. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, signOurs } = require('./f1292-deep-check-r6-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('fe-r12 after our signature, their negotiation link takes no new wording and no decisions', async () => {
  const id = 'MK-FE12A';
  const c0 = { id, name: 'Milk supply', counterparty: 'Nandi Dairy', folder: 'proc', status: 'Under Review', value: 600000,
    valueType: 'standard', template: null, redlineText: 'SUPPLY\n\n1. Nandi Dairy delivers milk.\n\n2. Payment within thirty days.', format: 'text',
    fields: {}, metadata: { currency: 'KES' }, audit: [], signatures: [], rounds: [], obligations: [], changes: [] };
  assert.equal((await W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: c0, baseVersion: 0 } })).status, 200);
  const link = await W.unrestricted.json('/api/shares', { method: 'POST', body: {
    payload: { kind: 'hati-share', purpose: 'negotiate', contract: { id, name: 'Milk supply' } },
    recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, channel: 'link', purpose: 'negotiate', durable: true } });
  assert.ok(link.token, 'a negotiation link: ' + JSON.stringify(link));
  const early = await h.client('grace').raw('/api/shares/' + link.token + '/respond', { method: 'POST', body: {
    kind: 'hati-response', id, action: 'changes', name: 'Grace Njeri',
    negoProposed: [{ id: 'CHG-900', clauseId: 'x', changeType: 'modify', oldText: 'Payment within thirty days.', newText: 'Payment within sixty days.' }] } });
  assert.equal(early.status, 200, 'before anybody signs, their wording is taken as always: ' + early.text);
  const [c, v] = await get(W.unrestricted, id);
  const signed = await put(W.unrestricted, signOurs(W, c), v);
  assert.equal(signed.status, 200, 'we sign first: ' + signed.text);
  const ask = await h.client('grace').raw('/api/shares/' + link.token + '/respond', { method: 'POST', body: {
    kind: 'hati-response', id, action: 'changes', name: 'Grace Njeri',
    negoProposed: [{ id: 'CHG-901', clauseId: 'x', changeType: 'modify', oldText: 'Payment within thirty days.', newText: 'Payment within ninety days.' }] } });
  assert.equal(ask.status, 409, 'new wording after a signature is refused at the link, with the reason: ' + ask.text);
  assert.match(String(ask.json && ask.json.error), /signed/i);
  const dec = await h.client('grace').raw('/api/shares/' + link.token + '/respond', { method: 'POST', body: {
    kind: 'hati-response', id, action: 'decisions', name: 'Grace Njeri', negoDecisions: [{ id: 'CHG-001', status: 'rejected' }] } });
  assert.equal(dec.status, 409, 'a decision after a signature is refused at the link: ' + dec.text);
  const list = await W.admin.json('/api/shares/pending');
  assert.ok(!list.some(x => x.token === link.token && JSON.stringify(x.response || {}).includes('CHG-901')),
    'nothing after the signature is left waiting for our browser to refuse quietly');
});
