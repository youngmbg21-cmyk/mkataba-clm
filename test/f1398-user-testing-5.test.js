/* f1398 — USER TESTING, ROUND 5 (2 Dec 2026). AT THE PARENT every check below fails.
     #1 "I wrote KES 3.5 million. It was stored, and written into the contract, as SEK 3 500 000": the amount keeps the
        currency it was said in — the reader fills it and carries the currency (draftCurrencyOf), the New agreement
        sheet names the value box in it (naCurDress) and stamps the new contract in it (naCurStamp), so every reader
        of its money (fmtMoneyOf → contractCurrency) follows.
     #3 "Which one is you?" offered part of Mervik's street address and "nShift [address] [address]": a party's name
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
    /* RE-POINTED 2 Dec 2026 (f1413 #5: the contract is born in the currency said, the stamp after it the net) */
    assert.match(WZ, /const before=\(typeof state!=='undefined'&&state\)\?state\.activeId:null;[\s\S]{0,700}contractCurrencyNext\(sentCur, saidAmt\);\n    try\{ await fn\(\); \}catch\(_\)\{ \/\* the act says its own refusal \*\/ \}\n    contractCurrencyNext\(''\);\n    naCurStamp\(before\);/);
  });
  test('the stamp: only a contract Create made, in the currency said, kept for every money reader', () => {
    /* RE-POINTED 2 Dec 2026 (f1404): the pop-up saves nothing itself (f345); its stamp hands the contract to the one
       writer of a said currency (contractCurrencySaid), read here together */
    const a = WZ.indexOf('  function naCurStamp(before){'), b = WZ.indexOf('\n  }\n', a);
    const w0 = WZ.indexOf('function contractCurrencySaid('), w1 = WZ.indexOf('\n}\n', w0);
    const saved = [];
    const stamp = new Function('sentCur', 'state', 'getContract', 'persist', WZ.slice(w0, w1 + 3) + WZ.slice(a, b + 4) + '\nreturn naCurStamp;');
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
    assert.equal(names('This Agreement is made between Mervik A/S, Esplanaden 50, 1098 Copenhagen K (the "Customer") and nShift AB, Kungsgatan 12, 111 43 Stockholm (the "Provider").'),
      'Mervik A/S:Customer | nShift AB:Provider');
    assert.equal(names('This Agreement is made between Mervik A/S Esplanaden 50 1098 Copenhagen (the "Customer") and nShift AB Kungsgatan 12 Stockholm (the "Provider").'),
      'Mervik A/S:Customer | nShift AB:Provider');
  });
  test('a numbered BETWEEN block, and the plain sentence, still read', () => {
    assert.equal(names('FRAMEWORK AGREEMENT\nBETWEEN:\n1. Mervik A/S, a company registered in Denmark ("Customer")\n2. nShift AB, Stockholm ("Provider")\nWHEREAS the parties'),
      'Mervik A/S:Customer | nShift AB:Provider');
    assert.equal(names('This Agreement is made on 1 March 2025 between GULIZ LLC, a company incorporated in Turkey (the "Buyer") and SAINT-GOBAIN BYGGEVARER AS, of Oslo (the "Supplier"). WHEREAS'),
      'GULIZ LLC:Buyer | SAINT-GOBAIN BYGGEVARER AS:Supplier');
  });
  test('what reads as an address is never offered as a name', () => {
    const got = K.paperPartiesOf({ text: 'This lease is made between\nEsplanaden 50, 1098 Copenhagen\nand\nKungsgatan 12\n\nWHEREAS' });
    assert.equal(got.length, 0);
  });
});

describe('f1398 the book\'s numbers agree on the Contracts page and the Board', () => {
  const RG = R('js/views/register.js'), HB = R('js/views/homeboard.js');
  test('"In review" and "Ends soon" count the same contracts as the bar under them and the list they open', () => {
    const a = RG.indexOf('function regFolderRowsHtml('), b = RG.indexOf('\n}\n', a), body = RG.slice(a, b);
    /* RE-POINTED (fresh-eyes check, 3 Dec 2026): the figures' lists are built once (regFolderFigLists), for the drawing and the press */
    const fa = RG.indexOf('function regFolderFigLists('), figs = RG.slice(fa, RG.indexOf('\n}\n', fa));
    assert.match(figs, /const DB=regFolderSummaryData\(I\.live, I\.ended\);/);
    assert.match(body, /const \{ all, D, DB, need \}=regFolderFigLists\(\{ live, fids, ended, endIds \}\);/);
    assert.match(body, /card\('review',DB\.review\.length,/);
    assert.match(body, /card\('end',DB\.ends\.length,/);
    assert.match(body, /const whereN=\(typeof bookCountHere==='function'\)\?bookCountHere\(live\)\.total/);
    assert.match(RG, /const F=regFolderFigLists\(regFoldersInput\(\)\); const L=k==='need'\?F\.need:k==='review'\?F\.review:F\.ends;/, 'the press opens that list');
  });
  test('the Board\'s Needs you list is drawn again when the count beside it moved on', () => {
    assert.match(HB, /_hbNyDockN = n; _hbNyDockBook = \(state\.contracts \|\| \[\]\)\.length;\n  hbNdBoardCatchUp\(n\);/);
    assert.match(HB, /_hbNdBoardN = \(typeof counterNeedsCount === 'function'\) \? counterNeedsCount\(\) : null;[^\n]*\n  return ndBoardHtml\(hbNdOpts\(A, since\)\);/);
    const a = HB.indexOf('function hbNdBoardCatchUp(n){'), body = HB.slice(a, HB.indexOf('\n}\n', a));
    let painted = 0; const later = [];
    const run = (drawnWith, now, face, typing) => {
      painted = 0; later.length = 0;
      const f = new Function('setTimeout', 'hbS', 'hbHost', 'document', 'counterNeedsCount', 'hbPaintBoard',
        `let _hbNdBoardN = ${drawnWith}, _hbNdCatchT = 0;\n${body}\n}\nreturn hbNdBoardCatchUp;`)(
        fn => { later.push(fn); return 1; }, () => ({ face }), () => ({ contains: () => typing }),
        { activeElement: typing ? { tagName: 'INPUT' } : null }, () => now, () => { painted++; });
      f(now); later.forEach(fn => fn()); return painted;
    };
    assert.equal(run(120, 124, 'board', false), 1, '120 drawn, 124 now: drawn again');
    assert.equal(run(124, 124, 'board', false), 0, 'the same count: nothing drawn');
    assert.equal(run(120, 124, 'paper', false), 0, 'a hidden Board is drawn when turned to');
    assert.equal(run(120, 124, 'board', true), 0, 'never under a box being typed in');
  });
});

describe('f1398 #4 answers kept for their paper are shown on our screen, never asked', () => {
  const UB = R('js/uploadblanks.js');
  const load = () => { const W = { isUpload: c => !!c.upload, canEdit: () => true }; W.window = W; vm.createContext(W);
    vm.runInContext(UB.slice(0, UB.indexOf('if(typeof module')), W); return W; };
  test('their paper with answers kept: shown; with none, signed, or edited: not', () => {
    const W = load();
    assert.equal(W.uploadBlanksLive({ upload: {}, fields: { up_tenant: 'Guliz' } }), false, 'still never asked');
    assert.equal(W.uploadBlanksShowOnly({ upload: {}, fields: { up_tenant: 'Guliz' } }), true);
    assert.equal(W.uploadBlanksShowOnly({ upload: {}, fields: {} }), false);
    assert.equal(W.uploadBlanksShowOnly({ upload: {}, status: 'Signed', fields: { up_tenant: 'Guliz' } }), false);
    W.uploadWordingEdited = () => true;
    assert.equal(W.uploadBlanksShowOnly({ upload: {}, fields: { up_tenant: 'Guliz' } }), false);
    assert.equal(W.uploadBlanksShowOnly({ fields: { x: 'y' } }), false, 'our own paper is not this reading');
  });
  test('shown only: painted with the answer, no press, spaces without an answer left as their paper has them', () => {
    const a = UB.indexOf('function uploadBlanksPaint('), body = UB.slice(a, UB.indexOf('\n}\n', a));
    assert.match(body, /const showOnly = !uploadBlanksLive\(c\) && uploadBlanksShowOnly\(c\);/);
    assert.match(body, /if\(showOnly && !v\) continue;/);
    assert.match(body, /if\(showOnly && !String\(fields\[seq\[i\]\.key\] == null \? '' : fields\[seq\[i\]\.key\]\)\.trim\(\)\) continue;/);
    assert.match(body, /sp\.setAttribute\(showOnly \? 'data-upshown' : 'data-upblank', key\);/);
    assert.doesNotMatch(R('js/paperdesk.js'), /data-upshown/, 'no press opens a shown answer');
  });
});
