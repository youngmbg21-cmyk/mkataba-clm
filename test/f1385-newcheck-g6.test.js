'use strict';
/* f1385 — NEW-CHANGES CHECK G6 (1 Dec 2026): the owner's decisions built on 30 Nov 2026 (#1152, #1153, #1154), read
   again for what they missed. Each check red on origin/main.
   Run: node --test --test-reporter=spec test/f1385-newcheck-g6.test.js

   G6-1 (item 9, "a deal on hold reads On hold, never late, everywhere"): Explorer's panel ("N overdue" under the ring of
        the contracts the map drew, igOverviewFive) still counted a held deal's duties — and a payment chain's held-back
        step — as overdue, by the raw date. It now asks obligationLateOf, the one question every late count asks.
   G6-2 (item 2, "only an admin may move a template out of a private stream; the page greys the choice"): Revert on a
        saved template's version history copied the older version's value stream forward. For a member who is not an
        admin, a version filed in another stream moved the template out of its private stream on the page; the server
        refused the whole save (403), so the page showed a move and a revert that never happened. Now the wording comes
        back and the stream stays, said in the question before the revert. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const day = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const until = d => Math.round((new Date(String(d).slice(0, 10) + 'T12:00:00') - new Date(day(0) + 'T12:00:00')) / 864e5);
function fnSrc(src, name){
  const m = new RegExp('(?:async\\s+)?function\\s+' + name + '\\s*\\(').exec(src);
  if (!m) throw new Error('no function ' + name);
  let i = src.indexOf('{', src.indexOf(')', m.index)), depth = 0;
  for (let j = i; j < src.length; j++){ const ch = src[j]; if (ch === '{') depth++; else if (ch === '}'){ depth--; if (!depth) return src.slice(m.index, j + 1); } }
  throw new Error('unbalanced ' + name);
}

/* ═══ G6-1 · EXPLORER'S PANEL COUNTS ONLY WHAT IS LATE NOW ═══ */
const free = () => ({ id: 'MK-F', name: 'Fuel', status: 'Signed', counterparty: 'Nordvik', folder: 'proc', metadata: {}, obligations: [
  { id: 'f1', desc: 'Deliver the fuel', due: day(-4), party: 'theirs', status: 'open' }] });
const held = () => ({ id: 'MK-H', name: 'Trailers', status: 'Signed', counterparty: 'Eldoret', folder: 'proc', metadata: {},
  hold: { at: new Date(Date.now() - 20 * 864e5).toISOString(), by: 'Amina', why: 'In dispute' }, obligations: [
    { id: 'h1', desc: 'Pay the instalment', due: day(-6), party: 'us', status: 'open' },
    { id: 'h2', desc: 'Return the trailers', due: day(-2), party: 'theirs', status: 'open' }] });
const chain = () => ({ id: 'MK-C', name: 'Tranches', status: 'Signed', counterparty: 'Juno', folder: 'proc', metadata: {}, obligations: [
  { id: 'c1', desc: 'First tranche', due: day(-10), party: 'us', status: 'open' },
  { id: 'c2', desc: 'Second tranche', due: day(-3), party: 'us', status: 'open', after: 'c1' }] });

/* the panel's own count, run as the panel runs it (the statement lifted from igOverviewFive) in a world with the real
   js/obligations.js */
function explorerLate(cs){
  const win = buildWorld({ obligations: true }).win;
  win.todayISO = () => day(0); win.daysUntil = until;
  win.state = { contracts: cs, settings: {}, view: 'intel' };
  win.getContract = id => cs.find(c => c.id === id);
  const body = fnSrc(R('js/views/intelligence.js'), 'igOverviewFive');
  const at = body.indexOf('let late=0;');
  assert.ok(at > 0, 'the panel counts its late duties');
  const stmt = body.slice(at, body.indexOf('\n', at));
  win.__cs = cs;
  return win.eval(`(()=>{ const drawnCs=window.__cs, today0=todayISO(); ${stmt} return late; })()`);
}
test('G6-1 Explorer\'s panel does not count a held deal\'s duties as overdue (red before: 3)', () => {
  assert.equal(explorerLate([free(), held()]), 1, 'only the free deal\'s duty is late');
});
test('G6-1 nor a payment chain\'s step held back by an earlier one (red before: 3)', () => {
  assert.equal(explorerLate([free(), chain()]), 2, 'the first tranche and the fuel; the second tranche waits its turn');
});
test('G6-1 control: a free deal\'s late duty is still counted', () => {
  assert.equal(explorerLate([free()]), 1);
});

/* ═══ G6-2 · REVERT BRINGS BACK THE WORDING, NEVER A MOVE OUT OF A PRIVATE STREAM, FOR ANYONE BUT AN ADMIN ═══ */
function versions(admin){
  const win = buildWorld({ templates: true, templateFields: true }).win;
  win.eval(R('js/views/library.js'));
  /* core.js's own readings (the world does not load core.js): who is an admin, which stream is private, and the reason */
  const CORE = R('js/core.js'), lift = re => { const m = re.exec(CORE); assert.ok(m, 'core.js carries ' + re); return m[0]; };
  win.eval([lift(/const isAdmin = [^\n]*/), lift(/const privateStreamsMap=[^\n]*/), lift(/const streamIsPrivate=[^\n]*/),
    lift(/const tplStreamMoveShut=[^\n]*\n[^\n]*/)].join('\n') + '\nwindow.tplStreamMoveShut=tplStreamMoveShut;');
  const rec = { id: 'tp1', name: 'Coast side letter', folder: 'priv', body: 'Now words.', text: 'Now words.', fields: [], version: 2,
    versions: [{ n: 1, at: '2026-11-01', by: 'A', note: 'Original', name: 'Coast side letter', folder: 'open', body: 'Old words.', format: 'plain', fields: [] }] };
  const saved = [], asked = [];
  win.FOLDERS = { priv: { id: 'priv', name: 'Coast acquisition' }, open: { id: 'open', name: 'Sales' } };
  win.currentUser = () => ({ id: 'u', name: 'Grace', role: admin ? 'admin' : 'legal' });
  win.state = { contracts: [], settings: { customTemplates: [rec], privateStreams: { priv: { on: true, ids: ['u'] } } }, view: 'templates' };
  win.customTemplates = () => win.state.settings.customTemplates;
  win.saveCustomTemplates = list => { saved.push(list); win.state.settings.customTemplates = list; };
  win.confirmDialog = async o => { asked.push(o.message); return true; };
  win.templateUsage = () => ({ count: 0 });
  win.openModal = html => { win.document.body.innerHTML = html; };
  win.closeModal = () => {}; win.toast = () => {}; win.renderTemplatesPage = () => {};
  win.openTemplateVersions('tp1');
  return { win, saved, asked };
}
async function revert(admin){
  const V = versions(admin);
  const b = V.win.document.querySelector('[data-tv-revert="1"]');
  assert.ok(b, 'the old version has its Revert');
  b.dispatchEvent(new V.win.Event('click'));
  for (let i = 0; i < 20 && !V.saved.length; i++) await new Promise(r => setTimeout(r, 5));
  assert.equal(V.saved.length, 1, 'one save');
  return { t: V.saved[0].find(x => x.id === 'tp1'), asked: V.asked[0] };
}
test('G6-2 a member who is not an admin reverts the wording, and the template stays in its private stream (red before: moved to the open stream)', async () => {
  const { t, asked } = await revert(false);
  assert.equal(t.body, 'Old words.', 'the wording comes back');
  assert.equal(t.folder, 'priv', 'no move out of the private stream, which the server refuses with the whole save');
  assert.match(asked, /Only an admin may move it out of that stream/, 'the question says the stream stays, and why');
});
test('G6-2 control: an admin\'s revert brings the old version\'s stream back too, as before', async () => {
  const { t, asked } = await revert(true);
  assert.equal(t.folder, 'open');
  assert.doesNotMatch(asked, /Only an admin/);
});

/* ═══ FRESH REVIEWER (1 Dec 2026): four more late counts item 9 did not reach ═══
   G6-3 the Board's duties story ("Overdue duties, by counterparty", "… by who owns them", hbStoryData 'obligations');
   G6-4 the Key terms map of the deal (ovMapData: a held deal's duty drawn and worded "Late", the arc red);
   G6-5 the party's history ("late N times", partyHistoryOf → the arrival prep) counted a held deal's open duty;
   G6-6 the hand-over sheet (whItemHtml over GET /api/users/:id/holdings) badged a held deal's duty "Late". */
test('G6-3 the Board\'s duties story counts only what is late now (red before: the held deal\'s and the waiting step\'s duties)', () => {
  const win = buildWorld({ obligations: true }).win;
  win.todayISO = () => day(0); win.daysUntil = until;
  const cs = [free(), held(), chain()];
  win.state = { contracts: cs, settings: {}, view: 'dashboard' };
  win.getContract = id => cs.find(c => c.id === id);
  const body = fnSrc(R('js/views/homeboard.js'), 'hbStoryData');
  const at = body.indexOf('const late = duties.filter');
  assert.ok(at > 0, 'the story counts its late duties');
  const stmt = body.slice(at, body.indexOf(', coming', at)) + ';';
  win.__cs = cs;
  const n = win.eval(`(()=>{ const today=todayISO(); const duties=[]; window.__cs.forEach(c=>c.obligations.forEach(o=>duties.push({ c, o, due:o.due }))); ${stmt} return late.map(d=>d.o.id).join(','); })()`);
  assert.equal(n, 'f1,c1', 'the fuel and the first tranche only');
});

function ovMap(c){
  const win = buildWorld({ contractView: true, obligations: true }).win;
  win.todayISO = () => day(0); win.daysUntil = until;
  win.state = { contracts: [c], settings: {}, view: 'dashboard' };
  win.getContract = id => (id === c.id ? c : null);
  win.contractParties = () => [{ id: 'p0', name: 'Us Ltd' }, { id: 'p1', name: c.counterparty }];
  return win;
}
test('G6-4 the Key terms map reads a held deal\'s duties "On hold", never late (red before: Late, the arc red)', () => {
  const c = held(), win = ovMap(c), D = win.ovMapData(c);
  const all = D.duties.ours.concat(D.duties.theirs);
  assert.ok(all.length === 2 && all.every(x => x.st !== 'r' && x.held), JSON.stringify(all));
  assert.ok(D.parties.every(p => p.worst !== 'r'), 'no side drawn late');
  const pane = String(win.ovMapPane(c, D, 'ours') || '');
  assert.match(pane, /Pay the instalment[\s\S]*?<small>On hold/, 'the row says On hold');
  assert.doesNotMatch(pane, /<small>Late/);
  const svg = win.ovMapSvg(D);
  assert.match(svg, /Pay the instalment · On hold/, 'the moving dot says On hold');
  assert.doesNotMatch(svg, /· Late</);
});
test('G6-4 a step held back by an earlier one is not drawn late; the earlier one is (red before: both late)', () => {
  const c = chain(), D = ovMap(c).ovMapData(c);
  const st = Object.fromEntries(D.duties.ours.map(x => [x.id, x.st]));
  assert.equal(st.c1, 'r'); assert.equal(st.c2, 's');
});

test('G6-5 the party\'s history does not count a held deal\'s open duty as late (red before: 1)', () => {
  const win = buildWorld({ obligations: true }).win;
  win.todayISO = () => day(0); win.daysUntil = until;
  win.eval(R('js/views/customers.js'));
  const h = held(); h.obligations.forEach(o => { o.party = 'theirs'; });
  const now = { id: 'MK-N', name: 'New one', status: 'Draft', counterparty: 'Eldoret', metadata: {}, obligations: [] };
  const free2 = { ...free(), id: 'MK-F2', counterparty: 'Eldoret' };
  win.state = { contracts: [now, h, free2], settings: {}, view: 'dashboard' };
  win.getContract = id => win.state.contracts.find(c => c.id === id);
  win.cuBook = () => win.state.contracts;
  const hist = win.partyHistoryOf(now);
  assert.equal(hist.n, 2);
  assert.equal(hist.late, 1, 'only the free deal\'s late delivery');
});

test('G6-6 the hand-over sheet badges a held deal\'s duty "On hold", not Late (red before: Late)', () => {
  const S = R('js/views/settings.js');
  const body = fnSrc(S, 'whItemHtml');
  assert.match(body, /it\.kind === 'duty' && it\.held \? \['is-quiet', i18t\('ob_w_held'\)\]/, 'the badge asks the server\'s held');
  assert.match(body, /const late = !it\.waits && it\.due/, 'a waiting step is not late');
  const SRV = R('server/server.js').replace(/\/\*[\s\S]*?\*\//g, '');
  const ho = fnSrc(SRV, 'srvHoldingsOf');
  assert.match(ho, /const held = srvObligationOnHold\(c, o\), waits = held \|\| srvObligationBlocked\(c, o\);/);
  assert.match(ho, /\.\.\.\(held \? \{ held: true \} : \{\}\), \.\.\.\(waits \? \{ waits: true \} : \{\}\)/);
});

describe('G6-6 on the server: the holdings say which duty is on hold or waits', () => {
  let h, W;
  before(async () => {
    const { startHati, seedWorkspace } = require('./helpers');
    h = await startHati({ HATI_AGENTS_AUTO: 'off' }); W = await seedWorkspace(h, { approvalRules: [] });
    const U = W.users.unrestricted;
    const c = await W.admin.json('/api/contracts/MK-A2'); const v = c._v; delete c._v;
    c.obligations = [{ id: 'ob1', desc: 'Send the report', due: day(-3), party: 'us', assignee: U.name }];
    c.hold = { at: new Date().toISOString(), by: 'Admin', why: 'In dispute' };
    await W.admin.json('/api/contracts/MK-A2', { method: 'PUT', body: { contract: c, baseVersion: v } });
    const b = await W.admin.json('/api/contracts/MK-B2'); const bv = b._v; delete b._v;
    b.obligations = [{ id: 'b1', desc: 'First', due: day(-9), party: 'us', assignee: U.name },
      { id: 'b2', desc: 'Second', due: day(-2), party: 'us', assignee: U.name, after: 'b1' }];
    await W.admin.json('/api/contracts/MK-B2', { method: 'PUT', body: { contract: b, baseVersion: bv } });
  });
  after(async () => { if (h) await h.stop(); });
  test('a held deal\'s duty is held, a step behind an earlier one waits, a free late one neither (red before: none marked)', async () => {
    const H = await W.admin.json('/api/users/' + W.users.unrestricted.id + '/holdings');
    const by = Object.fromEntries(H.items.filter(x => x.kind === 'duty').map(x => [x.ref, x]));
    assert.ok(by['MK-A2:ob1'] && by['MK-A2:ob1'].held && by['MK-A2:ob1'].waits, JSON.stringify(H.items));
    assert.ok(by['MK-B2:b2'] && !by['MK-B2:b2'].held && by['MK-B2:b2'].waits, JSON.stringify(by['MK-B2:b2']));
    assert.ok(by['MK-B2:b1'] && !by['MK-B2:b1'].held && !by['MK-B2:b1'].waits, JSON.stringify(by['MK-B2:b1']));
  });
});
