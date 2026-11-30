/* DEEP CHECK ROUND 9, FRESH EYES (found 29 Nov 2026, not fixed). Run: node --test test/f1299-deep-check-fe-r9-chase-said-unsent.test.js
   THE PROMISE: "sent" means sent — a record, History line or count says a message went only when the provider took
   it; every send leaves a History line the SERVER writes (flow rule 8); and the firmer second chase quotes the day we
   first wrote, which must be a day a letter really left.
   THE FAULT: the obligation chase is recorded by the BROWSER, before the mail is tried and whatever happens to it
   (obligationChase stamps o.chasedAt and logs "Chased: …" first, then calls the route). The route itself
   (POST /api/contracts/:id/chase) writes nothing on the record. So a chase the provider refused, or one with no
   address on file, reads "Chased" in History and on every duty row, and the next press sends the FIRMER letter —
   "Second reminder … We wrote to you on <day>" — about a first letter that never left. The route takes `firm` on
   the body's word and says "We wrote to you on" even where the stored duty shows no chase at all. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const S = require('./f1299-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

const duty = { id: 'ob-cert', desc: 'Deliver the insurance certificate', due: '2026-01-15', party: 'theirs', status: 'open' };
async function withDuty(id) {
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { counterpartyEmail: 'grace@client.co.ke', obligations: [duty] });
  const [c] = await S.get(W.admin, id);
  assert.ok((c.obligations || []).some(o => o && o.id === 'ob-cert'), 'the duty is on the stored contract');
}

test('FE-R9 a chase the provider took leaves a History line the server wrote', async () => {
  const id = 'MK-FECH1';
  await withDuty(id);
  h.mail.setMode('ok'); h.mail.sent.length = 0;
  const r = await W.unrestricted.raw('/api/contracts/' + id + '/chase', { method: 'POST', body: { obligationId: 'ob-cert' } });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.json.emailSent, true, 'the chase went');
  const lines = (await S.trail(W, id)).filter(a => a && /chase/i.test(String(a.action || '') + ' ' + String(a.detail || '')));
  assert.ok(lines.length >= 1, 'a chase that reached the other side left no line on the contract\'s History — the record is the browser\'s alone');
});

test('FE-R9 a firmer chase never claims an earlier letter the record does not hold', async () => {
  const id = 'MK-FECH2';
  await withDuty(id);
  /* the first chase is refused by the provider — nothing left */
  h.mail.setMode('refuse'); h.mail.sent.length = 0;
  const r1 = await W.unrestricted.raw('/api/contracts/' + id + '/chase', { method: 'POST', body: { obligationId: 'ob-cert' } });
  assert.equal(r1.status, 200, r1.text);
  assert.equal(r1.json.emailSent, false, 'the first chase did not go');
  /* the page stamps chasedAt anyway, so its next press asks for the firmer letter */
  h.mail.setMode('ok'); h.mail.sent.length = 0;
  await W.unrestricted.raw('/api/contracts/' + id + '/chase', { method: 'POST', body: { obligationId: 'ob-cert', firm: true } });
  const m = h.mail.sent.filter(x => /grace@client/.test(x.to));
  assert.equal(m.length, 1, 'the second chase went');
  assert.doesNotMatch(m[0].text, /We wrote to you on/, `the other side is told we wrote before, though no letter ever left: "${m[0].text.split('\n').find(l => /wrote/.test(l))}"`);
});

/* DECIDED (owner, 30 Nov 2026, "use your recommendations"): a duty is marked Chased only when the email left — the
   page takes the route's stamp, never its own, on a server (f1300 drives the route). */
test('FE-R9 the page stamps "Chased" only once the route says the mail went', () => {
  const OB = fs.readFileSync(path.join(__dirname, '..', 'js', 'obligations.js'), 'utf8');
  const at = OB.indexOf('async function obligationChase(');
  const body = OB.slice(at, OB.indexOf('\n}\n', at)).replace(/\/\*[\s\S]*?\*\//g, '');
  const call = body.indexOf('/chase`');
  const local = body.indexOf('if(!window.API_MODE || !API_MODE()){');
  assert.ok(call > 0 && local > 0 && local < call, 'both halves found');
  assert.doesNotMatch(body.slice(0, local), /o\.chasedAt = isoDay\(/, 'no stamp before it is known whether the mail goes');
  assert.match(body.slice(call), /if\(r && r\.emailSent && r\.stamp\) Object\.assign\(o, r\.stamp\);/);
});
