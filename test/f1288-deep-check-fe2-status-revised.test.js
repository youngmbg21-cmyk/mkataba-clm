/* A draft a solo card-Send kept back (negotiation.holdIds) never left, yet the public status page names it. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, FOLDER_A } = require('./helpers');
const T0 = '2026-11-01T09:00:00.000Z';
const BODY = '<h1>Cane</h1><h2>4. Payment Terms</h2><p>x</p><h2>9. Exclusivity</h2><p>y</p>';
const ch = (id, label, over) => ({ id, clauseId: 'c-' + id, clauseLabel: label, type: 'edit', changeType: 'modify',
  status: 'pending', authorSide: 'owner', author: 'Amina', summary: 'our ask', createdAt: '2026-10-20T09:00:00.000Z', ...over });
const CONTRACT = { id: 'MK-R1', name: 'Cane', counterparty: 'Nordfrakt AB', template: 'WH', status: 'Under Review', folder: FOLDER_A,
  fields: {}, metadata: {}, rounds: [], versions: [], signatures: [], value: 1, valueType: 'standard', redlineText: BODY, format: 'rich',
  audit: [], comments: [],
  /* the card Send sent SENT1 alone at T0 and kept HOLD1 back (negoHoldOthers) */
  negotiation: { round: 1, turn: 'counterparty', turnAt: T0 },
  changes: [ch('SENT1', '4. Payment Terms'), ch('REV1', '9. Exclusivity', { createdAt: '2026-11-05T09:00:00.000Z', revisions: [{ seq: 1, createdAt: '2026-10-20T09:00:00.000Z', newText: 'v1' }] })] };
let h, page;
before(async () => {
  h = await startHati();
  const W = await seedWorkspace(h, { contracts: [CONTRACT], approvalRules: [] });
  const st = await W.admin.json('/api/shares', { method: 'POST', body: { payload: { v: 1, kind: 'hati-share', purpose: 'status',
    purposeChosen: 'status', org: 'Us', sharedBy: 'Amina', at: new Date().toISOString(), contract: { id: 'MK-R1' } },
    recipient: { name: 'Ola', email: 'ola@nordfrakt.se' }, channel: 'link', purpose: 'status', expiryDays: 14 } });
  page = await h.client('them').raw('/deal/' + st.token);
});
after(async () => { await h.stop(); });
test('sent ask shown', () => assert.ok(page.text.includes('Payment Terms')));
test('a sent ask we revised since (not yet resent) is still open on their status page — they hold v1', () =>
  assert.ok(page.text.includes('Exclusivity'), 'REV1 was sent at round 1 (its first version predates turnAt) but the status page drops it'));
