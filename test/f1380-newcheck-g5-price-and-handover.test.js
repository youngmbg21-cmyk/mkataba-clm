'use strict';
/* f1380 — NEW-CHANGES CHECK, GROUP 5 (1 Dec 2026): PR #1159, a price rise warned before it takes effect, and a person's
   work handed over when they leave — checked against Deep Check round 28's hand-on (srvViewerHandOn). Each test here
   failed on the code the check started from (origin/main 1a7ddae11); the fixes turn them green.
   G5-1 a price rise on a duty of OURS was never mailed 60 days ahead (runOurPromises stops at 7 days; only a duty of
        theirs, watched by a colleague, carried the 60-day line).
   G5-2 the handover wrote each contract without moving its version: a tab holding the old copy saved over it and put
        a duty back on its old holder, silently.
   G5-3 a confidential deal (a code name) was listed and handed over by an admin who may not open it, and to a colleague
        who may not open it.
   G5-4 an approval rule naming the person by name only (no id) — which the made-a-Viewer / removal hand-on treats as
        theirs — was not offered in the handover.
   G5-5 a request in a private stream the admin is not named on was listed by its title; and a request was handed to a
        colleague who cannot see its stream.
   G5-6 made a Viewer (or removed), the duties of ours they watch were not said: the hand-on counted contracts they own,
        lead or sign, never the duties the handover lists.
   G5-7 the duty's "Next: …" line named the 7-days-before reminder on a price rise, whose first mail goes 60 days ahead. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./helpers');
/* counted from the WORKSPACE'S day (AI_DAY_TZ, Africa/Nairobi — srvDayStart), never the host's UTC: after 21:00 UTC a
   UTC day sits one short of the overnight run's count, and a test whose answer depends on the hour it runs is worse than none */
const WS_DAY = new Date().toLocaleDateString('en-CA', { timeZone: process.env.AI_DAY_TZ || 'Africa/Nairobi' });
const day = n => new Date(Date.parse(WS_DAY + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

describe('f1380 group 5 on the server', () => {
  let h, W, adminId;
  const sentTo = to => h.mail.sent.filter(m => m.to === to || (Array.isArray(m.to) && m.to.includes(to)));
  const plant = (id, over) => H.plantContract(h, W.admin, { ...H.fixtureContract(id, 'Cold store ' + id, 'Kabras Sugar', H.FOLDER_A, 900000, 'Signed', 'Words.'),
    hash: 'x', ...over });
  const get = id => W.admin.json('/api/contracts/' + id);
  before(async () => {
    h = await H.startHatiWithMail({}, { HATI_AGENTS_AUTO: 'off' });
    W = await H.seedWorkspace(h, { contracts: [], approvalRules: [] });
    adminId = String((await W.admin.json('/api/bootstrap')).me.id);
  });
  after(async () => { await h.stop(); });
  const U = () => W.users.unrestricted;

  test('G5-1 a price rise on a duty of ours is mailed 60 days ahead, once', async () => {
    await plant('MK-G51', { owner: { id: U().id, name: U().name },
      obligations: [{ id: 'pr1', desc: 'Kenya CPI rise under §7.2', party: 'us', due: day(60), status: 'open', origin: 'price',
        price: { kind: 'index', effective: day(90), objectBy: day(60), noticeDays: 30 } }] });
    h.mail.reset();
    await W.admin.json('/api/agents/ours/run', { method: 'POST', body: {} });
    const m = sentTo('everything@example.co.ke').filter(x => /price rise is coming/i.test(x.subject || ''));
    assert.equal(m.length, 1, 'the duty\'s person is told 60 days ahead: ' + JSON.stringify(h.mail.sent.map(x => x.subject)));
    await W.admin.json('/api/agents/ours/run', { method: 'POST', body: {} });
    assert.equal(sentTo('everything@example.co.ke').filter(x => /price rise is coming/i.test(x.subject || '')).length, 1, 'once');
    const log = await W.admin.json('/api/contracts/MK-G51/ob-reminders');
    assert.deepEqual(log.reminders.filter(x => x.ob === 'pr1').map(x => x.kind), ['price'], 'on the duty\'s timeline, as the price warning');
    assert.match(strip(R('server/server.js')), /price rise ahead: \$\{c\.name\}`, \(\) => obRemindLog\(c\.id, okey, 'price'/, 'the colleague watching theirs: the same kind');
  });

  test('G5-2 a handover moves the version: a tab holding the old copy cannot put the duty back on its old holder', async () => {
    await plant('MK-G52', { obligations: [{ id: 'd2', desc: 'Send the site plan', party: 'us', due: day(30), status: 'open', assignee: U().name }] });
    const held = await W.unrestricted.json('/api/contracts/MK-G52'); const v = held._v; delete held._v;
    const r = await W.admin.json('/api/users/' + U().id + '/handover', { method: 'POST', body: { items: [{ kind: 'duty', ref: 'MK-G52:d2', to: adminId }] } });
    assert.ok(r.moved.some(x => x.ref === 'MK-G52:d2'), JSON.stringify(r));
    const put = await W.unrestricted.raw('/api/contracts/MK-G52', { method: 'PUT', body: { contract: held, baseVersion: v } });
    assert.equal(put.status, 409, 'the old copy meets a conflict, not a silent undo: ' + put.text);
    assert.equal((await get('MK-G52')).obligations[0].assignee, 'Amina Otieno', 'the handover stands');
  });

  test('G5-3 a confidential deal: never listed nor handed over by an admin outside it, never to a colleague outside it', async () => {
    await plant('MK-G53', { owner: { id: U().id, name: U().name }, status: 'Draft' });
    const cn = await W.unrestricted.raw('/api/contracts/MK-G53/code-name', { method: 'PUT', body: { code: 'Project Heron', ids: [] } });
    assert.equal(cn.status, 200, cn.text);
    const Hs = await W.admin.json('/api/users/' + U().id + '/holdings');
    assert.ok(!Hs.items.some(x => x.cid === 'MK-G53'), 'an admin outside the deal is not shown it');
    assert.ok(Hs.hidden >= 1, 'it is counted');
    await W.admin.raw('/api/users/' + U().id + '/handover', { method: 'POST', body: { items: [{ kind: 'contract', ref: 'MK-G53', to: W.users.restricted.id }] } });
    const back = await W.unrestricted.json('/api/contracts/MK-G53');
    assert.equal(String(back.owner.id), String(U().id), 'nor handed over by them');
    /* the admin named on the deal hands it to a colleague who is not */
    await W.unrestricted.json('/api/contracts/MK-G53/code-name', { method: 'PUT', body: { code: 'Project Heron', ids: [adminId] } });
    const r = await W.admin.raw('/api/users/' + U().id + '/handover', { method: 'POST', body: { items: [{ kind: 'contract', ref: 'MK-G53', to: W.users.restricted.id }] } });
    const back2 = await W.unrestricted.json('/api/contracts/MK-G53');
    assert.equal(String(back2.owner.id), String(U().id), 'a colleague who may not open it does not own it: ' + r.text);
    await W.unrestricted.json('/api/contracts/MK-G53/code-name', { method: 'PUT', body: { code: '' } });
  });

  test('G5-4 a rule naming them by name only is theirs to hand over, as the hand-on reads it', async () => {
    await W.admin.json('/api/settings', { method: 'PUT', body: { approvalRules: [
      { id: 'rule-g54', name: 'Big deals', on: true, approver: { kind: 'member', name: U().name } }] } });
    const Hs = await W.admin.json('/api/users/' + U().id + '/holdings');
    assert.ok(Hs.items.some(x => x.kind === 'rule' && x.ref === 'rule-g54'), JSON.stringify(Hs.items.map(x => x.kind + ':' + x.ref)));
    await W.admin.json('/api/settings', { method: 'PUT', body: { approvalRules: [] } });
  });

  test('G5-5 a request: only its stream\'s people take it; one in a private stream the admin is not named on is counted, not listed', async () => {
    const q = await W.unrestricted.json('/api/intake', { method: 'POST', body: { title: 'Sales distributor NDA', need: 'An NDA for the new distributor', folder: H.FOLDER_B } });
    const qid = (q.request || q).id;
    await W.unrestricted.json('/api/intake/' + qid, { method: 'PATCH', body: { status: 'open', assignee: String(U().id) } });
    const r = await W.admin.json('/api/users/' + U().id + '/handover', { method: 'POST', body: { items: [{ kind: 'request', ref: qid, to: W.users.restricted.id }] } }).catch(e => ({ err: e }));
    assert.ok(!(r.moved || []).some(x => x.ref === qid), 'Restricted Legal cannot see the sales stream: ' + JSON.stringify(r));
    const ps = await W.admin.raw('/api/private-streams/sales', { method: 'PUT', body: { on: true, ids: [String(U().id)] } });
    assert.equal(ps.status, 200, ps.text);
    const Hs = await W.admin.json('/api/users/' + U().id + '/holdings');
    assert.ok(!Hs.items.some(x => x.kind === 'request' && x.ref === qid), 'not listed: ' + JSON.stringify(Hs.items));
    assert.ok(!JSON.stringify(Hs).includes('Sales distributor NDA'), 'its title never reaches the admin');
    assert.ok(Hs.hidden >= 1, 'counted');
    await W.admin.raw('/api/private-streams/sales', { method: 'PUT', body: { on: false, ids: [String(U().id)] } });
  });

  /* G5-8 (fresh reviewer): an approval rule kept to one stream went to a colleague who cannot open that stream — its
     contracts would then ask a person who can never see them, and the step could never be answered */
  test('G5-8 a rule kept to one stream goes only to a colleague who can see that stream', async () => {
    await W.admin.json('/api/settings', { method: 'PUT', body: { approvalRules: [
      { id: 'rule-g58', order: 1, name: 'Sales deals', on: true, cond: { type: 'folder', value: H.FOLDER_B }, approver: { kind: 'member', id: String(U().id), name: U().name } }] } });
    const r = await W.admin.raw('/api/users/' + U().id + '/handover', { method: 'POST', body: { items: [{ kind: 'rule', ref: 'rule-g58', to: W.users.restricted.id }] } });
    const boot = await W.admin.json('/api/bootstrap');
    const rule = (((boot.settings || {}).appSettings || boot.settings || {}).approvalRules || []).find(x => x.id === 'rule-g58');
    assert.equal(String(rule.approver.id), String(U().id), 'Restricted Legal cannot see the sales stream, so the rule stays: ' + r.text);
    assert.match(r.text, /cannot see that rule's stream/);
    await W.admin.json('/api/settings', { method: 'PUT', body: { approvalRules: [] } });
  });

  test('G5-6 made a Viewer: the duties of ours they watch are said, so the admin can hand them on', async () => {
    await plant('MK-G56', { obligations: [{ id: 'd1', desc: 'Send the quarterly stock report', party: 'us', due: day(40), status: 'open', assignee: W.users.novalues.name }] });
    const r = await W.admin.json('/api/users/' + W.users.novalues.id, { method: 'PATCH', body: { role: 'viewer' } });
    assert.match(String(r.handedOn || ''), /1 open duty/, 'the hand-on says the duty: ' + JSON.stringify(r.handedOn));
  });
});

describe('f1380 group 5 on the page', () => {
  test('G5-7 a price rise\'s "Next:" line names its 60-days-ahead mail, wherever the reminders are said', () => {
    const O = strip(R('js/obligations.js'));
    const fn = name => (O.match(new RegExp('function ' + name + '\\([^)]*\\)\\{[\\s\\S]*?\\n\\}')) || [''])[0];
    const h = fn('obPriceSteps');
    assert.match(h, /PRICE_WARN_DAYS/, 'one reading of the price step');
    for (const f of ['obligationReminderSay', 'obTheirsPlan', 'obligationReminderLine', 'obligationReminderDay'])
      assert.match(fn(f), /obPriceSteps\(o/, f + ' counts the price warning');
    const vm = require('node:vm'); const c = { window: { PRICE_WARN_DAYS: 60 } }; vm.createContext(c); vm.runInContext(h, c);
    assert.deepEqual(JSON.parse(JSON.stringify(c.obPriceSteps({ origin: 'price' }, 'Ann'))), [[-60, 'Ann']]);
    assert.deepEqual(JSON.parse(JSON.stringify(c.obPriceSteps({ origin: 'jambo' }, 'Ann'))), []);
  });
});
