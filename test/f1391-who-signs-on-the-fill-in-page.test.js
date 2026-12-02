/* f1391 — WHO SIGNS, ON THE FILL IN PAGE (owner, 2 Dec 2026: "1" — the Board's "Fill in 2 details" opened a page that
   said "1 needed": the Board counts nobody named to sign (23 Oct 2026, "count signer in both"), the page never showed it).
   REVERSES 28 Nov 2026 "no signers here" for this one row.
     1 · the page's rows are the deal's details and, while nobody is named, one "Who signs" row (pdFormSheetRows)
     2 · the row has no box: its one button opens the signers' one door (openSignerPlanEditor)
     3 · it is counted: the line under the title, the door's count and the chips
   WHO MUST NOT: a Viewer reads the line with no button (may false); the form itself names no signer (no box, no save
   path). AT THE PARENT every check fails. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const PD = R('js/paperdesk.js'), I18 = R('js/i18n.js');
const fnBody = name => { const i = PD.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return strip(PD.slice(i, PD.indexOf('\n}\n', i) + 2)); };

test('1 the page reads its rows from pdFormSheetRows: the details, and the signers while nobody is named', () => {
  const f = fnBody('pdFormSheetRows');
  assert.match(f, /const rows = pdFormRows\(c\);/);
  assert.match(f, /pdOgFacts\(c\)\.find\(f => f && f\.kind === 'signer'\)/);
  assert.match(fnBody('pdFormHtml'), /const owed = pdFormSheetRows\(c\);/);
  assert.match(fnBody('pdFormRows'), /f\.kind !== 'signer'/, 'the details list itself is unchanged for its other readers');
  assert.match(PD, /const PD_FORM_GROUPS = \['money', 'dates', 'parties', 'signers', 'paper', 'terms'\];/);
});

test('2 no box: one button to the signers\' one door; a Viewer reads the line alone', () => {
  const f = fnBody('pdFormHtml');
  assert.match(f, /if \(f\.kind === 'signer'\) return `<tr class="pd-og-row pd-fm-row is-amb is-signer"/);
  assert.match(f, /\$\{may \? ` <button type="button" class="ui-btn ui-btn-sm" data-pd-fm-signers="\$\{E\(id\)\}">/, 'only where the reader may edit');
  const at = f.indexOf("if (f.kind === 'signer')"), sig = f.slice(at, f.indexOf('\n', at));
  assert.ok(!/<input|<select|pdOgBoxHtml/.test(sig), 'the form names no signer itself');
  assert.match(PD, /closest\(':is\(#ig-dock, \[data-pd-mid\]\) \[data-pd-fm-signers\]'\)[\s\S]{0,260}window\.openSignerPlanEditor\(c\)/);
});

test('3 it is counted wherever the page is counted', () => {
  assert.match(PD, /tr\.getAttribute\('data-pd-og-kind'\) !== 'signer' \|\| tr\.classList\.contains\('is-signer'\)/, 'the line under the title');
  assert.match(fnBody('pd2FormMidOpen'), /const n = pdFormSheetRows\(c\)\.filter\(f => !f\.read\)\.length;/);
  assert.match(fnBody('pdFormOpen'), /if \(!pdFormSheetRows\(c\)\.length\) return false;/, 'a door with only the signers owed still opens the page');
  for (const k of ['og_fm_signers', 'og_fm_signers_none', 'og_fm_signers_go'])
    assert.equal((I18.match(new RegExp('\\n\\s+' + k + ':', 'g')) || []).length, 2, k + ' in both books');
});
