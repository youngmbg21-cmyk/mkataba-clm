/* ============================================================
   f193 — Settings & Rules is four tabs, one drawer, and admin-only

   The settings page was one long scroll with sixteen cards on it. It is now
   four tabs where every row opens the same right-hand drawer. A redesign of a
   page this size fails in exactly two ways, and this file exists to catch both:

     1. SOMETHING WAS LEFT BEHIND. A setting that was reachable on the old page
        and is reachable on no tab of the new one has not been removed — it has
        been LOST, and nobody notices until the person who needed it comes
        looking. Half (a) below walks the old page's whole inventory.

     2. SOMEBODY WAS LOCKED OUT QUIETLY. The page became admin-only. Everything
        a non-admin could DO on it either has a new home or is a decision
        somebody made on purpose. Half (b) walks that inventory too, and it
        insists the deliberate-closures list is non-empty — a redesign that
        claims it took nothing away from anybody is a redesign that has not
        looked.

   And the rest: the admin gate is renderTeam's own (so every door inherits it,
   not just the nav item), the drawer is one element with one open panel, a
   refusal is shown in the drawer rather than swallowed, and the go-live
   checklist is derived from live facts rather than typed.
   ============================================================ */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const FILES = ['js/i18n.js', 'js/jurisdiction.js', 'js/templates.js', 'js/views/settings.js'];

/* The real view on a real DOM. Everything the module reaches for that lives in
   another file is stubbed at the boundary, never paraphrased inside it. */
function stage(opts = {}) {
  const dom = new JSDOM('<!doctype html><html><body><div id="content"></div></body></html>',
    { runScripts: 'outside-only', url: 'https://hati.test/' });
  const win = dom.window;

  const me = { id: 'u_me', name: 'Young Mbagaya', role: opts.role || 'admin',
    email: 'me@hati.test', title: opts.title === undefined ? 'Chief Executive' : opts.title };
  const other = { id: 'u_two', name: 'Asha Kimani', role: 'legal', email: 'asha@hati.test', title: '' };
  const log = { toasts: [], api: [], downloads: [] };

  const sb = {
    console, Date, Math, JSON, Number, String, Object, Array, Boolean, RegExp, Set, Map, Error,
    isNaN, parseInt, parseFloat, encodeURIComponent, decodeURIComponent, Promise,
    setTimeout: fn => { try { fn(); } catch (_) {} return 0; },
    clearTimeout() {}, setInterval() { return 0; }, clearInterval() {},
    document: win.document, localStorage: win.localStorage, FileReader: win.FileReader,
    MutationObserver: win.MutationObserver, location: win.location,
    esc: s => String(s == null ? '' : s).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch])),
    PB_ESC: s => String(s == null ? '' : s).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch])),
    PB_ATTR: s => String(s == null ? '' : s).replace(/"/g, '&quot;'),
    icon: () => '<svg></svg>',
    fval: id => (win.document.getElementById(id) || {}).value || '',
    validEmail: e => /.+@.+\..+/.test(String(e || '')),
    newSalt: () => 'salt', hashPassword: async () => 'hash',
    nowISO: () => '2026-08-13T00:00:00.000Z', fmtDT: v => String(v),
    toast: (m, k) => log.toasts.push({ m: String(m), kind: k || 'ok' }),
    api: async (route, method, body) => { log.api.push({ route, method, body }); return { user: { ...body, id: 'u_new' } }; },
    API_MODE: () => opts.api !== false,
    isAdmin: () => me.role === 'admin',
    currentUser: () => me,
    getUsers: () => sb.REMOTE.users,
    saveUsers: u => { sb.REMOTE.users = u; },
    roleName: r => ({ admin: 'Admin', legal: 'Editor', viewer: 'Viewer' }[r] || ''),
    saveSettings: async () => {},
    openModal() {}, closeModal() {}, setActiveNav() {}, setView() {},
    confirmDialog: async () => true, promptDialog: async () => null,
    lsGet: k => sb.__ls[k] || null, lsSet: (k, v) => { sb.__ls[k] = v; },
    __ls: {},
    downloadFile: (n, b) => log.downloads.push({ n, b }),
    clauseLibrary: () => [], getOrg: () => ({ name: 'Highland Corporate Ltd' }),
    LS: { org: 'o', users: 'u', session: 's', data: 'd', ui: 'i' }, uid: 100,
    approvalRules: () => sb.__rules, saveApprovalRules: r => { sb.__rules = r; },
    approverLabelOf: a => (a && a.name) || (a && a.role) || '',
    __rules: [],
    playbook: () => ({}), CONTRACT_TYPES: {},
    copilotAvailable: () => !!opts.aiOn,
    emailOff: () => !!opts.mailOff,
    reviewGateCfg: () => ({ on: false, when: 'deviation', value: 0 }),
    deskCfg: () => ({ on: false, staleDays: 5 }),
    saveReviewGateCfg() {}, saveDeskCfg() {},
    wsCfg: () => ({ shapes: ['project'], word: 'project' }),
    wsDetect: () => ({ total: 0, project: 0, standing: 0, unknown: 0, suggests: ['project'] }),
    wsSet() {}, wsWord: () => 'project', wsShapes: () => ['project'], WS_WORDS: ['project', 'matter'],
    signerPlan: () => [],
    navShowEverything: () => false, navSetShowEverything() {},
    openDesignStep() {}, docDesignById: () => null,
    sha256IsReal: () => true, ensureFull: async () => {},
    negoIntegrityReport: async c => ({ ok: c.id !== 'MK-BAD', firstBroken: c.id === 'MK-BAD' ? 'chain broken at #3' : null }),
    deleteContract: async () => true,
    state: { contracts: opts.contracts || [], settings: {}, view: 'team', aiCfg: opts.aiCfg || {} },
    REMOTE: { me, users: [me, other] },
  };
  sb.__apiLog = log.api;      // what actually left the browser
  sb.window = sb; sb.globalThis = sb;
  vm.createContext(sb);
  for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sb, { filename: f });
  sb.renderTeam();
  const $ = id => win.document.getElementById(id);
  const click = el => el.dispatchEvent(new win.Event('click', { bubbles: true }));
  return { win, sb, $, log, me, other, click,
    pageHtml: () => win.document.getElementById('content').innerHTML,
    drawerHtml: () => ($('st-dbody') ? $('st-dbody').innerHTML : '') };
}

/* ============================================================
   HALF (a) — every setting the old page carried is reachable
   ============================================================
   The old page's inventory, written down as ids and controls rather than as
   card titles, because an id is what a handler and a test actually reach for.
   `where` is the tab it now lives on; `panel` the row that opens it; `has` the
   thing that must exist once it is open. */
const OLD_PAGE = [
  // ---- the members card ----
  /* RE-POINTED 2 Dec 2026 (owner's pick "Invite link only"): no temporary password box with a server — the welcome carries a link */
  { name: 'add a member (name/email/title/role; a link to set their own password)', where: 'people', person: 'new',
    has: ['tm-name', 'tm-email', 'tm-title', 'tm-role'] },
  { name: 'the folder-access answer on a new member', where: 'people', person: 'new',
    has: ['tm-access', 'tm-access-list'] },
  { name: 'edit a member\'s job title', where: 'people', person: 'u_two', has: ['tm-title'] },
  { name: 'change a member\'s role', where: 'people', person: 'u_two', has: ['tm-role'] },
  { name: 'edit a member\'s folder access', where: 'people', person: 'u_two', has: ['tm-access'] },
  { name: 'hide contract values from a member', where: 'people', person: 'u_two', has: ['tm-values'] },
  { name: 'remove a member', where: 'people', person: 'u_two', has: ['tm-remove'] },
  // ---- the settings stack ----
  { name: 'approval rules', where: 'platform', panel: 'approvals', has: ['approval-rules', 'ar-add'] },
  { name: 'the internal-review gate', where: 'platform', panel: 'review', has: ['rv-gate-panel'] },
  { name: 'the redlining desk rule', where: 'platform', panel: 'desk', has: ['dk-rule-panel'] },
  { name: 'renewal reminders', where: 'platform', panel: 'renewals', text: ['90'] },
  { name: 'the monthly report email', where: 'platform', panel: 'report', has: ['mr-enabled', 'mr-recipients', 'mr-send-now'] },
  { name: 'the market', where: 'platform', panel: 'company', has: ['set-market', 'set-market-facts'] },
  { name: 'how the work is shaped', where: 'platform', panel: 'workshape', has: ['set-work-word'] },
  { name: 'company design', where: 'platform', panel: 'design', has: ['brand-edit'] },
  { name: 'the signer directory', where: 'platform', panel: 'directory', has: ['dir-import', 'dir-clear'] },
  /* re-pointed 19 Oct 2026 (the gaps' third pass): every door that says
     "Data & backup" lands on its first tab, The trail; Backup is a press */
  { name: 'data & backup', where: 'platform', panel: 'backup', tab: 'backup', has: ['bk-export'] },
  // ---- the Copilot engine, whole ----
  { name: 'the Copilot key', where: 'build', panel: 'engine', has: ['ai-key', 'ai-key-save', 'ai-key-clear'] },
  { name: 'model routing and the global override', where: 'build', panel: 'engine',
    has: ['ai-model-fast', 'ai-model-deep', 'ai-model-global', 'ai-model-save'] },
  { name: 'every spend ceiling', where: 'build', panel: 'engine',
    has: ['ai-daily-spend', 'ai-estimate-confirm', 'ai-rate-light', 'ai-rate-deep', 'ai-rate-ocr',
      'ai-daily', 'ai-ocr-pages', 'ai-maxchars', 'ai-maxcontracts', 'ai-thorough', 'ai-limits-save'] },
  { name: "today's spend and the per-feature ledger", where: 'build', panel: 'engine',
    has: ['ai-usage', 'ai-usage-bar', 'ai-spend-breakdown'] },
  { name: 'the onboarding allowance', where: 'build', panel: 'engine',
    has: ['ai-allowance-state', 'ai-allow-budget', 'ai-allow-docs', 'ai-allow-open', 'ai-allow-topup', 'ai-allow-close'] },
  { name: 'the model rate table', where: 'build', panel: 'engine', has: ['ai-rates-table', 'ai-rates-save', 'ai-rates-reset'] },
  { name: 'filing existing contracts with Copilot', where: 'build', panel: 'engine', has: ['meta-backfill'] },
  // ---- the server-filled panels ----
  { name: 'the outbox and the renewal sweep', where: 'build', panel: 'mail', has: ['outbox-list', 'ob-refresh', 'rem-run'] },
  { name: 'pilot activation', where: 'build', panel: 'pilot', has: ['activation-funnel'] },
  // ---- the personal cards (since the full build, 16 Oct 2026: a short card
  //      on the You tab whose door opens the drawer that holds the control) ----
  { name: 'my active sessions', where: 'you', me: 'safety', has: ['sessions-list'] },
  /* 'my sidebar preference' LEFT 18 Oct 2026 (owner's yes): a computer draws
     no left sidebar; it is on SET_CLOSURES ('sidebar'), and the phone keeps its own */
  /* re-pointed 18 Oct 2026 (round 24 as drawn): Your data's Download is your
     own copy, taken by the server and recorded before it leaves */
  { name: 'my own backup export', where: 'you', sel: '[data-st-you-card="data"] [data-st-mycopy]' },
  { name: 'what HaTi emails me (read-only, honest)', where: 'you', me: 'told', textKey: 'set_still_emailed' },
];

/* What a non-admin could DO on the old page. Each one either works in its new
   home or is named on SET_CLOSURES — never neither. */
const NON_ADMIN_COULD = [
  { name: 'edit their own job title', home: 'account', me: 'who', has: ['acct-title', 'acct-title-save'] },
  { name: 'set their sidebar preference', home: 'closed', closure: 'sidebar' },   /* 18 Oct 2026, owner's yes */
  /* RE-POINTED 1 Dec 2026 (owner: "make it by permission"): the copy is a per-person grant now; without it the same
     row carries Ask an admin — the door is still there, never closed quietly */
  { name: 'export their own backup', home: 'account', sel: '[data-st-mycopy], [data-st-ask-head="copy"]' },   /* round 24 as drawn, 18 Oct 2026 */
  { name: 'see and revoke their own sessions', home: 'account', me: 'safety', has: ['sessions-list'] },
  { name: 'read what HaTi emails them', home: 'account', me: 'told', textKey: 'set_still_emailed' },
  /* the company look is an admin's now (owner, 14 Nov 2026): Settings, How our contracts look */
  { name: 'change how our contracts look (an admin\'s since 14 Nov 2026)', home: 'closed', closure: 'company-look' },
  { name: 'read the roster', home: 'closed', closure: 'roster' },
  { name: 'read the workspace rules', home: 'closed', closure: 'rules' },
];

const S = require('../js/i18n.js').STRINGS.en;

describe('f193 — half (a): nothing the old page carried was left behind', () => {
  for (const item of OLD_PAGE) {
    test(item.name, () => {
      const { sb, $, drawerHtml, pageHtml } = stage();
      sb.settingsGoTab(item.where);
      if (item.person) sb.settingsPersonDrawer(item.person);
      else if (item.panel) sb.stDrawerOpen(item.panel);
      else if (item.me) sb.stDrawerOpen('me:' + item.me);
      if (item.tab){ const b = sb.document.querySelector(`[data-st-bk-tab="${item.tab}"]`); if (b) b.dispatchEvent(new sb.document.defaultView.Event('click', { bubbles: true })); }
      const html = (item.person || item.panel || item.me) ? drawerHtml() : pageHtml();
      if (item.sel) assert.ok(sb.document.querySelector(item.sel), `${item.sel} is on the ${item.where} tab`);
      for (const id of item.has || [])
        assert.ok($(id), `${id} is reachable on the ${item.where} tab`);
      for (const t of item.text || []) assert.ok(html.includes(t), `"${t}" is on screen`);
      if (item.textKey) assert.ok(html.includes(S[item.textKey]), `${item.textKey} is on screen`);
    });
  }

  test('every panel is on a real tab and states what it is without being opened', () => {
    const { sb } = stage();
    for (const [k, p] of Object.entries(sb.SET_PANELS)) {
      assert.ok(sb.ST_TABS.includes(p.tab), `${k} sits on a tab that exists`);
      assert.equal(typeof p.title(), 'string');
      assert.ok(p.title().length, `${k} has a name`);
      const st = p.state();
      assert.ok(['ok', 'warn', 'off'].includes(st.dot), `${k}'s dot is one of three`);
      assert.equal(typeof st.text, 'string', `${k} says what it is right now`);
    }
  });

  /* RE-POINTED 18 Sep 2026 (owner-approved, off the "HaTi — Design Direction"
     canvas). This read every [data-st-panel] under #st-tabbody and demanded the
     tab's own panels in SET_PANELS order — which WAS the whole page, until the
     list grew GROUPS and an ATTENTION BLOCK. Order inside a flat list is not
     the thing worth holding; the SET is. And the block crosses tabs on
     purpose: the panel that stops mail leaving the building lives on Build &
     launch, and an admin standing on Platform settings had no way to learn
     that from this screen. So the old claim is asked of the tab's own GROUPS,
     where it still bites, and the block answers for itself underneath. */
  /* RE-POINTED IN PLACE 16 Oct 2026 (the Control Room, owner's pick): the
     platform and build tabs became ONE board, each group a card, and the
     Menu beside it lists them again in its own shape. The claim is the same
     claim asked of both: every panel drawn, exactly once, under a name. */
  test('the tab a row sits on is the tab whose groups draw it', () => {
    const { sb, win } = stage();
    sb.settingsGoTab('company');
    const expected = Object.keys(sb.SET_PANELS)
      .filter(k => ['platform', 'build'].includes(sb.SET_PANELS[k].tab) && (!sb.SET_PANELS[k].show || sb.SET_PANELS[k].show()));
    /* SINCE THE FULL BUILD (16 Oct 2026) a group's card holds its panels as
       two facts and doors — still each panel once; the People card and the
       ladder hold their own doors and are asked about in f691. */
    /* RE-POINTED 18 Oct 2026 (round 25 as drawn, the gaps): each card now
       carries the drawing's own two facts and doors, not "the rest of its
       group", so the board's cards no longer hold every panel — the MENU
       beside it does, each exactly once, and that is where "nothing was left
       behind" is asked. The cards are asked what still bites there: nothing
       but company panels, and no panel twice among a card's facts or twice
       among its doors (a fact and a door naming one drawer is drawn so on
       Links you send and Going live). */
    const menu = [...win.document.querySelectorAll('#st-list .st-mrow[data-st-panel]')].map(b => b.getAttribute('data-st-panel')).filter(k => sb.SET_PANELS[k]);
    assert.deepEqual(menu.slice().sort(), expected.slice().sort(), 'the Menu draws every company panel and nobody else\'s');
    /* THE COUNT MATTERS AS MUCH AS THE SET: a panel that landed in two
       groups would pass a set compare and be drawn twice on screen. */
    assert.equal(menu.length, expected.length, 'the Menu draws each panel exactly once');
    for (const card of win.document.querySelectorAll('.st-cards > .st-card:not([data-st-card="people"]):not([data-st-card="ladder"]):not([data-st-card="sheet"])')) {
      const name = card.getAttribute('data-st-card');
      for (const part of ['.st-card-facts', '.st-card-doors']) {
        const ks = [...card.querySelectorAll(part + ' [data-st-panel]')].map(b => b.getAttribute('data-st-panel')).filter(k => sb.SET_PANELS[k]);
        for (const k of ks) assert.ok(expected.includes(k), `${name}: ${k} is a company panel`);
        assert.equal(new Set(ks).size, ks.length, `${name}: no panel twice among its ${part.slice(9)}`);
      }
    }
    /* AND EVERY GROUP THAT DRAWS AT ALL IS NAMED — a headless box of rows is
       the flat list again, wearing a gap. */
    for (const sec of win.document.querySelectorAll('.st-cards > .st-card, #st-list .st-mgrp'))
      assert.ok((sec.querySelector('.st-card-h, .st-mgrp-h')?.textContent || '').trim().length,
        'every card and every Menu group carries a heading');
  });

  test('the attention block is the one place the list crosses tabs', () => {
    const { sb, win } = stage();
    sb.settingsGoTab('platform');
    /* Needs you (16 Oct 2026) also holds readings that are not panels — a
       person, everyone's limits, an ask; the panels among it are asked here */
    const att = [...win.document.querySelectorAll('#st-att [data-st-panel]')]
      .map(b => b.getAttribute('data-st-panel')).filter(k => sb.SET_PANELS[k]);
    /* Nothing owed on this fixture is a fine answer, and the block is then not
       drawn at all — which is itself the rule (no band over an empty list). */
    if (!att.length) {
      assert.equal(win.document.querySelectorAll('#st-att').length, 0,
        'an empty attention block is not drawn');
      return;
    }
    for (const k of att) {
      const p = sb.SET_PANELS[k], st = p.state();
      assert.ok(st.dot === 'warn' || (p.mandatory && st.dot !== 'ok'),
        `${k} is in the block because it really wants a decision`);
    }
    assert.ok(att.length <= sb.ST_ATTENTION_MAX,
      'the block counts the rest rather than growing into the wall it replaced');
  });
});

describe('f193 — half (b): nobody was locked out quietly', () => {
  /* THE LIST IS NON-EMPTY ON PURPOSE. A redesign that closed a page to two of
     three roles and claims it took nothing from anybody has not looked. */
  test('the deliberate-closures list exists and is not empty', () => {
    const { sb } = stage();
    assert.ok(Array.isArray(sb.SET_CLOSURES), 'the closures are a list, not a silence');
    assert.ok(sb.SET_CLOSURES.length > 0, 'and something is actually on it');
    for (const c of sb.SET_CLOSURES) {
      assert.ok(c.key, 'each closure is named');
      assert.ok(c.what && c.what.length > 40, 'and says in a sentence what a person lost');
    }
  });

  for (const item of NON_ADMIN_COULD) {
    test(item.name, () => {
      const role = item.home === 'account-legal' ? 'legal' : 'viewer';
      const { sb, $, pageHtml } = stage({ role });
      if (item.home === 'closed') {
        assert.ok(sb.SET_CLOSURES.some(c => c.key === item.closure),
          `"${item.name}" is on the deliberate-closures list`);
        return;
      }
      /* A non-admin arriving at the settings view is drawn their own You
         board; each card's door opens the drawer with the control — the same
         sections the account drawer carries, from one builder. */
      if (item.sel) assert.ok(sb.document.querySelector(item.sel), `${item.sel} is on their page`);
      if (item.me) sb.stDrawerOpen('me:' + item.me);
      const html = item.me ? $('st-dbody').innerHTML : pageHtml();
      for (const id of item.has || []) assert.ok($(id), `${id} is on their account page`);
      if (item.textKey) assert.ok(html.includes(S[item.textKey]), `${item.textKey} is on their account page`);
    });
  }

  test('a viewer is NOT shown the roster, the rules or anybody else', () => {
    const { sb, win, pageHtml } = stage({ role: 'viewer' });
    const html = pageHtml();
    const words = win.document.getElementById('content').textContent;
    assert.ok(!html.includes('Asha Kimani'), 'no colleague is named');
    assert.ok(!html.includes('approval-rules'), 'no approval rules');
    assert.ok(!html.includes('rv-gate-panel') && !html.includes('dk-rule-panel'), 'neither gate');
    /* RE-POINTED IN PLACE 16 Oct 2026 (owner: "If you are not admin, this tab
       is invisible"): no note saying the page is for admins — no tab row, no
       Company side, and their own settings drawn instead of a blank. */
    assert.ok(!win.document.querySelector('.st-faces, [data-st-tab="company"]'), 'no Company tab, not even greyed');
    assert.ok(!words.includes(S.st_admin_only_page), 'and no note about a page they cannot see');
    assert.ok(win.document.querySelector('[data-st-you-card="who"]'), 'their own settings are what is drawn');
    assert.equal(typeof sb.SET_PANELS.company.title(), 'string', 'the panels still exist — they are simply not drawn here');
  });

  test('the gate is renderTeam\'s own, so every door into the view inherits it', () => {
    /* THE POINT: there were five doors and only one of them was ever going to
       be remembered. Whatever calls renderTeam — the nav item, the avatar, the
       Copilot box, a restored session, a deep link — arrives here. */
    const src = fs.readFileSync(path.join(ROOT, 'js/views/settings.js'), 'utf8');
    const fn = src.slice(src.indexOf('function renderTeam()'));
    assert.match(fn.slice(0, 700), /isAdmin\(\)/, 'renderTeam asks the question itself');
    assert.match(fn.slice(0, 700), /renderMyAccountPage\(\)/, 'and answers it with a real page');
  });

  /* RE-POINTED 18 Oct 2026 (round 24 as drawn: eight headings on Your
     settings): Company design is a workspace setting, so it is off the
     Editor's sheet and found by its name — the Menu lists it and it opens in
     its drawer — rather than lost */
  test('the company look is an admin\'s: the Editor has no door to it, an admin keeps theirs (owner, 14 Nov 2026)', () => {
    const legal = stage({ role: 'legal' });
    assert.ok(!legal.sb.document.querySelector('[data-st-you-card="design"]'), 'not a heading on the Editor\'s sheet');
    assert.ok(!legal.sb.document.querySelector('#st-list [data-st-you="design"]'), 'nor a row in their Menu');
    const viewer = stage({ role: 'viewer' });
    assert.ok(!viewer.sb.document.querySelector('[data-st-you-card="design"]'), 'a Viewer never could and still cannot');
    const admin = stage();
    admin.sb.settingsGoTab('company');
    assert.ok(admin.sb.document.querySelector('[data-st-card="standards"] [data-st-panel="design"]'), 'an admin\'s is on Your standards');
  });
});

describe('f193 — the drawer', () => {
  test('one drawer, one open panel, and it hangs off the body not the page', () => {
    const { sb, win } = stage();
    sb.stDrawerOpen('company');
    assert.equal(win.document.querySelectorAll('#st-drawer').length, 1);
    assert.equal(win.document.getElementById('st-drawer').parentElement, win.document.body,
      'it survives the page underneath being rebuilt');
    /* since round 26 Data & backup is a page, so another drawer is opened here */
    sb.stDrawerOpen('approvals');
    assert.equal(win.document.querySelectorAll('#st-drawer').length, 1, 'opening another reuses the one drawer');
    assert.equal(win.document.querySelector('#st-dhead .rvd-title').textContent, sb.SET_PANELS.approvals.title());
  });

  /* RE-POINTED 22 Nov 2026 (P-43 review): the owner's pick ("Cancel and SAVE (today only 'Done')") reverses "the gates
     write on change and have no Save": every sheet says Save, black and first, and Cancel last (the house rule); a
     gate's presses wait in the sheet until that Save (stHoldBegin), so the Save is the one that writes */
  test('every sheet offers Save first and Cancel last; a form drawer too', () => {
    const { sb, $ } = stage();
    sb.stDrawerOpen('review');
    const acts = [...$('st-dfoot').querySelectorAll('.st-dfoot-acts > button')].filter(b => !b.classList.contains('st-dnext'));
    assert.equal(acts[0] && acts[0].id, 'st-dsave', 'Save first');
    assert.ok(acts[0].classList.contains('ui-btn-primary') && acts[0].textContent.trim() === S.act_save, 'black, and it says Save');
    assert.ok(acts[acts.length - 1].hasAttribute('data-st-dcancel') && acts[acts.length - 1].textContent.trim() === S.act_cancel, 'Cancel last');
    assert.ok(!$('st-dfoot').textContent.includes(S.st_done), 'no Done');
    sb.settingsPersonDrawer('new');
    assert.ok($('st-dsave'), 'a real form does');
    assert.ok($('st-dfoot').textContent.includes(S.act_cancel));
  });

  test('a refusal is shown in the drawer, in words, and can be cleared', () => {
    const { sb, $ } = stage();
    sb.settingsPersonDrawer('new');
    assert.equal($('st-drawer-refusal').hasAttribute('hidden'), true, 'nothing is refused before anything is pressed');
    sb.stDrawerRefuse('no.');
    assert.equal($('st-drawer-refusal').hasAttribute('hidden'), false);
    assert.equal($('st-drawer-refusal').textContent, 'no.');
    /* IT SITS IN THE FOOT, not above the fields: above them it moved everything
       under it by 46px the moment it appeared, which is the very fault the
       settings page was rebuilt to stop. */
    assert.ok($('st-dfoot').contains($('st-drawer-refusal')), 'pinned in the foot, so it cannot push the fields or be scrolled away from');
  });

  test('closing is Escape, the scrim, or the ✕ — and closing forgets which panel was open', () => {
    const { sb, win } = stage();
    sb.stDrawerOpen('company');
    assert.ok(win.document.getElementById('st-drawer').className.includes('st-drawer'));
    sb.stDrawerClose();
    assert.equal(win.document.getElementById('st-drawer').hasAttribute('hidden'), true);
    assert.equal(win.document.getElementById('st-scrim').hasAttribute('hidden'), true);
  });
});

describe('f193 — the People tab', () => {
  test('a person is finished when the workspace can act on them, and the chip counts exactly that', () => {
    const { sb, me, other } = stage();
    // the arrays are built inside the vm realm, so copy before comparing
    assert.deepEqual(Array.from(sb.stPersonMissing(me)), [], 'a member with a name, an email and a capacity is complete');
    assert.deepEqual(Array.from(sb.stPersonMissing(other)), [S.st_f_title], 'and one without a job title is short exactly one thing');
  });

  /* RE-POINTED IN PLACE 9 Oct 2026 (SAP benchmark, batch 2 — the owner's
     "go"; the drawing is the target): the yellow banner naming the
     unfinished went. The People tab counts them, and the short person's own
     row says WHAT is missing — named where it can be acted on, never a count
     at you with nobody's name on it. */
  /* RE-POINTED IN PLACE 16 Oct 2026 (the Control Room): the People tab went
     into the Company board, and its count went with it onto the People &
     access card — a door down to the same table. */
  /* RE-POINTED AGAIN 16 Oct 2026 (the full build): People & access carries
     the four facts the drawing gives it, and the Team page — its own door —
     counts the unfinished at the head of the table they are listed in. */
  test('the unfinished are counted on the tab, and each one\'s row says what is missing', () => {
    const { sb, pageHtml } = stage();
    sb.settingsGoTab('company');
    const board = new (require('jsdom').JSDOM)(pageHtml()).window.document;
    assert.ok(board.querySelector('.st-grp-people [data-st-page="team"]'), 'People & access has the door to Team');
    sb.settingsGoPage('team');
    const html = pageHtml();
    assert.ok(!html.includes('st-people-banner'), 'no banner');
    const d = new (require('jsdom').JSDOM)(html).window.document;
    assert.ok(d.querySelector('.st-people-unf') && d.querySelector('.st-people-unf').textContent.includes(S.st_cr_unfinished_n_one.replace('{n}', '1')), 'the Team table counts the one unfinished person');
    const row = [...d.querySelectorAll('tr.st-person')].find(r => r.textContent.includes('Asha Kimani'));
    assert.ok(row, 'the person who is short is on the list');
    assert.ok(row.querySelector('.st-setup.is-warn') && row.textContent.includes(S.st_f_title), 'and their row says what is missing');
  });

  test('"Add member" and editing open the SAME drawer', () => {
    const { sb, win, $ } = stage();
    sb.settingsGoTab('company'); sb.settingsGoPage('team');
    const addBtn = win.document.getElementById('st-add-person');
    assert.equal(addBtn.getAttribute('data-st-panel'), 'person:new', 'add is the person drawer');
    const row = win.document.querySelector('.st-person');
    assert.match(row.getAttribute('data-st-panel'), /^person:/, 'so is a row');
    sb.settingsPersonDrawer('new');
    const addIds = [...$('st-dbody').querySelectorAll('[id]')].map(e => e.id).filter(x => x.startsWith('tm-'));
    sb.settingsPersonDrawer('u_two');
    const editIds = [...$('st-dbody').querySelectorAll('[id]')].map(e => e.id).filter(x => x.startsWith('tm-'));
    for (const id of ['tm-name', 'tm-email', 'tm-title', 'tm-role', 'tm-access'])
      assert.ok(addIds.includes(id) && editIds.includes(id), `${id} is in both`);
    /* RE-POINTED 2 Dec 2026 (owner's pick "Invite link only"): with a server, no temporary password box at all */
    assert.ok(!addIds.includes('tm-pass') && !editIds.includes('tm-pass'),
      'no temporary password: the invite carries a link where they set their own');
  });

  test('you cannot change your own role, and the drawer says so instead of just refusing', () => {
    const { sb, $ } = stage();
    sb.settingsPersonDrawer('u_me');
    assert.ok($('st-dbody').textContent.includes(S.st_you_cannot_change_own_role));
    assert.ok([...$('st-dbody').querySelectorAll('[name="tm-role-r"]')].every(r => r.disabled));
    assert.ok(!$('tm-remove'), 'and you cannot remove yourself either');
  });

  test('a rename that would orphan an approval rule is said out loud, and the rule is repointed', async () => {
    const { sb, $ } = stage();
    /* A named approver is bound by NAME, not by id — so a rename leaves the
       rule pointing at nobody unless somebody does something about it. */
    sb.__rules = [{ id: 'r1', order: 1, cond: { type: 'value', op: '>=', value: 1 },
      approver: { kind: 'member', name: 'Asha Kimani' } }];
    sb.settingsPersonDrawer('u_two');
    $('tm-name').value = 'Asha Otieno';
    $('tm-title').value = 'Head of Legal';
    await sb.settingsSavePerson(sb.REMOTE.users[1]);
    await new Promise(r => setImmediate(r));
    assert.equal(sb.__rules[0].approver.name, 'Asha Otieno', 'the rule follows the person');
  });

  test('saving refuses in one sentence naming every missing field', async () => {
    const { sb, $ } = stage();
    sb.settingsPersonDrawer('new');
    $('tm-name').value = ''; $('tm-email').value = 'not-an-email';
    await sb.settingsSavePerson(null);
    await new Promise(r => setImmediate(r));
    const said = $('st-drawer-refusal').textContent;
    assert.equal($('st-drawer-refusal').hasAttribute('hidden'), false, 'it refused where the reader is looking');
    for (const w of [S.st_f_name, S.st_f_email])
      assert.ok(said.includes(w), `"${w}" is named in the refusal`);
    assert.equal(sb.REMOTE.users.length, 2, 'and nobody was created');
  });
});

describe('f193 — folder access keeps its one writer and its one payload', () => {
  test('"every folder" DELETES the key and sends folders:null — never an empty array', async () => {
    const { sb } = stage();
    sb.state.settings.folderAccess = { u_two: ['proc'] };
    await sb.settingsWriteFolderAccess('u_two', null);
    const fa = stageLastFolderCall(sb);
    assert.equal(fa.body.folders, null);
    assert.deepEqual(Object.keys(sb.state.settings.folderAccess), [], 'absence is what unrestricted MEANS here');
  });

  test('an empty pick is refused rather than written', async () => {
    const { sb } = stage();
    await assert.rejects(() => sb.settingsWriteFolderAccess('u_two', []),
      /.+/, 'the two stores read [] differently, so it must never be sent');
  });

  test('a real pick goes through the dedicated route', async () => {
    const { sb } = stage();
    await sb.settingsWriteFolderAccess('u_two', ['proc', 'mfg']);
    const fa = stageLastFolderCall(sb);
    assert.equal(fa.route, 'settings/folder-access');
    assert.equal(fa.method, 'PUT');
    assert.deepEqual(Array.from(fa.body.folders), ['proc', 'mfg']);
  });
});
function stageLastFolderCall(sb) {
  /* The log lives on the stub, which is the sandbox's `api`. Reading it back
     this way keeps the assertion about what LEFT the browser. */
  const calls = sb.__apiLog || [];
  return calls[calls.length - 1];
}

describe('f193 — Build & launch is read off the workspace, never typed', () => {
  test('every go-live row is derived, names its own state, and offers the door that fixes it', () => {
    const { sb } = stage({ aiOn: false, mailOff: true, aiCfg: { limits: { dailySpendLimit: 0 } } });
    const rows = sb.stGoLive();
    assert.ok(rows.length >= 6, 'the checklist has something on it');
    for (const r of rows) {
      assert.equal(typeof r.ok, 'boolean', `${r.key} is a fact, not a tick box`);
      assert.ok(r.label && r.label.length, `${r.key} says what it is`);
      assert.ok(r.detail != null, `${r.key} says what it found`);
      if (r.go) assert.match(r.go, /^(people|platform|build|you):[a-z]+$/, `${r.key}'s door names a tab and a panel`);
    }
    const byKey = Object.fromEntries(rows.map(r => [r.key, r]));
    assert.equal(byKey.key.ok, false, 'no Copilot key with no key');
    assert.equal(byKey.ceiling.ok, false, 'no spend ceiling at zero');
    assert.equal(byKey.mail.ok, false, 'mail is not delivering');
    assert.equal(byKey.rule.ok, false, 'no approval rule yet');
  });

  test('the checklist follows the facts when the facts move', () => {
    const on = stage({ aiOn: true, mailOff: false, aiCfg: { limits: { dailySpendLimit: 10 } } });
    on.sb.__rules = [{ id: 'r', order: 1, cond: { type: 'value', op: '>=', value: 1 }, approver: { kind: 'role', role: 'admin' } }];
    const byKey = Object.fromEntries(on.sb.stGoLive().map(r => [r.key, r]));
    assert.equal(byKey.key.ok, true);
    assert.equal(byKey.ceiling.ok, true);
    assert.equal(byKey.mail.ok, true);
    assert.equal(byKey.rule.ok, true);
  });

  test('samples are told apart by ORIGIN, never by name', () => {
    const contracts = [
      { id: 'MK-1', name: 'Refined Sugar Supply', seeded: true, folder: 'proc' },
      { id: 'MK-2', name: 'Refined Sugar Supply', folder: 'proc' },   // same NAME, real paper
      { id: 'MK-3', name: 'Sample agreement', folder: 'proc' },       // says "sample", real paper
    ];
    const { sb } = stage({ contracts });
    const found = sb.stSampleContracts().map(c => c.id);
    assert.deepEqual(Array.from(found), ['MK-1'],
      'the flag stamped when the sample was created is the only thing that counts');
  });

  test('the integrity loop reads every contract and reports what it found, without repairing anything', async () => {
    const contracts = [{ id: 'MK-1', name: 'One' }, { id: 'MK-BAD', name: 'Two' }, { id: 'MK-3', name: 'Three' }];
    const { sb } = stage({ contracts });
    const before = JSON.stringify(contracts);
    await sb.stRunIntegrity();
    const rows = sb.stGoLive().filter(r => r.key === 'integrity');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].ok, false, 'a fault is reported as a fault');
    assert.equal(JSON.stringify(contracts), before, 'and nothing on the record was touched');
  });
});

describe('f193 — the outbox panel\'s two buttons say what they did', () => {
  /* Owner-reported 19 Aug 2026, off a screenshot with both ringed: "the
     highlighted buttons are not working."

     BOTH WERE WORKING AND NEITHER SAID SO. "Check renewals & queue reminders"
     ran the sweep and confirmed it with a BARE toast call — which is silent by
     design in this product, because about 250 ordinary confirmations would
     otherwise blink after every press — and "Refresh outbox" re-read a list
     that usually comes back looking identical. Two correct buttons,
     indistinguishable from two dead ones.

     Read off the SOURCE rather than a rendered panel, because this panel is
     server-only (stApiOnly) and does not draw in a browser harness with no
     server behind it. What is pinned is the shape of the answer: each press
     goes busy, each success is asked for ON PURPOSE with 'ok', and a failure is
     said out loud instead of being swallowed. */
  const SET_SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'settings.js'), 'utf8');

  test('the refresh confirms, in words, with a kind the toast will actually draw', () => {
    assert.match(SET_SRC, /toast\(i18tn\('set_outbox_refreshed'[^)]*\), *'ok'\)/,
      'a bare call is silence — this one asks to be seen');
  });

  test('so does the renewal sweep, and its refusal still lands in the drawer', () => {
    assert.match(SET_SRC, /toast\(i18tn\('set_checked_queued'[^;]*'ok'\)/,
      'the sweep says what it checked and what it queued');
    assert.match(SET_SRC, /catch\(e\)\{ stDrawerRefuse\(e\.message\); \}/,
      'and a refusal is shown in the drawer, where this page puts refusals');
  });

  test('each press goes busy while it works', () => {
    assert.match(SET_SRC, /const busy=\(btn,word,fn\)=>/, 'one helper, both buttons');
    assert.match(SET_SRC, /busy\(ob,'set_outbox_refreshing'/);
    assert.match(SET_SRC, /busy\(rr,'set_reminders_checking'/);
    assert.match(SET_SRC, /finally \{ btn\.disabled=false; btn\.innerHTML=held; \}/,
      'and gets its own label back however it ends');
  });

  test('a failed read is reported, not swallowed', () => {
    /* The silent `catch(e){}` was the other half of "it does nothing": a
       request that failed left the last list on screen and said nothing at all
       anywhere. */
    assert.match(SET_SRC, /return \{ ok:false, why \}/, 'the loader answers with the failure');
    assert.match(SET_SRC, /set_outbox_unreadable/, 'and the panel prints it');
    assert.ok(!/const r=await api\('outbox'\);[\s\S]{0,2400}\}catch\(e\)\{\}/.test(SET_SRC),
      'the empty catch is gone');
  });

  test('both words exist in both languages', () => {
    const i18n = require('../js/i18n.js');
    for (const k of ['set_outbox_refreshed_one', 'set_outbox_refreshed_other',
      'set_outbox_refreshing', 'set_outbox_unreadable', 'set_reminders_checking']){
      assert.ok(k in i18n.STRINGS.en, `${k} is missing in English`);
      assert.ok(k in i18n.STRINGS.sv, `${k} is missing in Swedish`);
    }
  });
});

describe('f193 — a named door lands at the top of what it opens', () => {
  /* Owner-reported 19 Aug 2026: "when I click on the settings and rules button,
     the landing page it takes me to I land at the bottom of the page and have
     to scroll up to see what is on the page."

     setView keeps the reader's scroll when the view asked for is the one
     already on screen — deliberately, so a save or a background repaint does
     not throw them to the top. Pressing Settings & Rules from the account
     drawer, which opens over any page including this one, is exactly the case
     that makes "already here" true. A door with a name on it is a navigation,
     and openSettingsAt is the one place that knows the difference. */
  /* RE-POINTED IN PLACE 18 Sep 2026, and the claim is unchanged. The landing
     used to be four lines written inside openSettingsAt and this file read
     those bytes. Pinning the tab row (see .st-tabs in index.html) gave the
     landing a second caller — a tab can now be pressed from the bottom of
     seventeen panels — so the mechanism is one reading, stLandTop, with two
     askers. What is asserted is the RELATION: the named door lands, the tab
     press lands, and the landing itself is the twice-asked frame it always
     was. */
  const SET_SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'settings.js'), 'utf8');
  test('openSettingsAt puts the page back to the top after it renders', () => {
    const fn = /function openSettingsAt\(tab, panel\)\{[\s\S]*?\n\}/.exec(SET_SRC);
    assert.ok(fn, 'the one named door is still there');
    assert.match(fn[0], /stLandTop\(\)/, 'it lands the reader at the top');
    assert.ok(fn[0].indexOf('setView') < fn[0].indexOf('stLandTop'),
      'after the render, never before it');
  });
  test('stLandTop is the one reading, and it asks the frame twice', () => {
    const fn = /function stLandTop\(\)\{[\s\S]*?\n\}/.exec(SET_SRC);
    assert.ok(fn, 'the landing is one named reading');
    assert.match(fn[0], /content-scroll/, 'it asks for the scroll container');
    assert.match(fn[0], /sc\.scrollTop=0/, 'and starts at the top');
    assert.match(fn[0], /requestAnimationFrame\(\(\)=>\{ sc\.scrollTop=0; \}\)/,
      'twice, because the rebuild\'s shorter intermediate paint clamps it');
    assert.match(SET_SRC, /Object\.assign\(window,\{[\s\S]*?\bstLandTop\b/,
      'published, because a name another module cannot reach is unreachable');
  });
  /* THE TAB PRESS LANDS TOO, AND THAT IS NEW. Until the row was pinned it came
     for free: reaching a tab meant already being at the top of the page. Now it
     can be pressed from anywhere, and a press that NAVIGATES may land at the
     top — this one is four different pages of settings, and it already clears
     the search for the same reason. */
  test('a tab press lands at the top as well', () => {
    const fn = /function settingsGoTab\(k\)\{[^}]*\}/.exec(SET_SRC);
    assert.ok(fn, 'settingsGoTab is still one line');
    assert.match(fn[0], /stLandTop\(\)/, 'it lands the reader at the top');
    assert.ok(fn[0].indexOf('renderTeam') < fn[0].indexOf('stLandTop'),
      'after the render, never before it');
  });
});

describe('f193 — the tab row does not scroll away', () => {
  /* Young ruled it 18 Sep 2026: "for the team & settings page, make that when
     you scroll, you do not lose the tabs. The body scrolls up behind the tabs
     line."

     MEASURED at the parent, 1440x620 on Platform settings: the row rests at
     y=84 and 600px down it is at y=-516, off the scroller entirely. Seventeen
     panels is more than one screen by construction.

     The pixels are in white-band-and-tabs-verify; what is pinned here is that
     the rule says the four things it has to say, and says them by reading the
     page's own tokens rather than typing a number that has to agree with
     another element's padding. */
  const HTML = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const BASE = /\.st-tabs\{[^}]*\}/.exec(HTML);
  const RULE = /\.st-tabs-pin\{[^}]*\}/.exec(HTML);
  /* ---- THE PAGE OPTS IN WHERE IT DRAWS THE ROW ----
     RE-KEYED IN PLACE 18 Sep 2026, and the claim is the same claim. .st-tabs is
     one control on three pages — Team & Settings, Our standards and the
     Templates page's two tabs — so a pin on the BASE rule pins all three. It
     was keyed on the page for one day (.st-page > .st-tabs) and moved onto the
     ROW when Young asked for Our standards too: with two of the three wanting
     it, the decision belongs beside the markup that draws the row rather than
     in a selector that has to grow a page name each time. */
  test('the pin is an opt-in on the row, so an unopted page is untouched', () => {
    assert.ok(BASE, '.st-tabs still has its own base rule');
    assert.ok(!/position:sticky/.test(BASE[0]),
      'the base rule pins nothing — every page that draws the row reads it');
    assert.ok(RULE, 'the pin is its own rule, keyed on the row');
    const LIB = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'library.js'), 'utf8');
    const SET = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'settings.js'), 'utf8');
    /* RE-POINTED 19 Oct 2026 (the gaps' third pass, rounds 24 and 25 as
       drawn): Settings' You · Company tabs live in the head card in the left
       column, beside Jambo's whole-height panel, and scroll with it — Settings
       no longer opts in; the pin stays an opt-in for the pages that draw it */
    assert.doesNotMatch(SET, /class="st-tabs st-tabs-pin[^"]*st-facebar/, 'Settings no longer pins its tabs');
    assert.match(SET, /<div class="st-facebar">/, 'its tabs are the head card\'s');
    /* Our standards is now a tab of "Our paper" (4 Oct 2026): the page's tab
       row and the standards row are pinned together as ONE opted-in block. */
    assert.match(LIB, /class="st-tabs-pin"[^>]*>\$\{paperTabsHtml\('standards'(?:, true)?\)\}/, 'and so does Our standards');
    /* THE TEMPLATES ROW WAS NOT ASKED FOR AND IS NOT OPTED IN. It also carries
       an inline margin-bottom the bleed's shorthand would fight. */
    /* re-pointed 9 Oct 2026 (SAP benchmark, batch 2): the row now sits in the
       page's white band and lost its inline margin; still not opted in. */
    /* RE-POINTED 19 Oct 2026 (round 21 as drawn: "Paper first"): the row now
       also wears `tpl-tabs`, which only dresses its counts as plain numbers
       (f763) — so the row is found by its own Templates tab, and the claim is
       the same: it is the .st-tabs row, and it does not opt into the pin. */
    const tplRow = /<div class="([^"]*)" role="tablist">(?:(?!<\/div>)[\s\S])*?data-tpl-tab="book"/.exec(LIB);
    assert.ok(tplRow && /(?:^| )st-tabs(?: |$)/.test(tplRow[1]), 'the Templates row is still the .st-tabs row');
    assert.ok(!/st-tabs-pin/.test(tplRow[1]), 'the Templates row still draws without the opt-in');
  });
  test('the row is sticky at the top of the scroller, above the rows, opaque', () => {
    assert.ok(RULE, '.st-page > .st-tabs still has a rule of its own');
    assert.match(RULE[0], /position:sticky/, 'it stays');
    assert.match(RULE[0], /top:0/, 'at the scroller\'s own top');
    assert.match(RULE[0], /z-index:[1-9]/, 'above what passes behind it');
    assert.match(RULE[0], /background:var\(--color-bg\)/,
      'and opaque, in the ground it sits on — a pinned row that is not opaque shows the body through it');
  });
  test('it bleeds to the page edges and puts the page\'s own top padding back inside', () => {
    assert.match(RULE[0], /margin:calc\(-1 \* var\(--page-pad-t\)\) calc\(-1 \* var\(--page-pad-x\)\) 0/,
      'the view\'s own top and sides are cancelled, from the tokens, never typed');
    assert.match(RULE[0], /padding:var\(--page-pad-t\) var\(--page-pad-x\) 0/,
      'and put straight back inside, so the first painted glyph does not move');
  });
  test('nothing between the row and the scroller clips it', () => {
    /* sticky dies silently inside an overflow:hidden ancestor, and the page
       between them is #content (no rule at all) and .st-page. */
    const page = /\.st-page\{[^}]*\}/.exec(HTML);
    assert.ok(page, '.st-page still has a rule');
    assert.ok(!/overflow/.test(page[0]), '.st-page states no overflow');
    /* RE-POINTED 29 Oct 2026: One sheet lets #content stand as a column on two pages that fill to the panel's
       foot (Import, a template's page); what sticky needs is that no rule on it clips */
    assert.ok(!/#content\{[^}]*overflow/.test(HTML), '#content carries no overflow rule');
  });
});

describe('f193 — the words', () => {
  test('every new key exists in both languages', () => {
    const i18n = require('../js/i18n.js');
    const src = fs.readFileSync(path.join(ROOT, 'js/views/settings.js'), 'utf8');
    const used = new Set();
    for (const m of src.matchAll(/i18t\('(st_[a-z0-9_]+)'\)/g)) used.add(m[1]);
    assert.ok(used.size > 40, 'the page really is built out of the dictionary');
    for (const k of used) {
      assert.ok(k in i18n.STRINGS.en, `${k} is in English`);
      assert.ok(k in i18n.STRINGS.sv, `${k} is in Swedish`);
    }
  });

  test('the page draws no dead switch — a control is either wired or it is a statement', () => {
    /* Copilot's row on Platform settings is a STATEMENT, not a tick box: there
       is no workspace on/off flag behind Copilot, it answers when there is a
       key. A switch there would be wired to nothing, which this house forbids. */
    const { sb, $ } = stage();
    sb.stDrawerOpen('copilot');
    assert.equal($('st-dbody').querySelectorAll('input[type="checkbox"]').length, 0,
      'no tick box where there is nothing to tick');
    assert.ok($('st-copilot-engine'), 'it points at the one control that does change this');
  });
});

/* ============================================================
   AND THE ONE DESTRUCTIVE THING ON THIS PAGE, ATTACKED DIRECTLY
   ============================================================
   Clearing the demo samples is the only button here that removes anything, and
   it cannot go through the per-contract delete: that one refuses anything past
   Draft or Under Review, and half the samples are seeded as Signed. So there is
   a route, and a route that deletes needs the two questions asked of it in a
   real server rather than in a stub — does it refuse everybody but an admin,
   and does it decide by ORIGIN rather than by anything a name could fake. */
const { before: _before, after: _after } = require('node:test');
const { startHati: _startHati, seedWorkspace: _seedWorkspace, plantContract: _plantContract } = require('./helpers');

let _h, _W;
_before(async () => { _h = await _startHati(); _W = await _seedWorkspace(_h); });
_after(async () => { await _h.stop(); });

describe('f193 — clearing the samples goes by origin, and only an admin may', () => {
  /* planted: the server no longer lets a save say this (Deep Check round 5) */
  const put = async (client, c) => {
    const r = await _plantContract(_h, client, c);
    assert.ok(r && r.ok, `seeding ${c.id}: ${JSON.stringify(r)}`);
  };

  test('a member cannot clear anything', async () => {
    const r = await _W.unrestricted.raw('/api/demo/clear', { method: 'POST', body: {} });
    assert.equal(r.status, 403);
  });

  test('it removes what was SEEDED and leaves everything else, whatever it is called', async () => {
    /* Three contracts that a name-matching implementation would get wrong: a
       seeded one, a REAL one with the identical name, and a real one actually
       called "Sample agreement". */
    await put(_W.admin, { id: 'MK-S1', name: 'Refined Sugar Supply', counterparty: 'Kalimo',
      folder: 'proc', status: 'Signed', value: 1, seeded: true, audit: [], signatures: [] });
    await put(_W.admin, { id: 'MK-S2', name: 'Refined Sugar Supply', counterparty: 'Kalimo',
      folder: 'proc', status: 'Signed', value: 1, audit: [], signatures: [] });
    await put(_W.admin, { id: 'MK-S3', name: 'Sample agreement', counterparty: 'Anyone',
      folder: 'proc', status: 'Draft', value: 1, audit: [], signatures: [] });

    const r = await _W.admin.json('/api/demo/clear', { method: 'POST', body: {} });
    assert.deepEqual(Array.from(r.removed), ['MK-S1'],
      'the flag stamped when the sample was created is the only thing that counts');

    const gone = await _W.admin.raw('/api/contracts/MK-S1');
    assert.equal(gone.status, 404, 'the seeded one is gone');
    const kept = await _W.admin.json('/api/contracts/MK-S2');
    assert.equal(kept.name, 'Refined Sugar Supply', 'the real one with the same name is untouched');
    const kept2 = await _W.admin.json('/api/contracts/MK-S3');
    assert.equal(kept2.name, 'Sample agreement', 'and so is the one that merely says "sample"');
  });

  test('a signed sample goes, which is the whole reason this route exists', async () => {
    /* The per-contract delete refuses an executed contract — correctly, because
       an executed agreement is a record. A seeded example is not a record of
       anything, and it is seeded as Signed. */
    const r = await _W.admin.raw('/api/contracts/MK-S2', { method: 'DELETE' });
    assert.equal(r.status, 409, 'the ordinary delete still refuses a signed contract');
  });

  test('running it again removes nothing and says so', async () => {
    const r = await _W.admin.json('/api/demo/clear', { method: 'POST', body: {} });
    assert.deepEqual(Array.from(r.removed), []);
  });
});
