/* DEEP CHECK ROUND 4, FRESH EYES (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-fe-r4-approval-rule-masked-reader.test.js
   THE PROMISE: the check is on the server and the page only shows it; a reader without money rights still sees
   every step the server will ask before signing (the named approvals already ride `_signState` for exactly this).
   THE FAULT: the approval RULES ("value at least 5,000,000 → an admin approves") are measured in the browser by
   ruleMatches → approvalValueView → fxHome over the record AS THE READER HOLDS IT. For a reader without money
   rights the value was stripped (maskContractValues), so the rule never matches on their screen: buildApprovalChain
   draws no step, approvalState says nothing is required, the Sign button stands live — and the server, measuring
   the stored 78,000,000 (srvRuleMatches), refuses the signature. No transport of the rule chain's standing exists
   beside `_signState`. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const JX = require(path.join(__dirname, '..', 'js', 'jurisdiction.js'));
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fnText = (file, name) => { const s = src(file); const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' found');
  let d = 0, j = s.indexOf('{', i); for (let k = j; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(i, k + 1); } };
const rule = { id: 'r-big', name: 'Above 5M', cond: { type: 'value', op: '>=', value: 5000000 }, approver: { role: 'admin' }, order: 1 };
const stored = { id: 'MK-B2', value: 78000000, valueType: 'standard', metadata: { currency: JX.fxHomeCode() } };
// what GET /api/contracts/MK-B2 hands the no-money reader (maskContractValues): no value, no valueType, no currency
const masked = { id: 'MK-B2', metadata: {}, fields: {}, _valuesHidden: true };
function ctx() {
  const c = vm.createContext({ ...JX, window: {} });
  vm.runInContext(fnText('js/approvals.js', 'approvalValueView') + '\n' + fnText('js/approvals.js', '_apHiddenValueRule') + '\n' + fnText('js/approvals.js', 'ruleMatches'), c);
  return c;
}
function serverCtx() {
  const c = vm.createContext({ ...JX });
  vm.runInContext(fnText('server/server.js', 'srvApprovalValueView') + '\n' + fnText('server/server.js', 'srvRuleMatches'), c);
  return c;
}
test('control: the server measures the stored record and asks the step', () => {
  assert.equal(vm.runInContext('srvRuleMatches', serverCtx())(rule, stored), true);
  assert.equal(vm.runInContext('ruleMatches', ctx())(rule, stored), true, 'a reader with money sees the step');
});
test('the no-money reader\'s screen asks the same approval step the server will enforce', () => {
  const got = vm.runInContext('ruleMatches', ctx())(rule, masked);
  assert.equal(got, true, 'ruleMatches on the masked record says no approval is needed for a 78,000,000 contract — the server will refuse the signature');
});
test('a transport exists for the rule chain the way _signState carries the named approvals', () => {
  const s = src('server/server.js');
  assert.ok(/_ruleState|_approvalOpen|_chainState|_rulesOpen/.test(s),
    'only _signState (named approvals) travels to a masked reader; nothing carries whether the value RULES apply');
});
