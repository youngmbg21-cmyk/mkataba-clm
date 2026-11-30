/* DEEP CHECK ROUND 10 — R10-6 (found 30 Nov 2026). Run: node --test test/f1302-deep-check-r10-6-executed-copy-link-opens.test.js
   THE PROMISE: a link lands on what you came to do; the other side's executed-copy mail carries "the share link they
   have been reading the contract through all along, which now serves it executed".
   THE FAULT: that mail writes the link as `#share=<token>`, while every other link is `#share=t:<token>` — the one
   shape their page reads as a server link (portalEntry asks `startsWith('t:')`). Without it the page reads the token
   as a copy carried in the address, cannot decode it, and Grace's "Your copy of the signed contract" opens on nothing. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('R10-6 the page reads a server link only by its t: mark (the check can see the reader)', () => {
  const P = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'portal.js'), 'utf8');
  assert.match(P, /async function portalEntry\(encoded\)\{\s*if\(encoded\.startsWith\('t:'\)\)/);
});
test('R10-6 the executed copy\'s mail gives the other side a link their page can open', async () => {
  const id = 'MK-R106';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  assert.equal((await S.signOurs(W, id)).status, 200);
  await S.theySign(h, W, id);
  const r = await W.unrestricted.raw('/api/contracts/' + id + '/distribute', { method: 'POST', body: {} });
  assert.equal(r.status, 200, r.text);
  const mails = S.outbox(h).filter(m => m.to_addr === 'grace@client.co.ke' && /#share=/.test(m.body || ''));
  assert.ok(mails.length, 'Grace\'s executed copy carries her link: ' + S.outbox(h).map(m => m.to_addr + ' ' + m.subject).join(' | '));
  for (const m of mails) {
    const hash = (m.body.match(/#share=(\S+)/) || [])[1];
    assert.ok(hash.startsWith('t:'), 'the link "#share=' + hash + '" is read by her page as a copy in the address, and opens on nothing');
  }
});
