/* f1279 — READING A SIGNED CONTRACT SAVES NOTHING FROZEN (B-4, owner's bug sweep, 28 Nov 2026): opening the Send screen
   on a signed contract that has no stored negotiation asked readers (negoChangeSummary, negoAllChanges, negoChanges…)
   that set one up on the screen's copy; the next save (opening Notes stamps a read mark) carried it and the server
   refused the save as "negotiation cannot be changed after signature". Now the two Send-screen readers read RAW, and
   negoInit on a signed record keeps what it makes off the record (not enumerable: no save, copy or link carries it). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildWorld } = require('./world');
const F = require('./clausefixtures.js');

const make = over => ({ id: 'MK-B9', name: 'Supply agreement', counterparty: 'Naivas', template: 'WH', status: 'Under Review',
  folder: 'dist', fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [],
  redlineText: F.protoRich(), format: 'rich', ...over });

test('f1279 (1) the Send screen readers set nothing up on a signed contract', () => {
  const { win } = buildWorld();
  const c = make({ status: 'Signed' });
  const s = win.negoChangeSummary(c);
  assert.equal(s.round, 1); assert.equal(s.total, 0);
  assert.equal(win.negoAllChanges(c).length, 0);
  assert.equal(Object.prototype.hasOwnProperty.call(c, 'negotiation'), false, 'the two readers read RAW');
});

test('f1279 (2) negoInit on a signed record keeps its negotiation off the record', () => {
  const { win } = buildWorld();
  for (const over of [{ status: 'Signed' }, { hash: 'a'.repeat(64) }, { execution: { at: '2026-07-30T09:00:00.000Z' } }]) {
    const c = make(over);
    const n = win.negoInit(c);
    assert.ok(n && n.round === 1, 'the readers still get one');
    assert.equal(c.negotiation, n);
    assert.ok(!Object.keys(c).includes('negotiation'), 'not enumerable');
    assert.ok(!('negotiation' in JSON.parse(JSON.stringify(c))), 'no save carries it');
  }
});

test('f1279 (3) an unsigned contract keeps its negotiation on the record as before', () => {
  const { win } = buildWorld();
  const c = make({});
  win.negoInit(c);
  assert.ok(Object.keys(c).includes('negotiation'));
  assert.ok('negotiation' in JSON.parse(JSON.stringify(c)));
});
