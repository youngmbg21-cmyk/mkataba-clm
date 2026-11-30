/* DEEP CHECK ROUND 10 (fresh eyes) — Guest links and codes: shared steps for the round's proving tests (found 30 Nov 2026). */
const assert = require('node:assert/strict');
const S = require('./f1299-deep-check-r9-steps');
/* a workspace with mail, the link code switched on, one negotiation contract and one link addressed to Grace */
async function codeWorld(id = 'MK-R10') {
  const { h, W } = await S.worldMail();
  const st = await W.admin.raw('/api/settings', { method: 'PUT', body: { approvalRules: [], linkCode: { on: true } } });
  assert.ok(st.status < 300, 'the code is switched on: ' + st.text.slice(0, 200));
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  return { h, W };
}
async function namedLink(W, id, purpose = 'negotiate', who = { name: 'Grace Njeri', email: 'grace@client.co.ke' }, extra = {}) {
  const m = await S.mint(W, id, who, purpose, { channel: 'link', durable: true, ...extra });
  assert.equal(m.status, 200, 'the link is made: ' + m.text.slice(0, 200));
  return m.json.token;
}
/* someone the link was forwarded to: no ticket, a fresh browser */
const stranger = h => h.client('forwarded' + Math.random());
async function doorShut(h, token) {
  const r = await stranger(h).raw('/api/shares/' + token);
  assert.equal(r.status, 401, 'the door itself asks for the code (the check can see it): ' + r.text.slice(0, 200));
}
module.exports = { ...S, codeWorld, namedLink, stranger, doorShut };
