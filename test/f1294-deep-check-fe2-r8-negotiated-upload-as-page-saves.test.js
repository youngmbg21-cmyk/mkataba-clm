/* DEEP CHECK ROUND 8 (second fresh eyes) — found 29 Nov 2026, not fixed.
   THE PROMISE (R8-9, owner's ruling): a negotiated upload seals its AGREED words (execution.sealsWords) and the executed
   mail attaches that sealed copy, not the file as it arrived.
   THE FAULT: the fix tells a negotiated upload by its stored words differing from `upload.extractedText`
   (srvUploadSealsWords) — but the page rewrites extractedText to the agreed words on every accepted change and every
   fill-in (negoCommitBody: `c.upload.extractedText = text`), so for an upload negotiated through HaTi the two always
   agree. Saved as the page saves it, the negotiated upload is sealed as the ORIGINAL FILE again and every party is mailed
   the paper before the negotiation (sixty days) as their executed copy — the R8-9 fault, back on the real path. The
   round's own test passed only because its record carried no extractedText. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('FE2-R8 an upload negotiated through the page seals and sends the agreed words', async () => {
  const id = 'MK-FE2-NU';
  const ORIGINAL = 'SUPPLY\n\n1. Nandi Dairy delivers milk.\n\n2. Payment within sixty days.';
  const dataUrl = 'data:text/plain;base64,' + Buffer.from(ORIGINAL).toString('base64');
  const up = await W.admin.json('/api/files', { method: 'POST', body: { name: 'nandi-paper.txt', mime: 'text/plain', dataUrl } });
  assert.ok(up && up.id, 'file stored');
  /* as negoCommitBody leaves it after the accepted change: the stored words AND extractedText both say thirty */
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { source: 'upload',
    upload: { fileId: up.id, fileHash: S.sha(dataUrl), fileName: 'nandi-paper.txt', mime: 'text/plain', extractedText: S.WORDS, textChars: S.WORDS.length },
    redlineText: S.WORDS });
  assert.equal((await S.signOurs(W, id)).status, 200);
  await S.theySign(h, W, id);
  await S.wait(800);
  const [c] = await S.get(W.admin, id);
  assert.equal(c.status, 'Signed', 'sealed when her signature landed');
  const mail = S.outbox(h).filter(m => /Fully executed/.test(m.subject || '') && m.to_addr === 'grace@client.co.ke');
  assert.ok(mail.length, 'an executed copy went to Grace');
  const ex = c.execution || {};
  assert.ok(ex.sealsWords === true && /thirty/.test(String(ex.html || '')) && !/nandi-paper\.txt/.test(mail[0].body),
    `sealed as the file as it arrived (sealsWords ${ex.sealsWords}, frozen copy ${JSON.stringify(String(ex.html || '').slice(0, 40))}); `
    + `Grace's executed copy: ${(mail[0].body.match(/attached to this email \([^)]*\)/) || [''])[0]}`);
});
