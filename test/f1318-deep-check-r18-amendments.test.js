'use strict';
/* f1318 — DEEP CHECK ROUND 18: AMENDMENTS AND RENEWALS (found 30 Nov 2026, auto pilot). Each test here failed on the code
   the round started from (origin/main 8f1524af7); the round's fixes turn them green.
   R18-1 the one creator (createAmendment) never asked the Amend doors' one reason (amendmentShutWhy): "Draft an amendment
         to all N" and the dialog's kind switch minted amendments of a DRAFT and of an EXPIRED agreement.
   R18-2 an amendment written on an agreement in another currency was minted with none: a value set on it read in the
         workspace's currency (signing limit, value rules), and the agreement "as amended" printed the amendment's
         figure in the agreement's currency whatever the amendment's own was.
   R18-3 "notice served" was taken as the page wrote it: in anybody's name, on a day still to come — and it silences
         every renewal reminder and stops the automatic renewal being recorded.
   R18-4 the notice period AS AMENDED was read three ways: the page's decide-by day used the agreement's own notice,
         the reminder mails used any amendment with the same end date (an unsigned draft too). */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { buildWorld } = require('./world');
const H = require('./helpers');
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const minus = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const ME = { id: 'u_y', name: 'Young Mbagaya', role: 'admin', email: 'y@hati.co.ke' };
function world(extra){
  const w = buildWorld({ user: ME, family: true, ...(extra || {}) }).win;
  w.state = { settings: {}, contracts: [], activeId: null, view: 'workspace' };
  w.getUsers = () => [ME];
  w.getContract = id => w.state.contracts.find(x => x.id === id) || null;
  w.canEdit = () => true;
  return w;
}
const signedParent = (w, over) => { const c = Object.assign({ id: 'MK-P1', name: 'Supply Agreement', counterparty: 'Delta LLC',
  status: 'Signed', hash: 'h', format: 'rich', redlineText: '<p>Words.</p>', value: 1200000, expiry: day(300),
  metadata: {}, audit: [], signatures: [], fields: {} }, over || {}); w.state.contracts.unshift(c); return c; };

describe('f1318 round 18 on the page', () => {
  test('R18-1 the one creator refuses what every Amend door refuses: a draft, and an expired agreement', () => {
    const w = world();
    const draft = signedParent(w, { id: 'MK-D1', status: 'Draft', hash: null });
    const r = w.createAmendment(draft, { relation: 'amendment', says: 'Raise the price' });
    assert.ok(r && r.error, 'a draft is changed directly, never amended');
    assert.equal(w.state.contracts.filter(x => x.parentId === 'MK-D1').length, 0, 'nothing minted');
    const old = signedParent(w, { id: 'MK-E1' });
    w.contractExpired = c => c && c.id === 'MK-E1';
    const r2 = w.createAmendment(old, { relation: 'amendment' });
    assert.ok(r2 && r2.error, 'an expired agreement is not amended');
    const r3 = w.createAmendment(old, { relation: 'renewal' });
    assert.ok(r3 && r3.contract, 'a renewal is the way on, and stays open');
  });

  test('R18-2 an amendment keeps its agreement\'s currency, and the deal as amended reads the amendment\'s own', () => {
    const w = world();
    const p = signedParent(w, { metadata: { currency: 'EUR' } });
    const kid = w.createAmendment(p, { relation: 'amendment' }).contract;
    assert.equal(w.contractCurrency(kid), 'EUR', 'a figure set on the amendment is in euros, like the paper it amends');
    const q = signedParent(w, { id: 'MK-P2', metadata: { currency: 'EUR' } });
    w.state.contracts.push({ id: 'MK-P2-A1', parentId: 'MK-P2', relation: 'amendment', name: 'Amendment No. 1', status: 'Signed', hash: 'k',
      value: 500000, valueSetHere: true, metadata: { currency: 'USD', effectiveDate: day(-3) } });
    if (w.familyIndexDirty) w.familyIndexDirty();
    const v = w.effectiveValueView(q);
    assert.equal(v.value, 500000);
    assert.equal(w.contractCurrency(v), 'USD', 'the amended figure is printed in the currency it was written in');
    assert.equal(q.metadata.currency, 'EUR', 'nothing written');
  });

  test('R18-4 (page) the decide-by day reads the notice period as amended', () => {
    const w = world({ obligations: true });
    const p = signedParent(w, { id: 'MK-N1', metadata: { noticePeriodDays: 10 } });
    const end = day(120);
    w.state.contracts.push({ id: 'MK-N1-A1', parentId: 'MK-N1', relation: 'amendment', name: 'Amendment No. 1', status: 'Signed', hash: 'k',
      expiry: end, metadata: { expiryDate: end, noticePeriodDays: 30, effectiveDate: day(-5) } });
    if (w.familyIndexDirty) w.familyIndexDirty();
    assert.equal(w.effectiveExpiry(p), end);
    assert.equal(w.renewalDecisionDate(p), minus(end, 30), 'notice of 30 days, as the signed amendment says');
  });
});

describe('f1318 round 18 on the server', () => {
  let h, W;
  const plant = (id, over) => H.plantContract(h, W.admin, { ...H.fixtureContract(id, 'Cold store ' + id, 'Kabras Sugar', H.FOLDER_A, 900000, 'Signed', 'Words.'),
    hash: 'x', ...over });
  const get = id => W.admin.json('/api/contracts/' + id);
  before(async () => {
    h = await H.startHatiWithMail();
    W = await H.seedWorkspace(h, { contracts: [], approvalRules: [] });
  });
  after(async () => { await h.stop(); });

  test('R18-3 a notice is recorded as served only in the saver\'s name, and never on a day still to come', async () => {
    await plant('MK-R18-3', {});
    const full = await get('MK-R18-3');
    full.notice = { servedOn: day(-2), way: 'post', ref: 'DHL 1', at: new Date().toISOString(), by: 'Amina Otieno' };
    const r = await W.unrestricted.raw('/api/contracts/MK-R18-3', { method: 'PUT', body: { contract: full, baseVersion: full._v } });
    assert.equal(r.status, 200, r.text);
    const now = await get('MK-R18-3');
    assert.equal(now.notice.by, 'Unrestricted Legal', 'the person who saved it said so, not the name the page wrote');
    const again = await get('MK-R18-3');
    again.notice = { ...again.notice, servedOn: day(20) };
    const r2 = await W.unrestricted.raw('/api/contracts/MK-R18-3', { method: 'PUT', body: { contract: again, baseVersion: again._v } });
    assert.equal(r2.status, 400, 'a notice served on a day still to come is not a record');
    assert.equal((await get('MK-R18-3')).notice.servedOn, day(-2), 'what stood is kept');
  });

  test('R18-4 (server) the decision reminder never takes its notice from an unsigned draft', async () => {
    h.mail.reset();
    const end = day(37);
    await plant('MK-R18-4', { expiry: day(200), metadata: { currency: 'KES', noticePeriodDays: 10 } });
    await plant('MK-R18-4D', { parentId: 'MK-R18-4', relation: 'amendment', status: 'Draft', hash: null, expiry: end,
      metadata: { expiryDate: end, noticePeriodDays: 30 } });
    await plant('MK-R18-4S', { parentId: 'MK-R18-4', relation: 'amendment', expiry: end,
      metadata: { expiryDate: end, effectiveDate: day(-10) } });
    await W.admin.raw('/api/reminders/run', { method: 'POST', body: {} });
    await new Promise(r => setTimeout(r, 300));
    const decide = h.mail.sent.filter(m => /Renewal decision due/.test(m.subject || '') && /MK-R18-4|Cold store MK-R18-4/.test((m.subject || '') + (m.text || m.body || '')));
    assert.equal(decide.length, 0, 'the signed amendment states no notice: the agreement\'s own 10 days stand (decide by day 27, not day 7)');
  });
});
