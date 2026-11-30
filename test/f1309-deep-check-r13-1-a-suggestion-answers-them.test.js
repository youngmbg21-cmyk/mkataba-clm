'use strict';
/* f1309 — DEEP CHECK ROUND 13, R13-1 (30 Nov 2026).
   THE PROMISE: a contributor PROPOSES and the lead ADOPTS; only the lead answers the other side's changes
   (THE SEAT DECIDES; f1172). A contributor's suggestion stays in our draft and touches nothing else until the
   lead adopts it.
   THE FAULT: with the desk rule on, a contributor's suggestion filed on a clause that carries the other side's
   pending ask sets that ask aside in the browser (superseded, or parked under it) — and the server reads the moved
   status as the contributor answering them (theirAnswersTouched) and refuses the WHOLE save: the suggestion is
   lost on the next load. Had it saved, their ask would sit off the table under a suggestion the lead may hand
   back. Red on origin/main. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');
const { buildWorld } = require('./world');

const BODY =
  '<h2>Clause 4 · Payment Terms</h2><p>Undisputed invoices are payable within thirty (30) days.</p>'
  + '<h2>Clause 6 · Liability</h2><p>Liability is capped at the fees paid in the preceding twelve months.</p>';

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h); });
after(async () => { await h.stop(); });

function world(user, people){
  const w = buildWorld({ user });
  w.win.state = { settings: { deskRule: { on: true } }, contracts: [], activeId: 'MK-R131' };
  w.win.getUsers = () => people;
  w.win.userById = id => people.find(u => u.id === id) || null;
  w.win.saveSettings = () => {};
  w.win.persist = () => {}; w.win.saveContract = () => {};
  return w;
}
const clause = (win, c, num) => win.negoClauseList(c).find(x => String(x.num) === String(num));

async function setUp(id){
  const LEAD = { ...W.users.unrestricted, role: 'legal' }, HELPER = { ...W.users.restricted, role: 'legal' };
  const people = [LEAD, HELPER];
  const asLead = world(LEAD, people);
  const c = { id, name: 'Cane Supply Agreement', counterparty: 'Nordfrakt Logistik AB', template: 'WH',
    status: 'Under Review', folder: 'proc', fields: {}, metadata: {}, audit: [], rounds: [], versions: [],
    signatures: [], comments: [], value: 1000000, redlineText: BODY, format: 'rich' };
  /* the lead claims the desk with an ask on clause 4 and names the contributor */
  assert.ok(await asLead.win.negoEditClause(c, clause(asLead.win, c, 4).clauseId,
    '<p>Undisputed invoices are payable within forty-five (45) days.</p>', { side: 'owner', summary: 'ours' }));
  asLead.win.deskAddContributor(c, HELPER);
  /* their ask on clause 6, arriving from their link */
  const theirs = await asLead.win.negoEditClause(c, clause(asLead.win, c, 6).clauseId,
    '<p>Liability is capped at 50% of the fees paid in the preceding twelve months.</p>',
    { side: 'counterparty', author: 'Erik Lindqvist', via: 'their link', summary: 'their ask' });
  assert.ok(theirs, 'set-up: their ask is filed');
  return { c, LEAD, HELPER, people, theirs };
}

test('R13-1 (1) a contributor\'s suggestion leaves their ask on the table, and the server takes the save', async () => {
  await W.admin.json('/api/settings', { method: 'PUT', body: { deskRule: { on: true } } });
  const { c, HELPER, people, theirs } = await setUp('MK-R131');
  const put0 = await W.admin.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
  assert.equal(put0.status, 200, 'set-up: the record is stored: ' + put0.text);
  const asHelper = world(HELPER, people);
  const sg = await asHelper.win.negoEditClause(c, clause(asHelper.win, c, 6).clauseId,
    '<p>Liability is capped at 125% of the fees paid in the preceding twelve months.</p>', { side: 'owner', summary: 'a suggestion' });
  assert.ok(sg && sg.suggested, 'set-up: the contributor\'s filing is a suggestion');
  const put1 = await W.restricted.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 1 } });
  assert.equal(put1.status, 200, 'the contributor\'s suggestion saves: ' + put1.text);
  const mine = c.changes.find(x => x.id === theirs.id);
  assert.equal(mine.status, 'pending', 'their ask is still on the table for the lead to answer — not ' + mine.status);
});

test('R13-1 (2) written on their wording, the suggestion parks nothing either; the lead\'s adoption takes the table', async () => {
  const { c, LEAD, HELPER, people, theirs } = await setUp('MK-R132');
  const asHelper = world(HELPER, people);
  const cl6 = clause(asHelper.win, c, 6);
  const sg = await asHelper.win.negoEditClause(c, cl6.clauseId,
    '<p>Liability is capped at 75% of the fees paid in the preceding twelve months.</p>',
    { side: 'owner', summary: 'on top', onTop: theirs.id });
  assert.ok(sg && sg.suggested, 'set-up: a suggestion');
  assert.equal(c.changes.find(x => x.id === theirs.id).status, 'pending', 'not parked under a suggestion');
  const asLead = world(LEAD, people);
  assert.ok(asLead.win.deskAdoptSuggestion(c, sg.id), 'the lead adopts it');
  const after = c.changes.find(x => x.id === theirs.id).status;
  assert.ok(after === 'countered' || after === 'superseded', 'adopted, it answers their ask as a counter does: ' + after);
});
