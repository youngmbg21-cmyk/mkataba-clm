/* DEEP CHECK ROUND 7 — R7-6 (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-r7-6-signed-copy-said-same.test.js
   THE PROMISE: a signed copy whose words differ from the agreed ones is filed only by the approver or an admin, with a
   reason; the signed copy's words become the words of record (signedCopy.text, read by the duties and the overnight
   reading).
   THE FAULT: the server takes the BROWSER's comparison (signedCopy.compare.same) and the browser's text. An editor
   files a signed copy whose file says 120 days by sending compare {same:true}: no approver, no reason, and the record
   now reads whatever text was sent. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1293-deep-check-r7-steps');
let h, W;
before(async () => { h = await S.startHati(); W = await S.seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R7-6 a signed copy whose words differ is not filed by an editor saying "same"', async () => {
  const id = 'MK-R76';
  await S.create(W, S.base(id, [{ ...S.ours(W), order: 1 }, { ...S.theirs, order: 2 }], { signRoute: 'outside' }));
  assert.equal((await S.handOver(W, id)).status, 200);
  const SIGNED = S.WORDS.map(l => l.replace('thirty', 'one hundred and twenty'));
  const up = await W.unrestricted.json('/api/files', { method: 'POST', body: { name: 'signed.docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    dataUrl: 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,' + S.docx(SIGNED) } });
  assert.ok(up.id, 'their signed copy is on the server');
  const [c, v] = await S.get(W.unrestricted, id);
  const at = new Date().toISOString();
  c.status = 'Signed';
  c.execution = { at, by: 'Unrestricted Legal', method: 'outside', offPlatform: true, via: 'paper', fileId: up.id };
  c.signedCopy = { at, file: { fileId: up.id, name: 'signed.docx' }, everyone: true, compare: { same: true }, text: SIGNED.join('\n') };
  const r = await S.put(W.unrestricted, c, v);
  const [s] = await S.get(W.admin, id);
  assert.notEqual(r.status, 200, `filed as "${s.status}" with the words of record now reading "${String((s.signedCopy || {}).text || '').slice(-50)}", no approver, no reason`);
});
