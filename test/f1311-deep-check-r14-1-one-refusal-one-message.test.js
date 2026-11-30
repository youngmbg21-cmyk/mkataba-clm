'use strict';
/* f1311 — DEEP CHECK ROUND 14, R14-1 (30 Nov 2026).
   THE PROMISE: a refusal says the REAL reason for this attempt, ONCE, where the reader looks (the funnel's rule
   since R12-3 and R13-2). "Nothing changed" is said only when nothing changed.
   THE FAULT: when the signed-contract freeze (or the desk) turns away a single filing, the funnel draws its red box
   with the real reason — and the door that pressed then adds its own "Nothing changed — no fingerprint was filed"
   (the clause editor, the inline pencil, Jambo's Apply on one clause, the one-press counter, the engine's File
   change), or "That wording matches the clause already". Two boxes, and the second one is untrue.
   Red on origin/main. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld, supplyContract } = require('./world');

async function bench(){
  const w = buildWorld({ negotiationView: true, contractView: true });
  const { win } = w;
  try{ win.innerWidth = 1440; }catch(_){}
  win.promptDialog = async () => '';
  win.openAI = () => {}; win.aiPush = () => {}; win.renderAIFeed = () => {};
  win.copilotAvailable = () => false;
  win.openShareModal = () => {}; win.counterpartyContact = () => null; win.cachedShares = () => [];
  const c = supplyContract();
  win.negoInit(c);
  await win.negoFileProposal(c, win.negoBaseText(c).replace('thirty (30) days', 'sixty (60) days'),
    { side: 'counterparty', author: 'Amina Wanjiru' });
  win.state = Object.assign({}, win.state, { contracts: [c], activeId: c.id, view: 'redline' });
  win.getContract = id => (id === c.id ? c : null);
  return { w, win, c, doc: win.document };
}
const sign = c => { c.signatures = [{ party: 'counterparty', name: 'Amina Wanjiru', at: '2026-11-30T09:00:00.000Z' }]; };
const said = w => w.log.toasts.map(t => t.kind + ':' + t.msg);
const nothing = t => /nothing changed|inget ändrades|matches the clause already|nothing filed/i.test(t.msg);

test('R14-1 (1) the clause editor: a signature landed while the box was open — one reason, never "nothing changed"', async () => {
  const p = await bench();
  const theirs = p.c.changes.find(x => x.authorSide === 'counterparty');
  assert.ok(p.win.rlOpenClauseEditor(p.c, theirs.clauseId, {}), 'set-up: the editor opens');
  p.win.ceApply('Undisputed invoices are payable within forty-five (45) days.', 'x');
  sign(p.c);
  const ch = await p.win.ceFile('');
  assert.equal(ch, null, 'set-up: the freeze refuses');
  const red = p.w.log.toasts.filter(t => t.kind === 'err');
  assert.equal(red.length, 1, 'the real reason, once: ' + JSON.stringify(said(p.w)));
  assert.match(red[0].msg, /already signed/i);
  assert.equal(p.w.log.toasts.filter(nothing).length, 0, 'and no "nothing changed" after it: ' + JSON.stringify(said(p.w)));
  const row = p.doc.querySelector('#ce-say');
  assert.ok(!row || !/nothing changed/i.test(row.textContent), 'the page beside the button does not say "nothing changed" either: ' + (row && row.textContent));
});

test('R14-1 (2) the one-press counter: one reason, never "nothing changed"', async () => {
  const p = await bench();
  const theirs = p.c.changes.find(x => x.authorSide === 'counterparty');
  sign(p.c);
  /* the counter's own reading needs the precedent's figures; stood in, because the door's filing is what is asked */
  p.win.newLookOn = () => true;
  p.win.precedentTopicOf = () => ({ key: 'pay', unit: 'days', num: t => { const m = String(t).match(/\((\d+)\)/); return m ? Number(m[1]) : null; } });
  p.win.rlpRangeFor = () => null;
  await p.win.rlOnePressCounter(p.c.id, theirs.id, 45);
  const red = p.w.log.toasts.filter(t => t.kind === 'err');
  assert.equal(red.length, 1, 'the real reason, once: ' + JSON.stringify(said(p.w)));
  assert.equal(p.w.log.toasts.filter(nothing).length, 0, 'and no "nothing changed" after it: ' + JSON.stringify(said(p.w)));
});

test('R14-1 (3) a filing that really changes nothing still says so, with no red box', async () => {
  const p = await bench();
  const theirs = p.c.changes.find(x => x.authorSide === 'counterparty');
  const cl = p.win.negoClauseNowById(p.c, theirs.clauseId);
  assert.ok(p.win.rlOpenClauseEditor(p.c, theirs.clauseId, {}), 'set-up: the editor opens');
  p.win.ceApply(cl.text, 'x');
  await p.win.ceFile('');
  assert.equal(p.w.log.toasts.filter(t => t.kind === 'err').length, 0, 'no red box for a no-op: ' + JSON.stringify(said(p.w)));
});

test('R14-1 (4) every single filing door says the refusal through the one reading, not its own "nothing changed"', () => {
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const NEGO = strip(fs.readFileSync(path.join(__dirname, '..', 'js/views/negotiation.js'), 'utf8'));
  const CE = strip(fs.readFileSync(path.join(__dirname, '..', 'js/views/clauseeditor.js'), 'utf8'));
  const region = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'region ' + a); const j = src.indexOf(b, i + a.length); return src.slice(i, j < 0 ? i + 4000 : j); };
  for (const [src, a, b] of [
    [NEGO, 'async function rlOnePressCounter(', '\nfunction '],
    [NEGO, 'async function rlInlineSave(', '\nfunction '],
    [NEGO, 'const fileAndRepaint = async', '\n  };'],
    [NEGO, 'data-ai-apply]\')?.addEventListener', '\n  });'],
    [NEGO, 'const fileFrom = async', '\n  };'],
    [CE, 'async function ceFile(why)', '\nfunction '],
    [CE, 'async function ceFileNew(', '\nasync function '],
  ]) assert.match(region(src, a, b), /negoRefusalSay\(/, a + ' says the funnel\'s reason through negoRefusalSay');
});
