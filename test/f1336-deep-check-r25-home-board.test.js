'use strict';
/* f1336 — DEEP CHECK ROUND 25 — Home, the Board and Needs you (found 30 Nov 2026; each check red on origin/main 91c6dd977).
   Run: node --test --test-reporter=spec test/f1336-deep-check-r25-home-board.test.js

   R25-1 A duty HELD BACK by an earlier step (a payment chain) whose date had passed was counted LATE on the Board's
         "Duties overdue" figure, its trend's today point, the Board's duties panel, a lesson's late bar and the old Home
         tile, and rung in Needs you (the bell) as "Overdue: …" — while the Obligations page, the sidebar badge and every
         reminder said it waits on the step before it. Fix: one reading of late work, obligationLateNow (L-1's rule).
   R25-2 The Board's "Duties overdue" door (and the sidebar badge's, and Explorer's and Jambo's doors into Obligations)
         landed on the Obligations page unnarrowed: the new look's page never read what the door asked (late only, whose,
         or the set it counted), and kept a chip chosen on an earlier visit. Fix: obwGoFiltered states the page's own
         chips; a set handed over narrows the list (obnPassF) under its own chip with its ×.
   R25-3 The daily (and weekly) brief, and the phone's morning summary, listed a held-back step as "overdue" and kept
         listing the duties of a deal on hold — every reminder run skips both. Fix: the brief asks the same two questions.
   R25-4 Needs you (the bell) rang a deal on hold's duties as work owed, while the reminders, the chase and the desk stand
         down for a dispute. Fix: the bell asks contractOnHold too.
   R25-5 Read down's "N duties are late" was a second reading (our side only, held-back steps counted) beside the Board's
         "Duties overdue" (both sides, held-back steps not late): two numbers for one fact on one page. Fix: Read down reads
         the Board's own list (hbOverdue).
   R25-6 Read down's "ending within a year" and the Board's "ending" trend counted their last day on the UTC calendar:
         east of Greenwich the window ended a day early. Fix: the reader's own day (todayISO's rule).
   R25-7 What's changed: a group counting things on several contracts ("Replies 5") had one Open, which opened only the
         first contract. Fix: several contracts open the Contracts list on exactly those (regShowOnly); one opens it.
   R25-8 Approve the ones that meet our standards: a row that "needs your own look" opened the contract on its Dossier,
         not where its approval stands (every other approval door lands on Before you sign). Fix: needsYouGo('approval').
   R25-9 The Obligations page bound its chip listener on every full paint of the same host: after the page had been
         drawn twice, one press on a chip stepped it twice. Fix: bound once. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { buildWorld } = require('./world');
const { startHatiWithMail, seedWorkspace, fixtureContract, FOLDER_A, plantContract } = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const HB = R('js/views/homeboard.js'), CA = R('js/copilotacts.js'), APP = R('js/app.js'), OB = R('js/obligations.js');

/* a day relative to today, the reader's own calendar (never the UTC one) */
const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const until = d => Math.round((new Date(String(d).slice(0, 10) + 'T12:00:00') - new Date(day(0) + 'T12:00:00')) / 864e5);

/* the source of one named function, read by its braces */
function fnSrc(src, name){
  const m = new RegExp('(?:async\\s+)?function\\s+' + name + '\\s*\\(').exec(src);
  if (!m) throw new Error('no function ' + name);
  let i = src.indexOf('{', src.indexOf(')', m.index)), depth = 0;
  for (let j = i; j < src.length; j++){ const ch = src[j]; if (ch === '{') depth++; else if (ch === '}'){ depth--; if (!depth) return src.slice(m.index, j + 1); } }
  throw new Error('unbalanced ' + name);
}

/* the Board, its lists and the Obligations page in one world */
function board(contracts){
  const win = buildWorld({ obligations: true, family: true, homeView: true }).win;
  win.todayISO = () => day(0);
  win.daysUntil = until;
  win.state = { contracts, settings: {}, view: 'dashboard' };
  win.getContract = id => win.state.contracts.find(x => x.id === id);
  win.currentUser = () => ({ id: 'u', name: 'T', role: 'legal' });
  win.eval(HB);
  return win;
}
/* one contract: a real late step of ours, a step held back by it (its date passed too), and two late of theirs */
const chain = () => ({ id: 'MK-1', name: 'Supply', status: 'Signed', counterparty: 'Juno', folder: 'proc', value: 10, metadata: {}, obligations: [
  { id: 'a', desc: 'Pay the deposit', due: day(-10), party: 'us', status: 'open', quote: 'The Buyer shall pay the deposit', clause: '4.1' },
  { id: 'b', desc: 'Pay the balance', due: day(-3), party: 'us', status: 'open', after: 'a' },
  { id: 'c', desc: 'Deliver the goods', due: day(-5), party: 'theirs', status: 'open' },
  { id: 'e', desc: 'Insure the cargo', due: day(-1), party: 'theirs', status: 'open' },
] });

test('R25-1 a step held back by an earlier one is not late on the Board, its trend, its panel, a lesson or the bell', () => {
  const c = chain(), win = board([c]);
  assert.equal(win.obligationBlocked(c.obligations[1], c), true, 'control: the balance waits on the deposit');
  assert.equal(win.obligationsDoorCount(), 3, 'control: the sidebar badge counts three late, the held step not');
  const d = win.hbBookData('all', { whole: true });
  assert.equal(d.figs.overdue.n, 3, 'the Board\'s Duties overdue counts the held-back step');
  assert.equal(win.hbOverdue([c]).length, 3, 'hbOverdue counts the held-back step');
  const sp = win.hbFigSeries('overdue', d);
  assert.equal(sp[sp.length - 1].v, d.figs.overdue.n, 'the trend\'s today point is not the figure');
  const P = win.hbPanelData('obl', 'all');
  assert.equal(P.n, 3, 'the Board\'s duties panel lists the held-back step as late');
  /* the old Home tile and a lesson's late bar ask the one reading */
  assert.match(strip(R('js/views/home.js')), /obLate\s*=\s*obDue\.filter\(o\s*=>\s*\(?typeof window\.obligationLateNow/, 'the Home tile counts it late');
  assert.match(strip(R('js/lesson.js')), /duties_months[\s\S]{0,400}obligationLateNow/, 'a lesson\'s late bar counts it late');
});

/* the bell's duty rows (buildAlerts' sixth block), run as written */
function bellDuties(contracts){
  const s = strip(APP), a = s.indexOf('if(window.openObligations && window.obligationRemindsMe){'), b = s.indexOf('if(typeof window.contractDocuments', a);
  assert.ok(a > 0 && b > a, 'the bell\'s duty block was found');
  const win = board(contracts);
  const out = [];
  const ctx = Object.assign(Object.create(null), { cs: contracts, out, console });
  ctx.window = ctx;
  for (const k of ['openObligations', 'obligationRemindsMe', 'obligationBlocked', 'contractOnHold', 'getContract']) if (typeof win[k] === 'function') ctx[k] = win[k];
  ctx.contractOnHold = c => !!(c && c.hold && c.hold.at);
  ctx.obligationRemindsMe = () => true;
  ctx.i18t = (k, v) => k + ':' + (v && v.desc); ctx.i18tn = (k, n, v) => k + ':' + (v && v.desc);
  ctx.push = (kind, c, text, go, extra) => out.push({ kind, id: c.id, text, ...(extra || {}) });
  vm.runInNewContext(s.slice(a, b), ctx);
  return out;
}
test('R25-1 (bell) Needs you never rings a held-back step as overdue', () => {
  const rows = bellDuties([chain()]);
  assert.ok(rows.some(r => /Pay the deposit/.test(r.text)), 'control: the real late step rings');
  assert.ok(!rows.some(r => /Pay the balance/.test(r.text)), 'the held-back step rings as overdue: ' + JSON.stringify(rows.map(r => r.text)));
});
test('R25-4 Needs you never rings the duties of a deal on hold', () => {
  const held = Object.assign(chain(), { id: 'MK-H', hold: { at: new Date().toISOString(), why: 'In dispute' } });
  const free = Object.assign(chain(), { id: 'MK-F' });
  const rows = bellDuties([held, free]);
  assert.ok(rows.some(r => r.id === 'MK-F'), 'control: a deal not on hold still rings');
  assert.ok(!rows.some(r => r.id === 'MK-H'), 'a deal on hold rings its duties: ' + JSON.stringify(rows.map(r => r.id + ' ' + r.text)));
});

test('R25-2 a door into Obligations lands on what it counted: late only, whose, or its set — and no chip left from before', () => {
  const c = chain(), win = board([c]);
  /* an earlier visit left a chip chosen */
  win.eval("_obnF.cid = 'MK-OLD'; _obnF.rem = 'some';");
  win.obwGoFiltered({ state: 'overdue' });
  assert.deepEqual(JSON.parse(win.eval('JSON.stringify(_obnF)')), { who: 'all', cid: 'all', st: 'late', rem: 'all' }, 'the overdue door does not narrow the page to its late duties');
  win.obwGoFiltered({ state: 'open', side: 'theirs' });
  assert.equal(win.eval('_obnF.who'), 'theirs', 'a door for their side lands on both sides');
  /* a set handed over (Explorer's reminder line, Jambo) narrows the list */
  const rows = win.obnRows();
  const keep = rows.find(r => r.id === 'c');
  win.obwGoFiltered({ only: { keys: [keep._key], label: 'Their late duty' } });
  const pass = JSON.parse(JSON.stringify(rows.filter(r => win.obnPassF(r)).map(r => r.id)));
  assert.deepEqual(pass, ['c'], 'the set handed over is ignored by the page: ' + JSON.stringify(pass));
  assert.match(win.obnChipsHtml(rows), /data-obw-only-clear/, 'the set\'s own chip (and its ×) is not drawn');
});

test('R25-9 a chip on the Obligations page steps once however often the page was drawn', () => {
  const s = strip(OB), a = s.indexOf('function obnTwoRender('), b = s.indexOf('\nfunction ', a + 30);
  const body = s.slice(a, b);
  assert.ok(/closest\('\[data-obs-chip\]'\)/.test(body), 'control: the chip listener is found');
  assert.ok(/_obnChipWired/.test(body), 'the chip listener is bound again on every full paint of the same host');
});

test('R25-5 Read down\'s "duties are late" is the Board\'s own count', () => {
  const c = chain(), win = board([c]);
  const fig = win.hbBookData('all', { whole: true }).figs.overdue.n;
  const late = win.hbRdnRead().late;
  assert.equal(late, fig, 'Read down says ' + late + ' late while the Board\'s Duties overdue says ' + fig);
  assert.ok(win.hbRdnRead().lateQ, 'control: the late duty\'s own words still ride the sentence');
});

test('R25-6 Read down\'s year and the Board\'s ending trend end on the reader\'s own day, east of Greenwich too', () => {
  const was = process.env.TZ;
  process.env.TZ = 'Pacific/Kiritimati';   /* fourteen hours ahead of UTC: local midnight is the UTC day before */
  try {
    const inYear = (() => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setFullYear(d.getFullYear() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
    const c = { id: 'MK-Y', name: 'Lease', status: 'Signed', counterparty: 'Juno', folder: 'proc', value: 10, metadata: {}, expiry: inYear, obligations: [] };
    const e90 = { id: 'MK-90', name: 'Lease 90', status: 'Signed', counterparty: 'Juno', folder: 'proc', value: 10, metadata: {}, expiry: day(90), obligations: [] };
    const win = board([c, e90]);
    assert.ok(win.hbRdnRead().ending.some(x => x.id === 'MK-Y'), 'an agreement ending a year from today is left out of "ending within a year"');
    const d = win.hbBookData('all', { whole: true });
    const sp = win.hbFigSeries('ending', d);
    assert.equal(sp[sp.length - 1].v, d.figs.ending.n, 'the ending trend\'s today point leaves out the ninetieth day');
  } finally { if (was == null) delete process.env.TZ; else process.env.TZ = was; }
});

/* "/" command cards, drawn as written */
function caCtx(){
  const ctx = { console, Date, Map, Set, JSON, Number, String, Array, Object, Math, isFinite };
  ctx.window = ctx;
  ctx._caE = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  ctx._caT = (k, v) => k + (v ? JSON.stringify(v) : '');
  ctx.caRef = c => c.id;
  vm.createContext(ctx);
  vm.runInContext('const CA_CHANGED_GROUPS = ' + /const CA_CHANGED_GROUPS = (\[[^\]]*\])/.exec(CA)[1] + '; const CA_CHANGED_DAYS = 7, CA_CHANGED_READ = 200, CA_CMD_ROWS_MAX = 8;', ctx);
  for (const n of ['caCmdWhenSaid', 'caCmdChangedHtml', 'caCmdRowHtml', 'caCmdApproveHtml']) vm.runInContext(fnSrc(CA, n), ctx);
  return ctx;
}
test('R25-7 What\'s changed: a group over several contracts opens all of them, one contract opens it', () => {
  const ctx = caCtx();
  const items = [{ g: 'replies', id: 'MK-1', line: 'Juno replied on MK-1', n: 2 }, { g: 'replies', id: 'MK-2', line: 'Kevian replied on MK-2', n: 1 },
    { g: 'decisions', id: 'MK-3', line: 'Approved MK-3', n: 1 }];
  const html = ctx.caCmdChangedHtml(items, { at: new Date().toISOString() }, new Date().toISOString(), false, '', '', '');
  const rowOf = g => html.split('<div class="ca-cmd-row">').find(x => x.includes('ca_chg_g_' + g));
  assert.ok(/data-cid="MK-3"/.test(rowOf('decisions')), 'control: one contract opens it');
  const rep = rowOf('replies');
  assert.ok(/MK-1/.test(rep) && /MK-2/.test(rep.split('<button')[1] || ''), 'the Replies row\'s Open carries only the first contract: ' + rep);
  assert.match(strip(CA), /go === 'show'[\s\S]{0,300}regShowOnly/, 'the press opens the Contracts list on exactly those contracts');
});

test('R25-8 Approve: a row that needs your own look opens where its approval stands', () => {
  const ctx = caCtx();
  const c = { id: 'MK-9', counterparty: 'Juno', name: 'Supply' };
  const html = ctx.caCmdApproveHtml({ meets: [], look: [{ c, why: 'departs from the payment terms' }] }, 1);
  assert.match(html, /data-ca-cmd-go="approval" data-cid="MK-9"/, 'the row opens the contract\'s Dossier, not its approval: ' + html);
  assert.match(strip(CA), /go === 'approval'[\s\S]{0,200}needsYouGo\('approval'/, 'the press lands on the approval (needsYouGo)');
});

test('R25-3 the daily brief never lists a held-back step as overdue, nor the duties of a deal on hold', async () => {
  const h = await startHatiWithMail();
  try {
    const W = await seedWorkspace(h, { approvalRules: [] });
    const DOC = 'SUPPLY AGREEMENT\n\n4. Payment\nThe Buyer shall pay the deposit and then the balance.';
    await plantContract(h, null, { ...fixtureContract('MK-BR1', 'Kisumu Supply', 'Kabras Sugar', FOLDER_A, 900000, 'Signed', DOC), hash: 'x',
      obligations: [
        { id: 'k1', desc: 'Pay the Kisumu deposit', party: 'ours', due: day(-10), status: 'open', assignee: 'Unrestricted Legal' },
        { id: 'k2', desc: 'Pay the Kisumu balance', party: 'ours', due: day(-3), status: 'open', assignee: 'Unrestricted Legal', after: 'k1' },
      ] });
    await plantContract(h, null, { ...fixtureContract('MK-BR2', 'Disputed Eldoret Haulage', 'Kabras Sugar', FOLDER_A, 900000, 'Signed', DOC), hash: 'x',
      hold: { at: new Date().toISOString(), by: 'Amina Otieno', why: 'In dispute' },
      obligations: [{ id: 'e1', desc: 'Return the Eldoret trailers', party: 'ours', due: day(2), status: 'open', assignee: 'Unrestricted Legal' }] });
    h.mail.reset();
    const r = await W.admin.raw('/api/daily-brief/run', { method: 'POST', body: {} });
    assert.equal(r.status, 200, r.text);
    await new Promise(res => setTimeout(res, 300));
    const brief = h.mail.sent.filter(m => m.to === 'everything@example.co.ke').map(m => m.subject + '\n' + m.text).join('\n');
    assert.match(brief, /Pay the Kisumu deposit/, 'control: the real late step is in the brief');
    assert.doesNotMatch(brief, /Pay the Kisumu balance/, 'the brief lists the held-back step as overdue');
    assert.doesNotMatch(brief, /Eldoret trailers/, 'the brief lists a deal on hold\'s duty');
  } finally { await h.stop(); }
});
