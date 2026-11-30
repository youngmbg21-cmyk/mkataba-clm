/* DEEP CHECK ROUND 10 — Guest links and codes: shared steps for the round's proving tests (found 30 Nov 2026). */
const assert = require('node:assert/strict');
const S = require('./f1299-deep-check-r9-steps');
/* a workspace with mail, a contract, and a negotiation link to Grace while the link code is OFF */
async function codeWorld(id = 'MK-R10') {
  const { h, W } = await S.worldMail();
  await S.make(W, id, []);
  const m = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(m.status, 200, m.text);
  return { h, W, id, token: m.json.token };
}
async function codeOn(W) {
  const st = await W.admin.raw('/api/settings', { method: 'PUT', body: { approvalRules: [], linkCode: { on: true } } });
  assert.ok(st.status < 300, st.text.slice(0, 200));
}
/* somebody Grace forwarded the link to: no ticket */
const stranger = (h, token, path = '', opts) => h.client('fwd' + Math.random()).raw('/api/shares/' + token + path, opts);
module.exports = { ...S, codeWorld, codeOn, stranger };
