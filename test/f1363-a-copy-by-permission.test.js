'use strict';
/* f1363 — A COPY OF YOUR DATA IS TAKEN BY PERMISSION (owner, 1 Dec 2026: "is this the right thing to allow people to
   download without permission including what is attached?" → "make it by permission" → "build it").
   (1) the one rule, both hosts: an admin always; anyone else only with the per-person grant (off by default)
   (2) WHO MUST NOT, every door: GET /api/me/copy refuses without it (f782 3-0 drives it); the You page's button is grey
       with its reason and an Ask an admin; the phone's button too, and on a server the phone takes the server's copy,
       never a file it makes itself; the browser-made company file is an admin's on a server
   (3) an admin gives it on a person's page (existing and new), never on their own, never taken from an admin; the
       trail says so; every word in both books
   AT THE PARENT every test here fails. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('f1363 (1) the one rule on both hosts: an admin always, anyone else only with the grant', () => {
  const core = read('js/core.js');
  const m = core.match(/const mayTakeCopy = \(u\) => \{[\s\S]*?\};/);
  assert.ok(m, 'the browser\'s reading');
  const mayTakeCopy = new Function('currentUser', m[0] + '; return mayTakeCopy;')(() => null);
  assert.equal(mayTakeCopy({ role: 'admin' }), true);
  assert.equal(mayTakeCopy({ role: 'legal' }), false, 'off by default');
  assert.equal(mayTakeCopy({ role: 'viewer' }), false);
  assert.equal(mayTakeCopy({ role: 'legal', takeCopy: true }), true);
  assert.equal(mayTakeCopy({ role: 'viewer', takeCopy: true }), true, 'a viewer may be given it');
  /* re-pointed 2 Dec 2026: the publish line grew (colleagueEmailShown between); the name is still published */
  assert.match(core, /mayDecideStandards,mayTakeCopy,/, 'published');
  const srv = read('server/server.js');
  assert.match(srv, /const mayTakeCopyRow = u => !!u && \(u\.role === 'admin' \|\| Number\(u\.take_copy \|\| 0\) !== 0\);/, 'the server\'s wall, the same rule');
  assert.match(srv, /addColumnIfMissing\('users', 'take_copy', 'INTEGER NOT NULL DEFAULT 0'\);/, 'off by default on every record');
  assert.match(srv, /'holdContracts', 'decideStandards', 'takeCopy'\];/, 'an admin-only field');
});

test('f1363 (2) every door asks it: the You page, the phone, the browser-made file', () => {
  const st = strip(read('js/views/settings.js'));
  assert.match(st, /const may=!apiOn\|\|stCopyOn\(u\);/, 'the You card asks');
  assert.match(st, /disabled aria-disabled="true" title="\$\{esc\(i18t\('st_copy_ask_sub'\)\)\}"/, 'grey, with its reason');
  assert.match(st, /data-st-ask-head="copy"/, 'and Ask an admin beside it');
  assert.match(st, /const mayCopy=!api\|\|stCopyOn\(u\);/, 'the new look\'s row asks');
  assert.match(st, /who:'admins', affects:'sdd_affects_you'/, 'its panel says an admin decides, and it affects only you');
  assert.match(st, /async function stMyCopyDownload\(btn\)\{[\s\S]{0,260}if\(me&&!stCopyOn\(me\)\)\{ toast\(i18t\('st_copy_ask_sub'\),'warn'\); return; \}/, 'a press without it is said, never sent');
  assert.match(st, /function settingsExportBackup\(\)\{\s*if\(typeof API_MODE==='function'&&API_MODE\(\)&&!\(typeof isAdmin==='function'&&isAdmin\(\)\)\)\{ toast/, 'the browser-made company file is an admin\'s on a server');
  const ph = strip(read('js/mobile.js'));
  assert.match(ph, /\|\|mayTakeCopy\(\)\)\s*\?`<button class="m-btn m-btn-quiet" style="margin-top:14px" data-m-act="acct-backup">/, 'the phone draws it only for who may');
  assert.match(ph, /disabled aria-disabled="true">\$\{i18t\('set_export_backup'\)\}<\/button><div class="m-note"[^>]*>\$\{i18t\('st_copy_ask_sub'\)\}/, 'else grey with its reason');
  assert.match(ph, /if\(k==='acct-backup'\)\{\s*if\(window\.API_MODE&&API_MODE\(\)\)\{ if\(window\.stMyCopyDownload\) stMyCopyDownload\(b\); return; \}/, 'on a server the phone takes the server\'s copy');
});

test('f1363 (3) an admin gives it on a person\'s page; never taken from an admin; said in the trail; both books', () => {
  const st = strip(read('js/views/settings.js'));
  assert.match(st, /<input id="tm-copy" type="checkbox"/, 'the tick on an existing person\'s page');
  assert.match(st, /row\('viewer legal',tick\('tm-copy',stCopyOn\(u\)/, 'and on a new person\'s');
  assert.match(st, /if\(copyChanged\) patch\.takeCopy=copyTo;/, 'saved');
  assert.match(st, /if\(gc&&role!=='admin'\) after\.takeCopy=!!gc\.checked;/, 'saved for a new person');
  const srv = read('server/server.js');
  assert.match(srv, /if \(role === 'admin' && !b\.takeCopy\)\s*return no\(400/, 'never taken from an admin');
  assert.match(srv, /said\.push\(`may download a copy of their data: \$\{yn\(b\.takeCopy\)\}`\)/, 'kept in the trail');
  const i18n = read('js/i18n.js');
  for (const k of ['st_copy_on', 'st_copy_off', 'st_copy_note', 'st_copy_admin', 'st_copy_ask', 'st_copy_ask_sub', 'st_ask_copy_words', 'st_sum_g_copy'])
    assert.equal((i18n.match(new RegExp('\\n    ' + k + ': ', 'g')) || []).length, 2, k + ' in both books');
});
