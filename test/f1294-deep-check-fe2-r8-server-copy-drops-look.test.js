/* DEEP CHECK ROUND 8 (second fresh eyes) — found 29 Nov 2026, not fixed.
   THE PROMISE (R8-5 and J-5.1): an executed paper keeps the look it was sealed in (branding frozen once executed), and the
   seal records the signer's own clock (execution.tzOffsetMin / tzLabel — the evidence PDF prints the wall time the
   signer saw).
   THE FAULT (made by R8-1's fix): over stored words the page's prep is now dropped whole and the server draws its own
   copy (srvDrawSealPrep) — which carries NO look and NO clock. The page's prep was the only thing that stamped the look
   the contract was wearing onto a paper that had none (srvSealNow: p.branding), and the signer's clock. So an ordinary
   negotiated contract is sealed with no look of its own — its executed copy follows whatever look the company wears
   next, the very drift R8-5 freezes against — and with the signer's clock set to UTC. Before the fix both stood. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('FE2-R8 a contract sealed over stored words keeps the look it wore and the signer\'s clock', async () => {
  const id = 'MK-FE2-LOOK';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  /* the page's prep as sealPrepOf makes it: the look worn now, the signer's clock, the copy of the stored words */
  const r = await S.signOurs(W, id, { sealPrep: { html: '<p>' + S.WORDS + '</p>', format: 'text', hashMode: 'text', textHash: S.sha('x'),
    firstParty: 'Unrestricted Co', tzOffsetMin: 180, tzLabel: 'EAT', branding: { designId: 'classic', lookFrom: 'company' } } });
  assert.equal(r.status, 200, r.text);
  await S.theySign(h, W, id);
  const [c] = await S.get(W.admin, id);
  assert.equal(c.status, 'Signed', 'sealed when her signature landed');
  const ex = c.execution || {};
  assert.ok(c.branding && c.branding.designId && ex.tzOffsetMin === 180,
    `sealed with look ${JSON.stringify(c.branding || null)} and clock ${ex.tzOffsetMin}/${JSON.stringify(ex.tzLabel)} — the look worn (classic) and the signer's clock (180, EAT) were dropped`);
});
