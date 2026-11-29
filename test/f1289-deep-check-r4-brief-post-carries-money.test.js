/* DEEP CHECK ROUND 4 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-r4-brief-post-carries-money.test.js
   THE PROMISE (f213): "a reader without canViewValues gets the brief with the money section removed".
   THE FAULT: only the GET that carries `_brief` removes it. POST /api/ai/brief answers the person who pressed
   Write the brief — fresh, or from the cache — with `data.money` whole ("KES 1,200,000 per year"). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');

const TEXT = ('This agreement is made between Highland Corporate Ltd and Naivas Supermarkets for the listing of '
  + 'products in modern trade outlets across the named counties, with service levels set out below. ').repeat(3);
const BRIEF = { overview: 'A listing deal.', term: { start: '1 Sep 2026', end: '31 Aug 2028', notice: '60 days' },
  money: { value: 'KES 1,200,000 per year', paymentTerms: '30 days from invoice' }, watchouts: [], unusual: [] };
const tu = input => [{ type: 'tool_use', id: 'tu_brief', name: 'contract_brief', input }];
let ai, h, W;
before(async () => { ai = await startScriptedAi(); h = await startHati({ ANTHROPIC_BASE_URL: ai.base }); W = await seedWorkspace(h); });
after(async () => { await h.stop(); await ai.stop(); });

test('a freshly written brief comes back to them without its money section', async () => {
  ai.script(tu(BRIEF));
  const r = await W.novalues.json('/api/ai/brief', { method: 'POST', body: { id: 'MK-B2', text: TEXT } });
  assert.ok(r.brief && r.brief.data, 'control: the brief was written');
  assert.equal(r.brief.data.money, undefined, 'the money section reached a reader without money rights: ' + JSON.stringify(r.brief.data.money));
});
test('a cached brief the same', async () => {
  const r = await W.novalues.json('/api/ai/brief', { method: 'POST', body: { id: 'MK-B2', text: TEXT } });
  assert.equal(r.cached, true, 'control: from the cache');
  assert.equal(r.brief.data.money, undefined, 'the cached brief carried its money section');
  const g = await W.novalues.json('/api/contracts/MK-B2');
  assert.ok(g._brief && g._brief.data.money === undefined, 'control: the GET already removes it');
});
