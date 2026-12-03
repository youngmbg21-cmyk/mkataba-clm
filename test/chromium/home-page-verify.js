/* Chromium verification: THE HOME PAGE AND THE SHELL AROUND IT.
   ============================================================
   The enterprise design, owner-approved render 24 Aug 2026. This file replaces
   home-pipeline-ring-verify.js, whose whole subject — the donut, the stage key
   and the third column listing that stage's contracts — is retired with the
   card it drew. (card-popout-verify and card-collapse-verify went the same way
   when their features did; a browser file outlives its feature by nothing.)

   WHY THIS IS A BROWSER FILE, and not more claims in f3. Almost everything
   this change is about is a computed value or a geometry:
     · "the column is white and the bar is dark" is two backgrounds, and the
       swap between them is the largest single change in the product;
     · "pure white with no shade of any kind" (owner-asked, in those words) can
       only be checked by asking the browser what it actually painted;
     · "a card counting zero is not a door" is a disabled attribute AND the
       absence of an arrow — jsdom will happily click a control a reader
       cannot press;
     · the number on a tile and the length of the list behind it have to
       AGREE, and that can only be proved by pressing the tile and counting
       what arrives;
     · the dark theme's accent ink has been the fault on this page before, so
       it is measured rather than eyeballed. RE-POINTED 20 Oct 2026 (Chambers,
       owner: "Remove it from HaTi"): there is no dark theme and no theme
       button any more, so section 8 asks that none is drawn and measures the
       one act in the one look; the bar is white (--bar-bg) with a hairline.

   Screenshots go to test/chromium/shots/home-page/.
   Run: node test/chromium/home-page-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');

const OUT = path.join(__dirname, 'shots', 'home-page');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass, detail: detail == null ? '' : String(detail) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};

/* Contrast, so a colour claim is a measurement rather than an opinion. */
const lum = c => { const [r, g, b] = c.match(/\d+/g).map(Number);
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b);
  return +(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(2)); };

/* STEP 7 (the overnight work order): the Contracts page is Home's Contracts
   place; this check reads its List (regPlaceSet({ show: 'list' }) before
   setView('register'), which lands there). */
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati();
  /* No approval rules (re-pointed 27 Sep 2026): this stage marks a fixture over
     5,000,000 signed in the browser, and the server now holds that behind the
     legacy default rule — the rulebook's line for a stage not about approvals. */
  await seedWorkspace(h, { approvalRules: [] });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errors = [];

  const signIn = async page => {
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.fill('#li-email', 'admin@example.co.ke');
    await page.fill('#li-pass', 'adminpassword1');
    await page.click('#li-go');
    await page.waitForTimeout(3000);
  };

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' && !/favicon|404/i.test(m.text())) errors.push(m.text().slice(0, 140)); });
    await signIn(page);
    /* signing in lands on the Counter since 17 Oct 2026 (Round 1): Home is opened */
    await page.evaluate(() => hbOpenHome()); await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, '01-home.png') });

    /* ================= 1. THE SHELL SWAPPED ITS GROUNDS ================== */
    const shell = await page.evaluate(() => {
      const box = s => { const e = document.querySelector(s); if (!e) return null;
        const r = e.getBoundingClientRect(), c = getComputedStyle(e);
        return { w: Math.round(r.width), h: Math.round(r.height), bg: c.backgroundColor, ink: c.color }; };
      return { bar: box('#top-header'), nav: box('#side-nav'),
        title: (document.getElementById('shell-title') || {}).textContent || '' };
    });
    /* RE-POINTED 20 Sep 2026 (the redesign, DECIDE 4): the dark 44px bar is
       gone. The bar is 48px, LIGHT — the surface token, with the primary ink on
       it — and the brand ground moved onto the mark at the top of the column.
       ---- REVERSED IN PLACE 21 Sep 2026 (Young: "make it the color of the
       color mode the user chooses, Green on blue") ---- the height and the
       white COLUMN half of DECIDE 4 stand; the bar's own white half does not.
       AND THE CLAIM IS NOW A RELATION, never a colour: the bar is painted in
       --nav-bg, the workspace's own brand ground, so it FOLLOWS the brand
       rather than naming one — asserted by resolving that token live and
       requiring the bar to equal it, which is what stops a later palette pass
       moving one and not the other. The ink is white over it. */
    const barGround = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;left:-9999px;background:var(--nav-bg)';
      document.body.appendChild(probe);
      const bg = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return bg;
    });
    /* RE-POINTED 20 Oct 2026 (Chambers): the bar is WHITE again — its own
       --bar-bg (#fff) with the text ink (--bar-ink) and a hairline under it
       (--bar-edge); --nav-bg is only the lit tab's underline now. Still a
       RELATION: the bar must equal its own tokens, resolved live inside it. */
    const barTok = await page.evaluate(() => {
      const bar = document.getElementById('top-header'); if (!bar) return null;
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;left:-9999px;background:var(--bar-bg);color:var(--bar-ink);border-top:1px solid var(--bar-edge);outline:1px solid var(--bar-black)';
      bar.appendChild(probe);
      const c = getComputedStyle(probe), o = { bg: c.backgroundColor, ink: c.color, edge: c.borderTopColor, green: c.outlineColor };
      probe.remove();
      const b = getComputedStyle(bar); o.barEdge = b.borderBottomColor; o.barEdgeW = b.borderBottomWidth;
      return o;
    });
    /* RE-POINTED 27 Oct 2026 (THE BAR IN BLACK, owner: "Black it is"): its --bar-bg is
       the near-black --bar-black with white words, its edge the --bar-edge token (transparent) */
    check('1 the bar is 48px, NEAR-BLACK in its own --bar-bg, white words on it, its edge its own token',
      shell.bar.h === 48 && !!barTok && shell.bar.bg === barTok.bg && barTok.bg === barTok.green && barTok.ink === 'rgb(255, 255, 255)' && shell.bar.ink === barTok.ink
      && barTok.barEdge === barTok.edge && barTok.barEdgeW === '1px',
      `${shell.bar.h}px · bar ${shell.bar.bg} · --bar-bg ${barTok && barTok.bg} · ink ${shell.bar.ink}/${barTok && barTok.ink} · edge ${barTok && barTok.barEdgeW} ${barTok && barTok.barEdge} · (--nav-bg ${barGround})`);
    /* REVISED 25 Aug 2026. This ran at 1440 and asserted the column rests OPEN
       at 240. That was true while the float line sat at 1280, which put 1440
       above it — and the owner reported the shove back on a ThinkPad, so the
       line moved to 1536 and every supported LAPTOP floats now. Below the line
       the column rests as the 64px rail, deliberately: a floating column that
       arrived open would cover the page it is floating over.
       WHAT THIS TEST IS REALLY ABOUT IS THE GROUND — the shell swapped a dark
       column for a white one — so the WHITE half is asserted at both widths,
       and the width is asserted as the RULE rather than as one number. */
    check('1 the column is WHITE, whichever width it rests at',
      shell.nav.bg === 'rgb(255, 255, 255)', shell.nav.bg);
    /* RE-POINTED 17 Oct 2026 (the owner picked "Desk tabs", Round 2): on a computer the column is not drawn */
    check('1 and on a computer the column is not drawn at all (the desk tabs take its place)',
      shell.nav.w === 0, `${shell.nav.w}px at 1440`);
    /* THE NUMBER ITSELF IS NOT PINNED HERE — it has moved three times in two
       days on real reports from real laptops, and a literal would cost a test
       edit every time. WHAT IS PINNED IS THE DRIFT: the line lives in TWO
       places, navDrawerActive()'s `<=` in js/app.js and a `max-width` block in
       index.html, and they have to be the same number. nav-floats-verify
       straddles the line and owns the behaviour; this owns the pair. */
    const wide = await page.evaluate(async () => {
      const line = typeof NAV_DRAWER_W === 'number' ? NAV_DRAWER_W : null;
      let css = null;
      for (const sh of Array.from(document.styleSheets)) {
        let rules = null;
        try { rules = sh.cssRules; } catch (e) { continue; }
        for (const r of Array.from(rules || [])) {
          if (!r.conditionText || !/max-width/.test(r.conditionText)) continue;
          const txt = Array.from(r.cssRules || []).map(x => x.cssText).join(' ');
          if (!/#side-nav\b/.test(txt) || !/position:\s*fixed/.test(txt)) continue;
          const m = /max-width:\s*(\d+)px/.exec(r.conditionText);
          if (m) css = parseInt(m[1], 10);
        }
      }
      return { line, css };
    });
    check('1 the float line and the stylesheet block are the same number',
      wide.line != null && wide.line === wide.css, `js ${wide.line} · css ${wide.css}`);
    /* The phrase the retired banner used to carry. It is the page's name now
       and it lives in the bar, so losing the banner did not lose it. */
    check('1 the bar names the page, and it is the banner\'s own phrase',
      /Contract Lifecycle Management/i.test(shell.title), shell.title);

    /* ================= 2. PURE WHITE, ASKED OF THE BROWSER =============== */
    /* Owner-asked in these words: "the white backgrounds have to be pure white
       with no shade of any kind". A near-white is the thing being refused, so
       an exact match is the only check that means anything.
       RE-POINTED IN PLACE 3 Oct 2026 (Young: Home is the board and the map):
       the board is the screen's own Dark or Light by the owner's ruling, so
       its cards are not white surfaces; the column and the head row are. */
    const notWhite = await page.evaluate(() => {
      const bad = [];
      ['#side-nav', '#hb-head'].forEach(sel =>
        document.querySelectorAll(sel).forEach(e => {
          const bg = getComputedStyle(e).backgroundColor;
          if (bg !== 'rgb(255, 255, 255)') bad.push(sel + ' → ' + bg);
        }));
      return bad;
    });
    check('2 every white surface is exactly #ffffff, not a shade of one',
      notWhite.length === 0, notWhite.slice(0, 3).join(' | ') || 'all pure');

    /* ================= 3. THE BOARD TOOK THE MAP'S PLACE =================
       REVERSED IN PLACE 3 Oct 2026 (Young, over the "HaTi Live Board"
       artifact: "this home page becomes your full insights page and explorer
       page", Prepared by Copilot "below your book card", then "Go ahead and
       build"). What stood here pinned the Map — its height, its twelve months,
       its three facts and its Count · Value switch — and every one of those
       went with it (the story is in docs/MAP-HISTORY.md). The page is the
       board: Your book leads, Prepared by Copilot under it when something is
       prepared. The retired banner, ring and tiles stay proved absent. */
    const shape = await page.evaluate(() => {
      const book = document.getElementById('hb-book'), board = document.getElementById('hb-board');
      return {
        cards: [...document.querySelectorAll('#hb-board > .hb-card > .hb-ch .hb-ct')].map(e => e.textContent.trim()),
        book: i18t('hb_book'), needs: i18t('hb_ny_title'), agents: i18t('hm_ag_title'), ins: i18t('hb_ins_title'),
        tiles: document.querySelectorAll('.hm-tile').length,
        choose: !!document.getElementById('kpi-customize'),
        map: !!document.getElementById('hm-map'),
        bookW: book ? Math.round(book.getBoundingClientRect().width) : 0,
        boardW: board ? Math.round(board.clientWidth - parseFloat(getComputedStyle(board).paddingLeft) - parseFloat(getComputedStyle(board).paddingRight)) : -1,
        banner: document.querySelectorAll('.hm-banner').length,
        ring: document.querySelectorAll('.hm-pipe-card, #hm-segs, #hm-ring-row').length,
      };
    });
    /* RE-POINTED 11 Oct 2026 (the Board as drawn): Today's insights is its own card under Copilot's work */
    /* RE-POINTED 15 Oct 2026: the owner picked "Jambo's note" — Needs you is
       its own card, first under Your book, above Copilot's work */
    check('3 Your book leads, then Needs you, Copilot\'s work and Today\'s insights only',
      shape.cards[0] === shape.book && shape.cards.length <= 4
        && shape.cards.slice(1).every(t => t === shape.needs || t === shape.agents || t === shape.ins)
        && (shape.cards.indexOf(shape.needs) < 0 || shape.cards.indexOf(shape.needs) === 1),
      shape.cards.join(' · '));
    check('3 no tiles, no "Choose tiles" and no Map — the board took their place',
      shape.tiles === 0 && !shape.choose && !shape.map, `${shape.tiles} tiles · choose ${shape.choose} · map ${shape.map}`);
    check('3 and Your book is the whole width of the board',
      shape.bookW > 600 && Math.abs(shape.bookW - shape.boardW) <= 1, `book ${shape.bookW} · board ${shape.boardW}`);
    check('3 the hero banner and the pipeline ring are gone',
      shape.banner === 0 && shape.ring === 0, `banner ${shape.banner} · ring ${shape.ring}`);

    /* 3b RETIRED 3 Oct 2026 with the Map whose height it measured. What it
       guarded — that nothing the reader needs was cut to make room — is asked
       of the board: six figures and three stages, all drawn. */
    const drawn = await page.evaluate(() => ({ figs: document.querySelectorAll('#hb-book .hb-fig').length,
      stages: document.querySelectorAll('#hb-book .hb-stagekey button').length }));
    /* RE-POINTED 11 Oct 2026 (owner: "only 5 cards", each person may swap them) */
    /* RE-POINTED (P-39, owner's pick 20 Nov 2026: never more than four figure cards; Value under contract not in the usual four) */
    /* RE-POINTED 2 Dec 2026 (owner: "Drafting · In review · Live · Ended", js/bookcount.js) */
    check('3b Your book draws its four figure cards and all four parts of the book',
      drawn.figs === 4 && drawn.stages === 4, JSON.stringify(drawn));

    /* ======= 3c. THE STAGES WEAR THE CONTRACTS LIST'S OWN COLOURS ========
       "The color code of the drafting, review and executed should match the
       color coding in the contracts list page." Measured on BOTH pages, the
       way a reader compares them: one contract is staged into each stage so
       all three draw, the board's bar and squares are read, then the Contracts
       page is opened and its stage dots read, stage by stage. */
    const mapTones = await page.evaluate(() => {
      const live = state.contracts.filter(c => !c.archived && c.status !== 'Declined');
      window.__s3c = live.slice(0, 3).map(c => ({ c, status: c.status }));
      ['Draft', 'Under Review', 'Signed'].forEach((st, i) => { if (live[i]) live[i].status = st; });
      renderDashboard();
      const bg = e => e ? getComputedStyle(e).backgroundColor : null;
      const out = {};
      /* RE-POINTED 2 Dec 2026: the bar's parts are the book's (drafting · review · live); each wears its status's dot */
      const PART = { 'Draft': 'drafting', 'Under Review': 'review', 'Signed': 'live' };
      for (const k of ['Draft', 'Under Review', 'Signed']) {
        const seg = document.querySelector(`#hb-book .hb-stagebar [data-hb-dig="st:${PART[k]}"]`);
        const leg = document.querySelector(`#hb-book .hb-stagekey [data-hb-dig="st:${PART[k]}"] i`);
        out[k] = { bar: bg(seg), square: bg(leg) };
      }
      return out;
    });
    await page.evaluate(() => (regPlaceSet({ show: 'list' }), setView('register')));
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the Contracts place opens on its Folders (the List pill is
       the way to the list); there the STAGE's tone is its Standing word (td.reg-standing, in its tone's --st-X-fg) — the row's
       mark now says whose move it is. The list's stage tone is read back as the tone's DOT (--st-X-dot), the shade the
       Board's bar and square paint, so "the colour the list gives it" is the same tone, compared on one shade */
    await page.waitForSelector('[data-ctf-show="list"]', { timeout: 8000 }).then(() => page.click('[data-ctf-show="list"]')).catch(() => {});
    await page.waitForSelector('#reg-tbody tr[data-row]', { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(600);
    const listTones = await page.evaluate(() => {
      const out = {};
      const res = (prop, v) => { const i = document.createElement('i'); i.style[prop] = 'var(' + v + ')'; document.body.appendChild(i); const c = getComputedStyle(i)[prop]; i.remove(); return c; };
      const TONES = ['gray', 'amber', 'green', 'steel', 'ruby', 'violet', 'blue', 'teal'];
      document.querySelectorAll('tr[data-row]').forEach(tr => {
        const c = state.contracts.find(x => x.id === tr.getAttribute('data-row'));
        const w = tr.querySelector('td.reg-standing');
        /* RE-POINTED (P-31, owner's pick 20 Nov 2026: Contracts the Legora + Stripe way): the Standing cell is a SOFT BADGE
           (.reg-badge.is-<tone>, its tone's pale ground and ink); the tone it names is read off the badge and compared on
           the tone's DOT, the shade the Board's bar and square paint */
        const bdg = w && w.querySelector('.reg-badge');
        const bt = bdg && (/(?:^|\s)is-([a-z]+)/.exec(bdg.className) || [])[1];
        if (c && bdg && bt && TONES.includes(bt) && !out[c.status]) out[c.status] = res('color', '--st-' + bt + '-dot');
        if (c && w && !bdg && !out[c.status]){ const ink = getComputedStyle(w).color; const t = TONES.find(x => res('color', '--st-' + x + '-fg') === ink);
          out[c.status] = t ? res('color', '--st-' + t + '-dot') : 'ink ' + ink; }
        const dot = !w && (tr.querySelector('.reg-id .ls-mark') || tr.querySelector('.reg-stg i'));
        if (c && dot && !out[c.status]) out[c.status] = dot.matches('.ls-mark') ? getComputedStyle(dot).color : getComputedStyle(dot).backgroundColor;
      });
      return out;
    });
    /* back to the Board by the rail's Home door: the place is Home's Document
       face, so a bare setView('dashboard') stays on it (step 7, 15 Oct 2026) */
    await page.evaluate(() => { (window.__s3c || []).forEach(({ c, status }) => { c.status = status; });
      delete window.__s3c; document.querySelector('#side-nav .nav-item[data-view="dashboard"]').click(); });
    await page.waitForTimeout(1000);
    const toneRows = ['Draft', 'Under Review', 'Signed'].map(k => ({ k, list: listTones[k] || null,
      bar: mapTones[k] && mapTones[k].bar, square: mapTones[k] && mapTones[k].square }));
    /* RE-POINTED 25 Nov 2026 (EACH STAGE ITS OWN COLOUR, owner: "drafting and in review are the same color"; f1230): the
       Board no longer borrows the list's three buckets — each stage wears its status's own dot (STATUS_META), so Drafting is
       grey, apart from In review's amber. Asked: bar = square = the status's own dot, three stages three colours */
    const ownDots = await page.evaluate(() => { const out = {}; const M = window.STATUS_META || {};
      ['Draft', 'Under Review', 'Signed'].forEach(k => { const i = document.createElement('i'); i.style.color = (M[k] && M[k].dot) || '';
        document.body.appendChild(i); out[k] = getComputedStyle(i).color; i.remove(); }); return out; });
    toneRows.forEach(r => { r.own = ownDots[r.k]; });
    check('3c each stage on Your book wears its own status colour — the bar and the square, three stages three colours',
      toneRows.every(r => r.own && r.bar === r.own && r.square === r.own) && new Set(toneRows.map(r => r.bar)).size === 3,
      toneRows.map(r => `${r.k}: own ${r.own} · list ${r.list} · bar ${r.bar} · square ${r.square}`).join(' | '));

    /* ================= 4. THE FIGURES SIT ON ONE LINE ====================
       RE-POINTED IN PLACE 3 Oct 2026: the six figures of Your book. The
       picker's half stands: the phone's sheet still offers the readings. */
    /* RE-POINTED 18 Oct 2026 (round 17, "Then and now"): Your book is a
       table, so the five numbers stand in ONE COLUMN, their right edges one */
    /* RE-POINTED (P-39, owner's pick 20 Nov 2026: never more than four figure cards; Value under contract not in the usual four) */
    /* the book is drawn as figure CARDS (.is-cards): the four stand in ONE ROW,
       their tops level, left to right, every one inside Your book's card */
    const row = await page.evaluate(() => {
      const book = document.getElementById('hb-book'), bb = book && book.getBoundingClientRect();
      const r = [...document.querySelectorAll('#hb-book .hb-fig')].map(e => e.getBoundingClientRect());
      return { n: r.length, cards: !!document.querySelector('#hb-book .hb-figs.is-cards'),
        tops: r.map(x => Math.round(x.top)), lefts: r.map(x => Math.round(x.left)),
        inside: !!bb && r.every(x => x.left >= bb.left - 1 && x.right <= bb.right + 1 && x.top >= bb.top - 1 && x.bottom <= bb.bottom + 1) };
    });
    check('4 the four figure cards stand in one row, equal tops, inside the card',
      row.n === 4 && row.cards && Math.max(...row.tops) - Math.min(...row.tops) <= 1
        && row.lefts.every((x, i) => i === 0 || x > row.lefts[i - 1]) && row.inside, JSON.stringify(row));
    const offered = await page.evaluate(() => (window.kpiCatalogOrder ? kpiCatalogOrder() : []));
    const want = ['lifecycle', 'compliance', 'importq', 'coverage'];
    check('4 the phone\'s picker still offers the four Portfolio readings',
      want.every(id => offered.includes(id)),
      `missing ${want.filter(id => !offered.includes(id)).join(',') || 'none'}`);

    /* ================= 5. EVERY FIGURE IS A DOOR, AND A ZERO IS NOT ======
       RE-POINTED IN PLACE 3 Oct 2026 to Your book. The rule is unchanged: a
       figure with something behind it is a door, and a zero still draws — it
       is true — but refuses the press. */
    const doors = await page.evaluate(() => [...document.querySelectorAll('#hb-book .hb-fig-main, #hb-book .hb-stagekey button')].map(e => ({
      label: (e.textContent || '').replace(/\s+/g, ' ').trim(),
      zero: /^0\b|\b0$/.test((e.querySelector('.hb-fig-n, b') || {}).textContent || ''),
      refused: !!e.disabled, dest: e.getAttribute('data-hb-dig') || '' })));
    const liveD = doors.filter(d => !d.refused), deadD = doors.filter(d => d.refused);
    check('5 every figure with something behind it is a door',
      liveD.length > 0 && liveD.every(d => d.dest && !d.zero), `${liveD.length} live: ` + liveD.map(d => d.label).join(', '));
    check('5 a zero is refused and goes nowhere',
      deadD.every(d => !d.dest && d.zero) && doors.filter(d => d.zero).every(d => d.refused),
      `${deadD.length} refused: ` + deadD.map(d => d.label).join(', '));
    check('5 and nothing on Home is a drag handle any more',
      (await page.evaluate(() => document.querySelectorAll('#content [draggable="true"]').length)) === 0);

    /* ================= 6. THE NUMBER AND THE LIST MUST MATCH ============= */
    /* The whole rule in one press, on Your book: three contracts staged to end
       next month, "Ending in 90 days" says so, its dig-in lists them, and
       "Open these" opens a Contracts list exactly as long.
       RE-POINTED IN PLACE 3 Oct 2026 from the Map's month column. */
    const promised = await page.evaluate(() => {
      const day = (m, d) => { const t = new Date(); const x = new Date(t.getFullYear(), t.getMonth() + m, d);
        return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
      const live = state.contracts.filter(c => !c.archived && c.status !== 'Declined').slice(0, 3);
      window.__s6 = live.map(c => ({ c, had: Object.fromEntries(['status', 'parentId', 'expiry', 'metadata']
        .map(k => [k, Object.prototype.hasOwnProperty.call(c, k) ? { v: c[k] } : null])) }));
      live.forEach(c => { c.status = 'Signed'; c.parentId = null; c.expiry = day(1, 15);
        c.metadata = Object.assign({}, c.metadata, { expiryDate: c.expiry, noticePeriodDays: 30 }); });
      renderDashboard();
      const fig = document.querySelector('#hb-book .hb-fig-main[data-hb-dig="f:ending"]');
      if (!fig) return null;
      const n = hbBookData('all').figs.ending.n;
      fig.click();
      /* RE-POINTED 8 Nov 2026 (the owner: "when you press, you get a choice for two options"): a figure opens its small menu first; Open the list is where the press used to land */
      const list = document.querySelector('#hb-figmenu [data-hb-fm="list"]'); if (list) list.click();
      return { n, printed: Number(fig.querySelector('.hb-fig-n').textContent.replace(/\D/g, '')) };
    });
    await page.waitForTimeout(600);
    /* CHART FIRST (3 Oct 2026): the dig-in opens as a chart; the rows are on
       the List switch, which is where the reader counts them */
    /* RE-POINTED 11 Oct 2026 (the Board as drawn): the figure opens its list in
       the side list on the right; its foot's "Open these" opens the register */
    /* RE-POINTED 18 Oct 2026 (round 17 as drawn, "Then and now"): the
       figure opens the Contracts place itself, narrowed to exactly what it
       counts — no side list between them */
    const listed = await page.evaluate(() => ((regState().only || {}).ids || []).length);
    /* the door lands on Home's Contracts place (step 7); its List is where the rows are counted */
    await page.evaluate(() => { if (window.state && state.reg) state.reg.show = 'list'; if (typeof regRepaint === 'function') regRepaint(); });
    await page.waitForTimeout(1500);
    const landed = await page.evaluate(() => ({
      view: state.view, place: !!document.querySelector('[data-reg-home]'),
      rows: document.querySelectorAll('#reg-body tr[data-row], tr[data-row]').length,
    }));
    check('6 the figure, its dig-in and the list it opens all say the same number',
      !!promised && promised.n >= 3 && promised.printed === promised.n && listed === promised.n,
      `figure ${promised && promised.printed} · reading ${promised && promised.n} · dig-in ${listed}`);
    check('6 "Open these" opens the register, exactly as long',
      landed.view === 'dashboard' && landed.place && !!promised && landed.rows === promised.n,
      `${landed.view} · list shows ${landed.rows}`);
    await page.screenshot({ path: path.join(OUT, '02-door-landed.png') });
    await page.evaluate(() => {
      (window.__s6 || []).forEach(({ c, had }) => Object.entries(had).forEach(([k, w]) => {
        if (w) c[k] = w.v; else delete c[k];
      }));
      delete window.__s6;
      if (window.regState) regState().only = null;
    });

    /* ---- 6b. A STAGE DOOR, PRESSED AFTER THE NEGOTIATIONS PAGE ----
       The Negotiations list is the Contracts table on its own seat, with its
       own filters, and the seat stays set when the reader leaves. A stage door
       that reads the filters without putting the seat back writes the stage
       into the Negotiations seat's state and opens a Contracts list that never
       heard of it. RE-POINTED IN PLACE 3 Oct 2026: on the board a stage digs
       in, and its "Open these" is the door onto Contracts on that stage. */
    await page.evaluate(() => { if (window.regSetScope) regSetScope('negotiations');
      const R = regState(); R.stage = 'all'; document.querySelector('#side-nav .nav-item[data-view="dashboard"]').click(); });
    await page.waitForTimeout(900);
    const stageDoor = await page.evaluate(async () => {
      const b = document.querySelector('#hb-book .hb-stagekey [data-hb-dig^="st:"]');
      if (!b) return null;
      const k = b.getAttribute('data-hb-dig').split(':')[1];
      const want = hbBookData('all').stages.find(s => s.k === k).n;
      b.click();
      await new Promise(r => setTimeout(r, 400));
      const open = document.querySelector(`.hb-sheet [data-hb-stage="${k}"]`);
      if (!open) return { k, want, open: false };
      open.click();
      await new Promise(r => setTimeout(r, 900));
      return { k, want, view: state.view, place: !!document.querySelector('[data-reg-home]'), scope: window.regScope ? regScope() : null,
        stage: regState().stage, got: window.regFiltered ? regFiltered().length : -1 };
    });
    check('6b a stage door opens the Contracts seat on that stage, whatever page came before',
      !!stageDoor && stageDoor.view === 'dashboard' && stageDoor.place && !stageDoor.scope && stageDoor.stage === stageDoor.k,
      JSON.stringify(stageDoor));
    check('6b and the list holds exactly the number on the door',
      !!stageDoor && stageDoor.got === stageDoor.want,
      stageDoor ? `door said ${stageDoor.want} · list holds ${stageDoor.got}` : 'no stage door');
    await page.evaluate(() => { const R = regState(); R.stage = 'all'; });

    /* ================= 7. THE EMAIL WARNING MOVED TO THE BELL ============ */
    await page.evaluate(() => setView('dashboard'));
    await page.waitForTimeout(1200);
    const onPage = await page.locator('#email-setup-banner').count();
    check('7 the warning strip is off the page',
      onPage === 0, onPage ? 'still drawn' : 'gone');
    await page.click('#hdr-notify'); /* the panel button opens on the Guide (owner, 14 Nov 2026): the Alerts tab is pressed to read the alerts */ await page.evaluate(() => { const t = document.querySelector('#context-panel [data-pt-face="alerts"]'); if (t && window.state && state.panelOpen) t.click(); });
    await page.waitForTimeout(700);
    const inPanel = await page.evaluate(() => {
      const el = document.getElementById('context-panel');
      const txt = el ? el.innerText : '';
      /* It ranks LAST: every row above it is work with somebody's name on it,
         and this is a setting nobody is blocked on this minute. */
      /* RE-POINTED 23 Oct 2026 (the bell, the Legora way): the panel's rows are the one desk's; the mail warning stays its own row, last */
      /* RE-POINTED 16 Nov 2026 (#762): the bell is one list in the new look (.ndb, its rows .ndb-r) */
      /* RE-POINTED 28 Nov 2026 (the weekly walk is NEWS, drawn under its own head below every piece of work, like each
         news row): last among the WORK rows, which is what "nobody is blocked on it" ranks against */
      const rows = [...document.querySelectorAll('#context-panel .nd-pan .nd-r, #context-panel .ndb .ndb-r:not(.is-news)')].map(r => r.innerText);
      return { has: /email/i.test(txt), last: rows.length ? /email/i.test(rows[rows.length - 1]) : false,
        n: rows.length };
    });
    check('7 and it is an alert row instead',
      inPanel.has, inPanel.has ? `${inPanel.n} rows` : 'not in the panel');
    check('7 sorted under every piece of real work',
      inPanel.last, inPanel.last ? 'last' : 'not last');
    await page.screenshot({ path: path.join(OUT, '03-alerts.png') });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);

    /* ================= 8. THE ONE LOOK — NO DARK THEME ====================
       RE-POINTED 20 Oct 2026 (Chambers; owner: "Let's not implement the dark
       theme. Remove it from HaTi."). This section pressed #theme-btn and
       measured the one act at night; there is no night now. What stands: no
       theme button is drawn, the page never wears the dark class, and the one
       act is legible in the one look. */
    /* This page has been caught here before: the accent ramp has no dark
       answer, so anything reading it directly went dim at night. */
    /* RE-POINTED (the overnight work order, step 3, 15 Oct 2026): Home's head
       carries no "+ Draft new agreement" now — drafting is Jambo's — so the
       one filled act on Home is the drop area's "Choose a file" on the
       Document face's wall (step 4), wearing the same .hm-primary dress; its
       night ink and fill are measured there, and the Board is put back for
       section 9 */
    /* RE-POINTED 28 Oct 2026 (owner: the drop card "shows up as a pop up card"): its Choose a file is measured in the pop-up */
    await page.evaluate(() => { hbSetFace('paper'); if (typeof igPickAgain === 'function') igPickAgain(); if (typeof pdDropDoor === 'function') pdDropDoor(); });
    await page.waitForFunction(() => !!document.querySelector('#pd-drop [data-pd-drop-pick]'), null, { timeout: 6000 }).catch(() => {});
    const one = await page.evaluate(() => {
      const b = document.querySelector('#pd-drop [data-pd-drop-pick]'), c = b ? getComputedStyle(b) : null;
      return { theme: ['#theme-btn', '[data-brand-pick]', '#brand-navy', '#brand-green'].filter(s => !!document.querySelector(s)),
        dark: document.documentElement.classList.contains('dark'),
        act: !!c, bg: c ? c.backgroundColor : '', ink: c ? c.color : '',
        page: getComputedStyle(document.body).backgroundColor };
    });
    check('8 no theme button is drawn, and the page never wears the dark class',
      one.theme.length === 0 && !one.dark, JSON.stringify({ theme: one.theme, dark: one.dark }));
    check('8 the one act on the page is legible in the one look',
      one.act && ratio(one.ink, one.bg) >= 4.5, one.act ? `ink ${ratio(one.ink, one.bg)}:1` : 'no "Choose a file" drawn');
    /* REVERSED IN PLACE (21 Sep 2026): the act is FILLED now, so its edge is
       its fill and the claim is the fill against the page. */
    check('8 and its fill stands off the page',
      one.act && ratio(one.bg, one.page) >= 3, one.act ? `fill ${ratio(one.bg, one.page)}:1` : 'no "Choose a file" drawn');
    await page.screenshot({ path: path.join(OUT, '04-one-look.png') });
    await page.evaluate(() => { try { closeModal(); } catch (_){} });
    await page.evaluate(() => hbSetFace('board'));
    await page.waitForTimeout(600);

    /* ================= 9. THE BOARD NEVER SCROLLS SIDEWAYS ==============
       RE-POINTED IN PLACE 3 Oct 2026 from the Map's body to the board: what
       it has to prove is unchanged — nothing ever scrolls the page sideways,
       and Your book keeps all six figures in reach at every width. */
    for (const w of [1280, 1100, 900]) {
      await page.setViewportSize({ width: w, height: 860 });
      await page.waitForTimeout(700);
      const r = await page.evaluate(() => {
        const board = document.getElementById('hb-board'), br = board.getBoundingClientRect();
        const figs = [...document.querySelectorAll('#hb-book .hb-fig')];
        return { sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth || board.scrollWidth > board.clientWidth + 1,
          inside: figs.length === 4 /* RE-POINTED (P-39, owner's pick 20 Nov 2026: never more than four figure cards; Value under contract not in the usual four) */ && figs.every(f => { const x = f.getBoundingClientRect(); return x.left >= br.left - 1 && x.right <= br.right + 1; }) };
      });
      check(`9 ${w}: the board fits and the page never scrolls sideways`, !r.sideways && r.inside, JSON.stringify(r));
    }
    await page.setViewportSize({ width: 1440, height: 900 });

    /* ============ 10. NOTHING ON YOUR BOOK IS CUT OFF ====================
       RE-POINTED IN PLACE 3 Oct 2026 from the Map. None of the figures or the
       stage key has its content cut off, at four real widths. */
    for (const w of [1280, 1366, 1440, 1920]) {
      await page.setViewportSize({ width: w, height: 860 });
      await page.waitForTimeout(600);
      const t = await page.evaluate(() => [...document.querySelectorAll('#hb-book .hb-fig-main, #hb-book .hb-stagekey button')].map(el => ({
        name: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30),
        clipped: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1,
      })));
      const clipped = t.filter(x => x.clipped).map(x => x.name);
      /* RE-POINTED 3 Dec 2026 (THE BOOK'S NUMBERS — ONE DEFINITION EACH, owner's pick 2 Dec 2026: "the bar Drafting · In
         review · Live · Ended adding up to the book"; HB_BOOK_STAGES): the stage key has FOUR stages now, so four cards +
         four stage keys = 8; what is measured — nothing clipped at four widths — is unchanged */
      check(`10 ${w}: nothing on Your book has its content cut off`, t.length === 8 && clipped.length === 0, // RE-POINTED 11 Oct 2026: five figures (owner) + the stage key
        /* RE-POINTED (P-39, owner's pick 20 Nov 2026: never more than four figure cards; Value under contract not in the usual four): four cards + the three stage keys = 7 */
        clipped.length ? 'clipped: ' + clipped.join(', ') : `${t.length} figures clear`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });

    /* ============ 11–12. THE DESK AND THE DECISIONS CARD LEFT HOME ==========
       RETIRED 28 Sep 2026 (Young: "lets add just this part to the home page
       and discard the current 2 cards"). What stood here drove the overnight
       desk (three kinds, Discard, the cap, the one-door eviction) and Needs
       your decision (two rows, See all, the empty line, the owner question) as
       pixels on Home. Both cards are gone; the desk's rows are on Copilot's
       work (agents-page-verify drives them) and the checklist keeps the five
       decision kinds (inspector-checklist-verify). The new card is driven by
       home-prepared-by-copilot-verify. What is asked here is that neither old
       card is painted, whatever the seeded book holds. */
    const gone = await page.evaluate(() => ({
      desk: !!document.getElementById('hm-desk-rows'), dd: !!document.getElementById('hm-dd-rows'),
      seeAll: !!document.querySelector('[data-hm-go="needsyou"]'),
      heads: [...document.querySelectorAll('.hm-sec h2')].map(h => h.textContent.trim()) }));
    check('11 neither Prepared for you nor Needs your decision is painted on Home',
      !gone.desk && !gone.dd && !gone.seeAll && !gone.heads.some(t => /Prepared for you|Needs your decision/i.test(t)),
      JSON.stringify(gone));

    check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | ') || 'clean');
  } catch (e) {
    check('the run completed', false, e.message);
  } finally {
    await browser.close();
    await h.stop();
  }

  const passed = results.filter(r => r.pass).length;
  console.log(`\n${passed}/${results.length} passed`);
  console.log('screenshots → ' + path.relative(process.cwd(), OUT));
  process.exit(passed === results.length ? 0 : 1);
})();
