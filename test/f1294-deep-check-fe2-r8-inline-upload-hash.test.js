/* DEEP CHECK ROUND 8 (second fresh eyes) — found 29 Nov 2026, not fixed.
   THE PROMISE (R8-8): an upload sealed as its file binds the fingerprint of the file this server holds, measured at the
   seal — never the `upload.fileHash` a page wrote.
   THE FAULT: the measuring reads only `upload.fileId`. An upload whose bytes ride on the record itself (`upload.dataUrl`,
   the older inline form the PUT still keeps — and the one executedAttachment mails from first) is sealed with whatever
   fingerprint the page wrote: the executed mail attaches the inline file, the seal names another, Verify says valid. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('FE2-R8 an inline upload is sealed with the fingerprint of the bytes stored on it', async () => {
  const dataUrl = 'data:application/pdf;base64,' + Buffer.from('%PDF-1.4 SUPPLY. 1. Payment within thirty days.').toString('base64');
  const real = crypto.createHash('sha256').update(dataUrl, 'utf8').digest('hex');
  const id = 'MK-FE2-INL';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { source: 'upload', redlineText: '',
    upload: { dataUrl, fileName: 'supply.pdf', mime: 'application/pdf', fileHash: 'f'.repeat(64), extractedText: 'SUPPLY 1. Payment within thirty days.' } });
  assert.equal((await S.signOurs(W, id)).status, 200);
  await S.theySign(h, W, id);
  const [c] = await S.get(W.admin, id);
  assert.equal(c.status, 'Signed', 'sealed when her signature landed');
  assert.equal(c.upload.fileHash, real, `sealed over a fingerprint the page wrote (${String(c.upload.fileHash).slice(0, 12)}…), not the stored bytes' (${real.slice(0, 12)}…)`);
});
