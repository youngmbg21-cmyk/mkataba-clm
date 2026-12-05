/* f1401 — REQUEST TO CONTRACT, ROUND 2: THE DRAFTED CONTRACT'S QUALITY (user testing, 2 Dec 2026). AT THE PARENT every
   check below fails.
     #8  a library clause goes to ONE section a topic — the one whose heading names it best — never Fees, Reconciliation
         and Payment Terms at once
     #9  wording that contradicts itself is caught before publishing and sending: ending for convenience ruled out and
         allowed, one topic in several sections, two laws, a forum left open ("courts (or arbitration)")
     #10 the parties are called only by the names the paper defines; Jambo is told them; any other is a check
     #11 Apply stays on its section
     #12 Jambo's category reading never puts an older copy of the template's details back
     #13 a company named in a template is a check, with "Make it a blank"
     #14 the playbook adds no section the outline already names ("Quality & rejection" beside "Pallet Quality Standards")
     #15 the Packaging Supply paper: made on the signing date, a delivery term with its risk, quality and rejection,
         arbitration, no Annexure A; and every built-in paper prints the contract's own currency */
'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const TB = R('js/views/templatebuilder.js');

const clashCtx = () => {
  const W = { i18t: (k, o) => k + (o ? JSON.stringify(o) : '') }; W.window = W; vm.createContext(W);
  /* the clause kinds as the paper model has them (payment, law) — enough for the topic reading */
  W.CLAUSE_KINDS = [
    { category: 'Payment terms', re: /\b(payment\w*|invoic\w*|payable)\b/i, head: /\b(payment\w*|invoic\w*|fees?|charges?)\b/i },
    { category: 'Governing law', re: /\bgoverning law\b|\bgoverned by\b/i, head: /\b(governing law|law)\b/i }];
  vm.runInContext(R('js/clashcheck.js'), W);
  return W;
};
const PALLET = [
  { head: 'Parties', text: 'This agreement is between Young AB (the "Customer") and Nordic Pallet Pool AB (the "Pool Operator").', k: 1 },
  { head: 'Fees', text: 'The Customer pays the fees monthly.', k: 2 },
  { head: 'Reconciliation & Invoicing', text: 'Invoices are reconciled monthly.', k: 3 },
  { head: 'Payment Terms', text: 'Payment within 30 days. The Supplier invoices monthly.', k: 4 },
  { head: 'Term', text: 'Neither party may terminate this agreement for convenience.', k: 5 },
  { head: 'Termination', text: 'The Customer may terminate on 30 days notice for convenience.', k: 6 },
  { head: 'Governing Law', text: 'This agreement is governed by the laws of Sweden.', k: 7 },
  { head: 'Disputes', text: 'Disputes go to the courts (or arbitration) of Stockholm. It is governed by the laws of Kenya.', k: 8 }];

describe('f1401 #9 #10 #13 wording that contradicts itself', () => {
  const W = clashCtx();
  const F = W.wordingClashes(PALLET, { template: true, ours: ['Young AB'] });
  const of = k => F.filter(f => f.kind === k);
  /* (fresh-eyes check, 3 Dec 2026) neighbours of one kind — Fees, Invoicing, Payment Terms — are a contract's usual
     sections, never one topic twice; the same heading twice, or the same clause landed in two sections, is */
  test('one topic in several sections', () => {
    assert.equal(of('dup').length, 0, 'Fees, Reconciliation & Invoicing and Payment Terms are neighbours, not one topic twice');
    const lib = 'The Customer pays every invoice within thirty days of receipt, by bank transfer.';
    const d = W.wordingClashes([{ head: 'Fees', text: lib }, { head: 'Governing law', text: 'Sweden.' }, { head: 'Payment Terms', text: lib }, { head: 'Payment terms', text: 'Net 30.' }])
      .filter(f => f.kind === 'dup');
    assert.equal(d.length, 1); assert.deepEqual([...d[0].heads], ['Fees', 'Payment Terms', 'Payment terms']);
  });
  test('ending for convenience ruled out and allowed', () => { assert.deepEqual({ ...of('conv')[0] }, { kind: 'conv', a: 'Term', b: 'Termination', k: 6 }); });
  test('two governing laws', () => { assert.deepEqual([...of('law')[0].laws], ['Sweden', 'Kenya']); });
  test('a forum left open', () => { assert.equal(of('dispute')[0].words, 'courts (or arbitration)'); });
  test('a party word the paper does not define', () => {
    const n = of('names')[0]; assert.deepEqual([...n.defined], ['Customer', 'Pool Operator']); assert.deepEqual([...n.used], ['Supplier']);
  });
  test('a company named in a template, our own excepted', () => {
    assert.deepEqual([...of('company').map(f => f.name)], ['Nordic Pallet Pool AB']);
    assert.equal(W.wordingClashes(PALLET).filter(f => f.kind === 'company').length, 0, 'only a template is asked');
  });
  test('a clean paper says nothing', () => {
    assert.deepEqual([...W.wordingClashes([{ head: 'Payment Terms', text: 'The Customer pays within 30 days.' }, { head: 'Governing law', text: 'This agreement is governed by the laws of Sweden.' }])], []);
  });
  test('the Builder\'s check and the Send screen read it; Jambo is told the names', () => {
    assert.match(TB, /tbClashes\(\)\.forEach\(f => out\.push\(\{ kind: 'clash', tone: 'amb', f, k: f\.k \}\)\);/);
    /* RE-POINTED 3 Dec 2026 (red since #1216: the checked facts ride after the names) */
    assert.match(TB, /instruction: said \+ tbPartyNamesSay\(\)(?: \+ tbFactsSay\(\))?,/);
    assert.match(TB, /\+ tbPartyNamesSay\(\)(?: \+ tbFactsSay\(\))?\)\.slice\(0, 2000\)/);
    assert.match(R('js/core.js'), /wordingClashesOfContract\(c\)\.forEach\(f=>add\('warn','clash',clashSay\(f\)\)\)/);
    assert.match(TB, /it\.f\.kind === 'company'\) \{ const n = tbCompanyToBlank\(it\.f\.name\);/);
  });
  test('a contract\'s plain text is read in sections by its own headings', () => {
    const S = W.clashSectionsOfText('1. Payment Terms\nPay in 30 days.\n2. Governing Law\nGoverned by the laws of Sweden.\nARTICLE V DISPUTES\nCourts (or arbitration).');
    assert.deepEqual([...S.map(x => x.head)], ['Payment Terms', 'Governing Law', 'DISPUTES']);
  });
  test('the new file is on every stage and in the brain', () => {
    assert.match(R('js/app.js'), /import '\.\/clashcheck\.js';/);
    assert.match(R('test/world.js'), /'js\/clashcheck\.js'/);
    assert.match(R('js/brainmap.js'), /\['clashes', 'wordingClashes', 'see', 1\]/);
  });
});

describe('f1401 #8 #14 one section a topic; nothing proposed twice', () => {
  const load = secs => {
    const W = { window: null }; W.window = W; vm.createContext(W);
    W.CLAUSE_KINDS = [
      { category: 'Payment terms', re: /\b(payment\w*|invoic\w*|payable)\b/i, head: /\b(payment\w*|invoic\w*|fees?|charges?)\b/i },
      { category: 'Quality & rejection', re: /\bquality\b|\breject\w*\b/i, head: /\bquality\b|\breject\w*\b/i }];
    const pick = n => { const a = TB.indexOf(n); return TB.slice(a, TB.indexOf('\n}\n', a) + 2); };
    vm.runInContext(`var _tb = { blocks: [] }; const tbSections = () => window.SECS; const tbSectionText = s => s.text || '';
      const tbStandardFor = () => ''; const tbLibraryFor = h => { const t = tbKindOf(h); return t ? { kind: t, preferred: 'Payment within 30 days.' } : null; };
      ${pick('function tbKindOf(')}${pick('function tbLibraryOffers(')}${pick('function tbLibScore(')}${pick('function tbLibHomeIs(')}${pick('function tbLibOnePerTopic(')}
      window.F = { tbLibraryOffers, tbLibOnePerTopic, tbLibScore };`, W);
    W.SECS = secs; return W;
  };
  const S = [{ k: 1, head: 'Fees', text: '' }, { k: 2, head: 'Reconciliation & Invoicing', text: '' }, { k: 3, head: 'Payment Terms', text: '' }];
  test('the library offers its payment clause to Payment Terms only', () => {
    const W = load(S);
    assert.deepEqual(S.map(s => W.F.tbLibraryOffers(s)), [false, false, true]);
  });
  test('never where another section already carries it', () => {
    const W = load([{ k: 1, head: 'Fees', text: '' }, { k: 3, head: 'Payment Terms', text: 'Payment within 30 days.' }]);
    assert.equal(W.F.tbLibraryOffers({ k: 1, head: 'Fees', text: '' }), false);
  });
  test('an outline gets one "Your library" a topic, the rest drafted', () => {
    const W = load([]);
    const L = W.F.tbLibOnePerTopic(S.map(s => ({ heading: s.head, src: 'lib' })));
    assert.deepEqual(L.map(x => x.src), ['ai', 'ai', 'lib']);
  });
  test('a playbook position whose topic word the outline names is not added again', () => {
    assert.match(TB, /if \(topicWords\(r\.category\)\.some\(w => named\.has\(w\)\)\) return;/);
    assert.ok(TB.includes("const TB_TOPIC_STOP = new Set(['and', 'the', 'terms', 'term', 'standards'"));
  });
});

describe('f1401 #11 #12 the Builder', () => {
  test('Apply stays on its section', () => {
    const a = TB.slice(TB.indexOf('async function tbAccept('), TB.indexOf('async function tbAccept(') + 2400);
    assert.doesNotMatch(a, /tbNextEmpty\(k\)/); assert.doesNotMatch(a, /tbFocus\(nx\.k\)/);
  });
  test('Jambo\'s category reading takes only the category', () => {
    assert.match(TB, /_tb\.template = Object\.assign\(\{\}, _tb\.template, \{ category: r\.template\.category \}\);/);
    assert.doesNotMatch(TB, /_tb\.template = r\.template;/);
  });
  /* RE-POINTED 2 Dec 2026 (f1413, user testing: "the Pallet Pool template's description is the request text I typed"):
     what it is for, said from its own name — never one deal's words */
  test('a template started from nothing says what it is for, never the request\'s words', () => {
    /* RE-POINTED 3 Dec 2026 (red since #1216: the stream chosen in the facts pop-up rides on the same call) */
    assert.match(R('js/views/newstandard.js'), /description: i18t\('ns_desc_from_name', \{ name: nameOf\(\) \|\| i18t\('ns_untitled'\) \}\),/);
    assert.doesNotMatch(R('js/views/newstandard.js'), /description: String\(st\.said/);
  });
});

describe('f1401 #15 the Packaging Supply paper', () => {
  const CT = R('js/views/contract.js'), a = CT.indexOf("    PK:()=>({ title:'PACKAGING SUPPLY AGREEMENT',"), PK = CT.slice(a, CT.indexOf('    CM:()=>({', a));
  test('made on the signing date; takes effect on the start date', () => {
    assert.match(PK, /is made on the date the last party signs it and takes effect on \$\{D\('effDate'\)\}/);
  });
  test('a delivery term with its risk, asked on the form', () => {
    assert.match(PK, /\{key:'c5', title:'Delivery & Risk', body:`The Supplier shall deliver \$\{T\('deliveryTerm','e\.g\. DAP Stockholm'\)\} \(Incoterms® 2020\)\. Risk/);
    assert.match(R('js/templates.js'), /const TEMPLATE_DELIVERY = \{ PK:\{ label:'Delivery term \(Incoterms\)'/);
  });
  test('quality, inspection and rejection; arbitration; no Annexure A', () => {
    assert.match(PK, /title:'Quality, Inspection & Rejection'/); assert.match(PK, /reject non-conforming packaging/);
    assert.match(PK, /remain the Buyer's property\. \$\{LAWARB\}/); assert.doesNotMatch(PK, /Annexure/);
  });
  test('the library\'s governing law names one forum', () => {
    const J = require('../js/jurisdiction.js');
    if (J.jxPreferredLaw) { assert.doesNotMatch(J.jxPreferredLaw(), /\(or /); assert.match(J.jxPreferredLaw(), /finally resolved by arbitration/); assert.doesNotMatch(J.jxFallbackLaw(), /arbitration/); }
    else assert.match(R('js/jurisdiction.js'), /shall be finally resolved by \$\{jx\(\)\.arbitration\}/);
  });
  test('every built-in paper prints the contract\'s own currency', () => {
    assert.match(CT, /const CUR  = \(typeof contractCurrency==='function'\) \? contractCurrency\(c\)/);
  });
});
