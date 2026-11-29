/* DEEP CHECK ROUND 8 — R8-8 (found and FIXED 29 Nov 2026, "Deep Check: fix round 8"). Run: node --test test/f1294-deep-check-r8-8-upload-seal-not-the-file.test.js
   THE PROMISE: "HaTi seals" — an uploaded contract's seal binds the file that was signed (`content: 'file:'+fileHash`),
   and the executed copy mailed is that file.
   THE FAULT: the fingerprint the server seals an upload with is `upload.fileHash` as the PAGE wrote it, never measured
   against the file the server holds (upload.fileId). A save naming any fingerprint is sealed with it; Verify (which for an
   upload re-reads nothing) says "Seal valid", while the executed copy mailed is the stored file the seal never named. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { mkDocx, para } = require('./docxfix');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('R8-8 an upload is sealed with the fingerprint of the file the server holds', async () => {
  const dataUrl = 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,'
    + Buffer.from(mkDocx([para('SUPPLY'), para('1. Payment within thirty days.')].join(''))).toString('base64');
  const up = await W.unrestricted.json('/api/files', { method: 'POST', body: { name: 'supply.docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', dataUrl } });
  assert.ok(up.id, 'the file is on the server');
  const real = crypto.createHash('sha256').update(dataUrl, 'utf8').digest('hex');
  const id = 'MK-R88';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { source: 'upload', redlineText: '',
    upload: { fileId: up.id, fileName: 'supply.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      fileHash: 'f'.repeat(64), extractedText: 'SUPPLY 1. Payment within thirty days.' } });
  assert.equal((await S.signOurs(W, id)).status, 200);
  await S.theySign(h, W, id);
  const [c] = await S.get(W.admin, id);
  assert.equal(c.status, 'Signed', 'sealed when her signature landed');
  assert.equal(c.upload.fileHash, real, `sealed over a fingerprint the page wrote (${c.upload.fileHash.slice(0, 12)}…), not the stored file's (${real.slice(0, 12)}…)`);
});
