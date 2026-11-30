/* DEEP CHECK ROUND 2, FRESH EYES — R2-2 (found 29 Nov 2026; red on today's code). Run: node --test --test-reporter=spec test/f1287-deep-check-fe-r2-import-refile.test.js
   FRESH EYES — the archive-import reader re-files a contract by Jambo's guess of
   its type, with no re-file right and no scope check: a restricted Editor can
   move a contract they see into a private stream nobody but its people see. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');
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

test('the import reader reads only imports: a contract that is not one is not queued, nor rewritten', async () => {
  const q = await W.restricted.json('/api/import/read', { method: 'POST', body: { items: [{ contractId: 'MK-A2', text: LONG, folderAuto: true }] } });
  assert.deepEqual(q.queued, [], 'MK-A2 is no import: the reader leaves it alone');
});

test('a real import is never filed into a stream its importer cannot open; the trail says why', async () => {
  const imp = { id: 'MK-IM1', name: 'Scanned distributor agreement', counterparty: '', folder: 'proc', status: 'Signed',
    value: 0, valueType: 'none', template: 'upload', expiry: null, fields: {}, metadata: {}, comments: [], signatures: [],
    /* an import is born sealed 'MIGRATED', as the Import page files one (Deep Check round 5: a save cannot only say Signed) */
    obligations: [], rounds: [], audit: [], hash: 'MIGRATED',
    /* re-pointed (Deep Check R22 fresh eyes, FE22-2): the reader reads an import the page filed for it ('queued'), in its file's own words */
    upload: { fileName: 'scan.pdf', extractedText: LONG }, migration: { needsReview: true, reading: 'queued' } };
  const put = await W.restricted.raw('/api/contracts/MK-IM1', { method: 'PUT', body: { contract: imp, baseVersion: 0 } });
  assert.equal(put.status, 200, put.text);
  const q = await W.restricted.json('/api/import/read', { method: 'POST', body: { items: [{ contractId: 'MK-IM1', text: LONG, folderAuto: true }] } });
  assert.deepEqual(q.queued, ['MK-IM1']);
  let row = null;
  for (let i = 0; i < 100; i++) { const x = await W.restricted.raw('/api/contracts/MK-IM1'); if (x.status === 200 && x.json.migration && x.json.migration.readAt) { row = x.json; break; } await sleep(80); }
  assert.ok(row, 'the import was read and the importer still opens it');
  assert.equal(row.folder, 'proc', 'kept in the importer\'s own stream, not moved into the private one');
  assert.ok((row.audit || []).some(a => /Kept in proc/.test(a.detail || '')), 'the trail says why it was not moved');
});
