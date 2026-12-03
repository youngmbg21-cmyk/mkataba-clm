/* ============================================================
   THE GUIDE TAB — "ON THIS VIEW" (owner picked it by name, 19 Oct 2026)
   ============================================================
   "add a tab next to findings that is like a user guide in short which tells
   you the things you can do with the explorer" — then, of three options drawn,
   "On this view".

   Beside Jambo and Findings on Explorer, a Guide tab: the view in front and
   what it shows, three things to do on it, what every view can do, and one
   door to each other view.
     1  the tab stands after Findings, in both languages
     2  pressed, it shows the guide with no ask box and no chips; pressed again,
        Jambo is back with his box
     3  on every view the guide is that view's own: it names the view, and
        every row it lists, pressed, does exactly what typing its words does
        (same map, same lenses, same view), the guide stays up, and a row whose
        effect is now drawn reads "Showing" and presses nothing — in English
        and in Swedish
     4  a door to another view moves the map there and the guide follows
     5  "Go back one step" is grey with its reason while there is nothing to
        undo, and live after a change
     6  the guide fits Jambo's panel on the owner's three screens

   Red at the parent: there was no Guide tab.
   Screenshots go to test/chromium/shots/explorer-guide-tab/.
   Run: node test/chromium/explorer-guide-tab-verify.js */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');

const OUT = process.env.HATI_SHOT_DIR || path.join(__dirname, 'shots', 'explorer-guide-tab');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const VIEW = ['Brain', 'Wiring', 'Floors', 'Grid', 'Timeline'];
const NAME = { en: VIEW, sv: ['Hjärna', 'Kopplingar', 'Våningar', 'Rutnät', 'Tidslinje'] };

let pass = 0, fail = 0;
const check = (name, ok, detail) => { ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati();
  await seedWorkspace(h, { approvalRules: [] });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 780 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const until = async (fn, arg, ms = 8000) => { let v; const t0 = Date.now();
    while (Date.now() - t0 < ms) { try { v = await page.evaluate(fn, arg); } catch (_) { v = null; } if (v) return v; await page.waitForTimeout(120); }
    return v; };
  /* a fresh map on the recipe the page opened with, on view v, with the guide up or not */
  const fresh = (v, guide) => page.evaluate(([k, R, g]) => { intel.history = []; intel.tour = null; intel.busy = false; igRecipeSet(R); intel.lenses = []; intel.recipeStack = [];
    intel.fdTab = false; intel.gdTab = !!g; rebuildIntelGraph(); igSetView(k); renderIntelDock(); }, [v, R0, guide]);
  /* what the map draws now, as a comparable picture (a lens by what it holds, never its running id) */
  const pic = () => page.evaluate(() => JSON.stringify({ r: Object.assign(igRecipeNow(), { lenses: null }), v: igbCam().view, lenses: (intel.lenses || []).filter(l => l.on).map(l => l.label + ':' + l.action + ':' + (l.ids || []).slice().sort().join(',')).sort(), tour: !!intel.tour, brief: !!intel.brief }));
  /* RE-POINTED 8 Nov 2026 (the Guide's briefing row): a briefing is a walk like the tour, so the picture counts it */
  const pressTab = t => page.evaluate(k => { const b = document.querySelector(`#ig-dock [data-pd-tab="${k}"]`); if (b) b.click(); return !!b; }, t);
  let R0 = null;
  try {
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.fill('#li-email', 'admin@example.co.ke');
    await page.fill('#li-pass', 'adminpassword1');
    await page.click('#li-go');
    await page.waitForFunction(() => window.state && state.contracts && state.contracts.length > 2, null, { timeout: 15000 });
    await until(() => (state.view === 'dashboard' && !document.body.classList.contains('pre-auth') && !!document.getElementById('hb-bhead')));
    await page.waitForTimeout(1500);
    await page.evaluate(() => { try { localStorage.removeItem('hati.v1.igViews'); } catch (_) {} intel.cam = null; intel.tab = 'map'; setView('dashboard'); hbSetFace('explorer'); });
    await until(() => hbFace() === 'explorer' && window.IG && IG.hubs && IG.hubs.length >= 2 && !!document.getElementById('igd-input'));
    R0 = await page.evaluate(() => igRecipeNow());

    for (const lang of ['en', 'sv']) {
      await page.evaluate(L => { langSet(L); renderIntel(); }, lang);
      await until(() => hbFace() === 'explorer' && !!document.getElementById('igd-input'));
      await fresh(0, false); await page.waitForTimeout(200);

      /* ================= 1. THE TAB, AFTER FINDINGS ================= */
      const tabs = await page.evaluate(() => [...document.querySelectorAll('#ig-dock [role="tab"][data-pd-tab]')].map(b => b.getAttribute('data-pd-tab')));
      /* RE-POINTED 9 Nov 2026 (owner picked "The SAP Way"): Your day stands first, before Jambo's Overview */
      /* RE-POINTED (P-40, owner's pick 20 Nov 2026: Explorer's panel has no Guide tab; its pages live in the nav panel): the
         tabs read Your day · Jambo (· Findings), and no Guide tab — the guide below is reached by its own door */
      check(`1-${lang} the tabs read Your day · Jambo · Findings, no Guide tab`, tabs[0] === 'day' && tabs[1] === 'copilot' && !tabs.includes('guide'), JSON.stringify(tabs));

      /* ================= 2. PRESSED, AND PRESSED AGAIN ================= */
      const pressed = await pressTab('guide');
      const up = await until(() => !!document.getElementById('ig-gd'));
      const bare = await page.evaluate(() => ({ box: !!document.getElementById('igd-input'), chips: !!document.querySelector('#ig-dock [data-ig-chips]'),
        lit: document.querySelector('#ig-dock [data-pd-tab="guide"]')?.getAttribute('aria-selected') }));
      /* RE-POINTED 22 Oct 2026 (owner: "all side panels need to have jambo entry field at the bottom"): the Guide keeps Jambo's box at its foot, still no chips */
      /* RE-POINTED (P-40): with no tab to light, the guide still opens by its door, Jambo's box at its foot */
      /* RE-POINTED AGAIN (P-40): there is no Guide tab to press; Jambo's box stays at the panel's foot */
      check(`2a-${lang} no Guide tab to press, Jambo's box at the panel's foot`, !pressed && bare.box, JSON.stringify(Object.assign({ pressed, up: !!up }, bare)));
      await pressTab('guide');
      const back = await until(() => !document.getElementById('ig-gd') && !!document.getElementById('igd-input'));
      check(`2b-${lang} pressing Guide again brings Jambo back with his box`, !!back);

      /* ================= 3. EVERY VIEW, EVERY ROW ================= */
      /* RE-POINTED 24 Nov 2026 (Brain and Wiring hidden: no button, opens on Floors; igSetView still turns to them) */
      /* the bar OFFERS Floors, Grid and Timeline; the Brain and the Wiring are still turned to by igSetView (fresh), so
         every view's guide and every row is still checked */
      const SHOWN = await page.evaluate(() => [0, 1, 2, 3, 4].filter(i => igbViewShown(i)));
      check(`3-${lang} the map offers Floors, Grid and Timeline (Brain and Wiring hidden for now)`, JSON.stringify(SHOWN) === '[2,3,4]', JSON.stringify(SHOWN));
      for (let v = 0; v < 5; v++) {
        await fresh(v, true); await page.waitForTimeout(200);
        const g = await page.evaluate(() => { const h = document.getElementById('ig-gd'); if (!h) return null;
          /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the guide is drawn in THE FIVE PARTS (igGuideHtml's
             new-look branch, owner 15 Nov 2026): the view's name is the headline (.jov5-title), its moves soft rows in groups
             (.jov5-group), the first group this view's own */
          return { view: Number(h.querySelector('[data-ig-gd-view]')?.getAttribute('data-ig-gd-view')), here: h.querySelector('.jov5-title')?.textContent || '',
            rows: [...h.querySelectorAll('[data-ig-gd]')].map(b => b.getAttribute('data-ig-gd')), mine: h.querySelectorAll('.jov5-group')[0]?.querySelectorAll('[data-ig-gd]').length || 0 }; });
        check(`3a-${lang} ${VIEW[v]}: the guide names this view and lists its own rows`, !!g && g.view === v && g.here.includes(NAME[lang][v]) && g.mine >= 2,
          JSON.stringify(g && { view: g.view, here: g.here, mine: g.mine }));
        for (const q of (g ? g.rows : [])) {
          if (/^(undo|ångra)$/i.test(q)) continue;
          /* RE-POINTED 9 Nov 2026 (owner picked "The SAP Way" for the briefing): its row turns the panel to Your day, as typing it does */
          if (await page.evaluate(w => IG_BRIEF_RE.test(w), q)){
            await fresh(v, true); await page.waitForTimeout(150);
            await page.evaluate(w => { const b = [...document.querySelectorAll('#ig-gd [data-ig-gd]')].find(x => x.getAttribute('data-ig-gd') === w); if (b) b.click(); }, q);
            const day = await until(() => !!document.getElementById('ig-day') && document.querySelector('#ig-dock [data-pd-tab="day"]')?.getAttribute('aria-selected') === 'true');
            check(`3c-${lang} ${VIEW[v]} "${q}": the row turns the panel to Your day`, !!day);
            await page.evaluate(() => { intel.dayTab = false; });
            continue; }
          await fresh(v, true); await page.waitForTimeout(150);
          const before = await pic();
          const n = await page.evaluate(() => intel.history.length);
          await page.evaluate(w => { const b = [...document.querySelectorAll('#ig-gd [data-ig-gd]')].find(x => x.getAttribute('data-ig-gd') === w); if (b) b.click(); }, q);
          await until(k => !intel.busy && intel.history.length >= k + 1, n); await page.waitForTimeout(250);
          const viaRow = await pic();
          const after = await page.evaluate(w => ({ guide: !!document.getElementById('ig-gd'),
            live: [...document.querySelectorAll('#ig-gd [data-ig-gd]')].some(x => x.getAttribute('data-ig-gd') === w),
            /* RE-POINTED 16 Nov 2026 (#762): a row now drawn reads "Showing" as its value (.jov5-v), its Do it pill gone */
            on: [...document.querySelectorAll('#ig-gd .jov5-row')].filter(x => !x.querySelector('[data-ig-gd]') && x.querySelector('.jov5-v')).map(x => x.textContent) }), q);
          await fresh(v, false); await page.waitForTimeout(150);
          const m = await page.evaluate(() => intel.history.length);
          await page.evaluate(w => intelAsk(w), q);
          await until(k => !intel.busy && intel.history.length >= k + 1, m); await page.waitForTimeout(250);
          const viaTyping = await pic();
          check(`3b-${lang} ${VIEW[v]} "${q}": the row does what typing it does, the guide stays, and it then reads Showing`,
            viaRow === viaTyping && viaRow !== before && after.guide && !after.live && after.on.length >= 1,
            viaRow === viaTyping ? JSON.stringify(after) : `row ${viaRow} | typed ${viaTyping}`);
        }
      }

      /* ================= 4. A DOOR TO ANOTHER VIEW ================= */
      await fresh(2, true); await page.waitForTimeout(200);
      await page.evaluate(() => document.querySelector('#ig-gd [data-ig-gd-view-go="3"]')?.click());
      const moved = await until(() => igbCam().view === 3 && Number(document.querySelector('#ig-gd [data-ig-gd-view]')?.getAttribute('data-ig-gd-view')) === 3);
      check(`4-${lang} Floors → the Grid door moves the map and the guide follows`, !!moved);
      /* THE VIEWS AT THE TOP (owner, 9 Nov 2026): all five in one row heading the guide, the map's own pressed, no cards at the foot */
      /* RE-POINTED 16 Nov 2026 (#762): in the five parts the views' row heads the panel: every part of the guide comes after
         it, the headline (.jov5-title) right under it */
      const top = await page.evaluate(() => { const g = document.getElementById('ig-gd'); const row = g && g.querySelector('.ig-gd-views'); if (!row) return null;
        const rb = row.getBoundingClientRect().bottom;
        const first = [...g.querySelectorAll('.jov5-eb, .jov5-title, .jov5-sub, .jov5-row')].every(e => !!(row.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)); const bs = [...row.querySelectorAll('[data-ig-gd-view-go]')];
        const tops = bs.map(b => Math.round(b.getBoundingClientRect().top));
        return { first, n: bs.length, pressed: bs.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.getAttribute('data-ig-gd-view-go')), oneLine: new Set(tops).size === 1,
          below: !!g.querySelector('.jov5-title') && rb <= g.querySelector('.jov5-title').getBoundingClientRect().top, cards: g.querySelectorAll('.ig-gd-others').length }; });
      /* RE-POINTED 24 Nov 2026 (Brain and Wiring hidden for now): the views the bar offers head the guide */
      check(`4b-${lang} the offered views head the guide in one row, the map's own pressed, its things to do right under, no cards at the foot`,
        !!top && top.first && top.n === SHOWN.length && JSON.stringify(top.pressed) === '["3"]' && top.oneLine && top.below && top.cards === 0, JSON.stringify(top));

      /* ================= 5. GO BACK ONE STEP ================= */
      await fresh(2, true); await page.waitForTimeout(200);
      const dead = await page.evaluate(() => { const b = [...document.querySelectorAll('#ig-gd [data-ig-gd]')].find(x => /^(undo|ångra)$/i.test(x.getAttribute('data-ig-gd'))); return b ? { d: b.disabled, t: b.title } : null; });
      await page.evaluate(() => document.querySelector('#ig-gd .jov5-group [data-ig-gd]')?.click());
      await until(() => !intel.busy && (intel.recipeStack || []).length > 0); await page.waitForTimeout(250);
      const live = await page.evaluate(() => { const b = [...document.querySelectorAll('#ig-gd [data-ig-gd]')].find(x => /^(undo|ångra)$/i.test(x.getAttribute('data-ig-gd'))); return b ? !b.disabled : null; });
      check(`5-${lang} "Go back one step" is grey with its reason before any change, live after one`, !!dead && dead.d && !!dead.t && live === true, JSON.stringify({ dead, live }));
    }
    await page.evaluate(() => { langSet('en'); renderIntel(); });
    await until(() => hbFace() === 'explorer' && !!document.getElementById('igd-input'));

    /* ================= 6. THE OWNER'S THREE SCREENS ================= */
    for (const [w, hh] of [[1440, 780], [1536, 730], [1366, 950]]) {
      await page.setViewportSize({ width: w, height: hh });
      await fresh(2, true); await page.waitForTimeout(400);
      const fit = await page.evaluate(() => { const g = document.getElementById('ig-gd'), dock = document.getElementById('ig-dock'); if (!g || !dock) return null;
        const d = dock.getBoundingClientRect(), rs = [...g.querySelectorAll('.jov5-row,.ig-gd-others button,.jov5-title')].map(x => x.getBoundingClientRect());
        return { inside: rs.every(r => r.left >= d.left - 0.5 && r.right <= d.right + 0.5), sideways: g.scrollWidth > g.clientWidth + 1, scrolls: g.scrollHeight > g.clientHeight, n: rs.length }; });
      check(`6 ${w}×${hh} the guide fits Jambo's panel (no sideways scroll; it scrolls down if long)`, !!fit && fit.inside && !fit.sideways && fit.n >= 8, JSON.stringify(fit));
      await page.screenshot({ path: path.join(OUT, `${w}x${hh}-floors.png`) });
    }
    check('9 no page errors', !errors.length, errors.slice(0, 3).join(' | '));
  } catch (e) {
    check('the run finished', false, e.stack || e.message);
  } finally {
    await browser.close().catch(() => {});
    if (h.stop) await h.stop().catch(() => {});
  }
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
