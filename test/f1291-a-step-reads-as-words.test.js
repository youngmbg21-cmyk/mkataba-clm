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
  const win = { i18t: (k, v) => k + (v ? JSON.stringify(v) : ""), i18tn: (k, n) => k + ':' + n, langLocale: () => 'en-GB', canViewValues: () => true, mayActOn: () => true,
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

test('f1291 (5) a mark wrapped round bold, or left unclosed, still never reaches the screen', () => {
  const w = world();
  assert.equal(w.lessonSayClean('{!**Tomorrow (2026-11-30)**: **MK-470** expires.}'), '**Tomorrow (30 Nov 2026): MK-470 expires.**');
  assert.equal(w.lessonSayClean('It sits unassigned. {!This one needs attention.}'), 'It sits unassigned. **This one needs attention.**');
  assert.doesNotMatch(w.lessonSayClean('{!half open and never closed'), /\{/);
});

test('f1291 (6) a highlight step shows what it highlights, read off the drawing above', () => {
  const w = world();
  const board = { type: 'table', head: ['ls_h_agreement', 'ls_h_renews', 'ls_h_decide'], rows: [
    { k: 'A', cells: [{ t: 'Renewal No. 1 to CUSTOMER INFORMATION REQUEST' }, { lk: 'ls_asks_first' }, { t: '30 Nov' }] },
    { k: 'B', cells: [{ t: 'PET Bottle & Preform Supply' }, { lk: 'ls_asks_first' }, { t: '31 Jan' }] },
    { k: 'C', cells: [{ t: 'Something else' }, { lk: 'ls_asks_first' }, { t: '1 Mar' }] }] };
  const items = w.lessonEchoItems(board, ['PET Bottle & Preform Supply', 'Renewal No. 1 to CUSTOMER INFORMATION REQUEST']);
  assert.deepEqual(JSON.parse(JSON.stringify(items.map(x => x.label))), ['Renewal No. 1 to CUSTOMER INFORMATION REQUEST', 'PET Bottle & Preform Supply']);
  assert.equal(items[1].fig, '31 Jan', 'with the drawing\'s own figure');
  const L = { steps: [{ say: 's', board }, { say: 'look', op: { what: 'highlight', names: ['PET Bottle'] } }] };
  assert.match(w.lessonEchoHtml(L, 1, 0, 1e9), /class="lsn-echo"[\s\S]*PET Bottle &amp; Preform Supply/);
});

test('f1291 (7) when a highlight step\'s words fail the check, the plain sentence names its rows', () => {
  const w = world();
  const L = { title: 'T', steps: [{ say: 's', board: { type: 'table', rows: [], head: ['ls_h_agreement'] } }, { say: 'in 2 days', op: { what: 'highlight', names: ['MK-470'] } }] };
  w.lessonPlain(L, [{ i: 1, said: ['2'] }]);
  assert.match(L.steps[1].say, /ls_plain_lit_names/);
  const { STRINGS } = require('../js/i18n.js');
  for (const l of ['en', 'sv']) assert.ok(STRINGS[l].ls_plain_lit_names, l);
});
