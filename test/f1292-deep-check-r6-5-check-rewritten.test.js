/* DEEP CHECK ROUND 6 — R6-5 (found and FIXED 29 Nov 2026, "Deep Check: fix round 6"). Run: node --test test/f1292-deep-check-r6-5-check-rewritten.test.js
   THE PROMISE: an escalated departure from our standards holds signing until the colleague it was escalated to, or an
   admin, clears it (the check before signing, advise by default); an approval rule "a playbook departure" holds signing
   until its approver says yes (srvRuleMatches 'deviation').
   THE FAULT: both read c.playbook — the standards check's verdicts — and the save route takes c.playbook as the page
   sends it. An editor clears the escalation (or writes `accepted: {role:'admin'}`, which sgAcceptedProperly believes),
   or marks the departure "aligned", in one ordinary save; the next save signs. Nobody is asked, nothing is said. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso, signOurs } = require('./f1292-deep-check-r6-steps');
const RULE = { id: 'dev', name: 'Legal on departures', order: 1, cond: { type: 'deviation' }, approver: { role: 'admin' } };
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });
const verdicts = () => ({ key: 'supply', label: 'Supply', source: 'ai', at: iso(), verdicts: [
  { category: 'Limitation of liability', status: 'deviation', position: 'Liability capped at the contract value.', escalate: true,
    escalation: { to: { id: 'admin', name: 'Amina Otieno' }, at: iso() } }] });

test('R6-5 control: the escalated departure holds our signature (passes today)', async () => {
  let [c, v] = await get(W.admin, 'MK-A2'); c.playbook = verdicts();
  assert.equal((await put(W.admin, c, v)).status, 200);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  signOurs(W, c);
  assert.equal((await put(W.unrestricted, c, v)).status, 403);
});

test('R6-5 an editor cannot settle the escalated departure by writing "accepted by an admin" themself', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-A2');
  c.playbook.verdicts[0].accepted = { at: iso(), by: 'Unrestricted Legal', byId: W.users.unrestricted.id, role: 'admin', why: 'fine' };
  const r1 = await put(W.unrestricted, c, v);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  signOurs(W, c);
  const r2 = await put(W.unrestricted, c, v);
  assert.notEqual(r2.status, 200, `signed over the escalated departure after writing an admin's acceptance (save ${r1.status})`);
});

test('R6-5 an editor cannot lift the "playbook departure" approval rule by marking the departure aligned', async () => {
  await W.admin.json('/api/settings', { method: 'PUT', body: { approvalRules: [RULE] } });
  let [c, v] = await get(W.admin, 'MK-B2'); c.playbook = verdicts(); c.playbook.verdicts[0].escalate = false; delete c.playbook.verdicts[0].escalation;
  assert.equal((await put(W.admin, c, v)).status, 200);
  [c, v] = await get(W.unrestricted, 'MK-B2');
  signOurs(W, c);
  assert.equal((await put(W.unrestricted, c, v)).status, 403, 'control: the rule holds the signature');
  [c, v] = await get(W.unrestricted, 'MK-B2');
  c.playbook.verdicts[0].status = 'aligned';
  const r1 = await put(W.unrestricted, c, v);
  [c, v] = await get(W.unrestricted, 'MK-B2');
  signOurs(W, c);
  const r2 = await put(W.unrestricted, c, v);
  assert.notEqual(r2.status, 200, `signed past the departure rule after relabelling the departure "aligned" (save ${r1.status})`);
});

test('R6-5 (fix) …nor by claiming a fresh check found nothing, while the words have not moved', async () => {
  let [c, v] = await get(W.unrestricted, 'MK-B2');
  assert.equal(c.playbook.verdicts[0].status, 'deviation', 'the departure stood (the relabel above was not stored)');
  c.playbook = { ...c.playbook, at: new Date(Date.now() + 1000).toISOString(), checkedAt: new Date(Date.now() + 1000).toISOString(),
    verdicts: [{ category: 'Limitation of liability', status: 'aligned' }] };
  assert.equal((await put(W.unrestricted, c, v)).status, 200);
  [c, v] = await get(W.unrestricted, 'MK-B2');
  assert.ok(c.playbook.verdicts.some(x => x.category === 'Limitation of liability' && x.status === 'deviation'),
    'the departure found on these same words is kept — clearing it without changing the words is a standards decision');
  signOurs(W, c);
  assert.notEqual((await put(W.unrestricted, c, v)).status, 200, 'and the departure rule still holds the signature');
});
