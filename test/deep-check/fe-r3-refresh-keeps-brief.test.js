/* DEEP CHECK ROUND 3 — fresh eyes — a link REFRESH carries out what the first send strips.
   Run: node --test --test-reporter=spec test/deep-check/fe-r3-refresh-keeps-brief.test.js

   THE PROMISE (P6, P8): our advice never travels — the brief, our readings of their paper, the renewal
   advice, which points we marked reviewed, whom we reminded to approve, who of ours is in the room — and the
   server holds this "even if the page is skipped": a route never trusts the body.
   THE FAULT: POST /api/shares (the first send) deletes _brief, brief, _renewalAdvice, here, pointReviews,
   ruleReminds, dutyTicks, arrivalOwed, _readings and _roundPrep from the envelope before storing it. But every
   round AFTER the first travels on PUT /api/shares/:token/payload, and that route deletes ONLY _roundPrep.
   So a refresh carrying any of the others is stored and served whole to the counterparty by
   GET /api/shares/:token. The two doors keep two different lists; the one every later round uses is short.
   FAILS today. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('../helpers');

let h, W, token;
const env = extra => ({ v: 1, kind: 'hati-share', purpose: 'negotiate', org: 'Highland Corporate Ltd',
  sharedBy: 'Amina Otieno', at: new Date().toISOString(),
  contract: { id: 'MK-A2', name: 'Raw Milk Collection', redlineText: 'Article 1\n\nWords.', format: 'text', ...extra } });
const OURS = {
  _brief: { say: 'BRIEF: our floor is 45 days' }, brief: 'BRIEF2', _renewalAdvice: { say: 'RENEWAL: let it lapse' },
  _readings: { x: 'READING: their clause 4 is unusual' }, here: [{ id: 'u1', name: 'Amina Otieno' }],
  pointReviews: { p1: { by: 'Amina Otieno' } }, ruleReminds: [{ to: 'Finance Director' }], arrivalOwed: { lane: 'x' },
};

before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  const r = await W.admin.raw('/api/shares', { method: 'POST', body: { payload: env(OURS), channel: 'link',
    recipient: { name: 'Nandi Dairy' }, durable: true, purpose: 'negotiate' } });
  assert.equal(r.status, 200, r.text);
  token = r.json.token;
});
after(async () => { if (h) await h.stop(); });

test('the first send strips our advice (green: the wall that exists)', async () => {
  const g = await (await fetch(h.base + '/api/shares/' + token)).json();
  const c = g.payload.contract;
  for (const k of Object.keys(OURS)) assert.equal(c[k], undefined, k + ' left on the first send');
});

test('a refresh of the same link strips it too (red today)', async () => {
  const r = await W.admin.raw('/api/shares/' + token + '/payload', { method: 'PUT', body: { payload: env(OURS), silent: true } });
  assert.equal(r.status, 200, r.text);
  const g = await (await fetch(h.base + '/api/shares/' + token)).json();
  const c = g.payload.contract;
  const left = Object.keys(OURS).filter(k => c[k] !== undefined);
  assert.deepEqual(left, [], 'served to the counterparty after a refresh: ' + left.join(', '));
});
