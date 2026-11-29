/* DEEP CHECK ROUND 7 — R7-5 (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-r7-5-route-moves-while-out.test.js
   THE PROMISE (MAP-HISTORY, redline here, sign there): "While it is out: the words are frozen (HANDOVER_FROZEN), the
   route is locked, HaTi takes no signature".
   THE FAULT: the PUT guard freezes HANDOVER_FROZEN + signRoute, not signerPlan — after the handover an editor swaps
   our signatory on the route (the handover still names the one checked at handing over), and it is stored. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1293-deep-check-r7-steps');
let h, W;
before(async () => { h = await S.startHati(); W = await S.seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R7-5 the signing route does not move while the agreed words are out with them', async () => {
  const id = 'MK-R75';
  await S.create(W, S.base(id, [{ ...S.ours(W), order: 1 }, { ...S.theirs, order: 2 }], { signRoute: 'outside' }));
  const ho = await S.handOver(W, id);
  assert.equal(ho.status, 200, ho.text);
  const [c, v] = await S.get(W.unrestricted, id);
  c.signerPlan = c.signerPlan.map(x => x.id === 'us1' ? { ...x, memberId: W.users.restricted.id, name: 'Restricted Legal', email: 'restricted@example.co.ke' } : x);
  const r = await S.put(W.unrestricted, c, v);
  const [s] = await S.get(W.admin, id);
  assert.notEqual(r.status, 200, `route changed while out: it now names ${s.signerPlan.map(x => x.name).join(' and ')}; the handover names ${s.handover && s.handover.signatory && s.handover.signatory.name}`);
});
