/* DEEP CHECK ROUND 6 — fresh eyes on the fixes (29 Nov 2026). Run: node --test test/f1292-deep-check-fe2-r6-re-escalate.test.js
   A FAULT THE FIX CAUSES (R6-5): Before you sign › Ask a colleague (signCheckEscalate) may be pressed again on a
   departure already escalated — its picker starts on the person asked before — and asks somebody else: it writes the
   new escalation.to on the verdict and mails them (POST …/escalate). srvCheckFactsGuard, within the same run, puts the
   STORED escalation back over it (`if (was.escalation) out.escalation = was.escalation`). The new colleague is mailed,
   opens it, and their acceptance is "wrong-person": the record still names the first colleague. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, iso } = require('./f1292-deep-check-r6-steps');
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('fe2-r6 asking a different colleague on an escalated departure is stored', async () => {
  let [c, v] = await get(W.admin, 'MK-A2');
  const nv = W.users.novalues, rs = W.users.restricted;
  c.playbook = { key: 'supply', label: 'Supply', source: 'ai', at: '2026-11-29T09:00:00.000Z', verdicts: [
    { category: 'Limitation of liability', status: 'deviation', position: 'Liability capped at the contract value.', escalate: true,
      escalation: { to: { id: String(nv.id), name: nv.name }, by: 'Amina Otieno', at: iso() } }] };
  assert.equal((await put(W.admin, c, v)).status, 200);
  [c, v] = await get(W.unrestricted, 'MK-A2');
  /* the page's own write (signCheckEscalate): a new escalation, any acceptance taken off */
  c.playbook.verdicts[0].escalation = { to: { id: String(rs.id), name: rs.name }, by: 'Unrestricted Legal', byId: String(W.users.unrestricted.id), at: iso() };
  delete c.playbook.verdicts[0].accepted;
  const r = await put(W.unrestricted, c, v);
  assert.equal(r.status, 200, r.text);
  [c] = await get(W.admin, 'MK-A2');
  const to = c.playbook.verdicts[0].escalation && c.playbook.verdicts[0].escalation.to;
  assert.equal(String(to && to.id), String(rs.id), `the record still names ${to && to.name} — the colleague just asked (and mailed) is not the one it holds for`);
});
