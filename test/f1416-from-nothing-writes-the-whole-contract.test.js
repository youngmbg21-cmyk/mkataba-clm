/* f1416 — FROM NOTHING, JAMBO WRITES THE WHOLE CONTRACT (owner, 2 Dec 2026: "I asked you previously to have the create
   from nothing to now build the whole contract then legal can edit clause by clause"). AT THE PARENT every check fails:
   the whole draft started only for a paper built for a colleague's request. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('every From nothing build with words starts the whole draft, a request or not', () => {
  const TB = R('js/views/templatebuilder.js');
  const at = TB.indexOf("tbOutlineAdd({ walk: _tb.start.walk !== false });");
  const reg = TB.slice(at, TB.indexOf('function tbAskRestore', at));
  assert.match(reg, /if \(_tb\.start && _tb\.start\.kind === 'scratch' && _tb\.start\.walk !== false && _tb\.said && tbSections\(\)\.length && tbSections\(\)\.every\(tbSectionOwes\)\) \{\n\s*_tb\.scope = 'all'; tbWholeStart\(_tb\.said, \{ first: true \}\);/ /* RE-POINTED 5 Dec 2026 (Deep Check R1): the first draft is never narrowed */);
  assert.doesNotMatch(reg.replace(/\/\*[\s\S]*?\*\//g, ''), /intakeBuildingFor/, 'not only for a request');
});
test('the button says what it does, both books', () => {
  const I = R('js/i18n.js');
  assert.match(I, /nsl_open_n_other: 'Write the whole contract: \{n\} sections',/);
  assert.match(I, /nsl_open_n_other: 'Skriv hela avtalet: \{n\} avsnitt',/);
});
test('the Handbook says it', () => { assert.match(R('js/handbook.js'), /Jambo writes the whole contract at once/); assert.match(R('js/handbook.js'), /\{ui:nsl_how_whole\}/); });

/* FROM NOTHING STARTS FROM A REQUEST, LIKE THE OTHER STARTS (owner, 2 Dec 2026) */
test('the request picker on From nothing fills the box and links the build', () => {
  const NS = R('js/views/newstandard.js');
  assert.match(NS, /function nsReqLineHtml\(st\) \{/);
  /* AT THE TOP, AS ON OUR PAPER (owner, 2 Dec 2026: "Start from request should be at the top like the other tabs"):
     first thing under the tabs, before the page's own head, on both steps */
  assert.match(NS, /nsMount\(`<div class="nsl">\$\{nsReqLineHtml\(st\)\}\$\{nsLgHead\(i18t\('ns_scratch'\), sub\(\)\)\}/);
  assert.doesNotMatch(NS, /return `\$\{nsReqLineHtml\(st\)\}<label class="nss-fld">/, 'not down by the box any more');
  assert.match(NS, /naFromReqToggle\(rb, \{ onPick: id => \{/);
  assert.match(NS, /st\.req = r\.id; if \(typeof intakeBuildStart === 'function'\) intakeBuildStart\(r\.id\);/);
  assert.match(NS, /st\.said = typeof intakeAskedOf === 'function' \? intakeAskedOf\(r\)/);
});
test('the picker hands the choice back; the sheet\'s request travels with the tab', () => {
  const W = R('js/wizard.js');
  assert.match(W, /if\(onPick\)\{ onPick\(id\); return; \}/);
  assert.match(W, /req:\(x&&x\.req\)\|\|_naReq\|\|null \}\);/);
  assert.match(W, /o=o\|\|\{\};\n\s*_naReq=o\.fromRequest\|\|null;/);
});
test('built for no request, a link left over is let go', () => {
  assert.match(R('js/views/newstandard.js'), /if \(req0 && typeof intakeBuildStart === 'function'\) intakeBuildStart\(req0\.id\);\n\s*else if \(typeof intakeBuildDone === 'function'\) intakeBuildDone\(\);/);
});
test('only who may draft is offered requests (intakeDraftable is empty for a Viewer)', () => {
  assert.match(R('js/views/intake.js'), /function intakeDraftable\(\)\{\n\s*if\(typeof canEdit!=='function'\|\|!canEdit\(\)\) return \[\];/);
  assert.match(R('js/views/newstandard.js'), /const L = typeof intakeDraftable === 'function' \? intakeDraftable\(\) : \[\];\n\s*if \(!L\.length\) return '';/);
});
test('words in both books', () => { assert.equal((R('js/i18n.js').match(/nsl_req_on:/g) || []).length, 2); });
/* ONE SELECTION, WHOLE OR CLAUSE BY CLAUSE (owner, 2 Dec 2026: "add a selection from whole vs clause by clause") */
test('one choice, Whole contract first, then one black button that follows it', () => {
  const NS = R('js/views/newstandard.js');
  assert.match(NS, /const st = \{ req: req0 \? req0\.id : null, how: 'whole',/);
  assert.match(NS, /function nsHowHtml\(st\) \{/);
  assert.match(NS, /data-nss-how="whole" aria-pressed="\$\{how === 'whole'\}">[\s\S]*?data-nss-how="clause" aria-pressed="\$\{how === 'clause'\}"/);
  assert.match(NS, /\$\{nsHowHtml\(st\)\}\n\s*<div class="nss-foot">/);
  assert.match(NS, /open\(op, st\.how !== 'clause'\); \}/);
  assert.match(NS, /i18tn\(st\.how === 'clause' \? 'nsl_open_clause_n' : 'nsl_open_n', n, \{ n \}\)/);
  assert.doesNotMatch(NS, /data-nss-mine/, 'one button, not two');
  assert.match(NS, /add: !!d, walk, facts: st\.facts \|\| null \}\);/ /* RE-POINTED 3 Dec 2026 (the facts pop-up's facts go with the Builder) */);
  const I = R('js/i18n.js');
  for (const k of ['nsl_how_t', 'nsl_how_whole', 'nsl_how_clause', 'nsl_how_whole_s', 'nsl_how_clause_s', 'nsl_open_clause_n_other']) assert.equal((I.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
});

/* ONE ROW A TOPIC: "Liability cap" was listed twice beside the contents (a position and a range of the same name) */
test('Our standards list each topic once, the figure reading kept', () => {
  const { loadViews } = require('./dom');
  /* the book as the seeded workspace keeps it: Liability cap a position AND a range */
  const playbook = { _default: { label: 'Ours', positions: [{ category: 'Governing law' }, { category: 'Liability cap' }],
    ranges: [{ key: 'liabilityMonths', label: 'Liability cap', op: '<=', value: 12 }, { key: 'paymentDays', label: 'Payment terms', op: '<=', value: 30 }] } };
  const win = loadViews(['js/clausemodel.js', 'js/playbook.js', 'js/views/templatebuilder.js'], { state: { settings: { playbook } }, API_MODE: () => false, canEdit: () => true });
  for (const paper of [
    [{ head: 'Liability', text: 'Liability', s: 0 }, { head: 'Payment', text: 'Payment', s: 1 }],
    [{ head: 'Liability', text: "Each party's total liability is capped at the fees paid in the 12 months before the claim.", s: 0 }],
  ]) {
    const names = win.tbCoverageOf(paper, '_default').rows.map(r => r.category.trim().toLowerCase());
    assert.equal(new Set(names).size, names.length, 'no topic twice: ' + names.join(', '));
  }
  assert.match(R('js/views/newstandard.js'), /i18t\(st\.how === 'clause' \? 'nsj_then' : 'nsj_then_whole', \{ k: _nsShelf\.kept\(\) \}\)/, 'the panel says what the chosen way does');
});
