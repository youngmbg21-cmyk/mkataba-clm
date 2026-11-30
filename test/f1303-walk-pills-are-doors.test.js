'use strict';
/* f1303 — EVERY PILL IN A WALK IS A DOOR, "AND N MORE" OPENS THE LIST, AND NO ROW IS SAID TWICE (owner, 30 Nov 2026,
   from two photos: "a list of contracts which i can press on … I am not sure why i am getting them if i cant press").
   (1) a highlight step's pills are buttons that open what they name, through the drawing's own door (lessonGo), and a
       pill naming nothing this reader can open is plain words, never a pill;
   (2) "and N more not shown" under a contract list opens the whole list on Contracts (regShowOnly);
   (3) a row an earlier step of the same walk already echoed is not echoed again.
   AT THE PARENT: the pills were spans, the "more" line plain text, and the same three contracts came back twice. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const LESSON = fs.readFileSync(path.join(__dirname, '..', 'js/lesson.js'), 'utf8');

function world(){
  const shown = [];
  const win = { i18t: (k, v) => k + (v ? JSON.stringify(v) : ''), i18tn: (k, n) => k + ':' + n, langLocale: () => 'en-GB', canViewValues: () => true, mayActOn: () => true,
    currentUser: () => ({ id: 'u', role: 'editor', prefs: {} }), hbBook: () => [], getContract: id => (['A', 'B', 'C'].includes(id) ? { id } : null),
    regShowOnly: (ids, label) => { shown.push({ ids, label }); } };
  win.window = win; vm.createContext(win); vm.runInContext(LESSON, win, { filename: 'js/lesson.js' });
  return { w: win, shown };
}
const board = () => ({ type: 'table', head: ['ls_h_agreement', 'ls_h_stage', 'ls_h_value'], more: 88, allIds: ['A', 'B', 'C', 'Z'], rows: [
  { k: 'A', cells: [{ t: 'Corrugated Carton Supply' }, { t: 'Drafting' }, { t: 'SEK 14.50M' }] },
  { k: 'B', cells: [{ t: 'E-commerce Distribution Agreement' }, { t: 'Drafting' }, { t: 'SEK 12M' }] },
  { k: 'X', cells: [{ t: 'Gone elsewhere' }, { t: 'Drafting' }, { t: 'SEK 1M' }] }] });

test('f1303 (1) a pill is a button that opens what it names; one that names nothing to open is plain words', () => {
  const { w, shown } = world();
  const L = { steps: [{ say: 's', board: board() }, { say: 'look', op: { what: 'highlight', names: ['Corrugated Carton Supply', 'Gone elsewhere'] } }] };
  const html = w.lessonEchoHtml(L, 1, 0, 1e9);
  assert.match(html, /<button[^>]*class="lsn-ec is-go"[^>]*data-lsn-go="rows:0"[^>]*data-lsn-at="0"[\s\S]*Corrugated Carton Supply/);
  assert.match(html, /<span class="lsn-ec is-word"[\s\S]*Gone elsewhere/, 'a row this reader cannot open is words');
  assert.doesNotMatch(html, /<span class="lsn-ec"(?! is-word)/, 'no pill without a door');
  assert.equal(w.lessonGo(L, 0, 'rows:0'), true);
  assert.deepEqual(JSON.parse(JSON.stringify(shown[0].ids)), ['A']);
});

test('f1303 (2) "and N more" opens the whole list on Contracts', () => {
  const { w, shown } = world();
  const b = board();
  const src = LESSON.slice(LESSON.indexOf('function _lnFootHtml('), LESSON.indexOf('function _lnGoAttrs('));
  assert.match(src, /data-lsn-go="all:0"/, 'the foot draws a door to the whole list');
  const L = { steps: [{ say: 's', board: b }] };
  assert.equal(w.lessonGo(L, 0, 'all:0'), true);
  assert.deepEqual(JSON.parse(JSON.stringify(shown[0].ids)), ['A', 'B', 'C', 'Z']);
  const { STRINGS } = require('../js/i18n.js');
  for (const l of ['en', 'sv']) { assert.ok(STRINGS[l].ls_more_open, l); assert.ok(STRINGS[l].ls_go_all_label, l); }
});

test('f1303 (3) the same rows are never echoed twice in one walk', () => {
  const { w } = world();
  const L = { steps: [{ say: 's', board: board() },
    { say: 'the rest', op: { what: 'highlight', names: ['Corrugated Carton Supply', 'E-commerce Distribution Agreement'] } },
    { say: 'pick one', op: { what: 'highlight', names: ['Corrugated Carton Supply', 'E-commerce Distribution Agreement'] } }] };
  assert.match(w.lessonEchoHtml(L, 1, 0, 1e9), /Corrugated Carton Supply/);
  assert.equal(w.lessonEchoHtml(L, 2, 0, 1e9), '', 'the third step says nothing it already said');
});

test('f1303 (4) every contract list carries the whole list it counts', () => {
  for (const tail of ["allIds: _lnIds(all.map(x => x.c)), head: ['ls_h_agreement', 'ls_h_renews'", "allIds: _lnIds(all), money,", "allIds: _lnIds(all.map(x => x.c)), bar,"])
    assert.ok(LESSON.includes(tail), tail);
});
