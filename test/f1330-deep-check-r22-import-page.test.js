'use strict';
/* f1330 — DEEP CHECK ROUND 22: IMPORT AND REQUESTS, ON THE PAGE (found 30 Nov 2026, auto pilot). Each test here failed
   on the code the round started from (origin/main ca0b2730b); the round's fixes turn them green.
   R22-1 Import read files through its own copy of the reader, not the upload's: a Word file that cannot be opened was
         filed as a contract with nothing read (the upload refuses it in words), text that is not text (binary under a
         text label) was stored, and Word markup was read as accepted with no line on the trail saying so.
   R22-2 Import swallowed the file store's no (round 20's R20-5, in Import's door): the contract was built with the
         bytes inside its record, so "Document storage is full" became a refused save while the row said "saved".
   R22-3 Import filed into a stream the importer may not open (the type's guess, a manifest's stream, the "corp"
         fall-back — and a stream the workspace does not have threw an English JavaScript error on the row): the save
         is refused, the row says "saved", and a contract that is not on file stands on the page. migBuildAndSave
         also kept its own copy of the stream rule beside migFolderFor, which says it is the one reading.
   R22-7 (page half) a request was marked drafted before the draft was saved on the server.
   R22-8 Import rewrote the file's name — hyphens dropped ("Non-Disclosure" → "Non Disclosure"), even a name typed in
         the manifest — while the waiting row, and every other door, keep it.
   R22-9 Import's batch sentences (the rows' notes and the toasts) were English only, and three confirmations printed
         nothing (a bare toast prints nothing). */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const MIG = R('js/views/migration.js');
const CORE = R('js/core.js');
const IK = R('js/views/intake.js');
const fn = (src, n) => { let i = src.indexOf('\nfunction ' + n + '('); if (i < 0) i = src.indexOf('\nasync function ' + n + '('); return i < 0 ? '' : src.slice(i, src.indexOf('\n}', i) + 2); };
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');

function stage(o){
  const opt = o || {};
  const M = { defaults: { folder: 'auto', status: 'Draft' } , ...(opt.M || {}) };
  const saved = [];
  const ctx = {
    migState: () => M, API_MODE: () => !!opt.api, api: opt.api || (async () => ({})),
    FOLDERS: opt.FOLDERS || { proc: { id: 'proc', name: 'Procurement' }, corp: { id: 'corp', name: 'Corporate' }, mfg: { id: 'mfg', name: 'Manufacturing' } },
    visibleFolders: () => Object.values(opt.visible || opt.FOLDERS || { proc: { id: 'proc' }, corp: { id: 'corp' }, mfg: { id: 'mfg' } }),
    folderFromType: t => (/lease/i.test(String(t || '')) ? 'mfg' : null),
    todayStr: () => '30 Nov 2026', fmtDT: () => 'x', nowISO: () => '2026-11-30T10:00:00.000Z', nextId: () => 'MK-900',
    isOcrText: () => false, uploadCutLine: () => '', migNeedsReview: () => true, migPeriodAt: () => '', migFind: () => null, migAmountAt: () => null,
    ocrProvenanceLine: () => '', trackedNote: t => `Word markup accepted: ${t.ins} insertions, ${t.del} deletions.`,
    i18t: (k, v) => k + (v ? ' ' + JSON.stringify(v) : ''), state: { contracts: [] }, persist: c => saved.push(c),
    console,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fn(CORE, 'fileTitleOf') + fn(MIG, 'migFolderFor') + fn(MIG, 'migBuildAndSave') + '\nthis.api_ = { migFolderFor, migBuildAndSave };', ctx);
  return { ctx, M, saved, api: ctx.api_ };
}
const FILE = name => ({ name, size: 2048 });
const baseCtx = (name, extra) => ({ file: FILE(name), mime: 'application/pdf', dataUrl: 'data:application/pdf;base64,JVBERi0=', manifest: null, meta: null,
  upload: { fileName: name, fileHash: 'h' }, ocr: null, textSource: 'pdf-text', readable: false, extractedText: '', batch: 'B-1', u: { name: 'Amina' }, ...(extra || {}) });

describe('f1330 round 22 on the page: Import', () => {
  test('R22-1 Import asks the upload reader\'s questions: a Word file that cannot be read is refused, text that is not text is dropped, markup is said', () => {
    const loop = strip(fn(MIG, 'migProcessFiles'));
    assert.ok(/extractWordText\(/.test(loop), 'a Word file is read by the reader that refuses a damaged one');
    assert.ok(/looksLikeText\(/.test(loop), 'text that is not text is never stored');
    assert.ok(/ct_up_word_fail/.test(loop), 'a Word file that cannot be read is refused in the upload\'s words');
    const build = strip(fn(MIG, 'migBuildAndSave'));
    assert.ok(/trackedNote\(/.test(build), 'the trail says Word markup was read as accepted');
  });

  test('R22-1b the markup line reaches the trail', async () => {
    const { api } = stage();
    const c = await api.migBuildAndSave(baseCtx('a.docx', { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      wordTracked: { ins: 2, del: 1 } }));
    assert.ok(c.audit.some(a => /markup/i.test(a.detail || '')), JSON.stringify(c.audit));
  });

  test('R22-2 the file store\'s no is said, and nothing is filed', async () => {
    const { api, saved, ctx } = stage({ api: async (p) => { if (p === 'files') { const e = new Error('Document storage is full'); e.status = 413; throw e; } return {}; } });
    let threw = null;
    try { await api.migBuildAndSave(baseCtx('a.pdf')); } catch (e) { threw = e; }
    assert.ok(threw, 'the build refuses');
    assert.match(String(threw && threw.message), /ct_up_store_fail/, 'in the upload\'s own words, with the server\'s');
    assert.equal(saved.length, 0, 'nothing saved');
    assert.equal(ctx.state.contracts.length, 0, 'nothing stands on the page');
  });

  test('R22-3 Import files only into a stream the importer may open, and one the workspace has', async () => {
    const { api } = stage({ visible: { proc: { id: 'proc' } } });
    assert.equal(api.migFolderFor(null, { contractType: 'Equipment lease' }), 'proc', 'the type\'s guess (mfg) is not theirs: their own stream');
    assert.equal(api.migFolderFor({ folder: 'mfg' }, null), 'proc', 'nor a manifest\'s stream they cannot open');
    const c = await api.migBuildAndSave(baseCtx('lease.pdf', { meta: { contractType: 'Equipment lease' } }));
    assert.equal(c.folder, 'proc', 'the build files by the one reading');
    const s2 = stage({ FOLDERS: { proc: { id: 'proc', name: 'Procurement' } }, visible: { proc: { id: 'proc' } } });
    const c2 = await s2.api.migBuildAndSave(baseCtx('x.pdf'));
    assert.equal(c2.folder, 'proc', 'a workspace with no "corp" stream files where it can, never throws');
  });

  test('R22-8 the name comes off the file by the one reader, and a name typed in the manifest is kept as typed', async () => {
    const { api } = stage();
    const c = await api.migBuildAndSave(baseCtx('Non-Disclosure_Agreement.pdf'));
    assert.equal(c.name, 'Non-Disclosure Agreement');
    const m = await api.migBuildAndSave(baseCtx('x.pdf', { manifest: { name: 'Acme-Beta Supply — 2024' } }));
    assert.equal(m.name, 'Acme-Beta Supply — 2024');
  });

  test('R22-9 the batch speaks both languages, and every confirmation is said', () => {
    const loop = strip(fn(MIG, 'migProcessFiles') + fn(MIG, 'migResolveDuplicate'));
    for (const en of ['empty file', 'Capped at', 'identical to', 'possible match', 'reading the scan', 'importing…', 'imported anyway', 'left out', 'no readable text', 'Batch ${batch}'])
      assert.ok(!loop.includes(en), 'no English sentence in the batch: "' + en + '"');
    const sheet = strip(fn(MIG, 'migExportSheet') + fn(MIG, 'migImportSheet') + fn(MIG, 'migLoadManifest'));
    for (const en of ['Review sheet exported', 'Sheet imported', 'Manifest loaded', 'That CSV has no data rows'])
      assert.ok(!sheet.includes(en), 'no English sentence: "' + en + '"');
    assert.ok(!/toast\([^;]*,\s*[a-z.]+\s*\?\s*'(warn|err)'\s*:\s*undefined\s*\)/.test(sheet), 'no confirmation passes undefined (a bare toast prints nothing)');
    assert.ok(!/toast\(`[^`]*`\);/.test(sheet), 'no bare toast');
  });
});

describe('f1330 round 22 on the page: Requests', () => {
  test('R22-7 a request is marked drafted only once its draft is on the server', () => {
    const body = strip(fn(IK, 'intakeClaimDraft'));
    const flush = body.indexOf('flushSaves('), patch = body.indexOf("'PATCH'");
    assert.ok(flush > 0 && flush < patch, 'the save lands before the request names it');
  });
});
