/* FRESH EYES ON THE R7 FIXES (29 Nov 2026). Run: node --test test/f1293-deep-check-fe2-r7-svenska-gaps.test.js
   THE PROMISE: every refusal the server says is said in the reader's language (srvMsg: SRV_MSG, or SRV_MSG_PATTERN
   for a sentence with a name inside it).
   THE GAP: two of the round's new refusals carry a name or an address inside them and have no pattern, so a Swedish
   reader gets them in English: our signature out of turn (srvOurTurnRefusal) and a signing link to an address the
   route does not carry (POST /api/shares). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const I = require('../js/i18n.js');
const sv = fn => { const was = global.currentUser; try { global.currentUser = () => ({ lang: 'sv' }); return fn(); } finally { global.currentUser = was; } };

test('fe2-r7 "not your turn to sign yet" (our side, PUT) reads in Svenska', () => {
  const en = 'It is not your turn to sign yet — Grace Njeri signs before you on the agreed order.';
  assert.notEqual(sv(() => I.srvMsg(en)), en);
});
test('fe2-r7 "<address> is not on the signing order" (POST /api/shares) reads in Svenska', () => {
  const en = 'bob@client.co.ke is not on the signing order. Choose who signs from the signing order, or put this address on their step first.';
  assert.notEqual(sv(() => I.srvMsg(en)), en);
});
test('fe2-r7 sanity: a fixed sentence of the round does translate', () => {
  const en = 'This signing link is not tied to a signer on the agreed signing order, so it cannot carry a signature. Ask the sender for a fresh signing link.';
  assert.notEqual(sv(() => I.srvMsg(en)), en);
});
