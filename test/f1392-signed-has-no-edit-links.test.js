/* f1392 — A SIGNED CONTRACT HAS NO EDITING LINKS (owner, 2 Dec 2026: "when a contract has been signed, there should be no
   links to editing the contract meaning links like the image attached should not be there" — the image: "Start
   redlining" under a clause on the Clauses tab). REVERSES "a dead button is grey with its reason" for these links:
   once any signature stands (negoWordingFrozen: executed, a signature, or handed over) they are NOT DRAWN.
     1 · the Clauses tab: the row's Start redlining (contract.js) and the finding cards' (breakdown.js)
     2 · the notes beside the paper: Redline on a risk, Draft on a point or a standard (signed by ONE side too)
     3 · the links line above Jambo's box: Redline and Fill in
     4 · Jambo's next-step chips, the Check against table, and Edit with Jambo on selected words
   WHO MUST NOT: anyone, once the wording is frozen — reading presses (Deep dive, Ask, Mark reviewed) stay.
   AT THE PARENT every check fails. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const fnOf = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return strip(src.slice(i, src.indexOf('\n}\n', i) + 2)); };

test('1 the Clauses tab draws no Start redlining once the wording is frozen', () => {
  const CT = R('js/views/contract.js'), BD = R('js/views/breakdown.js');
  assert.match(CT, /frozen = !!\(lc && typeof negoWordingFrozen === 'function' && negoWordingFrozen\(lc\)\)/);
  assert.match(CT, /if \(frozen \|\| !row \|\| !row\.contains\(x\)/, 'one left from before is taken away');
  assert.match(CT, /if \(row && !frozen && !row\.querySelector\('\[data-stk-redline\]'\)/);
  const reds = strip(BD).match(/data-stk-redline="/g) || [];
  const guarded = strip(BD).match(/\(typeof negoWordingFrozen === 'function' && negoWordingFrozen\(c\)\) \? '' : `<button type="button" class="stk-a is-go is-link" data-stk-redline=/g) || [];
  assert.equal(guarded.length, 2); assert.equal(reds.length, guarded.length, 'every Start redlining is guarded');
  assert.match(strip(BD), /\? \(typeof negoWordingFrozen === 'function' && negoWordingFrozen\(c\)\) \? '' : `<button type="button" class="stk-a is-go is-link" data-stk-fill=/, 'a blank\'s Fill it in too');
});

test('2 the notes beside the paper draw no Redline or Draft on a contract signed by one side', () => {
  const PD = strip(R('js/paperdesk.js'));
  assert.match(PD, /acts: `\$\{\(typeof negoWordingFrozen === 'function' && negoWordingFrozen\(c\)\) \? '' : `<button type="button" class="ui-link" data-pd2-go="redline"/);
  assert.equal((PD.match(/const may = \(typeof canEdit !== 'function' \|\| canEdit\(\)\) && !\(typeof negoWordingFrozen === 'function' && negoWordingFrozen\(c\)\);/g) || []).length, 3);
  assert.ok(!/const may = \(typeof canEdit !== 'function' \|\| canEdit\(\)\) && !\(typeof negoExecuted/.test(PD), 'executed alone let a half-signed contract through');
});

test('3 the links line drops Redline and Fill in on a signed contract', () => {
  const CO = R('js/components.js');
  assert.match(fnOf(CO, 'jamboWaysHere'), /&& !jamboWayGoneSigned\(d\)/);
  assert.match(CO, /const JB_WAYS_EDIT = new Set\(\['redline', 'fill'\]\);/);
  /* the reading itself, run: a frozen contract drops the two, keeps the rest */
  const body = fnOf(CO, 'jamboWayGoneSigned');
  const run = frozen => new Function('JB_WAYS_EDIT', 'jamboWayCid', 'window', body + '; return jamboWayGoneSigned;')(
    new Set(['redline', 'fill']), () => 'c1', { getContract: () => ({ id: 'c1' }), negoWordingFrozen: () => frozen });
  assert.equal(run(true)('redline'), true); assert.equal(run(true)('fill'), true);
  assert.equal(run(true)('history'), false); assert.equal(run(false)('redline'), false);
});

test('4 chips, the Check against table and the selection menu offer no edit once frozen', () => {
  const CA = R('js/copilotacts.js'), NG = R('js/views/negotiation.js');
  const ns = fnOf(CA, 'caNextSteps');
  assert.match(ns, /const frozen = executed \|\| !!\(typeof negoWordingFrozen === 'function' && negoWordingFrozen\(c\)\);/);
  assert.match(ns, /&& !\(frozen && CA_EDIT_STEPS\.has\(k\)\)\)/);
  assert.match(CA, /const CA_EDIT_STEPS = new Set\(\['redline', 'edit', 'fill'\]\);/);
  const ck = fnOf(CA, 'caCmdCheckHtml');
  assert.match(ck, /r\.status !== 'met' && r\.fix && !frozen \? `<button type="button" class="ca-cmd-go" data-ca-ck-red/);
  assert.match(ck, /gaps\.length && !frozen \? `<button type="button" class="ca-cmd-seen is-ink" data-ca-ck-draft>/);
  assert.match(fnOf(NG, 'rlPaperSelOffer'), /if \(!theirs && single && !\(typeof negoWordingFrozen === 'function' && negoWordingFrozen\(c\)\)\) acts\.push\(\{ id: 'edit'/);
});
