'use strict';
/* f1297 — THE SERVER READS A SIGNED COPY THE WAY THE PAGE DOES (29 Nov 2026, found while merging PR #1095).
   Since Deep Check R7-6 the server reads the handed-over Word file and the signed copy itself. Two rules the page
   applies were missing there, so a signed copy the page called "Same wording as agreed" was refused on filing as
   different words: (1) their company beside the document's TITLE is design, not a changed word; (2) a blank they
   FILLED IN ("Name: ______" → "Name: Wanjiru Kamau") is an answer, not a change. Both rules now live in js/outside.js
   once (ohIsTitleLine / ohAgreedLines, and the blank reader required where the page's is absent), and the server's
   comparison reads the agreed lines through them. Fails on the parent: ohAgreedLines does not exist there. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const O = require('../js/outside.js');

const AGREED = ['SUPPLY AGREEMENT', 'This Agreement is made between Kijani Foods Ltd and Highland Corporate Ltd.',
  '1. Term. This Agreement is effective from 1 October 2026.', '2. Delivery. The Supplier shall deliver the Goods to: ______________________',
  'Name: ______________________'].join('\n');
const SIGNED = ['KIJANI FOODS LTD — SUPPLY AGREEMENT', 'This Agreement is made between Kijani Foods Ltd and Highland Corporate Ltd.',
  '§1 Term. This Agreement is effective from 1 October 2026.', '§2 Delivery. The Supplier shall deliver the Goods to: Warehouse 4, Nairobi',
  'Name: Wanjiru Kamau'].join('\n');

test('f1297 (1) the agreed lines, read as the server reads them, call the signed copy the same — its title and its filled blanks', () => {
  assert.equal(typeof O.ohAgreedLines, 'function');
  const r = O.outsideCompare(O.ohAgreedLines(AGREED, 'Supply agreement'), SIGNED, {});
  assert.equal(r.same, true, JSON.stringify((r.changed || []).map(c => c.i)));
  assert.equal(r.fillCount, 2);
});
test('f1297 (2) [control] a real changed word is still a difference', () => {
  const r = O.outsideCompare(O.ohAgreedLines(AGREED, 'x'), SIGNED.replace('1 October 2026', '1 March 2027'), {});
  assert.equal(r.same, false);
});
test('f1297 (3) the title rule is one rule: the page and the server both ask ohIsTitleLine', () => {
  const page = fs.readFileSync(path.join(__dirname, '..', 'js/views/handover.js'), 'utf8');
  const srv = fs.readFileSync(path.join(__dirname, '..', 'server/server.js'), 'utf8');
  assert.match(page, /ohIsTitleLine\(text, \{ h1:/);
  assert.match(srv, /outsideCompare\(ohAgreedLines\(agreed/);
  assert.equal(O.ohIsTitleLine('1. Term. This Agreement', {}), false, 'a numbered clause is never the title');
});
