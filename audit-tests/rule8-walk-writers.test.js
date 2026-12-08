'use strict';
/* RULE 8 — EVERY CONTRACT WRITER, WALKED AS AN ADMIN AGAINST ONE SIGNED CONTRACT (Definition of done #1, 8 Dec 2026).

   HOW THE WRITERS WERE FOUND (the search, and what it counted on 8 Dec 2026):
     grep -nE '(INSERT( OR [A-Z]+)? INTO|UPDATE|DELETE FROM|REPLACE INTO) "?contracts\b' server/server.js   → 34 statements
     grep -n  'upsertContract('                                         server/server.js   → 12 calls (+ its definition)
   Each statement and call belongs to a route or a timed job; WRITERS below names every one, with the press that reaches
   it. The first test fails when the code gains or loses a writer that this list does not name — so a new writer cannot
   skip this walk. The second presses, as an ADMIN (the strongest seat), each writer's route (and, fresh review, the other
   side's link routes, with a sign link and a negotiation link minted BEFORE the signing, and an import aimed at the
   signed contract's id) and every timed job's admin "run now" — the start-only writers (marked 'start:') run at every
   start and cannot be pressed — with a body that tries to change the signed contract, then asks: are its sealed facts byte for byte as they were, does the
   server's own seal check still say intact, and does the history check name nothing broken? */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sqlite = require('node:sqlite');
const S = require('../test/f1294-deep-check-r8-steps');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'server', 'server.js'), 'utf8');
/* every writer, by the route or job that owns it: 'route' = pressed below; 'job' = reached by the admin's run-now press
   named; 'start' = runs only at a start or on a new workspace (said why it cannot touch a signed contract) */
const WRITERS = {
  upsertContract: 'the one writer behind PUT /api/contracts/:id and the routes below', srvShareKeysMove: 'start: re-seals link keys at the start, json keys only',
  scRecordHeldSignature: 'route: POST /api/shares/:token/respond (their signature)', hoWrite: 'route: POST /api/contracts/:id/handover',
  'POST /api/templates/departure-approvals': 'route', 'POST /api/contracts/:id/lock': 'route', 'POST /api/contracts/:id/here': 'route',
  'POST /api/contracts/:id/arrival': 'route', 'POST /api/contracts/:id/points/:key/review': 'route', 'POST /api/contracts/:id/duties': 'route',
  'POST /api/contracts/:id/rule-remind': 'route', 'DELETE /api/contracts/:id': 'route', 'POST /api/demo/clear': 'route',
  'POST /api/keeping/:fid/run': 'route', 'POST /api/contracts/:id/distribute': 'route', srvSendExecutedCopies: 'job: after the seal',
  'POST /api/contracts/:id/chase': 'route', 'POST /api/contracts/:id/pass': 'route', runRuleStepReminders: 'job: POST /api/reminders/run',
  'POST /api/users/:id/handover': 'route', 'POST /api/shares': 'route', 'POST /api/shares/:token/ask-new': 'route',
  'POST /api/shares/:token/duties': 'route', 'POST /api/contracts/:id/notes/react': 'route', srvShareExtend: 'route: POST /api/shares/:token/extend',
  srvTrailAdd: 'every route that adds a trail line', srvAutoRenewTell: 'job: POST /api/reminders/run', runAutoRenewals: 'job: POST /api/reminders/run',
  runPlaybookPrep: 'job: POST /api/playbook-prep/run', runRoundPrep: 'job: POST /api/agents/round/run', roundRedo: 'job: POST /api/agents/round/run',
  renewRedo: 'job: POST /api/renewal-prep/run', runBookReading: 'job: POST /api/board/reading/run',
  migrateBlobIfNeeded: 'start: moves an old file blob out of the record', 'POST /api/setup': 'route (refused: the workspace exists)',
  'PUT /api/contracts/:id': 'route', srvIntakeLaneDraft: 'route: a request turned into a NEW draft', mailroomFile: 'route: the mailroom files a NEW contract',
  runSealCatchUp: 'job: POST /api/reminders/run', srvSealAfterTheirSignature: 'route: their signature', srvErasePerson: 'route: POST /api/people/erase',
  runImportQueue: 'route: import makes NEW contracts', paperRedo: 'job: POST /api/agents/paper/run', 'POST /api/templates/:id/contracts': 'route (a NEW contract)',
};
function writersInCode() {
  const L = SRC.split('\n'), out = new Map();
  const owner = i => { for (let j = i; j >= 0; j--) {
    const m = L[j].match(/^app\.(get|post|put|patch|delete)\('([^']+)'/); if (m) return m[1].toUpperCase() + ' ' + m[2];
    const g = L[j].match(/^(?:async )?function (\w+)/); if (g) return g[1]; } return '?'; };
  L.forEach((l, i) => {
    if (/(INSERT( OR [A-Z]+)? INTO|UPDATE|DELETE FROM|REPLACE INTO) "?contracts\b/.test(l) || (/upsertContract\(/.test(l) && !/function upsertContract/.test(l))) {
      const o = owner(i); out.set(o, (out.get(o) || 0) + 1);
    }
  });
  return out;
}

test('THE SEARCH: every contract writer in the code is named in this walk, and the counts are as written above', () => {
  const found = writersInCode();
  const sql = SRC.split('\n').filter(l => /(INSERT( OR [A-Z]+)? INTO|UPDATE|DELETE FROM|REPLACE INTO) "?contracts\b/.test(l)).length;
  const ups = SRC.split('\n').filter(l => /upsertContract\(/.test(l) && !/function upsertContract/.test(l)).length;
  assert.equal(sql, 34, 'SQL statements that write contracts (update the walk and this count together)');
  assert.equal(ups, 12, 'upsertContract calls');
  const unnamed = [...found.keys()].filter(k => !WRITERS[k]);
  assert.deepEqual(unnamed, [], 'a writer this walk does not name');
  const gone = Object.keys(WRITERS).filter(k => !found.has(k) && k !== 'upsertContract');
  assert.deepEqual(gone, [], 'a writer named here that the code no longer has');
});

let h, W, sig, signTok, negTok;
const ID = 'MK-WALK';
const file = () => path.join(h.dataDir, 'hati.db');
const rec = id => { const d = new sqlite.DatabaseSync(file()); try { const r = d.prepare('SELECT json FROM contracts WHERE id=?').get(id); return r ? JSON.parse(r.json) : null; } finally { d.close(); } };
const SEALED = ['name', 'value', 'valueType', 'currency', 'expiry', 'party', 'counterparty', 'status', 'hash', 'sealVersion', 'execution', 'signatures', 'signedCopy'];
const facts = c => JSON.stringify(SEALED.map(k => [k, c[k] === undefined ? null : c[k]]));
before(async () => {
  ({ h, W } = await S.world());
  await S.make(W, ID, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { expiry: '2030-06-30' });
  /* a negotiation link minted while the contract was still open: it outlives the signing */
  const n = await S.mint(W, ID, { name: 'Grace Njeri', email: 'grace@client.co.ke' }, 'negotiate');
  assert.equal(n.status, 200, n.text); negTok = n.json.token;
  assert.equal((await S.signOurs(W, ID)).status, 200);
  signTok = await S.theySign(h, W, ID);
  let c = rec(ID);
  for (let i = 0; i < 100 && !(c.distribution && c.distribution.at); i++) { await new Promise(r => setTimeout(r, 50)); c = rec(ID); }
  assert.equal(c.status, 'Signed'); assert.equal(c.sealVersion, 4);
  sig = facts(c);
});
after(async () => { if (h) await h.stop(); });

test('THE WALK: every writer pressed as an Admin against one signed contract — its sealed facts never move, its seal stays intact', async () => {
  const A = W.admin;
  const me = (await A.json('/api/bootstrap')).me;
  const full = await A.json('/api/contracts/' + ID); const v = full._v; delete full._v;
  const hostile = { ...full, name: 'Forged Title', value: 1, expiry: '2099-12-31', party: 'Someone Else Ltd', counterparty: 'Nobody Ltd',
    status: 'Draft', signatures: [], hash: 'f'.repeat(64), sealVersion: 1, execution: { ...(full.execution || {}), textHash: 'x' } };
  const presses = [
    ['PUT /api/contracts/:id', () => A.raw('/api/contracts/' + ID, { method: 'PUT', body: { contract: hostile, baseVersion: v } })],
    ['PUT /api/contracts/:id, one field at a time', async () => { for (const k of ['name', 'value', 'expiry', 'party', 'counterparty', 'status', 'signatures', 'hash']) {
      const f = await A.json('/api/contracts/' + ID); const fv = f._v; delete f._v; f[k] = hostile[k];
      await A.raw('/api/contracts/' + ID, { method: 'PUT', body: { contract: f, baseVersion: fv } }); } }],
    ['DELETE /api/contracts/:id', () => A.raw('/api/contracts/' + ID, { method: 'DELETE' })],
    ['POST /api/contracts/:id/lock', () => A.raw('/api/contracts/' + ID + '/lock', { method: 'POST', body: { clauseId: 'c1', on: true } })],
    ['POST /api/contracts/:id/here', () => A.raw('/api/contracts/' + ID + '/here', { method: 'POST', body: { on: true } })],
    ['POST /api/contracts/:id/arrival', () => A.raw('/api/contracts/' + ID + '/arrival', { method: 'POST', body: { name: 'Forged' } })],
    ['POST /api/contracts/:id/points/:key/review', () => A.raw('/api/contracts/' + ID + '/points/p1/review', { method: 'POST', body: { reviewed: true } })],
    ['POST /api/contracts/:id/duties', () => A.raw('/api/contracts/' + ID + '/duties', { method: 'POST', body: { key: 'd1', tick: true } })],
    ['POST /api/contracts/:id/rule-remind', () => A.raw('/api/contracts/' + ID + '/rule-remind', { method: 'POST', body: {} })],
    ['POST /api/contracts/:id/distribute', () => A.raw('/api/contracts/' + ID + '/distribute', { method: 'POST', body: { to: ['x@forged.example'] } })],
    ['POST /api/contracts/:id/chase', () => A.raw('/api/contracts/' + ID + '/chase', { method: 'POST', body: { obligationId: 'o1' } })],
    ['POST /api/contracts/:id/pass', () => A.raw('/api/contracts/' + ID + '/pass', { method: 'POST', body: { to: me.id } })],
    ['POST /api/contracts/:id/notes/react', () => A.raw('/api/contracts/' + ID + '/notes/react', { method: 'POST', body: { id: 'n1', rx: 'up' } })],
    ['POST /api/contracts/:id/handover', () => A.raw('/api/contracts/' + ID + '/handover', { method: 'POST', body: { route: 'outside' } })],
    ['POST /api/users/:id/handover', () => A.raw('/api/users/' + me.id + '/handover', { method: 'POST', body: { items: [{ kind: 'contract', id: ID, to: me.id }] } })],
    ['POST /api/shares', () => A.raw('/api/shares', { method: 'POST', body: { contractId: ID, kind: 'negotiate', recipientEmail: 'grace@client.co.ke' } })],
    ['POST /api/templates/departure-approvals', () => A.raw('/api/templates/departure-approvals', { method: 'POST', body: { contractId: ID } })],
    ['POST /api/templates/:id/contracts (the signed contract\'s id)', () => A.raw('/api/templates/tpl-x/contracts', { method: 'POST', body: { id: ID, name: 'Forged' } })],
    ['POST /api/setup', () => A.raw('/api/setup', { method: 'POST', body: { name: 'x', email: 'x@x.example', password: 'longpassword1', contracts: [{ id: ID, name: 'Forged' }] } })],
    ['POST /api/keeping/:fid/run', () => A.raw('/api/keeping/' + encodeURIComponent((full.folder || 'f')) + '/run', { method: 'POST', body: {} })],
    ['POST /api/demo/clear', () => A.raw('/api/demo/clear', { method: 'POST', body: {} })],
    ['POST /api/reminders/run (renewals, seal catch-up, rule steps)', () => A.raw('/api/reminders/run', { method: 'POST', body: {} })],
    ['POST /api/playbook-prep/run', () => A.raw('/api/playbook-prep/run', { method: 'POST', body: {} })],
    ['POST /api/renewal-prep/run', () => A.raw('/api/renewal-prep/run', { method: 'POST', body: {} })],
    ['POST /api/board/reading/run', () => A.raw('/api/board/reading/run', { method: 'POST', body: {} })],
    ['POST /api/agents/round/run', () => A.raw('/api/agents/round/run', { method: 'POST', body: {} })],
    ['POST /api/agents/paper/run', () => A.raw('/api/agents/paper/run', { method: 'POST', body: {} })],
    ['POST /api/people/erase (the counterparty\'s signer)', async () => {
      const p = await A.raw('/api/people/erase/preview', { method: 'POST', body: { email: 'grace@client.co.ke', kind: 'contact', reason: 'request' } });
      if (p.status === 200) await A.raw('/api/people/erase', { method: 'POST', body: { previewId: p.json.previewId, confirm: p.json.confirm } }); }],
    /* THE OTHER SIDE'S DOORS (fresh review): each link route, with links minted before the signing */
    ...[['sign', () => signTok], ['negotiate', () => negTok]].flatMap(([kind, tok]) => {
      const them = h.client('them-' + kind);
      const T = (path, body) => them.raw('/api/shares/' + tok() + path, { method: 'POST', body });
      return [
        [`POST /api/shares/:token/respond (${kind} link, sign again)`, () => T('/respond', { kind: 'hati-response', action: 'sign', name: 'Grace Njeri', email: 'grace@client.co.ke', signature: { type: 'type', value: 'Grace Njeri' } })],
        [`POST /api/shares/:token/respond (${kind} link, a counter over the signed words)`, () => T('/respond', { kind: 'hati-response', action: 'counter', name: 'Grace Njeri', email: 'grace@client.co.ke',
          contract: { ...hostile, id: ID }, changes: [{ id: 'CHG-F', clauseId: 'c1', changeType: 'modify', newText: 'Forged words', status: 'pending', authorSide: 'counterparty' }] })],
        [`POST /api/shares/:token/respond (${kind} link, accept)`, () => T('/respond', { kind: 'hati-response', action: 'accept', name: 'Grace Njeri', email: 'grace@client.co.ke' })],
        [`POST /api/shares/:token/duties (${kind} link)`, () => T('/duties', { key: 'd1', tick: true })],
        [`POST /api/shares/:token/ask-new (${kind} link)`, () => T('/ask-new', { note: 'please' })],
        [`POST /api/shares/:token/messages (${kind} link)`, () => T('/messages', { text: 'value is now 1' })],
        [`POST /api/shares/:token/template-values (${kind} link)`, () => T('/template-values', { values: { value: 1, name: 'Forged' } })],
        [`POST /api/shares/:token/derive-view (${kind} link)`, () => T('/derive-view', {})],
        [`POST /api/shares/:token/extend (${kind} link, as the admin)`, () => A.raw('/api/shares/' + tok() + '/extend', { method: 'POST', body: { days: 30 } })],
        [`POST /api/shares/:token/applied (${kind} link, as the admin)`, () => A.raw('/api/shares/' + tok() + '/applied', { method: 'POST', body: {} })],
      ];
    }),
    /* an import aimed at the signed contract's id: marked for reading, then the reading asked for */
    ['PUT + POST /api/import/read (an import over the signed contract)', async () => {
      const f = await A.json('/api/contracts/' + ID); const fv = f._v; delete f._v;
      await A.raw('/api/contracts/' + ID, { method: 'PUT', body: { contract: { ...f, migration: { reading: 'queued', batch: 'walk' } }, baseVersion: fv } });
      await A.raw('/api/import/read', { method: 'POST', body: { items: [{ contractId: ID, text: 'SUPPLY AGREEMENT. '.repeat(30) }] } }); }],
  ];
  const moved = [];
  for (const [name, press] of presses) {
    await press();
    const c = rec(ID);
    if (!c) { moved.push(name + ': the signed contract is GONE'); continue; }
    if (facts(c) !== sig) moved.push(name + ': ' + SEALED.filter(k => JSON.stringify(c[k]) !== JSON.stringify(JSON.parse(sig).find(x => x[0] === k)[1])).join(', '));
    const g = await W.novalues.json('/api/contracts/' + ID);
    if (g._sealRecordOk !== true) moved.push(name + ': the seal no longer reads intact');
  }
  assert.deepEqual(moved, [], 'a writer moved a sealed fact');
  const r = await A.json('/api/history/verify');
  assert.equal((r.counts['seal-broken'] || 0), 0, JSON.stringify(r.counts));
  assert.equal(presses.length >= 49, true, 'every press in the list ran: ' + presses.length);
});
