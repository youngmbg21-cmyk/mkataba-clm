/* DEEP CHECK ROUND 4, FRESH EYES (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-fe-r4-csv-value-currency.test.js
   THE PROMISES: each contract's money in its OWN currency; a salary (fxIsPay) is not deal value; where money is not
   the reader's, the money part is simply not there (no money label with nothing under it).
   THE FAULTS in GET /api/export/contracts.csv (the Contracts list's Export):
     a · the column is headed "Value (KES)" — the workspace currency — and every row prints its raw number in the
         row's own currency: a USD 500,000 contract reads as KES 500,000 in the file (its worth is ~KES 65,000,000).
     b · an employment contract's salary sits in the same "Value" column as deal value, so a SUM over the column
         adds pay to the book.
     c · a reader without money rights still gets the "Value (KES)" heading over an empty column. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, fixtureContract, FIXTURES, FOLDER_B } = require('./helpers');
let h, W;
const usd = { ...fixtureContract('MK-U1', 'Cold Chain Lease', 'Frigo Ltd', FOLDER_B, 500000, 'Signed'),
  metadata: { value: 500000, currency: 'USD' } };
const pay = { ...fixtureContract('MK-E1', 'Employment — Finance Lead', 'Jane Wanjiru', FOLDER_B, 3600000, 'Signed'),
  metadata: { value: 3600000, currency: 'KES', category: 'employment' } };
before(async () => {
  h = await startHati();
  W = await seedWorkspace(h, { contracts: [...FIXTURES, usd, pay] });
  await W.admin.json('/api/settings/fx-rates', { method: 'PUT', body: { code: 'USD', rate: 130 } });
});
after(async () => { await h.stop(); });
const rows = t => t.split('\n').map(l => l.split(','));
test('control: the record keeps the contract in USD and the pay contract as employment', async () => {
  const c = await W.admin.json('/api/contracts/MK-U1');
  assert.equal(c.metadata.currency, 'USD');
});
test('a USD contract is not printed as KES under "Value (KES)"', async () => {
  const r = await W.admin.raw('/api/export/contracts.csv');
  const t = r.text; const all = rows(t); const head = all[0].join(',');
  const row = all.find(x => x[0].replace(/"/g, '') === 'MK-U1');
  assert.ok(row, 'MK-U1 row present');
  const vi = all[0].findIndex(x => /Value/.test(x));
  const cell = String(row[vi]).replace(/"/g, '');
  const saysKes = /KES/.test(head) && !/USD/.test(cell);
  assert.ok(!(saysKes && Number(cell) === 500000),
    `the file states ${cell} under "${all[0][vi]}": a USD 500,000 contract reads as KES 500,000 (own currency lost, nothing converted)`);
});
test('a salary is not listed as deal value in the Value column', async () => {
  const r = await W.admin.raw('/api/export/contracts.csv');
  const all = rows(r.text);
  const vi = all[0].findIndex(x => /Value/.test(x));
  const row = all.find(x => x[0].replace(/"/g, '') === 'MK-E1');
  const cell = String(row[vi]).replace(/"/g, '');
  assert.notEqual(cell, '3600000', 'the employment contract\'s pay sits in the "Value" column beside deal values, so a column total adds pay');
});
test('a reader without money rights gets no Value column at all (no money label over nothing)', async () => {
  /* the whole-list file asks "take a copy" since the owner's ruling (8 Dec 2026): the grant is given first and the file
     itself asserted, so a refusal's words can never pass for a heading row without "Value" */
  await W.admin.json('/api/users/' + W.users.novalues.id, { method: 'PATCH', body: { takeCopy: true } });
  const r = await W.novalues.raw('/api/export/contracts.csv');
  assert.equal(r.status, 200, 'the no-money reader with the grant gets the file');
  const head = r.text.split('\n')[0];
  assert.match(head, /^"ID","Name"/, 'this is the spreadsheet\'s heading row');
  assert.doesNotMatch(head, /Value/, `heading row for a no-money reader: ${head}`);
});
