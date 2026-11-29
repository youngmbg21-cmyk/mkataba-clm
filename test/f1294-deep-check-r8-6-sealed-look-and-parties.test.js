/* DEEP CHECK ROUND 8 — R8-6 (found and FIXED 29 Nov 2026, "Deep Check: fix round 8"). Run: node --test test/f1294-deep-check-r8-6-sealed-look-and-parties.test.js
   THE PROMISE: an executed record is frozen — "Anything that alters WHAT WAS SIGNED is rejected" — and "Sealed = frozen.
   The snapshot on the record is the whole answer" (resolveDocBranding): the executed paper never changes its face.
   THE FAULT: two things the executed paper prints beside its sealed words are on no frozen list. Its look (c.branding:
   the company name, address and footer words the executed copy's header and footer print — executedAttachmentHtml,
   docDesignHeaderHtml/FooterHtml) and, on a contract with more than one other party, the list of parties the paper's
   head reads "Between A, B and C" from (docPaperHeadHtml → contractParties). Any editor's save rewrites both on a
   sealed contract. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W, id = 'MK-R86';
before(async () => {
  ({ h, W } = await S.world());
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], {
    parties: [{ id: 'p-us', side: 'ours', name: 'Highland Corporate Ltd' }, { id: 'p-1', side: 'theirs', name: 'Nandi Dairy' }, { id: 'p-2', side: 'theirs', name: 'Rift Valley Milk' }] });
  assert.equal((await S.signOurs(W, id)).status, 200);
  await S.theySign(h, W, id);
});
after(async () => { await h.stop(); });

test('R8-6 a sealed contract\'s look is not rewritten by a save', async () => {
  let [c, v] = await S.get(W.unrestricted, id);
  assert.equal(c.status, 'Signed');
  const was = JSON.stringify(c.branding || null);
  c.branding = { designId: 'classic-letterhead', companyName: 'Someone Else Ltd', footerText: 'THIS AGREEMENT IS VOID' };
  const r = await S.put(W.unrestricted, c, v);
  [c] = await S.get(W.admin, id);
  assert.ok(r.status !== 200 || JSON.stringify(c.branding || null) === was, 'the sealed paper now wears: ' + JSON.stringify(c.branding));
});

test('R8-6b a sealed contract\'s parties are not rewritten by a save', async () => {
  let [c, v] = await S.get(W.unrestricted, id);
  const was = JSON.stringify(c.parties || null);
  c.parties = c.parties.map(p => p.id === 'p-2' ? { ...p, name: 'Somebody Who Never Signed Ltd' } : p);
  const r = await S.put(W.unrestricted, c, v);
  [c] = await S.get(W.admin, id);
  assert.ok(r.status !== 200 || JSON.stringify(c.parties || null) === was, 'the sealed paper is now between: ' + JSON.stringify((c.parties || []).map(p => p.name)));
});
