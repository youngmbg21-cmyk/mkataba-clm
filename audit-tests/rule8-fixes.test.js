/* RULE 8 FIXES — the findings of the Rule 8 deep audit (8 Dec 2026, audit-tests/rule8-deep.test.js), each proved for
   every seat: signed out, Viewer, Editor, Admin, a removed person's old session, and a request sent straight to the
   server (every call here is one). Each describe names its finding. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const crypto = require('node:crypto');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const rid = () => crypto.randomBytes(4).toString('hex');
async function world() {
  const h = await H.startHati();
  const W = await H.seedWorkspace(h, { approvalRules: [] });
  const file = path.join(h.dataDir, 'hati.db');
  const db = fn => { const d = new sqlite.DatabaseSync(file); try { d.exec('PRAGMA busy_timeout = 5000'); return fn(d); } finally { d.close(); } };
  const rec = id => db(d => { const r = d.prepare('SELECT json FROM contracts WHERE id=?').get(id); return r ? JSON.parse(r.json) : null; });
  const member = async (name, email, role) => {
    await W.admin.json('/api/users', { method: 'POST', body: { name, email, role, password: 'temporary-pass-1' } });
    const c = h.client(email);
    await c.json('/api/login', { method: 'POST', body: { email, password: 'temporary-pass-1' } });
    await c.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'own-pass-' + rid() } });
    return c;
  };
  W.viewer = await member('Vera Viewer', 'vera@example.co.ke', 'viewer');
  /* a removed admin whose old session is kept */
  W.gone = await member('Gita Gone', 'gita@example.co.ke', 'admin');
  const gid = db(d => d.prepare("SELECT id FROM users WHERE email='gita@example.co.ke'").get().id);
  await W.admin.raw('/api/users/' + gid, { method: 'DELETE' });
  W.anon = h.client('anon-' + rid());
  const save = async (client, id, edit) => {
    const full = await W.admin.json('/api/contracts/' + id); const v = full._v; delete full._v;
    edit(full);
    return client.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: full, baseVersion: v } });
  };
  return { h, W, db, rec, save, member };
}
const signedOf = (id, extra = {}) => ({ ...H.fixtureContract(id, 'Signed ' + id, 'Party ' + id, H.FOLDER_A, 1000000, 'Signed'),
  signatures: [{ id: 'sig-' + id, name: 'Sam Signer', party: 'counterparty', at: '2026-11-01T10:00:00.000Z', method: 'typed' }],
  signedAt: '2026-11-01', ...extra });

describe('D10 — a signed contract is never deleted as a sample, nor by any other bulk or automatic door', () => {
  let X;
  before(async () => {
    X = await world();
    await H.plantRecord(X.h, signedOf('MK-D10-S'));
    await H.plantRecord(X.h, { ...signedOf('MK-D10-M'), seeded: true });                 /* marked before the fix */
    await H.plantRecord(X.h, { ...H.fixtureContract('MK-D10-DEMO', 'Demo', 'Demo Co', H.FOLDER_A, 1, 'Signed'), seeded: true, hash: 'PRE-SEEDED' });
    await H.plantRecord(X.h, { ...H.fixtureContract('MK-D10-HOLD', 'Held demo', 'Demo Co', H.FOLDER_A, 1, 'Draft'), seeded: true,
      hold: { at: new Date().toISOString(), by: 'Amina Otieno', why: 'dispute' } });
  });
  after(async () => { await X.h.stop(); });

  test('marking a signed contract as a sample: refused for every seat', async () => {
    const { W, save, rec } = X;
    assert.equal((await save(W.anon, 'MK-D10-S', c => { c.seeded = true; })).status, 401, 'signed out');
    assert.equal((await save(W.gone, 'MK-D10-S', c => { c.seeded = true; })).status, 401, 'removed admin, old session');
    assert.equal((await save(W.viewer, 'MK-D10-S', c => { c.seeded = true; })).status, 403, 'Viewer');
    const ed = await save(W.unrestricted, 'MK-D10-S', c => { c.seeded = true; });
    assert.equal(ed.status, 409, 'Editor'); assert.equal(ed.json.sampleMark, true);
    const ad = await save(W.admin, 'MK-D10-S', c => { c.seeded = true; });
    assert.equal(ad.status, 409, 'Admin'); assert.equal(ad.json.sampleMark, true);
    assert.notEqual(rec('MK-D10-S').seeded, true);
  });

  test('a NEW contract cannot be born a sample by a save either; a sample keeps its stamp through a save', async () => {
    const { W, save, rec } = X;
    const fresh = { ...H.fixtureContract('MK-D10-NEW', 'New', 'New Co', H.FOLDER_A, 1, 'Draft'), seeded: true };
    const r = await W.admin.raw('/api/contracts/MK-D10-NEW', { method: 'PUT', body: { contract: fresh, baseVersion: 0 } });
    assert.equal(r.status, 409);
    assert.equal(rec('MK-D10-NEW'), null);
    const ok = await save(W.admin, 'MK-D10-DEMO', c => { c.lastAction = '8 Dec 2026'; });
    assert.equal(ok.status, 200, ok.text);
    assert.equal(rec('MK-D10-DEMO').seeded, true, 'a real sample keeps its stamp');
  });

  test('Clear samples: refused for every seat but an admin; an admin\'s clears the demo, keeps a signed one and a held one, and says so', async () => {
    const { W, rec } = X;
    const clear = c => c.raw('/api/demo/clear', { method: 'POST', body: {} });
    assert.equal((await clear(W.anon)).status, 401);
    assert.equal((await clear(W.gone)).status, 401);
    assert.equal((await clear(W.viewer)).status, 403);
    assert.equal((await clear(W.unrestricted)).status, 403);
    const r = await clear(W.admin);
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.removed, ['MK-D10-DEMO'], 'only the real sample went');
    assert.deepEqual(r.json.keptSigned, ['MK-D10-M']);
    assert.deepEqual(r.json.keptHeld, ['MK-D10-HOLD']);
    assert.ok(rec('MK-D10-M') && rec('MK-D10-HOLD'));
  });

  test('HOLDS (already true before the fix): the keeping run deletes a signed contract only once its keeping period is over, never one on hold, and only an admin\'s', async () => {
    const { W, h, rec, db } = X;
    await H.plantRecord(h, signedOf('MK-D10-OLD', { expiry: '2000-01-31' }));
    await H.plantRecord(h, signedOf('MK-D10-LIVE', { expiry: '2099-01-31' }));
    await H.plantRecord(h, signedOf('MK-D10-OLDHOLD', { expiry: '2000-01-31', hold: { at: new Date().toISOString(), by: 'Amina Otieno', why: 'dispute' } }));
    const rule = await W.admin.raw('/api/keeping/' + H.FOLDER_A, { method: 'PUT', body: { years: 1, then: 'delete' } });
    assert.equal(rule.status, 200, rule.text);
    const body = { act: 'delete', ids: ['MK-D10-OLD', 'MK-D10-LIVE', 'MK-D10-OLDHOLD', 'MK-D10-S'] };
    const run = c => c.raw('/api/keeping/' + H.FOLDER_A + '/run', { method: 'POST', body });
    assert.equal((await run(W.anon)).status, 401);
    assert.equal((await run(W.gone)).status, 401);
    assert.equal((await run(W.viewer)).status, 403);
    assert.equal((await run(W.unrestricted)).status, 403);
    const r = await run(W.admin);
    assert.equal(r.status, 200, r.text);
    assert.deepEqual(r.json.done.filter(x => x.startsWith('MK-D10')), ['MK-D10-OLD'], 'only the one past its period');
    assert.ok(rec('MK-D10-LIVE') && rec('MK-D10-OLDHOLD') && rec('MK-D10-S'), 'live, held and signed-recent kept');
    /* the deletion leaves its trace: the keeping trail and the history table's delete row holding the record */
    db(d => {
      assert.ok(d.prepare("SELECT 1 FROM keeping_acts WHERE kind='delete' AND contract_id='MK-D10-OLD'").get(), 'keeping trail');
      const last = d.prepare("SELECT kind, changes FROM contract_history WHERE contract_id='MK-D10-OLD' ORDER BY id DESC").get();
      assert.equal(last.kind, 'delete');
      assert.equal(JSON.parse(last.changes).record.before.id, 'MK-D10-OLD');
    });
    await W.admin.raw('/api/keeping/' + H.FOLDER_A, { method: 'PUT', body: { years: null } });
  });

  test('the import queue never queues, nor writes onto, a contract signed in HaTi that a save marked for reading', async () => {
    const { W, h, rec, save } = X;
    const words = 'SUPPLY AGREEMENT. '.repeat(30);
    await H.plantRecord(h, signedOf('MK-D10-IMP', { source: 'upload', upload: { fileHash: 'f'.repeat(64), extractedText: words },
      metadata: { value: 1000000, currency: 'KES', contractType: 'supply' } }));
    const marked = await save(W.admin, 'MK-D10-IMP', c => { c.migration = { reading: 'queued', batch: 'b1' }; });
    const was = rec('MK-D10-IMP');
    assert.equal(marked.status, 200, 'the reading mark itself is no frozen field: ' + marked.text);
    for (const c of [W.anon, W.gone]) assert.equal((await c.raw('/api/import/read', { method: 'POST', body: { items: [{ contractId: 'MK-D10-IMP', text: words }] } })).status, 401);
    for (const c of [W.viewer]) assert.equal((await c.raw('/api/import/read', { method: 'POST', body: { items: [{ contractId: 'MK-D10-IMP', text: words }] } })).status, 403);
    for (const c of [W.unrestricted, W.admin]) {
      const r = await c.raw('/api/import/read', { method: 'POST', body: { items: [{ contractId: 'MK-D10-IMP', text: words }] } });
      assert.equal(r.status, 200, r.text);
      assert.deepEqual(r.json.queued, [], 'a signed contract is not queued for reading');
    }
    assert.deepEqual(rec('MK-D10-IMP').metadata, was.metadata, 'its frozen details stand');
  });
});
