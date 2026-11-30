'use strict';
/* DEEP CHECK ROUND 18, fresh eyes lead (e) — MONEY THAT ADDS UP (decided by Claude's recommendation, 30 Nov 2026).
   Every total added an agreement's OWN value and also the signed amendment that set a new value, as a second deal:
   an 85M agreement raised to 92M added 177M while the lists showed 92M. An agreement now counts once, at its value as
   amended (effectiveValueView: the amendment's value REPLACES the agreement's); the amendment adds nothing of its own.
   Each part was red on origin/main (f5914a412).
   Run: node --test --test-reporter=spec test/f1320-deep-check-r18-amended-totals.test.js */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const M = 1000000;
const parent = { id: 'MK-V1', status: 'Signed', hash: 'seal-v1', value: 85 * M, folder: 'f-a', metadata: { currency: 'KES' } };
const amend = { id: 'MK-V2', parentId: 'MK-V1', relation: 'amendment', status: 'Signed', hash: 'seal-v2', value: 92 * M,
  valueSetHere: true, folder: 'f-a', metadata: { currency: 'KES' } };

test('R18 totals (both hosts\' one reading): an agreement counts once, at its value as amended', () => {
  const J = require('../js/jurisdiction.js');
  assert.equal(typeof J.fxAmendSetsValue, 'function', 'the one test of "this amendment sets the agreement\'s value" exists');
  J.fxSetHomeReader && J.fxSetHomeReader(() => 'KES');
  /* the browser's reader is effectiveValueView (family.js); here a stand-in giving the agreement's amended figure */
  const was = globalThis.effectiveValueView;
  globalThis.effectiveValueView = c => (c.id === 'MK-V1' ? { ...c, value: 92 * M } : c);
  try {
    const sum = [parent, amend].reduce((s, c) => s + J.fxCounted(c).v, 0);
    assert.equal(sum, 92 * M, 'the book adds 92M (the list\'s figure), not 177M (got ' + sum + ')');
    assert.equal(J.fxCounted(amend).v, 0, 'the amendment adds nothing of its own');
    assert.equal(J.fxCounted({ ...amend, valueSetHere: false }).v, 92 * M, 'a child whose value is NOT the agreement\'s (no value set on it) still adds');
    assert.deepEqual(J.fxMissing([parent, amend]), {}, 'nothing is "missing a rate"');
  } finally { if (was === undefined) delete globalThis.effectiveValueView; else globalThis.effectiveValueView = was; }
});

const { startHati, seedWorkspace, fixtureContract, plantContract, FOLDER_A } = require('./helpers');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R18 totals (server): the dashboard adds the agreement at 92M, not 85M + 92M', async () => {
  const before = await W.admin.json('/api/stats');
  const P = { ...fixtureContract('MK-V1', 'Supply Agreement', 'Naivas Supermarkets', FOLDER_A, 85 * M, 'Signed'), hash: 'seal-v1', expiry: '2099-12-31' };
  const A = { ...fixtureContract('MK-V2', 'Amendment No. 1', 'Naivas Supermarkets', FOLDER_A, 92 * M, 'Signed'), hash: 'seal-v2', expiry: '2099-12-31',
    parentId: 'MK-V1', relation: 'amendment', valueSetHere: true, metadata: { value: 92 * M, currency: 'KES', effectiveDate: '2026-10-01' } };
  await plantContract(h, null, P);
  await plantContract(h, null, A);
  const after1 = await W.admin.json('/api/stats');
  const delta = Number(after1.totalValue) - Number(before.totalValue);
  assert.equal(delta, 92 * M, 'the headline grew by the value as amended (92M), not 177M (grew ' + delta + ')');
  /* unsigned, the amendment is a proposal: the agreement's own 85M stands, the draft adds nothing */
  await plantContract(h, null, { ...A, status: 'Draft', hash: null });
  const after2 = await W.admin.json('/api/stats');
  assert.equal(Number(after2.totalValue) - Number(before.totalValue), 85 * M, 'a draft amendment: 85M, not 85M + 92M');
});
