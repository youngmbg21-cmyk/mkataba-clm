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
  assert.match(reg, /if \(_tb\.start && _tb\.start\.kind === 'scratch' && _tb\.start\.walk !== false && _tb\.said && tbSections\(\)\.length && tbSections\(\)\.every\(tbSectionOwes\)\) \{\n\s*_tb\.scope = 'all'; tbWholeStart\(_tb\.said\);/);
  assert.doesNotMatch(reg.replace(/\/\*[\s\S]*?\*\//g, ''), /intakeBuildingFor/, 'not only for a request');
});
test('the button says what it does, both books', () => {
  const I = R('js/i18n.js');
  assert.match(I, /nsl_open_n_other: 'Write the whole contract: \{n\} sections',/);
  assert.match(I, /nsl_open_n_other: 'Skriv hela avtalet: \{n\} avsnitt',/);
});
test('the Handbook says it', () => { assert.match(R('js/handbook.js'), /Jambo writes the whole contract at once/); });

/* FROM NOTHING STARTS FROM A REQUEST, LIKE THE OTHER STARTS (owner, 2 Dec 2026) */
test('the request picker on From nothing fills the box and links the build', () => {
  const NS = R('js/views/newstandard.js');
  assert.match(NS, /function nsReqLineHtml\(st\) \{/);
  assert.match(NS, /return `\$\{nsReqLineHtml\(st\)\}<label class="nss-fld">/);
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
test('"I\'ll write them myself" is still a choice: nothing drafted for it', () => {
  const NS = R('js/views/newstandard.js');
  assert.match(NS, /const m = t\.closest\('\[data-nss-mine\]'\); if \(m\) \{ open\(m, false\); return; \}/);
  assert.match(NS, /add: !!d, walk \}\);/);
});
