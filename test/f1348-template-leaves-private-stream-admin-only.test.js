/* f1348 — A TEMPLATE LEAVES A PRIVATE STREAM ONLY BY AN ADMIN'S HAND (owner's decisions, 30 Nov 2026, item 2).
   Run: node --test --test-reporter=spec test/f1348-template-leaves-private-stream-admin-only.test.js

   THE RULING: only an ADMIN may move a template out of a private stream (to an open stream, another stream or none),
   and EVERYONE NAMED on that private stream is told, on the same bell line private streams already use (PS_TOLD_ACTS,
   psNewsFor). Server-checked on every route that can change a template's stream — PATCH /api/templates/:id (the
   library) and the saved-templates list (PUT /api/settings/templates; PUT /api/settings is an admin's) — and the page
   greys the choice for anyone else, with the reason.

   WHO MUST NOT: a member the stream names who is not an admin (red before: 200); someone the stream does not name
   (cannot even find it: 404, and cannot send it back under its own id re-filed in an open stream — red before: the
   list kept both copies); a Viewer (no template rights at all: 403); anyone going straight to the server (every
   refusal below is the server's). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, seedWorkspace, FOLDER_A, FOLDER_B } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const I18N = require('../js/i18n.js');
const EN = I18N.STRINGS.en, SV = I18N.STRINGS.sv;

let h, W, viewer, ids, tplId;
const CUSTOM = { id: 'tpl_priv_custom', name: 'Coast acquisition side letter', folder: FOLDER_B, text: 'Side letter words.', body: 'Side letter words.', fields: [] };
const newsOf = async cl => ((await cl.json('/api/bootstrap')).me || {}).streamNews || [];
const customOf = async () => ((await W.admin.json('/api/bootstrap')).settings || {}).customTemplates || [];

before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/users', { method: 'POST', body: { name: 'Read Only', email: 'viewer-f1348@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
  viewer = h.client('viewer-f1348');
  await viewer.json('/api/login', { method: 'POST', body: { email: 'viewer-f1348@example.co.ke', password: 'temporary-pass-1' } });
  await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
  const adminId = String((await W.admin.json('/api/bootstrap')).me.id);
  const viewerId = String((await viewer.json('/api/bootstrap')).me.id);
  ids = { admin: adminId, unrestricted: String(W.users.unrestricted.id), novalues: String(W.users.novalues.id), viewer: viewerId };
  /* the stream names the admin, two editors and the viewer — never `restricted` */
  const p = await W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body: { on: true, ids: [ids.admin, ids.unrestricted, ids.novalues, ids.viewer] } });
  assert.equal(p.status, 200, p.text);
  const t = await W.admin.json('/api/templates', { method: 'POST', body: { name: 'Coast acquisition NDA', category: 'other', folder: FOLDER_B } });
  tplId = t.template.id;
  const s = await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [CUSTOM] } });
  assert.equal(s.status, 200, s.text);
  /* every name on the stream starts with nothing new on the bell */
  for (const cl of [W.unrestricted, W.novalues, viewer]) for (const n of await newsOf(cl)) await cl.raw('/api/private-streams/' + n.fid + '/seen', { method: 'POST', body: {} });
});
after(async () => { await h.stop(); });

test('a named member who is not an admin cannot move the library template out of the private stream (red before the fix)', async () => {
  for (const to of [FOLDER_A, null, '']) {
    const r = await W.unrestricted.raw('/api/templates/' + tplId, { method: 'PATCH', body: { folder: to } });
    assert.equal(r.status, 403, 'moved out by a non-admin to ' + JSON.stringify(to) + ': ' + r.text);
    assert.match(JSON.parse(r.text).error, /Only an admin may move a template out of a private stream/);
  }
  const t = await W.unrestricted.json('/api/templates/' + tplId);
  assert.equal(t.template.folder, FOLDER_B, 'the template stays in its private stream');
});

test('control: the same member still changes everything else on it, and the stream unchanged is no move', async () => {
  const r = await W.unrestricted.raw('/api/templates/' + tplId, { method: 'PATCH', body: { name: 'Coast acquisition NDA v2', folder: FOLDER_B } });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual((await newsOf(W.novalues)).filter(n => n.act === 'tplout'), [], 'nothing moved, nobody told');
});

test('a named member who is not an admin cannot move a saved template out through the list either (red before the fix)', async () => {
  const r = await W.unrestricted.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [{ ...CUSTOM, folder: FOLDER_A }] } });
  assert.equal(r.status, 403, r.text);
  const kept = (await customOf()).filter(t => t.id === CUSTOM.id);
  assert.equal(kept.length, 1); assert.equal(kept[0].folder, FOLDER_B, 'the saved template stays in its private stream');
});

test('someone the stream does not name cannot find it, nor send it back re-filed in an open stream (red before the fix)', async () => {
  assert.equal((await W.restricted.raw('/api/templates/' + tplId, { method: 'PATCH', body: { folder: FOLDER_A } })).status, 404);
  const r = await W.restricted.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [{ ...CUSTOM, folder: FOLDER_A, name: 'Hijacked' }] } });
  assert.equal(r.status, 200, r.text);
  const kept = (await customOf()).filter(t => t.id === CUSTOM.id);
  assert.equal(kept.length, 1, 'one template under its id, not a second copy in an open stream');
  assert.equal(kept[0].folder, FOLDER_B); assert.equal(kept[0].name, CUSTOM.name);
});

test('a Viewer named on the stream has no way to move it (control: no template rights)', async () => {
  assert.equal((await viewer.raw('/api/templates/' + tplId, { method: 'PATCH', body: { folder: FOLDER_A } })).status, 403);
  assert.equal((await viewer.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [{ ...CUSTOM, folder: FOLDER_A }] } })).status, 403);
});

test('an admin moves the library template out, and everyone the stream names is told on the bell (red before the fix)', async () => {
  const r = await W.admin.raw('/api/templates/' + tplId, { method: 'PATCH', body: { folder: FOLDER_A } });
  assert.equal(r.status, 200, r.text);
  for (const cl of [W.unrestricted, W.novalues, viewer]) {
    const n = (await newsOf(cl)).find(x => x.act === 'tplout');
    assert.ok(n, 'a person the stream names is told the template left it');
    assert.equal(n.fid, FOLDER_B); assert.equal(n.to, FOLDER_A);
    assert.equal(n.tpl.name, 'Coast acquisition NDA v2'); assert.equal(n.by.id, ids.admin);
  }
  assert.ok(!(await newsOf(W.admin)).some(x => x.act === 'tplout'), 'nobody is told of their own act');
  assert.ok(!(await newsOf(W.restricted)).some(x => x.act === 'tplout'), 'someone the stream does not name is not told');
});

test('an admin moves a saved template out through the list, and the people named are told (red before the fix)', async () => {
  const r = await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [{ ...CUSTOM, folder: '' }] } });
  assert.equal(r.status, 200, r.text);
  const n = (await newsOf(W.novalues)).find(x => x.act === 'tplout' && x.tpl && x.tpl.id === CUSTOM.id);
  assert.ok(n, 'told'); assert.equal(n.to, null);
});

test('the page greys the stream choice for anyone but an admin, with the reason, in both template pop-ups', () => {
  const core = strip(read('js/core.js'));
  assert.match(core, /const tplStreamMoveShut=fid=>\(fid&&streamIsPrivate\(fid\)&&!\(typeof isAdmin==='function'&&isAdmin\(\)\)\)/);
  assert.match(core, /streamIsPrivate,tplStreamMoveShut,/, 'published');
  const lib = strip(read('js/views/templatelib.js'));
  const meta = lib.slice(lib.indexOf('function tplLibMetaModal'), lib.indexOf('function tplFormInputHtml'));
  assert.match(meta, /const shut = \(typeof tplStreamMoveShut === 'function'\) \? tplStreamMoveShut\(t\.folder\) : ''/);
  assert.match(meta, /id="tpllib-m-stream" class="lgp-in"\$\{shut \? ' disabled' : ''\}/);
  assert.match(meta, /folder: shut \? \(t\.folder \|\| null\) :/);
  const cl = strip(read('js/views/library.js'));
  const ed = cl.slice(cl.indexOf('function openTemplateEditor'), cl.indexOf('function openTemplateEditor') + 20000);
  assert.match(ed, /const teShut=\(typeof tplStreamMoveShut==='function'\)\?tplStreamMoveShut\(rec\.folder\):''/);
  assert.match(ed, /id="te-folder" class="lgp-in"\$\{teShut\?' disabled':''\}/);
  assert.match(ed, /folder:teShut\?rec\.folder:/);
});

test('the words, in both languages: the reason, the bell line, and the server sentence', () => {
  for (const k of ['tpl_move_admin_only', 'al_stream_tplout', 'al_stream_tplout_none', 'srv_tpl_move_admin']) {
    assert.ok(EN[k] && SV[k] && EN[k] !== SV[k], k + ' in both books');
  }
  assert.equal(I18N.srvMsg('Only an admin may move a template out of a private stream. Ask an admin to move it.'), EN.srv_tpl_move_admin);
  const app = strip(read('js/app.js'));
  assert.match(app, /n\.act==='tplout'\?i18t\(n\.to\?'al_stream_tplout':'al_stream_tplout_none'/);
  const srv = read('server/server.js');
  assert.match(srv, /const PS_TOLD_ACTS = \['self', 'remove', 'off', 'reset', 'tplout'\];/);
  assert.doesNotMatch(srv, /const PS_TRAIL_ACTS = \[[^\]]*tplout/, 'a template move is no line on a contract\'s history');
});
