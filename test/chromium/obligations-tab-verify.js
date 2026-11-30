/* Chromium verification: OBLIGATIONS GET A HOME (owner-asked 29 Aug 2026, J-2.1)
   ============================================================
   *"i want to first understand how obligations work in HaTi. I am not sure I
   understand how I follow up on obligations per contract"*

   THE ANSWER WAS THAT THERE WAS NOWHERE TO. A contract's promises lived behind
   a card called CHECKS — the things you run BEFORE sending a contract out —
   and an obligation is the opposite: it starts mattering the day the paper is
   signed. They have a tab of their own now.

   EVERYTHING HERE IS MEASURED IN A REAL BROWSER because the claims are about
   PIXELS and PRESSES: is the fifth tab on screen, do the five fit on one line
   at a laptop width in both languages, is the amber actually amber, and does
   ticking one off in the new place move the count in the old one. jsdom
   resolves no cascade and lays nothing out, so none of it can be asked there.
   The SHAPE and the RULES are f253's; what DRAWS is here.

   Screenshots go to test/chromium/shots/obligations-tab/.
   Run: node test/chromium/obligations-tab-verify.js */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHatiWithMail, seedWorkspace } = require('../helpers');

const OUT = path.join(__dirname, 'shots', 'obligations-tab');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);

const results = [];
const check = (name, pass, detail) => {
  results.push({ name, pass: !!pass, detail: detail == null ? '' : String(detail) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail != null ? ' — ' + detail : ''}`);
};
/* RE-POINTED 14 Oct 2026 (stage 5) to the Board's Obligations view; RE-POINTED
   15 Oct 2026 to the Obligations page narrowed to the contract (below). */
/* RE-POINTED 15 Oct 2026 (owner: the contract's views went; "Obligations
   page, filtered"): every "Obligations tab" door opens the Obligations page
   narrowed to the contract (obOpenOnPage), which draws the contract's own
   table — this same painter — into #obw-one-host. Its head carries the
   counts the Board's switch carried. */
const OBP = '#obw-one-host';
/* Visible pixels, not merely present in the markup. */
const SEEN = `(el => { if (!el) return null; const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top),
    on: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' }; })`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  /* the stand-in mail provider: a duty is "Chased" only once the chase email really leaves (Deep Check R9-15, owner's
     ruling 30 Nov 2026), so the chase below needs a server that can send (as chase-many-verify, FE17-6) */
  const h = await startHatiWithMail();
  await seedWorkspace(h);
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
    /* THE CLASSIC SHAPE, STAGED (26 Sep 2026). This file measures the page as
       it draws below INS_MIN_W — the full table it was written for. At this
       window the page draws the Inspector since the owner chose it for the
       Obligations page, its contract tab; the Inspector is measured in
       four-inspectors-verify. insForce is the page's own stage door, never
       stored. */
    await page.evaluate(() => { if (typeof insForce === 'function') insForce(false); });

    /* ---- THE FIXTURE: one of every band, and one of every reason a row says
       something. The admin signed in above is the member every "mine" claim
       resolves against, so the assignee is read off the live roster rather
       than typed — a name that matches nobody would make every claim below
       pass for the wrong reason. */
    const built = await page.evaluate(async () => {
      const me = currentUser();
      const day = off => { const d = new Date(); d.setDate(d.getDate() + off);
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
      const c = state.contracts.find(x => x.status === 'Signed') || state.contracts[0];
      const bare = state.contracts.find(x => x.id !== c.id) || null;
      c.obligations = [
        { id:'ob1', desc:'Quarterly volume report to the buyer', due:day(-9),
          status:'open', party:'ours', assignee:me.name, recurring:'quarterly' },
        { id:'ob2', desc:'Insurance certificate on file', due:day(3),
          status:'open', party:'ours', assignee:me.email },
        { id:'ob3', desc:'Deliver the audited accounts', due:day(400),
          status:'open', party:'theirs', assignee:'Nobody At All' },
        { id:'ob4', desc:'Countersigned annex returned', due:day(-40),
          status:'done', party:'theirs', assignee:'Nobody At All' },
      ];
      if (bare) bare.obligations = [];
      persist(c); if (bare) persist(bare);
      return { id: c.id, bare: bare ? bare.id : null, me: me.name, n: c.obligations.length };
    });
    /* persist() is DEBOUNCED at 400ms and openWorkspace re-reads the contract
       from the server, so a fixture written and opened in the same breath is
       opened before it has been saved — and the tab draws an empty book while
       the record on screen is right. Waited for, not slept past by luck. */
    await page.waitForFunction(() => !document.querySelector('#save-flag, .saving'), null, { timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(1400);
    console.log('   fixture: ' + built.id + ' — ' + built.n + ' obligations, signed in as ' + built.me);

    /* ============ 1. THE TAB IS ON SCREEN, AND IT IS THE FIFTH ============
       RE-POINTED 14 Oct 2026 (stage 5): the contract's views on the Board are
       opened on another view (History) so that section 2 can PRESS the
       Obligations one, as it pressed the room's tab. */
    await page.evaluate(id => roomOpenAt(id, 'oblig'), built.id);
    await page.waitForFunction(sel => !!document.querySelector(sel + ' .obt-row'), OBP, { timeout: 8000 }).catch(() => {});
    const row = await page.evaluate(`(() => {
      const chip = document.querySelector('#obw-only');
      const host = document.querySelector(${JSON.stringify(OBP)});
      return { view: state.view, chip: chip ? chip.textContent.replace(/\\s+/g, ' ').trim() : '', cid: host ? host.getAttribute('data-ins-cid') : null };
    })()`);
    check('the door opens the Obligations page, narrowed to this contract by its chip',
      row.view === 'obligations' && row.cid === built.id && row.chip.length > 0, JSON.stringify(row));

    /* ---- THE COUNT, AND THE ONE THING IT COLOURS ---- */
    const cnt = await page.evaluate(`(() => {
      const host = document.querySelector(${JSON.stringify(OBP)});
      const cap = host && host.querySelector('.obt-cap'), over = host && host.querySelector('.obt-over');
      return { text: cap ? cap.textContent.trim() : '', late: !!over, ink: over ? getComputedStyle(over).color : '' };
    })()`);
    check('the head carries the OUTSTANDING count, not the total',
      /\b3\b/.test(cnt.text), `${cnt.text} (the fourth is done)`);
    check('and the overdue count is amber, because something is overdue',
      cnt.late === true && cnt.ink !== 'rgb(0, 0, 0)', `${cnt.ink}`);

    /* ============ 2. THE PANE, AND ITS BANDS ============================= */
    await page.screenshot({ path: path.join(OUT, '01-obligations-tab.png') });
    const pane = await page.evaluate(`(() => {
      const seen = ${SEEN};
      const host = document.querySelector(${JSON.stringify(OBP)});
      if (!host) return { mounted: false };
      const bands = [...host.querySelectorAll('.obt-band')].map(b =>
        (b.textContent || '').replace(/\\s+/g, ' ').trim());
      return { mounted: true, box: seen(host),
        bands, rows: host.querySelectorAll('.obt-row').length,
        unowned: host.querySelectorAll('.obt-unowned').length,
        overCap: (host.querySelector('.obt-over') || {}).textContent,
        wide: Math.round(host.getBoundingClientRect().width),
        pageWide: Math.round(document.getElementById('content-scroll').clientWidth) };
    })()`);
    check('the pane mounts and draws every obligation',
      pane.mounted && pane.rows === 4, `${pane.rows} rows`);
    /* RE-POINTED 27 Sep 2026 (T3): this counted three headings, which held
       only in a month's last days (the "due in three days" row then fell into
       the next calendar month); since the band became the next 30 days it
       failed every day. The claim is the four, NAMED, in order. */
    check('banded overdue · next 30 days · later · completed, and no empty heading',
      pane.bands.length === 4 && /^Overdue/.test(pane.bands[0]) && /next 30 days/.test(pane.bands[1])
        && /^Later/.test(pane.bands[2]) && /^Completed/.test(pane.bands[3]),
      pane.bands.join(' | '));
    check('ONE FULL-WIDTH CARD — it takes the room’s own measure',
      pane.box && pane.box.w > 700, `${pane.wide} of ${pane.pageWide}`);
    check('the head says how many are late, and nothing else is coloured',
      /1/.test(pane.overCap || ''), pane.overCap);

    /* "NOBODY OWNS THIS" — the cheapest fix in the whole job, and it must be
       on the row it is true of and on no other. Two obligations name a
       stranger; only the one still open can still be chased.
       RE-POINTED IN PLACE (27 Sep 2026, the owner's list): both of them are
       obligations the OTHER SIDE owes, and one of theirs always has an owner —
       them. This claim asserted the tag on theirs, which is the fault the
       owner reported ("every obligation the other side owes carries 'Nobody
       owns this' beside the counterparty's name"). It is drawn on OUR
       unowned duty only (f411 3a; narrow-pages-verify 1b). */
    check('"nobody owns this" is never drawn on an obligation they owe — open or closed',
      pane.unowned === 0, `${pane.unowned} found`);

    /* ============ 3. COMPLETING GOES THROUGH THE ONE VERB ================
       Since J-2.2 the press asks two questions first — the day it was done and
       an optional reference — and the DIALOG presses the verb. Driven through
       rather than short-circuited, because the whole claim is that one press
       on this tab moves the record and every count that follows it. */
    const before = await page.evaluate(id =>
      (getContract(id).obligations.find(o => o.id === 'ob2') || {}).status, built.id);
    await page.evaluate(sel => {
      const rows = [...document.querySelectorAll(sel + ' .obt-row')];
      const r = rows.find(x => x.getAttribute('data-obt-row') === 'ob2');
      r.querySelector('[data-obt-toggle]').click();
    }, OBP);
    await page.waitForTimeout(500);
    const dlg = await page.evaluate(`(() => {
      const seen = ${SEEN};
      const at = document.getElementById('od-at');
      /* A pop-up's date wears HaTi's face (SAP pop-ups, 10 Oct 2026): the box
         seen is the face beside the real one, which holds the value. */
      const face = at && at.dataset.dp === '1' ? at.nextElementSibling : at;
      return { on: !!(face && seen(face) && seen(face).on),
        value: at ? at.value : null, max: at ? at.getAttribute('max') : null,
        note: !!document.getElementById('od-note'),
        next: (document.getElementById('od-next') || {}).textContent || '' };
    })()`);
    check('completing asks when it was done, defaulting to today',
      dlg.on === true && dlg.value === dlg.max, JSON.stringify({ v: dlg.value, max: dlg.max }));
    check('…and offers a reference, and nothing else',
      dlg.note === true && dlg.next === '', 'ob2 is a one-off, so no next instance is promised');
    await page.evaluate(() => { document.getElementById('od-note').value = 'REF/2026/118'; });
    await page.click('#od-go');
    await page.waitForTimeout(800);
    const after = await page.evaluate(([id, P, T]) => {
      const c = getContract(id);
      const o = c.obligations.find(x => x.id === 'ob2');
      const n = document.querySelector(P + ' .obt-cap');
      const trail = (c.audit || []).filter(a => a.action === 'Obligation').length;
      return { status: o.status, at: o.completedAt || '', by: o.completedBy || '',
        note: o.completedNote || '', count: n ? (n.textContent.match(/\d+/) || ['none'])[0] : 'none',
        rows: document.querySelectorAll(P + ' .obt-row').length,
        done: [...document.querySelectorAll(P + ' .obt-band')]
          .some(b => /Completed|Avklarade/.test(b.textContent)), trail };
    }, [built.id, OBP, '']);
    check('a press on the new tab completes it on the RECORD',
      before === 'open' && after.status === 'done', `${before} → ${after.status}`);
    check('…carrying the day it was done, who closed it, and the reference',
      !!after.at && !!after.by && after.note === 'REF/2026/118',
      JSON.stringify({ at: after.at, by: after.by, note: after.note }));
    check('…through the one verb, so the audit trail carries it',
      after.trail > 0, `${after.trail} obligation entries`);
    check('…and the tab’s own count follows without a reload',
      after.count === '2', after.count);
    check('…and the row moves into Completed', after.done === true, String(after.done));

    /* ============ 4. THE BELL ============================================ */
    const bell = await page.evaluate(`(() => {
      const rows = buildAlerts().filter(a => a.kind === 'obligation');
      return { n: rows.length, texts: rows.map(r => r.text),
        ids: rows.map(r => r.id) };
    })()`);
    /* ob1 is overdue and mine; ob2 was just completed; ob3 is 400 days out and
       is not mine; ob4 is done. So exactly one row, and it is the overdue one. */
    check('the bell carries the reader’s OWN obligation, inside the window only',
      bell.n === 1 && /Overdue/.test(bell.texts[0] || ''), JSON.stringify(bell.texts));
    check('and the row names the contract it is on',
      bell.ids[0] === built.id, `${bell.ids[0]} vs ${built.id}`);

    /* IT OPENS THE CONTRACT ON THE TAB IT IS ABOUT — where the reader ends up
       is the whole of question six, and a row that opens the wrong page is a
       door that lies. */
    await page.evaluate(() => setView('dashboard'));
    await page.waitForTimeout(700);
    await page.evaluate(() => { const a = buildAlerts().find(x => x.kind === 'obligation'); a.go(); });
    await page.waitForTimeout(1400);
    /* RE-POINTED 14 Oct 2026 (stage 5): the row's door (roomOpenAt 'oblig')
       lands on the Board's Obligations view of that contract. */
    await page.waitForFunction(sel => !!document.querySelector(sel + ' .obt-row'), OBP, { timeout: 8000 }).catch(() => {});
    const landed = await page.evaluate(`(() => {
      const host = document.querySelector(${JSON.stringify(OBP)});
      return { view: state.view, id: host ? host.getAttribute('data-ins-cid') : null, tab: state.view === 'obligations' ? 'oblig' : null,
        pane: !!(host && host.querySelector('.obt-row')) };
    })()`);
    check('pressing it lands on that contract’s Obligations tab',
      landed.id === built.id && landed.tab === 'oblig' && landed.pane === true,
      JSON.stringify(landed));

    /* ============ 5. A CONTRACT WITH NONE ================================ */
    if (built.bare){
      /* RE-POINTED 14 Oct 2026 (stage 5): the contract's views on the Board,
         and the Obligations view's own button pressed. */
      await page.evaluate(id => roomOpenAt(id, 'oblig'), built.bare);
      await page.waitForFunction(([sel, id]) => { const h = document.querySelector(sel); return !!h && h.getAttribute('data-ins-cid') === id && !!h.querySelector('.obt-empty, .obt-band'); }, [OBP, built.bare], { timeout: 8000 }).catch(() => {});
      const none = await page.evaluate(`(() => {
        const host = document.querySelector(${JSON.stringify(OBP)});
        return { count: !!host.querySelector('.obt-cap'),
          empty: !!host.querySelector('.obt-empty'),
          bands: host.querySelectorAll('.obt-band').length,
          text: (host.textContent || '').replace(/\\s+/g,' ').trim().slice(0, 60) };
      })()`);
      check('a contract with none draws the tab, an empty state, and NO count',
        none.count === false && none.empty === true && none.bands === 0, JSON.stringify(none));
      /* "0 outstanding" over a sentence already saying nothing is tracked is
         the same fact twice, and the second printing reads like a fault. */
      check('…and does not also say "0 outstanding" above it',
        !/0 outstanding/.test(none.text), none.text);
      await page.screenshot({ path: path.join(OUT, '02-no-obligations.png') });
    }

    /* ============ 6. THE FIVE FIT, AT A LAPTOP WIDTH, IN BOTH LANGUAGES ==
       The tab row gaining a tab is the one way this job could cost the
       contract its pixels, and Swedish is the longer language. */
    /* RE-POINTED 14 Oct 2026 (stage 5): the row the Obligations door stands
       on is the Board's contract views now, so that is the row that must fit. */
    await page.evaluate(id => roomOpenAt(id, 'oblig'), built.id);
    await page.waitForFunction(sel => !!document.querySelector(sel + ' .obt-row'), OBP, { timeout: 8000 }).catch(() => {});
    for (const [lang, w] of [['en', 1280], ['sv', 1280], ['sv', 1500]]){
      await page.setViewportSize({ width: w, height: 900 });
      await page.evaluate(l => langSet(l, { repaint: true }), lang);
      await page.waitForTimeout(900);
      /* RE-POINTED 15 Oct 2026: the line that must fit is the table's own head on the page */
      const fit = await page.evaluate(`(() => {
        const tabs = [...document.querySelectorAll('${OBP} .obt-head > *')].filter(b => b.getClientRects().length);
        const rs = tabs.map(b => b.getBoundingClientRect());
        /* one line = every piece crosses one horizontal line (a button is taller than a word) */
        const one = rs.length > 1 && Math.max(...rs.map(r => r.top)) < Math.min(...rs.map(r => r.bottom));
        return { tops: one ? [0, 0] : rs.map(r => Math.round(r.top)),
          words: tabs.map(b => (b.textContent || '').replace(/\\s+/g,' ').trim()),
          scrollsSideways: document.documentElement.scrollWidth > document.documentElement.clientWidth };
      })()`);
      check(`the table's head stays on one line at ${w}px in ${lang}`,
        fit.tops.length > 1 && new Set(fit.tops).size === 1, fit.words.join(' | '));
      check(`and the page does not scroll sideways at ${w}px in ${lang}`,
        fit.scrollsSideways === false, String(fit.scrollsSideways));
      if (lang === 'sv' && w === 1280)
        await page.screenshot({ path: path.join(OUT, '03-sv-1280.png') });
    }
    await page.evaluate(() => langSet('en', { repaint: true }));
    await page.waitForTimeout(600);

    /* ============ 7. A REPEATING DUTY OPENS THE NEXT ONE (J-2.2) ==========
       ob1 is quarterly and overdue. Completing it must open exactly one more,
       and the dialog must NAME it before the press — a product that opens a
       new instance in somebody's book silently is one that surprises them. */
    /* RE-POINTED 14 Oct 2026 (stage 5): the Board's Obligations view, through
       the door every "Obligations tab" door now opens. */
    await page.evaluate(id => roomOpenAt(id, 'oblig'), built.id);
    await page.waitForFunction(sel => !!document.querySelector(sel + ' .obt-row[data-obt-row="ob1"]'), OBP, { timeout: 8000 }).catch(() => {});
    const wasN = await page.evaluate(id => getContract(id).obligations.length, built.id);
    await page.evaluate(sel => {
      const rows = [...document.querySelectorAll(sel + ' .obt-row')];
      const r = rows.find(x => x.getAttribute('data-obt-row') === 'ob1');
      r.querySelector('[data-obt-toggle]').click();
    }, OBP);
    await page.waitForTimeout(500);
    const promised = await page.evaluate(() =>
      (document.getElementById('od-next') || {}).textContent || '');
    check('the dialog NAMES the next instance and its date before the press',
      /\d{4}-\d{2}-\d{2}/.test(promised), promised.trim() || 'nothing promised');
    await page.click('#od-go');
    await page.waitForTimeout(900);
    const series = await page.evaluate(([id, P]) => {
      const c = getContract(id);
      const first = c.obligations.find(o => o.id === 'ob1');
      const next = c.obligations.filter(o => o.seriesId === 'ob1' && o.id !== 'ob1');
      return { n: c.obligations.length, done: first.status,
        made: next.length, id: next[0] ? next[0].id : '', due: next[0] ? next[0].due : '',
        who: next[0] ? next[0].assignee : '', fresh: next[0] ? next[0].id !== 'ob1' : false,
        rows: document.querySelectorAll(P + ' .obt-row').length };
    }, [built.id, OBP]);
    check('completing it opens EXACTLY ONE next instance, with its own id',
      series.n === wasN + 1 && series.made === 1 && series.fresh === true, JSON.stringify(series));
    check('…the date the dialog promised, and the same person still owes it',
      promised.includes(series.due) && !!series.who, `${series.due} · ${series.who}`);
    check('…and the tab draws it without a reload',
      series.rows === wasN + 1, `${series.rows} rows`);
    await page.screenshot({ path: path.join(OUT, '04-series.png') });

    /* ============ 8. THE WORKLIST (J-2.3) ===============================
       The tab answers "what does THIS contract commit us to"; this answers the
       question underneath it — what is waiting on somebody now, across
       everything. Driven from the sidebar door, because a door that does not
       open is indistinguishable in the markup from one that does. */
    await page.evaluate(() => { const c = state.contracts.find(x => x.id !== state.activeId);
      if (c){ c.counterpartyEmail = 'ops@nordkust.test';
        c.obligations = [{ id: 'x1', desc: 'Deliver the audited accounts',
          due: '2026-01-01', status: 'open', party: 'theirs' },
          /* ---- A REAL ONE, SO THE CLAMP CLAIM DISCRIMINATES (M-6) ----
             Every obligation this fixture carried was four or five words, so a
             check that the date column holds one vertical passed on the unfixed
             code too — a description, not a measurement. This is the shape the
             report came off: a duty read straight out of a preferred-stock
             charter, which wraps to six lines in that column unclamped. */
          { id: 'x2', status: 'open', party: 'theirs', due: '2026-02-01',
            desc: 'Corporation shall not declare, pay or set aside dividends on any '
              + 'other class or series of stock unless the Preferred Stock first '
              + 'receives a preferential non-cumulative dividend of at least six per '
              + 'cent per annum of the applicable Original Issue Price per share' }];
        persist(c); } });
    await page.waitForTimeout(1400);
    await page.evaluate(w => { setView('counter'); ((t) => { const a = typeof jamboPageWordOf === 'function' && jamboPageWordOf(t); return a ? caGo(a) : caAskAnywhere(t, { all: true }); })(w); }, 'obligations');
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(OUT, '05-worklist.png') });
    const wl = await page.evaluate(`(() => {
      const seen = ${SEEN};
      const card = document.querySelector('.obw-card');
      const rows = [...document.querySelectorAll('.obw-table tr[data-obw-row]')];
      return { view: state.view, on: !!(card && seen(card) && seen(card).on),
        rows: rows.length,
        contracts: [...new Set(rows.map(r => r.getAttribute('data-obw-cid')))].length,
        bands: [...document.querySelectorAll('.obw-band')].map(b => b.textContent.replace(/\s+/g,' ').trim()),
        filters: document.querySelectorAll('.obw-filters [data-obw-f]').length,
        chase: document.querySelectorAll('[data-obw-chase]').length,
        sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth };
    })()`);
    check('the worklist draws, as pixels, from the sidebar door',
      wl.view === 'obligations' && wl.on === true, JSON.stringify({ v: wl.view, on: wl.on }));
    /* REVERSED IN PLACE 30 Aug 2026. This pressed the sidebar door and then
       asserted the WHOLE book was on screen — which was true only because the
       door landed on the page's default narrowing while its own badge counts
       what is LATE. A door reading 1 opened a list of 4, and the standing rule
       is that the number on a door matches the list behind it. So the door's
       arrival is asserted as the cut it names, and the claim this check was
       really making — this page lists obligations from more than one contract,
       banded — is asserted where it is true: with the state filter widened. */
    check('…and it lands on the cut its own badge counts — what is LATE',
      wl.rows >= 1 && wl.bands.length >= 1 && /Overdue|Försenad/i.test(wl.bands.join(' ')),
      `${wl.rows} rows — ${wl.bands.join(' | ')}`);
    const whole = await page.evaluate(`(() => {
      const sel = document.querySelector('.obw-filters [data-obw-f="state"]');
      sel.value = 'all'; sel.dispatchEvent(new Event('change', { bubbles: true }));
      return null;
    })()`);
    await page.waitForTimeout(500);
    const wl2 = await page.evaluate(`(() => {
      const rows = [...document.querySelectorAll('.obw-table tr[data-obw-row]')];
      return { rows: rows.length,
        contracts: [...new Set(rows.map(r => r.getAttribute('data-obw-cid')))].length,
        bands: [...document.querySelectorAll('.obw-band')].map(b => b.textContent.replace(/\s+/g,' ').trim()) };
    })()`);
    check('…listing obligations from MORE THAN ONE contract, banded by lateness',
      wl2.rows >= 2 && wl2.contracts >= 2 && wl2.bands.length >= 1,
      `${wl2.rows} rows over ${wl2.contracts} contracts — ${wl2.bands.join(' | ')}`);
    void whole;
    check('…with its five filters and no sideways scroll',
      wl.filters === 5 && wl.sideways === false, `${wl.filters} filters`);

    /* ---- THE WORKLIST READS AS A TABLE (M-6, owner-reported 31 Aug 2026) ----
       Four reports on one screenshot: no column headers, a Clear that never
       says whether anything is on, an obligation that wraps to six lines so the
       date beside it sits at a different height on every row, and a door
       nothing on the row admits to.

       MEASURED, never read: every one of these is a question about pixels. The
       clamp in particular is only answerable by comparing the DATE cell's own
       top across rows — the markup looks identical either way. */
    const tbl = await page.evaluate(() => {
      const head = [...document.querySelectorAll('.obw-table thead th')];
      const rows = [...document.querySelectorAll('.obw-table tr[data-obw-row]')];
      /* ---- MEASURED AS ROW HEIGHT, NOT AS THE CELL'S OWN TOP ----
         A table cell stretches to its row, so its top is 0 from the row's top
         on every row whatever the row's height — a check written that way
         passes on the unfixed code and is a description. What the report is
         about is that the ROWS are one height, so the date column reads down
         one vertical rhythm instead of drifting. */
      const dates = rows.map(r => {
        const td = r.querySelector('.obw-when');
        const rr = td.getBoundingClientRect(), tr = r.getBoundingClientRect();
        return { off: Math.round(rr.top - tr.top), h: Math.round(tr.height) };
      });
      const hs = dates.map(d => d.h);
      const what = rows.map(r => r.querySelector('.obw-what'));
      const clamp = what.map(w => { const cs = getComputedStyle(w);
        return cs.whiteSpace + '/' + cs.textOverflow + '/' + cs.overflow; });
      const titled = what.every(w => (w.getAttribute('title') || '').trim().length > 0);
      const whole = what.every(w => (w.getAttribute('title') || '').trim()
        .startsWith(w.textContent.trim().slice(0, 20)));
      const clear = document.getElementById('obw-clear');
      const cs = getComputedStyle(clear);
      return { cols: head.map(h => h.className), names: head.map(h => h.textContent.trim()),
        sticky: head[0] ? getComputedStyle(head[0]).position : 'no head row at all',
        cells: rows.length ? rows[0].querySelectorAll('td').length : 0,
        offs: [...new Set(dates.map(d => d.off))], heights: [...new Set(hs)],
        spread: hs.length ? Math.max(...hs) - Math.min(...hs) : -1, tallest: hs.length ? Math.max(...hs) : -1,
        clamp: [...new Set(clamp)], titled, whole,
        clearOff: clear.disabled, clearInk: cs.color, clearOn: clear.classList.contains('is-on'),
        clearTip: clear.getAttribute('title') || '' };
    });
    check('M-6 the table names its columns, one head cell per body cell',
      tbl.cols.length === tbl.cells && tbl.names.filter(Boolean).length >= 4,
      `${tbl.cols.length} heads vs ${tbl.cells} cells — ${tbl.names.join(' | ')}`);
    check('M-6 …and the head does not scroll away from the columns it names',
      tbl.sticky === 'sticky', tbl.sticky);
    /* THE REPORTED FAULT ITSELF: the date column on one vertical at every row.
       Before the clamp a long obligation wrapped to six lines, so the row grew
       and the date sat at the top of whatever height that row happened to be. */
    check('M-6 THE DATE COLUMN HOLDS ONE VERTICAL — every row is one height',
      tbl.spread === 0 && tbl.tallest <= 70,
      `spread ${tbl.spread}px, tallest ${tbl.tallest}px — heights ${tbl.heights.join(', ')}`);
    check('M-6 …because the obligation is cut to one line, with an ellipsis saying so',
      tbl.clamp.length === 1 && tbl.clamp[0] === 'nowrap/ellipsis/hidden', tbl.clamp.join(', '));
    check('M-6 …and nothing is hidden silently — the whole wording is on the row',
      tbl.titled && tbl.whole, `titled ${tbl.titled}, whole ${tbl.whole}`);
    /* CLEAR STATES ITSELF. Measured from the page's OWN DEFAULT CUT, which is
       what the reader arrives on — so the checks above (which widened State to
       'all' for the sake of having rows from two contracts) are undone first.
       That widening IS a narrowing as far as this reading is concerned, because
       State opens on `open`: comparing against 'all' rather than against the
       default would have reported the page as filtered the moment it drew. */
    await page.evaluate(() => document.getElementById('obw-clear').click());
    await page.waitForTimeout(500);
    const clearNow = await page.evaluate(() => {
      const c = document.getElementById('obw-clear');
      const before = { off: c.disabled, tip: c.getAttribute('title'),
        marked: !!document.querySelector('.obw-f.is-on') };
      const sel = document.querySelector('.obw-filters [data-obw-f="side"]');
      sel.value = 'theirs'; sel.dispatchEvent(new Event('change', { bubbles: true }));
      return before;
    });
    await page.waitForTimeout(500);
    const clearAfter = await page.evaluate(() => {
      const c = document.getElementById('obw-clear');
      const f = document.querySelector('.obw-f.is-on');
      return { off: c.disabled, on: c.classList.contains('is-on'),
        count: (c.textContent.match(/\d+/) || [''])[0],
        tip: c.getAttribute('title') || '',
        marked: !!f, markedWhich: f ? (f.querySelector('select') || {}).getAttribute?.('data-obw-f') : null };
    });
    check('M-6 CLEAR IS DEAD AND QUIET WITH NOTHING NARROWING THE LIST',
      clearNow.off === true && clearNow.marked === false && /narrow/i.test(clearNow.tip || ''),
      `disabled ${clearNow.off}, marked ${clearNow.marked} · "${clearNow.tip}"`);
    check('M-6 …and comes alive, counting, the moment a filter is on',
      clearAfter.off === false && clearAfter.on === true && clearAfter.count === '1',
      `disabled ${clearAfter.off}, accented ${clearAfter.on}, count ${clearAfter.count}`);
    check('M-6 …and the control doing the narrowing says so itself',
      clearAfter.marked === true && clearAfter.markedWhich === 'side',
      `marked ${clearAfter.markedWhich}`);
    await page.evaluate(() => document.getElementById('obw-clear').click());
    await page.waitForTimeout(500);
    const cleared = await page.evaluate(() => {
      const c = document.getElementById('obw-clear');
      return { off: c.disabled, marked: !!document.querySelector('.obw-f.is-on') };
    });
    check('M-6 …and pressing it puts the page back and stands the button down',
      cleared.off === true && cleared.marked === false,
      `disabled ${cleared.off}, still marked ${cleared.marked}`);
    await page.evaluate(`(() => {
      const sel = document.querySelector('.obw-filters [data-obw-f="state"]');
      sel.value = 'all'; sel.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await page.waitForTimeout(500);
    /* EVERY Chase sits on a row that is theirs and still open — a count would
       only pin today's fixture; this pins the rule. */
    const chaseRows = await page.evaluate(() =>
      [...document.querySelectorAll('[data-obw-chase]')].map(b => {
        const tr = b.closest('tr');
        return { side: (tr.querySelector('.obt-side') || {}).className || '',
          done: /Completed|Avklarade/.test((tr.previousElementSibling || {}).textContent || '') };
      }));
    check('and Chase is offered on a theirs row and nowhere else',
      chaseRows.length > 0 && chaseRows.every(r => /obt-side-them/.test(r.side)),
      `${chaseRows.length} chase buttons, all on theirs`);

    /* A ROW LANDS ON THE CONTRACT'S OBLIGATIONS TAB — question six, and a row
       that opened the Document tab would make the reader hunt for what they
       pressed. */
    const want = await page.evaluate(() =>
      document.querySelector('.obw-table tr[data-obw-row]').getAttribute('data-obw-cid'));
    await page.click('.obw-table tr[data-obw-row]');
    /* RE-POINTED 14 Oct 2026 (the overnight work order, step 2; was Home's
       Document on the panel's Obligations tab, 11 Oct): a row opens the
       Board's Obligations view for its contract — still the place the row is
       about. Asked of the state, bounded. */
    /* RE-POINTED 15 Oct 2026: a row opens the Obligations page narrowed to
       its contract (its own table) */
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762; the platform review, 6 Nov 2026): a duty's row opens
       on its contract's PAPER, Jambo's panel on that contract's Obligations face — the place the row is about, never the
       old narrowed page (obligation-opens-on-the-paper-verify pins the double press) */
    /* RE-POINTED 23 Nov 2026 (Duties ONE DOOR, owner: every way in lands on the contract's Duties page, the old panel tab
       never shows): the row opens its contract's Duties page in the middle (#dtp), beside that contract's Dossier */
    await page.waitForFunction(w => state.view === 'dashboard' && typeof pdContract === 'function' && pdContract() && pdContract().id === w && !!document.getElementById('dtp'), want, { timeout: 8000 }).catch(() => {});
    const back = await page.evaluate(() => ({ view: state.view, id: (typeof pdContract === 'function' && pdContract()) ? pdContract().id : null, tab: typeof pdTab === 'function' ? pdTab() : null, duties: !!document.getElementById('dtp') }));
    check('pressing a row opens that contract\'s Duties page, on its paper',
      back.view === 'dashboard' && back.id === want && back.duties && back.tab !== 'oblig', JSON.stringify(back));

    /* ---- THE CHASE RECORDS THE FACT ONCE THE MAIL HAS LEFT (RE-POINTED 30 Nov 2026, Deep Check R9-15: replaces
       "whatever the mail does") ---- */
    await page.evaluate(w => { setView('counter'); ((t) => { const a = typeof jamboPageWordOf === 'function' && jamboPageWordOf(t); return a ? caGo(a) : caAskAnywhere(t, { all: true }); })(w); }, 'obligations');
    await page.waitForTimeout(800);
    const chased = await page.evaluate(async () => {
      const b = document.querySelector('[data-obw-chase]');
      if (!b) return { none: true };
      const cid = b.getAttribute('data-obw-cid'), oid = b.getAttribute('data-obw-chase');
      b.click();
      await new Promise(r => setTimeout(r, 400));
      /* confirmDialog mounts its own overlay — #confirm-overlay — rather than
         going through openModal, so the press is found there. */
      /* RE-POINTED 19 Nov 2026 (owner's pick, Chase now is the Send screen as a reminder; f1105): on a computer the
         press opens the reminder page (#obr-pg) and its Send the reminder asks no more; the phone keeps the question */
      await new Promise(r => setTimeout(r, 400));
      const go = [...document.querySelectorAll('#confirm-overlay button, #obr-pg [data-obr-send]')]
        .find(x => /Send the reminder|Send it again/i.test(x.textContent || '') && !x.disabled);
      const asked = !!go;
      if (go) go.click();
      await new Promise(r => setTimeout(r, 1500));
      const o = (getContract(cid).obligations || []).find(x => x.id === oid) || {};
      return { asked, at: o.chasedAt || '', by: o.chasedBy || '',
        trail: (getContract(cid).audit || []).filter(a => /Chased/.test(a.detail || '')).length };
    });
    check('chasing asks first — it is the one act here that leaves the building',
      chased.asked === true, String(chased.asked));
    check('…and once the email has left, the fact is on the record',
      !!chased.at && !!chased.by && chased.trail >= 1 && h.mail.sent.length >= 1, JSON.stringify({ ...chased, mails: h.mail.sent.length }));

    check('no page errors', errors.length === 0, errors.join(' | ') || 'clean');
  } catch (e){
    check('the run completed', false, e.message);
  } finally {
    const pass = results.filter(r => r.pass).length;
    console.log(`\n${pass}/${results.length} checks passed · shots in ${OUT}`);
    await browser.close(); await h.stop();
    process.exit(pass === results.length ? 0 : 1);
  }
})();
