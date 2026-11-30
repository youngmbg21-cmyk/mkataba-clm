'use strict';
/* f1309 — DEEP CHECK ROUND 13, R13-3 (30 Nov 2026).
   THE PROMISE: AN OPEN REVIEW IS A SEAT (js/desk.js deskHasSeat, deskReviewSeat): a colleague asked by name to
   review a clause may correct the wording of the change they were handed, desk or no desk — "correcting the
   clause they were handed is the thing that feature exists to allow". It is narrow: only those changes, never
   answering the other side, never sending.
   THE FAULT: the browser lets the reviewer correct it (deskMayRedline answers yes for the review seat), but the
   server's desk wall reads them as a READER and refuses the save ("You are not on this negotiation"): the
   correction is lost. Red on origin/main. (3) and (4) pin that the seat stays narrow. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h);
  await W.admin.json('/api/settings', { method: 'PUT', body: { deskRule: { on: true } } }); });
after(async () => { await h.stop(); });

const put = (client, c, baseVersion) =>
  client.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion } });

function fixture(id){
  const lead = W.users.unrestricted, rev = W.users.restricted;
  return {
    id, name: 'Review Fixture', counterparty: 'Nordfrakt Logistik AB', status: 'Under Review',
    template: 'WH', folder: 'proc', value: 1000000, fields: {}, metadata: {},
    audit: [], rounds: [], versions: [], signatures: [], comments: [],
    changes: [
      { id: 'CHG-1', clauseId: 'cl_x', authorSide: 'owner', author: lead.name, authorId: lead.id,
        status: 'pending', hash: 'h1', newText: 'forty-five days', summary: 'ours', revisions: [] },
      { id: 'CHG-2', clauseId: 'cl_y', authorSide: 'owner', author: lead.name, authorId: lead.id,
        status: 'pending', hash: 'h2', newText: 'a cap', summary: 'ours too', revisions: [] },
      { id: 'CHG-T', clauseId: 'cl_z', authorSide: 'counterparty', author: 'Their MD',
        status: 'pending', hash: 'ht', summary: 'theirs' }],
    review: { requests: [{ id: 'RV-1', status: 'open', by: lead.name, byId: lead.id,
      reviewer: { id: rev.id, name: rev.name }, changeIds: ['CHG-1'], at: '2026-11-29T09:00:00.000Z' }] },
    desk: { by: lead.name, byId: lead.id, openedAt: '2026-11-01T09:00:00.000Z',
      leadId: lead.id, leadName: lead.name, leadSince: '2026-11-01T09:00:00.000Z',
      contributors: [], joinRequests: [], closedAt: null },
  };
}
const revised = (c, id) => ({ ...c, changes: c.changes.map(x => x.id !== id ? x : ({ ...x, hash: 'h9',
  newText: 'forty-five (45) days', revisedBy: W.users.restricted.name,
  revisions: [{ hash: x.hash, newText: x.newText }] })) });

test('R13-3 (1) the named reviewer corrects the change they were handed, and the server takes it', async () => {
  const c = fixture('MK-R133A');
  assert.equal((await put(W.admin, c, 0)).status, 200);
  const r = await put(W.restricted, revised(c, 'CHG-1'), 1);
  assert.equal(r.status, 200, 'an open review is a seat: ' + r.text);
});

test('R13-3 (2) the seat is narrow: a change outside the review is still refused', async () => {
  const c = fixture('MK-R133B');
  assert.equal((await put(W.admin, c, 0)).status, 200);
  assert.equal((await put(W.restricted, revised(c, 'CHG-2'), 1)).status, 403);
});

test('R13-3 (3) and a reviewer never answers the other side', async () => {
  const c = fixture('MK-R133C');
  assert.equal((await put(W.admin, c, 0)).status, 200);
  const ans = { ...c, changes: c.changes.map(x => x.id === 'CHG-T' ? { ...x, status: 'accepted' } : x) };
  assert.equal((await put(W.restricted, ans, 1)).status, 403);
});

test('R13-3 (4) once the review is closed, the correction is refused again', async () => {
  const c = fixture('MK-R133D');
  c.review.requests[0].status = 'done';
  assert.equal((await put(W.admin, c, 0)).status, 200);
  assert.equal((await put(W.restricted, revised(c, 'CHG-1'), 1)).status, 403);
});
