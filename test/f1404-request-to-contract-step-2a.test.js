/* f1404 — REQUEST TO CONTRACT, STEP 2, PRIORITIES 1–3 (owner's brief of 2 Dec 2026; flow approved, decisions answered).
   AT THE PARENT every check below fails.
     P1 the form's and the request's answers fill a template's party blanks: "Counterparty", and the role on the other
        side of the money ("Warehouse Operator Legal Name" when we pay); our side's role takes our own name; an address,
        number or signatory is never a name; with no side on the record only "Counterparty" fills; each filled blank
        says where it came from ("from Wanjiru's request")
     P2 the rest of the sending doors wait for Jambo's read: a new round on the same link, handing the paper out to be
        signed elsewhere (server and browser)
     P3 Jambo reads a new contract by himself as it arrives, and a saved change a minute after typing stops (only what
        changed); Read again reads at once, "Read again with a plan" opens the Plan tab; the Plan tab is never first
   WHO MUST NOT: a Viewer never starts a read (readOnce and readAutoRun ask mayActOn); a signed paper is never re-read
   by itself; a quiet catch-up of a link (silent) is not a send. */
'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const T = require('../js/templateform.js');

describe('f1404 P1 party names fill a template\'s blanks', () => {
  const form = () => ({ fields: [
    { fieldKey: 'op', label: 'Warehouse Operator Legal Name' }, { fieldKey: 'dep', label: 'Depositor Legal Name' },
    { fieldKey: 'cp', label: 'Counterparty' }, { fieldKey: 'opaddr', label: 'Warehouse Operator Address' },
    { fieldKey: 'opsig', label: 'Warehouse Operator Signatory' }, { fieldKey: 'opreg', label: 'Operator Registration Number' }] });
  test('we pay: the operator is the other company, the depositor is us; addresses, numbers, signatories never', () => {
    /* RE-POINTED 3 Dec 2026 (MK-527 fix 1, ONE stored meaning): we pay them = they are our 'supplier' */
    const c = { counterparty: 'Nordic Storage AB', metadata: { category: 'supplier' }, fields: {}, templateForm: form() };
    assert.deepEqual([...T.tplFormFromRecord(c, { ours: 'Young AB', from: 'request:Wanjiru Kamau' })].sort(), ['cp', 'dep', 'op']);
    assert.equal(c.templateForm.values.op, 'Nordic Storage AB'); assert.equal(c.templateForm.values.dep, 'Young AB');
    assert.equal(c.templateForm.from.op, 'request:Wanjiru Kamau');
  });
  test('we are paid: the roles swap', () => {
    const c = { counterparty: 'Acme Foods', metadata: { category: 'customer' }, fields: {}, templateForm: form() };
    T.tplFormFromRecord(c, { ours: 'Young AB' });
    assert.equal(c.templateForm.values.op, 'Young AB'); assert.equal(c.templateForm.values.dep, 'Acme Foods');
  });
  test('no side on the record: only "Counterparty" fills — never guessed', () => {
    const c = { counterparty: 'Nordic Storage AB', metadata: {}, fields: {}, templateForm: form() };
    assert.deepEqual([...T.tplFormFromRecord(c, { ours: 'Young AB' })], ['cp']);
  });
  test('a name typed on the form is never written back as the record\'s party', () => {
    const c = { counterparty: '', metadata: { category: 'customer' }, fields: {}, templateForm: Object.assign(form(), { values: { op: 'X AB' } }) };
    T.tplRecordFromForm(c); assert.equal(c.counterparty, '');
  });
  test('the create passes our name and the asker; the bar and the box say where it came from', () => {
    assert.match(R('server/server.js'), /tplFormFromRecord\(c, \{ ours: clean\(b\.party\) \|\| clean\(orgV\.company_name\), ourAddress: clean\(orgV\.address\), ourReg: clean\(orgV\.registration_number\), from: fromWho \? 'request:' \+ fromWho : 'form', category: t\.category \}\)/);
    assert.match(R('js/views/templatelib.js'), /fromRequestBy: \(typeof window\.intakeHeldBy === 'function' && window\.intakeHeldBy\(\)\) \|\| '',/);
    const PD = R('js/paperdesk.js');
    /* the write sits beside the form (tplFormSyncRecord), the desk passes our name, address, number and the kind (fresh-eyes check, 3 Dec 2026, f563) */
    assert.match(R('js/templateform.js'), /const a = tplFormFromRecord\(c, \{ ours: String\(o\.ours \|\| ''\)\.trim\(\), ourAddress: [^}]*from: 'form', category: String\(o\.category \|\| ''\) \}\)/);
    assert.match(PD, /return window\.tplFormSyncRecord\(c, \{ ours, ourAddress: [^}]*category \}\);/);
    assert.match(PD, /\+ \(from \? ' · ' \+ from : ''\)/);
    assert.match(PD, /\$\{pd2FilledFrom\(c, k\) \? ` title="/);
  });
});

describe('f1404 P2 the rest of the sending doors', () => {
  const S = R('server/server.js');
  test('the server asks on a told round and on handing out to sign', () => {
    assert.match(S, /if \(!\(req\.body \|\| \{\}\)\.silent && s\.contract_id\) \{ const g = srvReadGate\(s\.contract_id\); if \(g\) return res\.status\(409\)\.json\(g\); \}/);
    assert.match(S, /if \(act === 'hand' \|\| act === 'send'\) \{ const g = srvReadGate\(req\.params\.id\); if \(g\) return res\.status\(409\)\.json\(g\); \}/);
  });
  test('the browser asks before a round and before the hand-out window', () => {
    assert.match(R('js/core.js'), /if\(!opts\.silent && typeof readGateOn==='function' && readGateOn\(c\) && !\(await readGateAsk\(c\)\)\)\{/);
    assert.match(R('js/views/handover.js'), /if \(typeof readGateOn === 'function' && readGateOn\(c\) && !\(await readGateAsk\(c\)\)\) return;/);
  });
});

describe('f1404 P3 Jambo reads by himself', () => {
  test('a new contract is read as it arrives; a lane\'s draft and an unticked upload are not', () => {
    const TR = R('js/triage.js');
    assert.match(TR, /const READ_ON_ARRIVAL = true;/);
    assert.match(TR, /if \(READ_ON_ARRIVAL && !o\.elsewhere\)\{[\s\S]{0,900}window\.readOnce\(live, \{ auto: !asked \}\)/);
    /* a private stream's contract is never read unasked (fresh-eyes check, 3 Dec 2026), here and inside readOnce */
    assert.match(TR, /if \(!asked && typeof jamboOnPress === 'function' && jamboOnPress\(c\)\) return false;/);
    assert.match(R('js/views/breakdown.js'), /if \(o && o\.auto && typeof window\.jamboOnPress === 'function' && window\.jamboOnPress\(c\)\) return null;/);
    assert.ok(TR.indexOf('if (o.read === false) return false;') < TR.indexOf('if (READ_ON_ARRIVAL && !o.elsewhere)'));
  });
  test('a save starts one quiet timer; it reads only what changed, never for a Viewer, a signed paper or a read under way', () => {
    assert.match(R('js/core.js'), /if\(typeof window\.readAutoSoon==='function'\) window\.readAutoSoon\(c\.id\);/);
    const RG = R('js/readgate.js');
    assert.match(RG, /const READ_AUTO_IDLE_MS = 60 \* 1000;/);
    const run = RG.slice(RG.indexOf('async function readAutoRun('), RG.indexOf('const READ_GATE_API'));
    for (const re of [/mayActOn\(c\)\) return false;/, /jamboOnPress\(c\)\) return false;/, /pd2Sealed\(c\)\) return false;/, /readOnceBusy\(c\)\) return false;/, /st\.state !== 'stale'\) return false;/, /delta: true/])
      assert.match(run, re);
  });
  test('Read again reads; with a plan opens the Plan tab; the Plan tab is never first', () => {
    const PD = R('js/paperdesk.js');
    assert.match(PD, /window\.readOnce\(cc, \{ again: true \}\); \}\);/);
    assert.match(PD, /data-pd2-read-plan="\$\{_pdE\(c\.id\)\}"/);
    assert.match(PD, /function pd2PlanFirst\(c\)\{ if \(window\.READ_ON_ARRIVAL\) return false;/);
    const I = require('../js/i18n.js');
    const books = I.I18N || I.I18N_BOOKS || null;
    if (books) for (const l of Object.keys(books)) assert.ok(books[l].dos_read_again_plan, l);
    else assert.equal((R('js/i18n.js').match(/dos_read_again_plan:/g) || []).length, 2);
  });
});
