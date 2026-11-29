/* DEEP CHECK ROUND 2 — the monthly letter (a "not proved" item the owner ruled on, 29 Nov 2026: "fix both").
   Run: node --test --test-reporter=spec test/f1287-deep-check-r2-monthly-letter-own-streams.test.js

   THE PROMISE: each person sees only contracts in their own streams — in emails too — and no money without money
   rights. THE FAULT (red at the parent): the letter sent to "all" was ONE letter, the whole workspace's open
   streams, to every member: a one-stream member read the other streams' counts and names and every member the
   total value. Now each member's letter is built off their own streams, the money only where they may see it. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHatiWithMail, seedWorkspace } = require('./helpers');

let h, W;
before(async () => {
  h = await startHatiWithMail(); W = await seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/reports/monthly/settings', { method: 'PUT', body: { enabled: true, recipients: 'all' } });
  const r = await W.admin.raw('/api/reports/monthly/run', { method: 'POST', body: {} });
  assert.equal(r.status, 200, r.text);
});
after(async () => { await h.stop(); });
const letterTo = to => h.mail.sent.filter(m => m.to === to && /monthly report/i.test(m.subject)).pop();

test('control: the admin\'s letter counts the whole book and its money', () => {
  const m = letterTo('admin@example.co.ke');
  assert.ok(m, 'the admin got a letter');
  assert.match(m.text, /Active contracts: 4\b/);
  assert.match(m.text, /Total value on the book/);
});

test('a one-stream member\'s letter counts only their stream (red before the fix)', () => {
  const m = letterTo('restricted@example.co.ke');
  assert.ok(m, 'the restricted member got a letter');
  assert.match(m.text, /Active contracts: 2\b/, 'the letter counted streams they cannot open: ' + (m.text.match(/Active contracts: .*/) || [''])[0]);
});

test('a member without money rights is sent no total value (red before the fix)', () => {
  const m = letterTo('novalues@example.co.ke');
  assert.ok(m, 'the no-money member got a letter');
  assert.doesNotMatch(m.text, /Total value on the book/);
});
