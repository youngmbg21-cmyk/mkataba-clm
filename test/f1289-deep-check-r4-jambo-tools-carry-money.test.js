/* DEEP CHECK ROUND 4 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-r4-jambo-tools-carry-money.test.js
   THE PROMISE: "the server never puts a figure in a Jambo prompt for someone without the right" (canViewValues,
   js/core.js), and "a minimum-value filter is itself a way to read values by binary search, so it is ignored for a
   caller who may not see them" (copilotList).
   THE FAULTS, as the no-money reader asks Jambo (a scripted model calls each tool once):
     a · get_contract / compare_contracts hand the model `text` = contractFullBody, which joins every `c.fields`
         value — the template's money blank among them — so "78000000" reaches the model (no wording on MK-B2 at all).
     b · search_contracts finds a contract BY its amount and prints it in the snippet (the f1111 fix covered
         /api/search and /api/hati-search, not Jambo's own search tool).
     c · list_portfolio's `where: { valueAbove / valueBelow }` filters by the hidden value: the binary search the
         minValue guard was written to stop. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');

const FIG = /(85|78)[,.   ]?000[,.   ]?000/;
let ai, h, W;
before(async () => { ai = await startScriptedAi(); h = await startHati({ ANTHROPIC_BASE_URL: ai.base }); W = await seedWorkspace(h); });
after(async () => { await h.stop(); await ai.stop(); });

async function tool(client, name, input) {
  ai.reset();
  ai.script([{ type: 'tool_use', id: 'tu_t', name, input }], [{ type: 'tool_use', id: 'tu_d', name: 'deliver_answer', input: { answer: 'ok', citations: [] } }]);
  await client.json('/api/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'q' }] } });
  const msgs = (ai.calls[1] && ai.calls[1].body.messages) || [];
  const last = msgs[msgs.length - 1];
  return String(last && Array.isArray(last.content) && last.content[0] && last.content[0].content || '');
}

test('a · get_contract hands the model no amount for a reader without money', async () => {
  const r = await tool(W.novalues, 'get_contract', { id: 'MK-B2' });
  assert.match(r, /Retail Supply/, 'control: the tool ran');
  assert.doesNotMatch(r, FIG, 'the contract\'s money blank reached the model: ' + (r.match(/"text":"[^"]*"/) || [''])[0]);
});
test('a · compare_contracts the same', async () => {
  const r = await tool(W.novalues, 'compare_contracts', { ids: ['MK-B1', 'MK-B2'] });
  assert.match(r, /Modern Trade/);
  assert.doesNotMatch(r, FIG);
});
test('b · Jambo\'s search finds nothing by the hidden amount and prints none', async () => {
  const byFig = await tool(W.novalues, 'search_contracts', { query: '78000000' });
  assert.ok(!/MK-B2/.test(byFig), 'Jambo\'s search confirmed the hidden figure: ' + byFig.slice(0, 200));
  const byName = await tool(W.novalues, 'search_contracts', { query: 'Naivas' });
  assert.match(byName, /MK-B1/, 'control: a search by name finds it');
  assert.doesNotMatch(byName, FIG, 'the snippet printed the amount');
});
test('c · list_portfolio ignores a value cut for a reader without money (the minValue rule)', async () => {
  const all = JSON.parse(await tool(W.novalues, 'list_portfolio', {}));
  const above = JSON.parse(await tool(W.novalues, 'list_portfolio', { where: { valueAbove: 80000000 } }));
  assert.equal(all.total, 4, 'control');
  assert.notDeepEqual(above.contracts.map(x => x.id), ['MK-B1'], 'the value cut told them MK-B1 is the one above 80,000,000');
  const admin = JSON.parse(await tool(W.admin, 'list_portfolio', { where: { valueAbove: 80000000 } }));
  assert.deepEqual(admin.contracts.map(x => x.id), ['MK-B1'], 'control: an admin\'s cut still works');
});
