/* DEEP CHECK ROUND 26 — FRESH EYES (separate reviewer, 30 Nov 2026). Run: node --test test/f1338-deep-check-fe-r26-server-asks-the-form.test.js
   THE PROMISE: a company standard's paper signs only over a complete form — signBlockers' 'fields' row on our page, the
   portal's own refusal on theirs — and Flow rule 5 says the check is on the server.
   THE FAULT: neither PUT /api/contracts/:id (our signature) nor POST /api/shares/:token/respond (theirs) asked the form at
   all, so a save or an answer sent without the page signed over a required box still empty.
   DECIDED BY CLAUDE'S RECOMMENDATION (manager, on the owner's "use your recommendations"): the server refuses both
   signatures while a required box is owed; an answer the paper already carries (Fill in's c.fills, templateFormAnswered)
   counts as answered, as on the page. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso, bothSides, signOurs } = require('./f1292-deep-check-r6-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

const FORM = () => ({ templateId: 't1', templateVersionId: 'v1', templateName: 'Supply standard', versionNumber: 1,
  blocks: [{ orderIndex: 0, blockType: 'fixed_text', content: 'The client is {{client_name}}.' }],
  fields: [{ fieldKey: 'client_name', label: 'Client name', fieldType: 'short_text', required: true }], values: {} });
const fresh = (id, over = {}) => ({ id, name: 'Supply on the standard', counterparty: 'Nandi Dairy', folder: 'proc', status: 'Under Review',
  value: 100000, valueType: 'standard', redlineText: '<p>The client is <span class="hati-field">client name</span>.</p>', format: 'rich',
  fields: {}, metadata: { value: 100000, currency: 'KES' }, audit: [], signatures: [], templateForm: FORM(), ...over });

test('fe-r26 our signature is refused while a required form box is owed, and taken once the paper answers it', async () => {
  const r0 = await put(W.unrestricted, fresh('MK-F26A', { signerPlan: bothSides(W) }), 0);
  assert.equal(r0.status, 200, 'the contract is saved: ' + r0.text);
  let [c, v] = await get(W.unrestricted, 'MK-F26A');
  const r = await put(W.unrestricted, signOurs(W, c), v);
  [c] = await get(W.admin, 'MK-F26A');
  assert.equal(r.status, 409, `our signature went through over an empty required box (status ${c.status}): ${r.text}`);
  assert.match(r.json.error, /Client name/, 'the refusal names the box');
  assert.equal((c.signatures || []).length, 0, 'nothing was signed');
  /* Fill in answered it on the paper (c.fills "f:<key>~<n>"): answered, as the page reads it */
  [c, v] = await get(W.unrestricted, 'MK-F26A');
  c.fills = { p1: { 'f:client_name~0': 'Brava Africa Ltd' } };
  const r2 = await put(W.unrestricted, signOurs(W, c), v);
  assert.equal(r2.status, 200, 'the paper carries the answer, so our signature is taken: ' + r2.text);
});

test('fe-r26 their signature on the sign link is refused while a required form box is owed', async () => {
  const id = 'MK-F26B';
  const plan = [{ id: 'cp1', party: 'counterparty', order: 1, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false },
    { id: 'us1', party: 'internal', order: 2, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false }];
  assert.equal((await put(W.admin, fresh(id, { signerPlan: plan }), 0)).status, 200);
  const [full] = await get(W.unrestricted, id);
  const link = await W.unrestricted.json('/api/shares', { method: 'POST', body: {
    payload: { v: 1, kind: 'hati-share', purpose: 'sign', purposeChosen: 'sign', at: iso(), docHash: 'x',
      contract: { id, name: full.name, templateForm: full.templateForm, redlineText: full.redlineText, format: 'rich' } },
    recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, channel: 'link', purpose: 'sign' } });
  assert.ok(link.token, 'a signing link: ' + JSON.stringify(link));
  const sign = () => h.client('grace').raw('/api/shares/' + link.token + '/respond', { method: 'POST', body: {
    kind: 'hati-response', id, action: 'sign', name: 'Grace Njeri', email: 'grace@client.co.ke', signature: { type: 'type', value: 'Grace Njeri' } } });
  const r1 = await sign();
  const [c] = await get(W.admin, id);
  assert.equal(r1.status, 409, `their signature went through over an empty required box (${(c.signerPlan || []).find(x => x.id === 'cp1').signed ? 'their step marked signed' : 'stored'}): ${JSON.stringify(r1.json)}`);
  assert.match(r1.json.error, /Client name/, 'they are told which box to fill');
  /* they fill it on their link's form: then their signature is taken */
  const f = await h.client('grace').raw('/api/shares/' + link.token + '/template-values', { method: 'POST', body: { values: { client_name: 'Nandi Dairy Ltd' } } });
  assert.equal(f.status, 200, 'their answer is kept: ' + f.text);
  const r2 = await sign();
  assert.equal(r2.status, 200, 'the box is answered, so they sign: ' + JSON.stringify(r2.json));
});
