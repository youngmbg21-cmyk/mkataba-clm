/* f1407 — REQUEST TO CONTRACT, STEP 2 ROUND D: DROPDOWNS AND FILTERS SEEN, NEVER OVERLAPPING (brief of 2 Dec 2026, Part B).
   AT THE PARENT every check below fails.
     18 "From a request" the Stripe way (owner's pick by name): its own row above the ask box, a pill with the count; a
        table under it (filter, All · Late, Request · Asked by · Paper · Waiting); closed by a second press, Esc, a press
        or typing elsewhere
     19 one pop-up at a time across HaTi (popOneOpen): the shared dropdown, the date picker, the contract's More, the
        Builder's More, the paper's actions and the picker each close the one open before
     20 a dropdown inside a pop-up never covers its buttons (its room ends above the foot row) and Escape changes nothing
     21 the server's refusals at Publish are one list in the dialog, never a pile of alerts; warnings one alert
     22 Requests: the filter chips and + Asked by are plainly buttons; a request that left the tab says where it went;
        the Builder's Blanks chips are on top, sticky, with the count still owed
   WHO MUST NOT: the picker is drawn only for who may draft (intakeDraftable asks canEdit) and never when the sheet came
   from a request. */
'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const WZ = R('js/wizard.js'), CORE = R('js/core.js'), TB = R('js/views/templatebuilder.js'), IK = R('js/views/intake.js'), H = R('index.html');

describe('f1407 18 the request picker, the Stripe way', () => {
  test('its own row above the ask box; never in the tab row', () => {
    assert.match(WZ, /\$\{naFromReqHtml\(\)\}<div class="na-askbox">/);
    assert.doesNotMatch(WZ, /\$\{naNewPaperDoorHtml\(\)\}<\/div>\$\{naFromReqHtml\(\)\}/);
    assert.match(WZ, /<button type="button" id="na-fromreq-btn" class="na-fromreq-pill" aria-haspopup="dialog" aria-expanded="false">/);
    assert.match(WZ, /if\(o\.fromRequest\|\|typeof intakeDraftable!=='function'\) return '';/);
  });
  test('the table: filter, All · Late, four columns, a row starts the draft', () => {
    const t = WZ.slice(WZ.indexOf('function naFromReqTableHtml('), WZ.indexOf('let _naFr=null;'));
    for (const k of ['na_fr_filter', 'na_fr_all', 'na_fr_late', 'na_fr_c_req', 'na_fr_c_by', 'na_fr_c_paper', 'na_fr_c_wait']) assert.ok(t.includes(k), k);
    assert.match(WZ, /naFromReqClose\(\);\s*if\(onPick\)\{ onPick\(id\); return; \}\s*if\(typeof intakeDraft!=='function'\) return; closeModal\(\); setTimeout\(\(\)=>intakeDraft\(id\),0\);/,
      'a row starts the draft, or hands the request to the caller that opened the picker (From nothing, #1212)');
  });
  test('closed by a second press, Esc, a press outside, typing outside; one at a time', () => {
    const f = WZ.slice(WZ.indexOf('function naFromReqToggle('), WZ.indexOf('/* THE CURRENCY A SENTENCE'));
    assert.match(f, /if\(naFromReqClose\(\)\) return;/);
    assert.match(f, /window\.popOneOpen\(naFromReqClose\)/);
    assert.match(f, /e\.key==='Escape'/); assert.match(f, /addEventListener\('pointerdown',out,true\)/); assert.match(f, /addEventListener\('input',typed,true\)/);
  });
  test('styled with HaTi\'s tokens', () => { assert.match(H, /#na-root \.na-fr-pop\{position:absolute;left:0;top:calc\(100% \+ 6px\);z-index:var\(--z-menu\)/); });
});

describe('f1407 19 one pop-up at a time', () => {
  test('one keeper, and every opener says it is opening', () => {
    assert.match(R('js/components.js'), /function popOneOpen\(close\)\{\n\s*const prev = _popOneClose; _popOneClose = close \|\| null;\n\s*if \(prev && prev !== close\)/);
    assert.match(CORE, /window\.popOneOpen\(selectMenuClose\)/);
    assert.match(CORE, /window\.popOneOpen\(\(\)=>datePickClose\(false\)\)/);
    assert.match(R('js/paperdesk.js'), /window\.popOneOpen\(pdActsPopClose\)/);
    assert.match(TB, /window\.popOneOpen\(tbMoreClose\)/);
    assert.match(R('js/views/contract.js'), /if\(!open&&typeof window\.popOneOpen==='function'\) window\.popOneOpen\(shut\);/);
  });
});

describe('f1407 20 a dropdown in a pop-up', () => {
  test('its room ends above the pop-up\'s buttons; a longer list scrolls', () => {
    assert.match(CORE, /const foot = dlg \? dlg\.querySelector\('\.lgp-ft, \.lgp-foot, \.dlg-foot, \[data-dlg-foot\], footer'\) : null;/);
    /* RE-POINTED 3 Dec 2026 (MK-527 fix 11): clear of the buttons first, then above, then the whole window; only with no
       room anywhere does the list scroll (measured in test/f1421-the-twelve-fixes.test.js) */
    assert.match(CORE, /if \(mh <= below\) up = false;\n  else if \(mh <= above\) up = true;\n  else if \(mh <= belowW\) up = false;\n  else if \(mh <= aboveW\) up = true;/);
  });
  test('Escape puts back what was chosen when the list opened', () => {
    assert.match(CORE, /if \(sel && was >= 0 && sel\.selectedIndex !== was\)\{ sel\.selectedIndex = was;/);
    assert.match(CORE, /_selMenuEl = box; _selMenuFor = sel; _selMenuWas = sel\.selectedIndex;/);
  });
});

describe('f1407 21 Publish says its refusals once, in the dialog', () => {
  test('no alert per problem; the check step lists them with Show', () => {
    assert.doesNotMatch(TB, /\(\(err\.data && err\.data\.problems\) \|\| \[err\.message\]\)\.forEach\(p => toast\(p, 'err'\)\)/);
    assert.doesNotMatch(TB, /\(r\.warnings \|\| \[\]\)\.forEach\(w => toast\(w, 'warn'\)\)/);
    assert.match(TB, /html: tbPubRefusedHtml\(st\.refused\) \+ tbPubLines\(st\.items\)/);
    assert.match(TB, /data-tb-pq-refused/);
  });
});

describe('f1407 22 filters plainly seen', () => {
  test('Requests: the chips and + Asked by are buttons, the chosen one in the applied-filter colour', () => {
    assert.match(H, /html\.lg-new \.ikn-page \.ikn-bar \.apn-tab\.is-chip\.is-on\{border-color:var\(--filter-on-edge\);background:var\(--filter-on-bg\);color:var\(--filter-on-ink\)/);
    assert.match(H, /html\.lg-new \.ikn-page \.ikn-by\{border-style:solid;border-color:var\(--color-neutral-400\)/);
  });
  test('a request that left the tab says where it went, with View', () => {
    assert.match(IK, /\$\{iknMovedHtml\(\)\}/); assert.match(IK, /iknMovedSet\(rid, 'drafted'\);/);
    assert.match(IK, /data-ikn-tab="\$\{esc\(m\.to\)\}" data-ikn-moved-go/);
  });
  test('the Builder\'s Blanks chips are on top, sticky, with the count still owed', () => {
    assert.match(TB, /return `\$\{top\}\$\{first\}\$\{proposed\}/);
    assert.match(H, /html\.lg-new #tb-page \.tb-blf-top\{position:sticky;top:0;/);
  });
});
