/* DEEP CHECK ROUND 3 — fresh eyes — an adviser's link is served the whole conversation with the other side.
   Run: node --test --test-reporter=spec test/f1288-deep-check-fe-r3-adviser-reads-the-room.test.js

   THE PROMISE (P3; the adviser's link, the owner's list 27 Sep 2026: "an adviser's link leaves with the
   chosen clauses and nothing else"; contractMessages' own rule: "{ adviserToken:t } — that adviser's own link:
   their own notes only"): a note written in an outside party's room reaches only that party.
   THE FAULT: GET /api/shares/:token on an adviser's link asks contractMessages(id, { adviserToken }). That
   option narrows only the ADVISER rows; with no partyId the party wall reads "a signed-in colleague: every
   room", so the adviser — a guest link holder outside the deal — is served every message on the channel:
   ours to the counterparty and the counterparty's own words, in every outside party's room.
   FAILS today. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W, adviser;
const share = body => W.admin.raw('/api/shares', { method: 'POST', body });
const env = (purpose, extra) => ({ v: 1, kind: 'hati-share', purpose, purposeChosen: purpose, org: 'Highland Corporate Ltd',
  sharedBy: 'Amina Otieno', at: new Date().toISOString(),
  contract: { id: 'MK-A2', name: 'Raw Milk Collection', redlineText: 'Article 1\n\nWords.', format: 'text', ...extra } });

before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  /* the counterparty's link, and a note each way in their room */
  const cp = await share({ payload: env('negotiate'), channel: 'link', recipient: { name: 'Nandi Dairy' }, durable: true, purpose: 'negotiate' });
  assert.equal(cp.status, 200, cp.text);
  const ours = await W.admin.raw('/api/contracts/MK-A2/messages', { method: 'POST', body: { topic: 'general', body: 'TO-NANDI: we can do 45 days if you drop the cap' } });
  assert.equal(ours.status, 200, ours.text);
  const theirs = await fetch(h.base + '/api/shares/' + cp.json.token + '/messages', { method: 'POST',
    headers: { 'content-type': 'application/json', Origin: h.base }, body: JSON.stringify({ topic: 'general', body: 'FROM-NANDI: our board will not move on price', author: 'Nandi' }) });
  assert.equal(theirs.status, 200, await theirs.text());
  /* an adviser asked about one clause */
  const ad = await share({ payload: { ...env('advise', { adviseOn: ['cl_1'], adviseBody: '<p>Article 1</p>' }) },
    channel: 'link', recipient: { name: 'Outside Counsel' }, durable: true, purpose: 'advise' });
  assert.equal(ad.status, 200, ad.text);
  adviser = await (await fetch(h.base + '/api/shares/' + ad.json.token)).json();
});
after(async () => { if (h) await h.stop(); });

test('the adviser is served only their own notes, not the conversation with the other side', () => {
  const said = (adviser.messages || []).map(m => m.body).join('\n');
  assert.ok(!/TO-NANDI|FROM-NANDI/.test(said), 'served to the adviser: ' + said.replace(/\n/g, ' | '));
});
