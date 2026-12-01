/* ============================================================
   HOME FIRST (Young, 8 Oct 2026: "Yes to all decisions, build them")
   ============================================================
   The work stays on Home. Driven where the reader looks:
     1  an answer that names contracts leads with Read them on Paper, then
        Show on the Board; the Contracts page and Export are small links last
     2  Read them on Paper walks the set: "1 of 3", Next moves to the second
     3  the Paper's desk: Facts · Obligations · Signing · History · Deal, each
        drawn from the contract's own readings; Signing's Send stays grey
        while the list holds anything
     4  a reference in an answer opens that contract on Paper
     5  Review on Late promises opens that contract on Paper at Obligations,
        with the chase there
     6  where Copilot wrote the answer, the answer comes first and what the map
        did rides the hover ("How this was drawn")
   ============================================================ */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, putFixture, seedWorkspace, fixtureContract, FOLDER_A } = require('../helpers');

const OUT = process.env.HATI_SHOT_DIR || path.join(__dirname, 'shots', 'home-first');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

let pass = 0, fail = 0;
const ok = (name, good, detail) => {
  good ? pass++ : fail++;
  console.log(`${good ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};
const iso = n => new Date(Date.now() + n * 864e5).toISOString();
const day = n => iso(n).slice(0, 10);
const DOC = '1. TERM\nThis Agreement runs for twelve (12) months.\n2. PAYMENT\nInvoices are payable within thirty (30) days.';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati();
  const W = await seedWorkspace(h, { contracts: [], approvalRules: [] });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errs = [];
  try {
    const me = (await W.admin.json('/api/bootstrap')).me;
    const owner = { id: me.id, name: me.name };
    const put = c => putFixture(h, W.admin, c);
    await put(Object.assign(fixtureContract('MK-HF1', 'Master Supply Agreement', 'Nordvane AB', FOLDER_A, 9000000, 'Under Review', DOC), { owner }));
    await put(Object.assign(fixtureContract('MK-HF2', 'Freight Services Agreement', 'Kabras Logistics', FOLDER_A, 7000000, 'Draft', DOC), { owner }));
    await put(Object.assign(fixtureContract('MK-HF3', 'Office Lease', 'Hill Plaza', FOLDER_A, 5000000, 'Draft', DOC), { owner }));
    const ob = fixtureContract('MK-HF4', 'Stock reporting', 'Savanna Foods Ltd', FOLDER_A, 900000, 'Signed', DOC);
    Object.assign(ob, { owner, hash: 'x', counterpartyEmail: 'ops@savanna.example',
      obligations: [{ id: 'o1', desc: 'Deliver the Q3 stock report', party: 'theirs', due: day(-5), status: 'open' }] });
    await put(ob);

    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    if (await page.$('#li-email')) {
      await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
    }
    await page.waitForFunction(() => window.state && Array.isArray(state.contracts) && state.contracts.length >= 4, null, { timeout: 15000 }).catch(() => {});
    await page.keyboard.press('Escape').catch(() => {});
    /* RE-POINTED 20 Oct 2026 (Chambers): the bar's language switch is gone; langSet is the one writer */
    await page.evaluate(() => { if (typeof langId === 'function' && langId() !== 'en') langSet('en'); });
    await page.evaluate(() => setView('dashboard'));
    await page.waitForSelector('[data-hb-face="board"]', { timeout: 10000 }).catch(() => {});
    await page.evaluate(f => { if (state.view === 'dashboard' && document.getElementById('hb-head')) hbSetFace(f); else { hbS().face = f; hbSave(); setView('dashboard'); } }, 'board');

    /* ===== 1. THE ANSWER OFFERS HOME FIRST ===== */
    await page.evaluate(() => intelAsk('Top 3 contracts by value'));
    await page.waitForSelector('#ig-dock [data-ig-paper-go]', { timeout: 8000 }).catch(() => {});
    /* RE-POINTED 10 Nov 2026 (the owner picked "The SAP way" for Jambo's panel): the answer's controls stand in ONE
       toolbar with three labelled rows — the Open row leads with the filled button, and the rest (Show on the
       Board, the Contracts page, Export) is under More, in the page but not on the panel until it is pressed. */
    const doors = await page.evaluate(() => {
      /* RE-POINTED 11 Nov 2026 (One Row): the doors stand on the answer's one row — the filled button on it,
         the rest under ⋯ */
      const row = document.querySelector('#ig-dock .igd-one');
      const lead = row ? [...row.children].filter(x => x.tagName === 'BUTTON') : [];
      const menu = row ? row.querySelector('.igd-more-menu') : null;
      return { btns: lead.map(b => b.textContent.trim() + (b.classList.contains('ui-btn-primary') ? '*' : '')),
        more: !!(row && row.querySelector('[data-ig-more]')),
        under: menu ? [...menu.querySelectorAll('button')].map(b => b.textContent.trim()) : [],
        menuShut: !!menu && !menu.classList.contains('is-open') };
    });
    /* the tab is called Workspace since 15 Oct 2026 (owner), so the door names it */
    ok('1a the row leads with Read all 3 in Workspace, filled, and ⋯ beside it (Paper was called Document 11 Oct 2026, Workspace 15 Oct)',
      doors.btns.join('|') === 'Read all 3 in Workspace*' && doors.more, JSON.stringify(doors));
    ok('1b Show on the Board, the Contracts page and Export are under ⋯, shut',
      doors.menuShut && ['Show on the Board', 'Contracts page', 'Export'].every(w => doors.under.some(x => x.includes(w))), JSON.stringify(doors.under));
    await page.screenshot({ path: path.join(OUT, '1-answer.png') });

    /* ===== 2. WALK THE SET ON PAPER ===== */
    await page.click('#ig-dock [data-ig-paper-go]');
    await page.waitForFunction(() => hbFace() === 'paper' && !!document.querySelector('#ig-strip .ig-walk'), null, { timeout: 8000 }).catch(() => {});
    const w1 = await page.evaluate(() => ({ face: hbFace(), id: intel.paper && intel.paper.id, walk: (document.querySelector('#ig-strip .ig-walk b') || {}).textContent }));
    ok('2a Read them on Paper opens the first on Home\'s Paper side, "1 of 3"', w1.face === 'paper' && w1.id === 'MK-HF1' && w1.walk === '1 of 3', JSON.stringify(w1));
    await page.click('#ig-strip [data-ig-walk="1"]');
    await page.waitForFunction(() => intel.paper && intel.paper.id === 'MK-HF2', null, { timeout: 8000 }).catch(() => {});
    const w2 = await page.evaluate(() => ({ id: intel.paper && intel.paper.id, walk: (document.querySelector('#ig-strip .ig-walk b') || {}).textContent }));
    ok('2b Next moves to the second, "2 of 3"', w2.id === 'MK-HF2' && w2.walk === '2 of 3', JSON.stringify(w2));

    /* ===== 3. THE PAPER'S DESK — HEADER ICONS (8 Oct 2026) ===== */
    await page.waitForSelector('#ig-dock [data-pd-tab="doc"]', { timeout: 5000 }).catch(() => {});
    const head = await page.evaluate(() => ({ title: /Intelligence panel/.test((document.querySelector('#ig-dock .igd-head') || {}).textContent || ''), desk: !!document.getElementById('ig-desk'),
      /* RE-POINTED 1 Dec 2026 (#1174, TABS NEVER SQUEEZE): a tab with no room waits in the row's More menu — still the
         row's, read in the order the row was drawn (data-tabs-i) */
      tabs: [...document.querySelectorAll('#ig-dock .igd-head [data-pd-tab]')].map((b, i) => [b, b.hasAttribute('data-tabs-i') ? Number(b.getAttribute('data-tabs-i')) : i])
        .sort((x, y) => x[1] - y[1]).map(x => x[0].getAttribute('data-pd-tab')),
      plan: !!(window.pdContract && pdContract() && typeof pd2PlanTabOn === 'function' && pd2PlanTabOn(getContract(pdContract().id) || pdContract())) }));
    /* RE-POINTED 10 Oct 2026 (owner: "delete signing tab"), and 11 Oct 2026
       ("delete the deal tab ... and also delete history"; Document is Clauses), and
       13 Oct 2026 ("delete the overview tab from document page") */
    /* RE-POINTED 21 Oct 2026 (owner picked "The Dossier", 20 Oct 2026: it reverses the Menu tab, folded into the Dossier's All acts; the first tab beside a paper is "Dossier"): */
    ok('3a0 the title row is the tabs: the Dossier then two; no Overview, Signing, Deal, History or Menu, no "Intelligence panel", no column beside the paper',
      /* RE-POINTED 23 Oct 2026 (Spine): Redlines after Clauses; Obligations left the row for its line under Sign */
      /* RE-POINTED 23 Nov 2026 (Dossier L+S step 2, PLAN THE READ): a Plan tab stands beside the Dossier while a plan
         stands or nothing is read (pd2PlanTabOn) — then the row is Dossier · Plan · Clauses · Redlines */
      !head.title && !head.desk && head.tabs.join(',') === (head.plan ? 'copilot,plan,doc,red' : 'copilot,doc,red'), JSON.stringify(head));
    const tabs = {};
    /* Redlines first, then Clauses, so the panel ends on a tab's body as it did (the face put away) */
    for (const t of ['red', 'doc']) {
      /* RE-POINTED 1 Dec 2026 (#1174): a folded tab is pressed as a person presses it — More, then its line in the menu */
      const b = await page.$(`#ig-dock [data-pd-tab="${t}"]`);
      const foldAt = await page.evaluate(k => { const x = document.querySelector(`#ig-dock .tabs-fold > [data-pd-tab="${k}"]`); return x ? [...x.parentNode.children].indexOf(x) : -1; }, t);
      if (foldAt >= 0){ await page.click('#ig-dock [data-tabs-more]'); await page.click(`#tabs-more-menu [data-tabs-pick="${foldAt}"]`); }
      else if (b) await b.click();
      await page.waitForSelector(`#ig-dock [data-pd-tab="${t}"].on`, { timeout: 3000 }).catch(() => {});
      /* Redlines is a face of the panel (no tab body): its words are the face's own (#pd-redface) — or, where the Negotiate door asks
         first (its walls, negoBlanksAsk), that question's; it is answered with Esc */
      if (t === 'red') await page.waitForFunction(() => (window.pdFaceNow && pdFaceNow() === 'red') || !!document.querySelector('#modal-root [role="dialog"]'), null, { timeout: 4000 }).catch(() => {});
      tabs[t] = await page.evaluate(k => ((k === 'red' ? (document.querySelector('#modal-root [role="dialog"]') || document.getElementById('pd-redface')) : document.getElementById('pd-body')) || {}).innerText || '', t);
      if (t === 'red' && await page.$('#modal-root [role="dialog"]')) await page.keyboard.press('Escape');
    }
    /* Redlines on a contract nobody may negotiate yet is grey with its reason (a dead button never wears a live one's clothes) */
    const redShut = await page.evaluate(() => { const b = document.querySelector('#ig-dock [data-pd-tab="red"]'); return b && b.getAttribute('aria-disabled') === 'true' ? (b.title || '') : ''; });
    if (redShut) tabs.red = redShut;
    ok('3a two contract tabs, each drawn (Redlines\' face, or its grey with the reason)', Object.values(tabs).every(x => x.trim().length > 5), JSON.stringify(Object.fromEntries(Object.entries(tabs).map(([k, v]) => [k, v.slice(0, 60)]))));
    /* LIFTED (Young, 8 Oct 2026: "yes to words under the symbols"): every symbol
       carries its word, whole — a word cut to "Docu…" is not a word */
    /* RE-POINTED 20 Oct 2026 (owner: "jambo keeps disappearing from the top of the panel", PR #372): the Jambo tab now always stands beside the four; they are counted without it, and it wears his face */
    /* RE-POINTED 1 Dec 2026 (#1174, TABS NEVER SQUEEZE): More is no tab, and a tab folded into it is still the row's —
       read in the order the row was drawn (data-tabs-i); a folded tab's word stands whole in More's menu */
    let sym = await page.evaluate(() => [...document.querySelectorAll('#ig-dock .igd-head .pd-tab:not([data-pd-talk]):not([data-tabs-more])')].map((b, i) => [b, b.hasAttribute('data-tabs-i') ? Number(b.getAttribute('data-tabs-i')) : i]).sort((x, y) => x[1] - y[1]).map(x => x[0]).map(b => { const w = b.querySelector('.pd-tab-w');
      return { k: b.getAttribute('data-pd-tab'), on: b.classList.contains('on'), txt: w ? w.textContent.trim() : '', whole: !!w && w.scrollWidth <= w.clientWidth + 1, glyph: b.querySelector('.pd-tab-g img.jambo-face') ? 'FACE' : ((b.querySelector('.pd-tab-g') || {}).textContent || ''), name: b.getAttribute('title') }; }));
    /* the artifact's symbols, exactly (owner, 10 Oct 2026); Jambo's tab wears his face (owner, 12 Oct 2026).
       RE-POINTED 19 Oct 2026: the first tab's word is "Overview" — the owner: "you land on the page and if
       you want to chat with jambo it takes you to a new jambo tab but you can go back to the landing side
       panel"; "Jambo" names only the conversation. The face stays its mark.
       RE-POINTED 19 Oct 2026 (owner: his face belongs on "its one tab that says Jambo"): Overview wears ▦. */
    /* RE-POINTED 23 Nov 2026 (Dossier L+S step 2): with the Plan tab standing, its mark ☷ and its word Plan sit second */
    const P = head.plan;
    /* RE-POINTED 24 Nov 2026 (owner: the Editor as a tab, as drawn): where the paper may be redlined the Dossier's fifth
       tab, Editor, stands last — its word whole, no lit; the four marks are asked of the tabs before it */
    const edTab = await page.evaluate(() => { const all = [...document.querySelectorAll('#ig-dock .igd-head .pd-tab:not([data-pd-talk]):not([data-tabs-more])')].map((b, i) => [b, b.hasAttribute('data-tabs-i') ? Number(b.getAttribute('data-tabs-i')) : i]).sort((x, y) => x[1] - y[1]).map(x => x[0]), b = document.querySelector('#ig-dock .igd-head [data-pd-ed-tab]'), w = b && b.querySelector('.pd-tab-w');
      return { drawn: !!b, last: !!b && all[all.length - 1] === b, txt: w ? w.textContent.trim() : '', whole: !!w && w.scrollWidth <= w.clientWidth + 1, on: !!b && b.classList.contains('on') }; });
    const symAll = sym.length; sym = sym.filter(s => s.k !== null);
    ok('3a2b the Editor tab, where drawn, stands last, its word whole, unlit', !edTab.drawn || (edTab.last && edTab.txt === 'Editor' && edTab.whole && !edTab.on && symAll === sym.length + 1), JSON.stringify(edTab));
    ok('3a2 symbols — the artifact\'s marks — each with its word under it, whole; one lit', sym.length === (P ? 4 : 3) && sym.map(s => s.glyph.replace('\uFE0E', '')).join('') === (P ? '\u25A6\u2637\u25A2\u21C4' : '\u25A6\u25A2\u21C4') && sym.map(s => s.txt).join('|') === (P ? 'Dossier|Plan|Clauses|Redlines' : 'Dossier|Clauses|Redlines') && sym.every(s => s.name && s.txt.length > 2 && s.whole) && sym.filter(s => s.on).length === 1, JSON.stringify(sym.map(s => s.glyph + ' ' + s.txt + (s.whole ? '' : ' (cut)'))));
    /* WHITE, UNDER THE GREETING ROW (owner, 10 Oct 2026; reverses Lifted) */
    /* RE-POINTED 17 Nov 2026 (the new look is the only look, #762): pressing Clauses plays THE READ quickly over the paper
       (pd2WalkWithRead), and while it walks the paper's strip steps aside (#ig-page.is-pd2-walk); a quick read closes itself
       at its end — the strip is measured once the read has ended (bounded; a read that never ends leaves the strip at 0) */
    await page.waitForFunction(() => !document.querySelector('#ig-page.is-pd2-walk'), null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(300);
    const white = await page.evaluate(() => { const d = document.getElementById('ig-dock');
      return { dock: getComputedStyle(d).backgroundColor, card: getComputedStyle(d, '::before').content, top: Math.round(d.getBoundingClientRect().top), bar: Math.round(document.getElementById('ig-strip').getBoundingClientRect().top),
        why: (s => ({ disp: getComputedStyle(s).display, h: Math.round(s.getBoundingClientRect().height), kids: s.children.length, hidden: s.hidden, cls: s.className, par: s.parentElement && (s.parentElement.id || s.parentElement.className), parDisp: s.parentElement && getComputedStyle(s.parentElement).display, page: (document.getElementById('ig-page') || {}).className }))(document.getElementById('ig-strip')) }; });
    ok('3a4 the panel is plain white, no lifted card, its top level with the contract strip', white.dock === 'rgb(255, 255, 255)' && (white.card === 'none' || white.card === 'normal') && white.top === white.bar, JSON.stringify(white));
    /* 3b "Overview carries the parties" RETIRED 13 Oct 2026: the Overview tab is
       gone from Home's panel (owner); the parties stay on the room's Overview */
    const noFacts = await page.evaluate(() => !document.querySelector('#ig-dock [data-pd-tab="facts"]'));
    ok('3b there is no Overview tab on Home\'s panel', noFacts, String(noFacts));
    /* THE DOCUMENT TAB IS THE CLAUSE LIST (owner, 10 Oct 2026) */
    await page.click('#ig-dock [data-pd-tab="doc"]');
    await page.waitForSelector('#pd-thread .doc-th-row', { timeout: 4000 }).catch(() => {});
    const doc = await page.evaluate(() => { const t = document.getElementById('pd-thread'); return { rows: t ? t.querySelectorAll('.doc-th-row').length : 0,
      beads: t ? t.querySelectorAll('.doc-th-bead').length : 0, close: !!(t && t.querySelector('[data-th-close]')), blanks: /still blank|Copies/.test((document.getElementById('pd-body') || {}).innerText || '') }; });
    ok('3c the Document tab is the clause list, its beads down the line; no ×, no blanks, no copies', doc.rows >= 2 && doc.beads === doc.rows && !doc.close && !doc.blanks, JSON.stringify(doc));
    const wide = await page.evaluate(() => ({ sheet: Math.round((document.querySelector('#ig-paper .pg-sheet') || { getBoundingClientRect: () => ({ width: 0 }) }).getBoundingClientRect().width),
      ws: !!document.querySelector('#ig-strip [data-ig-ws]'), ask: !!document.getElementById('igd-input'), base: Number(window.RL_ZOOM_BASE) || 0 }));
    /* RE-POINTED 25 Nov 2026 (owner: "100% is what 90% was" — RL_ZOOM_BASE 0.9, readout unchanged): at 100% the Home paper's
       720 is drawn at 720 × RL_ZOOM_BASE (648), to the pixel; the base must be the ruled 0.9 */
    /* RE-POINTED 22 Oct 2026 (owner: "all side panels need to have jambo entry field at the bottom"; was 12 Oct's "Copilot tab only"): the Clauses tab keeps the ask box */
    ok('3d the paper keeps its width (the Home paper\'s 720 drawn at 100% = 0.9, owner 8 Oct and 25 Nov 2026), "Open workspace" is gone from Home, the ask box on the Clauses tab too', wide.base === 0.9 && Math.abs(wide.sheet - Math.round(720 * wide.base)) <= 1 && !wide.ws && wide.ask, JSON.stringify(wide));
    /* ONE BAR (Young, 8 Oct 2026): the strip and the panel's symbols share one top, one
       bottom and one colour, side by side; the sheet starts 87px under the strip's top
       since 11 Oct 2026 (it was 56): the zoom's own 31px row stands above it, the
       owner's "inside the page area" (one-zoom-verify). It was (56px under
       the bar's top), so the wording did not move */
    const bar = await page.evaluate(() => { const R = e => e.getBoundingClientRect();
      const s = document.getElementById('ig-strip'), hd = document.querySelector('#ig-dock > .igd-head'), sh = document.querySelector('#ig-paper .pg-sheet');
      const a = R(s), b = R(hd); return { st: Math.round(a.top), sb: Math.round(a.bottom), ht: Math.round(b.top), hb: Math.round(b.bottom), gap: Math.round(b.left - a.right),
        same: getComputedStyle(s).backgroundColor === getComputedStyle(hd).backgroundColor, sheet: Math.round(R(sh).top - a.top), sheetTop: Math.round(R(sh).top),
        barH: Math.round(R(document.getElementById('top-header')).height) }; });
    /* RE-POINTED 23 Oct 2026 (THE LEGORA LOOK): the paper's half and Jambo's panel are two white cards
       floating 8px in, 12px apart (the drawing's gap), so the strip and the panel's head no longer touch;
       they still stand at ONE height, top and bottom. The wording has not moved: the sheet still starts
       87px under the bar (the card's 8px inset is taken back from the paper's own top padding). */
    ok('3f the strip and the symbols stand at one height, and the wording has not moved', bar.st === bar.ht && bar.sb === bar.hb && bar.gap >= 0 && bar.gap <= 12 && bar.sheetTop - bar.barH === 65, JSON.stringify(bar));
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): ONE WHITE SHEET, no floating cards — the paper's half lies
       edge to edge under the bar, so its wording starts 65px under the bar (was 87 with the card's inset); pinned there */
    await page.screenshot({ path: path.join(OUT, '3-desk.png') });
    await page.click('#ig-dock [data-pd-tab="copilot"]');
    ok('3e Copilot\'s symbol brings the conversation back', await page.evaluate(() => !!document.querySelector('#igd-feed:not([hidden])') && !document.getElementById('pd-body')));

    /* ===== 4. A REFERENCE IN AN ANSWER IS A DOOR ===== */
    await page.evaluate(() => { intel.history.push({ role: 'assistant', text: 'The lease, MK-HF3, ends first.' }); renderIntelDock(); });
    const ref = await page.$('#igd-feed .ig-ref-go[data-ig-open="MK-HF3"]');
    ok('4a the reference is drawn as a press', !!ref);
    if (ref) await ref.click();
    await page.waitForFunction(() => intel.paper && intel.paper.id === 'MK-HF3', null, { timeout: 8000 }).catch(() => {});
    const r = await page.evaluate(() => ({ id: intel.paper && intel.paper.id, walk: !!intel.walk }));
    ok('4b pressing it opens that contract on Paper, outside the walk', r.id === 'MK-HF3' && !r.walk, JSON.stringify(r));

    /* ===== 5. THE LATE PROMISE OPENS THE PAPER AT OBLIGATIONS =====
       RE-POINTED 22 Oct 2026 (Round A, the one desk): no per-agent Review row; the late promise is a row of the
       Board's Needs you card, its Look opens it in place, and its "Open the obligations" act lands on the paper */
    await page.evaluate(() => hbOpenAgent('late'));
    await page.waitForSelector('#hm-agents [data-nd-agent="late"] [data-hb-ag-look]', { timeout: 8000 }).catch(() => {});
    await page.evaluate(() => { const r = [...document.querySelectorAll('#hm-agents [data-nd-agent="late"]')].find(x => /MK-HF4/.test(x.getAttribute('data-hb-ag-item')));
      if (r && !r.classList.contains('is-look')) r.querySelector('[data-hb-ag-look]').click(); });
    await page.waitForSelector('#hm-agents .nd-br.is-look [data-ag-act="oblig"]', { timeout: 8000 }).catch(() => {});
    const late = await page.$('#hm-agents .nd-br.is-look [data-ag-act="oblig"]');
    ok('5a the late promise, opened, carries its door onto the obligations', !!late);
    /* press it by its selector, not a handle held across a repaint (10 Nov 2026: "not attached to the DOM" once on code
       it does not touch): the Board may draw the card again between finding the act and pressing it */
    if (late) await page.click('#hm-agents .nd-br.is-look [data-ag-act="oblig"]', { timeout: 8000 }).catch(() => {});
    /* the act's own door (agRunAct 'oblig' → agGo): the Obligations worklist, where the late promise is a row with its chase */
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): one contract's obligations asked for land on its paper's
       Obligations face (renderObligationsList → pd2ObGo; "the new look has no narrowed page"), the late promise among its rows */
    /* RE-POINTED 23 Nov 2026 (Duties ONE DOOR, "Duties, end to end"): the paper's Obligations face is gone; the contract's
       duties are its Duties page in the middle (#dtp), On the contract, its own rows */
    const ON = () => (state.view === 'obligations' && /MK-HF4/.test((document.getElementById('content') || {}).innerText || ''))
      || (typeof pdContract === 'function' && pdContract() && pdContract().id === 'MK-HF4' && document.querySelectorAll('#dtp tr.dtp-r[data-dtp-rec]').length > 0);
    await page.waitForFunction(ON, null, { timeout: 8000 }).catch(() => {});
    const l = await page.evaluate(`(() => ({ view: state.view, at: ((window.pdContract && pdContract()) || {}).id || null, tab: window.pdTab ? pdTab() : null, ok: (${ON.toString()})() }))()`);
    ok('5b it lands on the late promise\'s obligations, its contract\'s own rows', l.ok, JSON.stringify(l));
    await page.screenshot({ path: path.join(OUT, '5-late.png') });

    /* ===== 5c. A WORK ROW NAMES ITS CONTRACT (Young, 8 Oct 2026: "no contract number in the card") ===== */
    await page.evaluate(() => hbOpenAgent('late'));
    /* RE-POINTED 22 Oct 2026 (Round A): the reference stands in the row's Agreement column, in its one dress */
    await page.waitForSelector('#hm-agents [data-nd-agent="late"] .nd-c-deal .hati-ref', { timeout: 8000 }).catch(() => {});
    const refd = await page.evaluate(() => [...document.querySelectorAll('#hm-agents [data-nd-agent="late"] .nd-c-deal')].map(e => (e.querySelector('.hati-ref') || {}).textContent || ''));
    ok('5c a late promise\'s row names its contract by reference', refd.length > 0 && refd.includes('MK-HF4'), JSON.stringify(refd));

    /* ===== 6. THE ANSWER FIRST ===== */
    const src = fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'views', 'intelligence.js'), 'utf8');
    /* RE-POINTED 18 Oct 2026 (owner: where the map only regroups, HaTi's line is
       read first): the summary moves to the hover over a SET only (or on the
       Board); f919 (4) and imported-on-the-map-verify 3b pin the other half */
    ok('6 the map\'s own summary moves to the hover where Copilot wrote the answer over a set',
/if\(line&&ownHtml&&graphSaysMore\(own,res\.note,parts\[0\]\)\)\{\s*if\(\(ids&&ids\.length\)\|\|onBoard\)\{ how=parts\.filter\(x=>x!==capSaid\)/.test(src) && /class="igd-how" title=/.test(src));

    ok('no page errors', !errs.length, errs.join(' | '));
  } catch (e) {
    ok('the run finished', false, String(e && e.stack || e).slice(0, 400));
  } finally {
    await browser.close();
    await h.stop();
    console.log(`\n${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
  }
})();
