/* f1282 — ONE BACK HISTORY (owner, 28 Nov 2026: "when I press back … it does not take me there … fix the structural
   problem"). ‹ walks only the pages really visited: while the New agreement sheet stands, the page it turns beneath
   itself is not noted (deskTabsSync); every noted page is a step of the browser's own history (dkHistPush), whose Back
   walks HaTi's trail (dkHistPop → deskGoBack) instead of leaving HaTi; the bar's ‹ keeps the browser's place in step
   (dkHistSync). The browser half: test/chromium/one-back-history-verify.js */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CN = fs.readFileSync(path.join(__dirname, '..', 'js/views/counter.js'), 'utf8');
const fn = name => { const i = CN.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0;
  for (let k = CN.indexOf('{', CN.indexOf(')', i)); k < CN.length; k++){ if (CN[k] === '{') d++; else if (CN[k] === '}'){ d--; if (!d) return CN.slice(i, k + 1); } } return ''; };

test('f1282 (1) the page beneath the New agreement sheet is not a visit', () => {
  const sync = fn('deskTabsSync');
  const i = sync.indexOf('if (deskSheetUp()){ deskBarPaint(); return; }');
  assert.ok(i > 0 && i < sync.indexOf('dkTrailNote(nk)'), 'asked before anything is noted');
});

test('f1282 (2) every noted page is a step of the browser\'s history; its Back walks the trail', () => {
  assert.match(fn('dkTrailNote'), /dkHistPush\(k\);/);
  assert.match(fn('dkHistPush'), /history\.pushState\(\{ hati: k, n: _dkTrail\.length \}, ''\)/);
  const pop = fn('dkHistPop');
  assert.match(pop, /if \(n >= _dkTrail\.length\) return;/, 'a forward step or the same page is left alone');
  assert.match(pop, /went = !!deskGoBack\(\)/);
  assert.match(pop, /if \(!went\) return;/, 'at the first page nothing is held: the next Back leaves HaTi');
  assert.match(CN, /window\.addEventListener\('popstate', dkHistPop\)/);
});

test('f1282 (3) the bar\'s ‹ keeps the browser\'s place in step', () => {
  const back = fn('deskGoBack');
  assert.equal((back.match(/dkHistSync\(\); deskBarPaint\(\); return true;/g) || []).length, 3, 'every trail move syncs (the page over a contract, B-6, is the third)');
  assert.match(fn('dkHistSync'), /history\.go\(d\)/);
  assert.match(fn('dkHistPop'), /if \(_dkHistQuiet\)\{ _dkHistQuiet = false; return; \}/);
});
