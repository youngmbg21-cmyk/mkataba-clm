/* DEEP CHECK ROUND 5 — R5-7 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 5"); red at the parent: test/*.test.js did not reach test/deep-check). Run: node --test test/f1291-deep-check-r5-7-light-copy-saved-over.test.js
   THE PROMISE (THE LIGHT LIST): the list's light copy never saves over the full record.
   THE FAULT: PUT /api/contracts/:id drops the `_light` mark and stores what came. Only signedCopy.text is kept from the stored
   record; a light row saved back loses the uploaded file (upload.dataUrl), its read text (upload.extractedText) and the
   comments. The page's restoreHeavyFields is the only thing in the way. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./f1291-deep-check-r5-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R5-7 saving the list row back keeps the file, its text and the comments', async () => {
  const E = W.unrestricted;
  const nc = { id: 'MK-960', name: 'Uploaded lease', counterparty: 'Acme', folder: 'proc', value: 0, valueType: 'none', status: 'Under Review', source: 'upload',
    upload: { fileName: 'lease.pdf', dataUrl: 'data:application/pdf;base64,JVBERi0xLjQK', extractedText: 'The tenant shall pay rent monthly.' },
    comments: [{ id: 'k1', by: 'Amina', text: 'Check clause 4', at: new Date().toISOString() }], audit: [], fields: {}, metadata: {} };
  assert.equal((await E.raw('/api/contracts/MK-960', { method: 'PUT', body: { contract: nc, baseVersion: 0 } })).status, 200, 'setup');
  const list = await E.json('/api/contracts');
  const row = (Array.isArray(list) ? list : (list.rows || list.contracts || [])).find(x => x.id === 'MK-960');
  assert.ok(row && row._light, 'setup: the list row is the light copy');
  const v = row._v; const c = { ...row }; delete c._v;
  await E.raw('/api/contracts/MK-960', { method: 'PUT', body: { contract: c, baseVersion: v } });
  const full = await E.json('/api/contracts/MK-960');
  assert.ok(full.upload && full.upload.dataUrl, 'the uploaded file was wiped');
  assert.ok(full.upload && full.upload.extractedText, 'its read text was wiped');
  assert.equal((full.comments || []).length, 1, 'the comments were wiped');
});
