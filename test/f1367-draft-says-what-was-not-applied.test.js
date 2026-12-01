'use strict';
/* f1367 — WHAT JAMBO DID NOT APPLY IS SAID (the in-house counsel test, 1 Dec 2026: "I asked for Kenyan law and a 30-day
   payment term; the draft silently had neither"; owner's pick "say what Jambo didn't apply").
   (1) POST /api/ai/draft asks the model for the parts of the sentence the chosen template has no box for, and returns
       only THEIR words (a substring of what they typed), at most DRAFT_NOT_APPLIED_MAX
   (2) the New agreement sheet says them on Jambo's own line, with any answer a box could not take
   (3) the older draft dialog says them on its card; both books carry the words; the Handbook says it
   AT THE PARENT every test here fails. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('f1367 (1) the route returns what was not applied, their words only', async () => {
  const srv = read('server/server.js');
  assert.match(srv, /const DRAFT_NOT_APPLIED_MAX = \d+;/);
  assert.match(srv, /not_applied: \{ type: 'array', maxItems: DRAFT_NOT_APPLIED_MAX/);
  const body = srv.slice(srv.indexOf("app.post('/api/ai/draft'"), srv.indexOf('Copilot: fill this contract'));
  const m = body.match(/const notApplied = \[\];[\s\S]*?\}\); *\n/);
  assert.ok(m, 'the route keeps a notApplied list');
  const run = (out, said, max, fields) => new Function('out', 'said', 'DRAFT_NOT_APPLIED_MAX', 'fields', m[0] + 'return notApplied;')(out, said, max, fields || []);
  const said = 'NDA with Acme, governed by Kenyan law, 30-day payment terms';
  assert.deepEqual(run({ not_applied: ['governed by kenyan law', 'a cap of 1M', 'Governed by Kenyan law', '30-day payment terms'] }, said, 6),
    ['governed by Kenyan law', '30-day payment terms'], 'their spelling, no paraphrase, no repeat');
  assert.deepEqual(run({}, said, 6), []);
  assert.deepEqual(run({ not_applied: ['NDA with Acme', '30-day payment terms'] }, said, 6, [{ key: 'party', value: 'Acme', quote: 'NDA with Acme' }]), ['30-day payment terms'],
    'words a filled box was read from are never also "not applied" (fresh-eyes review)');
  assert.deepEqual(run({ not_applied: ['NDA with Acme'] }, said, 6, [{ key: 'party', value: 'Acme', quote: 'Acme' }]), ['NDA with Acme'],
    'a short quote never hides a longer phrase that was not applied (second review)');
  assert.match(body, /res\.json\(\{ templateId: chosen\.id,[^\n]*notApplied/);
});

test('f1367 (2) the New agreement sheet says it on Jambo\'s line, with what a box could not take', () => {
  const wz = read('js/wizard.js');
  const fn = wz.slice(wz.indexOf('async function naJamboFill'), wz.indexOf('a needed box filled while typing'));
  assert.match(fn, /r\.notApplied/);
  assert.match(fn, /return void refused\.push\(k\)/);
  assert.match(fn, /if\(!b\) return void refused\.push\(k\);/, 'an answer with no box drawn is said, never dropped');
  assert.ok(fn.indexOf("if(b.tagName==='SELECT'&&![...b.options]") < fn.indexOf('if(v&&!drawnWith'), 'a choice the dropdown does not offer is asked before "already answered"');
  assert.match(fn, /const drawnWith=b\.tagName==='SELECT'&&\(tplDef\?v===tplDef:b\.selectedIndex===0\);/, 'only the TEMPLATE\'s own default is "not answered" (a reading\'s answer is drawn selected too)');
  assert.match(wz, /const pick=\(kind,id,prefill\)=>\{[\s\S]{0,400}naJb\.notApplied=\[\];[\s\S]{0,120}say\.hidden=true/, 'another paper chosen: the line goes');
  assert.match(fn, /i18t\('na_jb_not_applied'/);
});

test('f1367 (3) the draft dialog says it; both books; the Handbook', () => {
  assert.match(read('js/draft.js'), /id="dr-not-applied"[\s\S]{0,200}na_jb_not_applied/);
  assert.match(read('js/draft.js'), /\(f\.type==='number'\|\|f\.type==='num'\)[\s\S]{0,200}left\.push\(\{ box:String\(f\.label\|\|f\.key\), v \}\); delete prefill\[f\.key\];/, 'the older dialog says what a box could not take, as the sheet does');
  assert.equal((read('js/i18n.js').match(/na_jb_not_applied:/g) || []).length, 2);
  assert.match(read('js/handbook.js'), /listed under the box as not applied/);
});
