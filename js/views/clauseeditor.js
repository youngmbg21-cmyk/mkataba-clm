/* ============================================================================
   THE CLAUSE EDITOR — a PAGE about one clause (owner-approved prototype,
   25 Aug 2026: "The Clause Journey")
   ----------------------------------------------------------------------------
   The clause panel already answers "what does this clause say and what is on
   the table". Its two acts answer "change it": PROPOSE NEW WORDING opens the
   engine's own inline editor in the panel — untouched — and EDIT WITH COPILOT
   used to hand the clause to the side Copilot drawer, which is a chat about a
   clause you cannot see. It opens THIS page instead.

   THE SHAPE, and every part of it was chosen against a render the owner
   approved rather than by eye:

     · The whole window goes to one clause. The nav column and the shell bar
       step out while you are here and come back when you leave — by being
       COVERED, not dismantled. The approved render moves the shell's own brand
       and controls into this page's two bars; that is a live DOM move of
       elements other renderers repaint, for a result a reader cannot tell from
       an opaque cover, and it is deliberately not taken. See the stylesheet's
       own note for the z-index that settles what goes over what.
     · LEFT, stacked: the wording AS IT STANDS, and under it the wording being
       PROPOSED, marked against it. The redline between them is COMPUTED from
       the two texts by js/redline.js — the product's own engine, the same one
       that files the ops — so whatever put the wording there (the Copilot, the
       playbook, or somebody typing) the marks are worked out one way.
     · RIGHT, a third of the window: Copilot, or the playbook scan for the same
       clause in the same card shape. Both hand wording to the same APPLY.
     · APPLY IS THE ONLY THING THAT MOVES THE LOWER BOX, and it moves it into
       the box — never into the contract. Nothing here files anything until the
       one act in the rail's foot is pressed.

   WHAT THIS PAGE DOES NOT DO, said out loud because each is a rule it inherits
   rather than an omission:

     · It files through negoEditClause and nothing else — the same funnel, the
       same fingerprint, the same desk rule, the same review gate. A suggestion
       that arrived from a model is not a different KIND of change.
     · It asks HaTi'S OWN REASON QUESTION, in HaTi's own words, with HaTi's own
       Skip. The prototype refused a blank reason; the product has always
       allowed one to be skipped deliberately (see the two-step note in
       js/views/negotiation.js), and one page refusing what every other page
       permits is a second rule wearing the first one's clothes.
     · It is the OWNER'S SEAT ONLY. The counterparty's page is unchanged, as
       agreed. rlOpenClauseEditor refuses a counterparty seat, a read-only mount
       and a contract whose wording has frozen.
     · It draws no phone layout. Below the width where two columns stop making
       sense the door is not offered at all — a page that cannot be used is
       worse than a page that is not there.
   ========================================================================== */

/* ---------- ESCAPING ----------
   Its own, because the negotiation view's _ne/_nea are module-local to that
   file and this one may be loaded without it (the browser harnesses build
   their own script lists — see the note in CLAUDE.md about a new file in
   js/views/). */
const _cee = s => String(s == null ? '' : s)
  .replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
const _ceea = s => _cee(s).replace(/"/g, '&quot;');
const _cet = (k, v) => (typeof window !== 'undefined' && window.i18t) ? i18t(k, v) : k;
const _cetn = (k, n, v) => (typeof window !== 'undefined' && window.i18tn) ? i18tn(k, n, v) : k;

/* ---------- STATE ----------
   Per sitting, in memory. Nothing here is persisted: an editor that reopened
   itself on a reload would put a page over a contract nobody asked to see. */
let _ceC = null;            /* the contract */
let _ceClauseId = null;     /* which clause — null means the page is shut */
let _ceOpts = null;         /* the mount's opts, so filing carries the same author */
let _ceAgain = null;        /* the caller's repaint */
/* ---- THE READING IS THE PRODUCT'S, NOT THIS PAGE'S ----
   rlReadMode is one value for the whole product and this page is the third
   surface to draw it, which is right: it is the same contract and a reader who
   asks to see it clean means it. The cost is that the negotiation page
   UNDERNEATH does not repaint while this page is over it — and rlSetReadMode
   does repaint its tab row, so left alone the reader would come back to a page
   whose tabs said "As agreed" over a document still carrying its marks. That is
   precisely the fault the reading notice was written for: a document silently
   disagreeing with the control above it.
   So the reading at OPEN is remembered, and closing repaints the page below
   only when it actually moved. */
let _ceRead0 = null;
let _ceBase = '';           /* the wording AS IT STANDS (negoClauseNowById) */
let _ceText = '';           /* the wording being proposed */
/* ---- AND THE CLAUSE'S NAME, WHICH IS PART OF THE CLAUSE (owner-asked
   28 Aug 2026: "the ability to edit the name of the header") ----
   A contract is cited by its headings, so "3. Payment Terms" proposed as
   "3. Charges" is a change to the agreement and not a caption on a screen. It
   is held beside the wording rather than in a store of its own, and it rides
   the SAME undo stack: a step is "the draft as it stood", and a draft that has
   two parts has to step back in both or Undo would put half of it back. */
let _ceHeadBase = '';       /* the heading AS IT STANDS */
let _ceHead = '';           /* the heading being proposed */
let _ceSteps = [];          /* [{label, text, head}] — Apply stacks, Undo steps back */
let _ceStep = 0;
/* ---- IS THE CLAUSE BEING TYPED IN RIGHT NOW ----
   The two-way Redlines|Edit toggle this replaces was a reading of a BOX; with
   the paper in its place there are two different questions and they need two
   different answers. How the whole DOCUMENT is drawn is rlReadMode — the
   product's own three readings, shared with the negotiation page. Whether the
   one clause you came in on is typeable is this, and the control for it is the
   pencil already on that clause. */
let _ceEditing = false;
let _ceTab = 'chat';        /* chat | risks | ladder (scan and figure retired 5 Oct 2026) */
/* ---- A NEW CLAUSE, HELD BEFORE IT EXISTS (Young chose to build it, 5 Oct
   2026 — the work order's Part 8, screen 5) ----
   The page is built around ONE clause on the paper. A clause nobody has filed
   yet is held here as `_ceNew` {afterClauseId, heading} under a placeholder id
   (CE_NEW_ID): the paper draws it in its place through a VIEW of the contract
   carrying one unsaved insertion (ceNewView — the record is never written), the
   heading is the clause's own head box, and the first Save files it through
   negoAddNamedClause (the funnel's add-a-clause door, with its duplicate wall).
   From then on it is a clause we proposed, revised through negoReviseInsert
   like any other. No lock is taken on a clause that does not exist yet. */
const CE_NEW_ID = 'cl_ce_new';
let _ceNew = null;
let _ceThread = [];         /* the conversation, this sitting only */
/* FILL THE PANEL (Young picked it 5 Oct 2026): the key ('i:j', or 'rk:0' for
   the risk's card) of the Suggested wording card read across the whole rail,
   or '' when the rail is its ordinary self. Per sitting, never stored. */
/* The Risks tab's answer card, kept so a vote on it survives a repaint. */
let _ceRiskCard = null;
/* the points "Start redlining" came with from What to watch (ceOfferPoints): [{t,q,s,on}], for this sitting only */
let _cePts = null;
let _ceBusy = false;
let _ceSavedAt = null;
let _ceScan = null;         /* the playbook review, once run */
/* ---- A SCAN THAT COMES BACK WITH NOTHING SAYS SO WHERE THE READER IS LOOKING
   (owner-asked 26 Aug 2026: "you should be able to run the playbook scan by
   pressing the highlighted button") ----
   The button was wired and DOES run — proved by pressing it on an ordinary
   contract. What it could not do was fail out loud: runPlaybookReview answers
   null where there is no readable wording (an upload whose text never came out
   of the file, which is the commonest shape on this screen), toasts a red line
   that fades, and this panel then redrew the SAME "not been checked yet"
   sentence and the SAME button. Nothing on screen had moved, which is exactly
   what a dead press looks like.
   THE RENEWAL CARD ANSWERED THIS EXACT SHAPE ALREADY, in its own words: a
   failure states itself where the reader is looking rather than relying on a
   toast that has already faded. This is _renewalAdviceError for the scan —
   written by the one runner, cleared the moment a review arrives. */
let _ceSayTimer = null;
let _ceSel = null;          /* the passage being rewritten in place */
/* ---- WHOLE-CONTRACT MODE (Young ruled it 23 Sep 2026, fix 5 of seven) ----
   The ✕ on the card lets go of what Copilot was holding — the clause, or the
   words — and the rail then answers about the WHOLE CONTRACT: the owner's own
   words, "you can ask copilot about anything across the entire contract". A
   question there is a reading; it changes no wording. Cleared the moment the
   reader works on wording again: a highlight, typing, or another clause. */
let _ceWhole = false;
/* SAY THE CHANGE (owner's pick, the Legora + Stripe way, 2 Dec 2026): the sentence typed in a Jambo box, running here —
   { q, clauseId, whole, state: 'drafting' · 'offer' · 'filed' · 'mine', turn, chId }. Gone when the editor opens again. */
let _ceSay = null;
let _ceRendering = false;   /* the paper is being written over — see ceRenderPaper */
let _cePlaceAt = null;      /* where the clause moved TO was on screen — see ceGoClause */
/* How much of the draft the leave warning quotes back. A confirm dialog is ONE
   paragraph — see clauseEditorLeaveAsk. */
const CE_LEAVE_SNIP = 120;
let _ceLead = null;         /* the change this editor opened on, if any */
/* ---- THE SPELL CHECK AT SAVE (28 Sep 2026, js/spell.js) ----
   The words the reader was last shown, and the draft they were shown FOR. A
   second Save over the SAME draft files it as written; a draft that moves in
   between is checked again, because the list was about different words. */
let _ceSpellList = [];
let _ceSpellFor = null;

/* ---- WHOSE PAGE THIS IS (Young picked Mirror, 28 Sep 2026) ----
   The counterparty edits a clause on this same page now, from their pencil,
   exactly as we do. Every reading below that used to say 'owner' asks this
   instead, so their marks wear their colour, their filing is theirs, and the
   ask they are answering is ours. `ceNoAi` is the other half: their page has
   no Copilot, so nothing that asks a model — the conversation, the chips, the
   passage card, the Playbook scan, the highlight's Ask — is drawn or reached. */
const ceSide = () => (_ceOpts && _ceOpts.side === 'counterparty') ? 'counterparty' : 'owner';
const ceNoAi = () => ceSide() === 'counterparty' || !!(_ceOpts && _ceOpts.noAi);
/* ---- WHO MAY ANSWER THE ASK ON THIS CLAUSE (Deep Check R14-6, fresh eyes, 30 Nov 2026) ----
   The editor opens for anyone who may redline, and with the desk rule on that is a contributor too; answering the
   other side is the lead's (negoMayAnswer — the column and the notes beside the paper ask it). So the editor's own
   Accept · Reject are drawn, and pressed, only where it says yes; what they asked is still shown to everyone. */
const ceMayAnswer = () => { try { return typeof window.negoMayAnswer !== 'function' || !!window.negoMayAnswer(_ceC); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMayAnswer', _); return true; } };
/* ---- WHERE EDIT LANDS FROM A REDLINES ROW (round 9's gaps, second pass, 18
   Oct 2026 — the picked drawing's "E · Where Edit lands") ----
   Counter or Edit pressed on a row of the Redlines column (fromRow) opens this
   same editor dressed as drawn: "‹ Redlines" and a title naming the act, the
   clause and their ask in the head, a short toolbar, only this clause on the
   paper in its box with the step it will be ("Step 2 · your counter · saved as
   you type, not sent") and the next clause dimmed, the rail's tabs Playbook ·
   Risks · Ladder with their counts and three cards (our standard, what they
   asked, ask Jambo with its cost), and the foot walking their asks. ONE
   EDITOR: every writer, wall and filing path is the page's own; only the
   dress and the walk differ. Our seat with Jambo only. */
const ceRowMode = () => !!(_ceOpts && _ceOpts.fromRow) && ceSide() === 'owner' && !ceNoAi();
/* ONE TRAIL ON EVERY EDIT OF OURS (owner, 20 Oct 2026: "the same trail should
   be respected when editing redlines and risks"): the "‹ Redlines  Jambo /
   Redlines / Edit · …" strip and its back stand on our seat whatever door
   opened the editor — a Redlines row, a risk card, the paper's Edit — and the
   Exit button stands down. What a ROW adds (its walk, its cards) stays
   ceRowMode's. A risk's last step names the risk's act (ce_risk_edit). */
/* THE TRAIL ON THEIR SIDE TOO (owner, 8 Nov 2026: "mimic what is in the owner side"): in the outside look their
   clause page carries our one trail, without Jambo's crumb (no assistant on their side) */
const ceTheirTrail = () => ceSide() === 'counterparty' && typeof window.portalOutOn === 'function' && !!window.portalOutOn();
const ceTrailOn = () => ceSide() === 'owner' || ceTheirTrail();
const ceTrailRisk = () => !ceRowMode() && !!(_ceOpts && (_ceOpts.risk || _ceOpts.tab === 'risks'));
/* OPENED FROM THE CLAUSES TAB (owner, 11 Nov 2026: "when i press back from editor, it takes me to redlines tab
   as opposed to clauses tab where i started"): Start redlining's landing (rlLandOn) opens this page with
   fromClauses, and while that trip stands (rlCameFrom) the way back is ‹ Clauses — the button, Esc and the
   bar's ‹ all go through ceRowBack to rlBackToClauses */
const ceFromClauses = () => !!(_ceOpts && _ceOpts.fromClauses && _ceC && typeof window !== 'undefined'
  && typeof window.rlCameFrom === 'function' && window.rlCameFrom(_ceC.id));
const ceBackWord = () => _cet(ceFromClauses() ? 'pd_tab_clauses' : 'ce_row_back');

const clauseEditorOpen = () => !!_ceClauseId;
const clauseEditorClauseId = () => _ceClauseId;
const clauseEditorContract = () => _ceC;
/* ---- IS THERE UNFINISHED WORK IN HERE (owner-asked 26 Aug 2026, L-6) ----
   The shell asks this before it takes the page down on a navigation, so a
   half-written clause is never thrown away silently — and with nothing typed
   it answers false and the page closes without a word, because a guard that
   fires on an untouched editor is one everybody learns to click through.

   IT IS NOT THE FOOT'S OWN READING, and the difference cost an hour. The foot
   enables Discard and File on `_ceText !== _ceBase` — has the wording moved
   from what STANDS in the contract — which is right for those two buttons and
   wrong for this question: opening the editor on a clause that already carries
   an ask seeds the box with that ask's wording, so `moved` is TRUE from the
   first frame. Written that way the guard fired on every clean open, the nav
   press raised a confirm nobody had earned, and pressing Home appeared to do
   nothing at all — the very fault this was built to fix, in new clothes.

   THE QUESTION IS "HAS THE READER CHANGED ANYTHING SINCE IT OPENED", so it is
   measured against the text it opened WITH. Applying twice and stepping back
   twice lands on that text again and is honestly not dirty. */
let _ceOpenText = '';
let _ceOpenHead = '';
/* AND NOT WHERE THE BOX WAS ONLY PUT BACK TO WHAT STANDS (13 Nov 2026, the editor's audit): Undo on our own filed
   change steps the box back to the contract's wording. Save is rightly grey there (the funnel files no change that
   proposes nothing, and taking a change back is the row's Discard), so every way out asked "Leave and lose it?"
   about a box holding nothing Save could keep. Over THEIR pending ask the same box is an answer (ceKeepsStanding:
   Save rejects it), and that still asks. */
const ceOnlyStands = () => _ceText === _ceBase && _ceHead === _ceHeadBase && !ceKeepsStanding();
const clauseEditorDirty = () => clauseEditorOpen()
  && (_ceText !== _ceOpenText || _ceHead !== _ceOpenHead) && !ceOnlyStands();
/* ---- IS THERE SOMETHING TO FILE? ONE READING, TWO SURFACES ----
   The foot's File button greys on exactly this, and since 31 Aug 2026 the
   pencil FILES on exactly this — so a pencil that files where the button is
   dead, or the other way round, is not a thing that can happen. It is the two
   questions the foot's own note already spells out, joined: the wording has
   moved from what STANDS, and there is something the RECORD does not already
   hold.
   AND IT CAN BE ASKED OF THE BOX AS TYPED (28 Sep 2026, Young: "fix the
   greyed Save button while typing"): `d` is a draft read off the box
   (ceBoxNow) before any blur; absent, the stored draft — the same answer as
   before, clauseEditorDirty's own question written out. */
function ceCanFile(d){
  const tx = d ? d.text : _ceText, hd = d ? d.head : _ceHead;
  return ((tx !== _ceBase || hd !== _ceHeadBase)
    && clauseEditorOpen() && (tx !== _ceOpenText || hd !== _ceOpenHead))
    || (clauseEditorOpen() && !!ceKeepsStanding(d));
}
/* ---- THE BOX PUT BACK TO WHAT STANDS, OVER THEIR ASK (owner, 29 Oct 2026:
   "when you apply a redline, the save button does not active") ----
   Their ask opened the box with their wording; a playbook standard (or the
   reader's own typing) put it back to exactly what stands. That is not
   "nothing to file" — it is an answer: keep our wording, turn their change
   down. The funnel refuses it as a change (it proposes nothing), so Save
   answers it through the ONE door for that, negoResolve(…'rejected'), with
   the same question the Redlines row's Reject asks. Only THEIR pending ask
   that is the lead itself; a counter of ours over a parked ask is not this. */
function ceKeepsStanding(d){
  const tx = d ? d.text : _ceText, hd = d ? d.head : _ceHead;
  if (tx !== _ceBase || hd !== _ceHeadBase) return null;
  const on = ceStacksOn();
  return (on && on === _ceLead && on.status === 'pending') ? on : null;
}

/* ============================================================================
   THE STYLESHEET
   ----------------------------------------------------------------------------
   Written from the approved render, in HaTi's OWN tokens throughout — every
   colour here answers differently under html.dark because the token does, so
   there is no second palette to keep in step. Two rules the product already
   holds are kept: square corners (the 20 Aug sweep), and one filled act.

   THE PAGE COVERS THE SHELL, it does not dismantle it. The prototype moved the
   shell's own brand and controls into this page's two bars; that is a live DOM
   move of elements other renderers repaint, for a result a reader cannot tell
   from an opaque cover. So this is a fixed layer, BELOW the toast root and
   modal-root so a confirm dialog and every refusal still land on top of it —
   and, since 2 Sep 2026, below the two slide-over panels as well, so the
   shell's own doors are live here. See the rule's own note for the ladder.

   Note for whoever edits this next: this function returns CSS from a template
   literal, so a backtick anywhere in it — including in a comment — ends the
   string. Say "terminator" rather than spelling one out.
   ========================================================================== */
/* one height for each row that meets its neighbour across the seam, its bottom line included */
const CE_ROW_H = 45;
function clauseEditorCss(){
  return `<style id="ce-style">
  ${''/* ---- IT COVERS THE PAGE, NOT THE SHELL (owner-asked 25 Aug 2026, off a
         screenshot with the nav column and the top bar ringed: "the highlighted
         bars (nav panel and the top panel) have to be on screen when you are in
         the editing with copilot") ----
         THIS REVERSES "the nav column and the shell bar step out while you are
         here", and only that half of it: the render's own move of the shell's
         brand and controls INTO this page is still not taken, for the reason
         written above — it is a live DOM move of elements other renderers
         repaint. What changes is where the cover starts. MEASURED before:
         fixed at 0,0 over the whole 1500x1000 window, and probing the middle
         of the shell bar and of the nav column returned this page's own
         content, so both really were hidden rather than merely overdrawn.
         THE BOX IS MEASURED, NEVER TYPED — ceFitToShell reads #content-scroll's
         own rect and writes it here. The nav has three states (240px column,
         64px rail, and a floating layer below 1440), so a typed inset would be
         right in one of them and wrong in the other two; the scroller is the
         one element that already answers for all three.
         z-index 54, DOWN FROM 55, and that is what lets the floating nav drawer
         open OVER this page rather than under it — #side-nav is 55 below the
         float line and this page is later in the document, so at equal weight
         it would have won. Still above the Copilot drawer (50) and the activity
         panel (46), and still below modal-root and the toasts. */}
  ${''/* ---- AND NOW 38, BELOW BOTH SLIDE-OVERS (owner-asked 2 Sep 2026, off a
         screenshot with the shell bar's four doors ringed: "the sliding panels
         should not be hidden or muted when in the editor page") ----

         THIS REVERSES ONE HALF OF THE NOTE ABOVE — "still above the Copilot
         drawer and the activity panel" — and only that half. Below the nav
         (55), below modal-root (70) and the toasts: all unchanged.

         IT IS THE HONEST FIX RATHER THAN UN-GREYING THE DOORS. Those doors
         were greyed on 1 Sep precisely because a panel opening at 46 behind a
         page at 54 is a live control that does nothing — and the Copilot door,
         which was never greyed, was doing exactly that in silence. Un-greying
         them alone would have put the dead press back; moving the page under
         the panels is what makes the press WORK.

         38 IS BELOW THE WHOLE PANEL STACK and above everything in the content
         area: #ai-scrim 40, #panel-scrim 45, #context-panel 46, #ai-panel 50.
         So a panel dims and covers this page exactly as it does every other
         page in the product, which is what a slide-over is for. Nothing in the
         content area sits between 6 and 40 — measured, not assumed. */}
  #clause-editor{position:fixed; inset:0; z-index:38; display:flex; flex-direction:column;
    background:var(--color-bg); color:var(--color-text);
    font-family:var(--font-body, inherit)}
  #clause-editor[hidden]{display:none}
  #clause-editor.is-theirs .ce-grid{grid-template-columns:minmax(0,1fr)}
  /* as a tab the divider is the Dossier's own grip (#ce-tab-resizer, ceTabSplitWire); the editor's stands down */
  #clause-editor.is-tabbed #ce-resizer{display:none}
  #clause-editor:not(.is-tabbed) #ce-tab-resizer{display:none}
  #clause-editor.is-theirs .ce-grid > .rl-resizer{display:none}
  #clause-editor.is-theirs .ce-rail{position:fixed; z-index:39; min-height:0; border-left:0;
    border-top:1px solid var(--color-divider)}
  #clause-editor.is-theirs .ce-rail > .ce-ah,
  #clause-editor.is-theirs .ce-rail > .ce-lane{display:none}
  #clause-editor .ce-saved-tick{position:fixed; z-index:3; display:grid; place-items:center; pointer-events:none;
    color:var(--st-green-fg)}
  #clause-editor .ce-saved-tick svg{width:16px; height:16px}
  #clause-editor *{box-sizing:border-box}
  #clause-editor button{cursor:pointer; font-family:inherit}
  #clause-editor button:disabled{cursor:default}

  /* ---- the object header: a crumb, the clause, four facts ----
     IT IS THE CONTRACT ROOM'S HEAD, and it wears that head's OWN CLASSES rather
     than a second set that agrees today (owner-asked 25 Aug 2026, off two
     screenshots: "the same exact design ... including the font sizes"). So
     .room-head, .room-id, .room-name, its h1, .room-sub, .room-facts,
     .room-facets and .room-facet's .l/.v are all doing the dressing, from
     index.html, unscoped — there is nothing here to keep in step with them and
     nothing that can drift. What is below is only the parts this page has that
     the room's head does not: the clause picker, the status mark, the passing
     message and the way back.

     THE COLLAPSE CONTROL IS GONE (same ask, "remove the collapse feature
     entirely"): .ce-fold, .ce-ohwrap and the is-folded rule are deleted rather
     than hidden. */
  /* THE HEAD IS THE STRIP NOW — no padding, no border of its own; the row
     inside it carries both. The room-head rules below dress nothing and are
     kept only so a head added here later does not have to rediscover them. */
  .ce-head{flex:none; background:var(--color-surface)}
  .ce-head .room-head{flex-wrap:nowrap}
  /* THE ONE DECLARATION THE SHARED RULES DO NOT CARRY. Image 2 is the
     NEGOTIATION page's head, and that page zeroes the global h1 tracking of
     -0.01em in a block scoped to itself — so .room-head h1 alone leaves this
     title a fraction wider than the head being copied. MEASURED: -0.15px
     against the reference's 0. Everything else about the title comes from the
     shared rule and is not restated here. */
  .ce-head .room-head h1{letter-spacing:0}
  .ce-head .room-facts{margin-top:11px}
  /* ---- THE WRITING BAR'S ROW ----
     LAYOUT ONLY. Every button in it is dressed by the unscoped rb-* rules in
     index.html, because richBarHtml has two homes and a rule scoped to one of
     them is how the same bar comes out looking like two different controls.
     It wraps rather than clipping: the divider can be dragged to 380px and a
     tool that has fallen off the end is a tool nobody can reach. */
  .ce-bar{display:flex; align-items:center; flex-wrap:wrap; gap:2px}
  .ce-bar:empty{display:none}
  .ce-crumb{display:flex; align-items:center; gap:7px; flex-wrap:wrap}
  .ce-crumb .sep{color:var(--color-neutral-500)}
  .ce-sel{flex:0 1 auto; min-width:110px; max-width:280px; height:24px; padding:0 6px;
    font:inherit; font-size:var(--t-meta); font-weight:var(--w-strong); background:var(--color-surface);
    color:var(--color-text); border:1px solid var(--color-divider)}
  .ce-ostat{display:inline-flex; align-items:center; gap:7px; font-size:var(--t-meta); font-weight:var(--w-strong);
    white-space:nowrap}
  .ce-ostat i{width:8px; height:8px; flex:none}
  .ce-ostat.wait{color:var(--st-amber-fg)} .ce-ostat.wait i{background:var(--st-amber-dot)}
  .ce-ostat.ok{color:var(--st-green-fg)}   .ce-ostat.ok i{background:var(--st-green-dot)}
  .ce-ostat.neu{color:var(--color-neutral-600)}
  .ce-ostat.neu i{background:var(--color-neutral-500)}
  .ce-head .ce-acts{flex:none; display:flex; align-items:center; gap:var(--s-3)}
  /* THE WAY BACK, DRESSED LIKE THE DOOR IT MIRRORS — the tab row's own
     #ws-to-nego, whose metrics the owner named as the model.
     NOT BOLD (owner-asked 25 Aug 2026: "Remove bold lettering from the back to
     negotiations as well … the same size font like the other buttons in the
     platform"). MEASURED against the negotiation head's own row: those are
     14px at --w-body and this was 14px at 600, so it read heavier than every
     button the owner was comparing it with. .ui-btn's base weight is 600 and
     .ui-btn-lg's is --w-body; this takes the head row's answer.
     .ce-act-plain is STALE — the row's other button has gone; flag any
     mention. AND SO IS .ce-back-btn ITSELF since 28 Aug 2026: the header went
     and the way out is the filled square at the end of the strip, dressed by
     .ce-exit. The rule is deleted rather than left dressing nothing. */
  .ce-say{flex:0 1 auto; min-width:0; max-width:300px; font-size:var(--t-label); color:var(--accent-ink);
    font-weight:var(--w-strong); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
    opacity:0; transition:opacity var(--dur-2)}
  /* a faded-out message still occupied its width, which squeezed the clause
     name to an ellipsis for seconds after every Apply */
  .ce-say:not(.is-on){max-width:0; overflow:hidden}
  .ce-say.is-on{opacity:1}

  /* ---- what is on the table for this clause, as chips ---- */

  /* ---- two columns from the very top of the working area ----
     The rail is exactly one third: 2fr beside 1fr. The 340px floor only bites
     on a window too narrow for a third to be usable at all. */
  /* ---- position:relative FOR THE DIVIDER, AND NOTHING ELSE MOVES ----
     (owner-asked 26 Aug 2026, wanting the negotiation page's draggable divider
     here.) The handle is an ABSOLUTE child of this grid — it claims no track
     and no row, which is the whole condition on adding it: a third grid child
     laid out in flow, or any strip spanning both columns, pushes Jambo
     rail down by its own height. That is the one thing about this layout that
     was corrected repeatedly before it was built, and it looks perfectly
     correct in the source when it is wrong.

     THE COLUMNS BELOW REMAIN THE FALLBACK. ceFitSplit writes them in pixels
     once it has a measured grid; where it has not — a stage with no layout, a
     first paint — these hold, and writing 0px there would collapse a layout the
     CSS is holding perfectly well on its own. */
  .ce-grid{flex:1; min-height:0; display:grid; position:relative;
    grid-template-columns:minmax(0,2fr) minmax(340px,1fr); grid-template-rows:minmax(0,1fr)}
  /* BESIDE the seam, on the rail's side (Young, 6 Oct 2026: the divider took
     presses aimed at the scrollbar). It used to be centred on the seam, and its
     left half sat over the contract's own scrollbar. Its LOOK is the
     negotiation page's, shared rather than copied — see the unscoped
     .rl-resizer in negotiation-css.js. */
  /* ---- THE CONTRACT ALONE (owner-reported 28 Aug 2026: the render carried
     this control and the build did not) ----
     ONE COLUMN, and the rail and the divider stand down with it. The rail is
     kept in the DOM rather than torn out, so its Jambo thread, its scan
     results and its scroll position are all still there when the reader comes
     back — and coming back is one press of the same button. */
  #clause-editor.is-wide .ce-grid{grid-template-columns:minmax(0,1fr)}
  #clause-editor.is-wide .ce-rail{display:none}
  #clause-editor.is-wide .ce-grid > .rl-resizer{display:none}
  /* A greyed tool has to LOOK greyed, or it is a live-looking button that does
     nothing — the fault this whole pass is about, in its own clothes. */
  .rb-btn:disabled,.rb-size:disabled{opacity:.38; cursor:not-allowed}
  /* ---- THE WHITE STRIP, AS THE PROTOTYPE DRAWS IT ----
     The tools, then whatever the page has to say, then the way out at the wall.
     It stops at the divider because it lives in the LEFT COLUMN — the owner's
     own instruction, and what keeps Jambo rail running floor to
     ceiling. */
  .ce-barrow{flex:none; display:flex; align-items:center; gap:var(--s-2);
    min-height:44px; padding:5px 12px; border-bottom:1px solid var(--color-divider)}
  .ce-barg{flex:1; min-width:0}
  .ce-barrow .ce-bar{border:0; padding:0; min-height:0}
  /* ---- THE SAY LINE MAY ONLY TAKE FREE SPACE (Young reported it 11 Sep 2026:
     "the first time it does not work and then i have to click on it a second
     time") ----
     MEASURED with the mouse button HELD on the pencil: the row was 45px before
     the press and 81px during it, and the pencil sat 36px lower than where the
     button went down. The mousedown blurs the box; the blur spoke into this
     span; the span took up to 300px from the tools beside it; the tools wrapped
     onto a second line and pushed the paper down under the reader's hand, so
     the mouseup landed on a paragraph and the browser never called it a click.
     A basis of ZERO is the guarantee: a flex item with no basis can only grow
     into space nobody else is using, so this line can never take width from
     the tools, and the row's height with the line on is its height with the
     line off, by construction. Where there is no free space the sentence goes
     out through the toast instead — see ceSay. */
  .ce-barrow .ce-say{flex:999 1 0; min-width:0; overflow:hidden; text-overflow:ellipsis;
    white-space:nowrap}
  /* the spacer yields to the sentence: 999 against 1 leaves the way-out at the
     wall and gives the line every free pixel up to its cap */
  /* ---- THE WAY OUT WEARS ITS WORD ----
     It was a 28px square holding the symbol alone. The box grows to fit the
     word rather than the word being squeezed into the box, so nothing else on
     the strip moves: .ce-barg is the flex:1 spacer between the tools and this,
     and it gives up exactly what the label takes. THE HEIGHT IS UNCHANGED at
     28, deliberately — the ask was about being READABLE, not about being
     bigger, and this control's own height is a decision somebody else made.
     BOLD BECAUSE IT IS FILLED, which is the owner's own rule for a control row
     (10 Sep 2026: "Only the shaded buttons should bold"). */
  ${''/* AS TALL AS THE TOOLS IT SITS BESIDE (the owner's list, 27 Sep 2026):
         the writing bar's buttons are 34px (.rb-btn, index.html) and this was
         the 28px control height, so the one way out sat short in its row. */}
  .ce-exit{flex:none; height:34px; display:inline-flex; align-items:center; gap:var(--btn-gap);
    background:var(--accent-ink); border:1px solid var(--accent-ink); color:#fff;
    cursor:pointer; padding:0 var(--pad-ctl-x); border-radius:var(--radius); font:inherit;
    font-size:var(--t-body); font-weight:var(--w-label); line-height:1}
  ${''/* MEDIUM, LIKE EVERY OTHER BUTTON (the Compact ladder, 26 Sep 2026):
         the fill says it is the way out; the weight no longer has to. The
         10 Sep ruling "only the shaded buttons should bold" is about the lit
         half of a two-way switch, and those still bold. */}
  .ce-exit > svg{width:var(--btn-ic); height:var(--btn-ic); flex:none}
  /* ONE LINE, WHATEVER THE LANGUAGE. Swedish is the longer word and the strip
     is a nowrap row, so a label allowed to break would grow the bar's height
     rather than the button's width. */
  .ce-exit-word{white-space:nowrap}
  .ce-exit:hover{background:var(--color-accent-700); border-color:var(--color-accent-700)}
  .ce-exit:focus-visible{box-shadow:var(--focus)}
  .ce-col{min-width:0; min-height:0; display:flex; flex-direction:column; overflow:hidden}
  /* position: the rung's wording card (rlRungPeekHtml) mounts here when the
     ladder is drawn on this rail, and hangs off its left edge into the paper's
     own track. Costs no layout — nothing here is absolutely positioned but
     that card. */
  .ce-rail{min-width:0; min-height:0; display:flex; flex-direction:column; position:relative;
    background:var(--color-surface)}
  .ce-rail .ce-lane{flex:1; min-height:0}
  /* ONE ROW OF FEET (Young, 5 Oct 2026: "bring them down to the same level
     as the discard changes and file as a change … shorten to Discard and File
     … make the buttons smaller"): the walk's ‹ Previous · Skip · Save & next
     and Discard · File share ONE row on the compact rung, so the rail gives
     Jambo a whole row back. A rail too narrow for five wraps rather than
     cutting a word. */
  .ce-feet{flex:none; display:flex; flex-wrap:wrap; align-items:center; justify-content:flex-end;
    gap:6px var(--s-2); padding:8px 14px; border-top:1px solid var(--color-divider); background:var(--color-surface)}
  .ce-railfoot{flex:none; display:flex; align-items:center; justify-content:flex-end; gap:6px}
  .ce-railfoot:empty{display:none}
  .ce-spell{flex:none; padding:0 14px 8px; max-height:40%; overflow:auto}
  /* JAMBO'S PANEL FLOATS, AS ON EVERY OTHER PAGE (owner, 28 Oct 2026: "make it like image 2 where the side
     panel is not attached to the top bar and remove the horizontal lines from the side panel"): a white card
     on the grey ground, 8px in from the page's edges (the lists' own #content .ins-panel.is-jambo), its
     corners rounded and lifted; no line under his head, under the clause picker or over his foot */
  #clause-editor:not(.is-theirs) .ce-grid > .ce-rail{margin:8px 8px 8px 0; border-radius:var(--radius-lg); box-shadow:var(--shadow-sm); overflow:hidden}
  #clause-editor:not(.is-theirs) .ce-rail > .ce-ah, #clause-editor:not(.is-theirs) .ce-rail .ce-pick{border-bottom:0}
  #clause-editor:not(.is-theirs) .ce-rail .ce-feet{border-top:0}
  /* the writing bar runs end to end, under his card (owner, 28 Oct 2026: "the top bar has to go end to end
     and the jambo goes over it"): the head reaches past its column to the window's right edge, and his card
     stands over its right end */
  #clause-editor:not(.is-theirs) .ce-head{margin-right:calc(100% - 100vw); padding-right:calc(100vw - 100%); position:relative; z-index:1}
  /* only its GROUND runs on: the padding gives back what the margin took, so the tools and the sentence
     (#ce-say measures its own room) keep to the paper's column and nothing is drawn under his card */
  #clause-editor:not(.is-theirs) .ce-col{overflow:visible}
  #clause-editor:not(.is-theirs) .ce-grid > .ce-rail{z-index:2}
  /* IN THE NEW LOOK HIS PANEL IS A PANEL, NOT A CARD (owner, 13 Nov 2026: "the old jambo panel that is a card as
     opposed to being a panel that is separated by a thin line from top to bottom like the other jambo panels"):
     the new look's seam (index.html: every panel stands square, flush to the bar, the window's side and its
     foot, one hairline on its left) never named this page, so the 28 Oct card stayed. Square, flush, no lift,
     one hairline; the lines inside it stay off, as on Home's panel. */
  html.lg-new #clause-editor:not(.is-theirs) .ce-grid > .ce-rail{margin:0; border:0; border-left:1px solid var(--color-divider); border-radius:0; box-shadow:none}
  .ce-spell:empty{display:none}
  .ce-railfoot button{height:var(--ctl-h-sm); padding:0 var(--pad-ctl-x-sm); font:inherit; font-size:var(--t-meta); font-weight:var(--w-label); white-space:nowrap;
    background:var(--color-surface); color:var(--color-text); border:1px solid var(--color-divider)}
  .ce-railfoot button.p{background:var(--accent-fill); border-color:var(--accent-fill);
    color:#fff}
  .ce-railfoot button[disabled]{opacity:.45}
  /* THE FILE / SAVE BUTTON STANDS OUT (owner, 23 Oct 2026: "make them
     prominent slightly longer buttons so they do not seem hidden"): the
     panel's one filled act is a full-height control, wider than its word,
     and greyed it stays SOLID (its hover says why) rather than fading out. */
  .ce-railfoot#ce-railfoot button.p{height:var(--ctl-h-lg); min-width:120px; padding:0 16px;
    font-size:var(--t-body); font-weight:var(--w-strong)}
  .ce-railfoot#ce-railfoot button.p[disabled]{opacity:1; background:var(--color-neutral-200); border-color:var(--rule-strong); color:var(--color-neutral-600)}
  /* ONE FOOTER: the suggestion's row takes the whole width over the walk's */
  .ce-feet > .ce-rksug{flex:1 1 100%; justify-content:flex-start; padding-bottom:8px;
    border-bottom:1px solid var(--color-divider)}
  .ce-feet > .ce-rksug[hidden]{display:none}
  .ce-rksug .k{font-size:var(--t-label); color:var(--color-neutral-500); margin-right:2px}
  .ce-rksug .g{flex:1; min-width:4px}
  .ce-railfoot button.is-done[disabled]{opacity:1; border-color:transparent; background:none; color:var(--st-green-fg)}
  /* THE ONE FOOT (Young, 10 Oct 2026): ‹ k of n › on the left, Save on the right */
  .ce-railfoot#ce-railfoot{flex:1 1 auto}
  .ce-railfoot .g{flex:1; min-width:4px}
  .ce-walk{display:inline-flex; align-items:center; gap:4px}
  .ce-walk[hidden]{display:none}
  .ce-walk .k{min-width:44px; text-align:center; font-size:var(--t-label); color:var(--color-neutral-600); font-variant-numeric:tabular-nums}
  .ce-railfoot .ce-walk button{min-width:var(--ctl-h-sm); padding:0 6px}

  /* ---- THE MIDDLE OF THE PAGE IS THE CONTRACT (owner-asked 26 Aug 2026) ----
     "There is no current wording vs proposed wording windows. Just one screen
     in which you can edit like you were able to edit in the proposed wording."

     So the two stacked boxes are gone and what fills the column is
     redlineDocHtml's own output — the product's ONE contract canvas, the same
     one the negotiation page and the counterparty's page draw. It is wrapped
     in .redline-page because that is where the paper's own sheet is scoped, and
     it carries .rl-doc and .nego-scroll for the same reason: this page borrows
     the paper's rules rather than growing a second set that agrees today.

     .ce-box, .ce-stands, .ce-prop, .ce-bh and .ce-seg are STALE with the boxes
     they dressed. */
  .ce-left{flex:1; min-width:0; min-height:0; display:flex; flex-direction:column;
    gap:10px; padding:12px var(--s-4) var(--s-4)}
  .ce-readbar{flex:none; display:flex; align-items:center; gap:var(--s-3); min-height:26px}
  .ce-readbar .g{flex:1; min-width:4px}
  /* the one paper zoom wears every paper's clothes here too (owner, 13 Oct 2026) */
  .ce-readbar .rl-type-step{height:var(--ctl-h); padding:0 3px}
  .ce-readbar .rl-type-step button{font-size:var(--t-body); font-weight:var(--w-label)}
  .ce-readbar .rl-type-step .rl-type-out{font-size:var(--t-body); font-weight:var(--w-body)}
  .ce-band{flex:none}
  .ce-band:empty{display:none}
  /* The paper's own frame. position:relative because the one-sentence popup
     hangs inside it — it used to hang inside .ce-box.ce-prop, and a popup
     measured from a box that no longer exists lands in the corner. */
  /* ---- THE SAME GROUND AS THE NEGOTIATION PAGE (owner-asked 28 Aug 2026:
     "this includes the grey lighting in the sides on the panel") ----
     THAT GREY IS NOT A COLOUR ANYBODY CHOSE. .rl-doc paints nothing, so what
     shows beside a sheet capped at --doc-sheet-max is --color-bg, the page's
     own ground. This wrapper painted --color-surface over it and drew a border
     besides, which is the whole of why this page read as a different product
     from the one it opens out of. One declaration removed, not a colour added. */
  .ce-paperwrap{flex:1; min-width:0; min-height:0; display:flex; position:relative}
  .ce-paperwrap .rl-doc{flex:1; min-width:0; min-height:0}
  /* THE CLAUSE BEING TYPED IN, marked so a reader can see at a glance which of
     twenty clauses this page is about. Quiet on purpose: the paper already
     draws its own red margin rule for a clause under change, and a second loud
     marker for one fact is what this rulebook keeps warning about. */
  /* THE ZOOM SCALES THE PAPER AND NOTHING ELSE. Written on the scroller so the
     sheet inside it takes the scale and the strip, the readings row and the
     rail do not — a zoom that grew the furniture would be a text-size stepper
     wearing a percentage. */
  .ce-paperwrap .rl-doc{zoom:var(--ce-zoom, 1)}
  /* ---- NO MARGIN BAR ON THE CLAUSE BEING WORKED ON (owner-asked 29 Aug 2026,
     ringing it: "delete the green line bar on highlighted in the attached") ----
     The live clause's own rule carried a 3px accent bar in the left margin
     and this is where it was. It said WHICH clause is live, and THREE things
     already say that, which is why taking it costs nothing: the dashed frame
     round the wording, the caret sitting in it, and the fact that this page is
     about ONE clause and names it at the top.
     DELETED RATHER THAN MADE TRANSPARENT — a bar drawn in the page's own colour
     still reserves its margin and still has to be ruled out by the next reader.
     Its position:relative went with it and is not needed: the clause is
     already positioned by the redline page's own rl-clause rule in
     negotiation-css.js, and this page's wrapper IS a redline page. (NO
     BACKTICKS IN HERE — this block is CSS inside a JS template literal, and a
     pair of them ends the string and evaluates the words between. Paid a fifth
     time writing this very note, and caught by the linter in one run.)
     That is what the RED
     changed-clause bar hangs off, and that one STAYS — a different mark, saying
     the clause carries a change, drawn on every changed clause in the product
     rather than only on this page's live one. */
  /* ---- THE CLAUSE YOU ARE TYPING IN IS STILL THE PAPER (owner-asked 26 Aug
     2026, Option A off a drawn render: "I want when you click on edit the field
     to not change color and just have a very light almost dotted line around
     the clause you want to edit. It should not look out of place.") ----
     It was a PURE WHITE fill on a cream sheet with a solid 2px accent ring —
     which is exactly how this product draws a form field, so it read as one: a
     search box dropped onto a contract. Two marks for one fact, and the louder
     of them was the one that did not belong.

     THE FILL IS GONE AND THE PAPER SHOWS THROUGH. What is left is a hairline
     dashed line, set clear of the words so it frames them rather than touching
     them, and an OUTLINE rather than a border so it takes no space and nothing
     on the page moves when it appears. (WHERE it is drawn moved on 1 Sep 2026 —
     one frame round the whole clause rather than one per box; see the note
     below. That owner ruling changed the shape, not any of this.)

     THE COLOUR IS THE DOCUMENT'S OWN INK AT A FIFTH STRENGTH, never a typed
     grey, and that is what makes one declaration right in both themes: the
     sheet is cream by day and near-black at night, and a fixed light grey that
     reads as a whisper on the cream would be invisible on the other. Mixed off
     the ink the paper is already printed in, the line follows the paper.

     WHAT CARRIES FOCUS IS THE CARET, which is the strongest indicator a text
     field has and is why this line does not need to shout: it says WHERE the
     editable region is, and the caret says you are in it. THE TEAL MARGIN BAR
     THIS NOTE USED TO LEAN ON IS GONE (29 Aug 2026, ringed by the owner — see
     the note above), so the frame and the caret are now the whole of what says
     which clause is live, together with the page naming it at the top. That is
     why the frame may be quiet and may not be absent. */
  /* ---- ONE FRAME ROUND THE WHOLE CLAUSE, NOT ONE PER BOX (owner-reported
     1 Sep 2026, off a screenshot with both ringed: "when you click on a pencil
     you can an outline for the clause header and an outline for the clause. I
     want the outline to be one outline that encompasses both") ----
     The name and the wording are two editable boxes, so each drew the frame
     above and the clause read as two fields stacked rather than as the one
     region you are working in. The frame is on the CLAUSE now — the one element
     that already contains both — and the boxes draw none.

     THE has() SELECTOR IS THE READING AND IT IS EXACT. rl-clause-live marks the
     clause this page is about whether or not typing is on, so a frame keyed to
     it alone would draw on a clause showing its marks; ce-typing exists only
     while the clause is typeable. "The live clause that CONTAINS an editable
     box" is the state, said once, with nothing new stamped on the markup for
     anybody to keep in step.

     THE PENCIL IS INSIDE IT, unavoidably and on purpose: the name shares a row
     with the pencil, so ANY single rectangle round the name and the wording
     contains it. It is the control that closes the region, which is a fair
     thing to find inside the region's own frame. */
  ${''/* ---- AND ON 15 SEP 2026 THE FRAME WENT (Young ruled it) ----
     "I do not want to have the dotted line or any line around a clause when I
     go to edit. It should just seem like nothing has changed."

     THIS REVERSES THE 26 AUG RULING ABOVE AND THE 1 SEP ONE THAT RESHAPED IT.
     Both are kept in the note above because the REASONING still holds and is
     what makes this safe to take: the frame was already down to the quietest
     mark the sheet could carry, and the note itself says what the other
     indicator is. WHAT CARRIES FOCUS IS THE CARET - the strongest indicator a
     text field has, present the whole time, and now the whole of it, together
     with the page naming the clause at its top and the Done pencil on the
     clause's own heading row. Nothing else on the sheet changes, which is the
     ruling: entering a clause must not be a visible event.

     The rule stays, with no outline in it, because the selector is what
     carries "the live clause that contains an editable box" and the geometry
     rules under it are keyed to the same state. */}
  ${''/* ---- AND THE INSET IS TAKEN BACK BY A RULE THAT CAN ACTUALLY WIN ----
         (15 Sep 2026, measured, and it had been wrong since the day it was
         written.) The declaration said margin:-8px -10px and the browser
         computed margin:0px: the paper's own
         ".redline-page .rl-doc .nego-body" scores (0,3,0) and sets margin to
         zero, and this rule scored (0,2,0). So the padding pushed the wording
         ten pixels right and eight down every time somebody started typing,
         with nothing taking it back - a clause that jumped under the reader's
         finger, which is half of what Young reported.

         NOTHING LOOKED WRONG IN THE SOURCE, which is this codebase's own
         standing lesson about a rule that loses a cascade fight: measure the
         computed value in a browser before believing a declaration. FIXED BY
         SCOPE and never by !important - four classes, all of them real
         ancestors of both boxes, so it outranks the paper's rule on the one
         element that needs it and changes nothing else on the sheet.

         AND THE INSET IS HORIZONTAL ONLY, for the same reason it is on the
         name box beside it: a vertical inset has to be handed back by a
         negative margin, a negative margin-top collapses with the heading's
         own margin-bottom, and the wording came out five pixels high - still a
         clause that moves when a cursor enters it, just by less. Measured
         both ways. Nothing vertical is stated here, so the clause's own
         spacing holds by construction.

         AND IT IS WRITTEN AS LONGHANDS, which is the whole of the last five
         pixels: this rule also matches the HEADING while it is typeable, and
         the margin SHORTHAND set that heading's own margin-bottom - its 5px
         gap above the wording - back to zero. A shorthand states four values
         whether you meant to or not. */}
  .ce-paperwrap .rl-doc .rl-clause .ce-typing{background:transparent; box-shadow:none;
    outline:none; padding:0 10px; margin-left:-10px; margin-right:-10px}
  /* THE MARKS UNDER THE BOX (rule 2): the paper's own reading, parted from the
     typing box by the dashed frame's own vocabulary — no fill, no words. */
  .ce-paperwrap .ce-twin{padding-top:8px; margin-top:14px;
    border-top:1px dashed color-mix(in srgb, var(--color-doc-text) 22%, transparent); cursor:default}
  .ce-paperwrap .ce-typing:focus{outline:none; box-shadow:none}
  /* TYPING IN THE MARKS (14 Sep 2026): a struck run is an ATOM the caret steps
     over and nothing types into, drawn in the sheet's own del/ins clothes; a
     run struck across a line break keeps its break. */
  .ce-paperwrap .ce-typing [data-ce-mark="del"]{white-space:pre-wrap; cursor:default}
  /* ---- AND THE CLAUSE'S NAME KEEPS ITS OWN GEOMETRY ----
     .ce-headbox adds no colour, no fill and no size of its own, so the heading
     keeps the paper's own heading type. The negative margins the wording's box
     uses would pull the name off the row it shares with the pencil, so this one
     insets instead, and the min-width is what keeps an empty name pressable.

     AND THE INSET IS HORIZONTAL ONLY (15 Sep 2026). A vertical inset of its
     own had to be given back by a negative margin-BOTTOM, which is the same
     shorthand that carries the 5px gap this heading keeps under itself - so
     cancelling the padding cancelled the gap, and the wording jumped five
     pixels up the moment the box opened. Measured. Nothing vertical is stated
     here now, so the heading's own spacing is untouched by construction and
     there is nothing to keep in step. */
  ${''/* AND ITS INSET IS CANCELLED (15 Sep 2026, "nothing on the page should
         move ... just because I entered a cursor in the clause"). The note
         above is right that the wording's own negative margins would pull the
         NAME off the row it shares with the pencil - vertically. Horizontally
         they do no such thing, and padding with nothing taking it back moved
         the name 4px right and 2px down the moment the box opened, measured on
         a real page. The inset is kept (an empty name needs something to
         press) and cancelled exactly, the way the wording's box does it. */}
  ${''/* AT THE SAME WEIGHT AS THE RULE ABOVE, and written after it, because
         the name box states its own smaller inset and would otherwise be
         overruled by the wording box's. */}
  .ce-paperwrap .rl-doc .rl-clause .ce-headbox{padding:0 4px; margin-left:-4px; margin-right:-4px; min-width:60px}
  .ce-stat{font-size:var(--t-label); font-weight:var(--w-title); white-space:nowrap}
  .ce-stat .i{color:var(--st-green-fg)} .ce-stat .d{color:var(--st-ruby-fg)}
  .ce-stat .ce-none{color:var(--color-neutral-600); font-weight:var(--w-body)}

  /* ---- the foot of the left column: what is saved, and the way back ---- */
  .ce-foot{flex:none; display:flex; align-items:center; gap:10px; padding:9px 18px;
    background:var(--color-surface); border-top:1px solid var(--color-divider);
    flex-wrap:wrap; min-height:48px}
  .ce-foot .draft{font-size:var(--t-label); color:var(--color-neutral-600)}
  .ce-foot .draft b{font-weight:var(--w-title); color:var(--color-text); font-variant-numeric:tabular-nums}
  .ce-foot .undo{background:none; border:0; font:inherit; font-size:var(--t-label); font-weight:var(--w-label);
    color:var(--accent-ink); padding:0 4px; margin:0 -4px; min-height:var(--tap-min); display:inline-flex; align-items:center;
    border-radius:var(--radius); cursor:pointer}
  .ce-foot .undo:hover:not([disabled]){background:color-mix(in srgb,var(--accent-solid) 10%,transparent)}
  .ce-foot .undo[disabled]{color:var(--color-neutral-500)}
  .ce-foot .g{flex:1; min-width:8px}
  /* ---- WHO IS WAITING FOR THIS CLAUSE (idea 12, 4 Oct 2026) ----
     The foot's own type and shade, with an amber key because this IS work
     waiting on the reader — the one thing on this page that somebody else is
     held up by. One text button beside it; nothing is drawn when the queue is
     empty, which is every ordinary sitting. */
  .ce-foot .ce-wait{display:inline-flex; align-items:center; gap:7px;
    font-size:var(--t-label); color:var(--color-neutral-700)}
  .ce-foot .ce-wait-k{font-weight:var(--w-title); color:var(--st-amber-fg)}
  .ce-foot .ce-wait-go{background:none; border:0; padding:0; font:inherit;
    font-size:var(--t-label); font-weight:var(--w-label); color:var(--accent-ink-700);
    cursor:pointer; text-decoration:underline; text-underline-offset:2px}
  .ce-foot .ce-wait-go:hover{text-decoration-thickness:2px}

  /* ---- the band over Jambo: whose words these are ----
     The reference page carries ONE brand colour and no other, so Jambo
     label takes the workspace accent here rather than a violet of its own.
     That is a decision about THIS page: the clause panel's own Jambo button
     keeps the violet it has always worn. */
  .ce-ah{flex:none; display:flex; align-items:center; gap:18px; padding:0 14px; flex-wrap:nowrap;
    border-bottom:1px solid var(--color-divider)}
  /* THE RAIL'S OWN LABEL DOES NOT WRAP EITHER. Two words at 50px wrapped to
     two lines and the head stood at 58px while the tabs beside it had already
     been made to hold still — the same squeeze, one element along. Between
     the label and the tabs there is exactly ONE thing on this row that may
     give, and it is the clause name, which elides and keeps the whole of
     itself on its hover. */
  .ce-ah .sp{display:inline-flex; align-items:center; gap:7px; font-size:var(--t-meta); font-weight:var(--w-title);
    color:var(--accent-ink); padding:var(--s-3) 0; flex:none; white-space:nowrap}
  /* THE TABS KEEP THEIR WIDTH AND THE NAME GIVES WAY. Without flex:none the
     name took 132px off the row, the four tabs wrapped to two lines and the
     head grew 44px → 61px — a label pushing CONTROLS onto a second line,
     which is the wrong way round. The tabs are controls and hold their
     natural width; the name is a label and elides, with the whole of it on
     its hover. MEASURED back to 44px. */
  .ce-tabs{display:flex; gap:18px; margin-left:auto; flex:none}
  .ce-tabs button{background:none; border:0; padding:var(--s-3) 1px; font:inherit; font-size:var(--t-meta);
    color:var(--color-text); border-bottom:2px solid transparent}
  .ce-tabs button.is-on{font-weight:var(--w-title); color:var(--accent-ink);
    border-bottom-color:var(--accent-solid)}
  .ce-tabs .n{font-size:var(--t-micro); font-weight:var(--w-title); margin-left:5px; padding:1px 5px;
    background:var(--st-amber-bg); color:var(--st-amber-fg)}
  .ce-pick{flex:none; position:relative; display:flex; align-items:center; padding:3px 14px 2px;
    background:var(--color-surface); border-bottom:1px solid var(--color-divider)}
  .ce-pick[hidden]{display:none}
  .ce-pick select{flex:1; min-width:0; height:var(--ctl-h); padding:0 26px 0 26px; font:inherit; font-size:var(--t-meta);
    font-weight:var(--w-strong); color:var(--color-text); background-color:var(--color-surface);
    border:1px solid var(--color-divider); border-radius:var(--radius); text-overflow:ellipsis; cursor:pointer}
  .ce-pick select:focus-visible{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent-fill) 22%,transparent); outline:none}
  .ce-pick-dot{position:absolute; left:24px; top:50%; width:8px; height:8px; margin-top:-4px; border-radius:50%; pointer-events:none}
  .ce-pick-dot.is-their, .ce-pick-dot.is-med{background:var(--st-amber-fg)}
  .ce-pick-dot.is-us{background:var(--accent-solid)}
  .ce-pick-dot.is-done{background:var(--st-green-fg)}
  .ce-pick-dot.is-high{background:var(--st-ruby-fg)}
  .ce-pick-dot.is-low, .ce-pick-dot.is-none{background:var(--color-neutral-400)}
  .ce-aifoot{margin:6px 0 0; font-size:var(--t-label); color:var(--color-neutral-600)}
  .ce-aifoot b{color:var(--accent-ink); font-weight:var(--w-title)}

  /* the chat is WHITE, like HaTi's own Jambo panel — a grey ground made the
     rail read as a sunken well rather than as the panel it is */
  /* ---- THE LADDER CARD AND THE TWO NEW TABS (14 Sep 2026) ---- */
  .ce-lcard .k{font-size:var(--t-micro); font-weight:var(--w-title);  
    color:var(--color-quiet); margin:10px 0 3px}
  .ce-lcard .k:first-child{margin-top:0}
  .ce-lcard .said{font-style:italic; color:var(--color-neutral-600)}
  .ce-lcard .cost{font-size:var(--t-label); color:var(--color-neutral-600); margin-top:8px}
  .ce-lcard .acts{display:flex; gap:8px; margin-top:10px; flex-wrap:wrap}
  .ce-ladder-lane{padding:0}
  .ce-ladder-lane .rl-cp-sec{margin:0 0 18px}
  .ce-ladder-lane .rl-cp-h{margin:0 0 var(--s-1); font-size:var(--t-label); font-weight:var(--w-title); letter-spacing:.06em;
     color:var(--color-neutral-500)}
  .ce-fig-note{font-size:var(--t-meta); color:var(--color-neutral-600); margin:8px 0 0}
  .ce-lane{flex:1; min-height:0; overflow:auto; padding:14px; background:var(--color-surface)}
  .ce-you{display:flex; justify-content:flex-end; margin:0 0 var(--s-3)}
  .ce-you span{max-width:86%; background:var(--st-steel-bg); color:var(--color-text);
    padding:var(--s-2) 11px; font-size:var(--t-meta); line-height:1.5}
  /* THE LEGORA WAY (owner picked it, 27 Oct 2026): nothing boxed and no line down the panel — his turns are named
     by his mark (ceWhoHtml), his worked pieces sit on the soft card his answers wear everywhere in HaTi */
  .ce-ai{margin:0 0 var(--s-4)}
  .ce-who{display:flex; align-items:center; gap:6px; margin:0 0 6px; font-size:var(--t-meta); font-weight:var(--w-title); color:var(--accent-ink)}
  .ce-who b{font-weight:inherit}
  .ce-ai p.t{margin:0 0 11px; font-size:var(--t-meta); line-height:1.6}
  .ce-ai p.t:last-child{margin-bottom:0}
  .ce-explain{margin:0 0 11px}
  .ce-explain p.t{margin:0 0 6px}
  .ce-explain p.t b{font-weight:var(--w-strong)}
  .ce-work{display:flex; align-items:center; gap:var(--s-2); font-size:var(--t-label); font-weight:var(--w-strong);
    color:var(--accent-ink); margin:0 0 var(--s-3)}
  .ce-work i{width:12px; height:12px; flex:none; border:2px solid currentColor;
    border-radius:50%; border-right-color:transparent; animation:cespin .9s linear infinite}
  @keyframes cespin{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:reduce){ .ce-work i{animation:none} }

  /* what Jambo read before it answered — the facts, named, so the answer
     rests on something a reader can check */
  /* SHADED COLUMN (Young, 7 Oct 2026, "Jambo Panel Tidy-up"): the labels
     on a pale accent column in normal case, a 2px line between them and the
     explanations, faint lines between rows, one thin border round the block. */
  /* the facts as plain lines, a bold name over its reading (the Legora way, 27 Oct 2026) */
  .ce-read{margin:0 0 var(--s-4); padding:0; display:flex; flex-direction:column; gap:var(--s-2)}
  .ce-read li{list-style:none; display:block; font-size:var(--t-meta); line-height:1.5}
  .ce-read li b{display:block; font-weight:var(--w-title); font-size:var(--t-label); color:var(--color-text)}
  .ce-read li span{display:block; min-width:0}
  /* CAME FROM "WHAT TO WATCH" (ceOfferPoints): a tick box, the point, its words quoted; one black button, Not now */
  .ce-pts .t{margin:0 0 var(--s-2)}
  .ce-pts-list{margin:0; padding:0; border-top:1px solid var(--color-divider)}
  .ce-pt{list-style:none; display:flex; gap:10px; align-items:flex-start; padding:10px 0; border-bottom:1px solid var(--color-divider)}
  .ce-pt-tick{flex:none; width:16px; height:16px; margin-top:2px; padding:0; border:0; border-radius:4px; cursor:pointer;
    display:inline-flex; align-items:center; justify-content:center; background:var(--color-surface); color:var(--color-surface);
    box-shadow:inset 0 0 0 1.5px var(--color-neutral-400)}
  .ce-pt.is-on .ce-pt-tick{background:var(--color-text); box-shadow:none}
  .ce-pt-tick:focus-visible{outline:2px solid var(--accent-ink); outline-offset:2px}
  .ce-pt-w{flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; font-size:var(--t-meta); line-height:1.5}
  .ce-pt-t{color:var(--color-text)}
  .ce-pt:not(.is-on) .ce-pt-t{color:var(--color-quiet)}
  .ce-pt-q{font-family:var(--font-doc); font-style:italic; color:var(--color-quiet); quotes:"“" "”"}
  .ce-pts-acts{display:flex; align-items:center; gap:16px; margin:var(--s-3) 0 var(--s-4)}
  .ce-pts-acts .ui-btn{white-space:nowrap}
  .ce-pts-acts .ui-link{text-decoration:underline; text-underline-offset:3px; white-space:nowrap}
  .ce-pts-mk{color:var(--accent-ink); font-weight:var(--w-title)}
  ::highlight(ce-watch){background-color:var(--st-amber-bg); text-decoration:underline 2px var(--st-amber-line); text-underline-offset:3px}

  /* ONE CARD SHAPE, whether it comes from the chat or from the scan. On a
     white lane a white card needs its edge to do the work the ground used to
     do, so the border stays and the fill goes very slightly off-white. */
  .ce-card{background:var(--jb-card-fill); color:var(--color-text);
    border:0; border-radius:var(--radius-lg); padding:var(--s-4); margin-bottom:var(--s-2)}
  .ce-card .n{display:flex; align-items:center; gap:var(--s-2); font-size:var(--t-body); font-weight:var(--w-title)}
  .ce-card .n .g{flex:1; min-width:4px}
  .ce-card .chip{flex:none; font-size:var(--t-figure); font-weight:var(--w-title); letter-spacing:.06em;
     padding:2px 6px}
  .ce-card .chip.ok{background:var(--st-green-bg); color:var(--st-green-fg)}
  .ce-card .chip.no{background:var(--st-ruby-bg); color:var(--st-ruby-fg)}
  .ce-card .chip.wait{background:var(--st-amber-bg); color:var(--st-amber-fg)}
  /* Our standard / Our fallback: the company's own wording, in the accent */
  .ce-card .chip.std{background:var(--color-accent-100); color:var(--accent-ink)}
  .ce-card .l{display:block; margin-top:5px; font-size:var(--t-meta); line-height:1.5}
  /* What a standard question's card would change: quiet, the label shade, as
     the Playbook scan's cards said it (5 Oct 2026). */
  .ce-card .cost{display:block; margin-top:5px; font-size:var(--t-label); line-height:1.45; color:var(--color-neutral-600)}
  .ce-card .r{display:block; margin-top:6px; font-size:var(--t-label);
    color:var(--color-neutral-600); line-height:1.45}
  /* the wording preview is white too — the same wording is white in both boxes
     on the left, and one tinted patch left over reads as a miss */
  .ce-card .pv{display:block; margin-top:var(--s-2); padding:var(--s-2) 10px; background:var(--color-surface);
    border:1px solid var(--color-divider); font-size:var(--t-meta); line-height:1.65;
    max-height:120px; overflow:auto}
  .ce-card .pv del{color:var(--st-ruby-fg); text-decoration:line-through}
  .ce-card .pv ins{color:var(--st-green-fg); text-decoration:none; font-weight:var(--w-strong)}
  /* ---- A SUGGESTION READS LIKE THE PAPER (Young, 5 Oct 2026: "the redlines
     need to match the color theme on the paper … not in bold letters and the
     fonts on both sides of the screen should be the same") ----
     The Suggested wording card and its expanded view draw OUR marks with the
     paper's own tokens — the rl-us rules in negotiation-css.js, mirrored here
     at higher specificity than the card's old green — and the wording in the
     PANEL's own face and size — see below. The scan's cards (.ce-rule) keep
     their look. */
  /* THE SMALL CARD SPEAKS THE PANEL'S TYPE, THE EXPANDED VIEW THE PAPER'S
     (Young, 5 Oct 2026: "the font in the suggested wording should be the
     same font type and size as what is on the rest of the panel above it.
     But when you expand it should remain as is"). Both keep the paper's
     colours for the marks.
     PANEL VOICE (Young, 6 Oct 2026, reversing "the expanded view the paper's"):
     the expanded view is set in the panel's own face at the panel's body size,
     and the paper's A-/A+ never reach it — nothing is measured off the sheet. */
  .ce-rail .ce-card .pv{font-family:inherit; font-size:var(--t-meta); line-height:1.6}
  .ce-rail .ce-card .pv ins.rl-us{background:var(--st-green-bg); color:var(--accent-ink);
    font-weight:inherit; text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:2px; text-decoration-color:currentColor}
  /* the new look's paper draws our added words in --st-green-fg: the card says the same (#762) */
  /* the new look's card stands in #ce-lane (#762: it kept the old teal and bold): the rail's rules again, there */
  #ce-lane .ce-card .pv{font-family:inherit; font-size:var(--t-meta); line-height:1.6}
  #ce-lane .ce-card .pv ins.rl-us{background:var(--st-green-bg); color:var(--accent-ink); font-weight:inherit; text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:2px; text-decoration-color:currentColor}
  #ce-lane .ce-card .pv del.rl-us{background:transparent; color:var(--rl-del-ink); font-weight:inherit; text-decoration:line-through; text-decoration-thickness:1.5px; text-decoration-color:currentColor}
  html.lg-new #ce-lane .ce-card .pv ins.rl-us{color:var(--st-green-fg)}
  .ce-rail .ce-card .pv del.rl-us{background:transparent; color:var(--rl-del-ink);
    font-weight:inherit; text-decoration:line-through; text-decoration-thickness:1.5px; text-decoration-color:currentColor}
  .ce-card .av{display:flex; gap:var(--s-2); margin-top:9px; flex-wrap:wrap; align-items:center}
  .ce-card .av button{height:var(--ctl-h-sm); padding:0 var(--pad-ctl-x-sm); font:inherit; font-size:var(--t-meta); font-weight:var(--w-label);
    background:var(--color-surface); color:var(--accent-ink); border:1px solid var(--color-divider)}
  .ce-card .av button.p{background:var(--accent-fill); border-color:var(--accent-fill);
    color:#fff}
  .ce-card .av button:hover{border-color:var(--accent-solid)}
  .ce-card .av .g{flex:1; min-width:4px}
  /* DISCARD RED, APPLIED PALE BLUE, UNDO AMBER (Young, 10 Oct 2026) */
  .ce-card .av button.d{background:var(--st-ruby-bg); border-color:var(--st-ruby-line); color:var(--st-ruby-fg)}
  .ce-card .av button.is-applied{background:var(--color-accent-50); border-color:var(--color-accent-100); color:var(--accent-ink); opacity:1; cursor:default}
  .ce-card .av button.u{background:var(--st-amber-bg); border-color:var(--st-amber-line); color:var(--st-amber-fg)}
  .ce-card .av .ce-sug-gone{font-size:var(--t-meta); color:var(--color-neutral-600)}
  /* THE ROUND LOOK WHERE YOU WRITE (owner, 25 Oct 2026, "in the areas of building or editing the
     contracts we do not have the same themes of rounded corner buttons"): every chip, act and tag in
     this panel a pill, the clause picker the grey pill, your words round like Jambo's answers; the
     paper and its marks stay square */
  .ce-card .av button, .ce-railfoot button, .ce-railfoot#ce-railfoot button.p{border-radius:999px}
  .ce-card .av button{padding:0 12px}
  .ce-card .chip, .ce-card .n .chip{border-radius:999px}
  .ce-rail .ce-chips > button{border-radius:999px; padding:0 12px}   /* their pale accent wash kept (f541 C); only the shape changes */
  .ce-rail .ce-pick select{-webkit-appearance:none; appearance:none; border-radius:999px; background-color:var(--surface-2,#EDEDF0); border-color:transparent;
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 16 16' fill='none' stroke='%231D1D1F' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E");
    background-repeat:no-repeat; background-position:right 12px center}
  .ce-you span{border-radius:var(--radius-lg); padding:8px 14px}
  /* Jambo's counter in the box (change 2): the state, its one way back, and
     the note to the other side under it. */
  .ce-card .ce-prep-in .ce-inbox{color:var(--st-green-fg); font-size:var(--t-meta); font-weight:var(--w-label)}
  .ce-card .ce-prep-note{display:flex; flex-direction:column; gap:var(--s-1); margin-top:var(--s-3)}
  .ce-card .ce-prep-note .k{font-size:var(--t-label); color:var(--cap-ink);  }
  .ce-card .ce-prep-note textarea{font:inherit; font-size:var(--t-meta); line-height:1.5; padding:var(--s-2); resize:vertical; min-height:64px;
    background:var(--color-surface); color:var(--color-neutral-900); border:1px solid var(--color-divider); border-radius:var(--radius)}
  .ce-card .ce-prep-note .h{font-size:var(--t-label); color:var(--color-neutral-600)}
  /* ---- STICKY BAR (Young, 7 Oct 2026, "Jambo Panel Tidy-up") ----
     The Suggested wording is not a card: no fill, no box, no window. It is
     printed whole on the panel under a 2px accent line, and the panel scrolls
     as ONE. Its buttons stick to the lane's bottom edge while any of the
     suggestion is on screen (sticky inside the card, so they leave with it). */
  .ce-card.ce-sug{margin-bottom:var(--s-3)}
  /* APPLIED: the card wears the paper's own mark colour round it (10 Nov 2026) */
  .ce-card.ce-sug:has(> .av[data-st="applied"], > .av[data-st="undoable"]){box-shadow:inset 0 0 0 2px var(--accent-ink); border-radius:var(--radius); padding:var(--s-3) var(--s-4)}
  .ce-card.ce-sug .av .ce-show{margin-left:auto; background:none; border:0; padding:0; color:var(--accent-ink); font-weight:var(--w-label); text-decoration:underline; text-underline-offset:2px; cursor:pointer; white-space:nowrap}
  .ce-rail .ce-card.ce-sug .pv{max-height:none; overflow:visible; border:0; padding:0;
    background:none; margin-top:var(--s-2)}
  .ce-card.ce-sug .pv .ce-sug-left{display:block; margin-top:6px; font-size:var(--t-label); color:var(--color-neutral-500); font-style:italic}
  .ce-card.ce-sug > .av{position:sticky; bottom:-14px; z-index:1; margin:var(--s-3) 0 0;
    padding:var(--s-2) 0 0; background:var(--jb-card-fill)}
  /* EXPAND, in the card's own head (Fill the panel, 5 Oct 2026): a quiet
     control on the compact ladder, never a second filled button. */
  .ce-card .n .ce-x{flex:none; display:inline-flex; align-items:center; gap:5px; height:var(--ctl-h-sm);
    padding:0 var(--pad-ctl-x-sm); font:inherit; font-size:var(--t-meta); font-weight:var(--w-label);
    background:var(--color-surface); color:var(--accent-ink); border:1px solid var(--color-divider);
    border-radius:var(--radius); cursor:pointer; white-space:nowrap}
  .ce-card .n .ce-x:hover{border-color:var(--accent-solid)}
  /* FILL THE PANEL IS RETIRED (Young, 7 Oct 2026, Sticky bar): .ce-full,
     .ce-full-h, .ce-full-body, .ce-full-where, .ce-full-back and .is-full
     are STALE. */

  /* the scan reads as a list of verdicts, then the same cards */
  .ce-rule{background:var(--color-surface); border:1px solid var(--color-divider);
    border-left:3px solid var(--color-divider); padding:9px 11px; margin-bottom:var(--s-2)}
  .ce-rule.dev{border-left-color:var(--st-amber-dot)}
  .ce-rule.miss{border-left-color:var(--st-ruby-dot)}
  .ce-rule.ok{border-left-color:var(--st-green-dot)}
  .ce-rule .n{display:flex; align-items:center; gap:var(--s-2); font-size:var(--t-meta); font-weight:var(--w-title)}
  .ce-rule .l{display:block; margin-top:5px; font-size:var(--t-meta); line-height:1.5}
  .ce-rule .r{display:block; margin-top:6px; font-size:var(--t-label);
    color:var(--color-neutral-600); line-height:1.45}
  ${''/* THE TWO GROUPS ARE LABELLED, because the verb under them differs: the
         first list edits the clause you are in, the second files a NEW clause.
         The heading wears this product's own signpost dress (11px uppercase,
         .09em) and the second one carries the promise of what a press inside it
         does — which is a band saying what the page will do with what you
         press, not a narration of the screen. */}
  .ce-scan-h{margin:14px 0 var(--s-2); font-size:var(--t-micro); font-weight:var(--w-title);
      color:var(--color-quiet)}
  .ce-scan-h:first-child{margin-top:0}
  .ce-scan-h .s{display:block; margin-top:3px; font-size:var(--t-label); font-weight:var(--w-body);
    letter-spacing:0; text-transform:none; color:var(--color-neutral-600); line-height:1.45}
  ${''/* The preview names whose wording it is, so a card offering three of them
         can never leave the reader guessing which one it drew. */}
  .ce-rule .pvk{display:block; margin-top:var(--s-2); font-size:var(--t-figure); font-weight:var(--w-title);
      color:var(--color-neutral-600)}
  ${''/* ---- AND THE BOX OPENS (Young, 21 Sep 2026: "I should be able to
         expand the window to read better") ----
         A proposed clause is the one thing on this rail a reader has to read
         in full before pressing anything, and it was shown through a 120px
         window with its own scrollbar. The cap stays as the RESTING shape —
         four cards each running the length of a clause is a rail nobody can
         scan — and the press drops it. The control is drawn only where there
         is really more to see, measured after the paint (ceScanFitPv), so a
         two-line preview grows no dead button. */}
  .ce-rule .pv{display:block; margin-top:4px; padding:var(--s-2) 10px; background:var(--color-surface);
    border:1px solid var(--color-divider); font-size:var(--t-meta); line-height:1.65;
    max-height:120px; overflow:auto}
  .ce-rule .pv.is-open{max-height:none; overflow:visible}
  .ce-rule .pv-more{display:none; margin-top:5px; padding:0; border:0; background:none; font:inherit;
    font-size:var(--t-label); font-weight:var(--w-strong); color:var(--accent-ink); cursor:pointer}
  .ce-rule .pv-more.is-live{display:inline-block}
  .ce-rule .pv-more:hover{text-decoration:underline}
  ${''/* WHAT THE PRESS COSTS. Quiet on purpose — see ceCostLine. Tabular figures
         so a column of these lines up rather than dancing. */}
  .ce-rule .cost{display:block; margin-top:7px; font-size:var(--t-label); line-height:1.45;
    color:var(--color-neutral-600); font-variant-numeric:tabular-nums}
  .ce-rule .cost b{font-weight:var(--w-strong); color:var(--color-text)}
  ${''/* The card's own sentence where no adjustment could be worked out — a
         fact about this clause, in the quiet ink, never a band. */}
  .ce-rule .nofit{display:block; margin-top:var(--s-2); font-size:var(--t-label); line-height:1.5;
    color:var(--color-neutral-600)}
  .ce-rule .filed{font-size:var(--t-label); font-weight:var(--w-strong); color:var(--st-green-fg)}
  .ce-rule .av{display:flex; gap:var(--s-2); margin-top:9px; flex-wrap:wrap}
  .ce-rule .av button{height:var(--ctl-h-sm); padding:0 var(--pad-ctl-x-sm); font:inherit; font-size:var(--t-meta); font-weight:var(--w-label);
    background:var(--color-surface); color:var(--accent-ink); border:1px solid var(--color-divider)}
  .ce-rule .av button:hover{border-color:var(--accent-solid)}

  /* THE CHIPS WRAP (the redesign's second pass, 21 Sep 2026 — the reference
     frame draws them on two rows). They used to run on ONE line that scrolled
     sideways under a fade mask, so the third and fourth question were off the
     edge of a 340px rail and reachable only by a horizontal scroll nobody
     makes. Each chip still keeps its own words on one line. */
  .ce-chips{flex:none; display:flex; gap:6px; flex-wrap:wrap;
    padding:0 14px 9px; background:var(--color-surface)}
  .ce-chips:empty{padding:0}
  /* SHADED IN THE PLATFORM'S COLOUR (Young, 7 Oct 2026: "the predetermined
     questions should be slightly shaded based on the platform color"): the
     brand's own pale wash and ink, so green on Green and blue on Blue, and
     the pale rungs' dark answer at night. */
  .ce-chips button{flex:none; height:var(--ctl-h-sm); padding:0 var(--pad-ctl-x-sm); font:inherit; font-size:var(--t-meta); font-weight:var(--w-label);
    white-space:nowrap; background:var(--color-accent-50); color:var(--accent-ink);
    border:1px solid var(--color-accent-100)}
  .ce-chips button:hover{background:var(--color-accent-100); border-color:var(--accent-solid)}

  /* THE BOX YOU TYPE IN IS ONE LINE AT REST (Young, 5 Oct 2026: "one line
     space but if your prompt is long then it will then wrap text"): it grows
     with what is typed, up to CE_ASK_LINES lines, then scrolls inside. */
  /* THE TWO-ROW CARD (owner picked it, 20 Oct 2026): the card itself is the
     one builder's (.jb-card, index.html); here only its place on the rail
     and "Asking about" riding the control row beside +. .ce-ask, .ce-askbox
     and the square send outside the box are STALE. */
  .ce-askwrap{flex:none; padding:10px 14px 0}
  /* the hint line under the box (owner, 18 Oct 2026, "Every Jambo box") */
  .ce-tagline{display:flex; align-items:center; gap:6px; min-width:0; overflow:hidden;
    font-size:var(--t-label); color:var(--color-neutral-500)}
  .ce-tagline:has(> .ce-tag:empty){display:none}
  .ce-tag-k{flex:none; white-space:nowrap}
  .ce-tag:empty{display:none}
  /* a FILLED pill with a white × the hand can find (Young, 7 Oct 2026: "more
     visible maybe colored with an x to press") */
  .ce-tag{display:inline-flex; align-items:center; gap:2px; min-width:0; max-width:100%; padding:0 2px 0 8px; height:20px;
    font-size:var(--t-label); font-weight:var(--w-label); color:#fff; background:var(--accent-solid); border-radius:var(--radius); white-space:nowrap}
  .ce-tag.is-asking{color:#fff; background:#6d28d9}
  .ce-tag .w{overflow:hidden; text-overflow:ellipsis; min-width:0}
  .ce-askwrap .ce-tag button{flex:none; display:inline-grid; place-items:center; width:16px; height:16px; padding:0; border:0;
    background:none; color:inherit; font:inherit; font-size:var(--t-label); cursor:pointer; border-radius:var(--radius)}
  .ce-askwrap .ce-tag button:hover{background:rgba(255,255,255,.25); border:0}
  .ce-askwrap .ce-tag button svg{width:12px; height:12px}
  .ce-askwrap .ce-tag .cut{width:auto; padding:0 5px; margin-left:4px; background:rgba(255,255,255,.18)}

  /* ---- the reason is asked as a STEP, in HaTi's own words ---- */
  /* ---- THE REASON PANEL'S RULES, DRESSING NOTHING ----
     Kept rather than deleted, on this file's own convention for a retired
     surface: the step went on 28 Aug 2026 (owner-asked) and nothing emits
     .ce-reason any more. If a reason box ever comes back it wants a decision,
     not a rediscovery of what it used to look like. */
  .ce-reason{flex:none; background:var(--color-surface); border:1px solid var(--accent-solid);
    padding:11px var(--s-3)}
  .ce-reason[hidden]{display:none}
  .ce-reason label{display:block; font-size:var(--t-micro); font-weight:var(--w-title); letter-spacing:.09em;
     color:var(--color-quiet); margin-bottom:7px}
  .ce-reason textarea{width:100%; min-height:52px; padding:var(--s-2) 10px; font:inherit; font-size:var(--t-meta);
    line-height:1.5; resize:vertical; background:var(--color-surface);
    border:1px solid var(--color-divider); color:var(--color-text); outline:none}
  .ce-reason textarea:focus{box-shadow:var(--focus)}
  .ce-reason .row{display:flex; align-items:center; gap:var(--s-2); margin-top:9px; flex-wrap:wrap}
  .ce-reason .g{flex:1; min-width:4px}
  .ce-reason .hint{font-size:var(--t-label); color:var(--color-neutral-600)}
  .ce-reason button{height:28px; padding:0 13px; font:inherit; font-size:var(--t-meta); font-weight:var(--w-strong);
    background:var(--color-surface); color:var(--color-text); border:1px solid var(--color-divider)}
  .ce-reason button.p{background:var(--accent-fill); border-color:var(--accent-fill);
    color:#fff}

  /* ---- THE PASSAGE GOES TO THE COPILOT RAIL (M-1, 31 Aug 2026) ----
     The strip that used to open over the paper is gone on the owner's ruling;
     what is left here is the mark it left on the sentence, which the rail still
     needs. See ceAttachPassage, and THE HIGHLIGHT GOES TO COPILOT in THE MAP.

     THE CARD IS DRESSED HERE and it sits between the conversation and the
     ready-made questions, DIRECTLY over the ask box. It takes no flex, so the
     conversation above gives up the height and never the box below; and it
     draws NOTHING when nothing is attached. NO BACKTICK MAY APPEAR IN A COMMENT
     IN THIS BLOCK — the sheet is returned from a template literal, so one ends
     the string and the browser parses the rules after it as code. */
  /* ---- THE SENTENCE THE RAIL IS HOLDING (owner-approved render, 30 Aug 2026;
     KEPT AND RE-POINTED 31 Aug 2026 by M-1) ----
     A document has ONE selection, so the moment the caret moves anywhere else —
     into the strip, when there was one; into the rail's ask box now — the
     browser stops painting the reader's own highlight, and the sentence being
     worked on would go invisible at the exact moment its replacement is being
     asked for. This is the mark that keeps it visible, and the owner ruled on
     it as a mark on the contract rather than as a detail.

     IT IS WHY OPTION A DID NOT HAVE TO GIVE UP THE LIT PASSAGE. The render that
     chose the rail named the lost highlight as a cost; this mark, built the day
     before for the strip, pays it. See ceMarkHeld for why it can never reach
     the record.

     THE WORKSPACE ACCENT, DELIBERATELY: it is the same colour as the card's own
     quote rule in the rail, which is what ties the two together — this sentence
     and that card are one thing shown twice. Drawn as a background and an INSET
     shadow, so it occupies no space and no word moves when it appears or goes;
     and mixed against the accent rather than typed as a colour, so it follows
     the workspace's own brand and needs no answer of its own at night. */
  .ce-paperwrap .ce-held{
    background:color-mix(in srgb, var(--accent-solid) 16%, transparent);
    box-shadow:inset 0 -2px 0 var(--accent-solid);
  }
  .ce-rail #ce-scope{flex:none}
  .ce-scope{margin:0 13px 9px; padding:10px 12px;
    background:var(--jb-card-fill); border-radius:var(--radius-lg)}
  .ce-scope .eb{display:flex; align-items:center; gap:6px; font-size:var(--t-figure);
    font-weight:var(--w-title);  
    color:var(--accent-ink)}
  .ce-scope .eb b{font-weight:var(--w-title)}
  .ce-scope .eb .g{flex:1; min-width:4px}
  .ce-scope .x{flex:none; width:var(--ctl-h-sm); height:var(--ctl-h-sm); display:inline-grid; place-items:center; padding:0; border-radius:var(--radius);
    font:inherit; font-size:var(--t-label); background:none; border:0;
    color:var(--color-neutral-600); cursor:pointer}
  .ce-scope .x:hover{color:var(--color-text)}
  .ce-card.ce-ans q.aq{display:block; margin:6px 0 2px; quotes:none; white-space:pre-line;
    font-style:italic; color:var(--color-text)}
  .ce-scope q{margin-top:5px; quotes:none; font-style:italic;
    font-size:var(--t-label); line-height:1.55; color:var(--color-text);
    display:-webkit-box; -webkit-line-clamp:4; -webkit-box-orient:vertical; overflow:hidden}
  .ce-scope .cut{margin-top:7px; height:22px; padding:0 var(--s-2); font:inherit;
    font-size:var(--t-label); font-weight:var(--w-strong); background:var(--color-surface);
    border:1px solid var(--color-divider); color:var(--st-ruby-fg); cursor:pointer}
  .ce-scope .cut:hover{border-color:var(--st-ruby-fg)}
  ${''/* ---- ONE CARD, FOUR SHAPES (fix 5, 23 Sep 2026) ----
     The approved drawing's own: a question in Copilot's violet, the whole
     contract in steel, a small line under the quote saying what the card
     holds. Colours are the ones those meanings already wear on this page. */}
  .ce-scope.is-asking .eb{color:#6d28d9}
  .ce-scope.is-asking q{border-left-color:#6d28d9}
  .ce-scope.is-whole .eb{color:var(--st-steel-fg)}
  .ce-scope.is-clause q{-webkit-line-clamp:3}
  .ce-scope .sm{margin:6px 0 0; font-size:var(--t-label); line-height:1.5; color:var(--color-neutral-600)}

  .ce-empty{font-size:var(--t-meta); color:var(--color-neutral-600); line-height:1.6}

  /* BELOW THE WIDTH WHERE TWO COLUMNS STOP MAKING SENSE the page is not
     offered at all (see clauseEditorFits) — this is the belt to that braces,
     so a window dragged narrow while the page is open stacks rather than
     crushing the rail to nothing. */
  ${''/* ---- FROM A REDLINES ROW, THE EDITOR AS IT WAS BEFORE (owner, 20 Oct 2026:
         "the paper that appears in the edit page is not the whole contract"
         … "bring the old one back") ----
         Round 9's row look stands down: the whole paper, scrolled to the
         clause, with its reading bar; the rail's head, clause picker, ladder
         card and chips; the foot's draft time and Undo. What stays from a row:
         what the clause's wording is (no blue box round it, owner 20 Oct 2026), and ONE TRAIL's back
         at the strip's start — "‹ Redlines  Jambo / Redlines / Edit · 9. …",
         dressed as the panel's trail — which lands on the row (ceRowBack);
         Esc and the bar's ‹ press it; no Exit. */}
  #clause-editor .ce-rowhead[hidden]{display:none}
  #clause-editor.ce-trailed .ce-rowhead{display:flex; align-items:center; gap:10px; min-width:0; flex:1 0 100%; padding:8px 12px; border-bottom:1px solid var(--color-divider)}
  ${''/* THE LINES MEET ACROSS THE SEAM (owner, 28 Oct 2026: "The lines in the jambo and the main page are not
         aligned"): with the panel's own edge gone (the Legora way, 27 Oct) the page's rows and the panel's rows
         read as one line each, so each pair is ONE height, CE_ROW_H with its line: the trail beside Jambo's
         head, the writing bar beside the clause picker */}
  #clause-editor .ce-rowhead, #clause-editor .ce-barrow, #clause-editor .ce-ah, #clause-editor.ce-trailed .ce-pick{box-sizing:border-box; min-height:${CE_ROW_H}px}
  .ce-rowback{flex:none; display:inline-flex; align-items:center; gap:3px; height:var(--ctl-h-sm); padding:0 8px 0 5px; border:1px solid var(--btn-edge); border-radius:var(--radius);
    background:var(--color-surface); color:var(--accent-ink); font:inherit; font-size:12px; font-weight:var(--w-label); cursor:pointer; white-space:nowrap}
  .ce-rowback:hover{border-color:var(--accent-ink)}
  .ce-rowback:focus-visible{outline:2px solid var(--accent-ink); outline-offset:1px}
  .ce-rowpath{min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:var(--t-meta); color:var(--color-neutral-600)}
  .ce-rowpath b{font-weight:var(--w-label); color:var(--color-text)}
  #clause-editor .ce-row-is{margin:2px 0 8px; font-size:var(--t-label); line-height:1.4; color:var(--color-neutral-600)}
  #clause-editor.ce-trailed .ce-exit{display:none}
  #clause-editor .ce-row-asked,#clause-editor .ce-row-jb{background:var(--color-surface); border:1px solid var(--color-divider); border-radius:var(--radius-lg)}
  #clause-editor .ce-row-asked .q{margin:4px 0 0; font-size:var(--t-meta); line-height:1.5; font-style:italic; color:var(--color-text)}
  #clause-editor .ce-row-asked .by{font-style:italic; color:var(--color-neutral-600)}
  #clause-editor .ce-row-jb .t{margin:4px 0 0; font-size:var(--t-meta); line-height:1.5; color:var(--color-neutral-600)}
  #clause-editor .ce-row-jb .acts{display:flex; align-items:center; gap:10px; margin-top:8px; flex-wrap:wrap}
  #clause-editor .ce-row-jb .cost{font-size:var(--t-label); color:var(--color-neutral-600)}
  @media (max-width:1023px){
    .ce-grid{grid-template-columns:minmax(0,1fr); grid-template-rows:auto auto}
    .ce-rail{border-left:0; border-top:1px solid var(--color-divider); min-height:320px}
    #clause-editor{overflow:auto}
    /* A divider between two columns that are no longer side by side is a strip
       across the middle of the page. ceFitSplit CLEARS its inline columns here
       as well — this rule carries no !important, so an inline value written on
       a wide window and left behind would beat it and crush the stack. */
    .ce-grid > .rl-resizer{display:none}
  }
</style>`;
}

/* In the HEAD, so a repaint of the page underneath cannot strip it. */
function ceEnsureStyle(){
  if (typeof document === 'undefined') return;
  if (document.getElementById('ce-style')) return;
  const head = document.head || document.getElementsByTagName('head')[0] || document.body;
  if (!head) return;
  const holder = document.createElement('div');
  holder.innerHTML = clauseEditorCss();
  const style = holder.querySelector('style');
  if (style) head.appendChild(style);
}

/* ============================================================================
   THE READINGS
   ----------------------------------------------------------------------------
   Every one of these BORROWS the negotiation model rather than working the
   answer out again — the standing rule in this codebase, and the reason two
   surfaces here can never disagree about what a clause says or what is on it.
   Read through window, because these live in other modules.
   ========================================================================== */

/* The clause as the person typing is SHOWN it — never the round baseline. A
   clause with a change already adopted on it does not read like the baseline
   any more, and measuring an edit against the baseline anyway re-expresses the
   adopted change as though the author had just made it (MK-311). */
function ceIsNew(){ return !!(_ceNew && _ceClauseId === CE_NEW_ID); }
function ceNewClause(){
  const heading = String(_ceNew.heading || '').trim();
  return { clauseId: CE_NEW_ID, num: '', title: heading, headingText: heading, text: '', bodyHtml: '', _ceProposed: true, _ceNew: true };
}
/* The contract as the paper should draw it while a new clause is held: the
   record's own changes plus ONE unsaved insertion where the clause will go. A
   shallow copy — nothing here is written back. */
function ceNewView(){
  if (!ceIsNew()) return _ceC;
  let round = 1;
  try{ round = (_ceC.negotiation && _ceC.negotiation.round) || 1; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceNewView', _); round = 1; }
  const ph = { id: 'CE-NEW', clauseId: CE_NEW_ID, changeType: 'insertClause', status: 'pending', authorSide: ceSide(),
    afterClauseId: _ceNew.afterClauseId || null, headingText: String(_ceHead || _ceNew.heading || ''),
    newText: ceWords(_ceText), bodyHtml: _ceText, roundN: round, seq: 1e9, revisions: [] };
  return { ..._ceC, changes: [...(Array.isArray(_ceC.changes) ? _ceC.changes : []), ph] };
}
/* Where a held new clause goes, moved by the rail before it is filed. */
function ceNewPlace(){ return ceIsNew() ? String(_ceNew.afterClauseId || '') : ''; }
function ceSetNewPlace(afterClauseId){
  if (!ceIsNew() || !afterClauseId) return false;
  _ceNew.afterClauseId = String(afterClauseId);
  /* "Where it goes" is drawn twice (the Risks tab and the expanded view);
     both say the place the paper now holds. */
  document.querySelectorAll('#clause-editor [data-ce-rk-where]').forEach(sel => { sel.value = _ceNew.afterClauseId; });
  ceRenderPaper(); ceScrollToClause();
  return true;
}
const ceLockable = () => !!(_ceClauseId && _ceClauseId !== CE_NEW_ID);
function ceClause(){
  if (!_ceC || !_ceClauseId) return null;
  if (ceIsNew()) return ceNewClause();
  try{ const cl = window.negoClauseNowById ? negoClauseNowById(_ceC, _ceClauseId) : null;
    if (cl) return cl; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceClause', _);}
  return ceProposedClause();
}
/* ---- A CLAUSE YOU PROPOSED IS EDITABLE HERE TOO (owner-reported 26 Aug 2026:
   "when I click on edit with copilot for standard company clauses added to the
   contract i get the error ... I should be able to edit even standard company
   clauses") ----
   A clause added from the library or the playbook is an ASK, not yet part of
   the agreement, so negoClauseNowById answers null for it and this page turned
   the reader away with "That clause is no longer in the document" — a sentence
   that is not even true of it: it has never been in the document.

   THE PANEL ALREADY SOLVED THIS on 25 Aug and this page was not brought along —
   the duplication warning in its usual direction. The ask supplies the clause:
   its own heading and its own proposed wording, which is exactly what the panel
   shows. Nothing new is invented and nothing is stored.

   OUR OWN, AND ONLY WHILE IT IS LIVE, the panel's own three bounds: their
   proposal is answered rather than rewritten, and a settled one is a record.
   Anything else answers null and the page refuses exactly as it did.

   THE SEAT IS OWNER BY CONSTRUCTION — clauseEditorRefusal turns the
   counterparty away before this is ever reached, and rlOpenClauseEditor is not
   drawn on their page at all. */
function ceProposedClause(){
  const list = (_ceC && Array.isArray(_ceC.changes)) ? _ceC.changes : [];
  const ch = list.find(x => x && String(x.clauseId) === String(_ceClauseId)
    && x.changeType === 'insertClause' && x.status === 'pending'
    && !x.withdrawn && x.authorSide === ceSide());
  if (!ch) return null;
  const headingText = String(ch.headingText || '').trim();
  let head = { num: '', title: headingText };
  try{ if (headingText && window.clauseParseHeading) head = clauseParseHeading(headingText); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceProposedClause', _);}
  return { clauseId: _ceClauseId, num: head.num || '', title: head.title || headingText,
    headingText, text: String(ch.proposedText || ch.newText || ''),
    bodyHtml: ch.bodyHtml || '', _ceProposed: true };
}
/* Is the clause on this page an ask of ours rather than wording in the
   agreement? Asked once, so the door, the filing route and anything added later
   cannot come to disagree about it. */
function ceIsProposed(){
  const cl = ceClause();
  return !!(cl && cl._ceProposed);
}
/* Presented: this is a name on its way to a SCREEN — the greeting, the reading
   line, the scope line and the leave warning — and the page reads in the
   product's one format whatever case the paper shouted in. The RECORD is not
   touched: clauseLabel still builds the stamped name, and this only changes
   what is printed. */
function ceClauseLabel(cl){
  if (!cl) return '';
  let raw = '';
  try{ if (window.negoClauseLabel) raw = negoClauseLabel(cl); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceClauseLabel', _);}
  if (!raw) raw = String(cl.headingText || cl.title || '').trim();
  return window.negoClauseName ? negoClauseName(raw) : raw;
}
/* READ WITHOUT WRITING is not at stake here — this page is only ever opened on
   a contract whose negotiation is already live — but the raw read is used
   anyway, because it is the cheaper and the safer of the two. */
function ceChanges(){
  const list = (_ceC && Array.isArray(_ceC.changes)) ? _ceC.changes : [];
  return list.filter(x => x && x.clauseId === _ceClauseId);
}
function ceOnTable(){
  return ceChanges().filter(x => x.status === 'pending' && !x.withdrawn);
}
/* Which change this page opens on: the one it was asked for, otherwise the one
   the paper is drawing — so the editor and the contract agree about which of
   several rival asks is the live wording. */
function ceLeadChange(named){
  const on = ceOnTable();
  if (named){ const hit = on.find(x => x.id === named); if (hit) return hit; }
  const cl = ceClause();
  try{
    if (window.negoLeadChange && cl) return negoLeadChange(_ceC, cl, on) || null;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceLeadChange', _);}
  return on.length ? on[on.length - 1] : null;
}
/* ---- WHICH ASK THIS PAGE IS WRITING ON (13 Sep 2026) ----
   The lead change where it is the OTHER side's live proposal on this clause:
   the box was seeded from its wording, so a filing is a counter written on it
   and files `onTop`. Null where the lead is ours (a revision of our own ask),
   an insertion (revised through negoReviseInsert), or absent. */
function ceStacksOn(){
  const on = _ceLead;
  if (!on || on.status !== 'pending' || on.withdrawn || on.changeType === 'insertClause') return null;
  if (on.authorSide !== ceSide()) return on;
  /* THE LEAD IS OUR OWN COUNTER, STANDING ON THEIR PARKED ASK: a further edit
     is a revision of that counter and is still measured against THEIR wording
     — or the stack would fall apart at the first revision (the fold rewrites
     oldText from what the draft was measured against). rlStackUnder is the
     paper's own reading of what a counter stands on. */
  try{
    const under = window.rlStackUnder ? rlStackUnder(_ceC, on) : null;
    if (under && under.authorSide !== ceSide() && under.changeType !== 'insertClause') return under;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceStacksOn', _);}
  return null;
}
/* The plain wording a change proposes. A change stores its own newText, which
   is exactly what was filed; falling back to the standing wording means "this
   change proposes nothing new", which the redline then shows as no marks. */
/* ---- THE CLAUSE'S OWN NAME, AND THE NAME AN ASK PROPOSES FOR IT ----
   Two readings, deliberately separate, exactly as ceStanding and ceWordingOf
   are for the wording: one answers "what does the contract call this clause"
   and the other "what is on the table". A clause with no heading of its own
   answers '' from both, and the box below is not drawn — see ceHeadEditable. */
function ceStandingHeading(){
  const cl = ceClause();
  return String((cl && cl.headingText) || '').trim();
}
function ceHeadingOf(ch){
  if (!ch) return _ceHeadBase;
  const h = String(ch.headingText == null ? '' : ch.headingText).trim();
  return h || _ceHeadBase;
}
/* ---- ONLY WHERE THE DOCUMENT ALREADY HAS ONE, AND THIS IS A REFUSAL ----
   A clause with no heading is an upload that arrived as a wall of paragraphs,
   and in that document HEADINGS DO NOT MARK THE CLAUSES — clauseSegment reads
   one clause per top-level block and the ids sit on paragraphs. Writing a
   heading into it would not rename a clause; it would change how the whole
   document segments, under a reader who asked to change a name. The model
   refuses it too: clauseReplaceHeading finds nothing to rewrite and answers
   null, so the box is simply not drawn where the act cannot work. */
const ceHeadEditable = () => !!_ceHeadBase;
/* ---- AND ONLY ON A SEAT THAT MAY RENAME IT (owner, 8 Nov 2026: "fix both") ----
   The other side may not rename a clause of ours: the funnel drops the name they type and keeps the rest
   (negoFileChange, owner-ruled 29 Aug 2026), so on their seat the box stood typable while what was typed in it
   went nowhere, and the filing landed as "Formatting only". The name is shown, not typed, on their seat — a
   clause of their own proposing (an insertion) keeps its name box, as the funnel allows. */
const ceHeadTypable = () => ceHeadEditable() && (ceSide() !== 'counterparty' || ceIsProposed());

/* WHAT A CHANGE STORES, WITH NO FALLBACK. bodyHtml first: it is what the change
   actually holds and what the funnel takes back. newText is its projection and
   is the fallback for a change filed before rich bodies existed. Empty means
   the change stored no wording of its own — which is a different fact from
   "it proposes the wording that stands", and telling the two apart is what the
   reading below is for. */
function ceProposedOf(ch){
  const rich = String((ch && ch.bodyHtml) == null ? '' : ch.bodyHtml).trim();
  const t = String((ch && ch.newText) == null ? '' : ch.newText).trim();
  /* THE WORDS ARE THE RECORD (13 Sep 2026). newText is what the funnel hashed,
     what travels and what the ops rebuild; the rich body is its dress. A
     revision filed without a body (a text-only route over a rich ask) leaves
     the OLD body beside the NEW words, and seeding from that body would open
     this page on wording the record no longer claims — and mark the difference
     as the reader's own. Where the two disagree, the words win. */
  if (rich && t){
    const same = s => String(s || '').replace(/\s+/g, ' ').trim();
    if (same(ceWords(rich)) !== same(t)) return ceRich(t);
  }
  if (rich) return rich;
  return t ? ceRich(t) : '';
}
/* ---- AN ASK THAT LEAVES NO WORDING ---- (owner-reported 10 Sep 2026)
   "Press ✦ Edit with Copilot and the clause editor opens on an EMPTY editable
   box with +0 −103 above it. Nothing on the page says what is being removed."

   ONE READING, because a proposed deletion reaches this page in TWO shapes and
   testing the type in one place and the body in another is how they would come
   to disagree about the same ask:

     A · a TRUE deleteClause stores bodyHtml:null and newText:'' — so the old
         ceWordingOf fell through both and answered with the STANDING wording,
         and the page then drew the clause in full, clean, and (because the
         draft equalled the baseline) opened TYPEABLE. The deletion was invisible
         and nothing on the page even hinted at it. MEASURED: 0 del marks.
     B · a MODIFY whose body is empty markup — `<p><br></p>`, which is exactly
         what a browser leaves when you select all and delete in a contenteditable
         box. It survives sanitising, seeds the draft as that markup, and drew an
         empty box. THAT IS THE REPORTED SCREEN.

   A CHANGE WHOSE PROPOSED BODY RENDERS TO NOTHING IS A PROPOSAL TO REMOVE THE
   WORDING, WHATEVER ITS changeType SAYS. That is the reading, and it is the one
   the page never had.

   IT REQUIRES SOMETHING TO HAVE BEEN STORED, and that narrowing is deliberate.
   A change holding no body and no newText at all stored NOTHING rather than
   stored emptiness — the funnel refuses a modify that proposes nothing, so it
   should not exist — and reading it as "remove the clause" would be this page
   inventing an ask. It falls through to what it always did. */
function ceRemovesWording(ch){
  if (!ch) return false;
  if (ch.changeType === 'deleteClause') return true;
  const body = ceProposedOf(ch);
  if (!body) return false;
  return !String(ceWords(body) || '').trim();
}
/* Is the clause on this page under a proposal to remove it? Read off the LEAD
   change, which is the one the paper is drawing — so the editor and the
   contract agree about which of several rival asks the page is answering. */
const ceUnderDeletion = () => ceRemovesWording(_ceLead);

function ceWordingOf(ch){
  if (!ch) return _ceBase;
  /* EMPTY, so the marks measure the whole clause OUT. ceRedlineHtml then draws
     the standing wording struck through — the deletion's own reading, through
     the page's own op renderer, so it inherits the same hanging indents and
     sub-paragraph shape as every other clause. Nothing is re-diffed: what is
     compared is the two texts the record already holds. */
  if (ceRemovesWording(ch)) return '';
  return ceProposedOf(ch) || _ceBase;
}
function ceStanding(){
  const cl = ceClause();
  if (!cl) return '';
  const rich = String(cl.bodyHtml == null ? '' : cl.bodyHtml).trim();
  if (rich) return window.sanitizeRich ? sanitizeRich(rich) : rich;
  return ceRich(String(cl.text || '').trim());
}
/* The playbook rules this clause is off, counted from the review the contract
   already holds. Never run on open: a scan costs money and a number nobody
   asked for is not worth spending it on. */
/* TWO GROUPS, BECAUSE THEY ARE TWO DIFFERENT ACTS (owner-reported 26 Aug 2026:
   the scan on a Lease Charges clause offered "Use our standard" on a DATA
   PROTECTION rule, and pressing it struck out the whole lease-charge sentence
   and put a data protection paragraph in its place).

   The rule this panel had was "show this clause's findings, plus the ones that
   matched no clause at all", and that INTENTION was right — a standard missing
   from the whole contract is worth knowing about while you are drafting one.
   What was wrong is that both groups were then handed the page's ONE verb,
   which replaces the clause you are looking at. A finding with no clause of its
   own has nothing to replace: it is answered by ADDING a clause, which is
   exactly what the negotiation page's own Playbook review has always done with
   it, through rlFilePlaybookProposal.

   So the reading is split at source rather than at the draw. `here` may be
   edited in place; `missing` may only be added. Neither list can reach the
   other's verb, because the verb is chosen from the list a finding is in — and
   a finding cannot be in both. */
function ceScanGroups(){
  const rev = _ceScan || (_ceC && _ceC.playbook) || null;
  if (!rev) return { here: [], missing: [] };
  let items = [];
  try{ items = window.rlPlaybookProposals ? rlPlaybookProposals(_ceC, rev) : []; }
  catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceScanGroups', _); items = []; }
  const here = [], missing = [];
  for (const it of items){
    if (!it) continue;
    /* ROUTED BY WHERE IT MAY LAND, never by whether it happens to carry a
       clause id. The third landing — a deviation nobody could place — is drawn
       on NEITHER list: we know the wording is somewhere in this contract and
       not that it is here, so offering to replace this clause would be the
       reported fault again, and offering to add one would duplicate a clause
       the document already has. It is the whole-document Playbook review's to
       report, where the reader can see the quote and go and look. */
    if (it.landing === 'add') missing.push(it);
    else if (it.landing === 'edit' && it.clauseId === _ceClauseId) here.push(it);
  }
  return { here, missing };
}
/* The flat list, in the order the panel draws it — this clause first. The press
   handler resolves a card by its position in THIS list, so the two have to stay
   in step; building the flat one out of the groups is what keeps them so. */
function ceScanItems(){
  const g = ceScanGroups();
  return g.here.concat(g.missing);
}
/* HOW MANY FINDINGS THIS CLAUSE HAS OF ITS OWN — the one reading behind the
   opening tab. It reads the review already on the record and spends nothing;
   a contract with no review answers 0 and the rail opens on the greeting, as
   it always did. */
/* Whose wording, named by the negotiation page's own helper so the rail and the
   Playbook review modal cannot come to call the same thing by two names. Read
   through window (the ES-module rule) with the plainest possible fallback. */
function ceWordingLabel(kind){
  try{ if (typeof window.rlPbWordingLabel === 'function') return rlPbWordingLabel(kind); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWordingLabel', _);}
  return _cet(kind === 'draft' ? 'pb_w_draft' : kind === 'fallback' ? 'pb_w_fallback' : 'pb_w_ours');
}

/* ============================================================================
   WHAT A PRESS COSTS (owner-asked 26 Aug 2026, drawn and ruled first)
   ----------------------------------------------------------------------------
   The card draws the marks, and the marks alone do not say how much of the
   clause is going. On a lease-charges clause a playbook standard can strike out
   every word you have and put a generic paragraph in its place, and that reads
   at a glance exactly like a change of three words.

   IT COUNTS NOTHING NEW. redlineStats already counts WORDS, and it is the same
   counter behind the +36 -16 on this page's own foot — so the line and the
   figures in the header can never disagree about what a word is.

   IT IS A LABEL, NOT A LOCK, AND IT IS DRAWN QUIET (owner-ruled). Replacing a
   whole clause is often exactly right; amber on every one of those would be an
   alarm that is always on, which this rulebook records as the way the one real
   warning stops being read. The label shade, and no colour of its own.
   ========================================================================== */
/* ---------- RICH IN, WORDS OUT ----------
   This page's wording is RICH HTML — the same thing the clause and the change
   already store — because a page whose spine is a plain string throws away
   bold, a bullet and a size on every keystroke, which made the writing bar a
   set of dead buttons here.

   NOTHING NEW IS STORED AND THERE IS NO MIGRATION: a clause has carried
   `bodyHtml` beside its `text` and a change has carried `bodyHtml` beside its
   `newText` since they were built, and negoEditClause — the funnel this page
   files through — has always TAKEN rich HTML, because the clause panel's editor
   hands it `innerHTML`. This page was reading the stripped-down copy of data
   that was already rich.

   THE REDLINE STILL COMPARES WORDS, deliberately. What the other side verifies
   is the wording; the funnel already has a formatting-only path for an edit
   whose words did not move; and a mark drawn from anything else would not be
   the mark that was filed. So every reading that wants WORDS asks ceWords, and
   the one representation on the page is the rich one. */
function ceWords(v){
  const t = String(v == null ? '' : v);
  if (!/[<&]/.test(t)) return t;                     /* already plain */
  if (window.richToText){ try{ return richToText(t); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWords', _);} }
  const d = document.createElement('div');
  d.innerHTML = t;
  return (d.textContent || '');
}
/* Anything arriving from somewhere that speaks plain text — a Copilot card, a
   playbook standard, the replacement strip — becomes rich on the way in, so the
   page holds ONE representation rather than two that can drift. */
function ceRich(v){
  const t = String(v == null ? '' : v);
  if (/<(p|div|ul|ol|li|h[1-4]|blockquote|pre|table|span|strong|em|u|s|b|i)\b/i.test(t)){
    return window.sanitizeRich ? sanitizeRich(t) : t;
  }
  /* EVERY LINE HERE IS ALREADY A PARAGRAPH (the owner's list, 27 Sep 2026).
     The lift below was written for text read out of a file, where a line
     beginning in lower case is a wrapped line and joins the one above. In this
     editor a line is a paragraph the reader can see, so cutting the start of
     one left a lowercase remainder that was glued onto the paragraph above.
     A blank line between each keeps every line its own block; list items and
     headings are read exactly as before. */
  /* A LIST RUN INTO ONE PARAGRAPH GETS ITS LINES BACK (owner, 11 Oct 2026):
     every card's wording reaches the clause here, whatever wrote it — the
     Risks tab, the Playbook tab, a quick ask — so the net is cast once. */
  const lt = window.aiListLines ? aiListLines(t) : t;
  if (window.negoRichFromLines){ try{ return negoRichFromLines(lt.replace(/\n(?!\n)/g, '\n\n')); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRich', _);} }
  return '<p>' + _cee(lt).replace(/\n/g, '</p><p>') + '</p>';
}
function ceWordCount(t){
  const w = String(t == null ? '' : t).trim();
  return w ? w.split(/\s+/).length : 0;
}
/* null where there is nothing honest to say — the two texts are the same, or
   there is no wording to compare. The caller draws nothing rather than a line
   reading "changes 0 of 16". */
function ceCostLine(from, to){
  const a = ceWords(from), b = ceWords(to);
  const total = ceWordCount(a);
  if (!total || a === b) return null;
  const { ins, del } = ceCounts(from, to);
  if (!ins && !del) return null;
  /* PURE ADDITION — nothing of the reader's wording is at risk, so the line
     says what arrives rather than what goes. */
  if (!del) return _cetn('ce_cost_add', ins, { n: ins, total });
  if (del >= total) return _cetn('ce_cost_all', total, { total });
  return _cetn('ce_cost_some', del, { n: del, total, kept: total - del });
}

/* ---------- the redline between the two boxes ----------
   COMPUTED, never scripted, and computed by the product's own engine — the
   same redlineOps that files the marks — so whatever put the wording in the
   lower box, the marks are worked out one way. */
function ceOps(a, b){
  if (!window.redlineOps) return null;
  /* THE PROJECTION, NOT THE MARKUP. redlineOps compares wording; handed HTML it
     would diff tag soup and mark every formatting change as a word change. */
  try{ return redlineOps(ceWords(a), ceWords(b)); }
  catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceOps', _); return null; }
}
/* ---- THE CLAUSE KEEPS ITS SHAPE ON THIS PAGE TOO (Young ruled 15 Sep 2026) ----
   *"when you press the pencil button and you move to the editor page, the
   fonts of the contract change in some case they become bold. The contract
   should never change from one screen to another."*

   THE PENCIL IS WHERE THE READER SAW IT, so this is where the fix has to be
   asked for as well — the negotiate page's own canvas asks rlClauseShape at
   the draw, and a page that did not would be the two screens disagreeing
   again, one fix later. ONE READING, THROUGH window: js/views/negotiation.js
   publishes it, this file reads it by name, and a stage without that file
   simply gets the shape it always got. */
function ceShapeMap(){
  if (!window.rlClauseShape || !_ceC || !_ceClauseId) return null;
  try{
    const cl = window.negoClauseNowById ? negoClauseNowById(_ceC, _ceClauseId) : null;
    return cl ? rlClauseShape(cl) : null;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceShapeMap', _); return null; }
}
function ceRedlineHtml(a, b, opts){
  const ops = ceOps(a, b);
  if (!ops) return `<p>${_cee(ceWords(b))}</p>`;
  try{
    /* THE DRAFT IS OURS: this page is our seat's by construction, so a mark
       drawn here wears the accent (14 Sep 2026). */
    /* ONLY WHAT MOVED (Young, 7 Oct 2026: "always show ONLY the clause or
       sub-clause that is impact"): a Suggested wording asks for the touched
       blocks and the sub-clause heading over them — the same reading the
       Notes pin and the Deal board use — and SAYS how many it left out. The
       paper (ceMarkedHtml) never asks, so it stays whole. */
    if (opts && opts.changedOnly && window.redlineOpsBlocksHtml && window.redlineShownBlocks && window.redlineDrawnBlocks){
      const all = redlineDrawnBlocks(ops).length, shown = redlineShownBlocks(ops, { changedOnly: true, heads: true }).length;
      const left = Math.max(0, all - shown);
      return redlineOpsBlocksHtml(ops, { who: 'us', shape: ceShapeMap(), changedOnly: true, heads: true })
        + (left ? `<span class="ce-sug-left">${_cee(i18tn('ng_cb_unchanged', left, { n: left }))}</span>` : '');
    }
    if (window.redlineOpsBlocksHtml) return redlineOpsBlocksHtml(ops, { who: 'us', shape: ceShapeMap() });
    if (window.redlineOpsHtml) return `<p>${redlineOpsHtml(ops, { who: 'us' })}</p>`;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRedlineHtml', _);}
  return `<p>${_cee(ceWords(b))}</p>`;
}
function ceCounts(a, b){
  const ops = ceOps(a, b);
  if (!ops) return { ins: 0, del: 0 };
  try{
    if (window.redlineStats){ const s = redlineStats(ops); return { ins: s.ins || 0, del: s.del || 0 }; }
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceCounts', _);}
  return { ins: 0, del: 0 };
}

/* ---- THE MARKED READING IS LAYERED (Young ruled 13 Sep 2026 — "the Large
   option") ----
   Where the box was seeded from THEIR pending ask, the draft is a counter
   written on it, and the picture of it is two layers on one paragraph: their
   marks against what stands (their STORED ops, never re-diffed) in the other
   side's colour, and ours against their wording in ours. The negotiation page
   draws a filed stack the same way (rlLayeredHtml); this is the same reading
   for a draft that has not been filed yet, so the page the reader types on and
   the page the record is drawn on cannot disagree about what a counter looks
   like. A rewrite whose marks would outnumber its words draws as a REPLACEMENT
   — one struck block, one inserted block, the line saying what it stands on —
   exactly as the filed one will. Where there is no ask to stand on, or their
   ops do not rebuild the wording the draft was written on, the draft is marked
   against what stands, as it always was. */
function ceMarkedHtml(text){
  const draft = text == null ? _ceText : text;
  const on = ceStacksOn();
  if (on && Array.isArray(on.ops) && on.ops.length && window.redlineLayerOps && window.redlineOpsBlocksHtml){
    try{
      const theirs = ceWords(on.newText), ours = ceWords(draft);
      if (window.redlineWholesale && window.redlineReplacementHtml && ours !== theirs && redlineWholesale(theirs, ours)){
        return redlineReplacementHtml(theirs, ours, { under: 'them', over: 'us',
          stands: _cet('ng_repl_stands', { ids: '#' + on.id }) });
      }
      const overOps = window.redlineOpsStructured ? redlineOpsStructured(theirs, ours)
        : (window.redlineOps ? redlineOps(theirs, ours) : null);
      const ops = overOps ? redlineLayerOps(on.ops, overOps, { under: 'them', over: 'us' }) : null;
      if (ops) return redlineOpsBlocksHtml(ops, { shape: ceShapeMap() });
    }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarkedHtml', _); /* falls through to the one-layer reading */ }
  }
  return ceRedlineHtml(_ceBase, draft);
}
/* ---- MAY THIS CLAUSE BE TYPED IN, RIGHT NOW — THE ONE READING (13 Sep 2026) ----
   With no pencil at rest (rule 1 of the layered redline: click into a clause
   and type), the absent pencil is no longer the signal that a clause cannot
   be written in. The refusal is SPOKEN when the click lands, in the sentences
   that already exist, and a caret never blinks in a clause the person cannot
   change. Asked by the press in the wording and by nothing else that decides
   for itself: every branch below is a wall the product already had. */
function ceTypingRefusal(){
  if (!_ceC) return _cet('ce_no_contract');
  if (ceUnderDeletion()) return _cet('ce_under_deletion');
  if (!ceEditableReading()) return _cet('ce_reading_only');
  try{
    const held = window.clauseLockHeldByOther ? clauseLockHeldByOther(_ceC, _ceClauseId) : null;
    if (held) return _cet('cl_locked_refuse',
      { who: String((held.by && held.by.name) || '').trim() || _cet('cl_a_colleague') });
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTypingRefusal (1)', _);}
  try{
    const door = clauseEditorRefusal(_ceC, { side: ceSide(), readonly: !!(_ceOpts && _ceOpts.readonly),
      clauseId: ceIsNew() ? null : _ceClauseId, newClause: ceIsNew() });
    if (door) return door;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTypingRefusal (2)', _);}
  return null;
}

/* ---------- WHO MAY OPEN IT ----------
   Asked in ONE place, so the door, the door's own tooltip and the refusal all
   read the same answer. Each refusal names itself, because "you cannot" with
   no reason is what makes a reader blame themselves. */
function clauseEditorRefusal(c, opts = {}){
  if (!c) return _cet('ce_no_contract');
  /* a Viewer edits no clause (Round C): the editor never opens for them, whichever door they came by */
  if (typeof window.mayActOn === 'function' && !window.mayActOn(c)) return i18t('viewer_reads_only');
  /* ---- THE COUNTERPARTY IS LET IN (Young picked Mirror, 28 Sep 2026) ----
     It refused them outright, because this page was built around Copilot and
     their page has none. It opens for them now with the Copilot half not
     drawn (ceNoAi), filing through the same funnel under their own side, and
     their answers still held on their page until they press Send. What stays
     refused is refused for the same reasons it is refused to us: a read-only
     link, wording frozen by a signature, a window too narrow for two columns.
     `ce_owner_only` is inert in both books. */
  if (opts.readonly) return _cet('ce_read_only');
  try{ if (window.negoWordingFrozen && negoWordingFrozen(c))
    return _cet(window.negoHandedOver && negoHandedOver(c) && !(window.negoExecuted && negoExecuted(c)) ? 'ce_handed_over' : 'ce_wording_frozen'); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:clauseEditorRefusal (1)', _);}
  /* THE DESK, ASKED DIRECTLY. rlMayRedline is the negotiation view's own
     reading of exactly this and is deliberately not published to window, so
     this asks the same question of the same predicate rather than reaching for
     a name that is not there — which is silence, not a refusal (f232). */
  /* The desk is OUR seat's arrangement; their page never learns it exists. */
  try{ if (opts.side !== 'counterparty' && typeof window.deskMayRedline === 'function' && !deskMayRedline(c)) return _cet('ce_not_your_desk'); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:clauseEditorRefusal (2)', _);}
  /* AN OPEN REVIEW IS A NARROW SEAT (Deep Check R14-2): where the clause is named (or a new one asked for), the named
     reviewer opens only a clause whose change was handed to them — the funnel and the server refuse the rest */
  try{ if (opts.side !== 'counterparty' && ('clauseId' in opts || opts.newClause) && typeof window.deskReviewSeatRefusal === 'function'){
    const rw = deskReviewSeatRefusal(c, opts.newClause ? null : opts.clauseId); if (rw) return rw; } }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:clauseEditorRefusal (3)', _);}
  if (!clauseEditorFits()) return _cet('ce_too_narrow');
  return null;
}
/* Two columns need room to be two columns. Asked of the WINDOW, which is the
   same question the stylesheet's own break asks. */
function clauseEditorFits(){
  if (typeof window === 'undefined' || !window.innerWidth) return true;
  return window.innerWidth >= 1024;
}

/* ============================================================================
   THE PAGE
   ========================================================================== */
const CE_SEND_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"'
  + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
  + '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/></svg>';
/* THE WAY OUT OF WORK MODE, drawn as the prototype draws it: corners pointing
   in, filled, at the end of the strip. It is the only way out now the header
   has gone. */
const CE_LEAVE_ICON = '<svg width="13" height="13" viewBox="0 0 16 16" fill="none"'
  + ' stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"'
  + ' aria-hidden="true"><path d="M6 2H2v4M10 14h4v-4M2 10v4h4M14 6V2h-4"/></svg>';

/* THE TWO-ROW CARD's one builder (components.js), read where it is drawn;
   a page loaded without it (a test's one-file world) draws the bare parts */
const _ceJbCard = o => (typeof jamboCardHtml === 'function') ? jamboCardHtml(o) : `${o.field || ''}${o.ctx || ''}${o.send || ''}${o.tail || ''}`;
const _ceJbSend = (a, l, o = {}) => (typeof jamboSendHtml === 'function') ? jamboSendHtml(a, l, o) : `<button type="${o.submit ? 'submit' : 'button'}" ${a || ''} aria-label="${l}" title="${o.title || l}"></button>`;

function clauseEditorHtml(){
  return `<div id="clause-editor" role="region" aria-label="${_ceea(_cet('ce_page_label'))}">
    ${''/* ---- THE GRID IS THE PAGE, AND THAT IS THE WHOLE POINT ----
           The Copilot rail runs from the very top of the window to the very
           bottom. So the crumb, the title, the facts and the chip row are
           INSIDE the left column, not above both of them: a full-width header
           pushes the rail down by its own height, which is the one thing this
           layout was corrected for, repeatedly, before it was built. Anything
           new that spans "the whole page" goes in the left column too. */}
    <div class="ce-grid">
      <div class="ce-col">
    ${''/* ---- THE ROOM HEAD'S OWN DRESS, BY WEARING ITS OWN CLASSES ----
           (owner-asked 25 Aug 2026, off two screenshots: "the highlighted part
           should be the same exact design as image 2 including the font
           sizes".) Image 2 is the contract room's head, and the way to be the
           same as it EXACTLY is to be dressed by the same rules rather than by
           a second set that agrees today — .room-head, .room-id, .room-name,
           .room-sub, .room-facts, .room-facets, .room-facet and its .l/.v are
           all defined unscoped in index.html, so this markup inherits the
           title's 15px/600, the label's 12px and the value's 15px/600 with
           nothing to keep in step.

           THE FACTS ARE THIS CLAUSE'S, not the contract's, so roomFactsHtml
           itself cannot be reused — it reads counterparty, value and term. The
           SHAPE is shared; the reading is the clause's own.

           AND THE COLLAPSE CONTROL IS GONE ENTIRELY (same ask: "remove the
           collapse feature entirely in the page with image 1"). This page is
           about one clause and its head is four short facts; a control for
           tidying away four facts on a page that has nothing else in its head
           is furniture. .ce-fold, .ce-ohwrap and the is-folded rule went with
           it rather than being hidden. */}
    ${''/* ---- NO HEADER. WORK MODE OPENS STRAIGHT INTO THE CONTRACT ----
           REVERSED IN PLACE 28 Aug 2026, owner-ruled against the approved
           prototype: "work mode where all disappears apart from the contract
           and the side panels."

           WHAT STOOD HERE was the room head's own dress — a crumb, the clause
           name, a status chip, a clause dropdown, the way out, and a four-fact
           row — carried forward from the ONE-CLAUSE page this screen replaced.
           MEASURED against the prototype: 132px of header the prototype does
           not draw, so the contract began 231px down where the prototype
           begins it at 92.

           NOTHING IS LOST THAT IS NOT A PRESS AWAY: the facts, the status and
           the clause list are all on the negotiation page this opens from, and
           the way out is the button at the end of the toolbar, where the
           prototype draws it. `#ce-title`, `#ce-crumb`, `#ce-ostat`,
           `#ce-facts`, `#ce-sel`, `#ce-headacts` and `.ce-back-btn` are STALE.

           `#ce-say` STAYS and is the exception: it is where a refusal is
           spoken, and a refusal with nowhere to appear is a dead press. It sits
           on the toolbar's own row now. */}
    <div class="ce-head" id="ce-head">
    ${''/* ---- THE WRITING BAR ----
           INSIDE .ce-head, which is inside the left column — never above
           .ce-grid. A full-width row there pushes the Copilot rail down by its
           own height, which is the one thing this layout was corrected for
           repeatedly, and the comment at the top of this builder says so.
           Drawn by richBarHtml, the product's ONE shelf: the same builder the
           clause panel's inline editor draws, at its 'full' setting. */}
      ${''/* "‹ Redlines" and the act's title on every edit of ours (ONE
             TRAIL, 20 Oct 2026; ceRowHeadPaint) — its own row ABOVE the
             toolbar's, so the toolbar row keeps its one height whatever the
             sentence beside the tools does (clause-editor-verify 31c) */}
      <span class="ce-rowhead" id="ce-rowhead" hidden></span>
      <div class="ce-barrow">
        <div class="ce-bar" id="ce-bar" role="toolbar"
          aria-label="${_ceea(_cet('ce_bar_label'))}"></div>
        <span class="ce-say" id="ce-say" role="status"></span>
        <span class="ce-barg"></span>
        ${''/* THE WAY OUT, where the prototype draws it: the last thing on the
               strip, filled, corners pointing in. It is the ONLY way out now
               that the header has gone, so it is never conditional.

               ---- AND IT SAYS THE WORD (owner-reported 10 Sep 2026: "the exit
               button is not so clear it is an exit button in the negotiations
               page. Maybe it should be a button that says exit.") ----
               It was the symbol alone, and the symbol is the prototype's own —
               four corners pointing in, which reads as "make this smaller" as
               readily as it reads as "leave". THE ONLY WAY OUT OF A FULL-WINDOW
               PAGE MAY NOT BE A GUESS: this page covers the shell, so a reader
               who cannot place this control has nothing else to press.

               THE SYMBOL STAYS BESIDE THE WORD rather than being replaced by
               it — it is what makes the control findable at a glance once you
               know it, and the word is what teaches it the first time.

               THE HOVER KEEPS THE LONGER SENTENCE. The label is the act in one
               word and the title says which mode is being left; a control whose
               name and whose hover are the same string tells the reader nothing
               twice. */}
        <button type="button" class="ce-exit" data-ce-act="close"
          title="${_ceea(_cet('ce_leave_work_mode'))}"
          aria-label="${_ceea(_cet('ce_leave_work_mode'))}">${CE_LEAVE_ICON}<span
          class="ce-exit-word">${_cee(_cet('ce_exit'))}</span></button>
      </div>
    </div>
        <div class="ce-left">
    ${''/* ---- THE THREE READINGS, FROM THE PRODUCT'S OWN BUILDER ----
           Redlined / As agreed / With changes, drawn by rlReadSegsHtml — the
           same control the negotiation page and the counterparty's header
           carry, so this is its third home rather than a second control that
           agrees today. The clothes follow the builder, which is a fault this
           page has already paid for twice.

           The two-way Redlines|Edit toggle it replaces is retired with the box
           it sat in: editing is no longer a VIEW of a box, it is what the paper
           does, and the pencil on the clause is what turns it on. */}
          <div class="ce-readbar" id="ce-readbar"></div>
          <div class="ce-band" id="ce-band"></div>
          <div class="redline-page ce-paperwrap">
            <div class="rl-doc">
              <div class="nego-scroll" id="ce-doc"
                aria-label="${_ceea(_cet('ce_paper_label'))}"></div>
            </div>
    ${''/* ---- THE STRIP IS RETIRED; THE HIGHLIGHT GOES TO THE RAIL (M-1) ----
           (owner-asked 31 Aug 2026, off three drawn options: *"Let's make it so
           that when I highlight the sentence, it appears in the Copilot screen
           on the right and I can then ask Copilot for what I want. This change
           then eliminates the pop-up strip. To manually make a change, I just
           write the change in the contract as currently designed."* Then, of
           the three: *"Build option A."*)

           WHAT STOOD HERE was a box that opened ON the contract holding the
           passage, with its own send button and its own three asks — so there
           were TWO places to ask Copilot one question about one clause, and the
           louder of them covered the sentence it was about.

           NOTHING TAKES ITS PLACE ON THE PAPER, except the MARK: the held
           sentence keeps the accent wash built for the strip the day before,
           which is what lets the rail hold a passage without the reader losing
           sight of it. Replacing a sentence by hand is typing over it in the
           contract, which the contenteditable box has done since 26 Aug and
           which is what the owner asked for in the same breath.

           `.ce-inline` and its five functions are deleted; the two readings
           they rested on — ceSelection and ceReplacePassage — are untouched and
           are what the rail now presses. `ce_inline_ph`, `ce_inline_newline`,
           `ce_inline_cancel`, `ce_inline_replace`, `ce_inline_replace_title`
           and `ce_inline_where` are STALE. */}
          </div>
    ${''/* THE REASON PANEL IS RETIRED (owner-asked 28 Aug 2026 — see FILING
           below). #ce-reason, #ce-why and the three reason-* acts are STALE;
           `.ce-reason` is left in the sheet, dressing nothing. */}
        </div>
        <div class="ce-foot">
          <span class="draft" id="ce-draft"></span>
          <button class="undo" type="button" data-ce-act="undo" id="ce-undo">${_cet('ce_undo')}</button>
          ${''/* ---- WHO IS WAITING FOR THIS CLAUSE (idea 12, 4 Oct 2026) ----
                 A SLOT, filled by cePaintFoot, because the queue moves while
                 the holder types and nobody presses anything. THE HOLDER IS
                 HERE: you hold a clause because you have it open, so this is
                 where the news belongs and the hand-over with it. It draws
                 nothing at all when nobody is waiting. */}
          <span id="ce-waiting"></span>
          <span class="g"></span>
        </div>
      </div>
      ${''/* ---- THEIR RAIL HAS NO COPILOT IN IT (Young picked Mirror, 28 Sep
             2026) ----
             Their page has no Copilot, so the rail keeps what spends
             nothing and asks nobody: the clause's name, its Ladder (every
             move on this clause, both sides, every round) and, where the
             clause is argued in a number, the Figure. The conversation,
             the chips, the passage card, the Playbook scan and the
             disclaimer are NOT DRAWN — never drawn and hidden, so no
             keyboard can reach them — and ceNoAi is the one reading. */}
      <aside class="ce-rail">
        <div class="ce-ah">
          ${ceNoAi() ? '' : `<span class="sp">${(window.jamboFaceHtml ? jamboFaceHtml('hello', 18, 'ce-ah-face').replace('<img', '<img data-ink-exempt') : '&#10022;')}${_cet('ce_copilot')}</span>`}
          ${''/* THE CLAUSE NAME AFTER "Copilot" IS GONE (Young, 5 Oct 2026, "Copilot
                 Panel Tidy"), reversing the 21 Sep ruling: the top bar ("Edit
                 …") and the Selected card over the box name the clause. .ce-ah-cl
                 is STALE. */}
          <span class="ce-tabs" id="ce-tabs" role="group"
            aria-label="${_ceea(_cet('ce_tabs_group'))}">
            ${ceNoAi() ? '' : `<button type="button" data-ce-tab="chat">${_cet('ce_tab_chat')}<span class="n" id="ce-pb-n"></span></button>`}
            ${''/* ---- THE CHANGES TAB IS DELETED (owner-asked 28 Aug 2026:
                   "Delete changes tab") ----
                   It was built the same day from the approved prototype — every
                   live change on the record, newest first, each a door to its
                   clause — and the owner looked at it and did not want it.
                   NOTHING IS LOST, which is the condition on removing a
                   surface: every one of those changes is on the negotiation
                   page's own column, in its bands, with its verbs; and the
                   MARKS are on the paper twelve pixels to the left, which is
                   what the Redlined reading is for.
                   DELETED RATHER THAN STUBBED, following Quarter, List and
                   Obligations on the calendar: none of these was exported, so
                   there is no door a third caller could bring one back through.
                   ceFiledList, ceChangesHtml and the ce_tab_changes /
                   ce_changes_none keys are STALE — flag any mention. */}
            ${''/* THE PLAYBOOK SCAN AND FIGURE TABS ARE DELETED (Young, 5 Oct
                   2026: "the playbook scan tab is redundant since it is already
                   addressed by the drafted redlines"; "also delete the Figure
                   tab"). Its three wordings are prepared questions now
                   (ceRenderChips); missing standards are drafted by "Draft from
                   our standards". Ladder is LAST: Suggestions · Risks · Ladder. */}
            ${ceRisksOn() ? `<button type="button" data-ce-tab="risks" id="ce-tab-risks">${_cet('ce_tab_risks')}<span class="n" id="ce-rk-n"></span></button>` : ''}
            <button type="button" data-ce-tab="ladder">${_cet('ce_tab_ladder')}</button>
          </span>
        </div>
        ${''/* THE DROPDOWN TAKES THE DISCLAIMER'S PLACE (Young, 6 Oct 2026, "one
               Copilot editor"): the clauses with redlines on Suggestions and
               the Ladder, the open risks on Risks; .ce-disc is STALE and the
               reminder rides under every Copilot answer (ce_ai_check). */}
        ${ceNoAi() ? '' : `<div class="ce-pick" id="ce-pick"></div>`}
        <div class="ce-lane" id="ce-lane"></div>
        ${''/* ---- WHAT IS ATTACHED, DIRECTLY OVER THE BOX YOU TYPE IN ----
               The passage the reader highlighted on the paper. Painted by
               ceRenderScope and EMPTY when nothing is attached, so this slot
               costs the ordinary rail nothing. */}
        ${ceNoAi() ? '' : `<div class="ce-chips" id="ce-chips"></div>
        ${''/* THE TWO-ROW CARD (owner picked it, 20 Oct 2026: "these need to
               change as well" — the send stood outside the box): the words the
               whole width; under them +, the tag ceRenderScope paints (its blue chip
               alone: the words "Asking about" beside it were taken off, owner,
               20 Oct 2026) and the round send, all inside the one card */}
        <div class="ce-askwrap">${_ceJbCard({ id: 'ce-askrow', field: `<textarea id="ce-ask" rows="1" aria-label="${_ceea(_cet('ce_ask_label'))}" placeholder="${_ceea(_cet('ce_ask_ph'))}"></textarea>`,
          ctx: `<div class="ce-tagline" id="ce-tagline"><span class="ce-tag" id="ce-scope"></span></div>`,
          send: _ceJbSend('data-ce-act="ask"', _cet('ce_send')) })}</div>
`}
        ${''/* THE SPELLING LIST'S SLOT, directly over the Save it is about
               (28 Sep 2026). Empty unless a Save found something. */}
        <div class="ce-spell" id="ce-spell"></div>
        <div class="ce-feet" id="ce-feet">
          ${''/* ONE FOOTER (Young, 7 Oct 2026, "Risk Walk Options"): on the risk
                 walk the suggestion's own buttons are this footer's top row
                 (ceRenderRiskSug); empty and hidden everywhere else. */}<div class="ce-railfoot ce-rksug" id="ce-rksug" hidden></div>
          <div class="ce-railfoot ce-rkfoot" id="ce-rkfoot" hidden></div>
          <div class="ce-railfoot" id="ce-railfoot"></div>
        </div>
      </aside>
      ${''/* ONE picker element, three contents — ink, highlight, size. Three
             elements is three places for a stale one to be left open. */}
      <div class="rb-pop" id="ce-pop" hidden></div>
      ${''/* ---- THE DIVIDER, LAST AND ABSOLUTE ----
             A CHILD of the grid, so it is positioned against the grid's own box
             and moves with it; ABSOLUTE, so it claims no track and no row and
             the rail still runs floor to ceiling. Written last only so it paints
             over the seam.

             A SEPARATOR NOBODY CAN REACH IS A CONTROL HALF THIS WORKSPACE DOES
             NOT HAVE — role, orientation, a tab stop and the arrows in
             ceWireSplit, exactly as Key Terms and the negotiation page carry
             them. It shares their wording too, because it is the same act. */}
      <div id="ce-resizer" class="rl-resizer" role="separator" aria-orientation="vertical"
        tabindex="0" aria-label="${_ceea(_cet('ng_drag_width'))}"
        title="${_ceea(_cet('ng_drag_width'))}"><span></span></div>
    </div>
  </div>`;
}


/* ============================================================================
   THE DIVIDER
   ----------------------------------------------------------------------------
   (owner-asked 26 Aug 2026: the negotiation page's draggable divider, here, with
   the same limit going right to left — and a stated worry that a previous
   attempt at this broke the page.)

   IT IS A PORT, NOT A SECOND IMPLEMENTATION, and that is the whole of why it is
   safe. Key Terms did this same port from rlLayoutResizer / rlWireResizer and
   has held since; this is that, again, so what follows is the same five
   properties in the same order. Each was learned the hard way and each is a
   separate way for a divider to feel broken:

     1  ONE DESCRIPTION OF THE GEOMETRY, asked for by both halves. When the
        layout and the drag described the page differently, one pixel of pointer
        bought less than one pixel of column and the handle fell hundreds of
        pixels behind the cursor.
     2  THE DRAG READS WHERE THE POINTER IS, never how far it has travelled.
        Travelled distance creates a dead band at the limits — push past the end
        and drag back, and nothing happens until the whole overshoot is retraced
        (279px of nothing, measured) — so the control reads as broken precisely
        when somebody is pushing hardest at it.
     3  A GRAB OFFSET, so taking hold of the handle anywhere along its width does
        not jump the boundary under the cursor.
     4  THE GRID IS OBSERVED, not guessed at. The window, the nav opening and
        closing, the layer being re-fitted — all resize this grid and none of
        them announces it. No feedback loop: this writes the grid's TRACKS and
        never its width.
     5  AN UNMEASURED GRID IS NOT MEASURED. A width of zero is not a width, and
        writing 0px would collapse a layout the CSS is holding perfectly well.

   AND ONE THING THIS PAGE NEEDS THAT THE NEGOTIATION PAGE DOES NOT: its stacking
   rule carries no !important, so an inline column written on a wide window and
   left behind would BEAT it and crush the stacked layout. ceStacked clears them,
   which is Key Terms' own answer to its own version of this.

   THE GEOMETRY DIFFERS IN EXACTLY ONE VALUE. The negotiation grid has a 14px gap
   track and subtracts it; this grid has none — its two columns touch and the
   rail's border is the seam — so the available width IS the grid's width, and
   the handle straddles the seam rather than sitting in a gap. Subtracting a gap
   that is not there is precisely how the two halves come to disagree.
   ========================================================================== */
/* THE LEFT-HAND LIMIT IS THE NEGOTIATION PAGE'S, TO THE NUMBER — owner-asked
   ("I want the limitation in dragging right to left to be identical"). Both of
   its stops are carried, because on a wide window the FRACTION binds first and
   on a narrow one the pixel floor does, and honouring one without the other
   would match it at some widths and not others.

   THE OTHER DIRECTION IS THIS PAGE'S OWN, and it is said out loud rather than
   quietly matched: the negotiation page lets its right-hand column go to 300px
   and the Copilot rail is built to 340 — it holds a chat box, the suggestion
   chips and two buttons. Matching 300 there would squeeze a column the owner
   did not ask to change. */
const CE_FMIN = 0.45, CE_FMAX = 0.80, CE_F0 = 2 / 3;
const CE_LEFT_MIN = 380, CE_RIGHT_MIN = 340;
const CE_SPLIT_KEY = 'hati.v1.ceLeftFrac';
/* ITS OWN MEMORY, deliberately. The negotiation page's divider sets how much
   room the change column gets; this one sets how much Copilot gets. Sharing the
   key would move one page's split by working on the other. */
function _ceLeftFrac(){
  try{ const v = Number(localStorage.getItem(CE_SPLIT_KEY));
    return (v >= CE_FMIN - 0.001 && v <= CE_FMAX + 0.001) ? v : CE_F0; }
  catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:_ceLeftFrac', _); return CE_F0; }
}
/* One geometry, asked for once — see property 1 above. */
const _ceAvail = grid => grid.clientWidth;
/* Stacked below 1023px, which is this page's own stylesheet number and the same
   one clauseEditorFits asks before offering the page at all. Asked of the WINDOW
   rather than inferred from a width, so the two cannot drift apart. */
function ceStacked(){
  try{ return !!(window.matchMedia && window.matchMedia('(max-width:1023px)').matches); }
  catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceStacked', _); return false; }
}
/* COUNTING IS NOT DRAWING, and here it earns its place twice over: the LIMITS
   are the whole of what the owner asked to be identical, and a browser is the
   only place clientWidth is a number — so the arithmetic answers on its own and
   can be proved without one.

   BOTH STOPS IN BOTH DIRECTIONS. The fraction binds on a wide window and the
   pixel floor on a narrow one, and the pixel pair is applied only where there is
   room for both: on a window too narrow to give each column its minimum, a
   floor would push the other pane past its own. */
function ceSplit(avail, frac){
  const f = Math.max(CE_FMIN, Math.min(CE_FMAX,
    typeof frac === 'number' && isFinite(frac) ? frac : _ceLeftFrac()));
  let left = Math.round(f * avail);
  /* ---- WHICH STOP IT IS AT COMES OUT OF THE SAME CLAMP ----
     Found by dragging it in a real browser: read off the PIXEL floors alone the
     grip stayed grey at the 45% stop, because on a wide window the FRACTION is
     what binds and the pixel floor is nowhere near. So the divider stopped and
     said nothing — which is the one thing the negotiation page's own note says
     a splitter at its limit must not do. Both stops answer here, from the one
     arithmetic, so the mark and the position cannot disagree about where the
     end is. */
  let limit = f <= CE_FMIN ? 'min' : f >= CE_FMAX ? 'max' : null;
  if (avail >= CE_LEFT_MIN + CE_RIGHT_MIN){
    if (left <= CE_LEFT_MIN){ left = CE_LEFT_MIN; limit = 'min'; }
    else if (left >= avail - CE_RIGHT_MIN){ left = avail - CE_RIGHT_MIN; limit = 'max'; }
  }
  return { left, limit };
}
const ceSplitLeft = (avail, frac) => ceSplit(avail, frac).left;
function ceFitSplit(scope){
  const root = (scope && scope.querySelector) ? scope : document;
  const grid = root.querySelector('#clause-editor .ce-grid');
  const rez = grid && grid.querySelector('#ce-resizer');
  if (!grid || !rez) return;
  /* STACKED, or the contract has the page: both are layouts this function does
     not own, and an inline gridTemplateColumns written here would beat the
     rule that makes them — an inline declaration cannot be overridden by a
     stylesheet without !important, which this codebase has paid for twice. */
  /* AND ON THEIR PAGE the rail is pinned under their Redlines column, so the
     grid has one column (28 Sep 2026). */
  const theirs = !!(grid.closest && grid.closest('#clause-editor.is-theirs'));
  if (ceStacked() || theirs){
    grid.style.gridTemplateColumns = '';
    rez.style.left = '';
    rez.removeAttribute('data-rl-at-limit');
    return;
  }
  const avail = _ceAvail(grid);
  if (avail < 160) return;                       /* property 5 */
  let { left, limit } = ceSplit(avail);
  /* AS A TAB, THE DOSSIER PANEL'S OWN WIDTH (owner, 24 Nov 2026: "they change shape when you get to editor"): the side is the
     width the Dossier's panel stands at (igDockWidth, --ce-tab-rail written by ceTabPaint), so pressing Editor moves nothing */
  /* …and moved by the DOSSIER'S OWN DIVIDER (owner, 26 Nov 2026: "Simply copy what has been done in the dossier tab"):
     ceTabSplitWire writes the width (--ce-tab-rail) and, past the mark, how far the side lies over the page
     (--ce-tab-over), as the Dossier's panel slides over its paper */
  if (ceTabbed()){ const pg = document.getElementById('clause-editor'); const dw = pg ? parseInt(pg.style.getPropertyValue('--ce-tab-rail'), 10) : 0;
    const ov = pg ? (parseInt(pg.style.getPropertyValue('--ce-tab-over'), 10) || 0) : 0;
    if (dw >= 300 && avail - dw + ov >= CE_LEFT_MIN){ left = avail - dw + ov; limit = null; } }
  grid.style.gridTemplateColumns = left + 'px minmax(0,1fr)';
  rez.style.left = left + 'px';
  /* AND IT SAYS WHEN IT WILL NOT GO FURTHER. Reaching a limit is legitimate;
     reaching it in silence is not — the handle simply stops following the
     cursor with nothing on screen to say why, and the control reads as broken
     exactly when somebody is pushing hardest at it. */
  if (limit) rez.setAttribute('data-rl-at-limit', limit);
  else rez.removeAttribute('data-rl-at-limit');
}
function ceWireSplit(){
  const grid = document.querySelector('#clause-editor .ce-grid');
  const rez = grid && grid.querySelector('#ce-resizer');
  if (!grid || !rez) return;
  ceFitSplit(document);
  /* BOUND ONCE PER ELEMENT. The page is built and removed whole, so this is
     usually a fresh handle — but a second call within one mount would drag the
     split twice per pointer move, and the flag costs nothing. */
  if (rez.dataset.ceSplitBound) return;
  rez.dataset.ceSplitBound = '1';
  const clamp = f => Math.max(CE_FMIN, Math.min(CE_FMAX, f));
  const save = f => { try{ localStorage.setItem(CE_SPLIT_KEY, String(f)); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:save', _);} };
  let grabDx = 0;
  const pointerFrac = x => {
    const r = grid.getBoundingClientRect();
    const avail = Math.max(1, _ceAvail(grid));    /* property 1 */
    return clamp(((x + grabDx) - r.left) / avail);
  };
  const onMove = e => {
    const x = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
    save(pointerFrac(x));                          /* property 2 */
    ceFitSplit(document);
  };
  const onUp = () => { delete rez.dataset.drag;
    document.body.style.cursor = ''; document.body.style.userSelect = '';
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp); };
  rez.addEventListener('pointerdown', e => { e.preventDefault();
    rez.dataset.drag = '1';
    const hb = rez.getBoundingClientRect();
    grabDx = (hb.left + hb.width / 2) - e.clientX; /* property 3 */
    document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp); });
  /* One step is 2% of the grid — a few pixels, enough to be useful and small
     enough not to jump. It writes the SAME store the drag writes and re-runs the
     SAME layout, so there is no second opinion about where the split is. */
  rez.addEventListener('keydown', e => {
    if (e.key === 'Home' || e.key === 'Enter'){
      e.preventDefault(); save(CE_F0); ceFitSplit(document); return;
    }
    const step = e.key === 'ArrowLeft' ? -0.02 : e.key === 'ArrowRight' ? 0.02 : 0;
    if (!step) return;
    e.preventDefault();
    save(clamp(_ceLeftFrac() + step));
    ceFitSplit(document);
  });
  rez.addEventListener('dblclick', () => { save(CE_F0); ceFitSplit(document); });
  /* Property 4. The layer's own fitter writes this page's BOX from the shell's
     scroller; this writes the grid's TRACKS. Different elements, different
     properties, no loop — and the first tells the second by resizing the grid. */
  if (typeof ResizeObserver === 'function' && !grid._ceObs){
    try{ grid._ceObs = new ResizeObserver(() => ceFitSplit(document));
      grid._ceObs.observe(grid); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWireSplit', _);}
  }
  if (typeof window !== 'undefined' && !window._ceResizeBound){
    window._ceResizeBound = true;
    window.addEventListener('resize', () => ceFitSplit(document));
  }
}

/* ============================================================================
   OPENING AND CLOSING
   ----------------------------------------------------------------------------
   The page is mounted on demand and removed on close: the DOM cost is zero
   when nobody is in it, and there is no half-built page for another renderer
   to walk into. The negotiation page underneath is NOT repainted on the way in
   — the reader's place in the contract is the one thing they were holding on
   to — and the clause panel they came from is still standing behind this, so
   closing lands them exactly where they started.
   ========================================================================== */
/* ---- THE PAGE IS FITTED TO THE CONTENT AREA, MEASURED (owner-asked 25 Aug
   2026 — see the stylesheet's note at #clause-editor) ----
   #content-scroll is the shell's own content box: below the top bar, right of
   whatever the nav currently is. Reading its rect is what makes this right in
   all three nav states without a number typed anywhere, and it is the pattern
   this page already uses for every other geometry (_rlAvail, regFitBandOffset,
   ktFitSplit).
   A BOX OF ZERO IS NOT A BOX — the standing rule. If the scroller has not been
   laid out yet the page keeps inset:0 and the next observation corrects it,
   which is strictly better than pinning it to nothing. */
/* THEIR SEAT'S FIT: the page takes the redline mount's box up to the left
   edge of their Redlines column; the rail (its foot only) is pinned under
   that column, and the column keeps room for it (--pw-edit-foot). */
const CE_THEIRS_GAP = 8;
function ceFitToTheirs(page){
  const host = document.getElementById('pt-nego');
  const side = host && host.querySelector('#rl-side');
  if (!host || !side) return;
  const hr = host.getBoundingClientRect(), sr = side.getBoundingClientRect();
  if (!(hr.width > 0 && hr.height > 0 && sr.width > 0)) return;
  /* THE WALL LINE STAYS IN VIEW: it is their promise that nothing leaves
     before Send, so the page starts under it, level with the column. */
  const wall = host.querySelector('#rl-banner');
  const wr = wall && wall.getBoundingClientRect();
  const top = (wr && wr.height > 0) ? Math.max(hr.top, wr.bottom + CE_THEIRS_GAP) : hr.top;
  page.style.inset = 'auto';
  page.style.left = Math.round(hr.left) + 'px';
  page.style.top = Math.round(top) + 'px';
  page.style.width = Math.max(0, Math.round(sr.left - CE_THEIRS_GAP - hr.left)) + 'px';
  page.style.height = Math.max(0, Math.round(hr.bottom - top)) + 'px';
  const rail = page.querySelector('.ce-rail');
  if (!rail) return;
  rail.style.left = Math.round(sr.left) + 'px';
  rail.style.width = Math.round(sr.width) + 'px';
  rail.style.bottom = Math.max(0, Math.round(window.innerHeight - sr.bottom)) + 'px';
  const h = Math.round(rail.getBoundingClientRect().height);
  if (document.body.style.getPropertyValue('--pw-edit-foot') !== h + 'px')
    document.body.style.setProperty('--pw-edit-foot', h + 'px');
}
function ceObserveTheirs(page){
  if (typeof ResizeObserver === 'undefined') return;
  const host = document.getElementById('pt-nego');
  const rail = page && page.querySelector('.ce-rail');
  try{
    const ro = new ResizeObserver(() => { const pg = document.getElementById('clause-editor'); if (pg && pg.classList.contains('is-theirs')) ceFitToTheirs(pg); });
    if (host) ro.observe(host);
    if (rail) ro.observe(rail);
    page._ceRo = ro;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceObserveTheirs', _);}
  if (!window._ceTheirsResize){ window._ceTheirsResize = true;
    window.addEventListener('resize', () => { const pg = document.getElementById('clause-editor'); if (pg && pg.classList.contains('is-theirs')) ceFitToTheirs(pg); }); }
}
/* THEIR COLUMN IS LIVE BESIDE A DRAFT: a press on any of its buttons while
   the box holds unfiled typing asks the page's own "Leave this clause?" first
   (ceLeaveGuard), and on "Leave and lose it" the draft goes and the press is
   made again. Captured on the document at load, so a column repainted every
   render needs no wiring of its own. */
let _ceTheirPass = false;
if (typeof document !== 'undefined' && !document._ceTheirGuard){
  document._ceTheirGuard = true;
  document.addEventListener('click', ev => {
    if (_ceTheirPass) return;
    const page = document.getElementById('clause-editor');
    if (!page || !page.classList.contains('is-theirs')) return;
    const btn = ev.target && ev.target.closest && ev.target.closest('#pt-nego #rl-side button, #pt-nego #rl-side [role="button"]');
    if (!btn) return;
    cePullText();
    if (!(typeof clauseEditorDirty === 'function' && clauseEditorDirty())) return;
    ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation();
    ceLeaveGuard(() => { ceForgetUnfiled(); _ceTheirPass = true; try{ if (btn.isConnected) btn.click(); } finally { _ceTheirPass = false; } });
  }, true);
}
/* "LEAVE AND LOSE IT" LOSES ONLY WHAT WAS NOT FILED: the draft is seeded
   again off the record (ceSeedDraft), so a change already filed stays and
   the box stops typing. Not ceDiscard, which steps back to the wording as it
   stands. */
function ceForgetUnfiled(){
  if (!clauseEditorOpen()) return;
  ceSeedDraft(_ceLead && _ceLead.id);
  _ceEditing = false;
  const pg = document.getElementById('clause-editor');
  if (pg) pg.classList.remove('ce-typed');
  ceDetachPassage(); ceRenderPaper(); ceRenderFoot(); ceRenderHead(); ceRenderBar(); ceRenderScope();
}
function ceFitToShell(){
  if (typeof document === 'undefined') return;
  const page = document.getElementById('clause-editor');
  if (page && page.classList && page.classList.contains('is-theirs')){ ceFitToTheirs(page); return; }
  const sc = document.getElementById('content-scroll');
  if (!page || !sc || !page.style || !sc.getBoundingClientRect) return;
  const r = sc.getBoundingClientRect();
  if (!(r.width > 0 && r.height > 0)) return;
  page.style.inset = 'auto';
  page.style.left = Math.round(r.left) + 'px';
  page.style.top = Math.round(r.top) + 'px';
  page.style.width = Math.round(r.width) + 'px';
  page.style.height = Math.round(r.height) + 'px';
}
/* OBSERVED, NOT MEASURED ONCE. The rail opens and closes, the window resizes,
   and the float line moves the nav in and out of the page's flow — every one of
   those resizes the scroller and none of them tells this page. Bound ONCE on
   the element (the dataset flag), because rlOpenClauseEditor runs on every
   opening and a second observer per opening is a listener stack. */
function ceObserveShell(){
  if (typeof document === 'undefined' || typeof ResizeObserver === 'undefined') return;
  const sc = document.getElementById('content-scroll');
  if (!sc || !sc.dataset || sc.dataset.ceFitBound) return;
  sc.dataset.ceFitBound = '1';
  try{ new ResizeObserver(() => ceFitToShell()).observe(sc); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceObserveShell', _);}
}

/* ---- WHAT THE DRAFT IS, READ OFF THE RECORD ----
   ONE reading, TWO callers: the door seeds the page with it, and filing re-seeds
   with it, because after a change lands the record has moved and everything on
   this page is a statement about the record. A second copy of these nine lines
   is how the two would come to disagree about what the reader is looking at —
   which step stack, which lead ask, which baseline the marks are drawn against.

   IT SETS NO POSTURE. Whether the reader is typing, which tab the rail is on
   and where they are scrolled are all facts about the SITTING rather than about
   the record, and filing must not disturb any of them. */
function ceSeedDraft(changeId){
  _ceBase = ceStanding();
  _ceHeadBase = ceStandingHeading();
  _ceLead = ceLeadChange(changeId);
  _ceText = ceWordingOf(_ceLead);
  _ceHead = ceHeadingOf(_ceLead);
  _ceSteps = [{ label: _cet('ce_step_stands'), text: _ceBase, head: _ceHeadBase }];
  if (_ceText !== _ceBase || _ceHead !== _ceHeadBase)
    _ceSteps.push({ label: (_ceLead && _ceLead.id) || _cet('ce_proposed'), text: _ceText, head: _ceHead });
  _ceStep = _ceSteps.length - 1;
  _ceOpenText = _ceText;   /* the mark clauseEditorDirty measures against */
  _ceOpenHead = _ceHead;
  _ceSavedAt = (_ceText !== _ceBase || _ceHead !== _ceHeadBase) ? ceNowHm() : null;
}
/* ---- THE LOCK IS KEPT WHILE THE PAGE IS OPEN ----
   A reader can write for twenty minutes without blurring the box, and a lock
   that lapsed under them would let a colleague in and then have the SERVER
   refuse the filing they had been writing all that time. So one interval, at
   well under half the window, so a missed tick can never cost the clause.

   IT COSTS ONE SMALL SAVE A MINUTE while an editor is open, and that is what
   makes the lock visible to anybody but its holder — a lock held in one tab is
   a note to yourself. Started at the door and STOPPED AT THE DOOR OUT, before
   the release, or a page that closed would go on holding a clause it had let
   go of. */
const CE_LOCK_BEAT_MS = 45000;
let _ceLockBeat = null;
function ceLockBeat(stop){
  if (_ceLockBeat){ clearInterval(_ceLockBeat); _ceLockBeat = null; }
  if (stop) return;
  _ceLockBeat = setInterval(() => {
    if (!clauseEditorOpen()){ ceLockBeat(true); return; }
    ceLockKeepNow();
  }, CE_LOCK_BEAT_MS);
}
/* One keep: the beat's tick, and a new clause the moment it is filed. */
function ceLockKeepNow(){
  try{
    if (ceSide() === 'owner' && window.clauseLockKeep && ceLockable() && clauseLockKeep(_ceC, _ceClauseId) && window.clauseLockSave) clauseLockSave(_ceC, { clauseId: _ceClauseId });
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceLockKeepNow', _);}
}

function rlOpenClauseEditor(c, clauseId, opts = {}){
  const refusal = clauseEditorRefusal(c, { ...opts, clauseId: clauseId || null });
  if (refusal){ if (window.toast) toast(refusal, 'err'); return false; }
  const probeC = c, wantNew = !clauseId && !!(opts && opts.newClause);
  const probeId = wantNew ? CE_NEW_ID : String(clauseId || '');
  if (!probeId){ if (window.toast) toast(_cet('ce_no_clause'), 'err'); return false; }
  /* ---- ONE CLAUSE, ONE PAIR OF HANDS ---- (Young asked 10 Sep 2026)
     THE PENCIL IS THE SIGN AND THIS IS THE WALL, which is what makes the lock
     a rule rather than a decoration: the paper's pencil stands down where a
     colleague holds a clause, and FOUR other doors reach this page without
     passing it — the card's Edit, the sparkle on a tracked change, the clause
     panel's Copilot button, and the clause dropdown at the top of this page.
     A rule kept at one of five is not a rule.

     ASKED ON THE PROBE, BEFORE ANY STATE IS SET, so a refusal leaves nothing
     half-open behind it. */
  const heldBy = (!wantNew && window.clauseLockHeldByOther) ? clauseLockHeldByOther(probeC, probeId) : null;
  if (heldBy){
    /* 'warn' RATHER THAN 'err': nothing failed and nothing was refused that
       will not be permitted in a minute — this is somebody else's turn, not a
       mistake of the reader's. */
    if (window.toast) toast(_cet('cl_locked_refuse',
      { who: String((heldBy.by && heldBy.by.name) || '').trim() || _cet('cl_a_colleague') }), 'warn');
    return false;
  }
  /* ---- AN EXPLICIT ASK TO TYPE OUTRANKS THE OPENING POSTURE ----
     Set when the reader clicked INTO another clause's words, which is that
     reader saying "type here" as plainly as a pencil press does. It is
     CONSUMED rather than stored: _ceOpts is what every later ceGoClause
     inherits, so left on it one click into the words would silently make every
     later move to another clause open typing too. */
  const wantTyping = !!(opts && opts.typing === true);
  /* CONSUMED HERE, exactly as the typing ask beside it is: read once into a
     local and cleared, so an open that returns early below cannot leave it
     standing for the next arrival to obey. */
  const placeAt = _cePlaceAt; _cePlaceAt = null;
  _ceC = probeC; _ceClauseId = probeId; _ceOpts = opts || {};
  _ceNew = wantNew ? { afterClauseId: String(opts.newClause.afterClauseId || ''), heading: String(opts.newClause.heading || '') } : null;
  if (wantTyping){ _ceOpts = { ..._ceOpts }; delete _ceOpts.typing; }
  /* "ASK JAMBO MORE" ON A REDLINES ROW (owner, 27 Oct 2026: "it should be taking me to the editor jambo"): the
     card's reading and its question arrive with the press and are CONSUMED, so a walk to the next clause asks nothing */
  const askWhy = (opts && opts.askWhy && opts.askWhy.q) ? opts.askWhy : null;
  if (askWhy){ _ceOpts = { ..._ceOpts }; delete _ceOpts.askWhy; }
  /* "OPEN 8.3" CARRIES JAMBO'S WORDING (owner, 10 Nov 2026): consumed like the ask above, so a later walk carries nothing */
  const carry = (opts && opts.carry && opts.carry.words) ? opts.carry : null;
  if (carry){ _ceOpts = { ..._ceOpts }; delete _ceOpts.carry; }
  /* a change said in this editor's box for another clause: consumed like the two above (ceAsk → ceGoClause) */
  const sayQ = (opts && typeof opts.say === 'string' && opts.say.trim()) ? opts.say : '';
  if (sayQ){ _ceOpts = { ..._ceOpts }; delete _ceOpts.say; }
  try{ _ceRead0 = window.rlReadMode ? rlReadMode() : null; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (1)', _); _ceRead0 = null; }
  _ceAgain = typeof opts.again === 'function' ? opts.again
    : (window.renderRedline ? () => renderRedline() : () => {});
  const cl = ceClause();
  if (!cl){
    _ceC = null; _ceClauseId = null;
    if (window.toast) toast(_cet('ce_clause_gone'), 'err');
    return false;
  }
  /* TAKEN ONCE THE CLAUSE IS REALLY THERE, never at the press: a lock on a
     clause this page then refuses to open would be held by nobody who could
     let it go. It is refreshed on every pull and released at every door out. */
  try{
    /* A LOCK IS BETWEEN COLLEAGUES, and their page has no colleague of ours
       and no session: the lock route would refuse them, and their copy never
       carries our locks (they never travel). So their seat takes none. */
    if (ceSide() === 'owner' && window.clauseLockTake && ceLockable() && clauseLockTake(_ceC, _ceClauseId) && window.clauseLockSave) clauseLockSave(_ceC, { clauseId: _ceClauseId });
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (2)', _);}
  ceLockBeat();
  ceSeedDraft(opts.changeId);
  /* ---- THE PAGE NEVER OPENS IN A STATE THAT HIDES MARKS THAT EXIST ----
     (owner-reported 28 Aug 2026, off a screenshot of this page on Redlined
     with a clause carrying CHG-001 and not one mark on it: "ensure when you
     are in the redlines tab you are able to see the redlines because that is
     the whole purpose of having that tab".)

     WHAT STOOD HERE, and its reasoning is still right for the case it was
     written for: the clause you came in on OPENS TYPEABLE, because this page
     was pressed to change wording and arriving on a read-only contract and
     having to find the pencil first is a step nobody asked for.

     WHAT IT COST is that a typeable box shows the DRAFT — you cannot type into
     a redline — so on a clause that already carries a filed change the reader
     landed on Redlined and the one clause they were looking at was the one
     clause with no marks. The rail beside it showed them perfectly, which is
     what made it read as a fault rather than as a posture.

     SO BOTH DECISIONS STAND, on the one question that separates them: is there
     anything to hide? A clause with nothing on it opens typeable — nothing is
     being kept from anybody and the pencil press is the step nobody asked for.
     A clause whose draft differs from what stands opens SHOWING ITS MARKS, and
     the pencil — on the clause, one press — starts typing.

     It stands down by itself on a reading that refuses editing anyway —
     ceEditableReading is asked at the paint.

     AND AN EXPLICIT ASK STILL WINS (owner-asked 29 Aug 2026). Clicking into a
     clause's words is the reader saying "type here", so it opens typing even
     on a clause carrying marks — nothing is being HIDDEN from somebody who has
     just put their cursor in it. What the rule above still governs is ARRIVAL,
     which is where it was reported. */
  /* ---- AND A PROPOSED DELETION OUTRANKS THE ASK TO TYPE ---- (10 Sep 2026)
     The rule above is "is there anything to hide?", and on a clause the other
     side wants removed there is: the whole of it. The ✦ on a change, the
     paper's pencil and the panel's Copilot button all ask for typing, and all
     three of them are the doors a reader reaches this state through — so an
     ask to type must not be what hides the ask being read. It opens SHOWING
     THE STRIKE-THROUGH, every time.

     AND TYPING IS NOT OFFERED ON IT AT ALL, which is the honest interim answer
     to a question that is the owner's: what SHOULD typing mean on a clause
     under deletion? It is a real act — counter-proposing wording, which the
     funnel already handles by superseding rivals — but "Save to CHG-005" is
     the wrong name for it and would read as editing an ask that proposes
     nothing. Until that is ruled on, every door into the wording asks
     ceUnderDeletion and stands down: the pencil is not drawn, Apply refuses in
     words, and a card carries no Apply. */
  _ceEditing = !ceUnderDeletion()
    && (wantTyping || (_ceText === _ceBase && _ceHead === _ceHeadBase));
  _ceThread = []; _ceBusy = false; _ceSel = null; _ceWhole = false; _ceSay = null;
  /* COUNTER ON A NUMBER (round 5 of the first-timer rounds): Jambo's first line says the two
     figures, read off the stored wording (rlPlainFigureOf); the reader types the offer — no wording proposed */
  if (opts && opts.fact) _ceThread.push({ who: 'ai', text: String(opts.fact), read: [] });
  /* the card's own reading is Jambo's first line here, so the question and its answer stand on what the card said */
  if (askWhy && askWhy.said) _ceThread.push({ who: 'ai', text: String(askWhy.said), read: [] });
  _ceRiskCard = null;
  _cePts = null;
  _ceScan = null;
  _ceSpellList = []; _ceSpellFor = null;
  /* ---- THE RAIL OPENS ON THE FINDING IT IS ALREADY HOLDING ----
     (owner-approved 13 Sep 2026, group 1 of the build plan.)

     It opened on an empty greeting box even where its OWN Playbook tab, two
     inches away, already listed this clause's standards with a verb on each.
     The reader had to know to press a tab to be shown a finding the page had
     in its hand.

     THIS IS A DEFAULT AND NOTHING ELSE. No new reading, no second telling of
     the playbook (Prepare redlines files one redline per gap across the whole
     contract, and this tab states the position per clause — a third statement
     is the duplication this codebase pays most for), and NO SPEND: the groups
     are read off the review already on the record.

     SCOPED TO `here`, NEVER `missing`. `here` is this clause's own located
     findings; `missing` is a standard found nowhere in the document, which is
     true of every clause at once — opening the tab on that would open it on
     every clause of a contract that is short one standard, which is not "this
     clause has findings".

     AN EXPLICIT ASK WINS EITHER WAY: a caller naming a tab gets that tab, so
     the four doors that open this page can still say where to land.

     ORDER MATTERS: the reset above has to run first, or the groups are read
     through the PREVIOUS sitting's scan. */
  /* THE PENCIL KEEPS SUGGESTIONS (Young, 13 Sep 2026, with the page on
     screen: "when i click on the pencil, it takes me to the playbook scan
     page when i should remain in the suggestions"). This reverses the
     auto-open above the same day it shipped: the rail opens on the greeting
     unless a caller NAMES the Playbook tab. ceClauseFindings stays as a
     reading with no caller here; the Playbook tab's own count still shows
     the findings without moving anybody onto it. */
  _ceTab = ceNoAi() ? 'ladder' : (opts.tab === 'risks' && ceRisksOn()) ? 'risks' : opts.tab === 'ladder' ? 'ladder' : 'chat';

  ceEnsureStyle();
  /* ---- THE PAPER'S OWN SHEET, ASKED FOR RATHER THAN ASSUMED ----
     The middle of this page is redlineDocHtml's output and its rules live in
     the negotiation page's two stylesheets, scoped to .redline-page. Both are
     injected into <head> and both are idempotent, so asking here costs nothing
     on the ordinary route (this page is reached from the negotiation page,
     which has already injected them) and is what stops a stage that mounts
     this page alone drawing a contract with no rules on it. */
  try{ if (window.negoEnsureStyle) negoEnsureStyle(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (3)', _);}
  try{ if (window.redlineLayoutCss) redlineLayoutCss(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (4)', _);}
  const old = document.getElementById('clause-editor');
  if (old) old.remove();
  const holder = document.createElement('div');
  holder.innerHTML = clauseEditorHtml();
  const page = holder.firstElementChild;
  document.body.appendChild(page);
  document.body.classList.add('ce-open');
  /* THE EDITOR AS A TAB (owner, 24 Nov 2026, as drawn): on our seat in the new look the page wears the Dossier's tabs */
  try{ if (ceTabOn()) page.classList.add('is-tabbed'); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (5)', _);}
  /* Copilot is on this page: the moved Copilot window steps aside (ai.js) */
  try{ if (window.aiSideSync) aiSideSync(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (6)', _);}
  /* ---- THEIR SEAT: THE EDITING PAGE BESIDE THEIR OWN REDLINES COLUMN
     (Young ruled 28 Sep 2026: "the redline page should look exactly like it
     does today but the side panel should still reflect the image attached")
     ---- On the counterparty's link the page covers the contract area only;
     their LIVE Redlines column — the same element, with every row's buttons
     wired as on the landing page — stays beside it, and this page's rail keeps
     only its foot (the spelling list, Discard changes, Save) pinned under that
     column. Their header stands down while it is open (`pw-editing`). */
  const theirs = ceSide() === 'counterparty' && !!document.querySelector('#pt-nego #rl-side');
  page.classList.toggle('is-theirs', theirs);
  /* from a Redlines row: the editor as drawn (round 9's gaps, second pass) */
  page.classList.toggle('ce-rowmode', ceRowMode());
  page.classList.toggle('ce-trailed', ceTrailOn());
  document.body.classList.toggle('pw-editing', theirs);
  /* THE SHELL BAR'S THREE PANEL DOORS ARE DEAD WHILE THIS PAGE COVERS THE
     WINDOW — Chat, the bell and Activity all open the same drawer, which sits
     at z-index 46 against this page's 54, so every one of those presses would
     put a panel up behind it. Painted here rather than on a view change,
     because opening this page is not one.

     WIDENED 1 Sep 2026 (owner-asked) from the Chat door alone to all three:
     panelSuppressed answers for this page now, and paintShellDoors is the one
     call that re-asks it — including applyPanelLayout, so a drawer that was
     already open goes away rather than sitting behind the page.

     BEFORE THE PAGE TAKES FOCUS, deliberately: releasing an open drawer's
     focus trap hands the caret back to whatever opened it, and the landing
     below has to be the last word on where the reader ends up. */
  try{ if (window.paintShellDoors) paintShellDoors(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (7)', _);}
  ceWirePage(page);
  ceFitToShell(); ceObserveShell();
  if (theirs) ceObserveTheirs(page);
  /* AFTER ceFitToShell, so the first split is measured against the box this
     page actually occupies rather than against one still at its CSS size. */
  ceWireSplit();
  /* The greeting goes in BEFORE the first paint rather than after it — drawing
     an empty lane and then filling it is two paints for one arrival. */
  _ceThread.push({ who: 'ai', greeting: true });
  /* from a Redlines row, our standard for this clause is the first card */
  /* the rail as it was before, from a row too (owner, 20 Oct 2026): no
     standard's card pushed at the open (ceRowStdCard kept, not called) —
     the ladder card and the chips say it */
  /* ---- THEIR ROUND CAME BACK: COPILOT'S PREPARED COUNTER LEADS THE RAIL
     (27 Sep 2026) ---- Where Counter was pressed on an ask of theirs that
     Copilot answered with a counter when their round arrived, that wording is
     the first card — worked out already, nothing spent — and its Apply is the
     one thing that moves words into the box. Filing is still this page's own
     Save, through negoEditClause. */
  /* ---- WHAT WORKED BEFORE (Discover stage 7, owner 25 Oct 2026) ---- On one of THEIR asks: the wording
     last agreed on the same topic — with this party (one round is enough), else across the book (from three) —
     as a card, nothing spent; its Apply only puts the words in the box, and Save files them through the funnel. */
  try{
    const mch = (opts && opts.changeId && window.negoChangeById) ? negoChangeById(_ceC, opts.changeId) : null;
    const M = (mch && typeof window.precedentMemoryOf === 'function') ? precedentMemoryOf(_ceC, mch) : null;
    if (M && M.wording && M.wording.text){
      const W = M.wording;
      const when = W.at ? String(W.at).slice(0, 10) : '';
      /* worked out from the record, not written by a model: no "check before sending" foot (the ladder card's rule) */
      _ceThread.push({ who: 'ai', memory: true, text: '', read: [],
        cards: [{ name: _cet('ce_mem_h'), chip: _cet(M.withThem ? 'ce_mem_chip_them' : 'ce_mem_chip_book'), chipTone: 'std',
          line: _cet('ce_mem_line', { who: W.counterparty || '', ref: W.ref || '', when }), rests: M.line || '', text: W.text, passage: null }] });
    }
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (8)', _); /* no memory: nothing drawn, nothing said */ }
  try{
    const ch = (opts && opts.changeId && window.negoChangeById) ? negoChangeById(_ceC, opts.changeId) : null;
    const prep = (ch && ch.authorSide === 'counterparty' && ch.status === 'pending' && window.roundPrepOf) ? roundPrepOf(_ceC, ch) : null;
    _cePrep = null;
    if (prep && prep.verdict === 'counter' && prep.wording){
      /* ONE "Rests on:" — the card's own line says it (ce_rests_on); the
         standard's name is all it is handed. */
      _ceThread.push({ who: 'ai', ai: true, text: String(prep.why || ''), read: [],
        cards: [{ name: _cet('ce_prep_counter'), chip: _cet('ce_chip_copilot'), chipTone: 'wait', line: '',
          rests: String(prep.standard || ''), text: prep.wording, passage: null, prepared: true }] });
      _cePrep = { wording: String(prep.wording), before: null, inBox: false, note: String(prep.why || '').trim(), sentBack: !!prep.sentBack };
    }
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (9)', _);}
  ceRenderAll();
  /* AN ANSWER THE READER ASKED COPILOT FOR ARRIVES IN THE BOX (owner, 8 Oct
     2026: "the copilot should then apply the change to the paper"): the one
     the Negotiate paper drew dashed and whose Counter glowed
     (rlPaintCopilotAnswers — `sentBack` answers only). An answer Copilot
     prepared on its own keeps its Apply. Save still files; nothing is sent. */
  if (_cePrep && _cePrep.sentBack) cePrepPut({ quiet: true });
  /* A RISK OPENED HERE (work order Part 8): Copilot's wording goes into the
     box on arrival — one call, said in the Risks tab. */
  if (opts && opts.risk && window.riskEditorArrive){ try{ riskEditorArrive(_ceC, opts.risk); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (10)', _);} }
  /* The paper's Ask Copilot names the words it was pressed on; they go to
     the rail once the page is drawn. */
  /* THE NEGOTIATE PAGE'S HIGHLIGHT IS THE THIRD PICK DOOR (12 Sep 2026): its
     menu picks on mousedown and opens this page with the words in hand; the
     mouse-up then lands on THIS paper before the deferred attach below has
     run. Stamped at the open, so that mouse-up ends the press that opened
     the page rather than clearing what the attach is about to hold. */
  if (opts && opts.passage){ ceStampPick(); setTimeout(() => { try { ceAttachWords(opts.passage, opts.passageMode); } catch (e){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (11)', e);} }, 0); }
  /* the row's question is asked here, as a question: explained, never rewritten (one Jambo call, as its title says) */
  if (askWhy) setTimeout(() => { try { if (clauseEditorOpen()) Promise.resolve(ceAsk(askWhy.q, { asking: true })).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (12)', err)); } catch (e){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (13)', e);} }, 0);
  if (carry) setTimeout(() => { try { if (clauseEditorOpen()) ceOfferCarried(carry); } catch (e){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (14)', e);} }, 0);
  if (sayQ) setTimeout(() => { try { if (clauseEditorOpen()) ceSayRun(sayQ); } catch (e){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (15)', e);} }, 0);
  /* THE CLAUSE YOU CAME IN ON IS WHAT THIS PAGE IS ABOUT, and on a long
     contract it can be twenty clauses down. Bringing it into view is the whole
     difference between arriving at the clause and arriving at the contract. */
  ceScrollToClause(placeAt);
  /* the bar's third crumb names this clause (second pass, 21 Sep 2026) */
  try{ if (window.shellCrumbLayer) shellCrumbLayer(i18t(ceIsNew() ? 'ce_crumb_new' : 'ce_crumb_edit', { clause: ceClauseLabel(ceClause()) || _ceClauseId })); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (16)', _);}
  /* AN ASK TO TYPE THAT THE CLAUSE REFUSES IS SAID, NOT SWALLOWED (13 Sep
     2026): a click into a clause the other side wants removed arrives here
     with typing asked for, opens showing the strike-through, and says why. */
  if (wantTyping && !_ceEditing){ const why = ceTypingRefusal(); if (why) ceSay(why); }
  /* WHERE A KEYBOARD READER LANDS. It used to be the way out — the first
     control on a page that had a header. With the header gone the way out is
     the LAST thing on the strip, and landing on it means tabbing backwards
     through every writing tool to reach the contract. The paper is what this
     page is for, so that is where arrival puts them. */
  const land = page.querySelector('#ce-doc');
  if (land && land.focus){
    try{ land.setAttribute('tabindex', '-1'); land.focus({ preventScroll: true }); }
    catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (17)', _); try{ land.focus(); }catch(_e){ globalThis.hatiQuiet?.('views/clauseeditor:rlOpenClauseEditor (18)', _e);} }
  }
  return true;
}

function rlCloseClauseEditor(opts = {}){
  try{ if (window.shellCrumbLayer) shellCrumbLayer(null); }catch(_){}
  /* LETTING GO IS THE FIRST THING THE CLOSE DOES, and only ever our own lock —
     clauseLockRelease refuses somebody else's, which is what stops a browser
     that lost a race taking a clause off the colleague who won it. Before the
     state is cleared, because the release needs to know which clause. */
  ceLockBeat(true);
  try{
    if (ceSide() === 'owner' && window.clauseLockRelease && ceLockable() && clauseLockRelease(_ceC, _ceClauseId) && window.clauseLockSave) clauseLockSave(_ceC, { clauseId: _ceClauseId, release: true });
  }catch(_){}
  try{ if (window.selectMenuClose) selectMenuClose(); }catch(_){}   // the list lives on body: it leaves with the page (6 Oct 2026)
  const page = document.getElementById('clause-editor');
  if (page){ try{ if (page._ceRo) page._ceRo.disconnect(); }catch(_){} page.remove(); }
  try{ if (window.spellUnderlineClear) spellUnderlineClear(); }catch(_){}
  document.body.classList.remove('ce-open');
  document.body.classList.remove('pw-editing');
  try{ document.body.style.removeProperty('--pw-edit-foot'); }catch(_){}
  const again = _ceAgain;
  let readMoved = false;
  try{ readMoved = _ceRead0 != null && window.rlReadMode && rlReadMode() !== _ceRead0; }catch(_){}
  _ceRead0 = null;
  _ceC = null; _ceClauseId = null; _ceOpts = null; _ceAgain = null; _ceNew = null;
  _ceThread = []; _ceSteps = []; _ceStep = 0; _ceSel = null; _ceLead = null; _ceWhole = false; _ceSay = null;
  _ceRiskCard = null;
  _cePts = null; cePointsUnpaint();
  _cePrep = null;
  _ceSpellList = []; _ceSpellFor = null;
  _ceRendering = false;
  /* the page is gone: a moved Copilot window that stepped aside comes back (ai.js) */
  try{ if (window.aiSideSync) aiSideSync(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlCloseClauseEditor (8)', _);}
  _ceOpenText = '';
  _ceBusy = false;
  clearTimeout(_ceSayTimer);
  /* A repaint only where something actually moved. Closing without filing must
     leave the page underneath exactly as it was, scroll position included. */
  if ((opts.repaint || readMoved) && typeof again === 'function'){ try{ again(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlCloseClauseEditor (9)', _);} }
  /* And the shell bar's three panel doors come back, with the drawer the reader
     had open. AFTER the state is cleared, not before: clauseEditorOpen reads
     _ceClauseId, and panelSuppressed reads clauseEditorOpen, so a paint taken
     beside page.remove() still answers "the editor is open" and leaves all
     three dead for the rest of the sitting. Both halves together, and both in
     the right order. */
  try{ if (window.paintShellDoors) paintShellDoors(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:rlCloseClauseEditor (10)', _);}
}
function ceNowHm(){
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

/* ============================================================================
   THE RENDERERS
   ----------------------------------------------------------------------------
   Each paints its own region and nothing else. There is no full-page repaint
   after the first: this page holds a half-typed question in the rail and a
   half-typed reason on the left, and a rebuild would throw both away.
   ========================================================================== */
const _ceQ = sel => { const p = document.getElementById('clause-editor'); return p ? p.querySelector(sel) : null; };

function ceRenderAll(){
  ceRenderBar();
  ceRenderHead(); ceRenderPaper(); ceRenderFoot(); ceRenderTabs(); ceRenderLane();
  ceRenderScope(); ceRenderChips();
  ceTabPaint();
}

/* ---- THE HEAD DRAWS NOTHING BUT THE TOOLBAR ----
   Kept as a function rather than deleted: it is called from ceRenderAll and
   from ceApply/ceUndo/ceRedo, and a page that stops calling it is a page where
   the next thing added to the head silently never paints. What it USED to draw
   — the crumb, the clause name, the status chip, the clause dropdown, the way
   out and the four facts — went on 28 Aug 2026 when the owner ruled work mode
   should open straight into the contract, as the approved prototype draws it.

   ceClauseLabel, ceDeviationCount and _ceLead all still have other readers; the
   only thing that left is this drawing of them. */
function ceRenderHead(){
  if (!clauseEditorOpen()) return;
  ceRenderBar();
}
/* ---- WHICH ASK THIS EDITOR IS SPEAKING FOR ----
   (owner-asked 26 Aug 2026, off a drawn render: "the name of number of the edit
   plus the something of my own are taking up space from the contract. They
   would maybe go on the far right ... and give space back to the contract.")

   These chips had a full-width strip of their own directly above the paper —
   MEASURED at 40px with its rule, on a page whose middle is meant to be the
   contract. They sit at the right of the readings row now, in space that was
   already empty: measured at a 1500px window, that row had 580px spare and the
   chips need 372.

   THREE THINGS WENT WITH THE STRIP AND NONE OF THEM IS LOST:

     - "On this clause" — the page is about ONE clause and its name is two rows
       above, in the crumb and in the dropdown under it;
     - "Nothing has been proposed on this clause yet" — the crumb already says
       "Nothing on the table" and the fact row says it twice more, under
       Proposed by and Whose move. It was the same fact printed a fourth time;
     - "+ Something of my own" — OWNER-RULED, removed outright. It set this
       editor to speak for no particular ask, so the box opened on the clause as
       it stands rather than on the pending draft. DISCARD DOES EXACTLY THAT in
       one press, and was checked before the chip was deleted; filing is
       unaffected either way, because the funnel folds by side and round rather
       than by which chip is lit. `ce_something_of_my_own`, `ce_on_this_clause`,
       `ce_nothing_proposed_yet` and `.ce-chip-new` are STALE — flag any mention.

   DRAWN NOWHERE when nothing is on the clause, which is what keeps the row the
   height it has always been on the commonest screen of all. */
/* ---- AND THEY ARE GONE (owner-asked 1 Sep 2026: "delete ever having the CHG
   pills on the screen") ----
   Everything above is the record of where they lived and why, kept because the
   reasoning is the useful part. DELETED RATHER THAN STUBBED, following Quarter,
   List and Obligations on the calendar: this was never exported, so there is no
   door a third caller could bring it back through.

   WHAT GOES WITH THEM, said out loud rather than absorbed: on a clause carrying
   several asks you can no longer switch, from inside this page, which one the
   editor is speaking for. Nothing is unreachable — the page is OPENED from a
   change (the card's Edit, the ✦ on a tracked change, the paper's pencil), so
   the reader arrives on the one they meant, and answering a different ask is
   the same journey they already took to get here. `_ceLead` is untouched: it is
   still set at the door and is still what the foot's "Save to CHG-006" names.
   `.ce-chip` and `data-ce-focus` are STALE — flag any mention. */

/* ---- MOVING TO ANOTHER CLAUSE IS ONE ACT, NOT TWO ----
   The crumb's dropdown and the pencil on another clause both mean "work on
   that one instead", and both go through here — a second copy is how the two
   come to disagree about what an unfinished draft costs. Reopening is what
   resets the whole page: the wording, the step stack, the Copilot thread and
   the change this editor is speaking for. */
/* ---- ONE GUARD, EVERY DOOR OUT OF ONE DRAFT (owner-asked 3 Sep 2026) ----
   *"Close them"*, of the two doors that did not ask. Every way out of this page
   warned before throwing away wording the record had never seen EXCEPT two —
   the "Leave work mode" button and Escape — which called the close directly. So
   one draft had doors answering differently, which is the drift this file opens
   by warning about, and the two that stayed silent are the two a reader reaches
   for when they mean to stop.

   IT IS THE PRODUCT'S OWN GUARD, LIFTED RATHER THAN COPIED. The dirty reading,
   the words and the two buttons were written out inside ceGoClause; a third and
   fourth copy is how they come to disagree about what an unfiled draft costs.
   ceLeaveGuard is that ask, said once, and the doors hand it what to do next.

   AND IT SITS AT THE DOORS, NEVER INSIDE rlCloseClauseEditor. That function is
   also called by this page's own move-to-another-clause and by the shell's
   viewLayersClosed, and BOTH have already asked by the time they reach it — a
   guard written inside the close would ask twice on exactly the two paths that
   were already right.

   NOT DIRTY, NO QUESTION: a reader who has typed nothing, or who has filed what
   they typed, is asked nothing at all, which is every ordinary close. */
function ceLeaveGuard(go){
  /* ---- READ THE BOX BEFORE ASKING WHETHER THERE IS ANYTHING IN IT ----
     _ceText only follows the box on BLUR, so a reader who is still typing when
     they reach for a door has a draft the guard cannot see. Pressing a BUTTON
     blurs the box on the way and would have got away with it; Escape does not
     blur anything at all, so without this the door I have just closed would
     open again silently on exactly the gesture it was closed for. And the
     pencil on ANOTHER clause reaches ceGoClause without pulling either.

     ONE PULL, IN THE GUARD, so a fourth door cannot forget it — and it is what
     every other door on this page already does before it acts (the pencil, the
     foot's File, the writing bar). Free where nothing is typeable: cePullText
     returns on its own first line. */
  cePullText();
  const dirty = (typeof clauseEditorDirty === 'function') && clauseEditorDirty();
  if (!dirty || typeof window === 'undefined' || !window.confirmDialog){ go(); return; }
  const ask = clauseEditorLeaveAsk();
  confirmDialog({ title: ask.title, message: ask.message,
    confirmLabel: _cet('ce_leave_go'), cancelLabel: _cet('na_leave_stay'), danger: true, leave: true })
    .then(ok => { if (ok) go(); }).catch((err) => { globalThis.hatiQuiet?.('views/clauseeditor:ceLeaveGuard', err);});
}
/* ---- MOVING TO ANOTHER CLAUSE ASKS BEFORE IT THROWS A DRAFT AWAY ----
   The draft lives in memory until it is filed, so moving off the clause loses
   it — and there are three doors onto this act (the crumb's dropdown, another
   clause's pencil, and a press in another clause's words). The third made the
   gesture CHEAP, and a cheap gesture that silently destroys typing is a worse
   bug than the one it was built to fix.

   IT IS THE PRODUCT'S OWN GUARD, not a second one: clauseEditorDirty is the
   same predicate viewLayersClosed asks when the reader leaves the page
   entirely, and the words are that dialog's own — "Leave this clause?", which
   is what this act does whether or not the page goes with it. Two doors out of
   one draft answering differently is the drift this file keeps warning about.

   NOT DIRTY, NO QUESTION: a reader who has typed nothing is not asked
   anything, which is every ordinary move. */
/* ---- THE CLAUSE YOU ASKED FOR STAYS WHERE IT IS (owner-reported 1 Sep 2026)
   ----
   *"when I click on the pencil the clause being edited should stay where it is
   as opposed to being pushed all the way to the top of the page ... I should
   always make the decision to scroll and not be moved without my choosing to do
   so."*

   MEASURED, and it is one line: moving between clauses CLOSES AND REOPENS this
   page, and arrival ends by placing the clause 24px below the top of the pane.
   That placement is right for a page that did not exist a frame ago — there is
   no position of the reader's to keep — and wrong every time it runs on a move
   INSIDE the page, where there very much is one.

   THE ANCHOR IS THE TARGET CLAUSE'S OWN TOP, not the scroller's number, and
   that is not a refinement: the clause being LEFT stops being typed in, so its
   marks come back and it grows; the clause being ENTERED starts being typed in,
   so its marks go and it shrinks. Everything below the first one therefore
   moves, and a remembered offset would land the reader somewhere else.
   Re-measuring the target after the render is the only reading that survives
   both.

   AND ONLY WHERE IT IS ON SCREEN TO BEGIN WITH. A jump from the clause list to
   something twenty clauses away has no place to keep — the reader is asking to
   be taken somewhere — so that falls through to the arrival placement, which is
   what it has always done. */
function ceGoClause(clauseId, extra){
  if (!clauseEditorOpen() || !clauseId || clauseId === _ceClauseId) return;
  /* A CLAUSE A COLLEAGUE HOLDS IS REFUSED HERE, WHERE YOU ARE (13 Nov 2026, the editor's audit): the move closes
     this page and opens it again on the other clause, and the door refuses a held clause AFTER the close, so a
     press in a colleague's clause put the reader out of the editor altogether. Asked first, as ceRowGo does. */
  const held = (ceSide() === 'owner' && window.clauseLockHeldByOther && _ceC) ? clauseLockHeldByOther(_ceC, clauseId) : null;
  if (held){
    const why = _cet('cl_locked_refuse', { who: String((held.by && held.by.name) || '').trim() || _cet('cl_a_colleague') });
    ceSay(why); if (window.toast) toast(why, 'warn');
    return;
  }
  ceLeaveGuard(() => {
    const c = _ceC, opts = _ceOpts;
    _cePlaceAt = ceClauseTopNow(clauseId);
    rlCloseClauseEditor();
    rlOpenClauseEditor(c, clauseId, extra ? { ...opts, ...extra } : opts);
  });
}
/* ---- THE WARNING SAYS WHICH CLAUSE AND WHAT IS AT RISK (owner-reported
   1 Sep 2026) ----
   *"The attached alert does not give you an indication of which clause or which
   wordings are in question and I therefore cannot track back to where i left
   off."*

   IT NAMED NEITHER. "Leave this clause?" over "the wording you have written
   here has not been filed" is true of every clause in the contract, and it is
   raised from a full-window page that carries no header — so at the moment the
   reader most needs to know where they are, nothing on screen says.

   ONE READING, TWO RAISERS. This page raises the guard when you move between
   clauses; the shell raises the same guard when you leave the page altogether
   (viewLayersClosed). A sentence written out at each would be two answers to
   one question, so it is written here — where the clause and the draft are —
   and the shell asks for it.

   THE CLAUSE IS NAMED BY clauseLabel, the product's own answer to "which clause
   is this", which the change cards and the Chat rows already print. It falls
   back to a snippet of the clause's own wording where there is no number and no
   heading, so it always says something.

   AND THE SNIPPET IS THE DRAFT ITSELF, read through richToText — the one text
   projection this codebase has — bounded, because a confirm dialog is one
   paragraph and a clause is not. It is there to be RECOGNISED rather than read:
   what the reader needs is to know which piece of work they are about to lose.

   THE FALLBACK IS ALWAYS THE OLD SENTENCE, never nothing: a guard that says
   less because a lookup failed is worse than the guard that prompted this. */
function ceLeaveWords(){
  const flat = h => (window.richToText ? richToText(h || '') : '').replace(/\s+/g, ' ').trim();
  const now = flat(_ceText), was = flat(_ceOpenText);
  if (!now || !was || now === was) return now;
  let i = 0;
  const n = Math.min(now.length, was.length);
  while (i < n && now[i] === was[i]) i++;
  /* back to the start of the word the two part in; where the draft only loses its tail, its last words */
  while (i > 0 && /\S/.test(now[i - 1] || '')) i--;
  if (i >= now.length) i = Math.max(0, now.lastIndexOf(' ', Math.max(0, now.length - CE_LEAVE_SNIP)) + 1);
  return (i > 0 ? '\u2026' : '') + now.slice(i);
}
function clauseEditorLeaveAsk(){
  const tail = _cet('ce_leave_body');
  const bits = [];
  try{
    const cl = ceClause();
    const name = ceClauseLabel(cl);
    if (name) bits.push(_cet('ce_leave_on', { clause: name }));
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:clauseEditorLeaveAsk (1)', _);}
  try{
    /* THE WORDS QUOTED ARE THE ONES AT RISK (13 Nov 2026): the quote used to open on the clause's first words
       whatever was typed, so a change made in its fourth paragraph was warned about with a sentence that stands
       in the contract untouched. It opens where the draft first parts from what the page opened with. */
    const raw = ceLeaveWords();
    if (raw.length > 3){
      const cut = raw.length > CE_LEAVE_SNIP ? raw.slice(0, CE_LEAVE_SNIP - 1).trim() + '\u2026' : raw;
      /* The sentence closes the quote with its own full stop, so the draft's
         own is taken off first — "…by notice.”." (26 Sep 2026, the overnight
         clean-up). */
      bits.push(_cet('ce_leave_lost', { words: cut.replace(/[.!?]+$/, '') }));
    }
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:clauseEditorLeaveAsk (2)', _);}
  bits.push(tail);
  return { title: _cet('ce_leave_title'), message: bits.join(' ') };
}
/* Bring the clause this page is about into the reader's view. Deferred a frame
   for the same reason the caret is: the paper it scrolls inside is written by
   the paint that is still running. */
/* ---- LANDING ON THE CLAUSE IS NOT A JOURNEY TO IT (owner-reported 31 Aug 2026)
   ---- *"The contracts still jumps around when you are trying to make edits.
   The contracts should stay firm where it is unless you are scrolling."*

   MEASURED, and it is the whole report: this wrote host.scrollTop BARE, and
   #ce-doc is a `.nego-scroll` carrying scroll-behavior:smooth — so opening a
   clause was a 28-frame ANIMATED GLIDE from the top of the contract down to it,
   0 → 728 on an ordinary agreement. The reader presses the pencil to edit one
   clause and watches half the contract fly past first.

   THE SAME CLASS AS THE 31 Aug FIX, ONE FUNCTION ALONG: a position change drawn
   as a journey. What was fixed then was putting the reader BACK where they were;
   this is putting them AT the clause they asked for, and neither is a trip.

   BOTH CALLERS LAND RATHER THAN TRAVEL, deliberately:
     · ARRIVING — the page is a full-window layer that did not exist a frame
       ago, so there is no position the reader was looking at to travel FROM.
       Animating from the top animates from a state that existed for one frame.
     · MOVING TO ANOTHER CLAUSE — ceGoClause re-seeds the draft and re-renders
       the paper first, so the glide would be an animation between two unrelated
       documents rather than a journey across one.

   WHAT KEEPS ITS JOURNEY, and this is why the stylesheet rule is not touched:
   the reader's own scrolling, and the negotiation page's rlLinkFocus, where
   pressing a change card really is a trip to its clause across a document that
   has not moved. */
function ceScrollToClause(placeAt){
  const go = () => {
    const host = _ceQ('#ce-doc');
    const box = _ceQ('#ce-clausebody');
    if (!host || !box) return;
    try{
      const sec = box.closest ? box.closest('.rl-clause') : null;
      const target = sec || box;
      const hb = host.getBoundingClientRect(), tb = target.getBoundingClientRect();
      /* THE READER'S OWN PLACE WINS WHERE THERE IS ONE — see ceGoClause. The
         24px is the ARRIVAL placement and is reached only on a first opening,
         or on a move to a clause that was not on screen to keep a place on. */
      const want = (placeAt == null) ? 24 : placeAt;
      /* Through the ONE thing on this page that moves the paper, so there is a
         single answer to "does the contract animate" rather than one per
         caller. */
      ceRestoreScroll(host, Math.max(0, host.scrollTop + (tb.top - hb.top) - want));
    }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:go', _);}
    /* ---- AND ONLY NOW DOES THE CARET GO WHERE THE PRESS WENT (15 Sep 2026)
       ---- A press in ANOTHER clause closes this page and re-opens it on that
       clause, so there is no call site on that journey that could put the
       caret in the box — which is what made it cost a second press.

       IT HAS TO BE HERE, AFTER THE LANDING, and that was measured rather than
       reasoned: hung off the paint instead, the point resolved against a page
       that had not finished scrolling yet and the caret went to the top of the
       clause — pressed at (485, 299) and landed at (125, 289). The scroll is
       the last thing that moves the words under the reader's finger, so it is
       the first moment the pixel they pressed means anything.

       The point is consumed once and expires, so an arrival nobody clicked
       into — the pencil, the clause list, the door from the negotiate page —
       finds nothing here and behaves exactly as it always did. */
    if (_ceClickPt) ceFocusTyping();
  };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(go); else go();
}
/* Where this clause's top sits inside the pane RIGHT NOW, or null where it is
   not drawn or not on screen. NULL IS THE HONEST ANSWER rather than a number: a
   clause above the fold or below it has no place to keep, and pretending it
   does would scroll the reader somewhere they had never been. */
function ceClauseTopNow(clauseId){
  try{
    const host = _ceQ('#ce-doc');
    if (!host || !clauseId) return null;
    const q = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(clauseId) : clauseId;
    const sec = host.querySelector('[data-clause="' + q + '"]');
    if (!sec) return null;
    const hb = host.getBoundingClientRect(), tb = sec.getBoundingClientRect();
    const top = tb.top - hb.top;
    return (top >= 0 && top <= hb.height) ? top : null;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceClauseTopNow', _); return null; }
}
/* The caret goes where the reader just asked to type. Deferred a frame because
   the box it belongs to is written by the paint that is still running.

   ---- AND WHERE THEY PUT IT, WHERE THAT CAN BE KNOWN (owner-asked 29 Aug
   2026: "Let me just edit like I am in google docs").

   `point` is the screen position of the press that started the typing. The
   node under it is gone by now — turning typing on repaints the paper — so the
   point is re-asked of the NEW layout rather than remembered as an offset into
   the old one, which is what makes it survive a clause that draws marks when
   it is not being typed in and plain wording when it is.

   IT DEGRADES TO THE START OF THE BOX AND NEVER TO NOTHING: an older browser
   with neither reader, a point that lands outside the box because the wording
   reflowed, or a throw of any kind, all end with the box focused. A caret in
   roughly the right place is the ask; a caret nowhere is a dead press. */
/* ---- ONE CLICK, AND THE CARET LANDS WHERE YOU PRESSED (Young ruled
   15 Sep 2026) ----
   *"I also do not want to click twice on any word or any location before I
   start doing anything ... Just put your cursor wherever you want once and
   start typing."*

   IT REALLY WAS TWO PRESSES, and for two different reasons depending on which
   clause you were in. On the clause already open, the first press turned
   typing on, repainted the clause and focused the BOX - which parks the caret
   at whichever end the browser picks, never where the finger went - so the
   second press was the one that placed it. On any other clause the page closed
   and re-opened on that clause and NOTHING took focus at all, so the first
   press only got you there.

   THE POINT IS WHAT IS REMEMBERED, NOT AN OFFSET. A character offset would
   have to be measured against the wording before the repaint and re-found
   after it, through a paint that wraps runs in ins and del and re-flows the
   marks - three readings of one clause, any of which can disagree. The screen
   point cannot disagree with itself: the browser is asked, after the paint,
   which character is under that pixel. It is only trustworthy because of the
   OTHER half of the same ruling - nothing on the page may move when a cursor
   enters a clause - so the pixel the reader pressed still has the same word
   under it afterwards. The two halves hold each other up.

   IT IS CONSUMED ONCE AND IT EXPIRES. The paper repaints on a timer while you
   type (the marks), and a point that outlived its press would haul the caret
   back to where the sentence started. Stale, or landing anywhere but inside
   the typing box, and this falls back to exactly what it did before. */
let _ceClickPt = null;
const CE_CLICK_PT_MS = 1500;
function ceHoldClickPoint(ev){
  if (!ev || typeof ev.clientX !== 'number') return;
  /* ---- HELD AGAINST THE CLAUSE, NOT AGAINST THE WINDOW ----
     A press in the clause already open needs nothing more than the pixel: the
     other half of this ruling says the clause does not move. A press in
     ANOTHER clause closes this page and re-opens it, and the clause lands back
     at its own old top rather than at the same window coordinate - so a point
     measured against the window is a point measured against a page that has
     been rebuilt under it, and the caret came down a line away. MEASURED:
     pressed at (485, 300), landed at (354, 312).

     The offset from the clause's own top-left survives all of it, because it
     is the clause's own geometry that the landing restores. */
  const sec = ev.target && ev.target.closest ? ev.target.closest('.rl-clause[data-clause]') : null;
  const r = sec ? sec.getBoundingClientRect() : null;
  _ceClickPt = { x: ev.clientX, y: ev.clientY, at: Date.now(),
    clause: sec ? sec.getAttribute('data-clause') : null,
    dx: r ? ev.clientX - r.left : null, dy: r ? ev.clientY - r.top : null };
}
/* Where that press is NOW, which is the offset put back on the clause's own
   corner wherever the paint has left it. Falls back to the raw pixel where the
   clause is not on the page (it was pressed and then closed, or the markup
   never carried a clause). */
function ceClickPointNow(pt){
  if (!pt) return null;
  if (!pt.clause || pt.dx == null) return { x: pt.x, y: pt.y };
  try{
    const q = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(pt.clause) : pt.clause;
    const sec = document.querySelector('#ce-doc .rl-clause[data-clause="' + q + '"]');
    if (!sec) return { x: pt.x, y: pt.y };
    const r = sec.getBoundingClientRect();
    return { x: r.left + pt.dx, y: r.top + pt.dy };
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceClickPointNow', _); return { x: pt.x, y: pt.y }; }
}
function ceTakeClickPoint(){
  const pt = _ceClickPt;
  _ceClickPt = null;
  if (!pt || Date.now() - pt.at > CE_CLICK_PT_MS) return null;
  return pt;
}
/* The browser's own reading of "which character is under this pixel", asked
   for in both spellings because the two engines never agreed on one. */
function ceRangeAtPoint(x, y){
  try{
    if (typeof document.caretRangeFromPoint === 'function') return document.caretRangeFromPoint(x, y);
    if (typeof document.caretPositionFromPoint === 'function'){
      const p = document.caretPositionFromPoint(x, y);
      if (!p || !p.offsetNode) return null;
      const r = document.createRange();
      r.setStart(p.offsetNode, p.offset); r.collapse(true);
      return r;
    }
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRangeAtPoint', _);}
  return null;
}
function ceFocusTyping(pt){
  if (typeof requestAnimationFrame !== 'function') return;
  const want = pt || ceTakeClickPoint();
  requestAnimationFrame(() => {
    const box = _ceQ('#ce-clausebody');
    if (!box || !ceIsTyping()) return;
    /* preventScroll, ALWAYS: focusing an element inside a scroller is one of
       the ways a browser moves a page on its own, and the reader's place is the
       one thing they are holding on to. */
    try{ box.focus({ preventScroll: true }); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFocusTyping (1)', _); try{ box.focus(); }catch(__){ globalThis.hatiQuiet?.('views/clauseeditor:ceFocusTyping (2)', __);} }
    if (!want) return;
    /* A STRUCK RUN IS NOT A PLACE TO TYPE (the 14 Sep atom rule), so a point
       landing inside one puts the caret beside it rather than in it - the same
       answer the keyboard already gives at an atom's edge. */
    const at = ceClickPointNow(want);
    if (!at) return;
    const r = ceRangeAtPoint(at.x, at.y);
    if (!r || !r.startContainer) return;
    const node = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode;
    if (!node || !node.closest || !box.contains(node)) return;
    const atom = node.closest('[data-ce-mark="del"]');
    try{
      const sel = window.getSelection && window.getSelection();
      if (!sel) return;
      if (atom && atom.parentNode){
        const out = document.createRange();
        out.setStartAfter(atom); out.collapse(true);
        sel.removeAllRanges(); sel.addRange(out);
        return;
      }
      sel.removeAllRanges(); sel.addRange(r);
    }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFocusTyping (3)', _);}
  });
}

/* ---- A READING THAT REFUSES EDITING (Phase 4) ----
   'As agreed' and 'With changes' draw the paper WITHOUT its marks, so anything
   typed there would be measured against a document the reader is not being
   shown. That is not a new rule — the negotiation page refuses its change
   column on exactly those two readings, for exactly that reason — and asking
   it in ONE predicate is what stops the pencil, the caret and Apply coming to
   three different answers. */
function ceEditableReading(){
  try{ return !(window.rlReadOnlyReading && rlReadOnlyReading()); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceEditableReading', _); return true; }
}
const ceIsTyping = () => _ceEditing && ceEditableReading();

/* ---- THE PAPER ----
   ONE canvas, and it is the product's own: redlineDocHtml, the same builder the
   negotiation page and the counterparty's page draw. Nothing about a clause is
   re-read here and no mark is written by hand — what this page contributes is
   the body of ONE clause, the one being typed in, whose wording is not on the
   record yet. See the note on liveId in redlineDocHtml for the four properties
   that keeps honest. */
/* ---------- THE PICKERS ----------
   The two colour lists and the size list, in one element. Every option is read
   off RICH_MARK_* — the allowlist itself — so the picker cannot offer a colour
   or a size a stored body may not carry. That is the whole reason the bar lives
   beside the allowlist. */
function ceOpenPicker(anchor, kind){
  const pop = _ceQ('#ce-pop');
  if (!pop || !anchor) return;
  if (!pop.hidden && pop.getAttribute('data-kind') === kind){ ceClosePicker(); return; }
  const esc = _ceea;
  let html = '';
  if (kind === 'size'){
    const now = ceSizeNow();
    pop.className = 'rb-pop rb-pop-sizes';
    html = (window.RICH_SIZES || []).map(n =>
      `<button type="button" data-ce-size="${n}"${n === now ? ' class="on"' : ''}>${n}</button>`).join('');
  } else {
    const list = kind === 'hl' ? (window.RICH_MARK_HLS || []) : (window.RICH_MARK_INKS || []);
    const pre = kind === 'hl' ? 'hati-hl-' : 'hati-ink-';
    pop.className = 'rb-pop';
    html = '<div class="rb-pop-row">' + list.map(n => {
      const label = _cet((kind === 'hl' ? 'rb_hl_' : 'rb_ink_') + n);
      return `<button type="button" class="rb-pop-sw ${pre}${n}" data-ce-mark="${pre}${n}"`
        + ` title="${esc(label)}" aria-label="${esc(label)}"></button>`;
    }).join('') + '</div>'
      + `<button type="button" class="rb-pop-none" data-ce-unmark="${kind}">`
      + `${esc(_cet('rb_remove'))}</button>`;
  }
  pop.innerHTML = html;
  pop.setAttribute('data-kind', kind);
  pop.hidden = false;
  /* MEASURED, never guessed: the bar wraps, so which row a button sits on —
     and therefore where its list belongs — is not knowable from the markup. */
  try{
    const r = anchor.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pop.offsetWidth - 8)) + 'px';
    let y = r.bottom + 6;
    if (y + pop.offsetHeight > window.innerHeight - 8) y = Math.max(8, r.top - pop.offsetHeight - 6);
    pop.style.top = y + 'px';
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceOpenPicker', _);}
}
function ceClosePicker(){
  const pop = _ceQ('#ce-pop');
  if (pop){ pop.hidden = true; pop.removeAttribute('data-kind'); }
}
/* A size with nothing selected sets the WHOLE clause, which is what a reader
   who has not highlighted anything means by it; with a selection it marks just
   those words. Both go through richMarkSelection, so neither can write a class
   the allowlist would strip. */
function ceApplyMark(cls){
  if (!ceIsTyping()){ ceSay(_cet('ce_bar_press_pencil')); return; }
  if (!ceEditableReading()){ ceSay(_cet('ce_reading_only')); return; }
  const box = _ceQ('#ce-clausebody');
  const sel = window.getSelection();
  const wide = /^hati-fs-/.test(cls) && (!sel || !sel.rangeCount || sel.isCollapsed);
  if (wide && box){
    try{
      const r = document.createRange(); r.selectNodeContents(box);
      sel.removeAllRanges(); sel.addRange(r);
    }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceApplyMark', _);}
  }
  if (window.richMarkSelection && richMarkSelection(cls)) cePullText();
  else ceSay(_cet('rb_pick_first'));
  ceRenderBar();
}

/* ---------- THE BAR ----------
   Repainted with the head, because the size it shows is a fact about where the
   caret is rather than about the page. It is drawn whether or not anything is
   being typed in — a bar that appears and disappears as you move around the
   contract is one nobody can find twice — and a press with no editor open says
   so rather than doing nothing. */
function ceRenderBar(){
  const host = _ceQ('#ce-bar');
  if (!host || !window.richBarHtml) return;
  /* THE SHARED SHELF AND NOTHING ELSE. The button at the end of the strip is
     the WAY OUT and lives in the markup beside this host rather than inside it,
     because it is not a writing tool and must never grey with them. */
  /* THE FULL SHELF FROM A REDLINES ROW TOO (owner, 19 Oct 2026: "bring this
     back to what it was before"): round 9's short shelf (RICH_BAR_REDLINE)
     stands down; the row's way back, ‹ Redlines, leads the strip */
  host.innerHTML = richBarHtml({ shelf: 'full', size: ceSizeNow() });
  ceRowHeadPaint();
  /* ---- GREYED WHERE THIS PAGE CAN KNOW BEFORE THE PRESS ----
     This product's own rule for exactly that. There is ONE thing it can know:
     whether anything is typeable at all. With the caret out of the clause —
     the pencil turned off, or a reading that draws no marks — no tool on this
     bar can do anything, and until 28 Aug 2026 each one answered with a short
     line in the head that a reader looking at the paper never saw. From their
     chair that is a dead button, which is what was reported.

     UNDO, REDO AND THE WIDE TOGGLE ARE NOT IN IT: the first two act on the
     draft stack and the third on the page, so all three still work when the
     wording does not. Everything else is a question about a selection, which
     is why only this one thing is answered here and not the rest. */
  const live = ceIsTyping();
  const why = live ? '' : _cet(ceEditableReading() ? 'ce_bar_press_pencil' : 'ce_reading_only');
  host.querySelectorAll('[data-rb],[data-rb-pick],[data-rb-size-open]').forEach(b => {
    const k = b.getAttribute('data-rb');
    if (k === 'undo' || k === 'redo') return;
    b.disabled = !live;
    if (why) b.setAttribute('title', why); else b.removeAttribute('title');
  });
  ceSyncBarSteps();
  if (ceTabbed()) ceTabBarPlace();
}
/* ============================================================================
   FROM A REDLINES ROW — THE EDITOR AS DRAWN (round 9's gaps, second pass)
   ----------------------------------------------------------------------------
   Readings over what this page already holds (_ceC, _ceLead, the ladder, the
   negotiation); nothing here files, and every press below is an existing one:
   ‹ Redlines is the page's own way out (its guard asked), Ask for a softer
   version is the chips' own question through ceAsk, the standard card is the
   Playbook card with its Apply · Undo, and the walk is the foot's own.
   ========================================================================== */
/* their ask this row is about: the change the row opened on where it is
   theirs, else the first of theirs on the table here */
function ceRowTheirs(){
  if (_ceLead && _ceLead.authorSide === 'counterparty') return _ceLead;
  return ceOnTable().find(x => x && x.authorSide === 'counterparty') || null;
}
/* "Counter · 7. Liability cap" / "Edit · 9. Data protection" — the act, and
   the clause named as the paper prints it (clauseNameAsDrafted) */
function ceRowTitle(){
  const theirs = _ceLead ? _ceLead.authorSide === 'counterparty' : !!ceRowTheirs();
  const cl = ceClause();
  const raw = (_ceLead && _ceLead.clauseLabel) || (cl && window.clauseLabel ? clauseLabel(cl) : '') || '';
  const clause = (window.clauseNameAsDrafted ? clauseNameAsDrafted(raw) : raw) || _cet('ce_this_clause');
  if (ceTrailRisk()) return _cet('ce_risk_edit', { clause });
  return _cet(theirs ? 'ce_row_counter' : 'ce_row_edit', { clause });
}
/* "Nordvik asks 100% · back lands on the same row" */
function ceRowSub(){
  const t = ceRowTheirs();
  let lead = '';
  if (_ceLead && _ceLead.authorSide !== 'counterparty') lead = _cet('ce_row_yours');
  else if (t){
    const who = String((_ceC && _ceC.counterparty) || '').trim() || _cet('ce_prep_them');   /* the whole name, never its first word (#16) */
    const fig = window.shareFigureOf ? shareFigureOf(ceWords(t.newText || ''), ceWords(t.oldText || '')) : null;
    const say = fig ? (fig.unit === '%' ? fig.n + '%' : [fig.n, fig.unit].filter(Boolean).join(' ')) : '';
    lead = say ? _cet('ce_row_asks_fig', { who, fig: say }) : _cet('ce_row_asks', { who });
  }
  return [lead, _cet('ce_row_lands')].filter(Boolean).join(' · ');
}
function ceRowHeadPaint(){
  const host = _ceQ('#ce-rowhead'); if (!host) return;
  if (!ceTrailOn()){ host.hidden = true; host.innerHTML = ''; return; }
  host.hidden = false;
  /* ‹ Redlines ALONE, top left of the strip as it was before (owner, 19 Oct
     2026): the act's title stands down from the bar — the paper's context
     line and the clause's own head say it (ceRowTitle/ceRowSub kept for the
     hover) */
  /* ONE TRAIL (owner, 20 Oct 2026: "the way you get back … is not the
     same"): the panel trail's own look — the back, then where you are */
  const where = (ceTheirTrail() ? [_cet('ce_row_back')] : [_cet('pd_tab_copilot'), ceBackWord()]).map(_cee).join('<i aria-hidden="true"> / </i>') + `<i aria-hidden="true"> / </i><b>${_cee(ceRowTitle())}</b>`;
  const html = `<button type="button" class="ce-rowback" data-ce-act="row-back" title="${_ceea(_cet('pd_trail_back', { to: ceBackWord() }))}"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><use href="#i-left"/></svg>${_cee(ceBackWord())}</button>`
    + `<span class="ce-rowpath" title="${_ceea(ceRowSub())}">${where}</span>`;
  if (host.innerHTML !== html) host.innerHTML = html;
  /* the bar's ‹ is ‹ Redlines while this editor stands over a row (ONE TRAIL) */
  if (typeof window.deskBarPaint === 'function') try { window.deskBarPaint(); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRowHeadPaint', _);}
}
/* WHAT THIS WORDING IS, under the clause's head: our counter on their ask,
   else our draft. NO STEP NUMBER (owner, 18 Oct 2026: nothing of the ladder
   on the paper or in the editor — main's rule wins over round 9's drawn
   "Step 2 · …"; the row's Ladder verb says the steps), and only what is true:
   nothing is filed until Save (round 9's gaps, third pass). ceRowStep STALE. */
function ceRowIsCounter(){
  return !ceLeadIsOurs() && !!ceRowTheirs();
}
/* the change this page opened on is OUR OWN and still open: its wording is on the record already (13 Nov 2026) */
function ceLeadIsOurs(){
  return !!(_ceLead && _ceLead.id && _ceLead.authorSide === ceSide() && _ceLead.status === 'pending');
}
/* "Master services agreement · MK-0382 · Nordvik Logistik AB · round 2" */
function ceRowContextLine(){
  const c = _ceC || {};
  const n = (c.negotiation && Number(c.negotiation.round) > 0) ? Number(c.negotiation.round) : 1;
  const ref = window.contractRef ? contractRef(c) : (c.id || '');
  return _cet('ce_row_ctx', { name: c.name || '', ref, party: c.counterparty || '', n });
}
/* THE PAPER FROM A ROW: the whole paper, this clause in its box with what
   its wording is (no step). Marks set after each paint of the paper. */
function ceRowPaperDress(host){
  if (!host || !ceRowMode()) return;
  const all = [...host.querySelectorAll('[data-clause]')].filter(el => !el.parentElement || !el.parentElement.closest('[data-clause]'));
  const at = all.findIndex(el => String(el.getAttribute('data-clause')) === String(_ceClauseId));
  /* the WHOLE paper stays (owner, 20 Oct 2026): only the clause is boxed */
  all.forEach((el, i) => el.classList.toggle('ce-row-on', i === at));
  const on = at >= 0 ? all[at] : null;
  if (on){
    let lbl = on.querySelector('.ce-row-is');
    if (!lbl){
      lbl = document.createElement('div'); lbl.className = 'ce-row-is';
      const top = on.querySelector('.rl-clause-top, .rl-clause-h, h4');
      const anchor = top ? (top.closest('.rl-clause-top') || top) : null;
      if (anchor && anchor.parentElement) anchor.parentElement.insertBefore(lbl, anchor.nextSibling); else on.insertBefore(lbl, on.firstChild);
    }
    /* a draft of ours already filed says so, with its number: "nothing is filed" was read as "your redline is
       not filed" (owner, 13 Nov 2026) */
    lbl.textContent = ceRowIsCounter() ? _cet('ce_row_is_counter')
      : ceLeadIsOurs() ? _cet('ce_row_is_filed', { id: _ceLead.id }) : _cet('ce_row_is_draft');
  }
}
/* THE RAIL'S CARDS FROM A ROW: what they asked (their reason, and who), and
   Ask Jambo with its cost before the press. Our standard is the Playbook card
   put on the thread at the open (ceRowStdCard), drawn above these. */
function ceRowCardsHtml(){
  const out = [];
  const t = ceRowTheirs();
  if (t){
    const why = String((window.negoReasonOf ? negoReasonOf(t) : t.why) || '').trim();
    const who = String(t.author || t.by || '').trim();
    out.push(`<div class="ce-card ce-row-asked"><div class="n"><span>${_cee(_cet('ce_row_asked_h'))}</span></div>`
      + `<p class="q">${why ? `“${_cee(why)}”` : _cee(_cet('ce_row_asked_none'))}${who ? ` <span class="by">— ${_cee(who)}</span>` : ''}</p></div>`);
  }
  const softer = !ceUnderDeletion();
  const q = _cet(softer ? 'ce_q_softer' : 'ce_q_plain');
  out.push(`<div class="ce-card ce-row-jb"><div class="n"><span>${_cee(_cet('ce_row_jambo_h'))}</span></div>`
    + `<p class="t">${_cee(_cet('ce_row_jambo_p'))}</p>`
    + `<div class="acts"><button type="button" class="ui-btn ui-btn-sm" data-ce-chip="${_ceea(q)}">${_cee(_cet(softer ? 'ce_row_jambo_go' : 'ce_row_jambo_plain'))}</button>`
    + `<span class="cost">${_cee(_cet('ce_row_jambo_cost'))}</span></div></div>`);
  return out.join('');
}
/* OUR STANDARD ON A CARD, AT THE OPEN, FROM A ROW: the Playbook's own card
   (ceStdWording, its Apply · Discard → Applied · Undo), the fallback where
   the lead may go there (a counter meets them part-way), else the standard.
   Nothing reaches the box until Apply. */
function ceRowStdCard(){
  if (!ceRowMode() || ceUnderDeletion()) return null;
  const it = ceStdItem(); if (!it) return null;
  const kind = ['fallback', 'preferred', 'draft'].find(k => !!ceStdWording(it, k));
  const w = kind ? ceStdWording(it, kind) : null; if (!w) return null;
  const v = it.v || {};
  const topic = String(v.category || '').trim().toLowerCase() || _cet('ce_this_clause');
  return { who: 'ai', rowStd: true, text: '', read: [],
    cards: [{ name: _cet('ce_row_std_h', { topic }), chip: '', chipTone: 'std', line: window.pbVerdictWords ? String(pbVerdictWords(v)) : String(v.position || ''),
      cost: '', rests: '', text: w.text, passage: null, std: { kind, fitted: w.fitted, item: it } }] };
}
/* THEIR ASKS, IN THE PAPER'S ORDER: what the foot walks from a row */
function ceRowAsks(){
  const c = _ceC; if (!c) return [];
  const asks = (Array.isArray(c.changes) ? c.changes : []).filter(x => x && x.authorSide === 'counterparty' && !x.withdrawn && x.status === 'pending' && x.clauseId);
  const pos = window.rlClauseOrderOf ? rlClauseOrderOf(c) : new Map();
  const at = x => pos.has(String(x.clauseId)) ? pos.get(String(x.clauseId)) : 1e9;
  return asks.slice().sort((a, b) => at(a) - at(b)).map(x => ({ id: String(x.id), clauseId: String(x.clauseId) }));
}
/* ‹ REDLINES: the page's own way out (its leave question asked), then the
   column lands on the row it came from, lit */
function ceRowBack(){
  /* a trip begun on the Clauses tab goes back there (rlBackToClauses asks the leave question itself) */
  if (ceFromClauses() && window.rlBackToClauses && window.rlBackToClauses()) return;
  ceLeaveGuard(() => {
    const c = _ceC, id = _ceLead ? String(_ceLead.id) : '';
    const rk = ceTrailRisk() && _ceOpts && _ceOpts.risk ? String(_ceOpts.risk) : '';
    rlCloseClauseEditor({ repaint: true });
    /* from a risk card: back on that card, lit (LAND ON IT) */
    if (rk && window.landOn){
      const q = (window.CSS && CSS.escape) ? CSS.escape(rk) : rk;
      setTimeout(() => { try{ landOn('#rl-risks [data-rk-key="' + q + '"]', { block: 'nearest' }); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRowBack (1)', _);} }, 80);
      return;
    }
    /* back on the same row, landed on (LAND ON IT): the pair lit as before,
       the row brought into view and lit through the one lander */
    if (c && id && window.rlLinkFocus) setTimeout(() => { try{ rlLinkFocus(c, id, 'card'); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRowBack (2)', _);} }, 60);
    if (id && window.rlLandOnRow) try{ rlLandOnRow(id, { delay: 80 }); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRowBack (3)', _);}
  });
}
/* What size is the caret in? The stored size nearest the selection, falling
   back to the base the paper draws its clauses at. */
function ceSizeNow(){
  if (!window.richSizeAt) return CE_SIZE_BASE;
  try{
    const sel = window.getSelection();
    const n = (sel && sel.rangeCount) ? sel.getRangeAt(0).startContainer : null;
    return richSizeAt(n, CE_SIZE_BASE);
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSizeNow', _); return CE_SIZE_BASE; }
}
const CE_SIZE_BASE = 14;

/* ---- PUTTING THE READER BACK MUST NOT BE A JOURNEY ----
   (owner-reported 31 Aug 2026: "whenever I make change or click in the box, the
   contract moves up then back down to where i was. Remove this bug.")

   THE PAPER SCROLLS SMOOTHLY ON PURPOSE. `.nego-scroll` — which is what #ce-doc
   is — carries `scroll-behavior:smooth`, so a jump to a clause glides rather
   than teleporting, and that is right for a jump somebody asked for. It is
   wrong for putting the reader back where they already were: a repaint that
   rebuilds the paper resets the offset to zero, and the bare assignment that
   restores it is then ANIMATED — measured on this very element as a glide
   through 0, 2, 8, 18, 32 … 500 over about half a second. From the reader's
   chair that is the contract jumping to the top and travelling back down, which
   is exactly what was reported.

   SUSPENDED FOR THE WIDTH OF THE ASSIGNMENT, never turned off: the property is
   read back and put straight, so a jump the reader asks for a moment later
   still glides. It borrows the negotiation page's own rlRestoreScroll where
   that module is loaded, so the two pages cannot come to disagree about what
   restoring a position costs; the fallback is the same three lines, because
   this page must not depend on a module a stage may not carry (a bare
   cross-module read throws, and a guarded one would silently take the animated
   branch — the fault this codebase has recorded six times). */
function ceRestoreScroll(el, top){
  if (!el || top == null) return;
  if (typeof window !== 'undefined' && window.rlRestoreScroll){ rlRestoreScroll(el, top); return; }
  const prev = el.style.scrollBehavior;
  el.style.scrollBehavior = 'auto';
  el.scrollTop = top;
  el.style.scrollBehavior = prev;
}

function ceRenderPaper(){
  if (!clauseEditorOpen()) return;
  /* ---- A REBUILT PAPER TAKES THE STRIP WITH IT ----
     The strip holds a passage that is ON SCREEN, and its mark is a wrapper
     inside the box this is about to replace. Left open over fresh markup it
     would be holding a sentence whose element no longer exists, and its own
     "the wording has moved" refusal would then fire for a reason the reader
     never caused. The paths that rebuild deliberately — a Copilot card, a
     playbook standard, a reading change — are all cases where the passage may
     genuinely have moved. Typing does NOT rebuild (see ceApply), so the strip
     survives the one thing it has to survive. */
  ceDetachPassage();
  ceRenderReadBar();
  const host = _ceQ('#ce-doc');
  if (!host || !window.redlineDocHtml) return;
  const typing = ceIsTyping();
  /* ---- THE DRAFT ANSWERS THE READING TOO ----
     Typing shows the wording as LINES — a clause carries one sub-paragraph per
     line and that is what the document builder reads back into real numbering
     at filing time. Otherwise it is the SAME question the rest of the paper is
     answering, asked of a draft rather than of a filed change:
       · Redlined   — the draft marked against what stands.
       · As agreed  — what the clause says today. A draft nobody has filed is
                      not in the agreement, so it is simply not there.
       · With changes — the draft, read as ordinary wording.
     A first build ignored this and drew the marks in all three, so the one
     clause on the page the reader is working on was the one clause that did not
     obey the tab they had just pressed. Both clean readings go through the same
     op renderer with the two texts equal, which is how they inherit the
     hanging indents and the sub-paragraph shape the rest of the paper has. */
  /* THE CLEAN READINGS SHOW THE WORDING AS IT IS DRESSED, which is the whole
     point of asking for them: bold, a size and a colour are invisible in the
     marked reading (it is built from the words that moved) and this is where
     they show. rlHangRichHtml is the paper's own treatment of rendered markup,
     so the sub-paragraph shape and the hanging indents are the same here as
     everywhere else it draws. */
  const dress = h => (window.rlHangRichHtml ? rlHangRichHtml(h) : h);
  let clean = null;
  if (!typing){
    const mode = (window.rlReadMode ? rlReadMode() : 'marks');
    if (mode === 'agreed') clean = dress(_ceBase);
    else if (mode === 'proposed') clean = dress(_ceText);
  }
  /* ---- AND THE BOX BEING TYPED IN KEEPS ITS GUTTER (Young asked 10 Sep 2026:
     the tools and the contract must speak one language) ----
     The typing branch handed the wording over undressed, so the clause the
     reader had just pressed the pencil on was the one clause on the page with
     its numbers flush against the margin — it lost its shape the moment they
     started and snapped back when they stopped. MEASURED on an uploaded
     services agreement: 2.2 and its (a)/(b) limbs hung correctly until the
     pencil, then jumped left by a full gutter.

     IT CANNOT REACH THE RECORD. The marker span carries a class the sanitiser
     does not admit, so anything read back out of the box is unwrapped on the
     way — and ceBoxHtml takes it off the copy it compares, so a pull never
     reports the box as corrected and nothing repaints under the caret. */
  /* ---- MARKS NEVER DISAPPEAR, BECAUSE YOU TYPE AMONG THEM (Young ruled
     14 Sep 2026 — reverses the 13 Sep twin) ----
     The box holds the draft, and the marks are PAINTED INTO IT once it is
     mounted (ceMarksMount, below the write): their strikes as atoms the caret
     steps over, every added run wrapped in the sheet's own ins, coloured by
     author exactly as the clause draws at rest. The 13 Sep answer — the marked
     reading drawn UNDER the box — was the wrong shape for what the owner
     meant ("redline in the redlined section"), and survives only as the
     fallback for a clause the painter cannot own (a table or a pre in the
     body): there the reading is still drawn under the box, so no clause ever
     types with its marks off the screen. */
  const body = typing
    ? `<div class="nego-body ce-typing" id="ce-clausebody" contenteditable="true"
        role="textbox" spellcheck="true">${dress(ceLvOwnTag(window.sanitizeRich ? sanitizeRich(_ceText) : _ceText))}</div>`
    : `<div class="nego-body" id="ce-clausebody">${
        clean == null ? ceMarkedHtml(_ceText) : clean}</div>`;
  /* ---- THE CLAUSE'S NAME, IN THE SAME BOX AS ITS WORDING ----
     One editor, one press: the heading is part of the clause the reader opened,
     so it is typed where it sits rather than in a control of its own somewhere
     else on the page. It wears the SAME dashed outline the wording does, which
     is the owner's own 26 Aug ruling about what an editable region on the paper
     should look like, so nothing new is introduced to the sheet's vocabulary.

     ANSWERING THE READING, exactly as the body does: 'As agreed' is the name
     the clause has, 'With changes' the name being proposed, and only the
     redlined reading shows both. Drawn only where the clause HAS a heading —
     see ceHeadEditable for why creating one is refused. */
  const headBox = !ceHeadEditable() ? null
    : (typing && ceHeadTypable())
      ? `<h4 class="rl-clause-h ce-typing ce-headbox" id="ce-clausehead" contenteditable="true"
          role="textbox" spellcheck="true">${(window.rlHeadNumHtml ? rlHeadNumHtml(_cee(_ceHead)) : _cee(_ceHead)).replace('<span class="rl-hnum">', '<span class="rl-hnum" contenteditable="false">')}</h4>`
      : ceHeadReadHtml();
  /* The reader's place on the page is the one thing they are holding on to, so
     a repaint on every keystroke's worth of Apply must not throw it away. */
  const keep = host.scrollTop;
  let html = '';
  try{
    html = redlineDocHtml(ceNewView(), {
      side: ceSide(),
      look: false,     /* the working paper on screen wears HaTi's one type (owner, 25 Nov 2026) */
      /* THEIR COPY IS ALREADY WALLED BY THE TRANSPORT, and the rebuilt copy's
         turn stamp cannot re-derive the wall — the embed passes [] for that
         reason and this page draws the same paper, so it passes the same. */
      ...((_ceOpts && Array.isArray(_ceOpts.hiddenIds)) ? { hiddenIds: _ceOpts.hiddenIds } : {}),
      canEdit: true,
      noAi: true,
      live: { clauseId: _ceClauseId, html: body,
        /* Whether the draft has moved off what stands — the canvas draws the
           ruby bar only then (11 Sep 2026). */
        moved: _ceText !== _ceBase || _ceHead !== _ceHeadBase,
        ...(headBox == null ? {} : { head: headBox }) },
      /* THE PENCIL IS THE PRODUCT'S OWN and this page only says what its own
         one does: here it turns typing on and off, and on another clause it
         moves the page to that clause. */
      pill: { attr: 'data-ce-pencil', pressed: typing ? _ceClauseId : '',
        /* ---- NO PENCIL TO START; THE PENCIL MEANS FINISHED (Young ruled
           13 Sep 2026, rule 1 of the layered redline) ----
           The way IN is a click in the wording (see the paper's click branch
           in ceWirePage), so at rest no clause draws a pencil — and a
           colleague's lock sign stays at rest where the pencil used to be,
           which is how a clause is seen to be held BEFORE the click. The
           pencil appears on the one clause being typed in and says "done":
           it files what was written and asks for the note. Not on a clause
           under a proposed deletion (there is no wording to type, and the
           press in the wording speaks that refusal). */
        skip: cl => String(cl.clauseId) !== String(_ceClauseId) || !typing || ceUnderDeletion(),
        /* ---- THE SAVE SYMBOL (Young picked "Symbol", 28 Sep 2026, both
           seats) ---- The pressed pencil is a small save symbol with no word,
           shown once something is typed (`ce-typed` on the page); its word
           and the shortcut are its hover. `ce_pencil_done` is inert. */
        icon: 'save',
        label: () => _cet('ce_save_symbol'),
        title: () => _cet(ceIsMac() ? 'ce_save_symbol_tip_mac' : 'ce_save_symbol_tip') },
    });
  }catch(e){ globalThis.hatiQuiet?.('views/clauseeditor:ceRenderPaper (1)', e); html = ''; }
  /* ---- THE WRITE IS FENCED, BECAUSE REPLACING IT BLURS WHAT IS IN IT ----
     The typing box is inside this markup, so writing over it takes the focus
     out of it and fires blur — and this page's blur handler pulls the text and
     applies it, which renders again, over markup that is halfway replaced.
     MEASURED as a real crash on Undo: "The node to be removed is no longer a
     child of this node. Perhaps it was moved in a 'blur' event handler?", and
     from the reader's chair Undo simply did nothing. The flag is what the blur
     handler asks. OWNER-REPORTED 28 Aug 2026. */
  _ceRendering = true;
  try{
    host.innerHTML = html || `<p class="rl-clause-p">${_cee(_cet('ce_this_clause'))}</p>`;
    /* from a Redlines row: the context line, this clause in its box, the
       next one dimmed (round 9's gaps, second pass; no step words — nothing
       of the ladder on the paper or in the editor, owner 18 Oct 2026) */
    try { ceRowPaperDress(host); } catch (_){}
    /* THE NOTE MARKS ARE FURNITURE ON THE CANVAS, painted after it and never
       inside the typing box (rlPaintNoteMarks skips the clause being typed). */
    try { if (window.rlPaintNoteMarks && _ceC) rlPaintNoteMarks(host, _ceC, { side: ceSide() }); } catch (e){}
    /* THE MARKS GO INTO THE BOX (14 Sep 2026), after it is in the document —
       the paint splits live text nodes, which markup cannot express. */
    if (typing) ceMarksMount({ fresh: true });
    else { try{ ceSpellMark(false); }catch(_){} }
    ceRestoreScroll(host, keep);
  } finally { _ceRendering = false; }
  ceApplyZoom();
  /* THIN PAGE LINES (owner picked option 2, 9 Nov 2026): where each page would end, drawn over the one sheet, never
     pushing a word under the caret (pagesLines) */
  try { const sh = host.querySelector('.rl-paper'); if (sh && typeof window.pagesLines === 'function') pagesLines(sh); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRenderPaper (5)', _);}
}

/* The three readings, the band that says a reading refuses editing, and the
   count. One row, painted together because they are one statement about how
   this page is being read. */
/* ---- THE RUNNING COUNT, BUILT ONCE ----
   The readings row draws it as part of itself and the typing pull paints it
   alone (see ceApply, which rebuilds nothing while the caret is in the box).
   Two places printing what the draft has done is how they come to disagree
   about it, so there is one builder and two callers. */
function ceStatHtml(draft){
  const n = ceCounts(_ceBase, draft == null ? _ceText : draft);
  return (n.ins || n.del)
    ? `<span class="i">+${n.ins}</span> <span class="d">&minus;${n.del}</span>`
    : `<span class="ce-none">${_cee(_cet('ce_no_change_yet'))}</span>`;
}
/* ---- THE MARKS UNDER THE BOX (rule 2 of the layered redline, 13 Sep 2026) ----
   The same reading the clause shows at rest, drawn under the typing box so
   that nothing on the table leaves the screen because a cursor went down.
   Nothing where there is nothing to keep — a clause with no ask under it and a
   draft still equal to what stands would be a copy of the box above the box.
   ceTwinPaint follows the typing: the box is READ (never written), the
   reading is recomputed and the twin alone is patched — or created, or taken
   down — a beat after the keystroke. */
const CE_TWIN_MS = 300;
let _ceTwinTimer = null;
function ceTwinHtml(text){
  const draft = text == null ? _ceText : text;
  if (!ceStacksOn() && ceWords(draft) === ceWords(_ceBase)) return '';
  return `<div class="nego-body ce-twin" id="ce-twin">${ceMarkedHtml(draft)}</div>`;
}
function ceTwinPaint(){
  if (!clauseEditorOpen() || !ceIsTyping()) return;
  const box = _ceQ('#ce-clausebody');
  if (!box) return;
  let draft = _ceText;
  try{ const raw = ceBoxHtml(box); draft = window.sanitizeRich ? sanitizeRich(raw) : raw; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTwinPaint (1)', _); draft = _ceText; }
  const html = ceTwinHtml(draft);
  const twin = _ceQ('#ce-twin');
  if (!html){ if (twin) twin.remove(); return; }
  if (twin){ twin.innerHTML = html.replace(/^<div[^>]*>/, '').replace(/<\/div>$/, ''); return; }
  try{ box.insertAdjacentHTML('afterend', html); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTwinPaint (2)', _);}
}
function ceTwinSchedule(){
  if (_ceTwinTimer) clearTimeout(_ceTwinTimer);
  _ceTwinTimer = setTimeout(() => { _ceTwinTimer = null; try{ ceTwinPaint(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTwinSchedule', _);} }, CE_TWIN_MS);
}

/* ============================================================================
   TYPING IN THE MARKS (Young ruled 14 Sep 2026: "I want to be able to redline
   in the redlined section … I would delete whatever I disagree with and enter
   what I want as the new clause and when I finish I click the pencil and the
   new redlines appear on top of the previous redlines")
   ----------------------------------------------------------------------------
   The typing box holds the DRAFT — the rich wording the record will be handed
   — and the marks are PAINTED INTO IT. A run of the draft the other side added,
   or that this draft adds, is wrapped in the sheet's own <ins>; a run somebody
   struck is not in the draft at all, so it is put back where it was taken out
   as an ATOM — a <del> the caret steps over and nothing can type into. Read
   back through ceBoxHtml the paint comes off and the draft is exactly what the
   reader typed, dressing and all: the box never stopped being rich, which is
   why the writing bar keeps working and why nothing here can reach the record
   (the pull strips it, the sanitiser would refuse it, and f245 pins both).

   ONE PROJECTION, ONE MAP. The marks are ops over the wording's TEXT projection
   (richToText's), and that projection is built here off the live box by the
   very walk richFromTextEdit reads it with (_lineUnits, which records the text
   nodes each line owns), so every op offset lands on a DOM character or is
   known not to — a list's regenerated number is in the projection and not in
   the DOM, and a mark on it is skipped. The walk re-folds whitespace exactly as
   that reader does and REFUSES if the two projections differ by a character:
   a mark drawn one word out is worse than no mark, so the marked reading is
   then drawn under the box instead (ceTwinPaint, the 13 Sep answer, kept as
   the fallback for that and for a table or a <pre> the walk cannot own).

   REPAINTED A BEAT AFTER EACH KEYSTROKE, the caret put back by its count of
   LIVE characters — a number the paint cannot move, because wrappers only
   split text nodes and atoms carry text the draft does not have. A struck run
   the reader selects and deletes is back at the next paint: it was never theirs
   to remove; the record holds it.
   ========================================================================== */
const CE_MARK_ATTR = 'data-ce-mark';
/* A struck run's own words as drawn — so a clear can tell them from a reader's typing that landed in it. */
const CE_MARK_WAS = 'data-ce-was';
const CE_MARKS_MS = 300;
let _ceMarksTimer = null;
const _ceIsAtom = n => !!(n && n.nodeType === 1 && n.getAttribute && n.getAttribute(CE_MARK_ATTR) === 'del');
/* The text nodes a reader can type in — everything in the box but the atoms.
   The one walk the passage finders and the caret bookkeeping share. */
function ceLiveTextNodes(root){
  const out = [];
  if (!root || typeof document === 'undefined' || !document.createTreeWalker) return out;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  let nd;
  while ((nd = walker.nextNode())){
    const p = nd.parentElement;
    if (p && p.closest && p.closest(`[${CE_MARK_ATTR}="del"]`)) continue;
    out.push(nd);
  }
  return out;
}
/* The paint comes off: atoms go, wrappers unwrap, the split text nodes are
   joined again so a raw character index means one thing.

   A READER'S WORDS NEVER GO WITH AN ATOM (26 Oct 2026, flag C of the flow
   report: on GitHub's Chromium, words typed after a struck run at a line's
   end landed INSIDE the run, and this clear threw them away with it — every
   repaint of the marks, and every read of the box for a save, since
   ceBoxHtml clears a copy the same way). An atom remembers what it said when
   drawn (CE_MARK_WAS); whatever it holds beyond that is the reader's, and is
   put back as live text where the run stood. Where the caret was in those
   words, the answer is the live count just after them, so the paint's caret
   lands after the words rather than before them (ceMarksPaintBox). */
function ceMarksClear(box){
  if (!box || !box.querySelectorAll) return null;
  const doc = box.ownerDocument || (typeof document !== 'undefined' ? document : null);
  let kept = null;
  box.querySelectorAll(`[${CE_MARK_ATTR}="del"]`).forEach(n => {
    if (!n.parentNode) return;
    const outer = n.parentElement && n.parentElement.closest ? n.parentElement.closest(`[${CE_MARK_ATTR}="del"]`) : null;
    const was = n.getAttribute(CE_MARK_WAS);
    if (!outer && was != null && doc){
      const now = String(n.textContent || '');
      if (now !== was){
        let a = 0; while (a < was.length && a < now.length && was[a] === now[a]) a++;
        let b = 0; while (b < was.length - a && b < now.length - a && was[was.length - 1 - b] === now[now.length - 1 - b]) b++;
        const extra = now.slice(a, now.length - b);
        if (extra){ kept = doc.createTextNode(extra); n.parentNode.insertBefore(kept, n.nextSibling); }
      }
    }
    n.remove();
  });
  box.querySelectorAll(`[${CE_MARK_ATTR}="ins"]`).forEach(w => {
    const p = w.parentNode; if (!p) return;
    while (w.firstChild) p.insertBefore(w.firstChild, w);
    w.remove();
  });
  let after = null;
  if (kept && kept.parentNode){
    after = 0;
    for (const t of ceLiveTextNodes(box)){ after += t.data.length; if (t === kept) break; }
  }
  try{ box.normalize(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarksClear', _);}
  return after == null ? null : { after };
}
/* Where the caret is, as a count of live characters before it; null where
   the caret is not in the box. */
function ceCaretSave(box){
  try{
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !box.contains(sel.focusNode)) return null;
    const pt = document.createRange();
    pt.setStart(sel.focusNode, sel.focusOffset); pt.collapse(true);
    let n = 0;
    for (const t of ceLiveTextNodes(box)){
      const len = t.data.length;
      if (pt.comparePoint(t, len) <= 0){ n += len; continue; }
      if (pt.comparePoint(t, 0) <= 0){
        let k = 0;
        while (k < len && pt.comparePoint(t, k + 1) <= 0) k++;
        n += k;
      }
      return n;
    }
    return n;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceCaretSave', _); return null; }
}
/* The caret put back at the same count — only where the box still holds the
   focus, so a reader who has moved to the ask box is not pulled back. */
function ceCaretRestore(box, n){
  if (n == null || typeof n !== 'number') return;
  try{
    if (document.activeElement !== box && !box.contains(document.activeElement)) return;
    const nodes = ceLiveTextNodes(box);
    let left = n, at = null;
    for (const t of nodes){
      if (left <= t.data.length){ at = { node: t, off: left }; break; }
      left -= t.data.length;
    }
    if (!at){ const last = nodes[nodes.length - 1]; at = last ? { node: last, off: last.data.length } : { node: box, off: box.childNodes.length }; }
    const r = document.createRange(); r.setStart(at.node, at.off); r.collapse(true);
    const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceCaretRestore', _);}
}
/* What the picture is made of, for this draft (`ours` is the box's own
   projection): the two layers over their ask, a REPLACEMENT where the marks
   would outnumber the words, one layer against what stands where there is no
   ask to stand on — or null where the draft is what stands. The same three
   answers ceMarkedHtml gives the clause at rest, so the box being typed in
   and the clause beside it cannot disagree about what a counter looks like. */
function ceMarksOps(ours){ return ceMarksPlanOf(ceStacksOn(), _ceBase, ours); }
/* ONE PLAN FOR BOTH BOXES (Young, 9 Oct 2026, change 5): this page's box and
   the Negotiate paper's own click-to-type box ask the same question of the
   same two facts — the ask the draft stands on, and what stands. */
function ceMarksPlanOf(on, base0, ours){
  if (on && Array.isArray(on.ops) && on.ops.length && window.redlineLayerOps && window.redlineOpsStructured){
    const theirs = ceWords(on.newText);
    if (window.redlineWholesale && ours !== theirs && redlineWholesale(theirs, ours)) return { wholesale: true, theirs };
    try{
      const ops = redlineLayerOps(on.ops, redlineOpsStructured(theirs, ours), { under: 'them', over: 'us' });
      if (ops) return { ops };
    }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarksPlanOf (1)', _);}
  }
  const base = ceWords(base0);
  if (ours === base) return null;
  try{
    const ops = window.redlineOpsStructured ? redlineOpsStructured(base, ours)
      : (window.redlineOps ? redlineOps(base, ours) : null);
    /* Stamped 'us' so the atoms and wrappers the walk draws wear our colour
       on a lone draft as they do on a stack (14 Sep 2026). */
    return ops ? { ops: ops.map(o => (o && o.op !== 'keep' && !o.who) ? Object.assign({}, o, { who: 'us' }) : o) } : null;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarksPlanOf (2)', _); return null; }
}
/* The walk. Every projected character is matched to the op that owns it; a
   struck op has no character of its own and becomes an atom at the point it
   was taken out; an added run becomes a wrapper round the characters it owns.
   The DOM is not touched until the whole walk has agreed with the projection
   — a disagreement anywhere draws nothing (false), never half a picture. */
function ceMarksDraw(box, units, plan){
  const doc = box.ownerDocument;
  const INS = window.REDLINE_INS_CLASS || 'hati-ins nego-ins';
  const DEL = window.REDLINE_DEL_CLASS || 'hati-del nego-del';
  const wrapper = who => { const el = doc.createElement('ins'); el.className = INS + (who ? ' rl-' + who : '');
    el.setAttribute(CE_MARK_ATTR, 'ins'); return el; };
  const atom = (text, who, under) => {
    const d = doc.createElement('del'); d.className = DEL + (who ? ' rl-' + who : ''); d.textContent = text;
    let el = d;
    if (under){ el = doc.createElement('ins'); el.className = INS + ' rl-' + under; el.appendChild(d); }
    el.setAttribute(CE_MARK_ATTR, 'del');
    /* what the run said when it was drawn: anything more is a reader's typing (ceMarksClear) */
    el.setAttribute(CE_MARK_WAS, text);
    return el;
  };
  const nodesOf = u => (u.nodes || []).filter(t => t && t.parentNode);
  /* ---- A REMOVED PARAGRAPH IS A REMOVED PARAGRAPH (Young reported it 15 Sep
     2026, twice: "when you press inside a clause with redlines, the paragraphs
     slightly separate from each other when they should not move at all") ----
     MEASURED on a clause of three sub-paragraphs with their ask striking the
     first. AT REST the sheet draws three blocks: the struck 8.1, then 8.2, then
     8.3. IN THE BOX the whole struck paragraph was landing INSIDE the next
     paragraph's marker gutter —

       <p class="rl-hang"><span class="rl-marker"><del>8.1 Term …\n</del>8.2 </span>Termination …

     — two blocks instead of three, with a paragraph of wording stuffed into a
     2.6em gutter. That is why the hanging indent collapsed, the wrapped lines
     went flush left and everything below the caret re-flowed: not a margin, a
     paragraph in the wrong element.
     THE CAUSE IS THE INSERTION POINT. A struck run is put back "where it was
     taken out", and where it was taken out is the start of a line, whose first
     text node is the marker span's. A run carrying a NEWLINE is not inline
     wording at all — it is one or more whole lines — so it is drawn as its own
     block, exactly as the at-rest renderer draws it, and the block count on
     screen is the same before the press and during it. */
  const BLOCKS = /^(P|LI|H1|H2|H3|H4|H5|H6|PRE|BLOCKQUOTE|DIV)$/;
  const blockOf = node => {
    let el = node && node.parentNode;
    while (el && el !== box && !BLOCKS.test(el.tagName || '')) el = el.parentNode;
    return (el && el !== box) ? el : null;
  };
  const delBlock = (text, who, under) => {
    const p = doc.createElement('p');
    const sp = (typeof window.redlineSplitMarker === 'function')
      ? redlineSplitMarker(text) : { marker: '', rest: text };
    p.className = 'rl-line rl-clause rl-line-del' + (sp.marker ? ' rl-hang' : '');
    if (sp.marker){
      const g = doc.createElement('span'); g.className = 'rl-marker';
      g.appendChild(atom(sp.marker + ' ', who, under));
      p.appendChild(g);
      p.appendChild(atom(String(sp.rest || '').replace(/^\s+/, ''), who, under));
    } else p.appendChild(atom(text, who, under));
    p.setAttribute(CE_MARK_ATTR, 'del');
    p.setAttribute(CE_MARK_WAS, p.textContent);
    return p;
  };
  /* A rewrite: everything in the box is ours, and their wording, struck, stands
     above it — the shape redlineReplacementHtml draws once it is filed. */
  if (plan.wholesale){
    const events = [];
    for (const u of units) for (const t of nodesOf(u)) if (t.data.trim()) events.push({ node: t, k: 0, k2: t.data.length, kind: 'wrap', el: wrapper('us'), seq: events.length });
    ceMarksApply(box, events);
    const blk = doc.createElement('p'); blk.className = 'rl-line rl-line-del';
    blk.appendChild(atom(plan.theirs, 'them'));
    blk.setAttribute(CE_MARK_ATTR, 'del');
    blk.setAttribute(CE_MARK_WAS, blk.textContent);
    box.insertBefore(blk, box.firstChild);
    return true;
  }
  const ops = (plan.ops || []).filter(o => o && o.text);
  let oi = 0, off = 0, seq = 0;
  const events = [];
  const dels = () => { const out = []; while (oi < ops.length && ops[oi].op === 'del'){ out.push(ops[oi]); oi++; off = 0; } return out; };
  const take = () => {
    if (oi >= ops.length) return null;
    const o = ops[oi]; off++;
    if (off >= o.text.length){ oi++; off = 0; }
    return o;
  };
  const atomsAt = (node, k, edge) => {
    for (const d of dels()){
      if (edge && /\n/.test(d.text)){
        const anchor = blockOf(node);
        const lines = String(d.text).split('\n').filter(x => x.trim());
        if (anchor && lines.length){
          for (const ln of lines)
            events.push({ kind: 'block', anchor, edge, el: delBlock(ln, d.who, d.under), seq: seq++ });
          continue;
        }
      }
      events.push({ node, k, kind: 'atom', el: atom(d.text, d.who, d.under), seq: seq++ });
    }
  };
  for (let ui = 0; ui < units.length; ui++){
    const u = units[ui];
    const nodes = nodesOf(u);
    if (!nodes.length) return false;
    /* The line's raw characters, and which of them the projection keeps: the
       reader's folding — every whitespace run one space, none at either end. */
    const raw = [];
    for (const t of nodes) for (let k = 0; k < t.data.length; k++) raw.push({ t, k, ws: /\s/.test(t.data[k]), emit: false });
    let seenWord = false, inRun = false;
    for (const ch of raw){
      if (ch.ws){ if (!inRun && seenWord) ch.emit = true; inRun = true; }
      else { ch.emit = true; seenWord = true; inRun = false; }
    }
    for (let i = raw.length - 1; i >= 0 && raw[i].ws; i--) raw[i].emit = false;
    const emitted = raw.filter(ch => ch.emit);
    const line = emitted.map(ch => ch.ws ? ' ' : ch.t.data[ch.k]).join('');
    if (line !== u.text) return false;
    const first = emitted[0] || raw[0] || null;
    /* The regenerated marker of a list item: projected, not in the DOM. */
    for (let i = 0; i < u.prefix.length; i++){
      atomsAt(first.t, first.k, 'start');
      if (!take()) return false;
    }
    let curOp = null, runStart = null, runEnd = null;
    const closeRun = () => {
      if (curOp && curOp.op === 'ins' && runStart)
        events.push({ node: runStart.t, k: runStart.k, k2: runEnd.k + 1, kind: 'wrap', el: wrapper(curOp.who), seq: seq++ });
      curOp = null; runStart = null; runEnd = null;
    };
    let atStart = true;
    for (const ch of raw){
      if (ch.emit){
        atomsAt(ch.t, ch.k, atStart ? 'start' : null);
        atStart = false;
        const o = take(); if (!o) return false;
        if (!curOp || o !== curOp || ch.t !== runStart.t){ closeRun(); curOp = o; runStart = ch; }
      }
      if (curOp && ch.t === runStart.t) runEnd = ch;
    }
    closeRun();
    /* The break after this line: a struck run due there sits after the line's
       last character. */
    const last = raw[raw.length - 1];
    if (ui < units.length - 1){
      atomsAt(last.t, last.k + 1, 'end');
      if (!take()) return false;
    } else {
      atomsAt(last.t, last.k + 1, 'end');
    }
  }
  if (oi < ops.length) return false;
  ceMarksApply(box, events);
  return true;
}
/* The events land last-first, so an index into a text node still means what
   it meant when the walk recorded it: a split at k leaves [0,k) where it was.
   At one index a wrapper is made BEFORE an atom is placed, and the atom then
   goes before the wrapper — the old wording before the new, the order the
   ops keep. */
function ceMarksApply(box, events){
  /* A REMOVED PARAGRAPH IS ITS OWN BLOCK, and it is placed against the block it
     stood beside rather than against a text node — nothing here splits or
     renumbers a text node, so the per-node walk below still means what it meant
     when it was recorded. Several removed lines against one anchor keep their
     order; at a line's END they follow the block, at a line's START they lead
     it, which is where they stood in the wording. */
  const blocks = events.filter(ev => ev.kind === 'block');
  const after = new Map();
  for (const ev of blocks){
    const a = ev.anchor; if (!a || !a.parentNode) continue;
    if (ev.edge === 'end'){
      const at = after.get(a) || a;
      a.parentNode.insertBefore(ev.el, at.nextSibling);
      after.set(a, ev.el);
    } else a.parentNode.insertBefore(ev.el, a);
  }
  const byNode = new Map();
  for (const ev of events){
    if (ev.kind === 'block') continue;
    if (!byNode.has(ev.node)) byNode.set(ev.node, []);
    byNode.get(ev.node).push(ev);
  }
  byNode.forEach((list, node) => {
    list.sort((a, b) => (b.k - a.k) || ((a.kind === 'wrap' ? 0 : 1) - (b.kind === 'wrap' ? 0 : 1)) || (a.seq - b.seq));
    const wrappedAt = new Map();
    for (const ev of list){
      if (!node.parentNode) return;
      if (ev.kind === 'wrap'){
        let mid = node;
        if (ev.k2 < node.data.length) node.splitText(ev.k2);
        if (ev.k > 0) mid = node.splitText(ev.k);
        mid.parentNode.insertBefore(ev.el, mid); ev.el.appendChild(mid);
        wrappedAt.set(ev.k, ev.el);
        continue;
      }
      const w = wrappedAt.get(ev.k);
      if (w){ w.parentNode.insertBefore(ev.el, w); continue; }
      if (ev.k >= node.data.length){ node.parentNode.insertBefore(ev.el, node.nextSibling); continue; }
      const tail = ev.k > 0 ? node.splitText(ev.k) : node;
      tail.parentNode.insertBefore(ev.el, tail);
    }
  });
}
/* The paint, whole: the caret remembered, the old paint taken off, the
   projection read off the box, the picture drawn, the caret put back. True
   where the box now shows its marks (or has none to show); false where the
   painter could not own the box and the caller must draw the reading under it. */
function ceMarksPaint(o = {}){
  if (!clauseEditorOpen() || !ceIsTyping()) return false;
  return ceMarksPaintBox(_ceQ('#ce-clausebody'), { on: ceStacksOn(), base: _ceBase }, o);
}
/* ---- WHAT A CLICK-TO-TYPE BOX ON THE NEGOTIATE PAPER STANDS ON (Young, 9 Oct
   2026, change 5) ---- This page's own readings, asked for one clause without
   opening the page: what stands, the lead change, the draft it proposes, the
   ask a counter would stand on, and whether the clause is under deletion. The
   page's state is borrowed for the one synchronous read and put back; while the
   page is open it owns that state and nothing is borrowed. */
function ceInlineSeed(c, clauseId, side){
  if (!c || !clauseId || _ceClauseId) return null;
  const was = { c: _ceC, o: _ceOpts, l: _ceLead, b: _ceBase, n: _ceNew };
  _ceC = c; _ceClauseId = String(clauseId); _ceNew = null;
  _ceOpts = { side: side === 'counterparty' ? 'counterparty' : 'owner' };
  try{
    if (!ceClause()) return null;
    /* A clause WE proposed is revised through its own path (negoReviseInsert):
       the paper hands it to this page instead. */
    if (ceIsProposed()) return { clauseId: String(clauseId), proposed: true };
    _ceBase = ceStanding();
    _ceLead = ceLeadChange('');
    return { clauseId: String(clauseId), side: ceSide(), base: _ceBase, text: ceWordingOf(_ceLead),
      lead: _ceLead, on: ceStacksOn(), under: ceUnderDeletion() };
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceInlineSeed', _); return null; }
  finally { _ceC = was.c; _ceClauseId = null; _ceOpts = was.o; _ceLead = was.l; _ceBase = was.b; _ceNew = was.n; }
}
/* THE ONE PAINTER, for any box: this page's, and the Negotiate paper's
   click-to-type box (change 5). `seed` names what the draft stands on. */
function ceMarksPaintBox(box, seed, o = {}){
  if (!box || !seed || typeof window._lineUnits !== 'function') return false;
  let caret = o.caret != null ? o.caret : (o.fresh ? null : ceCaretSave(box));
  /* the caret inside a struck run is in words the clear will put back beside it */
  let inAtom = false;
  try{ const s = window.getSelection(); inAtom = !!(s && s.rangeCount && box.contains(s.focusNode) && ceAtomAt(s.focusNode)); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarksPaintBox (1)', _); inAtom = false; }
  const kept = ceMarksClear(box);
  if (kept && inAtom && o.caret == null && !o.fresh) caret = kept.after;
  let drawn = false;
  try{
    const units = _lineUnits(box);
    if (units.length && !units.some(u => u.opaque)){
      const ours = units.map(u => u.line).join('\n');
      const plan = ceMarksPlanOf(seed.on || null, seed.base || '', ours);
      drawn = !plan ? true : ceMarksDraw(box, units, plan);
      if (!drawn) ceMarksClear(box);
    }
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarksPaintBox (2)', _); ceMarksClear(box); drawn = false; }
  ceCaretRestore(box, caret);
  return drawn;
}
/* Marks into the box where the painter can own it; the reading under the box
   where it cannot. One call for the mount and for every beat after a keystroke. */
function ceMarksMount(o){
  let ok = false;
  try{ ok = ceMarksPaint(o || {}); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarksMount (1)', _); ok = false; }
  try{ ceSpellMark(false); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarksMount (2)', _);}
  if (!ok){ ceTwinPaint(); return; }
  const twin = _ceQ('#ce-twin');
  if (twin) twin.remove();
}
function ceMarksSchedule(){
  if (_ceMarksTimer) clearTimeout(_ceMarksTimer);
  _ceMarksTimer = setTimeout(() => {
    _ceMarksTimer = null;
    try{ ceMarksMount(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarksSchedule (1)', _);}
    try{ cePaintStat(ceDraftNow()); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarksSchedule (2)', _);}
    try{ ceRenderScope(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarksSchedule (3)', _);}
  }, CE_MARKS_MS);
}
/* ---- A STRUCK RUN IS NOT NON-EDITABLE, AND THAT IS DELIBERATE ----
   A contenteditable="false" island inside an editable box is what the browser
   drags as an OBJECT when a press lands on it, so a highlight begun on a
   struck word never became a highlight at all (measured on clause-editor-verify
   21: the drag from the paragraph's edge started on the atom and selected
   nothing), and a writing-bar press wrote its marker INTO the island (19c).
   The atoms are ordinary elements the caret crosses and a drag selects; what
   keeps them the record's rather than the reader's is the beforeinput wall
   below and the key step here. A struck run a selection swallows is back at
   the next paint — the record holds it. */
/* Which struck run the point sits in, if any. */
/* True where the keystroke was spent: a selection that covers at least one
   struck run loses only its live words; the struck runs are left standing. */
function ceSpanOverAtoms(box, sel, ev){
  const it = String((ev && ev.inputType) || '');
  if (!/^(insert|delete)/.test(it)) return false;
  let r;
  try { r = sel.getRangeAt(0); } catch (_) { globalThis.hatiQuiet?.('views/clauseeditor:ceSpanOverAtoms (1)', _); return false; }
  if (!box.contains(r.commonAncestorContainer)) return false;
  const atoms = Array.from(box.querySelectorAll(`[${CE_MARK_ATTR}="del"]`))
    .filter(a => { try { return r.intersectsNode(a); } catch (_) { globalThis.hatiQuiet?.('views/clauseeditor:ceSpanOverAtoms (2)', _); return false; } });
  if (!atoms.length) return false;
  ev.preventDefault();
  const start = r.startContainer, startOff = r.startOffset;
  const live = ceLiveTextNodes(box).filter(n => { try { return r.intersectsNode(n); } catch (_) { globalThis.hatiQuiet?.('views/clauseeditor:ceSpanOverAtoms (3)', _); return false; } });
  let anchor = null, anchorOff = 0;
  for (const n of live){
    const from = (n === r.startContainer) ? r.startOffset : 0;
    const to = (n === r.endContainer) ? r.endOffset : n.data.length;
    if (to > from) n.deleteData(from, to - from);
    if (!anchor){ anchor = n; anchorOff = from; }
  }
  try {
    const at = document.createRange();
    const inAtom = ceAtomAt(start);
    if (anchor && !ceAtomAt(anchor)) at.setStart(anchor, Math.min(anchorOff, anchor.data.length));
    else if (inAtom) at.setStartAfter(inAtom);
    else at.setStart(start, startOff);
    at.collapse(true);
    sel.removeAllRanges(); sel.addRange(at);
  } catch (_) { globalThis.hatiQuiet?.('views/clauseeditor:ceSpanOverAtoms (4)', _);}
  if (/^insert/.test(it) && ev.data != null){
    try { document.execCommand('insertText', false, ev.data); } catch (_) { globalThis.hatiQuiet?.('views/clauseeditor:ceSpanOverAtoms (5)', _);}
  } else {
    try { box.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) { globalThis.hatiQuiet?.('views/clauseeditor:ceSpanOverAtoms (6)', _);}
  }
  return true;
}
/* THE WALL, for any box whose marks ceMarksPaintBox drew — this page's and
   the Negotiate paper's click-to-type box (change 5): nothing is typed into a
   struck run, and a selection across struck words loses only its live words. */
function ceAtomWall(box, ev){
  const sel = (typeof window.getSelection === 'function') ? window.getSelection() : null;
    /* ---- TYPING OVER A SELECTION THAT CROSSES STRUCK WORDS (the owner's
       list, 27 Sep 2026) ----
       The browser deleted the whole selection, struck runs included, and they
       came back only at the next paint — so the other side's struck words
       vanished for a moment under the reader's hand. The live words in the
       selection go; the struck runs stay where they are; the typed text lands
       where the selection began. */
    if (box && sel && sel.rangeCount && !sel.isCollapsed && ceSpanOverAtoms(box, sel, ev)) return false;
    if (!box || !sel || !sel.rangeCount || !sel.isCollapsed) return false;
    /* ---- A LETTER TYPED AT A STRUCK RUN'S END GOES BESIDE IT, PUT THERE BY
       HaTi (26 Oct 2026, flag C of the flow report) ----
       Moving the caret "after the run" and letting the browser insert was not
       enough: some Chromium builds (GitHub's runner's) take a point just after
       an inline element as the END OF ITS TEXT and type into the run — and the
       next paint of the marks took the words away. So where the caret is in a
       run, or just after an inline one, the letters are written into live text
       after it here, and the box is told it changed, as any keystroke does. */
    if (ev && ev.inputType === 'insertText' && ev.data != null && ceAtomWriteBeside(box, sel, ev.data)){
      ev.preventDefault();
      try{ box.dispatchEvent(new Event('input', { bubbles: true })); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceAtomWall (1)', _);}
      return true;
    }
    const atom = ceAtomAt(sel.anchorNode);
    if (!atom || !box.contains(atom)) return false;
    try{
      const r = document.createRange(); r.setStartAfter(atom); r.collapse(true);
      sel.removeAllRanges(); sel.addRange(r);
    }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceAtomWall (2)', _); return false; }
    if (/^delete/.test(String(ev.inputType || ''))){ ev.preventDefault(); return false; }
    if (ev.inputType === 'insertText' && ev.data != null){
      ev.preventDefault();
      try{ document.execCommand('insertText', false, ev.data); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceAtomWall (3)', _);}
    }
  return true;
}
function ceAtomAt(node){
  const el = node ? (node.nodeType === 1 ? node : node.parentElement) : null;
  return (el && el.closest) ? el.closest(`[${CE_MARK_ATTR}="del"]`) : null;
}
/* The inline struck run the collapsed point sits in, or ends just after — the
   left-hand neighbour walk ceAtomSkipIn does for Backspace. A run drawn as its
   own paragraph is not inline and is left to the ordinary path. */
function ceAtomLeftOf(box, node, off){
  const inside = ceAtomAt(node);
  if (inside) return box.contains(inside) ? inside : null;
  let nb = null;
  if (node.nodeType === 3){
    /* only spaces between the run and the caret still count as "just after":
       a space at a line's end is not drawn, and Chromium then takes the point
       after it as the end of the run's text (measured: " Kept." typed after a
       run put the space beside it and the K inside it) */
    if (off > 0 && !/^\s*$/.test(node.data.slice(0, off))) return null;
    let n = node;
    while (n && n !== box && !n.previousSibling) n = n.parentNode;
    if (!n || n === box) return null;
    nb = n.previousSibling;
  } else {
    nb = node.childNodes[off - 1] || null;
    if (!nb) return null;
  }
  let leaf = nb;
  while (leaf && leaf.nodeType === 1 && !_ceIsAtom(leaf) && leaf.childNodes.length) leaf = leaf.lastChild;
  const atom = _ceIsAtom(leaf) ? leaf : (leaf && leaf.parentElement ? ceAtomAt(leaf) : null);
  return (atom && box.contains(atom)) ? atom : null;
}
/* Write `text` into live text just after the struck run at the caret; the
   caret ends after it. False where there is no inline run there. */
function ceAtomWriteBeside(box, sel, text){
  const atom = ceAtomLeftOf(box, sel.anchorNode, sel.anchorOffset);
  if (!atom || !atom.parentNode || /^(P|DIV|LI|H[1-6]|BLOCKQUOTE|PRE)$/.test(atom.tagName || '')) return false;
  const doc = box.ownerDocument || document;
  try{
    const node = sel.anchorNode, off = sel.anchorOffset;
    let t, at;
    /* the caret already in live text after the run (only spaces before it): write there */
    if (node.nodeType === 3 && !ceAtomAt(node)){ t = node; t.insertData(off, text); at = off + text.length; }
    else {
      t = atom.nextSibling;
      if (t && t.nodeType === 3 && !ceAtomAt(t)) t.insertData(0, text);
      else { t = doc.createTextNode(text); atom.parentNode.insertBefore(t, atom.nextSibling); }
      at = text.length;
    }
    const r = doc.createRange(); r.setStart(t, at); r.collapse(true);
    sel.removeAllRanges(); sel.addRange(r);
    return true;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceAtomWriteBeside', _); return false; }
}
/* Backspace before a struck run and Delete after it step the caret across it,
   as Word does; a caret INSIDE one steps out on the side the key deletes
   towards. True where the key was spent on the step. */
function ceAtomSkip(dir){ return ceAtomSkipIn(_ceQ('#ce-clausebody'), dir); }
function ceAtomSkipIn(box, dir){
  const sel = (typeof window.getSelection === 'function') ? window.getSelection() : null;
  if (!box || !sel || !sel.rangeCount || !sel.isCollapsed || !box.contains(sel.anchorNode)) return false;
  const node = sel.anchorNode, off = sel.anchorOffset;
  const inside = ceAtomAt(node);
  if (inside && box.contains(inside)){
    try{
      const r = document.createRange();
      if (dir < 0) r.setStartBefore(inside); else r.setStartAfter(inside);
      r.collapse(true); sel.removeAllRanges(); sel.addRange(r);
      return true;
    }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceAtomSkipIn (1)', _); return false; }
  }
  const side = n => (dir < 0 ? n.previousSibling : n.nextSibling);
  let nb = null;
  if (node.nodeType === 3){
    if (dir < 0 ? off > 0 : off < node.data.length) return false;
    let n = node;
    while (n && n !== box && !side(n)) n = n.parentNode;
    if (!n || n === box) return false;
    nb = side(n);
  } else {
    nb = dir < 0 ? node.childNodes[off - 1] : node.childNodes[off];
    if (!nb){
      let n = node;
      while (n && n !== box && !side(n)) n = n.parentNode;
      if (!n || n === box) return false;
      nb = side(n);
    }
  }
  let leaf = nb;
  while (leaf && leaf.nodeType === 1 && !_ceIsAtom(leaf) && leaf.childNodes.length) leaf = dir < 0 ? leaf.lastChild : leaf.firstChild;
  const atom = _ceIsAtom(leaf) ? leaf
    : (leaf && leaf.parentElement && leaf.parentElement.closest ? leaf.parentElement.closest(`[${CE_MARK_ATTR}="del"]`) : null);
  if (!atom || !box.contains(atom)) return false;
  try{
    const r = document.createRange();
    if (dir < 0) r.setStartBefore(atom); else r.setStartAfter(atom);
    r.collapse(true); sel.removeAllRanges(); sel.addRange(r);
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceAtomSkipIn (2)', _); return false; }
  return true;
}
/* The draft as the box says it now — the live wording while typing, the
   record's draft otherwise. What every reading of "the lines" compares a
   highlight against (the 14 Sep fault: a highlight of words just typed was
   refused against the draft as it stood at the last pull). */
function ceDraftNow(){
  if (!ceIsTyping()) return _ceText;
  const box = _ceQ('#ce-clausebody');
  if (!box) return _ceText;
  try{ const raw = ceBoxHtml(box); return window.sanitizeRich ? sanitizeRich(raw) : raw; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceDraftNow', _); return _ceText; }
}
function cePaintStat(draft){
  const el = _ceQ('#ce-stat');
  if (el) el.innerHTML = ceStatHtml(draft);
}
function ceRenderReadBar(){
  const bar = _ceQ('#ce-readbar');
  if (bar && window.rlReadSegsHtml){
    const stat = ceStatHtml();
    /* The chips sit INSIDE the running +N -N rather than outside it: that
       readout is where the reader's eye already goes for what their typing is
       doing, and moving it would cost more than the row gains. */
    bar.innerHTML = rlReadSegsHtml() + `<span class="g"></span>`
      + `<span class="ce-stat" id="ce-stat">${stat}</span>`
      + ceZoomHtml();
  }
  const band = _ceQ('#ce-band');
  if (band) band.innerHTML = window.rlReadNoticeHtml ? rlReadNoticeHtml({ on: true }) : '';
}
/* ---- ZOOM, AND WHY IT IS NOT A FONT SIZE ----
   The size box on the toolbar sets the size of the WORDS and stores it in the
   contract: the other side sees it and so does the signed PDF. This changes how
   big the page looks to THIS READER and nothing in the document. Both exist in
   Word for the same reason they exist here, and the percentage is what keeps
   them apart on screen.

   THE SAME ZOOM AS EVERY OTHER PAPER (owner, 13 Oct 2026: "all papers should
   be uniform with regard to the zoom control"). This page drew its own
   smaller "− 100% +" that forgot itself on every visit; it is now the one
   control (rlTypeStepHtml) and the one remembered value (rlDocZoom), so the
   page opens at the size the reader chose on Home or Negotiate. */
function ceZoomHtml(){
  return window.rlTypeStepHtml ? rlTypeStepHtml() : '';
}
/* The paper's own scale, written where the sheet reads it. A CSS variable
   rather than a repaint: the reader's place, their caret and their selection
   all survive a zoom, which is what makes it feel like Word's. */
function ceApplyZoom(){
  /* ON THE WRAPPER, not on the scroller inside it: .rl-doc is the PARENT of
     #ce-doc, so a variable written on the child never reaches the rule that
     reads it — measured, the readout moved and the paper did not. */
  const wrap = _ceQ('.ce-paperwrap');
  /* the paper's one factor (100% is what 90% was, RL_ZOOM_BASE) */
  const f = window.rlDocZoomFactor ? rlDocZoomFactor() : '1';
  if (wrap) wrap.style.setProperty('--ce-zoom', String(f));
}

/* A clause's text carries ONE SUB-PARAGRAPH PER LINE, and that is what the
   document builder reads back into real numbering at filing time. So the
   editor shows and returns lines, never one run-together paragraph. */
function ceLinesHtml(text){
  const lines = String(text == null ? '' : text).split(/\n/);
  const out = lines.map(l => `<p>${_cee(l) || '<br>'}</p>`).join('');
  return out || '<p><br></p>';
}
/* ---- THE HEADING WHEN NOBODY IS TYPING IN IT ----
   The same three answers the wording gives, so the clause's name and its words
   never disagree about which reading is on screen. Nothing is drawn where the
   draft proposes the name the clause already has — that is not a rename, and a
   struck heading over an identical one would be the page inventing a change. */
function ceHeadReadHtml(){
  const from = _ceHeadBase, to = _ceHead;
  const hn = (window.rlHeadNumHtml ? rlHeadNumHtml : (x => x));
  if (!to || to === from) return `<h4 class="rl-clause-h">${hn(_cee(from))}</h4>`;
  const mode = (window.rlReadMode ? rlReadMode() : 'marks');
  if (mode === 'agreed') return `<h4 class="rl-clause-h">${hn(_cee(from))}</h4>`;
  if (mode === 'proposed') return `<h4 class="rl-clause-h">${hn(_cee(to))}</h4>`;
  return `<h4 class="rl-clause-h">${from
    ? `<span class="nego-del">${_cee(from)}</span> ` : ''}<span class="nego-ins">${_cee(to)}</span></h4>`;
}
/* ---- WHAT IS IN THE BOXES, TAKEN ONTO ONE STEP ----
   IT PULLS BOTH HALVES, and that is why the heading did not get a puller of
   its own: this function is called from about ten places — the bar, the
   pencil, the reading tabs, Save, blur — and a second one would have had to be
   remembered at every one of them. A draft is the wording AND the clause's
   name; taking them onto one step is what makes Undo put the pair back
   together rather than half of it.

   THE NAME IS TEXT, NEVER MARKUP: a heading is a citation string and the
   document model writes it with textContent, so markup a paste brought in
   would be thrown away on the way to the record and the box would be lying
   about what it holds. The WORDING is sanitised rather than flattened, exactly
   as the clause panel's editor does it — reading textContent there is what used
   to throw the reader's bold and bullets away on every keystroke. */
/* `opts.repaint` FORCES the paper to be rebuilt. The sanitiser's own signal
   below catches a paste; it cannot catch a press of the writing bar's four
   SHAPE tools, because what those move is a marker and a step class that the
   allow-list keeps exactly as written — nothing to correct, and the paper still
   owes the reader the marker in its gutter. */
function cePullText(opts){
  if (!ceIsTyping()) return;
  /* SOMEBODY IS TYPING IN THIS CLAUSE, so the lock's stamp moves with them.
     IN MEMORY ONLY and therefore free — the beat above is what carries it to
     the other browser, and a save on every blur would be a save on every
     keystroke's worth of hesitation. */
  try{ if (ceSide() === 'owner' && window.clauseLockKeep) clauseLockKeep(_ceC, _ceClauseId); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:cePullText', _);}
  const box = _ceQ('#ce-clausebody');
  const headBox = _ceQ('#ce-clausehead');
  let next = _ceText;
  /* ---- DID THE SANITISER HAVE TO CORRECT THE BOX? ----
     Almost never, and that is what makes it a useful signal. MEASURED in a real
     browser: a freshly rendered box is already clean, and stays clean through
     ordinary typing INCLUDING pressing Enter for a new paragraph. It goes true
     when somebody pastes markup the allow-list will not keep — and that is
     exactly the case where the box on screen is showing something the record
     will not, so the paper is owed a repaint. Everywhere else the repaint is
     pure cost, and see ceApply for what that cost turned out to be. */
  let corrected = false;
  if (box){
    const raw = ceBoxHtml(box);
    next = window.sanitizeRich ? sanitizeRich(raw) : raw;
    corrected = next !== raw;
  }
  const nextHead = headBox
    ? String(headBox.textContent || '').replace(/\s+/g, ' ').trim() : _ceHead;
  const headMoved = nextHead !== _ceHead;
  if (next === _ceText && !headMoved) return;
  _ceHead = nextHead;
  /* QUIET (11 Sep 2026): the reader typed these words themselves, and
     "Applied to the wording below" was their own act read back to them — and
     it was spoken on the BLUR a mousedown causes, which is what grew the
     toolbar row under the pencil (see .ce-say). Every other speaker of that
     sentence — a card's Apply, a playbook standard, a passage rewritten in
     place — is untouched. */
  ceApply(next, (headMoved && next === _ceText) ? _cet('ce_step_named') : _cet('ce_step_typed'),
    { keepView: true, headMoved, repaint: corrected || !!(opts && opts.repaint), quiet: true });
}

function ceRenderFoot(){
  if (!clauseEditorOpen()) return;
  /* A spelling list about a draft that has since moved is about words that are
     no longer there — see ceSaveChecked. */
  if (_ceSpellList.length && _ceSpellFor !== ceSpellKey()){
    _ceSpellList = []; _ceSpellFor = null;
    const sp = _ceQ('#ce-spell'); if (sp) sp.innerHTML = '';
  }
  /* THE FOOT READS THE BOX AS TYPED (13 Nov 2026, the editor's audit): it is painted on every keystroke, and its
     sentence was asked of the stored draft, which only follows the box on a blur. So while the reader typed it
     went on saying "No changes yet" beside a live Save. One reading of the box, for the sentence and the button. */
  const now = ceBoxNow();
  const txNow = now ? now.text : _ceText, hdNow = now ? now.head : _ceHead;
  const moved = txNow !== _ceBase || hdNow !== _ceHeadBase;
  /* ---- THE ACTS STAND DOWN WITH THE CARET (Phase 4) ----
     A page whose band says "This page is not editable" over a live Save button
     is a page arguing with itself. Undo, Discard and File all act on the draft,
     and the reading that refuses the caret refuses them for the same reason —
     the reader cannot see what they would be committing, because the marks are
     off. GREYED, NOT HIDDEN, with the reason on the hover: this page can know
     before the press, which is the product's own rule for exactly that, and the
     way forward is on the band directly above the paper.
     The cost is one press — go back to Redlined and file from the reading that
     shows you what you are filing — and it is the honest one. */
  const live = ceEditableReading();
  const draft = _ceQ('#ce-draft');
  const keeps = ceKeepsStanding(now);
  /* ONLY WHAT IS TRUE (owner, 13 Nov 2026: the foot said "Draft saved at 01:51" over a redline already filed, and
     the way out then said it was not filed). Nothing on this page is saved until Save files it, so a draft says
     "Not filed yet"; and the wording of our own change, opened and not touched, says what it is: filed. */
  const asOpened = txNow === _ceOpenText && hdNow === _ceOpenHead;
  /* a clause we proposed is its own standing wording (never "moved"), and is filed all the same */
  const filedSame = asOpened && ceLeadIsOurs();
  /* and the other side's open change, opened and not touched, is theirs: nothing of ours exists yet */
  const theirsOpen = asOpened && moved && !filedSame && !!(_ceLead && _ceLead.id && _ceLead.authorSide !== ceSide() && _ceLead.status === 'pending');
  /* their page shows no change numbers (ceFiledName): the same three sentences without one */
  const seatKey = k => (ceSide() === 'counterparty' ? k + '_t' : k);
  if (draft) draft.innerHTML = filedSame
    ? _cee(_cet(seatKey('ce_filed_same'), { id: _ceLead.id }))
    : theirsOpen
    ? _cee(_cet(seatKey('ce_theirs_open'), { id: _ceLead.id }))
    : moved
    ? _cet('ce_draft_unfiled', { at: `<b>${_cee(_ceSavedAt || ceNowHm())}</b>` })
    : _cee(keeps ? _cet('ce_keeps_standing')
      /* the box put back to what stands while our own change is on file: "No changes yet" was untrue, and the
         act that takes a change back is the row's Discard */
      : (ceLeadIsOurs() && !asOpened) ? _cet(seatKey('ce_back_to_stands'), { id: _ceLead.id }) : _cet('ce_no_changes_yet'));
  const undo = _ceQ('#ce-undo');
  if (undo){
    undo.disabled = _ceStep === 0 || !live;
    if (live) undo.removeAttribute('title'); else undo.setAttribute('title', _cet('ce_reading_only'));
  }
  /* ---- AND WHO IS WAITING FOR THIS CLAUSE (idea 12, 4 Oct 2026) ----
     js/clauselock.js is the one reading, and it answers nothing where the
     clause is not yours or nobody has asked — so this is empty on every
     ordinary sitting. PATCHED IN PLACE for the reason the note below gives
     about the two buttons: a row rewritten under a reader's finger is a dead
     press. */
  const wait = _ceQ('#ce-waiting');
  if (wait){
    let rows = [];
    try{ rows = (window.clauseLockMineWaiting && _ceC && _ceClauseId)
      ? clauseLockMineWaiting(_ceC, _ceClauseId) : []; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRenderFoot (1)', _); rows = []; }
    const line = (rows.length && window.clauseLockWaitingLine) ? clauseLockWaitingLine(rows) : '';
    wait.innerHTML = line
      ? `<span class="ce-wait"><span class="ce-wait-k">${_cee(line)}</span>
          <button type="button" class="ce-wait-go" data-ce-act="handover"
            title="${_ceea(_cet('cl_hand_title', { who: String(rows[0].name || '') }))}">${_cee(_cet('cl_hand_over'))}</button>
        </span>` : '';
  }
  ceRenderRiskFoot();
  const foot = _ceQ('#ce-railfoot');
  if (!foot) return;
  /* ---- PATCHED IN PLACE, NEVER REWRITTEN (owner-reported 30 Aug 2026) ----
     "I have to click multiple times in order for the redlines to be filed."
     REPRODUCED in a real browser before it was touched: type in the clause,
     press File as a change ONCE, and nothing happens; press it again and it
     files. The cause is here. A press is a mousedown and a mouseup, and the
     browser only calls it a click if both land on the same element — so
     rewriting this row on the blur that the mousedown itself causes replaced
     the button under the reader's finger, and the mouseup landed on a button
     that had never been pressed. Nothing failed and nothing logged; from the
     reader's chair it is simply a dead button.

     So this row keeps its two buttons for the life of the page and only their
     state moves. It is the settings page's own rule — that screen answers a
     selection by patching in place rather than re-rendering — applied to the
     one row on this page that is pressed while the caret is still in the text.
     THE LABEL IS WRITTEN AS textContent rather than as markup: it is a name,
     never a fragment, and that is also what keeps the element identity the fix
     rests on. */
  /* ---- ONE FOOT: ‹ k of n › AND SAVE (Young, 10 Oct 2026, "one Copilot
     panel") ---- the walk on the left moves between the tab's items without
     saving (Skip is gone); Save on the right files and, on a walk, opens the
     next item. The foot's Discard is gone: Undo and the leave question already
     cover the reader's own typing. */
  let save = foot.querySelector('[data-ce-act="save"]');
  let walk = foot.querySelector('.ce-walk');
  if (!save || !walk){
    foot.innerHTML = '<span class="ce-walk"><button type="button" data-ce-act="walk-prev"></button>'
      + '<span class="k" aria-live="polite"></span><button type="button" data-ce-act="walk-next"></button></span>'
      + '<span class="g"></span><button type="button" class="p" data-ce-act="save"></button>';
    save = foot.querySelector('[data-ce-act="save"]');
    walk = foot.querySelector('.ce-walk');
  }
  const w = ceWalkNow();
  walk.hidden = !w;
  if (w){
    const prev = walk.querySelector('[data-ce-act="walk-prev"]'), next = walk.querySelector('[data-ce-act="walk-next"]'), k = walk.querySelector('.k');
    const kw = w.asks ? (w.k ? _cet('ce_walk_asks_of', { k: w.k, n: w.n }) : _cet('ce_walk_asks_none', { n: w.n }))
      : w.k ? _cet('ce_walk_of', { k: w.k, n: w.n }) : _cet('ce_walk_none', { n: w.n });
    if (k.textContent !== kw) k.textContent = kw;
    prev.textContent = '\u2039'; next.textContent = '\u203a';
    prev.setAttribute('aria-label', _cet('ce_walk_prev')); prev.title = _cet('ce_walk_prev');
    next.setAttribute('aria-label', _cet('ce_walk_next')); next.title = _cet('ce_walk_next');
    prev.disabled = !w.prev; next.disabled = !w.next;
  }
  ceCardActsPaint();
  const label = (_ceSpellList.length && _ceSpellFor === ceSpellKey()) ? _cet('spl_save_as_written')
    : (_cePrep && _cePrep.inBox) ? _cet('ce_save_counter')
    : _ceLead ? _cet('ce_save_to', { id: _ceLead.id }) : _cet('ce_file_as_change');
  /* FILE · NEXT › (the Dossier L+S, step 4, as drawn): on a walk with another clause after this one, the black button says
     that filing moves on — ceSaveAndOn already files, then opens the next; the words now say so */
  const wNext = (typeof w !== 'undefined' && w && w.k && w.k < w.n) ? w : null;
  /* THE EDITOR AS A TAB: filing moves on to the paper's next clause (ceSaveAndOn), so its button says so too */
  const labelNext = (wNext || (ceTabbed() && ceTabNextId())) && !(_ceSpellList.length && _ceSpellFor === ceSpellKey()) ? label + ' \u00b7 ' + _cet('ce_then_next') : label;
  /* ---- THE TWO BUTTONS ANSWER TWO DIFFERENT QUESTIONS ----
     DISCARD asks "has the wording moved from what STANDS in the contract" —
     that is what it puts back, so that is what it is live for.
     FILE asks "is there anything the RECORD does not already hold", which is
     clauseEditorDirty's own question. They were both on `moved`, which was
     right while filing closed the page: with the page staying open a
     just-filed draft still differs from what stands, so File would have sat
     there live over a press the funnel refuses as proposing nothing. Now it
     greys the moment the record catches up with the box, which is the same
     rule this product applies everywhere — grey where it can know before the
     press. */
  /* ASKED OF THE BOX AS IT STANDS, typed words included (ceBoxNow), with the
     same two questions: Discard is live where the words differ from what
     STANDS; File where they also differ from what the record holds. */
  const anyToFile = ceCanFile(now);
  [[save, labelNext, anyToFile]].forEach(([b, word, on]) => {
    if (!b) return;
    b.disabled = !(on && live);
    /* THE NOTE COMES AT SAVE, and the control says so (round four, item 7,
       the owner's (b)): a Copilot card's Apply moves wording into the box;
       Save is the one act that files, and the note drawer opens on the
       filing. Said on the control's hover, no band. */
    if (!live) b.setAttribute('title', _cet('ce_reading_only'));
    else if (b === save && ceKeepsStanding(now)) b.setAttribute('title', _cet('ce_save_rejects', { id: _ceLead.id }));
    /* "Saves into CHG-…" only where that is what Save does: over THEIR change it files our counter to it, and the
       hover named their change as the one being saved into (13 Nov 2026, the editor's audit) */
    else if (b === save) b.setAttribute('title', (!_ceLead ? ''
      : (ceLeadIsOurs() ? _cet('ce_save_to_long', { id: _ceLead.id })
        : _ceLead.authorSide !== ceSide() ? _cet('ce_save_counter_long', { id: ceFiledName(_ceLead) })
        : _cet('ce_save_to_long', { id: _ceLead.id }))) || '');
    else b.removeAttribute('title');
    if (b.textContent !== word) b.textContent = word;
  });
  /* the tab mode's reason line and Undo follow every paint of the foot (a keystroke repaints only the foot) */
  try{ if (ceTabbed()) ceTabPaint(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRenderFoot (2)', _);}
}

/* ---- THE WALK UNDER BOTH TABS (Young, 10 Oct 2026) ----
   Risks: the risk walk (riskWalkInfo). Playbook: the clauses our playbook
   flags on this contract (deviations placed on a clause, in the contract's
   order). Ladder: no walk. RAW reads; nothing is initialised. */
function cePbWalkIds(){
  const c = _ceC; if (!c || !window.rlPbFindClause) return [];
  const all = (((c.playbook) || {}).verdicts || []).filter(x => x && x.status === 'deviation' && x.quote);
  if (!all.length) return [];
  const ids = new Set();
  all.forEach(v => { try{ const cl = rlPbFindClause(c, v.quote, v.category); if (cl && cl.clauseId) ids.add(String(cl.clauseId)); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:cePbWalkIds (1)', _);} });
  let order = [];
  try{ order = (window.negoClauseList ? negoClauseList(c) : []).map(cl => String(cl.clauseId)); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:cePbWalkIds (2)', _); order = []; }
  const at = id => { const i = order.indexOf(id); return i < 0 ? 1e9 : i; };
  return [...ids].sort((a, b) => at(a) - at(b));
}
function ceWalkNow(){
  if (!_ceC) return null;
  if (_ceTab === 'risks'){
    const info = window.riskWalkInfo ? riskWalkInfo(_ceC) : null;
    if (!info || info.done || !info.it) return null;
    return { k: info.k, n: info.n, prev: info.k > 1, next: true };
  }
  if (_ceTab !== 'chat' || ceNoAi()) return null;
  /* FROM A REDLINES ROW THE FOOT WALKS THEIR ASKS ("‹ 1 of 2 of their asks
     ›", round 9's gaps, second pass), where there are any */
  if (ceRowMode()){
    const asks = ceRowAsks();
    if (asks.length){
      const lead = _ceLead ? String(_ceLead.id) : '';
      let k = asks.findIndex(a => a.id === lead) + 1;
      if (!k) k = asks.findIndex(a => a.clauseId === String(_ceClauseId)) + 1;
      /* our own draft is none of their asks: no "– of N" (owner, 20 Oct 2026) */
      if (k) return { k, n: asks.length, prev: k > 1, next: k < asks.length, asks };
    }
  }
  const ids = cePbWalkIds(); if (!ids.length) return null;
  const k = ids.indexOf(String(_ceClauseId)) + 1;
  return { k, n: ids.length, prev: k > 1, next: k < ids.length, ids };
}
function cePbGo(step){
  const w = ceWalkNow();
  /* their asks: to the next ask's clause, the editor speaking for that ask */
  if (w && w.asks){
    const a = w.k ? w.asks[w.k - 1 + step] : w.asks[step > 0 ? 0 : w.asks.length - 1];
    if (a) ceRowGo(a);
    return;
  }
  if (!w || !w.ids) return;
  const id = w.k ? w.ids[w.k - 1 + step] : w.ids[step > 0 ? 0 : w.ids.length - 1];
  if (id) ceGoClause(id, { tab: 'chat', risk: undefined, newClause: undefined, changeId: undefined });
}
function ceWalkPress(dir){
  if (_ceTab === 'risks'){ if (window.riskWalkPress && _ceC) riskWalkPress(_ceC, dir < 0 ? 'prev' : 'skip'); return; }
  cePbGo(dir);
}
/* SAVE, AND ON A WALK THE NEXT ITEM: the risk walk keeps its own save (its
   provenance and its second-redline net); on Playbook the ordinary save,
   then the next flagged clause once the note drawer has been answered. */
async function ceSaveAndOn(){
  if (_ceTab === 'risks' && ceRiskAsking()){
    const info = riskWalkInfo(_ceC);
    if (info && String(info.clauseId) === String(_ceClauseId)) return ceRiskSave();
  }
  cePullText();
  const w = _ceTab === 'chat' ? ceWalkNow() : null;
  _ceLastNoteAsk = null;
  /* the paper's next clause wherever the walk has no next item of its own: the button says "· next ›" on the same rule
     (wNext, else ceTabNextId), so a walk at its last ask moves on too (counter-with-copilot 7a: one ask, "Save counter ·
     next ›" filed and stood still) */
  const walkNext = !!(w && (w.ids || w.asks) && w.k && w.k < w.n);
  const nextTab = !walkNext && ceTabbed() ? ceTabNextId() : '';
  const ch = await ceSaveChecked();
  /* THE EDITOR AS A TAB: File · next › files, then opens the paper's next clause; no note is asked (owner, 24 Nov 2026) */
  if (ch && nextTab && clauseEditorOpen()){ ceTabGo(nextTab); return ch; }
  if (!ch || !w || !(w.ids || w.asks) || !w.k || w.k >= w.n) return ch;
  const wait = _ceLastNoteAsk; _ceLastNoteAsk = null;
  try{ if (wait) await wait; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSaveAndOn (1)', _);}
  if (wait){ try{ if (window.closeContextPanel) closeContextPanel(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSaveAndOn (2)', _);} }
  if (clauseEditorOpen()){
    if (w.asks) ceRowGo(w.asks[w.k]);
    else ceGoClause(w.ids[w.k], { tab: 'chat', risk: undefined, newClause: undefined, changeId: undefined });
  }
  return ch;
}
/* to one of their asks from the walk: its clause, speaking for that ask; on
   the same clause, the editor opens again on it (its leave question asked) */
function ceRowGo(a){
  if (!a || !clauseEditorOpen()) return;
  /* a colleague holding that clause is said here, and the page stays where it
     is (the open would refuse it after this page had closed) */
  const held = (window.clauseLockHeldByOther && _ceC) ? clauseLockHeldByOther(_ceC, a.clauseId) : null;
  if (held){ const why = _cet('cl_locked_refuse', { who: String((held.by && held.by.name) || '').trim() || _cet('cl_a_colleague') }); ceSay(why); if (window.toast) toast(why, 'warn'); return; }
  const extra = { tab: 'chat', risk: undefined, newClause: undefined, changeId: a.id, fromRow: true, typing: true };
  if (String(a.clauseId) !== String(_ceClauseId)){ ceGoClause(a.clauseId, extra); return; }
  if (_ceLead && String(_ceLead.id) === String(a.id)) return;
  ceLeaveGuard(() => { const c = _ceC, opts = _ceOpts; rlCloseClauseEditor(); rlOpenClauseEditor(c, a.clauseId, { ...opts, ...extra }); });
}

/* Below this the say span is showing an ellipsis and a letter or two, which is
   not a sentence — about eight characters of the label size. See ceSay. */
const CE_SAY_MIN_W = 60;
function ceSay(msg, kind){
  /* `kind` is the toast's kind where the row has no room: a refusal is 'warn'
     (the default, every older caller), a confirmation is 'ok' — "Applied to
     the wording below." arrived as an AMBER box (26 Sep 2026, the overnight
     clean-up; measured). */
  const tk = kind === 'ok' ? 'ok' : 'warn';
  const el = _ceQ('#ce-say'); if (!el) return;
  clearTimeout(_ceSayTimer);
  el.textContent = msg; el.classList.add('is-on');
  _ceSayTimer = setTimeout(() => { try{ el.classList.remove('is-on'); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSay (1)', _);} }, 3200);
  /* ---- AND WHERE THE ROW HAS NO ROOM, THE SENTENCE STILL REACHES THE READER
     (11 Sep 2026) ----
     The span may only take FREE space on the toolbar row (see .ce-say in the
     sheet), so on a window where the tools already fill the row it measures
     nothing at all — and a refusal spoken into a zero-width span is a dead
     press, which is the fault this page's own rule exists to refuse. The order
     asked for a reserved row under the toolbar there; that row would stand
     between the toolbar and the wording at every width where it is drawn,
     which is exactly the growth refusal 3 forbids. The TOAST is the rung that
     moves nothing: a transient line, gone by itself, the same words. Chosen by
     MEASUREMENT of this span rather than by a breakpoint, so a font, a zoom or
     a longer word set cannot put the sentence in the wrong place. */
  const measure = () => { try{ return el.getBoundingClientRect().width; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:measure', _); return 0; } };
  const w = measure();
  if (w >= CE_SAY_MIN_W || typeof toast !== 'function') return;
  /* A ZERO IS NOT AN ANSWER on a page that has not been laid out yet: the
     ladder's "Write it into the clause" can speak the moment the editor
     mounts. Where the ROW itself measures nothing, asked again on the next
     frame; a row with width and no room left for the span is the ordinary
     case and goes to the toast at once. */
  let rowW = 0;
  try{ rowW = el.parentElement ? el.parentElement.getBoundingClientRect().width : 0; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSay (2)', _); rowW = 0; }
  if (w === 0 && rowW === 0 && typeof requestAnimationFrame === 'function'){
    requestAnimationFrame(() => { if (el.isConnected && el.textContent === msg && measure() < CE_SAY_MIN_W) toast(msg, tk); });
    return;
  }
  toast(msg, tk);
}


/* ============================================================================
   APPLY — THE ONE WAY WORDING MOVES
   ----------------------------------------------------------------------------
   Every route into the lower box goes through here: a Copilot suggestion, a
   playbook standard, a passage rewritten in place, and the reader's own typing.
   That is what makes the redline underneath honest — it is recomputed from the
   two texts every time, so it cannot describe a route it did not take.

   IT STACKS. Applying twice and stepping back once is the whole point of
   keeping the list rather than one previous value.
   ========================================================================== */
function ceApply(text, label, opts = {}){
  if (!clauseEditorOpen()) return false;
  if (text == null) return false;
  /* ---- NOT ON A CLAUSE THE OTHER SIDE WANTS REMOVED ---- (10 Sep 2026)
     The third door into the wording, and the one that is still pressable once
     the pencil has stood down — a Copilot card's Apply, a playbook standard, a
     passage rewritten in place. Wording applied here would become a
     counter-proposal filed under a button reading "Save to CHG-005", which is
     the wrong name for it; what typing SHOULD mean on a clause under deletion
     is the owner's to rule on. Said IN the page, beside the press, because a
     refusal delivered off-screen is how a live button reads as a dead one. */
  if (ceUnderDeletion()){ ceSay(_cet('ce_under_deletion')); return false; }
  /* ---- NOT ON A READING THAT HIDES THE MARKS (Phase 4) ----
     'As agreed' and 'With changes' draw the paper without its marks, so wording
     applied there would move under a reader who cannot see it move. The pencil
     and the caret already stand down; this is the third door into the wording —
     a Copilot card, a playbook standard, a passage rewritten in place — and a
     rule enforced in two of three places is not a rule. It REFUSES IN WORDS
     naming the way back, which is on the band directly above the paper. */
  if (!ceEditableReading()){
    ceSay(_cet('ce_reading_only'));
    if (window.toast) toast(_cet('ce_reading_only'), 'warn');
    return false;
  }
  const next = ceRich(text);
  if (next === _ceText && !opts.headMoved){ ceSay(_cet('ce_already_in_box')); return false; }
  /* Two bodies that project to the same wording and differ only in dressing are
     still a change — the funnel has a formatting-only path for exactly that —
     so this compares the stored form, never the projection. */
  /* The reason was written about the OLD wording — it may not travel with new
     wording nobody has read it against. */
  _ceSteps = _ceSteps.slice(0, _ceStep + 1);
  _ceSteps.push({ label: label || _cet('ce_step_applied'), text: next, head: _ceHead });
  _ceStep = _ceSteps.length - 1;
  _ceText = next;
  _ceSavedAt = ceNowHm();
  /* Wording that arrived from somewhere else — a Copilot card, a playbook
     standard, a passage rewritten in place — drops out of typing so the marks
     it made are the first thing seen. Typing keeps the caret (keepView). */
  if (_ceEditing && !opts.keepView) _ceEditing = false;
  /* ---- NOTHING IS REBUILT UNDER THE READER'S FINGER ----
     (owner-reported 30 Aug 2026, with ceRenderFoot's own note.) Every blur
     rebuilt FOUR regions of this page — the readings row, the paper, the rail
     foot and the writing bar — and a press that causes the blur lands on
     whichever of them it was aimed at. That is why the pencil and File as a
     change each needed pressing twice, and it was equally true of the reading
     tabs, the zoom and every tool on the bar; the owner reported the two they
     met most.

     keepView means the caret is still in the box, which is to say the pull:
     cePullText is its only caller and returns early unless the reader is
     typing. In that state NONE of the four needs rebuilding — the box already
     shows the words, the bar's greying asks a question whose answer has not
     moved, and the readings and the zoom are untouched. What genuinely moves is
     the running count and the foot, and both are painted in place.

     THE PAPER IS STILL REBUILT WHERE IT IS OWED, which is when the sanitiser
     had to correct the box: there the screen is showing something the record
     will not keep, and a repaint is the only thing that tells the truth. */
  if (opts.keepView && !opts.repaint){ cePaintStat(); ceRenderFoot(); ceMarksMount(); }
  else { ceRenderPaper(); ceRenderFoot(); ceRenderHead(); }
  /* THE CARD IN THE RAIL QUOTES THE DRAFT, so it moves with it (see
     ceRenderScope). Written in place, beside the box, never into it. */
  ceRenderScope();
  if (!opts.quiet) ceSay(_cet('ce_applied'), 'ok');
  return true;
}
/* ---- IS THERE TYPING THE STEP STACK HAS NOT TAKEN YET? ----
   The box's text only reaches the stack on BLUR — which is right, because
   taking it on every keystroke would repaint the whole document under the
   caret. The cost is that between a keystroke and a blur the stack does not
   know about the typing, and Undo is a fact about the stack. So the two bar
   buttons ask this as well. OWNER-REPORTED 28 Aug 2026: Undo did nothing after
   typing, because it was greyed out. */
/* ---- WHAT THE BOX HOLDS NOW, BEFORE THE BLUR (Young, 28 Sep 2026: "fix the
   greyed Save button while typing") ----
   _ceText follows the box only when it is pulled (a blur, a press), so the
   foot's two buttons, asked off it, stayed grey for as long as the reader was
   still typing. This is the box's own draft read as cePullText would read it,
   WITHOUT writing it: null where nothing is being typed. */
function ceBoxNow(){
  if (!ceIsTyping()) return null;
  try{
    const headBox = _ceQ('#ce-clausehead');
    const box = _ceQ('#ce-clausebody');
    const raw = box ? ceBoxHtml(box) : null;
    return { text: raw == null ? _ceText : (window.sanitizeRich ? sanitizeRich(raw) : raw),
      head: headBox ? String(headBox.textContent || '').replace(/\s+/g, ' ').trim() : _ceHead };
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceBoxNow', _); return null; }
}
function ceBoxDirty(){
  if (!ceIsTyping()) return false;
  try{
    const headBox = _ceQ('#ce-clausehead');
    if (headBox && String(headBox.textContent || '').replace(/\s+/g, ' ').trim() !== _ceHead) return true;
    const box = _ceQ('#ce-clausebody');
    if (!box) return false;
    const raw = ceBoxHtml(box);
    return (window.sanitizeRich ? sanitizeRich(raw) : raw) !== _ceText;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceBoxDirty', _); return false; }
}
/* The two buttons whose answer changes as the reader types, flipped WITHOUT a
   repaint: the bar is rebuilt with the head, and the head is not rebuilt on a
   keystroke. */
function ceSyncBarSteps(){
  const host = _ceQ('#ce-bar'); if (!host) return;
  const u = host.querySelector('[data-rb="undo"]');
  const r = host.querySelector('[data-rb="redo"]');
  if (u) u.disabled = _ceStep <= 0 && !ceBoxDirty();
  if (r) r.disabled = _ceStep >= _ceSteps.length - 1 || ceBoxDirty();
}
function ceUndo(){
  if (!clauseEditorOpen()) return;
  /* TAKE THE TYPING FIRST, so Undo undoes what the reader just typed rather
     than stepping over it — which is what Undo means in every writing tool
     they have used. Where nothing was typed this returns without doing
     anything and the step below is the whole act. */
  cePullText();
  if (_ceStep <= 0) return;
  _ceStep -= 1;
  ceRestoreStep();
  ceRenderPaper(); ceRenderFoot(); ceRenderHead(); ceRenderScope();
  ceSay(_cet('ce_stepped_back', { label: _ceSteps[_ceStep].label }), 'ok');
}
/* ---- AND FORWARD AGAIN ----
   The stack has always held the steps ahead of where the reader is standing —
   ceApply truncates them the moment something new is applied, which is what
   makes this safe — and nothing read them. A Redo on the bar with no function
   behind it would have been a dead press, which is the fault this whole change
   set exists to stop, so it is built rather than the button dropped. */
function ceRedo(){
  if (!clauseEditorOpen()) return;
  /* WORDS TYPED SINCE THE STEP BACK ARE TAKEN FIRST (13 Nov 2026, the editor's audit): the bar's press does not
     blur the box, so a reader who stepped back, typed, and pressed Redo had the later step drawn over words the
     stack had never seen. Pulled, the typing is the newest step and there is nothing ahead of it to redo, which
     is what every editor does. */
  cePullText();
  if (_ceStep >= _ceSteps.length - 1){ ceSyncBarSteps(); return; }
  _ceStep += 1;
  ceRestoreStep();
  ceRenderPaper(); ceRenderFoot(); ceRenderHead(); ceRenderScope();
  ceSay(_cet('ce_stepped_forward', { label: _ceSteps[_ceStep].label }), 'ok');
}
/* A step is the draft as it stood, and the draft has two halves — so stepping
   is restoring both. A step recorded before the heading joined the stack
   carries no `head`; it falls to the standing heading, which is what that step
   really meant. */
function ceRestoreStep(){
  const st = _ceSteps[_ceStep] || {};
  _ceText = st.text;
  _ceHead = st.head == null ? _ceHeadBase : st.head;
}
function ceDiscard(){
  try{ const pg = document.getElementById('clause-editor'); if (pg) pg.classList.remove('ce-typed'); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceDiscard', _);}
  if (!clauseEditorOpen()) return;
  _ceSteps = [{ label: _cet('ce_step_stands'), text: _ceBase, head: _ceHeadBase }];
  _ceStep = 0; _ceText = _ceBase; _ceHead = _ceHeadBase; _ceSavedAt = null;
  ceRenderPaper(); ceRenderFoot(); ceRenderHead(); ceRenderScope();
  ceSay(_cet('ce_discarded'), 'ok');
}

/* ============================================================================
   THE RAIL
   ========================================================================== */
/* ============================================================
   THE RAIL'S LADDER CARD, LADDER TAB AND FIGURE TAB (Young ruled 14 Sep
   2026: build the artifact's rail)
   ============================================================
   Everything here is worked out from the playbook, precedent and this
   clause's ladder, and the card says so. NO MODEL IS CALLED: the numbers
   are the record's own and the sentence about them is deterministic — a
   model is asked only when the reader types a question, as before. */
let _ceHeldNote = '';
let _ceLadderReply = null;
/* ---- COPILOT'S COUNTER, ALREADY IN THE BOX (Young, 9 Oct 2026, the Paper
   and Counter review, change 2) ---- Where Counter was pressed on an ask
   Copilot answered with a counter, the wording goes into the box on arrival
   and the ONE card says so ("In the box", with "Take it out"); the note to
   the other side is drafted from Copilot's reason and travels WITH the
   counter as its reason (`why`, the field they read). Per sitting:
   { wording, before, inBox, note }. */
let _cePrep = null;
function ceLadderRow(){
  if (!_ceC || !_ceClauseId || typeof window.ladderStand !== 'function') return null;
  try{ return ladderStand(_ceC, String(_ceClauseId), ceSide()); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceLadderRow', _); return null; }
}
function ceLadderCardHtml(){
  const row = ceLadderRow();
  if (!row) return '';
  const theirs = row.theirs;
  const clauseName = ceClauseLabel(ceClause()) || _cet('ce_this_clause');
  const unit = row.unit || '';
  /* WHAT MOVED */
  let moved = '';
  if (theirs){
    const under = (typeof window.ladderUnder === 'function') ? ladderUnder(row.rungs, theirs) : null;
    const from = under ? ladderFigure(row.topic, under.text) : ladderFigure(row.topic, ladderBaseText(row.rungs));
    const to = row.theirFig;
    moved = (from != null && to != null && from !== to)
      ? `${clauseName}: ${from} → ${to} ${unit}`
      : String(theirs.summary || '');
  } else {
    moved = _cet('ce_lc_nothing', { what: row.top ? _cet('ce_lc_own', { n: row.top.n }) : _cet('ce_lc_agreed') });
  }
  /* ON YOUR LADDER */
  const fb = (row.topic && typeof window.ladderFallback === 'function') ? ladderFallback(row.topic) : null;
  const fbN = fb ? fb.figure : null;
  const stdN = row.standard ? row.standard.value : null;
  const opWord = row.standard ? (row.standard.op === '<=' ? '≤ ' : row.standard.op === '>=' ? '≥ ' : '') : '';
  let ladder = '', acceptable = false, reply = null;
  if (row.topic && theirs && row.theirFig != null && (stdN != null || fbN != null)){
    const inFb = (fbN != null && typeof window.ladderWithin === 'function') ? ladderWithin(row.topic, row.theirFig, fbN) : null;
    const inStd = (stdN != null && typeof window.ladderWithin === 'function') ? ladderWithin(row.topic, row.theirFig, stdN) : null;
    if (inFb === true || (fbN == null && inStd === true)){
      ladder = _cet('ce_lc_within', { n: row.theirFig, f: fbN != null ? fbN : stdN });
      acceptable = theirs === row.top;
    } else {
      ladder = fbN != null
        ? _cet('ce_lc_outside', { s: (opWord + (stdN != null ? stdN : '—')).trim(), f: fbN })
        : _cet('ce_lc_outside_std', { s: (opWord + (stdN != null ? stdN : '—')).trim() });
      /* The reply is the fallback where the playbook holds one with a figure,
         else the standard itself — the one figure the playbook does hold. */
      reply = fbN != null ? fbN : stdN;
    }
  } else if (row.topic && (stdN != null || fbN != null)){
    ladder = _cet('ce_lc_between', { s: (opWord + (stdN != null ? stdN : '—')).trim(), f: fbN != null ? fbN : '—' });
  } else {
    ladder = _cet('ce_lc_nostd');
  }
  /* WHAT YOU HAVE SETTLED FOR */
  let prec = '';
  if (row.topic && typeof window.ladderSettledFigure === 'function'){
    const p = ladderSettledFigure(row.topic.key);
    if (p) prec = _cet('ce_lc_prec_fig', { n: p.figure, unit: p.unit || unit, seen: p.seen, of: p.of });
  }
  if (!prec) prec = cePrecedentLine() || _cet('ce_lc_noprec');
  /* SUGGESTED REPLY — the fallback figure written into THEIR wording, so
     everything else they asked for is kept. */
  let replyHtml = '', acts = '';
  _ceLadderReply = null;
  if (reply != null && theirs && typeof window.ladderWriteFigure === 'function'){
    const text = ladderWriteFigure(ceWords(theirs.text), reply, unit);
    if (text !== ceWords(theirs.text)){
      const words = (typeof window.ladderWords === 'function') ? ladderWords(reply) : String(reply);
      const note = _cet('ce_lc_note_fig', { words, n: reply, unit, clause: clauseName.toLowerCase() });
      _ceLadderReply = { text, note };
      const nl = typeof window.newLookOn === 'function' && newLookOn() && typeof window.diffHtml === 'function';
      /* THE NEW LOOK, AS DRAWN: the suggested wording itself, marked against theirs, in a box under its label */
      replyHtml = nl
        ? `<div class="k">${_cee(_cet('ce_lc_wording'))}</div><div class="ce-lc-sug">${diffHtml(ceWords(theirs.text), text)}</div>
        <div class="k">${_cee(_cet('ce_lc_note'))}</div><div class="said">“${_cee(note)}”</div>`
        : `<div class="k">${_cee(_cet('ce_lc_reply'))}</div><div><b>${_cee(_cet('ce_lc_reply_fig', { words, n: reply, unit }))}</b></div>
        <div class="k">${_cee(_cet('ce_lc_note'))}</div><div class="said">“${_cee(note)}”</div>`;
      acts = nl
        ? `<div class="acts"><button type="button" class="ui-btn ui-btn-primary" data-ce-act="ladder-apply">${_cee(_cet('ce_lc_apply_short'))}</button><span class="sp"></span>
        <button type="button" class="ce-lc-link" data-ce-act="ladder-note">${_cee(_cet('ce_lc_keep_short'))}</button></div>`
        : `<div class="acts"><button type="button" class="ui-btn ui-btn-primary" data-ce-act="ladder-apply">${_cee(_cet('ce_lc_apply'))}</button>
        <button type="button" class="ui-btn" data-ce-act="ladder-note">${_cee(_cet('ce_lc_keep_note'))}</button></div>`;
    }
  } else if (acceptable && theirs && ceMayAnswer()){
    replyHtml = `<div class="k">${_cee(_cet('ce_lc_reply'))}</div><div>${_cee(_cet('ce_lc_accept_line'))}</div>`;
    acts = `<div class="acts"><button type="button" class="ui-btn ui-btn-primary" data-ce-act="ladder-accept" data-id="${_ceea(theirs.id)}">${_cee(_cet('ce_lc_accept', { n: theirs.n }))}</button></div>`;
  }
  /* AS A TAB, AS DRAWN: "Your ladder" and its Open › (the Redlines tab's Ladder), then a calm table of lines */
  if (ceTabbed()){ void moved;
    const lines = [ladder !== _cet('ce_lc_nostd') ? ['ruby', ladder] : null, cePlaybookLine() ? ['ruby', cePlaybookLine()] : null, prec !== _cet('ce_lc_noprec') ? ['steel', prec] : null].filter(Boolean);
    /* ONE ACCEPT (review of #1004, 25 Nov 2026): the tab's "They asked" already carries Accept · Reject for their change,
       so the card's own Accept is not drawn a second time here */
    const tActs = /data-ce-act="ladder-accept"/.test(acts) ? '' : acts;
    return ceTabBeforeHtml(lines) + (replyHtml || tActs ? `<section class="ce-sec ce-tans"><div class="ce-sh"><span>${_cee(_cet('ce_tab_answer'))}</span></div><div class="ce-card ce-lcard">${replyHtml}${tActs}</div></section>` : ''); }
  return `<div class="ce-card ce-lcard" title="${_ceea(_cet('ce_lc_cost'))}">
    <div class="k">${_cee(_cet('ce_lc_moved'))}</div><div>${_cee(moved)}</div>
    <div class="k">${_cee(_cet('ce_lc_ladder'))}</div><div>${_cee(ladder)}</div>
    <div class="k">${_cee(_cet('ce_lc_settled'))}</div><div>${_cee(prec)}</div>
    ${replyHtml}${acts}
  </div>`;
}
/* The Ladder tab: the clause panel's own ladder and its tail, drawn in the
   rail. Wrapped in the negotiate page's own class so the same rules dress
   it; the read-as-it-stood and counter verbs are not offered here (this page
   IS the counter, and the paper it shows is the box). */
function ceLadderLaneHtml(){
  const cl = ceClause();
  if (!cl || !_ceC || typeof window.rlLadderSectionHtml !== 'function') return `<p class="ce-scan-none">${_cee(_cet('ce_lc_noladder'))}</p>`;
  const sec = rlLadderSectionHtml(_ceC, cl, ceSide(), { editor: true });
  const tail = (typeof window.rlLadderTailHtml === 'function') ? rlLadderTailHtml(_ceC, cl, ceOnTable(), ceSide(), { noFigure: true, noNotes: true }) : '';
  return `<div class="redline-page rl-cp-src ce-ladder-lane">${sec || `<p class="ce-scan-none">${_cee(_cet('ce_lc_noladder'))}</p>`}${tail}</div>`;
}
/* ---- THE PANEL'S DROPDOWN (Young, 6 Oct 2026, "one Copilot editor for
   redlines and risks": "A plain dropdown at the top of the panel … No ‹ ›
   arrows and no n of N count") ----
   ON SUGGESTIONS AND THE LADDER: the contract's redlined clauses by heading,
   grouped Their asks · Our asks · Settled (a clause on this page with no
   redline sits first, under This clause), each with a coloured dot and a
   small state word. ON RISKS: the open risks by their short title
   (riskTitleOf), worst first, grouped by severity. It starts on the clause or
   risk being edited; a pick moves the paper and the editor exactly as the
   pencil or the risk's Edit does (ceGoClause, riskWalkTo), asking first over
   an unsaved draft (ceLeaveGuard). It is a <select> wearing HaTi's own list
   (selectMenuSweep, with its groups drawn: data-sm-groups), so the keyboard
   is the browser's and Escape closes it. It reads RAW and writes nothing. */
const CE_PICK_ORDER = ['none', 'theirs', 'ours', 'settled', 'high', 'med', 'low'];
const CE_PICK_TONE = { their: 'their', unsent: 'us', sent: 'us', settled: 'done', none: 'none', new: 'none' };
const CE_PICK_G = { none: 'ce_pick_g_none', theirs: 'ce_pick_g_theirs', ours: 'ce_pick_g_ours', settled: 'ce_pick_g_settled' };
const CE_PICK_ST = { their: 'ce_pick_st_their', unsent: 'ce_pick_st_unsent', sent: 'ce_pick_st_sent', settled: 'ce_pick_st_settled', none: 'ce_pick_st_none', new: 'ce_pick_st_new' };
function cePickClauseRows(){
  const c = _ceC; if (!c) return [];
  const side = ceSide() === 'counterparty' ? 'counterparty' : 'owner';
  let unsent = new Set();
  try{ unsent = new Set(((window.negoUnsentAsks ? negoUnsentAsks(c, side) : []) || []).map(x => x.id)); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:cePickClauseRows (1)', _);}
  const by = new Map();
  (Array.isArray(c.changes) ? c.changes : []).forEach(ch => {
    if (!ch || !ch.clauseId || ch.status === 'superseded') return;
    const k = String(ch.clauseId); if (!by.has(k)) by.set(k, []); by.get(k).push(ch);
  });
  let order = [];
  try{ order = (window.negoClauseList ? negoClauseList(c) : []).map(cl => String(cl.clauseId)); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:cePickClauseRows (2)', _); order = []; }
  const at = id => { const i = order.indexOf(id); return i < 0 ? 1e9 : i; };
  const rows = [...by.keys()].sort((a, b) => at(a) - at(b)).map(id => {
    const list = by.get(id);
    const live = list.filter(ch => !ch.withdrawn && (ch.status === 'pending' || ch.status === 'countered'));
    const theirs = live.some(ch => ch.authorSide !== side);
    const ours = live.filter(ch => ch.authorSide === side);
    const st = theirs ? 'their' : ours.length ? (ours.some(ch => unsent.has(ch.id)) ? 'unsent' : 'sent') : 'settled';
    let cl = null; try{ cl = window.negoClauseNowById ? negoClauseNowById(c, id) : null; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:cePickClauseRows (3)', _); cl = null; }
    const raw = String(list[0].headingText || list[0].clauseLabel || id);
    const label = cl ? ceClauseLabel(cl) : (window.negoClauseName ? negoClauseName(raw) : raw);
    return { v: id, g: theirs ? 'theirs' : ours.length ? 'ours' : 'settled', st, label: label || id };
  });
  const me = String(_ceClauseId || '');
  if (me && !rows.some(r => r.v === me))
    rows.unshift({ v: me, g: 'none', st: ceIsNew() ? 'new' : 'none', label: ceIsNew() ? _cet('ce_pick_new') : (ceClauseLabel(ceClause()) || _cet('ce_this_clause')) });
  return rows;
}
function cePickRiskRows(){
  const c = _ceC; if (!c || !window.riskOpenOf) return [];
  const info = window.riskWalkInfo ? riskWalkInfo(c) : null;
  let list = riskOpenOf(c);
  if (info && info.it && !list.some(x => x.key === info.it.key)) list = [info.it].concat(list);
  return list.map(it => ({ v: it.key, g: it.sev, st: '', label: window.riskTitleOf ? riskTitleOf(it) : it.title, dot: it.sev }));
}
function ceRenderPick(){
  if (!clauseEditorOpen()) return;
  const host = _ceQ('#ce-pick'); if (!host) return;
  const risks = _ceTab === 'risks';
  const rows = risks ? cePickRiskRows() : cePickClauseRows();
  if (!rows.length){ host.innerHTML = ''; host.hidden = true; return; }
  host.hidden = false;
  const info = risks && window.riskWalkInfo ? riskWalkInfo(_ceC) : null;
  const cur = risks ? (info && !info.done ? info.key : '') : String(_ceClauseId || '');
  const tone = r => risks ? r.dot : (CE_PICK_TONE[r.st] || 'none');
  const groups = [];
  rows.forEach(r => { let g = groups.find(x => x.g === r.g); if (!g){ g = { g: r.g, rows: [] }; groups.push(g); } g.rows.push(r); });
  groups.sort((a, b) => CE_PICK_ORDER.indexOf(a.g) - CE_PICK_ORDER.indexOf(b.g));
  const gl = g => risks ? (window.riskSevWord ? riskSevWord(g) : g) : _cet(CE_PICK_G[g] || 'ce_pick_g_none');
  const on = rows.find(r => r.v === cur) || null;
  host.innerHTML = `<span class="ce-pick-dot is-${on ? tone(on) : 'none'}" aria-hidden="true"></span><select id="ce-pick-sel" data-sm-groups
    aria-label="${_ceea(_cet(risks ? 'ce_pick_risk_label' : 'ce_pick_clause_label'))}">${on ? '' : `<option value="" selected disabled>${_cee(_cet('ce_pick_choose'))}</option>`}${
    groups.map(g => `<optgroup label="${_ceea(gl(g.g) + ' · ' + g.rows.length)}">${g.rows.map(r =>
      `<option value="${_ceea(r.v)}" data-dot="${_ceea(tone(r))}"${r.st ? ` data-st="${_ceea(_cet(CE_PICK_ST[r.st]))}"` : ''}${r === on ? ' selected' : ''}>${_cee(r.label)}</option>`).join('')}</optgroup>`).join('')}</select>`;
}
function cePickGo(v){
  if (!v || !_ceC) return;
  if (_ceTab === 'risks'){
    const info = window.riskWalkInfo ? riskWalkInfo(_ceC) : null;
    if (info && !info.done && info.key === v) return;
    const c = _ceC;
    ceLeaveGuard(() => { if (window.riskWalkTo) riskWalkTo(c, v); });
    return;
  }
  if (v === String(_ceClauseId)) return;
  ceGoClause(v, { tab: _ceTab === 'ladder' ? 'ladder' : 'chat', risk: undefined, newClause: undefined, changeId: undefined });
}
function ceRenderTabs(){
  if (!clauseEditorOpen()) return;
  ceRenderPick();
  const page = document.getElementById('clause-editor'); if (!page) return;
  page.querySelectorAll('[data-ce-tab]').forEach(b =>
    b.classList.toggle('is-on', b.getAttribute('data-ce-tab') === _ceTab));
  const rkn = _ceQ('#ce-rk-n');
  if (rkn){ const k = (window.riskOpenOf && _ceC) ? riskOpenOf(_ceC).length : 0; rkn.textContent = k ? String(k) : ''; rkn.style.display = k ? '' : 'none'; }
  /* ONE FOOT ON EVERY TAB (Young, 5 Oct 2026: the risk edit is the clause
     edit's screen): while a walk is on, ‹ Previous · Skip · Save & next sits
     over Discard · Save on every tab, the Risks tab included. Outside a walk
     ceRenderRiskFoot leaves the walk's row empty. */
  const rf = _ceQ('#ce-rkfoot'), mf = _ceQ('#ce-railfoot');
  if (rf) rf.hidden = true;
  const pbn = _ceQ('#ce-pb-n');
  if (pbn){ const k = cePbWalkIds().length; pbn.textContent = k ? String(k) : ''; pbn.style.display = k ? '' : 'none'; }
  ceRenderFoot();
  ceRenderRiskSug();
  if (mf) mf.style.display = '';
  /* The ask box belongs to the conversation. The scan has nothing to be asked.
     THE PASSAGE CARD GOES WITH IT: it is the subject of the next question, and
     over a list of playbook findings it would be a card about nothing. The
     passage is NOT let go — coming back to the conversation finds it still
     held, because a tab is a reading and not a decision. */
  /* THE RISKS TAB ASKS IN THE SAME ROWS (5 Oct 2026): the risk's quick asks
     in the chips row and its typed ask in the same box, so both screens wear
     one face. The passage card shows there only over the whole clause — a
     risk's ask is always about the clause it opened on. */
  const ask = _ceQ('#ce-askrow'), chips = _ceQ('#ce-chips'), scope = _ceQ('#ce-tagline');
  const rk = _ceTab === 'risks' && ceRiskAsking();
  if (ask) ask.style.display = (_ceTab === 'chat' || rk) ? '' : 'none';
  /* from a Redlines row the prepared questions are the Ask Jambo card's one
     press (ceRowCardsHtml), so the chips row stands down on Playbook */
  /* the points from What to watch stand in for the quick asks while they are out (as drawn, 11 Nov 2026) */
  if (chips) chips.style.display = ((_ceTab === 'chat' && !_cePts) || rk) ? '' : 'none';
  if (scope) scope.style.display = (_ceTab === 'chat' || (rk && !_ceSel && !_ceWhole && !ceIsNew())) ? '' : 'none';
  ceRenderChips(); ceRenderScope();
}
/* Whether the Risks tab has a risk in front of the reader to ask about. */
function ceRiskAsking(){
  const info = (window.riskWalkInfo && _ceC) ? riskWalkInfo(_ceC) : null;
  return !!(info && !info.done && info.it);
}
function ceRenderLane(){
  if (!clauseEditorOpen()) return;
  const lane = _ceQ('#ce-lane'); if (!lane) return;
  if (_ceTab === 'ladder'){ lane.innerHTML = ceLadderLaneHtml(); lane.scrollTop = 0; return; }
  if (_ceTab === 'risks'){
    lane.innerHTML = (window.riskLaneHtml && _ceC ? riskLaneHtml(_ceC) : '') + ceRiskAnswerHtml();
    lane.scrollTop = 0; ceRenderRiskFoot(); ceRenderTabs(); ceRenderFull(); return;
  }
  /* THE LADDER CARD LEADS THE CONVERSATION (14 Sep 2026): what moved, where
     it sits on our ladder, what we settled for, and the reply that follows —
     worked out, not asked for. */
  /* from a Redlines row too (owner, 20 Oct 2026): round 9's cards stand down
     (ceRowCardsHtml kept, not drawn) */
  lane.innerHTML = cePointsHtml() + (_cePrep ? '' : ceLadderCardHtml()) + ceTurnsWithWho(_ceThread.map(ceTurnHtml), _ceThread)
    + (_ceBusy ? (_ceSay && _ceSay.state === 'drafting' ? ceSayStatusHtml() : `<p class="ce-work"><i></i>${_cee(_cet('ce_thinking'))}</p>`) : '');
  const last = lane.lastElementChild;
  /* the points stand at the top until an answer comes under them */
  if (last) lane.scrollTop = (_cePts && !_ceThread.length) ? 0 : Math.max(0, last.offsetTop - lane.offsetTop - 4);
  cePointsPaint();
  ceRenderFull();
}
/* ---- THE RISK'S ANSWER IS THE CLAUSE'S ANSWER (Young, 5 Oct 2026) ----
   "The risk scan edit with copilot design … should be exactly like the edit
   with copilot design": Copilot's sentence, the reading rows and ONE
   Suggested wording card, drawn by the conversation's own ceTurnHtml — so
   Apply, Ask for a change, the votes and Expand are the same buttons with the
   same handlers. The wording waits in the card until Apply. */
function ceRiskAnswerHtml(){
  const a = (window.riskAnswerOf && _ceC) ? riskAnswerOf(_ceC) : null;
  if (!a){ _ceRiskCard = null; return ''; }
  if (!_ceRiskCard || _ceRiskCard.key !== a.key || _ceRiskCard.text !== a.words){
    _ceRiskCard = { key: a.key, name: _cet('ce_suggestion'), chip: _cet('ce_chip_copilot'), chipTone: 'wait',
      line: '', rests: [cePlaybookLine(), cePrecedentLine()].filter(Boolean)[0] || '', text: a.words, passage: null };
  }
  return ceWhoOn(ceTurnHtml({ who: 'ai', ai: true, text: a.advice, explain: a.explain || null, read: ceReadList(), cards: [_ceRiskCard] }, 'rk'));
}
/* THE LEGORA WAY (owner picked it, 27 Oct 2026: "The editor panel has so many edge lines or vertical lines it does not
   look professional"): his turns are named by his mark, not a bar beside them — once at the head of each run of his */
const ceWhoHtml = () => `<p class="ce-who"><b aria-hidden="true">&#10022;</b> ${_cee(_cet('ce_copilot'))}</p>`;
const ceWhoOn = h => String(h || '').replace(/^<div class="ce-ai">/, '<div class="ce-ai">' + ceWhoHtml());
function ceTurnsWithWho(htmls, turns){
  let lastAi = false;
  return htmls.map((h, i) => {
    if (!h) return '';
    const ai = !!(turns[i] && turns[i].who !== 'you');
    const out = ai && !lastAi ? ceWhoOn(h) : h;
    lastAi = ai;
    return out;
  }).join('');
}
/* RETIRED (Young, 7 Oct 2026, "Copilot Panel Tidy-up" — Sticky bar): the
   suggestion is printed whole in the panel's one scroll, so there is nothing
   to expand. Kept as names the lane and the tab change still call; #ce-full,
   ceFullOpen and the Expand press (data-ce-expand) are STALE. */
function ceRenderFull(){}
function ceFullClose(){ return false; }
function ceTurnHtml(t, i){
  if (t.who === 'you') return `<div class="ce-you"><span>${_cee(t.text)}</span></div>`;
  if (t.wh) return ceWholeHtml(t, i);
  if (t.say) return ceSayHtml(t, i);
  if (t.greeting) return ceTabbed() ? ceTabGreetingHtml() : ceGreetingHtml();
  /* AN ANSWER, NOT A PROPOSAL: the words it was about, the reading, and the
     one way on — Edit with this. No Apply, no Refine, no vote on wording. */
  if (t.asking) return `<div class="ce-ai">${
    t.text ? `<p class="t">${_cee(t.text)}</p>` : ''}${
    (t.read && t.read.length) ? `<ul class="ce-read">${t.read.map(r =>
      `<li><b>${_cee(r[0])}</b><span>${_cee(r[1])}</span></li>`).join('')}</ul>` : ''}
    <div class="ce-card ce-ans">
      <div class="n"><span>${_cee(_cet('ce_answer'))}</span><span class="g"></span></div>
      ${t.passage ? `<q class="aq" title="${_ceea(t.passage.text)}">${_cee(t.passage.text)}</q>` : ''}
      <div class="av"><span class="g"></span>
        ${''/* Edit with this re-attaches the SAME words under the edit verb, so
               it is drawn only where there are words one clause holds: never
               on the whole contract, never on words across two clauses. */}
        ${(ceUnderDeletion() || !t.passage || t.passage.loose) ? '' : `<button type="button" class="p" data-ce-edit-with="${i}">${_cet('ce_edit_with_this')}</button>`}
      </div>
    </div>${ceAiFootHtml(t)}</div>`;
  return `<div class="ce-ai">${
    t.explain ? ceExplainHtml(t.explain) : t.text ? `<p class="t">${_cee(t.text)}</p>` : ''}${
    t.retry ? `<div class="av ce-retry"><button type="button" data-ce-retry="${i}">${_cee(_cet('ce_ask_retry'))}</button></div>` : ''}${
    (t.read && t.read.length) ? `<ul class="ce-read">${t.read.map(r =>
      `<li><b>${_cee(r[0])}</b><span>${_cee(r[1])}</span></li>`).join('')}</ul>` : ''}${
    (t.cards || []).map((card, j) => ceCardHtml(card, i, j)).join('')}${ceAiFootHtml(t)}</div>`;
}
/* "✦ Copilot · check before sending" under every answer Copilot wrote, and
   never under one HaTi worked out (the ladder card, a standard's wording) —
   the reminder the panel's top line used to carry (Young, 6 Oct 2026) */
const ceAiFootHtml = t => t && t.ai ? `<p class="ce-aifoot"><b>&#10022;</b> ${_cee(_cet('ce_ai_check'))}</p>` : '';
/* ---- WHY CHANGE IT · WHAT THE NEW WORDING DOES (Young, 6 Oct 2026) ----
   Copilot's explanation over its wording is two labelled parts in everyday
   words (aiExplainSet, one place for both doors); the wording under it stays
   legal drafting. */
function ceExplainHtml(x){
  return `<div class="ce-explain"><p class="t"><b>${_cee(_cet('ce_why_change'))}</b> ${_cee(x.why)}</p><p class="t"><b>${_cee(_cet('ce_what_it_does'))}</b> ${_cee(x.does)}</p></div>`;
}
/* ---- THE GREETING CARRIES WHAT NOTHING ELSE ON THE PAGE SAYS ----
   (owner-approved 13 Sep 2026, group 1 of the build plan.)

   TWO FACTS, AND DELIBERATELY NOT A THIRD. The playbook's position is stated
   twice already — by Prepare redlines, which files a redline for every gap,
   and by this rail's own Playbook tab — so printing it here would be the third
   telling. What NOTHING states until you ask a question is what we settled
   with this counterparty before, and what they have asked for on this clause.
   Both were already computed and handed to the model; they were simply never
   shown to the reader.

   IT SPENDS NOTHING and adds no element: the rows are ceReadList's own markup,
   in the lane the greeting already occupies. A clause with neither fact draws
   exactly the sentence it drew before. */
/* AS A TAB, AS DRAWN: the two facts sit in Your ladder's table; where the ladder card draws its own table (it says what was
   settled), they are not said twice */
function ceTabGreetingHtml(){
  let lad = false; try { lad = !_cePrep && !!ceLadderRow(); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTabGreetingHtml', _); lad = false; }
  if (lad) return '';
  /* what they asked has its own section above; here only the lines that say something */
  const pb = cePlaybookLine(), pc = cePrecedentLine();
  return ceTabBeforeHtml([pb ? ['ruby', pb] : null, pc ? ['steel', pc] : null].filter(Boolean));
}
/* BEFORE YOU ANSWER (the Editor tab, L+S): a line per fact, a soft mark each; nothing said, no section */
function ceTabBeforeHtml(lines){
  if (!lines || !lines.length) return '';
  return `<section class="ce-sec ce-tlad is-ls"><div class="ce-sh"><span>${_cee(_cet('ce_tab_before'))}</span></div>${lines.map(([tone, t]) => `<div class="ce-tline"><span class="ce-tmk is-${tone}" aria-hidden="true">${tone === 'ruby' ? '!' : '\u21ba'}</span><span>${_cee(t)}</span></div>`).join('')}</section>`;
}
function ceGreetingHtml(){
  const cl = ceClause();
  const rows = [];
  const pc = cePrecedentLine();
  if (pc) rows.push([_cet('ce_read_precedent'), pc]);
  const ta = ceTheirAsk();
  if (ta) rows.push([_cet('ce_read_theirs'), ta]);
  /* ---- THE GREETING SENTENCE IS GONE (Young ruled it 23 Sep 2026, fix 5:
     "the greeting that filled the top of the panel goes") ----
     The card at the foot now says what Copilot is working on, so a sentence
     at the top saying the same was the fact printed twice. THE TWO FACTS
     STAY where there are any — they are the reason this function exists (13
     Sep 2026) and nothing else on the page states them. */
  void cl;
  return rows.length ? `<div class="ce-ai"><ul class="ce-read">${rows.map(r =>
      `<li><b>${_cee(r[0])}</b><span>${_cee(r[1])}</span></li>`).join('')}</ul></div>` : '';
}
/* ONE CARD SHAPE, whether it comes from the chat or from the scan, because
   both hand wording to the same Apply. What a card must always carry: what it
   rests on, the wording it proposes marked against what stands, and a way to
   say whether it was any good. */
function ceCardHtml(card, i, j){
  /* ---- MARKED AGAINST WHAT IT WOULD REPLACE ----
     A card about a held passage proposes wording for THOSE WORDS, so marking it
     against the whole clause would strike out every sentence around it and read
     as a proposal to delete the clause. Marked against the passage it names, it
     reads as the change it is. */
  /* ---- APPLIED, IT STILL SHOWS ITS REDLINE (owner, 10 Nov 2026: "the
     jambo panel should also highlight the redline") ----
     Marked against the box, a card the box already holds marks NOTHING and
     read as plain wording beside a paper full of marks. Once applied it is
     marked against what STANDS, the same marks the paper draws (ceCardPv). */
  const marked = ceRedlineHtml(ceCardPvBase(card), card.text || '', { changedOnly: true });
  /* ---- ON A CLAUSE UNDER DELETION A CARD IS A READING ---- (10 Sep 2026)
     Copilot may still advise — that is the whole of what this page owes the
     reader there — but its answer cannot be moved into the wording, because
     Apply is refused. So the two verbs that would put it there are not drawn:
     a verb that cannot work is not drawn, and a card offering Refine over an
     Apply that refuses is the same dead press one step further away. */
  const offerWording = !!card.text && !ceUnderDeletion() && card.mode !== 'ask';
  /* ---- STICKY BAR (Young, 7 Oct 2026, "Copilot Panel Tidy-up", reversing
     5 Oct "Fill the panel") ----
     No card round the wording and no window inside it: the wording is printed
     whole, marks and all, and the panel scrolls as ONE. Apply · Ask for a
     change · the votes stick to the panel's bottom edge while the suggestion
     is on screen. Expand is gone — there is nothing left to read elsewhere.
     ON THE RISK WALK the buttons dock into the walk's own footer instead
     (ONE FOOTER, ceRenderRiskSug), so the card draws none of its own. */
  const docked = String(i) === 'rk' && ceRiskDocks();
  return `<div class="ce-card ce-sug">
    <div class="n"><span>${_cee(card.name || _cet('ce_suggestion'))}</span><span class="g"></span>${
      card.chip ? `<span class="chip ${_ceea(card.chipTone || 'wait')}">${_cee(card.chip)}</span>` : ''}</div>
    ${card.line ? `<span class="l">${_cee(card.line)}</span>` : ''}
    ${card.cost ? `<span class="cost">${_cee(card.cost)}</span>` : ''}
    ${card.rests ? `<span class="r">${_cee(_cet('ce_rests_on', { on: card.rests }))}</span>` : ''}
    ${card.text ? `<span class="pv">${marked}</span>` : ''}
    ${card.prepared && _cePrep && _cePrep.inBox ? cePrepInBoxHtml() : docked ? '' : `<div class="av" data-ce-card="${i}:${j}"${offerWording ? ` data-st="${ceCardState(card)}"` : ''}>${offerWording ? ceCardActsInner(card, `${i}:${j}`) : ''}</div>`}
  </div>${ceCardAlsoHtml(card)}`;
}
/* WHAT THE CARD'S WORDING PANE DRAWS: the change against the box while it is
   on offer, against what stands once the box holds it. */
function ceCardPvBase(card){
  const applied = !!card && !card.passage && ceCardApplied(card);
  return card.passage ? card.passage.text : (applied ? _ceBase : _ceText);
}
/* ---- JAMBO'S ASK FOR ANOTHER CLAUSE STAYS OUT OF THIS ONE (owner, 10 Nov
   2026) ---- A draft that read "Amend 3.3 to add … Also amend 8.3 to add …"
   gave this clause only its own wording (pbDraftRead); 8.3's is shown here as
   its own suggestion with ONE door, Open 8.3 (ceGoClause). Nothing is written
   into 8.3 from here. */
function ceCardAlso(card){
  const it = card && card.std && card.std.kind === 'draft' ? card.std.item : null;
  return (it && Array.isArray(it.draftAlso)) ? it.draftAlso.filter(a => a && a.ref && a.words) : [];
}
function ceCardAlsoHtml(card){
  /* ONE builder, shared with the review window (rlAlsoHtml) */
  return ceCardAlso(card).map((a, k) => window.rlAlsoHtml ? rlAlsoHtml(a, ceClauseIdByRef(a.ref), k) : '').join('');
}
/* A CLAUSE BY ITS NUMBER: the one reading, negoClauseByRef */
function ceClauseIdByRef(ref){
  if (!_ceC || !window.negoClauseByRef) return null;
  const cl = negoClauseByRef(_ceC, ref);
  return cl ? String(cl.clauseId) : null;
}
/* ---- APPLY · DISCARD, THEN APPLIED · UNDO (Young, 10 Oct 2026, "one
   Copilot panel" — the same card on Playbook and Risks) ----
   Apply moves the wording into the box (nothing is filed); Discard sets the
   suggestion aside and leaves one quiet line with Undo. Once applied the card
   reads a pale-blue Applied and an amber Undo that takes the wording back out
   — only while the box still holds exactly what Apply left (card._after), so
   Undo never wipes typing done since. Painted in place (ceCardActsPaint) from
   ceRenderFoot, so the state follows the box as it changes. */
function ceCardState(card){
  if (!card) return 'offer';
  if (card._gone) return 'gone';
  const now = ceBoxNow(); const cur = _cePlain(now ? now.text : _ceText);
  if (card._after != null && cur === _cePlain(card._after)) return 'undoable';
  return ceCardApplied(card) ? 'applied' : 'offer';
}
function ceCardActsInner(card, key){
  const st = ceCardState(card);
  if (st === 'gone') return `<span class="ce-sug-gone">${_cee(_cet('ce_sug_discarded'))}</span><button type="button" class="u" data-ce-card-undo="${_ceea(key)}">${_cee(_cet('ce_sug_undo'))}</button>`;
  if (st === 'undoable' || st === 'applied') return `<button type="button" class="is-applied" disabled aria-disabled="true">${_cee(_cet('ce_sug_applied'))}</button>${
    st === 'undoable' ? `<button type="button" class="u" data-ce-card-undo="${_ceea(key)}">${_cee(_cet('ce_sug_undo'))}</button>` : ''}<button type="button" class="ce-show" data-ce-card-show="${_ceea(key)}">${_cee(_cet('ce_sug_show'))}</button>`;
  return `<button type="button" class="p" data-ce-apply="${_ceea(key)}">${_cee(_cet('ce_apply'))}</button><button type="button" class="d" data-ce-card-discard="${_ceea(key)}">${_cee(_cet('ce_sug_discard'))}</button>`;
}
function ceCardActsPaint(){
  if (!clauseEditorOpen()) return;
  const page = document.getElementById('clause-editor'); if (!page) return;
  page.querySelectorAll('.ce-sug .av[data-ce-card]').forEach(av => {
    const key = av.getAttribute('data-ce-card'), card = ceCardAt(key);
    if (!card || !av.firstElementChild) return;
    const want = ceCardState(card);
    if (av.getAttribute('data-st') === want) return;
    av.setAttribute('data-st', want);
    av.innerHTML = ceCardActsInner(card, key);
    /* the wording pane follows the same state (the outline reads data-st) */
    const sug = av.closest('.ce-sug');
    if (sug && card.text && !card.passage){
      const pv = sug.querySelector(':scope > .pv'); if (pv) pv.innerHTML = ceRedlineHtml(ceCardPvBase(card), card.text || '', { changedOnly: true });
    }
  });
}
/* COPILOT'S COUNTER IS IN THE BOX: no Apply to press — the state, the one
   way back ("Take it out"), and the note to the other side, drafted from
   Copilot's reason and theirs to change. */
function cePrepInBoxHtml(){
  const who = String((_ceC && _ceC.counterparty) || '').trim() || _cet('ce_prep_them');
  return `<div class="av ce-prep-in"><span class="ce-inbox">&#10003; ${_cee(_cet('ce_prep_inbox'))}</span>
      <button type="button" data-ce-act="prep-out">${_cee(_cet('ce_prep_out'))}</button></div>
    <label class="ce-prep-note"><span class="k">${_cee(_cet('ce_prep_note_to', { who }))}</span>
      <textarea id="ce-prep-note" rows="3" maxlength="1000">${_cee(_cePrep.note || '')}</textarea>
      <span class="h">${_cee(_cet('ce_prep_note_hint'))}</span></label>`;
}
/* Copilot's counter goes into the box — on arrival and on Apply — through
   ceApply, the one door into the wording. Its refusals stand (a clause under
   deletion, a reading that hides the marks): the card then keeps its Apply. */
function cePrepPut(opts = {}){
  if (!_cePrep || !clauseEditorOpen()) return false;
  const before = _ceText;
  if (ceRich(_cePrep.wording) === _ceText){ _cePrep.inBox = true; }
  else if (ceApply(_cePrep.wording, _cet('ce_step_copilot'), { quiet: !!opts.quiet })){ _cePrep.before = before; _cePrep.inBox = true; }
  if (_cePrep.inBox){ ceRenderLane(); ceRenderFoot(); }
  return _cePrep.inBox;
}
function cePrepOut(){
  if (!_cePrep || !_cePrep.inBox) return false;
  const back = _cePrep.before != null ? _cePrep.before : _ceBase;
  if (back !== _ceText && !ceApply(back, _cet('ce_step_prep_out'), { quiet: true })) return false;
  _cePrep.inBox = false;
  ceRenderLane(); ceRenderFoot();
  ceSay(_cet('ce_prep_taken_out'), 'ok');
  return true;
}
function ceRenderChips(){
  if (!clauseEditorOpen()) return;
  const box = _ceQ('#ce-chips'); if (!box) return;
  if (_ceTab === 'risks'){ box.innerHTML = (window.riskChipsHtml && _ceC) ? riskChipsHtml(_ceC) : ''; return; }
  const qs = [];
  let rows = null;
  /* ---- THE READY-MADE QUESTIONS FOLLOW THE SCOPE ----
     With a passage held they are THE STRIP'S OWN THREE, word for word and key
     for key — shorten it, make it firmer, plain English — which are the three
     things anybody asks about one sentence and are already written in both
     languages. With nothing held they are the clause's own four or five.

     THE SAME CHIPS, NOT A SECOND SET: each is a question typed into the same
     box and pressed through the same ceAsk, so what narrows the ask is the
     PASSAGE rather than which chip was pressed. One attribute, one row, one
     line that draws it either way. */
  if (_ceSel && _ceSel.mode === 'ask'){
    /* ASK: questions, not rewrites — nothing here can end in an Apply. */
    qs.push(_cet('ce_q_words_mean'), _cet('ce_q_words_standard'), _cet('ce_q_words_risk'));
  } else if (!_ceSel && _ceWhole){
    /* THE WHOLE CONTRACT (fix 5): questions about any part of it. */
    qs.push(_cet('ce_q_contract_risks'), _cet('ce_q_contract_missing'), _cet('ce_q_contract_end'));
  } else if (_ceSel){
    qs.push(_cet('ce_inline_shorten'), _cet('ce_inline_firmer'), _cet('ce_inline_plain'));
  } else {
    const on = ceOnTable(), theirs = on.find(x => x.authorSide === 'counterparty');
    if (theirs) qs.push(_cet('ce_q_answer', { id: theirs.id }));
    /* ---- AND ONE OF THEM CANNOT BE ASKED ON A DELETION ---- (10 Sep 2026)
       "Give me a softer version" asks for replacement wording, and on a clause
       the other side wants removed there is nothing to soften and nowhere for
       the answer to go — Apply is refused there. The other three still stand:
       how to answer the ask, what our playbook says, what the risk is, and what
       the clause says in plain English are all questions about a clause you may
       be about to lose. */
    /* ---- NEVER MORE THAN FOUR, IN ONE LINE OF PRIORITY (Young, 5 Oct 2026,
       "Copilot Panel Tidy": "prepared questions here or in risk should never
       be more than 4") ----
       The eight stand in one order and the FIRST FOUR THAT APPLY are drawn:
       their ask (the work owed) · our standard · our fallback · Copilot's
       draft · the risk · softer · plain English · the playbook. Anything off
       the row can still be typed. The three standard ones are NOT questions
       to Copilot (data-ce-std, never data-ce-chip): they put the company's
       wording on a card, with no call (ceStdPress). */
    rows = [
      theirs ? { q: _cet('ce_q_answer', { id: theirs.id }) } : null,
      ...ceStdChips(),
      { q: _cet('ce_q_risk') },
      ceUnderDeletion() ? null : { q: _cet('ce_q_softer') },
      { q: _cet('ce_q_plain') },
      { q: _cet('ce_q_our_standard') },
    ].filter(Boolean);
  }
  box.innerHTML = (rows || qs.map(q => ({ q }))).slice(0, CE_CHIPS_MAX).map(x => x.std
    ? `<button type="button" class="is-std" data-ce-std="${_ceea(x.std)}"${x.cost ? ` title="${_ceea(x.cost)}"` : ''}>${_cee(x.q)}</button>`
    : `<button type="button" data-ce-chip="${_ceea(x.q)}">${_cee(x.q)}</button>`).join('');
}
/* THE CEILING ON EVERY ROW OF PREPARED QUESTIONS — here and in the risk walk
   (riskChipsHtml holds its own four). */
const CE_CHIPS_MAX = 4;
/* THE STANDARD THIS CLAUSE DEPARTS FROM: the first open finding on THIS
   clause in the check already on the record (nothing is run here). Where a
   clause departs from more than one standard, the first is the one the chips
   act on, and the card's reason names it. null where the check has not run
   or the clause meets every standard. */
function ceStdItem(){
  try{
    const open = v => !!v && (window.pbVerdictOpen ? pbVerdictOpen(v) : !/^(aligned|ok|na)$/.test(String(v.status || '')));
    return ceScanGroups().here.find(it => it && open(it.v)) || null;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceStdItem', _); return null; }
}
/* WHAT A STANDARD QUESTION WOULD BRING, one reading for the chip's hover and
   the card: "Use our standard" changes only the figure where HaTi found it
   (the smallest change, folded in); otherwise pbFitInto puts the wording in
   the block the finding quoted; otherwise it is the whole wording. null where
   that wording does not exist. */
function ceStdWording(it, kind){
  if (!it) return null;
  /* JAMBO'S DRAFT IS PLACED WHERE THE PRODUCER PLACED IT (pbDraftRead → an
     added sentence is ADDED, never swapped over the quote; 10 Nov 2026) */
  if (kind === 'draft' && it.draftFit && it.draftFit.html && String(it.draft || '').trim())
    return { text: it.draftFit.html, fitted: true };
  const fig = (kind === 'preferred' && it.fit && it.fit.kind === 'figure') ? it.fit : null;
  const words = String((fig ? fig.text : it[kind]) || '').trim();
  if (!words) return null;
  const into = (!fig && it.clauseId && window.pbFitInto) ? pbFitInto(it.oldHtml, it.v && it.v.quote, words) : null;
  const html = fig ? fig.html : (into ? into.html : null);
  return { text: html || words, fitted: !!html };
}
/* The three standard questions, each only where that wording exists, each
   saying on its hover what the press would change — so two wordings can be
   compared before either is pressed. */
function ceStdChips(){
  if (ceNoAi() || ceUnderDeletion()) return [];
  const it = ceStdItem(); if (!it) return [];
  return [['preferred', 'ce_use_standard'], ['fallback', 'ce_use_fallback'], ['draft', 'ce_use_draft']]
    .map(([k, key]) => { const w = ceStdWording(it, k); return w ? { q: _cet(key), std: k, cost: ceCostLine(_ceText, w.text) || '' } : null; })
    .filter(Boolean);
}
/* ---- A STANDARD QUESTION PUTS THE WORDING ON A CARD, AND NOTHING ELSE ----
   A "you" turn and a Suggested wording card through the same card builder
   Copilot's answers use, badged Our standard / Our fallback / Copilot's draft,
   with the reason (pbVerdictWords). No model call. The wording is placed the
   way the old Playbook scan placed it: "Use our standard" changes only the
   figure where HaTi found it (the smallest change, folded in), else pbFitInto
   puts the standard in the block the finding quoted, else the whole wording.
   NOTHING REACHES THE BOX UNTIL APPLY. */
function ceStdPress(kind){
  if (!clauseEditorOpen() || ceNoAi()) return false;
  const it = ceStdItem(); if (!it) return false;
  const k = ['preferred', 'fallback', 'draft'].includes(kind) ? kind : 'preferred';
  const v = it.v || {};
  const w = ceStdWording(it, k);
  if (!w) return false;
  const label = _cet(k === 'preferred' ? 'ce_use_standard' : k === 'fallback' ? 'ce_use_fallback' : 'ce_use_draft');
  _ceThread.push({ who: 'you', text: label });
  _ceThread.push({ who: 'ai', text: '', read: [],
    cards: [{ name: _cet('ce_suggestion'), chip: ceWordingLabel(k), chipTone: k === 'draft' ? 'wait' : 'std',
      line: '', cost: ceCostLine(_ceText, w.text) || '', rests: window.pbVerdictWords ? String(pbVerdictWords(v)) : String(v.position || ''),
      text: w.text, passage: null, std: { kind: k, fitted: w.fitted, item: it } }] });
  _ceTab = 'chat';
  ceRenderTabs(); ceRenderLane();
  return true;
}
/* ---- THE ASK YOU CAME WITH WAITS ON THE CLAUSE (owner, 13 Oct 2026: "when
   i click on the start redlining, i get screen 2 next which has no question
   nor do I know what is supposed to happen") ----
   "Start redlining with this ask" lands here (rlLandOn) and the ask the
   reader was just reading is put on a card in Jambo's panel: one line saying
   what happens next, then the ask placed as the smallest change (pbFitInto at
   the point's quote), its cost, and Apply · Discard. It is a STANDARD CARD in
   all but name, so Apply goes through ceStdApply and its seatbelt. NOTHING
   REACHES THE BOX UNTIL APPLY, and nothing is filed until Save. No model call. */
function ceOfferAsk(words, quote){
  if (!clauseEditorOpen() || ceNoAi()) return false;
  const w = String(words || '').trim(); if (!w) return false;
  cePullText();
  const into = window.pbFitInto ? pbFitInto(_ceText, quote, w) : null;
  const text = into ? into.html : w;
  const label = (() => { try{ return ceClauseLabel(ceClause()) || ''; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceOfferAsk', _); return ''; } })();
  _ceThread.push({ who: 'ai', text: _cet('ce_landed_say'), read: [],
    cards: [{ name: _cet('ce_landed_ask'), chip: ceWordingLabel('draft'), chipTone: 'wait',
      line: '', cost: ceCostLine(_ceText, text) || '', rests: '',
      text, passage: null, std: { kind: 'draft', fitted: !!into, item: { oldHtml: _ceText, v: { quote: String(quote || '') }, clauseLabel: label, draft: '' } } }] });
  _ceTab = 'chat';
  ceRenderTabs(); ceRenderLane();
  return true;
}
/* ---- CAME FROM "WHAT TO WATCH": THE POINTS, TICKED (owner picked "Legora with ticks", 11 Nov 2026: "why is it
   when i press start redline … there is no reference moving to editor asking jambo what to edit?"; then "the
   numbers are wasting valuable space so delete them. The check box should do the job highlight which sentences in
   the clauses that are in question") ----
   Start redlining on the Clauses tab carries the clause's points (stkRedlineGo → land.points → rlLandOn). Here they
   are Jambo's first words: one row each, a tick box (all ticked) in front, what is at stake, its words on the paper
   quoted. The ticked points' words are highlighted on the clause (a CSS Custom Highlight, nothing in the box moves);
   unticking a row takes its highlight off. ONE black button drafts for the ticked set through the ONE ask door
   (ceAsk; the points ride in the playbook line, cePointsAsk) and its answer is the usual Apply · Discard card;
   Not now (or the ask box's × on "N points") puts them away. Nothing is spent or filed until a press. */
const CE_PTS_HL = 'ce-watch';
function ceOfferPoints(points){
  if (!clauseEditorOpen() || ceNoAi()) return false;
  const list = (Array.isArray(points) ? points : []).map(p => ({ t: String((p && p.t) || '').trim(), q: String((p && p.q) || '').trim(),
    s: p && p.s === 'need' ? 'need' : 'look', on: true })).filter(p => p.t);
  if (!list.length) return false;
  _cePts = { list };
  _ceTab = 'chat';
  ceRenderTabs(); ceRenderLane(); ceRenderScope();
  return true;
}
const cePtsTicked = () => (_cePts ? _cePts.list.filter(p => p.on) : []);
function cePointsHtml(){
  if (!_cePts || _ceTab !== 'chat') return '';
  const list = _cePts.list, k = cePtsTicked().length;
  const lab = ceClauseLabel(ceClause()) || '';
  const m = /^\s*(\d+(?:\.\d+)*)/.exec(lab);
  const tick = '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';
  /* "✦ You came from What to watch on 3 · 4 points…", the place named in bold, as drawn */
  const say = _cee(_cetn('ce_pts_say', list.length, { n: list.length, clause: m ? m[1] : lab, what: '\u0001' })).replace('\u0001', `<b>${_cee(_cet('stk_watch_h'))}</b>`);
  /* AS A TAB, AS DRAWN: a section, "To fix" and its count, each point a row (tick, what is at stake, its § and words), one
     black button across; no "You came from …" sentence and no Not now (unticking leaves a point alone) */
  if (ceTabbed()){
    const n = m ? m[1] : '';
    return `<section class="ce-sec ce-pts is-tab" data-ce-pts><div class="ce-sh"><span>${_cee(_cet('ce_tab_fix_h'))}</span><span>${list.length}</span></div>
    <ul class="ce-pts-list">${list.map((p, i) => `<li class="ce-pt${p.on ? ' is-on' : ''}"><button type="button" class="ce-pt-tick" role="checkbox" aria-checked="${p.on}" data-ce-pt="${i}" aria-label="${_ceea(_cet('ce_pts_tick'))}">${p.on ? tick : ''}</button><div class="ce-pt-w"><span class="ce-pt-t">${_cee(p.t)}</span>${p.q ? `<span class="ce-pt-q">${n ? '§' + _cee(n) + ' ' : ''}<q>${_cee(p.q)}</q></span>` : ''}</div></li>`).join('')}</ul>
    <button type="button" class="ce-tdraft" data-ce-act="pts-draft"${k ? '' : ` disabled aria-disabled="true" title="${_ceea(_cet('ce_pts_none'))}"`}>${_cee(k ? _cet('ce_tab_fix_go') : _cet('ce_pts_none'))}</button></section>`;
  }
  return `<div class="ce-ai ce-pts" data-ce-pts><p class="t"><b class="ce-pts-mk" aria-hidden="true">✦</b> ${say}</p>
    <ul class="ce-pts-list">${list.map((p, i) => `<li class="ce-pt${p.on ? ' is-on' : ''}"><button type="button" class="ce-pt-tick" role="checkbox" aria-checked="${p.on}" data-ce-pt="${i}" aria-label="${_ceea(_cet('ce_pts_tick'))}">${p.on ? tick : ''}</button><div class="ce-pt-w"><span class="ce-pt-t">${_cee(p.t)}</span>${p.q ? `<q class="ce-pt-q">${_cee(p.q)}</q>` : ''}</div></li>`).join('')}</ul>
    <div class="ce-pts-acts"><button type="button" class="ui-btn ui-btn-primary" data-ce-act="pts-draft"${k ? '' : ` disabled aria-disabled="true" title="${_ceea(_cet('ce_pts_none'))}"`}>${_cee(k ? _cetn('ce_pts_draft', k, { n: k }) : _cet('ce_pts_none'))}</button><button type="button" class="ui-link" data-ce-act="pts-off">${_cee(_cet('ce_pts_off'))}</button></div></div>`;
}
/* the ticked points, told to Jambo beside the question (the playbook line) — never shown as the reader's words */
function cePointsAsk(){
  const on = cePtsTicked(); if (!on.length) return '';
  return _cet('ce_pts_prompt') + '\n' + on.map(p => '- ' + p.t + (p.q ? ' (the words: "' + p.q + '")' : '')).join('\n');
}
function cePointsToggle(i){
  const p = _cePts && _cePts.list[Number(i)]; if (!p) return;
  p.on = !p.on;
  ceRenderLane(); ceRenderScope();
}
function cePointsOff(){
  if (!_cePts) return;
  _cePts = null;
  cePointsUnpaint(); ceRenderTabs(); ceRenderLane(); ceRenderScope();
}
function cePointsDraft(){
  const k = cePtsTicked().length; if (!k || _ceBusy) return;
  Promise.resolve(ceAsk(_cetn('ce_pts_draft_q', k, { n: k }))).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:cePointsDraft', err));
}
function cePointsUnpaint(){
  try { if (typeof CSS !== 'undefined' && CSS.highlights) CSS.highlights.delete(CE_PTS_HL); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:cePointsUnpaint', _);}
}
/* the ticked points' words on the clause, found across the box's text nodes (struck runs left out), whitespace folded */
function cePointsPaint(){
  if (typeof CSS === 'undefined' || !CSS.highlights || typeof globalThis.Highlight !== 'function') return 0;
  const on = cePtsTicked().filter(p => p.q);
  const root = clauseEditorOpen() ? (_ceQ('#ce-clausebody') || _ceQ(`#ce-doc [data-clause="${(window.CSS && CSS.escape) ? CSS.escape(String(_ceClauseId)) : _ceClauseId}"]`)) : null;
  if (!on.length || !root){ cePointsUnpaint(); return 0; }
  ceEnsureStyle();
  const map = []; let txt = '';
  const walk = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  while (walk.nextNode()){
    const n = walk.currentNode, el = n.parentElement;
    if (el && el.closest && el.closest('del, [data-ce-mark="del"]')) continue;
    const v = String(n.nodeValue || '');
    for (let j = 0; j < v.length; j++){
      const ch = /\s/.test(v[j]) ? ' ' : v[j];
      if (ch === ' ' && txt.endsWith(' ')) continue;
      txt += ch; map.push([n, j]);
    }
  }
  const fold = x => x.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  const hay = fold(txt).toLowerCase();
  const ranges = [];
  on.forEach(p => {
    const nd = fold(p.q.replace(/\s+/g, ' ').trim()).toLowerCase(); if (nd.length < 4) return;
    const at = hay.indexOf(nd); if (at < 0) return;
    const a = map[at], b = map[at + nd.length - 1]; if (!a || !b) return;
    try { const r = document.createRange(); r.setStart(a[0], a[1]); r.setEnd(b[0], b[1] + 1); ranges.push(r); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:cePointsPaint', _);}
  });
  if (ranges.length) CSS.highlights.set(CE_PTS_HL, new globalThis.Highlight(...ranges)); else cePointsUnpaint();
  return ranges.length;
}
/* ---- "OPEN 8.3" ARRIVES WITH JAMBO'S WORDING (owner, 10 Nov 2026) ----
   The other clause's ask from a draft (pbDraftRead's `also`) is put on a card
   here, as the ask you came with is (ceOfferAsk): one line saying where you
   came from, the wording placed in the block numbered `ref` — ADDED after it
   (pbFitAdd) or, for "to read", in its place (pbSwapBlock, its number kept) —
   and Apply · Discard through ceStdApply and its seatbelt. NOTHING REACHES THE
   BOX UNTIL APPLY, and nothing is filed until File. No model call. */
function ceOfferCarried(carry){
  if (!clauseEditorOpen() || ceNoAi() || !carry) return false;
  const w = String(carry.words || '').trim(); if (!w) return false;
  cePullText();
  const ref = String(carry.ref || '').replace(/\.$/, '');
  /* the ONE placing (pbPlaceAt), shared with the review window and Prepare redlines */
  let html = null;
  try{ const f = window.pbPlaceAt ? pbPlaceAt(_ceText, ref, w, !!carry.add) : null; html = f ? f.html : null; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceOfferCarried (1)', _); html = null; }
  const text = html || w;
  const label = (() => { try{ return ceClauseLabel(ceClause()) || ''; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceOfferCarried (2)', _); return ''; } })();
  _ceThread.push({ who: 'ai', text: _cet('ce_carried_say', { from: String(carry.from || '').trim() || _cet('ce_this_clause'), ref }), read: [],
    cards: [{ name: _cet('ce_suggestion'), chip: ceWordingLabel('draft'), chipTone: 'wait',
      line: '', cost: ceCostLine(_ceText, text) || '', rests: '',
      text, passage: null, std: { kind: 'draft', fitted: !!html, item: { oldHtml: _ceText, v: { quote: '' }, clauseLabel: label, draft: w } } }] });
  _ceTab = 'chat';
  ceRenderTabs(); ceRenderLane();
  return true;
}
/* APPLY ON A STANDARD CARD: the seatbelt where the wording would replace
   words the finding never quoted, then the box — and the idea-22 record: a
   Copilot draft that was on offer and passed over for our own wording is a
   refusal of the draft; applying the draft itself is its acceptance. */
async function ceStdApply(card){
  const sd = card && card.std; if (!sd) return false;
  const it = sd.item || {};
  const words = String(card.text || '');
  if (!sd.fitted && window.pbUnquotedLoss){
    let gone = 0;
    try{ gone = pbUnquotedLoss(it.oldHtml, it.v && it.v.quote, words); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceStdApply (1)', _); gone = 0; }
    if (gone > 0 && window.confirmDialog){
      const name = (window.clauseNameShown && it.clauseLabel) ? clauseNameShown(it.clauseLabel) : (it.clauseLabel || _cet('ng_this_clause'));
      const ok = await confirmDialog({ title: _cet('ng_pb_broad_title'),
        message: _cet('ng_pb_broad_ask', { n: gone, clause: name }), confirmLabel: _cet('ng_pb_broad_go') });
      if (!ok) return false;
    }
  }
  const draft = String(it.draft || '').trim();
  let trace = null;
  if (draft && window.aiTraceNote){
    try{
      trace = aiTraceNote(_ceC, { feature: 'playbook', kind: 'wording', clauseId: it.clauseId || null,
        clauseLabel: it.clauseLabel || (it.v && it.v.category) || '', what: draft, rested: (it.v && it.v.category) || '', hash: null });
      if (sd.kind !== 'draft') aiTraceRefuse(_ceC, trace, _cet('ce_trace_used_ours'));
      if (window.aiTraceSave) aiTraceSave(_ceC);
    }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceStdApply (2)', _); trace = null; }
  }
  const done = ceApply(words, _cet('ce_step_playbook')) !== false;
  try{ if (done && trace && sd.kind === 'draft' && window.aiTraceApplied){
    aiTraceApplied(_ceC, trace, _ceText);
    if (window.aiTraceSave) aiTraceSave(_ceC);
  } }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceStdApply (3)', _);}
  return done;
}

/* ============================================================================
   THE ASK
   ----------------------------------------------------------------------------
   Through copilotPropose — the product's own drafting call, the same one the
   clause panel and the selection menu use. Nothing here is a private channel
   to the model and nothing here files anything: what comes back lands on a
   card, and Apply moves it into the box.

   WHAT IT READ IS OUR OWN READING, NOT THE MODEL'S. The three facts printed
   above the card — the playbook position, what this workspace has settled
   before, what the other side actually asked — are computed here from the
   record and PASSED IN. A model naming its own sources cannot be checked; a
   list built from the record can. It is also what the card's "rests on" line
   quotes, so the basis and the wording travel together.

   ONE CARD PER ASK, and that is a deliberate difference from the approved
   render, which showed two or three ways to answer. Each alternative is a
   separate paid call to the model; asking for a firmer or a plainer version is
   one press on the chips below, so the reader spends that money when they want
   it rather than every time.
   ========================================================================== */
function cePlaybookLine(){
  try{
    const v = ceClauseDeviations();
    return v.length ? _cet('ce_pb_flags', { list: v.map(x => x.category).join(', ') }) : '';
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:cePlaybookLine', _); return ''; }
}
/* WHICH DEVIATIONS ARE ABOUT THE CLAUSE IN FRONT OF THE READER (owner-asked
   26 Aug 2026, after the commentary bug — see COMMENTARY IS NOT WORDING in
   THE MAP for how it surfaced).

   This read EVERY deviation on the whole contract and handed the categories to
   the model while the reader was editing ONE clause. The sentence was true —
   it said "this contract" — and it was still the wrong thing to say here: on
   Clause 2 the model was shown a Clause 5 concern, noticed the mismatch, and
   wrote that observation where the wording goes. It was right and the product
   had handed it a confusing question.

   THE OTHER TWO FACTS ON THIS LIST WERE ALREADY CLAUSE-SCOPED — cePrecedentLine
   reads this clause's lead change and ceTheirAsk reads this clause's asks — so
   the playbook line was the odd one out rather than this being a new rule.

   IT ASKS rlPbFindClause, THE ONE MATCHER, and never a second copy of "which
   clause is this rule about": the rail beside it locates its findings the same
   way, so the two can never disagree about what belongs here. A deviation the
   matcher cannot place is left out — after the 26 Aug tightening it refuses
   when it is not sure, and attributing an unplaced rule to whichever clause
   happens to be open is the reported fault in quieter clothes.

   WHAT IT COSTS, SAID OUT LOUD: a reader who asks Copilot a whole-contract
   question from inside this page no longer has the other clauses' flags in
   front of it. The Playbook scan tab in the same rail still shows all of them,
   and being told about a rule that is not about this clause is what produced
   the report. */
function ceClauseDeviations(){
  const all = (((_ceC && _ceC.playbook) || {}).verdicts || [])
    .filter(x => x && x.status === 'deviation');
  if (!all.length || !_ceClauseId) return [];
  if (!window.rlPbFindClause) return [];
  return all.filter(v => {
    if (!v.quote) return false;
    try{ const cl = rlPbFindClause(_ceC, v.quote, v.category); return !!cl && cl.clauseId === _ceClauseId; }
    catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceClauseDeviations', _); return false; }
  });
}
function cePrecedentLine(){
  const on = ceOnTable(), lead = _ceLead || on[0];
  if (!lead) return '';
  try{
    if (!window.precedentForChange || !window.precedentLine) return '';
    const p = precedentForChange(_ceC, lead);
    return p ? String(precedentLine(p) || '').replace(/<[^>]*>/g, '').trim() : '';
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:cePrecedentLine', _); return ''; }
}
/* ---- WHAT THE OTHER SIDE HAS ACTUALLY ASKED FOR ---- (10 Sep 2026)
   It named the change and its reason and NEVER THE ASK, so on a deletion it
   handed Copilot a clause and no proposal — which is why the rail had nothing
   to say about the one thing on the page. It says the ask now.

   IT STATES A FACT OFF THE RECORD AND ASKS FOR NOTHING NEW: no extra call, no
   extra spend. The clause's own wording already reaches the model through
   copilotPropose's `passage`, which on a deletion falls back to the standing
   wording — so what was missing was the sentence saying it is the wording that
   would go, and that is what this adds. */
function ceTheirAsk(){
  const theirs = ceOnTable().find(x => x.authorSide === 'counterparty');
  if (!theirs) return '';
  const why = String(theirs.why || '').trim();
  if (ceRemovesWording(theirs))
    return why ? _cet('ce_their_ask_del_why', { id: theirs.id, why })
      : _cet('ce_their_ask_del', { id: theirs.id });
  return why ? _cet('ce_their_ask_why', { id: theirs.id, why }) : _cet('ce_their_ask', { id: theirs.id });
}
function ceReadList(){
  const out = [];
  const pb = cePlaybookLine();
  out.push([_cet('ce_read_playbook'), pb || _cet('ce_read_playbook_none')]);
  const pc = cePrecedentLine();
  if (pc) out.push([_cet('ce_read_precedent'), pc]);
  const ta = ceTheirAsk();
  if (ta) out.push([_cet('ce_read_theirs'), ta]);
  out.push([_cet('ce_read_wording'), _cet('ce_read_wording_v', {
    clause: ceClauseLabel(ceClause()) || _cet('ce_this_clause') })]);
  return out;
}

/* ---- WHAT "THE WHOLE CONTRACT" IS WHEN IT IS ASKED ABOUT (fix 5) ----
   The wording as it stands — the round's baseline with every adopted change
   in it — which is what the paper beside the rail reads as. Its own reading,
   never a second one: negoResolvedText is what the round close writes. */
function ceWholeText(){
  try{ if (window.negoResolvedText){ const t = String(negoResolvedText(_ceC) || ''); if (t.trim()) return t; } }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWholeText (1)', _);}
  try{ if (window.playbookText) return String(playbookText(_ceC) || ''); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWholeText (2)', _);}
  return '';
}
/* The ask carries the whole contract as ONE message; the context says so, and
   the chat route lets that one message reach the document ceiling rather than
   the per-turn one (a question is short; a contract is not). */
function ceWholeContext(){
  let ctx = null;
  try{ ctx = (typeof window.buildAssistantContext === 'function') ? buildAssistantContext() : null; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWholeContext', _); ctx = null; }
  return Object.assign({}, ctx || {}, { wholeDoc: true });
}
/* ============================================================================
   A CHANGE ACROSS THE WHOLE CONTRACT, ONE REDLINE PER CLAUSE (owner, 1 Dec 2026: "let Jambo make changes on the whole
   contract too … one change per clause, and you press Apply on the ones you want" — "build it")
   ----------------------------------------------------------------------------------------------------------------------
   On the whole contract a sentence that ASKS FOR A CHANGE ("make all payment terms 30 days") is read by the amendment's
   own reader (POST /api/ai/amend, mode 'redline'): the smallest set of clause changes, each the words that change quoted
   verbatim and the words that replace them. Each is placed on the clause that holds those words NOW (negoClauseNowById)
   and drawn as the editor's own suggestion card, marked against the clause. NOTHING IS FILED until a person presses
   Apply on a row, and Apply files that one clause's wording through the one funnel (negoEditClause), so every
   guard stands: the desk, review, a colleague's lock, a signed paper. A question asked there is still only answered.
   A row that cannot be placed says so; what no clause covers is said (notFound), never invented. */
/* does the sentence ask for a change? A question ("…?", "what/where/why…") is not; "can you change…?" is */
/* ONE VERB LIST for "is this a change?" (fresh-eyes check, 3 Dec 2026: Jambo's box sent "tighten clauses 3 and 5" here as
   a change — sayEditOf's SAY_VERB — and this list, lacking tighten/edit/revise…, answered it as a question: nothing
   drafted). The two lists now carry the same verbs, and the same friendly openings (ok, hey, Jambo). */
const CE_WHOLE_VERBS = 'make|change|replace|add|insert|remove|delete|strike|cap|set|raise|increase|lower|reduce|extend|shorten|amend|rewrite|re-?word|redraft|redline|edit|revise|tighten|soften|simplify|update|rename|substitute|limit|swap|align|harmoni[sz]e';
const CE_WHOLE_VERBS_SV = 'ändra|ersätt|lägg\\s+till|ta\\s+bort|stryk|höj|sänk|förläng|förkorta|byt|begränsa|skriv\\s+om|uppdatera';
const CE_WHOLE_LEAD = '^\\s*(?:(?:ok|okay|hey|hi|jambo)[\\s,!]+)*';
const CE_WHOLE_ASK_RE = new RegExp(CE_WHOLE_LEAD + '(?:please\\s+|kindly\\s+)?(?:' + CE_WHOLE_VERBS + '|' + CE_WHOLE_VERBS_SV + ')\\b', 'i');
const CE_WHOLE_PLEASE_RE = new RegExp(CE_WHOLE_LEAD + '(?:can|could|would|will)\\s+you\\s+(?:please\\s+)?(?:' + CE_WHOLE_VERBS + ')\\b|' + CE_WHOLE_LEAD + '(?:kan|skulle)\\s+du\\s+(?:ändra|ersätta|lägga\\s+till|ta\\s+bort|stryka|höja|sänka|förlänga|förkorta|byta|begränsa|skriva\\s+om|uppdatera)\\b', 'i');
function ceWholeIsChange(q){
  const t = String(q || '').trim(); if (!t) return false;
  if (CE_WHOLE_PLEASE_RE.test(t)) return true;
  return !/\?\s*$/.test(t) && CE_WHOLE_ASK_RE.test(t);
}
/* who may have a change drafted here: our side, someone who may act on the contract, a paper not yet signed */
function ceWholeMayChange(){
  if (!_ceC || ceNoAi() || ceSide() !== 'owner') return false;
  if (typeof window.mayActOn === 'function' && !window.mayActOn(_ceC)) return false;
  if (typeof window.negoWordingFrozen === 'function' && window.negoWordingFrozen(_ceC)) return false;
  return true;
}
/* the quoted words, found in the clause as it reads now — spaces and quote marks as the paper has them */
function ceWholeFind(text, quote){
  const q = String(quote || '').trim(); if (!q) return null;
  const words = q.split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['\u2018\u2019]/g, "['\u2018\u2019]").replace(/["\u201c\u201d]/g, '["\u201c\u201d]'));
  for (const flags of ['', 'i']){
    let re = null; try { re = new RegExp(words.join('\\s+'), flags); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWholeFind', _); re = null; }
    const m = re ? re.exec(String(text || '')) : null;
    if (m) return [m.index, m.index + m[0].length];
  }
  return null;
}
/* ---- WHAT THE CLAUSE READS NOW, FOR A WHOLE-CONTRACT ROW (fresh-eyes check, 3 Dec 2026) ----
   A row's new wording was built ONCE, when Jambo answered, and Apply filed that stored wording: two rows on one clause
   ("30 days" and "KES 5,000,000"), Apply A then Apply B, left only B (our second change on a clause in a round is
   folded as a revision of the first), and a colleague's change filed meanwhile was undone the same way. So the row
   keeps Jambo's ITEM and the wording is built at the press from the clause as it stands NOW: our own side's live ask
   on it (the editor's own reading of a change, ceProposedOf; negoLeadChange picks which, as the paper draws it),
   else the standing wording (negoClauseNowById). One reader for placing and for Apply, so the two cannot disagree. */
function ceWholeNowOf(c, cl0){
  const cl = (typeof window.negoClauseNowById === 'function' ? negoClauseNowById(c, cl0.clauseId) : cl0) || cl0;
  const side = ceSide();
  const ours = (Array.isArray(c.changes) ? c.changes : []).filter(x => x && String(x.clauseId) === String(cl0.clauseId)
    && x.status === 'pending' && !x.withdrawn && x.authorSide === side
    && x.changeType !== 'insertClause' && x.changeType !== 'deleteClause');
  let lead = null;
  if (ours.length){
    try { lead = (typeof window.negoLeadChange === 'function' ? negoLeadChange(c, cl, ours) : null); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWholeNowOf', _); lead = null; }
    lead = lead || ours[ours.length - 1];
  }
  const asked = lead ? ceProposedOf(lead) : '';
  if (asked) return { text: String(ceWords(asked)), bodyHtml: asked };
  return { text: String(cl.text != null ? cl.text : (window.richToText ? richToText(cl.bodyHtml || '') : '')), bodyHtml: String(cl.bodyHtml || '') };
}
/* the item's words changed in that reading: before, after and the body to file — null where its quote is not there */
function ceWholeBuild(now, it){
  const text = now.text, at = ceWholeFind(text, it.signed);
  if (!at) return null;
  const after = (text.slice(0, at[0]) + (it.op === 'delete' ? '' : String(it.amended || '')) + text.slice(at[1])).replace(/[ \t]{2,}/g, ' ');
  if (after === text) return null;
  const html = after.trim() ? ((window.richFromTextEdit && richFromTextEdit(now.bodyHtml || '', after)) || (window.textToRich ? textToRich(after) : after)) : '';
  return { before: text, after, html };
}
/* one item of Jambo's answer, placed on its clause: the clause it is on, its words before and after, and the body to file */
function ceWholeRow(c, it){
  const row = { label: String(it.clauseLabel || it.clauseNumber || ''), why: String(it.why || ''), st: 'cant', clauseId: null,
    it: { signed: String(it.signed || ''), amended: String(it.amended || ''), op: String(it.op || '') } };
  const list = (typeof window.negoClauseList === 'function') ? negoClauseList(c) : [];
  /* the clause its number names first, then any clause that holds the words */
  const byRef = (it.clauseNumber && typeof window.negoClauseByRef === 'function') ? negoClauseByRef(c, it.clauseNumber) : null;
  const order = byRef ? [byRef].concat(list.filter(cl => String(cl.clauseId) !== String(byRef.clauseId))) : list;
  for (const cl0 of order){
    const b = ceWholeBuild(ceWholeNowOf(c, cl0), row.it);
    if (!b) continue;
    row.clauseId = String(cl0.clauseId);
    row.label = (typeof ceClauseLabel === 'function' ? ceClauseLabel(cl0) : '') || row.label;
    row.before = b.before; row.after = b.after;
    /* REMOVING A WHOLE CLAUSE HAS ITS OWN DOOR (f245 (7): this page changes wording) — said, never filed from here */
    if (!b.after.trim()){ row.say = _cet('ce_wh_whole_clause'); return row; }
    row.html = b.html;
    row.st = 'wait';
    return row;
  }
  return row;
}
async function ceWholeChange(q, opts = {}){
  const c = _ceC; if (!c) return;
  if (!opts.silent) _ceThread.push({ who: 'you', text: q });
  if (!window.copilotAvailable || !copilotAvailable() || typeof window.api !== 'function'){
    _ceThread.push({ who: 'ai', text: _cet('ce_not_connected') }); ceRenderLane(); return;
  }
  _ceBusy = true; ceRenderLane();
  let d = null, err = null;
  try { d = await api('ai/amend', 'POST', { text: ceWholeText(), ask: q, mode: 'redline' }, { quiet: true }); }
  catch (e){ err = e; }
  _ceBusy = false;
  if (!clauseEditorOpen() || _ceC !== c) return;   /* the reader left while it was thinking */
  if (err || !d){
    _ceThread.push({ who: 'ai', text: _cet('ce_ask_failed', { why: (err && err.message) || String(err || '') }), retry: q });
    ceRenderLane(); return;
  }
  const rows = (Array.isArray(d.items) ? d.items : []).map(it => ceWholeRow(c, it));
  const nf = (Array.isArray(d.notFound) ? d.notFound : []).map(m => String((m && m.what) || '')).filter(Boolean);
  _ceThread.push({ who: 'ai', ai: true, wh: { asked: q, rows, nf, cut: !!d.truncated } });
  ceRenderLane();
}
/* Jambo's changes, drawn as the editor's own suggestion cards: the clause, why, the marks, Apply · Skip */
function ceWholeHtml(t, i){
  const W = t.wh, rows = W.rows || [];
  const placed = rows.filter(r => r.clauseId).length;
  const head = placed ? _cetn('ce_wh_head', placed, { n: placed }) : _cet('ce_wh_none');
  const chip = r => r.st === 'filed' ? ['ok', _cet('ce_wh_filed')] : r.st === 'refused' ? ['no', _cet('ce_wh_refused')]
    : r.st === 'skipped' ? ['', _cet('ce_wh_skipped')] : r.st === 'cant' ? ['no', _cet('ce_wh_not_placed')] : ['wait', _cet('ce_chip_copilot')];
  const card = (r, k) => { const [tone, word] = chip(r);
    const marked = r.clauseId && typeof ceRedlineHtml === 'function' ? ceRedlineHtml(r.before || '', r.after || '', { changedOnly: true }) : '';
    const acts = r.st === 'wait' ? `<button type="button" class="p" data-ce-wh="${i}:${k}:apply">${_cee(_cet('ce_apply'))}</button><button type="button" data-ce-wh="${i}:${k}:skip">${_cee(_cet('ce_wh_skip'))}</button>`
      : r.st === 'skipped' ? `<button type="button" class="u" data-ce-wh="${i}:${k}:back">${_cee(_cet('ce_sug_undo'))}</button>` : '';
    return `<div class="ce-card ce-sug ce-wh" data-ce-wh-row="${k}">
      <div class="n"><span>${_cee(r.label || _cet('ce_wh_clause'))}</span><span class="g"></span><span class="chip ${tone}">${_cee(word)}</span></div>
      ${r.why ? `<span class="r">${_cee(r.why)}</span>` : ''}
      ${r.say ? `<span class="l">${_cee(r.say)}</span>` : ''}
      ${marked ? `<span class="pv">${marked}</span>` : ''}
      ${acts ? `<div class="av">${acts}</div>` : ''}
    </div>`; };
  return `<div class="ce-ai"><p class="t">${_cee(head)}</p>${rows.map(card).join('')}${
    W.nf && W.nf.length ? `<p class="t">${_cee(_cet('ce_wh_not_found', { what: W.nf.join(' · ') }))}</p>` : ''}${
    W.cut ? `<p class="t">${_cee(_cet('ce_wh_cut'))}</p>` : ''}${ceAiFootHtml(t)}</div>`;
}
/* Apply files THAT clause through the one funnel; Skip sets the row aside (Undo brings it back) */
async function ceWholePress(key){
  const [i, k, act] = String(key || '').split(':');
  const t = _ceThread[Number(i)], r = t && t.wh && t.wh.rows[Number(k)];
  if (!r || !_ceC) return;
  if (act === 'skip'){ if (r.st === 'wait'){ r.st = 'skipped'; ceRenderLane(); } return; }
  if (act === 'back'){ if (r.st === 'skipped'){ r.st = 'wait'; ceRenderLane(); } return; }
  if (act !== 'apply' || r.st !== 'wait' || _ceBusy) return;
  const c = _ceC, mine = String(r.clauseId) === String(_ceClauseId);
  /* the clause open in the box with words typed: those words are the reader's, never written over */
  if (mine && (_ceText !== _ceBase || _ceHead !== _ceHeadBase)){ r.say = _cet('ce_wh_draft_first'); ceRenderLane(); return; }
  /* BUILT AT THE PRESS from the clause as it reads now (fresh-eyes check, 3 Dec 2026): an earlier Apply on this clause,
     or a colleague's change, is kept; the words gone from it = Not placed, nothing filed */
  const cl0 = (typeof window.negoClauseList === 'function' ? negoClauseList(c) : []).find(cl => String(cl.clauseId) === String(r.clauseId));
  const b = (cl0 && r.it) ? ceWholeBuild(ceWholeNowOf(c, cl0), r.it) : null;
  if (!b){ r.st = 'cant'; r.say = _cet('ce_wh_moved'); ceRenderLane(); return; }
  if (!b.after.trim()){ r.st = 'cant'; r.say = _cet('ce_wh_whole_clause'); ceRenderLane(); return; }
  r.before = b.before; r.after = b.after; r.html = b.html;
  _ceBusy = true;
  let ch = null, err = null;
  const o = { side: ceSide(), why: r.why || undefined, note: _cet('ce_provenance') };
  try { ch = await negoEditClause(c, r.clauseId, r.html, o); }
  catch (e){ err = e; }
  _ceBusy = false;
  if (!clauseEditorOpen() || _ceC !== c) return;
  if (!ch){
    const said = err ? _cet('ce_file_failed', { why: (err && err.message) || String(err) })
      : (window.negoRefusalSay ? negoRefusalSay(_cet('ng_nothing_changed_no_fp')).said : _cet('ce_nothing_changed'));
    r.st = 'refused'; r.say = said || _cet('ce_nothing_changed');
    ceRenderLane(); return;
  }
  r.st = 'filed'; r.say = '';
  if (mine) try { ceSeedDraft(ch.id); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWholePress', _);}
  ceFiled(c);
  if (window.toast) toast(_cet('ce_filed', { id: ceFiledName(ch) }), 'ok');
  ceRenderLane();
}
/* THE ASK BOX GROWS WITH ITS WORDS: one line at rest, at most CE_ASK_LINES,
   then it scrolls inside. Measured off the box's own line height. */
const CE_ASK_LINES = 6;   /* the two-row card grows to six lines (20 Oct 2026) */
function ceAskFit(box){
  if (!box) return;
  box.style.height = 'auto';
  const cs = getComputedStyle(box);
  const lh = parseFloat(cs.lineHeight) || 18;
  const edge = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0)
    + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
  const most = Math.ceil(lh * CE_ASK_LINES + edge);
  const want = box.scrollHeight + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
  box.style.height = Math.min(most, Math.ceil(want)) + 'px';
  box.style.overflowY = want > most ? 'auto' : 'hidden';
  /* the two-row card's shape: one line until the words wrap (20 Oct 2026) */
  if (typeof jamboCardGrow === 'function' && box.closest && box.closest('.jb-card')){
    const card = box.closest('.jb-card'), was = card.classList.contains('is-tall');
    jamboCardGrow(box);
    if (was !== card.classList.contains('is-tall')) ceAskFit(box);
  }
}
/* ONE ASK BOX, TWO TABS: on the Risks tab a typed ask asks Copilot about the
   risk in front of the reader (riskWalkPress 'send'); everywhere else it is
   the conversation's own ceAsk. */
/* ---- SAY THE CHANGE — THE LEGORA + STRIPE WAY (owner's pick, 2 Dec 2026) ----
   A sentence typed in any Jambo box ("change clause 3 to two years") lands here already asked (land.say → ceSayRun).
   Jambo's wording goes INTO THE CLAUSE at once, faint, "Jambo's change · not filed" (the box is the paper here, and
   the box is never the record: nothing is filed); the panel quotes the words you said, a status line while he drafts,
   then each change as before → after with the § and the paper's own words, one black Apply that FILES it through the
   editor's one Save (ceSaveChecked → negoEditClause), Try again, Edit it myself. Filed: "a redline on § N · not sent
   yet" with Undo (negoRetractDraft, our own unsent change only), and what comes next — Send to the other side (the
   one Send screen) · Change another clause. Never sends, never signs. */
function ceSayRun(q, opts = {}){
  if (!clauseEditorOpen() || !String(q || '').trim() || ceNoAi()) return false;
  ceSayGhost(false);
  if (opts.whole) ceSetWhole(true);
  _ceSay = { q: String(q).trim(), clauseId: String(_ceClauseId || ''), whole: !!opts.whole, state: 'drafting', turn: -1, chId: '' };
  ceAsk(_ceSay.q, { say: true });
  return true;
}
function ceSayNum(){
  let lab = ''; try { lab = ceClauseLabel(ceClause()) || ''; } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSayNum', _); lab = ''; }
  const m = /^\s*\(?(\d+(?:\.\d+)*|[A-Z]|[ivxlcdm]+)[.)]?\s/i.exec(lab);
  return m ? m[1] : '';
}
function ceSayWhere(){ const n = ceSayNum(); return n ? '§ ' + n : _cet('ce_say_this'); }
function ceSayStatusHtml(){
  return `<p class="ce-work ce-say-st"><i></i>${_cee(_cet('ce_say_status', { where: ceSayWhere() }))}</p>`;
}
/* each change as one row: what the paper says → what Jambo wrote; a word or a space between two changes joins them */
const CE_SAY_ROWS = 4;
function ceSayHunks(a, b){
  const ops = ceOps(a, b); if (!ops) return [];
  const out = []; let cur = null, glue = '';
  for (const o of ops){
    if (o.op !== 'del' && o.op !== 'ins'){   /* 'keep': words that stand */
      if (cur && o.text.trim().split(/\s+/).filter(Boolean).length <= 1){ glue += o.text; continue; }
      if (cur){ out.push(cur); cur = null; } glue = ''; continue;
    }
    if (!cur) cur = { was: '', now: '' }; else if (glue){ cur.was += glue; cur.now += glue; glue = ''; }
    if (o.op === 'del') cur.was += o.text; else cur.now += o.text;
  }
  if (cur) out.push(cur);
  return out.map(h => ({ was: h.was.replace(/\s+/g, ' ').trim(), now: h.now.replace(/\s+/g, ' ').trim() })).filter(h => h.was || h.now);
}
/* the change arrives: written into the clause, faint, nothing filed */
function ceSayArrive(i){
  const t = _ceThread[i], card = t && t.cards && t.cards[0];
  if (!card || !_ceSay) return;
  cePullText();
  const before = _ceText;
  /* quiet: the tag on the clause and the card say it; no second line in the toolbar */
  ceApply(card.text, _cet('ce_step_copilot'), { quiet: true });
  if (_ceText !== before){ card._before = before; card._after = _ceText; }
  card._was = before;
  _ceSay.state = 'offer'; _ceSay.turn = i;
  ceSayGhost(true);
  /* typing in the clause makes it yours (the page's one typing listener: _ceSay 'mine'); still not filed */
  ceRenderFoot();
}
function ceSayGhost(on){
  const box = _ceQ('#ce-clausebody'); if (!box) return;
  box.classList.toggle('is-say', !!on);
  const pg = document.getElementById('clause-editor');
  let tag = pg ? pg.querySelector('.ce-say-tag') : null;
  if (on && !tag && box.parentElement){ box.insertAdjacentHTML('beforebegin', `<span class="ce-say-tag">${_cee(_cet('ce_say_tag'))}</span>`); }
  if (!on && tag) tag.remove();
}
function ceSayHtml(t, i){
  const card = t.cards && t.cards[0]; if (!card) return '';
  const st = _ceSay && _ceSay.turn === i ? _ceSay.state : 'old';
  const where = ceSayWhere();
  if (st === 'filed'){
    const them = String((_ceC && _ceC.counterparty) || '').trim();
    return `<div class="ce-ai ce-said is-filed"><div class="ce-say-row"><span class="ce-tbadge k-ok"><i></i>${_cee(_cet('ce_say_filed'))}</span><span class="ce-say-mut">${_cee(_cet('ce_say_filed_w', { where }))}</span>${_ceSay.chId ? `<button type="button" class="ui-link" data-ce-say="undo">${_cee(_cet('ce_sug_undo'))}</button>` : ''}</div>
      <hr class="ce-say-hr"><p class="ce-say-mut">${_cee(_cet('ce_say_next'))}</p>
      <div class="ce-say-acts"><button type="button" class="ui-btn ui-btn-primary" data-ce-say="send">${_cee(them ? _cet('ce_say_send', { who: them }) : _cet('ce_say_send_x'))}</button><button type="button" class="ui-btn" data-ce-say="other">${_cee(_cet('ce_say_another'))}</button></div></div>`;
  }
  if (st !== 'offer') return `<div class="ce-ai">${t.text ? `<p class="t">${_cee(t.text)}</p>` : ''}${ceAiFootHtml(t)}</div>`;
  const rows = ceSayHunks(card._was != null ? card._was : _ceBase, card.text);
  const shown = rows.slice(0, CE_SAY_ROWS), more = rows.length - shown.length;
  const pb = cePlaybookLine();
  return `<div class="ce-ai ce-said">
    <p class="ce-say-h">${_cee(i18tn('ce_say_n', rows.length, { n: rows.length }))}</p>
    <table class="ce-say-t"><tbody>${shown.map(h => `<tr><td class="w">${_cee(where)}</td><td>${h.was ? `<q>${_cee(h.was)}</q>` : `<span class="ce-say-mut">${_cee(_cet('ce_say_added'))}</span>`} → ${h.now ? `<b>${_cee(h.now)}</b>` : `<span class="ce-say-mut">${_cee(_cet('ce_say_struck'))}</span>`}</td></tr>`).join('')}</tbody></table>
    ${more > 0 ? `<p class="ce-say-mut">${_cee(i18tn('ce_say_more', more, { n: more }))}</p>` : ''}
    <div class="ce-say-row">${pb ? `<span class="ce-tbadge k-ok" title="${_ceea(pb)}"><i></i>${_cee(_cet('ce_say_pb'))}</span>` : ''}<span class="ce-tbadge k-jb"><i></i>${_cee(_cet('ce_copilot'))}</span><span class="ce-say-mut">${_cee(_cet('ce_say_only'))}</span></div>
    <div class="ce-say-acts"><button type="button" class="ui-btn ui-btn-primary" data-ce-say="apply">${_cee(_cet('ce_apply'))}</button><button type="button" class="ui-btn" data-ce-say="again">${_cee(_cet('ce_ask_retry'))}</button><button type="button" class="ui-link" data-ce-say="mine">${_cee(_cet('ce_say_mine'))}</button></div>
    ${ceAiFootHtml(t)}</div>`;
}
async function ceSayPress(act){
  if (!_ceSay || !clauseEditorOpen()) return;
  const t = _ceThread[_ceSay.turn], card = t && t.cards && t.cards[0];
  if (act === 'apply' && _ceSay.state === 'offer'){
    try{ if (card && card.trace && window.aiTraceApplied){ cePullText(); aiTraceApplied(_ceC, card.trace, _ceText); if (window.aiTraceSave) aiTraceSave(_ceC); } }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSayPress (1)', _);}
    const ch = await ceSaveChecked();
    if (!ch || !clauseEditorOpen() || !_ceSay) return;
    _ceSay.state = 'filed'; _ceSay.chId = String(ch.id || '');
    ceSayGhost(false); ceRenderLane(); return;
  }
  if (act === 'again' && _ceSay.state === 'offer'){
    if (_ceBusy) return;
    if (card && card._before != null){ ceApply(card._before, _cet('ce_step_card_undo'), { quiet: true }); }
    ceSayGhost(false);
    _ceSay.state = 'drafting'; _ceSay.turn = -1;
    Promise.resolve(ceAsk(_ceSay.q, { say: true, silent: true })).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:ceSayPress (2)', err)); return;
  }
  if (act === 'mine' && _ceSay.state === 'offer'){
    _ceSay.state = 'mine'; ceSayGhost(false); ceRenderLane(); ceRenderFoot();
    try { const box = _ceQ('#ce-clausebody'); if (box && typeof box.focus === 'function') box.focus({ preventScroll: true }); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSayPress (3)', _);}
    return;
  }
  if (act === 'undo' && _ceSay.state === 'filed' && _ceSay.chId && window.negoRetractDraft){
    const c = _ceC, id = _ceClauseId, o = _ceOpts;
    const gone = negoRetractDraft(c, _ceSay.chId, { side: 'owner' });
    if (!gone) return;
    if (window.negoInvalidateVerification) negoInvalidateVerification(c);
    if (window.persist) persist(c);
    _ceSay = null;
    rlCloseClauseEditor(); rlOpenClauseEditor(c, id, o);
    if (window.toast) toast(_cet('ce_say_undone'), 'ok');
    return;
  }
  if (act === 'send' && _ceSay.state === 'filed'){
    const c = _ceC;
    /* the paper line's own Send (#ws-share): what waits unsent goes, else the Send screen — the one door either way */
    ceLeaveGuard(() => { rlCloseClauseEditor(); const k = (window.getContract && getContract(c.id)) || c;
      if (window.pdHasUnsent && pdHasUnsent(k) && window.pdSendWaiting){ pdSendWaiting(k); return; }
      if (window.openShareModal) openShareModal(k); });
    return;
  }
  if (act === 'other' && _ceSay.state === 'filed'){
    _ceSay = null; ceRenderLane(); ceFocusAsk(); return;
  }
}
function ceAskHere(q){
  if (_ceTab === 'risks'){ if (window.riskWalkPress && _ceC && ceRiskAsking()) riskWalkPress(_ceC, 'send', q); return; }
  ceAsk(q);
}
async function ceAsk(question, opts = {}){
  /* THE WALL, NOT ONLY THE SIGN: their page draws no ask box, and a press
     that reached this anyway still asks no model on their behalf. */
  if (ceNoAi()) return;
  const q = String(question == null ? '' : question).trim();
  if (!q) return;
  /* still answering: the question waits its turn (jamboAskLater), never dropped */
  if (_ceBusy){ if (typeof jamboAskLater === 'function') jamboAskLater(q, () => _ceBusy, w => ceAsk(w, opts)); return; }
  /* JAMBO, THE SAME ON EVERY PAGE (owner, 18 Oct 2026): a page's name typed
     here moves there as it does on Home — after this page's own question
     when a draft is unfiled (ceLeaveGuard); anything else is a question about
     these words, as before */
  /* ONE READER FOR EVERY JAMBO BOX (19 Oct 2026): a SURE place or contract
     ("open mk 345", "go to explorer and show me the drafts") leaves through
     the same guard; this clause's own words stay this editor's job */
  /* SAY THE CHANGE HERE TOO (owner's pick L+S, 2 Dec 2026): "change clause 5 to …" typed in this box runs as it does in
     every Jambo box — on this clause at once, on another one after moving there (its leave question asked) */
  if (!opts.say && !opts.asking && !_ceSel && _ceC && typeof window.sayEditOf === 'function'){
    const sv = window.sayEditOf(q);
    if (sv && !sv.many && (!sv.c || String(sv.c.id) === String(_ceC.id))){
      let to = null; try { to = sv.refs.length ? (window.negoClauseByRef ? negoClauseByRef(_ceC, sv.refs[0]) : null) : (window.sayClauseByName ? sayClauseByName(_ceC, sv.name) : null); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceAsk (1)', _); to = null; }
      if (to && to.clauseId){
        const box = _ceQ('#ce-ask'); if (box){ box.value = ''; try { box.dispatchEvent(new Event('input', { bubbles: true })); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceAsk (2)', _);} }
        if (String(to.clauseId) === String(_ceClauseId)) return void ceSayRun(q);
        ceGoClause(String(to.clauseId), { say: q }); return;
      }
    }
  }
  const goTo = (typeof window !== 'undefined' && (window.caLeavesFor || window.caReadPlace)) ? (() => { try {
    return (window.caLeavesFor && caLeavesFor(q, 'editor')) || (window.caReadPlace ? caReadPlace(q) : null); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceAsk (3)', _); return null; } })() : null;
  if (goTo && goTo.kind === 'go' && !(window.caIsCardWord && caIsCardWord(goTo.place)) && window.caGo){
    const box = _ceQ('#ce-ask'); if (box){ box.value = ''; try { box.dispatchEvent(new Event('input', { bubbles: true })); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceAsk (4)', _);} }
    ceLeaveGuard(() => { rlCloseClauseEditor(); caGo(goTo); });
    return;
  }
  /* ---- WHAT THIS QUESTION IS ABOUT, TAKEN NOW ---- (owner-ruled 31 Aug 2026)
     A held passage narrows the question to those words and the answer to a
     replacement for them. TAKEN AT THE PRESS rather than read again when the
     answer lands: the model takes seconds, and a reader who highlights
     something else meanwhile must not have the first answer applied to the
     second passage. It rides ON THE CARD for the same reason — Apply may be
     pressed minutes later, and a card that asked about one sentence may never
     replace another. */
  const scope = _ceSel;
  /* THE WHOLE CONTRACT (fix 5, 23 Sep 2026) is a question too: Copilot is
     given the whole contract and answers, naming the clause for each point;
     it changes no wording from there. */
  const whole = !scope && _ceWhole;
  /* …AND A CHANGE ASKED THERE IS DRAFTED AS REDLINES, ONE PER CLAUSE (owner, 1 Dec 2026: "build it"): a sentence that
     asks for a change (ceWholeIsChange) goes to ceWholeChange; a question is still answered as before */
  if (whole && !opts.asking && (opts.say || ceWholeIsChange(q)) && ceWholeMayChange()){ if (opts.say) _ceSay = null; return ceWholeChange(q, opts); }
  /* ASK IS A QUESTION (Young, 11 Sep 2026, evening: "ask copilot simply
     allows you to ask a question but not edit"). Under an 'ask' passage the
     prompt asks for an explanation, the answer is drawn as a reading with no
     Apply anywhere, nothing is recorded as proposed, and the one way on is
     Edit with this on the answer card (ceEditWith). */
  const asking = whole || !!(scope && scope.mode === 'ask') || !!opts.asking;
  if (!opts.silent) _ceThread.push({ who: 'you', text: q });
  _ceBusy = true;
  ceRenderLane();

  if (!window.copilotAvailable || !copilotAvailable() || !window.copilotPropose){
    _ceBusy = false; if (opts.say) _ceSay = null;
    _ceThread.push({ who: 'ai', text: _cet('ce_not_connected') });
    ceRenderLane();
    return;
  }
  const cl = ceClause();
  const read = ceReadList();
  /* The conversation so far, so a follow-up ("firmer than that") means what it
     says. Trimmed to the last few turns — the whole history of a long sitting
     is money spent restating what the model already answered. */
  const history = _ceThread.filter(t => t.text).slice(-6)
    .map(t => (t.who === 'you' ? 'Drafter: ' : 'You: ') + t.text).join('\n');
  let res = null, err = null;
  try{
    res = await copilotPropose({
      /* ONE CALL, TWO SCOPES. The prompt says which, so an answer meant to
         replace one sentence is never written as a whole clause. */
      ask: _cet(whole ? 'ce_prompt_contract' : asking ? 'ce_prompt_question' : scope ? 'ce_prompt_passage' : 'ce_prompt_ask'),
      passage: whole ? ceWholeText() : scope ? scope.text : (_ceText || _ceBase),
      instruction: q,
      /* No clause label on the whole contract: that line tells the model the
         passage is ONE clause, which is exactly what it is not here. */
      clauseLabel: whole ? '' : ceClauseLabel(cl),
      party: (window.contractParty ? contractParty(_ceC) : (window.FIRST_PARTY || '')) || '',
      law: window.jxLaw ? jxLaw() : '',
      playbook: whole ? '' : [cePlaybookLine(), cePrecedentLine(), ceTheirAsk(), scope ? '' : cePointsAsk()].filter(Boolean).join('\n'),
      history,
      context: whole ? ceWholeContext() : undefined,
    });
  }catch(e){ err = e; }
  _ceBusy = false;
  if (!clauseEditorOpen()) return;      /* the reader left while it was thinking */
  if (err || !res){
    if (opts.say) _ceSay = null;
    _ceThread.push({ who: 'ai', text: err ? _cet('ce_ask_failed', { why: (err && err.message) || String(err) })
      : _cet('ce_ask_nothing') });
    ceRenderLane();
    return;
  }
  /* ITS OWN SENTENCE, AND ITS OWN WAY ON (9 Oct 2026, the review): Copilot
     ran out before it answered — said about this clause, with Try again. */
  if (res.unfinished){
    _ceThread.push({ who: 'ai', text: String(res.advice || '').trim() || _cet('ce_ask_unfinished'), retry: q });
    if (opts.say) _ceSay = null;
    ceRenderLane();
    return;
  }
  const wording = String(res.proposedText || '').trim();
  if (asking){
    const advice = String(res.advice || '').trim();
    /* NO READING LIST UNDER A QUESTION (Young, 11 Sep 2026, late: "not
       necessary when I am simply asking a question. When I want to edit then
       include it"): the three rows rest wording that is about to move. */
    _ceThread.push({ who: 'ai', ai: true, text: advice || wording, read: [], asking: true, passage: scope, whole,
      /* Wording the model volunteered anyway is HELD, not offered: Edit with
         this turns it into a card with Apply; until then it is nowhere. Never
         on the whole contract or on loose words, which nothing edits. */
      held: (wording && advice && scope && !scope.loose && wording !== scope.text) ? wording : '' });
    ceRenderLane();
    return;
  }
  const rests = [cePlaybookLine(), cePrecedentLine()].filter(Boolean)[0] || '';
  /* ---- THE PROPOSAL GOES ON THE RECORD THE MOMENT IT IS MADE (idea 22) ----
     RECORDED AT ARRIVAL, NOT AT THE PRESS, and that is the whole reason this
     surface can answer "how much of what Copilot offered was actually used".
     A card is one paid answer to one question; the reader either takes it or
     does not, and a proposal recorded only when it is APPLIED can never report
     the ones nobody wanted. Everything else in this file already treats a card
     as a one-shot offer.

     IT RECORDS AND IT DOES NOT DECIDE. The outcome starts at `proposed` and is
     settled by the funnel when something is filed; a card nobody presses stays
     `proposed` for good, which the two readers print as "not taken" rather than
     folding into a refusal — the rulebook's own rule that a call which never
     got an answer is not a wrong answer.

     THE ID RIDES ON THE CARD for the same reason the passage does: Apply may be
     pressed minutes later, after other answers have landed, and the entry this
     press settles must be the entry this card was written from. */
  let _trace = null;
  if (wording && window.aiTraceNote){
    try{
      _trace = aiTraceNote(_ceC, { feature: 'redline', kind: 'wording',
        clauseId: _ceClauseId, clauseLabel: ceClauseLabel(cl),
        what: wording, rested: rests });
      if (window.aiTraceSave) aiTraceSave(_ceC);
    }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceAsk (5)', _); _trace = null; }
  }
  const said = !!(opts.say && _ceSay && !scope && wording && String(_ceSay.clauseId) === String(_ceClauseId));
  _ceThread.push({ who: 'ai', ai: true, say: said,
    text: String(res.advice || '').trim(), explain: wording ? (res.explain || null) : null,
    read,
    cards: wording ? [{ name: _cet(scope ? 'ce_suggestion_passage' : 'ce_suggestion'),
      chip: _cet('ce_chip_copilot'), chipTone: 'wait',
      line: '', rests, text: wording, passage: scope || null, trace: _trace }] : [] });
  if (said) ceSayArrive(_ceThread.length - 1);
  else if (opts.say && _ceSay) _ceSay = null;
  ceRenderLane();
}

/* THE PLAYBOOK SCAN TAB IS RETIRED (Young, 5 Oct 2026, "Copilot Panel Tidy").
   ceScanHtml, ceScanCardHtml, CE_SCAN_VERBS, CE_RULE_TONE, ceAddMissingClause,
   ceRunScan, ceScanErrHtml, ceScanPvToggle/ceScanFitPv, _ceScanFiled/ceScanKey
   and data-ce-scan / data-ce-pv / scan-run are STALE. The reading stays
   (ceScanGroups, ceScanItems, ceWordingLabel): its three wordings are the
   prepared questions "Use our standard · Use our fallback · Use Copilot's
   draft" (ceStdChips, ceStdPress). */

/* ============================================================================
   ONE SENTENCE AT A TIME
   ----------------------------------------------------------------------------
   Highlight a passage in the lower box and a small field opens under it. What
   comes back replaces THAT passage only. The narrowing is done here, on the
   text, and the result goes through the same Apply — so the redline is still
   computed from the two whole texts and the rest of the clause is provably
   untouched.
   ========================================================================== */
/* ---- ONE READING, TWO READERS (31 Aug 2026) ----
   ceSelectionRead answers the whole question — the passage, or the reason
   there is not one — and the two thin wrappers under it are what everything
   else calls. Split because a refusal on this page used to be SILENT: the
   handler got null, drew nothing and said nothing, so a gesture the product
   had decided against was indistinguishable from a broken page. That is this
   codebase's own most repeated defect, and it is the half of the ✕ report that
   would have made the other half findable in seconds.

   NEVER TWO COPIES OF THE READING. A second function working out "why not"
   beside one working out "what" is how the two come to disagree about which
   passages are allowed. */
function ceSelectionRead(){
  const box = _ceQ('#ce-clausebody');
  if (!box || typeof window.getSelection !== 'function') return { why: null };
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return { why: null };
  const r = sel.getRangeAt(0);
  if (!box.contains(r.commonAncestorContainer)) return { why: null };
  /* ---- READ THE RANGE WITH ITS BREAKS, NOT THE STRING IT PRINTS TO ----
     (Young, 11 Sep 2026, evening: "When i highlight the whole area or
     multiple lines, I am unable to edit with copilot.") The paper's own
     reader (_negoNodeText, through window) puts a newline at every block, in
     every browser alike; Selection.toString does so only in some. Runs of
     spaces fold to one, a break stays a break. */
  /* ---- STRUCK WORDS ARE ON THE PAGE AND NOT IN THE DRAFT (14 Sep 2026) ----
     The marks live in the box now (see TYPING IN THE MARKS), so a highlight
     that takes in a struck run is the ordinary case, not a mistake: read in the
     paper's own 'current' mode the struck runs fall away and what is left is
     the passage — the words that are staying, which is what the reader meant.
     A marker span keeps the gap the gutter draws, so a whole-line highlight
     reads "1. Either" and not "1.Either". */
  let raw = '';
  try{
    const frag = r.cloneContents();
    try{ frag.querySelectorAll('.rl-marker').forEach(m => { if (!/\s$/.test(m.textContent || '')) m.appendChild(document.createTextNode(' ')); }); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSelectionRead (1)', _);}
    raw = (typeof window._negoNodeText === 'function') ? _negoNodeText(frag, 'current') : String(sel.toString() || '');
  }
  catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSelectionRead (2)', _); raw = String(sel.toString() || ''); }
  const text = ceWordsKeepBreaks(raw);
  /* A CLICK IS NOT A REFUSAL: an empty reading answers null rather than naming
     a reason nobody needs.
     A SHORT WORD IS STILL A WORD (Young reported it 15 Sep 2026: "sometimes
     when i highlight a word the 3 options do not appear"). The floor was three
     characters here and on the negotiation paper, so "by", "to", "of" and a
     bare figure were refused in silence. One character is a highlight; nothing
     at all is a click. */
  if (!text.length) return { why: null };
  const lines = ceLines();
  /* ---- SEVERAL SUB-PARAGRAPHS ARE ONE PASSAGE (reverses the 31 Aug rule) ----
     A clause's text carries one sub-paragraph per LINE. A selection across
     two or more of them is found as a run of consecutive lines — the tail of
     the first, whole middles, the head of the last — and carried with its
     first and last line, so the ONE replacement (ceReplacePassage) splices the
     run and keeps every break the reader did not touch. The 31 Aug refusal
     ("that runs across two sub-paragraphs") is gone; ce_sel_two_paras is
     inert in both books. */
  const parts = text.split('\n');
  if (parts.length > 1){
    /* THE DRAFT CARRIES A LIST'S NUMBERS AS TEXT ("2. Termination…") where the
       box draws them as list styling, so a line may begin with a short marker
       the range never contained: a middle line ENDS with its part, and the
       last part is found within a marker's width of its line's start. The
       passage is then carried in the DRAFT'S OWN FORM (markers included) —
       what the one replacement will find verbatim. */
    const last = parts.length - 1;
    const MARK = 8;
    let li = -1, kEnd = -1;
    for (let i = 0; i + last < lines.length; i++){
      if (!lines[i].endsWith(parts[0])) continue;
      let ok = true;
      for (let k = 1; k < last; k++) if (!lines[i + k].endsWith(parts[k])){ ok = false; break; }
      if (!ok) continue;
      const k0 = lines[i + last].indexOf(parts[last]);
      if (k0 >= 0 && k0 <= MARK){ li = i; kEnd = k0 + parts[last].length; break; }
    }
    if (li < 0) return { why: 'ce_sel_not_in_draft' };
    const le = li + last;
    const at = lines[li].length - parts[0].length;
    const canon = [lines[li].slice(at)].concat(lines.slice(li + 1, le), [lines[le].slice(0, kEnd)]).join('\n');
    let mrect = null;
    try{ mrect = r.getBoundingClientRect(); }catch(_){ mrect = null; }
    return { sel: { text: canon, rect: mrect, line: li, at, lineEnd: le, multi: true, range: r } };
  }
  let li = -1, at = -1, seen = 0;
  lines.forEach((ln, i) => {
    const k = ln.indexOf(text);
    if (k < 0) return;
    seen += 1;
    if (li < 0){ li = i; at = k; }
    if (ln.indexOf(text, k + 1) >= 0) seen += 1;
  });
  /* NOT IN THE DRAFT AT ALL. Two honest causes and they want different words:
     the passage runs across a line break (the sub-paragraph rule above), or it
     takes in wording that is on the paper and not in the draft — struck-out
     words in the redlined reading are exactly that. */
  if (li < 0) return { why: 'ce_sel_not_in_draft' };
  if (seen > 1 && text.length < 40) return { why: 'ce_sel_twice' };   /* ambiguous */
  let rect = null;
  try{ rect = r.getBoundingClientRect(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSelectionRead (3)', _); rect = null; }
  /* THE RANGE TRAVELS WITH IT, so the held mark is drawn over exactly what the
     reader dragged rather than over the first copy of those words in the box. */
  return { sel: { text, rect, line: li, at, range: r } };
}
function ceSelection(){ return ceSelectionRead().sel || null; }
/* The passage the rail is HOLDING (null where none) — distinct from the live
   selection, which the caret leaves behind once a verb puts it in the ask box
   (round four). Tests and the Apply path read the held one. */
function ceHeldPassage(){ return _ceSel || null; }
/* Wording with its paragraph breaks kept and everything else folded — the one
   shape a multi-line passage and its replacement are read in. */
/* The pattern that finds a passage in the box's text: words joined by any
   whitespace or none (two sub-paragraphs' text nodes touch), and a token that
   looks like a list marker ("2.", "(b)", "iii)") made optional, because the
   draft carries it as text where the box draws it as list styling. */
function ceWordsPattern(text){
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return String(text || '').split(/\s+/).filter(Boolean)
    .map(t => /^\(?[0-9a-z]{1,4}[.)]$/i.test(t) ? '(?:' + esc(t) + '\\s*)?' : esc(t))
    .join('\\s*');
}
function ceWordsKeepBreaks(w){
  return String(w == null ? '' : w).replace(/\r/g, '').replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
}
/* ---- NOTICED WHILE FIXING THE STRIP, AND DELIBERATELY NOT FIXED ----
   (29 Aug 2026.) With typing OFF, a DRAG in the wording is read as a press in
   the wording: click-to-type runs on the `click` that follows mouseup, starts
   typing and drops the caret at the point, which COLLAPSES the selection the
   drag just made. So a reader selecting words to copy off a clause that is
   showing its marks loses the selection under them.
   IT DOES NOT REACH THE REPORTED FAULT and is not fixed here: while typing —
   which is where the owner's whole report lives — the click branch is already
   excluded by its own contenteditable selector, so this cannot bite there. A
   guard was written for it and taken out again, because refusing the drag would
   partly undo the click-to-type feature of 29 Aug for the sake of a case nobody
   has reported. Logged rather than fixed on the way past. */
/* The wording as LINES, with horizontal runs collapsed and the breaks kept —
   the one reading both the selection and the replacement work in. */
function ceLines(){
  return ceWords(ceDraftNow()).split(/\n/).map(l => l.replace(/[^\S\n]+/g, ' ').trim());
}
/* ============================================================================
   THE SENTENCE THE STRIP IS HOLDING (owner-approved render, 30 Aug 2026)
   ----------------------------------------------------------------------------
   The strip takes the caret now, and a document has ONE selection: the moment
   the caret moves into the box, the browser stops painting the highlight in the
   clause. So the sentence being replaced would go invisible at the exact moment
   its replacement is being typed, which is the one thing the strip exists to
   make easy. This is the mark that keeps it visible, and the owner ruled on it
   as a mark on the contract rather than as a detail.

   IT CAN NEVER REACH THE RECORD, and that is guaranteed three times over rather
   than remembered once:
     1. the pull reads a CLONE of the box with the mark unwrapped (ceBoxHtml);
     2. sanitizeRich unwraps any span whose class is not on its own allow-list,
        and this class deliberately is not on it — see richSpanClassOk;
     3. the mark is cleared outright whenever the strip closes.
   The first two are structural: neither depends on anybody remembering to call
   anything. f245 asserts all three.

   IT IS A WRAPPER RATHER THAN AN OVERLAY because a wrapper follows the words —
   through a scroll, a re-wrap, a zoom and the reader's own text-size setting —
   where an overlay would have to be told about each of them. It changes no
   layout: a background and an inset shadow occupy no space. */
const CE_HELD_CLASS = 'ce-held';
function ceMarkHeld(range){
  const box = _ceQ('#ce-clausebody');
  if (!box || !range || !document.createElement) return false;
  ceClearHeld(box);
  /* ---- ONE MARK PER TEXT PIECE, NEVER ONE SPAN ROUND THE LOT (11 Sep 2026)
     ---- A passage across two sub-paragraphs cannot be surrounded by one span
     (surroundContents throws, and extract-and-reinsert would pull the second
     paragraph's words INTO the first), so each text node the range touches is
     wrapped on its own. The wording does not move by a character; the marks
     come off exactly as before (ceClearHeld unwraps every one). */
  const pieces = [];
  try{
    for (const nd of ceLiveTextNodes(box)){
      if (!range.intersectsNode(nd)) continue;
      const a = nd === range.startContainer ? range.startOffset : 0;
      const b = nd === range.endContainer ? range.endOffset : nd.data.length;
      if (a < b) pieces.push({ nd, a, b });
    }
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarkHeld (1)', _); pieces.length = 0; }
  if (!pieces.length){
    const span = document.createElement('span');
    span.className = CE_HELD_CLASS;
    try{ range.surroundContents(span); }
    catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarkHeld (2)', _);
      try{ span.appendChild(range.extractContents()); range.insertNode(span); }
      catch(e){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarkHeld (3)', e); return false; }
    }
    return true;
  }
  const spans = [];
  for (const { nd, a, b } of pieces){
    let n = nd;
    if (b < n.data.length) n.splitText(b);
    if (a > 0) n = n.splitText(a);
    const span = document.createElement('span');
    span.className = CE_HELD_CLASS;
    n.parentNode.insertBefore(span, n);
    span.appendChild(n);
    spans.push(span);
  }
  /* THE SELECTION SURVIVES THE MARK. Splitting the text nodes the reader's
     range sits in can collapse the browser's own selection; it is put back
     over exactly the held pieces, which is what the rail reads and what the
     writing bar acts on. */
  try{
    const s = window.getSelection && window.getSelection();
    if (s && spans.length){
      const r2 = document.createRange();
      r2.setStartBefore(spans[0]); r2.setEndAfter(spans[spans.length - 1]);
      s.removeAllRanges(); s.addRange(r2);
    }
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceMarkHeld (4)', _);}
  return true;
}
function ceClearHeld(scope){
  const box = scope || _ceQ('#ce-clausebody');
  if (!box || !box.querySelectorAll) return;
  box.querySelectorAll('.' + CE_HELD_CLASS).forEach(sp => {
    const p = sp.parentNode; if (!p) return;
    while (sp.firstChild) p.insertBefore(sp.firstChild, sp);
    sp.remove();
    /* The unwrap leaves the line split across two text nodes, and the next
       reader of this box is a Range walk. Put it back the way it was. */
    try{ p.normalize(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceClearHeld', _);}
  });
}
/* WHAT THE BOX SAYS, WITH THE PAINT TAKEN OFF — the one reading both the pull
   and the dirty check use, so neither can mistake a mark HaTi drew for the
   reader's own work. The live DOM keeps both; only this copy loses them.

   TWO THINGS COME OFF, for the same reason and by the same means. The held
   passage's wash, and — since 10 Sep 2026, when the typing box was given the
   contract's own gutter — the marker span the gutter hangs the number in.
   Neither is wording. Leaving the marker on would make every pull report the
   box as CORRECTED (the sanitiser unwraps a span whose class it does not
   admit), and a corrected box repaints the paper, which is the one thing that
   may not happen under a caret. */
const CE_PAINT_SEL = '.' + CE_HELD_CLASS + ',.rl-marker,[data-ce-mark]';
/* ---- THE STEP THE GUTTER WALK READ OFF A MARKER IS PAINT TOO (owner, 13 Nov 2026: "the page tells me that I
   have not filed the redline for clause 3 when ... I had already done that") ----
   The box is dressed by the paper's own gutter walk (redlineHangHtml), which hangs a marker AND, for a lettered
   limb, steps the line in: "(a)" gets hati-lv-1 where the stored wording stated no step of its own. The marker's
   span came off the copy below; the step did not, and it is a class the sanitiser KEEPS (the writing bar's indent
   tool writes it). So the box of a clause with an (a) (b) (c) limb read back as different from the very wording
   it was drawn from: the first blur made a step called "typed" out of nothing, Save went live over no change, and
   every way out asked "Leave this clause?" about a redline that was already filed.

   A STEP THE WORDING STATED ITSELF IS THE WORDING'S: ceLvOwnTag marks those lines before the walk runs, and they
   are left exactly as written. A line with no such mark loses the step only where it is the one its own marker
   reads to today (redlineMarkerDepth), so a step the reader moved with the indent tool is theirs and stays.
   The gutter's own class and the mark come off with it: neither is a class or attribute the record admits. */
const CE_LV_OWN = 'data-ce-lvown';
function ceLvOwnTag(html){
  const src = String(html == null ? '' : html);
  if (src.indexOf('hati-lv-') < 0) return src;
  return src.replace(/<p\b([^>]*\bclass\s*=\s*"[^"]*\bhati-lv-[123]\b[^"]*"[^>]*)>/g,
    (whole, at) => (at.indexOf(CE_LV_OWN) >= 0 ? whole : `<p${at} ${CE_LV_OWN}="1">`));
}
function ceLvPaintOff(clone){
  if (!clone || !clone.querySelectorAll) return;
  const split = (typeof window !== 'undefined') ? window.redlineSplitMarker : null;
  const depthOf = (typeof window !== 'undefined') ? window.redlineMarkerDepth : null;
  clone.querySelectorAll('.rl-hang').forEach(p => {
    if (!p.hasAttribute(CE_LV_OWN) && typeof split === 'function' && typeof depthOf === 'function'){
      let d = 0;
      try{ const m = split(String(p.textContent || '')); d = (m && m.marker) ? depthOf(m.marker) : 0; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceLvPaintOff', _); d = 0; }
      if (d > 0) p.classList.remove('hati-lv-' + d);
    }
    p.classList.remove('rl-hang');
    if (!p.getAttribute('class')) p.removeAttribute('class');
  });
  clone.querySelectorAll('[' + CE_LV_OWN + ']').forEach(p => p.removeAttribute(CE_LV_OWN));
}
const CE_BOX_PAINT_SEL = CE_PAINT_SEL + ',.rl-hang,[' + CE_LV_OWN + ']';
function ceBoxHtml(box){
  if (!box) return '';
  if (!box.querySelector || !box.querySelector(CE_BOX_PAINT_SEL)) return String(box.innerHTML || '');
  try{
    const clone = box.cloneNode(true);
    /* THE MARKS COME OFF FIRST (14 Sep 2026): an atom carries wording the draft
       does not have and goes whole; a wrapper is unwrapped and its characters
       stay. Neither may reach the record — the pull is the funnel's door. */
    ceMarksClear(clone);
    ceClearHeld(clone);
    /* The span goes and its characters stay: the marker IS part of the clause's
       wording, and a pull that dropped it would file a change striking the
       number out. */
    clone.querySelectorAll('.rl-marker').forEach(sp => {
      const par = sp.parentNode;
      if (!par) return;
      while (sp.firstChild) par.insertBefore(sp.firstChild, sp);
      par.removeChild(sp);
    });
    ceLvPaintOff(clone);
    return String(clone.innerHTML || '');
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceBoxHtml', _); return String(box.innerHTML || ''); }
}
/* ---- ATTACHING A PASSAGE TO THE RAIL (M-1, owner-chose Option A) ----
   The drag on the paper is the whole gesture: what it produces is a scope on
   the Copilot rail, not a box over the contract.

   IT DOES NOT TAKE THE CARET, and that REVERSES the 30 Aug rule in place — a
   rule written for a strip that had a box of its own to type into. With the
   box in the rail there is nothing on the paper to focus, and taking the caret
   would move the reader out of the clause they are writing in every time they
   selected something. THE 30 Aug REASONING SURVIVES WHERE IT MATTERED: it was
   about a strip that opened ready and was not, and the answer to that here is
   that the ask box is one press away and says what it is for.

   THE MARK IS WHY THIS COSTS THE READER NOTHING. ceMarkHeld wraps the passage
   in the accent wash built the day before, so the sentence stays visible the
   moment the caret moves into the ask box and the browser drops the reader's
   own highlight — the one cost the render that chose Option A had to name.

   THE SAME PASSAGE TWICE IS NOT A NEW ATTACHMENT: re-selecting identical words
   repaints nothing, so a stray double-click does not clear a half-typed ask. */
/* ---- THE HIGHLIGHT OFFERS TWO THINGS (Young ruled 11 Sep 2026) ----
   *"when you highlight, you get a pop like image 2, but you only have ask
   copilot and comment. If you choose ask copilot it brings you to copilot as
   it does today ... if you choose comment, you are brought to the sliding
   comments / chat panel."*

   THIS COSTS ONE PRESS on the way to Copilot — a drag used to attach the
   passage to the rail by itself — and buys the second door, which a selection
   meant for a comment never had. The menu is the product's own (rlSelMenu,
   through window), pressed on mousedown so the browser's selection stands;
   nothing here takes the caret, so the writing bar still acts on the held
   sentence. Where the menu is not on this stage the drag attaches as before. */
/* When the rail last TOOK a passage or a menu last picked a verb (ms since
   epoch), and how long a mouse-up after that still counts as ending the press
   that did it rather than a new drag. Stamped at the ONE attach and at BOTH
   pick doors — the editor's own menu and the paper's offer (shared with the
   negotiate page), whose hand-over across clauses re-mounts the page and
   attaches a tick later, so the mouse-up can land before the attach. */
let _ceMenuPickAt = 0;
const CE_MENU_PICK_MS = 600;
function ceStampPick(){ _ceMenuPickAt = Date.now(); }
function ceOfferPassage(sel){
  if (!sel) return;
  /* No menu on their page: a highlight in the box is a selection to type
     over, and every row that menu carries asks a model or opens a note room
     this page does not draw. */
  if (ceNoAi()) return;
  const menu = (typeof window !== 'undefined') ? window.rlSelMenu : null;
  const c = _ceC, cid = _ceClauseId;
  const mayNote = !!(c && window.rlNoteFromSelection
    && (typeof window.notesMayWrite !== 'function' || notesMayWrite(c, {})));
  if (typeof menu !== 'function' || !sel.rect){ ceAttachPassage(sel, 'edit'); return; }
  /* ---- THREE VERBS (Young, 11 Sep 2026, evening) ----
     Ask Copilot is a QUESTION about the words and touches nothing; Edit with
     Copilot is what Ask used to be — the words in the rail with the rewrite
     chips and Apply live; Comment is the drawer. The verb decides whether
     Copilot may touch the wording (see ceAsk's `asking`). */
  const acts = [{ id: 'ask', label: _cet('ng_sel_ask') }, { id: 'edit', label: _cet('ng_sel_edit') }];
  if (mayNote) acts.push({ id: 'comment', label: _cet('ng_sel_comment') });
  const kill = () => document.querySelectorAll('.nego-selmenu').forEach(n => n.remove());
  kill();
  menu({ text: sel.text, clauseId: cid, rect: sel.rect, actions: acts, onPick: a => {
    kill();
    /* ---- THE MOUSE-UP THAT ENDS A MENU PRESS IS NOT A DRAG ON THE WORDING
       (12 Sep 2026, the owner: "edit with copilot is now missing the feature
       with apply") ---- The menu picks on MOUSEDOWN and is gone by the
       mouse-up, which therefore lands on the paper underneath, inside #ce-doc.
       The paper's handler (below) reads the selection a tick later — and the
       verb has just moved the caret into the ask box, so it finds nothing and
       clears the passage the rail took a moment ago. MEASURED: the rail held
       the words at mouse-up and had lost them 300ms later; the answer came
       back as a whole-clause suggestion. Stamped as a TIME, not a flag, so a
       pick made by keyboard (no mouse-up follows) cannot swallow the next
       real drag. */
    ceStampPick();
    if (a.id === 'comment'){
      ceDetachPassage();
      rlNoteFromSelection(c, { clauseId: cid, quote: sel.text },
        { side: ceSide(), author: (_ceOpts && _ceOpts.by) || undefined });
      return;
    }
    ceAttachPassage(sel, a.id === 'ask' ? 'ask' : 'edit');
  } });
  /* Shut by the next press anywhere else — the page has no room to arm it. */
  const shut = ev => {
    if (ev.target && ev.target.closest && ev.target.closest('.nego-selmenu')) return;
    kill(); document.removeEventListener('mousedown', shut, true);
  };
  document.addEventListener('mousedown', shut, true);
}
/* The paper's own Ask Copilot arrives here with WORDS rather than a range:
   the editor has just opened on the clause and the reader's selection is
   gone. The words are found in the box, selected, and read back through the
   ONE selection reading — so the rail holds exactly what a drag would have
   given it, refusals included. Nothing where the words are not in the draft. */
function ceAttachWords(text, mode){
  /* A QUESTION ABOUT WORDS THIS CLAUSE DOES NOT HOLD — a highlight across two
     clauses, fix 4 (23 Sep 2026) — is held LOOSE: asked about, never marked or
     edited. Every door that hands words over asks this one function, so the
     rule is kept once. An EDIT of words the box does not hold is still
     nothing, as it always was. */
  const found = ceAttachWordsIn(text, mode);
  return found || (mode === 'ask' ? ceAttachLoose(text) : false);
}
function ceAttachWordsIn(text, mode){
  const box = _ceQ('#ce-clausebody');
  const q = String(text || '').replace(/\s+/g, ' ').trim();
  if (!box || !q || !document.createTreeWalker || !window.getSelection) return false;
  const nodes = ceLiveTextNodes(box);
  let full = ''; const starts = [];
  for (const t of nodes){ starts.push(full.length); full += t.data; }
  /* Whitespace-blind across a break, and a list marker the box does not
     draw is optional — see ceWordsPattern (11 Sep 2026). */
  let re; try { re = new RegExp(ceWordsPattern(q), 'i'); } catch (e){ globalThis.hatiQuiet?.('views/clauseeditor:ceAttachWordsIn (1)', e); return false; }
  const m = re.exec(full);
  if (!m) return false;
  const at = (pos) => {
    for (let i = 0; i < nodes.length; i++){
      const ns = starts[i], ne = ns + nodes[i].data.length;
      if (pos >= ns && (pos < ne || (pos === ne && i === nodes.length - 1))) return { node: nodes[i], off: pos - ns };
    }
    return null;
  };
  const a = at(m.index), b = at(m.index + m[0].length);
  if (!a || !b) return false;
  try {
    const r = document.createRange();
    r.setStart(a.node, a.off); r.setEnd(b.node, b.off);
    const sel = window.getSelection();
    sel.removeAllRanges(); sel.addRange(r);
  } catch (e){ globalThis.hatiQuiet?.('views/clauseeditor:ceAttachWordsIn (2)', e); return false; }
  const read = ceSelectionRead();
  if (!read.sel) return false;
  ceAttachPassage(read.sel, mode);
  return true;
}
/* `mode` is the verb the passage arrived under: 'ask' (a question, Copilot
   touches nothing) or 'edit' (the rewrite chips and Apply). Absent reads as
   'edit', which is what every older caller meant. */
function ceAttachPassage(sel, mode){
  if (!sel) return;
  _ceWhole = false;
  const m = mode === 'ask' ? 'ask' : 'edit';
  if (_ceSel && _ceSel.text === sel.text && _ceSel.line === sel.line && (_ceSel.mode || 'edit') === m) return;
  sel.mode = m;
  _ceSel = sel;
  ceStampPick();
  /* MARKED FROM THE RANGE THE READER JUST MADE, before anything else can
     collapse it. */
  if (sel.range) ceMarkHeld(sel.range);
  ceRenderScope(); ceRenderChips();
  /* ---- THE VERB PUTS THE CARET IN THE ASK BOX (round four, 11 Sep 2026:
     "the cursor should take you to the entry field in copilot ... You should
     not have to click into them") ---- Reverses round two's "attaching never
     takes the caret": the words are held on the paper by the mark, so the
     selection has nothing left to protect. The writing bar still acts on the
     held sentence wherever the caret is. */
  ceFocusAsk();
}
function ceFocusAsk(){
  const box = _ceQ('#ce-ask');
  if (!box || !box.focus) return;
  try { box.focus({ preventScroll: true }); } catch (e){ globalThis.hatiQuiet?.('views/clauseeditor:ceFocusAsk (1)', e); try { box.focus(); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFocusAsk (2)', _);} }
}
/* Words held as a question and nothing else: no range, no mark, no line in
   this clause's box — they may not be in it at all (fix 4, a highlight across
   two clauses). The card says what they are; the answer is a reading. */
function ceAttachLoose(text){
  const t = String(text == null ? '' : text).replace(/[^\S\n]+/g, ' ').trim();
  if (!t) return false;
  _ceWhole = false;
  _ceSel = { text: t, mode: 'ask', loose: true };
  ceStampPick();
  ceRenderScope(); ceRenderChips(); ceFocusAsk();
  return true;
}
/* The ✕ on the card, and nothing else, turns the rail to the whole contract. */
function ceSetWhole(on){
  _ceWhole = !!on;
  ceRenderScope(); ceRenderChips();
  if (_ceWhole) ceFocusAsk();
}
function ceDetachPassage(){
  if (!_ceSel) return;
  const had = _ceSel;
  _ceSel = null;
  /* THE MARK GOES WITH IT. It says what the rail is holding, so it may not
     outlive it — and this is the third of the three nets that keep it off the
     record (see ceMarkHeld). */
  ceClearHeld();
  /* ---- AND SO DOES THE BROWSER'S OWN SELECTION (owner-reported 31 Aug 2026)
     ---- *"when I click the highlighted x in the card, I am unable to highlight
     a sentence in the same clause and get a copilot to edit again."*

     REPRODUCED, AND THE ✕ IS THE TRIGGER RATHER THAN THE CAUSE. Letting the
     passage go took away the card and the mark and left the SELECTION standing
     — and pressing the ✕ moves focus out of the box, at which point the browser
     stops painting that selection. So from the reader's chair nothing is
     selected while the document says otherwise.

     WHAT THAT COSTS IS THE WHOLE REPORT: a mousedown inside an existing
     selection in a contenteditable box starts a native DRAG OF THE TEXT rather
     than a new selection, so the browser swallows the mouseup and this page's
     handler never runs at all. MEASURED: two mousedowns, one mouseup. It is
     that clause only, because that is where the stale selection is, and it
     clears itself after one press elsewhere — which is what makes it read as
     intermittent.

     ONLY WHERE THE SELECTION IS STILL OURS, and that is what makes this safe
     rather than merely effective: this runs on every path that lets a passage
     go, including a rebuild and a refusal, and collapsing a selection the
     reader has just made themselves would be the same rudeness pointing the
     other way. Compared on the normalised text, because ceSelection normalises
     and the live selection does not. */
  try{
    const s = window.getSelection && window.getSelection();
    if (s && !s.isCollapsed && had && had.text
        && String(s.toString() || '').replace(/[^\S\n]+/g, ' ').replace(/\n+/g, ' ').trim() === had.text)
      s.removeAllRanges();
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceDetachPassage', _);}
  ceRenderScope(); ceRenderChips();
}
/* ---- WHAT IS ATTACHED, SAID WHERE THE READER IS ABOUT TO TYPE ----
   The card quotes the passage in full on its own title, twelve pixels from the
   box the question is typed into, and the mark on the paper says which words
   they are. THE ASK BOX SAYS WHAT IT IS FOR, because a narrowed control states
   the narrowing by being set to it — the WHOSE ASKS rule, on a placeholder. */
function ceRenderScope(){
  if (!clauseEditorOpen()) return;
  const box = _ceQ('#ce-scope');
  const ask = _ceQ('#ce-ask');
  const sel = _ceSel;
  const asking = !!(sel && sel.mode === 'ask');
  /* ---- WHAT THE ASK IS ABOUT, AT NO HEIGHT (Young, 6 Oct 2026, "one
     Copilot editor": "The Selected card at the bottom of the panel is
     removed") ----
   The card said four things: the whole clause (the pencil), your words (Edit
   with Copilot), a question about words (Ask Copilot), or the whole
   contract. It is now a small tag INSIDE the ask box: the first few words of
   a highlight, with × back to the whole clause, and "Suggest deleting" (the
   one press that strikes words out) beside them; "Whole contract" with ×
   back to the clause; and at rest "This clause", whose × lets go and asks
   about the whole contract — the card's own ✕ did that, and the act would
   otherwise have no door. What Copilot is asked about is unchanged.
   This REVERSES the 5 Oct "Selected card follows the draft" rule (there is no
   resting card to follow it). */
  const state = sel ? (asking ? 'ask' : 'edit') : (_ceWhole ? 'contract' : 'clause');
  if (ask) ask.placeholder = _ceTab === 'risks' ? _cet('rk_ce_ph') : _cet({ ask: 'ce_ask_ph_question', edit: 'ce_ask_ph_passage',
    contract: 'ce_ask_ph_contract', clause: 'ce_ask_ph_clause' }[state]);
  if (!box) return;
  box.className = 'ce-tag' + (asking ? ' is-asking' : '');
  /* the ticked points ride in the box (ceOfferPoints): "N points ×", whose × puts them away */
  const pk = state === 'clause' ? cePtsTicked().length : 0;
  if (pk){
    if (ask) ask.placeholder = _cet('ce_ask_ph_points');
    box.title = cePtsTicked().map(p => p.t).join('\n');
    box.innerHTML = `<span class="w">${_cee(_cetn('ce_pts_tag', pk, { n: pk }))}</span><button type="button" data-ce-act="pts-off"
      title="${_ceea(_cet('ce_pts_off'))}" aria-label="${_ceea(_cet('ce_pts_off'))}">${CE_TAG_X()}</button>`;
    return;
  }
  if (state === 'clause'){
    box.title = ceClauseLabel(ceClause()) || _cet('ce_this_clause');
    box.innerHTML = `<span class="w">${_cee(_cet('ce_tag_clause'))}</span><button type="button" data-ce-act="scope-contract"
      title="${_ceea(_cet('ce_scope_to_contract'))}" aria-label="${_ceea(_cet('ce_scope_to_contract'))}">${CE_TAG_X()}</button>`;
    return;
  }
  if (state === 'contract'){
    box.title = _cet('ce_scope_contract', { name: String((_ceC && _ceC.name) || '').trim() || _cet('ce_this_contract') });
    box.innerHTML = `<span class="w">${_cee(_cet('ce_tag_contract'))}</span><button type="button" data-ce-act="scope-clause"
      title="${_ceea(_cet('ce_tag_back_clause'))}" aria-label="${_ceea(_cet('ce_tag_back_clause'))}">${CE_TAG_X()}</button>`;
    return;
  }
  const words = String(sel.text || '').replace(/\s+/g, ' ').trim().split(' ');
  const short = words.slice(0, CE_TAG_WORDS).join(' ') + (words.length > CE_TAG_WORDS ? '…' : '');
  box.title = sel.text;
  box.innerHTML = `<span class="w">“${_cee(short)}”</span>${asking ? '' : `<button type="button" class="cut" data-ce-act="scope-cut"
      aria-label="${_ceea(_cet('ce_inline_cut'))}" title="${_ceea(_cet('ce_inline_cut_title'))}">${_cee(_cet('ce_scope_cut'))}</button>`}<button type="button" data-ce-act="scope-off"
      title="${_ceea(_cet('ce_tag_back_clause'))}" aria-label="${_ceea(_cet('ce_tag_back_clause'))}">${CE_TAG_X()}</button>`;
}
const CE_TAG_WORDS = 3;
const CE_TAG_X = () => (window.icon ? icon('x', 'w-3 h-3') : '');
/* ---- THE BAR ACTS ON THE SENTENCE YOU HIGHLIGHTED, WHEREVER THE CARET IS ----
   (owner-approved render, 30 Aug 2026.) This is the price of the strip taking
   the caret, and the whole of it: a document has one selection, so with the
   caret in the strip every tool on the writing bar had nothing in the clause
   left to act on and would have gone silently dead — the exact fault this run
   is fixing two of elsewhere.

   ONE RULE RATHER THAN TWO. Not "the bar acts on the strip when the caret is in
   the strip", which cannot work: the strip is a plain box whose value goes to
   the record as WORDING, so bold inside it has nowhere to live. The held
   sentence is what the bar acts on, which is also the only thing a reader could
   mean by pressing B while a sentence is held.

   THE MARK IS WHAT MAKES IT POSSIBLE. It is a real element wrapping exactly the
   passage, so the range is read off it rather than searched for — no second
   reading of "which words were those", and nothing to go stale. The caret is
   handed straight back to the strip, so the gesture the reader is in the middle
   of is not interrupted. */
/* Which presses move a paragraph's SHAPE rather than its dressing — asked of
   richdoc's own list, never a second copy of four names here. */
const ceBarMovesShape = k => !!(window.RICH_SHAPE_KEYS && window.RICH_SHAPE_KEYS.has(k));
function ceBarOnHeld(k){
  const box = _ceQ('#ce-clausebody');
  const spans = box && box.querySelectorAll ? box.querySelectorAll('.' + CE_HELD_CLASS) : [];
  const sel = (typeof window !== 'undefined' && window.getSelection) ? window.getSelection() : null;
  if (!box || !spans.length || !sel || !window.richBarPress) return false;
  /* THIS OUTLIVES THE PRESS ON PURPOSE. The pull below can rebuild the paper,
     which clears _ceSel — so what the reader was holding is taken now and
     handed back afterwards. (The typed text used to be carried with it; there
     is no box on the paper to carry any more, and the rail's own ask box is
     never rebuilt by a paint.) */
  const held = _ceSel;
  let ran = false;
  try{
    const r = document.createRange();
    /* THE PAINT COMES OFF FIRST (14 Sep 2026): the bar writes into whatever
       text node is under the range, and a struck run's is not the draft's. */
    ceMarksClear(box);
    /* From the first held piece to the last — one span or several. */
    r.setStartBefore(spans[0]); r.setEndAfter(spans[spans.length - 1]);
    try{ box.focus({ preventScroll: true }); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceBarOnHeld (1)', _); box.focus(); }
    sel.removeAllRanges(); sel.addRange(r);
    ran = !!richBarPress(k);
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceBarOnHeld (2)', _); ran = false; }
  if (!ran) return false;
  /* ---- AND THE PAPER IS USUALLY REBUILT BY THIS, WHICH IS RIGHT ----
     MEASURED: the browser writes <b> where the record keeps <strong>, so almost
     every press of this bar leaves the box holding markup the sanitiser has to
     correct — and an indent writes a style the record will not keep at all,
     which is a real difference the reader must not be shown. So the repaint is
     owed and the reader is put back after it rather than the repaint being
     skipped. The text of the passage does not move under a dressing change,
     which is what makes finding it again honest. */
  cePullText({ repaint: ceBarMovesShape(k) });
  ceReopenHeld(held);
  return true;
}
/* WHERE THOSE WORDS ARE NOW. A walk of the box's text, because after a rebuild
   the element the mark was on has gone — the words have not.
   IT MATCHES THE FIRST OCCURRENCE, which is safe here rather than merely
   convenient: ceSelection has already refused a passage it found twice unless
   it is long enough to be unambiguous, so anything the strip is holding is
   either unique or long. The worst a wrong match could do is draw the mark in
   the wrong place; it cannot reach the record. */
function ceRangeForText(text){
  const box = _ceQ('#ce-clausebody');
  const want = String(text == null ? '' : text);
  if (!box || !want || !document.createTreeWalker) return null;
  const nodes = []; let flat = '';
  try{
    for (const n of ceLiveTextNodes(box)){ nodes.push({ n, at: flat.length }); flat += n.nodeValue || ''; }
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRangeForText (1)', _); return null; }
  /* Whitespace-blind, so a passage that spans two sub-paragraphs (whose text
     nodes touch with no space between) is found exactly as a one-line one. */
  let m = null;
  try{ m = new RegExp(ceWordsPattern(want)).exec(flat); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRangeForText (2)', _); m = null; }
  if (!m) return null;
  const at = m.index, len = m[0].length;
  const find = pos => {
    for (let i = nodes.length - 1; i >= 0; i--){
      if (nodes[i].at <= pos) return { node: nodes[i].n, off: pos - nodes[i].at };
    }
    return null;
  };
  const s = find(at), e = find(at + len);
  if (!s || !e) return null;
  try{
    const r = document.createRange();
    r.setStart(s.node, s.off); r.setEnd(e.node, e.off);
    return r;
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRangeForText (3)', _); return null; }
}
/* PUT THE READER BACK: the same passage held, marked where it now sits. The
   mark is a real element and a rebuild takes it with the box, so it is found
   again by its WORDS and re-wrapped. Where the passage genuinely cannot be
   found any more — a list or an indent can move it — the rail lets it go rather
   than holding a card over wording it can no longer place.

   IT RE-ATTACHES RATHER THAN RE-MARKING, so the card and the mark are put back
   by the one act that draws them both and cannot come apart. The guard in
   ceAttachPassage would refuse an identical passage as a no-op, so _ceSel is
   cleared first — the card is being redrawn against a NEW range. */
function ceReopenHeld(held){
  if (!held) return;
  const r = ceRangeForText(held.text);
  if (!r){ ceDetachPassage(); return; }
  let rect = null;
  try{ rect = r.getBoundingClientRect(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceReopenHeld', _); rect = held.rect || null; }
  _ceSel = null;
  ceAttachPassage({ ...held, rect, range: r }, held.mode);
}
/* ---- THE ONE REPLACEMENT ----
   The passage goes, the wording arrives, and every other line of the clause is
   carried across character for character. ONE reading, because the reader's own
   typing and a Copilot rewrite are the same act on the record and a second copy
   is how the two come to disagree about what a line break costs. */
function ceReplacePassage(sel, wording, o = {}){
  const multi = !!(sel && sel.multi);
  /* keepView holds the reader IN the wording — the reader's own hand; a card's
     Apply passes false and the clause shows its marks (round three). */
  const keepView = o.keepView !== false;
  const words = multi ? ceWordsKeepBreaks(wording)
    : String(wording == null ? '' : wording).replace(/\s+/g, ' ').trim();
  /* ---- A REFUSAL IS SPOKEN WHERE EVERY OTHER REFUSAL ON THIS PAGE IS ----
     These two used to write into the strip's own note line, which was the only
     place a reader looking at a strip would see them. With the strip gone there
     is no second channel and none is wanted: ceSay is the page's one refusal
     line and the writing bar, Apply and Discard all already speak through it. */
  if (!words){ ceSay(_cet('ce_inline_say_what')); return false; }
  const lines = ceLines();
  if (multi){
    /* THE RUN OF LINES IS SPLICED AS ONE BLOCK: the passage is found across
       its breaks, replaced, and the block is put back as lines — every break
       the reader did not touch is carried across untouched (11 Sep 2026). */
    const le = Math.min(Number(sel.lineEnd), lines.length - 1);
    const block = lines.slice(sel.line, le + 1).join('\n');
    const at = block.indexOf(sel.text);
    if (at < 0){ ceSay(_cet('ce_inline_moved')); return false; }
    if (words === sel.text){ ceDetachPassage(); return false; }
    const next = block.slice(0, at) + words + block.slice(at + sel.text.length);
    lines.splice(sel.line, le - sel.line + 1, ...next.split('\n'));
    ceDetachPassage();
    ceApply(lines.join('\n'), _cet('ce_step_passage'), { keepView, repaint: true });
    return true;
  }
  const ln = lines[sel.line];
  const at = (ln == null) ? -1 : ln.indexOf(sel.text);
  if (at < 0){ ceSay(_cet('ce_inline_moved')); return false; }
  if (words === sel.text){ ceDetachPassage(); return false; }
  lines[sel.line] = ln.slice(0, at) + words + ln.slice(at + sel.text.length);
  ceDetachPassage();
  /* ---- READY FOR THE NEXT SENTENCE (owner-ruled 30 Aug 2026) ----
     keepView holds the reader IN the wording. Wording that arrives from
     somewhere else — a Copilot card, a playbook standard — drops out of typing
     so the marks it made are the first thing seen, and that rule is untouched
     for those. This one is the reader's own hand, mid-flow, and the press that
     follows it is the next highlight: dropping out would cost a second press of
     the pencil for every sentence after the first, which is the ceiling the
     owner set.
     repaint because the WORDS moved — keepView says nothing about the paper,
     and a passage replaced without a rebuild would leave the box showing the
     sentence that has just gone. */
  ceApply(lines.join('\n'), _cet('ce_step_passage'), { keepView, repaint: true });
  return true;
}
/* ---- STRIKE THE HIGHLIGHTED WORDS OUT ----
   The one verb the strip carried that nothing else in the product does, moved
   onto the passage's own card in the rail. The passage goes and what is left is
   tidied where the cut would otherwise leave two spaces or a space before a
   full stop; it goes through ceReplacePassage like every other change to this
   clause, so the rest of the wording is carried across character for character.

   ---- AND IT FILES (owner-asked 30 Aug 2026), WHICH THE STRIP'S REMOVAL DOES
   NOT REVERSE ---- "press send and it is filed immediately." The strip's send
   is gone with the strip — a replacement is typed into the paper now, and the
   one act in the rail's foot files it — but the CUT has no such twin: it is a
   single press with nothing to type, and dropping the filing would make it the
   one act on this page that costs two presses instead of one.

   IT IS NOT A SECOND FILING PATH, and that is the whole condition on it: ceFile
   is the same one act the foot presses, so every guard the funnel carries — the
   desk rule, the review gate, the executed-wording freeze — applies without
   being repeated here.

   ONLY WHERE SOMETHING MOVED: ceApply answers false when the draft already says
   what the cut would say, and a filing on that would be a revision proposing
   nothing. */
function ceCutPassage(){
  const sel = _ceSel;
  if (!sel) return false;
  const lines = ceLines();
  const tidy = s => s.replace(/[^\S\n]{2,}/g, ' ').replace(/[^\S\n]+([.,;:])/g, '$1').trim();
  if (sel.multi){
    const le = Math.min(Number(sel.lineEnd), lines.length - 1);
    const block = lines.slice(sel.line, le + 1).join('\n');
    const at = block.indexOf(sel.text);
    if (at < 0){ ceSay(_cet('ce_inline_moved')); return false; }
    const left = (block.slice(0, at) + block.slice(at + sel.text.length)).split('\n').map(tidy).filter(Boolean);
    if (!left.length && lines.length === le - sel.line + 1){ ceSay(_cet('ce_inline_cut_all')); return false; }
    lines.splice(sel.line, le - sel.line + 1, ...left);
    ceDetachPassage();
    if (!ceApply(lines.join('\n'), _cet('ce_step_cut'), { keepView: true, repaint: true })) return false;
    ceFile();
    return true;
  }
  const ln = lines[sel.line];
  const at = (ln == null) ? -1 : ln.indexOf(sel.text);
  if (at < 0){ ceSay(_cet('ce_inline_moved')); return false; }
  const cut = tidy(ln.slice(0, at) + ln.slice(at + sel.text.length));
  /* ---- A WHOLE SENTENCE THAT IS ITS OWN LINE GOES AS A LINE (round four,
     11 Sep 2026: "suggest deleting does not work") ---- MEASURED: the owner
     selected one paragraph whole; the line emptied, and the refusal written
     for "you have struck the whole clause" fired on a clause with eight other
     lines. The refusal is right only where nothing would be left. */
  if (!cut && lines.length <= 1){ ceSay(_cet('ce_inline_cut_all')); return false; }
  if (!cut) lines.splice(sel.line, 1);
  else lines[sel.line] = cut;
  ceDetachPassage();
  if (!ceApply(lines.join('\n'), _cet('ce_step_cut'), { keepView: true, repaint: true })) return false;
  Promise.resolve(ceFile()).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:ceCutPassage', err));
  return true;
}

/* ============================================================================
   FILING — ONE PRESS
   ----------------------------------------------------------------------------
   REVERSED IN PLACE 28 Aug 2026, owner-asked: "we need to remove the mandate
   for adding why this change for every change. Users can use the notes feature
   to add notes on changes."

   WHAT STOOD HERE: Save did not file — it opened a panel asking "why this
   change?" with Back, Skip and File change, quoting the engine's inline editor
   button for button so one page could not refuse what another permitted. That
   MATCHING is what stands; the two paths still agree, and both are one press
   now. The ANSWER was always skippable; it was the QUESTION that was
   unavoidable, and a pass over a whole contract paid for it once per clause.

   WHAT IS LOST IS SAID OUT LOUD in the engine's own editor beside this one:
   `why` travels to the counterparty and a note does not, so the sentence that
   explained a redline at the moment it was made now has to be typed on purpose
   in the clause panel's note box with the switch thrown to "Send to them". The
   Copilot proposal card keeps its own optional reason field, which is what
   keeps `why` writable at all.

   AND IT FILES THROUGH negoEditClause AND NOTHING ELSE. Same funnel, same
   fingerprint, same desk rule, same review gate. This page has no private way
   into the contract.
   ========================================================================== */
/* ---- WHAT HAPPENS AFTER A CHANGE LANDS ON THE RECORD ----
   (owner-reported 10 Sep 2026: "Add our standard" filed correctly and the paper
   and the Redlines column behind it stayed as they were until the page was
   refreshed.)

   ONE reading, because there are TWO doors onto "a change has been filed from
   this page" and there was no shared answer between them: File as a change did
   all five of these and Add our standard did one. A third door would have
   forgotten them again, which is exactly what the second one did.

   THE FIVE, AND EACH IS OWED FOR ITS OWN REASON — EXCEPT THE FIRST, WHICH IS
   NOT, AND IS KEPT ANYWAY WITH THE REASON SAID OUT LOUD. negoIssue is what
   stamps a change's hash and it already clears _chainVerify and rebuilds it
   from the new chain before it returns, so by the time either door here is
   reached the cache is not stale. It is kept because it is what File as a
   change has always done, dropping it would be a change to a door nobody
   reported, and clearing a cache that will be rebuilt on the next read costs
   nothing. It is not the reason this reading exists.
     · the verification cache — as above;
     · the record has moved, so it is saved — under _ceOpts.persist, because a
       caller that says it will save is a caller that must not be saved over;
     · this page reads the record, so the paper, the foot, the tabs and the rail
       are stale;
     · the page UNDERNEATH reads it too — the change column, the contract and
       the counts — so it is repainted behind this one rather than on the way
       out of it;
     · and the paper may have grown a clause, so the shell is re-measured.

   THE SEED IS NOT IN IT, deliberately. Re-reading the draft is owed only where
   the change landed on the clause the reader is EDITING — the standard goes in
   at the end of the terms and the reader is still on the clause they were on,
   so re-seeding there would move them onto wording they never asked to edit.
   Each door does its own seeding before it calls this. */
function ceFiled(c){
  try{ const pg = document.getElementById('clause-editor'); if (pg) pg.classList.remove('ce-typed'); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFiled (1)', _);}
  try{ if (window.negoInvalidateVerification) negoInvalidateVerification(c); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFiled (2)', _);}
  try{ if ((!_ceOpts || _ceOpts.persist !== false) && window.persist) persist(c); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFiled (3)', _);}
  ceRenderAll();
  try{ if (typeof _ceAgain === 'function') _ceAgain(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFiled (4)', _);}
  try{ ceFitToShell(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFiled (5)', _);}
}
/* ============================================================================
   THE SPELL CHECK STANDS AT SAVE (Young picked it 28 Sep 2026, option 2)
   ----------------------------------------------------------------------------
   Both filing presses a person makes with new words in hand — the rail's Save
   and the Done pencil — come through here first; the cut does not, because a
   cut adds no words. It reads ONLY the words this draft adds: everything that
   was already on the page (the clause as it stands, the ask being answered,
   the draft the page opened with) is `before`, so a typo in the other side's
   wording is never the reader's to be told about.

   A LIST, NOT A GATE THAT CANNOT BE PASSED. Where it finds something the list
   is drawn above the Save that was pressed and nothing is filed; the Save now
   reads "Save as written", and pressing it again over the SAME draft files it
   exactly as typed. Nothing is ever changed in the wording without a press on
   a suggestion, and a suggestion goes in as an ordinary step the reader can
   Undo — the same road every other wording change takes, into the one funnel.

   AN ABSENCE IS SAID: where the word list could not load, the page says the
   spelling was not checked, and files. It answers what ceFile answers. */
const ceSpellKey = () => String(_ceText) + '\u0000' + String(_ceHead);
/* What was on the page when the reader began — ONE reading, for the Save's
   check and the underline both, so a word underlined is a word the Save stops
   on. */
function ceSpellBefore(){
  return [ceWords(_ceBase), ceWords(ceWordingOf(_ceLead)), ceWords(_ceOpenText),
    _ceHeadBase, _ceOpenHead].join('\n');
}
/* ---- THE RED UNDERLINE WHILE TYPING (Young, 28 Sep 2026) ----
   The Save's own `after`, asked of the box as typed (ceBoxNow), painted by
   js/spell.js as a highlight over the box: nothing in the box moves. Called a
   beat after a keystroke, and at once after every mount of the box (the marks'
   repaint replaces its text, so the underline is drawn again over the new). */
function ceSpellAfter(){
  const n = ceBoxNow();
  return ceWords(n ? n.text : _ceText) + '\n' + String((n ? n.head : _ceHead) || '');
}
function ceSpellMark(soon){
  /* the points' highlights are drawn over the box's text too, so a new mount draws them again */
  if (_cePts) cePointsPaint();
  if (typeof window.spellUnderline !== 'function') return;
  if (!clauseEditorOpen() || !ceIsTyping()){ spellUnderlineClear(); return; }
  const roots = [_ceQ('#ce-clausebody'), _ceQ('#ce-clausehead')].filter(Boolean);
  (soon ? spellUnderlineSoon : spellUnderline)(roots, ceSpellBefore(), ceSpellAfter, _ceC);
}
async function ceSaveChecked(){
  const st = (typeof window.spellState === 'function' && typeof window.spellSuspects === 'function')
    ? spellState() : 'absent';
  if (st !== 'absent' && _ceSpellFor !== ceSpellKey()){
    /* WAITS ONLY WHERE WAITING BUYS A CHECK — every other state files in the
       same breath it always did (see spellState). */
    if (st === 'idle' || st === 'loading'){ await spellLoad(); if (!clauseEditorOpen()) return null; }
    if (spellState() !== 'ready') ceSay(_cet('spl_not_checked'));
    else {
      const sus = spellSuspects(ceSpellBefore(), ceWords(_ceText) + '\n' + String(_ceHead || ''), _ceC);
      if (sus && sus.length){
        _ceSpellList = sus; _ceSpellFor = ceSpellKey();
        ceRenderSpell(); ceRenderFoot();
        return null;
      }
    }
  }
  _ceSpellList = []; _ceSpellFor = null; ceRenderSpell();
  return ceFile();
}
/* The list, painted into its own slot above the rail's Save. Empty costs the
   rail nothing. It goes the moment the draft moves (ceRenderFoot asks), because
   a list about words that are no longer there is a list about nothing. */
function ceRenderSpell(){
  if (!clauseEditorOpen()) return;
  const host = _ceQ('#ce-spell'); if (!host) return;
  if (_ceSpellList.length && _ceSpellFor !== ceSpellKey()){ _ceSpellList = []; _ceSpellFor = null; }
  if (window.spellEnsureStyle) spellEnsureStyle();
  host.innerHTML = (_ceSpellList.length && window.spellListHtml) ? spellListHtml(_ceSpellList) : '';
}
/* A suggestion pressed: the word goes in, in the wording AND the heading, as
   one Undo-able step, and the list is read again over what is now there. */
function ceSpellUse(word, fix){
  if (!clauseEditorOpen() || !window.spellFixHtml) return;
  const text = spellFixHtml(_ceText, word, fix);
  const head = window.spellFixText ? spellFixText(_ceHead, word, fix) : _ceHead;
  const headMoved = head !== _ceHead;
  /* Held across the apply: ceApply repaints the foot, and the foot lets go of
     a list whose draft has moved — which, for this one press, it just did on
     purpose. */
  const keep = _ceSpellList;
  if (headMoved) _ceHead = head;
  if (!ceApply(text, _cet('ce_step_spelling'), { quiet: true, headMoved })) return;
  _ceSpellList = keep;
  ceSpellDrop(word);
}
function ceSpellLeave(word){
  if (window.spellLeave) spellLeave(word);
  ceSpellDrop(word);
}
/* One word off the list; the list keeps standing for the words left, and the
   Save goes back to its own name once there are none. */
function ceSpellDrop(word){
  _ceSpellList = _ceSpellList.filter(s => String(s.word).toLowerCase() !== String(word).toLowerCase());
  _ceSpellFor = _ceSpellList.length ? ceSpellKey() : null;
  ceRenderSpell(); ceRenderFoot();
}
/* ============================================================================
   ONE DOOR FOR EDITS — THE RISKS TAB (the owner's work order, Part 8, 4 Oct
   2026). js/risks.js owns the risks, the walk and the rail's card; this page
   owns the box and the Save. A Save from the walk is THIS PAGE'S OWN SAVE
   (ceSaveChecked → ceFile → negoEditClause) wearing the risk's provenance,
   then the same Notes drawer every Save opens, then the next risk.
   ========================================================================== */
let _ceFileNote = '';
let _ceLastNoteAsk = null;
function ceRisksOn(){
  if (ceNoAi() || !_ceC || !window.riskMayAct || !window.riskOpenOf) return false;
  try{
    if (!riskMayAct(_ceC, { side: ceSide() })) return false;
    /* from a Redlines row the Risks tab is always drawn, as drawn — its own
       lane says where the scan stands when nothing is open */
    if (ceRowMode()) return true;
    return !!((_ceOpts && _ceOpts.risk) || riskOpenOf(_ceC).length);
  }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRisksOn', _); return false; }
}
/* The box's words as plain text, typed words included — what Copilot is asked
   to build on. */
function ceBoxWords(){
  if (!clauseEditorOpen()) return '';
  const now = ceBoxNow();
  return ceWords(now ? now.text : _ceText);
}
/* The walk's foot, patched in place like the rail foot (a row rewritten under
   a reader's finger is a dead press). */
/* ---- ONE FOOTER (Young, 7 Oct 2026, "Risk Walk Options") ----
   On the risk walk the Suggested wording's Apply · Ask for a change · votes
   are the walk footer's TOP ROW, over ‹ Previous · Skip · Save & next and
   Discard · Save — every button of the walk in one fixed place, never a
   pinned bar over a second bar. Before Apply, Save is grey; once the draft
   holds the suggestion the row says "Applied" and Save & next is the green
   press. The same data attributes as the card's, so the same handlers.
   PATCHED IN PLACE, NEVER REWRITTEN under a finger (the foot's own rule). */
/* THE APPLY STRIP IS GONE (Young, 10 Oct 2026, "one Copilot panel"): the
   risk's card carries Apply · Discard like every other card. */
function ceRiskDocks(){ return false; }
const _cePlain = h => String(h == null ? '' : h).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
/* Whether the draft already holds this card's wording (an undo un-applies it). */
function ceCardApplied(card){
  if (!card || !card.text) return false;
  const now = ceBoxNow(); const draft = _cePlain(now ? now.text : _ceText), want = _cePlain(card.text);
  if (!want) return false;
  return card.passage ? draft.includes(want) : draft === want;
}
function ceRenderRiskSug(){
  const row = _ceQ('#ce-rksug'); if (!row) return;
  const card = ceRiskDocks() ? _ceRiskCard : null;
  if (!card || !card.text){ if (!row.hidden){ row.hidden = true; row.innerHTML = ''; } return; }
  const offer = !ceUnderDeletion() && card.mode !== 'ask';
  if (!row.querySelector('[data-ce-apply]')){
    row.innerHTML = `<span class="k">${_cee(_cet('ce_sug_dock'))}</span>`
      + `<button type="button" class="p" data-ce-apply="rk:0"></button><span class="g"></span>`;
  }
  const apply = row.querySelector('[data-ce-apply]');
  const done = ceCardApplied(card);
  const word = done ? _cet('ce_sug_applied') : _cet('ce_apply');
  if (apply.textContent !== word) apply.textContent = word;
  apply.disabled = done;
  apply.classList.toggle('p', !done);
  apply.classList.toggle('is-done', done);
  apply.style.display = offer ? '' : 'none';
  row.hidden = false;
}
function ceRenderRiskFoot(){
  ceRenderRiskSug();
  const foot = _ceQ('#ce-rkfoot'); if (!foot) return;
  /* RETIRED (Young, 10 Oct 2026, "one Copilot panel"): ‹ Previous · Skip ·
     Save & next live in the one foot as ‹ k of n › and Save (ceRenderFoot).
     The row stays empty and hidden; rk-prev/rk-skip/rk-save are STALE. */
  if (foot.innerHTML) foot.innerHTML = '';
  foot.hidden = true;
}
/* SAVE & NEXT: the safety net, then this page's own Save with the risk's
   provenance, then the note drawer as after any Save, then the next risk. */
async function ceRiskSave(){
  if (!clauseEditorOpen() || !_ceC || !window.riskWalkInfo) return null;
  const info = riskWalkInfo(_ceC);
  if (!info || !info.it || String(info.clauseId) !== String(_ceClauseId)) return null;
  cePullText();
  if (!ceCanFile()){ ceSay(_cet('ce_nothing_to_file')); return null; }
  const c = _ceC, clauseId = _ceClauseId, key = info.key;
  const twice = window.riskSecondRedline ? riskSecondRedline(c, clauseId) : null;
  if (twice){
    const clause = ceClauseLabel(ceClause()) || _cet('ce_this_clause');
    const go = window.confirmDialog ? await confirmDialog({ title: _cet('rk_net_title', { clause, id: twice.id }),
      message: _cet('rk_net_msg', { id: twice.id }), confirmLabel: _cet('rk_net_open', { id: twice.id }) }) : false;
    if (go){ rlCloseClauseEditor(); if (window.rlJumpToClause) rlJumpToClause(clauseId); }
    return null;
  }
  _ceFileNote = window.riskProvenance ? riskProvenance(info.it) : '';
  _ceLastNoteAsk = null;
  let ch = null;
  try{ ch = await ceSaveChecked(); } finally { _ceFileNote = ''; }
  if (!ch) return null;
  if (window.riskFiled) riskFiled(c, key, ch);
  const wait = _ceLastNoteAsk; _ceLastNoteAsk = null;
  try{ if (wait) await wait; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRiskSave (1)', _);}
  /* Add note or Skip answered the drawer: it goes, so the next risk's rail
     is what the reader sees. */
  if (wait){ try{ if (window.closeContextPanel) closeContextPanel(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceRiskSave (2)', _);} }
  if (window.riskWalkStep) riskWalkStep(c, 'next');
  return ch;
}
/* THE FIRST SAVE OF A NEW CLAUSE: the funnel's add-a-clause door (its
   duplicate wall included), unsent, then the page holds the real clause — a
   clause we proposed — and everything after is the ordinary path. */
/* WHAT THE SAVED LINE NAMES: our change code on our seat; on theirs the clause, since our internal codes
   (CHG-005) never reach the other side (owner, 8 Nov 2026) */
function ceFiledName(ch){
  if (ceSide() !== 'counterparty') return ch.id;
  let l = ''; try { l = ceClauseLabel(ceClause()) || ''; } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFiledName', _); l = ''; }
  return l || String(ch.clauseLabel || '') || i18t('ds_a_clause');
}
async function ceFileNew(why){
  const c = _ceC;
  if (!window.negoAddNamedClause){ if (window.toast) toast(_cet('ce_cannot_file'), 'err'); return null; }
  const heading = String(_ceHead || _ceNew.heading || '').trim();
  if (!heading){ ceSay(_cet('ce_new_needs_heading')); return null; }
  const o = { side: ceSide(), author: (_ceOpts && _ceOpts.by) || undefined,
    why: String(why || '').trim() || undefined, note: _ceFileNote || _cet('ce_provenance') };
  _ceBusy = true;
  let ch = null, err = null;
  try{ ch = await negoAddNamedClause(c, { headingText: heading, bodyHtml: _ceText, afterClauseId: _ceNew.afterClauseId || null }, o); }
  catch(e){ err = e; }
  _ceBusy = false;
  if (err){ if (window.toast) toast(_cet('ce_file_failed', { why: (err && err.message) || String(err) }), 'err'); return null; }
  /* the real reason on the page's line, never "nothing changed" over a refusal; the funnel draws its own box (R14-1) */
  if (!ch){ const r = window.negoRefusalSay ? negoRefusalSay(null, { bag: o, toast: false }) : { refused: false };
    ceSay(r.refused ? r.said : _cet('ce_nothing_changed')); return null; }
  _ceNew = null; _ceClauseId = String(ch.clauseId);
  if (_ceOpts && _ceOpts.newClause){ _ceOpts = { ..._ceOpts }; delete _ceOpts.newClause; }
  /* the clause exists now: the beat's own keep takes it at once */
  ceLockKeepNow();
  ceSeedDraft(ch.id);
  try{ if (window.shellCrumbLayer) shellCrumbLayer(i18t('ce_crumb_edit', { clause: ceClauseLabel(ceClause()) || _ceClauseId })); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFileNew (1)', _);}
  const _noteAsk = window.rlNoteAskAfterFile
    ? rlNoteAskAfterFile(c, ch, { side: ceSide(), author: (_ceOpts && _ceOpts.by) || undefined, persist: (_ceOpts && _ceOpts.persist) })
    : null;
  _ceLastNoteAsk = _noteAsk;
  if (window.toast) toast(_cet('ce_filed', { id: ceFiledName(ch) }), 'ok');
  ceFiled(c);
  if (_noteAsk) _noteAsk.then(out => { if (!out) return; try{ if (typeof _ceAgain === 'function') _ceAgain(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFileNew (2)', _);} }).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:ceFileNew (3)', err));
  return ch;
}
async function ceFile(why){
  /* COPILOT'S COUNTER CARRIES ITS NOTE TO THEM as its reason — the field the
     other side reads (change 2). */
  const prepFiling = !!(_cePrep && _cePrep.inBox);
  /* The note is the reader's to change; it is read off its box at Save. */
  const noteBox = prepFiling ? _ceQ('#ce-prep-note') : null;
  if (noteBox) _cePrep.note = String(noteBox.value || '');
  if (!why && prepFiling && String(_cePrep.note || '').trim()) why = String(_cePrep.note).trim();
  /* A note kept from the ladder card rides the filing as its reason. */
  if (!why && _ceHeldNote) why = _ceHeldNote;
  if (_ceBusy) return null;
  const keep = ceKeepsStanding();
  if (keep) return ceRejectTheirs(keep);
  if (_ceText === _ceBase && _ceHead === _ceHeadBase){ ceSay(_cet('ce_nothing_to_file')); return null; }
  const c = _ceC, clauseId = _ceClauseId;
  /* ---- ONE EDITOR, TWO KINDS OF ASK ----
     A clause somebody PROPOSED is revised through negoReviseInsert, which files
     the SAME clauseId back through the same funnel: the ask keeps its id, its
     author and its place, its previous wording goes onto revisions[] and a new
     fingerprint is issued. Everything else about this page — the two steps, the
     reason, the Skip, every guard the funnel carries — is the same code either
     way, which is the whole reason it routes here rather than growing a second
     filing path. The panel's own editor branches in exactly these words. */
  if (ceIsNew()) return ceFileNew(why);
  const proposed = ceIsProposed();
  const need = proposed ? window.negoReviseInsert : window.negoEditClause;
  if (!need){ if (window.toast) toast(_cet('ce_cannot_file'), 'err'); return null; }
  /* Already rich, and already sanitised on its way out of the box — the funnel
     sanitises again on the way in, which is this codebase's standing rule. */
  const html = _ceText;
  const note = _ceFileNote || _cet('ce_provenance');
  _ceBusy = true;
  let ch = null, err = null;
  try{
    const o = { side: ceSide(), author: (_ceOpts && _ceOpts.by) || undefined,
      why: String(why || '').trim() || undefined, note };
    /* ---- THE CLAUSE'S NAME GOES WITH ITS WORDING (owner-asked 28 Aug 2026) ----
       ONE record, one press, one fingerprint. It is passed only where the
       document HAS a heading to rename (ceHeadEditable) — elsewhere an absent
       headingText is read by both funnel doors as "leave it as it is" rather
       than as "clear it", which is the behaviour every caller written before
       this one relies on. The funnel decides what a rename IS: a name equal to
       the one the clause already carries is not one, and is stored as '' so a
       reader who types the original back clears the record's own rename rather
       than leaving a stale one standing. */
    if (ceHeadTypable()) o.headingText = _ceHead;
    /* ---- THE COUNTER IS WRITTEN ON THEIR ASK (Young ruled 13 Sep 2026) ----
       The box was seeded from the lead change; where that is THEIR pending
       proposal, this filing is measured against it, and the funnel stacks the
       two — their marks stay on the paper under ours and the pair is decided
       together. ceStacksOn is the one reading of "which ask is this written
       on", asked here and by the layered picture above the box. */
    const on = ceStacksOn();
    if (on) o.onTop = on.id;
    ch = proposed ? await negoReviseInsert(c, clauseId, { bodyHtml: html, ...(ceHeadTypable() ? { headingText: _ceHead } : {}) }, o)
      : await negoEditClause(c, clauseId, html, o);
  }catch(e){ err = e; }
  _ceBusy = false;
  if (err){ if (window.toast) toast(_cet('ce_file_failed', { why: (err && err.message) || String(err) }), 'err'); return null; }
  if (!ch){
    /* Said IN the page, beside the button that was pressed — a refusal
       delivered off-screen is how a live button reads as a dead one. */
    /* ONE REFUSAL, ONE MESSAGE (Deep Check R14-1): the freeze, the desk or the front-matter guard already drew the real
       reason; the line beside the button says it too, and "nothing changed" only where nothing changed */
    const r = window.negoRefusalSay ? negoRefusalSay(_cet('ng_nothing_changed_no_fp'))
      : (window.toast && toast(_cet('ng_nothing_changed_no_fp'), 'warn'), { refused: false });
    ceSay(r.refused ? r.said : _cet('ce_nothing_changed'));
    return null;
  }
  /* ---- THE RECORD HAS MOVED, SO THE PAGE IS RE-READ FROM IT ----
     The same seeding the door uses, which is what makes the foot name the
     change that now exists and the marks measure against the right baseline.
     The POSTURE is untouched: typing stays on, the rail stays where it was, and
     the reader's place in the contract is the one thing they were holding on to.

     IT IS TAKEN BEFORE THE NOTE IS ASKED FOR, which is a move rather than a
     reorder: ceSeedDraft reads the record and writes module state only — it
     touches no element — and the note dialog reads the contract and the change
     and none of what the seed writes. So the DOM sequence is what it always
     was, and both filing doors can then run one identical tail. */
  /* ---- "SAVE COUNTER" GOES BACK TO NEGOTIATE (Young, 9 Oct 2026, change 2,
     step 5) ---- Copilot's counter is filed as our unsent draft, its note
     already riding it as the reason — so no note drawer opens, and the page
     closes onto the negotiation, where Send all is how it leaves. */
  if (prepFiling){
    if (window.toast) toast(_cet('ce_filed', { id: ceFiledName(ch) }), 'ok');
    _cePrep = null;
    ceFiled(c);
    /* AS A TAB the button says "Save counter · next ›" (owner, 24 Nov 2026: File · next › to the paper's next clause):
       the editor stays open and ceSaveAndOn moves on; the untabbed editor still closes onto the negotiation */
    if (!ceTabbed()) rlCloseClauseEditor();
    /* staying open, the filed counter is what now stands in the box (ceSeedDraft), so moving on asks nothing: without it
       the editor read as unfiled and the leave question stopped "· next ›" (counter-with-copilot 7a) */
    else ceSeedDraft(ch.id);
    return ch;
  }
  ceSeedDraft(ch.id);
  /* ---- AND THEN IT ASKS FOR A NOTE (owner-ruled 31 Aug 2026) ----
     The dialog's own lead sentence begins "Filed." and its heading names the
     change, so where it opens the toast STANDS DOWN: two boxes twelve pixels
     apart saying one thing is exactly the furniture this rulebook keeps warning
     about, and the louder of the two would be the one that says less.

     rlNoteAskAfterFile is the ONE reading of whether to ask — first filing,
     our seat, a reader who may write — so this door and the engine's own inline
     editor cannot come to disagree about when the question is put. Read
     through window, the ES-module rule; absent, the toast is what it always
     was. */
  const _noteAsk = window.rlNoteAskAfterFile
    ? rlNoteAskAfterFile(c, ch, { side: ceSide(), author: (_ceOpts && _ceOpts.by) || undefined,
        persist: (_ceOpts && _ceOpts.persist) })
    : null;
  _ceLastNoteAsk = _noteAsk;
  /* THE CONFIRMATION IS BRIEF AND ALWAYS (11 Sep 2026): the receipt window
     that carried "filed" as its headline is retired; the drawer that opens
     instead pins the change and asks for the note. */
  if (window.toast) toast(_cet('ce_filed', { id: ceFiledName(ch) }), 'ok');
  /* ---- FILING NEVER CLOSES THE PAGE (owner-ruled 30 Aug 2026) ----
     THIS REVERSES "BACK WHERE YOU STARTED", which closed the editor and put the
     reader back on the negotiation page with the change on it. That was right
     while filing was a once-per-visit act at the end of a clause; it is wrong
     now that the strip files, because changing three sentences in one clause
     meant being thrown out and going back in twice. Asked and ruled: "stay on
     the page."

     ONE RULE, BOTH DOORS. The strip's send and the rail foot's File as a change
     behave identically — filing files, and leaving is its own button. Two
     filing doors with two different ideas of where the reader ends up is
     exactly the drift this codebase opens by warning about.

     WHAT THE PRESS COSTS, and it is what was promised: the first change in a
     clause is two presses (the pencil, then send) and every one after it is
     one, because the page the reader is already on is the page they carry on
     in. */
  ceFiled(c);
  /* A note lands on the change, and the column behind this page prints the
     change's own note count — so the page underneath is repainted again once
     the reader has answered, and not at all where they had nothing to answer. */
  if (_noteAsk) _noteAsk.then(out => {
    if (!out) return;
    try{ if (typeof _ceAgain === 'function') _ceAgain(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceFile (1)', _);}
  }).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:ceFile (2)', err));
  /* ---- IT ANSWERS WHETHER IT FILED (owner-ruled 31 Aug 2026) ----
     Every path above returns null where nothing landed on the record. The
     pencil is the caller that needs this: it turns typing off, and turning it
     off over wording the funnel has just REFUSED would hide the reader's own
     unfiled work behind a read-only view. No caller written before this reads
     the value, so it is additive and nothing else behaves differently. */
  return ch;
}

/* SAVE OVER THEIR ASK, WITH WHAT STANDS IN THE BOX (see ceKeepsStanding):
   THIS PAGE STILL FILES NO DECISION (f245 (25)). Save presses the Redlines
   row's own Reject under the page — the one door, as Jambo's round rows do
   (AG_RND_SEL): its reason question, its walls, its record and its toast.
   Once the row has answered, the page is re-read from the record, which now
   has nothing pending on this clause. No row to press says where it is. */
const CE_REJECT_SEL = id => `[data-nego-reject="${(window.CSS && CSS.escape) ? CSS.escape(String(id)) : String(id).replace(/"/g, '\\"')}"]`;
const CE_REJECT_WAIT_MS = 150;
async function ceRejectTheirs(on){
  const c = _ceC, page = document.getElementById('clause-editor');
  const btn = [...document.querySelectorAll(CE_REJECT_SEL(on.id))].find(b => !(page && page.contains(b)) && !b.disabled);
  if (!btn){ ceSay(_cet('ce_reject_on_row', { id: on.id })); return null; }
  btn.click();
  /* the row asks why (its own dialog); the press is answered when the ask
     is no longer pending, or the dialog has gone without an answer */
  for (;;){
    await new Promise(r => setTimeout(r, CE_REJECT_WAIT_MS));
    if (!clauseEditorOpen() || _ceC !== c) return null;
    if (on.status !== 'pending') break;
    if (!document.querySelector('#prompt-overlay, #modal-root [role="dialog"]')) return null;
  }
  ceSeedDraft();
  ceRenderAll();
  return on;
}

/* ============================================================================
   WIRING
   ----------------------------------------------------------------------------
   Bound to the page's own element when it is built, because the page is built
   and removed as a whole — there is no repaint that could drop a handler and
   no second mount that could claim one. Escape and the window resize are the
   two that must live on document, and they are armed ONCE at module load.
   ========================================================================== */
/* ---- THE SAVE SYMBOL'S PRESS, AND CTRL+S (28 Sep 2026) ----
   One act for both: file what was typed (through ceSaveChecked, so the spell
   check and the funnel are the same as the foot's Save), turn typing off where
   the record moved, and put a green tick where the symbol was for a moment.
   The tick is drawn fixed at the symbol's own place on screen because the paper
   is repainted under it. Nothing to file, nothing done. */
const CE_SAVED_TICK_MS = 1400;
const ceIsMac = () => { try{ return /Mac|iPhone|iPad/.test(String(navigator.platform || navigator.userAgent || '')); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceIsMac', _); return false; } };
function ceSaveFromSymbol(pencil){
  if (!_ceEditing || !ceCanFile()) return;
  let at = null;
  try{ if (pencil && pencil.getBoundingClientRect){ const r = pencil.getBoundingClientRect(); if (r.width > 0) at = r; } }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSaveFromSymbol (1)', _);}
  Promise.resolve(ceSaveChecked()).then(ch => {
    if (!ch) return;
    _ceEditing = false;
    const page = document.getElementById('clause-editor');
    if (page) page.classList.remove('ce-typed');
    ceDetachPassage(); ceRenderPaper(); ceRenderBar();
    if (!page || !at) return;
    const tick = document.createElement('span');
    tick.className = 'ce-saved-tick';
    tick.setAttribute('role', 'status');
    tick.setAttribute('aria-label', _cet('ce_saved_tick'));
    tick.style.left = Math.round(at.left) + 'px'; tick.style.top = Math.round(at.top) + 'px';
    tick.style.width = Math.round(at.width) + 'px'; tick.style.height = Math.round(at.height) + 'px';
    tick.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>';
    page.appendChild(tick);
    setTimeout(() => { try{ tick.remove(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceSaveFromSymbol (2)', _);} }, CE_SAVED_TICK_MS);
  }).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:ceSaveFromSymbol (3)', err));
}
function ceWirePage(page){
  /* CTRL+S (⌘S) SAVES WHILE TYPING, and never reaches the browser's own
     "save page" while this page is open. */
  page.addEventListener('keydown', ev => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey || String(ev.key || '').toLowerCase() !== 's') return;
    ev.preventDefault();
    if (!_ceEditing) return;
    cePullText();
    if (!ceCanFile()) return;
    ceSaveFromSymbol(page.querySelector('.rl-cp-pill-save'));
  });
  /* ---- THE WRITING BAR ----
     MOUSEDOWN, PREVENTED. A click would take the selection away before the act
     could reach it — the same reason the clause panel's own bar has used
     mousedown since it was written.

     THE ACTS ARE richBarPress's, not this page's: bold, the lists, the indents,
     the quote and clear-formatting all belong to the shared bar, so the panel's
     editor and this one cannot come to disagree about what a button does. What
     this page keeps is what only it can answer — undo and redo act on ITS draft
     stack, and a press with no editor open needs ITS way forward. */
  const bar = page.querySelector('#ce-bar');
  if (bar) bar.addEventListener('mousedown', ev => {
    const b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    if (b.hasAttribute('data-ce-more')){ ceClosePicker(); ceTabMoreToggle(b); return; }
    if (b.hasAttribute('data-rb-size-open')){ ceOpenPicker(b, 'size'); return; }
    const pick = b.getAttribute('data-rb-pick');
    if (pick){ ceOpenPicker(b, pick); return; }
    ceClosePicker();
    const k = b.getAttribute('data-rb');
    if (k === 'undo'){ ceUndo(); return; }
    if (k === 'redo'){ ceRedo(); return; }
    if (!ceIsTyping()){ ceSay(_cet('ce_bar_press_pencil')); return; }
    if (!ceEditableReading()){ ceSay(_cet('ce_reading_only')); return; }
    /* A HELD SENTENCE IS WHAT THE BAR ACTS ON, asked first because it is the
       state the caret is in whenever the strip is open. Everywhere else the
       bar reads the reader's own selection in the clause, exactly as it did. */
    if (_ceSel && ceBarOnHeld(k)) return;
    if (window.richBarPress){
      /* THE PAINT COMES OFF FIRST (14 Sep 2026): the bar's shape tools write a
         marker at the block's first text node, and a struck run's is not the
         draft's. The pull repaints; a press that moved nothing gets its marks
         back here. */
      const box = _ceQ('#ce-clausebody');
      /* The reader's selection is a LIVE range and follows the unwrap; it is
         not rebuilt (a rebuilt one once landed in a whitespace node between
         two paragraphs and the bar found no block to act on). */
      if (box) ceMarksClear(box);
      if (richBarPress(k)) cePullText({ repaint: ceBarMovesShape(k) });
      if (box && !box.querySelector(`[${CE_MARK_ATTR}]`)) ceMarksMount();
    }
  });

  /* The picker's own presses. mousedown for the same reason the bar uses it —
     the selection the mark is about must still be there when the mark is made. */
  const pop = page.querySelector('#ce-pop');
  if (pop) pop.addEventListener('mousedown', ev => {
    const b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    ceClosePicker();
    const size = b.getAttribute('data-ce-size');
    if (size){ ceApplyMark('hati-fs-' + size); return; }
    const mark = b.getAttribute('data-ce-mark');
    if (mark){ ceApplyMark(mark); return; }
    const un = b.getAttribute('data-ce-unmark');
    if (un){
      const box = _ceQ('#ce-clausebody');
      if (box && window.richUnmark && richUnmark(box, un)) cePullText();
      ceRenderBar();
    }
  });
  /* A picker left open over a page the reader has moved on from is furniture. */
  page.addEventListener('mousedown', ev => {
    if (!ev.target || !ev.target.closest) return;
    if (!ev.target.closest('#ce-pop') && !ev.target.closest('#ce-bar')) ceClosePicker();
    /* ---- AND A PRESS ON THE PENCIL MAY NOT BLUR THE BOX (15 Sep 2026) ----
       THE THIRD COSTUME OF A FAULT THIS PAGE HAS PAID FOR TWICE (30 Aug, the
       rail's foot; 11 Sep, the writing bar's row): a control that is not the
       same element on mouse-up as it was on mouse-down gets no click at all,
       and the press reads as dead.

       TRACED WITH A REAL MOUSE rather than reasoned: mousedown on the pencil,
       blur on the typing box, the paper rebuilt, mouseup on a pencil that is
       no longer the same node — and no click event between them. The blur is
       the first link in that chain, and a press on this control has no need of
       it: the pencil's own handler calls cePullText() before it does anything,
       so the box is read either way.

       preventDefault on MOUSEDOWN is what keeps focus where it is; the button
       still answers the keyboard, because Enter and Space raise a click
       without a pointer ever being involved. Narrow on purpose - this one
       control, and only where a press would move focus. */
    if (ev.target.closest('[data-ce-pencil]')) ev.preventDefault();
  }, true);

  page.addEventListener('click', ev => {
    const t = ev.target;
    if (!t || !t.closest) return;
    const hit = sel => t.closest(sel);

    /* ---- THE PENCIL ON THE CLAUSE ----
       The product's own control, in its second home. On the clause you are
       working on it turns typing on and off; on any other clause it moves the
       page to that clause, which is what the crumb's dropdown does and is
       deliberately the same act rather than a second one. */
    const pencil = hit('[data-ce-pencil]');
    if (pencil){ ev.preventDefault();
      const id = pencil.getAttribute('data-ce-pencil');
      /* ---- ON ANOTHER CLAUSE IT MOVES YOU AND STARTS EDITING, IN ONE PRESS
         (owner-ruled 1 Sep 2026) ----
         A pencil means "edit this" wherever it is, so making it mean merely "go
         there" on a clause you are not standing on would be two rules for one
         button. And with the press in the wording retired (see the note further
         down) this is the gesture that reaches another clause, so two presses
         here would be two presses for what one press does on the clause you are
         already on. The clause LIST at the top is the door that moves without
         editing. */
      if (id && id !== _ceClauseId){ ceGoClause(id, { typing: true }); return; }
      /* THE WALL BEHIND THE SIGN. The pencil is not drawn on a clause under a
         proposed deletion, so this branch is only reached where the paper is
         drawing one it should not — a stale paint, or a caller supplying its
         own markup. Refusing here is what makes "typing is not offered" a rule
         rather than a drawing decision. */
      if (ceUnderDeletion()){ ceSay(_cet('ce_under_deletion')); return; }
      cePullText();
      /* ---- THE PENCIL FILES WHEN THERE IS SOMETHING TO FILE ----
         (owner-ruled 31 Aug 2026, decision B: "click the pencil indicating you
         are done after making a redline (only if redline has been done)".)

         PRESSING IT TO STOP TYPING SAYS "I HAVE FINISHED THIS CLAUSE", and
         until now that put the reader back on a read-only page still carrying
         wording the record had never seen — work that looked filed and was
         not. So the one gesture that means "done" now means done.

         ONLY WHERE THERE IS SOMETHING TO FILE, and ceCanFile is what says so —
         the same reading the foot's own File button greys on, so a pencil that
         files where that button is dead is not a thing that can happen. On a
         clause the reader only READ, this branch does not run at all and the
         pencil is the plain toggle it has always been.

         TYPING GOES OFF AFTER THE RECORD MOVES, NOT BEFORE, and only where it
         moved: ceFile answers null on every refusal, and turning the box
         read-only over wording the funnel has just refused would hide the
         reader's own work behind a page drawing the marks of a change that
         does not exist. Where it refused, nothing moves and the refusal is
         already on screen beside the control that was pressed.

         AND FILING KEEPS TYPING ON EVERYWHERE ELSE — the 30 Aug rule is
         untouched. What this adds is the one gesture that asks for the
         opposite; the rail's File, the strip's send and the cut all still
         leave the reader writing. */
      if (_ceEditing && ceCanFile()){ ceSaveFromSymbol(pencil); return; }
      /* THE PENCIL ONLY EXISTS WHILE TYPING (13 Sep 2026), so with nothing
         to file the press means "I have finished reading this clause": typing
         goes off and the marks come back. The way IN is a click in the
         wording, never this control. */
      _ceEditing = false;
      /* THE BAR FOLLOWS THE PENCIL. Its tools grey when nothing is typeable,
         so a pencil press that did not repaint it would leave the whole shelf
         dressed for the state before the press. */
      ceDetachPassage(); ceRenderPaper(); ceRenderBar();
      return; }

    /* ---- THE THREE READINGS ----
       stopPropagation is load-bearing: this attribute is also handled by a
       delegated listener on `document` (the negotiation page's), which would
       set the mode a second time and then repaint the page UNDERNEATH this one
       from a press made on top of it. This page is a body-level layer, so a
       listener on the page itself runs first and can stop it there. */
    const read = hit('[data-rl-read]');
    if (read){ ev.preventDefault(); ev.stopPropagation();
      cePullText();
      if (window.rlSetReadMode) rlSetReadMode(read.getAttribute('data-rl-read'));
      /* The bar greys on a reading that draws no marks, so it repaints with
         the rest of the page rather than keeping the last reading's face. */
      ceDetachPassage(); ceRenderPaper(); ceRenderFoot(); ceRenderBar(); return; }

    const rkp = hit('[data-ce-rk]');
    if (rkp){ ev.preventDefault(); if (!rkp.disabled && window.riskWalkPress && _ceC) riskWalkPress(_ceC, rkp.getAttribute('data-ce-rk')); return; }

    const tab = hit('[data-ce-tab]');
    if (tab){ ev.preventDefault();
      const want = tab.getAttribute('data-ce-tab');
      _ceTab = ceNoAi() ? 'ladder' : ['ladder', 'risks'].includes(want) ? want : 'chat';
      ceRenderTabs(); ceRenderLane(); ceRenderFull(); return; }


    /* THE SPELLING LIST'S TWO PRESSES (28 Sep 2026) — see ceSaveChecked. */
    const spFix = hit('[data-sp-fix]');
    if (spFix){ ev.preventDefault(); ceSpellUse(spFix.getAttribute('data-sp-fix'), spFix.getAttribute('data-sp-to')); return; }
    const spLeave = hit('[data-sp-leave]');
    if (spLeave){ ev.preventDefault(); ceSpellLeave(spLeave.getAttribute('data-sp-leave')); return; }

    const chip = hit('[data-ce-chip]');
    if (chip){ ev.preventDefault(); if (!ceNoAi()) Promise.resolve(ceAsk(chip.getAttribute('data-ce-chip'))).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:ceWirePage (1)', err)); return; }

    const wh = hit('[data-ce-wh]');
    if (wh){ ev.preventDefault(); Promise.resolve(ceWholePress(wh.getAttribute('data-ce-wh'))).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:ceWirePage (2)', err)); return; }
    /* SAY THE CHANGE: Apply · Try again · Edit it myself, then Undo · Send · Change another clause (ceSayPress) */
    const sy = hit('[data-ce-say]');
    if (sy){ ev.preventDefault(); Promise.resolve(ceSayPress(sy.getAttribute('data-ce-say'))).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:ceWirePage (3)', err)); return; }
    const rt = hit('[data-ce-retry]');
    if (rt){ ev.preventDefault(); const t = _ceThread[Number(rt.getAttribute('data-ce-retry'))];
      if (t && t.retry && !_ceBusy && !ceNoAi()){ const again = t.retry; t.retry = ''; Promise.resolve(ceAsk(again, { silent: true })).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:ceWirePage (4)', err)); } return; }
    const ew = hit('[data-ce-edit-with]');
    if (ew){ ev.preventDefault(); ceEditWith(_ceThread[Number(ew.getAttribute('data-ce-edit-with'))]); return; }

    const cdis = hit('[data-ce-card-discard]');
    if (cdis){ ev.preventDefault();
      const card = ceCardAt(cdis.getAttribute('data-ce-card-discard'));
      if (card){ card._gone = true; ceCardActsPaint(); }
      return; }
    const cund = hit('[data-ce-card-undo]');
    if (cund){ ev.preventDefault();
      const card = ceCardAt(cund.getAttribute('data-ce-card-undo'));
      if (!card) return;
      if (card._gone){ card._gone = false; ceCardActsPaint(); return; }
      /* TAKES APPLY'S WORDING BACK OUT through the one door into the box,
         and only while the box holds exactly what Apply left (ceCardState). */
      if (ceCardState(card) === 'undoable' && card._before != null){
        const back = card._before;
        card._before = null; card._after = null;
        if (back !== _ceText) ceApply(back, _cet('ce_step_card_undo'), { quiet: true });
        ceRenderFoot();
        ceSay(_cet('ce_sug_out'), 'ok');
      }
      return; }

    /* SHOW ON THE PAPER: lands on the first mark in the box; presses nothing */
    const show = hit('[data-ce-card-show]');
    if (show){ ev.preventDefault();
      if (window.landOn) landOn('#ce-clausebody [' + CE_MARK_ATTR + ']', { block: 'center', tries: 1 });
      return; }
    /* OPEN 8.3: the other clause Jambo's draft named, through the one walk door */
    const also = hit('[data-ce-also-go]');
    if (also){ ev.preventDefault();
      /* the suggestion goes WITH the press: 8.3 opens with it on a card, Apply · Discard (ceOfferCarried) */
      let host = also.closest('.rl-also'); while (host && !host.classList.contains('ce-sug')) host = host.previousElementSibling;
      const av = host && host.querySelector('.av[data-ce-card]');
      const card = av ? ceCardAt(av.getAttribute('data-ce-card')) : null;
      const a = card ? ceCardAlso(card)[Number(also.getAttribute('data-ce-also-k')) || 0] : null;
      const from = (() => { try{ return ceClauseLabel(ceClause()) || ''; }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWirePage (5)', _); return ''; } })();
      ceGoClause(also.getAttribute('data-ce-also-go'), a ? { carry: { ref: a.ref, words: a.words, add: !!a.add, from } } : undefined);
      return; }

    const apply = hit('[data-ce-apply]');
    if (apply){ ev.preventDefault();
      const card = ceCardAt(apply.getAttribute('data-ce-apply'));
      if (!card) return;
      /* ---- A CARD REPLACES WHAT IT WAS ASKED ABOUT ----
         The passage it was asked about, if there was one, and the whole clause
         otherwise. ONE READING EITHER WAY: ceReplacePassage is the same one
         replacement the reader's own hand and the cut both go through, so a
         line break costs the same whoever wrote the wording. And it APPLIES
         rather than files, like every other card on this rail — the one act in
         the foot is still what puts it on the record. */
      /* APPLY ENDS TYPING (Young, 11 Sep 2026, late: "when I click apply on
         copilot edit, i should not have to go back and click the pencil again
         to close the edit"): wording that arrives from a card drops out of
         typing so its marks are the first thing seen — the whole-clause card's
         own rule, now the passage card's too. */
      /* A NOTE ABOUT THE DRAFTING IS NOT WORDING (the owner's list, 27 Sep
         2026): the template builder refused it at the press and this Apply
         did not, so a model's remark could land in the clause. One reading,
         aiLooksConversational, and the builder's own sentence. */
      if (typeof window.aiLooksConversational === 'function' && window.aiLooksConversational(String(card.text || ''))){
        ceSay(i18t('tb_not_wording'), 'warn'); return; }
      ceFullClose();
      cePullText();
      const before = _ceText;
      const stamp = () => { if (_ceText !== before){ card._before = before; card._after = _ceText; } ceRenderFoot(); };
      if (card.std){ Promise.resolve(ceStdApply(card)).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:ceWirePage (6)', err)); stamp(); return; }
      if (card.prepared && _cePrep){ cePrepPut(); return; }
      if (card.passage) ceReplacePassage(card.passage, card.text, { keepView: false });
      else ceApply(card.text, _cet('ce_step_copilot'));
      stamp();
      /* WHAT THE DRAFT BECAME, so the funnel can later say whether the reader
         changed it before filing. Stamped AFTER the apply and read off the
         draft itself rather than off the card — a passage replacement puts
         Copilot's words inside a clause the reader wrote the rest of, and it is
         the filed thing the comparison has to be made against. */
      try{ if (card.trace && window.aiTraceApplied){
        aiTraceApplied(_ceC, card.trace, _ceText);
        if (window.aiTraceSave) aiTraceSave(_ceC);
      } }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWirePage (7)', _);}
      return; }

    /* A STANDARD QUESTION (5 Oct 2026): the company's wording on a card,
       no call — see ceStdPress. */
    const stdq = hit('[data-ce-std]');
    if (stdq){ ev.preventDefault(); ceStdPress(stdq.getAttribute('data-ce-std')); return; }

    /* A ROW IS A DOOR TO ITS CLAUSE, and it is ceGoClause — the crumb's own act
       when there was a crumb, and the pencil's on another clause. A second copy
       is how the two come to disagree about what an unfinished draft costs. */
    const goCl = hit('[data-ce-goclause]');
    if (goCl){ ev.preventDefault();
      const id = goCl.getAttribute('data-ce-goclause');
      if (id && id !== _ceClauseId) ceGoClause(id); else ceScrollToClause();
      return; }

    /* ---- THE PENCIL IS THE ONLY WAY IN (owner-ruled 1 Sep 2026) ----
       *"I am reversing this ... and essentially saying only after clicking on
       the pencil can you have the ability to edit."*

       THIS REVERSES CLICK-IN-THE-WORDS-AND-TYPE, asked for on 29 Aug, and its
       reasoning is kept here because it is the useful part. A press anywhere in
       the wording turned typing on, so that a contract would behave like any
       document. WHAT IT COST is that the same press ALSO took that clause's
       redlines off the screen — you cannot type into a redline — so the gesture
       that felt like putting a cursor down was quietly the gesture that hid the
       marks, on a clause the reader had only pointed at.

       THE RULE NOW HAS ONE SHAPE: the pencil is the only thing that clears a
       clause's marks and lets it be typed in. A press in the wording does
       NOTHING AT ALL — not even move the page to that clause, which the owner
       ruled on by name: a click that silently re-points this page at another
       clause changes what the crumb says, what File would file and what Copilot
       is answering about, with nothing on screen inviting it.

       NOTHING IS LOST. Two doors still move you — the pencil on another clause
       (ONE press: it goes there AND starts editing, because a pencil means edit
       wherever it is) and the clause list at the top, which moves you without
       editing. And once typing IS on, a press inside the box places the caret:
       that is the browser's own behaviour on a text box rather than a way in,
       and it is untouched.

       `ceStartTyping` went with this branch — one definition, one caller, never
       published, so there is no door a third caller could bring it back
       through. */

    /* ---- CLICK INTO A CLAUSE AND TYPE (Young ruled 13 Sep 2026 — rule 1 of
       the layered redline) ----
       REVERSES THE PENCIL IS THE ONLY WAY IN (1 Sep 2026). It sits AFTER every
       control drawn on the paper has answered and BEFORE the strip's own acts
       (`[data-ce-act]`, whose branch returns on anything that is not one), so
       what reaches it is a press in the wording itself.

       WHAT GOT THIS GESTURE RETIRED WAS THAT IT HID THE MARKS — you cannot
       type into a redline, so the press that felt like putting a cursor down
       was the press that took a clause's marks off the screen. Rule 2 removes
       that objection: the marked reading stays above the box (ceTwinHtml /
       ceTwinPaint), so a cursor costs the reader nothing they were looking at.

       · A DRAG IS A HIGHLIGHT, not a press: the selection stands and the
         mouseup handler has already offered its verbs.
       · ANOTHER CLAUSE: the page moves there and starts typing — through
         ceGoClause, which asks before a draft is thrown away, and through the
         door, which speaks its own refusals (a colleague's lock, a clause the
         other side wants removed).
       · THIS CLAUSE: the refusal is SPOKEN where the click landed
         (ceTypingRefusal — the sentences that already exist), and a caret
         never blinks in a clause the person cannot change. Otherwise typing
         goes on and the box takes the caret.
       · ALREADY TYPING: the browser's own caret is the right answer and this
         page does not fight it; a press on the marks under the box puts the
         caret back in the box. */
    if (hit('#ce-doc') && !hit('button, a, [data-ce-pencil], [data-rl-note-open], .rl-note-mk, .rl-cp-lock, .rl-cp-pill, .rl-repl-on')){
      const sel = (typeof window.getSelection === 'function') ? window.getSelection() : null;
      if (sel && !sel.isCollapsed && String(sel).trim()) return;
      if (Date.now() - _ceMenuPickAt < CE_MENU_PICK_MS) return;
      const sec = t.closest('[data-clause]');
      const id = sec ? sec.getAttribute('data-clause') : null;
      if (!id) return;
      /* WHERE THE FINGER WENT, held for the paint that is about to happen —
         set on BOTH branches below, because both of them used to cost a second
         press (15 Sep 2026). */
      ceHoldClickPoint(ev);
      if (String(id) !== String(_ceClauseId)){ ceGoClause(id, { typing: true }); return; }
      if (ceIsTyping()){ if (hit('#ce-twin')) ceFocusTyping(); return; }
      const why = ceTypingRefusal();
      if (why){ ceSay(why); if (window.toast) toast(why, 'warn'); return; }
      /* On because nothing refused it — the wall is the line above, and the
         28 Aug rule about ARRIVAL is untouched (this is a press). */
      _ceEditing = !why;
      /* Typing in the clause is working on the clause: the rail follows it. */
      _ceWhole = false;
      ceDetachPassage(); ceRenderPaper(); ceRenderBar();
      ceFocusTyping();
      return;
    }
    const pt = hit('[data-ce-pt]');
    if (pt){ ev.preventDefault(); cePointsToggle(pt.getAttribute('data-ce-pt')); return; }
    const act = hit('[data-ce-act]');
    if (!act) return;
    ev.preventDefault();
    switch (act.getAttribute('data-ce-act')){
      /* THE WAY OUT ASKS FIRST. It is the last thing on the strip and the
         one control here whose whole job is stopping, so it is the door a
         reader most often reaches for with a draft still in the box. */
      case 'close': ceLeaveGuard(() => rlCloseClauseEditor()); break;
      /* ‹ REDLINES: the same way out, landing on the row it came from */
      case 'row-back': ceRowBack(); break;
      case 'pts-draft': cePointsDraft(); break;
      case 'pts-off': cePointsOff(); break;
      case 'undo': ceUndo(); break;
      case 'discard': ceDiscard(); break;
      case 'prep-out': cePrepOut(); break;
      /* ---- HAND THE CLAUSE TO WHOEVER ASKED FOR IT (idea 12, 4 Oct 2026) ----
         IT ASKS FIRST, because it is the one act here that gives something
         away: the clause goes to a colleague and this reader can no longer
         type in it. What it does NOT do is throw work away — the draft in the
         box is untouched and nothing is filed — and the dialog says so, which
         is what makes a yes an informed one.
         js/clauselock.js owns both the reading and the act; this presses. */
      case 'handover': {
        /* js/clauselock.js asks (with a picker where more than one colleague
           is waiting) and hands over; the paper's own sign presses the same
           function, so the two doors cannot come to differ. */
        if (!_ceC || !_ceClauseId || !window.clauseLockHandOverAsk) break;
        clauseLockHandOverAsk(_ceC, _ceClauseId, () => ceRenderAll());
        break;
      }
      /* ONE PRESS FILES. The act keeps its name — every check and both
         browser files reach this button by it — and what changed is where it
         goes. `reason-back`, `reason-skip` and `reason-file` are STALE. */
      case 'save': ceSaveAndOn(); break;
      case 'walk-prev': ceWalkPress(-1); break;
      case 'walk-next': ceWalkPress(1); break;
      /* THE WALK'S FOOT (work order Part 8) */
      case 'rk-save': Promise.resolve(ceRiskSave()).catch(err => globalThis.hatiQuiet?.('views/clauseeditor:ceWirePage (8)', err)); break;
      case 'rk-prev': if (window.riskWalkPress && _ceC) riskWalkPress(_ceC, 'prev'); break;
      case 'rk-skip': if (window.riskWalkPress && _ceC) riskWalkPress(_ceC, 'skip'); break;
      case 'ladder-apply': {
        if (_ceLadderReply && _ceLadderReply.text){
          ceApply(_ceLadderReply.text, _cet('ce_step_copilot'));
          if (_ceLadderReply.note) _ceHeldNote = _ceLadderReply.note;
        }
        break; }
      case 'ladder-note': {
        if (_ceLadderReply && _ceLadderReply.note){ _ceHeldNote = _ceLadderReply.note; ceSay(_cet('ce_lc_kept'), 'ok'); }
        break; }
      case 'theirs-reject': {
        if (!ceMayAnswer()) break;
        const rid = act.getAttribute('data-id'); const on = rid ? ceOnTable().find(x => String(x.id) === String(rid)) : null;
        if (on) ceRejectTheirs(on);
        break; }
      case 'ladder-accept': {
        /* THE CARD'S OWN ACCEPT, pressed on the page behind: one door. */
        if (!ceMayAnswer()) break;
        const aid = act.getAttribute('data-id');
        const btn = aid ? document.querySelector(`.redline-page [data-nego-accept="${CSS.escape(aid)}"]`) : null;
        ceLeaveGuard(() => { rlCloseClauseEditor(); if (btn) btn.click(); });
        break; }
      case 'ask': {
        const box = _ceQ('#ce-ask');
        if (box && box.value.trim()){ const q = box.value; box.value = ''; box.style.height = ''; box.style.overflowY = ''; ceAskHere(q); }
        break;
      }
      /* THE PASSAGE'S OWN CARD IN THE RAIL CARRIES BOTH: the way to let it go,
         and the one verb that strikes it out. */
      /* THE ✕ LETS GO AND TURNS TO THE WHOLE CONTRACT (fix 5), on every card
         that carries one — the clause, the words or the question. */
      case 'scope-off': ceDetachPassage(); break;
      case 'scope-clause': ceSetWhole(false); break;
      case 'scope-contract': ceSetWhole(true); break;
      case 'scope-cut': ceCutPassage(); break;
      case 'full-close': ceFullClose(); break;
      default: break;
    }
  });

  page.addEventListener('change', ev => {
    const sel = ev.target && ev.target.closest ? ev.target.closest('#ce-pick-sel') : null;
    if (!sel) return;
    cePickGo(sel.value);
    /* the dropdown keeps showing where the page IS until the move happens
       (a refused leave changes nothing) */
    ceRenderPick();
  });
  const which = page.querySelector('#ce-crumb');
  if (which) which.addEventListener('change', ev => {
    const sel = ev.target && ev.target.closest ? ev.target.closest('#ce-sel') : null;
    if (!sel) return;
    ceGoClause(sel.value);
  });

  const ask = page.querySelector('#ce-ask');
  if (ask){
    ask.addEventListener('input', () => ceAskFit(ask));
    ask.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' && !ev.shiftKey){
        ev.preventDefault();
        if (ask.value.trim()){ const q = ask.value; ask.value = ''; ask.style.height = ''; ask.style.overflowY = ''; ceAskHere(q); }
      }
    });
  }
  /* A hand edit is an Apply like any other, taken when the box loses focus —
     so the redline, the counts, the draft line and the file button all follow
     typing exactly as they follow a suggestion. */
  /* The typing box is rebuilt by every paint, so the handler is delegated on
     the page rather than bound to an element a repaint throws away. Capture,
     because blur does not bubble. */
  page.addEventListener('blur', ev => {
    const t = ev.target;
    if (!t || !t.closest || !t.closest('#ce-clausebody, #ce-clausehead')) return;
    /* NOT WHILE THE PAPER IS BEING WRITTEN OVER. A repaint blurs the box it is
       replacing, and pulling from a box that is halfway gone renders again on
       top of a half-written DOM — see the fence in ceRenderPaper. */
    if (_ceRendering) return;
    cePullText(); ceRenderFoot();
  }, true);

  /* ---- THE TWO STEP BUTTONS FOLLOW THE TYPING ----
     Cheap on purpose: two disabled flags, no repaint. Without it Undo stays
     greyed out until the box loses focus, which is a dead button at exactly
     the moment somebody reaches for it. */
  page.addEventListener('input', ev => {
    const t = ev.target;
    if (!t || !t.closest || !t.closest('#ce-clausebody, #ce-clausehead')) return;
    /* THE SAVE SYMBOL SHOWS ONCE SOMETHING IS TYPED (28 Sep 2026): filing,
       discarding or leaving takes the mark off. */
    page.classList.add('ce-typed');
    /* AND THE FOOT'S SAVE AND DISCARD WAKE AS THE WORDS GO IN — patched in
       place, so the button under a reader's finger keeps its identity. */
    ceRenderFoot();
    ceSpellMark(true);
    /* SAY THE CHANGE: typing in the clause makes Jambo's change yours — the faint marks and its buttons give way */
    if (_ceSay && _ceSay.state === 'offer'){ _ceSay.state = 'mine'; ceSayGhost(false); ceRenderLane(); }
    /* ---- AND TYPING CLOSES THE STRIP, HAVING DONE NOTHING ----
       (29 Aug 2026.) With the strip live during typing, a reader who highlights
       a sentence and then simply carries on writing has answered the question
       themselves — the passage the strip was holding is the passage they have
       just typed over. Leaving it open would leave a box offering to replace
       wording that is no longer there, and ceReplacePassage would then refuse
       in words for a reason the reader never caused.
       Guarded on there BEING one, so an ordinary keystroke costs nothing. */
    if (_ceSel) ceDetachPassage();
    ceSyncBarSteps();
    /* THE MARKS FOLLOW THE TYPING, a beat behind, the caret put back where it was. */
    ceMarksSchedule();
  });

  /* ---- A HEADING IS ONE LINE ----
     The box is contenteditable, so Enter would put a paragraph break inside a
     citation string — and the document model writes the heading with
     textContent, so that break would be silently flattened on the way to the
     record and the box would stop showing what is stored. Enter finishes the
     name instead, which is what it does in every field this reader has used.
     Escape puts the name back to what it was before this sitting's typing. */
  page.addEventListener('keydown', ev => {
    const t = ev.target;
    if (!t || !t.closest || !t.closest('#ce-clausehead')) return;
    if (ev.key === 'Enter'){ ev.preventDefault(); t.blur(); return; }
    if (ev.key === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); t.innerHTML = window.rlHeadNumHtml ? rlHeadNumHtml(_cee(_ceHead)) : _cee(_ceHead); t.blur(); return; }
    /* THE NUMBER IS NEVER TAKEN BY ONE KEY (review of #1007, 25 Nov 2026): it stands locked in its grey column, so the
       browser would delete it whole on a Backspace at the start of the name, and that would be filed as a new heading;
       the caret stays where it is instead, as it does before a struck run */
    if (ev.key === 'Backspace'){
      const box = t.closest('#ce-clausehead'), num = box && box.querySelector('.rl-hnum'), sel = window.getSelection && window.getSelection();
      if (num && sel && sel.rangeCount && sel.isCollapsed){
        try { const r = document.createRange(); r.setStart(box, 0); r.setEnd(sel.anchorNode, sel.anchorOffset);
          const f = r.cloneContents(); f.querySelectorAll('.rl-hnum').forEach(x => x.remove());
          if (!String(f.textContent || '').trim()) ev.preventDefault(); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceWirePage (9)', _);}
      }
    }
  });
  /* ---- A STRUCK RUN IS STEPPED OVER, NEVER DELETED (14 Sep 2026) ----
     The browser would take a non-editable element whole on the Backspace
     before it; the record would put it straight back. The caret steps across
     it instead, which is what Word does and what the reader expects. */
  page.addEventListener('keydown', ev => {
    if (ev.key !== 'Backspace' && ev.key !== 'Delete') return;
    const t = ev.target;
    if (!t || !t.closest || !t.closest('#ce-clausebody')) return;
    if (ceAtomSkip(ev.key === 'Backspace' ? -1 : 1)) ev.preventDefault();
  });
  /* ---- NOTHING IS TYPED INTO A STRUCK RUN (the wall behind the step) ----
     A caret that has come to rest inside one — a click, an arrow — steps out
     to the run's end and the keystroke lands there; a deletion aimed inside
     one is refused. The run is the record's; the reader's own words go beside
     it. */
  page.addEventListener('beforeinput', ev => {
    const t = ev.target;
    if (!t || !t.closest || !t.closest('#ce-clausebody')) return;
    ceAtomWall(_ceQ('#ce-clausebody'), ev);
  });

  /* ---- ONE SENTENCE AT A TIME, AND IT NO LONGER WAITS ITS TURN ----
     (owner-reported 29 Aug 2026: "I am still clicking the pencil sign various
     times and I do not know for what reason ... highlight a sentence and a strip
     bar appears (which was there before but you seem to have deleted it)".)

     THIS HANDLER OPENED `if (ceIsTyping()) return;` AND THAT LINE WAS THE WHOLE
     REPORT. Typing and the highlight could not be live at once, so the pencil
     was one switch pointing at one of two jobs and NO NUMBER OF PRESSES REACHED
     BOTH. A drag means BOTH now: the browser's own selection stands and every
     tool on the writing bar still acts on it, AND the passage goes to the rail.

     THE RAIL WAITS RATHER THAN TAKING OVER, which is the promise that makes one
     gesture safe for two jobs and is the whole of what the 31 Aug ruling
     changed. It never takes the caret — nothing here focuses anything, so the
     reader carries on typing where they were, which is the fault the strip was
     reported for. The next keystroke in the clause lets the passage go, having
     done nothing (the input handler above). */
  page.addEventListener('mouseup', ev => {
    /* ---- THE DRAG HAS TO END IN THE WORDING (31 Aug 2026) ----
       This used to exclude CONTROLS and take everything else, because the strip
       was the only other thing on the page that acted on a held passage. The
       rail is now a card the reader reads, edits an ask beside, and presses —
       and a press ANYWHERE in it that is not a control (the quoted passage, the
       card's own body, a stray drag over its text) came back here a frame later
       with no selection in the clause and tore the card down under the hand
       that was using it. MEASURED as the ask box losing its passage the moment
       the reader clicked into it.

       So it asks the DOCUMENT rather than the page: a gesture that did not end
       inside the wording is not a gesture about the wording. A drag that starts
       in the clause and ends past its edge still lands, because ceSelection
       reads the SELECTION rather than the pointer — what this refuses is a
       press that never touched the paper at all. */
    const t = ev.target;
    if (!t || !t.closest || !t.closest('#ce-doc')) return;
    /* A menu pick a moment ago: this mouse-up ends THAT press, not a drag
       (see ceOfferPassage). Without it the deferred read below tears down the
       passage the verb just attached. */
    if (Date.now() - _ceMenuPickAt < CE_MENU_PICK_MS) return;
    setTimeout(() => {
      const read = ceSelectionRead();
      if (read.sel){ ceOfferPassage(read.sel); return; }
      /* ---- THE EDITOR'S PAPER OFFERS ON EVERY CLAUSE, NOT ONLY THE ONE IN
         THE BOX (Young, 11 Sep 2026, late: "when i highlight several
         sentences without click the pencil first, i do not get the drop down
         options") ---- A drag on this canvas outside the typing box is read
         exactly as the negotiation page reads its paper (rlPaperOfferFromRange,
         through window): one clause offers the three verbs and the two Copilot
         verbs MOVE this page to that clause with the words in hand (ceGoClause,
         which asks before a draft is thrown away); wider than one clause, Ask
         goes to the panel and Comment to the drawer. */
      if (!read.why && ceOfferOnPaper()) return;
      ceDetachPassage();
      /* ---- AND A REFUSAL SAYS WHY (31 Aug 2026) ----
         This branch used to do nothing at all, so a passage the product had
         decided against looked exactly like a page that had stopped working —
         and there was no way for the reader to tell which. ceSay is the page's
         one refusal line, which the writing bar, Apply and Discard already
         speak through. A plain click answers no reason and stays silent. */
      if (read.why) ceSay(_cet(read.why));
    }, 0);
  });
}
function ceOfferOnPaper(){
  /* THEIR PAGE HAS NO ASK AND NO COPILOT EDIT, so a highlight on the paper
     offers nothing here; their notes are on the negotiation page, one press
     back. A highlight inside the box is simply a selection to type over. */
  if (ceNoAi()) return false;
  if (typeof window.rlPaperOfferFromRange !== 'function' || typeof window.negoReadPassage !== 'function') return false;
  const s = (typeof window.getSelection === 'function') ? window.getSelection() : null;
  const doc = _ceQ('#ce-doc');
  if (!s || s.isCollapsed || !s.rangeCount || !doc) return false;
  const r = s.getRangeAt(0);
  const pane = doc.querySelector('.nego-doc') || doc;
  const box = _ceQ('#ce-clausebody');
  if (!pane.contains(r.commonAncestorContainer)) return false;
  if (box && box.contains(r.commonAncestorContainer)) return false;
  let rect = null;
  try{ rect = r.getBoundingClientRect(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceOfferOnPaper', _); rect = null; }
  const passage = negoReadPassage(r, pane);
  /* ONE FLOOR, AND IT IS EMPTINESS — see ceSelectionRead. */
  if (!passage || !String(passage.text || '').trim().length) return false;
  ceDetachPassage();
  return !!rlPaperOfferFromRange({ c: _ceC, opts: { by: _ceOpts && _ceOpts.by }, side: ceSide(),
    passage, text: passage.text, rect,
    openEditor: (id, o) => {
      /* THE PAPER'S OWN OFFER IS THE SECOND PICK DOOR (12 Sep 2026, the owner:
         "if i simply highlight without clicking on the pencil first, it
         flashes and disappears"): same mousedown pick, same mouse-up on the
         paper a moment later, same tear-down — see ceOfferPassage. */
      ceStampPick();
      if (String(id) === String(_ceClauseId)) return ceAttachWords(o && o.passage, o && o.passageMode);
      ceGoClause(id, o);
      return true;
    } });
}
/* ---- EDIT WITH THIS (owner's "Yes", 11 Sep 2026, evening) ----
   A question can become an edit without re-highlighting: the same words are
   re-attached under the 'edit' verb (found again in the box, since the rail
   may have let them go), the chips and the scope turn into the editing shape,
   and wording the model volunteered with its answer becomes a card with Apply
   — recorded as proposed only now, because only now is it offered. */
function ceEditWith(t){
  if (!clauseEditorOpen() || !t || !t.passage) return false;
  if (ceUnderDeletion()){ ceSay(_cet('ce_under_deletion')); return false; }
  const want = String(t.passage.text || '');
  if (_ceSel && _ceSel.text === want){
    _ceSel.mode = 'edit'; ceRenderScope(); ceRenderChips();
  } else if (!ceAttachWords(want, 'edit')){
    ceSay(_cet('ce_inline_moved')); return false;
  }
  if (t.held){
    let trace = null;
    try{
      if (window.aiTraceNote){
        trace = aiTraceNote(_ceC, { feature: 'redline', kind: 'wording',
          clauseId: _ceClauseId, clauseLabel: ceClauseLabel(ceClause()), what: t.held, rested: '' });
        if (window.aiTraceSave) aiTraceSave(_ceC);
      }
    }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceEditWith (1)', _); trace = null; }
    _ceThread.push({ who: 'ai', ai: true, text: '', cards: [{ name: _cet('ce_suggestion_passage'),
      chip: _cet('ce_chip_copilot'), chipTone: 'wait', line: '', rests: '',
      text: t.held, passage: _ceSel, mode: 'edit', trace }] });
  }
  ceRenderLane();
  const box = _ceQ('#ce-ask');
  if (box){ try{ box.focus(); }catch(_){ globalThis.hatiQuiet?.('views/clauseeditor:ceEditWith (2)', _);} }
  return true;
}
function ceCardAt(key){
  const parts = String(key || '').split(':');
  if (parts[0] === 'rk') return (_ceTab === 'risks' && _ceRiskCard && parts[1] === '0') ? _ceRiskCard : null;
  const turn = _ceThread[Number(parts[0])];
  return (turn && turn.cards) ? turn.cards[Number(parts[1])] || null : null;
}

/* ---- ESCAPE CLOSES ONE LAYER: THE SIDE PANEL FIRST (13 Nov 2026, the editor's audit) ----
   Save opens the Notes panel over this page (the note is offered at filing), and the shell closes that panel on
   Escape. This page's own Escape answered the same key press: the panel shut AND the reader was taken out of the
   editor (or asked "Leave this clause?") for a key meant for the panel. So whether the panel stood open is read
   BEFORE either listener runs (the capture phase), which holds whichever of the two was registered first. */
let _cePanelUp = false;
if (typeof document !== 'undefined' && !document._ceWired){
  document._ceWired = true;
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') _cePanelUp = !!document.querySelector('#context-panel.open');
  }, true);
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape' || !clauseEditorOpen()) return;
    if (_cePanelUp){ _cePanelUp = false; return; }
    /* A dialog over this page owns Escape first, exactly as the clause panel
       and the round queue defer. TWO KINDS OF LAYER, and the second was missing
       until 3 Sep 2026: openModal draws INTO #modal-root, and confirmDialog,
       promptDialog and the note window each append an overlay of their own and
       mark it data-top-overlay — which is the product's ONE reading of "a layer
       above me owns this key" and is what openModal's own Escape asks.

       IT HAD TO GO IN WITH THE GUARD BELOW, or the guard would fight itself:
       this listener is registered at module load and a confirm's is registered
       when it opens, so THIS one runs first — Escape over the leave dialog
       would have raised a second leave dialog on top of the one being answered.
       The note dialog defers to a confirm it raises for exactly this reason. */
    const mr = document.getElementById('modal-root');
    if (mr && mr.innerHTML.trim()) return;
    if (document.querySelector('[data-top-overlay]')) return;
    if (ceFullClose()) return;
    if (_ceSel){ ceDetachPassage(); return; }
    /* ONE TRAIL (owner, 19 Oct 2026): from a Redlines row Esc is ‹ Redlines,
       one step up, landing on the row it came from */
    if (ceTrailOn()){ ceRowBack(); return; }
    ceLeaveGuard(() => rlCloseClauseEditor());
  });
  /* A window dragged below the width where two columns stop making sense: the
     stylesheet stacks them, and this says so once rather than leaving a reader
     to wonder why the page changed shape. */
  window.addEventListener('resize', () => {
    if (!clauseEditorOpen()) return;
    const page = document.getElementById('clause-editor');
    if (page) page.classList.toggle('is-narrow', !clauseEditorFits());
  });
}

/* ============================================================================
   THE EDITOR AS A TAB (owner, 24 Nov 2026: "build it", the drawing "Editor as a Tab")
   ----------------------------------------------------------------------------
   The same editor, the same funnel (negoEditClause through ceSaveChecked), worn as the Dossier's fifth tab: the side
   panel carries the Dossier's own tabs with Editor lit (another tab leaves through ceLeaveGuard, then opens that tab);
   under them the clause picker ‹ name ▾ k of n ›, "Redlining <clause>", Jambo's points for it (ceOfferPoints), File ·
   next › with its reason when grey and Undo the change, and the foot "Keep scrolling to edit <next>" · Next ›. The
   writing bar sits just above the clause being edited, tagged "Editing <clause>"; a thin line marks the clause. No
   note is asked on filing. Our seat, the new look, a wide window only; their seat keeps its page. */
function ceTabOn(){
  if (typeof window === 'undefined' || typeof window.newLookOn !== 'function' || !window.newLookOn()) return false;
  /* THE TAB FOLLOWS THE MARK IT IS DRAWN UNDER: every rule that dresses the tabbed editor is scoped under html.lg-new
     (newLookApply, the mark's one writer); a page without the mark never gets the tab's placing and tag without its look */
  if (typeof document === 'undefined' || !document.documentElement || !document.documentElement.classList.contains('lg-new')) return false;
  if (ceSide() === 'counterparty' || window.PORTAL_MODE === true) return false;
  return !(typeof window.innerWidth === 'number' && window.innerWidth < 1024);
}
function ceTabbed(){
  if (typeof document === 'undefined') return false;
  const pg = document.getElementById('clause-editor');
  return !!(pg && pg.classList && pg.classList.contains('is-tabbed'));
}
function ceTabList(){
  if (!_ceC || typeof window.negoClauseList !== 'function') return [];
  try { return negoClauseList(_ceC).filter(x => x && x.clauseId); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTabList', _); return []; }
}
function ceTabAt(){ const L = ceTabList(); return { L, i: L.findIndex(x => String(x.clauseId) === String(_ceClauseId)) }; }
function ceTabNextId(){ const { L, i } = ceTabAt(); return i >= 0 && i < L.length - 1 ? String(L[i + 1].clauseId) : ''; }
function ceTabName(cl){ let n = ''; try { n = ceClauseLabel(cl) || ''; } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTabName', _); n = ''; } return n || String((cl && (cl.headingText || cl.title)) || '').trim(); }
/* the Clauses tab's own points on a clause: those whose quoted words sit in it (stkLivePoints, read only) */
function ceTabPointsOf(clauseId){
  if (!_ceC || typeof window.stkLivePoints !== 'function') return [];
  const cl = ceTabList().find(x => String(x.clauseId) === String(clauseId)); if (!cl) return [];
  const norm = x => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const text = norm(window.richToText ? richToText(cl.bodyHtml || cl.text || '') : (cl.text || ''));
  let L = []; try { L = window.stkLivePoints(_ceC) || []; } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTabPointsOf', _); L = []; }
  return L.filter(p => p && !p.blank && !p.missing && !p.done && p.quote && text.includes(norm(p.quote).slice(0, 80)))
    .map(p => ({ t: String(p.stake || p.title || ''), q: String(p.quote || ''), s: p.status === 'need' ? 'need' : 'look' }));
}
function ceTabGo(clauseId){
  if (!clauseId || !clauseEditorOpen()) return;
  ceGoClause(clauseId, { tab: 'chat', risk: undefined, newClause: undefined, changeId: undefined });
  const pts = ceTabPointsOf(clauseId);
  setTimeout(() => { try { if (pts.length && clauseEditorOpen() && String(_ceClauseId) === String(clauseId) && window.ceOfferPoints) ceOfferPoints(pts); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTabGo', _);} }, 60);
}
function ceTabStep(dir){
  const { L, i } = ceTabAt(); const j = i + dir;
  if (i < 0 || j < 0 || j >= L.length) return false;
  ceTabGo(String(L[j].clauseId)); return true;
}
/* THE DOSSIER'S EDITOR TAB, PRESSED: the one door onto the editor (openRedlineWorkbench → its landing), on the clause the
   Clauses tab found something in with its points, else on the paper's first clause */
function ceTabOpenFor(c, land){
  if (!c || typeof window.openRedlineWorkbench !== 'function') return;
  if (!land){ let L = []; try { L = typeof window.negoClauseList === 'function' ? window.negoClauseList(c) : []; } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTabOpenFor', _); L = []; }
    const cl = L.find(x => x && x.clauseId); if (cl) land = { clauseId: cl.clauseId }; }
  window.openRedlineWorkbench(c.id, { from: 'editor', land });
}
function ceTabPaint(){
  if (!ceTabbed() || !_ceC) return;
  const pg = document.getElementById('clause-editor'); if (!pg) return;
  const rail = pg.querySelector('.ce-rail'); if (!rail) return;
  const { L, i } = ceTabAt(); const cl = i >= 0 ? L[i] : ceClause(); const name = ceTabName(cl);
  const nx = i >= 0 && i < L.length - 1 ? L[i + 1] : null;
  const them = String(_ceC.counterparty || '').trim();
  let top = rail.querySelector('#ce-tabtop');
  if (!top){ top = document.createElement('div'); top.id = 'ce-tabtop'; top.className = 'ce-tabtop'; rail.insertBefore(top, rail.firstChild); }
  const tabs = typeof window.pdEdTabsHtml === 'function' ? window.pdEdTabsHtml(_ceC) : '';
  /* THE EDITOR TAB, AS DRAWN (owner, 24 Nov 2026: "When I press on editor the panel is not consistent compared to when you
     move between dossier, clauses and redlines … the content of the tab as well is very very poor" — the drawing built):
     the SAME tab row as the Dossier's, its strip in the middle and the fold arrow at the end (data-ce-dfold); the Clauses
     tab's own row (‹ Clauses · ‹ k of n › · All n clauses ▾); the clause as one line — its number, its name, the list's
     badge — and one grey line under it. The sections (To fix · Your ladder · Your change) and the foot follow. */
  /* THE EDITOR'S PANEL, THE LEGORA + STRIPE WAY (owner, 24 Nov 2026: "Build it and merge it", as drawn; "less is more…
     do not add unnecessary wordings"): § and the clause's name, ONE badge (Not filed yet while a change waits); what they
     asked, in their words with the change marked, Accept · Reject beside it; Before you answer (only lines that say
     something); the answer the page holds; at the foot only Save counter · Undo — no links line, no grey words */
  const svNow = rail.querySelector('#ce-railfoot [data-ce-act="save"]'), liveNow = !!(svNow && !svNow.disabled);
  const lab = String(name || ''), nm = /^\s*\(?(\d+(?:\.\d+)*|[A-Z]|[ivxlcdm]+)[.)]?\s+(.*)$/i.exec(lab);
  const num = nm ? nm[1] : '', title = nm ? nm[2] : lab;
  let pts = []; try { pts = cl ? ceTabPointsOf(cl.clauseId) : []; } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTabPaint (1)', _); pts = []; }
  const st = pts.some(p => p.s === 'need') ? 'need' : pts.length ? 'look' : '';
  const badge = st ? `<span class="ce-tbadge k-${st}"><i aria-hidden="true"></i>${_cee(_cet(st === 'need' ? 'bd_st_need' : 'bd_st_look'))}</span>` : '';
  const html = `<div class="ce-drow"><div class="ce-dtabs" role="tablist">${tabs}</div><button type="button" class="ce-dfold" data-ce-dfold title="${_ceea(_cet('int_collapse_panel'))}" aria-label="${_ceea(_cet('int_collapse_panel'))}">\u203a</button></div>
    <div class="ce-tnav"><button type="button" class="ce-tback" data-ce-dtab="doc">\u2039 ${_cee(_cet('pd_tab_clauses'))}</button><button type="button" class="ce-tar" data-ce-tstep="-1" aria-label="${_ceea(_cet('ce_walk_prev'))}"${i > 0 ? '' : ' disabled'}>\u2039</button><span class="ce-tk">${_cee(_cet('ce_tab_k_of_n', { k: i + 1, n: L.length }))}</span><button type="button" class="ce-tar" data-ce-tstep="1" aria-label="${_ceea(_cet('ce_walk_next'))}"${nx ? '' : ' disabled'}>\u203a</button><span class="sp"></span><button type="button" class="ce-tall" data-ce-tlist aria-haspopup="listbox">${_cee(_cetn('ce_tab_all', L.length, { n: L.length }))} \u25be</button></div>
    <div class="ce-tlist" id="ce-tlist" role="listbox" hidden>${L.map((x, k) => `<button type="button" role="option" data-ce-tgo="${_ceea(x.clauseId)}"${k === i ? ' aria-selected="true" class="on"' : ''}>${_cee(ceTabName(x))}</button>`).join('')}</div>
    <div class="ce-thd is-ls">${num ? `<p class="ce-teb">\u00a7 ${_cee(num)}</p>` : ''}<h3 class="ce-th">${_cee(title)}</h3>${liveNow ? `<span class="ce-tbadge k-unfiled">${_cee(_cet('ce_tab_unfiled'))}</span>` : badge}</div>`;
  if (top.getAttribute('data-k') !== html){ top.setAttribute('data-k', html); top.innerHTML = html; }
  /* WHAT THEY ASKED: their open change on this clause, the standing words marked against theirs; Accept · Reject are
     the Redlines row's own buttons (ladder-accept, theirs-reject → ceRejectTheirs); countering is typing on the paper */
  let ask = rail.querySelector('#ce-tasked');
  if (!ask){ ask = document.createElement('section'); ask.id = 'ce-tasked'; ask.className = 'ce-sec ce-tasked'; top.insertAdjacentElement('afterend', ask); }
  let theirs = null; try { theirs = ceOnTable().find(x => x && x.authorSide === 'counterparty' && x.status === 'pending') || null; } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTabPaint (2)', _); theirs = null; }
  const ah = theirs ? `<div class="ce-sh"><span>${_cee(them ? _cet('ce_tab_asked', { who: them }) : _cet('ce_tab_asked_x'))}</span></div>
    <div class="ce-tquote">${ceRedlineHtml(theirs.oldText != null ? theirs.oldText : _ceBase, theirs.newText != null ? theirs.newText : ceWords(theirs.text))}</div>
    ${ceMayAnswer() ? `<div class="ce-tchips"><button type="button" class="ce-tchip" data-ce-act="ladder-accept" data-id="${_ceea(theirs.id)}">${_cee(_cet('ng_accept'))}</button><button type="button" class="ce-tchip" data-ce-act="theirs-reject" data-id="${_ceea(theirs.id)}">${_cee(_cet('ng_reject'))}</button></div>` : ''}`
    /* YOUR ANSWER: once a counter is typed, the paper's words marked against what they asked */
    + (liveNow ? (() => { let now = null; try { now = ceBoxNow(); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTabPaint (3)', _); now = null; } const words = ceWords(now ? now.text : _ceText);
      return `<div class="ce-tansb"><div class="ce-sh ce-tans-h"><span>${_cee(_cet('ce_tab_answer'))}</span></div><div class="ce-tquote is-ours">${ceRedlineHtml(theirs.newText != null ? theirs.newText : ceWords(theirs.text), words)}</div></div>`; })() : '') : '';
  if (ask.getAttribute('data-k') !== ah){ ask.setAttribute('data-k', ah); ask.innerHTML = ah; }
  ask.hidden = !ah;
  let foot = rail.querySelector('#ce-tabfoot');
  if (!foot){ foot = document.createElement('div'); foot.id = 'ce-tabfoot'; foot.className = 'ce-tabfoot'; const feet = rail.querySelector('#ce-feet'); rail.insertBefore(foot, feet ? feet.nextSibling : null); }
  /* SAVE IN THE BOTTOM ROW (owner's pick, 24 Nov 2026: "remove the 'nothing changed yet' and move the save button lower" —
     "In the bottom row"): the row's one button IS the File button while there is something to file (its own words, "File
     as a change · next ›"; the press is the File button's, so filing then moves on, ceSaveAndOn); with nothing to file it
     is Next ›, the plain step. The File button over it is not drawn in the tab, and "Nothing changed yet" is gone */
  const sv = rail.querySelector('#ce-railfoot [data-ce-act="save"]'), live = !!(sv && !sv.disabled);
  const btn = live ? `<button type="button" class="ce-tnext is-save" data-ce-tsave title="${_ceea(sv.getAttribute('title') || '')}">${_cee(sv.textContent.trim())}</button><button type="button" class="ce-tundo2" data-ce-act="undo">${_cee(_cet('ce_sug_undo'))}</button>`
    : nx ? `<button type="button" class="ce-tnext" data-ce-tstep="1">${_cee(_cet('ce_tab_next'))}</button>` : '';
  /* the foot as drawn: "Next: <clause>" and its one button, then the links line the other tabs carry (notes · their view ·
     history), each an existing door */
  const links = `<nav class="ce-tlinks">${['notes', 'theirs', 'history'].map(k => `<button type="button" data-ce-tlink="${k}">${_cee(_cet(k === 'notes' ? 'ca_next_rl_notes' : k === 'theirs' ? 'ca_next_rl_theirs' : 'ca_w_history'))}</button>`).join('')}</nav>`;
  void links;
  const fh = btn ? `<div class="ce-tfrow is-ls">${btn}</div>` : '';
  if (foot.getAttribute('data-k') !== fh){ foot.setAttribute('data-k', fh); foot.innerHTML = fh; }
  /* YOUR CHANGE (as drawn): what waits to be filed on this clause, and Undo beside it; nothing typed says how to start */
  let chg = rail.querySelector('#ce-tchg');
  if (!chg){ chg = document.createElement('section'); chg.id = 'ce-tchg'; chg.className = 'ce-sec ce-tchg'; const lane = rail.querySelector('#ce-lane'); rail.insertBefore(chg, lane ? lane.nextSibling : null); }
  const ch = `<div class="ce-sh"><span>${_cee(_cet('ce_tab_change_h'))}</span><span>${live ? 1 : 0}</span></div><p class="ce-trow">${live ? `${_cee(_cet('ce_tab_change_wait'))} <button type="button" class="ce-tundo" data-ce-act="undo">${_cee(_cet('ce_tab_undo'))}</button>` : _cee(_cet('ce_tab_change_none'))}</p>`;
  if (chg.getAttribute('data-k') !== ch){ chg.setAttribute('data-k', ch); chg.innerHTML = ch; }
  chg.hidden = true;
  /* NO TAG ON THE WRITING BAR (owner, 24 Nov 2026: "delete the highlighted item" — the black "Editing <clause>" pill): the
     panel's heading and the bar over the page already name the clause; the bar keeps only its tools */
  const row = pg.querySelector('.ce-barrow'), oldTag = row && row.querySelector('.ce-ttag'); if (oldTag) oldTag.remove();
  /* THE TABS DO NOT CHANGE SHAPE (owner, 24 Nov 2026: "they change shape when you get to editor"): the editor's side is
     the Dossier panel's own width, so the tab row stands where it stood, the same size */
  try { ceTabSplitWire(); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTabPaint (4)', _);}
  ceTabBarPlace();
}
/* THE WRITING BAR IS ONE WHITE BAR ACROSS THE TOP OF THE PAGE (owner, 25 Nov 2026: "build this bar to just be a white
   bar across the top of the page like it used to be" … "make the content sit at the center of the bar"): it runs from the
   page's left edge to the side panel, its tools in ONE line in its middle, and it stands still while the paper scrolls
   under it (it lives in .ce-left, outside #ce-doc's scroll). It never wraps: where the tools need more room than the bar
   has, the last of them fold into More (ceTabBarFold). */
/* THE EDITOR TAB'S DIVIDER IS THE DOSSIER'S OWN (owner, 26 Nov 2026: "you have poorly fixed the slider in the editor page. It
   is not the same approach for the other pages … Simply copy what has been done in the dossier tab plus the top bar always
   has to be tied to the panel"): the same grip (splitHtml), the same wiring (splitWire) and the SAME handle (IG_SPLIT: its
   width store, its floors, its slide over the page past the mark) — only where it measures and what it moves are the
   editor's: the side's width (--ce-tab-rail), how far it lies over the page (--ce-tab-over), and the writing bar, which is
   placed again on every move so it always ends at the panel's edge. The editor's own divider stands down on the tab. */
function ceTabSplit(){
  const D = (typeof window !== 'undefined' && window.IG_SPLIT) || null; if (!D) return null;
  const grid = () => document.querySelector('#clause-editor .ce-grid');
  return Object.assign({}, D, {
    folded: () => false,
    restMin: Math.max(Number(D.restMin) || 0, CE_LEFT_MIN),
    avail: () => { const g = grid(); return g ? g.clientWidth : 0; },
    edge: () => { const g = grid(); return g ? g.getBoundingClientRect().right : 0; },
    apply: (w, over) => { const pg = document.getElementById('clause-editor'); if (!pg) return;
      const rail = pg.querySelector('.ce-rail');
      pg.style.setProperty('--ce-tab-rail', Math.round(w) + 'px');
      if (over) pg.style.setProperty('--ce-tab-over', Math.round(over) + 'px'); else pg.style.removeProperty('--ce-tab-over');
      if (rail){ rail.style.marginLeft = over ? (-Math.round(over)) + 'px' : ''; rail.classList.toggle('is-split-over', !!over); }
      ceFitSplit(); ceTabBarPlace(); },
    place: (rez, w) => { rez.style.left = ''; rez.style.right = (w - 14) + 'px'; },
    dragging: () => {},
    /* the Dossier's panel takes the same width, so going back moves nothing */
    settle: () => { try { if (typeof window.igFitSplit === 'function') window.igFitSplit(); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:settle', _);} },
    resize: () => { try { ceTabSplitWire(); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:resize', _);} }
  });
}
let _ceTabSplit = null;
function ceTabSplitWire(){
  if (!ceTabbed() || typeof window.splitWire !== 'function' || typeof window.splitHtml !== 'function') return;
  const grid = document.querySelector('#clause-editor .ce-grid'); if (!grid) return;
  if (!_ceTabSplit) _ceTabSplit = ceTabSplit(); if (!_ceTabSplit) return;
  let rez = grid.querySelector(':scope > #ce-tab-resizer');
  if (!rez){ const box = document.createElement('div'); box.innerHTML = window.splitHtml({ id: 'ce-tab-resizer', min: _ceTabSplit.min });
    rez = box.firstElementChild; grid.appendChild(rez); }
  window.splitWire(rez, _ceTabSplit);
}
function ceTabBarPlace(){
  if (!ceTabbed()) return;
  const pg = document.getElementById('clause-editor'); if (!pg) return;
  const head = pg.querySelector('.ce-head'), doc = pg.querySelector('#ce-doc');
  const left = pg.querySelector('.ce-left');
  if (!head || !doc || !left) return;
  /* the bar ends where the side panel starts: past the mark the side lies over the page (--ce-tab-over), and the bar stops at it */
  const over = parseInt(pg.style.getPropertyValue('--ce-tab-over'), 10) || 0;
  const w = Math.round((left.clientWidth || left.getBoundingClientRect().width || 0) - over);
  if (w > 0 && head.style.width !== w + 'px') head.style.width = w + 'px';
  if (head.style.transform) head.style.transform = '';
  ceTabBarFold(pg);
  if (!doc.dataset.ceTabBound){ doc.dataset.ceTabBound = '1';
    window.addEventListener('resize', () => { try { ceTabBarPlace(); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:ceTabBarPlace', _);} }); }
}
/* MORE, NEVER A SECOND LINE: the tools are put back in their order, then, while the row is wider than the bar, the last
   tool moves into More's list (a separator at the fold goes with it). The presses inside More are the bar's own — the
   list sits inside #ce-bar, so the bar's one listener answers them. */
const CE_MORE_CARET = '<svg width="9" height="9" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>';
function ceTabBarFold(pg){
  const bar = pg.querySelector('#ce-bar'), row = pg.querySelector('.ce-barrow');
  if (!bar || !row) return;
  let more = bar.querySelector(':scope > .ce-more');
  if (more){ const pop = more.querySelector('.ce-more-pop');
    if (pop) while (pop.firstChild) bar.insertBefore(pop.firstChild, more);
    more.remove(); }
  const room = () => { const cs = getComputedStyle(row);
    return row.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0); };
  const fits = () => bar.scrollWidth <= room() + 0.5;
  if (!row.clientWidth || fits()) return;
  more = document.createElement('span'); more.className = 'ce-more';
  const tip = _ceea(_cet('ce_bar_more_tip'));
  more.innerHTML = `<button type="button" class="rb-btn ce-more-btn" data-ce-more="1" aria-expanded="false" title="${tip}" aria-label="${tip}" tabindex="-1">${_cee(_cet('ce_bar_more'))}<span class="rb-car">${CE_MORE_CARET}</span></button><div class="ce-more-pop" hidden></div>`;
  bar.appendChild(more);
  const pop = more.querySelector('.ce-more-pop');
  let guard = 60;
  while (!fits() && guard-- > 0){
    const last = more.previousElementSibling; if (!last) break;
    pop.insertBefore(last, pop.firstChild);
    const lead = more.previousElementSibling;
    if (lead && lead.classList.contains('rb-sep')) pop.insertBefore(lead, pop.firstChild);
  }
  while (pop.firstElementChild && pop.firstElementChild.classList.contains('rb-sep')) bar.insertBefore(pop.firstElementChild, more);
  if (!pop.firstChild) more.remove();
}
/* More opens and shuts: press it again, Esc or a press outside the list closes it */
function ceTabMoreToggle(btn, open){
  const more = btn && btn.closest ? btn.closest('.ce-more') : null; if (!more) return;
  const pop = more.querySelector('.ce-more-pop'); if (!pop) return;
  const on = open == null ? pop.hidden : !!open;
  pop.hidden = !on; btn.setAttribute('aria-expanded', on ? 'true' : 'false');
  if (on && !document.documentElement.dataset.ceMoreBound){ document.documentElement.dataset.ceMoreBound = '1';
    const shut = () => document.querySelectorAll('#clause-editor .ce-more-pop:not([hidden])').forEach(p => { p.hidden = true;
      const b = p.parentNode && p.parentNode.querySelector('[data-ce-more]'); if (b) b.setAttribute('aria-expanded', 'false'); });
    document.addEventListener('mousedown', ev => { if (!(ev.target && ev.target.closest && ev.target.closest('.ce-more'))) shut(); }, true);
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape') shut(); }); }
}
let _ceTabWheelAt = 0;
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !document._ceTabWired){ document._ceTabWired = true;
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#clause-editor.is-tabbed')) return;
    /* THE FOLD ARROW, as on the other tabs: the editor is left (asking first over an unfiled edit) and the panel folds */
    if (t.closest('[data-ce-dfold]')){ e.preventDefault();
      ceLeaveGuard(() => { rlCloseClauseEditor(); try { if (typeof window.pdEdTabLeave === 'function') window.pdEdTabLeave('copilot'); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:load (1)', _);}
        setTimeout(() => { const f = document.getElementById('igd-collapse'); if (f) f.click(); }, 160); }); return; }
    /* THE LINKS LINE (notes · their view · history) and Your ladder's Open ›: each the Redlines tab's own door */
    const tl = t.closest('[data-ce-tlink]');
    if (tl){ e.preventDefault(); const k = tl.getAttribute('data-ce-tlink'), c = _ceC;
      if (k === 'notes'){ if (typeof window.openPanel === 'function') window.openPanel('notes'); return; }
      const face = k === 'history' ? 'copilot' : 'red', run = k === 'theirs' ? 'rl_theirs' : k === 'ladder' ? 'rl_ladder' : 'history';
      ceLeaveGuard(() => { rlCloseClauseEditor(); try { if (typeof window.pdEdTabLeave === 'function') window.pdEdTabLeave(face); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:load (2)', _);}
        let n = 0; const go = () => {
          if (run === 'history'){ if (typeof window.caGo === 'function') window.caGo({ kind: 'go', place: 'history', cid: c.id }); return; }
          const b = document.querySelector(run === 'rl_ladder' ? '#ig-dock [data-rl-ladder]' : '[data-ig-red="theirs"]');
          if (b && !b.disabled){ b.click(); return; }
          if (++n < 20) setTimeout(go, 100); };
        setTimeout(go, 200); }); return; }
    const sb = t.closest('[data-ce-tsave]'); if (sb){ e.preventDefault(); const f = document.querySelector('#clause-editor #ce-railfoot [data-ce-act="save"]'); if (f && !f.disabled) f.click(); return; }
    const st = t.closest('[data-ce-tstep]'); if (st){ e.preventDefault(); ceTabStep(Number(st.getAttribute('data-ce-tstep')) || 1); return; }
    const ls = t.closest('[data-ce-tlist]');
    if (ls){ e.preventDefault(); const l = document.getElementById('ce-tlist'); if (l) l.hidden = !l.hidden; return; }
    const go = t.closest('[data-ce-tgo]'); if (go){ e.preventDefault(); const l = document.getElementById('ce-tlist'); if (l) l.hidden = true; ceTabGo(go.getAttribute('data-ce-tgo')); return; }
    const dt = t.closest('[data-ce-dtab]');
    if (dt){
      e.preventDefault(); const k = dt.getAttribute('data-ce-dtab'); if (k === 'ed') return;
      /* LAND ON IT: opened from a Redlines row (its own ‹ Redlines stands down while tabbed), the Redlines tab is that
         way back — the row's own (ceRowBack: the leave question, then the same row, landed on) */
      if (k === 'red' && ceRowMode() && !ceFromClauses()){ ceRowBack(); return; }
      /* ANOTHER TAB LEAVES THE EDITOR, asking first over an unfiled edit (ceLeaveGuard), then opens that tab */
      ceLeaveGuard(() => { rlCloseClauseEditor(); try { if (typeof window.pdEdTabLeave === 'function') window.pdEdTabLeave(k); } catch (_){ globalThis.hatiQuiet?.('views/clauseeditor:load (3)', _);} });
      return;
    }
    const l = document.getElementById('ce-tlist'); if (l && !l.hidden && !t.closest('#ce-tlist')) l.hidden = true;
  });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const l = document.getElementById('ce-tlist'); if (l && !l.hidden){ l.hidden = true; e.stopPropagation(); } }, true);
  /* KEEP SCROLLING TO EDIT THE NEXT: one wheel gesture over the panel's head or foot steps one clause */
  document.addEventListener('wheel', e => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t || !t.closest('#clause-editor.is-tabbed :is(#ce-tabtop, #ce-tabfoot, #ce-feet)')) return;
    if (t.closest('#ce-tlist')) return;
    const now = Date.now(); if (now - _ceTabWheelAt < 700 || Math.abs(e.deltaY) < 8) return;
    _ceTabWheelAt = now; ceTabStep(e.deltaY > 0 ? 1 : -1);
  }, { passive: true });
}

Object.assign(window, { ceSayRun, ceSayHunks, ceSayHtml, ceSayPress, ceSayArrive, CE_SAY_ROWS, ceWholeIsChange, ceWholeMayChange, ceWholeFind, ceWholeRow, ceWholeNowOf, ceWholeBuild, ceWholeChange, ceWholeHtml, ceWholePress, ceTabOpenFor, ceTabOn, ceTabbed, ceTabNextId, ceTabPointsOf, ceTabGo, ceTabStep, ceTabPaint, ceTabBarPlace,
  ceApplyZoom, ceLeaveGuard, ceOfferAsk, ceOfferCarried, ceStacksOn, ceTypingRefusal, ceMarkedHtml, ceTwinHtml, ceTwinPaint,
  clauseEditorOpen, clauseEditorClauseId, clauseEditorContract, clauseEditorDirty, ceCanFile, clauseEditorCss,
  clauseEditorLeaveAsk,
  clauseEditorHtml, clauseEditorRefusal, clauseEditorFits,
  rlOpenClauseEditor, rlCloseClauseEditor, ceAttachLoose, ceSetWhole,
  ceApply, ceUndo, ceDiscard, ceFile, ceAsk, ceBoxWords, ceRenderLane, ceRiskSave, ceRisksOn, ceFullClose,
  CE_NEW_ID, ceIsNew, ceNewPlace, ceSetNewPlace, ceScanItems, ceScanGroups, ceStdItem, ceStdWording, ceStdChips, ceStdPress, ceStdApply, CE_CHIPS_MAX,
  ceBoxDirty,
  ceHeldPassage, ceSelection, ceSelectionRead, ceAttachPassage, ceDetachPassage, ceOfferPassage, ceAttachWords, ceRenderScope, ceRenderChips,
  ceReplacePassage, ceCutPassage, ceRestoreScroll,
  ceClauseDeviations, cePlaybookLine,
  ceCostLine, ceWordCount, ceLines,
  ceRedlineHtml, ceCounts, ceReadList, ceRenderAll, ceRenderPaper,
  ceEditableReading, ceGoClause,
  ceFitSplit, ceWireSplit, ceTabSplit, ceTabSplitWire, ceStacked, ceSplit, ceSplitLeft, CE_LEFT_MIN, CE_RIGHT_MIN, CE_FMIN, CE_FMAX, CE_SPLIT_KEY,
  ceLadderCardHtml, ceLadderLaneHtml, ceLadderRow,
  ceOfferPoints, cePointsPaint, ceRowMode, ceTrailOn, ceTrailRisk, ceRowTheirs, ceRowTitle, ceRowSub, ceRowHeadPaint, ceRowIsCounter, ceRowContextLine, ceRowPaperDress, ceRowCardsHtml, ceRowStdCard, ceRowAsks, ceRowBack, ceRowGo,
  ceMarksPaint, ceMarksClear, ceMarksOps, ceMarksMount, ceLiveTextNodes, ceCaretSave, ceCaretRestore, ceAtomSkip, ceAtomAt, ceDraftNow, CE_MARK_ATTR, CE_MARKS_MS, CE_PAINT_SEL,
  ceMarksPlanOf, ceMarksPaintBox, ceAtomWall, ceAtomSkipIn, ceInlineSeed, ceBoxHtml,
});
