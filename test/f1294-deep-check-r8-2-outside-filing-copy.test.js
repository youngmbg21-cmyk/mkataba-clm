/* DEEP CHECK ROUND 8 — R8-2 (found and FIXED 29 Nov 2026, "Deep Check: fix round 8"). Run: node --test test/f1294-deep-check-r8-2-outside-filing-copy.test.js
   THE PROMISE: a contract signed outside HaTi is filed on its signed copy; the words of record are the signed copy's
   (or the agreed words where they match) — "HaTi seals", never the page.
   THE FAULT: the save that files the signed copy keeps the page's `execution` whole — an `execution.html` of any words,
   a hash and seal version of the page's own making. The Dossier draws a Signed record with an execution.html from that
   html (docBody → frozenDocBody), so the paper of record reads 180 days where the agreed and signed files say thirty. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { mkDocx, para } = require('./docxfix');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });
const AG = ['SUPPLY', '1. Nandi Dairy delivers milk.', '2. Payment within thirty days.'];

test('R8-2 filing a copy signed elsewhere keeps no frozen copy or seal the page wrote', async () => {
  const id = 'MK-R82';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { signRoute: 'outside', redlineText: AG.join('\n') });
  const hand = await W.unrestricted.raw('/api/contracts/' + id + '/handover', { method: 'POST', body: { act: 'hand',
    how: { kind: 'email', at: S.iso().slice(0, 10) }, channel: 'download', to: { name: '', email: '' }, note: '', agreedHash: 'h',
    agreedWords: 12, version: 1, signatoryId: 'us1', file: { filename: id + '-agreed.docx', content: Buffer.from(mkDocx(AG.map(l => para(l)).join(''))).toString('base64') } } });
  assert.equal(hand.status, 200, hand.text);
  let [c, v] = await S.get(W.unrestricted, id);
  const fid = c.handover.file.fileId;
  const at = S.iso();
  c.status = 'Signed';
  c.execution = { at, by: 'Unrestricted Legal', method: 'outside', offPlatform: true, via: 'paper', fileId: fid,
    html: '<p>SUPPLY 1. Nandi Dairy delivers milk. 2. Payment within ONE HUNDRED AND EIGHTY days.</p>', textHash: 'made-up' };
  c.hash = 'made-up-seal'; c.sealVersion = 3;
  c.signedCopy = { at, file: { fileId: fid, name: 'signed.docx' }, everyone: true, compare: { same: true } };
  const r = await S.put(W.unrestricted, c, v);
  assert.equal(r.status, 200, 'the signed copy (the very file handed over) is filed: ' + r.text);
  [c] = await S.get(W.admin, id);
  assert.ok(!/HUNDRED AND EIGHTY/.test(String((c.execution || {}).html || '')),
    `the paper of record is the page's html: "${(c.execution || {}).html}"`);
  assert.notEqual(c.hash, 'made-up-seal', 'the seal is the page\'s own string');
});
