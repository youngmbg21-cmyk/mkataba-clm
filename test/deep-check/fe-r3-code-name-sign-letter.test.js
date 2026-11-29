/* DEEP CHECK ROUND 3 — fresh eyes — a code-named deal's signing letter names the real deal.
   Run: node --test --test-reporter=spec test/deep-check/fe-r3-code-name-sign-letter.test.js

   THE PROMISE (P4, and the rule written into js/sharemail.js, round 11's gaps 18 Oct 2026): a code-named
   deal's letter to the other side names its CODE and number only ("Project Falcon (MK-0412)"); the real name
   appears nowhere in the letter. The share letter, the round letter, the reminder and the one-time-code mail
   all pass srvMailCodeOf.
   THE FAULT: the "your turn to sign" letter to an outside signer (signerTurnEmail, used by POST /api/shares
   for a bound signing link, by its in-place refresh, and by releaseNextSignerLink when the previous signer
   signs) builds its subject and body from payload.contract.name — the REAL name — and never asks
   srvMailCodeOf. The outside signer has no account, so sendEmail's per-recipient mask (cnMailMask) does not
   touch it. The executed-copy letter (srvDistributeTo: "Fully executed — <name>") has the same gap.
   FAILS today. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHatiWithMail, seedWorkspace, nameASigner } = require('../helpers');

const REAL = 'Raw Milk Collection';
let h, W;
before(async () => {
  h = await startHatiWithMail(); W = await seedWorkspace(h, { approvalRules: [] });
  const cn = await W.admin.raw('/api/contracts/MK-A2/code-name', { method: 'PUT', body: { code: 'Project Falcon', ids: [] } });
  assert.equal(cn.status, 200, cn.text);
  await nameASigner(W.admin, 'MK-A2', { email: 'grace@client.co.ke' });
  const r = await W.admin.raw('/api/shares', { method: 'POST', body: {
    payload: { v: 1, kind: 'hati-share', purpose: 'sign', purposeChosen: 'sign', org: 'Highland Corporate Ltd',
      sharedBy: 'Amina Otieno', at: new Date().toISOString(),
      contract: { id: 'MK-A2', name: REAL, counterparty: 'Nandi Dairy', redlineText: 'Article 1\n\nWords.', format: 'text' } },
    channel: 'email', recipient: { name: 'Grace Njeri', email: 'grace@client.co.ke' }, purpose: 'sign', signerId: 'sg-cp-1' } });
  assert.equal(r.status, 200, r.text);
});
after(async () => { if (h) await h.stop(); });

test('the signing letter to the outside signer names the code, never the real name (red today)', async () => {
  const end = Date.now() + 3000; let mine = [];
  while (Date.now() < end) { mine = h.mail.sent.filter(m => m.to === 'grace@client.co.ke'); if (mine.length) break; await new Promise(r => setTimeout(r, 50)); }
  assert.ok(mine.length, 'the signing letter went');
  const text = mine.map(m => [m.subject, m.text, m.body, m.html].join('\n')).join('\n');
  assert.ok(!text.includes(REAL), 'the real deal name is in the letter to the other side: ' + (mine[0].subject || ''));
  assert.match(text, /Project Falcon/, 'and the code is not');
});
