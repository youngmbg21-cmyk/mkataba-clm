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

/* D3 · D4 · D5 · D6 · D7 — THE ERASE: only a stored person, whole values, never the deal, previewed and confirmed exactly,
   written down add-only with a reason, and a second admin for anyone who acted in the history. */
describe('D3–D7 — the erase takes only the stored person, whole, previewed, recorded, and a second admin for an actor', () => {
  let X, adminId;
  const preview = (c, body) => c.raw('/api/people/erase/preview', { method: 'POST', body: { reason: 'request', ...body } });
  const run = (c, p) => c.raw('/api/people/erase', { method: 'POST', body: { previewId: p.previewId, confirm: p.confirm } });
  const histOf = id => X.db(d => d.prepare('SELECT * FROM contract_history WHERE contract_id=? ORDER BY id').all(id));
  const snapshot = () => X.db(d => ({ c: d.prepare('SELECT id, json, version FROM contracts ORDER BY id').all(),
    h: d.prepare('SELECT id, changes, actor FROM contract_history ORDER BY id').all(), u: d.prepare('SELECT id FROM users ORDER BY id').all(),
    e: d.prepare('SELECT COUNT(*) n FROM erase_records').get().n, a: d.prepare('SELECT COUNT(*) n FROM account_acts').get().n }));
  before(async () => {
    X = await world();
    adminId = (await X.W.admin.json('/api/bootstrap')).me.id;
    const signed = (id, cp, extra) => ({ ...signedOf(id), counterparty: cp, execution: { at: '2026-11-01T10:00:00.000Z', firstParty: 'Highland Corporate Ltd', textHash: 'a'.repeat(64) }, ...extra });
    /* a sole trader trading under her own name: the party's name is hers */
    await H.plantRecord(X.h, { ...H.fixtureContract('MK-ST1', 'Catering', 'Wanjiku Mwangi', H.FOLDER_A, 400000, 'Under Review'),
      participants: [{ id: 'pt-wm', name: 'Wanjiku Mwangi', email: 'wanjiku@trader.example', phone: '+254 712 345 678', role: 'cpmain' }],
      comments: [{ id: 'cm-wm', user: 'Amina Otieno', text: 'Wanjiku Mwangi asked us to call +254 712 345 678.', at: '2026-11-02T10:00:00.000Z' }] });
    await H.plantRecord(X.h, signed('MK-ST2', 'Wanjiku Mwangi', { participants: [{ id: 'pt-wm2', name: 'Wanjiku Mwangi', email: 'wanjiku@trader.example', role: 'cpsign' }] }));
    /* Jo and Mojo: two people, one address inside the other */
    await H.plantRecord(X.h, { ...H.fixtureContract('MK-JO', 'Mail Draft', 'Mail Co', H.FOLDER_A, 500000, 'Under Review'),
      participants: [{ id: 'pt-jo', name: 'Jo Kamau', email: 'jo@mail.example', role: 'cpmain' },
        { id: 'pt-mojo', name: 'Mojo Wanjiru', email: 'mojo@mail.example', role: 'cpsign' }, { id: 'pt-jk', name: 'Jo Kamaunde', email: 'jk@mail.example', role: 'cpsign' }],
      comments: [{ id: 'cm-jo', user: 'Amina Otieno', text: 'Jo Kamau and Jo Kamaunde both wrote; copy jo@mail.example.org and mojo@mail.example.', at: '2026-11-02T10:00:00.000Z' }] });
    /* a "phone" that is a date, beside a person's address; the deal's own dates and amounts beside it */
    await H.plantRecord(X.h, { ...H.fixtureContract('MK-DT1', 'Dates Draft', 'Date Co', H.FOLDER_A, 254700000001, 'Under Review'), expiry: '2031-03-15',
      participants: [{ id: 'pt-d', name: 'Dora Date', email: 'dora@date.example', phone: '2031-03-15', role: 'cpmain' }],
      obligations: [{ id: 'ob-d', title: 'Deliver', due: '2031-03-15', whose: 'theirs', owner: 'dora@date.example', amount: 254700000001 }] });
    /* a contact named on the contract's party list (c.parties) and in its metadata: who the party is stays, the contact's details go */
    await H.plantRecord(X.h, { ...H.fixtureContract('MK-PT1', 'Party List Draft', 'Pat Co', H.FOLDER_A, 300000, 'Under Review'),
      parties: [{ id: 'p1', name: 'Pat Co', role: 'counterparty', contact: 'Pia Patel', email: 'pia@pat.example', phone: '+254 733 111 222' }],
      metadata: { value: 300000, counterpartyContact: 'pia@pat.example', partyName: 'Pat Co' } });
    await H.plantRecord(X.h, signed('MK-DT2', 'Date Co', { expiry: '2031-03-15', participants: [{ id: 'pt-d2', name: 'Dora Date', email: 'dora@date.example', phone: '20310315', role: 'cpsign' }],
      obligations: [{ id: 'ob-d2', title: 'Pay', due: '2031-03-15', whose: 'ours' }] }));
  });
  after(async () => { await X.h.stop(); });

  test('who must not: every new door refuses the signed-out, a removed admin\'s old session, a Viewer and an Editor; nothing changes', async () => {
    const { W } = X;
    const was = snapshot();
    const doors = [['/api/people/erase/preview', { email: 'jo@mail.example', kind: 'contact', reason: 'request' }], ['/api/people/erase', { previewId: 'x', confirm: 'y' }],
      ['/api/people/erase/requests/x/preview', {}], ['/api/people/erase/requests/x/confirm', { confirm: 'y' }],
      ['/api/people/erase/requests/x/withdraw', {}]];
    for (const [url, body] of doors) {
      assert.equal((await W.anon.raw(url, { method: 'POST', body })).status, 401, 'signed out ' + url);
      assert.equal((await W.gone.raw(url, { method: 'POST', body })).status, 401, 'removed admin ' + url);
      assert.equal((await W.viewer.raw(url, { method: 'POST', body })).status, 403, 'Viewer ' + url);
      assert.equal((await W.unrestricted.raw(url, { method: 'POST', body })).status, 403, 'Editor ' + url);
    }
    for (const c of [W.anon, W.gone]) assert.equal((await c.raw('/api/people/erase/requests')).status, 401);
    for (const c of [W.viewer, W.unrestricted]) assert.equal((await c.raw('/api/people/erase/requests')).status, 403);
    assert.deepEqual(snapshot(), was);
  });

  test('D3: a typed name or phone is refused (free text is never a target); a reason is asked; the old one-step erase is gone', async () => {
    const { W } = X;
    const was = snapshot();
    assert.equal((await preview(W.admin, { email: 'ghost@nowhere.example', kind: 'contact', name: 'Mail Co' })).status, 400, 'a typed name');
    assert.equal((await preview(W.admin, { email: 'ghost@nowhere.example', kind: 'contact', phone: '2031-03-15' })).status, 400, 'a typed phone');
    assert.equal((await W.admin.raw('/api/people/erase', { method: 'POST', body: { email: 'jo@mail.example', kind: 'contact' } })).status, 400, 'no preview, no erase');
    assert.equal((await W.admin.raw('/api/people/erase/preview', { method: 'POST', body: { email: 'jo@mail.example', kind: 'contact' } })).status, 400, 'no reason');
    assert.equal((await preview(W.admin, { email: 'jo@mail.example', kind: 'contact', reason: 'because' })).status, 400, 'not one of the reasons');
    assert.deepEqual(snapshot().c, was.c, 'no record moved');
  });

  test('D3: a sole trader\'s name is a party\'s — kept on every contract and in history; her email and phone still go, and the preview says so', async () => {
    const { W, rec } = X;
    const h0 = histOf('MK-ST2').map(r => r.changes);
    const p = await preview(W.admin, { email: 'wanjiku@trader.example', kind: 'contact' });
    assert.equal(p.status, 200, p.text);
    assert.equal(p.json.partyNamesKept, 1); assert.match(p.json.partyNamesWhy, /parties never change/);
    const r = await run(W.admin, p.json);
    assert.equal(r.status, 200, r.text);
    const c = rec('MK-ST1');
    assert.equal(c.counterparty, 'Wanjiku Mwangi', 'the party is the party');
    assert.equal(c.participants[0].name, 'Wanjiku Mwangi', 'her name, being the party\'s, is kept');
    assert.equal(c.participants[0].email, r.json.placeholder.email, 'her email goes');
    assert.ok(!c.participants[0].phone, 'her phone goes');
    assert.equal(c.comments[0].text, 'Wanjiku Mwangi asked us to call .', 'in words: the phone goes, the party\'s name stays');
    assert.equal(rec('MK-ST2').counterparty, 'Wanjiku Mwangi');
    for (const [i, row] of histOf('MK-ST2').entries()) if (h0[i]) {
      const was = JSON.parse(h0[i]), now = JSON.parse(row.changes);
      if (was.record && was.record.after) assert.equal(now.record.after.counterparty, was.record.after.counterparty, 'the history still says who it was with');
    }
  });

  test('D4: whole values only — jo@ never touches mojo@ nor jo@….org; "Jo Kamau" never touches "Jo Kamaunde"', async () => {
    const { W, rec } = X;
    const p = await preview(W.admin, { email: 'jo@mail.example', kind: 'contact' });
    assert.equal(p.status, 200, p.text);
    const r = await run(W.admin, p.json);
    assert.equal(r.status, 200, r.text);
    const c = rec('MK-JO');
    const by = id => c.participants.find(x => x.id === id);
    assert.deepEqual([by('pt-jo').name, by('pt-jo').email], ['An outside contact', r.json.placeholder.email]);
    assert.deepEqual([by('pt-mojo').name, by('pt-mojo').email], ['Mojo Wanjiru', 'mojo@mail.example'], 'Mojo is someone else');
    assert.deepEqual([by('pt-jk').name, by('pt-jk').email], ['Jo Kamaunde', 'jk@mail.example'], 'Jo Kamaunde is someone else');
    assert.equal(c.comments[0].text, 'An outside contact and Jo Kamaunde both wrote; copy jo@mail.example.org and mojo@mail.example.', 'only the whole name; another address left whole');
  });

  test('D5 (fresh review): a contact\'s address and phone leave the contract\'s party list and metadata, in the record and its history; who the party is stays', async () => {
    const { W, rec } = X;
    const before = histOf('MK-PT1').map(r => r.changes).join('');
    assert.ok(before.includes('pia@pat.example'), 'the history holds the address before');
    const p = await preview(W.admin, { email: 'pia@pat.example', kind: 'contact' });
    assert.equal(p.status, 200, p.text);
    assert.ok(p.json.changes.some(x => /parties/.test(x.path || x.where || JSON.stringify(x))), 'the preview names the party list: ' + JSON.stringify(p.json.changes).slice(0, 300));
    assert.equal((await run(W.admin, p.json)).status, 200);
    const c = rec('MK-PT1');
    assert.equal(c.parties[0].name, 'Pat Co', 'who the party is stays');
    assert.equal(c.parties[0].contact, 'Pia Patel', 'a name inside the party list is kept (names are kept there)');
    assert.notEqual(c.parties[0].email, 'pia@pat.example'); assert.equal(c.parties[0].phone, '');
    assert.notEqual(c.metadata.counterpartyContact, 'pia@pat.example'); assert.equal(c.metadata.partyName, 'Pat Co'); assert.equal(c.metadata.value, 300000);
    assert.equal(JSON.stringify(c).includes('pia@pat.example') || JSON.stringify(c).includes('733 111 222'), false, 'nowhere in the record');
    const after = histOf('MK-PT1').map(r => r.changes).join('');
    assert.equal(after.includes('pia@pat.example') || after.includes('733 111 222'), false, 'nowhere in its history');
  });

  test('D5: a stored "phone" that is a date is no phone: end dates, due dates and amounts never move, on a signed contract nor in its history', async () => {
    const { W, rec } = X;
    const h1 = histOf('MK-DT1').map(r => r.changes), h2 = histOf('MK-DT2').map(r => r.changes);
    const p = await preview(W.admin, { email: 'dora@date.example', kind: 'contact' });
    assert.equal(p.status, 200, p.text);
    assert.ok(!p.json.categories.includes('phone'), 'no phone found: ' + JSON.stringify(p.json.categories));
    const r = await run(W.admin, p.json);
    assert.equal(r.status, 200, r.text);
    const a = rec('MK-DT1'), b = rec('MK-DT2');
    assert.equal(a.expiry, '2031-03-15'); assert.equal(a.obligations[0].due, '2031-03-15'); assert.equal(a.obligations[0].amount, 254700000001);
    assert.equal(a.value, 254700000001);
    assert.equal(a.participants[0].phone, '2031-03-15', 'a date is not a phone, so not taken as one');
    assert.equal(a.obligations[0].owner, r.json.placeholder.email, 'her address beside the duty goes; the duty\'s facts stay');
    assert.equal(b.expiry, '2031-03-15'); assert.equal(b.obligations[0].due, '2031-03-15');
    const facts = s => { const j = JSON.parse(s); const x = (j.record && j.record.after) || {}; return JSON.stringify([x.expiry, x.value, x.counterparty, (x.obligations || []).map(o => [o.due, o.amount])]); };
    histOf('MK-DT1').forEach((row, i) => { if (h1[i]) assert.equal(facts(row.changes), facts(h1[i]), 'draft history facts unmoved'); });
    histOf('MK-DT2').forEach((row, i) => { if (h2[i]) assert.equal(facts(row.changes), facts(h2[i]), 'signed history facts unmoved'); });
  });

  test('PREVIEW: writes nothing, lists every field it would change, and only that exact preview is confirmed; a changed one is refused', async () => {
    const { W, h, rec } = X;
    await H.plantRecord(h, { ...H.fixtureContract('MK-PV1', 'Preview Draft', 'Pv Co', H.FOLDER_A, 1, 'Under Review'),
      participants: [{ id: 'pt-pv', name: 'Pavel Preview', email: 'pavel@pv.example', phone: '+46 70 555 12 34', role: 'cpmain' }] });
    const was = snapshot();
    const p = await preview(W.admin, { email: 'pavel@pv.example', kind: 'contact' });
    assert.equal(p.status, 200, p.text);
    const { e, a, ...rest } = snapshot(); const { e: e0, a: a0, ...rest0 } = was;
    assert.deepEqual(rest, rest0, 'the preview wrote nothing'); assert.equal(e, e0); assert.equal(a, a0);
    const row = p.json.changes.find(x => x.record === 'contract MK-PV1');
    assert.ok(row, JSON.stringify(p.json.changes));
    assert.deepEqual(row.fields.filter(f => f.startsWith('participants.0')).sort(), ['participants.0.email', 'participants.0.name', 'participants.0.phone']);
    assert.equal(p.json.totals.fields, p.json.changes.reduce((n, x) => n + x.count, 0));
    assert.deepEqual(p.json.categories, ['email', 'name', 'phone']);
    assert.equal((await W.admin.raw('/api/people/erase', { method: 'POST', body: { previewId: p.json.previewId, confirm: 'f'.repeat(64) } })).status, 409, 'a wrong fingerprint');
    assert.equal((await run(W.unrestricted, p.json)).status, 403, 'an Editor cannot run an admin\'s preview');
    /* the preview goes stale: another record names him now */
    await H.plantRecord(h, { ...H.fixtureContract('MK-PV2', 'Second', 'Pv Co', H.FOLDER_A, 1, 'Under Review'), counterpartyEmail: 'pavel@pv.example' });
    const stale = await run(W.admin, p.json);
    assert.equal(stale.status, 409); assert.equal(stale.json.previewChanged, true);
    assert.equal(rec('MK-PV1').participants[0].name, 'Pavel Preview', 'a refused run changed nothing');
    const p2 = await preview(W.admin, { email: 'pavel@pv.example', kind: 'contact' });
    assert.ok(p2.json.changes.some(x => x.record === 'contract MK-PV2'));
    assert.equal((await run(W.admin, p2.json)).status, 200);
    assert.equal(rec('MK-PV2').counterpartyEmail.endsWith('@erased.invalid'), true);
  });

  test('D6: each erase leaves one add-only record — who, when, the reason, the kinds and counts — never the erased text', async () => {
    const { W, h, db } = X;
    await H.plantRecord(h, { ...H.fixtureContract('MK-RC1', 'Record Draft', 'Rc Co', H.FOLDER_A, 1, 'Under Review'),
      participants: [{ id: 'pt-rc', name: 'Rhea Record', email: 'rhea@rc.example', phone: '+46 70 777 88 99', role: 'cpmain' }] });
    const p = await preview(W.admin, { email: 'rhea@rc.example', kind: 'contact', reason: 'consent' });
    const r = await run(W.admin, p.json);
    assert.equal(r.status, 200, r.text);
    db(d => {
      const e = d.prepare('SELECT * FROM erase_records WHERE id=?').get(r.json.eraseId);
      assert.ok(e, 'the record');
      assert.equal(e.by_id, adminId); assert.equal(e.by_name, 'Amina Otieno'); assert.ok(Date.parse(e.at));
      assert.equal(e.reason, 'consent'); assert.deepEqual(JSON.parse(e.categories), ['email', 'name', 'phone']);
      assert.ok(JSON.parse(e.counts).fields >= 3);
      assert.ok(!/rhea|rc\.example|777/i.test(JSON.stringify(e)), 'never the erased text');
      assert.throws(() => d.prepare("UPDATE erase_records SET reason='other' WHERE id=?").run(e.id), /add-only/);
      assert.throws(() => d.prepare('DELETE FROM erase_records WHERE id=?').run(e.id), /add-only/);
      const act = d.prepare("SELECT detail FROM account_acts WHERE kind='erased' ORDER BY id DESC").get();
      assert.match(act.detail, new RegExp('Erase record ' + e.id)); assert.match(act.detail, /withdrew their consent/);
      const c = JSON.parse(d.prepare("SELECT json FROM contracts WHERE id='MK-RC1'").get().json);
      assert.ok(c.erasures.includes(e.id), 'the record lists the erase');
      assert.equal(c.participants[0].erased, e.id, 'the rewritten entry carries the erase record\'s id');
      assert.equal(c.audit[c.audit.length - 1].erased, e.id, 'and so does the trail line saying it');
      const q = d.prepare('SELECT status, target FROM erase_requests WHERE id=?').get(e.id);
      assert.deepEqual([q.status, q.target], ['done', null], 'the request forgets whom it named');
    });
  });

  test('D7: an erase of someone who acted waits for a DIFFERENT admin (one admin: it waits); the orderer and the person cannot confirm; every rewritten line carries the record\'s id', async () => {
    const { W, h, db, rec, member } = X;
    /* Fred, a member who acts in the history, then leaves; erased later by his address as a former member */
    const fred = await member('Fred Former', 'fred@example.co.ke', 'legal');
    await H.plantRecord(h, { ...H.fixtureContract('MK-FR1', 'Fred Draft', 'Fr Co', H.FOLDER_A, 1, 'Under Review') });
    const full = await fred.json('/api/contracts/MK-FR1'); const v = full._v; delete full._v;
    const saved = await fred.raw('/api/contracts/MK-FR1', { method: 'PUT', body: { contract: { ...full, lastAction: 'Fred edited' }, baseVersion: v } });
    assert.equal(saved.status, 200, saved.text);
    const fid = db(d => d.prepare("SELECT id FROM users WHERE email='fred@example.co.ke'").get().id);
    assert.equal((await W.admin.raw('/api/users/' + fid, { method: 'DELETE' })).status, 200);
    /* his address is kept nowhere beside his old id, so he is chosen from the former members HaTi's records hold */
    for (const c of [W.anon, W.gone]) assert.equal((await c.raw('/api/people/erase/former')).status, 401);
    for (const c of [W.viewer, W.unrestricted]) assert.equal((await c.raw('/api/people/erase/former')).status, 403);
    const former = (await W.admin.json('/api/people/erase/former')).former;
    const f = former.find(x => x.name === 'Fred Former');
    assert.ok(f && f.id === fid, JSON.stringify(former));
    assert.ok(!former.some(x => x.name === 'Amina Otieno'), 'a current member is no former one');
    assert.equal((await preview(W.admin, { formerId: 'u_nobody_ever' })).status, 404);
    assert.equal((await preview(W.admin, { formerId: adminId })).status, 404, 'a current member is erased from their sheet');
    const p = await preview(W.admin, { formerId: fid });
    assert.equal(p.status, 200, p.text);
    assert.equal(p.json.needsSecondAdmin, true); assert.equal(p.json.secondAdmins, 0, 'only one admin here');
    const r = await run(W.admin, p.json);
    assert.equal(r.status, 202); assert.equal(r.json.waiting, true);
    assert.equal((await W.admin.raw(`/api/people/erase/requests/${r.json.eraseId}/confirm`, { method: 'POST', body: { confirm: p.json.confirm } })).status, 403, 'the orderer cannot confirm');
    assert.ok(histOf('MK-FR1').some(x => /Fred Former/.test(x.actor || '')), 'nothing erased while it waits');
    assert.ok((await W.admin.json('/api/people/erase/requests')).requests.some(x => x.id === r.json.eraseId && x.mine));
    /* the admin cannot erase themself either: another admin must order it */
    assert.equal((await preview(W.admin, { userId: adminId })).status, 400);
    /* a second admin arrives, sees the preview made again, and confirms that one */
    const second = await member('Sara Second', 'sara@example.co.ke', 'admin');
    const p2 = await second.json(`/api/people/erase/requests/${r.json.eraseId}/preview`, { method: 'POST', body: {} });
    assert.equal(p2.unchanged, true); assert.equal(p2.orderedBy, 'Amina Otieno');
    assert.equal((await second.raw(`/api/people/erase/requests/${r.json.eraseId}/confirm`, { method: 'POST', body: { confirm: 'f'.repeat(64) } })).status, 409, 'only the preview shown');
    const done = await second.raw(`/api/people/erase/requests/${r.json.eraseId}/confirm`, { method: 'POST', body: { confirm: p2.confirm } });
    assert.equal(done.status, 200, done.text);
    const id = r.json.eraseId;
    assert.equal(done.json.placeholder.email, `erased-${id}@erased.invalid`, 'the placeholder names the record');
    const rows = histOf('MK-FR1').filter(x => x.actor && JSON.parse(x.actor).erased === id);
    assert.ok(rows.length >= 1, 'the rewritten history line carries the record\'s id');
    assert.ok(rows.every(x => !/Fred Former|fred@/.test(x.actor)), 'and no longer names him');
    db(d => {
      assert.ok(d.prepare('SELECT COUNT(*) n FROM history_redactions WHERE erase_id=?').get(id).n >= 1, 'each rewrite logged with the record\'s id');
      const e = d.prepare('SELECT * FROM erase_records WHERE id=?').get(id);
      assert.deepEqual([e.by_name, e.confirmed_by_name], ['Amina Otieno', 'Sara Second']);
    });
    assert.ok(!JSON.stringify(rec('MK-FR1')).includes('Fred Former'), 'the record names him nowhere');
  });

  /* FRESH REVIEW OF D7 (8 Dec 2026): the preview's fingerprint held row numbers, so ANY save by anyone between the
     preview and the confirm moved the numbers of the rows the erase itself writes, and the confirm was refused as
     "changed"; a waiting erase could then never be confirmed, nor withdrawn. Now rows are named by what they are, the
     second admin confirms THEIR OWN fresh preview, and any admin may withdraw a waiting erase. */
  test('D3–D7 (fresh review): a preview never confirmed forgets whom it named once its 30 minutes are over', async () => {
    const { W, h, db } = X;
    await H.plantRecord(h, { ...H.fixtureContract('MK-EX1', 'Expiry Draft', 'Ex Co', H.FOLDER_A, 1, 'Under Review'),
      participants: [{ id: 'pt-ex', name: 'Esme Expired', email: 'esme@ex.example', role: 'cpmain' }] });
    const p = await preview(W.admin, { email: 'esme@ex.example', kind: 'contact' });
    assert.equal(p.status, 200, p.text);
    const fresh = await preview(W.admin, { email: 'esme@ex.example', kind: 'contact' });
    /* the first preview's 30 minutes pass (its clock put back, as a day would) */
    db(d => d.prepare('UPDATE erase_requests SET at=? WHERE id=?').run(new Date(Date.now() - 31 * 60 * 1000).toISOString(), p.json.previewId));
    await W.admin.json('/api/people/erase/requests');   /* any erase door sweeps first */
    db(d => {
      const old = d.prepare('SELECT status, target FROM erase_requests WHERE id=?').get(p.json.previewId);
      assert.deepEqual([old.status, old.target], ['expired', null], 'the address is no longer kept');
      assert.ok(!/esme/.test(JSON.stringify(d.prepare("SELECT * FROM erase_requests WHERE status='expired'").all())));
      assert.match(d.prepare('SELECT target FROM erase_requests WHERE id=?').get(fresh.json.previewId).target, /esme/, 'a preview still in its 30 minutes keeps it');
    });
    const late = await run(W.admin, p.json);
    assert.equal(late.status, 409); assert.match(late.json.error, /more than 30 minutes old/);
    assert.equal(X.rec('MK-EX1').participants[0].email, 'esme@ex.example', 'nothing erased');
  });

  test('D7 (fresh review): a save elsewhere between preview and confirm does not refuse an unchanged erase', async () => {
    const { W, h, save, rec } = X;
    await H.plantRecord(h, { ...H.fixtureContract('MK-RW1', 'Row Draft', 'Rw Co', H.FOLDER_A, 1, 'Under Review'),
      participants: [{ id: 'pt-rw', name: 'Rowan Row', email: 'rowan@rw.example', role: 'cpmain' }] });
    await H.plantRecord(h, { ...H.fixtureContract('MK-RW2', 'Other Draft', 'Ot Co', H.FOLDER_A, 1, 'Under Review') });
    const p = await preview(W.admin, { email: 'rowan@rw.example', kind: 'contact' });
    assert.equal(p.status, 200, p.text);
    assert.ok(p.json.changes.some(x => /^table contract_history new row of contract MK-RW1$/.test(x.record)), 'the erase\'s own history line is named by its contract: ' + JSON.stringify(p.json.changes.map(x => x.record)));
    assert.equal((await save(W.admin, 'MK-RW2', c => { c.lastAction = 'someone else saved'; })).status, 200);
    const r = await run(W.admin, p.json);
    assert.equal(r.status, 200, r.text);
    assert.ok(rec('MK-RW1').participants[0].email.endsWith('@erased.invalid'));
  });

  test('D7 (fresh review): the second admin confirms their own fresh preview, even after saves; another admin cannot use it; any admin may withdraw', async () => {
    const { W, h, db, save, member } = X;
    const actor = async (name, email, cid) => {
      const m = await member(name, email, 'legal');
      await H.plantRecord(h, { ...H.fixtureContract(cid, name + ' Draft', 'Co ' + cid, H.FOLDER_A, 1, 'Under Review') });
      const full = await m.json('/api/contracts/' + cid); const v = full._v; delete full._v;
      assert.equal((await m.raw('/api/contracts/' + cid, { method: 'PUT', body: { contract: { ...full, lastAction: name + ' edited' }, baseVersion: v } })).status, 200);
      const id = db(d => d.prepare('SELECT id FROM users WHERE email=?').get(email).id);
      assert.equal((await W.admin.raw('/api/users/' + id, { method: 'DELETE' })).status, 200);
      return id;
    };
    const tid = await actor('Tobi Twice', 'tobi@example.co.ke', 'MK-TT1');
    const p = await preview(W.admin, { formerId: tid });
    const r = await run(W.admin, p.json);
    assert.equal(r.status, 202, r.text);
    const id = r.json.eraseId;
    /* saves by others, before and after the second admin's preview */
    assert.equal((await save(W.admin, 'MK-RW2', c => { c.lastAction = 'a save before the second look'; })).status, 200);
    const s2 = await member('Siri Second', 'siri@example.co.ke', 'admin');
    const s3 = await member('Tess Third', 'tess@example.co.ke', 'admin');
    /* no preview of their own yet: nothing to confirm */
    assert.equal((await s2.raw(`/api/people/erase/requests/${id}/confirm`, { method: 'POST', body: { confirm: p.json.confirm } })).status, 409, 'the first admin\'s picture is not theirs');
    const p2 = await s2.json(`/api/people/erase/requests/${id}/preview`, { method: 'POST', body: {} });
    assert.equal((await save(W.admin, 'MK-RW2', c => { c.lastAction = 'a save after the second look'; })).status, 200);
    assert.equal((await s3.raw(`/api/people/erase/requests/${id}/confirm`, { method: 'POST', body: { confirm: p2.confirm } })).status, 409, 'another admin cannot confirm a preview they were not shown');
    const done = await s2.raw(`/api/people/erase/requests/${id}/confirm`, { method: 'POST', body: { confirm: p2.confirm } });
    assert.equal(done.status, 200, done.text);
    db(d => assert.equal(d.prepare('SELECT plan_hash FROM erase_records WHERE id=?').get(id).plan_hash, p2.confirm, 'the record keeps the preview confirmed'));
    /* WITHDRAW: a second waiting erase; every seat but an admin refused; withdrawn = nothing erased, the person forgotten */
    const uid = await actor('Uma Undone', 'uma@example.co.ke', 'MK-UU1');
    const q = await run(W.admin, (await preview(W.admin, { formerId: uid })).json);
    assert.equal(q.status, 202);
    const wurl = `/api/people/erase/requests/${q.json.eraseId}/withdraw`;
    for (const c of [W.anon, W.gone]) assert.equal((await c.raw(wurl, { method: 'POST', body: {} })).status, 401);
    for (const c of [W.viewer, W.unrestricted]) assert.equal((await c.raw(wurl, { method: 'POST', body: {} })).status, 403);
    const wd = await s3.raw(wurl, { method: 'POST', body: {} });
    assert.equal(wd.status, 200, wd.text);
    assert.equal((await s3.raw(wurl, { method: 'POST', body: {} })).status, 404, 'once');
    assert.equal((await s2.raw(`/api/people/erase/requests/${q.json.eraseId}/preview`, { method: 'POST', body: {} })).status, 404, 'a withdrawn erase cannot be confirmed');
    db(d => {
      const row = d.prepare('SELECT status, target FROM erase_requests WHERE id=?').get(q.json.eraseId);
      assert.deepEqual([row.status, row.target], ['withdrawn', null]);
      assert.equal(d.prepare('SELECT COUNT(*) n FROM erase_records WHERE id=?').get(q.json.eraseId).n, 0, 'nothing erased');
      assert.match(d.prepare("SELECT detail FROM account_acts WHERE kind='erase-withdrawn' ORDER BY id DESC").get().detail, new RegExp(q.json.eraseId));
    });
    assert.ok(JSON.stringify(X.rec('MK-UU1')).includes('Uma Undone'), 'her history stays as it was');
  });
  /* SECOND FRESH REVIEW (8 Dec 2026): an admin whose own details wait to be erased could withdraw that erase, or ask for
     its preview and so overwrite the second admin's (their confirm then refused); any other admin, the orderer too,
     could overwrite it the same way. The person erased now cannot touch it (nor is it listed or counted for them); the
     orderer asks no preview of their own order; and a second admin's preview stands its 30 minutes. */
  test('D7 (second fresh review): the person being erased cannot withdraw or spoil it; a second admin\'s preview is not overwritten', async () => {
    const { W, h, db, member } = X;
    const sam = await member('Sam Subject', 'sam@example.co.ke', 'admin');
    await H.plantRecord(h, { ...H.fixtureContract('MK-SS1', 'Sam Draft', 'Co SS1', H.FOLDER_A, 1, 'Under Review') });
    const full = await sam.json('/api/contracts/MK-SS1'); const v = full._v; delete full._v;
    assert.equal((await sam.raw('/api/contracts/MK-SS1', { method: 'PUT', body: { contract: { ...full, lastAction: 'Sam edited' }, baseVersion: v } })).status, 200);
    const sid = db(d => d.prepare("SELECT id FROM users WHERE email='sam@example.co.ke'").get().id);
    const p = await preview(W.admin, { userId: sid });
    assert.equal(p.status, 200, p.text);
    const r = await run(W.admin, p.json);
    assert.equal(r.status, 202, r.text);
    const id = r.json.eraseId;
    const base = `/api/people/erase/requests/${id}`;
    /* the subject: not listed, not counted, cannot preview, withdraw or confirm */
    assert.ok(!(await sam.json('/api/people/erase/requests')).requests.some(x => x.id === id), 'not listed for the person erased');
    assert.equal((await sam.raw(base + '/withdraw', { method: 'POST', body: {} })).status, 403);
    assert.equal((await sam.raw(base + '/preview', { method: 'POST', body: {} })).status, 403);
    assert.equal((await sam.raw(base + '/confirm', { method: 'POST', body: { confirm: p.json.confirm } })).status, 403);
    /* the orderer asks no preview of their own order (they cannot confirm it) */
    assert.equal((await W.admin.raw(base + '/preview', { method: 'POST', body: {} })).status, 403);
    /* the second admin's preview stands: a third admin's preview inside its 30 minutes is refused, not written over it */
    const v2 = await member('Vic Second', 'vic@example.co.ke', 'admin');
    const v3 = await member('Wen Third', 'wen@example.co.ke', 'admin');
    const p2 = await v2.json(base + '/preview', { method: 'POST', body: {} });
    const p3 = await v3.raw(base + '/preview', { method: 'POST', body: {} });
    assert.equal(p3.status, 409, p3.text);
    assert.match(p3.json.error, /Vic Second/);
    /* the same admin may look again */
    assert.equal((await v2.raw(base + '/preview', { method: 'POST', body: {} })).status, 200);
    const done = await v2.raw(base + '/confirm', { method: 'POST', body: { confirm: p2.confirm } });
    assert.equal(done.status, 200, done.text);
  });
});

/* D9 — THE HISTORY CHAIN: any change to the history made around HaTi is DETECTED and SHOWN to an admin; it cannot be
   re-made quietly without the key, which is in the host's secret store, not the file. (Holding the file still lets
   someone change it: these tests prove the change is seen, never that it is stopped.) */
describe('D9 — the history chain notices every change made around HaTi, and an admin is shown it', () => {
  let X;
  const fs = require('node:fs'), os = require('node:os');
  const verify = c => c.raw('/api/history/verify');
  const copyTo = () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hati-d9-')); X.db(d => d.exec(`VACUUM INTO '${path.join(dir, 'hati.db')}'`)); return dir; };
  before(async () => {
    X = await world();
    /* made through HaTi, not planted: a record planted straight into the file IS a write from outside HaTi */
    const put = c => X.W.admin.json('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
    await put(H.fixtureContract('MK-D9-S', 'D9 Second', 'D9 Co', H.FOLDER_A, 1, 'Under Review'));
    await put({ ...H.fixtureContract('MK-D9-D', 'D9 Draft', 'D9 Co', H.FOLDER_A, 1, 'Under Review'),
      participants: [{ id: 'pt-9', name: 'Nina Nine', email: 'nina@nine.example', role: 'cpmain' }] });
    for (const id of ['MK-D9-S', 'MK-D9-S']) assert.equal((await X.save(X.W.admin, id, c => { c.lastAction = 'step ' + rid(); })).status, 200);
  });
  after(async () => { await X.h.stop(); });

  test('who must not: the check is for admins; signed out, a removed admin, a Viewer and an Editor are refused, and see no warning', async () => {
    const { W } = X;
    assert.equal((await verify(W.anon)).status, 401); assert.equal((await verify(W.gone)).status, 401);
    assert.equal((await verify(W.viewer)).status, 403); assert.equal((await verify(W.unrestricted)).status, 403);
    for (const c of [W.viewer, W.unrestricted]) assert.equal((await c.json('/api/bootstrap')).integrity, undefined);
    assert.ok((await W.admin.json('/api/bootstrap')).integrity.history, 'the admin is told');
  });

  test('a clean history: every line chained, keyed, in order; HaTi\'s own writes and a lawful erase keep it clean', async () => {
    const { W, save, db } = X;
    let r = await verify(W.admin);
    assert.equal(r.status, 200); assert.equal(r.json.ok, true, JSON.stringify(r.json.problems)); assert.equal(r.json.keyed, true);
    assert.ok(r.json.lines > 0); assert.equal(r.json.rowEntries, r.json.lines, 'one entry per history line');
    assert.equal((await save(W.admin, 'MK-D9-D', c => { c.lastAction = 'touched'; })).status, 200);
    const p = await W.admin.json('/api/people/erase/preview', { method: 'POST', body: { email: 'nina@nine.example', kind: 'contact', reason: 'request' } });
    assert.equal((await W.admin.raw('/api/people/erase', { method: 'POST', body: { previewId: p.previewId, confirm: p.confirm } })).status, 200);
    assert.ok(db(d => d.prepare("SELECT COUNT(*) n FROM history_chain WHERE kind='redaction'").get().n) >= 1, 'the erase\'s rewrites are chained by HaTi');
    r = await verify(W.admin);
    assert.equal(r.json.ok, true, JSON.stringify(r.json.problems));
    assert.ok(db(d => d.prepare("SELECT COUNT(*) n FROM history_chain WHERE kind='row' AND keyed=1").get().n) >= 1);
  });

  test('with the file: a line edited, deleted or added in between, a write from another connection, a removed or re-made entry — each is named', async () => {
    const { W, save, db } = X;
    const ids = db(d => d.prepare("SELECT id FROM contract_history WHERE contract_id='MK-D9-S' ORDER BY id").all().map(r => r.id));
    db(d => {
      d.exec('DROP TRIGGER contract_history_no_update'); d.exec('DROP TRIGGER contract_history_no_delete');
      d.prepare("UPDATE contract_history SET changes='{\"forged\":1}' WHERE id=?").run(ids[0]);          /* edited */
    });
    let r = (await verify(W.admin)).json;
    assert.equal(r.ok, false); assert.equal(r.counts.edited, 1);
    db(d => d.prepare("DELETE FROM contract_history WHERE contract_id='MK-D8-NONE' OR id=?").run(ids[ids.length - 1]));
    r = (await verify(W.admin)).json;
    assert.equal(r.counts.deleted, 1, JSON.stringify(r.counts));
    /* a write straight into contracts from another connection, then HaTi's next write: chained as foreign, and said */
    db(d => d.prepare("UPDATE contracts SET version=version+1, json=json_set(json, '$.lastAction', 'outside') WHERE id='MK-D9-S'").run());
    assert.equal((await save(W.admin, 'MK-D9-D', c => { c.lastAction = 'again'; })).status, 200);
    r = (await verify(W.admin)).json;
    assert.equal(r.counts['written-outside-hati'], 1, JSON.stringify(r.counts));
    /* a line slipped in between, with an old id that was deleted */
    db(d => d.prepare(`INSERT INTO contract_history (id, contract_id, at, kind, actor, version_before, version_after, changes)
      VALUES (?, 'MK-D9-S', '2001-01-01T00:00:00.000Z', 'update', NULL, 1, 2, '{}')`).run(ids[ids.length - 1]));
    r = (await verify(W.admin)).json;
    assert.ok(r.counts.inserted >= 1 || r.counts.edited >= 2, JSON.stringify(r.counts));
    const editedBefore = r.counts.edited || 0;
    /* the chain re-made without the key: the edited line's entry "repaired" with a plain fingerprint */
    db(d => {
      d.exec('DROP TRIGGER history_chain_no_update'); d.exec('DROP TRIGGER history_chain_no_delete');
      const row = d.prepare('SELECT * FROM contract_history WHERE id=?').get(ids[0]);
      const content = crypto.createHash('sha256').update(JSON.stringify([row.id, row.contract_id, row.at, row.kind, row.actor, row.version_before, row.version_after, row.changes, row.columns])).digest('hex');
      const e = d.prepare('SELECT * FROM history_chain WHERE history_id=? ORDER BY seq').get(ids[0]);
      const plain = crypto.createHash('sha256').update(JSON.stringify([e.seq, e.kind, e.history_id, content, e.prev_hash])).digest('hex');
      d.prepare('UPDATE history_chain SET content_hash=?, row_hash=?, keyed=0 WHERE seq=?').run(content, plain, e.seq);
    });
    r = (await verify(W.admin)).json;
    assert.equal(r.counts.edited || 0, editedBefore - 1, 'the edit itself now "matches"…');
    assert.ok(r.counts['unkeyed-after-keyed'] >= 1, '…but the re-made entry has no key, and that is named: ' + JSON.stringify(r.counts));
    db(d => {
      const f = d.prepare('SELECT * FROM history_chain ORDER BY seq DESC LIMIT 1').get();
      d.prepare('UPDATE history_chain SET row_hash=? WHERE seq=?').run('0'.repeat(64), f.seq);                 /* a guessed fingerprint */
      d.prepare('DELETE FROM history_chain WHERE seq=?').run(f.seq - 1);                                        /* an entry removed */
    });
    r = (await verify(W.admin)).json;
    assert.ok(r.counts['forged-entry'] >= 1, 'a guessed fingerprint is named: ' + JSON.stringify(r.counts));
    assert.ok(r.counts.gap >= 1, 'a removed entry leaves a gap that is named');
    const boot = await W.admin.json('/api/bootstrap');
    assert.equal(boot.integrity.history.ok, false, 'the admin\'s warning is up');
  });

  test('at the start: a copy of the tampered file is checked before anything is written, said loudly, shown to admins; nothing repaired', async () => {
    const dir = copyTo();
    const h2 = await H.startHati({ HATI_DATA: dir });
    try {
      assert.match(h2.log(), /HISTORY CHECK FAILED AT START/);
      const a = h2.client('a2');
      await a.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
      const boot = await a.json('/api/bootstrap');
      assert.equal(boot.integrity.history.ok, false, 'the admin is shown it at once');
      assert.ok(Object.keys(boot.integrity.history.counts).length > 0);
      const d = new sqlite.DatabaseSync(path.join(dir, 'hati.db'));
      try { assert.ok(d.prepare("SELECT 1 FROM contract_history WHERE at='2001-01-01T00:00:00.000Z'").get(), 'nothing repaired, nothing deleted'); } finally { d.close(); }
    } finally { await h2.stop(); fs.rmSync(dir, { recursive: true, force: true }); }
  });

  test('without the key: said at the start and to admins, the chain marked unkeyed; with the key back, its plain entries are not taken as keyed', async () => {
    const h3 = await H.startHati({ HATI_INTEGRITY_KEY: '' });
    try {
      assert.match(h3.log(), /INTEGRITY KEY MISSING/);
      const W3 = await H.seedWorkspace(h3, { approvalRules: [] });
      const boot = await W3.admin.json('/api/bootstrap');
      assert.match(boot.integrity.keySay, /HATI_INTEGRITY_KEY is not set/);
      const r = await W3.admin.json('/api/history/verify');
      assert.equal(r.keyed, false); assert.ok(r.unkeyedEntries > 0);
    } finally { await h3.stop(); }
    const h4 = await H.startHati({ HATI_INTEGRITY_KEY: 'short' });
    try { assert.match(h4.log(), /shorter than 32 characters/); } finally { await h4.stop(); }
  });

  test('THE UPGRADE: an existing database with no chain is chained at its first start; no contract changes but the new table', async () => {
    const dir = copyTo();
    const f = path.join(dir, 'hati.db');
    let before;
    { const d = new sqlite.DatabaseSync(f);
      try {
        /* a database from before this version: no chain, no protections' log (both new in it) */
        for (const t of d.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND (tbl_name='history_chain' OR tbl_name='integrity_events')").all()) d.exec('DROP TRIGGER ' + t.name);
        d.exec('DROP TABLE history_chain; DROP TABLE integrity_events');
        /* nor the erase's records and marks (also new in it): an older file never held them */
        for (const t of d.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND (tbl_name IN ('history_redactions','erase_records','history_permit') OR name='contract_history_redacted')").all()) d.exec('DROP TRIGGER ' + t.name);
        d.exec('DROP TABLE IF EXISTS erase_records; DROP TABLE IF EXISTS erase_requests; ALTER TABLE history_redactions DROP COLUMN erase_id; ALTER TABLE history_permit DROP COLUMN erase_id');
        before = d.prepare('SELECT id, json, version, seq FROM contracts ORDER BY id').all();
      } finally { d.close(); } }
    const h5 = await H.startHati({ HATI_DATA: dir });
    try {
      const d = new sqlite.DatabaseSync(f);
      try {
        assert.deepEqual(d.prepare('SELECT id, json, version, seq FROM contracts ORDER BY id').all(), before, 'every contract byte for byte as it was');
        const n = d.prepare('SELECT COUNT(*) n FROM contract_history').get().n;
        assert.equal(d.prepare("SELECT COUNT(*) n FROM history_chain WHERE kind='backfill'").get().n, n, 'every line chained once, as backfill');
      } finally { d.close(); }
      assert.doesNotMatch(h5.log(), /HISTORY CHAIN MISSING/, 'an older database had no chain to lose: ' + (h5.log().match(/HISTORY CHAIN MISSING[^\n]*/) || [''])[0]);
      assert.doesNotMatch(h5.log(), /HISTORY CHECK FAILED AT START/, 'a freshly chained history is clean: ' + (h5.log().match(/HISTORY CHECK FAILED AT START[^\n]*/) || [''])[0]);
      assert.doesNotMatch(h5.log(), /PROTECTION MISSING AT START/, 'an older database raises no false alarm: nothing was put in by HaTi before');
      { const d2 = new sqlite.DatabaseSync(f); try { assert.ok(d2.prepare("SELECT 1 FROM integrity_events WHERE kind='installed'").get(), 'the protections are written down from now on'); } finally { d2.close(); } }
      { const d3 = new sqlite.DatabaseSync(f); try { assert.ok(d3.prepare("SELECT 1 FROM history_chain WHERE kind='state-start'").get(), 'each record\'s state is chained from now on');
        assert.equal(d3.prepare("SELECT COUNT(*) n FROM history_chain WHERE kind='state'").get().n, before.length, 'one state per contract, vouched for once');
        assert.equal(d3.prepare("SELECT COUNT(*) n FROM integrity_events WHERE kind='record-changed-outside-hati'").get().n, 0, 'no false alarm'); } finally { d3.close(); } }
    } finally { await h5.stop(); fs.rmSync(dir, { recursive: true, force: true }); }
  });

  /* FRESH REVIEW (8 Dec 2026): the chain emptied (its table dropped and made again) was begun again in silence */
  test('a chain removed from a file that had one is said loudly at the start and shown to admins for good', async () => {
    const dir = copyTo();
    const f = path.join(dir, 'hati.db');
    { const d = new sqlite.DatabaseSync(f);
      try {
        for (const t of d.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND tbl_name='history_chain'").all()) d.exec('DROP TRIGGER ' + t.name);
        d.exec('DROP TABLE history_chain');
        assert.ok(d.prepare('SELECT 1 FROM integrity_events LIMIT 1').get(), 'the file shows it had a chain');
      } finally { d.close(); } }
    const h6 = await H.startHati({ HATI_DATA: dir });
    try {
      assert.match(h6.log(), /HISTORY CHAIN MISSING/);
      const a = h6.client('a6');
      await a.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
      const r = await a.json('/api/history/verify');
      assert.ok(r.counts['chain-removed'] >= 1, JSON.stringify(r.counts));
      assert.equal((await a.json('/api/bootstrap')).integrity.history.ok, false, 'the admin is warned');
    } finally { await h6.stop(); fs.rmSync(dir, { recursive: true, force: true }); }
  });
});

/* D11 · D12 — THE KEYED SEAL: a contract signed and sealed by the server itself (both sides, through the real routes) gets
   seal v4, an HMAC with the host's integrity key over the deal including its title, end date, our entity and the signers.
   Changing any of them in the file — even re-making the plain fingerprint — is named by the server; without the key
   nothing is sealed and the record says why; an older seal is never re-made. */
describe('D11/D12 — the keyed seal binds the title, the end date, our entity and the signers; the file alone cannot re-make it', () => {
  const S = require('../test/f1294-deep-check-r8-steps');
  let h, W;
  const db = fn => { const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db')); try { d.exec('PRAGMA busy_timeout = 5000'); return fn(d); } finally { d.close(); } };
  const rec = id => db(d => JSON.parse(d.prepare('SELECT json FROM contracts WHERE id=?').get(id).json));
  const tamper = (id, fn) => db(d => { const c = JSON.parse(d.prepare('SELECT json FROM contracts WHERE id=?').get(id).json); fn(c);
    d.prepare('UPDATE contracts SET json=? WHERE id=?').run(JSON.stringify(c), id); });
  const signBoth = async id => {
    await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { expiry: '2030-06-30' });
    assert.equal((await S.signOurs(W, id)).status, 200);
    signBoth.token = await S.theySign(h, W, id);
    /* the signed copies go out after the seal and write the record once more: wait for that write (bounded), so a
       tamper below is not overwritten by it */
    let c = rec(id);
    for (let i = 0; i < 100 && !(c.distribution && c.distribution.at); i++) { await new Promise(r => setTimeout(r, 50)); c = rec(id); }
    assert.ok(c.distribution && c.distribution.at, 'the copies went out');
    assert.equal(c.status, 'Signed', 'sealed by the server'); return c;
  };
  before(async () => { ({ h, W } = await S.world()); });
  after(async () => { await h.stop(); });

  test('a new seal is v4, keyed with the host\'s key, over the title, end date, our entity and the signers; every reader is told it verifies', async () => {
    const c = await signBoth('MK-K1');
    assert.equal(c.sealVersion, 4);
    assert.ok(!c.hash.startsWith('0') || c.hash.length === 64);
    const plain = { id: c.id, firstParty: c.execution.firstParty || '', counterparty: c.counterparty, value: c.value, valueType: c.valueType,
      content: 'text:' + c.execution.textHash, signedAt: c.execution.at,
      sigs: c.signatures.map(s => ({ name: s.name || '', at: s.at || '', form: s.form || s.method || '', imageHash: s.imageHash || '' })) };
    assert.notEqual(c.hash, crypto.createHash('sha256').update(JSON.stringify(plain)).digest('hex'), 'not the plain v2 fingerprint anyone can make');
    for (const who of [W.admin, W.unrestricted, W.novalues]) assert.equal((await who.json('/api/contracts/MK-K1'))._sealRecordOk, true, 'the server\'s own check, for every reader');
    const r = await W.admin.json('/api/history/verify');
    assert.ok(r.seals.checked >= 1); assert.ok(!r.problems.some(p => p.contractId === 'MK-K1'), JSON.stringify(r.problems));
  });

  test('D12: with the file, the title, the end date or our entity changed — the seal is named broken, to every reader and to the admin', async () => {
    for (const [id, edit] of [['MK-K2', c => { c.name = 'Changed Title'; }], ['MK-K3', c => { c.expiry = '2099-12-31'; }], ['MK-K4', c => { c.party = 'Someone Else Ltd'; }],
      ['MK-K5', c => { c.signatures[0].title = 'Chief Forger'; }]]) {
      await signBoth(id);
      tamper(id, edit);
      assert.equal((await W.admin.json('/api/contracts/' + id))._sealRecordOk, false, id + ': broken, for a reader with the money');
      assert.equal((await W.novalues.json('/api/contracts/' + id))._sealRecordOk, false, id + ': and without it');
    }
    const r = await W.admin.json('/api/history/verify');
    const broken = r.problems.filter(p => p.kind === 'seal-broken').map(p => p.contractId).sort();
    assert.deepEqual(broken, ['MK-K2', 'MK-K3', 'MK-K4', 'MK-K5']);
    assert.equal((await W.admin.json('/api/bootstrap')).integrity.history.ok, false, 'the admin\'s warning is up');
  });

  test('D11: the value changed AND the seal re-made with the plain v2 fingerprint, or as a v2 seal — both named broken, never "intact"', async () => {
    const c = await signBoth('MK-K6');
    tamper('MK-K6', x => { x.value = 1; x.hash = crypto.createHash('sha256').update(JSON.stringify({ v: 4, forged: true })).digest('hex'); });
    const g6 = await W.novalues.json('/api/contracts/MK-K6'); assert.equal(g6._sealRecordOk, false, JSON.stringify({ h: g6.hash, v: g6.sealVersion, st: g6.status, file: rec('MK-K6').hash, fv: rec('MK-K6').sealVersion }));
    await signBoth('MK-K7');
    /* downgraded to an old version whose plain fingerprint the forger CAN make: the history check names the outside write */
    tamper('MK-K7', x => { x.value = 1; x.sealVersion = 2;
      x.hash = crypto.createHash('sha256').update(JSON.stringify({ id: x.id, firstParty: x.execution.firstParty || '', counterparty: x.counterparty, value: x.value, valueType: x.valueType,
        content: 'text:' + x.execution.textHash, signedAt: x.execution.at, sigs: x.signatures.map(s => ({ name: s.name || '', at: s.at || '', form: s.form || s.method || '', imageHash: s.imageHash || '' })) })).digest('hex'); });
    const r = await W.admin.json('/api/history/verify');
    const k7 = r.problems.filter(p => p.contractId === 'MK-K7').map(p => p.kind);
    assert.ok(k7.some(k => k === 'not-yet-chained' || k === 'written-outside-hati'), 'the downgrade is a write outside HaTi, and named: ' + JSON.stringify(r.problems));
    /* fresh review: and an older kind of seal on a contract signed after keyed sealing began is never "intact" */
    assert.ok(k7.includes('seal-downgraded'), JSON.stringify(k7));
    for (const who of [W.admin, W.novalues]) assert.equal((await who.json('/api/contracts/MK-K7'))._sealRecordOk, false, 'broken, for every reader');
    assert.ok(c.hash);
  });

  /* FRESH REVIEW (8 Dec 2026): a copy without the server's answer (the other side's page, the history export, a light
     copy) read a keyed seal as "altered". The other side's link now carries the server's yes/no about the seal (never
     the seal itself), and a keyed seal with no answer is said UNCHECKED, never broken nor whole. */
  test('the other side\'s link carries the server\'s seal answer; a copy without one says "not checked", never "altered"', async () => {
    await signBoth('MK-K9');
    const tok = signBoth.token;
    const anon = h.client('their-' + rid());
    let g = await anon.raw('/api/shares/' + tok);
    assert.equal(g.status, 200, g.text);
    assert.equal(g.json.executed && g.json.executed.sealOk, true, 'the seal checked by the server: ' + JSON.stringify(g.json.executed));
    assert.ok(!('hash' in (g.json.executed || {})), 'a yes/no, never the seal');
    tamper('MK-K9', c => { c.value = 2; });
    g = await anon.raw('/api/shares/' + tok);
    assert.equal(g.json.executed.sealOk, false, 'and its "broken" when the record no longer matches');
    /* the page's own reading of a keyed seal with no answer, as the browser draws it */
    const { buildWorld } = require('../test/world');
    const win = buildWorld({ negotiationView: true }).win;
    const c = { id: 'MK-K9X', name: 'Keyed', counterparty: 'X', status: 'Signed', folder: 'dist', fields: {}, metadata: {}, audit: [], rounds: [], versions: [],
      signatures: [{ name: 'A', at: '2026-11-01T10:00:00.000Z' }], comments: [], hash: 'a'.repeat(64), sealVersion: 4, execution: { at: '2026-11-01T10:00:00.000Z' } };
    win.negoInit(c);
    let r = await win.negoIntegrityReport(c);
    assert.equal(r.seal.ok, null); assert.equal(r.seal.unchecked, true);
    assert.doesNotMatch(r.seal.detail, /altered/); assert.match(r.detail, /not checked here/);
    r = await win.negoIntegrityReport({ ...c, _sealRecordOk: false });
    assert.equal(r.ok, false); assert.match(r.firstBroken, /does NOT match/);
    r = await win.negoIntegrityReport({ ...c, sealVersion: 2, _sealRecordOk: false });
    assert.equal(r.ok, false, 'the server\'s "broken" wins over an older seal\'s own check');
  });

  /* SECOND FRESH REVIEW (8 Dec 2026): a contract signed ON PAPER carries the scan's own fingerprint as its seal, and an
     import carries 'MIGRATED' — neither is a seal HaTi makes with the key, so neither is "an older kind of seal made
     after keyed sealing began". Read as such, every paper contract filed after the key was set showed as broken. */
  test('a paper-signed or imported contract filed after keyed sealing began is never called "downgraded" nor broken', async () => {
    const at = new Date().toISOString();
    for (const [id, set] of [
      ['MK-KP1', c => { c.status = 'Signed'; c.hash = 'f'.repeat(64); c.execution = { at, by: 'A', method: 'paper', offPlatform: true, fileHash: 'f'.repeat(64) }; }],
      ['MK-KP2', c => { c.status = 'Signed'; c.hash = 'MIGRATED'; c.execution = { at, by: 'A', offPlatform: true }; }]]) {
      await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
      tamper(id, set);
      const r = await W.admin.json('/api/history/verify');
      const kinds = r.problems.filter(p => p.contractId === id).map(p => p.kind);
      assert.ok(!kinds.includes('seal-downgraded') && !kinds.includes('seal-broken'), id + ': ' + JSON.stringify(kinds));
      for (const who of [W.admin, W.novalues]) assert.notEqual((await who.json('/api/contracts/' + id))._sealRecordOk, false, id + ': never "broken" for a reader');
    }
    /* the page's own report: a scan's fingerprint is not compared with the record's seal string (that is Verify seal's
       work, against the file); it is said unchecked here, never "altered" */
    const { buildWorld } = require('../test/world');
    const win = buildWorld({ negotiationView: true }).win;
    for (const extra of [{ hash: 'f'.repeat(64), execution: { at, method: 'paper', offPlatform: true } }, { hash: 'MIGRATED', execution: { at, offPlatform: true } }]) {
      const c = { id: 'MK-KP9', name: 'Paper', counterparty: 'X', status: 'Signed', folder: 'dist', fields: {}, metadata: {}, audit: [], rounds: [], versions: [],
        signatures: [{ name: 'A', at }], comments: [], ...extra };
      win.negoInit(c);
      const r = await win.negoIntegrityReport(c);
      assert.notEqual(r.seal && r.seal.ok, false, JSON.stringify(r.seal));
      assert.doesNotMatch(r.detail, /altered|FAILED/, r.detail);
    }
  });

  test('without the key: nothing is sealed, the record says why, the admin is warned, the outside filing is refused', async () => {
    const h2 = await H.startHati({ HATI_INTEGRITY_KEY: '' });
    try {
      const W2 = await H.seedWorkspace(h2, { approvalRules: [] });
      await S.make(W2, 'MK-K8', [S.ours(W2, { order: 1 }), S.grace({ order: 2 })]);
      assert.equal((await S.signOurs(W2, 'MK-K8')).status, 200);
      await S.theySign(h2, W2, 'MK-K8');
      const d = new sqlite.DatabaseSync(path.join(h2.dataDir, 'hati.db'));
      let c; try { c = JSON.parse(d.prepare("SELECT json FROM contracts WHERE id='MK-K8'").get().json); } finally { d.close(); }
      assert.notEqual(c.status, 'Signed', 'not sealed'); assert.ok(!c.hash, 'no seal written');
      assert.ok((c.audit || []).some(a => a.action === 'Seal waiting' && /HATI_INTEGRITY_KEY/.test(a.detail || '')), 'the record says why: ' + JSON.stringify((c.audit || []).slice(-3)));
      const b = await W2.admin.json('/api/bootstrap');
      assert.ok(b.integrity && b.integrity.keySay, 'the admin is told the key is missing');
      assert.match(h2.log(), /INTEGRITY KEY MISSING/);
    } finally { await h2.stop(); }
  });
});

/* D1 · D2 · D8 — THE PROTECTIONS: nothing in HaTi removes them while it runs; one removed from outside is named now and
   at the next start; their own log cannot be quietly edited */
describe('D1/D2/D8 — the history\'s protections', () => {
  const fs = require('node:fs');
  const SRC = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
  test('nothing in HaTi drops a protection after the start: every DROP TRIGGER is in the start-up block, before the lock; no script has one', () => {
    const lockAt = SRC.indexOf('db.exec = sql => { protectionLock(sql)');
    assert.ok(lockAt > 0, 'the lock is in place');
    const drops = [...SRC.matchAll(/DROP TRIGGER/g)].map(m => m.index);
    assert.ok(drops.length >= 3);
    assert.deepEqual(drops.filter(i => i > lockAt && !SRC.slice(i - 400, i).includes('PROT_LOCK_RE')), [], 'no DROP TRIGGER after the lock');
    for (const f of fs.readdirSync(path.join(__dirname, '..', 'scripts'))) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', 'scripts', f), 'utf8'), /DROP\s+TRIGGER|writable_schema/i, f);
    assert.match(SRC, /protectionLock\(sql\);\s*const st = _dbPrepare\(sql\)/, 'prepared statements pass the lock too');
  });
  test('the lock itself refuses dropping a trigger, a protected table, or switching the safety rules off — and lets ordinary work through', () => {
    const line = SRC.match(/const PROT_TABLES = (\[[^\]]*\]);/)[1];
    const reSrc = SRC.slice(SRC.indexOf('const PROT_LOCK_RE = '), SRC.indexOf("'i');", SRC.indexOf('const PROT_LOCK_RE = ')) + 5);
    const re = new Function('PROT_TABLES', reSrc + '; return PROT_LOCK_RE;')(eval(line));
    for (const bad of ['DROP TRIGGER contract_history_no_update', 'drop   trigger if exists x', 'PRAGMA writable_schema = ON', 'PRAGMA main.recursive_triggers=0',
      'DROP TABLE contract_history', 'DROP TABLE IF EXISTS "history_chain"', 'ALTER TABLE history_redactions RENAME TO x', 'alter table integrity_events add column z',
      /* fresh review: any schema's name before the table, quoted or not; a second database attached */
      'DROP TABLE "main"."contract_history"', 'ALTER TABLE temp . erase_records RENAME TO y', 'PRAGMA "main".writable_schema=1', "ATTACH DATABASE 'x.db' AS other", ' attach  ? as two',
      /* second fresh review: the contracts table carries the history's own triggers — dropping it (or renaming it away,
         then dropping that) drops them; adding a column stays HaTi's ordinary work */
      'DROP TABLE contracts', 'drop table if exists main."contracts"', 'ALTER TABLE contracts RENAME TO old_contracts', 'ALTER TABLE contracts RENAME COLUMN json TO j',
      'ALTER TABLE "contracts" DROP COLUMN json'])
      assert.ok(re.test(bad), bad);
    /* and read with its comments taken out: a comment between the words is no way round */
    const strip = new Function(SRC.slice(SRC.indexOf('const sqlNoComments = '), SRC.indexOf('\n', SRC.indexOf('const sqlNoComments = '))) + '; return sqlNoComments;')();
    for (const bad of ['DROP/**/TRIGGER contract_history_no_update', 'DROP -- note\n TRIGGER x', 'ALTER /* x */ TABLE history_chain RENAME TO z'])
      assert.ok(re.test(bad) || re.test(strip(bad)), bad);
    assert.match(SRC, /PROT_LOCK_RE\.test\(String\(sql\)\) \|\| PROT_LOCK_RE\.test\(sqlNoComments\(sql\)\)/, 'the lock reads both');
    for (const ok of ['SELECT * FROM contract_history', 'INSERT INTO contracts (id) VALUES (1)', 'DROP TABLE IF EXISTS hs_docs', 'PRAGMA wal_checkpoint(TRUNCATE)',
      'ALTER TABLE contracts ADD COLUMN x TEXT', "CREATE TRIGGER IF NOT EXISTS hs_x AFTER INSERT ON contracts BEGIN SELECT 1; END",
      "INSERT INTO outbox (body) VALUES ('please attach the file')", 'SELECT attachments FROM intake'])
      assert.ok(!re.test(ok), ok);
  });
  test('the protections\' own log is chained: a line edited with its trigger dropped, or one added from outside, is named; who must not: only an admin runs the check', async () => {
    const h = await H.startHati(); const W = await H.seedWorkspace(h, { approvalRules: [] });
    try {
      await W.admin.json('/api/users', { method: 'POST', body: { name: 'Vic Viewer', email: 'vic@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
      W.viewer = h.client('vic');
      await W.viewer.json('/api/login', { method: 'POST', body: { email: 'vic@example.co.ke', password: 'temporary-pass-1' } });
      await W.viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'own-pass-' + rid() } });
      const f = path.join(h.dataDir, 'hati.db');
      const d = new sqlite.DatabaseSync(f);
      try {
        assert.ok(d.prepare("SELECT 1 FROM integrity_events WHERE kind='installed'").get(), 'written at the start');
        assert.throws(() => d.prepare("UPDATE integrity_events SET detail='{}'").run(), /add-only/);
        assert.throws(() => d.prepare('DELETE FROM integrity_events').run(), /add-only/);
        assert.throws(() => d.prepare("INSERT OR REPLACE INTO integrity_events (id, at, kind, detail) VALUES (1, 'x', 'installed', '{}')").run(), /never replaced/);
        d.exec('DROP TRIGGER integrity_events_no_update');
        d.prepare("UPDATE integrity_events SET detail='{\"names\":[]}' WHERE kind='installed'").run();
        d.prepare("INSERT INTO integrity_events (at, kind, detail) VALUES ('2026-01-01T00:00:00Z', 'installed', '{}')").run();
      } finally { d.close(); }
      assert.equal((await W.viewer.raw('/api/history/verify')).status, 403);
      assert.equal((await W.unrestricted.raw('/api/history/verify')).status, 403);
      assert.equal((await h.client('anon').raw('/api/history/verify')).status, 401);
      const r = await W.admin.json('/api/history/verify');
      assert.ok(r.counts['protection-log-edited'] >= 1, JSON.stringify(r.counts));
      assert.ok(r.counts['protection-log-outside-hati'] >= 1);
      assert.ok(r.problems.some(p => p.kind === 'protection-missing-now' && p.name === 'integrity_events_no_update'));
      assert.equal((await W.admin.json('/api/bootstrap')).integrity.history.ok, false, 'the admin is warned');
      assert.equal((await W.viewer.json('/api/bootstrap')).integrity, undefined, 'a Viewer is not');
    } finally { await h.stop(); }
  });
  /* FRESH REVIEW (8 Dec 2026): with the file, a contract's history rule switched off, the record changed, and the rule put
     back EXACTLY as it was — no history line, no protection missing — went unnoticed. Each stored record's state is now
     chained (keyed); one not as HaTi left it is named at the next check, written in the protections' log at the next
     write or start (shown 30 days), and an older kind of seal on a contract signed after keyed sealing began is broken. */
  test('a contract changed in the file with its history rule off and put back exactly is named — at the check, at the next write, after a restart; removed too', async () => {
    const fs2 = require('node:fs'), os = require('node:os');
    const h = await H.startHati(); const W = await H.seedWorkspace(h, { approvalRules: [] });
    let dir = null, h2 = null;
    const f = path.join(h.dataDir, 'hati.db');
    const db = fn => { const d = new sqlite.DatabaseSync(f); try { d.exec('PRAGMA busy_timeout = 5000'); return fn(d); } finally { d.close(); } };
    const put = c => W.admin.json('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
    const quiet = (id, sql) => db(d => {   /* the history rule off, the change, the rule put back as it was */
      const trig = id.endsWith('DEL') ? 'contract_history_on_delete' : 'contract_history_on_update';
      const was = d.prepare("SELECT sql FROM sqlite_master WHERE type='trigger' AND name=?").get(trig).sql;
      const n0 = d.prepare('SELECT COUNT(*) n FROM contract_history').get().n;
      d.exec('DROP TRIGGER ' + trig); d.prepare(sql).run(id); d.exec(was);
      assert.equal(d.prepare('SELECT COUNT(*) n FROM contract_history').get().n, n0, 'no history line written');
      assert.equal(d.prepare("SELECT sql FROM sqlite_master WHERE name=?").get(trig).sql, was, 'the rule is back exactly');
    });
    try {
      for (const id of ['MK-ST1', 'MK-ST2', 'MK-STDEL', 'MK-STOK']) await put(H.fixtureContract(id, 'State ' + id, 'St Co', H.FOLDER_A, 500000, 'Under Review'));
      assert.equal((await W.admin.json('/api/history/verify')).ok, true, 'clean before');
      quiet('MK-ST1', "UPDATE contracts SET value=1, json=json_set(json, '$.value', 1) WHERE id=?");
      quiet('MK-STDEL', 'DELETE FROM contracts WHERE id=?');
      let r = await W.admin.json('/api/history/verify');
      const named = r.problems.filter(p => p.kind === 'record-changed-outside-hati').map(p => p.contractId).sort();
      assert.deepEqual(named, ['MK-ST1', 'MK-STDEL'], JSON.stringify(r.problems));
      assert.ok(!r.problems.some(p => p.kind === 'protection-missing-now'), 'nothing else to see: the rule is back');
      assert.equal((await W.admin.json('/api/bootstrap')).integrity.history.ok, false, 'the admin is warned');
      /* HaTi writes to it next: the change is written in the protections' log, never blessed */
      const full = await W.admin.json('/api/contracts/MK-ST1'); const v = full._v; delete full._v;
      assert.equal((await W.admin.raw('/api/contracts/MK-ST1', { method: 'PUT', body: { contract: { ...full, lastAction: 'a later save' }, baseVersion: v } })).status, 200);
      assert.match(h.log(), /CONTRACT CHANGED OUTSIDE HaTi: MK-ST1/);
      r = await W.admin.json('/api/history/verify');
      assert.ok(r.problems.some(p => p.kind === 'record-changed-outside-hati' && p.contractId === 'MK-ST1' && p.eventId), 'still shown, from the log: ' + JSON.stringify(r.problems));
      db(d => assert.throws(() => d.prepare("DELETE FROM integrity_events WHERE kind='record-changed-outside-hati'").run(), /add-only/));
      /* changed while HaTi is stopped: said at the start */
      quiet('MK-ST2', "UPDATE contracts SET json=json_set(json, '$.name', 'Renamed In The File'), name='Renamed In The File' WHERE id=?");
      dir = fs2.mkdtempSync(path.join(os.tmpdir(), 'hati-st-'));
      db(d => d.exec(`VACUUM INTO '${path.join(dir, 'hati.db')}'`));
      h2 = await H.startHati({ HATI_DATA: dir });
      assert.match(h2.log(), /CONTRACT CHANGED OUTSIDE HaTi: MK-ST2/);
      const a = h2.client('a2');
      await a.json('/api/login', { method: 'POST', body: { email: 'admin@example.co.ke', password: 'adminpassword1' } });
      r = await a.json('/api/history/verify');
      const after = new Set(r.problems.filter(p => p.kind === 'record-changed-outside-hati').map(p => p.contractId));
      assert.ok(after.has('MK-ST2') && after.has('MK-ST1') && after.has('MK-STDEL'), JSON.stringify([...after]));
      assert.ok(!after.has('MK-STOK'), 'an untouched contract is not named');
      for (const c of [h2.client('anon')]) assert.equal((await c.raw('/api/history/verify')).status, 401);
    } finally { if (h2) await h2.stop(); await h.stop(); if (dir) fs2.rmSync(dir, { recursive: true, force: true }); }
  });
  /* fresh review: "changed" is measured against the words HaTi wrote last time (kept as fingerprints in the 'installed'
     line), so a later version that rewords a protection raises no false alarm, and a protection reworded in the file does */
  test('a protection reworded in the file while HaTi is stopped is named "changed" at the start, against the words HaTi last wrote', async () => {
    const fs2 = require('node:fs'), os = require('node:os');
    const h = await H.startHati(); await H.seedWorkspace(h, { approvalRules: [] });
    const dir = fs2.mkdtempSync(path.join(os.tmpdir(), 'hati-pw-'));
    let h2 = null;
    try {
      const f = path.join(dir, 'hati.db');
      { const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
        try {
          const inst = JSON.parse(d.prepare("SELECT detail FROM integrity_events WHERE kind='installed' ORDER BY id DESC").get().detail);
          const live = d.prepare("SELECT sql FROM sqlite_master WHERE name='contract_history_no_delete'").get().sql;
          assert.equal(inst.sql.contract_history_no_delete, crypto.createHash('sha256').update(live, 'utf8').digest('hex'), 'the words HaTi wrote are kept as a fingerprint');
          d.exec(`VACUUM INTO '${f}'`);
        } finally { d.close(); } }
      { const d = new sqlite.DatabaseSync(f);
        try { d.exec("DROP TRIGGER contract_history_no_delete; CREATE TRIGGER contract_history_no_delete BEFORE DELETE ON contract_history WHEN 0 BEGIN SELECT 1; END"); } finally { d.close(); } }
      h2 = await H.startHati({ HATI_DATA: dir });
      assert.match(h2.log(), /PROTECTION MISSING AT START: contract_history_no_delete \(changed\)/);
    } finally { if (h2) await h2.stop(); await h.stop(); fs2.rmSync(dir, { recursive: true, force: true }); }
  });
  /* fresh review (speed): the lookup every write makes reads from the chain's end, never all of it; the start reads the
     chain once (the check after it only adds the seals), and a restore's note makes it read again */
  test('speed: the per-write lookups use the chain\'s end or an index, never a walk of the chain; the start reads it once', async () => {
    const h = await H.startHati();
    try {
      const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
      try {
        for (const name of ['lastrow', 'stlast']) {
          const sql = SRC.match(new RegExp(`hcSt\\('${name}', "([^"]+)"\\)`))[1];
          const plan = d.prepare('EXPLAIN QUERY PLAN ' + sql).all(...(name === 'stlast' ? ['x'] : [])).map(r => r.detail).join(' | ');
          /* newest first and one row: SQLite walks back from the chain's end and stops at the first match */
          assert.match(sql, /ORDER BY seq DESC LIMIT 1$/, name + ' reads from the end: ' + sql);
          assert.doesNotMatch(sql, /\bMAX\(|\bCOUNT\(/, name + ' never counts or measures the whole chain');
          assert.doesNotMatch(plan, /TEMP B-TREE/, name + ' sorts nothing: ' + plan);
        }
      } finally { d.close(); }
      assert.match(SRC, /historyCheckNow\(historyIntegrity && !historyIntegrity\.seals \? historyIntegrity : null\)/, 'the check after the start reuses the start\'s');
      /* second fresh review: every write asked "has state tracking started?" with a walk of the chain (no index on kind),
         because the answer was only remembered outside a transaction and a write is always inside one. The start, once
         its marker is committed, remembers it: a write never asks again */
      const ststart = SRC.match(/hcSt\('ststart', "([^"]+)"\)/)[1];
      const d2 = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
      try { assert.match(d2.prepare('EXPLAIN QUERY PLAN ' + ststart).all().map(r => r.detail).join(' | '), /SCAN/, 'the marker question is a walk of the chain'); } finally { d2.close(); }
      const start = SRC.slice(SRC.indexOf("if (first) hcAppend('state-start'"));
      const close = start.indexOf('\n  });\n');
      assert.ok(close > 0);
      assert.match(start.slice(close, close + 400), /^\n  \}\);\n\s*(?:\/\*[\s\S]*?\*\/\s*)?_hcStateOn = true;/, 'remembered once the start has committed the marker');
    } finally { await h.stop(); }
  });
  test('a fresh start raises no alarm and its history is clean', async () => {
    const h = await H.startHati(); const W = await H.seedWorkspace(h, { approvalRules: [] });
    try {
      assert.doesNotMatch(h.log(), /PROTECTION MISSING|HISTORY CHECK FAILED/);
      const r = await W.admin.json('/api/history/verify');
      assert.equal(r.ok, true, JSON.stringify(r.problems));
    } finally { await h.stop(); }
  });
});

/* D13 — THE BACKUP'S MANIFEST, AND THE OUTSIDE ANCHOR (a switch, blocked on the owner's choice of place) */
describe('D13 — a backup is checked before it is restored; the outside anchor is a switch, off', () => {
  const fs = require('node:fs'), os = require('node:os'), http = require('node:http');
  const { spawnSync } = require('node:child_process');
  const RESTORE = path.join(__dirname, '..', 'scripts', 'restore-backup.js');
  const run = (args, env = {}) => spawnSync(process.execPath, [RESTORE, ...args], { encoding: 'utf8', env: { ...process.env, ...env } });
  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'hati-d13-'));
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });

  test('who must not: only an admin makes a backup; the manifest is keyed and names the chain\'s last entry', async () => {
    assert.equal((await h.client('anon').raw('/api/backups', { method: 'POST' })).status, 401);
    assert.equal((await W.unrestricted.raw('/api/backups', { method: 'POST' })).status, 403);
    const b = await W.admin.json('/api/backups', { method: 'POST' });
    const file = path.join(h.dataDir, 'backups', b.backup.file);
    const m = JSON.parse(fs.readFileSync(file + '.manifest.json', 'utf8'));
    assert.equal(m.sha256, b.backup.sha256); assert.ok(m.chainSeq > 0); assert.match(m.mac, /^[0-9a-f]{64}$/);
    const body = JSON.stringify([m.v, m.file, m.at, m.bytes, m.sha256, m.chainSeq, m.chainHead, m.contracts]);
    assert.equal(m.mac, crypto.createHmac('sha256', H.TEST_INTEGRITY_KEY).update(body).digest('hex'), 'keyed with the host\'s key');
    const into = tmp(), ok = run([file, into]);
    assert.equal(ok.status, 0, ok.stderr); assert.match(ok.stdout, /matches its manifest/);
    /* every restore is written down: the next start records when and from which copy, verified */
    const h4 = await H.startHati({ HATI_DATA: into });
    try {
      assert.match(h4.log(), /Started on a restored backup: .*verified against its manifest/);
      const d = new sqlite.DatabaseSync(path.join(into, 'hati.db'));
      try { const ev = d.prepare("SELECT detail FROM integrity_events WHERE kind='restored'").get();
        assert.ok(ev && JSON.parse(ev.detail).file === b.backup.file && JSON.parse(ev.detail).verified === true); } finally { d.close(); }
    } finally { await h4.stop(); }
  });

  test('refused: a manifest re-made without the key, a restore without the key, a file one byte changed — nothing touched', async () => {
    const b = await W.admin.json('/api/backups', { method: 'POST' });
    const file = path.join(h.dataDir, 'backups', b.backup.file);
    const dir = tmp(), f2 = path.join(dir, 'b.db');
    fs.copyFileSync(file, f2);
    const m = JSON.parse(fs.readFileSync(file + '.manifest.json', 'utf8'));
    /* re-made with a guessed key */
    fs.writeFileSync(f2 + '.manifest.json', JSON.stringify({ ...m, mac: crypto.createHmac('sha256', 'x'.repeat(40)).update('y').digest('hex') }));
    let target = tmp(); let r = run([f2, target]);
    assert.equal(r.status, 3); assert.match(r.stderr, /not made with this HaTi's key/); assert.equal(fs.existsSync(path.join(target, 'hati.db')), false);
    fs.copyFileSync(file + '.manifest.json', f2 + '.manifest.json');
    r = run([f2, target], { HATI_INTEGRITY_KEY: '' });
    assert.equal(r.status, 3); assert.match(r.stderr, /HATI_INTEGRITY_KEY is not set here/);
    { const d = new sqlite.DatabaseSync(f2); try { d.prepare("UPDATE users SET name='Someone Else' WHERE email='admin@example.co.ke'").run(); } finally { d.close(); } }
    r = run([f2, target]);
    assert.equal(r.status, 3); assert.match(r.stderr, /changed after HaTi made it/); assert.equal(fs.existsSync(path.join(target, 'hati.db')), false);
  });

  test('without the key a backup is still made but carries no manifest, and the log says a restore cannot be verified', async () => {
    const h2 = await H.startHati({ HATI_INTEGRITY_KEY: '' });
    try {
      const W2 = await H.seedWorkspace(h2, { approvalRules: [] });
      const b = await W2.admin.json('/api/backups', { method: 'POST' });
      assert.equal(fs.existsSync(path.join(h2.dataDir, 'backups', b.backup.file + '.manifest.json')), false);
      assert.match(h2.log(), /NO MANIFEST/);
    } finally { await h2.stop(); }
  });

  /* fresh review: the admin's own words say plainly what the check cannot see while the anchor is off */
  test('the admin is told plainly, in both languages, that a rollback of the whole file needs the outside anchor', () => {
    const I = fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n.js'), 'utf8');
    const said = [...I.matchAll(/^\s*st_hist_honest: '(.*)',$/gm)].map(m => m[1]);
    assert.equal(said.length, 2, 'English and Swedish');
    assert.match(said[0], /WHOLE file swapped for an older genuine copy/); assert.match(said[0], /outside anchor/); assert.match(said[0], /cannot stop it/);
    assert.match(said[1], /HELA filen byts mot en äldre äkta kopia/); assert.match(said[1], /yttre ankaret/);
    assert.doesNotMatch(said[0], /cannot be changed/i, 'never "cannot be changed"');
  });

  test('THE OUTSIDE ANCHOR: off and said "Blocked – needs owner" until a place is named; switched on, a backup sends the chain\'s last entry, keyed, and it is written down', async () => {
    const boot = await W.admin.json('/api/bootstrap');
    assert.deepEqual(boot.integrity.anchor, { on: false, say: 'Blocked – needs owner: which outside place?' });
    /* THE ONE ADDRESS RULE (9 Dec 2026): the receiver is a fake network at the function boundary (audit-tests/fake-net.js),
       never an address on this machine — the anchor now goes out through the webhooks' guarded door, which refuses one */
    const flog = path.join(os.tmpdir(), 'hati-anchor-' + rid() + '.log');
    const fakeNet = (dnsMap, hosts = {}) => ({ NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + JSON.stringify(path.join(__dirname, 'fake-net.js'))).trim(),
      FAKE_NET_LOG: flog, FAKE_NET_DNS: JSON.stringify(dnsMap), FAKE_NET_HOSTS: JSON.stringify(hosts) });
    const sent = () => (fs.existsSync(flog) ? fs.readFileSync(flog, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []).filter(e => e.host);
    const h3 = await H.startHati({ HATI_ANCHOR_URL: 'https://anchor.hati-test.example/anchor', ...fakeNet({ 'anchor.hati-test.example': ['93.184.216.34'] }) });
    try {
      const W3 = await H.seedWorkspace(h3, { approvalRules: [] });
      await W3.admin.json('/api/backups', { method: 'POST' });
      for (let i = 0; i < 100 && !sent().length; i++) await new Promise(r => setTimeout(r, 50));
      assert.equal(sent().length >= 1, true, 'sent');
      assert.equal(sent()[0].path, '/anchor'); assert.equal(sent()[0].address, '93.184.216.34', 'to the address the guard approved');
      const a = JSON.parse(sent()[0].body);
      assert.equal(a.mac, crypto.createHmac('sha256', H.TEST_INTEGRITY_KEY).update(JSON.stringify([a.v, a.at, a.why, a.chainSeq, a.chainHead])).digest('hex'));
      assert.equal(JSON.stringify(a).includes('MK-'), false, 'no contract, name or wording leaves — only the fingerprint');
      for (let i = 0; i < 100; i++) { const b3 = await W3.admin.json('/api/bootstrap'); if (b3.integrity.anchor.last) break; await new Promise(r => setTimeout(r, 50)); }
      const b3 = await W3.admin.json('/api/bootstrap');
      assert.equal(b3.integrity.anchor.on, true); assert.equal(b3.integrity.anchor.last.kind, 'anchored');
      assert.equal((await W3.unrestricted.json('/api/bootstrap')).integrity, undefined, 'an Editor is not shown it');
    } finally { await h3.stop(); try { fs.rmSync(flog, { force: true }); } catch (_) { /* a test's own log */ } }
    /* fresh review: the anchor leaves the server, so only https — and (9 Dec 2026) never to this machine or a private
       network, by name or by number, plain or https: the switch stays off and nothing is sent */
    for (const u of ['http://anchor.example.com/in', 'http://127.0.0.1:9/anchor', 'http://localhost:9/anchor', 'https://127.0.0.1/anchor',
      'https://localhost/anchor', 'https://[::1]/anchor', 'https://10.0.0.5/anchor', 'https://169.254.169.254/latest', 'https://db.internal/anchor',
      'https://user:pw@anchor.example.com/in']) {
      const h4 = await H.startHati({ HATI_ANCHOR_URL: u });
      try {
        const W4 = await H.seedWorkspace(h4, { approvalRules: [] });
        assert.equal((await W4.admin.json('/api/bootstrap')).integrity.anchor.on, false, u + ' is not taken');
      } finally { await h4.stop(); }
    }
  });

  test('THE OUTSIDE ANCHOR: a public name that points at this machine is refused on the socket, and the server\'s own routes are never reached', async () => {
    const fs = require('node:fs'), os = require('node:os'), http = require('node:http');
    let reached = 0;
    const srv = http.createServer((req, res) => { reached++; res.end('ok'); });
    srv.on('connection', () => { reached++; });
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const flog = path.join(os.tmpdir(), 'hati-anchor-' + rid() + '.log');
    const host = 'rebind.hati-test.example';
    const h5 = await H.startHati({ HATI_ANCHOR_URL: `https://${host}:${srv.address().port}/anchor`,
      NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + JSON.stringify(path.join(__dirname, 'fake-net.js'))).trim(),
      FAKE_NET_LOG: flog, FAKE_NET_DNS: JSON.stringify({ [host]: ['127.0.0.1'] }), FAKE_NET_HOSTS: JSON.stringify({ [host]: { real: true } }) });
    try {
      const W5 = await H.seedWorkspace(h5, { approvalRules: [] });
      assert.equal((await W5.admin.json('/api/bootstrap')).integrity.anchor.on, true, 'a public-looking name is taken as a setting');
      await W5.admin.json('/api/backups', { method: 'POST' });
      let last = null;
      for (let i = 0; i < 100; i++) { last = (await W5.admin.json('/api/bootstrap')).integrity.anchor.last; if (last) break; await new Promise(r => setTimeout(r, 50)); }
      assert.equal(last && last.kind, 'anchor-failed', 'the send is refused and written down as failed');
      const asked = fs.readFileSync(flog, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(e => e.lookup === host);
      assert.ok(asked.length >= 1, 'the guard really asked what the name points at');
      assert.equal(reached, 0, 'nothing on this machine was reached');
    } finally { await h5.stop(); srv.close(); try { fs.rmSync(flog, { force: true }); } catch (_) { /* a test's own log */ } }
  });
});
