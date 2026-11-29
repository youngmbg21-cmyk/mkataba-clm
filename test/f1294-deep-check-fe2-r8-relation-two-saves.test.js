/* DEEP CHECK ROUND 8 (second fresh eyes) — found 29 Nov 2026, not fixed.
   THE PROMISE (R8-13): what kind of paper a SEALED amendment is (`relation`) is frozen with the rest of what was signed —
   an extension relabelled a side letter moved its agreement's end back. The one exception is "being filed under another
   agreement, which is its own guarded act".
   THE FAULT: the exception is read off ONE save (parentId changes in the same save), so the relabel goes through in two:
   save 1 unlinks the sealed amendment (parentId changes: let through), save 2 files it straight back under the SAME
   agreement as a side letter (parentId changes again: let through). Net: the same parent, the relation changed, and the
   agreement it extended counts expired again — exactly the attack R8-13 closed for one save. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('FE2-R8 a sealed amendment is not relabelled by unlinking and relinking it', async () => {
  const plan = () => [S.ours(W, { order: 1 }), S.grace({ order: 2 })];
  await S.make(W, 'MK-FE2R', plan(), { expiry: '2025-06-30' });
  assert.equal((await S.signOurs(W, 'MK-FE2R')).status, 200); await S.theySign(h, W, 'MK-FE2R');
  await S.make(W, 'MK-FE2R-1', plan(), { parentId: 'MK-FE2R', relation: 'amendment', expiry: '2031-06-30', name: 'Extension of MK-FE2R',
    redlineText: 'EXTENSION\n\n1. The term of MK-FE2R is extended to 30 June 2031.' });
  assert.equal((await S.signOurs(W, 'MK-FE2R-1')).status, 200); await S.theySign(h, W, 'MK-FE2R-1');
  let [k, v] = await S.get(W.unrestricted, 'MK-FE2R-1');
  assert.equal(k.status, 'Signed', '[control] the amendment is sealed');
  delete k.parentId; delete k.relation;
  const r1 = await S.put(W.unrestricted, k, v);
  [k, v] = await S.get(W.unrestricted, 'MK-FE2R-1');
  k.parentId = 'MK-FE2R'; k.relation = 'side-letter';
  const r2 = await S.put(W.unrestricted, k, v);
  [k] = await S.get(W.admin, 'MK-FE2R-1');
  assert.ok(!(r1.status === 200 && r2.status === 200 && k.parentId === 'MK-FE2R' && k.relation === 'side-letter'),
    `two saves (${r1.status}, ${r2.status}) relabelled the sealed amendment: back under ${k.parentId} as a "${k.relation}"`);
});
