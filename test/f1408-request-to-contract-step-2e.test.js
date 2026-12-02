/* f1408 — REQUEST TO CONTRACT, STEP 2 ROUND E (brief of 2 Dec 2026, bugs 4, 5, 7). AT THE PARENT every check below fails.
     4  Cancel closes every sheet: one marked for the SAP foot (data-dlg-cancel) without its own id keeps data-lgp-close,
        the one close (Send the draft to … to check, Jambo reads first, the no-fit ways and the rest)
     5  HaTi's own date picker takes a date typed the way people write one (the one reader, tplDateRead); one it cannot
        read is said and nothing is set
     7  the Template details stream "took three tries": its list covered Save, so the press picked a row — the list now
        ends above the foot row (f1407 20) and Save reads the box at the press */
'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const C = R('js/components.js'), CORE = R('js/core.js');

describe('f1408 4 Cancel closes every sheet', () => {
  const W = {}; vm.createContext(W);
  const a = C.indexOf('function lgpCancelAttr('), b = C.indexOf('function lgpOpen(');
  vm.runInContext(C.slice(a, b) + '\nthis.f = lgpCancelAttr;', W);
  test('the rule', () => {
    assert.equal(W.f(''), 'data-lgp-close');
    assert.equal(W.f('data-dlg-cancel'), 'data-dlg-cancel data-lgp-close', 'marked, not wired: it still closes');
    assert.equal(W.f('data-dlg-cancel id="tb-look-x"'), 'data-dlg-cancel id="tb-look-x"', 'wired by its own id: as before');
    assert.equal(W.f('data-lgp-close data-dlg-cancel'), 'data-lgp-close data-dlg-cancel');
  });
  test('both sheet builders draw Cancel through it; the requester\'s sheet is one of them', () => {
    assert.equal((C.match(/\$\{lgpCancelAttr\(o\.cancelAttr\)\}/g) || []).length, 2);
    assert.match(R('js/views/intake.js'), /lgpOpen\(\{ id: 'ik-check',[\s\S]{0,600}cancelAttr: 'data-dlg-cancel' \}\);/);
  });
});

describe('f1408 5 a typed date in the picker', () => {
  test('a box on top, Enter takes what the one reader reads, a bad one is said', () => {
    assert.match(CORE, /<input type="text" id="dp-typed" class="dp-typed"/);
    assert.match(CORE, /const k=\(typeof window\.tplDateRead==='function'\)\?window\.tplDateRead\(ev\.target\.value\):'';/);
    assert.match(CORE, /if\(!k\|\|out\(new Date\(k\+'T00:00:00'\)\)\)\{ if\(bad\) bad\.hidden=false; return; \}\n\s*pick\(k\);/);
    const T = require('../js/templateform.js');
    assert.equal(T.tplDateRead('1 March 2027'), '2027-03-01'); assert.equal(T.tplDateRead('2027-03-01'), '2027-03-01');
  });
});

describe('f1408 7 the stream saves the first time', () => {
  test('Save reads the stream box at the press; the list never covers Save', () => {
    assert.match(R('js/views/templatelib.js'), /folder: shut \? \(t\.folder \|\| null\) : tplLibStreamPick\('tpllib-m-stream', t\.folder \|\| null\),/);
    assert.match(CORE, /const floorY = foot \? foot\.getBoundingClientRect\(\)\.top - 6 : window\.innerHeight - 8;/);
  });
});
