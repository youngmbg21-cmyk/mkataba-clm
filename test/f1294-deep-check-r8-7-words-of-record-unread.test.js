/* DEEP CHECK ROUND 8 — R8-7 (found and FIXED 29 Nov 2026, "Deep Check: fix round 8"). Run: node --test test/f1294-deep-check-r8-7-words-of-record-unread.test.js
   THE PROMISE: a contract filed on a signed copy whose words differ from the agreed ones (accepted by an admin, with a
   reason) has THAT copy as its document of record — `signedCopy.text`, "the signed copy is the document of record"
   (copilotRecordWording).
   THE FAULT: only the overnight reading and the duties read the words of record. Search (the FTS body,
   contractFullBody), Jambo's reading of the contract (copilotDetail, same body), Discover's reads and the paper on the
   Dossier (docBody → redlineDocBody) all read the AGREED words: search for the signed copy's "hundred and twenty"
   finds nothing, and Jambo answers "thirty days". */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { mkDocx, para } = require('./docxfix');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });
const AG = ['SUPPLY', '1. Nandi Dairy delivers milk.', '2. Payment within thirty days.'];
const docx = lines => Buffer.from(mkDocx(lines.map(l => para(l)).join(''))).toString('base64');

test('R8-7 the words of a signed copy that differ are the ones HaTi reads', async () => {
  const id = 'MK-R87';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { signRoute: 'outside', redlineText: AG.join('\n') });
  const hand = await W.admin.raw('/api/contracts/' + id + '/handover', { method: 'POST', body: { act: 'hand',
    how: { kind: 'email', at: S.iso().slice(0, 10) }, channel: 'download', to: { name: '', email: '' }, note: '', agreedHash: 'h',
    agreedWords: 12, version: 1, signatoryId: 'us1', file: { filename: id + '-agreed.docx', content: docx(AG) } } });
  assert.equal(hand.status, 200, hand.text);
  const SIGNED = AG.map(l => l.replace('thirty', 'one hundred and twenty'));
  const up = await W.admin.json('/api/files', { method: 'POST', body: { name: 'signed.docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    dataUrl: 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,' + docx(SIGNED) } });
  const boot = await W.admin.json('/api/bootstrap'); const me = boot.me || boot.user;
  let [c, v] = await S.get(W.admin, id);
  const at = S.iso();
  c.status = 'Signed';
  c.execution = { at, by: 'Amina Otieno', method: 'outside', offPlatform: true, via: 'paper', fileId: up.id };
  c.signedCopy = { at, file: { fileId: up.id, name: 'signed.docx' }, everyone: true, compare: { same: false },
    text: SIGNED.join('\n'), differs: { by: { id: (me.user || me).id, name: (me.user || me).name }, why: 'They changed the payment days; we accept.' } };
  const r = await S.put(W.admin, c, v);
  assert.equal(r.status, 200, 'filed by the admin with a reason: ' + r.text);
  [c] = await S.get(W.admin, id);
  assert.match(String(c.signedCopy.text), /hundred and twenty/, 'the words of record are the signed copy\'s');
  const s0 = await W.admin.json('/api/search?q=' + encodeURIComponent('Nandi Dairy delivers'));
  assert.ok((s0.hits || []).some(x => x.id === id), 'search finds the contract by its wording');
  const s = await W.admin.json('/api/search?q=' + encodeURIComponent('hundred twenty'));
  assert.ok((s.hits || []).some(x => x.id === id), 'search reads the agreed words, not the words of record: ' + JSON.stringify(s.hits));
});
