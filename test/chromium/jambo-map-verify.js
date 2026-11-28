/* JAMBO'S MAP (owner, 18 Oct 2026: "Start with MiniSearch and the map for
   30 tasks"; js/jambomap.js, vendor/minisearch-7.2.0.umd.js)

   WHAT THIS PINS, driven in a real browser on the seeded workspace
     0 the library arrives on its own, from HaTi itself, and the map is ready
     1 the Counter's box: everyday words open the page at once — "which
       contracts are expiring soon?" is the Contracts place narrowed to the
       next 90 days; "where do I change my language?" is your Language;
       "how do I set signing limits?" is the people-and-grants chapter's steps (re-pointed 28 Nov 2026, #1058)
     2 Jambo's panel beside a paper: "how do I get them to sign?" is the
       Who-signs chapter's steps, waiting for its press (re-pointed 28 Nov 2026, #1058)
     3 not sure: "approval" is a "which did you mean?" card, drawn as
       Jambo's other cards, that fits the panel on the owner's three screens;
       a press opens that page
     4 a question about the wording is NOT the map's: no card, no move
     5 in Svenska the words are read and Jambo says where he went in Svenska
     9 Explorer, the 31st task (owner, 18 Oct 2026: "add Explorer as the
       31st task"): everyday words open it from the Counter and ⌘K, and in
       Svenska
     6 nothing on the page threw
   Waits ask for the state, bounded; a part that is missing reports.
   Run: node test/chromium/jambo-map-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace } = require('../helpers');

const OUT = process.env.HATI_SHOT_DIR || path.join(__dirname, 'shots', 'jambo-map');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const SCREENS = [[1440, 780], [1536, 730], [1366, 950]];
let failures = 0;
const check = (name, pass, detail) => {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
  if (!pass) failures++;
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati();
  await seedWorkspace(h, { approvalRules: [] });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const errors = [];
  try {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 780 } })).newPage();
    page.on('pageerror', e => errors.push(e.message));
    const until = async (fn, arg, ms = 8000) => { let v; const t0 = Date.now();
      while (Date.now() - t0 < ms) { try { v = await page.evaluate(fn, arg); } catch (_) { v = null; } if (v) return v; await page.waitForTimeout(120); }
      return v; };
    /* RE-POINTED (owner, 10 Nov 2026: Home deleted): Home's box read every word through the map, drawing nothing of its own;
       the Board keeps the words it draws (jmBoardKeeps), so the map is asked from a list page's box, which does the same */
    const toCounter = async () => { await page.evaluate(() => setView('approvals')); return until(() => state.view === 'approvals' && !!document.getElementById('jl-q')); };
    /* re-pinned 27 Oct 2026: words TYPED on Home go to the brain first; this tests the free readers, asked as a chip asks (counterAsk) */
    const counterAsk = async q => { await page.evaluate(x => ((t) => { const a = typeof jamboPageWordOf === 'function' && jamboPageWordOf(t); return a ? caGo(a) : caAskAnywhere(t, { all: true }); })(x), q); };
    const onPaper = async id => { await page.evaluate(i => { setView('dashboard'); igAnalyze(i); }, id);
      return until(i => window.intel && intel.paper && intel.paper.id === i && !!document.getElementById('igd-input') && !intel.busy, id, 10000); };
    /* RE-PINNED 27 Oct 2026 (owner: "roll out the jambo capabilities from the board's jambo to all the jambos"): everything typed on a Jambo tab goes to the AI (igTalkFirst); this check is about the free readers, so it types under Overview — an answer turns the panel to his tab, and one press on it turns back */
    const panelAsk = async q => { await page.evaluate(() => { if (typeof pdTalkShows === 'function' && pdTalkShows()) { if (typeof pdTalkBack === 'function') pdTalkBack(); } }); /* asked as a chip asks: typed words are the brain's (Door above the box, 28 Oct 2026) */ await page.evaluate(w => intelAsk(w), q); await page.waitForTimeout(300); };
    const lastCard = () => page.evaluate(() => { const cs = document.querySelectorAll('#igd-feed .ca-card'); const k = cs[cs.length - 1];
      return k ? { jm: k.hasAttribute('data-jm-card'), title: ((k.querySelector('.ca-ct') || {}).textContent || '').trim(),
        btns: [...k.querySelectorAll('button')].map(b => ({ t: b.textContent.trim(), act: b.getAttribute('data-ca-act'), lead: b.classList.contains('ui-btn-primary') })) } : null; });

    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
    await page.waitForFunction(() => window.state && state.contracts && state.contracts.some(c => c.id === 'MK-B2'), null, { timeout: 20000 });

    console.log('\n0 · the library');
    const parts = await page.evaluate(() => ['jmRead', 'jmMatch', 'jmCardHtml', 'caActOf', 'caAskAnywhere'].filter(n => typeof window[n] !== 'function'));
    check('0a the map is loaded', parts.length === 0, parts.length ? 'missing ' + parts.join(', ') : null);
    if (parts.length) throw new Error('nothing to drive');
    const lib = await until(() => typeof window.MiniSearch === 'function' && [...document.scripts].some(s => /vendor\/minisearch-7\.2\.0\.umd\.js$/.test(s.src)), null, 10000);
    check('0b MiniSearch arrives on its own, served by HaTi from vendor/', !!lib);
    await toCounter();
    const ready = await page.evaluate(() => !!jmRead('which contracts are expiring soon?'));
    check('0c the map answers once it has arrived', ready);

    console.log('\n1 · the Counter\'s box');
    check('1 · on the Counter', !!(await toCounter()));
    await counterAsk('which contracts are expiring soon?');
    const exp = await until(() => state.view === 'dashboard' && !!document.getElementById('ct-place') && regState().view === 'expiring90');
    check('1a "which contracts are expiring soon?" opens the Contracts place, the next 90 days', !!exp,
      await page.evaluate(() => JSON.stringify({ view: state.view, reg: (window.regState ? regState().view : null) })));
    await page.screenshot({ path: path.join(OUT, '1a-expiring-1440x780.png') });
    await toCounter();
    await counterAsk('where do I change my language?');
    /* Language has no drawer: Settings lights its card on You, where the switch is (stYouGo) */
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): You is one list (stnPaint); the Language row is
       [data-sdd-row="lang"] in the You area (re-pointed 19 Nov 2026, f1091), lit by the one lander, as the old card was */
    const lang = await until(() => { const k = document.querySelector('[data-sdd-row="lang"], [data-st-you-card="lang"]');
      /* re-pointed 19 Oct 2026 (lane F's third pass, LAND ON IT): the card is lit by the one lander */
      return state.view === 'team' && settingsTab() === 'you' && k && k.classList.contains('is-landed') && k.getBoundingClientRect().height > 0; });
    check('1b "where do I change my language?" opens You with the Language card lit', !!lang,
      await page.evaluate(() => JSON.stringify({ view: state.view, tab: window.settingsTab ? settingsTab() : null, card: !!document.querySelector(':is([data-sdd-row="lang"], [data-st-you-card="lang"]).is-landed') })));
    await page.screenshot({ path: path.join(OUT, '1b-language-1440x780.png') });
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await toCounter();
    /* RE-POINTED 28 Nov 2026 (#1058, owner, 27 Nov 2026: "the walk me through, show me, how do I, and any other reasonable
       phrase should help you get the guidance for direction to do something"): "how do I …" is the instructor's — the
       Handbook chapter's own numbered steps, answered in the page's one conversation, free, with Walk me through it; it
       no longer opens the drawer. Typed in the list page's box (jlAsk), as a person asks it; nothing moves */
    await page.evaluate(q => jlAsk(q, { typed: true }), 'how do I set signing limits?');
    const cap = await until(() => { const hs = [...document.querySelectorAll('[data-teach-how]')].filter(x => x.getBoundingClientRect().height > 0); const k = hs[hs.length - 1];
      if (!k) return null;
      const want = teachWalkSteps(teachChapter('7.1')).length;
      return { k: k.getAttribute('data-teach-how'), steps: k.querySelectorAll('.teach-how-i').length, want, view: state.view,
        walk: [...((k.closest('.jb-turn') || k.parentElement || document).querySelectorAll('button'))].some(b => b.textContent.trim() === i18t('teach_walk')) }; });
    check('1c "how do I set signing limits?" is the people-and-grants chapter\'s steps, beside the list, nothing moved (an admin)',
      !!cap && cap.k === '7.1' && cap.steps === cap.want && cap.want > 0 && cap.walk && cap.view === 'approvals', JSON.stringify(cap));
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);

    console.log('\n2 · beside a paper');
    check('2 · MK-B2 is on the paper', !!(await onPaper('MK-B2')));
    /* RE-POINTED 28 Nov 2026 (#1058, owner, 27 Nov 2026: "… how do I, and any other reasonable phrase should help you get
       the guidance for direction to do something"): "how do I get them to sign?" beside a paper is the Who-signs chapter's
       own steps in Jambo's conversation (teachHowOf), waiting for its press — Walk me through it, the chapter — nothing
       outlined, nothing moved */
    const howBefore = await page.evaluate(() => document.querySelectorAll('#igd-feed [data-teach-how]').length);
    await panelAsk('how do I get them to sign?');
    const slCard = await until(n0 => { const hs = [...document.querySelectorAll('#igd-feed [data-teach-how]')]; const k = hs[hs.length - 1];
      if (!k || hs.length <= n0) return null;
      const turn = k.closest('.jb-turn') || k.parentElement;
      return { k: k.getAttribute('data-teach-how'), steps: k.querySelectorAll('.teach-how-i').length, want: teachWalkSteps(teachChapter('4.3')).length,
        btns: [...turn.querySelectorAll('button')].map(b => b.textContent.trim()).filter(Boolean), walk: i18t('teach_walk'), read: i18t('teach_read'),
        marked: !!document.querySelector('.teach-mark') }; }, howBefore, 6000);
    check('2a "how do I get them to sign?" is the Who-signs chapter\'s steps', !!slCard && slCard.k === '4.3' && slCard.want > 0 && slCard.steps === slCard.want, JSON.stringify(slCard));
    check('2b it waits for its press: Walk me through it and the chapter, nothing outlined', !!slCard && slCard.btns.includes(slCard.walk) && slCard.btns.includes(slCard.read) && !slCard.marked,
      JSON.stringify(slCard && slCard.btns));
    check('2c nothing moved: still on the paper', await page.evaluate(() => state.view === 'dashboard' && intel.paper && intel.paper.id === 'MK-B2'));

    console.log('\n3 · not sure');
    await panelAsk('approval');
    await until(() => { const cs = document.querySelectorAll('#igd-feed .ca-card'); const k = cs[cs.length - 1]; return k && k.hasAttribute('data-jm-card'); }, null, 6000);
    const pick = await lastCard();
    const pickWant = await page.evaluate(() => ({ title: i18t('jm_pick_title'), approvals: i18t('jm_t_approvals') }));
    check('3a "approval" is a "which did you mean?" card', !!pick && pick.jm && pick.title === pickWant.title, JSON.stringify(pick));
    check('3b two or three buttons, each a task, one filled', !!pick && pick.btns.length >= 2 && pick.btns.length <= 3 && pick.btns.every(b => /^jm:/.test(b.act)) && pick.btns.filter(b => b.lead).length === 1,
      JSON.stringify(pick && pick.btns));
    for (const [w, hh] of SCREENS){
      await page.setViewportSize({ width: w, height: hh }); await page.waitForTimeout(350);
      const fit = await page.evaluate(() => { const cs = document.querySelectorAll('#igd-feed [data-jm-card]'); const k = cs[cs.length - 1]; if (!k) return null;
        try { k.scrollIntoView({ block: 'nearest' }); } catch (_){}
        const r = k.getBoundingClientRect(), feed = document.getElementById('igd-feed').getBoundingClientRect();
        const btns = [...k.querySelectorAll('button')].map(b => b.getBoundingClientRect());
        const hit = btns.every(b => { const el = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return el && k.contains(el); });
        return { inside: r.left >= feed.left - 1 && r.right <= feed.right + 1, noScroll: k.scrollWidth <= k.clientWidth + 1, btnsIn: btns.every(b => b.right <= r.right + 1), hit }; });
      check(`3c the card fits Jambo's panel at ${w}×${hh}, every button pressable`, !!fit && fit.inside && fit.noScroll && fit.btnsIn && fit.hit, JSON.stringify(fit));
      await page.screenshot({ path: path.join(OUT, `3-which-did-you-mean-${w}x${hh}.png`) });
    }
    await page.setViewportSize({ width: 1440, height: 780 }); await page.waitForTimeout(300);
    const btn = pick && pick.btns.find(b => b.act === 'jm:approvals');
    if (btn){
      await page.locator('#igd-feed [data-jm-card] [data-ca-act="jm:approvals"]').last().click();
      check('3d a press on "' + pickWant.approvals + '" opens Approvals', !!(await until(() => state.view === 'approvals')));
    } else check('3d a press opens its page (no "approvals" button to press)', false, JSON.stringify(pick && pick.btns));

    console.log('\n4 · a question about the wording is not the map\'s');
    await onPaper('MK-B2');
    /* RE-POINTED 21 Oct 2026 (one Jambo conversation everywhere): another contract draws the whole conversation,
       so the cards counted are the ones said AFTER this question was asked */
    const before = await page.evaluate(() => intel.history.length);
    const said = await page.evaluate(() => jmRead('what does clause 7 say about liability?'));
    check('4a the map answers null', said === null, JSON.stringify(said));
    await panelAsk('what does clause 7 say about liability?');
    await until(() => !intel.busy, null, 10000);
    const after = await page.evaluate(n => ({ cards: [...document.querySelectorAll('#igd-feed .jb-turn[data-jb-turn]')].filter(t => Number(t.getAttribute('data-jb-turn')) >= n && t.querySelector('[data-jm-card]')).length, view: state.view, paper: intel.paper && intel.paper.id }), before);
    check('4b no card from the map, and nothing moved', after.cards === 0 && after.view === 'dashboard' && after.paper === 'MK-B2', JSON.stringify(after));

    console.log('\n5 · in Svenska');
    await page.evaluate(() => window.langSet('sv'));
    await page.waitForTimeout(300);
    await onPaper('MK-B2');
    await panelAsk('vilka avtal löper ut snart?');
    const sv = await until(() => state.view === 'dashboard' && !!document.getElementById('ct-place') && regState().view === 'expiring90'
      ? intel.history.filter(m => m.role === 'assistant').slice(-1)[0].text : null);
    const svWant = await page.evaluate(() => i18t('jm_go_expiring'));
    check('5a "vilka avtal löper ut snart?" opens the next 90 days', !!sv);
    check('5b and Jambo says it in Svenska', sv === svWant && /dagar/.test(svWant), JSON.stringify({ sv, svWant }));
    await page.evaluate(() => window.langSet('en'));

    /* 7 RE-POINTED 29 Oct 2026 (round 1 "The Legora way", owner's yes): ⌘K puts the hand in Jambo's box; on Home "/"
       is that box's own list of places. The sentence-to-task reading the old ⌘K list showed is the box's (5a above). */
    console.log('\n7 · ⌘K');
    await toCounter();
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+K' : 'Control+K');
    /* RE-POINTED 19 Nov 2026 (the launchpad, owner: "1, yes"): ⌘K opens the jump window in the middle, its box has the hand */
    const k7 = await until(() => { const a = document.activeElement; return document.getElementById('cmd-palette') && a && a.id === 'cp-input' ? a.id : null; });
    check('7a ⌘K on Home opens the launchpad, the hand in its box', !!k7, String(k7));
    await page.keyboard.press('Escape');
    /* the jump list itself still reads the map's sentences (its door is "/" outside a box, off Home): opened as its door does */
    const palette = async q => { await page.evaluate(() => { const p = document.getElementById('cmd-palette'); if (p) p.remove(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); openCommandPalette(); });
      if (!(await until(() => !!document.getElementById('cp-input')))) return null;
      await page.fill('#cp-input', q); await page.waitForTimeout(250);
      return page.evaluate(() => [...document.querySelectorAll('#cp-list [data-cp-i]')].map(b => ({ text: b.innerText.replace(/\s+/g, ' ').trim(), sel: b.getAttribute('aria-selected') === 'true' }))); };
    await toCounter();
    const p2 = await palette('how do I set signing limits');
    /* rows whose TITLE is the signing limits (the "Ask Jambo: …" row only repeats the words typed) */
    const capTitle = await page.evaluate(() => i18t('jm_t_signcap'));
    const twice = (p2 || []).filter(r => r.text.startsWith(capTitle)).length;
    check('7d one row for the signing limits, never two (the map leaves the finder\'s row alone)', twice === 1, JSON.stringify(p2 && p2.slice(0, 4)));
    await page.keyboard.press('Escape');
    check('7e · MK-B2 is on the paper', !!(await onPaper('MK-B2')));
    const n0 = await page.evaluate(() => intel.history.length);
    const p3 = await palette('how do I get them to sign');
    const want3 = await page.evaluate(() => i18t('jm_t_signlink'));
    const row3 = (p3 || []).findIndex(r => r.text.includes(want3));
    check('7f "how do I get them to sign" is a row', row3 >= 0, JSON.stringify(p3 && p3.slice(0, 4)));
    if (row3 >= 0){
      await page.locator('#cp-list [data-cp-i]').nth(row3).click();
      const card = await until(n => { if (document.getElementById('cmd-palette') || intel.history.length < n + 2) return null;
        const m = intel.history[intel.history.length - 1]; return m.act && m.act.kind === 'door' && m.act.door === 'signlink' ? m.act.cid : null; }, n0, 6000);
      check('7g its press is the send-for-signing card beside the paper, waiting for its own press', card === 'MK-B2', String(card));
    }

    /* 8 RETIRED 29 Oct 2026 (round 1 "The Legora way", owner's yes): the top bar's box left; its words are read by
       Jambo's box on every page (sections 5 and 9 here) */
    console.log('\n9 · Explorer, the 31st task');
    const onExplorer = () => until(() => state.view === 'dashboard' && typeof hbFace === 'function' && hbFace() === 'explorer' && !!document.getElementById('ig-cv'));
    const whereNow = () => page.evaluate(() => JSON.stringify({ view: state.view, face: typeof hbFace === 'function' ? hbFace() : null, canvas: !!document.getElementById('ig-cv') }));
    await toCounter();
    await counterAsk('how are our contracts connected?');
    check('9a the Counter: "how are our contracts connected?" opens Explorer', !!(await onExplorer()), await whereNow());
    await page.screenshot({ path: path.join(OUT, '9a-explorer-1440x780.png') });
    await toCounter();
    const p9 = await palette('a map of all our contracts');
    const want9 = await page.evaluate(() => i18t('jm_t_explorer'));
    const row9 = (p9 || []).findIndex(r => r.text.startsWith(want9));
    check('9b ⌘K: "a map of all our contracts" is a row titled ' + want9, row9 >= 0, JSON.stringify(p9 && p9.slice(0, 4)));
    if (row9 >= 0){
      await page.locator('#cp-list [data-cp-i]').nth(row9).click();
      check('9c its press opens Explorer', !!(await onExplorer()), await whereNow());
    }
    await page.evaluate(() => window.langSet('sv')); await page.waitForTimeout(300);
    await toCounter();
    await counterAsk('visa avtalen på en karta');
    check('9d in Svenska: "visa avtalen på en karta" opens Utforskaren', !!(await onExplorer()), await whereNow());
    await page.evaluate(() => window.langSet('en')); await page.waitForTimeout(300);

    console.log('\n6 · the page');
    check('6 nothing threw', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) {
    check('the run finished', false, e && e.message);
  } finally {
    await browser.close();
    await h.stop();
  }
  console.log(`\n${failures ? failures + ' FAILED' : 'all passed'} · shots in ${OUT}`);
  process.exit(failures ? 1 : 0);
})();
