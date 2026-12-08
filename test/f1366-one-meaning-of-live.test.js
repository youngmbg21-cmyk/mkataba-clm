'use strict';
/* f1366 — ONE MEANING OF "LIVE", AND A CONTRACT THAT RENEWS ITSELF ROLLS ON (the in-house counsel test, 1 Dec 2026:
   "'Live contracts' includes unsigned drafts", "contracts that auto-renewed show as 'past end date'"; owner's pick
   "Signed only").
   (1) contractIsLive: signed (or executed) and not ended, not declined, not archived — one reading, read by the Board's
       figure and Home's slices
   (2) a contract that renews itself, its date passed with no notice served and no decision to let it lapse, is not
       "Expired" before the overnight run says so; one that was let lapse, or served notice, is
   (3) the overnight run rolls every contract the browser calls self-renewing (renewalType, autoRenew, autoRenewal)
   AT THE PARENT every test here fails. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const CORE = read('js/core.js');
const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

function readers(){
  const exp = CORE.match(/function contractExpired\(c\)\{[\s\S]*?\n\}/)[0];
  const live = CORE.match(/const contractIsLive = c => [\s\S]*?;\n/)[0];
  const win = { daysUntil: iso => Math.round((new Date(iso + 'T12:00:00') - new Date(day(0) + 'T12:00:00')) / 864e5), dateOnly: v => String(v || '').slice(0, 10) || null };
  const renews = c => { const m = (c && c.metadata) || {}; return m.renewalType === 'auto-renew' || m.autoRenew === true || m.autoRenewal === true; };
  return new Function('window', 'contractRenewsItself', 'negoExecuted', 'daysUntil', 'dateOnly', 'effectiveExpiry', exp + '\n' + live + '; return { contractExpired, contractIsLive };')(win, renews, () => false, win.daysUntil, win.dateOnly, undefined);
}

test('f1366 (1) live is signed and in force, one reading', () => {
  const { contractIsLive } = readers();
  assert.equal(contractIsLive({ status: 'Signed', expiry: day(30) }), true);
  for (const c of [{ status: 'Draft' }, { status: 'Under Review', expiry: day(30) }, { status: 'Declined' }, { status: 'Signed', archived: { at: 'x' } }, { status: 'Signed', expiry: day(-5) }])
    assert.equal(contractIsLive(c), false, JSON.stringify(c));
  assert.match(read('js/views/homeboard.js'), /live:    \{ n: inForce\.length, ids: inForce\.map\(c => c\.id\) \}/, 'the Board\'s figure reads it');
  /* RE-POINTED 2 Dec 2026 (owner: one definition each, js/bookcount.js): Home's live is the book's live, which asks
     contractIsLive (bookBrowserOpts) */
  assert.match(read('js/views/home.js'), /const live=cs\.filter\(c=>_bk\?_bkLive\.has\(c\.id\)/, 'and Home\'s slices');
  assert.match(read('js/bookcount.js'), /live: c => typeof W\.contractIsLive === 'function' \? !!W\.contractIsLive\(c\)/, 'the book\'s live is contractIsLive');
});

test('f1366 (2) a contract that renews itself is not "Expired" when its date passes, unless it was let go', () => {
  const { contractExpired } = readers();
  const base = over => Object.assign({ status: 'Signed', expiry: day(-3), metadata: {} }, over);
  assert.equal(contractExpired(base()), true, 'a fixed term ends');
  for (const m of [{ renewalType: 'auto-renew' }, { autoRenew: true }, { autoRenewal: true }])
    assert.equal(contractExpired(base({ metadata: m })), false, JSON.stringify(m) + ' renewed');
  assert.equal(contractExpired(base({ metadata: { autoRenew: true }, renewalDecision: { answer: 'lapse' } })), true, 'let lapse: it ended');
  assert.equal(contractExpired(base({ metadata: { autoRenew: true }, notice: { servedOn: day(-60) } })), true, 'notice served: it ended');
});

test('f1366 (3) the overnight run rolls every contract the browser calls self-renewing', () => {
  const srv = read('server/server.js');
  /* the pre-filter is the same three conditions (signed, no parent, the record says "auto"); since Rule 16 (8 Dec 2026) they are read in slices off the book instead of one SQL LIKE over every record */
  assert.match(srv, /r\.status === 'Signed' && !r\.parent_id && \/auto\/i\.test\(r\.json\)/);
  assert.match(srv, /const srvRenewsItself = c => \{ const m = \(c && c\.metadata\) \|\| \{\}; return m\.renewalType === 'auto-renew' \|\| m\.autoRenew === true \|\| m\.autoRenewal === true; \};/);
  assert.match(srv, /if \(!srvRenewsItself\(\{ metadata: m \}\)\) continue;/);
});

/* (4) EVERY PLACE THAT SAYS "LIVE" READS THE ONE RULE (a fresh-eyes review, 1 Dec 2026, found eleven that did not) */
test('f1366 (4) the server\'s twin: signed, in force, not an amendment; a stale "let it lapse" does not end a self-renewer', () => {
  const srv = read('server/server.js');
  const a = srv.indexOf('const srvRenewsItself'), b = srv.indexOf('\n}\n', srv.indexOf('function srvContractIsLive')) + 3;
  const dec = srv.slice(srv.indexOf('function srvRenewalDecision('), srv.indexOf('\n}\n', srv.indexOf('function srvRenewalDecision(')) + 3);
  const f = new Function('aiToday', 'RENEWAL_ANSWERS_SRV', 'const isExecutedRow = c => !!(c && ((c.execution && c.execution.at) || c.hash || c.status === \'Signed\'));\n'
    + dec + srv.slice(a, b) + '; return srvContractIsLive;')(() => day(0), ['renew', 'renegotiate', 'lapse']);
  const S = o => Object.assign({ status: 'Signed', metadata: {} }, o);
  assert.equal(f(S({ expiry: day(30) })), true);
  assert.equal(f(S({ status: 'Draft', expiry: day(30) })), false, 'a draft is not live');
  assert.equal(f(S({ parentId: 'MK-1', expiry: day(30) })), false, 'an amendment is part of its agreement');
  assert.equal(f(S({ expiry: day(-3) })), false, 'ended');
  assert.equal(f(S({ expiry: day(-3), metadata: { autoRenew: true } })), true, 'renewed itself');
  assert.equal(f(S({ expiry: day(-3), metadata: { autoRenew: true }, notice: { servedOn: day(-90) } })), false, 'notice served');
  assert.equal(f(S({ expiry: day(-3), metadata: { autoRenew: true }, renewalDecision: { answer: 'lapse', expiry: day(-3), decideBy: day(-30), notice: '0' } })), false, 'let lapse');
  assert.equal(f(S({ expiry: day(-3), metadata: { autoRenew: true }, renewalDecision: { answer: 'lapse', expiry: day(-200), decideBy: day(-230), notice: '0' } })), true, 'a lapse decided against an older end date is stale');
});

test('f1366 (5) the Contracts head and foot, the phone, the lessons, the packs, the parties, Jambo\'s figure and the monthly picture', () => {
  const reg = read('js/views/register.js');
  assert.equal((reg.match(/typeof contractIsLive==='function'\)\?contractIsLive\(c\)/g) || []).length >= 2, true, 'the list\'s head and foot');
  assert.match(read('js/mobile-screens.js'), /function mBookLine\(\)\{[\s\S]{0,200}contractIsLive\(c\)/, 'the phone\'s head');
  const ls = read('js/lesson.js');
  /* RE-POINTED 2 Dec 2026 (owner: the book's numbers, js/bookcount.js): the lesson reads the book's live */
  assert.match(ls, /const F = \{ live: B \? B\.live : X\.cs\.filter\(_lnInForce\)\.length/, 'the lesson\'s book figures');
  assert.match(ls, /s\.live != null\);/, 'a picture kept before the rule is never compared');
  const hb = read('js/views/homeboard.js');
  assert.match(hb, /function _hbLive\(c\)\{ return \(typeof contractIsLive === 'function'\) \? !!contractIsLive\(c\)/, 'the packs');
  assert.match(hb, /function hbSnapsSet\(list\)\{[^\n]*x\.live != null/, 'the live-over-time chart draws only pictures that kept the count');
  const cu = read('js/views/customers.js');
  assert.match(cu, /: inForce \? \{ tone: 'green', kind: 'done', k: 'cu_st_live' \}[\s\S]{0,120}k: 'cu_st_unsigned'/, 'a party with only unsigned papers is never marked Live');
  assert.equal((read('js/i18n.js').match(/cu_st_unsigned:/g) || []).length, 2, 'both books');
  const srv = read('server/server.js');
  /* RE-POINTED 2 Dec 2026 (owner: one definition each, js/bookcount.js): Jambo's live is the book's live, which asks
     srvContractIsLive on the server (srvBookOpts) and contractIsLive in the browser */
  assert.match(srv, /const B = bookFigures\(rows, srvBookOpts\(effOf, today\)\);/, 'Jambo\'s figure, server');
  assert.match(srv, /function srvBookOpts\(effOf, today\) \{[\s\S]{0,300}live: c => srvContractIsLive\(c, end\(c\), T\)/, 'the server\'s live');
  assert.match(read('js/ai.js'), /const B=\(typeof bookCountHere==='function'\)\?bookCountHere\(rows\):null;/, 'and browser');
  assert.match(srv, /if \(srvContractIsLive\(\{ \.\.\.c, status: r\.status[\s\S]{0,120}row\.inForce\+\+;/, 'the monthly picture keeps the count');
  assert.match(srv, /const live = ags\.filter\(f => srvContractIsLive\(f, endOf\.get\(f\.id\), today\)\);/, 'a party\'s facts');
  const home = read('js/views/home.js');
  assert.match(home, /const cov=copilotCoverage\(book\);/, 'coverage keeps its book (the phone\'s door lists the same)');
  assert.match(home, /const live = S\.book \|\| S\.live \|\| \[\];/, 'the map counts no-rate papers from the set its total adds');
});

test('f1366 (6) "renews itself" is one reading on every page', () => {
  for (const f of ['js/views/register.js', 'js/views/weekly.js', 'js/views/calendar.js', 'js/views/portfolio.js'])
    for (const line of read(f).split('\n').filter(l => /renewalType\)?\s*===?\s*'auto-renew'/.test(l)))
      assert.match(line, /contractRenewsItself\(/, f + ': ' + line.trim().slice(0, 120));
  assert.match(read('js/workshape.js'), /m\.autoRenew === true \|\| m\.autoRenewal === true \|\| m\.renewalType === 'evergreen'\) return 'standing';/);
});
