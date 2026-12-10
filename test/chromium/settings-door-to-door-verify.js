/* Chromium verification: SETTINGS, DOOR TO DOOR (P-11; the owner picked "Six doors", then "build it with the Dossier
   card", 17 Nov 2026). Replaces settings-menu-verify (the twelve-row list it drove is gone).
   =====================================================================
   Driven in a real browser, the sample book, the new look on, at the owner's three screens:
     0  the landing: "Settings", the find box, the chips, the six areas in order, one row each; the areas' counts
        added up head Jambo's card (RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way):
        the count by the title is gone)
     1  an area: one press chooses it (the panel names it), a second goes in; "‹ Settings" comes back
     2  every area: every row has a name, a sentence and its own door or switch; nothing spills, nothing slides sideways
     3  Jambo: the daily budget says its figure; chosen, the card says it; a second press opens today's engine drawer
     4  the find box: "budget" finds Daily budget; its press lands in Jambo with that row chosen
     5  Company › People & roles: the page, its tabs, "‹ Company" back onto the row that opened it
     6  Set-up and records › Trail & backup: the page, "‹ Set-up and records"
     7  an inner page's panel is the Dossier card, not the Menu door
     8  a refresh lands on the same area and the same chosen row
   Run: node test/chromium/settings-door-to-door-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati } = require('../helpers');

const OUT = path.join(process.env.HATI_SHOT_DIR || path.join(__dirname, 'shots'), 'settings-door-to-door');
const EXEC = process.env.CHROMIUM_BIN || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
let pass = 0, fail = 0;
const check = (name, ok, detail) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 400) : ''}`); };
const waitFor = async (page, fn, arg, ms = 8000) => { try { await page.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (_) { return false; } };
const AREAS = ['you', 'company', 'rules', 'jambo', 'mail', 'setup'];
const SCREENS = [[1440, 780], [1536, 730], [1366, 950]];
/* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
/* no Open button on any row: the first press on a row chooses it, the second goes in through the row's own door
   (kept on the row, unseen); a row already chosen goes in on one press */
const openRow = async (pg, sel) => {
  await pg.locator(sel).scrollIntoViewIfNeeded().catch(() => {});
  if ((await pg.getAttribute(sel, 'aria-pressed').catch(() => null)) !== 'true') {
    await pg.click(sel + ' .sdd-t');
    await waitFor(pg, s => { const r = document.querySelector(s); return !!r && r.getAttribute('aria-pressed') === 'true'; }, sel, 3000);
  }
  await pg.click(sel + ' .sdd-t');
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati({ HATI_AGENTS_AUTO: 'off' });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 780 } });
    page.on('pageerror', e => errors.push(String(e).slice(0, 180)));
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.waitForSelector('#su-org', { timeout: 15000 });
    await page.fill('#su-org', 'Highland Corporate Ltd'); await page.fill('#su-name', 'Amina Otieno');
    await page.fill('#su-email', 'admin@example.co.ke'); await page.fill('#su-pass', 'adminpassword1');
    const sample = await page.$('#su-sample'); if (sample && !(await sample.isChecked())) await sample.check();
    await page.click('#su-go');
    await waitFor(page, () => !!(window.state && Array.isArray(state.contracts) && state.contracts.length), null, 20000);
    await page.keyboard.press('Escape').catch(() => {});
    await page.evaluate(async () => { await stPrefSet('newLook', true); newLookApply(); });
    const land = async () => {
      await page.reload({ waitUntil: 'networkidle' });
      await waitFor(page, () => typeof openSettingsAt === 'function' && !!(window.state && Array.isArray(state.contracts) && state.contracts.length), null, 20000);
      if (!(await page.evaluate(() => document.documentElement.classList.contains('lg-new')))) await page.evaluate(async () => { await stPrefSet('newLook', true); newLookApply(); });
      await page.evaluate(() => openSettingsAt('you'));
      return waitFor(page, () => document.querySelectorAll('#stn-main [data-sdd-home]').length >= 6, null, 10000);
    };
    const up = await land();
    check('0 Settings draws the six areas, the new look on', up);
    if (!up) throw new Error('no landing');
    /* the readings that land late (the engine's limits, colleagues' asks) settle first */
    await waitFor(page, () => window.state && !!state.aiCfg, null, 6000); await page.waitForTimeout(400);

    /* 0 · the landing */
    /* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
    /* the count by the title is gone (the title stands alone); each area's soft badge says its "N need you", Jambo's
       card heads with their sum, and the Need you chip counts the areas that carry one */
    const L = await page.evaluate(() => {
      const areas = [...document.querySelectorAll('#stn-main [data-sdd-home]')].map(r => r.getAttribute('data-sdd-home'));
      const per = [...document.querySelectorAll('#stn-main [data-sdd-home] .sdd-now')].map(v => { const m = /^(\d+) need/.exec(v.textContent.trim()); return m ? +m[1] : 0; });
      const card = ((document.querySelector('#ins-panel .jov5-title') || {}).textContent || '').trim();
      const cm = /^(\d+) things? needs? you/.exec(card), n = cm ? +cm[1] : 0;
      const chipEl = document.querySelector('.sdd-chips [data-sdd-chip="need"] span'), chip = chipEl ? +chipEl.textContent.trim() : 0;
      /* RE-POINTED 22 Nov 2026 (P-43 review): the card heads with the rows it draws — going live is its ring, not a row
         (sddPanelNeeds), so the areas' sum is one more where the ring stands for it */
      const ring = typeof sddPanelNeeds === 'function' ? sddNeedList(true, null, sddRows(true)).length - sddPanelNeeds(true, null, sddRows(true)).length : 0;
      return { title: ((document.querySelector('.sdd-title') || {}).textContent || '').trim(), find: !!document.getElementById('sdd-q'), areas, per, n, ring, card, chip,
        all: !!document.querySelector('.sdd-chips [data-sdd-chip="all"]') };
    });
    check('0a the title, the find box, the chips, the six areas in order', L.title === 'Settings' && L.find && L.all && JSON.stringify(L.areas) === JSON.stringify(AREAS), L);
    check('0b the areas\' counts added up head Jambo\'s card; the Need you chip counts the areas that need you', L.n === L.per.reduce((a, b) => a + b, 0) - L.ring && L.chip === L.per.filter(Boolean).length && (L.n ? true : /Nothing here needs you/.test(L.card)), L);
    await page.screenshot({ path: path.join(OUT, 'landing-1440x780.png') });

    /* 1 · an area: chosen, then in, then back */
    /* RE-POINTED 22 Nov 2026 (P-43 review): one press on an area goes in, as drawn; the panel names it */
    await page.click('#sdd-area-rules');
    check('1a one press goes in', await waitFor(page, () => !!document.querySelector('.sdd-page[data-sdd-area="rules"] #sdd-review'), null, 5000));
    const ch = await page.evaluate(() => ({ eb: ((document.querySelector('#ins-panel .jov5-title') || {}).textContent || '').trim() }));
    check('1b the panel names the area', /^Rules/.test(ch.eb), ch);
    await page.click('[data-sdd-back]');
    check('1c ‹ Settings comes back to the six areas', await waitFor(page, () => document.querySelectorAll('#stn-main [data-sdd-home]').length === 6, null, 5000));

    /* 2 · every area, every row */
    for (const [w, hgt] of SCREENS) {
      await page.setViewportSize({ width: w, height: hgt });
      for (const a of AREAS) {
        await page.evaluate(x => sddGo(x), a); await waitFor(page, x => !!document.querySelector(`.sdd-page[data-sdd-area="${x}"]`), a, 4000);
        const R = await page.evaluate(() => { const m = document.getElementById('stn-main'), right = m.getBoundingClientRect().right;
          const rows = [...m.querySelectorAll('.sdd-row')];
          return { n: rows.length,
            /* the phone-alerts row says this browser's state and has no switch where alerts cannot be had (an unusable switch is not drawn) */
            bare: rows.filter(r => r.id !== 'sdd-push').filter(r => !r.querySelector('.sdd-k') || !(r.querySelector('.sdd-s') || {}).textContent || !r.querySelector('.sdd-a :is([data-sdd-go], [data-st-sw], .st-yseg)')).map(r => r.id),
            spill: rows.filter(r => [...r.querySelectorAll('*')].some(e => { const b = e.getBoundingClientRect(); return b.width && b.right > right + 1; })).map(r => r.id),
            sideways: m.scrollWidth > m.clientWidth + 1 || document.getElementById('set-page').scrollWidth > document.getElementById('set-page').clientWidth + 1 }; });
        check(`2 ${a} at ${w}×${hgt}: every row named, said and with its door; nothing spills or slides`, R.n > 0 && !R.bare.length && !R.spill.length && !R.sideways, R);
        if (w === 1440) await page.screenshot({ path: path.join(OUT, `${a}-1440x780.png`) });
      }
    }
    await page.setViewportSize({ width: 1440, height: 780 });

    /* 3 · Jambo's daily budget */
    await page.evaluate(() => sddGo('jambo'));
    const B = await page.evaluate(() => (document.querySelector('#sdd-budget .sdd-s') || {}).textContent || '');
    /* RE-POINTED (owner, 10 Dec 2026, E17 J4: "Do not put limit to the company only to the individual. The individual should be
       $10 per day"): no company figure by default, so the row says each person's own $10.00 a day — never "no limit" while one stands */
    check('3a the daily budget says its figure', /each person may spend up to \$10\.00 a day/.test(B) && !/no daily spending limit/i.test(B), B);
    await page.click('#sdd-budget');
    const C = await page.evaluate(() => ({ chosen: document.getElementById('sdd-budget').classList.contains('is-chosen'), card: (document.querySelector('#ins-panel .jov5') || {}).innerText || '' }));
    check('3b chosen, Jambo\'s card says it and who may change it', C.chosen && /each person may spend up to \$10\.00 a day/.test(C.card) && /Admins/.test(C.card), C);
    await page.click('#sdd-budget');
    check('3c a second press opens today\'s engine drawer', await waitFor(page, () => { const t = document.getElementById('st-drawer-title'); return !!t && t.getBoundingClientRect().width > 0 && /Jambo engine/.test(t.textContent); }, null, 5000));
    await page.evaluate(() => { if (typeof stDrawerClose === 'function') stDrawerClose(); });

    /* 4 · the find box */
    await page.evaluate(() => sddGo(null));
    await page.fill('#sdd-q', 'budget');
    const F = await waitFor(page, () => !!document.querySelector('#stn-main [data-sdd-row="budget"][data-sdd-found]'), null, 4000);
    check('4a "budget" finds Daily budget', F);
    if (F) { await page.click('#stn-main [data-sdd-row="budget"][data-sdd-found] .sdd-t');
      check('4b its press lands in Jambo with that row chosen', await waitFor(page, () => !!document.querySelector('.sdd-page[data-sdd-area="jambo"] #sdd-budget.is-chosen'), null, 4000)); }

    /* 5 · People & roles */
    await page.evaluate(() => { if (typeof stDrawerClose === 'function') stDrawerClose(); sddGo('company'); });
    await waitFor(page, () => !document.querySelector('#st-drawer.open') && !!document.querySelector('#sdd-people [data-sdd-go]'), null, 5000);
    /* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
    await openRow(page, '#sdd-people');
    /* RE-POINTED 22 Nov 2026 (Settings' six pages inside, Legora + Stripe): the page wears the area's head (.st-ls-head:
       its way back .st-ls-back, its tabs .st-ls-tab); Jambo's panel is the page's own (#ins-panel), drawn as the
       Dossier card (.jov5) */
    const P = await waitFor(page, () => !!document.querySelector('#set-page.st-ls-page .st-ls-tabs .st-ls-tab') && !!document.querySelector('#set-page.st-ls-page .st-ls-back') && !!document.querySelector('#ins-panel .jov5'), null, 5000);
    const PT = P ? await page.evaluate(() => ({ back: document.querySelector('#set-page.st-ls-page .st-ls-back').textContent.trim(), tabs: [...document.querySelectorAll('#set-page.st-ls-page .st-ls-tabs .st-ls-tab')].map(b => b.textContent.trim()), panel: !!document.querySelector('#ins-panel .jov5'), menu: !!document.querySelector('#ins-panel [data-st-jb-menu-door], #st-side [data-st-jb-menu-door]') })) : null;
    check('5a People & roles opens with its tabs and "‹ Company"', !!PT && PT.back === '‹ Company' && PT.tabs[0] === 'People' && PT.tabs.includes('Who holds what'), PT);
    check('7 an inner page\'s panel is the Dossier card, not the Menu door', !!PT && PT.panel && !PT.menu, PT);
    if (P) { await page.screenshot({ path: path.join(OUT, 'people-1440x780.png') }); await page.click('#set-page.st-ls-page .st-ls-back');
      check('5b ‹ Company comes back onto the row that opened it', await waitFor(page, () => !!document.querySelector('.sdd-page[data-sdd-area="company"] #sdd-people.is-chosen'), null, 5000)); }

    /* 6 · Trail & backup */
    await page.evaluate(() => sddGo('setup'));
    /* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
    await waitFor(page, () => !!document.querySelector('#sdd-trail'), null, 4000);
    await openRow(page, '#sdd-trail');
    /* RE-POINTED 22 Nov 2026 (Settings' six pages inside, Legora + Stripe): the way back and The trail · Backup are the
       page head's (.st-ls-back, .st-ls-tab[data-st-ls-bk]) */
    check('6 Trail & backup opens its page with "‹ Set-up and records"', await waitFor(page, () => /Set-up and records/.test((document.querySelector('#set-page[data-st-ls="data"] .st-ls-back') || {}).textContent || '') && !!document.querySelector('#set-page[data-st-ls="data"] .st-ls-tab[data-st-ls-bk]'), null, 5000));

    /* 8 · a refresh lands where you were */
    await page.evaluate(() => { sddGo('mail'); sddPickSet('mailroom'); });
    await page.waitForTimeout(400);
    await page.reload({ waitUntil: 'networkidle' });
    check('8 a refresh lands on the same area and the same chosen row', await waitFor(page, () => !!document.querySelector('.sdd-page[data-sdd-area="mail"] #sdd-mailroom.is-chosen'), null, 15000));

    check('no page errors', errors.length === 0, errors.join(' | ') || undefined);
  } catch (e) { check('the walk', false, String(e).slice(0, 300)); }
  finally { await browser.close(); await h.stop(); }
  console.log(`\n${pass} passed, ${fail} failed — shots in ${OUT}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
