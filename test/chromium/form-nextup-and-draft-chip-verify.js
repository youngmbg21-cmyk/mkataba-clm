/* FORM-NEXTUP-AND-DRAFT-CHIP — three asks of the owner's, 20 Oct 2026:

     1  "only the value stream you have access to should be in the dropdown
        and on which side we are on, note that some contracts are not related
        to payment so we do not need to add the who pays who part": a member
        with one stream, drafting from a template filed in a stream they
        cannot open, is offered only their own stream, the box starting on
        "Choose a stream" (Create greyed); the side's answers name no payment
     2  "the highlighted buttons should be in the overview page and not
        hidden": the "Next up" cards stand on Overview under the paper's
        glance, a press doing the row's act; the Menu keeps its rows only
     3  "sometimes when i press on the draft new agreement it does not work":
        pressed again after the panel went back to its landing, the chip
        brings the Draft card up, every time (RE-POINTED 24 Oct 2026: the
        New agreement sheet itself — the card left with the one door)

   Run: node test/chromium/form-nextup-and-draft-chip-verify.js */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace, fixtureContract, FIXTURES, FOLDER_A } = require('../helpers');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const OUT = process.env.HATI_SHOT_DIR || '';
let failures = 0;
const check = (name, pass, detail) => {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
  if (!pass) failures++;
};
const shot = async (page, name) => { if (!OUT) return; try { await page.screenshot({ path: path.join(OUT, name + '.png') }); } catch (_) {} };

(async () => {
  const h = await startHati();
  const DRAFT = fixtureContract('MK-D1', 'Warehousing Draft', 'Max Burger', FOLDER_A, 7000000, 'Draft');
  await seedWorkspace(h, { contracts: FIXTURES.concat([DRAFT]), approvalRules: [] });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errors = [];
  try {
    const signIn = async (email, pass) => {
      const page = await (await browser.newContext({ viewport: { width: 1440, height: 780 } })).newPage();
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(h.base + '/', { waitUntil: 'networkidle' });
      await page.fill('#li-email', email); await page.fill('#li-pass', pass); await page.click('#li-go');
      await page.waitForFunction(() => window.state && state.contracts && state.contracts.length > 0, null, { timeout: 20000 });
      await page.waitForLoadState('networkidle');
      /* the app has landed on Home (its box drawn) before anything is opened */
      await page.waitForFunction(() => !!document.getElementById('igd-input') && typeof caDraftForm === 'function', null, { timeout: 20000 }).catch(() => {});
      return page;
    };
    const until = async (page, fn, arg, ms = 8000) => { let v; const t0 = Date.now();
      while (Date.now() - t0 < ms) { try { v = await page.evaluate(fn, arg); } catch (_) { v = null; } if (v) return v; await page.waitForTimeout(120); }
      return v; };

    console.log('\n1 · the new agreement form, for a member with one stream');
    let page = await signIn('restricted@example.co.ke', 'their-own-pass-9');
    const mine = await page.evaluate(() => visibleFolders().map(f => f.id));
    await page.evaluate(() => caDraftForm(null));
    const nda = await until(page, () => { const b = document.querySelector('#na-root [data-wz-tid="ND"]'); if (!b) return null; b.click(); return true; }, null, 10000);
    check('1a the NDA (filed under a stream they cannot open) can be picked', !!nda);
    const form = await until(page, () => {
      const sels = [...document.querySelectorAll('#na-root select')];
      const st = sels.find(s => s.querySelector('option[value="__new__"]'));
      /* RE-POINTED 22 Oct 2026 (round 3 of the first-timer rounds, owner picked "Who pays whom"): the side is three presses */
      const side = [...document.querySelectorAll('#na-root [data-pw-for] [data-pw-v]')];
      return st && side.length ? { streams: [...st.options].filter(o => o.value && o.value !== '__new__').map(o => o.value), at: st.value,
        side: side.map(o => o.textContent.trim()), picked: side.some(o => o.getAttribute('aria-checked') === 'true'),
        create: (document.getElementById('na-create') || {}).disabled, jb: !!document.getElementById('na-jb-why') } : null; }, null, 10000);
    check('1b the stream box offers only the streams they can open', !!form && form.streams.every(f => mine.includes(f)) && !form.streams.includes('corp'), form && JSON.stringify({ offered: form.streams, mine }));
    /* RE-POINTED 1 Dec 2026 (#1177, owner: "Jambo should already be highlighting or recommending which folder"; the
       one reading draftStreamFor, its fourth reason "the only one"): a member who may file in ONE stream starts on it,
       Jambo's badge and why beside it (#na-jb-why), and Create wakes; with more than one, none is chosen and Create
       stays grey until one is (as before) */
    check('1c … and starts on their only stream, said by Jambo (else on none, Create greyed until one is chosen)', !!form && (form.streams.length === 1 ? form.at === form.streams[0] : true)
      && (form.at ? (form.streams.includes(form.at) && form.jb && form.create === false) : form.create === true), form && JSON.stringify({ at: form.at, create: form.create, offered: form.streams, jb: form.jb }));
    /* RE-POINTED 22 Oct 2026: the owner's picked words say who pays whom (round 3 of the first-timer rounds); nothing is chosen for the reader */
    check('1d the side\'s answers say who pays whom, none chosen', !!form && form.side.join(' | ') === 'We pay them | They pay us | No money'
      && !form.picked, form && form.side.join(' | '));
    await shot(page, '1-form');
    await page.context().close();

    console.log('\n2 · "Next up" on the Overview');
    page = await signIn('admin@example.co.ke', 'adminpassword1');
    await page.evaluate(() => { setView('dashboard'); pdOpenOnHome('MK-D1', 'copilot'); });
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): THE DOSSIER'S TOP IS ONE CARD (pd2CardHtml) — stage, next
       step, ONE black button; "Next up" is that card's next step and its button the act (the card stands in #pd-glance) */
    const nx = await until(page, () => { const n = document.querySelector('#ig-dock .pd2-card .pd2-card-act button') ? document.querySelector('#ig-dock .pd2-card') : document.querySelector('#ig-dock .pd-nx'); if (!n) return null;
      if (n.classList.contains('pd2-card')){ const cards = [...n.querySelectorAll('.pd2-card-act button')]; if (!cards.length) return null; const g = document.getElementById('pd-glance');
        return { cards: cards.map(c => (c.textContent || '').replace(/\s+/g, ' ').trim()), tips: cards.map(c => c.getAttribute('aria-label') || c.getAttribute('title') || c.textContent.trim()), shown: cards.every(c => c.getBoundingClientRect().height > 0),
          under: !!g && g.contains(n), lead: '' }; }
      const cards = [...n.querySelectorAll('[data-pd-mn-go]')]; const g = document.getElementById('pd-glance');
      return { cards: cards.map(c => ((c.querySelector('b') || c).textContent || '').trim()), tips: cards.map(c => c.getAttribute('aria-label') || ''), shown: cards.every(c => c.getBoundingClientRect().height > 0),
        under: !!g && (g.compareDocumentPosition(n) & 4) > 0, lead: (n.querySelector('.pd-mn-lead') || {}).textContent || '' }; }, null, 12000);
    check('2a the Overview carries the Next up cards, on screen', !!nx && nx.cards.length >= 1 && nx.shown, JSON.stringify(nx));
    check('2b … under the paper\'s "at a glance"', !!nx && nx.under);
    /* RE-POINTED 22 Oct 2026 (owner picked "1 · Checklist"): the act's short word; its whole name is its label (and its why on hover) */
    /* RE-POINTED 23 Oct 2026 (owner picked "Marquee"): the first act stands in its whole name, the next in its short word */
    /* RE-POINTED 17 Nov 2026 (the new look is the only look, #762): the one card's ONE black button is the contract's next
       step (pd2CardHtml) — on this draft with details owed it is "Fill in the contract" (FILL IN ON THE PAPER, the ONE way
       in); the button stands in its whole name. Draft from our standards (the 23 Oct "Marquee" lead) is a row of the paper
       line's More (#ig-actions → pdActsPopHtml), the old All acts rows drawn once, there (2e). */
    check('2c … led by the next step, in its whole name, on a draft', !!nx && nx.cards[0] === 'Fill in the contract' && nx.tips[0] === nx.cards[0], nx && JSON.stringify([nx.cards[0], nx.tips[0]]));
    await shot(page, '2-overview-next-up');
    await page.evaluate(() => { const b = document.querySelector('#ig-dock .pd2-card .pd2-card-act button'); if (b) b.click(); });
    const did = await until(page, () => (typeof pd2FillOn === 'function' && pd2FillOn('MK-D1')) || !!document.querySelector('[data-pd-mid^="form:"]') ? true : null, null, 6000);
    check('2d the card does its act (filling in starts on the paper)', !!did);
    await page.keyboard.press('Escape').catch(() => {});
    await page.evaluate(() => { try { if (typeof pd2FillStop === 'function') pd2FillStop(); } catch (_) {} });
    /* RE-POINTED 20 Oct 2026 (owner picked "The Dossier"): the Menu tab is
       retired into the dossier's All acts fold — the rows drawn once, there.
       RE-POINTED 17 Nov 2026 (#762): the rows are the paper line's More pop-up (pdActsToggle) — the card's button stands
       outside it, every act is a row in it, Draft from our standards among them, and there is no Menu tab */
    await page.evaluate(() => { pdActsPopClose && pdActsPopClose(); const b = document.getElementById('ig-actions'); if (b) b.click(); });
    /* the short card first, then its "All acts (N)" — every act, where it stands */
    await until(page, () => { const e = document.querySelector('#pd-acts-pop [data-pd-acts-every]'); if (!e) return null; e.click(); return true; }, null, 4000);
    const menu = await until(page, () => { const m = document.getElementById('pd-acts-pop'); return m && !m.querySelector('[data-pd-acts-every]') ? { rows: m.querySelectorAll('[data-pd-acts-go]').length,
      std: [...m.querySelectorAll('[data-pd-acts-go]')].some(r => /Draft from our (standards|playbook)/.test(r.textContent)) /* RE-POINTED 18 Nov 2026 (main renamed Standards to Playbook) */,
      card: !!document.querySelector('#ig-dock .pd2-card .pd2-card-act button') && !m.querySelector('.pd2-card-act'),
      tab: !!document.querySelector('#ig-dock [data-pd-tab="menu"]') } : null; }, null, 8000);
    check('2e All acts folds the rows (no Menu tab, the act buttons stand above it)', !!menu && menu.card && menu.rows > 0 && menu.std && !menu.tab, JSON.stringify(menu));
    const ask = await (async () => { await page.evaluate(() => { const r = [...document.querySelectorAll('#pd-acts-pop [data-pd-acts-go]')].find(x => /Draft from our (standards|playbook)/.test(x.textContent)); if (r) r.click(); });
      return until(page, () => !!document.getElementById('cf-ok'), null, 6000); })();
    check('2f its row does the act (the confirm before drafting)', !!ask);
    if (ask) await page.click('#cf-cancel');

    console.log('\n3 · "draft a new agreement", pressed again');
    const press = async () => {
      await page.evaluate(() => setView('register'));
      /* RE-POINTED 25 Nov 2026 (owner, P-18: "the green links stand BESIDE that press, never on a line above it … a long
         word takes its short form, and what still does not fit is left out, never wrapped"): the chip is found by its full
         words (data-jb-full once fitted to its short form, jamboWaysFitOne), and the press is the one the reader SEES —
         the chip itself where it is shown, else its twin carried onto the "Jambo ›" line (data-jb-key, jamboWaysCarry),
         which presses the chip's own button. A chip left out (is-fit-off) or hidden is not found */
      const chip = await until(page, () => {
        const vis = e => { const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; for (let x = e; x && x !== document.body; x = x.parentElement){ const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } return true; };
        const src = [...document.querySelectorAll('#ig-dock [data-ca-chip]')].find(x => /draft a new agreement/i.test(x.getAttribute('data-jb-full') || x.textContent)); if (!src) return null;
        const k = src.getAttribute('data-ca-chip');
        const b = vis(src) ? src : [...document.querySelectorAll('#ig-dock .jb-ways.is-carried [data-jb-carry]')].find(x => x.getAttribute('data-jb-key') === k && vis(x));
        if (!b) return null; b.click(); return true; }, null, 8000);
      if (!chip) return { chip: false };
      /* RE-POINTED 24 Oct 2026 (one door, the Legora way): the chip brings the one sheet up, not a card in the chat */
      const card = await until(page, () => { const c = document.querySelector('#na-root .na-ask, #na-root'); if (!c) return null; const r = c.getBoundingClientRect();
        return r.height > 0 && r.top >= 0 && r.top <= innerHeight ? true : null; }, null, 6000);
      await page.evaluate(() => { const b = document.getElementById('wz-pick-cancel'); if (b) b.click(); });
      await until(page, () => !document.getElementById('na-root'), null, 4000);
      return { chip: true, card: !!card };
    };
    const p1 = await press();
    check('3a the first press brings the New agreement sheet, on screen', p1.chip && p1.card, JSON.stringify(p1));
    /* a paper opened, then the panel back on its landing */
    await page.evaluate(() => { pdOpenOnHome('MK-A2', 'copilot'); });
    await page.waitForFunction(() => typeof pdContract === 'function' && pdContract() && pdContract().id === 'MK-A2', null, { timeout: 8000 }).catch(() => {});
    await page.evaluate(() => { if (typeof pdTalkBack === 'function') pdTalkBack(); });
    const p2 = await press();
    check('3b pressed again after the panel went back to its landing, the sheet comes up', p2.chip && p2.card, JSON.stringify(p2));
    await shot(page, '3-draft-card-again');
    check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) {
    check('the run finished', false, e.message);
  } finally {
    await browser.close(); await h.stop();
    console.log(failures ? `\n${failures} failed` : '\nall passed');
    process.exit(failures ? 1 : 0);
  }
})();
