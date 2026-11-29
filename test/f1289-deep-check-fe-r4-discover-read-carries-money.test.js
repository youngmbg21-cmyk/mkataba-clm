/* DEEP CHECK ROUND 4, FRESH EYES (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-fe-r4-discover-read-carries-money.test.js
   THE PROMISE: Jambo is never handed a money figure in its prompt for a person without money rights (structured
   figures — the record's money blanks — not the paper's own wording, which is out of scope).
   THE FAULT: Discover's read (POST /api/ai/column, and the same colWording behind the alerts' reads) builds the
   model's DOCUMENT from contractFullBody(stored record), which joins every `c.fields` value — the template's money
   blank among them — whoever asks. A no-money Editor asking "What is the contract value?" over a contract whose
   paper carries no figure hands the model "78000000" from the record, and the answer comes back to them.
   (The R4 tool finding covered get_contract / compare_contracts inside the chat; this is a separate route.) */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');
let h, W;
const WORDS = ('The Supplier shall deliver goods to the Buyer\'s coastal outlets on the days agreed in writing, '
  + 'and the Buyer shall pay each invoice within thirty days of receipt. ').repeat(3);
before(async () => { h = await startHati(); W = await seedWorkspace(h); });
after(async () => { await h.stop(); });
test('the no-money reader\'s Discover read hands the model no figure from the record', async () => {
  h.ai.reset();
  const r = await W.novalues.raw('/api/ai/column', { method: 'POST', body: { question: 'What does the agreement say about price?', ids: ['MK-B2'], texts: { 'MK-B2': WORDS } } });
  const sent = h.ai.allPayloadText();
  assert.ok(sent.length > 0, 'a model call was made (status ' + r.status + ')');
  assert.ok(WORDS.slice(0, 40).split(' ').every(w => sent.includes(w)), 'control: the paper\'s own words reached the model');
  assert.doesNotMatch(sent, /78[,. ]?000[,. ]?000/, 'the prompt for a reader without money rights carries MK-B2\'s stored 78,000,000 (c.fields.value via contractFullBody)');
});
