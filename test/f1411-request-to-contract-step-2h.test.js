/* f1411 — REQUEST TO CONTRACT, STEP 2 ROUND H (brief of 2 Dec 2026: bugs 9, 12, 16). AT THE PARENT every check below fails.
     9  a draft from a request is filed in its company template's own stream, ahead of the stream the request was raised in
     12 Jambo never writes a company's name into a template and a blank asked is a blank (both drafting instructions);
        he renames a section's heading when asked, and Apply puts the new heading on the paper
     16 the owner's Warehousing template is their own data (not HaTi's code): the checks now find what was wrong with it —
        two signature blocks, numbered articles that skip (VI–IX), a currency that is not the company's — so it is fixed
        in the Builder */
'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const TB = R('js/views/templatebuilder.js');

describe('f1411 9 the draft goes to its template\'s stream', () => {
  test('a company template\'s stream fills the form ahead of the request\'s', () => {
    assert.match(R('js/views/intake.js'), /if\(tplFolder\) prefill\.folder=tplFolder;\n\s*intakeOpenHeld\(r, \(\)=>openNewAgreement\(\{ pick:\{ kind:fit\.kind, id:fit\.id \}, prefill,/);
  });
});

describe('f1411 12 Jambo follows the drafter', () => {
  test('both drafting instructions: no company name, a blank asked is a blank', () => {
    assert.match(R('js/ai.js'), /Never write a particular company\\'s or person\\'s name into the wording/);
    assert.match(R('server/server.js'), /never write a particular company's or person's name into the wording, even one the description gives/);
  });
  test('a heading he was asked to rename is taken off the wording and applied by Apply', () => {
    const AI = R('js/ai.js');
    assert.match(AI, /start "proposedText" with one line "HEADING: <the new heading>"/);
    const a = AI.indexOf('let txt = String(parsed.proposedText'), b = AI.indexOf('proposedText: aiDropRestatedHeading(txt, head, existing) };', a);
    const W = {}; vm.createContext(W);
    vm.runInContext(`function f(parsed){ ${AI.slice(a, b).replace(/return \{[\s\S]*$/, '')} return { renamed, txt }; } this.f = f;`, W);
    const r = W.f({ proposedText: 'HEADING: 3. Pool Operator Duties\nThe Pool Operator shall lend pallets.' });
    assert.equal(r.renamed, 'Pool Operator Duties'); assert.equal(r.txt, 'The Pool Operator shall lend pallets.');
    assert.match(TB, /if \(a\.heading && sec\.headIndex != null && _tb\.blocks\[sec\.headIndex\]/);
    assert.match(R('server/server.js'), /heading: \{ type: 'string', description: 'Only when the drafter asks to rename this section/);
  });
});

describe('f1411 16 the checks that find what was wrong with the Warehousing template', () => {
  const W = {}; W.window = W; vm.createContext(W); vm.runInContext(R('js/clashcheck.js'), W);
  const S = [{ head: 'Article I Parties', text: 'x' }, { head: 'Article II Term', text: 'x' }, { head: 'Article III Storage', text: 'x' },
    { head: 'Article IV Fees', text: 'x' }, { head: 'Article V Insurance', text: 'Insurance of $ 100,000.' }, { head: 'Article X Law', text: 'x' }];
  test('articles that skip are named', () => {
    const g = W.wordingClashes(S).find(f => f.kind === 'gap');
    assert.deepEqual([...g.missing], ['VI', 'VII', 'VIII', 'IX']);
  });
  test('a currency that is not the company\'s, in a template', () => {
    const c = W.wordingClashes(S, { template: true, currency: 'SEK' }).find(f => f.kind === 'cur');
    assert.equal(c.sign, '$'); assert.equal(c.head, 'Article V Insurance');
    assert.equal(W.wordingClashes(S, { template: true, currency: 'USD' }).filter(f => f.kind === 'cur').length, 0);
  });
  test('two signature blocks are said; the check is handed the company currency', () => {
    assert.match(TB, /if \(sigs\.length > 1\) out\.push\(\{ kind: 'sig2', tone: 'amb', n: sigs\.length, at: sigs\[1\] \}\);/);
    /* RE-POINTED 5 Dec 2026 (MK-527): the deal's own currency first where the facts name one, else the company's */
    assert.match(TB, /\{ template: true, ours, currency: dealCur \|\| \(typeof jxCurrency === 'function' \? jxCurrency\(\) : ''\) \}/);
  });
});
