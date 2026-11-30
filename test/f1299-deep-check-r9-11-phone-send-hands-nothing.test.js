/* DEEP CHECK ROUND 9 — R9-11 (found 29 Nov 2026, not fixed). Run: node --test test/f1299-deep-check-r9-11-phone-send-hands-nothing.test.js
   THE PROMISE: every step starts the next (Flow rule 4) and the phone reads as the desktop: a send that reached them
   makes it their move, and the version "as it went out" is on the list (the Send screen's handOver).
   THE FAULT: the phone's share sheet (mShareCreate) only moves the contract out of Draft: no negoHandOver, no
   captureVersion. After a negotiation link goes from the phone, Needs you and the Dossier still say it is our move,
   the reminder (Remind) never shows, and "go back to what we sent them" has no version. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = fs.readFileSync(path.join(__dirname, '..', 'js', 'mobile-contract.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

test('R9-11 a negotiation link sent from the phone hands the turn over, as the desktop does', () => {
  const i = M.indexOf('async function mShareCreate('); const f = M.slice(i, M.indexOf('\n}\n', i));
  assert.ok(i > 0, 'the phone\'s send');
  assert.match(f, /negoHandOver\(|shareHandOver\(/, 'the phone\'s send never hands the turn to them');
});
