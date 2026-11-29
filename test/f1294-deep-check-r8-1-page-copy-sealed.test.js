/* DEEP CHECK ROUND 8 — R8-1 (found and FIXED 29 Nov 2026, "Deep Check: fix round 8"). Run: node --test test/f1294-deep-check-r8-1-page-copy-sealed.test.js
   THE PROMISE: the sealed copy is the words that were agreed and signed — "HaTi seals" (D4), and a signature is a
   claim about a specific document.
   THE FAULT: the frozen copy the server seals from is the one the PAGE sends (`sealPrep.html`), stamped by the server
   with the fingerprint of the stored wording but never compared with it. A save that signs for our side carries a copy
   saying 180 days while the stored wording (what Grace reads and signs) says thirty; her signature seals the 180-day copy
   — it is what the Dossier shows, what the executed email attaches, and what Verify says is untouched. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('R8-1 the sealed copy is the agreed words, never a copy the page sent', async () => {
  const id = 'MK-R81';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  const FORGED = '<p>SUPPLY 1. Nandi Dairy delivers milk. 2. Payment within ONE HUNDRED AND EIGHTY days.</p>';
  const r = await S.signOurs(W, id, { sealPrep: { html: FORGED, format: 'text', hashMode: 'text', textHash: S.sha('x') } });
  assert.equal(r.status, 200, r.text);
  await S.theySign(h, W, id);
  const [c] = await S.get(W.admin, id);
  assert.equal(c.status, 'Signed', 'sealed when her signature landed');
  assert.ok(/thirty/.test(c.redlineText), 'the stored wording (what she signed) says thirty');
  assert.ok(!/HUNDRED AND EIGHTY/.test(String(c.execution && c.execution.html)),
    `sealed the page's copy: "${String(c.execution && c.execution.html).slice(0, 120)}"`);
});
