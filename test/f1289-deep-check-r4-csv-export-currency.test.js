/* DEEP CHECK ROUND 4 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-r4-csv-export-currency.test.js
   THE PROMISES: money is shown in its OWN currency, or converted through the one rate table with a missing rate
   left out and said (MONEY IN ITS OWN CURRENCY); pay is not deal value (fxIsPay — the browser's own csvValueCell
   leaves a salary's cell empty: "a salary is not deal value: an employment contract's export cell is empty").
   THE FAULTS in GET /api/export/contracts.csv (the whole-register export the browser hands off to):
     a · the column is headed "Value (KES)" — the workspace currency — and each cell is the contract's raw number in
         ITS OWN currency, with no currency anywhere on the row: a EUR 78,000,000 deal reads as KES 78,000,000;
     b · an employment contract's salary is written as deal value. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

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

/* c · the browser's three exports (the register's whole list, its selection, the app's register export) headed the
   column `Value (${jxCurrency()})` and filled it with the raw number in the contract's own currency. They now share
   csvMoneyHead / csvMoneyCells (js/core.js): Value and Currency, nothing for a reader without money. */
test('c · the browser\'s export writes a EUR deal with its own currency, a salary empty, no money columns without the right', () => {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  const core = fs.readFileSync(path.join(__dirname, '..', 'js', 'core.js'), 'utf8');
  const lines = core.split('\n').filter(l => /^const (csvValueCell|csvMoneyHead|csvMoneyCells) =/.test(l)).map(l => l.replace(/^const /, 'var ')).join('\n');
  const JX = require(path.join(__dirname, '..', 'js', 'jurisdiction.js'));
  const run = may => { const ctx = vm.createContext({ ...JX, isMonetary: () => true, canViewValues: () => may }); vm.runInContext(lines, ctx); return ctx; };
  const m = run(true);
  assert.equal(JSON.stringify(m.csvMoneyHead()), JSON.stringify(['Value', 'Currency']));
  assert.equal(JSON.stringify(m.csvMoneyCells({ value: 78000000, metadata: { currency: 'EUR' } })), JSON.stringify([78000000, 'EUR']));
  assert.equal(JSON.stringify(m.csvMoneyCells({ value: 3600000, metadata: { currency: 'KES', category: 'employment' } })), JSON.stringify(['', '']));
  const n = run(false);
  assert.equal(JSON.stringify(n.csvMoneyHead()), JSON.stringify([]));
  assert.equal(JSON.stringify(n.csvMoneyCells({ value: 78000000, metadata: { currency: 'EUR' } })), JSON.stringify([]));
  for (const f of ['js/app.js', 'js/views/register.js']) {
    const t = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
    assert.ok(!t.includes('`Value (${jxCurrency()})`'), f + ' still heads Value with the workspace currency');
  }
});

/* d · found on the way: the Import page's review sheet headed "Value (<workspace currency>)", wrote 0 for a reader
   without money, and read a corrected sheet back only from a column named exactly "value(kes)". */
test('d · the review sheet names Value and Currency, and reads back any workspace\'s old heading too', () => {
  const fs = require('node:fs'), path = require('node:path');
  const t = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'migration.js'), 'utf8');
  assert.ok(!t.includes("`Value (${jxCurrency()})`"), 'the sheet heads Value with the workspace currency');
  assert.ok(!t.includes("col('value(kes)')"), 'the importer reads only a KES heading');
  const i = t.indexOf('value:head.findIndex('), j = t.indexOf('), currency:', i);
  const pick = i >= 0 && j > i ? t.slice(i + 'value:head.findIndex('.length, j) : '';
  assert.ok(pick, 'the importer finds the column by name');
  const f = eval(pick); // eslint-disable-line no-eval
  for (const h of ['value', 'value(kes)', 'value(sek)']) assert.equal(f(h), true, h);
  assert.equal(f('valuestream'), false);
});
