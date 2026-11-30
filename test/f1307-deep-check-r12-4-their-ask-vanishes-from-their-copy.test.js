'use strict';
/* f1307 — DEEP CHECK ROUND 12, R12-4 (30 Nov 2026).
   THE PROMISE: one proposal on the table — what is on the table is what the other side is shown; a change we have
   not sent (held back by a send, by our internal review, or only suggested by a colleague) never reaches them and
   never tells of itself (the parked twin, owner 12 Nov 2026: "a parked ask does not tell of a held counter").
   THE FAULT: our unsent rival on a clause SUPERSEDES their ask on our record the moment it is filed, and the copy
   of the link drops every superseded change. So while our rival stays behind (held, in review, a suggestion), their
   own ask silently disappears from the copy they are served — as if it had been answered — though nothing they can
   see answers it. Red on origin/main ce1edc279. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { supplyContract } = require('./world.js');
const { buildPortal } = require('./portalworld');

const RICH = '<h2>1. Payment</h2><p>Payment shall be made within thirty (30) days of invoice.</p>';

test('R12-4 their ask travels as it stood while the rival that set it aside stays behind', async () => {
  const { win } = buildPortal();
  win.persist = () => {}; win.saveContract = () => {};
  const c = supplyContract({ redlineText: RICH, format: 'rich' });
  win.negoInit(c);
  const cl = win.negoClauseList(c)[0].clauseId;
  const theirs = await win.negoEditClause(c, cl, '<p>Payment shall be made within ninety (90) days of invoice.</p>',
    { side: 'counterparty', author: 'Nordkust Legal', via: 'their link' });
  const ours = await win.negoEditClause(c, cl, '<p>Payment shall be made within sixty (60) days of invoice.</p>',
    { side: 'owner', author: 'Amina Otieno' });
  assert.equal(theirs.status, 'superseded', 'set-up: our draft set their ask aside on our record');
  const p = win.buildSharePayload(c, 'hash', { sharedBy: 'Amina Otieno' }, { purpose: 'negotiate', holdUnsent: true });
  const ids = (p.contract.changes || []).map(x => x.id);
  assert.ok(!ids.includes(ours.id), 'set-up: our unsent draft stays behind');
  const t = (p.contract.changes || []).find(x => x.id === theirs.id);
  assert.ok(t, 'their own ask vanished from the copy they are served: ' + JSON.stringify(ids));
  assert.equal(t.status, 'pending', 'and it travels as it stood — still waiting for our answer');
});

test('R12-4 [control] once the rival goes, their ask is history on the copy', async () => {
  const { win } = buildPortal();
  win.persist = () => {}; win.saveContract = () => {};
  const c = supplyContract({ redlineText: RICH, format: 'rich' });
  win.negoInit(c);
  const cl = win.negoClauseList(c)[0].clauseId;
  const theirs = await win.negoEditClause(c, cl, '<p>Payment shall be made within ninety (90) days of invoice.</p>',
    { side: 'counterparty', author: 'Nordkust Legal', via: 'their link' });
  const ours = await win.negoEditClause(c, cl, '<p>Payment shall be made within sixty (60) days of invoice.</p>',
    { side: 'owner', author: 'Amina Otieno' });
  const p = win.buildSharePayload(c, 'hash', { sharedBy: 'Amina Otieno' }, { purpose: 'negotiate' });
  const ids = (p.contract.changes || []).map(x => x.id);
  assert.ok(ids.includes(ours.id), 'our counter travels');
  assert.ok(!ids.includes(theirs.id), 'and the ask it took the table from does not');
});
