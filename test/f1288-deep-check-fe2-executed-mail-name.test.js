/* The fully-executed copy mail to the other side: subject and sentence now say the code, but the attachment's
   file name — printed in the body too ("attached to this email (<filename>)") — still carries the real name. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHatiWithMail, seedWorkspace } = require('./helpers');
const REAL = 'Raw Milk Collection';
let h, W;
const C = { id: 'MK-X9', name: REAL, counterparty: 'Nandi Dairy', folder: 'proc', value: 1, valueType: 'standard', status: 'Signed',
  template: 'RM', fields: {}, metadata: {}, comments: [], audit: [], obligations: [], rounds: [], hash: 'abc123',
  redlineText: '<p>Wording.</p>', format: 'rich',
  execution: { at: '2026-11-01T10:00:00.000Z', html: '<p>Wording.</p>' },
  signatures: [{ party: 'first', name: 'Amina', at: '2026-11-01T09:00:00.000Z' }, { party: 'counterparty', name: 'Ola', email: 'ola@nandi.co.ke', at: '2026-11-01T10:00:00.000Z' }] };
/* Ola's address is on her signature: Send again mails the record's own people (Deep Check R8-3), never a list the request names */
before(async () => {
  h = await startHatiWithMail();
  W = await seedWorkspace(h, { contracts: [C], approvalRules: [] });
  const cn = await W.admin.raw('/api/contracts/MK-X9/code-name', { method: 'PUT', body: { code: 'Project Falcon', ids: [] } });
  assert.equal(cn.status, 200, cn.text.slice(0, 200));
});
after(async () => { await h.stop(); });
test('the executed copy mail to them never says the real name', async () => {
  h.mail.reset();
  const r = await W.admin.raw('/api/contracts/MK-X9/distribute', { method: 'POST', body: { recipients: [{ name: 'Ola', email: 'ola@nandi.co.ke', party: 'counterparty' }] } });
  assert.equal(r.status, 200, r.text.slice(0, 300));
  const m = h.mail.sent.find(x => x.to === 'ola@nandi.co.ke');
  assert.ok(m, 'mail went');
  assert.ok(!m.subject.includes(REAL), 'subject: ' + m.subject);
  const names = (m.attachments || []).map(a => a.filename).join(' | ');
  assert.ok(!(m.text || '').includes(REAL), 'the body names the real deal (via the attachment file name): ' + (m.text || '').slice(0, 400));
  assert.ok(!names.includes(REAL), 'the attachment is named with the real deal: ' + names);
});
