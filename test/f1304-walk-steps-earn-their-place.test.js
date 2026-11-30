'use strict';
/* f1304 — EVERY WALK STEP EARNS ITS PLACE, AND DRAFTS HAVE THEIR OWN PICTURES (owner's pick of the Legora + Stripe way,
   30 Nov 2026: "It still does not give the rich impact that is graphical and drive value add in each step").
   (1) the frame: a strip of the steps at the top (where you are, a press goes there), a number on each step, under
       each picture one line of why it matters (HaTi's sentence) and ONE button to the work it shows;
   (2) drafts by readiness: each draft in exactly one group, lapsed → missing → sitting → ready, every part a door;
   (3) what's missing: a bar per kind of detail, read off the ONE reading of what a contract owes (detailsOf), then the
       drafts owing the most — Fill in for a reader who may act, Open for a Viewer;
   (4) how long drafts have sat, and the lapsed ones on their own line;
   (5) WHO MUST NOT: a reader without money rights is never told a value is missing (detailsOf's own wall is what is
       read); a contract outside the reader's book is never counted; a Viewer is never offered Fill in;
   (6) Jambo is told: the four pictures are his to name, and the rule says a new picture each step, drafts never stages.
   AT THE PARENT: none of the four pictures, no strip, no number, no why line, no button. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const WP = require('../js/walkplan.js');
const LESSON = fs.readFileSync(path.join(__dirname, '..', 'js/lesson.js'), 'utf8');
const day = off => { const d = new Date(); d.setDate(d.getDate() + off); return d.toISOString().slice(0, 10); };
const ago = n => new Date(Date.now() - n * 864e5).toISOString();

/* the reader's book: four drafts, one of each kind, plus a signed contract that is never a draft */
const BOOK = [
  { id: 'R1', name: 'Ready One', counterparty: 'Acme', status: 'Draft', folder: 'proc', audit: [{ at: ago(5) }] },
  { id: 'M1', name: 'Missing One', counterparty: '', status: 'Draft', folder: 'proc', audit: [{ at: ago(10) }] },
  { id: 'S1', name: 'Sitting One', counterparty: 'Beta', status: 'Draft', folder: 'sales', audit: [{ at: ago(120) }] },
  { id: 'L1', name: 'Lapsed One', counterparty: 'Gulic LLC', status: 'Draft', folder: 'sales', expiry: day(-40), audit: [{ at: ago(200) }] },
  { id: 'X1', name: 'Signed One', counterparty: 'Zed', status: 'Signed', folder: 'proc', audit: [{ at: ago(3) }] }];
/* what each owes, as detailsOf says it (value only where the reader may see money — detailsOf's own wall) */
const owes = (c, money) => c.id === 'M1' ? [{ key: 'counterparty', open: true }, ...(money ? [{ key: 'value', open: true }] : []),
  { key: 'amount', sec: '§4 Fees', label: 'Amount', open: true }] : [];

function world(o = {}){
  const shown = [], went = [];
  const money = o.money !== false, act = o.act !== false;
  const win = { i18t: (k, v) => (k.startsWith('ls_why_') ? 'W ' : '') + k + (v ? JSON.stringify(v) : ''), i18tn: (k, n, v) => k + ':' + n + (v && v.what ? ':' + v.what : ''), langLocale: () => 'en-GB',
    canViewValues: () => money, mayActOn: () => act, isAdmin: () => false, currentUser: () => ({ id: 'u', role: act ? 'editor' : 'viewer', prefs: {} }),
    hbBook: () => BOOK, getContract: id => BOOK.find(c => c.id === id) || null, hmStageTone: () => 'var(--x)',
    daysUntil: d => Math.round((new Date(d + 'T12:00:00') - new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00')) / 864e5),
    detailsOf: c => { const items = owes(c, money); return { items, left: items.filter(x => x.open).length, all: items.length, live: true }; },
    listStreamTone: () => 'violet', regShowOnly: (ids, label) => shown.push({ ids: [...ids], label }),
    pdFillOpen: id => went.push(['fill', id]), roomHomeLand: id => went.push(['open', id]), pdSignOpen: id => went.push(['sign', id]),
    openRedlineWorkbench: id => went.push(['redline', id]), dutiesOpen: id => went.push(['duties', id]) };
  Object.assign(win, WP); win.window = win; vm.createContext(win); vm.runInContext(LESSON, win, { filename: 'js/lesson.js' });
  return { w: win, shown, went };
}
const plain = x => JSON.parse(JSON.stringify(x));

test('f1304 (1) the frame: a strip of the steps, a number on each, why it matters and one button under each picture', () => {
  const { w, shown } = world();
  const L = w.lessonFill({ title: 'Drafts', steps: [{ say: '**One draft is ready.**', show: { what: 'drafts_ready' } }, { say: 'What is missing', show: { what: 'drafts_missing' } }] });
  const R = { shown: 2, at: [0, 0], still: true };
  const html = w.lessonInnerHtml(L, R);
  assert.match(html, /class="lsn-rail"[\s\S]*data-lsn-act="rail" data-lsn-to="0"[\s\S]*One draft is ready\.[\s\S]*data-lsn-to="1"/, 'the strip names each step');
  assert.match(html, /class="lsn-num"[^>]*>1<\/span>[\s\S]*class="lsn-num"[^>]*>2<\/span>/, 'each step is numbered');
  assert.match(html, /class="lsn-whyline"[^>]*>W ls_why_drafts_ready</, 'HaTi\'s own why line, under the picture');
  assert.match(html, /class="lsn-act" data-lsn-act="act" data-lsn-step-i="0"[^>]*>ls_act_ready:1</, 'one button to the work');
  assert.equal(w.lessonActRun(L, 0), true);
  assert.deepEqual(plain(shown[0].ids), ['R1'], 'it opens the ready drafts on Contracts');
  const one = w.lessonFill({ title: 'x', steps: [{ say: 'only', show: { what: 'drafts_ready' } }] });
  assert.equal(w.lessonRailHtml(one, { shown: 1 }), '', 'a one-step walk has no strip');
});

test('f1304 (2) drafts by readiness: each draft in one group, lapsed → missing → sitting → ready, every part a door', () => {
  const { w, shown } = world();
  const b = w.lessonBoard('drafts_ready', null, {});
  assert.equal(b.type, 'seg');
  assert.equal(b.total, 4, 'the signed contract is not a draft');
  assert.deepEqual(plain(b.parts.map(p => [p.k, p.ids])), [['ready', ['R1']], ['missing', ['M1']], ['sitting', ['S1']], ['lapsed', ['L1']]]);
  const html = w.lessonBoardHtml(b, 0, 1e9);
  assert.equal((html.match(/class="lsn-seg-p is-go"/g) || []).length, 4, 'every part of the bar is a door');
  assert.equal((html.match(/<button[^>]*class="lsn-seg-k is-go"/g) || []).length, 4, 'and every count under it');
  assert.equal(w.lessonGo({ steps: [{ board: b }] }, 0, 'parts:3'), true);
  assert.deepEqual(plain(shown[0].ids), ['L1']);
});

test('f1304 (3) what is missing: bars off detailsOf, then the drafts owing most, each with its one button', () => {
  const { w, went } = world();
  const b = w.lessonBoard('drafts_missing', null, {});
  assert.equal(b.type, 'bars');
  assert.deepEqual(plain(b.items.map(x => [x.k, x.n])).sort(), [['blanks', 1], ['party', 1], ['value', 1]].sort());
  assert.equal(b.under.length, 1);
  assert.equal(b.under[0].k, 'M1');
  assert.deepEqual(plain(b.under[0].where), { sec: '§4 Fees', label: 'Amount' }, 'where on its paper the open blank is');
  const html = w.lessonBoardHtml(b, 0, 1e9);
  assert.match(html, /class="lsn-under"[\s\S]*Missing One[\s\S]*§4 Fees[\s\S]*data-lsn-go="under:0">ls_ur_fill</);
  assert.equal(w.lessonGo({ steps: [{ board: b }] }, 0, 'under:0'), true);
  assert.deepEqual(went[0], ['fill', 'M1'], 'Fill in opens its Details');
});

test('f1304 (4) how long drafts have sat, and the lapsed ones drafted → ended → today', () => {
  const { w } = world();
  const a = w.lessonBoard('drafts_age', null, {});
  assert.deepEqual(plain(a.items.map(x => x.n)), [2, 0, 0, 2], '5 and 10 days; 120 and 200 days');
  assert.equal(a.cols, true);
  const l = w.lessonBoard('drafts_lapsed', null, {});
  assert.equal(l.rows.length, 1);
  assert.equal(l.rows[0].d, 40);
  const html = w.lessonBoardHtml(l, 0, 1e9);
  assert.match(html, /class="lsn-lp"[\s\S]*Lapsed One[\s\S]*ls_dl_days:40[\s\S]*class="lsn-lp-tl"[\s\S]*is-end[\s\S]*is-now/);
  /* two labels that would land on each other: the nearer one is left out, its dot kept (nothing overlaps) */
  const close = Object.assign({}, l, { rows: [Object.assign({}, l.rows[0], { made: new Date().toISOString().slice(0, 10) })] });
  const ch = w.lessonBoardHtml(close, 0, 1e9);
  assert.doesNotMatch(ch, /ls_dl_made/, 'a drafted label on top of today is not drawn');
  assert.match(ch, /class="is-made"/, 'its dot stays');
});

test('f1304 (5) who must not: no money rights, nothing outside the book, a Viewer never offered Fill in', () => {
  const noMoney = world({ money: false }).w.lessonBoard('drafts_missing', null, {});
  assert.ok(!noMoney.items.some(x => x.k === 'value'), 'a reader without money rights is never told a value is missing');
  const all = world().w.lessonBoard('drafts_ready', null, {});
  assert.ok(!all.parts.some(p => p.ids.includes('X1')), 'only drafts in the reader\'s own book are counted');
  assert.ok(LESSON.includes("const _lnBook = () => (typeof hbBook === 'function') ? hbBook('all')"), 'the book is the reader\'s own (hbBook, behind the walls)');
  const v = world({ act: false });
  const vb = v.w.lessonBoard('drafts_missing', null, {});
  const html = v.w.lessonBoardHtml(vb, 0, 1e9);
  assert.doesNotMatch(html, />ls_ur_fill</, 'a Viewer is offered Open, never Fill in');
  assert.match(html, />ls_ur_open</);
  assert.equal(v.w.lessonGo({ steps: [{ board: vb }] }, 0, 'under:0'), true);
  assert.deepEqual(v.went[0], ['open', 'M1'], 'and it opens the contract to read');
});

test('f1304 (6) a contract walk\'s button opens that contract\'s own page', () => {
  const { w, went } = world();
  const L = { cid: 'M1', steps: [{ say: 's', board: { type: 'table', what: 'before_sign', rows: [], head: [] } }] };
  const a = w.lessonActOf(L, 0);
  assert.equal(a.lk, 'ls_act_sign');
  assert.equal(w.lessonActRun(L, 0), true);
  assert.deepEqual(went[0], ['sign', 'M1']);
});

test('f1304 (7) Jambo is told: the four pictures, a new picture each step, drafts never stages; every word in both books', () => {
  for (const k of ['drafts_ready', 'drafts_missing', 'drafts_age', 'drafts_lapsed']) assert.ok(WP.walkShowOf(k), k);
  assert.match(WP.AI_WALK_RULE, /Every step draws a DIFFERENT drawing/);
  assert.match(WP.AI_WALK_RULE, /About drafts use drafts_ready, drafts_missing, drafts_age and drafts_lapsed, never stages/);
  const { STRINGS } = require('../js/i18n.js');
  const keys = [...new Set(LESSON.match(/'ls_(?:why|act|dr|dm|da|dl|ur|h)_[a-z0-9_]+'/g).map(s => s.slice(1, -1)))];
  for (const l of ['en', 'sv']) for (const k of keys) assert.ok(STRINGS[l][k] || STRINGS[l][k + '_other'], l + '.' + k);
  for (const s of WP.WALK_SHOWS) assert.ok(STRINGS.en['ls_why_' + s.k], 'every picture has its why line: ' + s.k);
});
