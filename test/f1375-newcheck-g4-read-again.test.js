'use strict';
/* f1375 — NEW-CHANGES CHECK G4 (1 Dec 2026): Read again (#1156) and Read again through the plan (#1157).
   Each part was red on origin/main 1a7ddae11.
   (1) G4-1 Medium: Read again promised "Jambo reads the whole contract afresh: the summary …" (pd2_ra_s) but asked the
       arrival reading without `fresh`, and the brief — the one reading with a cache per wording — came back as it was.
   (2) G4-2 Small: the Read again card (pd2AgainOn) stayed for the sitting after a read had landed by any other door, so
       the Plan tab kept offering "Read it again" over an answered read instead of the plan's answers.
   (3) G4-3 Small: after a Read again the read line still said "Jambo read the paper once on arrival".
   (4) G4-4 Small: c.readPlan had two writers (readPlanSet and #1157's readPlanClear) against the map's "writer readPlanSet
       only"; Read without a plan now takes it away through readPlanSet.
   (5) G4-5 Small: Read again greyed while a read ran with no reason given (a dead link wearing a live one's clothes). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = rel => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' exists'); let d = 0;
  for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++){ if (src[k] === '{') d++; else if (src[k] === '}'){ d--; if (!d) return src.slice(i, k + 1); } } return ''; };
const PD = read('js/paperdesk.js'), BD = read('js/views/breakdown.js');

test('f1375 (1) G4-1: a Read again asks every reading afresh, the brief too (fresh)', async () => {
  const calls = [], c = { id: 'MK-1', triage: { at: '2026-11-30T10:00:00Z' } };
  const ctx = { _ro: new Map(), calls, c, Promise, setInterval: () => 0, clearInterval: () => {}, i18t: k => k, toast: () => {},
    getContract: () => c, stkOf: () => ({ plan: [] }), stkRun: async () => { ctx.runs = (ctx.runs || 0) + 1; }, readOnceRepaint: () => {} };
  ctx.window = { mayActOn: () => true, triageAndPaint: (x, o) => { calls.push(o); return Promise.resolve(); } };
  vm.createContext(ctx);
  vm.runInContext(fn(BD, 'readOnce') + '; this.readOnce = readOnce;', ctx);
  await ctx.readOnce(c, { again: true });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].again, true);
  assert.equal(calls[0].fresh, true, 'the brief is forced, not handed back from its cache');
  assert.equal(ctx.runs, 1, 'the clause read runs too');
  /* and a read that is not a Read again forces nothing (no second payment for the same wording) */
  calls.length = 0; await ctx.readOnce(c);
  assert.ok(!calls[0].fresh);
});

test('f1375 (2) G4-2: the Read again card lapses once any read lands', () => {
  const i = PD.indexOf('const _pd2Again'), j = PD.indexOf('function pd2PlanTabOn(');
  assert.ok(i >= 0 && j > i);
  const c = { id: 'MK-2', triage: { at: 'A' } }; let bd = { at: 'B' };
  const ctx = { getContract: () => c, pd2PlanMay: () => true, pd2ReadDone: () => true, pdSetTab: () => {}, String };
  ctx.window = { stkOf: () => bd };
  vm.createContext(ctx);
  vm.runInContext(PD.slice(i, j) + '; this.on = pd2AgainOn; this.open = pd2AgainOpen;', ctx);
  assert.equal(ctx.open('MK-2'), true);
  assert.equal(ctx.on(c), true, 'the card stands while the read it was asked over stands');
  c.triage = { at: 'A2' }; bd = { at: 'B2' };
  assert.equal(ctx.on(c), false, 'a read landed (by this card or any other door): the card is gone');
});

test('f1375 (3) G4-3: after a Read again the read line says so, never "once on arrival"', () => {
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(fn(PD, 'pd2ReadSayKey') + '; this.k = pd2ReadSayKey;', ctx);
  assert.equal(ctx.k({ triage: { at: 'x', again: true } }, { read: true }), 'pd2_read_again_asked');
  assert.equal(ctx.k({ triage: { at: 'x', agreed: true } }, { read: true }), 'pd2_read_agreed');
  assert.equal(ctx.k({ triage: { at: 'x' } }, { read: true }), 'pd2_read_once');
  assert.equal(ctx.k({}, { read: false }), 'pd2_read_not');
  assert.match(fn(PD, 'pd2CardHtml'), /const sayRead = _pdT\(pd2ReadSayKey\(c, R\)\);/);
  assert.match(fn(PD, 'pd2DrawnFaceOf'), /T\(pd2ReadSayKey\(c, \{ read: true \}\)\)/);
  /* the press reaches the stamp: triageAndPaint hands `again` to triageRun, which keeps it on c.triage */
  assert.match(read('js/views/contract.js'), /triageRun\(c,\{ fresh:!!\(opts&&opts\.fresh\), agreed:!!\(opts&&opts\.agreed\), again, onStep/);
  assert.match(fn(read('js/triage.js'), 'triageRun'), /else if \(opts\.again\) t\.again = true;/);
  const I = read('js/i18n.js');
  assert.equal((I.match(/\n {4}pd2_read_again_asked:/g) || []).length, 2, 'both books');
});

test('f1375 (4) G4-4: c.readPlan has ONE writer, readPlanSet; Read without a plan goes through it', () => {
  const all = ['js/views/breakdown.js', 'js/paperdesk.js'].concat(fs.readdirSync(path.join(__dirname, '..', 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f))
    .concat(fs.readdirSync(path.join(__dirname, '..', 'js/views')).filter(f => f.endsWith('.js')).map(f => 'js/views/' + f));
  const hits = [...new Set(all)].reduce((n, f) => n + (read(f).replace(/\/\*[\s\S]*?\*\//g, '').match(/\.readPlan\s*=(?!=)/g) || []).length, 0);
  assert.equal(hits, 1, 'one assignment to c.readPlan in the browser code');
  const ctx = { logs: [], saved: 0 }; ctx.logAudit = (c, k, w) => ctx.logs.push(w); ctx.persist = () => { ctx.saved++; }; ctx.nowISO = () => 'now';
  vm.createContext(ctx);
  vm.runInContext(fn(BD, 'readPlanSet') + fn(BD, 'readPlanClear') + '; this.set = readPlanSet; this.clear = readPlanClear;', ctx);
  const c = { readPlan: { items: ['a'] } };
  assert.equal(ctx.clear(c), true); assert.equal(c.readPlan, null);
  assert.deepEqual(ctx.logs, ['Read without a plan']); assert.equal(ctx.saved, 1);
  assert.equal(ctx.clear(c), true, 'nothing to take away: nothing written'); assert.equal(ctx.saved, 1);
  assert.equal(ctx.set(c, null), false, 'an empty plan is still refused');
  assert.equal(ctx.set(c, { items: ['x'] }), true); assert.deepEqual([...c.readPlan.items], ['x']);
});

test('f1375 (5) G4-5: Read again grey while a read runs says why', () => {
  const ctx = { pd2Sealed: () => false, _pdE: s => String(s), _pdT: k => k };
  ctx.window = { readOnce(){}, readOnceBusy: () => true, mayActOn: () => true };
  vm.createContext(ctx);
  vm.runInContext(fn(PD, 'pd2ReadAgainHtml') + '; this.h = pd2ReadAgainHtml;', ctx);
  const h = ctx.h({ id: 'MK-5' }, { read: true });
  assert.match(h, / disabled/);
  assert.match(h, /title="bd_reading"/, 'the reason on the grey link');
});
