/* f1405 — REQUEST TO CONTRACT, STEP 2 ROUND B (brief of 2 Dec 2026). AT THE PARENT every check below fails.
     Process A  "Take & draft" is one press on a request nobody holds: taken through the one writer, then the one draft
                door (the matched paper, the request's words in the form)
     bug 6      a request sent to be built stays attached through the Builder; "Draft a contract from it" after
                publishing drafts FROM THE REQUEST on that new template, never an empty form
     bug 15     the person who asked never sees Hand back on their own request (no Requester role: owner, 2 Dec 2026)
   WHO MUST NOT: the asker never takes their own request (intakeMayTake); a Viewer never takes or drafts (canEdit);
   a request already drafted is never drafted again (its contract opens); another template never inherits the request. */
'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const IK = R('js/views/intake.js');

describe('f1405 Take & draft', () => {
  test('one black press where Take it and Start the draft stood', () => {
    assert.match(IK, /if \(!held\) acts = take \? btn\(1, i18t\('ikn_take_draft'\), `data-ikn-takedraft="\$\{E\(r\.id\)\}"`/);
    assert.match(IK, /closest\('\[data-ikn-takedraft\]'\)\)\)\{ e\.preventDefault\(\); e\.stopPropagation\(\); intakeTakeDraft\(/);
  });
  test('taken only by who may take, through the one writer, then the one draft door', () => {
    const f = IK.slice(IK.indexOf('async function intakeTakeDraft('), IK.indexOf('const IK_BUILD_KEY'));
    assert.match(f, /intakeMayTake\(r, typeof canEdit==='function'&&canEdit\(\)\)/);
    assert.match(f, /await intakePatch\(id,\{ status:r\.status, assignee:me\.id \}\)/);
    assert.match(f, /return intakeDraft\(id\);/);
  });
  test('both books carry the words', () => {
    assert.equal((R('js/i18n.js').match(/ikn_take_draft:/g) || []).length, 2);
  });
});

describe('f1405 bug 6 the request stays attached through the Builder', () => {
  const load = () => {
    const store = {}; const W = { localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, Date };
    vm.createContext(W);
    const a = IK.indexOf("const IK_BUILD_KEY="), b = IK.indexOf('async function intakeDraft(');
    vm.runInContext('var _intake = { list: [] };\n' + IK.slice(a, b) + '\nthis.F = { intakeBuildStart, intakeBuildBind, intakeBuildingFor, intakeBuildDone, ikBuildRead };', W);
    return W;
  };
  test('remembered when sent to be built, bound to the template made, read back only for that template', () => {
    const W = load();
    vm.runInContext("_intake.list = [{ id: 'REQ-7' }];", W);
    W.F.intakeBuildStart('REQ-7'); W.F.intakeBuildBind('TPL-1');
    assert.equal(W.F.intakeBuildingFor('TPL-1'), 'REQ-7');
    assert.equal(W.F.intakeBuildingFor('TPL-2'), null, 'another template never inherits it');
    W.F.intakeBuildBind('TPL-2'); assert.equal(W.F.intakeBuildingFor('TPL-1'), 'REQ-7', 'bound once');
    vm.runInContext("_intake.list[0].contractId = 'MK-1';", W);
    assert.equal(W.F.intakeBuildingFor('TPL-1'), null, 'a drafted request is never drafted again');
    W.F.intakeBuildDone(); assert.equal(W.F.ikBuildRead(), null);
  });
  test('the no-fit way starts it, the Builder binds it, Draft a contract from it drafts from the request', () => {
    assert.match(IK, /closeModal\(\);\n\s*intakeNoFitOpen\(r, asked, w, got\);/);
    assert.match(IK, /if\(w\.ours\) return intakeOpenHeld\(r, \(\)=>openNewAgreement\(base\)\);\n\s*intakeBuildStart\(r\.id\);/);
    assert.match(R('js/views/newstandard.js'), /if \(typeof window\.intakeBuildBind === 'function'\) window\.intakeBuildBind\(tid\);/);
    assert.match(R('js/views/templatebuilder.js'), /const rid = \(typeof window\.intakeBuildingFor === 'function'\) \? window\.intakeBuildingFor\(tid\) : null;\n\s*if \(rid && typeof window\.intakeDraft === 'function'\)\{ closeModal\(\); return window\.intakeDraft\(rid, \{ kind: 'lib', id: tid,/);
    assert.match(IK, /const fit=\(over&&over\.id\)\?Object\.assign\(\{ strong:true \}, over\):ikFitOf\(r\);/);
    assert.match(IK, /c\.intakeRequestId=rid;\n\s*\{ const b=ikBuildRead\(\); if\(b && b\.rid===rid\) intakeBuildDone\(\); \}/);
  });
});

describe('f1405 bug 15 no Hand back on one\'s own request', () => {
  test('the quiet link is drawn only for a colleague\'s request', () => {
    assert.match(IK, /if \(r\.status === 'open' && !byMe\) acts \+= `<button type="button" class="ikn-lg-back"/);
  });
});
