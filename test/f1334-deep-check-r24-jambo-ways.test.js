'use strict';
/* f1334 — DEEP CHECK ROUND 24 — Jambo's ways around HaTi (found 30 Nov 2026; each check red on origin/main bfb0c60c0).
   Run: node --test --test-reporter=spec test/f1334-deep-check-r24-jambo-ways.test.js

   R24-1 What Jambo could not place (GET /api/jambo/unplaced, an admin's list) showed an admin the words and the
         reference a colleague typed on a PRIVATE stream's contract that admin is not named on (the R2-5 fault in a third
         admin log). Fix: the same wall as the outbox and Jambo's question log (outsideMarksFor / namesOutside).
   R24-2 A Discover read's record could be written by another person: a batch posted with someone else's read id
         (ids are listed to everyone by GET /api/columns/reads) was merged into THEIR record, and anyone could mark
         another's read stopped. Throwing that read away then deleted the other person's answers. Fix: a read's record
         is its starter's — another person's batch gets a record of its own; Stop is the starter's or an admin's.
   R24-3 "What's changed today / yesterday / this week / since Monday" and the date box's last day were the UTC day,
         not the reader's: after midnight in Nairobi "today" read from yesterday. Fix: the local day (todayISO's rule).
   R24-4 Prepare my call drew "Share with a colleague" live for a Viewer; pressed, it only said a Viewer reads. Fix: grey
         with the reason (a dead button never wears a live one's clothes). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { startHati, seedWorkspace, fixtureContract, FOLDER_A, FOLDER_B } = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const CA = strip(R('js/copilotacts.js')), I = R('js/i18n.js');

test('R24-1 an admin the private stream does not name never reads what was typed on its contract', async () => {
  const h = await startHati();
  try {
    const W = await seedWorkspace(h, { approvalRules: [] });
    const uid = String(W.users.unrestricted.id);
    const p = await W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body: { on: true, ids: [uid] } });
    assert.equal(p.status, 200, p.text);
    assert.equal((await W.admin.raw('/api/contracts/MK-B2')).status, 404, 'control: the admin cannot open it');
    const k = await W.unrestricted.raw('/api/jambo/unplaced', { method: 'POST', body: { text: 'who guarantees the coast listing', page: 'dashboard', ref: 'MK-B2', next: 'register' } });
    assert.equal(k.status, 200, k.text);
    const k2 = await W.unrestricted.raw('/api/jambo/unplaced', { method: 'POST', body: { text: 'where are my lessons', page: 'dashboard', ref: '', next: 'register' } });
    assert.equal(k2.status, 200, k2.text);
    const r = await W.admin.json('/api/jambo/unplaced');
    /* RE-POINTED (10 Dec 2026, owner: "hide them"): a row typed with no contract open may name any party, so an admin
       with a wall no longer reads it — it is counted as withheld (was: "an ordinary row is still listed") */
    assert.ok(!r.rows.some(x => /where are my lessons/.test(x.text)) && r.withheld >= 1, 'a row typed with no contract open is withheld from an admin with a wall, and counted');
    assert.ok(!r.rows.some(x => x.ref === 'MK-B2' || /coast listing/.test(x.text)), 'the admin reads what was typed on a private contract');
    assert.equal(r.total, r.rows.length + (r.more || 0) + (r.hidden || 0) + (r.withheld || 0), 'what is held back is counted, never silently cut');
    assert.ok(r.hidden >= 1, 'the hidden row is counted');
  } finally { await h.stop(); }
});

test('R24-2 a read\'s record is its starter\'s: another person neither writes into it nor stops it', async () => {
  const h = await startHati();
  try {
    const ids = n => Array.from({ length: n }, (_, i) => 'CY-' + String(i + 1).padStart(2, '0'));
    const cs = ids(6).map(id => fixtureContract(id, 'Supply Agreement', 'Kalimo Sugar', FOLDER_A, 1000000, 'Signed',
      'SUPPLY AGREEMENT\n\n12. Data\nThe Supplier acts as data processor under a data processing agreement.'));
    const W = await seedWorkspace(h, { contracts: cs, approvalRules: [] });
    const Q = 'Does the supplier act as a data processor?', RUN = 'cr_aaaaaaaaaaaaaaaa';
    const a = await W.admin.json('/api/ai/column', { method: 'POST', body: { question: Q, name: 'Processor', ids: ids(3), run: { id: RUN } } });
    const askId = a.ask.id;
    const listed = (await W.restricted.json('/api/columns/reads')).reads.find(x => x.id === RUN);
    assert.ok(listed, 'control: the read id is listed to a colleague');
    /* a colleague's batch carrying the admin's read id */
    const b = await W.restricted.json('/api/ai/column', { method: 'POST', body: { question: Q, name: 'Processor', ids: ids(6).slice(3), run: { id: RUN } } });
    assert.notEqual(b.run && b.run.id, RUN, 'the colleague\'s batch is written into the admin\'s read');
    const mine = (await W.admin.json('/api/columns/reads')).reads.find(x => x.id === RUN);
    assert.deepEqual(Array.from(mine.ids).sort(), ids(3), 'the admin\'s read now lists contracts they never read');
    /* stopping another person's read */
    const s = await W.restricted.raw('/api/columns/reads/' + RUN + '/stop', { method: 'POST', body: {} });
    assert.equal(s.status, 403, 'a colleague marks the admin\'s read stopped');
    assert.equal((await W.admin.json('/api/columns/reads')).reads.find(x => x.id === RUN).stopped, false);
    /* the admin throws their read away: the colleague's answers stay */
    await W.admin.json('/api/columns/reads/' + RUN, { method: 'DELETE' });
    const left = await W.admin.json('/api/columns/answers', { method: 'POST', body: { askId, ids: ids(6) } });
    assert.deepEqual(Object.keys(left.answers || {}).sort(), ids(6).slice(3), 'throwing one read away deleted a colleague\'s answers');
  } finally { await h.stop(); }
});

/* the "/changed" reader in a vm, its clock fixed and the zone the reader's own (process.env.TZ) */
function loadChg(fixedMs){
  const en = {};
  for (const m of I.matchAll(/^ {4}(ca_(?:chg|cmd)_[a-z_0-9]+): (['"])((?:(?!\2)[^\\]|\\.)*)\2,$/gm)) if (!(m[1] in en)) en[m[1]] = m[3].replace(/\\'/g, "'");
  const RealDate = Date;
  class FD extends RealDate { constructor(...a){ super(...(a.length ? a : [fixedMs])); } static now(){ return fixedMs; } }
  const ctx = { window: {}, langLocale: () => 'en-GB', Date: FD,
    _caT: (k, v) => String(en[k] || k).replace(/\{(\w+)\}/g, (_, n) => (v && v[n] != null) ? v[n] : ''), _caE: s => String(s) };
  vm.createContext(ctx);
  const at = n => { const i = CA.indexOf(n); assert.ok(i >= 0, n); return i; };
  const grab = n => CA.slice(at(n), CA.indexOf('\n}\n', at(n)) + 3);
  const line = n => CA.slice(at(n), CA.indexOf('\n', at(n)) + 1);
  const helper = CA.includes('function caCmdLocalDay') ? grab('function caCmdLocalDay') : '';
  vm.runInContext(['const CA_CHANGED_DAYS', 'const CA_CHANGED_READ'].map(line).join('') + helper + '\n'
    + ['function caCmdChgStart', 'function caCmdChgDay', 'function caCmdChgPeriodOf', 'function caCmdChgChipsHtml', 'function caCmdChgRead', 'function caCmdChgCount', 'function caCmdTrailSince'].map(grab).join('\n')
    + '\nObject.assign(this, { caCmdChgPeriodOf, caCmdChgChipsHtml });', ctx);
  return ctx;
}
test('R24-3 "what\'s changed today" is the reader\'s own day, wherever they sit', () => {
  const was = process.env.TZ;
  try {
    process.env.TZ = 'Africa/Nairobi';
    /* 30 Nov 2026 22:30 UTC = Tuesday 1 Dec 2026, 01:30 in Nairobi */
    const P = loadChg(Date.UTC(2026, 10, 30, 22, 30)).caCmdChgPeriodOf;
    assert.equal(P("what's changed today"), '2026-12-01', 'today in Nairobi is 1 Dec');
    assert.equal(P("what's changed since yesterday"), '2026-11-30');
    assert.equal(P("what's changed this week"), '2026-11-30', 'the week began on Monday 30 Nov');
    assert.equal(P("what's changed since monday"), '2026-11-30');
    process.env.TZ = 'America/New_York';
    /* 1 Dec 2026 02:00 UTC = Monday 30 Nov 2026, 21:00 in New York */
    const Q = loadChg(Date.UTC(2026, 11, 1, 2, 0));
    assert.equal(Q.caCmdChgPeriodOf("what's changed today"), '2026-11-30', 'today in New York is still 30 Nov');
    const chips = Q.caCmdChgChipsHtml({ period: 7, picking: true, mark: null, feed: [] });
    assert.match(chips, /max="2026-11-30"/, 'the date box\'s last day is the reader\'s today');
  } finally { if (was == null) delete process.env.TZ; else process.env.TZ = was; }
});

test('R24-4 Prepare my call never draws Share with a colleague live for a Viewer', () => {
  const en = {};
  for (const m of I.matchAll(/^ {4}((?:ca_(?:cmd|prep)_[a-z_0-9]+)|viewer_reads_only): (['"])((?:(?!\2)[^\\]|\\.)*)\2,$/gm)) if (!(m[1] in en)) en[m[1]] = m[3].replace(/\\'/g, "'");
  const mk = may => {
    const ctx = { window: { mayActOn: () => may, redlinePlan: () => [], mineList: () => [] }, todayISO: () => '2026-11-28', contractRef: c => c.contractNo || c.id, langLocale: () => 'en-GB',
      _caT: (k, v) => String(en[k] || k).replace(/\{(\w+)\}/g, (_, n) => (v && v[n] != null) ? v[n] : ''), _caE: s => String(s) };
    ctx.mayActOn = ctx.window.mayActOn;
    vm.createContext(ctx);
    const at = n => { const i = CA.indexOf(n); assert.ok(i >= 0, n); return i; };
    const grab = n => CA.slice(at(n), CA.indexOf('\n}\n', at(n)) + 3);
    const line = n => CA.slice(at(n), CA.indexOf('\n', at(n)) + 1);
    vm.runInContext(['const CA_PREP_BADGE', 'const CA_PREP_ORDER', 'const CA_PREP_GLUE', 'function caRef'].map(line).join('')
      + ['function caCmdPrepAsk', 'function caCmdPrepOurs', 'function caCmdPrepRead', 'function caCmdPrepCall', 'function caCmdPrepWhen', 'function caCmdPrepHtml'].map(grab).join('\n')
      + '\nObject.assign(this, { caCmdPrepRead, caCmdPrepHtml });', ctx);
    return ctx;
  };
  const C = { id: 'MK-9', name: 'Supply', counterparty: 'Juno LLC', changes: [] };
  const share = html => (/<button[^>]*data-ca-cmd-go="prep-share"[^>]*>/.exec(html) || [''])[0];
  const ed = mk(true), vw = mk(false);
  const E = share(ed.caCmdPrepHtml(C, ed.caCmdPrepRead(C), 'ai')), V = share(vw.caCmdPrepHtml(C, vw.caCmdPrepRead(C), 'ai'));
  assert.ok(E && !/disabled/.test(E), 'control: an editor\'s button is live');
  assert.match(V, /disabled/, 'a Viewer is offered a live Share with a colleague');
  assert.match(V, /title="You can read this\. A Viewer cannot change it/, 'grey, with the reason');
});
