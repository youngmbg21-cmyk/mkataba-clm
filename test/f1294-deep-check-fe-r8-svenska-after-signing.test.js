/* DEEP CHECK ROUND 8 (fresh eyes) — found 29 Nov 2026, not fixed. Run: node --test test/f1294-deep-check-fe-r8-svenska-after-signing.test.js
   THE PROMISE: both languages carry every message involved — every refusal the server says is said in the reader's
   language (srvMsg: SRV_MSG, SRV_MSG_PREFIX, or SRV_MSG_PATTERN for a sentence with a name inside it).
   THE GAP: the refusals that guard a signed and an executed contract name the contract inside the sentence and have no
   pattern, so a Swedish reader is told in English why a save on a signed, half-signed or held contract was refused,
   why an executed contract cannot be deleted, why a status alone does not sign, why the signing route is fixed, and
   why Send again is refused (PUT /api/contracts/:id, DELETE /api/contracts/:id, POST …/distribute). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const I = require('../js/i18n.js');
const sv = fn => { const was = global.currentUser; try { global.currentUser = () => ({ lang: 'sv' }); return fn(); } finally { global.currentUser = was; } };
const SAID = {
  'executed — nothing signed may change (PUT)': 'MK-17 is executed — branding cannot be changed after signature. Record an amendment instead.',
  'one party signed — the wording waits (PUT)': 'MK-17 has already been signed by one party — the wording (redlineText) cannot be changed while the remaining signatures are outstanding. Restart the signing route to renegotiate, or record an amendment once it is executed.',
  'on hold — frozen (PUT)': 'MK-17 is on hold for a dispute, so its wording and its negotiation are frozen (redlineText). Release the hold first if it should be worked on again.',
  'signed by its signers, not its status (PUT)': 'MK-17 is signed by its signers, not by its status. Sign it in Before you sign, or file a copy signed elsewhere through the handover.',
  'who runs the signing is fixed (PUT)': 'Signing has already started in HaTi on MK-17, so who runs the signing cannot change now.',
  'an executed contract is not deleted (DELETE)': 'MK-17 is executed and cannot be deleted. An executed agreement is a record; archive it or record a termination instead.',
  'Send again before it is executed (POST …/distribute)': 'Contract is not executed yet',
};
test('FE-R8 the refusals that guard a signed contract read in Svenska', () => {
  const english = Object.entries(SAID).filter(([, en]) => sv(() => I.srvMsg(en)) === en).map(([k]) => k);
  assert.deepEqual(english, [], 'still said in English to a Swedish reader: ' + english.join(' · '));
});
test('FE-R8 [control] a sentence of the same area that has its pattern does translate', () => {
  const en = 'MK-17 has been signed by at least one person, so it cannot go back to Draft. Restart the signing in Before you sign first if the wording has to be worked on again.';
  assert.notEqual(sv(() => I.srvMsg(en)), en);
});
