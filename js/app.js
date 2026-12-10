// HaTi — entry module (E0): imports every module in original
// execution order, then nav + shell wiring + boot.
import './quiet.js';       // FIRST: the one writer of "it failed and HaTi carried on" (security round 2, Rule 10) — before anything that can catch
import './i18n.js';        // what language this PERSON reads the app in — theirs, not the company's
import './components.js';
import './marks.js';      // THE BOOK OF MARKS: every small picture HaTi draws, the same on every device (owner, 2 Dec 2026)
import './listlang.js';    // the list language: a row's mark, its readings in words, its soft chips (27 Oct 2026)
import './templates.js';
import './jurisdiction.js'; // where this workspace operates: law, money, which statute checks apply
import './outside.js';     // redline here, sign there: the working reference, the contract number and the word check (26 Sep 2026)
import './graphwhere.js';   // the graph's structured filter, one predicate for both hosts (Copilot audit phase 4)
import './hatisearch.js';   // the one search over HaTi: its words, both hosts (Jambo works like Copilot, stage 1, 22 Oct 2026)
import './walkplan.js';     // WALK ME THROUGH IT: the lesson's plan, its drawings and its check, both hosts (owner, 26 Nov 2026)
import './roundprep.js';    // Their round came back: one key for an ask of theirs, both hosts (27 Sep 2026)
import './migread.js';      // Archive import: what an imported contract's reading decides, both hosts (27 Sep 2026)
import './sealtext.js';     // the frozen copy's text, one reading: the server seals with it, Verify reads it (9 Oct 2026)
import './asks.js';         // one ask record: who was asked, the answer, when and for what — both hosts (4 Oct 2026)
import './sharemail.js';    // the letter: the share email's words, the send screen and the server alike (round 11, 17 Oct 2026)
import './stdladder.js';     // the Ladder: a standard's rules, read and applied one way, the page and the server alike (17 Nov 2026)
import './precheck.js';     // the paper's own gaps before Jambo reads: numbers, schedules, blanks, an NDA's core (1 Dec 2026)
import './nda.js';          // an NDA's two facts: who keeps it secret, and until when — both hosts (17 Oct 2026)
import './section.js';      // the section grammar: one way of grouping a screen (16 Sep 2026)
import './core.js';
/* Who the agreement is BETWEEN: the legal entities on the paper, which is
   not the same question as who the PEOPLE are (js/participants.js). Loaded
   straight after core because every screen that names a party asks it, and
   `c.counterparty` is kept in step by its one writer. */
import './parties.js';
import './docx.js';
import './richdoc.js';
import './clausemodel.js'; // what a clause IS: read from the DOM, identified by a durable id
import './redline.js';   // the negotiation's diff: Myers ops, stored and rendered from storage
import './spell.js';     // HaTi's own spell check, both sides of the table, no route and no spend (28 Sep 2026)
import './richpaste.js';
import './api.js';
import './aimd.js';    // markdown + tone markers, escaped: a model's words are untrusted input
import './aichart.js'; // in-chat charts, built from live state and never from the model
import './lesson.js';  // WALK ME THROUGH IT: the lesson drawn in Jambo's panel, every figure from HaTi's own counting (owner, 26 Nov 2026)
import './advice.js';
import './metadata.js';
import './versioning.js';
import './discuss.js';    // the light channel: talking about a point, not redrafting it
import './aitrace.js';   // what Copilot proposed and what became of it (ideas 22 & 23)
import './negotiation.js'; // the fingerprinted change model every intake path converges on
/* WHERE THE DEAL STANDS: one deterministic reading of a negotiation that any
   party may see, drawn on the owner's tab, the counterparty's page and the
   public status link. After negotiation.js and parties.js, whose raw fields
   it reads, and before any screen that draws it. */
import './dealstands.js';
import './dealduties.js';
import './notebook.js';   // the notebook's cutter and status, both hosts (owner's pick, 23 Nov 2026)
/* Who has this contract open right now: a row of initials in its header, on a
   beat of its own, and nothing on the paper. Reads the record RAW and writes
   only through its own route — see the file. */
import './presence.js';
import './obligations.js';
import './playbook.js';
import './payterms.js';    // payment terms turned into a number of days, and counted (2 Sep 2026)
/* Who is on this contract: a record of the people and the job each one has.
   No route, no server field of its own, and it grants nothing — see the file.
   Loaded before the screens that draw it and before approvals.js, whose
   signer editor opens on the rows this list can fill. */
import './participants.js';
import './signgate.js';    // the check before signing as a wall: one reading, loaded by the server too (4 Oct 2026)
import './signcheck.js';   // where a contract stands at the signing door: one deterministic reading, no spend (13 Sep 2026)
/* Approval before signing: who on a contract needs a named colleague's yes
   before anyone signs it — one reading, loaded by the server too (23 Sep 2026). */
import './signapproval.js';
import './clashkeys.js';     // clashes in who may do what: one reading, loaded by the server too (19 Oct 2026)
import './approvals.js';
import './review.js';       // internal review: the step between writing a redline and sending it
import './desk.js';         // the negotiation desk: who works this negotiation, and who may send
import './clauselock.js';   // one clause, one pair of hands (Young asked 10 Sep 2026)
import './signature.js';
import './wizard.js';
import './scratch.js';  // a contract from nothing: the readings both hosts share (owner, 3 Dec 2026)
import './draft.js';    // draft from a sentence: it picks from your own paper and mints nothing (W-1)
import './adviserlink.js';   // send two clauses to an outside adviser: a fifth link purpose (upgrade 9)
import './mine.js';             // a person's own calendar events and private notes: one store, private to them (10 Oct 2026)
import './jambopress.js';       // Jambo's Show me ›, the one prepared press under an answer, and his standing watches (21 Oct 2026)
import './push.js';            // alerts on your phone: the switch's one reading and its presses (round 4 of Jambo's journey, 22 Oct 2026)
import './flowmap.js';         // THE FLOW MAP as data: every page, its stage, its step, doors and likely next (owner, 31 Oct 2026)
import './handbook.js';        // THE HANDBOOK: the instruction book as data, one chapter per thing a person can do (owner, 26 Oct 2026)
import './navmap.js';          // navigable by typing: the things inside the places, read and landed (22 Oct 2026)
import './teach.js';           // Jambo the instructor: "I'm new" said by the person turns teaching on (owner, 23 Nov 2026)
import './pricerise.js';       // a price rise read off the paper becomes a duty, warned before it takes effect (owner, 1 Dec 2026)
import './readgate.js';       // nothing leaves before Jambo has read it (owner, 2 Dec 2026)
import './clashcheck.js';      // wording that contradicts itself, read (user testing, 2 Dec 2026)
import './bookcount.js';       // the book's numbers, one definition each: every page and Jambo count alike (owner, 2 Dec 2026)
import './views/calendar.js';
import './views/mynotes.js';
import './views/notebook.js';   // the Notebook: documents Jambo may quote (owner's pick, 23 Nov 2026)
import './views/reads.js';   // READS (The thread, 28 Oct 2026): every read of the wording, and the next batch
import './views/flowmap.js';      // the flow map's page: how every page reaches the next (owner, 31 Oct 2026)
import './views/handbook.js';     // the Handbook's page: the book drawn one part at a time, every door live (26 Oct 2026)
import './views/breakdown.js';   // Home's Breakdown face: the whole contract in regions (11 Oct 2026)     // My notes: the private ledger (10 Oct 2026)
import './views/reports.js';
import './views/weekly.js';       // the weekly review: five slots, three sizes, no AI
import './views/healthreport.js'; // the Portfolio Health Report: deterministic document, opened by button or by Copilot
import './views/portal.js';
import './views/home.js';
/* The list inspector: one contract's facts beside the Contracts, Negotiations
   and Approvals lists (Young picked it 26 Sep 2026). Loaded before the three
   pages that draw it; it publishes its names and asks theirs through window. */
import './views/inspector.js';
import './views/listhead.js';      // the list head, the Legora way: one box, views as tabs, filters added as chips, Columns, the foot (21 Oct 2026)
import './views/approvalsview.js'; // Approvals & signing: a door onto two readings Home already makes (20 Sep 2026)
import './views/customers.js';     // Customer folders: a Customers page; Open customer → Contracts narrowed, Open on Explorer → Active | Expired (10 Oct 2026)
import './brainmap.js';           // the Brain's catalogue and its reader of the code, one for both hosts (27 Sep 2026)
import './views/brain.js';         // the Brain: HaTi as a network of neurons, read from its own code (27 Sep 2026)
import './agentruns.js';           // Copilot's agents' engine room: runs, settings, the page's quiet refresh (27 Sep 2026)
import './views/agents.js';
import './views/jambohouse.js';  // Jambo's agents: the house, his jobs and his points, behind Insights (12 Oct 2026)
import './copilotacts.js';         // Copilot prepares, you press: @ people, # contracts, the send and draft cards (7 Oct 2026)        // Copilot's work: the six agents — what each found, prepared and did (27 Sep 2026)
import './jambomap.js';            // Jambo's map: the thirty-one commonest tasks in everyday words, matched by MiniSearch (18 Oct 2026)
import './paperdesk.js';           // the Paper's desk: Facts · Obligations · Signing · History · Deal beside the paper on Home (8 Oct 2026)
import './views/register.js';
import './ocr.js';
import './dedupe.js';
import './family.js';
import './cohort.js';   // "Do this to these N": one act above the Contracts table, drawn only while it is narrowed (S13/S14, 16 Sep 2026)
import './precedent.js';     // what this workspace's own settled rounds say (W3-2)
import './ladder.js';       // every move on one clause, across every round (14 Sep 2026)
import './runway.js';       // every decision you owe, on one line of time (22 Sep 2026)
import './redlineplan.js';   // the co-pilot's first pass over their round (W3-1)
import './standards.js';     // the Standards page's own readings (ideas 20 & 21)
import './blanks.js';     // the open blanks of a drafted contract: one reading, read off the paper (17 Sep 2026)
import './uploadblanks.js'; // the blanks in a document somebody SENT us: placeholders read off their wording (20 Sep 2026)
import './triage.js';       // auto-triage on upload: it presses the product's own four readings
import './risks.js';        // risks to look at: the risk scan lives in the Redlines card, read one by one (4 Oct 2026)
import './notice.js';    // the notice desk: a letter drafted from the record, never from a model (S6, 16 Sep 2026)
import './desknight.js';    // the overnight desk: three kinds of prepared work, read off the record (idea 19)
import './assurance.js';     // which rung a signature was taken at (W3-3)
import './views/negotiation-css.js'; // that page's stylesheets, lifted out of the file below (21 Aug 2026)
import './views/negotiation.js';  // the three-pane redline, rendered for whichever side is looking
import './views/clauseeditor.js'; // the clause editor: one clause, its redline, and Copilot beside it
import './views/contract.js';
import './views/overview2.js'; // Overview 2: the Time Machine tab (work order O-36..O-42, 7 Oct 2026)
import './views/handover.js'; // redline here, sign there: the handover, the wait and filing the signed copy (26 Sep 2026)
import './pdfrich.js';
import './workshape.js';       // which shapes this business has, and what it calls a piece of work
import './views/portfolio.js';    // the universal frame: six panels every business gets
import './views/intelligence.js';
import './views/askcolumn.js';  // Ask a column: one question asked of many contracts' wording, answered beside the list (20 Oct 2026)
import './views/homeboard.js';   // Home is the board and the map: the headline numbers, Copilot's prepared work, the answers to what is asked (3 Oct 2026)
import './views/boardstrip.js';
import './views/counter.js';  // the Counter and the desk tabs: the first screen after signing in, and every open page as a tab in the menu's place (Rounds 1 and 2, 17 Oct 2026)  // the Lifeline strip: a contract brought up on the Board, with Where we are and History behind its ⋯ (step 8, 15 Oct 2026)
import './ai.js';
import './views/settings.js';
import './views/directory.js';    // People: the roster, read-only, for every role
import './views/queue.js';
import './views/advice.js';
import './views/adviceportal.js';
import './intakelanes.js';      // a request's lane and answers: one reading, both hosts (4 Oct 2026)
import './views/intake.js';     // the intake front door: anybody may ASK for a contract (W2-2)
import './templatefields.js';
import './views/library.js';
import './views/ladder.js';  // Standards, a page of its own: the Ladder (owner's pick, 17 Nov 2026)
import './fieldlib.js';            // the template-library field catalogue (shared with the server)
import './branding.js';            // document designs AND structures (shared with the server — one catalogue)
import './pages.js';               // a contract drawn as pages: the working copy and the signing copy (25 Sep 2026)
import './metaclean.js';          // the reading's answer is checked before it is filed (shared with the server)
import './templateform.js';        // template-form rendering + validation (shared with the server)
import './views/templatelib.js';   // the versioned company standard-template library
import './views/templatebuilder.js';  // edits one draft version of a library template
import './views/factsheet.js';       // the facts pop-up of Create a template › From nothing (owner, 3 Dec 2026)
import './views/newstandard.js';      // + New standard contract: one question, three starts, one builder
import './views/designstep.js';       // the Design step: pick a structure and a style before publish
import './views/migration.js';
/* The phone. Imported last, so every function it reads — the dashboard's
   figures, the register's filter, the contract's next action, the Copilot —
   is already on window by the time it boots. It renders nothing at all above
   767px; see the rules at the top of js/mobile.js. */
import './mobile.js';
import './mobile-screens.js';
import './mobile-contract.js';
import './mobile-copilot.js';
import './mobile-portal.js';

/* ============================================================ NAV */
/* WO N1 — one door per thing. Views that live INSIDE a contract (the
   workspace, the negotiation workbench) and flows that feed the register
   (a folder, the bulk import) light "Contracts", so the sidebar never
   points at a door that no longer exists.

   "Our standards" is NOT in this table any more. It used to borrow the
   Templates door because it had none of its own; it now has one under
   Administration, so it lights itself. A view with its own nav item must
   never appear here — that is how a screen ends up highlighting a door it
   does not live behind. */
/* A view with no door of its own lights the door it lives behind. Import has
   its own door again, so it is no longer in here — leaving it would light
   Contracts while you stood on the import page, which is how a sidebar comes
   to disagree with the screen it is next to. */
/* `redline` is NOT in here any more. It borrowed the Contracts door for as long
   as it had none of its own; it has one now (12 Aug 2026), so it lights itself
   — and a view with its own nav item must never appear in this table, or the
   sidebar points at a door the reader is not standing behind. */
/* `advice` IS in here (the process review, gap F, 4 Oct 2026): the Advice
   desk lost its own door and is the Advice tab of Requests, so the view
   lights the door it now lives behind. setView names the VIEW to this
   function after the page has painted, so a renderer naming the door is not
   enough on its own — the table is what keeps the light on. */
const NAV_HOME_FOR={ folder:'register', workspace:'register', advice:'intake' };
function setActiveNav(view){
  const navFor = NAV_HOME_FOR[view] || view;
  document.querySelectorAll('.nav-item').forEach(b=>{
    const on=b.getAttribute('data-view')===navFor;
    b.classList.toggle('active',on);
    /* ---- WHICH DOOR AM I STANDING IN ---- (25 Aug 2026)
       The live door was marked by a class, a 3px accent rule and a filled
       well — three signals a screen reader cannot see one of. aria-current is
       the one it can, and it is REMOVED rather than set to "false", because
       the attribute's presence is the statement. */
    if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
    // keep the active tab visible: open its collapsible section (never closes others)
    if(on){ const sec=b.closest('.nav-section'); if(sec && !sec.classList.contains('open')) openNavSection(sec,true); }
  });
  /* on any page behind a fly-out, its opener wears the "you are here" well
     (the fly-out itself stays shut — it would sit over the page) */
  /* …and the Contracts opener is itself the door to Home's Contracts place
     (the overnight work order, step 7): 'register' lights it */
  document.querySelectorAll('.nav-fold').forEach(f=>{
    const head=f.querySelector('.nav-fold-head');
    const own=f.getAttribute('data-nav-fold')===navFor;
    if(head){ head.classList.toggle('is-current', own||!!f.querySelector(`.nav-sub .nav-item[data-view="${navFor}"]`));
      if(own) head.setAttribute('aria-current','page'); else head.removeAttribute('aria-current'); }
  });
}
/* ---- THE FLY-OUT BESIDE CONTRACTS (owner, 10 Oct 2026) ----
   Opened by hover (with NAV_FOLD_GRACE_MS so the pointer can cross the gap to
   it), by a press or a tap on the opener (the one way on a touch screen), and
   by the keyboard (Enter, Space or →, then ↑ ↓ inside it, Esc or ← back).
   Placed beside the menu's own right edge, level with the opener, kept on the
   screen; fixed, because the menu column scrolls and would clip it. */
const NAV_FOLD_GRACE_MS=280;
function navFoldPlace(f){
  const sub=f&&f.querySelector('.nav-sub'), head=f&&f.querySelector('.nav-fold-head');
  if(!sub||!head) return;
  const side=f.closest('aside')||f.closest('#side-nav')||document.getElementById('nav');
  const hr=head.getBoundingClientRect(), sr=side?side.getBoundingClientRect():hr;
  sub.style.left=Math.round(sr.right+6)+'px';
  sub.style.top=Math.round(hr.top-6)+'px';
  const h=sub.offsetHeight||0, room=window.innerHeight-8;
  if(h&&hr.top-6+h>room) sub.style.top=Math.max(8,Math.round(room-h))+'px';
}
function navFoldSet(f, how, on){
  if(!f) return;
  clearTimeout(f._navFoldT);
  f.classList.toggle(how, !!on);
  const open=f.classList.contains('is-hover')||f.classList.contains('is-open');
  const head=f.querySelector('.nav-fold-head'); if(head) head.setAttribute('aria-expanded', open?'true':'false');
  if(open) navFoldPlace(f);
}
function navFoldCloseAll(except){
  document.querySelectorAll('.nav-fold').forEach(f=>{ if(f!==except){ navFoldSet(f,'is-open',false); navFoldSet(f,'is-hover',false); } });
}
function navFoldOpen(f, focusFirst){
  navFoldCloseAll(f); navFoldSet(f,'is-open',true);
  if(focusFirst){ const first=f.querySelector('.nav-sub .nav-item:not([hidden])'); if(first) try{ first.focus(); }catch(_){ globalThis.hatiQuiet?.('app:navFoldOpen', _);} }
}
/* ---- A PRESS THAT IS ALSO A DOOR LEAVES THE PAGE CLEAR (the checkers of
   step 7, 15 Oct 2026) ---- The Contracts opener is the Contracts door, and
   the place's own head (its name, facts and stage tabs) sits right where the
   fly-out floats; a fly-out left open by the press covered it, and on the
   1536 laptop the next press on Drafting landed on Parties. So a POINTER that
   can hover presses the door and nothing else: the fly-out shuts, and stays
   shut until the pointer has left the row (navFoldRest), the way a hover menu
   steps aside for a press. The keyboard and a screen with no hover still get
   it from the press, the one way to Negotiations and Parties there. */
function navFoldPressFlies(e){
  if(!e || e.detail===0) return true;                          // the keyboard (and a press made by code)
  if(e.pointerType==='touch' || e.pointerType==='pen') return true;
  return typeof matchMedia==='function' && !matchMedia('(hover:hover)').matches;
}
function navFoldRest(f){ if(!f) return; navFoldCloseAll(); f._navFoldRest=true; }
function wireNavFolds(){
  document.querySelectorAll('.nav-fold').forEach(f=>{
    if(f.dataset.foldWired) return; f.dataset.foldWired='1';
    if(typeof f.addEventListener!=='function') return;
    f.addEventListener('mouseenter',()=>{ if(f._navFoldRest) return; if(typeof matchMedia!=='function'||matchMedia('(hover:hover)').matches){ clearTimeout(f._navFoldT); navFoldSet(f,'is-hover',true); } });
    f.addEventListener('mouseleave',()=>{ f._navFoldRest=false; clearTimeout(f._navFoldT); f._navFoldT=setTimeout(()=>navFoldSet(f,'is-hover',false),NAV_FOLD_GRACE_MS); });
    f.addEventListener('focusin',()=>navFoldPlace(f));
    f.addEventListener('keydown',e=>{
      const items=[...f.querySelectorAll('.nav-sub .nav-item')].filter(b=>!b.hidden&&b.getClientRects().length);
      const i=items.indexOf(document.activeElement), head=f.querySelector('.nav-fold-head');
      if(e.target===head&&(e.key==='ArrowRight'||e.key==='ArrowDown')){ e.preventDefault(); navFoldOpen(f,true); return; }
      if(i<0) return;
      if(e.key==='ArrowDown'){ e.preventDefault(); items[(i+1)%items.length].focus(); }
      else if(e.key==='ArrowUp'){ e.preventDefault(); items[(i-1+items.length)%items.length].focus(); }
      else if(e.key==='Escape'||e.key==='ArrowLeft'){ e.preventDefault(); navFoldCloseAll(); if(head) head.focus(); }
    });
  });
  if(!document._navFoldOutside&&typeof document.addEventListener==='function'&&typeof window.addEventListener==='function'){ document._navFoldOutside=true;
    document.addEventListener('pointerdown',e=>{ if(!e.target.closest||!e.target.closest('.nav-fold')) navFoldCloseAll(); },true);
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&document.querySelector('.nav-fold.is-open')) navFoldCloseAll(); });
    window.addEventListener('resize',()=>document.querySelectorAll('.nav-fold.is-open,.nav-fold.is-hover').forEach(navFoldPlace));
    const nav=document.getElementById('nav'); if(nav) nav.addEventListener('scroll',()=>navFoldCloseAll(),{passive:true});
  }
}
function openNavSection(sec, open){
  sec.classList.toggle('open',open);
  const head=sec.querySelector('.nav-section-head');
  if(head) head.setAttribute('aria-expanded',open?'true':'false');
}

/* ---- command bar: per-view title + subtitle ---- */
function commandMeta(view){
  const cs=state.contracts, count=cs.length;
  const m=(window.metrics?metrics():{totalValue:0});
  const totalV=fmtMoneyShort(m.totalValue||0);
  switch(view){
    case 'dashboard': {
      // agreements, not files: a master agreement plus six addenda is ONE
      const fam=(window.familyCounts?familyCounts(cs):{agreements:count,documents:count,amendments:0});
      const head=fam.amendments
        ? i18t('pg_dash_agreements',{a:fam.agreements.toLocaleString(jxLocale()),d:fam.documents.toLocaleString(jxLocale())})
        : i18tn('pg_dash_managed',count,{n:count.toLocaleString(jxLocale())});
      return [i18t('pg_portfolio'), i18t('pg_dash_sub',{head,value:totalV})];
    }
    /* NO SENTENCE UNDER "Contracts" (owner-asked 24 Aug 2026: "delete the
       notes ... so we can have more spacing"). ONLY THIS PAGE — every other
       page keeps its own line, which is the owner's own ruling of the same
       day; most of them are sentences that genuinely explain what the page is,
       and this one restated a filter bar the reader can see. pg_contracts_sub
       stays in the dictionary, inert, so nothing can bring it back by accident.
       DIVERGES FROM THE DESIGN REFERENCE, which draws a subtitle on every
       screen header — recorded as the owner's ruling, not as drift. */
    case 'register':  return [i18t('nav_contracts'), ''];
    case 'templates': return [i18t('nav_tpl_std'), i18t('pg_templates_sub')];
    /* ONE PAGE (4 Oct 2026): Our standards is a tab of Templates & standards,
       so its head carries the page's name, not the tab's. */
    case 'playbook':  return [i18t('ld_page'), ''];
    case 'pipeline':  return [i18t('pg_queue'), i18t('pg_queue_sub')];
    /* ONE PAGE (gap F, 4 Oct 2026): the Advice desk is the Advice tab of
       Requests, so its head carries the page's name, not the tab's. */
    case 'advice':    return [i18t('nav_intake'), i18t('pg_advice_sub')];
    case 'obligations': return [i18t('nav_obligations'), ''];
    case 'approvals': return [i18t('nav_approvals'), ''];
    case 'customers': return [i18t('nav_customers'), ''];
    case 'brain':     return [i18t('nav_brain'), ''];
    case 'agents':    return [i18t('nav_agents'), ''];
    case 'jambo':     return [i18t('nav_jambo'), ''];
    case 'intake':    return [i18t('nav_intake'), i18t('pg_intake_sub')];
    // Named to match the nav item exactly. One feature answering to two names
    // is one name too many for a reader trying to describe where they were.
    case 'calendar':  return [i18t('nav_calendar'), ''];
    case 'mynotes':   return [i18t('nav_mynotes'), ''];
    case 'notebook':  return [i18t('nav_notebook'), ''];
    case 'reads':     return [i18t('nav_reads'), ''];     // READS (The thread, 28 Oct 2026)
    case 'flowmap':   return [i18t('nav_flowmap'), ''];    // THE FLOW MAP (owner, 31 Oct 2026)
    case 'handbook':  return [i18t('nav_handbook'), ''];   // THE HANDBOOK (owner, 26 Oct 2026)   // the drawing's bar says "Calendar", the rail's word (SAP batch 2)
    case 'migration': return [i18t('nav_import'), i18t('pg_import_sub')];
    case 'reports':   return [i18t('pg_reports'), i18t('pg_reports_sub')];
    /* a member reads their own settings only, and the head says so (round 24
       as drawn, the gaps of 18 Oct 2026: "Your settings") */
    case 'team':      return [(typeof isAdmin==='function'&&!isAdmin())?i18t('st_you_head'):i18t('pg_team'), i18t('pg_team_sub')];
    case 'directory': return [i18t('nav_directory'), ''];
    case 'folder': {
      /* The FOLDER'S OWN NAME is the customer's word and stays as typed; only
         the sentence around it turns. */
      const f=FOLDERS[state.folderId];
      return [i18t('nav_contracts'), f?i18t('pg_folder_filtered',{name:f.name}):i18t('pg_contracts_sub_short')];
    }
    case 'workspace': {
      const c=getContract(state.activeId);
      return [i18t('pg_workspace'), c?`${(window.contractRef?contractRef(c):c.id)} · ${c.name}${c.counterparty?' — '+c.counterparty:''}`:i18t('pg_open_from_register')];
    }
    case 'redline': {
      const c=getContract(state.activeId);
      /* ---- THE DARK BAR SAYS WHICH PLACE THIS IS (Young ruled 12 Sep 2026) ----
         With a contract open, the negotiation IS that contract's workspace —
         the owner's own words: opening it "should feel like nothing has changed
         at the top bar card apart from the words". So the bar says Contract
         Workspace there, exactly as the room does, and the reader is not told
         they have left.

         THE LIST IS STILL NEGOTIATIONS. The same view name draws the list of
         live negotiations, which is a list and not one contract's workspace —
         `redlineHeldId` is the page's own reading of which of the two is on
         screen, guarded because this runs on stages that never load that
         page. */
      let held = null;
      try{ held = (typeof window !== 'undefined' && window.redlineHeldId) ? redlineHeldId() : null; }catch(_){ globalThis.hatiQuiet?.('app:commandMeta', _); held = null; }
      const one = !!(c && held && String(held) === String(c.id));
      /* …AND SINCE THE SAP BENCHMARK, BATCH 4 (owner 9 Oct 2026, "build"),
         the bar names the PLACE, "Negotiate", as the drawing does; the way
         back stands on the title's line (shellCrumbAdopt). */
      return [i18t(one ? 'tab_negotiate' : 'pg_negotiate'),
        c?`${(window.contractRef?contractRef(c):c.id)} · ${c.name}${c.counterparty?' — '+c.counterparty:''}`:i18t('pg_open_from_register')];
    }
    default: return ['HaTi', ''];
  }
}
/* ---------- THE PAGE HEADER ----------
   Each page states its own name and offers its own verbs. Two rules decide
   what appears, and both come from the reference:

     · THE DASHBOARD GETS NO HEADER AT ALL. Its hero already says what the
       screen is and already carries "Draft new agreement". A title bar above
       it repeated the name and put a second create button directly over the
       first — the duplication that prompted this.

     · A PAGE OFFERS ONLY ITS OWN VERBS. Export belongs where there is a
       working set to export; drafting belongs where a reader is looking at
       contracts, not at a calendar or an import queue. Anything a page
       already renders for itself is not repeated here — Templates draws its
       own "Create template", so it gets no create button from this. */
const PAGE_ACTIONS = {
  /* Contracts carries no Export: the page had two of them — this one and a
     second in the filter row — and both are gone. regExportCsv() is untouched
     and still reachable from the folder view. */
  /* `cohort` draws an EMPTY SLOT, not a button — see regPaintCohort. "Do this
     to these N" exists only while a filter is narrowing the table, and that
     changes on a repaint with no view change, so the header cannot be the one
     deciding. It is FIRST, so it sits left of Draft new agreement exactly as
     the design draws it. */
  /* UPLOAD SITS BESIDE NEW AGREEMENT (the redesign's second pass, 21 Sep 2026 —
     the reference frame draws both). It is the SAME door the + menu's own
     "Upload a received contract" row presses: openUploadModal, one dialog. */
  /* …AND SINCE 23 SEP 2026 UPLOAD IS A DOOR INSIDE IT (Young: "i need upload to
     be inside draft new agreement"): the separate button is gone and the one
     button opens two doors — see openNewDoors in js/wizard.js. The 'upload'
     branch below is kept for a page that asks for it; none does. */
  register: ['cohort', 'new'],
  folder:   ['export', 'new'],
  workspace:['export'],
  pipeline: ['new'],
  reports:  ['export'],
};
/* WHICH PAGES PAINT THEIR OWN HEAD SLOTS, and the painter each one answers
   to, by name — asked through window, because not every page's module is on
   every stage. */
/* `advice` paints an empty line whose room is held (adviceHeadPaint), so
   the Requests page's tab row sits at one height on both its tabs (gap F). */
/* Obligations left this table 9 Oct 2026 (owner: its head "needs to be the
   same height as" Approvals & signing's, "so remove the we owe xxx place") and
   CAME BACK 18 Oct 2026 (round 16 as drawn, the owner's "build all the gaps"):
   "Obligations 11 outstanding · 1 overdue" beside the name, Open every week,
   Filter and + Add an obligation at the right (obwPaintHead). */
/* Import (round 22 as drawn, 18 Oct 2026): what the batch is beside the name
   ("Old contracts from … · started … by you · 24 files") and Choose files… */
const PAGE_HEAD_PAINT = { intake:'ikPaintHead', advice:'adviceHeadPaint', playbook:'ldPaintHead', agents:'agPaintHead', approvals:'apPaintHead', obligations:'obwPaintHead', migration:'migPaintHead' };
function pageActionHtml(kind){
  /* "take a copy" (owner's ruling, 8 Dec 2026): without it, grey with the reason in place of the tip */
  if(kind==='export') return `<button data-page-export class="ui-btn"${copyTakeMay()?` title="${i18t('ap_export_working_set')}"`:copyTakeDead()}>`+
    `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="margin-right:5px;vertical-align:-2px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>${i18t('ap_export')}</button>`;
  /* ---- ONE ACT, ONE BUTTON (owner-asked 26 Aug 2026: "the new contract should
     look like the draft new agreement in the home page. Same feature same
     button looking button") ----
     It was a solid navy block while Home's — the SAME act, one page away — is
     white with an accent outline. Both the look and the WORDS follow Home now,
     by wearing Home's own class rather than a second set of declarations that
     agrees today: .hm-primary is unscoped and this is its second home.
     `pg_new_contract` is STALE as a label and left inert in the dictionary. */
  if(kind==='cohort') return `<span id="reg-cohort-slot"></span>`;
  if(kind==='upload') return `<button data-page-upload class="ui-btn" title="${esc(i18t('m_upload_received'))}">${
    icon('upload','w-3.5 h-3.5')} ${i18t('reg_upload')}</button>`;
  if(kind==='new') return `<button data-page-new class="hm-primary">${
    icon('plus','w-3.5 h-3.5',2)} ${i18t('home_draft_new')}</button>`;
  return '';
}
/* SETTINGS SAYS ITS OWN NAME IN A HEAD CARD BESIDE JAMBO (rounds 24 and 25
   as drawn, the gaps' third pass, 19 Oct 2026): stHeadCardHtml, in the page;
   the window's head steps aside there (index.html, by scope). */
/* PAGES THAT ALREADY STATE THEIR OWN NAME get no header from here — putting
   one above them is the second layer this whole change removes.

     dashboard  the hero says what the screen is and carries its one verb
     redline    the workbench's own head card names the contract and the round,
                and carries the view toggle, Accept All and Publish Round
     workspace  the contract page leads with the contract's own name

   Everything else is a list or a tool with no name of its own, and says who it
   is here. */
/* 'brain' joined 27 Sep 2026 (Young: "Make the brain page fill the whole
   screen"): the shell bar already says Brain and the stage card names its own
   view, so the page title was the one row between the brain and the screen. */
/* 'customers' draws its own head in its white band (its name, figures and Draft new agreement, 10 Oct 2026);
   'directory' the same since it became the wall of faces (13 Oct 2026). */
const PAGE_OWNS_HEADER = ['dashboard', 'redline', 'workspace', 'templates', 'calendar', 'mynotes', 'notebook', 'reads', 'brain', 'customers', 'jambo', 'directory', 'handbook', 'flowmap'];
/* ---- WHOSE PAGE OWNS ITS OWN HEIGHT, AND THEREFORE NEEDS NO SCROLLBAR
   RESERVED (owner-reported 25 Aug 2026, off three screenshots of the top-right
   corner: "the top card on the right corner … is leaving space in the corner.
   Ensure that the whole platform all the top cards are stretching to the end of
   the screen") ----
   The shell reserves a scrollbar channel permanently (scrollbar-gutter:stable
   in index.html) so that moving between a scrolling page and a fixed one cannot
   shift every pixel of content sideways. On a page that is exactly --view-h
   tall and scrolls INSIDE itself, that channel can never be used — and the
   white band at the top of the page stops short of the screen by exactly its
   width. MEASURED at 1500: the band ran to 1490 of 1500 on the contract room,
   the calendar, Insights and the negotiation page; the register already ran to
   1500 because it had turned the gutter off in its own injected sheet.
   ONE LIST RATHER THAN FIVE INJECTED COPIES. The register's own copy is gone
   and it reads this instead: five views each carrying the same rule is five
   places for it to drift, and the register had already proved the rule works.
   A VIEW JOINS THIS LIST ONLY IF ITS ROOT IS height:var(--view-h) — that is
   what makes the reservation dead space rather than something in use. Home,
   Reports, Templates, Import and the Approvals queue are all deliberately
   absent: they grow with their content and the reservation is what stops them
   jolting.
   ONE PAGE THAT IS NOT A VIEW PAINTS THE CLASS ITSELF: the template builder
   (js/views/templatebuilder.js, tbGutter) is drawn under Templates and has
   been --view-h tall since 14 Sep 2026 — on while it is up, off on its own
   two ways out; a setView recomputes it here exactly as before. */
/* 'brain' joined 27 Sep 2026 with the same ruling: the stage is exactly the
   room below the shell bar, so nothing is left over and the page never scrolls.
   'agents' joined the same day (Young: the list of agents must not move when
   an agent is pressed): Copilot's work is --view-h tall above 900px, its right
   side scrolls inside itself and the list beside it stays put. */
/* 'intake' and 'advice' joined 9 Oct 2026 (SAP benchmark, batch 2): Requests and its Advice tab draw the white band to the screen's edge, as Approvals and Obligations do; 'directory' (People) and 'templates' (Our paper) the same day, each scrolling inside its own page. */
const VIEW_OWNS_HEIGHT = ['workspace', 'redline', 'calendar', 'mynotes', 'notebook', 'reads', 'intel', 'register', 'brain', 'approvals', 'obligations', 'intake', 'advice', 'directory', 'templates', 'customers', 'handbook', 'flowmap', 'agents'];
/* The class carries the fact; index.html carries the rule. Painted from
   renderPageHeader, which runs on EVERY view change — including onto a view
   that is not on the list, which is what takes the class back off again. */
/* THE HANDLE SHOWS WHILE YOU SCROLL (owner, 9 Nov 2026, over the Settings drawing: "still with a grey divider" — a
   tall handle at rest reads as a line): a box that scrolls wears .is-scrolling while it moves and a moment after;
   the new look's white sheet (index.html, ONE WHITE SHEET) paints its handle only then. One listener, on the
   document, at load; reading only, it changes nothing but the class. */
const SCROLL_HANDLE_MS = 900;
const _scrollHandleTimers = new WeakMap();
function scrollShowHandle(e){
  const el = e && e.target; if (!el || !el.classList) return;
  el.classList.add('is-scrolling');
  clearTimeout(_scrollHandleTimers.get(el));
  _scrollHandleTimers.set(el, setTimeout(() => el.classList.remove('is-scrolling'), SCROLL_HANDLE_MS));
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('scroll', scrollShowHandle, { capture: true, passive: true });
function paintScrollGutter(view){
  const sc = typeof document !== 'undefined' && document.getElementById('content-scroll');
  if(!sc || !sc.classList) return;
  sc.classList.toggle('view-fixed', VIEW_OWNS_HEIGHT.includes(view));
}
/* 'calendar' joined on 22 Aug 2026 with the mock-up's own head: the page
   draws a one-line white band carrying its title, how many decisions fall
   this week, the period and its three acts. Two heads on one page is the
   thing this list exists to prevent. */
/* ---- WHERE THE SUBTITLE SITS, AND WHAT THAT COSTS THE PAGE ----
   Owner-asked, 13 Aug 2026, of Insights: "move the highlighted sentence to be
   next to the word Insights, and move the page up so the dashboards have more
   screen space."

   The two halves are one change. A subtitle under the title is a second LINE,
   and this header sits above #body-grid as its own flex row — every pixel it
   takes is a pixel #content-scroll does not get, and the Insights tabs size
   themselves against exactly that (height:var(--view-h)). Putting the sentence
   on the title's own line, and trimming the lead above it, hands the whole
   difference straight to the charts. Measured: 63px of header became 39px, and
   the three tabs each gained those 24px of chart.

   A LIST, NOT AN `if`. Insights is the page that asked and the only page in it
   today; the next page that wants it joins the list rather than growing a
   second branch in the markup. It is not made the default: most subtitles here
   are sentences rather than three words, and on the title's line a long one
   either wraps straight back to two lines or gets cut. Insights' reads as a
   caption to its own name, which is why it works there.

   IT STILL WRAPS. Below the width where both fit, the sentence drops to its own
   line exactly as before — a header that hid the page's own description to save
   a line would be trading the wrong thing. */
/* STALE since 25 Aug 2026 — no header draws a subtitle at all, so there is
   nothing left to put on the title's line. Kept as an EMPTY list rather
   than deleted: it is published on window and named in a comment further
   down, and an empty list cannot put a sentence back. */
/* ---- THE SHELL BAR NAMES THE PAGE (24 Aug 2026) ----
   The 44px bar carries the page's own name where the brand mark and its
   caption used to sit. It is BORROWED from commandMeta — the same reading the
   page header prints — so the bar and the heading under it can never name the
   same screen differently, and it turns over with the reader's language for
   free.

   THE DASHBOARD IS THE ONE THAT NAMES ITSELF. Its heading is retired with the
   banner it lived in, so the phrase that banner carried moves here rather than
   being lost: home_clm_title, which the dictionary already renders in both
   languages. Every other view falls through to its own title. */
function shellTitleFor(view){
  if(view==='dashboard') return i18t('home_clm_title');
  /* A CONTRACT'S PAGE IS UNDER CONTRACTS on every tab (SAP benchmark, batch 3,
     9 Oct 2026): the bar read "Contract Workspace" on some tabs and the adopted
     crumb's "Contracts" on others. */
  if(view==='workspace') return i18t('nav_contracts');
  const [t]=commandMeta(view);
  return t||'';
}
function paintShellTitle(view){
  const el=document.getElementById('shell-title'); if(!el) return;
  /* A CRUMB ALREADY IN THE BAR FOR THIS PAGE IS KEPT (second pass, 21 Sep
     2026). setView paints the title AFTER the view rendered — and on the two
     pages that adopt #ws-back into the bar the render had already put the
     crumb there, so writing the page's name over it threw the adopted button
     away (measured: the negotiate page read "Contract Workspace" and the
     head's crumb row was gone with it). Any other view still repaints. */
  /* …BUT ONLY WHILE A CONTRACT IS ON THE BENCH (26 Sep 2026, the overnight
     clean-up): the Negotiations LIST is view 'redline' too, and it kept the
     last contract's crumb in the bar — a live button that opened that
     contract's Document tab from a page about all of them (measured). */
  const held=view!=='redline' || (typeof window.redlineHeldId==='function' && !!window.redlineHeldId());
  /* SAP batch 4 (9 Oct 2026): on Negotiate the button stands in the head and
     the bar holds its page word (.crumb-here) — kept the same way. */
  if(held&&(view==='redline'||view==='workspace')&&el.classList.contains('is-crumb')&&el.querySelector('#ws-back,.crumb-here')) return;
  el.classList.remove('is-crumb');
  el.textContent=shellTitleFor(view);
}
/* ═══ THE CRUMB LIVES IN THE TOP BAR (the reference's own drawing, 21 Sep
   2026 — the second pass of the redesign) ═══
   The reference draws "Contracts / MK-2041 · Raw Milk Collection" in the light
   bar where the page name sits, and its head card starts with the title. So
   the crumb row LEAVES the head and the bar carries it — and #ws-back, the
   ONE way back with its one handler in wireRoomHead, is not replaced but
   ADOPTED: the live element is moved into the bar with its listener on it
   (a listener bound on the element travels with the element). Its word is a
   span inside it, so its textContent is what a reader sees. The head's own
   crumb row hides itself when the button has gone (index.html:
   .room-crumb:not(:has(.room-crumb-back))), and on a stage with no #shell-title
   (the browser harnesses) nothing moves and the head keeps its crumb.
   THREE SHAPES: the room says Contracts (or the stream drawer it came from)
   then the contract; the negotiate page says Negotiations (the list, a door of
   its own) then the contract, which IS #ws-back there because that page's way
   back lands on the room; the clause editor appends its clause as a third
   crumb (shellCrumbLayer) and takes it off again on close. */
/* ---- THE BAR SAYS ONE THING (Young ruled 4 Oct 2026) ----
   *"kill the wordings that come after Contract as they are redundant because
   they are already below it in the page"* — and they were: the bar printed
   "Contracts / MK-398 · Mutual Non-Disclosure Agreement" with the title in
   large type and the reference in the quiet line thirty pixels underneath.
   The reference and the name are said ONCE now, by the page.

   WHAT IS LEFT ON EACH PAGE IS WHAT THE SHELL CANNOT ALREADY DO.
     · The room: the word Contracts, as a LABEL — plain text, nothing to
       press. The rail carries that journey and is already lit, so a button
       here would be a second door (Young: "in contracts, there should be no
       back button"). The word is nav_contracts, not ct_back_register: it has
       stopped naming a destination and started naming where you are.
     · The negotiate page: the arrow ALONE, which lands on the Document tab
       (Young: "in negotiations, back takes you to document page") — the one
       journey the rail cannot make, since its Negotiations door goes to the
       list. The word it used to carry is the hover and the aria-label; the
       Negotiations crumb beside it went with the rest of the wording.
   #ws-back is unchanged: same id, same data-back, same handler, same
   destination. What moved is which page draws it and what it wears. */
function shellCrumbAdopt(c, backBtn){
  const el=document.getElementById('shell-title'); if(!el||!c) return false;
  const wb=!!(backBtn&&backBtn.getAttribute('data-back')==='contract');
  el.innerHTML='';
  if(wb){
    /* A WORD LEFT ON THE BUTTON FROM AN EARLIER PAINT would print beside the
       sign, so the sign is cleared before it is hung. */
    backBtn.querySelectorAll('.crumb-word,.crumb-back-word').forEach(w=>w.remove());
    /* THE SIGN IN A CIRCLE, AND ITS WORDS BESIDE IT (Young, 4 Oct 2026: "the
       arrow in negotiations page that brings you to the document page needs to
       have a circular outline around it and say Back to Document next to it").
       This reverses the morning's "the sign stands alone" in the bar: the
       arrow sits in a ring (.crumb-ring) and the words follow it. Its own
       class, never .crumb-word — roomHeadRefresh writes the contract's name
       into a .crumb-word it finds here. */
    if(!backBtn.querySelector('.crumb-ring')){
      const ring=document.createElement('span'); ring.className='crumb-ring'; ring.setAttribute('aria-hidden','true');
      const svg=backBtn.querySelector('svg'); if(svg) ring.appendChild(svg);
      backBtn.prepend(ring);
    }
    const word=document.createElement('span'); word.className='crumb-back-word'; word.textContent=i18t('ct_back_to_document');
    backBtn.appendChild(word);
    /* ---- …AND IT STANDS IN THE PAGE, LEFT OF THE NAME (SAP benchmark, batch
       4, owner 9 Oct 2026: "build") ---- the drawing puts "‹ Back to Document"
       on the title's own line and the bar names the page, "Negotiate". Still
       ONE button, its id, data-back and handler untouched — it moves into the
       head's name row instead of into the bar. */
    /* …AND NOW IT IS GONE FROM THE PAGE (owner, 10 Oct 2026: "delete the back
       to document writing and the arrow but replace the all negotiation button
       with Open document button"). The way back is "Open document" at the end
       of the control row (data-rl-open-doc). The button leaves the page here,
       where the head is laid out; the title's own click (#ws-back-title)
       still reads its data-back and lands on the Document tab. */
    const nameRow = backBtn.closest('.room-head') && backBtn.closest('.room-head').querySelector('.room-name');
    if(nameRow){
      backBtn.remove();
      /* THE WAY BACK TO THE CLAUSES TAB (owner, 13 Oct 2026), only on the trip
         "Start redlining with this ask" began — a crumb, not a band */
      if(window.rlCameFrom && rlCameFrom(c.id)){
        const back=document.createElement('button'); back.type='button'; back.className='crumb-door crumb-door-back'; back.setAttribute('data-rl-back-clauses','');
        back.textContent='\u2039 '+i18t('rl_back_clauses');
        const sep=document.createElement('i'); sep.className='crumb-sep'; sep.setAttribute('aria-hidden','true'); sep.textContent='/';
        el.appendChild(back); el.appendChild(sep);
      }
      const s=document.createElement('span'); s.className='crumb-here';
      s.textContent=i18t('tab_negotiate'); s.title=s.textContent;
      el.appendChild(s);
    } else {
      backBtn.classList.add('in-crumb');
      el.appendChild(backBtn);
    }
  } else {
    const s=document.createElement('span'); s.className='crumb-here';
    s.textContent=i18t('nav_contracts'); s.title=s.textContent;
    el.appendChild(s);
  }
  el.classList.add('is-crumb');
  /* A LAYER ALREADY OPEN KEEPS ITS CRUMB: the clause editor can open before
     the bar is painted (Start redlining lands straight on its clause), and
     this paint would otherwise wipe its "/ Edit 26. Liability…" */
  if(_shellLayerLabel) shellCrumbLayer(_shellLayerLabel);
  return true;
}
/* A full-window layer over the page (the clause editor) says its own name as
   a third crumb; null takes it off. Never rebuilds the crumbs beneath it. */
let _shellLayerLabel=null;
function shellCrumbLayer(label){
  _shellLayerLabel=label||null;
  const el=document.getElementById('shell-title'); if(!el) return;
  el.querySelectorAll('.crumb-layer,.crumb-layer-sep').forEach(n=>n.remove());
  if(!label||!el.classList.contains('is-crumb')) return;
  const i=document.createElement('i'); i.className='crumb-sep crumb-layer-sep'; i.setAttribute('aria-hidden','true'); i.textContent='/';
  const s=document.createElement('span'); s.className='crumb-here crumb-layer'; s.textContent=label; s.title=label;
  el.appendChild(i); el.appendChild(s);
}
/* ---- THE WAY BACK TO THE CLAUSES TAB, ON HOME (the one-page Home plan,
   stage 5) ---- the trip "Start redlining with this ask" begins now passes
   through Jambo's Redlines face beside Home's paper, so Home's bar carries
   the crumb while the face is up on that contract: the same link, word and
   handler shellCrumbAdopt hung on the Negotiate page, a crumb and not a band.
   Asked after every paint of Jambo's panel; gone when the trip or the face
   is. */
function shellCrumbHome(){
  const el=document.getElementById('shell-title'); if(!el||!window.state||state.view!=='dashboard') return;
  const id=(typeof window.pdRedShows==='function'&&pdRedShows()&&typeof window.pdRedFor==='function')?pdRedFor():null;
  const trip=!!(id&&window.rlCameFrom&&rlCameFrom(id));
  const drawn=!!el.querySelector('[data-rl-back-clauses]');
  if(!trip){ if(drawn) paintShellTitle('dashboard'); return; }
  if(drawn) return;
  el.innerHTML='';
  const back=document.createElement('button'); back.type='button'; back.className='crumb-door crumb-door-back'; back.setAttribute('data-rl-back-clauses','');
  back.textContent='\u2039 '+i18t('rl_back_clauses');
  const sep=document.createElement('i'); sep.className='crumb-sep'; sep.setAttribute('aria-hidden','true'); sep.textContent='/';
  const s=document.createElement('span'); s.className='crumb-here'; s.textContent=i18t('ce_view_redlines'); s.title=s.textContent;
  el.appendChild(back); el.appendChild(sep); el.appendChild(s);
  el.classList.add('is-crumb');
  if(_shellLayerLabel) shellCrumbLayer(_shellLayerLabel);
}
/* ONE SEARCH, THREE PLACES TO TYPE (owner, 16 Oct 2026, decision 3): on
   Settings the bar's box finds a setting, a person or a word — it IS the ⌘K
   box, opened there with what was typed; everywhere else it filters
   contracts, as it always has. The placeholder says which. */
/* ---- ⌘K PUTS THE HAND IN JAMBO'S BOX (round 1 "The Legora way", owner's yes 29 Oct 2026; reverses "⌘K opens the
   jump palette" and the bar's search) ---- the one box on every page is Jambo's, at his panel's foot (Home's own
   box on Home): the first one in sight takes the hand; with his panel folded or none drawn, his window (the ✦)
   opens with its box ready. "/" in any of them lists the places. Nothing is sent and nothing is spent. */
const JB_BOX_SEL='.jb-card textarea, .jb-card input:not([type=file]):not([type=checkbox])';
function jamboBoxFocus(){
  if(typeof document==='undefined') return false;
  const shown=el=>{ if(!el||el.disabled) return false; const r=el.getBoundingClientRect(); return r.width>0&&r.height>0; };
  /* in sight first (nothing over it); else any drawn box (a panel still sliding shut over it) */
  const seen=el=>{ if(!shown(el)) return false; const r=el.getBoundingClientRect();
    const at=document.elementFromPoint(Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),Math.min(innerHeight-1,Math.max(0,r.top+r.height/2)));
    return !!(at&&(at===el||el.contains(at)||(at.closest&&at.closest('.jb-card')===el.closest('.jb-card')))); };
  const pick=()=>{ const all=[...document.querySelectorAll(JB_BOX_SEL)]; return all.find(seen)||all.find(shown)||null; };
  const take=el=>{ if(typeof fieldFocus==='function') fieldFocus(el,{ preventScroll:true }); else el.focus({ preventScroll:true }); return true; };
  const box=pick(); if(box) return take(box);
  if(typeof window.aiWinToggle!=='function') return false;
  try{ const A=window.ai; if(!(A&&A.open&&A.win)) window.aiWinToggle(); }catch(_){ globalThis.hatiQuiet?.('app:jamboBoxFocus', _); }
  let n=0; const again=()=>{ const b=pick(); if(b){ take(b); return; } if(++n<JB_BOX_TRIES) setTimeout(again,60); };
  setTimeout(again,60);
  return true;
}
const JB_BOX_TRIES=12;
function paintSearchFace(view){
  const b=document.getElementById('cmd-search'); if(!b) return;
  const k=view==='team'?'st_find_ph':'sh_search_ph';
  b.setAttribute('data-i18n-ph',k); b.placeholder=i18t(k);
}
function renderPageHeader(view){
  paintShellTitle(view);
  /* words Jambo could not place: the person's next page is their own move (round 8, jamboUnplacedNext) */
  try{ if(window.jamboUnplacedNext) jamboUnplacedNext(view); }catch(_){ }
  /* every page drawn notes where the reader stood, so the panel's way back names the page they came from (caTrailSeen) */
  try{ if(window.caTrailSeen) caTrailSeen(); }catch(_){ globalThis.hatiQuiet?.('app:renderPageHeader (1)', _); }
  /* THE RAIL SAYS WHOSE WORKSPACE THIS IS (the redesign, 20 Sep 2026): the
     brand mark at the top of the column carries the company's name in the
     quiet ink beside it. FIRST_PARTY is the WORKSPACE (js/core.js), read
     through window because it is a property there, not a module const. */
  try{ const rw=document.getElementById('rail-ws'); if(rw) rw.textContent=String(window.FIRST_PARTY||''); }catch(e){ globalThis.hatiQuiet?.('app:renderPageHeader (2)', e);}
  /* BEFORE the early return below, because that return fires for exactly the
     views this matters most to — the ones that draw their own head band. */
  paintScrollGutter(view);
  paintSearchFace(view);
  const host=document.getElementById('page-head'); if(!host) return;
  /* the new look draws Requests' own head (round 6, as drawn) */
  const ownsHead=PAGE_OWNS_HEADER.includes(view)||(view==='intake'&&typeof window.newLookOn==='function'&&newLookOn()&&typeof canEdit==='function'&&canEdit()&&typeof insFits==='function'&&insFits())
    ||(view==='team'&&typeof window.stnOn==='function'&&stnOn()&&typeof isAdmin==='function'&&isAdmin())
    ||(view==='migration'&&typeof window.newLookOn==='function'&&newLookOn())
    ||((view==='approvals'||view==='obligations')&&typeof window.newLookOn==='function'&&newLookOn()&&typeof insFits==='function'&&insFits());
  if(ownsHead){ host.innerHTML=''; host.style.padding='0'; syncViewHeight(); return; }
  /* ---- NO SENTENCE UNDER ANY HEADER (owner-asked 25 Aug 2026, off a
     screenshot of Import contracts with its line ringed: "remove these
     explanations below the headers in all pages where the explanation is
     there") ----
     THIS FINISHES WHAT 24 Aug STARTED AND REVERSES ITS OTHER HALF. That day
     the Contracts page lost its line and the ruling was "ONLY THIS PAGE —
     every other page keeps its own"; this is the owner looking at the rest of
     them and asking for the same thing. The reasoning that removed the first
     one covers all of them: a sentence describing the page to a reader already
     looking at it.
     DRAWN NOWHERE, RATHER THAN EMPTIED CASE BY CASE. commandMeta still returns
     its second element and every pg_*_sub key stays in the dictionary, inert —
     eighteen cases each returning '' is eighteen places a sentence could come
     back through. There is no <p> to put one in.
     PAGE_HEAD_INLINE_SUB IS STALE with it (Insights was its one member, and
     the 13 Aug ask that put that sentence on the title's line was about where
     it sat, not whether it should exist) — flag any mention.
     DIVERGES FROM THE DESIGN REFERENCE, which draws a subtitle on every screen
     header. Recorded as the owner's ruling, twice made, not as drift. */
  const [t]=commandMeta(view);
  /* A PAGE THAT PAINTS ITS OWN FACTS LINE AND ITS OWN VERBS INTO THE HEADER
     (26 Sep 2026: Obligations, Requests and Our standards took the Inspector).
     Two EMPTY slots, filled by the page's painter — the register's own idiom
     (#reg-head-facts, #reg-cohort-slot) — because both change on a repaint
     with no view change: a filter moves the facts, a tab moves the verbs. */
  const slots=PAGE_HEAD_PAINT[view]?`<span id="page-head-acts" style="display:contents"></span>`:'';
  const acts=(PAGE_ACTIONS[view]||[]).map(pageActionHtml).join('')+slots;
  /* THE HEADER LINES UP WITH THE PAGE UNDER IT. It padded to 20px while the
     eleven view bodies beneath it padded to 16, 18, 20 or 0 — so on 10 of the
     11 screens that use this shared header, the page TITLE and the content
     under it did not start on the same vertical. Both now read --page-pad-x,
     so the two can never drift again. */
  /* ---- ONE HEADER TOP — THE SECOND PASS (owner-asked 25 Aug 2026, again:
     "for all the headers, the distance from the edge on top of the screen to
     the header should be the same across the platform and using home page as
     the reference") ----
     THE FIRST PASS BELOW GOT TWO THINGS WRONG, and both are recorded rather
     than quietly corrected.
     (1) IT MEASURED THE BOX, NOT THE INK. An element's box top is its LINE
     box; half-leading puts the glyphs somewhere else inside it. Home and the
     Calendar each sit their 24px title in a row carrying a 28px control —
     Home by baseline, the Calendar by centring — so on identical 16px padding
     their glyphs began at 18 where the other nine began at 16. The fix is at
     the cause in each: #hero-draft leaves the greeting's baseline group, and
     .cal-head .ttl leaves its row's centring.
     (2) IT SWEPT THE PAGES AND NOT THE ROOMS. The contract room's header began
     6px below the bar and the negotiation page's 13, against everyone else's
     16 — and those two are the ones a reader actually notices. The room now
     reads --page-pad-t like every other view root, which REVERSES the 6px top
     of 22 Aug (see "THE CONTRACT GETS THE SPACE BACK"): the document begins
     about 10px lower, said out loud because it was an owner ruling. The
     negotiation head takes the measure less what its own one-row centring
     adds, derived from --ctl-h rather than typed.
     THE RULE, STATED ONCE: the first painted glyph of a page's header sits
     --page-pad-t below the shell bar, on all twelve. pages-read-alike's
     section 8 measures exactly that, with a Range rect, and reported eleven
     pages out of line against the code before this.

     ---- ONE HEADER SIZE AND ONE TOP, ON EVERY PAGE (owner-asked 25 Aug 2026:
     "All the headers in every page need to have the same size font in every
     page ... The home page sets the tone. Also, the distance between the edge
     at the top and the header should be the same across all pages") ----
     HOME IS THE REFERENCE and it draws its own greeting at 20px/700, so this
     shared header matches it rather than the other way round; MEASURED, it was
     19/700 on the seven pages that use it.
     THE TOP IS 16px EVERYWHERE, INCLUDING THE INLINE-SUB PAGES. Insights had
     10, from the 13 Aug ask to "move the page up so the dashboards have more
     screen space" — this REVERSES that by six pixels, and it is named here
     because it is a real cost to that page rather than an oversight.
     AND align-items IS flex-START, which is the half that actually makes the
     tops equal. It was flex-END: with a subtitle the title block is taller than
     the acts and the title sits at the block's top, but with NO subtitle the
     block is shorter than the act button and flex-end pushed the whole thing
     DOWN — measured, Contracts sat at 23px where Templates sat at 16, on the
     same header. flex-start makes the title's top the container's padding, with
     or without a subtitle, with or without acts. */
  host.style.padding='var(--page-pad-t) var(--page-pad-x) 0';
  /* THE HEAD IS THE DRAWN WHITE CARD (19 Oct 2026; the picked drawings of
     rounds 14–26): .ph-card in index.html, the one frame every page head
     wears — this one, the bands that name their own page, Settings' card.
     A band the page paints under it (.ph-foot) is the card's lower half, and
     the title row (.ph-top) then draws the one line between the two. */
  host.innerHTML=`<div class="ph-card">
    <div class="ph-top" style="display:flex;align-items:flex-start;justify-content:space-between;gap:14px;flex-wrap:wrap">
      ${''/* THE FACTS ON THE TITLE'S LINE (owner's yes, 18 Oct 2026: every picked
             drawing of rounds 14–26 sets them beside the page's name — "Negotiations
             7 live · 3 waiting on our side"); they wrap under it where the line is full */}
      <div class="page-title-row" style="min-width:0;display:flex;align-items:baseline;column-gap:12px;row-gap:2px;flex-wrap:wrap">
        <h1 style="margin:0;font-family:var(--font-title);font-size:var(--ph-title-size,20px);font-weight:var(--ph-title-w,var(--w-title-serif));letter-spacing:-.005em;color:var(--color-text);line-height:1.2">${esc(t)}</h1>
        ${''/* A FACTS LINE, NOT A SUBTITLE (second pass, 21 Sep 2026): the
               Contracts page prints its count and its money here — the
               Calendar's counts and Home's date line are the precedent, a
               sentence explaining the page is not. An EMPTY slot the register
               paints (regPaintHeadFacts), because the number changes on a
               repaint with no view change. */}
        ${view==='register'?'<div id="reg-head-facts" class="page-facts"></div>':''}
        ${PAGE_HEAD_PAINT[view]?'<div id="page-head-facts" class="page-facts"></div>':''}
      </div>
      ${''/* THE ACTS ROW HOLDS ONE CONTROL'S HEIGHT even while a page has
             painted nothing into it (9 Oct 2026, SAP benchmark batch 2): the
             Advice tab has no head act where Requests has "Ask for a
             contract", and the one tab row under the head jumped 4px between
             them. */}
      ${acts?`<div style="display:flex;align-items:center;gap:var(--s-2);flex:none;min-height:var(--ctl-h)">${acts}</div>`:''}
    </div></div>`;
  /* The header is painted AFTER the view, so the register's first paint found
     no slot; ask the register to fill it now that the slot exists. */
  if(view==='register'&&typeof window.regPaintHeadFacts==='function'){ try{ regPaintHeadFacts(); }catch(_){ globalThis.hatiQuiet?.('app:renderPageHeader (3)', _);} }
  /* …and the same for every page on the list below. */
  if(PAGE_HEAD_PAINT[view]&&typeof window[PAGE_HEAD_PAINT[view]]==='function'){ try{ window[PAGE_HEAD_PAINT[view]](); }catch(_){ globalThis.hatiQuiet?.('app:renderPageHeader (4)', _);} }
  syncViewHeight();
}
/* The full-height views size themselves against this rather than a constant,
   so a page header that grows a line — or a dashboard that has none at all —
   never leaves them overflowing or short. Measured from the scroll container
   itself, which is exactly the room a view has. */
function syncViewHeight(){
  const sc=document.getElementById('content-scroll');
  const root=document.documentElement;
  /* Both guarded: the node tests render this switch against a cut-down
     document that has neither a scroll container nor a documentElement. */
  if(sc && root && root.style) root.style.setProperty('--view-h', sc.clientHeight+'px');
  /* THE GUTTER THE SCROLLER KEEPS (scrollbar-gutter:stable), measured, so the
     head card outside it ends where the cards inside it do (.ph-card) */
  if(sc && root && root.style) root.style.setProperty('--sc-gutter', Math.max(0,(sc.offsetWidth||0)-(sc.clientWidth||0))+'px');
}
/* Kept under its old name because the shell and several views call it. */
function updateCommandBar(view){ renderPageHeader(view); }
/* Guarded rather than assumed: this module is evaluated on a cut-down stage in
   the node tests, where there is no global addEventListener to bind to. */
/* Width matters as much as height now. syncViewHeight already ran on every
   resize; applyPanelLayout joins it, and applyRail after it, so crossing a
   breakpoint mid-drag re-asks every part of the shell that has an opinion
   about width. applyPanelLayout no longer has one — the Activity panel is a
   layer over the page rather than a column beside it — but it stays on this
   path so a reintroduced width rule would be honoured without anyone having to
   remember to wire it. Debounced with rAF because a drag fires this
   continuously and these handlers read layout. */
let _shellResizeQueued=false;
function onShellResize(){
  syncViewHeight();
  if(typeof requestAnimationFrame!=='function'){ applyPanelLayout(); return; }
  if(_shellResizeQueued) return;
  _shellResizeQueued=true;
  requestAnimationFrame(()=>{
    _shellResizeQueued=false;
    applyPanelLayout();
    // applyRail owns the sidebar's inline column and reads the floating
    // breakpoint, so crossing 1500 in either direction has to re-ask it.
    applyRail();
    // A window dragged back to full width must not leave the drawer stranded
    // open over a sidebar that is already on screen.
    if(!navDrawerActive()) closeNavDrawer();
    syncViewHeight();
  });
}
if(typeof addEventListener==='function') addEventListener('resize', onShellResize);
/* ============================================================
   ONE COUNT PER PAINT, NOT FOUR (21 Sep 2026, the performance audit's
   second finding)

   The rail, Home's tiles and the phone's bottom bar each walked the whole
   book for the same figures, and one navigation asked negoNeedsYouTotal
   FOUR times. Measured at 3,000 contracts: updateAlertBadge 684 ms,
   approvalsDoorCount 361, obligationSurfacesChanged 1,102 — three passes
   where one would do, on every change of page.

   navCounts() is that one reading. Every figure is BORROWED from the
   function that already owns it, so no door can print a number its own
   page disagrees with; what changes is only how often it is asked.

   THE MEMO LIVES FOR ONE TURN AND NO LONGER. It is dropped on a microtask,
   so every caller inside one synchronous paint shares one answer and
   nothing that happens afterwards can be answered from it. A stamp
   somebody had to raise would be faster still and would print a stale
   number on a door the first time a writer forgot — and a door reading 3
   over a list of 5 is this codebase's most expensive kind of fault. */
let _navCounts = null, _navBusy = false;
function navCountsClear(){ _navCounts = null; }
function navCounts(){
  if(_navCounts) return _navCounts;
  /* RE-ENTRANCY IS THE TRAP HERE, and the first build fell straight into it:
     navCounts asked approvalsDoorCount, which draws its rows through
     hmDashSlices, which asks navCounts — and because the memo was only
     written at the END, every level recomputed. Measured: 1,132 full walks of
     the book for one paint of Home, against 3 before. So this reading holds
     ONLY figures that cannot call back into a screen, and the flag below is
     the wall against a future one that can. */
  if(_navBusy) return { pipeline:0, migration:0, negotiations:0 };
  _navBusy = true;
  try{
    const cs = (typeof state!=='undefined' && state && Array.isArray(state.contracts)) ? state.contracts : [];
    /* ONE walk for the two flag counts that used to take one each. */
    let pipeline = 0, migration = 0;
    for(let i=0;i<cs.length;i++){
      const c = cs[i]; if(!c) continue;
      /* in review is the book's one reading (owner, 2 Dec 2026; js/bookcount.js): sent or negotiated, never archived */
      if(typeof bookStageHere==='function' ? bookStageHere(c)==='review' : c.status === 'Under Review') pipeline++;
      if(c.migration && c.migration.needsReview) migration++;
    }
    let negotiations = 0;
    try{ if(window.negoNeedsYouTotal) negotiations = negoNeedsYouTotal(); }catch(_){ globalThis.hatiQuiet?.('app:navCounts (1)', _); negotiations = 0; }
    /* A NUMBER MATCHES WHAT YOU CAN DO (Round B, owner 20 Nov 2026): who may not act is owed nothing, so no amber count */
    if(!countsAreMine()) negotiations = 0;
    _navCounts = { pipeline, migration, negotiations };
  } finally { _navBusy = false; }
  try{ Promise.resolve().then(navCountsClear).catch(err => globalThis.hatiQuiet?.('app:navCounts (2)', err)); }catch(_){ globalThis.hatiQuiet?.('app:navCounts (3)', _); navCountsClear(); }
  return _navCounts;
}

/* ---------- THE DOORS' NUMBERS ARE COUNTED ONCE A TURN ----------
   (10 Nov 2026, off the owner's "why is the app slow" review.)

   WHAT IT COST. Each number beside a page name is its own reading of the WHOLE
   book, and updateSidebarCounts asks for all of them. That function is called
   from forty-seven places — every page move and after most acts — so one turn
   that repaints twice walked the book eighteen times. navCounts above already
   learnt this lesson for three of the figures (its note records 1,132 walks for
   one paint of Home, brought down to 3); these are the rest of them.

   WHY THIS MEMO CAN NEVER BE STALE, which is the only interesting question,
   because a door whose number disagrees with the list behind it is the fault
   this codebase refuses hardest. It is cleared on a MICROTASK, exactly as
   navCounts is: nothing a person presses and no answer from the server can be
   processed before the clear runs, so the cache cannot outlive the state it was
   counted from. It removes repeated counting WITHIN one turn and nothing else.
   A cache that survived the turn would have to know when the book moved, and
   nothing here knows that reliably — so it is not attempted.

   RE-ENTRANCY, the trap navCounts fell into and recorded: approvalsDoorCount
   draws its rows through readings that can ask for these counts again. The flag
   answers zeros to the inner caller rather than recomputing, and the outer one
   still finishes and stores its own count. */
let _doorCounts = null, _doorBusy = false;
function doorCountsClear(){ _doorCounts = null; }
/* THE COUNTS THAT SAY WORK WAITS (Round B of the ground rules, owner 20 Nov 2026: "a number labelled waiting on
   you counts only what this person can act on"): one question, mayActOn — a Viewer is owed nothing. */
const DOOR_WORK_COUNTS = ['intake', 'obligations', 'approvals', 'agents', 'calendar', 'negotiations'];
const GUIDE_WORK_COUNTS = ['requests', 'negotiations', 'approvals', 'oblig', 'standards', 'house'];
function countsAreMine(){ try{ return typeof window.mayActOn!=='function' || window.mayActOn(null); }catch(_){ globalThis.hatiQuiet?.('app:countsAreMine', _); return true; } }
function doorCounts(nc){
  if(_doorCounts) return _doorCounts;
  if(_doorBusy) return { customers:0, pipeline:0, intake:0, obligations:0, approvals:0, agents:0,
    mynotes:0, calendar:0, migration:0, negotiations:0, templates:0 };
  _doorBusy = true;
  try{
    _doorCounts = {
    /* HOW MANY CUSTOMERS — the list the Customers page draws (cuDoorCount), so the door and the page cannot disagree. A size, never amber. */
    customers: (typeof cuDoorCount==='function')?cuDoorCount():0,
    pipeline: nc.pipeline,
    /* ONE DOOR FOR BOTH KINDS OF REQUEST (gap F, 4 Oct 2026): the Advice
       desk's door is gone and its open requests ride on this one, added to
       the contract requests — the same total the two doors showed, and the
       sum of the two tabs the door opens (requestsDoorCount). */
    intake: (typeof requestsDoorCount==='function')?requestsDoorCount():((typeof intakeCount==='function')?intakeCount():0),
    /* WHAT IS LATE, across the book — the same reading the worklist's own head
       prints, so the door and the page it opens cannot disagree. */
    obligations: (typeof obligationsDoorCount==='function')?obligationsDoorCount():0,
    /* WHAT WAITS ON THIS READER'S YES OR SIGNATURE — the rows the Approvals &
       signing page draws, so the door and the page cannot disagree. */
    approvals: (typeof approvalsDoorCount==='function')?approvalsDoorCount():0,
    /* WHAT COPILOT HAS READY FOR A PERSON TO LOOK AT — the page head's own
       number (agentsDoorCount), so the door and the page cannot disagree. */
    agents: (typeof agentsDoorCount==='function')?agentsDoorCount():0,
    /* obligationDue, not `.slice(0,10)`: slicing ten characters off "31 March
       2027" produces "31 March 2", which is not a date either — the count
       simply left out every obligation whose date a person had typed. */
    /* MY NOTES DUE FOR REVIEW (Young, 10 Oct 2026) — mineNotesDue, the one
       reading the ledger's own Due filter and the bell ask. */
    mynotes: (typeof mineNotesDue==='function')?mineNotesDue().length:0,
    /* the Calendar tab's number (Home's second tab since 11 Oct 2026): one
       reading, calendarDoorCount, which the tab also draws itself */
    calendar: (typeof window.calendarDoorCount==='function')?calendarDoorCount():0,
    migration: nc.migration,
    /* WHAT IS WAITING ON YOU, NOT HOW MANY NEGOTIATIONS THERE ARE. This door
       sits above every agreement, so a per-contract number on it would be
       counting the wrong book — and a count of running negotiations would say
       "3" to somebody who owes nothing on any of them. Same arithmetic as the
       round line, the Document tab's button and the workbench's own toolbar:
       one function, four surfaces, no way for them to disagree. */
    negotiations: nc.negotiations,
    templates: Object.keys(TEMPLATES).length + (window.customTemplates?customTemplates().length:0)
      + (window.tplLibCount?tplLibCount():0),
    };
    /* A NUMBER MATCHES WHAT YOU CAN DO (Round B): every count that says work waits is nought for who may not act;
       sizes (customers, templates) and their own notes stand */
    if(!countsAreMine()) DOOR_WORK_COUNTS.forEach(k=>{ _doorCounts[k]=0; });
  } finally { _doorBusy = false; }
  try{ Promise.resolve().then(doorCountsClear).catch(err => globalThis.hatiQuiet?.('app:doorCounts (1)', err)); }catch(_){ globalThis.hatiQuiet?.('app:doorCounts (2)', _); doorCountsClear(); }
  return _doorCounts;
}

function updateSidebarCounts(){
  const cs=state.contracts;
  const nc=navCounts();
  /* ONE NEEDS-YOU NUMBER WHEREVER IT IS SAID (user testing, 2 Dec 2026: "the Board page said 125, the side menu said 127"):
     work that lands after the Board was drawn (requests, approvals, Jambo's pieces) draws the Board again, the same beat
     every other count moves on (hbNdBoardCatchUp asks the one count, counterNeedsCount) */
  try{ if(typeof window.hbNdBoardCatchUp==='function'&&typeof counterNeedsCount==='function') window.hbNdBoardCatchUp(counterNeedsCount()); }catch(_){ globalThis.hatiQuiet?.('app:updateSidebarCounts (1)', _);}
  /* the book's size, still read by the earned doors below */
  const total=(state.serverStats&&state.serverStats.total!=null)?state.serverStats.total:cs.length;
  /* THE CONTRACTS COUNT WENT WITH ITS ITEM (the overnight work order, step 7):
     the fold keeps Negotiations and Parties; the place's own head says how
     many are live (regHeadFactsHtml) */
  const counts = doorCounts(nc);
  /* Tone of the count pill: teal = size of the portfolio, amber = items
     waiting on a person. A zero drops to neutral so an amber tag never cries
     wolf over an empty queue. */
  const NAV_COUNT_TONE={calendar:'amber',mynotes:'amber',migration:'amber',pipeline:'amber',negotiations:'amber',intake:'amber',obligations:'amber',approvals:'amber',agents:'amber'};
  document.querySelectorAll('[data-count]').forEach(el=>{
    const k=el.getAttribute('data-count');
    /* A DOOR'S PILL, NOT ANY ELEMENT THAT HAPPENS TO CARRY THE ATTRIBUTE
       (19 Oct 2026, found by the letter's history preview — lane C2): the
       negotiation history (#history-timeline) carries data-count="17" for its
       own rows, and this sweep wrote '' over it, emptying the history in the
       letter's preview and in its own window on the next repaint. A key that
       is no count of ours, outside the rail, is left alone. */
    if(!Object.prototype.hasOwnProperty.call(counts,k) && !(el.closest && el.closest('.nav-item, #sidebar, nav'))) return;
    const v=counts[k];
    /* A door that only counts WORK says nothing at zero (the Import door,
       7 Oct 2026): "0 need review" is not news, and a blank is the honest
       picture of an empty queue. */
    const quiet=el.hasAttribute('data-count-quiet-zero') && !Number(v);
    el.textContent=(v==null||v===''||quiet)?'':Number(v).toLocaleString(jxLocale());
    const tone=(Number(v)>0&&NAV_COUNT_TONE[k])||'';
    if(tone) el.setAttribute('data-tone',tone); else el.removeAttribute('data-tone');
  });
  /* THE FOLDED GROUP'S DOT: while Negotiations is tucked under Contracts, an
     amber dot on Contracts says a negotiation waits on the reader — the same
     count the door carries (owner, 10 Oct 2026) */
  document.querySelectorAll('[data-fold-dot]').forEach(dot=>{
    const sub=dot.closest('.nav-fold');
    /* the Contracts count is teal (a size), never work owed: only an amber
       count behind the fly-out lights the dot */
    const owed=!!(sub&&[...sub.querySelectorAll('.nav-sub [data-count]')].some(el=>el.getAttribute('data-tone')==='amber'&&el.closest('.nav-item')&&!el.closest('.nav-item').hidden));
    dot.hidden=!owed;
  });
  /* …and the Requests page's two tabs, on the same beat, off the same
     reading, so the door and the tabs it opens cannot disagree. */
  try{ if(typeof rqPaintKindCounts==='function') rqPaintKindCounts(); }catch(_){ globalThis.hatiQuiet?.('app:updateSidebarCounts (2)', _);}
  /* The bell's badge is refreshed on the same beat as the sidebar counts, and
     for the same reason: this runs on every view change and every save, which
     is exactly when the number can have moved. Nothing marks an alert as seen,
     so it goes down when the work does and never because somebody looked. */
  try{ updateAlertBadge(); }catch(e){ globalThis.hatiQuiet?.('app:updateSidebarCounts (3)', e);}
  /* The "AI Active" and "N Open" nav tags left with the sidebar doors they
     sat on (WO N1): a negotiation waiting on the reader is announced
     on the contract itself — the Negotiate tab's count — and on Home's
     needs-attention surfaces, which is where the reader actually is. */
  /* WO N5 — earned nav. An item below its threshold is hidden, not greyed:
     a control that exists but refuses teaches nothing. The current view
     always keeps its door (a restored session or the "Show everything"
     toggle flipping off must never leave the reader on a page whose nav
     item has vanished), and the "New" tag rides on Insights from the render
     where it is earned until its first visit. */
  /* A DOOR ONLY FOR PEOPLE WHO CAN USE IT: a viewer is not shown a door
     whose page would refuse them (Import contracts, 7 Oct 2026). */
  document.querySelectorAll('.nav-item[data-edit-only]').forEach(b=>{
    let may=true; try{ may=(typeof canEdit!=='function') || !!canEdit(); }catch(_){ globalThis.hatiQuiet?.('app:updateSidebarCounts (4)', _); may=true; }
    b.classList.toggle('hidden', !may);
  });
  if(typeof NAV_EARN_AT!=='undefined'){
    document.querySelectorAll('.nav-item[data-view]').forEach(b=>{
      const v=b.getAttribute('data-view');
      if(!(v in NAV_EARN_AT)) return;
      b.classList.toggle('hidden', !(navEarned(v,total) || state.view===v));
    });
    const nnew=document.getElementById('nav-intel-new');
    if(nnew){
      if(state.view==='intel') navMarkSeen('intel');
      nnew.hidden=!(Number(total||0)>=NAV_EARN_AT.intel && !navSeen('intel'));
    }
  }
  /* ---- SETTINGS IS EVERYONE'S (the Control Room, owner 16 Oct 2026: "a
     settings for the admin and a settings for the individual ... If you are
     not admin, this tab is invisible") ----
     Until then the door was hidden from anybody but an admin, because the page
     behind it was the admin's. It now opens on the reader's own settings (You)
     and draws the Company tab for an admin only, so the door is everyone's. The
     gate is still renderTeam's, and the wall the server's. */
  const teamNav=document.querySelector('.nav-item[data-view="team"]');
  if(teamNav) teamNav.classList.remove('hidden');
}

/* ============================================================ SHELL VIEW SWITCH */
const VIEW_LABEL = { dashboard:'Home', folder:'this value stream', intel:'Insights',
  calendar:'Calendar', reports:'Reports', register:'Contracts', migration:'Import contracts',
  pipeline:'Pipeline', advice:'Advice desk', intake:'Requests', obligations:'Obligations', approvals:'Approvals & signing', customers:'Parties', agents:"Jambo's work", jambo:"Jambo's agents", brain:'the Brain', templates:'Templates', playbook:'Playbook',
  team:'Team & settings', directory:'Directory', workspace:'the contract workspace',
  redline:'Negotiations', counter:'the counter' };

/* WHAT THE SCREEN SAYS WHEN A RENDER THROWS.

   A view is built from the whole portfolio, so one malformed record inside one
   contract can take the screen down for every other contract on it. That is not
   hypothetical — an expiry typed as "30 September 2026" made `toISOString()`
   throw out of renewalDecisionDate, out of renderDashboard, and Home and
   Calendar both went dead. And "dead" meant SILENT: the throw escaped before
   setActiveNav ran, so the nav button never highlighted and pressing it looked
   like a button that did nothing at all. Nothing on the screen, nothing in the
   toast, nothing to report.

   Two things follow, and the second matters more than the first. The render is
   caught, so the rest of setView runs and the shell arrives in a coherent state
   — the nav highlights, the sidebar counts update, the view is switched. And
   the failure is SAID: named view, the error, and the record if the error
   carries one. A screen that cannot draw itself must not pretend it was never
   asked to. */
function renderFailedHtml(view, e, cid){
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  return `<div style="max-width:640px;margin:var(--s-10) auto;border:1px solid var(--st-ruby-line);border-left:4px solid var(--st-ruby-dot);
      background:var(--st-ruby-bg);border-radius:var(--radius);padding:var(--s-4) 20px">
    <div style="font-size:var(--t-card);font-weight:var(--w-strong);color:var(--st-ruby-fg);margin-bottom:6px">${esc(VIEW_LABEL[view]||view)} could not be drawn</div>
    <div style="font-size:var(--t-body);line-height:1.6;color:var(--color-neutral-800)">
      Something in the portfolio stopped this screen from rendering${cid?` — the record involved is <b>${esc(cid)}</b>`:''}.
      Every other screen still works, and nothing has been changed or lost.
    </div>
    <div style="margin-top:10px;font-family:var(--font-mono);font-size:var(--t-label);color:var(--st-ruby-fg);word-break:break-word">${esc((e&&e.message)||String(e))}</div>
  </div>`;
}
/* markViewTransition, _lastRenderedView, _viewAnimTimer and the .no-view-anim
   class are GONE (WO-12, 24 Aug 2026). They existed only to stop the page's
   fade-and-slide replaying on a repaint, and the page no longer fades or
   slides — see the note beside .view-enter in index.html. A page change is
   instant now, which is what the design does and what the owner asked for. */
/* The views that watch a contract for the other side's answer. Read by setView
   below; pollWaitingOnThem (js/core.js) asks the same question of the same two
   and the pair must not drift. */
const POLL_ON_ARRIVAL = ['workspace','redline'];

/* ---- A FULL-WINDOW LAYER COMES DOWN WHEN THE PAGE CHANGES ----
   (owner-reported 26 Aug 2026, L-6: "I am on this page and i try to switch to
   another tab in the nav panel it keeps me in the same page which is a bug.")

   THE PRESS WAS NEVER DEAD — the result of it was hidden. Edit with Copilot is
   a layer laid over the page area, put up when it opens and taken down by its
   own three controls (Back, Escape, filing) and by nothing else. So a nav press
   drew the new page UNDERNEATH it and the reader saw nothing move, which is
   worse than a dead button: the app was on Home while the reader was still
   looking at a clause, and Back to the negotiation then returned them to a page
   the app had already left.

   IT IS ANSWERED HERE, ONCE, AND THAT IS THE WHOLE POINT. Five doors change the
   page — the sidebar, the command palette, an alert row, a deep link from an
   email, and the code's own setView calls — and a rule written at the sidebar is
   a rule the other four walk past. This is the one funnel they all go through.

   MEASURED FIRST: the clause editor is the ONLY full-window layer in the
   product. Every other overlay is a dialog on #modal-root or a slide-over
   (the alerts panel, the Copilot drawer, the clause panel, the round queue),
   and each of those already closes itself or sits inside the page it belongs
   to. If a second one is ever built, it joins this function rather than
   growing a rule of its own.

   ASKED, NEVER SILENT, WHERE SOMETHING WAS TYPED. clauseEditorDirty is the
   editor's own reading — the same one its Discard button is drawn from — so
   an untouched editor closes without a word and the guard cannot become the
   thing everybody clicks through. The confirm is async and setView is not, so
   the answer re-enters through this same door with `_leavingCe` set: one
   question per press, and no second guard on the way back in. */
let _leavingCe = false;
/* A FULL-PAGE SCREEN THAT WOULD STAY OVER THE NEXT PAGE (15 Nov 2026): Home's own (the Send screen, any page beside
   Home's panel) on a move off Home; any other full-page screen on any move to another page. */
function pageScreenStays(view){
  if(typeof document==='undefined') return false;
  if(view!=='dashboard' && document.querySelector(':is(#modal-root, #modal-under) .modal-in[data-sh-page], :is(#modal-root, #modal-under) .modal-in[data-dlg-home]')) return true;
  return !!document.querySelector(':is(#modal-root, #modal-under) .modal-in[data-dlg-page]:not([data-dlg-home]):not([data-sh-page])');
}
function viewLayersClosed(view){
  /* A REPAINT IS NOT A NAVIGATION, and this is the half of that rule that
     matters most here: a background answer landing repaints the page under the
     layer, and a reader mid-sentence must never be asked whether they meant to
     leave a page nobody asked to leave. Same view in, layer untouched. */
  if(state.view === view) return true;
  /* THE NEW AGREEMENT SHEET BELONGS TO HOME (owner, 26 Oct 2026, the second time asked: "The new agreement
     page is supposed to look like image 2 with the jambo panel but sometimes the image 1 appears"): the sheet
     stands beside Jambo's panel on Home; a move to any other page (the Guide's rows, a typed page name, ⌘K)
     left it standing over that page, full width, with no Jambo. Every page change now puts it away first
     through its own guarded close (naAskLeave asks while anything is typed), then goes on. */
  if(view!=='dashboard' && !_leavingCe && typeof window!=='undefined' && typeof window.naSheetUp==='function' && window.naSheetUp()
    && typeof window.closeModalGuarded==='function'){
    /* every layer: a pop-up over the sheet goes first, then the sheet (layers, 28 Nov 2026) */
    Promise.resolve(typeof window.closeModalAllGuarded==='function' ? window.closeModalAllGuarded() : window.closeModalGuarded()).then(ok=>{
      if(ok===false || window.naSheetUp()) return;
      _leavingCe = true;
      try{ setView(view); } finally { _leavingCe = false; }
    }).catch((err)=>{ globalThis.hatiQuiet?.('app:viewLayersClosed (1)', err);});
    return false;
  }
  /* …AND EVERY PAGE THAT STANDS BESIDE JAMBO ON HOME (owner, 15 Nov 2026: "I was on the email page then i clicked
     discover on jambo… the email is now above the discover page and the jambo has disappeared"): the Send screen
     (and any page opened beside Home's panel, data-dlg-home) belongs to Home as the sheet does; a move to another
     page puts it away first through its own guarded close, then goes on. */
  /* …AND EVERY OTHER FULL-PAGE SCREEN TOO (owner, 15 Nov 2026: "check if this issue is anywhere else in hati"):
     a page opened over Contracts, Requests, Import, Settings or any list (data-dlg-page) belongs to the page it was
     opened on; the bar's own doors already put it away (dkLeavePageThen), Jambo's doors, the strip and a typed
     page name did not, so it stood over the next page and its Jambo panel. One rule: pageScreenStays(view). */
  if(!_leavingCe && typeof window!=='undefined' && typeof window.closeModalFirst==='function' && pageScreenStays(view)){
    const r=window.closeModalFirst();
    if(r===false) return false;
    if(r!==true){
      Promise.resolve(r).then(ok=>{
        if(ok===false || pageScreenStays(view)) return;
        _leavingCe = true;
        try{ setView(view); } finally { _leavingCe = false; }
      }).catch((err)=>{ globalThis.hatiQuiet?.('app:viewLayersClosed (2)', err);});
      return false;
    }
  }
  /* A SETTINGS SHEET HOLDING EDITS (P-43, 22 Nov 2026): its Save writes them; leaving the page asks first, in the
     house's leave words, and an answered "leave" throws them away (stHoldLeaveThen, js/views/settings.js) */
  if(!_leavingCe && typeof window!=='undefined' && typeof window.stHoldDirty==='function' && window.stHoldDirty() && typeof window.stHoldLeaveThen==='function'){
    window.stHoldLeaveThen(()=>{ if(typeof window.stDrawerClose==='function') window.stDrawerClose();
      _leavingCe = true; try{ setView(view); } finally { _leavingCe = false; } });
    return false;
  }
  /* A SETTINGS DRAWER BELONGS TO SETTINGS: leaving Settings with one floating open (nothing held, or the question above
     already answered) puts it away, so it never stands over the next page's panel (28 Nov 2026, jambo-one-conversation
     5b: Settings' drawer, opened by a press there, stood over the side panel on the Brain page) */
  if(typeof state!=='undefined' && state && state.view==='team' && view!=='team' && typeof document!=='undefined'){
    const sd=document.getElementById('st-drawer');
    if(sd && sd.classList.contains('open') && !sd.classList.contains('is-docked') && typeof window.stDrawerClose==='function'){ try{ window.stDrawerClose(); }catch(_){ globalThis.hatiQuiet?.('app:viewLayersClosed (3)', _);} }
  }
  /* THE DESIGN STEP (js/views/designstep.js) paints over the page too, and its
     choices are lost on the way out — so it is asked the same way. */
  if(typeof window!=='undefined' && window.designStepOpen && designStepOpen()){
    if(_leavingCe || !(window.designStepDirty && designStepDirty()) || !window.confirmDialog){
      if(window.designStepClose) designStepClose();
    } else {
      confirmDialog({ title:i18t('ds_leave_title'), message:i18t('ds_leave_body'),
        confirmLabel:i18t('ds_leave_go'), cancelLabel:i18t('act_cancel'), danger:true })
        .then(ok=>{
          if(!ok) return;
          if(window.designStepClose) designStepClose();
          _leavingCe = true;
          try{ setView(view); } finally { _leavingCe = false; }
        }).catch((err)=>{ globalThis.hatiQuiet?.('app:viewLayersClosed (4)', err);});
      return false;
    }
  }
  /* TYPING ON THE PAPER IS A DRAFT TOO (no pen, click · type · save, Young
     9 Oct 2026): words typed straight into a clause on Negotiate and not yet
     saved are asked about on the way off the page, in the editor's own words,
     exactly as the clause editor's unfiled draft is. Nothing typed, no ask. */
  if(!_leavingCe && window.rlInlineDirty && rlInlineDirty() && window.confirmDialog){
    confirmDialog({ title:i18t('ce_leave_title'), message:i18t('ce_leave_body'),
      confirmLabel:i18t('ce_leave_go'), cancelLabel:i18t('na_leave_stay'), danger:true, leave:true })
      .then(ok=>{
        if(!ok) return;
        if(window.rlInlineEnd) rlInlineEnd(true);
        _leavingCe = true;
        try{ setView(view); } finally { _leavingCe = false; }
      }).catch((err)=>{ globalThis.hatiQuiet?.('app:viewLayersClosed (5)', err);});
    return false;
  }
  if(!(typeof window!=='undefined' && window.clauseEditorOpen && clauseEditorOpen())) return true;
  if(_leavingCe) return true;
  if(!(window.clauseEditorDirty && clauseEditorDirty())){
    if(window.rlCloseClauseEditor) rlCloseClauseEditor();
    return true;
  }
  if(!window.confirmDialog){ if(window.rlCloseClauseEditor) rlCloseClauseEditor(); return true; }
  /* THE SENTENCE IS THE EDITOR'S, NOT WRITTEN OUT AGAIN HERE (owner-reported
     1 Sep 2026: the warning named neither the clause nor the wording). Two
     surfaces raise this one guard — this one on the way off the page, the
     editor's own on the way to another clause — and a copy of the words here
     would be a second answer to one question. THE FALLBACK IS THE OLD
     SENTENCE, never nothing: a guard that says less because a name is
     unreachable is worse than the guard that prompted the report. */
  const ask = (window.clauseEditorLeaveAsk && clauseEditorLeaveAsk())
    || { title:i18t('ce_leave_title'), message:i18t('ce_leave_body') };
  confirmDialog({ title:ask.title, message:ask.message,
    confirmLabel:i18t('ce_leave_go'), cancelLabel:i18t('na_leave_stay'), danger:true, leave:true })
    .then(ok=>{
      if(!ok) return;
      if(window.rlCloseClauseEditor) rlCloseClauseEditor();
      _leavingCe = true;
      try{ setView(view); } finally { _leavingCe = false; }
    }).catch((err)=>{ globalThis.hatiQuiet?.('app:viewLayersClosed (6)', err);});
  return false;
}

/* ONE PAINT, GUARDED, AND IT SAYS SO WHEN IT FAILS. Each of the six calls that
   follow a view change is wrapped on its own: one failing panel must not cost
   the other five, and must never cost the record of where the reader is
   standing. A throw here used to be completely silent — no catch, no log, no
   toast — which is why an intermittent teleport on refresh had nothing
   anywhere to point at. It reaches the console at minimum; the reader is not
   toasted, because a panel that did not paint is not something they pressed. */
function viewPaint(what, fn){
  try{ fn(); }
  catch(e){ try{ console.error('[hati] '+what+' failed after a view change', e); }catch(_){ globalThis.hatiQuiet?.('app:viewPaint', _);} }
}
let _roomByName=null;   /* the contract whose room was opened BY NAME (openWorkspace's opts.room, step 8) */
function setView(view){
  /* a page left while Fill in stood: read once it has landed (pd2FillLeaveSoon) */
  if(typeof window.pd2FillLeaveSoon==='function') try{ window.pd2FillLeaveSoon(); }catch(_){ globalThis.hatiQuiet?.('app:setView (1)', _);}
  /* a figure's list on the Board goes with the page it lay over (hbSheetLetGo) */
  if(typeof window!=='undefined' && typeof window.hbSheetLetGo==='function') try{ window.hbSheetLetGo(); }catch(_){ globalThis.hatiQuiet?.('app:setView (2)', _); }
  /* a page asked for while signing in is still loading wins over the Counter's landing (Round 1) */
  if(typeof window!=='undefined' && window._cnSignedIn && view!=='counter') window._cnSignedIn=false;
  /* THE ADVICE BOARD IS GONE (owner's pick on the drawings, 17 Nov 2026: "6 The tab alone"): on a computer every door
     still asking for it lands on Requests' own Advice tab (iknTabSet); the phone keeps its own pages */
  if(view==='advice' && typeof window!=='undefined' && typeof window.newLookOn==='function' && window.newLookOn() && !(window.innerWidth && window.innerWidth<768) && typeof window.iknTabSet==='function'){
    window.iknTabSet('advice'); view='intake'; }
  /* THE HOME PAGE IS GONE (owner, 10 Nov 2026: "Home page should be removed / deleted"; it was the Counter, 17 Oct
     2026): an old link, a kept place or a door still asking for it lands on the Board, the page you sign in to */
  if(view==='counter'){ view='dashboard'; if(typeof window!=='undefined' && typeof window.hbS==='function'){ try{ window.hbS().face='board'; if(typeof window.hbSave==='function') window.hbSave(); }catch(_){ globalThis.hatiQuiet?.('app:setView (3)', _); } } }
  /* ONE CONTRACT'S OBLIGATIONS LAST THE VISIT (15 Oct 2026): only a contract's
     own door (obOpenOnPage) narrows the Obligations page; arriving any other
     way, or leaving, ends that narrowing (a repaint of the page, a language
     switch or a refresh keeps it) */
  if(typeof window!=='undefined' && typeof window.obwOneEnd==='function' && typeof state!=='undefined' && state && state.view!==view && (view==='obligations' || state.view==='obligations')) window.obwOneEnd();
  /* ---- COPILOT'S WORK IS ON THE BOARD NOW (Young, 7 Oct 2026) ----
     The page's own door is gone; any way in that still names it (a refresh
     restoring it, an old link, a test) lands on the Board with that agent's
     work open under Prepared by Copilot. */
  if(view==='agents' && typeof window!=='undefined' && typeof window.hbOpenAgent==='function'){
    window.hbOpenAgent(typeof window.agSelKey==='function'?window.agSelKey():null);
    return;
  }
  /* ---- INSIGHTS IS GONE (owner, 29 Oct 2026: "delete insights from HaTi itself") ----
     Its every door went; any way in that still names the page (a refresh restoring it, an old link, a
     saved place) lands on the Board, which carries the book's figures. Its counting stays: the Board,
     the Explorer and Jambo read the same panels. */
  if(view==='intel'){
    if(window.intel && intel.tab==='map' && typeof window.hbOpenExplorer==='function'){ hbOpenExplorer(); return; }
    view='dashboard';
  }
  /* The layer over the page area is asked about BEFORE anything is drawn — a
     page rendered behind a guard the reader then cancels is a navigation that
     half happened. */
  /* ---- THE CALENDAR IS HOME'S SECOND TAB (owner, 11 Oct 2026) ----
     Its menu row went, so every door that still names the page lands on
     Home's Calendar tab. The phone keeps its own desk-work door. */
  if(view==='calendar' && typeof window!=='undefined' && typeof window.hbOpenCalendar==='function'
    && !(typeof window.mPhone==='function' && window.mPhone())){
    window.hbOpenCalendar();
    return;
  }
  /* ---- THE NEGOTIATE PAGE FOLDED INTO HOME (the one-page Home plan, stage
     5; the owner's yes to decision 1) ---- a negotiation this view would put
     on its bench opens Jambo's Redlines face beside Home's paper instead,
     decided before anything is drawn (rlHomeTakesIt); the list stays here. */
  /* ---- THE CONTRACTS PAGE OPENS HOME (the overnight work order, step 7;
     owner's "Go", 14 Oct 2026) ---- every door that names it (the rail, a
     number pressed elsewhere through regShowOnly / regGoFiltered, a Delete, a
     refresh) lands on Home's Document face with no paper chosen — the
     Contracts place, drawn by the same builder (renderRegister on Home). The
     phone keeps its own Contracts screen. */
  if(view==='register' && typeof window!=='undefined' && typeof window.hbOpenContracts==='function'
    && !(typeof window.mPhone==='function' && window.mPhone())){
    /* a layer over the page (the clause editor, the builder) is asked first,
       as on any page change: Home's own face turning would slip past it */
    if(!viewLayersClosed(view)) return;
    window.hbOpenContracts();
    return;
  }
  if(view==='redline' && typeof window!=='undefined' && typeof window.rlHomeTakesIt==='function'
    && !(typeof window.mPhone==='function' && window.mPhone()) && window.rlHomeTakesIt()) return;
  /* ---- A CONTRACT JUST MADE OR UPLOADED LANDS ON HOME'S DOCUMENT, Jambo's
     panel on Fill in (the one-page Home plan, stage 2; owner, 14 Oct 2026):
     every creation site opens the room, so the room's door asks first —
     roomArrivesOnHome spends the site's own registration (roomOpenOnTerms). */
  if(view==='workspace' && typeof window!=='undefined' && typeof window.roomArrivesOnHome==='function'
    && state && state.activeId && window.roomArrivesOnHome(state.activeId)) return;
  /* ---- THE ROOM RETIRES (the overnight work order, step 8; owner's "Go",
     14 Oct 2026) ---- every door that opened the contract room — a list's
     row, the bell, an email link, ⌘K, a refresh standing on it — opens the
     contract's Lifeline strip on Home's Board instead (roomRetiredLand), so
     the room is never drawn on the way. The room is still drawn BY NAME
     (openWorkspace(id, { room:true }), the precedent the Negotiate page set
     at stage 5) and on the phone, which keeps its own contract screens. */
  if(view==='workspace' && typeof window!=='undefined' && typeof window.roomRetiredLand==='function'
    && state && state.activeId && _roomByName!==String(state.activeId) && window.roomRetiredLand(state.activeId)) return;
  if(!viewLayersClosed(view)) return;
  /* THE ROOM BY NAME IS FOR THE VISIT THAT NAMED IT: once the reader leaves
     it for any other page, a later door to the same contract (an email link,
     a bare setView) lands on its strip like every other door. */
  if(view!=='workspace'&&view!=='doc') _roomByName=null;
  /* ---- LEAVING THE ROOM LEAVES THE ROOM (idea 5, 4 Oct 2026) ----
     A beat that carried on after the reader went to Insights would keep
     telling a colleague somebody is reading a contract nobody has open. The
     room restarts it from applyWsTabs the moment it lands again, so this is
     safe on a repaint of the same view too — and it is the only place a page
     change is recorded, which is why it is here and not in six renderers. */
  if(typeof window!=='undefined' && window.presenceStop) try{ presenceStop(); }catch(_){}
  /* Focus mode belongs to the negotiation bench. Leaving it must give the
     navigation back — a reader who exits in focus mode and lands on the
     register would otherwise find the sidebar and the top strip missing. */
  if(view!=='redline'&&typeof document!=='undefined'&&document.body&&document.body.classList)
    document.body.classList.remove('rl-focused');
  /* ---- A REPAINT IS NOT A NAVIGATION ----
     Arriving on a DIFFERENT view starts the reader at the top; re-entering
     the SAME view (a delete, a background response landing, a save that
     re-renders) must leave them exactly where they were. The scroll is
     captured before the rebuild — a shorter intermediate paint clamps
     scrollTop to 0 — and put back after it. */
  const _sameView = state.view === view;
  const _sc = document.getElementById('content-scroll');
  const _keepTop = _sameView && _sc ? _sc.scrollTop : 0;
  /* ---- AND THE LISTS INSIDE THE PAGE KEEP THEIR PLACE TOO (owner, 13 Nov 2026, the flash survey) ----
     The page's outer scroll was put back; the scrollers INSIDE it (a list's own body, the panel beside it) were
     not, so choosing the page you are already on, or any act that redraws it, threw a long list to its top —
     measured on Approvals, Obligations, Our paper, the Pulse board and Jambo's house. Every scroller that carries
     an id (the standing rule: a scroller carries an id) is read before the redraw and put back after it, the way
     keepScroll does for a page's own repaint. A different page starts at the top, as it always has. */
  const _keepIn = [];
  if(_sameView){ try{ const _h=document.getElementById('content');
    if(_h&&_h.querySelectorAll) _h.querySelectorAll('[id]').forEach(el=>{ if(el.scrollTop) _keepIn.push([el.id, el.scrollTop]); }); }catch(_){ globalThis.hatiQuiet?.('app:setView (4)', _); } }
  // remember where the workspace was opened from, so its Back button returns
  // there (register, a folder, the queue, …) instead of always the folder view
  if(view==='workspace' && state.view && state.view!=='workspace') state.wsReturn={view:state.view, folderId:state.folderId};
  // focus mode is a posture, not a setting: arriving at the Redline tab from
  // any other view always lands on the full screen with its exits visible
  if(view==='redline' && state.view!=='redline' && window.rlResetFocus) rlResetFocus();
  /* The contract room shows state.activeId; a notes drawer open on another
     contract closes before the page is drawn (see notesPanelFollow). The
     negotiate page asks the same from rlCardForgetPins, where it learns which
     contract it is showing. */
  if(view==='workspace'||view==='doc') notesPanelFollow(state.activeId);
  /* ARRIVING IN THE ROOM FROM ANOTHER PAGE IS A LANDING: the Document tab's
     side panel opens on Form & links again, not on whatever the clauses
     drawer was left at (Young picked "Drawer", 5 Oct 2026). */
  if((view==='workspace'||view==='doc')&&state.view!==view&&typeof window!=='undefined'&&window.docThreadLanding)
    try{ docThreadLanding(); }catch(_){ globalThis.hatiQuiet?.('app:setView (5)', _);}
  /* A SIDE PANEL IS ABOUT THE PAGE IT WAS OPENED FROM (26 Sep 2026, the
     overnight clean-up): the brief, the memo and the check panels open beside
     one contract and sat on over the next page — one contract's brief over the
     Contracts list, or over another contract (measured). A navigation to a
     different page takes it down; a repaint of the same page does not. */
  { const sp=document.getElementById('side-panel');
    if(sp && typeof closeModal==='function' && (!_sameView
      || ((view==='workspace'||view==='doc') && sp.dataset.cid && String(sp.dataset.cid)!==String(state.activeId)))){ try{ closeModal(); }catch(_){ globalThis.hatiQuiet?.('app:setView (6)', _);} } }
  state.view=view;
  /* the bar names the page before the page is drawn (the SAP way, 18 Oct 2026; was the desk tabs' row) */
  if(window.deskBarPaint) try{ deskBarPaint(); }catch(_){ globalThis.hatiQuiet?.('app:setView (7)', _);}
  try{
    if(view==='dashboard') renderDashboard();
    else if(view==='folder') renderFolder();
    else if(view==='intel') renderIntel();
    else if(view==='calendar') renderCalendar();
    else if(view==='mynotes') renderMyNotes();
    else if(view==='notebook') renderNotebook();
    else if(view==='reads') renderReads();
    else if(view==='handbook') renderHandbook();
    else if(view==='flowmap') renderFlowMap();
    else if(view==='reports') renderReports();
    else if(view==='register') renderRegister();
    else if(view==='migration') renderMigration();
    else if(view==='pipeline') renderPipeline();
    else if(view==='advice') renderAdviceDesk();
    else if(view==='obligations') renderObligationsList();
    else if(view==='approvals') renderApprovalsPage();
    else if(view==='customers') renderCustomers();
    else if(view==='brain') renderBrainPage();
    else if(view==='agents') renderAgentsPage();
    else if(view==='jambo') renderJamboHouse();
    else if(view==='intake') renderIntake();
    else if(view==='templates') renderTemplatesPage();
    else if(view==='playbook') renderStandardsPage();
    /* ON THE PHONE THE SETTINGS PAGE IS NOT BUILT BEHIND THE SCENES (the
       owner's list, 27 Sep 2026): the phone draws its own screens, and the
       desktop's four tabs and every drawer were being built underneath where
       nobody could see them. Widening the window repaints this view (mSync →
       setView), so the page is built the moment it can be seen. */
    else if(view==='team'){ if(!(window.mPhone && window.mAppActive && mPhone() && mAppActive())) renderTeam(); }
    else if(view==='directory') renderDirectory();
    else if(view==='redline') renderRedline();
    else if(view==='workspace'||view==='doc') renderWorkspace();
    /* ---- A NAME THIS PRODUCT HAS NO PAGE FOR SAYS SO (10 Sep 2026) ----
       This was `else renderWorkspace()` — a catch-all, so ANY view name that is
       not one of the sixteen above silently opened THE CONTRACT WORKSPACE
       rather than failing. It was not hypothetical: `templatelib` sat in
       startApp's restore allowlist and in no branch here, so a browser holding
       that stored view came back into a contract with nothing saying why.
       Thrown into the catch below rather than handled here, so an unknown view
       gets the same visible failure page and the same toast every other broken
       render gets — silently opening something else is the fault being fixed. */
    else throw new Error('there is no page called "'+view+'" in this product');
  }catch(e){
    /* The id, when the record can be named. An error raised deep in a helper
       does not know which contract it was reading, so nothing is invented: the
       id travels only when the thrower attached one, or when the view is about
       a single contract and there is therefore no doubt which. */
    const cid=(e&&e.contractId)||((view==='workspace'||view==='doc')?state.activeId:null);
    try{ console.error('[hati] '+view+' failed to render', e); }catch(_){ globalThis.hatiQuiet?.('app:setView (8)', _);}
    try{
      const host=document.getElementById('content');
      if(host) host.innerHTML=renderFailedHtml(view, e, cid);
    }catch(_){ globalThis.hatiQuiet?.('app:setView (9)', _);}
    if(window.toast) toast(`${VIEW_LABEL[view]||view} could not be drawn${cid?` — check ${cid}`:''}: ${(e&&e.message)||e}`,'err');
  }
  /* A PAGE THAT SENT THE READER ON while drawing (Insights' map → Home's
     Explorer, hbOpenExplorer) did it through setView, which recorded and
     painted the page actually drawn. Going on here would paint this call's
     page head over it: "Insights", 40px above Home's map. */
  if(state.view!==view) return;
  /* ---- WHERE THE READER IS STANDING IS RECORDED BEFORE THE PANELS ARE
     PAINTED, AND EACH PAINT IS GUARDED ON ITS OWN (owner-reported 10 Sep 2026:
     "sometimes when i am on one page and i refresh, the page refreshes and
     lands me on a different page in which i was not on previously") ----

     THE "SOMETIMES" IS THE WHOLE DIAGNOSIS. The RENDER above is wrapped in
     try/catch, deliberately, with a visible failure page and a toast. The six
     paints below were not — and the write to LS.ui came AFTER all six. So one
     throw in any of them exited setView early and THE PAGE JUST NAVIGATED TO
     WAS NEVER RECORDED: the store still held the page before it, and the next
     refresh landed there. It is DATA-DEPENDENT, which is why it is
     intermittent: renderContextPanel runs buildAlerts, which reads every
     contract in the book, and updateSidebarCounts reads negoNeedsYouIds across
     it. One record in an unexpected shape and the throw happens on some
     navigations and not others — silently, because nothing after the render
     reported a failure to anybody.

     TWO CHANGES, AND THE FIRST IS THE ONE THAT FIXES IT. Where the reader is
     standing is a fact about the NAVIGATION rather than about whether every
     panel drew, so it is recorded first and unconditionally — including when
     the render itself failed, because that reader is looking at a page that
     says so and can navigate away, where being moved somewhere else without
     explanation is the report. And each paint is guarded ON ITS OWN: a single
     try around all six would let one throw skip the other five.

     ONE STORE, THE ONE THAT ALREADY EXISTS. No second key and no second
     reading — two places remembering where somebody was is how they disagree.
     PER BROWSER, NEVER PER ACCOUNT: this never travels to the server. */
  try{
    if(getOrg()&&!API_MODE()) persist();
    else if(getOrg()) lsSet(LS.ui,{ view:state.view, activeId:state.activeId, folderId:state.folderId, place:uiPlaceKept() });
  }catch(e){ try{ console.error('[hati] could not record where you are', e); }catch(_){ globalThis.hatiQuiet?.('app:setView (10)', _);} }
  /* A FAILING PAINT MUST NOT BE SILENT — six unguarded calls that could take a
     navigation down without a word is the fault underneath the fault. */
  /* Home's Contracts place lights the rail's Contracts, as the drawing does (step 7) */
  viewPaint('setActiveNav', ()=>setActiveNav(view==='dashboard'&&window.regPlaceUp&&regPlaceUp()?'register':view));
  viewPaint('updateCommandBar', ()=>updateCommandBar(view));
  viewPaint('updateSidebarCounts', ()=>updateSidebarCounts());
  viewPaint('applyPanelLayout', ()=>applyPanelLayout());
  /* a closed side panel is drawn when it is opened (openPanel, openNotesPanel), not on every page move (the glitch audit, 24 Oct 2026) */
  viewPaint('renderContextPanel', ()=>{ if(state.panelOpen) renderContextPanel(); });
  /* the page just drawn is a tab on the desk (Round 2, 17 Oct 2026) */
  viewPaint('deskTabsSync', ()=>{ if(window.deskTabsSync) deskTabsSync(); });
  /* Opening a contract that is out with the other side is the moment to start
     watching closely, and leaving it is the moment to stop. */
  if(window.schedulePolling) schedulePolling();
  /* ---- CATCHING UP ON ARRIVAL, AND THE PAGE THAT NEVER DID ----
     (owner-reported 23 Aug 2026, on MK-349, and reproduced end to end: the
     counterparty accepted an ask and sent one of their own, both reached the
     server, and the owner sat on the negotiation page watching a screen that
     did not move.)

     This read `view==='workspace'` — written when Negotiate was a TAB on the
     contract workspace. It became its own view on 12 Aug 2026 and this line
     was never told, so the ONE page in the product built for watching a live
     round was the only page that never asked whether anything had arrived.
     Measured: opening it fired no catch-up, RE-opening it fired none either,
     and the reader waited on the slow beat with nothing to press.

     A LIST, NOT AN `if`, for the reason PAGE_HEAD_INLINE_SUB is one: the next
     page that watches a contract joins the list rather than growing a second
     branch here. pollWaitingOnThem carries the same pair and the two must
     agree — a page that catches up on arrival and is then not counted as
     watching is half a fix.

     EVERY ENTRY COUNTS, which is how the workspace has always behaved and is
     the behaviour being extended rather than a new one. A first draft keyed
     this on the view AND the contract so a repaint would not poll — and it was
     measured doing the wrong thing: re-opening the SAME negotiation, which is
     exactly what a reader does when the page looks stale, was read as a
     repaint and asked for nothing. Pressing a door is a deliberate "show me
     this" and must always catch up.

     THE GUARD IS pollNow's OWN FOUR-SECOND THROTTLE, which is what has
     protected the workspace since this line was written. It matters here
     because applyResponse re-enters setView on a background landing: without
     the throttle that would poll from inside the poll. With it the re-entrant
     call returns on its first line. */
  if(POLL_ON_ARRIVAL.includes(view) && window.pollNow) Promise.resolve(pollNow('opened '+view)).catch(err => globalThis.hatiQuiet?.('app:setView (11)', err));
  const sc=document.getElementById('content-scroll');
  if(sc){
    if(_sameView){ sc.scrollTop=_keepTop;
      const _putIn=()=>{ for(const [id,top] of _keepIn){ const el=document.getElementById(id); if(el) el.scrollTop=top; } };
      _putIn();
      // guarded: the cut-down node stage has no requestAnimationFrame
      if(typeof requestAnimationFrame==='function') requestAnimationFrame(()=>{ sc.scrollTop=_keepTop; _putIn(); }); }
    else sc.scrollTo({top:0});
  }
  /* Jambo's side panel steps aside where Jambo is already on the page (ai.js aiSideSync) */
  if(typeof window!=='undefined' && typeof window.aiSideSync==='function') try{ window.aiSideSync(); }catch(_){ globalThis.hatiQuiet?.('app:setView (12)', _);}
}
/* Repaint a same-view surface without losing the reader's place. For callers
   that repaint DIRECTLY (renderRegister after a delete, a filter or a pager
   inside a page) rather than through setView — the rebuild's shorter
   intermediate paint clamps scrollTop to 0, and this puts it back once the new
   frame has its height.

   THE RULE, AND IT IS AN OLD ONE APPLIED ONE LEVEL DOWN (owner-asked 28 Aug
   2026, "make a rule … and in any other area where this is an issue"): a press
   that NAVIGATES may land the reader at the top; a press that FILTERS, PAGES,
   SORTS or TOGGLES may not move their place. setView has enforced exactly that
   between views since it was written — "re-entering the SAME view must leave
   them exactly where they were" — and every in-page repaint is the same case.

   IT REMEMBERS THE INNER SCROLLERS TOO, AND THAT IS THE HALF THAT MATTERS.
   The shell's #content-scroll is NOT what scrolls on half the product: every
   view on VIEW_OWNS_HEIGHT builds its own scroller inside #content (Insights
   is #ig-frame / #ig-friction / #ig-oblig), so a helper reading the shell
   alone measures 0, restores 0, and silently does nothing on the very pages
   that need it. Keyed BY ID, because the caller is about to replace the
   markup wholesale and the element the position was read off will not survive
   it — the id is what does.

   A SCROLLER WITH NO ID DELIBERATELY STARTS AT ITS TOP, and that is the answer
   to "what about the list inside the page". The findings list (.pf-find-scroll)
   is a fresh set of rows after any of these presses, so its own top is where it
   belongs; it falls out of keying on ids rather than needing a rule of its own.

   TWO FRAMES, and the second is not belt-and-braces: the intermediate paint is
   shorter than the final one, so a single assignment is clamped by a height
   that has not arrived yet. Never hand-roll this. */
function keepScroll(fn){
  const sc=document.getElementById('content-scroll');
  const host=document.getElementById('content');
  const tops=[];
  if(sc && sc.scrollTop) tops.push(['content-scroll',sc.scrollTop]);
  if(host && host.querySelectorAll) host.querySelectorAll('[id]').forEach(el=>{
    if(el.scrollTop) tops.push([el.id,el.scrollTop]);
  });
  fn();
  if(!tops.length) return;
  const put=()=>tops.forEach(([id,top])=>{ const el=document.getElementById(id); if(el) el.scrollTop=top; });
  put();
  if(typeof requestAnimationFrame==='function') requestAnimationFrame(put);
}
/* ---------- A REFRESH LANDS AT THE SAME SPOT (Young, 28 Sep 2026) ----------
   "If you are on a specific page and you refresh the page, you should land at
   the same exact spot you were in when you refreshed or reloaded the page."
   The page itself was already kept (setView records it first). MEASURED at
   5448c132 on eight pages: every one came back on the right page and lost
   the rest — the tab inside it (room, Insights, Settings, Templates), the
   list's filters, the Explorer's picture, and where the reader had scrolled.

   ONE STORE: the place rides in LS.ui beside the page (`place`), per browser,
   never per account, never to the server. Each page says what it keeps
   through a pair it owns (PLACE_PARTS: a reader, and a writer run BEFORE the
   first paint so nothing is drawn twice). The scroll is every scroller under
   #content that carries an id, plus the shell's own — keepScroll's sweep.
   Written when the page is left or hidden and a moment after a scroll, so a
   crash still leaves a recent place. Put back only on the SAME page (and the
   same contract), and the scroll is re-asserted for a bounded while because
   a page fills in after its first paint (a contract's full record, the
   paper's pages) — until the reader touches anything, which always wins. */
const PLACE_PARTS={
  register:['regPlace','regPlacePut'],
  workspace:['roomPlace','roomPlacePut'], doc:['roomPlace','roomPlacePut'],
  intel:['intelPlace','intelPlacePut'],
  dashboard:['hbPlace','hbPlacePut'],
  team:['settingsPlace','settingsPlacePut'],
  templates:['tplPlace','tplPlacePut'],
  /* Our standards keeps its list, its filters and the box's words (Part 8, the Legora head) */
  playbook:['sdPlace','sdPlacePut'],
  calendar:['calPlace','calPlacePut'],
  obligations:['obwPlace','obwPlacePut'],
  redline:['rlPlace','rlPlacePut'],
  customers:['cuPlace','cuPlacePut'],
  /* the Directory keeps its tab, find box and filters (13 Oct 2026) */
  directory:['dirPlace','dirPlacePut'],
  /* the Brain keeps only its Stack view's trip and stop (10 Oct 2026); its other views land as before */
  brain:['brPlace','brPlacePut'],
  /* Jambo's agents keeps its tab, period, look and speed (12 Oct 2026) */
  jambo:['jhPlace','jhPlacePut'],
  /* Requests keeps its tab, band boxes and chosen row; My notes its tab,
     boxes and chosen note (round 20 as drawn, 19 Oct 2026) */
  intake:['ikPlace','ikPlacePut'],
  mynotes:['mnPlace','mnPlacePut'],
  notebook:['nbPlace','nbPlacePut'],
  /* Reads keeps its tab, box and chosen row (The thread, 28 Oct 2026) */
  reads:['rdPlace','rdPlacePut'],
  /* the Handbook keeps its part and chapter (26 Oct 2026) */
  handbook:['hbkPlace','hbkPlacePut'],
  /* the flow map keeps the place chosen (31 Oct 2026) */
  flowmap:['fmPlace','fmPlacePut'],
  /* Import keeps its figure door, Show all, the chosen file and the check view (round 22, 18 Oct 2026) */
  migration:['migPlace','migPlacePut'],
  /* Approvals & signing keeps its tab, filters, words and sort (Part 8, 21 Oct 2026) */
  approvals:['apPlace','apPlacePut'],
};
const PLACE_ONE_CONTRACT=['workspace','doc','redline'];
const PLACE_BACK_MS=6000, PLACE_BACK_EVERY=120, PLACE_SAVE_WAIT=250;
function placeNow(){
  const view=state.view; if(!view) return null;
  const p={ view, id:PLACE_ONE_CONTRACT.includes(view)?(state.activeId||null):null, scroll:{} };
  const part=PLACE_PARTS[view], get=part&&window[part[0]];
  if(typeof get==='function'){ try{ p.part=get(); }catch(_){ globalThis.hatiQuiet?.('app:placeNow', _); p.part=null; } }
  const sc=document.getElementById('content-scroll');
  if(sc&&sc.scrollTop) p.scroll['content-scroll']=Math.round(sc.scrollTop);
  const host=document.getElementById('content');
  if(host&&host.querySelectorAll) host.querySelectorAll('[id]').forEach(el=>{ if(el.scrollTop) p.scroll[el.id]=Math.round(el.scrollTop); });
  return p;
}
function placeSave(){
  try{
    if(!getOrg()) return;
    const now=placeNow();
    /* While a place is still being put back, its scroll is the truth — the
       scrollers may not have filled in yet — and everything else is read now,
       so a tab changed straight after a reload is still kept. */
    if(now&&_placeBack&&_placeBack.view===now.view) now.scroll={ ...now.scroll, ..._placeBack.scroll };
    const u=lsGet(LS.ui)||{};
    lsSet(LS.ui,{ ...u, place:now });
  }catch(_){ globalThis.hatiQuiet?.('app:placeSave', _);}
}
/* The same page, and on a contract's pages the same contract — anything else
   is somebody else's place and is ignored. */
function placeFor(p){
  if(!p||p.view!==state.view) return false;
  return !PLACE_ONE_CONTRACT.includes(p.view)||String(p.id||'')===String(state.activeId||'');
}
function placeResume(){
  const p=uiPlaceKept();
  if(!placeFor(p)) return null;
  const part=PLACE_PARTS[p.view], put=part&&window[part[1]];
  if(typeof put==='function'&&p.part!=null){ try{ put(p.part); }catch(e){ try{ console.error('[hati] could not put back your place', e); }catch(_){ globalThis.hatiQuiet?.('app:placeResume', _);} } }
  return p;
}
let _placeBack=null;
/* a refresh is putting the reader's place back (the read on the paper waits for it; #762) */
function placeBackOn(){ return !!_placeBack; }
function placeScrollBack(p){
  const want=Object.entries((p&&p.scroll)||{}); if(!want.length) return;
  const t0=Date.now(); let stop=false;
  const touched=()=>{ stop=true; };
  const ev=['wheel','touchstart','pointerdown','keydown'];
  ev.forEach(k=>window.addEventListener(k,touched,{ capture:true, once:true, passive:true }));
  _placeBack=p;
  const put=()=>{
    if(!stop&&state.view===p.view&&Date.now()-t0<PLACE_BACK_MS){
      want.forEach(([id,top])=>{ const el=document.getElementById(id); if(el&&Math.abs(el.scrollTop-top)>1) el.scrollTop=top; });
      setTimeout(put,PLACE_BACK_EVERY); return;
    }
    _placeBack=null; ev.forEach(k=>window.removeEventListener(k,touched,{ capture:true }));
  };
  put();
}
/* Written when the page is left or hidden, and a moment after a scroll. */
if(typeof window!=='undefined'&&!window._placeWired&&typeof window.addEventListener==='function'&&typeof document!=='undefined'&&typeof document.addEventListener==='function'){
  window._placeWired=true;
  window.addEventListener('pagehide',placeSave);
  window.addEventListener('beforeunload',placeSave);
  /* Closing the tab or reloading with words typed on the paper and not saved:
     the browser's own question, the only one a closing tab may ask. */
  window.addEventListener('beforeunload',e=>{ try{ if(window.rlInlineDirty && rlInlineDirty()){ e.preventDefault(); e.returnValue=''; } }catch(_){ globalThis.hatiQuiet?.('app:load (1)', _);} });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) placeSave(); });
  let _placeT=0;
  document.addEventListener('scroll',()=>{ clearTimeout(_placeT); _placeT=setTimeout(placeSave,PLACE_SAVE_WAIT); },{ capture:true, passive:true });
}
/* ---------- HOW MANY ROWS FIT ON THE READER'S OWN SCREEN ----------
   (owner-reported 29 Aug 2026, off three screenshots: "pages are still not
   using full monitor". The WIDTH was fixed the day before — every page measures
   max-width:none now — and what was left is that a page showed the same small
   slice on a 2000px-tall monitor as on a laptop: 9 templates of 47, 4 decisions
   of 36, and the rest of the screen empty. Owner-ruled the same day: fill the
   height.)

   ONE READING, SO NO TWO LISTS CAN DRIFT. Every list that tops up to the window
   asks this and nothing works it out for itself.

   IT IS ASKED AFTER THE PAINT, WHICH IS THE ONLY TIME IT CAN BE ANSWERED —
   the space left below a list depends on what was drawn above it, and that is
   not known while the markup is being built. Same shape as rlFitTabRow,
   ktFitSplit and regFitBandOffset, which all measure and write back.

   A ZERO IS NOT AN ANSWER. A hidden pane, a page mid-transition and a stage
   that never laid anything out all measure 0, and topping a list up to zero
   rows would empty a screen that was working. Where the measurement is not
   trustworthy the caller's own floor stands, which is what shipped before this
   existed — so the worst this can do is leave a page exactly as it was.  */
function rowsThatFit(el, rowH, min, max){
  const floor = Math.max(1, min|0);
  const ceil = Math.max(floor, max|0 || floor);
  if(!el || typeof el.getBoundingClientRect!=='function') return floor;
  const top = el.getBoundingClientRect().top;
  /* The bottom of whatever is really scrolling: the page's own scroller where
     the view owns its height, else the window. */
  const host = el.closest && el.closest('#content-scroll, [id^="ig-"], .cal-page');
  const bottom = host ? host.getBoundingClientRect().bottom
    : (typeof innerHeight==='number' ? innerHeight : 0);
  const room = bottom - top;
  if(!(room > 0) || !(rowH > 0)) return floor;
  return Math.max(floor, Math.min(ceil, Math.floor(room / rowH)));
}
function openFolder(fid){
  if(typeof canAccessFolder==='function' && !canAccessFolder(fid)){ toast(i18t('ap_no_stream_access'),'err'); setView('register'); return; }
  state.folderId=fid; state.folderQuery=''; state.folderShown=50; setView('folder');
}
/* THE ROOM BY NAME (step 8): a door opens the contract's strip on the Board
   (setView asks roomRetiredLand); `opts.room` draws the room itself, for the
   checks that test its insides. Remembered for the contract it named
   (_roomByName, declared above setView), so the room's own repaints
   (setView('workspace') again) stay in the room. */
function openWorkspace(id, opts){ if(typeof codeNameStop==='function'&&codeNameStop(getContract(id))) return; if(typeof window.pbCheckOnOpen==='function') try{ window.pbCheckOnOpen(id); }catch(_){ globalThis.hatiQuiet?.('app:openWorkspace', _);} _roomByName=(opts&&opts.room)?String(id):null; state.activeId=id; state.selId=id; setView('workspace'); }
/* Create a draft from a built-in template WITHOUT the guided fill — every field
   left blank for the user to complete in the document. No interface path calls
   this any more: both routes into a built-in template (the Templates page and
   the + New contract menu) go through openWizard(), so the questions whose
   answers become the contract's data get asked exactly once, the same way, in
   both places. Kept because it is window-exported and produces a valid draft. */
/* `opts.quiet` — MINT IT, DO NOT MOVE ANYBODY (21 Sep 2026, the process
   review's third item). The intake lanes press this function, and a rule that
   fires without a human must not then take the human somewhere: on a timer it
   would yank a reader off whatever they were doing and onto a fresh draft,
   once per request cleared. Quiet skips the toast and the navigation and
   RETURNS the contract, so the caller does not have to read state.activeId
   back to find out what it just made. Every other door is byte-identical. */
function createFromTemplate(tid, opts){
  const quiet = !!(opts && opts.quiet);
  if(!canEdit()){ if(!quiet){ if(typeof draftWallToast==='function') draftWallToast(); else toast(i18t('ap_viewers_no_create'),'err'); } return null; }
  const t=TEMPLATES[tid], u=currentUser();
  const c={ id:nextId(), name:t.name,   /* no "(Draft)": see createFromTemplate (the owner's list, 27 Sep 2026) */ counterparty:'', value:0, status:'Draft',
    template:tid, folder:t.folder,
    lastAction:todayStr(),
    hash:null, signedAt:null, signatory:u?.name||'Authorized signatory',
    compliance:{iprs:false,pki:false},
    comments:[{author:'System',role:'Automation',side:'internal',text:`New ${t.kind} generated from Template ${tid} and filed under ${FOLDERS[t.folder].name}. Fill the highlighted fields to begin.`,ts:fmtDT(nowISO())}],
    fields:{}, scan:null, expiry:null, valueType:t.valueType,
    audit:[{at:nowISO(),user:u?.name||'System',action:'Created',detail:`Generated from Template ${tid} (${t.kind})`}],
    signatures:[] };
  c._loaded=true; c._light=false; c._v=0;
  if(window.contractOwnerStamp) contractOwnerStamp(c);
  state.contracts.unshift(c);
  /* A NEW DRAFT OPENS ON KEY TERMS, not on its document — see
     wsTabDefaults. Registered at every creation site because there is no
     single funnel for creating a contract. */
  if(window.roomOpenOnTerms) roomOpenOnTerms(c.id);
  /* AND COPILOT READS IT (Young ruled 17 Sep 2026) — registered at every
     creation site beside roomOpenOnTerms, because there is no single funnel
     for creating a contract. See contractArrived. */
  if(!quiet){ state.activeId=c.id; state.selId=c.id; }
  /* SAVED FIRST, THEN READ (26 Sep 2026, the overnight clean-up): the
     reading's first step is flushSaves(), which can only save what persist()
     has queued — called after contractArrived, the queue was still empty, the
     brief reached the server before the contract did, and every draft made
     here was stamped "No brief — Contract not found" (never retried). */
  persist(c);
  if(window.contractArrived) contractArrived(c);
  if(!quiet){
    toast(`New ${t.kind} created and filed in ${FOLDERS[t.folder].name}`);
    setView('workspace');
  }
  return c;
}

/* ============================================================ NEW-CONTRACT MENU (command bar) */
function renderNewMenu(){
  const menu=document.getElementById('new-menu'); if(!menu) return;
  const item=(ic,bg,fg,title,sub,attrs='')=>`
    <button ${attrs} class="new-menu-item" style="width:100%;display:flex;align-items:center;gap:10px;border:0;background:none;cursor:pointer;padding:var(--s-2);border-radius:var(--radius);text-align:left;color:inherit;" onmouseover="this.style.background='rgb(var(--color-accent-600-rgb)/.09)'" onmouseout="this.style.background='none'">
      <span style="width:30px;height:30px;flex:none;display:grid;place-items:center;border-radius:var(--radius);background:${bg};color:${fg};">${icon(ic,'w-[15px] h-[15px]')}</span>
      <span style="min-width:0;"><span style="display:block;font-size:var(--t-meta);font-weight:var(--w-strong);">${title}</span><span style="display:block;font-size:var(--t-label);color:var(--color-neutral-600);">${sub}</span></span>
    </button>`;
  /* WO N1: the three ways a contract gets INTO HaTi, in one menu, named for
     what they do. "Import many at once" reaches the same bulk-import page the
     sidebar's own "Import contracts" door does — deliberately two doors, since
     this menu is where you go to START one and the sidebar is where you go to
     RESUME one.

     ---- AND THE TEMPLATE LIST UNDER THEM IS GONE (Young, 09 Aug 2026) ----
     This menu used to print every company standard, every saved template and
     every built-in paper underneath those three, one row each. On a workspace
     with a real library that is a long scrolling column of contract names
     sitting under a heading that asks how a contract gets in here — and every
     one of those rows is the FIRST door, "Draft from a template", opened one
     level down. The owner's words: they already sit under the draft-from-
     template option.

     So the menu answers its own question and stops: three ways in. The picker
     behind the first one is where you choose which paper, and it carries all
     three groups (see openWizard, which gained the saved-templates group in the
     same change) so nothing lost its route.

     THE HANDLERS BELOW STAY. data-new / data-newlib / data-newtpl cost nothing
     when no row carries them, and they are what a future menu row would need.

     ---- AND A FOURTH ROW: DESCRIBE WHAT YOU NEED (owner-asked, W-1) ----
     "I need this to be an option and not the default when you click on draft
     template." So the first row is untouched and behaves exactly as it did —
     somebody who knows which template they want never meets this — and the new
     row is a SHORTCUT TO THE SAME PICKER: type a sentence, Copilot names the
     paper this workspace already holds that fits, and the ordinary fill screen
     opens pre-filled. It mints nothing of its own (js/draft.js).

     Drawn whether or not Copilot is connected, deliberately: the screen behind
     it says which, and offers the ordinary picker. A row that disappears when a
     key is missing teaches nobody why.

     ENGLISH, LIKE ITS THREE SIBLINGS. Every row in this menu is hardcoded
     English; a fourth in the reader's own language would be the odd one out.
     Translating all four is its own job. */
  menu.innerHTML=`
    ${item('sparkle','var(--tile-steel-bg)','var(--tile-steel-fg)','Draft from a template','Pick a template &amp; answer a few questions','id="menu-wizard"')}
    ${item('msg','var(--tile-steel-bg)','var(--tile-steel-fg)','Describe what you need','Say it in a sentence — Jambo finds the template','id="menu-describe"')}
    ${item('upload','var(--tile-amber-bg)','var(--tile-amber-fg)','Upload a received contract','Their paper — review, scan &amp; sign','id="menu-upload"')}
    ${item('box','var(--tile-steel-bg)','var(--tile-steel-fg)','Import many at once','Bring a whole back-catalogue in one go','id="menu-migrate"')}`;
  // A built-in template opens the SAME guided fill the Templates page opens.
  // It used to create an empty draft on the spot from here, so the identical
  // action produced two different experiences depending on where you started —
  // and the menu route silently skipped the questions whose answers become the
  // contract's data (counterparty, value, dates, payment terms).
  menu.querySelectorAll('[data-new]').forEach(el=>el.addEventListener('click',()=>{ menu.classList.add('hidden'); openWizard(el.getAttribute('data-new')); }));
  menu.querySelectorAll('[data-newtpl]').forEach(el=>el.addEventListener('click',()=>{ menu.classList.add('hidden'); createFromCustomTemplate(el.getAttribute('data-newtpl')); }));
  menu.querySelectorAll('[data-newlib]').forEach(el=>el.addEventListener('click',()=>{ menu.classList.add('hidden'); tplLibNewContract(el.getAttribute('data-newlib')); }));
  /* Still warmed here even though no row reads it any more: the wizard's picker
     draws the published library from this same cache, synchronously, and this
     menu is the commonest way anybody reaches that picker. Dropping the refresh
     with the rows would leave the picker showing yesterday's standards. */
  if(API_MODE()&&window.tplLibRefresh) Promise.resolve(tplLibRefresh()).catch(err => globalThis.hatiQuiet?.('app:renderNewMenu', err));
  menu.querySelector('#menu-upload')?.addEventListener('click',()=>{ menu.classList.add('hidden'); if(typeof pdDropDoor==='function' && pdDropDoor()) return; openUploadModal(); });
  menu.querySelector('#menu-migrate')?.addEventListener('click',()=>{ menu.classList.add('hidden'); setView('migration'); });
  menu.querySelector('#menu-wizard')?.addEventListener('click',()=>{ menu.classList.add('hidden'); openWizard(); });
  /* Read through `window`, the ES-module rule: a stage without js/draft.js gets
     a row that does nothing rather than a page that throws. */
  menu.querySelector('#menu-describe')?.addEventListener('click',()=>{ menu.classList.add('hidden'); if(window.openDraftFromSentence) openDraftFromSentence(); });
}
/* The menu is position:fixed, so every opener must anchor it to its own
   trigger — a caller that only unhides it inherits wherever the previous
   opener left it (which for a first open is the viewport's far left). */
function openNewMenu(anchor){
  /* ---- THE + BUTTON OPENS THE NEW AGREEMENT POP-UP (Young, 21 Sep 2026:
     "you have not implemented pop ups like this") ----
     One screen instead of a menu, a picker and a form: the paper you have on
     the left, the chosen template's questions on the right, Create in the
     foot — see openNewAgreement in js/wizard.js, where the four rows of this
     menu are accounted for one by one. The menu below is kept whole for a
     stage without that file, and renderNewMenu with it. */
  if(window.openNewAgreement){ openNewAgreement(); return; }
  const nm=document.getElementById('new-menu'); if(!nm) return;
  renderNewMenu();
  const el=(anchor&&anchor.getBoundingClientRect)?anchor:document.querySelector('[data-page-new]');
  if(el){
    const r=el.getBoundingClientRect();
    nm.style.top=Math.round(r.bottom+6)+'px';
    nm.style.left=Math.round(Math.min(Math.max(8,r.right-300),window.innerWidth-308))+'px';
  }
  nm.classList.remove('hidden');
}
window.openNewMenu=openNewMenu;

/* ============================================================ EXPORT (command bar) */
async function exportWorkingSetCsv(){
  const rows=(window.regFiltered?regFiltered():state.contracts.slice());
  if(!rows.length){ toast(i18t('ap_nothing_to_export'),'err'); return; }
  if(!(await copyTakeAsk('list'))) return;   /* "take a copy", asked of the server (owner's ruling, 8 Dec 2026) */
  const esc=v=>`"${String(v==null?'':v).replace(/"/g,'""')}"`;
  const head=['ID','Name','Counterparty','Stream',...csvMoneyHead(),'Status','Last action','Expiry'];
  const body=rows.map(c=>[(window.contractRef?contractRef(c):c.id),c.name,c.counterparty||'',FOLDERS[c.folder]?.name||'',...csvMoneyCells(c),statusLabel(c.status),c.lastAction||'',csvEndCell(c)].map(esc).join(','));
  const csv=[head.map(esc).join(','),...body].join('\n');
  const blob=new Blob([csv],{type:'text/csv'}); const url=URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download='hati-register.csv'; a.click(); URL.revokeObjectURL(url);
  toast(`Exported ${rows.length} contract${rows.length===1?'':'s'} to CSV`);
}

/* ============================================================ GLOBAL SEARCH PALETTE (Cmd/Ctrl+K)
   A jump-anywhere search over the loaded working set — matches contract names,
   counterparties and IDs, plus value-stream folders — and opens the match
   directly. Keyboard-first: ↑/↓ to move, Enter to open, Esc to close. */
function commandPaletteResults(q){
  q=(q||'').trim().toLowerCase();
  const out=[];
  /* The reader's own streams. openFolder() below refuses one they are not
     granted, so listing it here offers a door that answers "no access" — and
     names a stream they were not meant to know about. */
  const folders=(typeof visibleFolders==='function')?visibleFolders():Object.values(FOLDERS||{});
  /* JAMBO'S WORDS LEAD (the one-page Home plan, stage 1: one brain for every
     box): "red" offers Redlines, "kal" the Calendar — the same move the
     word makes in Jambo's box (caPlaceRun). */
  if(q&&typeof window.caPlaceRows==='function'){
    caPlaceRows(q).forEach(p=>out.push({kind:'place',id:p.k,title:p.word,sub:p.sub,tag:i18t('ca_place_tag'),ic:'chevR'}));
  }
  /* SETTINGS, IN PLAIN WORDS (the one finder, stFind — the Menu's box and
     Jambo ask it too): first and more of them on Settings, a few elsewhere */
  let setRows=[];
  if(q&&typeof window.stFindRows==='function'){
    let rows=[]; try{ rows=stFindRows(q)||[]; }catch(_){ globalThis.hatiQuiet?.('app:commandPaletteResults (1)', _); rows=[]; }
    const onSettings=state.view==='team';
    setRows=rows.slice(0,onSettings?8:3).map(r=>({kind:'setting',id:r.id,title:r.title,sub:r.why?`${r.sub} · ${r.why}`:r.sub,tag:i18t('ap_tag_setting'),ic:'cog'}));
  }
  /* JAMBO'S MAP (18 Oct 2026, js/jambomap.js): a task asked in everyday words
     ("where do I change my language", "contracts ending soon") after the place
     words, never one of their doors or the finder's twice */
  if(q&&typeof window.jmPaletteRows==='function'){
    const places=out.filter(r=>r.kind==='place').map(r=>r.id);
    let rows=[]; try{ rows=jmPaletteRows(q,{places,settings:setRows.map(r=>r.id)})||[]; }catch(_){ globalThis.hatiQuiet?.('app:commandPaletteResults (2)', _); rows=[]; }
    out.push(...rows);
  }
  if(setRows.length){ if(state.view==='team') out.unshift(...setRows); else out.push(...setRows); }
  if(q){
    folders.filter(f=>f.name.toLowerCase().includes(q)).slice(0,4)
      .forEach(f=>out.push({kind:'folder',id:f.id,title:f.name,get sub(){ return i18t('ap_value_stream'); },ic:f.ic||'folder'}));
  }
  let cs=state.contracts.slice();
  /* THE ONE CONTRACT FINDER FIRST (owner, 19 Oct 2026): "mk 345", "mk345",
     "345", "contract 345", "the warehousing agreement" name a contract here as
     in every Jambo box (caContractOf); the words typed still find the rest */
  let named=[];
  if(q&&typeof window.caContractOf==='function'){ let f=null; try{ f=caContractOf(q); }catch(_){ globalThis.hatiQuiet?.('app:commandPaletteResults (3)', _); f=null; }
    if(f) named=(f.c?[f.c]:(f.picks||f.ids||[]).map(id=>(typeof getContract==='function')?getContract(id):null)).filter(Boolean); }
  if(q) cs=named.concat(cs.filter(c=>!named.includes(c)&&(c.name+' '+(c.counterparty||'')+' '+c.id+' '+(c.contractNo||'')).toLowerCase().includes(q)));
  else cs=cs.slice().sort((a,b)=>Date.parse(b.lastAction||0)-Date.parse(a.lastAction||0));
  cs.slice(0,q?12:6).forEach(c=>out.push({kind:'contract',id:c.id,
    // an archived row stays findable HERE (filing, not deleting — WO-5) and
    // says so, since no list would explain how it got here otherwise
    title:c.name, ref:(window.contractRef?contractRef(c):c.id), sub:`${c.counterparty?' · '+c.counterparty:''}${c.archived?' · '+i18t('ct_archived_tag'):''}`, ic:(window.cIcon?cIcon(c):'file'), status:c.status}));
  return out.slice(0,14);
}
function openCommandPalette(prefill){
  /* BACK IN THE MIDDLE (owner, 22 Nov 2026: "revert back the change for the nav panel and bring it back as a rectangle
     pop up in the middle of the page"): P-37's panel at the left is gone; every door opens this one window, centred */
  const prev=document.getElementById('cmd-palette'); if(prev){ const pi=prev.querySelector('#cp-input'); if(pi){ if(typeof prefill==='string'&&prefill) pi.value=prefill; pi.focus(); pi.dispatchEvent(new Event('input')); } return; }
  /* WHO OPENED IT, so focus can go back there. Without this, Escape drops a
     keyboard reader at the top of the document and they have to Tab in again
     from the beginning — openModal has done this correctly since 23 Aug and
     the palette never learned it. */
  const opener = document.activeElement;
  const ov=document.createElement('div');
  ov.id='cmd-palette';
  ov.className='lp';
  /* IN THE MIDDLE OF THE SCREEN, up and down as well as across (owner, 19 Nov 2026: "nav panel pop up should appear at the center of the page") */
  ov.style.cssText='position:fixed;inset:0;z-index:85;display:flex;align-items:center;justify-content:center;padding:var(--s-4)';
  /* THE LAUNCHPAD (owner's pick, 19 Nov 2026): every opening starts on All */
  _lpChip='all';
  ov.innerHTML=`
    <div class="lp-veil" style="position:absolute;inset:0;background:color-mix(in srgb,#2b2b2d 42%,transparent)"></div>
    <div class="modal-in lp-sheet" style="position:relative;width:100%;max-width:1300px;background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-lg);border-radius:var(--radius);overflow:hidden;max-height:calc(100vh - 2 * var(--s-4))">
      <button type="button" class="lp-x" id="lp-x" aria-label="${esc(i18t('act_close'))}" title="${esc(i18t('act_close'))}"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button>
      <div class="lp-top">
        <input id="cp-input" class="lp-in" placeholder="${esc(i18t('lp_where'))}" autocomplete="off"
          role="combobox" aria-expanded="true" aria-controls="cp-list" aria-autocomplete="list"
          aria-label="${esc(i18t('lp_where'))}"/>
        <span id="lp-ph" class="lp-ph" aria-hidden="true">${lpWhereHtml()}</span>
      </div>
      <div id="lp-chips" class="lp-chips" role="group" aria-label="${esc(i18t('gds_label'))}"></div>
      <div id="cp-list" class="scroll-thin lp-list" role="listbox" aria-label="${esc(i18t('ap_results'))}"></div>
      <div id="lp-side" class="scroll-thin lp-side" role="listbox" aria-label="${esc(i18t('lp_chip_need'))}" hidden></div>
      <div id="lp-foot" class="lp-foot"></div>
    </div>`;
  document.body.appendChild(ov);
  const input=ov.querySelector('#cp-input'), list=ov.querySelector('#cp-list'), chips=ov.querySelector('#lp-chips'), foot=ov.querySelector('#lp-foot'), side=ov.querySelector('#lp-side'), ph=ov.querySelector('#lp-ph');
  lpDoorSay(true);
  /* THE KEYBOARD STAYS IN THE PALETTE. focus:false because this overlay
     focuses its own box — Tab is what was walking out of it into the page,
     and the trap's own restore is the same one written by hand below, kept
     rather than removed so a build without core.js still hands focus back. */
  const trapRelease = (typeof trapFocus==='function')
    ? trapFocus(ov.querySelector('.modal-in'), { opener, focus:false }) : null;
  let results=[], active=0;
  /* ---- ASK-YOUR-BOOK (WO-4). Two additions ride the sync results: ----
     "In the wording" rows off the server's own full-text index (GET
     /api/search — the Register box's route, value-masking and all), fetched
     on a debounce and merged only while the typed query still matches; and
     an always-last "Ask Copilot" row that HANDS the question to the existing
     Copilot door with it prefilled — never a second AI path from here. */
  let ftsRows=[], ftsFor='', ftsT=null;
  const close=()=>{
    clearTimeout(ftsT);
    if(trapRelease){ try{ trapRelease(); }catch(_){ globalThis.hatiQuiet?.('app:close (1)', _);} }
    ov.remove(); document.removeEventListener('keydown',onKey,true); lpDoorSay(false);
    try{ if(opener&&opener.focus&&document.contains(opener)) opener.focus({preventScroll:true}); }catch(_){ globalThis.hatiQuiet?.('app:close (2)', _);}
  };
  /* AN × IN THE TOP RIGHT CORNER (owner, 23 Nov 2026): the same close as Esc and a press outside */
  { const x=ov.querySelector('#lp-x'); if(x) x.addEventListener('click',e=>{ e.preventDefault(); close(); }); }
  const openItem=it=>{
    /* a page chosen here opens on its own Overview; Jambo's conversation is kept behind "Jambo ›" (owner, 28 Nov 2026) */
    if(it.kind!=='ask'&&typeof window.jamboTalkLeave==='function') window.jamboTalkLeave();
    if(it.kind==='ask'){
      close();
      if(window.openAI) openAI();
      const ai=window.aiEl?aiEl('ai-input'):document.getElementById('ai-input');
      if(ai){ ai.value=it.q; ai.focus(); }
      return;
    }
    if(it.kind==='place'){ close(); if(window.caPlaceRun) caPlaceRun(it.id); return; }
    /* a launchpad row: the Guide's own door to that page */
    if(it.kind==='page'){ close(); guideGo(it.id); return; }
    if(it.kind==='task'){ const asked=input.value; close(); if(window.jmRun) jmRun(it.id,asked); return; }
    if(it.kind==='setting'){ close(); if(window.stFindGo) stFindGo(it.id); return; }
    close(); if(it.kind==='folder') openFolder(it.id); else openWorkspace(it.id);
  };
  const ftsPlan=()=>{
    const q=input.value.trim();
    clearTimeout(ftsT);
    if(!(typeof API_MODE==='function'&&API_MODE())||q.length<2){ ftsRows=[]; ftsFor=''; return; }
    ftsT=setTimeout(async()=>{
      try{
        const r=await api('search?q='+encodeURIComponent(q)+'&limit=8');
        // only merge while the box still says what was asked
        if(input.value.trim()===q){ ftsRows=(r&&r.hits)||[]; ftsFor=q.toLowerCase(); paint(); }
      }catch(_){ globalThis.hatiQuiet?.('app:ftsPlan', _); /* the sync rows stand alone — search down is not palette down */ }
    },250);
  };
  /* NOTHING TYPED: THE LAUNCHPAD, as drawn. A hover moves the selection without redrawing (no row jumps under the hand). */
  const lpSel=i=>{ active=i; ov.querySelectorAll('[data-cp-i]').forEach(b=>{ const on=+b.getAttribute('data-cp-i')===i; b.classList.toggle('is-sel',on); b.setAttribute('aria-selected',on?'true':'false'); });
    const act=ov.querySelector(`[data-cp-i="${i}"]`); if(act&&act.scrollIntoView) act.scrollIntoView({block:'nearest'}); input.setAttribute('aria-activedescendant',act?act.id:''); };
  const lpPaint=()=>{
    results=lpItems(); if(active>=results.length) active=Math.max(0,results.length-1);
    chips.hidden=false; chips.innerHTML=lpChipsHtml();
    const sideOn=lpSideOn(results);
    list.innerHTML=lpBodyHtml(results,active,{ side:sideOn }); side.hidden=!sideOn; side.innerHTML=sideOn?lpSideHtml(results,active):''; foot.innerHTML=lpFootHtml(false,sideOn);
    ov.querySelectorAll('[data-cp-i]').forEach(b=>{ const i=+b.getAttribute('data-cp-i');
      b.addEventListener('click',()=>openItem(results[i])); b.addEventListener('mousemove',()=>{ if(active!==i) lpSel(i); }); });
    lpSel(active);
  };
  chips.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-lp-chip]'); if(!b) return; _lpChip=b.getAttribute('data-lp-chip'); active=0; paint(); input.focus(); });
  const paint=()=>{
    if(ph) ph.hidden=!!input.value;
    if(!input.value.trim()){ lpPaint(); return; }
    chips.hidden=true; side.hidden=true; side.innerHTML=''; foot.innerHTML=lpFootHtml(true);
    results=commandPaletteResults(input.value);
    const q=input.value.trim();
    if(q){
      const seen=new Set(results.filter(r=>r.kind==='contract').map(r=>r.id));
      if(ftsFor===q.toLowerCase())
        ftsRows.filter(h=>h&&!seen.has(h.id)).slice(0,5).forEach(h=>results.push({
          kind:'wording',id:h.id,title:h.name||h.id,
          // the server already masked snippets for readers without canViewValues
          sub:(h.snippet?String(h.snippet).replace(/[\[\]]/g,''):(h.counterparty||h.id)),
          ic:'search',get tag(){ return i18t('ap_tag_wording'); }}));
      results.push({kind:'ask',q,title:i18t('ap_ask_copilot',{q}),
        get sub(){ return i18t('ap_ask_copilot_sub'); },ic:'sparkle'});
    }
    if(active>=results.length) active=Math.max(0,results.length-1);
    if(!results.length){
      /* THE EMPTY STATE SPEAKS THE READER'S LANGUAGE. It was the one string in
         this palette still hardcoded English, under a translated placeholder
         twelve pixels above it.
         AND IT ONLY EVER RUNS ON AN EMPTY QUERY, which is why there is one
         sentence here and not two. The moment anything is typed an "Ask
         Copilot" row is pushed unconditionally a few lines up, so
         results.length can never reach 0 with a query in the box — a
         "no matches for X" string would have been a translation of a branch
         that cannot execute. This fires on a workspace with nothing in it. */
      list.innerHTML=`<div style="padding:22px var(--s-3);text-align:center;font-size:var(--t-body);color:var(--color-neutral-600)">${
        esc(i18t('ap_no_matches'))}</div>`;
      input.setAttribute('aria-activedescendant','');
      return;
    }
    list.innerHTML=results.map((r,i)=>`
      <button data-cp-i="${i}" id="cp-opt-${i}" role="option" aria-selected="${i===active}" style="display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:0;border-radius:var(--radius);cursor:pointer;padding:var(--s-2) 10px;font:inherit;color:inherit;background:${i===active?'color-mix(in srgb,var(--color-accent) 13%,transparent)':'none'}">
        <span style="width:28px;height:28px;flex:none;display:grid;place-items:center;border-radius:var(--radius);border:1px solid var(--color-divider);background:var(--color-bg);color:var(--color-neutral-600)">${icon(r.ic,'w-3.5 h-3.5')}</span>
        <span style="min-width:0;flex:1">
          <span style="display:block;font-size:var(--t-body);font-weight:var(--w-body);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${(r.title||'').replace(/</g,'&lt;')}</span>
          <span style="display:block;font-size:var(--t-label);color:var(--color-neutral-600);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.ref?(window.refHtml?refHtml(r.ref):String(r.ref).replace(/</g,'&lt;')):''}${(r.sub||'').replace(/</g,'&lt;')}</span>
        </span>
        ${r.kind==='contract'&&window.statusChip?`<span style="flex:none">${statusChip(r.status)}</span>`:`<span style="flex:none;font-size:var(--t-micro);font-family:var(--font-mono);color:var(--color-neutral-500)">${r.tag||r.kind}</span>`}
      </button>`).join('');
    list.querySelectorAll('[data-cp-i]').forEach(b=>{
      const i=+b.getAttribute('data-cp-i');
      b.addEventListener('click',()=>openItem(results[i]));
      b.addEventListener('mousemove',()=>{ if(active!==i){ active=i; paint(); } });
    });
    const act=list.querySelector(`[data-cp-i="${active}"]`);
    if(act) act.scrollIntoView({block:'nearest'});
    /* THE INPUT KEEPS FOCUS AND POINTS AT THE LIVE ROW. That is what
       aria-activedescendant is for: the reader stays in the box and types,
       and the screen reader still announces the row the arrows are on. */
    input.setAttribute('aria-activedescendant', act ? act.id : '');
  };
  function onKey(e){
    /* A WINDOW TAKEN AWAY WITHOUT ITS CLOSE (a test, a page swap) stops listening: its keys never act on rows no longer drawn */
    if(!document.contains(ov)){ document.removeEventListener('keydown',onKey,true); lpDoorSay(false); return; }
    /* ESCAPE BELONGS TO THE TOP LAYER AND STOPS THERE. This handler is on
       document in the CAPTURE phase, so it runs before everything — and
       without stopPropagation the same press went on to reach the nav
       drawer's own Escape (js/app.js) and any dialog behind it, so one press
       closed three things. promptDialog (js/core.js) already does exactly
       this; the palette simply never learned it. */
    if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); close(); }
    else if(e.key==='ArrowDown'){ e.preventDefault(); if(results.length){ active=(active+1)%results.length; paint(); } }
    else if(e.key==='ArrowUp'){ e.preventDefault(); if(results.length){ active=(active-1+results.length)%results.length; paint(); } }
    else if(e.key==='Enter'){ e.preventDefault(); if(results[active]) openItem(results[active]); }
  }
  document.addEventListener('keydown',onKey,true);
  input.addEventListener('input',()=>{ active=0; paint(); ftsPlan(); });
  ov.addEventListener('click',e=>{ if(e.target===ov||e.target===ov.firstElementChild) close(); });
  ov._lpClose=close;
  if(typeof prefill==='string' && prefill){ input.value=prefill; ftsPlan(); }
  paint(); input.focus();
  /* centred, it keeps the height it opened at: fewer rows as you type never move the box under your eyes */
  const sheet=ov.querySelector('.lp-sheet'); if(sheet){ const h=Math.round(sheet.getBoundingClientRect().height); if(h>0) sheet.style.minHeight=h+'px'; }
}

/* ============================================================ CONTEXT PANEL */
const relTime = iso => {
  const t=Date.parse(iso); if(isNaN(t)) return '';
  const s=Math.max(0,(Date.now()-t)/1000);
  if(s<60) return 'just now';
  if(s<3600) return Math.floor(s/60)+'m ago';
  if(s<86400) return Math.floor(s/3600)+'h ago';
  const d=Math.floor(s/86400); return d<30?d+'d ago':Math.floor(d/30)+'mo ago';
};
function activityCategory(txt){
  const t=(txt||'').toLowerCase();
  if(/sign|seal|execut|complet|clear|approved/.test(t)) return 'green';
  if(/declin|reject|risk|flag|high|breach|overdue/.test(t)) return 'ruby';
  if(/approv|pending|sent|review|wait|request|reminder/.test(t)) return 'amber';
  if(/creat|draft|generat/.test(t)) return 'gray';
  return 'steel';
}
/* (CAT_DOT went with the old Activity rows, P-38: the new rows colour by kind, actKindOf) */
function activityRow(id,action,detail,at,ref,user,name){
  const txt=detail||action||'';
  /* `ref` is what a person reads (the contract number, where a working file
     has taken one); `id` stays the key the row opens. `action`, `detail`, `user` and `name` are the entry's own parts,
     kept so the panel can say it in one short line (actSayOf); `txt` stays the record's whole sentence. */
  return {id, ref:ref||id, txt:`${action?action+' — ':''}${txt}`.replace(/^ — /,''), at, when:relTime(at), cat:activityCategory((action||'')+' '+txt),
    action:action||'', detail:detail||'', user:user||'', name:name||''};
}
function buildActivityFeed(limit=40){
  // Server mode: the light contract list carries no audit trail, so the
  // whole-workspace feed is served by /api/activity and cached here. The
  // client-side scan below is the fallback for local (single-device) mode.
  if(API_MODE()&&state.activityFeed) return state.activityFeed.slice(0,limit);
  const feed=[];
  state.contracts.forEach(c=>{
    (c.audit||[]).forEach(a=>feed.push(activityRow(c.id,a.action,a.detail,a.at,(window.contractRef?contractRef(c):c.id),a.user,c.name)));
  });
  feed.sort((a,b)=>Date.parse(b.at||0)-Date.parse(a.at||0));
  return feed.slice(0,limit);
}
// Pull the workspace-wide activity feed from the server (server mode only) and
// re-render the panel when it lands. Throttled so panel re-renders don't hammer
// the endpoint; a fresh cache within the window is reused as-is.
/* WHEN SOMETHING LOADS, SOMETHING MOVES (22 Nov 2026): pressing Activity drew the
   face at once and EMPTY ("Live", no chips, no rows) while the feed was still on
   its way — an empty panel reads as one that failed. `activityFeedState()` says
   which it is: 'loading' (nothing to show yet, the read is out), 'failed' (the
   read came back refused and there is nothing earlier to show) or 'ready'. A
   failed read is not re-asked by every redraw (that looped); only a press
   (force, or the face's Try again) asks again. */
let _activityAt=0, _activityBusy=false, _activityFailed=false;
function refreshActivityFeed(force){
  if(!API_MODE()||_activityBusy) return;
  if(!force&&_activityFailed&&!state.activityFeed) return;
  if(!force&&state.activityFeed&&(Date.now()-_activityAt)<15000) return;
  _activityBusy=true;
  api('activity?limit=40')
    .then(r=>{ state.activityFeed=(r.events||[]).map(e=>activityRow(e.id,e.action,e.detail,e.at,e.contractNo,e.user,e.name)); _activityFailed=false; })
    .catch((err)=>{ globalThis.hatiQuiet?.('app:refreshActivityFeed', err); _activityFailed=true; })
    .finally(()=>{ _activityAt=Date.now(); _activityBusy=false; if(state.panelOpen&&state.view!=='intel') renderContextPanel(); });
}
function activityFeedState(){
  if(!API_MODE()||state.activityFeed) return 'ready';
  return _activityFailed&&!_activityBusy?'failed':'loading';
}
// Selecting a contract (register row, home list, or an activity entry) now opens
// its workspace.
function selectContract(id){ openWorkspace(id); }

/* ============================================================
   ALERTS — WHAT NEEDS THIS PERSON
   ============================================================
   THE BELL AND THE PANEL ICON USED TO DO THE SAME THING. The bell's own click
   handler pressed the panel button, and its tooltip admitted as much
   ("Notifications — the Activity panel carries the live feed"). Beside it sat a
   blue dot written straight into index.html: always on, counting nothing, and
   therefore trained out of every reader who has used this product for a week.
   An always-on badge is worse than no badge.

   So the two icons keep ONE panel and answer two different questions:
     · the panel icon → ACTIVITY: everything happening across the whole
       workspace, newest first. The scope is the company.
     · the bell → ALERTS: what is waiting on THIS person. The scope is you.

   ONE PANEL, TWO CONTENTS, NOT TWO PANELS. Same shell, same width, same
   slide-in, same scrim, same close — pressing one while the other is showing
   swaps the content, and the panel's own heading says which it is showing.

   AND EVERY NUMBER IS BORROWED, NEVER RE-DERIVED. This is the standing rule
   that "a door reading 3 cannot sit over a column showing 2" — a bell saying 4
   over a dashboard saying 3 is the same fault wearing a different hat. So each
   kind below calls the function that already answers it:
     negotiations   negoNeedsYouIds       (the Negotiations door's own count)
     reviews        reviewState           (mine to rule on / mine to wait for)
     approvals      hmDashSlices().myApprovals — the dashboard's own queue
     signature      nextSigner            (whose turn the route says it is)
     renewals       hmDashSlices().decisions / .expiring
   Nothing here invents a population.

   SCOPE. state.contracts is the caller's already-scoped bootstrap — the server
   filtered it on the way out (folderScopeFor) — so an alert can never name a
   contract this reader is not allowed to open. That is by construction, and it
   is why this reads state.contracts rather than assembling its own list. */
/* ---- THIS LIST IS THE RUNNING ORDER (owner-asked 23 Aug 2026: "your turn
       should always be at the top of the alert") ----
   The panel had NO order at all: rows came out in whatever sequence buildAlerts
   happened to assemble them, and the signing sweep is written last — so "It is
   your turn to sign", the one row nobody else in the workspace can clear, sat
   underneath however many "Term ends in 7 days" the book threw up.

   THE FIX IS AN ORDER, NOT A SPECIAL CASE FOR ONE ROW. A rule that lifts
   signing alone leaves every other row still in build order, which is how the
   next one ends up at the bottom. The list below IS the order — read top to
   bottom it is "what only you can do" first and "what a date did by itself"
   last — and buildAlerts sorts by each kind's place in it, so adding a kind is
   deciding where it ranks rather than discovering where it landed.

   THE SORT IS STABLE, so rows WITHIN one kind keep the order their own sweep
   produced (contracts in bootstrap order) — this reorders the groups and
   nothing inside them. */
const ALERT_KINDS = [
  /* Your own signature: nobody else in the workspace can do this for you. */
  { k:'signature',   tone:'green' },
  /* GREEN, and the same green the status word and the bell take when they say
     this — three surfaces, one signal, one colour. They have finished; the
     next move is yours and it is one press. */
  { k:'cp-ready',    tone:'green' },
  /* ---- THEY AGREED TO THE WORDING (Young said yes, 27 Sep 2026) ----
     Their "Agree to the wording — but don't sign yet". The same kind of news
     as the row above — they have done their part — so the same green and the
     rank beside it; the next move is ours: send it for signature. */
  { k:'cp-accepted', tone:'green' },
  { k:'negotiation', tone:'amber' },
  /* ---- TWO REMINDERS THAT LIVED ONLY ON HOME (24 Sep 2026) ----
     "Needs your decision" left Home on the owner's word, and two of its rows
     were said nowhere else in the product: a negotiation the other side has
     been waiting on past the standard, and a colleague asking to join one
     this reader leads. They are REGISTERED KINDS, ranked where their work
     sits — the quiet desk beside the negotiation it is about, the join request
     beside the other colleague waiting on this reader by name. Amber, both:
     work owed, not a fault. */
  { k:'desk-quiet',  tone:'amber' },
  /* THEY ASKED FOR A NEW LINK (round 8): the holder of a link that ran out pressed "Ask for a new link"; to its sender */
  { k:'linkask',     tone:'amber' },
  /* ---- OUT WITH THEM FOR SIGNATURE (26 Sep 2026, redline here, sign there) ----
     To the person who handed it over (or the contract's owner), and only when
     something is owed: they have signed and ours is next, the fifth working
     day has passed with nothing back, or it has been out long enough to ask
     whether the deal is still live. The same three moments the reminder mails
     name, off the same readings in js/outside.js. Amber: work owed. It sits
     after the quiet desk — both are the other side sitting on something past
     the standard — and never between the quiet desk and the negotiation it is
     about (f381 pins that pair). */
  { k:'handover',    tone:'amber' },
  /* ---- NO LINK TO SIGN (27 Sep 2026: "add it to the Alerts bell") ----
     A deal whose other side cannot answer or sign because the link they hold
     stopped working, or whose only link runs out in the next few days — to
     the contract's owner (an admin where it has none). The same other-side-
     sitting-on-it kind as the two above it, so it ranks beside them. Amber:
     work owed. */
  { k:'link',        tone:'amber' },
  { k:'review-mine', tone:'amber' },
  { k:'desk-join',   tone:'amber' },
  /* ---- A NOTE A COLLEAGUE GAVE YOU (3 Oct 2026) ----
     AFTER the join, not between it and the review: F381 (6) pins the join
     IMMEDIATELY beside review-mine ("the join beside the other colleague
     waiting") and a kind inserted between them breaks a relation somebody
     ruled on. It sits here for the same reason both of those do — a named
     colleague waiting on this reader by name. Amber: work owed, not a fault.
     The bell's own chat dot is a different thing and stays: it counts notes
     that NAME you and remembers per browser; this counts notes somebody
     handed you, reads the record, and clears when the note is done. */
  { k:'note-mine',   tone:'amber' },
  /* ---- A NOTE FROM THE OTHER SIDE (8 Oct 2026) ----
     The conversations their side spoke last in (GET /api/messages/waiting),
     newer than the last time this reader had the notes drawer open
     (c.notesRead). Amber: a question waits on us. */
  { k:'note-theirs', tone:'amber' },
  /* ---- WHAT A COLLEAGUE HANDED BACK, AND WHAT WAITS ON THE LEAD (4 Oct 2026) ----
     Three more colleagues waiting on this reader by name, so they rank with
     the others, after the note (the join stays pinned beside review-mine):
     a contributor's suggestion waiting for the lead to adopt or hand back; a
     review handed back to the person who asked for it, whose move it now is;
     and a suggestion handed back to its author with a reason. Amber: work
     owed. Each clears only by the work being done — adopting, sending,
     filing again. */
  { k:'suggest',     tone:'amber' },
  { k:'review-back', tone:'amber' },
  { k:'suggest-back',tone:'amber' },
  /* A COLLEAGUE PASSED YOU A CONTRACT TO LOOK AT (8 Oct 2026, the nine flow
     rules' rule 3): one row per contract off the one ask record, until the
     reader marks it done. The press opens the contract; Done is on its
     checklist, so a bell press never answers for them. */
  { k:'look',        tone:'amber' },
  /* ---- A REFUSED APPROVAL RULE STEP COMES BACK TO THE OWNER (B5, 8 Oct
     2026) ---- The refusal was said on the Signing tab alone. Just above the
     approvals it answers (approval, ap-cleared and request stay one run — f913); amber: work owed — revise and send it back. The
     server mails the same moment (ruleStepRefusedTell). */
  { k:'ap-refused',  tone:'amber' },
  { k:'approval',    tone:'amber' },
  /* ---- EVERY APPROVAL RULE STEP IS GIVEN (4 Oct 2026, the process review) ----
     To the contract's OWNER, beside the approvals it ends: the last rule step
     cleared and nothing else on the chain waits, so it can go for signature.
     The server mails the same moment (ruleChainClearedTell). Green — good
     news, the next move is theirs. The internal signer needs no row of their
     own: their 'signature' row above is already theirs. It goes away by
     itself the moment signing starts. */
  { k:'ap-cleared',  tone:'green' },
  /* ---- A COLLEAGUE ASKED FOR A CONTRACT (4 Oct 2026, the process review's
     Requests stream) ----
     A request was raised and nothing told the people who could draft it: the
     Requests count moved in a rail most of them never looked at. One row per
     request nobody holds, to a reader who may draft and can see its stream
     (intakeAlertRows, off the list the server already scoped), gone the moment
     somebody picks it up, drafts it or declines it. Ranked under approvals:
     a colleague is waiting, but no live deal is held by it. Amber: work owed. */
  { k:'request',     tone:'amber' },
  /* ---- A DECISION ON A STANDARD COMES BACK (owner, 17 Nov 2026: "bell only") ----
     A departure allowed or refused goes to the contract's owner; a change to a standard approved or refused goes to
     whoever proposed it. Each carries the decider's name and note; a no is light red, a yes light green (ndTintOf).
     A refused departure is work (change the wording); the rest is news. Nothing is mailed. */
  { k:'dep-refused', tone:'amber' },
  { k:'dep-allowed', tone:'green' },
  { k:'std-approved',tone:'green' },
  { k:'std-refused', tone:'amber' },
  /* HOW OUR CONTRACTS LOOK, ROUND 6 (owner, 24 Nov 2026): a look change waiting for a second admin, on every OTHER
     admin's bell until it is decided (the company row on the Board stands for it too); the proposer told the answer */
  { k:'look-wait',   tone:'amber' },
  { k:'look-approved', tone:'green' },
  { k:'look-sent-back', tone:'amber' },
  /* ---- DETAILS STILL TO FILL IN (owner, 12 Oct 2026) ----
     A contract this reader owns with boxes still empty on its Details tab
     (detailsOf, the tab's own count); the press opens that tab. Amber: work
     owed, never late. After the approvals' run, which f913 keeps together. */
  { k:'details',     tone:'amber' },
  /* ---- A DOCUMENT THAT ARRIVED BY EMAIL IS YOURS (owner, 22 Oct 2026: "Yes"
     to telling the person the Mailroom gives it to) ----
     Amber: work owed, ranked with the details still to fill, which is the
     same work — reading it and confirming what it is. Clears when its details
     are confirmed on the Import page (migration.needsReview goes false). */
  { k:'mailroom',    tone:'amber' },
  /* ---- AN ANSWER THAT WILL NOT LAND (owner-asked 23 Aug 2026) ----
     A REGISTERED KIND, not a special case at the draw. It arrived as a warn
     toast and on a real workspace that meant four orange boxes stacked over the
     change column — "I never want to see this in the platform again". The fact
     behind them is real and is not being thrown away with them: it is a row
     here, like everything else waiting on this reader.
     AMBER, because it is work owed rather than a failure: nothing is lost, the
     answer is safe on the server and this browser keeps trying. */
  /* ---- AN OBLIGATION OF YOUR OWN (owner-asked 29 Aug 2026, J-2.1) ----
     A REGISTERED KIND with a rank, never a special case at the draw. Amber,
     because it is work owed by this reader and by nobody else.

     RANKED HERE, under the approvals and over the workspace's own conditions:
     everything above it blocks a live deal and somebody else is waiting on it;
     an obligation is work on a contract already done, and the only person who
     can clear it is the one reading this row.

     THE WINDOW IS THE REMINDER MAILS' OWN — inside seven days, or already late
     — so the bell and the inbox cannot say different things about the same
     promise on the same morning. */
  { k:'obligation',  tone:'amber' },
  /* ---- A CERTIFICATE THAT HAS LAPSED (S8, 16 Sep 2026) ----
     A REGISTERED KIND with a rank, never a special case at the draw — the
     eleventh row in a list that already ranks itself, which is the cheapest
     thing anybody can add to this product.

     RANKED BESIDE THE OBLIGATION IT IS, because that is what it is: a required
     document is an ordinary obligation carrying a `doc`, so this row sits
     exactly where the promise it belongs to sits. It is its own kind rather
     than another obligation row because the fact is different — "they owe you
     something" against "the paper you already hold has expired" — and a reader
     acts on them differently.

     RUBY, not amber, and that is the one departure from the row above: a
     lapsed insurance policy is not work owed, it is cover that has stopped. */
  { k:'cert-lapsed', tone:'ruby' },
  { k:'answer-stuck',tone:'amber' },
  /* ---- A NUMBER YOU ASKED TO WATCH (3 Oct 2026, Home's board) ----
     A line this reader drew themselves on one of Home's headline figures
     ("tell me when overdue goes above 4"), said here when it is crossed and
     never sent anywhere. Amber: worth a look, nobody else is waiting on it.
     Ranked under the work somebody is owed and over what only waits. */
  { k:'watch',       tone:'amber' },
  /* ---- A VIEW A COLLEAGUE GAVE YOU (the one-page Home plan, stage 4) ----
     A contract's obligations or history, given from the Board's
     Share with a note (hbGiftAlerts). Amber: a colleague asked you to look.
     It clears once seen — drawn on your Board, or opened from here. */
  { k:'gift',        tone:'amber' },
  /* ---- A NOTE OF YOUR OWN TO LOOK AT AGAIN (Young, 10 Oct 2026) ----
     My notes whose review day has come (mineNotesDue, js/mine.js) — private,
     so only ever this reader's own. Amber: work this reader set themselves.
     It clears when the note is marked reviewed or snoozed. */
  { k:'note-due',    tone:'amber' },
  /* ---- THE WEEKLY WALK (owner, 28 Nov 2026: "A weekly walk behind the bell") ----
     This person's numbers this week, in three steps HaTi writes itself (js/lesson.js lessonWeekStart). NEWS, never
     work: it waits behind the bell, is never counted, and clears once walked or put off until next week. */
  { k:'week-walk',   tone:'gray' },
  /* ---- A NOTEBOOK DOCUMENT DUE A CHECK (owner, 24 Nov 2026) ----
     A document nobody has checked for twelve months, that this reader may mark
     (an admin for the Company shelf, its writer for Mine). It clears on Mark checked. */
  { k:'nb-due',      tone:'amber' },
  /* ---- ASK AN ADMIN (16 Oct 2026, the Control Room built in full) ----
     A colleague asked for a company setting (an admin's: amber, somebody is
     waiting on them), and the answer to the reader's own ask (green: news,
     cleared once read). Both open Settings, where the ask lives. */
  { k:'settings-ask',    tone:'amber' },
  { k:'settings-answer', tone:'green' },
  /* findings on the map (Explorer stage 4): a question put to you, a finding sent to you, a reply to your question */
  { k:'finding-ask',     tone:'amber' },
  { k:'finding-sent',    tone:'gray' },
  { k:'finding-answer',  tone:'green' },
  /* THE QUARTER'S ACCESS REVIEW (17 Oct 2026, piece 8 of the sensitive-
     contracts plan): an admin's work owed until the quarter is stamped done */
  { k:'access-review',   tone:'amber' },
  /* SOMEBODY NAMED THEMSELF ON A PRIVATE FOLDER THAT NAMES YOU (17 Oct 2026,
     decision 1 of the sensitive-contracts plan): told once, until pressed. */
  { k:'stream-self',     tone:'amber' },
  /* Waiting on somebody else, and last of all a date that moved by itself —
     neither is a thing this reader can clear this minute. */
  { k:'review-out',  tone:'gray' },
  /* their changes, told to who may not answer them (negoMayAnswer): news, never work */
  { k:'nego-news',   tone:'gray' },
  { k:'renewal',     tone:'gray' },
  /* ---- THE WORKSPACE'S OWN FAULTS SORT LAST (24 Aug 2026) ----
     "Email isn't set up" was a permanent amber strip across the top of the
     home page. It is a standing condition rather than something that just
     happened, and the panel is the shelf this product keeps for one — the same
     argument that moved the stuck-answer report off a toast.

     LAST, DELIBERATELY. Every row above it is a piece of work with somebody's
     name on it; this is a setting nobody is blocked on this minute. It ranks
     below them so it can never push a signature turn down the list. */
  { k:'email-off',   tone:'amber' },
];
/* Where a kind ranks. An unregistered kind sorts last rather than first, so a
   row nobody has ranked can never displace one somebody did. */
const alertRank = k => { const i=ALERT_KINDS.findIndex(x=>x.k===k);
  return i<0 ? ALERT_KINDS.length : i; };
const ALERT_TONE = { amber:'var(--st-amber-dot)', green:'var(--st-green-dot)',
  ruby:'var(--st-ruby-dot)', gray:'var(--st-gray-dot)' };
/* The private folder's line, pressed: the server marks it read for this
   person, the bell drops it, and the reader lands on that folder's contracts —
   the ones the person who named themself can now open too. */
function streamNewsSeen(fid, go){
  const me=(typeof currentUser==='function')?currentUser():null;
  if(me&&Array.isArray(me.streamNews)) me.streamNews=me.streamNews.filter(n=>n.fid!==fid);
  if(typeof API_MODE==='function'&&API_MODE()) api('private-streams/'+encodeURIComponent(fid)+'/seen','POST',{}).catch((err)=>{ globalThis.hatiQuiet?.('app:streamNewsSeen', err);});
  /* a reader removed from the stream has nothing there to land on: the line is read, nothing moves (R2-6) */
  if(go!==false&&typeof regGoFiltered==='function') regGoFiltered({ type:fid });
  else if(typeof toast==='function') toast(i18t('al_stream_read'),'ok');
}
/* Every alert is a DOOR — it goes to the thing that needs doing, not to a list.
   `go` is what the row's press runs. */
/* THE ANSWERS ON OUR STANDARDS THAT COME BACK TO ME (owner, 17 Nov 2026: "bell only"): a departure on a contract I
   own that somebody else allowed or refused, and a change to a standard I proposed that somebody else decided. Read
   off what the browser holds; news for ALERT_STD_DAYS, a refused departure for as long as it stands. */
const ALERT_STD_DAYS=14;
function alStandardsAnswers(me, cs){
  const out=[], since=Date.now()-ALERT_STD_DAYS*864e5, mine=id=>me&&String(id||'')===String(me.id);
  const q=t=>t?{ sub:'“'+String(t).slice(0,140)+'”' }:{};
  (cs||[]).forEach(c=>{
    if(!c||c.archived||c.status==='Signed'||c.status==='Executed'||c.status==='Declined') return;
    if(!(typeof contractOwnedBy==='function'&&contractOwnedBy(c, me))) return;
    const vs=(c.playbook&&Array.isArray(c.playbook.verdicts))?c.playbook.verdicts:[];
    vs.forEach((v,i)=>{ if(!v) return;
      const go=()=>{ if(typeof roomHomeLand==='function') roomHomeLand(c.id); else if(typeof openWorkspace==='function') openWorkspace(c.id); };
      const a=v.accepted, r=v.refused, cat=v.category||'';
      if(r&&r.at&&!(a&&a.at)&&!mine(r.byId)) out.push({ kind:'dep-refused', c, go, text:i18t('al_dep_refused',{ cat, who:r.by||'' }), extra:Object.assign({ tint:'no' }, q(r.why)) });
      else if(a&&a.at&&Date.parse(a.at)>=since&&!mine(a.byId)) out.push({ kind:'dep-allowed', c, go, text:i18t('al_dep_allowed',{ cat, who:a.by||'' }), extra:Object.assign({ tint:'yes' }, q(a.why)) });
      void i; });
  });
  const chs=(state.settings&&Array.isArray(state.settings.standardChanges))?state.settings.standardChanges:[];
  chs.forEach(ch=>{
    if(!ch||!mine(ch.byId)||!['approved','refused'].includes(ch.state)||Date.parse(ch.decidedAt||'')<since||mine(ch.decidedById)) return;
    const name=(ch.draft&&ch.draft.name)||'', yes=ch.state==='approved';
    const go=()=>{ if(typeof caOpenStandards==='function') caOpenStandards(); else if(typeof setView==='function') setView('playbook'); };
    out.push({ kind:yes?'std-approved':'std-refused', c:null, go, text:i18t(yes?'al_std_approved':'al_std_refused',{ name, who:ch.decidedBy||'' }),
      extra:Object.assign({ tint:yes?'yes':'no', name }, q(ch.decidedWhy)) });
  });
  return out;
}
/* THE LOOK'S WAITING CHANGE AND ITS ANSWER (round 6), read off what the browser holds (state.settings.lookChanges, the
   server's own record): the wait for every admin but its author, the answer for its author for ALERT_STD_DAYS */
function alLookRows(me){
  const out=[], since=Date.now()-ALERT_STD_DAYS*864e5, mine=id=>me&&String(id||'')===String(me.id);
  const chs=(state.settings&&Array.isArray(state.settings.lookChanges))?state.settings.lookChanges:[];
  const go=id=>()=>{ if(typeof window.clHistGo==='function') window.clHistGo(id); };
  chs.forEach(ch=>{
    if(!ch) return;
    if(ch.state==='waiting'&&me&&me.role==='admin'&&!mine(ch.byId))
      out.push({ kind:'look-wait', c:null, go:go(ch.id), text:i18t('al_look_wait',{ who:ch.by||'' }), extra:ch.note?{ sub:'“'+String(ch.note).slice(0,140)+'”' }:{} });
    else if(mine(ch.byId)&&['approved','sent-back'].includes(ch.state)&&Date.parse(ch.decidedAt||'')>=since&&!mine(ch.decidedById)){
      const yes=ch.state==='approved';
      out.push({ kind:yes?'look-approved':'look-sent-back', c:null, go:go(ch.id), text:i18t(yes?'al_look_approved':'al_look_sent_back',{ who:ch.decidedBy||'' }),
        extra:Object.assign({ tint:yes?'yes':'no' }, ch.decidedWhy?{ sub:'“'+String(ch.decidedWhy).slice(0,140)+'”' }:{}) });
    }
  });
  return out;
}
function buildAlerts(){
  const out=[];
  // archived contracts alert nobody (WO-5) — the shelf is quiet
  const cs=(state.contracts||[]).filter(c=>!c.archived);
  const me=(typeof currentUser==='function')?currentUser():null;
  /* ---- A ROW NAMES A CONTRACT ONCE (owner-reported 23 Aug 2026, off a
         screenshot of five rows each reading "MK-324 / MK-324") ----
     `name` fell back to `c.id`, and the row underneath prints the id on a line
     of its own — so a contract with no name saved printed its reference twice,
     twelve pixels apart, and the fallback was buying nothing the next line was
     not already saying. It answers '' now, and the row skips the line.
     THE EQUALITY IS CHECKED TOO, not just the absence: a contract genuinely
     NAMED "MK-324" is the same duplicate wearing different clothes. */
  const push=(kind,c,text,go,extra)=>{ const d=ALERT_KINDS.find(x=>x.k===kind)||ALERT_KINDS[0];
    const nm=c?String(c.name||''):'';
    out.push({ kind, id:c?c.id:'', ref:c?(window.contractRef?contractRef(c):c.id):'', name:(nm && nm!==(c&&c.id) && nm!==(c&&c.contractNo))?nm:'', text, tone:d.tone, go,
      ...(extra||{}) }); };

  /* 1. THE COUNTERPARTY HAS SAID THEY ARE READY TO SIGN (owner-reported
        23 Aug 2026: it was not appearing on this panel at all).
        FIRST IN THE LIST, owner-chosen off a drawn render: they have done their
        part and the next move is yours, so it outranks the chores under it. It
        is also the only GREEN thing here, which is what stops it reading as one
        more of them — amber on this panel means work you owe, green means good
        news.
        BORROWED, NEVER DERIVED — cpReadyToSign is the one predicate the status
        word and the register chip also ask, so the panel cannot come to
        disagree with the page it opens. It answers false on a stale signal
        (anything reopened) and on a contract already signed, so this row goes
        away by itself exactly when the fact does.
        READ WITHOUT WRITING, like every count on this panel: cpReadyToSign
        reaches negoReadySignal, which reads c.negotiation raw and never calls
        negoChanges — that would start a negotiation on every contract asked
        about, on every repaint.
        `news` IS THE FLASH, and it is the BELL'S OWN READING (rlBellIsNews):
        one fact, so the two cannot say different things about the same signal.
        Absent the negotiation module — the phone, a bare stage — it is simply
        false and the row draws calm, which is the safe direction. */
  if(window.cpReadyToSign){
    cs.forEach(c=>{
      let ready=false; try{ ready=cpReadyToSign(c); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (1)', _); ready=false; }
      if(!ready) return;
      let news=false; try{ news=!!(window.rlBellIsNews && rlBellIsNews(c)); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (2)', _); news=false; }
      /* On a file they sign the next move is the handover, not a link. */
      const theySign=!!(window.signRouteOf&&signRouteOf(c)==='outside');
      push('cp-ready',c,i18t('al_cp_ready'),
        ()=>{ if(theySign&&window.roomOpenAt){ roomOpenAt(c.id,'sign'); return; } if(window.openWorkspace) openWorkspace(c.id); if(theySign&&window.roomGoTab) try{ roomGoTab(c,'sign'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (3)', _);} },
        theySign?{ news, sub:i18t('ho_al_ready_sub') }:{ news });
    });
  }
  /* 1'. THEY AGREED TO THE WORDING — cpAcceptedWording is the one reading
        (js/core.js): it stands while nobody has signed and the wording has not
        moved since. Where they have ALSO said they are ready to sign, the row
        above says the stronger thing and this one stands down, so a contract
        never draws two green rows for one piece of news. The door is the
        Signing tab, because the next step is a signature, not another round. */
  if(window.cpAcceptedWording){
    cs.forEach(c=>{
      let a=null; try{ a=cpAcceptedWording(c); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (4)', _); a=null; }
      if(!a) return;
      let ready=false; try{ ready=!!(window.cpReadyToSign && cpReadyToSign(c)); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (5)', _); ready=false; }
      if(ready) return;
      const who=String(a.by||'').trim()||c.counterparty||i18t('home_no_counterparty');
      push('cp-accepted',c,i18t('al_cp_accepted'),
        ()=>{ if(window.roomOpenAt) roomOpenAt(c.id,'sign'); else { openWorkspace(c.id); if(window.roomGoTab) try{ roomGoTab(c,'sign'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (6)', _);} } },
        { sub:i18t('al_cp_accepted_sub',{ who }) });
    });
  }
  /* 1a. OUT WITH THEM FOR SIGNATURE, and something is owed (see the kind). */
  if(me && window.handoverActive){
    const nowMs=Date.now();
    cs.forEach(c=>{
      let out=false; try{ out=handoverActive(c); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (7)', _); out=false; }
      if(!out||c.archived) return;
      const ho=c.handover||{};
      const mine=(ho.by&&String(ho.by.id)===String(me.id)) || (c.owner&&String(c.owner.id)===String(me.id));
      if(!mine) return;
      let st='with'; try{ st=window.handoverStage?handoverStage(c,nowMs):'with'; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (8)', _); st='with'; }
      const wait=window.handoverWaitWords?handoverWaitWords(c):'';
      const n=window.handoverDays?handoverDays(c,nowMs):0;
      const first=window.handoverFirstReminderAt?handoverFirstReminderAt(c):NaN;
      const text=st==='partial'?i18t('al_ho_partial')
        : st==='stale'?i18t('al_ho_live',{ wait:i18tn('ho_days',n,{n}) })
        : (Number.isFinite(first)&&nowMs>=first)?i18t('al_ho_wait',{ wait }) : '';
      if(!text) return;
      push('handover',c,text,()=>{ if(window.roomOpenAt) roomOpenAt(c.id,'sign'); else { openWorkspace(c.id); if(window.roomGoTab) try{ roomGoTab(c,'sign'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (9)', _);} } });
    });
  }
  /* 1b. AN ANSWER FROM THE OTHER SIDE THAT THIS BROWSER CANNOT TAKE IN.
         NOT SCOPED TO state.contracts, and that is the point rather than an
         oversight: the commonest reason an answer will not land is that this
         browser does not hold the contract at all, so filtering by the list
         would drop exactly the rows worth drawing. It is safe because the
         SERVER scoped it — these come off `shares/pending`, which answers for
         the caller's own links and nobody else's.
         pollStuckAnswers is core.js's one reading and counts only an answer
         that has failed TWICE running; a single miss is ordinarily a page that
         has not finished loading. */
  if(window.pollStuckAnswers){
    let stuck=[]; try{ stuck=pollStuckAnswers()||[]; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (10)', _); stuck=[]; }
    stuck.forEach(sk=>push('answer-stuck',{ id:sk.id, name:sk.name||sk.id },
      i18t('al_answer_stuck',{ who: sk.who || i18t('al_answer_stuck_them') }),
      ()=>{ try{ location.reload(); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (11)', _);} }));
  }
  /* 2. Changes waiting on this reader in a negotiation. THE SAME number the
        Negotiations door and the round line print — negoNeedsYouIds — read off
        c.changes raw, because negoChanges() would START a negotiation on every
        contract it was asked about. */
  if(window.negoNeedsYouIds && window.negoIsLive){
    cs.filter(c=>{ try{ return negoIsLive(c); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (12)', _); return false; } }).forEach(c=>{
      let n=0; try{ n=negoNeedsYouIds(c).length; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (13)', _); n=0; }
      /* ---- AND WHAT CAME BACK, IN ONE LINE ---- (owner-approved 13 Sep 2026)
         The row already says how many changes are waiting on you; what it never
         said is what the other side actually DID. negoRoundLine reads the record
         raw and costs nothing, and it rides the row that already exists rather
         than becoming a strip on a page — the cheapest channel that carries the
         fact, and no band. */
      let sub=''; try{ sub = window.negoRoundLine ? negoRoundLine(c) : ''; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (14)', _); sub=''; }
      /* every negotiation row here opens Jambo's Redlines face beside Home's
         paper (the one-page Home plan, stage 3): the page's own door, its
         walls first; the phone carries on to its own page */
      /* WORK GOES ONLY TO WHO CAN DO IT (negoMayAnswer): who may not answer is told what came, as news */
      if(n && window.negoMayAnswer && !negoMayAnswer(c)){ push('nego-news',c,i18tn('al_nego_news',n,{n}),()=>{ if(window.openRedlineWorkbench) openRedlineWorkbench(c.id, { face: true }); },
        sub?{ sub }:null); return; }
      if(n) push('negotiation',c,i18tn('al_nego',n,{n}),()=>{ if(window.openRedlineWorkbench) openRedlineWorkbench(c.id, { face: true }); },
        sub?{ sub }:null);
    });
  }
  /* 3. Reviews: what I owe a verdict on, and what I am waiting on. Both from
        reviewState, which answers from the READER's chair. They open the
        Negotiate page, not the Redlines face (stage 3): handing a review back
        is the page's review notice, which the face does not draw. */
  if(window.reviewState && window.reviewSeatShowsReview){
    cs.forEach(c=>{
      /* ---- ASKED ONLY OF A CONTRACT THAT HAS A REVIEW ON IT ----
         reviewState reaches reviewScope, which asks negoUnsentAsks/negoPending
         — and those go through negoChanges(), which runs negoInit() and CREATES
         a negotiation on any contract that has none. This loop runs over the
         whole workspace on every view change, so asking it blind started a
         negotiation on every agreement in the book. Caught in the browser, by
         the door test's own "counting must not start a negotiation" check.

         c.review.requests is read RAW, the way negoNeedsYouIds reads c.changes:
         a contract nobody has ever asked a review on can have no review row, so
         there is nothing to learn by asking. */
      const reqs = (c && c.review && Array.isArray(c.review.requests)) ? c.review.requests : [];
      if(!reqs.length) return;
      let st=null; try{ st=reviewState(c); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (15)', _); return; }
      if(!st) return;
      (st.mine||[]).forEach(rv=>push('review-mine',c,
        i18t('al_review_mine',{who:rv.by}),
        ()=>{ if(window.openRedlineWorkbench) openRedlineWorkbench(c.id); }));
      (st.waiting||[]).filter(rv=>!window.reviewMaySee||reviewMaySee(rv)).forEach(rv=>push('review-out',c,
        i18t('al_review_out',{who:rv.reviewer&&rv.reviewer.name}),
        ()=>{ if(window.openRedlineWorkbench) openRedlineWorkbench(c.id); }));
      /* AND ONE THAT CAME BACK, to the person who asked (reviewReturnedTo). */
      let back=[]; try{ back=window.reviewReturnedTo?reviewReturnedTo(c):[]; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (16)', _); back=[]; }
      back.forEach(rv=>push('review-back',c,
        i18t('al_review_back',{who:rv.returnedBy||(rv.reviewer&&rv.reviewer.name)||''}),
        ()=>{ if(window.openRedlineWorkbench) openRedlineWorkbench(c.id); }));
    });
  }
  /* 3a. A colleague's suggestion waiting on the lead, and one handed back to
         its author (js/desk.js). Both read c.changes RAW and answer [] where
         the desk rule is off or the contract has no desk — counting starts no
         negotiation. One row per contract, the door the negotiate page. */
  if(window.deskSuggestionsFor || window.deskSuggestionsBackTo){
    cs.forEach(c=>{
      if(!c || !c.desk) return;
      let wait=[], back=[];
      try{ wait=window.deskSuggestionsFor?deskSuggestionsFor(c):[]; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (17)', _); wait=[]; }
      try{ back=window.deskSuggestionsBackTo?deskSuggestionsBackTo(c):[]; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (18)', _); back=[]; }
      const go=()=>{ if(window.openRedlineWorkbench) openRedlineWorkbench(c.id, { face: true }); };
      if(wait.length) push('suggest',c,i18tn('al_suggest',wait.length,{ n:wait.length,
        who:(wait[0].suggested&&wait[0].suggested.by)||'' }),go);
      if(back.length) push('suggest-back',c,i18tn('al_suggest_back',back.length,{ n:back.length,
        who:(back[0].suggested&&back[0].suggested.returnedBy)||'' }),go);
    });
  }
  /* 3a2. A contract a colleague passed this reader to look at (js/asks.js,
          kind `look`), read off the stored list — reading never writes. */
  if(window.asksLookFor){
    const meL=(typeof currentUser==='function')?currentUser():null;
    if(meL) cs.forEach(c=>{
      let mine=[]; try{ mine=asksLookFor(c, meL)||[]; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (19)', _); mine=[]; }
      if(!mine.length) return;
      const a=mine[mine.length-1];
      push('look',c,i18t(a.stamp&&a.stamp.what==='handover'?'al_look_handover':a.stamp&&a.stamp.review?'al_look_review':'al_look',{ who:(a.by&&a.by.name)||'' }),
        ()=>{ openWorkspace(c.id); if(window.roomGoTab) try{ roomGoTab(getContract(c.id)||c,'terms'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (20)', _);} },
        a.note?{ sub:'\u201c'+a.note+'\u201d' }:null);
    });
  }
  /* 3a3. Details still to fill in on a contract this reader owns. */
  if(window.detailsOf && me && typeof contractOwnedBy==='function'){
    cs.forEach(c=>{
      if(!contractOwnedBy(c, me)) return;
      /* a document the Mailroom gave them and nobody has confirmed yet says
         it once, as its own line (3a4) — reading it IS filling these in */
      if(c.migration && c.migration.batch==='mailroom' && c.migration.needsReview) return;
      let d=null; try{ d=detailsOf(c); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (21)', _); d=null; }
      if(!d||!d.left) return;
      push('details',c,i18tn('det_to_fill',d.left,{n:d.left}),
        /* beside the paper, Jambo's panel on Fill in (stage 2, 14 Oct 2026) */
        ()=>{ if(window.pdFillOpen){ pdFillOpen(c.id); return; } openWorkspace(c.id); if(window.roomGoTab) try{ roomGoTab(getContract(c.id)||c,'details'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (22)', _);} });
    });
  }
  /* 3a4. A document the Mailroom gave this reader, not yet read and
         confirmed. The press opens the Import page with it chosen (its panel
         says the file), and lands on its row. */
  if(me && typeof contractOwnedBy==='function'){
    cs.forEach(c=>{
      const m=c.migration;
      if(!m || m.batch!=='mailroom' || !m.needsReview || !contractOwnedBy(c, me)) return;
      push('mailroom',c,i18t('al_mailroom'),()=>{
        if(typeof setView==='function') setView('migration');
        if(window.migPickSet) setTimeout(()=>{ try{ migPickSet(c.id); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (23)', _);}
          if(window.landOn) landOn(`.mig-table tbody tr[data-row="${CSS.escape(String(c.id))}"]`,{ block:'center', focus:false }); },0);
      }, m.mailroom&&m.mailroom.from?{ sub:i18t(m.mailroom.fromVerified===true?'al_mailroom_from':'al_mailroom_from_unverified',{ who:m.mailroom.from }) }:null);
    });
  }
  /* 3b. Notes a colleague gave this reader. negoNotesForMe reads c.thread and
         c.changes RAW — no negotiation is started by counting, which is the
         fault the review rows above record paying for. One row per contract,
         and the press is the drawer the note lives in. */
  if(window.negoNotesForMe){
    cs.forEach(c=>{
      let mine=[]; try{ mine=negoNotesForMe(c)||[]; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (24)', _); mine=[]; }
      if(!mine.length) return;
      push('note-mine',c,i18tn('al_note_mine',mine.length,{n:mine.length,who:(mine[0].m&&mine[0].m.who)||''}),
        ()=>{ if(window.openNotesPanel) openNotesPanel(c.id,null,{force:true}); });
    });
  }
  /* 3c. A note from the other side nobody here has read: their side spoke
         last, after this reader last opened the drawer. Reading the notes is
         what clears it (negoMarkNotesRead stamps c.notesRead). */
  { const wq=(state.waitingQuestions&&Array.isArray(state.waitingQuestions.items))?state.waitingQuestions.items:[];
    wq.forEach(x=>{
      const c=x&&cs.find(y=>y.id===x.contractId); if(!c) return;
      const at=String((x.latest&&x.latest.at)||''), seen=window.negoNotesReadAt?negoNotesReadAt(c, me):null;
      if(seen && at && at<=seen) return;
      push('note-theirs',c,i18tn('al_note_theirs',x.count||1,{ n:x.count||1, who:(x.latest&&x.latest.author)||c.counterparty||'' }),
        ()=>{ if(window.openNotesPanel) openNotesPanel(c.id,null,{force:true}); });
    }); }
  /* 4. Approvals sitting with this person — the dashboard's own queue, so the
        bell and the Home card cannot disagree. And 4/5 ride on the same read. */
  let D=null; try{ D=(window.hmDashSlices?hmDashSlices():null); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (25)', _); D=null; }
  if(D){
    /* THE BELL OPENS BEFORE YOU SIGN ON HOME (the overnight work order, step
       2; owner's "Go", 14 Oct 2026; reverses stage 5's "the Approvals page"
       for the bell only): Jambo's face beside that contract's paper, which
       carries the approval asked of you (Approve · Reject) — through the walls
       (roomOpenAt: the phone keeps its own Signing tab). The Approvals page
       stays on the rail; the side panel's checklist row lands here too since
       15 Oct 2026 (needsYouGo). */
    (D.myApprovals||[]).filter(x=>x.mine).forEach(x=>push('approval',x.c,
      i18t('al_approval'),()=>{ if(window.roomOpenAt) roomOpenAt(x.c.id,'sign'); else { openWorkspace(x.c.id); if(window.roomGoTab) try{ roomGoTab(x.c,'sign'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (26)', _);} } }));
    /* AND A REFUSAL COMES BACK TO THE PERSON WHO ASKED (23 Sep 2026): the
       approval before signing was refused, and the reason is on the Signing
       tab. Read off their own contracts' rows above — nothing new is walked. */
    const meNow=(typeof currentUser==='function')?currentUser():null;
    (D.myApprovals||[]).filter(x=>x.own&&!x.mine).forEach(x=>{
      const bad=((x.st&&x.st.chain)||[]).find(s=>s.sa&&s.status==='rejected'&&s.req&&s.req.askedBy
        &&meNow&&String(s.req.askedBy.id)===String(meNow.id));
      if(bad) push('approval',x.c,i18t('al_sa_refused',{who:bad.by||''}),
        ()=>{ if(window.roomOpenAt) roomOpenAt(x.c.id,'sign'); else { openWorkspace(x.c.id); if(window.roomGoTab) try{ roomGoTab(x.c,'sign'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (27)', _);} } });
    });
    /* ---- AND A REFUSED RULE STEP IS THE OWNER'S TO REVISE (B5) ---- */
    if(meNow) cs.forEach(c=>{
      if(c.status==='Signed'||c.status==='Declined') return;
      if(!(typeof contractOwnedBy==='function'&&contractOwnedBy(c, meNow))) return;
      const bad=(Array.isArray(c.approvalChain)?c.approvalChain:[]).find(s=>s&&s.status==='rejected');
      if(!bad) return;
      push('ap-refused',c,i18t('al_ap_refused',{ step:bad.name||'', who:bad.by||'' }),
        ()=>{ if(window.roomOpenAt) roomOpenAt(c.id,'sign'); else { openWorkspace(c.id); if(window.roomGoTab) try{ roomGoTab(c,'sign'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (28)', _);} } },
        Object.assign({ tint:'no' }, bad.comment?{ sub:'“'+String(bad.comment).slice(0,140)+'”' }:{}));
    });
    /* ---- AND WHEN THE LAST RULE STEP IS GIVEN, THE OWNER IS TOLD ----
       Read off approvalRulesCleared (js/approvals.js); only rule chains (a named
       person's yes already tells whoever asked), only before anyone signs. */
    if(meNow && typeof approvalRulesCleared==='function') cs.forEach(c=>{
      if(c.status==='Signed'||c.status==='Declined'||c.status==='Draft') return;
      if(!(c.owner&&String(c.owner.id)===String(meNow.id))) return;
      if((Array.isArray(c.signatures)&&c.signatures.length)||(c.signerPlan||[]).some(s=>s&&s.signed)) return;
      let ok=false; try{ ok=approvalRulesCleared(c); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (29)', _); ok=false; }
      if(!ok) return;
      /* A named person's yes still owed is not "cleared" — that row says so. */
      try{ if(typeof signApprovalStateOf==='function'&&signApprovalStateOf(c).rows.some(r=>r.status!=='approved')) return; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (30)', _);}
      /* WHO SAID THE LAST YES, AND THEIR NOTE (owner, 17 Nov 2026) */
      const yes=(Array.isArray(c.approvalChain)?c.approvalChain:[]).filter(s=>s&&s.status==='approved').sort((a,b)=>String(a.at||'').localeCompare(String(b.at||''))).pop();
      push('ap-cleared',c,yes&&yes.by?i18t('al_ap_cleared_by',{ who:yes.by }):i18t('al_ap_cleared'),
        ()=>{ if(window.roomOpenAt) roomOpenAt(c.id,'sign'); else { openWorkspace(c.id); if(window.roomGoTab) try{ roomGoTab(c,'sign'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (31)', _);} } },
        Object.assign({ tint:'yes' }, yes&&yes.comment?{ sub:'“'+String(yes.comment).slice(0,140)+'”' }:{}));
    });
    /* ---- A DECISION ON A STANDARD (owner, 17 Nov 2026) ---- */
    if(meNow&&typeof alStandardsAnswers==='function') alStandardsAnswers(meNow, cs).forEach(x=>push(x.kind, x.c, x.text, x.go, x.extra));
    if(meNow&&typeof alLookRows==='function') alLookRows(meNow).forEach(x=>push(x.kind, x.c, x.text, x.go, x.extra));
    /* ---- A NEGOTIATION GONE QUIET, AND A COLLEAGUE ASKING TO JOIN ----
       (24 Sep 2026.) Read off the same slices the approvals above ride on —
       myStaleDesks and myJoinAsks, which were "Needs your decision"'s own two
       sources — so nothing new walks the book, and the bell says exactly what
       that card said, to exactly the people it said it to (the lead and the
       admins for a quiet desk; whoever may change the desk for a join). */
    /* HOW LONG IT HAS SAT LEADS THE SUB-LINE: it was the card's own tag, and
       a quiet desk without its age is a reminder with the urgency taken out.
       It is the desk flag's own count and word (dk_stale_tag), as it is
       everywhere the flag is printed — the rail that re-measured it in
       calendar days left with the card. */
    /* THEY ASKED FOR A NEW LINK (round 8): written by the expired page's one press (POST /api/shares/:token/ask-new) on
       the record; to the person who sent the link, until a new link to the same address answers it. Its door is the
       contract's Send screen, the one door to the other side. */
    if(me) cs.forEach(c=>{ (Array.isArray(c.linkAsks)?c.linkAsks:[]).filter(a=>a&&String(a.by||'')===String(me.id)).forEach(a=>{
      push('linkask',c,i18t('al_linkask',{ who:a.who||i18t('al_linkask_someone') }),
        ()=>{ if(typeof window.openShareModal==='function') Promise.resolve(openShareModal(c)).catch(err => globalThis.hatiQuiet?.('app:buildAlerts (32)', err)); else openWorkspace(c.id); },
        { sub:i18t('al_linkask_sub',{ day:String(a.at||'').slice(0,10) }) }); }); });
    (D.myStaleDesks||[]).forEach(x=>{ const st=x.stale||{};
      const sub=[st.days!=null?i18t('dk_stale_tag',{n:(window.deskWaitDays&&deskWaitDays(st)!=null)?deskWaitDays(st):st.days}):'',
        st.n?(window.deskStaleSub?deskStaleSub(st):i18tn('dk_stale_sub',st.n,{n:st.n,who:(st.lead&&st.lead.name)||''})):''].filter(Boolean).join(' · ');
      push('desk-quiet',x.c,
        i18t('dk_stale_card',{who:x.c.counterparty||i18t('home_no_counterparty')}),
        ()=>{ if(window.openRedlineWorkbench) openRedlineWorkbench(x.c.id, { face: true }); else openWorkspace(x.c.id); },
        sub?{ sub }:null); });
    /* ---- THE JOIN ROW AND THE TWO RENEWAL ROWS GO STRAIGHT THERE ----
       (27 Sep 2026, Young: "Yes, make them go straight to the right place".)
       They opened the contract on whatever tab it last showed, so a request to
       join landed on the Document tab with nothing to answer it on, and a
       renewal a tab away from the renewal card. They press the side panel
       checklist's one door, needsYouGo (js/views/home.js), so the bell, Home's
       card and the checklist cannot disagree about where a join or a renewal
       is answered. `bellGo` keeps the press alive where that door is not on
       the stage or cannot find the contract: it falls back to the plain
       opening these rows always did. */
    const bellGo=(kind,c)=>{ let went=false;
      try{ went=!!(window.needsYouGo && needsYouGo(kind, c.id)); }catch(_){ globalThis.hatiQuiet?.('app:bellGo', _); went=false; }
      if(!went) openWorkspace(c.id); };
    (D.myJoinAsks||[]).forEach(x=>{ const why=x.req&&x.req.why;
      push('desk-join',x.c,
        i18t('dk_join_card',{who:(x.req&&x.req.name)||''}),
        ()=>bellGo('join',x.c),
        (why||x.c.counterparty)?{ sub:why?'\u201c'+why+'\u201d':x.c.counterparty }:null); });
    /* 5. A renewal decision coming due. */
    /* AND THE PRESS NOW SPENDS: a renewal's door has Copilot read the
       contract again on arrival (roomReadOnArrival), so the row says so on its
       hover — the checklist's Decide button's own sentence. */
    const renewHint={ hint:i18t('ins_need_go_terms') };
    (D.decisions||[]).filter(x=>x.d<=30).forEach(x=>push('renewal',x.c,
      x.d===0?i18t('al_renewal_today'):i18tn('al_renewal_in',x.d,{n:x.d}),
      ()=>bellGo('renewal',x.c), renewHint));
    /* ---- THE BELL HAS TWO RENEWAL PUSHES, AND ONLY ONE IS THE DECISION ----
       (16 Sep 2026.) The line above reads `decisions`, which hmDashSlices now
       filters on a recorded answer. THIS one reads `expiring`, and it says
       something different: the agreement ends in N days. Deciding to renew or
       renegotiate does not make that untrue — there is still work owed before
       the date — so it keeps ringing, exactly as the server's 90/60/30 ladder
       keeps mailing. Only a decision to LET IT LAPSE makes the ending intended,
       and then it stops. The two hosts state this rule once each and in the
       same words; see runReminders. */
    const lapsed=c=>{ try{ const d=window.renewalDecisionOf&&renewalDecisionOf(c); return !!(d&&d.answer==='lapse'); }catch(_){ globalThis.hatiQuiet?.('app:lapsed', _); return false; } };
    /* `ends` tells this row from the decision's (the one desk reads it: ndAlCovered) */
    (D.expiring||[]).filter(x=>x.d<=30&&!lapsed(x.c)).forEach(x=>{ push('renewal',x.c,
      i18tn('al_expiring_in',x.d,{n:x.d}),()=>bellGo('renewal',x.c), renewHint); out[out.length-1].ends=true; });
  }
  /* ---- NO LINK TO SIGN, ON THE BELL (27 Sep 2026) ----
     BORROWED, NEVER DERIVED: agLinkItems is the agent's own reading, off the
     server's (`_reach`), so the bell, the agent's page and the morning mail
     name the same deals. Each row is a door onto that deal's panel on
     Copilot's work, where the fresh link and "keep it working" are. */
  if(me && window.agLinkItems){
    let items=[]; try{ items=agLinkItems(cs)||[]; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (33)', _); items=[]; }
    const admin=(typeof isAdmin==='function')&&isAdmin();
    items.forEach(it=>{
      const c=it.c; if(!c) return;
      const mine=(window.contractOwnedBy&&contractOwnedBy(c,me)) || (!c.owner && admin);
      if(!mine) return;
      const X=it.soon||{};
      const text=it.kind==='sign' ? i18t('al_link_sign',{who:(it.sign&&(it.sign.signer||it.sign.to))||''})
        : it.kind==='party' ? i18t('al_link_party',{party:(it.party&&it.party.party)||''})
        : it.kind==='soon' ? i18tn('al_link_soon',it.left||0,{n:it.left||0})
        : it.kind==='soon-sign' ? i18tn('al_link_soon_sign',it.left||0,{n:it.left||0,who:X.signer||X.to||''})
        : i18t('al_link_reply');
      push('link',c,text,()=>{
        /* the work is on the Board, below Prepared by Copilot (7 Oct 2026) */
        if(window.hbOpenAgent){ try{ hbOpenAgent('link', it.key); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (34)', _);} return; }
        if(typeof setView==='function') setView('agents');
        if(window.agShowAgent) try{ agShowAgent('link'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (35)', _);}
        if(window.agOpenItem) setTimeout(()=>{ try{ agOpenItem(it.key); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (36)', _);} },0);
      });
    });
  }
  /* 5. A signature where it is actually THEIR turn. nextSigner is the route's
        own answer about whose turn it is; matching by member record first and
        address second is the same order internalSignerRecipient uses. */
  if(me && window.nextSigner){
    /* A file THEY sign is never signed here, so it is never this row. */
    cs.filter(c=>c.status!=='Declined'&&!(window.signRouteOf&&signRouteOf(c)==='outside')).forEach(c=>{
      let ns=null; try{ ns=nextSigner(c); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (37)', _); ns=null; }
      if(!ns||ns.party==='counterparty'||ns.signed) return;
      const mine=(ns.memberId&&String(ns.memberId)===String(me.id))
        || (!!ns.email&&!!me.email&&String(ns.email).toLowerCase()===String(me.email).toLowerCase());
      if(!mine) return;
      /* THE ROW QUOTES THE ONE LIST (13 Sep 2026): how much still stands
         between this reader and the signature, off signReadiness — the same
         number the Signing tab's button and the head carry. Read LIGHT where
         the record is a register row, so the two hash-based rows are never
         guessed off stripped wording. */
      let n=0; try{ n=window.signReadinessFor?signReadinessFor(c).n:(window.signReadiness?signReadiness(c,{ light:!!(c._light&&!c._loaded) }).n:0); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (38)', _); n=0; }
      /* NOT "YOUR TURN" WHILE SOMETHING HOLDS IT (B5, 8 Oct 2026): the one
         list the Sign button reads (signBlockers) is asked first. A refused
         approval is said on its own row above, so it does not ring twice. */
      let held=[]; try{ held=window.signBlockers?(signBlockers(c)||[]):[]; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (39)', _); held=[]; }
      if(held.some(b=>b&&b.key==='approval') && (c.approvalChain||[]).some(s=>s&&s.status==='rejected')
        && typeof contractOwnedBy==='function' && contractOwnedBy(c, me)) return;
      if(held.length && !n) n=held.length;
      push('signature',c,held.length?i18tn('ins_need_sign',n,{n}):i18t('al_signature'),
        ()=>{ if(window.roomOpenAt) roomOpenAt(c.id,'sign'); else { openWorkspace(c.id); if(window.roomGoTab) try{ roomGoTab(c,'sign'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (40)', _);} } },
        n?{ sub:i18tn('al_sign_sub',n,{n}) }:undefined);
    });
  }
  /* ---- 6. AN OBLIGATION THAT IS YOURS AND FALLS DUE (J-2.1) ----
     BORROWED, NEVER DERIVED, like every count on this panel: openObligations
     is the one reading of what is still outstanding across the book (it drops
     Declined and archived contracts itself), obState decides overdue, and
     obligationIsMine resolves the assignee exactly as the server's reminder
     sweep does — email first, then name — so the row and the mail agree about
     whose it is.

     AN OBLIGATION WITH NO DATE IS NOT IN THIS WINDOW, and that is the honest
     answer rather than an omission: nothing is ever sent about one, so a row
     claiming it falls due inside seven days would be the panel inventing a
     deadline. The Insights obligations page is where that silence is reported.

     READ WITHOUT WRITING — c.obligations is read raw by every one of those
     functions, and this loop calls nothing that persists. */
  /* OUR PROMISE WITH NOBODY NAMED IS THE CONTRACT OWNER'S (27 Sep 2026): the
     row asks obligationRemindsMe, the same person the Our promises email
     reaches. */
  if(window.openObligations && window.obligationRemindsMe){
    const byId=new Map(cs.map(c=>[c.id,c]));
    let obs=[]; try{ obs=openObligations(7)||[]; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (41)', _); obs=[]; }
    /* A PRICE RISE IS SAID EARLIER (owner, 1 Dec 2026; js/pricerise.js): a confirmed price duty joins from PRICE_WARN_DAYS ahead */
    try{ if(window.PRICE_WARN_DAYS) obs=obs.concat((openObligations(window.PRICE_WARN_DAYS)||[]).filter(o=>o&&o.origin==='price'&&o.days!=null&&o.days>7)); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (42)', _);}
    obs.forEach(o=>{
      if(o.days==null) return;
      const c=byId.get(o.cid); if(!c) return;
      /* NOBODY'S WORK YET, AND A DISPUTE NAGS NOBODY (Deep Check R25-1, R25-4): a step held back by an earlier one is
         waiting (obligationBlocked, as the badge and the reminders read it), and a deal on hold reminds nobody of its
         duties (FE17-2: runOurPromises and runReminders stand down; the chase and the desk too) */
      if((c.hold&&c.hold.at) || (typeof obligationBlocked==='function'&&obligationBlocked(o,c))) return;
      if(!obligationRemindsMe(o,c)) return;
      /* an obligation says its duty by desc; older records and seeds by title or what (BUGLOG 31 Oct 2026: "Overdue:" with nothing after it) */
      const d=String(o.desc||o.title||o.what||'');
      const desc=d.length>70?d.slice(0,69)+'\u2026':d;
      const text=o.days<0 ? i18t('al_ob_overdue',{desc})
        : o.days===0 ? i18t('al_ob_today',{desc})
        : i18tn('al_ob_due',o.days,{n:o.days,desc});
      push('obligation',c,text,
        ()=>{ if(window.roomOpenAt) roomOpenAt(c.id,'oblig'); else { openWorkspace(c.id); if(window.roomGoTab) try{ roomGoTab(c,'oblig'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (43)', _);} } },
        { obId:o.id||null, late:o.days<0, days:o.days, price:o.origin==='price' });
    });
  }
  /* ---- A REQUIRED DOCUMENT HAS LAPSED (S8) ----
     THE READING IS THE OVERVIEW'S OWN — contractDocuments and
     obligationDocState, the same pair the contract's "Documents they must
     hold" section draws and the Contracts filter narrows by — so the bell,
     the section and the filter cannot disagree about whether a certificate is
     in date.

     LAPSED ONLY, never "missing" and never "lapsing soon". A document that
     never arrived is the chase the row above already covers; one that is about
     to lapse is not news yet. This row is for cover that HAS stopped, which
     is the only one of the three where something a business was relying on is
     no longer true.

     ONE ROW PER CONTRACT, however many of its certificates have lapsed: the
     row's job is to get somebody onto that contract, and three rows about one
     supplier would push three other contracts off the list.

     READ WITHOUT WRITING — contractDocuments reads c.obligations raw. */
  if(typeof window.contractDocuments==='function' && typeof window.obligationDocState==='function'){
    cs.forEach(c=>{
      let lapsed=[];
      try{ lapsed=(contractDocuments(c)||[]).filter(o=>obligationDocState(o)==='lapsed'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (44)', _); lapsed=[]; }
      if(!lapsed.length) return;
      const d=String(lapsed[0].desc||'');
      const desc=d.length>70?d.slice(0,69)+'\u2026':d;
      const text=lapsed.length>1
        ? i18tn('al_cert_more',lapsed.length-1,{desc,n:lapsed.length-1})
        : i18t('al_cert_single',{desc});
      push('cert-lapsed',c,text,
        ()=>{ openWorkspace(c.id); if(window.roomGoTab) try{ roomGoTab(c,'terms'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (45)', _);} }, { late:true });
    });
  }
  /* A COLLEAGUE ASKED FOR A CONTRACT (see the kind). The door is the
     Requests page with that request lit (intakeGoTo). */
  try{
    if(typeof window.intakeAlertRows==='function') intakeAlertRows().forEach(r=>{
      const who=String((r.by&&r.by.name)||'').trim();
      let age=''; try{ age=(typeof window.ikAgeWords==='function')?ikAgeWords(r):''; }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (46)', _); age=''; }
      push('request',null,i18t('al_request',{title:String(r.title||'')}),
        ()=>{ if(window.intakeGoTo) intakeGoTo(r.id); else setView('intake'); },
        { sub:[who?i18t('al_request_by',{who}):'', age].filter(Boolean).join(' \u00b7 ') });
    });
    /* A DRAFT SENT BACK TO ITS ASKER, AND A CHANGE THEY ASKED (2 Dec 2026): the same kind, to whoever it waits on
       (intakeCheckRows), gone once answered */
    /* A REQUEST YOU HOLD, PAST ITS DRAFTING TARGET (owner, 2 Dec 2026) */
    if(typeof window.intakeLateHeldRows==='function') intakeLateHeldRows().forEach(r=>{
      push('request',null,i18t('al_ik_late',{title:String(r.title||''),n:(typeof intakeTargets==='function'?intakeTargets().draft:5)}),
        ()=>{ if(window.intakeGoTo) intakeGoTo(r.id); else setView('intake'); }, { rid:r.id, late:true });
    });
    if(typeof window.intakeCheckRows==='function') intakeCheckRows().forEach(r=>{
      push('request',null,i18t(r._check==='ask'?'al_ik_check':r._check==='q'?'al_ik_q':'al_ik_change',{title:String(r.title||'')}),
        ()=>{ if(window.intakeGoTo) intakeGoTo(r.id); else setView('intake'); }, { rid:r.id });
    });
    /* AND A DRAFT A LANE MADE FOR THIS READER (4 Oct 2026): the same kind,
       to the draft's owner only, until it leaves Drafting. The door is the
       draft's Overview where the book holds it — where a new draft lands and
       where its reading is said — else the request. */
    if(typeof window.intakeLaneDraftRows==='function') intakeLaneDraftRows().forEach(r=>{
      const c=(state.contracts||[]).find(x=>x&&String(x.id)===String(r.contractId))||null;
      const who=String((r.by&&r.by.name)||'').trim();
      push('request',c,i18t('al_lane_draft',{title:String(r.title||'')}),
        ()=>{ if(c && window.openWorkspace){ openWorkspace(c.id); if(window.roomGoTab) try{ roomGoTab(c,'terms'); }catch(_){ globalThis.hatiQuiet?.('app:buildAlerts (47)', _);} }
          else if(window.intakeGoTo) intakeGoTo(r.id); else setView('intake'); },
        { sub:[i18t('al_lane_draft_sub',{lane:String(r.lane||'')}), who?i18t('al_request_by',{who}):''].filter(Boolean).join(' \u00b7 '), lane:true, rid:r.id });
    });
  }catch(e){ globalThis.hatiQuiet?.('app:buildAlerts (48)', e);}
  /* ---- EMAIL ISN'T SET UP (owner-ruled 24 Aug 2026: it moves here) ----
     ADMIN ONLY, and that is the whole of why it is not simply the old banner
     re-parented: an Editor could not act on it, so on their screen it was a
     permanent amber strip about somebody else's job. An admin can fix it in
     one press, and the row is that press.

     ASKED THE SAME WAY THE BANNER ASKED IT — emailOff(), the one reading —
     so the panel and the settings page can never disagree about whether mail
     is configured. */
  try{
    if(typeof emailOff==='function' && emailOff()
       && typeof isAdmin==='function' && isAdmin()){
      push('email-off',null,i18t('home_email_not_setup'),
        ()=>{ if(window.openSettingsAt) openSettingsAt('build','outbox'); else setView('team'); });
    }
  }catch(e){ globalThis.hatiQuiet?.('app:buildAlerts (49)', e);}
  /* A NUMBER THIS READER ASKED TO WATCH, once its line is crossed (Home's
     board, 3 Oct 2026). The rule and the reading are the board's own
     (hbWatchAlerts); the press lands on that figure's dig-in. */
  try{
    if(typeof window.hbWatchAlerts==='function') hbWatchAlerts().forEach(w=>push('watch',null,w.text,w.go));
  }catch(e){ globalThis.hatiQuiet?.('app:buildAlerts (50)', e);}
  /* A WATCH JAMBO KEPT FOR THIS READER HAS FIRED (21 Oct 2026, js/jambopress.js):
     the same kind as the Board's watched number — something this reader asked
     to be told — one row per watch until pressed; the press lands on the thing */
  try{
    if(typeof window.watchesFired==='function') watchesFired().forEach(w=>{
      const c=(w.fired&&w.fired.cid||w.contractId)&&typeof getContract==='function'?getContract(w.fired.cid||w.contractId):null;
      push('watch',c,watchFiredWords(w),()=>watchGo(w.id),{ sub:i18t('wt_bell_sub',{ what:watchWords(w) }), fired:true });
    });
  }catch(e){ globalThis.hatiQuiet?.('app:buildAlerts (51)', e);}
  try{
    if(typeof window.hbGiftAlerts==='function') hbGiftAlerts().forEach(g=>push('gift',g.c,g.text,g.go));
  }catch(e){ globalThis.hatiQuiet?.('app:buildAlerts (52)', e);}
  try{
    if(typeof window.stAsksOpen==='function') stAsksOpen().forEach(a=>
      push('settings-ask',null,i18t('al_settings_ask',{who:a.byName||'',what:a.what}),
        ()=>{ if(window.openSettingsAt) openSettingsAt('company','ask:'+a.id); }, { sub:a.why||'' }));
    if(typeof window.stArDue==='function'&&stArDue()){ const n=stArCount();
      push('access-review',null,i18t('al_access_review',{q:stArLabel(state.accessReview.quarter)}),
        ()=>{ if(window.openSettingsAt) openSettingsAt('company'); if(window.settingsGoPage) settingsGoPage('sheet'); }, { sub:i18t('st_ar_need_sub',{n:n.done,total:n.total}) }); }
    if(typeof window.stAsksAnswered==='function') stAsksAnswered().forEach(a=>
      push('settings-answer',null,i18t(a.status==='done'?'al_settings_done':'al_settings_no',{what:a.what}),
        ()=>{ if(window.stAskSeen) Promise.resolve(stAskSeen(a.id)).catch(err => globalThis.hatiQuiet?.('app:buildAlerts (53)', err)); setView('team'); }, { sub:a.note||'' }));
  }catch(e){ globalThis.hatiQuiet?.('app:buildAlerts (54)', e);}
  /* FINDINGS ON THE MAP (Explorer stage 4): a hand-off lands here until it is answered or opened (flow rule 3) */
  try{
    if(typeof window.igFindingsOwed==='function'){ const o=igFindingsOwed(), title=id=>{ const f=window.igFinding&&igFinding(id); return (f&&f.title)||''; };
      o.asked.forEach(s=>push('finding-ask',null,i18t('al_finding_ask',{ who:s.from.name||'', x:title(s.findingId) }),()=>igFindingGo(s.findingId),{ sub:s.ask||'' }));
      o.sent.forEach(s=>push('finding-sent',null,i18t('al_finding_sent',{ who:s.from.name||'', x:title(s.findingId) }),()=>igFindingGo(s.findingId)));
      o.answered.forEach(s=>push('finding-answer',null,i18t('al_finding_answer',{ who:s.to.name||'', x:title(s.findingId) }),()=>igFindingGo(s.findingId))); }
  }catch(e){ globalThis.hatiQuiet?.('app:buildAlerts (55)', e);}
  try{
    const meS=(typeof currentUser==='function')?currentUser():null;
    (meS&&Array.isArray(meS.streamNews)?meS.streamNews:[]).forEach(n=>{
      const f=(typeof FOLDERS==='object'&&FOLDERS&&FOLDERS[n.fid])||{ name:n.fid };
      /* every act told on a private stream (Deep Check R2-6, R2-7): a self-add, a removal, a switch-off, a password
         reset; one kind, its own words; the press goes to the stream only where the reader may still open it */
      const who=(n.who&&n.who.name)||'', by=(n.by&&n.by.name)||'';
      const meId=meS&&String(meS.id||'');
      const words=n.act==='remove'?i18t(n.who&&String(n.who.id)===meId?'al_stream_remove_you':'al_stream_remove',{who,by,name:f.name})
        :n.act==='off'?i18t('al_stream_off',{by,name:f.name})
        :n.act==='reset'?i18t('al_stream_reset',{who,by,name:f.name})
        /* a template moved out of the stream by an admin (owner, 30 Nov 2026) */
        :n.act==='tplout'?i18t(n.to?'al_stream_tplout':'al_stream_tplout_none',{by,name:f.name,tpl:(n.tpl&&n.tpl.name)||'',to:((typeof FOLDERS==='object'&&FOLDERS&&FOLDERS[n.to])||{ name:n.to||'' }).name})
        :i18t('al_stream_self',{who,name:f.name});
      push('stream-self',null,words,()=>streamNewsSeen(n.fid,n.open!==false));
    });
  }catch(e){ globalThis.hatiQuiet?.('app:buildAlerts (56)', e);}
  try{
    if(typeof window.mineNotesDue==='function') mineNotesDue().forEach(n=>{
      const c=n.contractId&&typeof getContract==='function'?getContract(n.contractId):null;
      push('note-due',c,i18t('al_note_due',{t:n.title}),()=>{ if(window.myNotesOpen) myNotesOpen(n.id); });
    });
  }catch(e){ globalThis.hatiQuiet?.('app:buildAlerts (57)', e);}
  try{
    if(typeof window.lessonWeekDue==='function' && lessonWeekDue()) push('week-walk',null,i18t('al_week_walk'),()=>{ if(window.lessonWeekStart) lessonWeekStart(); });
  }catch(e){ globalThis.hatiQuiet?.('app:buildAlerts (58)', e);}
  try{
    if(typeof window.nbDueDocs==='function') nbDueDocs().forEach(d=>{
      push('nb-due',null,i18t('al_nb_due',{t:d.name}),()=>{ if(window.nbOpen) nbOpen(d.id); });
    });
  }catch(e){ globalThis.hatiQuiet?.('app:buildAlerts (59)', e);}
  /* THE ORDER IS APPLIED ONCE, HERE — see ALERT_KINDS. Sorted at the end rather
     than by rearranging the sweeps above, because the sweeps are grouped by
     what they have to READ (one pass over the book per question, several of
     them sharing hmDashSlices) and reordering them to suit the panel would cost
     the readings, not just the rows. */
  out.sort((a,b)=>alertRank(a.kind)-alertRank(b.kind));
  return out;
}
/* THE DOT COUNTS WHAT THE PANEL WOULD SHOW, and it is not cleared by looking.
   Clearing on "you opened the panel" trains people to glance and dismiss, which
   is exactly how the hard-coded dot below it became invisible. It clears when
   the underlying thing is actually dealt with — an answer given, an approval
   made, a signature taken — because that is what keeps the number worth
   reading. Nothing anywhere marks an alert as seen. */
function alertCount(){ try{ return window.counterNeedsCount?counterNeedsCount():0; }catch(e){ globalThis.hatiQuiet?.('app:alertCount', e); return 0; } }
/* ---- INSIGHTS NO LONGER SUPPRESSES THIS PANEL (owner-reported, 13 Aug 2026)
   It used to answer true on 'intel', which DISABLED both header buttons there.
   The reason was real when it was written and is not any more: the panel was a
   COLUMN then, and two right-hand columns — this one and the Intelligence
   dock — would have fought for the same width. It is a slide-over now. It
   takes no width from anything; it lies over the page like every other layer.

   THE PRODUCT ALREADY ACCEPTED THAT ON THIS VERY PAGE: the Copilot panel
   slides over the same space on Insights and was never suppressed. One layer
   allowed and its twin refused was the inconsistency.

   AND THE COST WAS NOT ONLY A DEAD BUTTON. The alert badge is hidden while
   suppressed, so a reader on Insights could not see that nine things were
   waiting on them, with nothing on screen to say why the number had gone.

   Kept as a predicate rather than deleted: it is asked in three places, and a
   page that genuinely cannot host a layer may exist one day.

   ---- AND ONE DID, FOR A DAY — REVERSED IN PLACE 2 Sep 2026 ----
   (owner-asked, off a screenshot with the shell bar's four doors ringed: "the
   sliding panels should not be hidden or muted when in the editor page".)

   THE CLAUSE EDITOR WAS THAT PAGE ON 1 Sep, and the diagnosis was right: it
   mounted at z-index 54 while this drawer sits at 46, so a press put a panel
   up BEHIND the page — a live control that appears to do nothing. What was
   ALSO true, and is the half that settles it: the Copilot door was never
   greyed at all, so it was doing exactly that in silence on the same page.

   RAISING THE DRAWER WAS WEIGHED AND REFUSED THEN, for a good reason — it sits
   below the Copilot panel deliberately, and lifting it over the editor lifts
   it over Copilot too. THE ANSWER IS THE OTHER DIRECTION: the PAGE went under
   both panels (z-index 38, see clauseEditorCss), so the whole stack keeps its
   own order and a slide-over covers this page exactly as it covers every other
   page in the product. The doors are live because the press now WORKS, which
   is the only honest way to un-grey a control.

   SO NOTHING ANSWERS TRUE AGAIN, and the predicate is kept rather than deleted
   for the reason it was kept the first time: it is asked in three places —
   openPanel (the press stops), applyPanelLayout (an open panel goes away
   rather than sitting behind the page) and updateAlertBadge (both buttons
   dead, each with its reason) — and a page that genuinely cannot host a layer
   may exist one day. ap_alerts_not_here and ap_activity_not_here are NOT stale
   and are deliberately left wired: they are what that machinery would print,
   and they sat exactly here, unreachable, between 13 Aug and 1 Sep. A second
   suppressor would want its own words anyway — these name the page that took
   the space, and today there is none. */
function panelSuppressed(){
  return false;
}
/* ---- THE CHAT DOOR (owner-ruled 31 Aug 2026) ----
   *"means to access the notes in the side panel should have its own door called
   Chat which should be accessed via a symbol ... between copilot and alerts."*

   WHICH CONTRACT IT OPENS, named once so the door and the change's own Notes
   row cannot come to disagree: the contract the negotiation page is actually
   PAINTING first — redlineHeldId is recorded on the paint — then whatever was
   last opened anywhere. Read through window, the ES-module rule; on a stage
   without that module the fallback is the whole of it. */
function chatContractId(){
  /* ON HOME, THE CONTRACT ON THE PAPER (the one-page Home plan, stage 5): the
     Notes door stands on the paper's line, so it opens that contract's notes */
  try{ if(state.view==='dashboard'&&window.pdOnPaper&&pdOnPaper()&&window.pdContract){ const p=pdContract(); if(p) return p.id; } }catch(_){ globalThis.hatiQuiet?.('app:chatContractId (1)', _);}
  try{ if(window.redlineHeldId){ const id=redlineHeldId(); if(id) return id; } }catch(_){ globalThis.hatiQuiet?.('app:chatContractId (2)', _);}
  /* A CONTRACT IN FRONT, NOT THE LAST ONE OPENED (owner, 27 Oct 2026: "when
     you are not on a contract, the notes button should be not pressable").
     The Board with no paper, a list, Settings: no contract is in front, so
     there is no conversation to read — state.activeId is sticky and used to
     answer here, which is how the Board showed another page's notes. The room
     by name and the phone's contract screen still answer with it. */
  try{ const v=window.state&&state.view; const phone=typeof window.mPhone==='function'&&window.mPhone();
    if(v==='workspace'||v==='doc'||phone) return (window.state&&state.activeId)||null; }catch(_){ globalThis.hatiQuiet?.('app:chatContractId (3)', _);}
  return null;
}
/* IT IS DEAD WHERE PRESSING IT WOULD DO NOTHING, with the reason on its hover —
   the product's own rule, grey where it can be known before the press.

   ONE WAY IT CAN BE DEAD: no contract is open, so there is no conversation to
   read.

   ---- IT HAD A SECOND, AND IT IS REVERSED IN PLACE 2 Sep 2026 ----
   (owner-asked: "the sliding panels should not be hidden or muted when in the
   editor page".) The clause editor covering the page used to kill this door,
   because a press would have opened a panel behind it — a live control that
   appears to do nothing. The diagnosis was right and the remedy has moved: the
   PAGE now sits under both slide-overs (z-index 38, see clauseEditorCss), so
   the press works there like anywhere else and there is nothing to grey.
   ng_chat_not_here IS stale — this door's branch is gone rather than merely
   unreachable, so the key is left inert in both dictionaries. That differs
   from the bell's and Activity's two sentences, which stay wired to the
   suppression machinery panelSuppressed keeps armed.

   IT KEEPS ITS OWN READING rather than borrowing panelSuppressed, deliberately:
   the state that survives is about whether there is a conversation at all,
   which is nothing to do with layers. */
let _chatInFront=null;
function paintChatDoor(){
  const id=chatContractId();
  /* LEAVING A CONTRACT TAKES ITS NOTES WITH IT: a drawer still showing the
     notes of the contract you just left, on the Board or a list, is the fault
     the owner photographed, so it is put away here, on the same beat as every
     view change and face turn; the panel's own Notes tab repaints grey with
     the reason (panelTabsPaint). ONLY ON LEAVING: a door that names its
     contract — the bell's note alerts, Jambo's reply, a filed change's note —
     opens that contract's notes from anywhere and they stay (window-drag-verify
     5 caught the wider rule closing them). */
  const was=_chatInFront; _chatInFront=id||null;
  if(!id&&was&&state.panelOpen&&panelFace()==='notes'&&String((state.notesFor||{}).contractId||'')===String(was)){ try{ closeContextPanel(); }catch(_){ globalThis.hatiQuiet?.('app:paintChatDoor (1)', _);} }
  try{ if(state.panelOpen&&document.getElementById('panel-tabs')) panelTabsPaint(panelFace()); }catch(_){ globalThis.hatiQuiet?.('app:paintChatDoor (2)', _);}
  const btn=document.getElementById('hdr-chat'); if(!btn) return;
  const dead=!id;
  btn.disabled=dead;
  btn.setAttribute('aria-disabled',dead?'true':'false');
  /* ---- AND THE MARK SAYS SOMEBODY HAS NAMED YOU ---- (owner-asked 2 Sep 2026)
     The count is the negotiation module's own reading, asked through window
     because that is where notes live; a stage without it answers 0 rather than
     throwing, which is the safe direction for a decoration.

     THE COUNT SURVIVES A SHUT DOOR, for the reason the bell's own does: a
     number that vanishes says "nobody has asked you anything", which is false,
     where a dimmed one says "you cannot get to it from here" — and that is what
     the tooltip explains. The dot is inside the button, so the disabled
     treatment dims it with the icon.

     IT COUNTS THIS CONTRACT ONLY, said out loud, because this door opens this
     contract's conversation: a number that included other agreements would
     press through to the wrong one. Somebody who names you on a contract you
     are not looking at is not marked here. */
  let n=0;
  try{
    const c=id&&window.state&&(state.contracts||[]).find(x=>x&&String(x.id)===String(id));
    if(c&&window.negoMentionsWaiting) n=negoMentionsWaiting(c)||0;
  }catch(_){ globalThis.hatiQuiet?.('app:paintChatDoor (3)', _); n=0; }
  const dot=document.getElementById('hdr-chat-dot');
  if(dot){ dot.textContent=n>9?'9+':String(n); dot.hidden=!n; }
  btn.title=!id?i18t('ng_chat_none')
    :n?i18tn('ng_chat_at_n',n,{n})
    :i18t('ng_chat_title');
}
let _alBadgeQ=false;
function updateAlertBadge(){
  /* Painted on the same beat, and for the same reason: this runs on every view
     change and every save, which is exactly when the answer can have moved. The
     clause editor opens without a view change, so it calls this itself on the
     way in and on the way out. */
  try{ paintChatDoor(); }catch(_){}
  const dot=document.getElementById('hdr-notify-dot');
  const btn=document.getElementById('hdr-notify');
  const off=panelSuppressed();
  if(btn){ btn.disabled=off; btn.style.opacity=off?'.45':''; }
  /* THE COUNT WAITS FOR A QUIET MOMENT (the rest of Round A, 23 Oct 2026): the bell counts the one
     desk now (alertCount → counterNeedsCount), which walks the book, so it is worked out when the page
     is idle — never inside a page switch (home-speed: Board ⇄ Paper). One count per quiet moment, however
     many times it is asked for meanwhile. */
  if(_alBadgeQ) return; _alBadgeQ=true;
  const paint=()=>{ _alBadgeQ=false;
    if(dot){
      const n=alertCount();
      dot.textContent=n>9?'9+':String(n);
      /* NOTHING WAITING, NOTHING DRAWN. The dot it replaces was hard-coded markup
         — always on, counting nothing — and an always-on badge is one people
         learn to ignore, which is exactly what had happened to it.

         BUT A SUPPRESSED DOOR IS NOT AN EMPTY QUEUE, and this used to hide the
         count for that too (`!n||off`). The note above panelSuppressed lists that
         as one of the COSTS of the Insights suppression, in its own words: a
         reader could not see that nine things were waiting on them, with nothing
         on screen to say why the number had gone. The clause editor leaves the
         shell bar on screen, so the bell is in front of the reader the whole
         time — and a number that vanishes says "nothing is waiting", which is
         false, where a dimmed one says "you cannot get to this from here", which
         is true and is what the tooltip explains. The dot is INSIDE the button,
         so the opacity below dims it along with the icon: one object, greyed. */
      dot.hidden=!n;
      /* the one panel button says what it opens, then the count (owner picked "The SAP Way", 9 Nov 2026) */
      if(btn) btn.title=off?i18t('ap_alerts_not_here')
        :i18t('sh_panel_title')+' · '+(n?i18tn('sh_alerts_n',n,{n}):i18t('sh_alerts_none'));
    }
    /* ---- GREEN IS NEWS, AND THE HEADER BELL CARRIES IT NOW ----
       The owner asked for a bell that turns green and blinks when the counterparty
       signals they are ready (23 Aug 2026), and it was built on the negotiation
       page's FLOATING bell. That bell went the same day — "I do not want anything
       floating over the page" — so the treatment moves here rather than being
       lost with the button.
       IT BORROWS THE ROWS' OWN READING. buildAlerts already stamps `news` on a
       cp-ready row from rlBellIsNews, so the bell and the row it opens onto
       cannot say different things about one signal — which is the whole reason
       that flag exists. AMBER IS UNTOUCHED: the count still says what is owed and
       still clears when the WORK does, never when you look at it. */
    if(btn){
      let news=false;
      try{ news=buildAlerts().some(a=>a && a.news); }catch(_){ globalThis.hatiQuiet?.('app:paint', _); news=false; }
      btn.classList.toggle('is-news', !!news && !off);
    }
    /* A DISABLED CONTROL WITH A REASON, not a live one that does nothing. */
  };
  if(typeof requestIdleCallback==='function') requestIdleCallback(paint,{ timeout:400 }); else setTimeout(paint,40);
}
/* ---- THE SHELL'S THREE DOORS, RE-ASKED ---- (owner-asked 1 Sep 2026)
   The clause editor opens and closes without a view change, so nothing on the
   ordinary beat re-asks panelSuppressed for it. This is what it calls on the
   way in and on the way out, and it is ONE call rather than three so a fourth
   thing that reads the predicate joins here rather than at two call sites.

   updateAlertBadge paints the bell, the activity button and (on its first line)
   the Chat door. applyPanelLayout is the other half and is not optional: a
   panel that was ALREADY OPEN when the page mounted would otherwise sit behind
   it, visible to nobody and holding the keyboard. It writes no state of its
   own — state.panelOpen is the reader's choice and is untouched — so the panel
   simply comes back when the page closes.

   ORDER: on the way in this runs before the editor takes focus, so releasing
   the panel's focus trap cannot steal the caret from the page that is
   arriving. */
function paintShellDoors(){
  try{ updateAlertBadge(); }catch(_){ globalThis.hatiQuiet?.('app:paintShellDoors (1)', _);}
  try{ applyPanelLayout(); }catch(_){ globalThis.hatiQuiet?.('app:paintShellDoors (2)', _);}
}
/* ---------- THE SIDEBAR, COLLAPSED TO ITS ICONS ----------
   256px of doors down to a 64px rail, giving 192px back to whatever is on the
   page. The words move to each button's `title`; nothing is dropped and
   nothing is reordered, so the rail is the same sidebar read at a glance
   rather than a different one.

   A CHOICE, REMEMBERED — NOT A BREAKPOINT. It is tempting to collapse this
   automatically on a narrow window, and it would be wrong: a sidebar that
   folds itself while you are reading has moved every door you were aiming at,
   for a reason you did not ask for and cannot see. Whoever needs the width
   takes it, and it stays taken until they say otherwise. Per browser, like
   the redline split and the document type size. */
const RAIL_KEY = 'hati.v1.railCollapsed';
/* OPEN IS THE DEFAULT (owner-approved render, 20 Aug 2026 — this REVERSES
   "collapsed is the default"): the SAP treatment shows the menu with its
   words, and the render the owner approved has the sidebar open. This only
   ever decides screens ABOVE the 1500 line — below it navDrawerActive() wins
   and the strip stays a 64px rail whatever this answers, exactly as before.
   A stored value always wins — `null` means "never chosen", not "chose no" —
   so anybody who had already collapsed it keeps their rail. */
/* ---- THE MENU IS ALWAYS ON THE SCREEN (owner, 12 Oct 2026: "delete the
   highlighted button functionality for excluding the nav panel") ----
   The ☰ that took the whole menu off the screen (W-1, 7-8 Oct) is GONE, and
   with it the remembered choice: a reader who had hidden the menu would
   otherwise be left with no door back, so the stored key is cleared once.
   The rail's own foot row (Collapse menu, and below the float line the
   floating menu) is the one control the menu has. */
const NAV_HIDE_KEY = 'hati.v1.navHidden';
try { if (typeof localStorage !== 'undefined') localStorage.removeItem(NAV_HIDE_KEY); } catch(e){ globalThis.hatiQuiet?.('app:load (2)', e);}
function railCollapsed(){
  try { const v = localStorage.getItem(RAIL_KEY); return v === null ? false : v === '1'; }
  catch(e){ globalThis.hatiQuiet?.('app:railCollapsed', e); return false; }
}
function applyRail(){
  const shell=document.getElementById('app-shell'); if(!shell) return;
  /* The rail's LOOK is on below the line whatever the reader chose, because
     down there the sidebar is a 64px strip by construction. The stored choice
     is read, not written — see railCollapsed — so it is waiting unchanged when
     they are back on a wide screen. */
  /* ---- THE MENU'S PLACE IS THE BAR'S (the owner picked "The SAP way",
     18 Oct 2026; was "Desk tabs") ---- on a computer the left menu is not
     drawn: every page is reached through Jambo's box (its "/" lists the
     places), and the bar reads ‹ · Ha · the page's name, which opens Recent
     (js/views/counter.js). The Ha mark is Home. The phone keeps its own
     screens. */
  const desk=!!(window.deskShellOn&&window.deskShellOn());
  shell.classList.toggle('dk-shell',desk);
  { const nav=document.getElementById('side-nav'); if(nav&&nav.style) nav.style.display=desk?'none':'flex';
    const mark=document.getElementById('dk-mark'); if(mark) mark.hidden=!desk;
    if(window.deskBarPaint) try{ deskBarPaint(); }catch(_){ globalThis.hatiQuiet?.('app:applyRail', _);} }
  if(desk){ shell.classList.remove('rail'); if(shell.style) shell.style.gridTemplateColumns='0px minmax(0,1fr)';
    if(typeof window!=='undefined' && window.rlLayoutResizer) window.rlLayoutResizer(document);
    syncViewHeight(); return; }
  const on=railCollapsed()||navDrawerActive();
  shell.classList.toggle('rail',on);
  /* The columns are set inline in index.html, so they are answered inline
     here — a stylesheet rule would lose to the attribute it is arguing with.

     BELOW THE LINE THE SIDEBAR IS NOT A COLUMN AT ALL — it is position:fixed
     (index.html, the max-width:1499px block) — but THE TRACK STAYS AT 64px,
     which is the whole design: the strip sits in that track at rest, and when
     it opens it widens OVER the page, so the page's own width never changes.
     The track used to collapse to 0px and the sidebar was reached from a menu
     button in the header. That is right at 390px and wrong at 1280, where
     there is ample room for the icons and hiding every door behind a press is
     a worse trade than the 64px.

     None of this is a second opinion about the rail — the rail is still the
     reader's own remembered choice and comes straight back when the window
     does. */
  /* THE OPEN COLUMN READS THE TOKEN, NOT A NUMBER TYPED HERE. It was 256 in
     this one line and 240 in the shell's own grid, which is two answers to one
     question waiting to disagree; --nav-w is the single one. */
  if(shell.style) shell.style.gridTemplateColumns=
    (navDrawerActive()?'64px':(on?'64px':'var(--nav-w,240px)'))+' minmax(0,1fr)';
  paintRailToggle();
  /* THE PAGE HAS TO BE TOLD. The negotiation panel writes its own column
     widths from a measurement (rlLayoutResizer) — it solves how much the round's
     queue may take before the contract loses its measure — and 192px arriving
     or leaving changes that answer. Without this the queue stays at whatever
     width the old window justified until something else forces a repaint. */
  if(typeof window!=='undefined' && window.rlLayoutResizer) window.rlLayoutResizer(document);
  syncViewHeight();
}
/* THE TOGGLE DESCRIBES THE WORDS, NOT THE TRACK. It used to be painted from
   the rail's LOOK, which below the line is on whatever happens — so a reader
   who had just floated the labels over the page was shown a chevron and a
   tooltip both offering to show them again. The one question this control
   answers is "are the labels up?": above the line that is the reader's stored
   choice, below it, whether the layer is open. */
function railLabelsShowing(){
  const nav=document.getElementById('side-nav');
  if(navDrawerActive()) return !!(nav&&nav.classList&&nav.classList.contains('open'));
  return !railCollapsed();
}
function paintRailToggle(){
  const btn=document.getElementById('cmd-rail'); if(!btn) return;
  const up=railLabelsShowing();
  btn.setAttribute('aria-pressed',up?'false':'true');
  /* The KEY is written alongside the text, not just the text. This tooltip
     flips with the rail's state, so a language switch that only rewrote
     data-i18n-title would leave the wrong half showing; and one that only
     set .title here would be reverted to English by the next repaint. Both
     are set together so whichever fires second still agrees. */
  const railKey=up?'sh_rail_hide':'sh_rail_show';
  btn.setAttribute('data-i18n-title',railKey);
  btn.title=i18t(railKey);
  /* THE CHEVRON POINTS THE WAY THE PRESS GOES, not the way the sidebar
     currently is. Pointing at the state rather than the act is how a toggle
     comes to describe the wrong half of itself. */
  /* the foot row's own words: "Collapse menu" / "Expand menu" (W-2) */
  const lab=btn.querySelector('.rf-label');
  if(lab){ const lk=up?'sh_rail_collapse':'sh_rail_expand'; lab.setAttribute('data-i18n',lk); lab.textContent=i18t(lk); }
}
function toggleRail(){
  /* ONE BUTTON, TWO JOBS, AND THE PAGE DECIDES WHICH. Below the line the
     sidebar is a floating layer, so this opens and closes it and the reader's
     stored preference is left alone — flipping a preference that the width is
     not honouring would silently change what they get back on a wide screen. */
  if(navDrawerActive()){
    const nav=document.getElementById('side-nav');
    setNavDrawer(!(nav&&nav.classList&&nav.classList.contains('open')));
    return;
  }
  try { localStorage.setItem(RAIL_KEY, railCollapsed()?'0':'1'); } catch(e){ globalThis.hatiQuiet?.('app:toggleRail', e);}
  applyRail();
}

/* PANEL_MIN_W / shellNarrow are GONE. They existed to fold the activity column
   away below 1200px, where the sidebar and the panel together ate 548px of the
   window and left the middle less room than the register's own table needs.
   The panel takes no width at all now — it is a layer over the page — so there
   is no width at which it has to be taken away, and a breakpoint that answers
   a question nobody asks any more is a breakpoint that will be believed by the
   next person to read it. */
/* ---- WHERE THE NAV STOPS TAKING WIDTH AND STARTS FLOATING ----
   Owner-asked, 13 Aug 2026, from a ThinkPad: expanding the sidebar squeezed
   every page. It cost the page 192px (256 expanded against the 64px rail), and
   nothing adapted — every layout rule in this product measures the WINDOW,
   while the page gets the window minus the sidebar. So opening the nav shrank
   the page by a fifth and the layout carried on as though it had not.

   THE NUMBER IS DERIVED, NOT PICKED, AND THE DERIVATION MOVED (24 Aug 2026).
   It was 1500: the dashboard's two side-by-side cards needed 1200px of page,
   and 1200 + a 256px column is 1456, rounded up so a 1440 laptop landed on the
   right side of it.

   BOTH HALVES OF THAT SUM CHANGED. The column is 240 now, and the dashboard is
   no longer two wide cards — it is four tiles across, which the enterprise
   design itself draws in 1040px of page (its whole console is 1280 wide with a
   240 column). So 1040 + 240 = 1280, and the line goes there: a 1280 laptop
   gets the open column and exactly the page width the design was drawn at, and
   a 1440 one — which is what this was rounded up for in the first place — gets
   it with room to spare rather than being handed a 64px rail.

   NOTHING BELOW THE LINE CHANGED. The rail, the floating layer, the untouched
   stored preference and the scrim all behave exactly as they did; only where
   the line sits moved.

   Below it the sidebar is the 64px rail, always, and opening it floats the
   labels OVER the page: the page never moves, so it is safe to have it
   collapsed by default. Above it, nothing changed — the rail is the reader's
   own remembered choice and expanding still pushes, which is what somebody
   with the room asked for. Their stored preference is never overwritten by
   the width; it simply is not honoured below the line, and comes straight back
   above it. */
/* ---- WHERE THE SIDEBAR STOPS PUSHING AND STARTS FLOATING ----
   REVISED TWICE IN TWO DAYS, and both revisions are owner reports from real
   machines. 25 Aug 2026, on a ThinkPad: "the sliding nav panel was supposed to
   slide over the page for [smaller] sized screens but now when i look in my
   thinkpad, the nav pushes the screen to the right." Then, the same day, on
   the other laptop: "when you open the nav panel it used to push the screen to
   the right and I still had enough room unlike the thinkpad. The new changes
   make that not possible anymore."

   SO THE LINE HAS TO SEPARATE TWO REAL LAPTOPS, and that is the whole of it.
   1536 caught them both, because a 15.6" 1920x1080 panel at Windows' usual
   125% scaling reports exactly 1536 CSS px — the boundary itself. It is 1440
   now: the ThinkPad floats, the wider panel keeps its push and still has
   1286px of page, which is 246 clear of the design's own 1040 console.

   IT WAS 1280 FOR A DAY BEFORE THAT AND THAT WAS WRONG TOO. The derivation
   looked sound — the design draws its console in 1040px of page with a 240px
   column, a push costs 176px, so a push is "safe" from 1280 up — and it
   ANSWERED THE WRONG QUESTION. That arithmetic asks *does the design still
   fit*. The line has to answer *is this a screen where giving up 176px of page
   is felt*, and those are not the same question.

   DERIVED FROM THE SUPPORTED SET, per the owner's own ruling that the line
   comes from "the screen sizes HaTi is built for", never from a monitor.
   laptops-verify names five, and what a push leaves of the page at each:

       1280  ThinkPad, 1080p @150%   ->  1030   floats
       1366  1366x768                ->  1116   floats
       1440  MacBook                 ->  1190   floats
       1536  1080p @125%             ->  1286   PUSHES
       1920  1080p @100%             ->  1670   PUSHES

   MOVE THE SET, NOT THIS NUMBER: if a size is ever added, this follows from
   laptops-verify's list rather than being re-guessed. And index.html's
   `max-width` block must move with it — it has to match this `<=` exactly. */
/* ---- THE BREAKPOINT RUNGS ---- (25 Aug 2026)
   MEASURED: 30 distinct widths across the product's media queries. They are
   mostly ALREADY a ladder and simply were not named — 767/768, 899/900,
   1023/1024, 1439/1440 are max/min pairs of four rungs, which is the correct
   idiom for a query pair.

   AND A CSS TOKEN IS IMPOSSIBLE HERE, which is worth stating rather than
   discovering: `@media (max-width: var(--bp-tablet))` is not valid CSS — a
   media query is evaluated before custom properties are resolved. A
   :root block of --bp-* would have ZERO consumers by construction, which is
   the exact fault this whole design-system pass exists to fix. So the rungs
   are named HERE, for the JavaScript that asks the window the same questions
   the stylesheet asks, and the stylesheet's own numbers stay literal with
   these as the reference.

   THE VALUES THAT ARE GENUINELY BESPOKE STAY BESPOKE AND SAY SO:
   NAV_DRAWER_W is the float line and is NOT one of these — it was set from two
   of the owner's own laptops and moved three times in two days to get there.
   980 (the Key Terms stack) and 1023/1024 (the negotiation grid) are layout
   limits of their own components, not device classes. */
const BP = { phone: 480, tablet: 768, laptop: 1024, desk: 1440, wide: 1800 };

const NAV_DRAWER_W = 1440;
function navDrawerActive(){
  return typeof innerWidth === 'number' ? innerWidth <= NAV_DRAWER_W : false;
}
/* TWO QUESTIONS THAT USED TO SHARE ONE ANSWER. "Is the sidebar a floating
   layer?" moved from 900 to 1500; "has the header run out of room for the
   language words?" did not move at all — at 1280 that header is not crowded,
   and the stylesheet's own rule for the toggle-in-the-sidebar is still written
   at 899. Letting placeLanguageSwitch keep asking navDrawerActive would have
   posted the toggle into the sidebar on every laptop, styled by a rule that
   does not apply there. */
const NAV_HEADER_TIGHT_W = 900;
function navHeaderTight(){
  return typeof innerWidth === 'number' ? innerWidth < NAV_HEADER_TIGHT_W : false;
}
/* THE PANEL IS A LAYER, NOT A COLUMN.

   It used to be a grid track, and this function wrote #body-grid's columns to
   open and close it — so opening Activity took 292px off the page, re-wrapped
   every line of the contract underneath it and moved whatever the reader was
   looking at sideways. It is a slide-over now (index.html, beside the Copilot
   it copies), and this function only says open or shut.

   Two things follow from that. The grid is never touched again — it has one
   track written into the markup, so nothing here can reshape the page. And the
   narrow-window suppression is gone: it existed because 292px is a column a
   small window cannot spare, and a layer costs no width at all. The panel
   opens at every size now, capped at 88vw so it can always be closed. */
function applyPanelLayout(){
  const panel=document.getElementById('context-panel');
  const scrim=document.getElementById('panel-scrim');
  /* A DRAWER THAT WENT DROPS WHAT IT WAS HOLDING: whatever the Notes face had
     pinned (the words a comment was about, the change just filed) is let go
     and its waiter told nothing happened. Asked through window — the reading
     lives with the notes. */
  if(!state.panelOpen){ try{ if(window.rlNotesPanelClosed) rlNotesPanelClosed(); }catch(_){} }
  if(!panel||!panel.classList) return;
  /* THE SUPPRESSION IS ASKED, NOT REPEATED. This line carried its own copy of
     `state.view!=='intel'` — the same rule panelSuppressed answers — so the
     two could disagree, and did: relaxing the predicate alone would have left
     the buttons live and the panel still refusing to open. One question, one
     place that answers it. */
  const show = !!(state.panelOpen && !panelSuppressed());
  panel.classList.toggle('open',show);
  panel.setAttribute('aria-hidden',show?'false':'true');
  /* ---- THE PANEL SAYS WHICH FACE IT IS SHOWING (Young ruled 3 Oct 2026) ----
     One element, three faces, and until now one width for all three — so the
     notes face could not be widened without dragging Activity and Alerts with
     it. The face is written here rather than at each door because BOTH doors
     (openPanel and openNotesPanel) set the face and then call this, so a third
     door added tomorrow inherits it. It is an ATTRIBUTE and not a class: the
     width rule then scores (1,1,0) against the base rule's (1,0,0) and wins by
     weight, so nothing needs !important — the fix-by-scope rule.
     The precedent is already in this product: the notes face owns its own
     LAYOUT for the same reason (see `pb-flow` in renderContextPanel), because
     it is a list AND a box where the other two are one list. */
  panel.dataset.face = panelFace();
  /* ---- AS WIDE AS JAMBO'S PANEL, EVERY FACE THE SAME (owner, 20 Oct 2026:
     "Make the side panels as wide as the jambo side panel and make the notes
     tab the same size") ---- The width of the Jambo panel on screen (Home's,
     beside a list, Import's, Settings', the Calendar's), else its resting
     width; both width tokens take it, so Notes no longer differs. */
  if(show){
    const jw=panelJamboWidth();
    panel.style.setProperty('--shell-panel-w',jw+'px');
    panel.style.setProperty('--shell-panel-notes-w',jw+'px');
  }
  /* ---- NOTES DOES NOT DIM THE PAGE, AND THE OTHER TWO DO ----
     (owner-ruled 27 Aug 2026, following the clause panel's own rule: "do not
     shade the contract, it has to remain active".) A note is written while
     reading the change it is about, so the page behind stays lit, pressable and
     scrollable. THE SCRIM IS ALSO WHAT CLOSES THE PANEL ON AN OUTSIDE PRESS, so
     the notes face deliberately has no outside-press close either — the ✕ and
     Escape are its ways out, exactly as the clause panel's are. */
  /* ---- THE BLUR CAME AND WENT IN ONE NIGHT (11 Sep 2026): round three put a
     slight blur behind the drawer on the negotiation page at the owner's
     word, and round four took it off at the owner's word ("remove the blurry
     background please (reversal of what i asked before)"). The 27 Aug ruling
     stands on every page again: no shade, no outside-press close; the ✕ and
     Escape are the notes face's ways out. `notesBlurs` and `is-blur` are
     GONE, not stubbed. */
  /* ---- NOTES DIMS THE PAGE TOO NOW (owner, 20 Oct 2026: "when open the rest
     of the page should be dark similar to when you open the other tabs";
     reverses the 27 Aug and 11 Sep rulings above): every face shades the page
     behind, and a press outside closes the panel, as the other faces do. */
  if(scrim&&scrim.classList){
    scrim.classList.toggle('open',show);
    scrim.classList.remove('is-blur');
  }
  /* the bar's one panel button says whether the panel is showing */
  const btn=document.getElementById('hdr-notify');
  if(btn) btn.setAttribute('aria-expanded',show?'true':'false');
  /* ---- THE KEYBOARD STAYS IN THE PANEL WHILE IT IS UP ---- (25 Aug 2026)
     Every row in here is a DOOR — that is this panel's whole design — and Tab
     used to walk out of it into the page behind, where the rows the reader
     came to press are not. ONE PLACE, because this function is the single
     answer to "is the panel showing": openPanel, the bell, the swap and
     closeContextPanel all arrive here, so a trap wired at any one of them
     would be a trap the other three do not set. */
  if(show && !_panelTrap && typeof trapFocus==='function') _panelTrap=trapFocus(panel);
  else if(!show && _panelTrap){ try{ _panelTrap(); }catch(e){ globalThis.hatiQuiet?.('app:applyPanelLayout', e);} _panelTrap=null; }
}
/* One value: one panel, two contents, never two layers. */
let _panelTrap=null;
/* THE JAMBO PANEL'S WIDTH, read off the one on screen (not folded), else the
   width the list panel rests at (JL_W, 380) */
const PANEL_JAMBO_SEL=['#ig-dock','#ins-panel.is-jambo','#mig-side','#st-side','#cal-plan'];
function panelJamboWidth(){
  if(typeof document==='undefined') return 384;
  for(const sel of PANEL_JAMBO_SEL){
    const el=document.querySelector(sel);
    if(!el||!el.getClientRects||!el.getClientRects().length) continue;
    const w=Math.round(el.getBoundingClientRect().width);
    if(w>=240) return w;
  }
  return (typeof window!=='undefined'&&typeof window.JL_W==='number')?window.JL_W:384;   /* THE BRIEF: 384 (21 Oct 2026) */
}
function closeContextPanel(){
  if(!state.panelOpen) return;
  state.panelOpen=false; applyPanelLayout();
}
/* ---- A SWIPE TO THE RIGHT PUTS THE PANEL AWAY (owner picked "Glide over",
   22 Oct 2026) ---- A finger or pen dragged right across the panel carries it
   with the hand; let go past a third of its width, or flicked, and it goes
   the way it came (closeContextPanel, its own slide); short of that it
   settles back. A mouse is left to select text, and a press that starts on
   something typed into or pressed is never a drag. Armed once, on the
   document, and it reads the live panel at press time. */
const PANEL_SWIPE_SHUT=1/3, PANEL_SWIPE_FLICK=0.5, PANEL_SWIPE_START=8;
if(typeof document!=='undefined'&&!document._panelSwipe){
  document._panelSwipe=true;
  let sw=null;
  document.addEventListener('pointerdown',e=>{
    const panel=e.target&&e.target.closest?e.target.closest('#context-panel.open'):null;
    if(!panel||(e.pointerType!=='touch'&&e.pointerType!=='pen')) return;
    if(e.target.closest('input,textarea,select,button,a,[contenteditable="true"],[role="slider"]')) return;
    sw={ panel, id:e.pointerId, x0:e.clientX, y0:e.clientY, t0:performance.now(), dx:0, on:false };
  },true);
  document.addEventListener('pointermove',e=>{
    if(!sw||e.pointerId!==sw.id) return;
    const dx=e.clientX-sw.x0, dy=e.clientY-sw.y0;
    if(!sw.on){
      if(Math.abs(dy)>PANEL_SWIPE_START&&Math.abs(dy)>Math.abs(dx)){ sw=null; return; }   /* a scroll, not a swipe */
      if(dx<PANEL_SWIPE_START) return;
      sw.on=true; sw.panel.style.transition='none';
    }
    sw.dx=Math.max(0,dx); sw.panel.style.transform=`translateX(${sw.dx}px)`;
  },true);
  const let_go=e=>{
    if(!sw||e.pointerId!==sw.id) return;
    const s=sw; sw=null; if(!s.on) return;
    const w=s.panel.getBoundingClientRect().width||1, v=s.dx/Math.max(1,performance.now()-s.t0);
    s.panel.style.transition='';
    /* the inline place is let go in the same frame as the class, so the slide starts from the hand */
    s.panel.style.transform='';
    if(s.dx>w*PANEL_SWIPE_SHUT||(s.dx>30&&v>PANEL_SWIPE_FLICK)) closeContextPanel();
  };
  document.addEventListener('pointerup',let_go,true);
  document.addEventListener('pointercancel',let_go,true);
}
/* ---- TWO ICONS, TWO QUESTIONS, ONE PANEL ----
   The bell used to literally press the activity button (`document
   .getElementById('cmd-panel')?.click()`), so the two header icons did the same
   thing and the product had no way at all to say "these four things are waiting
   on you". They share the shell and differ only in content — and pressing one
   while the OTHER is showing swaps the content rather than closing the panel,
   which is what makes them read as two views of one thing.

   AT MODULE SCOPE AND EXPORTED SINCE 23 Aug 2026, because it grew a THIRD door:
   the negotiation page's floating bell now opens the alerts face rather than
   unfolding a stack of its own (owner-asked). It was a closure inside
   wireShell, which is exactly the shape that makes another module build its own
   half-copy — and two ways of opening one panel is how they come to disagree
   about what "open" means. */
/* THE BAR'S ONE PANEL BUTTON (owner picked "The SAP Way", 9 Nov 2026): open, it closes (PRESS IT AGAIN AND IT
   CLOSES); shut, it OPENS ON THE GUIDE, always (owner, 14 Nov 2026: "if you press the highlighted button, the
   landing page face is guide"; reverses "on Alerts when something waits, else the tab last used"). Alerts,
   Notes and Activity are the panel's own tabs, one press away; the button still wears the count. Where the
   tabs are not drawn (the phone's shell, panelTabsPaint) it opens as before, so Alerts is never out of reach. */
function panelDoorPress(){
  if(panelSuppressed()) return;
  if(state.panelOpen){ closeContextPanel(); return; }
  const tabs=(typeof deskShellOn==='function')?!!deskShellOn():true;
  /* THE GUIDE TAB IS GONE (P-38, owner 20 Nov 2026: "delete the guide since we have the nav panel"): the button opens on Alerts */
  if(tabs){ openPanel('alerts'); return; }
  let n=0; try{ n=alertCount(); }catch(_){ globalThis.hatiQuiet?.('app:panelDoorPress', _); n=0; }
  openPanel(n>0?'alerts':panelFace());
}
function openPanel(face){
  /* A PAGE MAY REFUSE TO HOST THE LAYER, and if one ever does, this is where
     the press stops — with both buttons disabled and a tooltip saying which
     page took the space (see panelSuppressed / updateAlertBadge), never a live
     control that does nothing. Nothing answers true today: Insights used to,
     and no longer does, because the panel stopped being a column. */
  if(panelSuppressed()) return;
  /* THE GUIDE LIVES IN THE NAV PANEL NOW (P-38): every door that asked for the Guide face (Jambo's "guide", "?", the
     Handbook's door) opens the nav pop-up in the middle (owner, 22 Nov 2026) — the same pages by stage, one door, no second list */
  if(face==='guide'){ if(state.panelOpen) closeContextPanel(); if(!document.getElementById('cmd-palette')) openCommandPalette(''); return; }
  const same=state.panelOpen&&panelFace()===face;
  setPanelFace(face);
  state.panelOpen=!same;
  applyPanelLayout();
  if(state.panelOpen){ if(face==='activity') refreshActivityFeed(true); renderContextPanel(); }
}
/* The floating nav — everything below NAV_DRAWER_W, which since 13 Aug 2026 is
   every laptop rather than only the phone. Restyling, not rebuilding: the same
   <aside> with the same buttons simply widens over the page instead of taking
   the width from it. Above the line this is never called. */
function setNavDrawer(open){
  const nav=document.getElementById('side-nav');
  const scrim=document.getElementById('nav-scrim');
  if(nav&&nav.classList) nav.classList.toggle('open', !!open);
  if(scrim) scrim.hidden = !open;
  /* The sidebar's own chevron is the door down here, so it has to answer for
     the state it just put the layer in. */
  paintRailToggle();
}
function closeNavDrawer(){ setNavDrawer(false); }
/* WHICH OF THE TWO THE PANEL IS SHOWING — 'activity' or 'alerts'. One panel,
   two contents; the heading says which, and pressing the other icon swaps it
   rather than opening a second layer. */
/* WHICH OF THE THREE THE PANEL IS SHOWING. Activity is the WORKSPACE, Alerts
   are the PERSON, and Notes are ONE CHANGE on one contract — three scopes, one
   shell, and the heading says which. A third content rather than a second layer
   (owner-ruled 27 Aug 2026): two panels arriving from the same edge is how they
   come to disagree about what "open" means, which is the fault openPanel was
   lifted to module scope to prevent. */
/* THE GUIDE (owner picked "Journey", 19 Oct 2026): a fourth face, every page
   in the order a contract lives (guidePanelHtml) — the same shell, no new door */
const PANEL_FACES = ['guide', 'alerts', 'notes', 'activity'];
/* JAMBO'S BOX AT THE PANEL'S FOOT (owner, 22 Oct 2026: "all side panels need
   to have jambo entry field at the bottom"): the one card on Guide, Alerts and
   Activity; Notes keeps its own box for the note. Words asked put the panel
   away and are asked in the ✦'s window (openAI {win}), the one conversation,
   answered there — a press on Send asks, never only fills a box. Built once. */
function panelAskPaint(face){
  const f=document.getElementById('panel-ask'); if(!f) return;
  /* EVERY FACE, Notes too (P-38: "Jambo's box at the foot of EVERY face (today Notes has none)") */
  f.hidden=false;
  if(!f.dataset.built){
    f.dataset.built='1';
    const ph=(typeof window.teachPh==='function')?window.teachPh(i18t('jl_ph_any')):i18t('jl_ph_any');
    const card=(typeof window.jamboCardHtml==='function')?window.jamboCardHtml.bind(window):(o=>`${o.field||''}${o.send||''}`);
    const send=(typeof window.jamboSendHtml==='function')?window.jamboSendHtml('data-panel-ask-go',i18t('int_ask'),{submit:true}):`<button type="submit" data-panel-ask-go>${esc(i18t('int_ask'))}</button>`;
    f.innerHTML=card({ field:`<textarea id="panel-ask-in" rows="1" maxlength="600" spellcheck="false" data-jb-enter placeholder="${esc(ph)}" aria-label="${esc(ph)}"></textarea>`, send });
    f.addEventListener('submit',e=>{
      e.preventDefault();
      const t=document.getElementById('panel-ask-in'); const q=String(t&&t.value||'').trim(); if(!q) return;
      t.value='';
      closeContextPanel();
      if(typeof window.openAI==='function') window.openAI(q,{ win:!(typeof window.mPhone==='function'&&window.mPhone()) });
    });
  }
}
function panelFace(){ const f=state.panelFace==='guide'?'alerts':state.panelFace; return PANEL_FACES.includes(f)?f:'activity'; }
function setPanelFace(k){ state.panelFace=PANEL_FACES.includes(k)?k:'activity'; }
/* THE ONE DOOR ONTO THE NOTES FACE. It needs a contract and a change where the
   other two need nothing, so it is a named door rather than a bare face swap —
   and every caller (the row's count, the ⋯ menu row, the clause panel's line)
   arrives here rather than setting the state itself. */
/* ---- THE CHANGE IS OPTIONAL SINCE 31 Aug 2026, AND THAT IS THE CHAT DOOR ----
   Named with a change, this is what it always was: that change's thread. Named
   with a contract alone — which is what the shell bar's Chat button can offer,
   because it is pressed with no change in hand — it draws the CONTRACT'S
   conversation, every note on every change with each row saying which. One
   door, two scopes, and the panel's own heading says which it is showing.
   A contract is still required: a drawer with no contract has nothing to draw
   and the button that would press it is dead with a reason on its hover. */
/* ---- AND PRESSING THE DOOR YOU ARE ALREADY BEHIND SHUTS IT ----
   (owner-asked 10 Sep 2026: "just like the alerts button, when i click on the
   chat button once it should appear which it does today but when i click on it
   again it should collapse.")

   THE ALERTS BELL AND ACTIVITY HAVE ALWAYS DONE THIS and this door did not:
   openPanel reads `same` and flips the state, while this one set panelOpen
   true unconditionally — so Chat was the one header icon in the shell that
   could only ever open. One drawer, three faces, and a reader who has learned
   what one icon does may not find the third behaves differently.

   THE RULE IS THE BELL'S, WITH THE SCOPE IN IT, and the scope is what makes it
   safe: this door carries a contract and possibly a change where the other two
   carry nothing, so "the same thing" is the face AND the contract AND the
   change. Pressing Chat over Chat on this contract closes it; pressing a
   CHANGE's own Notes row while the drawer shows the whole contract's chat
   swaps to that change, which is what a reader asking to see one thread means.
   Written as "already open on this face" alone it would close on the swap and
   the reader would have to press twice to move between two threads.

   THE SCOPE IS RECORDED EITHER WAY, never cleared on the close: reopening the
   drawer comes back to the conversation it was showing, exactly as the bell
   comes back to alerts. And the render is skipped on the way out, which is
   openPanel's own shape — there is nothing to draw into a shut drawer. */
/* `o.force` (11 Sep 2026): a door that is DELIVERING something — the pencil
   that just filed, a marker on the paper, a highlight's Comment — opens the
   drawer and repaints it even where it is already open on the same thread;
   the toggle stays for the doors a reader presses to look. */
/* IS THE DRAWER SHOWING THIS THREAD — the one reading the paper's marker, the
   card's row and their page's door ask before they press, so the press that
   opened it can close it (owner's rule, 11 Sep 2026: "If you click an area
   that makes a panel appear, then the same location should also be able to
   collapse the appearance"). */
function notesPanelShowing(contractId, changeId){
  const was=state.notesFor||{};
  return !!(state.panelOpen&&panelFace()==='notes'
    &&String(was.contractId||'')===String(contractId||'')
    &&String(was.changeId==null?'':was.changeId)===String(changeId==null?'':changeId));
}
/* ---- THE NOTES DRAWER BELONGS TO ONE CONTRACT (26 Sep 2026, the overnight
   clean-up) ----
   The drawer has no scrim by design, so the rail stays live under it — and
   opening ANOTHER contract left it showing the first one's thread. Change ids
   count up separately in each contract, so its head read "CHG-001 · 1.
   Payment" on both; a note typed there was filed on the first contract and, in
   the External room, delivered to the first contract's counterparty
   (measured). The drawer now closes the moment a different contract is on
   screen, which also drops its pin, its reply box and its open key
   (rlNotesPanelClosed, through applyPanelLayout). */
function notesPanelFollow(contractId){
  if(!state.panelOpen || panelFace()!=='notes') return;
  const nf=state.notesFor||{};
  if(contractId==null || String(nf.contractId||'')===String(contractId)) return;
  closeContextPanel();
}
function openNotesPanel(contractId, changeId, o){
  if(!contractId) return;
  const force=!!(o&&o.force);
  const was=state.notesFor||{};
  const same=!force&&state.panelOpen&&panelFace()==='notes'
    &&String(was.contractId||'')===String(contractId)
    &&String(was.changeId==null?'':was.changeId)===String(changeId==null?'':changeId);
  state.notesFor={contractId:String(contractId),
    changeId: changeId==null?null:String(changeId)};
  setPanelFace('notes');
  state.panelOpen=!same;
  applyPanelLayout();
  if(state.panelOpen) renderContextPanel();
}
function renderContextPanel(){
  const body=document.getElementById('panel-body'); if(!body) return;
  const title=document.getElementById('panel-title');
  const face=panelFace();
  const alerts=face==='alerts';
  const notes=face==='notes';
  /* THE PANEL SAYS WHICH IT IS SHOWING, in the heading and in the scope line
     under it. Activity is the WORKSPACE; alerts are the PERSON; and since
     31 Aug 2026 the notes face answers for TWO scopes — Chat is the whole
     contract's conversation, Notes is one change's thread. Four things in one
     drawer, and a reader who cannot tell them apart is a reader who will
     believe the wrong one. */
  const _chat=notes&&!((state.notesFor||{}).changeId);
  const guide=face==='guide';
  if(title) title.textContent=guide?i18t('gd_title'):_chat?i18t('ng_chat'):notes?i18t('ng_card_notes'):alerts?i18t('sh_alerts'):i18t('sh_activity');
  panelTabsPaint(face);
  panelAskPaint(face);
  const close=document.getElementById('panel-close');
  if(close){ const t=(notes||guide)?i18t('act_close'):alerts?i18t('sh_close_alerts'):i18t('sh_close_activity');
    close.title=t; close.setAttribute('aria-label',t); }
  /* ---- THE NOTES FACE OWNS ITS OWN LAYOUT ----
     The other two are one scrolling list; this one is a list AND a box pinned
     under it, so the body stops being the scroller and becomes a column with
     the list scrolling inside it. A class rather than an inline style, because
     an inline declaration cannot be beaten by a stylesheet rule without
     !important — the lesson this product has paid for twice. */
  body.classList.toggle('pb-flow', notes);
  if(notes){
    /* WITH A CONTRACT IN FRONT, NOTES SHOWS ITS NOTES (P-38: it said "Open a contract…" with one open) */
    const nf0=state.notesFor||{}, inFront=(typeof chatContractId==='function')?chatContractId():null;
    if(!nf0.contractId&&inFront) state.notesFor={ contractId:String(inFront), changeId:null };
    const nf=state.notesFor||{};
    const c=(state.contracts||[]).find(x=>x&&String(x.id)===String(nf.contractId));
    const opts={side:'owner',
      author:(window.currentUser&&currentUser()?.name)||undefined,
      messages:c?c._messages:null};
    /* ---- NO CHANGE NAMED IS THE WHOLE CONTRACT, NOT AN ERROR ----
       The shell bar's Chat door presses this with a contract and nothing else,
       because it is pressed from anywhere. A named change still draws that
       change's own thread — the counterparty's seat and the note dialog's own
       "Open Chat" line both name one. */
    if(c&&!nf.changeId&&window.rlChatPanelPaint){ rlChatPanelPaint(body,c,opts); return; }
    const ch=(c&&window.negoChangeById)?negoChangeById(c,nf.changeId):null;
    /* A change that has gone — archived by a closed round, or a contract this
       reader can no longer reach — leaves the panel with nothing to draw. It
       says so rather than drawing an empty shell. */
    if(!c||!ch||!window.rlNotesPanelHtml){
      body.innerHTML=`<div style="padding:26px var(--s-4);font-size:var(--t-meta);line-height:1.55;color:var(--color-neutral-600)">${i18t(c?'ng_np_gone':'ng_chat_none')}</div>`;
      return;
    }
    rlNotesPanelPaint(body,c,ch,opts);
    return;
  }
  if(guide){ body.innerHTML=guidePanelHtml(); guideSeenMark();
    body.querySelectorAll('[data-gd-go]').forEach(el=>el.addEventListener('click',()=>guideGo(el.getAttribute('data-gd-go'))));
    return; }
  body.innerHTML=alerts?alertsPanelHtml():activityPanelHtml();
  if(alerts){
    /* the News tab's rows, the same list alertsPanelHtml drew (Needs you's rows press the one desk's own doors) */
    let rows=[]; try{ rows=(window.ndRead?ndRead().news:[])||[]; }catch(_){ rows=[]; }
    body.querySelectorAll('[data-al-tab]').forEach(b=>b.addEventListener('click',()=>{ _alTab=b.getAttribute('data-al-tab'); renderContextPanel(); }));
    body.querySelectorAll('[data-alert-i]').forEach(el=>el.addEventListener('click',()=>{
      const a=rows[Number(el.getAttribute('data-alert-i'))];
      closeContextPanel();
      if(a&&typeof a.go==='function') a.go();
    }));
    /* A group's rest opens in place (alertsPanelHtml). */
    body.querySelectorAll('[data-al-more]').forEach(b=>b.addEventListener('click',()=>{
      const g=b.closest('[data-al-grp]'), f=g&&g.querySelector('[data-al-folded]');
      if(f) f.hidden=false; b.remove();
    }));
    /* ---- SEEING IT IS OPENING THE PANEL, AND IT IS MARKED AFTER THE PAINT ----
       (owner-asked 23 Aug 2026.) Order is the whole of it: the rows are built
       and written while the signal is still unseen, so the green one gets to
       flash exactly once — then the fact moves, and the next time this panel is
       opened the row is calm. Marked here rather than in the bell's own handler
       because there are three doors onto this panel (the header bell, the
       floating one on a negotiation, and a swap from Activity) and a rule
       living in one of them would be a rule the other two do not follow.
       It settles the NEWS only. The row itself, the amber count and the work
       behind them are untouched — those clear when the work does, which is this
       panel's standing rule. */
    if(window.rlMarkReadySeen && window.getContract){
      let marked=false;
      buildAlerts().forEach(a=>{ if(!a.news||!a.id) return;
        try{ const c=getContract(a.id); if(c){ rlMarkReadySeen(c); marked=true; } }catch(_){} });
      /* AND THE BELL HANDS ITSELF BACK. Marking the news seen changes what
         updateAlertBadge would answer, and nothing was re-asking it — so the
         header bell stayed green after the panel had been read, which is the
         half of the owner's own sentence that says "then it goes back to
         yellow". Only when something was actually marked, so an ordinary
         opening of this panel costs no extra sweep of the book. */
      if(marked) try{ updateAlertBadge(); }catch(_){}
    }
  } else {
    /* A ROW OF THE TRAIL OPENS THAT CONTRACT'S HISTORY ON THE BOARD (the
       one-page Home plan, stage 4, 14 Oct 2026); the phone's room as before */
    body.querySelectorAll('[data-act-chip]').forEach(b=>b.addEventListener('click',()=>{ _actChip=b.getAttribute('data-act-chip')||'all'; renderContextPanel(); }));
    body.querySelectorAll('[data-act-retry]').forEach(b=>b.addEventListener('click',()=>{ refreshActivityFeed(true); renderContextPanel(); }));
    body.querySelectorAll('[data-sel-act]').forEach(el=>el.addEventListener('click',()=>{
      const id=el.getAttribute('data-sel-act');
      if(!(typeof window.hbOpenView==='function'&&hbOpenView(id,'hist'))) selectContract(id); }));
  }
}
/* ---- THE GUIDE: EVERY PAGE IN THE ORDER A CONTRACT LIVES (owner picked
   "Journey", 19 Oct 2026: "a menu … like a nav panel for the entire platform …
   more of a guide than a nav panel") ----
   A face of the one panel, so it opens from the same door and adds none. A
   row goes through Jambo's own mover (caGo), the way a "go to" ask does, and
   lands on that page's own panel; its count is the number the page's own head
   prints (the door's reading), shown only while something waits; "You are
   here" is read off the page in front (deskKeyNow). Reads only — no AI, no
   writes beyond the reader's own "seen" mark for the tab's "new". */
/* WORKSPACE IS NOT A ROW (owner, 20 Nov 2026: "Workspace takes you to the contracts page so why don't we leave contracts
   and delete workspace from both the guide and nav panel"): one contract's paper is reached by opening a contract, so the
   Guide and the jump window list Contracts alone, and a contract's paper counts as standing on Contracts */
const GUIDE_STAGES = [
  { k: 'ask', rows: ['requests', 'import'] },
  { k: 'draft', rows: ['ourpaper', 'standards', 'draft'] },
  { k: 'agree', rows: ['negotiations', 'parties', 'people'] },
  { k: 'sign', rows: ['approvals'] },
  { k: 'keep', rows: ['contracts', 'reads', 'alertme', 'oblig', 'calendar', 'mynotes'] },
  { k: 'see', rows: ['explorer', 'house', 'notebook'] },
];
/* each page's count and its words, off the door's own reading (null = none) */
function guideCountOf(k){
  const n=(f)=>{ try{ const v=f(); return Number(v)||0; }catch(_){ globalThis.hatiQuiet?.('app:n', _); return 0; } };
  const W={
    board:()=>typeof counterNeedsCount==='function'?counterNeedsCount():0,
    requests:()=>typeof requestsDoorCount==='function'?requestsDoorCount():0,
    import:()=>navCounts().migration,
    negotiations:()=>typeof negoNeedsYouTotal==='function'?negoNeedsYouTotal():0,
    approvals:()=>typeof approvalsDoorCount==='function'?approvalsDoorCount():0,
    oblig:()=>typeof obligationsDoorCount==='function'?obligationsDoorCount():0,
    mynotes:()=>typeof mineNotesDue==='function'?mineNotesDue().length:0,
    /* the Notebook: documents due a person's check that this reader may mark (owner, 23 Nov 2026) */
    notebook:()=>typeof nbDueCount==='function'?nbDueCount():0,
    /* Alert me when: the new contracts your alerts caught, not yet opened (the bell's "Your alerts" rows) */
    alertme:()=>typeof watchHitsUnseen==='function'?watchHitsUnseen().length:0,
    house:()=>typeof agentsDoorCount==='function'?agentsDoorCount():0,
    /* open departures from the standards (the Ladder, 17 Nov 2026), the number its head prints */
    standards:()=>typeof window.ldStandards==='function'?window.ldStandards().reduce((t,r)=>t+r.open.length,0):0 };
  if(!W[k]) return null;
  if(GUIDE_WORK_COUNTS.includes(k) && !countsAreMine()) return null;   // Round B: nothing waits on who may not act
  const v=n(W[k]); return v>0?{ n:v, w:i18t('gd_n_'+k,{ n:v }) }:null;
}
/* the page in front, as a row's key */
function guideHereKey(){
  try{
    const v=state&&state.view; if(!v) return 'board';
    if(v==='dashboard'){ const f=(typeof hbFace==='function')?hbFace():'board';
      if(f==='paper') return 'contracts';
      return ({ board:'board', calendar:'calendar', explorer:'explorer' })[f]||'board'; }
    return ({ intake:'requests', migration:'import', templates:'ourpaper', playbook:'standards', redline:'negotiations', customers:'parties',
      directory:'people', approvals:'approvals', register:'contracts', obligations:'oblig', mynotes:'mynotes', notebook:'notebook', reads:(typeof window.amwOnAlerts==='function'&&window.amwOnAlerts())?'alertme':'reads', jambo:'house',
      team:'settings', workspace:'contracts', doc:'contracts', handbook:'handbook', flowmap:'flowmap' })[v]||null;
  }catch(_){ globalThis.hatiQuiet?.('app:guideHereKey', _); return null; }
}
/* a page this reader cannot use is not listed (Import needs the right to add) */
function guideRowShown(k){ return k!=='import'||(typeof caMayAdd!=='function')||caMayAdd(); }
/* THE GUIDE IS THE MAP (round 7, "The Legora way", owner's overnight build of 28 Oct 2026): every row says the one
   word that opens its page from any Jambo box, read off the box's own reader (jamboPageWordOf), so the Guide teaches
   the box; a row with no such word says none */
function guideWordOf(k){
  if(typeof jamboPageWordOf!=='function') return '';
  const opens=w=>{ try{ const a=jamboPageWordOf(w); return !!(a&&a.place===k); }catch(_){ globalThis.hatiQuiet?.('app:opens', _); return false; } };
  const own=i18t('ca_w_'+k); if(own&&own!=='ca_w_'+k&&!/\s/.test(own)&&opens(own)) return own;
  const P=(typeof CA_PLACES!=='undefined'&&Array.isArray(CA_PLACES))?CA_PLACES.find(x=>x.k===k):null;
  return P?((P.w||[]).find(w=>!/\s/.test(w)&&opens(w))||''):'';
}
function guideRowHtml(k, here, cls){
  const c=guideCountOf(k), on=here===k, w=guideWordOf(k);
  return `<button type="button" class="gd-row${on?' is-here':''}${cls?' '+cls:''}" data-gd-go="${k}"${on?' aria-current="page"':''}>
    <span class="gd-tx"><span class="gd-nm">${esc(i18t('gd_p_'+k))}</span><span class="gd-why">${esc(i18t('gd_w_'+k))}</span>${w?`<span class="gd-word">${esc(i18t('gd_say_word',{ w }))}</span>`:''}</span>
    ${on?`<span class="gd-pill is-here">${esc(i18t('gd_here'))}</span>`:c?`<span class="gd-pill is-owed">${esc(c.w)}</span>`:''}
    <span class="gd-go" aria-hidden="true">›</span></button>`;
}
/* THE GUIDE, THE NEW LOOK (round 7, as drawn): you are here, then the pages by stage, each with the word that opens
   it and its count — amber where something needs you, plain where it is a size. Every page the Guide had stays on it
   (rule 9c): the drawing's rows, and the pages it did not draw in the stage they belong to. */
const GUIDE_NL=[
  { k:'arrive', tone:'green', rows:[['contracts'],['requests'],['import'],['ourpaper'],['standards'],['draft']] },
  { k:'negsign', tone:'amber', rows:[['negotiations'],['approvals']] },
  { k:'live', tone:'steel', rows:[['oblig'],['calendar'],['parties','people'],['mynotes']] },
  { k:'book', tone:'violet', rows:[['board','explorer','reads'],['alertme'],['house'],['notebook'],['flowmap'],['handbook'],['settings']] },
];
function guideSizeOf(k){
  try{
    if(k==='contracts') return (state.contracts||[]).filter(c=>c&&!c.archived).length||0;
    if(k==='ourpaper') return (window.TEMPLATES?Object.keys(window.TEMPLATES).length:0)+(window.customTemplates?customTemplates().length:0)+(window.tplLibCount?tplLibCount():0);
    return 0;
  }catch(_){ globalThis.hatiQuiet?.('app:guideSizeOf', _); return 0; }
}
function guideNlCount(k){
  if(k==='settings'){ let n=0; try{ n=(typeof stNeedsAll==='function')?stNeedsAll().length:0; }catch(_){ globalThis.hatiQuiet?.('app:guideNlCount', _); n=0; } return n?{ n, owed:true }:null; }
  const c=guideCountOf(k); if(c) return { n:c.n, owed:true };
  const s=guideSizeOf(k); return s?{ n:s, owed:false }:null;
}
/* EACH PAGE WEARS ITS SYMBOL (owner, 14 Nov 2026: "Give it symbols in color as well"): a drawn mark per row, the
   stage's tone behind it (HaTi's own tones, as Settings wears them); the row you stand on is ink. A row naming several
   pages wears its first page's symbol. */
const GUIDE_NL_ICON={ board:'grid', contracts:'file', requests:'chat', import:'download', ourpaper:'copy', standards:'shield', draft:'filenew',
  negotiations:'refresh', approvals:'check2', document:'readpaper', oblig:'list', calendar:'calendar', parties:'users', people:'users',
  mynotes:'pencil', notebook:'book', explorer:'network', reads:'search', alertme:'alert', house:'sparkle', flowmap:'lane', handbook:'scroll', settings:'cog' };
function guideNlMarkHtml(k, tone){
  const n=GUIDE_NL_ICON[k]; if(!n||typeof icon!=='function') return '';
  return `<span class="gdn-mk t-${tone||'gray'}" aria-hidden="true">${icon(n,'gdn-ic',1.8)}</span>`;
}
function guideNlRowHtml(keys, here, tone){
  const shown=keys.filter(guideRowShown); if(!shown.length) return '';
  const words=shown.map(guideWordOf).filter(Boolean).map(w=>'\u201c'+w+'\u201d');
  const cnt=shown.length===1?guideNlCount(shown[0]):null;
  /* a row of several pages says its words on their own line under the names (#762: beside them they ran past the panel) */
  return `<div class="gdn-r${shown.includes(here)?' is-here':''}${shown.length>1?' is-multi':''}">${guideNlMarkHtml(shown[0], tone)}<span class="gdn-nm">${shown.map(k=>`<button type="button" class="gdn-go" data-gd-go="${k}"${here===k?' aria-current="page"':''}>${esc(i18t('gd_p_'+k))}</button>`).join('<i aria-hidden="true"> \u00b7 </i>')}</span>`
    +`${words.length?`<span class="gdn-say">${esc(i18t('gdn_say',{ words:words.join(' \u00b7 ') }))}</span>`:''}<span class="gdn-n${cnt&&cnt.owed?' is-owed':''}">${cnt?cnt.n:''}</span></div>`;
}
function guidePanelNlHtml(){
  const here=guideHereKey()||'board';
  const inStages=new Set(GUIDE_NL.flatMap(s=>s.rows.flat()));
  const hereRow=inStages.has(here)?[here]:['board'];
  /* THE FIVE PARTS, LIGHTLY (owner, 15 Nov 2026, round 3): the sentence in the serif, each stage's rows in ONE soft
     group under a sentence-case heading (.gdn.is-five); the rows, words, counts and doors are the Guide's own. New look. */
  const five=typeof newLookOn==='function'&&newLookOn(), g=h=>five?`<div class="gdn-g">${h}</div>`:h;
  return `<div class="gdn${five?' is-five':''}"><p class="gdn-say-top">${esc(i18t('gdn_top'))}</p><div class="gdn-h">${esc(i18t('gdn_here'))}</div>${g(guideNlRowHtml(hereRow,here,'ink'))}`
    +GUIDE_NL.map(st=>{ const rows=st.rows.map(r=>guideNlRowHtml(r,here,st.tone)).filter(Boolean).join(''); return rows?`<div class="gdn-h">${esc(i18t('gdn_s_'+st.k))}</div>${g(rows)}`:''; }).join('')+`</div>`;
}
/* THE LAUNCHPAD — BENTO, THE LEGORA WAY (owner's pick by name, 19 Nov 2026: "bento the legora way it is", then "1, yes ·
   A · 3, replace" and "BUILD IT"; drawn on photos of the app). It REPLACES the symbol strip (15 Nov 2026). The jump window
   in the middle of the screen (openCommandPalette — "/" outside a box) IS the launchpad: ONE door, never a second list.
   With nothing typed it draws the drawing: one ask box, chips (All · Waiting on you · Arrive · Deal · Live · Book), what
   waits on you on top in large numbers, each quoting the line it was read from with its button in the row, then every
   page as a quiet list by stage, its symbol in the stage's tone. Typed, it is the jump list it always was
   (commandPaletteResults). Opened by the bar's top-left symbol (#dk-nav), ⌘K / Ctrl K, and "/" outside a box. Every page,
   count, word and door is the Guide's own (GUIDE_NL, guideNlCount, guideHereKey, guideGo). Reads only. */
const LP_WAIT_MAX=3;
const LP_CHIPS=['all','need','arrive','negsign','live','book'];
/* A MARK FOR EVERY PAGE (owner, 21 Nov 2026: "assign an emoji to each"): the page's mark is THE BOOK OF MARKS'
   (MARK_PAGE, js/marks.js — owner, 2 Dec 2026: HaTi's own picture, the same on every device; the jump window and
   Settings read one list, so LP_EMOJI is gone). A mark beside the name, never the name itself. */
function lpEmoHtml(k){ const m=window.markPageHtml?markPageHtml(k):''; return m?`<span class="lp-em" aria-hidden="true">${m}</span>`:''; }
let _lpChip='all';
/* the Guide's pages, Board first and Settings last, the order FIXED (as the strip had it) */
function lpRows(){
  const out=[{ k:'board', tone:'violet' }];
  GUIDE_NL.forEach(st=>st.rows.flat().forEach(k=>{ if(k!=='board'&&k!=='settings'&&!out.some(o=>o.k===k)) out.push({ k, tone:st.tone }); }));
  out.push({ k:'settings', tone:'violet' });
  return out.filter(r=>guideRowShown(r.k));
}
function lpStageOf(k){ return GUIDE_NL.find(st=>st.rows.flat().includes(k))||null; }
function lpOwed(k){ const c=guideNlCount(k); return c&&c.owed?c.n:0; }
function lpSize(k){ const c=guideNlCount(k); return c&&!c.owed?c.n:0; }
const lpPlain=h=>String(h==null?'':h).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
/* WHAT WAITS, QUOTED FROM WHERE IT WAS READ: the page's own first row, never a guess; a page with no reader shows its number alone */
function lpQuoteOf(k){
  const more=(list,say)=>list.length<2?'':list.length===2?i18t('lp_and',{ what:say(list[1]) }):i18tn('lp_and_n',list.length-1,{ n:list.length-1 });
  try{
    if(k==='approvals'&&typeof window.apWorkRows==='function'){
      const ys=(window.apWorkRows().yours||[]).filter(r=>r&&r.c&&!r.done);
      /* NO MONEY IN THE JUMP WINDOW (owner, 28 Nov 2026: "remove the money from the jump window too"): the name and the party only */
      const say=r=>[r.c.name, r.c.counterparty].filter(Boolean).join(' · ');
      if(ys.length) return { q:say(ys[0]), more:more(ys,say) };
    }
    if(k==='settings'&&typeof window.stNeedsAll==='function'){
      const ns=(window.stNeedsAll()||[]).filter(r=>r&&lpPlain(r.text));
      const say=r=>lpPlain(r.text);
      if(ns.length) return { q:say(ns[0]), more:more(ns,say) };
    }
    if(k==='house'){ const n=lpOwed('house'); if(n) return { q:i18tn('lp_house',n,{ n }), more:'' }; }
  }catch(_){ globalThis.hatiQuiet?.('app:lpQuoteOf', _);}
  return null;
}
function lpWaits(){ const here=guideHereKey()||'board'; return lpRows().map(r=>r.k).filter(k=>k!==here&&lpOwed(k)); }
/* the launchpad's rows, in the order they are drawn and walked by the arrows */
function lpItems(){
  const ch=LP_CHIPS.includes(_lpChip)?_lpChip:'all', items=[];
  if(ch==='all'||ch==='need') lpWaits().slice(0,LP_WAIT_MAX).forEach(k=>items.push({ kind:'page', id:k, wait:true }));
  if(ch!=='need'){ const ks=lpRows().map(r=>r.k);
    GUIDE_NL.filter(st=>ch==='all'||st.k===ch).forEach(st=>ks.filter(k=>lpStageOf(k)===st).forEach(k=>items.push({ kind:'page', id:k, st:st.k }))); }
  return items;
}
function lpWaitWord(k){ return i18t(({ approvals:'lp_w_approvals', house:'lp_w_house', settings:'lp_w_settings' })[k]||'lp_w_any'); }
function lpActWord(k){ return i18t(({ approvals:'lp_act_approvals', house:'lp_act_house', settings:'lp_act_settings' })[k]||'lp_act_open'); }
/* THE STRIPE WAY (owner, 20 Nov 2026: "Build the nav panel as drawn but it should be at the center of the screen"): no page
   symbols, no stage colours. Every page says what is behind it in the Guide's own line (gd_w_*), its name in the link
   ink; what waits on you stands in ONE tinted column at the right (lpSideHtml) as plain rows: the same large numbers,
   the same quoted line, the same buttons. Under the Waiting chip the rows take the list's place (no column beside). */
function lpOpt(items,active,it,cls,inner){
  const here=guideHereKey()||'board', n=items.indexOf(it), on=it.id===here&&!it.wait;
  return `<button type="button" class="${cls}${n===active?' is-sel':''}${on?' is-here':''}" data-cp-i="${n}" data-lp-go="${it.id}" id="cp-opt-${n}" role="option" aria-selected="${n===active}"${on?' aria-current="page"':''}>${inner}</button>`;
}
function lpWaitRowsHtml(items,active){
  return `<div class="lp-work" role="group" aria-label="${esc(i18t('lp_chip_need'))}">`+items.filter(x=>x.wait).map(it=>{
    const k=it.id, n=lpOwed(k), Q=lpQuoteOf(k);
    return lpOpt(items,active,it,'lp-w',`<span class="lp-wt"><span class="lp-n"><b>${n}</b><span>${esc(lpWaitWord(k))}</span></span><span class="lp-pg">${lpEmoHtml(k)}${esc(i18t('gd_p_'+k))}</span></span>`
      +`<span class="lp-act">${esc(lpActWord(k))}</span>`
      +(Q?`<q>${esc(Q.q)}</q>${Q.more?`<span class="lp-src">${esc(Q.more)}</span>`:''}<span class="lp-src">${esc(i18t('lp_from',{ page:i18t('gd_p_'+k) }))}</span>`:'')); }).join('')+`</div>`;
}
/* the tinted column stands beside the pages under All, and only while something waits */
function lpSideOn(items){ return _lpChip==='all'&&(items||[]).some(x=>x.wait); }
/* how many more pages wait than the three drawn — a cap is said, never a silent trim */
function lpMoreSay(){
  const ch=LP_CHIPS.includes(_lpChip)?_lpChip:'all', left=(ch==='all'||ch==='need')?lpWaits().length-LP_WAIT_MAX:0;
  return left>0?i18tn('lp_more',left,{ n:left }):i18t('lp_foot');
}
function lpSideHtml(items,active){
  return `<h5 class="lp-h">${esc(i18t('lp_chip_need'))}</h5>${lpWaitRowsHtml(items,active)}<p class="lp-more">${esc(lpMoreSay())}</p>`;
}
function lpBodyHtml(items,active,o){
  const here=guideHereKey()||'board', side=!!(o&&o.side);
  const W=items.filter(x=>x.wait), P=items.filter(x=>!x.wait);
  let h='';
  if(W.length&&!side) h+=`<h5 class="lp-h">${esc(i18t('lp_chip_need'))}</h5>`+lpWaitRowsHtml(items,active);
  else if(!W.length&&_lpChip==='need') h+=`<p class="lp-none">${esc(i18t('lp_none'))}</p>`;
  if(P.length){
    const groups=GUIDE_NL.map(st=>({ st, its:P.filter(x=>x.st===st.k) })).filter(g=>g.its.length);
    h+=`<div class="lp-pages" style="--lp-cols:${groups.length}">`+groups.map(g=>
      `<div class="lp-st" role="group" aria-label="${esc(i18t('gdn_s_'+g.st.k))}"><h5>${esc(i18t('gdn_s_'+g.st.k))}</h5>`+g.its.map(it=>{
        const k=it.id, on=k===here, ow=on?0:lpOwed(k), z=on?0:lpSize(k);
        return lpOpt(items,active,it,'lp-p',`${lpEmoHtml(k)}<span class="lp-nm">${esc(i18t('gd_p_'+k))}</span>`
          +(on?`<span class="lp-ct">${esc(i18t('gd_here'))}</span>`:ow?`<span class="lp-ct is-owed">${ow}</span>`:z?`<span class="lp-ct">${z}</span>`:'')
          +`<span class="lp-wh">${esc(i18t('gd_w_'+k))}</span>`);
      }).join('')+`</div>`).join('')+`</div>`;
  }
  return h;
}
/* the ask line in two tones, as drawn: the question in ink, how to answer it in grey (the box's own words, lp_where) */
function lpWhereHtml(){ const t=String(i18t('lp_where')), m=/^(.+?[?.!])\s+(.+)$/.exec(t); return m?`<b>${esc(m[1])}</b> ${esc(m[2])}`:esc(t); }
/* the foot: the keys, then what the panel holds — a cap is said, never a silent trim */
function lpFootHtml(typed,side){
  const keys=`<span class="lp-keys"><span><kbd>↑</kbd> <kbd>↓</kbd> ${esc(i18t('lp_k_move'))}</span><span><kbd>Enter</kbd> ${esc(i18t('lp_k_go'))}</span><span><kbd>Esc</kbd> ${esc(i18t('lp_k_close'))}</span></span>`;
  /* beside the pages, the tinted column says it at its own foot (lpSideHtml) */
  if(typed||side) return keys;
  return keys+`<span>${esc(lpMoreSay())}</span>`;
}
function lpChipsHtml(){
  /* ONE NAME FOR ONE STAGE (owner, 21 Nov 2026: the chip said Deal over a column headed Negotiate · sign): a stage's chip says its column's own head */
  const word=c=>c==='all'?i18t('lp_chip_all'):c==='need'?i18t('lp_chip_need'):i18t('gdn_s_'+c);
  return LP_CHIPS.map(c=>`<button type="button" class="lp-chip" data-lp-chip="${c}" aria-pressed="${c===_lpChip}">${esc(word(c))}</button>`).join('');
}
/* the bar's top-left symbol: a press opens the launchpad, a second press (on the dimmed screen) closes it */
function lpIsOpen(){ return !!document.getElementById('cmd-palette'); }
function lpDoorSay(on){ const b=document.getElementById('dk-nav'); if(!b) return; b.setAttribute('aria-expanded',on?'true':'false'); b.classList.toggle('is-on',!!on); }
function lpToggle(){ const p=document.getElementById('cmd-palette'); if(p&&typeof p._lpClose==='function'){ p._lpClose(); return; } openCommandPalette(); }
function lpWire(){
  const b=document.getElementById('dk-nav'); if(!b||!b.dataset||typeof b.addEventListener!=='function'||b.dataset.lpWired) return; b.dataset.lpWired='1';
  b.addEventListener('click',lpToggle);
}
function guidePanelHtml(){
  if(typeof window.newLookOn==='function'&&newLookOn()) return guidePanelNlHtml();
  const here=guideHereKey();
  return `<div class="gd">
    <p class="gd-say"><b>${esc(i18t('gd_say_b'))}</b> ${esc(i18t('gd_say'))}</p>
    ${guideRowHtml('board',here,'is-home')}
    <ol class="gd-stages">${GUIDE_STAGES.map((st,i)=>{ const rows=st.rows.filter(guideRowShown); if(!rows.length) return '';
      return `<li class="gd-st"><span class="gd-n">${i+1}</span><div class="gd-sh">${esc(i18t('gd_s_'+st.k))}<small>${esc(i18t('gd_s_'+st.k+'_w'))}</small></div>
        <span class="gd-rail" aria-hidden="true"></span><div class="gd-rows">${rows.map(k=>guideRowHtml(k,here)).join('')}</div></li>`; }).join('')}</ol>
    ${guideRowHtml('flowmap',here,'is-foot')}
    ${guideRowHtml('handbook',here,'is-foot')}
    ${guideRowHtml('settings',here,'is-foot')}
  </div>`;
}
/* a row's press: the panel lets go, then the page through Jambo's one mover */
function guideGo(k){
  closeContextPanel();
  try{
    if(k==='draft'){ if(typeof caDraftForm==='function') caDraftForm(null); else if(typeof openNewDoors==='function') openNewDoors(); return; }
    if(k==='settings'){ if(typeof setView==='function') setView('team'); return; }
    if(typeof caGo==='function'&&caGo({ kind:'go', place:k })) return;
  }catch(e){ if(typeof toast==='function') toast((e&&e.message)||String(e),'err'); }
}
/* the tab's "new" stands until the reader has opened the Guide once */
const GUIDE_SEEN_KEY='hati.v1.guideSeen';
function guideSeen(){ try{ return localStorage.getItem(GUIDE_SEEN_KEY)==='1'; }catch(_){ globalThis.hatiQuiet?.('app:guideSeen', _); return true; } }
function guideSeenMark(){ try{ localStorage.setItem(GUIDE_SEEN_KEY,'1'); }catch(_){ globalThis.hatiQuiet?.('app:guideSeenMark', _);} }
/* THE PANEL'S TABS (the Journey drawing): Activity · Alerts · Notes · Guide on
   a computer; Notes is always drawn and GREY WITH THE REASON while no contract
   is in front (owner, 27 Oct 2026: "the notes button should be not pressable
   and therefore you can not access the tab"; a dead button wears its reason,
   the ng_chat_none sentence the room's own Notes door wears); a press on the
   tab in front does nothing */
function panelTabsPaint(face){
  const host=document.getElementById('panel-tabs'); if(!host) return;
  const desk=(typeof deskShellOn==='function')?!!deskShellOn():true;
  host.hidden=!desk;
  /* the tabs draw the panel's one line under the heading (an inline style, so it is set here) */
  const head=host.previousElementSibling; if(head&&head.style) head.style.borderBottom=desk?'0':'';
  if(!desk){ host.innerHTML=''; return; }
  const cid=(typeof chatContractId==='function')?chatContractId():null;
  const tabs=[['alerts','sh_alerts'],['notes','ng_card_notes'],['activity','sh_activity']];
  host.innerHTML=tabs.map(([k,w])=>{ const dead=k==='notes'&&!cid&&face!=='notes';
    const nl=typeof window.newLookOn==='function'&&newLookOn();
    let cnt=''; if(nl&&k==='alerts'){ let n=0; try{ n=(typeof counterNeedsCount==='function')?Number(counterNeedsCount())||0:0; }catch(_){ globalThis.hatiQuiet?.('app:panelTabsPaint (1)', _); n=0; } if(n) cnt=`<span class="pt-n">${n>99?'99+':n}</span>`; }
    /* AS DRAWN (P-38): with a contract in front, Notes carries the number of its notes in the room shown (the same
       threads the face lists, rlChatThreads); none, no number */
    if(nl&&k==='notes'&&cid&&typeof window.rlChatThreads==='function'){ let n=0; try{ const c=getContract(cid); const room=typeof window.rlNpRoomNow==='function'?rlNpRoomNow(c,{},'owner'):null; n=c?(rlChatThreads(c,{},room)||[]).length:0; }catch(_){ globalThis.hatiQuiet?.('app:panelTabsPaint (2)', _); n=0; } if(n) cnt=`<span class="pt-n">${n>99?'99+':n}</span>`; }
    return `<button type="button" role="tab" class="pt-tab${k===face?' on':''}" data-pt-face="${k}" aria-selected="${k===face}"${dead?` disabled aria-disabled="true" title="${esc(i18t('ng_chat_none'))}"`:''}>${esc(i18t(w))}${cnt}${k==='guide'&&!nl&&!guideSeen()&&face!=='guide'?`<span class="pt-new">${esc(i18t('gd_new'))}</span>`:''}</button>`; }).join('');
  host.querySelectorAll('[data-pt-face]').forEach(b=>b.addEventListener('click',()=>{
    const k=b.getAttribute('data-pt-face'); if(k===panelFace()||b.disabled) return;
    if(k==='notes'){ const id=(typeof chatContractId==='function')?chatContractId():null; if(id) openNotesPanel(id,null,{ force:true }); return; }
    setPanelFace(k); applyPanelLayout(); if(k==='activity') refreshActivityFeed(true); renderContextPanel(); }));
}
/* ---- ACTIVITY, THE LEGORA + STRIPE WAY (P-38, owner 20 Nov 2026) ----
   "Live · whole workspace", chips by kind (All · Signed · Sent · Changed · Asked; a kind with nothing is not drawn), a
   timeline grouped Today · Yesterday · Earlier: a dot coloured by kind (green signed or approved, blue sent or opened,
   amber changed, violet asked, grey filed), who did what, the reference, the time and a soft kind badge; under an event
   that said or changed something, its words quoted (only words the trail itself carries in quotes — never guessed). */
let _actChip='all';
const ACT_KINDS=['signed','sent','changed','asked'];
function actKindOf(a){
  const t=String(a&&a.txt||'').toLowerCase();
  if(/\b(sign|signed|approv|executed|sealed|allowed)/.test(t)) return 'signed';
  if(/\b(sent|send|shared|opened|viewed|link|mailed|reminded|chase)/.test(t)) return 'sent';
  if(/\b(counter|chang|edit|redline|accept|reject|propos|amend|fill)/.test(t)) return 'changed';
  if(/\b(ask|asked|request|review|mention|question)/.test(t)) return 'asked';
  return 'filed';
}
/* WHO DID WHAT, IN ONE SHORT LINE (P-38 as drawn: "Amina approved Cleaning Services"; review of the merged pages, 22 Nov
   2026: the panel printed the trail's whole system sentence, cut with "…"). Read off the entry's own parts — its writer
   (`user`, first name), its action, and the agreement's name — never guessed: an entry this table does not know says
   its action word plainly. Its KIND follows the same reading, so a note or an ask is Asked (violet), never Sent. The
   record keeps its own sentence (History, the export, the search read `txt`); this is only how the panel says it. */
const ACT_SAYS=[
  [/^negotiation$/i, /^(internal note|comment|note)\b/i, 'note', 'asked'],
  [/^negotiation$/i, /\bproposed by\b|\brevised by\b|\bis written on\b/i, 'proposed', 'changed'],
  [/^negotiation$/i, /\b(accepted|rejected|decided|refused|withdrawn|retracted)\b/i, 'decided', 'changed'],
  [/^negotiation$/i, /\b(sent|round)\b/i, 'round', 'sent'],
  [/^negotiation$/i, null, 'redlines', 'changed'],
  [/^approved$/i, null, 'approved', 'signed', 'approved'],
  [/^(signed|signature|signing|ready to sign|executed outside hati)$/i, null, 'signed', 'signed'],
  [/^(approval requested|requested|approval resubmitted)$/i, null, 'asked_yes', 'asked'],
  [/^changes requested$/i, null, 'asked_changes', 'asked'],
  [/^(declined|approval rejected)$/i, null, 'declined', 'changed'],
  [/^(shared|distributed|notice)$/i, /\b(opened|viewed)\b/i, 'opened', 'sent', 'opened'],
  [/^(shared|distributed|notice)$/i, null, 'sent', 'sent'],
  [/^(created|uploaded|migrated|imported|template)$/i, null, 'filed', 'filed'],
  [/^(obligation|obligations)$/i, null, 'duty', 'changed'],
  [/^playbook$/i, null, 'playbook', 'filed'],
  [/^(read|scanned|scan|jambo extraction)$/i, null, 'read', 'filed'],
  [/^(edited|key terms|parties|record|corrected|metadata confirmed|renumbered|document|status changed|renewal term|renewal decision|redline|wording accepted|risk marked|risk|re-filed)$/i, null, 'edited', 'changed'],
];
function actSayOf(a){
  const act=String(a&&a.action||'').trim(), det=String(a&&a.detail||'');
  const hit=act?ACT_SAYS.find(([ra,rd])=>ra.test(act)&&(!rd||rd.test(det))):null;
  const raw=String(a&&a.user||'').trim(), sys=!raw||/^(system|hati)$/i.test(raw);
  const who=sys?'HaTi':raw.split(/\s+/)[0];
  let nm=String(a&&a.name||'').trim();
  if(!nm&&a&&a.id&&typeof getContract==='function'){ try{ const c=getContract(a.id); nm=String((c&&c.name)||''); }catch(_){ globalThis.hatiQuiet?.('app:actSayOf', _); nm=''; } }
  const name=nm||String(a&&(a.ref||a.id)||'');
  if(!hit) return { line:act?i18t('act_s_else',{ who, what:act.toLowerCase(), name }):String(a&&a.txt||''), kind:actKindOf(a), badge:'' };
  const [, , k, kind, badge]=hit;
  return { line:i18t(sys&&k==='filed'?'act_s_filed_sys':'act_s_'+k,{ who, name }), kind, badge:badge||'', say:k };
}
/* the words an event said, where the trail carries them in quotes */
function actQuoteOf(a){
  const m=/[“"]([^”"]{3,})[”"]/.exec(String(a&&a.txt||'')); if(m) return m[1];
  /* A NOTE'S OWN WORDS (P-38 as drawn: the words quoted under the line): the trail names the note, the record holds it —
     the writer's latest note on that agreement at or just before the entry's time (a repeat within the minute is one
     entry, logAudit). Read from the contract on hand, never fetched; none found, none said. */
  if(!(a&&a.say==='note'&&a.id&&typeof getContract==='function'&&typeof window.rlChatRows==='function')) return '';
  try{
    const c=getContract(a.id), at=Date.parse(a.at||''), who=String(a.user||'').trim().toLowerCase(); if(!c||!isFinite(at)) return '';
    const hit=(rlChatRows(c,{},null)||[]).map(x=>x&&x.m).filter(n=>n&&n.text&&String(n.who||'').trim().toLowerCase()===who)
      .filter(n=>{ const t=Date.parse(n.at||''); return isFinite(t)&&t<=at+1000&&at-t<120000; })
      .sort((x,y)=>String(y.at).localeCompare(String(x.at)))[0];
    return hit?String(hit.text).replace(/\s+/g,' ').trim():'';
  }catch(_){ globalThis.hatiQuiet?.('app:actQuoteOf', _); return ''; }
}
function actDayOf(at){
  const d=new Date(at||0); if(isNaN(d)) return 'earlier';
  const t=new Date(); const k=x=>x.getFullYear()+'-'+x.getMonth()+'-'+x.getDate();
  if(k(d)===k(t)) return 'today'; const y=new Date(t); y.setDate(t.getDate()-1); return k(d)===k(y)?'yesterday':'earlier';
}
function activityPanelHtml(){
  refreshActivityFeed();   // server mode: keep the whole-workspace feed current
  const live=`<div class="act-live"><span class="live-ping" style="width:6px;height:6px;border-radius:50%;background:var(--st-green-dot);"></span>${i18t('ap_scope_workspace')}</div>`;
  const ld=activityFeedState();
  if(ld==='loading') return `<div class="act" data-act-state="loading">${live}<div style="font-size:var(--t-meta);color:var(--color-neutral-600);padding:var(--s-3) 2px;">${busyHtml(i18t('set_loading'))}</div></div>`;
  if(ld==='failed') return `<div class="act" data-act-state="failed">${live}<div style="font-size:var(--t-meta);color:var(--color-neutral-600);padding:var(--s-3) 2px;">${esc(i18t('act_load_failed'))} <button type="button" class="ui-link" data-act-retry>${esc(i18t('act_load_retry'))}</button></div></div>`;
  const feed=buildActivityFeed().map(a=>{ const S=actSayOf(a); return Object.assign({},a,{ kind:S.kind, line:S.line, badge:S.badge, say:S.say||'' }); });
  const n={}; feed.forEach(a=>{ n[a.kind]=(n[a.kind]||0)+1; });
  if(_actChip!=='all'&&!n[_actChip]) _actChip='all';
  const shown=feed.filter(a=>_actChip==='all'||a.kind===_actChip);
  const chip=(k,word)=>`<button type="button" class="act-chip${_actChip===k&&k!=='all'?' is-narrow':''}" data-act-chip="${k}" aria-pressed="${_actChip===k}">${esc(word)}</button>`;
  const time=a=>{ const d=new Date(a.at||0); return actDayOf(a.at)==='today'&&!isNaN(d)?d.toLocaleTimeString(typeof langLocale==='function'?langLocale():undefined,{hour:'2-digit',minute:'2-digit'}):a.when; };
  /* THE TRAIL IS STORED TEXT AND IS PRINTED AS TEXT (26 Sep 2026): a line's detail carries whatever a colleague typed */
  const row=a=>{ const q=actQuoteOf(a);
    return `<button type="button" class="act-r is-${a.kind}" data-sel-act="${esc(a.id)}" title="${esc(a.txt)}"><i class="act-dot" aria-hidden="true"></i><span class="act-w"><b>${esc(a.line||a.txt)}</b><span class="act-ref">${window.refHtml?refHtml(a.ref||a.id):esc(a.ref||a.id)}</span>${q?`<q class="act-q">${esc(q)}</q>`:''}</span>`
      +`<span class="act-e"><span class="act-t">${esc(time(a))}</span><span class="act-b">${esc(i18t('act_k_'+(a.badge||a.kind)))}</span></span></button>`; };
  const days=['today','yesterday','earlier'].map(d=>{ const G=shown.filter(a=>actDayOf(a.at)===d); return G.length?`<div class="act-h">${esc(i18t('act_d_'+d))}</div><div class="act-tl">${G.map(row).join('')}</div>`:''; }).join('');
  return `<div class="act" data-act-state="ready">
      ${live}
      ${feed.length?`<div class="act-chips" role="group" aria-label="${esc(i18t('sh_activity'))}">${chip('all',i18t('act_k_all'))}${ACT_KINDS.filter(k=>n[k]).map(k=>chip(k,i18t('act_k_'+k))).join('')}</div>${days}`
        :`<div style="font-size:var(--t-meta);color:var(--color-neutral-600);padding:var(--s-3) 2px;">${i18t('ap_no_activity')}</div>`}
    </div>`;
}
/* "NOTHING NEEDS YOU RIGHT NOW" IS A REAL MESSAGE and a good one — an empty
   panel reads as a panel that failed to load.

   ---- GREEN IS NEWS AND IT ANNOUNCES ITSELF ONCE (owner-asked 23 Aug 2026) ----
   "The ready to sign alert will flash green just like the bell flashes green,
   but in this case it will also flash in the alert panel."
   TWO CLASSES, and they are two different facts: `al-good` is the row's TONE
   (green ink and a green edge — it stays for as long as the row does), `al-news`
   is whether this reader has seen it yet (three blinks, then nothing). The
   colour is not the announcement and the announcement is not the colour; the
   bell has kept those apart since the day it went green and this row has to
   agree with it or the two say different things about one signal.
   The inline styles stay inline: this panel has been written that way since it
   was built, the classes carry only what a stylesheet can say and a style
   attribute cannot — a state, an animation, and a media query. */
/* Rows of one kind that say the same words, in the order buildAlerts sorted
   them (kind by kind), become one group; anything else is a group of one. */
const ALERT_GROUP_SHOW=3;
function alertGroupsOf(rows){
  /* ONE HEADING ONCE (the Board walk-through, 15 Oct 2026): "1 detail to fill"
     stood three times, split by a "2 details to fill" row between each. A
     group gathers every row that says the same words, wherever buildAlerts
     sorted it; the group stands where its first row stood. */
  const out=[], at=new Map();
  rows.forEach((a,i)=>{
    const k=a.kind+'\u0001'+a.text;
    const g=at.get(k);
    if(g) g.rows.push({a,i});
    else { const n={ kind:a.kind, text:a.text, rows:[{a,i}] }; at.set(k,n); out.push(n); }
  });
  return out;
}
/* ONE ROW. In a group the shared words are on the group's line, so the row
   leads with the contract's name and keeps its own sub-line and reference. */
function alertRowHtml(a, i, inGroup){
  /* A ROW IN A GROUP, AS DRAWN (SAP pop-ups, 10 Oct 2026): the other side's
     initials, the agreement, "ref · counterparty", and Open at the right —
     the whole row is still the one button it always was. */
  if(inGroup){
    const c=(typeof getContract==='function' && a.id)?getContract(a.id):null;
    const cp=(c&&c.counterparty)||'';
    const ini=String(cp||a.name||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'·';
    return `
          <button data-alert-i="${i}" data-alert-kind="${a.kind}"${a.hint?` title="${esc(a.hint)}"`:''} class="al-row al-grow${a.tone==='green'?' al-good':''}${a.news?' al-news':''}">
            <span class="al-av" aria-hidden="true">${esc(ini)}</span>
            <span style="flex:1;min-width:0;">
              <span class="al-t">${esc(a.name||a.ref||a.id)}</span>
              <span class="al-sub2"><span class="hati-ref">${esc(a.ref||a.id)}</span>${cp?' \u00b7 '+esc(cp):''}</span>
            </span>
            <span class="al-open" aria-hidden="true">${esc(i18t('act_open'))}</span>
          </button>`;
  }
  return `
          <button data-alert-i="${i}" data-alert-kind="${a.kind}"${a.hint?` title="${esc(a.hint)}"`:''} class="al-row${a.tone==='green'?' al-good':''}${a.news?' al-news':''}" style="display:flex;gap:9px;width:100%;padding:9px 2px;border:0;border-bottom:1px solid var(--color-divider);background:transparent;text-align:left;cursor:pointer;color:var(--color-text);font:inherit;">
            <span style="width:8px;height:8px;border-radius:50%;background:${ALERT_TONE[a.tone]};flex:none;margin-top:5px;"></span>
            <span style="flex:1;min-width:0;">
              <span class="al-t" style="display:block;font-size:var(--t-meta);line-height:1.4;font-weight:var(--w-strong);">${esc(a.text)}</span>
              ${a.sub?`<span class="al-sub" style="display:block;font-size:var(--t-label);line-height:1.45;color:var(--color-neutral-600);margin-top:2px;">${esc(a.sub)}</span>`:''}
              ${a.name?`<span style="display:block;font-size:var(--t-label);color:var(--color-neutral-600);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(a.name)}</span>`:''}
              <span class="hati-ref" style="display:block;font-size:var(--t-label);color:var(--color-neutral-500);">${esc(a.ref||a.id)}</span>
            </span>
          </button>`;
}
/* ---- THE BELL'S PANEL, THE LEGORA WAY (owner, 23 Oct 2026: artifact
   WPfQyLgvpcjbTswNtGzwth) ----
   Two tabs. NEEDS YOU is the one desk (ndRead), drawn with Home's own rows —
   every row, both groups, the same one-word buttons and the same doors — so
   the bell, Home and the Board can never say different things. NEWS is what
   the bell hears that asks nothing of you (ndIsNews): grouped as before, never
   counted. A News tab with nothing in it is not drawn. Rows may be handed in
   (a check drawing a known set): they draw as the grouped list alone. */
let _alTab='need';
/* the bell's panel on its tab, asked by name ("news"): Jambo's door to it (navGoPlace) */
function alertsShowTab(k){
  _alTab=k==='news'?'news':'need';
  if(state.panelOpen&&panelFace()==='alerts') renderContextPanel(); else openPanel('alerts');
  return true;
}
function alertsListHtml(rows){
  return alertGroupsOf(rows).map(g=>{
          /* ---- ONE GROUP, ONE COUNT (SAP's notifications, owner's go 10 Oct
             2026) ----
             Eleven identical "Waiting on your approval" lines read as eleven
             news items. Rows of one kind saying the same thing are ONE group:
             its line said once with the count, then the contracts under it,
             three shown and the rest one press away. A row alone draws as it
             always did. Every row keeps its own data-alert-i, so a press still
             does the work it did. */
          if(g.rows.length===1) return alertRowHtml(g.rows[0].a, g.rows[0].i, false);
          const a0=g.rows[0].a, more=g.rows.length-ALERT_GROUP_SHOW;
          return `<div class="al-grp" data-al-grp>
            <div style="display:flex;align-items:center;gap:9px;padding:12px 2px 6px;">
              <span class="al-t" style="font-size:12px;font-weight:var(--w-label);color:var(--color-neutral-600);">${esc(a0.text)}</span>
              <span class="al-n" style="flex:none;font-size:var(--t-label);font-weight:var(--w-body);color:var(--color-neutral-600);font-variant-numeric:tabular-nums">${g.rows.length}</span>
              <span style="flex:1"></span>
            </div>
            ${g.rows.slice(0,ALERT_GROUP_SHOW).map(r=>alertRowHtml(r.a, r.i, true)).join('')}
            ${more>0?`<div data-al-folded hidden>${g.rows.slice(ALERT_GROUP_SHOW).map(r=>alertRowHtml(r.a, r.i, true)).join('')}</div>`:''}
            ${more>0?`<button type="button" class="ui-link" data-al-more style="margin:6px 0 8px 2px;font-size:var(--t-label)">${esc(i18tn('al_show_more',more,{n:more}))}</button>`:''}
          </div>`; }).join('');
}
function alertsPanelHtml(given){
  /* THE NEW LOOK (round 7, as drawn): one list, the same things Home lists, then News, not counted */
  if(!given&&typeof window.newLookOn==='function'&&newLookOn()&&typeof window.ndBellNlHtml==='function'){ try{ return ndBellNlHtml(ndRead()); }catch(_){ globalThis.hatiQuiet?.('app:alertsPanelHtml (1)', _); /* the list below */ } }
  if(given) return `<div style="padding:10px var(--s-3);">
        <div style="display:flex;align-items:center;gap:6px;font-size:var(--t-micro);color:var(--color-neutral-600);margin-bottom:var(--s-2);">
          <span style="width:6px;height:6px;border-radius:50%;background:${given.length?'var(--st-amber-dot)':'var(--st-green-dot)'};"></span>${i18t('ap_scope_you')}
        </div>${given.length?alertsListHtml(given):''}</div>`;
  let D=null; try{ D=window.ndRead?ndRead():null; }catch(_){ globalThis.hatiQuiet?.('app:alertsPanelHtml (2)', _); D=null; }
  const news=(D&&D.news)||[], n=D?D.n:0;
  if(_alTab==='news'&&!news.length) _alTab='need';
  const tab=(k,word,num)=>`<button type="button" role="tab" class="al-tab${_alTab===k?' on':''}" data-al-tab="${k}" aria-selected="${_alTab===k}">${esc(word)} <span class="al-tab-n">${num}</span></button>`;
  const none=`
          <div style="padding:26px 6px;text-align:center;">
            <div style="width:38px;height:38px;margin:0 auto 10px;display:grid;place-items:center;border-radius:50%;background:var(--st-green-bg);color:var(--st-green-fg);">&#10003;</div>
            <div style="font-size:var(--t-body);font-weight:var(--w-strong);color:var(--color-text);">${i18t('ap_nothing_needs_you')}</div>
            <div style="font-size:var(--t-meta);color:var(--color-neutral-600);margin-top:var(--s-1);line-height:1.5;">${i18t('ap_nothing_needs_you_sub')}</div>
          </div>`;
  const body=_alTab==='news'
    ? `<div class="al-news" style="padding:2px var(--s-3) 10px;">${alertsListHtml(news)}</div>`
    : (n&&window.ndPanelHtml ? `<div class="nd-pan" aria-label="${esc(i18t('ap_scope_you'))}">${ndPanelHtml(D)}</div>` : none);
  return `<div class="al-tabs" role="tablist">${tab('need',i18t('al_tab_need'),n)}${news.length?tab('news',i18t('al_tab_news'),news.length):''}</div>${body}`;
}

/* ============================================================ JURISDICTION (shell header) */
/* ---- ONE LOOK: NO DARK MODE, NO BRAND SWITCH (owner, 20 Oct 2026) ----
   "Let's not implement the dark theme. Remove it from HaTi. Only dark theme
   will be on the explorer and brain as designed today." With the Chambers
   design HaTi has one appearance, so the theme button, the Blue / Green
   swatches, the stored light-or-dark and brand keys, and every reader of them
   went together (the pre-paint script at the top of index.html clears what a
   browser kept). Explorer's map and the Brain draw their own dark stage
   (`.ig-brain`, `#ig-page.hb-dark`, brain.js's own sheet); nothing here
   decides it. */

/* ---------- Jurisdiction switcher (top header) ----------
   This control existed and did nothing: it set a data attribute and told the
   reader their jurisdiction had switched, while the app went on formatting
   money as KES, telling the Copilot the contract was under Kenyan law, and
   citing a Kenyan Act on the executed copy. A switch that reports a change it
   did not make is worse than no switch, because the reader believes it.

   It is wired now. The code is the pack id from js/jurisdiction.js, so
   pressing it moves the currency, the governing-law sentences, the scanner's
   statute checks and the playbook's positions together — and the screen is
   repainted, because half the app would otherwise keep showing the old market
   until something else happened to redraw it. */
const REGIONS={ SE:{ id:'sweden', label:'Sweden (EU/GDPR)' }, KE:{ id:'kenya', label:'Kenya (KICA/ODPC)' } };
const regionCodeFor = id => Object.keys(REGIONS).find(k=>REGIONS[k].id===id) || 'KE';
function applyRegion(code){
  state.region=code;
  const root=document.documentElement; if(root&&root.setAttribute) root.setAttribute('data-region',code);
  /* No buttons to paint any more — the market is a select in Settings, which
     renders its own current value. The data-region attribute stays: stylesheets
     and the compliance badge read it. */
}
function setRegion(code,opts){
  if(!REGIONS[code]) return;
  /* The jurisdiction is the record; the code is this control's label for it. */
  if(window.jxSet) jxSet(REGIONS[code].id);
  applyRegion(code);
  try{ localStorage.setItem('hati-region',code); }catch(e){ globalThis.hatiQuiet?.('app:setRegion', e);}
  if(opts&&opts.silent) return;
  /* Everything on screen was rendered against the old market. */
  if(window.setView) setView(state.view||'dashboard');
  if(window.toast) toast(`Jurisdiction switched to ${REGIONS[code].label} — money, governing-law checks and Jambo briefings follow it`);
}

/* ============================================================ COMMAND-BAR + PANEL WIRING (once) */
function wireShell(){
  // nav
  const nav=document.getElementById('nav');
  wireNavFolds();
  nav&&nav.addEventListener('click',e=>{
    // a section header (+/-) toggles its tabs; a tab navigates
    const head=e.target.closest('[data-section-toggle]');
    if(head){ const sec=head.closest('.nav-section'); openNavSection(sec,!sec.classList.contains('open')); return; }
    /* THE CONTRACTS OPENER IS THE CONTRACTS DOOR (the overnight work order,
       step 7, the drawing's "the rail's Contracts door opens Home's Document
       face with no paper chosen"): its item went, so a press opens the
       Contracts place. A pointer that can hover gets the place alone, the
       fly-out shut until it leaves the row (navFoldRest — the fly-out had
       covered the place's head); the keyboard and a touch screen get the
       place AND the fly-out with Negotiations and Parties (the one way to
       them there), and pressed again ON the place the fly-out shuts.
       A TAP OPENS THE PLACE ALONE (owner, 15 Oct 2026: "go with your
       suggestions" — on the iPad the fly-out came up over the place with
       every tap): a touch from anywhere else opens the place and nothing
       over it; a touch ON the place brings the fly-out; again, it shuts. The
       keyboard keeps the place and the fly-out together. */
    const opener=e.target.closest('[data-nav-fold-open]');
    if(opener){ const f=opener.closest('.nav-fold'); if(f){ const k=opener.getAttribute('data-nav-fold-open');
      const here=k==='register' && !!(window.regPlaceUp&&regPlaceUp());
      if(f.classList.contains('is-open') && (k!=='register' || here)) navFoldCloseAll();
      else if(k!=='register') navFoldOpen(f, e.detail===0);
      else { setView('register');
        if(!navFoldPressFlies(e)) navFoldRest(f);
        else if(e.detail===0 || here) navFoldOpen(f, e.detail===0);
        else navFoldCloseAll(); } } return; }
    const btn=e.target.closest('[data-view]');
    if(btn){ navFoldCloseAll();
      const v=btn.getAttribute('data-view');
      /* ---- THE NEGOTIATIONS DOOR ASKS A DIFFERENT QUESTION ----
         Every other item in this list names a view and setView draws it. This
         one names a PLACE with no agreement attached, and "which negotiation"
         has an answer state.activeId cannot give: it still holds whatever
         contract the reader last opened anywhere in the app, so a bare
         setView('redline') would have opened a draft nobody has ever redlined.
         IT OPENS THE LIST, ALWAYS (owner-asked 24 Aug 2026: "when i click on
         the contracts tab on the nav panel, i get a list of contracts. This
         should be the same when i click on the negotiation tab"). It used to
         reopen whichever negotiation was open last, which was deliberate — put
         the reader back where they were working — and the owner has reversed
         it. THE MEMORY IS KEPT, NOT DELETED: negoRememberOpened and
         negoLastOpened still record and still answer, so this is one argument
         to put back if it is ever wanted. Every OTHER door into a negotiation
         is untouched — a decision card, a returned-changes notice, a playbook
         finding — because each of those names its contract. And the phone's
         own bottom bar already landed on the list, so the two shells agree
         now rather than differ. */
      if(v==='redline'&&window.openNegotiations) openNegotiations({list:true});
      /* ---- AND THE OBLIGATIONS DOOR NARROWS TO ITS OWN COUNT ----
         This door's badge counts what is LATE across the book, and a bare
         setView landed on the page's default narrowing — every open
         obligation at any horizon — so a door reading 1 opened a list of 4.
         The standing rule is that the number on a door matches the list
         behind it. It also states the whole filter set, which is what clears
         a narrowing the reader left behind an hour ago. */
      else if(v==='obligations'&&window.obwGoFiltered)
        /* Only while the badge is SAYING something. At zero the door carries
           no number, so there is nothing for the list to match and narrowing
           to an empty cut would be a door onto a blank page. */
        obwGoFiltered((window.obligationsDoorCount&&obligationsDoorCount())?{state:'overdue'}:{});
      /* THE HOME DOOR LEAVES THE CONTRACTS PLACE FOR THE BOARD (step 7, the
         drawing): the place is the Contracts door's, so Home is not it. */
      else if(v==='dashboard'&&window.hbOpenHome&&!(window.mPhone&&mPhone())) hbOpenHome();
      else setView(v);
      // On a phone the nav is a drawer over the page: having chosen a
      // destination, get out of the way of it.
      closeNavDrawer();
    }
  });

  /* The two ways out of the floating menu: the scrim and Escape. */
  document.getElementById('nav-scrim')?.addEventListener('click',closeNavDrawer);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && !document.querySelector('[data-top-overlay]')) closeNavDrawer(); });

  // command-bar search → register filter
  const search=document.getElementById('cmd-search');
  if(search){
    search.addEventListener('input',()=>{
      /* ON SETTINGS IT IS THE ⌘K BOX (paintSearchFace): what was typed goes
         into the palette, which leads with settings here */
      if(state.view==='team'){ const typed=search.value; search.value=''; openCommandPalette(typed); return; }
      const q=search.value;
      /* ---- IT WRITES TO THE SEAT IT LANDS ON, NOT THE ONE IT WAS PRESSED
         FROM (owner-reported 10 Sep 2026) ----
         regState() answers for whichever page is showing, and this box always
         opens CONTRACTS. Typed from Negotiations it therefore wrote the query
         onto that page's filters and then opened a register that had never
         heard of it — MEASURED: {contractsQuery:"", negoQuery:"lease"}.

         regShowOnly has cleared the scope before reading the state since it was
         written, in its own words: "a calendar day pressed while the reader
         happened to be on the Negotiations page would write its answer into
         that page's filters and then open a register that had never heard of
         it." Same door, same fix, one line. */
      /* the list is ON SCREEN on the Contracts page (the phone) or on Home's
         Contracts place (step 7): typing there narrows it where it stands */
      const here=state.view==='register'||!!(window.regPlaceUp&&regPlaceUp());
      if(window.regSetScope){ regSetScope(null); }
      if(window.regState){ const R=regState();
        /* TYPED ON ANOTHER PAGE, IT IS A DOOR, AND A DOOR LANDS ON FRESH
           FILTERS (Young ruled 27 Sep 2026): the stage or the named set left
           from an earlier visit would otherwise cut the search's results. Typed
           while Contracts is on screen it narrows inside what is there, as
           every filter on the page does. The box itself is kept — it holds
           what the reader is typing. */
        if(!here && window.regFiltersAtRest) regFiltersAtRest(R);
        R.query=q; R.page=1; }
      if(!here){ setView('register'); }
      else if(window.renderRegisterBody){ renderRegisterBody(); }
      const rs=document.getElementById('reg-search'); if(rs&&rs!==search) rs.value=q;
      /* ONE FACT, ONE BOX'S WORDS (the owner's Q1, 21 Oct 2026: keep both
         boxes, never two disagreeing): the list head's box on screen shows
         the query this box just wrote (js/views/listhead.js) */
      if(window.lhBoxSet) lhBoxSet();
    });
    /* JAMBO'S MAP (owner, 18 Oct 2026: "wire the map into the top search
       bar"): words no contract matches are a request, not a search — Enter
       takes "where do I change my language?" where Jambo's box would
       (jmRead → jmRunAct). Words that match a contract stay a search. */
    search.addEventListener('keydown',e=>{
      if(e.key!=='Enter'||e.isComposing||state.view==='team'||typeof window.jmRead!=='function') return;
      const q=search.value.trim(); if(!q) return;
      if(window.regFiltered){ let n=0; try{ n=regFiltered().length; }catch(_){ globalThis.hatiQuiet?.('app:wireShell (1)', _); n=0; } if(n) return; }
      /* ONE READER FOR EVERY JAMBO BOX (19 Oct 2026): a contract named any
         way ("mk 345"), a place with what to show there, read first; else the map */
      let u=null; try{ u=(typeof window.caUnderstand==='function')?caUnderstand(q,{ box:'bar' }):null; }catch(_){ globalThis.hatiQuiet?.('app:wireShell (2)', _); u=null; }
      let a=null; try{ a=u?null:jmRead(q); }catch(_){ globalThis.hatiQuiet?.('app:wireShell (3)', _); a=null; } if(!a&&!u) return;
      e.preventDefault();
      /* the words were a request: off the Contracts list, out of the box */
      if(window.regSetScope) regSetScope(null);
      if(window.regState){ const R=regState(); R.query=''; R.page=1; }
      search.value=''; const rs=document.getElementById('reg-search'); if(rs&&rs!==search) rs.value='';
      /* and the list head's box on the page says the same (Q1, "keep both boxes") */
      if(window.lhBoxSet) lhBoxSet();
      if(window.regPlaceUp&&regPlaceUp()&&window.renderRegisterBody) try{ renderRegisterBody(); }catch(_){ globalThis.hatiQuiet?.('app:wireShell (4)', _);}
      if(u){ if(u.kind==='go'&&!u.missing&&!u.narrowOff&&!(window.caIsCardWord&&caIsCardWord(u.place))&&window.caGo&&caGo(u)) return;
        if(window.caHandHome) caHandHome(q,u); return; }
      if(window.jmRunAct) jmRunAct(a,q);
    });
  }

  document.addEventListener('keydown',e=>{
    /* THE KEYS ARE THE SHELL'S, NOT THE BAR'S SEARCH'S (round 1, 29 Oct 2026): wired here, so the bar's box leaving
     takes none of them with it. Cmd/Ctrl+K → Jambo's box (works even while typing in a field) */
    /* RE-POINTED 19 Nov 2026 (owner: "1, yes"): ⌘K / Ctrl K opens the launchpad, the jump window in the middle */
    if((e.metaKey||e.ctrlKey)&&(e.key==='k'||e.key==='K')){ e.preventDefault(); openCommandPalette(); return; }
    /* ⌘B / Ctrl+B → collapse or open the sidebar. The settled binding —
       verified in shadcn's own source, which is the de-facto modern
       dashboard implementation, and the same key Vercel and Linear use.
       toggleRail() already knows the difference between the two worlds: above
       the float line it flips the stored preference, below it opens and
       closes the floating layer and leaves the preference alone.

       IT IS GUARDED WHERE ⌘K IS NOT, AND THAT IS THE WHOLE CARE HERE.
       ⌘K is deliberately allowed while typing — a jump palette is useful
       mid-sentence. ⌘B is BOLD in a rich-text editor, and this product has
       ten contenteditable surfaces: js/richpaste.js:400 binds ⌘B/I/U on the
       editor element itself for exactly that. That handler calls
       preventDefault but NOT stopPropagation, so the event still reaches
       this one — unguarded, typing ⌘B in a clause editor would bold the
       words AND collapse the sidebar. Both belts: an editable target is
       skipped outright, and a already-handled event is left alone. */
    if((e.metaKey||e.ctrlKey)&&(e.key==='b'||e.key==='B')){
      if(e.defaultPrevented) return;
      const t=e.target;
      if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||''))) return;
      e.preventDefault(); toggleRail(); return;
    }
    if(e.key==='/'&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)){ e.preventDefault(); openCommandPalette(); }
  });
  // global jump palette (⌘K hint button in the search box)
  // global jump palette (⌘K hint button in the search box)
  document.getElementById('cmd-k-hint')?.addEventListener('click',e=>{ e.preventDefault(); e.stopPropagation(); openCommandPalette(); });

  // Export and + New contract are drawn into the page header per view, so they
  // are bound by delegation — binding once at startup would hold a reference to
  // a button that the next render replaces.
  renderNewMenu();
  const nm=document.getElementById('new-menu');
  document.addEventListener('click',e=>{
    const exp=e.target.closest?.('[data-page-export]');
    if(exp){ Promise.resolve(exportWorkingSetCsv()).catch(err => globalThis.hatiQuiet?.('app:exportWorkingSetCsv', err)); return; }
    const up=e.target.closest?.('[data-page-upload]');
    if(up){ if(typeof pdDropDoor==='function' && pdDropDoor()) return; if(window.openUploadModal) openUploadModal(); return; }
    const nb=e.target.closest?.('[data-page-new]');
    if(nb){
      e.stopPropagation();
      /* The pop-up, not the menu — see openNewMenu. */
      if(window.openNewAgreement){ openNewAgreement(); return; }
      if(nm.classList.contains('hidden')){
        renderNewMenu();
        // Anchored under its trigger and clamped to the viewport, because the
        // trigger is no longer in a fixed strip at a known position.
        const r=nb.getBoundingClientRect();
        nm.style.top=Math.round(r.bottom+6)+'px';
        nm.style.left=Math.round(Math.min(Math.max(8,r.right-300),window.innerWidth-308))+'px';
      }
      nm.classList.toggle('hidden');
      return;
    }
    if(nm&&!nm.classList.contains('hidden')&&!nm.contains(e.target)) nm.classList.add('hidden');
  });

  // Copilot
  /* ONE FUNCTION, TWO DOORS. The bar's spark and the column's Ask Copilot
     button are the same act; delegated on a marker rather than bound to each,
     so a third door added later needs no third listener. */
  document.addEventListener('click',e=>{
    /* THE BAR'S ✦ OPENS JAMBO ALREADY POPPED OUT, on any page (owner, 14 Nov
       2026; ai.js aiStarPress): the window that stays on top of other apps
       where the browser has one, else the window in the page (aiWinToggle,
       "The old chat window", 21 Oct 2026); pressed again it closes */
    if(e.target.closest?.('#cmd-ai')){ aiStarPress(); return; }
    if(e.target.closest?.('[data-copilot-proxy]')) openAI();
  });
  /* THE WORKSPACE-STATUS FOOT FOLDS (owner-asked 20 Aug 2026): the handle
     toggles the sheet that slides up over the nav; Escape closes it. Open
     state is per sitting, on the element — a posture, never a setting. */
  const footSet=open=>{
    const w=document.getElementById('foot-wrap'); if(!w) return;
    w.classList.toggle('open',open);
    document.getElementById('foot-toggle')?.setAttribute('aria-expanded',open?'true':'false');
    document.getElementById('foot-sheet')?.setAttribute('aria-hidden',open?'false':'true');
  };
  document.getElementById('foot-toggle')?.addEventListener('click',()=>{
    const w=document.getElementById('foot-wrap');
    footSet(!(w&&w.classList.contains('open')));
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape') return;
    const w=document.getElementById('foot-wrap');
    if(w&&w.classList.contains('open')) footSet(false);
  });

  /* ONE DOOR TO THE SIDE PANEL (owner picked "The SAP Way", 9 Nov 2026): the clock and the Guide's door left the bar */
  document.getElementById('hdr-notify')?.addEventListener('click',panelDoorPress);
  /* THE LAUNCHPAD (19 Nov 2026): the bar's top-left symbol opens the jump window in the middle, drawn as Bento, the Legora way */
  lpWire();
  /* CHAT IS THE CONTRACT'S CONVERSATION, so it opens the notes face with no
     change named — openNotesPanel is the one door onto that face and this is
     the press arriving there, never a second way of putting the panel up.

     ---- DELEGATED SINCE 20 SEP 2026, because the button MOVED ----
     The door left the shell bar for the contract's own acts row (roomChecksHtml
     → roomChatDoorHtml, Young's ruling). That head is REBUILT on every render,
     so a listener bound once to the element found at boot would be attached to
     a node thrown away by the first repaint — live-looking and dead, which is
     the fault f295 wrote down after the same thing happened to Prepare
     redlines. One listener on the document, resolving the button at press
     time; `_hdrChatWired` keeps it to one however often wireShell runs. */
  if(!document._hdrChatWired){
    document._hdrChatWired=true;
    document.addEventListener('click',e=>{
      const b=e.target&&e.target.closest&&e.target.closest('#hdr-chat');
      if(!b||b.disabled) return;
      const id=chatContractId(); if(!id) return;
      /* ONE NOTES DOOR (ONE TRAIL, owner 19 Oct 2026): while Jambo's Redlines
         face is up beside this paper, the paper's Notes turns the column to the
         notes in place — the head's own Notes press — never a second drawer */
      const head=(window.pdRedShows&&pdRedShows())?document.querySelector('#pd-redface [data-rl-notes-all]'):null;
      if(head){ head.click(); return; }
      openNotesPanel(id);
    },false);
  }
  try{ paintChatDoor(); }catch(_){ globalThis.hatiQuiet?.('app:wireShell (5)', _);}
  /* A layer needs a way out that is not the button that opened it — the reader
     who pressed a header icon should not have to find that icon again. Scrim,
     its own close button, and Escape, which is what every other layer in this
     product answers to. */
  document.getElementById('panel-close')?.addEventListener('click',closeContextPanel);
  document.getElementById('panel-scrim')?.addEventListener('click',closeContextPanel);
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||!state.panelOpen) return;
    /* The Copilot sits ON TOP of this panel, and a modal on top of both. One
       Escape closes one layer, and it must be the one the reader can see —
       so this stands down while either of those is up. */
    { const ap=document.getElementById('ai-panel'); if(ap&&ap.classList.contains('open')&&!ap.classList.contains('ai-stepaside')) return; }
    if(document.getElementById('modal-root')?.firstChild) return;
    /* …and a question on top of it (confirmDialog, promptDialog) is the layer
       Escape belongs to (26 Sep 2026, the overnight clean-up): answering "Send
       this to Nandi Dairy?" with Escape also shut the drawer and threw the
       note being written away (measured). */
    if(document.querySelector('[data-top-overlay]')) return;
    closeContextPanel();
  });
  // sidebar → icon rail, and back
  document.getElementById('cmd-rail')?.addEventListener('click',toggleRail);
  /* Applied at wiring time, not at sign-in: the shell is in the document from
     the first paint and a reader who collapsed it last week must not watch it
     stand at 256px and then jump. */
  applyRail();
  /* The bell is wired with the panel toggle above — see openPanel. It used to
     be wired HERE, to a handler that clicked the other button. */

  // jurisdiction switcher (top header)
  // closeNavDrawer because below 900 this control lives INSIDE the sidebar
  /* The stored JURISDICTION is the truth, not this control's own key: a
     workspace that set its market on another device (it rides on the org
     record) must not have it silently reverted by whatever this browser last
     had in localStorage. */
  /* The stored jurisdiction is the truth. This no longer paints a control —
     it sets data-region on the root, which the stylesheets and the compliance
     badge read. Silent, because nothing is being changed here. */
  setRegion(regionCodeFor(window.jxId?jxId():'kenya'),{silent:true});
  /* THE LANGUAGE IS SET IN SETTINGS › YOU (Chambers, 20 Oct 2026: the
     switch left the bar). The static shell is still painted in the reader's
     language before the first render. */
  if(typeof applyLanguage==='function') try{ applyLanguage({repaint:false}); }catch(_){ globalThis.hatiQuiet?.('app:wireShell (6)', _);}
}

/* WHAT REDRAWS WHEN THE LANGUAGE CHANGES. js/i18n.js rewrites the static markup
   itself and then calls this for everything the app DRAWS — which is most of
   it. Kept here rather than in i18n.js because it is the router's business
   which screen is open, and i18n.js has no opinion about screens.

   i18n.js does not call this while something is being edited; see
   langEditingNow() there for why a language switch must never cost unsaved
   work. */
if(typeof window!=='undefined') window.onLanguageChange=function(){
  try{
    /* The SIDEBAR'S OWN FURNITURE, which no view redraws: the profile line
       carries the reader's role, and the folder list its counts. Without this
       the role under your own name stayed in whatever language you signed in
       with, on every screen. */
    window.renderSideUser && renderSideUser();
    window.renderSideFolders && renderSideFolders();
    updateSidebarCounts();
    renderPageHeader&&renderPageHeader();
    /* THE COPILOT PANEL IS FURNITURE TOO, and no view redraws it — it is a
       body-level layer, not part of the page. Its greeting and its suggested
       questions are the panel's own wording and must
       follow the reader; the CONVERSATION is a record and is deliberately left
       exactly as it was written. Guarded, because a stage without the panel
       still calls this. */
    try{
      if(window.ai && (ai.open || (window.aiPopped && aiPopped()))){
        window.renderAIFeed && renderAIFeed();
        window.renderAISuggest && renderAISuggest();
      }
    }catch(e){ globalThis.hatiQuiet?.('app:onLanguageChange (1)', e);}
    /* Re-entering the SAME view, which setView already treats as a repaint and
       not a navigation — it puts the scroll position back afterwards, so the
       reader stays exactly where they were rather than being thrown to the top
       of the page for changing a setting. */
    setView(state.view);
  }catch(e){ globalThis.hatiQuiet?.('app:onLanguageChange (2)', e);}
};

// default panel state — closed on load/refresh; the user opens it with the
// panel toggle (never auto-summoned by a page load)
if(state.panelOpen===undefined) state.panelOpen=false;

/* BOOT
   1. #share=… in the URL → counterparty portal (no login needed)
   2. HaTi server present → API mode (central storage, live shares)
   3. No server → static mode backed by this browser's localStorage
   Either mode: no workspace → setup screen; no session → login. */
(async function boot(){
  const m=location.hash.match(/^#share=(.+)$/);
  if(m){ await portalEntry(m[1]); return; }
  const adv=location.hash.match(/^#advice(?:=(.*))?$/);
  if(adv){ await adviceEntry(adv[1]||''); return; }
  const rs=location.hash.match(/^#reset=(.+)$/);
  let st=null;
  try{ const r=await fetch('api/status',{credentials:'same-origin'}); if(r.ok) st=await r.json(); }catch(e){ globalThis.hatiQuiet?.('app:boot (1)', e);}
  /* THE NEW LOOK FOR PEOPLE OUTSIDE (round 8): the company's own setting, read before anyone signs in */
  window._outsideLook=!!(st&&st.outsideLook); if(typeof window.outsideLookApply==='function') outsideLookApply();
  if(st && st.mode==='api'){
    REMOTE={ org:st.orgName?{name:st.orgName}:null, me:null, users:[] };
    /* NO DEMO BOOK ON A SERVER (21 Nov 2026): state is born holding the thirty sample contracts, which only the
       browser-only mode keeps. On a server the book is the server's, so it is empty until loadBootstrap brings it —
       the sample book sat in memory through sign-in, and anything painted meanwhile (the Board counted 29 live) read
       contracts that do not exist. The setup screen's "start with sample data" builds its own set (sampleContracts). */
    state.contracts=[];
    if(rs){ renderAuth('reset:'+rs[1]); return; }
    if(!st.setup){ renderAuth('setup'); return; }
    if(!st.authed){ renderAuth('login'); return; }
    try{ await loadBootstrap(); startApp(); }
    catch(e){ globalThis.hatiQuiet?.('app:boot (2)', e); renderAuth('login'); }
    return;
  }
  hydrate();
  if(!getOrg()){ renderAuth('setup'); return; }
  if(!getSession()||!currentUser()){ localStorage.removeItem(LS.session); renderAuth('login'); return; }
  startApp();
})();

// Shell listeners are static (the shell markup ships in index.html), so wire
// them once at load — this also covers login completed from the auth screen,
// which calls startApp() directly.
wireShell();

/* ═══ CTRL+P PRINTS THE PAGE YOU ARE LOOKING AT ═══
   MEASURED before this existed, with emulateMedia({media:'print'}) on a real
   server: on the contract room's Document tab, on the calendar and on the
   negotiation page, document.body.innerText came back as THE EMPTY STRING —
   2,092 characters on screen and 0 in print. The cause is the print sheet's
   own isolation: `body>*{display:none!important}` with #print-root the single
   escape, and the ONLY code that ever filled #print-root was the counterparty's
   side (js/views/portal.js) and the branding preview. The owner's side never
   filled it, so every owner-side screen printed a blank sheet — and the
   calendar shipped a Print row calling window.print() straight into it.

   THE MECHANISM IS THE ONE PORTAL.JS ALREADY USES, not a second one: fill
   #print-root, print, clear it. It runs on `beforeprint`, so it covers Ctrl+P,
   the browser menu and every existing window.print() caller at once.

   IT NEVER OVERWRITES A DELIBERATE FILL. portal.js and the branding preview
   compose their own print sheet and then call window.print(); this only acts
   when #print-root is EMPTY, so those paths are untouched.

   WHAT IT PRINTS: the contract surface if one is on screen — that is what
   somebody printing from a contract wants — and otherwise the view's own
   content, so the register and the calendar print as the list they are. */
function printSurface(){
  const pick = ['.rl-paper','.doc-surface','.hati-doc','#print-doc'];
  for (const sel of pick){
    const el = document.querySelector(sel);
    if (el && el.getClientRects().length) return el;
  }
  return document.getElementById('content-scroll')
      || document.getElementById('content')
      || null;
}
/* the contract's paper on screen, the one thing still copied into #print-root */
function printPaperSurface(){
  for (const sel of ['.rl-paper','.doc-surface','.hati-doc','#print-doc']){
    const el = document.querySelector(sel);
    if (el && el.getClientRects().length) return el;
  }
  return null;
}
const PRINT_PANELS = '#ig-dock, .ins-panel, .st-side, #ai-panel, .cal-cop';
const _prVis = e => !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
const _prArea = e => { const r = e.getBoundingClientRect(); return r.width * r.height; };
/* THE PAGE ON SCREEN: walking down from #content, the largest shown part that is not Jambo's side panel and does not
   hold it — the page column beside the panel; with no panel, the content itself */
function printPageOf(){
  const root = document.getElementById('content'); if (!_prVis(root)) return null;
  const panel = [...document.querySelectorAll(PRINT_PANELS)].find(_prVis) || null;
  if (!panel || !root.contains(panel)) return printPageDown(root);
  let node = root;
  for (let i = 0; i < 14 && node; i++){
    const kids = [...node.children].filter(_prVis);
    if (kids.includes(panel)){ const others = kids.filter(k => k !== panel).sort((a, b) => _prArea(b) - _prArea(a)); return printPageDown(others[0] || null); }
    node = kids.find(k => k.contains(panel)) || null;
  }
  return null;
}
/* …and down through the frames that only hold it (Home's column holds the Contracts place, laid over it): while one
   shown part fills nearly all of it, that part is the page — a canvas drawn over the page is never it */
function printPageDown(el){
  for (let i = 0; i < 10 && el; i++){
    const a = _prArea(el); if (!a) break;
    const kids = [...el.children].filter(k => _prVis(k) && k.tagName !== 'CANVAS' && k.tagName !== 'svg' && !k.matches('.wm-stage'));
    const big = kids.sort((x, y) => _prArea(y) - _prArea(x))[0];
    if (!big || _prArea(big) < a * 0.85 || kids.filter(k => _prArea(k) > a * 0.25).length > 1) break;
    el = big;
  }
  return el;
}
/* marks the page, its way up and every scroller in it, so the print sheet shows them whole (index.html, A PAGE PRINTS
   IN PLACE); false when there is no page to print */
function printInPlaceOn(){
  const page = printPageOf(); if (!page) return false;
  document.body.classList.add('pr-inplace');
  page.setAttribute('data-pr-page', '');
  for (let e = page.parentElement; e && e !== document.body; e = e.parentElement) e.setAttribute('data-pr-path', '');
  page.querySelectorAll('*').forEach(e => { if (e.scrollHeight > e.clientHeight + 1 && /(auto|scroll|hidden)/.test(getComputedStyle(e).overflowY)) e.setAttribute('data-pr-open', ''); });
  if (page.scrollHeight > page.clientHeight + 1) page.setAttribute('data-pr-open', '');
  return true;
}
function printInPlaceOff(){
  document.body.classList.remove('pr-inplace');
  document.querySelectorAll('[data-pr-page],[data-pr-path],[data-pr-open]').forEach(e => { e.removeAttribute('data-pr-page'); e.removeAttribute('data-pr-path'); e.removeAttribute('data-pr-open'); });
}
function fillPrintRoot(){
  try{
    const root = document.getElementById('print-root');
    if (!root || root.innerHTML.trim()) return;      // a deliberate fill wins
    /* ---- THE SIGNING COPY PRINTS AS ITS OWN PAGES (25 Sep 2026) ----
       Printing from the Signing tab — or from a signed contract, which every
       tab shows as the signed copy — prints the pages on screen, one sheet of
       A4 each, with the same running head and "Page 2 of 6". */
    const sign = document.querySelector('#doc-signwrap .pg-sheet');
    if (sign && sign.getClientRects().length && sign._pgInfo && window.pagesPrintPages){
      const pagesHtml = pagesPrintPages(sign);
      if (pagesHtml){
        root.dataset.autofill = '1';
        root.innerHTML = '<div class="pp-doc">' + pagesHtml + '</div>';
        if (window.pagesPrintPageRule) pagesPrintPageRule(true);
        return;
      }
    }
    /* A PAGE PRINTS IN PLACE (owner, 25 Nov 2026: printing Read down gave the phone's Home, the panel beside it and a
       cut-off list): a contract's paper is still copied into #print-root (above and below); every other page prints
       ITSELF, with its own styles — the page beside Jambo's panel, never the panel, never the bar; nothing hidden
       comes back, nothing is cut off at a scroller's foot (printInPlaceOn). */
    if (!printPaperSurface() && printInPlaceOn()) return;
    const src = printSurface();
    if (!src) return;
    const title = (document.querySelector('.room-name h1,#page-head h1,h1')||{}).textContent||'';
    root.dataset.autofill = '1';
    root.innerHTML =
      '<div style="font-family:var(--font-body);padding:var(--s-6);color:#1B2A28">'
      + (title ? '<h1 style="font-size:var(--t-page);font-weight:var(--w-title);margin:0 0 var(--s-4)">'
                 + String(title).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
                 + '</h1>' : '')
      + src.innerHTML
      + '</div>';
  }catch(e){ globalThis.hatiQuiet?.('app:fillPrintRoot', e); /* printing must never take the page down */ }
}
function clearPrintRoot(){
  try{ printInPlaceOff(); }catch(_){}
  try{
    const root = document.getElementById('print-root');
    if (root && root.dataset.autofill === '1'){ root.innerHTML=''; delete root.dataset.autofill; }
  }catch(e){ globalThis.hatiQuiet?.('app:clearPrintRoot', e);}
}
if (typeof window !== 'undefined' && window.addEventListener){
  window.addEventListener('beforeprint', fillPrintRoot);
  window.addEventListener('afterprint', clearPrintRoot);
}

Object.assign(window,{alStandardsAnswers,alLookRows,ALERT_STD_DAYS,GUIDE_NL,guidePanelNlHtml,LP_WAIT_MAX,LP_CHIPS,lpRows,lpItems,lpQuoteOf,lpWaits,lpBodyHtml,lpSideHtml,lpSideOn,lpFootHtml,lpChipsHtml,lpIsOpen,lpToggle,lpWire,guideNlCount,guideSizeOf,guideNlRowHtml,shellCrumbHome,printSurface,fillPrintRoot,clearPrintRoot,POLL_ON_ARRIVAL,createFromTemplate,regionCodeFor,keepScroll,PLACE_PARTS,placeNow,placeSave,placeResume,placeScrollBack,placeBackOn,rowsThatFit,openFolder,openNavSection,openWorkspace,setActiveNav,navFoldPlace,navFoldOpen,navFoldCloseAll,navFoldPressFlies,navFoldRest,NAV_FOLD_GRACE_MS,setView,updateCommandBar,updateSidebarCounts,navCounts,navCountsClear,renderContextPanel,selectContract,applyPanelLayout,panelJamboWidth,closeContextPanel,notesPanelShowing,notesPanelFollow,panelDoorPress,
  buildAlerts,alertCount,updateAlertBadge,jamboBoxFocus,JB_BOX_SEL,JB_BOX_TRIES,GUIDE_STAGES,guidePanelHtml,guideGo,guideCountOf,guideHereKey,panelTabsPaint,paintShellDoors,panelSuppressed,openPanel,openNotesPanel,chatContractId,paintChatDoor,PANEL_FACES,panelFace,setPanelFace,alertsPanelHtml,alertsShowTab,activityPanelHtml,actSayOf,ACT_SAYS,ALERT_KINDS,ALERT_TONE,alertRank,railCollapsed,applyRail,toggleRail,NAV_HIDE_KEY,railLabelsShowing,paintRailToggle,RAIL_KEY,setNavDrawer,closeNavDrawer,navDrawerActive,navHeaderTight,NAV_DRAWER_W,exportWorkingSetCsv,renderNewMenu,renderPageHeader,syncViewHeight,wireShell,openCommandPalette,commandPaletteResults,shellTitleFor,shellCrumbAdopt,shellCrumbLayer,setRegion,REGIONS,buildActivityFeed,refreshActivityFeed,activityFeedState,relTime,activityRow});
Object.assign(window,{BP, printPageOf, printPageDown, printInPlaceOn, printInPlaceOff, printPaperSurface});
