'use strict';
/* DEEP CHECK ROUND 30 — EVERYTHING ELSE: the Notebook, My notes, the Handbook, two languages, printing, pop-ups
   (30 Nov 2026). Run: node --test test/f1346-deep-check-r30-everything-else.test.js
   Each test failed on the code the round started from (origin/main 6fabcf26e).
   R30-1 THE FAULT: the handover form ("they confirmed by email on …") refused a day "that has not come yet" by the UTC
     day (hoToday) while the page offers the reader's day and every overnight count keeps the workspace's day
     (AI_DAY_TZ, round 19's FE19-1). Between midnight and 03:00 in Nairobi "they confirmed today" was refused; on a
     workspace west of UTC a day still to come there was taken.
   R30-2 THE FAULT: the Notebook's "Check due" (the list, the bell, Jambo's search hits) counted from the UTC day (nbToday).
   R30-3 THE FAULT: a private note naming a contract its writer can no longer open could not be marked reviewed,
     snoozed or edited: the save re-asked the STORED contract and refused the whole note ("That contract is not one you
     can see.").
   R30-4 THE FAULT: the computer's numbering notice (gaps, the references still pointing at a deleted clause), the
     renumber preview and its confirmation were English only, and the confirmation was a bare toast that printed nothing.
   PROVED WITH A FIXED CLOCK: the server runs on UTC and the workspace's zone is chosen so its date is not UTC's at the
   moment the test runs (UTC+14 from 11:00 UTC, else UTC-12) — never a test that depends on the day it runs. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const H = require('./helpers');

const ZONE = new Date().getUTCHours() >= 11 ? 'Etc/GMT-14' : 'Etc/GMT+12';
const W0 = new Date().toLocaleDateString('en-CA', { timeZone: ZONE });
const wday = n => { const d = new Date(W0 + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const yearBefore = iso => { const [y, m, d] = iso.split('-'); return `${Number(y) - 1}-${m}-${d}`; };

describe('f1346 round 30, the server: days and private notes', () => {
  let h, W;
  const sql = fn => { const sqlite = require('node:sqlite'); const d = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
    try { d.exec('PRAGMA busy_timeout = 5000'); return fn(d); } finally { d.close(); } };
  before(async () => {
    h = await H.startHati({ TZ: 'UTC', AI_DAY_TZ: ZONE });
    W = await H.seedWorkspace(h, { approvalRules: [] });
    assert.notEqual(W0, new Date().toISOString().slice(0, 10), 'the fixed clock: the workspace day is not the UTC day');
  });
  after(async () => { await h.stop(); });

  test('R30-1 the handover takes "they confirmed by email" on the workspace\'s day, and refuses its tomorrow', async () => {
    const AGREED = ['SUPPLY AGREEMENT', 'This Agreement is made between Nordkust Industri AB and Highland Corporate Ltd.'];
    const c = { id: 'RL-R30', name: 'Supply', counterparty: 'Nordkust Industri AB', folder: 'proc', value: 1000, valueType: 'standard',
      status: 'Under Review', signRoute: 'outside', template: null, redlineText: AGREED.join('\n'), format: 'text',
      fields: {}, metadata: { currency: 'KES' }, audit: [], signatures: [], obligations: [], rounds: [],
      signerPlan: [{ id: 'us1', party: 'internal', order: 1, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false },
        { id: 'th1', party: 'counterparty', order: 2, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false }] };
    const r0 = await W.admin.raw('/api/contracts/RL-R30', { method: 'PUT', body: { contract: c, baseVersion: 0, rlUid: 1 } });
    assert.equal(r0.status, 200, r0.text);
    /* no file: a day the route takes stops at "the agreed Word file did not arrive"; a refused day stops before it */
    const hand = day => W.admin.raw('/api/contracts/RL-R30/handover', { method: 'POST', body: { act: 'hand', how: { kind: 'email', at: day },
      channel: 'download', to: { name: '', email: '' }, note: '', agreedHash: 'h', agreedWords: 12, version: 1, signatoryId: 'us1', file: {} } });
    const today = await hand(wday(0));
    assert.match(String((today.json || {}).error || ''), /Word file did not arrive/, 'the workspace\'s today is a day that has come: ' + today.text);
    const tomorrow = await hand(wday(1));
    assert.match(String((tomorrow.json || {}).error || ''), /not a day that has not come yet/, 'the workspace\'s tomorrow is refused: ' + tomorrow.text);
  });

  test('R30-2 the Notebook\'s "Check due" falls on the workspace\'s day', async () => {
    const add = async name => (await W.admin.json('/api/notebook', { method: 'POST', body: { shelf: 'mine', name, kind: 'law',
      text: 'Art. 1 Scope\nThis law applies to every contract kept here.' } })).doc.id;
    const dueToday = await add('Due today R30'), dueTomorrow = await add('Due tomorrow R30');
    sql(d => {
      for (const [id, day] of [[dueToday, yearBefore(wday(0))], [dueTomorrow, yearBefore(wday(1))]]) {
        const j = JSON.parse(d.prepare('SELECT json FROM notebook_docs WHERE id=?').get(id).json);
        j.checkedAt = day;
        d.prepare('UPDATE notebook_docs SET json=? WHERE id=?').run(JSON.stringify(j), id);
      }
    });
    const list = (await W.admin.json('/api/notebook')).docs;
    const st = id => (list.find(x => x.id === id) || {}).status;
    assert.equal(st(dueToday), 'due', 'checked a year ago on the workspace\'s day: due today');
    assert.notEqual(st(dueTomorrow), 'due', 'a year ago tomorrow: not due yet');
  });

  test('R30-3 a private note naming a contract its writer no longer sees can still be marked reviewed', async () => {
    const made = await W.restricted.json('/api/me/items', { method: 'POST', body: { kind: 'note', item: { body: 'Ask about the sugar price', contractId: 'MK-A1' } } });
    const note = made.item; assert.equal(note.contractId, 'MK-A1');
    await W.admin.json('/api/settings', { method: 'PUT', body: { folderAccess: { [W.users.restricted.id]: [H.FOLDER_B] } } });
    const r = await W.restricted.raw('/api/me/items/' + note.id, { method: 'PUT', body: { item: { ...note, reviewedAt: new Date().toISOString() } } });
    assert.equal(r.status, 200, 'the writer\'s own note takes its review: ' + r.text);
    /* …but a NEW contract they cannot see is still refused */
    const r2 = await W.restricted.raw('/api/me/items/' + note.id, { method: 'PUT', body: { item: { ...note, contractId: 'MK-A2' } } });
    assert.equal(r2.status, 400, 'naming another contract they cannot see is refused');
  });
});

/* ---- R30-4, the page: the computer's numbering notice and renumber preview speak the reader's language ---- */
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fnBody = (src, name) => { const i = src.search(new RegExp('(async )?function ' + name + '\\(')); if (i < 0) return ''; return src.slice(i, src.indexOf('\n}', i) + 2); };
const NGV = R('js/views/negotiation.js');
/* what is left once every book word («key», nested too) and every tag is taken out: no English word may remain */
const unbook = h => { let s = String(h), was; do { was = s; s = s.replace(/«[^«»]*»/g, ' '); } while (s !== was); return s; };
const english = html => unbook(html).replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ').match(/[A-Za-z]{3,}/g) || [];
function stage(extra = {}) {
  const toasts = [];
  const ctx = { _ne: s => String(s == null ? '' : s), _nea: s => String(s == null ? '' : s),
    i18t: (k, v) => '«' + k + (v ? JSON.stringify(v) : '') + '»', i18tn: (k, n, v) => '«' + k + ':' + n + (v ? JSON.stringify(v) : '') + '»',
    toast: (m, k) => toasts.push([m, k]), toasts, ...extra };
  vm.createContext(ctx); ctx.window = ctx;
  for (const f of ['negoNumberingNoticeHtml', 'negoBrokenRefsLine', 'negoBrokenRefsOnlyHtml', 'negoRenumberPreviewHtml', 'negoRenumberOpen'])
    vm.runInContext(fnBody(NGV, f), ctx);
  return ctx;
}

test('R30-4 the numbering notice says each sentence in the reader\'s language', () => {
  const c = { id: 'MK-9' };
  for (const [gaps, broken, locked] of [
    [[{ num: '9', before: '8', after: '10' }], [], false],
    [[{ num: '9' }, { num: '12' }], [{ fromNum: '15', num: '9' }, { fromNum: '', num: '12' }], false],
    [[{ num: '9' }], [{ fromNum: '15', num: '9' }], true],
    [[], [{ fromNum: '15', fromLabel: '', num: '9' }, { fromNum: '16', num: '9' }, { fromNum: '17', num: '9' }, { fromNum: '18', num: '9' }], false],
    [[], [{ fromNum: '15', num: '9' }], true]]) {
    const ctx = stage({ negoNumberingGaps: () => gaps, negoBrokenRefs: () => broken, negoNumberingLocked: () => locked,
      negoRenumberBlocked: () => '', negoRenumberPlan: () => ({ changed: true }) });
    const html = ctx.negoNumberingNoticeHtml(c, { offer: true });
    assert.ok(html, 'a notice is drawn');
    assert.deepEqual(english(html), [], 'English left in the notice: ' + html);
  }
});

test('R30-4 the renumber preview and its confirmation speak the reader\'s language, and the confirmation is said', () => {
  const plan = { changed: true, headings: [{ clauseId: 'a', oldNum: '10', newNum: '9', oldHeading: '10', newHeading: '9' }],
    refs: [{ clauseId: 'b', from: '10', to: '9', fromNum: '11', refText: '10' }],
    untouched: [{ reason: 'dangling', refText: '12', num: '12' }, { reason: 'formatting', count: 2 }] };
  const btn = {}; let modal = '';
  const ctx = stage({ getContract: () => ({ id: 'MK-9' }), negoRenumberBlocked: () => '', negoRenumberPlan: () => plan,
    negoRenumberApply: () => ({ headings: [1, 2], refs: [1] }), persist: () => {}, closeModal: () => {},
    openModal: h => { modal = h; },
    document: { getElementById: id => ({ addEventListener: (e, fn) => { btn[id] = fn; } }) } });
  ctx.negoRenumberOpen('MK-9');
  assert.ok(modal, 'the preview opens');
  assert.deepEqual(english(modal), [], 'English left in the preview: ' + modal);
  btn['renum-apply']();
  const said = ctx.toasts.filter(([m, k]) => k);
  assert.equal(said.length, 1, 'the confirmation is said (a toast with a kind): ' + JSON.stringify(ctx.toasts));
  assert.deepEqual(english(said[0][0]), [], 'English left in the confirmation: ' + said[0][0]);
});
