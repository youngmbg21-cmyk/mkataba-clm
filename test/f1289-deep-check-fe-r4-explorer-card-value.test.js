/* DEEP CHECK ROUND 4, FRESH EYES (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-fe-r4-explorer-card-value.test.js
   THE PROMISES: where money is not the reader's, the money part is simply not drawn (never a label with a wrong word
   under it); pay is not deal value.
   THE FAULT: a press on a contract in the Explorer map draws its facts card in Jambo's dock (igExplain →
   igExplainCard). Its "Value" row asks only isMonetary(c) && c.value — never canViewValues() — so for a reader
   without money rights (the value stripped by the server) the card prints "Value · Non-monetary" for a
   78,000,000 supply contract: a money label, and a false fact under it. An employment contract's salary is
   printed as its "Value". */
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
function card(c, money) {
  const ctx = vm.createContext({ ...JX, window: {}, intel: { groupBy: 'folder', groups: null },
    getContract: () => c, effectiveExpiry: () => null, daysUntil: () => 100, i18t: k => k, icon: () => '', cIcon: () => '',
    igEsc: s => String(s == null ? '' : s), cKind: () => 'Supply', statusLabel: s => s, groupLabelOf: () => 'Sales',
    igFactRowsHtml: () => '', igLensDoorHtml: () => '', igDependentsHtml: () => '', igCmpBtnHtml: () => '',
    canViewValues: () => money });
  vm.runInContext(isMonetarySrc + '\n' + fnText('js/views/intelligence.js', 'igCardMoneyRow') + '\n' + fnText('js/views/intelligence.js', 'igExplainCard'), ctx);
  return vm.runInContext('igExplainCard', ctx)(c.id);
}
const valueRow = html => { const m = /<span class="text-ink\/45">Value<\/span><span[^>]*>([^<]*)<\/span>/.exec(html); return m ? m[1] : null; };
test('control: a reader with money sees the figure', () => {
  const c = { id: 'MK-B2', name: 'Retail Supply', status: 'Under Review', value: 78000000, valueType: 'standard', metadata: { currency: JX.fxHomeCode() } };
  assert.match(String(valueRow(card(c, true))), /78/);
});
test('a reader without money rights is not shown a Value row (and never "Non-monetary" for a money contract)', () => {
  const masked = { id: 'MK-B2', name: 'Retail Supply', status: 'Under Review', metadata: {}, fields: {}, _valuesHidden: true };
  const v = valueRow(card(masked, false));
  assert.equal(v, null, `the card draws "Value · ${v}" for the no-money reader`);
});
test('a salary is not printed as the contract\'s Value', () => {
  const emp = { id: 'MK-E1', name: 'Employment', status: 'Signed', value: 3600000, valueType: 'standard', metadata: { currency: JX.fxHomeCode(), category: 'employment' } };
  const v = valueRow(card(emp, true));
  assert.ok(!(v && /3[.,]?6/.test(v)), `the employment contract's card reads "Value · ${v}" — pay drawn as deal value`);
});
