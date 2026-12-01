/* Chromium verification of THE SIZES CUSTOMERS ACTUALLY HAVE.
   ============================================================
   THIS FILE EXISTS BECAUSE THE RESPONSIVE PASS TESTED ONE HEIGHT.

   That pass walked nine widths — 2560 down to 390 — and declared the app
   clean. Every one of those walks used a 900px-tall window. Almost no laptop
   has 900px of page.

   A 1920x1080 ThinkPad at the Windows-RECOMMENDED 150% display scaling reports
   1280x720 CSS pixels to the browser, and once the tab strip, address bar and
   bookmarks bar are taken off, the page gets about 590. A 1366x768 laptop gets
   about 638. Those are the two most common machines a customer will first open
   HaTi on, and what they saw was:

     · the calendar's last week cut off inside its card — the 30th and 31st
       were drawn and then clipped, so a month did not show its month
     · the negotiation's change list given 83px of height for a 110px card,
       which reads as the bulk buttons sitting on top of a decision
     · the members table forced into a horizontal scrollbar and a cut-off
       column, on a screen where it would otherwise have fitted

   None of that is visible at 900px tall. So this walks the real matrix — width
   AND height together, at the real device pixel ratios — and asserts the three
   things that actually matter on a laptop:

     1  nothing is CUT: no element hides content behind its own edge with no
        way to scroll to it
     2  nothing is STARVED: no scrolling list is given less height than one of
        its own rows
     3  the calendar shows all six weeks, because that is the specific defect
        that was reported from a real machine

   Run: node test/chromium/laptops-verify.js */
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

/* physical      scaling  CSS viewport  minus browser chrome -> page */
const LAPTOPS = [
  { name: '1080p @150% (ThinkPad)', w: 1280, h: 590, dpr: 1.5 },
  { name: '1366x768',               w: 1366, h: 638, dpr: 1 },
  { name: '1080p @125%',            w: 1536, h: 734, dpr: 1.25 },
  { name: 'MacBook 1440',           w: 1440, h: 790, dpr: 2 },
  { name: '1080p @100%',            w: 1920, h: 950, dpr: 1 },
];
const VIEWS = ['dashboard', 'register', 'calendar', 'intel', 'templates', 'team',
  'advice', 'reports', 'queue', 'migration', 'playbook', 'pipeline'];

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};

/* Deliberately NOT flagged, and each for a stated reason:
   · the dashboard hero's glow is a 240px circle offset -70px and clipped by
     its parent on purpose — that is how the effect is drawn
   · .rl-turnwrap is the standard 1x1 visually-hidden clip round the turn
     banner, and #nego-turn is the banner inside it
   · overflow:visible spills but never hides, so it is not a cut
   · the page and document scrollers are meant to scroll */
const PROBE = () => {
  const de = document.documentElement;
  const out = { cut: [], starved: [] };
  const lab = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '')
    + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : '');
  /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): Our paper's .tpln-sheet is the chosen paper's PEEK,
     drawn at a fraction of its size and faded out at its foot on purpose (a mask), the way the hero's glow is clipped:
     the paper itself is read on the template's own page. */
  const EXEMPT = /hm-hero|rl-turnwrap|nego-turn|live-dot|tpln-sheet/;
  /* cal-body JOINED 9 Oct 2026: the owner gave the month fixed day boxes
     ("the page may scroll on a short laptop"), so the calendar's body is now
     a page scroller, meant to scroll. */
  /* cal-wk-body JOINED 18 Oct 2026 (round 16): the calendar opens on this
     week by the hour with five more weeks under it, and the hours scroll
     inside their own box by design; its one child is the whole day, not a row. */
  /* tpl-pf-scroll JOINED 18 Oct 2026 (round 21, "paper first"): Our paper
     shows the chosen template's own paper beside the index, and the paper
     scrolls inside its own box as every paper does (doc-scroll); its one
     child is the whole paper, not a row. */
  /* RE-POINTED 23 Nov 2026 (P-14, the Legora + Stripe way, owner: Build P-14): cal-ls-body JOINS — the new look's
     calendar holds its table or month in one scroller under the head, the ask box and the chips */
  const SCROLLERS = /content-scroll|doc-scroll|nego-scroll|cal-grid|cal-body|cal-ls-body|reg-scroll|cal-wk-body|tpl-pf-scroll/;
  const seen = new Set();
  document.querySelectorAll('#app-shell *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return;
    const cs = getComputedStyle(el);
    const k = lab(el);
    if (EXEMPT.test(k)) return;
    // CUT: content taller than the box, and the box hides it
    if (el.scrollHeight > el.clientHeight + 2 && ['hidden', 'clip'].includes(cs.overflowY)) {
      if (!seen.has('c' + k)) { seen.add('c' + k); out.cut.push({ el: k, need: el.scrollHeight, got: el.clientHeight }); }
    }
    // STARVED: a scrolling list with less room than one of its own rows
    if (['auto', 'scroll'].includes(cs.overflowY) && el.scrollHeight > el.clientHeight + 2 && !SCROLLERS.test(k)) {
      /* A list drawn as ONE table is one child: its row is the table's first
         body row, not the whole table (9 Oct 2026, Our standards' clause list). */
      /* RE-POINTED 26 Oct 2026: Jambo's landing beside Contracts (.pd-wall: Overview, Discover, the drop) and
         every panel's Overview (.is-ov, and the builder's own .jov inside it) is one block, the panel's page, not a row of a
         list: its row is its own first part. */
      let kid = el.firstElementChild;
      /* RE-POINTED 16 Nov 2026 (#762): in the new look a list page's panel is drawn by the page's own Five builder inside
         .ctfp (Contracts' folders) and Our paper's body is ONE page (.tpln: the peek, then the shelves) — each one block,
         its row its own first part, as above. The Redlines face with nothing on the table is ONE Five card too
         (.rl-cards-empty: headline, the Draft card, Or yourself), not a list of change cards. */
      /* RE-POINTED 17 Nov 2026 (#762, Our paper: shelves, then the Legora way): Our paper's body is ONE page per step
         (.tpln5: the filter line, the figures, the shelves — or the list, or the paper), one block as .tpln was; its row
         is its own first part. */
      if (kid && kid.firstElementChild && kid.firstElementChild.classList && kid.firstElementChild.classList.contains('rl-cards-empty')) kid = kid.firstElementChild;
      while (kid && kid.classList && (kid.classList.contains('pd-wall') || kid.classList.contains('is-ov') || kid.classList.contains('jov') || kid.classList.contains('ctfp') || kid.classList.contains('tpln') || kid.classList.contains('tpln5') || kid.classList.contains('rl-cards-empty')) && kid.firstElementChild) kid = kid.firstElementChild;
      const first = kid && kid.tagName === 'TABLE' ? (kid.querySelector('tbody tr') || kid) : kid;
      const rowH = first ? first.getBoundingClientRect().height : 0;
      if (rowH > 8 && el.clientHeight < rowH) {
        if (!seen.has('s' + k)) { seen.add('s' + k); out.starved.push({ el: k, got: Math.round(el.clientHeight), row: Math.round(rowH) }); }
      }
    }
  });
  return out;
};

(async () => {
  const h = await startHati();
  await seedWorkspace(h);
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errors = [];

  for (const L of LAPTOPS) {
    const ctx = await browser.newContext({ viewport: { width: L.w, height: L.h }, deviceScaleFactor: L.dpr });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${L.name}: ${e.message}`));
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await page.fill('#li-email', 'admin@example.co.ke');
    await page.fill('#li-pass', 'adminpassword1');
    await page.click('#li-go');
    await page.waitForTimeout(2200);

    const bad = [];
    for (const v of VIEWS) {
      await page.evaluate(x => window.setView(x), v);
      await page.waitForTimeout(280);
      const m = await page.evaluate(PROBE);
      m.cut.forEach(c => bad.push(`${v}: ${c.el} hides ${c.need - c.got}px`));
      m.starved.forEach(c => bad.push(`${v}: ${c.el} has ${c.got}px for a ${c.row}px row`));
    }
    await page.evaluate(() => window.openWorkspace(window.state.contracts[0].id, { room: true }));
    await page.waitForTimeout(500);
    await page.evaluate(() => window.setView('redline'));
    await page.waitForTimeout(800);
    const rl = await page.evaluate(PROBE);
    rl.cut.forEach(c => bad.push(`redline: ${c.el} hides ${c.need - c.got}px`));
    rl.starved.forEach(c => bad.push(`redline: ${c.el} has ${c.got}px for a ${c.row}px row`));

    check(`${L.name} (${L.w}x${L.h}): nothing is cut off or starved of height`,
      bad.length === 0, bad.slice(0, 4).join(' | '));

    /* THE REPORTED DEFECT, BY NAME. A month that does not show its last week
       is the thing a customer photographed and sent in. */
    /* the calendar opens on this week and five more since round 16 (18 Oct 2026); this check is about the month, so it asks for it */
    await page.evaluate(() => { window.setView('calendar'); calSetView('month'); });
    /* A WAIT ASKS FOR THE STATE, BOUNDED (CLAUDE.md; 1 Dec 2026: a fixed 600 ms found "no grid" on the first, slowest
       machine): the month's grid drawn, then the room settles as before */
    await page.waitForFunction(() => !!document.getElementById('cal-grid') && document.getElementById('cal-grid').getClientRects().length > 0, null, { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(600);
    const cal = await page.evaluate(() => {
      const g = document.getElementById('cal-grid');
      if (!g) return null;
      /* RE-POINTED 23 Nov 2026 (P-14 month grid): a week is a row (role="row", display:contents), the cells sit inside it */
      const cells = Array.from(g.querySelectorAll('[role="columnheader"], [role="gridcell"]')).length ? Array.from(g.querySelectorAll('[role="columnheader"], [role="gridcell"]')) : Array.from(g.children);
      const last = cells[cells.length - 1];
      const gr = g.getBoundingClientRect();
      // every cell fully inside the grid's own box, and the grid not scrolling
      const hidden = cells.filter(c => c.getBoundingClientRect().bottom > gr.bottom + 1).length;
      return { hidden, scrolls: g.scrollHeight > g.clientHeight + 1, rows: cells.length / 7,
        lastBottom: Math.round(last.getBoundingClientRect().bottom), gridBottom: Math.round(gr.bottom) };
    });
    check(`${L.name}: the calendar shows all six weeks without scrolling`,
      cal && cal.hidden === 0 && !cal.scrolls,
      cal ? `${cal.hidden} cells past the edge, scrolls=${cal.scrolls}` : 'no grid');

    /* REVERSED IN PLACE, 24 Aug 2026 — THE DASHBOARD IS A DOCUMENT NOW.
       The old claim was that the page filled its window EXACTLY: no dead band
       under it and no overflow past it. That was right about the page it was
       written for — one pinned to --view-h with a pipeline row that stretched
       to whatever was left. The enterprise design's home page is a plain
       column of tiles and rows: it starts at the top, it is as tall as it is,
       and a window with more room than content simply has room to spare. The
       reference's own launchpad draws exactly that.

       WHAT THE CLAIM WAS REALLY GUARDING SURVIVES, and it is the half that
       matters: nothing may be CLIPPED, and the page must never scroll
       SIDEWAYS. A vertical scroll on a short laptop is the page working. */
    await page.evaluate(x => window.setView(x), 'dashboard');
    /* RE-POINTED 24 Oct 2026 (the glitch audit: a hidden Board is no longer
       drawn): Home keeps the Calendar tab the stage before left it on, so the
       Board is turned to first — the claim is about the Board a person sees,
       which the old run measured while it stood hidden at zero size. */
    await page.evaluate(() => { if (window.hbS && hbS().face !== 'board' && typeof window.hbSetFace === 'function') hbSetFace('board'); });
    await page.waitForTimeout(500);
    const fill = await page.evaluate(() => {
      /* RE-POINTED IN PLACE 3 Oct 2026 (Young: Home is the board and the
         map): the board scrolls inside its own column, and its cards are
         Your book and Prepared by Copilot. Same claims: nothing sideways,
         the last card reachable, nothing cut off at this laptop's width. */
      const sc = document.getElementById('hb-board');
      const pg = document.getElementById('hb-book');
      if (!sc || !pg) return null;
      /* RE-POINTED IN PLACE 24 Sep 2026: the last thing on Home is Prepared
         for you when something is prepared, else the Map — the decisions
         list this used to find LEFT HOME with the tiles (owner-ruled). */
      /* RE-POINTED 28 Sep 2026: Prepared for you left Home; the last card is
         Prepared by Copilot when an agent has work ready, else the Map. */
      const last = document.getElementById('hm-agents') || document.getElementById('hb-book');
      const map = document.getElementById('hb-book');
      return {
        sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth || sc.scrollWidth > sc.clientWidth + 1,
        /* The last thing on the page has to be reachable — inside the
           scrollable extent, not cut off below it. */
        reachable: !last || Math.round(last.getBoundingClientRect().bottom - sc.getBoundingClientRect().top + sc.scrollTop)
          <= sc.scrollHeight + 2,
        tiles: document.querySelectorAll('.hm-tile').length,
        map: !!map,
        /* A figure is CUT OFF when its box holds less than it draws — the one
           question only a browser can answer, asked of every figure the Map
           carries at this laptop's own width. */
        clipped: map ? [...map.querySelectorAll('.hb-fig-main, .hb-stagekey button')]
          .filter(el => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1).length : -1,
      };
    });
    check(`${L.name}: the dashboard never scrolls sideways and nothing is cut off`,
      /* RE-POINTED 21 Sep 2026 (DECIDE 2): the Portfolio row joined the picker,
         so the page draws KPI_MAX tiles, not eight. RE-POINTED AGAIN 24 Sep
         2026 (the Map took the tiles' place, owner-ruled): no tiles, the Map
         drawn, and none of its figures cut off at this width. */
      fill && !fill.sideways && fill.reachable && fill.tiles === 0 && fill.map && fill.clipped === 0,
      fill ? `sideways ${fill.sideways} · reachable ${fill.reachable} · ${fill.tiles} tiles · map ${fill.map} · clipped ${fill.clipped}` : 'no page');
    /* And the change list has room for a change. */
    await page.evaluate(() => window.openWorkspace(window.state.contracts[0].id, { room: true }));
    await page.waitForTimeout(400);
    await page.evaluate(() => window.setView('redline'));
    await page.waitForTimeout(800);
    const cards = await page.evaluate(() => {
      const c = document.getElementById('nego-cards');
      return c ? Math.round(c.getBoundingClientRect().height) : null;
    });
    check(`${L.name}: the change list has room to show a decision`,
      cards != null && cards >= 130, `${cards}px`);

    await ctx.close();
  }

  check('no page errors on any laptop', errors.length === 0, errors.slice(0, 3).join(' | '));

  const pass = results.filter(r => r.pass).length;
  console.log(`\n${pass}/${results.length} checks passed`);
  await browser.close();
  await h.stop();
  process.exit(pass === results.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
