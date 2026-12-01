/* f1387 — TABS NEVER SQUEEZE (owner, 1 Dec 2026: "I see many websites where even if you are in a smaller screen, the buttons
   are never squeezed. Why … doesn't HaTi have that?" … "Yes, build it and merge to main").
   The Dossier's tab row (and the editor's copy) keeps every tab at a comfortable width; where they do not fit, tabs fold
   into one "More ▾" — the least used first (Editor, Plan), never the open one nor the first — and its menu presses the
   folded tab's own button. Fitted with the links line (jamboWaysQueue), each tab back in its own place on a wider panel.
   Red at the parent: no fit, five tabs pressed to 62px. The browser half: GitHub's checks and the photos. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = fs.readFileSync(path.join(__dirname, '..', 'js/components.js'), 'utf8');
const I = fs.readFileSync(path.join(__dirname, '..', 'js/i18n.js'), 'utf8');
const H = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const fn = name => { const i = C.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0;
  for (let k = C.indexOf('{', C.indexOf(')', i)); k < C.length; k++){ if (C[k] === '{') d++; else if (C[k] === '}'){ d--; if (!d) return C.slice(i, k + 1); } } return ''; };
test('f1387 (1) the rows fitted, the comfortable room, the order kept', () => {
  assert.match(C, /const TABS_FIT_ROWS = '#ig-dock > \.igd-head\[data-pd-head="paper"\], #clause-editor\.is-tabbed \.ce-dtabs';/);
  const one = fn('tabsFitOne');
  assert.match(one, /tabsContentW\(t\) \+ 2 \* pad/, 'each tab its words plus the room either side');
  assert.match(one, /row\.scrollWidth > row\.clientWidth \+ 1/, 'nothing pushed out of the row');
  assert.match(one, /data-tabs-i/, 'a tab goes back to its own place');
  assert.match(one, /TABS_FOLD_FIRST\.map/, 'the least used fold first');
  assert.match(one, /!t\.classList\.contains\('on'\)/, 'never the open tab');
  assert.match(one, /L\.slice\(1\)/, 'never the first');
});
test('f1387 (2) fitted with the links line, and its own moves end the loop', () => {
  assert.match(C, /try \{ tabsFitAll\(\); \} catch/);
  assert.match(fn('tabsFitOne'), /if \(row\._tabsSig === sig\) return;/);
});
test('f1387 (3) More opens a menu that presses the folded tab itself; again or Esc closes it', () => {
  assert.match(C, /if \(src\) src\.click\(\);/);
  assert.match(C, /const open = more\.getAttribute\('aria-expanded'\) === 'true'; tabsMenuShut\(\); if \(!open\) tabsMenuOpen\(more\);/);
  assert.match(C, /e\.key === 'Escape' && document\.getElementById\('tabs-more-menu'\)/);
  assert.equal((I.match(/\n    tabs_more:/g) || []).length, 2, 'the word in both books');
  assert.match(H, /#tabs-more-menu\{position:fixed;/);
});
