/* ============================================================
   HaTi — the scenario world
   ============================================================
   A browser-shaped stage on which the REAL negotiation modules run.

   The other test files render one view module and assert on its markup. The
   two scenario scripts need something else: a contract that can be carried
   through six rounds of a negotiation by the same functions the product calls,
   with the results readable afterwards. So this module boots a real DOM
   (jsdom), evaluates the real modules into it in the order js/app.js loads
   them, and supplies the application shell around them — the things a running
   app provides and a test must stand in for: the signed-in user, the save
   path, the toast bar, the fetch layer.

   What is REAL here (loaded from js/, not reimplemented):
     richdoc.js   — sanitising, the text projection, the canonical form
     docx.js      — the .docx reader, on real ZIP bytes
     docxwrite.js — the .docx writer (once fix 3 lands)
     versioning.js— versions, the word diff, redline review and adoption
     wordflow.js  — the Word round-trip: out, back, filed as a round

   What is STUBBED is the shell, never the logic under test: persist() records
   saves instead of writing to SQLite, toast() records messages, api() answers
   from a small in-memory server double. Crucially logAudit() is a recorder —
   the product decides what goes into the audit trail and who is named as the
   actor, which is exactly what the audit assertions read back. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
let JSDOM;
try { ({ JSDOM } = require('jsdom')); }
catch (_) { throw new Error('The packages are not installed — run "npm install" in the project folder first (jsdom is missing).'); }
const { runFileInContext } = require('./vmcache');

const ROOT = path.join(__dirname, '..');

/* The modules a negotiation actually runs through, in js/app.js order. */
const MODULES = [
  'js/quiet.js',        // first of all, as js/app.js loads it: every catch says what it caught (Rule 10)
  'js/i18n.js',         // first, as js/app.js loads it: every label reads through t()
  'vendor/marks-fluent-flat-1.js', // THE BOOK OF MARKS' pictures, then the book (owner, 2 Dec 2026), as index.html loads them
  'js/marks.js',
  'js/jurisdiction.js', // then this: money and law read from it
  /* Redline here, sign there (26 Sep 2026): contractRef and the handover's
     readings. A pure module, published by name and read by every view that
     prints a contract's reference — so it is on every stage, before them. */
  'js/outside.js',
  'js/nda.js',
  'js/precheck.js',
  'js/sharemail.js',
  'js/stdladder.js',   // the Ladder: a standard's rules (17 Nov 2026)
  'js/graphwhere.js',   // the graph's `where` predicate, one for both hosts (Copilot audit phase 4)
  'js/hatisearch.js',   // the one search's words, both hosts (Jambo works like Copilot, stage 1)
  'js/walkplan.js',     // walk me through it: the lesson's plan, both hosts (owner, 26 Nov 2026)
  'js/notebook.js',     // the notebook's cutter and status, both hosts (owner's pick, 23 Nov 2026)
  'js/section.js',      // the section grammar: a pure builder, read by five views
  'js/listlang.js',     // the list language: a row's mark, its readings in words, its chips (27 Oct 2026)
  'js/richdoc.js',
  'js/aimd.js',      // the markdown/tone renderer: pure, no DOM beyond escaping
  'js/aichart.js',   // the chart recipes: pure functions of state
  'js/lesson.js',    // walk me through it: the lesson's drawings, filled from HaTi's own counting (owner, 26 Nov 2026)
  'js/redline.js',
  'js/spell.js',
  'js/clausemodel.js',
  /* Who the agreement is BETWEEN. A pure model: no route, no DOM, and every
     reading it borrows (contractParty, FIRST_PARTY, i18t) is asked through
     window with a guard, so a world that loads it and names nobody is
     byte-identical. Before the funnel, because a decision is recorded
     against a party. */
  'js/parties.js',
  'js/dealstands.js',   // where the deal stands: one reading, three surfaces
  'js/dealduties.js',   // who does what: the one duty reading both sides tick
  'js/teach.js',        // Jambo the instructor: "I'm new" (owner, 23 Nov 2026)
  'js/scratch.js',     // a contract from nothing: the readings both hosts share (owner, 3 Dec 2026)
  'js/pricerise.js',    // a price rise is warned before it takes effect (owner, 1 Dec 2026)
  'js/readgate.js',     // the read gate's browser half (owner, 2 Dec 2026)
  'js/clashcheck.js',   // wording that contradicts itself (user testing, 2 Dec 2026)
  'js/bookcount.js',    // the book's numbers, one definition each (owner, 2 Dec 2026)
  'js/presence.js',     // who has this contract open right now (idea 5)
  'js/docx.js',
  'js/docxwrite.js',
  'js/versioning.js',
  'js/discuss.js',
  /* Before the funnel, because the funnel settles what it records. It carries
     no dependency of its own and every reader it reaches for is guarded, so a
     world that loads it and never proposes anything is byte-identical. */
  'js/aitrace.js',
  /* THE ONE ASK RECORD (4 Oct 2026): the review and the desk below write
     their questions through it, and its lapse rule FAILS CLOSED where it is
     missing — so it is on every stage, before them, as js/app.js loads it. */
  'js/sealtext.js',   // the frozen copy's text, one reading on both hosts (9 Oct 2026)
  'js/asks.js',
  'js/negotiation.js',
  /* The internal review sits directly on top of the change model and is read by
     it nowhere — it annotates changes, it never rewrites them — so it loads
     straight after and needs nothing else. approvals.js is NOT pulled in with
     it: reviewGateApplies asks contractHasDeviation through `window` and reads
     "no deviation" when the playbook module is absent, which is the right
     answer on a stage that has no playbook. */
  'js/review.js',
  /* The desk sits on the same shelf as the review: it annotates the contract
     with who is working it and never touches the change model, so it loads
     straight after and needs nothing else. negoFileChange calls into it through
     `window`, so a stage without it files changes exactly as before — which is
     the behaviour every test written before this feature is asserting. */
  'js/desk.js',
  'js/wordflow.js',
];
/* js/views/contract.js is loaded ONLY on request (buildWorld({contractView:true})).
   It is the whole workspace screen: it declares its own detectWordFile,
   extractWordText, dataUrlBytes and renderWorkspace, which replace the shell
   this stage provides and drag in the rest of the application. A test that
   needs something living in that file — paper execution, for one — asks for it
   and accepts the heavier stage; every other test keeps the light one. */
const CONTRACT_VIEW = 'js/views/contract.js';
const HANDOVER_VIEW = 'js/views/handover.js';
/* js/pages.js — the page-maker (25 Sep 2026): a contract drawn as pages. */
const PAGES = 'js/pages.js';
/* js/ocr.js — the scanning path (buildWorld({ocr:true})). It sits beside the
   contract view rather than under it: it decides whether a document is a scan,
   drives the two recognisers, and states where a document's words came from.
   It is loaded on request because nothing that does not scan should carry it,
   and AFTER the contract view where both are asked for, because ocrDocument
   calls dataUrlBytes — which js/views/contract.js declares and publishes. */
const OCR = 'js/ocr.js';
/* The Negotiation tab renderer. Loaded on request like the contract view, and
   independently of it: a test can assert on the three panes without dragging in
   the whole workspace screen (buildWorld({negotiationView:true})), which is
   what the interaction tests do. */
/* TWO FILES SINCE 21 Aug 2026, and the stylesheet goes in FIRST. The page's CSS
   builders were lifted into their own file (see its header for why that seam);
   a stage that loaded only the renderer would have negoEnsureStyle reaching for
   a negoStyleHtml nothing had defined. */
const NEGOTIATION_VIEW = ['js/views/negotiation-css.js', 'js/views/negotiation.js',
  'js/views/clauseeditor.js'];
/* The clause library and playbook engine (buildWorld({playbook:true})). Loaded
   on request because applyClauseRedline no longer edits the document — it files
   a tracked insertClause change — so proving that needs playbook.js and
   negotiation.js standing on the same floor. */
const PLAYBOOK = 'js/playbook.js';
/* The dashboard (buildWorld({homeView:true})). Loaded on request like the
   others. renderDashboard itself needs the whole application shell — metrics,
   risk scoring, the family model, localStorage-backed KPI preferences — so what
   the tests drive is the pair of pure functions the readiness surface is built
   from, not the full boot. */
const HOME_VIEW = 'js/views/home.js';
/* The runway (js/runway.js): the reading the dashboard's decision card is
   drawn from. A reading with no view, no route and no store, on the shelf
   js/precedent.js sits on. It comes in WITH the home view because that view
   asks it by name, and on its own (buildWorld({runway:true})) for a test
   about the arithmetic rather than the card. */
const RUNWAY = 'js/runway.js';
/* The register (buildWorld({registerView:true})). Loaded on request because it
   now draws TWO pages: Contracts, and — since 12 Aug 2026 — the Negotiations
   list, which is the same table with a scope. A test about the negotiations
   door therefore needs this file on the floor beside js/views/negotiation.js;
   everything else keeps the lighter stage. */
const REGISTER_VIEW = 'js/views/register.js';
/* The list inspector (26 Sep 2026): the panel beside the Contracts,
   Negotiations and Approvals lists. It rides the register option because the
   register asks it by name. A node stage has no layout, so its width reading
   answers "too narrow" and the register draws its full table exactly as every
   test written before it asserts — a test about the panel forces the shape
   with insForce(true). */
const INSPECTOR_VIEW = 'js/views/inspector.js';
/* The list head (21 Oct 2026, Part 8 "the Legora way"): the one head every
   list page draws — the box, the tabs, the chips, Columns and the foot. It
   rides the register option and loads before the inspector and the register,
   which ask it by name. */
const LISTHEAD_VIEW = 'js/views/listhead.js';
/* The contract family: a master agreement and its amendments, and — since
   14 Aug 2026 — writing a new amendment from blank paper
   (buildWorld({family:true})). */
const FAMILY = 'js/family.js';
/* The cohort act (buildWorld({cohort:true})): "Do this to these N" above the
   Contracts table. A pure builder plus three acts — it asks the register, the
   family and the obligations through `window` with guards, so a stage without
   any of them answers a smaller truth rather than throwing. It brings the
   family and the obligations with it unless the caller named them, because
   with neither on the floor the acts would exercise their own fallbacks and
   prove nothing. */
const COHORT = 'js/cohort.js';
/* The Requests queue's own readings (buildWorld({intakeView:true})): the road
   a request took, the clock on it, and the clearance lanes. It asks the
   contract book through `state.contracts` and everything else through
   `window` with guards, so it answers a smaller truth on a bare stage rather
   than throwing. */
const INTAKE_VIEW = 'js/views/intake.js';
/* The notice desk (buildWorld({notice:true})): a letter composed from the
   record. It asks renewalWindow and contractParty through `window` with
   guards, so it brings the obligations record with it unless the caller named
   it — without that reading it would answer "not in force" for everything and
   prove nothing. */
const NOTICE = 'js/notice.js';
/* Copilot's read on an open change card (buildWorld({copilotRead:true})).
   THREE FILES, because half the engine is worse than none: rlpJudge answers
   "there is nothing to measure" when precedent.js is absent and "the playbook
   says nothing" when playbook.js is, so a stage carrying one of the three
   would exercise those fallbacks and read as a product that had judged. The
   card itself asks for all three by name and draws nothing where any is
   missing, which is what every test written before this asserts. Order is
   js/app.js's: the playbook first, then the memory that reads settled rounds,
   then the engine that weighs them. */
const PRECEDENT = 'js/precedent.js';
/* The clause ladder (buildWorld({ladder:true})). A READING with no view, no
   route and no store, on the shelf js/precedent.js sits on — and it BORROWS
   that file's topic table for the figure a clause is argued in, so the option
   brings precedent under it, which is js/app.js's own order. */
const LADDER = 'js/ladder.js';
const REDLINE_PLAN = 'js/redlineplan.js';
/* The Standards page's own readings (buildWorld({standards:true})). It sits on
   the same shelf as precedent.js and payterms.js — no view, no store, no route
   — and asks the playbook, the memory and the payment reading through `typeof`,
   so the option brings all four rather than letting the file exercise its own
   absent-function fallbacks. STD_MIN_ROUNDS is read AT LOAD off PRECEDENT_MIN,
   so precedent.js goes first; that is js/app.js's order too. */
const STANDARDS = 'js/standards.js';
/* Auto-triage (buildWorld({triage:true})). It PRESSES the product's own four
   readings rather than carrying any of its own, so the option brings all three
   files those readings live in — a stage without them would exercise this
   module's `typeof` fallbacks and prove nothing about the product. The
   obligations model goes under the playbook, which is js/app.js's order. */
/* js/metadata.js — META_FIELDS and the option-label table (buildWorld({metadata:true})).
   Opt-in and loaded last: it declares no dependency of its own (its labels are
   getters, resolved at call time through i18t) and publishes only its own
   names, so a world that asks for it is byte-identical bar those names. The
   Overview's own field cells read META_FIELDS through window, so a stage
   without it draws the four fields that have a home of their own and nothing
   else — which is right, and is why this is not simply in MODULES. */
/* js/participants.js — who is on this contract (buildWorld({participants:true})).
   A pure model plus a pure builder: no route, no server field, and every
   reading it borrows is asked through window with a guard, so a world that
   loads it and names nobody is byte-identical. */
const PARTICIPANTS = 'js/participants.js';
const METADATA = 'js/metadata.js';
const TRIAGE = 'js/triage.js';
/* The open blanks of a drafted contract (buildWorld({blanks:true})). A reading
   with no view, no route and no store, on the shelf js/precedent.js sits on —
   but it walks `docBody(c)`, so a stage that wants real blanks needs the
   contract view under it and one without gets this module's documented empty
   answer rather than a throw. The triage option brings it because the fill
   step is one of the readings; js/templates.js goes under it for the same
   reason builtinTemplateFields does. */
const BLANKS = 'js/blanks.js';
/* The blanks in a document somebody SENT us (it rides the same `blanks`
   option). Its own file for the reason js/blanks.js's own note gives, and it
   loads AFTER that one because contractHasBlanks asks uploadBlanksLive through
   `window` — the order js/app.js uses too. It reads the STORED wording rather
   than the page, so a stage with no contract view still answers. */
const UPLOAD_BLANKS = 'js/uploadblanks.js';
/* The overnight desk (buildWorld({desk:true})). A READING with no view, on the
   shelf js/precedent.js and js/payterms.js sit on — but it reads three of the
   product's own predicates through `typeof` (renewalWindow, obligationIsTheirs,
   triageOf), so a stage without those files would exercise its fallbacks and
   prove nothing about the product. The option brings all three, in js/app.js's
   own order: the obligations model, then triage, then the desk. */
const DESKNIGHT = 'js/desknight.js';
/* Copilot's work — the agents (buildWorld({agents:true})). A reading over
   the product's own readings: the negotiation's needs-you list and the redline
   co-pilot's plan, the overnight desk, auto-triage, the renewal decision and
   the import record. It asks every one of them through `typeof`, so the option
   loads ONLY the page and the caller names the floors it stands on
   (negotiationView, copilotRead, desk) — a stage without them gets the page's
   honest "nothing waiting" rather than a throw. Loaded LAST, js/app.js's own
   order: the page reads everything and nothing reads the page. */
const AGENTS_VIEW = 'js/views/agents.js';
/* Obligations and renewal decisions (buildWorld({obligations:true})). */
const OBLIGATIONS = 'js/obligations.js';
const SIGNCHECK = 'js/signcheck.js';
/* The built-in papers and what each of them promises (build plan phase 7).
   It defines FOLDERS and TEMPLATES, which other modules read, so it goes on
   the FRONT of the list rather than the end. */
const TEMPLATES_FILE = 'js/templates.js';
/* The writer that consumes what the table above DECLARES: applyTemplateValues
   turns a template's field descriptors into c.fields and c.metadata. Its own
   option, pushed only when asked, so no existing stage changes shape. */
const TEMPLATE_FIELDS_FILE = 'js/templatefields.js';
/* The text hasher the signing door's two "has the wording moved" questions
   share with the obligations scan. Without it both answer null — "we do not
   know" — which is the honest fallback and not what these tests are about. */
const DEDUPE = 'js/dedupe.js';
/* Payment terms turned into a number of days (buildWorld({payterms:true})).
   A reading with no view, like js/precedent.js: it annotates a contract and
   touches nothing, so a stage without it behaves exactly as every test
   written before it asserts. It asks js/playbook.js for the standard through
   `typeof` and answers with its own documented default where that file is
   absent, so it loads cleanly on its own. */
const PAYTERMS = 'js/payterms.js';
/* The Insights page (buildWorld({intelView:true})). Loaded on request like the
   other views. It needs js/obligations.js under it — the obligations report is
   a READING of that model and borrows every one of its predicates rather than
   keeping a second copy — so the option pulls both in, obligations first, the
   order js/app.js uses. */
const INTEL_VIEW = 'js/views/intelligence.js';

/* The element ids the render paths write into. Present so a render call lands
   somewhere readable rather than silently doing nothing. */
const HOST_IDS = ['content', 'modal-root', 'print-root', 'share-root', 'app-shell',
  'versions-section', 'nego-section', 'audit-section', 'shares-section', 'doc-scroll',
  'nego-tab', 'family-section'];

function buildWorld(opts = {}) {
  /* A REAL ORIGIN, so localStorage works. Without a url jsdom serves the
     document from an opaque origin and every localStorage access throws — which
     the product survives (every one of them is wrapped, because a no-login
     portal origin can throw for real) but which means anything REMEMBERED per
     browser could not be exercised here at all: the pane layout, and now which
     discussion threads this reader has already opened. */
  const dom = new JSDOM(
    `<!doctype html><html><body>${HOST_IDS.map(id => `<div id="${id}"></div>`).join('')}</body></html>`,
    { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://hati.test/' });
  const win = dom.window;

  /* Platform pieces the modules reach for that jsdom does not carry. The .docx
     reader inflates with the platform's own DecompressionStream; Node has it. */
  win.DecompressionStream = globalThis.DecompressionStream;
  win.CompressionStream = globalThis.CompressionStream;
  win.Response = globalThis.Response;
  win.Blob = globalThis.Blob;
  /* A real WebCrypto, because js/core.js's sha256() falls back to a weak
     32-bit substitute when crypto.subtle is missing — and a stage that ran the
     hash chain on the substitute would be testing the fallback rather than the
     product. */
  // jsdom defines window.crypto as a read-only accessor, so it is REDEFINED
  // rather than assigned; a plain assignment silently does nothing and the
  // modules then run on core.js's weak fallback digest.
  Object.defineProperty(win, 'crypto', { value: globalThis.crypto, configurable: true, writable: true });
  win.TextEncoder = globalThis.TextEncoder;
  win.TextDecoder = globalThis.TextDecoder;
  win.Uint8Array = globalThis.Uint8Array;
  win.DataView = globalThis.DataView;
  win.ArrayBuffer = globalThis.ArrayBuffer;
  win.console = console;
  win.setTimeout = (fn) => { try { fn(); } catch (_) {} return 0; };   // run deferred UI work at once
  win.clearTimeout = () => {};
  /* An interval never fires — the same gap portalworld.js documents at length.
     setTimeout was stubbed here and setInterval was not, so js/core.js's own
     pollers (refreshShareOverview and refreshWaitingQuestions on 60s,
     refreshAiUsage on 30s, and schedulePolling's _pollTimer) armed real jsdom
     timers in every world this harness builds. Nothing asserts on a poll
     arriving by itself; the tests that care call the refresh directly. */
  win.setInterval = () => 0;
  win.clearInterval = () => {};
  if (!win.URL.createObjectURL) win.URL.createObjectURL = () => 'blob:stub';
  if (!win.URL.revokeObjectURL) win.URL.revokeObjectURL = () => {};

  /* ---------- the recorders: what the test reads back ---------- */
  const log = {
    audit: [],       // every logAudit(...) the product made
    toasts: [],      // every message shown to the user
    saves: 0,        // persist() calls
    renders: 0,      // renderWorkspace() calls
    downloads: [],   // every file the product handed to the browser
    modals: [],      // every modal opened, with its html
    api: [],         // every server call
  };

  /* ---------- the application shell ---------- */
  const user = opts.user || { id: 'u_wanjiru', name: 'Wanjiru Kamau', role: 'legal', email: 'wanjiru@company.co.ke' };

  const shell = {
    // identity + permissions
    currentUser: () => user,
    canEdit: () => (opts.canEdit === undefined ? true : !!opts.canEdit),
    isAdmin: () => user.role === 'admin',
    API_MODE: () => (opts.apiMode === undefined ? true : !!opts.apiMode),
    /* The Redline bench's live poll must never run on this stage: its
       interval is a real Node timer, and one un-cleared poll keeps the test
       process alive forever. The view checks this flag before starting. */
    RL_LIVE_POLL: false,
    FIRST_PARTY: opts.org || 'Wanjiru Catering Ltd',
    PORTAL_MODE: false,

    // time + formatting
    nowISO: () => new Date().toISOString(),
    todayStr: () => new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    fmtDT: iso => String(iso || ''),
    esc: s => String(s == null ? '' : s).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch])),
    icon: () => '<svg></svg>',
    /* Minting a contract id — js/core.js's own counter, which nothing on this
       stage had needed until a module here started CREATING contracts (see
       createAmendment in js/family.js). Same shape as the real one so the ids a
       test reads back look like the product's. */
    uid: 900,
    nextId: () => 'MK-' + (++win.uid),

    // the audit trail: a RECORDER. The product decides the actor and the
    // wording; these assertions are about exactly that decision. The optional
    // structured `data` (X3 — first used by renumbering) travels through
    // exactly as js/core.js carries it, so its shape is assertable here.
    logAudit(c, action, detail, actor, data) {
      c.audit = c.audit || [];
      const entry = { at: shell.nowISO(), user: actor || user.name, action, detail,
        ...(data ? { data } : {}) };
      c.audit.push(entry);
      log.audit.push({ id: c.id, ...entry });
    },

    // storage + rendering
    persist(c) { log.saves++; if (c) c._persisted = (c._persisted || 0) + 1; },
    saveContract(c) { log.saves++; },
    renderWorkspace() { log.renders++; },
    renderVersionsSection() {},
    renderNegotiationSection() {},
    renderAuditSection() {},
    renderSharesSection() {},
    refreshShareOverview() {},
    toast(msg, kind) { log.toasts.push({ msg: String(msg), kind: kind || 'ok' }); },
    setView() {},
    runScan() {},

    // hashing — the real thing, so seals in the scenarios are real digests
    async sha256(str) {
      return crypto.createHash('sha256').update(String(str)).digest('hex');
    },

    // document helpers the modules borrow from core.js / views/contract.js
    isUpload: c => !!(c && c.source === 'upload'),
    isExternallyExecuted: c => !!c && (c.hash === 'MIGRATED'
      || !!(c.migration && c.migration.executedOutside)
      || !!(c.execution && c.execution.offPlatform)),
    fval: id => { const el = win.document.getElementById(id); return el ? (el.value || '') : ''; },
    normText: html => {
      const d = win.document.createElement('div');
      d.innerHTML = html || '';
      return (d.textContent || '').replace(/\s+/g, ' ').trim();
    },
    uploadMax: () => 25 * 1024 * 1024,
    uploadTooBigMsg: f => `“${f.name}” is too large.`,
    dataUrlBytes: durl => {
      const b64 = String(durl || '').split(',')[1] || '';
      return new Uint8Array(Buffer.from(b64, 'base64'));
    },
    detectWordFile: (dataUrl, mime, fileName) => {
      const bytes = shell.dataUrlBytes(dataUrl);
      if (bytes[0] === 0xd0 && bytes[1] === 0xcf) return 'doc';
      if (bytes[0] === 0x50 && bytes[1] === 0x4b) return 'docx';
      if (/\.docx$/i.test(fileName || '')) return 'docx';
      if (/\.doc$/i.test(fileName || '')) return 'doc';
      return null;
    },
    async extractWordText(dataUrl) {
      return win.docxExtract(shell.dataUrlBytes(dataUrl));
    },
    trackedNote: t => (t && (t.ins || t.del))
      ? `Word tracked changes found: ${t.ins} insertion${t.ins === 1 ? '' : 's'}, ${t.del} deletion${t.del === 1 ? '' : 's'} — read as accepted`
      : '',
    // a drafted contract with no working text yet renders from its template;
    // the scenarios always carry redlineText or an upload, so this is the floor
    freezeContractHtml: c => `<div data-anchor="redline">${shell.esc(c.redlineText || '')}</div>`,
    docBody: c => `<div>${shell.esc(c.redlineText || '')}</div>`,

    /* Modal plumbing. The html is REALLY written into #modal-root, because the
       product wires its buttons straight afterwards with
       getElementById(...).addEventListener — a modal that only recorded its
       markup would make every one of those a null dereference. */
    openModal(html, o) {
      log.modals.push({ html: String(html), opts: o || {} });
      const root = win.document.getElementById('modal-root');
      root.innerHTML = String(html);
      return root;
    },
    closeModal() { win.document.getElementById('modal-root').innerHTML = ''; },
    confirmDialog: async () => true,
    promptDialog: async () => null,

    // the fetch layer: an in-memory server double
    async api(pathname, method, body) {
      log.api.push({ pathname, method: method || 'GET', body });
      return shell._server(pathname, method || 'GET', body);
    },
    _server(pathname, method, body) {
      const files = shell._files;
      if (pathname === 'files' && method === 'POST') {
        const id = 'f_' + (++shell._fileSeq);
        files.set(id, { id, name: body.name, mime: body.mime, dataUrl: body.dataUrl });
        return { id };
      }
      const mf = /^files\/(.+)$/.exec(pathname);
      if (mf && method === 'GET') {
        const f = files.get(mf[1]);
        if (!f) { const e = new Error('not found'); e.status = 404; throw e; }
        return f;
      }
      return {};
    },
    _files: new Map(),
    _fileSeq: 0,
  };

  Object.assign(win, shell);
  win.window = win;

  /* Capture every file handed to the browser. Installed AFTER the modules load
     (below), because wordflow.js declares wordTriggerDownload itself and a
     declaration overwrites anything assigned beforehand. */
  const installDownloadRecorder = () => {
    win.wordTriggerDownload = (dataUrl, fileName, mime) => {
      const b64 = String(dataUrl || '').split(',')[1] || '';
      log.downloads.push({ fileName, mime, bytes: new Uint8Array(Buffer.from(b64, 'base64')) });
    };
  };

  /* ---------- evaluate the real modules into the window ---------- */
  const ctx = dom.getInternalVMContext();
  const loaded = [];
  const files = [...MODULES];
  /* The page-maker comes with either view that draws a contract: the room's
     Document and Signing tabs and the Negotiate page's paper. It publishes
     through window and every caller asks for it through window with a guard,
     so a stage without it draws the one long sheet it always drew. */
  if ((opts.negotiationView || opts.contractView) && !files.includes(PAGES)) files.push(PAGES);
  if (opts.negotiationView) files.push(...NEGOTIATION_VIEW);
  /* js/views/handover.js rides with the contract view: the Signing tab of a
     file THEY sign is drawn there, and contract.js reaches it through window. */
  if (opts.contractView) files.push(CONTRACT_VIEW, HANDOVER_VIEW);
  if (opts.metadata && !files.includes(METADATA)) files.push(METADATA);
  if (opts.participants && !files.includes(PARTICIPANTS)) files.push(PARTICIPANTS);
  if (opts.ocr) files.push(OCR);
  if (opts.playbook) files.push(PLAYBOOK);
  /* The ladder brings precedent under it — it borrows PRECEDENT_TOPICS for
     the figure a clause is argued in, and a stage without that file would
     exercise this module's own typeof fallback and prove nothing. */
  if (opts.ladder){ if (!files.includes(PRECEDENT)) files.push(PRECEDENT); files.push(LADDER); }
  /* js/risks.js — the risk scan's list in the Redlines card
     (buildWorld({risks:true})). Every reading it borrows is asked through
     window with a guard, so a stage without it draws exactly what it drew. */
  if (opts.risks && !files.includes('js/risks.js')) files.push('js/risks.js');
  if (opts.runway && !files.includes(RUNWAY)) files.push(RUNWAY);
  if (opts.homeView){ if (!files.includes(RUNWAY)) files.push(RUNWAY); files.push(HOME_VIEW); }
  /* The family model and the obligations record (buildWorld({family:true}) /
     ({obligations:true})). Loaded on request like the views: both sit beside the
     change model rather than under it — they annotate a contract and never
     touch its wording — so a stage without them behaves exactly as every test
     written before they existed asserts. family.js loads FIRST because
     obligations.js reads effectiveExpiry through `window` and answers correctly
     when it is absent, which is the order js/app.js uses too. */
  if (opts.templates) files.unshift(TEMPLATES_FILE);
  if (opts.templateFields) files.push(TEMPLATE_FIELDS_FILE);
  if (opts.blanks) files.push(BLANKS, UPLOAD_BLANKS);
  if (opts.family) files.push(FAMILY);
  if (opts.obligations) files.push(OBLIGATIONS);
  /* js/intakelanes.js first (4 Oct 2026): the lane rule and the two patterns
     the queue reads are shared with the server's sweep and published there. */
  if (opts.intakeView) files.push('js/intakelanes.js', INTAKE_VIEW);
  /* the Handbook (buildWorld({handbookView:true})): the book's chapters and its page, loaded on request (f1184) */
  if (opts.handbookView) files.push('js/handbook.js', 'js/views/handbook.js');
  if (opts.notice){
    /* THE SAME BARE READING THE DESK OPTION HAS TO STAND IN FOR: renewalWindow
       calls daysUntil, which is declared in a VIEW file, so on a stage without
       that view it throws rather than falling back — and the letter would
       refuse every contract with "not in force", which is a green run against
       a product that never reached its own reading. The desk's own stub, CEIL
       and all, for the reason recorded there. */
    Object.assign(win, {
      state: win.state || { contracts: [], settings: {} },
      daysUntil: win.daysUntil || (d => { const t = Date.parse(d + 'T00:00:00'); return isNaN(t) ? 0 : Math.ceil((t - Date.now()) / 86400000); }),
    });
    /* A MODULE RUN TWICE IN ONE CONTEXT REDECLARES ITS OWN CONSTANTS AND
       THROWS — the guard every option on this list already uses. The desk and
       the triage options bring the obligations record too, so this one asks
       for it only where nobody else has. */
    if (!opts.obligations && !opts.desk && !opts.triage) files.push(OBLIGATIONS);
    files.push(NOTICE);
  }
  if (opts.cohort){
    if (!opts.family) files.push(FAMILY);
    if (!opts.obligations) files.push(OBLIGATIONS);
    files.push(COHORT);
  }
  /* THE SIGNING DOOR'S OWN READING (buildWorld({signcheck:true}), 13 Sep 2026).
     It reads the playbook, the obligations and the record, and every one of
     them through `window` with a guard — so it answers a smaller truth on a
     stage without them rather than throwing. The two it most needs are brought
     along unless the caller has already asked for them by name, which is the
     same guard the standards read uses two blocks down. */
  if (opts.signcheck) {
    if (!opts.playbook && !opts.copilotRead && !opts.standards) files.push(PLAYBOOK);
    if (!opts.obligations) files.push(OBLIGATIONS);
    if (!files.includes(DEDUPE)) files.push(DEDUPE);
    /* The wall's own reading (4 Oct 2026): signcheck.js borrows its date walk
       and its acceptance question, as js/app.js loads them. */
    files.push('js/signgate.js');
    files.push(SIGNCHECK);
  }
  /* The guard is the one this file already uses for intelView and obligations:
     asking for the read brings the playbook it measures against, unless the
     caller has asked for it by name — a module run twice in one context
     redeclares its own constants and throws. */
  if (opts.copilotRead && !opts.playbook) files.push(PLAYBOOK);
  if (opts.standards) {
    /* The same two stand-ins the read needs, and for the same reason: playbook()
       reads `state` bare and playbookKeyFor opens by calling cKind, so without
       either every lookup throws into a swallowed try and the page reads as a
       workspace with no standards at all. */
    Object.assign(win, {
      state: win.state || { contracts: [], settings: {} },
      cKind: win.cKind || (() => 'Contract'),
    });
    if (!opts.playbook && !opts.copilotRead) files.push(PLAYBOOK);
    if (!opts.copilotRead) files.push(PRECEDENT);
    if (!opts.payterms && !opts.homeView && !opts.intelView && !opts.registerView)
      files.push(PAYTERMS);
    files.push(STANDARDS);
  }
  if (opts.triage) {
    /* ---- TWO OF THE FOUR READINGS LIVE IN js/ai.js, WHICH THIS WORLD CANNOT
       LOAD (it wires the page at load and throws without one), so they are
       stood in for — and the stand-ins can FAIL THE WAY THE REAL ONES FAIL.
       `win._ai` scripts them per test: an answer, an {error} the quiet contract
       returns, or a throw. A stand-in kinder than the thing it replaces turns
       its test into a description, and this file has paid that lesson twice.
       THE OTHER TWO ARE THE REAL FUNCTIONS: runPlaybookReview and
       extractObligations both fall back to their own heuristics off-line, so
       the playbook and obligation steps run the product's own code here. */
    win._ai = { scan: { findings: [] }, brief: { summary: 'A short brief.' } };
    win.runScan = c => {
      if (win._ai.scanThrows) throw new Error('scan failed');
      c.scan = { at: 'now', lang: 'en', findings: (win._ai.scan && win._ai.scan.findings) || [], dismissed: [] };
    };
    win.openFindings = c => ((c.scan && c.scan.findings) || [])
      .filter(f => !((c.scan && c.scan.dismissed) || []).includes(f.id));
    /* IT LANDS THE BRIEF ON THE CONTRACT, exactly as the real one does
       (`c._brief=r.brief`) — and that is not a detail: the strip's own tile
       reads the brief itself and falls back to the note only where there is
       nothing to look at, so a stand-in that answered without landing it made
       every stage here look like a contract whose brief was never kept. A
       stand-in kinder — or here, thinner — than the thing it replaces turns
       its test into a description, which is the note directly above. */
    win.runContractBrief = async (c) => {
      if (win._ai.briefThrows) throw new Error('brief failed');
      const r = win._ai.brief;
      if (c && r && !r.error) c._brief = r;
      return r;
    };
    /* ---- AND THE FIFTH READING'S STAND-IN (17 Sep 2026) ----
       runFillBlanks lives in js/ai.js, which this world cannot load, so it is
       stood in for — and the stand-in RUNS THE PRODUCT'S OWN deterministic
       half (fillBlanksFromRecord, in js/blanks.js, which this option loads)
       rather than answering out of thin air. What it stands in for is the one
       thing that is genuinely absent here: the route. `win._ai.fill` scripts
       what the model would have added and `win._ai.fillThrows` makes it fail
       the way the real one fails. A stand-in kinder than the thing it replaces
       turns its test into a description, and this file has paid that lesson
       three times now. */
    win.runFillBlanks = async (c) => {
      if (win._ai.fillThrows) throw new Error('fill failed');
      const rec = win.fillBlanksFromRecord ? win.fillBlanksFromRecord(c, { hold: true }) : { filled: [], left: [] };
      const extra = (win._ai.fill && Array.isArray(win._ai.fill.fields)) ? win._ai.fill.fields : [];
      const filled = rec.filled.slice();
      const open = new Map((rec.left || []).map(b => [b.key, b]));
      for (const f of extra) {
        const b = open.get(f.key);
        if (!b || !win.contractBlankSet) continue;
        if (win.contractBlankSet(c, b.key, String(f.value || ''), { quiet: true, hold: true })) {
          filled.push({ key: b.key, label: b.label, why: 'copilot' });
          open.delete(b.key);
        }
      }
      return { filled, left: [...open.values()] };
    };
    /* The same two stand-ins the standards stage needs, for the same reason:
       playbook() reads `state` bare and playbookKeyFor opens by calling cKind,
       so without either every lookup throws into a swallowed try and the
       playbook step reports "no standard" on a stage that never reached one. */
    Object.assign(win, {
      state: win.state || { contracts: [], settings: {} },
      cKind: win.cKind || (() => 'Contract'),
    });
    if (!opts.playbook && !opts.copilotRead && !opts.standards) files.push(PLAYBOOK);
    if (!opts.obligations) files.push(OBLIGATIONS);
    /* The fill step is one of the readings, so the module it presses rides the
       same option — a stage without it would exercise triage's own `typeof`
       fallback and prove nothing about the product. */
    if (!opts.blanks) files.push(BLANKS, UPLOAD_BLANKS);
    files.push(TRIAGE);
  }
  if (opts.desk) {
    /* The three readings the desk asks for, then the desk. deskItems() called
       with no list reads state.contracts — the caller's own already-scoped
       bootstrap — so the stage carries one, the same stand-in the triage
       option provides and for the same reason. */
    /* AND THE ONE THING js/obligations.js READS BARE. `obState` and
       `renewalWindow` both call daysUntil, which is declared in
       js/views/intelligence.js — a VIEW file — so on any stage without that
       view they throw rather than falling back. The register option stubs it
       for the same reason; loading a whole view to reach one date helper would
       be the heavier answer.

       IT IS THE PRODUCT'S OWN ARITHMETIC, Math.ceil, and that is not a detail:
       the real daysUntil CEILS, so a date due TODAY answers 0 and is not yet
       overdue. Stubbed with Math.round it answers -1 from midday onward, an
       obligation due this morning reads as a day late, and a test about that
       boundary would be describing the stub rather than the product. (The
       register option's own stub still rounds — noticed, not fixed.) */
    Object.assign(win, {
      state: win.state || { contracts: [], settings: {} },
      daysUntil: win.daysUntil || (d => { const t = Date.parse(d + 'T00:00:00'); return isNaN(t) ? 0 : Math.ceil((t - Date.now()) / 86400000); }),
    });
    if (!opts.obligations && !opts.triage) files.push(OBLIGATIONS);
    if (!opts.triage) files.push(TRIAGE);
    files.push(DESKNIGHT);
  }
  if (opts.copilotRead) {
    /* ---- AND THE STAGE MUST ANSWER cKind, OR THE FILE PROVES NOTHING ----
       playbookKeyFor opens by calling it, so a stage without it THROWS on
       every playbook lookup, rlpRangeFor swallows that in its own try, and
       the engine falls safely to "there is nothing to measure" — a green run
       against a product that never reached its own judgement. f223 recorded
       this trap in its own words and this is the same one.
       THE PLAINEST ANSWER ON PURPOSE, the same one the register's stand-in
       gives: the playbook key is then resolved from the contract's FOLDER,
       which is a real route through the real function, rather than from
       anything the harness was clever enough to invent. A stub kinder than
       the thing it stands in for turns its test into a description. */
    /* AND A `state` TO READ THE PLAYBOOK OUT OF, for the same reason and with
       the same consequence: playbook() reads it BARE (core.js declares it as a
       const, so there is no window.state to guard on), this world creates none,
       and without one resolvePlaybook throws into the same swallowed try. A
       caller that sets its own still wins — this runs at build time, before
       any test touches it. */
    Object.assign(win, {
      state: win.state || { contracts: [], settings: {} },
      cKind: win.cKind || (() => 'Contract'),
    });
    files.push(PRECEDENT, REDLINE_PLAN);
  }
  /* Home, Insights and the register all ask this reading -- Home for the tile,
     Insights for the tab, the register for its payment terms filter -- so a
     stage drawing any of them without it would exercise this module's own
     absent-function fallbacks rather than the product. Same reason intelView
     pulls obligations in below. */
  if (opts.payterms || opts.homeView || opts.intelView || opts.registerView) files.push(PAYTERMS);
  /* the register's Our standards column reads the one row reading (stdRowWordsHtml, 27 Oct 2026) */
  if (opts.registerView) files.push('js/standards.js');
  /* Insights sits on the obligations model, so asking for the view brings it
     even where the caller did not ask for it by name — a stage that drew the
     report without it would exercise this module's own absent-function
     fallbacks rather than the product. */
  if (opts.intelView && !opts.obligations) files.push(OBLIGATIONS);
  if (opts.intelView) files.push(INTEL_VIEW);
  /* The register draws against the whole application shell — value streams,
     status chips, share marks, the money formatter. This stage has the change
     model, not that shell, so the pieces it reaches for are stood in for here
     exactly as renderWorkspace and friends already are. The LOGIC under test —
     which rows the filters resolve to, how they are grouped, what a row says —
     is the real one; only the chrome around it is a stand-in. */
  if (opts.registerView) {
    const F = { proc:{id:'proc',name:'Procurement',ic:'folder',color:'#4a7'},
      sales:{id:'sales',name:'Sales',ic:'folder',color:'#47a'} };
    Object.assign(win, {
      FOLDERS: win.FOLDERS || F,
      folderColor: win.folderColor || (c => (F[(c && c.folder) || c] || {}).color || '#999'),
      folderContracts: win.folderContracts || (id => (win.state.contracts || []).filter(c => c.folder === id)),
      folderLegendHtml: win.folderLegendHtml || (() => ''),
      shareLinkCell: win.shareLinkCell || (() => ''),
      questionDot: win.questionDot || (() => ''),
      statusChip: win.statusChip || (c => `<span class="chip">${(c && c.status) || c}</span>`),
      contractStatusChip: win.contractStatusChip || (c => `<span class="chip">${c.status}</span>`),
      /* the stage's one reading (js/core.js contractStatusMeta): its word and its tone, for the row's mark
         and the stage in its grey line (the list language, 27 Oct 2026) */
      contractStatusMeta: win.contractStatusMeta || (c => { const st = (c && c.status) || 'Draft';
        const t = st === 'Signed' ? 'green' : st === 'Declined' ? 'ruby' : st === 'Draft' ? 'gray' : 'amber';
        return { label: st, dot: `var(--st-${t}-dot)`, tx: `var(--st-${t}-fg)` }; }),
      statusLabel: win.statusLabel || (s2 => String(s2 || '')),
      familyCounts: win.familyCounts || (cs => ({ agreements: cs.length, documents: cs.length, amendments: 0 })),
      agreementsIn: win.agreementsIn || (cs => cs),
      contractRisk: win.contractRisk || (() => 0),
      canViewValues: win.canViewValues || (() => true),
      userFolderAccess: win.userFolderAccess || (() => '*'),
      icon: win.icon || (() => ''),
      cIcon: win.cIcon || (() => 'file'),
      cKind: win.cKind || (() => 'Contract'),
      cParty: win.cParty || (c => (c && c.counterparty) || ''),
      isUpload: win.isUpload || (() => false),
      openFindings: win.openFindings || (() => []),
      RELATION_LABEL: win.RELATION_LABEL || {},
      META_FIELDS: win.META_FIELDS || [],
      metaOptLabel: win.metaOptLabel || (k => k),
      csvValueCell: win.csvValueCell || (c => c.value || ''),
      setActiveNav: win.setActiveNav || (() => {}),
      wireOpens: win.wireOpens || (() => {}),
      selectContract: win.selectContract || (() => {}),
      openWorkspace: win.openWorkspace || (() => {}),
      STREAM_SHORT: win.STREAM_SHORT || {},
      effectiveExpiry: win.effectiveExpiry || (c => (c && c.expiry) || ''),
      expirySource: win.expirySource || (() => null),
      /* CEILED, AS THE PRODUCT'S OWN daysUntil IS (js/views/intelligence.js) —
         this stand-in ROUNDED, so late in the evening a date 30 days out read
         29 here and 30 in the product (the owner's list, 27 Sep 2026, T8). */
      daysUntil: win.daysUntil || (d => { const t = Date.parse(d + 'T00:00:00'); return isNaN(t) ? 0 : Math.ceil((t - Date.now()) / 86400000); }),
      isMonetary: win.isMonetary || (() => true),
      fmtMoneyShort: win.fmtMoneyShort || (v => 'KES ' + Number(v || 0).toLocaleString('en')),
      contractExpired: win.contractExpired || (() => false),
      renewalDecisionDate: win.renewalDecisionDate || (() => null),
      obState: win.obState || (() => 'open'),
    });
    files.push(LISTHEAD_VIEW);
    files.push(INSPECTOR_VIEW);
    files.push(REGISTER_VIEW);
  }
  if (opts.agents) files.push(AGENTS_VIEW);
  /* JAMBO AS A TAB YOU FLIP TO (19 Oct 2026): the panels' one conversation
     record and trail builder are js/components.js's — its own region, before
     the views that register their backs with it (the rest of that file is the
     shell's, which this stage stands in for) */
  { const C = fs.readFileSync(path.join(ROOT, 'js/components.js'), 'utf8'); const i = C.indexOf('var _jt = ');
    if (i > 0) require('node:vm').runInContext(C.slice(i, C.indexOf('Object.assign(window,{JT_BACK', i)), ctx, { filename: 'js/components.js#jamboTalk' }); }
  for (const rel of files) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) continue;            // docxwrite.js arrives with fix 3
    runFileInContext(abs, ctx, rel);              // compiled once per process, see test/vmcache.js
    loaded.push(rel);
  }
  installDownloadRecorder();
  /* Re-install the shell functions the loaded modules DECLARE for themselves.
     js/views/contract.js declares renderWorkspace, renderSignButton,
     renderAuditSection and docBody; a declaration overwrites whatever was
     assigned before it, so the real renderWorkspace would run here and reach
     for the whole application (getContract, the view router, the DOM of a
     screen this stage does not have). The logic under test is still the real
     one — only the shell around it is stood in for. */
  for (const k of ['renderWorkspace', 'renderSignButton', 'renderAuditSection',
    'renderVersionsSection', 'renderNegotiationSection', 'renderSharesSection',
    'persist', 'toast', 'logAudit', 'docBody', 'freezeContractHtml', 'setView',
    'openModal', 'closeModal', 'isExternallyExecuted']) {
    if (shell[k]) win[k] = shell[k];
  }

  return { dom, win, log, user, shell, loaded,
    /* every audit entry recorded on this contract, newest last */
    auditOf: c => (c.audit || []).slice(),
    /* did any audit entry name `who` as the actor for an action matching re? */
    auditActor: (c, re) => (c.audit || []).filter(e => re.test(e.action + ' ' + e.detail)).map(e => e.user),
    toastText: () => log.toasts.map(t => t.msg).join(' | '),
    reset() { log.audit.length = 0; log.toasts.length = 0; log.downloads.length = 0; log.modals.length = 0; log.api.length = 0; log.saves = 0; log.renders = 0; },
  };
}

/* ---------- fixtures ---------- */

/* The agreement at the centre of both scenarios: Wanjiru's 12-month supply
   contract, drafted in HaTi from the Raw Material Supply template. Formatted
   (rich) because the formatting surviving the negotiation is itself a
   checklist line. */
const SUPPLY_RICH = [
  '<h1>RAW MATERIAL SUPPLY AGREEMENT</h1>',
  '<p>THIS AGREEMENT is made between <strong>Wanjiru Catering Ltd</strong> of Nairobi, Kenya ("the Supplier") and <strong>Nordkust Industri AB</strong> of Gothenburg, Sweden ("the Buyer").</p>',
  '<h2>1. TERM</h2>',
  '<ol><li>This Agreement runs for twelve (12) months from the Effective Date.</li>',
  '<li>Renewal shall be by written agreement of both parties.</li></ol>',
  '<h2>2. DELIVERY</h2>',
  '<ol start="3"><li>The Supplier shall deliver within fourteen (14) days of each purchase order.</li>',
  '<li>Delivery shall be DDP Gothenburg unless otherwise agreed in writing.</li></ol>',
  '<h2>3. PAYMENT</h2>',
  '<ol start="5"><li>Payment shall be made within thirty (30) days of a valid invoice.</li>',
  '<li>The annual contract value is KES 4,800,000.</li></ol>',
  '<h2>4. LIABILITY</h2>',
  '<ol start="7"><li>Liability under this Agreement is capped at the total sums paid in the preceding twelve months.</li></ol>',
  '<h2>5. GOVERNING LAW</h2>',
  '<ol start="8"><li>This Agreement is governed by the laws of Kenya.</li></ol>',
  '<p>SIGNED for and on behalf of the parties:</p>',
].join('');

function supplyContract(over = {}) {
  return {
    id: 'MK-SUP-1',
    name: '12-Month Raw Material Supply Agreement',
    counterparty: 'Nordkust Industri AB',
    folder: 'proc',
    template: 'RM',
    status: 'Under Review',
    value: 4800000,
    valueType: 'estimated',
    lastAction: '26 Jul 2026',
    fields: {},
    metadata: {},
    comments: [],
    audit: [],
    signatures: [],
    rounds: [],
    versions: [],
    compliance: { consent: false },
    redlineText: SUPPLY_RICH,
    format: 'rich',
    ...over,
  };
}

module.exports = { buildWorld, supplyContract, SUPPLY_RICH, MODULES, ROOT };
