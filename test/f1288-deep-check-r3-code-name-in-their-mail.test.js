/* DEEP CHECK ROUND 3 — R3-4 (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/f1288-deep-check-r3-code-name-in-their-mail.test.js
   A CODE-NAMED DEAL'S REAL NAME IN THEIR INBOX. The letter that sends them a link names a
   code-named deal by its code and number only ("Project Falcon (MK-A2)", srvMailCodeOf), as
   do the round letter and the code mail. The other mails HaTi sends to the other side about
   the same deal print its real name: the duty chase ("Raw Milk Collection"), and the @-mention mail to
   their people uses the same `c.name`. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHatiWithMail, seedWorkspace, FIXTURES } = require('./helpers');

const REAL = 'Raw Milk Collection';
const contracts = FIXTURES.map(c => c.id !== 'MK-A2' ? c : { ...c, counterpartyEmail: 'ola@nandi.co.ke', counterpartyName: 'Ola Nordmann',
  obligations: [{ id: 'o1', party: 'theirs', desc: 'Deliver the monthly quality report', due: '2026-10-01', status: 'open' }] });
let h, W;
before(async () => {
  h = await startHatiWithMail();
  W = await seedWorkspace(h, { contracts, approvalRules: [] });
  const cn = await W.admin.raw('/api/contracts/MK-A2/code-name', { method: 'PUT', body: { code: 'Project Falcon', ids: [] } });
  assert.equal(cn.status, 200, cn.text.slice(0, 200));
});
after(async () => { await h.stop(); });

test('the link letter to them names the code, not the deal (the rule the other mails should keep)', async () => {
  h.mail.reset();
  const r = await W.admin.json('/api/shares', { method: 'POST', body: { payload: { v: 1, kind: 'hati-share', purpose: 'negotiate', purposeChosen: 'negotiate',
    org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(),
    contract: { id: 'MK-A2', name: REAL, counterparty: 'Nandi Dairy', redlineText: 'Wording.', format: 'text', changes: [] } },
    recipient: { name: 'Ola', email: 'ola@nandi.co.ke' }, channel: 'email', purpose: 'negotiate', expiryDays: 14 } });
  assert.ok(r && r.token, JSON.stringify(r).slice(0, 200));
  const m = h.mail.sent.find(x => x.to === 'ola@nandi.co.ke');
  assert.ok(m, 'the letter went');
  assert.ok(!(m.subject + m.text).includes(REAL), 'the link letter carries the real name');
});
test('a duty chase to them names the code, not the deal', async () => {
  h.mail.reset();
  const r = await W.admin.raw('/api/contracts/MK-A2/chase', { method: 'POST', body: { obligationId: 'o1' } });
  assert.equal(r.status, 200, r.text.slice(0, 200));
  const m = h.mail.sent.find(x => x.to === 'ola@nandi.co.ke');
  assert.ok(m, 'the chase went');
  assert.ok(!(m.subject + m.text).includes(REAL), 'the chase to the other side carries the code-named deal\'s real name: ' + m.subject);
});
test('the public status page names the code, not the deal', async () => {
  const st = await W.admin.json('/api/shares', { method: 'POST', body: { payload: { v: 1, kind: 'hati-share', purpose: 'status', purposeChosen: 'status',
    org: 'Highland Corporate Ltd', sharedBy: 'Amina Otieno', at: new Date().toISOString(), contract: { id: 'MK-A2' } },
    recipient: { name: 'Ola', email: 'ola@nandi.co.ke' }, channel: 'link', purpose: 'status', expiryDays: 14 } });
  assert.ok(st && st.token, JSON.stringify(st).slice(0, 200));
  const page = await h.client('them').raw('/deal/' + st.token);
  assert.equal(page.status, 200);
  assert.ok(!page.text.includes(REAL), 'the status page carries the code-named deal\'s real name');
  assert.ok(page.text.includes('Project Falcon'), 'and names its code');
});
test('a tag in a note mailed to their contact names the code, not the deal', async () => {
  h.mail.reset();
  /* RE-POINTED 30 Nov 2026 (Deep Check round 15, fresh eyes FE15-1): the other side is mailed only a shared note that crossed */
  await W.admin.raw('/api/contracts/' + 'MK-A2' + '/messages', { method: 'POST', body: { topic: 'contract', body: 'See clause 4', meta: { id: 'r3-n1' } } });
  const r = await W.admin.raw('/api/contracts/MK-A2/mention', { method: 'POST', body: { people: [{ name: 'Ola Nordmann' }], noteId: 'r3-n1', note: 'See clause 4' } });
  assert.equal(r.status, 200, r.text.slice(0, 200));
  const m = h.mail.sent.find(x => x.to === 'ola@nandi.co.ke');
  assert.ok(m, 'the tag mail went to their contact');
  assert.ok(!(m.subject + m.text).includes(REAL), 'the tag mail to their contact carries the real name');
});
