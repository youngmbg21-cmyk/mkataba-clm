/* DEEP CHECK ROUND 14 — R14-6 (fresh eyes, 30 Nov 2026). Run: node --test test/f1311-deep-check-r14-6-the-editor-offers-answers-only-to-who-may-answer.test.js
   THE PROMISE: Accept, Reject and Counter on the other side's asks are offered only to people who may answer the other
   side (negoMayAnswer: with the desk rule on, the lead or an admin) — in the column, in the notes beside the paper, AND
   in the editor. THE FAULT: the clause editor, as the Dossier's Editor tab, draws "They asked" with Accept · Reject to
   anyone who may open the editor, so a desk contributor (who may redline, and so may open it) is offered both: Accept
   closes the editor and presses a row button that is not drawn for them (nothing happens, nothing said), Reject says
   "Reject it on its row in Redlines", where no such button is drawn for them either. The column (rlActorHeld) and the
   notes beside the paper (R14-4) already hold it back. Red on origin/main 92df870. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildWorld, supplyContract } = require('./world');

const PAPER = '<h1>SERVICES</h1><h2>1. Services</h2><p>AIT shall provide services.</p>'
  + '<h2>2. Payment</h2><p>Payment shall be due within thirty (30) days.</p>'
  + '<h2>3. Governing Law</h2><p>This Agreement is governed by the laws of Norway.</p>';

async function stage(mayAnswer){
  const w = buildWorld({ negotiationView: true, contractView: true, playbook: true });
  const { win } = w;
  const doc = win.document;
  win.promptDialog = async () => 'because';
  win.confirmDialog = async () => false;
  win.toast = () => {};
  win.openAI = () => {}; win.aiPush = () => {}; win.renderAIFeed = () => {};
  win.copilotAvailable = () => false;
  const c = supplyContract({ redlineText: PAPER });
  win.negoInit(c);
  win.state = Object.assign({}, win.state, { contracts: [c], activeId: c.id, view: 'redline' });
  win.getContract = id => (id === c.id ? c : null);
  Object.defineProperty(win, 'innerWidth', { value: 1440, configurable: true });
  win.newLookOn = () => true;
  doc.documentElement.classList.add('lg-new');
  const cl = win.negoClauseList(c).find(x => /Payment shall/.test(String(x.text || '')));
  const theirs = await win.negoEditClause(c, cl.clauseId, '<p>Payment shall be due within ninety (90) days.</p>',
    { side: 'counterparty', author: 'Amina Wanjiru' });
  assert.ok(theirs && theirs.id, 'their ask is on the clause');
  /* the seat: the one question every other place asks */
  win.negoMayAnswer = () => mayAnswer;
  assert.equal(win.rlOpenClauseEditor(c, cl.clauseId, { changeId: theirs.id }), true, 'the editor opens on the clause');
  const page = doc.getElementById('clause-editor');
  assert.ok(page && page.classList.contains('is-tabbed'), 'as the Dossier\'s Editor tab');
  return { win, doc, page };
}
const acts = p => [...p.page.querySelectorAll('[data-ce-act="ladder-accept"], [data-ce-act="theirs-reject"]')].map(b => b.getAttribute('data-ce-act'));

test('R14-6 who may answer them sees Accept · Reject under what they asked', async () => {
  const p = await stage(true);
  assert.ok(p.page.querySelector('#ce-tasked .ce-tquote'), 'what they asked is shown');
  assert.deepEqual(acts(p).filter((x, i, a) => a.indexOf(x) === i).sort(), ['ladder-accept', 'theirs-reject']);
});

test('R14-6 a seat that may not answer them reads what they asked, and is offered no Accept or Reject', async () => {
  const p = await stage(false);
  assert.ok(p.page.querySelector('#ce-tasked .ce-tquote'), 'what they asked is still shown');
  assert.deepEqual(acts(p), [], 'no Accept or Reject is drawn for a seat that may not answer');
});
