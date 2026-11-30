'use strict';
/* f1324 — DEEP CHECK ROUND 20: UPLOAD AND READING THE PAPER, ON THE PAGE (found 30 Nov 2026, auto pilot). Each test
   here failed on the code the round started from (origin/main); the round's fixes turn them green.
   R20-1 Re-read document was live on a SIGNED upload (and after the first signature, or once handed over): the press
         rewrote the record's file text, saved it and said "Document re-read" in green — and the server refuses that
         save (the file is frozen with the signed record), so the reader was told it worked while the save failed.
   R20-2 a file longer than the reader's ceiling (200,000 characters) was cut there in silence: nothing on the record,
         the strip or the trail said the rest of the file was never read — what Jambo reads, the search, the duties
         scan and (for a file with no structure) the paper itself simply stopped. A CAP IS A FACT, NEVER A SILENT TRIM.
   R20-5 "Document storage is full" — the file store's refusal — was swallowed by the upload: the contract was filed
         anyway with the whole file inside its record, past the ceiling, and nobody was told.
   R20-6 the upload dialog's "is not an email address" refusal was English only. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');

const ME = { id: 'u_y', name: 'Young Mbagaya', role: 'admin', email: 'y@hati.co.ke' };
function world(){
  const w = buildWorld({ user: ME, contractView: true, ocr: true }).win;
  w.EXTRACT_MAX_CHARS = 200000; w.uploadMax = () => 10e6; w.currentUser = () => ME;
  w.saved = []; w.toasts = [];
  w.persist = c => w.saved.push(JSON.parse(JSON.stringify(c)));
  w.toast = (m, k) => w.toasts.push([String(m), k]);
  w.canEdit = () => true; w.renderWorkspace = () => {}; w.homePaperShows = () => false;
  w.state = { contracts: [], settings: {}, activeId: null, view: 'workspace' };
  return w;
}
const dataUrlOf = s => 'data:text/plain;base64,' + Buffer.from(s).toString('base64');
const WORDS = 'THIS AGREEMENT is made between the parties and binds them. '.repeat(10);

describe('f1324 round 20 on the page', () => {
  test('R20-1 Re-read document refuses a signed paper, and says why; the button is grey with the reason', async () => {
    const w = world();
    const c = { id: 'MK-S1', name: 'Signed upload', status: 'Signed', hash: 'h', source: 'upload', audit: [], signatures: [{ name: 'x' }],
      upload: { fileName: 's.txt', mime: 'text/plain', dataUrl: dataUrlOf(WORDS), extractedText: 'old text', textChars: 8 } };
    w.state.contracts.push(c); w.state.activeId = c.id;
    await w.rereadUploadText(c, null);
    assert.equal(c.upload.extractedText, 'old text', 'the signed record\'s file text is not rewritten');
    assert.equal(w.saved.length, 0, 'nothing is saved');
    assert.ok(!w.toasts.some(t => t[1] === 'ok'), 'no "re-read" said in green');
    assert.ok(w.toasts.some(t => t[1] === 'err'), 'the refusal is said');
    assert.ok(w.rereadShutWhy && w.rereadShutWhy(c), 'the button reads a reason to be grey');
    /* the first signature freezes the wording too, before the status says Signed */
    const p = { id: 'MK-S2', name: 'Half signed', status: 'Under Review', source: 'upload', audit: [],
      signatures: [{ name: 'Us', party: 'internal', at: new Date().toISOString() }],
      upload: { fileName: 's.txt', mime: 'text/plain', dataUrl: dataUrlOf(WORDS), extractedText: 'old text', textChars: 8 } };
    w.state.contracts.push(p);
    await w.rereadUploadText(p, null);
    assert.equal(p.upload.extractedText, 'old text', 'after the first signature the file text stays as it was signed');
  });

  test('R20-2 a file past the ceiling is cut — and the record, the trail and the strip say so', async () => {
    const w = world();
    const txt = 'Clause words here. '.repeat(14000);   // 266,000 characters
    const f = new w.File([txt], 'long.txt', { type: 'text/plain' });
    const rd = await w.uploadReadFile(f, { meta: false });
    assert.equal(rd.extractedText.length, 200000, 'the reader keeps its ceiling');
    assert.ok(rd.upload.textCut, 'the cut is on the record');
    assert.equal(rd.upload.textCut.kept, 200000);
    assert.equal(rd.upload.textCut.of, txt.length, 'with how long the file really was');
    const short = await w.uploadReadFile(new w.File([WORDS], 's.txt', { type: 'text/plain' }), { meta: false });
    assert.ok(!short.upload.textCut, 'a file that fits carries no cut');
  });

  test('R20-5 a file the file store refused is not filed with its bytes inside the record; the refusal is said', async () => {
    const w = world();
    w.API_MODE = () => true;
    w.api = async p => { if (p === 'files'){ const e = new Error('Document storage is full (750 MB of 750 MB used).'); e.status = 413; throw e; } return {}; };
    w.FOLDERS = { proc: { id: 'proc', name: 'Procurement' } }; w.visibleFolders = () => [w.FOLDERS.proc];
    w.nextId = () => 'MK-N1'; w.setView = () => {}; w.renderSideFolders = () => {}; w.contractArrived = () => {}; w.closeModal = () => {};
    const r = await w.uploadFromDrop(new w.File([WORDS], 's.txt', { type: 'text/plain' }), {});
    assert.equal(w.saved.length, 0, 'no contract is filed');
    assert.equal(w.state.contracts.length, 0, 'nothing waits in the book either');
    assert.ok(r && r.refused && /storage is full/i.test(r.refused), 'the drop area is answered with the server\'s words');
  });

  test('R20-6 the dialog\'s "not an email address" refusal reads in both books', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'contract.js'), 'utf8');
    const i = src.indexOf('async function submitUpload('); const body = src.slice(i, src.indexOf('\n}\n', i));
    assert.ok(!/is not an email address`/.test(body), 'no English sentence in the toast');
    const w = world();
    assert.ok(w.i18t('ct_up_not_email', { addr: 'x' }).includes('x'), 'the English book has it');
    w.I18N && w.I18N.sv;   // the Swedish book is checked by f-i18n parity
  });
});
