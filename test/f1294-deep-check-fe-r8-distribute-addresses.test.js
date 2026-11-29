/* DEEP CHECK ROUND 8 (fresh eyes) — found 29 Nov 2026, not fixed. Run: node --test test/f1294-deep-check-fe-r8-distribute-addresses.test.js
   THE PROMISE: THE SERVER IS THE WALL — "a route never reads an address from the body"; the executed copies go to the
   parties on the record, the other side gets their own link and never a way into our workspace.
   THE FAULT: Send again (POST /api/contracts/:id/distribute) mails whatever `recipients` the request lists — any
   address, labelled any SIDE. The side decides the door: the other side's signer, labelled 'internal' in the body, is
   sent our workspace's front door ("Open it in HaTi: <app>") instead of her own link, and, on a code-named deal, our
   people's real name of the deal (the code name is chosen by the same label). The page only ever sends the record's
   own list (distributionRecipients); the record knows which side Grace is on. (R8-3 is the link HOST from the body,
   R8-3b an address off the record; this is the SIDE of an address that is on it.) */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('FE-R8 Send again gives each person the door of their own side, as the record says it', async () => {
  const id = 'MK-FED';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  assert.equal((await S.signOurs(W, id)).status, 200);
  await S.theySign(h, W, id);
  await S.wait(600);
  const cn = await W.admin.raw('/api/contracts/' + id + '/code-name', { method: 'PUT', body: { code: 'Project Falcon', ids: [] } });
  assert.equal(cn.status, 200, cn.text);
  const b0 = S.outbox(h).length;
  const r0 = await W.admin.raw('/api/contracts/' + id + '/distribute', { method: 'POST', body: {
    recipients: [{ name: 'Grace Njeri', email: 'grace@client.co.ke', party: 'counterparty' }] } });
  const ctl = S.outbox(h).slice(b0).filter(m => m.to_addr === 'grace@client.co.ke');
  assert.ok(r0.status === 200 && ctl.length && !/Milk supply MK-FED|Open it in HaTi/.test(ctl[0].subject + ctl[0].body),
    '[control] labelled as the side she is on, she gets the code and her own door: ' + (ctl[0] || {}).subject);
  const before = S.outbox(h).length;
  const r = await W.admin.raw('/api/contracts/' + id + '/distribute', { method: 'POST', body: {
    recipients: [{ name: 'Grace Njeri', email: 'grace@client.co.ke', party: 'internal' }] } });
  const sent = S.outbox(h).slice(before);
  const graceDoor = sent.filter(m => m.to_addr === 'grace@client.co.ke' && /Open it in HaTi/.test(m.body || ''));
  const realName = sent.filter(m => m.to_addr === 'grace@client.co.ke' && /Milk supply MK-FED/.test((m.subject || '') + (m.body || '')));
  assert.ok(r.status !== 200 || (!graceDoor.length && !realName.length),
    `the other side's signer, labelled ours by the request, was sent our workspace's door (${graceDoor.map(m => (m.body.match(/Open it in HaTi:\n\S+/) || [''])[0]).join(' | ')}) `
    + `and the code-named deal's real name: "${(realName[0] || {}).subject}"`);
});
