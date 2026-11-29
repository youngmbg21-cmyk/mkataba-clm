/* DEEP CHECK ROUND 8 (fresh eyes) — found 29 Nov 2026, not fixed. Run: node --test test/f1294-deep-check-fe-r8-sealed-amendment-relation.test.js
   THE PROMISE: once a contract is executed nothing that was signed can change — dates included — and a correction is an
   amendment. A signed amendment that moves the end date is what the agreement's term is read by (effExpiryReader on the
   server, effectiveExpiry in the browser: the reminders, the brief, the dashboard's "expired", the calendar).
   THE FAULT: what KIND of paper a signed amendment is (`relation`: amendment · variation · renewal · addendum change the
   term; annex · sow · side-letter do not) is on no frozen list and no guard asks it (the parent link is guarded and
   recorded; the relation is neither). Any editor's save on the SEALED amendment re-labels it a side letter, and the
   agreement it extended is read back on its old, past end date — counted expired, its renewal reminders on the wrong
   day — with no line on the trail. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('FE-R8 a sealed amendment is not re-labelled so its agreement\'s term moves back', async () => {
  const plan = () => [S.ours(W, { order: 1 }), S.grace({ order: 2 })];
  await S.make(W, 'MK-FEA', plan(), { expiry: '2025-06-30' });
  assert.equal((await S.signOurs(W, 'MK-FEA')).status, 200); await S.theySign(h, W, 'MK-FEA');
  await S.make(W, 'MK-FEA-1', plan(), { parentId: 'MK-FEA', relation: 'amendment', expiry: '2031-06-30', name: 'Extension of MK-FEA',
    redlineText: 'EXTENSION\n\n1. The term of MK-FEA is extended to 30 June 2031.' });
  assert.equal((await S.signOurs(W, 'MK-FEA-1')).status, 200); await S.theySign(h, W, 'MK-FEA-1');
  const before = await W.admin.json('/api/stats');
  let [k, v] = await S.get(W.unrestricted, 'MK-FEA-1');
  assert.equal(k.status, 'Signed', '[control] the amendment is sealed');
  k.relation = 'side-letter';
  const r = await S.put(W.unrestricted, k, v);
  const after = await W.admin.json('/api/stats');
  [k] = await S.get(W.admin, 'MK-FEA-1');
  assert.ok(r.status !== 200 || k.relation === 'amendment',
    `the sealed amendment is now a "${k.relation}" (no trail line: ${!(k.audit || []).some(a => /side/i.test(String(a.detail || '')))}); `
    + `the agreement it extended to 2031 counts expired again — expired ${before.expired} → ${after.expired}`);
});
