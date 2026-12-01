'use strict';
/* f1316 — DEEP CHECK ROUND 17: DUTIES AND REMINDERS (found 30 Nov 2026, auto pilot). Each test here failed on the code
   the round started from (origin/main 85d5ef1d5); the round's fixes turn them green.
   R17-1 a save could mark a duty "Chased" with no email (the owner's 30 Nov rule: Chased only when the email left).
   R17-2 Late promises and Home's desk read "chased" off the person's stamp; the chase route sends the firmer letter only
         after a first letter that LEFT — the owner was told "a firmer chase is ready" and the press sent the first again.
   R17-3 Late promises mailed a person who cannot open the contract's stream (the named person and the owner).
   R17-4 "sent" means sent: their automatic reminder was recorded as sent before it went, and a refused one never went
         again; our duties' reminder was counted and keyed though the provider refused it.
   R17-5 our duties' reminders never reached the duty's timeline record (ob_reminds).
   R17-6 a contract on hold for a dispute (or archived) still reminded and chased the other side.
   R17-7 a duty's completion was taken as the page wrote it: in anybody's name, dated after today. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./helpers');
/* RE-POINTED 1 Dec 2026: the workspace's day, as the reminder run counts it (wsDay) */
const day = n => require('./helpers').wsDay(n);
const wait = ms => new Promise(r => setTimeout(r, ms));
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

describe('f1316 round 17 on the server', () => {
  let h, W;
  const sentTo = to => h.mail.sent.filter(m => m.to === to || (Array.isArray(m.to) && m.to.includes(to)));
  const plant = (id, over) => H.plantContract(h, W.admin, { ...H.fixtureContract(id, 'Cold store ' + id, 'Kabras Sugar', H.FOLDER_A, 900000, 'Signed', 'Words.'),
    hash: 'x', counterpartyEmail: 'ops@kabras.example', ...over });
  const get = id => W.admin.json('/api/contracts/' + id);
  before(async () => {
    h = await H.startHatiWithMail();
    W = await H.seedWorkspace(h, { contracts: [], approvalRules: [] });
  });
  after(async () => { await h.stop(); });

  test('R17-1 a save cannot mark a duty Chased: only the chase route, once the email left', async () => {
    await plant('MK-R17-1', { obligations: [{ id: 'o1', desc: 'Deliver the stock report', party: 'theirs', due: day(-5), status: 'open' }] });
    const full = await get('MK-R17-1');
    full.obligations[0].chasedAt = day(0); full.obligations[0].chasedBy = 'Amina Otieno';
    full.obligations.push({ id: 'o2', desc: 'Return the pallets', party: 'theirs', due: day(-3), status: 'open', chasedAt: day(0), chasedBy: 'Amina Otieno', chaseFirmAt: day(0) });
    const r = await W.unrestricted.raw('/api/contracts/MK-R17-1', { method: 'PUT', body: { contract: full, baseVersion: full._v } });
    assert.equal(r.status, 200, r.text);
    const now = await get('MK-R17-1');
    for (const o of now.obligations) {
      assert.ok(!o.chasedAt && !o.chasedBy && !o.chaseFirmAt, 'no email left, so the duty is not Chased: ' + o.id);
    }
  });

  test('R17-2 Late promises calls the first chase ready where no first letter left, as the chase route then sends', async () => {
    h.mail.reset();
    await plant('MK-R17-2', { owner: { id: W.users.unrestricted.id, name: 'Unrestricted Legal' },
      obligations: [{ id: 'o1', desc: 'Send the insurance certificate', party: 'theirs', due: day(-20), status: 'open', chasedAt: day(-10), chasedBy: 'Amina' }] });
    await W.admin.json('/api/agents/late/run', { method: 'POST', body: {} });
    const m = sentTo('everything@example.co.ke').find(x => /Send the insurance certificate/.test(x.text || x.body || ''));
    assert.ok(m, 'the owner is told');
    const words = m.text || m.body || '';
    assert.doesNotMatch(words, /firmer chase is ready/, 'no firmer chase: no first letter left');
    assert.match(words, /The first chase is ready/);
    const desk = strip(R('js/desknight.js'));
    assert.match(desk, /if\(!o \|\| \(typeof obChaseFirm === 'function' \? obChaseFirm\(o\) : o\.chasedAt\)\) continue;/, "Home's desk reads the route's own question");
    assert.match(desk, /\(c\.hold && c\.hold\.at\) \? \[\] :/, 'and offers no chase on a contract on hold');
  });

  test('R17-3 Late promises never mails somebody who cannot open the contract', async () => {
    h.mail.reset();
    await plant('MK-R17-3', { folder: H.FOLDER_B, owner: { id: W.users.restricted.id, name: 'Restricted Legal' },
      obligations: [{ id: 'o1', desc: 'Deliver the cold-room audit', party: 'theirs', due: day(-4), status: 'open', assignee: 'Restricted Legal' }] });
    await W.admin.json('/api/agents/late/run', { method: 'POST', body: {} });
    assert.equal(sentTo('restricted@example.co.ke').filter(x => /cold-room audit/.test(x.text || x.body || '')).length, 0,
      'Restricted Legal cannot open the sales stream');
  });

  test('R17-4a their reminder refused is not recorded as sent, and goes again on the next run', async () => {
    await W.admin.json('/api/settings', { method: 'PUT', body: { remindTheirs: { on: true } } });
    await plant('MK-R17-4', { participants: [{ id: 'p-peter', name: 'Peter Kamau', email: 'peter@kabras.example', role: 'negotiate' }],
      obligations: [{ id: 'o7', desc: 'Send the monthly stock count', due: day(7), party: 'theirs', status: 'open', remindTheirs: true, remindTo: 'p-peter' }] });
    h.mail.reset(); h.mail.setMode('refuse');
    await W.admin.raw('/api/reminders/run', { method: 'POST', body: {} }); await wait(500);
    h.mail.setMode('ok');
    const log = await W.admin.json('/api/contracts/MK-R17-4/ob-reminders');
    assert.equal(log.reminders.filter(x => x.ob === 'o7').length, 0, 'a refused reminder is not on the timeline');
    h.mail.reset();
    await W.admin.raw('/api/reminders/run', { method: 'POST', body: {} }); await wait(500);
    assert.equal(sentTo('peter@kabras.example').length, 1, 'it goes on the next run');
    const log2 = await W.admin.json('/api/contracts/MK-R17-4/ob-reminders');
    assert.equal(log2.reminders.filter(x => x.ob === 'o7').length, 1, 'and is recorded once it went');
  });

  test('R17-4b our duty\'s reminder refused is not counted, and goes again on the next run', async () => {
    await plant('MK-R17-4B', { owner: { id: W.users.unrestricted.id, name: 'Unrestricted Legal' },
      obligations: [{ id: 'p7', desc: 'Pay the cold-room deposit', party: 'ours', due: day(7), status: 'open' }] });
    h.mail.reset(); h.mail.setMode('refuse');
    const r1 = await W.admin.json('/api/agents/ours/run', { method: 'POST', body: {} });
    h.mail.setMode('ok'); h.mail.reset();
    await W.admin.json('/api/agents/ours/run', { method: 'POST', body: {} });
    assert.equal(sentTo('everything@example.co.ke').filter(x => /cold-room deposit/.test(x.subject || '')).length, 1,
      'the refused reminder goes on the next run: ' + JSON.stringify(r1));
  });

  test('R17-5 our duty\'s reminder is on the duty\'s timeline record', async () => {
    await plant('MK-R17-5', { owner: { id: W.users.unrestricted.id, name: 'Unrestricted Legal' },
      obligations: [{ id: 'p7', desc: 'Send the site plan', party: 'ours', due: day(7), status: 'open' }] });
    await W.admin.json('/api/agents/ours/run', { method: 'POST', body: {} });
    const log = await W.admin.json('/api/contracts/MK-R17-5/ob-reminders');
    const mine = log.reminders.filter(x => x.ob === 'p7');
    assert.equal(mine.length, 1, JSON.stringify(log));
    assert.equal(mine[0].kind, 'soon'); assert.equal(mine[0].to, 'Unrestricted Legal');
  });

  test('R17-6 a contract on hold, or archived, neither reminds nor chases the other side', async () => {
    await W.admin.json('/api/settings', { method: 'PUT', body: { remindTheirs: { on: true } } });
    const hold = { at: new Date().toISOString(), by: 'Amina Otieno', why: 'Dispute over the March delivery' };
    await plant('MK-R17-6', { hold, participants: [{ id: 'p-joy', name: 'Joy Wanjiru', email: 'joy@kabras.example', role: 'negotiate' }],
      obligations: [{ id: 'o7', desc: 'Send the dispute log', due: day(7), party: 'theirs', status: 'open', remindTheirs: true, remindTo: 'p-joy' },
        { id: 'o1', desc: 'Return the crates', due: day(-4), party: 'theirs', status: 'open' }] });
    h.mail.reset();
    await W.admin.raw('/api/reminders/run', { method: 'POST', body: {} }); await wait(500);
    assert.equal(sentTo('joy@kabras.example').length, 0, 'no automatic reminder while on hold');
    const ch = await W.admin.raw('/api/contracts/MK-R17-6/chase', { method: 'POST', body: { obligationId: 'o1' } });
    assert.equal(ch.status, 409, 'a chase is refused while on hold');
    assert.match(ch.json.error, /on hold/);
    assert.equal(sentTo('ops@kabras.example').length, 0);
    const pv = await W.admin.raw('/api/contracts/MK-R17-6/chase-preview?obligationId=o1');
    assert.equal(pv.status, 409, 'and the preview says the same');
    await plant('MK-R17-6B', { archived: true, obligations: [{ id: 'o1', desc: 'Return the crates', due: day(-4), party: 'theirs', status: 'open' }] });
    const ar = await W.admin.raw('/api/contracts/MK-R17-6B/chase', { method: 'POST', body: { obligationId: 'o1' } });
    assert.equal(ar.status, 409, 'an archived contract is quiet: the press and the sweep ask the same');
  });

  test('R17-7 a duty is done in the name of whoever marked it, never on a day after today', async () => {
    await plant('MK-R17-7', { obligations: [{ id: 'p1', desc: 'File the insurance claim', party: 'ours', due: day(-2), status: 'open' }] });
    const full = await get('MK-R17-7');
    Object.assign(full.obligations[0], { status: 'done', completedAt: day(5), completedBy: 'Amina Otieno' });
    const r = await W.unrestricted.raw('/api/contracts/MK-R17-7', { method: 'PUT', body: { contract: full, baseVersion: full._v } });
    assert.equal(r.status, 200, r.text);
    const o = (await get('MK-R17-7')).obligations[0];
    assert.equal(o.completedBy, 'Unrestricted Legal', 'in the name of who marked it');
    assert.ok(String(o.completedAt).slice(0, 10) <= day(1), 'never dated after today: ' + o.completedAt);
    const again = await get('MK-R17-7');
    const r2 = await W.admin.raw('/api/contracts/MK-R17-7', { method: 'PUT', body: { contract: again, baseVersion: again._v } });
    assert.equal(r2.status, 200, r2.text);
    assert.equal((await get('MK-R17-7')).obligations[0].completedBy, 'Unrestricted Legal', 'a later save keeps who did it');
  });
});

test('R17-6 (page) a press of Chase on a deal on hold, archived or declined says the route\'s own reason before the Send screen opens', () => {
  const O = strip(R('js/obligations.js'));
  const ch = O.slice(O.indexOf('async function obligationChase('), O.indexOf('async function obligationChase(') + 1600);
  const shut = ch.indexOf('obChaseShutKey(c)'), page = ch.indexOf('obRemindOpen(cid, obId)');
  assert.ok(shut > 0 && shut < page, 'asked before the Send screen opens');
  const fn = O.slice(O.indexOf('function obChaseShutKey('), O.indexOf('async function obligationChase('));
  for (const k of ['srv_nudge_declined', 'srv_nudge_archived', 'srv_nudge_hold']) assert.match(fn, new RegExp("'" + k + "'"));
});
