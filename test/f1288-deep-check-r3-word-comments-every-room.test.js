/* DEEP CHECK ROUND 3 — R3-6 (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/f1288-deep-check-r3-word-comments-every-room.test.js
   THE WORD FILE CARRIES EVERY OUTSIDE ROOM'S NOTES. A round sent "as a Word file" (and the
   Word download) puts the notes of the external room in it as Word comments
   (wordCommentsOf → negoRoomNotes(c, …, 'external')). 'external' means EVERY outside room, so on
   a contract with two outside parties the file sent to one carries the notes written in the
   OTHER party's room — the 3 Oct 2026 party wall the link and the live stream both keep —
   and an outside ADVISER's notes (side 'adviser', on the channel as shared) go in too, to the
   counterparty. The send does not even say which party the file is for. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildPortal } = require('./portalworld');

const BODY = ['SUPPLY AGREEMENT', '1. SUPPLY', '1. The Supplier shall deliver the goods monthly.',
  '2. PAYMENT', '2. All invoices are payable within thirty days.'].join('\n');
test('the Word file for one party carries no other party\'s notes and no adviser\'s', async () => {
  const { win } = buildPortal();
  const c = { id: 'MK-W6', name: 'Supply Agreement', counterparty: 'Kabras Sugar', status: 'Draft', folder: 'proc',
    redlineText: BODY, format: 'text', fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [],
    parties: [{ id: 'p1', name: 'Kabras Sugar', side: 'theirs', involvement: 'negotiate' },
      { id: 'p2', name: 'Mumias Logistics', side: 'theirs', involvement: 'negotiate' }],
    _messages: [
      { id: 1, side: 'counterparty', author: 'Erik at Kabras', topic: 'general', body: 'KABRAS-ROOM-NOTE about monthly', at: '2026-11-01T09:00:00Z',
        partyId: 'p1', meta: { id: 'n1', anchor: { clauseId: 'cl_x', quote: 'deliver the goods monthly' } } },
      { id: 2, side: 'counterparty', author: 'Otieno at Mumias', topic: 'general', body: 'MUMIAS-ROOM-NOTE about monthly', at: '2026-11-02T09:00:00Z',
        partyId: 'p2', meta: { id: 'n2', anchor: { clauseId: 'cl_x', quote: 'deliver the goods monthly' } } },
      { id: 3, side: 'adviser', author: 'Our outside counsel', topic: 'general', body: 'ADVISER-NOTE do not give way on thirty days', at: '2026-11-03T09:00:00Z',
        meta: { id: 'n3', anchor: { clauseId: 'cl_x', quote: 'payable within thirty days' } } },
    ] };
  win.state = Object.assign({}, win.state, { contracts: [c], activeId: c.id });
  win.getContract = id => (id === c.id ? c : null);
  win.negoInit(c);
  const f = win.wordTrackedFile(c, { side: 'owner' });
  const x = await win.docxExtract(f.bytes);
  const all = JSON.stringify(x) + ' ' + Buffer.from(f.bytes).toString('latin1');
  assert.ok(/KABRAS-ROOM-NOTE/.test(all), 'control: the file carries the external notes as comments (' + JSON.stringify(f.comments || {}) + ')');
  const adviser = /ADVISER-NOTE/.test(all), other = /MUMIAS-ROOM-NOTE/.test(all);
  assert.ok(!adviser && !other, `crossed into the Word file: adviser's note ${adviser}, the other party's room note ${other}`);
});
