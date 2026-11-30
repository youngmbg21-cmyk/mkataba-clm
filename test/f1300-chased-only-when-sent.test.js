/* f1300 — A DUTY IS "CHASED" ONLY WHEN THE CHASE EMAIL REALLY LEAVES (owner's ruling, 30 Nov 2026, Deep Check round 9's
   open question, "use your recommendations"; replaces 29 Aug 2026's "the record is written whatever the mail does").
   The chase route stamps chasedAt/chasedBy (and chaseMailedAt) once the provider took the mail and writes "Chased" in
   History; a refused chase, or one with no address, is said in History as NOT sent and leaves the duty unchased.
   Red at the parent: the route never stamped chasedAt and wrote no line for a refused or address-less chase. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1299-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });
const duty = { id: 'ob-cert', desc: 'Deliver the insurance certificate', due: '2026-01-15', party: 'theirs', status: 'open' };
const chase = id => W.unrestricted.raw('/api/contracts/' + id + '/chase', { method: 'POST', body: { obligationId: 'ob-cert' } });
const dutyOf = async id => (await S.get(W.admin, id))[0].obligations.find(o => o.id === 'ob-cert');
const lines = async id => (await S.trail(W, id)).filter(a => a && a.action === 'Obligation').map(a => a.detail);

test('f1300 (1) a chase the provider took marks the duty Chased, by the person who pressed, and says it in History', async () => {
  const id = 'MK-F1300A';
  await S.make(W, id, [], { counterpartyEmail: 'grace@client.co.ke', obligations: [duty] });
  h.mail.setMode('ok');
  const r = await chase(id);
  assert.equal(r.status, 200, r.text); assert.equal(r.json.emailSent, true);
  const o = await dutyOf(id);
  assert.ok(o.chasedAt, 'the duty is marked Chased on the server');
  assert.equal(o.chasedBy, 'Unrestricted Legal');
  assert.ok((await lines(id)).some(l => /^Chased: Deliver the insurance certificate — emailed to grace@client\.co\.ke/.test(l)));
});

test('f1300 (2) a refused chase leaves the duty unchased and says in History that it did not go', async () => {
  const id = 'MK-F1300B';
  await S.make(W, id, [], { counterpartyEmail: 'grace@client.co.ke', obligations: [duty] });
  h.mail.setMode('refuse');
  const r = await chase(id);
  h.mail.setMode('ok');
  assert.equal(r.json.emailSent, false);
  const o = await dutyOf(id);
  assert.ok(!o.chasedAt, 'not marked Chased');
  assert.ok((await lines(id)).some(l => /^Chase NOT sent: Deliver the insurance certificate — /.test(l)), 'History says it did not go');
  assert.ok(r.json.trailLine, 'the page is handed the same line');
});

test('f1300 (3) a chase with no address on file is said in History, the duty unchased', async () => {
  const id = 'MK-F1300C';
  await S.make(W, id, [], { obligations: [duty] });
  const r = await chase(id);
  assert.equal(r.json.reason, 'no-address');
  assert.ok(!(await dutyOf(id)).chasedAt);
  assert.ok((await lines(id)).some(l => /Chase NOT sent: .* no email address on file/.test(l)));
});
