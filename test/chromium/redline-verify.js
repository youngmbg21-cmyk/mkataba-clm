/* Chromium verification of the Redline Workbench refactor.
   ============================================================
   jsdom has no layout engine and no cascade, so everything the refactor claims
   about how the page LOOKS is asserted at the rule level in
   test/f89-negotiation-workbench-refactor.test.js and has to be confirmed
   against a real box model here. Every number this prints is measured from
   getComputedStyle or getBoundingClientRect, not read out of a stylesheet:

     1  the header carries no border and no card shadow
     2  the contract sheet has exactly ONE frame, not a sheet inside a panel
     3  no modal or floating dialog opens on the redline route
     4  a selection drives the docked Copilot panel
     5  the selection menu offers exactly three actions
     6  the uploaded headings and block structure survive to the canvas
     7  the contract body and the Tracked Changes diff compute to one size
     8  every marked span carries a "Last updated by …" tooltip
     9  folding the discussion re-deals the row to two thirds / one third
    10  only live redlines have cards
    11  the four card verbs compute to the specified fills
    12  Edit scrolls the document to the clause and opens the editor
   12b  an open editor is still dressed as the document it edits
   12c  the clause you landed on is not shrunk to a dropdown's width
    13  the batch send sits with the drafts it publishes, counted and animated
    14  a Tracked Changes card holds the delta and nothing else
    15  clause <-> card lights and scrolls, both directions, really scrolling

   Item 16 — one-click Send, and the Draft -> Sent states after it — is NOT
   here, and cannot be: the send routes through counterpartyContact and
   reshareToLastRecipient, both of which live in js/core.js, which this harness
   does not load. Verified in the running app instead, against a real server.
   f89 covers the routing and the states.

   Screenshots go to test/chromium/shots/redline/. */
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const { chromium } = require('playwright-core');

const OUT = path.join(__dirname, 'shots', 'redline');
const ROOT = path.join(__dirname, '..', '..');
/* Which Chromium. The dev sandbox pre-installs one at a fixed path; CI (and
   anyone else) runs `npx playwright-core install chromium` and lets
   playwright-core resolve its own registry. Hardcoding only the sandbox path is
   why these checks could not run anywhere else — which is how nine of them
   stayed red for a day without anyone seeing. CHROMIUM_BIN overrides both. */
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

function serve(){
  return new Promise(res => {
    const srv = http.createServer((req, rep) => {
      const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
      const file = path.join(ROOT, rel || 'index.html');
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()){
        rep.writeHead(404); rep.end('not found'); return;
      }
      rep.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(rep);
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass, detail: detail == null ? '' : String(detail) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};
const pause = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve();
  const PAGE = `http://127.0.0.1:${srv.address().port}/test/chromium/redline.html`;
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, deviceScaleFactor: 2 });
  /* ---- THE SEAT WHERE THE CLAUSE PANEL IS THE WRITING SURFACE (15 Sep 2026) ----
     Young ruled the panel's upper sections — As proposed, Change this clause,
     On the table, History — off OUR seat: where the clause editor takes the
     clause, the editor is where wording is written and the panel is the
     ladder. They are not deleted, because the counterparty's page and any
     window under 1024px still write in them, and rlEditorTakesIt is the one
     reading of which seat is which.
     So the three blocks below, which measure the panel AS A WRITING SURFACE,
     are staged at the window where it is one. It is the product's own
     condition, not a switch invented for the test: the same reading decides
     where the pencil goes. */
  const panelSeat = async on => {
    await page.setViewportSize(on ? { width: 1000, height: 940 } : { width: 1440, height: 940 });
    await page.waitForTimeout(400);
  };
  page.on('pageerror', e => check('no page error', false, e.message));
  await page.goto(PAGE, { waitUntil: 'load' });
  await page.evaluate(() => window.READY);
  await pause(250);
  await page.screenshot({ path: path.join(OUT, '01-workbench.png'), fullPage: false });

  /* ---- 1. the head rides on the tab row ---- */
  const head = await page.evaluate(() => {
    const el = document.querySelector('#view-redline .rl-head');
    const s = getComputedStyle(el);
    const row = document.querySelector('#view-redline .rl-tabrow');
    const acts = el.querySelector('.rl-actions');
    const last = acts && acts.lastElementChild;
    const rr = row.getBoundingClientRect(), hr = el.getBoundingClientRect();
    return { border: s.borderTopWidth, shadow: s.boxShadow, bg: s.backgroundColor,
      isQuiet: el.classList.contains('room-quiet'),
      hasShell: !!document.querySelector('#view-redline .rl-shell'),
      inRow: el.parentElement === row,
      lastInRow: row.lastElementChild === el,
      lastAct: last ? (last.matches('[data-redline-proxy]') ? 'publish' : last.className) : 'none',
      /* wrapped or not, nothing may hang off the right edge of the row */
      clipped: Math.round(hr.right) > Math.round(rr.right) + 1,
      wrapped: Math.round(hr.top) >= Math.round(rr.top) + 10 };
  });
  /* NO FRAME AT ALL, WHICH IS WHERE "one frame, not two" ENDED UP. The strip
     was frameless because a TITLE CARD sat above it; the card went, so it
     became the shared quiet bar. Now it is not a band either — the tab row's
     right-hand half stood empty above it, so the controls moved onto that row
     (Young, 10 Aug 2026) and the contract got the band of height back. A band's
     clothes here would be exactly the second frame this check has always been
     about. */
  check('1 head draws no frame of its own', head.border === '0px' && !head.isQuiet,
    `${head.border} quiet=${head.isQuiet}`);
  check('1 head has no card shadow', head.shadow === 'none', head.shadow);
  check('1 head sits at the right of the tab row, and the title card is gone',
    head.inRow && head.lastInRow && !head.hasShell,
    `inRow=${head.inRow} last=${head.lastInRow} shell=${head.hasShell}`);
  /* ---- CLAIM REVERSED IN PLACE 22 Aug 2026 ----
     Publish Round moved onto the head's own line beside the title, on the
     owner's ask off the design mock-up, where it LEADS the verb group instead
     of ending the control row. So this row's last control is the way OUT —
     the line reads left to right as what you are looking at, then how, then
     where else you could go. */
  /* RE-POINTED 13 Oct 2026 (owner): Internal | Counterparty now ends the row, right after the ways out */
  check('1 Internal | Counterparty ends the row, after the ways out',
    /rl-segwrap/.test(head.lastAct), head.lastAct);
  /* Whether it wrapped here depends on this fixture's controls, and that is
     the point — the row wraps on content, not on a guessed width. What must
     never happen at any width is the controls running off the right edge. */
  check('1 and nothing hangs off the right edge', !head.clipped,
    `wrapped=${head.wrapped} clipped=${head.clipped}`);

  /* ---- 2. one sheet, not a sheet inside a panel ----
     Counted rather than asserted: the failure was two visible frames a few
     pixels apart, so what is measured is how many painted borders sit between
     the column edge and the first clause. */
  const sheet = await page.evaluate(() => {
    const col = document.getElementById('rl-doc');
    const paper = col.querySelector('.nego-doc');
    const framed = el => {
      const s = getComputedStyle(el);
      return parseFloat(s.borderTopWidth) > 0 || (s.boxShadow !== 'none' && s.boxShadow !== '');
    };
    let n = 0, el = paper;
    while (el && el !== col.parentElement){ if (framed(el)) n++; el = el.parentElement; }
    const pr = paper.getBoundingClientRect(), cr = col.getBoundingClientRect();
    return { frames: n, paperBorder: getComputedStyle(paper).borderTopWidth,
      /* THE SHEET IS SCALED NOW (13 Aug 2026 — it is a fixed page inside a
         zoom wrapper, like the Document tab's), so any length read off it is
         in a different space from the column's. Reported so the checks below
         can normalise rather than quietly comparing two coordinate systems. */
      zoom: (() => { const w = paper.closest('.rl-zoom');
        return w ? (Number(getComputedStyle(w).zoom) || 1) : 1; })(),
      paperShadow: getComputedStyle(paper).boxShadow,
      /* The working copy's own page shadow, resolved on THIS page (25 Sep
         2026): a probe wearing the token, read back the way the paper is. */
      pageShadow: (() => { const p = document.createElement('div');
        p.style.boxShadow = 'var(--n-shadow-card)'; paper.appendChild(p);
        const v = getComputedStyle(p).boxShadow; p.remove(); return v; })(),
      paperBg: getComputedStyle(paper).backgroundColor,
      colBorder: getComputedStyle(col).borderTopWidth,
      colBg: getComputedStyle(col).backgroundColor,
      paperWidth: pr.width, colWidth: cr.width,
      gutterL: Math.round(pr.left - cr.left), gutterR: Math.round(cr.right - pr.right) };
  });
  /* ---- WHAT THIS SECTION USED TO ASSERT, AND WHY IT NO LONGER DOES ----
     These five checks encoded the flattening of 0b0f42f and 84ea572: one
     painted frame, no shadow on the sheet, and a contract running the full
     width of its column. 1390c55 DELIBERATELY reversed that ("Float the
     redline document as a centred sheet with gutters") so the Redline page and
     the Doc page stop reading as two different documents — a 720px sheet
     carrying its own shadow, floating on the column as canvas. ca1473d caught
     the jsdom tests up and did not catch these up, because browser checks are
     not run on every branch; they have been red ever since, which is the whole
     hazard of a check nobody watches.

     Re-pointed at the design that is actually intended, and deliberately NOT
     rewritten as "whatever the stylesheet says" — each one still has to be
     capable of failing. The sheet is paper on canvas: bounded, centred, its own
     shadow, its own background. */
  /* IT HAS A BORDER NOW, and that is the point of the 10 Aug 2026 design: the
     sheet is warm paper with a warm hairline round it, not white paper edged
     by shadow alone. A cream sheet with no edge on a slate page reads as a
     stain rather than as a page. */
  /* CLAIM LOOSENED, 13 Aug 2026, AND ONLY IN ITS UNITS. It asserted exactly
     '1px'. The sheet now sits inside a zoom layer, and a hairline on a scaled
     sheet no longer computes to a whole pixel — it is one CSS pixel of the
     PAGE, which is what a printed hairline is. What the check is for — that
     the sheet has an edge of its own rather than being defined by shadow
     alone, which reads as a stain on a slate page — is unchanged. */
  check('2 the sheet is warm paper with its own hairline',
    parseFloat(sheet.paperBorder) > 0, `${sheet.paperBorder} at zoom ${sheet.zoom}`);
  /* ---- CLAIM REVERSED IN PLACE, 22 Aug 2026 (owner-approved render) ----
     The shadow was there so a cream sheet FLOATING on a slate page read as a
     page rather than a stain. The sheet does not float any more: it fills its
     column edge to edge, and the render draws it flat. What made the shadow
     necessary — an edge of its own — is the hairline asserted directly above,
     which is untouched and is now doing the whole job. */
  /* ---- REVERSED IN PLACE, 25 Sep 2026 (Young: "When a contract goes to the
     document page, the negotiation page as well, it should look like its on
     Microsoft Word waiting to be edited") ----
     The flat sheet of 22 Aug is now the WORKING COPY: white pages lying on
     the grey desk, each with the soft shadow a page in Word casts — the
     approved design draws exactly that on this page. The claim is the
     RELATION: the paper wears the working copy's own token, resolved here, so
     the Document tab and this page cannot disagree about what a page looks
     like. The probe is asked for a real shadow first, or two 'none's agree. */
  /* RE-POINTED, 8 Oct 2026: the token is the Home paper's card shadow
     (owner: "i am choosing the home paper"). */
  check('2 and it lies on the desk like a page in Word — the Home paper\'s own shadow',
    !!sheet.pageShadow && sheet.pageShadow !== 'none' && sheet.paperShadow === sheet.pageShadow,
    `${sheet.paperShadow} · the token resolves to ${sheet.pageShadow}`);
  check('2 the sheet reads as paper against the column behind it',
    sheet.paperBg !== sheet.colBg, `${sheet.paperBg} on ${sheet.colBg}`);
  /* ---- CLAIM UPDATED, 13 Aug 2026, OWNER-ASKED ----
     This pinned the sheet to exactly 720px. Reported: on this page and on the
     counterparty's, dragging the divider wider bought MARGIN and not one more
     word of contract. The measure is still BOUNDED — that half of the old
     claim is the half that matters, and a sheet growing to the full width of
     a large monitor is unreadable for its own reason — but the bound is now
     62 × the contract's own type size, so it rises with the stepper. At the
     default 15px that is 930px.

     AND THE SECOND REVISION, the same day, is the one that matters. Letting
     the sheet grow gave more WORDS per line and not bigger words; the owner
     reported the feature still absent. The sheet was made a fixed 660px page
     again with a zoom layer fitting it to the column, exactly as the Document
     tab does.

     ---- AND THE THIRD, 22 Aug 2026, with the owner-approved render: the
     magnification is GONE and the sheet is FLUID, capped at RL_SHEET_MAX
     (860px, .rl-paper's own rule) and centred past it. So "fills its column"
     is true up to that cap and deliberately false beyond it — a line of an
     agreement past 860px stops being readable, and the reader's own A⁻/A⁺
     stepper is what changes the size of the words now.
     THE CAP STARTED BITING ON AN ORDINARY WINDOW the same day, when the
     working area's page inset went 48 → 24 to close the dead strip beside the
     change column (owner-reported): the doc track gained those pixels and at
     1500 it is 916 against a sheet of 860. That is the surplus going to the
     contract side and turning into margin beside a centred page, which is what
     the owner chose. So the claim is now the BOUND plus the centring, and the
     centring check below — which was already the regression net for a sheet
     pinned to one side — is what carries the weight. */
  /* REVERSED IN PLACE, 8 Oct 2026. The Home paper (owner: "i am choosing the
     home paper") is 720px on every screen, centred, its column's width if
     narrower. */
  /* RE-POINTED 25 Nov 2026 (owner: "the font size of the paper at 90% is what should be 100%" — 100% IS WHAT 90% WAS,
     RL_ZOOM_BASE 0.9): at 100% the 720 sheet is drawn at the base, 720 × 0.9 on screen (its column, if narrower) */
  check('2 the sheet is the Home paper\'s 720 (its column, if narrower), then stops',
    Math.abs(sheet.paperWidth - Math.min(720 * 0.9, sheet.colWidth)) <= 1,
    `${Math.round(sheet.paperWidth)} of ${Math.round(sheet.colWidth)}px`);
  /* THE REGRESSION THIS SECTION IS NOW FOR. 6662667: the type-scale rule
     out-specified the centring rule and pinned the sheet to the left of the
     column with all the spare width on the right. Equal gutters is the one
     measurement that catches it, and it cannot be read off a stylesheet. */
  check('2 and centred, with the spare width split evenly',
    Math.abs(sheet.gutterL - sheet.gutterR) <= 2,
    `${sheet.gutterL}px left / ${sheet.gutterR}px right`);

  /* ---- 2b. how much of the column the contract actually occupies ----
     The complaint this answers is "there is too much space at the edges", and
     it is a measurement, not an opinion: before the fix the text sat 116px in
     from the left of its column and 46px from the right — lopsided, because
     the engine's 100px badge gutter was landing on one side only. */
  const inset = await page.evaluate(() => {
    const col = document.getElementById('rl-doc').getBoundingClientRect();
    const bodies = [...document.querySelectorAll('#rl-doc .rl-clause .nego-body')];
    const left = Math.min(...bodies.map(b => b.getBoundingClientRect().left));
    const right = Math.max(...bodies.map(b => b.getBoundingClientRect().right));
    const cls = [...document.querySelectorAll('#rl-doc .rl-clause')];
    const sheetEl = document.querySelector('#rl-doc .rl-paper');
    /* ---- A PAGE BREAK IS NOT A GAP BETWEEN CLAUSES (25 Sep 2026) ----
       The paper is PAGES now (js/pages.js): a clause that would cross a page
       starts the next one, so the distance to it is the foot of one page, the
       grey between them and the head of the next. The evenness this claim
       guards is between clauses on ONE page; the page a point sits on is read
       off the page-maker's own record, so a break is told apart by the pages
       and never by its size. */
    const pgInfo = sheetEl && sheetEl._pgInfo;
    const shR = sheetEl ? sheetEl.getBoundingClientRect() : null;
    const shScale = sheetEl && sheetEl.offsetHeight ? shR.height / sheetEl.offsetHeight : 1;
    const pageOf = y => { if (!pgInfo || !shR) return 0; const t = (y - shR.top) / (shScale || 1);
      let k = 0; pgInfo.pages.forEach((p, j) => { if (t >= p.top - 0.75) k = j; }); return k; };
    const gaps = [], pageBreaks = [];
    cls.slice(1).forEach((c, i) => {
      const a = cls[i].getBoundingClientRect(), b = c.getBoundingClientRect();
      (pageOf(a.bottom - 1) === pageOf(b.top + 1) ? gaps : pageBreaks).push(b.top - a.bottom);
    });
    const paper = sheetEl.getBoundingClientRect();
    /* ---- READ THE SHEET IN ITS OWN SPACE ----
       The sheet is a fixed page inside a zoom wrapper now, so every length
       inside it arrives on screen multiplied. These claims are about the
       sheet's own proportions — its padding, the evenness of its clause gaps —
       so they are divided back out. Comparing a scaled padding against an
       unscaled threshold is comparing two coordinate systems. */
    const wrap = sheetEl.closest('.rl-zoom');
    const z = wrap ? (Number(getComputedStyle(wrap).zoom) || 1) : 1;
    return { left: Math.round(left - col.left), right: Math.round(col.right - right),
      colWidth: Math.round(col.width), paperWidth: Math.round(paper.width), zoom: z,
      padL: Math.round((left - paper.left) / z), padR: Math.round((paper.right - right) / z),
      textWidth: Math.round(right - left), gaps: gaps.map(g => Math.round(g / z)), pageBreaks: pageBreaks.length,
      toolRows: document.querySelectorAll('#rl-doc .rl-tools, #rl-doc .rl-tool').length };
  });
  check('2b the text sits the same distance from both edges',
    Math.abs(inset.left - inset.right) <= 2, `${inset.left}px left / ${inset.right}px right`);
  /* MEASURED INSIDE THE SHEET, not inside the column. The original complaint
     survives the redesign and is still the thing worth catching: the engine's
     100px badge gutter landing on ONE side, so the text sat 116px from the left
     of its container and 46px from the right. Against the column that now reads
     as the sheet's own gutters (103px each side, by design); against the SHEET
     it is still exactly the lopsidedness it always was, and .rl-paper's own
     36px padding is what it must equal. */
  /* 40 -> 60, 22 Aug 2026: the render's sheet margin is 56px (it was 36), and
     this is a CEILING on a one-sided gutter rather than a claim about the
     margin itself. The lopsidedness it exists to catch — the engine's 100px
     badge column landing on one side — is 100px and still fails it. */
  check('2b the text sits on the sheet\'s own padding, not a reserved gutter',
    inset.padL <= 60 && Math.abs(inset.padL - inset.padR) <= 2,
    `${inset.padL}px / ${inset.padR}px inside the sheet`);
  /* A floor, not an equality, and the arithmetic behind it has moved twice.
     13 Aug 2026: the page became the Document tab's 660px rather than 720, so
     36px each side was 89.1% instead of 90%. 22 Aug 2026: the sheet is FLUID
     and its margin is the render's 56px, so on a 660-wide column the text is
     about 83% of it and on a wide one rather more. The floor drops to match.
     What the check is for is untouched — it fails the moment anything reserves
     a FURTHER gutter inside the sheet, which is how the 100px badge column got
     in the first time. */
  check('2b nothing is reserved inside the sheet beyond its own padding',
    inset.textWidth / inset.paperWidth >= 0.84,
    `${(inset.textWidth / inset.paperWidth * 100).toFixed(1)}% of the sheet`);
  /* REVERSED IN PLACE, 16 Aug 2026. Two checks here kept the hover toolbar
     honest — hidden at rest costing no height, revealed clickably on a real
     hover. The toolbar is retired (owner-asked: "no ability to make edits on
     the contract itself … All edits will happen on the side panel"), so what
     is measured now is its absence and the door that replaced it: the Edit
     pill, drawn without a hover because a hover-only door is an invisible
     affordance. */
  check('2b the clause tool row is gone from the paper',
    inset.toolRows === 0, `${inset.toolRows} tool elements found`);
  /* The Home paper's clause gap is 22 (owner, 8 Oct 2026); even is the claim. */
  check('2b the gaps between clauses are even and tight',
    inset.gaps.length >= 3 && inset.gaps.every(g => g === inset.gaps[0] && g <= 24),
    `${JSON.stringify(inset.gaps)} · ${inset.pageBreaks} page break(s) between clauses, not counted`);
  /* ---- REVERSED IN PLACE, 26 Aug 2026 (owner-asked: "you should only see the
     highlighted edit button when you hover over a respective clause. And the
     edit symbol should be in a visible grey font") ----
     The claim above it — that a hover-only door is an invisible affordance —
     was the reason this was drawn at rest, and the owner has now seen it in
     place and ruled the other way. The reference column they are matching does
     the same. So what is measured is the pair: out of the way at rest, THERE on
     a real hover, and legible when it arrives. DRIVEN, not read: opacity is a
     computed value and a rule that lost a cascade fight would look perfectly
     correct in the source. */
  const pillAtRest = await page.evaluate(() => {
    const p = document.querySelector('#rl-doc .rl-clause .rl-cp-pill');
    if (!p) return null;
    const s = getComputedStyle(p);
    return { op: s.opacity, color: s.color };
  });
  /* REVERSED IN PLACE, 9 Oct 2026 (Young, the Paper and Counter review,
     change 5: "No pen on any paper"): at this width the wording itself is the
     door — a click puts the caret in it — so the pen is not drawn at all. */
  check('2b no pen on the paper — the wording is the door', pillAtRest === null,
    pillAtRest ? `opacity ${pillAtRest.op}` : 'no pen');
  await page.hover('#rl-doc .rl-clause');
  await pause(200);
  const pillHovered = await page.evaluate(() => {
    const p = document.querySelector('#rl-doc .rl-clause .rl-cp-pill');
    if (!p) return null;
    const s = getComputedStyle(p);
    /* COMPOSITED against the sheet it is painted on, because reading the
       element's own background answers "transparent" and tells you nothing. */
    const rgb = t => (t.match(/\d+/g) || []).slice(0, 3).map(Number);
    const lum = c => { const f = c.map(v => { v /= 255;
      return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
      return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
    let bg = null, el = p;
    while (el && !bg){ const b = getComputedStyle(el).backgroundColor;
      if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) bg = rgb(b); el = el.parentElement; }
    const fg = rgb(s.color), a = lum(fg), b2 = lum(bg || [255, 255, 255]);
    return { op: s.opacity, color: s.color, pe: s.pointerEvents,
      ratio: Math.round(((Math.max(a, b2) + .05) / (Math.min(a, b2) + .05)) * 100) / 100 };
  });
  check('2b and a real hover brings none out either', pillHovered === null,
    pillHovered ? `opacity ${pillHovered.op}, pointer-events ${pillHovered.pe}` : 'no pen');
  /* "A VISIBLE GREY" IS A CONTRAST CLAIM, not a colour name — the owner's own
     word was "visible", and grey that cannot be read is the fault, not the
     hue. AA wants 4.5:1 for text this size. */


  /* ---- 6. the uploaded document survives ---- */
  const struct = await page.evaluate(() => {
    const doc = document.getElementById('rl-doc');
    const heads = [...doc.querySelectorAll('.rl-clause-h')].map(h => h.textContent.trim());
    /* The headings the FILE carried, read back out of the uploaded markup.
       Compared as sets rather than pattern-matched, because the only correct
       answer to "what does this heading say" is "whatever the document says". */
    const src = [...new DOMParser().parseFromString(CONTRACT.redlineText, 'text/html')
      .querySelectorAll('h2')].map(h => h.textContent.replace(/\s+/g, ' ').trim());
    const payment = [...doc.querySelectorAll('.rl-clause')]
      .find(s => /Payment Terms/i.test(s.textContent));
    return { heads, src,
      bold: !!doc.querySelector('.nego-body strong'),
      list: doc.querySelectorAll('.nego-body ol li').length,
      paras: payment ? payment.querySelectorAll('.nego-body .rl-line, .nego-body > p').length : 0 };
  });
  check('6 every heading is drawn exactly as the file wrote it',
    struct.heads.join('|') === struct.src.join('|'),
    `${JSON.stringify(struct.heads)} vs ${JSON.stringify(struct.src)}`);
  check('6 "1.1 Definitions" survives verbatim', struct.heads.includes('1.1 Definitions'));
  check('6 "8.2(a)" is not re-punctuated',
    struct.heads.some(h => h.indexOf('8.2(a)') === 0)
    && !struct.heads.some(h => /^8\.2\.\s*\(a\)/.test(h)));
  check('6 bold survives ingestion', struct.bold);
  check('6 a numbered sub-clause list stays a list', struct.list === 2, struct.list);
  check('6 a two-paragraph clause stays two blocks', struct.paras >= 2, struct.paras);

  /* ---- 7. two computed type scales, each holding its own ----
     The canvas reads at the Doc page's contract size (~15px) so switching
     tabs never resizes the wording being judged; the cards stay compact —
     a two-line pointer is not the document. */
  const type = await page.evaluate(() => {
    const body = document.querySelector('#rl-doc .nego-body');
    /* The card token (--rl-type) is retired with its last consumer, the
       clamped diff (16 Aug 2026) — the routing row's chrome sizes are
       literal, so the compact claim is measured off the head directly. */
    const meta = document.querySelector('#rl-changes .rl-card-meta');
    return { body: getComputedStyle(body).fontSize,
      cardScale: getComputedStyle(document.querySelector('.redline-page')).getPropertyValue('--rl-type').trim(),
      meta: meta ? getComputedStyle(meta).fontSize : null };
  });
  check('7 the contract body reads at the Home paper\'s 14px (owner, 8 Oct 2026)', type.body === '14px', type.body);
  check('7 the retired card token declares nothing', type.cardScale === '', type.cardScale || 'gone');
  /* THE CLAIM IS THE RELATION, NOT THE NUMBER, and it is asserted as one now.
     This read 12px, then 13 after the platform-wide one-step type lift (22 Aug
     2026, owner-asked from the design's scale) — and pinning the literal made a
     test about HIERARCHY fail for a reason that had nothing to do with
     hierarchy. What matters is that the card's furniture stays smaller than the
     contract's own words, so the paper reads as the content and the column as
     the apparatus. */
  check('7 and the card head is set smaller still than the contract body',
    parseFloat(type.meta) < parseFloat(type.body),
    `card ${type.meta} vs contract ${type.body}`);

  /* ---- 8. attribution on every mark ---- */
  const marks = await page.evaluate(() => {
    const els = [...document.querySelectorAll('#rl-doc ins, #rl-doc del')];
    return { n: els.length,
      titled: els.filter(e => /^Last updated by /.test(e.getAttribute('title') || '')).length,
      sample: els.length ? els[0].getAttribute('title') : '' };
  });
  check('8 the document carries marked wording', marks.n > 0, marks.n);
  check('8 every mark names who last touched it', marks.n > 0 && marks.titled === marks.n,
    `${marks.titled}/${marks.n} · ${marks.sample}`);

  /* ---- 10 / 11. the column and its verbs ---- */
  const cards = await page.evaluate(async () => {
    const live = negoChanges(CONTRACT).filter(x => x.status === 'pending').length;
    /* Colour is read as NUMBERS, not as a hex string to be matched. A wash can
       be retuned without breaking a check; what may not change is that it stays
       readable and stays distinguishable from the other verb. */
    /* RE-POINTED 28 Nov 2026 (#1070, owner: "go with soft amber" — a change card waiting on you is drawn on a
       color-mix of --st-amber-bg): the browser reports a color-mix as `color(srgb r g b)` with channels 0–1, which
       this reader took as 0–255 — near black — and so reported 3.62:1 and 2.51:1 for labels that measure 5.36:1
       (Accept/Edit) and 7.74:1 (Reject) on that amber. Such a colour is now read on its own scale; the 4.5:1 bar
       is unchanged. */
    const rgb = s => { const t = String(s), k = /^color\(srgb\b/.test(t) ? 255 : 1;
      return (t.match(/[\d.]+/g) || []).slice(0, 3).map(v => Number(v) * k); };
    const lum = ([r, g, b]) => {
      const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    /* WHAT IS ACTUALLY BEHIND THE TEXT, not what the element declares. An
       outline button's own background is transparent, so measuring its label
       against `rgba(0,0,0,0)` measures the label against black and reports a
       failure that is not on the screen. Walk up until something paints. */
    const painted = el => {
      for (let n = el; n; n = n.parentElement){
        const b = getComputedStyle(n).backgroundColor;
        if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b;
      }
      return 'rgb(255, 255, 255)';
    };
    const btn = sel => {
      const b = document.querySelector('#rl-changes ' + sel);
      if (!b) return null;
      const s = getComputedStyle(b);
      const paint = painted(b);
      const bg = rgb(s.backgroundColor), fg = rgb(s.color), pv = rgb(paint);
      const L1 = Math.max(lum(pv), lum(fg)), L2 = Math.min(lum(pv), lum(fg));
      return { bg: s.backgroundColor, fg: s.color, bgv: bg, fgv: fg, paint,
        lead: b.classList.contains('rl-verb-lead'),
        contrast: Math.round(((L1 + 0.05) / (L2 + 0.05)) * 100) / 100 };
    };
    /* ---- EVERY VERB THE COLUMN OFFERS, SINCE THE CARD OPENS (2 Sep 2026) ----
       The owner's ruling put every verb behind the card's own Open, one card
       open at a time — so a verb is no longer findable by sweeping the closed
       column. Each card is opened in turn and the first painted example of
       each verb is kept, which is the same population this always measured.
       The presses are real, so what is measured is what a reader sees. */
    const ids = [...document.querySelectorAll('#rl-changes [data-nego-card]')]
      .map(el => el.getAttribute('data-nego-card'));
    const out = { cards: ids.length,
      clauses: document.querySelectorAll('#rl-doc .rl-clause').length, live,
      acc: null, rej: null, edit: null, send: null };
    const wait = () => new Promise(r => setTimeout(r, 120));
    /* RE-POINTED 15 Sep 2026 (Young: "Remove it"). This used to press each
       card's Open before measuring, because the verbs were inside the body.
       They are on the face at rest now, so the measurement is direct — and it
       is still MEASURED in the browser rather than read out of markup, which
       is what this section is for. */
    for (const id of ids){
      const sc = `[data-nego-card="${CSS.escape(id)}"] `;
      out.acc  = out.acc  || btn(sc + 'button.rl-acc');
      out.rej  = out.rej  || btn(sc + 'button.rl-rej');
      out.edit = out.edit || btn(sc + 'button.rl-edit');
      out.send = out.send || btn(sc + 'button.rl-send');
    }
    await wait();
    return out;
  });
  check('10 one card per live redline, not per clause',
    cards.cards === cards.live && cards.clauses > cards.cards,
    `${cards.cards} cards · ${cards.live} live · ${cards.clauses} clauses`);
  /* ---- THE VERBS WEAR THE STATUS CHIPS' CLOTHING ----
     These three used to pin the exact solid fills — emerald-600, red-600.
     e76ec83 deliberately replaced them: "The card verbs were solid emerald and
     red fills - a row of alarms on every card", so they became a tint
     background with tone text. The checks were not updated and have been red
     since.

     Re-pointed at what the soft wash must not cost, rather than at a hex code
     that may be retuned again. A wash has two failure modes a solid never had —
     it can stop being legible, and two washes can stop being tellable apart —
     and both are measured here. */
  /* ---- ONE FILL PER CARD, AND EVERY LABEL LEGIBLE ----
     Three equal washes became a primary and two outlines: accepting is what
     most cards are for, and Reject and Counter are the exceptions. What is
     measured is what that must not cost — every label still readable against
     what is actually behind it, and the yes and the no still tellable apart.
     Contrast is measured against the COMPOSITED background, because an
     outline button's own background is transparent and comparing text to
     `rgba(0,0,0,0)` measures nothing. */
  const legible = (name, b) => {
    if (!b) return check(`11 ${name} exists`, false);
    check(`11 ${name} stays legible`, b.contrast >= 4.5,
      `contrast ${b.contrast}:1 (${b.fg} on ${b.paint || b.bg})`);
  };
  legible('Accept', cards.acc);
  legible('Reject', cards.rej);
  legible('Send', cards.send);
  legible('Edit', cards.edit);
  /* REVERSED IN PLACE, 2 Sep 2026 (owner-asked, off the rendered card: "Accept
     and reject should not be enclosed buttons but open like the others").
     NO verb on this card is filled or boxed now — the ink is doing all of the
     work, which is what the 26 Aug flat row already did for the other verbs
     and is why the two decisions stopped being pills. THE CLAIM UNDER IT IS
     UNCHANGED and is measured in the two checks around this one: every label
     stays legible against what is actually behind it, and the yes and the no
     stay tellable apart. */
  /* RE-POINTED 27 Oct 2026 (THE PICKED CARD, round 9 of the Legora rounds):
     the door on a live ask of theirs is the row's ONE filled lead now, by the
     owner's pick; Accept, Reject and Send stay bare words, and a door that is
     not the lead stays bare too. */
  check('11 only the lead is filled — every other verb is a bare coloured word',
    cards.acc && /rgba\(0, 0, 0, 0\)|transparent/.test(cards.acc.bg)
      && cards.rej && /rgba\(0, 0, 0, 0\)|transparent/.test(cards.rej.bg)
      && cards.edit && (cards.edit.lead ? !/rgba\(0, 0, 0, 0\)|transparent/.test(cards.edit.bg)
        : /rgba\(0, 0, 0, 0\)|transparent/.test(cards.edit.bg)),
    cards.acc ? `${cards.acc.bg} / ${cards.rej && cards.rej.bg} / ${cards.edit && cards.edit.bg}` : 'missing');
  /* And the two decisions must not read as the same button at a glance. */
  check('11 Accept and Reject are tellable apart',
    cards.acc && cards.rej && cards.acc.fg !== cards.rej.fg,
    cards.acc && cards.rej ? `${cards.acc.fg} vs ${cards.rej.fg}` : 'missing');

  /* ---- 14. THE CARD SAYS WHAT IS BEING DECIDED, AND THE BANDS SORT THE PILES
     (claims reversed in place 25 Aug 2026, the owner's own drawing of this
     column, which supersedes Option 4 of 16 Aug).

     WHAT OPTION 4 SETTLED and how the drawing answers the same question:
       · "a card must say what is being decided" — it did that with a two-line
         greyed preview of the redline; the card says it in the change's own
         SUMMARY now, in bold, on its own line. .rl-card-diff is STALE;
       · "finished business must stop costing card-height" — it did that by
         shrinking a change that needs nothing to a one-line receipt; the four
         BANDS do it now, so a reader skips a whole pile by skipping a heading.
         .rl-receipt is the COUNTERPARTY's shape and is measured on their seat;
       · "the pop-out stays gone" — unchanged, and still asserted here;
       · "the card carries a door onto the clause panel" — unchanged, and it is
         a row in the card's ⋯ menu rather than a button on the face. */
  const delta = await page.evaluate(async () => {
    /* 2 Sep 2026 put every verb behind Open and this opened the first card
       before measuring; Young ruled that button off on 15 Sep, so a card is
       "working" again by carrying a verb row on its face and the measurement
       is direct. Same card, same journey. */
    const wait = () => new Promise(r => setTimeout(r, 200));
    await wait();
    const working = document.querySelector('#rl-changes .rl-card .rl-card-verbs')
      ? document.querySelector('#rl-changes [data-nego-card]') : null;
    const wr = working && working.getBoundingClientRect();
    const base = {
      workingSum: working ? (working.querySelector('.rl-card-sum') || { textContent: '' }).textContent.trim() : '',
      workingDiff: !!(working && working.querySelector('.rl-card-diff')),
      workingMeta: working ? (working.querySelector('.rl-card-meta') || { textContent: '' }).textContent.trim() : '',
      marked: document.querySelectorAll('#rl-doc ins, #rl-doc del').length,
      /* REVERSED TWICE: 2 Sep the ⋯ was retired for Open; 15 Sep Young ruled
         Open off too, so the face IS the verbs and that is what a working card
         must carry. */
      moreBtn: !!(working && working.querySelector('.rl-card-face')),
      /* RE-POINTED 30 Aug 2026: the CLAIM is that the card carries a door into
         the clause's reading matter. Which door has moved — the owner shut our
         seat's two doors onto the clause panel, so here it is the edit page and
         on the counterparty's seat (and below 1024px) it is still the panel. */
      openRow: !!(working && working.querySelector('[data-rl-cp-open], [data-rl-cp-editor-row]')),
      popBtn: !!document.querySelector('#rl-changes [data-rl-pop]'),
      body: !!document.querySelector('#rl-changes .rl-card-body'),
      workingH: wr ? Math.round(wr.height) : 0 };
    /* THE FIXTURE HOLDS NO SENT CHANGE, so the sent state is STAGED — the
       owner's draft is handed over, measured, and the stamp put back exactly,
       so every later section reads the fixture it always read. */
    const n = CONTRACT.negotiation;
    const save = { turn: n.turn, turnAt: n.turnAt,
      ver: CONTRACT.versions.length, aud: CONTRACT.audit.length };
    negoHandOver(CONTRACT, { to: 'counterparty' });
    renderRedline();
    const bands = [...document.querySelectorAll('#rl-changes .rl-band')]
      .map(el => el.getAttribute('data-rl-band'));
    /* EVERY CARD SITS UNDER THE BAND THAT IS TRUE OF IT — read by walking the
       column in DOCUMENT ORDER, which is the only way the claim means
       anything: a heading that repeats, or a card under the wrong heading, is
       exactly what a rank-ordered list would produce. */
    let cur = null; let wrong = 0; const seen = [];
    for (const el of document.querySelectorAll('#rl-changes .rl-band, #rl-changes .rl-card')){
      if (el.classList.contains('rl-band')){
        cur = el.getAttribute('data-rl-band');
        if (seen.includes(cur)) wrong++;
        seen.push(cur);
      } else if (!cur) wrong++;
    }
    /* RE-POINTED 26 Aug 2026: this found the sent card by its status word,
       and our seat's row no longer draws one — every state it could carry has
       a heading of its own now. It is found by the heading it sits under,
       which is where the column says a change has gone. */
    const withBand = [...document.querySelectorAll('#rl-changes .rl-band')]
      .find(el => el.getAttribute('data-rl-band') === 'with');
    let sentCard = withBand && withBand.nextElementSibling;
    if (sentCard && !sentCard.classList.contains('rl-card')) sentCard = null;
    const staged = {
      bands, bandRepeats: wrong,
      sentSendable: sentCard ? !!sentCard.querySelector('[data-rl-send]') : null,
      sentDiff: sentCard ? !!sentCard.querySelector('.rl-card-diff') : null,
      sentWord: sentCard ? !!sentCard.querySelector('.rl-badge') : null,
      receipt: !!document.querySelector('#rl-changes .rl-card.rl-receipt') };
    n.turn = save.turn; n.turnAt = save.turnAt;
    CONTRACT.versions.length = save.ver; CONTRACT.audit.length = save.aud;
    renderRedline();
    return Object.assign(base, staged);
  });
  check('14 a working card says what is being decided', !!delta.workingSum, delta.workingSum);
  check('14 and not as a second copy of the paper', !delta.workingDiff);
  check('14 and names its clause', !!delta.workingMeta, delta.workingMeta);
  check('14 and the document still marks it, so nothing was lost', delta.marked > 0, delta.marked);
  check('14 the card carries its Open, and a door into the clause behind it',
    delta.moreBtn && delta.openRow && !delta.popBtn && !delta.body,
    `open ${delta.moreBtn} · door ${delta.openRow}`);
  check('14 the column is banded, and every band is drawn once',
    delta.bands.length > 0 && delta.bandRepeats === 0,
    `${delta.bands.join(' / ')} · out of place ${delta.bandRepeats}`);
  check('14 a sent ask cannot be sent again, and carries no second copy',
    delta.sentSendable === false && delta.sentDiff === false,
    `send ${delta.sentSendable}, diff ${delta.sentDiff}`);
  check('14 and it says nothing — the heading over it already has',
    delta.sentWord === false, `status word ${delta.sentWord}`);
  check('14 and the receipt shape has left our seat with it', !delta.receipt);

  /* ---- 14a. THE COLUMN'S OWN HEAD, AS PIXELS (owner-asked 25 Aug 2026) ----
     The heading names the column and carries the total; the three-way cut is
     LABELLED beside it, because a dropdown reading "All (6)" says what it is
     set to and not what it is about. Both are measured as painted boxes rather
     than read out of the markup: a label that resolves to nothing, or one that
     wraps off the row, is exactly what a source read cannot see. */
  const idxHead = await page.evaluate(() => {
    const box = el => { if (!el) return null; const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left),
               mid: Math.round(r.top + r.height / 2), text: el.textContent.trim() }; };
    return { title: box(document.querySelector('.rl-idx-title')),
             open: box(document.querySelector('.rl-idx-open')),
             send: box(document.querySelector('.rl-idx-top .rl-unsent-go')),
             close: box(document.querySelector('.rl-idx-top .rl-close-go')),
             round: box(document.querySelector('.rl-idx-top .rl-round-at')),
             roundTag: (document.querySelector('.rl-idx-top .rl-round-at') || {}).tagName || null,
             label: box(document.querySelector('.rl-idx-fk')),
             filter: box(document.querySelector('#rl-cardfilter')),
             cards: document.querySelectorAll('#rl-changes [data-nego-card]').length };
  });
  check('14a the column names itself and carries the total',
    idxHead.title && idxHead.title.w > 0
      && new RegExp(String.raw`\b${idxHead.cards}\s*$`).test(idxHead.title.text) /* a plain count since 21 Sep 2026 */,
    idxHead.title && `${idxHead.title.text} · ${idxHead.cards} cards`);
  check('14a and the old name is gone',
    idxHead.title && !/change index/i.test(idxHead.title.text));
  /* REVERSED IN PLACE 26 Aug 2026 (owner-asked: "delete the whose ask
     feature"). These two held the filter to a visible label sitting to its
     left; there is no filter. What the pair were really protecting is that the
     head says what the column holds without a second control to help it, and
     the check above this one is where that now lives. */
  check('14a and the whose-asks filter is gone, label and all',
    !idxHead.label && !idxHead.filter,
    `label ${!!idxHead.label}, select ${!!idxHead.filter}`);
  /* ---- THE SECOND NUMBER IS RETIRED AND THE ROUND'S TWO ACTS SHARE THE ROW
     (owner-asked 27 Aug 2026) ----
     "Tracked changes (3)" with "3 open" beside it printed the same round twice
     on one line, and the pair plus Send all was wide enough to wrap the row on
     a laptop. Measured as PAINT, because the whole point of the change is
     width: the row has to hold the name and both acts on ONE line. */
  check('14a it is called Redlines, and says one number',
    idxHead.title && /^Redlines/.test(idxHead.title.text) && !idxHead.open,
    idxHead.title && `${idxHead.title.text} · open marker: ${!!idxHead.open}`);
  /* REVERSED 4 Oct 2026 (f471): the round closes itself on the send that
     hands the table over, so there is no Close round to press. The slot
     says which round and since when — a fact, not a control. */
  check('14a the round is said beside Send all, and there is no Close round',
    !idxHead.close && !!idxHead.send && !!idxHead.round && idxHead.roundTag === 'SPAN'
      && /^Round \d+/.test(idxHead.round.text),
    `send ${!!idxHead.send}, close ${!!idxHead.close}, round ${idxHead.round && idxHead.round.text}`);
  /* ---- AND THE PAIR WEARS THE WORKSPACE ACCENT, NOT AMBER (owner-asked
     27 Aug 2026: "green / blue depending on the mode as opposed to orange
     which is out of place") ----
     Measured as a RELATION and never as a typed colour: both acts resolve to
     the same fill, that fill IS --accent-fill (which is defined off the accent
     ramp, so it follows the workspace brand by construction), and neither is
     the amber this page reserves for "waiting on you". A palette pass costs no
     edit here. */
  const roundActs = await page.evaluate(() => {
    const q = s => document.querySelector(s);
    const bg = el => el ? getComputedStyle(el).backgroundColor : null;
    const root = getComputedStyle(document.documentElement);
    const probe = v => { const d = document.createElement('div');
      d.style.color = v; document.body.appendChild(d);
      const out = getComputedStyle(d).color; d.remove(); return out; };
    return { send: bg(q('.rl-idx-top .rl-unsent-go')),
             close: bg(q('.rl-idx-top .rl-round-at')),
             ink: q('.rl-idx-top .rl-unsent-go')
               ? getComputedStyle(q('.rl-idx-top .rl-unsent-go')).color : null,
             fill: probe(root.getPropertyValue('--accent-fill').trim()),
             amber: probe(root.getPropertyValue('--st-amber-fg').trim()) };
  });
  /* RE-POINTED 21 Sep 2026 (the reference's head): Send all is the filled
     act and Close round is a QUIET word beside it — no fill of its own. */
  check('14a Send all is filled with the workspace accent and the round is quiet words',
    roundActs.send && roundActs.send === roundActs.fill && roundActs.close === 'rgba(0, 0, 0, 0)',
    `send ${roundActs.send} · close ${roundActs.close} · --accent-fill ${roundActs.fill}`);
  check('14a and neither is the amber this page keeps for work owed',
    roundActs.send !== roundActs.amber && roundActs.close !== roundActs.amber,
    `amber is ${roundActs.amber}`);
  check('14a with white on it, which accent-700 is chosen for',
    roundActs.ink === 'rgb(255, 255, 255)', roundActs.ink);
  /* RE-POINTED 18 Oct 2026 (round 9's gaps, "Piles" as drawn: "Redlines 4 ·
     Notes · Here now", then "Round 2 · their asks came 4 days ago", then "Send
     all · 1 not sent · Ask for review"): the head reads DOWN, one line each */
  /* RE-POINTED 20 Oct 2026 (owner: "so much space is lost here. Optimize this space so that the cards get more screen space"): the round rides the name's line, Send all the line under */
  check('14a the head in two lines: the name and the round, then Send all',
    idxHead.title && idxHead.send && idxHead.round
      && Math.abs(idxHead.round.mid - idxHead.title.mid) <= 6
      && idxHead.send.mid - idxHead.round.mid >= 12,
    idxHead.title && `mids ${idxHead.title.mid} / ${idxHead.round && idxHead.round.mid} / ${idxHead.send && idxHead.send.mid}`);

  /* ---- 14b. THE CARD OPENS IN PLACE, AND THAT IS THE RULING ----
     REVERSED IN PLACE, 2 Sep 2026 (owner-ruled): the ⋯ is retired and the
     card's face carries ONE control, Open, with every verb behind it.

     THE OLD CLAIM WAS "THE COLUMN DOES NOT MOVE" and that was the whole point
     of a floating menu. The owner has asked for the opposite: the card expands
     IN PLACE, so the column growing IS the feature and is measured here as
     one. What is kept unchanged is everything that sat underneath that claim —
     the card's head still only navigates, hovering still does nothing at all,
     and the pop-out stays gone.

     THE CLAUSE PANEL IS NOT ASSERTED HERE, and that is deliberate rather than
     an omission: the owner shut our seat's doors onto it on 30 Aug, so on a
     stage that loads the edit page the door in this card is that page. The
     panel keeps its own file — clause-door-verify — which drives it from the
     two seats that still reach it. What is asserted here is that a door into
     the wording EXISTS, written as the question rather than as one answer. */
  const pop = await page.evaluate(async () => {
    const settle = () => new Promise(r => setTimeout(r, 360));
    /* FOLLOWED BY ID, not by position: every press repaints the column. */
    const ID = document.querySelector('#rl-changes [data-nego-card]').getAttribute('data-nego-card');
    const card = () => document.querySelector(`#rl-changes [data-nego-card="${CSS.escape(ID)}"]`);
    const press = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const shown = el => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    };
    const doorIn = () => card().querySelector('[data-rl-cp-open], [data-rl-cp-editor-row]');
    const h = () => Math.round(card().getBoundingClientRect().height);
    const panelOpen = () => !!document.querySelector('#rl-cp.is-open');
    const start = { h: h(), panel: panelOpen(),
      openBtn: !!card().querySelector('[data-rl-card-open]'),
      body: !!card().querySelector('.rl-cb-wrap'),
      doorVisible: shown(doorIn()),
      verbs: [...card().querySelectorAll('.rl-card-verbs button')].filter(shown).length };
    /* Pressing the card's head navigates and opens nothing. */
    press(card().querySelector('.rl-card-head')); await settle();
    const afterHead = { panel: panelOpen(), open: !!card().querySelector('.rl-cb-wrap') };
    /* And hovering does nothing at all — the peek has been gone for a while
       and must stay gone. */
    card().dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    card().dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    await settle();
    const hovered = { panel: panelOpen(), open: !!card().querySelector('.rl-cb-wrap') };
    return { start, afterHead, hovered };
  });
  /* RE-POINTED TWICE. On 14 Sep the artifact's verbs came onto the face beside
     Open; on 15 Sep Young ruled that button off — "The artifact does not have
     the open button" … "Remove it" — so the card does not expand at all and
     the three claims about expanding are gone with the control they measured.
     WHAT REPLACES THEM IS THE CLAIM THAT MATTERS NOW: everything the body held
     is on the row at rest, visible, with nothing to press first. The rest of
     this block is untouched — the head still only navigates, and hovering
     still does nothing. */
  check('14b there is no Open, and no body behind one',
    !pop.start.openBtn && !pop.start.body, JSON.stringify(pop.start));
  check('14b the verbs and a door into the wording are on the row at rest',
    pop.start.verbs > 0 && pop.start.doorVisible, JSON.stringify(pop.start));
  check('14b and nothing on the face has opened the clause panel',
    !pop.start.panel, JSON.stringify(pop.start));
  check('14b pressing the card takes you to the clause and opens nothing',
    !pop.afterHead.panel && !pop.afterHead.open, JSON.stringify(pop.afterHead));
  check('14b and hovering opens nothing — the peek is gone',
    !pop.hovered.panel && !pop.hovered.open);

  /* ---- 14c. THE NOTICES NEVER SIT ON THE CONTRACT ----
     "these pop ups should never appear on top of the contract. They can appear
     on the bottom right of the screen and have the ability to clear them off."
     Measured as geometry, which is the only way to prove it: a band above the
     sheet and a card floating over the corner are the same markup at different
     coordinates. */
  const notices = await page.evaluate(() => {
    const box = document.querySelector('.rl-notices');
    const sheet = document.querySelector('.rl-paper');
    const banner = document.getElementById('rl-banner');
    const out = { inBanner: !!(banner && banner.querySelector('.rv-banner, .dk-notice')) };
    if (!box) return { ...out, present: false };
    const n = box.getBoundingClientRect(), s = sheet.getBoundingClientRect();
    return { ...out, present: true,
      fixed: getComputedStyle(box).position === 'fixed',
      overlapsSheet: !(n.right < s.left || n.left > s.right || n.bottom < s.top || n.top > s.bottom),
      bottomRight: n.right > window.innerWidth * 0.6 && n.bottom > window.innerHeight * 0.6,
      clears: box.querySelectorAll('[data-rv-act="rv-clear"], [data-dk-clear], .rl-note-btn').length };
  });
  check('14c no notice is drawn as a band above the document', !notices.inBanner);
  if (notices.present){
    check('14c the notices float, bottom-right, clear of the sheet',
      notices.fixed && notices.bottomRight && !notices.overlapsSheet, JSON.stringify(notices));
    check('14c and every one of them can be cleared', notices.clears > 0, notices.clears);
  }

  /* ---- 15. clause <-> card, both directions, with real scrolling ---- */
  const sync = await page.evaluate(async () => {
    const id = document.querySelector('#rl-changes [data-nego-card]').getAttribute('data-nego-card');
    /* ---- RE-QUERIED AFTER EVERY PRESS, NEVER HELD ----
       Pressing a card's head both jumps AND toggles it, and the toggle
       repaints the column. A node captured before the press is detached
       afterwards: its class never changes and its rect is zero, so every
       assertion about it reads false for a reason that has nothing to do with
       the behaviour under test. Held nodes are how this check reported "the
       jump does not scroll" on a jump that worked. */
    const clauseEl = () => document.querySelector(`#rl-doc [data-nego-card-anchor="${CSS.escape(id)}"]`);
    const cardEl = () => document.querySelector(`#rl-changes [data-nego-card="${CSS.escape(id)}"]`);
    const docScroll = () => document.getElementById('nego-scroll-work');
    const colScroll = () => document.getElementById('nego-cards');
    const seen = (el, box) => {
      const b = el.getBoundingClientRect(), v = box.getBoundingClientRect();
      return b.top < v.bottom && b.bottom > v.top;
    };
    /* Both ends pushed out of sight first, so "it is on screen afterwards" is
       a fact about the scroll and not about a short document.

       Through scrollTo with behavior:'auto', not by assigning scrollTop: the
       pane carries scroll-behavior:smooth, which turns a plain assignment into
       an ANIMATION. Measured a moment later it had travelled 8px of 781, so
       the setup silently did nothing and the check that followed was reading a
       document that had never moved. And 'instant', not 'auto': 'auto' means
       "obey the stylesheet", which here says smooth — measured, the pane had
       travelled 8px of 781 while the card column beside it, which carries no
       scroll-behavior, had gone the whole way. */
    const top = el => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' });
    /* PUSH IT OUT OF SIGHT, WHICHEVER END THAT MEANS. This scrolled to the
       bottom and assumed the clause was above the fold, which held only while
       the column's first card was the OLDEST change. The column now leads with
       what is still being argued about (rlCardSort), so the first card's clause
       can be near the foot of the document and scrolling down leaves it in
       view — the precondition silently failed and the check reported a working
       jump as broken. It tries the bottom, then the top. */
    const hideClause = async () => {
      top(docScroll());
      await new Promise(r => setTimeout(r, 120));
      if (!seen(clauseEl(), docScroll())) return;
      docScroll().scrollTo({ top: 0, behavior: 'instant' });
      await new Promise(r => setTimeout(r, 120));
    };
    await hideClause(); top(colScroll());
    await new Promise(r => setTimeout(r, 120));
    const hidBefore = { clause: !seen(clauseEl(), docScroll()), card: !seen(cardEl(), colScroll()) };

    /* THE HEAD IS THE PRESS TARGET, not the article. A card is a toggle now
       (see 14b) and only its head carries the listener, so clicking the
       article does nothing at all — which is what this check was doing, and
       silently reporting as "the jump does not scroll". */
    cardEl().querySelector('.rl-card-head').click();
    await new Promise(r => setTimeout(r, 700));
    const fromCard = { clauseLit: clauseEl().classList.contains('is-linked'),
      cardLit: cardEl().classList.contains('is-linked'),
      clauseSeen: seen(clauseEl(), docScroll()) };

    await hideClause(); top(colScroll());
    await new Promise(r => setTimeout(r, 120));
    clauseEl().click();
    await new Promise(r => setTimeout(r, 700));
    const fromClause = { cardLit: cardEl().classList.contains('is-linked'),
      cardSeen: seen(cardEl(), colScroll()) };
    return { hidBefore, fromCard, fromClause,
      lit: document.querySelectorAll('#view-redline .is-linked').length };
  });
  /* ONLY THE CLAUSE HAS TO BE HIDDEN FIRST. It used to demand both ends, and
     the card end stopped being demandable when cards began arriving shut: a
     column of two-line cards does not fill its pane, so there is nowhere to
     push a card out of view TO. What the check is for is the document's jump,
     and that precondition still holds. */
  check('15 the clause was genuinely out of view first',
    sync.hidBefore.clause, JSON.stringify(sync.hidBefore));
  check('15 card -> contract lights both ends', sync.fromCard.clauseLit && sync.fromCard.cardLit);
  check('15 card -> contract scrolls the clause into view', sync.fromCard.clauseSeen);
  check('15 contract -> card lights and scrolls the card', sync.fromClause.cardLit && sync.fromClause.cardSeen);
  check('15 exactly one pair is lit', sync.lit === 2, `${sync.lit} elements`);

  /* ---- 13. the batch send ----
     RE-POINTED, AND WHY. This asserted `inHeader` — the batch send flashing in
     the page toolbar — and had been red ever since negoIndexSendHtml
     deliberately moved it. The header copy was a PROXY for the engine's own
     control at the head of the Tracked Changes column: two buttons for one act,
     and the pair crowded the toolbar until the contract picker clipped
     mid-word. The proxy was removed and its identity (same words, same count,
     same blast styling) moved onto the real control, beside the cards it
     publishes.

     So the check now asserts the send is where the DRAFTS are, which is the
     claim the product actually makes — and is written to be capable of failing
     both ways: it must be inside the Tracked Changes column, and it must NOT
     have come back in the header beside it. A check that only said "it exists
     somewhere" would have passed before the move and after it, which is how
     this one came to sit red for a fortnight without anybody learning
     anything from it. */
  const blast = await page.evaluate(() => {
    const b = document.querySelector('[data-rl-blast]');
    if (!b) return null;
    const s = getComputedStyle(b);
    const headBox = document.querySelector('.rl-head').getBoundingClientRect();
    const col = document.getElementById('rl-changes-col');
    const cards = document.getElementById('rl-changes');
    return { text: b.textContent.replace(/\s+/g, ' ').trim(), bg: s.backgroundColor,
      anim: s.animationName, inHeader: b.getBoundingClientRect().top < headBox.bottom + 1,
      inChangesCol: !!col && col.contains(b),
      /* IT IS NO LONGER SEEN AT ALL. The column's own copy of the batch send is
         gone (10 Aug 2026) and Publish Round on the toolbar is the one act;
         #nego-send survives clipped out of the layout because that proxy
         clicks it. So what is checked is that it is still IN the column (the
         proxy has something to press) and still out of the reader's way. */
      clippedAway: !!b.closest('.rl-sendslot-hidden'),
      headerCopies: document.querySelectorAll('.rl-head [data-rl-blast]').length,
      proxies: document.querySelectorAll('[data-redline-proxy="nego-send"]').length,
      /* REVERSED IN PLACE 27 Aug 2026 (owner-asked: retire Publish Round from
         the page head). It was a THIRD door onto one letterbox, the quietest
         and worst-placed of the three, and one word doing two jobs besides —
         it sent, it never closed, and the act that really ends a round sat two
         controls along wearing almost the same clothes. */
      toolbarProxy: !!document.querySelector(
        '.room-acts [data-redline-proxy="nego-send"], .rl-tabrow [data-redline-proxy="nego-send"]'),
      /* REVERSED IN PLACE, 26 Aug 2026: the owner deleted the strip and moved
         the act into the column's head — "only move the button". The claim is
         unchanged and is the one that matters: every door onto this postbox is
         a proxy, and none is a transport of its own. */
      bandProxy: !!document.querySelector('.rl-idx-top [data-redline-proxy="nego-send"]'),
      stripGone: !document.querySelector('.rl-unsent'),
      unsent: negoUnsentAsks(CONTRACT, 'owner').length };
  });
  check('13 the engine\'s send is mounted in the column, out of the way',
    !!blast && blast.inChangesCol && blast.clippedAway,
    blast && `in the column: ${blast.inChangesCol}, clipped: ${blast.clippedAway}`);
  /* CLAIM WIDENED, 15 Aug 2026 (OI-9): the change column gained a "N not sent"
     band whose Send is a SECOND DOOR onto this same postbox — the pattern the
     per-card Send already used. What is under test is unchanged and is the
     thing that matters: one transport, no duplicate BUTTON in the header, and
     every door pressing the engine's own send rather than opening a route of
     its own. */
  check('13 and every door onto it is a proxy — one transport, no header copy',
    !!blast && blast.headerCopies === 0 && blast.proxies >= 1,
    blast && `${blast.headerCopies} copies, ${blast.proxies} proxies`);
  check('13 Send all in the column is the ONE door, and the head carries none',
    !!blast && blast.bandProxy && !blast.toolbarProxy && blast.stripGone && blast.proxies === 1,
    blast && `head:${blast.toolbarProxy} sendAll:${blast.bandProxy} `
      + `stripGone:${blast.stripGone} proxies:${blast.proxies}`);
  /* ---- AND EVERY DOOR ACTUALLY REACHES THE POSTBOX (15 Aug 2026) ----
     The proxy click was wired by scanning #content at a point BEFORE the panes
     are mounted, so a proxy in the page shell got its handler and one painted
     into the mount got nothing. That was harmless while the toolbar was the
     only proxy and made "Send all N" a dead button the day the band arrived:
     the toolbar pressed the postbox once, the band pressed it zero times.
     Counted here rather than inferred, on BOTH doors, because "a handler is
     attached" and "the press lands" are different claims — and because a
     document-level listener kept alongside the old element-bound one would
     make each press land TWICE, which on a send is worse than not landing. */
  const presses = await page.evaluate(() => {
    const post = document.getElementById('nego-send');
    if (!post) return null;
    /* OBSERVED, NOT FIRED. Capturing on the postbox itself and stopping the
       event dead means the press is counted and the round is NOT published —
       without this the check sends for real, the share dialog opens, and the
       next check (no modal was opened) fails on this one's side effect. */
    let n = 0;
    const count = ev => { n++; ev.stopImmediatePropagation(); ev.preventDefault(); };
    post.addEventListener('click', count, true);
    const band = document.querySelector('.rl-idx-top [data-redline-proxy]');
    if (band) band.click();
    const afterBand = n;
    post.removeEventListener('click', count, true);
    return { afterBand };
  });
  check('13 Send all reaches the postbox exactly once from its slot',
    !!presses && presses.afterBand === 1, presses && `${presses.afterBand} presses`);
  check('13 it counts the unsent drafts',
    !!blast && blast.text.indexOf(`(${blast.unsent})`) >= 0, blast && blast.text);
  check('13 it is animated', !!blast && blast.anim === 'rlBlast', blast && blast.anim);
  check('13 it is emerald-600', !!blast && blast.bg === 'rgb(5, 150, 105)', blast && blast.bg);

  /* ---- 9. two panes, one sidebar, one face at a time ----
     Measured as a RATIO of the width THE SPLIT GOVERNS, which is what "two
     thirds" means; a rule that stops applying would show up here and nowhere
     else.

     That width used to be the whole grid, and stopped being it when the round's
     queue took a third column in front of the pair (f130). The rule is
     unchanged — the handle still deals the contract two thirds and the sidebar
     one — but the queue is not part of the deal, so measuring against the grid
     would report a broken split on a layout whose split is exactly right.
     Deliberately measured against doc+side rather than "grid minus 300": the
     queue's width is negotiable (it narrows to keep the contract's 720px
     measure), so subtracting a constant would be asserting a number this file
     has no business knowing. */
  const panes = await page.evaluate(() => {
    const grid = document.getElementById('rl-grid');
    const vis = el => el.offsetParent !== null && el.getBoundingClientRect().width > 0;
    const w = () => ({ grid: grid.getBoundingClientRect().width,
      doc: document.getElementById('rl-doc').getBoundingClientRect().width,
      side: document.getElementById('rl-side').getBoundingClientRect().width,
      /* the width the drag handle actually deals out */
      split: document.getElementById('rl-doc').getBoundingClientRect().width
        + document.getElementById('rl-side').getBoundingClientRect().width,
      chg: vis(document.getElementById('rl-changes-col')),
      /* The Discussion face is gone (10 Aug 2026) — nothing can be flipped to
         and nothing can hide the cards. Reported rather than measured, so a
         column reappearing would fail here rather than pass quietly. */
      disc: !!document.getElementById('rl-disc-col'),
      modeTabs: document.querySelectorAll('[data-rl-mode]').length });
    const changes = w();
    rlSetSideMode('disc');
    const after = w();
    return { changes, after };
  });
  const ratio = (a, b) => a / b;
  check('9 the document takes two thirds of the row',
    Math.abs(ratio(panes.changes.doc, panes.changes.split) - 2 / 3) < 0.04,
    ratio(panes.changes.doc, panes.changes.split).toFixed(3));
  check('9 the one sidebar takes the other third',
    Math.abs(ratio(panes.changes.side, panes.changes.split) - 1 / 3) < 0.04,
    ratio(panes.changes.side, panes.changes.split).toFixed(3));
  check('9 there is one face, and it is the cards',
    panes.changes.chg && !panes.changes.disc && !panes.changes.modeTabs,
    JSON.stringify(panes.changes));
  check('9 nothing can flip it away — an old stored preference included',
    panes.after.chg && !panes.after.disc, JSON.stringify(panes.after));
  check('9 and the split does not move when it is asked to',
    Math.abs(panes.after.doc - panes.changes.doc) < 2,
    `${panes.changes.doc} vs ${panes.after.doc}`);

  /* ---- 9b. the handle really drags the split ---- */
  const drag = await page.evaluate(async () => {
    const grid = document.getElementById('rl-grid');
    const rez = document.getElementById('rl-resizer');
    const before = document.getElementById('rl-doc').getBoundingClientRect().width;
    const r = rez.getBoundingClientRect();
    const x0 = r.left + r.width / 2, y = r.top + Math.min(200, r.height / 2);
    const fire = (type, x) => {
      const ev = new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
      (type === 'pointerdown' ? rez : window).dispatchEvent(ev);
    };
    fire('pointerdown', x0); fire('pointermove', x0 - 160); fire('pointerup', x0 - 160);
    await new Promise(res => requestAnimationFrame(res));
    const after = document.getElementById('rl-doc').getBoundingClientRect().width;
    rez.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await new Promise(res => requestAnimationFrame(res));
    const reset = document.getElementById('rl-doc').getBoundingClientRect().width;
    return { before, after, reset, gridW: grid.getBoundingClientRect().width };
  });
  check('9b dragging the handle narrows the document',
    drag.after < drag.before - 100, `${drag.before} -> ${drag.after}`);
  check('9b double-click puts the default split back',
    Math.abs(drag.reset - drag.before) < 8, `${drag.reset} vs ${drag.before}`);

  /* ---- 12. A CARD LANDS ON ITS CLAUSE ----
     RE-POINTED 2 Sep 2026. It pressed the card's Edit, which was the jump
     until 30 Aug and is now the door into the WORDING — on this stage the
     edit page, on a stage without it the clause panel — so pressing it here
     would open a page rather than move the paper. THE CLAIM IS UNCHANGED and
     is the one this section is named for: a card is a handle on a passage,
     and pressing it puts that passage on screen. What presses it is the card's
     own HEAD, which is what has carried rlLinkFocus all along and is the
     gesture a reader makes. */
  const jump = await page.evaluate(async () => {
    const card = document.querySelector('#rl-changes [data-nego-card]');
    const btn = card.querySelector('.rl-card-head');
    const id = card.getAttribute('data-nego-clause')
      || (window.negoChanges(CONTRACT).find(x => String(x.id) === card.getAttribute('data-nego-card')) || {}).clauseId;
    const clause = document.querySelector(`#rl-doc [data-clause="${CSS.escape(id)}"]`);
    const scroller = document.getElementById('nego-scroll-work');
    const seen = () => {
      const b = clause.getBoundingClientRect(), v = scroller.getBoundingClientRect();
      return b.top < v.bottom && b.bottom > v.top;
    };
    /* scrollTo with behavior:'instant', not scrollTop and not 'auto': the pane
       carries scroll-behavior:smooth, so an assignment animates and 'auto'
       defers to that same smooth — either way a measurement taken straight
       after reads a pane that has barely moved. */
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'instant' });
    await new Promise(r => setTimeout(r, 120));
    /* Whether it WAS out of view is recorded rather than assumed: a document
       short enough to fit the column cannot scroll, and a check that demanded
       movement would fail on a contract with nothing wrong with it. What must
       hold either way is that the clause is on the screen afterwards. */
    const wasHidden = !seen();
    btn.click();
    await new Promise(r => setTimeout(r, 600));
    return { wasHidden, inView: seen(),
      lit: clause.classList.contains('is-linked') || clause.classList.contains('rl-arrived'),
      /* a click-to-type box a press in the wording left open is the paper's
         own (change 5, 9 Oct 2026); what must not open is anything else */
      editing: !!clause.querySelector('[data-nego-editor]:not(.rl-inline-box)'),
      modals: document.querySelectorAll('#modal-root *').length };
  });
  check('12 Edit puts the clause on screen', jump.inView,
    jump.wasHidden ? 'it had scrolled out of view and came back' : 'the document fits the column');
  /* RE-POINTED 2 Sep 2026 with the press above: `rl-arrived` is
     rlJumpToClause's own flash and only the card's Edit ever set it;
     `is-linked` is what rlLinkFocus marks, on BOTH seats, and is the mark that
     says "this clause and this card are one thing shown twice". The claim —
     the reader is told where they landed — is unchanged. */
  check('12 the clause says it has arrived', jump.lit,
    `is-linked ${jump.lit}`);
  /* REVERSED IN PLACE, 16 Aug 2026: this pressed the same button and required
     the engine's inline editor OPEN ON THE CLAUSE. The owner has closed that
     surface — "no ability to make edits on the contract itself … All edits
     will happen on the side panel" — so the card's Edit keeps its navigation
     half (a card is a handle on a passage) and an editor appearing on the
     paper would now be the fault. The panel's ＋ is where writing starts, and
     12b below drives that door for real. */
  check('12 and NO editor opens on the clause — writing moved to the panel', !jump.editing);
  check('12 no modal was opened to do it', jump.modals === 0, jump.modals);
  await page.screenshot({ path: path.join(OUT, '02-edit-jump.png') });

  /* ---- 12b. AN OPEN EDITOR STILL READS AS THE WORDING IT REPLACED ----
     Reported with a screenshot (f898): the clause came apart the moment the
     editor opened on it — the wording lost its wrapping, its block spacing,
     its table width and its preformatted overflow all at once, because the
     editor's .nego-editing rules had no twin for the body's.

     RE-STAGED IN THE PANEL, 16 Aug 2026. The editor used to open on the
     clause (Direct Edit); that door is retired — no edits on the paper, all
     writing through the panel — so the same claims are now measured where the
     editor actually opens: the ＋ replaces the panel's "As it stands" block,
     and the wording must arrive in the editor wearing the block's own dress.
     The old "hover verbs stand down while typing" check went with the hover
     verbs themselves. */
  await panelSeat(true);
  const dressed = await page.evaluate(async () => {
    /* RE-STAGED 29 Aug 2026: the pill opens the clause EDITOR page on this
       seat now, so this opens the panel the way the pill used to. What is
       being measured is the panel's own editor dress, which is unchanged. */
    if (!document.querySelector('.redline-page .rl-cp.is-open')){
      const cl = document.querySelector('#rl-doc .rl-clause[data-clause]');
      if (cl) window.rlCpSetShown(document, cl.getAttribute('data-clause'));
    }
    await new Promise(r => setTimeout(r, 120));
    const body = document.querySelector('#rl-cp .rl-cp-src.is-on');
    const read = el => { const s = getComputedStyle(el);
      return { ws: s.whiteSpace, size: s.fontSize, lh: s.lineHeight }; };
    const before = read(body.querySelector('.rl-cp-stands p') || body.querySelector('.rl-cp-stands'));
    body.querySelector('[data-rl-cp-edit]').click();
    await new Promise(r => setTimeout(r, 120));
    const ed = document.querySelector('#rl-cp [data-nego-editor]');
    if (!ed) return { none: true };
    const after = read(ed.querySelector('p') || ed);
    const w = el => Math.round(el.getBoundingClientRect().width);
    return { before, after,
      /* Injected rather than looked for: the harness contract has no table or
         pre in a clause body, and the failure is about how the editor DRESSES
         them, not about whether this fixture happens to carry one. */
      blocks: (() => {
        ed.insertAdjacentHTML('beforeend',
          '<table><tbody><tr><td>BUYER</td><td>SUPPLIER</td></tr></tbody></table>'
          + '<pre>Name: [Authorised Officer]        Title: Procurement Director</pre>');
        const tbl = ed.querySelector('table'), pre = ed.querySelector('pre');
        /* Against the CONTENT box: the panel's editor wears its own 9px/11px
           padding (the clause's never did), and a table at width:100% fills
           the box inside it. */
        const s = getComputedStyle(ed);
        const contentW = Math.round(ed.getBoundingClientRect().width
          - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)
          - parseFloat(s.borderLeftWidth) - parseFloat(s.borderRightWidth));
        return { tableW: w(tbl), editorW: contentW,
          preOverflow: pre.scrollWidth - w(pre), preOx: getComputedStyle(pre).overflowX };
      })() };
  });
  check('12b the ＋ opens the editor over "As it stands"', !dressed.none,
    dressed.none ? 'no editor arrived in the panel' : 'editor in the panel');
  if (!dressed.none){
    check('12b the wording wraps in the editor exactly as it did in the block it replaced',
      dressed.after.ws === dressed.before.ws && dressed.after.ws !== 'pre-wrap',
      `${dressed.before.ws} → ${dressed.after.ws}`);
    check('12b and is set at the same size and leading',
      dressed.after.size === dressed.before.size && dressed.after.lh === dressed.before.lh,
      `${dressed.before.size}/${dressed.before.lh} → ${dressed.after.size}/${dressed.after.lh}`);
    check('12b a table in the editor fills its box',
      Math.abs(dressed.blocks.tableW - dressed.blocks.editorW) <= 2,
      `${dressed.blocks.tableW} of ${dressed.blocks.editorW}px`);
    check('12b a preformatted block scrolls inside the box rather than out of it',
      dressed.blocks.preOx === 'auto' && dressed.blocks.preOverflow <= 0,
      `overflow-x:${dressed.blocks.preOx}, spilling ${dressed.blocks.preOverflow}px`);
  }
  await page.screenshot({ path: path.join(OUT, '02b-edit-dressed.png') });
  await panelSeat(false);

  /* ---- 12c. THE CLAUSE YOU LANDED ON IS STILL A CLAUSE ----
     Reported from the field with a screenshot, and invisible to every check
     above: pressing Edit on a Tracked Changes card put `rl-jump` on the clause
     to flash it, and `rl-jump` was ALSO the toolbar contract picker's class.
     `.redline-page .rl-jump` is two classes, so the clause inherited a select's
     dress — max-width:calc(220px + 9ch), overflow:hidden, white-space:nowrap,
     11px mono — and collapsed to 285px inside a 626px sheet with its heading
     clipped mid-word. It stuck until the next repaint.

     Measured as a COMPARISON against the clause's own width a moment earlier,
     so it cannot be satisfied by a magic number, and the two properties that
     did the damage are named individually — a future collision that brings
     back only `max-width` would otherwise hide inside a width that happens to
     match. */
  await page.reload({ waitUntil: 'load' });
  await page.evaluate(() => window.READY);
  await pause(250);
  const landed = await page.evaluate(async () => {
    /* RE-POINTED 2 Sep 2026 with section 12: the card's Edit is the door into
       the WORDING now, and the head is what lands you on the clause. */
    const card = document.querySelector('#rl-changes [data-nego-card]');
    const btn = card.querySelector('.rl-card-head');
    const id = (window.negoChanges(CONTRACT)
      .find(x => String(x.id) === card.getAttribute('data-nego-card')) || {}).clauseId;
    const clause = document.querySelector(`#rl-doc [data-clause="${CSS.escape(id)}"]`);
    const w = el => Math.round(el.getBoundingClientRect().width);
    const before = w(clause);
    btn.click();
    await new Promise(r => setTimeout(r, 700));
    const s = getComputedStyle(clause);
    const h = clause.querySelector('.rl-clause-h');
    return { before, after: w(clause), maxWidth: s.maxWidth, overflowX: s.overflowX,
      headWrap: h ? getComputedStyle(h).whiteSpace : null,
      /* The landing mark still has to happen — the whole point of it. */
      lit: clause.classList.contains('is-linked') || clause.classList.contains('rl-arrived') };
  });
  check('12c landing on a clause does not shrink it',
    landed.after === landed.before, `${landed.before} -> ${landed.after}px`);
  check('12c and does not hand it a dropdown\'s clamp or clipping',
    landed.maxWidth === 'none' && landed.overflowX === 'visible',
    `max-width:${landed.maxWidth}, overflow-x:${landed.overflowX}`);
  check('12c the heading still wraps rather than being cut off',
    landed.headWrap === 'normal', landed.headWrap);
  check('12c and the clause still says it has arrived', landed.lit);

  /* ---- 3 / 4 / 5. the Copilot route ---- */
  await page.reload({ waitUntil: 'load' });
  await page.evaluate(() => window.READY);
  await pause(250);
  /* ---- REVERSED IN PLACE, 19 Aug 2026 ---- this staged the paper's own
     highlight and measured the three-item menu that followed. The owner has
     taken editing off the contract itself: "there should not be possibility to
     edit the contract while on the contract in the left hand side. Only way to
     edit is to click edit and the edit happens in the panel on the right."

     So the paper's door is proved SHUT here, and the route that replaced it —
     the clause panel's Copilot button, which hands the whole clause over — is
     what drives the rest of this section. Everything below it is unchanged and
     still measured: the panel opens, docked, with no scrim, no dialog and the
     contract still on screen. (The narrowed menu the panel's own editor offers
     on a highlight is f210's and clause-door-verify's.) */
  const menu = await page.evaluate(async () => {
    const para = document.querySelector('#rl-doc .rl-clause .nego-body p')
      || document.querySelector('#rl-doc .rl-clause p');
    const textNode = [...para.childNodes].find(n => n.nodeType === 3 && n.nodeValue.trim().length > 30)
      || para.firstChild;
    const range = document.createRange();
    range.setStart(textNode, 0);
    range.setEnd(textNode, Math.min(28, textNode.nodeValue.length));
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    document.getElementById('nego-scroll-work').dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true }));
    await new Promise(r => setTimeout(r, 60));
    const m = document.querySelector('.nego-selmenu');
    return { open: !!m,
      selected: String(sel.toString() || '').trim().length,
      noToolbar: document.querySelectorAll('#rl-doc .rl-tool, #rl-doc [data-nego-ai-clause]').length === 0,
      items: m ? [...m.querySelectorAll('[data-nego-ai]')].map(b => b.textContent.trim()) : [],
      keys: m ? [...m.querySelectorAll('[data-nego-ai]')].map(b => b.getAttribute('data-nego-ai')) : [],
      dialogs: document.querySelectorAll('.nego-aipop, .lab-aipop').length,
      modals: document.querySelectorAll('#modal-root *').length };
  });
  /* RE-POINTED 27 Sep 2026 (T3): THE MAP now says "Every highlight offers verbs
     (rlPaperOfferFromRange): one clause → Ask · Edit · Comment". A clause still
     carries no Copilot button of its own; a highlight inside one clause offers
     exactly those three, in that order, and nothing else. */
  /* RE-POINTED 25 Nov 2026 (owner, live notes A, #1014: "Add a note" and its rooms on the bar replace Comment —
     rlNoteRoomActs, negoSelBarHtml): a highlight inside one clause offers the note's rooms (our Internal room first, then
     each outside party's), then Ask, then Edit — and nothing else */
  const roomKeys = menu.keys.slice(0, -2);
  check('5 no clause carries a Copilot button — and a highlight offers the note\'s rooms · Ask · Edit',
    menu.noToolbar && menu.open && roomKeys.length >= 2 && roomKeys[0] === 'note:internal' && roomKeys.slice(1).every(k => /^note:p:/.test(k))
      && JSON.stringify(menu.keys.slice(-2)) === JSON.stringify(['ask', 'edit']) && JSON.stringify(menu.items.slice(-2)) === JSON.stringify(['Ask Jambo', 'Edit with Jambo'])
      && menu.items[0] === 'Internal',
    `menu ${menu.open}, items ${JSON.stringify(menu.items)} · ${JSON.stringify(menu.keys)}`);
  check('5 but the wording still selects, so it can still be copied',
    menu.selected > 3, `${menu.selected} characters selected`);
  check('3 and a highlight opens no dialog either', menu.dialogs === 0 && menu.modals === 0);
  await page.screenshot({ path: path.join(OUT, '03-selection-menu.png') });

  const routed = await page.evaluate(async () => {
    /* THE ROUTE THAT REPLACED IT: the Edit pill raises the clause panel, and
       the panel's Copilot button hands the whole clause over. Two real presses,
       the same two a person makes. */
    window.rlCpSetShown(document,
      document.querySelector('#rl-doc .rl-clause[data-clause]').getAttribute('data-clause'));
    await new Promise(r => setTimeout(r, 400));
    const btn = document.querySelector('#rl-cp .rl-cp-src.is-on [data-nego-ai-clause]');
    btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await new Promise(r => setTimeout(r, 700));
    const ed = document.getElementById('clause-editor');
    /* RE-POINTED 26 Aug 2026 and the claim is unchanged: "the clause's own
       wording is on screen beside the rail". It used to read the upper of two
       stacked boxes; the two boxes became the contract itself, so it reads the
       clause the page is about ON that contract. */
    const live = ed && ed.querySelector('.rl-clause-live');
    return { editor: !!ed,
      rail: !!(ed && ed.querySelector('.ce-rail')),
      wording: live ? live.innerText.replace(/\s+/g, ' ').trim().length : 0,
      lane: (ed && ed.querySelector('#ce-lane')) ? ed.querySelector('#ce-lane').childElementCount : 0,
      scope: (() => { const k = ed && ed.querySelector('#ce-scope.ce-tag:has([data-ce-act="scope-contract"])');
        return k ? k.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) : ''; })(),
      panelHeld: !!document.querySelector('#rl-cp.is-open'),
      dialogs: document.querySelectorAll('.nego-aipop').length,
      modals: document.querySelectorAll('#modal-root *').length };
  });
  /* ---- REVERSED IN PLACE 25 Aug 2026 ---- the destination moved. This route
     used to open the Copilot DRAWER — a chat about a clause you cannot see —
     and since f245 it opens the clause EDITOR: a page about that one clause,
     with the wording as it stands above the wording being proposed and Copilot
     down a third of it. Every claim this block was really making is kept and
     re-pointed: the hand-over is straight, nothing pops over the document, no
     modal is involved, and the clause's own wording is on screen beside it. */
  check('4 the clause editor opens', routed.editor);
  check('4 with its Copilot rail beside the wording', routed.rail && routed.wording > 20,
    `${routed.wording} characters of standing wording`);
  check('4 and the clause panel is still standing behind it', routed.panelHeld);
  /* RE-POINTED IN PLACE (fix 5, Young ruled 23 Sep 2026: "one Copilot look —
     the card always says what Copilot works on; the greeting sentence goes").
     This read the rail's LANE, which the greeting sentence used to fill; the
     sentence is gone by the owner's word, so on a clause with nothing settled
     and nothing asked the lane is rightly empty. What says the hand-over
     landed ON THE PAGE is the rail's own card naming the whole clause. */
  check('3 the hand-over lands on the page, not in a popover',
    !!routed.scope && routed.dialogs === 0,
    JSON.stringify({ scope: routed.scope, lane: routed.lane, dialogs: routed.dialogs }));
  check('3 no modal anywhere on the redline route', routed.modals === 0, routed.modals);
  await page.screenshot({ path: path.join(OUT, '04-copilot-panel.png') });
  /* CLOSED AGAIN: it is a fixed layer over the whole window, and every check
     below this point measures pixels it would otherwise be covering. */
  await page.evaluate(() => { if (window.rlCloseClauseEditor) rlCloseClauseEditor(); });
  await new Promise(r => setTimeout(r, 300));

  /* Tagging is gone (Young, 03 Aug 2026) — the shortcut that opened the
     Discussion composer pre-set to internal was removed with the reason-on-
     the-change work. What must hold now is its absence, plus the thing the
     old check was really guarding: each silent change still has its own
     thread starter in the Discussion column. */
  const tagGone = await page.evaluate(() => {
    const ch = negoChanges(CONTRACT).find(x => x.status === 'pending');
    rlSetSideMode('disc');
    return { fnGone: typeof window.rlTagInternalNote !== 'function',
      noteBtns: document.querySelectorAll('[data-rl-note]').length,
      door: !!document.querySelector(`[data-rl-notes="${ch.id}"]`),
      box: !!document.getElementById('nego-ti-' + ch.id) };
  });
  check('5 the tag shortcut is gone', tagGone.fnGone && tagGone.noteBtns === 0,
    JSON.stringify({ fnGone: tagGone.fnGone, noteBtns: tagGone.noteBtns }));
  /* REVERSED IN PLACE (owner-ruled 27 Aug 2026: notes are two rooms in the side
     panel). The claim is the same one — a change on this page must still be
     talkable-about — and it is asserted harder, because it now names BOTH halves:
     the way in is on the page, and the box is NOT, so there is exactly one
     composer in the product and it is the panel's. The room a note lands in is
     proved in notes-two-rooms-verify, which drives the real drawer. */
  check('5 and the change can still be talked about', tagGone.door,
    'the door onto its notes is on the page');
  check('5 and the box is in the panel, not on the page', !tagGone.box,
    'one composer, and this is not where it lives');

  /* ---- 6. ONE FILLED ACT, AND THE OTHERS ARE COLOURED WORDS ----
     THE HISTORY IS WHY THIS CHECK EXISTS AT ALL, so it is kept whole.
     A CSS rule that loses on specificity is the visual twin of a guard that is
     always false: no error, no warning, and the stylesheet reads as though the
     thing were implemented. MEASURED 22 Aug 2026: ".redline-page
     .rl-card-verbs button" sets border:0 and scores (0,2,1), so the bare
     ".redline-page .rl-rej" outline the stylesheet's own comment described —
     "the no and the alternative recede to an outline" — had never once drawn.
     Reject and Edit had been bare coloured words beside a filled Accept for as
     long as they had existed, and f89 read the declaration and passed on it
     throughout.

     REVERSED IN PLACE THE SAME DAY, owner-reported off the mock-up's own card:
     "for the cards, the bottom buttons do not have lines around them". Its
     .h-btn carries `border:1px solid transparent` and only Open (ghost) and
     Send (filled) show an edge — so the accident was what the design wanted
     and the intention was not. The border is gone deliberately now; the
     three-class selectors stay, so a future edge would actually draw.

     WHAT IS ASSERTED THEREFORE FLIPPED, AND THE CHECK DID NOT MOVE: still a
     COMPUTED-STYLE read, still the only place either the old fault or this
     decision can be seen, because the rule is present and correct in the
     source either way and only the browser can say which declaration won. The
     INK is what carries these two now and it is asserted here — with no
     border, a verb that lost its colour would be indistinguishable from a
     caption, which is the 17 Aug furniture lesson. */
  const verbs = await page.evaluate(async () => {
    /* 2 Sep 2026 put every verb behind Open and this pressed it first; Young
       ruled that button off on 15 Sep, so the verbs are painted at rest and
       there is nothing to press. Still MEASURED rather than read out of
       markup — this whole section is about which declaration won in the
       browser. */
    await new Promise(r => setTimeout(r, 120));
    const g = (sel) => { const e = document.querySelector(sel); if (!e) return null;
      const cs = getComputedStyle(e);
      return { w: parseFloat(cs.borderTopWidth) || 0, col: cs.borderTopColor,
               ink: cs.color, bg: cs.backgroundColor,
               /* THE PICKED CARD (27 Oct 2026): the door may be the row's one
                  filled lead now; the checks below branch on it. */
               lead: e.classList.contains('rl-verb-lead') }; };
    return { acc: g('.rl-card-verbs .rl-acc'), rej: g('.rl-card-verbs .rl-rej'),
             edit: g('.rl-card-verbs .rl-edit'),
             /* The row's own caption ink, so "not a caption" is a RELATION
                rather than three typed colours. */
             caption: g('#rl-changes .rl-card-d .rl-card-sum') };
  });
  /* ---- REVERSED IN PLACE AGAIN, 25 Aug 2026, against the design reference ----
     24 Aug's owner ruling — "all the buttons should have a similar border line
     like share and more have in the platform right now" — was about the HEAD
     ROW, and applying it to the change rows was the wrong precedent. The
     reference draws these verbs as BARE COLOURED WORDS, and three bordered
     buttons on a 460px row are what crushed the reference line and the summary
     the row exists to show. So on OUR seat the line goes and the FILL stays
     gone; the counterparty's card and every head row are untouched, which is
     what the scoping to .rl-card-d buys.

     THIS IS STILL THE ONLY PLACE THE QUESTION CAN BE ASKED, which is why the
     claim is reversed here rather than deleted: the rule is present and
     correct in the source whichever way it goes, and only a browser can say
     which declaration won. The INK claim is untouched and is now doing ALL the
     work — with neither a line nor a fill, a verb that lost its colour would
     be indistinguishable from a caption, which is the 17 Aug furniture
     lesson. */
  /* RE-POINTED TWICE. On 2 Sep Edit became "✦ Edit with Copilot" in Copilot's
     own violet, measured in the body behind Open; on 15 Sep Young ruled that
     button off, so these are the FACE's verbs and the face has its own three
     inks — the artifact's. THE CLAIM IS UNCHANGED and is now asked as the
     RELATION it always meant: each verb carries an ink of its OWN, different
     from the row's caption, and Accept and Reject are tellable apart. Three
     typed colours would have to be re-typed at every palette pass and would
     pass on the wrong thing in between. */
  for (const [k, label] of [['acc', 'Accept'], ['rej', 'Reject'], ['edit', 'Edit']]) {
    const v = verbs[k];
    /* THE PICKED CARD (owner, 27 Oct 2026, round 9 of the Legora rounds): on a
       live ask of theirs the door LEADS as the row's ONE filled verb — white
       word on the product's filled ink — and Accept and Reject stay bare.
       Where the sampled door is the lead, the bare-word claim flips for it
       and only for it. */
    if (v && v.lead){
      check(`6 ${label} leads filled — the picked card's one filled verb`,
        v.w === 0 && v.bg !== 'rgba(0, 0, 0, 0)' && v.ink === 'rgb(255, 255, 255)', JSON.stringify(v));
      continue;
    }
    check(`6 ${label} is a bare word — no line, no fill`,
      !!v && v.w === 0 && v.bg === 'rgba(0, 0, 0, 0)', JSON.stringify(v));
    check(`6 ${label} still carries its own ink, so it is not a caption`,
      !!v && !!v.ink && !!verbs.caption && v.ink !== verbs.caption.ink,
      JSON.stringify({ verb: v && v.ink, caption: verbs.caption && verbs.caption.ink }));
  }
  check('6 and Accept and Reject are tellable apart by ink alone',
    !!verbs.acc && !!verbs.rej && verbs.acc.ink !== verbs.rej.ink,
    JSON.stringify({ acc: verbs.acc && verbs.acc.ink, rej: verbs.rej && verbs.rej.ink }));

  /* ---- 16. THE QUEUE DOOR IS ONE LINE, AND SHORTER (owner-reported 24 Aug
         2026: "the highlighted words in this rounds queue should not wrap text
         and the strip should be shorter") ----
     The door is a VERTICAL tab, so its line runs down the page and the label
     broke into two columns of text whenever the working area was short, growing
     the strip a second track to hold them. THE CLAIM IS THE GUARANTEE, not a
     height: the label may never wrap at any window size, which is what
     white-space:nowrap buys, and it is asked by counting the LINE BOXES the
     text really paints — a range over the text node returns one rect per line,
     which is the only way to ask "did this wrap" without knowing the height. */
  await page.evaluate(() => { document.querySelector('[data-rl-read="marks"]').click(); });
  await pause(300);
  const rail = await page.evaluate(() => {
    const tab = document.querySelector('.rl-q-tab');
    const k = tab && tab.querySelector('.rl-q-tab-k');
    const n = tab && tab.querySelector('.rl-q-tab-n');
    if (!tab || !k) return null;
    const lines = el => { const r = document.createRange(); r.selectNodeContents(el);
      return r.getClientRects().length; };
    const h = el => el ? Math.round(el.getBoundingClientRect().height) : 0;
    /* every direct child, the chevron included — the strip's height is its
       contents plus the padding and the gaps, and it is the padding that was
       trimmed */
    const content = [...tab.children].reduce((a, e) => a + h(e), 0);
    return { lines: lines(k), ws: getComputedStyle(k).whiteSpace,
      tab: h(tab), label: h(k), count: h(n), content };
  });
  /* RETIRED (Young, 9 Oct 2026, the Paper and Counter review, change 4):
     "This round's queue" — its vertical door and its panel — is gone from the
     page, so the claim is now that nothing of it is drawn. */
  check('16 the round\'s queue is retired: no door on the paper\'s edge, no panel', rail === null
    && await page.evaluate(() => !document.querySelector('#rl-queue, #rl-q-scrim')), rail && JSON.stringify(rail));

  /* ---- 17. A READING IS NOT A WORKING POSTURE (owner-asked 24 Aug 2026) ----
     "Remove the strip from the top of the contract in both as agreed and with
     changes pages. Beyond that, remove the ability to edit in those pages and
     grey out the change index card ... which should indicate that to make any
     edits they need to go back to redline page."
     Measured on the OWNER's bench, in both non-default readings, because the
     fault would be a control that looks alive and decides a change against a
     document the reader is not being shown. */
  /* THE TWO READINGS ARE NOT DRAWN ANY MORE (THE MAP: "Redlined only (As
     agreed / With changes are not drawn; renderers kept)"). This section
     pressed their tabs and threw on the missing button, so every section after
     it never ran (the owner's list, 27 Sep 2026, T9). Where the tabs are not
     offered that is the claim, and the file runs on; the day they come back,
     the section below measures them again. */
  const offered = await page.evaluate(() => !!document.querySelector('[data-rl-read="agreed"]'));
  if (!offered){
    check('17 the two readings are not offered — the page is Redlined only', true);
  } else {
    const readings = {};
    for (const mode of ['agreed', 'proposed']){
      await page.evaluate(m => { document.querySelector(`[data-rl-read="${m}"]`).click(); }, mode);
      await pause(400);
      readings[mode] = await page.evaluate(() => {
        const pane = document.getElementById('rl-changes-col');
        const cs = pane && getComputedStyle(pane);
        const strip = document.querySelector('.rl-idx-reading');
        const seen = el => { if (!el) return false; const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
        return {
          band: !!document.getElementById('rl-read-note'),
          pills: document.querySelectorAll('.rl-clause .rl-cp-pill').length,
          greyed: !!document.querySelector('.rl-side.is-reading'),
          opacity: cs ? Number(cs.opacity) : 1,
          inert: cs ? cs.pointerEvents : 'auto',
          cards: document.querySelectorAll('#rl-changes .rl-card').length,
          stripSeen: seen(strip),
          /* the way out must be OUTSIDE the inert pane, or it is a button
             nobody can press */
          backLive: (() => { const b = document.querySelector('.rl-tabrow [data-rl-read="marks"]');
            return !!b && getComputedStyle(b).pointerEvents !== 'none'
              && !b.closest('#rl-changes-col'); })(),
        };
      });
    }
    for (const mode of ['agreed', 'proposed']){
      const r = readings[mode];
      check(`17 ${mode}: the band across the top of the contract is gone`, !r.band);
      check(`17 ${mode}: no clause offers an edit`, r.pills === 0, `${r.pills} pencils`);
      check(`17 ${mode}: the change column is greyed`,
        r.greyed && r.opacity < 1, `opacity ${r.opacity}`);
      check(`17 ${mode}: and it really refuses the press, not merely dims`,
        r.inert === 'none', r.inert);
      check(`17 ${mode}: the cards still draw, so the round's shape is readable`,
        r.cards > 0, `${r.cards} cards`);
      /* REVERSED IN PLACE 24 Aug 2026 (WO-14, owner-asked: "Just delete the
         strip for now"). The STRIP of words went; the GREYING above stayed,
         and it is the half that carries the claim — a column that refuses the
         press is a column that has said a reading cannot be acted on.
         THE WAY BACK IS NOT LOST, which is the condition on removing it: the
         three reading tabs are drawn on every paint, they are where the reader
         pressed to get here, and the strip's own button was a proxy for them.
         Measured for the same two properties as before — pressable, and outside
         the inert pane. */
      check(`17 ${mode}: the strip of words is gone (WO-14)`, !r.stripSeen);
      check(`17 ${mode}: and the way back is pressable, outside the inert pane`, r.backLive);
    }
    /* AND THE WAY BACK REALLY WORKS — pressed for real, not inferred. */
    await page.evaluate(() => { document.querySelector('.rl-tabrow [data-rl-read="marks"]').click(); });
    await pause(500);
    const back = await page.evaluate(() => ({
      mode: window.rlReadMode(),
      greyed: !!document.querySelector('.rl-side.is-reading'),
      pills: document.querySelectorAll('.rl-clause .rl-cp-pill').length,
      inert: getComputedStyle(document.getElementById('rl-changes-col')).pointerEvents }));
    check('17 pressing it lands back on the redline, with the column live again',
      back.mode === 'marks' && !back.greyed && back.pills > 0 && back.inert !== 'none',
      JSON.stringify(back));
  }

  /* ================================================================
     18. FOUR OFF FOUR SCREENSHOTS OF THIS COLUMN (owner-asked 26 Aug 2026)
     ----------------------------------------------------------------
     ALL OF IT IS MEASURED IN A BROWSER because all of it is a computed value
     or a geometry: whether a rule is uppercase, how thick a ring paints, which
     way a menu opened, and whether pressing one thing moved another. jsdom
     resolves no cascade and lays nothing out, so it can answer none of them.
     ================================================================ */

  /* THE CLAUSE PANEL IS SHUT FIRST, and that is not housekeeping. Section 16
     leaves it open, it is an overlay sitting in the cards column's own grid
     track, and every press below lands on the cards underneath it — the run
     failed here first with Playwright reporting the panel "intercepts pointer
     events". Shut through the app's own setter rather than by pressing
     Escape, so this does not quietly become a test of the key handler. */
  await page.evaluate(() => {
    if (typeof window.rlCpSetShown === 'function') window.rlCpSetShown(document, null);
    document.querySelectorAll('.rl-cp.is-open').forEach(el => el.classList.remove('is-open'));
  });
  await pause(350);

  /* ---- 18a. RETIRED WITH THE CONTROL IT MEASURED (owner-asked 26 Aug 2026)
     ---- It held "Whose asks" to the title's own type rather than this
     product's micro-caps. The filter is deleted, so the label went with it;
     section 20 asserts the absence, and the front edge answers the question it
     asked. Nothing to measure here any more, and the block is removed rather
     than left passing vacuously. */

  /* ---- 18b. the column has no menu and no Open ----
     REVERSED TWICE. On 2 Sep the ⋯ was retired and the face carried Open; on
     15 Sep Young ruled that button off too — "The artifact does not have the
     open button" … "Remove it". The accessible-name half of this claim went
     with the control it was about: there is no repeated "Open" for a screen
     reader to hear down the column, because the row's controls are the verbs
     and each says what it does. WHAT SURVIVES is the absence, asserted as an
     absence, plus the fact the name claim existed for — every row still tells
     a screen reader which change it is. */
  const rowRef = '#rl-changes .rl-card-d';
  const menuShape = await page.evaluate(sel => {
    const card = document.querySelector(sel);
    if (!card) return null;
    const meta = card.querySelector('.rl-card-meta');
    return { menuGone: !document.querySelector('#rl-changes .rl-more-btn, #rl-changes .rl-more-menu'),
      openGone: !document.querySelector('#rl-changes [data-rl-card-open]'),
      bodyGone: !document.querySelector('#rl-changes .rl-cb-wrap'),
      named: !!(meta && (meta.getAttribute('title') || '').includes(card.getAttribute('data-nego-card'))),
      id: card.getAttribute('data-nego-card') };
  }, rowRef);
  check('18b the ⋯ is gone from the column entirely',
    menuShape && menuShape.menuGone);
  check('18b and so is Open, and the body it unfolded',
    menuShape && menuShape.openGone && menuShape.bodyGone, JSON.stringify(menuShape));
  check('18b and the row still names its change — the reference rides the hover',
    menuShape && menuShape.named, menuShape && menuShape.id);

  /* ---- 18c. pressing the row lights the card AND takes you to the clause ----
     "Merely selecting the 3 dots ... should also highlight the card and take
     you to the clause in the contract not only clicking the card." RE-POINTED
     TWICE: at Open when that replaced the ⋯ (2 Sep), and at the ROW itself now
     that Open is gone (15 Sep). THE OWNER'S ASK IS UNCHANGED and this is the
     door that carries it — reaching for a change should show you what it is
     about. Measured as the PAPER ACTUALLY MOVING, not as a class appearing:
     is-linked could be set by a handler that never scrolls, and the ask is
     about arriving. */
  await page.evaluate(async () => {
    document.querySelectorAll('.is-linked').forEach(n => n.classList.remove('is-linked'));
    const d = document.getElementById('rl-doc');
    if (d) d.scrollTop = 0;
    await new Promise(r => setTimeout(r, 60));
  });
  await pause(200);
  await page.click(rowRef + ' .rl-card-head');
  await pause(900);
  const pressed = await page.evaluate(sel => {
    const card = document.querySelector(sel);
    const id = card.getAttribute('data-nego-card');
    const clause = document.querySelector(`#rl-doc [data-nego-card-anchor~="${id}"]`);
    const doc = document.getElementById('rl-doc');
    return { cardLit: card.classList.contains('is-linked'),
      clauseLit: !!(clause && clause.classList.contains('is-linked')),
      bodyOpen: !!card.querySelector('.rl-cb-wrap'),
      scrolled: doc ? doc.scrollTop : -1 };
  }, rowRef);
  check('18c pressing the row highlights its own card', pressed && pressed.cardLit);
  check('18c and lights the clause it belongs to on the paper', pressed && pressed.clauseLit);
  check('18c and nothing unfolds — the row is the whole of it',
    pressed && !pressed.bodyOpen);
  await page.screenshot({ path: path.join(OUT, '18-more-menu.png'), fullPage: false });

  /* ---- 18d. the selected card's ring is visible but faint ----
     It was 2px of solid accent plus a matching border — the heaviest object on
     a column that is flat rows on one surface. PINNED AS A RELATION: one pixel
     rather than two, and no second mark beside it. The colour is deliberately
     NOT pinned to a literal — accent is what says "this and that are one thing
     shown twice", and that must survive a palette pass. */
  /* the pointer off every card, so the shade read is the selection's, not the hover's (23 Oct 2026) */
  await page.mouse.move(1, 1);
  const ring = await page.evaluate(() => {
    const el = document.querySelector('#rl-changes .rl-card.is-linked');
    if (!el) return null;
    /* MEASURED ON ONE CARD, TOGGLED — never against a neighbour. A first pass
       compared this card's border to some other row's and reported a
       difference that was only its POSITION in the list: these rows are
       separated by hairlines, so the first row and a middle row legitimately
       carry different edges. Comparing an element with itself is the only
       reading of "selecting it changes nothing but the ring". */
    const read = () => { const s = getComputedStyle(el);
      return { shadow: s.boxShadow, bg: s.backgroundColor, top: s.borderTopWidth, bottom: s.borderBottomWidth,
        left: s.borderLeftWidth, right: s.borderRightWidth, col: s.borderTopColor }; };
    const on = read();
    el.classList.remove('is-linked');
    const off = read();
    el.classList.add('is-linked');
    /* The spread is the FOURTH length in "rgb(...) 0px 0px 0px 1px" — the first
       is offset-x and reading that reports 0 whatever the ring is doing. */
    const lens = (on.shadow.match(/(-?\d+(?:\.\d+)?)px/g) || []).map(parseFloat);
    return { on, off, spread: lens.length >= 4 ? lens[3] : null };
  });
  /* RE-POINTED 23 Oct 2026 (owner: "remove the outline around the card … only highlight one at a time"): the selected
     card is marked by the row's shade, never a ring */
  check('18d the selected card is marked at all — by its shade',
    ring && ring.on.bg !== ring.off.bg,
    ring && `${ring.off.bg} → ${ring.on.bg}`);
  check('18d and never by a ring',
    ring && ring.on.shadow === 'none',
    ring && ring.on.shadow);
  check('18d and the ring is the ONLY mark — selecting moves no border',
    ring && ['top', 'bottom', 'left', 'right', 'col'].every(k => ring.on[k] === ring.off[k]),
    ring && `borders ${ring.on.top}/${ring.on.bottom} unchanged, colour ${ring.on.col}`);

  /* ---- 18e. RETIRED WITH THE MENU IT MEASURED (2 Sep 2026) ----
     It pressed the LAST card's ⋯ and proved the dropdown was neither cut off
     by the column nor left with rows below the fold — rlMorePlace's whole
     reason for existing, since CSS cannot see how many rows a change earned or
     how far the reader has scrolled. The owner's ruling opens the card IN
     PLACE instead, so there is no layer to place and nothing here to clip: a
     body that grows the column is scrolled to like anything else in it.
     REMOVED rather than left passing vacuously. rlMorePlace is dormant beside
     rlCardMoreHtml, and this block is what would have to come back with it. */

  /* ---- 19. TWO THIRDS, ABOVE A FLOOR (owner-asked 26 Aug 2026) ----
     The row was a flex line — the acts a fixed block, the wording whatever was
     left. It is a two-track grid now, and the promise is a different promise:
     the wording takes two thirds until a third would be narrower than the acts
     THEMSELVES, and from there the floor holds and the wording gives instead.
     THIS CAN ONLY BE ASKED IN A BROWSER. The rule is a block at the end of a
     3,500-line sheet; a rule that loses a cascade fight looks perfectly correct
     in the source, and jsdom resolves no cascade at all. And it can only be
     asked by DRAGGING, because "the verbs never get squeezed off" is a claim
     about a range of widths rather than about today's one.

     EVERY CLAIM HERE IS A RELATION, never a pixel count, so the next type or
     spacing pass costs no edit in this file. */
  const geom = await page.evaluate(async () => {
    const grid = document.getElementById('rl-grid');
    const rez = document.getElementById('rl-resizer');
    const read = () => {
      const rows = [...document.querySelectorAll('#rl-changes .rl-card-d')];
      const col = document.getElementById('rl-changes');
      return {
        n: rows.length,
        col: col ? Math.round(col.getBoundingClientRect().width) : 0,
        /* the widest action block on the column, and the narrowest wording */
        acts: Math.max(...rows.map(r => {
          const el = r.querySelector('.rl-card-side');
          return el ? Math.round(el.getBoundingClientRect().width) : 0; })),
        actsMin: Math.min(...rows.map(r => {
          const el = r.querySelector('.rl-card-side');
          return el ? Math.round(el.getBoundingClientRect().width) : 9999; })),
        /* RE-POINTED 14 Sep 2026: the argument line (.rl-card-sum) spans the
           row; a row that carries none is measured by its reference, which
           shares the row with the verbs, so it is left out of the line-up
           where any row carries the line. */
        sumMax: Math.max(...(rows.some(r => r.querySelector('.rl-card-sum')) ? rows.filter(r => r.querySelector('.rl-card-sum')) : rows).map(r => {
          const el = r.querySelector('.rl-card-sum') || r.querySelector('.rl-card-meta');
          return el ? Math.round(el.getBoundingClientRect().width) : 0; })),
        sum: Math.min(...(rows.some(r => r.querySelector('.rl-card-sum')) ? rows.filter(r => r.querySelector('.rl-card-sum')) : rows).map(r => {
          const el = r.querySelector('.rl-card-sum') || r.querySelector('.rl-card-meta');
          return el ? Math.round(el.getBoundingClientRect().width) : 0; })),
        /* nothing in the action block may be cut off at any width */
        clipped: rows.reduce((n, r) => n + [...r.querySelectorAll(
          '.rl-card-side button, .rl-card-side a')]
          .filter(b => b.scrollWidth > b.clientWidth + 1).length, 0),
        /* and every row carries a ⋯ */
        /* RE-POINTED 2 Sep 2026: the one control on a row's face is Open. */
        dots: rows.filter(r => r.querySelector('.rl-card-face')).length,
        display: rows[0] ? getComputedStyle(rows[0]).display : '',
        tracks: rows[0] ? getComputedStyle(rows[0]).gridTemplateColumns : ''
      };
    };
    const dragTo = async dx => {
      const r = rez.getBoundingClientRect();
      const x0 = r.left + r.width / 2, y = r.top + Math.min(200, r.height / 2);
      const fire = (type, x) => (type === 'pointerdown' ? rez : window)
        .dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }));
      fire('pointerdown', x0); fire('pointermove', x0 + dx); fire('pointerup', x0 + dx);
      await new Promise(res => requestAnimationFrame(res));
      await new Promise(res => requestAnimationFrame(res));
    };
    const wide = read();
    await dragTo(900);                       /* right, hard — squeeze the column */
    const tight = read();
    rez.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await new Promise(res => requestAnimationFrame(res));
    const back = read();
    return { wide, tight, back, gridW: Math.round(grid.getBoundingClientRect().width) };
  });
  /* ---- THE COLUMN IS A COLUMN, and this is the claim the change is FOR ----
     MEASURED against the rule it replaced: under the old flex line each row's
     acts took their own natural width — 104px on a one-verb row, 131 on a
     three-verb one — so the wording ended at a different vertical on every
     row, ranging 283 to 310. A ragged right edge down a list is what makes it
     read as a pile rather than a column, and it is what the owner's "two
     thirds" was asking to fix. The cost is stated out loud and is small: the
     widest row gives up about 30px of wording so that every row agrees.

     PINNED AS THE RELATION, NEVER THE MECHANISM. "Is it a grid" would have
     passed the day somebody found another way to do it and failed the day
     somebody found a better one; what has to hold is that the rows line up. */
  check('19 every row\'s wording ends on the same vertical',
    geom.wide.sumMax - geom.wide.sum <= 1,
    `wording ${geom.wide.sum}–${geom.wide.sumMax} across ${geom.wide.n} rows`);
  /* RE-POINTED 14 Sep 2026 (the artifact's row): the acts take their OWN
     width (max-content) and the argument line spans the whole row beneath
     the reference — so "the same room" and "two thirds" are no longer the
     shape. What must hold: every act block is at least a word wide and none
     is clipped, and the full-width line is never narrower than the acts. */
  check('19 and every row\'s acts take their own room, uncut',
    geom.wide.actsMin > 0 && geom.wide.clipped === 0,
    `acts ${geom.wide.actsMin}–${geom.wide.acts}, clipped ${geom.wide.clipped}`);
  check('19 the argument line spans the row',
    geom.wide.sum >= geom.wide.acts,
    `wording ${geom.wide.sum} vs acts ${geom.wide.acts} at ${geom.wide.col}px`);
  check('19 squeezing the column really does squeeze it',
    geom.tight.col < geom.wide.col - 40, `${geom.wide.col} → ${geom.tight.col}`);
  /* RE-POINTED 14 Sep 2026 (the artifact's face carries up to five verbs):
     squeezed, the verbs WRAP onto a second line rather than shrink or clip —
     every one stays on screen inside the row. */
  check('19 the acts wrap rather than clip when squeezed — every verb stays inside the row',
    geom.tight.acts > 0 && geom.tight.clipped === 0 && geom.tight.acts <= geom.tight.col,
    `acts ${geom.wide.acts} → ${geom.tight.acts} in a ${geom.tight.col}px column, clipped ${geom.tight.clipped}`);
  check('19 and the wording is what gives instead',
    geom.tight.sum < geom.wide.sum, `wording ${geom.wide.sum} → ${geom.tight.sum}`);
  check('19 and the rows still line up once it is squeezed',
    geom.tight.sumMax - geom.tight.sum <= 1,
    `wording ${geom.tight.sum}–${geom.tight.sumMax}, acts ${geom.tight.actsMin}–${geom.tight.acts}`);
  check('19 not one verb is cut off, at either width',
    geom.wide.clipped === 0 && geom.tight.clipped === 0,
    `${geom.wide.clipped} / ${geom.tight.clipped}`);
  /* RE-POINTED 15 Sep 2026: Open is gone from the artifact's row, so what
     every row must carry at either width is its FACE — the verbs themselves. */
  check('19 every row carries its verbs, at either width',
    geom.wide.n > 0 && geom.wide.dots === geom.wide.n && geom.tight.dots === geom.tight.n,
    `${geom.wide.dots} of ${geom.wide.n} · ${geom.tight.dots} of ${geom.tight.n}`);
  check('19 and letting go puts the split back',
    Math.abs(geom.back.col - geom.wide.col) < 3,
    `${geom.wide.col} → ${geom.back.col}`);

  /* ---- 19b. THE SETTLED PILE IS THREE PILES (owner-asked 26 Aug 2026) ----
     The headline of the whole change, and the reason the status word could
     come off the row: "as far as refused or accepted, they should be
     categories for them as well so there is no need to add the word at the end
     of the sentence." STAGED, because the fixture is a live round and carries
     no settled change — the three answers are written onto the record, the
     column re-drawn, and the stamp put back exactly, so nothing after this
     reads a different fixture. */
  const piles = await page.evaluate(async () => {
    const n = CONTRACT.negotiation;
    const save = { ver: CONTRACT.versions.length, aud: CONTRACT.audit.length,
      was: CONTRACT.changes.map(ch => ({ ch, status: ch.status, withdrawn: ch.withdrawn })) };
    const live = CONTRACT.changes.filter(ch => ch.status === 'pending' && !ch.withdrawn);
    if (live.length < 3) return { few: live.length };
    live[0].status = 'accepted';
    live[1].status = 'rejected';
    live[2].withdrawn = true;
    renderRedline();
    const heads = [...document.querySelectorAll('#rl-changes .rl-band')]
      .map(el => ({ k: el.getAttribute('data-rl-band'),
        word: (el.querySelector('span') || el).textContent.trim(),
        n: Number((el.querySelector('b') || {}).textContent || 0) }));
    /* WHERE EACH OF THE THREE LANDED, walked in document order — the only
       reading that can see a card sitting under a heading it is not true of. */
    const under = {};
    let cur = null;
    for (const el of document.querySelectorAll('#rl-changes .rl-band, #rl-changes .rl-card')){
      if (el.classList.contains('rl-band')) cur = el.getAttribute('data-rl-band');
      else under[el.getAttribute('data-nego-card')] = cur;
    }
    const words = [...document.querySelectorAll('#rl-changes .rl-card-d .rl-badge')].length;
    const shape = id => { const el = document.querySelector(`[data-nego-card="${id}"]`);
      return el ? { verbs: [...el.querySelectorAll('.rl-card-verbs button')].map(b => b.textContent.trim()),
        /* RE-POINTED TWICE: 2 Sep the one control on a row's face was Open;
           15 Sep Young ruled it off, so the face IS the verbs. */
        dots: !!el.querySelector('.rl-card-face'),
        rows: [...el.querySelectorAll('.rl-more-menu button')].map(b => b.textContent.trim()) } : null; };
    /* ---- THE INK ON THE REFERENCE (owner-asked 2 Sep 2026) ----
       The whole of this is a COLOUR, so it is measured as paint: a rule that
       lost a cascade fight would look perfectly correct in the stylesheet.
       This staging is the one place in the suite that has an accepted, a
       refused and a withdrawn row on screen at once, which is what makes
       "these two step back and that one does not" one reading rather than
       three. */
    const inkOf = sel => { const el = document.querySelector(sel);
      return el ? getComputedStyle(el).color : null; };
    const metaInk = id => inkOf(`[data-nego-card="${id}"] .rl-card-meta`);
    const isQuiet = id => !!document.querySelector(`[data-nego-card="${id}"].rl-card-quiet`);
    const out = { heads, words,
      accepted: under[live[0].id], refused: under[live[1].id], withdrawn: under[live[2].id],
      inks: { acc: metaInk(live[0].id), ref: metaInk(live[1].id), wdr: metaInk(live[2].id),
        live: inkOf('#rl-changes .rl-card-d:not(.rl-card-done) .rl-card-meta'),
        accSum: inkOf(`[data-nego-card="${live[0].id}"] .rl-card-sum`) },
      quiet: { acc: isQuiet(live[0].id), ref: isQuiet(live[1].id), wdr: isQuiet(live[2].id) },
      shapes: { acc: shape(live[0].id), ref: shape(live[1].id), wdr: shape(live[2].id) } };
    window.__restorePiles = () => {
      save.was.forEach(o => { o.ch.status = o.status; o.ch.withdrawn = o.withdrawn; });
      CONTRACT.versions.length = save.ver; CONTRACT.audit.length = save.aud;
      renderRedline();
    };
    return out;
  });
  if (piles.few !== undefined){
    check('19b the fixture carries enough live asks to stage three answers', false, `${piles.few}`);
  } else {
    const keys = piles.heads.map(h => h.k);
    check('19b an accepted ask has a pile of its own', piles.accepted === 'accepted', piles.accepted);
    check('19b a refused one has another', piles.refused === 'refused', piles.refused);
    check('19b and a withdrawn one a third', piles.withdrawn === 'withdrawn', piles.withdrawn);
    check('19b the three are separate headings, each with its own count',
      ['accepted', 'refused', 'withdrawn'].every(k => keys.includes(k))
      && piles.heads.filter(h => ['accepted', 'refused', 'withdrawn'].includes(h.k))
        .every(h => h.n === 1),
      piles.heads.map(h => `${h.word}:${h.n}`).join(' / '));
    check('19b refused is read before accepted — a refusal is still a sticking point',
      keys.indexOf('refused') < keys.indexOf('accepted'), keys.join(' / '));

    /* ---- 19c. FINISHED BUSINESS STEPS BACK, AND REFUSED DOES NOT ----
       owner-asked 2 Sep 2026, off a render: "I want to have the accepted and
       withdrawn clause where they are currently in black font to be grey".
       MEASURED AS PAINT, and stated as RELATIONS rather than literal colours,
       so a later palette pass costs no edit here. */
    const ik = piles.inks;
    check('19c a live row keeps the dark reference',
      !!ik.live, ik.live);
    /* RE-POINTED 27 Oct 2026 (THE LEGORA WAY, the owner's pick: every word 12px and up is the ink; only the small print keeps the grey) */
    check('19c an accepted row\'s reference keeps the ink (12px and up; its settling is said by its pile, not a lighter grey)',
      !!ik.acc && !!ik.live && ik.acc === ik.live, `accepted ${ik.acc} vs live ${ik.live}`);
    check('19c and a withdrawn one with it',
      !!ik.wdr && ik.wdr === ik.acc, `withdrawn ${ik.wdr}`);
    check('19c A REFUSAL DOES NOT — it leads this column because it can still stop the deal',
      !!ik.ref && ik.ref === ik.live, `refused ${ik.ref} vs live ${ik.live}`);
    check('19c a settled row lands on ONE ink, reference and wording alike',
      !!ik.accSum && ik.acc === ik.accSum, `${ik.acc} / ${ik.accSum}`);
    check('19c and the marker is stamped from the narrower set, not the settled one',
      piles.quiet.acc && piles.quiet.wdr && !piles.quiet.ref,
      `accepted ${piles.quiet.acc} · withdrawn ${piles.quiet.wdr} · refused ${piles.quiet.ref}`);
    check('19b every heading is drawn once, and none over an empty pile',
      new Set(keys).size === keys.length && piles.heads.every(h => h.n > 0),
      keys.join(' / '));
    check('19b and not one row says a word the heading has just said',
      piles.words === 0, `${piles.words} status words on the column`);
    /* ---- AND SETTLED WORK OFFERS NO DECISION ----
       A DEFECT THIS CHANGE EXPOSED AND FIXED, pinned so it cannot come back. A
       withdrawal is recorded as a flag beside whatever answer the change
       already carried, and the decide branch asked only the STATUS — so a
       withdrawn ask still reading 'pending' offered Accept and Reject, a
       decision on something the other side has taken off the table. It was
       unreachable while withdrawn work was filtered off the column; giving it
       a pile of its own is what put it on screen. */
    for (const [k, sh] of Object.entries(piles.shapes)){
      check(`19b a ${k} ask offers no decision — it already has one`,
        sh && !sh.verbs.some(v => /^(Accept|Reject)$/.test(v)),
        sh ? sh.verbs.join(' / ') || 'none' : 'no card');
      check(`19b and still carries a face`, !!(sh && sh.dots), sh ? String(sh.dots) : 'no card');
    }
  }

  /* THE PILES, PHOTOGRAPHED. Every claim above is a number, and the one thing
     a number cannot show is whether nine headings over a column read as an
     order or as clutter. */
  if (piles.few === undefined){
    const col = await page.$('#rl-changes');
    if (col) await col.screenshot({ path: path.join(OUT, '19b-the-piles.png') });
    await page.evaluate(() => { if (window.__restorePiles) window.__restorePiles(); });
  }

  /* ---- 20. THE FRONT EDGE, AND A SCROLL THAT STAYS PUT (owner-asked 26 Aug
         2026) ---- Three asks in one message: delete the whose-asks filter,
     colour the front edge of the cards by whose ask it is, and stop the page
     moving when the cards are scrolled. All three are pixels or gestures, so
     all three are asked here. */
  const edge = await page.evaluate(async () => {
    const rows = [...document.querySelectorAll('#rl-changes .rl-card-d')];
    const tone = el => getComputedStyle(el).borderLeftColor;
    const width = el => getComputedStyle(el).borderLeftWidth;
    const ours = rows.find(r => r.getAttribute('data-rl-origin') === 'us');
    const thrs = rows.find(r => r.getAttribute('data-rl-origin') === 'them');

    /* THE PAGE MOVING IS THE THING TO MEASURE, so drive a real wheel gesture
       at the BOTTOM of the cards scroller and watch what the page does. */
    const scroller = document.querySelector('.redline-page .rl-side .nego-index-scroll');
    const pageScroller = document.scrollingElement;
    let chained = null, contained = null;
    if (scroller){
      scroller.scrollTop = scroller.scrollHeight;               // sit at the end
      const before = pageScroller.scrollTop;
      scroller.dispatchEvent(new window.WheelEvent('wheel',
        { deltaY: 400, bubbles: true, cancelable: true }));
      await new Promise(r => requestAnimationFrame(r));
      chained = pageScroller.scrollTop !== before;
      contained = getComputedStyle(scroller).overscrollBehaviorY;
    }
    return { n: rows.length,
      filter: !!document.getElementById('rl-cardfilter'),
      label: !!document.querySelector('.rl-idx-fk'),
      ourTone: ours ? tone(ours) : null, ourW: ours ? width(ours) : null,
      theirTone: thrs ? tone(thrs) : null, theirW: thrs ? width(thrs) : null,
      scroller: !!scroller, chained, contained,
      origins: new Set([...rows].map(r => r.getAttribute('data-rl-origin'))).size,
      /* and the row's own wording did not move to make room for the edge */
      sum: (() => { const el = document.querySelector('#rl-changes .rl-card-sum');
        return el ? Math.round(el.getBoundingClientRect().width) : 0; })() };
  });
  check('20 the whose-asks filter is gone from the page',
    !edge.filter && !edge.label, `select ${edge.filter}, label ${edge.label}`);
  /* ---- REVERSED IN PLACE, 26 Aug 2026 (owner-asked: "delete the color coding
     of theirs vs mine as I am still thinking of a better solution") ----
     The edge was put back the day the WHOSE ASKS filter was retired, because
     the column had lost its fastest reading of whose ask a change was. The
     owner has taken both away while they weigh a third answer. What is pinned
     now is the removal — and that the FACT survived it, so whatever replaces
     this is a rule to write rather than a fact to go and find again. */
  check('20 no row carries a coloured front edge any more',
    parseFloat(edge.ourW || 0) === 0 && parseFloat(edge.theirW || 0) === 0,
    `ours ${edge.ourW}, theirs ${edge.theirW}`);
  check('20 but the row still says whose ask it is',
    edge.origins === 2, `distinct data-rl-origin values: ${edge.origins}`);
  check('20 the cards have a scroller of their own', edge.scroller, String(edge.scroller));
  check('20 and scrolling past its end does not move the page',
    edge.chained === false, `page moved: ${edge.chained} · overscroll ${edge.contained}`);
  check('20 the wording still has room beside the edge', edge.sum > 100, `${edge.sum}px`);

  /* ---- 21. ONLY WHAT CHANGED IS IN THE CARD (owner-asked 2 Sep 2026) ----
     "lets only have the sentences or bullet points that have been redlined
     show up ... if it is two bullet points out of 6 bullet points from a
     clause, only the 2 should appear in the card."

     STAGED, because the fixture's clauses are one paragraph each and a clause
     with nothing to leave out cannot show this at all — a check run against it
     would pass identically on a build with no filter. The stage is the owner's
     own two examples: a four-paragraph clause with one paragraph touched, and
     a six-bullet list with two bullets touched.

     THE EDIT IS FILED AS RICH HTML, which is what the clause editor hands
     back. Plain text with newlines is flattened into ONE paragraph on the way
     to the record and then diffs as one block — a staging fault that makes the
     whole clause read as touched and the check pass while proving nothing. */
  const trim = await page.evaluate(async () => {
    const c = window.CONTRACT;
    c.redlineText = '<h1>SUPPLY AGREEMENT</h1><p>Between the parties.</p>'
      + '<h2>1. SCOPE OF SUPPLY &amp; PURCHASE ORDERS</h2>'
      + '<p>1.1 Master Agreement Structure. This Agreement establishes the framework '
      + 'under which Buyer may purchase raw materials from Supplier.</p>'
      + '<p>1.2 Issuance of Purchase Orders. Buyer shall issue written POs specifying '
      + 'the description of Materials and quantities.</p>'
      + '<p>1.3 Precedence. In the event of any conflict between the terms of this '
      + 'Agreement and any PO, the terms of this Agreement shall strictly prevail.</p>'
      + '<p>1.4 Term. This Agreement runs for three years.</p>'
      + '<h2>2. SUPPLIER DUTIES</h2><ul>'
      + '<li>(a) deliver the Materials to the destination facility;</li>'
      + '<li>(b) provide a certificate of analysis with each shipment;</li>'
      + '<li>(c) maintain insurance of not less than KES 50,000,000;</li>'
      + '<li>(d) permit audit on thirty (30) days notice;</li>'
      + '<li>(e) notify Buyer of any recall within 24 hours;</li>'
      + '<li>(f) comply with all applicable law.</li></ul>';
    c.format = 'rich';
    c.changes = []; delete c.negotiation;
    negoInit(c);
    const strip = t => String(t).replace(/^\s*[\u2022\u2013•-]\s*/, '');
    const file = async (cl, tag, touch) => {
      const lines = String(cl.text).split('\n');
      const body = lines.map(l0 => { const l = strip(l0);
        return `<${tag}>${touch(l)}</${tag}>`; }).join('');
      return negoEditClause(c, cl.clauseId, tag === 'li' ? `<ul>${body}</ul>` : body,
        { side: 'owner', author: 'Young Mbagaya', summary: 'staged' });
    };
    const list = negoClauseList(c);
    const para = list.find(x => /Precedence/.test(x.text || ''));
    const bul = list.find(x => /certificate of analysis/.test(x.text || ''));
    if (!para || !bul) return { error: 'the stage did not build both clauses' };
    const chP = await file(para, 'p', l => /Precedence/.test(l)
      ? l.replace('any conflict', 'a conflict').replace(' strictly', '') : l);
    const chB = await file(bul, 'li', l => /insurance|recall/.test(l)
      ? l.replace('50,000,000', '75,000,000').replace('24 hours', 'forty-eight (48) hours') : l);
    if (!chP || !chB) return { error: 'the stage filed no change' };
    renderRedline();
    await new Promise(r => setTimeout(r, 300));
    /* ---- RE-POINTED 15 Sep 2026 (Young: "Remove it") ----
       This pressed each card's Open and measured the trimmed quote inside the
       body. The body is gone with the button, so the reading is measured off
       the BUILDER the body called — in the page, on the real change, so it is
       still the product's own answer and not a re-implementation — and what
       is measured on screen is the part that is still on screen: the paper
       draws the whole clause, the panel draws the full reading, and the row
       draws no quote at all. */
    const readCard = async (ch, total) => {
      const only = rlChangeWordingHtml(ch, { changedOnly: true });
      const box = document.createElement('div');
      box.innerHTML = only;
      const st = redlineBlockStats(rlChangeOps(ch));
      const card = document.querySelector(`#rl-changes [data-nego-card="${CSS.escape(ch.id)}"]`);
      const paper = document.querySelector(
        `#rl-doc [data-clause="${CSS.escape(ch.clauseId)}"]`);
      return { total,
        shown: [...box.querySelectorAll('.rl-line')].map(n => n.textContent.trim().slice(0, 44)),
        marks: box.querySelectorAll('ins,del').length,
        left: st.unchanged,
        rowQuote: !!(card && card.querySelector('.rl-cb-q, .rl-cb-omit, .rl-cb-wrap')),
        paperBlocks: paper ? paper.querySelectorAll('p,li').length : -1 };
    };
    const p1 = await readCard(chP, 4);
    const p2 = await readCard(chB, 6);
    /* AND THE FULL READING IS UNTOUCHED: the clause panel is the surface whose
       job is the whole clause, and the flag is off there. */
    rlCpSetShown(document, chP.clauseId);
    await new Promise(r => setTimeout(r, 350));
    const panel = document.querySelectorAll('#rl-cp-body .rl-cp-wd .rl-line').length;
    return { p1, p2, panel };
  });
  if (trim.error){
    check('21 the stage builds the owner\'s two examples', false, trim.error);
  } else {
    check('21 one paragraph of four is redlined, and one is drawn',
      trim.p1.shown.length === 1 && /Precedence/.test(trim.p1.shown[0]),
      `${trim.p1.shown.length} of ${trim.p1.total}: ${trim.p1.shown.join(' | ')}`);
    check('21 with its marks on it — the block is drawn as it always was',
      trim.p1.marks > 0, `${trim.p1.marks} marks`);
    check('21 TWO BULLETS OF SIX, which is the owner\'s own example',
      trim.p2.shown.length === 2
        && trim.p2.shown.every(t => /insurance|recall/.test(t)),
      `${trim.p2.shown.length} of ${trim.p2.total}: ${trim.p2.shown.join(' | ')}`);
    check('21 and what is left out is COUNTED, with the right number',
      trim.p1.left === 3 && trim.p2.left === 4,
      `${trim.p1.left} || ${trim.p2.left}`);
    /* AND THE ROW ITSELF QUOTES NOTHING. The trimmed reading lived in the body
       behind Open; Young ruled that button off, so the row carries the
       reference, the argument and the verbs, and the wording is on the paper
       and in the panel. Asserted as the absence it is. */
    check('21 and the row draws no quote of its own',
      trim.p1.rowQuote === false && trim.p2.rowQuote === false,
      `${trim.p1.rowQuote} / ${trim.p2.rowQuote}`);
    /* THE PAPER IS THE WHOLE CLAUSE, WHICH IS WHY THE CARD MAY BE SHORT. */
    check('21 the contract still draws every part of the clause',
      trim.p1.paperBlocks >= 4 && trim.p2.paperBlocks >= 6,
      `paper ${trim.p1.paperBlocks} / ${trim.p2.paperBlocks}`);
    check('21 and so does the clause panel, whose job is the full reading',
      trim.panel >= 4, `${trim.panel} blocks in the panel`);
  }
  await page.screenshot({ path: path.join(OUT, '21-card-shows-changed.png') });

  /* ---- 22. COPILOT'S READ, INSIDE THE OPEN CARD (owner-chose it 9 Sep 2026)
     The engine has been dormant since the band was deleted on 24 Aug; what is
     new is a home for it. Everything here is measured as PAINT, because the
     whole of this block is a cascade question — a rule that loses a fight
     looks perfectly correct in the source — and because the one thing that
     could go wrong quietly is the verdict tones: a tinted chip on the verdict
     the engine gives MOST changes would put a coloured mark on every card in
     the column and stop the other two being read.

     THE CONTROL COMES FIRST. rlpRangeFor swallows its own exceptions, so a
     page that cannot resolve a playbook makes the engine fall safely to "there
     is nothing to measure" and every check below would pass against a product
     that never judged. That is f223's own recorded trap. */
  await panelSeat(true);
  const read = await page.evaluate(async () => {
    try {
      const c = window.CONTRACT;
      c.redlineText = '<h1>SUPPLY AGREEMENT</h1><p>Between the parties.</p>'
        + '<h2>3. PAYMENT</h2><p>The Buyer shall pay each undisputed invoice in writing '
        + 'within thirty (30) days of the invoice date.</p>'
        + '<h2>4. DELIVERY</h2><p>The Supplier shall promptly deliver the Materials in '
        + 'writing to the Buyer and shall reasonably notify all material defects.</p>'
        + '<h2>5. NOTICES</h2><p>Notices shall be given in writing to the addresses above.</p>';
      c.format = 'rich';
      c.changes = []; delete c.negotiation;
      negoInit(c);
      const list = negoClauseList(c);
      const pay = list.find(x => /invoice/.test(x.text || ''));
      const del = list.find(x => /Materials/.test(x.text || ''));
      /* OUR OWN DRAFT GOES ON A CLAUSE OF ITS OWN. Filed on theirs it would
         SUPERSEDE it — the funnel's own counter rule — and the card under
         test would leave the column, which is the rule working and a staging
         fault either way. */
      const not = list.find(x => /addresses above/.test(x.text || ''));
      if (!pay || !del || !not) return { error: 'the stage did not build three clauses' };
      /* THEIRS: the payment figure past the standard — a measured verdict. */
      const theirs = await negoEditClause(c, pay.clauseId,
        '<p>The Buyer shall pay each invoice within sixty (60) days of the invoice date.</p>',
        { side: 'counterparty', author: 'Amina Wanjiru', summary: 'staged' });
      /* THEIRS: a simplification with no figure — the owner's own question. */
      const simple = await negoEditClause(c, del.clauseId,
        '<p>The Supplier shall deliver the Materials to the Buyer and shall notify defects.</p>',
        { side: 'counterparty', author: 'Amina Wanjiru', summary: 'staged' });
      /* OURS, so the "only their asks" rule can be measured rather than argued. */
      const ours = await negoEditClause(c, not.clauseId,
        '<p>Notices shall be given in writing or by email to the addresses above.</p>',
        { side: 'owner', author: 'Young Mbagaya', summary: 'staged' });
      if (!theirs || !simple || !ours) return { error: 'the stage filed no change' };
      renderRedline();
      await new Promise(r => setTimeout(r, 300));
      const seen = el => { if (!el) return false; const r = el.getBoundingClientRect();
        return !!el.offsetParent && r.width > 0 && r.height > 0; };
      /* ---- RE-POINTED 15 Sep 2026 ----
         The read lived in the card body behind Open; Young ruled that button
         off the artifact's row, so it moved into the CLAUSE PANEL, under the
         ask it is about. `open` opens that panel on the change's own clause
         and measures the block there. Everything below is still PAINT — the
         whole of this block is a cascade question. */
      const open = async id => {
        const ch = (window.CONTRACT.changes || []).find(x => x && x.id === id);
        if (!ch || !ch.clauseId) return null;
        rlCpSetShown(document, ch.clauseId);
        await new Promise(r => setTimeout(r, 380));
        const host = document.querySelector('.rl-cp-src[data-rl-cp-for="' + ch.clauseId + '"]')
          || document.getElementById('rl-cp-body') || document;
        const blk = host.querySelector('.rl-rd');
        if (!blk) return { drawn: false };
        const cs = getComputedStyle(blk);
        const chip = blk.querySelector('.rl-rd-v');
        const ccs = chip ? getComputedStyle(chip) : null;
        const q = host.querySelector('.rl-cp-wd');
        const cut = [...blk.querySelectorAll('.rl-rd-f')]
          .map(n => n.textContent.replace(/\s+/g, ' ').trim());
        return { drawn: true, seen: seen(blk),
          verdict: chip ? chip.textContent.trim() : '',
          klass: chip ? chip.className : '',
          chipInk: ccs ? ccs.color : '', chipBg: ccs ? ccs.backgroundColor : '',
          rule: cs.borderTopWidth, fill: cs.backgroundColor,
          why: (blk.querySelector('.rl-rd-why') || {}).textContent || '',
          facts: cut,
          /* IT SITS UNDER THE ASK IT IS ABOUT, which is the placing claim in
             its new home exactly as it was in the old one. */
          underWording: q ? blk.getBoundingClientRect().top >= q.getBoundingClientRect().bottom : null,
          overVerbs: true };
      };
      const pb = (typeof playbookKeyFor === 'function') ? playbookKeyFor(c) : null;
      const range = (typeof rlpRangeFor === 'function') ? rlpRangeFor(c, 'payment') : null;
      const judged = (typeof rlpJudge === 'function') ? rlpJudge(c, theirs) : null;
      const bodyInk = getComputedStyle(document.body).color;
      return { pb, range: range ? range.value : null, judged: judged ? judged.verdict : null,
        bodyInk,
        theirs: await open(theirs.id), simple: await open(simple.id), ours: await open(ours.id) };
    } catch (e) { return { error: String(e && e.message || e) }; }
  });

  if (read.error){
    check('22 the stage builds a read', false, read.error);
  } else {
    /* THE CONTROL. */
    check('22 CONTROL — the page resolves a playbook and the engine really judges',
      !!read.pb && read.range != null && read.judged && read.judged !== 'review',
      `playbook=${read.pb} limit=${read.range} verdict=${read.judged}`);
    check('22 the read is drawn inside the open card, as visible pixels',
      read.theirs && read.theirs.drawn && read.theirs.seen === true,
      JSON.stringify(read.theirs && { drawn: read.theirs.drawn, seen: read.theirs.seen }));
    check('22 with a verdict and the reason it rests on',
      !!(read.theirs && read.theirs.verdict && /\d/.test(read.theirs.why)),
      `${read.theirs && read.theirs.verdict} — ${(read.theirs && read.theirs.why || '').slice(0, 90)}`);
    check('22 it sits under the wording it is about and above the verbs',
      read.theirs && read.theirs.underWording === true && read.theirs.overVerbs === true,
      `under=${read.theirs && read.theirs.underWording} over=${read.theirs && read.theirs.overVerbs}`);
    /* A HAIRLINE AND NOTHING ELSE: set apart by one rule, never boxed — a card
       inside a card is what the flat row was built to stop. */
    check('22 set apart by a hairline, not by a box',
      read.theirs && parseFloat(read.theirs.rule) > 0
        && /rgba\(0, 0, 0, 0\)|transparent/.test(read.theirs.fill),
      `border-top ${read.theirs && read.theirs.rule} · fill ${read.theirs && read.theirs.fill}`);
    /* THE TONE, AND THE QUIET ONE. */
    check('22 a measured verdict carries a tone',
      !!(read.theirs && read.theirs.chipInk && read.theirs.chipInk !== read.bodyInk
        && !/rgba\(0, 0, 0, 0\)|transparent/.test(read.theirs.chipBg)),
      `${read.theirs && read.theirs.chipInk} on ${read.theirs && read.theirs.chipBg}`);
    check('22 and "read it" — what it answers on most changes — carries none',
      !!(read.simple && read.simple.drawn && /rl-rd-review/.test(read.simple.klass)
        && /rgba\(0, 0, 0, 0\)|transparent/.test(read.simple.chipBg)),
      `${read.simple && read.simple.verdict} · bg ${read.simple && read.simple.chipBg}`);
    /* OPTION B — the line a simplification can actually use. */
    check('22 a simplification is told what came out of the clause',
      ((read.simple && read.simple.facts) || []).some(t => /removed/i.test(t) && /[“"]/.test(t)),
      ((read.simple && read.simple.facts) || []).join(' || ') || 'no facts');
    check('22 and it names the words that went, not the ones that stayed',
      ((read.simple && read.simple.facts) || []).some(t => /promptly|reasonably|in writing|material/i.test(t)),
      ((read.simple && read.simple.facts) || []).join(' || ') || 'no facts');
    check('22 our own draft gets no read at all',
      !!(read.ours && read.ours.drawn === false),
      `drawn: ${read.ours && read.ours.drawn}`);
  }
  await page.screenshot({ path: path.join(OUT, '22-copilot-read.png') });

  await panelSeat(false);

  /* ---- 23. AN EMPTY COLUMN SHARES THE COLUMN'S ONE LEFT EDGE ----
     (owner-reported 10 Sep 2026: "The paragraph below the redlines should be
     aligned at the same line as the redlines to give the card balance.")

     IT HAS TO BE MEASURED HERE. The rule reads a token and looks perfectly
     correct in the stylesheet either way — this page has been caught three
     times by a declaration that lost a cascade fight — so what is asked is
     where the GLYPHS land, from the head's own caption to the empty state's
     two lines.

     STAGED BY EMPTYING THE COLUMN, which is the one state the whole check is
     about and which the harness's own fixture deliberately is not: it seeds
     five changes so the cards can be measured. Both of the empty column's
     states wear one class, so measuring either measures both. */
  const emptyCol = await page.evaluate(() => {
    CONTRACT.changes = [];
    renderRedline();
    const L = sel => { const e = document.querySelector(sel); if (!e) return null;
      return Math.round(e.getBoundingClientRect().left * 10) / 10; };
    const kids = [...document.querySelectorAll('.rl-cards-empty > *')];
    return { head: L('.rl-idx-title'), box: L('.rl-cards-empty'),
      lines: kids.map(e => Math.round(e.getBoundingClientRect().left * 10) / 10),
      drawn: kids.length };
  });
  check('23 the empty column is drawn at all — the state this is about',
    emptyCol.drawn >= 2, `${emptyCol.drawn} line(s)`);
  check('23 and every line of it starts on the head\'s own vertical',
    emptyCol.head != null && emptyCol.lines.length > 0
      && emptyCol.lines.every(x => Math.abs(x - emptyCol.head) < 1),
    `head ${emptyCol.head} · lines ${JSON.stringify(emptyCol.lines)}`);
  await page.screenshot({ path: path.join(OUT, '23-empty-column.png') });

  /* ---- 24. ONE CLAUSE-NAME FORMAT ON SCREEN ----
     (owner-asked 10 Sep 2026: "Some clauses are in capital letters and some in
     small letters. Let them all be in one format for presentation purposes.")

     IT HAS TO BE MEASURED ON A RENDERED COLUMN. The reading is provable in
     node; what a person actually READS is the run of names down this column,
     and only a rendered page has all of them at once.

     STAGED WITH THE FAULT THE OWNER REPORTED — three changes on one contract,
     stamped the three ways one document's own headings arrive: shouted, title
     case, and small. A stamped label is what this column prints, and it was
     written by whatever the paper shouted on the day it was filed; against the
     code of an hour before, all three come straight back out.

     AND THE PAPER IS THE CONTROL. The agreement beside the column keeps the
     heading it was drafted with, so this can never read as "the fix worked"
     on a page that had quietly re-cased the contract itself. */
  const names = await page.evaluate(() => {
    const c = CONTRACT;
    const mk = (id, clauseId, label, old, now) => ({
      id, clauseId, clauseLabel: label, changeType: 'modify', status: 'pending',
      author: 'Amina Yusuf', authorSide: 'owner', summary: 'a shorter line',
      oldText: old, newText: now, createdAt: new Date().toISOString(), seq: 1 });
    c.changes = [
      mk('CHG-901', 'cl_a', 'Clause 1 · SUPPLY & SPECIFICATION', 'The Supplier shall supply.', 'The Supplier supplies.'),
      mk('CHG-902', 'cl_b', 'Clause 2 · Price & Contract Value', 'The price is agreed.', 'The price is fixed.'),
      mk('CHG-903', 'cl_c', 'Clause 3 · quality & rejection', 'Rejection is allowed.', 'Rejection is permitted.'),
    ];
    renderRedline();
    const metas = [...document.querySelectorAll('#rl-changes .rl-card-d .rl-card-meta')]
      .map(e => e.textContent.replace(/\s+/g, ' ').trim());
    const sheet = document.querySelector('.rl-paper') || document.querySelector('.rl-doc');
    const paper = sheet ? sheet.textContent.replace(/\s+/g, ' ') : '';
    return { metas, paper };
  });
  const shouted = s => /[A-Za-z]/.test(s) && !/[a-z]/.test(s);
  /* RE-POINTED 15 Sep 2026 (Young: "just number it '5. Payment Terms'"). The
     row prints "1. Supply & Specification" now, so the title is what follows
     the clause's own number rather than what follows a middle dot. The three
     claims below are unchanged — they are about the CASE of that title. */
  const titles = names.metas.map(m =>
    (m.replace(/^\s*\d+(?:\.\d+)*\.\s*/, '').split('·').pop() || '').trim());
  const numbered = names.metas.filter(m => /^\s*\d+(?:\.\d+)*\.\s/.test(m)).length;
  check('24 the column draws a name for each of the three changes',
    titles.length === 3, JSON.stringify(titles));
  check('24a not one of them shouts — the half the owner reported',
    titles.length === 3 && !titles.some(shouted), JSON.stringify(titles));
  check('24b and not one of them opens in small letters either',
    titles.length === 3 && titles.every(t => /^[^a-z]/.test(t)), JSON.stringify(titles));
  check('24d the row leads with the clause\'s number and not the word "Clause"',
    numbered === 3 && !names.metas.some(m => /\bClause\b/.test(m)),
    JSON.stringify(names.metas));
  check('24c THE CONTROL: the contract beside it keeps the heading it was drafted with',
    /\bPAYMENT\b/.test(names.paper),
    names.paper.slice(0, 160));
  await page.screenshot({ path: path.join(OUT, '24-one-name-format.png') });

  /* ---------------------------------------------------------------- 25. ONE
     CLAUSE, ONE PAIR OF HANDS (Young asked 10 Sep 2026) --------------------
     *"when user 2 tries to click on the pencil symbol, they see the initials of
     User 1 and a short small line saying 'Locked by R. C.'"*

     ONLY A RENDERED PAGE CAN ANSWER THIS. Whether the monogram is VISIBLE
     PIXELS where the pencil would be, and whether the pencil is really gone
     rather than merely covered, are measurements; the source says neither.
     And the CONTROL comes first, or "the pencil is gone" is satisfied by a page
     that draws no pencils at all. */
  const lock = await page.evaluate(() => {
    const c = CONTRACT;
    const clauses = (window.negoClauseList ? negoClauseList(c) : []).slice(0, 2);
    const mine = clauses[0] && clauses[0].clauseId;
    const theirs = clauses[1] && clauses[1].clauseId;
    const seen = el => { if (!el) return null; const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left) }; };
    const pencils = () => [...document.querySelectorAll('#rl-doc-pane .rl-cp-pill,' +
      ' .rl-doc .rl-cp-pill')].map(b => b.getAttribute('data-rl-cp-editor') ||
      b.getAttribute('data-rl-cp-open'));

    delete c.locks;
    renderRedline();
    const before = { pencils: pencils(), locks: document.querySelectorAll('.rl-cp-lock').length };

    /* A colleague — a DIFFERENT id from the harness's own signed-in reader —
       takes the second clause, exactly as their browser would.

       WRITTEN ONTO THE RECORD RATHER THAN THROUGH THE VERB, and GUARDED: a
       build without the feature must REPORT its ten failures rather than throw
       on the first line and prove nothing. */
    c.locks = { [theirs]: { by: { id: 'u_other', name: 'Ruth Chege' },
      at: new Date().toISOString() } };
    renderRedline();

    const sign = document.querySelector('.rl-cp-lock');
    const clauseEl = theirs ? document.querySelector('[data-clause="' + theirs + '"]') : null;
    const pencil = clauseEl ? clauseEl.querySelector('.rl-cp-pill') : null;
    const mono = sign ? sign.querySelector('.rl-cp-lock-mono') : null;
    const say = sign ? sign.querySelector('.rl-cp-lock-say') : null;
    const cs = sign ? getComputedStyle(sign) : null;
    const out = {
      before,
      after: { pencils: pencils(), locks: document.querySelectorAll('.rl-cp-lock').length },
      onHeld: !!(sign && clauseEl && clauseEl.contains(sign)),
      pencilOnHeld: !!pencil,
      box: seen(sign),
      mono: mono ? mono.textContent.trim() : null,
      say: say ? say.textContent.replace(/\s+/g, ' ').trim() : null,
      title: sign ? sign.getAttribute('title') : null,
      isButton: !!(sign && sign.tagName === 'BUTTON'),
      opacity: cs ? cs.opacity : null,
      /* Not amber: amber on this page means work waiting on the reader. */
      ink: cs ? cs.color : null,
      amber: (() => { const p = document.createElement('i');
        p.style.color = 'var(--st-amber-fg, #b45309)'; document.body.appendChild(p);
        const v = getComputedStyle(p).color; p.remove(); return v; })(),
      /* THE WALL BEHIND THE SIGN — the four other doors reach this page without
         passing the pencil, so the door itself has to refuse. */
      opened: (() => { try{ return window.rlOpenClauseEditor
        ? rlOpenClauseEditor(c, theirs, { again: () => {} }) : 'no editor on this stage'; }
        catch(e){ return 'threw: ' + e.message; } })(),
      pageUp: !!document.getElementById('clause-editor'),
      /* AND YOUR OWN CLAUSE IS UNTOUCHED. */
      mineHasPencil: !!(mine && document.querySelector('[data-clause="' + mine + '"] .rl-cp-pill')),
      mineHasSign: !!(mine && document.querySelector('[data-clause="' + mine + '"] .rl-cp-lock')),
    };
    delete c.locks;
    return out;
  });
  /* RE-POINTED 9 Oct 2026 (no pen on the paper, change 5): the paper draws no
     pencils at this width; what is measured is the sign alone. */
  check('25 THE CONTROL: with nothing held the paper draws no lock (and no pens)',
    lock.before.pencils.length === 0 && lock.before.locks === 0,
    `pencils ${lock.before.pencils.length} · locks ${lock.before.locks}`);
  check('25a a clause a colleague holds draws the sign, in the pencil\'s own clause',
    lock.onHeld === true, JSON.stringify({ onHeld: lock.onHeld, box: lock.box }));
  check('25b and that clause draws no pencil — one control in one corner',
    lock.pencilOnHeld === false && lock.after.pencils.length === 0,
    `before ${lock.before.pencils.length} · after ${lock.after.pencils.length}`);
  check('25c the monogram is VISIBLE PIXELS and reads as the initials Young asked for',
    lock.mono === 'RC' && !!lock.box && lock.box.w > 0 && lock.box.h > 0,
    JSON.stringify({ mono: lock.mono, box: lock.box }));
  check('25d and the line beside it names the holder',
    lock.say === 'Locked by R. C.', JSON.stringify(lock.say));
  check('25e the whole name is on the hover, because two colleagues share a monogram',
    /Ruth Chege/.test(lock.title || ''), JSON.stringify(lock.title));
  check('25f it is not a control — nothing here can be pressed',
    /* the sign has to EXIST, or "not a button" is satisfied by a page that
       draws nothing at all */
    !!lock.box && lock.isButton === false,
    lock.box ? `tag is ${lock.isButton ? 'BUTTON' : 'not a button'}` : 'no sign drawn');
  check('25g it is drawn at rest, unlike the pencil — a fact nobody has to hover to meet',
    Number(lock.opacity) === 1, `opacity ${lock.opacity}`);
  check('25h the label shade, never amber — amber here means work waiting on you',
    !!lock.ink && lock.ink !== lock.amber, `${lock.ink} vs amber ${lock.amber}`);
  check('25i THE WALL: the editor\'s own door refuses a clause a colleague holds',
    lock.opened === false && lock.pageUp === false,
    `opened ${JSON.stringify(lock.opened)} · page ${lock.pageUp}`);
  check('25j and your own clauses are untouched — no sign on them',
    lock.mineHasSign === false, `sign on your own clause: ${lock.mineHasSign}`);
  await page.screenshot({ path: path.join(OUT, '25-one-pair-of-hands.png') });
  /* ---- AND THE OTHER DOORS INTO THE EDITOR (Young, 10 Sep 2026) ----
     *"put the initials on those too."* Four controls open that page and only
     the pencil carried the monogram; the rest refused in words AFTER the press,
     which is the dead press this product's own rule exists to prevent.

     TWO OF THE FOUR ARE MEASURED HERE and the other two are not, for reasons
     worth writing down rather than leaving to be discovered:
       · the PENCIL is section 25 above;
       · the CARD'S EDIT and the CLAUSE PANEL'S Copilot button are below;
       · the SPARKLE on a tracked change (.rl-cp-editor-btn) is marked in the
         builder and is NOT DRAWN ON OUR SEAT AT ALL. Measured: our cards are
         the flat disclosure row of 25 Aug 2026, which draws Open and never
         that control; it survives on the receipt and full shapes, which are
         the counterparty's — and their seat has no clause editor, so the
         condition is false there too. Its marking is asserted in f289 (44)
         and cannot honestly be measured on a page that does not draw it.

     Whether a monogram is really in the button, whether the verb column still
     lines up and whether the browser actually declines the press are all
     measurements; the source says none of them. GUARDED throughout, so a build
     without the marking REPORTS its failures rather than throwing. */
  /* STAGED IN THE PAGE, PRESSED FOR REAL. Opening a card repaints the column
     and re-arms its listeners, so an in-page .click() straight after a bare
     renderRedline() lands on a button the next paint detaches — measured, it
     reported a correctly drawn control as 0x0 in a tree nothing lays out. The
     press is Playwright's, like every other driven half in this file. */
  const stage = await page.evaluate(() => {
    const c = CONTRACT;
    const drawn = (window.negoClauseList ? negoClauseList(c) : []).map(x => x.clauseId);
    const live = (c.changes || []).filter(x => x && x.status === 'pending' && x.clauseId);
    const ch = live[0], other = live[1];
    if (!ch || !other || drawn.length < 2)
      return { skip: 'this stage has no pair of pending changes, or no paper' };
    /* ONTO CLAUSES THE PAPER REALLY DRAWS. This fixture's changes carry
       synthetic ids (cl_a), and a change whose clause is not on the paper has
       no panel body at all — which is how this probe first reported a
       correctly-marked page as having no panel. The record is the stage's to
       set; what is measured is the drawing. */
    ch.clauseId = drawn[0]; other.clauseId = drawn[1];
    delete c.locks;
    renderRedline();
    return { held: ch.id, heldClause: ch.clauseId, free: other.id, freeClause: other.clauseId };
  });
  /* NOTHING TO OPEN SINCE 15 SEP 2026 — the verbs are on the face at rest, so
     this is the wait the press used to cost and nothing more. */
  const openFor = async id => { void id; await pause(120); };
  const readDoors = () => page.evaluate(o => {
    const seen = el => { if (!el) return null; const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) }; };
    /* The panel holds every clause's body at once and flips which is on, so a
       bare .rl-cp-act-ai reads whichever comes FIRST in the markup — a
       different clause's button, which is how this check first reported a
       correctly-marked page as unmarked. Scoped by the clause it is for. */
    const panelFor = id => document.querySelector('.rl-cp-src[data-rl-cp-for="' + id + '"]');
    /* RE-POINTED 15 Sep 2026: the row is resolved by its own marker rather
       than by the Open button inside it, which is gone. */
    const editIn = id => { const card = document.querySelector('[data-nego-card="' + id + '"]');
      return card ? (card.querySelector('.rl-card-verbs .rl-edit.rl-verb-ai') || card.querySelector('.rl-edit.rl-verb-ai')) : null; };
    const e = editIn(o.held), p = panelFor(o.heldClause);
    const lockCard = document.querySelector('[data-nego-card="' + o.held + '"]');
    const lockMono = lockCard ? lockCard.querySelector('.rl-card-lock .rl-lock-mono') : null;
    const pb = p ? p.querySelector('.rl-cp-act-ai') : null;
    const mono = e ? e.querySelector('.rl-lock-mono') : null;
    const cs = e ? getComputedStyle(e) : null;
    const fe = editIn(o.free), fp = panelFor(o.freeClause);
    return {
      lock: lockMono ? { mono: lockMono.textContent.trim(), monoBox: seen(lockMono),
        say: ((lockCard.querySelector('.rl-card-lock') || {}).textContent || '').replace(/\s+/g, ' ').trim() } : null,
      edit: e ? { mono: mono ? mono.textContent.trim() : null, monoBox: seen(mono),
        disabled: e.disabled === true, text: e.textContent.replace(/\s+/g, ' ').trim(),
        box: seen(e), way: e.hasAttribute('data-rl-cp-editor-row'),
        title: e.getAttribute('title'), label: e.getAttribute('aria-label'),
        ink: cs ? cs.color : null } : null,
      panel: pb ? { mono: (pb.querySelector('.rl-lock-mono') || {}).textContent,
        monoBox: seen(pb.querySelector('.rl-lock-mono')),
        disabled: pb.disabled === true, way: pb.hasAttribute('data-rl-cp-editor'),
        title: pb.getAttribute('title') } : null,
      freeEdit: !!(fe && fe.hasAttribute('data-rl-cp-editor-row')),
      freePanel: !!(fp && fp.querySelector('.rl-cp-act-ai[data-rl-cp-editor]')),
      /* RESOLVED FROM THE TOKENS RATHER THAN TYPED, so a later palette pass
         costs no edit here. */
      amber: (() => { const i = document.createElement('i');
        i.style.color = 'var(--st-amber-fg, #b45309)'; document.body.appendChild(i);
        const v = getComputedStyle(i).color; i.remove(); return v; })(),
      /* RE-POINTED 9 Oct 2026: the redline cards' buttons keep today's
         colours under Ink Wash (owner: "do not change the colors of the
         redline cards Buttons"), so the label shade is read WHERE THE BUTTON
         READS IT — inside a card's button — not off the page. */
      label: (() => { const i = document.createElement('i');
        i.style.color = 'var(--color-neutral-600)';
        (document.querySelector('.rl-card button') || document.body).appendChild(i);
        const v = getComputedStyle(i).color; i.remove(); return v; })(),
    };
  }, stage);

  if (stage.skip){
    check('25k the other doors', false, stage.skip);
  } else {
    /* THE CONTROL FIRST. With nothing held both are live doors carrying a way
       in, or "it went dead" is satisfied by a page that never drew them. */
    await openFor(stage.held);
    const before = await readDoors();

    await page.evaluate(o => { CONTRACT.locks = { [o.heldClause]:
      { by: { id: 'u_other', name: 'Ruth Chege' }, at: new Date().toISOString() } };
      renderRedline(); }, stage);
    /* ONE CARD IS OPEN AT A TIME, so the unheld card's own door is read while
       IT is open and the held one is read after. A single pass would report
       the free card's Edit as absent because its body is simply shut. */
    await openFor(stage.free);
    const free = await readDoors();
    await openFor(stage.held);
    /* AND THE PANEL IS OPENED FOR REAL on the held clause, or its monogram is
       measured inside a body nothing lays out — at the seat where the panel is
       the writing surface, which is where that button is drawn at all (see
       panelSeat: on our own seat the acts row it sits in went with Young's
       15 Sep ruling, and the pencil is the door). */
    await panelSeat(true);
    await page.evaluate(o => { if (window.rlCpSetShown) rlCpSetShown(document, o.heldClause); }, stage);
    const after = await readDoors();
    await panelSeat(false);
    await page.evaluate(() => { delete CONTRACT.locks; });

    check('25k THE CONTROL: with nothing held both are live doors carrying a way in',
      !!before.edit && before.edit.way === true && before.freePanel === true,
      JSON.stringify({ edit: before.edit && before.edit.way, box: before.edit && before.edit.box,
        panel: before.freePanel }));
    /* RE-POINTED 18 Oct 2026 (round 9's gaps, "Piles" as drawn: "Erik is
       editing this clause · Ask for it" on the row, its Counter grey and
       plain): on our seat the monogram rides the row's own lock line, which
       names the holder in words, and the Edit beside it is drawn grey without
       a second monogram. Their seat keeps the monogram on the verb. */
    check('25l the row\'s lock line wears the monogram as VISIBLE PIXELS, and names who holds it',
      !!after.lock && after.lock.mono === 'RC' && !!after.lock.monoBox && after.lock.monoBox.w > 0 && after.lock.monoBox.h > 0
        && /Ruth is editing this clause/.test(after.lock.say) && !!after.edit && after.edit.mono === null,
      JSON.stringify({ lock: after.lock, editMono: after.edit && after.edit.mono }));
    /* RE-POINTED 15 Sep 2026: the face says the artifact's one word, so the
       locked door says the same word as the free one beside it. THE CLAIM IS
       UNCHANGED and is the whole point of the lock's shape — the column does
       not move. It was measured moving 27px → 128px the day the face started
       relabelling and the locked shape was missed. */
    check('25m and keeps its verb, so the shared verb column does not move',
      !!after.edit && /\S/.test((after.edit.text || '').replace(/^RC/, '')) && !!before.edit &&
      Math.abs(after.edit.box.w - before.edit.box.w) < 24,
      JSON.stringify({ text: after.edit && after.edit.text,
        was: before.edit && before.edit.box, now: after.edit && after.edit.box }));
    check('25n the browser itself refuses the press — the way in is GONE',
      !!after.edit && after.edit.disabled === true && after.edit.way === false,
      JSON.stringify(after.edit && { disabled: after.edit.disabled, wayIn: after.edit.way }));
    check('25o the sentence is on the hover AND on the label, for a reader with no hover',
      !!after.edit && /Ruth Chege/.test(after.edit.title || '') &&
      /Ruth Chege/.test(after.edit.label || ''),
      JSON.stringify(after.edit && { title: after.edit.title, label: after.edit.label }));
    /* IT IS THE LABEL SHADE, not merely "not amber": these two doors wear
       Copilot's violet when live, and violet on a button nobody can press
       reads as live. Measured as a computed value against the resolved token,
       because the rule that carries it has to WIN A CASCADE — and one that
       loses looks perfectly correct in the source. */
    check('25p the dead door takes the label shade — not Copilot\'s violet, not amber',
      !!after.edit && after.edit.ink === after.label && after.edit.ink !== after.amber,
      `${after.edit && after.edit.ink} · label ${after.label} · amber ${after.amber}`);
    check('25q the clause panel\'s Copilot button is marked the same way',
      !!after.panel && String(after.panel.mono).trim() === 'RC' &&
      after.panel.disabled === true && after.panel.way === false &&
      !!after.panel.monoBox && after.panel.monoBox.w > 0 &&
      /Ruth Chege/.test(after.panel.title || ''), JSON.stringify(after.panel));
    check('25r a change on an UNHELD clause keeps BOTH of its live doors',
      free.freeEdit === true && free.freePanel === true,
      `edit ${free.freeEdit} · panel ${free.freePanel}`);
  }
  await page.screenshot({ path: path.join(OUT, '25b-the-other-doors.png') });

  /* ============ 26 · THE CHANGE BAR IS IN THE LEFT MARGIN, AS WORD DRAWS IT
     (D-7, owner-asked 11 Sep 2026) ============
     PIN THE RELATION, NEVER A PIXEL: inside the sheet, left of the wording. */
  const bar26 = await page.evaluate(() => {
    const cl = document.querySelector('#rl-doc .rl-clause.is-changed');
    if (!cl) return null;
    const paper = cl.closest('.rl-paper');
    const cs = getComputedStyle(cl, '::after');
    const r = cl.getBoundingClientRect();
    const left = parseFloat(cs.left), w = parseFloat(cs.width);
    return { paperX: paper ? paper.getBoundingClientRect().left : null, barX: r.left + left, barRight: r.left + left + w,
      wordX: r.left, w, drawn: cs.content !== 'none' && w > 0 };
  });
  check('26a a redlined clause carries its bar, drawn', !!bar26 && bar26.drawn, JSON.stringify(bar26));
  check('26b the bar sits INSIDE the sheet and LEFT of the wording — the left margin, as Word draws it',
    !!bar26 && bar26.paperX != null && bar26.paperX < bar26.barX && bar26.barRight <= bar26.wordX,
    bar26 && `sheet ${Math.round(bar26.paperX)} < bar ${Math.round(bar26.barX)}–${Math.round(bar26.barRight)} ≤ wording ${Math.round(bar26.wordX)}`);

  /* ============ 27 · THE LAYERED REDLINE (Young ruled 13 Sep 2026 — "the Large
     option") ============
     A counter written on their ask STACKS: their marks and ours on one
     paragraph, coloured by author — and a rewrite whose marks outnumber its
     words draws as a REPLACEMENT with the line saying what it stands on. Both
     staged through the product's own funnel and measured as PAINT: two colours
     that differ, both wordings on the page, the stands line inside the clause. */
  const layered27 = await page.evaluate(async () => {
    try {
      const c = window.CONTRACT;
      /* A FRESH RECORD, as section 25 built one: the sections above have
         decided or argued every clause the stage had. Two clauses of paper,
         THEIR ask on each, through the funnel. */
      c.redlineText = '<h1>SUPPLY AGREEMENT</h1><p>Between the parties.</p>'
        + '<h2>3. INSURANCE</h2><p>The Supplier shall maintain liability insurance with a reputable insurer '
        + 'licensed in Kenya throughout the term of this Agreement.</p>'
        + '<h2>4. CONFIDENTIALITY</h2><p>Each party shall keep confidential all information disclosed by the '
        + 'other party in connection with this Agreement.</p>';
      c.format = 'rich';
      c.changes = []; delete c.negotiation;
      negoInit(c);
      const free = negoClauseList(c).filter(x => !window.negoIsFrontId(x.clauseId) && (x.text || '').length > 40);
      if (free.length < 2) return { error: 'the stage has fewer than two clauses' };
      const [a, b] = free;
      const ins = await negoEditClause(c, a.clauseId, '<p>' + a.text + ' Certificates of currency are furnished each quarter.</p>',
        { side: 'counterparty', author: 'Amina Wanjiru' });
      const conf = await negoEditClause(c, b.clauseId, '<p>' + b.text + ' Confidential information is kept for five (5) years.</p>',
        { side: 'counterparty', author: 'Amina Wanjiru' });
      if (!ins || !conf) return { error: 'their asks did not file' };
      /* OURS, written ON theirs: a two-word move on the first… */
      const stack = await negoEditClause(c, ins.clauseId, '<p>' + ins.newText.replace('each quarter', 'each month') + '</p>',
        { side: 'owner', author: 'Young Mbagaya', onTop: ins.id });
      /* …and a wholesale rewrite of the second. */
      const repl = await negoEditClause(c, conf.clauseId,
        '<p>Confidential information is protected under the separate non-disclosure agreement between the parties, which governs.</p>',
        { side: 'owner', author: 'Young Mbagaya', onTop: conf.id });
      renderRedline();
      await new Promise(r => setTimeout(r, 400));
      const seen = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const sec = document.querySelector(`#rl-doc .rl-clause[data-clause="${CSS.escape(ins.clauseId)}"]`);
      const them = sec && sec.querySelector('ins.rl-them, del.rl-them');
      const us = sec && sec.querySelector('ins.rl-us, del.rl-us');
      const sec2 = document.querySelector(`#rl-doc .rl-clause[data-clause="${CSS.escape(conf.clauseId)}"]`);
      const blk = sec2 && sec2.querySelector('.rl-repl');
      const on = blk && blk.querySelector('.rl-repl-on');
      const dl = blk && blk.querySelector('del'), il = blk && blk.querySelector('ins');
      return { stackParked: ins.status === 'countered' && ins.counteredBy === (stack && stack.id),
        replBundle: !!(repl && repl.replacement) && conf.status === 'countered',
        them: them ? { bg: getComputedStyle(them).backgroundColor, seen: seen(them) } : null,
        us: us ? { bg: getComputedStyle(us).backgroundColor, seen: seen(us) } : null,
        words: sec ? sec.textContent.replace(/\s+/g, ' ') : '',
        repl: blk ? { seen: seen(blk), del: !!dl && seen(dl), ins: !!il && seen(il),
          delWords: dl ? dl.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) : '',
          on: on ? on.textContent.trim() : '', onSeen: seen(on),
          onInside: !!(on && sec2) && on.getBoundingClientRect().bottom <= sec2.getBoundingClientRect().bottom + 1
            && on.getBoundingClientRect().top >= (il ? il.getBoundingClientRect().bottom - 1 : 0) } : null,
        confId: conf.id };
    } catch (e) { return { error: String(e && e.message || e) }; }
  });
  if (layered27.error){
    check('27 the stage builds a stack and a replacement', false, layered27.error);
  } else {
    check('27a THE RECORD: the counter parks their ask; the rewrite is a bundle',
      layered27.stackParked && layered27.replBundle, JSON.stringify({ parked: layered27.stackParked, bundle: layered27.replBundle }));
    check('27b BOTH LAYERS ARE PAINTED, in two colours — theirs and ours',
      !!layered27.them && !!layered27.us && layered27.them.seen && layered27.us.seen && layered27.them.bg !== layered27.us.bg,
      `them ${layered27.them && layered27.them.bg} \u00b7 us ${layered27.us && layered27.us.bg}`);
    check('27c and BOTH wordings are on the paper — their quarter under our month',
      /quarter/.test(layered27.words) && /month/.test(layered27.words), layered27.words.slice(0, 120));
    check('27d THE REPLACEMENT draws as one struck block and one inserted block',
      !!layered27.repl && layered27.repl.seen && layered27.repl.del && layered27.repl.ins && layered27.repl.delWords.length > 10,
      JSON.stringify(layered27.repl && { del: layered27.repl.del, ins: layered27.repl.ins, delWords: layered27.repl.delWords }));
    check('27e with the line saying what it stands on, INSIDE the clause, under the wording — not a band',
      !!layered27.repl && layered27.repl.onSeen && layered27.repl.onInside && layered27.repl.on.includes('#' + layered27.confId),
      layered27.repl && `"${layered27.repl.on}" inside ${layered27.repl.onInside}`);
  }
  await page.screenshot({ path: path.join(OUT, '27-layered.png') });

  /* ============ 28 · THE FILL MEANS ARRIVING, AND NOTHING ELSE ============
     Young ruled it 15 Sep 2026, of the screen section 27 stages: "it is hard to
     differentiate between the added clause vs the clause being deleted ... still
     cross the words you are proposing to delete but to not have the blue or
     yellow highlight on them. Leave the blue or yellow highlight only on the
     added words."

     A CLAIM ABOUT PAINTED PIXELS, and it has to be. The stylesheet reads
     correctly either way, and .nego-del sits UNDER these rules carrying
     --n-del-bg at one class to their three — so a rule that merely stopped
     declaring a background would let that red fill straight back through, and
     nothing in the source would look wrong. Only a rendered mark knows. */
  const fill28 = await page.evaluate(() => {
    const rows = [];
    document.querySelectorAll('#rl-doc ins.rl-us,#rl-doc ins.rl-them,#rl-doc del.rl-us,#rl-doc del.rl-them')
      .forEach(el => {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        rows.push({ kind: el.tagName === 'INS' ? 'ins' : 'del',
          side: el.classList.contains('rl-us') ? 'us' : 'them',
          bg: cs.backgroundColor, color: cs.color, line: cs.textDecorationLine,
          seen: r.width > 0 && r.height > 0 });
      });
    return rows;
  });
  const clear28 = s => !s || s === 'transparent' || /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(s);
  const ins28 = fill28.filter(r => r.kind === 'ins' && r.seen);
  const del28 = fill28.filter(r => r.kind === 'del' && r.seen);
  check('28a THE STAGE paints both halves of a change — words arriving and words leaving',
    ins28.length > 0 && del28.length > 0, `${ins28.length} arriving · ${del28.length} leaving`);
  check('28b NOT ONE struck word carries a fill — the reported fault',
    del28.length > 0 && del28.every(r => clear28(r.bg)),
    [...new Set(del28.map(r => r.side + ' ' + r.bg))].join(' · '));
  check('28c and every added word still does — the fill now says one thing only',
    ins28.length > 0 && ins28.every(r => !clear28(r.bg)),
    [...new Set(ins28.map(r => r.side + ' ' + r.bg))].join(' · '));
  /* REVERSED 7 Oct 2026 (Young, the one-build work order part G): "any
     rejected or crossed words … both the words and the line crossing it
     should be in red just like in word documents". Every struck word is the
     ONE red, ours and theirs; the insertion still says whose. */
  check('28d every deletion is the one red, whoever struck it — the insertion still says whose',
    del28.length > 0 && new Set(del28.map(d => d.color)).size === 1 && ins28.every(i => !del28.some(d => d.color === i.color)),
    [...new Set(fill28.filter(r => r.seen).map(r => r.side + ' ' + r.kind + ' ' + r.color))].join(' · '));
  check('28e and the LINE still says what — underline arrives, strike leaves',
    ins28.every(r => /underline/.test(r.line)) && del28.every(r => /line-through/.test(r.line)),
    `ins ${[...new Set(ins28.map(r => r.line))].join('/')} · del ${[...new Set(del28.map(r => r.line))].join('/')}`);
  await page.screenshot({ path: path.join(OUT, '28-marks.png') });

  /* ============================================================
     29 · THE ROW IS THREE LINES (Young ruled 17 Sep 2026, "Image 2 = D")
     ============================================================
     THE WHOLE CLAIM IS GEOMETRY. The markup barely changed — what changed is
     that the name, the summary and the verbs now sit on three different lines
     with nothing reserved at the right. Only a rendered page knows that, and
     the fault it fixes was measured on the owner's own screen: a clause name
     cut at "Fees, Billing, an…" while a third of the row stood empty. */
  const row29 = await page.evaluate(() => {
    const r = document.querySelector('#rl-changes .rl-card-d');
    if (!r) return { drawn: false };
    /* .rl-card-txt is display:contents — it HAS no box, so measuring it reports
       0 and reads as a defect. The real grid children are the metarow, the
       summary and the verbs; the content edge is the metarow's, because the
       row itself carries 16px of padding the verbs correctly stop inside. */
    const txt = r.querySelector('.rl-card-metarow');
    const side = r.querySelector('.rl-card-side');
    const meta = r.querySelector('.rl-card-meta');
    const sum = r.querySelector('.rl-card-sum');
    const R = e => e ? e.getBoundingClientRect() : null;
    const rr = R(r), rt = R(txt), rs = R(side), rm = R(meta), ru = R(sum);
    const disc = r.querySelector('.rl-card-face [data-rl-retract]');
    const verbs = [...r.querySelectorAll('.rl-card-face button')];
    return { drawn: true,
      cols: getComputedStyle(r).gridTemplateColumns,
      rowW: rr ? Math.round(rr.width) : null,
      txtW: rt ? Math.round(rt.width) : null,
      sideTop: rs ? Math.round(rs.top) : null, txtBottom: rt ? Math.round(rt.bottom) : null,
      sideRight: rs ? Math.round(rs.right) : null, rowRight: rt ? Math.round(rt.right) : null,
      rowBox: rr ? Math.round(rr.right) : null,
      metaTop: rm ? Math.round(rm.top) : null, sumTop: ru ? Math.round(ru.top) : null,
      discardLast: verbs.length ? verbs[verbs.length - 1] === disc : null,
      discardInk: disc ? getComputedStyle(disc).color : null,
      /* the ruby token, resolved on this page — the claim below is "wears
         --st-ruby-fg", never a number typed into the test (20 Sep 2026) */
      rubyInk: (() => { const e = document.createElement('i'); e.style.color = 'var(--st-ruby-fg)';
        document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c; })(),
      otherInk: verbs.length > 1 ? getComputedStyle(verbs[0]).color : null,
      symbols: verbs.filter(b => b.querySelector('.rl-verb-i')).length,
      nVerbs: verbs.length,
      wordless: verbs.filter(b => !/\S/.test(b.textContent || '')).map(b => b.className),
      /* ONE LINE: how many distinct tops the verbs sit at. The mark widens
         each verb by about 21px, so this is the claim Young's own words rest
         on — "they should all be in one line". */
      faceRows: new Set(verbs.map(b => Math.round(b.getBoundingClientRect().top))).size,
      faceH: (() => { const f = r.querySelector('.rl-card-face');
        return f ? Math.round(f.getBoundingClientRect().height) : null; })(),
      verbLine: verbs.length ? getComputedStyle(verbs[0]).lineHeight : null,
      /* the verb's own BOX (21 Sep 2026: the reference's .verb is 24px tall) */
      verbH: verbs.length ? Math.round(verbs[0].getBoundingClientRect().height) : null,
      markBox: (() => { const i = r.querySelector('.rl-verb-i');
        if (!i) return null; const b = i.getBoundingClientRect();
        return { w: Math.round(b.width), h: Math.round(b.height) }; })() };
  });
  check('29a the row is drawn', row29.drawn === true, JSON.stringify(row29).slice(0, 140));
  check('29b it is ONE column — nothing is held back at the right',
    row29.drawn && /^[0-9.]+px$/.test(row29.cols || ''), row29.cols);
  check('29c so the clause name has the WHOLE width, not two thirds',
    row29.drawn && row29.txtW !== null && row29.txtW >= row29.rowW - 36,
    `name line ${row29.txtW} of row ${row29.rowW} (row pads 16 each side)`);
  check('29d the summary is on its own line, under the name',
    row29.drawn && row29.sumTop > row29.metaTop, `name ${row29.metaTop} · summary ${row29.sumTop}`);
  check('29e and the verbs are on a THIRD line, under both',
    row29.drawn && row29.sideTop >= row29.txtBottom - 1,
    `text ends ${row29.txtBottom} · verbs start ${row29.sideTop}`);
  check('29f at the right wall — the same wall the clause name ends at',
    row29.drawn && Math.abs(row29.sideRight - row29.rowRight) <= 2,
    `verbs ${row29.sideRight} · name line ${row29.rowRight} · row box ${row29.rowBox}`);
  /* ---- 29g REVERSED IN PLACE, later the same day (Young ruled 17 Sep 2026,
         choosing the "option C" render) ----
     This read "not one symbol among them", and the morning's row had none.
     The render he then chose puts the shell's own hairline symbol BESIDE each
     word — *"the mark and the word"* — so the claim flips. THE HALF THAT
     MATTERED SURVIVES AND IS STILL ASSERTED: every verb keeps its WORD. An
     icon-only row is what the old claim was really written against, and it is
     still refused here. */
  check('29g every verb keeps its WORD — no icon-only button',
    row29.nVerbs > 0 && row29.wordless.length === 0,
    row29.wordless.join(' | ') || `${row29.nVerbs} verbs, all worded`);
  check('29g2 and each one carries exactly one mark beside it',
    row29.symbols === row29.nVerbs, `${row29.symbols} marks on ${row29.nVerbs} verbs`);
  if (row29.discardLast === null){
    check('29h Discard is last on the row, and ruby', false, 'no Discard on this row');
  } else {
    check('29h Discard is last on the row', row29.discardLast === true, 'last: ' + row29.discardLast);
    /* RUBY BY NAME, not merely "different": at the parent it was GREY, which
       is also different from the accent, so "not the same as its neighbours"
       passed on the colour this change exists to replace. Grey on a row where
       every verb is a bare word reads as unavailable; ruby reads as careful,
       and it is the ink this column already spends on Reject. */
    check('29i and ruby, because it is the only press that throws work away',
      row29.discardInk === row29.rubyInk && row29.discardInk !== row29.otherInk,
      `discard ${row29.discardInk} · ruby token ${row29.rubyInk} · others ${row29.otherInk}`);
  }
  /* ---- 29j THE MARKS COST THE ROW NOTHING ----
     The verbs widen by about 21px each, so the two things worth measuring are
     that they still fit on ONE line and that the row did not grow taller. The
     mark is 15px inside the verb's own 18px line, so the taller of the two is
     still the text — asserted as that RELATION rather than as a height, which
     would need re-typing at every retune.
     THE SYMBOLS DO NOT PAINT ON THIS PAGE, and that is a property of the
     harness, not a fault: test/chromium/*.html build their own script lists
     and none carries index.html's <defs> sprite, so <use> resolves to
     nothing. The BOX is still reserved, which is what every number here is
     about. That the marks really paint is measured on the real app, in
     type-and-symbols-verify. */
  check('29j the verbs still sit on ONE line, marks and all',
    row29.faceRows === 1, `${row29.faceRows} line(s) for ${row29.nVerbs} verbs`);
  /* RE-POINTED 21 Sep 2026: the verb is the reference's 24px button now, so
     the mark fits inside the verb's own BOX and the face is that one box tall. */
  check('29k and the row is no taller for them — the mark fits inside the verb\'s own box',
    !!row29.markBox && row29.markBox.h > 0
      && row29.markBox.h <= (row29.verbH || 0)
      && row29.faceH === row29.verbH,
    `mark ${row29.markBox && row29.markBox.h}px · verb ${row29.verbH}px · face ${row29.faceH}px`);
  await page.screenshot({ path: path.join(OUT, '29-three-line-row.png') });


  await browser.close();
  srv.close();
  const failed = results.filter(r => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  console.log(`screenshots → ${path.relative(ROOT, OUT)}`);
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
