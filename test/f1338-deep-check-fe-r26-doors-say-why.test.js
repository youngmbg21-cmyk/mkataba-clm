/* DEEP CHECK ROUND 26 — FRESH EYES (separate reviewer, 30 Nov 2026). Run: node --test test/f1338-deep-check-fe-r26-doors-say-why.test.js
   THE PROMISES: Fill in waits while a change is open, never runs on their paper or on signed wording, and SAYS WHY with
   the way forward on every door; what Fill in keeps is really kept, and an answer on the paper counts everywhere.
   FE-1 THE FAULT: two doors call pd2FillStart straight — the Clauses tab's Preamble "Fill it in" and the walk-through's
     "Fill in N blanks" — and pd2FillStart answers a held paper with a bare `false`. So on a paper with a change open, on
     their paper or on signed wording, the press did nothing and said nothing (a dead button wearing a live one's
     clothes). Every other door goes through pdFillGo, which says why and opens the way forward.
   FE-2 THE FAULT: the phone's Details page draws a company standard's box as a live input on a form that takes no answer
     (tplFormLocked: a negotiated, signed or sealed paper) — tplFormCommit refuses it, so what the reader typed vanished
     with nothing said — and it showed the form's own value, blank where Fill in had answered the box on the paper. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fnBody = (src, name) => { const i = src.search(new RegExp('(async )?function ' + name + '\\(')); if (i < 0) return ''; return src.slice(i, src.indexOf('\n}', i) + 2); };
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('FE-1 every Fill in door goes through pdFillGo: nobody calls pd2FillStart but the door and the press on a space', () => {
  const walk = d => fs.readdirSync(path.join(__dirname, '..', d), { withFileTypes: true })
    .flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : /\.js$/.test(e.name) ? [d + '/' + e.name] : []);
  const files = walk('js');
  const PD = R('js/paperdesk.js');
  const allowed = strip(fnBody(PD, 'pdFillGo')) + strip(fnBody(PD, 'pd2FillFromPress'));
  const nAllowed = (allowed.match(/pd2FillStart\(/g) || []).length;
  let n = 0; const where = [];
  for (const f of files) {
    const s = strip(R(f)).replace(/function pd2FillStart\(/g, '');
    const k = (s.match(/pd2FillStart\(/g) || []).length; n += k; if (k) where.push(f + ' ×' + k);
  }
  assert.equal(n, nAllowed, `a door calls pd2FillStart straight and so says nothing when Fill in waits (${where.join(', ')})`);
});

test('FE-2 the phone draws a locked form\'s box as its answer, never a live input, and reads the paper\'s answer', () => {
  const MC = R('js/mobile-contract.js');
  const ctx = { mEsc: s => String(s == null ? '' : s), i18t: k => k, i18tn: k => k,
    tplFormInputHtml: (f, v, i) => `<input data-tplf="${i}" value="${v == null ? '' : v}" style="x">`,
    tplFormLocked: c => !!(c && c.changes && c.changes.length) };
  /* the real reader of the form as the paper answers it */
  const tf = R('js/templateform.js');
  vm.createContext(ctx); ctx.window = ctx;
  vm.runInContext(fnBody(tf, 'templateFormAnswered'), ctx);
  vm.runInContext(fnBody(MC, 'mDetBoxHtml'), ctx);
  const form = { fields: [{ fieldKey: 'client_name', label: 'Client name', fieldType: 'short_text', required: true }], values: {} };
  const locked = { templateForm: form, changes: [{ id: 'x' }], fills: { p1: { 'f:client_name~0': 'Brava Africa Ltd' } } };
  const out = ctx.mDetBoxHtml(locked, { kind: 'tplf', key: 'client_name', open: false }, new Map());
  assert.ok(!/data-tplf/.test(out), 'a box the form refuses is not drawn as a live input: ' + out);
  assert.match(out, /Brava Africa Ltd/, 'the answer Fill in kept on the paper is the one shown');
  const open = { templateForm: form, changes: [] };
  assert.match(ctx.mDetBoxHtml(open, { kind: 'tplf', key: 'client_name', open: true }, new Map()), /data-tplf="0"/, 'an open form still takes the answer');
  /* the old "complete the details" page draws the same box: the same rule */
  const CT = R('js/views/contract.js');
  const ctx2 = { esc: s => String(s == null ? '' : s), i18t: k => k, tplFormInputHtml: ctx.tplFormInputHtml, tplFormLocked: ctx.tplFormLocked };
  vm.createContext(ctx2); ctx2.window = ctx2;
  vm.runInContext(fnBody(tf, 'templateFormAnswered'), ctx2);
  vm.runInContext(fnBody(CT, 'cdBoxHtml'), ctx2);
  const out2 = ctx2.cdBoxHtml(locked, { kind: 'tplf', key: 'client_name', open: false }, new Map());
  assert.ok(!/data-tplf/.test(out2), 'the details page draws no live box on a locked form: ' + out2);
  assert.match(out2, /Brava Africa Ltd/, 'and shows the paper\'s answer');
  /* an ES module publishes only through its closing Object.assign: the phone's bare read must find it */
  const TL = R('js/views/templatelib.js');
  assert.match(TL.slice(TL.lastIndexOf('Object.assign(window')), /\btplFormLocked\b/, 'tplFormLocked is published for the phone to read');
});
