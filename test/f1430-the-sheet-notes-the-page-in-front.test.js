/* f1430 — A SHEET OPENED BEFORE THE PAGE SETTLED STILL KNOWS WHERE IT CAME FROM (10 Dec 2026, found by GitHub's browser
   checks on #1249: new-agreement-owns-the-panel-verify step 2). The page in front is noted on the trail only once it
   has stood DK_SETTLE_MS; New agreement opened sooner read the page BEFORE it, and Cancel / ‹ landed there instead of
   on the contract the reader asked from. deskNoteFlush notes the waiting page at once; openNewAgreement asks it first.
   The browser half: test/chromium/new-agreement-owns-the-panel-verify.js */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const CN = fs.readFileSync(path.join(__dirname, '..', 'js/views/counter.js'), 'utf8');
const WZ = fs.readFileSync(path.join(__dirname, '..', 'js/wizard.js'), 'utf8');
const fnOf = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0;
  for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++){ if (src[k] === '{') d++; else if (src[k] === '}'){ d--; if (!d) return src.slice(i, k + 1); } } return ''; };

function stage(){
  const noted = [], timers = [];
  const ctx = {
    window: {}, DK_SETTLE_MS: 300, DK_SEND: 'send:', _dkTrail: ['home'], _dkLand: null,
    deskShellOn: () => true, deskBarPaint: () => {}, deskSheetUp: () => false, deskKeyNow: () => 'c:MK-A2',
    dkTabs: () => [], dkSave: () => {}, deskTrailKeyNow: k => k, dkHomeHere: () => false,
    dkTrailNote: k => { noted.push(k); },
    setTimeout: f => { timers.push(f); return timers.length; }, clearTimeout: () => {}
  };
  vm.createContext(ctx);
  vm.runInContext('let _dkNoteT = 0; let _dkNoteNow = null;\n' + fnOf(CN, 'deskTabsSync') + '\n' + fnOf(CN, 'deskNoteFlush'), ctx);
  return { ctx, noted, timers };
}

test('f1430 (1) a page that has not settled is noted at once when the sheet asks', () => {
  const { ctx, noted, timers } = stage();
  ctx.deskTabsSync();
  assert.deepEqual(noted, [], 'nothing noted before the page settles');
  ctx.deskNoteFlush();
  assert.deepEqual(noted, ['c:MK-A2'], 'the contract in front is the page the sheet came from');
  ctx.deskNoteFlush();
  assert.deepEqual(noted, ['c:MK-A2'], 'a note flushed once is not taken again');
  assert.equal(timers.length, 1);
});

test('f1430 (2) nothing waiting, nothing noted', () => {
  const { ctx, noted } = stage();
  ctx.deskNoteFlush();
  assert.deepEqual(noted, []);
});

test('f1430 (3) New agreement notes the page in front before it turns Home beneath itself', () => {
  const body = fnOf(WZ, 'openNewAgreement');
  const f = body.indexOf('deskNoteFlush()'), h = body.indexOf('naHomeFirst()');
  assert.ok(f > 0 && f < h, 'flushed before naHomeFirst and before deskSheetFrom is read');
});
