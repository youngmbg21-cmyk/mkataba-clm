'use strict';
/* f1312 — DEEP CHECK ROUND 15, R15-2 (30 Nov 2026; raised by round 13's fresh eyes, decided by Claude's
   recommendation on the owner's "use your recommendations", for the owner to check).
   THE RULING: with the desk rule on, only the desk's lead (or an admin) reaches the other side — a note in an outside
   party's room is one of those reaches; a note in our own room (Internal) stays open to everybody who may edit.
   With the desk rule off nothing changes.
   THE FAULT: POST /api/contracts/:id/messages (the channel a shared note travels on) and the mention route's mail to
   somebody on the other side ask no desk seat, and the page offers every editor the box in the other side's room.
   Red on origin/main. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');
const { buildWorld } = require('./world');

describe('R15-2 the server: the lead writes to them', () => {
  let h, W;
  const ID = 'MK-R152';
  before(async () => {
    h = await startHati({ HATI_AGENTS_AUTO: 'off' }); W = await seedWorkspace(h, { approvalRules: [] });
    const lead = W.users.unrestricted;
    const c = { id: ID, name: 'Desk Notes Fixture', counterparty: 'Nordfrakt Logistik AB', status: 'Under Review',
      template: 'WH', folder: 'proc', value: 1000, fields: {}, metadata: {}, audit: [], rounds: [], versions: [],
      signatures: [], comments: [], changes: [], counterpartyName: 'Erik Lindqvist', counterpartyEmail: 'erik@nordfrakt.test',
      desk: { by: lead.name, byId: lead.id, openedAt: '2026-11-01T09:00:00.000Z', leadId: lead.id, leadName: lead.name,
        leadSince: '2026-11-01T09:00:00.000Z', contributors: [], joinRequests: [], closedAt: null } };
    assert.equal((await W.admin.raw('/api/contracts/' + ID, { method: 'PUT', body: { contract: c, baseVersion: 0 } })).status, 200);
  });
  after(async () => { if (h) await h.stop(); });
  const post = (client, body) => client.raw('/api/contracts/' + ID + '/messages', { method: 'POST',
    body: { topic: 'general', topicLabel: 'The contract generally', body, meta: { id: 'nt_' + Math.random().toString(36).slice(2) } } });
  const rule = on => W.admin.json('/api/settings', { method: 'PUT', body: { deskRule: { on } } });

  test('desk on: a colleague who does not lead it cannot write to the other side', async () => {
    await rule(true);
    const r = await post(W.restricted, 'We can do 45 days.');
    assert.equal(r.status, 403, 'refused with the reason: ' + r.status + ' ' + r.text.slice(0, 200));
    assert.match(r.text, /Unrestricted Legal/, 'the refusal names who leads it');
    const ch = (await W.admin.json('/api/contracts/' + ID + '/messages')).messages;
    assert.ok(!ch.some(m => m.body === 'We can do 45 days.'), 'nothing reached the channel');
  });
  test('desk on: nor reach them by naming them in a note', async () => {
    const r = await W.restricted.raw('/api/contracts/' + ID + '/mention', { method: 'POST',
      body: { people: [{ id: '', name: 'Erik Lindqvist' }], note: 'See clause 2.' } });
    assert.equal(r.status, 200, r.text);
    assert.ok(!(r.json.told || []).some(t => /Erik/.test(t.name || '')), 'Erik is not written to');
    assert.ok((r.json.skipped || []).some(t => t.why === 'desk'), 'and the reason is said');
  });
  test('desk on: the lead and an admin write to them', async () => {
    assert.equal((await post(W.unrestricted, 'From the lead.')).status, 200);
    assert.equal((await post(W.admin, 'From an admin.')).status, 200);
  });
  test('desk off: nothing changes', async () => {
    await rule(false);
    assert.equal((await post(W.restricted, 'With the rule off.')).status, 200);
  });
});

describe('R15-2 the page: the box in their room is the lead\'s', () => {
  const LEAD = { id: 'u_lead', name: 'Wanjiru Kamau', role: 'legal', email: 'w@example.test' };
  const HELP = { id: 'u_help', name: 'Otieno Ouma', role: 'legal', email: 'o@example.test' };
  const ADM = { id: 'u_adm', name: 'Amina Otieno', role: 'admin', email: 'a@example.test' };
  const EVERYONE = [LEAD, HELP, ADM];
  const contract = () => ({ id: 'MK-R152P', name: 'Desk Notes', counterparty: 'Nordfrakt Logistik AB', status: 'Under Review',
    template: 'WH', folder: 'proc', fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [],
    changes: [], desk: { by: LEAD.name, byId: LEAD.id, openedAt: '2026-11-01T09:00:00.000Z', leadId: LEAD.id, leadName: LEAD.name,
      leadSince: '2026-11-01T09:00:00.000Z', contributors: [{ id: HELP.id, name: HELP.name }], joinRequests: [], closedAt: null } });
  function world(user, on){
    const w = buildWorld({ user, negotiationView: true });
    w.win.state = { settings: { deskRule: { on } }, contracts: [], activeId: null };
    w.win.getUsers = () => EVERYONE;
    w.win.userById = id => EVERYONE.find(u => u.id === id) || null;
    w.win.saveSettings = () => {}; w.win.persist = () => {};
    return w;
  }
  const extRoom = (w, c) => (w.win.negoNoteRoomList(c, {}, 'owner').find(r => r.external) || {}).key;

  test('desk on: a contributor writes in Internal, not in their room — and is told who does', () => {
    const w = world(HELP, true), c = contract();
    const ext = extRoom(w, c);
    assert.ok(ext, 'an outside room is listed');
    assert.equal(w.win.notesMayWrite(c, {}, 'internal'), true, 'Internal stays open');
    assert.equal(w.win.notesMayWrite(c, {}, ext), false, 'their room is not offered');
    assert.match(String(w.win.notesNoWriteWhy(c, {}, ext)), /Wanjiru Kamau/, 'the reason names the lead');
    assert.equal(w.win.negoPostComment(c, null, 'We can do 45.', { visibility: 'shared' }), null, 'the writer refuses a shared note');
    assert.ok(w.win.negoPostComment(c, null, 'Between us: 45 is fine.', { visibility: 'internal' }), 'an internal note is filed');
  });
  test('desk on: the lead and an admin write in their room; desk off, everybody', () => {
    for (const u of [LEAD, ADM]){
      const w = world(u, true), c = contract();
      assert.equal(w.win.notesMayWrite(c, {}, extRoom(w, c)), true, u.name);
      assert.ok(w.win.negoPostComment(c, null, 'From ' + u.name, { visibility: 'shared' }), u.name);
    }
    const w = world(HELP, false), c = contract();
    assert.equal(w.win.notesMayWrite(c, {}, extRoom(w, c)), true, 'rule off');
    assert.ok(w.win.negoPostComment(c, null, 'Rule off.', { visibility: 'shared' }));
  });
});
