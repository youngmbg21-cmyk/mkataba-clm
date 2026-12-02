'use strict';
/* f1284 — THEN AND NOW, A DRAWING AS A PICTURE, AND THE WEEKLY WALK BEHIND THE BELL (owner, 28 Nov 2026: "Build end to
   end and you are not allowed to cut corners").
   (1) THEN AND NOW: live contracts per value stream in the monthly picture the server kept against today's, the
       change written on every row ("12 → 15 · +3"), the stream that moved most in the accent, a key in words. The
       picture keeps streams only: a party or a stage is refused in words; no picture yet, or none for the month asked,
       is said with the months that have one. The server sends each stream ONLY where the reader may open it.
   (2) EVERY DRAWING CAN BE COPIED AS A PICTURE: a link under it; the picture is a canvas of the same figures with
       every colour read off the page (no :root on a standalone picture); a browser that refuses the clipboard gets a
       file, and says so (warn), never silence.
   (3) THE WEEKLY WALK: one quiet row in the bell (news, never counted as work) while this week's walk is not done or
       put off; its press draws three steps HaTi writes itself (no AI), the figures set against the last weekly walk
       in a "Since then" column; finishing it or Not this week clears it until next week; the server checks every
       shape of the record and never shows it on a colleague's row.
   Red at the parent: no then_now drawing, no byFolder on the pictures, no Copy picture, no weekly walk. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.join(__dirname, '..');
const WP = require('../js/walkplan.js');
const LESSON = fs.readFileSync(path.join(ROOT, 'js/lesson.js'), 'utf8');
const APP = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
const COUNTER = fs.readFileSync(path.join(ROOT, 'js/views/counter.js'), 'utf8');
const I18N = fs.readFileSync(path.join(ROOT, 'js/i18n.js'), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const frag = html => { const { JSDOM } = require('jsdom'); return JSDOM.fragment('<div>' + html + '</div>').firstChild; };

const now = new Date(), mk = off => { const d = new Date(now.getFullYear(), now.getMonth() + off, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
const BOOK = [
  { id: 'A1', name: 'A one', status: 'Signed', folder: 'mktg' }, { id: 'A2', name: 'A two', status: 'Draft', folder: 'mktg' },
  { id: 'A3', name: 'A three', status: 'Under Review', folder: 'mktg' }, { id: 'P1', name: 'P one', status: 'Signed', folder: 'proc' },
];
function world(o){
  o = o || {};
  const win = {}, calls = { pref: [], toast: [], hist: [] };
  const user = { id: 'u1', prefs: o.prefs || {} };
  Object.assign(win, WP, {
    window: win, i18t: (k, v) => k + (v ? ':' + JSON.stringify(v) : ''), i18tn: (k, n) => k + ':' + n,
    canViewValues: () => true, mayActOn: () => !o.viewer, isAdmin: () => false, hbBook: () => BOOK, getContract: id => BOOK.find(c => c.id === id) || null,
    FOLDERS: { mktg: { id: 'mktg', name: 'Marketing' }, proc: { id: 'proc', name: 'Procurement' } }, hmStageTone: k => 'var(--' + k + ')',
    hbSnapsNow: () => o.snaps === undefined ? [{ month: mk(-2), live: 2, byFolder: { mktg: { live: 1 }, proc: { live: 1 } } }, { month: mk(-1), live: 2, byFolder: { mktg: { live: 2 } } }] : o.snaps,
    currentUser: () => user, todayISO: () => '2026-11-30',
    stPrefSet: async (k, v) => { calls.pref.push({ k, v: J(v) }); user.prefs = Object.assign({}, user.prefs, { [k]: v }); return true; },
    toast: (m, k) => calls.toast.push([m, k]), ai: { history: calls.hist }, ndRead: () => ({}), ndOnBoard: () => ({ you: [], jambo: [] }), ndParts: () => ({}),
  }, o.extra || {});
  vm.createContext(win);
  vm.runInContext(LESSON, win, { filename: 'js/lesson.js' });
  return { win, calls, user };
}

describe('f1284 (1) then and now', () => {
  test('a drawing the plan can name, read per stream against today, the change written', () => {
    assert.ok(WP.walkShowOf('then_now'), 'in the drawings list, both hosts');
    const { win } = world();
    const b = win.lessonBoard('then_now', null, {});
    assert.equal(b.type, 'bars'); assert.equal(b.pair, true); assert.equal(b.thenMonth, mk(-1), 'the latest picture before this month');
    /* RE-POINTED 1 Dec 2026 (owner: "Live" is signed and in force): today's live per stream is A1 and P1, not every paper */
    assert.deepEqual(J(b.items.map(x => [x.k, x.then, x.n])), [['mktg', 2, 1], ['proc', 0, 1]]);
    const d = frag(win.lessonBoardHtml(b, 0, 1e9));
    assert.deepEqual([...d.querySelectorAll('.lsn-v')].map(v => v.textContent).slice(1), ['0 → 1 · +1']);
    assert.match(d.querySelectorAll('.lsn-v')[0].textContent, /^2 → 1 · \S1$/);
    assert.equal(d.querySelectorAll('.lsn-then').length, 2, 'then as an outline on every row');
    assert.ok(d.querySelector('.lsn-key .is-then') && d.querySelector('.lsn-key .is-most'), 'a key in words');
    assert.ok(d.querySelector('button.lsn-br.is-go[data-lsn-go="items:0"]'), 'today\'s bar is a door');
  });
  test('a named month; none kept, a party, a stage, not yet read: each said', () => {
    assert.equal(world().win.lessonBoard('then_now', null, { period: { from: mk(-2), to: mk(-2) } }).thenMonth, mk(-2));
    const no = world().win.lessonBoard('then_now', null, { period: { from: '2001-01', to: '2001-01' } });
    assert.equal(no.lk, 'ls_then_no_month'); assert.match(J(no.vars).list, /,/);
    assert.equal(world({ snaps: [] }).win.lessonBoard('then_now', null, {}).lk, 'ls_then_none');
    assert.equal(world({ snaps: null }).win.lessonBoard('then_now', null, {}).lk, 'ls_then_wait');
    assert.equal(world().win.lessonBoard('then_now', null, { where: { party: 'Bidco' } }).lk, 'ls_then_where');
    const said = frag(world().win.lessonBoardHtml({ type: 'say', lk: 'ls_then_no_month', vars: { m: 'x', list: 'y' } }, 0, 1e9));
    assert.match(said.textContent, /"list":"y"/, 'a said message carries its months');
  });
  test('the server sends each stream only where the reader may open it', () => {
    const S = fs.readFileSync(path.join(ROOT, 'server/server.js'), 'utf8');
    const route = S.slice(S.indexOf("app.get('/api/book/snapshots'"), S.indexOf('/* ---------- password reset'));
    assert.match(route, /if \(!inScope\(scope, folder\)\) continue;[\s\S]{0,400}byFolder\[folder\] = /, 'byFolder only after the scope check');
    assert.match(route, /money \? \{ live: x\.live, value: x\.value \} : \{ live: x\.live \}/, 'value only with money rights');
    assert.match(route, /live: kept \? \(Number\(x0\.inForce\) \|\| 0\) : null/, 'live is the in-force count, null on a picture kept before it');
  });
});

describe('f1284 (2) every drawing can be copied as a picture', () => {
  test('a link under every drawing; a said message has none', () => {
    const { win } = world();
    const L = { id: 'L', title: 'T', steps: [{ say: 'a', board: win.lessonBoard('stages') }, { say: 'b', board: { type: 'say', lk: 'ls_empty' } }] };
    const R = { shown: 2, at: [0, 0], still: true };
    assert.match(win.lessonStepHtml(L, R, 0, 0), /data-lsn-act="pic" data-lsn-step-i="0"/);
    assert.doesNotMatch(win.lessonStepHtml(L, R, 1, 0), /data-lsn-act="pic"/);
  });
  test('the picture reads every colour off the page, and a refused clipboard saves a file and says so', () => {
    const src = LESSON.slice(LESSON.indexOf('function lessonPicture('), LESSON.indexOf('function lessonRepaintAll('));
    assert.doesNotMatch(src.replace(/_lnColour\('[^']*', '[^']*'\)/g, ''), /#[0-9a-f]{3,6}\b/i, 'no hand-picked colour outside the token reader');
    assert.match(src, /navigator\.clipboard\.write\(\[new ClipboardItem/);
    assert.match(src, /a\.download = [\s\S]{0,400}toast\(_lnT\('ls_pic_saved'\), 'warn'\)/, 'the fallback is a file, said as a warning');
  });
});

describe('f1284 (3) the weekly walk behind the bell', () => {
  test('due until this week\'s is done or put off; a walk started and left stays offered', () => {
    const wk = world().win.lessonWeekKey();
    assert.match(wk, /^\d{4}-W\d{2}$/);
    assert.equal(world().win.lessonWeekDue(), true, 'never walked');
    assert.equal(world({ prefs: { weekWalk: { wk, st: 'done' } } }).win.lessonWeekDue(), false);
    assert.equal(world({ prefs: { weekWalk: { wk, st: 'skip' } } }).win.lessonWeekDue(), false);
    assert.equal(world({ prefs: { weekWalk: { wk, st: 'started' } } }).win.lessonWeekDue(), true);
    assert.equal(world({ prefs: { weekWalk: { wk: '2001-W01', st: 'done' } } }).win.lessonWeekDue(), true, 'a new week');
    assert.equal(world().win.lessonWeekKey('2026-11-30T12:00:00'), '2026-W49');
  });
  test('its press: three steps HaTi writes, against the last walk, kept on the person\'s record; finishing and skipping clear it', async () => {
    const { win, calls, user } = world({ prefs: { weekWalk: { wk: '2001-W01', st: 'done', day: '2026-11-23', figs: { live: 1, ending: 0, past: 0, overdue: 0, us: 0 } } } });
    const L = await win.lessonWeekStart();
    assert.ok(L && L.week === win.lessonWeekKey());
    assert.deepEqual(J(L.steps.map(s => s.board && s.board.what)), ['book_figures', 'needs_you', 'ending_months']);
    const fb = L.steps[0].board; assert.equal(fb.head[fb.head.length - 1], 'ls_h_since');
    const live = fb.rows.find(r => r.k === 'live'); assert.equal(live.cells[live.cells.length - 1].t, '+1', 'two live (signed: A1, P1) against one');
    assert.match(L.steps[0].say, /^ls_week_s1:/);
    assert.equal(calls.pref[0].k, 'weekWalk'); assert.equal(calls.pref[0].v.st, 'started'); assert.deepEqual(calls.pref[0].v.base, { day: '2026-11-23', figs: { live: 1, ending: 0, past: 0, overdue: 0, us: 0 } });
    assert.equal(calls.hist.length, 1, 'pushed into the one conversation');
    assert.equal(await win.lessonWeekMark(L, 'done'), true); assert.equal(user.prefs.weekWalk.st, 'done'); assert.equal(win.lessonWeekDue(), false);
    const v = world({ viewer: true }); const LV = await v.win.lessonWeekStart();
    assert.equal(LV.steps[1].board.what, 'stages', 'one who only reads gets where they stand, never work');
    assert.match(LV.steps[0].say, /^ls_week_s1_first/, 'no last walk: said so');
  });
  test('the bell: one quiet row, news never work, its press starts the walk', () => {
    assert.match(APP, /\{ k:'week-walk',\s+tone:'gray'/);
    assert.match(APP, /if\(typeof window\.lessonWeekDue==='function' && lessonWeekDue\(\)\) push\('week-walk',null,i18t\('al_week_walk'\),\(\)=>\{ if\(window\.lessonWeekStart\) lessonWeekStart\(\); \}\);/);
    assert.match(COUNTER, /const ND_NEWS = \['week-walk', /);
  });
  describe('the server is the wall', () => {
    const { startHati, seedWorkspace } = require('./helpers');
    let h, W;
    before(async () => { h = await startHati(); W = await seedWorkspace(h); });
    after(async () => { try { await h.stop(); } catch (_){} });
    test('every shape checked; never on a colleague\'s row', async () => {
      const good = { wk: '2026-W49', st: 'started', day: '2026-11-30', figs: { live: 4, us: 1 }, base: { day: '2026-11-23', figs: { live: 1 } } };
      const ok = await W.admin.json('/api/me/prefs', { method: 'PUT', body: { weekWalk: good } });
      assert.deepEqual(ok.prefs.weekWalk, good);
      for (const bad of [{ ...good, wk: '2026-49' }, { ...good, st: 'half' }, { ...good, figs: { live: -1 } }, { ...good, figs: { revenue: 3 } }, { ...good, base: { day: 'x', figs: {} } }, 'x']){
        const r = await W.admin.raw('/api/me/prefs', { method: 'PUT', body: { weekWalk: bad } });
        assert.equal(r.status, 400, JSON.stringify(bad)); assert.match(String((r.json || {}).error || ''), /weekWalk must be/);
      }
      const b = await W.restricted.json('/api/bootstrap');
      const row = (b.users || []).find(u => u.email === 'admin@example.co.ke');
      assert.ok(row && !(row.prefs && row.prefs.weekWalk));
      const gone = await W.admin.json('/api/me/prefs', { method: 'PUT', body: { weekWalk: null } });
      assert.equal(gone.prefs.weekWalk, undefined);
    });
  });
});

test('f1284 (4) every new word in both books', () => {
  for (const k of ['ls_h_then_now', 'ls_then_today', 'ls_then_most', 'ls_then_where', 'ls_then_wait', 'ls_then_none', 'ls_then_no_month', 'ls_pic', 'ls_pic_copied',
    'ls_pic_saved', 'ls_pic_failed', 'ls_pic_target', 'ls_week_title', 'ls_week_s1', 'ls_week_s1_first', 'ls_week_s2', 'ls_week_s2_read', 'ls_week_s3', 'ls_h_since',
    'ls_week_skip', 'ls_week_skipped', 'al_week_walk']) assert.equal((I18N.match(new RegExp('^    ' + k + ': ', 'mg')) || []).length, 2, k);
});
