/* Chromium verification: AN AMENDMENT'S BLANKS AND CLAUSES ON THE DOCUMENT TAB
   ============================================================
   Young, 8 Oct 2026, off MK-449 (Amendment No. 1 to a Mutual NDA): "when you
   are creating amendments … there is a field on the right panel that appears
   for you to fill in. That needs to happen for amendment process as well" and
   "this amendment was found to have 4 risks but they are not appearing on the
   side panel". Plus the Signing tab's long "Hand it over instead" sentence,
   which ran off both edges of a narrow panel.

   1  the fill panel draws on a new amendment with its ruled lines as boxes
   2  the date box is a date box, labelled with the paper's own words
   3  filling it writes the date INTO the wording, and the paper shows it
   4  the side panel's clause list reads the amendment's paragraphs
   5  a risk quoting an item's wording lands on that item in the side panel
   6  once a change is filed the panel stands down (Negotiate owns it)
   7  a standards check on an amendment says "missing" nowhere
   8  the "Hand it over" sentence wraps inside a narrow panel

   Run: node test/chromium/amendment-blanks-and-clauses-verify.js */
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};
const waitFor = async (page, fn, arg, ms = 8000) => {
  const end = Date.now() + ms;
  for (;;) {
    let v = null; try { v = await page.evaluate(fn, arg); } catch (_) { v = null; }
    if (v) return v;
    if (Date.now() > end) return v;
    await page.waitForTimeout(120);
  }
};

(async () => {
  const h = await startHati();
  await seedWorkspace(h, { approvalRules: [] });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  try {
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);
    await page.fill('#li-email', 'admin@example.co.ke');
    await page.fill('#li-pass', 'adminpassword1');
    await page.click('#li-go');
    await page.waitForTimeout(2400);
    await waitFor(page, () => !!(window.state && state.contracts && state.contracts.length));

    /* A signed parent, and an amendment written with one change item. */
    const aid = await page.evaluate(() => {
      const parent = state.contracts.find(x => x.status === 'Signed' && !x.parentId) || state.contracts[0];
      const r = createAmendment(parent, { relation: 'amendment', items: [
        { clauseLabel: '4. Term', clauseNumber: '4', op: 'replace', signed: 'two years', amended: 'The term is extended to five years from the Effective Date.' }] });
      return r.contract ? r.contract.id : null;
    });
    check('0  an amendment was made', !!aid, aid);
    /* RE-POINTED 11 Oct 2026: the contract room's Document tab is gone (owner);
       the fill panel is Home's Document, Overview tab (#tplform-section), beside Home's
       paper (#doc-canvas). */
    /* RE-POINTED 12 Oct 2026: the fill panel is the room's Details tab (owner). */
    /* RE-POINTED 14 Oct 2026 (the one-page Home plan, stage 5): the room's
       Details tab is gone; the fill panel is Jambo's Fill in face (#pd-fill)
       beside Home's paper (#ig-canvas) — the door roomGoTab(c,'details') opens. */
    /* RE-POINTED 20 Oct 2026 (the Legora way): the fill panel is the Dossier's
       Still owed grid (#pd-og) beside Home's paper — the same door opens it */
    /* RE-POINTED 28 Nov 2026 (owner: "keep the page, but only for the deal details … Remove the paper blanks from it. Every
       blank in the wording is then filled only on the paper"): the amendment's ruled lines are no rows of the form; they
       are filled by Fill in on the paper (pdFillGo → pd2FillStart): each line a box on the paper, each a row of the walk in
       the panel, saved through the same one writer (contractBlankSet → ownBlankSet) */
    await waitFor(page, id => { if (document.getElementById('cd-page') && window.closeModal) closeModal();
      if (!document.querySelector('#ig-canvas span.hati-field[data-field-key^="own_"]') && !window._amAsked){ window._amAsked = true; pdOpenOnHome(id, 'copilot'); }
      return !!document.querySelector('#ig-canvas span.hati-field[data-field-key^="own_"]'); }, aid, 10000);
    const marked = await page.evaluate(() => document.querySelectorAll('#ig-canvas span.hati-field[data-field-key^="own_"]').length);
    await page.evaluate(id => pdFillGo(id), aid);
    const p1 = await waitFor(page, id => {
      if (!pd2FillOn(id)) return null;
      const boxes = [...document.querySelectorAll('#ig-canvas :is(input, select)[data-pd2-bl^="own_"]')];
      const keys = [...new Set(boxes.map(b => b.getAttribute('data-pd2-bl')))];
      const rows = [...document.querySelectorAll('#ig-dock .pd2-fp[data-pd2-fp-row^="own_"]')];
      return boxes.length && rows.length ? { n: boxes.length, keys, types: boxes.map(b => b.type), dates: boxes.map(b => b.classList.contains('is-date')), labels: boxes.map(b => b.getAttribute('aria-label') || ''),
        rows: rows.map(r => r.getAttribute('data-pd2-fp-row')), form: document.querySelectorAll('#pd-og [data-blankf]').length } : null;
    }, aid);
    check('1  the fill panel draws with the ruled lines as boxes', p1 && p1.n >= 1 && JSON.stringify(p1.rows) === JSON.stringify(p1.keys) && p1.form === 0, JSON.stringify(p1));
    /* RE-POINTED 3 Dec 2026 (MK-520, owner 2 Dec 2026: "a typed date saved as 202703-01-dd"): a date on the paper is typed
       as words in a TEXT box wearing the date face (.is-date, read on Save by the one date reader, tplDateRead) — the
       browser's own date box mangled a typed date, so it is no longer drawn (pd2FillPaint). Still the date's own box,
       still named by the paper. */
    check('2  the date box is a date box named by the paper ("Made on")',
      p1 && p1.keys[0] === 'own_1' && p1.types[0] === 'text' && p1.dates[0] === true && /^Made on$/.test(p1.labels[0] || ''), p1 && (p1.keys[0] + ' / ' + p1.types[0] + (p1.dates[0] ? ' .is-date' : '') + ' / ' + p1.labels[0]));
    check('2b the paper marks the same blanks', p1 && marked === p1.n, `${marked} marked`);

    /* Fill the date in its box on the paper, and Save it through Fill in's own Exit question. */
    if (p1) await page.fill('#ig-canvas input[data-pd2-bl="own_1"]', '2026-10-08').catch(() => {});
    if (p1) await page.click('[data-pd2-fill-exit]').catch(() => {});
    if (await waitFor(page, () => !!document.querySelector('#modal-root [data-pd2-fl-save]'), null, 4000)) await page.click('#modal-root [data-pd2-fl-save]');
    await waitFor(page, id => { const c = getContract(id); const paper = document.querySelector('#ig-canvas span[data-field-key="own_1"]');
      return !pd2FillOn(id) && /8 October 2026/.test(c.redlineText || '') && paper && paper.textContent === '8 October 2026'; }, aid, 8000);
    const p3 = await page.evaluate(id => {
      const c = getContract(id);
      const paper = document.querySelector('#ig-canvas span[data-field-key="own_1"]');
      return { stored: /made on <span class="hati-field-done" data-field-key="own_1">8 October 2026<\/span>/.test(c.redlineText),
        paper: paper ? paper.textContent : null,
        /* the light on the field being worked (is-fieldlit, contractFieldLight: one at a time, follows the box in hand) is a
           pointing state, not what was written; the word's own class is what is pinned */
        cls: paper ? [...paper.classList].filter(k => k !== 'is-fieldlit').join(' ') : null,
        filling: pd2FillOn(id) };
    }, aid);
    check('3  the date is written INTO the wording and shown on the paper',
      p3.stored && p3.paper === '8 October 2026' && p3.cls === 'hati-field-done' && !p3.filling, JSON.stringify(p3));
    /* It survives a repaint of the sheet (the stored wording is the truth). */
    await page.evaluate(() => igPaperRefresh());
    const p3b = await page.evaluate(() => {
      const paper = document.querySelector('#ig-canvas span[data-field-key="own_1"]');
      /* answered, the row leaves the grid once it is drawn again: the answer is its Key terms line's */
      const box = document.querySelector('#pd-og [data-blankf="own_1"]');
      /* RE-POINTED 21 Oct 2026 (THE MIDDLE): Key terms' line is read off the table it draws in the middle (pdKtRowsHtml) */
      const c = pdContract(), t = document.createElement('tbody'); t.innerHTML = c ? pdKtRowsHtml(c, pdKtFacts(c)) : '';
      const kt = t.querySelector('tr[data-pd-og-row="own_1"] .pd-kt-v');
      return { paper: paper ? paper.textContent : null, box: box ? box.value : (kt ? kt.textContent.trim() : null) };
    });
    check('3b after a repaint the paper and the panel still hold it', p3b.paper === '8 October 2026' && /2026-10-08|8 October 2026/.test(p3b.box || ''), JSON.stringify(p3b));

    /* The clause list beside the paper. */
    /* the clause list is Home's Clauses tab now (11 Oct 2026) */
    await page.evaluate(id => pdOpenOnHome(id, 'doc'), aid);
    await waitFor(page, () => !!document.querySelector('#pd-thread, #doc-thread'));
    const p4 = await waitFor(page, id => {
      const rows = docXrayRows(getContract(id)).map(x => docXrayLabel(x));
      return rows.length ? rows : null;
    }, aid);
    check('4  the side panel reads the amendment\'s paragraphs as its parts',
      p4 && p4.length >= 4 && p4.some(l => /^1\.\s*Term/.test(l)), JSON.stringify(p4));

    /* A risk quoting the item's words lands on that item. */
    const p5 = await page.evaluate(id => {
      const c = getContract(id);
      c.brief = c.brief || {};
      const watch = [{ say: 'Five years is long for an NDA', quote: 'extended to five years from the Effective Date', grade: 'red' }];
      const rows = docXrayRows(c);
      const item = rows.find(x => x.cite === '1');
      const hit = item ? docXrayPlace(docXrayRowText(item.row), watch[0].quote) : false;
      return { item: !!item, hit: !!hit };
    }, aid);
    check('5  a quote from the item\'s wording places on the item', p5.item && p5.hit, JSON.stringify(p5));

    /* 7 — the standards rule. */
    const p7b = await page.evaluate(id => {
      const c = getContract(id);
      /* The rule-based check (no model on this stage), through the same
         stamp rule every stored check takes. */
      if (typeof pbInParentVerdicts !== 'function') return { absent: 'pbInParentVerdicts' };
      const r = pbInParentVerdicts(c, playbookReviewHeuristic(c, playbookText(c)));
      return r && r.verdicts ? { missing: r.verdicts.filter(v => v.status === 'missing').length,
        inParent: r.verdicts.filter(v => v.inParent).length, words: r.verdicts.filter(v => v.inParent).map(v => pbVerdictWords(v))[0] || '' } : r;
    }, aid);
    check('7  a standards check on an amendment says "missing" nowhere',
      p7b && p7b.missing === 0 && p7b.inParent > 0 && /agreement this amends/.test(p7b.words), JSON.stringify(p7b));

    /* 6 — once a change is filed the panel stands down. */
    const p6 = await page.evaluate(id => {
      const c = getContract(id);
      if (typeof ownBlanksLive !== 'function') return { absent: 'ownBlanksLive' };
      c.changes = [{ id: 'CHG-001', status: 'pending' }];
      const live = ownBlanksLive(c);
      c.changes = [];
      return { live };
    }, aid);
    check('6  with a change on the table the panel stands down', p6.live === false, JSON.stringify(p6));

    /* 8 — the long sentence wraps inside the Signing tab's panel, measured
       where the reader sees it: on a narrow window, on a contract still open
       for signing.
       RE-POINTED (the gaps, round 10 "The road", pass 2, 18 Oct 2026): the
       drawing's Before you sign ends on the last stop, so the hand-over line
       under the Sign button left the face; its one door is now the Menu tab's
       row "Hand it over to sign their way" (#ws-m-their-way, roomActsRowsHtml) — the same
       press. The check measures that row where the reader sees it now: inside
       Jambo's panel, its words whole, and the face no longer draws the line. */
    await page.setViewportSize({ width: 1100, height: 900 });
    const id8 = await page.evaluate(() => { const c = state.contracts.find(x => x.status !== 'Signed' && !x.parentId);
      openWorkspace(c.id, { room: true }); roomGoTab(c, 'sign'); return c.id; });
    const face8 = await waitFor(page, () => {
      const f = document.getElementById('pd-signface'); if (!f) return null;
      const b = f.querySelector('#sign-paper');
      return { line: !!(b && b.getBoundingClientRect().width > 0) };
    });
    /* RE-POINTED 20 Oct 2026 (owner picked "The Dossier"): the Menu tab's rows stand in the dossier's All acts fold */
    await page.evaluate(id => { if (window.pdSignClose) try { pdSignClose(); } catch (_){} pdOpenOnHome(id, 'copilot'); }, id8);
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): every act is pressed from the paper line's More
       (#ig-actions → pdActsToggle → #pd-acts-pop, "More, halved"; the Dossier's All acts fold is kept closed and
       unseen). The row is measured where the reader sees it now: in the More card, its words whole, inside the card. */
    await waitFor(page, () => !!document.getElementById('ig-actions'));
    await page.evaluate(id => { if (window.pdActsPopClose) pdActsPopClose(); pdActsToggle(id, document.getElementById('ig-actions')); }, id8);
    const p8 = await waitFor(page, () => {
      const pop = document.getElementById('pd-acts-pop'); if (!pop) return null;
      const b = Array.from(pop.querySelectorAll('[data-pd-acts-go="#ws-m-their-way"]')).find(x => x.getBoundingClientRect().width > 0);
      if (!b) return null;
      const r = b.getBoundingClientRect(), p = pop.getBoundingClientRect();
      return { sw: b.scrollWidth, cw: b.clientWidth, inside: r.left >= p.left - 1 && r.right <= p.right + 1 && r.right <= window.innerWidth, t: b.textContent.trim() };
    });
    await page.evaluate(() => { if (window.pdActsPopClose) pdActsPopClose(); });
    check('8  "Hand it over to sign their way" sits whole inside the paper\'s More card, and the face no longer draws the line',
      face8 && !face8.line && p8 && p8.sw <= p8.cw + 1 && p8.inside, JSON.stringify({ face8, p8 }));

    await page.screenshot({ path: process.env.SHOT || '/tmp/amend-blanks.png' });
    check('9  no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) {
    check('the run finished', false, e && e.stack);
  } finally {
    await browser.close();
    await h.stop();
  }
  const bad = results.filter(r => !r.pass);
  console.log(`\n${results.length - bad.length}/${results.length} passed`);
  process.exit(bad.length ? 1 : 0);
})();
