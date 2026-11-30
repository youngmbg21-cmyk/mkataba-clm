'use strict';
/* f1322 — DEEP CHECK ROUND 19, FRESH EYES (separate reviewer, 30 Nov 2026): dates and overnight services. Each test
   here failed on the code the review started from (origin/main 3c9d5aef4).
   FE19-1 THE OVERNIGHT RUNS COUNTED "TODAY" ON THE SERVER'S CLOCK (UTC on the host), while the brief's once-a-day key,
          the agents' schedule and the AI budget keep the workspace's day (AI_DAY_TZ, Africa/Nairobi), and the screens
          the reader's. Around midnight a duty "due today" was mailed a day late (or as overdue), the renewal decision's
          "1 day left" came on the deadline itself, and an automatic renewal was recorded on the wrong day.
          PROVED WITH A FIXED CLOCK: the server runs on UTC and the workspace's zone is chosen so its date is NOT
          UTC's at the moment the test runs (UTC+14 or UTC-12), so every count is made across a midnight.
   FE19-2 the automatic-renewal email the provider refused was never sent again (the trail said "could not be sent"
          and nothing more happened).
   FE19-3 a finding's question was reminded every three days to a colleague who has since lost the stream it is about,
          or has been made a Viewer (who cannot answer it) — the reminder carries the finding's title and the question. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const H = require('./helpers');

/* the workspace's zone: one whose date differs from UTC's right now (UTC+14 from 11:00 UTC, else UTC-12) */
const ZONE = new Date().getUTCHours() >= 11 ? 'Etc/GMT-14' : 'Etc/GMT+12';
const W0 = new Date().toLocaleDateString('en-CA', { timeZone: ZONE });
const wday = n => { const d = new Date(W0 + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const wait = ms => new Promise(r => setTimeout(r, ms));

describe('f1322 fresh eyes on round 19: the overnight runs', () => {
  let h, W;
  const about = s => h.mail.sent.filter(m => (m.subject + ' ' + m.text).includes(s));
  const settle = async (pred, ms = 2500) => { const end = Date.now() + ms; while (Date.now() < end && !pred()) await wait(25); await wait(200); };
  const run = () => W.admin.raw('/api/reminders/run', { method: 'POST', body: {} });
  const plant = (id, over) => H.plantContract(h, W.admin, { ...H.fixtureContract(id, 'Cold store ' + id, 'Kabras Sugar', H.FOLDER_A, 900000, 'Signed', 'Words.'),
    hash: 'x', ...over });
  const get = id => W.admin.json('/api/contracts/' + id);
  const sql = fn => { const sqlite = require('node:sqlite'); const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try { d.exec('PRAGMA busy_timeout = 5000'); return fn(d); } finally { d.close(); } };

  before(async () => {
    h = await H.startHatiWithMail({}, { TZ: 'UTC', AI_DAY_TZ: ZONE });
    W = await H.seedWorkspace(h, { contracts: [], approvalRules: [] });
    assert.notEqual(W0, new Date().toISOString().slice(0, 10), 'the fixed clock: the workspace day is not the UTC day');
  });
  after(async () => { await h.stop(); });

  test('FE19-1 a duty due on the workspace\'s day is mailed "due today" — ours and theirs', async () => {
    await plant('MK-FE19-OURS', { owner: { id: W.users.unrestricted.id, name: 'Unrestricted Legal' },
      obligations: [{ id: 'o1', desc: 'Deliver the cold store keys', due: wday(0), status: 'open', assignee: 'Unrestricted Legal' }] });
    await plant('MK-FE19-THEIRS', { obligations: [{ id: 'o1', desc: 'Return the signed pallet log', party: 'theirs',
      due: wday(0), status: 'open', assignee: 'Unrestricted Legal' }] });
    h.mail.reset();
    assert.equal((await run()).status, 200);
    await settle(() => about('Deliver the cold store keys').length && about('Return the signed pallet log').length);
    for (const d of ['Deliver the cold store keys', 'Return the signed pallet log']) {
      const got = about(d);
      assert.equal(got.length, 1, 'one reminder: ' + d);
      assert.match(got[0].subject, /^Due today/, 'due on the workspace\'s day is "due today": ' + d);
    }
  });

  test('FE19-1 the renewal decision\'s "1 day" rung is counted from the workspace\'s day', async () => {
    await plant('MK-FE19-DEC', { name: 'Cold store lease FE19', metadata: { expiryDate: wday(8), noticePeriodDays: 7 } });
    h.mail.reset();
    assert.equal((await run()).status, 200);
    await settle(() => about('Cold store lease FE19').length);
    assert.ok(about('Cold store lease FE19').some(m => /Renewal decision due in 1 day/.test(m.subject)),
      'decide by tomorrow (workspace day): the 1-day rung goes today');
  });

  test('FE19-1 an automatic renewal is recorded once the workspace\'s day passed the end date, not before', async () => {
    const own = { owner: { id: W.users.unrestricted.id, name: 'Unrestricted Legal' } };
    await plant('MK-FE19-AR-PAST', { ...own, metadata: { renewalType: 'auto-renew', expiryDate: wday(-1), renewalTermMonths: 12 } });
    await plant('MK-FE19-AR-TODAY', { ...own, metadata: { renewalType: 'auto-renew', expiryDate: wday(0), renewalTermMonths: 12 } });
    assert.equal((await run()).status, 200);
    const past = await get('MK-FE19-AR-PAST'), today = await get('MK-FE19-AR-TODAY');
    assert.ok(Array.isArray(past.autoRenewed) && past.autoRenewed.length === 1, 'ended yesterday (workspace day): renewed');
    assert.ok(!(today.autoRenewed || []).length, 'ends today (workspace day): still running, not renewed');
  });

  test('FE19-2 an automatic-renewal email the provider refused goes again on the next run, once', async () => {
    await plant('MK-FE19-AR-MAIL', { name: 'Forklift hire FE19', owner: { id: W.users.unrestricted.id, name: 'Unrestricted Legal' },
      metadata: { renewalType: 'auto-renew', expiryDate: wday(-3), renewalTermMonths: 12 } });
    h.mail.setMode('refuse');
    h.mail.reset();
    assert.equal((await run()).status, 200);
    await settle(() => about('Forklift hire FE19').length);
    await wait(300);
    const was = await get('MK-FE19-AR-MAIL');
    assert.ok((was.audit || []).some(a => /could not be sent/.test(a.detail || '')), 'the trail says it did not go');
    h.mail.setMode('ok');
    h.mail.reset();
    assert.equal((await run()).status, 200);
    await settle(() => about('Forklift hire FE19').length);
    const got = about('Forklift hire FE19').filter(m => m.to === 'everything@example.co.ke');
    assert.equal(got.length, 1, 'the refused email goes again on the next run');
    await wait(300);
    const now = await get('MK-FE19-AR-MAIL');
    assert.ok((now.audit || []).some(a => /was emailed about it/.test(a.detail || '')), 'and the trail says it went');
    h.mail.reset();
    assert.equal((await run()).status, 200);
    await wait(600);
    assert.equal(about('Forklift hire FE19').length, 0, 'once it went, never again');
  });

  test('FE19-3 a finding\'s question is not reminded to a colleague who lost its stream, nor to one made a Viewer', async () => {
    await plant('MK-FE19-FDB', { folder: H.FOLDER_B, name: 'Folder B haulage FE19' });
    const old = new Date(Date.now() - 10 * 864e5).toISOString();
    const adminId = sql(d => d.prepare("SELECT id FROM users WHERE role='admin' LIMIT 1").get().id);
    sql(d => {
      d.prepare("INSERT INTO map_findings (id,by_id,by_name,title,ids,created_at) VALUES ('FD-FE19','" + adminId + "','Admin','Haulage rates FE19 secret title','[\"MK-FE19-FDB\"]',?)").run(old);
      d.prepare("INSERT INTO map_finding_sends (id,finding_id,from_id,from_name,to_id,to_name,ask,status,created_at) VALUES ('FS-FE19A','FD-FE19',?,'Admin',?,'Restricted Legal','Why so high?','open',?)")
        .run(String(adminId), String(W.users.restricted.id), old);
      d.prepare("INSERT INTO map_finding_sends (id,finding_id,from_id,from_name,to_id,to_name,ask,status,created_at) VALUES ('FS-FE19B','FD-FE19',?,'Admin',?,'Unrestricted Legal','Why so high?','open',?)")
        .run(String(adminId), String(W.users.unrestricted.id), old);
    });
    /* the unrestricted colleague is made a Viewer since the question was put */
    assert.equal((await W.admin.raw('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { role: 'viewer' } })).status, 200);
    h.mail.reset();
    assert.equal((await run()).status, 200);
    await wait(800);
    const got = about('Haulage rates FE19');
    assert.ok(!got.some(m => m.to === 'restricted@example.co.ke'), 'the restricted colleague cannot open the stream: no reminder');
    assert.ok(!got.some(m => m.to === 'everything@example.co.ke'), 'a Viewer cannot answer: no reminder');
  });
});
