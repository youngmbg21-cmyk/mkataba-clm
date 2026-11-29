/* DEEP CHECK ROUND 9, FRESH EYES (found 29 Nov 2026, not fixed). Run: node --test test/f1298-deep-check-fe-r9-handover-letters-real-name.test.js
   THE PROMISE: a code-named deal's letters to the other side name it by its code and number only ("Project Falcon
   (MK-A2)") — Deep Check R3-7: "every letter to them". The link letter, the reminders, the signing turn and the
   executed copy all ask srvTheirNameOf / srvMailCodeOf.
   THE FAULT: the handover family ("they run the signing") was missed: hoMailFile (hand / send again), the chase for
   the signed copy and the send-back of differences all build their words from c.name — the REAL name — and mail it
   to the address the agreed Word file went to, outside the company. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1298-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

const REAL = 'Milk supply MK-FEHO';
async function handedOver(id) {
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { signRoute: 'outside' });
  const cn = await W.admin.raw('/api/contracts/' + id + '/code-name', { method: 'PUT', body: { code: 'Project Falcon', ids: [W.users.unrestricted.id] } });
  assert.equal(cn.status, 200, cn.text);
  /* planted: the handover as the hand act stores it, the file sent to their address */
  const [row] = S.sql(h, 'SELECT json FROM contracts WHERE id=?', id);
  const c = JSON.parse(row.json);
  c.handover = { at: new Date().toISOString(), by: { id: W.users.unrestricted.id, name: 'Unrestricted Legal' },
    to: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, channel: 'email', file: { name: id + '-agreed.docx', fileId: 'f_none' },
    sends: [{ at: new Date().toISOString(), to: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, channel: 'email', emailSent: true }],
    chases: [], checks: [], partial: null, live: null, approvals: [], told: [] };
  S.sql(h, 'UPDATE contracts SET json=? WHERE id=?', JSON.stringify(c), id);
}

test('FE-R9 the chase for the signed copy names a code-named deal by its code, never its real name', async () => {
  const id = 'MK-FEHO';
  await handedOver(id);
  h.mail.sent.length = 0;
  const r = await W.unrestricted.raw('/api/contracts/' + id + '/handover', { method: 'POST', body: { act: 'chase' } });
  assert.equal(r.status, 200, r.text);
  const m = h.mail.sent.filter(x => /grace@client/.test(x.to));
  assert.equal(m.length, 1, 'the chase went to their address');
  const words = (m[0].subject || '') + '\n' + (m[0].text || m[0].body || '') + '\n' + (m[0].html || '');
  assert.doesNotMatch(words, new RegExp(REAL), `the chase to the other side carries the real name: "${m[0].subject}"`);
});

test('FE-R9 the differences sent back name a code-named deal by its code, never its real name', async () => {
  const id = 'MK-FEHO';
  h.mail.sent.length = 0;
  const r = await W.unrestricted.raw('/api/contracts/' + id + '/handover', { method: 'POST', body: { act: 'sendback', lines: ['Clause 2 says sixty days, not thirty.'] } });
  assert.equal(r.status, 200, r.text);
  const m = h.mail.sent.filter(x => /grace@client/.test(x.to));
  assert.equal(m.length, 1, 'the send-back went to their address');
  const words = (m[0].subject || '') + '\n' + (m[0].text || m[0].body || '') + '\n' + (m[0].html || '');
  assert.doesNotMatch(words, new RegExp(REAL), `the send-back to the other side carries the real name: "${m[0].subject}"`);
});
