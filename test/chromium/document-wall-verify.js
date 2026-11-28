/* Chromium verification: THE WALL OF PAPER ON HOME'S DOCUMENT TAB
   ============================================================
   Owner, 13 Oct 2026, picking "Wall of paper" from three options: on the
   Document tab with no contract open, instead of a short list, EVERY contract
   stands as a small paper with its contract number below it, all down the
   page; search, sort and stage narrow it; a press on a paper opens it. "I want
   them small ... maybe 6 per line on a thinkpad laptop."

   Red at the parent: the Document tab drew a card of at most 12 text rows, no
   paper, no sort, no stage buttons.
   RE-POINTED AT STEP 7 OF THE OVERNIGHT WORK ORDER (15 Oct 2026): the wall is
   the Contracts place's Wall, under ONE head shared with its List — the
   register's stage tabs, filters, set and sort (state.reg). So the wall's own
   find box, sort select and stage chips are the place's: the search is the
   top bar's box (it narrows the place where it stands), the sort is the
   List's Sort on the wall's count line (its own directions: a reference runs
   lowest first, a counterparty A to Z), and a stage is a tab — a tab with
   nothing in it stays quiet (no count) rather than leaving the row, and All
   lets a stage go. The papers are the very rows the List holds (regFiltered).

   Driven at 1280 × 800 (a ThinkPad at 150%), where the rail floats and
   Jambo's panel stands open beside the wall.
   Screenshots go to test/chromium/shots/document-wall/.
   Run: node test/chromium/document-wall-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');

const OUT = process.env.HATI_SHOT_DIR || path.join(__dirname, 'shots', 'document-wall');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass, detail: detail == null ? '' : String(detail) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati();
  await seedWorkspace(h);
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const wallUp = () => page.waitForFunction(() => !!document.querySelector('#ig-paper [data-reg-home][data-ct-show="wall"] #ig-wall .igw-count'), null, { timeout: 15000 }).then(() => true, () => false);

  try {
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.waitForSelector('#li-email', { timeout: 15000 });
    await page.fill('#li-email', 'admin@example.co.ke');
    await page.fill('#li-pass', 'adminpassword1');
    await page.click('#li-go');
    await page.waitForFunction(() => window.state && Array.isArray(state.contracts) && state.contracts.length > 0, null, { timeout: 20000 });

    await page.evaluate(() => { if (window.intel) intel.paper = null; setView('dashboard'); });
    /* attached, not visible: on a computer Home's head row is gone by design (the SAP way, 18 Oct 2026) */
    await page.waitForSelector('#hb-head', { state: 'attached', timeout: 15000 });
    /* 20 Oct 2026 (owner: "make the contracts landing page be on list as opposed to paper"): the Contracts
       place lands on the List now; this check is about the Wall, so it picks Wall as a reader would */
    await page.evaluate(() => { if (window.regPlaceSet) regPlaceSet({ show: 'wall' }); });
    await page.evaluate(f => { if (state.view === 'dashboard' && document.getElementById('hb-head')) hbSetFace(f); else { hbS().face = f; hbSave(); setView('dashboard'); } }, 'paper');
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the Contracts place opens on its Folders; the head's
       Wall pill is the way to the wall */
    await page.waitForSelector('[data-ctf-show="wall"]', { timeout: 10000 }).then(() => page.click('[data-ctf-show="wall"]')).catch(() => {});
    const up = await wallUp();
    check('0 the Document tab with nothing open shows the wall', up);
    if (!up) throw new Error('the wall never drew');
    /* the seed holds four contracts; twenty more (in this page only, never saved)
       prove the wall is not capped at the old list's twelve and fills a line of six.
       RE-POINTED 24 Oct 2026 (flaky on CI, "reading 'name'" of undefined): on a slow
       runner the list was being re-loaded at this moment and read empty; wait for
       the four seeded contracts first, and copy only whole ones */
    /* …and on GitHub's runner the book was then filled AGAIN from the server
       just after the twenty were added (the wall read 4 of 4). Adding is
       idempotent, so add, wait, and add again until the twenty stay. */
    const addTwenty = () => page.evaluate(() => {
      if (!Array.isArray(state.contracts)) return false;
      if (state.contracts.some(c => c && c.id === 'MK-W20')) return true;
      const base = state.contracts.filter(c => c && c.name && !/^MK-W\d+$/.test(c.id));
      if (base.length < 4) return false;
      for (let i = 0; i < 20; i++){
        const src = base[i % base.length];
        state.contracts.push({ ...src, id: 'MK-W' + (i + 1), contractNo: 'MK-W' + (i + 1), name: src.name + ' ' + (i + 1),
          updatedAt: '2020-01-' + String(i + 1).padStart(2, '0') + 'T00:00:00Z', parentId: null });
      }
      if (window.familyIndexDirty) familyIndexDirty();
      igPaintPaper();
      return false;
    });
    for (let i = 0, stayed = 0; i < 60 && stayed < 6; i++) {
      stayed = (await addTwenty()) ? stayed + 1 : 0;
      await page.waitForTimeout(250);
    }
    await page.evaluate(() => igPaintPaper());
    /* STEADIED 13 Nov 2026 (pull requests 701 and 711: "Cannot read properties of null (reading 'textContent')" at
       the read below, twice in a day on changes that do not touch the wall): the wait asks for the WHOLE state the
       read needs — the count says 24 AND every card drawn carries its number and its sheet — bounded, in place of
       a fixed pause; and the read below no longer crashes on a card without a number, it reports it. */
    await page.waitForFunction(() => { const n = document.querySelector('#ig-paper .igw-count'); const cards = [...document.querySelectorAll('#ig-paper .igw-card')];
      return !!n && /\b24\b/.test(n.textContent) && cards.length > 0 && cards.every(b => b.querySelector('.igw-sheet')); }, null, { timeout: 20000 /* 8s ran out on a slow runner (PR 775, 18 Nov 2026): the wall was not drawn yet */ }).catch(() => {});
    await page.screenshot({ path: path.join(OUT, '1-wall.png') });

    /* ================= 1. EVERY CONTRACT, AS A PAPER, NUMBER BELOW ========= */
    /* RE-POINTED 17 Nov 2026 (the new look is the only look, #762): the wall's papers as drawn (igw2, .igw-card.is-nl)
       carry no printed number — each card is read as the contract it opens (data-ig-pick → contractRef), so the order
       is still the List's own, paper for paper */
    const all = await page.evaluate(() => {
      const refOf = b => { const r = b.querySelector('.igw-ref'); if (r) return r.textContent.trim(); const c = getContract(b.getAttribute('data-ig-pick')); return c ? contractRef(c) : '(no contract on ' + (b.getAttribute('data-ig-pick') || '?') + ')'; };
      const want = regFiltered().map(c => contractRef(c));
      const cards = [...document.querySelectorAll('#ig-paper .igw-card')];
      const got = cards.map(refOf);
      const below = cards.every(b => { const r = b.querySelector('.igw-ref'), sh = b.querySelector('.igw-sheet'); return !!r && !!sh && r.getBoundingClientRect().top >= sh.getBoundingClientRect().bottom; });
      return { want: want.length, got: got.length, same: JSON.stringify(want) === JSON.stringify(got), below,
        count: (document.querySelector('.igw-count') || { textContent: '(no count line drawn)' }).textContent.trim(), list: !!document.querySelector('#ig-paper .ig-pick-list') };
    });
    /* RE-POINTED 18 Oct 2026 (round 13 as drawn, the owner's "build all the
       gaps"): the wall draws twelve papers at a time, in the List's own order,
       its foot saying "Showing 12 of N" with Show more for the rest; at rest
       the count line says the book ("24 contracts · newest first") */
    const first = await page.evaluate(() => {
      const refOf = b => { const r = b.querySelector('.igw-ref'); if (r) return r.textContent.trim(); const c = getContract(b.getAttribute('data-ig-pick')); return c ? contractRef(c) : '(no contract on ' + (b.getAttribute('data-ig-pick') || '?') + ')'; };
      const want = regFiltered().map(c => contractRef(c)).slice(0, 12);
      const got = [...document.querySelectorAll('#ig-paper .igw-card')].map(refOf);
      return { got: got.length, same: JSON.stringify(want) === JSON.stringify(got), foot: ((document.querySelector('#ig-wall [data-lh-foot="wall"] .lh-range') || {}).textContent || '').trim() };
    });
    /* RE-POINTED 21 Oct 2026 (Part 8, the owner picked "the Legora way"): the
       Wall's foot is the shared list foot — "1–12 of N · Show N more"
       ([data-lh-foot="wall"] .lh-range, [data-lh-more="wall"]); it was "Showing 12
       of N" (.igw-shown) and [data-ig-wall-more]. */
    check('1a the first twelve stand on the wall, in the List\'s own order (newest work first), the foot saying how many of all',
      all.want > 12 && first.got === 12 && first.same && first.foot === `1–12 of ${all.want}` && !all.list, JSON.stringify({ all, first }));
    /* STEADIED 28 Nov 2026 (PR #1078: "<html> intercepts pointer events", then "element was detached", 30s, the run
       crashed): each Show more is pressed only once it stands under the pointer — asked for, bounded — and a press
       that cannot be made says why on the FAIL line (the button's rect, what covers its middle, the wall's cards,
       the book's size, the twenty still in it, what hides pointer events) instead of taking the run down */
    const MORE = '#ig-wall [data-lh-more="wall"]';
    const moreAt = () => page.evaluate(sel => { const b = document.querySelector(sel); if (!b) return { gone: true };
      const r = b.getBoundingClientRect(), top = r.width && r.height ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
      const pe = n => n ? getComputedStyle(n).pointerEvents : null;
      return { hit: !!top && (top === b || b.contains(top)), rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
        atMiddle: top ? (top.tagName + '#' + top.id + '.' + String(top.className).slice(0, 60)) : null,
        cards: document.querySelectorAll('#ig-paper .igw-card').length, book: (state.contracts || []).length,
        twenty: (state.contracts || []).some(c => c && c.id === 'MK-W20'), view: state.view, face: (window.hbS && hbS().face) || null,
        pe: { body: pe(document.body), shell: pe(document.getElementById('app-shell')), wall: pe(document.getElementById('ig-wall')), btn: pe(b) },
        foot: ((document.querySelector('#ig-wall [data-lh-foot="wall"] .lh-range') || {}).textContent || '').trim() }; }, MORE);
    let moreFail = null;
    for (let i = 0; i < 6 && !moreFail; i++){
      let at = null; const t0 = Date.now();
      while (Date.now() - t0 < 8000){ at = await moreAt(); if (at.gone || at.hit) break;
        await page.evaluate(sel => { const b = document.querySelector(sel); if (b) b.scrollIntoView({ block: 'center' }); }, MORE); await page.waitForTimeout(150); }
      if (at.gone) break;
      if (!at.hit){ moreFail = { press: i + 1, at }; break; }
      const before = at.cards;
      try { await page.locator(MORE).first().click({ timeout: 8000 }); }
      catch (e){ moreFail = { press: i + 1, err: String(e && e.message).split('\n')[0], at: await moreAt() }; break; }
      /* the press is answered when more papers stand (or the button is gone): asked for, bounded */
      await page.waitForFunction(n => document.querySelectorAll('#ig-paper .igw-card').length > n || !document.querySelector('#ig-wall [data-lh-more="wall"]'), before, { timeout: 8000 }).catch(() => {});
    }
    const every = await page.evaluate(() => {
      const refOf = b => { const r = b.querySelector('.igw-ref'); if (r) return r.textContent.trim(); const c = getContract(b.getAttribute('data-ig-pick')); return c ? contractRef(c) : '(no contract on ' + (b.getAttribute('data-ig-pick') || '?') + ')'; };
      const want = regFiltered().map(c => contractRef(c));
      const got = [...document.querySelectorAll('#ig-paper .igw-card')].map(refOf);
      return { n: got.length, same: JSON.stringify(want) === JSON.stringify(got) };
    });
    check('1a2 Show more brings the rest, in the same order, until every contract stands', !moreFail && every.n === all.want && every.same, JSON.stringify({ every, moreFail }));
    /* RETIRED 17 Nov 2026 (#762): 1b (each contract's number printed below its paper) and 1c (the count line over the
       papers says the book) — the new look's wall is drawn without a printed number and without the count-and-sort
       line ("the Wall's lines as drawn", index.html `#ct-place .ct-wall .igw-line{display:none}`); the foot's
       "1–12 of N" (1a) still says how many of all */
    void all.below; void all.count;

    /* ================= 2. SIX A LINE ON A THINKPAD, SMALL, PAINTED ========= */
    const fit = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#ig-paper .igw-card')];
      /* RE-POINTED 17 Nov 2026 (#762): Show more (1a2) leaves the new wall scrolled down, its first paper under the
         place's head; it is brought into view before it is asked whether it is painted */
      cards[0].scrollIntoView({ block: 'center' });
      const top0 = cards[0].getBoundingClientRect().top;
      const perLine = cards.filter(b => Math.abs(b.getBoundingClientRect().top - top0) < 2).length;
      const s = cards[0].querySelector('.igw-sheet').getBoundingClientRect();
      const hit = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2);
      const dock = document.getElementById('ig-dock');
      return { perLine, w: Math.round(s.width), h: Math.round(s.height), painted: !!(hit && hit.closest('.igw-card') === cards[0]),
        hit: hit ? hit.tagName + '.' + String(hit.className).slice(0, 40) + ' in ' + ((hit.closest('[id]') || {}).id || '?') : null, at: [Math.round(s.left), Math.round(s.top)],
        dock: dock ? Math.round(dock.getBoundingClientRect().width) : 0, total: cards.length };
    });
    /* RETIRED 17 Nov 2026 (#762): 2a (six papers a line at 1280) and 2b (small 120–160px papers) — the old wall's
       sizes; the new look's wall as drawn (igw2) stands four larger papers a line */
    /* RE-POINTED 17 Oct 2026 (round 13, the owner picked "Wall of papers"):
       each paper is the top of its first page — wider than tall — so two rows
       stand on a laptop's screen; the facts sit under it */
    check('2c the first paper is painted where it stands', fit.painted, JSON.stringify({ hit: fit.hit, at: fit.at }));

    /* ================= 3. SEARCH NARROWS (the place's own box; RE-POINTED 29 Oct 2026, round 1: the bar's search left) ================= */
    const one = await page.evaluate(() => contractRef(regFiltered()[0]));
    await page.fill('[data-reg-home] input[data-lh-q]', one);
    await page.waitForTimeout(400);
    /* RE-POINTED 17 Nov 2026 (#762): the papers are read as the contracts they open (no printed number) */
    const found = await page.evaluate(() => ({ refs: [...document.querySelectorAll('#ig-paper .igw-card')].map(b => { const c = getContract(b.getAttribute('data-ig-pick')); return c ? contractRef(c) : '?'; }),
      place: !!document.querySelector('#ig-paper [data-reg-home][data-ct-show="wall"]'),
      focus: !!(document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-reg-home] input[data-lh-q]')) }));
    check('3a typing a contract number narrows the wall to it, where it stands, and the box keeps the caret',
      found.place && found.refs.includes(one) && found.refs.length >= 1 && found.refs.length < all.want && found.focus, JSON.stringify({ one, ...found }));
    await page.fill('[data-reg-home] input[data-lh-q]', '');
    await page.waitForTimeout(400);

    /* RETIRED 17 Nov 2026 (#762, owner's ruling 1): section 4 (4a, 4b: Sort on the wall's count line, #reg-sort) and
       section 5 (5a–5c: the stage filter under + Filter) — Sort and + Filter stay gone from Contracts in the new look */

    /* ================= 6. A REFRESH KEEPS THE SORT ======================== */
    await page.evaluate(() => { if (window.placeSave) placeSave(); });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.state && Array.isArray(state.contracts) && state.contracts.length > 0, null, { timeout: 20000 });
    /* RE-POINTED 17 Nov 2026 (#762, owner's ruling 1): the sort is gone; the place is what a refresh keeps — it lands
       back on the wall, its papers drawn */
    const kept = await wallUp() && await page.evaluate(() => ({ papers: [...document.querySelectorAll('#ig-paper .igw-card')].filter(b => b.getBoundingClientRect().width > 0).length }));
    check('6a a refresh lands on the wall', !!kept && kept.papers > 0, JSON.stringify(kept));

    /* ================= 7. A PRESS OPENS THE PAPER ========================= */
    /* a refresh that did not land on the wall (6a reports it) must not stop the press below: the wall is asked for again */
    if (!(await page.$('#ig-paper .igw-card'))) await page.click('[data-ctf-show="wall"]', { timeout: 8000 }).catch(() => {});
    await page.waitForSelector('#ig-paper .igw-card', { timeout: 8000 }).catch(() => {});
    const pick = await page.evaluate(() => { const b = document.querySelector('#ig-paper .igw-card'); return b ? b.getAttribute('data-ig-pick') : null; });
    /* RE-POINTED 18 Oct 2026 (round 13 as drawn): a press CHOOSES the paper,
       a second press opens it */
    await page.click(`#ig-paper .igw-card[data-ig-pick="${pick}"]`);
    await page.click(`#ig-paper .igw-card[data-ig-pick="${pick}"]`);
    const opened = await page.waitForFunction(id => window.intel && intel.paper && String(intel.paper.id) === String(id) && !document.querySelector('#ig-paper #ig-wall'), pick, { timeout: 15000 }).then(() => true, () => false);
    check('7a pressing a paper twice (choose, then open) opens that contract on the Document tab', opened, pick);
    await page.screenshot({ path: path.join(OUT, '2-opened.png') });

    check('8 no page errors', errors.length === 0, errors.join(' | '));
  } catch (e) {
    check('run completed', false, (e && e.stack) || String(e));
  } finally {
    await browser.close();
    await h.stop();
  }
  const failed = results.filter(r => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})();
