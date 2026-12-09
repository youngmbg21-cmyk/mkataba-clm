/* DEEP CHECK ROUND 7 — fresh eyes (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-fe-r7-unbound-link-out-of-turn.test.js
   THE PROMISE: a signing link belongs to one signer row and signs only in that row's turn; out of order is refused.
   THE FAULT: a signing link whose address is not the route's (or that carries no address) is minted UNBOUND
   (POST /api/shares binds only on an exact address match), and an unbound link is asked no turn at all at respond:
   with our signatory first on the route, their signature is accepted and filed on the contract before ours. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { world, make, mint, signOn, ours, grace, get } = require('./f1293-deep-check-fe-r7-steps');
let h, W;
before(async () => { ({ h, W } = await world()); });
after(async () => { await h.stop(); });

for (const [label, recipient] of [['their private address', { name: 'Grace Njeri', email: 'grace.home@example.net' }], ['no address', { name: 'Grace Njeri' }]]) {
  test('fe-r7 unbound link (' + label + '): their signature before our signatory signs is refused', async () => {
    const id = 'MK-R7U' + (recipient.email ? 'A' : 'B');
    await make(W, id, [ours(W, { order: 1 }), grace({ order: 2 })]);
    const link = await mint(W, id, recipient);
    /* FIXED (R7-1): an address the route does not carry is refused at the door; no address binds Grace's step */
    if (recipient.email) assert.equal(link.status, 409, 'refused at the door: ' + link.text);
    else assert.equal(link.json.signerId, 'cp1', 'a link with no address belongs to the next step of theirs: ' + link.text);
    const r = link.json.token ? await signOn(h, link.json.token, recipient.email || 'grace@client.co.ke') : { status: 409 };
    const [c] = await get(W.admin, id);
    assert.notEqual(r.status, 200, 'out of turn (our signatory signs first) and yet accepted');
    assert.equal((c.signatures || []).length, 0, 'a signature was filed out of turn: ' + JSON.stringify(c.signatures.map(s => s.party + ':' + s.name)));
  });
}
