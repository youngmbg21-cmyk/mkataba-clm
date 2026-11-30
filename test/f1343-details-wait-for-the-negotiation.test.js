'use strict';
/* f1343 — THE PAPER'S BLANKS WAIT FOR THE NEGOTIATION (owner, 30 Nov 2026: "should we have the fill in appear only after
   the negotiation has been complete? currently it is a lot of noise on the tab"; the drawing; "build it and merge").
   (1) While a change is open (pd2FillHeldWhy 'open') the Dossier's Details card draws the paper's blanks as ONE quiet
       line — "N to fill in · after the negotiation" — with no Fill in buttons and no list.
   (2) The deal's own details (party, value, start day, an NDA's facts: not words on the paper) stay rows with Fill in.
   (3) Settled, the list and its Fill in buttons are back, as before.
   WHO MUST NOT: a Viewer (mayActOn false) gets no Fill in on the rows that stay. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const PD = R('js/paperdesk.js'), I18N = R('js/i18n.js'), H = R('index.html');
const fn = name => { const i = PD.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' exists'); return PD.slice(i, PD.indexOf('\n}', i) + 2); };
const W = { pd2_dx_head: 'Details', pd2_dx_left: '{n} to fill in', pd2_dx_after: '{n} to fill in · after the negotiation',
  pd2_dx_after_w: 'The blanks are filled once every change is settled.', pd2_dx_more: 'and {n} more on the paper', pd2_fill: 'Fill in' };
function draw(items, held, may = true){
  const T = (k, v) => String(W[k] || k).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : ''));
  const window = { mayActOn: () => may };
  const env = { _pdE: s => String(s), _pdT: T, _pdTn: (k, n, v) => T(k, v), pd2Sealed: () => false, window,
    detailsOf: () => ({ live: true, items }), pd2BlankQuote: () => null, pd2FillHeldWhy: () => held };
  return new Function(...Object.keys(env), fn('pd2DetailsHtml') + '\nreturn pd2DetailsHtml;')(...Object.values(env))({ id: 'k' }, {});
}
const blanks = n => Array.from({ length: n }, (_, i) => ({ key: 'b' + i, label: 'Blank ' + i, open: true, kind: 'blank' }));

test('f1343 (1) while a change is open: one quiet line, no buttons, no list', () => {
  const h = draw(blanks(13), 'open');
  assert.match(h, /13 to fill in · after the negotiation/);
  assert.match(h, /The blanks are filled once every change is settled\./);
  assert.doesNotMatch(h, /data-pd-fill-key/, 'no Fill in while it is held');
  assert.doesNotMatch(h, /Blank 0/, 'no list');
  assert.doesNotMatch(h, /and \d+ more/);
  assert.ok(H.includes('#ig-dock .pd2-fd-wait{margin:0;font-size:var(--t-body);color:var(--color-quiet)}'));
});
test('f1343 (2) the deal\'s own details stay fillable; a Viewer gets no button', () => {
  const items = blanks(3).concat([{ key: 'value', label: 'Value', open: true, kind: 'kt' }, { key: 'ndaDir', label: 'Who keeps it secret', open: true, kind: 'nda' }]);
  const h = draw(items, 'open');
  assert.match(h, /3 to fill in · after the negotiation/);
  assert.match(h, /data-pd-fill-key="value"/); assert.match(h, /data-pd-fill-key="ndaDir"/);
  assert.doesNotMatch(h, /data-pd-fill-key="b0"/);
  assert.doesNotMatch(draw(items, 'open', false), /data-pd-fill-key/, 'a Viewer: the rows, no Fill in');
});
test('f1343 (3) settled, or held for another reason: the list as before', () => {
  const h = draw(blanks(8), '');
  assert.match(h, /8 to fill in/); assert.doesNotMatch(h, /after the negotiation/);
  assert.match(h, /data-pd-fill-key="b0"/); assert.match(h, /and 2 more on the paper/);
  assert.doesNotMatch(draw(blanks(2), 'theirs'), /after the negotiation/, 'their paper is not ours to fill: not this line');
});
test('f1343 (4) the words are in both books', () => {
  for (const k of ['pd2_dx_after_one', 'pd2_dx_after_other', 'pd2_dx_after_w']) assert.equal((I18N.match(new RegExp('\\n\\s+' + k + ':', 'g')) || []).length, 2, k);
});
