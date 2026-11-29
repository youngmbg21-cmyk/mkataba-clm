/* DEEP CHECK ROUND 4 (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/deep-check/r4-csv-export-currency.test.js
   THE PROMISES: money is shown in its OWN currency, or converted through the one rate table with a missing rate
   left out and said (MONEY IN ITS OWN CURRENCY); pay is not deal value (fxIsPay — the browser's own csvValueCell
   leaves a salary's cell empty: "a salary is not deal value: an employment contract's export cell is empty").
   THE FAULTS in GET /api/export/contracts.csv (the whole-register export the browser hands off to):
     a · the column is headed "Value (KES)" — the workspace currency — and each cell is the contract's raw number in
         ITS OWN currency, with no currency anywhere on the row: a EUR 78,000,000 deal reads as KES 78,000,000;
     b · an employment contract's salary is written as deal value. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('../helpers');

let h, W;
const parse = t => t.trim().split('\n').map(l => l.match(/"((?:[^"]|"")*)"/g).map(x => x.slice(1, -1).replace(/""/g, '"')));
before(async () => {
  h = await startHati(); W = await seedWorkspace(h);
  const put = async (id, f) => { const c = await W.admin.json('/api/contracts/' + id); f(c);
    const r = await W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: c, baseVersion: c._v } }); assert.equal(r.status, 200, r.text.slice(0, 200)); };
  await put('MK-B2', c => { c.metadata = { ...c.metadata, currency: 'EUR' }; });
  await put('MK-A2', c => { c.metadata = { ...c.metadata, category: 'employment' }; });
});
after(async () => { await h.stop(); });

test('a · a foreign contract\'s amount is never written under the workspace currency', async () => {
  const rows = parse((await W.admin.raw('/api/export/contracts.csv')).text);
  const head = rows[0], vi = head.findIndex(x => /^Value/.test(x));
  const b2 = rows.find(r => r[0] === 'MK-B2');
  assert.ok(b2, 'control: the row is there');
  const said = head[vi] + ' = ' + b2[vi] + (b2.some(x => x === 'EUR') ? ' (EUR said)' : '');
  assert.ok(!(/KES/.test(head[vi]) && b2[vi] === '78000000' && !b2.includes('EUR')), 'the EUR contract was exported as ' + said);
});
test('b · a salary is not exported as deal value (the browser\'s own cell is empty)', async () => {
  const rows = parse((await W.admin.raw('/api/export/contracts.csv')).text);
  const vi = rows[0].findIndex(x => /^Value/.test(x));
  const a2 = rows.find(r => r[0] === 'MK-A2');
  assert.equal(a2[vi], '', 'the employment contract\'s pay was exported as its value: ' + a2[vi]);
});

/* c · the browser's three exports (the register's whole list, its selection, the app's register export) head the
   column `Value (${jxCurrency()})` and fill it with csvValueCell(c) = the raw number in the contract's own currency. */
test('c · the browser\'s export cell for a EUR contract is not its raw number under the workspace currency', () => {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  const core = fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'core.js'), 'utf8');
  const line = core.split('\n').find(l => l.startsWith('const csvValueCell ='));
  const JX = require(path.join(__dirname, '..', '..', 'js', 'jurisdiction.js'));
  const ctx = vm.createContext({ ...JX, isMonetary: () => true, canViewValues: () => true });
  vm.runInContext(line.replace('const csvValueCell', 'var csvValueCell'), ctx);
  const eur = { id: 'MK-B2', value: 78000000, metadata: { currency: 'EUR' } };
  const head = fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'views', 'register.js'), 'utf8').includes('`Value (${jxCurrency()})`');
  const cell = ctx.csvValueCell(eur);
  assert.ok(!(head && cell === 78000000), 'the register export writes the EUR deal\'s ' + cell + ' under "Value (workspace currency)"');
});
