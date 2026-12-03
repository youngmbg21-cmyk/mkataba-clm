/* f1397 — the red on main, 2 Dec 2026 (owner: "fix these")
     1 · a refresh standing on a contract's Duties page, History or Where the deal stands puts that page back once the
         contract's paper stands — never on a fixed 300ms guess that gave up on a slow runner (every-door G, red one run
         in two), never while another contract is in front, never after the reader's own hand
     2 · a Board → Paper switch reads each contract's needs once (needsYouHold), never across a write
     3 · the Contracts place's width is read before Jambo's panel is written (regWidthPrime): one layout, not two
   AT THE PARENT every check fails (a fixed 300ms guess; the needs read twice a switch; the width read after the panel). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('2 a Board → Paper switch reads each contract\'s needs once; outside a switch every read is fresh', () => {
  const { buildWorld } = require('./world.js');
  const user = { id: 'u1', name: 'Amina', role: 'admin', email: 'a@x.co' };
  const w = buildWorld({ homeView: true, user }).win;
  w.currentUser = () => user;
  assert.equal(typeof w.needsYouHold, 'function', 'the hold is published');
  const c = { id: 'MK-S1', name: 'Speed', status: 'Draft', audit: [], metadata: {} };
  let reads = 0; const real = w.reviewInboxFor; w.reviewInboxFor = (...a) => { reads++; return real ? real(...a) : []; };
  w.needsYouOf(c); w.needsYouOf(c);
  assert.equal(reads, 2, 'outside a switch, every read is fresh (a write is never followed by an old answer)');
  reads = 0;
  w.needsYouHold(() => { w.needsYouOf(c); w.needsYouOf(c); w.needsYouOf(c); });
  assert.equal(reads, 1, 'inside a switch, one read a contract');
  reads = 0; w.needsYouOf(c);
  assert.equal(reads, 1, 'and the hold ends with the switch');
  const a = w.needsYouHold(() => w.needsYouOf(c)); a.push('x');
  assert.ok(!w.needsYouHold(() => w.needsYouOf(c)).includes('x'), 'a caller never changes another\'s list');
  const HB = strip(R('js/views/homeboard.js'));
  assert.match(HB, /window\.needsYouHold\(run\)/, 'hbSetFace holds it for the whole switch');
});

test('3 the place\'s width is read before the panel is written, and the place\'s paint takes it', () => {
  const IG = strip(R('js/views/intelligence.js'));
  assert.match(IG, /igPaintPaper\(\); if\(_igPlaceOwed&&typeof window\.regWidthPrime==='function'\) window\.regWidthPrime\('ct-place'\); renderIntelDock\(\);/);
  const RG = strip(R('js/views/register.js'));
  assert.match(RG, /const pr=_regPrimed&&_regPrimed\.host===_regOpts\.hostId\?_regPrimed:null; _regPrimed=null;/, 'only for its own host, once');
  assert.match(RG, /_regNarrowPaint=pr\?pr\.n:regHomeNarrow\(\);/);
  assert.match(RG, /queueMicrotask\(\(\)=>\{ _regPrimed=null; \}\)/, 'never past its turn');
});

test('1 the middle page comes back once its paper stands, bounded, and only for its own contract', () => {
  const HB = strip(R('js/views/homeboard.js'));
  const i = HB.indexOf('function hbPlacePut(');
  const put = HB.slice(i, HB.indexOf('\n}\n', i));
  const w = put.slice(put.indexOf('const whenPaper'), put.indexOf('const midBack'));
  assert.ok(w.length > 50, 'one waiter for the middle page');
  /* RE-POINTED 3 Dec 2026 (fresh-eyes check): any press of the reader's while it waits lets it go, not only one before the paper stood */
  assert.match(w, /if \(gaveUp \|\| moved\)\{ off\(\); return; \}/, 'the reader\'s hand wins');
  assert.match(w, /if \(pc && String\(pc\.id\) !== String\(want\.id\)\)\{ off\(\); return; \}/, 'another contract in front: never pulled back');
  assert.match(w, /pdOnPaper\(\)\) && !\(window\.intel && intel\.opening\)\)\{ off\(\); fn\(pc\); return; \}/, 'only once this paper stands, read');
  assert.match(w, /if \(\+\+k < 60\) setTimeout\(tick, 100\); else off\(\);/, 'asked again, bounded');
  const mb = put.slice(put.indexOf('const midBack'), put.indexOf('if (want.face &&'));
  assert.match(mb, /whenPaper\(\(\) => \{ try \{ hbStripBring\(want\.id, want\.mid\);/, 'History and Where the deal stands wait for it');
  assert.match(mb, /whenPaper\(pc => \{ try \{ window\.dutiesOpen\(/, 'the Duties page waits for it');
  assert.doesNotMatch(mb, /\}, 300\)/, 'no fixed 300ms guess is left');
});
