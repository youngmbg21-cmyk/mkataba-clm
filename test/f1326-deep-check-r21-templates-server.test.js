'use strict';
/* f1326 — DEEP CHECK ROUND 21: NEW AGREEMENT AND TEMPLATES, ON THE SERVER (found 30 Nov 2026, auto pilot). Each test
   here failed on the code the round started from (origin/main); the round's fixes turn them green.
   R21-1 the converter (POST /api/templates/upload) keeps the original file "for reprocessing" — but no record names
         it, so the admin's clean-up of unused files deletes it while its template stands; it is stored past the
         storage ceiling every other door keeps; and its failure note promises a retry "from the template's page"
         that no screen has.
   R21-2 a contract made from a company standard keeps its form open after the first signature: a save may still
         change the form's answers (the server freezes the wording, not the answers it is drawn from), and the
         other side's form keeps autosaving on their link.
   R21-3 a contract made from a company standard takes the next number without asking whether a record already
         answers to it — and the save then writes over that record.
   R21-4 a contract made from a private stream's template is filed outside that stream: "Skip" sends no stream and
         the route falls back to the category's stream, and any other stream may be named.
   R21-5 a template may be filed (made, converted or moved) into a private stream that does not name the person —
         it vanishes from them at once, and they are told nothing. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const zlib = require('node:zlib');
const path = require('node:path');
const H = require('./helpers');

/* the smallest Word file: a zip (stored, no compression) holding word/document.xml */
function docxOf(paras) {
  const xml = '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
    + paras.map(p => `<w:p><w:r><w:t>${p}</w:t></w:r></w:p>`).join('') + '</w:body></w:document>';
  const name = Buffer.from('word/document.xml'), data = Buffer.from(xml);
  const crc = typeof zlib.crc32 === 'function' ? zlib.crc32(data) : 0;
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0, 8);
  local.writeUInt32LE(crc >>> 0, 14); local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0, 10); central.writeUInt32LE(crc >>> 0, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(name.length, 28); central.writeUInt32LE(0, 42);
  const body = Buffer.concat([local, name, data]);
  const eocd = Buffer.alloc(22); eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(1, 8); eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(46 + name.length, 12); eocd.writeUInt32LE(body.length, 16);
  return Buffer.concat([body, central, name, eocd]);
}
const DOCX = 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,'
  + docxOf(['SUPPLY AGREEMENT', 'This agreement is made between [INSERT NAME] and the Company.', 'Payment is due within thirty days.']).toString('base64');
/* the model answers with nothing usable: the draft is kept with its failure note and the original file */
const NOTHING = () => [{ type: 'tool_use', id: 'tu_conv', name: 'propose_template', input: { blocks: [], fields: [] } }];

async function publishedTemplate(client, { name = 'Supply standard R21', folder = null, category = 'other' } = {}) {
  const t = await client.json('/api/templates', { method: 'POST', body: { name, category, folder } });
  const det = await client.json('/api/templates/' + t.template.id);
  const vid = det.versions[0].id;
  await client.json(`/api/templates/${t.template.id}/versions/${vid}`, { method: 'PUT', body: {
    blocks: [{ orderIndex: 0, blockType: 'heading', content: 'SUPPLY AGREEMENT' },
      { orderIndex: 1, blockType: 'fixed_text', content: 'The Buyer is {{buyer_name}}.' },
      { orderIndex: 2, blockType: 'signature_block', content: 'Company' }],
    fields: [{ fieldKey: 'buyer_name', label: 'Buyer name', fieldType: 'short_text' }] } });
  const p = await client.raw(`/api/templates/${t.template.id}/versions/${vid}/publish`, { method: 'POST', body: {} });
  assert.equal(p.status, 200, p.text);
  return t.template.id;
}

describe('f1326 round 21: the converter\'s original', () => {
  let ai, h, W;
  before(async () => {
    ai = await H.startScriptedAi(); ai.script(...Array(10).fill(NOTHING));
    h = await H.startHati({ ANTHROPIC_BASE_URL: ai.base });
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); await ai.stop(); });

  test('R21-1a the original stays on the server while its template stands — the clean-up of unused files spares it', async () => {
    const r = await W.admin.json('/api/templates/upload', { method: 'POST', body: { fileName: 'supply.docx', dataUrl: DOCX } });
    assert.equal(r.converted, false, 'the scripted model answered nothing usable');
    assert.ok(r.fileId, 'the original is stored');
    const orphans = await W.admin.json('/api/files/orphans');
    assert.ok(!orphans.orphans.some(f => f.id === r.fileId), 'a template\'s original is not an unused file');
    await W.admin.json('/api/files/orphans', { method: 'DELETE' });
    const still = await W.admin.raw('/api/files/' + r.fileId);
    assert.equal(still.status, 200, 'the original the template keeps is still there after the clean-up');
  });

  test('R21-1b the failure note promises no door that does not exist', async () => {
    const r = await W.admin.json('/api/templates/upload', { method: 'POST', body: { fileName: 'supply2.docx', dataUrl: DOCX } });
    assert.ok(r.errorNote, 'the failure is said');
    assert.doesNotMatch(r.errorNote, /from the template.s page/i, 'no screen re-runs a conversion from the template\'s page');
  });
});

describe('f1326 round 21: the converter keeps the storage ceiling', () => {
  let ai, h, W;
  before(async () => {
    ai = await H.startScriptedAi(); ai.script(...Array(4).fill(NOTHING));
    h = await H.startHati({ ANTHROPIC_BASE_URL: ai.base, STORAGE_MAX_MB: '0.0005' });
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); await ai.stop(); });

  test('R21-1c a converted document past the storage ceiling is refused, as every other file is', async () => {
    const r = await W.admin.raw('/api/templates/upload', { method: 'POST', body: { fileName: 'big.docx', dataUrl: DOCX } });
    assert.equal(r.status, 413, 'storage is full — said, not stored (got ' + r.status + ')');
  });
});

describe('f1326 round 21: a contract made from a company standard', () => {
  let h, W;
  before(async () => {
    h = await H.startHati();
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); });

  test('R21-2a after the first signature the form\'s answers are frozen with the wording', async () => {
    const tid = await publishedTemplate(W.admin, { name: 'Frozen form R21', category: 'procurement' });
    const made = await W.admin.json(`/api/templates/${tid}/contracts`, { method: 'POST', body: { folder: 'proc', counterparty: 'Kalimo Sugar' } });
    const c = made.contract;
    /* one party has signed (planted, as the signing route leaves it) */
    await H.plantContract(h, null, { ...c, templateForm: { ...c.templateForm, values: { ...c.templateForm.values, buyer_name: 'Kalimo Sugar Ltd' } },
      signatures: [{ name: 'Wanjiru Otieno', party: 'counterparty', at: new Date().toISOString(), method: 'link' }] });
    const now = await W.admin.json('/api/contracts/' + c.id);
    const stored = now.contract || now;
    const next = { ...stored, templateForm: { ...stored.templateForm, values: { ...stored.templateForm.values, buyer_name: 'Someone Else Ltd' } } };
    const put = await W.admin.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: next, baseVersion: stored._v } });
    assert.equal(put.status, 409, 'the answers the paper is drawn from cannot move once one party has signed (got ' + put.status + ')');
  });

  test('R21-2b once one party has signed, the other side\'s form on their link takes no more answers', async () => {
    const tid = await publishedTemplate(W.admin, { name: 'Their form R21', category: 'procurement' });
    const made = await W.admin.json(`/api/templates/${tid}/contracts`, { method: 'POST', body: { folder: 'proc', counterparty: 'Kalimo Sugar', value: 100000 } });
    const id = made.contract.id;
    await H.nameASigner(W.admin, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
    const full = await W.admin.json('/api/contracts/' + id); delete full._v;
    const share = await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { v: 1, kind: 'hati-share', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(), docHash: 'x', purpose: 'sign',
        contract: { id: full.id, name: full.name, counterparty: '', value: 0, valueType: 'none', fields: {}, templateForm: full.templateForm,
          branding: full.branding, redlineText: full.redlineText, format: 'rich' } },
      channel: 'email', recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, expiryDays: 30 } });
    const ok = await W.admin.raw(`/api/shares/${share.token}/template-values`, { method: 'POST', body: { values: { buyer_name: 'Kalimo Sugar Ltd' } } });
    assert.equal(ok.status, 200, 'before anyone signs, their answers save');
    const stored = await W.admin.json('/api/contracts/' + id); delete stored._v;
    await H.plantContract(h, null, { ...stored, signatures: [{ name: 'Amina Otieno', party: 'internal', at: new Date().toISOString(), method: 'session-authenticated' }] });
    const late = await W.admin.raw(`/api/shares/${share.token}/template-values`, { method: 'POST', body: { values: { buyer_name: 'Someone Else Ltd' } } });
    assert.equal(late.status, 409, 'after a signature the blanks are what was signed (got ' + late.status + ')');
  });

  test('R21-3 a contract made from a template never takes a number a record already answers to', async () => {
    const tid = await publishedTemplate(W.admin, { name: 'Numbered R21', category: 'procurement' });
    const sqlite = require('node:sqlite');
    const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    let uid; try { const r = d.prepare("SELECT json FROM settings WHERE key='uid'").get(); uid = Number(r && JSON.parse(r.json)) || 100; } finally { d.close(); }
    const taken = 'MK-' + (uid + 1);
    await H.plantContract(h, null, { ...H.fixtureContract(taken, 'An earlier contract R21', 'Nandi Dairy', H.FOLDER_A, 0, 'Draft', '') });
    const made = await W.admin.json(`/api/templates/${tid}/contracts`, { method: 'POST', body: { folder: 'proc', counterparty: 'Kalimo Sugar' } });
    assert.notEqual(made.contract.id, taken, 'the new contract takes a free number');
    const earlier = await W.admin.json('/api/contracts/' + taken);
    assert.equal((earlier.contract || earlier).name, 'An earlier contract R21', 'the earlier contract is untouched');
  });
});

describe('f1326 round 21: a private stream\'s templates', () => {
  let h, W, tid;
  before(async () => {
    h = await H.startHati();
    W = await H.seedWorkspace(h, { approvalRules: [] });
    tid = await publishedTemplate(W.admin, { name: 'Sales standard R21', folder: 'sales', category: 'other' });
    const r = await W.admin.raw('/api/private-streams/sales', { method: 'PUT', body: { on: true, ids: [String(W.users.unrestricted.id)] } });
    assert.equal(r.status, 200, r.text);
  });
  after(async () => { await h.stop(); });

  test('R21-4a "Skip" files the contract in the template\'s own stream, never the category\'s', async () => {
    const made = await W.unrestricted.json(`/api/templates/${tid}/contracts`, { method: 'POST', body: {} });
    assert.equal(made.contract.folder, 'sales', 'the private template\'s contract stays in its stream');
  });

  test('R21-4b a private stream\'s template does not make a contract in another stream', async () => {
    const r = await W.unrestricted.raw(`/api/templates/${tid}/contracts`, { method: 'POST', body: { folder: 'proc' } });
    assert.ok(r.status >= 400, 'its wording is not carried out of the private stream (got ' + r.status + ')');
  });

  test('R21-5 a template is not filed into a private stream that does not name the person', async () => {
    const r = await W.admin.raw('/api/templates', { method: 'POST', body: { name: 'Lost R21', category: 'other', folder: 'sales' } });
    assert.ok(r.status >= 400, 'refused, with its reason (got ' + r.status + ')');
    const mine = await W.admin.json('/api/templates', { method: 'POST', body: { name: 'Mine R21', category: 'other', folder: 'proc' } });
    const mv = await W.admin.raw('/api/templates/' + mine.template.id, { method: 'PATCH', body: { folder: 'sales' } });
    assert.ok(mv.status >= 400, 'moving one there is refused too (got ' + mv.status + ')');
  });
});
