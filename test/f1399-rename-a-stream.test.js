'use strict';
/* f1399 — AN ADMIN RENAMES A STREAM WHERE THE STREAM IS (owner, 2 Dec 2026: "how do I change the name of a folder as an
   admin?", then, on the live site: "you can't rename a folder there yet … The sheet that opens has three tabs: Access,
   Keeping and People. None of them has a name field")
   (1) the stream's sheet opens on its Name: a box for a stream the company added, HaTi's own six said not to be renamed
   (2) the name rides the sheet's one Save: empty or nearly another stream's is refused in the sheet; a name the server
       turns down is not kept — the old name comes back everywhere (renameCustomFolder answers after the server)
   (3) THE SERVER IS THE WALL: an Editor may add a stream, never rename one; a stream missing from an Editor's list is
       kept, never removed by them; an admin renames
   (4) Jambo's Handbook says it, and "the name of a folder" finds it
   AT THE PARENT every claim FAILS: no name in the sheet, a refusal kept the new name, an Editor renamed at the server. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { startHati, seedWorkspace } = require('./helpers');
const H = require('../js/handbook.js');

const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const region = (src, name) => { const code = strip(src); const at = code.indexOf('function ' + name + '(');
  assert.ok(at > -1, 'no function ' + name); const open = code.indexOf('{', code.indexOf(')', at)); let d = 0;
  for (let i = open; i < code.length; i++){ if (code[i] === '{') d++; else if (code[i] === '}' && !--d) return code.slice(at, i + 1); } };
const SET = R('js/views/settings.js'), TPL = R('js/templates.js'), I18N = R('js/i18n.js');

test('f1399 (1) the stream\'s sheet opens on its name', () => {
  const body = region(SET, 'stPsBodyHtml');
  assert.match(body, /sf\.custom[\s\S]*data-st-ps-name[\s\S]*st_p_folders_builtin/, 'a box for ours, HaTi\'s own said');
  assert.match(body, /\$\{nameRow\}\$\{facts\}/, 'first, above the facts and the tabs');
  assert.match(region(SET, 'stStreamDrawer'), /_stPs\.draft=\{ fid, name:f\.name,/, 'the draft holds the name');
  assert.match(region(SET, 'stPsWire'), /addEventListener\('input'[\s\S]*data-st-ps-name[\s\S]*draft\.name=n\.value/, 'typing is kept until Save');
  for (const k of ['st_ps_f_name', 'st_ps_name_ph', 'st_ps_name_empty', 'st_ps_name_failed'])
    assert.equal((I18N.match(new RegExp('\\n    ' + k + ': ', 'g')) || []).length, 2, k + ' in both books');
});

test('f1399 (2) the name rides Save; a refusal is said and the old name comes back', async () => {
  const save = region(SET, 'stPsSave');
  assert.match(save, /if\(!nm\)\{ stDrawerRefuse\(i18t\('st_ps_name_empty'\)\)/, 'empty is refused in the sheet');
  assert.match(save, /folderNearName\(nm,d\.fid\)[\s\S]*st_sw_new_near/, 'nearly another stream\'s is refused');
  assert.match(save, /await renameCustomFolder\(d\.fid,nm\)[\s\S]*st_ps_name_failed/, 'kept only once the server took it');
  /* the store, run: a server refusal (saveValueStreams answers null) puts the old name back */
  const ctx = { FOLDERS: { cf_a: { id: 'cf_a', name: 'Leasing & Rental', custom: true } }, state: { settings: { valueStreams: [{ id: 'cf_a', name: 'Leasing & Rental' }] } },
    folderNearName: () => null, saveCustomFolders: () => {}, answer: null, Promise };
  ctx.saveValueStreams = () => { ctx.state.settings.valueStreams = [{ id: 'cf_a', name: ctx.FOLDERS.cf_a.name }]; return Promise.resolve(ctx.answer); };
  vm.createContext(ctx); vm.runInContext(region(TPL, 'renameCustomFolder') + '\nthis.rn = renameCustomFolder;', ctx);
  assert.equal(await ctx.rn('cf_a', 'Leasing'), false, 'refused');
  assert.equal(ctx.FOLDERS.cf_a.name, 'Leasing & Rental', 'the old name is back');
  assert.equal(ctx.state.settings.valueStreams[0].name, 'Leasing & Rental', 'in the company list this page holds too');
  ctx.answer = { ok: true };
  assert.equal(await ctx.rn('cf_a', 'Leasing'), true);
  assert.equal(ctx.FOLDERS.cf_a.name, 'Leasing');
  ctx.FOLDERS.proc = { id: 'proc', name: 'Procurement & Raw Materials' };
  assert.equal(await ctx.rn('proc', 'Buying'), false, 'HaTi\'s own six are never renamed');
});

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('f1399 (3) the server: an Editor adds, never renames; an admin renames', async () => {
  const put = (c, list) => c.raw('/api/settings/filing', { method: 'PUT', body: { valueStreams: list, templateCategories: [] } });
  const ours = { id: 'cf_leasing', name: 'Leasing & Rental', color: '#123456' };
  assert.equal((await put(W.admin, [ours])).status, 200, 'an admin adds a stream');
  const ed = W.unrestricted;
  const r1 = await put(ed, [{ ...ours, name: 'Leasing only' }]);
  assert.equal(r1.status, 403, 'an Editor may not rename it');
  const r2 = await put(ed, [{ id: 'cf_fleet', name: 'Fleet & Vehicles' }]);
  assert.equal(r2.status, 200, 'an Editor may add one from the filing picker');
  const kept = ((await W.admin.json('/api/bootstrap')).settings || {}).valueStreams || [];
  assert.ok(kept.some(v => v.id === 'cf_leasing' && v.name === 'Leasing & Rental'), 'the stream missing from the Editor\'s list is kept, its name too');
  assert.ok(kept.some(v => v.id === 'cf_fleet'), 'and theirs added');
  const r3 = await put(W.admin, [{ ...ours, name: 'Leasing & Hire' }, { id: 'cf_fleet', name: 'Fleet & Vehicles' }]);
  assert.equal(r3.status, 200, 'an admin renames');
  const now = ((await W.admin.json('/api/bootstrap')).settings || {}).valueStreams || [];
  assert.ok(now.some(v => v.id === 'cf_leasing' && v.name === 'Leasing & Hire'));
});

test('f1399 (4) Jambo\'s Handbook says it, and the question finds it', () => {
  const c = H.HANDBOOK_CHAPTERS.find(x => x.k === '7.2');
  assert.ok(c.how.some(s => /Rename a stream \(a folder\)/.test(s.en) && /\{ui:st_ps_f_name\}/.test(s.en) && s.sv && s.short), 'a step, both books');
  assert.equal(H.hbkFind('how do i change the name of a folder as an admin', 'en').k, '7.2');
  assert.equal(H.hbkFind('hur byter jag namn på en mapp', 'sv').k, '7.2');
});
