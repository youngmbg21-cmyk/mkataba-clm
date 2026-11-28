'use strict';
/* f1282 — A STEP'S NAME IS NEVER CUT, AND THE WALK SAYS WHERE IT IS (owner, 28 Nov 2026: "fix the issue highlighted
   where the sentence is not finished"; "Walk me through should be the best possible feature in Hati … absolute
   clarity"; "Build end to end and you are not allowed to cut corners").
   (1) Every Handbook step carries its own short name in both books (`short`), short enough to read at a glance and
       never ending in "…".
   (2) Jambo's walk (teachStepShort) and the Handbook page's timeline (hbknStepShort) print that name whole; a step
       without one prints its own first clause WHOLE — the 62/68-character chop and its "…" are gone, and so is the
       ellipsis in the walk's stylesheet.
   (3) The walk's step: its whole sentence, "about N min left", and every OTHER step's name a press that opens its
       whole sentence in place (data-teach-tl-open; a second press shuts it).
   (4) The walk's start says how long it takes and that nothing happens until you press; its end lists every step
       walked, ticked by name, with Walk it again and Read the chapter.
   Red at the parent: no step had a short name, both timelines chopped and added "…", the walk's names were spans. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const world = lang => { const W = buildWorld({ handbookView: true }).win; W.newLookOn = () => true; if (lang) W.langSet(lang, { quiet: true, local: true }); return W; };

test('f1282 (1) every step has a short name in both books: short, distinct in its chapter, never "…"', () => {
  const W = world(); const bad = [];
  for (const c of W.HANDBOOK_CHAPTERS){
    const seen = { en: new Set(), sv: new Set() };
    (c.how || []).forEach((h, i) => {
      const s = h && h.short; const at = c.k + ' step ' + (i + 1);
      if (!s || typeof s.en !== 'string' || typeof s.sv !== 'string' || !s.en.trim() || !s.sv.trim()){ bad.push(at + ' has no short name in both books'); return; }
      if (s.en.length > 40) bad.push(at + ' en longer than 40: ' + s.en);
      if (s.sv.length > 44) bad.push(at + ' sv longer than 44: ' + s.sv);
      for (const l of ['en', 'sv']){
        if (/[….]\s*$/.test(s[l])) bad.push(at + ' ' + l + ' ends cut or with a stop: ' + s[l]);
        if (seen[l].has(s[l].toLowerCase())) bad.push(at + ' ' + l + ' repeats a name in its chapter: ' + s[l]);
        seen[l].add(s[l].toLowerCase());
      }
    });
  }
  assert.deepEqual(bad, []);
});

test('f1282 (2) both timelines print the name whole; a step without one prints its first clause whole, never chopped', () => {
  for (const lang of ['en', 'sv']){
    const W = world(lang); const plain = v => W.hbkPlainOf(v, lang, (kind, key) => kind === 'ui' ? W.hbkLabel(key) : W.hbkDoorInfo(key).word);
    for (const c of W.HANDBOOK_CHAPTERS) (c.how || []).forEach(h => {
      const want = plain(h.short).trim();
      assert.equal(W.teachStepShort(h), want, `walk: ${c.k} ${lang}`);
      assert.equal(W.hbknStepShort(h), want, `Handbook page: ${c.k} ${lang}`);
    });
  }
  const W = world('en');
  const long = { en: 'Press the button at the top of the page that opens the long list of every agreement you can see, then read it: the rest.', sv: 'x' };
  const a = W.teachStepShort(long), b = W.hbknStepShort(long);
  assert.ok(a.length > 70 && !/…$/.test(a), 'the walk prints the first clause whole: ' + a);
  assert.ok(b.length > 70 && !/…$/.test(b), 'the Handbook page prints the first clause whole: ' + b);
  const T = read('js/teach.js'), V = read('js/views/handbook.js'), I = read('index.html');
  assert.doesNotMatch(T.slice(T.indexOf('function teachStepShort'), T.indexOf('const TEACH_PIN')), /…|slice\(0,/, 'no chop left in the walk');
  assert.doesNotMatch(V.slice(V.indexOf('function hbknStepShort'), V.indexOf('function hbknWhereOf')), /'…'|slice\(0,/, 'no chop left on the Handbook page');
  assert.doesNotMatch(I, /\.teach-tl-i span\{[^}]*(ellipsis|nowrap)/, 'the walk\'s stylesheet cuts nothing');
});

test('f1282 (3) the step: its whole sentence, the time left, and every other step a press that opens it in place', () => {
  const W = world('en'); const c = W.HANDBOOK_CHAPTERS.find(x => x.k === '2.4'); const steps = W.teachWalkSteps(c);
  const d = W.document.createElement('div'); d.innerHTML = W.teachStepHtml(c, 5, steps, '');
  assert.equal(d.querySelector('.teach-say').textContent.replace(/\s+/g, ' ').trim(), W.teachPlain(steps[4]).replace(/\s+/g, ' ').trim(), 'the current step whole');
  assert.match(d.querySelector('.teach-left').textContent, /^about \d+ min left$/);
  const items = [...d.querySelectorAll('.teach-tl-i')]; assert.equal(items.length, steps.length);
  assert.equal(items[4].getAttribute('aria-current'), 'step');
  assert.equal(items[4].querySelector('[data-teach-tl-open]'), null, 'the current step is not a press');
  items.forEach((li, j) => { if (j === 4) return;
    const b = li.querySelector('button[data-teach-tl-open]'); assert.ok(b, 'step ' + (j + 1) + ' is a press');
    assert.equal(b.textContent, W.teachStepShort(steps[j]));
    const say = li.querySelector('.teach-tl-say'); assert.ok(say && say.hidden, 'its sentence waits shut');
    assert.equal(say.textContent.replace(/\s+/g, ' ').trim(), W.teachPlain(steps[j]).replace(/\s+/g, ' ').trim(), 'its whole sentence'); });
  W.document.body.appendChild(d);
  const b = d.querySelector('[data-teach-tl-open]'); b.click();
  assert.equal(b.nextElementSibling.hidden, false); assert.equal(b.getAttribute('aria-expanded'), 'true');
  b.click(); assert.equal(b.nextElementSibling.hidden, true, 'pressed again, it shuts');
  assert.ok(W.teachMinutes(steps) >= W.teachMinutes(steps.slice(4)) && W.teachMinutes([steps[0]]) >= 1, 'the estimate grows with the steps, never under a minute');
});

test('f1282 (4) the start says how long and that nothing happens until you press; the end lists every step walked', () => {
  const W = world('en'); const c = W.HANDBOOK_CHAPTERS.find(x => x.k === '2.4');
  const h = W.document.createElement('div'); h.innerHTML = W.teachHowTurn('2.4').html;
  assert.match(h.querySelector('.teach-how-time').textContent, /^About \d+ min\. .*nothing happens until you press it\.$/);
  const t = W.teachDoneTurn('2.4'); const d = W.document.createElement('div'); d.innerHTML = t.html;
  assert.deepEqual([...d.querySelectorAll('.teach-tl.is-recap .teach-tl-i span')].map(s => s.textContent), Array.from(c.how, s => String(W.teachStepShort(s))), 'every step, by name');
  assert.ok(t.choices.some(x => x.teach === 'walk' && x.k === '2.4' && x.label === W.i18t('teach_replay')), 'Walk it again');
  assert.ok(t.choices.some(x => x.nav && x.nav.chapter === '2.4'), 'Read the chapter');
  const S = world('sv'); assert.equal(S.i18t('teach_left', { n: 2 }), 'ungefär 2 min kvar', 'both books');
});
