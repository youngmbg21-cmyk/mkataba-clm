'use strict';
/* f1361 — THE CONTRACT NUMBER COMES FIRST ON THE PHONE'S CONTRACTS LIST TOO (new-changes check G1, 1 Dec 2026; #1158).
   The owner: "switch it so that the contract number comes first" — #1158 turned the computer's Contracts list line to
   "MK-177 · Mkataba Logistics"; the phone draws its own list (a renderer's fix does not reach the phone) and still read
   "Mkataba Logistics · MK-177". Red at the parent: the phone's line puts the party first. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('f1361 the phone\'s Contracts list line reads "number · party", as the computer\'s', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js/mobile-screens.js'), 'utf8');
  const a = src.indexOf('class="m-reg-row" data-m-open="${mEsc(c.id)}"');
  assert.ok(a > 0, 'the phone\'s Contracts list row');
  const row = src.slice(a, src.indexOf('</button>', a));
  assert.match(row, /<span class="m-row-sub">\$\{window\.refHtml\?refHtml\(c\)\+' · ':''\}\$\{mEsc\(\(typeof cParty==='function'\?cParty\(c\):c\.counterparty\)\|\|i18t\('home_no_counterparty_yet'\)\)\}<\/span>/);
  /* the computer's own line, as #1158 left it */
  const reg = fs.readFileSync(path.join(__dirname, '..', 'js/views/register.js'), 'utf8');
  assert.match(reg, /<span class="reg-sub">\$\{placeRows\?`\$\{refLine\}/);
});
