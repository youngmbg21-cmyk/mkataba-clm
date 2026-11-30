'use strict';
/* f1309 — DEEP CHECK ROUND 13, R13-2 (30 Nov 2026).
   THE PROMISE: a refusal says why, ONCE, where the reader looks; `quiet` means quiet (the funnel's own rule since
   R12: the caller says it once for the batch, reading negoLastRefusal).
   THE FAULT: with the desk rule on, the funnel's desk guard ignores `quiet` and remembers no reason — and the
   playbook's batch door (Prepare redlines) drops the `quiet` it is handed before it reaches the funnel. So a press
   of Prepare redlines on a negotiation the reader does not sit on raises one red box per proposal, and the caller
   that asks "why not?" is handed nothing. Red on origin/main. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildWorld } = require('./world');

const BODY =
  '<h2>Clause 4 · Payment Terms</h2><p>Undisputed invoices are payable within thirty (30) days.</p>'
  + '<h2>Clause 6 · Liability</h2><p>Liability is capped at the fees paid in the preceding twelve months.</p>';
const ME  = { id: 'u_wanjiru', name: 'Wanjiru Kamau', role: 'legal', email: 'wanjiru@wanjiru.co.ke' };
const DAN = { id: 'u_dan', name: 'Daniel Kiptoo', role: 'legal', email: 'daniel@wanjiru.co.ke' };
const EVERYONE = [ME, DAN];

function world(user){
  const w = buildWorld({ user, negotiationView: true });
  w.win.state = { settings: { deskRule: { on: true } }, contracts: [], activeId: 'MK-R132' };
  w.win.getUsers = () => EVERYONE;
  w.win.userById = id => EVERYONE.find(u => u.id === id) || null;
  w.win.saveSettings = () => {};
  w.win.persist = () => {}; w.win.saveContract = () => {};
  return w;
}
const clause = (win, c, num) => win.negoClauseList(c).find(x => String(x.num) === String(num));

async function claimed(){
  const asMe = world(ME);
  const c = { id: 'MK-R132', name: 'Cane Supply Agreement', counterparty: 'Nordfrakt Logistik AB', template: 'WH',
    status: 'Under Review', folder: 'dist', fields: {}, metadata: {}, audit: [], rounds: [], versions: [],
    signatures: [], comments: [], value: 1000000, redlineText: BODY, format: 'rich' };
  assert.ok(await asMe.win.negoEditClause(c, clause(asMe.win, c, 4).clauseId,
    '<p>Undisputed invoices are payable within forty-five (45) days.</p>', { side: 'owner', summary: 'ours' }));
  return c;
}

test('R13-2 (1) a quiet filing the desk refuses draws no box and leaves the reason for its caller', async () => {
  const c = await claimed();
  const asDan = world(DAN);
  assert.equal(asDan.win.deskRole(c, DAN), 'reader', 'set-up: Dan does not sit on this desk');
  const ch = await asDan.win.negoEditClause(c, clause(asDan.win, c, 6).clauseId,
    '<p>Liability is capped at 150% of the fees paid.</p>', { side: 'owner', quiet: true });
  assert.equal(ch, null, 'set-up: refused');
  assert.equal(asDan.log.toasts.filter(t => t.kind === 'err').length, 0, 'quiet means quiet: ' + JSON.stringify(asDan.log.toasts));
  assert.match(String(asDan.win.negoLastRefusal || ''), /Wanjiru Kamau/, 'the reason is kept for the caller, naming the lead');
});

test('R13-2 (2) the playbook\'s batch door passes `quiet` on: three refused proposals, no box each', async () => {
  const c = await claimed();
  const asDan = world(DAN);
  assert.equal(typeof asDan.win.rlFilePlaybookProposal, 'function', 'set-up: the batch door is loaded');
  for (const num of [4, 6, 6]){
    const cl = clause(asDan.win, c, num);
    const item = { v: { category: 'Liability', position: 'cap' }, clauseId: cl.clauseId, clauseLabel: 'Clause ' + num,
      landing: 'edit', oldText: cl.text, oldHtml: cl.bodyHtml, fit: { kind: 'draft', text: 'Capped at 150% of the fees.', html: '<p>Capped at 150% of the fees.</p>' } };
    const bag = { quiet: true };
    assert.equal(await asDan.win.rlFilePlaybookProposal(c, item, 'Capped at 150% of the fees.', bag), null, 'set-up: refused');
  }
  const red = asDan.log.toasts.filter(t => t.kind === 'err');
  assert.equal(red.length, 0, 'one press, no red box per proposal: ' + JSON.stringify(red));
});
