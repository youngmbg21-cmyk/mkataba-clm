'use strict';
/* f1283 — A LESSON'S COUNT IS A DOOR, AND A TARGET GIVES IT A LIGHT (owner, 28 Nov 2026: "the attached image should be
   beautiful and with traffic lights"; "press a bar to see what is inside it", "'Why?' on any number", "set a target
   from inside a walk"; "Build end to end and you are not allowed to cut corners").
   (1) THE CONTRACTS BEHIND A COUNT: every bar, slice, point and row that counts contracts keeps their ids; a press on
       it opens Contracts showing exactly those (regShowOnly, the one door), and the number on it matches that list. A
       count of duties keeps none and is no press. A row is a press only where its key is a contract.
   (2) A LIGHT ONLY AGAINST A TARGET THIS PERSON SET: green within, amber up to a quarter over, red beyond, always a
       word beside the colour; no target, no light, and Set a target instead.
   (3) DAYS TO SIGN: the target is a dashed line on the drawing, the latest month is said against it with its light;
       Why? opens in place the agreements the month averages, the slowest first, and the month without the slowest.
   (4) THE SHEET: one Legora sheet of the measures this reader can be shown; empty = no target; a wrong entry is refused
       in words and the sheet keeps what was typed; Save writes through stPrefSet and redraws every lesson on screen.
   (5) THE SERVER IS THE WALL: PUT /api/me/prefs keeps walkTargets only as whole numbers on known measures, refuses the
       rest in words, takes one away with null, and never shows them on a colleague's row.
   (6) EVERY NEW WORD IN BOTH BOOKS, and the browser's measures are the server's.
   Red at the parent: no count kept its contracts, nothing in a lesson was a press, there was no target, no light, no
   Why?, and the server refused nothing because it did not know walkTargets. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.join(__dirname, '..');
const WP = require('../js/walkplan.js');
const LESSON = fs.readFileSync(path.join(ROOT, 'js/lesson.js'), 'utf8');
const SERVER = fs.readFileSync(path.join(ROOT, 'server/server.js'), 'utf8');
const I18N = fs.readFileSync(path.join(ROOT, 'js/i18n.js'), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));

/* signed this month and last, raised the given days before: the dates move with the day the test runs */
const now = new Date(), mStart = off => new Date(now.getFullYear(), now.getMonth() + off, 2, 12).getTime();
const BOOK = [
  { id: 'D1', name: 'Draft one', status: 'Draft', counterparty: 'Navira', folder: 'mktg', risk: 80 },
  { id: 'R1', name: 'Review one', status: 'Under Review', counterparty: 'Bredo', folder: 'mktg', risk: 50 },
  { id: 'R2', name: 'Review two', status: 'Under Review', counterparty: 'Bredo', folder: 'proc', risk: 10 },
  { id: 'S1', name: 'Signed one', status: 'Signed', counterparty: 'Scavad', folder: 'mktg', signed: mStart(0), days: 40, risk: 10 },
  { id: 'S2', name: 'Signed two', status: 'Signed', counterparty: 'Saw Sawa', folder: 'mktg', signed: mStart(0), days: 20, risk: 10 },
  { id: 'S3', name: 'Signed three', status: 'Signed', counterparty: 'Ngiri', folder: 'proc', signed: mStart(0), days: 12, risk: 10 },
  { id: 'S4', name: 'Signed four', status: 'Signed', counterparty: 'Ngiri', folder: 'proc', signed: mStart(-1), days: 10, risk: 10 },
];
function world(o){
  o = o || {};
  const win = {}, calls = { show: [], pref: [] };
  const user = { id: 'u1', role: o.viewer ? 'viewer' : 'editor', prefs: o.prefs || {} };
  Object.assign(win, WP, {
    window: win, i18t: (k, v) => k + (v ? ':' + JSON.stringify(v) : ''), i18tn: (k, n) => k + ':' + n,
    canViewValues: () => true, mayActOn: () => !o.viewer, isAdmin: () => false,
    hbBook: () => BOOK, getContract: id => BOOK.find(c => c.id === id) || null,
    FOLDERS: { mktg: { id: 'mktg', name: 'Marketing' }, proc: { id: 'proc', name: 'Procurement' } },
    contractRisk: c => c.risk, contractSignedAt: c => c.signed ? new Date(c.signed).toISOString() : null,
    repSignedAt: c => c.signed || null, repRaisedAt: c => c.signed ? c.signed - c.days * 86400000 : null,
    hmStageTone: k => 'var(--' + k + ')', currentUser: () => user,
    regShowOnly: (ids, label) => calls.show.push({ ids: [...ids], label }),
    stPrefSet: async (k, v) => { calls.pref.push({ k, v: J(v) }); user.prefs = Object.assign({}, user.prefs, { [k]: v }); return true; },
  }, o.extra || {});
  vm.createContext(win);
  vm.runInContext(LESSON, win, { filename: 'js/lesson.js' });
  return { win, calls, user };
}
const frag = html => { const { JSDOM } = require('jsdom'); return JSDOM.fragment('<div>' + html + '</div>').firstChild; };

describe('f1283 (1) a count is a door to exactly the contracts it counts', () => {
  test('bars, slices and points keep their contracts; the number matches the list', () => {
    const { win } = world();
    const st = win.lessonBoard('stages');
    assert.deepEqual(J(st.items.map(x => [x.k, x.n, x.ids])), [['Draft', 1, ['D1']], ['Under Review', 2, ['R1', 'R2']], ['Signed', 4, ['S1', 'S2', 'S3', 'S4']]]);
    const rk = win.lessonBoard('risk');
    assert.ok(rk.parts.every(p => p.ids.length === p.n), 'every slice counts its own contracts');
    const sm = win.lessonBoard('signed_months');
    assert.ok(sm.pts.every(p => p.ids.length === p.n), 'every month counts its own contracts');
    for (const k of ['parties', 'streams']) assert.ok(win.lessonBoard(k).items.every(x => x.ids.length === x.n), k);
  });
  test('drawn as presses; a press opens Contracts showing those, named', () => {
    const { win, calls } = world();
    const b = win.lessonBoard('stages'); const L = { id: 'L', title: 'T', steps: [{ say: 'Where they stand.', board: b }] };
    const d = frag(win.lessonBoardHtml(b, 0, 1e9));
    const go = [...d.querySelectorAll('button.lsn-br.is-go[data-lsn-act="go"]')];
    assert.equal(go.length, 3, 'every bar a button'); assert.ok(!d.querySelector('div.lsn-br'), 'none left as a plain row');
    assert.equal(go[1].getAttribute('data-lsn-go'), 'items:1');
    assert.ok(win.lessonGo(L, 0, 'items:1'));
    assert.deepEqual(calls.show[0].ids, ['R1', 'R2']);
    assert.match(calls.show[0].label, /^ls_go_label:/);
    const ring = frag(win.lessonBoardHtml(win.lessonBoard('risk'), 0, 1e9));
    assert.ok(ring.querySelectorAll('button.lsn-li.is-go').length >= 2, 'each slice of the ring is a press');
  });
  test('a duty count is no press; a table row is a press only where it is a contract', () => {
    const { win } = world();
    const bars = frag(win.lessonBoardHtml({ type: 'bars', what: 'duties_months', items: [{ k: 'late', lk: 'ls_late', n: 4 }] }, 0, 1e9));
    assert.ok(!bars.querySelector('[data-lsn-act="go"]'), 'no ids, no press');
    const tbl = frag(win.lessonBoardHtml({ type: 'table', head: ['ls_h_agreement', 'ls_h_party'], rows: [{ k: 'S1', cells: [{ t: 'Signed one' }, { t: 'Scavad' }] }, { k: 'not-a-contract', cells: [{ t: 'A finding' }, { t: '' }] }] }, 0, 1e9));
    const rows = tbl.querySelectorAll('tbody tr');
    assert.equal(rows[0].querySelector('.lsn-row-go').textContent, 'Signed one');
    assert.equal(rows[1].querySelector('.lsn-row-go'), null);
  });
});

describe('f1283 (2)(3) a light only against your target; days to sign says it, and Why? opens in place', () => {
  test('the light: green within, amber up to a quarter over, red beyond; never without a target', () => {
    const { win } = world();
    assert.equal(win.lessonLight(20, 20).k, 'g'); assert.equal(win.lessonLight(25, 20).k, 'a'); assert.equal(win.lessonLight(26, 20).k, 'r');
    assert.equal(win.lessonLight(26, 20).over, 6); assert.equal(win.lessonLight(5, null), null); assert.equal(win.lessonLight(null, 3), null);
    assert.equal(win.lessonLight(1, 0).k, 'r', 'a target of none: one is over');
  });
  test('no target: no line, no light, only Set a target', () => {
    const { win } = world();
    const d = frag(win.lessonBoardHtml(win.lessonBoard('days_to_sign'), 0, 1e9));
    assert.equal(d.querySelector('.lsn-tl'), null); assert.equal(d.querySelector('.lsn-lt'), null);
    assert.match(d.querySelector('.lsn-tgt [data-lsn-act="tgt"]').textContent, /^ls_tgt_set/);
  });
  test('a target: the dashed line, the latest month against it with its light and word, Change target', () => {
    const { win } = world({ prefs: { walkTargets: { days_to_sign: 20 } } });
    const b = win.lessonBoard('days_to_sign'); const last = b.pts.filter(p => p.n != null).pop();
    assert.equal(last.n, 24, 'this month averages 40, 20 and 12');
    const d = frag(win.lessonBoardHtml(b, 0, 1e9));
    assert.ok(d.querySelector('.lsn-plot .lsn-tl'), 'the target drawn');
    const lt = d.querySelector('.lsn-tgt .lsn-lt'); assert.ok(lt.classList.contains('is-a'));
    assert.match(lt.textContent, /^ls_lt_watch:\{"n":4\}$/, 'its word, never colour alone');
    assert.match(d.querySelector('.lsn-tgt').textContent, /ls_tgt_line/);
    assert.match(d.querySelector('.lsn-tgt [data-lsn-act="tgt"]').textContent, /^ls_tgt_change/);
  });
  test('Why? opens the month\'s agreements, slowest first, and the month without the slowest; each a door', () => {
    const { win, calls } = world();
    const b = win.lessonBoard('days_to_sign'); const L = { id: 'L', title: 'T', steps: [{ say: 's', board: b }] };
    const d = frag(win.lessonBoardHtml(b, 0, 1e9));
    const why = d.querySelector('.lsn-why [data-lsn-act="why"]'); assert.ok(why); assert.equal(why.getAttribute('aria-expanded'), 'false');
    const box = d.querySelector('.lsn-why-b'); assert.ok(box.hidden, 'shut until pressed');
    assert.deepEqual([...box.querySelectorAll('tbody tr td:first-child')].map(t => t.textContent), ['Signed one', 'Signed two', 'Signed three']);
    assert.match(box.querySelector('.lsn-why-say').textContent, /^ls_why_without:.*"d":40.*"v":16/, 'without the slowest: (20 + 12) / 2');
    assert.ok(win.lessonGo(L, 0, 'why:0')); assert.deepEqual(calls.show[0].ids, ['S1']);
    const one = frag(win.lessonBoardHtml({ type: 'line', unit: 'days', tk: 'days_to_sign', pts: [{ k: 'a', m: '2026-01', n: 9, ids: ['S4'], each: [{ id: 'S4', t: 'Signed four', d: 9 }] }] }, 0, 1e9));
    assert.match(one.querySelector('.lsn-why-say').textContent, /^ls_why_single/);
  });
  test('the Board\'s figures: a column against your targets only once one is set', () => {
    const without = world(); const b0 = without.win.lessonBoard('book_figures');
    assert.ok(!frag(without.win.lessonBoardHtml(b0, 0, 1e9)).textContent.includes('ls_h_target'));
    const w = world({ prefs: { walkTargets: { fig_overdue: 0 } } }); const b = w.win.lessonBoard('book_figures');
    const d = frag(w.win.lessonBoardHtml(b, 0, 1e9));
    assert.ok(d.textContent.includes('ls_h_target'), 'the column');
    assert.ok(d.querySelector('tr[data-lsn-k="overdue"] .lsn-lt'), 'a light on the row with a target');
    assert.equal(d.querySelector('tr[data-lsn-k="live"] .lsn-lt'), null, 'none on a figure no target can measure');
  });
});

describe('f1283 (2b) the riskiest and the late duties carry traffic lights, never a whole row in red', () => {
  test('one bar of every live contract by risk, its counts doors; each row a soft badge with its dot and word; the worst finding under the name', () => {
    const { win, calls } = world({ extra: { openFindings: c => c.id === 'D1' ? [{ sev: 'low', title: 'A small thing' }, { sev: 'high', title: 'No limit on what we can owe' }] : [] } });
    const b = win.lessonBoard('risky'); const L = { id: 'L', title: 'T', steps: [{ say: 's', board: b }] };
    assert.deepEqual(J(b.bar), { high: ['D1'], medium: ['R1'], low: ['R2', 'S1', 'S2', 'S3', 'S4'] });
    const d = frag(win.lessonBoardHtml(b, 0, 1e9));
    assert.equal(d.querySelectorAll('.lsn-rbar-b i').length, 3, 'three lights in the bar');
    assert.ok(!d.querySelector('tr.is-hot'), 'no row painted red');
    const rows = [...d.querySelectorAll('tbody tr')];
    assert.ok(rows[0].querySelector('.lsn-badge.is-r i') && /ls_high/.test(rows[0].querySelector('.lsn-badge').textContent), 'high: a red light with its word');
    assert.ok(rows[1].querySelector('.lsn-badge.is-a'), 'medium: amber');
    assert.equal(rows[0].querySelector('.lsn-sub').textContent, 'No limit on what we can owe', 'the worst open finding, never invented');
    assert.equal(rows[1].querySelector('.lsn-sub'), null, 'none found, nothing said');
    assert.ok(win.lessonGo(L, 0, 'bar:low')); assert.deepEqual(calls.show[0].ids, ['R2', 'S1', 'S2', 'S3', 'S4']);
  });
  test('a late duty: red past 30 days, amber up to it, the days written in it, the key said', () => {
    const { win } = world({ extra: { hbOverdue: () => [{ id: 'o1', cid: 'S1', cname: 'Signed one', desc: 'Send the price review', days: -41, party: 'us' }, { id: 'o2', cid: 'S2', cname: 'Signed two', desc: 'Pay', days: -12, party: 'us' }] } });
    const d = frag(win.lessonBoardHtml(win.lessonBoard('duties_late'), 0, 1e9));
    const b = [...d.querySelectorAll('tbody tr .lsn-badge')];
    assert.ok(b[0].classList.contains('is-r') && b[1].classList.contains('is-a'));
    assert.ok(!d.querySelector('tr.is-hot'));
    assert.match(d.querySelector('.lsn-foot').textContent, /^ls_late_key:\{"n":30\}/);
  });
});

describe('f1283 (4) the sheet: what this reader can be shown, refused in words, saved by the one writer', () => {
  test('Waiting on you only for one who may act; empty is no target; a wrong entry is refused, what was typed kept', async () => {
    assert.deepEqual(J(world({ viewer: true }).win.lessonTargetKeys()), ['days_to_sign', 'fig_overdue', 'fig_past']);
    const opened = [];
    const fake = vals => ({ querySelector: sel => { const k = sel.replace('#ls-tgt-', ''); return k in vals ? { value: vals[k] } : null; }, addEventListener(){} });
    const { win, calls } = world({ extra: { lgpOpen: o => { opened.push(o); return fake({}); }, lgpRepaint: o => { opened.push(o); return fake({}); }, closeModal(){}, toast(){} } });
    assert.ok(win.lessonTargetOpen('days_to_sign'));
    /* waiting_days (29 Nov 2026, the waiting-on-us table's own target) is work's, so only for one who may act */
    assert.deepEqual(J(opened[0].rows.map(r => r.id)), ['ls-tgt-days_to_sign', 'ls-tgt-fig_overdue', 'ls-tgt-fig_past', 'ls-tgt-fig_us', 'ls-tgt-waiting_days']);
    assert.equal(opened[0].focus, '#ls-tgt-days_to_sign');
    await win.lessonTargetSave(fake({ days_to_sign: '20x', fig_overdue: '', fig_past: '', fig_us: '', waiting_days: '' }), 'days_to_sign');
    assert.equal(calls.pref.length, 0, 'nothing saved'); assert.match(opened[1].err, /^ls_tgt_bad/); assert.equal(opened[1].rows[0].value, '20x', 'what was typed is kept');
    await win.lessonTargetSave(fake({ days_to_sign: '20', fig_overdue: '0', fig_past: '', fig_us: '', waiting_days: '' }), 'days_to_sign');
    assert.deepEqual(calls.pref[0], { k: 'walkTargets', v: { days_to_sign: 20, fig_overdue: 0, fig_past: null, fig_us: null, waiting_days: null } });
    assert.equal(win.lessonTargetOf('days_to_sign'), 20);
  });
});

describe('f1283 (5) the server is the wall', () => {
  const { startHati, seedWorkspace } = require('./helpers');
  let h, W;
  before(async () => { h = await startHati(); W = await seedWorkspace(h); });
  after(async () => { try { await h.stop(); } catch (_){} });
  test('kept as whole numbers on known measures; the rest refused in words; null takes one away; never on a colleague\'s row', async () => {
    const ok = await W.admin.json('/api/me/prefs', { method: 'PUT', body: { walkTargets: { days_to_sign: 20, fig_overdue: 0 } } });
    assert.deepEqual(ok.prefs.walkTargets, { days_to_sign: 20, fig_overdue: 0 });
    for (const bad of [{ revenue: 5 }, { days_to_sign: 2.5 }, { days_to_sign: -1 }, { days_to_sign: '20' }, { days_to_sign: 100001 }, [1]]){
      const r = await W.admin.raw('/api/me/prefs', { method: 'PUT', body: { walkTargets: bad } });
      assert.equal(r.status, 400, JSON.stringify(bad)); assert.match(String((r.json || {}).error || ''), /target|measure|object/i, 'said, not silent');
    }
    const less = await W.admin.json('/api/me/prefs', { method: 'PUT', body: { walkTargets: { fig_overdue: null } } });
    assert.deepEqual(less.prefs.walkTargets, { days_to_sign: 20 });
    const b = await W.restricted.json('/api/bootstrap');
    const row = (b.users || []).find(u => u.email === 'admin@example.co.ke');
    assert.ok(row && !(row.prefs && row.prefs.walkTargets), 'a colleague never sees them');
    const gone = await W.admin.json('/api/me/prefs', { method: 'PUT', body: { walkTargets: null } });
    assert.equal(gone.prefs.walkTargets, undefined);
  });
});

test('f1283 (6) every new word in both books; the browser\'s measures are the server\'s', () => {
  const keys = ['ls_late_key', 'ls_go_aria', 'ls_go_label', 'ls_h_target', 'ls_lt_on', 'ls_lt_watch', 'ls_lt_act', 'ls_tgt_k_days', 'ls_tgt_set', 'ls_tgt_change', 'ls_tgt_title',
    'ls_tgt_sub', 'ls_tgt_ph', 'ls_tgt_save', 'ls_tgt_bad', 'ls_tgt_saved', 'ls_tgt_line', 'ls_why_q', 'ls_why_without', 'ls_why_single'];
  for (const k of keys) assert.equal((I18N.match(new RegExp('^    ' + k + ': ', 'mg')) || []).length, 2, k + ' in English and Swedish');
  const { win } = world();
  const srv = /const WALK_TARGET_KEYS_SRV = (\[[^\]]*\]);/.exec(SERVER);
  assert.ok(srv); assert.deepEqual(JSON.parse(srv[1].replace(/'/g, '"')), Object.keys(win.LS_TARGETS));
  assert.equal(Number(/const WALK_TARGET_MAX_SRV = (\d+);/.exec(SERVER)[1]), win.LS_TARGET_MAX);
});
