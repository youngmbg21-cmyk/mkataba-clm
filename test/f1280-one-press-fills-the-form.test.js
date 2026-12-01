/* f1280 — ONE PRESS FILLS THE FORM (owner's pick "The Legora + Stripe way", 28 Nov 2026: "Merge them into one press").
   ============================================================
   The New agreement sheet had two ways in: the arrow (or Enter) read the sentence without AI, and a green "Let Jambo
   fill the form" asked Jambo. Now there is one press. The words are matched at once (the free reading, as before),
   then Jambo reads the same sentence and fills ONLY what is still empty; every detail he fills quotes the words it was
   read from, in violet beside the free reading's green. While he reads, a line under the box and the waiting rows say
   so; a failure leaves the match and says why in one grey line; with no Jambo the panel says the words were read
   without AI. Jambo spends only on the press that asked (caDraftRun), never on a sheet opened again.

   Red at the parent: the green press stood, no quote travelled, nothing filled the gaps on the arrow. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');

const R = path.join(__dirname, '..');
const SRC = f => fs.readFileSync(path.join(R, f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const WZ = strip(SRC('js/wizard.js')), CA = strip(SRC('js/copilotacts.js')), CSS = SRC('index.html'), I18N = SRC('js/i18n.js');
const BOOKS = (() => {
  const en = {}, sv = {};
  for (const m of I18N.matchAll(/^\s+([a-z][a-z0-9_]*): (['"])((?:(?!\2)[^\\]|\\.)*)\2,?\s*$/gm)){
    if (!(m[1] in en)) en[m[1]] = m[3]; else if (!(m[1] in sv)) sv[m[1]] = m[3];
  }
  return { en, sv };
})();
const between = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, 'missing: ' + a); const j = s.indexOf(b, i + a.length); return s.slice(i, j < 0 ? undefined : j); };

describe('f1280 (1) one press on the sheet', () => {
  test('the green "Let Jambo fill the form" is gone; a line under the box says his work', () => {
    const ask = between(WZ, 'const naAskHtml=()=>', 'const naReadRows=');
    assert.doesNotMatch(ask, /id="dr-read"/);
    assert.doesNotMatch(ask, /na_words_fill|na_ask_noai/);
    assert.match(ask, /<p class="na-jb-say" id="na-jb-say" hidden><\/p>/);
    for (const k of ['na_words_fill', 'na_words_fill_rest', 'na_ask_noai', 'na_words_cost']) for (const l of ['en', 'sv']) assert.ok(!(k in BOOKS[l]), k + ' ' + l);
  });
  test('Jambo fills only on the press that asked', () => {
    assert.match(WZ, /if\(one && o\.jamboFill && asked && paper==='ours'\) naJamboFill\(\);/);
    const run = between(CA, 'async function caDraftRun(a){', '\nfunction caDraftOneExchange');
    assert.match(run, /a\.fillNow = true;[\s\S]*caDraftForm\(a\)[\s\S]*a\.fillNow = false;/);
    assert.match(between(CA, 'function caDraftForm(a){', '\nfunction caDraftAgain'), /jamboFill: a\.fillNow === true/);
    assert.doesNotMatch(CA.replace(run, ''), /fillNow = true/, 'no other door sets it');
  });
  test('he writes only into a box still empty, for the paper asked about, and a late answer is dropped', () => {
    const fn = between(WZ, 'async function naJamboFill(){', '\n  }\n');
    assert.match(fn, /window\.api\('ai\/draft','POST'/, 'the module api, not the sheet\'s form handle');
    assert.match(fn, /if\(v&&!drawnWith&&!\(b\.tagName==='INPUT'&&b\.type!=='date'&&v==='0'\)&&v!==f\.val\) return;/, 'an answered box keeps its answer (a dropdown still on the choice it was drawn with is not an answer: re-pointed 1 Dec 2026)');
    assert.match(fn, /const here=\(\)=>tok===naJb\.tok&&document\.body\.contains\(root\);/);
    assert.match(fn, /if\(!here\(\)\) return;/);
    assert.match(fn, /if\(sel&&!\(sel\.kind===kOf\(c\)&&String\(sel\.id\)===String\(c\.id\)\)\)/, 'the reader moved papers: nothing written');
    assert.match(fn, /if\(!ready\)\{ naJb\.state=''; return; \}/, 'no Jambo, no call');
    assert.match(fn, /i18t\('na_jb_failed'/, 'a failure is said');
  });
  test('every detail he fills shows the words it came from, in violet; waiting rows say so', () => {
    assert.match(WZ, /const naFactOf=k=>naFactFor\(k\)\|\|\(naJb\.facts\[k\]\?Object\.assign\(\{ jb:true \}, naJb\.facts\[k\]\):null\);/, 'the free reading first');
    assert.match(WZ, /html=naQuoteHtml\(f\.quote, f\.jb\)/);
    assert.match(WZ, /class="na-q1\$\{jb\?' is-jb':''\}"/);
    assert.match(WZ, /const wait=naJb\.state==='reading'&&!v&&box&&box\.tagName!=='SELECT'&&\(need\|\|later\);/);
    assert.match(CSS, /\.na-q1\.is-jb mark\{background:var\(--st-violet-bg\)\}/);
    assert.match(CSS, /\.na6-said mark\.is-jb\{background:var\(--st-violet-bg\)\}/);
  });
  test('the panel: a ring, "N of M ready", his share of what was read, and no AI said where none', () => {
    const five = between(WZ, 'function naSheetFive(){', '\nfunction naTheirsNow');
    assert.match(five, /ring:all\?Math\.round\(100\*done\/all\):0, ringBare:true/);
    assert.match(five, /i18t\('na6_read_n_jb'/);
    assert.match(five, /noai=i18t\('na_jb_noai'\)/);
    assert.match(SRC('js/components.js'), /\$\{o\.ringBare \? '' : `<b>\$\{pct\}%<\/b>`\}/);
  });
  test('the new words, in both books', () => {
    for (const k of ['na_jb_reading', 'na_jb_reading_s', 'na_jb_wait_ph', 'na_jb_type_ph', 'na_jb_badge', 'na_jb_none', 'na_jb_failed', 'na_jb_noai', 'na6_read_n_jb', 'na6_read_jb_wait'])
      for (const l of ['en', 'sv']) assert.ok(BOOKS[l][k], k + ' ' + l);
    assert.match(BOOKS.en.na_jb_failed, /\{why\}/);
    assert.doesNotMatch(BOOKS.en.jov5_na_s, /without AI/);
  });
});

describe('f1280 (2) the route carries the words each answer was read from', () => {
  let ai, h, W;
  before(async () => {
    ai = await startScriptedAi();
    h = await startHati({ ANTHROPIC_BASE_URL: ai.base });
    W = await seedWorkspace(h);
  });
  after(async () => { await h.stop(); await ai.stop(); });
  const CANDS = [{ id: 'RM', name: 'Raw Material Supply', blurb: 'supply', fields: [
    { key: 'counterparty', label: 'Counterparty', type: 'party' }, { key: 'material', label: 'Material supplied', type: 'text' }] }];
  const tool = input => [{ type: 'tool_use', id: 'tu_1', name: 'draft_from_sentence', input }];
  test('a quote is kept only where it is the sentence\'s own words, as typed', async () => {
    ai.reset();
    ai.script(tool({ templateId: 'RM', why: 'fits', fields: [
      { key: 'counterparty', value: 'Nandi Dairy', quote: 'nandi dairy' },
      { key: 'material', value: 'Fresh milk', quote: 'dairy products of every kind' }] }));
    const r = await W.admin.json('/api/ai/draft', { method: 'POST', body: { sentence: 'Supply of fresh milk from Nandi Dairy', candidates: CANDS } });
    assert.deepEqual(r.fields, [{ key: 'counterparty', value: 'Nandi Dairy', quote: 'Nandi Dairy' }, { key: 'material', value: 'Fresh milk', quote: '' }]);
  });
});
