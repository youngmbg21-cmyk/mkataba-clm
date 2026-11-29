/* DEEP CHECK ROUND 3 — R3-3 (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/f1288-deep-check-r3-refresh-skips-the-strip.test.js
   THE ROUND SEND SKIPS THE SERVER'S STRIP. POST /api/shares (the first send) takes our own
   readings out of whatever copy arrives — the brief, Jambo's readings, who is in the room,
   which points we marked reviewed, whom we reminded to approve, the lane's bookkeeping —
   "so a hand-built payload cannot carry it out either". Every round AFTER the first travels on
   PUT /api/shares/:token/payload, which strips only Copilot's round prep: the same fields
   sent there are stored and served to the other side. The browser's builder is an allow-list,
   so today's screens do not send them; the server's wall, which the rule says must hold even
   when the page is skipped, holds on one door and not the other. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

const S = k => `R3-WALL-${k}-91c`;
const OURS = { _brief: { data: { overview: S('BRIEF') } }, brief: { overview: S('BRIEF-REC') }, _renewalAdvice: S('RENEWAL'),
  here: { u1: { name: S('PRESENCE') } }, pointReviews: { p1: S('POINT-REVIEW') }, ruleReminds: [{ to: S('REMINDED') }],
  arrivalOwed: S('LANE'), _readings: { c1: S('READING') } };
const copy = extra => ({ v: 1, kind: 'hati-share', purpose: 'negotiate', purposeChosen: 'negotiate', org: 'Highland Corporate Ltd',
  sharedBy: 'Amina Otieno', at: new Date().toISOString(),
  contract: { id: 'MK-A2', name: 'Raw Milk Collection', counterparty: 'Nandi Dairy', redlineText: 'Wording.', format: 'text', changes: [], ...extra } });
let h, W, token;
before(async () => {
  h = await startHati();
  W = await seedWorkspace(h, { approvalRules: [] });
  const r = await W.admin.json('/api/shares', { method: 'POST', body: { payload: copy(OURS), recipient: { name: 'Ola', email: 'ola@nandi.co.ke' },
    channel: 'link', purpose: 'negotiate', durable: true, expiryDays: 14 } });
  assert.ok(r && r.token, JSON.stringify(r).slice(0, 200));
  token = r.token;
});
after(async () => { await h.stop(); });

const leaked = t => Object.values(OURS).flatMap(v => JSON.stringify(v).match(/R3-WALL-[A-Z-]+-91c/g) || []).filter(x => t.includes(x));
test('the first send strips our readings (the wall the refresh should match)', async () => {
  const got = await h.client('them').raw('/api/shares/' + token);
  assert.deepEqual(leaked(got.text), []);
});
test('a round sent on the link they hold strips the same readings', async () => {
  const put = await W.admin.raw('/api/shares/' + token + '/payload', { method: 'PUT', body: { payload: copy(OURS), notify: false } });
  assert.equal(put.status, 200, put.text.slice(0, 200));
  const got = await h.client('them').raw('/api/shares/' + token);
  assert.deepEqual(leaked(got.text), [], 'our own readings reached the other side through the round send');
});
