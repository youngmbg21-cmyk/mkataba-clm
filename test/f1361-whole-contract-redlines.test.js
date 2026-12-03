'use strict';
/* f1361 — A CHANGE ACROSS THE WHOLE CONTRACT, ONE REDLINE PER CLAUSE (owner, 1 Dec 2026: "why am i unable to create a
   redline in editor when on whole contract mode" → "let Jambo make changes on the whole contract too … one change per
   clause, and you press Apply on the ones you want" → "build it").
   (1) on the whole contract a sentence that asks for a change is a change; a question is still a question
   (2) Jambo's items are placed on the clause that holds their words; nothing is filed until Apply
   (3) Apply files THAT clause through the one funnel; Skip files nothing and Undo brings it back
   (4) who must not: their seat, a Viewer, a signed paper get no change drafted; the clause open in the box with words
       typed is never written over
   (5) the server's reader has a redline mode that writes no new clause; every word in both books
   AT THE PARENT every test here fails: whole-contract mode only answered. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld, supplyContract } = require('./world');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function bench(answer){
  const w = buildWorld({ negotiationView: true, contractView: true });
  const { win } = w;
  win.promptDialog = async () => '';
  win.openAI = () => {}; win.aiPush = () => {}; win.renderAIFeed = () => {};
  win.copilotAvailable = () => true;
  win.openShareModal = () => {}; win.counterpartyContact = () => null; win.cachedShares = () => [];
  const calls = [];
  win.api = async (p, m, body) => { calls.push({ p, body }); return answer || { items: [], notFound: [] }; };
  const c = supplyContract();
  win.negoInit(c);
  win.state = Object.assign({}, win.state, { contracts: [c], activeId: c.id, view: 'redline' });
  win.getContract = id => (id === c.id ? c : null);
  try { win.innerWidth = 1440; } catch (_){}
  return { win, c, calls };
}
const PAY = { clauseNumber: '3', clauseLabel: '3. PAYMENT', op: 'replace', signed: 'Payment shall be made within thirty (30) days of a valid invoice.',
  amended: 'Payment shall be made within sixty (60) days of a valid invoice.', why: 'it sets when we pay' };
const DEL = { clauseNumber: '2', clauseLabel: '2. DELIVERY', op: 'replace', signed: 'The Supplier shall deliver within fourteen (14) days of each purchase order.',
  amended: 'The Supplier shall deliver within ten (10) days of each purchase order.', why: 'it sets the delivery time' };
const GONE = { clauseNumber: '9', clauseLabel: '9. NOWHERE', op: 'replace', signed: 'Words this contract does not have at all.', amended: 'x', why: '' };

async function open(p, clauseIdx = 0){
  const id = p.win.negoClauseList(p.c)[clauseIdx].clauseId;
  assert.ok(p.win.rlOpenClauseEditor(p.c, id, {}), 'the editor opens');
  p.win.ceSetWhole(true);
  return id;
}

describe('f1361 whole-contract redlines', () => {
  test('(1) a change is a change, a question is a question', () => {
    const { win } = bench();
    for (const q of ['make all payment terms 60 days', 'Replace Supplier with Vendor everywhere', 'can you change the delivery days to 10?', 'ändra betalningsvillkoren till 60 dagar'])
      assert.equal(win.ceWholeIsChange(q), true, q);
    for (const q of ['where do we cap liability?', 'what does clause 3 say', 'is there a renewal clause?', ''])
      assert.equal(win.ceWholeIsChange(q), false, q);
  });

  test('(2) a change asked on the whole contract is drafted per clause, placed, and nothing filed', async () => {
    const p = bench({ items: [PAY, DEL, GONE], notFound: [{ what: 'Interest on late payments' }] });
    await open(p);
    const before = (p.c.changes || []).length;
    await p.win.ceAsk('make payment 60 days and delivery 10 days');
    assert.equal(p.calls.length, 1, 'one reading asked');
    assert.equal(p.calls[0].p, 'ai/amend');
    assert.equal(p.calls[0].body.mode, 'redline', 'in redline mode');
    assert.equal((p.c.changes || []).length, before, 'nothing filed before Apply');
    const cards = [...p.win.document.querySelectorAll('#ce-lane .ce-wh')];
    assert.equal(cards.length, 3, 'one card per item');
    assert.ok(cards[0].querySelector('[data-ce-wh$=":apply"]') && cards[1].querySelector('[data-ce-wh$=":apply"]'), 'Apply on each placed clause');
    assert.equal(cards[2].querySelector('[data-ce-wh]'), null, 'no Apply on a change that could not be placed');
    assert.match(cards[0].querySelector('.pv').innerHTML, /sixty/, 'the change marked against the clause');
    assert.match(p.win.document.querySelector('#ce-lane').textContent, /Interest on late payments/, 'what no clause covers is said');
  });

  test('(3) Apply files that clause through the funnel; Skip files nothing, Undo brings it back', async () => {
    const p = bench({ items: [PAY, DEL], notFound: [] });
    await open(p, 0);
    await p.win.ceAsk('make payment 60 days and delivery 10 days');
    const key = el => el.getAttribute('data-ce-wh');
    const btns = () => [...p.win.document.querySelectorAll('#ce-lane [data-ce-wh]')];
    const apply0 = btns().find(b => /:0:apply$/.test(key(b)));
    await p.win.ceWholePress(key(apply0));
    const filed = (p.c.changes || []).filter(ch => ch && !ch.withdrawn);
    assert.equal(filed.length, 1, 'one change filed');
    assert.match(String(filed[0].bodyHtml || ''), /sixty \(60\) days/, 'with the new words');
    assert.match(String(filed[0].clauseLabel || filed[0].clauseId), /PAYMENT|3/i, 'on the payment clause');
    const skip1 = btns().find(b => /:1:skip$/.test(key(b)));
    await p.win.ceWholePress(key(skip1));
    assert.equal((p.c.changes || []).filter(ch => ch && !ch.withdrawn).length, 1, 'Skip files nothing');
    const back = btns().find(b => /:1:back$/.test(key(b)));
    assert.ok(back, 'Undo after Skip');
    await p.win.ceWholePress(key(back));
    assert.ok(btns().find(b => /:1:apply$/.test(key(b))), 'the change is back on offer');
    assert.match(p.win.document.querySelector('#ce-lane .ce-wh .chip').textContent, /Filed/, 'the filed one says so');
  });

  test('(4) who must not: their seat, a Viewer, a signed paper — and typed words are never written over', async () => {
    const p = bench({ items: [PAY], notFound: [] });
    await open(p);
    p.win.mayActOn = () => false;
    assert.equal(p.win.ceWholeMayChange(), false, 'a Viewer is drafted no change');
    p.win.mayActOn = () => true;
    assert.equal(p.win.ceWholeMayChange(), true, 'an editor is');
    const was = p.win.negoWordingFrozen; p.win.negoWordingFrozen = () => true;
    assert.equal(p.win.ceWholeMayChange(), false, 'nor on a signed paper');
    p.win.negoWordingFrozen = was;
    await p.win.ceAsk('make payment 60 days');
    /* the PAYMENT clause open with words typed: Apply asks them to save or discard first */
    const q = bench({ items: [PAY], notFound: [] });
    const payIdx = q.win.negoClauseList(q.c).findIndex(cl => /PAYMENT/i.test(cl.headingText || cl.titleText || cl.headingHtml || ''));
    assert.ok(payIdx >= 0, 'the payment clause is found');
    await open(q, payIdx);
    q.win.ceBoxWords && q.win.ceBoxWords('Typed by the reader, not yet saved.');
    const src = read('js/views/clauseeditor.js');
    assert.match(src, /if \(mine && \(_ceText !== _ceBase \|\| _ceHead !== _ceHeadBase\)\)\{ r\.say = _cet\('ce_wh_draft_first'\)/, 'unsaved words in that clause stop Apply');
    assert.match(src, /const ceSide = \(\) =>/, 'the seat is the editor\'s own');
    assert.doesNotMatch(src.replace(/\/\*[\s\S]*?\*\//g, ''), /negoDeleteClause\(/, 'a whole clause is never removed from here (its own door)');
    assert.match(src, /function ceWholeMayChange\(\)\{\s*if \(!_ceC \|\| ceNoAi\(\) \|\| ceSide\(\) !== 'owner'\) return false;/, 'their seat drafts nothing');
    /* RE-POINTED 2 Dec 2026 (f1393, say the change): a said change across the contract lets its own state go here */
    /* RE-POINTED 3 Dec 2026 (fresh-eyes check): a change SAID in a Jambo box is a change here too, whatever its verb */
    assert.match(src, /if \(whole && !opts\.asking && \(opts\.say \|\| ceWholeIsChange\(q\)\) && ceWholeMayChange\(\)\)\{ if \(opts\.say\) _ceSay = null; return ceWholeChange\(q, opts\); \}/, 'only a change, only for who may');
  });

  test('(5) the server reads it as redlines and writes no new clause; every word in both books', () => {
    const srv = read('server/server.js');
    assert.match(srv, /const redline = req\.body && req\.body\.mode === 'redline';/, 'the redline mode');
    assert.match(srv, /if \(redline && it\.op === 'insert'\) \{ dropped\+\+; return false; \}/, 'no new clause written');
    const W = buildWorld().win;
    for (const k of ['ce_wh_head_one', 'ce_wh_head_other', 'ce_wh_none', 'ce_wh_filed', 'ce_wh_refused', 'ce_wh_skipped', 'ce_wh_not_placed', 'ce_wh_whole_clause', 'ce_wh_skip', 'ce_wh_clause', 'ce_wh_not_found', 'ce_wh_cut', 'ce_wh_draft_first']){
      const en = read('js/i18n.js').match(new RegExp('\\n    ' + k + ': ', 'g')) || [];
      assert.equal(en.length, 2, k + ' in both books');
    }
    void W;
  });
});
