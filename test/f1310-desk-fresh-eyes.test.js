/* ============================================================
   f1310 — Deep Check round 13, fresh eyes (separate reviewer, 30 Nov 2026)
   ============================================================
   The desk, seats and locks, read again by a helper that did not do the round.
   Each test here failed on origin/main before its fix.

   R13-FE1 — THE DESK'S OTHER WORDS ARE THE LEAD'S TOO. The server's roster
   stamp held only the ids (and closedAt), so a colleague the desk reads as a
   reader could rewrite the lead's NAME (every refusal and chip then names
   somebody else) and, worse, write `desk.announce` — the one sentence on the
   desk that TRAVELS: the lead's next send carried "<anything> is now handling
   this agreement on our side" to the other side. Only the lead or an admin
   moves any of it now; the stamps a reader still writes (Ask to join, Put
   away) are untouched.

   R13-FE2 — THE PHONE'S READER BAND PROMISED REDLINING "HERE". The phone files
   no negotiation changes, so "Ask to be added and you can redline it here" was
   a promise the screen could not keep. It now says where: on a computer.

   R13-FE3 — A LOCK'S CLAUSE IS A CLAUSE ID. /here clamps the spot to a clause
   id's shape and length "which is what stops the field being used as a place
   to post anything"; /lock took any string, of any length, as a key on the
   record. Same shape now, refused when it is not one.
   ============================================================ */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, seedWorkspace } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h); });
after(async () => { await h.stop(); });

const put = (client, c, baseVersion) =>
  client.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion } });
const setRule = on => W.admin.json('/api/settings', { method: 'PUT', body: { deskRule: { on } } });
function withDesk(id, lead, over = {}){
  return {
    id, name: 'Desk Fixture', counterparty: 'Nordfrakt Logistik AB', status: 'Under Review',
    template: 'WH', folder: 'proc', value: 1000000, fields: {}, metadata: {},
    audit: [], rounds: [], versions: [], signatures: [], comments: [], changes: [],
    desk: { by: lead.name, byId: lead.id, openedAt: '2026-08-01T09:00:00.000Z',
      leadId: lead.id, leadName: lead.name, leadSince: '2026-08-01T09:00:00.000Z',
      contributors: [], joinRequests: [], closedAt: null },
    ...over,
  };
}

describe('R13-FE1 — only the lead or an admin writes the desk\'s words', () => {
  test('a reader cannot write the sentence that travels to the other side', async () => {
    await setRule(true);
    const c = withDesk('MK-FE1', W.users.unrestricted);
    assert.equal((await put(W.admin, c, 0)).status, 200);
    const forged = { ...c, desk: { ...c.desk,
      announce: { from: 'Unrestricted Legal', to: 'Mallory — call +1 555 0100', at: '2026-11-30T09:00:00.000Z', round: null } } };
    const r = await put(W.restricted, forged, 1);
    assert.equal(r.status, 403, 'a reader\'s save writing desk.announce is refused');
    const stored = await W.admin.json('/api/contracts/MK-FE1');
    assert.equal((stored.desk || {}).announce, undefined, 'and nothing was written');
  });

  test('…nor rename the lead', async () => {
    await setRule(true);
    const c = withDesk('MK-FE2', W.users.unrestricted);
    assert.equal((await put(W.admin, c, 0)).status, 200);
    const r = await put(W.restricted, { ...c, desk: { ...c.desk, leadName: 'Restricted Legal' } }, 1);
    assert.equal(r.status, 403);
  });

  test('a reader may still ask to join, and put a reminder away', async () => {
    await setRule(true);
    const c = withDesk('MK-FE3', W.users.unrestricted);
    assert.equal((await put(W.admin, c, 0)).status, 200);
    const asked = { ...c, desk: { ...c.desk,
      joinRequests: [{ id: W.users.restricted.id, name: 'Restricted Legal', at: '2026-11-30T09:00:00.000Z', status: 'pending' }],
      'answer:MK-FE3': { at: '2026-11-30T09:00:00.000Z', on: 'x' } } };
    const r = await put(W.restricted, asked, 1);
    assert.equal(r.status, 200, r.text);
  });

  test('the lead still hands over, and says so to the other side', async () => {
    await setRule(true);
    const c = withDesk('MK-FE4', W.users.unrestricted);
    assert.equal((await put(W.admin, c, 0)).status, 200);
    const handed = { ...c, desk: { ...c.desk, leadId: W.users.restricted.id, leadName: 'Restricted Legal',
      contributors: [{ id: W.users.unrestricted.id, name: 'Unrestricted Legal', wasLead: true }],
      announce: { from: 'Unrestricted Legal', to: 'Restricted Legal', at: '2026-11-30T09:00:00.000Z', round: null } } };
    const r = await put(W.unrestricted, handed, 1);
    assert.equal(r.status, 200, r.text);
  });
});

describe('R13-FE2 — the phone does not promise redlining it cannot do', () => {
  test('both books say the redlining is on a computer', () => {
    const I18N = read('js/i18n.js');
    const lines = I18N.match(/dk_phone_ask:\s*'[^']*'/g) || [];
    assert.equal(lines.length, 2, 'English and Swedish');
    assert.ok(!/redline it here/.test(lines[0]), lines[0]);
    assert.match(lines[0], /computer/);
    assert.match(lines[1], /dator/);
  });
});

describe('R13-FE3 — a lock is taken on a clause id, nothing else', () => {
  test('a clause "id" that is not one is refused and never stored', async () => {
    const long = 'x'.repeat(5000);
    const r = await W.unrestricted.raw('/api/contracts/MK-FE1/lock', { method: 'POST', body: { clauseId: long } });
    assert.equal(r.status, 400);
    const odd = await W.unrestricted.raw('/api/contracts/MK-FE1/lock', { method: 'POST', body: { clauseId: '<img src=x>' } });
    assert.equal(odd.status, 400);
    const stored = await W.admin.json('/api/contracts/MK-FE1');
    assert.equal(Object.keys(stored.locks || {}).length, 0);
  });
  test('an ordinary clause id still takes its lock', async () => {
    const r = await W.unrestricted.json('/api/contracts/MK-FE1/lock', { method: 'POST', body: { clauseId: 'cl_ab12cd' } });
    assert.ok(r.locks && r.locks.cl_ab12cd);
  });
});
