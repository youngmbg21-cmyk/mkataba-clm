/* DEEP CHECK ROUND 10 (fresh eyes) — found 30 Nov 2026 (R10-9). Run: node --test test/f1302-deep-check-fe-r10-code-words-svenska.test.js
   THE PROMISE: a refusal says why and what to do next, in English AND Swedish (srvMsg: SRV_MSG, SRV_MSG_PREFIX,
   SRV_MSG_PATTERN).
   THE GAP: the sentences the code routes say had no Swedish, so a Swedish guest was told in English that a code was
   wrong and how many tries are left, that the tries ran out, and that a link has no address to send a code to. The
   code screen (portalCodeScreen) printed these answers as they came from the server, without srvMsg. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../js/i18n.js');
const sv = fn => { const was = global.currentUser; try { global.currentUser = () => ({ lang: 'sv' }); return fn(); } finally { global.currentUser = was; } };
const SAID = {
  'a wrong code, tries left (verify-otp)': 'Incorrect code — 4 attempts left before you need a new code.',
  'a wrong code, one try left (verify-otp)': 'Incorrect code — 1 attempt left before you need a new code.',
  'a wrong code, the last try (verify-otp)': 'Incorrect code — that was the last attempt. Request a new signing code.',
  'too many wrong codes (verify-otp)': 'Too many incorrect attempts on this code. Request a new signing code and try again.',
  'no address to send a code to (otp)': "This link was issued without a named email address, so a signing code cannot be sent. Ask the sender to reissue the link to the signer's own email address.",
};
test('FE-R10 the guest-link and code refusals read in Svenska', () => {
  const english = Object.entries(SAID).filter(([, en]) => sv(() => I.srvMsg(en)) === en).map(([k]) => k);
  assert.deepEqual(english, [], 'still said in English to a Swedish reader: ' + english.join(' · '));
  assert.match(sv(() => I.srvMsg(SAID['a wrong code, tries left (verify-otp)'])), /\b4\b/, 'the number of tries is kept');
});
test('FE-R10 [control] a code sentence that has its Swedish does translate', () => {
  const en = 'Code expired — request a new one';
  assert.notEqual(sv(() => I.srvMsg(en)), en);
});
test('FE-R10 the code screen says the server\'s answer through srvMsg', () => {
  const P = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'portal.js'), 'utf8');
  const screen = P.slice(P.indexOf('function portalCodeScreen('), P.indexOf('function renderSharePortal'));
  assert.ok(!/say\(\(j&&j\.error\)\|\|/.test(screen), 'an answer is printed as the server wrote it');
  assert.ok((screen.match(/srvMsg\(j\.error\)/g) || []).length >= 2);
});
