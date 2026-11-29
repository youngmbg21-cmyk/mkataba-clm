'use strict';
/* f1288 — ONE CARD A WALK (owner, 29 Nov 2026, from a phone photo of the walk through "A contract's Dossier" drawn twice,
   step 2 above step 3: "for every press it gives you a new card when you simply use the same card but just the
   information displayed above on the card changes" — "Fix it now as a bug fix").
   (1) Next, Back, Take me there, the part pressed on the page and Done all draw on the walk's ONE card: the
       conversation holds one message for the walk, whatever its length.
   (2) Take me there draws the WHOLE step again on that card (it used to be a short line of its own; on one card a
       short line would have wiped the step).
   (3) The walk's start ("how") card turns into step 1; Stop turns the card into its stopped line.
   (4) Once anything else has been said after the card, the walk goes on below it, in the order it happened, and a
       different chapter's walk is a card of its own.
   Red at the parent: every press pushed a new message, and Take me there pushed a short line. */
const { test } = require('node:test');
const assert = require('node:assert/strict');

global.hbkChapterOf = require('../js/handbook.js').hbkChapterOf;
global.hbkPlainOf = require('../js/handbook.js').hbkPlainOf;
const T = require('../js/teach.js');
const fresh = () => { global.window = { ai: { history: [] } }; return global.window.ai.history; };
const press = c => T.teachChoicePress(c);

test('f1288 (1) Next, Back and Done draw on the walk\'s one card', () => {
  const H = fresh(), n = global.hbkChapterOf('2.2').how.length;
  assert.ok(T.teachPush(T.teachStepTurn('2.2', 1)));
  press({ teach: 'step', k: '2.2', i: 2 }); press({ teach: 'step', k: '2.2', i: 3 }); press({ teach: 'step', k: '2.2', i: 2 });
  assert.equal(H.length, 1, 'one card, not four');
  assert.match(H[0].text, /2/); assert.equal(H[0].walk, '2.2');
  assert.ok(H[0].choices.some(x => x.teach === 'step' && x.i === 3 && x.lead), 'the card is on step 2: Next goes to 3');
  press({ teach: 'step', k: '2.2', i: n }); press({ teach: 'done', k: '2.2' });
  assert.equal(H.length, 1, 'the end is the same card');
  assert.match(H[0].text, /data-teach-end="2\.2"/);
});

test('f1288 (2) Take me there draws the whole step again, on the same card', () => {
  const H = fresh();
  T.teachPush(T.teachStepTurn('2.2', 2));
  T.teachPush(T.teachStepTurn('2.2', 2, { short: true }));
  assert.equal(H.length, 1);
  assert.match(H[0].text, /class="teach-step/, 'the whole step, not a short line');
});

test('f1288 (3) the start card turns into step 1; Stop turns the card into its stopped line', () => {
  const H = fresh();
  T.teachPush(T.teachHowTurn('2.2'));
  press({ teach: 'walk', k: '2.2' });
  assert.equal(H.length, 1, 'Walk me through it replaces the start card');
  assert.match(H[0].text, /class="teach-step/);
  press({ teach: 'step', k: '2.2', i: 2 }); press({ teach: 'stop' });
  assert.equal(H.length, 1, 'Stop is the same card');
  assert.match(H[0].text, /teach_stopped|stopped|stoppade|Stopp/i);
});

test('f1288 (4) once something else is said, the walk goes on below; another chapter is its own card', () => {
  const H = fresh();
  T.teachPush(T.teachStepTurn('2.2', 1));
  H.push({ role: 'user', text: 'what is a dossier?' }, { role: 'assistant', text: 'An answer.' });
  press({ teach: 'step', k: '2.2', i: 2 });
  assert.equal(H.length, 4, 'the order it happened in is kept');
  assert.equal(H[3].walk, '2.2');
  T.teachPush(T.teachStepTurn('2.3', 1));
  assert.equal(H.length, 5, 'a different walk is a card of its own');
});
