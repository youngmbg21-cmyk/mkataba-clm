'use strict';
/* f1309 — DEEP CHECK ROUND 13, R13-5 (30 Nov 2026).
   THE PROMISE: "THE DESK ITSELF IS NOT WRITABLE BY A NON-MEMBER either, or the rule would be one request wide"
   (the PUT's own words): only the lead, or an admin, moves who is on a negotiation.
   THE FAULT: the server compares the roster as [lead, contributors] and leaves `closedAt` out, while every desk
   question it asks (deskIsClaimed) reads `closedAt`. So a reader's ordinary save stamping `desk.closedAt` passes,
   and from that save on the desk is not claimed: the reader's next save files our redlines and answers theirs.
   Nothing in HaTi closes a desk (deskOpen only clears it), so no honest save moves it. Red on origin/main. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h);
  await W.admin.json('/api/settings', { method: 'PUT', body: { deskRule: { on: true } } }); });
after(async () => { await h.stop(); });

const put = (client, c, baseVersion) =>
  client.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion } });

test('R13-5 a reader cannot close the desk to walk round it', async () => {
  const lead = W.users.unrestricted;
  const c = { id: 'MK-R135', name: 'Desk Fixture', counterparty: 'Nordfrakt Logistik AB', status: 'Under Review',
    template: 'WH', folder: 'proc', value: 1000000, fields: {}, metadata: {},
    audit: [], rounds: [], versions: [], signatures: [], comments: [],
    changes: [{ id: 'CHG-T', clauseId: 'cl_z', authorSide: 'counterparty', author: 'Their MD', status: 'pending', hash: 'ht' }],
    desk: { by: lead.name, byId: lead.id, openedAt: '2026-11-01T09:00:00.000Z',
      leadId: lead.id, leadName: lead.name, leadSince: '2026-11-01T09:00:00.000Z',
      contributors: [], joinRequests: [], closedAt: null } };
  assert.equal((await put(W.admin, c, 0)).status, 200);
  const closed = { ...c, desk: { ...c.desk, closedAt: '2026-11-30T09:00:00.000Z' } };
  const r = await put(W.restricted, closed, 1);
  assert.equal(r.status, 403, 'closing the desk is the lead\'s or an admin\'s act: ' + r.status + ' ' + r.text);
  const stored = await W.admin.json('/api/contracts/MK-R135');
  assert.ok(!stored.desk.closedAt, 'and the desk stands');
});
