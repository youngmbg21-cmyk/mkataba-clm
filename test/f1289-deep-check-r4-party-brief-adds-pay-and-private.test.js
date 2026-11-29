/* DEEP CHECK ROUND 4 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-r4-party-brief-adds-pay-and-private.test.js
   THE PROMISES: PAY IS NOT DEAL VALUE — a salary adds to no total (fxIsPay, fxCounted); a private stream's money is
   added to no shared total (Deep Check R2-8: the Parties list's "On paper", cunMoney, reads fxCounted for that).
   THE FAULT: Discover's party brief (POST /api/ai/party-brief → partyFactsFor) sums `f.value` per currency over the
   party's live agreements with no fxCounted: an employee's salary reaches Jambo as the "value" we have with them,
   and a private stream's deals are added into the party's figure the Parties list leaves them out of. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
const facts = () => { const c = h.ai.calls[h.ai.calls.length - 1]; const p = String(((c.body.messages || [])[0] || {}).content || '');
  try { return JSON.parse(p.split('FACTS:\n')[1].split('\n\n')[0]); } catch (_) { const m = p.match(/"value":(\{[^}]*\}|null)/); return { value: m ? JSON.parse(m[1]) : undefined, raw: p.slice(0, 400) }; } };
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  const c = await W.admin.json('/api/contracts/MK-A2');
  c.metadata = { ...c.metadata, category: 'employment' };
  await W.admin.json('/api/contracts/MK-A2', { method: 'PUT', body: { contract: c, baseVersion: c._v } });
});
after(async () => { await h.stop(); });

test('an employee\'s pay is not handed to Jambo as the value we have with them', async () => {
  const r = await W.admin.raw('/api/ai/party-brief', { method: 'POST', body: { name: 'Nandi Dairy', force: true } });
  assert.equal(r.status, 200, r.text.slice(0, 200));
  const F = facts();
  assert.ok(!(F.value && F.value.KES === 36000000), 'the salary was summed as deal value: ' + JSON.stringify(F.value));
});
test('a private stream\'s deals are not added into the party\'s figure', async () => {
  const p = await W.admin.raw('/api/private-streams/sales', { method: 'PUT', body: { on: true, ids: [String(W.users.unrestricted.id)] } });
  assert.equal(p.status, 200, p.text.slice(0, 200));
  const r = await W.unrestricted.raw('/api/ai/party-brief', { method: 'POST', body: { name: 'Naivas Supermarkets', force: true } });
  assert.equal(r.status, 200, r.text.slice(0, 200));
  const F = facts();
  assert.ok(!(F.value && F.value.KES > 0), 'the private stream\'s money was added: ' + JSON.stringify(F.value));
});
