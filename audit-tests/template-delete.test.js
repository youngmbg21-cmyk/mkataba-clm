/* TEMPLATE DELETION — TWO FACTS, PROVED (owner's audit question, 8 Dec 2026). No app code is changed here; these tests
   only describe what HaTi does today, so they fail the day any of it changes.

   HaTi keeps templates in TWO places, and each has its own way to delete:
     LIBRARY  — the company standards (tables templates · template_versions · template_blocks · template_fields),
                deleted by DELETE /api/templates/:id (the template page's Delete).
     LIST     — the drafting templates saved from a contract or brought in (appSettings.customTemplates), deleted by
                saving the list without it: PUT /api/settings/templates (the Templates page's Delete).

   QUESTION 1 — can a deleted template be restored?
   QUESTION 2 — do contracts already drafted from it stay intact?

   Each world drafts three contracts from the template: a plain draft, one with its blanks filled in, and one SIGNED and
   sealed (planted straight into the database, as the suite's other signed fixtures are, with a seal this test computes
   by the server's own formula and the server's own seal check then confirms). */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const sha = s => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
const ADMIN = { email: 'admin@example.co.ke', password: 'adminpassword1' };
const ORG = 'Highland Corporate Ltd';
const fnOf = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' is missing');
  let d = 0; for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } return ''; };
const routeOf = (src, head) => { const i = src.indexOf(head); assert.ok(i >= 0, head + ' is missing');
  let d = 0; for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } return ''; };

/* ---- the database, read beside the running server (read-only) ---- */
const dbOf = h => new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'), { readOnly: true });
const countRows = (h, sql, ...args) => { const d = dbOf(h); try { return d.prepare(sql).get(...args).n; } finally { d.close(); } };
/* every table, every row, any column whose text holds `needle` — where a trash, an undo copy or a trail line would
   have to live. Returns { table: rows } for the tables that hold it. */
function whereItLives(h, needle) {
  const d = dbOf(h); const out = {};
  try {
    for (const { name } of d.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all()) {
      const cols = d.prepare(`PRAGMA table_info("${name}")`).all().map(c => c.name);
      if (!cols.length) continue;
      const where = cols.map(c => `CAST("${c}" AS TEXT) LIKE ?`).join(' OR ');
      const n = d.prepare(`SELECT COUNT(*) n FROM "${name}" WHERE ${where}`).get(...cols.map(() => '%' + needle + '%')).n;
      if (n) out[name] = n;
    }
  } finally { d.close(); }
  return out;
}

/* ---- a signed, sealed contract, sealed by the server's own formula (srvSealString, seal v2) ---- */
function sealIt(c, text) {
  const at = '2026-11-02T10:00:00.000Z';
  c.status = 'Signed';
  c.signatures = [
    { id: 'sg-cp', party: 'counterparty', name: 'Grace Njeri', title: 'Director', at, form: 'typed' },
    { id: 'sg-us', party: 'internal', name: 'Amina Otieno', title: 'Director', at, form: 'typed' }];
  c.execution = { at, method: 'session-authenticated', consent: true, by: 'HaTi', sealedBy: 'server', firstParty: ORG,
    format: 'text', hashMode: 'text', textHash: sha(text) };
  c.signedAt = at; c.sealVersion = 2;
  const base = { id: c.id, firstParty: ORG, counterparty: c.counterparty, value: c.value, valueType: c.valueType,
    content: 'text:' + sha(text), signedAt: at,
    sigs: c.signatures.map(s => ({ name: s.name || '', at: s.at || '', form: s.form || s.method || '', imageHash: s.imageHash || '' })) };
  c.hash = sha(JSON.stringify(base));
  return c;
}
/* the server's own seal check (srvSealRecordOk) is sent to a reader without money rights as _sealRecordOk */
const sealOk = async (W, id) => (await W.novalues.json('/api/contracts/' + id))._sealRecordOk;
const clean = c => { const x = { ...c }; delete x._v; delete x._sealRecordOk; delete x._valuesHidden; delete x._tpl; return x; };

/* ---- everything a person does with a contract, asked of each one ---- */
async function contractStillWorks(W, id, was, name) {
  const g = await W.admin.raw('/api/contracts/' + id);
  assert.equal(g.status, 200, id + ': opening it');
  const now = clean(g.json);
  assert.deepEqual(now, was, id + ': the stored record (text, blanks, status, seal, history) is byte for byte the same');
  const csv = await W.admin.raw('/api/export/contracts.csv');
  assert.equal(csv.status, 200, 'the spreadsheet export');
  assert.ok(csv.text.includes(id), id + ': in the exported spreadsheet');
  const s = await W.admin.raw('/api/shares', { method: 'POST', body: {
    payload: { kind: 'hati-share', contract: { id, name: was.name }, org: 'Highland' }, channel: 'link', recipient: { name: 'Someone' } } });
  assert.equal(s.status, 200, id + ': a link can still be made (' + JSON.stringify(s.json) + ')');
  const q = await W.admin.json('/api/hati-search?q=' + encodeURIComponent(name));
  const hits = JSON.stringify(q);
  assert.ok(hits.includes(id), id + ': found by searching its name');
  /* making a link writes a "Shared" line on the contract's own history — the one change, and the expected one */
  const after = clean(await W.admin.json('/api/contracts/' + id));
  assert.equal(after.audit.length, was.audit.length + 1);
  assert.equal(after.audit[after.audit.length - 1].action, 'Shared');
  assert.deepEqual(after.audit.slice(0, -1), was.audit, id + ': the earlier history untouched');
  for (const k of ['redlineText', 'templateForm', 'fields', 'status', 'hash', 'execution', 'signatures', 'libraryTemplateId', 'templateId'])
    assert.deepEqual(after[k], was[k], id + ': ' + k);
  return after;
}

/* ================================================================ THE LIBRARY ROUTE */
describe('LIBRARY — DELETE /api/templates/:id (company standards)', () => {
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });

  async function makeTemplate(name) {
    const t = (await W.admin.json('/api/templates', { method: 'POST', body: { name, description: 'audit', category: 'sales' } })).template;
    const v = (await W.admin.json('/api/templates/' + t.id)).versions[0];
    const put = await W.admin.raw(`/api/templates/${t.id}/versions/${v.id}`, { method: 'PUT', body: {
      blocks: [
        { orderIndex: 0, blockType: 'heading', content: 'Supply terms' },
        { orderIndex: 1, blockType: 'field_group', content: 'Buyer: {{buyer_name}} · Terms: {{payment_terms}}' },
        { orderIndex: 2, blockType: 'fixed_text', content: 'Article 1. Invoices are payable within thirty (30) days.' },
        { orderIndex: 3, blockType: 'signature_block', content: 'Director' }],
      fields: [
        { fieldKey: 'buyer_name', label: 'Buyer name', fieldType: 'short_text' },
        { fieldKey: 'payment_terms', label: 'Payment terms', fieldType: 'short_text' }] } });
    assert.equal(put.status, 200, JSON.stringify(put.json));
    const pub = await W.admin.raw(`/api/templates/${t.id}/versions/${v.id}/publish`, { method: 'POST', body: { changeNote: 'v1' } });
    assert.equal(pub.status, 200, JSON.stringify(pub.json));
    return { id: t.id, vId: v.id };
  }
  const tableCounts = (id, vId) => ({
    templates: countRows(h, 'SELECT COUNT(*) n FROM templates WHERE id=?', id),
    versions: countRows(h, 'SELECT COUNT(*) n FROM template_versions WHERE template_id=?', id),
    blocks: countRows(h, 'SELECT COUNT(*) n FROM template_blocks WHERE template_version_id=?', vId),
    fields: countRows(h, 'SELECT COUNT(*) n FROM template_fields WHERE template_version_id=?', vId) });

  test('Q1 — an UNUSED template is removed from the database for good: row, versions, blocks and fields, nothing kept but the trail line saying who deleted it', async () => {
    const t = await makeTemplate('Audit Unused Supply');
    assert.deepEqual(tableCounts(t.id, t.vId), { templates: 1, versions: 1, blocks: 4, fields: 2 });
    const del = await W.admin.raw('/api/templates/' + t.id, { method: 'DELETE' });
    assert.equal(del.status, 200);
    assert.deepEqual(tableCounts(t.id, t.vId), { templates: 0, versions: 0, blocks: 0, fields: 0 }, 'a HARD delete: every row gone');
    assert.deepEqual(whereItLives(h, t.id), { template_deletes: 1 }, 'its id is nowhere but its trail line: no trash, no undo copy');
    assert.deepEqual(whereItLives(h, 'Audit Unused Supply'), { template_deletes: 1 }, 'nor its name');
    const d = new Date().toISOString().slice(0, 10);
    const tr = await W.admin.raw(`/api/trail/export?from=${d}&to=${d}`);
    assert.match(tr.text, /"Amina Otieno","Template deleted","“Audit Unused Supply” · a company standard/, 'on the trail: who, what, when (the row\'s time)');
    // every way back is closed
    assert.equal((await W.admin.raw('/api/templates/' + t.id)).status, 404, 'opening it');
    assert.equal((await W.admin.raw(`/api/templates/${t.id}/versions/${t.vId}`)).status, 404, 'its version history');
    assert.equal((await W.admin.raw('/api/templates/' + t.id, { method: 'PATCH', body: { status: 'restore' } })).status, 404, 'Restore (the archive\'s way back)');
    const list = await W.admin.json('/api/templates');
    assert.ok(!JSON.stringify(list).includes(t.id), 'gone from the library list');
    assert.ok(!JSON.stringify(await W.admin.json('/api/hati-search?q=Audit%20Unused')).includes(t.id), 'gone from search');
    // and there is no trash or restore route at all
    const src = read('server/server.js');
    assert.doesNotMatch(src, /app\.(get|post|put|patch)\('\/api\/templates\/:id\/(restore|undelete|undo)'/);
    assert.doesNotMatch(src, /app\.get\('\/api\/templates\/(trash|deleted|recently-deleted)'/);
    assert.doesNotMatch(src, /CREATE TABLE IF NOT EXISTS (template_trash|deleted_templates)/);
  });

  test('Q1 — the soft way is ARCHIVE, not delete: archive then restore brings it back whole', async () => {
    const t = await makeTemplate('Audit Archive Supply');
    assert.equal((await W.admin.raw('/api/templates/' + t.id, { method: 'PATCH', body: { status: 'archived' } })).status, 200);
    const r = await W.admin.json('/api/templates/' + t.id, { method: 'PATCH', body: { status: 'restore' } });
    assert.equal(r.template.status, 'published');
    assert.deepEqual(tableCounts(t.id, t.vId), { templates: 1, versions: 1, blocks: 4, fields: 2 });
  });

  test('Q1 — a backup made BEFORE the delete brings it back, but only by putting the WHOLE workspace back to that moment', async () => {
    const t = await makeTemplate('Audit Backed Up Supply');
    const b = await W.admin.raw('/api/backups', { method: 'POST', body: {} });
    assert.equal(b.status, 200, JSON.stringify(b.json));
    assert.equal((await W.admin.raw('/api/templates/' + t.id, { method: 'DELETE' })).status, 200);
    const bdir = path.join(h.dataDir, 'backups');
    const file = fs.readdirSync(bdir).filter(f => /^hati-.*\.db$/.test(f)).sort().pop();
    assert.ok(file, 'a backup file exists');
    const fresh = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-tpl-restore-'));
    const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'restore-backup.js'), path.join(bdir, file), fresh], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const h2 = await H.startHati({ HATI_DATA: fresh });
    try {
      const c = h2.client('restored');
      await c.json('/api/login', { method: 'POST', body: ADMIN });
      const got = await c.raw('/api/templates/' + t.id);
      assert.equal(got.status, 200, 'the template is back in the restored copy');
      const v = await c.json(`/api/templates/${t.id}/versions/${t.vId}`);
      assert.equal(JSON.stringify(v).includes('Invoices are payable within thirty'), true, 'with its wording');
    } finally { await h2.stop(); }
  });

  test('Q2 — a contract that names its template only in its record (an older row, template_id empty) stops the delete too', async () => {
    const t = await makeTemplate('Audit Old Row Supply');
    const c = { ...H.FIXTURES[1], id: 'MK-OLD1', name: 'Audit old row contract', libraryTemplateId: t.id, libraryTemplateVersionId: t.vId, status: 'Draft' };
    await H.plantContract(h, null, c);   /* written as a row from before the column existed: template_id left empty */
    assert.equal(countRows(h, 'SELECT COUNT(*) n FROM contracts WHERE template_id IS NULL AND id=?', 'MK-OLD1'), 1);
    const before = clean(await W.admin.json('/api/contracts/MK-OLD1'));
    const del = await W.admin.raw('/api/templates/' + t.id, { method: 'DELETE' });
    assert.equal(del.status, 409, 'refused: a contract names it (audit finding, fixed 8 Dec 2026)');
    assert.match(del.json.error, /1 contract was created from “Audit Old Row Supply”/);
    assert.deepEqual(clean(await W.admin.json('/api/contracts/MK-OLD1')), before, 'the contract itself is unchanged and still opens');
    assert.deepEqual(tableCounts(t.id, t.vId), { templates: 1, versions: 1, blocks: 4, fields: 2 });
  });

  describe('Q2 — a template contracts were drafted from', () => {
    let t; const ids = {}; const was = {};
    before(async () => {
      t = await makeTemplate('Audit Used Supply');
      const mk = async (cp) => (await W.admin.json(`/api/templates/${t.id}/contracts`, { method: 'POST', body: { folder: H.FOLDER_A, counterparty: cp } })).contract.id;
      ids.draft = await mk('Draft Buyer Ltd');
      ids.filled = await mk('Filled Buyer Ltd');
      ids.signed = await mk('Signed Buyer Ltd');
      // filled: the blanks answered on the contract's own form
      { const f = await W.admin.json('/api/contracts/' + ids.filled); const v = f._v; delete f._v;
        f.templateForm.values = { ...f.templateForm.values, buyer_name: 'Filled Buyer Ltd', payment_terms: '45 days' };
        const p = await W.admin.raw('/api/contracts/' + ids.filled, { method: 'PUT', body: { contract: f, baseVersion: v } });
        assert.equal(p.status, 200, JSON.stringify(p.json)); }
      // signed and sealed
      { const f = await W.admin.json('/api/contracts/' + ids.signed); delete f._v; delete f._tpl;
        await H.plantContract(h, null, sealIt(f, 'Article 1. Invoices are payable within thirty (30) days.')); }
      for (const k of Object.keys(ids)) was[k] = clean(await W.admin.json('/api/contracts/' + ids[k]));
      assert.equal(was.signed.status, 'Signed');
      assert.equal(await sealOk(W, ids.signed), true, 'the seal verifies before anything is deleted');
      assert.equal(was.filled.templateForm.values.buyer_name, 'Filled Buyer Ltd');
      for (const k of Object.keys(ids)) assert.equal(was[k].libraryTemplateId, t.id, k + ' names its template');
    });

    test('the delete is REFUSED (409) while any contract came from it, and nothing is removed', async () => {
      const del = await W.admin.raw('/api/templates/' + t.id, { method: 'DELETE' });
      assert.equal(del.status, 409);
      assert.match(del.json.error, /3 contracts were created from “Audit Used Supply” — it can be archived, never deleted/);
      assert.deepEqual(tableCounts(t.id, t.vId), { templates: 1, versions: 1, blocks: 4, fields: 2 });
    });

    test('every contract still opens, exports, shares and is found, unchanged; the seal still verifies', async () => {
      for (const k of Object.keys(ids)) was[k] = await contractStillWorks(W, ids[k], was[k], was[k].name);
      assert.equal(await sealOk(W, ids.signed), true);
    });

    test('archiving it instead (the route\'s own advice) leaves every contract unchanged too', async () => {
      assert.equal((await W.admin.raw('/api/templates/' + t.id, { method: 'PATCH', body: { status: 'archived' } })).status, 200);
      for (const k of Object.keys(ids)) assert.deepEqual(clean(await W.admin.json('/api/contracts/' + ids[k])), was[k], k);
      assert.equal(await sealOk(W, ids.signed), true);
      // an archived template spawns nothing new — said, not silent
      const no = await W.admin.raw(`/api/templates/${t.id}/contracts`, { method: 'POST', body: {} });
      assert.equal(no.status, 409);
    });

    test('MADE FROM (owner, 8 Dec 2026) — a company standard\'s contract is told where it came from, and that the standard is now archived', async () => {
      const g = await W.admin.json('/api/contracts/' + ids.draft);
      assert.deepEqual(g._tpl, { kind: 'library', state: 'archived', now: 1 });
      assert.equal(g.templateForm.templateName, 'Audit Used Supply', 'the name the Dossier shows is the contract\'s own');
      assert.equal(g.templateForm.versionNumber, 1);
      assert.equal((await W.admin.raw('/api/templates/' + t.id, { method: 'PATCH', body: { status: 'restore' } })).status, 200);
      assert.deepEqual((await W.admin.json('/api/contracts/' + ids.draft))._tpl, { kind: 'library', state: 'live', now: 1 });
      // filed in a private stream the reader is not named in: told only that it is not one they can open — no version
      const pat = (await W.admin.json('/api/users', { method: 'POST', body: { name: 'Pat Named', email: 'pat@example.co.ke', role: 'legal', password: 'temporary-pass-1' } })).user;
      assert.equal((await W.admin.raw('/api/templates/' + t.id, { method: 'PATCH', body: { folder: H.FOLDER_B } })).status, 200);
      assert.equal((await W.admin.raw('/api/private-streams/' + H.FOLDER_B, { method: 'PUT', body: { on: true, ids: [pat.id] } })).status, 200);
      assert.deepEqual((await W.admin.json('/api/contracts/' + ids.draft))._tpl, { kind: 'library', state: 'hidden' });
      assert.equal((await W.admin.raw('/api/private-streams/' + H.FOLDER_B, { method: 'PUT', body: { on: false } })).status, 200);
      assert.equal((await W.admin.raw('/api/templates/' + t.id, { method: 'PATCH', body: { folder: H.FOLDER_A } })).status, 200);
      assert.deepEqual((await W.admin.json('/api/contracts/' + ids.draft))._tpl, { kind: 'library', state: 'live', now: 1 });
      assert.ok(read('server/server.js').includes("if (!tplVisibleTo(t, u)) return { kind: 'library', state: 'hidden' };"), 'a draft a non-manager may not open is hidden too');
      assert.equal((await W.admin.raw('/api/templates/' + t.id, { method: 'PATCH', body: { status: 'archived' } })).status, 200);
    });

    test('the guard counts contracts by the template_id column; deleting the drafts still leaves the signed one guarding it', async () => {
      assert.equal(countRows(h, 'SELECT COUNT(*) n FROM contracts WHERE template_id=?', t.id), 3);
      for (const k of ['draft', 'filled']) assert.equal((await W.admin.raw('/api/contracts/' + ids[k], { method: 'DELETE' })).status, 200, k);
      const del = await W.admin.raw('/api/templates/' + t.id, { method: 'DELETE' });
      assert.equal(del.status, 409, 'one signed contract is enough to keep the template');
      assert.match(del.json.error, /1 contract was created/);
    });
  });
});

/* ================================================================ THE LIST ROUTE */
describe('LIST — PUT /api/settings/templates (the drafting templates)', () => {
  let h, W;
  const TID = 'ct_audit_msa';
  const BODY = 'MASTER SERVICES AGREEMENT\n\n1. Services. The Supplier shall provide the services to {{client_name}}.\n\n2. Fees. Fees are payable within {{pay_days}} days.';
  const TPL = { id: TID, name: 'Audit Master Services', description: 'audit', folder: H.FOLDER_A, format: 'text', body: BODY,
    fields: [{ key: 'client_name', label: 'Client name' }, { key: 'pay_days', label: 'Payment days' }],
    version: 2, versionNote: 'Shorter fees clause',
    versions: [{ n: 1, at: '2026-10-01T09:00:00.000Z', by: 'Amina Otieno', note: 'Original', name: 'Audit Master Services', body: BODY + '\n\n3. Old clause.', format: 'text', fields: [] }] };
  const SPARE = { id: 'ct_audit_spare', name: 'Audit Spare Letter', folder: H.FOLDER_A, format: 'text', body: 'SPARE LETTER\n\n1. Terms.', fields: [],
    version: 2, versions: [{ n: 1, at: '2026-10-01T09:00:00.000Z', by: 'Amina Otieno', note: 'Original', name: 'Audit Spare Letter', body: 'Spare old clause.', format: 'text', fields: [] }] };
  const ids = { draft: 'MK-T1', filled: 'MK-T2', signed: 'MK-T3' };
  const was = {};
  const fromTemplate = (id, cp, text, fields) => ({
    id, name: 'Audit Master Services — ' + cp, counterparty: cp, folder: H.FOLDER_A, value: 1200000, valueType: 'estimated',
    status: 'Draft', template: null, source: 'template', format: 'text', redlineText: text, fields, versions: [], signatures: [],
    audit: [{ at: '2026-11-01T09:00:00.000Z', user: 'Amina Otieno', action: 'Created', detail: 'Created from custom template “Audit Master Services” v2' }],
    templateRef: TID, templateId: TID, templateName: 'Audit Master Services', templateVersion: 2, numbering: 'live' });

  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    const s = await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [TPL, SPARE] } });
    assert.equal(s.status, 200, JSON.stringify(s.json));
    const filledText = BODY.replace('{{client_name}}', 'Filled Client Ltd').replace('{{pay_days}}', '45');
    for (const [k, c] of [['draft', fromTemplate(ids.draft, 'Draft Client Ltd', BODY, {})],
      ['filled', fromTemplate(ids.filled, 'Filled Client Ltd', filledText, { client_name: 'Filled Client Ltd', pay_days: '45' })]]) {
      const p = await W.admin.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
      assert.equal(p.status, 200, k + ' ' + JSON.stringify(p.json));
    }
    await H.plantContract(h, null, sealIt(fromTemplate(ids.signed, 'Signed Client Ltd', filledText, { client_name: 'Signed Client Ltd' }), filledText));
    for (const k of Object.keys(ids)) was[k] = clean(await W.admin.json('/api/contracts/' + ids[k]));
    assert.equal(await sealOk(W, ids.signed), true, 'the seal verifies before anything is deleted');
  });
  after(async () => { await h.stop(); });

  const storedList = () => { const d = dbOf(h); try { const r = d.prepare("SELECT json FROM settings WHERE key='appSettings'").get();
    return (JSON.parse(r.json).customTemplates) || []; } finally { d.close(); } };

  const trailOf = async (c) => { const d = new Date().toISOString().slice(0, 10);
    const r = await c.raw(`/api/trail/export?from=${d}&to=${d}`); assert.equal(r.status, 200); return r.text; };

  test('Q2 — deleting a list template contracts were drafted from is REFUSED (409), on the server, and nothing is removed (owner, 8 Dec 2026)', async () => {
    const del = await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [SPARE] } });
    assert.equal(del.status, 409, 'refused: three contracts came from it');
    assert.match(del.json.error, /^3 contracts were created from “Audit Master Services” — it can be archived, never deleted/);
    assert.deepEqual(storedList().map(t => t.id), [TID, SPARE.id], 'the list is as it was');
    assert.ok(!(await trailOf(W.admin)).includes('Template deleted'), 'a refused delete writes no trail line');
  });

  test('Q1 — an unused list template is removed for good, its whole version history with it, and the delete is on the trail: who, when, which', async () => {
    const b = await W.admin.raw('/api/backups', { method: 'POST', body: {} });
    assert.equal(b.status, 200);
    const del = await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [TPL] } });
    assert.equal(del.status, 200);
    assert.deepEqual(storedList().map(t => t.id), [TID]);
    assert.deepEqual(whereItLives(h, SPARE.id), { template_deletes: 1 }, 'only its trail line names it: no trash, no undo copy');
    assert.deepEqual(whereItLives(h, 'Spare old clause.'), {}, 'version 1 of its history is gone from the database');
    const tr = await trailOf(W.admin);
    assert.match(tr, /"Amina Otieno","Template deleted","“Audit Spare Letter” · a drafting template · /);
  });

  test('Q1 — no way back on the server: the list read back no longer holds it, and there is no trash or restore route', async () => {
    const s = (await W.admin.json('/api/bootstrap')).settings;
    assert.ok(s && Array.isArray(s.customTemplates), 'the page reads its list here');
    assert.ok(!JSON.stringify(s).includes(SPARE.id), 'a reloaded page has nothing to send back');
    const src = read('server/server.js');
    assert.doesNotMatch(src, /app\.(get|post|put)\('\/api\/settings\/templates\/(restore|trash|undo)/);
    /* the page's Delete: refuses a used template before asking anything; asks "Delete template"; says "deleted" only once
       the server took it, in a toast that prints (a bare toast prints nothing) */
    const del = fnOf(read('js/views/library.js'), 'deleteTemplateGuarded');
    assert.match(del, /if\(u\.count\)\{ toast\(i18tn\('lb_tpl_in_use',u\.count,\{ name:t\.name \}\),'warn'\); return; \}/);
    assert.ok(del.indexOf("'lb_tpl_in_use'") > 0 && del.indexOf("'lb_tpl_in_use'") < del.indexOf('confirmDialog('), 'refused before the question');
    assert.match(del, /const done=await saveCustomTemplates\(customTemplates\(\)\.filter\(x=>x\.id!==tid\),\{ deleting:true \}\);/);
    assert.match(del, /if\(done===false\) return;\s*toast\(i18t\('lb_tpl_deleted',\{ name:t\.name \}\),'ok'\);/);
    assert.doesNotMatch(del, /undo|Undo/, 'no Undo is offered');
    for (const k of ['lb_tpl_in_use_one', 'lb_tpl_in_use_other', 'lb_tpl_deleted']) assert.equal((read('js/i18n.js').match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k + ' in both books');
  });

  test('Q1 — the one way back is the copy a page still holds from before: re-saving the old list puts it back whole', async () => {
    const back = await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [TPL, SPARE] } });
    assert.equal(back.status, 200);
    assert.equal(storedList()[1].versions.length, 1, 'versions ride inside the item, so they return with it');
    assert.equal((await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [TPL] } })).status, 200);
  });

  test('Q1 — the backup made before the delete holds it; restoring puts the whole workspace back to that moment', async () => {
    const bdir = path.join(h.dataDir, 'backups');
    const file = fs.readdirSync(bdir).filter(f => /^hati-.*\.db$/.test(f)).sort().pop();
    const fresh = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-tpl-restore-'));
    const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'restore-backup.js'), path.join(bdir, file), fresh], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const h2 = await H.startHati({ HATI_DATA: fresh });
    try {
      const c = h2.client('restored');
      await c.json('/api/login', { method: 'POST', body: ADMIN });
      const s = (await c.json('/api/bootstrap')).settings;
      assert.ok(JSON.stringify(s.customTemplates).includes('Spare old clause.'), 'the template and its version 1 are in the restored copy');
    } finally { await h2.stop(); }
  });

  test('ARCHIVE (owner, 8 Dec 2026) — a used list template is archived instead: kept whole, no new contract from it (server 409), restored as it was; no grant needed, a Viewer may not', async () => {
    const list = storedList();
    const i = list.findIndex(t => t.id === TID);
    const arch = list.map((t, k) => (k === i ? { ...t, archived: true, archivedAt: '2026-12-08T10:00:00.000Z', archivedBy: 'Amina Otieno' } : t));
    // an Editor WITHOUT the new-paper grant may archive (filing, like the company standard's archive)
    assert.equal((await W.unrestricted.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: arch } })).status, 200);
    const kept = storedList().find(t => t.id === TID);
    assert.equal(kept.archived, true);
    // stamped by the server, never as the page sent it
    assert.notEqual(kept.archivedAt, '2026-12-08T10:00:00.000Z', 'the day is the server\'s');
    assert.notEqual(kept.archivedBy, 'Amina Otieno', 'the name is the caller\'s, not the body\'s');
    assert.ok(kept.archivedBy && kept.archivedAt);
    // the other side's paper is stamped and trailed alike (it can be archived from the same buttons)
    assert.ok(read('server/server.js').includes("const t = kept[i]; if (!t || t.id == null || t.id === '') continue;"), 'no template skipped by the stamp');
    assert.equal(kept.body, TPL.body, 'its wording kept');
    assert.equal(kept.versions.length, 1, 'its versions kept');
    // a new contract from it is refused on the server
    const fresh = { ...fromTemplate('MK-T7', 'New Client Ltd', BODY, {}), audit: [] };
    const no = await W.admin.raw('/api/contracts/MK-T7', { method: 'PUT', body: { contract: fresh, baseVersion: 0 } });
    assert.equal(no.status, 409);
    assert.match(no.json.error, /“Audit Master Services” is archived — restore it/);
    // contracts already made from it still save
    const f = await W.admin.json('/api/contracts/' + ids.draft); const v = f._v; delete f._v;
    assert.equal((await W.admin.raw('/api/contracts/' + ids.draft, { method: 'PUT', body: { contract: f, baseVersion: v } })).status, 200);
    // a Viewer may not touch the list at all
    const vw = (await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vera Viewer', email: 'vera@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } })).user;
    const vera = h.client('vera');
    await vera.json('/api/login', { method: 'POST', body: { email: 'vera@example.co.ke', password: 'temporary-pass-1' } });
    await vera.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    assert.equal((await vera.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: list } })).status, 403);
    void vw;
    // restore: as it was
    assert.equal((await W.unrestricted.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: list } })).status, 200);
    assert.equal(storedList().find(t => t.id === TID).archived, undefined);
    // both acts are on the trail, said as themselves
    const tr = (await trailOf(W.admin)).split('\n');
    assert.ok(tr.some(r => /Template archived/.test(r) && /Audit Master Services/.test(r)), 'archive on the trail');
    assert.ok(tr.some(r => /Template restored/.test(r) && /Audit Master Services/.test(r)), 'restore on the trail');
    const yes = await W.admin.raw('/api/contracts/MK-T7', { method: 'PUT', body: { contract: fresh, baseVersion: 0 } });
    assert.equal(yes.status, 200, 'drafting from it works again');
    assert.equal((await W.admin.raw('/api/contracts/MK-T7', { method: 'DELETE' })).status, 200);
  });

  test('ARCHIVE on the page — the ⋯ menu offers Archive · Restore to a template manager; an archived template leaves every picker and refuses a draft; both books', () => {
    const lib = read('js/views/library.js');
    assert.match(lib, /function customTemplatesLive\(\)\{ return customTemplates\(\)\.filter\(t=>t&&t\.archived!==true\); \}/);
    const menu = fnOf(lib, 'tplRowMoreMenu');
    assert.ok(menu.includes("if(cp&&tplCanManage()) push('tm-arch',"), 'Archive · Restore only for a template manager');
    assert.ok(menu.includes("'tm-arch':   ()=>{ closeModal(); Promise.resolve(tplListArchiveSet(tid, !(cp&&cp.archived===true)))"));
    const set = fnOf(lib, 'tplListArchiveSet');
    assert.match(set, /const done=await saveCustomTemplates\(list\);\s*if\(done===false\) return false;\s*toast\(i18t\(on\?'lb_tpl_archived_done':'lb_tpl_restored_done'/);
    assert.match(fnOf(lib, 'createFromCustomTemplate'), /if\(t\.archived===true\)\{ toast\(i18t\('lb_tpl_archived_no_draft'/);
    // the NEW-LOOK page (the one people use): its verbs carry archived; Archive beside Draft from; archived = Restore (black), no Draft
    const verbs = fnOf(lib, 'tplPfVerbs');
    assert.ok(verbs.includes("archived:card.archived === true };"), 'the verbs read archived');
    assert.ok(verbs.includes("if (card.kind === 'cp' && mayMake && card.archived !== true) out.push({ k:'archive',"), 'Archive on the page');
    assert.ok(verbs.includes("(a.k === 'import' || a.k === 'restore') ? 'accent'"), 'Restore is the black button');
    assert.ok(verbs.includes("&& !(card.kind === 'cp' && card.archived === true)){"), 'no Draft from on an archived one');
    assert.ok(fnOf(lib, 'tplOverviewData').includes('archived:r.archived===true,'), 'the cards carry archived');
    assert.ok(fnOf(lib, 'tplOverviewData').includes('&&!c.archived&&c.used===0'), 'an archived one is not flagged unused');
    assert.ok(fnOf(lib, 'tplnRowHtml').includes("c.archived === true ? ` <span class=\"tpln6-badge is-kind\">"), 'Archived badge on the row');
    assert.ok(fnOf(lib, 'tplRowMoreMenu').includes("if(cp&&templateFields(cp).length&&cp.archived!==true) push('tm-bulk',"), 'no Create several from an archived one');
    // no Draft / Use button that only refuses: the row, the panel and the preview draw none for an archived one; the panel offers Restore
    assert.ok(fnOf(lib, 'tplPageRowHtml').includes("canManage&&!r.archived?`<button data-tpl-use="), 'row: no Use on an archived template');
    const acts = fnOf(lib, 'tplPanelActs');
    assert.ok(acts.includes("if(canManage && r.archived) acts.push({ k:'restore', kind:'accent', label:i18t('lb_tpl_restore'), run:()=>tplListArchiveSet(r.id,false) });"), 'panel: Restore first');
    assert.ok(acts.includes("else if(canManage) acts.push({ k:'use',"), 'panel: Draft only when live');
    assert.ok(fnOf(lib, 'openTemplatePreview').includes("canEdit()&&tpl.archived!==true?`<button id=\"tp-use\""), 'preview: no Use on an archived template');
    // every picker a new draft starts from reads the live list
    assert.match(read('js/draft.js'), /customTemplatesLive\(\):customTemplates\(\)\)\) push\('mine'/);
    assert.match(read('js/wizard.js'), /const mine=\(typeof customTemplatesLive==='function'&&canEdit\(\)\)\?customTemplatesLive\(\):\[\];/);
    assert.match(read('js/wizard.js'), /const allMine=\(\)=>\(mayEdit && typeof customTemplatesLive==='function'\)\?customTemplatesLive\(\):\[\];/);
    assert.match(read('js/views/intake.js'), /customTemplatesLive\(\):\[\]\)\.find\(/);
    const i18 = read('js/i18n.js');
    for (const k of ['lb_tpl_archive', 'lb_tpl_archive_sub', 'lb_tpl_restore', 'lb_tpl_restore_sub', 'lb_tpl_archived_tag', 'lb_tpl_archived_done', 'lb_tpl_restored_done', 'lb_tpl_archived_no_draft'])
      assert.equal((i18.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k + ' in both books');
  });

  test('ONE DOOR — the whole-settings save (PUT /api/settings) never adds, drops or rewrites a template: the stored list stands', async () => {
    const before = storedList();
    const r = await W.admin.raw('/api/settings', { method: 'PUT', body: { customTemplates: [] } });
    assert.equal(r.status, 200);
    assert.deepEqual(storedList(), before, 'dropping every template through the whole-settings blob changes nothing');
    const r2 = await W.admin.raw('/api/settings', { method: 'PUT', body: { customTemplates: [...before, { id: 'ct_sneak', name: 'Sneaked in' }] } });
    assert.equal(r2.status, 200);
    assert.deepEqual(storedList(), before, 'nor adds one past the new-paper door');
  });

  test('NO DEAD BUTTON — on the page, a used template\'s Delete is grey with the reason, in the list\'s menu and in the editor', () => {
    const lib = read('js/views/library.js');
    const menu = fnOf(lib, 'tplRowMoreMenu');
    assert.match(menu, /const cpUsed=cp\?templateUsage\(cp\.id\)\.count:0;/);
    assert.ok(menu.includes("push('tm-del',cpUsed?deadRow(sep+item('tm-del',") && menu.includes(",i18tn('lb_tpl_in_use',cpUsed,{ name:cp.name }))"), 'the menu row is drawn dead, with the reason');
    const ed = fnOf(lib, 'openTemplateEditor');
    assert.match(ed, /const teDelWhy=usage\.count \? i18tn\('lb_tpl_in_use',usage\.count,\{ name:rec\.name \}\)/);
    assert.match(ed, /id="te-delete" class="lgp-left is-danger"\$\{teDelWhy\?` disabled aria-disabled="true" title="\$\{E\(teDelWhy\)\}"/);
    for (const k of ['lb_tpl_in_use_one', 'lb_tpl_in_use_other']) assert.equal((read('js/i18n.js').match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k + ' in both books');
  });

  test('WHO MUST NOT — an admin outside a private stream: told no count of its contracts, and never shown its template\'s delete on the trail', async () => {
    const me = (await W.admin.json('/api/bootstrap')).me;
    const other = (await W.admin.json('/api/users', { method: 'POST', body: { name: 'Otto Outside', email: 'otto@example.co.ke', role: 'admin', password: 'temporary-pass-1' } })).user;
    const otto = h.client('otto');
    await otto.json('/api/login', { method: 'POST', body: { email: 'otto@example.co.ke', password: 'temporary-pass-1' } });
    await otto.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    assert.equal((await W.admin.raw('/api/private-streams/' + H.FOLDER_B, { method: 'PUT', body: { on: true, ids: [me.id] } })).status, 200);
    // a contract in the private stream drafted from the OPEN template: Otto may not learn how many
    await H.plantContract(h, null, { ...fromTemplate('MK-T9', 'Private Client Ltd', BODY, {}), folder: H.FOLDER_B });
    const no = await otto.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [] } });
    assert.equal(no.status, 409);
    assert.match(no.json.error, /^Contracts were created from “Audit Master Services”/);
    assert.doesNotMatch(no.json.error, /\d/, 'no count');
    const mine = await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [] } });
    assert.match(mine.json.error, /^4 contracts were created/, 'one named in the stream is told the whole count');
    // a template filed in the private stream, deleted by its named admin: on their trail, not on Otto's
    const PRIV = { id: 'ct_audit_priv', name: 'Audit Private Letter', folder: H.FOLDER_B, format: 'text', body: 'Private letter.' };
    assert.equal((await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [TPL, PRIV] } })).status, 200);
    assert.equal((await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [TPL] } })).status, 200);
    assert.ok((await trailOf(W.admin)).includes('Audit Private Letter'), 'the named admin sees it');
    assert.ok(!(await trailOf(otto)).includes('Audit Private Letter'), 'the admin outside the stream does not');
    assert.ok((await trailOf(otto)).includes('Audit Spare Letter'), 'an open stream\'s template delete is on everyone\'s trail');
    void other;
  });

  test('MADE FROM (owner, 8 Dec 2026) — the server tells each reader where a contract came from: live, archived, not one they can open, or deleted; never stored', async () => {
    const otto = h.client('otto2');
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Otto Two', email: 'otto2@example.co.ke', role: 'admin', password: 'temporary-pass-1' } });
    await otto.json('/api/login', { method: 'POST', body: { email: 'otto2@example.co.ke', password: 'temporary-pass-1' } });
    await otto.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    // live, and still live for an admin outside the private stream (the template itself is in an open one)
    assert.deepEqual((await W.admin.json('/api/contracts/' + ids.draft))._tpl, { kind: 'list', state: 'live', now: 2 });
    assert.deepEqual((await otto.json('/api/contracts/' + ids.draft))._tpl, { kind: 'list', state: 'live', now: 2 });
    // a template filed in the PRIVATE stream, a contract from it in an open one: the named admin sees it live, Otto is told
    // only that it is not one he can open — never "deleted", and never its version
    const PRIV2 = { id: 'ct_audit_priv2', name: 'Audit Private Order', folder: H.FOLDER_B, format: 'text', body: 'Private order.', version: 3 };
    assert.equal((await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [TPL, PRIV2] } })).status, 200);
    await H.plantContract(h, null, { ...fromTemplate('MK-T10', 'Open Client Ltd', BODY, {}), templateId: PRIV2.id, templateRef: PRIV2.id, templateName: PRIV2.name, templateVersion: 2 });
    assert.deepEqual((await W.admin.json('/api/contracts/MK-T10'))._tpl, { kind: 'list', state: 'live', now: 3 });
    assert.deepEqual((await otto.json('/api/contracts/MK-T10'))._tpl, { kind: 'list', state: 'hidden' });
    // archived
    const arch = storedList().map(x => (x.id === PRIV2.id ? { ...x, archived: true } : x));
    assert.equal((await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: arch } })).status, 200);
    assert.deepEqual((await W.admin.json('/api/contracts/MK-T10'))._tpl, { kind: 'list', state: 'archived', now: 3 });
    // deleted (a contract whose template is gone: an older one, from before deleting a used template was refused)
    await H.plantContract(h, null, { ...fromTemplate('MK-T11', 'Gone Client Ltd', BODY, {}), templateId: 'ct_long_gone', templateRef: 'ct_long_gone', templateName: 'Long Gone Letter' });
    assert.deepEqual((await W.admin.json('/api/contracts/MK-T11'))._tpl, { kind: 'list', state: 'deleted' });
    // a contract from no template is told nothing
    assert.equal((await W.admin.json('/api/contracts/MK-A2'))._tpl, undefined);
    // transport, never the record: a save that sends it back does not store it
    const f = await W.admin.json('/api/contracts/MK-T11'); const v = f._v; delete f._v; f._tpl = { kind: 'list', state: 'live' };
    assert.equal((await W.admin.raw('/api/contracts/MK-T11', { method: 'PUT', body: { contract: f, baseVersion: v } })).status, 200);
    { const d = dbOf(h); try { assert.equal(JSON.parse(d.prepare('SELECT json FROM contracts WHERE id=?').get('MK-T11').json)._tpl, undefined); } finally { d.close(); } }
  });

  test('MADE FROM on the page — the Dossier\'s facts read the ONE reading (templateOriginOf), both lists, "deleted" only when the server says so', () => {
    const lib = read('js/views/library.js');
    const src = fnOf(lib, 'templateOriginOf');
    const run = (c, list) => { const ctx = { customTemplates: () => list, templateVersionNo: t => Number((t && t.version) || 1), globalThis: {} };
      vm.createContext(ctx); vm.runInContext(src, ctx); return JSON.parse(JSON.stringify(ctx.templateOriginOf(c))); };
    const base = { templateId: 'ct_x', templateRef: 'ct_x', templateName: 'X Letter', templateVersion: 2 };
    assert.deepEqual(run(base, [{ id: 'ct_x', name: 'X Letter', version: 4 }]), { kind: 'list', name: 'X Letter', v: 2, state: 'live', now: 4 });
    assert.deepEqual(run(base, [{ id: 'ct_x', name: 'X Letter', archived: true }]), { kind: 'list', name: 'X Letter', v: 2, state: 'archived', now: 1 });
    // not on the reader's list: what the server said, and nothing guessed when it said nothing
    assert.equal(run(base, []).state, null, 'not known is not "deleted"');
    assert.deepEqual(run({ ...base, _tpl: { kind: 'list', state: 'hidden' } }, []), { kind: 'list', name: 'X Letter', v: 2, state: 'hidden', now: null });
    assert.equal(run({ ...base, _tpl: { kind: 'list', state: 'deleted' } }, []).state, 'deleted');
    // a company standard's contract: its own name and version, the server's state
    assert.deepEqual(run({ libraryTemplateId: 'tpl_x', templateForm: { templateName: 'Supply Std', versionNumber: 1 }, _tpl: { kind: 'library', state: 'live', now: 2 } }, []),
      { kind: 'library', name: 'Supply Std', v: 1, state: 'live', now: 2 });
    assert.equal(run({ id: 'MK-Z' }, []), null, 'made from no template: nothing');
    // the Dossier's row, and the old card, both read it; hidden is never worded as deleted
    const pd = read('js/paperdesk.js');
    const facts = fnOf(pd, 'pd2Facts');
    assert.ok(facts.includes("o = (typeof window.templateOriginOf === 'function') ? window.templateOriginOf(c) : null;"));
    assert.ok(facts.includes("out.push({ k: 'tpl', l: _pdT('pd2_f_tpl'),"));
    assert.ok(facts.includes("o.state === 'hidden' ? tone(_pdT('pd2_tpl_hidden'))"));
    assert.ok(facts.includes("(o.state === 'live' && o.v && o.now > o.v) ? tone(_pdT('pd2_tpl_revised', { n: o.now }))"));
    const card = fnOf(read('js/views/contract.js'), 'templateProvenanceHtml');
    assert.ok(card.includes("window.templateOriginOf(c)") && card.includes("o.state==='deleted' ?") && !card.includes('customTemplates()'));
    assert.match(lib, /PAPER_TABS,customTemplatesLive,templateOriginOf,/);
    const i18 = read('js/i18n.js');
    for (const k of ['pd2_f_tpl', 'pd2_tpl_revised', 'pd2_tpl_archived', 'pd2_tpl_hidden', 'pd2_tpl_deleted', 'ct_template_hidden', 'ct_template_archived'])
      assert.equal((i18.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k + ' in both books');
    // the server's half: one reading, sent on GET, dropped on PUT
    const srv = read('server/server.js');
    assert.ok(srv.includes("{ const o = srvTplOriginOf(c, req.user); if (o) out._tpl = o; }"));
    assert.ok(srv.includes("delete c._tpl;   // where it came from"));
  });

  test('Q2 — every contract still opens, exports, shares and is found, unchanged; the signed one\'s seal still verifies', async () => {
    for (const k of Object.keys(ids)) was[k] = await contractStillWorks(W, ids[k], was[k], was[k].name);
    assert.equal(await sealOk(W, ids.signed), true);
    assert.equal(was.filled.fields.client_name, 'Filled Client Ltd');
    assert.match(was.filled.redlineText, /Filled Client Ltd/, 'the wording was copied into the contract at drafting');
    assert.equal(was.signed.status, 'Signed');
    /* the seal binds the stored words: its textHash is the fingerprint of the contract's own wording, still there */
    assert.equal(was.signed.execution.textHash, sha(was.signed.redlineText));
  });

  test('Q2 — the page\'s readers of a contract\'s template, run with the template gone', () => {
    /* "Created from <template>" note (the old card): names the template from the contract's own copy of its name, through
       the ONE reading (templateOriginOf); "deleted" only when the server says so (owner, 8 Dec 2026: "fix both") */
    const src = fnOf(read('js/views/contract.js'), 'templateProvenanceHtml');
    const i18 = read('js/i18n.js');
    const word = k => { const m = i18.match(new RegExp('\\b' + k + ":\\s*'((?:[^'\\\\]|\\\\.)*)'")); assert.ok(m, k); return m[1].replace(/\\'/g, "'"); };
    const ctx = { window: {}, customTemplates: () => [], templateVersionNo: t => Number((t && t.version) || 1), globalThis: {},
      i18t: k => word(k), icon: () => '' };
    vm.createContext(ctx); vm.runInContext(fnOf(read('js/views/library.js'), 'templateOriginOf'), ctx); vm.runInContext(src, ctx);
    ctx.window.templateOriginOf = ctx.templateOriginOf;
    const say = c => ctx.templateProvenanceHtml(c);
    assert.match(say({ ...was.filled, _tpl: { kind: 'list', state: 'deleted' } }), /Created from <b>Audit Master Services v2<\/b>.*The template itself has since been deleted\./s);
    /* FIXED: a template only hidden from this reader is no longer called deleted */
    const hid = say({ ...was.filled, _tpl: { kind: 'list', state: 'hidden' } });
    assert.match(hid, /The template is not one you can open\./);
    assert.doesNotMatch(hid, /deleted/);
    /* not known (no answer from the server): nothing claimed */
    assert.doesNotMatch(say(was.filled), /deleted|not one you can open/);
    /* FIXED: a contract drafted from a LIBRARY template now has its card */
    assert.match(say({ id: 'MK-X', libraryTemplateId: 'tpl_x', templateForm: { templateId: 'tpl_x', templateName: 'X', versionNumber: 1 }, _tpl: { kind: 'library', state: 'live', now: 3 } }),
      /Created from <b>X v1<\/b>\. That template has since been revised — it is now <b>v3<\/b>/);
    /* the negotiation's reading of where a contract came from: still "custom-template" */
    const np = fnOf(read('js/negotiation.js'), 'negoIntakePath');
    const c2 = { window: { customTemplates: true, isUpload: () => false }, customTemplates: () => [] };
    vm.createContext(c2); vm.runInContext(np, c2);
    assert.equal(c2.negoIntakePath(was.filled), 'custom-template');
    /* the paper is drawn from the contract's own stored wording BEFORE any template lookup (docBody) */
    const cj = read('js/views/contract.js');
    const i = cj.indexOf('if(c.redlineText) return redlineDocBody(c);'), j = cj.indexOf('const t=TEMPLATES[c.template]||TEMPLATES.ND;');
    assert.ok(i > 0 && j > i, 'stored wording is read first; the NDA fallback is only for a contract with no wording of its own');
  });
});

/* ================================================================ EVERY PLACE A CONTRACT NAMES ITS TEMPLATE */
test('the map of every reference from a contract to its template (counts pinned, so a new one is noticed)', () => {
  const srv = read('server/server.js');
  const js = ['js', 'js/views'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.js')).map(f => d + '/' + f));
  const count = (re, files) => files.reduce((n, f) => n + (read(f).match(re) || []).length, 0);
  // the server: the template_id / template_version_id columns, written once from libraryTemplateId, read by the delete guard
  /* 9: + srvTplOriginOf, the one reading of where a contract came from (owner, 8 Dec 2026) */
  assert.equal((srv.match(/libraryTemplateId/g) || []).length, 9, 'server: libraryTemplateId');
  assert.match(srv, /template_id=COALESCE\(contracts\.template_id, excluded\.template_id\)/, 'set once, never overwritten');
  assert.match(srv, /const tplUsage = tid => db\.prepare\("SELECT COUNT\(\*\) n FROM contracts WHERE template_id=\?"\)/);
  /* both delete routes ask the one question (tplInUseRefusal), which reads the column AND the record's own names */
  assert.match(routeOf(srv, "app.delete('/api/templates/:id'"), /tplInUseRefusal\(t\.id, t\.name, req\.user/);
  assert.match(routeOf(srv, "app.put('/api/settings/templates'"), /tplInUseRefusal\(t\.id, t\.name/);
  assert.match(srv, /const TPL_NAMED_BY = "template_id=\? OR json_extract\(json,'\$\.libraryTemplateId'\)=\? OR json_extract\(json,'\$\.templateId'\)=\? OR json_extract\(json,'\$\.templateRef'\)=\?";/);
  // the browser: who reads c.templateId / templateRef / libraryTemplateId
  assert.equal(count(/c\.templateId|c\.templateRef/g, js), 8, 'browser: c.templateId / c.templateRef');
  /* 5: + templateOriginOf (its note and its read), the one reading the Dossier's Made from row and the old card use */
  assert.equal(count(/libraryTemplateId/g, js), 5, 'browser: libraryTemplateId');
  assert.equal(count(/oneOff\.templateId/g, js), 2, 'browser: the one-off "Save as a template" button');
  /* a library contract carries its own copy of the template's blocks, fields and answers (templateForm), so its paper and
     its link are drawn without the template */
  assert.equal(count(/templateForm\.templateId|templateForm\.templateVersionId/g, js), 3, 'browser: templateForm ids');
});
