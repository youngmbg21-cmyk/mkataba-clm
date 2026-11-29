'use strict';
/* f1291 — A WALK STEP READS AS WORDS (owner, 29 Nov 2026, from a photo of a lesson: "look at some of the answers").
   (1) Jambo's chart tone marks ({!…}, {+…}, {-…}) are drawn as bold words, never as braces on the screen;
   (2) a date written 2026-11-30 is said as the reader's own date, never as an ISO string;
   (3) both are applied where the plan is filled, so the drawing, the number check and the copy read one sentence;
   (4) in a lesson table only the agreement's name may wrap anywhere: a stage ("Executed") never breaks mid-word.
   AT THE PARENT (5003be255): the braces and the ISO date reached the screen, and "Executed" broke as "Execute|d". */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const LESSON = fs.readFileSync(path.join(__dirname, '..', 'js/lesson.js'), 'utf8');

function world(){
  const win = { i18t: k => k, i18tn: (k, n) => k + ':' + n, langLocale: () => 'en-GB', canViewValues: () => true, mayActOn: () => true,
    currentUser: () => ({ id: 'u', role: 'editor', prefs: {} }), hbBook: () => [], getContract: () => null };
  win.window = win; vm.createContext(win); vm.runInContext(LESSON, win, { filename: 'js/lesson.js' });
  return win;
}

test('f1291 (1) tone marks become bold words', () => {
  const w = world();
  assert.equal(w.lessonSayClean('{!MK-248 expires tomorrow}. Check it.'), '**MK-248 expires tomorrow**. Check it.');
  assert.equal(w.lessonSayClean('{+all clear} and {-two weak}'), '**all clear** and **two weak**');
  const html = w.lessonWords(w.lessonSayClean('{!MK-248 expires}')).map(x => x.map(s => s.b ? '<b>' + s.t + '</b>' : s.t).join('')).join(' ');
  assert.doesNotMatch(html, /[{}]/, 'no brace reaches the screen');
  assert.match(html, /<b>MK-248<\/b>/);
});

test('f1291 (2) an ISO date is said as a date', () => {
  const w = world();
  const t = w.lessonSayClean('expires tomorrow, 2026-11-30.');
  assert.doesNotMatch(t, /2026-11-30/);
  assert.match(t, /30 Nov 2026/);
  assert.equal(w.lessonSayClean('ref 2026-13-45 stays'), 'ref 2026-13-45 stays', 'not a real date: left as written');
});

test('f1291 (3) applied once, where the plan is filled', () => {
  const w = world();
  const L = w.lessonFill({ title: 'T', steps: [{ say: '{!MK-248} ends 2026-11-30', op: 'x' }] });
  assert.equal(L.steps[0].say, '**MK-248** ends 30 Nov 2026');
});

test('f1291 (4) a stage never breaks mid-word', () => {
  assert.match(LESSON, /\.lsn-tbl td:not\(:first-child\)\{ white-space:nowrap; overflow-wrap:normal; \}/);
});
