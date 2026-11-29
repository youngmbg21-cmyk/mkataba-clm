/* DEEP CHECK ROUND 7 — fresh eyes (found 29 Nov 2026, NOT fixed). Run: node --test test/deep-check/fe-r7-signed-copy-claimed-same.test.js
   THE PROMISE: a signed copy whose words differ from the agreed ones is filed only by the approver or an admin,
   with a reason.
   THE FAULT: the server takes the page's word for it — `signedCopy.compare.same === true` skips the whole check —
   so an editor files a copy whose own text (signedCopy.text, stored) reads 120 days where the agreed paper says
   thirty, simply by saying "same". */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, ours, grace, get, put, iso } = require('./fe-r7-steps');
const { mkDocx, para } = require('../docxfix');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });
const AG = ['SUPPLY', '1. Nandi Dairy delivers milk.', '2. Payment within thirty days.'];

test('fe-r7 a signed copy with different words is not filed by an editor who says "same"', async () => {
  const id = 'MK-R7C';
  await make(W, id, [ours(W, { order: 1 }), grace({ order: 2 })], { signRoute: 'outside', redlineText: AG.join('\n') });
  const hand = await W.unrestricted.raw('/api/contracts/' + id + '/handover', { method: 'POST', body: { act: 'hand',
    how: { kind: 'email', at: iso().slice(0, 10) }, channel: 'download', to: { name: '', email: '' }, note: '', agreedHash: 'h',
    agreedWords: 12, version: 1, signatoryId: 'us1', file: { filename: id + '-agreed.docx', content: Buffer.from(mkDocx(AG.map(l => para(l)).join(''))).toString('base64') } } });
  assert.equal(hand.status, 200, 'handed over: ' + hand.text);
  let [c, v] = await get(W.unrestricted, id);
  const fid = c.handover && c.handover.file && c.handover.file.fileId;
  assert.ok(fid, 'the handed-over file is on the server');
  const at = iso();
  c.status = 'Signed';
  c.execution = { at, by: 'Unrestricted Legal', method: 'outside', offPlatform: true, via: 'paper', fileId: fid };
  c.signedCopy = { at, file: { fileId: fid, name: 'signed.docx' }, everyone: true, compare: { same: true },
    text: 'SUPPLY 1. Nandi Dairy delivers milk. 2. Payment within ONE HUNDRED AND TWENTY days.' };
  const r = await put(W.unrestricted, c, v);
  [c] = await get(W.admin, id);
  assert.equal(r.status, 403, `filed by an editor (status now ${c.status}, its text: ${c.signedCopy && c.signedCopy.text})`);
});
