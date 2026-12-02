'use strict';
/* f1362 — WHO MAY TAKE A COPY OF THE DATA (owner's screenshot, 1 Dec 2026: "can any user export back up data?" — Jambo
   answered "Only admins … Viewers and editors cannot", ending in a stray `">`; "this seems to be incorrect").
   (1) The Handbook, which Jambo answers HaTi questions from, says every person signed in may download a copy of what
       they can see (You › Your data), and that the company's backup and the trail are admins' — the book said only the
       admins' half, so the answer was "only admins".
   (2) A stray tag closer after a closing quote at the very end of an answer is taken off, on both hosts.
   AT THE PARENT every test here fails. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('../js/handbook.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('f1362 (1) the Handbook says who may take a copy, both halves, in both books', () => {
  const ch = k => H.HANDBOOK_CHAPTERS.find(c => c.k === k);
  const c73 = ch('7.3'), c72 = ch('7.2');
  const step = c73.how.find(s => /\{ui:st_you_data\}/.test(s.en));
  assert.ok(step, '7.3 has the step for Your data');
  assert.match(step.en, /It is by permission: an admin ticks/, 'by permission, said (owner, 1 Dec 2026: "make it by permission")');
  assert.match(step.en, /admins\\?' only/, 'and the company backup and trail are the admins\'');
  assert.match(step.sv, /Det kräver tillåtelse/, 'in Swedish too');
  assert.ok(c73.words.en.includes('backup') && c73.words.en.includes('export'), 'found by the words people ask with');
  const s72 = c72.how.map(s => s.en).join(' ');
  assert.match(s72, /Data & backup \(admins only\)/, '7.2 says its half is the admins\'');
  assert.match(s72, /Anyone an admin allows takes a copy[^']*You › Your data \(chapter 7\.3\)/, 'and points to the other half');
  /* what the book says is what the server does: Your data is any signed-in person's, the backup and trail admins' */
  const srv = read('server/server.js');
  assert.match(srv, /app\.get\('\/api\/me\/copy', auth, \(req, res\) => \{\n  if \(!mayTakeCopyRow\(req\.user\)\) return res\.status\(403\)/, 'Your data asks the grant first');
  assert.match(srv, /app\.get\('\/api\/trail\/export', auth, admin,/, 'the trail is admins\'');
});

test('f1362 (2) a stray `">` at the end of an answer is taken off, on both hosts', () => {
  const pick = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name);
    const j = src.indexOf('\n}\n', i); return src.slice(i, j + 2); };
  const srvFn = new Function(pick(read('server/server.js'), 'answerTrim') + '; return answerTrim;')();
  const webFn = new Function(pick(read('js/ai.js'), 'aiAnswerTrim') + '; return aiAnswerTrim;')();
  for (const f of [srvFn, webFn]){
    assert.equal(f('See the Handbook chapter 7.2 for the full steps.">'), 'See the Handbook chapter 7.2 for the full steps.');
    assert.equal(f('He said "yes"'), 'He said "yes"', 'a real quotation keeps its marks');
    assert.equal(f('Use A > B'), 'Use A > B', 'a > in prose stays');
    assert.equal(f('See chapter 7.2 for the full steps."}'), 'See chapter 7.2 for the full steps.', 'a JSON closer left over is taken off too');
    assert.equal(f('Use the list ["a", "b"]'), 'Use the list ["a", "b"]', 'a bracket that closes its own opener stays');
  }
});
