'use strict';
/* f1370 — NEW-CHANGES CHECK G3 (1 Dec 2026): "Walk me through" (#1155 the Legora + Stripe frame, #1160 the walk's
   picture opens big). Each check failed on origin/main 1a7ddae11 (the parent of this fix).
   NC3-1 the big picture was not a top layer: no data-top-overlay, so the page's own Esc (a page opened from another,
         paperdesk's window listener, which runs first of all) went back UNDER it and a press on it reached the page's
         "press outside" handlers; its empty layer also stayed in the page after closing.
   NC3-2 the walk's "Open its duties ›" (and the "/" handover's Duties) handed dutiesOpen an id; the door read only a
         contract, so the Duties page was opened over a string.
   NC3-3 ← → past either end of the big picture kept a step nobody saw: the next press back did nothing.
   NC3-4 a highlight on a drafts picture was never checked: any name passed the plan's check and lit nothing. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/* teach.js in a page of its own: it wires its listeners on load */
function teachPage(){
  const dom = new JSDOM('<!doctype html><body><button id="walk">walk</button></body>', { pretendToBeVisual: true });
  const win = dom.window;
  const H = require('../js/handbook.js');
  win.hbkChapterOf = H.hbkChapterOf; win.hbkPlainOf = H.hbkPlainOf; win.i18t = (k, v) => k + (v ? JSON.stringify(v) : '');
  const ctx = vm.createContext(win);
  vm.runInContext('var module = undefined;' + R('js/teach.js'), ctx, { filename: 'js/teach.js' });
  return win;
}
const key = (win, k) => win.document.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));

test('NC3-1 the big picture is the top layer while it is up, and leaves nothing behind when it closes', () => {
  const win = teachPage(), doc = win.document;
  assert.equal(win.teachZoomOpen('2.2', 1), true);
  assert.ok(doc.querySelector('#teach-zoom[data-top-overlay]'), 'the page\'s Esc and press-outside stand aside for it');
  key(win, 'Escape');
  assert.equal(doc.getElementById('teach-zoom'), null, 'closed, nothing is left that says a layer is up');
  assert.equal(doc.querySelector('[data-top-overlay]'), null);
  /* the window listener that runs before every other (a page opened from another page) asks it first */
  const S = strip(R('js/paperdesk.js'));
  const h = (S.match(/window\.addEventListener\('keydown', e => \{\n  if \(e\.key !== 'Escape' \|\| e\.defaultPrevented \|\| !pdMidFrom\(\)[\s\S]*?\n\}, true\);/) || [''])[0];
  assert.ok(h, 'the page-from-a-page Esc is found');
  assert.ok(h.indexOf("if (document.querySelector('[data-top-overlay]')) return;") > 0 && h.indexOf("document.querySelector('[data-top-overlay]')") < h.indexOf('deskGoBack()'),
    'it stands aside for a top layer before it goes back');
});

test('NC3-2 the Duties door takes a contract or its id (the walk\'s button and the "/" handover)', () => {
  const S = R('js/obligations.js');
  const src = (S.match(/function dutiesOpen\(c, o\)\{[\s\S]*?\n\}/) || [''])[0];
  assert.ok(src, 'dutiesOpen is found');
  const C = { id: 'C7', name: 'Seven' }, opened = [];
  const win = { getContract: id => (String(id) === 'C7' ? C : null), dutiesFound: () => [], openDutiesPage: (c, f, o) => { opened.push(c); return true; } };
  win.window = win; vm.createContext(win); vm.runInContext(src, win);
  assert.equal(win.dutiesOpen('C7'), true);
  assert.equal(opened[0], C, 'an id is read to its contract');
  assert.equal(win.dutiesOpen({ id: 'C7' }), true);
  assert.equal(opened[1], C, 'a contract still works');
  assert.equal(win.dutiesOpen('nope'), false, 'an unknown id opens nothing');
  assert.equal(opened.length, 2);
  /* both callers that hand an id */
  /* both callers that hand an id, from Jambo's panel on any page: the "from another page" door, the paper first
     (dutiesGo reads the id through getContract, so an id the reader may not see opens nothing) */
  assert.match(R('js/lesson.js'), /a\.door === 'duties' && typeof dutiesGo === 'function'\)\{ return dutiesGo\(id\) !== false; \}/);
  assert.match(R('js/copilotacts.js'), /go === 'duties' && c\)\{ if \(typeof window\.dutiesGo === 'function'\) window\.dutiesGo\(c\.id\)/);
  const O = R('js/obligations.js'), go = (O.match(/function dutiesGo\(cid\)\{[\s\S]*?\n\}/) || [''])[0];
  assert.match(go, /getContract\(cid\) : null; if\(!c\) return false;/, 'an unknown or walled id opens nothing');
});

test('NC3-3 ← → stop at the ends: one press back from past the last is the step before it', () => {
  const win = teachPage(), doc = win.document;
  const n = win.teachWalkSteps(win.teachChapter('2.2')).length;
  assert.ok(n >= 3);
  win.teachZoomOpen('2.2', n);
  key(win, 'ArrowRight');
  key(win, 'ArrowLeft');
  assert.match(doc.querySelector('#teach-zoom .teach-badge').textContent, new RegExp('"i":' + (n - 1) + ','), 'one press back is step n-1');
  win.teachZoomOpen('2.2', 1);
  key(win, 'ArrowLeft'); key(win, 'ArrowLeft');
  key(win, 'ArrowRight');
  assert.match(doc.querySelector('#teach-zoom .teach-badge').textContent, /"i":2,/, 'one press on from before the first is step 2');
  win.teachZoomClose();
});

test('NC3-4 a highlight on a drafts picture names what it draws, and lights it in either book', () => {
  const WP = require('../js/walkplan.js');
  const plan = names => WP.walkPlanClean({ title: 'Drafts', steps: [{ say: 'Readiness', show: { what: 'drafts_ready' } }, { say: 'Look', show: { what: 'highlight', names } }] }, {});
  assert.ok(plan(['banana']).error, 'a name not on the drawing is sent back');
  assert.ok(plan(['ready to send', 'lapsed']).plan, 'its own words pass');
  const miss = WP.walkPlanClean({ title: 'D', steps: [{ say: 'm', show: { what: 'drafts_missing' } }, { say: 'v', show: { what: 'highlight', names: ['no value'] } }] }, {});
  assert.ok(miss.plan, 'no value is on what is missing');
  const age = WP.walkPlanClean({ title: 'D', steps: [{ say: 'a', show: { what: 'drafts_age' } }, { say: 'o', show: { what: 'highlight', names: ['zebra'] } }] }, {});
  assert.ok(age.error, 'the age picture refuses a name it does not draw');
  /* the browser lights the part by its own key, whatever the reader's language */
  const win = { i18t: k => 'SV ' + k, i18tn: k => 'SV ' + k, getContract: () => null };
  Object.assign(win, WP); win.window = win; vm.createContext(win); vm.runInContext(R('js/lesson.js'), win, { filename: 'js/lesson.js' });
  const b = { type: 'seg', what: 'drafts_ready', parts: [{ k: 'ready', lk: 'ls_dr_ready', n: 2, ids: [] }, { k: 'lapsed', lk: 'ls_dr_lapsed', n: 1, ids: [] }] };
  assert.deepEqual(win.lessonEchoItems(b, ['ready to send']).map(x => x.k), ['ready']);
  const m = { type: 'bars', what: 'drafts_missing', items: [{ k: 'value', lk: 'ls_dm_value', n: 1, ids: [] }, { k: 'party', lk: 'ls_dm_party', n: 2, ids: [] }] };
  assert.deepEqual(win.lessonEchoItems(m, ['no other side']).map(x => x.k), ['party']);
  const a = { type: 'bars', what: 'drafts_age', items: [{ k: 'a0', lk: 'ls_da_a0', n: 1, ids: [] }, { k: 'a3', lk: 'ls_da_a3', n: 4, ids: [] }] };
  assert.deepEqual(win.lessonEchoItems(a, ['over 90 days']).map(x => x.k), ['a3']);
});
