/* f1406 — REQUEST TO CONTRACT, STEP 2 ROUND C (brief of 2 Dec 2026, Process B). AT THE PARENT every check below fails.
     the whole first draft in one go: sections written side by side (TB_WHOLE_AT_ONCE), and for a paper built for a
       request Jambo starts it by himself (the request's words were the press that asked); nothing goes into the paper
       until Apply
     one-off first, template later: a contract drafted from paper not yet published, by someone who may write new paper;
       the template stays off Our paper; once signed the contract offers Save as a template (the Builder, whose Publish
       is the one door)
   WHO MUST NOT: someone without the new-paper right drafts from unpublished paper (server 403, Builder grey with why); a
   published template's flow is unchanged; Save as a template never shows before signing or to someone without the right. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const { startHati, seedWorkspace } = require('./helpers');
const TB = R('js/views/templatebuilder.js');

describe('f1406 the whole first draft in one go', () => {
  test('sections are written side by side, each card landing as it comes', () => {
    assert.match(TB, /const TB_WHOLE_AT_ONCE = 4;/);
    assert.match(TB, /await Promise\.all\(Array\.from\(\{ length: Math\.min\(TB_WHOLE_AT_ONCE, queue\.length\) \}, async \(\) => \{ while \(queue\.length\) await one\(queue\.shift\(\)\); \}\)\);/);
  });
  /* RE-POINTED 2 Dec 2026 (owner: "create from nothing … build the whole contract"; f1416): every From nothing build is
     drafted whole by itself, a request's or not */
  test('a paper built from nothing is drafted whole by itself', () => {
    assert.match(TB, /_tb\.start\.kind === 'scratch' && _tb\.start\.walk !== false && _tb\.said && tbSections\(\)\.length && tbSections\(\)\.every\(tbSectionOwes\)\) \{\n\s*_tb\.scope = 'all'; tbWholeStart\(_tb\.said, \{ first: true \}\);/ /* RE-POINTED 5 Dec 2026 (Deep Check R1): the first draft is never narrowed */);
  });
});

describe('f1406 one-off first, template later — the server', () => {
  let h, W, tid;
  before(async () => {
    h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
    const t = await W.admin.json('/api/templates', { method: 'POST', body: { name: 'Pallet pooling', category: 'procurement', blocks: [{ blockType: 'paragraph', content: 'The Pool Operator lends pallets to the Customer.' }] } }).catch(e => ({ error: String(e) }));
    tid = (t && (t.id || (t.template && t.template.id))) || null;
  });
  after(async () => { await h.stop(); });
  test('unpublished paper: refused without oneOff, drafted as a one-off with it, the record says so', async () => {
    if (!tid) return assert.fail('no template made');
    const plain = await W.admin.raw('/api/templates/' + tid + '/contracts', { method: 'POST', body: { counterparty: 'Nordic Pallet Pool AB' } });
    assert.equal(plain.status, 409);
    const one = await W.admin.raw('/api/templates/' + tid + '/contracts', { method: 'POST', body: { counterparty: 'Nordic Pallet Pool AB', oneOff: true } });
    assert.equal(one.status, 200, one.text.slice(0, 200));
    assert.deepEqual(one.json.contract.oneOff, { templateId: tid });
    assert.match(one.json.contract.audit[0].detail, /one-off/);
    const t = await W.admin.json('/api/templates/' + tid);
    assert.equal((t.template || t).status, 'draft', 'the template stays off Our paper');
  });
  test('who must not: someone without the new-paper right', async () => {
    if (!tid) return assert.fail('no template made');
    const r = await W.novalues.raw('/api/templates/' + tid + '/contracts', { method: 'POST', body: { oneOff: true } });
    assert.ok(r.status === 403 || r.status === 404, String(r.status));
  });
});

describe('f1406 the doors', () => {
  test('the Builder\'s More menu drafts a one-off, grey with why for who may not', () => {
    assert.match(TB, /data-tb-more="oneoff"\$\{one \? '' : ` disabled title="\$\{esc\(i18t\('tb_oneoff_who'\)\)\}"`\}/);
    assert.match(TB, /else if \(k === 'oneoff'\) tbOneOffGo\(\);/);
    assert.match(TB, /return window\.tplLibCreate\(tid, Object\.assign\(\{\}, pre, \{ oneOff: true \}\)\);/);
    assert.match(R('js/views/templatelib.js'), /\.\.\.\(essentials\.oneOff \? \{ oneOff: true \} : \{\}\),/);
  });
  test('Save as a template only on a signed one-off, only for who may write new paper', () => {
    const CT = R('js/views/contract.js');
    assert.match(CT, /\(c\.oneOff&&c\.oneOff\.templateId&&\(c\.status==='Signed'\|\|\(typeof negoExecuted==='function'&&negoExecuted\(c\)\)\)&&typeof mayMakeNewPaper==='function'&&mayMakeNewPaper\(\)\)/);
    assert.match(CT, /openTemplateBuilder\(b\.getAttribute\('data-oneoff-tpl'\)\)/);
  });
});
