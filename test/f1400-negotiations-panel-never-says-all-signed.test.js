/* f1400 — THE NEGOTIATIONS PANEL NEVER SAYS "ALL" OF A PART (found on the way, 2 Dec 2026, while photographing the
   pages for the One Source of Truth assessment)
   ============================================================================
   With nothing in play, the Negotiations side panel said "All 3 contracts are signed." on a book of seven — two
   drafting, two in review. The count is jov5Signed(), the signed contracts only, so "All" claimed something the number
   does not know. The sentence now says the count alone, in both books.
   AT THE PARENT (06cf1ec) both checks fail: the English and Swedish sentences begin "All {n}" / "Alla {n}".
   Run: node --test test/f1400-negotiations-panel-never-says-all-signed.test.js */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n.js'), 'utf8');
const lines = src.split('\n').filter(l => /^\s*jov5_ng_none_s_other:/.test(l));

test('both books carry the sentence', () => { assert.equal(lines.length, 2); });
test('neither says "All" of a count that is only the signed ones', () => {
  for (const l of lines) {
    assert.doesNotMatch(l, /["']\s*(All|Alla)\s*\{n\}/, l.trim().slice(0, 80));
    assert.match(l, /["']\{n\} /, 'the sentence starts with the count');
  }
});
