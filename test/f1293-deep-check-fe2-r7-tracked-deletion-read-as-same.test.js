/* FRESH EYES ON THE R7 FIXES (29 Nov 2026). Run: node --test test/f1293-deep-check-fe2-r7-tracked-deletion-read-as-same.test.js
   THE PROMISE (R7-6): the server reads both Word files itself; a signed copy whose words differ is filed only with the
   approver's or an admin's yes, and the page's text is never the words of record unless it is the file's own.
   THE HOLE: the server's reader (tplXmlText) strips every tag and keeps the words inside <w:delText> — a passage
   struck out with Track Changes on reads as still there. Their copy deletes clause 1; the server reads "same",
   OVERWRITES the page's honest "differs" with same:true, drops the text, and an editor files it with no approver. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1293-deep-check-r7-steps');
const { mkDocx, para } = require('./docxfix');
let h, W;
before(async () => { h = await S.startHati(); W = await S.seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('fe2-r7 a clause struck out with tracked changes is not read as the agreed words', async () => {
  const id = 'MK-FE2TD';
  await S.create(W, S.base(id, [{ ...S.ours(W), order: 1 }, { ...S.theirs, order: 2 }], { signRoute: 'outside' }));
  assert.equal((await S.handOver(W, id)).status, 200);
  const struck = `<w:p><w:del w:id="1" w:author="Grace"><w:r><w:delText xml:space="preserve">${S.WORDS[1]}</w:delText></w:r></w:del></w:p>`;
  const bytes = mkDocx(para(S.WORDS[0]) + struck + para(S.WORDS[2]));
  const up = await W.unrestricted.json('/api/files', { method: 'POST', body: { name: 'signed.docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    dataUrl: 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,' + Buffer.from(bytes).toString('base64') } });
  assert.ok(up.id);
  const [c, v] = await S.get(W.unrestricted, id);
  const at = new Date().toISOString();
  c.status = 'Signed';
  c.execution = { at, by: 'Unrestricted Legal', method: 'outside', offPlatform: true, via: 'paper', fileId: up.id };
  /* the page read the copy honestly: clause 1 is gone, so it says the words differ, and no approver has said yes */
  c.signedCopy = { at, file: { fileId: up.id, name: 'signed.docx' }, everyone: true, compare: { same: false },
    text: [S.WORDS[0], S.WORDS[2]].join('\n') };
  const r = await S.put(W.unrestricted, c, v);
  const [s] = await S.get(W.admin, id);
  assert.notEqual(r.status, 200, `filed by an editor with no approver: stored compare ${JSON.stringify((s.signedCopy || {}).compare)}, text of record ${JSON.stringify((s.signedCopy || {}).text)}`);
});
