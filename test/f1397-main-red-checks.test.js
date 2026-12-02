/* f1397 — the red on main, 2 Dec 2026 (owner: "fix these")
     1 · a refresh standing on a contract's Duties page, History or Where the deal stands puts that page back once the
         contract's paper stands — never on a fixed 300ms guess that gave up on a slow runner (every-door G, red one run
         in two), never while another contract is in front, never after the reader's own hand
   AT THE PARENT 1 fails (the middle page was put back by one setTimeout of 300ms). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('1 the middle page comes back once its paper stands, bounded, and only for its own contract', () => {
  const HB = strip(R('js/views/homeboard.js'));
  const i = HB.indexOf('function hbPlacePut(');
  const put = HB.slice(i, HB.indexOf('\n}\n', i));
  const w = put.slice(put.indexOf('const whenPaper'), put.indexOf('const midBack'));
  assert.ok(w.length > 50, 'one waiter for the middle page');
  assert.match(w, /if \(gaveUp\) return;/, 'the reader\'s hand wins');
  assert.match(w, /if \(pc && String\(pc\.id\) !== String\(want\.id\)\) return;/, 'another contract in front: never pulled back');
  assert.match(w, /pdOnPaper\(\)\) && !\(window\.intel && intel\.opening\)\)\{ fn\(pc\); return; \}/, 'only once this paper stands, read');
  assert.match(w, /if \(\+\+k < 60\) setTimeout\(tick, 100\);/, 'asked again, bounded');
  const mb = put.slice(put.indexOf('const midBack'), put.indexOf('if (want.face &&'));
  assert.match(mb, /whenPaper\(\(\) => \{ try \{ hbStripBring\(want\.id, want\.mid\);/, 'History and Where the deal stands wait for it');
  assert.match(mb, /whenPaper\(pc => \{ try \{ window\.dutiesOpen\(/, 'the Duties page waits for it');
  assert.doesNotMatch(mb, /\}, 300\)/, 'no fixed 300ms guess is left');
});
