'use strict';
/* f1390 — THE OWNER'S ANSWERS TO THE NEW-CHANGES CHECK (1 Dec 2026, "use your recommendations for the questions").
   Q1 Making someone a Viewer asks for "Hand over their work" first, the same way Remove does (Remove's own step,
      whFirstAsk): on the person's sheet and through a business role that makes its holders Viewers.
   Q2 A handover never passes a signer seat: the hand-on said when someone is made a Viewer or removed (srvViewerHandOn)
      counts the seats apart and points to the contract's Signing route; it is said in the reader's language.
   Q3 The phone's Details page lists a negotiated paper's blanks only once no change is open, as the computer's Dossier
      does (#1144): while one is open, one quiet line and no Fill in for the paper's blanks.
   WHO MUST NOT: a non-admin is never asked and never reads anyone's holdings (no request leaves); a Viewer still reads
   the phone's Details as "viewer_reads_only"; the signer seat moves for nobody but through its own door. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const { startHati, seedWorkspace } = require('./helpers');
const ROOT = path.join(__dirname, '..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/* ---------------- Q2: the server's hand-on ---------------- */
describe('f1390 Q2 the hand-on counts a signer seat apart and points to the Signing route', () => {
  let h, W;
  const put = async (id, edit) => {
    const c = await W.admin.json('/api/contracts/' + id); const v = c._v; delete c._v;
    edit(c); return W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: c, baseVersion: v } });
  };
  before(async () => {
    h = await startHati({ HATI_AGENTS_AUTO: 'off' }); W = await seedWorkspace(h, { approvalRules: [] });
    const U = W.users.unrestricted, N = W.users.novalues;
    let r = await put('MK-A2', c => { c.owner = { id: U.id, name: U.name }; });
    assert.ok(r.status < 300, r.text);
    r = await put('MK-B2', c => { c.signerPlan = [{ id: 's1', party: 'us', memberId: U.id, name: U.name, email: U.email },
      { id: 's2', party: 'us', memberId: N.id, name: N.name, email: N.email }]; });
    assert.ok(r.status < 300, r.text);
  });
  after(async () => { if (h) await h.stop(); });

  test('(1) made a Viewer: owned/led and named-to-sign are two lines; the seat is never "handed on"', async () => {
    const r = await W.admin.json('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { role: 'viewer' } });
    const said = String(r.handedOn || '');
    assert.doesNotMatch(said, /owns, leads or is named to sign/, 'one line no longer tells the admin to hand a signer seat on');
    assert.match(said, /still owns or leads \d+ open contracts? — hand (it|them) on/);
    assert.match(said, /is still named to sign 1 open contract — a handover never passes a signer seat; change the signer on that contract's Signing route/);
    const parts = (r.handedOnSay && r.handedOnSay.parts) || [];
    assert.ok(parts.some(p => p.k === 'signs' && p.n === 1), JSON.stringify(parts));
    assert.ok(parts.some(p => p.k === 'held' && p.n >= 1), JSON.stringify(parts));
    assert.equal(r.handedOnSay.removed, false);
    const b2 = await W.admin.json('/api/contracts/MK-B2');
    assert.equal(String(b2.signerPlan[0].memberId), String(W.users.unrestricted.id), 'the seat is not moved by the hand-on');
  });
  test('(2) removed: the same parts, said as a removal', async () => {
    const r = await W.admin.json('/api/users/' + W.users.novalues.id, { method: 'DELETE' });
    assert.match(String(r.handedOn || ''), /was removed: .*is still named to sign 1 open contract — a handover never passes a signer seat/);
    assert.equal(r.handedOnSay && r.handedOnSay.removed, true);
    assert.ok(r.handedOnSay.parts.some(p => p.k === 'signs' && p.n === 1));
  });
  test('(3) the handover itself still lists no signer seat (the seat changes only on the Signing route)', () => {
    const S = strip(R('server/server.js'));
    const i = S.indexOf('function srvHoldingsOf('); assert.ok(i > 0);
    const body = S.slice(i, S.indexOf("app.get('/api/users/:id/holdings'", i));
    assert.doesNotMatch(body, /signerPlan/, 'no signer seat in the holdings');
  });
});

/* ---------------- Q1: the person's sheet, the business role, the words ---------------- */
function stage(opts = {}) {
  const dom = new JSDOM('<!doctype html><html><body><div id="content"></div></body></html>', { runScripts: 'outside-only', url: 'https://hati.test/' });
  const win = dom.window;
  const me = { id: 'u_me', name: 'Young Mbagaya', role: opts.role || 'admin', email: 'me@hati.test', title: 'Chief Executive' };
  const other = { id: 'u_two', name: 'Asha Kimani', role: 'legal', email: 'asha@hati.test', title: 'Counsel' };
  const third = { id: 'u_three', name: 'Ben Otieno', role: 'legal', email: 'ben@hati.test', title: 'Counsel' };
  const log = { toasts: [], api: [], asked: [] };
  const sb = {
    console, Date, Math, JSON, Number, String, Object, Array, Boolean, RegExp, Set, Map, Error,
    isNaN, parseInt, parseFloat, encodeURIComponent, decodeURIComponent, Promise,
    setTimeout: fn => { try { fn(); } catch (_) {} return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {},
    document: win.document, localStorage: win.localStorage, FileReader: win.FileReader, MutationObserver: win.MutationObserver, location: win.location,
    esc: s => String(s == null ? '' : s).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch])),
    PB_ESC: s => String(s == null ? '' : s), PB_ATTR: s => String(s == null ? '' : s).replace(/"/g, '&quot;'),
    icon: () => '<svg></svg>', fval: id => (win.document.getElementById(id) || {}).value || '',
    validEmail: e => /.+@.+\..+/.test(String(e || '')), newSalt: () => 'salt', hashPassword: async () => 'hash',
    nowISO: () => '2026-08-13T00:00:00.000Z', fmtDT: v => String(v),
    toast: (m, k) => log.toasts.push({ m: String(m), kind: k }),
    api: async (route, method, body) => {
      log.api.push({ route, method: method || 'GET', body });
      if (/\/holdings$/.test(route)) return { items: opts.holds === 0 ? [] : [{ kind: 'contract', ref: 'MK-1', cid: 'MK-1', name: 'Supply', status: 'Draft' }, { kind: 'rule', ref: 'r1', title: 'Finance' }], hidden: 0 };
      if (/\/handover$/.test(route)) return { moved: [{ kind: 'contract', ref: 'MK-1' }, { kind: 'rule', ref: 'r1' }], refused: [] };
      if (method === 'PATCH') return { user: Object.assign({}, sb.REMOTE.users.find(u => route.endsWith(u.id)), body),
        ...(body && body.role === 'viewer' ? { handedOn: 'Asha Kimani is now a Viewer: x.', handedOnSay: { who: 'Asha Kimani', removed: false, parts: [{ k: 'signs', n: 2 }] } } : {}) };
      return {};
    },
    API_MODE: () => true, isAdmin: () => me.role === 'admin', currentUser: () => me,
    getUsers: () => sb.REMOTE.users, saveUsers: u => { sb.REMOTE.users = u; },
    roleName: r => ({ admin: 'Admin', legal: 'Editor', viewer: 'Viewer' }[r] || ''),
    saveSettings: async () => {}, openModal() {}, closeModal() {}, setActiveNav() {}, setView() {},
    confirmDialog: async o => { log.asked.push(o); return opts.first !== false; }, promptDialog: async () => null,
    lsGet: () => null, lsSet() {}, clauseLibrary: () => [], getOrg: () => ({ name: 'Highland Corporate Ltd' }),
    LS: { org: 'o', users: 'u', session: 's', data: 'd', ui: 'i' }, uid: 100,
    approvalRules: () => [], saveApprovalRules() {}, approverLabelOf: () => '', playbook: () => ({}), CONTRACT_TYPES: {},
    copilotAvailable: () => false, emailOff: () => false,
    reviewGateCfg: () => ({ on: false, when: 'deviation', value: 0 }), deskCfg: () => ({ on: false, staleDays: 5 }),
    saveReviewGateCfg() {}, saveDeskCfg() {},
    wsCfg: () => ({ shapes: ['project'], word: 'project' }), wsDetect: () => ({ total: 0, suggests: ['project'] }),
    wsSet() {}, wsWord: () => 'project', wsShapes: () => ['project'], WS_WORDS: ['project'], signerPlan: () => [],
    navShowEverything: () => false, navSetShowEverything() {}, openDesignStep() {}, docDesignById: () => null,
    sha256IsReal: () => true, ensureFull: async () => {}, deleteContract: async () => true,
    /* the handover reloads the people: fresh records, as the real one does */
    loadBootstrap: async () => { sb.REMOTE.users = sb.REMOTE.users.map(u => Object.assign({}, u)); },
    state: { contracts: [], settings: {}, view: 'team', aiCfg: {} },
    REMOTE: { me, users: [me, other, third] },
  };
  sb.window = sb; sb.globalThis = sb;
  vm.createContext(sb);
  for (const f of ['js/i18n.js', 'js/jurisdiction.js', 'js/templates.js', 'js/views/settings.js']) vm.runInContext(R(f), sb, { filename: f });
  sb.renderTeam();
  const $ = id => win.document.getElementById(id);
  return { sb, $, log, other };
}
const tick = () => new Promise(r => setImmediate(r));

describe('f1390 Q1 made a Viewer: the handover comes first, as Remove asks', () => {
  test('(1) "Hand over first": the role waits, the handover opens, the role changes once it is done', async () => {
    const { sb, $, log, other } = stage();
    sb.settingsPersonDrawer('u_two');
    $('tm-role').value = 'viewer';
    await sb.settingsSavePerson(other); await tick();
    assert.ok(log.api.some(a => a.route === 'users/u_two/holdings'), 'their holdings were asked first');
    assert.equal(log.asked[0].title, "Hand over Asha Kimani's work first?");
    assert.match(log.asked[0].message, /then they become a Viewer/);
    assert.equal(log.asked[0].cancelLabel, 'Make a Viewer anyway');
    assert.ok(!log.api.some(a => a.method === 'PATCH' && a.body && a.body.role === 'viewer'), 'not made a Viewer before the handover');
    assert.ok($('wh-body'), 'the handover is open in the drawer');
    await sb.whRun(); await tick(); await tick();
    const iHand = log.api.findIndex(a => /\/handover$/.test(a.route));
    const iRole = log.api.findIndex(a => a.method === 'PATCH' && a.body && a.body.role === 'viewer');
    assert.ok(iHand >= 0 && iRole > iHand, 'handover, then the role: ' + JSON.stringify(log.api.map(a => a.method + ' ' + a.route)));
    assert.equal(sb.REMOTE.users.find(u => u.id === 'u_two').role, 'viewer', 'the record in the list now (reloaded by the handover) says Viewer');
    assert.ok(log.toasts.some(t => /is still named to sign 2 open contracts — a handover never passes a signer seat/.test(t.m) && t.kind === 'warn'), JSON.stringify(log.toasts));
  });
  test('(2) "Make a Viewer anyway": the old way, at once', async () => {
    const { sb, $, log, other } = stage({ first: false });
    sb.settingsPersonDrawer('u_two');
    $('tm-role').value = 'viewer';
    await sb.settingsSavePerson(other); await tick();
    assert.ok(log.api.some(a => a.method === 'PATCH' && a.body && a.body.role === 'viewer'));
    assert.ok(!log.api.some(a => /\/handover$/.test(a.route)));
  });
  test('(3) holding nothing: nothing asked', async () => {
    const { sb, $, log, other } = stage({ holds: 0 });
    sb.settingsPersonDrawer('u_two');
    $('tm-role').value = 'viewer';
    await sb.settingsSavePerson(other); await tick();
    assert.equal(log.asked.length, 0);
    assert.ok(log.api.some(a => a.method === 'PATCH' && a.body && a.body.role === 'viewer'));
  });
  test('(4) WHO MUST NOT: a non-admin is never asked and reads no holdings', async () => {
    const { sb, log, other } = stage({ role: 'legal' });
    const before = log.api.length;
    assert.equal(await sb.whFirstAsk(other, 'viewer'), false);
    assert.equal(log.api.length, before); assert.equal(log.asked.length, 0);
  });
  test('(5) one step, three doors: Remove, the sheet and a business role all ask whFirstAsk; Remove says its removal', () => {
    const S = strip(R('js/views/settings.js'));
    const body = n => { const i = S.indexOf(n); assert.ok(i >= 0, n); return S.slice(i, S.indexOf('\n}', i)); };
    assert.match(body('async function settingsRemoveMember('), /whFirstAsk\(t,'remove'\)[\s\S]*settingsHandoverOpen\(t,\{ then:/);
    assert.match(body('async function settingsSavePerson('), /whFirstAsk\(target,'viewer'\)[\s\S]*settingsHandoverOpen\(target,\{ then:\(\)=>whMakeViewer\(target\) \}\)/);
    const bz = body('async function stBzRoleSave(');
    assert.ok(bz.indexOf("whFirstAsk(p.u,'viewer')") > 0 && bz.indexOf("whFirstAsk(p.u,'viewer')") < bz.indexOf('await stBzPut(roles)'), 'a role making its holders Viewers asks before it saves');
    assert.equal((S.match(/\/holdings'\)/g) || []).length, 2, 'the holdings are read in two places only: the handover and the one step');
    assert.match(body('async function settingsRemoveMember('), /toast\(i18t\('set_t_removed',\{name:t\.name\}\),'ok'\)/, 'the removal is said (a bare toast prints nothing)');
  });
  test('(6) the hand-on in the reader\'s language, every word in both books', () => {
    const { sb } = stage();
    assert.equal(sb.whHandedOnSay({ handedOnSay: { who: 'Asha', removed: true, parts: [{ k: 'rules', n: 1 }, { k: 'signs', n: 1 }] } }),
      "Asha was removed: 1 approval rule naming them now goes to the admins; is still named to sign 1 open contract — a handover never passes a signer seat; change the signer on that contract's Signing route.");
    assert.equal(sb.whHandedOnSay({ handedOn: 'old words' }), 'old words', 'an older server\'s sentence still reads');
    const I = R('js/i18n.js');
    for (const k of ['wh_first_msg_viewer_one', 'wh_first_msg_viewer_other', 'wh_first_skip_viewer', 'wh_ho_viewer', 'wh_ho_removed', 'wh_ho_people',
      'wh_ho_rules_one', 'wh_ho_rules_other', 'wh_ho_covered_one', 'wh_ho_covered_other', 'wh_ho_reqs_one', 'wh_ho_reqs_other', 'wh_ho_asks_one', 'wh_ho_asks_other',
      'wh_ho_held_one', 'wh_ho_held_other', 'wh_ho_signs_one', 'wh_ho_signs_other'])
      assert.equal((I.match(new RegExp('\\n\\s+' + k + ': ', 'g')) || []).length, 2, k + ' in both books');
  });
});

/* ---------------- Q3: the phone's Details page ---------------- */
describe('f1390 Q3 the phone\'s Details page waits for the negotiation, as the computer does', () => {
  const MC = R('js/mobile-contract.js');
  const slice = (start, end) => { const i = MC.indexOf(start); assert.ok(i >= 0, start + ' exists'); return MC.slice(i, MC.indexOf(end, i)); };
  const W = { pd2_dx_after: '{n} to fill in · after the negotiation', pd2_dx_after_w: 'The blanks are filled once every change is settled.',
    det_head: 'Contract details', det_n_of_m: '{done} of {all} filled', det_left_n: '{n} left', det_sec_done: 'Done', det_see_doc: 'See the document',
    tl_fill_doc: 'Fill the document', viewer_reads_only: 'You can read this contract, not change it.', det_all_filled: 'All filled', det_jambo_none: 'Nothing to fill' };
  function draw(items, held, may = true){
    const T = (k, v) => String(W[k] || k).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : ''));
    const d = { live: true, items, all: items.length, left: items.filter(x => x.open).length };
    const env = { window: { pd2FillHeldWhy: () => held, mayActOn: () => may }, detailsOf: () => d, mEsc: s => String(s), i18t: T, i18tn: (k, n, v) => T(k, v),
      canEdit: () => true, mLocked: () => false, contractBlanks: () => items.filter(x => x.kind === 'blank').map(x => ({ key: x.key, value: '' })),
      detailsSections: dd => { const out = []; dd.items.forEach(x => { let g = out.find(s => s.name === x.sec); if (!g) { g = { name: x.sec, items: [], left: 0 }; out.push(g); } g.items.push(x); if (x.open) g.left++; }); return out; } };
    const src = slice('const mDetOnPaper=', 'function mObligCountHtml(');
    return new Function(...Object.keys(env), src + '\nreturn { mDetHtml, mDetCountHtml };')(...Object.values(env));
  }
  const items = [{ sec: 'Contract', key: 'counterparty', label: 'Other party', open: true, kind: 'kt' },
    { sec: 'Contract', key: 'value', label: 'Value', open: false, kind: 'kt' },
    { sec: 'The paper', key: 'b1', label: 'Supplier address', open: true, kind: 'blank' },
    { sec: 'The paper', key: 'b2', label: 'Notice period', open: true, kind: 'blank' },
    { sec: 'The paper', key: 'b3', label: 'Bank', open: false, kind: 'blank' }];
  test('(1) a change open: no box for the paper\'s blanks, one quiet line, the count agrees', () => {
    const P = draw(items, 'open'), h = P.mDetHtml({ id: 'k' });
    assert.match(h, /data-m-det-wait/); assert.match(h, /2 to fill in · after the negotiation/);
    assert.match(h, /The blanks are filled once every change is settled\./);
    assert.doesNotMatch(h, /data-blankf=/, 'no blank takes an answer while held');
    assert.doesNotMatch(h, /Supplier address|Notice period|Bank/, 'the paper\'s blanks are not listed');
    assert.match(h, /data-kt="counterparty"/, 'the deal\'s own details stay boxes');
    assert.match(h, /1 of 2 filled/, 'the head counts what is listed');
    assert.match(P.mDetCountHtml({ id: 'k' }), />1</, 'the tab\'s number is the list behind it');
    assert.doesNotMatch(h, /data-m-det="fill"/);
  });
  test('(2) settled, or held for another reason: the list as before', () => {
    for (const held of ['', 'theirs']) {
      const P = draw(items, held), h = P.mDetHtml({ id: 'k' });
      assert.doesNotMatch(h, /data-m-det-wait/);
      assert.match(h, /data-blankf="b1"/); assert.match(h, /2 of 5 filled/);
      assert.match(P.mDetCountHtml({ id: 'k' }), />3</);
    }
  });
  test('(3) WHO MUST NOT: a Viewer still reads "you can read, not change"', () => {
    const h = draw(items, 'open', false).mDetHtml({ id: 'k' });
    assert.match(h, /You can read this contract, not change it\./);
    assert.doesNotMatch(h, /data-blankf=|data-kt=/);
  });
});
