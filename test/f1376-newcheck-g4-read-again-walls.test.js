'use strict';
/* f1376 — NEW-CHANGES CHECK G4, FRESH REVIEWER (1 Dec 2026): Read again's walls where the read STARTS, not only where
   its press is drawn. Red on claude/newcheck-g4 c82ff094a.
   (1) pd2PlanRead (where every Plan-tab press lands, Read again's three included) read whatever it was handed: a press
       left on screen after the paper was signed, or after the reader was made a Viewer, still started a read (and
       "Read without a plan" still wrote c.readPlan on a signed record). It now asks pd2PlanMay first and says why.
   (2) readOnce {again} — the one read a Read again spends through — refused a Viewer but not a signed paper; it now
       refuses a Read again on a signed paper too (a first read of a signed upload, and a renewal's Decide, which goes
       through triageAndPaint, are untouched). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = rel => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' exists'); let d = 0;
  for (let k = src.indexOf('{', src.indexOf(')', i)); k < src.length; k++){ if (src[k] === '{') d++; else if (src[k] === '}'){ d--; if (!d) return src.slice(i, k + 1); } } return ''; };
const PD = read('js/paperdesk.js'), BD = read('js/views/breakdown.js');

function planReadCtx(c, may, sealed){
  const ctx = { toasts: [], reads: 0, clears: 0, _pd2Again: new Map([[String(c.id), 'x']]), _pdTab: 'dossier', String,
    getContract: () => c, pd2PlanMay: () => may, pd2Sealed: () => sealed, pd2AgainOn: () => true, _pdT: k => k,
    pdGlanceRepaint: () => {} };
  ctx.toast = (m, k) => ctx.toasts.push([m, k]);
  ctx.window = { stkRun: async () => { ctx.reads++; }, readOnce: async () => { ctx.reads++; }, readPlanClear: () => { ctx.clears++; } };
  vm.createContext(ctx);
  vm.runInContext('async ' + fn(PD, 'pd2PlanRead') + '; this.run = pd2PlanRead;', ctx);
  return ctx;
}

test('f1376 (1) a Plan-tab press on a paper signed meanwhile reads nothing, writes no plan, and says why', async () => {
  const c = { id: 'MK-1', readPlan: { items: ['a'] } };
  const ctx = planReadCtx(c, false, true);
  await ctx.run('MK-1', { again: true, noPlan: true });
  assert.equal(ctx.reads, 0, 'no read on a signed paper');
  assert.equal(ctx.clears, 0, 'no plan taken away on a signed record');
  assert.deepEqual(ctx.toasts, [['ro_signed_no_again', 'warn']]);
});

test('f1376 (1b) the same press by someone made a Viewer meanwhile: nothing read, the Viewer told', async () => {
  const c = { id: 'MK-2' };
  const ctx = planReadCtx(c, false, false);
  await ctx.run('MK-2', { again: true });
  assert.equal(ctx.reads, 0);
  assert.deepEqual(ctx.toasts, [['viewer_reads_only', 'warn']]);
  /* and the press still reads where it may */
  const ok = planReadCtx(c, true, false); await ok.run('MK-2', { again: true });
  assert.equal(ok.reads, 1); assert.equal(ok.toasts.length, 0);
});

test('f1376 (2) readOnce refuses a Read again on a signed paper; a first read of a signed upload still reads', async () => {
  const calls = [], c = { id: 'MK-3', triage: { at: '2026-11-30T10:00:00Z' } };
  const ctx = { _ro: new Map(), Promise, setInterval: () => 0, clearInterval: () => {}, i18t: k => k, toasts: [],
    getContract: () => c, stkOf: () => ({ plan: [] }), stkRun: async () => {}, readOnceRepaint: () => {} };
  ctx.toast = (m, k) => ctx.toasts.push([m, k]);
  ctx.window = { mayActOn: () => true, pd2Sealed: () => true, triageAndPaint: (x, o) => { calls.push(o); return Promise.resolve(); } };
  vm.createContext(ctx);
  vm.runInContext(fn(BD, 'readOnce') + '; this.readOnce = readOnce;', ctx);
  assert.equal(await ctx.readOnce(c, { again: true }), null);
  assert.equal(calls.length, 0, 'nothing spent');
  assert.deepEqual(ctx.toasts, [['ro_signed_no_again', 'warn']]);
  delete c.triage; await ctx.readOnce(c);
  assert.equal(calls.length, 1, 'the arrival read of a signed upload is untouched');
});

test('f1376 (3) the refusal is worded in both books', () => {
  const I = read('js/i18n.js');
  assert.equal((I.match(/\n {4}ro_signed_no_again:/g) || []).length, 2);
});
