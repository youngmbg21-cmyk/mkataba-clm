'use strict';
/* f1314 — DEEP CHECK ROUND 16, R16-3 (30 Nov 2026).
   THE PROMISE (THE DOSSIER, "TEMPLATE APPROVED ONCE": a departure approved for the whole template is settled on every
   contract drawn from it, on both hosts' reading — sgDepartures, the signing card's own row "approved for the
   template"; THE ONE DESK: a count on a door matches the list behind it, and a press that settles something takes
   it off the list).
   THE FAULT: the Playbook page's reading (ldStandards — its "to decide" count, and Approvals' first pile, apnDepRows,
   built on it) counts a departure as open while it is merely un-accepted and un-refused; a departure settled by
   "Approve for the whole template" stays in the pile as "Waits for you" and in the count, although the signing check
   and the card read it as settled. The press looks as if it did nothing. Red on origin/main. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadViews } = require('./dom');

function world(tplApprovals){
  const SG = require('../js/signgate.js');
  const v = { category: 'Liability', status: 'deviation', quote: 'liability capped at twice the fees', position: 'Capped at fees paid', escalate: true };
  const c = { id: 'MK-R163', name: 'From the lease', template: 'LEASE', templateVersion: '3', status: 'Under Review', playbook: { verdicts: [v] } };
  const lib = [{ id: 'cl-liab', name: 'Liability', category: 'Liability', preferred: 'Capped at fees paid' }];
  const pb = { _default: { label: 'All contracts', positions: [{ category: 'Liability', clause: 'cl-liab', firm: 'must', pos: 'required', escalate: true }] } };
  const S = loadViews(['js/stdladder.js', 'js/signgate.js', 'js/views/ladder.js'], {
    clauseLibrary: () => lib, playbook: () => pb, getUsers: () => [],
    currentUser: () => ({ id: 'u_admin', name: 'Amina Otieno', role: 'admin' }),
    mayDecideStandards: () => true,
    state: { contracts: [c], settings: {}, view: 'approvals', tplApprovals: tplApprovals ? tplApprovals(SG, c, v) : [] },
  });
  return { S, c, v, SG };
}

test('R16-3 without a template approval the departure waits on a decider (the reading this test stands on)', () => {
  const { S } = world();
  const row = S.ldStandards().find(r => r.id === 'cl-liab');
  assert.equal(row.open.length, 1);
  assert.equal(row.decide, 1);
});

test('R16-3 a departure approved for the whole template leaves the pile and the count, as the signing check reads it', () => {
  const { S, c, SG } = world((SG, c, v) => [{ key: SG.sgTplKey(c, v), by: 'Amina Otieno', reason: 'The lease is fine' }]);
  assert.equal(SG.sgDepartures(c, { gate: 'require', tplApprovals: S.state.tplApprovals }).length, 0, 'the signing check reads it settled');
  const row = S.ldStandards().find(r => r.id === 'cl-liab');
  assert.equal(row.open.length, 0, 'not open on the Playbook page');
  assert.equal(row.decide, 0, 'not counted as waiting for a decision');
  assert.equal(row.allowed, 1, 'counted with the allowed ones');
});
