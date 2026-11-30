'use strict';
/* f1312 — DEEP CHECK ROUND 15, R15-1 (30 Nov 2026).
   THE PROMISE (NOTES AND COMMENTS: "edit/delete before delivery only"; js/negotiation.js negoEditNote/negoDeleteNote:
   "YOUR OWN WORDS ONLY ... an admin gets no exception — the thread is a record of who said what"; "A NOTE THAT HAS
   GONE IS NOT YOURS ANY MORE"). THE SERVER IS THE WALL: a promise kept on the page and not on the server is a bug.
   THE FAULT: PUT /api/contracts/:id compares nothing about the notes on the record (c.thread and each change's
   thread) beyond their likes. Any colleague who may edit sends a save that rewrites a colleague's words, takes
   a colleague's note away, rewrites a note the other side already holds, takes the "delivered" mark off one so it
   can be changed, or files a new note in a colleague's name — and the server takes it. Red on origin/main. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W, admin;
const ID = 'MK-R151';
before(async () => {
  h = await startHati({ HATI_AGENTS_AUTO: 'off' }); W = await seedWorkspace(h, { approvalRules: [] });
  admin = (await W.admin.json('/api/bootstrap')).me;
  const mine = W.users.unrestricted;
  const at = '2026-11-20T09:00:00.000Z';
  const c = { id: ID, name: 'Notes Fixture', counterparty: 'Nordfrakt Logistik AB', status: 'Under Review',
    template: 'WH', folder: 'proc', value: 1000, fields: {}, metadata: {}, audit: [], rounds: [], versions: [],
    signatures: [], comments: [], changes: [],
    thread: [
      { id: 'nt_amina', side: 'owner', visibility: 'internal', who: admin.name, byId: admin.id, at, text: 'Hold at 30 days.' },
      { id: 'nt_gone', side: 'owner', visibility: 'shared', who: mine.name, byId: mine.id, at, text: 'We can do 45.', sentAt: at },
      { id: 'nt_mine', side: 'owner', visibility: 'internal', who: mine.name, byId: mine.id, at, text: 'Draft thought.' },
    ] };
  const r = await W.admin.raw('/api/contracts/' + ID, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
  assert.equal(r.status, 200, r.text);
});
after(async () => { if (h) await h.stop(); });

const load = async () => { const g = await W.unrestricted.json('/api/contracts/' + ID); return g.contract || g; };
const save = async (c) => W.unrestricted.raw('/api/contracts/' + ID, { method: 'PUT', body: { contract: c, baseVersion: c._v != null ? c._v : c.version } });
const note = (c, id) => c.thread.find(m => m.id === id);

test('R15-1 a colleague\'s words cannot be rewritten by a save', async () => {
  const c = await load();
  note(c, 'nt_amina').text = 'Agree to 60 days.';
  const r = await save(c);
  assert.equal(r.status, 403, 'rewriting a colleague\'s note is refused: ' + r.status + ' ' + r.text.slice(0, 200));
  assert.equal(note(await load(), 'nt_amina').text, 'Hold at 30 days.');
});
test('R15-1 a colleague\'s note cannot be taken away by a save', async () => {
  const c = await load();
  c.thread = c.thread.filter(m => m.id !== 'nt_amina');
  const r = await save(c);
  assert.equal(r.status, 403, 'removing a colleague\'s note is refused: ' + r.status);
  assert.ok(note(await load(), 'nt_amina'), 'and it stands');
});
test('R15-1 a delivered note stays as it went — its words and its delivered mark', async () => {
  let c = await load();
  note(c, 'nt_gone').text = 'We can do 60.';
  let r = await save(c);
  assert.equal(r.status, 403, 'rewriting what the other side already holds is refused: ' + r.status);
  c = await load();
  delete note(c, 'nt_gone').sentAt;
  r = await save(c);
  assert.equal(r.status, 403, 'taking the delivered mark off is refused: ' + r.status);
  c = await load();
  c.thread = c.thread.filter(m => m.id !== 'nt_gone');
  r = await save(c);
  assert.equal(r.status, 403, 'removing a delivered note is refused: ' + r.status);
});
test('R15-1 a new note is filed in the saver\'s own name', async () => {
  const c = await load();
  c.thread.push({ id: 'nt_forged', side: 'owner', visibility: 'internal', who: admin.name, byId: admin.id,
    at: new Date().toISOString(), text: 'Approved — sign it.' });
  const r = await save(c);
  assert.equal(r.status, 403, 'a note in a colleague\'s name is refused: ' + r.status);
});
test('R15-1 (control) your own undelivered note is yours to change and remove, and others may mark theirs done', async () => {
  let c = await load();
  note(c, 'nt_mine').text = 'Second thought.';
  note(c, 'nt_amina').done = { at: new Date().toISOString(), by: 'Unrestricted Legal' };
  let r = await save(c);
  assert.equal(r.status, 200, r.text.slice(0, 300));
  c = await load();
  assert.equal(note(c, 'nt_mine').text, 'Second thought.');
  c.thread = c.thread.filter(m => m.id !== 'nt_mine');
  r = await save(c);
  assert.equal(r.status, 200, r.text.slice(0, 300));
});
