/* DEEP CHECK ROUND 4 (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/deep-check/r4-amendment-new-value.test.js
   THE PROMISE: a reader without money rights receives no money field (maskContractValues strips the value, the
   money blanks, metadata amounts, a counter-offer, stamps, the trail's amounts, a duty's amount).
   THE FAULT: an amendment files no value of its own — the new figure is its suggestion `c.amendFacts.value`
   (with its currency), which the approval rules and the signing limit read as the amendment's value
   (approvalValueView / srvApprovalValueView). maskContractValues does not know the key: the figure reaches the
   no-money reader on the record and on the list; in the browser the signing-limit sentence prints it
   (signCapBlocker → approvalValueView → "This contract is KES 99,000,000 …"). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, FIXTURES } = require('../helpers');

let h, W;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  const k = JSON.parse(JSON.stringify(FIXTURES.find(c => c.id === 'MK-B2')));
  Object.assign(k, { id: 'MK-B9', name: 'Amendment No. 1', parentId: 'MK-B1', relation: 'amendment', status: 'Draft', value: 0,
    fields: {}, metadata: { currency: 'KES' }, amendFacts: { value: 99000000, currency: 'KES' } });
  const r = await W.admin.raw('/api/contracts/MK-B9', { method: 'PUT', body: { contract: k, baseVersion: 0 } });
  assert.equal(r.status, 200, r.text.slice(0, 200));
});
after(async () => { await h.stop(); });

test('the amendment\'s new value never reaches a reader without money', async () => {
  const a = await W.admin.json('/api/contracts/MK-B9');
  assert.equal(a.amendFacts && a.amendFacts.value, 99000000, 'control: stored and an admin reads it');
  const r = await W.novalues.raw('/api/contracts/MK-B9');
  assert.equal(r.status, 200);
  assert.ok(!/99000000/.test(r.text), 'the record carried the amendment\'s new value to them: ' + JSON.stringify(r.json.amendFacts));
  const l = await W.novalues.raw('/api/contracts?limit=200');
  assert.ok(!/99000000/.test(l.text), 'the list carried it');
});
