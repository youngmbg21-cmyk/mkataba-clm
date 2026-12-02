'use strict';
/* f1369 — CHECKS BEFORE JAMBO READS (the in-house counsel test, 1 Dec 2026; owner's picks "checks before reading" and
   "NDA core-clause check"): HaTi reads the paper itself, with no model, and says on the Plan tab what it is missing —
   a skipped clause number, a schedule with nothing under it, spaces still to fill, and for an NDA a missing duty of
   secrecy, missing exclusions or no survival period. Nothing found is said too, naming what was checked.
   AT THE PARENT every test here fails (no js/precheck.js, no line on the Plan tab). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const P = () => require('../js/precheck.js');
const pad = 'The parties agree as follows and nothing in this wording is a placeholder of any kind. '.repeat(4);

test('f1369 (1) a skipped clause number, never a list of years or the schedules\' own restart', () => {
  const { precheckGaps } = P();
  assert.deepEqual(precheckGaps('1. Scope\n2. Fees\n4. Term\n5. Law').map(x => x.n), ['3']);
  assert.deepEqual(precheckGaps('1. A\n2. B\n3. C\n1. Schedule item\n3. Another'), [], 'a restart at 1 is a new list');
  assert.deepEqual(precheckGaps('1. A\n2. B\n9. C'), [], 'a big jump is another list, not missing clauses');
  assert.deepEqual(precheckGaps('Clause 1. A\nClause 2. B\nClause 4. D').map(x => x.between), [['2', '4']]);
  assert.deepEqual(precheckGaps('1. A\n3. C'), [], 'two numbers say nothing');
  /* the second review: a heading alone on its line, a list of parties first, a sentence naming a clause, an address */
  assert.deepEqual(precheckGaps('Clause 1\nDefinitions\nClause 2\nTerm\nClause 4 shall apply\nClause 5\n12 Main Street').map(x => x.n), ['3', '4']);
  assert.deepEqual(precheckGaps('1. Acme Ltd\n2. Beta AB\n1. Definitions\n2. Term\n3. Fees\n5. Law').map(x => x.n), ['4'], 'the longest run is the clauses');
  assert.deepEqual(precheckGaps('§ 1 Parter\n§ 2 Tid\n§ 4 Lag').map(x => x.n), ['3'], 'Swedish §');
  assert.deepEqual(precheckGaps('1. A\r\n1.1 x\r\n2. B\r\n3. C'), [], 'sub-clauses and Windows line ends');
});

test('f1369 (2) a schedule heading with nothing under it; a sentence that names one is not a heading', () => {
  const { precheckSchedules } = P();
  const t = 'Fees are as set out in Schedule 2 and the parties shall pay them on time as agreed.\nSchedule 1 — Services\nThe Supplier shall deliver the parcels each working day to the sites listed.\nSchedule 2 — Price\n[●]\nAnnex A\n';
  assert.deepEqual(precheckSchedules(t).map(x => x.name), ['Schedule 2 — Price', 'Annex A']);
  const contents = 'Schedule 1 — Services\nSchedule 2 — Price\n1. Body\nSchedule 1 — Services\nThe Supplier shall deliver the parcels each working day.\nSchedule 2 — Price\nThe price is one hundred thousand shillings a month.';
  assert.deepEqual(precheckSchedules(contents), [], 'a contents list is judged by the schedule itself');
  const hidden = 'Schedule 1 Services\nSchedule 2 Price\n1. Body text that goes on for a while here.\nSchedule 1 Services\nThe Supplier shall deliver parcels each working day.\nSchedule 2 Price\n';
  assert.deepEqual(precheckSchedules(hidden).map(x => x.name), ['Schedule 2 Price'], 'nor hides an empty one');
  assert.deepEqual(precheckSchedules('Appendix to this Agreement\nSchedule of payments\n'), [], 'a phrase is not a heading');
});

test('f1369 (3) spaces still to fill: the contract\'s own open blanks, or the placeholders left in the words', () => {
  const { precheckBlanks } = P();
  assert.deepEqual(precheckBlanks('Price: [●]. Start: [insert date].\nFee: ________', []), [{ k: 'blanks', n: 3 }]);
  assert.deepEqual(precheckBlanks('Signed: ______ Name: ______\nDate: ______', []), [], 'a signature line is where a hand writes');
  assert.deepEqual(precheckBlanks('the date is tbd by the board [...]', []), [], 'prose and an omission mark are not blanks');
  assert.deepEqual(precheckBlanks('Price: [●]. Again [●].', [{ value: '100' }]), [], 'filled in Details: the contract\'s own list wins over the marks left in the words');
  assert.deepEqual(precheckBlanks('All filled.', [{ value: '' }, { value: 'x' }]), [{ k: 'blanks', n: 1 }]);
  assert.deepEqual(precheckBlanks('All filled.', [{ value: 'x' }]), []);
});

test('f1369 (4) an NDA\'s three core clauses; only an NDA is asked them', () => {
  const { precheckNda, precheckPaper } = P();
  const full = pad + 'The Recipient shall keep the Information confidential. This does not apply to information in the public domain or independently developed. These obligations survive for three (3) years after termination.';
  assert.deepEqual(precheckNda(full), []);
  assert.deepEqual(precheckNda(pad + 'The Recipient shall not disclose the Information.').map(x => x.k), ['nda_excl', 'nda_survive']);
  assert.deepEqual(precheckNda(pad + 'Nothing about secrecy here at all.').map(x => x.k), ['nda_duty', 'nda_excl', 'nda_survive']);
  assert.deepEqual(precheckNda(pad + 'The Recipient agrees not to disclose the Information. Information generally available to the public or rightfully received from a third party is excluded. This survives termination.'), [], 'common English wording');
  assert.deepEqual(precheckNda(pad + 'Mottagaren ska iaktta sekretess. Information som är allmänt känd undantas. Åtagandet gäller i två år efter upphörandet.'), [], 'iaktta sekretess');
  const sv = pad + 'Mottagaren ska hålla informationen hemlig. Detta gäller inte information som är allmänt känd. Åtagandet gäller i två år efter avtalets upphörande.';
  assert.deepEqual(precheckNda(sv), [], 'Swedish wording is read too');
  assert.equal(precheckPaper(pad, { nda: false }).found.some(f => /^nda_/.test(f.k)), false, 'not an NDA: not asked');
  assert.deepEqual(precheckPaper(pad, { nda: true }).checked, ['numbers', 'schedules', 'blanks', 'nda']);
  assert.deepEqual(precheckPaper('', {}), { found: [], checked: [] }, 'no wording: nothing said');
});

test('f1369 (5) said on the Plan tab before a read and a read again; both books; the Handbook; the Brain; every harness', () => {
  const pd = read('js/paperdesk.js');
  assert.match(pd, /function pd2PreChecksHtml\(c\)\{/);
  assert.match(pd, /<p class="pd2-plan-sub">\$\{E\(T\('pd2_ro_before_s'\)\)\}<\/p>\$\{pd2WhoIsUsHtml\(c\)\}\$\{pd2PreChecksHtml\(c\)\}/, 'before the first read');
  assert.match(pd, /<p class="pd2-plan-sub">\$\{E\(T\('pd2_ra_s'\)\)\}<\/p>\$\{pd2PreChecksHtml\(c\)\}/, 'before a read again');
  assert.match(pd, /precheckPaper\(text, \{ blanks, nda \}\)/);
  assert.match(pd, /function pd2PreTextOf\(c\)\{[\s\S]{0,900}<\\\/\(\?:p\|div/, 'our paper keeps its lines (the plain reader runs them into one)');
  assert.match(pd, /text = pd2PreTextOf\(c\);/);
  assert.match(pd, /_pdTn\(theirs \? 'prc_blanks_theirs' : 'prc_blanks'/, 'their paper\'s spaces are said as theirs');
  const i18n = read('js/i18n.js');
  for (const k of ['prc_head', 'prc_none', 'prc_none_nda', 'prc_gap', 'prc_sched', 'prc_blanks_one', 'prc_blanks_other', 'prc_blanks_theirs_one', 'prc_blanks_theirs_other', 'prc_nda_duty', 'prc_nda_excl', 'prc_nda_survive', 'prc_more_one', 'prc_more_other'])
    assert.equal((i18n.match(new RegExp('^\\s*' + k + ':', 'mg')) || []).length, 2, k + ' in both books');
  assert.match(read('js/handbook.js'), /HaTi says what it found by reading the paper itself, with no AI \(\{ui:prc_head\}\)/);
  assert.match(read('js/brainmap.js'), /\['precheck', 'precheckPaper', 'read', 0\]/);
  assert.match(read('js/app.js'), /import '\.\/precheck\.js';/);
  for (const f of ['test/world.js', 'test/portalworld.js', 'test/chromium/redline.html', 'test/chromium/parity.html', 'test/chromium/room-shots.html', 'test/chromium/timeline.html'])
    assert.match(read(f), /precheck\.js/, f);
});
