'use strict';
/* f1314 — DEEP CHECK ROUND 16, R16-7 (30 Nov 2026).
   THE PROMISE (OUR STANDARDS, THE PLAYBOOK: '"every position met" ONLY off deviationSummary' — `ok` says nothing open
   was FOUND, `complete` says every standard was ASKED, "and only the two together may be read as every standard is
   met"; pbReviewComplete).
   THE FAULT: the Board's standards reading (hbStdStateOf — the "Against our standards" split, its ring and the
   standards pack) says "Meets our playbook" of any check with nothing open, also one that asked only some of the
   standards (a stored check whose model answered fewer standards than it was sent). Red on origin/main. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const HB = fs.readFileSync(path.join(__dirname, '..', 'js/views/homeboard.js'), 'utf8');
const PB = fs.readFileSync(path.join(__dirname, '..', 'js/playbook.js'), 'utf8');
const fnSrc = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); const j = src.indexOf('\nfunction ', i + 10); return src.slice(i, j < 0 ? undefined : j); };

function ctx(){
  const c = { };
  vm.createContext(c);
  vm.runInContext([fnSrc(PB, 'pbReviewComplete'), fnSrc(HB, 'hbVerdictsOf'), fnSrc(HB, 'hbStdStateOf')].join('\n')
    + '\nthis.hbStdStateOf = hbStdStateOf;', c);
  return c;
}

test('R16-7 (stands) a finished check with nothing open meets the playbook; one with a departure is off', () => {
  const C = ctx();
  assert.equal(C.hbStdStateOf({ playbook: { standards: 2, checked: 2, verdicts: [{ status: 'aligned' }, { status: 'aligned' }] } }), 'met');
  assert.equal(C.hbStdStateOf({ playbook: { standards: 2, checked: 2, verdicts: [{ status: 'aligned' }, { status: 'deviation' }] } }), 'off');
  assert.equal(C.hbStdStateOf({}), 'unchecked');
});

test('R16-7 a check that asked only some of the standards never reads as "Meets our playbook"', () => {
  const C = ctx();
  const part = { playbook: { standards: 6, checked: 2, verdicts: [{ status: 'aligned' }, { status: 'aligned' }] } };
  assert.notEqual(C.hbStdStateOf(part), 'met');
});
