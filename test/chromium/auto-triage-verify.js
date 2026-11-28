/* Chromium verification: AUTO-TRIAGE ON UPLOAD.
   ============================================================
   Owner-approved design, 9 Sep 2026, after four rulings and one correction —
   the card goes on Home in the list that already exists, and it carries what
   was found rather than a one-line summary of it.

   WHY A BROWSER FILE. f273 pins the reading, the record and the words. Every
   claim here is a MEASUREMENT or a PRESS, and four of them can be asked
   nowhere else:

     · the card must be VISIBLE PIXELS in the decisions list, not markup
       somewhere behind something — this product's own standing rule about a
       verb;
     · it must sit ABOVE the approvals and signing turns it shares that list
       with, which is a claim about document order on a rendered page;
     · the fold and the three acts are PRESSES — a handler that is attached is
       not a handler that lands;
     · and js/ai.js cannot be loaded in the node world at all, so the risk step
       and the brief only ever run for real HERE.

   Run: node test/chromium/auto-triage-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');

const OUT = path.join(__dirname, 'shots', 'auto-triage');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + JSON.stringify(detail) : ''}`);
};
const pause = ms => new Promise(r => setTimeout(r, ms));

/* A RECEIVED CONTRACT WITH SOMETHING IN IT TO FIND. Long enough to clear the
   120-character floor both readers apply, and carrying two plain obligations
   and a governing law that is not home — so the standards check and the
   obligation scan each have a real answer rather than an empty one. */
const TEXT =
  'This Supply Agreement is made between Acme Trading Ltd and Nordkust Industri AB. '
+ 'The Buyer shall pay each undisputed invoice within sixty (60) days of receipt. '
+ 'The Supplier shall submit a quarterly volume forecast within 10 days of each quarter end. '
+ 'The Supplier shall maintain product liability insurance throughout the term. '
+ 'This Agreement is governed by the laws of California and continues for 24 months. ';

/* ---- HOW MANY READINGS, AND HOW MANY TILES ----
   Read off the product's own two tables rather than typed, so a sixth reading
   added tomorrow moves these claims with it instead of leaving them quietly
   describing five. TRIAGE_HEADS IS the tile table (the free risk reading
   deliberately draws none; FILED draws one and is not a reading). */
let STEP_COUNT = 5, TILE_COUNT = 5;

const SEED = t => {
  const c = { id: 'MK-407', name: 'Nordkust supply agreement', counterparty: 'Nordkust Industri AB',
    status: 'Under Review', source: 'upload', folder: 'proc', value: 78000000,
    valueType: 'estimated', template: null, fields: {}, metadata: {}, obligations: [],
    audit: [], rounds: [], versions: [], signatures: [], comments: [], changes: [],
    owner: { id: 'u1', name: 'Wanjiru Kamau' },
    upload: { name: 'Supply_Agreement_v3.docx', extractedText: t } };
  state.contracts.unshift(c);
  return c.id;
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati();
  await seedWorkspace(h);
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  /* THE ONLY PLACE "IT IS NOT RUN TWICE" CAN BE ASKED. A source check sees the
     early return; only a real page can say whether pressing the row reaches the
     provider again. */
  let obligCalls = 0;
  page.on('request', r => { if (/\/api\/ai\/obligations/.test(r.url())) obligCalls++; });
  /* A BUILD WITHOUT THE FEATURE MUST REPORT, NEVER ABORT. Three of the driven
     halves below CALL the runner rather than merely look for its markup, so on
     a page that has never heard of it they throw and take every check after
     them with them — and a file that stops at check four proves nothing about
     the twenty-two it never reached. Run through here they hand back the
     fallback, each check FAILS and says so, and the blocked call is named once
     at the end. */
  const blocked = [];
  const drive = async (fn, arg, fallback) => {
    try { return arg === undefined ? await page.evaluate(fn) : await page.evaluate(fn, arg); }
    catch (e) { blocked.push(String(e && e.message || e).split('\n')[0]); return fallback; }
  };
  /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "I do not want jambo to read a contract twice when i load it … when you upload a new contract or when you create a new agreement, the [notes] do not appear until the contract is read … add a plan if you want or not then it reads"):
     nothing is read on arrival; a new contract waits on its Plan tab, and the ONE read starts on a person's press. This
     presses it as a reader does — the Plan tab's "Read without a plan" — and waits, bounded, for the reading to land. */
  const readByPress = async cid => {
    await drive(i => { if (i && typeof pdOpenOnHome === 'function'){ pdOpenOnHome(i, 'plain'); pdSetTab('plan'); renderIntelDock(); } }, cid);
    let pressed = false;
    for (const end = Date.now() + 6000; Date.now() < end && !pressed; ){
      pressed = await drive(() => { const b = document.querySelector('#ig-dock [data-pd2-plan-read]'); if (!b || b.disabled) return false; b.click(); return true; }, undefined, false);
      if (!pressed) await pause(150);
    }
    let landed = false;
    for (const end = Date.now() + 30000; pressed && Date.now() < end && !landed; ){
      landed = await drive(i => { const c = getContract(i); return !!(c && c.triage && c.triage.at && !c._triaging && !readOnceBusy(c)); }, cid, false);
      if (!landed) await pause(200);
    }
    return { pressed, landed };
  };

  try {
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await pause(600);
    await page.fill('#li-email', 'admin@example.co.ke');
    await page.fill('#li-pass', 'adminpassword1');
    await page.click('#li-go');
    await pause(2400);

    /* ============ 0 · THE CONTROL — the machinery is on the page ============ */
    const have = await page.evaluate(() => ({
      run: typeof triageRun, cards: typeof triageCards, tiles: typeof triageTiles,
      scan: typeof runScan, brief: typeof runContractBrief,
    }));
    check('0a · the runner and the two readings the node world cannot load are here',
      have.run === 'function' && have.cards === 'function'
      && have.scan === 'function' && have.brief === 'function', have);

    /* ============ 1 · THE TICK-BOX ============ */
    /* DRIVEN THROUGH THE REAL FILE INPUT, because the row is only drawn once a
       document has been read — with no file there is nothing to offer. */
    await page.evaluate(() => { if (typeof openUploadModal === 'function') openUploadModal(); });
    await pause(700);
    const before = await page.evaluate(() => !!document.getElementById('up-triage'));
    check('1a · with no file chosen the row is not drawn — nothing to offer',
      before === false, { drawn: before });
    const buf = Buffer.from(TEXT, 'utf8');
    const fileInput = await page.$('#up-file');
    if (fileInput) await fileInput.setInputFiles({ name: 'Supply_Agreement_v3.txt',
      mimeType: 'text/plain', buffer: buf });
    await pause(2600);
    await page.screenshot({ path: path.join(OUT, '01-confirm.png'), fullPage: true });
    /* RE-POINTED (f1120, the one edit pop-up): the tick is on the confirm's second step, Filing — Next shows it */
    await page.click('#up-next').catch(() => {});
    const box = await page.evaluate(() => {
      const el = document.getElementById('up-triage');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const lab = el.closest('label');
      return { checked: el.checked, w: Math.round(r.width), h: Math.round(r.height),
        txt: lab ? lab.textContent.replace(/\s+/g, ' ').trim() : '' };
    });
    /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "I do not want jambo to read a contract twice when i load it … when you upload a new contract or when you create a new agreement, the [notes] do not appear until the contract is read … add a plan if you want or not then it reads"): the
       box would promise a read that never happens on arrival, so with a file chosen it is NOT drawn on the confirm screen —
       the read is chosen on the contract's Plan tab. The CONTROL is that the confirm screen really holds the file (its
       File contract button is there), so "no box" is not satisfied by a screen that never drew. */
    const confirm = await page.evaluate(() => ({ file: [...document.querySelectorAll('button')].some(x => /File contract|Arkivera avtal/i.test(x.textContent || '')),
      /* the box's own words, read off the product's book, so a renamed line cannot pass this quietly */
      promise: [i18t('ct_triage_optin'), i18t('ct_triage_optin_sub')].some(w => !!w && w.length > 8 && ((document.getElementById('modal-root') || document.body).textContent || '').includes(w)) }));
    check('1b · with a file chosen the confirm screen draws no read-on-arrival box',
      box === null && confirm.file === true, { box, confirm });
    check('1c · and nothing on it promises a read on arrival',
      confirm.file === true && confirm.promise === false, confirm);
    check('1d · the box\'s words are not drawn anywhere on the page',
      box === null && !(await page.evaluate(() => !!document.querySelector('#up-triage, label[for="up-triage"]'))), { box });
    await page.evaluate(() => { if (typeof closeModal === 'function') closeModal(); });
    await pause(400);

    /* The two counts, off the page's own tables. A build that has neither
       keeps the numbers above, which are this commit's, so a missing table
       reports a failed claim rather than passing vacuously. */
    const tables = await drive(() => ({
      steps: (typeof TRIAGE_STEPS !== 'undefined') ? TRIAGE_STEPS.length : null,
      heads: (typeof TRIAGE_HEADS !== 'undefined') ? Object.keys(TRIAGE_HEADS).length : null,
    }), undefined, { steps: null, heads: null });
    if (tables.steps) STEP_COUNT = tables.steps;
    if (tables.heads) TILE_COUNT = tables.heads;

    /* ============ 2 · THE RUN, FOR REAL ============ */
    /* No Copilot key on this server, so the brief and the standards check will
       refuse — which is the point of 2c: the run must still complete, the risk
       scan must still land, and NOTHING may be toasted. */
    const id = await page.evaluate(SEED, TEXT);
    const toastsBefore = await page.evaluate(() =>
      document.querySelectorAll('#toast-root > *').length);
    const ran = await drive(async cid => {
      const c = state.contracts.find(x => x.id === cid);
      await triageRun(c);
      const t = triageOf(c);
      return { steps: Object.fromEntries(Object.entries(t.steps).map(([k, v]) => [k, !!v.ok])),
        obligationsOnRecord: (c.obligations || []).length,
        held: ((t.steps.oblig && t.steps.oblig.found) || []).length,
        scanned: !!c.scan, seen: !!t.seenAt };
    }, id, { steps: {}, obligationsOnRecord: -1, held: -1, scanned: false, seen: null });
    /* FIVE SINCE 17 Sep 2026 — filling the open blanks is the fifth reading
       and runs last, because it is the only one that changes the paper.
       Counted off the product's own list rather than typed, so a sixth cannot
       leave this claim quietly describing five. */
    check('2a · the run completes and every step records an answer',
      Object.keys(ran.steps).length === STEP_COUNT, ran.steps);
    check('2b · the free reading really ran — c.scan is on the record',
      ran.scanned === true, { scanned: ran.scanned });
    const toastsAfter = await page.evaluate(() =>
      document.querySelectorAll('#toast-root > *').length);
    check('2c · and a refusal raised NO toast — four red boxes for one upload is the fault',
      toastsAfter <= toastsBefore, { before: toastsBefore, after: toastsAfter });
    check('2d · nothing was acknowledged by running it',
      ran.seen === false, { seen: ran.seen });
    check('2e · and the page did not throw',
      errors.length === 0, errors.slice(0, 3));

    /* ============ 3 · IT IS OFF HOME ============ */
    /* REVERSED IN PLACE 9 Sep 2026 — owner-ruled: *"delete the 4 cards from the
       home page and simply land in the key terms page when you upload with the
       boxes attached."* Sections 3, 4, 5 and 6 measured that card: its pixels,
       its fold, its acts and its could-not-read state. NONE of those claims was
       wrong; their SUBJECT moved to the contract's own Key terms tab, and every
       one of them is re-pointed there in section 8 rather than deleted. What is
       left here is the reversal itself, which has to be measured on the page
       and not read off the source: a row can be absent from a list and still
       drawn by something else. */
    await page.evaluate(() => setView('dashboard'));
    await pause(1200);
    await page.screenshot({ path: path.join(OUT, '02-home-no-card.png'), fullPage: true });
    const onHome = await drive(cid => {
      const el = document.querySelector(`[data-tri-row="${cid}"]`);
      const anyRow = document.querySelectorAll('[data-tri-row]').length;
      const anyTile = document.querySelectorAll('.hm-tri-tile').length;
      /* RE-POINTED IN PLACE 24 Sep 2026 (Young: "instead of needs your
         decision, delete it and replace with prepared for you", then "Build
         it"): the decisions list this card used to lead LEFT HOME with the
         tiles, by the owner's word. What 3c guards is unchanged — taking the
         reading's card away did not take the page's own work with it — and
         the page's own work is the Map now. */
      /* RE-POINTED IN PLACE 3 Oct 2026 (Young: Home is the board and the map):
         the page's own work is Your book on the board now. */
      const map = document.querySelector('#hb-board .hb-book') || document.getElementById('hm-map');
      return { forThis: !!el, anyRow, anyTile,
        listStillDraws: !!(map && map.getBoundingClientRect().height > 40) };
    }, id, { forThis: true, anyRow: 1, anyTile: 4 });
    check('3a · Home draws no triage row for a contract that was just read',
      onHome.forThis === false, onHome);
    check('3b · and none for any contract, so the four tiles live in one place',
      onHome.anyRow === 0 && onHome.anyTile === 0, onHome);
    check('3c · the page\'s own card (Your book on the board, since 3 Oct) is still there',
      onHome.listStillDraws === true, onHome);

    /* ============ 7 · THE JOURNEY, FROM THE BUTTON ============ */
    /* THE GAP THAT LET A REAL DEFECT SHIP. Every other section here CALLS
       triageRun on a contract it seeded itself — which proves the reader
       works from a state nobody arrives in, and proves nothing about whether
       pressing "File contract" reaches it. Owner-reported: the box was ticked,
       the reading ran, and the brief came back "Contract not found" on every
       real upload, because persist() is debounced 400ms and the brief route
       looks the row up before it reads a word. Nothing in this file could see
       it. So this section starts where the reader starts. */
    await page.evaluate(() => { if (typeof openUploadModal === 'function') openUploadModal(); });
    await pause(700);
    const fi2 = await page.$('#up-file');
    if (fi2) await fi2.setInputFiles({ name: 'Received_From_Them.txt',
      mimeType: 'text/plain', buffer: Buffer.from(TEXT, 'utf8') });
    await pause(2600);
    const nBefore = await page.evaluate(() => state.contracts.length);
    const filed = await drive(() => {
      const b = [...document.querySelectorAll('button')]
        .find(x => /File contract|Arkivera avtal/i.test(x.textContent || ''));
      if (!b) return { pressed: false };
      b.click(); return { pressed: true };
    }, undefined, { pressed: false });
    check('7a · "File contract" is a real button on the confirm screen',
      filed.pressed === true, filed);
    await pause(1500);
    const madeIt = await drive(n => {
      const c = state.contracts[0];
      return { made: state.contracts.length > n, source: c && c.source,
        started: !!(c && (c.triage || c._triaging)) };
    }, nBefore, { made: false, started: false });
    /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "I do not want jambo to read a contract twice when i load it … when you upload a new contract or when you create a new agreement, the [notes] do not appear until the contract is read … add a plan if you want or not then it reads"): pressing it files the contract and reads NOTHING — it waits for its one read (readFirst), on its Plan tab */
    const waitsOf = () => drive(() => { const c = state.contracts[0];
      return { readFirst: !!(c && c.readFirst), tab: typeof pdTab === 'function' ? pdTab() : null, plan: !!document.querySelector('#ig-dock .pd2-plan[data-pd2-plan="none"]') }; }, undefined, {});
    let waits = await waitsOf();
    for (const end = Date.now() + 8000; Date.now() < end && !(waits.tab === 'plan' && waits.plan); ){ await pause(150); waits = await waitsOf(); }
    check('7b · pressing it files the contract and reads nothing yet — it waits on its Plan tab for its one read',
      madeIt.made === true && madeIt.source === 'upload' && madeIt.started === false && waits.readFirst === true && waits.tab === 'plan' && waits.plan === true, Object.assign({}, madeIt, waits));
    const read7 = await readByPress(await drive(() => state.contracts[0] && state.contracts[0].id, undefined, null));
    check('7b2 · the Plan tab\'s "Read without a plan" is the press that reads it, and the reading lands', read7.pressed && read7.landed, read7);
    /* THE REPORTED FAULT ITSELF. Asserted as the exact refusal rather than as
       "the brief succeeded", so it stays true on a workspace with no Copilot
       key — there the brief refuses for its own honest reason, and THAT is a
       different answer from the record not being there at all. */
    const readOk = await drive(() => {
      const t = state.contracts[0] && state.contracts[0].triage;
      if (!t) return { ran: false };
      const why = k => (t.steps[k] && t.steps[k].why) || '';
      return { ran: true, brief: t.steps.brief && t.steps.brief.ok,
        notFound: Object.keys(t.steps).filter(k => /not found|finns inte/i.test(why(k))),
        whyBrief: why('brief').slice(0, 60) };
    }, undefined, { ran: false, notFound: ['(never ran)'] });
    check('7c · and no reading is refused because the record is not on the server yet',
      readOk.ran === true && readOk.notFound.length === 0, readOk);

    /* ============ 8 · WHAT HaTi READ, ON THE CONTRACT ============ */
    /* Owner-ruled 9 Sep 2026 off three drawn options. Section 7 has just filed
       a contract through the real button, so the reader is standing exactly
       where an upload leaves them. TWO CLAIMS ONLY A RENDERED PAGE CAN ANSWER:
       the strip is VISIBLE PIXELS above the Key terms card, and the Document
       tab keeps every one of its own — which is the six questions' one
       absolute refusal, and the reason this draws on Key terms alone. */
    /* PRESSED, NOT CALLED. roomGoTab takes the CONTRACT first and is not a
        global in the real app — it is a module function — so a call from here
        does nothing at all and every measurement after it reads a hidden pane.
        The tab button is what a reader presses and it is what this presses. */
    /* RE-POINTED 14 Oct 2026 (the one-page Home plan, stage 2, owner picked
       "Form"): an upload now lands on Home's paper with Jambo's panel on Fill
       in, so the room is opened here, as a reader opens it, before its
       Overview is measured. */
    await drive(() => { const c = state.contracts[0]; if (c && window.openWorkspace) openWorkspace(c.id, { room: true }); });
    await pause(900);
    await drive(() => { const b = document.querySelector('#ws-tabs [data-ws-tab="terms"]');
      if (b) b.click(); });
    await pause(900);
    await page.screenshot({ path: path.join(OUT, '08-kt-strip.png'), fullPage: false });
    const strip = await drive(() => {
      const e = document.getElementById('kt-triage');
      if (!e) return { drawn: false };
      const r = e.getBoundingClientRect();
      const pane = document.querySelector('[data-ws-pane="terms"]');
      /* RE-POINTED IN PLACE 1 Oct 2026 (Read Down): the card the strip sits
         above is the Overview's one sheet; #kt-rows is an empty marker in it
         that paints nothing now, so it has no top to measure. */
      const kt = document.getElementById('kt-overview');
      const ktTop = kt ? kt.getBoundingClientRect().top : -1;
      return { drawn: true, w: Math.round(r.width), h: Math.round(r.height),
        top: Math.round(r.top), ktTop: Math.round(ktTop),
        inPane: !!(pane && pane.contains(e)),
        tiles: e.querySelectorAll('.kt-tri-tile').length,
        txt: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 120) };
    }, undefined, { drawn: false });
    check('8a · the strip is visible pixels on the room\'s Overview',
      strip.drawn === true && strip.w > 200 && strip.h > 30 && strip.inPane === true,
      strip);
    check('8b · above the Key terms card, not beside or under it',
      strip.drawn === true && strip.ktTop > strip.top,
      { strip: strip.top, keyTerms: strip.ktTop });
    /* FIVE TILES SINCE 17 Sep 2026 (the fill reading draws its own) plus
       FILED, which is what the +1 is. */
    check('8c · and it carries a tile per reading, borrowed from the same reading',
      strip.tiles === TILE_COUNT, { tiles: strip.tiles, want: TILE_COUNT, txt: strip.txt });
    /* THE REFUSAL, MEASURED. A strip above the tab content pushes what is under
       it down; on the Document tab that is the agreement, and the contract's
       pixels are the one thing the six questions refuse outright. */
    const doc = await drive(() => {
      const t = document.querySelector('#ws-tabs [data-ws-tab="docs"]');
      if (t) t.click();
      const pane = document.querySelector('[data-ws-pane~="docs"]');
      const e = document.getElementById('kt-triage');
      return { inDocPane: !!(pane && e && pane.contains(e)),
        visibleHere: !!(e && e.offsetParent && e.getBoundingClientRect().height > 0
          && pane && getComputedStyle(pane).display !== 'none'
          && pane.contains(e)) };
    }, undefined, { inDocPane: true, visibleHere: true });
    check('8d · and it never draws on the tab that shows the agreement',
      doc.inDocPane === false && doc.visibleHere === false, doc);
    await drive(() => { const b = document.querySelector('#ws-tabs [data-ws-tab="terms"]');
      if (b) b.click(); });
    await pause(700);
    /* RE-POINTED FROM THE HOME CARD, which sections 3-6 used to measure: the
       claims are the same and only the surface moved. */
    const detail = await drive(() => {
      const e = document.getElementById('kt-triage');
      if (!e) return null;
      const t = [...e.querySelectorAll('.kt-tri-tile')].map(x => ({
        head: (x.querySelector('.kt-tri-th') || {}).textContent || '',
        td: (x.querySelector('.kt-tri-td') || {}).textContent || '' }));
      return { t, acts: e.querySelectorAll('[data-tri-act]').length,
        txt: e.textContent.replace(/\s+/g, ' ') };
    }, undefined, null);
    /* RE-POINTED 4 Oct 2026 (Young: "we replace the automatic scan for
       'filed' ... with the risk scan so the scan is never missed"). The scan
       ran first on arrival all along; its tile now takes Filed's place. */
    check('8f · the RISKS FOUND tile takes Filed\'s place and names what it found',
      !!(detail && !detail.t.some(x => /Filed|Arkiverat/.test(x.head))
        && detail.t.some(x => /Risks found|No risks found|Risker hittade|Inga risker hittade/.test(x.head))),
      detail && detail.t.map(x => x.head.trim()));
    check('8g · and no tile claims to know who signs',
      !!(detail && !/signing route|signeringsordning/i.test(detail.txt)),
      detail && detail.txt.slice(0, 90));
    check('8h · it carries no acts — every one of Home\'s got you TO the contract',
      !!(detail && detail.acts === 0), detail && { acts: detail.acts });

    /* AN ACT, NOT A RENDER — and Home's own stamp, so putting it away here puts
       it away there. Driven, because a handler that is attached is not a
       handler that lands. */
    const put = await drive(() => {
      const b = document.getElementById('kt-tri-done');
      if (!b) return { pressed: false };
      b.click();
      return { pressed: true, gone: !document.getElementById('kt-triage'),
        seen: !!((state.contracts[0].triage || {}).seenAt) };
    }, undefined, { pressed: false });
    /* ============ 8l · THE READING IS OFFERED, NOT MADE AGAIN ============ */
    /* Owner-reported: the strip said "20 obligations found" and the Checks row
       beside it said "Run →", so pressing it paid for the same reading twice.
       The harness's provider proposes none, so the held list is seeded onto the
       step the run produced — what is measured is the OFFER, the press and the
       spend, none of which depend on who found them. */
    await drive(() => {
      const c = state.contracts[0];
      c.triage.steps.oblig = { ok: true, found: [
        { desc: 'Quarterly volume forecast', due: '2026-12-31' },
        { desc: 'Maintain product liability insurance' }] };
      const t = document.querySelector('#ws-tabs [data-ws-tab="docs"]');
      if (t) t.click();
    });
    await pause(900);
    /* RE-POINTED 5 Oct 2026 (the Thread): the Checks card is gone from the
       Document tab. A held reading is a VERDICT ("2 proposed"), so the Thread
       draws no "not yet read · Run" for obligations; the room's door onto the
       funnel is the Obligations tab's own Find, which offers the held list
       before it spends. */
    await drive(() => docThreadPaint(state.contracts[0]));
    await pause(400);
    const rowBefore = await drive(() => {
      const v = checkVerdict(state.contracts[0], 'oblig');
      return { label: v ? String(v.label) : '(no verdict)', unrun: document.querySelectorAll('#doc-thread .doc-th-unrun [data-room-check="oblig"]').length };
    }, undefined, { label: '(blocked)', unrun: -1 });
    check('8l · the verdict says a reading is waiting, and the Thread offers no second "Run"',
      /proposed|föreslag/i.test(rowBefore.label) && rowBefore.unrun === 0, rowBefore);
    const callsBefore = obligCalls;
    await drive(() => { roomGoTab(state.contracts[0], 'oblig'); });
    /* RE-POINTED 23 Nov 2026 (Duties, end to end: ONE DOOR, the contract's Duties page; every duty through the sheet,
       no mass add): roomGoTab(c,'oblig') opens the Duties page, which lists the held reading under To decide at once —
       no Find, no second reading; each is added through the sheet over the page (whose chosen, Add duty). */
    const until = async (fn, ms, arg) => { const end = Date.now() + ms;
      while (Date.now() < end){ if (await drive(fn, arg, false)) return true; await pause(150); } return false; };
    await until(() => document.querySelectorAll('#dtp tr.dtp-r').length >= 1, 6000);
    const dlg = await drive(() => {
      const m = document.querySelector('#dtp');
      return m ? { rows: m.querySelectorAll('tr.dtp-r[data-dtp-decide]').length, ticks: m.querySelectorAll('input[type=checkbox]').length,
        txt: m.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) } : { rows: 0, ticks: -1, txt: '' };
    }, undefined, { rows: 0, ticks: -1, txt: '' });
    check('8m · opening the Obligations tab lands on the Duties page with the found list to decide, not a scan',
      dlg.rows === 2 && dlg.ticks === 0, dlg);
    check('8n · and it costs NOTHING — the reading is not made a second time',
      obligCalls - callsBefore === 0, { calls: obligCalls - callsBefore });
    let ticked = await drive(() => { const b = document.querySelector('#dtp [data-dtp-first]'); if (b) b.click(); return !!b; }, undefined, false);
    for (let k = 0; k < 2 && ticked; k++){
      ticked = await until(() => !!document.querySelector('.dts-ov #of-save'), 4000)
        && await drive(() => { const w = document.querySelector('.dts-ov [data-of-party="ours"]'); if (w) w.click();
          const s = document.querySelector('.dts-ov #of-save'); if (!w || !s || s.disabled) return false; s.click(); return true; }, undefined, false);
      if (ticked) await until(n => (state.contracts[0].obligations || []).length >= n, 4000, k + 1);
      await pause(300);
    }
    await until(() => triageHeldObligations(state.contracts[0]).length === 0, 4000);
    const settled = await drive(() => ({
      filed: (state.contracts[0].obligations || []).length,
      held: triageHeldObligations(state.contracts[0]).length }),
      undefined, { filed: 0, held: 9 });
    check('8o · each added through the sheet files it, and the offer empties itself',
      ticked === true && settled.filed === 2 && settled.held === 0, settled);

    /* ============ 8i · A CONTRACT IT COULD NOT READ ============ */
    /* Section 6's claims, on the surface that draws them now. */
    /* STAGED THROUGH THE REAL UPLOAD, not hand-built. A contract pushed onto
       state.contracts alone does not exist on the SERVER, so opening its room
       draws no panes at all — which is how this check first reported the strip
       missing when what was missing was the room. Section 6 could hand-build
       one because it only ever rendered a card on Home; a claim about the
       contract's own page cannot. A file of pure whitespace reads as no text,
       which is exactly the scanned-lease case. */
    await drive(() => { if (typeof openUploadModal === 'function') openUploadModal(); });
    await pause(700);
    const fi3 = await page.$('#up-file');
    if (fi3) await fi3.setInputFiles({ name: 'Momo_Beach_lease_scan.txt',
      mimeType: 'text/plain', buffer: Buffer.from('   \n  \n   ', 'utf8') });
    await pause(2600);
    await drive(() => {
      const b = [...document.querySelectorAll('button')]
        .find(x => /File contract|Arkivera avtal/i.test(x.textContent || ''));
      if (b) b.click();
    });
    await pause(4000);
    const badId = await drive(() => state.contracts[0] && state.contracts[0].id,
      undefined, null);
    /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "I do not want jambo to read a contract twice when i load it … when you upload a new contract or when you create a new agreement, the [notes] do not appear until the contract is read … add a plan if you want or not then it reads"): its one read is pressed as a reader presses it */
    await readByPress(badId);
    /* the upload lands beside the paper on Home now (stage 2, 14 Oct 2026): its room is opened here */
    await drive(id => { if (id && state.view !== 'workspace' && window.openWorkspace) openWorkspace(id, { room: true }); }, badId);
    await pause(900);
    await drive(() => { const b = document.querySelector('#ws-tabs [data-ws-tab="terms"]');
      if (b) b.click(); });
    await pause(700);
    await page.screenshot({ path: path.join(OUT, '09-could-not-read.png'), fullPage: false });
    const bad = await drive(cid => {
      const e = document.getElementById('kt-triage');
      /* AN ABSENCE THAT REPORTS WHY. This came back a bare null three times
         running and each time the fault was the STAGING, not the strip — a
         contract that exists only in the browser draws no room at all. A probe
         that says "not drawn" and stops sends the next reader after the wrong
         thing. */
      if (!e) return { drawn:false, readAnything:null, bg:null,
        txt:'NOT DRAWN view=' + state.view + ' active=' + state.activeId
          + ' slot=' + !!document.getElementById('kt-triage-slot')
          + ' panes=' + [...document.querySelectorAll('[data-ws-pane]')].map(x=>x.getAttribute('data-ws-pane')).join('|')
          + ' ktrows=' + !!document.getElementById('kt-rows')
          + ' triage=' + !!(state.contracts.find(x=>x.id===cid)||{}).triage
          + ' seen=' + !!(((state.contracts.find(x=>x.id===cid)||{}).triage)||{}).seenAt };
      const c = state.contracts.find(x => x.id === cid);
      return { drawn: true, readAnything: triageReadAnything(c),
        bg: getComputedStyle(e).backgroundColor,
        txt: e.textContent.replace(/\s+/g, ' ').trim() };
    }, badId, null);
    check('8i · a contract nothing could be read from still gets the strip',
      !!bad, bad && bad.txt.slice(0, 110));
    check('8j · and it says so rather than pretending it was checked',
      !!(bad && bad.readAnything === false
         && /could not read|kunde inte läsa/i.test(bad.txt)), bad && bad.txt.slice(0, 90));
    check('8k · drawn apart from the one that arrived read',
      !!(bad && strip.drawn && bad.bg && bad.bg !== 'rgba(0, 0, 0, 0)'),
      bad && { could_not_read: bad.bg });

    /* REVERSED 12 Oct 2026 (owner: "make image 1 permanent so it cannot be
       deleted by Got it"): there is nothing to press, and the strip stays. */
    check('8e · there is no "Got it" — the five cards are permanent',
      put.pressed === false && (await drive(() => !!document.getElementById('kt-triage'), undefined, false)), put);

    /* ============ 10 · THE STRIP AND THE CARD, READ TOGETHER ============ */
    /* Owner-reported 10 Sep 2026: "The Key terms strip and the Contract brief
       card contradict each other." One contract, two boxes, opposite answers.
       THIS IS THE ONE CLAIM ONLY A RENDERED PAGE CAN MAKE — "they agree" is a
       claim about two boxes, and only a page has both.

       THE RECORD IS STAGED, NOT RE-RUN, and that is the point rather than a
       shortcut: the reported note was written by the code of 9 Sep and today's
       code cannot produce it. So the shape is written onto the record and the
       page is re-opened, which is exactly what a reader who opens MK-379 gets.
       `_brief` is deleted because that is the state the note lies about: a note
       claiming a brief the record does not hold. (A cut-short brief IS kept
       since 10 Sep — f280 (7) proves that against a real server — so this is a
       note written by an older run, or one whose keep did not land. Either
       way, the tile may not believe it.) */
    const cid = await drive(() => state.activeId, undefined, null);
    const staged = await drive(id => {
      const c = state.contracts.find(x => x.id === id);
      if (!c) return { staged: false };
      c.triage = { at: new Date().toISOString(), by: 'Young', steps: {
        brief: { ok: true, line: 'This is a logistics contract between two parties.', cut: 'x' },
        risk: { ok: true, open: 0 },
        playbook: { ok: true, dev: 1, miss: 0, cats: ['Payment terms'] },
        oblig: { ok: true, found: [] } } };
      delete c._brief; delete c._hasBrief;
      if (window.openWorkspace) openWorkspace(c.id, { room: true });
      return { staged: true };
    }, cid, { staged: false });
    await pause(900);
    await drive(() => { const b = document.querySelector('#ws-tabs [data-ws-tab="terms"]');
      if (b) b.click(); });
    await pause(600);
    /* THE SECOND BOX IS READ THE BRIEF'S OWN SLOT (re-pointed 8 Oct 2026:
       the brief's card left the Overview with the Constellation page). The
       claims below are about the two boxes AGREEING. */
    await drive(() => { const h = document.querySelector('[data-sec-toggle$=".copilot"]');
      if (h && h.getAttribute('aria-expanded') !== 'true') h.click(); });
    await pause(500);
    await page.screenshot({ path: path.join(OUT, '10-strip-and-card.png'), fullPage: false });
    /* ONE PROBE, BOTH BOXES. Read apart they can each look right. */
    const both = await drive(() => {
      const e = document.getElementById('kt-triage');
      const card = document.getElementById('kt-ov-brief');
      const tile = e ? e.querySelectorAll('.kt-tri-tile')[0] : null;
      const t = x => (x ? x.textContent.replace(/\s+/g, ' ').trim() : '');
      return {
        stripDrawn: !!e, cardDrawn: !!card,
        head: t(tile && tile.querySelector('.kt-tri-th')),
        detail: t(tile && tile.querySelector('.kt-tri-td')),
        tone: tile ? tile.className : '',
        cardWrite: !!(card && card.querySelector('[data-kt-brief="run"]')),
        cardOpen: !!(card && card.querySelector('[data-kt-brief="open"]')),
        cardTxt: t(card) };
    }, undefined, null);
    check('10a · the reported state really is on screen — both boxes drawn',
      !!(both && both.stripDrawn && both.cardDrawn && staged.staged), both);
    check('10b · the strip no longer claims a brief the record does not hold',
      !!(both && /No brief|Ingen sammanfattning/.test(both.head)
         && !/Brief written|Sammanfattning skriven/.test(both.head)),
      both && { head: both.head, detail: both.detail });
    check('10c · and it prints no summary of a brief nobody can open',
      !!(both && !/logistics contract between/.test(both.detail)
         && !/cut short|klipptes/.test(both.detail)),
      both && both.detail);
    check('10d · the way forward is on it',
      !!(both && /None on file|Ingen finns sparad/.test(both.detail)),
      both && both.detail);
    check('10e · and the card beside it says the same thing',
      !!(both && both.cardWrite === true && both.cardOpen === false),
      both && { write: both.cardWrite, open: both.cardOpen });

    /* THE MIRROR, and it is what the reader gets NEXT: write the brief from the
       card and the tile turns green by itself — which it could never do while
       it read a note written once at upload. THE NOTE IS TODAY'S SHAPE HERE —
       a cut-short run records not-done with its reason — so the tile can only
       be green because there is a brief, and can only carry that line because
       it read the brief rather than the note. Staged, because the harness's
       provider writes no brief. */
    const after = await drive(id => {
      const c = state.contracts.find(x => x.id === id);
      if (!c) return null;
      c.triage.steps.brief = { ok: false,
        why: 'The answer was cut short, so it was not kept — write the brief again.' };
      c._brief = { at: new Date().toISOString(),
        data: { overview: 'A haulage contract for the northern route.' } };
      if (window.openWorkspace) openWorkspace(c.id, { room: true });
      return { ok: true };
    }, cid, null);
    await pause(900);
    await drive(() => { const b = document.querySelector('#ws-tabs [data-ws-tab="terms"]');
      if (b) b.click(); });
    await pause(600);
    /* THE SECOND BOX IS READ THE BRIEF'S OWN SLOT (re-pointed 8 Oct 2026:
       the brief's card left the Overview with the Constellation page). The
       claims below are about the two boxes AGREEING. */
    await drive(() => { const h = document.querySelector('[data-sec-toggle$=".copilot"]');
      if (h && h.getAttribute('aria-expanded') !== 'true') h.click(); });
    await pause(500);
    const both2 = await drive(() => {
      const e = document.getElementById('kt-triage');
      const card = document.getElementById('kt-ov-brief');
      const tile = e ? e.querySelectorAll('.kt-tri-tile')[0] : null;
      const t = x => (x ? x.textContent.replace(/\s+/g, ' ').trim() : '');
      return { head: t(tile && tile.querySelector('.kt-tri-th')),
        detail: t(tile && tile.querySelector('.kt-tri-td')),
        cardOpen: !!(card && card.querySelector('[data-kt-brief="open"]')) };
    }, undefined, null);
    check('10f · a brief written later turns the tile green by itself',
      !!(after && both2 && /Brief written|Sammanfattning skriven/.test(both2.head)),
      both2 && both2.head);
    check('10g · its line is the brief’s own',
      !!(both2 && /haulage contract/.test(both2.detail)), both2 && both2.detail);
    check('10h · and the note’s refusal is not printed over a brief that is there',
      !!(both2 && !/cut short|klipptes|again/i.test(both2.detail)), both2 && both2.detail);
    check('10i · and the card agrees, again',
      !!(both2 && both2.cardOpen === true), both2 && { open: both2.cardOpen });

    /* ============ 11 · A CUT-SHORT BRIEF IS KEPT, AND SAID TO BE PARTIAL ====
       (owner-reported 10 Sep 2026, two halves of one screen.)

       "The strip says No brief while the card beside it opens a complete
       brief" — the reader had pressed Write the brief after the upload's own
       run failed, it worked, and the strip never noticed. The tile has read
       the record live since 10 Sep, so it had the right answer the moment it
       was drawn; NOTHING WAS DRAWING IT. And: "the brief is written and
       readable; refresh and the card is back to Not written yet" — a cut-short
       answer was deliberately not kept.

       DRIVEN, BECAUSE "THEY AGREE" IS A CLAIM ABOUT TWO BOXES and only a
       rendered page has both — and because the fault is a REPAINT, which no
       source check can see. The provider is stood in for at the route, exactly
       as startScriptedAi stands in for it elsewhere: everything from the
       button's own handler inward is the product's. */
    const staged11 = await drive(id => {
      const c = state.contracts.find(x => x.id === id);
      if (!c) return null;
      /* The reported state: auto-triage ran at upload and the brief FAILED. */
      c.triage = { at: new Date().toISOString(), by: 'Young', steps: {
        brief: { ok: false, why: 'Jambo request failed: fetch failed' },
        risk: { ok: true, open: 0 },
        playbook: { ok: true, dev: 1, miss: 0, cats: ['Payment terms'] },
        oblig: { ok: true, found: [] } } };
      delete c._brief; delete c._hasBrief;
      delete (c.triage || {}).seenAt;
      state.aiConfigured = true;
      if (window.openWorkspace) openWorkspace(c.id, { room: true });
      return { ok: true };
    }, cid, null);
    await pause(900);
    await drive(() => { const b = document.querySelector('#ws-tabs [data-ws-tab="terms"]');
      if (b) b.click(); });
    await pause(600);
    /* THE SECOND BOX IS READ THE BRIEF'S OWN SLOT (re-pointed 8 Oct 2026:
       the brief's card left the Overview with the Constellation page). The
       claims below are about the two boxes AGREEING. */
    await drive(() => { const h = document.querySelector('[data-sec-toggle$=".copilot"]');
      if (h && h.getAttribute('aria-expanded') !== 'true') h.click(); });
    await pause(500);
    const read11 = () => drive(() => {
      const e = document.getElementById('kt-triage');
      const card = document.getElementById('kt-ov-brief');
      const tile = e ? e.querySelectorAll('.kt-tri-tile')[0] : null;
      const t = x => (x ? x.textContent.replace(/\s+/g, ' ').trim() : '');
      return { head: t(tile && tile.querySelector('.kt-tri-th')),
        detail: t(tile && tile.querySelector('.kt-tri-td')),
        cardTxt: t(card),
        cardWrite: !!(card && card.querySelector('[data-kt-brief="run"]')),
        cardOpen: !!(card && card.querySelector('[data-kt-brief="open"]')) };
    }, undefined, null);
    const before11 = await read11();
    check('11a · the reported starting state — no brief, on both boxes (control)',
      !!(staged11 && before11 && /No brief|Ingen sammanfattning/.test(before11.head)
         && before11.cardWrite === true && before11.cardOpen === false),
      before11 && { head: before11.head, write: before11.cardWrite });

    /* The provider, stood in for at the route. stopReason max_tokens is what a
       thorough brief really hits, and the flag is what the record now keeps. */
    await ctx.route('**/api/ai/brief', route => route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({ brief: { v: 1, at: new Date().toISOString(), by: 'Jambo',
        inputHash: 'h', truncated: true,
        data: { overview: 'A haulage contract for the northern route, running a year.',
          watchouts: [], unusual: [], term: {}, money: {} } },
        notice: 'Jambo answer was longer than the space allowed.' }) }));
    await drive(() => { const b = document.querySelector('#kt-ov-brief [data-kt-brief="run"]');
      if (b) b.click(); });
    await pause(1400);
    await page.screenshot({ path: path.join(OUT, '11-partial-brief.png'), fullPage: false });
    const after11 = await read11();
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the press lands the brief on THE ONE BRIEF PAGE
       in the middle beside the paper (pd2BriefGo / pd2BriefOpen, [data-pd2-brief]); the Key terms strip and card it
       was pressed from leave with it. The claims are read where the brief now stands: written without a reload, said
       to be cut short, and the way forward — write it again — on that same page. */
    const page11 = await drive(() => {
      const el = document.querySelector('[data-pd2-brief]');
      const t = x => (x ? x.textContent.replace(/\s+/g, ' ').trim() : '');
      const shown = x => !!(x && x.getBoundingClientRect().width > 0 && x.getBoundingClientRect().height > 0);
      const again = el ? [...document.querySelectorAll('[data-pd2-br-write], [data-kt-brief="run"]')].find(shown) : null;
      return { up: shown(el), lead: t(el && el.querySelector('.pd2-br-lead')), cut: t(el && el.querySelector('.pd2-br-cut')),
        again: !!again, againTip: again ? (again.getAttribute('title') || again.textContent.trim()) : '' };
    }, undefined, null);
    check('11b · the press really wrote one (control)',
      !!(page11 && page11.up && /northern route/.test(page11.lead)) || !!(after11 && after11.cardOpen === true), page11 || (after11 && { open: after11.cardOpen }));
    check('11c · THE REPORTED FAULT: the page repaints with the brief, no reload',
      !!(page11 && page11.up && /northern route/.test(page11.lead)) || !!(after11 && /Brief written|Sammanfattning skriven/.test(after11.head)),
      page11 ? page11.lead.slice(0, 80) : after11 && after11.head);
    check('11d · and it says the answer was cut short rather than serving half a memo whole',
      !!(page11 && /cut short|klipptes|Part of this|En del av/i.test(page11.cut)) || !!(after11 && /cut short|klipptes/i.test(after11.detail)),
      page11 ? page11.cut : after11 && after11.detail);
    /* RETIRED 16 Nov 2026 (#762): 11e "the card beside it says it too" — two boxes (the Key terms strip and its brief
       card) agreeing is the old look's; the new look draws the brief on one page, whose saying is 11d */
    check('11f · and the way forward is ON the page that says it — write it again',
      !!(page11 && page11.up && page11.again) || !!(after11 && after11.cardWrite === true && after11.cardOpen === true),
      page11 || (after11 && { write: after11.cardWrite, open: after11.cardOpen }));
    await ctx.unroute('**/api/ai/brief');

    /* ============ 12 · A CONTRACT HaTi DREW IS READ TOO ============
       Young ruled it 17 Sep 2026, over a screenshot of a contract's Overview
       reporting five readings as "Not read yet": *"anytime you create a
       agreement, including using the door in image 1, copilot has to read the
       agreement before it lands in overview."*

       EVERY SECTION ABOVE IS AN UPLOAD. Uploads have been read on arrival
       since 9 Sep; what had never been read was a contract HaTi drafted, which
       is six of the seven doors — and no check in this file or anywhere else
       could see it, because every one of them seeds `source:'upload'`. So this
       section creates a contract from a BUILT-IN TEMPLATE, the way the menu's
       first row does, and asks the same questions of it.

       DRIVEN THROUGH THE PRODUCT'S OWN CREATOR rather than by seeding a
       record: what is being measured is that the DOOR reads, and a hand-built
       contract pushed onto state.contracts would prove only that triageRun
       still works. */
    const drew = await drive(() => {
      if (typeof createFromTemplate !== 'function') return { made: false, why: 'no creator' };
      const before = state.contracts.length;
      createFromTemplate('PK');
      const c = state.contracts[0];
      return { made: state.contracts.length > before, id: c && c.id,
        source: c && c.source, template: c && c.template,
        started: !!(c && (c.triage || c._triaging)) };
    }, undefined, { made: false, started: false, why: 'blocked' });
    check('12a · the template door really files a contract',
      drew.made === true && drew.template === 'PK', drew);
    /* THE FAULT ITSELF, as one measurement: a contract nobody uploaded is
       read. Before this work `triageRun` had exactly one caller and this was
       false on every door but the upload. */
    /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "I do not want jambo to read a contract twice when i load it … when you upload a new contract or when you create a new agreement, the [notes] do not appear until the contract is read … add a plan if you want or not then it reads"):
       the drawn contract is NOT read on arrival — it waits, marked for its one read, on its Plan tab; the press reads it,
       every reading the arrival reading ever ran included. */
    /* asked once the save has landed — the moment the old arrival reading would have started (triageAndPaint waits for it) */
    const drewWaits = await drive(async id => { if (typeof flushSaves === 'function') try { await flushSaves(); } catch (_){ /* said elsewhere */ }
      await new Promise(r => setTimeout(r, 0)); const c = state.contracts.find(x => x.id === id);
      return { readFirst: !!(c && c.readFirst), read: !!(c && (c.triage || c._triaging)) }; }, drew.id, {});
    check('12a2 · and nothing is read on arrival: it waits, marked for its one read',
      drew.started === false && drewWaits.readFirst === true && drewWaits.read === false, drewWaits);
    const read12 = await readByPress(drew.id);
    /* back to the room the template door opened, where sections 13-15 measure its strip */
    await drive(id => { if (window.openWorkspace) openWorkspace(id, { room: true }); }, drew.id);
    const drewRead = await drive(id => {
      const c = state.contracts.find(x => x.id === id);
      const t = c && c.triage;
      if (!t) return { ran: false };
      const st = t.steps || {};
      return { ran: true, steps: Object.keys(st).join(','), status: c.status,
        /* THE FIFTH READING, which is the other half of the same ask: the
           open blanks are answered by the time the contract lands. */
        fill: !!(st.fill && st.fill.ok),
        filled: (st.fill && st.fill.filled) || [],
        /* AND THE WORDING IT WAS READ AGAINST IS STAMPED, so the next send
           asks whether it moved rather than paying again. */
        hash: !!t.hash };
    }, drew.id, { ran: false });
    /* THE FAULT ITSELF, as one measurement: a contract nobody uploaded and
       nobody SENT has been read. Asked after the wait rather than the instant
       after the press, because triageAndPaint waits for the save to land
       before it starts — its own note says why — so `c.triage` the same tick
       is a race, not a claim. Still in Draft is what makes it "on arrival". */
    check('12b · and a contract HaTi drew is READ on its one read, still a Draft, not only on send',
      read12.pressed && read12.landed && drewRead.ran === true && drewRead.status === 'Draft', Object.assign({}, read12, drewRead));
    check('12c · every reading runs on it, the fill one included',
      drewRead.ran === true && /fill/.test(drewRead.steps || ''), drewRead);
    check('12d · the open fields are filled in, and the reading names them',
      drewRead.fill === true, drewRead);
    check('12e · and the wording it was read against is stamped on the record',
      drewRead.hash === true, drewRead);
    /* ONCE PER WORDING. Asked of the product's own predicate rather than of a
       counter kept here: a second send that moved no word owes nothing. */
    const again = await drive(id => {
      const c = state.contracts.find(x => x.id === id);
      return { needs: typeof triageNeedsRead === 'function' ? triageNeedsRead(c) : null };
    }, drew.id, { needs: null });
    check('12f · and a send that changed nothing is not paid for twice',
      again.needs === false, again);

    /* ============ 13 · A READING IN FLIGHT TURNS ============
       Young, 17 Sep 2026, ringing the four chips: *"when the copilot is
       reading, make the highlight features active or spinning so someone
       knows something is happening."* The chip held a static "…" and the
       strip repaints only when a step LANDS, so for most of a minute four
       dead grey boxes sat on the page.

       MEASURED, not read off the source: an animation either runs on a
       painted element or it does not, and jsdom resolves neither. The busy
       state is staged with the product's own flag (`_triaging`, what
       triageRun sets for the life of a run) and the strip is repainted
       through its own painter. */
    /* A NEW CONTRACT LANDS ON DETAILS with "Complete the details" over it
       (owner, 12 Oct 2026); the strip is the Overview's, so the reader steps
       there first. */
    await drive(() => { if (document.getElementById('cd-page') && window.closeModal) closeModal();
      /* a new contract lands beside the paper on Home now (stage 2, 14 Oct 2026): its room is opened here */
      if (window.openWorkspace && state.activeId && state.view !== 'workspace') openWorkspace(state.activeId, { room: true });
      if (window.roomGoTab && state.activeId) roomGoTab(getContract(state.activeId), 'terms'); });
    await pause(700);
    const spin = await drive(id => {
      const c = state.contracts.find(x => x.id === id) || state.contracts[0];
      /* WHAT A RUN IN FLIGHT REALLY LOOKS LIKE, and it is the record's own
         shape rather than a flag on its own: triageRun fills `t.steps`
         progressively and holds `_triaging` for the life of the run, so a
         tile is WORKING exactly while its step is still absent. Staged by
         taking the later steps off — one second into a run — and put back
         before this section ends. */
      const keep = JSON.parse(JSON.stringify(c.triage.steps));
      c.triage.steps = { risk: keep.risk };
      c._triaging = true;
      if (typeof paintKtTriage === 'function') paintKtTriage(c);
      const chip = document.querySelector('.kt-tri-chip.is-busy');
      const sp = chip && chip.querySelector('.ob-spin');
      /* since 7 Oct 2026 a finished count may also be risks (is-no) or
         obligations (is-info) — the tone says what it counts */
      const done = document.querySelector('.kt-tri-chip.is-ok, .kt-tri-chip.is-warn, .kt-tri-chip.is-no, .kt-tri-chip.is-info');
      const cs = sp ? getComputedStyle(sp) : null;
      const out = {
        chip: !!chip,
        spinner: !!sp,
        anim: cs ? cs.animationName : null,
        turning: !!(cs && cs.animationName && cs.animationName !== 'none'
          && parseFloat(cs.animationDuration) > 0),
        painted: sp ? Math.round(sp.getBoundingClientRect().width) : 0,
        /* THE CHIP MAY NOT GROW TO HOLD IT — the strip sits above the
           agreement's own card and the row's height is the reader's. */
        busyH: chip ? Math.round(chip.getBoundingClientRect().height) : 0,
        doneH: done ? Math.round(done.getBoundingClientRect().height) : 0,
        ellipsis: /…/.test((chip && chip.textContent) || ''),
        busyTile: !!document.querySelector('.kt-tri-tile[aria-busy="true"]'),
      };
      c.triage.steps = keep;
      delete c._triaging;
      if (typeof paintKtTriage === 'function') paintKtTriage(c);
      return out;
    }, drew.id, { chip: false });
    check('13a · a reading still in flight draws a busy chip', spin.chip === true, spin);
    check('13b · and it holds the product\'s own spinner, not a static mark',
      spin.spinner === true && spin.ellipsis === false, spin);
    /* THE ASK ITSELF, as one measurement: it is really turning. */
    check('13c · which is really animating, on a painted element',
      spin.turning === true && spin.painted > 0, spin);
    check('13d · the chip does not grow to hold it',
      spin.doneH > 0 && spin.busyH === spin.doneH, { busy: spin.busyH, done: spin.doneH });
    check('13e · and the tile says it is busy to a screen reader', spin.busyTile === true, spin);

    /* ======== 14 · THE STRIP IS THE HEADER AND TWO LINES, ALWAYS (Young
       ruled 17 Sep 2026) ========
       *"the card is always fixed at [providing] the header and only two lines
       below it."*

       WHY A BROWSER, AND ONLY A BROWSER. f273 pins the markup and the rule;
       neither can answer this, because the fault was never in one tile. The
       tiles are a grid, the grid stretches every cell to the tallest, and
       "how tall did five cells end up" is a laid-out page's answer. On the
       contract this was reported from they ran 0, 1, 3, 4 and TEN lines, so
       four of the five were tall white boxes with a heading at the top.

       DRIVEN, not staged in markup: a real detail long enough to overflow is
       written onto the record and the product repaints itself. */
    const fixed = await drive(id => {
      const c = (state.contracts || []).find(x => x.id === id);
      const keep = JSON.parse(JSON.stringify(c.triage.steps));
      c.triage.seenAt = null;
      c.triage.steps.oblig = { ok: true, found: [
        { desc: 'Maintain secure, clean, weather-proof warehouse with adequate racking, security systems and material handling equipment' },
        { desc: 'Receive, unload, inspect, tally and record all inbound shipments' },
        { desc: 'Store Goods maintaining proper temperature, humidity and handling protocols' }] };
      /* One tile with nothing to say, so the claim is not satisfied by a
         fixture where every tile happens to be full — that is the case that
         never broke. */
      c.triage.steps.playbook = { ok: true, dev: 0, miss: 0, cats: [] };
      if (typeof paintKtTriage === 'function') paintKtTriage(c);
      const e = document.getElementById('kt-triage');
      const out = e ? {
        stripH: Math.round(e.getBoundingClientRect().height),
        tiles: [...e.querySelectorAll('.kt-tri-tile')].map(t => {
          const td = t.querySelector('.kt-tri-td');
          return { h: Math.round(t.getBoundingClientRect().height),
            tdH: td ? Math.round(td.getBoundingClientRect().height) : null,
            drawn: !!td,
            /* clipped: really cut, rather than merely short enough to fit */
            cut: td ? td.scrollHeight > td.clientHeight + 1 : null,
            hover: !!(td && td.getAttribute('title')),
            words: td ? td.textContent.trim().length : 0 };
        }) } : null;
      /* AND THE SAME STRIP WITH NOTHING LONG IN IT. "Always fixed" is a claim
         about TWO states, so both are measured in one sitting: a page that is
         only ever seen with a long detail on it cannot say whether the height
         moves when there is none. */
      c.triage.steps.oblig = { ok: true, found: [{ desc: 'Pay each invoice.' }] };
      if (typeof paintKtTriage === 'function') paintKtTriage(c);
      const e2 = document.getElementById('kt-triage');
      out.shortH = e2 ? Math.round(e2.getBoundingClientRect().height) : null;
      c.triage.steps = keep;
      if (typeof paintKtTriage === 'function') paintKtTriage(c);
      return out;
    }, drew.id, null);
    const hs = fixed ? [...new Set(fixed.tiles.map(t => t.h))] : [];
    const tds = fixed ? [...new Set(fixed.tiles.map(t => t.tdH))] : [];
    /* THE CLAIM IS THE TWO STATES, not one tidy render. Every tile the same
       height AND the strip the same height with a long detail on it as
       without — which is what "always fixed" means, and the half that a
       single measurement cannot see. At the parent this reads 224 against
       123: the long tile took the whole strip with it. */
    check('14a · every tile is the same height, and the strip does not move with its contents',
      hs.length === 1 && hs[0] > 0 && !!fixed && fixed.stripH === fixed.shortH,
      { heights: hs, withLong: fixed && fixed.stripH, withShort: fixed && fixed.shortH });
    check('14b · and every tile reserves its two lines, empty ones included',
      !!fixed && fixed.tiles.every(t => t.drawn) && tds.length === 1 && tds[0] >= 30 && tds[0] <= 38,
      { bodies: tds, drawn: fixed && fixed.tiles.map(t => t.drawn) });
    check('14c · the fixture really holds a tile with nothing to say',
      !!fixed && fixed.tiles.some(t => t.words === 0),
      fixed && fixed.tiles.map(t => t.words));
    /* THE CAP IS A FACT, NEVER A SILENT TRIM: the one that is really cut says
       so by carrying the whole of itself on the hover — and a tile with
       nothing to say offers no empty tooltip. */
    const long = fixed && fixed.tiles.find(t => t.cut);
    check('14d · a detail too long to fit is cut, and carries the whole of itself on the hover',
      !!long && long.hover === true, long);
    /* THE CONTROL on the claim above: an empty tooltip is a promise of
       something behind a box with nothing behind it. It passes at the parent
       too, where no tile carries a hover at all — it guards this change
       rather than proving it. */
    check('14e · and a tile with nothing to say offers no hover',
      !!fixed && fixed.tiles.filter(t => t.words === 0).every(t => t.hover === false),
      fixed && fixed.tiles.map(t => ({ w: t.words, hover: t.hover })));
    /* THE WHOLE POINT, as one number: the strip that ran ten lines deep is a
       heading and two lines. Measured rather than asserted from the rule,
       because a rule that loses a cascade fight looks perfectly correct. */
    check('14f · so the whole strip is a band, not a page',
      !!fixed && fixed.stripH > 0 && fixed.stripH < 150, fixed && fixed.stripH);

    /* ======== 15 · THE WORDING MOVED PAST A READING (f475, 4 Oct 2026) ====
       A round lands after the brief was written: the strip's brief tile says
       so first and its press is the re-read of THAT reading — the brief
       rewritten with `force`, nothing else run. The reader is stood in for
       (the route is not the claim) and counted, so "nothing is spent without
       the press" is a number. */
    const stale = await drive(async id => {
      const c = (state.contracts || []).find(x => x.id === id);
      c.triage.seenAt = null;
      const was = window.runContractBrief;
      const calls = window._f475calls = [];
      window._f475was = was;
      window.runContractBrief = async (cc, o) => { calls.push(o || {});
        cc._brief = Object.assign({}, cc._brief || {}, { at: new Date().toISOString() }); return cc._brief; };
      c._brief = Object.assign({ data: { overview: 'A short brief about the agreement and its terms.' } }, c._brief || {},
        { at: new Date(Date.now() - 3600e3).toISOString() });
      c.changes = (c.changes || []).concat([{ id: 'chg-stale-1', createdAt: new Date(Date.now() - 60e3).toISOString() }]);
      paintKtTriage(c);
      const tile = document.querySelector('#kt-triage [data-kt-tri-go="reread"][data-kt-tri-key="brief"]');
      const out = { tile: !!tile, before: calls.length,
        td: tile ? (tile.querySelector('.kt-tri-td') || {}).textContent || '' : '',
        go: tile ? (tile.querySelector('.kt-tri-go') || {}).textContent || '' : '',
        title: tile ? tile.getAttribute('title') || '' : '' };
      return out;
    }, drew.id, null);
    await page.screenshot({ path: path.join(OUT, '15-stale-strip.png'), fullPage: false });
    if (stale) Object.assign(stale, await drive(async id => {
      const c = (state.contracts || []).find(x => x.id === id);
      const calls = window._f475calls || [];
      const was = window._f475was;
      const out = {};
      const tile = document.querySelector('#kt-triage [data-kt-tri-go="reread"][data-kt-tri-key="brief"]');
      if (tile) tile.click();
      await new Promise(z => setTimeout(z, 600));
      out.calls = calls.length; out.force = !!(calls[0] && calls[0].force);
      out.after = !!document.querySelector('#kt-triage [data-kt-tri-go="reread"][data-kt-tri-key="brief"]');
      c.changes = c.changes.filter(x => x.id !== 'chg-stale-1');
      window.runContractBrief = was;
      paintKtTriage(c);
      return out;
    }, drew.id, {}));
    check('15a · a reading older than the wording says so on its tile, first',
      !!stale && stale.tile && /wording moved since this was read/i.test(stale.td), stale);
    /* RE-POINTED (owner, 8 Nov 2026: "remove all information related to jambo calls"): no cost is said */
    check('15b · the tile offers the re-read in words, the hover says it reads on the press, no cost, and nothing runs until pressed',
      !!stale && /read again/i.test(stale.go) && /on this press/i.test(stale.title) && !/\bcalls?\b|\bfree\b|costs? nothing/i.test(stale.title) && stale.before === 0, stale);
    check('15c · one press reads THAT reading again, rewritten rather than handed back, and the mark clears',
      !!stale && stale.calls === 1 && stale.force === true && stale.after === false, stale);

    check('9 · and the whole journey raised no page error',
      errors.length === 0, errors.slice(0, 4));

  } catch (e) {
    check('RUN COMPLETED', false, String(e && e.message || e));
  } finally {
    await browser.close();
    await h.stop();
  }
  const pass = results.filter(r => r.pass).length;
  if (blocked.length)
    console.log(`\n(${blocked.length} driven call(s) could not run on this build: ${blocked[0]})`);
  console.log(`\n${pass}/${results.length} checks passed`);
  process.exit(pass === results.length ? 0 : 1);
})();
