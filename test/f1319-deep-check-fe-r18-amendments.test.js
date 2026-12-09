'use strict';
/* DEEP CHECK ROUND 18, FRESH EYES (separate reviewer, 30 Nov 2026) — Amendments and renewals. Each part was red on
   origin/main (8f5aa394c). Run: node --test --test-reporter=spec test/f1319-deep-check-fe-r18-amendments.test.js
   FE18-1  an agreement on hold for a dispute could still be amended or renewed: no Amend door said why, and the server
           filed a new child under a held agreement.
   FE18-2  the notice period beside the amended end date was the agreement's own on the Dossier's facts (ktFactReads),
           the phone's facts list, My notes' panel (whose end date was the stored one too) and the Explorer (notice tail,
           "auto-renew with short notice", the card Jambo reads).
   FE18-3  "Amended by …" left out an archived signed amendment while the end date (effectiveExpiry) counted it. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const fnOf = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' exists');
  let d = 0; const j = src.indexOf('{', src.indexOf(')', i)); for (let k = j; k < src.length; k++){ if (src[k] === '{') d++; else if (src[k] === '}'){ d--; if (!d) return src.slice(i, k + 1); } } return src.slice(i); };
const FAM = R('js/family.js');
const lineOf = (src, re) => { const m = src.match(re); assert.ok(m, 'found ' + re); return m[0]; };
const EXEC = lineOf(FAM, /const amendmentExecuted = [^\n]*/);

/* ---------- FE18-1: on hold ---------- */
test('FE18-1 (page) every Amend door says why an agreement on hold cannot be amended or renewed', () => {
  const shut = new Function('i18t', 'contractExpired', 'window', `${EXEC}\n${fnOf(FAM, 'amendmentShutWhy')}\nreturn amendmentShutWhy;`)(
    k => k, () => false, { mayActOn: () => true });
  const held = { id: 'MK-H1', status: 'Signed', hash: 'h', hold: { at: '2026-11-01T09:00:00Z', why: 'rebate dispute' } };
  assert.equal(shut(held, 'amendment'), 'fa_held_no_amend', 'an amendment of a held agreement is refused with its reason');
  assert.equal(shut(held, 'renewal'), 'fa_held_no_amend', 'and a renewal');
  assert.equal(shut({ ...held, hold: null }, 'amendment'), '', 'released: it can be amended');
  const I = R('js/i18n.js');
  assert.equal((I.match(/\n {4}fa_held_no_amend: '/g) || []).length, 2, 'the reason is in both books');
});

const { startHati, seedWorkspace, fixtureContract, plantContract, FOLDER_A } = require('./helpers');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });
test('FE18-1 (server) nothing new is filed under an agreement on hold, even by a save that skips the page', async () => {
  const held = { ...fixtureContract('MK-H1', 'Held Supply', 'Navira Supermarkets', FOLDER_A, 1000, 'Signed'), hash: 'seal-h1',
    hold: { at: '2026-11-01T09:00:00Z', by: 'Admin', why: 'rebate dispute' } };
  await plantContract(h, null, held);
  const kid = { ...fixtureContract('MK-H2', 'Amendment No. 1', 'Navira Supermarkets', FOLDER_A, 0, 'Draft'), parentId: 'MK-H1', relation: 'amendment' };
  const r = await W.admin.raw('/api/contracts/MK-H2', { method: 'PUT', body: { contract: kid, baseVersion: 0 } });
  assert.equal(r.status, 409, 'an amendment filed under a held agreement was saved (status ' + r.status + ')');
  const free = { ...held, id: 'MK-H3', hold: null };
  await plantContract(h, null, free);
  const ok = await W.admin.raw('/api/contracts/MK-H4', { method: 'PUT', body: { contract: { ...kid, id: 'MK-H4', parentId: 'MK-H3' }, baseVersion: 0 } });
  assert.equal(ok.status, 200, 'not held: the amendment is filed (' + ok.text + ')');
});

/* ---------- FE18-2: the notice as amended ---------- */
test('FE18-2 the Dossier\'s facts print the notice as amended beside the amended end date', () => {
  const CT = R('js/views/contract.js');
  const win = { renewalNoticeOf: () => 90, effectiveExpiryFrom: () => ({ date: '2029-12-31', from: { id: 'MK-A2' } }) };
  const kt = new Function('window', 'esc', 'i18tn', 'i18t', 'isMonetary', 'isUpload', 'ctTheirEmail', 'fmtMoney',
    `${fnOf(CT, 'ktFactReads')}\nreturn ktFactReads;`)(win, x => String(x), (k, n, o) => `${o.n} days`, k => k, () => true, () => false, () => '', v => String(v));
  const c = { id: 'MK-A1', status: 'Signed', value: 10, metadata: { noticePeriodDays: 30 }, expiry: '2027-06-30' };
  const F = kt(c);
  assert.equal(F.notice, '90 days', 'the amended notice (was the agreement\'s own 30)');
  assert.equal(F.noticeDays, 30, 'the edit box still writes the agreement\'s own figure');
});
test('FE18-2 the phone, My notes and the Explorer read the notice as amended (renewalNoticeOf)', () => {
  const MC = strip(R('js/mobile-contract.js'));
  const ph = MC.slice(MC.indexOf("i18t('mc_expiry')"), MC.indexOf("i18t('mc_renewal')"));
  assert.match(ph, /renewalNoticeOf\(c\)/, 'the phone\'s notice row');
  assert.doesNotMatch(ph, /value:md\.noticePeriodDays\?/, 'not the stored figure');
  const MN = strip(fnOf(R('js/views/mynotes.js'), 'mnnPanelHtml'));
  assert.match(MN, /renewalNoticeOf\(c\)/, 'My notes\' notice');
  assert.match(MN, /effectiveExpiry\(c\)/, 'My notes\' end date');
  const IG = strip(R('js/views/intelligence.js'));
  const tail = IG.slice(IG.indexOf("if(tKey!=='decision'&&tKey!=='expiry') return;"), IG.indexOf('graphDecisionOf(n.c).date'));
  assert.match(tail, /renewalNoticeOf\(n\.c\)/, 'the map\'s notice tail');
  const ar = IG.slice(IG.indexOf("k:'autorenew'"), IG.indexOf("k:'lockin'"));
  assert.match(ar, /renewalNoticeOf\(c\)/, 'auto-renew with short notice');
  const card = fnOf(IG, 'graphCopilotCard');
  assert.match(card, /noticeDays:[^\n]*renewalNoticeOf\(c\)/, 'the card Jambo reads');
});

/* ---------- FE18-3: an archived signed amendment still amends ---------- */
test('FE18-3 "Amended by" names an archived signed amendment, as the end date counts it; an archived draft is left out', () => {
  const fam = rows => new Function('window', 'getContract', 'bsFamRows', `${EXEC}\n${fnOf(FAM, 'famStateOf')}\nreturn famStateOf;`)(
    { bsFamRows: () => rows }, () => null, () => rows);
  const parent = { id: 'MK-A1', status: 'Signed', hash: 'p' };
  const signedKid = { id: 'MK-A2', parentId: 'MK-A1', status: 'Signed', hash: 'k', archived: true };
  const S = fam([{ c: parent }, { c: signedKid, label: 'Amendment No. 1' }])(parent);
  assert.equal(S.kind, 'amended', 'an archived signed amendment still amends');
  assert.equal(S.label, 'Amendment No. 1');
  const D = fam([{ c: parent }, { c: { id: 'MK-A3', parentId: 'MK-A1', status: 'Draft', archived: true }, label: 'Amendment No. 2' }])(parent);
  assert.equal(D.kind, 'none', 'an archived draft is not "being drafted"');
});
