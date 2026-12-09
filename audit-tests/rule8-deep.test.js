/* RULE 8, DEEP AUDIT — "Never change a record in place without a trace" (8 Dec 2026, read-only audit).
   Attacks the round-2 history table (contract_history + its triggers), the erase permit (history_permit,
   history_redactions, POST /api/people/erase), signed contracts and the seal, from each seat: Viewer, Editor, Admin,
   a removed person's old session, someone sending requests straight to the server, and someone holding the database
   file or the app's own database login (SQLite has no logins: whoever can open the file can do anything the app can).
   House style (audit-tests/rule16-loops.test.js): a test that proves a weakness asserts it and says "GAP (R8-D<n>)" in
   its name; when the fix lands it is FLIPPED to "FIXED (was GAP …)", never deleted. "HOLDS" = the attack failed.
   No app code is changed by this file. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const sqlite = require('node:sqlite');
const H = require('../test/helpers');

const sha = s => crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
/* the server's seal string for a sealVersion-1 paper of ours (srvSealString, server.js), copied so the test can show that
   anyone holding the file can make a seal of their own; test 'seal formula' first proves it equals the server's */
const sealOf = c => sha(JSON.stringify({ id: c.id, firstParty: (c.execution && c.execution.firstParty) || '', counterparty: c.counterparty,
  value: c.value, valueType: c.valueType, content: 'text:' + ((c.execution && c.execution.textHash) || ''), signedAt: (c.execution && c.execution.at) || '' }));
const ORG = 'Highland Corporate Ltd';
const sealed = (id, name, cp, value, extra = {}) => {
  const c = { ...H.fixtureContract(id, name, cp, H.FOLDER_A, value, 'Signed'), signedAt: '2026-11-01',
    execution: { at: '2026-11-01T10:00:00.000Z', firstParty: ORG, textHash: sha('signed words of ' + id), html: '<p>signed</p>' },
    sealVersion: 1, ...extra };
  c.hash = sealOf(c);
  return c;
};

describe('Rule 8 deep audit — history, the erase permit, signed contracts, the seal', () => {
  let h, W, adminId;
  const file = () => path.join(h.dataDir, 'hati.db');
  const db = fn => { const d = new sqlite.DatabaseSync(file()); try { d.exec('PRAGMA busy_timeout = 5000'); return fn(d); } finally { d.close(); } };
  const rec = id => db(d => { const r = d.prepare('SELECT json FROM contracts WHERE id=?').get(id); return r ? JSON.parse(r.json) : null; });
  const hist = id => db(d => d.prepare('SELECT * FROM contract_history WHERE contract_id=? ORDER BY id').all(id));
  /* since the fix (8 Dec 2026) an erase is previewed first, with a reason, and that exact preview confirmed */
  const erase = (client, body) => client.raw('/api/people/erase/preview', { method: 'POST', body: { reason: 'request', ...body } });
  const eraseAll = async (client, body) => {
    const p = await erase(client, body); if (p.status !== 200) return p;
    return client.raw('/api/people/erase', { method: 'POST', body: { previewId: p.json.previewId, confirm: p.json.confirm } });
  };
  const save = async (client, id, edit) => {
    const full = await client.json('/api/contracts/' + id); const v = full._v; delete full._v;
    edit(full);
    return client.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: full, baseVersion: v } });
  };
  const member = async (name, email, role) => {
    await W.admin.json('/api/users', { method: 'POST', body: { name, email, role, password: 'temporary-pass-1' } });
    const c = h.client(email);
    await c.json('/api/login', { method: 'POST', body: { email, password: 'temporary-pass-1' } });
    await c.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'own-pass-' + rid() } });
    return c;
  };
  const rid = () => crypto.randomBytes(4).toString('hex');

  before(async () => {
    h = await H.startHati();
    W = await H.seedWorkspace(h, { approvalRules: [] });
    adminId = (await W.admin.json('/api/bootstrap')).me.id;
    W.viewer = await member('Vera Viewer', 'vera@example.co.ke', 'viewer');
    /* the contracts each attack aims at, planted so their create rows are in the history table */
    await H.plantRecord(h, sealed('MK-S1', 'Sealed Supply', 'Sealco Ltd', 1000000));
    await H.plantRecord(h, sealed('MK-S2', 'Second Sealed Supply', 'Sealco Ltd', 2000000));
    await H.plantRecord(h, H.fixtureContract('MK-N1', 'Flour Draft', 'Nyeri Millers', H.FOLDER_A, 900000, 'Under Review'));
    await H.plantRecord(h, sealed('MK-N2', 'Flour Supply', 'Nyeri Millers', 800000));
    await H.plantRecord(h, { ...H.fixtureContract('MK-P1', 'Packaging Draft', 'Box Co', H.FOLDER_A, 700000, 'Under Review'), expiry: '2031-03-15',
      obligations: [{ id: 'ob-p1', title: 'Deliver boxes', due: '2031-03-15', whose: 'theirs' }] });
    await H.plantRecord(h, sealed('MK-P2', 'Packaging Supply', 'Box Co', 600000, { expiry: '2031-03-15',
      obligations: [{ id: 'ob-p2', title: 'Pay the first invoice', due: '2031-03-15', whose: 'ours' }] }));
    await H.plantRecord(h, { ...H.fixtureContract('MK-E1', 'Email Draft', 'Mail Co', H.FOLDER_A, 500000, 'Under Review'),
      participants: [{ id: 'pt-jo', name: 'Jo Kamau', email: 'jo@mail.example', role: 'cpmain' },
        { id: 'pt-mojo', name: 'Mojo Wanjiru', email: 'mojo@mail.example', role: 'cpsign' }] });
    /* since D9 a line planted from outside is chained (as "written outside HaTi") at HaTi's next write: make one, so the
       attacks below meet lines HaTi has already recorded */
    assert.equal((await W.admin.raw('/api/contracts/MK-CHAIN', { method: 'PUT', body: { contract: H.fixtureContract('MK-CHAIN', 'Chain Start', 'Chain Co', H.FOLDER_A, 1, 'Under Review'), baseVersion: 0 } })).status, 200);
  });
  after(async () => { await h.stop(); });

  /* ================= STEP 2 — THE ERASE PERMIT ================= */

  test('HOLDS (2.1, routes): a Viewer, an Editor, the signed-out and a removed admin\'s old session cannot erase; no permit is left', async () => {
    assert.equal((await erase(W.viewer, { email: 'jo@mail.example', kind: 'contact' })).status, 403, 'Viewer');
    assert.equal((await erase(W.unrestricted, { email: 'jo@mail.example', kind: 'contact' })).status, 403, 'Editor');
    assert.equal((await erase(h.client('nobody'), { email: 'jo@mail.example', kind: 'contact' })).status, 401, 'signed out');
    const gone = await member('Gita Gone', 'gita@example.co.ke', 'admin');
    const gid = db(d => d.prepare("SELECT id FROM users WHERE email='gita@example.co.ke'").get().id);
    assert.equal((await W.admin.raw('/api/users/' + gid, { method: 'DELETE' })).status, 200);
    assert.equal((await erase(gone, { email: 'jo@mail.example', kind: 'contact' })).status, 401, 'removed admin, old session');
    /* nothing in the body can name, extend or reuse a permit: the route's shape refuses an unknown field */
    const forged = await erase(W.admin, { email: 'nobody-holds@nowhere.example', kind: 'contact', permit: 'erase', reason: 'erase', why: 'x' });
    assert.equal(forged.status, 400, 'extra fields refused: ' + forged.status);
    assert.equal(db(d => d.prepare('SELECT COUNT(*) n FROM history_permit').get().n), 0, 'no permit outlives a request');
    assert.equal(rec('MK-E1').participants[0].email, 'jo@mail.example', 'nothing was erased');
  });

  /* HONEST (owner, 8 Dec 2026): anyone who can open the database file can always change it. The fix is that the change
     is REFUSED where a rule can refuse it, and otherwise NAMED to an admin — never that it "cannot be changed". */
  const verifyNow = () => W.admin.json('/api/history/verify');
  test('FIXED (was GAP R8-D1, 2.1 database): a permit with no erase is refused; one minted WITH a made-up erase still lets the file rewrite a line — and the history check names both the rewritten line and the log line HaTi never wrote', async () => {
    const row = hist('MK-S2')[0];
    db(d => {
      assert.throws(() => d.prepare("UPDATE contract_history SET changes='{}' WHERE id=?").run(row.id), /add-only/, 'no permit: refused');
      assert.throws(() => d.prepare("INSERT INTO history_permit (id, reason) VALUES (1, 'erase')").run(), /names its erase record/, 'a permit that names no erase: refused');
      d.prepare("INSERT INTO history_permit (id, reason, erase_id) VALUES (1, 'erase', 'made-up')").run();
      d.prepare('UPDATE contract_history SET changes=? WHERE id=?').run(JSON.stringify({ record: { before: null, after: { id: 'MK-S2', value: 1 } } }), row.id);
      d.prepare('DELETE FROM history_permit').run();
    });
    assert.equal(JSON.parse(hist('MK-S2')[0].changes).record.after.value, 1, 'with the file, the line CAN still be rewritten (said, not hidden)');
    const r = await verifyNow();
    assert.equal(r.ok, false);
    assert.ok(r.problems.some(p => p.kind === 'edited' && p.historyId === row.id), 'the rewritten line is named: ' + JSON.stringify(r.counts));
    assert.ok(r.problems.some(p => p.kind === 'rewrite-log-outside-hati' && p.historyId === row.id), 'and its log line, which HaTi never wrote');
  });

  test('FIXED (was GAP R8-D2, 2.1/2.5 database): a forged actor in the log, a silenced rewrite (its trigger dropped) and INSERT OR REPLACE — the replace is refused, the rest named, and the dropped protection is named too', async () => {
    const [a, b] = hist('MK-S1');
    db(d => {
      d.prepare("INSERT INTO history_actor (id, actor) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET actor=excluded.actor")
        .run(JSON.stringify({ kind: 'user', id: 'u_someone_else', name: 'Kofi Innocent', via: 'POST /api/people/erase' }));
      d.prepare("INSERT INTO history_permit (id, reason, erase_id) VALUES (1, 'erase', 'made-up-2')").run();
      d.prepare("UPDATE contract_history SET changes='{\"forged\":1}' WHERE id=?").run(a.id);
      d.prepare('UPDATE history_actor SET actor=NULL').run();
      d.exec('DROP TRIGGER contract_history_redacted');
      if (b) d.prepare("UPDATE contract_history SET changes='{\"forged\":2}' WHERE id=?").run(b.id);
      d.prepare('DELETE FROM history_permit').run();
    });
    const lid = db(d => d.prepare('SELECT id FROM history_redactions WHERE history_id=?').get(a.id).id);
    assert.throws(() => db(d => d.prepare("INSERT OR REPLACE INTO history_redactions (id, history_id, contract_id, at, actor, reason) VALUES (?, ?, 'MK-S1', '2000-01-01T00:00:00Z', NULL, 'erase')").run(lid, a.id)),
      /never replaced/, 'INSERT OR REPLACE on the log: refused');
    const r = await verifyNow();
    const has = (k, f) => r.problems.some(p => p.kind === k && f(p));
    assert.ok(has('rewrite-log-outside-hati', p => p.redactionLogId === lid), 'the forged "Kofi Innocent" log line is named as not HaTi\'s');
    assert.ok(has('edited', p => p.historyId === a.id));
    if (b) assert.ok(has('edited', p => p.historyId === b.id), 'the silenced rewrite is named all the same');
    assert.ok(has('protection-missing-now', p => p.name === 'contract_history_redacted'), 'and the dropped protection: ' + JSON.stringify(r.counts));
  });

  test('FIXED (was GAP R8-D3, 2.2 broad match): a COMPANY\'s name typed as the person\'s name is refused; the draft and the signed contract\'s history keep their counterparty', async () => {
    const h0 = hist('MK-N2').map(r => r.changes);
    const r = await erase(W.admin, { email: 'ghost-n@nowhere.example', kind: 'contact', name: 'Nyeri Millers' });
    assert.equal(r.status, 400, 'a typed name is free text, never a target: ' + r.text);
    const o = await W.admin.raw('/api/people/erase', { method: 'POST', body: { email: 'ghost-n@nowhere.example', kind: 'contact', name: 'Nyeri Millers' } });
    assert.equal(o.status, 400, 'nor through the old one-step door');
    assert.equal(rec('MK-N1').counterparty, 'Nyeri Millers', 'the draft still says who it is with');
    assert.equal(rec('MK-N2').counterparty, 'Nyeri Millers');
    assert.deepEqual(hist('MK-N2').slice(0, h0.length).map(r => r.changes), h0, 'the signed contract\'s history is unchanged');
    assert.equal(JSON.parse(hist('MK-N2')[0].changes).record.after.counterparty, 'Nyeri Millers');
  });

  test('FIXED (was GAP R8-D4, 2.2 substring): erasing jo@mail.example leaves mojo@mail.example, another person, whole', async () => {
    const r = await eraseAll(W.admin, { email: 'jo@mail.example', kind: 'contact' });
    assert.equal(r.status, 200, r.text);
    const by = id => rec('MK-E1').participants.find(p => p.id === id);
    assert.equal(by('pt-mojo').email, 'mojo@mail.example', 'the other person\'s address is whole');
    assert.equal(by('pt-mojo').name, 'Mojo Wanjiru');
    assert.equal(by('pt-jo').email, r.json.placeholder.email, 'Jo\'s own address went');
  });

  test('FIXED (was GAP R8-D5, 2.3 meaning): a "phone" that is a date is refused; end dates and duty due dates stand, on the signed contract and in its history', async () => {
    const r = await erase(W.admin, { email: 'ghost-p@nowhere.example', kind: 'contact', phone: '2031-03-15' });
    assert.equal(r.status, 400, 'a typed phone is free text, never a target: ' + r.text);
    assert.equal(rec('MK-P1').expiry, '2031-03-15'); assert.equal(rec('MK-P1').obligations[0].due, '2031-03-15');
    const signed = rec('MK-P2');
    assert.equal(signed.expiry, '2031-03-15'); assert.equal(signed.obligations[0].due, '2031-03-15', 'the payment duty keeps its due date');
    assert.equal(JSON.parse(hist('MK-P2')[0].changes).record.after.expiry, '2031-03-15', 'the history still says it was made with its end date');
  });

  test('HOLDS (2.3 seal): the seal still verifies after these erasures; the seal formula here is the server\'s own', async () => {
    for (const id of ['MK-S1', 'MK-N2', 'MK-P2']) {
      const c = await W.novalues.json('/api/contracts/' + id);
      assert.equal(c._sealRecordOk, true, id + ': the server\'s own seal check');
      assert.equal(sealOf(rec(id)), rec(id).hash, id + ': this file\'s copy of the formula agrees');
    }
  });

  test('FIXED (was GAP R8-D6, 2.4): an erasure\'s record says who, when, the reason and the kinds — never what was taken — and cannot be changed', async () => {
    await H.plantRecord(h, { ...H.fixtureContract('MK-D6', 'Desta Draft', 'D6 Co', H.FOLDER_A, 1, 'Under Review'),
      participants: [{ id: 'pt-pd', name: 'Pia Desta', email: 'pia-d6@outside.example', phone: '+46 70 444 55 66', role: 'cpmain' }] });
    const r = await eraseAll(W.admin, { email: 'pia-d6@outside.example', kind: 'contact', reason: 'legal' });
    assert.equal(r.status, 200, r.text);
    db(d => {
      const e = d.prepare('SELECT * FROM erase_records WHERE id=?').get(r.json.eraseId);
      assert.equal(e.by_id, adminId); assert.ok(e.at);
      assert.equal(e.reason, 'legal', 'the reason is kept');
      assert.deepEqual(JSON.parse(e.categories), ['email', 'name', 'phone'], 'and the kinds of detail');
      /* the erased name, address and phone number, whole (9 Dec 2026: a bare "444" also matched the record's own random
         ids and hashes, about one run in sixty — the phone is looked for as the number it is, in any spacing) */
      assert.ok(!/pia|desta|outside\.example|444\D?55\D?66/i.test(JSON.stringify(e)), 'the erased text is not kept');
      assert.throws(() => d.prepare("UPDATE erase_records SET reason='other'").run(), /add-only/);
      assert.throws(() => d.prepare('DELETE FROM erase_records').run(), /add-only/);
      const cols = d.prepare('PRAGMA table_info(history_redactions)').all().map(c => c.name);
      assert.ok(cols.includes('erase_id'), 'each history rewrite names its erase record');
      const act = d.prepare("SELECT * FROM account_acts WHERE kind='erased' ORDER BY id DESC").get();
      assert.match(act.detail, /legal duty/, 'the company trail says why');
      assert.ok(!/pia|desta/i.test(JSON.stringify(act)));
    });
  });

  test('FIXED (was GAP R8-D7, 2.6): an admin who renamed themself cannot erase their OLD name; an erase of someone who acted waits for a different admin', async () => {
    const trail0 = JSON.stringify(rec('MK-A2').audit);
    const r0 = await W.admin.raw('/api/users/' + adminId, { method: 'PATCH', body: { name: 'Amina Renamed' } });
    assert.equal(r0.status, 200, r0.text);
    const r = await erase(W.admin, { email: 'ghost-a@nowhere.example', kind: 'contact', name: 'Amina Otieno' });
    assert.equal(r.status, 400, 'a typed name is never a target');
    assert.equal((await erase(W.admin, { userId: adminId })).status, 400, 'nor is the admin themself');
    assert.equal(JSON.stringify(rec('MK-A2').audit), trail0, 'the visible trail is unchanged');
    const mine = db(d => d.prepare('SELECT actor FROM contract_history WHERE actor IS NOT NULL').all()).map(x => JSON.parse(x.actor)).filter(a => a.id === adminId);
    assert.ok(mine.some(a => a.name === 'Amina Otieno'), 'the history table\'s actor names stand');
    await W.admin.raw('/api/users/' + adminId, { method: 'PATCH', body: { name: 'Amina Otieno' } });
    /* the erase of a member who acted (the Editor, by their sheet) waits for a second admin: here there is none but Amina */
    const ed = db(d => d.prepare("SELECT id FROM users WHERE name='Unrestricted Legal'").get().id);
    const acted = await save(W.unrestricted, 'MK-N1', c => { c.lastAction = 'edited by the Editor'; });
    assert.equal(acted.status, 200, acted.text);
    const p = await erase(W.admin, { userId: ed });
    assert.equal(p.status, 200, p.text);
    if (p.json.needsSecondAdmin) {
      const w = await W.admin.raw('/api/people/erase', { method: 'POST', body: { previewId: p.json.previewId, confirm: p.json.confirm } });
      assert.equal(w.status, 202, 'it waits');
      assert.ok(db(d => d.prepare('SELECT 1 FROM users WHERE id=?').get(ed)), 'nothing done while it waits');
    } else assert.fail('an Editor who saved contracts acted in the history: ' + JSON.stringify(p.json));
  });

  /* ================= STEP 3 — THE HISTORY TABLE ================= */

  test('FIXED (was GAP R8-D8, 3.1): INSERT OR REPLACE is refused; DROP TRIGGER from another program still works on the file — and is named now, and loudly at the next start', async () => {
    const [row] = hist('MK-A1');
    assert.throws(() => db(d => d.prepare(`INSERT OR REPLACE INTO contract_history (id, contract_id, at, kind, actor, version_before, version_after, changes)
        VALUES (?, 'MK-A1', ?, 'create', NULL, NULL, 1, '{"record":{"before":null,"after":{"value":1}}}')`).run(row.id, row.at)), /never replaced/, 'refused');
    assert.notEqual(JSON.parse(hist('MK-A1')[0].changes).record.after.value, 1, 'the line stands');
    db(d => { d.exec('DROP TRIGGER contract_history_no_delete'); d.prepare('DELETE FROM contract_history WHERE contract_id=?').run('MK-B1'); });
    assert.equal(hist('MK-B1').length, 0, 'with the file, a whole history CAN still be deleted (said, not hidden)');
    const r = await verifyNow();
    assert.ok(r.problems.some(p => p.kind === 'protection-missing-now' && p.name === 'contract_history_no_delete'));
    assert.ok(r.counts.deleted >= 1, 'the deleted lines are named');
    /* a restart on this file says it at once, writes it down and shows it to the admin */
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-d8r-'));
    db(d => d.exec(`VACUUM INTO '${path.join(dir, 'hati.db')}'`));
    const h2 = await H.startHati({ HATI_DATA: dir });
    try {
      assert.match(h2.log(), /PROTECTION MISSING AT START: [^\n]*contract_history_no_delete \(removed\)/);
      const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db'));
      try {
        assert.ok(d.prepare("SELECT 1 FROM sqlite_master WHERE name='contract_history_no_delete'").get(), 'put back');
        assert.ok(d.prepare("SELECT 1 FROM integrity_events WHERE kind='protection-removed' AND detail LIKE '%contract_history_no_delete%'").get(), 'and written down');
      } finally { d.close(); }
    } finally { await h2.stop(); fs.rmSync(dir, { recursive: true, force: true }); }
  });

  test('FIXED (was GAP R8-D9, 3.1/3.4): a forged row with an old date and anyone\'s name, the rewrites and the deleted history are all named by the history check, to an admin, and at a restart', async () => {
    db(d => d.prepare(`INSERT INTO contract_history (contract_id, at, kind, actor, version_before, version_after, changes)
      VALUES ('MK-A1', '2001-01-01T00:00:00.000Z', 'update', ?, 1, 2, '{"value":{"before":48000000,"after":1}}')`)
      .run(JSON.stringify({ kind: 'user', id: 'u_x', name: 'Kofi Innocent', via: 'PUT /api/contracts/:id' })));
    const forgedId = db(d => d.prepare("SELECT id FROM contract_history WHERE at='2001-01-01T00:00:00.000Z'").get().id);
    assert.equal((await W.viewer.raw('/api/history/verify')).status, 403, 'a Viewer cannot run it');
    const r = await W.admin.json('/api/history/verify');
    assert.equal(r.ok, false);
    const named = k => r.problems.filter(p => p.kind === k).map(p => p.historyId);
    assert.ok(named('not-yet-chained').includes(forgedId) || named('written-outside-hati').includes(forgedId), 'the forged row is named: ' + JSON.stringify(r.counts));
    assert.ok(r.counts.edited >= 1, 'the rewritten rows (D1, D2, D8) are named');
    assert.ok(r.counts.deleted >= 1, 'MK-B1\'s deleted history is named');
    assert.ok(r.counts['rewrite-without-erase'] === undefined || r.counts['rewrite-without-erase'] >= 0);
    assert.equal((await W.admin.json('/api/bootstrap')).integrity.history.ok, false, 'the admin\'s warning is up');
    /* a restart on a copy of this file says it at once */
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-d9r-'));
    db(d => d.exec(`VACUUM INTO '${path.join(dir, 'hati.db')}'`));
    const h2 = await H.startHati({ HATI_DATA: dir });
    try { assert.match(h2.log(), /HISTORY CHECK FAILED AT START/); } finally { await h2.stop(); fs.rmSync(dir, { recursive: true, force: true }); }
    /* honest: the check names the change, it does not undo it — the forged row still stands */
    assert.ok(hist('MK-A1').find(x => x.at.startsWith('2001')), 'nothing repaired: holding the file still lets someone change it');
  });

  test('HOLDS (3.2): a forged trail line in a save is stamped with the saver\'s name and the server\'s time; the history row names the saver', async () => {
    const r = await save(W.unrestricted, 'MK-A2', c => { c.audit = c.audit.concat([{ at: '2001-01-01T00:00:00Z', user: 'Kofi Innocent', action: 'Approved', detail: 'forged' }]);
      c.actor = { kind: 'user', id: 'u_x', name: 'Kofi Innocent' }; c.name = 'Raw Milk Collection v2'; });
    assert.equal(r.status, 200, r.text);
    const line = rec('MK-A2').audit.find(a => a.detail === 'forged');
    assert.equal(line.user, 'Unrestricted Legal');
    assert.ok(!line.at.startsWith('2001'), 'the server\'s time');
    const last = hist('MK-A2').pop();
    assert.equal(JSON.parse(last.actor).name, 'Unrestricted Legal');
    assert.ok(!last.at.startsWith('2001'));
  });

  test('HOLDS (3.3): the trail kept inside the contract row only grows through a save — an old line cannot be dropped or reworded', async () => {
    const was = rec('MK-A2').audit;
    const r = await save(W.admin, 'MK-A2', c => { c.audit = [{ ...c.audit[0], detail: 'reworded' }]; });
    assert.ok(r.status === 200 || r.status === 409, r.status + ' ' + r.text);
    const now = rec('MK-A2').audit;
    assert.ok(now.length >= was.length, 'no line lost');
    assert.deepEqual(now.slice(0, was.length).map(a => a.detail), was.map(a => a.detail), 'no line reworded');
  });

  /* ================= STEP 4 — SIGNED CONTRACTS ================= */

  test('HOLDS (4.1): on a signed contract an Admin cannot rename, re-word, change the value or the signers, or delete it', async () => {
    const was = rec('MK-S1');
    await save(W.admin, 'MK-S1', c => { c.name = 'Renamed'; c.value = 1; c.counterparty = 'Other Ltd'; c.redlineText = 'NEW WORDS';
      c.signerPlan = [{ id: 'sg-x', party: 'counterparty', order: 1, name: 'Someone Else', email: 'x@x.example' }]; c.expiry = '2099-01-01'; });
    const now = rec('MK-S1');
    for (const k of ['name', 'value', 'counterparty', 'redlineText', 'expiry', 'hash']) assert.deepEqual(now[k], was[k], k + ' changed');
    assert.deepEqual(now.signerPlan, was.signerPlan, 'signers changed');
    assert.equal((await W.admin.raw('/api/contracts/MK-S1', { method: 'DELETE' })).status, 409);
    assert.ok(rec('MK-S1'), 'still there');
  });

  test('HOLDS (4.2): an amendment is a new linked record; the signed original is untouched', async () => {
    const was = JSON.stringify(rec('MK-S1'));
    const am = { ...H.fixtureContract('MK-S1-A1', 'Sealed Supply — Amendment 1', 'Sealco Ltd', H.FOLDER_A, 1200000, 'Draft'),
      parentId: 'MK-S1', relation: 'amendment' };
    const r = await W.admin.raw('/api/contracts/MK-S1-A1', { method: 'PUT', body: { contract: am, baseVersion: 0 } });
    assert.ok(r.status === 200 || r.status === 201, r.status + ' ' + r.text);
    assert.equal(rec('MK-S1-A1').parentId, 'MK-S1');
    const now = rec('MK-S1'); delete now.audit; const w = JSON.parse(was); delete w.audit;
    assert.deepEqual(now, w, 'the signed original did not change');
  });

  test('FIXED (was GAP R8-D10, 4.1/4.3): an Editor cannot mark a signed contract as a "sample", and Clear samples never deletes a signed one already marked', async () => {
    const r = await save(W.unrestricted, 'MK-N2', c => { c.seeded = true; });
    assert.equal(r.status, 409, r.text);
    assert.equal(r.json.sampleMark, true);
    assert.notEqual(rec('MK-N2').seeded, true, 'the flag was not taken');
    /* already marked (straight in the file, or from before the fix): Clear samples keeps it and says so */
    await H.plantRecord(h, { ...rec('MK-N2'), seeded: true });
    const del = await W.admin.json('/api/demo/clear', { method: 'POST', body: {} });
    assert.ok(!del.removed.includes('MK-N2'), 'the signed contract was not deleted');
    assert.ok(del.keptSigned.includes('MK-N2'), 'and the answer says it was kept as signed');
    assert.ok(rec('MK-N2'), 'still there');
  });

  /* ================= STEP 4.4 / 4.5 / STEP 5 — THE SEAL AND DATABASE ACCESS ================= */

  test('FIXED (was GAP R8-D11, 4.4/4.5/5): with the database file, the value of an OLD (v1) sealed contract is changed and its plain seal re-made — the v1 seal still reads intact (old seals are kept as they are, by the owner\'s rule), but the history check now names the change as written outside HaTi; a NEW seal is keyed and cannot be re-made (rule8-fixes D11/D12)', async () => {
    db(d => {
      const c = JSON.parse(d.prepare("SELECT json FROM contracts WHERE id='MK-S1'").get().json);
      c.value = 1; c.metadata = { ...(c.metadata || {}), value: 1 };
      c.hash = sealOf(c);
      d.prepare("UPDATE contracts SET json=?, value=1 WHERE id='MK-S1'").run(JSON.stringify(c));
    });
    const c = await W.novalues.json('/api/contracts/MK-S1');
    assert.equal(c.sealVersion, 1, 'an old seal is shown as v1, never re-made');
    assert.equal(c._sealRecordOk, true, 'a v1 seal is a plain fingerprint: the file can re-make it (said in the doc)');
    const last = hist('MK-S1').pop();
    assert.equal(last.actor, null);
    assert.deepEqual(JSON.parse(last.changes).value, { before: 1000000, after: 1 });
    /* WHAT IS NEW: the history check names this very line as not written by HaTi, and the admin sees the warning */
    const r = await W.admin.json('/api/history/verify');
    assert.equal(r.ok, false);
    assert.ok(r.problems.some(p => p.historyId === last.id && ['not-yet-chained', 'written-outside-hati'].includes(p.kind)),
      'the forged value is named: ' + JSON.stringify(r.problems.slice(0, 8)));
    assert.ok(r.seals.oldSeals >= 1, 'old seals are counted, so the admin knows they are the weaker kind');
    assert.equal((await W.admin.json('/api/bootstrap')).integrity.history.ok, false);
  });

  test('FIXED (was GAP R8-D12, 4.4): an OLD (v1) seal still does not cover the title, end date or our party — but a change straight in the file is now named by the history check; a NEW seal covers all three (rule8-fixes D11/D12)', async () => {
    db(d => {
      const c = JSON.parse(d.prepare("SELECT json FROM contracts WHERE id='MK-P2'").get().json);
      c.name = 'Changed Title'; c.expiry = '2099-12-31'; c.party = 'Someone Else Ltd';
      d.prepare("UPDATE contracts SET json=?, name='Changed Title', expiry='2099-12-31' WHERE id='MK-P2'").run(JSON.stringify(c));
    });
    const c = await W.novalues.json('/api/contracts/MK-P2');
    assert.equal(c.name, 'Changed Title');
    assert.equal(c.sealVersion, 1);
    const last = hist('MK-P2').pop();
    const r = await W.admin.json('/api/history/verify');
    assert.ok(r.problems.some(p => p.historyId === last.id && ['not-yet-chained', 'written-outside-hati'].includes(p.kind)),
      'the change is named: ' + JSON.stringify(r.problems.slice(0, 8)));
  });

  test('DoD 3: the test\'s v1 seal copy IS the server\'s — 40 random contracts sealed by the copy read intact by the server\'s own check, and one field off reads broken', async () => {
    const ids = [];
    for (let i = 0; i < 40; i++) {
      const id = 'MK-EQ' + i, v = Math.floor(Math.random() * 1e9);
      const cp = 'Party ' + crypto.randomBytes(3).toString('hex') + (i % 3 ? '' : ' & Söner «AB»');
      const c = sealed(id, 'Equal ' + i, cp, v, { valueType: i % 2 ? 'fixed' : 'annual' });
      if (i % 4 === 0) c.hash = sealOf({ ...c, value: v + 1 });   /* one field off */
      await H.plantRecord(h, c); ids.push([id, i % 4 !== 0]);
    }
    for (const [id, good] of ids) assert.equal((await W.novalues.json('/api/contracts/' + id))._sealRecordOk, good, id);
  });
});

/* ================= STEP 1/5 — restore-backup.js puts back a tampered copy without a word ================= */
describe('Rule 8 deep audit — restoring a backup', () => {
  let h, W, h2, dir2;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-r8-restore-'));
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { if (h2) await h2.stop(); await h.stop(); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });

  test('FIXED (was GAP R8-D13): a backup with its history rewritten after HaTi made it is REFUSED by the restore; restored only on an explicit --accept-unverified with a reason, and then HaTi\'s start says it to the admins', async () => {
    const RESTORE = path.join(__dirname, '..', 'scripts', 'restore-backup.js');
    const run = (...a) => spawnSync(process.execPath, [RESTORE, ...a], { encoding: 'utf8' });
    const b = await W.admin.json('/api/backups', { method: 'POST' });
    const file = path.join(h.dataDir, 'backups', b.backup.file);
    assert.ok(fs.existsSync(file + '.manifest.json'), 'HaTi wrote the backup\'s manifest');
    /* a copy made by hand (no manifest) and the real backup changed after it was made */
    const copy = path.join(tmp, 'hati-copy.db');
    { const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db')); try { d.exec(`VACUUM INTO '${copy}'`); } finally { d.close(); } }
    { const d = new sqlite.DatabaseSync(file);
      try {
        d.exec('DROP TRIGGER contract_history_no_update; DROP TRIGGER contract_history_no_delete');
        d.prepare("UPDATE contract_history SET changes='{\"record\":{\"before\":null,\"after\":{\"value\":1}}}' WHERE contract_id='MK-A1'").run();
        d.prepare("DELETE FROM contract_history WHERE contract_id='MK-B1'").run();
      } finally { d.close(); } }
    dir2 = path.join(tmp, 'data');
    let r = run(file, dir2);
    assert.equal(r.status, 3, r.stdout + r.stderr);
    assert.match(r.stderr, /does not match its manifest: it was changed after HaTi made it/);
    assert.equal(fs.existsSync(path.join(dir2, 'hati.db')), false, 'nothing touched');
    r = run(copy, dir2);
    assert.equal(r.status, 3); assert.match(r.stderr, /no manifest/);
    r = run(file, dir2, '--accept-unverified', 'short');
    assert.notEqual(r.status, 0, 'a reason of a word is not a reason'); assert.equal(fs.existsSync(path.join(dir2, 'hati.db')), false);
    /* accepted by a person, with a reason: restored, said loudly, and told to the admins at the start */
    r = run(file, dir2, '--accept-unverified', 'the only copy left after the disk failed');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /WARNING: RESTORING A BACKUP THAT COULD NOT BE VERIFIED/);
    h2 = await H.startHati({ HATI_DATA: dir2 });
    assert.match(h2.log(), /RESTORED FROM A BACKUP THAT COULD NOT BE VERIFIED/);
    assert.match(h2.log(), /PROTECTION MISSING AT START/, 'the triggers dropped in the copy are named');
    assert.match(h2.log(), /HISTORY CHECK FAILED AT START/, 'and the rewritten and deleted lines (D9)');
    const a2 = h2.client('a2'); await a2.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
    const v = await a2.json('/api/history/verify');
    assert.ok(v.problems.some(p => p.kind === 'restored-unverified' && /changed after HaTi made it/.test(p.why)), JSON.stringify(v.counts));
    assert.ok(v.counts.edited >= 1 && v.counts.deleted >= 1);
    assert.equal((await a2.json('/api/bootstrap')).integrity.history.ok, false, 'the admin is warned');
  });
});
