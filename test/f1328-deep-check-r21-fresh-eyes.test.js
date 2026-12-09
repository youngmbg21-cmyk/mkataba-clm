/* f1328 — DEEP CHECK ROUND 21, FRESH EYES (a separate reviewer, 30 Nov 2026).
 *
 * New agreement and templates, looked at again by a helper that was not given round 21's findings.
 *
 *   R21-F1  The template converter is told "you ran out of room" by the provider and says nothing: a Word file
 *           whose conversion was cut short arrives as a draft missing its end, with no word that anything is
 *           missing. A cap is a fact, never a silent trim.
 *   R21-F2  Jambo's one fill route asks the model for the words each answer was read from and throws them away,
 *           so no screen can ever quote them ("each answer quotes its words"; the tool's own note says the sheet
 *           quotes them). Round 21 listed it "not proved" (nothing false is shown); fresh eyes count a paid-for,
 *           promised answer thrown away as the fault, and fix the route's half.
 *   R21-F3  On the phone, a Viewer is shown "New" on the contracts list, and its sheet sends them to "a computer"
 *           to draft, where they may not draft either (the desktop hides Draft for a Viewer).
 *   R21-F4  The Builder's "write the whole contract" drops what the server says about a Notebook document it was
 *           told to write from: one the reader may not see (`nbUnseen`), or one cut short (`notebook.cut`), so a
 *           section is filed as "from the Notebook" when the Notebook was never read.
 */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, seedWorkspace, startScriptedAi } = require('./helpers');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const FIX = f => fs.readFileSync(path.join(__dirname, '..', 'fixtures', f));
const docxUrl = buf => 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,' + buf.toString('base64');
/* one named function's body, comments stripped (the region, never the file) */
function fnRegion(src, name) {
  const at = src.search(new RegExp('(?:async\\s+)?function\\s+' + name + '\\s*\\('));
  assert.ok(at >= 0, name + ' exists');
  const open = at + src.slice(at).search(/\)\s*\{/) + src.slice(at).match(/\)\s*\{/)[0].length - 1;   // the body, past a default `= {}`
  let d = 0, i = open;
  for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}') { d--; if (!d) break; } }
  return src.slice(at, i + 1).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

describe('f1328 · the server half', () => {
  let h, w, ai;
  before(async () => {
    ai = await startScriptedAi();
    h = await startHati({ ANTHROPIC_BASE_URL: ai.base });
    w = await seedWorkspace(h);
  });
  after(async () => { await h.stop(); await ai.stop(); });

  test('R21-F1 · a conversion the provider cut short SAYS so — never a quiet draft missing its end', async () => {
    ai.reset();
    ai.script({ stopReason: 'max_tokens', content: [{ type: 'tool_use', id: 'tu_1', name: 'propose_template', input: {
      blocks: [{ order_index: 0, block_type: 'heading', content: 'BRAVA AFRICA LIMITED — ACCOUNT OPENING FORM' },
        { order_index: 1, block_type: 'fixed_text', content: 'Article 1. Application.' }],
      fields: [] } }] });
    const r = await w.admin.json('/api/templates/upload', { method: 'POST', body: {
      fileName: 'brut.docx', name: 'Brut cut', dataUrl: docxUrl(FIX('brut-account-opening.docx')) } });
    assert.equal(r.converted, true, 'what was read is kept');
    assert.match(String(r.notice || ''), /cut short|ran out of room/i, 'and the cut is said, where the reader looks');
    assert.equal(r.truncated, true, 'as a fact the screen can read');
  });

  test('R21-F2 · the fill route keeps the words each answer was read from, and only words that are really there', async () => {
    ai.reset();
    ai.script([{ type: 'tool_use', id: 'tu_2', name: 'fill_blanks', input: { fields: [
      { key: 'party_name', value: 'Ventura Capital AB', quote: 'Ventura Capital AB' },
      { key: 'start', value: '2027-03-01', quote: 'words nobody typed' },
    ] } }]);
    const r = await w.unrestricted.json('/api/ai/fill', { method: 'POST', body: {
      id: 'MK-1', text: '', said: 'It is with Ventura Capital AB, starting 1 March 2027',
      blanks: [{ key: 'party_name', asks: 'Their name' }, { key: 'start', asks: 'Start day', type: 'date' }] } });
    const by = Object.fromEntries(r.fields.map(f => [f.key, f]));
    assert.equal(by.party_name.quote, 'Ventura Capital AB', 'their own words travel beside the answer');
    assert.equal(by.start.quote, '', 'a "quote" that is not in what they said is dropped, never shown as theirs');
  });
});

describe('f1328 · the browser half', () => {
  /* R21-F2's browser half (drawing the quote under the box instead of "from your note") departs from the Details
     form's own drawing, so it waits for the owner; the route now carries the words for it. */

  test('R21-F3 · the phone draws no New for a Viewer, as the desktop draws no Draft', () => {
    const src = read('js/mobile-screens.js');
    const list = fnRegion(src, 'mContractsHtml');
    assert.match(list, /canEdit\(\)[\s\S]{0,200}data-m-act="new"|data-m-act="new"[\s\S]{0,40}\$\{[^}]*canEdit/,
      'the New button is drawn only for someone who may draft');
    const act = fnRegion(src, 'mScreenAct');
    assert.match(act, /k==='new'[^\n]*canEdit/, 'and the press itself asks, so a stale button cannot open the sheet');
  });

  test('R21-F4 · writing the whole contract says when its Notebook was not read, or was cut', () => {
    const src = read('js/views/templatebuilder.js');
    const wr = fnRegion(src, 'tbWholeWrite');
    assert.match(wr, /nbUnseen/, 'a Notebook document the reader may not see is said');
    assert.match(wr, /notebook[^;\n]*\.cut|nbCut/, 'and one cut short is said');
  });
});
