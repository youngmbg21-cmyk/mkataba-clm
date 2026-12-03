/* ============================================================
   DRAFT, DROP, AT A GLANCE, AND THE STREAM — IN JAMBO'S PANEL
   (the overnight work order, steps 3 to 6; the owner's "Go" on
   docs/WORKORDER-one-page-finish.md and its demo, 14 Oct 2026)
   ============================================================
   Driven in a real browser at the owner's 1440×780, photographed at all
   three of the owner's screens (1440×780, 1536×730, 1366×950):
     1  Home's head carries no "+ Draft new agreement"; the wall's chips lead
        with "upload a document", then "draft a new agreement"
     2  the chip answers with the Draft card; Open the form opens the ONE form
        (no two-door menu), Create grey with its reason (RE-POINTED 24 Oct
        2026: the chip opens the one sheet itself, no card)
     3  "draft an NDA with Volvo" brings the one form straight to the desk as
        one sheet (round 4, the owner picked "One sheet", 17 Oct 2026 — the
        New agreement card is retired): what was read (With: Volvo) is its
        first section, the closest paper offered and nothing picked; a pick
        brings its questions with Volvo in the box; Create greys while no
        stream is chosen in step 3; Create lands on the new paper with Fill
        in beside it
     4  a Word file dropped on the drop area goes through the upload's own path
        (never the pop-up) and lands on its paper with Fill in open, named off
        the file; a legacy .doc is refused in the drop area and in a toast
     5  Fill in asks the stream: the current one lit, never counted as owed; a
        press asks, moves it, records "Re-filed", and draws no room; a person
        who may not re-file sees it grey with the reason
     6  with a contract on the paper Jambo's tab opens on "<ref> at a glance",
        each count the reading its face uses; Fill in and Signing open their
        faces; the card sits above the chips and the box
     7  it all fits at the shortest screen (1536×730); no page errors
   THE FIX ROUND (15 Oct 2026, the checkers' findings): the form Jambo opens
   starts on no stream (Create grey, "Choose a stream first.", until a press
   on HaTi's own list chooses one); the Swedish sentence drafts; the drop area
   asks the stream and the file is filed there; "upload" typed with a
   contract on the paper turns in a toast; an executed contract's glance asks
   for no signers; each glance count is the one its face draws.
     node test/chromium/draft-upload-glance-verify.js
   ============================================================ */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace, fixtureContract, FOLDER_A } = require('../helpers');
const { mkDocx, para } = require('../docxfix');

const OUT = path.join(process.env.HATI_SHOT_DIR || path.join(__dirname, 'shots'), 'draft-upload-glance');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const SCREENS = [[1440, 780], [1536, 730], [1366, 950]];
const pause = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (page, fn, ms = 8000, arg) => { const end = Date.now() + ms;
  while (Date.now() < end) { if (await page.evaluate(fn, arg).catch(() => false)) return true; await pause(100); } return false; };
let pass = 0, fail = 0;
const check = (name, ok, detail) => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''}`); };
/* the room or the upload pop-up drawn on any frame */
const WATCH = () => {
  window._seen = { room: false, popup: false, menu: false };
  new MutationObserver(recs => { for (const r of recs) r.addedNodes.forEach(n => { if (!n || n.nodeType !== 1) return;
    const has = s => n.matches && (n.matches(s) || !!n.querySelector(s));
    if (has('#ws-tabs')) window._seen.room = true;
    if (has('#up-drop, #up-file')) window._seen.popup = true;
    if (has('#nd-menu, [data-nd-door]')) window._seen.menu = true; }); }).observe(document, { childList: true, subtree: true });
};
const word = (lines) => Buffer.from(mkDocx(lines.map(t => para(t)).join('')));

/* RE-POINTED 22 Oct 2026 (the first-timer rounds, round 4 "He speaks"): a new draft's panel turns to
   Jambo's first words once; the reader's own ‹ back (the trail's .pd-back) returns it to the Dossier */
const pastFirstWords = async page => {
  const end = Date.now() + 8000;
  while (Date.now() < end){
    /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "when you upload a new contract or when you create a new agreement, the [notes] do not appear until the contract is read … add a plan if you want or not then it reads"): a paper not read yet stands beside its Plan tab ('plan') */
    const s = await page.evaluate(() => (typeof pdTab === 'function' && pdTab() === 'plan' && document.querySelector('#ig-dock .pd2-plan')) ? 'plan' : document.getElementById('pd-glance') ? 'cd' : document.querySelector('#ig-dock .jb-turn') ? 'jb' : '').catch(() => '');
    if (s === 'cd' || s === 'plan') return true;
    /* RE-POINTED 28 Nov 2026: the way back from his words is the press on their own line, "‹ Dossier" (jamboDoorHtml, data-pd-back;
       the trail's .pd-back is drawn only where a trail stands) */
    if (s === 'jb'){ await page.evaluate(() => { const b = document.querySelector('#ig-dock .pd-trail .pd-back') || [...document.querySelectorAll('#ig-dock [data-pd-back]')].find(x => x.offsetParent); if (b) b.click(); }).catch(() => {}); }
    await new Promise(r => setTimeout(r, 120));
  }
  return false;
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati({ HATI_AGENTS_AUTO: 'off' });
  const W = await seedWorkspace(h, { contracts: [fixtureContract('MK-A1', 'Refined Sugar Supply', 'Kabras Sugar', FOLDER_A, 48000000, 'Under Review'),
    /* signed outside HaTi and imported: no signatures rows, no signer plan */
    fixtureContract('MK-A9', 'Bottle Supply (executed)', 'Kabras Sugar', FOLDER_A, 1200000, 'Signed')], approvalRules: [] });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 780 } });
  await ctx.addInitScript(WATCH);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));
  const say = async w => { await page.click('#igd-input'); await page.fill('#igd-input', ''); await page.type('#igd-input', w, { delay: 8 }); /* RE-PINNED 28 Oct 2026 ("Door above the box": typed words are the brain's but a page's one name): asked as a chip asks */ await page.evaluate(() => { const i = document.getElementById('igd-input'); const v = i.value; i.value = ''; intelAsk(v); }); };
  const shoot = async name => { for (const [w, hh] of SCREENS) { await page.setViewportSize({ width: w, height: hh }); await pause(350);
    await page.screenshot({ path: path.join(OUT, `${name}-${w}x${hh}.png`) }).catch(() => {}); } await page.setViewportSize({ width: 1440, height: 780 }); await pause(250); };
  const login = async (pg, email, pass) => { await pg.goto(h.base + '/', { waitUntil: 'networkidle' });
    await pg.fill('#li-email', email); await pg.fill('#li-pass', pass); await pg.click('#li-go');
    await waitFor(pg, () => window.state && Array.isArray(state.contracts) && state.contracts.length > 0 && window.currentUser && currentUser(), 20000);
    await pg.keyboard.press('Escape').catch(() => {});
    const en = await pg.$('.lang-btn[data-lang="en"]'); if (en) await en.click(); };
  /* a person's press on a dropdown: HaTi's own list, then the row */
  const choose = async (sel, value) => {
    /* HaTi's list shuts on any scroll (core.js): the press waits for the page to hold still, bounded */
    await page.evaluate(() => { window._scN = 0; if (!window._scArmed) { window._scArmed = true; window.addEventListener('scroll', () => { window._scN++; }, true); } });
    { const end = Date.now() + 3000; let last = -1; while (Date.now() < end) { const n = await page.evaluate(() => window._scN); if (n === last) break; last = n; await pause(400); } }
    /* RE-POINTED 26 Oct 2026 (Discover now stands above the drop, owner: "the file uploading feature should be below
       discover"): the drop can sit below the panel's fold, so it is scrolled into sight first, as a person would —
       the click's own scroll would land after the list opened and shut it (a scroll carries the control away) */
    await page.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await pause(400);
    await page.click(sel);
    if (!(await waitFor(page, () => !!document.querySelector('.hati-selmenu'), 3000))) return false;
    const i = await page.evaluate(([s, v]) => [...document.querySelector(s).options].findIndex(o => o.value === v), [sel, value]);
    if (i < 0) return false;
    await page.click(`.hati-selmenu [data-sm="${i}"]`); return page.evaluate(([s, v]) => document.querySelector(s).value === v, [sel, value]); };
  /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the Contracts place opens on its Folders; the head's Wall
     pill turns it to the wall, and Jambo's panel beside it is the page's five-part Overview (.jov5), not the old .pd-wall */
  const wall = async () => { await page.evaluate(() => { setView('dashboard'); caHomeWall(); intel.history = []; renderIntelDock(); });
    if (await waitFor(page, () => !!document.querySelector('[data-ctf-show="wall"]'), 6000)) await page.click('[data-ctf-show="wall"]').catch(() => {});
    return waitFor(page, () => !intel.paper && !!document.querySelector('#ig-paper [data-ct-show="wall"]') && !!document.querySelector('#ig-dock .jov5, #ig-dock .pd-wall, #ig-dock .ctls'), 8000); };
  /* RE-POINTED 21 Nov 2026 (P-31, as drawn): beside the Contracts wall the panel is the list's own (.ctls): a sentence of
     the papers on screen, where they stand, when they end, what needs you — no cards, no money */
  /* RE-POINTED 28 Oct 2026 (owner: "the card no longer sits on a panel … it shows up as a pop up card"): the drop card
     is opened by its door, in a pop-up over the wall */
  const card = async () => { if (!(await wall())) return false; await page.evaluate(() => pdDropDoor());
    return waitFor(page, () => !!document.querySelector('#modal-root #pd-drop'), 8000); };
  try {
    await login(page, 'admin@example.co.ke', 'adminpassword1');

    /* ===== 1. HOME'S HEAD, AND THE WALL'S CHIPS ===== */
    check('1a the wall: Jambo\'s tab greets, no drop card on it', await wall() && await page.evaluate(() => !document.querySelector('#ig-dock #pd-drop')));
    check('1a2 its door opens the drop card in a pop-up', await card());
    await page.evaluate(() => closeModal()); await pause(300);
    const head = await page.evaluate(() => ({ draft: !!document.querySelector('#hb-head #hero-draft, #hb-head .hm-primary'),
      /* RE-POINTED 25 Nov 2026 (P-18 ONE ROW, owner 25 Nov 2026: "the green links stand BESIDE that press, never on a line
         above it … a long word takes its short form"): the chips ride the line of "Jambo ›" / "‹ Overview" (jamboWaysCarry),
         so the row the reader sees is read — the chips' own row where it still stands, else the carried one — each press by
         its whole word (data-jb-full, kept when it wears its short form), and none left out */
      chips: (() => { const row = [...document.querySelectorAll('#ig-dock [data-ig-chips], #ig-dock .jb-ways.is-carried')].find(e => e.getClientRects().length > 0);
        return row ? [...row.querySelectorAll(':scope > button')].map(b => (b.classList.contains('is-fit-off') ? '(left out) ' : '') + String(b.getAttribute('data-jb-full') || b.textContent || '').trim()) : []; })(),
      hello: (document.querySelector('#ig-dock .ctls') || document.querySelector('#ig-dock .pd-hello') || document.querySelector('#ig-dock .jov5') || {}).innerText || '', welcome: !!document.querySelector('#ig-dock .ig-welcome'),
      first: (() => { const w = document.querySelector('#ig-dock [data-jb-hello]'), p = document.querySelector('#ig-dock .pd-hello');
        return !!(w && p && (w.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING)); })() }));
    check('1b Home\'s head carries no "+ Draft new agreement"', !head.draft);
    check('1c the chips lead with "upload a document", then "draft a new agreement"', head.chips[0] === 'upload a document' && head.chips[1] === 'draft a new agreement', head.chips);
    /* RE-POINTED 24 Oct 2026 (ONE WINDOW, owner: "bring them back" the greetings): the wall is a one-window
       panel, so his own greeting (jamboHelloHtml) leads it, then the wall's line saying what to do */
    /* RE-POINTED 26 Oct 2026 (owner: "we will have an overview tab side panel in each page followed by the jambo tab"):
       the wall's Overview says what to do, and his greeting is the Jambo tab's, not the Overview's */
    check('1d the wall\'s panel says what the papers on screen hold, no greeting on it', /^\s*\d+ contracts?, \d+ signed\./.test(head.hello) && /Where they stand/.test(head.hello) && !head.welcome, head.hello);
    await shoot('1-wall');
    /* 1e THE WALL'S WAYS IN (owner, 28 Oct 2026: "remove board and add reads"): upload · draft · reads · calendar,
       no board; "reads" lands on the Reads page */
    /* RE-POINTED (owner, 12 Nov 2026): the Reads page is named Discover, and so is its chip */
    check('1e the chips are upload, draft, discover and calendar — no board', JSON.stringify(head.chips) === JSON.stringify(['upload a document', 'draft a new agreement', 'discover', 'calendar']), head.chips);
    const readsGo = await page.locator('#ig-dock [data-ig-chips] [data-ca-chip="reads"]').count() > 0
      && (await page.click('#ig-dock [data-ig-chips] [data-ca-chip="reads"]'), await waitFor(page, () => state.view === 'reads', 6000));
    check('1f "discover" opens the Discover page', !!readsGo, await page.evaluate(() => state.view));
    await wall();

    /* ===== 2. THE DRAFT CHIP ===== */
    await page.click('#ig-dock [data-ig-chips] [data-ca-chip="draft"]');
    /* RE-POINTED 24 Oct 2026 (one door, the Legora way): no Draft card in the
       chat — the chip opens the one sheet beside Jambo straight away */
    const form = await waitFor(page, () => !!document.getElementById('na-root'), 6000);
    check('2a "draft a new agreement" opens the one sheet, no card in the chat', form && await page.evaluate(() => !document.querySelector('#ig-dock .ca-dr [data-ca-act="draftform"]') && !window._seen.menu));
    await shoot('2-draft-card');
    const f0 = await page.evaluate(() => { const b = document.getElementById('na-create'); return { menu: window._seen.menu, dis: !!(b && b.disabled), why: b && b.title }; });
    check('2b Open the form opens the one form, never the two-door menu', form && !f0.menu, f0);
    /* RE-POINTED 21 Nov 2026 (P-36, as drawn): the one sheet says "Pick a paper first" */
    check('2c Create is grey with its reason until a template is picked', f0.dis && /Pick a paper first/.test(f0.why || ''), f0.why);
    await page.evaluate(() => closeModal()); await pause(300);

    /* ===== 3. A SENTENCE ===== */
    await wall();
    await say('draft an NDA with Volvo');
    const nac = await waitFor(page, () => !!document.querySelector('#na-root.na-one #na-words'), 8000);
    /* RE-POINTED 24 Oct 2026 (one door, the Legora way; the owner's "Pick it
       when clear"): the NDA is clearly the closest, so it is picked, and the
       sentence's Volvo stands in its counterparty box with the words quoted */
    await waitFor(page, () => !!document.querySelector('#na-root.is-picked #na-form input[id$="-counterparty"]'), 8000);
    const rows = await page.evaluate(() => { const w = document.getElementById('na-words'), said = [...document.querySelectorAll('#ig-dock .ca-dr-said')].pop();
      return { words: (document.getElementById('dr-say') || {}).value || '', said: said ? said.innerText : '', card: (document.getElementById('na-card-name') || {}).textContent || '',
        withV: (document.querySelector('#na-form input[id$="-counterparty"]') || {}).value || '' }; });
    check('3a the sentence brings the one sheet to the desk with the words kept in its ask; Jambo says it in a line', nac && /draft an NDA with Volvo/.test(rows.words) && /opened a new agreement on the desk/.test(rows.said), rows);
    check('3b With is the counterparty the sentence named', rows.withV === 'Volvo', rows.withV);
    check('3b2 the closest paper is picked, being clearly the closest, and Jambo says so', /NDA/.test(rows.card) && /I picked our NDA/.test(rows.said), rows);
    await shoot('3-the-one-sheet');
    const f1 = await page.evaluate(() => ({ lit: (document.getElementById('na-card-name') || {}).textContent || '',
      cp: (document.querySelector('#na-form input[id$="-counterparty"]') || {}).value || '',
      create: !document.getElementById('na-create').disabled, why: document.getElementById('na-create').title,
      stream: (naStreamBox(document.getElementById('na-form')) || {}).value,
      pressed: document.querySelectorAll('#na-file-seg [aria-pressed="true"]').length, jb: ((document.getElementById('na-jb-why') || {}).textContent || '').trim() }));
    check('3c the paper picked brings its questions, Volvo already in its box', !!f1.lit && f1.cp === 'Volvo', f1);
    /* RE-POINTED 1 Dec 2026 (#1177, owner: "jambo should already be highlighting or recommending which folder"; the one
       reading draftStreamFor — the words, the party's last, the paper's own, the only one): a stream READ for the person
       stands chosen, ONE pressed, with Jambo's badge and why beside it (#na-jb-why), and Create wakes; nothing read, none
       is chosen and Create stays grey with "Choose a stream first." (as before). Never one taken without saying why. */
    check('3c2 the stream is read and said, never taken silently: Jambo\'s pick with his why, else none chosen and Create grey with "Choose a stream first."',
      f1.stream ? (f1.pressed === 1 && !!f1.jb && f1.create) : (f1.pressed === 0 && !f1.create && /Choose a stream first/.test(f1.why || '')), f1);
    await shoot('3-the-one-form');
    const picked = await page.locator('#na-file-seg [data-na-stream="mktg"]').count() > 0 && (await page.click('#na-file-seg [data-na-stream="mktg"]'), true);
    const gate = await page.evaluate(() => { const b = document.getElementById('na-create'); return { dis: b.disabled, why: b.title, stream: naStreamBox(document.getElementById('na-form')).value }; });
    check('3e a press on the stream in step 3 chooses it, and Create wakes', picked && !gate.dis && gate.stream === 'mktg', gate);
    const before = await page.evaluate(() => state.contracts.map(c => c.id));
    await page.click('#na-create');
    /* the Dossier beside it, owed or not; Fill in only on the reader's press
       (owner, 20 Oct 2026: "it pushes me to fill without my asking") */
    await waitFor(page, ids => { const p = intel.paper && intel.paper.id; return !!p && !ids.includes(p); }, 15000, before);
    await pastFirstWords(page);
    /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "when you upload a new contract or when you create a new agreement, the [notes] do not appear until the contract is read … add a plan if you want or not then it reads"): Create lands on the new paper with its Plan tab beside it, the plan offered and nothing read; Fill in not opened */
    /* RE-POINTED 3 Dec 2026, two rulings of 2 Dec 2026: (1) A NEW DRAFT OPENS STRAIGHT IN FILL IN (owner's yes to the
       flow, Round I: "The draft opens straight in Fill-in, showing only the missing blanks"; roomHomeLand → roomArrivesInFill
       → pdFillGo, REVERSES 20 Oct's "Fill in only on the reader's press"); (2) JAMBO READS IT BY HIMSELF AS IT ARRIVES
       (owner's decision 5, Round A: READ_ON_ARRIVAL, contractArrived → readOnce; the plan is an extra, so no Plan tab
       first). The claim: Create lands on the new paper with Volvo, in the stream chosen, Fill in open on its paper (a
       NDA owes details), never the Plan tab; and the one read starts by itself and lands, nobody pressing Read. */
    const made = await waitFor(page, ids => { const p = intel.paper && intel.paper.id; if (!p || ids.includes(p)) return false;
      return typeof pd2FillOn === 'function' && pd2FillOn(p); }, 15000, before);
    const nv = await page.evaluate(() => { const c = getContract(intel.paper.id); return { id: c.id, cp: c.counterparty, folder: c.folder, view: state.view, room: window._seen.room, left: detailsOf(c).left,
      fill: typeof pd2FillOn === 'function' && pd2FillOn(c.id), tab: (typeof pdTab === 'function') ? pdTab() : null }; });
    check('3f Create lands on the new paper with Volvo, in the stream chosen — Fill in open on its paper, never the Plan tab', made && nv.left > 0 && nv.fill && nv.tab !== 'plan' && nv.cp === 'Volvo' && nv.folder === 'mktg' && nv.view === 'dashboard' && !nv.room, nv);
    const selfRead = await waitFor(page, id => { const c = getContract(id); return !!c && !(typeof readOnceBusy === 'function' && readOnceBusy(c)) && !!(c.triage && c.triage.at); }, 30000, nv.id);
    check('3f2 and Jambo reads it by himself as it arrives — the one read lands with nobody pressing Read', selfRead, { id: nv.id, read: selfRead });

    /* the Swedish sentence the card offers drafts too */
    await page.evaluate(() => langSet('sv')); await wall();
    await say('skriv ett NDA med Volvo');
    const sv = await waitFor(page, () => !!document.querySelector('#na-root.na-one #na-words'), 8000);
    /* RE-POINTED 24 Oct 2026: the NDA is picked, Volvo in its counterparty box */
    await waitFor(page, () => !!(document.querySelector('#na-root.is-picked #na-form input[id$="-counterparty"]') || {}).value, 8000);
    const svWith = await page.evaluate(() => (document.querySelector('#na-root.is-picked #na-form input[id$="-counterparty"]') || {}).value || '');
    check('3g "skriv ett NDA med Volvo" brings the form too, Med: Volvo', sv && svWith === 'Volvo', svWith);
    await page.evaluate(() => closeModal()); await pause(300);
    await page.evaluate(() => langSet('en'));

    /* ===== 4. THE DROP AREA ===== */
    await card();
    await page.evaluate(() => { window._seen.popup = false; window._seen.room = false; });
    const ids4 = await page.evaluate(() => state.contracts.map(c => c.id));
    const b64 = word(['COURIER SERVICES AGREEMENT', 'This Agreement is made between Parcelway ApS and the Client.',
      '1. Services. The Supplier shall collect and deliver the parcels within Nairobi.', '2. Fees. The Client shall pay each invoice within thirty (30) days of receipt.']).toString('base64');
    const drop = (b, name, type) => page.evaluate(([b, name, type]) => { const z = document.getElementById('pd-drop'); if (!z) return false;
      const f = new File([Uint8Array.from(atob(b), ch => ch.charCodeAt(0))], name, { type }); const dt = new window.DataTransfer(); dt.items.add(f);
      z.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
      z.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })); return true; }, [b, name, type]);
    const asks = await page.evaluate(() => { const s = document.getElementById('pd-drop-stream'); return s ? { v: s.value, n: s.options.length, first: visibleFolders()[0].id } : null; });
    check('4a0 the drop area asks the stream, as the pop-up did: the first chosen until another is', !!asks && asks.n >= 2 && asks.v === asks.first, asks);
    const streamed = await choose('#pd-drop-stream', 'sales');
    await drop(b64, 'Courier Services Agreement.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    /* RE-POINTED 22 Oct 2026 (Jambo's journey, round 1: he speaks first on an upload, in his panel): once the
       arrival reading has landed he may have turned the panel to his words; the reader goes back to the
       Dossier with its ‹ Dossier, as a person would */
    /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "when you upload a new contract or when you create a new agreement, the [notes] do not appear until the contract is read … add a plan if you want or not then it reads"): the dropped file is read by nobody until a press, so it lands on its paper with its Plan tab beside it, the
       plan offered; nothing is read on arrival */
    /* RE-POINTED 3 Dec 2026 (JAMBO READS IT BY HIMSELF AS IT ARRIVES, owner's decision 5, 2 Dec 2026: READ_ON_ARRIVAL,
       contractArrived → readOnce, the plan an extra — reverses 28 Nov's "nothing is read on arrival"): the dropped file
       lands on its paper on Home, never on the Plan tab first, and its one read starts by itself and lands, unpressed */
    const landed = await waitFor(page, ids => { const p = intel.paper && intel.paper.id; return !!p && !ids.includes(p); }, 20000, ids4);
    const tab4 = await page.evaluate(() => (typeof pdTab === 'function') ? pdTab() : null);
    await waitFor(page, ids => { const p = intel.paper && intel.paper.id; const c = p && !ids.includes(p) && getContract(p);
      return !!c && !(typeof readOnceBusy === 'function' && readOnceBusy(c)) && !!(c.triage && c.triage.at); }, 30000, ids4);
    const up = await page.evaluate(() => { const c = getContract(intel.paper.id); return { id: c.id, name: c.name, src: c.source, folder: c.folder, audit: (c.audit || []).map(a => a.action),
      popup: window._seen.popup, room: window._seen.room, face: hbFace(), view: state.view, owner: !!c.owner, read: !!(c.triage && c.triage.at) }; });
    check('4a a dropped Word file lands on its paper on Home, never the Plan tab first, and Jambo reads it by himself', landed && up.view === 'dashboard' && up.face === 'paper' && tab4 !== 'plan' && up.read, { ...up, tab: tab4 });
    check('4b through the upload\'s own path: named off the file, uploaded, owned', up.name === 'Courier Services Agreement' && up.src === 'upload' && up.audit.includes('Uploaded') && up.owner, up);
    check('4c never the pop-up, never the room', !up.popup && !up.room, { popup: up.popup, room: up.room });
    check('4c2 filed in the stream the drop area asked', streamed && up.folder === 'sales', { streamed, folder: up.folder });
    /* RE-POINTED 20 Oct 2026 (owner picked "The Legora way"): who we are is a Key terms line under
       Still owed's grid; its Change box offers our entities */
    await page.evaluate(id => pdKtOpen(id, 'party'), up.id);
    await waitFor(page, () => !!document.querySelector('#pd-kt [data-kt="party"]'), 5000);
    const party = await page.evaluate(() => { const i = document.querySelector('#pd-kt [data-kt="party"]'); const dl = i && document.getElementById(i.getAttribute('list'));
      return { box: !!i, offered: dl ? [...dl.options].map(o => o.value) : [] }; });
    check('4d who we are is changed in Key terms beside the paper, our entities offered', party.box && party.offered.length > 0, party);
    await shoot('4-dropped-fill-in');
    const upId = up.id;
    await card();
    const n4 = await page.evaluate(() => state.contracts.length);
    await drop(Buffer.from('\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1 old word', 'latin1').toString('base64'), 'Old.doc', 'application/msword');
    const refused = await waitFor(page, () => !!document.querySelector('#pd-drop .pd-drop-why'), 8000);
    const r4 = await page.evaluate(() => ({ why: (document.querySelector('#pd-drop .pd-drop-why') || {}).textContent || '', n: state.contracts.length }));
    check('4e a legacy .doc is refused in the drop area, nothing filed', refused && r4.n === n4 && r4.why.length > 10, r4.why.slice(0, 90));
    await shoot('4-refused');
    await page.evaluate(() => closeModal()); await pause(300);

    /* "upload" typed with a contract on the paper. RE-POINTED 18 Oct 2026
       (LAND ON IT): every upload door on a computer is the drop area, so the
       word lands there, lit, and presses nothing; Choose a file is the
       reader's press, and the read turns in the drop area's own ring */
    await page.evaluate(() => pdOpenOnHome('MK-A1', 'plain'));
    await waitFor(page, () => !!document.querySelector('#pd-glance[data-pd-glance-for="MK-A1"]'), 8000);
    const ids4f = await page.evaluate(() => state.contracts.map(c => c.id));
    await say('upload');
    const lit4f = await waitFor(page, () => { const d = document.getElementById('pd-drop'); return !!d && d.classList.contains('is-landed'); }, 8000);
    const [chooser] = await Promise.all([page.waitForEvent('filechooser', { timeout: 6000 }).catch(() => null), page.click('#pd-drop [data-pd-drop-pick]').catch(() => {})]);
    if (chooser) await chooser.setFiles({ name: 'Haulage Terms.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: word(['HAULAGE AGREEMENT', 'This Agreement is made between Parcelway ApS and the Client.', '1. Haulage. The Carrier shall haul the goods.']) });
    const land4f = await waitFor(page, ids => { const p = intel.paper && intel.paper.id; return !!p && !ids.includes(p); }, 20000, ids4f);
    check('4f "upload" with a contract on the paper lands on the drop area, lit; the file chosen there lands on its paper', !!lit4f && !!chooser && land4f, { lit: !!lit4f, chooser: !!chooser, land4f });

    /* ===== 5. THE STREAM IN STILL OWED =====
       RE-POINTED 20 Oct 2026 (owner picked "The Legora way"): the stream is a saved row in the
       grid, "set when the draft was made"; moving it is the filing door's (⋯ › Filing), not the grid's */
    /* RETIRED 17 Nov 2026 (#762): 5a (Still owed's grid names the stream on a saved row) — the old Dossier's Still owed
       grid (#pd-og) is not drawn in the new look; the Dossier's top is ONE card (pd2CardHtml, MAP "THE DOSSIER'S TOP IS
       ONE CARD") and the stream is one of its facts. 5b (never counted as owed) still reads the one reading. */
    await page.evaluate(id => pdOpenOnHome(id, 'plain'), upId);
    check('5b and never counts it as owed', !(await page.evaluate(() => detailsOf(getContract(intel.paper.id)).items.some(x => /folder|stream/.test(x.key)))));

    /* ===== 6. AT A GLANCE ===== */
    await page.evaluate(id => pdOpenOnHome(id, 'plain'), upId);
    const gl = await waitFor(page, () => !!document.getElementById('pd-glance'), 8000);
    const g = await page.evaluate(() => { const c = getContract(intel.paper.id); const el = document.getElementById('pd-glance');
      const rows = [...el.querySelectorAll('[data-pd-gl]')].map(r => [r.getAttribute('data-pd-gl'), r.querySelector('span').textContent]);
      /* RE-POINTED 20 Oct 2026 (owner picked "The Dossier"): the glance is the dossier — the spine for the stage, What Jambo read, Still owed */
      /* RE-POINTED 20 Oct 2026 (the Legora way): each owed detail is a row of Still owed's grid */
      /* RE-POINTED 28 Oct 2026 (Fill in the contract): the owed details are ONE line, "Details · N needed · M found by
         Jambo"; its numbers add up to the count */
      const det = el.querySelector('#pd-og [data-pd-og-row="details"] .pd-ck-v');
      const fillRows = det ? (det.textContent.match(/\d+/g) || []).map(Number) : [];
      /* RE-POINTED 22 Oct 2026 (the Checklist): the number leads the risks row's grey value */
      const rk = el.querySelector('[data-pd-ds="risks"] .ds-val');
      /* RE-POINTED 23 Oct 2026 (Spine): no section heads; the stages stand down the spine, one current */
      /* RE-POINTED 17 Nov 2026 (the new look is the only look, #762): the Dossier's top is ONE card — its stage line is
         [data-pd2-spine] (one stage in focus), its next step "Fill in N details", the worst risks a line whose door
         says "N risks ›" (.pd2-turn-go[data-pd-gl-risks]) */
      const sp = [...el.querySelectorAll('[data-pd2-spine] i em')].map(b => b.textContent);
      const card = /Fill in (\d+) details?/.exec((document.querySelector('#ig-dock [data-pd2-card]') || el).innerText || '');
      const rk2 = el.querySelector('.pd2-turn-go[data-pd-gl-risks]');
      return { title: sp.length ? sp.join(' | ') : [...el.querySelectorAll('.ds-sp-st b')].map(b => b.textContent).join(' | '),
        pill: sp.length ? el.querySelectorAll('[data-pd2-spine] i.is-focus').length === 1 : !!el.querySelector('.ds-spine .ds-sp-st.is-cur'), rows,
        fillN: card ? Number(card[1]) : fillRows.reduce((a, b) => a + b, 0), cardFill: !!card,
        riskN: rk2 ? Number((/\d+/.exec(rk2.textContent) || [0])[0]) : rk ? Number((/^\d+/.exec(rk.textContent.trim()) || [0])[0]) : 0,
        owed: !!(window.contractReadOwed && contractReadOwed(c)),
        readBtn: !!document.querySelector('#ig-dock [data-pd2-card] [data-pd-glance-tab="plan"], #ig-dock [data-pd2-card] [data-pd-ds-read], #pd-glance [data-pd-glance-tab="plan"], #pd-glance [data-pd-ds-read]'),
        left: detailsOf(c).left, risks: (c.scan && riskMayAct(c, {})) ? riskOpenOf(c).length : 0, nobody: signBlockers(c).some(b => b.key === 'signers'),
        unsent: c.negotiation ? rlUnsentCount(c, {}) : 0, nego: !!c.negotiation,
        ogSign: !!el.querySelector('#pd-og [data-pd-og-row="signers"]'),
        /* RE-POINTED 20 Oct 2026: Still owed's grid makes the card taller than the panel, so it scrolls in
           its own area; that area ends above the chips and the box (it never runs under them) */
        /* RE-POINTED 25 Nov 2026 (P-18 ONE ROW): the chips stand on the line of "Jambo ›" over the box where that press
           stands (jamboWaysCarry), so the row read is the one on screen */
        above: (() => { const chips = [...document.querySelectorAll('#ig-dock [data-ig-chips], #ig-dock .jb-ways.is-carried')].find(e => e.getClientRects().length > 0); const sc = el.closest('.overflow-y-auto') || el;
          return !!chips && sc.getBoundingClientRect().bottom <= chips.getBoundingClientRect().top + 1; })() }; });
    const num = k => { const r = g.rows.find(x => x[0] === k); return r ? Number((/(\d+)/.exec(r[1]) || [])[1] || (k === 'sign' ? 1 : 0)) : 0; };
    /* RE-POINTED 17 Nov 2026 (#762): 6a the six stages stand on the card's stage line, one in focus ("What Jambo read" and
       Still owed were the old Dossier's); 6b the card's counts are the readings their faces use — the details its next
       step names (detailsOf) and the risks its line names (riskOpenOf); Still owed's share and signer rows went with
       its grid */
    /* RE-POINTED 26 Nov 2026 (NEGOTIATE, THEN FILL IN, owner: "You should negotiate or redline a contract and once you are
       done, you then fill in the contract right before signing"): the stages stand Arrive · Read · Negotiate · Fill · Sign · Live */
    /* RE-POINTED 3 Dec 2026 (FILL, THEN READ, THEN SEND, MK-520, owner 2 Dec 2026: the order Arrive → Fill → Read →
       Negotiate → Sign → Live) */
    check('6a Jambo\'s tab opens on the dossier: the stage on the spine', gl && /^Arrived? \| Fill(?: in)? \| Read \| Negotiate \| Sign \| Live$/.test(g.title) && g.pill, g.title);
    /* RE-POINTED 1 Dec 2026 (#1175, owner: "never skip a process"): a fresh upload owes Jambo's read, and while it does
       the card's one step is the read — Fill waits and counts nothing (dossierOf: no stage after Read is counted) — so
       the details' count is asked only once the read stands; the risks' count is asked as before */
    check('6b each count is the reading its own face uses',
      (g.owed ? !g.cardFill && g.readBtn : g.left > 0 ? g.cardFill && g.fillN === g.left : !g.cardFill) && g.riskN === g.risks, g);
    void num;
    check('6c reading it starts no negotiation', !g.nego);
    check('6d the card sits above the chips and the box', g.above);
    await shoot('6-glance');
    /* RE-POINTED 20 Oct 2026: no Fill in face; Still owed IS the form */
    /* RETIRED 17 Nov 2026 (#762): 6e (Still owed's grid carries the boxes beside the paper) — the new look fills on the
       paper (pdFillGo → pd2FillStart) and in the form in the middle (MAP "THE DETAILS TAB") */
    /* a fresh upload has nobody named to sign: the row must be there to press (a missing row is reported, never skipped) */
    /* RE-POINTED 20 Oct 2026 (the Legora way, signer "Yes, our signer here"): nobody named to sign is a
       row of the grid asking our signer and theirs, one Confirm (a route needs a signer on each side) */
    /* RE-POINTED 21 Oct 2026: the owner picked "The SAP way" for the Signer row, so our
       signer is a search box over the directory, not a <select> (no <select> may be left in
       the row — one list per press, on an iPad too). The reading is the same: a box for our
       signer, boxes for their name and address, one Confirm. */
    /* RE-POINTED 22 Oct 2026 (owner: the signer boxes went, "the use for it is in the pop up feature for
       signer"): the row is one line whose press is the signing route editor's door — no boxes, no Confirm */
    /* RETIRED 17 Nov 2026 (#762): 6f (nobody named to sign is a row of Still owed's grid opening the signing route) —
       the grid is gone; who signs is the Before you sign face's rows */
    /* the risks row says what the Redlines face draws */
    /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "add a plan if you want or not then it reads"): the
       upload was not read on arrival, so the risks it counts come from the one read, started as a reader starts it — the
       Plan tab's "Read without a plan", pressed, never called; the wait asks for the read to have landed, bounded */
    await page.evaluate(id => { pdOpenOnHome(id, 'plain'); pdSetTab('plan'); renderIntelDock(); }, upId);
    const readPressed = await waitFor(page, () => !!document.querySelector('#ig-dock [data-pd2-plan-read]'), 6000)
      && await page.click('#ig-dock [data-pd2-plan-read]', { timeout: 3000 }).then(() => true).catch(() => false);
    const readLanded = readPressed && await waitFor(page, id => { const c = getContract(id); return !!c && !readOnceBusy(c) && pd2ReadDone(c) && !!(c.triage && c.triage.at); }, 30000, upId);
    check('6g0 the upload is read once, on the Plan tab\'s press', readLanded, { pressed: readPressed, landed: readLanded });
    await page.evaluate(id => pdOpenOnHome(id, 'plain'), upId);
    /* RE-POINTED 28 Nov 2026 (Jambo reads once, with "Speaks first on upload once" standing — owner 22 Oct 2026, "He
       speaks"; 86afeb72 kept it for the one read): the read of an upload landing turns the Dossier's panel to Jambo's
       first words once; the reader goes back to the Dossier with its ‹ Dossier (the trail's .pd-back), as 4a's arrival
       did before the one read, and the glance must then stand — a missing glance is reported, never skipped */
    const talked = await page.evaluate(() => { const d = document.getElementById('ig-dock'); return !!(d && d.classList.contains('is-talk')) && !document.getElementById('pd-glance'); });
    await pastFirstWords(page);
    await waitFor(page, () => !!document.getElementById('pd-glance'), 6000);
    /* RE-POINTED 17 Nov 2026 (#762): the glance's risk count is the card's risk line door, "N risks ›" */
    const rkRow = await page.evaluate(() => { const t = document.querySelector('#pd-glance .pd2-turn-go[data-pd-gl-risks]'); if (t) return Number((/\d+/.exec(t.textContent) || [0])[0]);
      const r = document.querySelector('#pd-glance [data-pd-ds="risks"] .ds-val'); return r ? Number((/^\d+/.exec(r.textContent.trim()) || [0])[0]) : 0; });
    /* RE-POINTED (owner, 23 Oct 2026: "when you press on risk to look at it
       should take you to where risks are … and place you there"): the risks
       row's door opens the Redlines face beside the paper, landed on its
       "Risks to look at" list, whose count is the row's number. Pressed, never
       called; a missing door is reported. */
    const rkPressed = await page.click(await page.$('#pd-glance .pd2-turn-go[data-pd-gl-risks]') ? '#pd-glance .pd2-turn-go[data-pd-gl-risks]' : '#pd-glance [data-pd-gl-risks]', { timeout: 3000 }).then(() => true).catch(() => false);
    await waitFor(page, () => { const r = document.querySelector('#ig-dock #rl-risks'); return !!(r && r.classList.contains('is-landed')); }, 8000);
    const rkFace = await page.evaluate(() => { const r = document.querySelector('#ig-dock #rl-risks');
      return { list: !!r, landed: !!(r && r.classList.contains('is-landed')), n: r ? r.querySelectorAll(':scope > .rk-row[data-rk-key]:not(.is-gone)').length : 0, editor: !!document.querySelector('#clause-editor') }; });
    const rkOk = rkPressed && rkFace.list && rkFace.landed && !rkFace.editor && rkRow > 0 && rkRow === rkFace.n;
    /* what the glance's risk door is read off, said on the FAIL line: the scan the one read ran, the risk list and why an item
       left it (dismissed, drafted, covered), whether the door is shut, and what the glance drew in its place */
    const rkWhy = rkOk ? null : await page.evaluate(id => { const c = getContract(id), o = {};
      const t = (k, f) => { try { o[k] = f(); } catch (e) { o[k] = 'ERR ' + String(e && e.message || e).slice(0, 80); } };
      t('tab', () => pdTab()); t('paperId', () => intel.paper && intel.paper.id); t('readFirst', () => !!c.readFirst);
      t('dock', () => { const d = document.getElementById('ig-dock'); return d ? { talk: d.classList.contains('is-talk'), turns: d.querySelectorAll('.jb-turn').length, back: !!d.querySelector('.pd-trail .pd-back'),
        face: typeof pdFaceNow === 'function' ? String(pdFaceNow() || '') : null, said: !!(c.triage && c.triage.saidAt), owed: !!(c.triage && c.triage.sayOwed) } : null; });
      t('triage', () => c.triage ? { at: !!c.triage.at, risk: c.triage.steps && c.triage.steps.risk, error: c.triage.error || null } : null);
      t('scan', () => c.scan ? { findings: (c.scan.findings || []).map(f => [f.id, f.sev, f.kind, f.anchor || ''].join('/')), dismissed: (c.scan.dismissed || []).length } : null);
      t('items', () => riskItemsOf(c).map(it => [it.key, it.src, it.dismissed ? 'dis' : '', it.drafted ? 'dra' : '', it.covered ? 'cov' : ''].join('/')));
      t('open', () => riskOpenOf(c).length); t('mayAct', () => riskMayAct(c, {})); t('shut', () => negoMayStartLine(c));
      t('paper', () => typeof pd2RoadPaper === 'function' ? pd2RoadPaper(c) : null);
      t('glance', () => { const g = document.getElementById('pd-glance'); return g ? { for: g.getAttribute('data-pd-glance-for'), turn: !!g.querySelector('[data-pd2-turn]'), risksDoors: g.querySelectorAll('[data-pd-gl-risks]').length,
        card: ((g.querySelector('[data-pd2-card]') || {}).textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160) } : null; });
      return o; }, upId);
    check('6g the risk count on the glance is the count its door lands on (the Redlines face\'s Risks to look at)', rkOk, Object.assign({ pressed: rkPressed, glance: rkRow, face: rkFace, talked }, rkWhy ? { why: rkWhy } : {}));
    await page.evaluate(() => { if (typeof rlCloseClauseEditor === 'function') try { rlCloseClauseEditor(); } catch (_){} });
    await page.waitForTimeout(400);
    /* an executed contract: signing is behind it */
    await page.evaluate(() => pdOpenOnHome('MK-A9', 'plain'));
    const ex = await waitFor(page, () => !!document.querySelector('#pd-glance[data-pd-glance-for="MK-A9"]'), 8000);
    const exRows = await page.evaluate(() => [...document.querySelectorAll('#pd-glance [data-pd-gl]')].map(r => r.getAttribute('data-pd-gl')));
    check('6h an executed contract\'s glance asks for no signers', ex && !exRows.includes('sign'), exRows);
    await page.evaluate(() => pdOpenOnHome('MK-A1', 'plain'));
    await waitFor(page, () => !!document.querySelector('#pd-glance[data-pd-glance-for="MK-A1"]'), 8000);
    await shoot('6-glance-mk-a1');

    /* ===== 7. IT FITS ===== */
    await page.setViewportSize({ width: 1536, height: 730 }); await card();
    /* RE-POINTED 26 Oct 2026 (owner: "the file uploading feature should be below discover"): the drop stands under the
       Overview and Discover, so at 1536×730 it is reached by scrolling the panel; once scrolled to, it is whole and painted */
    await page.evaluate(() => { const b = document.querySelector('#pd-drop [data-pd-drop-pick]'); if (b) b.scrollIntoView({ block: 'nearest' }); }); await pause(300);
    const fit = await page.evaluate(() => { const b = document.querySelector('#pd-drop [data-pd-drop-pick]'), d = document.querySelector('#modal-root [role="dialog"]') || document.getElementById('ig-dock');
      const r = b.getBoundingClientRect(), dr = d.getBoundingClientRect(); const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { inside: r.top >= dr.top && r.bottom <= dr.bottom && r.right <= dr.right, painted: !!at && (at === b || b.contains(at)), sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth }; });
    check('7a at 1536×730 the pop-up\'s Choose a file is inside it, painted, nothing scrolls sideways', fit.inside && fit.painted && !fit.sideways, fit);
    await page.setViewportSize({ width: 1440, height: 780 });
  } catch (e) {
    check('the run', false, String(e && e.stack || e).slice(0, 400));
  } finally {
    check('no page errors', !errors.length, errors.slice(0, 3).join(' | ') || 'none');
    console.log(`\n${pass}/${pass + fail} passed — photographs in ${OUT}`);
    await browser.close().catch(() => {});
    await h.stop().catch(() => {});
    process.exit(fail ? 1 : 0);
  }
})();
