/* DEEP CHECK ROUND 2 — a template from a private contract (a "not proved" item the owner ruled on, 29 Nov 2026:
   "fix both" — saving a private contract as a template asks first and keeps it to that private stream).
   Run: node --test --test-reporter=spec test/f1287-deep-check-r2-private-template.test.js

   THE PROMISE: a private stream is seen only by the people it names, admins included. THE FAULT (red at the
   parent): a template saved from a private contract carried its wording to everyone — in the template library
   (GET /api/templates, …/:id) and in the workspace's own template list every browser receives at start-up
   (appSettings.customTemplates). Now a template filed in a private stream is its named people's on every route, and
   a save from someone who never had it keeps it. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, FOLDER_B } = require('./helpers');

let h, W, tid;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  const uid = String(W.users.unrestricted.id);
  assert.equal((await W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body: { on: true, ids: [uid] } })).status, 200);
  await W.admin.json('/api/users/' + uid, { method: 'PATCH', body: { newPaper: true } });
  const c = await W.unrestricted.json('/api/contracts/MK-B2'); const v = c._v; delete c._v;
  c.redlineText = 'RETAIL SUPPLY\n\n1. Navira Supermarkets lists the goods.\n\n2. Payment is due in thirty days.'; c.format = 'text';
  assert.equal((await W.unrestricted.raw('/api/contracts/MK-B2', { method: 'PUT', body: { contract: c, baseVersion: v } })).status, 200);
  const s = await W.unrestricted.raw('/api/contracts/MK-B2/save-as-template', { method: 'POST', body: { name: 'Coast listing paper' } });
  assert.equal(s.status, 200, s.text); tid = s.json.templateId;
  /* the older list: a template record filed in the private stream */
  const t = await W.unrestricted.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [{ id: 'tpl_priv', name: 'Coast listing (list)', folder: FOLDER_B, text: 'Navira wording', body: 'Navira wording', fields: [] }] } });
  assert.equal(t.status, 200, t.text);
});
after(async () => { await h.stop(); });

test('control: the named person sees both', async () => {
  assert.ok(((await W.unrestricted.json('/api/templates')).templates || []).some(t => t.id === tid));
  assert.ok((((await W.unrestricted.json('/api/bootstrap')).settings || {}).customTemplates || []).some(t => t.id === 'tpl_priv'));
});

test('the library hides the private template from an un-named admin and a one-stream member (red before the fix)', async () => {
  for (const cl of [W.admin, W.restricted]) {
    assert.ok(!((await cl.json('/api/templates')).templates || []).some(t => t.id === tid), 'listed to someone the stream does not name');
    assert.equal((await cl.raw('/api/templates/' + tid)).status, 404);
  }
  assert.equal((await W.admin.raw('/api/templates/' + tid, { method: 'DELETE' })).status, 404, 'an un-named admin deleted it');
});

test('the start-up template list leaves it out for them, and their save keeps it (red before the fix)', async () => {
  const boot = await W.admin.json('/api/bootstrap');
  assert.ok(!((boot.settings || {}).customTemplates || []).some(t => t.id === 'tpl_priv'), 'the private template reached the admin\'s browser');
  assert.equal((await W.admin.raw('/api/settings/templates', { method: 'PUT', body: { customTemplates: [] } })).status, 200);
  assert.ok((((await W.unrestricted.json('/api/bootstrap')).settings || {}).customTemplates || []).some(t => t.id === 'tpl_priv'),
    'the admin\'s save wiped a template they never had');
});
