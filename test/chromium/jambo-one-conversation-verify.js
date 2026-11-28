/* ============================================================
   ONE JAMBO CONVERSATION EVERYWHERE (owner, 21 Oct 2026: "Jambo keeps ONE
   conversation across the whole app … a question asked on Home, in Settings,
   in the side panel or beside a list all appears in the same conversation
   wherever Jambo is opened"; reverses "a new page or contract is fresh")
   ============================================================
   Driven in a real browser, as an admin:
     1  a question asked in Home's panel is in Settings' panel and in the side
        panel (on a page with no panel of its own), and it says what it read
     2  the reverse: a question asked in Settings' panel is in Home's panel and
        the side panel; one asked in the side panel is on Home and in Settings
     3  ONE PLACE AT A TIME: while Home's panel shows the conversation, no other
        host has a turn drawn
     4  another contract on Home's paper keeps the conversation (nothing fresh)
     5  a Home answer's press shown in the side panel takes you to Home and
        presses there; a Settings answer's press shown on Home goes to Settings
     6  Clear in the side panel clears the one conversation everywhere
     7  the owner's three screens: Home's panel, Settings' panel and the side
        panel photographed with the shared conversation
   AT THE PARENT (cb1aa4ba) 1, 2, 4 and 6 FAIL: three separate conversations.
     node test/chromium/jambo-one-conversation-verify.js
   ============================================================ */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const H = require('../helpers');

const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const OUT = path.join(process.env.HATI_SHOT_DIR || path.join(__dirname, 'shots'), 'jambo-one-conversation');
let failures = 0;
const check = (name, pass, detail) => {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
  if (!pass) failures++;
};
const SCREENS = [[1440, 780], [1536, 730], [1366, 950]];
const CONTRACTS = [
  H.fixtureContract('MK-C1', 'Raw Material Supply Agreement', 'Nandi Dairy', H.FOLDER_A, 800000, 'Under Review'),
  H.fixtureContract('MK-C2', 'Office lease', 'Britam Properties', H.FOLDER_B, 4e6, 'Signed'),
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await H.startHati({ HATI_AGENTS_AUTO: 'off' });
  await H.seedWorkspace(h, { contracts: CONTRACTS, approvalRules: [] });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 780 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));
  /* A WAIT ASKS FOR THE STATE, BOUNDED */
  const until = async (fn, arg, ms = 8000) => { const end = Date.now() + ms;
    while (Date.now() < end) { const v = await page.evaluate(fn, arg).catch(() => null); if (v) return v; await new Promise(r => setTimeout(r, 100)); } return null; };
  const shot = n => page.screenshot({ path: path.join(OUT, n + '.png') }).catch(() => {});
  const txt = sel => page.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ') : ''; }, sel);
  const quiet = () => until(() => !(window.intel && intel.busy) && !(window.ai && ai.busy) ? true : null, null, 15000);
  /* Home: the Board, its panel open on the conversation */
  const toHome = async () => {
    await page.evaluate(() => { setView('dashboard'); if (window.hbFace && hbFace() !== 'board') hbSetFace('board'); intel.dockOpen = true; renderIntelDock(); });
    await until(() => !!document.getElementById('igd-input'), null, 8000);
  };
  /* RE-POINTED 2 Nov 2026 (round 7's PR): a contract just opened may draw Jambo's panel again as it settles (its
     arrival's own repaint), so the conversation is reopened until it is up — Settings' own step below does the same */
  const homeTalk = async () => { await quiet();
    await until(() => { if (window.pdTalkReopen && !(window.pdTalkShows && pdTalkShows())) pdTalkReopen(); return window.pdTalkShows && pdTalkShows() ? true : null; }, null, 6000);
    await quiet(); };
  const ST_FEED = '#ins-panel [data-jt-talk]';
  const toSettings = async () => {
    await page.evaluate(() => setView('team'));
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): Settings' Jambo is the list pages' panel (#ins-panel,
       box #jl-q, its conversation the panel's talk [data-jt-talk]), no longer its own #st-side / #st-jb-feed */
    await until(() => state.view === 'team' && !!document.querySelector('#ins-panel #jl-q'), null, 8000);
    /* the page may draw again as it settles (a docked panel): reopen until the conversation is up */
    await until(() => { if (window.jlTalkPress && !(window.jlTalkShows && jlTalkShows())) jlTalkPress(); const T = document.querySelector('#ins-panel [data-jt-talk]'); return T && !T.hidden && window.jlTalkShows && jlTalkShows() ? true : null; }, null, 6000);
  };
  const toSide = async () => {
    await page.evaluate(() => { setView('brain'); });
    await until(() => state.view === 'brain' ? true : null, null, 6000);
    await page.evaluate(() => openAI());
    await until(() => document.getElementById('ai-panel').classList.contains('open') ? true : null, null, 4000);
  };
  try {
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
    await until(() => window.state && state.contracts && state.contracts.length >= 2 ? true : null, null, 20000);
    await page.keyboard.press('Escape').catch(() => {});
    await page.evaluate(() => { if (langId() !== 'en') langSet('en'); });

    /* ===== 1 · ASKED ON HOME ===== */
    await toHome();
    await page.fill('#igd-input', 'QHOME which contracts end soon');
    await page.press('#igd-input', 'Enter');
    await quiet(); await homeTalk();
    const home1 = await until(() => /QHOME/.test((document.getElementById('ig-dock') || {}).textContent || '') ? true : null, null, 8000);
    check('1a the question is in Home\'s panel', !!home1);
    await toSettings();
    const st1 = await until(() => { const f = document.querySelector('#ins-panel [data-jt-talk]'); return f && /QHOME/.test(f.textContent) ? f.textContent.replace(/\s+/g, ' ').slice(0, 200) : null; }, null, 6000);
    check('1b the same question is in Settings\' panel', !!st1, st1);
    await shot('settings-1440x780');
    await toSide();
    const side1 = await until(() => { const f = document.getElementById('ai-feed'); return f && /QHOME/.test(f.textContent) ? f.textContent.replace(/\s+/g, ' ').slice(0, 300) : null; }, null, 6000);
    check('1c and in the side panel, on a page with no panel of its own', !!side1, side1);
    const read1 = await page.evaluate(() => [...document.querySelectorAll('#ai-feed [data-ai-read]')].map(x => x.textContent.trim()));
    check('1d Home\'s answer says what it read there', read1.some(t => /^Read from/.test(t)), JSON.stringify(read1));
    await shot('side-1440x780');

    /* ===== 2 · THE REVERSE ===== */
    await page.fill('#ai-input', 'QSIDE how many drafts');
    await page.press('#ai-input', 'Enter');
    await quiet();
    await page.evaluate(() => closeAI());
    await toSettings();
    /* RE-POINTED 27 Oct 2026 (owner: "roll out the jambo capabilities from the board's jambo to all the jambos"): the
       settings finder's free answer (its press, part 5) is Overview's; typed on Jambo's tab it would go to the chat */
    await page.evaluate(() => { try { jlTalkBack(); } catch (_) {} });
    /* RE-PINNED 28 Oct 2026 ("Door above the box"): the free reader, asked as a chip asks */ await page.fill('#jl-q', 'QSET signing limit');
    /* RE-POINTED 16 Nov 2026 (#762): Settings' box is the list panel's (#jl-q); asked as a chip asks it, its reader
       (jlAsk) asks Settings' one finder (stFind) first */
    await H.chipEnter(page, '#jl-q');
    const st2 = await until(() => { const f = document.querySelector('#ins-panel [data-jt-talk]'); return f && /QSET/.test(f.textContent) && /QSIDE/.test(f.textContent) ? true : null; }, null, 6000);
    check('2a in Settings: its own question and the side panel\'s, one conversation', !!st2, (await txt(ST_FEED)).slice(0, 300));
    await toHome(); await homeTalk();
    const home2 = await until(() => { const t = (document.getElementById('ig-dock') || {}).textContent || ''; return /QSET/.test(t) && /QSIDE/.test(t) && /QHOME/.test(t) ? true : null; }, null, 6000);
    check('2b on Home: Settings\' and the side panel\'s questions with its own', !!home2, (await txt('#ig-dock')).slice(0, 300));
    await shot('home-1440x780');

    /* ===== 3 · ONE PLACE AT A TIME ===== */
    const places = await page.evaluate(() => ({ dock: document.querySelectorAll('#ig-dock .jb-turn').length,
      side: document.querySelectorAll('#ai-feed .jb-turn, #ai-feed .ai-msg').length, list: document.querySelectorAll('#jl-feed .jb-turn').length,
      ids: (() => { const seen = {}; let dup = 0; document.querySelectorAll('canvas[id]').forEach(c => { if (seen[c.id]) dup++; seen[c.id] = 1; }); return dup; })() }));
    check('3 shown on Home, the conversation is drawn there only; no canvas id twice', places.dock > 0 && !places.side && !places.list && !places.ids, JSON.stringify(places));

    /* ===== 4 · ANOTHER CONTRACT KEEPS IT ===== */
    await page.evaluate(() => pdOpenOnHome('MK-C2', 'copilot'));
    await until(() => window.intel && intel.paper && intel.paper.id === 'MK-C2' ? true : null, null, 8000);
    await homeTalk();
    const paper = await until(() => /QHOME/.test((document.getElementById('ig-dock') || {}).textContent || '') ? true : null, null, 6000);
    check('4 another contract on Home\'s paper keeps the one conversation', !!paper, (await txt('#ig-dock')).slice(0, 200));

    /* ===== 5 · A PRESS AWAY FROM ITS HOST ===== */
    /* RE-POINTED 16 Nov 2026 (#762): Settings' answers are born in the list panel there (born "jl" on Settings, the
       finder's cards) as well as the old side ("st") */
    /* the finder's answer asked in Settings' new-look box is pushed into the one conversation (aiPush) carrying the
       settings cards (.st-jb-cards), each its own door — that card's press is the one asked of here */
    const ST_TURN = '#ig-dock .jb-turn:is([data-jb-born="st"], [data-jb-born="jl"]) button, #ig-dock .jb-turn .st-jb-cards button';
    const stBtn = await page.evaluate(sel => { const b = document.querySelector(sel); return b ? (b.textContent || '').trim() : null; }, ST_TURN);
    if (stBtn) {
      await page.click(ST_TURN);
      const went = await until(() => state.view === 'team' ? true : null, null, 6000);
      check('5a a Settings answer\'s press shown on Home takes you to Settings and presses there', !!went, stBtn);
    } else check('5a (no Settings answer carried a press to try)', false, (await txt('#ig-dock')).slice(0, 200));
    await toSide();
    const igBtn = await page.evaluate(() => { const b = document.querySelector('#ai-feed .jb-turn[data-jb-born="ig"] button'); return b ? (b.textContent || '').trim() : ''; });
    if (igBtn) {
      /* the press must be SEEN before it is pressed: asked for, bounded; when it never shows, the FAIL line carries the
         evidence (its rect, the first ancestor that hides it, what covers its middle, the side panel's state) */
      const shown = await until(() => { const b = document.querySelector('#ai-feed .jb-turn[data-jb-born="ig"] button'); if (!b) return null;
        const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
        return r.width > 0 && r.height > 0 && cs.visibility === 'visible' ? true : null; }, null, 6000);
      if (!shown){
        const why = await page.evaluate(() => { const b = document.querySelector('#ai-feed .jb-turn[data-jb-born="ig"] button'); if (!b) return { btn: null };
          const r = b.getBoundingClientRect(); let hider = null;
          for (let n = b; n && n !== document.documentElement; n = n.parentElement){ const cs = getComputedStyle(n), rr = n.getBoundingClientRect();
            if (cs.display === 'none' || cs.visibility !== 'visible' || rr.width === 0 || rr.height === 0 || n.hidden){ hider = { tag: n.tagName, id: n.id, cls: String(n.className).slice(0, 120), display: cs.display, vis: cs.visibility, w: rr.width, h: rr.height, hidden: !!n.hidden }; } }
          const top = r.width && r.height ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
          const P = document.getElementById('ai-panel');
          return { btn: b.textContent.trim().slice(0, 60), rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], hider,
            atMiddle: top ? (top.tagName + '#' + top.id + '.' + String(top.className).slice(0, 60)) : null,
            panel: P ? String(P.className) : null, embedded: typeof aiEmbeddedHere === 'function' ? aiEmbeddedHere() : 'n/a', view: state.view, open: !!(window.ai && ai.open) }; });
        check('5b a Home answer\'s press shown in the side panel is visible there to press', false, JSON.stringify(why));
      } else {
        /* AS A PERSON WOULD: the press is brought into its scroller's view, and what stands over its middle is asked for,
           bounded (the panel's slide-in, an arrival, a pop-up left open). Measured 28 Nov 2026 on GitHub: the visibility
           above passed yet page.click waited 30 s; so before pressing, the FAIL line carries what covers the press, what
           moves it (its own and its ancestors' running animations), the open pop-up, and Playwright's own reason. */
        const IG_SEL = '#ai-feed .jb-turn[data-jb-born="ig"] button';
        const hitOf = () => { const b = document.querySelector('#ai-feed .jb-turn[data-jb-born="ig"] button'); if (!b) return { btn: null };
          try { b.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (_){}
          const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
          const top = document.elementFromPoint(x, y), hit = !!(top && (top === b || b.contains(top)));
          const P = document.getElementById('ai-panel');
          const anims = (document.getAnimations ? document.getAnimations() : []).filter(a => a.effect && a.effect.target && a.effect.target.contains && a.effect.target.contains(b) && a.playState === 'running')
            .map(a => { const t = a.effect.target; return t.tagName + '#' + t.id + '.' + String(t.className).slice(0, 40) + ':' + (a.animationName || a.transitionProperty || a.constructor.name); });
          return { hit, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], vw: innerWidth, vh: innerHeight,
            atMiddle: top ? (top.tagName + '#' + top.id + '.' + String(top.className).slice(0, 60) + (top.closest('#modal-root') ? ' (in #modal-root)' : '')) : null,
            anims, modal: !!document.querySelector('#modal-root > *'), view: state.view, panel: P ? String(P.className) + ' ' + getComputedStyle(P).transform : null,
            disabled: !!(b.disabled || b.getAttribute('aria-disabled') === 'true') }; };
        let at = null; const t0 = Date.now();
        while (Date.now() - t0 < 5000){ at = await page.evaluate(hitOf).catch(e => ({ err: String(e && e.message).slice(0, 200) })); if (at && at.hit && !(at.anims || []).length) break; await new Promise(r => setTimeout(r, 100)); }
        if (!(at && at.hit)){
          check('5b a Home answer\'s press shown in the side panel can be pressed there (nothing stands over it)', false, JSON.stringify(at));
        } else {
          /* RE-POINTED 28 Nov 2026: the press is handed home (jamboForeignPress: Home first, then the same press there), and a
             press that is itself a move (a chapter, since #1041's directions) then moves on — so every view is RECORDED and
             Home must be among them, the press pressed there */
          await page.evaluate(() => { window.__jbViews = []; const sv = window.setView; if (typeof sv === 'function' && !sv.__jbRec){
            const rec = function (v){ try { window.__jbViews.push(String(v)); } catch (_){} return sv.apply(this, arguments); }; rec.__jbRec = true; window.setView = rec; } });
          const err = await page.click(IG_SEL, { timeout: 10000 }).then(() => null, e => String(e && e.message || e));
          if (err) check('5b a Home answer\'s press shown in the side panel takes the press', false,
            JSON.stringify({ at, after: await page.evaluate(hitOf).catch(() => null), playwright: err.slice(-700) }));
          else {
            const back = await until(() => (state.view === 'dashboard' || (window.__jbViews || []).includes('dashboard')) ? true : null, null, 6000);
            check('5b a Home answer\'s press shown in the side panel takes you to Home', !!back, igBtn);
          }
        }
      }
    } else console.log('NOTE  5b Home\'s answers here carried no press to try');

    /* ===== 7 · THE OWNER'S THREE SCREENS ===== */
    for (const [w, ht] of SCREENS) {
      await page.setViewportSize({ width: w, height: ht });
      await toHome(); await homeTalk(); await shot(`home-${w}x${ht}`);
      await toSettings(); await page.waitForTimeout(300); await shot(`settings-${w}x${ht}`);
      await toSide(); await page.waitForTimeout(300); await shot(`side-${w}x${ht}`);
      const side = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
      check(`7 ${w}×${ht}: the three panels photographed, nothing sideways`, side);
      await page.evaluate(() => closeAI());
    }
    await page.setViewportSize({ width: 1440, height: 780 });

    /* ===== 6 · CLEAR, EVERYWHERE ===== */
    await toSide();
    /* the side panel's own Delete conversation (#ai-clear, its head), pressed as a reader does once the panel has
       settled; where a slide still covers it the press is made on the element so the claim below is still measured */
    await until(() => { const b = document.getElementById('ai-clear'); const r = b && b.getBoundingClientRect(); return r && r.width > 0 && r.right <= innerWidth ? true : null; }, null, 4000);
    try { await page.click('#ai-clear', { timeout: 4000 }); } catch (_){ await page.evaluate(() => document.getElementById('ai-clear').click()); }
    await page.evaluate(() => closeAI());
    await toHome(); await homeTalk();
    const gone = await page.evaluate(() => !/QHOME|QSET|QSIDE/.test((document.getElementById('ig-dock') || {}).textContent || '') && intel.history.length === 0);
    await toSettings();
    /* RE-POINTED 16 Nov 2026 (#762): Settings' conversation is the list panel's talk — opened, as a reader opens it */
    await page.evaluate(() => { try { if (window.jlTalkPress) jlTalkPress(); } catch (_){} }); await page.waitForTimeout(400);
    const gone2 = await page.evaluate(() => !/QHOME|QSET|QSIDE/.test((document.querySelector('#ins-panel [data-jt-talk]') || {}).textContent || ''));
    check('6 Clear in the side panel clears the one conversation on Home and in Settings', gone && gone2, JSON.stringify({ gone, gone2 }));
  } catch (e) {
    { const m = String(e && e.stack || e); /* the call log's END says why Playwright waited (covered, not stable, not visible) */ check('the stage ran', false, m.length > 900 ? m.slice(0, 300) + ' … ' + m.slice(-600) : m); }
  } finally {
    check('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
    await browser.close().catch(() => {});
    await h.stop().catch(() => {});
    process.exit(failures ? 1 : 0);
  }
})();
