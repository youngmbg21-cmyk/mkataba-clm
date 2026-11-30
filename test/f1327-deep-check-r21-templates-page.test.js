'use strict';
/* f1327 — DEEP CHECK ROUND 21: NEW AGREEMENT AND TEMPLATES, ON THE PAGE (found 30 Nov 2026, auto pilot). Each test
   here failed on the code the round started from (origin/main); the round's fixes turn them green.
   R21-2 a contract made from a company standard keeps its form open after the first signature: a box typed into
         saves the new answer, "Fill the document" is then refused by the server (the wording is frozen), and the
         answer left behind puts "Fill the document first" on the list before signing — the remaining signer is
         stopped by a step nobody can take. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { loadViews } = require('./dom');

const FILES = ['js/fieldlib.js', 'js/templateform.js', 'js/views/templatelib.js'];
function stage() {
  const saved = [];
  const w = loadViews(FILES, { persist: c => saved.push(JSON.parse(JSON.stringify(c))), canEdit: () => true, todayStr: () => '30 Nov 2026' });
  return { w, saved };
}
function made(extra) {
  const form = { templateId: 'tpl_1', templateVersionId: 'tv_1', templateName: 'Supply standard', versionNumber: 1,
    blocks: [{ orderIndex: 0, blockType: 'fixed_text', content: 'The Buyer is {{buyer_name}}.' }],
    fields: [{ fieldKey: 'buyer_name', label: 'Buyer name', fieldType: 'short_text', control: 'free', options: [], required: false }],
    values: { buyer_name: 'Kabras Sugar Ltd' } };
  return { id: 'MK-201', name: 'Supply', status: 'Under Review', format: 'rich', templateForm: form, audit: [], ...extra };
}

describe('f1327 round 21 on the page', () => {
  test('R21-2 after the first signature the form is closed: nothing typed is kept, nothing is owed', () => {
    const { w, saved } = stage();
    const c = made({ signerPlan: [{ id: 's1', side: 'counterparty', name: 'Wanjiru', signed: true }] });
    c.templateForm.filledSig = w.tplFormSig(c.templateForm);
    c.redlineText = w.templateFormDocHtml(c.templateForm);
    assert.equal(w.tplFormLocked(c), true, 'one party has signed: the form is locked with the wording');
    w.tplFormCommit(c, 0, 'Someone Else Ltd');
    assert.equal(c.templateForm.values.buyer_name, 'Kabras Sugar Ltd', 'the answer the signer saw stays');
    assert.equal(saved.length, 0, 'nothing is saved');
    assert.equal(w.tplFormPending(c), false, 'and no "Fill the document first" stands before the remaining signer');
    const sig = made({ signatures: [{ name: 'Wanjiru', party: 'counterparty' }] });
    assert.equal(w.tplFormLocked(sig), true, 'a signature row locks it too');
    assert.equal(w.tplFormLocked(made({})), false, 'an unsigned draft\'s form stays open');
  });
});
