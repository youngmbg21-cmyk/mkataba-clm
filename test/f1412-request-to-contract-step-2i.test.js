/* f1412 — REQUEST TO CONTRACT, ROUND I: THE LAST THREE PIECES OF THE APPROVED FLOW (owner, 2 Dec 2026: "Yes"). AT THE
   PARENT every check below fails.
     1 every new draft of ours opens straight in Fill in while something is still to fill (the flow as approved, for a
       template's draft and one built from nothing alike; REVERSES 20 Oct's "a contract just made lands on its Dossier")
     2 "Send to <name> to check" is on the contract page too (its More menu), the request's own door
     3 the list before you send carries its fixes: Fill in · Fill in the details · Fill from <name>'s request ·
       Send to <name> to check
   WHO MUST NOT: a Viewer gets no Fill in landing and no fix buttons; the other side's paper never lands in Fill in (Fill
   in is held there); Fill from request never overwrites a value the contract already has. */
'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const CT = R('js/views/contract.js'), CORE = R('js/core.js');

describe('f1412 1 a new draft opens in Fill in', () => {
  const a = CT.indexOf('function roomArrivesInFill('), b = CT.indexOf('function roomHomeLand(');
  const run = (c, o) => { const W = Object.assign({ window: null }, o); W.window = W; vm.createContext(W); vm.runInContext(CT.slice(a, b) + '\nthis.f = roomArrivesInFill;', W); return W.f(c); };
  test('owed and fillable: yes, whoever drafted it', () => {
    assert.equal(run({ id: 'MK-1' }, { canEdit: () => true, detailsOf: () => ({ left: 2 }), pd2FillHeldWhy: () => '' }), true);
  });
  test('who must not: a Viewer, their paper, nothing owed', () => {
    assert.equal(run({ id: 'MK-1' }, { canEdit: () => false, detailsOf: () => ({ left: 2 }), pd2FillHeldWhy: () => '' }), false);
    assert.equal(run({ id: 'MK-1' }, { canEdit: () => true, detailsOf: () => ({ left: 2 }), pd2FillHeldWhy: () => 'theirs' }), false);
    assert.equal(run({ id: 'MK-1' }, { canEdit: () => true, detailsOf: () => ({ left: 0 }), pd2FillHeldWhy: () => '' }), false);
  });
  test('the arrival lands there through the one Fill in door', () => {
    assert.match(CT, /if\(opts&&opts\.arrived&&roomArrivesInFill\(c\)\)\{ const ok=!!pdOpenOnHome\(c\.id,'plain'\);\n\s*if\(ok&&typeof window\.pdFillGo==='function'\) setTimeout\(\(\)=>\{ try\{ window\.pdFillGo\(c\.id\); \}catch\(_\)\{ \} \},0\);/);
  });
});

describe('f1412 2 Send to the person who asked, from the contract', () => {
  test('in the More menu only for a request that may be sent; the request\'s own door', () => {
    assert.match(CT, /if\(!r\|\|typeof window\.intakeCheckMaySend!=='function'\|\|!window\.intakeCheckMaySend\(r,may\)\) return '';/);
    assert.match(CT, /window\.intakeCheckSend\(b\.getAttribute\('data-ws-send-requester'\)\)/);
  });
});

describe('f1412 3 the fixes on the list before you send', () => {
  const W = { window: null, i18t: (k, o) => k + (o ? JSON.stringify(o) : ''), canEdit: () => true, persist: () => {} };
  W.window = W; vm.createContext(W);
  const a = CORE.indexOf('const RD_FILL_KEYS='), b = CORE.indexOf("if(typeof document!=='undefined' && !document._rdFixWired)");
  vm.runInContext(CORE.slice(a, b) + '\nthis.F = { rdFixHtml, rdFromRequestOf, rdFillFromRequest };', W);
  test('a blank gets Fill in; a missing detail gets Fill in the details', () => {
    assert.match(W.F.rdFixHtml({ key: 'blanks' }, { id: 'MK-1' }), /data-rd-fix="fill"/);
    assert.match(W.F.rdFixHtml({ key: 'counterparty' }, { id: 'MK-1' }), /data-rd-fix="details"/);
    assert.equal(W.F.rdFixHtml({ key: 'clash' }, { id: 'MK-1' }), '');
  });
  test('from the request: only what is still empty, never over a value it has', () => {
    W.intakeOfContract = () => ({ id: 'REQ-1', by: { name: 'Wanjiru Kamau' } });
    W.ikFirst = n => String(n).split(' ')[0];
    W.intakePrefillOf = () => ({ payDays: '45', termYears: '2' });
    const c = { id: 'MK-1', fields: { termYears: '3' } };
    assert.deepEqual([...W.F.rdFromRequestOf(c).map(x => x[0])], ['payDays']);
    assert.match(W.F.rdFixHtml({ key: 'blanks' }, c), /data-rd-fix="fromreq"/);
    assert.equal(W.F.rdFillFromRequest(c), 1);
    assert.equal(c.fields.payDays, '45'); assert.equal(c.fields.termYears, '3');
  });
  test('who must not: a Viewer gets no fix', () => {
    W.canEdit = () => false;
    assert.equal(W.F.rdFixHtml({ key: 'blanks' }, { id: 'MK-1' }), '');
    W.canEdit = () => true;
  });
  test('every drawing of the list carries them', () => {
    assert.equal((CORE.match(/\$\{rdFixHtml\(x,c\)\}/g) || []).length, 3);
  });
});
