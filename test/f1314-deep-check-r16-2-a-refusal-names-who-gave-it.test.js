'use strict';
/* f1314 — DEEP CHECK ROUND 16, R16-2 (30 Nov 2026).
   THE PROMISE (STANDARDS — THE LADDER: "DECIDES: admin or ticked"; srvCheckFactsGuard: "AN ACCEPTANCE NAMES WHO GAVE
   IT, written here"; the page's ldDepRun: Refuse asks signCheckMayAccept first — an escalated departure is refused only
   by an admin, somebody an admin named to decide, or the colleague it was escalated to). A refusal is a decision the
   owner reads on the bell ("<name> refused the departure"), and it takes the departure off the deciders' pile.
   THE FAULT: the server stamps an acceptance with the caller but takes a refusal (`v.refused`) as the page wrote it:
   any editor's save may refuse an escalated departure, in anybody's name. Red on origin/main. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W, admin;
const ID = 'MK-R162';
const RUN = '2026-11-29T10:00:00.000Z';
before(async () => {
  h = await startHati({ HATI_AGENTS_AUTO: 'off' }); W = await seedWorkspace(h, { approvalRules: [] });
  admin = (await W.admin.json('/api/bootstrap')).me;
  const c = { id: ID, name: 'Refusal Fixture', counterparty: 'Nordfrakt Logistik AB', status: 'Under Review',
    template: 'WH', folder: 'proc', value: 1000, fields: {}, metadata: {}, audit: [], rounds: [], versions: [],
    signatures: [], comments: [], changes: [],
    playbook: { key: '_default', label: 'All contracts', checkedAt: RUN, verdicts: [
      { category: 'Liability', status: 'deviation', quote: 'unlimited liability', position: 'Capped at fees paid', escalate: true },
      { category: 'Payment terms', status: 'deviation', quote: 'within 60 days', position: '≤ 45 days', escalate: false },
    ] } };
  const r = await W.admin.raw('/api/contracts/' + ID, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
  assert.equal(r.status, 200, r.text);
});
after(async () => { if (h) await h.stop(); });

const load = async () => { const g = await W.unrestricted.json('/api/contracts/' + ID); return g.contract || g; };
const save = async (c) => W.unrestricted.raw('/api/contracts/' + ID, { method: 'PUT', body: { contract: c, baseVersion: c._v != null ? c._v : c.version } });

test('R16-2 a refusal is stamped with who gave it, never the page\'s claim', async () => {
  const c = await load();
  c.playbook.verdicts[1].refused = { by: admin.name, byId: String(admin.id), role: 'admin', at: '2026-11-30T09:00:00.000Z', why: 'Finance says no' };
  const r = await save(c); assert.equal(r.status, 200, r.text);
  const got = (await load()).playbook.verdicts[1].refused;
  assert.ok(got, 'the refusal is kept');
  assert.equal(got.byId, String(W.users.unrestricted.id), 'stamped with the person who saved it: ' + JSON.stringify(got));
  assert.equal(got.by, W.users.unrestricted.name);
  assert.equal(got.why, 'Finance says no', 'their reason stands');
});

test('R16-2 an escalated departure is refused only by who may decide it', async () => {
  const c = await load();
  c.playbook.verdicts[0].refused = { by: admin.name, byId: String(admin.id), role: 'admin', at: '2026-11-30T09:00:00.000Z', why: 'Not acceptable' };
  await save(c);
  const got = (await load()).playbook.verdicts[0].refused;
  assert.ok(!got, 'a colleague who may not decide it cannot refuse it: ' + JSON.stringify(got));
});
