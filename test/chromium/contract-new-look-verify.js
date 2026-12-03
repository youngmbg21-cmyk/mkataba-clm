/* THE NEW LOOK: A CONTRACT, PART 1 (the contract round, 31 Oct 2026; the review room's "A contract"; behind the switch).
   An uploaded supply agreement with two blanks, a value over the approval rule's line, an end date that renews by itself
   and one risk read off its § 3. With the switch on, at the owner's three screens:
     1 · the Dossier as drawn: ONE line of the six stages in words (owed stages say how much), ONE sentence with its one
         link, what Jambo read, the facts each with where it was read (Value § 2, Ends § 4, Signer route, Stream filed,
         Approval § 2, Standards with its cost), then Jambo's one remark (the risk he read)
     2 · ONE row of links above Jambo's box (the paper's own: fill in · redline · share · history), not two
     3 · the notes beside the paper, only what HaTi read: the two blanks (amber, Fill in), the value (the approval rests
         on it, Approve), the end date (grey), the risk (Start redlining); each by the line it was read from (or pushed
         under the one above), none overlapping, all to the right of the paper, in the paper's order
     4 · the paper stands in the middle of the room it has, as far as its notes leave it (never nearer the page's edge
         than 40; owner's pick, the Legora way, 16 Nov 2026), its notes inside the page, and nothing goes sideways
     5 · a note's Fill in is the one Fill in door: the form opens on that blank
   And the switch off:
     6 · the old Dossier and no notes, the paper where it was
   At the parent (before this change) 1–5 fail: none of it is drawn.
   RE-POINTED 26 Nov 2026 (f1246, #1035, the owner: "For counter party contracts or 3rd party contracts, they should be filled in using their tools"; "You should negotiate or redline a contract and once you are done, you then fill in the contract"): this paper is an UPLOAD, so it is THEIR paper: its
   two blanks are theirs to fill with their own tools — no blank note, no Fill in on its paper, no form row and no
   Preamble row for them; the stages read Read · Negotiate · Fill. Sections 0, 1, 3, 5, 10, 13b and 13d say so.
   Run: node test/chromium/contract-new-look-verify.js   (pictures: CONTRACT_SHOTS=<dir>) */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace, fixtureContract } = require('../helpers');

const OUT = process.env.CONTRACT_SHOTS || path.join(__dirname, 'shots', 'contract-new-look');
const EXEC = process.env.CHROMIUM_BIN || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
let fails = 0;
const check = (name, ok, more) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${more ? ' — ' + (typeof more === 'string' ? more : JSON.stringify(more)) : ''}`); if (!ok) fails++; };
const until = async (page, fn, arg, ms = 15000) => { try { await page.waitForFunction(fn, arg, { timeout: ms }); return true; } catch (_) { return false; } };

const PARAS = [
  'This Raw Material Supply Agreement is made on [DATE] between Highland Corporate Ltd (the "Buyer") and Nandi Dairy (the "Supplier") for the supply of [GOODS] into the Buyer\'s production facilities in Kenya.',
  ['1. Supply & Specification', 'The Supplier shall supply an estimated 5000 metric tonnes per annum meeting the agreed specification and the applicable KEBS standard, delivered DDP to the Buyer\'s plant.'],
  ['2. Price & Contract Value', 'The estimated annual contract value is KES 36,000,000, based on agreed per-tonne pricing reviewed quarterly against published commodity indices. Prices are exclusive of VAT and invoices fall due within 30 days of receipt.'],
  ['3. Quality & Rejection', 'Consignments failing specification or Public Health / KEBS requirements may be rejected within 3 days of delivery, with replacement at the Supplier\'s cost.'],
  ['4. Term and Renewal', 'This agreement runs until 30 June 2027 and renews for one year unless either party gives ninety days\' notice.']
];
const HTML = '<h1>Raw Milk Collection</h1><p>Between Highland Corporate Ltd and Nandi Dairy</p>' + PARAS.map(p => Array.isArray(p) ? `<h2>${p[0].replace('&', '&amp;')}</h2><p>${p[1]}</p>` : `<p>${p}</p>`).join('');

/* what the page draws, read off the page */
const READ = () => {
  const dock = document.getElementById('ig-dock'), d = dock && dock.querySelector('.pd2-dossier');
  const facts = d ? [...d.querySelectorAll('.pd2-fact')].map(f => ({ k: f.getAttribute('data-pd2-fact'), s: f.querySelector('.pd2-s').textContent.trim(), v: f.querySelector('.pd2-v').textContent.trim() })) : [];
  const zoom = document.querySelector('#ig-paper .ig-zoom'), sheet = zoom && zoom.querySelector(':scope > .pg-sheet'), sc = document.getElementById('ig-paper-scroll');
  const host = document.getElementById('pd2-notes');
  /* RE-POINTED 6 Nov 2026 (the owner picked "The Legora Way": one group per clause): a note is a line of its clause's group;
     where it stands is its group's place (the group stands by its clause; its lines stack under its name) */
  const notes = host ? [...host.querySelectorAll('.pd2-mg-i')].map(n => { const g = n.closest('.pd2-mg'), r = n.getBoundingClientRect(), gr = g.getBoundingClientRect();
    return { tone: ([...n.classList].find(x => /^is-(owe|ask|risk|fact)$/.test(x)) || ''), k: n.querySelector('.pd2-mg-l').textContent.replace(/^[^·]*·\s*/, m => /Needs you|Worth a look|Not in the contract/.test(m) ? '' : m).trim(), top: r.top, bottom: r.bottom, gTop: gr.top, left: gr.left, right: gr.right, clause: !!n.querySelector('.pd2-mg-l b') }; }) : [];
  const anchorTop = re => { const w = document.createTreeWalker(document.getElementById('ig-canvas'), NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()){ const i = n.nodeValue.search(re); if (i >= 0){ const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); return rg.getBoundingClientRect().top; } } return null; };
  return {
    /* the stages are the card's dots now (owner picked "One card", 8 Nov 2026); their words are the dots' label */
    spine: d && d.querySelector('.pd2-spine') ? (d.querySelector('.pd2-spine').getAttribute('aria-label') || d.querySelector('.pd2-spine').textContent).replace(/\s+/g, ' ').trim() : '',
    next: d && d.querySelector('.pd2-next') ? d.querySelector('.pd2-next').textContent.trim() : '',
    nextLinks: d ? d.querySelectorAll('.pd2-card .pd2-card-go').length : 0,
    /* RE-POINTED 24 Nov 2026 (as drawn): a paper not yet read says so under its "has arrived" heading */
    /* RE-POINTED 3 Dec 2026 (dossierRead: "read" has one meaning, the clause read too): once the Clauses read lands the
       card wears the drawn READ face, whose "Then: …" sub stands above the read line — the read line is read first */
    read: d && (d.querySelector('.pd2-read') || d.querySelector('.pd2-card-sub')) ? (d.querySelector('.pd2-read') || d.querySelector('.pd2-card-sub')).textContent.trim() : '',
    facts, turn: d && d.querySelector('.pd2-turn') ? d.querySelector('.pd2-turn').textContent.trim() : '',
    rows: [...document.querySelectorAll('#ig-dock [data-ig-chips], #ig-dock .jb-ways')].filter(e => e.getBoundingClientRect().height > 0 && e.children.length).map(e => [...e.children].map(b => b.textContent.trim()).join(' · ')),
    old: !!(dock && dock.querySelector('.pd-dossier')),
    notes, sheetLeft: sheet && sc ? Math.round(sheet.getBoundingClientRect().left - sc.getBoundingClientRect().left) : null,
    sheetRight: sheet ? sheet.getBoundingClientRect().right : null, scRight: sc ? sc.getBoundingClientRect().right : null,
    /* the room's middle (inside its scrollbar) less the paper's middle, and the notes' right edge against the room's */
    offMid: sheet && sc ? Math.round((sc.getBoundingClientRect().left + sc.clientWidth / 2) - (sheet.getBoundingClientRect().left + sheet.getBoundingClientRect().width / 2)) : null,
    notesGap: sc && document.getElementById('pd2-notes') ? Math.round(sc.getBoundingClientRect().left + sc.clientWidth - document.getElementById('pd2-notes').getBoundingClientRect().right) : null,
    anchors: { date: anchorTop(/\[DATE\]/), value: anchorTop(/36,000,000/), risk: anchorTop(/rejected within 3 days/), ends: anchorTop(/30 June 2027/) },
    sideways: document.documentElement.scrollWidth - innerWidth
  };
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati();
  const b = fixtureContract('MK-A2', 'Raw Milk Collection', 'Nandi Dairy', 'proc', 36000000, 'Under Review', 'x');
  Object.assign(b, { redlineText: HTML, format: 'rich', template: null, source: 'upload', fields: {}, expiry: '2027-06-30',
    upload: { name: 'Raw_Milk_Collection.docx', extractedText: HTML.replace(/<[^>]+>/g, ' '), uploadedAt: new Date().toISOString(), uploadedBy: 'Amina Otieno' },
    scan: { at: 'today', on: new Date().toISOString().slice(0, 10), lang: 'en', dismissed: [], findings: [
      { id: 'rm-reject', sev: 'high', kind: 'risk', title: 'Rejection window: 3 days', anchor: 'c3', quote: 'rejected within 3 days of delivery',
        what: 'Consignments may be rejected only within 3 days.', why: 'Your standard says 7.', fix: 'Extend to 7 days.' }] } });
  b.metadata = Object.assign({}, b.metadata, { expiryDate: '2027-06-30', autoRenew: true });
  await seedWorkspace(h, { contracts: [b] });
  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  try {
    for (const [nm, W, H] of [['laptop-a', 1440, 780], ['laptop-b', 1536, 730], ['ipad', 1366, 950], ['desktop', 2000, 1000]]){
      const page = await browser.newPage({ viewport: { width: W, height: H } });
      /* RE-POINTED 24 Nov 2026 (the Clauses tab opens on one clause, as drawn): this check reads the whole list, the reader's own kept choice */
      await page.addInitScript(() => { try { localStorage.setItem('hati.v1.thList', '1'); } catch (_){} });
      page.on('pageerror', e => console.log('PAGE ERROR', String(e).slice(0, 300)));
      await page.goto(h.base + '/', { waitUntil: 'networkidle' });
      await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
      /* A WAIT ASKS FOR THE STATE (10 Nov 2026): signed in is not loaded — the contract must be in the book before it is
         opened, and the paper drawn before it is read (it failed twice on the same code when either came late) */
      await until(page, () => typeof roomHomeLand === 'function' && typeof currentUser === 'function' && !!currentUser()
        && typeof getContract === 'function' && !!getContract('MK-A2'), null, 40000);
      await page.evaluate(async () => { await stPrefSet('newLook', true); newLookApply(); roomHomeLand('MK-A2'); });
      /* RE-POINTED 26 Nov 2026 (f1246, #1035, the owner: "For counter party contracts or 3rd party contracts, they should be filled in using their tools"; "You should negotiate or redline a contract and once you are done, you then fill in the contract"): three notes — the value, the risk, the end date; their paper's blanks are not ours */
      const drawn = await until(page, () => document.querySelectorAll('#pd2-notes .pd2-mg-i').length >= 3 && !!document.querySelector('#ig-dock .pd2-turn')
        && !!document.getElementById('ig-canvas'), null, 20000);
      check(`${nm} 0 the contract's new look is drawn`, drawn);
      await page.evaluate(() => document.fonts && document.fonts.ready);
      const R = await page.evaluate(READ);
      const F = Object.fromEntries(R.facts.map(f => [f.k, f]));
      check(`${nm} 1 the Dossier: one line of stages, one sentence, what Jambo read, the facts with their sources, his one remark`,
        /Arrived .*·\s*Fill(, \d+ to do)?\s*·\s*Read\s*·\s*Negotiate\s*·\s*Sign, \d+ to do\s*·\s*Live/.test(R.spine) /* RE-POINTED 3 Dec 2026 (MK-520, owner 2 Dec 2026: "the stage bar showed Read before Fill" — the order is Arrive → Fill → Read → Negotiate → Sign → Live, DOSSIER_STAGES; reverses 26 Nov's "negotiate, then fill in" for the stage line): Fill stands before Read */ /* RE-POINTED 26 Nov 2026 (f1246, #1035, the owner: "For counter party contracts or 3rd party contracts, they should be filled in using their tools"; "You should negotiate or redline a contract and once you are done, you then fill in the contract"): negotiate, then fill in */ && ((/before anyone signs/.test(R.next) && R.nextLinks === 1) || /has arrived$/.test(R.next) || /needs? a look before this goes (to|out)/.test(R.next)) /* RE-POINTED 3 Dec 2026 (as drawn, the READ face: once the clause read has landed, "N clauses need a look before this goes to <them>") */ /* RE-POINTED 24 Nov 2026 (owner, "build as drawn"): a paper of theirs not yet read heads its card "<name> has arrived" */
        && /Jambo/.test(R.read) && (!F.value || (!!F.between && /36,000,000/.test(F.value.s + F.value.v))) /* RE-POINTED 23 Nov 2026 (Dossier L+S step 1, owner: the arrival's facts carry Between and the value, "Show it there", until Jambo's read): the value stands only as an arrival fact beside Between, with the paper's own words */ /* RE-POINTED 22 Nov 2026 (the owner's ruling of 20 Nov 2026, "MONEY IS NEVER A BIG PART OF A PAGE: no money in a side panel", applied to the Dossier in the P-44 review): no Value fact in the panel — the value stays on the paper's own note and in the form */ && F.ends && /§ 4/.test(F.ends.v) /* RE-POINTED 22 Nov 2026 (Dossier L+S as drawn, pd2FactRowLs: where it was read stands in the fact's words, its act at the end) */ && (/renews by itself/.test(F.ends.v) || (F.renews && /Renews itself/.test(F.renews.v))) /* RE-POINTED 24 Nov 2026 (as drawn): renewing has its own row */
        && F.signer && F.signer.s === 'Change' /* RE-POINTED (the harmony review, PAPER LINE HOLDS ALL, owner's yes 9 Nov 2026): a fact that can be changed ends in a green Change link */ && F.stream && F.stream.s === 'filed' && F.approval && F.approval.s === 'Approve' && /§ 2/.test(F.approval.v) /* the same: Approve is answered in the row (Dossier L+S) */ && F.std && /Not checked yet|Checking against the Playbook|Could not check: .+ · Check|\d+ of \d+ met/.test(F.std.v) /* RE-POINTED 19 Nov 2026 (owner picked "B": a contract never checked is checked on its first open, pbCheckOnOpen; f1106): the fact says Not checked yet, Checking…, the refusal with Check, or the ring's count */ && !/call/.test(F.std.v)
        && /Rejection window/.test(R.turn) && !R.old, { spine: R.spine, next: R.next, nextLinks: R.nextLinks, read: R.read, old: R.old, facts: R.facts, turn: R.turn.slice(0, 80) });
      check(`${nm} 2 one row of links above Jambo's box`, R.rows.length === 1 && R.rows[0] === 'fill in · redline · share · history', R.rows);
      /* the four notes HaTi read; a Clauses point (once Clauses is read) joins its clause's group and is checked in 14 */
      const four = R.notes.filter(n => !n.clause);
      const tones = four.map(n => n.tone).join(',');
      const ordered = R.notes.every((n, i) => !i || n.top >= R.notes[i - 1].bottom);
      /* by its line: its clause's group stands at the clause, at most a few lines above the words (never below them) */
      const byLine = (re, a) => { const n = four.find(x => re.test(x.k)); return !!n && a != null && n.gTop <= a + 14 && a - n.gTop <= 90; };
      /* RE-POINTED 26 Nov 2026 (f1246, #1035, the owner: "For counter party contracts or 3rd party contracts, they should be filled in using their tools"; "You should negotiate or redline a contract and once you are done, you then fill in the contract"): no note for their paper's blanks — no amber "owe" note and no Fill in on any note; the
         date's placeholder is on the paper (the GATE: the anchor is found) and stands unasked */
      const fillNotes = await page.evaluate(() => document.querySelectorAll('#pd2-notes [data-pd2-go="fill"]').length);
      check(`${nm} 3 the notes: the value, the risk, the end date — each by its line, none overlapping, right of the paper; their blanks unasked`,
        tones === 'is-ask,is-risk,is-fact' && fillNotes === 0 && R.anchors.date != null && ordered && R.notes.every(n => n.left >= R.sheetRight + 8 && n.right <= R.scRight)
        && byLine(/^Value/, R.anchors.value) && byLine(/^Rejection/, R.anchors.risk), { tones, fillNotes, notes: four.map(n => [n.k, Math.round(n.top)]), anchors: R.anchors, sheetRight: R.sheetRight });
      /* in the middle, or held left of it only because the notes reach the room's right edge (within 48) */
      check(`${nm} 4 the paper in the middle of its room as far as its notes leave it, never nearer the edge than 40, nothing sideways`,
        R.sheetLeft != null && R.sheetLeft >= 38 && R.offMid != null && (Math.abs(R.offMid) <= 2 || (R.offMid > 0 && R.notesGap != null && R.notesGap >= 0 && R.notesGap <= 48))
        && R.sideways <= 0, { sheetLeft: R.sheetLeft, offMid: R.offMid, notesGap: R.notesGap, sideways: R.sideways });
      await page.screenshot({ path: path.join(OUT, `contract-${nm}.png`) });
      if (nm === 'desktop'){
        /* 4c ROOM TO SPARE (owner, 16 Nov 2026: "even when you close Jambo the page is centred"): on a wide screen the paper
           stands in the very middle with Jambo open, and again in the new middle once he is closed */
        check('4c desktop, Jambo open: the paper in the very middle of its room', R.offMid != null && Math.abs(R.offMid) <= 2, { offMid: R.offMid });
        const w0 = await page.evaluate(() => document.getElementById('ig-paper-scroll').clientWidth);
        await page.evaluate(() => { intel.dockOpen = false; renderIntelDock(); igSyncDockWidth(); });
        await until(page, w0 => document.getElementById('ig-paper-scroll').clientWidth > w0 + 100, w0, 8000);
        const moved = await until(page, () => { const sc = document.getElementById('ig-paper-scroll'), sh = document.querySelector('#ig-paper [data-pd2-left]');
          if (!sc || !sh) return false; const a = sc.getBoundingClientRect(), b = sh.getBoundingClientRect();
          return Math.abs((a.left + sc.clientWidth / 2) - (b.left + b.width / 2)) <= 2; }, null, 8000);
        const R2 = await page.evaluate(READ);
        check('4c desktop, Jambo closed: the paper moves to the new middle, nothing sideways', moved && R2.sideways <= 0, { offMid: R2.offMid, sideways: R2.sideways });
        await page.screenshot({ path: path.join(OUT, `contract-${nm}-jambo-closed.png`) });
        await page.close(); continue;
      }
      if (nm === 'laptop-a'){
        /* 4b the paper scrolls in its own scroller (it once grew to its whole length and stood still) */
        const S = await page.evaluate(() => { const sc = document.getElementById('ig-paper-scroll'); return { client: sc.clientHeight, whole: sc.scrollHeight }; });
        check('4b the paper scrolls', S.whole > S.client + 100, S);
        /* 5 FILL IN ON THE PAPER (part 3) — RE-POINTED 26 Nov 2026 (f1246, #1035, the owner: "For counter party contracts or 3rd party contracts, they should be filled in using their tools"; "You should negotiate or redline a contract and once you are done, you then fill in the contract"): on their paper the links row's "fill in" (the
           Dossier's one Fill in door, pdFillGo) says it is their paper, where the reader looks, and turns no space into a
           box; nothing is written, here or on the server */
        const before5 = await page.evaluate(() => JSON.stringify([getContract('MK-A2').fields || {}, getContract('MK-A2').fills || null]));
        const want5 = await page.evaluate(() => i18t('pd2_fill_theirs'));
        /* with a detail of our record owed (the other party, the value, the dates: no place on their paper) the door
           opens the details form instead, its rows ours, none for the paper's spaces (pdFillGo, 26 Nov 2026) */
        const owed5 = await page.evaluate(() => typeof pd2TheirsDetailsOwed === 'function' && pd2TheirsDetailsOwed(getContract('MK-A2')));
        /* NO BUTTON THAT TAKES YOU NOWHERE (caChipShut 'fill' unless details are owed): with nothing of our record owed the
           links row offers no "fill in" on their paper, and the door itself (pdFillGo) is pressed instead */
        /* found by its key (Jambo's chip, or the links row's way carried beside "Jambo ›"), never by its words: a long row
           takes the short form (jamboWaysFit) */
        /* GREY THEM OUT (owner, 27 Nov 2026): with nothing of our record owed, a "fill in" the row draws stands grey with
           the reason (disabled, its title the theirs sentence); with a detail owed it is live */
        const grey5 = await page.evaluate(w => { const b = document.querySelector('#ig-dock .jb-ways [data-jb-way="fill"], #ig-dock .jb-ways [data-jb-key="fill"]');
          return b ? { shown: true, off: !!b.disabled, why: b.title === w } : { shown: false }; }, want5);
        check('5a their paper: a "fill in" in the links row is grey with the reason exactly while nothing of ours is owed',
          !grey5.shown || (grey5.off === !owed5 && (!grey5.off || grey5.why)), { owed5, grey5 });
        const linked5 = await page.evaluate(() => { const b = document.querySelector('#ig-dock [data-ca-chip="fill"]:not([hidden]):not(:disabled), #ig-dock .jb-ways [data-jb-key="fill"]:not([hidden]):not(:disabled), #ig-dock .jb-ways [data-jb-way="fill"]:not(:disabled)')
            || [...document.querySelectorAll('#ig-dock .jb-ways button:not(:disabled)')].find(x => /^fill in$/i.test(x.textContent.trim()));
          if (!b) return false; b.click(); return true; });
        /* the link stands where Jambo's chips offer "fill" (caChipShut: owed details on a contract this reader owns, Needs you's
           own reading); where it is not offered, the door itself is pressed */
        const shut5 = await page.evaluate(() => typeof caChipShut === 'function' && !!caChipShut(getContract('MK-A2'), 'fill'));
        if (!linked5) await page.evaluate(() => pdFillGo('MK-A2'));
        const press5 = linked5 || shut5;
        const said5 = press5 && (owed5
          ? await until(page, () => typeof pdFormShows === 'function' && pdFormShows()
              && ![...document.querySelectorAll('#pd-og [data-pd-og-row]')].some(e => /^up_/.test(e.getAttribute('data-pd-og-row') || '')), null, 5000)
          : await until(page, w => ((document.getElementById('toast-root') || {}).textContent || '').includes(w), want5, 5000));
        if (owed5) await page.evaluate(() => { ['pdMidClose', 'pdFormClose'].forEach(f => { if (typeof window[f] === 'function') try { window[f](); } catch (_){} }); });
        const F5 = await page.evaluate(b => ({ boxes: document.querySelectorAll('#ig-canvas [data-pd2-bl]').length, head: !!document.getElementById('pd2-fill-head'),
          fill: !!document.querySelector('#ig-dock .pd2-dossier.is-fill'), same: JSON.stringify([getContract('MK-A2').fields || {}, getContract('MK-A2').fills || null]) === b,
          scrolls: document.getElementById('ig-paper-scroll').scrollHeight > document.getElementById('ig-paper-scroll').clientHeight + 100 }), before5);
        check('5 their paper: the links row\'s fill in says so, turns no space into a box, writes nothing, the paper still scrolls',
          press5 && said5 && F5.boxes === 0 && !F5.head && !F5.fill && F5.same && F5.scrolls, { owed5, linked5, shut5, said5, ...F5 });
        const srv5 = await page.evaluate(async () => { const r = await fetch('/api/contracts/MK-A2', { credentials: 'include' }); const j = await r.json();
          const f = (j.contract || j).fields || {}; return Object.keys(f).filter(k => /^up_/.test(k) && String(f[k] || '').trim()); });
        check('5b and the server holds no answer for their paper\'s spaces', Array.isArray(srv5) && srv5.length === 0, { srv5 });
        await page.evaluate(() => { const t = document.getElementById('toast-root'); if (t) t.innerHTML = ''; });
        /* 7 THE BRIEF IN THE MIDDLE (part 2): its link on the Dossier; every line with its clause and the paper's words;
           "I have read it" recorded for this wording; the Dossier says who read it; ‹ Paper brings the paper back */
        await page.evaluate(() => { pdMidClose(); if (typeof pdFormShows === 'function' && pdFormShows()) pdFormClose(); const c = getContract('MK-A2');
          c._brief = { v: 1, at: new Date(Date.now() - 3600e3).toISOString(), by: 'Jambo', truncated: false, data: {
            overview: 'A supply agreement for raw milk from Nandi Dairy, worth about KES 36M a year.',
            money: { value: 'KES 36,000,000 a year, estimated.', paymentTerms: 'Invoices fall due within 30 days of receipt.' },
            term: { end: 'Runs to 30 June 2027 and renews for a year.' },
            watchouts: [{ point: 'The rejection window is 3 days.', why: 'Your standard says 7.', quote: 'may be rejected within 3 days of delivery' }], unusual: [] } };
          c.briefRead = { u9: { at: new Date(Date.now() - 1800e3).toISOString(), by: 'Wanjiru K.', key: briefReadKey(c) } };
          pdGlanceRepaint(); });
        await until(page, () => !!document.querySelector('#ig-dock .pd2-dossier [data-pd-gl-brief]'), null, 10000);
        await page.click('#ig-dock .pd2-dossier [data-pd-gl-brief]');
        const up = await until(page, () => !!document.querySelector('[data-pd-mid^="brief:"] .pd2-br-sheet') && !!document.querySelector('#ig-dock .pd2-dossier.is-brief'), null, 10000);
        const B = await page.evaluate(() => ({ secs: [...document.querySelectorAll('.pd2-br-ln .pd2-br-src b')].map(b => b.textContent),
          quotes: document.querySelectorAll('.pd2-br-ln .pd2-br-src q').length, meta: (document.querySelector('[data-pd2-br-meta]') || {}).textContent || '',
          face: (document.querySelector('#ig-dock .pd2-dossier.is-brief') || {}).textContent || '' /* re-pointed 15 Nov 2026: the brief's five-part panel */, bg: getComputedStyle(document.querySelector('.pd2-brief')).backgroundColor,
          head: Math.round(document.querySelector('[data-pd-mid^="brief:"] .dlg-pg-head').getBoundingClientRect().height) }));
        check('7 the brief in the middle: each line\'s clause and words, who read it, the Dossier turned to it, head 56, on the grey desk',
          up && B.secs.join() === '§ 2,§ 2,§ 4,§ 3' && B.quotes === 4 && /read by Wanjiru K\. · not yet by you/.test(B.meta) && /Wanjiru K\. has read it/.test(B.face)
          && B.head === 56 && B.bg !== 'rgb(255, 255, 255)', B);
        await page.evaluate(() => { const b = document.querySelector('[data-pd2-brief] [data-brief-read]'); if (b) b.click(); });
        const read = await until(page, () => briefReadBy(getContract('MK-A2')) && /read by you/.test(document.querySelector('[data-pd2-br-meta]').textContent) && /You read the brief/.test((document.querySelector('#ig-dock .pd2-dossier.is-brief') || {}).textContent || ''), null, 10000);
        check('8 "I have read it" is recorded for this wording, and the page and the Dossier say so', read);
        await page.click('[data-pd-mid^="brief:"] .pd2-br-head [data-pd-mid-back]');
        const back = await until(page, () => !document.querySelector('[data-pd-mid]') && !!document.querySelector('#ig-dock .pd2-dossier:not(.is-brief)'), null, 10000);
        check('9 ‹ Paper brings the paper and the Dossier back', back);
        /* 10 THE FORM IN THE MIDDLE (part 3b): the Dossier's Fill in lays the form flat where the paper was; what is typed is
           said in the Dossier as it is typed; the one Save stores it and brings the paper back */
        await page.evaluate(() => pdFillOpen('MK-A2'));
        /* RE-POINTED 26 Nov 2026 (f1246, #1035, the owner: "For counter party contracts or 3rd party contracts, they should be filled in using their tools"; "You should negotiate or redline a contract and once you are done, you then fill in the contract"): the form holds no row for their paper's spaces (no up_ row) */
        const fm = await until(page, () => !!document.querySelector('[data-pd-mid^="form:"] #pd-og.is-form') && !!document.querySelector('#ig-dock .pd2-dossier.is-form'), null, 15000);
        const upRows = await page.evaluate(() => document.querySelectorAll('[data-pd-mid^="form:"] tr[data-pd-og-row^="up_"]').length);
        /* RE-POINTED (owner picked "The Legora Way" for the form, 12 Nov 2026): ONE quiet list, what is owed first, "§ · quote" */
        const Fg = await page.evaluate(() => ({ groups: [...document.querySelectorAll('[data-pd-mid^="form:"] tbody.pd-fm-g')].map(t => t.className),
          owedFirst: (() => { const rs = [...document.querySelectorAll('[data-pd-mid^="form:"] .pd2-fm-list > tr')]; const i = rs.findIndex(r => !r.hasAttribute('data-pd2-owed')); return i > 0 && rs.slice(i).every(r => !r.hasAttribute('data-pd2-owed')); })(),
          known: [...document.querySelectorAll('[data-pd-mid^="form:"] tr.pd2-fm-known')].map(r => r.getAttribute('data-pd2-known') + ':' + r.querySelector('td.pd-og-a').textContent.trim()),
          signer: !!document.querySelector('[data-pd-mid^="form:"] .pd2-fm-list tr.pd2-fm-sg[data-pd2-owed] [data-pd-og-sg="tname"]') }));
        /* RE-POINTED 28 Nov 2026 (owner: "but isnt their signer on the side panel?"): the form names no signer, ours or
           theirs — who signs has one door, the signing route (the Dossier's Signers row) */
        check('10a the form as drawn (The Legora Way): one list, owed first, the known facts with "§ · quote", no signers',
          Fg.groups.length === 1 && /pd2-fm-list/.test(Fg.groups[0]) && Fg.owedFirst && Fg.known.some(k => /^counterparty:preamble · /i.test(k)) && Fg.known.some(k => /^value:§ 2 · /.test(k)) && Fg.known.some(k => /^ends:§ 4 · /.test(k)) && !Fg.known.some(k => /^(ours|theirs):/.test(k)) && !Fg.signer, Fg);
        /* RE-POINTED 26 Nov 2026 (f1246, #1035, the owner: "For counter party contracts or 3rd party contracts, they should be filled in using their tools"; "You should negotiate or redline a contract and once you are done, you then fill in the contract"): nothing of their paper to type — the form's way back brings the paper back and nothing
           of their paper's spaces is written */
        const backed = await page.evaluate(() => { const b = document.querySelector('[data-pd-mid^="form:"] [data-pd-mid-back]'); if (!b) return false; b.click(); return true; });
        const kept = backed && await until(page, () => !document.querySelector('[data-pd-mid]') && !Object.keys(getContract('MK-A2').fields || {}).some(k => /^up_/.test(k) && String(getContract('MK-A2').fields[k] || '').trim()) && !!document.querySelector('#ig-dock .pd2-dossier:not(.is-form)'), null, 10000);
        check('10 the form in the middle: no row for their paper\'s spaces, its way back brings the paper back, nothing of theirs written', fm && upRows === 0 && kept, { fm, upRows, backed, kept });
        /* 11 THE READ, WATCHED (part 4): the Dossier's "Watch the read" puts the walk over the paper; played fast it walks
           every clause, each fact lands in its group with its clause, it ends in one sentence and the next doors; it files
           nothing; × puts it away and the paper and its Dossier come back */
        const before = await page.evaluate(() => { const c = getContract('MK-A2'); return JSON.stringify([c.fields, (c.audit || []).length, c.obligations]); });
        /* RE-POINTED 24 Nov 2026 (as drawn): a paper not yet read offers Plan the read · Read without a plan on its card, no
           Watch the read; the walk is opened through its own door's function where the link is not drawn */
        if (await page.$('#ig-dock .pd2-dossier [data-pd2-wk-open]')) await page.click('#ig-dock .pd2-dossier [data-pd2-wk-open]');
        else await page.evaluate(() => pd2WalkOpen('MK-A2'));
        const ready = await until(page, () => !!document.getElementById('pd2-walk-head') && /^0 of \d+$/.test(((document.querySelector('#pd2-walk-foot b') || {}).textContent || '').trim()), null, 10000);
        await page.click('[data-pd2-wk-speed="fast"]'); await page.click('[data-pd2-wk-play]');
        const ended = await until(page, () => /Read whole/.test((document.querySelector('#pd2-walk-foot') || {}).textContent || '') && !!document.querySelector('#ig-dock .pd2-wk-nx'), null, 30000);
        const Wk = await page.evaluate(() => ({ groups: [...document.querySelectorAll('#ig-dock .pd2-dossier.is-walk [data-pd2-wk-fact]')].map(f => f.getAttribute('data-pd2-wk-fact') + ':' + f.querySelector('.pd2-s').textContent),
          say: (document.querySelector('#ig-dock .pd2-wk-say') || {}).textContent || '', next: [...document.querySelectorAll('#ig-dock .pd2-wk-nx .ui-link')].map(b => b.textContent),
          same: JSON.stringify((c => [c.fields, (c.audit || []).length, c.obligations])(getContract('MK-A2'))) }));
        check('11 the read, watched: every clause, the facts in their groups with their clauses, one sentence, the next doors, nothing filed',
          ready && ended && Wk.groups.includes('party:preamble') && Wk.groups.includes('money:§ 2') && Wk.groups.includes('date:§ 4') && Wk.groups.includes('risk:§ 3')
          && /^Read whole\./.test(Wk.say) && Wk.next.some(w => /redline on § 3/.test(w)) && Wk.same === before, Wk);
        await page.click('[data-pd2-wk-close]');
        const gone = await until(page, () => !document.getElementById('pd2-walk-head') && !document.querySelector('#ig-canvas .pd2-wk-on, #ig-canvas .pd2-wk-done') && !!document.querySelector('#ig-dock .pd2-dossier:not(.is-walk)'), null, 10000);
        check('12 × puts the walk away: the paper as it was and its Dossier back', gone);
        /* 13 CLAUSES (part 5): the notes stay beside the paper (owner, 10 Nov 2026), the same one row of links stands, and the clause open in the list is
           tinted on the paper (its read stubbed: no key in a test) */
        await page.evaluate(() => { state.aiConfigured = true; const o = window.api; window.__apiWas = o;
          window.api = async function (p, ...a){ if (p !== 'ai/breakdown') return o.call(this, p, ...a);
            return { head: 'The rejection window first', sub: '', links: [], regions: [{ name: 'Quality', status: 'need', kind: 'protect', headline: '', items: [{ ref: '3', title: 'Rejection' }], quotes: [] }],
              points: [{ clause: '3', region: 1, status: 'need', missing: false, title: 'Three days to reject a load', stake: 'Your standard says seven.', quote: 'may be rejected within 3 days of delivery', links: [] }] }; };
          pdOpenOnHome('MK-A2', 'doc'); });
        await until(page, () => [...document.querySelectorAll('#pd-thread .doc-th-row')].some(r => /Quality/.test(r.textContent)), null, 15000);
        /* the clause that needs you opens first (as drawn), by itself */
        const firstOpen = await until(page, () => /Quality/.test(((document.querySelector('#pd-thread .doc-th-row.is-open .doc-th-name') || {}).textContent || '')), null, 10000);
        check('13a Clauses opens on the clause that needs you', firstOpen);
        /* RE-POINTED 11 Nov 2026 (owner: "Drop it"): the paper stays white — no amber wash on the open clause */
        const tinted = await page.evaluate(() => !document.querySelector('#ig-canvas .pd2-cl-on'));
        /* THE PAPER AND THE PANEL LINE UP (owner, 11 Nov 2026): the clause that opened first is the clause at the paper's line */
        const lined = await until(page, () => { const sc = document.getElementById('ig-paper-scroll'), cv = document.getElementById('ig-canvas');
          const h = cv && [...cv.querySelectorAll('h1,h2,h3,h4,p')].find(e => /^\s*3\.\s*Quality/.test(e.textContent));
          if (!sc || !h) return false; const d = h.getBoundingClientRect().top - sc.getBoundingClientRect().top;
          /* at the line, or the paper moved as far as it can (the last clauses of a short paper are held) */
          return (d >= -4 && d <= 80) || (sc.scrollTop > 0 && sc.scrollTop >= sc.scrollHeight - sc.clientHeight - 2); }, null, 6000);
        check('13b the clause that opens first is the clause at the paper\'s line (the paper glides there)', lined);
        /* THE NOTES STAY ON CLAUSES (owner, 10 Nov 2026; reverses "no notes beside the paper" here): the open clause's note
           lights with its row, and its link says it is shown here */
        /* RE-POINTED 16 Nov 2026 (owner: the amber box round the open clause's note, "never"): nothing is lit */
        await until(page, () => !!document.querySelector('#pd2-notes .pd2-mg'), null, 8000);
        const Cl = await page.evaluate(() => ({ notes: !!document.querySelector('#pd2-notes .pd2-mg'), lit: !document.querySelector('#pd2-notes .pd2-mg.is-on') && !document.querySelector('#pd-thread .doc-th-row.pd2-lit'),
          shown: [...document.querySelectorAll('#pd2-notes [data-pd2-go="clause"]')].map(b => b.textContent.trim()),
          rows: [...document.querySelectorAll('#ig-dock [data-ig-chips], #ig-dock .jb-ways')].filter(e => e.getBoundingClientRect().height > 0 && e.children.length).map(e => [...e.children].map(b => b.textContent.trim()).join(' · ')) }));
        /* RE-POINTED 24 Nov 2026 (owner: "delete … the links but only for this tab", f1207): no row of links on Clauses */
        check('13 Clauses: the notes stay beside the paper, nothing lit amber (owner: never), "Shown in Clauses", no row of links, the paper left white',
          tinted && Cl.notes && Cl.lit && Cl.shown.every(t => t === 'Shown in Clauses ›') && Cl.rows.length === 0, Cl);
        const Cd = await page.evaluate(() => ({ head: ((document.querySelector('#pd-thread .stk-view') || {}).textContent || '').trim(), tabs: !!document.querySelector('#pd-thread .stk-tabs'),
          say: ((document.querySelector('#pd-thread .doc-th-row.stk-b-need .stk-n') || {}).textContent || '').trim(), pre: ((document.querySelector('#pd-thread .stk-pre') || {}).textContent || '').replace(/\s+/g, ' ').trim() }));
        check('13b Clauses as drawn (your answer): "Clause review · one view for the whole company", no filter tabs, the row says its reading, no Preamble row for their blanks',
          /^Clause review\s*one view for the whole company/.test(Cd.head) && !Cd.tabs && /* RE-POINTED (owner, 16 Nov 2026: no orange sentence on a clause's row) */ Cd.say === '' && Cd.pre === '' /* RE-POINTED 26 Nov 2026 (f1246, #1035, the owner: "For counter party contracts or 3rd party contracts, they should be filled in using their tools"; "You should negotiate or redline a contract and once you are done, you then fill in the contract"): no Preamble row asking their paper's blanks */, Cd);
        /* 13c ALL N IN PLAIN ENGLISH, ONE AT A TIME (owner, 31 Oct 2026): one press reads each clause not yet read, one
           clause per reading, in order (the single-clause reader stood in for: no key in a test); Stop ends it */
        const Al = await page.evaluate(async () => { window.__calls = []; const real = window.docReadRun;
          window.docReadRun = async (c, o) => { window.__calls.push((o.only || []).slice()); await new Promise(r => setTimeout(r, 250)); return true; };
          const before = (document.querySelector('#pd-thread [data-stk-all]') || {}).textContent || '';
          document.querySelector('[data-stk-all-go]').click(); await new Promise(r => setTimeout(r, 350));
          const going = (document.querySelector('#pd-thread [data-stk-all]') || {}).textContent || '';
          document.querySelector('[data-stk-all-stop]').click(); await new Promise(r => setTimeout(r, 700));
          window.docReadRun = real; return { before, going, calls: window.__calls }; });
        check('13c "All N in plain English" reads one clause at a time, in order, says how far, and Stop ends it',
          /^All \d+ in plain English$/.test(Al.before.trim()) && /Reading one at a time · 1 of \d+/.test(Al.going) && Al.calls.every(x => x.length === 1) && Al.calls.length >= 1 && Al.calls.length <= 2 && (Al.calls.length < 2 || Al.calls[0][0] < Al.calls[1][0]), Al);
        /* 13d RE-POINTED 26 Nov 2026 (f1246, #1035, the owner: "For counter party contracts or 3rd party contracts, they should be filled in using their tools"; "You should negotiate or redline a contract and once you are done, you then fill in the contract"): no Fill it in and no Mark reviewed for their paper's blanks anywhere on the list */
        const pre13 = await page.evaluate(() => ({ rows: document.querySelectorAll('#pd-thread .doc-th-row').length,
          pre: document.querySelectorAll('#pd-thread [data-stk-pre-fill], #pd-thread [data-stk-pre-review]').length }));
        check('13d the Preamble: no Fill it in, no Mark reviewed for their paper\'s blanks', pre13.rows > 0 && pre13.pre === 0, pre13);
        /* 13e START REDLINING, AND BACK (owner, 11 Nov 2026: "when i press redline it stutters by flashing the redlines tab
           first", "when i press back from editor, it takes me to redlines tab as opposed to clauses tab where i started"):
           the editor opens with no frame of the Redlines face before it, and its ‹ says Clauses and lands on the same clause */
        await page.evaluate(() => { window.__fr = []; const t0 = performance.now(); const tick = () => {
          window.__fr.push([!!document.getElementById('clause-editor'), !!(window.pdRedShows && pdRedShows()), !!document.querySelector('#confirm-overlay')]);
          if (performance.now() - t0 < 6000 && !document.getElementById('clause-editor')) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
        const pressed = await page.evaluate(() => { const b = [...document.querySelectorAll('#pd-thread .doc-th-row.is-open [data-stk-redline]')].find(x => !x.disabled); if (!b) return false; b.click(); return true; });
        /* the blanks question may come first (the one funnel asks it): Open Negotiate anyway */
        if (pressed && await until(page, () => !!document.querySelector('#confirm-overlay #cf-cancel') || !!document.getElementById('clause-editor'), null, 6000))
          await page.evaluate(() => { const b = document.querySelector('#confirm-overlay #cf-cancel'); if (b) b.click(); });
        const opened = pressed && await until(page, () => !!document.getElementById('clause-editor') && !!document.querySelector('#clause-editor [data-ce-act="row-back"]'), null, 10000);
        const Fr = await page.evaluate(() => ({ flashed: (window.__fr || []).filter(f => !f[0] && f[1]).length,
          back: ((document.querySelector('#clause-editor [data-ce-act="row-back"]') || {}).textContent || '').trim() }));
        /* 13f CAME FROM "WHAT TO WATCH" (owner picked "Legora with ticks", 11 Nov 2026): Jambo's panel lists the clause's
           point ticked, no number, its words highlighted on the clause; unticking takes the highlight off and greys the one button */
        const Pt = opened ? await page.evaluate(async () => {
          const hl = () => (CSS.highlights && CSS.highlights.get('ce-watch')) ? CSS.highlights.get('ce-watch').size : 0;
          const rows = [...document.querySelectorAll('#clause-editor .ce-pts .ce-pt')];
          const a = { rows: rows.length, on: rows.filter(r => r.classList.contains('is-on')).length, nums: document.querySelectorAll('#clause-editor .ce-pts .n, #clause-editor .ce-pts .ce-pt-n').length,
            say: ((document.querySelector('#clause-editor .ce-pts .t') || {}).textContent || '').trim(), hl: hl(),
            head: [...document.querySelectorAll('#clause-editor .ce-pts.is-tab > .ce-sh > span')].map(e => e.textContent.trim()).join(' '),
            btn: ((document.querySelector('#clause-editor [data-ce-act="pts-draft"]') || {}).textContent || '').trim() };
          const t = document.querySelector('#clause-editor .ce-pt-tick'); if (t) t.click();
          await new Promise(r => setTimeout(r, 200));
          const g = document.querySelector('#clause-editor [data-ce-act="pts-draft"]');
          a.offHl = hl(); a.offGrey = !!(g && g.disabled);
          const t2 = document.querySelector('#clause-editor .ce-pt-tick'); if (t2) t2.click();
          return a; }) : null;
        /* RE-POINTED 25 Nov 2026 (the editor as a tab, as drawn — EDITOR PANEL AS DRAWN, f1219: "To fix" (cePointsHtml's tab
           branch, .ce-tdraft); the editor's panel L+S, owner 25 Nov 2026, "less is more": no grey words on this panel): the
           point is listed under "To fix" with its count, ticked, no number, its words highlighted; no "You came from …"
           sentence; one button, Draft a fix with Jambo; untick takes the highlight off and greys it */
        check('13f the editor says why you came: the point ticked (no number), its words highlighted, untick takes it off and greys Draft a fix',
          !!Pt && Pt.rows === 1 && Pt.on === 1 && Pt.nums === 0 && Pt.say === '' && Pt.head === 'To fix 1' && Pt.hl === 1 && Pt.btn === 'Draft a fix with Jambo' && Pt.offHl === 0 && Pt.offGrey, Pt);
        await page.evaluate(() => { const b = document.querySelector('#clause-editor [data-ce-act="row-back"]'); if (b) b.click(); });
        const home = opened && await until(page, () => !document.getElementById('clause-editor') && !(window.pdRedShows && pdRedShows())
          && /Quality/.test(((document.querySelector('#pd-thread .doc-th-row.is-open .doc-th-name') || {}).textContent || '')), null, 10000);
        check('13e Start redlining opens the editor with no Redlines frame first; its ‹ says Clauses and lands back on the same clause',
          opened && Fr.flashed === 0 && Fr.back === 'Clauses' && home, { pressed, opened, ...Fr, home });
        await page.evaluate(() => { window.api = window.__apiWas; pdSetTab('copilot'); renderIntelDock(); });
        /* RETIRED 16 Nov 2026 (#762): 6 'off: the old Dossier, no notes' — there is no new-look switch any more; the new look is the only look */
      }
      await page.close();
    }
  } finally { await browser.close(); await h.stop(); }
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
