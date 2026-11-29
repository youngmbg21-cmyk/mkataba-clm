/* DEEP CHECK ROUND 3 — R3-1 (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/f1288-deep-check-r3-status-page-unsent.test.js
   THE STATUS PAGE TELLS THEM OF ASKS THEY WERE NEVER SENT. "Where the deal stands"
   (GET /deal/:token, a public page every party reads) counts and names every change of
   ours on the stored record: one an internal reviewer HELD, one still being drafted (never
   sent), and a colleague's suggestion the lead has not adopted — "Still open · 9.
   Exclusivity … waiting on them". The negotiation link itself strips all three
   (srvLinkStrip), so the other side reads a point open on the status page that their own
   copy of the contract does not carry: they learn a review / an unsent draft exists. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, FOLDER_A } = require('./helpers');

const T0 = '2026-11-01T09:00:00.000Z';          // the round that was sent
const LATER = '2026-11-10T09:00:00.000Z';       // filed after it, so never sent
const BODY = '<h1>Cane Supply Agreement</h1><p>Between Highland Corporate Ltd and Nordfrakt Logistik AB</p>'
  + '<h2>4. Payment Terms</h2><p>Undisputed invoices are payable within thirty (30) days.</p>'
  + '<h2>9. Exclusivity</h2><p>Neither party is exclusive.</p>'
  + '<h2>11. Non-compete</h2><p>There is no non-compete.</p>'
  + '<h2>12. Audit Rights</h2><p>No audit rights apply.</p>';
const ch = (id, label, over) => ({ id, clauseId: 'c-' + id, clauseLabel: label, type: 'edit', changeType: 'modify',
  status: 'pending', authorSide: 'owner', author: 'Amina Otieno', summary: 'our ask', createdAt: LATER, ...over });
const CONTRACT = {
  id: 'MK-S1', name: 'Cane Supply Agreement', counterparty: 'Nordfrakt Logistik AB', template: 'WH',
  status: 'Under Review', folder: FOLDER_A, fields: {}, metadata: {}, rounds: [], versions: [], signatures: [],
  value: 4800000, valueType: 'standard', redlineText: BODY, format: 'rich', audit: [], comments: [],
  negotiation: { round: 2, turn: 'counterparty', turnAt: T0, rounds: [{ n: 1, at: T0, changes: [] }] },
  changes: [
    ch('SENT1', '4. Payment Terms', { createdAt: '2026-10-20T09:00:00.000Z' }),              // really sent
    ch('HELD1', '9. Exclusivity', { review: { verdict: 'held', by: 'Boss', at: LATER } }),   // held by our reviewer
    ch('DRAFT1', '11. Non-compete'),                                                         // a draft, never sent
  ],
};
let h, W, page;
before(async () => {
  h = await startHati();
  W = await seedWorkspace(h, { contracts: [CONTRACT], approvalRules: [] });
  const st = await W.admin.json('/api/shares', { method: 'POST', body: { payload: { v: 1, kind: 'hati-share', purpose: 'status',
    purposeChosen: 'status', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(), contract: { id: 'MK-S1' } },
    recipient: { name: 'Ola Nordmann', email: 'ola@nordfrakt.se' }, channel: 'link', purpose: 'status', expiryDays: 14 } });
  assert.ok(st && st.token, 'a status link is minted: ' + JSON.stringify(st).slice(0, 200));
  page = await h.client('them').raw('/deal/' + st.token);
  assert.equal(page.status, 200);
});
after(async () => { await h.stop(); });

test('the point they were sent is on the page (the check can see a point)', () => {
  assert.ok(page.text.includes('Payment Terms'), 'the sent ask is named');
});
test('an ask our reviewer HELD is not on the page they read', () => {
  assert.ok(!page.text.includes('Exclusivity'), 'the held ask "9. Exclusivity" is named on the public status page');
});
test('an ask of ours never sent is not on the page they read', () => {
  assert.ok(!page.text.includes('Non-compete'), 'the unsent draft "11. Non-compete" is named on the public status page');
});
