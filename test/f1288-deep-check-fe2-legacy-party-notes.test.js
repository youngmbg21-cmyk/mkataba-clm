/* A copy stored before R3-3 for a NON-first party's link carries that party's notes untagged (the old builder
   filtered to opts.partyId — refreshLiveShareQuietly passes s.partyId). srvThreadsForShare now reads an untagged
   note as the FIRST party's, so Nordfrakt's own link loses Nordfrakt's own notes until the next refresh. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');
const PARTIES = [
  { id: 'py_us', name: 'Highland Corporate Ltd', side: 'ours' },
  { id: 'py_a', name: 'Juno Limited', side: 'theirs', involvement: 'negotiate' },
  { id: 'py_b', name: 'Nordfrakt AB', side: 'theirs', involvement: 'negotiate' },
];
let h, W;
before(async () => {
  h = await startHati();
  W = await seedWorkspace(h, { approvalRules: [], contracts: [{ id: 'MK-77', name: 'Haul', counterparty: 'Juno Limited', folder: 'proc',
    value: 1, valueType: 'standard', status: 'Under Review', template: 'RM', fields: {}, metadata: {}, comments: [], audit: [],
    signatures: [], obligations: [], rounds: [], parties: PARTIES }] });
});
after(async () => { await h.stop(); });
test('Nordfrakt keeps the note it was sent on a copy stored the old way', async () => {
  const thread = [{ who: 'Amina', side: 'owner', visibility: 'shared', at: '2026-11-01T09:00:00Z', text: 'NOTE FOR NORDFRAKT' }];
  const r = await W.admin.json('/api/shares', { method: 'POST', body: { partyId: 'py_b', purpose: 'negotiate', channel: 'link',
    recipient: { name: 'Lars', email: 'lars@nordfrakt.example' },
    payload: { kind: 'hati-share', org: 'Highland', purpose: 'negotiate', contract: { id: 'MK-77', name: 'Haul', counterparty: 'Juno Limited',
      changes: [{ id: 'CHG-1', clauseId: 'c1', status: 'accepted', authorSide: 'owner', thread }] } } } });
  assert.ok(r.token, JSON.stringify(r));
  const d = await (await fetch(h.base + '/api/shares/' + r.token)).json();
  const ch = (d.payload.contract.changes || []).find(x => x.id === 'CHG-1');
  assert.ok(ch, 'change served');
  assert.ok((ch.thread || []).some(m => m.text === 'NOTE FOR NORDFRAKT'), 'Nordfrakt\'s own note is gone from Nordfrakt\'s link: ' + JSON.stringify(ch.thread));
});
