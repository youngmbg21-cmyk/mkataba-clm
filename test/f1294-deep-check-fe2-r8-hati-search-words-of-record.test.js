/* DEEP CHECK ROUND 8 (second fresh eyes) — found 29 Nov 2026, not fixed.
   THE PROMISE (R8-7, owner's ruling): a contract filed on a signed copy whose words differ has THAT copy as its words of
   record — "search, Jambo and Discover alike" read signedCopy.text, never the agreed words.
   THE FAULT: the fix moved contractFullBody (the old search body) but not hsWordingOf, the ONE SEARCH OVER HaTi's own
   reader ("the stored body, else the file's text — contractFullBody's rule"). Its clause passages, and the passage a
   quote of Jambo's is located in (hsPassages(hsWordingOf(..)) in the quote checks), are still cut from the AGREED words:
   searching HaTi for the signed copy's "hundred and twenty" finds no clause; "thirty days" is offered as a quote of a
   paper of record that never says it. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { mkDocx, para } = require('./docxfix');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });
const AG = ['SUPPLY', '1. Nandi Dairy delivers milk.', '2. Payment within thirty days.'];
const docx = lines => Buffer.from(mkDocx(lines.map(l => para(l)).join(''))).toString('base64');

test('FE2-R8 the one search cuts its clause passages from the words of record', async () => {
  const id = 'MK-FE2-HS';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })], { signRoute: 'outside', redlineText: AG.join('\n') });
  const hand = await W.admin.raw('/api/contracts/' + id + '/handover', { method: 'POST', body: { act: 'hand',
    how: { kind: 'email', at: S.iso().slice(0, 10) }, channel: 'download', to: { name: '', email: '' }, note: '', agreedHash: 'h',
    agreedWords: 12, version: 1, signatoryId: 'us1', file: { filename: id + '-agreed.docx', content: docx(AG) } } });
  assert.equal(hand.status, 200, hand.text);
  const SIGNED = AG.map(l => l.replace('thirty', 'one hundred and twenty'));
  const up = await W.admin.json('/api/files', { method: 'POST', body: { name: 'signed.docx',
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    dataUrl: 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,' + docx(SIGNED) } });
  const boot = await W.admin.json('/api/bootstrap'); const me = boot.me || boot.user;
  let [c, v] = await S.get(W.admin, id);
  const at = S.iso();
  c.status = 'Signed';
  c.execution = { at, by: 'Amina Otieno', method: 'outside', offPlatform: true, via: 'paper', fileId: up.id };
  c.signedCopy = { at, file: { fileId: up.id, name: 'signed.docx' }, everyone: true, compare: { same: false },
    text: SIGNED.join('\n'), differs: { by: { id: (me.user || me).id, name: (me.user || me).name }, why: 'They changed the payment days; we accept.' } };
  const r = await S.put(W.admin, c, v);
  assert.equal(r.status, 200, 'filed by the admin with a reason: ' + r.text);
  [c] = await S.get(W.admin, id);
  assert.match(String(c.signedCopy.text), /hundred and twenty/, 'the words of record are the signed copy\'s');
  const hs = await W.admin.json('/api/hati-search?q=' + encodeURIComponent('hundred twenty') + '&kinds=clause');
  const mine = (hs.hits || []).filter(x => x.contractId === id);
  const old = await W.admin.json('/api/hati-search?q=' + encodeURIComponent('payment thirty days') + '&kinds=clause');
  const stale = (old.hits || []).filter(x => x.contractId === id && /thirty/i.test(String(x.quote || '')));   /* a passage still quoting the agreed words (a hit on "payment … days" in the signed words is right) */
  assert.ok(mine.length && !stale.length, `clause passages read the agreed words: "hundred twenty" → ${mine.length} hit(s); "thirty days" → ${JSON.stringify(stale.map(x => x.quote))}`);
});
