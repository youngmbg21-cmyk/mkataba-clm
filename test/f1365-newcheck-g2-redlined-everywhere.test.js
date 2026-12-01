'use strict';
/* f1365 — NEW-CHANGES CHECK G2 (1 Dec 2026): "Redlined until both sides agree, then Agreed" (#1141) and "the paper's
   blanks wait for the negotiation" (#1144), checked again in every place they live.
   G2-1  THE CLAUSES TAB'S "WHAT TO WATCH" CARD SAID "ALL REVIEWED", GREEN, OVER POINTS ONLY OUR REDLINE MET: each line
         said "Redlined" (#1141) but the card's foot said "All reviewed" with the green ring and an Undo that took back
         nothing (nobody had reviewed them: the server answers a no-op). Now the foot says what the lines say — Redlined,
         or Agreed once every one is agreed — with no Undo; where some were reviewed by a person, Undo takes back only those.
   G2-2  A TURNED-DOWN REDLINE HID A NEWER ONE: the one check "did our redline meet this standard?" (pd2StdRedlineOf, both
         papers) took the FIRST change of ours filed for the standard and only then asked whether it still stood — so a
         rejected first try shadowed the pending second one, and the note went back to "Differs · Draft" (a second door
         to file it again). It now asks only the redlines that still stand, as the findings' check does (pd2PointRedlineOf). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const PD = strip(R('js/paperdesk.js')), BD = strip(R('js/views/breakdown.js'));
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' exists'); return src.slice(i, src.indexOf('\n}', i) + 2); };

const WORDS = { pd2_rn_bd_red: 'Redlined', pd2_rn_bd_agreed: 'Agreed', stk_all_reviewed: 'All reviewed', stk_mark_all: 'Mark all reviewed',
  stk_review_undo: 'Undo', stk_watch_h: 'What to watch', stk_watch_n: '{n} points', stk_start_red: 'Start redlining', stk_deep: 'Deep dive',
  stk_reviewed_by: 'Reviewed by {who}', stk_someone: 'someone' };
const T = (k, v) => String(WORDS[k] || k).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : ''));
function group(ps){
  const env = { _bdE: s => String(s == null ? '' : s), i18t: T, i18tn: (k, n, v) => T(k, v), stkReviewWhy: () => '', _stk: { marking: {} },
    STK_RANK: { need: 3, look: 2, note: 1, fine: 0 } };
  const g = new Function(...Object.keys(env), fn(BD, 'stkGroupHtml') + '\nreturn stkGroupHtml;')(...Object.values(env));
  return g({ id: 'k' }, ps.map((_, i) => i), ps, '');
}
const pt = (key, done) => ({ key, status: 'look', title: 'Point ' + key, stake: 'At stake ' + key, done });

test('f1365 G2-1 a group met only by our redline says Redlined, never "All reviewed", and offers no Undo', () => {
  const h = group([pt('a', { met: true, redline: 'p1', agreed: false }), pt('b', { met: true, redline: 'p2', agreed: false })]);
  assert.doesNotMatch(h, /All reviewed/, 'nobody reviewed them: the foot may not say so');
  assert.doesNotMatch(h, /data-stk-unreview-all/, 'no Undo for a review nobody made');
  assert.match(h, /stk-mk is-done is-red[^>]*><i class="stk-ring"[^>]*><\/i>Redlined/, 'Redlined, steel, the ring hollow — as each line says');
});
test('f1365 G2-1 every point agreed by both sides: the foot says Agreed with the green ring', () => {
  const h = group([pt('a', { met: true, agreed: true }), pt('b', { met: true, agreed: true })]);
  assert.match(h, /stk-mk is-done is-agreed"><i class="stk-ring is-on"[^>]*><\/i>Agreed/);
  assert.doesNotMatch(h, /All reviewed|data-stk-unreview-all/);
});
test('f1365 G2-1 reviewed by a person and met by a redline: All reviewed, Undo takes back only the reviewed one', () => {
  const h = group([pt('a', { met: true, agreed: false }), pt('b', { id: 'u1', name: 'Ada Lind', at: 'x' })]);
  assert.match(h, /All reviewed/);
  assert.match(h, /data-stk-unreview-all="1"/, 'only the point a person reviewed');
});
test('f1365 G2-1 still open: Mark all reviewed, as before', () => {
  const h = group([pt('a', null), pt('b', { met: true, agreed: false })]);
  assert.match(h, /data-stk-review-all="0"/);
});

function stdCheck(){
  return new Function(fn(PD, 'pd2StdRedlineOf') + '\nreturn pd2StdRedlineOf;')();
}
test('f1365 G2-2 a turned-down first redline does not hide the pending second one', () => {
  const c = { changes: [
    { id: 'r1', authorSide: 'owner', status: 'rejected', note: 'Playbook — Liability cap', oldText: 'The liability of the Supplier is unlimited.' },
    { id: 'p2', authorSide: 'owner', status: 'pending', note: 'Playbook — Liability cap', oldText: 'The liability of the Supplier is unlimited.' }] };
  const v = { category: 'Liability cap', status: 'deviation', quote: 'The liability of the Supplier is unlimited.' };
  const ch = stdCheck()(c)(v);
  assert.ok(ch, 'the pending redline meets the standard');
  assert.equal(ch.id, 'p2');
  /* by the quoted words too (no Playbook note on either) */
  const c2 = { changes: c.changes.map(x => Object.assign({}, x, { note: '' })) };
  assert.equal((stdCheck()(c2)(v) || {}).id, 'p2');
  /* only a turned-down one: nothing meets it */
  assert.equal(stdCheck()({ changes: [c.changes[0]] })(v), null);
});

/* G2-3 (fresh reviewer, 1 Dec 2026) THE CLAUSES TAB NEVER PAINTED #1141's LOOK: in the dock the quiet marquee rules hide
   every mark's ring and grey its word, so "Redlined" (hollow ring, steel) and "Agreed" (green ring) drew as plain grey
   words on the one-point card and the group's foot alike. Won by scope after the quiet rules; Reviewed by stays quiet. */
test('f1365 G2-3 the dock paints Redlined steel with its hollow ring and Agreed green, on both cards', () => {
  const H = R('index.html');
  const D = 'html.lg-new #ig-dock .pd-th .doc-th-row .stk-card.is-mq';
  const hide = H.indexOf(D + ' .stk-mk .stk-ring{display:none}');
  assert.ok(hide >= 0, 'the quiet rule this fight is with');
  const show = H.indexOf(D + ' .stk-mks .stk-mk.is-done:is(.is-red, .is-agreed) .stk-ring{display:inline-block}');
  assert.ok(show > hide, 'the ring comes back for a met mark, after (and more specific than) the rule hiding it');
  assert.ok(H.indexOf(D + ' .stk-mks .stk-mk.is-done.is-red{color:var(--st-steel-fg)}') > hide, 'Redlined in steel');
  assert.ok(H.indexOf(D + ' .stk-mks .stk-mk.is-done.is-agreed{color:var(--st-green-fg)}') > hide, 'Agreed in green');
  assert.ok(H.includes('.pd-th .stk-mk.is-done.is-red .stk-ring{border-color:var(--st-steel-dot)}'), 'the hollow ring is steel-edged');
  /* the marks carry the class on both cards */
  assert.match(fn(BD, 'stkCardHtml'), /p\.done\.agreed \? ' is-agreed' : ' is-red'/);
  assert.match(fn(BD, 'stkGroupHtml'), /agreed \? ' is-agreed' : ' is-red'/);
  const one = group([pt('a', { met: true, agreed: false }), pt('b', { met: true, agreed: false })]);
  assert.match(one, /class="stk-mk is-done is-red"/);
});
