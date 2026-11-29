'use strict';
/* f1289 — THE WALK CARD, THE LEGORA + STRIPE WAY (owner's pick by name, 29 Nov 2026: "Go with Legora + Stripe and
   retake the pictures").
   (1) one head line: the step badge, the chapter in grey, the time left; a thin bar of the steps, behind filled, this lit;
   (2) the step's short name in bold; a long sentence held to five lines with "Read the whole step";
   (3) where it is, as a soft badge: green on this screen, amber when not, and "Take me there" its one door on the card;
   (4) the Handbook's own picture of the step when a picture of the chapter numbers it, "Where it is: box n", Chapter ›;
   (5) every step behind "All n steps", shut; Next leads, Back, and Stop as a link;
   (6) the presses are the card's own (class flips), and the words are in both books.
   AT THE PARENT the card drew the whole timeline open, a pin paragraph, no bar, no picture, Stop a grey pill. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

global.hbkChapterOf = require('../js/handbook.js').hbkChapterOf;
global.hbkPlainOf = require('../js/handbook.js').hbkPlainOf;
const T = require('../js/teach.js');
const { JSDOM } = require('jsdom');
const dom = h => JSDOM.fragment('<div>' + h + '</div>').firstChild;
const ch = k => global.hbkChapterOf(k);

test('f1289 (1) one head line and a bar of the steps', () => {
  const c = ch('2.3'), n = c.how.length, d = dom(T.teachStepTurn('2.3', 3).html);
  const top = d.querySelector('.teach-top');
  assert.ok(top.querySelector('.teach-badge') && top.querySelector('.teach-title') && top.querySelector('.teach-left'));
  const bar = [...d.querySelectorAll('.teach-bar i')];
  assert.equal(bar.length, n, 'one segment a step');
  assert.deepEqual(bar.map(i => i.className).slice(0, 4), ['is-done', 'is-done', 'is-cur', '']);
});

test('f1289 (2) the step\'s name in bold; a long sentence held, a short one not', () => {
  const c = ch('2.3'), steps = c.how;
  const long = steps.findIndex(s => T.teachPlain(s).length > T.TEACH_CLAMP_AT), short = steps.findIndex(s => T.teachPlain(s).length <= T.TEACH_CLAMP_AT);
  const d = dom(T.teachStepHtml(c, 1, steps, ''));
  assert.equal(d.querySelector('.teach-name').textContent, T.teachStepShort(steps[0]));
  if (long >= 0){ const l = dom(T.teachStepHtml(c, long + 1, steps, '')); assert.ok(l.querySelector('.teach-say.is-clamp')); assert.ok(l.querySelector('[data-teach-more]')); }
  if (short >= 0){ const s = dom(T.teachStepHtml(c, short + 1, steps, '')); assert.ok(!s.querySelector('.teach-say.is-clamp')); assert.ok(!s.querySelector('[data-teach-more]')); }
  assert.match(R('index.html'), /\.teach-say\.is-clamp:not\(\.is-open\)\{[^}]*-webkit-line-clamp:5/);
});

test('f1289 (3) where it is: a soft badge and one door', () => {
  const d = dom(T.teachStepTurn('2.2', 1).html);
  assert.ok(d.querySelector('.teach-wb.is-a'), 'not on this screen: amber');
  assert.ok(d.querySelector('[data-teach-go="2.2:1"]'), 'Take me there, on the card');
  const g = dom(T.teachStepHtml(ch('2.2'), 1, ch('2.2').how, { state: 'marked' }));
  assert.ok(g.querySelector('.teach-wb.is-g'), 'on this screen: green');
  assert.ok(!g.querySelector('[data-teach-go]'), 'no door where it is already here');
});

test('f1289 (4) the Handbook\'s own picture of the step', () => {
  const c = ch('2.2'), p = T.teachPicOf(c, 1);
  assert.ok(p && fs.existsSync(path.join(__dirname, '..', p.src)), 'a picture the Handbook took: ' + (p && p.src));
  const d = dom(T.teachStepTurn('2.2', 1).html);
  assert.equal(d.querySelector('.teach-pic img').getAttribute('src'), p.src);
  assert.ok(d.querySelector('[data-teach-ch="2.2"]'), 'Chapter ›');
  const none = c.how.map((s, j) => j + 1).find(i => !T.teachPicOf(c, i));
  if (none) assert.ok(!dom(T.teachStepTurn('2.2', none).html).querySelector('.teach-pic'), 'no picture numbers it: none drawn');
});

test('f1289 (5) every step behind "All n steps"; Next leads, Back, Stop a link', () => {
  const d = dom(T.teachStepTurn('2.3', 2).html);
  assert.ok(d.querySelector('[data-teach-all]')); assert.ok(d.querySelector('ol.teach-tl').hidden, 'shut until asked');
  const t = T.teachStepTurn('2.3', 2);
  assert.equal(t.choices[0].lead, true); assert.ok(t.choices.some(x => x.teach === 'step' && x.i === 1));
  assert.ok(t.choices.find(x => x.teach === 'stop').link, 'Stop is a link');
  for (const f of ['js/ai.js', 'js/views/intelligence.js']) assert.match(R(f), /c\.link\?'jb-way igd-ch-link'/, f + ' draws a link choice as a link');
});

test('f1289 (6) the card\'s presses and both books', () => {
  const s = R('js/teach.js');
  for (const a of ['data-teach-go', 'data-teach-ch', 'data-teach-more', 'data-teach-all']) assert.match(s, new RegExp(`t\\.closest\\('\\[${a}\\]'\\)`), a);
  const { STRINGS } = require('../js/i18n.js');
  for (const k of ['teach_b_here', 'teach_b_opener', 'teach_b_away', 'teach_b_nothere', 'teach_not_here_short', 'teach_pic_where', 'teach_pic_ch', 'teach_more', 'teach_less', 'teach_all_steps'])
    for (const l of ['en', 'sv']) assert.ok(STRINGS[l][k], l + '.' + k);
});
