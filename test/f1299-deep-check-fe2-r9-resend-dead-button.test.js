/* DEEP CHECK ROUND 9, FRESH EYES ON THE FIXES (29 Nov 2026). Run: node --test test/f1299-deep-check-fe2-r9-resend-dead-button.test.js
   THE FIX (R9-14): POST /api/shares/:token/resend now refuses (409) on a deal that is over — signed, declined,
   archived — asking srvNudgeRefusal.
   THE FAULT (half fixed): the Shares row still draws Resend as a live button on those deals. Its grey asks only the
   one link check with `keep` (hold, desk — and linkRefusal answers null on a signed deal outright) and the 'held'
   state, so the person presses a live-looking Resend and is told no: a dead button wearing a live one's clothes. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const S = require('./f1299-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

test('FE2-R9 Resend on an archived deal is refused by the server — and the row draws it grey', async () => {
  const id = 'MK-FE2RD1';
  await S.make(W, id, []);
  const a = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(a.status, 200, a.text);
  const [c, v] = await S.get(W.admin, id);
  c.archived = true;
  const p = await S.put(W.admin, c, v);
  assert.equal(p.status, 200, p.text);
  const r = await W.unrestricted.raw('/api/shares/' + a.json.token + '/resend', { method: 'POST', body: {} });
  assert.equal(r.status, 409, 'the server refuses a reminder on an archived deal: ' + r.text);
  const CORE = fs.readFileSync(path.join(__dirname, '..', 'js', 'core.js'), 'utf8');
  const at = CORE.indexOf('async function renderSharesSection(');
  const body = CORE.slice(at, CORE.indexOf('\n}\n', at)).replace(/\/\*[\s\S]*?\*\//g, '');
  const grey = body.slice(body.indexOf("s.channel==='email'?(()=>{"), body.indexOf('data-sh-resend="'));
  assert.match(grey, /isArchived|archived|Declined|negoExecuted|Signed|deal.*over/i,
    'the row draws Resend live on a deal the server will refuse it for (archived, declined, signed)');
});
