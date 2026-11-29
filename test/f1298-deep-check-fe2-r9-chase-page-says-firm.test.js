/* DEEP CHECK ROUND 9, FRESH EYES ON THE FIXES (29 Nov 2026). Run: node --test test/f1298-deep-check-fe2-r9-chase-page-says-firm.test.js
   THE FIX (R9-15): the route now decides the firmer letter itself — only after a first letter it stamped as delivered
   (`chaseMailedAt`) — and answers `firm`.
   THE FAULT (half fixed): the page still decides "firmer" on its own stamp `o.chasedAt` (written whatever the mail
   did, f255): the confirm says "Send them a firmer chase?", the Send screen's reminder (`_obr.firm`) and the worklist
   say "Chase again", and History is written "Chased again, more firmly" — while the route sends the plain FIRST letter
   (firm:false). The record says a firmer letter went that never did; the route's `firm` answer is never read. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const S = require('./f1298-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

test('FE2-R9 the page and the route agree which letter a chase sends', async () => {
  const id = 'MK-FE2CF1';
  /* the page's record of a first chase whose mail was refused: chasedAt, no chaseMailedAt */
  const duty = { id: 'ob-cert', desc: 'Deliver the insurance certificate', due: '2026-01-15', party: 'theirs', status: 'open', chasedAt: '2026-11-20', chasedBy: 'Unrestricted Legal' };
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { counterpartyEmail: 'grace@client.co.ke', obligations: [duty] });
  h.mail.setMode('ok'); h.mail.sent.length = 0;
  const r = await W.unrestricted.raw('/api/contracts/' + id + '/chase', { method: 'POST', body: { obligationId: 'ob-cert', firm: true } });
  assert.equal(r.json.firm, false, 'the route sends the plain first letter here');
  const OB = fs.readFileSync(path.join(__dirname, '..', 'js', 'obligations.js'), 'utf8');
  const at = OB.indexOf('async function obligationChase(');
  const body = OB.slice(at, OB.indexOf('\n}\n', at)).replace(/\/\*[\s\S]*?\*\//g, '');
  const pageFirm = /const firm = !!o\.chasedAt;/.test(body);
  const readsAnswer = /r\.firm/.test(body);
  assert.ok(!pageFirm || readsAnswer,
    'the page asks "Send them a firmer chase?" and writes "Chased again, more firmly" off its own chasedAt, while the route sent the first letter');
});
