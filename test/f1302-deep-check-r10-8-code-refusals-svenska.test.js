/* DEEP CHECK ROUND 10 — R10-8 (found 30 Nov 2026). Run: node --test test/f1302-deep-check-r10-8-code-refusals-svenska.test.js
   THE PROMISE: every refusal the server says reaches the reader in their language (srvMsg), and a refusal says why.
   THE GAP: the code's own refusals on a named guest's link — "check it is you" on opening and on answering, the
   reading copy a negotiation link alone may mint, the wrong or run-out code — are said in English to a Swedish reader. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const I = require('../js/i18n.js');
const sv = fn => { const was = global.currentUser; try { global.currentUser = () => ({ lang: 'sv' }); return fn(); } finally { global.currentUser = was; } };
const SAID = {
  'opening asks the code': 'Check it is you before this opens.',
  'answering asks the code': 'Check it is you before answering.',
  'ask for a code first': 'Request a code first',
  'the code ran out': 'Code expired — request a new one',
  'only a negotiation link mints a reading copy': 'Only a negotiation link can mint a view link — a view link cannot delegate, and a signing link\'s holder was asked to sign, not to distribute',
};
test('R10-8 the code\'s refusals read in Svenska', () => {
  const english = Object.entries(SAID).filter(([, en]) => sv(() => I.srvMsg(en)) === en).map(([k]) => k);
  assert.deepEqual(english, [], 'still said in English to a Swedish reader: ' + english.join(' · '));
});
test('R10-8 [control] a sentence of the same area translates', () => {
  assert.notEqual(sv(() => I.srvMsg('This share link is no longer active')), 'This share link is no longer active');
});
