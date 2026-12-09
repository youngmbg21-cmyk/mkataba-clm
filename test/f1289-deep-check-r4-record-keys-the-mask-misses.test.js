/* DEEP CHECK ROUND 4 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-r4-record-keys-the-mask-misses.test.js
   THE PROMISE (SECURITY.md, "Value visibility"): for a member without can_view_values the server strips "the contract
   value and value type, money-mapped template blanks, extracted metadata amounts".
   THE FAULT: maskContractValues deletes metadata.value and metadata.currency only. Two more copies of the amount ride
   the same metadata block untouched:
     · metadata.templateFields.value — written by a request lane's mint beside fields.value (intakeAnswersOnto) and
       by the template fill;
     · metadata.sourceSpans.value — the phrase the reader read the amount from ("KES 78,000,000 payable …"), shown
       under the field on the confirm screen.
   And a request's own answers carry the amount the asker stated (GET /api/intake → answers.value) to every editor
   of the stream, whose contract will be minted with that same value masked. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h);
  const c = await W.admin.json('/api/contracts/MK-B2');
  c.metadata = { ...c.metadata, templateFields: { value: '78000000', party: 'Navira' }, sourceSpans: { value: 'a total price of KES 78,000,000 payable monthly' } };
  const r = await W.admin.raw('/api/contracts/MK-B2', { method: 'PUT', body: { contract: c, baseVersion: c._v } });
  assert.equal(r.status, 200, r.text.slice(0, 200));
});
after(async () => { await h.stop(); });

test('metadata.templateFields.value is stripped like fields.value', async () => {
  const r = await W.novalues.json('/api/contracts/MK-B2');
  assert.equal(r.fields.value, undefined, 'control: the money blank itself is stripped');
  assert.equal((r.metadata.templateFields || {}).value, undefined, 'the copy under metadata.templateFields reached them: ' + JSON.stringify(r.metadata.templateFields));
});
test('metadata.sourceSpans.value (the phrase the amount was read from) is stripped too', async () => {
  const r = await W.novalues.json('/api/contracts/MK-B2');
  assert.equal((r.metadata.sourceSpans || {}).value, undefined, 'the amount\'s source phrase reached them: ' + JSON.stringify(r.metadata.sourceSpans));
});
test('a request\'s stated value does not reach an editor without money', async () => {
  const made = await W.admin.json('/api/intake', { method: 'POST', body: { title: 'Coast listing', need: 'A supply deal', counterparty: 'Navira',
    folder: 'sales', answers: { party: 'Navira Supermarkets', value: '91000000' } } });
  assert.ok(made && (made.id || made.request), 'control: request filed ' + JSON.stringify(made).slice(0, 160));
  /* RE-POINTED 2 Dec 2026 (owner's ruling "Asker, handler, admins"; f1415): the editor sees it once it is handed to them */
  const rq = made.request || made;
  await W.admin.json('/api/intake/' + rq.id, { method: 'PATCH', body: { status: rq.status, assignee: W.users.novalues.id } });
  const r = await W.novalues.raw('/api/intake');
  assert.match(r.text, /Coast listing/, 'control: they see the request');
  assert.ok(!/91000000/.test(r.text), 'the request\'s stated value reached them');
});
