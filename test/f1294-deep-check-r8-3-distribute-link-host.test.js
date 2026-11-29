/* DEEP CHECK ROUND 8 — R8-3 (found and FIXED 29 Nov 2026, "Deep Check: fix round 8"). Run: node --test test/f1294-deep-check-r8-3-distribute-link-host.test.js
   THE PROMISE: a route never reads an address from the body (THE SERVER IS THE WALL); the executed copy's mail carries
   HaTi's own address, and the other side's mail their own link.
   THE FAULT: Send again (POST /api/contracts/:id/distribute) builds every mail's link from `appUrl` in the request
   body. Any editor sends Grace — at her real address, from HaTi, the executed contract attached — "Your copy of the
   signed contract: https://evil.example/#share=<her live token>", and our own people "Open it in HaTi: https://evil…". */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('R8-3 the executed copy\'s mail never links to a host the request names', async () => {
  const id = 'MK-R83';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  assert.equal((await S.signOurs(W, id)).status, 200);
  await S.theySign(h, W, id);
  const r = await W.unrestricted.raw('/api/contracts/' + id + '/distribute', { method: 'POST', body: {
    appUrl: 'https://evil.example/',
    recipients: [{ name: 'Grace Njeri', email: 'grace@client.co.ke', party: 'counterparty' },
      { name: 'Unrestricted Legal', email: 'everything@example.co.ke', party: 'internal' }] } });
  assert.equal(r.status, 200, r.text);
  const bad = S.outbox(h).filter(m => /evil\.example/.test(m.body || ''));
  assert.equal(bad.length, 0, 'mailed links to the host the request named:\n' + bad.map(m => m.to_addr + ': ' + (m.body.match(/https:\/\/evil\.example\S*/) || [''])[0]).join('\n'));
});

test('R8-3b the executed copy goes only to the people on the record, never to an address the request adds', async () => {
  const id = 'MK-R83';
  const r = await W.unrestricted.raw('/api/contracts/' + id + '/distribute', { method: 'POST', body: {
    recipients: [{ name: 'Our colleague', email: 'stranger@elsewhere.example', party: 'internal' }] } });
  const got = S.outbox(h).filter(m => m.to_addr === 'stranger@elsewhere.example');
  assert.equal(got.length, 0, `the executed copy of "${(got[0] || {}).subject}" went to an address on no signing step, no signature and no records mailbox (status ${r.status})`);
});
