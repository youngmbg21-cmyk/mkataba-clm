/* DEEP CHECK ROUND 6 — fresh eyes on the fixes (29 Nov 2026). Run: node --test test/f1292-deep-check-fe2-r6-scan-new-stamp.test.js
   THE PROMISE (R6-8's fix): the foreign-law finding on the risk scan cannot be taken away by a save; the
   "foreign governing law" rule holds signing until its approver says yes.
   THE HOLE: srvCheckFactsGuard keeps the scan's findings only WITHIN one run (the same `at`). A save that sends the scan
   with a NEW `at` — or with no `at` at all — and no 't-law' finding is stored as sent, while the wording has not moved
   (the standards check's own half refuses exactly this, by srvBasis). The next save signs past the rule. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put, signOurs } = require('./f1292-deep-check-r6-steps');
const RULE = { id: 'law', name: 'Legal on foreign law', order: 1, cond: { type: 'foreignLaw' }, approver: { kind: 'role', role: 'admin' } };
let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [RULE] }); });
after(async () => { await h.stop(); });
const scan = () => ({ at: '29 Nov 2026, 09:00', findings: [{ id: 't-law', title: 'Governed by the laws of England', severity: 'high' }], dismissed: [] });

for (const [id, label, fake] of [
  ['MK-A2', 'a new run stamp', () => ({ at: '29 Nov 2026, 09:05', findings: [], dismissed: [] })],
  ['MK-B2', 'no run stamp at all', () => ({ findings: [], dismissed: [] })]]) {
  test(`fe2-r6 the foreign-law finding cannot be dropped by a save carrying ${label} (words unchanged)`, async () => {
    let [c, v] = await get(W.admin, id); c.scan = scan();
    assert.equal((await put(W.admin, c, v)).status, 200);
    [c, v] = await get(W.unrestricted, id);
    c.scan = fake();
    const r1 = await put(W.unrestricted, c, v);
    [c, v] = await get(W.unrestricted, id);
    const kept = (c.scan && c.scan.findings || []).some(f => f && f.id === 't-law');
    signOurs(W, c);
    const r2 = await put(W.unrestricted, c, v);
    assert.notEqual(r2.status, 200, `signed past the foreign-law rule: the scan save (${r1.status}) ${kept ? 'kept' : 'DROPPED'} the finding`);
  });
}
