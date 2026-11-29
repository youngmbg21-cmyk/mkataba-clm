/* DEEP CHECK ROUND 6 — R6-4 (found and FIXED 29 Nov 2026, "Deep Check: fix round 6"). Run: node --test test/f1292-deep-check-r6-4-handover-signatory-limit.test.js
   THE PROMISE: where THEY run the signing, the handover is the last moment HaTi can stop a signature, so signBlockers
   asks it everything it asks a signature — and the reader's own signing limit and sign streams "become OUR SIGNATORY's
   limit and folders, read off the signing order, because that is who will sign" (js/views/contract.js signBlockers).
   THE FAULT: POST /api/contracts/:id/handover (act 'hand') asks the negotiation, the approval rules, the named yes and the
   check before signing — never the chosen signatory's signing limit nor their sign streams. The page greys the
   handover; a request sent past it hands the agreed words to a signatory capped far below the deal. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { mkDocx, para } = require('./docxfix');
const { startHati, seedWorkspace } = require('./f1292-deep-check-r6-steps');
let h, W;
const AGREED = ['SUPPLY AGREEMENT', 'This Agreement is made between Nordkust Industri AB and Highland Corporate Ltd.',
  '1. Price. The Customer pays 120,000 within thirty days of invoice.'];
const docx = lines => Buffer.from(mkDocx(lines.map(l => para(l)).join(''))).toString('base64');
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/settings', { method: 'PUT', body: { signCap: { on: true }, approvalRules: [] } });
  await W.admin.json('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { signCap: 1000 } });
});
after(async () => { await h.stop(); });

test('R6-4 the handover is refused when our chosen signatory is over their signing limit', async () => {
  const c = { id: 'RL-001', name: 'Supply', counterparty: 'Nordkust Industri AB', folder: 'proc', value: 120000, valueType: 'standard',
    status: 'Under Review', signRoute: 'outside', template: null, redlineText: AGREED.join('\n'), format: 'text',
    fields: {}, metadata: { currency: 'KES' }, audit: [], signatures: [], obligations: [], rounds: [],
    signerPlan: [{ id: 'us1', party: 'internal', order: 1, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false },
      { id: 'th1', party: 'counterparty', order: 2, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false }] };
  const r0 = await W.admin.raw('/api/contracts/RL-001', { method: 'PUT', body: { contract: c, baseVersion: 0, rlUid: 1 } });
  assert.equal(r0.status, 200, r0.text);
  const r = await W.admin.raw('/api/contracts/RL-001/handover', { method: 'POST', body: { act: 'hand', how: { kind: 'email', at: today() },
    channel: 'download', to: { name: '', email: '' }, note: '', agreedHash: 'h', agreedWords: 20, version: 1, signatoryId: 'us1',
    file: { filename: 'RL-001-agreed.docx', content: docx(AGREED) } } });
  assert.notEqual(r.status, 200, 'handed over to a signatory capped at 1,000 for a 120,000 deal: ' + JSON.stringify((r.json || {}).handover && r.json.handover.signatory));
});
