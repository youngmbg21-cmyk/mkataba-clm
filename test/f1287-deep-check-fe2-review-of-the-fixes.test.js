/* DEEP CHECK ROUND 2, FRESH EYES ON THE FIXES (29 Nov 2026; each red before its fix). Run: node --test --test-reporter=spec test/f1287-deep-check-fe2-review-of-the-fixes.test.js
   The search's template lookup lacked the stream (a private template found by name); the private-stream save warned of
   a rule kept to another stream; a private contract's renewal mail reached an admin it does not name. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHatiWithMail, seedWorkspace, fixtureContract, FOLDER_A, FOLDER_B, plantContract } = require('./helpers');

let h, W;
const iso = off => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + off); return d.toISOString().slice(0, 10); };
before(async () => {
  h = await startHatiWithMail();
  W = await seedWorkspace(h, { approvalRules: [
    { id: 'r-sales', name: 'Sales only rule', order: 1, cond: { type: 'folder', value: FOLDER_A }, approver: { kind: 'role', role: 'admin' } },
  ] });
  const uid = String(W.users.unrestricted.id);
  /* MK-B1 signed, ends in 30 days (the admins' rung) */
  const m = fixtureContract('MK-B9', 'Modern Trade Listing Nine', 'Navira Supermarkets', FOLDER_B, 5000, 'Signed');
  m.expiry = iso(30);
  /* planted: the server no longer lets a save say this (Deep Check round 5) */
  const pr = await plantContract(h, W.admin, m);
  assert.equal(pr && pr.ok, true, JSON.stringify(pr));
  const p = await W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body: { on: true, ids: [uid] } });
  assert.equal(p.status, 200, p.text);
  h._psSave = p.json;
  await W.admin.json('/api/users/' + uid, { method: 'PATCH', body: { newPaper: true } });
  const c = await W.unrestricted.json('/api/contracts/MK-B2'); const v = c._v; delete c._v;
  c.redlineText = 'RETAIL SUPPLY\n\n1. Navira Supermarkets lists the goods.\n\n2. Payment is due in thirty days.'; c.format = 'text';
  assert.equal((await W.unrestricted.raw('/api/contracts/MK-B2', { method: 'PUT', body: { contract: c, baseVersion: v } })).status, 200);
  const s = await W.unrestricted.raw('/api/contracts/MK-B2/save-as-template', { method: 'POST', body: { name: 'Zanzibar listing paper' } });
  assert.equal(s.status, 200, s.text);
});
after(async () => { await h.stop(); });

test('search does not name the private template to an un-named admin', async () => {
  const ctl = await W.unrestricted.json('/api/hati-search?q=' + encodeURIComponent('Zanzibar listing'));
  const r = await W.admin.json('/api/hati-search?q=' + encodeURIComponent('Zanzibar listing'));
  const r2 = await W.restricted.json('/api/hati-search?q=' + encodeURIComponent('Zanzibar listing'));
  console.log('named:', JSON.stringify(ctl).slice(0, 300));
  assert.doesNotMatch(JSON.stringify(r), /Zanzibar/, 'admin search: ' + JSON.stringify(r).slice(0, 400));
  assert.doesNotMatch(JSON.stringify(r2), /Zanzibar/, 'restricted search: ' + JSON.stringify(r2).slice(0, 400));
});

test('the private-stream save warns only about steps that apply to it', async () => {
  assert.ok(!(h._psSave.noApprover || []).includes('Sales only rule'),
    'warned about a rule limited to another stream: ' + JSON.stringify(h._psSave.noApprover));
});

test('the 30-day renewal mail of a private contract does not reach an admin it does not name; its named person is told', async () => {
  await W.admin.raw('/api/reminders/run', { method: 'POST', body: {} });
  const about = () => h.mail.sent.filter(m => /Modern Trade Listing Nine/.test((m.subject || '') + (m.text || '')));
  for (let i = 0; i < 60 && !about().length; i++) await new Promise(r => setTimeout(r, 50));
  const leaked = about().filter(m => m.to !== 'everything@example.co.ke');
  assert.equal(leaked.length, 0, 'mailed: ' + leaked.map(m => m.to + ' ' + m.subject).join(' | '));
  assert.ok(about().some(m => m.to === 'everything@example.co.ke'), 'nothing went quieter: the person the stream names is told');
});
