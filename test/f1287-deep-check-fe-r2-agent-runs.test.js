/* DEEP CHECK ROUND 2, FRESH EYES — R2-3 (found 29 Nov 2026; red on today's code). Run: node --test --test-reporter=spec test/f1287-deep-check-fe-r2-agent-runs.test.js
   FRESH EYES — GET /api/agents/status hands every member each agent run's
   subject (a contract id) and its whole result, with no scope: a named person's
   "send back to Jambo" on a private contract shows its id and the standards
   check's verbatim quotes of its wording to an un-named admin and a restricted
   member. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');
const SECRET = 'Naivas pays a listing fee of four percent on every shelf';
const DRAWN = (SECRET + '. Invoices are payable within thirty days of delivery to each Naivas store. ').repeat(3);
const PLAYBOOK = { _default: { label: 'Company standard', positions: [{ category: 'Payment terms', preferred: 'Pay within 30 days' }] } };
function answer(body) {
  const tool = (body.tool_choice && body.tool_choice.name) || '';
  const tu = input => [{ type: 'tool_use', id: 'tu_' + tool, name: tool, input }];
  if (tool === 'playbook_review') return tu({ verdicts: [{ category: 'Payment terms', status: 'deviation', quote: SECRET, position: '30 days' }] });
  return tu({});
}
let ai, h, W;
before(async () => {
  ai = await startScriptedAi(); ai.script(...Array(20).fill(answer));
  h = await startHati({ ANTHROPIC_BASE_URL: ai.base });
  W = await seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/settings', { method: 'PUT', body: { playbook: PLAYBOOK } });
  const r = await W.admin.raw('/api/private-streams/sales', { method: 'PUT', body: { on: true, ids: [String(W.users.unrestricted.id)] } });
  assert.equal(r.status, 200, r.text);
  // the one person the stream names sends the standards check on MK-B2 back to Jambo with a note
  const sb = await W.unrestricted.raw('/api/agents/paper/sendback', { method: 'POST', body: { contractId: 'MK-B2', note: 'Look again at payment', drawn: DRAWN } });
  assert.equal(sb.status, 200, sb.text);
});
after(async () => { await h.stop(); await ai.stop(); });

for (const who of ['admin', 'restricted']) {
  test(`${who} (not named on the private stream) reads nothing of MK-B2 on the agents page`, async () => {
    const r = await W[who].raw('/api/agents/status');
    assert.equal(r.status, 200);
    const quoted = r.text.includes(SECRET);
    assert.ok(!r.text.includes('MK-B2') && !quoted, `${who} sees MK-B2 in an agent run; verbatim wording quoted too: ${quoted}`);
    assert.ok(!r.text.includes('MK-B2'), `${who} sees the private contract's id MK-B2 in an agent run`);
    assert.ok(!r.text.includes(SECRET), `${who} sees a verbatim quote of the private contract's wording`);
  });
}
