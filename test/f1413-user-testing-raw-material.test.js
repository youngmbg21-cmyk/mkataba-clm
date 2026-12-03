/* f1413 — USER TESTING, 2 DEC 2026 (the raw material supply test). AT THE PARENT every check below fails.
     1 the right paper is picked: words that say nothing about which paper (year, our, need) never count, a word in a
       paper's name counts double, each word once, and a tie goes to the paper the company has used most
     2 no file leaves before Jambo has read it: a state HaTi could not ask holds the door (a Word or PDF file has no server
       behind it); Download original asks too
     3 a value rule asked only because a rate is missing says so on the approval, with where an admin sets it
     4 "silica sand" is read in the ways people write what is supplied; the panel beside Fill in counts what is typed
     5 a contract is born in the currency the sentence said, so Fill in (its landing) draws it
     6 a template's description is what it is for, never one request's words
     7 one Needs you number: the Board catches up on every count refresh; the Contracts panel says the page's own figures */
'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

describe('f1413 1 the right paper', () => {
  const CA = R('js/copilotacts.js');
  const W = { window: null }; W.window = W; vm.createContext(W);
  vm.runInContext(CA.slice(CA.indexOf('function caDraftWords('), CA.indexOf('/* WHICH OF THE READER')) + CA.slice(CA.indexOf('function caDraftRank('), CA.indexOf('async function caDraftRun(')) + '\nthis.F={caDraftScore,caDraftRank};', W);
  W.CA_DRAFT_OPTS = 3;
  const q = 'We need a raw material supply agreement with Silica Mining Ltd for 2 years, KES 3.5 million a year, silica sand';
  const RM = { id: 'RM', name: 'Raw Material Supply', blurb: 'Use when another company sells us ingredients or raw materials for our plants.', uses: 20 };
  const PP = { id: 'PP', name: 'Pallet Pool Rental', blurb: 'We need pallets for our warehouse each year, about 2 years.', uses: 0 };
  test('Raw Material Supply scores; Pallet Pool Rental does not', () => {
    assert.ok(W.F.caDraftScore(q, RM) >= 4); assert.equal(W.F.caDraftScore(q, PP), 0);
    assert.equal(W.F.caDraftRank(q, [PP, RM], null)[0].id, 'RM');
  });
  test('alike in words, the most used leads', () => {
    const A = { id: 'A', name: 'Supply', blurb: '', uses: 1 }, B = { id: 'B', name: 'Supply', blurb: '', uses: 20 };
    assert.equal(W.F.caDraftRank('a supply agreement', [A, B], null)[0].id, 'B');
  });
  test('each paper carries how often it was used', () => { assert.match(R('js/draft.js'), /uses:usesOf\(kind,k\),/); });
});

describe('f1413 2 nothing leaves unread', () => {
  test('a state not known holds the door', () => {
    assert.match(R('js/readgate.js'), /if \(!st\) return \{ state: 'unknown', gate: true \};/);
    assert.match(R('js/views/contract.js'), /document\.getElementById\('ws-dl-original'\)\?\.addEventListener\('click',async \(\)=>\{\n[^\n]*\n\s*if\(typeof readGateOn==='function'&&readGateOn\(c\)&&!\(await readGateAsk\(c\)\)\) return;/);
  });
});

describe('f1413 3 the approval says a missing rate', () => {
  test('its second line names it', () => { assert.match(R('js/views/approvalsview.js'), /if\(h&&h\.missing&&\/\\d\/\.test\(String\(r\.rule\|\|''\)\)&&!r\.ruleSub\) return \[r\.rule, i18t\('ap_rule_norate'/); });
});

describe('f1413 4 what is supplied, and the panel beside Fill in', () => {
  const W = { window: {}, i18tn: k => k, i18t: k => k }; W.window = W; vm.createContext(W);
  vm.runInContext(R('js/draft.js').replace(/Object\.assign\(window,[\s\S]*$/, '') + ';this.f=draftWordsRead;', W);
  const what = q => { const f = W.f(q).find(x => x.k === 'product'); return f ? f.put.material : ''; };
  test('silica sand, in the ways people write it', () => {
    for (const q of ['Raw material supply with Silica Mining Ltd for silica sand, 2 years', 'Material: silica sand.', 'Silica Mining Ltd will be supplying silica sand to our plant', 'Supply of silica sand from Silica Mining Ltd'])
      assert.equal(what(q), 'silica sand', q);
    assert.equal(what('for 2 years with Silica Mining Ltd'), '', 'never a word about the deal itself');
  });
  test('typed boxes are not missing; the panel follows the typing', () => {
    const PD = R('js/paperdesk.js');
    assert.match(PD, /const open = \(d && d\.live\) \? d\.items\.filter\(x => x && x\.open && !String\(typed\[x\.key\]/);
    assert.match(PD, /pd2FillCount\._dock = setTimeout\(/);
  });
});

describe('f1413 5 6 7', () => {
  test('5 born in the currency said, on both creation paths and the server', () => {
    const WZ = R('js/wizard.js');
    /* RE-POINTED 3 Dec 2026 (fresh-eyes check): the said amount rides with its currency; a moved value is not dressed in it */
    assert.match(WZ, /contractCurrencyNext\(sentCur, saidAmt\);\n\s*try\{ await fn\(\); \}/);
    assert.match(WZ, /\{ const cur=contractCurrencyTake\(c\.value\); if\(cur\)\{ c\.metadata=c\.metadata\|\|\{\}; c\.metadata\.currency=cur;/);
    assert.match(R('js/views/templatelib.js'), /currency: \(typeof window\.contractCurrencyTake === 'function' && window\.contractCurrencyTake\(essentials\.value\)\) \|\| '',/);
    assert.match(R('server/server.js'), /if \(\/\^\[A-Z\]\{3\}\$\/\.test\(String\(b\.currency \|\| ''\)\)\) put\('currency', String\(b\.currency\)\);/);
  });
  test('6 never the request\'s words', () => { assert.doesNotMatch(R('js/views/newstandard.js'), /description: String\(st\.said/); });
  test('7 one number: the Board catches up; the panel reads the page', () => {
    assert.match(R('js/app.js'), /window\.hbNdBoardCatchUp\(counterNeedsCount\(\)\)/);
    const RG = R('js/views/register.js');
    assert.match(RG, /let allN=LA\.length; if\(!pick\)\{ try\{ allN=regLandingAllOf\(\)\.n; \}/);
    assert.match(RG, /const needN=\(!pick&&SD&&SD\.needThings!=null\)\?SD\.needThings:/);
    assert.match(RG, /const L=LA\.filter\(c=>c&&!c\._codeNamed\);/, 'a code-named row is still never drawn (f1135)');
  });
});
