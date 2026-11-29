/* DEEP CHECK ROUND 4, FRESH EYES (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-fe-r4-review-gate-value.test.js
   THE PROMISE: a comparison against a limit converts first (fxHome, the one rate table) and refuses — here: engages
   the safety net — where no rate is on file; and a reader without money rights is shown the same answer the server
   enforces (the screen only shows the server's check).
   THE FAULT: the review gate "when the contract is worth at least X" (Settings › Internal review, X in the workspace
   currency) compares the RAW number on both hosts — server rvGateApplies, browser reviewGateApplies:
     a · a USD 500,000 contract (≈ KES 65,000,000 at the rate on file) is under a KES 10,000,000 line: not reviewed;
     b · a currency with no rate on file is compared raw instead of engaging the gate;
     c · in the browser of a reader without money rights the value was stripped, so the gate is ALWAYS off for them,
         while the server, reading the stored record, holds their send: a live Send over a refusal. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const JX = require(path.join(__dirname, '..', 'js', 'jurisdiction.js'));
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fnText = (file, name) => { const s = src(file); const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' found');
  let d = 0, j = s.indexOf('{', i); for (let k = j; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return s.slice(i, k + 1); } };
const settings = { reviewGate: { on: true, when: 'value', value: 10000000 }, fxRates: { USD: { rate: 130, at: '2026-11-01' } } };
JX.fxSetRatesReader(() => settings.fxRates);
const home = JX.fxHomeCode();
const usd = { id: 'MK-U1', value: 500000, metadata: { currency: 'USD' } };
const eur = { id: 'MK-E9', value: 900000, metadata: { currency: 'EUR' } };   // no EUR rate on file
const big = { id: 'MK-B2', value: 78000000, metadata: { currency: home } };
const masked = { id: 'MK-B2', metadata: {}, _valuesHidden: true };          // the same record as the no-money reader holds it

function server() {
  const ctx = vm.createContext({ ...JX, getSetting: k => (k === 'appSettings' ? settings : null) });
  vm.runInContext('const rvChecked = u => !(u && u.review_checked === 0);\n' + fnText('server/server.js', 'rvGateCfg') + '\n' + fnText('server/server.js', 'srvApprovalValueView') + '\n' + fnText('server/server.js', 'srvReviewValueMet') + '\n' + fnText('server/server.js', 'rvGateApplies'), ctx);
  return vm.runInContext('rvGateApplies', ctx);
}
function browser() {
  const ctx = vm.createContext({ ...JX, window: {}, reviewGateCfg: () => settings.reviewGate, _rvMe: () => ({ id: 'u1' }), reviewChecked: () => true });
  vm.runInContext(fnText('js/approvals.js', 'approvalValueView') + '\n' + fnText('js/review.js', 'reviewValueMet') + '\n' + fnText('js/review.js', 'reviewGateApplies'), ctx);
  return vm.runInContext('reviewGateApplies', ctx);
}
test('control: the one conversion says the USD contract is worth more than the line', () => {
  assert.ok(JX.fxHome(usd).v >= settings.reviewGate.value, 'fxHome converts USD 500,000 to ' + JX.fxHome(usd).v);
  assert.equal(server()(big), true, 'a home-currency contract over the line is held');
});
test('server: a foreign contract worth more than the line is held for review', () => {
  assert.equal(server()(usd), true, 'rvGateApplies compared 500,000 (USD) raw against KES 10,000,000 and let it through unreviewed');
});
test('server: a currency with no rate on file engages the gate rather than being compared raw', () => {
  assert.equal(server()(eur), true, 'EUR has no rate on file; rvGateApplies compared 900,000 raw and said no review');
});
test('browser: the same answer as the server for a foreign contract', () => {
  assert.equal(browser()(usd), true, 'reviewGateApplies compared the raw USD figure against the KES line');
});
test('browser: a reader without money rights is shown the gate the server enforces', () => {
  assert.equal(server()(big), true);
  assert.equal(browser()(masked), true, 'with the value stripped the browser reads the gate as off; the server (stored record) holds the send');
});
