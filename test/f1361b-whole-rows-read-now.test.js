'use strict';
/* f1361b — A WHOLE-CONTRACT ROW IS BUILT FROM THE CLAUSE AS IT READS AT THE PRESS (fresh-eyes check, 3 Dec 2026).
   Each row's new wording was built once, when Jambo answered, and Apply filed that stored wording: two rows on ONE
   clause, Apply A then Apply B, left only B (our second change on a clause folds as a revision of the first). Now
   Apply re-reads the clause (our own live ask on it, else what stands) and changes the row's quote in THAT; where the
   quote is gone the row says Not placed and files nothing.
   AT THE PARENT (1) fails: the second Apply filed wording without "sixty"; (2) fails: the stale row filed. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld, supplyContract } = require('./world');

function bench(answer){
  const w = buildWorld({ negotiationView: true, contractView: true });
  const { win } = w;
  win.promptDialog = async () => '';
  win.openAI = () => {}; win.aiPush = () => {}; win.renderAIFeed = () => {};
  win.copilotAvailable = () => true;
  win.openShareModal = () => {}; win.counterpartyContact = () => null; win.cachedShares = () => [];
  win.api = async () => answer;
  const c = supplyContract();
  win.negoInit(c);
  win.state = Object.assign({}, win.state, { contracts: [c], activeId: c.id, view: 'redline' });
  win.getContract = id => (id === c.id ? c : null);
  try { win.innerWidth = 1440; } catch (_){}
  return { win, c };
}
const DAYS = { clauseNumber: '3', clauseLabel: '3. PAYMENT', op: 'replace', signed: 'thirty (30) days', amended: 'sixty (60) days', why: 'when we pay' };
const SUM = { clauseNumber: '3', clauseLabel: '3. PAYMENT', op: 'replace', signed: 'KES 4,800,000', amended: 'KES 5,000,000', why: 'the value' };
const DAYS_AGAIN = { clauseNumber: '3', clauseLabel: '3. PAYMENT', op: 'replace', signed: 'thirty (30) days', amended: 'forty-five (45) days', why: 'when we pay' };

async function asked(p){
  const id = p.win.negoClauseList(p.c)[0].clauseId;
  assert.ok(p.win.rlOpenClauseEditor(p.c, id, {}), 'the editor opens');
  p.win.ceSetWhole(true);
  await p.win.ceAsk('make payment 60 days and the value KES 5,000,000');
  return [...p.win.document.querySelectorAll('#ce-lane [data-ce-wh$=":apply"]')].map(b => b.getAttribute('data-ce-wh'));
}
const wordsOnPayment = p => {
  const live = (p.c.changes || []).filter(ch => ch && !ch.withdrawn && ch.status === 'pending' && /PAYMENT|3/i.test(String(ch.clauseLabel || '')));
  return live.map(ch => String(ch.newText || p.win.richToText(ch.bodyHtml || ''))).join(' | ');
};

describe('f1361b whole-contract rows read the clause at the press', () => {
  test('(1) two rows on one clause: Apply both keeps both', async () => {
    const p = bench({ items: [DAYS, SUM], notFound: [] });
    const keys = await asked(p);
    assert.equal(keys.length, 2, 'both rows on offer');
    await p.win.ceWholePress(keys[0]);
    await p.win.ceWholePress(keys[1]);
    const w = wordsOnPayment(p);
    assert.match(w, /sixty \(60\) days/, 'the first Apply is kept');
    assert.match(w, /KES 5,000,000/, 'the second Apply is filed');
  });
  test('(2) a row whose words are gone says Not placed and files nothing', async () => {
    const p = bench({ items: [DAYS, DAYS_AGAIN], notFound: [] });
    const keys = await asked(p);
    await p.win.ceWholePress(keys[0]);
    const n = (p.c.changes || []).length, before = wordsOnPayment(p);
    await p.win.ceWholePress(keys[1]);
    assert.equal((p.c.changes || []).length, n, 'no change added');
    assert.equal(wordsOnPayment(p), before, 'nothing written over');
    assert.doesNotMatch(wordsOnPayment(p), /forty-five/);
    const chips = [...p.win.document.querySelectorAll('#ce-lane .ce-wh .chip')].map(e => e.textContent);
    assert.equal(chips[1], 'Not placed');
    assert.match(p.win.document.querySelector('#ce-lane').textContent, /no longer in the clause/);
  });
  test('(3) the words are in both books', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js/i18n.js'), 'utf8');
    assert.equal((src.match(/\n    ce_wh_moved: /g) || []).length, 2);
  });
});
