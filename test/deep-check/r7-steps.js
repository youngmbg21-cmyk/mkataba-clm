/* DEEP CHECK ROUND 7 — shared steps for the round's proving tests (found 29 Nov 2026). */
const { startHati, seedWorkspace, get, put } = require('../f1292-deep-check-r6-steps');
const { mkDocx, para } = require('../docxfix');
const docx = lines => Buffer.from(mkDocx(lines.map(l => para(l)).join(''))).toString('base64');
const today = () => new Date().toISOString().slice(0, 10);
const WORDS = ['SUPPLY AGREEMENT', '1. Nandi Dairy delivers milk every Monday.', '2. Payment within thirty days of invoice.'];
const base = (id, plan, over = {}) => ({ id, name: 'Milk supply ' + id, counterparty: 'Nandi Dairy', folder: 'proc', status: 'Under Review',
  value: 600000, valueType: 'standard', template: null, redlineText: WORDS.join('\n'), format: 'text', fields: {},
  metadata: { currency: 'KES' }, audit: [], signatures: [], rounds: [], obligations: [], signerPlan: plan, ...over });
const ours = W => ({ id: 'us1', party: 'internal', memberId: W.users.unrestricted.id, name: 'Unrestricted Legal', email: 'everything@example.co.ke', signed: false });
const theirs = { id: 'cp1', party: 'counterparty', name: 'Grace Njeri', email: 'grace@client.co.ke', signed: false };
const create = async (W, c) => { const r = await W.admin.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } }); if (r.status !== 200) throw new Error(r.text); };
/* a link as the resend and the phone mint it: the purpose and an address, no signer row named */
const mint = (W, id, recipient, purpose = 'sign') => W.unrestricted.raw('/api/shares', { method: 'POST', body: {
  payload: { kind: 'hati-share', ...(purpose ? { purpose, purposeChosen: purpose } : {}), contract: { id, name: 'Milk supply' } },
  recipient, channel: 'link', ...(purpose ? { purpose } : {}) } });
const signOn = (h, tok, email, name = 'Grace Njeri') => h.client('them' + Math.random()).raw('/api/shares/' + tok + '/respond', {
  method: 'POST', body: { kind: 'hati-response', action: 'sign', name, email } });
const handOver = (W, id, words = WORDS) => W.unrestricted.raw('/api/contracts/' + id + '/handover', { method: 'POST', body: { act: 'hand',
  how: { kind: 'email', at: today() }, channel: 'download', to: { name: '', email: '' }, note: '', agreedHash: 'h', agreedWords: 12, version: 1,
  signatoryId: 'us1', file: { filename: id + '-agreed.docx', content: docx(words) } } });
module.exports = { startHati, seedWorkspace, get, put, docx, WORDS, base, ours, theirs, create, mint, signOn, handOver };
