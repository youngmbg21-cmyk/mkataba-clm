/* FRESH EYES ON THE ROUND 4 FIXES (29 Nov 2026). Run: node --test test/f1289-deep-check-fe2-explorer-export-salary.test.js
   THE PROMISE (R4-11 / R4-15): a salary (fxIsPay) is not deal value — the register's CSV cell is empty for it
   (csvValueCell), the server's export the same, the Explorer card names it Pay.
   LEFT OPEN: the Explorer's own "Export list" (igExportCsv) still writes an employment contract's salary in the
   "Value" column. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const JX = require(path.join(__dirname, '..', 'js', 'jurisdiction.js'));
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fnText = (file, name) => { const s = src(file); const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' found');
  let d = 0, j = s.indexOf('{', i); for (let k = j; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(i, k + 1); } };
const isMonetarySrc = (() => { const s = src('js/core.js'); const i = s.indexOf('const isMonetary = c =>'); return s.slice(i, s.indexOf('};', i) + 2); })();
function exportOf(c) {
  const ctx = vm.createContext({ ...JX, window: {}, getContract: () => c, statusLabel: s => s, canViewValues: () => true });
  vm.runInContext(isMonetarySrc + '\n' + fnText('js/views/intelligence.js', 'igExportMoney') + '\n' + fnText('js/views/intelligence.js', 'igExportCsv'), ctx);
  return vm.runInContext('igExportCsv', ctx)([c.id]);
}
test('control: a supply contract exports its value', () => {
  const c = { id: 'MK-B2', name: 'Retail Supply', status: 'Signed', value: 78000000, valueType: 'standard', metadata: { currency: JX.fxHomeCode() } };
  assert.match(exportOf(c), /78000000/);
});
test('the Explorer\'s export writes no salary as Value', () => {
  const emp = { id: 'MK-E1', name: 'Employment', status: 'Signed', value: 3600000, valueType: 'standard', metadata: { currency: JX.fxHomeCode(), category: 'employment' } };
  assert.ok(JX.fxIsPay(emp), 'control: this contract is pay');
  assert.doesNotMatch(exportOf(emp), /3600000/, 'the salary was exported as the contract\'s Value: ' + exportOf(emp));
});
