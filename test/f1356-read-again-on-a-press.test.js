/* f1356 — READ AGAIN ON A PRESS (owner, 1 Dec 2026: "how do i read this contract again?" … "Yes, add Read again").
   Once Jambo has read the paper, the Dossier's read line carries Read again beside Watch the read (pd2ReadAgainHtml, on
   both card feet); a press is the one read afresh: readOnce {again} asks triageAndPaint with `again` (a person asking,
   the one thing that lifts its once-per-wording guard) and runs the clause read whatever is kept. Never for who may not
   act, never on a signed paper, grey while a read runs. Red at the parent: no such link, and readOnce had no again. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = rel => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0;
  for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++){ if (src[k] === '{') d++; else if (src[k] === '}'){ d--; if (!d) return src.slice(i, k + 1); } } return ''; };
const PD = read('js/paperdesk.js'), BD = read('js/views/breakdown.js');

test('f1356 (1) the link: only once read, only for who may act, never on a signed paper, grey while reading', () => {
  const mk = (o = {}) => new Function('pd2Sealed', 'window', '_pdE', '_pdT', fn(PD, 'pd2ReadAgainHtml') + '; return pd2ReadAgainHtml;')(
    () => !!o.sealed, { readOnce(){}, readOnceBusy: () => !!o.busy, mayActOn: () => o.may !== false }, s => String(s), k => k);
  const c = { id: 'MK-1' };
  assert.match(mk()(c, { read: true }), /data-pd2-read-again="MK-1"[^>]*>dos_read_again</);
  assert.equal(mk()(c, { read: false }), '', 'not read yet: the line offers Read it instead');
  assert.equal(mk({ may: false })(c, { read: true }), '', 'a Viewer reads only');
  assert.equal(mk({ sealed: true })(c, { read: true }), '', 'a signed paper is not read again');
  assert.match(mk({ busy: true })(c, { read: true }), / disabled aria-disabled="true" title="bd_reading">/, 'grey while a read runs, with its reason (RE-POINTED 1 Dec 2026, f1375 G4-5)');
});

test('f1356 (2) both card feet carry it beside Watch the read', () => {
  assert.ok((PD.match(/pd2ReadAgainHtml\(c, R\)/g) || []).length >= 2);
  assert.match(PD, /data-pd2-wk-open>\$\{E\(_pdT\('pd2_wk_watch'\)\)\}<\/button>`,\n\s*pd2ReadAgainHtml\(c, R\),/);
});

test('f1356 (3) a press reads it all afresh: the arrival reading with again, the clause read whatever is kept', () => {
  const ro = fn(BD, 'readOnce');
  assert.match(ro, /const again = !!\(o && o\.again\);/);
  assert.match(ro, /again \? \{ asked: true, again: true, fresh: true \}/, 'RE-POINTED 1 Dec 2026 (f1375 G4-1): the brief is read afresh too');
  assert.match(ro, /if \(!kept \|\| planMoved \|\| again\) parts\.push\(stkRun/);
  assert.match(fn(PD, 'pd2PlanRead'), /window\.readOnce\(c, again \? \{ again: true \} : undefined\)/);
});

test('f1356 (4) the Handbook says it, both books', () => {
  const H = read('js/handbook.js');
  /* RE-POINTED 2 Dec 2026 (f1404, owner: Jambo reads by himself; Read again reads, "with a plan" opens the Plan tab) */
  assert.match(H, /press \{ui:dos_read_again\} on the Dossier[\s\S]{0,120}press \{ui:dos_read_again_plan\} and the \{ui:pd_tab_plan\} tab opens/);
  assert.match(H, /tryck \{ui:dos_read_again\} på dossierns lästrad/);
});

test('f1356 (5) Read again with a plan: the Plan tab with three presses, nothing read until one is pressed', () => {
  /* RE-POINTED 2 Dec 2026 (f1404, owner: "Read again, plus a quieter Read again with a plan"): Read again reads at
     once; the plan is the quieter link beside it, which opens the Plan tab and reads nothing */
  assert.match(PD, /window\.readOnce\(cc, \{ again: true \}\); \}\);/, 'Read again reads');
  assert.match(PD, /closest\('\[data-pd2-read-plan\]'\)[\s\S]{0,120}pd2AgainOpen\(b\.getAttribute\('data-pd2-read-plan'\)\)/, 'with a plan opens the plan');
  const ah = fn(PD, 'pd2PlanAgainHtml');
  for (const w of ['pd2_ra_use', 'pd2_plan_change', 'pd2_plan_noplan', 'pd2_ro_change']) assert.ok(ah.includes(w), w);
  assert.match(ah, /data-pd2-again="noplan"/);
  assert.match(fn(PD, 'pd2AgainOpen'), /if \(!c \|\| !pd2PlanMay\(c\)\) return false;/, 'who must not: a Viewer and a signed paper never open it (pd2PlanMay)');
  assert.match(fn(PD, 'pd2AgainOn'), /pd2PlanMay\(c\) && pd2ReadDone\(c\)/);
  assert.match(fn(PD, 'pd2PlanTabOn'), /if \(pd2AgainOn\(c\)\) return true;/, 'the Plan tab stands for a read again on any contract');
  assert.match(fn(PD, 'pd2PlanTabHtml'), /if \(pd2AgainOn\(c\)\) return pd2PlanAgainHtml\(c\);/);
  const pr = fn(PD, 'pd2PlanRead');
  assert.match(pr, /o\.noPlan && typeof window\.readPlanClear === 'function'\) window\.readPlanClear\(c\)/, 'without a plan: the plan is taken away by its own module');
  assert.match(read('js/views/breakdown.js'), /function readPlanClear\(c\)\{/);
  const I = read('js/i18n.js');
  for (const k of ['pd2_ra_h', 'pd2_ra_s', 'pd2_ra_lbl', 'pd2_ra_use']) assert.equal((I.match(new RegExp('\\n    ' + k + ':', 'g')) || []).length, 2, k);
});
