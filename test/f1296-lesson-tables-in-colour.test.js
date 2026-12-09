'use strict';
/* f1296 — LESSON TABLES IN COLOUR, THE LEGORA + STRIPE WAY (owner's pick by name, 29 Nov 2026: "i never want to see
   bland charts … Go with Legora + Stripe").
   (1) renewals: a timeline of the decisions on top (a dot a day, red within a week, amber within a month), reaching as
       far as the decisions shown; rows with the stream's colour, the renew badge, the paper's own words and § where read
       (else "No renewal wording read yet"), a days-left pill lit by how soon; the foot counts this week and this month
       and names the streams;
   (2) every contract table carries its stream's colour down the row;
   (3) a list's head counts the list, never the whole book;
   (4) the sentence's numbers the new drawing shows pass the check; the words in both books.
   AT THE PARENT (a9164454b) the renewals table was three grey columns under "All contracts you can see · 194". */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const WP = require('../js/walkplan.js');
const LESSON = fs.readFileSync(path.join(__dirname, '..', 'js/lesson.js'), 'utf8');
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const OFF = { A: 1, B: 1, C: 20, D: 63, E: 400 };
const BOOK = [
  { id: 'A', name: 'Renewal No. 1', counterparty: 'Brava Africa', folder: 'proc', status: 'Signed', q: 'renews for a further 12 months unless either party gives notice' },
  { id: 'B', name: 'CUSTOMER INFORMATION REQUEST', counterparty: 'Brava Africa', folder: 'proc', status: 'Signed' },
  { id: 'C', name: 'SaaS — nShift', counterparty: 'nShift', folder: 'sales', status: 'Signed', self: true },
  { id: 'D', name: 'Freight', counterparty: '', folder: 'dist', status: 'Signed' },
  { id: 'E', name: 'Far one', counterparty: 'X', folder: 'corp', status: 'Signed' }];
function world(){
  const win = { i18t: (k, v) => k + (v ? JSON.stringify(v) : ''), i18tn: (k, n, v) => k + ':' + n + (v && v.day ? ':' + v.day : ''), langLocale: () => 'en-GB',
    canViewValues: () => true, mayActOn: () => true, isAdmin: () => false, currentUser: () => ({ id: 'u', role: 'editor', prefs: {} }),
    hbBook: () => BOOK, getContract: id => BOOK.find(c => c.id === id) || null, hmStageTone: () => 'var(--x)',
    renewalDecisionDate: c => day(OFF[c.id]), renewalDecided: () => false, daysUntil: d => Math.round((new Date(d + 'T12:00:00') - new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00')) / 864e5),
    contractRenewsItself: c => !!c.self, ovMapRenewal: c => ({ quote: c.q || '' }), pdKtSpanClause: c => (c.q ? '9' : ''),
    listStreamTone: k => ({ proc: 'violet', sales: 'steel', dist: 'amber', corp: 'gray' })[k] || 'gray', FOLDERS: { proc: { name: 'Procurement' }, sales: { name: 'Sales' }, dist: { name: 'Distribution' }, corp: { name: 'Corporate' } } };
  Object.assign(win, WP); win.window = win; vm.createContext(win); vm.runInContext(LESSON, win, { filename: 'js/lesson.js' });
  return win;
}
const frag = html => { const { JSDOM } = require('jsdom'); return JSDOM.fragment('<div>' + html + '</div>').firstChild; };

test('f1296 (1) renewals: timeline, coloured rows, the paper\'s words, the foot', () => {
  const w = world(), b = w.lessonBoard('renewals');
  assert.equal(b.renew, true); assert.equal(b.total, 5); assert.equal(b.week, 2); assert.equal(b.month, 1);
  assert.ok(b.span >= 400, 'the timeline reaches as far as the decisions shown');
  const d = frag(w.lessonBoardHtml(b, 0, 1e9));
  const dots = [...d.querySelectorAll('.lsn-rt-p')];
  assert.equal(dots.length, 4, 'a dot a day: 1, 20, 63 and 400 days');
  assert.match(dots[0].className, /is-r/); assert.match(dots[1].className, /is-a/);
  assert.equal(dots[0].textContent, '2', 'two decisions on one day say so on the dot');
  const rows = [...d.querySelectorAll('.lsn-rn-r')];
  assert.equal(rows.length, 5);
  assert.match(rows[0].getAttribute('style'), /--lsn-rn-tone:var\(--st-violet-dot\)/);
  assert.match(rows[2].getAttribute('style'), /--st-steel-dot/);
  assert.match(rows[0].querySelector('.lsn-rn-q').textContent, /§ 9.*renews for a further 12 months/);
  assert.match(rows[1].querySelector('.lsn-rn-q.is-none').textContent, /ls_rn_noquote/, 'nothing read: said so, nothing guessed');
  assert.match(rows[2].querySelector('.lsn-rn-b').className, /is-g/, 'renews by itself: green');
  assert.match(rows[0].querySelector('.lsn-rn-b').className, /is-a/, 'asks first: amber');
  assert.match(rows[0].querySelector('.lsn-rn-d b').className, /is-r/); assert.match(rows[2].querySelector('.lsn-rn-d b').className, /is-a/);
  assert.match(d.querySelector('.lsn-rn-f .lsn-badge.is-r').textContent, /ls_rn_week:2/);
  assert.match(d.querySelector('.lsn-rn-f .lsn-badge.is-a').textContent, /ls_rn_month:1/);
  assert.equal(d.querySelectorAll('.lsn-rn-key span').length, 4, 'the streams named with their colours');
  assert.match(d.querySelector('.lsn-scope').textContent, /ls_rn_head:5/);
});

test('f1296 (2)(3) every contract table carries its stream\'s colour; its head counts the list', () => {
  const w = world(), b = w.lessonBoard('contracts');
  b.scope = { whole: true, n: 194 };
  const d = frag(w.lessonBoardHtml(b, 0, 1e9));
  assert.ok(d.querySelectorAll('tr.has-tone').length >= 4);
  assert.match(d.querySelector('.lsn-scope').textContent, /ls_list_agreements:5/);
  assert.doesNotMatch(d.querySelector('.lsn-scope').textContent, /194/, 'never the whole book over a list');
  assert.match(LESSON, /stream: x\.c\.folder \|\| ''/, 'the riskiest table carries it too');
  assert.match(LESSON, /stream: _lnStreamOf\(X, o\.cid\)/, 'and late duties');
});

test('f1296 (4) the sentence\'s numbers pass; both books', () => {
  const w = world();
  const L = { id: 'x', title: 'T', steps: [{ say: '5 renewal decisions; 2 fall due this week and 1 this month.', board: w.lessonBoard('renewals') }] };
  assert.deepEqual(JSON.parse(JSON.stringify(w.lessonCheck(L))), []);
  const { STRINGS } = require('../js/i18n.js');
  for (const k of ['ls_rn_head_one', 'ls_rn_head_other', 'ls_rn_next_one', 'ls_rn_next_other', 'ls_rn_next_today', 'ls_rn_today', 'ls_rn_week_other', 'ls_rn_month_other', 'ls_rn_tl_first_other', 'ls_rn_tl_dot_other', 'ls_rn_noquote', 'ls_list_agreements_other', 'ls_list_duties_other'])
    for (const l of ['en', 'sv']) assert.ok(STRINGS[l][k], l + '.' + k);
});
