/* DEEP CHECK ROUND 8 (fresh eyes) — found 29 Nov 2026, not fixed. Run: node --test test/f1294-deep-check-fe-r8-negotiated-upload-seal.test.js
   THE PROMISE: "HaTi seals" and the frozen copy is THE AGREED WORDS; the executed copies that go to every party carry
   the sealed copy (D4; the nine flow rules, 8). MAP-HISTORY says of an edited upload: "This edited text is what
   versions, Compare and the seal operate on".
   THE FAULT: an upload (their paper) that was negotiated — its agreed wording stored as redlineText, different from the
   file — is sealed on the ORIGINAL FILE's hash only (srvSealString: c.source==='upload' → 'file:'+fileHash; srvSealNow
   and sealPrepOf freeze no copy for an upload), and the executed mail attaches the original uploaded file
   (executedAttachment's upload branch). So every party is sent, as "your copy of the fully executed contract", the
   paper BEFORE the negotiation — sixty days where the parties agreed and signed thirty — and the seal binds nothing of
   the agreed words. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('FE-R8 a negotiated upload seals and sends the agreed words, not the file as it arrived', async () => {
  const id = 'MK-FEU';
  const ORIGINAL = 'SUPPLY\n\n1. Nandi Dairy delivers milk.\n\n2. Payment within sixty days.';
  const dataUrl = 'data:text/plain;base64,' + Buffer.from(ORIGINAL).toString('base64');
  const up = await W.admin.json('/api/files', { method: 'POST', body: { name: 'nandi-paper.txt', mime: 'text/plain', dataUrl } });
  assert.ok(up && up.id, 'file stored: ' + JSON.stringify(up));
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { source: 'upload',
    upload: { fileId: up.id, fileHash: S.sha(dataUrl), fileName: 'nandi-paper.txt', mime: 'text/plain' },
    redlineText: S.WORDS /* the agreed wording: thirty days */ });
  assert.equal((await S.signOurs(W, id)).status, 200);
  await S.theySign(h, W, id);
  await S.wait(800);
  const [c] = await S.get(W.admin, id);
  assert.equal(c.status, 'Signed', 'sealed when her signature landed');
  const mail = S.outbox(h).filter(m => /Fully executed/.test(m.subject || '') && m.to_addr === 'grace@client.co.ke');
  assert.ok(mail.length, 'an executed copy went to Grace');
  const frozen = String((c.execution && c.execution.html) || '');
  assert.ok(/thirty/.test(frozen) && !/nandi-paper\.txt/.test(mail[0].body),
    `the seal freezes no copy of the agreed words (execution.html: ${JSON.stringify(frozen.slice(0, 60))}; seal content = the original file) `
    + `and Grace's "copy of the fully executed contract" is the file as it arrived: ${(mail[0].body.match(/attached to this email \([^)]*\)/) || [''])[0]}`);
});
