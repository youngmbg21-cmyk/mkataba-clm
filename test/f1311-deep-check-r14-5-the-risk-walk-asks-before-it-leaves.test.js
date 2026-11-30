/* DEEP CHECK ROUND 14 — R14-5 (fresh eyes, 30 Nov 2026). Run: node --test test/f1311-deep-check-r14-5-the-risk-walk-asks-before-it-leaves.test.js
   THE PROMISE: the clause editor asks before you leave unfiled work (ceLeaveGuard, "one guard, every door out of one
   draft"). THE FAULT: on the editor's Risks tab the walk's own presses — ‹ Previous, Skip, the foot's walk arrows,
   ‹ Back, and "Which clause is this about?" choosing another clause — close the editor and open it again on another
   risk through js/risks.js (_rkEditorOpen → rlCloseClauseEditor) without asking, so wording typed for one risk is thrown
   away in silence. The dropdown's own pick (cePickGo) already asks; the walk's buttons did not. Red on origin/main 92df870. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'js/risks.js'), 'utf8');
const CM = fs.readFileSync(path.join(__dirname, '..', 'js/clausemodel.js'), 'utf8');
const KINDS = CM.slice(CM.indexOf('const CLAUSE_KINDS = ['), CM.indexOf('/* ---------- reading a heading'));
const CLAUSES = [
  { clauseId: 'k1', title: 'Supply', headingText: '1. Supply', text: 'The Supplier shall supply the material.' },
  { clauseId: 'k2', title: 'Payment', headingText: '2. Payment', text: 'Payment within 30 days.' },
  { clauseId: 'k3', title: 'Quality', headingText: '3. Quality', text: 'Consignments may be rejected within 3 days.' },
  { clauseId: 'k5', title: 'Signatures', headingText: '5. Signatures', text: 'Signed for and on behalf of each party.' },
];
const F = id => ({ id, sev: 'med', kind: 'risk', title: 'Odd mechanics ' + id, anchor: 'doc', what: 'Unclear.', why: 'Disputes.', fix: 'Clarify.' });

function stage(){
  const s = { asks: 0, closes: 0, opens: [], answer: false, open: false };
  const ctx = { console, negoClauseList: () => CLAUSES, rlPbFindClause: () => null, templateClauseTitles: () => ({}),
    riskMayAct: () => true, ceApply: () => true, ceRenderLane: () => {}, ceRenderAll: () => {}, ceBoxWords: () => '',
    copilotAvailable: () => false, persist: () => {}, toast: () => {},
    clauseEditorOpen: () => s.open,
    rlCloseClauseEditor: () => { s.closes++; s.open = false; },
    rlOpenClauseEditor: (c, id, o) => { s.opens.push({ id, o }); s.open = true; return true; },
    ceLeaveGuard: go => { s.asks++; if (s.answer) go(); },
    ceNewPlace: () => 'k2', ceSetNewPlace: () => true };
  ctx.window = ctx;
  ctx.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {} };
  vm.createContext(ctx);
  vm.runInContext(KINDS + '\nObject.assign(window, { CLAUSE_KINDS, clauseKindByKey, clauseKind, ruleKind });', ctx);
  vm.runInContext(SRC, ctx);
  s.w = ctx;
  s.c = { id: 'K14', scan: { at: 'today', dismissed: [], findings: [F('a1'), F('a2'), F('a3')] }, changes: [] };
  return s;
}
const where = s => { const i = s.w.riskWalkInfo(s.c); return i ? String(i.key) + '|' + String(i.at) : 'none'; };

for (const act of ['skip', 'prev', 'back']){
  test(`R14-5 the walk's ${act} asks before it throws a typed draft away, and stays where it is when the reader stays`, () => {
    const s = stage();
    assert.equal(s.w.riskEditStart(s.c, 's:a1'), true, 'the walk starts in the editor');
    if (act === 'prev'){ s.answer = true; s.w.riskWalkPress(s.c, 'skip'); s.answer = false; }
    const at = where(s), closes = s.closes, asks = s.asks;
    s.w.riskWalkPress(s.c, act);
    assert.ok(s.asks > asks, 'the leave question was asked');
    assert.equal(s.closes, closes, 'the editor was not closed over the draft');
    assert.equal(where(s), at, 'the walk did not move on behind the question');
  });
}

test('R14-5 choosing another clause for the risk asks first too', () => {
  const s = stage();
  s.w.riskEditStart(s.c, 's:a1');
  const closes = s.closes, asks = s.asks;
  s.w.riskWherePick(s.c, 'chg:k3');
  assert.ok(s.asks > asks, 'the leave question was asked');
  assert.equal(s.closes, closes, 'the editor was not closed over the draft');
});

test('R14-5 a yes goes on exactly as before', () => {
  const s = stage();
  s.w.riskEditStart(s.c, 's:a1');
  s.answer = true;
  const n = s.opens.length;
  s.w.riskWalkPress(s.c, 'skip');
  assert.equal(s.opens.length, n + 1, 'the next risk opens');
  assert.match(where(s), /^s:a2\|/);
});
