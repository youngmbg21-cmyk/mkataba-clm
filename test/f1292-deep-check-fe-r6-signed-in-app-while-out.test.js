/* DEEP CHECK ROUND 6 — fresh eyes (found and FIXED 29 Nov 2026). Run: node --test test/f1292-deep-check-fe-r6-signed-in-app-while-out.test.js
   THE PROMISE: once the agreed words are handed over ("redline here, sign there"), nobody signs in HaTi — the signing is
   theirs, and the signed copy is filed when it comes back (PUT /api/contracts/:id, "nobody signs it in HaTi while it is out").
   THE FAULT: that wall counts only signatures whose method word is 'session-authenticated' — the very shape Deep Check
   R1-2 retired everywhere else (srvOurSigningAdds asks any method). The same signature sent as method 'typed' (with our
   route row ticked) is stored on a contract that is out with them; and since the handover counts as "signing started",
   no approval rule or named yes is asked of it either. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { mkDocx, para } = require('./docxfix');
const { startHati, seedWorkspace, get, put, iso } = require('./f1292-deep-check-r6-steps');
let h, W;
const AGREED = ['SUPPLY AGREEMENT', 'This Agreement is made between Nordkust Industri AB and Highland Corporate Ltd.',
  '1. Price. The Customer pays 120,000 within thirty days of invoice.'];
const docx = lines => Buffer.from(mkDocx(lines.map(l => para(l)).join(''))).toString('base64');
const today = () => new Date().toISOString().slice(0, 10);
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

async function handedOver(id) {
  const c = { id, name: 'Supply', counterparty: 'Nordkust Industri AB', folder: 'proc', value: 120000, valueType: 'standard',
    status: 'Under Review', signRoute: 'outside', template: null, redlineText: AGREED.join('\n'), format: 'text',
    fields: {}, metadata: { currency: 'KES' }, audit: [], signatures: [], obligations: [], rounds: [],
    signerPlan: [{ id: 'us1', party: 'internal', order: 1, memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false },
      { id: 'th1', party: 'counterparty', order: 2, name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false }] };
  assert.equal((await W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: c, baseVersion: 0 } })).status, 200);
  const r = await W.admin.raw('/api/contracts/' + id + '/handover', { method: 'POST', body: { act: 'hand', how: { kind: 'email', at: today() },
    channel: 'download', to: { name: '', email: '' }, note: '', agreedHash: 'h', agreedWords: 20, version: 1, signatoryId: 'us1',
    file: { filename: id + '-agreed.docx', content: docx(AGREED) } } });
  assert.equal(r.status, 200, 'handed over: ' + JSON.stringify(r.json));
}
const sig = method => ({ party: 'internal', name: 'Unrestricted Legal', email: 'everything@example.co.ke', at: iso(), method, form: 'typed' });

test('fe-r6 control: a session-authenticated signature is refused while the file is out with them (passes today)', async () => {
  await handedOver('RL-101');
  const [c, v] = await get(W.unrestricted, 'RL-101');
  c.signatures = [sig('session-authenticated')];
  c.signerPlan = c.signerPlan.map(x => x.id === 'us1' ? { ...x, signed: true, signedAt: iso() } : x);
  assert.equal((await put(W.unrestricted, c, v)).status, 409);
});
test('fe-r6 the same signature with another method word is refused too while the file is out with them', async () => {
  await handedOver('RL-102');
  const [c, v] = await get(W.unrestricted, 'RL-102');
  c.signatures = [sig('typed')];
  c.signerPlan = c.signerPlan.map(x => x.id === 'us1' ? { ...x, signed: true, signedAt: iso() } : x);
  const r = await put(W.unrestricted, c, v);
  const [s] = await get(W.admin, 'RL-102');
  assert.notEqual(r.status, 200, `signed in HaTi while handed over (stored signatures: ${(s.signatures || []).length}, our row signed: ${!!s.signerPlan.find(x => x.id === 'us1').signed})`);
});
