/* Chromium verification: SETTINGS & RULES IS FOUR TABS AND ONE DRAWER
   ============================================================
   f193 proves the shape of the thing and f194 proves the wall. Neither can see
   a pixel: jsdom resolves no class rules at all, so a panel that is on the page
   and invisible passes both of them — which is the exact fault this codebase
   has already shipped once, when the counterparty's deal verbs sat behind
   [hidden] for a week with every test green.

   So this file opens the real shell in a real browser and asks the questions
   only a browser can answer:

     · every row on every tab opens a drawer that is VISIBLE PIXELS — measured
       through its ancestors, not asserted from its markup
     · the three ways out (✕, the scrim, Escape) each actually close it
     · nothing on the page spills sideways, at four window widths
     · a NON-ADMIN signs in for real and gets their own account page: no
       roster, no rules, no nav item, and the avatar opens their account
     · the phone's account sheet carries the same rows, below 768px

   Run: node test/chromium/settings-tabs-verify.js */
const fs = require('node:fs');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace, plantRecord } = require('../helpers');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};

/* IS IT ACTUALLY ON SCREEN. Walks the ancestors for [hidden], .hidden,
   display:none, visibility:hidden and a zero box — the roll call that catches a
   control which is present, wired, tested and invisible. */
const VISIBLE = (sel) => {
  const el = document.querySelector(sel);
  if (!el) return { ok: false, why: 'not in the document' };
  let n = el;
  while (n && n.nodeType === 1) {
    const cs = getComputedStyle(n);
    if (n.hasAttribute('hidden')) return { ok: false, why: n.tagName + '#' + (n.id || '') + ' is [hidden]' };
    if (cs.display === 'none') return { ok: false, why: n.tagName + '#' + (n.id || '') + ' is display:none' };
    if (cs.visibility === 'hidden') return { ok: false, why: n.tagName + '#' + (n.id || '') + ' is visibility:hidden' };
    if (Number(cs.opacity) === 0) return { ok: false, why: n.tagName + '#' + (n.id || '') + ' is opacity:0' };
    n = n.parentElement;
  }
  const b = el.getBoundingClientRect();
  if (b.width < 2 || b.height < 2) return { ok: false, why: 'measures ' + Math.round(b.width) + 'x' + Math.round(b.height) };
  if (b.right < 0 || b.left > innerWidth) return { ok: false, why: 'sits off screen at x=' + Math.round(b.left) };
  return { ok: true, why: Math.round(b.width) + 'x' + Math.round(b.height) };
};

/* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
/* no Open / Change button on a Settings row: the first press on a row chooses it, the second goes in through the
   row's own door (kept on the row, unseen); a row already chosen goes in on one press */
const openRowOn = async (pg, sel) => {
  if (!(await pg.locator(sel).count())) return false;
  await pg.locator(sel).first().scrollIntoViewIfNeeded().catch(() => {});
  if ((await pg.getAttribute(sel, 'aria-pressed').catch(() => null)) !== 'true') {
    await pg.click(sel + ' .sdd-t');
    await pg.waitForFunction(x => { const r = document.querySelector(x); return !!r && r.getAttribute('aria-pressed') === 'true'; }, sel, { timeout: 3000 }).catch(() => {});
  }
  await pg.click(sel + ' .sdd-t');
  return true;
};
/* the row on the one list whose own (unseen) door opens panel k, as a selector, or null */
const rowOfPanel = (pg, k) => pg.evaluate(x => { const d = [...document.querySelectorAll('.stn-page #stn-main [data-sdd-row] [data-sdd-go][data-st-panel]')].find(e => e.getAttribute('data-st-panel') === x);
  const r = d && d.closest('[data-sdd-row]'); return r ? `.stn-page #stn-main [data-sdd-row="${r.getAttribute('data-sdd-row')}"]` : null; }, k);
const signIn = async (page, base, email, pass) => {
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.fill('#li-email', email);
  await page.fill('#li-pass', pass);
  await page.click('#li-go');
  await page.waitForTimeout(2400);
};

(async () => {
  const h = await startHati();
  const W = await seedWorkspace(h);
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errors = [];

  try {
    /* ================= 1. THE ADMIN'S PAGE ================= */
    const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await signIn(page, h.base, 'admin@example.co.ke', 'adminpassword1');
    await page.evaluate(() => setView('team'));
    await page.waitForTimeout(1200);

    /* RETIRED 16 Nov 2026 (#762): "the page opens as two tabs, You and Company", "and it opens on You" and "pressing <tab>
       goes there and says so" — the You · Company tabs are the old look's; Settings is one list (.stn-page) */
    await page.waitForFunction(() => !!document.querySelector('.stn-page #stn-main .sdd-row'), null, { timeout: 10000 }).catch(() => {});

    /* ---- every row on every tab opens a drawer, and it is visible ---- */
    /* a panel whose door is a page (Data & backup since round 26) is walked below */
    const panelKeys = await page.evaluate(() =>
      Object.keys(SET_PANELS).filter(k => (!SET_PANELS[k].show || SET_PANELS[k].show()) && !SET_PANELS[k].page));
    const bad = [];
    for (const k of panelKeys) {
      /* PRESSED, not called: the row's own delegated handler is what a person
         uses, and a row that is drawn but not wired passes a function call.
         RE-POINTED 16 Nov 2026 (the new look is the only look, #762): a panel with a door on the one list (or its foot)
         is pressed there; a panel with none is opened by its name — the navigation map's own call (js/navmap.js) */
      await page.evaluate(() => { if (!document.querySelector('.stn-page')) { try { settingsGoPage(''); } catch (_) {} setView('team'); } });
      await page.waitForTimeout(250);
      /* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
      /* a row whose door is unseen is pressed twice (choose, then go in) */
      const rowSel = await rowOfPanel(page, k);
      if (await page.locator(`#stn-main [data-st-panel="${k}"]:visible`).count()) await page.locator(`#stn-main [data-st-panel="${k}"]:visible`).first().click();
      else if (rowSel) await openRowOn(page, rowSel);
      else await page.evaluate(x => openSettingsAt('company', x), k);
      await page.waitForTimeout(500);
      const v = await page.evaluate(VISIBLE, '#st-drawer');
      const title = await page.evaluate(() => (document.querySelector('#st-dhead .rvd-title') || {}).textContent || '');
      const bodyLen = await page.evaluate(() => document.getElementById('st-dbody').textContent.trim().length);
      if (!v.ok || !title.trim() || bodyLen < 10) bad.push(`${k}: ${v.why}${title ? '' : ' · no title'}${bodyLen < 10 ? ' · empty' : ''}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
    }
    check(`all ${panelKeys.length} rows open a drawer with a name and something in it`,
      bad.length === 0, bad.slice(0, 4).join(' | ') || panelKeys.join(', '));
    /* RE-POINTED 16 Nov 2026 (#762): Data & backup has no door on the one list; opened by its name, it is its page */
    await page.evaluate(() => { openSettingsAt('company'); settingsGoPage('data'); });
    /* RE-POINTED 22 Nov 2026 (Settings' six pages inside, Legora + Stripe): the page's name is its head's serif title */
    const dataPage = await page.waitForFunction(() => !!document.querySelector('[data-st-pg="data"]') && /Data/.test((document.querySelector('#set-page[data-st-ls="data"] .st-ls-head .sdd-title') || {}).textContent || ''), null, { timeout: 5000 }).then(() => true, () => false);
    check('Data & backup, by its name, opens its page (round 26)', dataPage);
    await page.evaluate(() => settingsGoPage(''));

    /* ---- the three ways out ---- */
    const isOpen = () => page.evaluate(() => document.getElementById('st-drawer').classList.contains('open'));
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): a panel's door is pressed where the one list draws it;
       a panel with no door there is opened by its name (the navigation map's own call, js/navmap.js) */
    /* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
    /* a row whose door is unseen is pressed twice (choose, then go in) */
    const door = async k => { const sel = `.stn-page #stn-main [data-st-panel="${k}"]:visible`; if (await page.locator(sel).count()) return page.locator(sel).first().click();
      const rowSel = await rowOfPanel(page, k); if (rowSel) return openRowOn(page, rowSel);
      return page.evaluate(x => openSettingsAt('company', x), k); };
    /* the company's details: its row on Company (no Change button; the row opens) */
    const openCompany = async () => { await page.evaluate(() => { if (typeof sddGo === 'function' && !document.querySelector('.sdd-page[data-sdd-area="company"] #sdd-company')) sddGo('company'); });
      await page.waitForFunction(() => !!document.querySelector('#stn-main #sdd-company'), null, { timeout: 4000 }).catch(() => {});
      return openRowOn(page, '#stn-main #sdd-company'); };
    await page.evaluate(() => { settingsGoTab('platform'); });
    await openCompany(); await page.waitForTimeout(450);
    check('the drawer is open before we try to close it', await isOpen());
    await page.click('.st-dx'); await page.waitForTimeout(400);
    check('the ✕ closes it', !(await isOpen()));

    await openCompany(); await page.waitForTimeout(450); /* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
    /* A real press on the scrim at a point that is NOT over the drawer. */
    await page.mouse.click(80, 400); await page.waitForTimeout(400);
    check('pressing the dimmed page closes it', !(await isOpen()));

    await openCompany(); await page.waitForTimeout(450); /* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    check('Escape closes it', !(await isOpen()));

    /* ---- the drawer covers the page rather than squeezing it ---- */
    const before = await page.evaluate(() => Math.round(document.getElementById('set-page').getBoundingClientRect().width));
    await openCompany(); await page.waitForTimeout(500); /* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
    const during = await page.evaluate(() => Math.round(document.getElementById('set-page').getBoundingClientRect().width));
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    check('opening it does not resize the page underneath', before === during, `${before}px → ${during}px`);

    /* ---- THE COMPANY'S LEGAL DETAILS LIVE HERE NOW (14 Aug 2026) ----
       They were four unlabelled boxes inside the design step. This is the half
       a node test cannot see: three REAL boxes on screen, each with a word
       beside it, and a Save that writes. */
    await page.evaluate(() => { settingsGoTab('platform'); });
    await page.waitForTimeout(250);
    await openCompany(); await page.waitForTimeout(500); /* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
    const legalBoxes = [];
    for (const id of ['st-co-name', 'st-co-reg', 'st-co-addr']) {
      const v = await page.evaluate(VISIBLE, '#' + id);
      if (!v.ok) legalBoxes.push(`${id}: ${v.why}`);
    }
    check('the registered name, number and address are boxes on Company & market',
      legalBoxes.length === 0, legalBoxes.join(' | ') || 'all three on screen');
    const labelled = await page.evaluate(() =>
      ['st-co-name', 'st-co-reg', 'st-co-addr'].every(id => {
        const l = document.getElementById(id).closest('label');
        return l && l.querySelector('span') && l.querySelector('span').textContent.trim().length > 2;
      }));
    check('and each carries a word, unlike the four unlabelled boxes it replaces', labelled);

    /* A real save, typed and pressed, read back off the server. */
    await page.fill('#st-co-name', 'Highland Corporate Limited');
    await page.fill('#st-co-reg', 'PVT-2019-4471');
    await page.fill('#st-co-addr', 'Ngong Road, Nairobi');
    await page.click('#st-co-save');
    await page.waitForTimeout(1400);
    const savedLegal = (await W.admin.json('/api/org/branding')).branding || {};
    check('pressing Save writes the record',
      savedLegal.companyName === 'Highland Corporate Limited' && savedLegal.registrationNumber === 'PVT-2019-4471',
      `${savedLegal.companyName} · ${savedLegal.registrationNumber}`);
    /* RETIRED 16 Nov 2026 (#762): "and the row behind it says the new name" — the Company & market card's fact; the one
       list has no row naming the company (its door here is the exchange rates row) */
    const stillOpen = await page.evaluate(() => document.getElementById('st-drawer').classList.contains('open'));
    check('the drawer is still open — the page held still', stillOpen);

    /* ---- THE CURRENCY IS CHOSEN FROM A LIST (owner-asked 19 Aug 2026: "there
       should be a search for currency where options are available and you
       should have a button to add more currencies in case you have contracts
       from other currencies") ----
       The rules are f218's. What only a browser can answer: that the options
       are really attached to the field a person types in, that the button opens
       the row, and that a rate typed into it reaches the server and comes back
       as a line on the panel. */
    const fx = await page.evaluate(() => {
      const input = document.getElementById('st-fx-code');
      const list = document.getElementById('st-fx-codes');
      return { add: !!document.getElementById('st-fx-add'),
        listed: input ? input.getAttribute('list') : null,
        options: list ? list.options.length : 0,
        labels: list ? [...list.options].slice(0, 3).map(o => o.label) : [],
        type: input ? input.type : null };
    });
    check('the currency box is a search with options behind it',
      fx.type === 'text' && fx.listed === 'st-fx-codes' && fx.options > 20,
      `${fx.options} options · ${fx.labels.join(' / ')}`);
    check('each option carries its code AND its name — half of them are dollars',
      fx.labels.every(l => /^[A-Z]{3} — .+/.test(l || '')), fx.labels.join(' / '));
    check('and a button says there can be more than one', fx.add);
    /* Typed and pressed, for real, and read back off the panel. */
    await page.fill('#st-fx-code', 'USD');
    await page.fill('#st-fx-rate', '129.5');
    await page.click('#st-fx-save');
    await page.waitForTimeout(1300);
    const fxAfter = await page.evaluate(() => ({
      line: (document.getElementById('st-fx-list') || {}).textContent || '',
      rowShut: !!(document.getElementById('st-fx-row') || {}).hidden,
      gone: !document.querySelector('#st-fx-codes option[value="USD"]'),
    }));
    check('a rate typed into it lands on the panel', /USD/.test(fxAfter.line), fxAfter.line.trim().slice(0, 60));
    check('the row closes behind the save, so the list is what the panel reads as', fxAfter.rowShut);
    check('and the currency it set stops being offered', fxAfter.gone);
    await page.keyboard.press('Escape'); await page.waitForTimeout(350);

    /* ---- nothing spills sideways, at four widths ---- */
    const spills = [];
    for (const w of [1920, 1500, 1280, 1024]) {
      await page.setViewportSize({ width: w, height: 900 });
      for (const t of ['company', 'you']) {
        await page.evaluate(k => settingsGoTab(k), t);
        await page.waitForTimeout(250);
        const over = await page.evaluate(() => {
          const sc = document.getElementById('content-scroll');
          return Math.max(0, sc.scrollWidth - sc.clientWidth);
        });
        if (over > 2) spills.push(`${w}px ${t} +${over}px`);
      }
    }
    check('no tab spills sideways at 1920 / 1500 / 1280 / 1024', spills.length === 0, spills.join(' | ') || 'clean');
    await page.setViewportSize({ width: 1500, height: 1000 });

    /* ---- the People tab ---- */
    await page.evaluate(() => settingsGoTab('people'));
    await page.waitForTimeout(400);
    /* RE-POINTED IN PLACE 9 Oct 2026 (SAP benchmark, batch 2 — the drawing is
       the target): the yellow banner went; each person's row carries a Setup
       cell saying what is missing, and the People tab counts the unfinished. */
    /* RE-POINTED 22 Nov 2026 (Settings' six pages inside, Legora + Stripe; the owner's pick: "Set up a soft amber badge",
       chips "All · Need you · Admins · Editors"): the Setup cell is the table's last column under its head "Set up", a
       soft badge (amber with what is missing, green when complete); the unfinished are counted on the head's Need you
       chip ([data-st-ls-chip="team:need"]) */
    const people = await page.evaluate(() => {
      const ths = [...document.querySelectorAll('.st-people-table thead th')].map(t => t.textContent.trim()), at = ths.length - 1;
      const cell = r => r.cells && r.cells[at];
      const rows = [...document.querySelectorAll('.st-person')];
      return {
        rows: rows.length, head: ths[at] || '',
        chips: rows.map(r => cell(r)).filter(c => c && c.querySelector('.apn-st')).map(c => c.textContent.trim()),
        banner: !!document.getElementById('st-people-banner'),
        tabN: ((((document.querySelector('[data-st-ls-chip="team:need"] span') || {}).textContent || '').match(/\d+/) || ['0'])[0]),
        warnRows: rows.filter(r => { const c = cell(r); return c && c.querySelector('.apn-st.is-amber'); }).map(r => r.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)),
      }; });
    check('every member is a row with a Setup cell',
      people.rows >= 4 && /^Set ?up$/i.test(people.head) && people.chips.length === people.rows, `${people.rows} rows · ${people.head} · ${people.chips.join(', ')}`);
    /* since 16 Oct 2026 the count is at the head of the Team table */
    check('and the unfinished are counted at the head of the table and named on their own rows, with no banner',
      !people.banner && people.tabN === String(people.warnRows.length) && people.warnRows.some(t => /Restricted Legal|No Values Legal|Unrestricted Legal/.test(t)),
      { tab: people.tabN, rows: people.warnRows });

    await page.click('#st-add-person'); await page.waitForTimeout(500);
    /* RE-POINTED 3 Dec 2026 (owner's pick "Invite link only", 2 Dec 2026 — MAP-HISTORY "PEOPLE — INVITE LINK ONLY"):
       with a server the welcome mail carries a link where the new person sets their own password, so the Add drawer
       shows the name and email boxes and NO temporary password box (the box stays only on the single-machine demo). */
    const addV = await page.evaluate(VISIBLE, '#tm-email');
    const addPass = await page.evaluate(() => !!document.getElementById('tm-pass'));
    check('"Add member" opens the person drawer with name and email, and no temporary password (invite link only)',
      addV.ok && !addPass, addPass ? 'a temporary password box is drawn' : addV.why);
    const saveV = await page.evaluate(VISIBLE, '#st-dsave');
    check('and a real form drawer shows Save & close as visible pixels', saveV.ok, saveV.why);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    await page.click('.st-person'); await page.waitForTimeout(500);
    const editHas = await page.evaluate(() => ({
      pass: !!document.getElementById('tm-pass'),
      name: !!document.getElementById('tm-name'),
      roles: document.querySelectorAll('.st-role').length,
    }));
    check('editing opens the same drawer, without the temporary password',
      editHas.name && editHas.roles === 3 && !editHas.pass, JSON.stringify(editHas));
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    /* ---- the go-live checklist is a door ---- */
    await page.evaluate(() => { settingsGoTab('build'); });
    await page.waitForTimeout(300);
    await door('golive'); await page.waitForTimeout(500);
    const goRows = await page.evaluate(() => [...document.querySelectorAll('#st-golive .st-row')].length);
    await page.click('#st-golive [data-st-go]'); await page.waitForTimeout(600);
    const landed = await page.evaluate(() => ({
      tab: settingsTab(),
      title: (document.querySelector('#st-dhead .rvd-title') || {}).textContent || '',
    }));
    check('a go-live row is a door that lands on the setting that fixes it',
      goRows >= 6 && landed.title.length > 0, `${goRows} rows → ${landed.tab} · "${landed.title}"`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    /* ---- SIGNING LIMITS (phase 2), as pixels ---- */
    await page.evaluate(() => { settingsGoTab('people'); });
    await page.waitForTimeout(400);
    /* Give somebody a limit through the drawer, the way an admin would. */
    const target = await page.evaluate(() => (getUsers().find(u => u.role === 'legal') || {}).id);
    await page.evaluate(id => settingsPersonDrawer(id), target);
    await page.waitForTimeout(500);
    const capV = await page.evaluate(VISIBLE, '#tm-cap');
    check('the person drawer carries a Signing section with a limit box', capV.ok, capV.why);
    const saysBefore = await page.textContent('#tm-cap-says');
    await page.fill('#tm-cap', '4000000');
    await page.waitForTimeout(300);
    const saysAfter = await page.textContent('#tm-cap-says');
    check('and a live sentence that reads back what was just typed',
      saysAfter !== saysBefore && /4/.test(saysAfter), saysAfter.trim().slice(0, 90));
    await page.click('#tm-cap-none'); await page.waitForTimeout(300);
    const noLimit = await page.evaluate(() => ({
      disabled: document.getElementById('tm-cap').disabled,
      says: document.getElementById('tm-cap-says').textContent,
    }));
    check('"No limit" disables the box rather than leaving two answers on screen',
      noLimit.disabled && /any size/i.test(noLimit.says), noLimit.says.trim().slice(0, 80));
    await page.click('#tm-cap-none'); await page.waitForTimeout(200);
    await page.fill('#tm-cap', '4000000');
    await page.click('#st-dsave'); await page.waitForTimeout(900);
    const rowSays = await page.evaluate(id =>
      (document.querySelector(`[data-st-cap="${id}"]`) || {}).textContent || '', target);
    check('and the roster row says how much that person may sign for',
      /4/.test(rowSays), rowSays.trim());

    /* ---- WHERE THEY MAY SIGN (phase 4), as pixels ---- */
    await page.evaluate(id => settingsPersonDrawer(id), target);
    await page.waitForTimeout(500);
    const sfV = await page.evaluate(VISIBLE, '#tm-sign-mode');
    check('the Folders section carries a second list — where they may SIGN', sfV.ok, sfV.why);
    const sfWords = await page.evaluate(() => document.getElementById('st-dbody').textContent);
    check('and it says which way it cuts: it only ever narrows',
      /only ever narrows/i.test(sfWords), 'stated on the panel');
    const sfHidden = await page.evaluate(() =>
      getComputedStyle(document.getElementById('tm-sign-list')).display);
    await page.selectOption('#tm-sign-mode', 'pick'); await page.waitForTimeout(300);
    const sfShown = await page.evaluate(() => ({
      display: getComputedStyle(document.getElementById('tm-sign-list')).display,
      boxes: document.querySelectorAll('[data-tm-signfolder]').length,
    }));
    check('picking "only these" opens its own tick list, separate from what they may SEE',
      sfHidden === 'none' && sfShown.display === 'grid' && sfShown.boxes >= 6,
      `${sfShown.boxes} folders offered`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    /* ---- WHO CHECKS THEIR WORK (phase 3), as pixels ---- */
    await page.evaluate(id => settingsPersonDrawer(id), target);
    await page.waitForTimeout(500);
    const rvV = await page.evaluate(VISIBLE, '#tm-rv-checked');
    check('the person drawer carries a "who checks their work" section', rvV.ok, rvV.why);
    const rvOn = await page.evaluate(() => ({
      checked: document.getElementById('tm-rv-checked').checked,
      says: document.getElementById('tm-rv-says').textContent,
      selDisabled: document.getElementById('tm-rv-reviewer').disabled,
    }));
    check('an untouched member reads as CHECKED — the absence of the flag is the migration',
      rvOn.checked === true, JSON.stringify(rvOn.checked));
    await page.click('#tm-rv-checked'); await page.waitForTimeout(300);
    const rvOff = await page.evaluate(() => ({
      says: document.getElementById('tm-rv-says').textContent,
      selDisabled: document.getElementById('tm-rv-reviewer').disabled,
    }));
    check('taking them off says what that means, and stands the reviewer picker down',
      /without anybody looking/i.test(rvOff.says) && rvOff.selDisabled === true,
      rvOff.says.trim().slice(0, 80));
    await page.click('#tm-rv-checked'); await page.waitForTimeout(200);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    await page.evaluate(() => { settingsGoTab('platform'); });
    await page.waitForTimeout(300);
    /* The master switch's panel says the rest is per person, and names anybody
       who has been taken off rather than counting them. */
    await door('review'); await page.waitForTimeout(600);
    await page.evaluate(() => { document.getElementById('rv-gate-on').checked = true;
      document.getElementById('rv-gate-on').dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForTimeout(600);
    const gate = await page.evaluate(() => ({
      newChecked: !!(document.getElementById('rv-gate-newchecked') || {}).checked,
      words: document.getElementById('rv-gate-panel').textContent,
    }));
    check('the review panel is the MASTER switch and says the rest is per person',
      gate.newChecked === true && /per person|each person/i.test(gate.words),
      gate.words.replace(/\s+/g, ' ').trim().slice(0, 110));
    await page.evaluate(() => { document.getElementById('rv-gate-on').checked = false;
      document.getElementById('rv-gate-on').dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForTimeout(500);
    /* RE-POINTED 22 Nov 2026 (P-43 review): the sheet held both presses; Cancel puts it back with nothing written (Escape would ask first) */
    await page.click('#st-dfoot [data-st-dcancel]').catch(() => null); await page.waitForTimeout(300);

    /* RE-POINTED 4 Oct 2026 (the process review, approved): the limit and the
       folder rule each have a row of their own now, under "Before anyone
       signs", instead of two switches folded into the approval rules. */
    await door('signcap'); await page.waitForTimeout(600);
    const ladder = await page.evaluate(VISIBLE, '#sc-ladder');
    const sw = await page.evaluate(() => ({
      on: document.getElementById('sc-rule-on').checked,
      rows: document.querySelectorAll('#sc-ladder .st-frow').length,
      note: document.getElementById('sc-ladder').textContent,
    }));
    check('the ladder is drawn on the signing limits row and the switch is OFF',
      ladder.ok && sw.on === false && sw.rows >= 3, `${sw.rows} rows · switch ${sw.on}`);
    /* RETIRED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way): the sentence "recorded, not enforced"
       was dropped on purpose; the rule is a switch now with its state word beside it.
       RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way): the switch says out loud it is Off */
    const scState = await page.evaluate(() => ((document.getElementById('sc6-state') || {}).textContent || '').trim());
    check('and the switch says out loud that the limits are off (recorded, not enforced)',
      /^off$/i.test(scState), scState);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await door('signfolder'); await page.waitForTimeout(600);
    const sfSwitch = await page.evaluate(() => {
      const b = document.getElementById('sf-rule-on');
      return b ? { there: true, on: b.checked } : { there: false };
    });
    check('and the folder rule has its OWN row and switch, also off by default',
      sfSwitch.there && sfSwitch.on === false, JSON.stringify(sfSwitch));
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    /* ---- CLEARING THE SAMPLES, end to end ----
       The one destructive control on this page, and the one that could not go
       through the per-contract delete (which refuses anything past Draft, and
       half the samples are seeded as Signed). Pressed for real, with the
       confirm answered yes, and then checked against the register. */
    /* Two contracts a name-matching implementation would get wrong — PLANTED (Deep Check R6, 29 Nov 2026:
       a save can no longer make a record Signed, only signing does), then put on the page's list. */
    const sampleMk = (id, name, seeded) => ({ id, name, counterparty: 'Kabras', folder: 'proc',
      status: 'Signed', value: 1, seeded: seeded || undefined, audit: [], signatures: [] });
    const samplePair = [sampleMk('MK-D1', 'Seeded Sugar', true), sampleMk('MK-D2', 'Seeded Sugar', false)];
    for (const c of samplePair) await plantRecord(h, c);
    await page.evaluate(async pair => {
      for (const c of pair) state.contracts.push(c);
      window.__confirmWas = window.confirmDialog;
      window.confirmDialog = async () => true;
      settingsGoTab('build'); stDrawerOpen('samples');
    }, samplePair);
    await page.waitForTimeout(600);
    const samplesBefore = await page.evaluate(() => ({
      chip: (document.querySelector('[data-st-panel="samples"] .st-row-chip') || {}).textContent || '',
      btn: !!document.getElementById('st-samples-clear'),
    }));
    check('the samples panel counts what is seeded and offers to clear it',
      samplesBefore.btn, `chip "${samplesBefore.chip}"`);
    await page.click('#st-samples-clear');
    await page.waitForTimeout(1800);
    const samplesAfter = await page.evaluate(async () => {
      const list = await api('contracts?limit=200');
      const ids = (list.rows || []).map(c => c.id);
      return { seededGone: !ids.includes('MK-D1'), realKept: ids.includes('MK-D2'),
        onScreen: document.getElementById('st-dbody').textContent };
    });
    check('pressing it removes the seeded example and keeps the real one with the same name',
      samplesAfter.seededGone && samplesAfter.realKept,
      `seeded gone ${samplesAfter.seededGone} · real kept ${samplesAfter.realKept}`);
    check('and the panel says so afterwards rather than still offering the press',
      /No sample contracts are left|sample contracts are still here/i.test(samplesAfter.onScreen),
      samplesAfter.onScreen.replace(/\s+/g, ' ').trim().slice(0, 70));
    await page.evaluate(() => { window.confirmDialog = window.__confirmWas; });
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);

    /* ---- WHAT COPILOT COST, PER PERSON (14 Aug 2026) ----
       Phase 1 shows the numbers and refuses nothing. The half a node test
       cannot see: that the second breakdown is actually ON SCREEN under the
       first, with the sentence saying what it measures. */
    await page.evaluate(() => { settingsGoTab('build'); stDrawerOpen('engine'); });
    await page.waitForTimeout(1600);
    const byPerson = await page.evaluate(VISIBLE, '#ai-spend-people');
    check('the Copilot engine panel carries a per-person breakdown', byPerson.ok, byPerson.why);
    const order = await page.evaluate(() => {
      const a = document.getElementById('ai-spend-breakdown');
      const b = document.getElementById('ai-spend-people');
      return (a && b) ? (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) > 0 : false;
    });
    check('and it sits UNDER the by-feature one, where the money already lives', order);
    const said = await page.evaluate(() => (document.getElementById('ai-spend-people') || {}).textContent || '');
    check('it says what the figure IS, because somebody will read it as a performance measure',
      /not a performance measure/i.test(said), said.replace(/\s+/g, ' ').trim().slice(0, 90));
    check('with nothing on it that refuses or caps anybody',
      !/limit|cap|blocked/i.test(said), 'Phase 1 shows; Phase 2 is not built');

    /* ---- THE ONE THING HaTi SPENDS ON UNASKED HAS A SWITCH (9 Sep 2026) ----
       Young ruled that the renewal note HaTi prepares before anybody arrives is
       charged to the person whose contract it is. Money spent with nobody
       pressing anything has to be stoppable from a screen, and a source check
       cannot see whether the row actually DRAWS — this product has shipped a
       class nothing defined and a rule that lost a cascade fight, and both read
       perfectly correct in the file. */
    /* THE PANEL FOLDS SINCE 9 Sep 2026, so every wall below the fold is one
       press away rather than on screen. Opening it is what a person does; the
       claim is still that the switch can be reached and turned off from this
       panel, which is what "stoppable from a screen" has always meant. */
    await page.click('#ai-advanced > summary');
    await page.waitForTimeout(400);
    const prep = await page.evaluate(() => {
      const box = document.getElementById('ai-renewal-prep');
      const cap = document.getElementById('ai-renewal-max');
      const r = box && box.getBoundingClientRect();
      const c = cap && cap.getBoundingClientRect();
      return { boxSeen: !!(r && r.width > 0 && r.height > 0), capSeen: !!(c && c.width > 0 && c.height > 0),
        on: !!(box && box.checked),
        says: (box && box.closest('label') ? box.closest('label').textContent : '').replace(/\s+/g, ' ').trim() };
    });
    check('the renewal preparation can be turned off from the panel',
      prep.boxSeen && prep.capSeen, `switch ${prep.boxSeen} · cap ${prep.capSeen}`);
    check('it is ON where nobody has said otherwise — nothing already running has to be migrated', prep.on);
    check('and the row says who the Copilot charge is booked to',
      /booked to the person whose contract it is/i.test(prep.says), prep.says.slice(0, 110));

    /* ---- AND WHAT BECAME OF ITS PROPOSALS (idea 23) ----
       No test world loads js/views/settings.js, so this section can only be
       DRIVEN here. Four things a source check cannot see: that it is on screen
       at all, that the key box the owner asked to keep is still above it, that
       the shares a reader actually reads add up, and that the row's counts are
       the reading's own counts rather than three rounded thirds. */
    /* ---- THE PANEL IS THE KEY, THE MONEY AND WHAT CAME OF IT ----
       Owner-asked 9 Sep 2026, after scrolling the whole drawer and reporting the
       section as simply not there: "delete anything unnecessary information in
       the panel ... The only thing i use currently is where i enter the
       anthropic key." Three things only a browser can answer — whether the
       three sections a person reads are on screen WITHOUT scrolling, whether
       the fold is shut, and whether every wall behind it is still reachable. */
    await page.click('#ai-advanced > summary');   // shut it again for the measurement
    await page.waitForTimeout(300);
    const shape = await page.evaluate(() => {
      const b = document.getElementById('st-dbody');
      const top = id => { const e = document.getElementById(id); const r = e && e.getBoundingClientRect();
        return r ? Math.round(r.top) : null; };
      return { scrollH: b ? b.scrollHeight : 0, clientH: b ? b.clientHeight : 0,
        key: top('ai-key'), spend: top('ai-spend-breakdown'), acc: top('ai-acceptance'),
        adv: top('ai-advanced'), advOpen: !!(document.getElementById('ai-advanced') || {}).open };
    });
    check('the whole panel fits without scrolling — it was 2093px of drawer in an 873px window',
      shape.scrollH <= shape.clientH + 2, `${shape.scrollH} of ${shape.clientH}`);
    check('the fold is shut when the panel opens', !shape.advOpen);
    check('and the key, the money and what came of it all read above it',
      shape.key < shape.spend && shape.spend < shape.acc && shape.acc < shape.adv,
      `key ${shape.key} · spend ${shape.spend} · proposals ${shape.acc} · fold ${shape.adv}`);
    /* FOLDED IS NOT DELETED, and this is the half that matters: the daily money
       ceiling and the switch on the one thing HaTi spends unasked are both
       rulebook walls, so a fold that lost them would be a worse fault than the
       crowded panel it fixed. */
    const walls = await page.evaluate(async () => {
      document.getElementById('ai-advanced').open = true;
      await new Promise(r => setTimeout(r, 250));
      const seen = id => { const e = document.getElementById(id); const r = e && e.getBoundingClientRect();
        return !!(r && r.width > 0 && r.height > 0); };
      const out = {};
      for (const id of ['ai-daily-spend', 'ai-renewal-prep', 'ai-renewal-max', 'ai-rates-table',
                        'ai-model-fast', 'ai-spend-people', 'meta-backfill', 'ai-allow-budget'])
        out[id] = seen(id);
      document.getElementById('ai-advanced').open = false;
      return out;
    });
    const missing = Object.keys(walls).filter(k => !walls[k]);
    check('every control it folds away is reachable in one press', !missing.length,
      missing.length ? 'unreachable: ' + missing.join(', ') : Object.keys(walls).length + ' of them');

    const acc = await page.evaluate(VISIBLE, '#ai-acceptance');
    check('the engine drawer carries "what became of its proposals"', acc.ok, acc.why);
    /* THE CONTROL, and it is the owner's own instruction: the section was added
       BELOW what was already there and removed nothing. */
    const keyBox = await page.evaluate(VISIBLE, '#ai-key');
    check('and the Anthropic key box is still on screen above it', keyBox.ok, keyBox.why);
    const accOrder = await page.evaluate(() => {
      const k = document.getElementById('ai-key');
      const b = document.getElementById('ai-spend-breakdown');
      const a = document.getElementById('ai-acceptance');
      if (!k || !b || !a) return null;
      return { afterKey: (k.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) > 0,
               afterSpend: (b.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) > 0 };
    });
    check('it reads after the key and after the money, which is the question it answers next',
      !!(accOrder && accOrder.afterKey && accOrder.afterSpend), JSON.stringify(accOrder));
    const emptySaid = await page.evaluate(() =>
      (document.getElementById('ai-acceptance') || {}).textContent || '');
    check('a workspace with nothing recorded says WHICH kind of empty it is',
      /Nothing recorded yet/i.test(emptySaid) && /fills in as people/i.test(emptySaid),
      emptySaid.replace(/\s+/g, ' ').trim().slice(0, 90));

    /* Three proposals on the record — one taken word-for-word, one rewritten
       first, one nobody used — so every column has something in it and the
       shares are the awkward thirds that used to sum to 99. */
    await page.evaluate(() => {
      const c = (state.contracts || [])[0];
      if (!c) return;
      c.aiTrace = [
        { id: 'ai_a', at: nowISO(), feature: 'redline', kind: 'wording', what: 'thirty days',
          clauseId: 'cl_1', clauseLabel: 'Payment', rested: 'Playbook: 30 days', outcome: 'as-is', by: 'Wanjiru Kamau' },
        { id: 'ai_b', at: nowISO(), feature: 'redline', kind: 'wording', what: 'forty-five days',
          clauseId: 'cl_1', clauseLabel: 'Payment', rested: '', outcome: 'edited', by: 'Wanjiru Kamau' },
        { id: 'ai_c', at: nowISO(), feature: 'redline', kind: 'wording', what: 'sixty days',
          clauseId: 'cl_1', clauseLabel: 'Payment', rested: '', outcome: 'proposed', by: 'Wanjiru Kamau' },
      ];
      stDrawerOpen('engine');
    });
    await page.waitForTimeout(900);
    const filled = await page.evaluate(() => {
      const el = document.getElementById('ai-acceptance');
      if (!el) return null;
      const txt = el.textContent || '';
      const pcs = (txt.match(/(\d+)%/g) || []).map(x => Number(x.replace(/\D/g, '')));
      return { txt: txt.replace(/\s+/g, ' ').trim(), pcs,
               rows: Array.prototype.map.call(el.querySelectorAll('div'), d => d.textContent).length };
    });
    check('with proposals on the record the three shares are drawn',
      !!(filled && filled.pcs.length === 3), JSON.stringify(filled && filled.pcs));
    check('and they add up to 100 — a set of shares that does not is a set nobody trusts',
      !!(filled && filled.pcs.reduce((a, b) => a + b, 0) === 100),
      JSON.stringify(filled && filled.pcs));
    check('the row names the surface that proposed, not the route that was billed',
      !!(filled && /Redline \(clause editor\)/.test(filled.txt)),
      (filled && filled.txt.slice(0, 90)) || '—');
    check('and it says when the counting started, so a small number is not read as a verdict',
      !!(filled && /since this recording was added/i.test(filled.txt)),
      (filled && filled.txt.slice(-90)) || '—');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await page.evaluate(() => { settingsGoTab('build'); stDrawerOpen('engine'); });
    await page.waitForTimeout(900);
    /* And NOT on the People tab, which is a list about permissions. */
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await page.evaluate(() => settingsGoTab('people'));
    await page.waitForTimeout(500);
    const roster = await page.evaluate(() =>
      [...document.querySelectorAll('.st-person')].map(p => p.textContent).join(' '));
    check('and no per-person cost column on the roster — that would be a league table',
      !/\$|copilot|spend/i.test(roster));

    /* ---- BOTH FILING LISTS, ON ONE PANEL (Young, 17 Sep 2026) ----
       *"...but also how you delete them."* The create half is driven on the
       template dialog in templates-tabs-verify; this is the other half, on the
       panel that owns both lists, with real presses. */
    await page.evaluate(() => openSettingsAt('platform', 'folders'));
    await page.waitForTimeout(900);
    const filing = await page.evaluate(() => ({
      open: document.getElementById('st-drawer').classList.contains('open'),
      streams: document.querySelectorAll('#st-folder-list .st-frow').length,
      cats: document.querySelectorAll('#st-cat-list .st-frow').length,
      addCat: !!document.getElementById('st-cat-add'),
      addStream: !!document.getElementById('st-folder-add'),
      text: (document.getElementById('st-drawer') || {}).textContent || '',
    }));
    check('the one panel carries BOTH lists, each with a way to add',
      filing.open && filing.streams >= 6 && filing.cats >= 5 && filing.addCat && filing.addStream,
      `${filing.streams} streams · ${filing.cats} categories`);
    check('and it no longer tells the reader a folder is saved in this browser only',
      !/saved in this browser/i.test(filing.text) && /everyone sees it/i.test(filing.text),
      filing.text.slice(0, 0) || 'note replaced');

    /* MADE, THEN REMOVED — the owner asked how you delete them. */
    await page.fill('#st-cat-new', 'Distribution');
    await page.click('#st-cat-add');
    await page.waitForTimeout(700);
    const afterAdd = await page.evaluate(() => ({
      rows: [...document.querySelectorAll('#st-cat-list .st-frow')].length,
      named: !![...document.querySelectorAll('#st-cat-list input')].find(i => i.value === 'Distribution'),
      del: document.querySelectorAll('#st-cat-list [data-st-cdel]').length,
    }));
    check('a category added on the panel appears with a remove control of its own',
      afterAdd.named && afterAdd.del === 1, afterAdd);
    await page.evaluate(() => { window.confirmDialog = async () => true; });
    await page.evaluate(() => { const b = document.querySelector('#st-cat-list [data-st-cdel]'); if (b) b.click(); });
    await page.waitForTimeout(800);
    const afterDel = await page.evaluate(() => ({
      named: !![...document.querySelectorAll('#st-cat-list input')].find(i => i.value === 'Distribution'),
      builtins: document.querySelectorAll('#st-cat-list .st-frow').length,
    }));
    check('and pressing that control removes it, leaving the built-ins alone',
      !afterDel.named && afterDel.builtins >= 5, afterDel);
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);

    /* ---- the avatar is the account menu ---- */
    await page.click('#rail-avatar'); await page.waitForTimeout(600);
    const acct = await page.evaluate(() => ({
      open: document.getElementById('st-drawer').classList.contains('open'),
      title: (document.querySelector('#st-dhead .rvd-title') || {}).textContent || '',
      title2: !!document.getElementById('acct-title'),
      sessions: (document.getElementById('sessions-list') || {}).textContent || '',
    }));
    check('the avatar opens Your account, with the job title and the sessions on it',
      acct.open && acct.title2 && acct.sessions.length > 0, `"${acct.title}" · sessions "${acct.sessions.slice(0, 40)}"`);
    /* ---- THE REMOVE KEY VERB SAYS WHAT IT CAN DO (f908, 21 Sep 2026) ----
       Owner-reported: "I can save but i cannot delete". The press was never
       broken; the screen was silent about it. A node test can read `disabled`
       off the markup, but only a browser can say the reader is actually
       looking at a control that is visibly stood down — and this harness's
       server always carries ANTHROPIC_API_KEY, so the panel opens in exactly
       the state the owner reported. Asserted BOTH WAYS: the same button is
       measured live once a key is stored in the workspace. */
    const p4 = page;
    await p4.evaluate(() => { settingsGoTab('build'); stDrawerOpen('engine'); });
    await p4.waitForTimeout(1600);
    const keyState = () => p4.evaluate(() => {
      const b = document.getElementById('ai-key-clear');
      if (!b) return { there: false };
      const cs = getComputedStyle(b);
      return { there: true, disabled: !!b.disabled, title: b.title || '',
        opacity: Number(cs.opacity), cursor: cs.cursor,
        line: (document.getElementById('ai-cfg-status') || {}).textContent || '' };
    });
    const envState = await keyState();
    check('the engine panel opens on the server\'s own key', /server env/i.test(envState.line),
      envState.line);
    check('and Remove key is stood down — the app cannot delete the server\'s key',
      envState.there && envState.disabled, JSON.stringify(envState));
    check('it is visibly greyed, not merely inert',
      envState.opacity > 0 && envState.opacity < 1 && envState.cursor !== 'pointer',
      `opacity ${envState.opacity} · cursor ${envState.cursor}`);
    check('and the reason is on it, naming where the key really lives',
      /server/i.test(envState.title), envState.title || '(nothing)');

    /* BOTH WAYS: store a key in the workspace and the same button comes alive. */
    await p4.evaluate(async () => {
      document.getElementById('ai-key').value = 'sk-ant-stored-in-the-workspace';
      document.getElementById('ai-key-save').click();
    });
    await p4.waitForTimeout(1600);
    const storedState = await keyState();
    check('CONTROL — with a key stored in the workspace, Remove key is live again',
      storedState.there && !storedState.disabled, JSON.stringify(storedState));


    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await ctx.close();

    /* ================= 2. A NON-ADMIN, SIGNED IN FOR REAL ================= */
    const ctx2 = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
    const p2 = await ctx2.newPage();
    p2.on('pageerror', e => errors.push('member: ' + e.message));
    await signIn(p2, h.base, 'everything@example.co.ke', 'their-own-pass-9');
    /* RE-POINTED IN PLACE 16 Oct 2026 (the Control Room): Settings is
       everyone's — an Editor's door opens on their own settings, and the
       Company tab is not drawn for them at all. */
    const navShown = await p2.evaluate(() => {
      const b = document.querySelector('.nav-item[data-view="team"]');
      return !!b && !b.classList.contains('hidden') && getComputedStyle(b).display !== 'none';
    });
    check('an Editor has a Settings door in the sidebar now', navShown);

    /* The door they cannot see is not the wall. Arriving anyway — a bookmark, a
       restored session, a console — must land somewhere real. */
    await p2.evaluate(() => setView('team'));
    await p2.waitForTimeout(1200);
    /* RE-POINTED 19 Nov 2026 (Settings, door to door, f1091): their own settings are the You area's rows */
    await p2.evaluate(() => { if (typeof sddGo === 'function') sddGo('you'); });
    await p2.waitForFunction(() => !!document.querySelector('.stn-page[data-sdd-area="you"] #sdd-who'), null, { timeout: 8000 }).catch(() => {});
    const theirs = await p2.evaluate(() => ({
      words: document.getElementById('content').textContent,
      roster: document.querySelectorAll('.st-person').length,
      rules: !!document.getElementById('approval-rules'),
      gates: !!document.getElementById('rv-gate-panel') || !!document.getElementById('dk-rule-panel'),
      /* since the full build (16 Oct 2026): a short card each, whose door
         opens the drawer with the control in it */
      /* since round 24 (One sheet) how you work changes in its row */
      /* re-pointed 18 Oct 2026 (round 24 as drawn): the forms open in their
         row, and Your data's Download is their own copy, recorded */
      /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): their own settings are the one list's rows — Name
         with its Change, Language, Two-step (the round-24 You sheet with its cards is the old look's) */
      mine: !!document.querySelector('.stn-page #sdd-who [data-sdd-go]') && !!document.querySelector('#sdd-lang [data-st-lang]'),
      sessions: !!document.querySelector('.stn-page #sdd-twostep [data-st-panel="me:twostep"]'),
      backup: !!document.querySelector('.stn-page #stn-main .sdd-row'),
      /* re-pointed 18 Oct 2026 (round 24 as drawn: eight headings): Company
         design is off the sheet and found by its name — the Menu names it */
      design: !document.querySelector('[data-st-you-card="design"]') && !!document.querySelector('#st-list [data-st-you="design"]'),
    }));
    /* RE-POINTED (P-43, owner's pick 20 Nov 2026: Settings the Legora + Stripe way) */
    await openRowOn(p2, '.stn-page #sdd-who'); await p2.waitForTimeout(500);
    if (!(await p2.evaluate(() => !!document.getElementById('st-me-title')))) { await p2.locator('#st-drawer [data-st-panel="me:name"]').first().click().catch(() => null); await p2.waitForTimeout(500); }
    const whoV = await p2.evaluate(VISIBLE, '#st-me-title');
    check('a card\'s door opens their drawer with the control in it, as pixels', whoV.ok, whoV.why);
    await p2.keyboard.press('Escape'); await p2.waitForTimeout(300);
    check('reaching the page anyway lands on their own account, not a blank',
      theirs.mine && theirs.sessions && theirs.backup, JSON.stringify({ mine: theirs.mine, sessions: theirs.sessions, backup: theirs.backup }));
    /* RE-POINTED 16 Nov 2026 (#762): no tab row, no company rows, Jambo's panel and box beside their list (the old side
       Menu is gone with the old look) */
    const noTabs = await p2.evaluate(() => !document.querySelector('#set-page .st-faces, [data-st-tab="company"]')
      && !document.querySelector('#stn-main [data-sdd-row="approvals"], #stn-main [data-sdd-row="rates"], #sdd-area-company')
      && !!document.querySelector('#ins-panel #jl-q'));
    check('with no tab row at all, and Jambo beside their settings', noTabs);
    check('the roster, the rules and the gates are not on it',
      theirs.roster === 0 && !theirs.rules && !theirs.gates,
      `${theirs.roster} people · rules ${theirs.rules} · gates ${theirs.gates}`);
    /* HOW OUR CONTRACTS LOOK IS AN ADMIN'S (owner, 14 Nov 2026): the design door an Editor once had is gone, and the server refuses them too */
    check("an Editor no longer has the company-design door — the company look is an admin's (owner, 14 Nov 2026)", !theirs.design);
    /* ---- AND NOT THE LEGAL IDENTITY (14 Aug 2026, a NAMED closure) ----
       The design is theirs — logo, colour, layout — and that is what the
       permission was for. The registered name is what appears on executed
       paper, so it moved to the admin-only panel and the server refuses them.
       The browser must agree, or the capability is invisible rather than
       removed: no box on their surface, anywhere. */
    const noLegal = await p2.evaluate(() =>
      ['st-co-name', 'st-co-reg', 'st-co-addr'].every(id => !document.getElementById(id)));
    check('but not the company\'s registered name, number or address', noLegal);

    const avatarLands = await p2.evaluate(async () => {
      document.getElementById('rail-avatar').click();
      await new Promise(r => setTimeout(r, 400));
      return { open: document.getElementById('st-drawer').classList.contains('open'),
               title: !!document.getElementById('acct-title') };
    });
    check('their avatar opens their account too', avatarLands.open && avatarLands.title, JSON.stringify(avatarLands));
    await ctx2.close();

    /* ================= 3. THE PHONE ================= */
    const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p3 = await ctx3.newPage();
    p3.on('pageerror', e => errors.push('phone: ' + e.message));
    await signIn(p3, h.base, 'everything@example.co.ke', 'their-own-pass-9');
    await p3.waitForTimeout(800);
    await p3.click('[data-m-act="account"]');
    await p3.waitForTimeout(900);
    const S0 = require('../../js/i18n.js').STRINGS.en;
    const sheet = await p3.evaluate(([STR_BACKUP, STR_ASK]) => ({
      title: !!document.getElementById('m-acct-title'),
      navAll: !!document.querySelector('[data-m-act="acct-nav-all"]'),
      sessions: !!document.getElementById('sessions-list'),
      /* RE-POINTED 1 Dec 2026 (deb620e74, owner: "make it by permission"): a member without the grant sees the copy's
         button grey, with the reason under it — never a live button the server would refuse */
      backup: !document.querySelector('[data-m-act="acct-backup"]') && [...document.querySelectorAll('.m-sheet button[disabled]')].some(b => b.textContent.trim() === STR_BACKUP) && document.querySelector('.m-sheet').textContent.includes(STR_ASK),
      words: document.querySelector('.m-sheet').textContent,
      shellHidden: getComputedStyle(document.getElementById('app-shell')).display === 'none',
    }), [S0.set_export_backup, S0.st_copy_ask_sub]);
    check('the phone is drawing the phone shell', sheet.shellHidden);
    check('and its account sheet carries the same rows as the laptop drawer',
      sheet.title && sheet.navAll && sheet.sessions && sheet.backup,
      JSON.stringify({ t: sheet.title, n: sheet.navAll, s: sheet.sessions, b: sheet.backup }));
    /* The honest read-only statement, not a switch wired to nothing. */
    const S = require('../../js/i18n.js').STRINGS.en;
    check('including the honest statement of what HaTi emails them',
      sheet.words.includes(S.set_still_emailed));
    /* The drawer is a laptop thing and must not be reachable here. */
    const noDrawer = await p3.evaluate(() => {
      const d = document.getElementById('st-drawer');
      return !d || getComputedStyle(d).display === 'none';
    });
    check('the laptop drawer never draws below 768px', noDrawer);
    await ctx3.close();

    check('no page errors anywhere', errors.length === 0, errors.slice(0, 3).join(' | ') || 'clean');
  } catch (e) {
    check('the run completed', false, e && e.message);
  } finally {
    await browser.close();
    await h.stop();
  }

  const pass = results.filter(r => r.pass).length;
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass === results.length ? 0 : 1);
})();
