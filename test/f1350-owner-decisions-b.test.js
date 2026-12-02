'use strict';
/* f1350 — THE OWNER'S DECISIONS, 30 Nov 2026, BATCH B (items 4, 5 and 9 of the Deep Check's open questions; each check
   red on origin/main 4f0c531a0).
   Run: node --test --test-reporter=spec test/f1350-owner-decisions-b.test.js

   (4) The greeting's "N things are late" / "I prepared N for you" opened Contracts on the contracts they stand on (owner,
       22 Nov 2026) even where those were not N: two things on one contract, or one about no contract (a note), and the
       list held fewer than N. The owner (30 Nov 2026): when they do not match one for one, the press opens the Board's
       own list on its chip (Late; Jambo). hbRowsOneToOne.
   (5) The Contracts landing's "Contracts" figure counted the archived on the shelf while the "All" list it opens leaves
       them out. The owner (30 Nov 2026): the number leaves the archived out, so it matches All; they stay counted on the
       Ended & archived row. regLandingAllOf.
   (9) A deal ON HOLD for a dispute: its duties counted late on the Board's Duties overdue, the sidebar badge, the
       Obligations page's Late, Read down, the phone and the lessons, while the bell and the morning brief stood down
       (R25-3/R25-4). The owner (30 Nov 2026): its duties read "On hold" (not late) everywhere and leave every late
       count. One reading: obligationOnHold (contractOnHold, the bell's own question), through obligationLateNow,
       obligationBand / obligationWindow ('held') and obligationWaits; the server's twin srvObligationOnHold. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { buildWorld } = require('./world');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const HB = R('js/views/homeboard.js');

const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const until = d => Math.round((new Date(String(d).slice(0, 10) + 'T12:00:00') - new Date(day(0) + 'T12:00:00')) / 864e5);
function fnSrc(src, name){
  const m = new RegExp('(?:async\\s+)?function\\s+' + name + '\\s*\\(').exec(src);
  if (!m) throw new Error('no function ' + name);
  let i = src.indexOf('{', src.indexOf(')', m.index)), depth = 0;
  for (let j = i; j < src.length; j++){ const ch = src[j]; if (ch === '{') depth++; else if (ch === '}'){ depth--; if (!depth) return src.slice(m.index, j + 1); } }
  throw new Error('unbalanced ' + name);
}

/* ═══ (4) THE GREETING'S DOORS MATCH THEIR NUMBER ═══ */
function greet(nd, held){
  const w = buildWorld({ intelView: true }).win;
  w.state = { contracts: [], settings: {}, view: 'dashboard' };
  w.FOLDERS = {};
  w.currentUser = () => ({ id: 'u', name: 'Maria Lind', role: 'admin' });
  w.eval(R('js/components.js'));
  w.eval(HB);
  w.newLookOn = () => true; w.cn2Greet = () => 'Good morning, Maria.';
  w.ndRead = () => nd; w.ndOnBoard = D => ({ jambo: D.jambo, you: D.you, n: D.jambo.length + D.you.length });
  w.getContract = id => (held || []).includes(id) ? { id } : null;
  return w;
}
test('(4) two late things on ONE contract open the Board\'s Late list, never a one-contract list under "2 things are late"', () => {
  const w = greet({ late: 2, oldest: 3, jambo: [], you: [{ late: 1, y: { x: { c: { id: 'MK-1' } } } }, { late: 1, al: { id: 'MK-1' } }] }, ['MK-1']);
  const say = w.hbGreetSayHtml(null, null);
  assert.match(say, /<button type="button" class="hb-gr-a is-late" data-hb-gr="late">2 things are late<\/button>/, 'the press opens the Board\'s own Late list: ' + say);
  assert.ok(!/data-rd-show/.test(say), 'no Contracts list of fewer than N');
});
test('(4) a late thing about no contract (a note) opens the Board\'s Late list', () => {
  const w = greet({ late: 2, oldest: 3, jambo: [], you: [{ late: 1, y: { x: { c: { id: 'MK-1' } } } }, { late: 1, y: { k: 'note', n: { id: 'n1' } } }] }, ['MK-1']);
  assert.match(w.hbGreetSayHtml(null, null), /data-hb-gr="late">2 things are late</);
});
test('(4) two things Jambo prepared on one contract open the Board\'s Jambo list', () => {
  const w = greet({ late: 0, oldest: 0, jambo: [{ late: 0, it: { cid: 'MK-2' } }, { late: 0, it: { c: { id: 'MK-2' } } }], you: [] }, ['MK-2']);
  assert.match(w.hbGreetSayHtml(null, null), /data-hb-gr="jambo">I prepared 2 for you</);
});
test('(4) one for one still opens Contracts on exactly those (the 22 Nov door stands where it is true)', () => {
  const w = greet({ late: 2, oldest: 3, jambo: [{ late: 1, it: { cid: 'MK-1' } }], you: [{ late: 1, y: { x: { c: { id: 'MK-3' } } } }] }, ['MK-1', 'MK-3']);
  assert.match(w.hbGreetSayHtml(null, null), /data-rd-show="MK-1,MK-3" data-rd-label="2 things are late"/);
  /* a bundle of details counts its urgent members late: one urgent of three is one thing on one contract */
  const b = greet({ late: 1, oldest: 1, jambo: [], you: [{ late: 1, bundle: [{ urgent: true, x: { c: { id: 'MK-4' } } }, { x: { c: { id: 'MK-5' } } }, { x: { c: { id: 'MK-6' } } }] }] }, ['MK-4', 'MK-5', 'MK-6']);
  assert.match(b.hbGreetSayHtml(null, null), /data-rd-show="MK-4" data-rd-label="1 thing is late"/);
});
test('(4) WHO MUST NOT: a late thing on a contract the reader may not open sends them to the Board, never a list that drops it or names it', () => {
  const w = greet({ late: 2, oldest: 3, jambo: [], you: [{ late: 1, y: { x: { c: { id: 'MK-1' } } } }, { late: 1, y: { x: { c: { id: 'MK-SECRET' } } } }] }, ['MK-1']);
  const say = w.hbGreetSayHtml(null, null);
  assert.match(say, /data-hb-gr="late"/, 'the Board\'s Late list');
  assert.ok(!/MK-SECRET/.test(say), 'the id of a contract the reader does not hold is never on the page');
});

/* ═══ (5) THE LANDING'S "Contracts" IS THE "All" LIST IT OPENS ═══ */
function landing(contracts){
  const win = buildWorld({ registerView: true, family: true }).win;
  win.state = { contracts, settings: {}, view: 'register' };
  win.getContract = id => win.state.contracts.find(x => x.id === id);
  win.todayISO = () => day(0);
  win.newLookOn = () => true;
  win.FOLDERS = { proc: { id: 'proc', name: 'Procurement' }, sales: { id: 'sales', name: 'Sales' } };
  win.canAccessFolder = f => f !== 'sales';
  win.daysUntil = until;
  win.contractExpired = c => !!c && c.status === 'Signed' && !!c.expiry && c.expiry < day(0);   /* the world stubs it false */
  win.eval('_regOpts = { home: true, hostId: "ct-place" };');   /* the Contracts place, as Home draws it */
  if (typeof win.familyIndexDirty === 'function') win.familyIndexDirty();
  return win;
}
const book = () => [
  { id: 'A1', name: 'Supply', status: 'Signed', counterparty: 'Juno', folder: 'proc', expiry: day(200), metadata: {} },
  { id: 'A2', name: 'Lease', status: 'Under Review', counterparty: 'Juno', folder: 'proc', expiry: day(300), metadata: {} },
  { id: 'A3', name: 'Old deal', status: 'Signed', counterparty: 'Juno', folder: 'proc', expiry: day(-40), metadata: { expiryDate: day(-40) }, signatures: [{ party: 'us' }] },
  { id: 'A4', name: 'Declined', status: 'Declined', counterparty: 'Juno', folder: 'proc', metadata: {} },
  { id: 'A5', name: 'Put away', status: 'Signed', counterparty: 'Juno', folder: 'proc', expiry: day(100), archived: true, metadata: {} },
  { id: 'A6', name: 'Put away too', status: 'Draft', counterparty: 'Juno', folder: 'proc', archived: true, metadata: {} },
];
const figAll = html => { const m = /data-ctf-fig="all"[^>]*><span>[^<]*<\/span><b>(\d+)<\/b>/.exec(html); return m ? Number(m[1]) : null; };
test('(5) the landing\'s "Contracts" leaves the archived out and equals the All list its press opens', () => {
  const win = landing(book());
  const html = win.regFoldersHtml();
  const R0 = win.regState(); R0.type = 'all'; R0.view = null; R0.only = null;
  const all = win.regFiltered().length;
  /* RE-POINTED 2 Dec 2026 (owner: "Past end date only" — declined and archived are their own words on the shelf, and the
     book's four parts add up to All; js/bookcount.js): All lists the live, the ended and the in-review, never the
     declined nor the archived — so "Contracts" is the Board's "Where all N stand" */
  assert.equal(all, 3, 'control: All lists the live, the ended and the in review, never the declined nor the archived');
  assert.equal(figAll(html), all, '"Contracts" ' + figAll(html) + ' opens a list of ' + all);
  const end = /<tr data-ctf-ended[^>]*>[\s\S]*?<td class="ctf-n">(\d+)<\/td>/.exec(html);
  assert.equal(end && Number(end[1]), 4, 'the archived stay counted on the Ended & archived row (ended, declined, two archived)');
});
test('(5) a contract in no folder is on All, so the figure counts it too (the number is the list behind it)', () => {
  const win = landing(book().concat([{ id: 'A7', name: 'Loose', status: 'Signed', counterparty: 'Juno', folder: '', expiry: day(90), metadata: {} }]));
  assert.equal(figAll(win.regFoldersHtml()), 4, 'RE-POINTED 2 Dec 2026: the declined is on the shelf, not All');
});
test('(5) only archived on the shelf: the figure says no shelf', () => {
  const cs = book().filter(c => !['A3', 'A4'].includes(c.id)), win = landing(cs);
  const html = win.regFoldersHtml();
  assert.equal(figAll(html), 2);
  assert.match(html, /data-ctf-fig="all"[^>]*><span>[^<]*<\/span><b>2<\/b><small>in 1 folder<\/small>/, 'the shelf is not said where none of it is on All');
});

/* ═══ (9) A DEAL ON HOLD READS "ON HOLD", NOT LATE, EVERYWHERE ═══ */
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
const free = () => ({ id: 'MK-F', name: 'Fuel', status: 'Signed', counterparty: 'Nordvik', folder: 'proc', value: 10, metadata: {}, obligations: [
  { id: 'f1', desc: 'Deliver the fuel', due: day(-4), party: 'theirs', status: 'open' }] });
const heldDeal = () => ({ id: 'MK-H', name: 'Trailers', status: 'Signed', counterparty: 'Eldoret', folder: 'proc', value: 10, metadata: {},
  hold: { at: new Date(Date.now() - 20 * 864e5).toISOString(), by: 'Amina', why: 'In dispute' }, obligations: [
    { id: 'h1', desc: 'Pay the instalment', due: day(-6), party: 'us', status: 'open' },
    { id: 'h2', desc: 'Return the trailers', due: day(-2), party: 'theirs', status: 'open' },
    { id: 'h3', desc: 'Service report', due: day(5), party: 'theirs', status: 'open' }] });

test('(9) the duties of a deal on hold leave the sidebar badge, the Board\'s Duties overdue, its trend and Read down', () => {
  const H = heldDeal(), F = free(), win = board([F, H]);
  assert.equal(win.obligationOnHold(H.obligations[0], H), true, 'control: the one reading says on hold');
  assert.equal(win.obligationsDoorCount(), 1, 'the sidebar badge counts a held deal\'s duties late');
  const d = win.hbBookData('all', { whole: true });
  assert.equal(d.figs.overdue.n, 1, 'the Board\'s Duties overdue counts a held deal\'s duties');
  assert.equal(JSON.stringify(win.hbOverdue([F, H]).map(o => o.cid)), '["MK-F"]');
  const sp = win.hbFigSeries('overdue', d);
  assert.equal(sp[sp.length - 1].v, 1, 'the trend\'s today point is the figure');
  const lateNow = win.openObligations().filter(o => win.obligationLateNow(o)).map(o => o.id);
  assert.equal(JSON.stringify(lateNow), '["f1"]', 'obligationLateNow: one late, the held deal\'s none');
});
test('(9) the Obligations page reads them "On hold": window, band, status, chip, the row\'s words; Late leaves them out', () => {
  const H = heldDeal(), F = free(), win = board([F, H]);
  const o = H.obligations[0];
  assert.equal(win.obligationWindow(o, H), 'held');
  assert.equal(win.obligationBand(o, H), 'held');
  assert.equal(win.obligationWindow(H.obligations[2], H), 'held', 'one due later is on hold too, not "due in 5 days"');
  assert.match(win.obligationStatusSay(o, H).html, /On hold/);
  assert.equal(win.obligationDueSay(o, H).sub, 'On hold');
  const rows = win.obnRows();
  const st = id => win.obnStatusOf(rows.find(r => r.id === id));
  assert.equal(st('h1'), 'held'); assert.equal(st('h2'), 'held'); assert.equal(st('f1'), 'late');
  assert.equal(win.obnWhenChip(rows.find(r => r.id === 'h2')).word, 'On hold');
  assert.ok(!win.obnTabOf(rows.find(r => r.id === 'h1'), 'late'), 'the Late tab leaves it out');
  assert.equal(win.obligationTabState(H).overdue, 0, 'the contract\'s own tab counts none late');
  /* no dead Chase: on a held deal it is grey with the reason; on a free deal it chases (asserted both ways) */
  const rowH = win.obnTableRowHtml(rows.find(r => r.id === 'h2')), rowF = win.obnTableRowHtml(rows.find(r => r.id === 'f1'));
  assert.match(rowH, /class="obt-act" disabled title="This contract is on hold, so no reminder goes\.">Chase</);
  assert.match(rowF, /data-obn-go="chase"/);
  /* both books */
  for (const k of ['ob_w_held', 'ob_band_held', 'obs_st_held', 'ob_chain_held', 'jov5_obp_t_held', 'obt_on_hold', 'cal_ck_held'])
    assert.equal((R('js/i18n.js').match(new RegExp('^\\s+' + k + ':', 'gm')) || []).length, 2, k + ' in both books');
});
test('(9) Jambo\'s duties and every raw count read the same: lessons, Explorer, the phone\'s piles, our promises', () => {
  const H = heldDeal(), win = board([free(), H]);
  assert.equal(win.obligationWaits(H.obligations[0], H), true);
  assert.equal(win.obligationLateOf(H.obligations[0], H), false);
  assert.equal(win.obligationLateOf(free().obligations[0], free()), true, 'control: a free deal\'s late duty is late');
  /* the phone's duties tab draws its piles by band: a held duty has a pile, never vanishes */
  assert.match(R('js/mobile-contract.js'), /const M_OB_BANDS = \['overdue','waiting','held','month','later','done'\]/);
  /* the Dossier's duty groups hold it */
  assert.match(R('js/paperdesk.js'), /\['held', \['held'\], 'ob_w_held'\]/);
});
test('(9) THE SERVER\'S TWIN: Jambo\'s get_obligations says onHold and never counts it overdue; the contract card\'s overdue leaves it out', () => {
  const SRV = R('server/server.js');
  const ctx = { dateOnly: s => s ? String(s).slice(0, 10) : null, copilotDaysUntil: until, contractCurrency: () => 'SEK',
    copilotObState: o => o.status === 'done' ? 'done' : (o.due && until(o.due) < 0 ? 'overdue' : 'open') };
  vm.createContext(ctx);
  ['srvObligationBlocked', 'srvObligationOnHold', 'srvObligationWaits', 'copilotObligationRow'].forEach(n => vm.runInContext(fnSrc(SRV, n), ctx));
  const H = heldDeal(), F = free();
  const row = vm.runInContext('copilotObligationRow', ctx)(H, H.obligations[0], { money: false });
  assert.equal(row.band, 'onHold', 'Jambo is told the held deal\'s duty is overdue: ' + row.band);
  assert.equal(vm.runInContext('copilotObligationRow', ctx)(F, F.obligations[0], { money: false }).band, 'overdue', 'control');
  const card = fnSrc(SRV, 'copilotCardOf');
  assert.match(card, /copilotObState\(o\) === 'overdue' && !srvObligationWaits\(c, o\)/, 'the card\'s overdue (list_portfolio\'s overdueObligations) asks the one question');
  assert.match(SRV, /enum: \['overdue', 'waiting', 'onHold', 'thisMonth', 'later', 'open', 'done'\]/, 'the tool names the band');
  assert.match(R('js/ai.js'), /band==='held'\?'onHold'/, 'the browser twin answers alike');
});
test('(9) WHO MUST NOT: a Viewer gets no work from a held deal either, and the bell and brief stay quiet (R25-3/R25-4 unchanged)', () => {
  const APP = R('js/app.js');
  assert.match(APP, /if\(\(c\.hold&&c\.hold\.at\) \|\| \(typeof obligationBlocked==='function'&&obligationBlocked\(o,c\)\)\) return;/, 'the bell\'s own question');
  const H = heldDeal(), win = board([H]);
  win.currentUser = () => ({ id: 'v', name: 'V', role: 'viewer' });
  assert.equal(win.obligationsDoorCount(), 0, 'nothing late counted for anyone');
});

/* ═══ (9) FRESH EYES BEFORE THE PUSH: the places the first pass missed ═══ */
test('(9) the reminders line says none goes on a held deal, and names no next reminder day', () => {
  const H = heldDeal(), win = board([H]);
  const plain = s => String(s).replace(/<[^>]+>/g, '');
  const why = win.i18t('srv_nudge_hold');
  assert.equal(plain(win.obligationReminderSay(H.obligations[0], H)), why, 'the panel\'s sentence promised a reminder the sweep never sends');
  assert.equal(plain(win.obligationReminderLine(H.obligations[0], H)), why, 'the row\'s short line likewise');
  assert.equal(win.obligationReminderDay(H.obligations[0], H), '', 'no next reminder day on a held deal');
  const F = free(); F.obligations[0].party = 'us';
  assert.notEqual(plain(win.obligationReminderSay(F.obligations[0], F)), why, 'control: a free deal is reminded as before');
});
test('(9) the old count overdueObligationCount and a payment chain on a held deal read "On hold", never overdue', () => {
  const H = heldDeal();
  H.obligations = [{ id: 'c1', desc: 'First instalment', due: day(-10), party: 'us', status: 'open' },
    { id: 'c2', desc: 'Second instalment', due: day(-3), party: 'us', status: 'open', after: 'c1' }];
  const win = board([free(), H]);
  assert.equal(win.overdueObligationCount(), 1, 'only the free deal\'s duty is late');
  const html = win.roomObligationsHtml(H);
  assert.ok(!/obt-chip is-over/.test(html), 'no Overdue chip on a held deal\'s chain');
  assert.match(html, /obt-chip is-wait">On hold</, 'its first step reads On hold');
  assert.match(html, /· 0 overdue ·/, 'the chain\'s head counts none overdue');
});
test('(9) the duty\'s panel greys its Chase now on a held deal, and the Next 30 days tile draws no red bar for it', () => {
  const H = heldDeal(), F = free(), win = board([F, H]);
  const rows = win.obnRows();
  const pH = win.obnOnePanel(rows.find(r => r.id === 'h2')), pF = win.obnOnePanel(rows.find(r => r.id === 'f1'));
  assert.match(pH, /class="obn-lg-chip" disabled title="This contract is on hold, so no reminder goes\.">Chase now</, 'the panel offered a live Chase now the route refuses');
  assert.ok(!/data-obn-go="chase"/.test(pH));
  assert.match(pF, /data-obn-go="chase"[^>]*>Chase now</, 'control: a free deal\'s panel chases');
  /* the tile's bars: the first (red) is the late ones; with only held duties past their day it is the floor height */
  const win2 = board([heldDeal()]);
  const tiles = win2.obnTilesHtml(win2.obnRows(), [], 0);
  const red = /<i class="is-late" style="height:(\d+)%"><\/i>/.exec(tiles);
  assert.ok(red && Number(red[1]) === 8, 'the red bar stands for no late duty: ' + (red && red[1]));
});
test('(9) the monthly report\'s "Obligations overdue" asks the one question on the server', () => {
  assert.match(R('server/server.js'), /if \(due && daysTo\(due\) < 0 && !srvObligationWaits\(c, o\)\) overdueOb\+\+;/);
});
