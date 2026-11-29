/* DEEP CHECK ROUND 2, FRESH EYES — R2-2 (found 29 Nov 2026; red on today's code). Run: node --test --test-reporter=spec test/deep-check/fe-r2-import-refile.test.js
   FRESH EYES — the archive-import reader re-files a contract by Jambo's guess of
   its type, with no re-file right and no scope check: a restricted Editor can
   move a contract they see into a private stream nobody but its people see. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, startScriptedAi, seedWorkspace } = require('../helpers');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LONG = ('This retail distributor agreement between Highland Corporate Ltd and a retailer covers listing and sales of '
  + 'finished goods in modern trade. Invoices are payable within thirty days. ').repeat(4);
function answer(body) {
  const tool = (body.tool_choice && body.tool_choice.name) || '';
  const tu = input => [{ type: 'tool_use', id: 'tu_' + tool, name: tool, input }];
  if (tool === 'file_contract') return tu({ counterparty: 'Kabras Sugar', contractType: 'Retail distributor agreement',
    confidence: { counterparty: 'high', contractType: 'high' } });
  return tu({});
}
let ai, h, W;
before(async () => {
  ai = await startScriptedAi(); ai.script(...Array(20).fill(answer));
  h = await startHati({ ANTHROPIC_BASE_URL: ai.base });
  W = await seedWorkspace(h, { approvalRules: [] });
  const r = await W.admin.raw('/api/private-streams/sales', { method: 'PUT', body: { on: true, ids: [String(W.users.unrestricted.id)] } });
  assert.equal(r.status, 200, r.text);
});
after(async () => { await h.stop(); await ai.stop(); });

test('a restricted Editor without the re-file right cannot move MK-A2 out of their stream (control: PUT refuses)', async () => {
  const cur = await W.restricted.json('/api/contracts/MK-A2');
  const r = await W.restricted.raw('/api/contracts/MK-A2', { method: 'PUT', body: { contract: { ...cur, folder: 'sales' }, baseVersion: cur._v } });
  assert.ok(r.status === 403, 'PUT refuses the move: ' + r.status);
});

test('…but the import reader moves it into the private stream for them', async () => {
  const q = await W.restricted.json('/api/import/read', { method: 'POST', body: { items: [{ contractId: 'MK-A2', text: LONG, folderAuto: true }] } });
  assert.deepEqual(q.queued, ['MK-A2']);
  let row = null;
  for (let i = 0; i < 100; i++) { const x = await W.unrestricted.raw('/api/contracts/MK-A2'); if (x.status === 200 && x.json.migration && x.json.migration.readAt) { row = x.json; break; } await sleep(80); }
  // the contract was re-filed into 'sales' (private) by a person with no re-file right and no access to 'sales'
  assert.notEqual(row && row.folder, 'sales', 'MK-A2 was re-filed into the private stream sales by the restricted member');
});
