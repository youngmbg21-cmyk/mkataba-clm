/* FRESH EYES ON THE R7 FIXES (29 Nov 2026). Run: node --test test/f1293-deep-check-fe2-r7-second-address-takes-the-link.test.js
   THE PROMISE (R7-1): every signing link belongs to one counterparty step; a step with no address of its own is reached
   at the typed one.
   THE HOLE: an UNBOUND mint is now bound to "the next counterparty step" — and a bound mint REFRESHES that step's live
   link in place (one signer, one link), rewriting its recipient address. So when Grace's step carries no address, the
   send screen's extra recipient (shareSendExtras posts each extra person, purpose sign, no signer) or any second
   address is handed GRACE'S OWN TOKEN, and her link's address (where the one-time code goes) becomes theirs. Before
   the fix the extra person got a link of their own. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, mint, ours, grace } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });

test('fe2-r7 a second address does not take over the link sent to Grace', async () => {
  const id = 'MK-FE2SA';
  await make(W, id, [grace({ order: 1, email: '' }), ours(W, { order: 2 })]);
  const a = await mint(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(a.status, 200, a.text);
  const b = await mint(W, id, { name: 'Bob Otieno', email: 'bob@client.co.ke' });
  const list = await W.unrestricted.json('/api/contracts/' + id + '/shares');
  const rows = Array.isArray(list) ? list : (list.shares || list.rows || []);
  const hers = rows.find(s => s && (s.token === a.json.token));
  assert.ok(!(b.status === 200 && b.json.token === a.json.token),
    `Bob's send was handed Grace's own signing link; it now goes to ${hers && (hers.recipientEmail || hers.recipient_email)}`);
});
