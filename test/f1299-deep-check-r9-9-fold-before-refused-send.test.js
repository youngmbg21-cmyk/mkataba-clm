/* DEEP CHECK ROUND 9 — R9-9 (found and FIXED 29 Nov 2026, "Deep Check: fix round 9"; the fold is held — undone on a refusal, said once it reached them). Run: node --test test/f1299-deep-check-r9-9-fold-before-refused-send.test.js
   THE PROMISE: our own paper goes out clean the FIRST time — our fixes are folded into the wording "before it was
   sent" (negoFoldOwnFirstSend's own History line); "a send that throws moves nothing" (D1).
   THE FAULT: the Send screen folds and saves BEFORE it asks the route, and nothing puts it back when the route refuses
   (the hold, the desk, the review gate, a value owed, a network failure): the fixes leave the table for good, the
   baseline has moved, and History says they were folded "before it was sent" about a send that never happened.
   Proved on the page's own order of steps. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CORE = fs.readFileSync(path.join(__dirname, '..', 'js', 'core.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

test('R9-9 a refused first send does not leave our fixes folded', () => {
  const fold = CORE.indexOf("typeof negoFoldOwnFirstSend==='function' && negoFoldOwnFirstSend(c, { hold:foldHold })){");
  assert.ok(fold > 0, 'the Send screen folds');
  const post = CORE.indexOf("await api('shares','POST',{ payload:payloadObj, channel:ch", fold);
  assert.ok(post > fold, 'the route is asked after the fold');
  const refused = CORE.slice(post, CORE.indexOf('reachTake(c, r);', post));
  assert.match(refused, /catch\(e\)\{[^}]*(negoFoldUndo|unfold)/,
    'a refused send ("catch(e){ toast(e.message,\'err\'); return false; }") puts nothing back: the fold and its "before it was sent" line stand');
});
