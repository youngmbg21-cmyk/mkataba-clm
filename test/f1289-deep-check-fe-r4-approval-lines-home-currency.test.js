/* DEEP CHECK ROUND 4, FRESH EYES (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-fe-r4-approval-lines-home-currency.test.js
   THE PROMISE: each contract's money shows in its OWN currency (contractCurrency, fmtMoneyOf / fmtMoneyShortOf).
   THE FAULT: the approval rule step's own sentences print a contract's raw figure with the WORKSPACE currency:
     · approvalDrift (why a yes lapsed, drawn on the approval panel): "the value changed from KES 500K to KES 650K"
       for a USD contract;
     · the history line every rule-step yes writes (approveCurrentStep's write): "— for KES 500K and the wording as
       it stands" — a record on the trail, kept for ever, in the wrong currency. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const JX = require(path.join(__dirname, '..', 'js', 'jurisdiction.js'));
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fnText = (file, name) => { const s = src(file); const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' found');
  let d = 0, j = s.indexOf('{', i); for (let k = j; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(i, k + 1); } };
test('control: the contract-aware formatter states USD', () => {
  assert.match(JX.fmtMoneyShortOf({ value: 500000, metadata: { currency: 'USD' } }), /USD/);
});
test('the lapse sentence states a USD contract\'s value in USD', () => {
  const ctx = vm.createContext({ ...JX });
  vm.runInContext(['approvalStamp', '_apLegacyDoc', '_apHash', '_apMoneyOf', 'approvalDrift'].map(n => { try { return fnText('js/approvals.js', n); } catch (_) { return ''; } }).join('\n'), ctx);
  if (!vm.runInContext('typeof _apHash', ctx).startsWith('f')) vm.runInContext('function _apHash(s){ return String(s.length); }', ctx);
  const c = { id: 'MK-U1', value: 650000, metadata: { currency: 'USD' }, fields: {} };
  const step = { stamp: { v: 2, value: 500000, doc: vm.runInContext('approvalStamp', ctx)(c).doc, fields: {}, parties: vm.runInContext('approvalStamp', ctx)(c).parties } };
  const said = vm.runInContext('approvalDrift', ctx)(step, c).join(' | ');
  assert.match(said, /value changed/);
  assert.doesNotMatch(said, new RegExp(JX.fxHomeCode()), `the panel says: "${said}" — a USD contract's figures under the workspace currency`);
});
test('the history line of a rule-step yes formats the stamp in the contract\'s own currency', () => {
  const s = src('js/approvals.js');
  const line = s.split('\n').find(l => /— for \$\{_apMoneyOf\(x, stamp\.value\)\} and the wording as it stands/.test(l)) || '';
  assert.ok(line, 'the audit line formats through _apMoneyOf (the contract\'s own currency)');
  assert.match(line, /x\._valuesHidden \? ' — for the wording as it stands'/, 'and a screen holding no figure writes none');
  assert.doesNotMatch(s, /fmtMoneyShort\(stamp\.value\)/);
});
