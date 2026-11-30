'use strict';
/* f1314 — DEEP CHECK ROUND 16, R16-5, R16-6, R16-8 (30 Nov 2026). THE SERVER IS THE WALL for a change to a standard.
   THE PROMISES (STANDARDS — THE LADDER): a change to a position waits for any decider but its author, and only the
   decide route writes an approved version ("Approved by", the version number, the next review); "a no needs a note"
   (the decide pop-up refuses a no without one, the proposer reads it on the bell); one standard per topic (a second
   proposal for a topic the library holds is refused "Change that one instead").
   THE FAULTS, each red on origin/main:
   · R16-5 the decide route takes a refusal with no reason.
   · R16-6 two colleagues may each propose a NEW standard for the same topic; both wait, both can be approved, and the
     library ends with two standards for one topic (the route refuses only a topic the library already holds).
   · R16-8 the approval stamps (ver, approvedAt, approvedBy, reviewNext) are taken on anybody's word outside the decide
     route: a proposal's starting book (`baseLibrary`, used while the workspace has stored none) and an admin's
     settings save on a workspace not yet governed both carry an entry "approved by" somebody who never said yes. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati({ HATI_AGENTS_AUTO: 'off' }); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { if (h) await h.stop(); });

const draft = (name, cat) => ({ name, category: cat, ask: 'Each party may end this agreement on ninety days\' notice.', firm: 'push', books: ['_default'] });
const settings = async () => (await W.admin.json('/api/bootstrap')).settings || {};

test('R16-8 a proposal\'s starting book carries no approval nobody gave', async () => {
  const s0 = await settings();
  assert.ok(!Array.isArray(s0.clauseLibrary), 'a fresh workspace has stored no standards (what this test stands on)');
  const forged = { id: 'cl-liab', name: 'Liability', category: 'Liability', preferred: 'Unlimited liability for the Supplier.',
    ver: 7, approvedAt: '2026-01-01T00:00:00.000Z', approvedBy: 'The Board', reviewNext: '2030-01-01' };
  const p = await W.unrestricted.raw('/api/standards/changes', { method: 'POST',
    body: { draft: draft('Termination', 'Termination'), why: 'New topic', baseLibrary: [forged], basePlaybook: { _default: { label: 'All', positions: [] } } } });
  assert.equal(p.status, 200, p.text);
  const d = await W.admin.raw(`/api/standards/changes/${p.json.change.id}/decide`, { method: 'POST', body: { yes: true } });
  assert.equal(d.status, 200, d.text);
  const lib = (await settings()).clauseLibrary || [];
  const liab = lib.find(x => x.id === 'cl-liab');
  assert.ok(liab, 'the starting book is stored');
  assert.ok(!liab.approvedAt && !liab.approvedBy && !(Number(liab.ver) > 0), 'no approval nobody gave: ' + JSON.stringify(liab));
});

test('R16-5 a no needs its reason on the server too', async () => {
  const p = await W.unrestricted.raw('/api/standards/changes', { method: 'POST', body: { draft: draft('Notice', 'Notice'), why: 'Tidy' } });
  assert.equal(p.status, 200, p.text);
  const no = await W.admin.raw(`/api/standards/changes/${p.json.change.id}/decide`, { method: 'POST', body: { yes: false, why: '   ' } });
  assert.equal(no.status, 400, 'a refusal without a reason is refused: ' + no.text);
  const still = ((await settings()).standardChanges || []).find(c => c.id === p.json.change.id);
  assert.equal(still && still.state, 'waiting', 'and the change still waits');
});

test('R16-6 one standard per topic: a second new standard for a topic already waiting is refused', async () => {
  const a = await W.unrestricted.raw('/api/standards/changes', { method: 'POST', body: { draft: draft('Force majeure', 'Force majeure'), why: 'Needed' } });
  assert.equal(a.status, 200, a.text);
  const b = await W.restricted.raw('/api/standards/changes', { method: 'POST', body: { draft: draft('Force majeure (ours)', 'Force majeure'), why: 'Also needed' } });
  assert.equal(b.status, 409, 'a colleague\'s new standard for the same topic waits already: ' + b.text);
});

test('R16-6 approving a new standard for a topic the library now holds is refused', async () => {
  const a = await W.unrestricted.raw('/api/standards/changes', { method: 'POST', body: { draft: draft('Audit', 'Audit'), why: 'One' } });
  assert.equal(a.status, 200, a.text);
  /* a second one for the same topic, planted as if it had been proposed before the first check existed */
  const s = await settings();
  const twin = { ...a.json.change, id: 'sc-twin000000', byId: String(W.users.restricted.id), by: W.users.restricted.name, draft: { ...a.json.change.draft, name: 'Audit (twin)' } };
  const sqlite = require('node:sqlite'); const path = require('node:path');
  const db = new sqlite.DatabaseSync(path.join(h.dataDir, 'hati.db'));
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    const row = db.prepare("SELECT json FROM settings WHERE key='appSettings'").get();
    const st = JSON.parse(row.json); st.standardChanges = (st.standardChanges || []).concat([twin]);
    db.prepare("UPDATE settings SET json=? WHERE key='appSettings'").run(JSON.stringify(st));
  } finally { db.close(); }
  void s;
  assert.equal((await W.admin.raw(`/api/standards/changes/${a.json.change.id}/decide`, { method: 'POST', body: { yes: true } })).status, 200);
  const second = await W.admin.raw('/api/standards/changes/sc-twin000000/decide', { method: 'POST', body: { yes: true } });
  assert.equal(second.status, 409, 'the topic has its standard now: ' + second.text);
  const lib = (await settings()).clauseLibrary || [];
  assert.equal(lib.filter(x => String(x.category).toLowerCase() === 'audit').length, 1, 'one standard for the topic');
});

test('R16-8 an admin\'s settings save on a workspace not yet governed writes no approval stamp', async () => {
  const h2 = await startHati({ HATI_AGENTS_AUTO: 'off' });
  try {
    const W2 = await seedWorkspace(h2, { approvalRules: [] });
    const forged = { id: 'cl-pay', name: 'Payment', category: 'Payment', preferred: 'Payment within 90 days.', ver: 3, approvedAt: '2026-01-01T00:00:00.000Z', approvedBy: 'Young Mbugua', reviewNext: '2030-01-01' };
    const r = await W2.admin.raw('/api/settings', { method: 'PUT', body: { clauseLibrary: [forged] } });
    assert.equal(r.status, 200, r.text);
    const lib = ((await W2.admin.json('/api/bootstrap')).settings || {}).clauseLibrary || [];
    const got = lib.find(x => x.id === 'cl-pay');
    assert.ok(got, 'the library is saved');
    assert.ok(!got.approvedAt && !got.approvedBy && !(Number(got.ver) > 0), 'but not as approved by a person who never said yes: ' + JSON.stringify(got));
  } finally { await h2.stop(); }
});
