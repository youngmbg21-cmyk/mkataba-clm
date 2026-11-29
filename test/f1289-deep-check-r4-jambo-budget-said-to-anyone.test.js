/* DEEP CHECK ROUND 4 — found on the way (29 Nov 2026; red on today's code).
   Run: node --test test/f1289-deep-check-r4-jambo-budget-said-to-anyone.test.js
   THE PROMISE (owner, 8 Nov 2026, f975): "NO JAMBO CALL IS SAID ANYWHERE but the admin's spending pages" —
   no money figure for AI work outside them.
   THE FAULT: once the day's Jambo budget is spent, every refused press answers ANY member (not an admin) with
   "Daily Jambo budget reached ($0.00 of $0.00 spent today)" plus `dailySpend` / `dailySpendLimit`; the Board's
   chart asks print that sentence as it came (homeboard: `e.spendLimit ? e.message`). The onboarding allowance's
   refusal says its dollars the same way. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati({ AI_DAILY_SPEND_LIMIT: '0.0000001' }); W = await seedWorkspace(h); });
after(async () => { await h.stop(); });

test('the refusal to a member names no dollar figure for Jambo\'s work', async () => {
  const ask = () => W.novalues.raw('/api/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'hello' }] } });
  await ask();                       // one call spends a little
  const r = await ask();             // the next is over the day's budget
  assert.equal(r.status, 429, 'control: the budget refuses (' + r.status + ' ' + r.text.slice(0, 120) + ')');
  assert.ok(!/\$\s?\d/.test(r.json.error || ''), 'the refusal said Jambo\'s spend in dollars: ' + r.json.error);
  assert.equal(r.json.dailySpend, undefined, 'the day\'s spend travelled to a member');
});
test('the usage route gives a member the count, never the dollars; an admin still reads them', async () => {
  const m = await W.novalues.json('/api/ai/usage');
  assert.equal(typeof m.count, 'number', 'control');
  for (const k of ['spend', 'dailySpendLimit', 'byFeature', 'allowance']) assert.equal(m[k], undefined, k + ' reached a member');
  const a = await W.admin.json('/api/ai/usage');
  assert.equal(typeof a.spend, 'number');
});
test('an admin is still told the dollars when the budget stops them', async () => {
  const r = await W.admin.raw('/api/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'hello' }] } });
  assert.equal(r.status, 429);
  assert.match(r.json.error, /\$\d/);
});
