/* DEEP CHECK ROUND 8 (fresh eyes) — found 29 Nov 2026, not fixed. Run: node --test test/f1294-deep-check-fe-r8-page-seal-stands.test.js
   THE PROMISE: "HaTi seals" (owner, 8 Oct 2026) — the seal, the frozen copy and the 'Signed' status are the server's;
   a browser no longer seals. Where the server cannot draw the copy yet, the record says "Seal waiting" and is sealed
   later (srvSealAfterTheirSignature, runSealCatchUp).
   THE FAULT: on a paper drawn from the record (a built-in template, no stored wording) the save that carries the last
   signature with NO prep is not sealed by the server (nothing to draw) — and the save's own status 'Signed', its own
   `hash` and its own `execution` (any html, no textHash, so it is not even taken as a prep) are stored as they came.
   The record is executed for good on a seal and a frozen copy the page made up; the overnight catch-up never looks
   at it again (it reads only records not Signed) and no executed copy is ever sent. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('FE-R8 a save cannot make a record Signed on a seal and frozen copy of its own making', async () => {
  const id = 'MK-FEP';
  await S.make(W, id, [S.grace({ order: 1 }), S.ours(W, { order: 2 })], { redlineText: '', template: 'ND', fields: { term: '2' } });
  await S.theySign(h, W, id);
  const at = S.iso();
  const r = await S.signOurs(W, id, { status: 'Signed', hash: 'made-by-the-page', sealVersion: 2, signedAt: at,
    execution: { at, by: 'Unrestricted Legal', method: 'session-authenticated', html: '<p>THIS AGREEMENT IS VOID AND NOBODY OWES ANYTHING.</p>' } });
  const [c] = await S.get(W.admin, id);
  assert.ok(r.status !== 200 || !(c.status === 'Signed' && c.hash === 'made-by-the-page'),
    `stored as executed on the page's own seal: status ${c.status}, hash ${c.hash}, sealed copy ${JSON.stringify(String((c.execution || {}).html || '').slice(0, 60))}, sealedBy ${(c.execution || {}).sealedBy}`);
});
