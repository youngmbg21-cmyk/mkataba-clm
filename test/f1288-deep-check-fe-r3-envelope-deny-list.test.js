/* DEEP CHECK ROUND 3 — fresh eyes — the server serves whatever the sender's envelope carries.
   Run: node --test --test-reporter=spec test/f1288-deep-check-fe-r3-envelope-deny-list.test.js

   THE PROMISE (P8, with P1, P2, P3, P5, P6): the other side never gets the internal review, the desk, our
   internal notes, who ruled on a change, our provenance note, our risk scan / playbook verdicts — and "the
   server is the wall": a route never trusts the body.
   THE FAULT: the browser builds the link copy as an ALLOW-LIST (buildSharePayload), but the server keeps
   the envelope it is given and takes out only a short DENY-LIST (held changes + about ten named fields).
   GET /api/shares/:token then serves the stored envelope whole on a negotiation / signing link. So anything
   the envelope carries — a hand-built call, an older client, or the next field somebody adds to
   buildSharePayload by mistake — reaches the counterparty: c.review (who reviewed, their notes), c.desk
   (roster), an internal note on a change's thread, resolvedBy, our "Copilot — …" provenance note, c.risks,
   c.playbook, c.audit. The view, history and adviser links are rebuilt by allow-list on the way out
   (viewerPayload, historyPayload, advicePayload); the negotiation link — the one that matters most — is not.
   FAILS today. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W, served;
const SECRETS = {
  review: 'REVIEWER-Grace-says-do-not-concede',
  desk: 'DESK-contributor-Grace-Mwangi',
  internalNote: 'INTERNAL-walk-away-is-45-days',
  resolvedBy: 'RULED-BY-Daniel',
  provenance: 'Copilot — Explain Legal Risk',
  risks: 'RISK-clause-4-exposed',
  playbook: 'PLAYBOOK-deviation-must-have',
  audit: 'AUDIT-line-internal',
};
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  const payload = { v: 1, kind: 'hati-share', purpose: 'negotiate', org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno',
    at: new Date().toISOString(),
    contract: { id: 'MK-A2', name: 'Raw Milk Collection', redlineText: 'Article 1\n\nWords.', format: 'text',
      review: { status: 'open', reviewer: { name: 'Grace' }, note: SECRETS.review },
      desk: { leadId: 'u1', contributors: [{ name: SECRETS.desk }] },
      risks: [{ why: SECRETS.risks }], playbook: { verdicts: [SECRETS.playbook] },
      audit: [{ detail: SECRETS.audit }],
      changes: [{ id: 'CHG-9', clauseId: 'cl_1', status: 'accepted', authorSide: 'counterparty', author: 'Nandi Dairy',
        oldText: 'a', newText: 'b', resolvedBy: SECRETS.resolvedBy,
        thread: [{ visibility: 'internal', who: 'Amina', text: SECRETS.internalNote }] },
        /* our provenance note rides OUR change (a note on THEIR change is their own words and travels back to them) */
        { id: 'CHG-10', clauseId: 'cl_1', status: 'pending', authorSide: 'owner', author: 'Amina Otieno',
          oldText: 'b', newText: 'c', note: SECRETS.provenance }] } };
  const r = await W.admin.raw('/api/shares', { method: 'POST', body: { payload, channel: 'link',
    recipient: { name: 'Nandi Dairy' }, durable: true, purpose: 'negotiate' } });
  assert.equal(r.status, 200, r.text);
  served = await (await fetch(h.base + '/api/shares/' + r.json.token)).text();
});
after(async () => { if (h) await h.stop(); });

test('what the counterparty is served holds none of our internal fields', () => {
  const leaked = Object.entries(SECRETS).filter(([, v]) => served.includes(v)).map(([k]) => k);
  assert.deepEqual(leaked, [], 'served on the negotiation link: ' + leaked.join(', '));
});
