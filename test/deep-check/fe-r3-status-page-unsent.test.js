/* DEEP CHECK ROUND 3 — fresh eyes — "Where the deal stands" shows asks the other side was never sent.
   Run: node --test --test-reporter=spec test/deep-check/fe-r3-status-page-unsent.test.js

   THE PROMISE (P7, P1, P2): the public status page (GET /deal/:token) carries only what every party may
   see — no unsent asks, nothing held under internal review, no contributor's suggestion the lead has not
   adopted, no wording.
   THE FAULT: the server's reading (srvDealStands, and dpPage in js/dealstands.js for the drawn page)
   counts EVERY pending change on the stored record as "still open" — it never asks whether one of ours
   has actually gone to them (rvUnsentOurs / rvWithheldIds / dkSuggestedIds, the walls srvLinkStrip uses).
   So a draft of ours that nobody has sent (or one a reviewer is holding) appears on the page anyone with
   the status link can open: as a count, as a clause name, as "lately: Highland asked …" — and on the drawn
   page (NEW_LOOK_PUBLIC=1) with our own unsent WORDS in the "Highland" column.
   FAILS today on both servers. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, fixtureContract, FOLDER_A } = require('../helpers');

const SECRET = 'liability uncapped for gross negligence';
const BODY = '<h2>1. Services</h2><p>The supplier provides the services.</p><h2>9. Liability Cap</h2><p>Liability is capped at fees paid.</p>';
const contract = () => ({
  ...fixtureContract('MK-S1', 'Haulage Services', 'Nordfrakt Logistik AB', FOLDER_A, 1000, 'Under Review'),
  redlineText: BODY, format: 'rich',
  /* ONE change of ours, never handed over: no negotiation.turnAt, so rvUnsentOurs says it has not gone */
  changes: [{ id: 'CHG-1', clauseId: 'cl_9', clauseLabel: '9. Liability Cap', changeType: 'modify',
    authorSide: 'owner', author: 'Amina Otieno', status: 'pending', createdAt: new Date().toISOString(),
    oldText: 'Liability is capped at fees paid.', newText: 'Liability is ' + SECRET + '.',
    ops: [{ op: 'eq', text: 'Liability is ' }, { op: 'del', text: 'capped at fees paid' }, { op: 'ins', text: SECRET }, { op: 'eq', text: '.' }] }],
});

async function statusPage(h, W) {
  const r = await W.admin.raw('/api/shares', { method: 'POST', body: {
    payload: { v: 1, kind: 'hati-share', purpose: 'status', purposeChosen: 'status', org: 'Highland Corporate Ltd',
      sharedBy: 'Amina Otieno', at: new Date().toISOString(), contract: { id: 'MK-S1' } },
    channel: 'link', recipient: { name: 'Nordfrakt' }, purpose: 'status' } });
  assert.equal(r.status, 200, r.text);
  const page = await fetch(h.base + '/deal/' + r.json.token);
  assert.equal(page.status, 200);
  return page.text();
}

let h1, W1, h2, W2;
before(async () => {
  h1 = await startHati(); W1 = await seedWorkspace(h1, { approvalRules: [], contracts: [contract()] });
  h2 = await startHati({ NEW_LOOK_PUBLIC: '1' }); W2 = await seedWorkspace(h2, { approvalRules: [], contracts: [contract()] });
});
after(async () => { if (h1) await h1.stop(); if (h2) await h2.stop(); });

test('the status page does not name or count a change of ours that was never sent (red today)', async () => {
  const html = await statusPage(h1, W1);
  assert.ok(!/Liability Cap/.test(html), 'the unsent ask is named on the public page by its clause');
});

test('the drawn status page does not print our unsent wording (red today)', async () => {
  const html = await statusPage(h2, W2);
  assert.ok(!html.includes(SECRET), 'our unsent wording is printed on the public status page');
  assert.ok(!/Still open &middot; 1/.test(html), 'the unsent ask is counted as still open');
});
