'use strict';
/* f1307 — DEEP CHECK ROUND 12, R12-3 (30 Nov 2026).
   THE PROMISE: a refusal says why — the real reason, from the guard that turned the filing away
   ("negoLastRefusal carries the real reason from whichever guard turned it away; the general sentence stays for
   the case it was written for"). The record never states the wrong reason: "a permanent record of the wrong reason
   is worse than a vague one" (applyNegoProposals' own words).
   THE FAULT: negoLastRefusal is written by each refusal and NEVER cleared — not by a filing that succeeds, not
   before the next attempt. So after any refusal in a sitting (a signed contract's freeze, an accept refused on
   another contract), wording from their link that cannot be placed on a DIFFERENT, unsigned contract is written
   into that contract's permanent trail — and toasted — with the stale reason: "could not be filed — <a refusal
   about another contract> —". Red on origin/main ce1edc279. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { supplyContract } = require('./world.js');
const { buildPortal } = require('./portalworld');

const RICH = '<h2>1. Payment</h2><p>Payment shall be made within thirty (30) days of invoice.</p>';

test('R12-3 a refusal on one contract is not written as the reason on another', async () => {
  const { win } = buildPortal();
  win.persist = () => {}; win.saveContract = () => {};
  assert.equal(typeof win.applyNegoProposals, 'function', 'set-up: the inbound filer is loaded');
  /* contract A: one party has signed, so the funnel refuses and remembers why */
  const a = supplyContract({ id: 'MK-A', redlineText: RICH, format: 'rich' });
  a.signatures = [{ party: 'counterparty', name: 'Grace Njeri', at: new Date().toISOString() }];
  win.negoInit(a);
  const refused = await win.negoFileChange(a, { clauseId: win.negoClauseList(a)[0].clauseId, changeType: 'modify',
    oldText: 'x', newText: 'y' }, { side: 'owner', author: 'Amina', quiet: true });
  assert.equal(refused, null, 'set-up: the signed contract refuses');
  assert.ok(win.negoLastRefusal, 'set-up: and the reason is remembered');
  const stale = String(win.negoLastRefusal);
  /* contract B: unsigned; their link sends wording for a clause B does not have */
  const b = supplyContract({ id: 'MK-B', redlineText: RICH, format: 'rich' });
  win.negoInit(b);
  b.audit = [];
  await win.applyNegoProposals(b, { negoProposed: [{ clauseId: 'cl_nowhere', changeType: 'modify',
    oldText: 'Words this contract never had.', newText: 'Other words.' }] }, 'Grace Njeri');
  const line = (b.audit || []).map(x => x.detail || x.text || JSON.stringify(x)).join('\n');
  assert.match(line, /not filed/, 'set-up: B records that their wording was not filed: ' + line);
  assert.ok(!line.includes(stale), 'B\'s permanent trail gives A\'s refusal as the reason: ' + line);
});
