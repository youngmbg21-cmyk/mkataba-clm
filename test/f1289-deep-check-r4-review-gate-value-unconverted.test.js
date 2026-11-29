/* DEEP CHECK ROUND 4 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-r4-review-gate-value-unconverted.test.js
   THE PROMISE (MONEY IN ITS OWN CURRENCY): a limit written in the workspace currency is measured against a contract
   CONVERTED first (fxHome), and where no rate is on file the comparison is not guessed — a gate errs toward asking a
   person (the approval rules and the signing limit both do this).
   THE FAULT: Internal review's "only above a value" setting compares the contract's RAW number on both hosts
   (reviewGateApplies in js/review.js, rvGateApplies in the server): a USD 50,000 deal (KES 6.5M at 130) skips a
   KES 5,000,000 review; a JPY 10,000,000 deal (KES 0.9M at 0.09) is held for one; a currency with no rate is
   measured as if it were shillings. It also reads `c.value` alone, so an amendment's new value (amendFacts, read by
   approvalValueView for the approval rules and the signing limit) is never measured. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.join(__dirname, '..');
const JX = require(path.join(ROOT, 'js', 'jurisdiction.js'));
const src = fs.readFileSync(path.join(ROOT, 'js', 'review.js'), 'utf8');
const fnText = name => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } };
JX.fxSetRatesReader(() => ({ USD: { rate: 130 }, JPY: { rate: 0.09 } }));
const ctx = vm.createContext({ ...JX, window: {}, reviewGateCfg: () => ({ on: true, when: 'value', value: 5000000 }), _rvMe: () => null,
  approvalValueView: c => c });
vm.runInContext(fnText('reviewChecked') + '\n' + fnText('reviewValueMet') + '\n' + fnText('reviewGateApplies'), ctx);
const applies = c => vm.runInContext('reviewGateApplies', ctx)(c, null);

test('a USD 50,000 deal (KES 6,500,000) is held for a KES 5,000,000 review', () => {
  assert.equal(JX.fxHome({ value: 50000, metadata: { currency: 'USD' } }).v, 6500000, 'control: the one conversion');
  assert.equal(applies({ value: 50000, metadata: { currency: 'USD' } }), true, 'the review gate let a KES 6.5M deal go unreviewed');
});
test('a JPY 10,000,000 deal (KES 900,000) is not held for it', () => {
  assert.equal(applies({ value: 10000000, metadata: { currency: 'JPY' } }), false, 'the review gate held a KES 900,000 deal as if it were 10M shillings');
});
test('the server\'s twin reads the same converted figure (the two hosts must agree)', () => {
  const srv = fs.readFileSync(path.join(ROOT, 'server', 'server.js'), 'utf8');
  const line = srv.split('\n').find(l => /if \(g\.when === 'value'\)/.test(l)) || '';
  assert.match(line, /srvReviewValueMet\(c, g\)/, 'the server measures the raw number: ' + line.trim());
  assert.match(srv, /function srvReviewValueMet\(c, g\) \{[\s\S]{0,300}fxHome\(/, 'and its reading converts');
});
