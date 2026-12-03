/* ============================================================
   EVERY DOOR LANDS ON HOME — THE DOOR CENSUS
   (the overnight work order, step 1; owner's "Go", 14 Oct 2026;
   docs/WORKORDER-one-page-finish.md: "presses every door that opens a
   contract or a contract's work and records where it lands … It is the
   measure; it is never trimmed to go green.")
   ============================================================
   Driven in a real browser at the owner's 1440×780, on a seeded book: a
   signed agreement with four obligations (open with its quote, completed,
   later, overdue), one under review that owes its details and waits on an
   approval, one with the other side's redlines on it, a party with two
   agreements, a closed one and an amendment, a signed one of mine ending in
   20 days with a colleague's look asked of me, a request that became a
   contract. Every door is pressed the way a person presses it and the place
   it lands is read off the screen (the view, Home's face, the paper, Jambo's
   face and tab, the Board's view and the obligation it chose, the wall and
   its count line), with a watcher on every frame for the contract room
   (#ws-tabs, state.view 'workspace') and the Negotiate page's own paper
   (#rl-doc) being drawn ON THE WAY.
     A  each list page — Negotiations, Approvals & signing, Obligations,
        Parties, Requests: the row's double-click and Enter, every door in its
        panel (Document · Negotiation · Workspace, the Workspace door again
        with a face left open, the checklist's rows, Obligations' Show it in
        the contract), and in the narrow table the row's one press; and HOME'S
        CONTRACTS PLACE (step 7): the List's row press and Enter, a paper on
        the Wall, the paper's ‹ Contracts, Wall | List, a stage tab, the
        Board's numbers (a set, a stage)
     W  every other door named Workspace: the Board's contract card,
        Explorer's card, the Negotiate page's Open workspace (by name)
     B  the rail's doors
     C  every row the bell draws on this book; a room-bound kind it does not
        draw is a printed PENDING row, the rest named on one line
     D  Jambo's box (one word), his chips, ⌘K, the top bar's search; and on
        the wall the two ways in (steps 3 and 4): "upload a document" and the
        word "upload" with a file chosen, a file dropped on the drop area,
        "draft a new agreement" and a "draft … with …" sentence through Open
        the form to Create — each must land on the NEW contract's paper; the
        form Jambo opens asks the stream (a press on HaTi's own list) before
        Create wakes. And the "<ref> at a glance" card's four buttons (step 5)
        on the dropped contract, a change of ours staged unsent: Fill in,
        Redlines, Share and Signing each open their face beside its paper
     E  the paper's ⋯ menu
     F  an email link (#contract=<id>[&tab=…][&go=…], openFromHash — the
        work order writes it #/c/<id>/…; this is the shape the server mails)
     G  a refresh on each place a door lands
   A DOOR FAILS when it lands on the room, on the Negotiate page, on a
   retired page (calendar, agents, doc), when it does nothing, or when it
   lands anywhere but the place written beside it. A page that is not ready
   in its bound is reached again from a neutral one, so a row does not hang
   on where the last door left the page.
   STEP 7 MOVED ITS DOORS (the Contracts page opens Home's Contracts place,
   Wall | List): the rail's Contracts (the fold's opener — its item went),
   setView('register'), the top bar's search, Delete and a refresh are real
   rows. THE CONTRACTS PAGE'S PANEL WENT WITH THE PAGE (the drawing: the List
   "without the side panel"), so its rows retired with it — the three doors on
   MK-A2, MK-A1 and MK-R1, the Workspace door with Before you sign left open,
   and the checklist on MK-R1, MK-A2, MK-X1 and MK-B1: the same builders are
   still pressed on Negotiations, Approvals, Obligations and Requests
   (docs/MAP-HISTORY.md, "FINISHING THE ONE PAGE — Step 7"). The row's ⋯
   Workspace is NOT a panel door and stays a real row: the place's List keeps
   each row's ⋯ menu at every width (REG_COL_KEYS_HOME and its narrow shape
   both end in it).
   PENDING, PRINTED ON EVERY RUN, NEVER A FAILURE: a door the work order's
   later steps move. NONE IS LEFT (15 Oct 2026): step 7 took its rows off
   (the rail's Contracts item, setView('register'), the top bar's search,
   Delete, a refresh on Contracts all land on Home's Contracts place, the
   Wall or the List) and step 8 took its rows off: the room retired, so every
   door that opened it lands on the contract's Lifeline strip on Home's Board
   (E.strip: the strip first, on Overview, or on Where we are / Details where
   the door named them); Show it in the contract lands on that passage on
   Home's paper, a given note beside the paper, the Board's contract card is
   the strip and its Open is the Workspace doors' landing. The three bell
   kinds this book did not draw (cp-ready, cert-lapsed, desk-join) are seeded
   and pressed. Rows added: "bring up" in Jambo's box, &tab=stands, and a
   refresh standing on the strip.
   AT THE PARENT (9cf3a18, before step 2) and AT THE BUILDER'S FIRST PASS:
   docs/MAP-HISTORY.md, "FINISHING THE ONE PAGE — Steps 1 and 2".
     node test/chromium/every-door-lands-on-home-verify.js
   ============================================================ */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { startHati, seedWorkspace, putFixture, fixtureContract, FOLDER_A, FOLDER_B, chipEnter } = require('../helpers');
const { mkDocx, para } = require('../docxfix');

const OUT = path.join(process.env.HATI_SHOT_DIR || path.join(__dirname, 'shots'), 'every-door-lands-on-home');
const EXEC = process.env.CHROMIUM_BIN
  || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const pause = ms => new Promise(r => setTimeout(r, ms));
const waitFor = async (page, fn, ms = 8000, arg) => { const end = Date.now() + ms;
  while (Date.now() < end) { if (await page.evaluate(fn, arg).catch(() => false)) return true; await pause(100); } return false; };

/* ---- THE BOOK ---- dates are offsets from the day the run happens */
const day = off => { const t = new Date(); t.setDate(t.getDate() + off);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
/* NEXT WEEK'S WEDNESDAY, whatever day the run happens (23 Oct 2026): the Obligations page folds
   every week after Next week to one line (obwWeekShut), so a "later one" written as day(10) sat
   in Next week Monday to Wednesday and in a folded week Thursday to Sunday — a check whose answer
   depended on the weekday. The working week is the page's own (obThisMonday: a Saturday or a
   Sunday opens the week ahead); its Wednesday after next is always in the open Next week. */
const nextWeekWed = () => { const t = new Date(); t.setHours(12, 0, 0, 0);
  if (t.getDay() === 6) t.setDate(t.getDate() + 2); else if (t.getDay() === 0) t.setDate(t.getDate() + 1);
  t.setDate(t.getDate() - ((t.getDay() + 6) % 7) + 9);
  return Math.round((t - new Date(new Date().setHours(12, 0, 0, 0))) / 864e5); };
const BODY_A1 = ['SUPPLY AGREEMENT', '', 'This agreement is made between Highland Corporate Ltd and Kabras Sugar.', '',
  'Article 1 Payment', '', 'The total contract value is KES 48,000,000 payable within thirty days.', '',
  'Article 2 Term', '', 'This agreement expires on 2027-06-30.'].join('\n');
const DOC_R1 = ['SOFTWARE AS A SERVICE AGREEMENT', '', '1. Scope', '', 'The Supplier shall deliver the Services described in Schedule 1.', '',
  '5. Payment', '', 'Customer shall pay each correct invoice within 90 days of receipt.', '',
  '26. Limitation of liability', '', 'Each Party\'s total liability shall not exceed twelve months of Charges.'].join('\n');
/* MK-A1's four obligations: an open one with its quote, a completed one, a
   later open one and an overdue one, so a row press is measured on WHICH row
   the Board's view chooses, whatever tab it was left on */
const QUOTE_A1 = 'The total contract value is KES 48,000,000 payable within thirty days.';
const BOOK = [
  { ...fixtureContract('MK-A1', 'Refined Sugar Supply', 'Kabras Sugar', FOLDER_A, 48000000, 'Signed', BODY_A1),
    obligations: [
      { id: 'ob-a1-1', desc: 'Send the monthly supply report', due: day(3), party: 'ours', status: 'open', quote: QUOTE_A1 },
      { id: 'ob-a1-2', desc: 'Deliver the first batch', due: day(-5), party: 'ours', status: 'done' },
      { id: 'ob-a1-3', desc: 'Pay the deposit', due: day(nextWeekWed()), party: 'ours', status: 'open' },
      { id: 'ob-a1-4', desc: 'Return the pallets', due: day(-2), party: 'ours', status: 'open' }] },
  fixtureContract('MK-A2', 'Raw Milk Collection', 'Nandi Dairy', FOLDER_A, 36000000, 'Under Review'),
  fixtureContract('MK-B1', 'Modern Trade Listing', 'Naivas Supermarkets', FOLDER_B, 85000000, 'Signed'),
  /* the party's amendment and its closed agreement: Open party's number counts
     agreements (the amendment said beside them) and keeps the closed one */
  { ...fixtureContract('MK-B1A', 'Amendment 1 to Modern Trade Listing', 'Naivas Supermarkets', FOLDER_B, 0, 'Draft'), parentId: 'MK-B1', relation: 'amendment' },
  fixtureContract('MK-B2', 'Retail Supply — Coast', 'Naivas Supermarkets', FOLDER_B, 78000000, 'Under Review'),
  fixtureContract('MK-B3', 'Old Listing', 'Naivas Supermarkets', FOLDER_B, 1000000, 'Declined'),
  fixtureContract('MK-DEL', 'Spare draft to delete', 'Mumias Packaging', FOLDER_A, 1200000, 'Draft'),
];
/* THE BELL'S THREE ROOM KINDS THIS BOOK DID NOT DRAW (step 8 seeds them): a
   counterparty that said it is ready to sign, a required certificate that has
   lapsed, and a colleague asking to join a desk this reader leads */
const NOW = new Date().toISOString();
BOOK.push(Object.assign(fixtureContract('MK-CR', 'Cold Room Lease', 'Tana Cold Stores', FOLDER_A, 900000, 'Under Review'),
  { negotiation: { rounds: [], ready: { counterparty: { at: NOW, name: 'Otieno', by: 'Otieno' } } } }));
BOOK.push(Object.assign(fixtureContract('MK-CL', 'Transport Services', 'Rift Haulage', FOLDER_A, 700000, 'Signed'),
  { obligations: [{ id: 'ob-cl-1', desc: 'Keep the goods-in-transit insurance certificate current', due: day(-60), party: 'theirs', status: 'done', doc: { file: 'insurance.pdf', until: day(-3) } }] }));

/* ---- WHERE A PRESS LANDED, read off the screen ---- */
const LAND = () => {
  const v = window.hbCvNow ? hbCvNow() : null;
  const pd = window.pdFaceNow ? pdFaceNow() : '';
  return {
    view: state.view,
    room: state.view === 'workspace' || !!document.getElementById('ws-tabs'),
    negPage: !!document.getElementById('rl-doc'),
    face: window.hbFace ? hbFace() : null,
    paper: (window.intel && intel.paper) ? String(intel.paper.id) : null,
    cp: (window.intel && intel.paper && window.getContract && getContract(intel.paper.id)) ? String(getContract(intel.paper.id).counterparty || '') : '',
    pd, tab: window.pdTab ? pdTab() : '',
    /* THE LEGORA WAY (owner, 20 Oct 2026; reverses the Fill in face): Fill in lands on Still owed's grid
       beside the paper — a row of #pd-og in the hand (focused) or landed (landOn) */
    og: !!document.querySelector('#ig-dock #pd-og') && (!!(document.activeElement && document.activeElement.closest && document.activeElement.closest('#ig-dock #pd-og')) || !!document.querySelector('#ig-dock #pd-og .is-landed, #ig-dock #pd-og.is-landed')),
    cv: (v && v.c) ? v.v + ':' + v.c.id : null,
    wall: !!document.getElementById('ig-wall'),
    /* HOME'S CONTRACTS PLACE (step 7): drawn, which way (Wall | List), its
       stage tab, and the set a door sent it — state.reg, the one home of every
       narrowing on the Wall and the List alike */
    place: !!document.querySelector('[data-reg-home]'),
    show: (document.querySelector('[data-reg-home]') || { getAttribute: () => null }).getAttribute('data-ct-show'),
    stage: (window.state && state.reg) ? state.reg.stage : null,
    only: (window.state && state.reg && state.reg.only) ? state.reg.only.ids.length : 0,
    rlList: state.view === 'redline' && !document.getElementById('rl-doc'),
    dialog: !!document.querySelector('.modal-overlay:not(.hidden), #confirm-overlay:not(.hidden), #cmd-palette'),
    /* the signing route's own editor (round 3's "name a signer" chip opens it, 18 Oct 2026) */
    route: !!document.getElementById('sr-say'),
    /* the obligation the Board's view has chosen, and the wall's count line */
    obCid: (() => { const h = document.querySelector('#obw-one-host'); return h ? h.getAttribute('data-ins-cid') : null; })(),
    obSel: (() => { const r = document.querySelector('#obw-one-host .is-sel[data-ob-key]'); return r ? r.getAttribute('data-ob-key') : null; })(),
    /* THE NEW LOOK (#762): an obligation opens on its contract's paper, the Obligations face, THAT row open (pd2ObGo) */
    /* THE NEW LOOK (#762): a party opens its OWN page (cuOpenCustomer → the party screen): its name and its agreements' rows */
    /* THE NEW LOOK (#762): Fill in the contract is ON THE PAPER (pdFillGo → pd2FillStart), the Dossier beside it */
    fillOn: !!(window.pd2FillOn && window.intel && intel.paper && pd2FillOn(intel.paper.id)),
    /* RE-POINTED 17 Nov 2026 (#762): the Fill in door brings the form to THE MIDDLE, where the paper was ([data-pd-mid^="form:"]) */
    midForm: !!document.querySelector('[data-pd-mid^="form:"]'),
    /* RE-POINTED 19 Nov 2026 (owner's yes on the Parties drawings: a party's own page is gone): a party door lands on
       the list with THAT party chosen and its panel open — the chosen row's key and the panel's title */
    cuParty: (() => { const r = document.querySelector('.cun-page[data-cu-screen="list"] #cu-tbody tr.is-sel[data-cu-cust]'); return r ? r.getAttribute('data-cu-cust') : null; })(),
    cuPanel: (() => { const h = document.querySelector('#ins-panel .jov5-title'); return h ? h.textContent.trim() : null; })(),
    pdOb: (() => { const r = document.querySelector('#ig-dock .pd-ob.is-open[data-pd-ob-key]'); return r ? r.getAttribute('data-pd-ob-key') : null; })(),
    /* RE-POINTED 23 Nov 2026 (owner, "Duties, end to end": ONE DOOR — pdSetTab('oblig') / pdObOpen open the contract's
       Duties page in the middle, the hidden Obligations panel never shows): the Duties page standing for the paper in
       front (#dtp, the middle page 'obs:<id>'), and the duty chosen on it */
    dtp: (() => { try { const c = window.intel && intel.paper; return !!(c && document.getElementById('dtp') && (typeof pdMidUp !== 'function' || pdMidUp('obs:' + c.id))); } catch (_){ return false; } })(),
    dtpRec: (() => { const r = document.querySelector('#dtp tr.dtp-r.is-sel[data-dtp-rec]'); return r ? r.getAttribute('data-dtp-rec') : null; })(),
    /* RE-POINTED 23 Nov 2026 (owner: "the Contracts door always lands on the Folders first", f1190): the Folders drawn */
    folders: !!document.querySelector('[data-reg-home].ctf-page'),
    count: (() => { const n = document.querySelector('#ig-wall .igw-count'); return n ? n.textContent.trim() : null; })(),
    /* Jambo's Share card in the panel (the glance's Share asks his word "share", which answers with it) */
    shareCard: !!document.querySelector('#ig-dock [data-ca-act="shareout"]'),
    /* THE ROUND'S LETTER (owner, 26 Oct 2026: the Dossier's Send "should be the same send door that is in the send
       all"): with changes of ours waiting to go, Send is Send all and lands on the letter */
    letter: !!document.querySelector('#modal-root .modal-in[data-sh-page]'),
    unsent: !!(window.intel && intel.paper && window.pdHasUnsent && window.getContract && pdHasUnsent(getContract(intel.paper.id))),
    /* the clause editor open on its Risks tab (the glance's risks row, joined at the integration, 19 Oct 2026) */
    ceRisks: !!document.getElementById('ce-tab-risks') && !!document.querySelector('#clause-editor'),
    /* RE-POINTED (owner, 23 Oct 2026): the risks row lands ON the Redlines face's "Risks to look at" list */
    rkLanded: (() => { const r = document.querySelector('#ig-dock #rl-risks'); return !!(r && r.classList.contains('is-landed')); })(),
    /* RE-POINTED 9 Nov 2026 (the Lifeline strip is gone): a contract brought up is its paper on Home, and its page is
       what stands in the middle beside it — Where we are (.pd2-stands), History (#pd2-hist), or the paper itself */
    strip: (() => { try { const c = (window.intel && intel.paper) ? intel.paper : null; return c ? String(c.id) : null; } catch (_){ return null; } })(),
    stripPage: document.getElementById('pd2-hist') ? 'hist' : 'ov',
    /* Key terms standing in the middle (since the Details page retired, 22 Oct 2026), and its Move open */
    kt: !!document.querySelector('[data-pd-mid-kt]'),
    ktMove: !!document.querySelector('[data-pd-kt-move][aria-pressed="true"]'),
    /* the weekly walk (28 Nov 2026): its door lands in Jambo's panel, not on a page — the week's lesson drawn there */
    weekWalk: (() => { try { const H = (window.ai && Array.isArray(ai.history)) ? ai.history : [];
      const m = H.slice().reverse().find(x => x && x.lesson && x.lesson.week); if (!m) return null;
      const el = document.querySelector(`.lsn[data-lsn-id="${m.lesson.id}"]`); return el && el.getClientRects().length ? m.lesson.week : null; } catch (_){ return null; } })(),
  };
};
const KEY = L => [L.view, L.room, L.negPage, L.face, L.paper, L.pd, L.tab, L.og, L.cv, L.wall, L.only, L.place, L.show, L.stage, L.strip, L.stripPage, L.obCid, L.obSel, L.pdOb, L.dtp, L.dtpRec, L.folders, L.fillOn, L.midForm, L.cuParty, L.cuAgs, L.ceRisks, L.rkLanded, L.kt, L.ktMove, L.weekWalk].join('|');
const SAY = L => `${L.view}${L.face && L.view === 'dashboard' ? '/' + L.face : ''}${L.paper ? ' paper ' + L.paper : ''}${L.pd ? ' face ' + L.pd : ''}`
  + `${L.view === 'dashboard' && L.face === 'paper' && L.paper && !L.pd ? ' tab ' + L.tab : ''}${L.cv && L.face === 'board' ? ' view ' + L.cv : ''}`
  + `${L.view === 'obligations' && L.obCid ? ' narrowed to ' + L.obCid + (L.obSel ? ' row ' + L.obSel : '') : ''}${L.place && !L.paper && L.face === 'paper' ? ' Contracts ' + (L.show || '?') + (L.stage && L.stage !== 'all' ? ' tab ' + L.stage : '') + (L.only ? ' (' + L.only + ' sent' + (L.wall ? ', "' + L.count + '"' : '') + ')' : '') : ''}${L.obSel && L.face === 'board' ? ' row ' + L.obSel : ''}${L.strip && L.face === 'board' && L.view === 'dashboard' && (!L.cv || /^book:/.test(L.cv)) ? ' strip ' + L.strip + ' (' + L.stripPage + ')' : ''}${L.kt ? ' KEY-TERMS' + (L.ktMove ? ' (Move open)' : '') : ''}${L.dtp ? ' DUTIES' + (L.dtpRec ? ' row ' + L.dtpRec : '') : ''}${L.folders ? ' FOLDERS' : ''}${L.room ? ' ROOM' : ''}${L.negPage ? ' NEGOTIATE-PAGE' : ''}`;
/* the room and the Negotiate page drawn on any frame between the press and the landing */
const WATCH = () => {
  window._door = { room: false, neg: false };
  const look = n => { if (!n || n.nodeType !== 1) return;
    if (n.id === 'ws-tabs' || (n.querySelector && n.querySelector('#ws-tabs'))) window._door.room = true;
    if (n.id === 'rl-doc' || (n.querySelector && n.querySelector('#rl-doc'))) window._door.neg = true; };
  /* the document itself: at document start there is no <html> element yet */
  new MutationObserver(recs => { for (const r of recs) r.addedNodes.forEach(look); })
    .observe(document, { childList: true, subtree: true });
  const tick = () => { try { if (window.state && state.view === 'workspace') window._door.room = true; } catch (_) { /* not booted yet */ }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
};
const RETIRED = ['calendar', 'agents', 'doc'];

/* ---- WHERE A DOOR SHOULD LAND ---- */
const E = {
  paper: id => L => L.view === 'dashboard' && L.face === 'paper' && L.paper === id,
  copilot: id => L => E.paper(id)(L) && L.pd === '' && L.tab === 'copilot',
  /* RE-POINTED 21 Oct 2026 — THE LEGORA WAY (owner, 20 Oct 2026, "Why should I have to go elsewhere
     to enter the details?"): no Fill in face; Fill in is the Dossier with its grid's owed row in the hand */
  /* RE-POINTED 28 Oct 2026 (owner picked "Fill in the contract"): a Fill in door turns the panel to the form of every
     owed detail (a tab state under the Dossier), its first owed box in the hand */
  /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): "Fill in the contract" is the ONE way in, filled ON
     THE PAPER with the Dossier beside it (pd2FillStart, CLAUDE.md FILL IN ON THE PAPER); a paper with no blank on it
     keeps the form as its door (pdFillGo's fall-back) — either, never anything else */
  fill: id => L => E.paper(id)(L) && L.pd === '' && ((L.tab === 'copilot' && (L.fillOn || L.midForm)) || (L.tab === 'form' && L.og)),
  red: id => L => E.paper(id)(L) && L.pd === 'red',
  signing: id => L => E.paper(id)(L) && L.pd === 'signing',
  /* RE-POINTED 23 Nov 2026 (owner, "Duties, end to end"): the contract's Duties page in the middle, its Dossier beside it */
  obTab: id => L => E.paper(id)(L) && L.pd === '' && L.dtp,
  /* RE-POINTED 22 Oct 2026 (the Details page RETIRED): Key terms in the middle beside the paper */
  kt: (id, move) => L => E.paper(id)(L) && L.kt && (!move || L.ktMove),
  /* RE-POINTED 15 Oct 2026 (owner: the contract's views went): a door that
     opened the Board's view lands on its home — Obligations on the panel's
     tab, History on the strip's History page, the rest on Where we are */
  board: (id, v) => L => v === 'oblig' ? E.obPage(id)(L) : E.strip(id, v === 'hist' ? 'hist' : 'where')(L),
  /* Obligations: the Obligations page narrowed to the contract (owner, 15 Oct 2026, "Obligations page, filtered") */
  obPage: id => L => L.view === 'obligations' && L.obCid === id,
  /* ... THAT row chosen there */
  /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): obOpenContract → pd2ObGo — the contract's paper,
     its Obligations face, THAT row open */
  /* RE-POINTED 23 Nov 2026 (Duties, end to end): THAT duty chosen on the Duties page (its record id, the key's tail) */
  obRow: (id, key) => L => E.obTab(id)(L) && L.dtpRec === String(key).split('::').pop().replace(/^#/, ''),
  /* RE-POINTED 23 Nov 2026 (owner: "the Contracts door always lands on the Folders first", f1190) */
  folders: L => L.view === 'dashboard' && L.face === 'paper' && !L.paper && L.place && L.folders && !L.wall,
  boardFace: L => L.view === 'dashboard' && L.face === 'board',
  wall: n => L => L.view === 'dashboard' && L.face === 'paper' && !L.paper && L.place && L.show === 'wall' && L.wall && (n == null ? !L.only : L.only === n),
  /* the Contracts place drawn as the List (step 7), and on a stage's tab */
  list: n => L => L.view === 'dashboard' && L.face === 'paper' && !L.paper && L.place && L.show === 'list' && !L.wall && (n == null ? !L.only : L.only === n),
  /* RE-POINTED 16 Nov 2026 (#762): the stage's contracts are SHOWN — the Wall or the List, never the Folders with the stage set out of sight */
  stageTab: st => L => L.view === 'dashboard' && L.face === 'paper' && !L.paper && L.place && L.stage === st && (L.show === 'wall' || L.show === 'list'),
  /* narrowed to a party: its set, and the count line reading the number the party's row showed */
  /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): a party opens its own page (round 6, as drawn), its
     agreements its rows — the number pressed is the number of rows read there */
  party: (key, name) => L => L.view === 'customers' && L.cuParty === key && L.cuPanel === name,
  face: f => L => L.view === 'dashboard' && L.face === f,
  /* the contract's Lifeline strip, newest on the Board, on its page (step 8) */
  /* RE-POINTED 24 Oct 2026 (Round 5, owner's yes, "retire the old room"): a door that opened the room lands on
     the paper with its Dossier (roomRetiredLand → roomHomeLand); Where we are, History and "bring up" keep the strip */
  dossier: id => L => E.copilot(id)(L),
  /* RE-POINTED 20 Nov 2026 (owner: the Cover is deleted, "open the Dossier instead"): Where we are is the paper with its Dossier */
  strip: (id, page) => L => L.view === 'dashboard' && L.face === 'paper' && L.strip === id && L.stripPage === (page === 'where' ? 'ov' : (page || 'ov')),
  page: v => L => L.view === v && !L.room,
  ngList: L => L.view === 'redline' && L.rlList,
};
const SAYS = { paper: 'Home\'s paper', copilot: 'Home\'s paper, Jambo', fill: 'the form beside the paper (Fill in the contract), its first owed box in the hand', red: 'Redlines beside the paper',
  signing: 'Before you sign beside the paper', obTab: 'the paper, its Duties page in the middle', folders: 'Home\'s Contracts place, the Folders', obPage: 'the Obligations page, narrowed to the contract', board: 'its home (the Obligations page or the strip)', wall: 'Home\'s Contracts place, the Wall',
  list: 'Home\'s Contracts place, the List',
  strip: 'its paper on Home (History or Where we are in the middle where named)', dossier: 'its paper on Home, the Dossier beside it', stripWhere: 'its paper on Home, the Dossier beside it (Where we are opens the Dossier)', stripDetails: 'its paper on Home', kt: 'its paper on Home, Key terms in the middle' };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const h = await startHati({ HATI_AGENTS_AUTO: 'off' });
  /* approval rules left out: the legacy rule (5,000,000 or more needs an
     admin's yes) is what puts MK-A2 and MK-B2 on the Approvals page and in the bell */
  const W = await seedWorkspace(h, { contracts: BOOK });
  const me = (await W.admin.json('/api/bootstrap')).me;
  const r1 = fixtureContract('MK-R1', 'SaaS Agreement', 'Parcelway ApS', FOLDER_A, 900000, 'Under Review', DOC_R1);
  r1.owner = { id: me.id, name: me.name };
  await W.admin.json('/api/contracts/MK-R1', { method: 'PUT', body: { contract: r1, baseVersion: 0 } });
  const share = await W.admin.json('/api/shares', { method: 'POST', body: { durable: true, channel: 'link', purpose: 'negotiate', recipient: { name: 'Erik', email: 'erik@parcelway.example' },
    payload: { v: 1, kind: 'hati-share', org: 'Highland', sharedBy: 'Amina', at: new Date().toISOString(), docHash: 'h1', purpose: 'negotiate', purposeChosen: 'negotiate',
      contract: { id: 'MK-R1', name: 'SaaS Agreement', counterparty: 'Parcelway ApS', fields: {}, redlineText: DOC_R1, format: 'text', docText: DOC_R1, versions: [] } } } });
  const rq = await W.admin.json('/api/intake', { method: 'POST', body: { title: 'Renew the milk collection', need: 'The collection agreement needs its next term.', counterparty: 'Nandi Dairy', folder: FOLDER_A } });
  const rqId = rq && rq.request && rq.request.id;
  if (rqId) await W.admin.json('/api/intake/' + rqId, { method: 'PATCH', body: { status: 'drafted', contractId: 'MK-A2' } });
  /* a signed agreement of mine ending in 20 days (the bell's and the
     checklist's renewal rows), and a colleague's look asked of me on it and on
     MK-B1 (the checklist answers MK-B1's in place; the bell keeps MK-X1's) */
  const x1 = { ...fixtureContract('MK-X1', 'Pallet Hire', 'Mombasa Pallets', FOLDER_A, 600000, 'Signed'), expiry: day(20) };
  x1.metadata.expiryDate = day(20); x1.owner = { id: me.id, name: me.name };
  await putFixture(h, W.admin, x1);
  for (const id of ['MK-X1', 'MK-B1']) await W.unrestricted.json(`/api/contracts/${id}/pass`, { method: 'POST', body: { memberId: me.id, note: 'Please look over the term' } });
  /* a colleague asking to join a desk this reader leads (the bell's desk-join row, step 8) */
  const dj = { ...fixtureContract('MK-DJ', 'Cleaning Services', 'Sparkle Cleaners', FOLDER_A, 400000, 'Under Review'),
    desk: { leadId: me.id, leadName: me.name, roster: [{ id: me.id, name: me.name, seat: 'lead' }],
      joinRequests: [{ id: 'u-join', name: 'Wanjiru Kamau', status: 'pending', why: 'I know this supplier', at: new Date().toISOString() }] } };
  await W.admin.json('/api/contracts/MK-DJ', { method: 'PUT', body: { contract: dj, baseVersion: 0 } });

  const browser = await chromium.launch({ executablePath: EXEC, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 780 } });
  await ctx.addInitScript(WATCH);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));

  const rows = [];
  let pass = 0, fail = 0, pend = 0;
  const t0 = Date.now();
  const lap = what => console.log(`  — ${what} (${Math.round((Date.now() - t0) / 1000)} s)`);
  const record = (area, name, ok, said, why, pending) => {
    let verdict;
    if (ok) { verdict = 'PASS'; pass++; }
    else if (pending) { verdict = `PENDING step ${pending}`; pend++; }
    else { verdict = 'FAIL'; fail++; }
    rows.push({ area, name, verdict, said, why });
    console.log(`${verdict.padEnd(15)} ${area} · ${name} — ${said}${ok ? '' : ' [' + why + ']'}${ok && pending ? '  (moved early: take it off PENDING)' : ''}`);
  };
  const land = () => page.evaluate(LAND);
  /* the place stops moving: four looks a beat apart agree, or the bound runs out */
  const settle = async (ms = 3000) => { const end = Date.now() + ms; let last = '', same = 0;
    while (Date.now() < end) { const k = KEY(await land()); same = (k === last) ? same + 1 : 0; last = k; if (same >= 3) return; await pause(90); } };
  const closeAll = () => page.evaluate(() => {
    document.getElementById('cmd-palette')?.remove();
    if (typeof closeContextPanel === 'function') try { closeContextPanel(); } catch (_) { /* nothing open */ }
    if (typeof closeModal === 'function') try { closeModal(); } catch (_) { /* nothing open */ }
    document.querySelectorAll('.room-menu:not(.hidden)').forEach(m => m.classList.add('hidden'));
    /* EVERY DOOR STARTS FROM A KNOWN PLACE: a narrowing an earlier door left
       on the Contracts list (the old Open party's "only" chip) is let go, so a
       row is found whatever was pressed before it */
    if (typeof regState === 'function') try { regState().only = null; } catch (_) { /* no list yet */ }
    /* …and Home's Contracts place starts on the Wall, every filter at rest
       (step 7): a door is measured on where it lands, not on what the last
       one left narrowed */
    if (window.state && state.reg && typeof regFiltersAtRest === 'function') try { regFiltersAtRest(state.reg); state.reg.show = 'wall'; } catch (_) { /* no list yet */ }
  });
  /* ONE DOOR: reach its start, arm the watcher, press, read where it landed */
  const door = async (area, name, o) => {
    try {
      await closeAll();
      if (o.start) await o.start();
      await settle(1500);
      const before = await land();
      await page.evaluate(() => { window._door.room = false; window._door.neg = false; });
      const pressed = await o.press();
      if (pressed === false) { record(area, name, false, 'the door is not on screen', 'missing', o.pending); return; }
      /* A DEAD DOOR WEARS GREY AND SAYS WHY (CLAUDE.md): nothing to land, its reason is the answer */
      if (pressed && pressed.dead) { record(area, name, !!pressed.title, 'greyed: ' + String(pressed.title || '(no reason)').slice(0, 80), 'a dead door must say why', null); return; }
      const want = o.expect;
      const end = Date.now() + 8000;
      while (Date.now() < end) { const L = await land(); if (want && want(L)) break; await pause(100); }
      await settle();
      const L = await land();
      const w = await page.evaluate(() => window._door);
      const bad = [];
      if (L.room) bad.push('lands on the room'); else if (w.room) bad.push('the room is drawn on the way');
      if (L.negPage) bad.push('lands on the Negotiate page'); else if (w.neg) bad.push('the Negotiate page is drawn on the way');
      if (RETIRED.includes(L.view)) bad.push('a retired page: ' + L.view);
      if (!o.same && KEY(L) === KEY(before) && !L.dialog) bad.push('does nothing');
      if (want && !want(L)) bad.push('expected ' + (o.says || 'elsewhere'));
      record(area, name, !bad.length, SAY(L), bad.join('; '), o.pending);
    } catch (e) { record(area, name, false, 'the press threw', String(e && e.message || e).slice(0, 160), o.pending); }
  };
  /* the Obligations page is reached as the rail reaches it (fresh filters, obwGoFiltered): a
     contract's door narrows that page to the contract since 15 Oct 2026, and a press of the
     rail is what takes it back to the whole book */
  const go = view => page.evaluate(v => { if (v === 'redline' && typeof openNegotiations === 'function') openNegotiations({ list: true });
    else if (v === 'obligations' && typeof obwGoFiltered === 'function') obwGoFiltered({}); else setView(v); }, view);
  /* A ROW DOES NOT DEPEND ON WHERE THE LAST DOOR LEFT THE PAGE: a page that
     is not ready in its bound is reached again from a neutral one */
  const goPage = async (view, ready, arg) => { const ok = () => waitFor(page, ready || (v => state.view === v), 8000, ready ? arg : view);
    await go(view); if (await ok()) return; await go(view === 'approvals' ? 'obligations' : 'approvals'); await pause(300); await go(view); await ok(); };
  const atStart = async () => { await goPage('approvals'); };   // a neutral page that is not Home and opens no contract
  const owedFor = id => page.evaluate(i => { const c = getContract(i); let left = 0; try { left = detailsOf(c).left; } catch (_) { left = 0; }
    return !!left && ((typeof canEdit !== 'function') || canEdit()); }, id);
  /* RE-POINTED 28 Oct 2026 (Fill in the contract, the walk-through's "The contract opens"): a Workspace door lands on
     the paper and its Dossier, owed or not; its Next card carries the form's one button */
  const wsExpect = async id => { void owedFor; return E.copilot(id); };
  const dbl = sel => page.$(sel).then(async el => { if (!el) return false; await el.dblclick(); return true; });
  const enter = sel => page.$(sel).then(async el => { if (!el) return false; await el.click(); await page.keyboard.press('Enter'); return true; });
  const click = sel => page.$(sel).then(async el => { if (!el) return false; await el.click(); return true; });
  /* Enter on a row the keyboard reached (no press first: on the Contracts place a press already opens) */
  const keyEnter = sel => page.$(sel).then(async el => { if (!el) return false; await el.focus(); await page.keyboard.press('Enter'); return true; });
  /* a contract up on Home's paper */
  const onPaperFn = id => page.evaluate(i => pdOpenOnHome(i, 'copilot'), id).then(() => waitFor(page, i => window.intel && intel.paper && intel.paper.id === i, 8000, id));
  const domClick = sel => page.evaluate(s => { const el = document.querySelector(s); if (!el) return false; el.click(); return true; }, sel);
  const selectRow = async (sel) => { const ok = await click(sel); if (ok) await settle(800); return ok; };
  /* RETIRED 18 Nov 2026 (owner's pick, "Five Parts"; f1094): panelDoor and threeDoors — a list panel's Negotiation ·
     Workspace doors (data-ins-act door-nego / door-ws) were pressed on Obligations only, and a chosen duty's panel no
     longer draws them (the side-by-side ticked "tabs removed, as drawn") */

  try {
    await page.goto(h.base + '/', { waitUntil: 'networkidle' });
    await page.fill('#li-email', 'admin@example.co.ke'); await page.fill('#li-pass', 'adminpassword1'); await page.click('#li-go');
    await waitFor(page, () => window.state && Array.isArray(state.contracts) && state.contracts.some(c => c.id === 'MK-R1') && window.currentUser && currentUser(), 20000);
    await page.keyboard.press('Escape').catch(() => {});
    const en = await page.$('.lang-btn[data-lang="en"]'); if (en) await en.click();
    /* their round: two asks, sent from their link, so Negotiations lists MK-R1 */
    const cls = await page.evaluate(async () => { const c = getContract('MK-R1'); if (c._light && typeof ensureFull === 'function') await ensureFull(c);
      return negoClauseList(c).map(k => ({ id: k.clauseId, label: clauseLabel(k), text: String(k.text || k.body || '').trim() })); });
    const ask = (re, a, b) => { const k = cls.find(x => re.test(x.text)); return { clauseId: k.id, clauseLabel: k.label, oldText: k.text, newText: k.text.replace(a, b), why: 'Our position' }; };
    await h.client('erik').raw('/api/shares/' + share.token + '/respond', { method: 'POST', body: { kind: 'hati-response', action: 'decisions', decisions: [], name: 'Erik', id: 'MK-R1', at: new Date().toISOString(),
      negoProposed: [ask(/90 days/, '90 days', '75 days'), ask(/twelve months/, 'twelve months', 'six months')] } });
    await page.evaluate(async () => { await pollPendingResponses(); if (typeof loadIntake === 'function') await loadIntake(); });
    const ready = await waitFor(page, () => (getContract('MK-R1').changes || []).length >= 2, 10000);
    console.log(`the book: ${await page.evaluate(() => state.contracts.map(c => c.id).join(' '))}; their round ${ready ? 'in' : 'MISSING'}; request ${rqId || 'MISSING'}\n`);

    /* ================= A · THE LIST PAGES (the panel's shape at 1440) ================= */
    const A = 'A list pages';
    await page.evaluate(() => insForce(null));
    /* HOME'S CONTRACTS PLACE (step 7): the List has no panel — a row's one
       press, and Enter, open the paper; so does a paper on the Wall. The
       page's panel rows (three doors on MK-A2, MK-A1, MK-R1) retired with it. */
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): Contracts opens on its Folders; the List and the
       Wall are the Folders' pills ([data-ctf-show]), pressed as a person does */
    const toPlace = k => async () => { await page.evaluate(k => { regPlaceSet({ show: k }); setView('register'); }, k);
      await waitFor(page, k => !!document.querySelector(`[data-reg-home][data-ct-show="${k}"], [data-ctf-show="${k}"]`), 8000, k);
      await domClick(`[data-ctf-show="${k}"]`);
      await waitFor(page, k => !!document.querySelector(`[data-reg-home][data-ct-show="${k}"]`), 8000, k); };
    const LROW = '[data-reg-home] #reg-tbody [data-row="MK-A2"]', WCARD = '[data-reg-home] #ig-wall [data-ig-pick="MK-A2"]';
    const atList = async () => { await toPlace('list')(); await waitFor(page, s => !!document.querySelector(s), 6000, LROW); };
    await door(A, 'Contracts place, List row, one press (MK-A2)', { start: atList, press: () => click(LROW + ' td:nth-child(2)'), expect: E.paper('MK-A2'), says: SAYS.paper });
    await door(A, 'Contracts place, List row, Enter (MK-A2)', { start: atList, press: () => keyEnter(LROW), expect: E.paper('MK-A2'), says: SAYS.paper });
    /* RETIRED 16 Nov 2026 (#762): "Contracts place, List row ⋯ Workspace" — old look only: the new look's List draws no
       ⋯ column (its columns end at Value); the row's one press and Enter land on the same paper with its Dossier (above) */
    /* RE-POINTED 18 Oct 2026 (round 13 as drawn): a press on a paper chooses
       it (Jambo's panel says it), a second press opens it; and so does the
       panel's own Open the paper */
    await door(A, 'Contracts place, a paper on the Wall, pressed twice (MK-A2)', { start: async () => { await toPlace('wall')(); await waitFor(page, s => !!document.querySelector(s), 6000, WCARD); },
      press: async () => (await click(WCARD)) && click(WCARD), expect: E.paper('MK-A2'), says: SAYS.paper });
    await door(A, 'Contracts place, a paper on the Wall, then Jambo\'s Open the paper (MK-A2)', { start: async () => { await toPlace('wall')(); await waitFor(page, s => !!document.querySelector(s), 6000, WCARD); },
      press: async () => (await click(WCARD)) && (await waitFor(page, () => !!document.querySelector('#ig-dock [data-pd-ch-open="MK-A2"]'), 4000)) && click('#ig-dock [data-pd-ch-open="MK-A2"]'), expect: E.paper('MK-A2'), says: SAYS.paper });
    /* RE-POINTED 17 Oct 2026 (round 6, "One line"): "‹ Contracts" left the
       paper's line — the way back is the frame's, the Contracts place's own
       desk tab, kept once the place has settled */
    /* RE-POINTED 18 Oct 2026 (the SAP way): the desk tab is Recent's row, under the page's name in the bar */
    await door(A, 'the Contracts row in Recent (MK-A2 up)', { start: async () => { await toPlace('wall')();
        await waitFor(page, () => String(localStorage.getItem(DK_KEY) || '').includes('"home:contracts"'), 4000);
        await onPaperFn('MK-A2'); },
      press: async () => (await domClick('#dk-page')) && domClick('#dk-recent [data-dk-go="home:contracts"]'), expect: E.wall(null), says: SAYS.wall });
    await door(A, 'Contracts place, Wall | List: List', { start: toPlace('wall'), press: () => domClick('[data-reg-home] [data-ct-show="list"]'), expect: E.list(null), says: SAYS.list });
    await door(A, 'Contracts place, Wall | List: Wall', { start: toPlace('list'), press: () => domClick('[data-reg-home] [data-ct-show="wall"]'), expect: E.wall(null), says: SAYS.wall });
    /* RE-POINTED 16 Oct 2026: the place's stages are the Stage box (owner: "take
       the status choices and put them in a dropdown"); In Review chosen in it.
       RE-POINTED AGAIN 21 Oct 2026 (Part 8, the owner picked "the Legora way"):
       the stages are a group under "+ Filter"; In Review chosen there */
    /* RETIRED 16 Nov 2026 (#762): "Contracts place, In Review under + Filter (the Wall)" — old look only: the drawn
       new-look head has no + Filter (index.html: ".ct-head :is(.lh-add…){display:none}", an applied filter's chip
       stays); a stage still reaches the Wall by the Board's Open N on a stage (below) */
    /* THE BOARD'S NUMBERS land on the place: a set (regShowOnly) and a stage (regGoFiltered) */
    let boardN = -1;
    const boardDoor = (fig, stage) => async () => { await page.evaluate(f => { setView('dashboard'); hbSetFace('board'); hbDig(f); }, fig);
      const sel = stage ? `[data-hb-open][data-hb-stage="${stage}"]` : '[data-hb-open]:not([data-hb-stage])';
      await waitFor(page, s => !!document.querySelector(s), 8000, sel);
      boardN = await page.evaluate(s => { const b = document.querySelector(s); return b ? new Set(String(b.getAttribute('data-hb-open') || '').split(',').filter(Boolean)).size : -1; }, sel); };
    await door(A, 'the Board\'s Open N, a set (f:live)', { start: boardDoor('f:live'), press: () => domClick('[data-hb-open]:not([data-hb-stage])'),
      expect: L => boardN > 0 && E.wall(boardN)(L), says: SAYS.wall + ', narrowed to the set the number named' });
    /* RE-POINTED 3 Dec 2026 (THE BOOK'S NUMBERS — ONE DEFINITION EACH, 2 Dec): the Board's stage figures name the
       book's stages (HB_FIGS stage 'review', js/bookcount.js BOOK_STAGES), not the status word; the door carries
       data-hb-stage="review" and lands on the Contracts place's In review tab (REG_STAGE_TABS 'review') */
    await door(A, 'the Board\'s Open N, a stage (f:review)', { start: boardDoor('f:review', 'review'), press: () => domClick('[data-hb-open][data-hb-stage="review"]'),
      expect: L => E.wall(null)(L) && E.stageTab('review')(L), says: SAYS.wall + ', on In Review' });
    /* Negotiations */
    /* RE-POINTED 16 Nov 2026 (#762): Negotiations is ONE table (.ngn-table, tr[data-ngn-row]); a row CHOOSES, the chosen
       row pressed again opens it (a double-click is both presses) */
    const NGR = '.ngn-table tr[data-ngn-row="MK-R1"]';
    const NG = () => !!document.querySelector('.ngn-table tr[data-ngn-row="MK-R1"]');
    await door(A, 'Negotiations row, double-click (MK-R1)', { start: () => goPage('redline', NG), press: () => dbl(NGR), expect: E.red('MK-R1'), says: SAYS.red });
    await door(A, 'Negotiations row, Enter (MK-R1)', { start: () => goPage('redline', NG), press: () => enter(NGR), expect: E.red('MK-R1'), says: SAYS.red });
    /* RE-POINTED 16 Nov 2026 (#762): the chosen round's panel is THE PRESSED ROUND ALONE — ONE black button, Open the
       redlines (data-ngn-open), where the Negotiation door stood. RETIRED: its Workspace door — old look only (the five
       parts draw one button; the paper with its Dossier is the Contracts row's and every Workspace door's landing) */
    await door(A + ' · Negotiations', 'Open the redlines, the panel\'s one button (MK-R1)', { start: async () => { await goPage('redline', NG);
        if (!(await page.evaluate(s => { const r = document.querySelector(s); return !!(r && r.classList.contains('is-sel')); }, NGR))) await selectRow(NGR); },
      press: () => domClick('#ins-panel [data-ngn-open="MK-R1"]'), expect: E.red('MK-R1'), says: SAYS.red });
    /* Approvals & signing */
    const AP = () => !!document.querySelector('[data-ap-row="MK-A2"]');
    await door(A, 'Approvals row, double-click (MK-A2)', { start: () => goPage('approvals', AP), press: () => dbl('[data-ap-row="MK-A2"]'), expect: E.signing('MK-A2'), says: SAYS.signing });
    await door(A, 'Approvals row, Enter (MK-A2)', { start: () => goPage('approvals', AP), press: () => enter('[data-ap-row="MK-A2"]'), expect: E.signing('MK-A2'), says: SAYS.signing });
    /* RETIRED 16 Nov 2026 (#762): "Approval panel, Open Before you sign" — old look only: the chosen approval's panel is
       THE FIVE PARTS with no button (apnLeadFiveHtml: Approve and Decline stay on the row); the row's own press and Enter
       land on Before you sign (above) */
    /* Obligations */
    /* RE-POINTED 16 Nov 2026 (#762): the Obligations page is the project list (obnRender): ONE table, .obn-table */
    const OBK = n => `MK-A1::ob-a1-${n}`, OBR = n => `.obt-cols [data-ob-key="${OBK(n)}"]`;
    /* RE-POINTED 19 Nov 2026 (We owe · They owe, the owner's pick): a duty is a line in its column, on the tab that holds it
       (Next 30 days · Later · Done); the tab is pressed by its own button, every column shown in full */
    const OBTAB = async n => { for (const k of ['open', 'later', 'done']){
      await page.evaluate(k => { const b = document.querySelector(`[data-obn-tab="${k}"]`); if (b) b.click(); document.querySelectorAll('[data-obt-more]').forEach(m => m.click()); }, k).catch(() => {});
      await page.evaluate(() => document.querySelectorAll('[data-obt-more]').forEach(m => m.click())).catch(() => {});
      if (await page.evaluate(s => !!document.querySelector(s), OBR(n)).catch(() => false)) return true; } return false; };
    const OBROW = OBR(1);
    const OBSAYS = 'the paper\'s Duties page, that duty chosen';
    await door(A, 'Obligations row, double-click (MK-A1)', { start: async () => { await goPage('obligations'); await OBTAB(1); },
      press: () => dbl(OBROW), expect: E.obRow('MK-A1', OBK(1)), says: OBSAYS });
    await door(A, 'Obligations row, Enter (MK-A1)', { start: async () => { await goPage('obligations'); await OBTAB(1); },
      press: () => enter(OBROW), expect: E.obRow('MK-A1', OBK(1)), says: OBSAYS });
    /* the row pressed is the row chosen, whatever tab either list was left on */
    await door(A, 'Obligations row from the Completed tab, double-click (MK-A1, a done one)', {
      /* RE-POINTED 16 Nov 2026 (#762): Completed is the state list's "done" (#obn-state) */
      start: async () => { await goPage('obligations'); await OBTAB(2); },
      press: () => dbl(OBR(2)), expect: E.obRow('MK-A1', OBK(2)), says: OBSAYS });
    await page.evaluate(() => obwGoFiltered({}));
    /* RE-POINTED 15 Oct 2026: the Board's Obligations view (and its Overdue tab) went; a later row is still the row chosen */
    await door(A, 'Obligations row, a later one (MK-A1)', {
      start: async () => { await goPage('obligations'); await OBTAB(3); },
      press: () => dbl(OBR(3)), expect: E.obRow('MK-A1', OBK(3)), says: OBSAYS });
    /* RE-POINTED 18 Nov 2026 (owner's pick by name, "Five Parts"; f1094; the side-by-side ticked "tabs removed, as
       drawn"): a chosen duty's panel no longer carries Negotiation · Workspace; its contract row is the door to the
       contract — the paper's Obligations face, that row open (obOpenContract, as the row's own double-click) */
    /* RE-POINTED 19 Nov 2026 (We owe · They owe, the Legora panel): the contract's door is "Open the paper" (data-obt-paper);
       the quoted words, pressed, show that passage (data-ob-show, as before) */
    await door(A, 'Obligations panel, Open the paper (MK-A1)', { start: async () => { await goPage('obligations'); await OBTAB(1); await selectRow(OBROW); },
      press: () => domClick('#ins-panel [data-obt-paper]'), expect: E.obRow('MK-A1', OBK(1)), says: OBSAYS });
    await door(A, 'Obligations panel, the quoted words (MK-A1)', { start: async () => { await goPage('obligations'); await OBTAB(1); await selectRow(OBROW); },
      press: () => domClick('#ins-panel [data-ob-show]'), expect: E.paper('MK-A1'), says: 'that passage on Home\'s paper' });
    /* Parties */
    const CU = 'tr[data-cu-cust="naivas supermarkets"]';
    const naivas = await page.evaluate(() => (typeof cuIdsOf === 'function' && typeof cuView === 'function') ? cuIdsOf(cuView(cuCustomerOf('naivas supermarkets'))).length : 0);
    /* THE NUMBER PRESSED IS THE NUMBER READ: the party's row counts its
       agreements (three, the closed one too); the wall says the same three,
       its amendment beside them */
    const naivasN = await page.evaluate(() => (typeof cuView === 'function') ? cuView(cuCustomerOf('naivas supermarkets')).items.length : 0);
    /* RE-POINTED (B1 pass 4, round 13 as drawn: the count line says the agreements, "N of M contracts", never "· 1 amendment"
       or "· K closed" after it — the amendment rides on its agreement's paper) */
    const naivasSaid = `${naivasN} of ${naivasN} contracts`;
    const naivasName = await page.evaluate(() => (typeof cuView === 'function') ? cuView(cuCustomerOf('naivas supermarkets')).name : '');
    const PARTY = E.party('naivas supermarkets', naivasName), PSAYS = 'Parties, ' + naivasName + ' chosen, its panel open';
    /* the panel's "All N agreements on Contracts": the Contracts place narrowed to the party, its N agreements */
    const PCTS = L => L.view === 'dashboard' && L.face === 'paper' && !L.paper && L.place && L.only === naivas, PCSAYS = 'Contracts narrowed to ' + naivasName + ', its ' + naivasN + ' agreements';
    void naivasSaid;
    /* RE-POINTED 16 Nov 2026 (#762): an opened party stays on its own page (the party screen) until its ‹ Parties — the
       list is reached by that way back, as a person does */
    const toParties = async () => { await goPage('customers'); await waitFor(page, s => !!document.querySelector(s), 6000, CU); };
    /* RETIRED 19 Nov 2026 (the Parties round, owner's drawings: "a second press on a row does nothing"): Parties row,
       double-click and Enter — the list is the landing page and a row only chooses; its panel's doors go on */
    /* RE-POINTED 16 Nov 2026 (#762): the party's panel is THE FIVE PARTS — its "Open party · N agreements" row
       (data-cun-open) is the door. RETIRED: "Open on Explorer" — old look only (the five parts draw no Explorer door) */
    const cuChoose = async () => { await toParties();
      if (!(await page.evaluate(s => { const r = document.querySelector(s); return !!(r && r.classList.contains('is-sel')); }, CU))) await selectRow(CU); };
    /* RE-POINTED 19 Nov 2026: Open party is gone; the panel's last line opens all the party's agreements on Contracts */
    await door(A, 'Parties panel, All agreements on Contracts (Naivas)', { start: cuChoose,
      press: () => domClick('#ins-panel [data-cun-cts="naivas supermarkets"]'), expect: PCTS, says: PCSAYS });
    /* Requests */
    /* RE-POINTED 16 Nov 2026 (#762): Requests is ONE table (.ikn-table, tr[data-ikn-row]); a drafted request sits under
       the tab "Drafted" ([data-ikn-tab="drafted"]) */
    const RQ = rqId ? `.ikn-table tbody tr[data-ikn-row="${rqId}"]` : '#none';
    const toRequests = async () => { await goPage('intake'); await waitFor(page, () => !!document.querySelector('.ikn-page'), 6000);
      if (!(await page.$(RQ))) await domClick('[data-ikn-tab="drafted"]'); await waitFor(page, s => !!document.querySelector(s), 6000, RQ); };
    await door(A, 'Requests row, double-click (→ MK-A2)', { start: toRequests, press: () => dbl(RQ), expect: E.dossier('MK-A2'), says: SAYS.dossier });
    await door(A, 'Requests row, Enter (→ MK-A2)', { start: toRequests, press: () => enter(RQ), expect: E.dossier('MK-A2'), says: SAYS.dossier });
    /* RE-POINTED 16 Nov 2026 (#762): the chosen request's panel has ONE door to its contract, Open (data-ikn-open), where
       the Negotiation · Workspace doors stood. RETIRED: the Negotiation door — old look only (the request's panel draws
       one door) */
    await door(A + ' · Requests', 'Open, the panel\'s door (MK-A2)', { start: async () => { await toRequests(); await selectRow(RQ); },
      press: () => domClick('#ins-panel [data-ikn-open="MK-A2"]'), expect: E.dossier('MK-A2'), says: SAYS.dossier });
    /* THE WORKSPACE DOOR PUTS AWAY A FACE LEFT OPEN: on a contract that owes
       nothing it lands on the paper with Jambo, whatever face an earlier press
       left up for that contract */
    /* (the Contracts panel's own row retired with the page's panel, step 7) */
    /* RETIRED 18 Nov 2026 (owner's pick, "Five Parts"; f1094): "Obligations panel Workspace, Fill in left open" — the
       duty's panel has no Workspace door now (the panel's contract row lands on the paper's Obligations face instead,
       pressed above) */
    /* ---- THE PANEL'S CHECKLIST: needsYouGo, the one door every list's panel
       presses (insNeedsHtml draws needsYouOf) ---- */
    const NEED = {
      details: id => ({ expect: E.fill(id), says: SAYS.fill }),
      approval: id => ({ expect: E.signing(id), says: SAYS.signing + ' (as the bell\'s row: owner, 15 Oct 2026)' }),
      refused: id => ({ expect: E.signing(id), says: SAYS.signing }), sign: id => ({ expect: E.signing(id), says: SAYS.signing }),
      quiet: id => ({ expect: E.red(id), says: SAYS.red }), review: id => ({ expect: E.red(id), says: SAYS.red }), suggest: id => ({ expect: E.red(id), says: SAYS.red }),
      look: (id, view) => ({ expect: L => L.view === view && !L.room, says: 'answered where it stands (Done)', same: true }),
      renewal: id => ({ expect: E.obTab(id), says: SAYS.obTab + ', where the renewal is decided' }),
      note: id => ({ expect: E.paper(id), says: 'beside Home\'s paper, the notes drawer open' }),
      join: id => ({ expect: E.dossier(id), says: SAYS.dossier + ', the desk sheet over it' }),
    };
    const checklist = async (area, view, reach, rowSel, id, skip = []) => {
      const at = async () => { await reach(); await selectRow(rowSel); };
      await at();
      const kinds = [...new Set(await page.evaluate(() => [...document.querySelectorAll('#ins-panel [data-ins-need]')].map(b => b.getAttribute('data-ins-need'))))].filter(k => !skip.includes(k));
      if (!kinds.length) console.log(`  (${area}: no checklist row on ${id})`);
      for (const k of kinds) {
        const n = NEED[k] ? NEED[k](id, view) : { expect: L => !L.room && !L.negPage, says: 'anywhere but the room' };
        await door(area, `checklist "${k}" (${id})`, { start: at, press: () => domClick(`#ins-panel [data-ins-need="${k}"]`), ...n });
      }
    };
    const reachList = (view, sel) => () => goPage(view, s => !!document.querySelector(s), sel);
    /* (the Contracts panel's checklist retired with the page's panel, step 7;
       the same builder is pressed below on four lists) */
    await checklist(A + ' · Negotiations', 'redline', reachList('redline', NGR), NGR, 'MK-R1');
    await checklist(A + ' · Approvals', 'approvals', reachList('approvals', '[data-ap-row="MK-A2"]'), '[data-ap-row="MK-A2"]', 'MK-A2');
    await checklist(A + ' · Obligations', 'obligations', reachList('obligations', OBROW), OBROW, 'MK-A1');
    await checklist(A + ' · Requests', 'intake', toRequests, RQ, 'MK-A2');

    lap('the list pages, wide');
    /* ================= A · THE SAME PAGES, NARROW (the full table, one press opens) ================= */
    await page.evaluate(() => insForce(false));
    /* (the Contracts place's List draws no inspector, so this switch does not
       move it — its row's one press, Enter and ⋯ Workspace are measured
       above; it narrows to four columns by its own width, not by this; step 7) */
    await door(A, 'Negotiations row, one press, narrow (MK-R1)', { start: () => goPage('redline', NG), press: () => click('#reg-tbody [data-row="MK-R1"] td:nth-child(2)'), expect: E.red('MK-R1'), says: SAYS.red });
    await door(A, 'Approvals Open, narrow (MK-A2)', { start: () => goPage('approvals', () => !!document.querySelector('[data-ap-open="MK-A2"]')), press: () => click('[data-ap-open="MK-A2"]'), expect: E.signing('MK-A2'), says: SAYS.signing });
    /* narrow, the Board's view is the full table too: every row drawn, none chosen (no panel) */
    await door(A, 'Obligations row, one press, narrow (MK-A1)', { start: () => goPage('obligations', () => !!document.querySelector('.obw-table tr[data-obw-row="ob-a1-1"]')),
      /* RE-POINTED 16 Nov 2026 (#762): an obligation opens on its contract's paper, the Obligations face (obOpenContract → pd2ObGo) */
      press: () => click('.obw-table tr[data-obw-row="ob-a1-1"] .obw-when'), expect: E.obTab('MK-A1'), says: SAYS.obTab });
    await door(A, 'Obligations Open contract, narrow (MK-A1, a later one)', { start: () => goPage('obligations', () => !!document.querySelector('tr[data-obw-row="ob-a1-3"] [data-obw-open]')),
      press: () => click('tr[data-obw-row="ob-a1-3"] [data-obw-open]'), expect: E.obTab('MK-A1'), says: SAYS.obTab });
    /* narrow, no panel: a press opens the party's agreements on Contracts (the old door, kept where there is no panel) */
    await door(A, 'Parties row, one press, narrow (Naivas)', { start: toParties, press: () => click(CU), expect: PCTS, says: PCSAYS });
    await door(A, 'Requests Open, narrow (→ MK-A2)', { start: async () => { await goPage('intake'); await domClick('[data-ik-view="all"]'); await waitFor(page, () => !!document.querySelector('[data-ik-open="MK-A2"]'), 6000); },
      press: () => click('[data-ik-open="MK-A2"]'), expect: E.paper('MK-A2'), says: SAYS.paper });
    await page.evaluate(() => insForce(null));

    lap('the list pages, narrow');
    /* ================= W · EVERY OTHER DOOR NAMED WORKSPACE (roomHomeLand) ================= */
    const WS = 'W the other Workspace doors';
    const wsSays = async id => ((await owedFor(id)) ? SAYS.fill : SAYS.copilot);
    /* RE-POINTED (step 8): the Board's contract card is the Lifeline strip
       now, and its Open is the Workspace doors' one landing (roomHomeLand) */
    /* the Board's contract strip and its Open RETIRED 9 Nov 2026 with the strip */
    await door(WS, 'Explorer\'s card (MK-A1)', {
      start: async () => { await page.evaluate(() => { setView('dashboard'); hbOpenExplorer(); }); await waitFor(page, () => window.hbFace && hbFace() === 'explorer', 8000);
        await page.evaluate(() => igExplain('MK-A1')); await waitFor(page, () => !!document.querySelector('[data-ig-ws="MK-A1"]'), 8000); },
      press: () => domClick('[data-ig-ws="MK-A1"]'), expect: await wsExpect('MK-A1'), says: await wsSays('MK-A1') });
    await door(WS, 'the Negotiate page\'s Open workspace, the page opened by name (MK-R1)', {
      start: async () => { await page.evaluate(() => openRedlineWorkbench('MK-R1', { page: true })); await waitFor(page, () => !!document.querySelector('[data-rl-open-ws]'), 8000); },
      press: () => click('[data-rl-open-ws]'), expect: await wsExpect('MK-R1'), says: await wsSays('MK-R1') });

    lap('the other Workspace doors');
    /* ================= B · THE RAIL ================= */
    const B = 'B the rail';
    const rail = v => page.evaluate(v => { const b = document.querySelector(`#side-nav .nav-item[data-view="${v}"]`); if (!b) return false; b.click(); return true; }, v);
    await door(B, 'Home', { start: () => goPage('obligations'), press: () => rail('dashboard'), expect: E.page('dashboard'), says: 'Home' });
    /* THE FOLD'S OPENER IS THE CONTRACTS DOOR since its item went (step 7) */
    const opener = k => page.evaluate(k => { const b = document.querySelector(`#side-nav [data-nav-fold-open="${k}"]`); if (!b) return false; b.click(); return true; }, k);
    await door(B, 'Contracts (the fold\'s opener)', { start: atStart, press: () => opener('register'), expect: E.wall(null), says: 'Home\'s Contracts place (the Wall)' });
    /* AND HOME IS NOT THE CONTRACTS PLACE (the drawing: rail Home → the
       Board): from the place, the rail's Home door lands on the Board */
    await door(B, 'Home, from the Contracts place', { start: () => page.evaluate(() => setView('register')), press: () => rail('dashboard'), expect: E.face('board'), says: 'the Board' });
    await door(B, 'Negotiations (in the fold)', { start: atStart, press: () => rail('redline'), expect: E.ngList, says: 'the Negotiations list' });
    await door(B, 'Parties (in the fold)', { start: atStart, press: () => rail('customers'), expect: E.page('customers'), says: 'the Parties list' });
    await door(B, 'Approvals & signing', { start: () => goPage('obligations'), press: () => rail('approvals'), expect: E.page('approvals'), says: 'the Approvals list' });
    await door(B, 'Obligations', { start: atStart, press: () => rail('obligations'), expect: E.page('obligations'), says: 'the Obligations list' });
    await door(B, 'Requests', { start: atStart, press: () => rail('intake'), expect: E.page('intake'), says: 'the Requests list' });
    await door(B, 'setView(\'register\') by name', { start: atStart, press: () => page.evaluate(() => { setView('register'); return true; }), expect: E.wall(null), says: 'Home\'s Contracts place (the Wall)' });

    lap('the rail');
    /* ================= C · THE BELL ================= */
    const C = 'C the bell';
    const BELL = {
      approval: a => E.signing(a.id), 'ap-refused': a => E.signing(a.id), 'ap-cleared': a => E.signing(a.id), signature: a => E.signing(a.id),
      'cp-accepted': a => E.signing(a.id), handover: a => E.signing(a.id),
      negotiation: a => E.red(a.id), 'review-mine': a => E.red(a.id), 'review-out': a => E.red(a.id), 'review-back': a => E.red(a.id),
      suggest: a => E.red(a.id), 'suggest-back': a => E.red(a.id), 'desk-quiet': a => E.red(a.id),
      /* RE-POINTED 16 Nov 2026 (#762): an obligation opens on its contract's paper, the Obligations face (obOpenContract → pd2ObGo) */
      details: a => E.fill(a.id), obligation: a => E.obTab(a.id),
      link: () => E.boardFace, watch: () => E.boardFace, gift: () => E.boardFace,
      request: () => E.page('intake'), 'note-due': () => E.page('mynotes'),
      /* the weekly walk is a lesson in Jambo's panel: the week's walk drawn there is where it lands */
      'week-walk': () => (L => !!L.weekWalk && !L.room && !L.negPage),
    };
    /* the bell's rows that opened the room through openWorkspace land on the
       contract's strip since step 8 (a renewal on its Details, where the
       renewal card is); a request row that carries a contract (a lane's
       draft) opens its strip too */
    const BELL_ROOM = ['cp-ready', 'look', 'cert-lapsed', 'desk-join', 'renewal'];
    const roomRow = a => BELL_ROOM.includes(a.kind) || (a.kind === 'request' && !!a.id);
    const stripRow = a => a.kind === 'renewal' ? E.obTab(a.id) : E.dossier(a.id);
    /* one row of every kind the bell draws on this book, and every approval row (step 2's own door) */
    const alerts = await page.evaluate(() => buildAlerts().map((a, i) => ({ i, kind: a.kind, id: a.id, obId: a.obId || null, ends: !!a.ends, rid: a.rid || null })));
    /* RE-POINTED 23 Oct 2026 (THE ONE DESK, the bell the Legora way): the bell's panel draws the one
       desk's rows (ndPanelHtml) and News apart. A bell signal is pressed on the row that stands for it
       there: its own row (data-nd-al, the bell's own door), the row of your move it would double
       (ND_AL_ROWS's kinds, the checklist's door), the piece Jambo prepared for it (Look → the Board's
       card), the bundle of details, the company's row; News on its own tab, the old rows. */
    const rowFor = a => page.evaluate(a => {
      const D = ndRead(), rows = D.jambo.concat(D.you), id = String(a.id || '');
      const AL = { 'review-mine': ['review'], suggest: ['suggest'], look: ['look'], details: ['details'], 'note-mine': ['note'], approval: ['approval', 'refused'], 'ap-refused': ['refused'], 'desk-quiet': ['quiet'], 'desk-join': ['join'], negotiation: ['quiet'], renewal: ['renewal'], signature: ['sign'] };
      const PK = { negotiation: ['answer'], 'desk-quiet': ['answer'], renewal: ['renewal', 'notice'], details: ['read'] };
      const cid = it => String((it && (it.cid || (it.c && it.c.id))) || '');
      if (ndIsNews(a)) { const i = D.news.findIndex(x => x.kind === a.kind && String(x.id || '') === id); return i >= 0 ? { type: 'news', i } : null; }
      let r = rows.find(x => x.al && x.al.kind === a.kind && String(x.al.id || '') === id);
      if (r) return { type: 'al', key: r.key };
      if (['settings-ask', 'access-review', 'email-off'].includes(a.kind)) { r = rows.find(x => x.company || x.setup); return r ? { type: r.company ? 'company' : 'setup', key: r.key } : null; }
      if (a.kind === 'note-due') { r = rows.find(x => x.y && x.y.k === 'note'); return r ? { type: 'note', key: r.key } : null; }
      if (a.kind === 'request' && !a.rid) { r = rows.find(x => x.y && x.y.k === 'req'); return r ? { type: 'req', key: r.key } : null; }
      const ks = a.ends ? [] : (AL[a.kind] || []);
      r = rows.find(x => x.y && x.y.k === 'c' && String(x.y.x.c.id) === id && ks.includes(x.y.x.it.kind));
      if (r) return { type: 'c', key: r.key, ck: r.y.x.it.kind };
      r = rows.find(x => x.bundle && x.bundle.some(d => String(d.x.c.id) === id && ks.includes(d.x.it.kind)));
      if (r) return { type: 'bundle', key: r.key };
      r = rows.find(x => x.it && ((cid(x.it) === id && ((PK[a.kind] || []).includes(x.it.kind) || (ND_MERGE[x.it.kind] || []).some(k => ks.includes(k))))
        || (a.kind === 'request' && a.rid && x.it.kind === 'lane' && x.it.r && String(x.it.r.id) === String(a.rid))
        || (x.it.kind === 'week' && (x.it.evs || []).some(e => e && ((a.obId && e.type === 'obligation' && String(e.obId) === String(a.obId)) || (a.ends && e.type === 'expiry' && String(e.cid) === id))))));
      return r ? { type: 'piece', key: r.key } : null;
    }, a);
    const ROW_SAYS = { piece: 'the contract, where the piece\'s work is (the Board for a piece about no one contract)', bundle: 'Home\'s Contracts place, narrowed to the contracts owing details', company: 'Settings, the company\'s card', setup: 'the setup door' };
    const seen = new Set();
    for (const a of alerts) {
      const k = a.kind === 'approval' ? a.kind + ':' + a.id : a.kind; if (seen.has(k)) continue; seen.add(k);
      const want = BELL[a.kind] ? BELL[a.kind](a) : null;
      const hit = await rowFor(a);
      const own = !hit || hit.type === 'al' || hit.type === 'news';
      const need = hit && hit.type === 'c' ? (hit.ck === 'look' ? { expect: E.paper(a.id), says: SAYS.paper } : NEED[hit.ck] ? NEED[hit.ck](a.id, 'dashboard') : null) : null;
      const expect = own ? (roomRow(a) ? stripRow(a) : (want || (L => !L.room && !L.negPage)))
        : need ? need.expect
        /* RE-POINTED 16 Nov 2026 (owner: a Needs-you row "should take me to the contract and not point me to the board"):
           a piece about one contract opens it where its work is (ndRowGo) — the bell kind's own place; else the Board */
        : hit.type === 'piece' ? (a.kind === 'renewal' ? E.obTab(a.id) : a.id && want ? want : E.boardFace)
        : hit.type === 'bundle' ? (L => L.view === 'dashboard' && L.place && !!L.only)
        : hit.type === 'company' ? E.page('team')
        : (L => !L.room && !L.negPage);
      const says = own ? (roomRow(a) ? (a.kind === 'renewal' ? SAYS.obTab : SAYS.strip) : want ? 'its place on Home' : 'anywhere but the room')
        : need ? need.says : (ROW_SAYS[hit.type] || 'anywhere but the room');
      await door(C, `${a.kind} (${a.id || '—'})${hit && !own ? ' · as the one desk\'s ' + hit.type + ' row' : ''}`, { start: atStart,
        press: async () => {
          if (!hit) return false;
          await page.click('#hdr-notify'); /* the panel button opens on the Guide (owner, 14 Nov 2026): the Alerts tab is pressed to read the alerts */ await page.evaluate(() => { const t = document.querySelector('#context-panel [data-pt-face="alerts"]'); if (t && window.state && state.panelOpen) t.click(); });
          /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the bell's Alerts face is ONE list (ndBellNlHtml,
             .ndb): Needs you, then News under it — no tabs; each row's ONE Open (.ndb-open) presses its own door */
          if (hit.type === 'news') {
            if (await page.$('#context-panel [data-al-tab="news"]')) await page.evaluate(() => document.querySelector('#context-panel [data-al-tab="news"]').click());
            if (!(await waitFor(page, i => !!document.querySelector(`#context-panel [data-alert-i="${i}"]`), 5000, hit.i))) return false;
            return page.evaluate(i => { const b = document.querySelector(`#context-panel [data-alert-i="${i}"]`); if (!b) return false; b.click(); return true; }, hit.i);
          }
          /* the panel keeps the tab last chosen: Needs you first */
          await waitFor(page, () => !!document.querySelector('#context-panel [data-al-tab="need"], #context-panel .ndb'), 5000);
          await page.evaluate(() => { const t = document.querySelector('#context-panel [data-al-tab="need"]'); if (t && !t.classList.contains('on')) t.click(); });
          const sel = `#context-panel [data-nd-row="${hit.key}"]`;
          if (!(await waitFor(page, s => !!document.querySelector(s), 5000, sel))) return false;
          return page.evaluate(s => { const b = document.querySelector(s + ' .ndb-open, ' + s + ' .nd-btn'); if (!b) return false; b.click(); return true; }, sel);
        },
        expect, says });
    }
    if (!alerts.some(a => a.kind === 'approval')) record(C, 'approval row present', false, 'no approval row on this book', 'the fixture lost its approval');
    /* EVERY ROOM-BOUND KIND IS DRAWN AND PRESSED (step 8 seeded the three
       this book did not draw); one missing is a fixture lost, and fails */
    const drawn = new Set(alerts.map(a => a.kind));
    for (const k of BELL_ROOM.filter(k => !drawn.has(k)))
      record(C, `${k} — not drawn on this book`, false, 'not drawn, so not pressed', 'the fixture lost this row', null);
    const unseen = Object.keys(BELL).filter(k => !drawn.has(k));
    if (unseen.length) console.log(`  the bell's kinds not drawn on this book (not pressed): ${unseen.join(' ')}`);

    lap('the bell');
    /* ================= D · JAMBO'S BOX, HIS CHIPS, ⌘K, THE TOP BAR ================= */
    const D = 'D Jambo';
    const onPaper = id => async () => { await page.evaluate(i => pdOpenOnHome(i, 'copilot'), id); await waitFor(page, i => window.intel && intel.paper && intel.paper.id === i && !!document.getElementById('igd-input'), 8000, id); };
    const say = word => async () => {
      if (!(await page.$('#igd-input'))) return false;
      await page.click('#igd-input'); await page.fill('#igd-input', ''); await page.type('#igd-input', word, { delay: 10 });
      /* RE-PINNED 28 Oct 2026 ("Door above the box": typed words are the brain's but a page's one name): the free readers, asked as a chip asks (chipEnter) */ await chipEnter(page, '#igd-input'); return true; };
    const R1owed = await owedFor('MK-R1');
    /* RE-POINTED 26 Nov 2026 (NEGOTIATE, THEN FILL IN, owner: "You should negotiate or redline a contract and once you are
       done, you then fill in the contract right before signing"): while a change is still open on MK-R1 (their round is
       in), Fill in waits and its door says so and takes the reader to Redlines beside the paper (pd2FillHeldWhy 'open' →
       pd2FillHeldSay → pdRedOpen); only a clear table fills */
    const R1open = await page.evaluate(() => { const c = getContract('MK-R1'); return !!(c && typeof negoFillOpenCount === 'function' && negoFillOpenCount(c) > 0); });
    const fillWant = R1open ? E.red('MK-R1') : R1owed ? E.fill('MK-R1') : E.paper('MK-R1');
    const fillSays = R1open ? SAYS.red + ' (Fill in waits for the open changes)' : SAYS.fill;
    /* each word pressed from the bare paper, as the chips are: since the ruling above, "fill in" leaves Redlines open,
       and the next word must be measured from the paper with Jambo, not from the face the last word opened */
    const onBarePaper = id => async () => { await page.evaluate(() => ['pdFillClose', 'pdRedClose', 'pdSignClose', 'pdAmendClose'].forEach(f => { try { if (typeof window[f] === 'function') window[f](); } catch (_){} })); await onPaper(id)(); };
    const WORDS = [
      ['redline', E.red('MK-R1'), SAYS.red], ['sign', E.signing('MK-R1'), SAYS.signing],
      /* RE-POINTED 23 Nov 2026 (owner, "Duties, end to end"): the word lands where the Duties card does — the contract's
         Duties page in the middle (the hidden tab it used to turn is gone) */
      ['fill in', fillWant, fillSays], ['obligations', E.obTab('MK-R1'), SAYS.obTab],
      ['history', E.board('MK-R1', 'hist'), SAYS.strip], ['board', E.face('board'), 'the Board'],
      ['contracts', E.folders, SAYS.folders], ['list', E.list(null), SAYS.list], ['wall', E.wall(null), SAYS.wall], ['calendar', E.face('calendar'), 'Home\'s Calendar'], ['explorer', E.face('explorer'), 'Home\'s Explorer'],
      ['MK-A1', E.paper('MK-A1'), 'that contract\'s paper'],
    ];
    for (const [w, want, says] of WORDS)
      await door(D, `the word "${w}" (on MK-R1)`, { start: onBarePaper('MK-R1'), press: say(w), expect: want, says });
    const chips = await (async () => { await onPaper('MK-R1')(); return page.evaluate(() => [...document.querySelectorAll('[data-ca-chip]')].map(b => b.getAttribute('data-ca-chip'))); })();
    const CHIP = { redline: E.red('MK-R1'), sign: E.signing('MK-R1'), history: E.board('MK-R1', 'hist'),
      fill: fillWant, oblig: E.obTab('MK-R1'),
      /* RE-POINTED 15 Oct 2026: the chips are the next steps now, so "share" is
         drawn; it answers with Jambo's share card and stays on the paper */
      share: E.paper('MK-R1'),
      /* ROUND 3 AS DRAWN (18 Oct 2026): the owed chips — "answer the redlines"
         opens the Redlines face, "name a signer" the signing route's editor */
      answer: E.red('MK-R1'), signer: L => !!L.route };
    /* each chip from the paper with no face open (15 Oct 2026): the chips are
       the next steps now, and an open face (Redlines after the "redline"
       chip) rightly moves them on */
    /* RE-POINTED 21 Oct 2026: the chips are the NEXT STEPS (caNextSteps, CA_NEXT_MAX 4) and move on as
       the contract does, so each chip is pressed only while it is still offered on the bare paper — a
       step that has moved off the four is said, not pressed (it is not a door on screen) */
    const chipNow = () => page.evaluate(() => [...document.querySelectorAll('[data-ca-chip]')].map(b => b.getAttribute('data-ca-chip')));
    for (const k of [...new Set(chips)]) {
      await onBarePaper('MK-R1')();
      if (!(await chipNow()).includes(k)) { console.log(`  the chip "${k}" is no longer among the next steps on MK-R1 (not pressed)`); continue; }
      await door(D, `the chip "${k}" (on MK-R1)`, { start: onBarePaper('MK-R1'), same: k === 'share' || k === 'signer', press: () => domClick(`[data-ca-chip="${k}"]`), expect: CHIP[k] || (L => !L.room && !L.negPage), says: CHIP[k] ? 'its place on Home' : 'anywhere but the room' });
    }
    if (!chips.length) record(D, 'the chips are drawn', false, 'no chip above the box', 'missing');
    /* THE WALL'S TWO WAYS IN (the overnight work order, steps 3 and 4): each
       makes a contract, and lands on ITS paper — Fill in beside it while
       anything is owed — never the room and never the pop-up's way round */
    const known = () => page.evaluate(() => state.contracts.map(c => c.id));
    const isNew = ids => L => L.view === 'dashboard' && L.face === 'paper' && !!L.paper && !ids.includes(L.paper) && (L.pd === 'fill' || L.pd === '');
    const NEWSAYS = 'the new contract on Home\'s paper (Fill in beside it while owed)';
    const onWall = async () => { await page.evaluate(() => { if (typeof caHomeWall === 'function') caHomeWall(); });
      await waitFor(page, () => window.intel && !intel.paper, 8000); };
    /* RE-POINTED 28 Oct 2026 (owner: the drop card no longer sits on a panel, it is a pop-up): the drop area's
       own doors start with the pop-up open, as the word "upload" opens it */
    const onDrop = async () => { await onWall(); await page.evaluate(() => { if (typeof pdDropDoor === 'function') pdDropDoor(); });
      await waitFor(page, () => !!document.querySelector('#modal-root #pd-drop'), 8000); };
    const docx = name => { const f = path.join(OUT, name); fs.writeFileSync(f, Buffer.from(mkDocx([para('COURIER SERVICES AGREEMENT'),
      para('This Agreement is made between Parcelway ApS and the Client.'), para('1. Services. The Supplier shall collect and deliver the parcels.'),
      para('2. Fees. The Client shall pay each invoice within thirty (30) days of receipt.')].join('')))); return f; };
    const pickFile = (trigger, file) => async () => { const ch = page.waitForEvent('filechooser', { timeout: 6000 }).catch(() => null);
      if ((await trigger()) === false) return false; const fc = await ch; if (!fc) return false; await fc.setFiles(file); return true; };
    let ids = await known();
    /* LAND ON IT (owner, 18 Oct 2026): the chip and the word land on the drop
       area, lit, and press nothing — Choose a file is the reader's own press */
    const thenChoose = trigger => async () => { if ((await trigger()) === false) return false;
      if (!(await waitFor(page, () => { const d = document.getElementById('pd-drop'); return !!d && d.classList.contains('is-landed'); }, 6000))) return false;
      return domClick('#pd-drop [data-pd-drop-pick]'); };
    await door(D, 'the wall\'s chip "upload a document" (it lands on the drop area, lit), a file chosen', { start: onWall,
      press: pickFile(thenChoose(() => domClick('[data-ig-chips] [data-ca-chip="upload"]')), docx('Census_Chip.docx')), expect: isNew(ids), says: NEWSAYS });
    ids = await known();
    await door(D, 'the word "upload" on the wall (it lands on the drop area, lit), a file chosen', { start: onWall, press: pickFile(thenChoose(say('upload')), docx('Census_Word.docx')), expect: isNew(ids), says: NEWSAYS });
    ids = await known();
    await door(D, 'the drop area\'s Choose a file', { start: onDrop, press: pickFile(() => domClick('#pd-drop [data-pd-drop-pick]'), docx('Census_Pick.docx')), expect: isNew(ids), says: NEWSAYS });
    ids = await known();
    const dropped = fs.readFileSync(docx('Census_Drop.docx')).toString('base64');
    await door(D, 'a file dropped on the drop area', { start: onDrop,
      press: () => page.evaluate(b64 => { const z = document.getElementById('pd-drop'); if (!z) return false;
        const f = new File([Uint8Array.from(atob(b64), ch => ch.charCodeAt(0))], 'Census_Drop.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        const dt = new window.DataTransfer(); dt.items.add(f);
        z.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
        z.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })); return true; }, dropped),
      expect: isNew(ids), says: NEWSAYS });
    /* THE GLANCE'S FOUR BUTTONS (step 5), on the contract that drop made: its
       details owed, its scan read, nobody named to sign — and one change of
       ours staged unsent, so "N changes not sent" is drawn too. A row the
       card does not draw is reported, never skipped. */
    const gid = (await known()).find(i => !ids.includes(i)) || null;
    if (gid){
      /* RE-POINTED 28 Nov 2026 (Jambo reads once, owner 27 Nov 2026: "add a plan if you want or not then it reads"): nothing
         is read on arrival, so the scan the risks door counts comes from the one read, started as a reader starts it — the
         Plan tab's "Read without a plan", pressed; a read that never lands is recorded, never skipped */
      await page.evaluate(i => { pdOpenOnHome(i, 'plain'); pdSetTab('plan'); renderIntelDock(); }, gid);
      const readPressed = await waitFor(page, () => !!document.querySelector('#ig-dock [data-pd2-plan-read]'), 6000) && await domClick('#ig-dock [data-pd2-plan-read]');
      const readLanded = readPressed && await waitFor(page, i => { const c = getContract(i); return !!(c && c.scan && !readOnceBusy(c) && pd2ReadDone(c)); }, 30000, gid);
      if (!readLanded) record(D, 'the dropped contract read once, on the Plan tab\'s press', false, JSON.stringify({ pressed: !!readPressed }), 'the one read did not land');
      await page.evaluate(async i => { const c = getContract(i); const cl = negoClauseList(c)[0]; if (!cl) return;
        const now = negoClauseNowById(c, cl.clauseId); const body = (now && now.bodyHtml) || '<p>' + ((now && now.text) || cl.text || '') + '</p>';
        await negoEditClause(c, cl.clauseId, body.replace(/<\/p>(?![\s\S]*<\/p>)/, ' Both parties shall keep a copy.</p>'), { side: 'owner' }); }, gid);
      /* RE-POINTED AT THE INTEGRATION (19 Oct 2026): the dropped contract's
         "redline" row is its RISKS row, and round 9 as drawn left the Redlines
         face beside Home's paper with no risk list — so that row's door opens
         the clause editor's Risks tab (data-pd-gl-risks), where they are */
      /* RE-POINTED (owner, 23 Oct 2026: "when you press on risk to look at it should take you to where risks
         are … and place you there"): the risks row opens the Redlines face, landed on its risks list */
      const GL = { fill: [E.fill(gid), SAYS.fill], redline: [L => E.red(gid)(L) && L.rkLanded, 'Redlines beside the paper, landed on Risks to look at'],
        /* RE-POINTED 26 Oct 2026 (one send door): changes of ours waiting → Send all's letter; nothing waiting → Jambo's Share card */
        share: [L => E.paper(gid)(L) && (L.unsent ? L.letter : L.shareCard), 'the paper, with the round\'s letter when changes of ours wait (Send all), else Jambo\'s Share card'], sign: [E.signing(gid), SAYS.signing] };
      /* the card stands where no face is open: the face the last press opened is put away first */
      /* RE-POINTED (19 Oct 2026, owner: "you land on the page and if you want
         to chat with jambo it takes you to a new jambo tab but you can go back
         to the landing side panel"): the Share card is now said in the
         conversation the panel flips to, over the glance; the person's way back
         to the glance is the trail's ‹ Overview (pdTalkBack), pressed first */
      const glanceStart = async () => { await page.evaluate(i => { for (const f of ['rlCloseClauseEditor', 'pdFillAway', 'pdRedAway', 'pdSignAway']) try { if (typeof window[f] === 'function') window[f](); } catch (_) { /* none open */ }
        if (typeof pdTalkShows === 'function' && pdTalkShows()) pdTalkBack();
        pdOpenOnHome(i, 'copilot'); if (typeof renderIntelDock === 'function') renderIntelDock(); }, gid);
        await waitFor(page, i => !!document.querySelector(`#pd-glance[data-pd-glance-for="${i}"]`), 8000, gid); };
      /* RE-POINTED 21 Oct 2026: beside the paper the dossier's fill and sign rows are Still owed's grid
         (THE LEGORA WAY, 20 Oct; THE SIGNER ROW, THE SAP WAY, 21 Oct — "an owed fact is answered WHERE IT
         IS ASKED"): no Fill in › or Name › door stands there to press; the grid is measured in
         still-owed-sap-way and signer-row-as-drawn. The glance's two remaining doors are pressed. */
      /* RETIRED 16 Nov 2026 (#762): the glance's "share" — old look only: the new look's Dossier card draws no Share
         (the paper's line's Send, #ws-share, is the ONE send door) */
      for (const k of ['redline'])
        await door(D, `the glance's "${k}" button (on the dropped contract)`, { start: glanceStart, same: k === 'share',
          press: async () => { if (!(await waitFor(page, i => !!document.querySelector(`#pd-glance[data-pd-glance-for="${i}"]`), 6000, gid))) return false;
            /* RE-POINTED 20 Oct 2026 (the dossier): Still owed's Fill in › is each empty box's own door */
            /* A WAIT ASKS FOR THE STATE (24 Nov 2026): the risks door comes with Jambo's remark, a moment after the card */
            if (k === 'redline' && !(await waitFor(page, () => !!document.querySelector('#pd-glance [data-pd-gl-risks]'), 8000))) {
              /* a door that never came says WHY (new-changes check G4, 1 Dec 2026): the gate's own reading, the risks, the read */
              console.log('  the risks door is missing: ' + await page.evaluate(i => { const c = getContract(i) || {}; let may = null, risks = null, owed = null, line = '';
                try { may = negoMayStart(c); } catch (e) { may = 'threw ' + e.message; }
                try { risks = riskOpenOf(c).length; } catch (e) { risks = 'threw ' + e.message; }
                try { owed = contractReadOwed(c); } catch (e) { owed = 'threw ' + e.message; }
                try { line = negoMayStartLine(c); } catch (_) { line = '?'; }
                return JSON.stringify({ may, line, risks, owed, triaging: !!c._triaging, triage: c.triage ? { at: !!c.triage.at, readBefore: c.triage.readBefore, steps: Object.keys(c.triage.steps || {}) } : null, breakdown: !!(c.breakdown && c.breakdown.ok), glance: !!document.querySelector('#pd-glance'), turn: !!document.querySelector('#pd-glance [data-pd2-turn]') }); }, gid));
            }
            return domClick(k === 'redline' ? '#pd-glance [data-pd-gl-risks]' : k === 'fill' ? '#pd-glance [data-pd-ds-fill]' : `#pd-glance [data-pd-glance="${k}"]`); },
          expect: GL[k][0], says: GL[k][1] });
    } else record(D, 'the glance\'s buttons', false, 'no dropped contract to read', 'missing');
    /* the draft card's Open the form is the ONE form, never the two-door menu; Create lands on the new paper */
    /* THE STREAM IS ASKED (the fix round, 15 Oct 2026): the form Jambo opens
       starts on none; a press on HaTi's own list chooses the first real one */
    const chooseStream = async () => { const id = await page.evaluate(() => { const s = window.naStreamBox && naStreamBox(document.getElementById('na-form')); return s && !s.value ? s.id : ''; });
      if (!id) return true;
      /* ONE SHEET (round 4, 17 Oct 2026): opened from a sentence the stream is
         step 3's buttons, a mirror of the box — the first real one is pressed */
      if (await page.evaluate(() => !!document.querySelector('#na-file-seg [data-na-stream]:not([data-na-stream="__new__"])'))) {
        await page.click('#na-file-seg [data-na-stream]:not([data-na-stream="__new__"])');
        return page.evaluate(i => { const v = document.getElementById(i).value; return !!v && v !== '__new__'; }, id); }
      /* HaTi's list shuts on any scroll (core.js), and Jambo's conversation
         behind the pop-up may still be scrolling to the card that opened it:
         the press waits for the page to hold still (bounded), as a reader's eye does */
      await page.evaluate(() => { window._scN = 0; if (!window._scArmed) { window._scArmed = true; window.addEventListener('scroll', () => { window._scN++; }, true); } });
      { const end = Date.now() + 3000; let last = -1; while (Date.now() < end) { const n = await page.evaluate(() => window._scN); if (n === last) break; last = n; await pause(400); } }
      await page.click('#' + id); if (!(await waitFor(page, () => !!document.querySelector('.hati-selmenu'), 3000))) { console.log('  (chooseStream: no list opened)'); return false; }
      await page.click('.hati-selmenu [data-sm]:not([disabled])');
      const r = await page.evaluate(i => { const v = document.getElementById(i).value; return { v, opts: [...document.getElementById(i).options].map(o => o.value).slice(0, 4) }; }, id);
      if (!r.v || r.v === '__new__') console.log('  (chooseStream:', JSON.stringify(r), ')');
      return !!r.v && r.v !== '__new__'; };
    const createIn = async () => { if (!(await waitFor(page, () => !!document.getElementById('na-root') && !document.getElementById('nd-menu'), 8000))) { console.log('  (createIn: the form did not open)'); return false; }
      if (!(await page.evaluate(() => !!document.querySelector('.na-pick.on')))) { await domClick('#na-root [data-wz-tid]'); }
      if (!(await waitFor(page, () => !!(window.naStreamBox && naStreamBox(document.getElementById('na-form'))), 6000))) return false;
      if (!(await chooseStream())) { console.log('  (createIn: no stream could be chosen)'); return false; }
      if (!(await waitFor(page, () => { const b = document.getElementById('na-create'); return !!b && !b.disabled; }, 6000))) return false;
      /* a template's own required box (the other party) is answered, as a person would; the sentence's is already in it */
      const cp = await page.$('#na-form input[id$="-counterparty"]');
      if (cp && !(await cp.inputValue())) await cp.fill('Census Draft Ltd');
      await page.click('#na-create'); return true; };
    ids = await known();
    await door(D, 'the wall\'s chip "draft a new agreement", the sheet, Create', { start: onWall,
      press: async () => { if (!(await waitFor(page, () => !!document.querySelector('[data-ig-chips] [data-ca-chip="draft"]'), 8000))) return false;
        if (!(await domClick('[data-ig-chips] [data-ca-chip="draft"]'))) return false;
        /* RE-POINTED 24 Oct 2026 (one door, the Legora way): no card in the chat — the chip opens the sheet itself */
        return createIn(); },
      expect: isNew(ids), says: NEWSAYS });
    ids = await known();
    /* ONE SHEET (round 4, the owner picked "One sheet", 17 Oct 2026): the
       sentence brings the form straight to the desk — no card to press */
    await door(D, 'a "draft an NDA with Volvo" sentence, the one sheet, Create', { start: onWall,
      press: async () => { if (!(await waitFor(page, () => !!document.getElementById('igd-input'), 8000))) return false;
        if ((await say('draft an NDA with Volvo')()) === false) return false;
        if (!(await waitFor(page, () => !!document.querySelector('#na-root.na-one'), 8000))) return false;
        return createIn(); },
      expect: L => isNew(ids)(L) && L.cp === 'Volvo', says: NEWSAYS + ', with Volvo' });
    await door(D, '⌘K, a contract row (Kabras)', { start: atStart,
      press: async () => { await page.evaluate(() => openCommandPalette()); if (!(await waitFor(page, () => !!document.getElementById('cp-input'), 4000))) return false;
        await page.type('#cp-input', 'Kabras', { delay: 10 });
        return page.evaluate(() => { const i = commandPaletteResults('Kabras').findIndex(r => r.kind === 'contract'); const b = i >= 0 ? document.getElementById('cp-opt-' + i) : null; if (!b) return false; b.click(); return true; }); },
      expect: E.dossier('MK-A1'), says: SAYS.dossier });
    /* "bring up" in Jambo's box on the Board (step 8): the strip, below Today's insights */
    await door(D, 'Jambo\'s box on the Board, "bring up MK-A2"', { start: async () => { await page.evaluate(() => { setView('dashboard'); hbSetFace('board'); }); await waitFor(page, () => !!document.getElementById('igd-input'), 8000); },
      press: say('bring up MK-A2'), expect: E.strip('MK-A2'), says: SAYS.strip });
    /* the top bar's search RETIRED 29 Oct 2026 (round 1 "The Legora way", owner's yes): the bar carries no box */
    lap('Jambo');
    /* ================= E · THE PAPER'S ⋯ MENU ================= */
    /* RE-POINTED 15 Oct 2026 (owner, answer B): the paper's ⋯ went; its rows are the panel's Menu tab */
    /* RE-POINTED 20 Oct 2026 (owner picked "The Dossier"): the Menu tab is retired into the dossier's All acts fold */
    const EM = 'E the dossier\'s All acts';
    /* RE-POINTED 16 Nov 2026 (the new look is the only look, #762): the Dossier's All acts fold is the paper line's
       More (pdActsToggle, #ig-actions): its short card, then "All acts (N)" turns it into every act (#pd-acts-pop);
       a row is pressed by its words, as a person reads it */
    const MN = '#pd-acts-pop';
    const menuOpen = id => async () => { await page.evaluate(() => { setView('dashboard'); hbSetFace('board'); }); await settle(300); await onPaper(id)();
      await page.evaluate(x => { ['pdFillClose', 'pdSignClose', 'pdRedClose'].forEach(f => { if (typeof window[f] === 'function') try { window[f](); } catch (_){} }); pdOpenOnHome(x, 'copilot'); }, id);
      await waitFor(page, i => window.intel && intel.paper && intel.paper.id === i && !!document.getElementById('ig-actions'), 6000, id);
      await domClick('#ig-actions'); await waitFor(page, s => !!document.querySelector(s), 4000, MN);
      await domClick(MN + ' [data-pd-acts-every]'); await waitFor(page, s => !!document.querySelector(s + ' .pd-acts-r:not(.pd-acts-all)'), 4000, MN); };
    const actRow = words => page.evaluate(([m, w]) => { const b = [...document.querySelectorAll(m + ' .pd-acts-r')].find(x => new RegExp(w).test(x.textContent.trim())); if (!b) return false; b.click(); return true; }, [MN, words]);
    const items = await (async () => { await menuOpen('MK-A2')(); return page.evaluate(m => [...document.querySelectorAll(m + ' .pd-acts-r')].map(b => b.textContent.trim()), MN); })();
    console.log(`  the paper's More (every act) on Home's paper holds: ${items.join(' · ')}`);
    await door(EM, 'Filing and stream (MK-A2)', { start: menuOpen('MK-A2'), press: () => actRow('^Filing and stream'), expect: E.kt('MK-A2', true), says: SAYS.kt + ', its filing line with Move open' });
    await door(EM, 'Delete (MK-DEL)', { start: menuOpen('MK-DEL'),
      press: async () => { if (!(await actRow('^Delete'))) return false;
        const conf = await waitFor(page, () => [...document.querySelectorAll('button')].some(b => /^Delete/.test(b.textContent.trim()) && b.closest('.modal-overlay, #confirm-overlay, [role="dialog"]')), 4000);
        if (conf) await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /^Delete/.test(x.textContent.trim()) && x.closest('.modal-overlay, #confirm-overlay, [role="dialog"]')); b && b.click(); });
        return true; },
      expect: E.wall(null), says: 'Home\'s Contracts place' });

    lap('the paper\'s menu');
    /* ================= F · AN EMAIL LINK ================= */
    const F = 'F an email link';
    let n = 0;
    const link = hash => async () => { await page.goto(`${h.base}/?n=${++n}#${hash}`, { waitUntil: 'networkidle' });
      await waitFor(page, () => window.state && Array.isArray(state.contracts) && state.contracts.length > 0 && !/contract=/.test(location.hash), 15000); return true; };
    const LINKS = [
      ['#contract=MK-A2 (no tab)', 'contract=MK-A2', E.dossier('MK-A2'), SAYS.dossier, null],
      ['&tab=terms (MK-A2)', 'contract=MK-A2&tab=terms', E.dossier('MK-A2'), SAYS.dossier, null],
      ['&tab=stands (MK-A2)', 'contract=MK-A2&tab=stands', E.strip('MK-A2', 'where'), SAYS.stripWhere, null],
      ['&tab=sign&go=approval (MK-A2)', 'contract=MK-A2&tab=sign&go=approval', E.signing('MK-A2'), SAYS.signing, null],
      ['&tab=redline (MK-R1)', 'contract=MK-R1&tab=redline', E.red('MK-R1'), SAYS.red, null],
      ['&tab=history (MK-A1)', 'contract=MK-A1&tab=history', E.board('MK-A1', 'hist'), SAYS.strip, null],
      ['&tab=docs (MK-A1)', 'contract=MK-A1&tab=docs', E.paper('MK-A1'), SAYS.paper, null],
    ];
    for (const [nm, hash, want, says, p] of LINKS) await door(F, nm, { start: atStart, press: link(hash), expect: want, says, pending: p });

    lap('the email links');
    /* ================= G · A REFRESH ================= */
    const G = 'G a refresh';
    const reload = async () => { await page.reload({ waitUntil: 'networkidle' }); await waitFor(page, () => window.state && Array.isArray(state.contracts) && state.contracts.length > 0, 15000); return true; };
    const REFRESH = [
      ['on the Redlines face (MK-R1)', () => page.evaluate(() => pdRedOpen('MK-R1')), E.red('MK-R1'), SAYS.red, null],
      /* RE-POINTED 21 Oct 2026 (the Legora way): Fill in is the Dossier with a row in the hand; a refresh
         comes back to the Dossier (a hand in a box is not a place a refresh can keep) */
      /* RE-POINTED 28 Oct 2026 (Fill in the contract): the form is a place of the panel (its tab state is kept), so a
         refresh standing on it comes back to it — A REFRESH LANDS AT THE SAME SPOT */
      /* RE-POINTED 16 Nov 2026 (#762): Fill in the contract's ONE way in is pdFillGo (on the paper; the form where the
         paper has no blank) — a refresh standing on it comes back to it */
      /* RE-POINTED 26 Nov 2026 (owner: Fill in's bar "sometimes" stood in for the paper's line; a refresh is a move away):
         a refresh standing on Fill in lands back on the contract's paper, with Fill in put away (its press opens it again) */
      ['on Fill in (MK-A2)', async () => { await onPaperFn('MK-A2'); await page.evaluate(() => pdFillGo('MK-A2')); }, L => E.paper('MK-A2')(L) && !L.fillOn, SAYS.paper, null],
      ['on Before you sign (MK-A2)', () => page.evaluate(() => pdSignOpen('MK-A2')), E.signing('MK-A2'), SAYS.signing, null],
      /* RE-POINTED 16 Nov 2026 (#762): a contract's obligations open on its paper's Obligations face */
      ['on a contract\'s Obligations (MK-A1)', () => page.evaluate(() => hbOpenView('MK-A1', 'oblig')), E.obTab('MK-A1'), SAYS.obTab, null],
      ['on a party chosen on Parties', () => page.evaluate(() => cuSelectParty('naivas supermarkets')), PARTY, PSAYS, null],
      ['on the Negotiations list', () => go('redline'), E.ngList, 'the Negotiations list', null],
      /* the room by name (the checks' own door) and a refresh standing on it: the strip */
      ['on the room, opened by name (MK-A1)', () => page.evaluate(() => openWorkspace('MK-A1', { room: true })), E.dossier('MK-A1'), SAYS.dossier, null],
      ['on the strip, on Where we are (MK-A1)', () => page.evaluate(() => hbStripBring('MK-A1', 'where')), E.strip('MK-A1', 'where'), SAYS.stripWhere, null],
      /* RE-POINTED 16 Nov 2026 (#762): Contracts opens on its Folders; the reader stands on the Wall or the List by its pill */
      ['on the Contracts place (the Wall)', toPlace('wall'), E.wall(null), SAYS.wall, null],
      ['on the Contracts place, the List', toPlace('list'), E.list(null), SAYS.list, null],
      ['on the Contracts place, on In Review', () => page.evaluate(() => regGoFiltered({ stage: 'Under Review' })), E.stageTab('Under Review'), 'Home\'s Contracts place, on In Review', null],
    ];
    for (const [nm, put, want, says, p] of REFRESH)
      await door(G, nm, { start: async () => { await put(); await settle(2500); }, press: reload, expect: want, says, same: true, pending: p });

    lap('a refresh');
    /* one photograph of the census's own measure: the door the owner asked about most */
    await page.evaluate(() => cuOpenCustomer('naivas supermarkets')); await settle();
    await page.screenshot({ path: path.join(OUT, 'open-party-wall.png') }).catch(() => {});
  } catch (e) {
    record('the run', 'the stage ran', false, 'threw', String(e && e.stack || e).slice(0, 300), null);
  } finally {
    record('the run', 'no page errors', !errors.length, errors.length ? errors.slice(0, 3).join(' | ') : 'none', 'page errors', null);
    console.log(`\nPENDING (printed on every run; each later step takes its own off):`);
    rows.filter(r => /^PENDING/.test(r.verdict)).forEach(r => console.log(`  ${r.verdict} · ${r.area} · ${r.name} — today ${r.said}`));
    console.log(`\n${pass}/${pass + fail} passed · ${pend} pending · ${rows.length} doors pressed`);
    await browser.close().catch(() => {});
    await h.stop().catch(() => {});
    process.exit(fail ? 1 : 0);
  }
})();
