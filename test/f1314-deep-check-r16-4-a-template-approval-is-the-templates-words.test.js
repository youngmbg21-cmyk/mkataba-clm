'use strict';
/* f1314 — DEEP CHECK ROUND 16, R16-4 (30 Nov 2026).
   THE PROMISE (js/signgate.js, "APPROVED ONCE FOR THE WHOLE TEMPLATE"; owner's pick "Yes, once per template"): a
   decider approves a departure OF OUR TEMPLATE once — every contract drawn from it, at that version, departing from
   the same position IN THE TEMPLATE'S WORDS, is settled. Anything else is a departure nobody has looked at.
   THE FAULT: the key is the template, its version, the topic and the position — never the words on the paper. A
   contract drawn from the template whose clause the other side redlined into something worse ("unlimited
   liability") is settled by the approval given for the template's own wording ("capped at twice the fees"), on the
   signing check of both hosts. Red on origin/main. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const SG = require('../js/signgate.js');

const v = { category: 'Liability', status: 'deviation', quote: 'liability is capped at twice the fees paid', position: 'Capped at fees paid', escalate: true };
const c1 = { id: 'A', template: 'LEASE', templateVersion: '3', playbook: { verdicts: [v] } };
const list = [{ key: SG.sgTplKey(c1, v), by: 'Amina Otieno', reason: 'The lease template is fine' }];

test('R16-4 (stands) the contract the approval was given on, and another with the template\'s own words, are settled', () => {
  assert.equal(SG.sgDepartures(c1, { gate: 'require', tplApprovals: list }).length, 0);
  const same = { ...v, quote: 'Liability is capped at  twice the fees paid.' };
  assert.equal(SG.sgDepartures({ id: 'B', template: 'LEASE', templateVersion: '3', playbook: { verdicts: [same] } }, { gate: 'require', tplApprovals: list }).length, 0,
    'the same words, spaced or cased differently, are the template\'s words');
});

test('R16-4 a contract from the template whose paper now says something else is NOT settled by it', () => {
  const worse = { ...v, quote: 'the Landlord accepts unlimited liability' };
  const c2 = { id: 'B', template: 'LEASE', templateVersion: '3', playbook: { verdicts: [worse] } };
  const open = SG.sgDepartures(c2, { gate: 'require', tplApprovals: list });
  assert.equal(open.length, 1, 'the redlined departure still holds signing');
  assert.equal(SG.sgTplApproval(c2, worse, list), null);
});
