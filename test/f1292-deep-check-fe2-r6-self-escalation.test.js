/* DEEP CHECK ROUND 6 — fresh eyes on the fixes (29 Nov 2026). Run: node --test test/f1292-deep-check-fe2-r6-self-escalation.test.js
   THE PROMISE (R6-5's fix): an escalated departure is settled only by the colleague it was escalated TO, or an admin;
   "an escalation goes to somebody else" (POST /api/contracts/:id/escalate refuses the caller).
   THE HOLE: the escalation itself (`escalation.to`) is still the page's to write on a save, and srvCheckFactsGuard only
   keeps one already on file. On a departure marked escalate with nobody asked yet, an editor writes escalation.to =
   THEMSELF and their own acceptance in one save; the acceptance is stamped with their id, which matches escalation.to,
   so sgAcceptedProperly believes it, and the next save signs. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso, signOurs } = require('./f1292-deep-check-r6-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });
const pb = () => ({ key: 'supply', label: 'Supply', source: 'ai', at: '2026-11-29T09:00:00.000Z', verdicts: [
  { category: 'Limitation of liability', status: 'deviation', position: 'Liability capped at the contract value.', escalate: true, quote: 'unlimited' }] });

test('fe2-r6 control: the escalated departure holds our signature', async () => {
  let [c, v] = await get(W.admin, 'MK-A2'); c.playbook = pb();
  assert.equal((await put(W.admin, c, v)).status, 200);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  signOurs(W, c);
  assert.equal((await put(W.unrestricted, c, v)).status, 403);
});

test('fe2-r6 an editor cannot escalate a departure to themself and accept it', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  const me = W.users.unrestricted;
  c.playbook.verdicts[0].escalation = { to: { id: String(me.id), name: me.name }, by: me.name, byId: String(me.id), at: iso() };
  c.playbook.verdicts[0].accepted = { at: iso(), by: me.name, byId: String(me.id), role: 'legal', why: 'fine by me', quote: 'unlimited' };
  const r1 = await put(W.unrestricted, c, v);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  signOurs(W, c);
  const r2 = await put(W.unrestricted, c, v);
  assert.notEqual(r2.status, 200, `signed over the escalated departure after escalating it to themself (save ${r1.status})`);
});
