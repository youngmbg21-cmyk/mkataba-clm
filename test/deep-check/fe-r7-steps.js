/* DEEP CHECK ROUND 7 (fresh eyes) — shared steps for the round's proving tests (found 29 Nov 2026). */
const assert = require('node:assert/strict');
const { startHati, seedWorkspace, get, put } = require('../f1292-deep-check-r6-steps');
const iso = () => new Date().toISOString();
const base = (id, plan, over = {}) => ({ id, name: 'Milk supply ' + id, counterparty: 'Nandi Dairy', folder: 'proc', status: 'Under Review',
  value: 600000, valueType: 'standard', template: null, redlineText: 'SUPPLY\n\n1. Nandi Dairy delivers milk.\n\n2. Payment within thirty days.',
  format: 'text', fields: {}, metadata: { currency: 'KES' }, audit: [], signatures: [], rounds: [], obligations: [], signerPlan: plan, ...over });
const ours = (W, over = {}) => ({ id: 'us1', party: 'internal', memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false, ...over });
const grace = (over = {}) => ({ id: 'cp1', party: 'counterparty', name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false, ...over });
const peter = (over = {}) => ({ id: 'cp2', party: 'counterparty', name: 'Peter Mwangi', email: 'peter@client.co.ke', signed: false, ...over });
async function world() { const h = await startHati(); const W = await seedWorkspace(h, { approvalRules: [] }); return { h, W }; }
async function make(W, id, plan, over) {
  const r = await W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: base(id, plan, over), baseVersion: 0 } });
  assert.equal(r.status, 200, 'the contract is stored: ' + r.text);
}
/* a link, minted the way the share dialog mints one (purpose null = no purpose stated) */
const mint = (W, id, recipient, purpose = 'sign', extra = {}) => W.unrestricted.raw('/api/shares', { method: 'POST', body: {
  payload: { kind: 'hati-share', ...(purpose ? { purpose, purposeChosen: purpose } : {}), contract: { id, name: 'x' } },
  recipient, channel: 'link', ...(purpose ? { purpose } : {}), ...extra } });
/* their signature down the link (the test server has no mail provider: unverified, address in the body) */
const signOn = (h, token, email = 'grace@client.co.ke', name = 'Grace Njeri') => h.client('them' + Math.random()).raw('/api/shares/' + token + '/respond', {
  method: 'POST', body: { kind: 'hati-response', action: 'sign', name, email, signature: { type: 'type', value: name } } });
const ourSig = (name, email) => ({ party: 'internal', name, email, at: iso(), method: 'session-authenticated', form: 'typed' });
module.exports = { world, make, mint, signOn, ourSig, ours, grace, peter, get, put, iso };
