'use strict';
/* f1360 — A CREATE IS NOT LEAVING (owner-reported 1 Dec 2026: an editor with two streams could not create a contract
   once any answer was typed — "Leave without creating? What you typed here is not saved anywhere yet"; with every box
   empty it went through).
   (1) New agreement's leave question is not asked once Create has claimed the sheet: a company template's create mints
       the contract, then opens it, and that move asked the sheet's guard.
   (2) Who pays whom is the three presses on the company template's form too (it was a dropdown there).
   (3) the Send screen's leave question forgets a note that was sent.
   AT THE PARENT every test here fails. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const region = (src, start, end) => { const i = src.indexOf(start); assert.ok(i >= 0, start + ' is there'); const j = src.indexOf(end, i + start.length); return strip(src.slice(i, j > i ? j : i + 4000)); };

test('f1360 (1) a Create on its way never asks "Leave without creating?"', () => {
  const src = region(read('js/wizard.js'), 'const naAskLeave=async formOnly=>{', 'return !!(await confirmDialog');
  const claimed = src.indexOf('if(_naClaimed) return true;'), typed = src.indexOf('naTyped(');
  assert.ok(claimed >= 0 && claimed < typed, 'the claimed sheet answers "go" before anything typed is weighed');
  /* and Create claims the sheet before the act runs, lowering it again only while the sheet still stands (refused) */
  const go = region(read('js/wizard.js'), 'const goCreate=fn=>async ev=>{', 'const createOurs=');
  assert.ok(go.indexOf('_naClaimed=true') >= 0 && go.indexOf('_naClaimed=true') < go.indexOf('await fn()'), 'claimed before the create runs');
  assert.match(go, /if\(document\.getElementById\('na-root'\)\)\{ _naClaimed=false;/, 'a refused create gives the question back');
});

test('f1360 (2) the company template\'s form asks Who pays whom as three presses, read from the same box', () => {
  const W = buildWorld({ templateFields: true }).win;
  assert.equal(typeof W.openContractEssentials, 'function', 'the company template\'s form is loaded');
  const host = W.document.createElement('div'); W.document.body.appendChild(host);
  W.openContractEssentials({ host, title: 'Raw Material Supply', values: {}, onCreate: () => null });
  assert.ok(host.querySelector('[data-pw-for="ce-side"] [data-pw-v="customer"]'), 'the three presses');
  assert.equal(host.querySelector('select#ce-side'), null, 'no dropdown');
  assert.ok(host.querySelector('input#ce-side[data-pw-input]'), 'Create still reads #ce-side');
});

test('f1360 (3) a sent note is not asked about again', () => {
  const src = region(read('js/core.js'), 'const went=_shSent;', 'if(lbl) lbl.textContent=\'Sent');
  assert.match(src, /_shNoteTyped=false;/, 'the note that went is forgotten by the leave question');
});

/* (4) owner-reported 1 Dec 2026: "Write it for me" in the email did nothing at first, then worked — with Jambo's panel
   folded away, his draft was written into a closed panel. The press opens the panel first. */
test('f1360 (4) a press that asks Jambo opens his panel when it was folded', () => {
  const src = region(read('js/views/intelligence.js'), 'function igAskBrain(q, o){', 'function intelAskReady');
  const open = src.indexOf('!intel.dockOpen){ intel.dockOpen=true;'), ask = src.indexOf('intelAsk(q');
  assert.ok(open >= 0 && open < ask, 'the panel opens before the question is asked');
  assert.match(read('js/core.js'), /data-sh-nl-write[\s\S]{0,900}igAskBrain\(i18t\('sh_nl_write_q'/, 'Write it for me asks through it');
});
