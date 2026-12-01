/* f1386 — A SETTINGS DRAWER OPENS OVER A PAGE, NEVER UNDER IT (owner, 1 Dec 2026, a photo: the History page open, then the
   avatar's Your account — "why is this happening? … the pages consume each other").
   The drawer (z 71) lifted the whole pop-up layer above itself whenever it was open, so a pop-up opened from inside it
   is not hidden; but a PAGE standing in #modal-root (History, Duties, Key terms…) rose over the drawer with it and covered
   its left half. Only a pop-up is lifted now: #modal-root while it holds no page; a page parked under a pop-up
   (#modal-under) stays beneath the drawer. Red at the parent: the rule lifted both layers whatever they held. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
test('f1386 only a pop-up rises over the open drawer, never a page', () => {
  assert.match(HTML, /body:has\(> #st-drawer\.open\) #modal-root:not\(:has\(\[data-dlg-page\]\)\)\{ position:relative; z-index:82; \}/);
  assert.doesNotMatch(HTML, /body:has\(> #st-drawer\.open\) :is\(#modal-root,#modal-under\)/, 'the parked page is never lifted over the drawer');
});
