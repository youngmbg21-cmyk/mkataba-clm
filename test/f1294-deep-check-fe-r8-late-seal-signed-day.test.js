/* DEEP CHECK ROUND 8 (fresh eyes) — found 29 Nov 2026, not fixed. Run: node --test test/f1294-deep-check-fe-r8-late-seal-signed-day.test.js
   THE PROMISE: a late seal never reads as a signing today (owner, 10 Nov 2026: "I received the email today but it was
   executed a while back") — the mail says the day signed and the day sealed, and the record keeps the day it was signed.
   THE FAULT: the overnight catch-up (runSealCatchUp → srvSealNow) writes the SEAL's moment as the day it was signed:
   `c.signedAt = at` and `execution.at = at`, both "now", with no `execution.signedOn`. Every reader of the signing day
   (contractSignedAt in the browser, contractSignedOn on the server — the Dossier's "Signed", the PDF's date, the amend
   and renewal readings, reports) reads the catch-up's day; the record says a contract signed four months ago was
   signed today, and EXECUTED_IMMUTABLE then freezes that wrong day for good. Only the mail sentence knows better. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { startHati, seedWorkspace, fixtureContract, FOLDER_A } = require('./helpers');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });
const plantUnsaved = c => {
  const d = new (require('node:sqlite').DatabaseSync)(path.join(h.dataDir, 'hati.db'));
  try {
    d.exec('PRAGMA busy_timeout = 5000');
    const seq = ((d.prepare('SELECT MAX(seq) m FROM contracts').get() || {}).m || 0) + 1;
    d.prepare(`INSERT INTO contracts (id,json,name,counterparty,folder,status,value,expiry,is_upload,seq,version,updated_at,parent_id,contract_no)
      VALUES (?,?,?,?,?,?,?,?,0,?,1,?,NULL,NULL)`).run(c.id, JSON.stringify(c), c.name || '', c.counterparty || '', c.folder || '',
      c.status || '', Number(c.value) || 0, c.expiry || null, seq, new Date().toISOString());
  } finally { d.close(); }
};

test('FE-R8 a contract sealed by the overnight catch-up keeps the day it was signed', async () => {
  const d = new Date(); d.setUTCMonth(d.getUTCMonth() - 4); const at = d.toISOString();
  const c = { ...fixtureContract('MK-FEL', 'Supply Agreement', 'Juno Limited', FOLDER_A, 480000, 'Under Review', '1. TERM\nTwelve months.\n2. PAYMENT\nThirty days.'),
    signerPlan: [
      { id: 'sg-us', party: 'internal', order: 1, name: 'Amina Otieno', email: 'admin@example.co.ke', signed: true, at },
      { id: 'sg-cp', party: 'counterparty', order: 2, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: true, at }],
    signatures: [
      { party: 'internal-planned', name: 'Amina Otieno', email: 'admin@example.co.ke', at, method: 'session-authenticated', form: 'typed' },
      { party: 'counterparty', name: 'Grace Njeri', email: 'grace@client.co.ke', at, method: 'share-link', form: 'typed' }], audit: [] };
  plantUnsaved(c);
  await W.admin.json('/api/reminders/run', { method: 'POST', body: {} });
  await new Promise(r => setTimeout(r, 300));
  const x = await W.admin.json('/api/contracts/MK-FEL');
  assert.equal(x.status, 'Signed', '[control] the catch-up sealed it');
  const signedDay = String((x.execution && x.execution.signedOn) || x.signedAt || '').slice(0, 10);
  assert.equal(signedDay, at.slice(0, 10), `the record says it was signed on ${signedDay} (the seal's day); the last signature landed on ${at.slice(0, 10)}`);
});
