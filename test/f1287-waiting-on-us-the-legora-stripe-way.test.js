/* f1287 — WAITING ON US, THE LEGORA + STRIPE WAY (owner's pick, 29 Nov 2026, from a photo of the lesson table: "the
   charts can be very bland and boring").
   The table said "Waiting on us 7" — a count of their changes, read as days by everyone — sorted by it while Jambo said
   "longest-waiting first", under a head counting the whole book ("All contracts you can see · 194 contracts") over a
   list of 43, with blank cells for a contract with no party. As drawn and picked:
     (1) the number is DAYS the move has sat with us, the Negotiations list's own reading, sorted longest first;
     (2) the head counts THE LIST and its oldest; the party or "No party on file" and what the changes ask under the
         name; their first waiting ask's § and words on the third line;
     (3) a bar of the days in every row, lit only against this person's own target (a new one, waiting_days, work's
         and so only for one who may act), with how many are over it at the foot; plain bars where none is set;
     (4) a row opens its negotiation by the one door (openRedlineWorkbench), never Contracts;
     (5) the words in both books; the server takes the new target; the list and the lesson share ONE reading.
   AT THE PARENT (e5dcc88) waiting_us drew three cells and a count; none of this exists. */
'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.join(__dirname, '..');
const WP = require('../js/walkplan.js');
const LESSON = fs.readFileSync(path.join(ROOT, 'js/lesson.js'), 'utf8');
const REG = fs.readFileSync(path.join(ROOT, 'js/views/register.js'), 'utf8');
const SERVER = fs.readFileSync(path.join(ROOT, 'server/server.js'), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));

const BOOK = [
  { id: 'N1', name: 'Packaging Film', counterparty: 'Kenplex', status: 'Under Review' },
  { id: 'N2', name: 'Restaurant Franchise Agreement', counterparty: '', status: 'Under Review' },
  { id: 'N3', name: 'Distribution — Western', counterparty: 'Bredo Africa', status: 'Under Review' },
];
const DAYS = { N1: 6, N2: 4, N3: 23 };
const ASKS = {
  N3: [{ id: 'a2', createdAt: '2026-11-10', clauseLabel: '4. Exclusivity', newText: 'Exclusivity for 3 years' }, { id: 'a1', createdAt: '2026-11-01', clauseLabel: '2. Payment', newText: 'Payment within 60 days' }],
  N1: [{ id: 'b1', createdAt: '2026-11-20', clauseLabel: '5. Orders', newText: 'Minimum order 2 tonnes' }],
};
function world(o){
  o = o || {};
  const win = {}, calls = { show: [], open: [] };
  const user = { id: 'u1', role: o.viewer ? 'viewer' : 'editor', prefs: o.prefs || {} };
  Object.assign(win, WP, {
    window: win, i18t: (k, v) => k + (v ? ':' + JSON.stringify(v) : ''), i18tn: (k, n) => k + ':' + n,
    canViewValues: () => true, mayActOn: () => !o.viewer, isAdmin: () => false, currentUser: () => user,
    hbBook: () => BOOK, getContract: id => BOOK.find(c => c.id === id) || null, hmStageTone: k => 'var(--' + k + ')',
    hbWaitingOnUs: cs => cs.slice(), regNegoWaitDays: c => DAYS[c.id],
    regNegoCols: c => ({ changes: c.id === 'N2' ? '2 answers decided, not sent' : '1 redline to answer' }),
    ngnTheirAsks: c => (ASKS[c.id] || []).slice(), ngnSecOf: ch => '§ ' + ch.clauseLabel.split('.')[0], ngnAskWords: ch => ch.newText,
    regShowOnly: (ids, label) => calls.show.push({ ids: [...ids], label }), openRedlineWorkbench: id => { calls.open.push(id); return true; },
  }, o.extra || {});
  vm.createContext(win);
  vm.runInContext(LESSON, win, { filename: 'js/lesson.js' });
  return { win, calls, user };
}
const frag = html => { const { JSDOM } = require('jsdom'); return JSDOM.fragment('<div>' + html + '</div>').firstChild; };

describe('f1287 (1) the number is days, longest first', () => {
  test('rows sorted by the days the move has sat with us; the head counts the list and its oldest', () => {
    const b = world().win.lessonBoard('waiting_us');
    assert.equal(b.waits, true);
    assert.deepEqual(J(b.rows.map(r => [r.k, r.d])), [['N3', 23], ['N1', 6], ['N2', 4]], 'longest first, as Jambo says');
    assert.equal(b.total, 3); assert.equal(b.oldest, 23);
    assert.deepEqual(J(b.head), ['ls_h_waits', 'ls_h_days_waiting']);
  });
});

describe('f1287 (2) what waits, in the row', () => {
  test('the party or "No party on file", what the changes ask, and their FIRST waiting ask\'s § and words', () => {
    const b = world().win.lessonBoard('waiting_us');
    const r = Object.fromEntries(b.rows.map(x => [x.k, x]));
    assert.equal(r.N3.party, 'Bredo Africa'); assert.equal(r.N3.what, '1 redline to answer');
    assert.deepEqual(J(r.N3.ask), { sec: '§ 2', words: 'Payment within 60 days' }, 'the oldest ask, not the newest');
    assert.equal(r.N2.party, ''); assert.equal(r.N2.ask, null, 'no ask on the record: no line, nothing guessed');
    const d = frag(world().win.lessonBoardHtml(b, 0, 1e9));
    assert.match(d.querySelector('.lsn-scope').textContent, /ls_waits_head:3/);
    assert.match(d.querySelector('.lsn-scope').textContent, /ls_waits_oldest/);
    assert.doesNotMatch(d.querySelector('.lsn-scope').textContent, /ls_all_contracts|ls_n_contracts/, 'never the whole book over this list');
    const rows = [...d.querySelectorAll('.lsn-wt-r')];
    assert.equal(rows.length, 3);
    assert.match(rows[2].querySelector('.lsn-wt-none').textContent, /ls_no_party/, 'a blank party says so, in amber');
    assert.match(rows[0].querySelector('.lsn-wt-q').textContent, /§ 2.*Payment within 60 days/);
    assert.ok(!rows[2].querySelector('.lsn-wt-q'), 'no quote line where there is no ask');
  });
});

describe('f1287 (3) a bar in every row, lit only against your own target', () => {
  test('no target: plain bars, no lights, Set a target', () => {
    const { win } = world();
    const d = frag(win.lessonBoardHtml(win.lessonBoard('waiting_us'), 0, 1e9));
    assert.equal(d.querySelectorAll('.lsn-wt-tr i').length, 3);
    assert.equal(d.querySelectorAll('.lsn-wt-d b[class*="is-"], .lsn-wt-tr i[class*="is-"]').length, 0);
    assert.match(d.querySelector('.lsn-wt-f [data-lsn-act="tgt"]').textContent, /ls_tgt_set/);
    assert.equal(d.querySelector('.lsn-wt-f [data-lsn-act="tgt"]').getAttribute('data-lsn-tk'), 'waiting_days');
  });
  test('a 5-day target: 23 red, 6 amber, 4 green, each with its word; the foot counts those over it', () => {
    const { win } = world({ prefs: { walkTargets: { waiting_days: 5 } } });
    const d = frag(win.lessonBoardHtml(win.lessonBoard('waiting_us'), 0, 1e9));
    const lit = [...d.querySelectorAll('.lsn-wt-d b')].map(b => b.className);
    assert.deepEqual(lit, ['is-r', 'is-a', 'is-g']);
    assert.ok([...d.querySelectorAll('.lsn-wt-d b')].every(b => b.title), 'the colour never alone');
    assert.match(d.querySelector('.lsn-wt-f .lsn-badge.is-r').textContent, /ls_waits_over/);
    assert.match(d.querySelector('.lsn-wt-f .lsn-badge.is-r').textContent, /ls_waits_over:2\b/, "two are over a 5-day target (23 and 6)");
    assert.match(d.querySelector('.lsn-wt-f [data-lsn-act="tgt"]').textContent, /ls_tgt_change/);
  });
  test('the target is work\'s: only for one who may act; the server takes it', () => {
    assert.ok(world().win.lessonTargetKeys().includes('waiting_days'));
    assert.ok(!world({ viewer: true }).win.lessonTargetKeys().includes('waiting_days'));
    assert.match(SERVER, /const WALK_TARGET_KEYS_SRV = \[[^\]]*'waiting_days'/);
  });
});

describe('f1287 (4) a row opens its negotiation', () => {
  test('the one door, never the Contracts list', () => {
    const { win, calls } = world();
    const b = win.lessonBoard('waiting_us');
    const L = { id: 'x', title: 'T', steps: [{ say: 's', board: b }] };
    assert.equal(win.lessonGo(L, 0, 'rows:0'), true);
    assert.deepEqual(calls.open, ['N3']); assert.equal(calls.show.length, 0);
    const d = frag(win.lessonBoardHtml(b, 0, 1e9));
    assert.equal(d.querySelector('.lsn-wt-r').tagName, 'BUTTON');
    assert.equal(d.querySelector('.lsn-wt-r').getAttribute('data-lsn-go'), 'rows:0');
  });
});

describe('f1287 (5) one reading, both books, an honest sentence', () => {
  test('the list and the lesson ask the same days', () => {
    assert.match(REG, /function regNegoWaitDays\(c\)/);
    const cols = REG.slice(REG.indexOf('function regNegoCols(c){'), REG.indexOf('return { round, changes, waiting'));
    assert.match(cols, /const d=regNegoWaitDays\(c\);/, 'the Negotiations list reads it too');
    assert.match(LESSON, /regNegoWaitDays\(c\)/);
  });
  test('every new word in English and Swedish, and the sentence\'s numbers are the drawing\'s', () => {
    const { STRINGS } = require('../js/i18n.js');
    for (const k of ['ls_tgt_k_wait', 'ls_h_waits', 'ls_h_days_waiting', 'ls_waits_head_one', 'ls_waits_head_other', 'ls_waits_oldest', 'ls_waits_over_one', 'ls_waits_over_other', 'ls_no_party', 'ls_d_short'])
      for (const lang of ['en', 'sv']) assert.ok(STRINGS[lang][k], `${lang}.${k}`);
    const { win } = world();
    const L = { id: 'x', title: 'T', steps: [{ say: 'These 3 negotiations wait on us; the oldest has sat 23 days.', board: win.lessonBoard('waiting_us') }] };
    assert.deepEqual(J(win.lessonCheck(L)), [], 'the count and the oldest are numbers the drawing shows');
  });
});
