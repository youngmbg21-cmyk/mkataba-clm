'use strict';
/* f1309 — DEEP CHECK ROUND 13, R13-4 (30 Nov 2026).
   THE PROMISE: with the desk rule on, a colleague who is not on the negotiation's desk only READS it (THE
   NEGOTIATION DESK); one clause, one pair of hands, and the hands are the desk's (TAKE IT IN TURNS).
   THE FAULT: POST /api/contracts/:id/lock asks only "is this an editor": a desk reader takes a clause lock, and
   the holder can hand the baton to a reader who asked. A held clause turns the lead's own filing on it away (the
   PUT's clause-lock wall), so somebody who may not touch the negotiation can hold its lead off a clause. The page
   never offers it (the editor stays shut to a reader): the server is the wall. Red on origin/main. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h); });
after(async () => { await h.stop(); });

function fixture(id, over = {}){
  const lead = W.users.unrestricted;
  return { id, name: 'Lock Fixture', counterparty: 'Nordfrakt Logistik AB', status: 'Under Review',
    template: 'WH', folder: 'proc', value: 1000000, fields: {}, metadata: {},
    audit: [], rounds: [], versions: [], signatures: [], comments: [], changes: [],
    desk: { by: lead.name, byId: lead.id, openedAt: '2026-11-01T09:00:00.000Z',
      leadId: lead.id, leadName: lead.name, leadSince: '2026-11-01T09:00:00.000Z',
      contributors: [], joinRequests: [], closedAt: null }, ...over };
}
const lock = (client, id, body) => client.raw('/api/contracts/' + id + '/lock', { method: 'POST', body });

test('R13-4 (1) a desk reader cannot take a clause lock', async () => {
  await W.admin.json('/api/settings', { method: 'PUT', body: { deskRule: { on: true } } });
  const c = fixture('MK-R134A');
  assert.equal((await W.admin.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } })).status, 200);
  const r = await lock(W.restricted, c.id, { clauseId: 'cl_x' });
  assert.equal(r.status, 403, 'a reader holds no clause: ' + r.status + ' ' + r.text);
  const stored = await W.admin.json('/api/contracts/' + c.id);
  assert.ok(!(stored.locks && stored.locks.cl_x), 'and nothing is written');
});

test('R13-4 (2) the lead locks as before; with the rule off, anybody who edits does', async () => {
  await W.admin.json('/api/settings', { method: 'PUT', body: { deskRule: { on: true } } });
  const c = fixture('MK-R134B');
  assert.equal((await W.admin.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } })).status, 200);
  assert.equal((await lock(W.unrestricted, c.id, { clauseId: 'cl_x' })).status, 200);
  await W.admin.json('/api/settings', { method: 'PUT', body: { deskRule: { on: false } } });
  assert.equal((await lock(W.restricted, c.id, { clauseId: 'cl_y' })).status, 200);
});
