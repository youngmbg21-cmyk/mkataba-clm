/* DEEP CHECK ROUND 11 — R11-5 (found 30 Nov 2026). Run: node --test test/f1305-deep-check-r11-5-duty-refusals-svenska.test.js
   THE PROMISE: every refusal the server says reaches the reader in their language (srvMsg) — on their page and ours.
   THE GAP: Who does what's refusals (the clause still argued, the paper not saying whose, signed, not read, the line
   gone, an adviser's link, an answer that could not be read) are said in English to a Swedish reader, on both seats. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const I = require('../js/i18n.js');
const sv = fn => { const was = global.currentUser; try { global.currentUser = () => ({ lang: 'sv' }); return fn(); } finally { global.currentUser = was; } };
const SAID = {
  'not read yet': 'Jambo has not read the duties on this contract yet.',
  'signed': 'This contract is signed. Its duties are the paper now.',
  'line gone': 'That line is no longer in the reading. Open the page again.',
  'whose not said': 'The paper does not say whose job this is. Settle it in Redlines first.',
  'clause argued': 'This clause is still being argued in Redlines. It can be ticked once it is settled.',
  'side': 'That side cannot answer here.',
  'adviser': 'An adviser\'s link cannot answer for a party.',
  'unreadable answer': 'That answer could not be read.',
};
test('R11-5 Who does what\'s refusals read in Svenska', () => {
  const english = Object.entries(SAID).filter(([, en]) => sv(() => I.srvMsg(en)) === en).map(([k]) => k);
  assert.deepEqual(english, [], 'still said in English to a Swedish reader: ' + english.join(' · '));
});
test('R11-5 [control] the server says exactly these words', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'server', 'server.js'), 'utf8');
  for (const en of Object.values(SAID)) assert.ok(src.includes(en.replace(/'/g, '\\\'')) || src.includes(en), 'the server no longer says: ' + en);
});
