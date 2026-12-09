/* Chromium verification: A DOOR FROM ANOTHER PAGE LANDS ON FRESH FILTERS.
   ======================================================================
   Young, 27 Sep 2026, over the Contracts page reading "Needs your decision ✕
   Stage Drafting": *"i was on the home page and clicked on the main graph to
   take me to contracts and look at the contracts in draft stage. Then i went
   back to home and clicked on the needs your decision and it took me back to
   the contracts page but i did not see all the contracts that need my decision
   because they were filtered still on draft then needs your decision ... When
   you have chosen a new filter from outside the page and you are landed to
   the results, the previous filters should not be there."*

   THIS FILE MAKES HIS PRESSES, IN HIS ORDER, ON THE REAL APP — the Map's stage
   bar, the rail's Home door, See all — and counts the rows that arrive. What
   only a browser can say: that the list holds exactly the number the door
   promised, that no chip is lit that the reader did not choose on this page,
   and that the shell bar's box does not go on saying "Raw" over a list it no
   longer narrows. f397 pins the model; the files name each other.

   A: the owner's journey — stage bar, Home, See all
   B: the reverse — a stream and a search left on the page, then the stage bar
   C: the shell search typed on Home lands fresh; typed on Contracts it narrows
      inside (a CONTROL)
   D: the phone's tile lands fresh
   Every check that a build without the fix could satisfy by accident is a
   named CONTROL; every press is guarded so a missing door is REPORTED.

   Screenshots go to $HATI_SHOT_DIR (or test/chromium/shots/fresh-filters/).
   Run: node test/chromium/fresh-filters-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace, fixtureContract, FOLDER_A, FOLDER_B } = require('../helpers');

const OUT = process.env.HATI_SHOT_DIR
  ? path.join(process.env.HATI_SHOT_DIR, 'fresh-filters')
  : path.join(__dirname, 'shots', 'fresh-filters');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass, detail: detail == null ? '' : String(detail) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};

/* The day, n days from now, as the record writes one. Renewal decisions are
   a claim about the calendar, so they are built off today and inside the
   ninety-day window by a margin no day of the year can cross. */
const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); const q = x => String(x).padStart(2, '0');
  return d.getFullYear() + '-' + q(d.getMonth() + 1) + '-' + q(d.getDate()); };

/* A book across every stage. Four signed agreements the reader OWNS come up
   for renewal inside the window — the owner's own "Needs your decision" rows —
   and none of them is a draft, so a stale Stage · Drafting hides every one. */
function book(){
  const owned = (id, name, cp, folder, days) => Object.assign(
    fixtureContract(id, name, cp, folder, 1000000, 'Signed'),
    { expiry: iso(days), owner: { name: 'Amina Otieno' },
      metadata: { value: 1000000, currency: 'KES', expiryDate: iso(days), noticePeriodDays: 30 } });
  return [
    fixtureContract('MK-D1', 'Draft Sugar Supply', 'Kalimo Sugar', FOLDER_A, 2000000, 'Draft'),
    fixtureContract('MK-D2', 'Draft Retail Listing', 'Carrevale Kenya', FOLDER_B, 3000000, 'Draft'),
    fixtureContract('MK-R1', 'Milk Collection', 'Nandi Dairy', FOLDER_A, 4000000, 'Under Review'),
    fixtureContract('MK-R2', 'Retail Supply — Coast', 'Navira Supermarkets', FOLDER_B, 5000000, 'Under Review'),
    owned('MK-S1', 'Raw Materials Supply', 'Juno Limited', FOLDER_A, 45),
    owned('MK-S2', 'Packaging Supply', 'Sanmora', FOLDER_A, 51),
    owned('MK-S3', 'Modern Trade Listing', 'Navira Supermarkets', FOLDER_B, 57),
    owned('MK-S4', 'Logistics Services', 'Mervik', FOLDER_B, 63),
  ];
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati();
  await seedWorkspace(h, { contracts: book() });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errors = [];

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' && !/favicon|404/i.test(m.text())) errors.push(m.text().slice(0, 140)); });
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.fill('#li-email', 'admin@example.co.ke');
    await page.fill('#li-pass', 'adminpassword1');
    await page.click('#li-go');
    await page.waitForTimeout(3000);
    /* STEP 7 (the overnight work order): the Contracts page is Home's Contracts
       place; every door lands there in the view last chosen, so the List is
       chosen once and the rows are read off it */
    await page.evaluate(() => regPlaceSet({ show: 'list' }));
    /* signing in lands on the Counter since 17 Oct 2026 (Round 1): the journey starts on the Board */
    await page.evaluate(() => hbOpenHome()); await page.waitForTimeout(1200);

    /* What the page says is on screen, read the way the reader reads it. */
    const onContracts = () => page.evaluate(() => {
      const R = window.regState ? regState() : {};
      return { view: document.querySelector('[data-reg-home]') ? 'contracts-place' : state.view,
        rows: [...document.querySelectorAll('tr[data-row]')].map(r => r.getAttribute('data-row')).sort(),
        /* RE-POINTED 9 Oct 2026: on Contracts the stage is a lit TAB, not a lit
           box; and 16 Oct 2026, back to the Stage box on the place; and 21 Oct
           2026 (Part 8, the owner picked "the Legora way"): a chosen filter is
           a CHIP in the list head, the stage's chip saying the stage */
        tab: (document.querySelector('[data-lh-seat="contracts"] [data-lh-chip="stage"] select[data-lh-f="stage"]') || {}).value || null,
        lit: [...document.querySelectorAll('[data-lh-seat="contracts"] [data-lh-chip]')].map(c => c.getAttribute('data-lh-chip')),
        only: (document.getElementById('reg-only-chip') || {}).textContent || '',
        stage: R.stage, type: R.type, query: R.query, onlyIds: R.only ? R.only.ids.slice().sort() : null,
        /* RE-POINTED 29 Oct 2026 (round 1): the list's own box (the bar's search left) */
        box: (document.querySelector('[data-lh-seat="contracts"] input[data-lh-q]') || {}).value };
    });
    const goHome = async () => {
      await page.evaluate(() => hbOpenHome());
      await page.waitForTimeout(1000);
    };

    /* ================ A. THE OWNER'S JOURNEY ============================== */
    const dd = await page.evaluate(() => {
      const list = window.hmDecisionItems ? hmDecisionItems() : [];
      const btn = document.querySelector('[data-hm-go="needsyou"]');
      return { ids: [...new Set(list.map(x => x.cid))].sort(),
        seeAll: !!btn, n: btn ? Number((/(\d+)/.exec(btn.textContent) || [])[1]) : null,
        draftDoor: !!document.querySelector('#hb-board .hb-stagekey [data-hb-dig="st:drafting"]') };
    });
    /* RE-POINTED 28 Sep 2026 (Young: "lets add just this part to the home
       page and discard the current 2 cards"): Home's decisions card and its
       See all are gone, so the stage asks only for the Map's door. */
    check('A0 the stage is set: a Drafting bar to press (control)', dd.draftDoor, JSON.stringify(dd));

    /* RE-POINTED 3 Oct 2026 (Young: Home is the board): a stage on Your book
       digs in first, and the dig-in's "Open these" is the door onto Contracts. */
    const openStage = async k => {
      await page.click(`#hb-board .hb-stagekey [data-hb-dig="st:${k}"]`).catch(() => {});
      /* RE-POINTED 11 Oct 2026 (the Board as drawn): the stage opens its list in the side list */
      await page.waitForSelector(`.hb-sheet [data-hb-stage="${k}"]`, { timeout: 5000 }).catch(() => {});
      await page.click(`.hb-sheet [data-hb-stage="${k}"]`).catch(() => {});
    };
    /* RE-POINTED 2 Dec 2026 (owner: the book's parts, js/bookcount.js): the stages are drafting · review · live · ended */
    if (dd.draftDoor) await openStage('drafting');
    await page.waitForTimeout(1100);
    const a1 = await onContracts();
    check('A1 the stage bar opens Contracts on Drafting (control — the first press works either way)',
      a1.view === 'contracts-place' && a1.stage === 'drafting' && a1.rows.join(',') === 'MK-D1,MK-D2',
      `${a1.view} · stage ${a1.stage} · ${a1.rows.join(', ')}`);
    await page.screenshot({ path: path.join(OUT, '01-drafting-from-the-map.png') });

    /* A2–A5 RETIRED 28 Sep 2026 with Home's See all (the decisions card left
       Home). The rule they drove — a door from another page lands on fresh
       filters — is still driven below by the Map's Signed bar (B1–B3) and the
       shell search (C). What stands in their place: the door is gone. */
    await goHome();
    const noSeeAll = await page.evaluate(() => !document.querySelector('[data-hm-go="needsyou"]'));
    check('A2 Home has no See all onto a named set any more', noSeeAll);
    /* the rail's Contracts is the fold's opener since its item went (step 7) */
    /* the left menu's place is the desk tabs' since 17 Oct 2026 (Round 2): the page is asked of Jambo's box */ await page.evaluate(() => { setView('counter'); ((t) => { const a = typeof jamboPageWordOf === 'function' && jamboPageWordOf(t); return a ? caGo(a) : caAskAnywhere(t, { all: true }); })('contracts'); }).catch(() => {});
    await page.waitForTimeout(900);

    /* ================ B. STALE PAGE FILTERS UNDER THE STAGE BAR ============ */
    /* What a reader leaves on the page: a stream picked from its chip, and a
       search typed into the shell bar while Contracts is on screen. */
    /* the stream picked under "+ Filter" (Part 8), its own change event.
       RE-POINTED 17 Nov 2026 (the new look is the only look, #762; owner's ruling: + Filter stays gone): Contracts opens on
       its Folders, and a stream is chosen by pressing its folder (data-ctf-folder → R.type, the list drawn) */
    await page.waitForSelector(`[data-ctf-folder="${FOLDER_A}"]`, { timeout: 8000 }).catch(() => {});
    await page.click(`[data-ctf-folder="${FOLDER_A}"]`).catch(() => {});
    await page.waitForTimeout(600);
    /* RE-POINTED (P-31, owner's pick 20 Nov 2026: Contracts the Legora + Stripe way): a folder's row on the landing's
       table CHOOSES on the first press (its panel sums it up) and opens on the second — pressed again while still chosen */
    if (await page.locator(`.ctf-ftable tr.is-sel[data-ctf-folder="${FOLDER_A}"]`).count()) {
      await page.click(`.ctf-ftable tr[data-ctf-folder="${FOLDER_A}"]`).catch(() => {});
      await page.waitForTimeout(600);
    }
    await page.waitForSelector('[data-lh-seat="contracts"] input[data-lh-q]', { timeout: 5000 }).catch(() => {});
    await page.fill('[data-lh-seat="contracts"] input[data-lh-q]', 'Raw');
    await page.waitForTimeout(700);
    const b0 = await onContracts();
    check('B0 typed on Contracts, the search narrows inside what is there — the stream stays (control)',
      b0.view === 'contracts-place' && b0.type === FOLDER_A && b0.query === 'Raw',
      `stream ${b0.type} · query "${b0.query}"`);

    await goHome();
    const signedN = await page.evaluate(() => { const s = (window.hbBookData ? hbBookData('all') : { stages: [] }).stages.find(x => x.k === 'live');
      return s ? s.n : null; });
    const hasSigned = await page.locator('#hb-board .hb-stagekey [data-hb-dig="st:live"]').count();
    if (hasSigned) await openStage('live');
    await page.waitForTimeout(1100);
    const b1 = await onContracts();
    await page.screenshot({ path: path.join(OUT, '03-signed-from-the-map.png') });
    check('B1 the stage bar lands on its whole stage — the number on the bar',
      b1.view === 'contracts-place' && b1.stage === 'live' && b1.rows.length === signedN,
      `bar said ${signedN} · list shows ${b1.rows.length} (${b1.rows.join(', ') || 'nothing'})`);
    check('B2 and the stream, the search and the named set left behind are gone',
      /* the Stage chip stands for the stage the door chose (Part 8); no other chip stands */
      b1.type === 'all' && b1.query === '' && b1.onlyIds === null && b1.lit.filter(l => l !== 'stage').length === 0 && b1.tab === 'live',
      `stream ${b1.type} · query "${b1.query}" · named set ${JSON.stringify(b1.onlyIds)} · lit ${JSON.stringify(b1.lit)} · tab ${b1.tab}`);
    check('B3 the list\'s box no longer says "Raw" over a list it does not narrow',
      b1.box === '', `box "${b1.box}"`);

    /* ================ C. (C1 RETIRED 29 Oct 2026, round 1 "The Legora way": the bar's search typed on Home left;
       Home's own box is Jambo's) ==================== */
    await goHome();
    /* RE-POINTED 17 Nov 2026 (#762; owner's ruling: + Filter stays gone): the stage is chosen by the Board's stage door,
       the one way a stage is picked in the new look (it lands on that stage's list) */
    if (hasSigned) await openStage('live');
    await page.waitForTimeout(900);
    await page.fill('[data-lh-seat="contracts"] input[data-lh-q]', 'Navi');
    await page.waitForTimeout(700);
    const c2 = await onContracts();
    check('C2 typed while Contracts is on screen, the search keeps the stage chosen there (control)',
      c2.stage === 'live' && c2.query === 'Navi' && c2.rows.join(',') === 'MK-S3',
      `stage ${c2.stage} · query "${c2.query}" · ${c2.rows.join(', ') || 'nothing'}`);

    /* ================ D. THE PHONE'S TILE ================================= */
    await page.evaluate(() => { const R = regState(); R.category = 'customer'; });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(800);
    await page.evaluate(() => { if (window.mGo) mGo('home'); });
    await page.waitForTimeout(900);
    const tile = await page.evaluate(() => {
      const pick = ['expiring90', 'approvals', 'avgcycle'].map(k => document.querySelector(`[data-m-kpi="${k}"]`)).find(Boolean);
      if (!pick) return null;
      const k = pick.getAttribute('data-m-kpi');
      pick.click();
      return k;
    });
    await page.waitForTimeout(900);
    const d1 = await page.evaluate(() => { const R = regState(); return { stage: R.stage, type: R.type, category: R.category, query: R.query, view: R.view }; });
    await page.screenshot({ path: path.join(OUT, '05-phone-tile.png') });
    /* RE-POINTED 24 Oct 2026 (Round 6, owner's yes): the phone's Home draws no metric tiles (its ask box is Jambo; the
       Portfolio row keeps the figures), so there is no tile to press and nothing it could leave behind */
    check('D1 the phone Home draws no tile, so nothing lands there with the desk\'s filters',
      tile === null && !(await page.evaluate(() => !!document.querySelector('.m-kpi-grid, [data-m-kpi]'))),
      `tile ${tile} · ${JSON.stringify(d1)}`);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(600);

    check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) {
    check('the run reached its end', false, String(e && e.stack || e).slice(0, 400));
  } finally {
    await browser.close();
    await h.stop();
  }
  const failed = results.filter(r => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  console.log(`screenshots → ${path.relative(process.cwd(), OUT)}`);
  process.exit(failed.length ? 1 : 0);
})();
