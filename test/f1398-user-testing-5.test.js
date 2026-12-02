/* f1398 — USER TESTING, ROUND 5 (2 Dec 2026). AT THE PARENT every check below fails.
     #1 "I wrote KES 3.5 million. It was stored, and written into the contract, as SEK 3 500 000": the amount keeps the
        currency it was said in — the reader fills it and carries the currency (draftCurrencyOf), the New agreement
        sheet names the value box in it (naCurDress) and stamps the new contract in it (naCurStamp), so every reader
        of its money (fmtMoneyOf → contractCurrency) follows.
     #3 "Which one is you?" offered part of Maersk's street address and "nShift [address] [address]": a party's name
        ends at its company form, else at its own line; an address is no name (paperPartiesOf). */
'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const DR = R('js/draft.js'), WZ = R('js/wizard.js'), PT = R('js/payterms.js');

function reader(home){
  const W = { i18t: (k, o) => k + (o ? JSON.stringify(o) : ''), i18tn: (k, n) => k + ':' + n, jxCurrency: () => home };
  W.window = W; vm.createContext(W);
  vm.runInContext(DR, W);
  return W;
}

describe('f1398 #1 the amount keeps the currency it was said in', () => {
  const said = 'Lease of the Kiambu Road warehouse to Guliz for two years, KES 3.5 million a year';
  test('in a SEK workspace, "KES 3.5 million" is 3 500 000 in KES — filled, never dropped nor turned into SEK', () => {
    const v = reader('SEK').draftWordsRead(said).find(f => f.k === 'value');
    assert.deepEqual({ ...v.put }, { value: '3500000', currency: 'KES' });
    assert.equal(v.cur, 'KES');
    assert.equal(reader('SEK').draftCurrencyOf(said), 'KES');
  });
  test('Kenya\'s own ways of writing it read as KES; nothing said is no currency', () => {
    assert.equal(reader('SEK').draftCurrencyOf('supply at KSh 2M'), 'KES');
    assert.equal(reader('SEK').draftCurrencyOf('supply worth 2 million shillings'), 'KES');
    assert.equal(reader('SEK').draftCurrencyOf('a two-year supply agreement'), '');
  });
  test('the sheet reads the sentence once, names the value box in that currency, and stamps the new contract', () => {
    const asked = WZ.indexOf("  const asked=String(o.asked||'')");
    const cur = WZ.indexOf("  const sentCur=(typeof draftCurrencyOf==='function')?draftCurrencyOf(asked):'';");
    assert.ok(asked > 0 && cur > asked && cur - asked < 400, 'read beside the sentence, before any pick can ask it');
    assert.match(WZ, /    dress\(host\);\n    naCurDress\(host\);/);
    assert.match(WZ, /const before=\(typeof state!=='undefined'&&state\)\?state\.activeId:null;\n    try\{ await fn\(\); \}catch\(_\)\{ \/\* the act says its own refusal \*\/ \}\n    naCurStamp\(before\);/);
  });
  test('the stamp: only a contract Create made, in the currency said, kept for every money reader', () => {
    const a = WZ.indexOf('  function naCurStamp(before){'), b = WZ.indexOf('\n  }\n', a);
    const saved = [];
    const stamp = new Function('sentCur', 'state', 'getContract', 'persist', WZ.slice(a, b + 4) + '\nreturn naCurStamp;');
    const c = { id: 'MK-77', metadata: {} };
    stamp('KES', { activeId: 'MK-77' }, () => c, x => saved.push(x.id))('MK-70');
    assert.equal(c.metadata.currency, 'KES'); assert.deepEqual(saved, ['MK-77']);
    const d = { id: 'MK-70', metadata: {} };
    stamp('KES', { activeId: 'MK-70' }, () => d, () => saved.push('no'))('MK-70');
    assert.equal(d.metadata.currency, undefined, 'nothing created, nothing stamped');
    stamp('', { activeId: 'MK-78' }, () => d, () => saved.push('no'))('MK-70');
    assert.equal(d.metadata.currency, undefined, 'no currency said, the workspace\'s stands');
    assert.deepEqual(saved, ['MK-77']);
  });
  test('the record\'s currency is what every reader of its money follows', () => {
    assert.match(R('js/jurisdiction.js'), /const contractCurrency = c => \{\n  const raw = String\(\(c && c\.metadata && c\.metadata\.currency\) \|\| ''\)/);
  });
});

describe('f1398 #3 a party\'s name is its name, never its address', () => {
  const K = new Function('window', 'state', PT.slice(PT.indexOf('const PAPER_ROLE_SUPPLIER'), PT.indexOf('Object.assign(window, {\n  PAY_STD_FALLBACK')) + '; return { paperPartiesOf };')({}, {});
  const names = t => K.paperPartiesOf({ text: t }).map(p => p.name + (p.role ? ':' + p.role : '')).join(' | ');
  test('names on their own lines, addresses under them', () => {
    assert.equal(names('SERVICES AGREEMENT\nThis Agreement is entered into between:\nA.P. Møller - Mærsk A/S\nEsplanaden 50\n1098 Copenhagen K, Denmark\n("Customer")\nand\nnShift AB\nKungsgatan 12\n111 43 Stockholm, Sweden\n("Provider")\n\nWHEREAS'),
      'A.P. Møller - Mærsk A/S:Customer | nShift AB:Provider');
  });
  test('names with their addresses on one line', () => {
    assert.equal(names('This Agreement is made between Maersk A/S, Esplanaden 50, 1098 Copenhagen K (the "Customer") and nShift AB, Kungsgatan 12, 111 43 Stockholm (the "Provider").'),
      'Maersk A/S:Customer | nShift AB:Provider');
    assert.equal(names('This Agreement is made between Maersk A/S Esplanaden 50 1098 Copenhagen (the "Customer") and nShift AB Kungsgatan 12 Stockholm (the "Provider").'),
      'Maersk A/S:Customer | nShift AB:Provider');
  });
  test('a numbered BETWEEN block, and the plain sentence, still read', () => {
    assert.equal(names('FRAMEWORK AGREEMENT\nBETWEEN:\n1. Maersk A/S, a company registered in Denmark ("Customer")\n2. nShift AB, Stockholm ("Provider")\nWHEREAS the parties'),
      'Maersk A/S:Customer | nShift AB:Provider');
    assert.equal(names('This Agreement is made on 1 March 2025 between GULIZ LLC, a company incorporated in Turkey (the "Buyer") and SAINT-GOBAIN BYGGEVARER AS, of Oslo (the "Supplier"). WHEREAS'),
      'GULIZ LLC:Buyer | SAINT-GOBAIN BYGGEVARER AS:Supplier');
  });
  test('what reads as an address is never offered as a name', () => {
    const got = K.paperPartiesOf({ text: 'This lease is made between\nEsplanaden 50, 1098 Copenhagen\nand\nKungsgatan 12\n\nWHEREAS' });
    assert.equal(got.length, 0);
  });
});
