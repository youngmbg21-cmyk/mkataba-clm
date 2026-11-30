'use strict';
/* f1307 — DEEP CHECK ROUND 12, R12-1 (30 Nov 2026).
   THE PROMISE: one proposal on the table — a counter takes the table, and the
   ask it set aside becomes history. Discarding an UNSENT draft "withdraws
   nothing from anyone" (the audit line's own words): the other side never saw
   the draft, so what it set aside is still the question on the table.
   THE FAULT: the funnel marks every rival `superseded` the moment our draft is
   filed; Discard (negoRetractDraft) lets go of what the draft PARKED (the
   bundle) but never of what it SUPERSEDED. Their sent ask stays superseded by a
   change that no longer exists: off the column, off the counts, unanswerable.
   The same for our own sent ask of an earlier round, which the other side holds.
   Red on origin/main ce1edc279. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { buildWorld, supplyContract } = require('./world.js');

const RICH = '<h2>1. Payment</h2><p>Payment shall be made within thirty (30) days of invoice.</p>';
function stage(){
  const w = buildWorld({ negotiationView: true, contractView: true });
  const c = supplyContract({ redlineText: RICH, format: 'rich' });
  w.win.negoInit(c);
  return { win: w.win, c, cl: w.win.negoClauseList(c)[0].clauseId };
}
const later = (iso, ms) => new Date(Date.parse(iso) + ms).toISOString();

describe('R12-1 — discarding an unsent draft puts back what it set aside', () => {
  test('their sent ask comes back on the table when our unsent rival is discarded', async () => {
    const { win, c, cl } = stage();
    const theirs = await win.negoEditClause(c, cl, '<p>Payment shall be made within ninety (90) days of invoice.</p>',
      { side: 'counterparty', author: 'Nordkust Legal', via: 'their link' });
    const ours = await win.negoEditClause(c, cl, '<p>Payment shall be made within sixty (60) days of invoice.</p>',
      { side: 'owner', author: 'Amina Otieno' });
    assert.equal(theirs.status, 'superseded', 'set-up: our draft took the table');
    const gone = win.negoRetractDraft(c, ours.id, { side: 'owner', by: 'Amina Otieno' });
    assert.ok(gone, 'the unsent draft is discarded');
    assert.equal(theirs.status, 'pending', 'their ask is the question on the table again');
    assert.ok(!theirs.supersededBy, 'and it no longer points at a change that does not exist');
    assert.equal(win.negoPending(c).map(x => x.id).join(','), theirs.id, 'one proposal on the table — theirs');
  });

  test('our own sent ask of an earlier round comes back when the next round\'s unsent draft is discarded', async () => {
    const { win, c, cl } = stage();
    const sent = await win.negoEditClause(c, cl, '<p>Payment shall be made within forty-five (45) days of invoice.</p>',
      { side: 'owner', author: 'Amina Otieno', roundN: 1 });
    c.negotiation.turnAt = later(sent.createdAt, 1000);
    const draft = await win.negoEditClause(c, cl, '<p>Payment shall be made within fifty (50) days of invoice.</p>',
      { side: 'owner', author: 'Amina Otieno', roundN: 2, at: later(sent.createdAt, 5000) });
    assert.equal(sent.status, 'superseded', 'set-up: the new round\'s draft took the table');
    const gone = win.negoRetractDraft(c, draft.id, { side: 'owner', by: 'Amina Otieno' });
    assert.ok(gone, 'the unsent draft is discarded');
    assert.equal(sent.status, 'pending', 'the ask the other side holds is on the table again');
  });

  test('a sent counter that had parked their ask takes it back under itself', async () => {
    const { win, c, cl } = stage();
    const theirs = await win.negoEditClause(c, cl, '<p>Payment shall be made within ninety (90) days of invoice.</p>',
      { side: 'counterparty', author: 'Nordkust Legal', via: 'their link' });
    const top = await win.negoFileChange(c, { clauseId: cl, changeType: 'modify',
      oldText: theirs.newText, newText: 'Payment shall be made within eighty (80) days of invoice.' },
      { side: 'owner', author: 'Amina Otieno', roundN: 1 });
    assert.equal(theirs.status, 'countered', 'set-up: theirs parked under our counter');
    c.negotiation.turnAt = later(top.createdAt, 1000);
    const draft = await win.negoEditClause(c, cl, '<p>Payment shall be made within seventy (70) days of invoice.</p>',
      { side: 'owner', author: 'Amina Otieno', roundN: 2, at: later(top.createdAt, 5000) });
    assert.equal(top.status, 'superseded', 'set-up: our sent counter stepped down');
    win.negoRetractDraft(c, draft.id, { side: 'owner', by: 'Amina Otieno' });
    assert.equal(top.status, 'pending', 'our sent counter is back on the table');
    assert.equal(theirs.status, 'countered', 'their ask goes back UNDER it, as it stood');
    assert.equal(theirs.counteredBy, top.id);
  });
});
