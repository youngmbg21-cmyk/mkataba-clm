'use strict';
/* f1309 — DEEP CHECK ROUND 13, R13-6 (30 Nov 2026).
   THE PROMISE: a contributor's redline is a SUGGESTION, kept out of every send until the lead adopts it; "without
   a server copy the whole feature is one request wide: a contributor sends a PUT with `suggested` deleted, and
   then the ordinary send carries their wording to the other side with nobody accountable having seen it"
   (server.js, THE SEAT DECIDES).
   THE FAULT: the server guards a stamp that MOVES on a change it already holds — a NEW change arriving without
   one is never asked. So a contributor's save adding our change with no stamp passes, and the lead's next send
   carries it as the lead's own. Red on origin/main. */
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
  const lead = W.users.unrestricted, helper = W.users.restricted;
  return { id, name: 'Suggestion Fixture', counterparty: 'Nordfrakt Logistik AB', status: 'Under Review',
    template: 'WH', folder: 'proc', value: 1000000, fields: {}, metadata: {},
    audit: [], rounds: [], versions: [], signatures: [], comments: [], changes: [],
    desk: { by: lead.name, byId: lead.id, openedAt: '2026-11-01T09:00:00.000Z',
      leadId: lead.id, leadName: lead.name, leadSince: '2026-11-01T09:00:00.000Z',
      contributors: [{ id: helper.id, name: helper.name }], joinRequests: [], closedAt: null } };
}
const added = (c, suggested) => ({ ...c, changes: c.changes.concat([{ id: 'CHG-9', clauseId: 'cl_x', authorSide: 'owner',
  author: W.users.restricted.name, authorId: W.users.restricted.id, status: 'pending', hash: 'h9', newText: 'new words',
  summary: 'a contributor\'s change', ...(suggested ? { suggested } : {}) }]) });

test('R13-6 (1) a contributor\'s new change with no suggestion stamp is refused', async () => {
  const c = fixture('MK-R136A');
  assert.equal((await put(W.admin, c, 0)).status, 200);
  const r = await put(W.restricted, added(c, null), 1);
  assert.equal(r.status, 403, 'it would travel as the lead\'s own: ' + r.status + ' ' + r.text);
});

test('R13-6 (2) stamped as theirs, open, it saves as before', async () => {
  const c = fixture('MK-R136B');
  assert.equal((await put(W.admin, c, 0)).status, 200);
  const r = await put(W.restricted, added(c, { by: W.users.restricted.name, byId: W.users.restricted.id, at: '2026-11-30T09:00:00.000Z' }), 1);
  assert.equal(r.status, 200, r.text);
});

test('R13-6 (3) nor may it arrive already adopted', async () => {
  const c = fixture('MK-R136C');
  assert.equal((await put(W.admin, c, 0)).status, 200);
  const r = await put(W.restricted, added(c, { by: W.users.restricted.name, byId: W.users.restricted.id,
    at: '2026-11-30T09:00:00.000Z', adoptedAt: '2026-11-30T09:01:00.000Z', adoptedBy: 'Unrestricted Legal' }), 1);
  assert.equal(r.status, 403, r.text);
});
