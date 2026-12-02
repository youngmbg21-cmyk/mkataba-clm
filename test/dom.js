/* A minimal browser stand-in for rendering one of the app's view modules and
   reading the HTML it produced.

   This is NOT a DOM implementation. It is exactly enough of one to run a
   render function that builds a string and assigns it to an element's
   innerHTML, which is how every view in this app works. The point is to assert
   on the markup the product actually generates — "no folder-B contract id
   appears in the dashboard" has to be checked against real output, not a
   paraphrase of it. */
const path = require('node:path');
const vm = require('node:vm');
const { runFileInContext } = require('./vmcache');

function fakeElement(id) {
  const el = {
    id, innerHTML: '', textContent: '', style: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    parentElement: null, children: [],
    addEventListener() {}, removeEventListener() {}, appendChild() {}, remove() {},
    setAttribute() {}, getAttribute() { return null; }, querySelector() { return null; },
    querySelectorAll() { return []; }, focus() {}, select() {}, contains() { return false; },
    scrollIntoView() {}, scrollTo() {}, click() {},
  };
  el.parentElement = { style: {}, appendChild() {} };
  return el;
}

function fakeDocument() {
  const byId = new Map();
  return {
    _byId: byId,
    getElementById(id) { if (!byId.has(id)) byId.set(id, fakeElement(id)); return byId.get(id); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    createElement(tag) { return fakeElement(tag); },
    /* the inert reader's fallback (htmlHost's, Deep Check FE20-3) builds a detached document, as a browser can */
    implementation: { createHTMLDocument() { return fakeDocument(); } },
    addEventListener() {}, removeEventListener() {},
    body: { appendChild() {} },
  };
}

function fakeLocalStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: k => m.delete(k),
  };
}

/* Build a sandbox with the handful of globals the view modules reach for, then
   evaluate the given source files into it in order. Returns the sandbox, so a
   test can call `sandbox.renderDashboard()` and read
   `sandbox.document.getElementById('content').innerHTML`. */
function loadViews(files, overrides = {}) {
  const document = fakeDocument();
  const sandbox = {
    console, Date, Math, JSON, Number, String, Object, Array, Boolean, RegExp, Set, Map, Error,
    isNaN, parseInt, parseFloat, setTimeout, clearTimeout, encodeURIComponent, decodeURIComponent,
    document, localStorage: fakeLocalStorage(),
    // ---- app globals the dashboard reads ----
    esc: s => String(s == null ? '' : s).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch])),
    icon: () => '<svg></svg>',
    fmtDT: iso => String(iso || ''),
    statusChip: s => `<span class="badge">${s}</span>`,
    riskChip: r => `<span class="badge">R ${r}</span>`,
    shareChip: s => `<span class="badge">${s}</span>`,
    SHARE_META: { sent: {}, opened: {}, changes: {}, signed: {}, declined: {}, expired: {}, revoked: {} },
    contractRisk: () => 20,
    isMonetary: c => c.valueType !== 'none',
    // mirrors signatureCapacity() in js/core.js, which loads before every view
    // module in js/app.js — a signing capacity, never a permission level
    signatureCapacity: s => {
      if (!s) return '';
      const t = String(s.title || '').trim();
      if (t) return t;
      const r = String(s.role || '').trim();
      return (!r || ['Admin', 'Legal', 'Editor', 'Viewer'].includes(r)) ? '' : r;
    },
    signerTitle: u => String((u && u.title) || '').trim(),
    getApprovalCfg: () => ({ threshold: 5000000, approverRole: 'admin' }),
    agreementsIn: cs => cs.filter(c => !c.parentId),
    effectiveExpiry: c => c.expiry || null,
    daysUntil: iso => Math.ceil((new Date(iso + 'T00:00:00') - Date.now()) / 86400000),
    renewalDecisionDate: () => null,
    approvalState: () => ({ required: false, ok: true, chain: [], next: null, canApproveNext: false }),
    API_MODE: () => true,
    setActiveNav() {}, setView() {}, selectContract() {}, openWorkspace() {}, toast() {},
    regState: () => ({ query: '', stage: 'all', type: 'all', sort: 'updated', dir: -1, page: 1, sel: {}, view: null }),
    // mirrors metrics() in js/views/portal.js — server aggregates when present
    metrics() {
      const s = sandbox.state.serverStats;
      if (s) return { totalValue: s.totalValue || 0, pending: s.pending || 0, signed: s.signed || 0, declined: s.declined || 0, drafts: s.drafts || 0 };
      const cs = sandbox.state.contracts, active = cs.filter(c => c.status !== 'Declined');
      return { totalValue: active.reduce((a, c) => a + Number(c.value || 0), 0),
        pending: cs.filter(c => c.status === 'Under Review').length,
        signed: cs.filter(c => c.status === 'Signed').length,
        declined: cs.filter(c => c.status === 'Declined').length,
        drafts: cs.filter(c => c.status === 'Draft').length };
    },
    currentUser: () => ({ id: 'u_test', name: 'Test User', role: 'legal' }),
    canViewValues: () => true,
    state: { contracts: [], settings: {}, view: 'dashboard' },
    ...overrides,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  /* js/i18n.js then js/jurisdiction.js first, in js/app.js's own order: every
     visible label reads through t() and every money formatter and governing-law
     sentence reads from the market pack, so a view evaluated without the pair
     throws — or worse, renders dictionary keys — on the first thing it draws. */
  /* js/section.js joins them (16 Sep 2026): five views compose their page out
     of sectionHtml now, so a sandbox without it renders a page with no
     sections in it at all — which looks like the view failing rather than the
     harness being short a module. */
  /* js/asks.js joins them (4 Oct 2026): the one ask record and its one lapse
     rule are read by approvals.js, signapproval.js, review.js and desk.js —
     and a lapse rule that is absent FAILS CLOSED, so a sandbox without it
     reads every approval as lapsed rather than as the product would. A pure
     module that publishes only its own names. */
  for (const f of ['js/i18n.js', 'js/jurisdiction.js', 'js/graphwhere.js', 'js/hatisearch.js',
                   'js/section.js', 'js/asks.js', 'js/bookcount.js', 'js/clashcheck.js', 'js/readgate.js'].concat(files)) {
    // compiled once per process, see test/vmcache.js
    runFileInContext(path.join(__dirname, '..', f), sandbox, f);
  }
  return sandbox;
}

/* js/core.js builds its sample portfolio at load time by calling mk(), which
   reads TEMPLATES[key].folder / .valueType. A proxy answers for any key, so the
   module evaluates without dragging js/templates.js and its localStorage
   folder-merging into the sandbox. */
const STUB_TEMPLATES = new Proxy({}, {
  get: (_, k) => ({ id: String(k), folder: 'proc', valueType: 'standard', ic: 'file', kind: 'Contract' }),
  has: () => true,
});
const STUB_FOLDERS = {
  proc: { id: 'proc', name: 'Procurement & Raw Materials', color: '#2e9f80', ic: 'leaf' },
  sales: { id: 'sales', name: 'Sales & Route-to-Market', color: '#b8862b', ic: 'store' },
  corp: { id: 'corp', name: 'Corporate & Compliance', color: '#2e8763', ic: 'briefcase' },
};

module.exports = { loadViews, fakeDocument, fakeElement, STUB_TEMPLATES, STUB_FOLDERS };
