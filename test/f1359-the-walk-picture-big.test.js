/* f1359 — THE WALK'S PICTURE, BIG (owner's pick by name, 1 Dec 2026: "Build the Stripe way"). A walk step's picture is a
   button with a magnifying glass; pressed, a calm card over a dimmed page: badge and name, the picture as big as the
   window, the chapter's steps in a strip, Previous · Next; Esc, × or a press outside close it. It only shows. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
global.window = global;
global.hbkChapterOf = require('../js/handbook.js').hbkChapterOf;
global.hbkPlainOf = require('../js/handbook.js').hbkPlainOf;
const T = require('../js/teach.js');

test('f1359 (1) the walk card\'s picture is a button that opens it big', () => {
  const t = T.teachStepTurn('2.2', 1);
  assert.match(t.html, /<button type="button" class="teach-pic-zoom" data-teach-zoom="2\.2:1"[^>]*><img src="handbook\/img\/2\.2-1\.png"/);
  assert.match(t.html, /class="teach-pic-mag"/, 'the magnifying glass');
});
test('f1359 (2) the card: badge, name, picture, a strip of every step, Previous · Next at the ends', () => {
  const n = global.hbkChapterOf('2.2').how.length;
  const h = T.teachZoomHtml('2.2', 1);
  assert.match(h, /class="teach-badge">teach_step_of<\/span>|class="teach-badge">Step 1 of/);
  assert.match(h, /<img class="tz-img" src="handbook\/img\/2\.2-1\.png"/);
  assert.equal((h.match(/class="tz-thumb/g) || []).length, n, 'every step in the strip');
  assert.match(h, /class="tz-thumb is-on"[^>]*data-teach-zoom-go="1"|class="tz-thumb is-on" data-teach-zoom-go="1"/);
  assert.match(h, /class="tz-prev" data-teach-zoom-go="0" disabled/, 'no Previous on the first step');
  const last = T.teachZoomHtml('2.2', n);
  assert.match(last, /class="tz-next" data-teach-zoom-go="\d+" disabled/, 'no Next on the last');
  assert.match(last, /class="tz-none"|class="tz-img"/, 'a step without a picture says so');
});
test('f1359 (3) Esc, × and a press outside close it; ← → step; it presses nothing', () => {
  const S = strip(R('js/teach.js'));
  assert.match(S, /if \(e\.key === 'Escape'\)\{ e\.preventDefault\(\); e\.stopPropagation\(\); teachZoomClose\(\); return; \}/);
  assert.match(S, /if \(t\.closest\('\[data-teach-zoom-x\]'\) \|\| !t\.closest\('\.tz-card'\)\)\{ e\.preventDefault\(\); teachZoomClose\(\); \}/);
  const open = (S.match(/function teachZoomOpen\(k, i\)\{[\s\S]*?\n\}/) || [''])[0];
  assert.ok(open && !/teachPush|persist|api\(/.test(open), 'opening writes nothing and moves no walk');
});
test('f1359 (4) the words in both books, the styling with tokens only', () => {
  const src = R('js/i18n.js');
  for (const k of ['teach_zoom_open', 'teach_zoom_close', 'teach_zoom_prev', 'teach_zoom_next', 'teach_zoom_none', 'teach_zoom_nopic'])
    assert.equal((src.match(new RegExp('\\n\\s+' + k + ': ', 'g')) || []).length, 2, k);
  const css = R('index.html');
  assert.match(css, /\.tz-layer\{position:fixed;inset:0;z-index:80;[^}]*background:color-mix\(in srgb, var\(--color-text\) 35%, transparent\)\}/);
  assert.match(css, /\.tz-thumb\.is-on\{border:2px solid var\(--accent-ink\)\}/);
});
