'use strict';
/* f1321 — DEEP CHECK ROUND 19: DATES AND OVERNIGHT SERVICES (found 30 Nov 2026, auto pilot). Each test here failed on
   the code the round started from (origin/main 35b48ee7f); the round's fixes turn them green.
   R19-1 "sent" means sent in the morning run (runReminders → fireTo): a renewal reminder, a decide-by reminder, a held
         step's note and a colleague's reminder about a duty of theirs were marked done BEFORE the email left, never
         waited for, counted, and written on the duty's timeline; a refused one never went again.
   R19-2 the same in every colleague reminder (a named person's yes, an approval step, Ask to look, the handover, Ask an
         admin, a question on a finding): marked before the mail, never given back on a refusal; the handover counted a
         refused reminder as sent, Ask an admin and the finding counted an address as a mail.
   R19-3 the daily (or weekly) brief was marked sent for the day before it left; a refused brief never went that day.
   R19-4 the monthly letter's month stayed claimed when the provider refused every letter, so the sweep never sent it.
   R19-5 Share the calendar mailed a colleague the names and dates of contracts in streams they cannot open (a private
         stream's included); every other mail about a contract asks the reader's streams. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./helpers');
/* the server's own calendar day (it counts days where it stands, isoDay), n days on — built from now, never a date */
const ld = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ago = days => new Date(Date.now() - days * 864e5).toISOString();
const wait = ms => new Promise(r => setTimeout(r, ms));
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const SRV = strip(fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8'));
const fnBody = name => { const i = SRV.indexOf(name); assert.ok(i >= 0, name); return SRV.slice(i, SRV.indexOf('\n}\n', i)); };

describe('f1321 round 19 on the server', () => {
  let h, W;
  const MEMBER = 'everything@example.co.ke', ADMIN = 'admin@example.co.ke';
  const tries = (to, re) => h.mail.sent.filter(m => m.to === to && re.test(String(m.subject) + '\n' + String(m.text)));
  const plant = (id, over) => H.plantContract(h, W.admin, { ...H.fixtureContract(id, 'Cold store ' + id, 'Kabras Sugar', H.FOLDER_A, 900000, 'Signed', 'Words.'),
    hash: 'x', counterpartyEmail: 'ops@kabras.example', ...over });
  const db = () => { const { DatabaseSync } = require('node:sqlite'); const d = new DatabaseSync(path.join(h.dataDir, 'hati.db')); d.exec('PRAGMA busy_timeout = 5000'); return d; };
  const runAll = () => W.admin.json('/api/reminders/run', { method: 'POST', body: {} });
  before(async () => {
    h = await H.startHatiWithMail();
    W = await H.seedWorkspace(h, { approvalRules: [] });
  });
  after(async () => { await h.stop(); });

  test('R19-1a a renewal reminder the provider refused is not marked sent, and goes on the next run', async () => {
    await plant('MK-R19-REN', { name: 'Cold store renewal R19', owner: { id: W.users.unrestricted.id, name: 'Unrestricted Legal' },
      expiry: ld(90), metadata: { expiryDate: ld(90) } });
    h.mail.reset(); h.mail.setMode('refuse');
    await runAll(); await wait(400);
    h.mail.setMode('ok');
    assert.equal(tries(MEMBER, /Cold store renewal R19/).length, 1, 'the 90-day reminder was tried once');
    await runAll(); await wait(400);
    assert.equal(tries(MEMBER, /Cold store renewal R19/).length, 2, 'refused, so the next run sends it again');
    await runAll(); await wait(400);
    assert.equal(tries(MEMBER, /Cold store renewal R19/).length, 2, 'and once it went, never again');
  });

  test("R19-1b a colleague's reminder about a duty of theirs is on the timeline only once it went", async () => {
    await plant('MK-R19-OB', { name: 'Pallet return R19', obligations: [{ id: 'o9', desc: 'Return the pallets R19', party: 'theirs',
      due: ld(7), status: 'open', assignee: 'Unrestricted Legal' }] });
    h.mail.reset(); h.mail.setMode('refuse');
    await runAll(); await wait(400);
    h.mail.setMode('ok');
    let log = await W.admin.json('/api/contracts/MK-R19-OB/ob-reminders');
    assert.equal(log.reminders.filter(x => x.ob === 'o9').length, 0, 'a refused reminder is not on the timeline');
    await runAll(); await wait(400);
    assert.equal(tries(MEMBER, /Return the pallets R19/).length, 2, 'it is sent again');
    log = await W.admin.json('/api/contracts/MK-R19-OB/ob-reminders');
    assert.equal(log.reminders.filter(x => x.ob === 'o9').length, 1, 'and recorded once it went');
  });

  test('R19-2a Ask an admin: a refused reminder is not stamped, and goes again', async () => {
    const d = db();
    d.prepare('INSERT INTO settings_asks (id,by_id,by_name,what,why,panel,status,created_at) VALUES (?,?,?,?,?,?,?,?)')
      .run('ASK-R19', W.users.unrestricted.id, 'Unrestricted Legal', 'Turn on the R19 setting', '', '', 'open', ago(5));
    d.close();
    h.mail.reset(); h.mail.setMode('refuse');
    await runAll(); await wait(300);
    h.mail.setMode('ok');
    const d2 = db(); const row = d2.prepare("SELECT reminded_at FROM settings_asks WHERE id='ASK-R19'").get(); d2.close();
    assert.equal(row.reminded_at, null, 'no reminder went, so none is stamped');
    await runAll(); await wait(300);
    assert.equal(tries(ADMIN, /Turn on the R19 setting/).length, 2, 'the next run sends it');
  });

  test('R19-2b a question on a finding: a refused reminder is not stamped', async () => {
    const d = db();
    d.prepare('INSERT INTO map_findings (id,by_id,by_name,title,created_at) VALUES (?,?,?,?,?)').run('FD-R19', W.users.restricted.id, 'Restricted Legal', 'Finding R19', ago(6));
    d.prepare('INSERT INTO map_finding_sends (id,finding_id,from_id,from_name,to_id,to_name,ask,status,created_at) VALUES (?,?,?,?,?,?,?,?,?)')
      .run('FS-R19', 'FD-R19', W.users.restricted.id, 'Restricted Legal', W.users.unrestricted.id, 'Unrestricted Legal', 'Is the R19 rebate right?', 'open', ago(5));
    d.close();
    h.mail.reset(); h.mail.setMode('refuse');
    await runAll(); await wait(300);
    h.mail.setMode('ok');
    const d2 = db(); const row = d2.prepare("SELECT reminded_at FROM map_finding_sends WHERE id='FS-R19'").get(); d2.close();
    assert.equal(row.reminded_at, null, 'no reminder went, so none is stamped');
    await runAll(); await wait(300);
    assert.equal(tries(MEMBER, /R19 rebate/).length, 2, 'the next run sends it');
  });

  test('R19-2c every colleague reminder gives its mark back where the provider refused it', () => {
    for (const f of ['async function runNamedYesReminders', 'async function runRuleStepReminders', 'async function runLookReminders', 'async function runHandoverReminders'])
      assert.match(fnBody(f), /srvOnceGiveBack\(/, f + ' gives the mark back on a refusal');
    assert.doesNotMatch(fnBody('async function runHandoverReminders'), /r\.sent !== false/, 'a refused handover reminder is not counted as sent');
  });

  test('R19-3 a refused daily brief goes again the same day', async () => {
    await plant('MK-R19-DB', { name: 'Brief fixture R19', status: 'Under Review', hash: undefined,
      obligations: [{ id: 'od', desc: 'File the R19 statement', due: ld(2), status: 'open', assignee: 'Unrestricted Legal' }] });
    h.mail.reset(); h.mail.setMode('refuse');
    await W.admin.raw('/api/daily-brief/run', { method: 'POST', body: {} }); await wait(400);
    h.mail.setMode('ok');
    assert.equal(tries(MEMBER, /File the R19 statement/).length, 1);
    await W.admin.raw('/api/daily-brief/run', { method: 'POST', body: {} }); await wait(400);
    assert.equal(tries(MEMBER, /File the R19 statement/).length, 2, 'refused, so the brief goes on the next sweep that day');
  });

  test('R19-4 the monthly letter gives its month back when no letter went', () => {
    assert.match(fnBody('async function runMonthlyReport'), /srvOnceGiveBack\(key\)/);
  });

  test('R19-5 Share the calendar never mails a colleague a contract they cannot open', async () => {
    h.mail.reset();
    const r = await W.admin.raw('/api/calendar/share', { method: 'POST', body: { toId: W.users.restricted.id, note: '',
      lines: ['2027-01-10 · Renewal — Naivas listing R19 (MK-B1) · in 40 days', '2027-01-12 · Ends — Kabras supply R19 (MK-A1) · in 42 days'],
      ids: ['MK-B1', 'MK-A1'] } });
    await wait(300);
    const got = h.mail.sent.filter(m => m.to === 'restricted@example.co.ke');
    assert.ok(!got.some(m => /Naivas listing R19/.test(m.text)), 'a stream they cannot open is never named to them');
    assert.equal(r.status, 200, r.text);
    assert.ok(got.some(m => /Kabras supply R19/.test(m.text)), 'what they may open still goes');
  });
});
