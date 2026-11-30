'use strict';
/* f1311 — DEEP CHECK ROUND 14, R14-2 (30 Nov 2026).
   THE PROMISE: AN OPEN REVIEW IS A SEAT, AND A NARROW ONE (R13-3): the colleague named to review may correct the
   changes they were handed — never anything else. The page offers what the server takes, and nothing it refuses.
   THE FAULT: with the desk rule on, the page lets a named reviewer who is not on the desk file a BRAND-NEW change on
   any clause (the funnel stamps it as a suggestion and files it), and the server then refuses the whole save as a
   reader's ("You are not on this negotiation"): the work is lost on the next load, with no reason given where the
   reviewer pressed. Red on origin/main. (2) pins that the correction of the handed change still files and saves. */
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

async function setUp(id){
  const LEAD = { ...W.users.unrestricted, role: 'legal' }, REV = { ...W.users.restricted, role: 'legal' };
  const people = [LEAD, REV];
  const asLead = world(LEAD, people);
  const c = { id, name: 'Cane Supply Agreement', counterparty: 'Nordfrakt Logistik AB', template: 'WH',
    status: 'Under Review', folder: 'proc', fields: {}, metadata: {}, audit: [], rounds: [], versions: [],
    signatures: [], comments: [], value: 1000000, redlineText: BODY, format: 'rich' };
  const ours = await asLead.win.negoEditClause(c, clause(asLead.win, c, 4).clauseId,
    '<p>Undisputed invoices are payable within forty-five (45) days.</p>', { side: 'owner', summary: 'ours' });
  assert.ok(ours, 'set-up: the lead\'s change claims the desk');
  /* the lead hands that one change to a colleague, by name, for review */
  c.review = { requests: [{ id: 'RV-1', status: 'open', by: LEAD.name, byId: LEAD.id,
    reviewer: { id: REV.id, name: REV.name }, changeIds: [ours.id], at: '2026-11-30T09:00:00.000Z' }] };
  const put0 = await W.admin.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
  assert.equal(put0.status, 200, 'set-up: stored: ' + put0.text);
  return { c, LEAD, REV, people, ours };
}

test('R14-2 (1) a NEW change from the review seat: the page refuses it as the server does, and says why', async () => {
  const { c, REV, people } = await setUp('MK-R142A');
  const asRev = world(REV, people);
  assert.equal(asRev.win.deskRole(c, REV), 'reader', 'set-up: the reviewer is not on the desk');
  const ch = await asRev.win.negoEditClause(c, clause(asRev.win, c, 6).clauseId,
    '<p>Liability is capped at 150% of the fees paid in the preceding twelve months.</p>', { side: 'owner', summary: 'new' });
  if (ch){
    /* the page took it: the server must take it too, or the page offered what the server refuses */
    const put1 = await W.restricted.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 1 } });
    assert.equal(put1.status, 200, 'the page filed a change the server then refuses: ' + put1.text);
  } else {
    assert.ok(String(asRev.win.negoLastRefusal || '').length, 'refused with a reason the caller can say');
  }
});

test('R14-2 (2) the change that was handed still folds, and the server takes the correction', async () => {
  const { c, REV, people, ours } = await setUp('MK-R142B');
  const asRev = world(REV, people);
  const ch = await asRev.win.negoEditClause(c, clause(asRev.win, c, 4).clauseId,
    '<p>Undisputed invoices are payable within forty (40) days.</p>', { side: 'owner', summary: 'corrected' });
  assert.ok(ch && ch.id === ours.id, 'the correction folds into the handed change');
  const put1 = await W.restricted.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 1 } });
  assert.equal(put1.status, 200, 'and saves: ' + put1.text);
});

test('R14-2 (3) the clause editor\'s door says the seat\'s limit on a clause that was not handed', async () => {
  const { c, REV, people } = await setUp('MK-R142C');
  const asRev = world(REV, people);
  try{ asRev.win.innerWidth = 1440; }catch(_){}
  const why = asRev.win.clauseEditorRefusal(c, { clauseId: clause(asRev.win, c, 6).clauseId });
  assert.ok(why, 'the door refuses a clause outside the review');
  assert.equal(asRev.win.clauseEditorRefusal(c, { clauseId: clause(asRev.win, c, 4).clauseId }), null,
    'and opens on the clause that was handed');
});
