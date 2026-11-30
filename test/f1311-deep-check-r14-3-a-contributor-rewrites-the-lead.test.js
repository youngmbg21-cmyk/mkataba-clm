'use strict';
/* f1311 — DEEP CHECK ROUND 14, R14-3 (30 Nov 2026).
   THE PROMISE: THE SEAT DECIDES — a contributor PROPOSES and the lead ADOPTS: a contributor's redline is a
   suggestion that stays in our draft, touches nothing else, and travels only once the lead adopts it (f1172, R13-1).
   THE FAULT: with the desk rule on, a contributor who edits a clause that carries the LEAD's own unsent draft of
   this round rewrites the lead's draft in place (the funnel's same-side revision fold): no suggestion stamp, only a
   "revised by" line — and the lead's next send carries the contributor's words to the other side as the lead's own,
   never adopted. The server takes that save too. Red on origin/main. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');
const { buildWorld } = require('./world');

const BODY =
  '<h2>Clause 4 · Payment Terms</h2><p>Undisputed invoices are payable within thirty (30) days.</p>'
  + '<h2>Clause 6 · Liability</h2><p>Liability is capped at the fees paid in the preceding twelve months.</p>';

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h);
  await W.admin.json('/api/settings', { method: 'PUT', body: { deskRule: { on: true } } }); });
after(async () => { await h.stop(); });

function world(user, people){
  const w = buildWorld({ user, negotiationView: true });
  w.win.state = { settings: { deskRule: { on: true } }, contracts: [], activeId: null };
  w.win.getUsers = () => people;
  w.win.userById = id => people.find(u => u.id === id) || null;
  w.win.saveSettings = () => {};
  w.win.persist = () => {}; w.win.saveContract = () => {};
  return w;
}
const clause = (win, c, num) => win.negoClauseList(c).find(x => String(x.num) === String(num));
const LEAD_WORDS = 'Undisputed invoices are payable within forty-five (45) days.';

async function setUp(id){
  const LEAD = { ...W.users.unrestricted, role: 'legal' }, HELPER = { ...W.users.restricted, role: 'legal' };
  const people = [LEAD, HELPER];
  const asLead = world(LEAD, people);
  const c = { id, name: 'Cane Supply Agreement', counterparty: 'Nordfrakt Logistik AB', template: 'WH',
    status: 'Under Review', folder: 'proc', fields: {}, metadata: {}, audit: [], rounds: [], versions: [],
    signatures: [], comments: [], value: 1000000, redlineText: BODY, format: 'rich' };
  const ours = await asLead.win.negoEditClause(c, clause(asLead.win, c, 4).clauseId, '<p>' + LEAD_WORDS + '</p>',
    { side: 'owner', summary: 'ours' });
  assert.ok(ours, 'set-up: the lead\'s unsent draft on clause 4');
  asLead.win.deskAddContributor(c, HELPER);
  const put0 = await W.admin.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
  assert.equal(put0.status, 200, 'set-up: stored: ' + put0.text);
  return { c, LEAD, HELPER, people, ours, asLead };
}

test('R14-3 (1) the contributor\'s wording on the lead\'s clause is their suggestion; the lead\'s draft stands as written', async () => {
  const { c, HELPER, people, ours } = await setUp('MK-R143A');
  const asHelper = world(HELPER, people);
  assert.equal(asHelper.win.deskRole(c, HELPER), 'contributor', 'set-up: a contributor');
  const ch = await asHelper.win.negoEditClause(c, clause(asHelper.win, c, 4).clauseId,
    '<p>Undisputed invoices are payable within sixty (60) days.</p>', { side: 'owner', summary: 'theirs to suggest' });
  assert.ok(ch, 'filed');
  const lead = c.changes.find(x => x.id === ours.id);
  assert.equal(lead.newText, LEAD_WORDS, 'the lead\'s draft is untouched: ' + lead.newText);
  assert.ok(!lead.revisedBy, 'and not "revised by" a contributor');
  assert.notEqual(ch.id, ours.id, 'the contributor\'s wording is a change of its own');
  assert.ok(ch.suggested, 'stamped as their suggestion');
  assert.ok(asHelper.win.deskSuggestedIds(c).has(ch.id), 'held back from every send until the lead adopts it');
  const put1 = await W.restricted.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 1 } });
  assert.equal(put1.status, 200, 'and the server takes the suggestion: ' + put1.text);
});

test('R14-3 (2) the server refuses a contributor\'s save that rewrites the lead\'s draft in place', async () => {
  const { c, ours } = await setUp('MK-R143B');
  const rewritten = { ...c, changes: c.changes.map(x => x.id !== ours.id ? x : ({ ...x, hash: 'h-rewritten',
    newText: 'Undisputed invoices are payable within ninety (90) days.', revisedBy: W.users.restricted.name,
    revisions: [{ hash: x.hash, newText: x.newText }] })) };
  const r = await W.restricted.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: rewritten, baseVersion: 1 } });
  assert.equal(r.status, 403, 'a contributor may not rewrite the lead\'s own draft: ' + r.text);
});

test('R14-3 (3) the contributor revises their OWN suggestion in place, and the lead\'s adoption takes the table', async () => {
  const { c, LEAD, HELPER, people, ours } = await setUp('MK-R143C');
  const asHelper = world(HELPER, people);
  const cl = clause(asHelper.win, c, 4).clauseId;
  const a = await asHelper.win.negoEditClause(c, cl, '<p>Undisputed invoices are payable within sixty (60) days.</p>', { side: 'owner' });
  const b = await asHelper.win.negoEditClause(c, cl, '<p>Undisputed invoices are payable within fifty (50) days.</p>', { side: 'owner' });
  assert.ok(a && b && a.id === b.id, 'a second filing revises the suggestion, not the lead\'s draft');
  assert.equal(c.changes.find(x => x.id === ours.id).newText, LEAD_WORDS);
  const asLead = world(LEAD, people);
  assert.ok(asLead.win.deskAdoptSuggestion(c, b.id), 'the lead adopts it');
  assert.equal(c.changes.find(x => x.id === ours.id).status, 'superseded', 'one proposal on the table: the adopted wording takes it');
});
