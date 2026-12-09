/* DEEP CHECK ROUND 2 — R2-1 — Streams and private streams (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/f1287-deep-check-r2-family-across-the-wall.test.js

   THE PROMISE: a private stream's contracts are seen only by the people it names — nobody else learns their name,
   status or dates, on a screen, in a mail or through Jambo.
   THE FAULT: an amendment may be filed in a PRIVATE stream under a master agreement in an OPEN stream (the PUT's
   parent check asks only the saver's own scope). Every family reader then walks the children with no wall:
   POST /api/ai/renewal (renewalSignalsOf, `parent_id=? OR id=?`) hands the private amendment's NAME, status and
   new end date to a reader of the open master — on screen and to Jambo; the renewal reminders (runReminders →
   effExpiryReader over every row) mail the master's owner the end date the hidden amendment set. FAILS today. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHatiWithMail, seedWorkspace, fixtureContract, FOLDER_B, plantContract } = require('./helpers');

let h, W;
const iso = off => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + off); return d.toISOString().slice(0, 10); };
const IN90 = iso(90);
before(async () => {
  h = await startHatiWithMail(); W = await seedWorkspace(h, { approvalRules: [] });
  const uid = String(W.users.unrestricted.id);
  const p = await W.admin.raw('/api/private-streams/' + FOLDER_B, { method: 'PUT', body: { on: true, ids: [uid] } });
  assert.equal(p.status, 200, p.text);
  /* the open master's owner is the restricted reader (proc only) */
  const m = await W.admin.json('/api/contracts/MK-A2'); const mv = m._v; delete m._v;
  m.owner = { id: String(W.users.restricted.id), name: 'Restricted Legal' }; m.expiry = iso(400);   /* its own end, far off, whatever the day */
  await W.admin.json('/api/contracts/MK-A2', { method: 'PUT', body: { contract: m, baseVersion: mv } });
  /* a named colleague files a signed amendment in the PRIVATE stream under it */
  const k = fixtureContract('MK-B3', 'Secret Amendment Zanzibar', 'Kalimo Sugar', FOLDER_B, 5000, 'Signed');
  k.parentId = 'MK-A2'; k.relation = 'amendment'; k.expiry = IN90;
  /* planted: the server no longer lets a save say this (Deep Check round 5) — the signed amendment is state;
     its one untouched save is still the named colleague's, so the cross-stream filing is still asked of the PUT */
  const r = await plantContract(h, W.unrestricted, k);
  assert.equal(r && r.ok, true, 'the cross-stream family is filed today: ' + JSON.stringify(r));
});
after(async () => { await h.stop(); });

test('control: the restricted reader cannot open the private amendment', async () => {
  assert.equal((await W.restricted.raw('/api/contracts/MK-B3')).status, 404);
});

test('renewal advice on the open master does not name the private amendment (red before the fix)', async () => {
  const b = h.ai.calls.length;
  const r = await W.restricted.raw('/api/ai/renewal', { method: 'POST', body: { id: 'MK-A2' } });
  const toAi = h.ai.calls.slice(b).map(c => c.raw).join('\n');
  assert.doesNotMatch(r.text, /Zanzibar/, 'the private amendment\'s name came back on screen');
  assert.doesNotMatch(toAi, /Zanzibar/, 'the private amendment\'s name was sent to Jambo for a reader outside its stream');
});

test('the master\'s renewal mail to its owner is not dated by the hidden amendment (red before the fix)', async () => {
  await W.admin.raw('/api/reminders/run', { method: 'POST', body: {} });
  /* the renewal mails are sent without waiting (fireTo): ask for them, bounded */
  const ren = () => h.mail.sent.filter(m => m.to === 'restricted@example.co.ke' && /Renewal/i.test(m.subject));
  for (let i = 0; i < 60 && !ren().length; i++) await new Promise(r => setTimeout(r, 50));
  /* MK-A2's own end date is 400 days off: a "Renewal in 90 days" mail can come only from the date
     the hidden amendment set */
  const dated = ren().filter(m => /\b90\b/.test(m.subject) || (m.subject + m.text).includes(IN90));
  assert.equal(dated.length, 0, 'the owner outside the private stream was mailed the end date the private amendment set: '
    + dated.map(m => m.subject).join(' | '));
});
