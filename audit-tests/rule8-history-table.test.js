/* SECURITY ROUND 2 — RULE 8 "Never change a record in place without a trace" (7 Dec 2026).
   The checklist's Fix needed: "A separate add-only history table that the database itself refuses to update or delete,
   with before and after." Proof: "The history table only allows adding rows; the database account the app uses cannot
   update or delete them. Each entry shows user, time, before and after."

   Every contract write — any route, the overnight run, even a hand-made change straight into the database file — leaves
   one row in `contract_history`: who (the signed-in person, a link's party, HaTi itself, or null = outside the app),
   when, what kind (create · update · delete) and, for every field that moved, its before and after. Two database
   triggers refuse UPDATE and DELETE on that table for ANY connection, the app's own included. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const open = h => new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
const rowsFor = (h, id) => { const d = open(h);
  try { return d.prepare('SELECT * FROM contract_history WHERE contract_id=? ORDER BY id').all(id)
    .map(r => ({ ...r, actor: r.actor ? JSON.parse(r.actor) : null, changes: JSON.parse(r.changes) })); } finally { d.close(); } };
const userId = (h, email) => { const d = open(h); try { return d.prepare('SELECT id FROM users WHERE email=?').get(email).id; } finally { d.close(); } };
const save = async (client, id, edit) => {
  const full = await client.json('/api/contracts/' + id); const v = full._v; delete full._v;
  edit(full);
  return client.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: full, baseVersion: v } });
};

describe('Rule 8 — every contract change leaves an add-only row with who, when, before and after', () => {
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });

  test('the table and its two refusing triggers exist in the live database', () => {
    const d = open(h);
    try {
      const names = d.prepare("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE tbl_name='contract_history'").all();
      assert.ok(names.some(n => n.type === 'table'), 'no contract_history table');
      const trig = names.filter(n => n.type === 'trigger');
      assert.ok(trig.some(t => /BEFORE\s+UPDATE/i.test(t.sql) && /RAISE\s*\(\s*ABORT/i.test(t.sql)), 'no trigger refusing UPDATE');
      assert.ok(trig.some(t => /BEFORE\s+DELETE/i.test(t.sql) && /RAISE\s*\(\s*ABORT/i.test(t.sql)), 'no trigger refusing DELETE');
    } finally { d.close(); }
  });

  test('every seeded contract has its create row, the whole record as "after"', () => {
    for (const id of ['MK-A1', 'MK-A2', 'MK-B1', 'MK-B2']) {
      const rows = rowsFor(h, id);
      assert.ok(rows.length >= 1, id + ' has no history');
      assert.equal(rows[0].kind, 'create');
      assert.equal(rows[0].changes.record.before, null);
      assert.equal(rows[0].changes.record.after.id, id);
    }
  });

  test("an admin's save is one row: who, when, kind and the field's before and after", async () => {
    const n0 = rowsFor(h, 'MK-A2').length;
    const r = await save(W.admin, 'MK-A2', c => { c.name = 'Raw Milk Collection — renamed'; });
    assert.equal(r.status, 200, r.text);
    const rows = rowsFor(h, 'MK-A2');
    assert.ok(rows.length > n0, 'no row written for the save');
    const last = rows[rows.length - 1];
    assert.equal(last.kind, 'update');
    assert.equal(last.actor.kind, 'user');
    assert.equal(last.actor.id, userId(h, 'admin@example.co.ke'));
    assert.equal(last.actor.name, 'Amina Otieno');
    assert.match(last.actor.via, /^PUT \/api\/contracts\/:id$/);
    assert.match(last.at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    assert.deepEqual(last.changes.name, { before: 'Raw Milk Collection', after: 'Raw Milk Collection — renamed' });
    assert.ok(last.version_after > last.version_before, 'version before/after not kept');
    /* the in-row trail grew by appended lines: the row says how long it was and exactly what was added */
    if (last.changes.audit) assert.ok(Array.isArray(last.changes.audit.after.appended) || Array.isArray(last.changes.audit.after));
  });

  test('ATTACK: the database itself refuses an UPDATE of a history row (any connection, not only the app)', () => {
    const d = open(h);
    try {
      const id = d.prepare("SELECT id FROM contract_history WHERE contract_id='MK-A2' ORDER BY id DESC LIMIT 1").get().id;
      assert.throws(() => d.prepare("UPDATE contract_history SET changes='{}', actor=NULL WHERE id=?").run(id), /add-only/);
      assert.notEqual(d.prepare('SELECT changes FROM contract_history WHERE id=?').get(id).changes, '{}');
    } finally { d.close(); }
  });

  test('ATTACK: the database itself refuses a DELETE of history rows, one or all', () => {
    const d = open(h);
    try {
      const n = d.prepare('SELECT COUNT(*) n FROM contract_history').get().n;
      assert.throws(() => d.prepare("DELETE FROM contract_history WHERE contract_id='MK-A2'").run(), /add-only/);
      assert.throws(() => d.exec('DELETE FROM contract_history'), /add-only/);
      assert.equal(d.prepare('SELECT COUNT(*) n FROM contract_history').get().n, n);
    } finally { d.close(); }
  });

  test('ATTACK (straight into the database file): a hand-made change to a contract row is still written down, by nobody known', () => {
    const d = open(h);
    try {
      const row = d.prepare("SELECT json FROM contracts WHERE id='MK-B2'").get();
      const c = JSON.parse(row.json); c.value = 1;
      d.prepare("UPDATE contracts SET json=?, value=1 WHERE id='MK-B2'").run(JSON.stringify(c));
    } finally { d.close(); }
    const last = rowsFor(h, 'MK-B2').pop();
    assert.equal(last.kind, 'update');
    assert.equal(last.actor, null, 'a write from outside the app must not be pinned on the last person who used it');
    assert.deepEqual(last.changes.value, { before: 78000000, after: 1 });
  });

  test("ANOTHER ROLE: a viewer's refused edit leaves no row; a member's new contract is a create row in their name", async () => {
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vic Viewer', email: 'vic@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    const v = h.client('vic');
    await v.json('/api/login', { method: 'POST', body: { email: 'vic@example.co.ke', password: 'temporary-pass-1' } });
    await v.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'vic-own-pass-99' } });
    const n0 = rowsFor(h, 'MK-A2').length;
    const r = await save(v, 'MK-A2', c => { c.name = 'Viewer was here'; });
    assert.equal(r.status, 403);
    assert.equal(rowsFor(h, 'MK-A2').length, n0, 'a refused write left a history row');

    const fresh = { id: 'MK-HIST-NEW', name: 'Fresh Draft', counterparty: 'Someone Ltd', folder: 'proc', status: 'Draft', value: 10,
      audit: [], signatures: [], comments: [], obligations: [], rounds: [] };
    const c = await W.unrestricted.raw('/api/contracts/MK-HIST-NEW', { method: 'PUT', body: { contract: fresh, baseVersion: 0 } });
    assert.ok(c.status === 200 || c.status === 201, c.status + ' ' + c.text);
    const rows = rowsFor(h, 'MK-HIST-NEW');
    assert.equal(rows[0].kind, 'create');
    assert.equal(rows[0].actor.id, W.users.unrestricted.id);
    assert.equal(rows[0].changes.record.after.name, 'Fresh Draft');
  });

  test('deleting a draft still works, and its history stays — the last row the delete, holding the record as it was', async () => {
    const n0 = rowsFor(h, 'MK-A2').length;
    const del = await W.admin.raw('/api/contracts/MK-A2', { method: 'DELETE' });
    assert.equal(del.status, 200, del.text);
    const d = open(h);
    try { assert.equal(d.prepare("SELECT COUNT(*) n FROM contracts WHERE id='MK-A2'").get().n, 0); } finally { d.close(); }
    const rows = rowsFor(h, 'MK-A2');
    assert.equal(rows.length, n0 + 1, 'history rows were lost or not added');
    const last = rows[rows.length - 1];
    assert.equal(last.kind, 'delete');
    assert.equal(last.actor.id, userId(h, 'admin@example.co.ke'));
    assert.equal(last.changes.record.before.name, 'Raw Milk Collection — renamed');
    assert.equal(last.changes.record.after, null);
  });

  test('a signed contract is still refused a rewrite, and the refusal changes nothing in the history', async () => {
    const n0 = rowsFor(h, 'MK-A1').length;
    await save(W.admin, 'MK-A1', c => { c.redlineText = 'REWRITTEN'; c.value = 1; });
    const rows = rowsFor(h, 'MK-A1');
    for (const r of rows.slice(n0)) { assert.equal(r.changes.redlineText, undefined); assert.equal(r.changes.value, undefined); }
  });
});
