/* FRESH EYES ON THE ROUND 4 FIXES (29 Nov 2026). Run: node --test test/f1289-deep-check-fe2-min-value-currency.test.js
   THE PROMISE (R4-8, "converted first"): a value threshold written in the workspace currency is measured against
   the contract converted by fxHome — the review gate and the value rules now do this.
   LEFT OPEN: Jambo's list_portfolio `minValue` — described to the model as "in the workspace currency" — still
   compares the raw figure (copilotList: Number(c.value) >= minValue). A USD 40,000 deal worth KES 5,200,000 at the
   rate on file is left out of "at least KES 3,000,000". */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, startScriptedAi, seedWorkspace, FOLDER_A, plantContract } = require('./helpers');
let ai, h, W;
/* planted: the server no longer lets a save say this (Deep Check round 5) */
const put = (id, over) => plantContract(h, W.admin, {
  id, name: over.name, counterparty: 'Global Freight Ltd', folder: FOLDER_A, status: 'Signed', fields: {}, metadata: {},
  obligations: [], audit: [], rounds: [], versions: [], signatures: [], comments: [], ...over });
before(async () => {
  ai = await startScriptedAi(); h = await startHati({ ANTHROPIC_BASE_URL: ai.base });
  W = await seedWorkspace(h, { contracts: [] });
  await put('MK-FX-HOME', { value: 1000000, name: 'Local haulage' });
  await put('MK-FX-USD', { value: 40000, name: 'Cross-border freight', metadata: { currency: 'USD' } });
  await W.admin.json('/api/settings/fx-rates', { method: 'PUT', body: { code: 'USD', rate: 130 } });
});
after(async () => { await h.stop(); await ai.stop(); });
test('list_portfolio\'s minValue measures a foreign deal in the workspace currency', async () => {
  ai.reset();
  ai.script([{ type: 'tool_use', id: 'tu_t', name: 'list_portfolio', input: { minValue: 3000000 } }],
    [{ type: 'tool_use', id: 'tu_d', name: 'deliver_answer', input: { answer: 'ok', citations: [] } }]);
  await W.admin.json('/api/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'q' }] } });
  const msgs = (ai.calls[1] && ai.calls[1].body.messages) || [];
  const last = msgs[msgs.length - 1];
  const out = JSON.parse(String(last.content[0].content || '{}'));
  assert.ok(Array.isArray(out.contracts), 'control: the tool ran');
  assert.deepEqual(out.contracts.map(c => c.id), ['MK-FX-USD'], 'USD 40,000 (KES 5,200,000 at 130) above KES 3,000,000 — got ' + JSON.stringify(out.contracts.map(c => c.id)));
});
