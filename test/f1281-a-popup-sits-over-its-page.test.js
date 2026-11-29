/* f1281 — A POP-UP OPENED FROM A PAGE SITS ON TOP OF IT (owner, 28 Nov 2026: "Ask Legal moves me to another page …
   fix the structural problem"). #modal-root was ONE slot, so a pop-up opened from a page drawn in it threw the page
   away. openModal now parks the page in #modal-under (modalParkPage) and closeModal brings it back (modalUnparkPage);
   a move puts every layer away (closeModalFirst, closeModalAllGuarded); the bar's ‹ closes the pop-up first; Ask Legal
   opens over the sheet; Key terms' own re-open stands down. The browser half: test/chromium/popup-over-a-page-verify.js */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = rel => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); /* the body's brace, after the parameters (opts={}) */ assert.ok(i >= 0, name); let d = 0;
  for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++){ if (src[k] === '{') d++; else if (src[k] === '}'){ d--; if (!d) return src.slice(i, k + 1); } } return ''; };
const CORE = read('js/core.js');

test('f1281 (1) openModal parks a page under a pop-up; a page or a forced replace still takes its place', () => {
  const om = fn(CORE, 'openModal');
  assert.match(om, /const stacked=!!\(root && !opts\.page && !opts\.replace && modalParkPage\(root\)\);/);
  assert.ok(om.indexOf('modalParkPage(root)') < om.indexOf('root.innerHTML='), 'parked before the slot is written');
  const park = fn(CORE, 'modalParkPage');
  assert.match(park, /panel\.hasAttribute\('data-dlg-page'\)/, 'only a page is parked, never a pop-up');
  assert.match(park, /setAttribute\('inert',''\)/);
  assert.match(park, /modalUnderRoot\(\)\.appendChild\(node\)/);
  assert.doesNotMatch(park, /modalOnCloseRun\(\)/, 'the page did not close: its put-away is not run');
});

test('f1281 (2) closeModal brings the parked page back with its guard, Escape and focus trap', () => {
  const cm = fn(CORE, 'closeModal');
  assert.match(cm, /const back=modalUnparkPage\(\);/);
  assert.ok(cm.indexOf('modalUnparkPage()') < cm.indexOf('fieldFocus(op'), 'the page is back before its opener is focused');
  const up = fn(CORE, 'modalUnparkPage');
  for (const re of [/_modalGuard=L\.guard/, /_modalOnClose=L\.onClose/, /rootEscSet\(L\.esc\)/, /trapFocus\(L\.panel/, /removeAttribute\('inert'\)/]) assert.match(up, re);
});

test('f1281 (3) a move puts every layer away, each through its own guard', () => {
  const cf = fn(CORE, 'closeModalFirst');
  assert.match(cf, /return closeModal\(\) \? closeModalFirst\(\) : true;/);
  assert.match(fn(CORE, 'closeModalAllGuarded'), /closeModalGuarded\(\)/);
  const app = read('js/app.js');
  assert.match(app, /window\.closeModalAllGuarded==='function' \? window\.closeModalAllGuarded\(\)/);
  assert.match(fn(app, 'pageScreenStays'), /#modal-under/);
  assert.match(fn(read('js/views/homeboard.js'), 'hbPageScreenUp'), /#modal-under/);
  assert.match(read('js/views/counter.js'), /function dkPageUp\(\)\{[^\n]*#modal-under/);
});

test('f1281 (4) the bar\'s ‹, Ask Legal and Key terms use the layers', () => {
  const back = fn(read('js/views/counter.js'), 'deskGoBack');
  assert.ok(back.indexOf('window.modalLayered()') > 0 && back.indexOf('window.modalLayered()') < back.indexOf('deskSheetUp()'), '‹ closes the pop-up before the sheet\'s own way out');
  const wz = read('js/wizard.js'); const i = wz.indexOf("getElementById('na-legal')");
  const legal = wz.slice(i, wz.indexOf('});', i));
  assert.doesNotMatch(legal, /closeModal\(\)|naAskLeave|dropHeld/, 'Ask Legal does not leave the sheet');
  assert.match(legal, /openIntakeForm\(/);
  assert.match(fn(read('js/paperdesk.js'), 'pdKtAway'), /window\.modalLayered\(\)\) return r;/);
});
