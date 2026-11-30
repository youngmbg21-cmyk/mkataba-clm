'use strict';
/* f1300 — A NAME THAT CAME FROM A WEB LINK IS WRITTEN AS WORDS IN EVERY EMAIL (owner, 29 Nov 2026: "Yes, clean them
   in emails too"). The screens show "Fuel%20Supply" as "Fuel Supply" (f1298); every email leaves by sendEmail, which
   now writes each stored link-spelled name as words — the stored name untouched, a link in the same email untouched.
   Driven through a real email (the rule approver's reminder) against a real server. Fails on the parent: the
   reminder's subject carries "Fuel%20Supply". */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, fixtureContract, FOLDER_B } = require('./helpers');

let h, W;
before(async () => {
  h = await startHati();
  W = await seedWorkspace(h, { approvalRules: [] });
  const adminId = (await W.admin.json('/api/bootstrap')).me.id;
  const c = fixtureContract('MK-NM1', 'Fuel%20Supply%20Agreement', 'Vivo Energy Kenya', FOLDER_B, 50000000, 'Under Review', 'Words.');
  c.owner = { id: adminId, name: 'Amina Otieno' };
  await W.admin.json('/api/contracts/MK-NM1', { method: 'PUT', body: { contract: c, baseVersion: 0 } });
  await W.admin.json('/api/settings', { method: 'PUT', body: { approvalRules: [{ id: 'r10', order: 1, name: 'Over 10 M',
    cond: { type: 'value', op: '>=', value: 10000000 }, approver: { kind: 'member', id: W.users.unrestricted.id, name: 'Unrestricted Legal' } }] } });
});
after(async () => { await h.stop(); });

test('f1300 the email says the name as words; the stored name is as it came', async () => {
  const r = await W.admin.raw('/api/contracts/MK-NM1/rule-remind', { method: 'POST', body: {} });
  assert.equal(r.status, 200, r.text);
  const m = ((await W.admin.json('/api/outbox')).items || []).filter(x => x.to_addr === 'everything@example.co.ke' && /Reminder:/.test(x.subject || ''));
  assert.equal(m.length, 1);
  const all = m[0].subject + '\n' + m[0].body;
  assert.match(all, /Fuel Supply Agreement/, all.slice(0, 300));
  assert.doesNotMatch(all, /Fuel%20Supply/);
  const stored = await W.admin.json('/api/contracts/MK-NM1');
  assert.ok(['Fuel%20Supply%20Agreement', 'Fuel Supply Agreement'].includes(stored.name));
  /* the stored spelling itself is untouched — read straight off the store */
  const sqlite = require('node:sqlite'); const path = require('node:path');
  const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
  try { assert.equal(d.prepare('SELECT name FROM contracts WHERE id=?').get('MK-NM1').name, 'Fuel%20Supply%20Agreement'); } finally { d.close(); }
});
