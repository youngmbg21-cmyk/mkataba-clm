/* DEEP CHECK ROUND 3 — R3-2 (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/f1288-deep-check-r3-handover-file-any-link.test.js
   THE AGREED WORD FILE GOES TO ANY LINK. Once a contract is handed over for them to sign
   (they run the signing), GET /api/shares/:token/handover-file hands the whole agreed Word
   file — every word of the agreement — to whoever holds ANY live link on it but a history link:
     · a STATUS link, the one link kind promised to "carry no copy of the contract";
     · an ADVISER's link, which may read only the clauses it was asked about;
     · a named guest's link that asks for an emailed code — the file comes without the code,
       while the contract itself (GET /api/shares/:token) answers 401 "check it is you". */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHatiWithMail, seedWorkspace } = require('./helpers');
const { mkDocx, para } = require('./docxfix');

const AGREED = ['SOFTWARE AS A SERVICE AGREEMENT',
  'This Agreement is made between Nordkust Industri AB and Highland Corporate Ltd.',
  '1. Term. This Agreement is effective from 1 October 2026 and continues until 31 December 2027.',
  '2. Fees. The Customer shall pay the fees set out in the Order Form within thirty days of invoice.'];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const working = { id: 'RL-001', name: 'SaaS agreement', counterparty: 'Nordkust Industri AB', folder: 'proc', value: 120000,
  valueType: 'standard', status: 'Under Review', signRoute: 'outside', template: null, redlineText: AGREED.join('\n'), format: 'text',
  lastAction: '26 Sep 2026', fields: {}, metadata: { currency: 'KES' }, audit: [], signatures: [], obligations: [], rounds: [] };
const payload = purpose => ({ v: 1, kind: 'hati-share', purpose, purposeChosen: purpose, org: 'Highland Corporate Ltd',
  sharedBy: 'Amina Otieno', at: new Date().toISOString(),
  contract: purpose === 'status' ? { id: 'RL-001' } : { id: 'RL-001', name: 'SaaS agreement', counterparty: 'Nordkust Industri AB',
    adviseOn: purpose === 'advise' ? ['c1'] : undefined, redlineText: purpose === 'advise' ? '<p>1. Term.</p>' : AGREED.join('\n'), format: 'text', changes: [] } });
let h, W; const links = {};
before(async () => {
  h = await startHatiWithMail();
  W = await seedWorkspace(h, { approvalRules: [] });
  // the links are made BEFORE the handover (a status page and an adviser asked about clause 1)
  const r0 = await W.admin.raw('/api/contracts/RL-001', { method: 'PUT', body: { contract: working, baseVersion: 0, rlUid: 1 } });
  assert.equal(r0.status, 200, r0.text);
  for (const p of ['status', 'advise', 'negotiate']) {
    const r = await W.admin.json('/api/shares', { method: 'POST', body: { payload: payload(p), recipient: { name: 'Ola Nordmann', email: 'ola@nordkust.se' },
      channel: 'link', purpose: p, expiryDays: 14, durable: p === 'negotiate' } });
    assert.ok(r && r.token, p + ' link minted: ' + JSON.stringify(r).slice(0, 300));
    links[p] = r.token;
  }
  const hand = await W.admin.raw('/api/contracts/RL-001/handover', { method: 'POST', body: { act: 'hand', how: { kind: 'email', at: today() },
    channel: 'download', to: { name: '', email: '' }, note: '', agreedHash: 'h', agreedWords: 40, version: 1,
    file: { filename: 'RL-001-agreed.docx', content: Buffer.from(mkDocx(AGREED.map(l => para(l)).join(''))).toString('base64') } } });
  assert.equal(hand.status, 200, 'handed over: ' + hand.text.slice(0, 300));
});
after(async () => { await h.stop(); });

const get = t => h.client('anyone').raw('/api/shares/' + t + '/handover-file');
test('the negotiation link gets the agreed file (the check can see a file)', async () => {
  const r = await get(links.negotiate);
  assert.equal(r.status, 200, r.text.slice(0, 200));
});
test('a STATUS link, which carries no copy of the contract, does not get the agreed Word file', async () => {
  const r = await get(links.status);
  assert.notEqual(r.status, 200, 'the status link downloads the whole agreed Word file');
});
test('an ADVISER link, asked about one clause, does not get the whole agreed Word file', async () => {
  const r = await get(links.advise);
  assert.notEqual(r.status, 200, 'the adviser link downloads the whole agreed Word file');
});
test('a link that asks for the emailed code does not hand over the Word file without it', async () => {
  const st = await W.admin.raw('/api/settings', { method: 'PUT', body: { approvalRules: [], linkCode: { on: true } } });
  assert.ok(st.status < 300, st.text.slice(0, 200));
  const door = await h.client('anyone').raw('/api/shares/' + links.negotiate);
  assert.equal(door.status, 401, 'the contract itself asks for the code (the check can see the door): ' + door.text.slice(0, 200));
  const r = await get(links.negotiate);
  assert.notEqual(r.status, 200, 'the agreed Word file downloads without the code the contract asks for');
});
