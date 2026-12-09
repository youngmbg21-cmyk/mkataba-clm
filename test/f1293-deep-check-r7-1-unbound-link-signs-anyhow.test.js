/* DEEP CHECK ROUND 7 — R7-1 (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-r7-1-unbound-link-signs-anyhow.test.js
   THE PROMISE: a signing link belongs to one signer on the stored route; it signs that signer's step, in their turn;
   "out of order is REFUSED, never refiled onto whichever row happens to be next"; a route change retires the links.
   THE FAULT: a signing link minted without a signer row — an address not on the route, or none (the resend
   reshareToLastRecipient and the phone's share sheet send no signerId; the dialog's signer pick is optional) — is
   bound to nothing. POST /api/shares/:token/respond asks the turn only `if (s.signer_id)`, so it signs while it is
   our signatory's turn, lands on no row and says nothing; and after the route names someone else it still signs —
   with no mail server, typing the new signer's address ticks THEIR row in another person's name. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1293-deep-check-r7-steps');
let h, W;
before(async () => { h = await S.startHati(); W = await S.seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R7-1a a signing link to an address not on the route does not sign before our signatory, whose step is first', async () => {
  const id = 'MK-R71A';
  await S.create(W, S.base(id, [{ ...S.ours(W), order: 1 }, { ...S.theirs, order: 2 }]));
  const l = await S.mint(W, id, { name: 'Grace Njeri', email: 'grace.home@example.net' });
  /* FIXED (R7-1): a link to an address the route does not carry is not made at all — said, with the way forward */
  assert.equal(l.status, 409, 'refused at the door: ' + l.text);
  assert.match(l.json.error, /not on the signing order/);
  const r = l.json.token ? await S.signOn(h, l.json.token, 'grace.home@example.net') : { status: 409 };
  const [c] = await S.get(W.admin, id);
  assert.notEqual(r.status, 200, `signed out of turn on a link bound to nobody: ${c.signatures.length} signature(s) stored, rows ${c.signerPlan.map(x => x.id + (x.signed ? ' signed' : ' open')).join(', ')}`);
});

test('R7-1b a signing link with no address signs no step but its own turn', async () => {
  const id = 'MK-R71B';
  await S.create(W, S.base(id, [{ ...S.ours(W), order: 1 }, { ...S.theirs, order: 2 }]));
  const l = await S.mint(W, id, { name: 'Grace Njeri' });
  const r = await S.signOn(h, l.json.token, 'grace@client.co.ke');
  assert.notEqual(r.status, 200, 'Grace signed before our signatory on a link bound to no row');
});

test('R7-1c a link sent to the old signer does not sign after the route names someone else', async () => {
  const id = 'MK-R71C';
  await S.create(W, S.base(id, [{ ...S.theirs, order: 1 }, { ...S.ours(W), order: 2 }]));
  const l = await S.mint(W, id, { name: 'Grace Njeri' });
  let [c, v] = await S.get(W.unrestricted, id);
  c.signerPlan = [{ id: 'cp9', party: 'counterparty', order: 1, name: 'Peter Mwangi', email: 'peter@client.co.ke', signed: false }, { ...S.ours(W), order: 2 }];
  assert.equal((await S.put(W.unrestricted, c, v)).status, 200, 'the route now names Peter');
  const r = await S.signOn(h, l.json.token, 'peter@client.co.ke', 'Grace Njeri');
  [c] = await S.get(W.admin, id);
  const peter = c.signerPlan.find(x => x.id === 'cp9');
  assert.notEqual(r.status, 200, `Grace's old link signed after the route changed; Peter's step ${peter.signed ? 'ticked by ' + peter.by : 'open'}`);
});
