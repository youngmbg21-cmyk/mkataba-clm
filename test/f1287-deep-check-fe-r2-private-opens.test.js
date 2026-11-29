/* DEEP CHECK ROUND 2, FRESH EYES — R2-6 (found 29 Nov 2026; red on today's code). Run: node --test --test-reporter=spec test/f1287-deep-check-fe-r2-private-opens.test.js
   FRESH EYES — "every open of a private contract is recorded". Two ways a
   private contract's whole record is read leave no open in its History:
   (1) a named admin's workspace export (the /api/me/copy twin DOES record);
   (2) an admin turns the stream off, opens the contract, turns it back on —
       the open is not recorded and the named people are not told on the bell. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');
let h, W;
const opensBy = (c, id) => (c._opens || []).filter(o => String(o.by.id) === String(id));
before(async () => {
  h = await startHati();
  W = await seedWorkspace(h, { approvalRules: [] });
});
after(async () => { await h.stop(); });

test('(1) a named admin exporting the workspace takes MK-B1 whole, and no open is recorded', async () => {
  const me = await W.admin.json('/api/bootstrap');
  const adminId = String(me.me.id);
  let r = await W.admin.raw('/api/private-streams/sales', { method: 'PUT', body: { on: true, ids: [String(W.users.unrestricted.id), adminId] } });
  assert.equal(r.status, 200, r.text);
  const res = await fetch(W.admin.base + '/api/export/workspace.zip', { headers: { Cookie: W.admin.cookie } });
  assert.equal(res.status, 200);
  const file = require('node:path').join(require('node:os').tmpdir(), 'hati-fe-r2-ws-export-' + process.pid + '.zip');
  require('node:fs').writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  const all = require('node:child_process').execSync('unzip -p ' + JSON.stringify(file)).toString();
  assert.ok(all.includes('Modern Trade Listing'), 'control: the export carries the private contract');
  const c = await W.unrestricted.json('/api/contracts/MK-B1');
  assert.ok(opensBy(c, adminId).length > 0, 'the admin took MK-B1 in the export, but its History records no open by them');
});

test('(2) an admin switches the stream off, opens MK-B2, switches it on: no open recorded, nobody told', async () => {
  const me = await W.admin.json('/api/bootstrap');
  const adminId = String(me.me.id);
  const ids = [String(W.users.unrestricted.id)];
  let r = await W.admin.raw('/api/private-streams/sales', { method: 'PUT', body: { on: false, ids } });
  assert.equal(r.status, 200, r.text);
  const peek = await W.admin.raw('/api/contracts/MK-B2');
  assert.equal(peek.status, 200, 'control: with the stream off the admin reads it');
  r = await W.admin.raw('/api/private-streams/sales', { method: 'PUT', body: { on: true, ids } });
  assert.equal(r.status, 200, r.text);
  const c = await W.unrestricted.json('/api/contracts/MK-B2');
  assert.ok(opensBy(c, adminId).length > 0, 'the admin read MK-B2 while the stream was off; its History records no open by them');
});
