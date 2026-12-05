'use strict';
/* f1368 — JAMBO READS FROM OUR SIDE, AND SAYS WHICH (the in-house counsel test, 1 Dec 2026: "the NDA was reviewed as if
   we were disclosing — we were receiving"; owner's pick: reuse Who pays whom and the NDA's direction; Jambo states our
   side at the top of each review).
   (1) ONE READER of our side, off the record only (ourSideOf: metadata.category, nda.dir), words both books
   (2) the server allow-lists it (readRoleClean) and says it to the model in the deep read and EVERY playbook check
       (readRoleSays; srvOurSideOf for checks the server runs itself); unknown is said, never guessed
   (3) the read and the check keep the side they were read as; What was found says it on its first line, with one door
       when none was on record, and says when the side has changed since
   AT THE PARENT every test here fails. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SRV = read('server/server.js');

test('f1368 (1) one reader of our side, from the record', () => {
  const src = read('js/payterms.js');
  const a = src.indexOf('const OUR_SIDE_NDA'), b = src.indexOf('\n}\n', src.indexOf('function ourSideWords')) + 3;
  const f = new Function('paySide', 'i18t', src.slice(a, b) + '; return { ourSideOf, ourSideSame, ourSideWords };')(
    c => ({ customer: 'customer', supplier: 'supplier' })[(c.metadata || {}).category] || null, k => k);
  assert.deepEqual(f.ourSideOf({ metadata: { category: 'customer' }, nda: { dir: 'theirs' } }), { pays: 'customer', nda: 'theirs' });
  assert.deepEqual(f.ourSideOf({ metadata: { category: 'lease' }, nda: { dir: 'sideways' } }), { pays: '', nda: '' }, 'never guessed');
  /* RE-POINTED 3 Dec 2026 (MK-527 fix 1, ONE stored meaning): pays names the OTHER company's kind — 'supplier' = they
     supply us, so WE are the customer; 'customer' = they buy from us, so we are the supplier */
  assert.equal(f.ourSideWords({ pays: 'supplier', nda: 'mutual' }), 'side_we_customer · side_nda_mutual');
  assert.equal(f.ourSideWords({ pays: 'customer', nda: '' }), 'side_we_supplier');
  assert.equal(f.ourSideWords({ pays: '', nda: '' }), '');
  assert.equal(f.ourSideSame({ pays: 'customer', nda: '' }, { pays: 'customer', nda: '' }), true);
  const i18n = read('js/i18n.js');
  for (const k of ['side_we_customer', 'side_we_supplier', 'side_nda_mutual', 'side_nda_ours', 'side_nda_theirs', 'pd2_fd_side', 'pd2_fd_side_none', 'pd2_fd_side_set', 'pd2_fd_side_moved'])
    assert.equal((i18n.match(new RegExp('^\\s*' + k + ':', 'mg')) || []).length, 2, k + ' in both books');
});

test('f1368 (2) the server allow-lists it and says it to the model; unknown is said, never guessed', () => {
  const a = SRV.indexOf('const READ_ROLE_PAYS'), b = SRV.indexOf('\n}\n', SRV.indexOf('function readRoleSays')) + 3;
  const f = new Function(SRV.slice(a, b) + '; return { readRoleClean, readRoleSays, srvOurSideOf };')();
  assert.deepEqual(f.readRoleClean({ pays: 'boss', nda: 'theirs', x: 1 }), { pays: '', nda: 'theirs' });
  /* RE-POINTED 3 Dec 2026 (MK-527 fix 1): the other company is our customer, so WE are the SUPPLIER */
  assert.match(f.readRoleSays({ pays: 'customer', nda: 'theirs' }), /we are the SUPPLIER[\s\S]*WE RECEIVE[\s\S]*never from the other party's seat/);
  assert.match(f.readRoleSays({ pays: 'supplier', nda: '' }), /we are the CUSTOMER/);
  assert.match(f.readRoleSays({}), /NOT ON THE RECORD: do not guess/);
  assert.deepEqual(f.srvOurSideOf({ metadata: { category: 'supplier' }, nda: { dir: 'ours' } }), { pays: 'supplier', nda: 'ours' });
  const bd = SRV.slice(SRV.indexOf("app.post('/api/ai/breakdown',"), SRV.indexOf("app.post('/api/ai/breakdown/point'"));
  assert.match(bd, /const role = readRoleClean\(req\.body && req\.body\.role\);/);
  assert.match(bd, /\$\{side === 'theirs' \? '' : readRoleSays\(role\)\}/, 'the deep read is told');
  assert.match(bd, /plan, role, \.\.\.aiNotice/, 'and says back what it allowed');
  assert.match(SRV, /async function aiPlaybookVerdicts\(key, \{ text, playbook, kind, note, before, role \}, meter\)/);
  assert.match(SRV, /Return via playbook_review\.\\n\\n\$\{readRoleSays\(role\)\}/, 'every playbook check is told');
  const calls = (SRV.match(/aiPlaybookVerdicts\(key,\s*\{[^{}]*\}/g) || []).filter(c => !/note, before, role \}$/.test(c) || /srvOurSideOf/.test(c));
  assert.ok(calls.length >= 6, 'every caller found: ' + calls.length);
  for (const c of calls) assert.match(c, /role(: srvOurSideOf\(\w+\))?\s*\}$/, 'every caller passes our side: ' + c.slice(0, 120));
});

test('f1368 (3) the read and the check keep the side; What was found says it first, with one door', () => {
  const bd = read('js/views/breakdown.js');
  assert.match(bd, /const role = \(typeof window\.ourSideOf === 'function'\) \? window\.ourSideOf\(live\) : null;/);
  assert.match(bd, /role: \(r\.role && typeof r\.role === 'object'\)/, 'the read keeps it');
  const pb = read('js/playbook.js');
  assert.match(pb, /role:\(typeof ourSideOf==='function'\)\?ourSideOf\(c\):undefined/);
  assert.match(pb, /role:\(r\.role&&typeof r\.role==='object'\)/, 'the check keeps it');
  const pd = read('js/paperdesk.js');
  assert.match(pd, /function pd2FoundSideHtml\(c\)\{/);
  assert.equal((pd.match(/\$\{pd2FoundSideHtml\(c\)\}/g) || []).length, 2, 'on both faces of What was found (points, and none)');
  assert.match(pd, /data-pd2-side-go="\$\{nda \? 'nda' : 'pays'\}"/, 'one door: the NDA\'s direction or who pays whom');
  assert.match(pd, /\[data-pd2-side-go\][\s\S]{0,300}ndaEditOpen\(id\)[\s\S]{0,120}pdKtFocus\(id, 'category'\)/, 'each its existing door, pressing nothing');
  assert.match(pd, /const may = typeof mayActOn !== 'function' \|\| mayActOn\(c\);/, 'a viewer is told, not given the door');
  assert.match(read('js/handbook.js'), /Its first line says which side he read it as/);
});
