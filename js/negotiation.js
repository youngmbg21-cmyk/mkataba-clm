// HaTi — native in-app negotiation: the canonical change model.
// Globals are window-attached like every module (see components.js).
//
// THE PIVOT THIS MODULE EXISTS FOR
//
// Tracking a negotiation used to work cleanly only while the other side worked
// inside HaTi, and it fell apart the moment Word was involved. The split is
// gone: however a contract arrives — a built-in template, a customer's own
// template, or an uploaded .docx — once it is extracted into HaTi, every
// further round happens natively here. Word matters exactly once, to get a
// file's wording IN. It is never again the medium for tracking a change.
//
// WHAT A CHANGE IS, AND WHY IT IS NOT A ROUND
//
// js/versioning.js already models a proposal as a ROUND: one whole-document
// text pair (baseText → proposedText) whose divergences diffBlocks() segments
// into positional ids (b0, b1…). That is the right unit for "review what came
// back", and it stays. It is the wrong unit for a negotiation you can point at:
// b0 in round 3 is a different passage from b0 in round 2, so nothing about a
// block is quotable, addressable or hashable across rounds.
//
// A CHANGE is one CLAUSE's worth of divergence with a stable identity, anchored
// on a durable clause id that lives in the document itself (js/clausemodel.js).
//
// WHAT CHANGED IN THIS MODULE, AND WHY
//
// Four defects, each recorded in BUGLOG with its before-evidence:
//
//   1. Clause identity was fake. Clauses were found by flattening the rich
//      document to text and re-inferring headings with an all-caps heuristic;
//      the prototype's own six-clause contract came back as FOURTEEN nameless
//      fragments with line-index ids. Identity now comes from the DOM and is
//      ASSIGNED, not derived — see js/clausemodel.js.
//   2. Redlines were re-diffed at render time, so the same change could render
//      differently on different days. The ops are computed once, STORED on the
//      record, and rendered from storage — see js/redline.js.
//   3. The hash covered a change but nothing chained one change to the next.
//      Every hash issuance now carries prevChangeHash and verifyChangeChain()
//      recomputes the whole history from stored content.
//   4. Accepting a change round-tripped the document through plain text
//      (negoResolvedText → richFromTextEdit), which is the mechanism behind the
//      B-004 formatting-loss bug. Acceptance now edits the rich DOM by clause
//      id. There is no lossy step left to guard against.
//
// TWO RULES OUTRANK EVERY FEATURE HERE
//
//   1. Silence rejects. A change nobody decided is NOT in the document. The
//      opposite default — a clause quietly entering an agreement because
//      nobody looked at it — is unrecoverable once signed. So the working
//      document is BUILT from the accepted set rather than mutated in place,
//      and rejecting everything reproduces the baseline exactly. That is now
//      asserted at the canonicalRich level, not merely on a text projection.
//
//   2. Nobody rules on their own ask. Enforced in the model, not in the UI, so
//      no new caller can route around it.

/* ---------- clause reading ----------
   The negotiation reads clauses from js/clausemodel.js and nowhere else. There
   is deliberately no second segmentation in this file: the old one existed
   because the model could not read the document it was given, and having two
   answers to "what is a clause" is how a change comes to be filed against a
   passage nobody is looking at. */
const negoClauseLabel = cl => (window.clauseLabel ? clauseLabel(cl) : '');
/* A clause name on its way to a SCREEN, written in the product's one format —
   clausemodel's reading, reached through window so a stage without that module
   prints the raw name rather than throwing. It is asked of STAMPED labels,
   which were written by whatever `clauseLabel` said on the day they were filed:
   the record keeps the name it was given and the screen reads in one voice. */
const negoClauseName = s => (window.clauseNameShown
  ? clauseNameShown(String(s == null ? '' : s)) : String(s == null ? '' : s));

/* The rich body a negotiation runs on. A contract that is already rich is used
   as it stands; a plain-text one is lifted to the same shape so that every
   intake path converges here — which is what makes the three paths produce one
   normalised document rather than three that merely look alike. */
function negoBodyOf(c){
  if (window.isRich && isRich(c.format) && c.redlineText) return c.redlineText;
  const text = (window.docPlainText ? docPlainText(c) : '') || '';
  return text.trim() ? negoRichFromLines(text) : '';
}
/* The clauses of the round's baseline — what this round's proposals are
   measured against. */
function negoClauseList(c){
  negoInit(c);
  return window.clauseSegment ? clauseSegment(c.negotiation.baselineBody || '') : [];
}
/* ---------- THE FRONT MATTER IS A REGION, NOT A CLAUSE ----------
   (owner-ruled 28 Aug 2026: "editable, recorded as a document change".)
   The title, the kicker above it and the recital under it are the agreement's
   own words and are argued over on real paper, so they are addressable by the
   change model under one reserved id — see CLAUSE_FRONT_ID in js/clausemodel.js
   for why that id can never collide with a document's own.

   IT IS NOT IN negoClauseList AND MUST NOT BE. Every count, the round queue,
   the numbering and the clause index read that list, and a reader must never be
   asked to decide "clause 0". Only the region's own pencil reaches it. */
const negoFrontId = () => (typeof window !== 'undefined' && window.CLAUSE_FRONT_ID) || 'front';
const negoIsFrontId = id => String(id || '') === negoFrontId();
function negoFrontClause(c){
  negoInit(c);
  if (!window.clauseFrontClause) return null;
  try{ return clauseFrontClause(c.negotiation.baselineBody || ''); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoFrontClause', _); return null; }
}
const negoClauseById = (c, id) => {
  if (negoIsFrontId(id)) return negoFrontClause(c);
  if (id && window.clauseSegmentFind){ negoInit(c); return clauseSegmentFind(c.negotiation.baselineBody || '', id); }
  return negoClauseList(c).find(cl => cl.clauseId === id) || null;
};

/* ---------- THE CLAUSE AS THE PERSON TYPING IS SHOWN IT ----------
   negoClauseList above is the ROUND BASELINE, and it is the right reading for
   anything asking "what did this round start from". It is the WRONG reading
   for the moment somebody edits a clause that has already had a change adopted
   on it, and that mismatch was a reported fault (Young, 15 Aug 2026, MK-311).

   A clause with an adopted change does not read like the baseline any more.
   The document on screen shows the adopted wording, the editor is seeded from
   the document, so a second edit typed into it is an edit of THAT text — and
   measuring it against the baseline anyway produced a diff that re-expressed
   the adopted change as though the author had just made it. Two things fell
   out of that, both visible:

     · The card struck through words nobody had touched — the reported
       screenshot shows exactly this on the new ask's preview.
     · Two accepted changes on one clause could not be told apart from two
       RIVAL proposals for the same words, so negoResolve's guard refused the
       second, in words, on an ordinary act. That refusal is what was reported.

   So a change is measured against what its author was shown. WHERE NOTHING IS
   ADOPTED THE TWO READINGS ARE THE SAME TEXT — which is every clause on every
   contract in its first round, and is why no stored change moves, no
   fingerprint changes and no migration is needed. The cost is paid only on the
   clause that has actually moved under the author's feet.

   The baseline reading is NOT replaced. negoClauseList still answers for the
   round, and negoBuildBody still replays from it. */
function negoClauseNowById(c, clauseId){
  negoInit(c);
  const base = negoClauseById(c, clauseId);
  if (!window.clauseSegment) return base;
  /* Asked before the work is done, not after. Rebuilding the resolved document
     for every edit on every clause would be a full replay to hand back the
     baseline it started from — and this runs on every keystroke-ending save. */
  const moved = (c.changes || []).some(x => x && x.clauseId === clauseId
    && x.status === 'accepted' && x.changeType === 'modify');
  if (!moved) return base;
  let now = null;
  try {
    const resolved = negoResolvedBody(c);
    now = negoIsFrontId(clauseId)
      ? (window.clauseFrontClause ? clauseFrontClause(resolved) : null)
      : (clauseSegment(resolved).find(cl => cl.clauseId === clauseId) || null);
  }
  catch (_){ globalThis.hatiQuiet?.('negotiation:negoClauseNowById', _); now = null; }
  return now || base;
}
/* WHAT A CHANGE WAS MEASURED AGAINST, and whether two were measured against the
   same thing. `oldText` has always carried this; until negoClauseNowById above
   it was the round baseline for every change on a clause and therefore said
   nothing. It now separates the two states negoResolve has to tell apart:

     · SAME measured-from text  → the two are RIVALS. Both replay from one
       starting point, so accepting both would let the second silently discard
       the first. This is the state the accept guard exists for.
     · DIFFERENT               → the later one was written on top of the
       earlier, so accepting both is sequential composition — how negotiation
       works — and negoBuildBody's replacement in seq order already produces
       exactly the right wording, because the later body contains the earlier.

   Legacy changes, filed before this existed, all carry the baseline and so all
   compare EQUAL — which keeps the guard exactly as strict as it was for every
   contract already on the table. Nothing is loosened retrospectively. */
const negoMeasuredFrom = ch => String((ch && ch.oldText) == null ? '' : ch.oldText);
const negoMeasuredAlike = (a, b) => negoMeasuredFrom(a) === negoMeasuredFrom(b);

/* ---------- DID THIS CHANGE MOVE THE WORDS? ----------
   Three kinds of ask now file all-keep ops: a formatting-only edit, a heading
   rename, and the two together. A renderer that drew any of them from the ops
   would redraw the clause as its TEXT PROJECTION — flattening the lists,
   emphasis and sub-paragraphs of a clause whose wording nobody touched — so
   both document renderers ask this before they reach for the ops.

   Named once and published, because the two canvases have to agree about it:
   this rulebook's own rule is that the DRAWING may differ between surfaces and
   the READING never may. */
const negoWordsMoved = ch => !!(ch && Array.isArray(ch.ops)
  && ch.ops.some(o => o && o.op !== 'keep'));

/* ---------- WHAT HEADING A CHANGE PROPOSES (owner-asked 28 Aug 2026) ----------
   A clause's heading is part of the document — a contract is cited by those
   strings — so proposing “Charges” where it says “Payment Terms” is a tracked
   change like any other. It rides on the change record's `headingText`, the
   field insertClause has always carried, and NULL means the ask says nothing
   about the heading at all.

   ONE READING, so the paper, the room, the card and the panel cannot come to
   disagree about whether a heading moved. It answers null where the proposed
   heading is the one the clause already carries, which is what makes typing
   the original back a real revision rather than a stale rename left behind. */
function negoHeadingAsk(cl, ch){
  if (!ch || ch.changeType !== 'modify') return null;
  const to = String(ch.headingText == null ? '' : ch.headingText).trim();
  if (!to) return null;
  const from = String((cl && cl.headingText) || '').trim();
  return to === from ? null : { from, to };
}
/* The heading the clause stands with — what a rename is measured against, and
   the same reading the wording itself is measured against (negoClauseNowById:
   baseline plus whatever is adopted on it). */
function negoStandingHeading(c, clauseId){
  const cl = negoClauseNowById(c, clauseId);
  return String((cl && cl.headingText) || '').trim();
}

/* ---------- IS THIS CONTRACT EXECUTED ----------
   One predicate, named, because the answer decides three different things and
   was written out longhand at each of them. An executed record takes no new
   decisions, however it came to be executed — so the test is not `status ===
   'Signed'`. A contract carrying a seal (`hash`) or an execution stamp
   (`execution.at`) is executed whatever its status field says, and reducing
   this to the status alone is exactly the narrowing the signed door in
   negoResolve was written to prevent. */
function negoExecuted(c){
  return !!(c && (c.status === 'Signed' || c.hash || (c.execution && c.execution.at)));
}
/* ---------- WHEN WAS THIS SIGNED — ONE READING (J-5.1) ----------
   IT LIVES HERE, BESIDE negoExecuted, AND THAT IS DELIBERATE. That predicate
   asks the sibling question — HAS this been signed — off the same two stores,
   and this file is on every stage the change model is on. Written in core.js
   it would be a name half the product reaches through `window` on a stage that
   does not carry it, and every caller would fall back to the broken arithmetic
   this repair exists to remove: the rlPaperFootHtml class, in its quietest
   costume. Callers outside this module read it through `window` and fall back
   to NULL, never to a guess.
   `c.signedAt` used to be written by signDocument as fmtDT(at)+' EAT' — the
   words a reader saw, in the reader's own LANGUAGE. That is fine while
   something only ever prints it and fatal the moment anything does arithmetic
   with it, and six things did: the Contracts-signed chart (which returned 0
   for every month), a project's start date, an amendment family's effective
   date, duplicate detection, the server's own copy of the same reading, and —
   worst — the evidence pack, whose exported seal time depended on who pressed
   the button. Measured: slice(0,10) of it is "12 Aug 202", read as a date that
   is the year 202, and in Swedish it is "12 aug. 20".

   THE DAY IS ASKED IN THE SIGNER'S OWN CLOCK, not in UTC. A signing at 01:00
   EAT is 22:00 UTC the previous day, and answering with the UTC day would put
   a contract in the wrong month — the fault the calendar's own `calToday()`
   records. The offset is RECORDED at signing (execution.tzOffsetMin) rather
   than reverse-engineered afterwards.

   FOUR SOURCES, IN THIS ORDER, and every one of them is a fact somebody wrote
   down rather than a guess:
     1  a plain day somebody recorded — paper filing's signedOn, a migration
        manifest's date. It IS the day the parties signed and outranks the day
        the file reached us.
     2  the execution stamp, moved into the signer's own clock.
     3  a display string written before this was a date. Its own words carry
        the local day, which is why this reads the WORDS rather than parsing.
     4  the first `Signed` entry in the audit trail (and `_signedAt`, the
        server's transport field for a light list row).
   Returns an ISO day or null. NEVER a guess: a record that says nothing about
   when it was signed answers null, and every caller draws an em-dash. */
const SIGNED_MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const SIGNED_MONTHS_SV = ['jan','feb','mar','apr','maj','jun','jul','aug','sep','okt','nov','dec'];
const _sdPlainDay = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s==null?'':s).trim())
  ? String(s).trim().slice(0,10) : null;
/* An ISO instant plus an offset in minutes, as the day it was in that clock. */
function _sdDayAt(iso, offMin){
  const t = Date.parse(String(iso==null?'':iso));
  if(!Number.isFinite(t)) return null;
  const off = Number(offMin);
  return new Date(t + (Number.isFinite(off)?off:0)*60000).toISOString().slice(0,10);
}
/* "12 Aug 2026, 10:00 EAT" / "12 aug. 2026 10:00 EAT" — the local wall clock,
   which is exactly the day we want, so it is read rather than parsed. */
function _sdLegacyDay(s){
  const m = /^(\d{1,2})\s+([^\s.,]{3,})\.?\s+(\d{4})/.exec(String(s==null?'':s).trim());
  if(!m) return null;
  const k = m[2].slice(0,3).toLowerCase();
  const i = SIGNED_MONTHS.indexOf(k) >= 0 ? SIGNED_MONTHS.indexOf(k) : SIGNED_MONTHS_SV.indexOf(k);
  if(i < 0) return null;
  const d = Number(m[1]);
  if(!(d >= 1 && d <= 31)) return null;
  return `${m[3]}-${String(i+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
}
function contractSignedAt(c){
  if(!c) return null;
  const ex = c.execution || null;
  const plain = _sdPlainDay(ex && ex.signedOn) || _sdPlainDay(c.signedAt);
  if(plain) return plain;
  const stamped = _sdDayAt(ex && ex.at, ex && ex.tzOffsetMin);
  if(stamped) return stamped;
  const legacy = _sdLegacyDay(c.signedAt);
  if(legacy) return legacy;
  const trail = Array.isArray(c.audit) ? c.audit : [];
  const e = trail.find(a => a && a.action === 'Signed');
  return _sdDayAt(e && e.at, 0) || _sdDayAt(c._signedAt, 0) || _sdDayAt(c.signedAt, 0) || null;
}
Object.assign(window,{contractSignedAt,SIGNED_MONTHS,SIGNED_MONTHS_SV});

/* ---- AND THE WORDING FREEZES AT THE FIRST SIGNATURE (owner-ruled 14 Aug 2026) ----
   negoExecuted is true when the LAST signer has signed and the seal is taken.
   On a route with more than one signer there is a window between the first
   mark and that moment, and in it the wording could still be changed — so the
   first signer's name ended up on a document they had not seen. What they
   signed is what they were shown; a contract that moves underneath a signature
   is not the contract that was signed.

   ONE PREDICATE, TWO SIGNALS, matching signingLocked in js/approvals.js — which
   already reads both stores for the ROUTE, and for the same reason: a
   counterparty's mark reaches c.signatures only when the owner's browser
   applies it, while an internal signer's lands on the plan row. Reading one
   alone leaves the other half of the window open.

   This is the wording lock ONLY. Numbering, obligations, the audit trail and
   the signature-taking itself are unaffected — the point is that the words
   stop moving, not that the contract stops working. */
function negoAnySignature(c){
  if (!c) return false;
  if (Array.isArray(c.signatures) && c.signatures.length) return true;
  return (Array.isArray(c.signerPlan) ? c.signerPlan : []).some(s => s && s.signed);
}
/* ---- AND WHILE THE AGREED WORDS ARE OUT WITH THEM (26 Sep 2026) ----
   Redline here, sign there: once the agreed wording is handed over as a Word
   file, it is being signed where HaTi cannot see it, and the signed copy will
   be checked against exactly these words. The server refuses a save that
   moves them (HANDOVER_FROZEN); this is the same lock at the funnel, so every
   door onto the wording says so before the press. The way out is to reopen
   the negotiation, which lifts it. Read through window: js/outside.js is not
   on every stage this file is. */
const negoHandedOver = c => !!(typeof window !== 'undefined' && typeof window.handoverActive === 'function'
  && window.handoverActive(c));
const negoWordingFrozen = c => negoExecuted(c) || negoAnySignature(c) || negoHandedOver(c);
/* ---- MAY A NEGOTIATION BE OPENED OR STARTED ON THIS CONTRACT (Young ruled
   11 Sep 2026: "If a contract has been executed, the start negotiating button
   should be greyed out and therefore locked out from the negotiate page.") ----
   ONE READING, asked by every door at draw time and by the funnel that opens
   the page (openRedlineWorkbench). The wording already freezes at the first
   signature — negoWordingFrozen, asked at the filing funnel — so a negotiation
   on sealed paper could never file a change; what was missing was the door
   saying so before the press, instead of the page refusing every verb after
   it. The line drawn here is the funnel's own: executed, or any signature on
   either store, is shut (a half-signed contract is as shut as a sealed one),
   and an archived record is shut too. The REASON travels with the answer so
   every door prints the same sentence. Reads the record raw — never through
   negoChanges, which would create a negotiation on the way to saying no. */
function negoMayStart(c){
  if (!c) return { ok: false, why: 'none' };
  if (negoHandedOver(c) && !negoExecuted(c)) return { ok: false, why: 'handover' };
  if (negoWordingFrozen(c)) return { ok: false, why: 'sealed' };
  if (c.archived) return { ok: false, why: 'archived' };
  /* ---- A CONTRACT IN DISPUTE IS FROZEN, AND THE DOOR SAYS SO (26 Sep 2026,
     the overnight clean-up) ---- The server refuses a save that moves a held
     contract's wording or negotiation (the three refusals of upgrade 8), and
     since tonight it asks that on EVERY save rather than only on a half-signed
     one. So the door is shut here too, with the reason, rather than letting a
     reader file a change the save will then refuse. The hold's own reading,
     asked raw so a stage without js/core.js still answers. */
  if (c.hold && c.hold.at) return { ok: false, why: 'held' };
  /* ---- A NEW AGREEMENT IS READ FIRST (owner, 1 Dec 2026: "I should never get to negotiate … before the read is
     completed. Never skip a process") ---- js/triage.js's one reading, through window (loaded beside this file); every
     door that asks this greys with the reason, and openRedlineWorkbench refuses it once for all of them */
  if (typeof window !== 'undefined' && typeof window.contractReadOwed === 'function' && window.contractReadOwed(c)) return { ok: false, why: 'unread' };
  return { ok: true, why: '' };
}
/* The one sentence a shut door prints, by reason — the hover, the aria-label
   and the toast all read it, so they cannot drift. */
function negoMayStartLine(c){
  const r = negoMayStart(c);
  if (r.ok) return '';
  const t = (typeof i18t === 'function') ? i18t : k => k;
  return r.why === 'archived' ? t('ng_start_archived')
    : r.why === 'held' ? t('ng_start_held')
    : r.why === 'unread' ? t('ng_start_unread')
    : r.why === 'handover' ? t('ng_start_handover') : t('ng_start_sealed');
}

/* ---------- THE NUMBERING OF AN EXECUTED CONTRACT IS FINAL ----------
   The same predicate under the name that says WHY it is being asked, because
   this is a different rule from the wording lock even though today they turn on
   the same fact.

   Sealed WORDING must not change because the seal binds it. Sealed NUMBERING
   must not change for a reason the seal knows nothing about: once a contract is
   executed its clause numbers are cited — by every amendment that varies it, by
   correspondence between the parties, and by anyone who ends up arguing about
   it in front of a judge. "Clause 9" in an amendment signed next year means the
   ninth clause of the document as executed, permanently. Tidying 1..8, 10..24
   into 1..23 on a signed agreement silently repoints every one of those
   citations, and does it invisibly, because the wording underneath is right.

   The renumbering action now exists (negoRenumberApply, N2) and asks this
   first — the gate was built and tested before its first caller, deliberately,
   so the caller could not be written without meeting it. Anything else that
   ever rewrites a clause number must ask it too. */
const negoNumberingLocked = c => negoExecuted(c);

/* ---------- HAS THE LIVE DOCUMENT WALKED AWAY FROM THE SEALED ONE ----------
   verifySeal (js/core.js) answers "is the frozen copy intact, and does it still
   hash to the seal". It has never asked the other question: does the wording
   this workspace SHOWS still match the wording that was signed. Those came
   apart the moment an edit could be filed after execution (MK-248) —
   negoCommitBody rewrote the live body while execution.html kept what was
   signed, and because the seal is computed over the frozen copy, verifySeal
   went on reporting the record valid. Nothing anywhere said the two disagreed,
   which makes this the quietest way the product could be wrong.

   REPORTED, NEVER REPAIRED. The obvious "fix" — copy the sealed wording back
   over the live body, or re-seal the live body — is the one thing this must
   never do. Both directions destroy evidence: the first throws away whatever
   was written after signature without anybody reading it, and the second
   quietly certifies wording the parties never signed. A divergence is a fact
   about the record; a human decides what it means.

   COMPARED AS TEXT, not as markup. The frozen copy is html and the live body
   may be text or rich, so a byte comparison would report every executed
   contract as diverged and the warning would mean nothing within a week.
   Reducing both to their words answers the question actually being asked: does
   it still SAY the same thing. Whitespace is normalised for the same reason — a
   reflow is not an edit. */
function negoExecutedText(s){
  const raw = String(s == null ? '' : s);
  const txt = (/<[a-z][\s\S]*>/i.test(raw) && window.richToText) ? richToText(raw) : raw;
  return txt.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}
function executedDivergence(c){
  if (!negoExecuted(c)) return null;
  /* An uploaded contract's evidence is the file itself, hashed at intake. There
     is no sealed HTML rendering to disagree with. */
  if (c && c.upload && (c.upload.fileHash || c.upload.fileId)) return null;
  const sealed = c && c.execution && c.execution.html;
  if (!sealed) return null;                      // nothing frozen to compare against
  const live = (c && (c.redlineText || c.body)) || '';
  if (!live) return null;
  const a = negoExecutedText(sealed), b = negoExecutedText(live);
  if (!a || !b || a === b) return null;
  return { diverged: true, sealedChars: a.length, liveChars: b.length,
    detail: 'The wording shown here is not the wording that was sealed at execution. '
      + 'Nothing has been changed either way — the sealed copy remains the evidence of record. '
      + 'Have someone compare the two before relying on this document.' };
}

/* ---------- GAPS THIS CONTRACT'S OWN DELETIONS LEFT ----------
   Accepting a deletion removes the clause and closes nothing up: a contract
   numbered 1..24 that loses clause 9 reads 1..8, 10..24 (clauseRemove, and the
   rule at the heading renderer that a number the file does not carry is never
   printed). That is the right behaviour and it stays. What was missing is that
   nothing SAID so, and a reader meeting 8 followed by 10 has no way to tell a
   deliberate deletion from a broken document.

   ATTRIBUTED, NEVER SCANNED. The gap is reported only where an accepted
   deleteClause accounts for it. A document that arrived numbered 1, 4, 5, 6, 9,
   12 — the prototype's own contract, and every uploaded extract shaped like it
   — raises nothing here, because we did not make those gaps and have no
   standing to call them faults. This is the whole reason clauseNumberGap
   answers about one number rather than scanning the run.

   IT TIMES ITSELF. An accepted deletion is struck through in the working pane
   and stays in the document until the round closes; only then does
   negoResolvedBody remove it and the baseline move. So `present` is true for
   the whole of that window and nothing is reported — the notice appears when
   the gap does, not when the decision is taken.

   Read from negoAllChanges rather than c.changes: closing the round is what
   creates the gap AND what archives the change that caused it, so the live set
   is empty of exactly the records this needs. */
function negoNumberingGaps(c){
  if (!c) return [];
  negoInit(c);
  const nums = negoClauseList(c).map(cl => cl.num).filter(Boolean);
  const parse = window.clauseParseHeading;
  const gapOf = window.clauseNumberGap;
  if (!parse || !gapOf) return [];
  /* A RECORDED RENUMBERING ANSWERS THE GAPS BEFORE IT. Attribution cuts both
     ways: a gap is reported because an accepted deletion accounts for it, and
     it STOPS being reported because a recorded renumbering (N2) closed the
     run back up — "Clause 9 was deleted and the numbering was not closed up"
     over a run that now reads 1..5 would be the notice lying about the one
     thing it exists to say. Compared by time, off the renumbering's own X3
     audit entry: a deletion decided AFTER the last renumbering opened a gap
     that act never saw, and it still reports. A trailing deletion — the run
     simply ending earlier — keeps reporting too, until a renumbering
     addresses it: the run shows no hole, but the deletion is real news and
     nothing has yet answered it. */
  const lastRenumber = (c.audit || [])
    .filter(a => a && a.data && a.data.kind === 'renumber')
    .map(a => String(a.at || '')).sort().slice(-1)[0] || '';
  const out = [];
  const seen = new Set();
  for (const ch of negoAllChanges(c)){
    if (!ch || ch.changeType !== 'deleteClause' || ch.status !== 'accepted') continue;
    /* The number comes back out of the stored label rather than from a field of
       its own, so this reads correctly on every change ever filed — including
       the ones written before anybody was asking this question. */
    const num = String(parse(ch.clauseLabel || '').num || '');
    if (!num || seen.has(num)) continue;
    if (lastRenumber && String(ch.resolvedAt || '') <= lastRenumber) continue;
    const gap = gapOf(nums, num);
    if (gap.present) continue;
    seen.add(num);
    out.push({ num, label: String(ch.clauseLabel || ''), changeId: ch.id || null,
      before: gap.before, after: gap.after });
  }
  return out.sort((a, b) => String(a.num).localeCompare(String(b.num), undefined, { numeric: true }));
}
/* ---------- REFERENCES THIS CONTRACT'S OWN DELETIONS BROKE ----------
   The same doctrine as negoNumberingGaps above, and for the same reason:
   ATTRIBUTED, NEVER SCANNED.

   A dangling reference on its own is not news. The prototype's contract is an
   extract numbered 1, 4, 5, 6, 9, 12, and an extract cites the parent agreement
   it was cut from — "subject to Clause 2" is a perfectly good sentence in a
   document that has no clause 2 and never did. Reporting every unresolved
   reference lights that document up with faults nobody can fix, and does the
   same to every uploaded contract shaped like it.

   What IS news is a reference whose target was deleted HERE, by an accepted
   deletion this record can point at. Then the document really has changed
   underneath the sentence, and somebody has to decide what the sentence should
   now say.

   REPORTED ON THE CLAUSE THAT CONTAINS THE REFERENCE, not on the deleted one.
   The deleted clause is gone; the surviving clause is the one with a problem in
   it, and it is the one a person has to open and revise.

   Read from negoAllChanges for the reason negoNumberingGaps gives: closing the
   round archives the very change that created the gap.

   ADVISORY. This names a problem. It never edits wording to fix one — repairing
   a reference changes what the contract means, and that is a drafting decision
   with a human's name on it. */
function negoBrokenRefs(c){
  if (!c) return [];
  negoInit(c);
  const resolve = window.clauseResolveRefs;
  const parse = window.clauseParseHeading;
  const norm = window.clauseRefNorm;
  if (!resolve || !parse || !norm) return [];
  const clauses = negoClauseList(c);

  /* The numbers whose clause an accepted deletion took out of this document. */
  const deleted = new Map();
  for (const ch of negoAllChanges(c)){
    if (!ch || ch.changeType !== 'deleteClause' || ch.status !== 'accepted') continue;
    const num = norm(parse(ch.clauseLabel || '').num || '');
    if (num && !deleted.has(num)) deleted.set(num, ch);
  }
  if (!deleted.size) return [];

  const byId = new Map(clauses.map(cl => [cl.clauseId, cl]));
  const out = [];
  const seen = new Set();
  for (const r of resolve(clauses)){
    if (r.state !== 'dangling') continue;
    const ch = deleted.get(r.num);
    if (!ch) continue;                      // dangling, but nothing here deleted it
    const key = r.fromClauseId + '→' + r.num;
    if (seen.has(key)) continue;
    seen.add(key);
    const from = byId.get(r.fromClauseId) || null;
    out.push({
      fromClauseId: r.fromClauseId,
      fromNum: r.fromNum || '',
      fromLabel: from ? (window.clauseLabel ? clauseLabel(from) : (from.headingText || '')) : '',
      num: r.num,
      text: r.text,
      deletedLabel: String(ch.clauseLabel || ''),
      changeId: ch.id || null,
    });
  }
  return out;
}

/* Every reference in the document with its resolution state — the on-demand
   whole-document check (N1-T5), as against the attributed warning above.
   Presented NEUTRALLY by its caller: on an extract, references out to the
   parent agreement are normal and must not be dressed up as faults. */
function negoAllRefs(c){
  if (!c) return [];
  negoInit(c);
  if (!window.clauseResolveRefs) return [];
  const clauses = negoClauseList(c);
  const byId = new Map(clauses.map(cl => [cl.clauseId, cl]));
  return clauseResolveRefs(clauses).map(r => {
    const from = byId.get(r.fromClauseId) || null;
    return { ...r,
      fromLabel: from ? (window.clauseLabel ? clauseLabel(from) : (from.headingText || '')) : '' };
  });
}

/* ---------- RENUMBERING, AS A RECORDED ACT (N2) ----------
   The computation lives in js/clausemodel.js (clauseRenumberPlan) and is pure;
   these three are the contract-shaped door in front of it: whether the door is
   open, what would happen, and the one write.

   WHEN THE DOOR IS OPEN — and this is the decided change-model treatment the
   work order asked for (N2-T4). Renumbering applies DIRECTLY, but only over a
   QUIET TABLE: never on an executed contract, and never while any live change
   is on the table. The quiet-table rule is not caution for its own sake —
   every filed change carries oldText measured against the current baseline and
   renders its redline from it, so rewriting the document underneath pending
   asks would detach every one of them from the wording it cites. Between
   rounds the table is empty by construction (negoAdvanceRound archives the
   decided set), which is exactly when the gap notice appears — the gap only
   opens when the round closes — so the primary flow is never blocked. The
   alternative treatment (filing each heading rename as a tracked change once a
   round has been sent) was considered and rejected: the change model has no
   heading-rename change type, and N headings filed as N fingerprints
   contradicts the order's own "one audit entry summarising the whole act".
   The counterparty is not cut out by this: the renumbered wording becomes the
   baseline their next round opens on, the version list records the act, and
   their standing link shows the result — a renumbering they object to is a
   renumbering they redline like any other wording.

   THE APPLY RECOMPUTES ITS OWN PLAN rather than trusting the one the preview
   showed. Same quiet table, same clauses, same answer — and a plan object
   cannot go stale in a pocket between the preview being painted and the
   button being pressed. */
/* ---------- LIVE NUMBERING (N3) ----------
   A contract born from a template carries `numbering:'live'`, and for it a
   deletion "renumbers" with zero manual steps. THE DECIDED IMPLEMENTATION —
   recorded here because it deliberately differs from the order's sketch of
   numbers-as-render-time-presentation: live numbering is AUTOMATIC
   RENUMBERING AT ROUND BOUNDARIES, through the N2 engine.

   Why not compute numbers at render? T2's own rule decided it: "a number
   computed in two places will eventually disagree in two places". The stored
   document is already the one numbering authority every surface reads — the
   room, the workbench, the Doc page, print, PDF, docx, the portal, the
   Copilot's context strings all render the stored headings — so keeping the
   numbers IN the stored text and closing them up through the one engine that
   already knows how (format-preserving, reference-repointing, id-stable,
   audited) means no surface ever formats its own number, because no surface
   formats a number at all. It also makes X2's freeze rule true by
   construction: the sealed copy, the view-link snapshot and the history
   export carry literal numbers because the document always does, and no
   later change to numbering code can move what a seal covers (N3-T5).

   WHY THE ROUND BOUNDARY (N3-T7): the gap only exists once the round closes
   (the struck-through clause leaves the baseline then), the table is empty
   there by construction (N2's quiet-table rule), and a sent round stays the
   fixed snapshot the counterparty reviewed — numbering shifts BETWEEN
   rounds, never under one.

   UPLOADS CAN NEVER ACQUIRE THIS, even by a crafted flag: the predicate
   refuses them, because an uploaded contract's numbers are the paper's own
   facts. Absence of the flag = literal numbering; nothing retro-converts. */
function negoLiveNumbered(c){
  if (!c || c.numbering !== 'live') return false;
  if (window.isUpload && isUpload(c)) return false;
  if (c.upload || c.source === 'upload') return false;
  return true;
}

function negoRenumberBlocked(c){
  if (!c) return 'locked';
  if (negoNumberingLocked(c)) return 'locked';
  /* SIGNED WORDING IS NOT RENUMBERED EITHER (Deep Check R29-2): from the first signature, or while the agreed words are
     out with them, the numbers are part of the wording that is fixed — the server refuses the save
     (SIGNED_WORDING_FROZEN, HANDOVER_FROZEN), so a renumber here rewrote words nobody could keep. 'signed' (not
     'locked': nothing is executed yet, and restarting the signing lifts it). */
  if (negoWordingFrozen(c)) return 'signed';
  negoInit(c);
  if (negoChanges(c).some(x => x && x.status !== 'superseded')) return 'table';
  return null;
}
/* The computation refuses on an executed contract — not only the UI. A caller
   that never renders a button can still not compute its way past the lock. */
function negoRenumberPlan(c){
  if (!c || negoNumberingLocked(c) || negoWordingFrozen(c)) return null;
  if (!window.clauseRenumberPlan) return null;
  return clauseRenumberPlan(negoClauseList(c));
}
function negoRenumberApply(c, opts = {}){
  if (negoRenumberBlocked(c)) return null;
  const plan = negoRenumberPlan(c);
  if (!plan || !plan.changed) return null;
  const n = negoInit(c);
  let body = n.baselineBody;
  for (const h of plan.headings){
    const next = window.clauseReplaceHeading ? clauseReplaceHeading(body, h.clauseId, h.newHeading) : null;
    if (next != null) body = next;
  }
  for (const [id, bodyHtml] of Object.entries(plan.bodies || {})){
    const next = window.clauseReplaceBody ? clauseReplaceBody(body, id, bodyHtml) : null;
    if (next != null) body = next;
  }
  /* The baseline and the live document move together, through the same commit
     path every accepted change uses — two copies of the wording that could
     disagree about the numbering would be worse than the gap. */
  n.baselineBody = body;
  n.baselineText = window.richToText ? richToText(body) : '';
  negoCommitBody(c, body);
  const who = String(opts.by || (window.currentUser && window.currentUser()?.name) || 'System');
  const moved = plan.headings.map(h => `${h.oldNum}→${h.newNum}`);
  const shown = moved.slice(0, 6).join(', ') + (moved.length > 6 ? ` and ${moved.length - 6} more` : '');
  /* X3: the structured half rides ON the audit entry, so the history timeline
     (WP-2.1) can render the act as a story beat without parsing prose. The
     prose half stays the record a human reads. */
  if (window.logAudit) logAudit(c, 'Renumbered',
    `Clauses renumbered ${opts.auto ? 'automatically — this contract numbers live (N3), so the round closing closed the numbering up' : 'by ' + who} — ${plan.headings.length} heading${plan.headings.length === 1 ? '' : 's'} (${shown})`
    + `; ${plan.refs.length} cross-reference${plan.refs.length === 1 ? '' : 's'} repointed to follow`
    + (plan.untouched.length ? `; ${plan.untouched.length} reference${plan.untouched.length === 1 ? '' : 's'} left untouched (unresolvable)` : '')
    + '. Every clause keeps its id; nothing beyond the numbers changed.',
    who,
    { kind: 'renumber',
      headings: plan.headings.map(h => ({ clauseId: h.clauseId, from: h.oldNum, to: h.newNum })),
      refs: plan.refs.map(r => ({ clauseId: r.clauseId, from: r.from, to: r.to })),
      untouched: plan.untouched.length });
  if (window.captureVersion) captureVersion(c,
    `Clauses renumbered — ${plan.headings.length} heading${plan.headings.length === 1 ? '' : 's'}`,
    who, { auto: true, listed: true });
  return plan;
}

/* ---------- THE NEGOTIATION HISTORY, AS A STORY (WP-2.1) ----------
   One chronological sequence assembled from the change record (live and
   archived rounds), the round closures, and the audit entries that mark acts
   a reader needs in the same story — signing beats (X6: link issued, signature
   recorded, seal, copies) and renumbering acts (X3, read from the entry's
   structured data, never parsed out of prose).

   X1 — LABELS AS OF THE EVENT. Every entry shows the clause label the change
   record STORED when the event happened (ch.clauseLabel), with the durable
   clause id carried underneath for filtering. Never a live lookup of today's
   number: N2 makes numbers movable, and a timeline that looked numbers up
   would silently rewrite its own story every time a document was tidied.

   FILTERS COMBINE, and they are applied here in the model so a test can hold
   them without a DOM: clauseId (the durable id, not the number), actor, side,
   round, outcome. */
function negoTimeline(c, f = {}){
  if (!c) return [];
  /* READING MUST NOT WRITE (26 Sep 2026, the overnight clean-up). This read
     the rounds through negoInit, which CREATES a negotiation where there is
     none — and the History tab asks it on every visit. On a signed contract
     that never had one (imported or migrated signed paper) the visit wrote
     `negotiation` and `changes` onto the record, the server froze both at
     signature, and every later save of that contract was refused: an
     obligation added a minute later was gone after a reload (measured). The
     rounds and the changes are read RAW, as every count over the book reads
     them; a record with no negotiation has had nothing proposed. */
  const neg = c.negotiation || null;
  const ev = [];
  const otherSide = s => s === 'owner' ? 'counterparty' : 'owner';
  const pushChange = (ch, roundN) => {
    if (!ch || ch.status === 'superseded') return;
    const base = { round: roundN, clauseId: ch.clauseId || null,
      clauseLabel: negoClauseName(ch.clauseLabel || ch.clauseId || ''), changeId: ch.id || null };
    const sideWord = ch.authorSide === 'owner' ? 'owner side' : 'counterparty';
    ev.push({ ...base, kind: 'proposed', at: ch.createdAt || ch.at || '', actor: ch.author || '',
      side: ch.authorSide || '', outcome: ch.status === 'pending' && !ch.withdrawn ? 'pending' : '',
      text: `${ch.author || 'Someone'} (${sideWord}) proposed #${ch.id} — ${ch.summary || ch.changeType}`,
      note: negoReasonOf(ch) || null, ch });
    if (ch.status === 'accepted' || ch.status === 'rejected')
      ev.push({ ...base, kind: 'decided', at: ch.resolvedAt || ch.createdAt || '',
        actor: ch.resolvedBy || '', side: otherSide(ch.authorSide), outcome: ch.status,
        /* ON THEIR SEAT the decider's name is walled, and a decision THEY made
           read "by the other side" (8 Oct 2026): it is theirs, so "you". */
        text: `${ch.status === 'accepted' ? 'Accepted' : 'Rejected'} by ${ch.resolvedBy
          || (ch.authorSide === 'owner' && typeof window !== 'undefined' && window.PORTAL_MODE === true ? 'you' : 'the other side')}`
          + `${ch.status === 'accepted' ? ' — merged into the wording' : ch.reply ? ` — “${ch.reply}”` : ''}`,
        reply: ch.reply || null, ch });
    if (ch.withdrawn)
      ev.push({ ...base, kind: 'withdrawn', at: ch.withdrawn.at || '',
        actor: ch.withdrawn.by || '', side: ch.withdrawn.side || ch.authorSide || '',
        outcome: 'withdrawn',
        text: `${ch.withdrawn.by || ch.author || 'The proposer'} withdrew #${ch.id} — the ask came off the table`, ch });
  };
  for (const r of ((neg && neg.rounds) || [])){
    for (const ch of (r.changes || [])) pushChange(ch, r.n);
    ev.push({ kind: 'round-closed', at: r.at || '', actor: '', side: '', outcome: '',
      round: r.n, clauseId: null, clauseLabel: '',
      text: `Round ${r.n} closed — the agreed wording became the baseline for round ${r.n + 1}` });
  }
  for (const ch of (Array.isArray(c.changes) ? c.changes : [])) pushChange(ch, (neg && typeof neg.round === 'number') ? neg.round : 1);
  /* The beats that come off the audit trail. The prose is the entry's own —
     it was written in the house register at the moment of the act — and the
     kind is read from the action (or, for renumbering, from the X3 data). */
  const SIGNING_ACTS = { 'Shared': 'link', 'Countersigned': 'signature',
    'Signature': 'signature', 'Signed': 'sealed', 'Distributed': 'copies' };
  for (const a of (c.audit || [])){
    if (!a) continue;
    if (a.data && a.data.kind === 'renumber'){
      ev.push({ kind: 'renumbered', at: a.at || '', actor: a.user || '', side: 'owner',
        outcome: '', round: null, clauseId: null, clauseLabel: '',
        text: a.detail || 'Clauses renumbered', data: a.data });
    } else if (SIGNING_ACTS[a.action]){
      ev.push({ kind: SIGNING_ACTS[a.action], at: a.at || '', actor: a.user || '',
        side: '', outcome: '', round: null, clauseId: null, clauseLabel: '',
        text: a.detail || a.action });
    }
  }
  /* Chronological, with arrival order as the tiebreak — two acts in the same
     second keep the order they were recorded in. */
  const idx = new Map(ev.map((e, i) => [e, i]));
  ev.sort((a, b) => String(a.at).localeCompare(String(b.at)) || (idx.get(a) - idx.get(b)));
  return ev.filter(e =>
    (!f.clauseId || e.clauseId === f.clauseId)
    && (!f.actor || e.actor === f.actor)
    && (!f.side || e.side === f.side)
    && (!f.round || e.round === Number(f.round))
    && (!f.outcome || e.outcome === f.outcome));
}

/* ---------- THE WHOLE RECORD, VERIFIED IN ONE ANSWER (WP-2.5) ----------
   Three separate facts, asked together because a reader pressing "verify"
   means all of them: the change chain (every fingerprint recomputed from
   stored content, every link checked — verifyChangeChain), the seal (does the
   frozen copy still hash to what the record claims), and the divergence check
   E5 built after finding that verifySeal alone never compared the live body
   to the sealed one. Reported with the FIRST broken link named — "something
   is wrong" is a verdict nobody can act on.

   The answer carries its own timestamp because the export (WP-2.4) embeds it:
   a verification result with no "when" reads as a permanent property of the
   document, and it is a property of the moment it was run. */
async function negoIntegrityReport(c){
  const at = (window.nowISO ? window.nowISO() : new Date().toISOString());
  const chain = await verifyChangeChain(c);
  const executed = negoExecuted(c);
  let seal = null;
  /* a keyed seal (v4+, Rule 8 D11) is the server's to check: its answer, or "cannot be checked here" */
  /* the server's own "broken" wins over any check made here (an older kind of seal re-made after keyed sealing began);
     a keyed seal whose answer did not come with this copy is UNCHECKED (ok null), said as such — never "altered" */
  /* a seal that is a file's own fingerprint (paper signed and scanned, an import, a sample) is checked against that file by
     Verify seal, never against the record's seal string here (second fresh review, 8 Dec 2026) */
  const fileSeal = c.hash === 'MIGRATED' || c.hash === 'PRE-SEEDED' || !!(c.execution && c.execution.method === 'paper');
  if (executed && c.hash && fileSeal){
    seal = { ok: null, unchecked: true, file: true, detail: 'This seal is the signed file\'s own fingerprint: Verify seal checks it against the file' };
  } else if (executed && c.hash && c._sealRecordOk === false){
    seal = { ok: false, detail: 'The seal does NOT match the stored record — the sealed content or the seal itself has been altered' };
  } else if (executed && c.hash && Number(c.sealVersion || 0) >= 4){
    seal = c._sealRecordOk === true ? { ok: true, detail: 'The seal matches the stored record (checked by the server, with its key)' }
      : { ok: null, unchecked: true, detail: 'This keyed seal was not checked here: only the server can check it, with its key (it has none, or this copy came without its answer)' };
  } else if (executed && c.hash && window.sealString && window.sha256){
    const expect = await sha256(sealString(c));
    seal = expect === c.hash
      ? { ok: true, detail: 'The seal matches the stored record' }
      : { ok: false, detail: 'The seal does NOT match the stored record — the sealed content or the seal itself has been altered' };
  }
  const divergence = executed ? executedDivergence(c) : null;
  const ok = chain.ok && (!seal || seal.ok !== false) && !divergence;
  const firstBroken = !chain.ok
    ? `${chain.failedAt ? '#' + chain.failedAt + ': ' : ''}${chain.detail}`
    : (seal && seal.ok === false) ? seal.detail
    : divergence ? divergence.detail : null;
  return { ok, at, chain, seal, divergence, firstBroken,
    detail: ok
      ? `Record verified — ${chain.checked} entr${chain.checked === 1 ? 'y' : 'ies'} recomputed from stored content, no alteration found${seal ? (seal.file ? '; the seal is the signed file\'s own fingerprint, checked against the file by Verify seal' : seal.unchecked ? '; the seal was not checked here (only the server can check a keyed seal)' : '; the seal matches') : ''}`
      : `Integrity check FAILED — ${firstBroken}` };
}

/* ---------- WHO THE RECORD SAYS DID THIS ----------
   The name a counterparty types into the box is a claim, not a fact, and until
   now it was stored as though it were a fact: "Rejected by Jane Mwangi", with
   nothing anywhere saying whether anybody had checked that Jane sent it. A year
   later the history screen reads that sentence back to an auditor, and its
   whole value rests on the part nobody recorded.

   THE RECORD IS HONEST IN BOTH DIRECTIONS. Where the link was verified by a
   one-time code sent to the invited address, the verified address goes on the
   decision — that is the strongest identity claim the product can make about
   somebody with no account. Where it was not, the record says so plainly rather
   than going quiet, because a name with no qualifier reads as verified to every
   reader who was not there.

   NEVER THE TYPED ADDRESS. A signer who types their own address and gets a code
   has proved control of that mailbox and nothing about who they are; the
   address that means something is the one the owner invited.

   ENCOURAGED, NOT ENFORCED. Nothing here demands verification before somebody
   may answer a clause — putting a mail round trip in front of ordinary
   negotiation is how a link stops being used. It records what happened. */
function negoActorLabel(r, fallback){
  const base = String((r && r.name) || fallback || 'the counterparty').trim()
    + ((r && r.title) ? ', ' + r.title : '');
  if (!r) return base;
  if (r.verified === true && r.verifiedEmail) return `${base} (${r.verifiedEmail}, email-verified)`;
  if (r.verified === true) return `${base} (email-verified)`;
  /* Unverified, and named as such. The invited address is still worth carrying
     — it says who the link was MEANT for, which is exactly the question a
     reader asks next. */
  const sent = (r.invitedEmail || r.email) ? ` — link sent to ${r.invitedEmail || r.email}` : '';
  return `${base} (link holder, unverified${sent})`;
}


/* The clauses of the contract's CURRENT working wording. */
const negoClauses = c => (window.clauseSegment ? clauseSegment(negoBodyOf(c)) : []);

/* ---------- the negotiation record ----------
   c.negotiation holds the BASELINE for the round in flight: the wording both
   sides are measuring this round's proposals against. It is a snapshot of the
   document, not a pointer to a version, for the same reason the round record
   keeps one — a version can be superseded, but what the parties were arguing
   about cannot un-happen.

   The baseline is kept as RICH HTML with clause ids stamped in, so a change can
   be applied to it by id without the document ever passing through plain text.
   baselineText is kept alongside it as the text projection, because the round
   model, the seal and search all read text and none of them should have to
   learn about clauses. */
function negoInit(c, opts = {}){
  c.changes = Array.isArray(c.changes) ? c.changes : [];
  if (!c.negotiation || opts.reset){
    const body = negoStampContract(c);
    const made = {
      baselineBody: body,
      baselineText: (window.richToText ? richToText(body) : ''),
      baselineFormat: (window.docFormat ? docFormat(c.format) : 'text'),
      round: 1,
      turn: 'owner',
      startedAt: (window.nowISO ? window.nowISO() : new Date().toISOString()),
      seq: 0,
      chainHead: null,
      chainSeq: 0,
      hashV: 2,
    };
    /* A SIGNED RECORD WITHOUT ONE KEEPS IT OFF THE RECORD (B-4, 28 Nov 2026): the server freezes `negotiation` at execution,
       and a reader (the Send screen's, a count's) asking here set one up on the screen's copy — the next save, a read mark,
       carried it and was refused as changed after signing. Made for the readers, never saved (not enumerable, so no save,
       copy or link carries it). */
    if (!opts.reset && negoExecuted(c)) Object.defineProperty(c, 'negotiation', { value: made, writable: true, configurable: true, enumerable: false });
    else c.negotiation = made;
  }
  const n = c.negotiation;
  if (typeof n.seq !== 'number') n.seq = 0;
  if (typeof n.round !== 'number') n.round = 1;
  if (typeof n.chainSeq !== 'number') n.chainSeq = 0;
  if (n.chainHead === undefined) n.chainHead = null;
  if (!n.baselineBody) n.baselineBody = negoStampContract(c);
  if (n.baselineText == null) n.baselineText = (window.richToText ? richToText(n.baselineBody) : '');
  return n;
}
/* Stamp durable clause ids into the contract's own body, once, and keep them.
   Writing them back into c.redlineText is the point: the id has to live in the
   document, or it is just another lookaside table that can fall out of step
   with the thing it describes. Idempotent — a second call stamps nothing. */
function negoStampContract(c){
  const body = negoBodyOf(c);
  if (!body.trim()) return '';
  if (!window.clauseStampIds) return body;
  const { html, stamped } = clauseStampIds(body);
  if (stamped && window.isRich && isRich(c.format) && c.redlineText != null) c.redlineText = html;
  return html;
}

/* ---------- keeping an UNTOUCHED baseline current ----------
   The baseline is a snapshot, and during a live round it must be: every filed
   ask is measured against it. But before anything is on the table the snapshot
   can go stale in a way a reader sees as two different contracts — fill the
   key terms on the Doc page after the workbench's first paint and the Doc page
   says "KES 14,500,000" while the redline still shows the blank it froze.

   So an untouched negotiation re-reads its baseline from the document. The
   guards are the point, and every one is load-bearing: any filed change, any
   archived round, any hash issued means the baseline has been MEASURED AGAINST
   and may not move — that is the round model's contract, not an optimisation. */
function negoFreshenBaseline(c){
  const n = negoInit(c);
  if ((c.changes || []).length) return false;         // something is on the table
  if ((n.rounds || []).length || n.round !== 1) return false;  // history exists
  if (n.chainHead) return false;                      // a hash has cited this baseline
  /* THE RE-READ MUST NOT RENAME THE CLAUSES. A template contract stores no body
     of its own, so negoStampContract has nowhere to write its ids back to and
     mints fresh ones every call — which made this function replace the baseline
     on every paint, with a new set of clause ids each time. Any id already given
     to the other side was dead within seconds. See clauseCarryIds. */
  let body = negoStampContract(c);
  if (body && n.baselineBody && window.clauseCarryIds){
    try { body = clauseCarryIds(n.baselineBody, body); } catch (_){ globalThis.hatiQuiet?.('negotiation:negoFreshenBaseline', _); /* keep the fresh stamp */ }
  }
  if (!body || body === n.baselineBody) return false;
  const text = window.richToText ? richToText(body) : '';
  n.baselineBody = body;
  n.baselineText = text;
  n.baselineFormat = (window.docFormat ? docFormat(c.format) : 'text');
  return true;
}

const negoBaseText = c => (negoInit(c).baselineText || '');
const negoBaseBody = c => (negoInit(c).baselineBody || '');
const negoRound = c => negoInit(c).round;
const negoChanges = c => { negoInit(c); return c.changes; };
const negoChangeById = (c, id) => negoChanges(c).find(x => x.id === id) || null;
const negoPending = c => negoChanges(c).filter(x => x.status === 'pending');
const negoOpenChanges = c => negoPending(c);

/* A fingerprint id, allocated once per change and never reused — not even
   after a change is deleted, because a fingerprint that comes back meaning
   something else is worse than no fingerprint. Three digits, as #CHG-012.

   The id names the SLOT; the hash names the CONTENT. Revising a pending change
   keeps the id and issues a new hash, so a precise citation is id@hash. */
function negoNextId(c){
  const n = ++negoInit(c).seq;
  return 'CHG-' + String(n).padStart(3, '0');
}

/* ---------- the hash chain ----------
   What a fingerprint attests to: this contract, this clause, this kind of
   change, these exact words before and after, proposed by this party at this
   moment, following THIS predecessor.

   The canonical string is settled here and stamped with its `hashV` on every
   record, so a future change to it is detectable rather than a silent
   verification failure. v3 fields, in order:

     contractRef | clauseId | changeType | oldText | newText
                 | author | createdAt | prevChangeHash | bodyHtml

   v3 exists because of formatting-only changes: two proposals with identical
   words and different formatting are different asks, and a fingerprint that
   attests to words alone cannot tell them apart. The rich body is hashed AS
   STORED — the verbatim string, never re-sanitised or re-serialised at verify
   time — so a later change to the sanitiser cannot break an old record's own
   verification. (That also means a stored bodyHtml must never be mutated after
   filing; a revision issues a new hash instead.)

   Records written under v2 (no bodyHtml field) keep verifying forever:
   verification recomputes each record with the version it was WRITTEN under,
   read off the record's own hashV stamp. New issuances are always v3.

   Two deliberate exclusions. STATUS is not in it — a change's hash must not
   move when it is accepted, rejected, discussed or reopened, or it could not be
   used to verify the thing it names, and "a decision never moves a hash" is an
   invariant this session inherited and has to keep. NUMBER and TITLE are not in
   it either, because they are presentation: renumbering a contract must not
   invalidate its history.

   Whitespace is NOT normalised. The old v1 input collapsed runs of whitespace
   before hashing, which meant a whitespace-only edit hashed identically to no
   edit at all. The ops carry whitespace exactly (js/redline.js), so the hash
   does too.

   prevChangeHash chains each ISSUANCE to the one before it in CREATION order —
   never status order. A revision of a pending change is an issuance like any
   other, so a revised change's new hash chains onto its own prior wording, and
   every earlier wording stays recoverable from the chain. */
/* ---- v4: THE FIELDS ARE LENGTH-PREFIXED, AND THE MARKS ARE INSIDE ----
   (audit finding 8, 14 Aug 2026.) v2 and v3 joined the fields with '\n' and
   nothing else, and two of those fields are CONTRACT WORDING, which contains
   newlines. So the boundary between "the words before" and "the words after"
   was a character the words themselves could contain, and moving a line break
   across it produced a byte-identical hash input for a genuinely different
   change. Demonstrated: {old:'Payment within 30 days.\nLate fees apply.',
   new:'Payment within 45 days.'} and {old:'Payment within 30 days.',
   new:'Late fees apply.\nPayment within 45 days.'} hashed the same. A
   fingerprint that can attest to two different histories attests to neither.

   THE REMEDY IS THE STANDARD ONE: write each field's length before it, so no
   content can imitate a separator. `12:hello world` cannot be confused with
   anything, whatever `hello world` contains.

   AND `ops` COMES INSIDE. The marks are what the counterparty actually reads —
   the rendered redline — and they travelled in the payload as authoritative
   while sitting outside the attestation entirely, so the visible diff could be
   rewritten without disturbing the fingerprint. Serialised through the same
   length-prefixing rather than JSON, which has its own escaping to reason about.

   OLD RECORDS ARE NOT RECOMPUTED. Every existing fingerprint was issued under
   v2 or v3 and goes on verifying under the version stamped on it — the same
   rule this file already kept for v2 when v3 arrived. Only new issuances are
   v4, and verifyChangeChain reads each record's own stamp. */
/* ---- v5: THE HEADING IS INSIDE IT (owner-asked 28 Aug 2026) ----
   A clause's heading became something a change can move — "3. Payment Terms"
   proposed as "3. Charges" — and a contract is cited by those strings. Left
   outside the attestation the heading would have been the one part of the
   document a change carries and the fingerprint does not: the visible rename
   could be rewritten without disturbing the hash, which is exactly the v4
   argument for bringing `ops` inside, one field along.

   It is written through the same length prefix as everything else, so no
   content can imitate a separator, and it is appended AFTER ops rather than
   spliced between existing fields — a v5 input is a v4 input with one more
   field on the end, which is what keeps the two readings easy to compare.

   NOTHING ALREADY FILED MOVES. Every record keeps the version stamped on it
   and verifies under that version for ever; only new issuances are v5. */
const NEGO_HASH_V = 5;
/* Every format a record on a live contract may legitimately be stamped with.
   A record verifies under the version it was WRITTEN under, forever — bumping
   the format must never accuse an existing contract of tampering. */
const NEGO_HASH_VERIFIES = new Set([2, 3, 4, 5]);
/* length-prefixed, so a field's own content can never look like the separator */
const _lp = s => { const t = String(s == null ? '' : s); return `${t.length}:${t}`; };
const _lpOps = ops => (Array.isArray(ops) ? ops : [])
  .map(o => _lp((o && o.op) || '') + _lp((o && o.text) == null ? '' : o.text)).join('');
function negoHashInput(contractRef, iss){
  const v = Number(iss.hashV) || NEGO_HASH_V;
  const fields = [
    String(contractRef == null ? '' : contractRef),
    String(iss.clauseId || ''),
    String(iss.changeType || ''),
    String(iss.oldText == null ? '' : iss.oldText),
    String(iss.newText == null ? '' : iss.newText),
    String(iss.author || ''),
    String(iss.createdAt || ''),
    String(iss.prevChangeHash || ''),
  ];
  if (v >= 5) return 'hati-change-v5' + fields.map(_lp).join('')
    + _lp(iss.bodyHtml == null ? '' : iss.bodyHtml)
    + _lp(_lpOps(iss.ops))
    + _lp(iss.headingText == null ? '' : iss.headingText);
  if (v === 4) return 'hati-change-v4' + fields.map(_lp).join('')
    + _lp(iss.bodyHtml == null ? '' : iss.bodyHtml)
    + _lp(_lpOps(iss.ops));
  if (v === 3) return ['hati-change-v3', ...fields,
    String(iss.bodyHtml == null ? '' : iss.bodyHtml)].join('\n');
  return ['hati-change-v2', ...fields].join('\n');
}
async function negoHash(contractRef, iss){
  return '0x' + await sha256(negoHashInput(contractRef, iss));
}
/* Take the next link in the chain. The ONLY place a hash is issued, so the
   chain cannot acquire an unlinked member.

   TWO KINDS OF LINK, and the difference is the point:

     · a NEW change chains onto the contract's chain head — the hash issued
       most recently, whatever change it belonged to. That is what puts every
       change in one verifiable creation order.
     · a REVISION of a pending change chains onto THAT CHANGE'S own previous
       hash, not onto the head. A revision is a new wording of an existing ask,
       so its predecessor is the wording it replaced — which is what makes
       "recover this change as it stood two revisions ago" a walk rather than a
       search, and what makes a citation id@hash precise.

   `seq` is stamped on every issuance either way, so creation order survives
   independently of which link was taken, and verifyChangeChain can rebuild
   both expectations from stored content alone. */
async function negoIssue(c, iss, opts = {}){
  const n = negoInit(c);
  negoInvalidateVerification(c);
  iss.prevChangeHash = (opts.revisionOf !== undefined ? opts.revisionOf : n.chainHead) || null;
  iss.seq = ++n.chainSeq;
  iss.hashV = NEGO_HASH_V;
  iss.hash = await negoHash(c.id, iss);
  n.chainHead = iss.hash;
  return iss;
}
/* The abbreviated form the change index shows. The full hash always travels on
   the record and in the title attribute — this is display only. */
const negoShortHash = h => {
  const s = String(h || '');
  return s.length > 20 ? s.slice(0, 10) + '…' + s.slice(-6) : s;
};

/* Every hash issuance this negotiation has ever made, in creation order:
   current wordings, prior revisions of them, and everything archived onto a
   closed round. What verifyChangeChain walks. */
function negoIssuances(c){
  negoInit(c);
  const out = [];
  const take = ch => {
    for (const r of (ch.revisions || [])) out.push({ ...r, id: ch.id, revision: true });
    out.push({ ...ch, revisions: undefined });
  };
  for (const r of (c.negotiation.rounds || [])) for (const ch of (r.changes || [])) take(ch);
  for (const ch of c.changes) take(ch);
  /* AND WHAT A DISCARD TOOK OFF THE TABLE (the owner's list, 27 Sep 2026).
     A later filing chains onto the hash that was newest when it was filed, and
     that can be a draft or a revision somebody then discarded — the chain then
     pointed at a hash no longer on the record, and verification reported the
     record as broken. A discard now keeps what it discarded here, out of
     sight and never sent, so the chain stays whole. */
  for (const d of (c.negotiation.discarded || [])) out.push({ ...d, revision: true });
  /* and what a clean first send folded into the wording (negoFoldOwnFirstSend): never sent, kept so the chain stays whole */
  for (const d of (c.negotiation.folded || [])) out.push({ ...d, revision: true });
  return out.sort((a, b) => (a.seq || 0) - (b.seq || 0));
}
/* ---------- verification ----------
   Recompute every hash from STORED content and check that each links to the one
   before it. This is what makes the prototype's "Verified" pill mean something:
   it rendered unconditionally there, which is the exact fakery the prototype is
   criticised for.

   Reports the FIRST broken link by name rather than a bare false, because
   "something in this history does not verify" is not an actionable statement
   about a legal document. */
/* The one writer of negotiation.discarded: issuances a Discard took off the
   table, kept for the fingerprint chain only (see negoIssuances). */
function negoKeepDiscarded(c, id, list){
  const n = c && c.negotiation; if (!n) return;
  n.discarded = Array.isArray(n.discarded) ? n.discarded : [];
  for (const r of (list || [])) if (r && r.hash) n.discarded.push({ ...r, id, discardedAt: (window.nowISO ? window.nowISO() : new Date().toISOString()) });
}
/* THE REASON, NOT THE PROVENANCE (the owner's list, 27 Sep 2026): `ch.note` on
   a Copilot-filed change is the machinery's label ("Copilot — Edit"), not a
   reason anybody gave. Every "Why they asked" reads this one answer. */
/* AND THE CLAUSE EDITOR'S OWN LABEL (bug log, 29 Sep 2026): a change saved
   on the clause editor with no Copilot behind it carries `ce_provenance`
   ("Written on the clause editor") as its note, and History printed it as
   "Why they asked". Server twin: SRV_NEGO_PROVENANCE_RE. */
const NEGO_PROVENANCE_RE = /^(?:(?:Copilot|Jambo)\s+[—-]\s|Written on the clause editor\s*$)/;   /* Jambo since 11 Oct 2026; notes saved before say Copilot */
const negoReasonOf = ch => (ch && (ch.why || (ch.note && !NEGO_PROVENANCE_RE.test(String(ch.note)) ? ch.note : ''))) || '';
const negoDiscardedHashes = c => new Set(((c && c.negotiation && c.negotiation.discarded) || []).map(d => d && d.hash).filter(Boolean));
async function verifyChangeChain(c){
  negoInit(c);
  const list = negoIssuances(c);
  let prev = null;                       // the hash issued immediately before, in creation order
  let omitted = 0;                       // links this copy was never given (see below)
  const lastOf = new Map();              // and the previous hash of each change's own history
  for (const iss of list){
    /* Each record verifies under the format it was WRITTEN under — v2 records
       predate the rich-body field and must keep verifying after v3 shipped, or
       bumping the format would have silently accused every existing contract
       of tampering. negoHashInput reads the record's own hashV stamp. */
    /* v4 arrived on 14 Aug 2026 (see negoHashInput). The accepted set is now a
       LIST rather than two named versions, so the next format joins it without
       this line having to be rewritten — and, more importantly, so no record
       already on a contract is ever accused of tampering by a build that moved
       on without it. */
    if (!NEGO_HASH_VERIFIES.has(Number(iss.hashV)))
      return { ok: false, checked: list.length, failedAt: iss.id || null, seq: iss.seq || null,
        reason: 'unknown-hash-version',
        detail: `#${iss.id} was written under hash format v${iss.hashV || 1}; this build verifies v${[...NEGO_HASH_VERIFIES].join(', v')}` };
    /* A revision must follow its own previous wording; anything else must
       follow whatever was issued immediately before it. Rebuilt here from the
       stored records rather than trusted, so a reordered or removed issuance
       shows up as a broken link rather than passing quietly. */
    const isRevision = lastOf.has(iss.id);
    const expectPrev = isRevision ? lastOf.get(iss.id) : prev;
    /* A COPY THAT WAS NEVER GIVEN THE WHOLE CHAIN.

       The counterparty's copy carries a change but not the earlier drafts it
       replaced — those are the owner's, and only what was sent is published.
       The chain links a change to the wording it replaced, so the first record
       of a revised change points at a hash this copy does not hold. That is not
       a broken chain; it is a chain seen through a window, and reporting it as
       "the stored wording has been altered" accused the document of something
       nobody had done.

       The payload says how many are missing, so the difference is knowable
       rather than guessed. The link across them is not checked — it cannot be —
       and the verdict says so. Everything else still is: the record's own
       fingerprint is recomputed and matched exactly as before, and a broken
       link the omission does not account for still fails. */
    const notCarried = (!isRevision && Number(iss.revisionsOmitted || 0) > 0) || !!iss.prevNotCarried;
    if (notCarried) omitted += Math.max(1, Number(iss.revisionsOmitted || 0));
    else if ((iss.prevChangeHash || null) !== expectPrev)
      return { ok: false, checked: list.length, failedAt: iss.id || null, seq: iss.seq || null,
        reason: 'broken-link',
        detail: isRevision
          ? `#${iss.id} does not follow its own previous wording — a revision is missing from the record`
          : `#${iss.id} does not follow the change before it — the chain was reordered or a link is missing` };
    const expect = await negoHash(c.id, iss);
    if (expect !== iss.hash)
      return { ok: false, checked: list.length, failedAt: iss.id || null, seq: iss.seq || null,
        reason: 'content-altered',
        detail: `#${iss.id} does not match its own fingerprint — the stored wording has been altered since it was filed` };
    prev = iss.hash;
    lastOf.set(iss.id, iss.hash);
  }
  /* Every hash recomputed and every link matched — but on WHAT digest? If
     crypto.subtle was unavailable this whole chain was built and checked with a
     32-bit rolling hash, and "these two weak digests agree" is not evidence
     that the wording is unaltered. Reported as unverifiable, not as verified. */
  if (window.sha256IsReal && !sha256IsReal())
    return { ok: false, checked: list.length, failedAt: null, seq: null,
      reason: 'weak-digest',
      detail: 'This browser has no SHA-256 available (crypto.subtle needs a secure context), '
        + 'so these fingerprints were computed with a weak substitute and cannot be verified. '
        + 'Open this page over https to check the chain.' };
  return { ok: true, checked: list.length, failedAt: null, reason: null,
    omitted, partial: omitted > 0,
    detail: !list.length ? 'nothing filed yet'
      : omitted
        ? `${list.length} change record${list.length === 1 ? '' : 's'} verified against their fingerprints.`
          + ` ${omitted} earlier revision${omitted === 1 ? '' : 's'} ${omitted === 1 ? 'is' : 'are'} not carried by`
          + ` this copy, so the link${omitted === 1 ? '' : 's'} across ${omitted === 1 ? 'it' : 'them'} cannot be`
          + ` checked here. Nothing suggests the wording has been altered.`
        : `${list.length} change record${list.length === 1 ? '' : 's'} verified against their fingerprints` };
}

/* The verification the "Verified" pill reads.
   verifyChangeChain is async — it hashes — and rendering is not, so the result
   is computed once and cached on the record for the render to read. The cache
   is a TRANSIENT: it is never persisted and never trusted across a change, so a
   stale pass cannot outlive the content it was about. negoRefreshVerification
   is called whenever the change set moves. */
const negoVerifyCached = c => (c && c._chainVerify) || null;
async function negoRefreshVerification(c){
  const v = await verifyChangeChain(c);
  try { Object.defineProperty(c, '_chainVerify', { value: v, writable: true, enumerable: false, configurable: true }); }
  catch (_) { globalThis.hatiQuiet?.('negotiation:negoRefreshVerification', _); c._chainVerify = v; }
  return v;
}
const negoInvalidateVerification = c => { if (c) c._chainVerify = null; };

/* ---------- summarising a change ----------
   The prototype carries a hand-written line ("Payment terms extended from
   Net-30 to Net-45"), and 2.5 says the proposer writes one. Where they do, it
   is used verbatim and never touched.

   Where they skip it, the MECHANICAL diff stands in: what goes, what arrives,
   quoted from the stored ops so the summary quotes the same fragments the
   reviewer sees highlighted. Prose describing a legal change is never
   generated — a machine-invented "liability was relaxed" on a clause that
   tightened it is worse than no summary at all. */
function negoSummariseOps(changeType, ops, oldText, newText){
  const trim = (s, n) => {
    const t = String(s || '').replace(/\s+/g, ' ').trim();
    return t.length > n ? t.slice(0, n - 1) + '…' : t;
  };
  if (changeType === 'insertClause') return 'New clause added — ' + trim(newText, 70);
  if (changeType === 'deleteClause') return 'Clause deleted — ' + trim(oldText, 70);
  const regions = [];
  let cur = null;
  for (const op of (ops || [])){
    if (op.op === 'keep'){ if (cur){ regions.push(cur); cur = null; } continue; }
    cur = cur || { before: '', after: '' };
    if (op.op === 'del') cur.before += op.text; else cur.after += op.text;
  }
  if (cur) regions.push(cur);
  if (!regions.length) return 'Wording changed — ' + trim(newText, 70);
  const parts = regions.slice(0, 2).map(r => {
    const b = trim(r.before, 34), a = trim(r.after, 34);
    if (b && a) return `“${b}” → “${a}”`;
    if (a) return `added “${a}”`;
    return `removed “${b}”`;
  });
  return parts.join('; ') + (regions.length > 2 ? ` (+${regions.length - 2} more)` : '');
}

/* ---------- filing a change ----------
   ONE function files every change, whichever surface produced it: inline
   editing in the working pane, a returned .docx read by docxExtract, wording
   received outside HaTi and filed under their name, or the owner's own
   proposals. Nothing enters the document here — filing records what was
   PROPOSED, and the wording moves only when a change is accepted.

   1.5, the update-in-place rule: a clause carries at most ONE pending change
   per side per round. Re-editing it re-diffs against the round baseline and
   UPDATES the record — same #CHG id, new ops, new hash chained onto the
   previous revision's hash — so every prior wording stays recoverable from the
   chain. Two live proposals on one clause would make "accept both" mean
   nothing coherent, and the second is plainly the one they mean.

   The one case that is NOT a revision: a new wording arriving after the other
   side has already DECIDED. That is not a correction of an outstanding ask, it
   is a counter-proposal to a settled point, and it gets a new id in the next
   round. Quietly folding it into the decided change would rewrite what the
   other side agreed to. */
/* Whether a text-noop edit genuinely moved the FORMATTING. Only meaningful on
   a rich contract — a plain-text document has no formatting to move, and its
   accept path flattens to text, so a formatting-only ask there would be a
   promise the document cannot keep. The comparison is canonical (attribute
   order, whitespace, empties all normalised), so an editor that merely
   re-serialised the same markup still reads as unchanged. */
function _negoFormattingMoved(c, draft, live){
  if (!draft.bodyHtml) return false;
  if (!(window.isRich && window.canonicalRich && isRich(c.format))) return false;
  const canon = h => { try{ return canonicalRich(String(h || '')); }catch(_){ globalThis.hatiQuiet?.('negotiation:canon', _); return String(h || ''); } };
  /* Measured against what the author was shown, for the reason
     negoClauseNowById gives: on a clause carrying an adopted change the
     baseline's markup is not the markup on screen, so comparing to it would
     call an untouched clause a formatting change. */
  const cl = window.negoClauseNowById ? negoClauseNowById(c, draft.clauseId)
    : (window.negoClauseById ? negoClauseById(c, draft.clauseId) : null);
  const base = (cl && cl.bodyHtml) ? canon(cl.bodyHtml) : '';
  if (!base) return false;
  const want = canon(draft.bodyHtml);
  if (want === base) return false;                              // truly nothing changed
  if (live && canon(live.bodyHtml || '') === want) return false; // an empty revision of the live ask
  return true;
}

/* The record's own words for a formatting-only ask. A RECORD, not a label:
   stamped into summaries and audit lines, so it keeps English like every other
   recorded string (roleName vs ROLE_LABEL — same rule). The screens translate
   their own chip through i18t instead. */
const NEGO_FMT_ONLY_SUMMARY = 'Formatting changed — the wording is unchanged';

/* ---- WHY THE LAST FILING OR DECISION WAS REFUSED ----
   Set by the guards below and read by applyResponse, which otherwise reports
   every unfiled proposal as "does not match any clause" — true of an unplaceable
   clause id and untrue of a contract whose wording is frozen, with a remedy the
   reader cannot act on. Per sitting, in memory, overwritten by each refusal: it
   is read immediately by the one caller that asks. */
let negoLastRefusal = null;
/* ---- AND ITS ENGLISH TWIN, FOR THE RECORD (Deep Check R12, fresh eyes, 30 Nov 2026) ---- the reason is said to the
   reader in their language and written into the history in English (a RECORD keeps English): applyNegoProposals wrote
   the reader's own words into the trail, so one contract's history read Swedish on one line and English on the next. */
let negoLastRefusalRecord = null;
/* ---- WHICH REASON, AND WHETHER IT WAS ALREADY SAID (Deep Check R14-1, 30 Nov 2026) ---- a single filing door read a
   null as "nothing changed" and said so after the freeze, the desk or the front-matter guard had already drawn the real
   reason in a red box. The key tells a true "nothing changed" from a refusal; `spoken` says the funnel drew it itself. */
let negoLastRefusalKey = null, negoLastRefusalSpoken = false;
function negoRefusalClear(){ negoLastRefusal = null; negoLastRefusalRecord = null; negoLastRefusalKey = null; negoLastRefusalSpoken = false; }
function negoRefuse(key, vars){
  const said = i18t(key, vars);
  let rec = said;
  try { if (typeof window !== 'undefined' && typeof window.i18tIn === 'function') rec = window.i18tIn('en', key, vars) || said; } catch (_){ globalThis.hatiQuiet?.('negotiation:negoRefuse', _); rec = said; }
  negoLastRefusal = said; negoLastRefusalRecord = rec; negoLastRefusalKey = key; negoLastRefusalSpoken = false;
  return said;
}
/* the funnel drew this refusal's box itself */
function negoRefusalSpoke(said, kind, extra){
  negoLastRefusalSpoken = true;
  if (typeof window !== 'undefined' && window.toast) toast(said, kind || 'err', extra);
}
/* ---- ONE REFUSAL, ONE MESSAGE: THE READING EVERY SINGLE FILING DOOR SAYS THROUGH (Deep Check R14-1) ----
   Asked straight after the funnel (or a wrapper) answered null. The real reason wins — a door's own refusal on its
   options bag (`opts.bag.refused`, the duplicate-clause wall), else the funnel's — and is drawn once: never again
   where the funnel already drew it. Only where nothing was refused does the door's own sentence stand (`fallback`,
   'warn' unless `opts.kind`; null says nothing). `opts.toast: false` says nothing at all — the door writes the
   answer on its own line. Returns { said, refused }. */
function negoRefusalSay(fallback, opts = {}){
  const bag = opts && opts.bag;
  const own = bag && bag.refused ? String(bag.refused.message || bag.refused) : '';
  const funnel = (!own && negoLastRefusal && negoLastRefusalKey !== 'ce_nothing_changed') ? String(negoLastRefusal) : '';
  const say = (t, k) => { if (t && opts.toast !== false && typeof window !== 'undefined' && window.toast) toast(t, k); };
  if (own || funnel){
    if (own || !negoLastRefusalSpoken) say(own || funnel, 'err');
    return { said: own || funnel, refused: true };
  }
  const text = fallback == null ? '' : String(fallback);
  say(text, (opts && opts.kind) || 'warn');
  return { said: text, refused: false };
}
/* ---- THE CHANGE TAKES THE TABLE (moved out of the funnel, Deep Check R13-1, 30 Nov 2026) ----
   What a new change does to the live asks on its clause — supersede a rival, stack on their ask, replace the clause
   — written ONCE and asked twice: by the funnel when a change is filed, and by the lead's adoption of a colleague's
   suggestion (deskAdoptSuggestion), because a SUGGESTION sets nothing aside while it waits: setting their ask aside
   is answering them, which is the lead's act, and the server refuses it from a contributor (theirAnswersTouched).
   `ch` is the change, already built (and, on adoption, already on the record — it is never its own rival). */
function negoTakeTable(c, ch, side, at, opts = {}){
  if (!c || !ch || !Array.isArray(c.changes)) return ch;
  const oldText = String(ch.oldText == null ? '' : ch.oldText);
  const newText = String(ch.newText == null ? '' : ch.newText);
  /* ---- ONE PROPOSAL ON THE TABLE (owner-approved 15 Aug 2026) ----
     A filing on a clause that already carries a pending change the fold above
     did not cover — the other side's ask, or our own from another round — is a
     COUNTER, and the market is unanimous about what a counter does: it takes
     the table, and the earlier proposal becomes history. Word and Google Docs
     make rivals unrepresentable by layering; the CLM platforms (Juro,
     Ironclad, SpotDraft) make the counter the position on the table with the
     prior position kept as a version; nobody draws two rivals as equals with
     independent Accept buttons — which is the state this product was in, and
     it cost the paper one of its tags, the column a working card, and (worst)
     let accept-both silently keep only the second.

     `superseded` is the status every list, count and share payload already
     filter — built long ago and never set by anything until this line. The
     stepped-down ask keeps its hash, its place in the chain and its record;
     the audit trail names both sides of the exchange; and `counterOf` on the
     new change is what the card prints so a replacement is never unexplained.

     INSERTIONS ARE EXEMPT in both directions, deliberately: a proposed new
     clause's id exists only on the proposal, so an edit to it is layered work
     on ground the insertion provides — superseding the insertion would delete
     the ground the edit stands on. Both stay, and the paper's per-clause tag
     list (part A of the same work order) draws them honestly. */
  const rivals = ch.changeType === 'insertClause' ? [] :
    c.changes.filter(x => x && x !== ch && x.id !== ch.id && x.clauseId === ch.clauseId && x.status === 'pending'
      && x.changeType !== 'insertClause');
  /* ---- THE LAYERED REDLINE (Young ruled 13 Sep 2026 — "the Large option") ----
     Two of the three things a filing can meet on a contested clause are NOT
     rivals, and the 15 Aug rule above treated all three alike:

     · WRITTEN ON TOP. A counter measured against THEIR proposal — its oldText
       IS their newText, which is what negoMeasuredAlike already tells apart
       from a rival — accepts the shape of their redraft and moves parts of it.
       It STACKS: their ask is PARKED (`countered`, `counteredBy`), stays on the
       table under ours, keeps its wording and its fingerprint, and TRAVELS.
       The pair is decided together in negoResolve: accepting ours answers
       theirs; refusing ours puts theirs back exactly as it stood.
     · A WHOLESALE REPLACEMENT. When the marks would outnumber the words
       (redlineWholesale — a comparison of two lengths, not a percentage), the
       filing is a BUNDLE: every live ask on the clause, both sides', is parked
       under it at once. Accept and every one is answered by that press; refuse
       and every one comes back as it stood — including one that was itself
       parked under an earlier counter, which goes back UNDER it, not onto the
       table. `bundle` records what each was, so the refusal can put it back.
     · A RIVAL, measured against the same text — the playbook pass, Prepare
       redlines, Copilot's batch filing, the Word round trip, a second edit of
       the standing clause — still supersedes, exactly as it has since 15 Aug.
       Those state our standards; they do not answer their draft. Leaving them
       alone IS the requirement.

     The rule keys on MEASUREMENT and on SIZE, never on who is filing or how:
     Copilot writing into the box and a person retyping the paragraph produce
     the same texts, so there is one rule for both and Copilot has no special
     case. Insertions stay exempt both ways, for the reason given above. */
  /* WRITTEN ON TOP means measured against THEIR live ask: the draft's oldText
     is that ask's newText. Our own earlier ask on the clause is a restatement
     of our own position — the same-round one is folded above as a revision,
     another round's keeps the 15 Aug rule (superseded, never parked). A filing
     measured against the STANDING text is a rival however large it is: the
     playbook pass, Prepare redlines, Copilot's batch and the Word round trip
     all measure that way and all keep superseding (the brief's own wall). */
  const theirsLive = x => x && x.authorSide !== side;
  const rivalsTheirs = rivals.filter(theirsLive);
  const rivalsOurs = rivals.filter(x => !theirsLive(x));
  const onTop = (ch.changeType === 'modify' && oldText)
    ? rivalsTheirs.find(r => String(r.newText == null ? '' : r.newText) === oldText) || null : null;
  /* Every ask already parked on the clause, either side's — under our earlier
     counter, or under theirs. A replacement takes them all. */
  const parked = !onTop ? [] :
    c.changes.filter(x => x && x !== ch && x.id !== ch.id && x.clauseId === ch.clauseId && x.status === 'countered'
      && x.changeType !== 'insertClause');
  const wholesale = !!onTop && typeof window !== 'undefined' && typeof window.redlineWholesale === 'function'
    && redlineWholesale(oldText, newText);
  if (wholesale){
    const all = rivals.concat(parked).slice().sort((a, b) => (a.seq || 0) - (b.seq || 0));
    ch.replacement = true;
    /* `was` is what the refusal puts back — and for an ask that was itself
       parked, WHOM it was parked under, so it goes back under that counter
       rather than onto the table. */
    ch.bundle = all.map(x => ({ id: x.id, was: x.status, counteredBy: x.counteredBy || null }));
    for (const x of all){ x.status = 'countered'; x.counteredBy = ch.id; x.counteredAt = at; }
    /* The word on the card names the ask this was written on. */
    ch.counterOf = onTop.id;
    if (window.logAudit && !opts.quiet) logAudit(c, 'Negotiation',
      `#${ch.id} replaces the clause on ${ch.clauseLabel || ch.clauseId} — ${all.map(x => '#' + x.id).join(', ')} ` +
      `parked under it as one bundle; accepting #${ch.id} answers them all, refusing it puts every one back as it stood`);
  } else if (onTop){
    ch.counterOf = onTop.id;
    ch.bundle = [{ id: onTop.id, was: 'pending', counteredBy: null }];
    onTop.status = 'countered'; onTop.counteredBy = ch.id; onTop.counteredAt = at;
    if (window.logAudit && !opts.quiet) logAudit(c, 'Negotiation',
      `#${ch.id} is written on #${onTop.id}'s wording on ${ch.clauseLabel || ch.clauseId} — ` +
      `#${onTop.id} stays on the table under it; the pair is decided together`);
  }
  /* What still steps down under the 15 Aug rule: nothing under a replacement
     (it took every live ask into its bundle); under a stack, our own asks from
     another round; otherwise every rival, as before. Where one of ours was
     itself a counter, what it parked is re-parked under the new change rather
     than left pointing at a superseded id. */
  const stepDown = wholesale ? [] : (onTop ? rivalsOurs : rivals);
  for (const r of stepDown){
    if (!Array.isArray(r.bundle) || !r.bundle.length) continue;
    const have = new Set((ch.bundle || []).map(b => b && b.id));
    ch.bundle = (ch.bundle || []).concat(r.bundle.filter(b => b && !have.has(b.id)));
    for (const x of negoParkedUnder(c, r.id)){ x.counteredBy = ch.id; x.counteredAt = at; }
    if (!ch.counterOf) ch.counterOf = r.counterOf || null;
  }
  if (stepDown.length){
    const rivals = stepDown;
    const localSide = (typeof window !== 'undefined' && window.PORTAL_MODE) ? 'counterparty' : 'owner';
    /* Read BEFORE the supersession: unsent is a fact about pending asks. */
    const unsentHere = new Set((typeof negoUnsentAsks === 'function'
      ? negoUnsentAsks(c, localSide) : []).map(x => x.id));
    const newest = rivals.slice().sort((a, b) => (a.seq || 0) - (b.seq || 0)).pop();
    for (const r of rivals){
      r.status = 'superseded';
      r.supersededBy = ch.id;
      r.supersededAt = at;
      /* THE OWNER IS TOLD when an arrival set aside their own internal work —
         a draft they never sent was not answered by this counter, it was
         overtaken, and silence here is the "product asserting something the
         person did not do" class of fault. A sent ask needs no notice: the
         counter IS the reply, and the card says so. */
      if (r.authorSide === localSide && side !== localSide && unsentHere.has(r.id)
          && typeof window !== 'undefined' && window.toast)
        toast(i18t('ng_draft_superseded', { old: r.id, label: r.clauseLabel || r.clauseId }), 'warn');
    }
    if (!ch.counterOf) ch.counterOf = newest ? newest.id : null;
    if (window.logAudit && !opts.quiet) logAudit(c, 'Negotiation',
      `#${ch.id} supersedes ${rivals.map(x => '#' + x.id).join(', ')} on ` +
      `${ch.clauseLabel || ch.clauseId} — one proposal on the table; the earlier ` +
      `wording stays on the record with its fingerprint`);
  }
  return ch;
}
async function negoFileChange(c, draft, opts = {}){
  /* ---- THE REASON IS THIS ATTEMPT'S (Deep Check R12-3, 30 Nov 2026) ---- negoLastRefusal was written by each
     refusal and never cleared, so a caller reading it after a null was handed a reason left over from another
     contract or an earlier attempt — and wrote it into the record. Cleared at the door of every filing and decision. */
  negoRefusalClear();
  /* ---------- AN EXECUTED CONTRACT TAKES NO NEW CHANGES ----------
     The signed door in negoResolve refused to DECIDE on an executed contract
     and this refused nothing at all, so the product's real rule was: you may
     not rule on a change to a signed agreement, but you may author one. MK-248
     was reported Executed with a live Save change bar on its clause body, and
     it filed.

     What that costs is not a stray record. negoCommitBody rewrites c.body — the
     text the seal was computed over — while execution.html keeps the wording
     that was actually signed, so an edit here walks the live document away from
     the sealed evidence in silence. Afterwards verifySeal reports a break on a
     contract nobody tampered with, or the screen shows wording the evidence
     does not contain. Either way the seal stops meaning what it says, and the
     seal is the whole claim.

     GUARDED AT THE FUNNEL, NOT AT THE CALLERS. negoEditClause, negoInsertClause
     and negoDeleteClause all arrive here; the fourth caller written next year
     will too, and it inherits this without knowing it needs to. Before
     negoInit, because a refusal must not leave initialisation behind as its
     only trace. */
  if (negoWordingFrozen(c)){
    /* ---- QUIET MEANS QUIET, AND THE REASON GOES BACK TO THE CALLER ----
       opts.quiet guarded only logAudit, so this drew a red box even from the
       BACKGROUND POLLER — applyResponse reaches both this and negoResolve with
       quiet:true for exactly this reason and never got it. An owner working
       anywhere in the app got a refusal about a contract they were not looking
       at: the negoSignalReady fault, which this rulebook records as unique and
       is not.
       And the reason is REMEMBERED rather than only shouted, because the
       caller's own message for this case said the wording "does not match any
       clause" — a different and untrue diagnosis, whose stated remedy (fix the
       clause reference) cannot work. The clause matched perfectly; the contract
       is locked because somebody has signed. */
    const why = negoRefuse(negoExecuted(c) ? 'ne_executed_amend' : negoHandedOver(c) ? 'ne_handed_over' : 'ne_signed_frozen');
    if (!opts.quiet && !opts.refusalQuiet) negoRefusalSpoke(why, 'err');
    return null;
  }
  /* ---- A NEW AGREEMENT NOT READ YET TAKES NO CHANGE (owner, 1 Dec 2026: "never skip a process") ----
     The doors are shut by negoMayStart; this is the same rule at the funnel, so a change filed by any caller (Jambo's
     work, the Playbook's drafts, a door added next year) waits for the read too — before negoInit, leaving nothing */
  if (typeof window !== 'undefined' && typeof window.contractReadOwed === 'function' && window.contractReadOwed(c)){
    const why = negoRefuse('ng_start_unread');
    if (!opts.quiet && !opts.refusalQuiet) negoRefusalSpoke(why, 'warn');
    return null;
  }
  negoInit(c);
  const side = opts.side === 'owner' ? 'owner' : 'counterparty';
  /* ---------- STARTING WORK CLAIMS THE NEGOTIATION ----------
     The first change filed on our side opens a desk and records who opened it.
     HERE, in the funnel, for the reason the executed-contract guard above gives
     in its own words: negoEditClause, negoInsertClause and negoDeleteClause all
     arrive here, and so do the routes that skip the wrappers entirely — the
     Copilot shortcut in js/core.js, both playbook entrances and the Word
     round-trip. A claim written into any one of those would be a claim the
     other four never make.

     Quiet by design, and it never refuses: filing a redline is the act the
     person meant to perform, and stage 1 of this feature stamps a name without
     changing what anybody may do.

     MADE AT THE PUSH, NOT HERE (bug log, 10 Oct 2026): claimed at the top, a
     change that one of the guards below then REFUSED (no-op, empty insertion,
     a rename, the clause lock) still handed the desk to whoever pressed. The
     claim is made just before the change is pushed — see deskStampOnFile. An
     unclaimed contract has no desk, and no desk refuses nobody, so moving it
     changes no refusal. */
  /* ---------- THE OTHER SIDE MAY NOT RENAME OUR CLAUSES ----------
     Owner-ruled 29 Aug 2026. The rename shipped on 28 Aug with no rule about
     seats, and their page mounts the same panel ours does, so until now they
     could propose a new name for a clause of ours.

     A CLAUSE'S NAME IS HOW THE AGREEMENT IS CITED — "subject to Clause 9" —
     and the numbering and the cross-references are ours to keep coherent. What
     is NOT narrowed, and this is the whole width of the rule: their right to
     propose new WORDING is untouched, they still see a rename we propose, and
     they still accept or refuse it like any other change.

     NAMING A CLAUSE THEY ARE PROPOSING IS NOT RENAMING ONE OF OURS, so the
     guard is on `modify` alone. An insertClause carries the heading of a clause
     that does not exist yet; refusing that would leave them able to propose a
     new clause and unable to call it anything.

     AT THE FUNNEL, for the reason the two guards around it already give: the
     Copilot shortcut in core.js, both playbook entrances, the Word round-trip
     and an inbound link all reach this function without passing any screen.
     The name box also stands down on their seat — a control whose only outcome
     is a refusal is furniture — but that is the SIGN and this is the WALL.

     IT DROPS THE RENAME AND KEEPS THE EDIT, rather than refusing the filing:
     the wording they typed is a legitimate ask and throwing it away to punish a
     field they cannot even be shown would cost them work they meant to do. */
  if (side === 'counterparty' && draft && draft.changeType === 'modify'
      && draft.headingText != null) draft = { ...draft, headingText: null };
  /* ---------- AND WHERE THE RULE IS ON, IT REFUSES HERE ----------
     THE LOCK, not the sign. js/views/negotiation.js stops OFFERING the verbs to
     somebody who is only reading, and that is the right thing for a screen to
     do — but a hidden button is a decision about pixels. The side doors this
     codebase already names in its own map (the Copilot shortcut in core.js,
     both playbook entrances, the Word round-trip, an inbound link) reach this
     function without passing any screen at all, and a rule they can walk around
     is decoration.

     An unclaimed contract has no desk, and no desk refuses nobody, so the
     rule never refuses the act that will create the desk (the claim itself
     is made at the push, below).

     OUR SIDE ONLY. The counterparty's own proposals arrive through here too and
     have nothing to do with who sits at our desk; their wall is the transport,
     which is a different mechanism. deskMayRedline answers true in PORTAL_MODE
     for the same reason. */
  if (side === 'owner' && window.deskBlockMessage){
    let why = null;
    try{ why = deskBlockMessage(c); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoFileChange (1)', _); why = null; }
    if (why){
      /* ---- REMEMBERED AND QUIET, LIKE EVERY GUARD BESIDE IT (Deep Check R13-2, 30 Nov 2026) ---- it toasted even
         on a quiet filing and kept no reason, so one press of a batch door (Prepare redlines) raised a red box per
         proposal and the caller asking "why not?" was handed nothing. The lead's name rides the reason. */
      const lead = (window.deskLead && deskLead(c)) || { name: '' };
      const said = negoRefuse('dk_block_redline', { who: lead.name });
      /* an admin is offered the desk rule's own drawer (piece 20) */
      const rule = (window.isAdmin && isAdmin() && window.openSettingsAt)
        ? { action: { label: i18t('sc_rule_desk'), onClick: () => openSettingsAt('company', 'desk') } } : undefined;
      /* `refusalQuiet` (R13-2): a batch door hushes the refusal's box and says it once itself, while each filing it
         makes still writes its own line in the history — `quiet` would silence that line too. */
      if (!opts.quiet && !opts.refusalQuiet) negoRefusalSpoke(said || why, 'err', rule);
      return null;
    }
  }
  const author = String(opts.author || (side === 'owner'
    ? ((window.currentUser && window.currentUser()?.name) || 'This workspace')
    : (c.counterparty || 'The counterparty'))).trim();
  /* WHO, BY ID AS WELL AS BY NAME (bug log, 27 Oct 2026): a name changes; "is this mine to discard" asks the id
     first (negoMayDiscard), so a rename does not take a person's own drafts away from them. Our side only,
     and only where the funnel named the author itself; it stays home (the payload is an allow-list). */
  const authorId = (side === 'owner' && !opts.author && window.currentUser && window.currentUser()?.id)
    ? String(window.currentUser().id) : null;
  /* ---- WHO ACTUALLY TYPED IT, WHEN THAT IS NOT WHO IT IS FROM ----

     The workbench is one component with a side flag, so the owner's
     "Counterparty View" is not a preview of their seat — it IS their seat, and
     anything filed from it was recorded in the counterparty's name with
     nothing anywhere saying otherwise. An owner could produce a fingerprinted,
     hash-chained record of the other side asking for something they never
     asked for. On a product whose whole worth is that the negotiation record
     is trustworthy evidence, that is the one thing it must not be able to do
     quietly.

     Entering a change on their behalf is a REAL need — they email a marked-up
     PDF and somebody types it in — so it is not forbidden. It is stamped.

     WORKED OUT HERE, IN THE FUNNEL, AND BY DEFAULT. Every genuine inbound
     route already says where it came from: applyResponse and
     applyNegoProposals set `via` to their link, the Word round-trip to the
     returned file, and the counterparty's own page runs in PORTAL_MODE. So a
     counterparty-side change with no origin, filed on a logged-in workspace,
     was typed by the person sitting there. Defaulting to honesty means a
     future caller that forgets to declare itself gets stamped rather than
     getting anonymity — the failure lands on the safe side. */
  const enteredBy = (side === 'counterparty'
      && !(typeof window !== 'undefined' && window.PORTAL_MODE)
      && !opts.via
      && !opts.enteredBy0
      && (window.currentUser && window.currentUser()?.name))
    ? String(window.currentUser().name).trim()
    : (opts.enteredBy || null);
  const at = opts.at || (window.nowISO ? window.nowISO() : new Date().toISOString());
  const roundN = opts.roundN != null ? opts.roundN : negoRound(c);

  const oldText = String(draft.oldText == null ? '' : draft.oldText);
  const newText = String(draft.newText == null ? '' : draft.newText);
  /* ALIGNED ON LINES FIRST where the engine offers it. A clause is rarely one
     sentence — it is a heading, numbered sub-clauses and lettered
     sub-paragraphs — and aligning words across the whole of it lets the diff
     match "(a)" against an "(a)" three lines away. The reconstruction is exact
     either way; the difference is that the line-aware walk reports the two
     sub-paragraphs nobody touched as untouched, instead of striking them out
     and re-inserting them verbatim.

     This is decided HERE, at the moment of filing, because the ops are the
     record: every later render reads them back rather than re-deriving them,
     so a bad alignment saved now is a bad redline for the life of the change. */
  const ops = (draft.changeType === 'modify' && (window.redlineOpsStructured || window.redlineOps))
    ? (window.redlineOpsStructured ? redlineOpsStructured(oldText, newText) : redlineOps(oldText, newText))
    : draft.changeType === 'insertClause' ? [{ op: 'ins', text: newText }]
    : [{ op: 'del', text: oldText }];

  /* ---- AN INSERTION WITH NO WORDING PROPOSES NOTHING (owner-reported 9 Sep
     2026, off a memo carrying three rows that read "New clause added —" with
     nothing after the dash) ----
     A clause is its words. An insertion whose body comes back empty — a model
     that answered with nothing, a paste the sanitiser had nothing to keep —
     files a change with a name and no wording: it draws as a heading over
     blank paper, it asks the other side to accept nothing, and it carries a
     fingerprint over an empty string for the life of the negotiation.

     IN THE FUNNEL, because the wrappers are not where guards live: the clause
     library, the playbook's two entrances, Copilot's apply and the Word round
     trip all arrive here without knowing they need to. It is the same refusal
     the no-op guard below already makes for a modify that changes nothing —
     one rule, two shapes of nothing — and it answers null, which every caller
     already handles.

     THE HEADING IS NOT ENOUGH ON ITS OWN, and that is the whole of the report:
     all three rows carried a heading ("Governing law") and no body. */
  /* …and SAYS SO (Deep Check R12, fresh eyes): with no reason left behind, their link's empty clause was recorded
     as "could NOT be matched to a clause". */
  if (draft.changeType === 'insertClause' && !String(newText || '').trim()){ negoRefuse('ne_insert_empty'); return null; }

  /* A no-op produces NO record. Saving a clause you looked at and did not
     change must not file a fingerprint against it — an index full of empty
     changes is an index nobody reads.

     UNLESS THE FORMATTING MOVED. The ops are a diff over the TEXT projection,
     and bold, italics, underline and list wrapping do not change the text — so
     for years a formatting-only edit was indistinguishable from no edit at
     all, and File change refused it with a toast nobody saw. The rich forms
     are compared here (canonicalRich: "formatting is part of the document"),
     and an edit whose words are unchanged but whose markup differs from the
     round baseline files as a real change, flagged `formattingOnly` so every
     renderer can say what kind of ask it is. Equal rich forms still refuse —
     that is the true no-op this guard has always existed for. */
  /* ---- THE FOLD BELONGS TO THE SEAT (Deep Check R14-2, R14-3, 30 Nov 2026) ---- with the desk rule on, a contributor
     revised the LEAD's own unsent draft in place (no suggestion stamp, carried by the lead's next send as the lead's
     own), and a colleague whose only seat is an open review filed brand-new changes the server then refused. The desk
     says which live change this filing may revise (deskFoldOf); where it may revise none, a contributor's wording
     files as a suggestion of its own, and the review seat is told why here, before anything is written. */
  const slot = c.changes.filter(x => x.clauseId === draft.clauseId
    && x.status === 'pending' && x.authorSide === side && x.roundN === roundN);
  let fold = { live: slot[0] || null };
  try{ if (window.deskFoldOf) fold = deskFoldOf(c, side, slot) || fold; }catch(_){ globalThis.hatiQuiet?.('negotiation:negoFileChange (2)', _); fold = { live: slot[0] || null }; }
  if (fold.refuse){
    const lead = (window.deskLead && deskLead(c)) || { name: '' };
    const why = negoRefuse(fold.refuse, { who: lead.name });
    if (!opts.quiet && !opts.refusalQuiet) negoRefusalSpoke(why, 'err');
    return null;
  }
  const live = fold.live || null;
  /* ---------- AND WHETHER THE HEADING MOVED (owner-asked 28 Aug 2026) ----------
     A rename is proposed through the SAME funnel and the same record: nothing
     new is minted, `headingText` is the field insertClause has always carried,
     and every guard above — the executed-wording freeze, the desk rule, the
     review gate — applies to it without knowing it needs to.

     NULL MEANS THE FILING SAYS NOTHING ABOUT THE HEADING, which is what every
     caller that predates this passes and is why no existing route changes
     behaviour. A heading equal to the one the clause already carries is stored
     as '' rather than as itself: it is not a rename, and storing it would leave
     a record claiming one.

     THE TEST IS WHETHER THIS FILING MOVES WHAT THE RECORD SAYS, not merely
     whether it differs from the clause. Typing the original heading back over
     a pending rename is a genuine revision — the record has to stop claiming a
     rename — and measuring against the clause alone would have made it a no-op
     and left the stale rename standing. */
  const headStands = draft.changeType === 'modify'
    ? negoStandingHeading(c, draft.clauseId) : '';
  const headAsk = draft.changeType !== 'modify' ? null
    : draft.headingText == null ? null
    : (String(draft.headingText).trim() === headStands ? '' : String(draft.headingText).trim());
  const headingMoved = headAsk != null
    && headAsk !== String((live && live.headingText) || '').trim();
  /* What is written onto the record. A modify uses the normalised reading
     above; every other kind keeps the raw field it always did. */
  const headingText = draft.changeType === 'modify' ? headAsk
    : (draft.headingText != null ? String(draft.headingText) : null);

  let formattingOnly = false;
  const bodyNoop = !!(draft.changeType === 'modify' && window.redlineIsNoop && redlineIsNoop(ops));
  if (bodyNoop){
    formattingOnly = _negoFormattingMoved(c, draft, live);
    /* ---- A HEADING RENAME JOINS THE FORMATTING-ONLY EXEMPTION ----
       It is a real change with no-op body ops, so without this the guard that
       stops a clause somebody merely LOOKED at filing a fingerprint would
       swallow it.
       BOTH HALVES ARE REQUIRED, and the second is what keeps this consistent
       with the wording beside it: the filing must MOVE what the record says
       about the heading, and the record must still be proposing one
       afterwards. So typing the original name back over a pending rename is
       refused with "nothing changed" — exactly as typing the original WORDING
       back over a pending edit already is — rather than leaving a change on the
       column that proposes nothing at all. Taking a rename back is Withdraw,
       which is the verb for it and is on the card. */
    const proposesHeading = headAsk != null ? !!headAsk : !!(live && live.headingText);
    if (!formattingOnly && !(headingMoved && proposesHeading)){ negoRefuse('ce_nothing_changed'); return null; }
  }
  /* ---- WHAT THE RECORD SAYS ABOUT ITSELF WHERE NOBODY WROTE A SUMMARY ----
     A rename with no wording change must not read "Wording changed — …": that
     is the record stating something untrue about the clause, quietly, for the
     life of the negotiation. English, like every other stamped string here. */
  const headLine = `“${headStands || '—'}” → “${(headAsk || headStands) || '—'}”`;
  const autoSummary = bodyNoop
    ? (formattingOnly
        ? (headingMoved ? `${NEGO_FMT_ONLY_SUMMARY}; heading ${headLine}` : NEGO_FMT_ONLY_SUMMARY)
        : `Heading changed — ${headLine}`)
    : (headingMoved
        ? `${negoSummariseOps(draft.changeType, ops, oldText, newText)}; heading ${headLine}`
        : negoSummariseOps(draft.changeType, ops, oldText, newText));

  /* ---- A REVISION THAT PROPOSES WHAT THE DRAFT ALREADY PROPOSES IS NOTHING
     (A12, 11 Sep 2026) ----
     The no-op guard above measures against the clause AS IT STANDS, so filing
     the very wording a pending draft of ours already carries used to pass it
     and fold as a revision — a revisions[] entry identical to the draft it
     revises, a new fingerprint over the same words, and nothing on the column
     any different. "Prepare redlines" pressed twice met exactly that, and the
     guard belongs here rather than in that caller for the reason every guard
     in this function is here: the review window's own button and the clause
     editor's Copilot card reach the same fold. Same words, same markup where
     any was supplied, and a heading that does not move: nothing changed. */
  if (live && String(live.newText || '') === String(newText || '')
    && (draft.bodyHtml == null || String(live.bodyHtml || '') === String(draft.bodyHtml))
    && (headingText == null || String(live.headingText || '') === String(headingText))){ negoRefuse('ce_nothing_changed'); return null; }
  if (live){
    /* A revision: same slot, new content, new link in the chain. The previous
       wording is pushed onto revisions[] with its hash intact, which is what
       makes "recover the wording as it stood two revisions ago" a read rather
       than an archaeology exercise. */
    live.revisions = Array.isArray(live.revisions) ? live.revisions : [];
    live.revisions.push({ seq: live.seq, hash: live.hash, hashV: live.hashV,
      prevChangeHash: live.prevChangeHash, clauseId: live.clauseId, changeType: live.changeType,
      oldText: live.oldText, newText: live.newText, author: live.author,
      createdAt: live.createdAt, ops: live.ops, bodyHtml: live.bodyHtml,
      summary: live.summary,
      /* And the three the fold below rewrites without recording (27 Sep
         2026), so a Discard of an unsent revision can put the wording on the
         table back EXACTLY — see negoRetractDraft. Absent on every revision
         filed before; a restore then leaves those three as they stand. */
      headingText: live.headingText, formattingOnly: !!live.formattingOnly,
      revisedBy: live.revisedBy || null, revisedAt: live.revisedAt || null });
    live.changeType = draft.changeType;
    live.oldText = oldText;
    /* A REVISION IN WORDS ALONE DROPS THE OLD MARKUP (the owner's list, 27 Sep
       2026). Where new words arrived with no formatted body, the old body was
       kept beside them, so the record said one thing in its text and another
       in its markup and the paper drew the stale one. The markup is kept only
       where the words did not move. */
    const wordsMoved = String(live.newText || '') !== String(newText || '');
    live.newText = newText;
    if (draft.bodyHtml != null) live.bodyHtml = draft.bodyHtml;
    else if (wordsMoved) delete live.bodyHtml;
    live.headingText = headingText != null ? headingText : live.headingText;
    live.ops = ops;
    /* Recomputed on every revision: a formatting-only ask revised into a
       wording change stops being formatting-only, and the flag must follow. */
    live.formattingOnly = formattingOnly;
    live.createdAt = at;
    live.updatedAt = at;
    /* ---------- WHO ACTUALLY WROTE THE WORDING THAT IS THERE NOW ----------
       A revision keeps the change's id, its slot and its AUTHOR — the ask is
       still the person's who raised it. What it did not keep was any record on
       the change itself of who had rewritten it, so a colleague reviewing a
       redline could open the clause, retype it, and the card would go on
       attributing their words to the original author. The audit line named them
       correctly; the thing anybody actually looks at did not.

       That matters most in exactly the case it was found in: an internal
       reviewer correcting the wording they are being asked to clear. "Who wrote
       this" is not a detail on a document heading for signature.

       Recorded HERE, in the funnel, so every route inherits it — the direct
       edit, the clause library, Copilot, the playbook and the Word round-trip
       all arrive at this line without knowing they need to.

       CLEARED when the author revises their own ask again: the wording is
       theirs once more, and a stale "revised by" would be a claim about the
       present that stopped being true. */
    const sameHand = (authorId && live.authorId) ? String(authorId) === String(live.authorId) : String(author) === String(live.author);
    if (!sameHand){
      live.revisedBy = author;
      live.revisedAt = at;
      if (authorId) live.revisedById = authorId; else delete live.revisedById;
    } else {
      delete live.revisedBy;
      delete live.revisedAt;
      delete live.revisedById;
    }
    live.summary = String(opts.summary || '').trim() || autoSummary;
    await negoIssue(c, live, { revisionOf: live.revisions[live.revisions.length - 1].hash });
    if (window.logAudit) logAudit(c, 'Negotiation',
      `#${live.id} revised by ${author} — “${live.summary}” on ${live.clauseLabel || live.clauseId};` +
      ` revision ${live.revisions.length + 1}, fingerprint ${live.hash},` +
      ` chained onto ${negoShortHash(live.prevChangeHash)} — the previous wording remains on the record`);
    return live;
  }

  const cl = negoClauseById(c, draft.clauseId);
  const ch = {
    id: negoNextId(c),
    clauseId: draft.clauseId,
    changeType: draft.changeType,
    oldText, newText,
    bodyHtml: draft.bodyHtml || null,
    headingText: headingText || null,
    afterClauseId: draft.afterClauseId || null,
    ops,
    hash: null, hashV: NEGO_HASH_V, prevChangeHash: null, seq: 0,
    revisions: [],
    status: 'pending',
    author, authorSide: side,
    ...(authorId ? { authorId } : {}),
    /* Null on everything that genuinely came from them — see above. Set only
       when somebody on this workspace typed it wearing their hat. */
    enteredBy: enteredBy || null,
    createdAt: at, updatedAt: at,
    roundN,
    formattingOnly,
    clauseLabel: draft.clauseLabel || negoClauseLabel(cl) || null,
    summary: String(opts.summary || '').trim() || autoSummary,
    note: opts.note || null,
    /* WHY THE ASKER ASKED, IN THEIR OWN WORDS — and deliberately not `note`.
       `note` is provenance: "Copilot — Simplify", written by the
       tool that produced the wording, and it is an internal aside that has
       never crossed the table (f143 holds that line). A reason is the opposite
       kind of thing: a person explaining what they wanted, written to be read
       by the other side. Putting them in one field would either leak which
       clauses a model drafted or silence the reasons — one field cannot mean
       both. */
    why: String(opts.why || '').trim() || null,
    thread: [],
    needsReview: !!draft.needsReview,
    needsReviewWhy: draft.needsReviewWhy || null,
  };
  /* ---- A SUGGESTION SETS NOTHING ASIDE (Deep Check R13-1, 30 Nov 2026) ----
     A contributor's filing is a suggestion (stamped below): it stays in our draft and touches nothing else until the
     lead adopts it — their ask stays on the table for the lead to answer (setting it aside IS answering, and the
     server refuses that from a contributor), and our own sent ask stays as it stood. The adoption takes the table. */
  const suggesting = !!(window.deskFilingIsSuggestion && (() => { try{ return deskFilingIsSuggestion(c, side); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoFileChange (3)', _); return false; } })());
  if (!suggesting) negoTakeTable(c, ch, side, at, opts);
  await negoIssue(c, ch);
  /* ---- THE SEAT DECIDES (4 Oct 2026) ----
     A change filed by somebody holding a CONTRIBUTOR's seat is a SUGGESTION:
     it stays in our draft, where they wrote it, and stays out of every send
     until the lead adopts it. Stamped HERE for the reason the two guards at
     the top of this function give in their own words and deskClaimOnFile
     repeats — the clause editor, the clause library, Copilot's shortcut, both
     playbook entrances and the Word round-trip all arrive here, and a stamp
     written at any one of those would be a stamp the other five never make.

     BEFORE THE PUSH, so a change is never on the record for an instant
     unstamped: deskSuggestedIds reads c.changes, and a payload built in that
     instant would carry wording the lead had not seen.

     IT REFUSES NOTHING AND SAYS NOTHING. deskStampOnFile answers null wherever
     the desk rule is off, no desk is open, nobody is signed in, or this person
     holds the lead's seat — which is every workspace until an admin switches
     the desk rule on. */
  if (window.deskClaimOnFile){ try{ deskClaimOnFile(c, side); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoFileChange (4)', _);} }
  try{ if (window.deskStampOnFile) deskStampOnFile(c, side, ch); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoFileChange (5)', _);}
  c.changes.push(ch);
  /* ---- AND IF COPILOT PROPOSED THIS WORDING, THE RECORD SAYS SO (idea 22) ----
     SETTLED AT THE FUNNEL, NOT AT THE PRESS. Every door that files a change
     arrives here — the clause editor, the playbook rail, the Word round trip,
     the caller written next year — so a Copilot proposal that reached the
     agreement is marked without any of them knowing they had to mark it. It is
     the same reasoning the two guards at the top of this function are written
     under, applied to a record rather than to a refusal.

     OUR SIDE ONLY. The proposals are recorded by OUR clause editor against OUR
     clauses; a change arriving from the counterparty on the same clause is
     their wording, and letting it settle one of ours would mark a proposal
     nobody here took as taken.

     IT WRITES NOTHING WHERE THERE IS NOTHING TO SETTLE (aiTraceSettle reads the
     list and returns null on a contract that has never met Copilot), and it is
     read through window because this file is loaded on stages that do not carry
     js/aitrace.js — the ES-module rule. */
  try{ if (side === 'owner' && window.aiTraceSettle)
    aiTraceSettle(c, { clauseId: ch.clauseId, bodyHtml: ch.bodyHtml, changeId: ch.id, by: author }); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoFileChange (6)', _);}
  if (window.logAudit && !opts.quiet) logAudit(c, 'Negotiation',
    `#${ch.id} proposed by ${author} in round ${roundN} — “${ch.summary}”` +
    ` on ${ch.clauseLabel || ch.clauseId} · fingerprint ${ch.hash}` +
    `${side === 'counterparty' && !enteredBy ? ' (the counterparty\'s wording, recorded in their name)' : ''}` +
    /* The trail must never read as "they asked for this" when somebody here
       typed it. It names both parties to the act: whose ask it is, and whose
       hands entered it. */
    `${enteredBy ? ` — ENTERED BY ${enteredBy} on behalf of ${author}, not received from them` : ''}` +
    `${opts.via ? ` · received via ${opts.via}` : ''}`);
  return ch;
}

/* ---------- the three change types, as callable edits ---------- */

/* An edit to one clause's body, arriving as RICH content from the editor. The
   comparison is against the ROUND BASELINE, not against the working document,
   so re-editing a clause twice in one turn produces one change measuring the
   whole distance travelled rather than two measuring halves of it. */
async function negoEditClause(c, clauseId, newBodyHtml, opts = {}){
  negoRefusalClear();   // this attempt's reason only (Deep Check R12-3)
  negoInit(c);
  /* NOT the round baseline — the clause as it currently stands, which is what
     the editor was seeded from and therefore what this edit is an edit OF. See
     negoClauseNowById; on a clause with nothing adopted the two are one text. */
  const cl = negoClauseNowById(c, clauseId);
  if (!cl) return null;
  const body = window.sanitizeRich ? sanitizeRich(newBodyHtml) : String(newBodyHtml || '');
  const newText = window.richToText ? richToText(body) : '';
  /* ---- A FRONT-MATTER EDIT MAY NOT CHANGE WHAT THE CLAUSES ARE ----
     A heading pasted into the recital is a NEW CLAUSE as far as the model is
     concerned, and the agreement would re-segment under a reader who was
     correcting a party's name. clauseReplaceFront measures exactly that and
     refuses; the trial is run HERE, at the door, so the reader is told in words
     at the moment they press rather than having the change file, travel, and
     then quietly fail to apply when the round closes. Measured against the
     ROUND BASELINE, because that is what negoBuildBody replays from. */
  if (negoIsFrontId(clauseId) && window.clauseReplaceFront){
    let ok = null;
    try{ ok = clauseReplaceFront(negoBaseBody(c), body); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoEditClause', _); ok = null; }
    if (ok == null){
      const why = negoRefuse('ne_front_restructures');
      if (!opts.quiet && !opts.refusalQuiet) negoRefusalSpoke(why, 'err');
      return null;
    }
  }
  /* ---- THE HEADING RIDES WITH THE WORDING (owner-asked 28 Aug 2026) ----
     One editor, one press, one record: the heading is part of the clause the
     reader opened, so renaming it is not a second act with a second door. An
     ABSENT opts.headingText says nothing about the heading, which is what
     every caller written before this passes — so the playbook, the Word round
     trip, Copilot and the clause library all file exactly as they did. */
  /* ---- WRITTEN ON TOP OF THEIR ASK (Young ruled 13 Sep 2026) ----
     The clause editor seeds from THEIR pending proposal, so what the reader
     edited is that proposal, not the clause as it stands — and `oldText`
     records what a change was measured against. A caller that says which ask
     it wrote on (`opts.onTop`, the change's id) has this measured against that
     ask's wording; the funnel then reads the difference as a stack rather than
     a rival (negoMeasuredAlike), parks the ask underneath and keeps its marks.
     Only a live ask on THIS clause qualifies; anything else measures against
     the standing text exactly as before, so every caller that does not pass it
     files as it always did. */
  const all = Array.isArray(c.changes) ? c.changes : [];
  /* A live ask: pending — or PARKED under a pending counter of the filer's
     own side, so a revision of that counter keeps measuring against the ask
     it stands on. */
  const liveAsk = x => x && x.id === opts.onTop && x.clauseId === clauseId && !x.withdrawn
    && x.changeType !== 'insertClause'
    && (x.status === 'pending' || (x.status === 'countered'
      && all.some(t => t && t.id === x.counteredBy && t.status === 'pending' && t.authorSide === (opts.side === 'owner' ? 'owner' : 'counterparty'))));
  const on = opts.onTop ? all.find(liveAsk) : null;
  const from = on ? String(on.newText == null ? '' : on.newText) : cl.text;
  return negoFileChange(c, { clauseId, changeType: 'modify',
    oldText: from, newText, bodyHtml: body,
    headingText: opts.headingText == null ? null : String(opts.headingText),
    clauseLabel: negoClauseLabel(cl) }, opts);
}
/* A BLANK FILLED ON A NEGOTIATED PAPER (owner, 13 Nov 2026, f1033): the paper's answers to one clause, filed as OUR
   change through the one door and saved — the save is here, never on the desk that collected them (f563: the desk reads,
   it does not write). Quiet: the caller says a refusal once for every clause (negoLastRefusal). */
async function negoFileFilledClause(c, clauseId, bodyHtml, note, fill){
  const ch = await negoEditClause(c, clauseId, bodyHtml, { side: 'owner', quiet: true, note });
  /* FILL IN'S ANSWERS RIDE THE CHANGE (owner, 26 Nov 2026: saved answers must come back to be changed): by blank, so the
     next Fill in puts them back in their spaces and a second save replaces this change (pd2NegoOwnFill, f1243) */
  if (ch && fill && typeof fill === 'object'){ const live = (Array.isArray(c.changes) ? c.changes : []).find(y => y && y.id === ch.id) || ch; live.fill = Object.assign({}, fill); }
  if (ch && window.persist) persist(c);
  return ch;
}
/* ============================================================
   FILL-INS ARE ANSWERS, NOT REDLINES (owner, 26 Nov 2026: "Fill in should not be a redline and should likely not come
   before negotiations. You should negotiate or redline a contract and once you are done, you then fill in the contract
   right before signing", then "build all steps")
   ============================================================
   A blank on OUR paper (a placeholder's words, a company standard's gap) is a box on a form, not wording under
   negotiation. Once nothing is open on the table, Fill in answers it: the answer is kept on `c.fills` — by clause, by
   blank (its kind and words, and which occurrence: the walk below, the same one Fill in marks the paper with) — and
   is never filed as a change. It reaches every copy through two doors and no others:
     · THE DRAWN PAPER (negoFillsPaint, at the end of redlineDocHtml): each answer sits in its space on every face and
       on the other side's page, never as a mark; Fill in turns it back into its space to change it.
     · THE WORDING THAT TRAVELS AND IS SEALED (negoCommitBody → negoFillsBody): the committed text carries the answers,
       so the signing copy, the link, the Word file and the seal read them.
   The other side reads every answer on the signing copy before they sign. A placeholder a later change keeps is
   answered again; one it removes simply is no longer there. */
const NEGO_FILL_SKIP = 'del, s, h4.rl-clause-h, .rl-clause-top > h4, [data-pd-mark], .rl-gutter, .rl-hang-n, button, input, textarea, select, script, style';
/* THE ONE WALK of a clause's blanks in the order they stand (a mark Fill in made, an answer already drawn, a company
   standard's gap, a placeholder's words), each with its kind, its words and its occurrence */
function negoFillSeq(roots){
  const out = [], seen = new Map(), occ = sig => { const n = seen.get(sig) || 0; seen.set(sig, n + 1); return n; };
  const R = (Array.isArray(roots) ? roots : [roots]).filter(Boolean);
  const hits = t => { try { return (typeof window.upHits === 'function') ? window.upHits(t) : []; } catch (_){ globalThis.hatiQuiet?.('negotiation:hits', _); return []; } };
  for (const r of R){
    let w; try { w = document.createTreeWalker(r, 5, { acceptNode(n){
      if (n.nodeType === 1){
        if (n.matches(NEGO_FILL_SKIP)) return 2;
        if (n.matches('.hati-field[data-field-key], [data-pd2-nb], [data-pd2-nb-ans]')) return 1;
        return 3; }
      const pa = n.parentElement; if (!pa || pa.closest('.hati-field[data-field-key], [data-pd2-nb], [data-pd2-nb-ans]')) return 2;
      return 1; } }); } catch (_){ globalThis.hatiQuiet?.('negotiation:negoFillSeq', _); continue; }
    for (let n = w.nextNode(); n; n = w.nextNode()){
      if (n.nodeType === 1){
        if (n.hasAttribute('data-pd2-nb') || n.hasAttribute('data-pd2-nb-ans')){
          const fk = n.getAttribute('data-pd2-nb-fk') || '', raw = n.getAttribute('data-pd2-nb-raw') || ''; const sig = fk ? 'f:' + fk : 'u:' + raw;
          out.push({ el: n, kind: fk ? 'f' : 'u', fk, raw, sig, n: occ(sig), made: true }); continue; }
        const fk = n.getAttribute('data-field-key') || ''; if (!fk) continue;
        const sig = 'f:' + fk; out.push({ el: n, kind: 'f', fk, raw: n.textContent || '', sig, n: occ(sig) }); continue; }
      for (const h of hits(n.data)){ const sig = 'u:' + h.raw; out.push({ node: n, hit: h, kind: 'u', fk: '', raw: h.raw, sig, n: occ(sig) }); }
    }
  }
  return out;
}
/* the answers put into the walked blanks: mk(blank, value) makes what stands in the space (text nodes split from the END,
   so an earlier blank's offsets in the same node still hold) */
function negoFillsInto(roots, answers, mk){
  if (!answers) return 0;
  let n = 0; const jobs = new Map();
  negoFillSeq(roots).forEach(b => {
    if (b.made) return;
    const v = answers[b.sig + '~' + b.n]; if (v == null || !String(v).trim()) return;
    if (b.el){ b.el.replaceWith(mk(b, String(v))); n++; return; }
    let L = jobs.get(b.node); if (!L){ L = []; jobs.set(b.node, L); } L.push({ b, v: String(v) });
  });
  for (const [tn, L] of jobs){
    if (!tn.parentNode) continue;
    const txt = tn.data, frag = document.createDocumentFragment(); let at = 0;
    for (const { b, v } of L.sort((x, y) => x.b.hit.s - y.b.hit.s)){
      if (b.hit.s < at) continue;
      if (b.hit.s > at) frag.appendChild(document.createTextNode(txt.slice(at, b.hit.s)));
      frag.appendChild(mk(b, v)); n++; at = b.hit.e;
    }
    if (at < txt.length) frag.appendChild(document.createTextNode(txt.slice(at)));
    tn.parentNode.replaceChild(frag, tn);
  }
  return n;
}
/* the wording has been on the table (a change filed, a round sent): tplFormNegotiated's own reading, RAW */
function negoWordingShared(c){
  if (!c) return false;
  if ((Array.isArray(c.changes) ? c.changes : []).some(x => x && !x.withdrawn)) return true;
  const n = c.negotiation; if (!n) return false;
  return !!(n.turnAt || (Array.isArray(n.rounds) && n.rounds.length) || (Number(n.round) || 1) > 1 || (Array.isArray(n.folded) && n.folded.length));
}
const negoFillsOn = c => !!(c && c.fills && typeof c.fills === 'object' && Object.keys(c.fills).some(k => c.fills[k] && Object.keys(c.fills[k]).length));
const negoFillsOf = (c, clauseId) => (negoFillsOn(c) && c.fills[String(clauseId)]) || null;
/* A FILL IN CHANGE FROM BEFORE (filed as our change, 13–26 Nov 2026): stamped with its answers, or carrying Fill in's note */
const NEGO_FILL_NOTES = ['Filled in on the paper', 'Ifyllt på pappret'];
const negoIsFillChange = x => !!(x && x.authorSide === 'owner' && ((x.fill && typeof x.fill === 'object') || NEGO_FILL_NOTES.includes(String(x.note || '').trim())));
/* what is still open on the table, read RAW: every live ask but an old Fill in change (Step 3 turns those into answers) */
function negoFillOpenCount(c){
  return (Array.isArray(c && c.changes) ? c.changes : []).filter(x => x && !x.withdrawn && (x.status === 'pending' || x.status === 'countered') && !negoIsFillChange(x)).length;
}
/* THE DRAWN PAPER: each answer in its space, marked as an answer (never a change) */
function negoFillsPaint(c, html){
  if (!negoFillsOn(c) || typeof document === 'undefined' || !html) return html;
  try {
    const t = document.createElement('template'); t.innerHTML = html; const root = t.content;
    const regions = [...root.querySelectorAll('section.rl-clause[data-clause]')].map(sec => ({ id: sec.getAttribute('data-clause'), roots: sec }));
    const fh = root.querySelector('header.rl-paper-head[data-clause]');
    if (fh){ const nx = fh.nextElementSibling; regions.unshift({ id: fh.getAttribute('data-clause'), roots: [fh, nx && nx.classList.contains('rl-recital') ? nx : null] }); }
    const say = i18t('ng_fill_answer');
    let n = 0;
    regions.forEach(({ id, roots }) => {
      const A = negoFillsOf(c, id); if (!A) return;
      n += negoFillsInto(roots, A, (b, v) => { const sp = document.createElement('span'); sp.className = 'pd2-nb-ans';
        sp.setAttribute('data-pd2-nb-ans', 'nb~' + id + '~' + b.sig + '~' + b.n); sp.setAttribute('data-pd2-nb-raw', b.raw); sp.setAttribute('data-pd2-nb-fk', b.fk || '');
        sp.setAttribute('data-nego-fill', '1'); sp.title = say; sp.textContent = v; return sp; });
    });
    if (!n) return html;
    const d = document.createElement('div'); d.appendChild(root); return d.innerHTML;
  } catch (_){ globalThis.hatiQuiet?.('negotiation:negoFillsPaint', _); return html; }
}
/* THE WORDING THAT TRAVELS AND IS SEALED: the answers written into the stored markup (a placeholder becomes its answer, a
   company standard's gap its answered span) */
function negoFillsBody(c, body){
  if (!negoFillsOn(c) || typeof document === 'undefined' || !body || !window.clauseSegment) return body;
  const mk = (b, v) => { if (b.kind === 'f'){ const sp = document.createElement('span'); sp.className = 'hati-field-done'; sp.setAttribute('data-field-key', b.fk); sp.textContent = v; return sp; }
    return document.createTextNode(v); };
  let out = body;
  for (const id of Object.keys(c.fills)){
    const A = negoFillsOf(c, id); if (!A || !Object.keys(A).length) continue;
    try {
      const cl = negoIsFrontId(id) ? (window.clauseFrontClause ? clauseFrontClause(out) : null) : clauseSegment(out).find(x => x.clauseId === id);
      if (!cl || !cl.bodyHtml) continue;
      const host = (typeof htmlHost === 'function' ? htmlHost(cl.bodyHtml) : (() => { const d = document.implementation.createHTMLDocument('').createElement('div'); d.innerHTML = String(cl.bodyHtml == null ? '' : cl.bodyHtml); return d; })());   /* inert (FE20-3) */
      if (!negoFillsInto(host, A, mk)) continue;
      const next = negoIsFrontId(id) ? (window.clauseReplaceFront ? clauseReplaceFront(out, host.innerHTML) : null) : clauseReplaceBody(out, id, host.innerHTML);
      if (next != null) out = next;
    } catch (_){ globalThis.hatiQuiet?.('negotiation:negoFillsBody', _); /* a clause that cannot be read keeps its wording */ }
  }
  return out;
}
/* THE ONE WRITER of the answers: one clause's answers (by blank, "sig~n"), an empty one taken back. Refused while the
   table is open (the redlines are finished first), on signed wording and for a reader who may not act. */
/* the save after a run of held answers (pd2FillAdoptOld) */
function negoFillsSave(c){ if (c && window.persist) persist(c); }
let negoFillLastRefusal = '';
function negoFillsSet(c, clauseId, answers, opts = {}){
  negoFillLastRefusal = '';
  if (!c || !clauseId) return false;
  if (typeof window.mayActOn === 'function' && !window.mayActOn(c)){ negoFillLastRefusal = i18t('viewer_reads_only'); return false; }
  if (negoWordingFrozen(c)){ negoFillLastRefusal = i18t(negoExecuted(c) ? 'ne_executed_amend' : negoHandedOver(c) ? 'ne_handed_over' : 'ne_signed_frozen'); return false; }
  const open = negoFillOpenCount(c);
  if (open && !opts.adopt){ negoFillLastRefusal = i18tn('ng_fill_finish_first', open, { n: open }); return false; }
  const id = String(clauseId), was = JSON.stringify((c.fills && c.fills[id]) || {});
  const next = {}; Object.keys(answers || {}).forEach(k => { const v = String(answers[k] == null ? '' : answers[k]).trim(); if (v) next[k] = v; });
  if (JSON.stringify(next) === was) return true;
  c.fills = Object.assign({}, c.fills || {});
  if (Object.keys(next).length) c.fills[id] = next; else delete c.fills[id];
  if (!Object.keys(c.fills).length) delete c.fills;
  negoCommitBody(c, negoResolvedBody(c));
  if (window.logAudit) logAudit(c, 'Edited', `Filled in on the paper: ${Object.keys(next).length} answer(s) in ${negoIsFrontId(id) ? 'the front part' : 'clause ' + id}`);
  c.lastAction = window.todayStr ? window.todayStr() : c.lastAction;
  if (!opts.hold && window.persist) persist(c);
  return true;
}
/* A new clause, placed where it was proposed. `afterClauseId` is the clause it
   follows — null puts it at the top. The id is minted at FILING time and
   written into the document when the change is accepted, so a change and the
   clause it creates are the same clause from the first moment either exists. */
async function negoInsertClause(c, afterClauseId, clause, opts = {}){
  negoInit(c);
  const taken = new Set(negoClauseList(c).map(x => x.clauseId).filter(Boolean));
  for (const x of negoChanges(c)) if (x.clauseId) taken.add(x.clauseId);
  const clauseId = window.clauseNewId ? clauseNewId(taken) : ('cl_' + Date.now().toString(36));
  const body = window.sanitizeRich ? sanitizeRich(clause.bodyHtml || '') : String(clause.bodyHtml || '');
  const newText = window.richToText ? richToText(body) : '';
  const headingText = String(clause.headingText || '').trim();
  return negoFileChange(c, { clauseId, changeType: 'insertClause',
    oldText: '', newText, bodyHtml: body, headingText, afterClauseId: afterClauseId || null,
    clauseLabel: headingText ? negoClauseLabel(clauseParseHeading(headingText)) : 'New clause' }, opts);
}
/* ---- REVISING A CLAUSE YOU PROPOSED (owner-asked 25 Aug 2026: "standard
   clauses added should be editable as well") ----
   A clause added from the playbook or the standards library is filed as an
   insertClause ask, and until now it was the ONE thing on the paper with no way
   back into it: the clause is not in the baseline, so every editing door in the
   product — which resolves its subject with negoClauseById — found nothing and
   stood down. A reader who added a payment-terms clause and wanted to change
   thirty days to forty-five had to withdraw the ask and add it again.

   IT IS THE FUNNEL'S OWN REVISION FOLD, NOT A NEW ACT. negoFileChange already
   revises in place when the same side files again on the same clause in the
   same round — that is what makes a second Direct Edit a revision rather than a
   rival — and an insert is no different. So this files the SAME clauseId back
   through the same funnel: the ask keeps its id, its author and its place in
   the document, its previous wording goes onto revisions[] with its hash
   intact, and a new fingerprint is issued. Every guard the funnel carries —
   the desk rule, the review gate, the executed-wording freeze — applies
   unchanged, because none of them is repeated here.

   IT REFUSES TO CREATE ONE. negoInsertClause mints a fresh clauseId every
   time; this one only ever revises, so it returns null unless there really is
   a pending insert of OUR OWN on that clause to revise. Without that check a
   mistyped id would file a second, invisible clause into the agreement. */
async function negoReviseInsert(c, clauseId, clause, opts = {}){
  negoInit(c);
  const side = opts.side === 'counterparty' ? 'counterparty' : 'owner';
  const roundN = negoRound(c);
  const live = negoChanges(c).find(x => x && x.clauseId === clauseId
    && x.changeType === 'insertClause' && x.status === 'pending' && !x.withdrawn
    && x.authorSide === side && x.roundN === roundN);
  if (!live) return null;
  const body = window.sanitizeRich ? sanitizeRich(clause.bodyHtml || '') : String(clause.bodyHtml || '');
  const newText = window.richToText ? richToText(body) : '';
  /* The heading is the ask's own unless this call carries a new one — the
     editor writes the wording and never the label, so an absent headingText
     here means "leave it as it is" rather than "clear it". */
  const headingText = clause.headingText != null
    ? String(clause.headingText).trim() : String(live.headingText || '');
  return negoFileChange(c, { clauseId, changeType: 'insertClause',
    oldText: '', newText, bodyHtml: body, headingText,
    afterClauseId: live.afterClauseId || null,
    clauseLabel: headingText ? negoClauseLabel(clauseParseHeading(headingText)) : 'New clause' }, opts);
}
/* ============================================================================
   IS THERE ALREADY A CLAUSE BY THIS NAME
   ----------------------------------------------------------------------------
   (owner-reported 10 Sep 2026: "make sure that when someone is adding a
   duplicate clause from the playbook / standards that the user is alerted
   before it is applied.")

   WHAT WAS WRONG. Adding a standard files an insertClause ask, and
   negoInsertClause mints a FRESH clause id every time — so two adds are two
   clauses, and nothing anywhere compared them. Three doors reach that act (the
   Playbook review window, the clause editor's scan rail, and the panel's
   "Apply suggested wording as a redline"), and none of them could see what the
   other two had already put on the table. The reported screen carried two asks
   headed QUALITY & REJECTION, one holding the library's wording and one the
   model's draft.

   THE HEADING IS THE IDENTITY, and it is structural rather than parsed out of
   prose. Every one of those doors names the new clause from the standard's own
   name through clauseHeadingFor — one function, which only ever changes CASE to
   match the paper — so headingText on the change is the standard's name, and
   two adds of one standard carry the same one. That also catches a clause a
   PERSON wrote by hand under the same heading, which a note-parsing reading
   would miss.

   IT READS BOTH PLACES A CLAUSE CAN BE, because they are two different facts
   and the sentence has to say which: already ON THE TABLE as somebody's pending
   ask, or already IN the agreement. A standard the scan reported missing while
   the document plainly carries a clause by that name is the scan being wrong,
   and warning is exactly right there.

   EXACT AFTER FOLDING, NEVER FUZZY. Case and punctuation go, nothing else:
   "Quality & rejection" and "QUALITY & REJECTION" are one name and "Quality
   Assurance & Rejection" is not. A looser reading would nag on ordinary adds,
   and a warning that fires when it should not is how a reader learns to press
   through the one that matters.

   IT RETURNS A SHAPE AND DRAWS NOTHING. A model function that put a dialog up
   is the fault this rulebook records by name; the caller holds the question and
   decides what to say. */
function negoClauseNameKey(s){
  return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, '');
}
/* WITHDRAWN AND SUPERSEDED WORK DOES NOT COUNT, and neither does a decided ask:
   a withdrawn proposal has been taken off the table, a superseded one lost it
   to a counter, and a REJECTED one is a record of something the other side
   refused. Only what is still standing can be duplicated. An ACCEPTED insert
   is deliberately in, because its wording is what stands. */
function negoClauseNamed(c, headingText){
  const want = negoClauseNameKey(headingText);
  if (!want) return null;
  /* THE TABLE FIRST, because that is the commoner answer and the one the
     reported screen showed. Read RAW off the record — negoChanges runs
     negoInit, and a reading asked before a filing must not create a
     negotiation on a contract that has none. */
  for (const ch of ((c && c.changes) || [])){
    if (!ch || ch.changeType !== 'insertClause') continue;
    if (ch.withdrawn || ch.status === 'superseded' || ch.status === 'rejected') continue;
    if (negoClauseNameKey(ch.headingText) !== want) continue;
    return { where: 'table', id: ch.id || null,
      label: String(ch.headingText || '').trim(),
      side: ch.authorSide || 'owner', status: ch.status || 'pending' };
  }
  /* THEN THE AGREEMENT ITSELF — BUT ONLY WHERE THERE IS ALREADY A NEGOTIATION
     TO READ, and that guard is the whole of what makes this a reading.
     negoClauseList calls negoInit, which CREATES a negotiation record and
     stamps clause ids into the stored wording; a reading that did that would
     start a negotiation on every contract it was merely asked about — the trap
     this codebase records against negoChanges, met here in my own first
     writing of it and caught by f279 (4).

     IT COSTS NOTHING AT ANY REAL DOOR. Both callers reach this from a page that
     has already opened the negotiation, and applyClauseRedline calls negoInit
     itself two lines above the ask. What the guard buys is that a sweep written
     later cannot turn this into a write.

     ALSO GUARDED AGAINST A THROW: a stage without the clause model answers
     nothing rather than failing, which is the safe direction — it warns about
     less, never about more. */
  try{
    if (!c || !c.negotiation) return null;
    for (const cl of (negoClauseList(c) || [])){
      if (negoClauseNameKey(cl && cl.headingText) !== want) continue;
      return { where: 'document', id: (cl && cl.clauseId) || null,
        label: String((cl && cl.headingText) || '').trim(), side: null, status: null };
    }
  }catch(_){ globalThis.hatiQuiet?.('negotiation:negoClauseNamed', _);}
  return null;
}
/* ---- THE REFUSAL, BUILT ONCE SO NO DOOR CAN WORD IT DIFFERENTLY ----
   REVERSED IN PLACE 10 Sep 2026 (owner-asked: "I want it to be impossible").
   This was `negoDupClauseAsk` and it built a QUESTION — "Add it anyway" beside
   Cancel — on the reasoning that two clauses on one subject is sometimes
   exactly what somebody wants and only the reader can tell. THE OWNER HAS
   RULED THE OTHER WAY, and the reasoning that survives is why the refusal has
   to be narrow rather than why it should be a question: EXACT AFTER FOLDING,
   never fuzzy, because a rule that fires when it should not is one people
   learn to press through — and here they can no longer press through it at all,
   so a false positive costs more than it did.

   A REFUSAL NEEDS ITS WAY FORWARD ON THE SAME SCREEN, so the message names what
   to do instead, and the two places a clause can be want two different
   remedies: an ask already on the table is REVISED or WITHDRAWN, a clause
   already in the agreement is EDITED. `ng_dup_clause_ask` and
   `ng_dup_clause_go` are STALE and left inert in both dictionaries.

   IT RETURNS A SHAPE AND DRAWS NOTHING — the rule this file records by name —
   so the wall can refuse in the model and each door prints the one sentence.
   Null where there is nothing to refuse, which is every ordinary add. */
function negoDupClauseStop(c, headingText){
  const hit = negoClauseNamed(c, headingText);
  if (!hit) return null;
  const name = hit.label || String(headingText || '').trim();
  const doc = hit.where === 'document';
  return { hit, name,
    title: i18t('ng_dup_clause_title'),
    message: i18t(doc ? 'ng_dup_clause_doc' : 'ng_dup_clause_table', { name })
      + ' ' + i18t(doc ? 'ng_dup_clause_fix_doc' : 'ng_dup_clause_fix_table') };
}
/* ---- ONE DOOR ONTO ADDING A NAMED STANDARD, AND THE WALL IS ON IT ----
   (owner-asked 10 Sep 2026, after measuring four doors: the clause editor's
   scan rail, the Playbook review modal, the side panel's Apply — retired the
   same day — and the negotiation room's "+ Insert clause", which filed
   negoInsertClause DIRECTLY and never asked anything at all: two clauses, no
   dialog.)

   A REFUSAL THAT LIVES AT EACH BUTTON IS ONE THE NEXT BUTTON WALKS PAST, which
   is exactly what the fourth door did. So this is the one act every
   standard-adding door reaches, and none of them has to remember the rule.

   IT IS NOT negoInsertClause ITSELF, AND THAT IS THE LOAD-BEARING PART. That
   funnel has two other callers and neither is adding a standard by name:
   applyNegoProposals reconciles a WHOLE returned document (the Word round trip,
   the counterparty's redraft) and the clause editor's fileAll applies a whole
   Copilot rewrite. Both insert clauses they could not match to an existing one
   — which is the counterparty really adding a clause — and a wall there would
   DROP their wording silently, which is far worse than the duplicate this
   prevents. The rule belongs to the act "add a named standard", not to the act
   "insert a clause". f279 sweeps for a fifth caller so a new standard-door
   cannot be written past it.

   THE REASON TRAVELS ON THE OPTIONS BAG the caller already handed in — the
   shape auto-triage's `opts.notice` uses — so the model refuses and the door
   says the sentence, and there is still exactly one wording. */
async function negoAddNamedClause(c, clause, opts = {}){
  const heading = String((clause && clause.headingText) || '').trim();
  const stop = negoDupClauseStop(c, heading);
  if (stop){
    if (opts && typeof opts === 'object') opts.refused = stop;
    return null;
  }
  return negoInsertClause(c, (clause && clause.afterClauseId) || null, clause, opts);
}

/* A proposed deletion. The wording is NOT removed here and is not removed when
   the change is filed — it is struck through in the working pane and stays in
   the document until someone accepts the deletion. */
async function negoDeleteClause(c, clauseId, opts = {}){
  negoInit(c);
  /* The wording being struck out is the wording on screen, which on a clause
     carrying an adopted change is not the baseline's. Same reading as the edit
     above, and for the same reason. */
  const cl = negoClauseNowById(c, clauseId);
  if (!cl) return null;
  return negoFileChange(c, { clauseId, changeType: 'deleteClause',
    oldText: cl.text, newText: '', clauseLabel: negoClauseLabel(cl) }, opts);
}

/* ---------- a whole proposed document becomes changes ----------
   The route a returned .docx and a pasted redraft arrive by. The comparison is
   per clause, keyed on the durable clause id, which gives all three kinds
   honestly: a clause in both whose wording differs is a modify; one only in the
   proposal is an insertClause; one only in the baseline is a deleteClause.

   Matching by id first and by POSITION second is the part worth stating. A
   document that has been through Word has no clause ids on it — Word does not
   carry our attributes — so the returned text is aligned to the baseline
   clause by clause in document order, and a clause whose wording moved is
   still recognised as the same clause. That is the honest reading of what a
   counterparty who edited our file actually did. */
async function negoFileProposal(c, proposedText, opts = {}){
  negoInit(c);
  const next = String(proposedText == null ? '' : proposedText);
  if (!next.trim()) return [];
  /* Did the proposal arrive as a DOCUMENT or as a text projection? A returned
     .docx and a pasted redraft arrive as text, and text has no list structure
     in it — so a proposal lifted from text must be merged back into the
     baseline clause's own markup rather than used as-is, or accepting it would
     replace an <ol start="3"> with a flat <p> and silently lose the document's
     numbering. That is the B-004 failure class, and this is where it would
     otherwise re-enter through the whole-document route. */
  const fromText = !/<[a-z]/i.test(next);
  const proposedBody = fromText ? negoProposedBodyFromText(c, next) : next;
  const baseClauses = negoClauseList(c);
  const nextClauses = window.clauseSegment ? clauseSegment(proposedBody) : [];
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();

  const byId = new Map();
  for (const cl of nextClauses) if (cl.clauseId) byId.set(cl.clauseId, cl);
  /* Clauses the returned document could not be matched to by id, in order —
     the Word case. */
  const loose = nextClauses.filter(cl => !cl.clauseId || !baseClauses.some(b => b.clauseId === cl.clauseId));
  const usedLoose = new Set();

  /* ---- A RETURNED FILE ANSWERS OUR ASKS FIRST (4 Oct 2026, the other side) ----
     opts.readOurAsks is the Word round trip's own flag. The file we sent them
     carried OUR open asks as tracked changes, and the reader reads every
     tracked change as accepted — so an ask they left alone came back looking
     like wording of THEIRS identical to ours, filed as their change, and
     superseded our own ask instead of counting as agreed. And an ask they
     rejected in Word came back as the prior wording, which filed nothing at
     all: our ask sat pending as if the file had never answered it.

     So, per clause carrying an open ask of ours, the returned wording is read
     against the ask: OUR WORDS → they accepted it; THE WORDING IT REPLACED →
     they rejected it; ANYTHING ELSE → their counter, filed exactly as before
     through the funnel, which handles our ask the way a counter on the link
     does. The answers go through negoResolve on their side — the same door a
     decision on their link takes — and are returned in `answered`. Nothing
     changes for a caller that does not pass the flag. */
  const readBack = !!opts.readOurAsks;
  const answered = [];
  const ours = readBack ? negoPending(c).filter(x => x && x.authorSide === 'owner' && !x.withdrawn) : [];
  const theirsOpen = readBack ? negoPending(c).filter(x => x && x.authorSide === 'counterparty') : [];
  /* Exact first; then the clause with its heading against an ask whose words
     are the body alone (an insertion's newText carries no heading). */
  const sameText = (a, b) => { const x = norm(a), y = norm(b);
    return !!y && (x === y || (y.length >= 12 && (x.endsWith(' ' + y) || y.endsWith(' ' + x)))); };
  const answer = (ask, status) => {
    const done = negoResolve(c, ask.id, status, { side: 'counterparty', quiet: true,
      by: String(opts.author || c.counterparty || 'Counterparty').trim(),
      reply: status === 'rejected' ? 'Rejected in Word' : null });
    if (done) answered.push({ id: ask.id, status });
    return !!done;
  };
  /* Our open insertions are claimed out of the loose clauses BEFORE anything
     is matched by position, or one clause of ours present in the file would
     push every later clause one slot along. */
  const claimed = new Set();
  if (readBack){
    for (const ask of ours.filter(a => a.changeType === 'insertClause')){
      const j = loose.findIndex((cl, k) => !claimed.has(k) && sameText(cl.text, ask.newText));
      if (j >= 0){ claimed.add(j); usedLoose.add(j); answer(ask, 'accepted'); }
      else answer(ask, 'rejected');
    }
  }
  /* Under the flag the position walk is ORDERED over what is left: a clause
     found by its own words fixes the walk there, and a clause of ours they
     struck takes no slot. Without the flag, the old index walk, untouched. */
  let walk = 0;
  const looseAt = (was, i) => {
    if (!readBack){
      return loose[i] !== undefined && !usedLoose.has(i) ? i : -1;
    }
    const askNew = ours.filter(a => a.clauseId === was.clauseId && a.changeType === 'modify').map(a => a.newText);
    const j = loose.findIndex((cl, k) => !usedLoose.has(k)
      && (norm(cl.text) === norm(was.text) || askNew.some(t => norm(cl.text) === norm(t))));
    if (j >= 0){ walk = j + 1; return j; }
    if (ours.some(a => a.clauseId === was.clauseId && a.changeType === 'deleteClause')) return -1;
    while (walk < loose.length && usedLoose.has(walk)) walk++;
    return walk < loose.length ? walk++ : -1;
  };

  const filed = [];
  const matchedBase = new Set();
  for (let i = 0; i < baseClauses.length; i++){
    const was = baseClauses[i];
    let now = byId.get(was.clauseId) || null;
    if (!now){
      /* fall back to position among the unmatched, which is how a Word round
         trip has to be read: same slot, possibly reworded */
      const k = looseAt(was, i);
      if (k >= 0){ now = loose[k]; usedLoose.add(k); }
    }
    const mine = readBack ? ours.filter(a => a.clauseId === was.clauseId && a.changeType !== 'insertClause') : [];
    if (!now){
      /* Gone from their file. Where WE asked to delete it, that is their yes —
         not a deletion of theirs to file over ours. */
      const del = mine.find(a => a.changeType === 'deleteClause');
      if (del){ matchedBase.add(was.clauseId); answer(del, 'accepted'); }
      continue;
    }
    matchedBase.add(was.clauseId);
    if (mine.length){
      const yes = mine.find(a => a.changeType === 'modify' && norm(a.newText) === norm(now.text));
      if (yes){ answer(yes, 'accepted'); continue; }
      if (norm(now.text) === norm(was.text) || mine.some(a => a.oldText && norm(a.oldText) === norm(now.text))){
        for (const a of mine) answer(a, 'rejected');
        continue;
      }
      const near = mine.find(a => a.changeType === 'modify' && sameText(now.text, a.newText));
      if (near){ answer(near, 'accepted'); continue; }
      /* Anything else is their counter, filed below as it always was. */
    }
    if (norm(was.text) === norm(now.text)) continue;
    /* An ask of THEIRS they sent back untouched is the ask already on the
       table, not a second one. */
    if (readBack && theirsOpen.some(a => a.clauseId === was.clauseId && a.changeType === 'modify'
      && norm(a.newText) === norm(now.text))) continue;
    const ch = await negoFileChange(c, { clauseId: was.clauseId, changeType: 'modify',
      oldText: was.text, newText: now.text,
      bodyHtml: fromText ? negoBodyFromText(was.bodyHtml, now.text) : now.bodyHtml,
      clauseLabel: negoClauseLabel(was) },
      /* ---- A REASON IS `why`, NOT `note` ----
         This filed the asker's reason into `note`, and `note` is the field
         this very funnel documents as provenance — "Copilot — Simplify" —
         internal, shown only to the side that wrote it, never crossing the
         table. So a counterparty who typed "Net-60 is our standard payment
         term" had it collected by the portal, carried in the response, matched
         to the right clause by negoNoteFor, and then filed into the one field
         built to be hidden. The card that asks "Why they asked" reads `why`
         alone, so it rendered nothing: the reason survived the entire journey
         and was thrown away at the last step.

         opts.note still passes through as provenance for whatever set it. */
      { ...opts, quiet: true,
        why: negoNoteFor(opts.notes, now.text, was.clauseId) || opts.why || null,
        note: opts.note || null });
    if (ch) filed.push(ch);
  }
  for (let i = 0; i < loose.length; i++){
    if (usedLoose.has(i)) continue;
    const cl = loose[i];
    if (!cl.text.trim()) continue;
    if (readBack && theirsOpen.some(a => a.changeType === 'insertClause' && sameText(cl.text, a.newText))) continue;
    const after = baseClauses[Math.min(i, baseClauses.length) - 1] || null;
    const ch = await negoInsertClause(c, after ? after.clauseId : null,
      { headingText: cl.headingText, bodyHtml: cl.bodyHtml }, { ...opts, quiet: true });
    if (ch) filed.push(ch);
  }
  for (const was of baseClauses){
    if (matchedBase.has(was.clauseId)) continue;
    const ch = await negoDeleteClause(c, was.clauseId, { ...opts, quiet: true });
    if (ch) filed.push(ch);
  }

  if (filed.length && window.logAudit){
    const side = opts.side === 'owner' ? 'owner' : 'counterparty';
    const author = String(opts.author || (side === 'owner'
      ? ((window.currentUser && window.currentUser()?.name) || 'This workspace')
      : (c.counterparty || 'The counterparty'))).trim();
    logAudit(c, 'Negotiation',
      `${filed.length} change${filed.length === 1 ? '' : 's'} proposed by ${author}` +
      ` in round ${negoRound(c)} — ${filed.map(x => '#' + x.id).join(', ')}` +
      `${side === 'counterparty' ? ' (the counterparty\'s wording, recorded in their name)' : ''}` +
      `${opts.via ? ` · received via ${opts.via}` : ''}`);
  }
  /* The answers ride on the array so every caller that reads `filed` as a
     list keeps reading exactly the list it always did. */
  if (readBack) filed.answered = answered;
  return filed;
}

/* ---------- THE RETURNED WORD FILE, WHOLE ----------
   One door for the file a counterparty sends back after marking up our Word
   export: the wording differences arrive as ordinary counterparty changes
   through negoFileProposal — same fingerprints, same cards, same wall — and
   the MARGIN COMMENTS come with them instead of vanishing. docxComments
   reads the part of the file docxExtract never opens; each comment is
   matched to a discussion topic by the wording it was anchored to, because
   the quote is the only thing a Word file and our clause model share.
   Posting the comments is the caller's job (server or local store) — this
   function reads and files, it does not talk to a network. */
async function negoImportReturnedDocx(c, bytes, opts = {}){
  if (!window.docxExtract && !window.docxExtractRich) throw new Error('The Word reader is not loaded on this page');
  /* THE ONE STRUCTURED READER, as the upload reads (bug log, 27 Oct 2026): the text-only reader drops Word's
     automatic numbering, so a returned file whose clauses Word numbers itself filed "1." … moves nobody made */
  const read = window.docxExtractRich ? await docxExtractRich(bytes) : await docxExtract(bytes);
  const text = String((read && read.text) || '');
  if (!text.trim()) throw new Error('That file has no readable wording in it');
  const author = String(opts.author || c.counterparty || 'Counterparty').trim();
  /* readOurAsks: the file answers OUR open asks before anything of theirs is
     filed — see negoFileProposal. `answered` is what they decided in Word. */
  const filed = await negoFileProposal(c, text, { side: 'counterparty', author,
    via: 'a returned Word file', readOurAsks: true });
  const answered = Array.isArray(filed.answered) ? filed.answered : [];
  const comments = (window.docxComments ? await docxComments(bytes) : []).map(cm => {
    /* ---- A COMMENT THAT NAMES ITS CHG COMES HOME TO IT (11 Sep 2026) ----
       The Word export writes every note on a change with the change's own
       reference first ("CHG-012: …"), so a lawyer in Word sees what it is
       about and, when the file comes back, the reference is read before the
       words are guessed at. Only a change that is on this record is honoured;
       an unknown reference falls through to the quote exactly as before. */
    const tag = /^(CHG-\d+)\s*[:：]\s*/i.exec(String(cm.text || ''));
    const ch = tag ? negoChangeById(c, tag[1].toUpperCase()) : null;
    if (ch) return { ...cm, text: String(cm.text).slice(tag[0].length),
      topic: negoTopicFor(ch), topicLabel: `Change #${ch.id}${ch.clauseLabel ? ' · ' + ch.clauseLabel : ''}`,
      changeId: ch.id };
    const t = negoTopicForQuote(c, cm.quote || cm.text);
    return { ...cm, topic: t.topic, topicLabel: t.label };
  });
  return { filed: filed.slice(), answered, comments, tracked: (read && read.tracked) || null };
}
/* Which discussion topic a quoted passage belongs to. The same clause keys
   discussTopics hands the composer, derived the same way, so a comment lands
   in the thread the panel already draws for that clause. No match is honest:
   the comment files against the contract generally rather than being dropped
   or pinned to a guess. */
function negoTopicForQuote(c, quote){
  const fallback = { topic: (window.DISCUSS_GENERAL || 'general'), label: null };
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const q = norm(quote);
  if (!q) return fallback;
  /* Containment first; WORD OVERLAP second, because a comment is usually
     anchored on the wording the counterparty CHANGED — which by definition is
     not in our baseline verbatim. The clause it belongs to still shares most
     of its words with the quote, and no other clause does. Below half shared,
     honesty wins: the contract generally, not a guess. */
  const words = s => new Set(norm(s).split(/[^a-z0-9]+/).filter(w => w.length > 3));
  const qw = words(q);
  const lines = String(window.docPlainText ? docPlainText(c) : '').split('\n');
  let best = null, bestScore = 0;
  for (let i = 0; i < lines.length; i++){
    const line = lines[i];
    if (!line.trim()) continue;
    if (window.docLineKind && docLineKind(line) === 'heading') continue;
    const l = norm(line);
    if (!l) continue;
    if (l.includes(q) || q.includes(l)){ best = { line, i }; bestScore = 1; break; }
    if (qw.size){
      const lw = words(l);
      let hit = 0;
      for (const w of qw) if (lw.has(w)) hit++;
      const score = hit / qw.size;
      if (score > bestScore){ bestScore = score; best = { line, i }; }
    }
  }
  if (!best || bestScore < 0.5) return fallback;
  return { topic: window.discussClauseKey ? discussClauseKey(best.line, best.i) : fallback.topic,
    label: window.discussTrim ? discussTrim(best.line, 70) : best.line.slice(0, 70) };
}

/* ---------- WHERE THE NEGOTIATION STARTED ----------
   The round-1 baseline, read from the archive once round 1 has closed and
   from the live baseline while it is still in flight. This is what the
   cumulative redline measures against, and it never moves after the first
   round closes — negoAdvanceRound archived it verbatim. */
function negoOriginalBaselineText(c){
  const n = c && c.negotiation;
  if (!n) return '';
  if (Array.isArray(n.rounds) && n.rounds.length && n.rounds[0].baselineText != null)
    return String(n.rounds[0].baselineText);
  return String(n.baselineText || '');
}
/* Which clauses moved since the original, and how many times — counted from
   the ACCEPTED changes the engine archived, across every round. A clause the
   parties fought over and left alone (rejected, withdrawn) did not move. */
function negoClauseJourney(c){
  const all = (typeof negoAllChanges === 'function') ? negoAllChanges(c) : [];
  const map = new Map();
  for (const ch of all){
    if (!ch || ch.status !== 'accepted') continue;
    const k = String(ch.clauseLabel || ch.clauseId || '').trim() || '(unlabelled)';
    map.set(k, (map.get(k) || 0) + 1);
  }
  return [...map.entries()].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n);
}

/* A proposal that arrived as TEXT, lifted back into a document.

   THIS IS THE FIX FOR THE PHANTOM-CHANGE BUG (B-010). It matters which way the
   lift is done, and the obvious way is wrong.

   negoRichFromLines() builds a document from nothing but the lines, and it has
   to decide what is a heading from the text alone — so it promotes any line in
   CAPITALS. In a real contract the signature block and the schedule titles are
   in capitals on their own lines:

       BUYER: SUPPLIER:
       SCHEDULE A: MATERIAL SPECIFICATIONS

   In the SOURCE document those are paragraphs inside the miscellaneous clause.
   Lifted from text they become HEADINGS, which opens clauses the baseline does
   not have — so the clause they were sitting in appears truncated (a phantom
   deletion) and each promoted line appears as a brand-new clause (a phantom
   insertion). Opening a contract and touching nothing produced a screen full of
   changes nobody had made.

   The baseline is right there and already knows the answer. richFromTextEdit()
   maps the new lines onto the baseline's OWN block structure — a paragraph
   stays a paragraph, a list item stays a list item — and verifies its own
   output before returning it. So the proposal is segmented exactly as the
   baseline is, and only wording that genuinely moved can register as a change.

   negoRichFromLines stays as the fallback for the one case it is right for: a
   document that has no prior structure to preserve, either because there is no
   baseline yet or because the edit changed the shape so much that the mapping
   could not be verified. */
function negoProposedBodyFromText(c, text){
  const base = negoBaseBody(c);
  if (base && base.trim() && window.richFromTextEdit){
    const merged = richFromTextEdit(base, text);
    if (merged) return merged;
  }
  return negoRichFromLines(text);
}

/* The reason a counterparty gave for ONE clause, matched to the change filed
   for that clause. Keyed on the wording they annotated — a reply composed
   against a text projection carries no clause ids — with the clause id accepted
   too, for callers that do have one. Substring matching is allowed in one
   direction only: a note written about a whole clause still belongs to it when
   the clause is one line of a longer block. */
function negoNoteFor(notes, text, clauseId){
  if (!notes) return null;
  if (clauseId && notes[clauseId]) return notes[clauseId];
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();
  const want = norm(text);
  if (!want) return null;
  if (notes[want]) return notes[want];
  for (const k of Object.keys(notes)){
    const kk = norm(k);
    if (kk && (want.includes(kk) || kk.includes(want))) return notes[k];
  }
  return null;
}

/* Put edited TEXT back into a clause's own markup.
   richFromTextEdit() maps the new lines onto the existing block structure and
   VERIFIES its own output's text projection against what was asked for; it
   returns null rather than guess. Where it can do the job, the clause keeps its
   list, its numbering and its inline marks. Where it cannot, the clause falls
   back to paragraphs — and only that clause, not the document. */
function negoBodyFromText(oldBodyHtml, newText){
  if (window.richFromTextEdit && oldBodyHtml){
    const merged = richFromTextEdit(oldBodyHtml, newText);
    if (merged) return merged;
  }
  return String(newText || '').split('\n').filter(l => l.trim())
    .map(l => `<p>${_negoEsc(l.trim())}</p>`).join('');
}

/* ---------- the working document ----------
   negoResolvedBody BUILDS the document from the accepted set. It does not
   mutate a document and hope: rejecting every change reproduces the baseline
   exactly, and because this works on the rich DOM that equality holds at the
   canonicalRich level rather than only on a text projection.

   A PENDING change is not in the document. It is drawn as a redline over it
   (from the STORED ops) so the reviewer sees what is being asked for, but the
   words are still the baseline's until someone says yes.

   Order is deliberate. Modifications first, then insertions, then deletions:
   an insertion anchored on a clause that is also being deleted still lands in
   the position it was proposed for, rather than falling off the end of the
   document because its anchor evaporated. */
function negoResolvedBody(c){ return negoBuildBody(c, x => x.status === 'accepted'); }
/* ---------- the document as it would read if everything were agreed ----------
   THE SAME BUILDER, over the accepted set PLUS the pending one.

   Reading a redline and reading a contract are two different acts, and the room
   only supported the first. Every screen in it draws what is being asked for —
   struck-through wording, inserted wording, a fingerprint in the margin — which
   is exactly right for deciding a change and exactly wrong for the question
   everybody asks next: what does this actually say if we agree to all of it?
   Answering it meant accepting every change to see, which is a decision, not a
   look.

   So this is a READ and nothing else: it builds a document, writes nothing, and
   the changes stay pending. A refused ask is not in it — silence still rejects,
   and a rejected change is settled, not outstanding.

   Withdrawn asks are excluded for the same reason: the side that made them has
   taken them off the table, so a document that assumed them would be assuming
   agreement to wording nobody is asking for any more. */
function negoCleanBody(c){
  return negoBuildBody(c, x => x.status === 'accepted'
    || (x.status === 'pending' && !x.withdrawn));
}
const negoCleanText = c => (window.richToText ? richToText(negoCleanBody(c)) : '');
function negoBuildBody(c, take){
  negoInit(c);
  let body = negoBaseBody(c);
  if (!window.clauseReplaceBody) return body;
  const accepted = negoChanges(c).filter(x => x.status !== 'superseded' && take(x))
    .slice().sort((a, b) => (a.seq || 0) - (b.seq || 0));

  for (const ch of accepted){
    if (ch.changeType !== 'modify') continue;
    /* A change that arrived without markup (an AI draft, an old payload) used
       to materialise as one flat escaped <p> — accepting it silently stripped
       the clause's lists and numbering. The honest reading is a MERGE: the
       new wording laid into the clause's own current markup, the same
       richFromTextEdit path every text proposal already takes. The flat <p>
       remains only as the last resort when there is nothing to merge into. */
    let replacement = ch.bodyHtml;
    if (!replacement){
      const was = clauseSegment(body).find(cl => cl.clauseId === ch.clauseId);
      replacement = (was && was.bodyHtml && typeof negoBodyFromText === 'function')
        ? negoBodyFromText(was.bodyHtml, ch.newText)
        : `<p>${_negoEsc(ch.newText)}</p>`;
    }
    /* ---- THE FRONT MATTER IS WRITTEN BACK AS A REGION ----
       Its blocks are the document's own words above the first clause, so they
       are replaced whole rather than by clause id. clauseReplaceFront refuses
       (null) any replacement that would change what the clauses ARE, and the
       refusal is honoured here in the safe direction: the region simply does
       not move, so the document is never left re-segmented. The filing door
       refuses in words long before this, so a reader never meets the silence. */
    const next = negoIsFrontId(ch.clauseId)
      ? (window.clauseReplaceFront ? clauseReplaceFront(body, replacement) : null)
      : clauseReplaceBody(body, ch.clauseId, replacement);
    if (next != null) body = next;
    /* ---- AND ITS HEADING, WHERE THE ASK RENAMED ONE ----
       clauseReplaceHeading keeps the element, its rank and its id and rewrites
       only the words, so a renamed clause is the same clause: every change
       already filed against it goes on pointing at it, and the ids the other
       side holds still resolve. A change that proposes no rename carries no
       headingText and this does nothing at all. */
    if (ch.headingText && window.clauseReplaceHeading){
      const withHead = clauseReplaceHeading(body, ch.clauseId, ch.headingText);
      if (withHead != null) body = withHead;
    }
  }
  for (const ch of accepted){
    if (ch.changeType !== 'insertClause') continue;
    const has = clauseSegment(body).some(cl => cl.clauseId === ch.clauseId);
    if (has) continue;
    let out = clauseInsert(body, ch.afterClauseId, { clauseId: ch.clauseId,
      headingText: ch.headingText || '', bodyHtml: ch.bodyHtml || `<p>${_negoEsc(ch.newText)}</p>` });
    if (!out){
      /* The clause it was to follow is gone — accepted for deletion in an
         earlier round, most likely. It goes to the end of the document and the
         record says so, rather than being dropped for want of an anchor. */
      const last = clauseSegment(body).slice(-1)[0];
      out = clauseInsert(body, last ? last.clauseId : null, { clauseId: ch.clauseId,
        headingText: ch.headingText || '', bodyHtml: ch.bodyHtml || `<p>${_negoEsc(ch.newText)}</p>` });
    }
    if (out) body = out.html;
  }
  for (const ch of accepted){
    if (ch.changeType !== 'deleteClause') continue;
    const next = clauseRemove(body, ch.clauseId);
    if (next != null) body = next;
  }
  return body;
}
const _negoEsc = s => String(s == null ? '' : s).replace(/[&<>]/g,
  ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
/* The text projection of the resolved document. Kept because the round model,
   the seal, search and the Copilot all read text — but it is now a READ of the
   rich document rather than the medium the document travels through. */
const negoResolvedText = c => (window.richToText ? richToText(negoResolvedBody(c)) : '');

/* Write the resolved document back into the contract.
   THIS IS 1.6, AND IT IS THE POINT. A rich contract is written as rich: the
   clause's body blocks were replaced in place, by id, on the DOM. There is no
   text round trip, so richFromTextEdit is never called, so the B-004
   formatting-loss failure class cannot occur — it is retired rather than
   guarded against. A plain-text contract is written as text, exactly as
   before. */
function negoCommitBody(c, body){
  /* the answers Fill in kept travel and are sealed with the wording (negoFillsBody) */
  body = negoFillsBody(c, body);
  const wasRich = !!(window.isRich && isRich(c.format) && c.redlineText != null);
  let text = window.richToText ? richToText(body) : '';
  if (wasRich){
    c.redlineText = window.sanitizeRich ? sanitizeRich(body) : body;
  } else {
    text = negoTextKeepsGaps(c.redlineText, body, text);
    c.redlineText = text;
  }
  if (c.upload && window.isUpload && window.isUpload(c)){
    c.upload.extractedText = text;
    c.upload.textChars = text.length;
  }
  return { flattened: false, text };
}
/* A PLAIN-TEXT CONTRACT KEEPS THE EMPTY LINE BETWEEN ITS CLAUSES (29 Nov 2026, found while fixing B-19): the rich body is
   read back to text one line a block, so every save (an accepted change, a fill-in answer) closed "…\n\n2. Payment" up
   to "…\n2. Payment". A heading that stood after an empty line in the stored words stands after one again; nothing else
   moves, and a contract written without those lines gains none */
function negoTextKeepsGaps(was, body, text){
  try {
    const prev = String(was || '').split('\n');
    const gapBefore = new Set(prev.map((l, i) => (i > 0 && !prev[i - 1].trim() && l.trim()) ? l.trim() : null).filter(Boolean));
    if (!gapBefore.size || typeof document === 'undefined') return text;
    const d = (typeof htmlHost === 'function' ? htmlHost((body || '')) : (() => { const d = document.implementation.createHTMLDocument('').createElement('div'); d.innerHTML = String((body || '') == null ? '' : (body || '')); return d; })());   /* inert (FE20-3) */
    const heads = new Set([...d.querySelectorAll('[data-clause-id]')].map(h => String(h.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
    const out = [];
    String(text || '').split('\n').forEach((l, i) => { const t = l.trim();
      if (i > 0 && heads.has(t) && gapBefore.has(t) && out.length && out[out.length - 1].trim()) out.push('');
      out.push(l); });
    return out.join('\n');
  } catch (_){ globalThis.hatiQuiet?.('negotiation:negoTextKeepsGaps', _); return text; }
}
/* Kept for callers that still speak text (the round model). */
function negoCommitText(c, text){
  const wasRich = !!(window.isRich && isRich(c.format) && c.redlineText);
  let flattened = false;
  if (wasRich && window.richFromTextEdit){
    const merged = richFromTextEdit(c.redlineText, text);
    if (merged) c.redlineText = merged;
    else { c.redlineText = text; c.format = window.TEXT_FORMAT || 'text'; flattened = true; }
  } else {
    c.redlineText = text;
    if (wasRich){ c.format = window.TEXT_FORMAT || 'text'; flattened = true; }
  }
  if (c.upload && window.isUpload && window.isUpload(c)){
    c.upload.extractedText = text;
    c.upload.textChars = text.length;
  }
  return { flattened };
}

/* ---------- WHAT A COUNTER'S DECISION DOES TO WHAT IT PARKED (13 Sep 2026) ----------
   One function for the stacked counter and the wholesale bundle — a counter is
   a bundle of one. Accepted: every ask still parked under it is answered
   (`superseded`, by this id — the counter's wording already contains theirs).
   Refused: every one still parked under it comes back AS IT STOOD — to the
   table, or back under the earlier counter it was parked under before. An ask
   that has since gone some other way (withdrawn, decided, re-parked elsewhere)
   is not touched: "an ask that has since been decided some other way does not
   return". Reopened: what this counter had answered or released is parked
   again, where it still stands as it was. */
function negoBundleFollow(c, ch, status){
  if (!ch || !Array.isArray(ch.bundle) || !ch.bundle.length) return;
  const now = window.nowISO ? window.nowISO() : new Date().toISOString();
  /* Roots first, then what was parked under them, then what was parked under
     THOSE: an ask goes back under its counter, so that counter has to be back
     on the table before the ask is looked at. Depth is read off the bundle's
     own `counteredBy` links, bounded so a malformed record cannot loop. */
  const byId = new Map(ch.bundle.filter(b => b && b.id).map(b => [b.id, b]));
  const depth = b => { let d = 0, cur = b; while (cur && cur.was === 'countered' && cur.counteredBy && byId.has(cur.counteredBy) && d < byId.size){ cur = byId.get(cur.counteredBy); d++; } return d; };
  const order = ch.bundle.slice().sort((p, q) => depth(p) - depth(q));
  for (const b of order){
    const x = negoChangeById(c, b && b.id); if (!x) continue;
    const parkedHere = x.status === 'countered' && x.counteredBy === ch.id;
    if (status === 'accepted'){
      /* Everything under the accepted counter is answered — and so is anything
         parked under THOSE (an ask of ours their counter had parked): the
         clause now reads the accepted wording, so nothing beneath it can come
         back. Walked, never assumed one deep. */
      if (parkedHere){
        const stack = [x];
        while (stack.length){
          const y = stack.pop();
          for (const z of negoParkedUnder(c, y.id)) stack.push(z);
          y.status = 'superseded'; y.supersededBy = ch.id; y.supersededAt = now;
          /* The deeper ones KEEP `counteredBy` — it is how a reopen puts them
             back under the counter they were parked under. */
          if (y === x) delete y.counteredBy;
        }
      }
    } else if (status === 'rejected'){
      if (!parkedHere) continue;
      /* Back UNDER the earlier counter only while that counter is still on the
         table (pending, or itself parked); under a superseded or withdrawn one
         the ask would point at nothing, so it comes back onto the table. */
      const under = b.was === 'countered' && b.counteredBy ? negoChangeById(c, b.counteredBy) : null;
      if (under && (under.status === 'pending' || under.status === 'countered')){ x.status = 'countered'; x.counteredBy = b.counteredBy; }
      else { x.status = 'pending'; delete x.counteredBy; }
      delete x.counteredAt;
    } else if (status === 'pending'){
      const answered = x.status === 'superseded' && x.supersededBy === ch.id;
      const released = (b.was === 'pending' && x.status === 'pending' && !x.withdrawn)
        || (b.was === 'countered' && x.status === 'countered' && x.counteredBy === b.counteredBy);
      if (answered){ delete x.supersededBy; delete x.supersededAt; }
      if (answered || released){ x.status = 'countered'; x.counteredBy = ch.id; x.counteredAt = now; }
      /* An ask that came back UNDER its own counter on the refusal stays there
         on the reopen: the counter is parked under ch again and carries it. */
      if (answered || released){
        const under = b.was === 'countered' && b.counteredBy ? negoChangeById(c, b.counteredBy) : null;
        if (under && under !== x && under.status === 'countered' && byId.has(under.id)) x.counteredBy = b.counteredBy;
      }
    }
  }
  /* A reopen also brings back what the accept answered BENEATH the bundle —
     asks parked under a parked counter, which kept their `counteredBy` for
     exactly this walk. */
  if (status === 'pending'){
    const ids = new Set(ch.bundle.map(b => b && b.id));
    /* To a fixpoint: a deeper ask comes back only once the one above it has. */
    let moved = true;
    for (let guard = 0; moved && guard <= c.changes.length; guard++){
      moved = false;
      for (const y of c.changes){
        if (!y || ids.has(y.id) || y.status !== 'superseded' || y.supersededBy !== ch.id || !y.counteredBy) continue;
        const under = negoChangeById(c, y.counteredBy);
        if (!under || under.status !== 'countered') continue;
        y.status = 'countered'; y.counteredAt = now; delete y.supersededBy; delete y.supersededAt;
        moved = true;
      }
    }
  }
}
/* The changes parked under a counter that is still undecided. Read raw. */
const negoParkedUnder = (c, id) => (Array.isArray(c && c.changes) ? c.changes : [])
  .filter(x => x && x.status === 'countered' && x.counteredBy === id);

/* ---- WHAT A REFUSAL ABOUT ANOTHER CHANGE IS ALLOWED TO CALL IT ----
   (Young, 15 Sep 2026.) Both of the guards below used to name a change by its
   `#CHG-nnn` id. That was the right handle while the id led every row; since
   the column took the artifact's shape on 14 Sep the CLAUSE leads and the id
   rides the hover, so those two sentences pointed at a string the reader could
   not see on any row. A refusal names what the screen names — the clause,
   through clauseNameShown, which is the one presenting reading — and where
   even that is missing it says "this clause" rather than inventing a handle. */
function negoRefusalClause(other, ch){
  const label = String((other && other.clauseLabel) || (ch && ch.clauseLabel) || '').trim();
  const shown = (label && window.clauseNameShown) ? clauseNameShown(label) : label;
  return shown || i18t('ng_this_clause');
}

/* ---------- deciding a change ----------
   Accept merges that one clause into the document. Reject leaves the clause at
   the baseline and the ask becomes an open point. Reopen puts it back to
   pending. All three are reversible, all three are recorded with the RIGHT
   author — the person deciding is not the person who proposed — and none of
   them moves a hash. */
/* ============================================================================
   ONE DECISION PER NEGOTIATING PARTY  (Young ruled it 22 Sep 2026)

   With one party on the other side a change has one answer and `ch.status` IS
   that answer. With two, it has two, and the question a screen has to put is
   no longer "was this accepted" but "who has answered, and what did they say".

   `ch.decisions` is an ordinary field — a map of party id to `{status, at,
   by}` — and it is ABSENT on every change on file. `negoPartyVerdicts` is the
   ONE reading of where a change stands across the parties, and on a contract
   with fewer than two negotiating parties it answers straight off `ch.status`,
   so nothing about an ordinary negotiation moved.

   TWO RULINGS ARE BUILT IN, both the artifact's recommendations:
     D7 · ONE REFUSAL IS A REFUSAL. A change refused by any party is refused;
          the card names who, and Reopen goes to that party alone.
     · ACCEPTED MEANS ACCEPTED BY EVERYBODY. Until then the wording on
          *As agreed* does not move — which falls out of `ch.status` staying
          `pending` rather than out of a second rule anywhere.
   ========================================================================= */
function negoPartyDecisions(ch){
  return (ch && ch.decisions && typeof ch.decisions === 'object') ? ch.decisions : null;
}
function negoPartyVerdicts(c, ch){
  const parties = (typeof partiesNegotiating === 'function') ? partiesNegotiating(c) : [];
  const single = parties.length < 2;
  /* ONE PARTY (or none named): the change's own status is the whole answer,
     which is what it has always been. */
  if(single){
    return { multi: false, total: parties.length || 1, rows: [],
      accepted: ch && ch.status === 'accepted' ? 1 : 0,
      refused: ch && ch.status === 'rejected' ? 1 : 0,
      waiting: ch && ch.status === 'pending' ? 1 : 0,
      status: (ch && ch.status) || 'pending', refusedBy: [], waitingOn: [] };
  }
  const d = negoPartyDecisions(ch) || {};
  const rows = parties.map(p => {
    const v = d[p.id];
    return { party: p, status: (v && v.status) || 'pending', at: (v && v.at) || '', by: (v && v.by) || '' };
  });
  const accepted = rows.filter(r => r.status === 'accepted');
  const refused = rows.filter(r => r.status === 'rejected');
  const waiting = rows.filter(r => r.status === 'pending');
  /* D7 · ONE REFUSAL IS A REFUSAL, and it outranks any number of acceptances:
     the wording cannot go into the agreement while a party to it says no. */
  const status = refused.length ? 'rejected'
    : (waiting.length ? 'pending' : 'accepted');
  return { multi: true, total: rows.length, rows,
    accepted: accepted.length, refused: refused.length, waiting: waiting.length,
    status, refusedBy: refused.map(r => r.party), waitingOn: waiting.map(r => r.party) };
}
/* The sentence a card prints. Null on an ordinary contract, where the pile
   heading and the status word already say it and a second line would be the
   same fact printed twice. */
function negoPartyLine(c, ch){
  const v = negoPartyVerdicts(c, ch);
  if(!v.multi) return null;
  const names = list => list.map(p => p.name).filter(Boolean).join(', ');
  if(v.refused.length) return i18t('py_dec_refused_by', { who: names(v.refusedBy) });
  if(!v.waiting) return i18t('py_dec_accepted_all');
  if(v.accepted) return i18t('py_dec_mixed', { ok: v.accepted, who: names(v.waitingOn) });
  return i18tn('py_dec_waiting', v.waitingOn.length, { who: names(v.waitingOn) });
}
/* "1 of 2" — drawn beside the row where a change is still collecting answers. */
function negoPartyCount(c, ch){
  const v = negoPartyVerdicts(c, ch);
  return v.multi ? i18t('py_dec_of', { done: v.accepted + v.refused, total: v.total }) : '';
}

function negoResolve(c, id, status, opts = {}){
  negoRefusalClear();   // this attempt's reason only (Deep Check R12-3)
  negoInit(c);
  const ch = negoChangeById(c, id);
  if (!ch) return null;
  if (!['pending', 'accepted', 'rejected'].includes(status)) return null;
  /* A superseded change is off the table — a counter took its place — and a
     thing that is not on the table takes no decision, in either direction. Its
     record is not rewritten and its verbs are not drawn; this line is for the
     callers that arrive by id (an old link's held decision, a replayed
     response code) after the table has moved. Quiet, like the other
     cannot-apply returns here: the surfaces that could ask already show why. */
  if (ch.status === 'superseded') return null;
  /* ---- THE PAIR IS DECIDED TOGETHER (13 Sep 2026) ----
     An ask parked under a counter is answered THROUGH the counter, never on
     its own: accepting the counter answers it, refusing the counter puts it
     back. Deciding it directly would give two changes four outcomes. Refused
     in words, naming the change to decide instead. */
  /* ---- AND THE REFUSAL CARRIES ITS WAY FORWARD (4 Oct 2026, the process
     review) ----
     It was a bare 'err' naming a CHG number. Nothing failed — the reader
     pressed the right idea on the wrong half of a pair — so it is a 'warn'
     naming the CLAUSE (negoRefusalClause), and the page takes them to the
     counter: rlLinkFocus, the one function that lights and scrolls a change's
     card and clause. After the press has finished, so a repaint the caller
     makes cannot take the light off again. Quiet callers stay quiet. */
  if (ch.status === 'countered'){
    if (!opts.quiet){
      const counter = ch.counteredBy ? negoChangeById(c, ch.counteredBy) : null;
      if (window.toast) toast(i18t('ng_countered_go_counter', { clause: negoRefusalClause(counter, ch) }), 'warn');
      if (counter && typeof window.rlLinkFocus === 'function' && typeof setTimeout === 'function')
        setTimeout(() => { try{ window.rlLinkFocus(c, counter.id); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoResolve (1)', _); } }, 0);
    }
    return null;
  }
  /* Read the permission through `window` deliberately, not as a bare call.
     js/core.js declares `const canEdit = …`, which is a LEXICAL binding rather
     than a property of the global object — so a bare `canEdit()` here resolves
     to that binding and cannot be substituted, while `window.canEdit` is the
     name every other module reaches this function by. */
  if (!opts.side && typeof window.canEdit === 'function' && !window.canEdit()){
    if (window.toast) toast(i18t('ne_viewers_no_decide'), 'err');
    return null;
  }
  /* NOBODY RULES ON THEIR OWN ASK. Enforced here, in the model, and not only in
     the UI — a side that could accept its own proposal could adopt wording the
     other party never saw. */
  if (opts.side && opts.side === ch.authorSide && status !== 'pending'){
    if (window.toast) toast(i18t('ne_not_own_proposal'), 'err');
    return null;
  }
  /* THE SIGNED DOOR, inlined when the Word round trip was removed. It used to
     live in js/wordflow.js as wordDoorClosed(), and losing that file would have
     quietly reduced this to `status === 'Signed'` — dropping the seal and the
     execution stamp from the test. An executed record takes no new decisions,
     however it came to be executed.

     Now asked through negoExecuted, which is that same test under a name. The
     numbering lock reads the identical fact and had no business writing the
     expression out a second time — two copies is how one of them comes to be
     the narrowed version this comment exists to warn about. */
  if (negoWordingFrozen(c)){
    /* ---- QUIET MEANS QUIET, AND THE REASON GOES BACK TO THE CALLER ----
       opts.quiet guarded only logAudit, so this drew a red box even from the
       BACKGROUND POLLER — applyResponse reaches both this and negoResolve with
       quiet:true for exactly this reason and never got it. An owner working
       anywhere in the app got a refusal about a contract they were not looking
       at: the negoSignalReady fault, which this rulebook records as unique and
       is not.
       And the reason is REMEMBERED rather than only shouted, because the
       caller's own message for this case said the wording "does not match any
       clause" — a different and untrue diagnosis, whose stated remedy (fix the
       clause reference) cannot work. The clause matched perfectly; the contract
       is locked because somebody has signed. */
    const why = negoRefuse(negoExecuted(c) ? 'ne_executed_amend' : negoHandedOver(c) ? 'ne_handed_over' : 'ne_signed_frozen');
    if (!opts.quiet && window.toast) toast(why, 'err');
    return null;
  }
  /* ---- NO SECOND ACCEPTANCE SILENTLY DISCARDS A FIRST (15 Aug 2026) ----
     Two rivals measured against the same baseline replay in sequence when the
     agreed wording is rebuilt, so accepting the second used to overwrite the
     first — two "accepted" entries in the history, one wording in the
     contract, nothing said anywhere. The whole market refuses this state: Git
     makes it a conflict a human must resolve, and Word's Combine literally
     halts with "choose which set to keep". With the supersede-on-counter rule
     in the funnel this cannot arise on new work; this guard is for contracts
     that already hold rivals, and it refuses IN WORDS, naming the way out.
     SAME ROUND ONLY: a later round's ask measures the updated clause, so
     cross-round acceptance is sequential composition — how negotiation works —
     and must never be caught. Rejecting stays free: a refusal composes with
     anything. */
  /* ---- AND IT ASKS ABOUT THE WORDS, NOT ABOUT THE CLAUSE (15 Aug 2026) ----
     As first written this refused ANY second acceptance on a clause, and the
     note beside it said the state "cannot arise on new work" because a newly
     filed change supersedes an older rival. That was wrong in one word:
     supersession reaches a change still AWAITING AN ANSWER, never an adopted
     one. So the ordinary act of adopting a change and then editing another part
     of the same clause walked straight into a guard its author expected almost
     never to fire, and was refused. Reported on MK-311.

     The real question is not "is another change adopted here" but "were these
     two measured against the same wording" — see negoMeasuredAlike. Two
     measured from one starting point are rivals and the refusal stands. One
     measured against a text that already contains the other was written on top
     of it, and negoBuildBody's replacement in seq order composes them
     correctly with no change of its own. Legacy changes all carry the baseline
     and so all still compare alike: nothing already on the table is loosened. */
  if (status === 'accepted' && ch.changeType !== 'insertClause'){
    const adopted = c.changes.find(x => x && x !== ch && x.clauseId === ch.clauseId
      && x.status === 'accepted' && x.changeType !== 'insertClause'
      && (x.roundN || 1) === (ch.roundN || 1)
      && negoMeasuredAlike(x, ch));
    if (adopted){
      /* ---- AND IT NAMES SOMETHING THE READER CAN SEE (Young reported it
         15 Sep 2026: "this error makes no sense and it seems it is tied back
         to the old way of how to track changes with the CHG numbers") ----
         It named "#CHG-003". Since the row took the artifact's shape on 14 Sep
         the reference is NOT PRINTED on any row — the clause leads and the id
         rides the hover — so this refusal cited a handle that appears nowhere
         on the screen it interrupts, about a change the reader cannot pick out
         of the column. It names the CLAUSE instead, through clauseNameShown
         like every other screen, and points at the LADDER, which is the one
         place every move on a clause is listed and the settled one can be
         reopened. The way forward is on the same screen as the refusal. */
      const why = negoRefuse('ng_accept_blocked_adopted', { clause: negoRefusalClause(adopted, ch) });
      if (!opts.quiet && window.toast) toast(why, 'err');
      return null;
    }
  }
  /* ---- AND THE MIRROR OF IT: YOU CANNOT PULL THE FLOOR OUT ----
     The rule above lets a change be adopted on top of an adopted one. That
     makes the earlier one LOAD-BEARING: the later change's stored body was
     written over it and carries its wording inside, so reopening the earlier
     one alone would leave that wording standing in the contract with nothing
     adopted behind it — the record saying one thing and the document another,
     which is the whole class of fault the accept guard exists to prevent, let
     in through the other door.

     So the way back is taken in order: reopen or refuse what was built on top
     first. Only for a change something was ACTUALLY built on — a lone adopted
     change, or two rivals measured alike, reopen freely as they always have. */
  if (status === 'pending' && ch.status === 'accepted' && ch.changeType !== 'insertClause'){
    const built = c.changes.find(x => x && x !== ch && x.clauseId === ch.clauseId
      && x.status === 'accepted' && x.changeType !== 'insertClause'
      && (x.roundN || 1) === (ch.roundN || 1)
      && (x.seq || 0) > (ch.seq || 0)
      && !negoMeasuredAlike(x, ch));
    if (built){
      /* THE MIRROR OF THE REFUSAL ABOVE, AND IT NAMED AN ID TOO. Same fault,
         same fix: the clause by the name every screen prints, and the ladder
         as the place the later move is reached. */
      const why = negoRefuse('ng_reopen_blocked_downstream', { clause: negoRefusalClause(built, ch) });
      if (!opts.quiet && window.toast) toast(why, 'err');
      return null;
    }
  }
  const who = String(opts.by || (window.currentUser && window.currentUser()?.name) || 'System');
  const prev = ch.status;
  /* ---- A DECISION IS RECORDED AGAINST THE PARTY THAT MADE IT (22 Sep 2026) ----
     `opts.partyId` arrives with an answer that came back down a party's own
     link. Absent — which it is on every ordinary contract and every decision
     on file — nothing below runs and the change's own status is the whole
     answer, exactly as before.

     WHERE IT IS PRESENT the party's verdict is stored and `status` is then
     RE-READ from the roll-up: accepted only when every negotiating party has
     accepted, refused the moment one refuses (D7). So a first acceptance on a
     three-way contract leaves the change pending and the agreed wording
     unmoved, which is what "accepted when all have accepted" means. */
  let rolled = status;
  const pid = String(opts.partyId || '');
  if(pid && typeof partiesNegotiating === 'function' && partiesNegotiating(c).length > 1){
    if(!ch.decisions || typeof ch.decisions !== 'object') ch.decisions = {};
    if(status === 'pending') delete ch.decisions[pid];
    else ch.decisions[pid] = { status, by: who,
      at: (window.nowISO ? window.nowISO() : new Date().toISOString()) };
    rolled = negoPartyVerdicts(c, ch).status;
  }
  status = rolled;
  if (prev === status) return ch;

  negoInvalidateVerification(c);
  ch.status = status;
  negoBundleFollow(c, ch, status);
  /* A withdrawal answers ONE rejection. Rule on the change again — reopen it,
     accept it, refuse it afresh — and the acknowledgement is about a decision
     that no longer stands, so it goes with it. Leaving it would let a stale
     withdrawal report the parties as aligned over a live disagreement. */
  if (ch.withdrawn) ch.withdrawn = null;
  ch.resolvedBy = status === 'pending' ? null : who;
  ch.resolvedAt = status === 'pending' ? null : (window.nowISO ? window.nowISO() : new Date().toISOString());
  ch.reply = String(opts.reply || ch.reply || '').slice(0, 2000) || null;

  negoCommitBody(c, negoResolvedBody(c));
  /* THE NOTES FOLLOW THE WORDING (owner, 11 Nov 2026: "when does the paper update … to reflect the accepted changes
     that remove your concerns", then "Automatically"): a decision may have moved the words Jambo's readings were made
     of; js/triage.js asks, a little later and once for a run of decisions, whether they did, and reads again only
     then. Absent on a stage without it (their page, a test world), where nothing happens. */
  try { if (typeof window !== 'undefined' && typeof window.triageWordingMoved === 'function') window.triageWordingMoved(c); } catch (_){ globalThis.hatiQuiet?.('negotiation:negoResolve (2)', _);}

  const verb = status === 'accepted' ? 'accepted' : status === 'rejected' ? 'rejected' : 'reopened';
  if (window.logAudit) logAudit(c, 'Negotiation',
    `#${ch.id} ${verb} by ${who} — “${ch.summary}” on ${ch.clauseLabel || ch.clauseId},` +
    ` proposed by ${ch.author}` +
    `${status === 'accepted' ? ` · merged into the clean text · fingerprint ${ch.hash}` : ''}` +
    `${status === 'rejected' ? ' · the clause stays at the baseline and the ask travels back as an open point' : ''}` +
    `${status === 'pending' ? ` (was ${prev})` : ''}`);
  if (window.captureVersion && status !== 'pending')
    captureVersion(c, `#${ch.id} ${verb} — ${ch.clauseLabel || ch.clauseId}`, who, { auto: true });
  c.lastAction = window.todayStr ? window.todayStr() : c.lastAction;
  return ch;
}
/* Accept or reject everything still undecided, in one pass. Nothing pending is
   not an error and not a no-op dressed as success — it says so. */
function negoResolveAll(c, status, opts = {}){
  const pending = negoPending(c);
  if (!pending.length) return [];
  const out = [];
  for (const ch of pending){ if (negoResolve(c, ch.id, status, opts)) out.push(ch); }
  return out;
}

/* ---------- withdrawing an ask ----------
   THE DEADLOCK THIS EXISTS TO BREAK.

   "Ready to sign" is gated on the parties being aligned, and a rejected change
   is not agreement — it is one side asking for something and the other side
   saying no. If "aligned" meant only "nothing pending", a refusal would count
   as settled and the button would go green over a live disagreement. If it
   meant "everything accepted", a single refusal would block signature forever
   and neither party could ever get out, which is worse than the bug it fixes.

   So a rejected change is settled when THE PARTY WHO ASKED accepts the refusal
   and takes the ask off the table. That is this verb. It is an acknowledgement,
   not a second rejection: the change keeps its status, its author, its
   fingerprint and its reply, and the record still reads "proposed, refused,
   and the proposer let it go" rather than pretending the ask never happened.

   Only the proposer may press it. A side that could withdraw the OTHER side's
   ask could clear the board of every objection raised against its own wording
   and then report the deal as aligned — the same class of thing negoResolve's
   "nobody rules on their own ask" rule exists to prevent, in the other
   direction. */
function negoWithdraw(c, id, opts = {}){
  negoInit(c);
  const ch = negoChangeById(c, id);
  if (!ch) return null;
  if (ch.status !== 'rejected'){
    if (window.toast) toast(i18t('ne_only_refused_withdraw'), 'err');
    return null;
  }
  const side = opts.side === 'counterparty' ? 'counterparty' : 'owner';
  if (side !== ch.authorSide){
    if (window.toast) toast(i18t('ne_only_asker_withdraw'), 'err');
    return null;
  }
  if (ch.withdrawn) return ch;                    // idempotent; pressing twice is not two events
  const who = String(opts.by || (window.currentUser && window.currentUser()?.name) || 'System');
  ch.withdrawn = { by: who, side, at: (window.nowISO ? window.nowISO() : new Date().toISOString()) };
  if (window.logAudit) logAudit(c, 'Negotiation',
    `#${ch.id} withdrawn by ${who} — “${ch.summary}” was refused and the side that asked for it has`
    + ` accepted the refusal; the point is no longer outstanding between the parties`);
  c.lastAction = window.todayStr ? window.todayStr() : c.lastAction;
  return ch;
}
/* Put a withdrawn ask back on the table. The counterpart to the verb above, for
   the same reason every other decision on this screen is reversible: a control
   that cannot be undone is one people are afraid to press. */
function negoUnwithdraw(c, id, opts = {}){
  const ch = negoChangeById(c, id);
  if (!ch || !ch.withdrawn) return null;
  const side = opts.side === 'counterparty' ? 'counterparty' : 'owner';
  if (side !== ch.authorSide) return null;
  /* ---- NOT ONCE ANYBODY HAS SIGNED (Deep Check R14-7, fresh eyes, 30 Nov 2026) ---- putting a let-go ask back reopens
     a disagreement about wording one party has already signed, which no door may do (negoWordingFrozen, as negoResolve
     refuses); the server refuses the same save. Letting an ask go stays open — it settles, it reopens nothing. */
  if (negoWordingFrozen(c)){
    const why = negoRefuse(negoExecuted(c) ? 'ne_executed_amend' : negoHandedOver(c) ? 'ne_handed_over' : 'ne_signed_frozen');
    if (!opts.quiet && window.toast) toast(why, 'err');
    return null;
  }
  const who = String(opts.by || (window.currentUser && window.currentUser()?.name) || 'System');
  ch.withdrawn = null;
  if (window.logAudit) logAudit(c, 'Negotiation',
    `#${ch.id} put back on the table by ${who} — the withdrawal was undone and the refused ask is outstanding again`);
  return ch;
}

/* ---------- retracting an unsent draft ----------
   Withdraw (above) is for an ask the other side has seen and refused; this is
   for one they have never seen. Until the round is handed over a draft exists
   only on its author's desk, so taking it back removes the record outright —
   there is nothing to acknowledge and nobody to notify. A sent or decided
   change is refused here for the same reason Redline.removeChange refuses
   them: deleting what the other side is relying on rewrites history. */
/* THE VERSION OF A CHANGE THAT WAS ON THE TABLE AT THE LAST HAND-OVER, where
   the change has been revised since: the newest of its recorded revisions
   filed at or before `turnAt`. Null where nothing was ever handed over, where
   the change has no revisions, or where every revision is newer than the last
   send. See the note in negoRetractDraft. */
function negoSentVersionOf(c, ch){
  const at = (c && c.negotiation && c.negotiation.turnAt) || null;
  const revs = Array.isArray(ch && ch.revisions) ? ch.revisions : [];
  if (!at || !revs.length) return null;
  for (let i = revs.length - 1; i >= 0; i--)
    if (revs[i] && String(revs[i].createdAt || '') <= String(at)) return { i, rev: revs[i] };
  return null;
}
/* ---- WHO MAY DISCARD OUR UNSENT DRAFT (owner decision D3, 9 Oct 2026) ----
   "A Contributor may discard only their own drafts; the Lead or an admin may
   discard anyone's." Measured before: a contributor's row offered Discard on
   the lead's draft and one press deleted it. The person is the change's
   author (by the suggestion stamp's id where one exists, else by name), and a
   draft a colleague has since revised is no longer only yours. The desk's
   lead may; where the desk rule is off (or nobody leads a desk) the
   contract's owner may too. Nobody
   signed in (a local workspace) answers true — there is nobody to tell apart.
   The server asks the same question of the stored record (srvMayDiscard). */
function negoMayDiscard(c, ch, u){
  const me = u || (window.currentUser ? window.currentUser() : null);
  if (!ch || ch.authorSide === 'counterparty') return true;
  if (!me || (!me.id && !me.name)) return true;
  if (me.role === 'admin') return true;
  const sg0 = ch.suggested;
  const sg = (sg0 && typeof sg0 === 'object') ? sg0 : null;
  /* by id first (the funnel stamps authorId and revisedById), the name only for a change filed before ids were */
  const authorMine = (sg && sg.byId && me.id) ? String(sg.byId) === String(me.id)
    : (ch.authorId && me.id) ? String(ch.authorId) === String(me.id)
    : !!me.name && String(ch.author || '') === String(me.name);
  const revisedByOther = ch.revisedBy && ((ch.revisedById && me.id) ? String(ch.revisedById) !== String(me.id)
    : String(ch.revisedBy) !== String(me.name || ''));
  if (authorMine && !revisedByOther) return true;
  const deskOn = !!(window.deskIsOpen && deskIsOpen(c));
  if (deskOn && window.deskIsLead && deskIsLead(c, me)) return true;
  if (deskOn && window.deskEnforced && deskEnforced()) return false;
  return !!(window.contractOwnedBy && contractOwnedBy(c, me));
}
function negoRetractDraft(c, id, opts = {}){
  negoInit(c);
  const ch = negoChangeById(c, id);
  if (!ch) return null;
  const side = opts.side === 'counterparty' ? 'counterparty' : 'owner';
  if (ch.authorSide !== side){
    if (window.toast) toast(i18t('ne_only_drafter_retract'), 'err');
    return null;
  }
  if (side === 'owner' && !negoMayDiscard(c, ch)){
    if (window.toast) toast(i18t('ne_discard_not_yours'), 'err');
    return null;
  }
  if (ch.status !== 'pending'){
    if (window.toast) toast(i18t('ne_retract_decided'), 'err');
    return null;
  }
  /* ---- WHAT COUNTS AS UNSENT IS THE CALLER'S ANSWER WHERE IT HAS ONE ----
     (owner-reported, 15 Aug 2026 — OI-6, and reproduced before it was touched.)

     negoUnsentAsks measures against the turn stamp, which is the right reading
     on our own record and the wrong one on the counterparty's page. Their copy
     is rebuilt from a share payload on every repaint and holds its own drafts
     in a store of its own; and before the first hand-over there is no turn
     stamp at all, at which point that function answers "nothing on THIS side is
     unsent" for the counterparty by construction. So this refused every draft
     they had ever written — the card drew a Retract button (the page knew the
     draft was unsent) and pressing it produced "this change has already been
     sent", over a change that had never left their browser. Two readings of one
     fact, disagreeing, with the untrue one doing the talking.

     The page holding the drafts is the authority on which of them have gone, so
     it may say. Absent, the model answers as it always has — which is every
     caller on our own side, unchanged. */
  const given = opts.unsentIds;
  const unsent = (given instanceof Set) ? given
    : Array.isArray(given) ? new Set(given.map(String)) : null;
  const isUnsent = unsent ? unsent.has(String(id))
    : negoUnsentAsks(c, side).some(x => x && x.id === id);
  if (!isUnsent){
    if (window.toast) toast(i18t('ne_retract_already_sent'), 'err');
    return null;
  }
  /* ---- NOT WHILE A COLLEAGUE HAS IT (26 Sep 2026, the overnight clean-up) ----
     Once a reviewer cleared a colleague's draft, their row offered Discard on
     it, and one press deleted the requester's work while the review stayed
     open listing a change that no longer existed (measured). A change inside
     an open review is the review's until it is handed back; the server refuses
     the same save. */
  if (side === 'owner' && window.reviewInOpen && reviewInOpen(c, ch)){
    if (window.toast) toast(i18t('ne_retract_in_review'), 'err');
    return null;
  }
  /* ---- A SENT ASK, REVISED SINCE, IS NOT A DRAFT (the owner's list,
     27 Sep 2026) ----
     "If you revise a change you have already sent, HaTi treats it as unsent.
     Pressing Discard then deletes it completely and writes 'never sent' in the
     audit trail — even though the other side has a copy." A revision is filed
     at its own moment, so the change reads as unsent — which is TRUE of the
     revision: the new wording has not left. What had left is the wording
     before it, and that is what the other side is holding. So Discard throws
     away what is unsent and nothing else: the revisions filed since the last
     hand-over go, and the wording that was on the table comes back, as it was
     filed, with its own fingerprint. A change nobody ever sent is discarded
     whole, as before.
     Asked only on our own reading of what is unsent — where the page holding
     the drafts says (their link), its list is the authority, as above. */
  const back = unsent ? null : negoSentVersionOf(c, ch);
  if (back){
    const dropped = ch.summary || ch.clauseLabel || ch.clauseId;
    const rev = back.rev;
    const cutTop = { ...ch, revisions: undefined };
    for (const k of ['seq', 'hash', 'hashV', 'prevChangeHash', 'clauseId', 'changeType', 'oldText', 'newText',
      'author', 'createdAt', 'ops', 'bodyHtml', 'summary']) ch[k] = rev[k];
    if ('headingText' in rev) ch.headingText = rev.headingText;
    if ('formattingOnly' in rev) ch.formattingOnly = !!rev.formattingOnly;
    if ('revisedBy' in rev){
      if (rev.revisedBy){ ch.revisedBy = rev.revisedBy; ch.revisedAt = rev.revisedAt; }
      else { delete ch.revisedBy; delete ch.revisedAt; }
    }
    ch.updatedAt = rev.createdAt;
    negoKeepDiscarded(c, ch.id, ch.revisions.slice(back.i + 1).concat([cutTop]));
    ch.revisions = ch.revisions.slice(0, back.i);
    /* THE CHAIN HEAD FOLLOWS THE RECORD. The discarded revisions were the
       newest issuances; where nothing was issued after them, the head goes
       back to the newest issuance still on the record, so the next filing
       chains onto a hash that exists. */
    const n = c.negotiation;
    const left = negoIssuances(c);
    const newest = left.length ? left[left.length - 1] : null;
    if (newest && Number(newest.seq || 0) < Number(n.chainSeq || 0)
      && !left.some(x => x.hash === n.chainHead)) n.chainHead = newest.hash;
    negoInvalidateVerification(c);
    const who = String(opts.by || (window.currentUser && window.currentUser()?.name) || 'System');
    if (window.logAudit) logAudit(c, 'Negotiation',
      `#${ch.id}: ${who} discarded the revision that had not been sent (“${dropped}”) — the wording already on the table stands again (“${ch.summary || ch.clauseLabel || ch.clauseId}”), and nothing was withdrawn from anyone`);
    c.lastAction = window.todayStr ? window.todayStr() : c.lastAction;
    return ch;
  }
  const i = c.changes.findIndex(x => x && x.id === id);
  if (i < 0) return null;
  c.changes.splice(i, 1);
  negoKeepDiscarded(c, ch.id, (Array.isArray(ch.revisions) ? ch.revisions : []).concat([{ ...ch, revisions: undefined }]));
  /* ---- AND WHAT IT SET ASIDE COMES BACK ON THE TABLE (Deep Check R12-1, 30 Nov 2026) ----
     Filing this draft superseded every rival on the clause at once (one proposal on the table) — their sent ask, or
     our own of an earlier round. The other side never saw the draft, so nothing answered those asks: they are the
     question on the table again, not history pointing at a change that no longer exists. A rival that had itself
     parked asks (a counter of ours, or of theirs) takes them back under itself before the bundle below lets go of
     the rest. Only asks this draft superseded while pending — an answered ask is superseded only by an ACCEPTED
     counter, and a decided change is never discarded. */
  for (const r of (Array.isArray(c.changes) ? c.changes : [])){
    if (!r || r.status !== 'superseded' || String(r.supersededBy || '') !== String(ch.id)) continue;
    r.status = 'pending'; delete r.supersededBy; delete r.supersededAt;
    for (const b of (Array.isArray(r.bundle) ? r.bundle : [])){
      const x = negoChangeById(c, b && b.id);
      if (x && x.status === 'countered' && x.counteredBy === ch.id) x.counteredBy = r.id;
    }
  }
  /* A retracted counter lets go of what it parked — the asks under it come
     back as they stood, exactly as a refusal would bring them back. */
  negoBundleFollow(c, ch, 'rejected');
  const who = String(opts.by || (window.currentUser && window.currentUser()?.name) || 'System');
  if (window.logAudit) logAudit(c, 'Negotiation',
    `#${ch.id} retracted by ${who} — “${ch.summary || ch.clauseLabel || ch.clauseId}” was never sent, so nothing was withdrawn from anyone`);
  c.lastAction = window.todayStr ? window.todayStr() : c.lastAction;
  return ch;
}

/* ---------- finding a highlighted passage in a clause ----------
   What the browser hands back from a selection is not byte-for-byte what the
   clause model stores: rendering puts line breaks between sub-clauses,
   typography turns straight quotes smart, and pasted wording carries
   non-breaking and zero-width characters. An exact indexOf over that said
   "couldn't be matched" about a passage any reader could see was there.

   The MATCH is tolerant, the ANSWER is exact. Both sides are normalised —
   smart quotes straightened, zero-width characters stripped, whitespace runs
   collapsed to one space — and an index map is kept for the clause while it
   normalises, so a hit comes back as REAL offsets into the clause's stored
   text. A splice at those offsets touches exactly the wording that was
   chosen, never a normalised approximation of it. */
function negoNormChar(ch){
  if (/[“”„«»]/.test(ch)) return '"';   // smart double quotes
  if (/[‘’‚]/.test(ch)) return "'";               // smart single quotes
  if (/[\u200B-\u200D\uFEFF]/.test(ch)) return '';              // zero-width characters
  if (/\s/.test(ch)) return ' ';                                 // \s covers NBSP too
  return ch;
}
function negoNormalizeText(s){
  let out = '';
  for (const ch of String(s == null ? '' : s)){
    const n = negoNormChar(ch);
    if (n === ' ' && (out === '' || out.endsWith(' '))) continue;
    out += n;
  }
  return out.trim();
}
/* Every place a passage occurs, in order. Overlapping occurrences count — the
   scan resumes one character on, not one match on — because the DOM side counts
   the same way, and an occurrence INDEX is only meaningful if both ends of the
   comparison agree on what counts as an occurrence. */
function _negoAllIndexOf(hay, needle){
  const out = [];
  if (!needle) return out;
  for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + 1)) out.push(i);
  return out;
}
/* ---------- THE LIST MARKER THE DOCUMENT PRINTS AND THE SCREEN DOES NOT ----
   richToText writes a clause's list markers into the stored text — "a. ", "2.1.
   ", "• " — because the projection has to read like the paper it came from. The
   browser draws those markers as ::marker pseudo-elements, which are not text
   and are not in what a selection hands back. So a lawyer who highlights across
   two lettered sub-clauses produces "deliver X deliver Y" while the clause
   stores "a. deliver X b. deliver Y", and an honest match over the two finds
   nothing. Lettered and numbered sub-clauses are how contracts are written, so
   this was most of a working day's selections.

   A marker is only a marker at the head of a line. Mid-sentence "(a)" is
   wording — a cross-reference to a sub-clause — and must never be skipped. */
const NEGO_MARKER_RE = /^[ \t]*(?:[•·▪]|\(?(?:[0-9]+(?:\.[0-9]+)*|[a-zA-Z]|[ivxlcdmIVXLCDM]+)[.)])[ \t]+/;
/* The clause flattened for comparison, with an index map home. `dropMarkers`
   additionally skips the line-leading markers above, so a selection that never
   contained them can still be located. The map means the ANSWER is still exact:
   whatever was skipped to find the passage, the offsets returned index the
   stored text and a splice at them touches only the chosen wording. */
function _negoFlatten(H, dropMarkers){
  let text = '';
  const map = [];                                 // flat index → index into H
  let atLineStart = true;
  for (let i = 0; i < H.length; i++){
    if (dropMarkers && atLineStart){
      const m = NEGO_MARKER_RE.exec(H.slice(i));
      if (m){ i += m[0].length - 1; atLineStart = false; continue; }
    }
    const ch = H[i];
    if (ch === '\n') atLineStart = true;
    else if (!/\s/.test(ch)) atLineStart = false;
    const n = negoNormChar(ch);
    if (!n) continue;
    if (n === ' ' && (text === '' || text.endsWith(' '))) continue;
    text += n; map.push(i);
  }
  return { text, map };
}
/* WHICH occurrence of the passage was pointed at. A clause can say "thirty (30)
   days" twice — once for invoices and once for cure periods — and a match that
   always answers the first one files a redline against wording nobody selected,
   silently, because the offsets it returns are perfectly valid. The caller that
   holds a live DOM Range knows which one it was; `opts.occurrence` is how it
   says so. Out of range falls back to the first, which is what this always did.

   `opts.occurrence` is counted on what the SCREEN shows, and the strategies
   below run over what the RECORD stores; the two can disagree about how many
   times a phrase appears (a clause under redline shows struck wording twice
   over). So the index is a preference, never a requirement. */
function negoFindPassage(hay, needle, opts){
  const H = String(hay == null ? '' : hay), N = String(needle == null ? '' : needle);
  if (!N.trim()) return null;
  const nth = Math.max(0, Math.floor(Number((opts && opts.occurrence) || 0)) || 0);
  const pick = list => (list.length ? (nth < list.length ? list[nth] : list[0]) : -1);

  const exact = pick(_negoAllIndexOf(H, N));      // cheap, and offsets fall straight out
  if (exact >= 0) return { start: exact, end: exact + N.length };
  const want = negoNormalizeText(N);
  if (!want) return null;
  /* Typography first, markers only if that fails: dropping markers widens the
     hay, and a passage that matched without doing so matched more exactly. */
  for (const dropMarkers of [false, true]){
    const flat = _negoFlatten(H, dropMarkers);
    const at = pick(_negoAllIndexOf(flat.text, want));
    if (at >= 0) return { start: flat.map[at], end: flat.map[at + want.length - 1] + 1 };
  }
  return null;
}

/* ---------- THE PASSAGE, AS THE SCREEN HANDED IT OVER ----------
   A selection is captured from a live DOM Range and spent later — after a round
   trip to a model, and on the workbench after a conversation that can run for
   minutes. What travels between is this object, and it carries CANDIDATE
   READINGS of the same highlight rather than one string, because the screen and
   the record legitimately disagree about what the clause says:

     as shown  — every word under the highlight. Right for a clean clause, and
                 right for the prompt and the quote the reader is shown.
     baseline  — struck wording kept, inserted wording dropped. What the round
                 baseline holds for a clause carrying a change, decided or not:
                 negoResolve commits to the working body and leaves the round
                 baseline where it was, so the clause the model stores is still
                 the pre-change one.
     current   — struck wording dropped, inserted wording kept. The reading that
                 answers once a baseline has been freshened past the change.

   Trying all three is what stopped a settled redline — accepted last week,
   nothing pending anywhere near it — from being refused as unmatchable, and it
   is why the refusal that remains can be trusted. */
function negoResolvePassage(clauseText, passage, opts){
  const T = String(clauseText == null ? '' : clauseText);
  if (!passage) return null;
  const p = typeof passage === 'string' ? { text: passage } : passage;
  const seen = new Set();
  const tries = [p.text, ...(Array.isArray(p.readings) ? p.readings : [])]
    .map(s => String(s == null ? '' : s))
    .filter(s => s.trim() && !seen.has(s) && seen.add(s));
  const occurrence = (opts && opts.occurrence != null) ? opts.occurrence : p.occurrence;
  for (const needle of tries){
    const hit = negoFindPassage(T, needle, { occurrence });
    if (hit) return { start: hit.start, end: hit.end, needle };
  }
  return null;
}
/* Is this highlight the whole clause? Asked on every reading, and tolerant of
   typography on both sides — otherwise "rephrase this clause" from a heading
   down is a whole-clause rewrite the matcher would have to find inside itself. */
function negoPassageIsWhole(clauseText, passage){
  const T = String(clauseText == null ? '' : clauseText);
  const p = typeof passage === 'string' ? { text: passage } : (passage || {});
  const all = [p.text, ...(Array.isArray(p.readings) ? p.readings : [])];
  const want = negoNormalizeText(T);
  return all.some(s => s != null && String(s).trim()
    && (String(s).trim() === T.trim() || negoNormalizeText(s) === want));
}

/* ---------- talking about a change ----------
   The light channel, attached to one fingerprint. It opens no round, captures
   no version and moves no wording — the same guarantee js/discuss.js makes for
   a clause, made for a change.

   Each comment is stamped with the hash CURRENT WHEN IT WAS WRITTEN. A thread
   outlives the wording it is about: revise a pending change and yesterday's
   objection may be about text that no longer exists. Stamping lets the thread
   say so ("written against an earlier revision") instead of silently
   presenting an old argument as if it were about today's words. */
/* ---------- WHO MAY BE TAGGED, PER ROOM (owner-asked 2 Sep 2026) ----------

   *"have the ability to tag parties in the comments using the @ feature. Only
   those allowed to edit or review the contract can be tagged internally and
   only the parties allowed to edit the contract at the counterparty can be
   tagged in the external part."*

   THE TWO POPULATIONS ARE DISJOINT BY CONSTRUCTION, and that is the whole
   safety argument rather than a filter anybody has to remember: the internal
   room offers COLLEAGUES and the external room offers people at the OTHER
   side, so a colleague's name cannot reach a note that travels. The picker is
   the sign; negoPostComment below is the wall, and it asks this same function.

   IT IS A READING AND ADDS NO STORE. Both halves are worked out from records
   the contract already carries, so there is no roster to maintain and nothing
   to migrate.

   INTERNAL — reviewCandidates, which is ALREADY this product's answer to
   "which colleagues may act on this contract": non-viewers, inside the
   contract's own folder scope, and not yourself. A viewer can neither edit nor
   review, and somebody who cannot see the stream cannot be sent to it. WHERE
   THAT FUNCTION IS NOT LOADED THIS ANSWERS NOTHING rather than falling back to
   a list of its own — a tag list that quietly includes people who may not be
   tagged is worse than no tag list, and a second reading of "who may act here"
   is how the two come to disagree.

   EXTERNAL — the people at the other side THIS RECORD KNOWS BY NAME: the
   counterparty rows on the signing route, and the contact recorded on the
   contract. We cannot know more than that, and inventing more would be the
   product asserting something about their organisation that nobody here has
   been told. */
function negoTagPeople(c, room, opts = {}){
  if (!c) return [];
  /* ---- "IS THIS AN OUTSIDE ROOM" IS NOT A LITERAL (3 Oct 2026) ----
     This read `room === 'external'`, and once an outside room was keyed by its
     party ('p:<id>') that test went FALSE for every real external room — so
     this roster, which is the WALL negoPostComment resolves mentions against,
     served OUR COLLEAGUES into the counterparty's own picker. Caught by f246
     (11), the wall test written for exactly this, on their seat's rendering.
     INTERNAL IS THE ONLY ROOM THAT IS NOT OUTSIDE, so that is the question
     asked — and the default for anything unrecognised is OUTSIDE, because
     offering their people in our room is a smaller fault than offering our
     colleagues in theirs. */
  const ext = room !== 'internal';
  const seen = new Set();
  const out = [];
  const push = (id, name, email) => {
    const nm = String(name || '').trim();
    if (!nm) return;
    const key = nm.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ id: id || null, name: nm, email: String(email || '').trim() });
  };
  if (!ext){
    /* THE ONE READING, ASKED THROUGH window BECAUSE IT LIVES IN js/review.js —
       and answering NOTHING where it is absent, which is the safe direction. */
    const fn = (typeof window !== 'undefined') && window.reviewCandidates;
    if (typeof fn !== 'function') return [];
    let list = [];
    try { list = fn(c) || []; } catch (e){ globalThis.hatiQuiet?.('negotiation:negoTagPeople', e); return []; }
    for (const u of list) push(u && u.id, u && u.name, u && u.email);
    return out;
  }
  const plan = (typeof window !== 'undefined' && typeof window.signerPlan === 'function')
    ? (window.signerPlan(c) || []) : (c.signerPlan || []);
  /* ---- AND ONE PARTY'S ROOM OFFERS ONLY THAT PARTY'S PEOPLE ----
     (Young ruled 3 Oct 2026, with the rooms.) This list is a WALL, not a
     convenience: negoPostComment resolves mentions against it, so whoever is
     not on it cannot be tagged. Before the rooms it was one list for every
     outside party at once, which on a multi-party contract would offer — and
     file — the names of people at a DIFFERENT company.
     `opts.partyId` is additive and absent on every older caller, which then
     gets exactly the list it got before. The absent-means-first rule is the
     signer row's own (see js/parties.js), not a second one invented here. */
  const want = String((opts && opts.partyId) || '').trim();
  const theirs = want && (typeof window !== 'undefined' && window.partiesTheirs)
    ? (partiesTheirs(c) || []) : [];
  const first = theirs.length ? String(theirs[0].id) : '';
  const rowFits = row => !want || String(row.partyId || first) === want;
  for (const row of plan)
    if (row && row.party === 'counterparty' && rowFits(row)) push(row.id, row.name, row.email);
  /* The party's own name and address where one is named, and the record's
     counterparty fields only where it is the first outside party — those two
     fields ARE the first party, as contractParties itself reads them. */
  const party = want ? theirs.find(p => String(p.id) === want) : null;
  if (party) push(null, party.name, party.email);
  if (!want || !party || String(party.id) === first)
    push(null, c.counterpartyName, c.counterpartyEmail);
  return out;
}
/* WHICH OF THOSE PEOPLE A PIECE OF TEXT ACTUALLY NAMES. Matched against the
   room's own population rather than against a pattern, so a bare "@someone"
   nobody here can tag is ordinary text and stays ordinary text — there is no
   way to type a mention of a person the room does not offer. Longest name
   first, or "@Amina" would claim the mention meant for "@Amina Wanjiru". */
function negoMentionsIn(text, people){
  const t = String(text || '');
  const out = [];
  const seen = new Set();
  for (const p of (people || []).slice().sort((a, b) =>
      String(b.name).length - String(a.name).length)){
    const nm = String(p.name || '').trim();
    if (!nm || seen.has(nm.toLowerCase())) continue;
    const at = t.toLowerCase().indexOf('@' + nm.toLowerCase());
    if (at < 0) continue;
    seen.add(nm.toLowerCase());
    out.push({ id: p.id || null, name: nm });
  }
  return out;
}
/* ---- WHERE A NOTE LIVES, AND THERE ARE TWO ANSWERS (owner-asked 2 Sep 2026)
   ----
   *"you should also be able to ... add any notes internally or externally
   unrelated to a redline."*

   A note about a redline lives on that change's own thread. A note about the
   CONTRACT has no change to hang on, so it lives on the contract's — the same
   message shape, the same rooms, the same acts, one field along. `c.thread` is
   minted on first use and absent on every record already on file, so nothing
   needs migrating and no existing reading answers differently.

   ONE READING, so nothing anywhere has to remember which store it is in.
   Called with a change it answers that change's thread; called without one it
   answers the contract's.

   NOT `negoThreadOf`, which is a different question two hundred lines down —
   that one MERGES the local thread with the discussion channel for READING.
   This is where a note is WRITTEN, and it mints the list. */
function negoNoteHome(c, ch){
  const host = ch || c;
  if (!host) return [];
  if (!Array.isArray(host.thread)) host.thread = [];
  return host.thread;
}
/* THE ID IS OPTIONAL AND ITS ABSENCE MEANS THE CONTRACT — never "not found".
   A caller that passes an id we cannot resolve is still refused, because that
   is a caller naming something that is not there; a caller that passes nothing
   is naming the contract, which always is. */
function negoPostComment(c, id, text, opts = {}){
  const onContract = (id == null || id === '');
  const ch = onContract ? null : negoChangeById(c, id);
  if (!c || (!onContract && !ch)) return null;
  const body = String(text == null ? '' : text).trim();
  if (!body) return null;
  const side = opts.side === 'counterparty' ? 'counterparty' : 'owner';
  const who = String(opts.author || (side === 'counterparty'
    ? (c.counterparty || 'The counterparty')
    : ((window.currentUser && window.currentUser()?.name) || 'This workspace'))).trim();
  const thread = negoNoteHome(c, ch);
  /* WHO THIS IS FOR, and the default is the safe one.

     'shared' means it also goes out on the discussion channel and the other
     side reads it. 'internal' means it stays on this record: ch.thread is not
     in the share payload (buildSharePayload, js/core.js) and never has been, so
     an internal note reaches nobody by simply not being posted — there is no
     filter here to get wrong, which is the point.

     Anything that is not exactly 'shared' is internal. A caller that forgets
     the field, or passes something misspelt, keeps the note at home; the
     opposite default would publish a colleague's aside to the counterparty. */
  const visibility = opts.visibility === 'shared' ? 'shared' : 'internal';
  /* A NOTE TO THE OTHER SIDE IS THE LEAD'S WITH THE DESK RULE ON (Deep Check R15-2): refused here, the one writer,
     so every door that files a shared note of ours is held; said once, with who writes to them. */
  if (visibility === 'shared' && side === 'owner' && typeof window !== 'undefined' && typeof window.deskShareNoteBlock === 'function'){
    const why = deskShareNoteBlock(c);
    if (why){ if (window.toast && !opts.quiet) toast(why, 'err'); return null; }
  }
  /* ---- AND WHICH OUTSIDE PARTY IT IS FOR (Young ruled 3 Oct 2026) ----
     Only ever on a SHARED note: on an internal one there is no outside party
     in the question and a stored id would be a fact about nothing.
     VALIDATED AGAINST THE RECORD, never taken on the caller's word — a party
     this contract does not hold is dropped, and the note then reads as every
     note on file does (the first outside party). The sign and the wall agree
     because negoNoteParty applies that same fallback.
     It is WRITTEN rather than left absent, because absent now means "nobody
     said" and that is only the right answer for a note filed before rooms
     existed. A new note knows its room, so it says so. */
  let partyId = '';
  if (visibility === 'shared'){
    const want = String(opts.partyId || '').trim();
    const theirs = (typeof window !== 'undefined' && window.partiesTheirs)
      ? (partiesTheirs(c) || []) : [];
    const hit = want ? theirs.find(p => String(p.id) === want) : null;
    if (hit) partyId = String(hit.id);
  }
  /* THE WRITER'S ID RIDES BESIDE THEIR NAME, and it is what lets the three
     acts below answer "is this yours" without matching on a name alone. The
     name still has to stay: it survives an account being deleted, which is the
     same reasoning that keeps both halves on a contract's owner. Absent on
     every note already on file, so the reading below falls back to the name and
     nothing needs migrating. It travels nowhere — ch.thread is not in the share
     payload, and the channel post beside it carries author and body only. */
  const me = (side === 'owner' && window.currentUser && window.currentUser()) || null;
  const byId = (me && me.id
    && String(who).trim().toLowerCase() === String(me.name || '').trim().toLowerCase())
    ? me.id : null;
  /* ---- WHO WAS TAGGED, AND THE ROOM DECIDES WHO MAY BE ----
     THE WALL, not the sign. The picker only ever offers the room's own people;
     this is what makes that true of the RECORD as well, so a mention that
     reached here any other way — a caller passing its own list, an older path,
     a hand-built object — is dropped rather than stored. Resolved from the
     TEXT against negoTagPeople, so what is filed is exactly what the note
     visibly says, and a name nobody in this room can be tagged by stays
     ordinary text.
     ABSENT WHERE NOBODY WAS TAGGED: every note already on file carries no
     `mentions` key, and none is written for a note that names nobody, so there
     is nothing to migrate and no reading anywhere answers differently. */
  const people = (typeof negoTagPeople === 'function')
    ? negoTagPeople(c, visibility === 'shared' ? 'external' : 'internal',
        partyId ? { ...opts, partyId } : opts) : [];
  const mentions = (typeof negoMentionsIn === 'function')
    ? negoMentionsIn(body, people) : [];
  const msg = { id: negoNoteId(), who, byId, side, visibility,
    at: (window.nowISO ? window.nowISO() : new Date().toISOString()),
    text: body.slice(0, 2000), atHash: (ch && ch.hash) || null };
  if (partyId) msg.partyId = partyId;
  if (mentions.length) msg.mentions = mentions;
  /* ---- ONE SYSTEM (Young asked 11 Sep 2026): a note may be ANCHORED to
     exact words in a clause, and may be a REPLY to another note. Both are
     optional fields, absent on every note already on file. The anchor is
     read back through negoNoteAnchor so a caller cannot store a malformed
     one; a reply names the note it answers by negoNoteKey. */
  const anchor = negoNoteAnchor(opts.anchor);
  if (anchor) msg.anchor = anchor;
  const replyTo = String(opts.replyTo == null ? '' : opts.replyTo).trim();
  if (replyTo) msg.replyTo = replyTo.slice(0, 80);
  thread.push(msg);
  if (window.logAudit) logAudit(c, 'Negotiation',
    `${visibility === 'shared' ? 'Comment' : 'Internal note'} posted on `
    + `${ch ? '#' + ch.id : 'the contract'} by ${who}`
    + ` — the contract is unchanged and no round was opened`
    + (visibility === 'shared' ? '' : '; it stays inside this organisation'));
  return msg;
}

/* ---------- YOUR OWN NOTE ON A CHANGE (owner-ruled 31 Aug 2026) ----------

   A note tied to a redline is an ORDINARY INTERNAL MESSAGE on the change's own
   thread. No new store, no new field on the change, no migration — which is
   what keeps every screen that already reads a thread reading this one for
   free. What these three acts add is the one thing a thread has never allowed:
   changing or removing something you wrote.

   THEY ARE NARROW, AND EACH NARROWING IS A DIFFERENT PROMISE.

   INTERNAL ONLY, and this is the load-bearing one. A 'shared' message has GONE:
   it travelled on the discussion channel and the other side is holding a copy
   that nothing here can reach. Rewriting our half would leave two records of
   one sentence disagreeing, and deleting it would take it off our screen while
   it stayed on theirs — which is worse than not offering the verb at all,
   because from this chair it looks as though it worked.

   OUR SIDE ONLY. The counterparty's page is assembled from a share payload and
   thrown away on the next repaint; it has no thread of its own to edit, and
   `ch.thread` is not in that payload, so their seat cannot reach these at all.

   YOUR OWN WORDS ONLY. A colleague's note is a colleague's. There is no
   supervisory edit here and an admin gets no exception — the thread is a record
   of who said what, and an edit nobody can attribute is worse than the sentence
   somebody wanted changed.

   AND THE THREAD IS STILL APPEND-ONLY FOR EVERYBODY ELSE: every one of these
   refuses rather than falling back to something quieter, and each writes an
   audit line, so a note that was changed or taken away leaves a trail even
   though the sentence itself does not.

   THE LOCAL STORE IS WHAT THEY READ, deliberately: `ch.thread` rather than
   negoMergedThread. A merged thread carries the channel's messages too, and
   those are 'shared' by definition and belong to a store this cannot write to.
   Reading the local half means an unwritable message is not on the list rather
   than on the list and refused. */

/* ---- HAS IT ACTUALLY GONE? (owner-ruled 1 Sep 2026) ----
   A note is EXTERNAL the moment it is written — that is which room it belongs
   to and who it is for. Whether it has REACHED them is a different fact, and
   this product has learned three times over that the two must not be one:
   with no mail provider, outside API mode, or on a refusal, an external note
   sits on our record having travelled nowhere.

   `sentAt` is stamped by whatever succeeded in delivering it, and this is the
   one reading of it. AN OLDER MESSAGE CARRIES NONE, so it answers "not
   delivered" — which is the safe direction: it makes the note editable rather
   than claiming it reached somebody. */
const negoNoteDelivered = m => !!(m && m.sentAt);
/* Is this message one this reader may change? The id first, the name second —
   the reading obligationRecipient already uses, for the same reason: an id
   survives a rename, a name survives the account being deleted.

   A NOTE THAT HAS GONE IS NOT YOURS ANY MORE, and that is the load-bearing
   half: the other side is holding a copy nothing here can reach, so rewriting
   our half would leave two records of one sentence disagreeing and deleting it
   would take it off our screen while it stayed on theirs. ONE THAT HAS NOT GONE
   STILL IS — an external note the channel never carried is a sentence nobody
   else has read, and refusing to let its writer correct it would be a rule
   protecting nothing. */
/* Did this reader WRITE the note — id first, name second — whether or not it
   has since been delivered. The drawer asks it to decide where Delete is
   drawn (greyed with the reason once delivered); negoNoteIsMine is the wall
   that also refuses a delivered one. */
function negoNoteAuthoredBy(msg, user){
  if (!msg) return false;
  if ((msg.side || 'owner') !== 'owner') return false;
  const u = user || (window.currentUser && window.currentUser()) || null;
  if (!u) return false;
  if (msg.byId && u.id) return msg.byId === u.id;
  const a = String(msg.who || '').trim().toLowerCase();
  const b = String(u.name || '').trim().toLowerCase();
  return !!a && a === b;
}
function negoNoteIsMine(msg, user){
  if (!msg || negoNoteDelivered(msg)) return false;
  return negoNoteAuthoredBy(msg, user);
}
/* The note this reader wrote on this change, or null. NEWEST wins, because the
   dialog asks one question — "is there a note here to change?" — and a reader
   who has written twice means the second one. */
function negoMyNote(c, ch, user){
  const own = (ch && Array.isArray(ch.thread)) ? ch.thread : [];
  for (let i = own.length - 1; i >= 0; i--) if (negoNoteIsMine(own[i], user)) return own[i];
  return null;
}
/* Find the message on the record, by identity where we can and by content
   where we cannot: a caller may be holding a copy that came back through a
   merge or a repaint rather than the object on the thread itself. */
function _negoNoteAt(ch, msg){
  const own = (ch && Array.isArray(ch.thread)) ? ch.thread : [];
  let i = own.indexOf(msg);
  if (i >= 0) return i;
  if (!msg) return -1;
  for (let j = own.length - 1; j >= 0; j--){
    const m = own[j];
    if (m && m.at === msg.at && String(m.text || '') === String(msg.text || '')
      && String(m.who || '') === String(msg.who || '')) return j;
  }
  return -1;
}
function negoEditNote(c, ch, msg, text){
  const i = _negoNoteAt(ch, msg);
  if (i < 0) return null;
  const m = ch.thread[i];
  if (negoNoteDelivered(m)){
    if (window.toast) toast(i18t('ng_note_sent'), 'err');
    return null;
  }
  if (!negoNoteIsMine(m)){
    if (window.toast) toast(i18t('ng_note_not_yours'), 'err');
    return null;
  }
  const body = String(text == null ? '' : text).trim();
  if (!body) return negoDeleteNote(c, ch, m);
  if (body === String(m.text || '')) return m;
  m.text = body.slice(0, 2000);
  /* THE HASH IS RE-STAMPED, because the note is being written NOW: leaving
     yesterday's stamp on today's sentence would have the thread announce it as
     "written against an earlier revision" when it was not. */
  m.atHash = ch.hash || null;
  m.editedAt = (window.nowISO ? window.nowISO() : new Date().toISOString());
  if (window.logAudit) logAudit(c, 'Negotiation',
    `${m.visibility === 'shared' ? 'Note' : 'Internal note'} on #${ch.id} edited by ${m.who}`
    + ` — the contract is unchanged and nothing was sent`);
  return m;
}
/* ROUND FOUR (11 Sep 2026): the home may be null — the contract's own thread
   (negoNoteHome) — and a ROOT WITH REPLIES UNDER IT IS REFUSED: the answers
   would be orphaned; mark it done instead. The two older walls stay: not yet
   delivered, and your own. */
function negoDeleteNote(c, ch, msg){
  const home = ch || null;
  const thread = negoNoteHome(c, home);
  let i = _negoNoteAt({ thread }, msg);
  if (i < 0 && msg){ const k = negoNoteKey(msg); i = thread.findIndex(x => negoNoteKey(x) === k); }
  if (i < 0) return false;
  const m = thread[i];
  if (negoNoteDelivered(m)){
    if (window.toast) toast(i18t('ng_note_sent'), 'err');
    return false;
  }
  if (!negoNoteIsMine(m)){
    if (window.toast) toast(i18t('ng_note_not_yours'), 'err');
    return false;
  }
  const k = negoNoteKey(m);
  if (k && thread.some(x => x && x !== m && String(x.replyTo || '') === k)){
    if (window.toast) toast(i18t('ng_np_delete_replies'), 'warn');
    return false;
  }
  thread.splice(i, 1);
  if (window.logAudit) logAudit(c, 'Negotiation',
    `${m.visibility === 'shared' ? 'Note' : 'Internal note'} on ${home ? '#' + home.id : 'the contract'} removed by ${m.who}`
    + ` — the contract is unchanged and nothing was sent`);
  return true;
}
/* Is this comment about wording that has since been revised? A read, never a
   stored flag, so it cannot disagree with the change it describes. */
const negoCommentIsStale = (ch, msg) => !!(ch && msg && msg.atHash && ch.hash && msg.atHash !== ch.hash);

/* ---------- NOTES ARE ONE SYSTEM (Young asked 11 Sep 2026) ----------

   *"I need your solution in how we can implement the comments ecosystem to be
   one ... whenever you want to comment, the comments / chat slide panel slides
   in and you comment there instead ... tagged to the CHG number."*

   A NOTE IS ONE THING: a message on a thread. It always knows its HOME — a
   change's own thread, or the contract's — and its ROOM, internal or external.
   Four small facts were added to the message, every one optional and absent on
   every note already on file, so nothing needs migrating and no older reading
   answers differently:

     id       minted at posting (negoNoteId); a reply names its parent by it.
              negoNoteKey answers the id, or the timestamp for an older note.
     anchor   { clauseId, quote } — the exact words the note is about, read
              back through negoNoteAnchor so a malformed one is never stored.
     replyTo  the key of the note this one answers. A reply is its OWN ACT in
              the drawer (its own box under the note it answers); the box at
              the foot only ever writes a new note.
     done     { at, by } — the thread is finished. Written by negoNoteDone and
              nothing else; absent means open.

   WHERE AN ANCHORED NOTE LIVES is a READING, not a second store: if the clause
   carries a pending change of ours or theirs, the note goes on that change's
   thread (so it is "tagged to the CHG number"); otherwise it goes on the
   contract's thread carrying its clause. negoNoteHomeFor is the one answer.

   WHETHER THE WORDS ARE STILL THERE is also a reading (negoAnchorState): the
   quote is looked for in the clause AS IT NOW STANDS. Absent, the marker on
   the paper turns hollow and says so; the note is never moved to a guess.
   READING MUST NOT WRITE: it reads c.negotiation raw and answers 'unknown'
   where there is none rather than calling into negoInit. */
const NOTE_QUOTE_MAX = 400;
/* THE ONE READING OF A QUOTE'S SHAPE (owner ruled 11 Sep 2026, evening: a
   comment may take several paragraphs). Runs of spaces fold to one, a
   paragraph break is KEPT as one newline, and the cap is the note's. The pin,
   the anchor and the marks all read it, so a quote cannot be one shape on the
   pin and another on the record. Matching is whitespace-blind either way
   (_negoNorm, rlWrapWords), so an older one-line quote still finds its words. */
function negoNoteQuote(q){
  return String(q || '').replace(/\r/g, '').replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim().slice(0, NOTE_QUOTE_MAX);
}
function negoNoteId(){
  return 'nt_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
const negoNoteKey = m => String((m && (m.id || m.at)) || '');
function negoNoteAnchor(a){
  if (!a || typeof a !== 'object') return null;
  const clauseId = String(a.clauseId || '').trim().slice(0, 80);
  const quote = negoNoteQuote(a.quote);
  if (!clauseId || !quote) return null;
  return { clauseId, quote };
}
/* The pending change on this clause, newest first, or null — the CHG a note
   on these words is tagged to. Reads c.changes raw. */
/* ============================================================
   WHICH NOTES ARE NEW TO THIS READER (owner-approved 13 Sep 2026, group 5)
   ============================================================
   The drawer could not say which notes were new. The BELL is not the answer
   and it would be wrong to claim it is: it counts only the notes that NAME
   you, on one contract, and what it remembers lives in that browser rather
   than in the record. A mark on every unread note needs HaTi to remember what
   each reader has read, which is the new piece of record this needs.

   `c.notesRead` is an ordinary field — reader id to the moment they last had
   the drawer open — absent on every record on file, and no migration. It
   NEVER TRAVELS: it is not on the share payload's allow-list, so a
   counterparty is never told who on our side has read what, and it would be a
   strange thing to tell them.

   YOUR OWN NOTE IS NEVER NEW TO YOU. Neither is one written before the last
   time you had this drawer open. A reader who has never opened it sees
   everything as new, which is true. */
function negoNotesReadAt(c, who){
  const map = c && c.notesRead;
  if (!map || typeof map !== 'object') return null;
  const me = who || (window.currentUser ? currentUser() : null);
  const id = me && (me.id || me.email || me.name);
  const at = id ? map[String(id)] : null;
  return at ? String(at) : null;
}
function negoNoteUnread(c, m, who){
  if (!m || !m.at) return false;
  try{ if (window.negoNoteAuthoredBy && negoNoteAuthoredBy(m, who)) return false; }catch(_){ globalThis.hatiQuiet?.('negotiation:negoNoteUnread', _);}
  const seen = negoNotesReadAt(c, who);
  if (!seen) return true;
  return String(m.at) > seen;
}
/* THE ONE WRITER, and it moves only forwards: a drawer opened twice in a
   minute writes once, and an older stamp can never overwrite a newer one. */
function negoMarkNotesRead(c, who){
  if (!c) return null;
  const me = who || (window.currentUser ? currentUser() : null);
  const id = me && (me.id || me.email || me.name);
  if (!id) return null;
  const now = new Date().toISOString();
  c.notesRead = (c.notesRead && typeof c.notesRead === 'object') ? c.notesRead : {};
  if (String(c.notesRead[String(id)] || '') >= now) return null;
  c.notesRead[String(id)] = now;
  return now;
}
function negoNoteHomeFor(c, clauseId){
  const id = String(clauseId || '');
  if (!c || !id) return null;
  const live = (Array.isArray(c.changes) ? c.changes : []).filter(x => x
    && String(x.clauseId) === id && x.status === 'pending' && !x.withdrawn);
  return live.length ? live[live.length - 1] : null;
}
const _negoNorm = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
/* 'live' — the words are in the clause as it stands; 'moved' — the clause is
   there and the words are not; 'gone' — the clause itself is not; 'unknown' —
   this record carries no negotiation to read against; null — no anchor. */
function negoAnchorState(c, m){
  const a = m && m.anchor;
  if (!a) return null;
  if (!c || !c.negotiation) return 'unknown';
  let cl = null;
  try { cl = negoClauseNowById(c, a.clauseId); } catch (e){ globalThis.hatiQuiet?.('negotiation:negoAnchorState', e); cl = null; }
  if (!cl) return 'gone';
  const text = _negoNorm(cl.text || (window.richToText ? richToText(cl.bodyHtml || cl.html || '') : ''));
  return text.includes(_negoNorm(a.quote)) ? 'live' : 'moved';
}
/* THE ONE WRITER OF `done`. `host` is the change the note lives on, or null
   for the contract's own thread. Finds the note by key on the REAL thread, so
   a caller holding a merged copy still marks the record. Writes an audit line
   either way; never travels on its own — the channel copy is patched by the
   caller that has a channel. */
function negoNoteDone(c, host, m, on, user){
  const thread = negoNoteHome(c, host || null);
  const key = negoNoteKey(m);
  const real = thread.find(x => negoNoteKey(x) === key) || null;
  if (!real) return null;
  const u = user || (window.currentUser && window.currentUser()) || null;
  if (on){
    real.done = { at: (window.nowISO ? window.nowISO() : new Date().toISOString()),
      by: String((u && u.name) || (m && m.who) || '') };
  } else {
    delete real.done;
  }
  if (window.logAudit) logAudit(c, 'Negotiation',
    `Note on ${host ? '#' + host.id : 'the contract'} marked ${on ? 'done' : 'open again'} by ${
      (u && u.name) || 'somebody'} — the contract is unchanged`);
  return real;
}
/* ---- A NOTE CAN BE GIVEN TO A COLLEAGUE (Young asked 3 Oct 2026) ----
   `given` is {id, name, due} and is ABSENT on every note already on file, so
   there is nothing to migrate and every older reading answers as it did.

   IT NEVER TRAVELS, and that holds by NOT DOING something rather than by a
   filter anyone could get wrong: an internal thread is not in the share
   payload at all, and the server's `msgMeta` is an allow-list of exactly
   id · replyTo · anchor · done — a field it does not name cannot cross, so
   giving an EXTERNAL note to a colleague is safe too. The other side sees
   their own note and learns nothing about who on our side was asked to
   answer it. f442 pins that allow-list as the wall.

   IT IS A RECORD, NOT A PERMISSION: who may open this contract is decided by
   the stream and the seats, exactly as before. Giving somebody a note says
   who is expected to answer it, and grants nothing. */
function negoNoteGiven(m){
  const g = m && m.given;
  if (!g || typeof g !== 'object') return null;
  const name = String(g.name || '').trim();
  if (!name) return null;
  const due = /^\d{4}-\d{2}-\d{2}$/.test(String(g.due || '')) ? String(g.due) : null;
  return { id: String(g.id || '') || null, name, due };
}
/* Is this note sitting with this reader? Asked of the ID first and the name
   second, the same order `negoNoteAuthoredBy` asks in and for its reason: the
   id is exact, and the name survives an account being deleted. */
function negoNoteForMe(m, user){
  const g = negoNoteGiven(m);
  if (!g) return false;
  const u = user || (window.currentUser && window.currentUser()) || null;
  if (!u) return false;
  if (g.id && u.id) return String(g.id) === String(u.id);
  return String(g.name || '').trim().toLowerCase() === String(u.name || '').trim().toLowerCase();
}
/* THE ONE WRITER OF `given`, built on negoNoteDone's own shape: `host` is the
   change the note lives on or null for the contract's own thread, the note is
   found by key on the REAL thread so a caller holding a merged copy still
   marks the record, and an audit line is written either way. `to` is null to
   take it back. */
function negoNoteGive(c, host, m, to, due, user){
  const thread = negoNoteHome(c, host || null);
  const key = negoNoteKey(m);
  const real = thread.find(x => negoNoteKey(x) === key) || null;
  if (!real) return null;
  const u = user || (window.currentUser && window.currentUser()) || null;
  const name = String((to && to.name) || '').trim();
  if (name){
    real.given = { id: (to && to.id) ? String(to.id) : null, name };
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(due || ''))) real.given.due = String(due);
  } else {
    delete real.given;
  }
  if (window.logAudit) logAudit(c, 'Negotiation',
    name
      ? `Note on ${host ? '#' + host.id : 'the contract'} given to ${name}${
          real.given.due ? ` for ${real.given.due}` : ''} by ${(u && u.name) || 'somebody'} — the contract is unchanged`
      : `Note on ${host ? '#' + host.id : 'the contract'} taken back by ${
          (u && u.name) || 'somebody'} — the contract is unchanged`);
  return real;
}
/* ---- A TICK THAT SAYS "SEEN" (Young asked 3 Oct 2026) ----
   `seen` is a list of {id, name, at} and is ABSENT until somebody ticks, so
   every note already on file reads as seen by nobody and nothing migrates.

   IT IS NEVER A DECISION, and two things follow from that. It writes NO
   AUDIT LINE: a tick per reader per note would bury the trail that records
   what was actually agreed, and "I have read it" is not a fact the record of
   an agreement needs. And it never travels — like `given`, it is not on the
   server's msgMeta allow-list, so the other side never learns how our side
   reads its post. f444 pins both.

   ONE ENTRY PER PERSON. Ticking twice is still one tick; the id answers
   first and the name second, the order negoNoteAuthoredBy asks in. */
function negoNoteSeenBy(m){
  const list = (m && Array.isArray(m.seen)) ? m.seen : [];
  return list.map(x => ({ id: (x && x.id) ? String(x.id) : null,
    name: String((x && x.name) || '').trim(), at: String((x && x.at) || '') }))
    .filter(x => x.name);
}
function negoNoteSeenByMe(m, user){
  const u = user || (window.currentUser && window.currentUser()) || null;
  if (!u) return false;
  return negoNoteSeenBy(m).some(x => (x.id && u.id)
    ? String(x.id) === String(u.id)
    : String(x.name).toLowerCase() === String(u.name || '').trim().toLowerCase());
}
/* THE ONE WRITER of `seen`, on negoNoteDone's own shape: the note is found by
   key on the REAL thread, so a caller holding a merged copy still marks the
   record. Un-ticking takes out YOUR OWN entry and nobody else's. */
function negoNoteSee(c, host, m, on, user){
  const thread = negoNoteHome(c, host || null);
  const key = negoNoteKey(m);
  const real = thread.find(x => negoNoteKey(x) === key) || null;
  if (!real) return null;
  const u = user || (window.currentUser && window.currentUser()) || null;
  if (!u || !String(u.name || '').trim()) return null;
  const mine = x => (x && x.id && u.id) ? String(x.id) === String(u.id)
    : String((x && x.name) || '').trim().toLowerCase() === String(u.name).trim().toLowerCase();
  const list = Array.isArray(real.seen) ? real.seen.filter(x => !mine(x)) : [];
  if (on) list.push({ id: u.id || null, name: String(u.name).trim(),
    at: (window.nowISO ? window.nowISO() : new Date().toISOString()) });
  if (list.length) real.seen = list; else delete real.seen;
  return real;
}
/* Every note on this contract sitting with this reader and not yet done.
   READING MUST NOT WRITE: `negoNoteHome` creates `thread` as a side effect
   and `negoChanges` would create a negotiation, so neither is asked — this
   walks `c.thread` and `c.changes` RAW, the way negoNeedsYouIds does, and a
   contract nobody has written a note on simply answers []. */
function negoNotesForMe(c, user){
  if (!c) return [];
  const u = user || (window.currentUser && window.currentUser()) || null;
  if (!u) return [];
  const out = [];
  const walk = (list, host) => {
    (Array.isArray(list) ? list : []).forEach(m => {
      if (!m || m.done) return;
      if (negoNoteForMe(m, u)) out.push({ m, host, given: negoNoteGiven(m) });
    });
  };
  walk(c.thread, null);
  (Array.isArray(c.changes) ? c.changes : []).forEach(ch => walk(ch && ch.thread, ch));
  return out;
}
/* ---- DECIDED (live notes A, owner 25 Nov 2026) ----
   In OUR OWN room only: a conversation's decision, pinned at its foot — the words of the message it was reached on,
   who decided and when — and a line on the contract's History. Undo takes it back (and says so on the History too).
   Kept on the conversation's FIRST note (`decided`), which never travels: an internal note is not in the share payload
   and `decided` is not on the server's msgMeta allow-list. THE ONE WRITER. */
function negoNoteDecide(c, host, root, msg, on, user){
  const thread = negoNoteHome(c, host || null);
  const key = negoNoteKey(root);
  const real = thread.find(x => negoNoteKey(x) === key) || null;
  if (!real || real.visibility === 'shared') return null;
  const u = user || (window.currentUser && window.currentUser()) || null;
  const who = (u && u.name) || 'somebody';
  const where = host ? '#' + host.id : 'the contract';
  if (on){
    const words = String((msg && msg.text) || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!words) return null;
    real.decided = { key: negoNoteKey(msg), text: words, by: who, byId: (u && u.id) ? String(u.id) : null,
      at: (window.nowISO ? window.nowISO() : new Date().toISOString()) };
    if (window.logAudit) logAudit(c, 'Negotiation', `Decided in the team's notes on ${where}: \u201C${words}\u201D — by ${who}; the contract is unchanged`);
  } else {
    const was = real.decided;
    delete real.decided;
    if (was && window.logAudit) logAudit(c, 'Negotiation', `Decision in the team's notes on ${where} taken back by ${who} — the contract is unchanged`);
  }
  return real;
}
/* Roots and their replies, oldest first, replies under the note they answer.
   A reply whose parent is not on the list reads as a root, so nothing is
   ever hidden by a missing parent. */
function negoNoteThreads(list){
  const all = Array.isArray(list) ? list : [];
  const keys = new Set(all.map(negoNoteKey));
  const replies = new Map();
  const roots = [];
  for (const m of all){
    const to = (m && m.replyTo && keys.has(String(m.replyTo))) ? String(m.replyTo) : null;
    if (!to){ roots.push(m); continue; }
    if (!replies.has(to)) replies.set(to, []);
    replies.get(to).push(m);
  }
  const byAt = (a, b) => String(a.at || '').localeCompare(String(b.at || ''));
  return roots.sort(byAt).map(root => ({ root,
    replies: (replies.get(negoNoteKey(root)) || []).sort(byAt),
    done: !!root.done }));
}
/* The topic key a change's thread shares with js/discuss.js. */
/* ---- WHICH CONVERSATION A NOTE BELONGS TO ----
   A note on a change has that change's own topic. A note on the CONTRACT joins
   the topic this product has always had for exactly that — DISCUSS_GENERAL,
   which is what the Document tab's discussion posts a general comment under.
   NOT A NEW CHANNEL: one conversation about the contract generally, read from
   two screens, is the whole reason to reuse it rather than mint 'contract:'. */
const negoTopicFor = ch => ch ? ('change:' + ch.id) : (window.DISCUSS_GENERAL || 'general');

/* ---------- ONE THREAD PER CHANGE, OUT OF TWO STORES ----------

   A comment on a fingerprint has always had two places to live, and each side
   was reading only one of them.

     ch.thread          — written by negoPostComment, onto the contract record
                          the screen is reading. The owner's record IS the
                          contract, so their own comments landed here and stayed.
     share_messages     — the discussion channel, keyed by topic. The
                          counterparty's copy of the contract is assembled from
                          a share payload and thrown away on the next repaint,
                          so their replies cannot be written to it and go here
                          instead, under topic `change:<id>`.

   The card rendered ch.thread and nothing else. So the owner asked for input on
   a change, the counterparty answered, the answer was filed — correctly, and
   visibly in the discussion panel — and the card that asked the question showed
   no reply at all. Each side could see its own half of a conversation and
   neither could see the other's.

   This is the read that puts them back together. It merges, it does not move
   anything: both stores keep exactly what they held, and the ordering is by
   time so an exchange reads in the order it happened.

   Identical text from the same side in both stores is ONE message, not two —
   the owner's comments are written to the thread and posted to the channel, so
   without this every one of them would appear twice on their own screen.

   `extra` is passed rather than only read off the record, because the two sides
   hold that list in different places: the owner keeps it on `c._messages`, and
   the counterparty's page has no contract to keep anything on — its copy is
   rebuilt from the share payload on every repaint, so the list lives on the
   page (PORTAL_OPTS.messages) and is handed in. */
function negoMergedThread(c, ch, extra){
  /* WITH NO CHANGE NAMED THIS IS THE CONTRACT'S OWN THREAD — the notes that
     belong to no redline (owner-asked 2 Sep 2026). Everything below is
     unchanged: same shape, same rooms, same merge with the channel, one store
     along. */
  const host = ch || c;
  const own = (host && Array.isArray(host.thread)) ? host.thread : [];
  const all = Array.isArray(extra) ? extra
    : ((c && Array.isArray(c._messages)) ? c._messages : []);
  if (!host || !all.length) return own;
  const topic = negoTopicFor(ch);
  /* THE TIMESTAMP IS DELIBERATELY NOT IN THE KEY, and leaving it in would put
     every one of the owner's own comments on the screen twice. A comment they
     post is written to `ch.thread` stamped by their browser and posted to the
     channel stamped by the server — same words, same author, same side, two
     clocks. Author, side and wording identify a message; the moment it was
     recorded identifies which copy of it you are holding. */
  const key = m => `${m.side || ''}|${String(m.who || '').trim()}|${String(m.text || '').replace(/\s+/g, ' ').trim()}`;
  const have = new Set(own.map(key));
  const extras = [];
  /* ---- THE CHANNEL CARRIES THE NOTE'S OWN FACTS (11 Sep 2026) ----
     A channel message may ride a `meta` — the id, anchor, replyTo and done
     the writer's own record holds — so a note the other side pinned to words,
     or a reply of theirs, reads on our seat exactly as one of ours does.
     `done` is the one fact that can move on the channel copy AFTER our own
     copy was written (the other side marked our note done), so where a twin
     of a local note carries it and the local one does not, the DRAWING takes
     it from the twin. The record is untouched: this is a read. */
  const twins = new Map();
  for (const m of all){
    if (!m || String(m.topic || '') !== topic) continue;
    /* A message from the discussion channel is SHARED by definition: it
       travelled. Stamping it here means the badge on a merged thread is right
       for both stores rather than only for the half written locally. */
    const meta = (m.meta && typeof m.meta === 'object') ? m.meta : null;
    /* THEIR TEAM'S ROOM rides the channel but never crosses it: the server serves such a row only to links of
       that party (MSG_SIDE_THEIR_TEAM), and here it is their seat's own internal note */
    const team = m.side === 'their-team';
    const one = { who: m.author, side: team ? 'counterparty' : m.side, at: m.at, text: m.body, atHash: null,
      visibility: team ? 'internal' : 'shared', channelId: m.id };
    /* THE ROOM IT WAS WRITTEN IN rides the merge (Deep Check R3-3, 29 Nov 2026): the channel row names its party, and
       dropped here every party's message read as the FIRST party's — in our rooms and in the Word file for one party */
    if (m.partyId) one.partyId = String(m.partyId).slice(0, 40);
    if (meta){
      if (meta.id) one.id = String(meta.id).slice(0, 80);
      const a = negoNoteAnchor(meta.anchor); if (a) one.anchor = a;
      if (meta.replyTo) one.replyTo = String(meta.replyTo).slice(0, 80);
      if (meta.done && typeof meta.done === 'object') one.done = { at: String(meta.done.at || ''), by: String(meta.done.by || '') };
      /* LIKES that crossed (live notes A): read from the channel copy, a drawing only */
      if (meta.reactions && typeof meta.reactions === 'object') one.reactions = meta.reactions;
      /* READ on their side (live notes B): the server's stamp, the first time their page showed it */
      if (meta.readAt) one.readAt = String(meta.readAt);
    }
    const k = key(one);
    if (have.has(k)){ twins.set(k, one); continue; }
    have.add(k);
    extras.push(one);
  }
  const ownRead = twins.size ? own.map(m => {
    const t = twins.get(key(m));
    if (!t) return m;
    let out = (t.done && !m.done) ? { ...m, done: t.done } : m;
    /* LIVE NOTES B: their Read stamp, and THEIR likes on our note, ride the channel copy — read onto the drawing only */
    if (t.readAt && !out.readAt) out = { ...out, readAt: t.readAt };
    const theirRx = t.reactions && typeof t.reactions === 'object' ? t.reactions : null;
    if (theirRx){ const r = { ...(out.reactions || {}) }; let any = false;
      for (const [e, list] of Object.entries(theirRx)) for (const x of (Array.isArray(list) ? list : [])) if (!String(x).startsWith('u:')){ r[e] = (r[e] || []).concat(x); any = true; }
      if (any) out = { ...out, reactions: r }; }
    return (t.channelId != null && out.channelId == null) ? { ...out, channelId: t.channelId } : out;
  }) : own;
  if (!extras.length) return ownRead;
  return ownRead.concat(extras)
    .sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
}
/* The name this was introduced under, kept: it reads better at the call sites
   that only ever have the record to go on. */
const negoThreadOf = (c, ch) => negoMergedThread(c, ch);

/* ---------- IS SOMEBODY WAITING ON AN ANSWER? ----------
   Unread means two things at once, and both have to be true: the last word in
   the thread is THEIRS, and it arrived after the last time this reader opened
   that thread. Either half alone is wrong — "the last word is theirs" nags for
   ever once you have read it and decided not to reply, and "newer than last
   opened" lights up over your own comment.

   `seenAt` is the reader's own record of when they last opened this thread. It
   is a local fact about a person, not a fact about the agreement, so it is kept
   in localStorage per reader and never travels with the contract. */
function negoThreadUnread(msgs, side, seenAt){
  const list = Array.isArray(msgs) ? msgs : [];
  if (!list.length) return false;
  const last = list[list.length - 1];
  if (!last || last.side === side) return false;           // our own word is last
  if (!seenAt) return true;                                // never opened
  return String(last.at || '') > String(seenAt);
}

/* ---------- progress, and the one transition out ---------- */
function negoProgress(c){
  /* A parked ask (`countered`) is answered THROUGH its counter — the counter
     is what is pending, and counting the ask beneath it as "done" would read
     "3 of 4 decided" over one decision and two parked asks. */
  const live = negoChanges(c).filter(x => x.status !== 'superseded' && x.status !== 'countered');
  const total = live.length;
  const done = live.filter(x => x.status !== 'pending').length;
  return { total, done, pending: total - done,
    pct: total ? Math.round((done / total) * 100) : 0 };
}
/* Ready to sign means every change on the table has an answer and there is at
   least one thing that was actually negotiated. It is a READ of the change set,
   never a stored flag — a flag could disagree with the changes it claims to
   summarise, and on this screen that disagreement would be an invitation to
   sign something nobody had finished arguing about. */
function negoReadyToSign(c){
  const p = negoProgress(c);
  return p.total > 0 && p.pending === 0;
}
/* ---------- are the parties actually aligned? ----------
   What gates "Ready to sign", and a stricter question than negoReadyToSign
   above. That one asks whether every change has AN ANSWER, which is the right
   question for "is this round finished". This one asks whether the answers
   amount to AGREEMENT, which is the only honest basis for telling someone a
   contract is ready to be signed.

   The two differ on exactly one case, and it is the case that matters: a
   refused ask. It has an answer, so the round is finished; it is not agreement,
   so the deal is not. It stops being outstanding when the side that asked for
   it withdraws it — see negoWithdraw.

     pending                       → outstanding: nobody has answered
     rejected, not withdrawn       → contested: answered, and the answer was no
     rejected, withdrawn           → settled: the asker let it go
     accepted                      → settled: it is in the wording

   A contract with no changes at all is aligned. There is nothing to disagree
   about, and a first-draft contract sent out clean is the commonest signing
   case there is — refusing to call that aligned would gate the button on a
   negotiation that never happened.

   A READ of the change set, never a stored flag, for the same reason
   negoReadyToSign is: a flag could disagree with the changes it claims to
   summarise, and on this button that disagreement is an invitation to sign
   something nobody had finished arguing about. */
function negoAlignment(c){
  /* Reads c.changes DIRECTLY rather than through negoChanges, which calls
     negoInit and would create a negotiation record — and stamp clause ids into
     the document — on any contract merely asked the question. The dashboard
     asks it of every contract in the portfolio, most of them loaded as
     summaries with their bodies stripped, and a read must not write. */
  const live = (Array.isArray(c && c.changes) ? c.changes : []).filter(x => x && x.status !== 'superseded');
  const pending = live.filter(x => x.status === 'pending');
  const contested = live.filter(x => x.status === 'rejected' && !x.withdrawn);
  return { aligned: !pending.length && !contested.length,
    total: live.length, pending, contested,
    outstanding: pending.concat(contested) };
}
/* ---------- WHAT MUST BE SETTLED BEFORE ANYTHING IS SEALED ----------

   The gate in front of every signature, and the one place both generations of
   the negotiation are asked at once.

   The signing panel has refused to seal over an unresolved redline since E2,
   and it asked `unresolvedRedlines()` — which counts open ROUNDS carrying
   proposed text. That was the whole negotiation once. It is not now: the room
   works change by change on `c.changes`, and a counterparty answering through
   the room creates NO ROUND AT ALL. So the old gate reported nothing
   outstanding over a contract with four unanswered changes on it, and the
   signature went on. A contract was frozen, sealed with a tamper-evident
   fingerprint and distributed to both parties as their record of the deal,
   while a change was still being argued about.

   Both states in the change model stop a signature, and the second is the one
   that gets missed: a REFUSED ask nobody has withdrawn has an answer, so the
   round is finished — but it is not agreement, and sealing over it records
   agreement where there is a live disagreement. That distinction is
   negoAlignment's, and it is deliberately not re-derived here.

   Returns plain sentences a person can act on, because whatever refuses a
   signature has to say what would clear it. */
/* ---- A BLOCKER NAMES THE CLAUSE, NOT THE CHG NUMBER (Young ruled
   15 Sep 2026) ----
   *"it says i have not resolved the changed highlighted even though the CHG #
   is not something that is visible on the redlining processes anymore. Maybe
   name the clause numbers?"*

   THE PRODUCT ALREADY MADE THIS DECISION TWICE. On 14 Sep the redline column
   was rebuilt so the CLAUSE leads every row and the reference rides the hover;
   on 15 Sep negoResolve's two refusals were reworded the same way. These two
   sentences were the last place a CHG id was put in front of a reader as their
   ONLY handle on a change — a precise reference to something they cannot see.

   negoRefusalClause is the naming, so the blocker and the refusal cannot come
   to call one change by two names. THREE THINGS THE LIST OWES A READER and the
   id never did: two changes on one clause say the clause ONCE; a long list
   stops at NG_BLOCK_CLAUSES and counts the rest, because this is a sentence in
   a list and not a report; and a change whose clause cannot be named says "this
   clause" rather than falling back to a number nobody can look up. */
const NG_BLOCK_CLAUSES = 3;
function negoBlockerClauses(list){
  const seen = [], names = [];
  (list || []).forEach(ch => {
    const n = negoRefusalClause(null, ch);
    if (!n || seen.indexOf(n) >= 0) return;
    seen.push(n); names.push(n);
  });
  if (!names.length) return '';
  /* NUMBERED CLAUSES SAID BY THEIR NUMBERS (Round 3, owner's yes 24 Oct 2026): "clauses 20, 7, 12 and 3", never four
     names cut short; ONE clause keeps its name (one place to go), and a list where any has no number keeps names */
  const nums = names.map(n => (String(n).match(/^\s*(\d+(?:\.\d+)*)[.\s]/) || [])[1]);
  if (names.length > 1 && names.length <= NG_BLOCK_CLAUSES && nums.every(Boolean)){
    let list = nums.join(', ');
    try { list = new Intl.ListFormat((typeof langLocale === 'function') ? langLocale() : undefined, { type: 'conjunction' }).format(nums); } catch (_){ globalThis.hatiQuiet?.('negotiation:negoBlockerClauses', _);}
    return i18tn('sgx_nb_clauses_n', nums.length, { list });
  }
  if (names.length <= NG_BLOCK_CLAUSES) return names.join(', ');
  return i18t('ng_block_clauses_more',
    { list: names.slice(0, NG_BLOCK_CLAUSES).join(', '), n: names.length - NG_BLOCK_CLAUSES });
}

function negoSigningBlockers(c){
  const out = [];
  const rounds = (window.unresolvedRedlines ? unresolvedRedlines(c) : 0);
  /* in the reader's language (14 Oct 2026): the signing screen reads these */
  if (rounds) out.push(i18tn('sgx_nb_rounds', rounds, { n: rounds }));
  const a = negoAlignment(c);
  if (a.pending.length){
    const where = negoBlockerClauses(a.pending);
    out.push(i18tn('sgx_nb_pending', a.pending.length, { n: a.pending.length })
      + (where ? i18t('sgx_nb_on', { where }) : ''));
  }
  if (a.contested.length){
    const where = negoBlockerClauses(a.contested);
    out.push(i18tn('sgx_nb_contested', a.contested.length, { n: a.contested.length })
      + (where ? i18t('sgx_nb_on', { where }) : ''));
  }
  /* ---- AND CLOSING THE ROUND DOES NOT SETTLE A REFUSAL (audit finding 6) ----
     negoAlignment reads the LIVE c.changes, which negoAdvanceRound empties: it
     refuses to close over anything still pending, but a refused counterparty
     ask is not pending — it is decided — so it archived cleanly and took the
     block with it. The contract then reported aligned and could be signed over
     a disagreement the other side never withdrew, which is the exact state the
     line above exists to prevent. The refuser settled it by closing the round;
     only the asker's withdrawal is supposed to do that (see negoWithdraw).

     negoOpenPoints is that question asked across ALL rounds — it reads
     negoAllChanges, skips anything withdrawn, and skips anything whose wording
     ended up in the document anyway, so a point that was really resolved does
     not come back. It was computed and had no reader in the product; this is
     the reader. Live ones are already named above, so only the archived
     remainder is added and the two cannot double-count. */
  const seen = new Set(a.contested.map(x => String(x.id)));
  const buried = (window.negoOpenPoints ? negoOpenPoints(c) : [])
    .filter(p => p && !seen.has(String(p.id)));
  if (buried.length) out.push(i18tn('sgx_nb_buried', buried.length,
    { n: buried.length, ids: buried.map(x => '#' + x.id).join(', ') }));
  return out;
}
/* What is stopping this, in words, for the disabled button to say. Never
   "not ready yet": a control that refuses without saying why teaches nothing,
   and the reader is the one person who can clear it. */
function negoAlignmentWhy(c, side){
  const a = negoAlignment(c);
  if (a.aligned) return '';
  const me = side === 'counterparty' ? 'counterparty' : 'owner';
  const bits = [];
  if (a.pending.length)
    bits.push(`${a.pending.length} change${a.pending.length === 1 ? '' : 's'} still waiting on a decision`);
  if (a.contested.length){
    const mine = a.contested.filter(x => x.authorSide === me).length;
    const theirs = a.contested.length - mine;
    if (mine) bits.push(`${mine} of your asks refused — withdraw ${mine === 1 ? 'it' : 'them'} or keep negotiating`);
    if (theirs) bits.push(`${theirs} refused ask${theirs === 1 ? '' : 's'} the other side has not withdrawn`);
  }
  return bits.join(' · ');
}

/* ---------- signalling readiness ----------
   A SIGNAL, NEVER AN INFERENCE. The old rule read the change set and decided
   for the reader that they were ready — resolve the last change and the link
   silently became a signature request. Nobody said they were ready; the
   arithmetic said it for them.

   So readiness is a thing a person does, recorded with who did it, when, and
   which side they were on. The gate above decides whether they MAY press it;
   pressing it is still theirs. It changes no wording, opens no round and signs
   nothing — it tells the other side the deal is done being argued about, and
   the other side is the one who issues the signing link. */
function negoSignalReady(c, opts = {}){
  negoInit(c);
  const side = opts.side === 'counterparty' ? 'counterparty' : 'owner';
  const a = negoAlignment(c);
  /* ---- THE REFUSAL SAYS NOTHING, AND THE CALLER SPEAKS ----
     (owner-reported 23 Aug 2026: "the bottom right says something needs to be
     settled when there were absolutely nothing negotiated ... it keeps popping
     up.")

     This drew a toast, from inside the MODEL, unguarded. Its one caller is
     applyResponse's readiness branch, which runs from the BACKGROUND POLLER —
     so a stale readiness claim retried on every beat put a red box on whatever
     page the reader happened to be standing on, about a contract they were not
     looking at. Measured on a real server: four polls, four boxes, on Insights.

     THE SENTENCE IS NOT LOST — the caller already had its own, guarded by
     `!opts.background`, and that is the one place that knows whether a person
     is watching. A model function that draws is a model function that draws in
     the background, and this is the second time that has cost this product a
     report; a refusal returns null and the caller decides what to say about it.

     THE COUNTERPARTY'S OWN PAGE NEEDS NOTHING HERE: its Ready button is
     disabled while anything is unsettled (see readyOk in js/views/portal.js),
     with the reason on its own tooltip, so nobody can press into this refusal
     from a screen. */
  if (!a.aligned) return null;
  const who = String(opts.by || (window.currentUser && window.currentUser()?.name)
    || (side === 'counterparty' ? (c.counterparty || 'The counterparty') : 'This workspace'));
  const n = c.negotiation;
  n.ready = (n.ready && typeof n.ready === 'object') ? n.ready : {};
  const sig = { by: who, side, at: opts.at || (window.nowISO ? window.nowISO() : new Date().toISOString()),
    email: opts.email || null, round: n.round || 1,
    changes: a.total, accepted: negoChanges(c).filter(x => x.status === 'accepted').length,
    withdrawn: negoChanges(c).filter(x => x.withdrawn).length };
  n.ready[side] = sig;
  if (window.logAudit) logAudit(c, 'Ready to sign',
    `${who} signalled that ${side === 'counterparty' ? 'the counterparty' : 'this workspace'} is ready to sign`
    + ` — round ${sig.round}, ${sig.changes} change${sig.changes === 1 ? '' : 's'} settled`
    + `${sig.accepted ? ` (${sig.accepted} adopted into the wording)` : ''}`
    + `${sig.withdrawn ? `, ${sig.withdrawn} ask${sig.withdrawn === 1 ? '' : 's'} withdrawn` : ''}`
    + '. Nothing has been signed — a signing link has still to be issued.');
  c.lastAction = window.todayStr ? window.todayStr() : c.lastAction;
  return sig;
}
/* Who has signalled, read back. `null` rather than a made-up default, so a
   caller cannot mistake "nobody has said so" for "they said no".

   `stale` is COMPUTED, never stored. A readiness signal describes a change set
   at a moment: everything settled, nothing contested. Propose a new ask after
   it, reopen a decided one, or refuse something afresh, and the signal is still
   a true record of what was said and no longer a true description of where the
   deal stands. Deleting it would erase the fact that it was given; leaving it
   unqualified would have the owner issue a signing link for a contract that had
   gone back into negotiation. So it is kept, and marked. */
/* Has this side actually signed? The counterparty's marks are `counterparty`
   and `external`; everything else on the list is ours. Mirrors signedParties()
   on the server and cpSigned in the workspace's action bar, which had this
   right long before the readiness strip did. */
const negoSideSigned = (c, side) => {
  const sigs = Array.isArray(c && c.signatures) ? c.signatures : [];
  const theirs = s => !!s && (s.party === 'counterparty' || s.party === 'external');
  return side === 'counterparty' ? sigs.some(theirs) : sigs.some(s => s && !theirs(s));
};
/* A SIGNAL OF INTENT, SUPERSEDED BY THE ACT.

   This returned the signal for as long as the record carried it, and the four
   surfaces that read it all stood down on the same condition: the whole
   contract reaching "Executed". Between the first signature and the last, the
   contract is still "Under Review" — so a counterparty who had signed was
   shown, in bold, "Nothing is signed yet", next to their own signature.

   Once a side has signed, their signature is the live fact about them and it
   says more than the signal did. Retired here rather than at each surface,
   because there were four of them: the strip on the Docs page, the banner in
   the room, the same banner on their own page, and the dashboard's count of
   contracts waiting for a signature. */
const negoReadySignal = (c, side) => {
  const n = (c && c.negotiation && c.negotiation.ready) || null;
  if (!n) return null;
  const s = side === 'counterparty' ? 'counterparty' : 'owner';
  const sig = n[s] || null;
  if (!sig) return null;
  if (negoSideSigned(c, s)) return null;
  return { ...sig, stale: !negoAlignment(c).aligned };
};
/* Points the counterparty raised that were refused, and are therefore still
   live between the parties. A rejected change that simply vanishes from the
   document reads as agreement, and it is not.

   Two things this has to get right, and openPointsFor() in js/versioning.js
   already worked both out for the round model — the reasoning is the same here
   and is deliberately not re-derived:

     · It spans EVERY round, not the one in flight. A refusal in round 1 is
       still a refusal in round 5.
     · A point stops being open in TWO ways: the wording they asked for is in
       the document anyway (they got it, by whatever route), or the wording it
       was measured AGAINST is gone (the clause has been renegotiated since, so
       the old ask is about a passage that no longer exists). */
function negoOpenPoints(c){
  const live = String((window.docPlainText ? docPlainText(c) : '') || '').replace(/\s+/g, ' ');
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();
  const out = [];
  for (const x of negoAllChanges(c)){
    if (x.status !== 'rejected' || x.authorSide !== 'counterparty') continue;
    /* A withdrawn ask is not an open point. They asked, we said no, and they
       accepted that — listing it as still live between the parties would
       contradict the acknowledgement they gave. */
    if (x.withdrawn) continue;
    const want = norm(x.newText), had = norm(x.oldText);
    if (want && live.includes(want)) continue;      // they got it in the end
    if (had && !live.includes(had)) continue;       // the clause has moved on since
    out.push({ id: x.id, clauseId: x.clauseId, clauseLabel: x.clauseLabel || null,
      round: x.roundN || null, before: x.oldText, after: x.newText,
      ask: x.note || null, reason: x.reply || null, by: x.author, at: x.resolvedAt || null });
  }
  return out;
}

/* ---------- what changed, as a summary a person can read ----------
   What the Share dialog puts in front of the sender before it sends anything,
   and what travels to the counterparty alongside the link.

   Every line is QUOTED FROM THE RECORD, never composed. A change's summary is
   either the sentence the proposer typed or the mechanical "what goes → what
   arrives" built from its stored ops — the same text the change index shows.
   Machine-written prose about a legal change ("liability was relaxed") is the
   one thing this must not produce, because a reader would act on it.

   Only changes still on the table are listed. A decided change is history, and
   history is what the version list is for. */
function negoChangeSummary(c){
  /* READING MUST NOT WRITE (B-4, 28 Nov 2026): the Send screen asks this of a SIGNED contract too; negoInit there set up a
     negotiation on the screen's copy, and the next save (a read mark) carried it and was refused as changed after signing.
     Read RAW: the changes as stored, the round as stored (1 where none has started). */
  const live = (Array.isArray(c && c.changes) ? c.changes : []).filter(x => x && x.status !== 'superseded');
  const round = (c && c.negotiation && Number(c.negotiation.round)) || 1;
  const label = ch => ch.clauseLabel || ch.clauseId || 'this contract';
  const kind = ch => ch.changeType === 'insertClause' ? 'New clause'
    : ch.changeType === 'deleteClause' ? 'Deletion' : 'Amended';
  const lines = live.map(ch => ({
    id: ch.id, status: ch.status, changeType: ch.changeType,
    clause: label(ch), kind: kind(ch), summary: ch.summary || '',
    author: ch.author, mine: ch.authorSide === 'owner',
    text: `#${ch.id} · ${label(ch)} — ${ch.summary || kind(ch)}`,
  }));
  const pending = lines.filter(x => x.status === 'pending').length;
  const accepted = lines.filter(x => x.status === 'accepted').length;
  const rejected = lines.filter(x => x.status === 'rejected').length;
  return {
    round,
    total: lines.length, pending, accepted, rejected,
    lines,
    /* The plain-text form that goes into an email body. Built here rather than
       at the send site so the dialog and the message cannot disagree about what
       was said to have changed. */
    text: lines.length
      ? `Round ${round} — ${lines.length} change${lines.length === 1 ? '' : 's'} on the table`
        + `${pending ? `, ${pending} awaiting a decision` : ''}:\n`
        + lines.map(x => `  • ${x.text}`).join('\n')
      : `Round ${round} — no changes have been proposed yet. The document is as it stands.`,
  };
}

/* ---------- what Copilot is told about this page ----------
   The room opens HaTi's OWN Copilot panel — same markup, same behaviour, same
   engine — so nothing here builds a chat surface. What it builds is the
   CONTEXT: this contract, this round, these clauses, these changes, so an
   answer is about the negotiation on the screen rather than about contracts in
   general. js/ai.js merges it in aiChatContext() when the room is open.

   Nothing here edits the document, and nothing downstream can: the context is a
   read. A suggestion is text a person reads and may then act on, and acting on
   it goes through negoEditClause like any other edit, filed in that person's
   name. A machine quietly altering a legal instrument is the failure this
   module exists to prevent.

 Capped, because a schedule can be
   thousands of words and a request that never returns is worse than one that
   answers from slightly less. The changes are the part that matters and they
   are sent in full. */
const NEGO_CTX_CHARS = 24000;
function negoCopilotContext(c){
  negoInit(c);
  const clip = (s, n) => { const t = String(s || ''); return t.length > n ? t.slice(0, n) + '…[truncated]' : t; };
  return {
    surface: 'negotiation-room',
    contractId: c.id || null,
    contractNo: c.contractNo || null,
    name: c.name || null,
    counterparty: c.counterparty || null,
    round: negoRound(c),
    turn: negoTurn(c),
    readyToSign: negoReadyToSign(c),
    clauses: negoClauseList(c).map(cl => ({ id: cl.clauseId, label: negoClauseLabel(cl),
      text: clip(cl.text, 2000) })),
    changes: negoChanges(c).filter(x => x.status !== 'superseded').map(ch => ({
      id: ch.id, clause: ch.clauseLabel || ch.clauseId, type: ch.changeType,
      status: ch.status, summary: ch.summary, author: ch.author,
      /* Whole, as this block's own comment always promised ("the changes
         are sent in full") — the 1,200-character clip is gone (30 Sep 2026). */
      currentWording: String(ch.oldText || ''), proposedWording: String(ch.newText || '') })),
    workingText: clip(negoResolvedText(c), NEGO_CTX_CHARS),
  };
}

/* The negotiation record, reduced to what an ANSWER can be built from.

   This is the twin of copilotNegotiation() in server/server.js. There are two
   because the server is a standalone Node process that loads none of these
   modules, and the browser-direct (BYOK) Copilot never reaches the server at
   all — so both engines have to be able to describe a negotiation, and they
   have to describe it the SAME way or an answer would depend on which brain
   happened to be configured. f47 asserts the two field sets match exactly;
   that test is the thing keeping them honest.

   Every field is a READ of what the parties actually did. Nothing here is an
   opinion about the contract: Copilot reports the record and the judgement
   stays with the reader. */
/* ---- EVERY CHANGE, WHOLE (Young, 30 Sep 2026) ----
   No clip on any field and no count cap: the ONE ceiling is the document's
   own, the server's aiDocChars (whose default this mirrors, the same number
   the extracted text keeps), measured over the list newest first; past it the
   oldest stand down and changesOmitted says how many. The server's twin is
   copilotNegotiation. */
const NEGO_COPILOT_CHARS = () => Number(window.EXTRACT_MAX_CHARS) || 200000;
function negoCopilotRecord(c){
  const n = c && c.negotiation;
  const live = Array.isArray(c && c.changes) ? c.changes.filter(x => x && x.status !== 'superseded') : [];
  const rounds = (n && Array.isArray(n.rounds)) ? n.rounds : [];
  const archived = rounds.reduce((acc, r) =>
    acc.concat((r.changes || []).map(x => ({ ...x, roundN: r.n }))), []);
  const all = archived.concat(live);
  if (!n && !all.length) return { active: false, changes: [] };

  const clip = (v, k) => { const t = String(v || ''); return t.length > k ? t.slice(0, k) + '…' : t; };
  const one = x => ({
    id: x.id, round: x.roundN || null, clause: x.clauseLabel || x.clauseId || '',
    type: x.changeType || x.type || 'modify', status: x.status || 'pending',
    proposedBy: x.author || '', side: x.authorSide || '',
    summary: String(x.summary || ''),
    decidedBy: x.resolvedBy || null, decidedAt: x.resolvedAt || null,
    reasonGiven: String(x.reply || negoReasonOf(x) || '') || null,
    currentWording: String(x.oldText || ''), proposedWording: String(x.newText || ''),
  });
  const ceiling = NEGO_COPILOT_CHARS();
  const kept = [];
  let used = 0;
  for (const x of all.slice().reverse()){
    const row = one(x);
    const size = JSON.stringify(row).length;
    if (kept.length && used + size > ceiling) break;
    kept.push(row); used += size;
  }
  const byStatus = k => all.filter(x => (x.status || 'pending') === k).length;
  const versions = Array.isArray(c.versions) ? c.versions : [];
  return {
    active: true,
    round: (n && n.round) || 1,
    turn: (n && n.turn) || 'owner',
    roundsClosed: rounds.length,
    totalChanges: all.length,
    pending: byStatus('pending'), accepted: byStatus('accepted'), rejected: byStatus('rejected'),
    readyToSign: all.length > 0 && byStatus('pending') === 0,
    /* Newest first, so the ceiling drops the oldest rather than the freshest —
       and the count of what was dropped travels, so a cut list can never be
       mistaken for a complete one. */
    changes: kept,
    changesOmitted: all.length - kept.length,
    versionCount: versions.length,
    versions: versions.slice(-20).reverse().map(v => ({ n: v.n, at: v.at || null,
      by: v.by || '', label: clip(v.label, 120) })),
  };
}

/* ---------- looking at any two versions ----------
   The two panes were fixed: this round's baseline on the left, this round's
   working copy on the right. That is the right default and it is not the only
   question people have. "What did this clause say before we conceded it in
   round 2" is answerable from the version list, and was not reachable.

   Every snapshot the contract carries is offered — the live pair plus every
   captureVersion() record — and any two can be put side by side.

   ONE RULE governs what happens then, and it is the reason this is not simply
   a rendering change: a comparison of two OLD versions is HISTORY. The
   fingerprints on the right belong to the round in flight; the differences
   between v2 and v5 are not proposals and there is nobody to accept them. So
   picking anything other than the live pair puts the screen in a read-only
   comparison, and says so. Offering Accept on a difference nobody proposed
   would be inventing a decision. */
/* The comparison key for "is this the same document?". Whitespace-insensitive,
   because two snapshots of one wording taken through different paths differ by
   line breaks and by nothing a reader would call a version. */
const _negoSameDoc = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

/* WHICH ROUND A SNAPSHOT BELONGS TO.
   Stamped at capture from now on. Contracts negotiated before that stamp
   existed carry nothing, so the round is read off the clock instead: a snapshot
   taken before round 1 closed belongs to round 1, one taken before round 2
   closed belongs to round 2, and so on. Anything that still cannot be placed
   falls into the round in flight, which is where an unplaceable snapshot is
   least surprising and never invents a round that is not on the list. */
function negoVersionRound(c, v){
  const cur = negoRound(c);
  const closed = Array.isArray(c.negotiation.rounds) ? c.negotiation.rounds : [];
  let r = (v && typeof v.roundN === 'number' && v.roundN > 0) ? v.roundN : null;
  if (r == null && v && v.at){
    const at = Date.parse(v.at);
    if (!isNaN(at)){
      for (const cr of closed){
        const closedAt = Date.parse(cr.at || '');
        if (isNaN(closedAt) || at <= closedAt){ r = cr.n; break; }
      }
    }
  }
  if (r == null) r = cur;
  return Math.max(1, Math.min(r, cur));
}

function negoVersionOptions(c){
  negoInit(c);
  const cur = negoRound(c);
  const closed = Array.isArray(c.negotiation.rounds) ? c.negotiation.rounds : [];
  /* ROUND FIRST, THING SECOND — "Round 2 - Baseline", not "Original Baseline ·
     round 2". The old names described the pane and buried the round at the end
     of the line, so a list spanning three rounds read as a pile of similar
     phrases and the one fact that ordered it was the last thing on each row.
     The V numbers restart with each round for the same reason: "Round 2 - V1"
     is the first snapshot of round 2, which is the question people ask. The
     snapshot's own number in the version history travels in `sub`, so nothing
     is renamed out of existence — see negoCompareDocHtml, which prints it. */
  const versionsIn = round => {
    const out = [];
    for (const v of (window.listedVersions ? listedVersions(c) : (c.versions || []))){
      if (negoVersionRound(c, v) !== round) continue;
      const body = v.body != null && String(v.body).trim()
        ? String(v.body)
        : negoRichFromLines(v.text || '');
      const named = v.label && v.label !== 'Saved' ? ` · ${v.label}` : '';
      out.push({ key: 'v' + v.n, kind: 'version', n: v.n, roundN: round,
        label: `Round ${round} - V${out.length + 1}${named}`,
        sub: [`v${v.n} in the version history`, v.by, v.at ? String(v.at).slice(0, 10) : null]
          .filter(Boolean).join(' · '),
        body, text: v.text || '' });
    }
    return out;
  };
  /* OLDEST FIRST, top to bottom. The list reads as the sequence the document
     actually went through — every closed round in order, then the wording this
     round started from, then each saved version in the order it was taken, then
     what is on the table now — rather than the newest-first order it had, which
     put the original at the bottom of a list whose first entry changed every
     round, so "which one did we start from" was answered by a different row
     each time. */
  const out = [];
  /* THE ROUNDS THAT ARE OVER. Their wording was stored the moment each round
     closed and was then unreachable from this screen: the selector offered the
     live pair and nothing else, so "what did we start from before we conceded
     that in round 1" had no answer here at all, on a negotiation whose whole
     record was sitting in the contract.

     A closed round's WORKING version is deliberately not a separate entry —
     it is word for word the next round's baseline, which is the row directly
     below it. Two rows, one document, is the noise the choices list exists to
     keep out. */
  for (const r of closed){
    /* The body if the record has one, lifted from the text if it does not — a
       link made before closed rounds travelled carries neither, and a row that
       selects an empty document is worse than no row. */
    out.push({ key: `round${r.n}-baseline`, kind: 'round', roundN: r.n,
      label: `Round ${r.n} - Baseline`,
      sub: `the wording round ${r.n} was measured against`,
      body: (r.baselineBody && String(r.baselineBody).trim())
        ? String(r.baselineBody)
        : negoRichFromLines(r.baselineText || ''),
      text: r.baselineText || '' });
    out.push(...versionsIn(r.n));
  }
  const baseline = {
    key: 'baseline', kind: 'live', roundN: cur,
    label: `Round ${cur} - Baseline`,
    sub: cur > 1
      ? `the wording round ${cur - 1} ended on — what this round is measured against`
      : 'the wording this round is measured against',
    body: negoBaseBody(c), text: negoBaseText(c),
  };
  const working = {
    key: 'working', kind: 'live', roundN: cur,
    label: `Round ${cur} - Working Version`,
    sub: 'proposed redline',
    body: negoResolvedBody(c), text: negoResolvedText(c),
  };
  out.push(baseline, ...versionsIn(cur), working);
  return out;
}

/* ---- WHAT THE DROPDOWN OFFERS, AND WHY IT IS NOT EVERYTHING ----

   Every milestone the product passes takes a snapshot: the template being
   applied, each hand-over, each round closing, the send, the signature. All of
   them are real records and all of them belong in the version history — but a
   pane selector is not the version history. It asks "which two documents do you
   want side by side", and two entries holding WORD FOR WORD the same document
   are not two answers to it.

   That is not hypothetical. A contract opened for the first time offered three
   choices — Original Baseline, Working Version, and `v1 · Template "WH"` — of
   which the first and the third were the identical document under two names.
   One round of negotiation added more of exactly that kind, and the list became
   something to pick through rather than read.

   So a version is OFFERED only when it says something no entry above it already
   says. Nothing is renamed, merged or thrown away: negoVersionOptions still
   returns every one of them, which is what negoVersionByKey resolves against
   and what the version history panel reads — a key that used to work still
   works, it simply is not on the menu when a clearer name for the same document
   already is. */
function negoVersionChoices(c, keep){
  const all = negoVersionOptions(c);
  const wanted = new Set([].concat(keep || []).filter(Boolean));
  const seen = new Set();
  /* THE LIVE PAIR WINS A TIE, wherever it sits in the list. First-seen-keeps-it
     is the right rule between two archived entries, but not against the two
     rows that are always on the menu: a round CLOSING makes its wording the
     next round's baseline, so "Round 1 - V1 · Round 1 closed" and
     "Round 2 - Baseline" are word for word the same document, every time. The
     live row cannot be dropped, so without this both appear and the list is
     back to naming one document twice — the exact thing it exists to prevent,
     arriving through the entries that were added to make history reachable. */
  for (const o of all) if (o.kind === 'live'){
    const k = _negoSameDoc(o.text || '');
    if (k) seen.add(k);
  }
  const out = [];
  for (const o of all){
    const key = _negoSameDoc(o.text || '');
    /* The live pair is always on the menu — they are the two panes' home
       position, and a selector you cannot get back to the live round from is
       the trap the compare bar exists to prevent. So is anything currently
       selected: a <select> whose own value is missing from its options renders
       as blank or silently reassigns itself. */
    if (o.kind === 'live' || wanted.has(o.key) || !key || !seen.has(key)) out.push(o);
    if (key) seen.add(key);
  }
  return out;
}
const negoVersionByKey = (c, key) => negoVersionOptions(c).find(v => v.key === key) || null;
/* Is this pair the live negotiation, or a look back at history? */
const negoIsLivePair = (left, right) =>
  (left || 'baseline') === 'baseline' && (right || 'working') === 'working';

/* Two versions, compared clause by clause.
   Clause ids are durable and live in the document, so a clause can be followed
   across versions even when it has been renumbered or had clauses inserted
   above it — which is exactly what makes this comparison meaningful rather
   than a line-by-line guess. A clause present in one side only is reported as
   added or removed rather than silently skipped. */
function negoCompareVersions(c, leftKey, rightKey){
  const left = negoVersionByKey(c, leftKey || 'baseline');
  const right = negoVersionByKey(c, rightKey || 'working');
  if (!left || !right) return null;
  const seg = html => (window.clauseSegment ? clauseSegment(html || '') : []);
  const L = seg(left.body), R = seg(right.body);
  const byId = list => { const m = new Map(); for (const cl of list) if (cl.clauseId) m.set(cl.clauseId, cl); return m; };
  let lMap = byId(L), rMap = byId(R);

  /* MATCHING TWO SNAPSHOTS THAT DO NOT SHARE CLAUSE IDS.

     A clause is normally matched to its earlier self by the durable id stamped
     into the document. Older snapshots have none: an id is stamped when the
     negotiation starts, so anything captured before that — the template being
     applied, the first share — carries an unstamped body. Matching on id alone
     then found NOTHING in common and reported the two versions as a complete
     replacement: every clause Removed, every clause Added, on two documents
     that differ by one sentence. That is not a diff, it is a failure to
     compare, and it looked like the contract had been rewritten.

     Where the ids do not meet, fall back to what a reader would use: the
     clause's heading, and failing that its position. Both sides get a synthetic
     key so the rest of this function is unchanged — it still matches by key,
     the key is simply derived rather than stored. */
  const overlap = [...rMap.keys()].filter(k => lMap.has(k)).length;
  if (!overlap && (L.length || R.length)){
    const norml = cl => String(negoClauseLabel(cl) || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const keyed = list => {
      const used = new Map();
      return list.map((cl, i) => {
        const h = norml(cl);
        const base = h ? 'h:' + h : 'p:' + i;
        const n = (used.get(base) || 0) + 1;
        used.set(base, n);
        return { ...cl, clauseId: n > 1 ? `${base}#${n}` : base };
      });
    };
    const L2 = keyed(L), R2 = keyed(R);
    L.length = 0; L.push(...L2);
    R.length = 0; R.push(...R2);
    lMap = byId(L); rMap = byId(R);
  }
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();

  const rows = [];
  const seen = new Set();
  for (const cl of R){
    const was = cl.clauseId ? lMap.get(cl.clauseId) : null;
    if (was) seen.add(cl.clauseId);
    if (!was){
      rows.push({ clauseId: cl.clauseId, label: negoClauseLabel(cl), state: 'added',
        ops: [{ op: 'ins', text: cl.text }], oldText: '', newText: cl.text });
      continue;
    }
    if (norm(was.text) === norm(cl.text)){
      rows.push({ clauseId: cl.clauseId, label: negoClauseLabel(cl), state: 'same',
        ops: [{ op: 'keep', text: cl.text }], oldText: was.text, newText: cl.text });
      continue;
    }
    rows.push({ clauseId: cl.clauseId, label: negoClauseLabel(cl), state: 'changed',
      ops: (window.redlineOps ? redlineOps(was.text, cl.text) : []),
      oldText: was.text, newText: cl.text });
  }
  for (const cl of L){
    if (!cl.clauseId || seen.has(cl.clauseId)) continue;
    rows.push({ clauseId: cl.clauseId, label: negoClauseLabel(cl), state: 'removed',
      ops: [{ op: 'del', text: cl.text }], oldText: cl.text, newText: '' });
  }
  const moved = rows.filter(r => r.state !== 'same');
  return { left, right, rows, moved: moved.length,
    live: negoIsLivePair(left.key, right.key),
    summary: moved.length
      ? `${moved.length} clause${moved.length === 1 ? '' : 's'} differ between ${left.label} and ${right.label}`
      : `${left.label} and ${right.label} say the same thing` };
}

/* ---------- the turn model ----------
   Whose move it is. Built on the existing share/response routes — no new
   endpoints, no websockets — because a public no-login URL that mutates a
   contract per click must not exist. */
function negoTurn(c){ return negoInit(c).turn === 'counterparty' ? 'counterparty' : 'owner'; }
function negoHandOver(c, opts = {}){
  const n = negoInit(c);
  const to = opts.to === 'owner' ? 'owner' : 'counterparty';
  /* ---- THE TURN AND THE SEND ARE TWO FACTS, NOT ONE ----
     `turn` is whose move it is. `turnAt` is when work last left our desk — and
     it is the ONLY thing that decides whether an ask has been sent
     (negoUnsentAsks measures against it). Refusing to act when the turn is
     already theirs conflated the two, and the dead end it produced was real:

       the counterparty answers a round and hands back  → turn = owner
       then raises two more asks of their own           → still turn = owner
       and presses Send                                 → "It is already their
                                                          turn", nothing sent

     Their drafts had nowhere to go for the rest of the negotiation unless the
     owner happened to move first. The owner's side had the same trap through
     the share path. So a hand-over to a side that already holds the turn still
     SENDS, when there is something of ours to send — the turn does not move,
     because it is already there, but the work leaves and `turnAt` records it.

     With nothing unsent it stays a no-op, which is the idempotency the share
     path relies on: two callers may both hand over after one send, and the
     second must not stamp again. */
  const alreadyTheirs = n.turn === to;
  const mine = to === 'owner' ? 'counterparty' : 'owner';
  /* opts.sentAnyway: the caller just RELEASED a solo send's hold, so drafts
     that really did travel in this batch read as already-sent to the
     arithmetic (their createdAt predates the last stamp). The idempotency
     this guard exists for is untouched — a second caller after one send
     passes no such flag and still no-ops. */
  /* ---- WHAT THIS SEND LEFT BEHIND IS WRITTEN DOWN (4 Oct 2026) ----
     A change a reviewer held, one still out with a reviewer, and a colleague's
     open suggestion are all UNSENT asks, and buildSharePayload leaves every
     one of them out. Measured against the turn stamp alone they read as sent
     the moment the stamp below moved — so the NEXT send was no longer told to
     withhold them, and they went to the other side with nobody having cleared
     them. Asked BEFORE the stamp, while they are still unsent, and kept on the
     record as `keptIds`: negoUnsentAsks keeps them unsent until a hand-over at
     which they are no longer withheld, which is the send that carries them.
     f154's rule is untouched — a kept-back change never reached them. */
  const kept = to === 'counterparty' ? negoWithheldNow(c) : null;
  /* The idempotency below asks what would actually TRAVEL: a kept-back change
     is unsent for as long as it is withheld, and counting it would make every
     second caller after one send stamp again. */
  const travels = negoUnsentAsks(c, mine).filter(x => !(kept && kept.has(x.id)));
  if (alreadyTheirs && !travels.length && !opts.sentAnyway) return null;
  /* ---- THE ROUND CLOSES ITSELF (4 Oct 2026) ----
     A send that hands the table to the other side, after the round on the
     table has already been sent once, starts the next round. The number moves
     so "Round N — sent" names each send once; where the table is quiet the
     decided changes are archived and the agreed wording becomes the baseline,
     by negoAdvanceRound — the one function that has ever done that. */
  const nextRound = (to === 'counterparty' && !alreadyTheirs && negoRoundWasSent(c))
    ? negoAdvanceRound(c, { by: opts.by, auto: true }) : null;
  n.turn = to;
  n.turnAt = (window.nowISO ? window.nowISO() : new Date().toISOString());
  if (kept) n.keptIds = [...kept];
  const by = String(opts.by || (window.currentUser && window.currentUser()?.name) || 'System');
  /* Every turn close snapshots a version, so version compare keeps working and
     the history reads as a sequence of hand-offs rather than a pile of edits. */
  /* LISTED, and it has to be. A hand-over is the one moment in a negotiation
     that a person can name afterwards — "the draft we sent them on Tuesday",
     "what came back". Filed unlisted, a negotiation conducted entirely through
     tracked changes in the room produced a version list reading "0 versions",
     so there was nothing to compare and nothing to go back to unless somebody
     had remembered to press Snapshot before every send. The per-change copies
     stay unlisted; these are the milestones, one per turn. */
  const whom = to === 'counterparty' ? (c.counterparty || 'the counterparty') : 'the owner';
  if (window.captureVersion) captureVersion(c, `Round ${n.round} — sent to ${whom}`, by, { auto: true, listed: true });
  /* Named for what happened. A second batch sent while the turn was already
     theirs is not "the turn was handed over" — it was already there — and an
     audit line claiming otherwise misreads the negotiation for anyone
     reconstructing it later. */
  if (window.logAudit) logAudit(c, 'Negotiation', alreadyTheirs
    ? `Further changes sent to ${whom} by ${by} in round ${n.round} — it was already their turn`
    : `Turn handed to ${to} by ${by} in round ${n.round} — ${negoPending(c).length} change(s) awaiting a decision`);
  /* THEIR COPY NAMES THE SAME ROUND. The send that called this built its
     payload a moment ago, under the old number; the quiet catch-up carries the
     new one to every standing link (it holds back anything still unsent, so it
     can carry nothing new). Absent on a stage without js/core.js. */
  if (nextRound && window.refreshLiveShareQuietly){
    try{ const p = refreshLiveShareQuietly(c); if (p && p.catch) p.catch((err) => { globalThis.hatiQuiet?.('negotiation:negoHandOver (1)', err);}); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoHandOver (2)', _);}
  }
  return { turn: to, at: n.turnAt, moved: !alreadyTheirs, round: n.round, roundMoved: !!nextRound };
}
/* The banner both sides read. A READ of the change set and the turn, so it can
   never claim a state the record does not support. */
/* ASKS OF OURS THE OTHER SIDE HAS NEVER BEEN SHOWN.

   A change is handed over by sending the round, and `turnAt` records when that
   last happened. Anything of ours still pending and filed SINCE then has not
   left the building — nobody on the other side can answer it, because they have
   not seen it.

   This exists because the owner had the same dead end the counterparty's page
   was fixed for: propose something after handing over, and the change was
   filed, pending, with no send anywhere in the room. It waited for THEM to
   answer before we were allowed to tell them what we had asked. */
/* ---- DRAFTS THE SENDER CHOSE TO KEEP BACK (owner-asked 16 Aug 2026) ----
   A card's Send used to be a proxy onto the batch postbox — press one, publish
   everything — which the owner reported as a bug: "if I click on one card to
   send, it sends all the cards." Sending ONE change means the others must
   still read as unsent afterwards, and `turnAt` cannot say that: it is one
   timestamp for the whole desk, so the moment a solo send moves it, every
   older draft would silently flip to "Sent" without ever leaving.

   So the choice is its own record: negotiation.holdIds — the ids of our own
   drafts deliberately kept back from a send. It is read SELF-CLEANING (only
   ids that are still our own pending asks count; a decided, withdrawn or
   superseded change falls out on its own), folded into buildSharePayload's
   held-back set unconditionally exactly as the review's holds are, and
   CLEARED by the batch doors ("Send all N", Publish Round) before they press
   the postbox — a batch door means "send everything", including what a solo
   send once kept back. */
function negoHeldBackIds(c){
  const raw = (c && c.negotiation && Array.isArray(c.negotiation.holdIds))
    ? c.negotiation.holdIds : [];
  if (!raw.length) return [];
  const mine = new Set(negoPending(c).filter(x => x && x.authorSide === 'owner').map(x => x.id));
  return raw.filter(id => mine.has(id));
}
/* Keep back every unsent owner draft EXCEPT the one being sent. Called by the
   per-card send immediately before it presses the one postbox, so the round
   that goes out carries exactly the chosen change. */
function negoHoldOthers(c, keepId){
  const n = negoInit(c);
  const keep = String(keepId == null ? '' : keepId);
  n.holdIds = negoUnsentAsks(c, 'owner').map(x => x.id).filter(id => id !== keep);
  return n.holdIds.length;
}
/* A batch door means "send everything". Nothing else may clear the list — a
   hold that evaporated on a repaint would re-create the reported bug. */
function negoReleaseHold(c){
  if (c && c.negotiation && Array.isArray(c.negotiation.holdIds) && c.negotiation.holdIds.length){
    c.negotiation.holdIds = [];
    return true;
  }
  return false;
}
/* ---- WHAT A SEND KEPT BACK, AND WHY IT IS STILL UNSENT (4 Oct 2026) ----
   `negotiation.keptIds` is written by negoHandOver: the ids of our own unsent
   asks that were WITHHELD at that hand-over (a reviewer's hold, a change still
   out with a reviewer, a colleague's open suggestion). Read self-cleaning like
   holdIds — only ids still our own pending asks count. RAW, so a reading drawn
   beside every clause (ladderUnsent) can ask the same list. */
function negoKeptIds(c){
  const raw = (c && c.negotiation && Array.isArray(c.negotiation.keptIds)) ? c.negotiation.keptIds : [];
  if (!raw.length) return [];
  const live = new Set((Array.isArray(c.changes) ? c.changes : [])
    .filter(x => x && x.status === 'pending' && x.authorSide !== 'counterparty').map(x => x.id));
  return raw.filter(id => live.has(id));
}
/* Everything a send must leave home right now, for its own reasons — the same
   three sets buildSharePayload subtracts besides a solo send's own holds. */
function negoWithheldNow(c){
  const out = new Set();
  try{ if (window.reviewWithheldIds) for (const id of reviewWithheldIds(c)) out.add(id); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoWithheldNow (1)', _);}
  try{ if (window.deskSuggestedIds) for (const id of deskSuggestedIds(c)) out.add(id); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoWithheldNow (2)', _);}
  return out;
}
/* ---- OUR DECISIONS THAT HAVE NOT GONE BACK (8 Oct 2026) ----
   Their asks we have accepted or refused since work last left our desk
   (`turnAt`), while the turn is ours. Nothing is pending, yet the move is
   still ours: they cannot see the answer until we send. Without this the
   room said "Whose move: Neither" and the page offered no visible send.
   RAW — it feeds the list's bands and the column head, and READING MUST NOT
   WRITE. */
function negoUnsentDecisions(c){
  const n = c && c.negotiation;
  if (!n || n.turn === 'counterparty') return [];
  const at = String(n.turnAt || '');
  return (Array.isArray(c.changes) ? c.changes : []).filter(x => x && x.authorSide === 'counterparty'
    && !x.withdrawn && (x.status === 'accepted' || x.status === 'rejected') && String(x.resolvedAt || '') > at);
}
function negoUnsentAsks(c, side){
  const me = side === 'counterparty' ? 'counterparty' : 'owner';
  const at = (c && c.negotiation && c.negotiation.turnAt) || null;
  /* A draft deliberately kept back by a solo send stays unsent whatever the
     turn stamp says — see negoHeldBackIds above. Owner side only: the list is
     only ever written on the owner's desk. And so does one a send WITHHELD
     (negoKeptIds) — it never left either. */
  const hb = me === 'owner' ? new Set([...negoHeldBackIds(c), ...negoKeptIds(c)]) : null;
  /* Measured against a hand-over that actually happened. With no `turnAt` at
     all nothing has ever been sent, and "unsent" is not the useful fact about
     the round — it is simply somebody's turn, and the turn already says so.
     Reading a missing turnAt as "everything is unsent" also mislabels the other
     side's asks: a change of theirs is on our record only because it was sent
     to us, whatever the turn stamp says. */
  return negoPending(c).filter(x => x && x.authorSide === me
    && ((hb && hb.has(x.id))
      || (at ? String(x.createdAt || '') > String(at)
           /* Nothing has ever been handed over. Our own pending asks are
              therefore unsent — the first round is unsent work like any other.
              Theirs are not: a change of theirs is on our record only because
              it was sent to us, whatever the turn stamp says. */
           : me === 'owner')));
}
function negoTurnBanner(c, side){
  negoInit(c);
  const me = side === 'counterparty' ? 'counterparty' : 'owner';
  const turn = negoTurn(c);
  const other = me === 'owner' ? (c.counterparty || 'the counterparty') : ((window.FIRST_PARTY) || 'the owner');
  const mine = negoPending(c).filter(x => x.authorSide !== me).length;
  if (turn === me)
    return { mine: true, unsent: 0, text: mine
      ? `Your turn — ${mine} change${mine === 1 ? '' : 's'} to review`
      : 'Your turn — propose changes or send it back' };
  const sent = c.negotiation.turnAt || null;
  /* AND "WAITING ON THEM" HAS TO BE TRUE TO BE SAID. With an ask of ours they
     have never seen, it is not: they are not the hold-up on a change nobody has
     shown them. The wait is stated as what it is, and the send that clears it
     is offered beside it. */
  const unsent = negoUnsentAsks(c, me).length;
  if (unsent) return { mine: false, unsent, sentAt: sent,
    text: `${unsent} change${unsent === 1 ? '' : 's'} you have not sent yet`
      + ` — ${other} cannot answer ${unsent === 1 ? 'it' : 'them'} until you do` };
  return { mine: false, unsent: 0, sentAt: sent, text: `Waiting on ${other}${sent ? '' : ''}` };
}

/* ---------- advancing the round ----------
   The resolved wording becomes the baseline the NEXT round is measured
   against, and the decided changes are archived onto the round record so the
   history reads as a sequence of decisions rather than one ever-growing pile.
   The archived records keep their hashes and their revisions, which is what
   lets verifyChangeChain walk a six-round history. */
/* ---- WHEN THE ROUND ON THE TABLE BEGAN, AND WHETHER IT HAS GONE OUT ----
   (4 Oct 2026, the round closes itself.) Both RAW — the column head draws the
   first beside every paint and READING MUST NOT WRITE. `roundAt` is stamped by
   negoAdvanceRound from today; a record from before it reads the last archived
   round's close, and round one reads when the negotiation started. */
function negoRoundSince(c){
  const n = c && c.negotiation;
  if (!n) return null;
  if (n.roundAt) return n.roundAt;
  const rs = Array.isArray(n.rounds) ? n.rounds : [];
  if (rs.length && Number(n.round) > 1) return (rs[rs.length - 1] && rs[rs.length - 1].at) || null;
  return n.startedAt || null;
}
/* Has anything changed hands since this round began? The question a send
   asks before it starts the next one: the FIRST send of a round is that
   round's send, every later one that hands the table over is a new round. */
function negoRoundWasSent(c){
  const n = c && c.negotiation;
  if (!n || !n.turnAt) return false;
  return String(n.turnAt) > String(negoRoundSince(c) || '');
}
/* ---- OUR OWN PAPER GOES OUT CLEAN THE FIRST TIME (owner, 12 Nov 2026: "follow those rules"; "Said Once") ----
   THE RULES: our paper, never seen by the other side, goes out as a clean copy; their paper, and anything already
   sent, always shows tracked changes. So on the FIRST send of OUR paper, our own fixes still on the table (pending,
   ours, none under review) become the wording they first see: the baseline moves to them (negoBuildBody, the one
   builder; negoCommitBody, the one commit), and the fixes leave the table for `c.negotiation.folded` — out of
   sight and never sent (the copy's allow-list carries no such field), kept so the chain stays whole
   (negoIssuances) and the history says what was folded, by whom, when.
   It refuses — and the send then goes out as it always did, tracked — wherever any doubt stands: their paper (an
   upload), anything not a Draft, any link on record or not yet read, a round handed over or closed, a change of theirs, anything not
   pending, a change held back or under review, a frozen record. Returns how many fixes were folded. */
function negoFoldOwnFirstSend(c, opts = {}){
  if (!c || !Array.isArray(c.changes) || !c.changes.length) return 0;
  if (c.upload || c.source === 'upload') return 0;
  /* never sent is the record's own word: a Draft (the first send moves it to Under Review, contractLeavesDrafting);
     anything else — received for review, imported, under way — stays tracked */
  if (c.status !== 'Draft') return 0;
  if (negoWordingFrozen(c)) return 0;
  negoInit(c);
  const n = c.negotiation;
  if (n.turnAt || (n.rounds && n.rounds.length) || (Number(n.round) || 1) > 1) return 0;
  /* never sent: read off the links themselves, and only once they are known */
  if (typeof window.sharesKnown !== 'function' || !window.sharesKnown(c)) return 0;
  if (((typeof window.cachedShares === 'function') ? window.cachedShares(c) : []).length) return 0;
  const list = c.changes.filter(Boolean);
  if (list.some(x => x.authorSide !== 'owner' || x.status !== 'pending' || x.withdrawn || x.review)) return 0;
  let held = []; try { held = (typeof window.shareHeldBackIds === 'function') ? (window.shareHeldBackIds(c) || []) : []; } catch (_){ globalThis.hatiQuiet?.('negotiation:negoFoldOwnFirstSend', _); held = []; }
  if (held.length) return 0;
  const ids = new Set(list.map(x => x.id));
  /* A SEND THAT DID NOT GO PUTS IT BACK (Deep Check R9-9): with `opts.hold` (an object) the fold is kept as it stood
     before — `hold.undo()` puts the wording and our fixes back for a refused send — and History says it only once the
     send reached them (`hold.say()`), never "before it was sent" about a send that never happened. */
  const was = opts.hold ? JSON.stringify({ redlineText: c.redlineText, changes: c.changes, negotiation: c.negotiation }) : null;
  const body = negoBuildBody(c, x => ids.has(x.id));
  n.folded = (Array.isArray(n.folded) ? n.folded : []).concat(list.map(x => ({ ...x, thread: (x.thread || []).slice(), revisions: (x.revisions || []).slice() })));
  n.baselineBody = body;
  n.baselineText = window.richToText ? richToText(body) : '';
  negoCommitBody(c, body);
  c.changes = [];
  const who = String(opts.by || (window.currentUser && window.currentUser()?.name) || 'System');
  const where = [...new Set(list.map(x => String(x.clauseLabel || x.clause || '').trim()).filter(Boolean))].slice(0, 6).join(', ');
  const say = () => { if (window.logAudit) logAudit(c, 'Edited',
    `Clean copy for the first send: ${list.length} change${list.length === 1 ? '' : 's'} of ours folded into the wording before it was sent by ${who}` +
    (where ? ` (${where})` : '') + ' — the other side had not seen this paper. Each is kept in the record, never sent.',
    who, { kind: 'fold', ids: list.map(x => x.id) }); };
  if (opts.hold && typeof opts.hold === 'object'){
    let open = true;
    opts.hold.say = () => { if (open){ open = false; say(); } };
    opts.hold.undo = () => { if (!open) return false; open = false; const w = JSON.parse(was);
      c.redlineText = w.redlineText; c.changes = w.changes; c.negotiation = w.negotiation; return true; };
  } else say();
  return list.length;
}
/* how many of our fixes a first send would fold (the Send screen's one line; reads only) */
function negoFoldWouldTake(c){
  if (!c || !Array.isArray(c.changes) || !c.changes.length) return 0;
  if (c.upload || c.source === 'upload') return 0;
  /* never sent is the record's own word: a Draft (the first send moves it to Under Review, contractLeavesDrafting);
     anything else — received for review, imported, under way — stays tracked */
  if (c.status !== 'Draft') return 0;
  try { if (negoWordingFrozen(c)) return 0; } catch (_){ globalThis.hatiQuiet?.('negotiation:negoFoldWouldTake (1)', _); return 0; }
  const n = c.negotiation || {};
  if (n.turnAt || (n.rounds && n.rounds.length) || (Number(n.round) || 1) > 1) return 0;
  if (typeof window.sharesKnown !== 'function' || !window.sharesKnown(c)) return 0;
  if (((typeof window.cachedShares === 'function') ? window.cachedShares(c) : []).length) return 0;
  const list = c.changes.filter(Boolean);
  if (list.some(x => x.authorSide !== 'owner' || x.status !== 'pending' || x.withdrawn || x.review)) return 0;
  let held = []; try { held = (typeof window.shareHeldBackIds === 'function') ? (window.shareHeldBackIds(c) || []) : []; } catch (_){ globalThis.hatiQuiet?.('negotiation:negoFoldWouldTake (2)', _); held = []; }
  return held.length ? 0 : list.length;
}
function negoAdvanceRound(c, opts = {}){
  negoInit(c);
  const p = negoProgress(c);
  /* ---- CALLED BY A SEND, THE NUMBER MOVES EITHER WAY (4 Oct 2026) ----
     negoHandOver asks with `auto` when a send starts the next round. Where the
     table is quiet the round is archived exactly as below; where it is not —
     an answer still owed, an ask parked under a counter, nothing decided at
     all — nothing is archived (an undecided change is not history yet) and
     only the counter moves, so each send that hands the table over is named
     for its own round. The open changes simply carry on into it. */
  const quiet = !p.pending && !negoChanges(c).some(x => x && x.status === 'countered')
    && negoChanges(c).some(x => x.status === 'accepted' || x.status === 'rejected');
  if (opts.auto && !quiet){
    const was = c.negotiation.round;
    c.negotiation.round = was + 1;
    c.negotiation.roundAt = (window.nowISO ? window.nowISO() : new Date().toISOString());
    if (window.logAudit) logAudit(c, 'Negotiation',
      `Round ${was} closed by sending round ${was + 1}` +
      (p.pending ? ` — ${p.pending} change(s) still open carry into it` : ''));
    return { n: was, at: c.negotiation.roundAt, archived: false };
  }
  if (p.pending) return null;                 // an undecided change is not history yet
  /* ---- A PARKED ASK IS NOT HISTORY EITHER (13 Sep 2026) ----
     An ask parked under a counter is answered only when the counter is; the
     counter being undecided is what keeps the round open above, and a parked
     ask whose counter is decided has already been answered or released. So a
     `countered` change here means the record is mid-decision, and closing the
     round over it would archive the very asks a refusal has to bring back. */
  if (negoChanges(c).some(x => x && x.status === 'countered')) return null;
  const decided = negoChanges(c).filter(x => x.status === 'accepted' || x.status === 'rejected');
  if (!decided.length) return null;
  /* Superseded asks are ARCHIVED BESIDE the decided ones, not dropped: a
     countered proposal is history with a fingerprint on it, and `c.changes = []`
     below would otherwise erase it from the record at the exact moment the
     round that superseded it closed. They do not gate the close and do not
     count in the tally — nobody decided them; the table moved past them. */
  const settled = decided.concat(negoChanges(c).filter(x => x.status === 'superseded'));
  const n = c.negotiation.round;
  c.negotiation.rounds = Array.isArray(c.negotiation.rounds) ? c.negotiation.rounds : [];
  c.negotiation.rounds.push({ n, at: (window.nowISO ? window.nowISO() : new Date().toISOString()),
    baselineBody: c.negotiation.baselineBody,
    baselineText: c.negotiation.baselineText,
    changes: settled.map(x => ({ ...x, thread: (x.thread || []).slice(),
      revisions: (x.revisions || []).slice() })) });
  const body = negoResolvedBody(c);
  c.negotiation.baselineBody = body;
  c.negotiation.baselineText = (window.richToText ? richToText(body) : '');
  c.negotiation.baselineFormat = (window.docFormat ? docFormat(c.format) : 'text');
  c.negotiation.round = n + 1;
  c.negotiation.roundAt = c.negotiation.rounds[c.negotiation.rounds.length - 1].at;
  c.changes = [];                             // the archived set lives on the round
  /* A round closing makes the agreed wording the new baseline — that is an
     update to the contract, so it is listed even though nobody asked for it. */
  if (window.captureVersion) captureVersion(c, `Round ${n} closed`, opts.by
    || (window.currentUser && window.currentUser()?.name) || 'System',
    /* Stamped with the round that CLOSED, not the one starting. The counter
       above has already moved, and a snapshot named "Round 1 closed" filed
       under round 2 would be the one entry in the list nobody could place. */
    { auto: true, listed: true, roundN: n });
  if (window.logAudit) logAudit(c, 'Negotiation',
    `Round ${n} closed by ${opts.by || (window.currentUser && window.currentUser()?.name) || 'System'}` +
    ` — ${decided.filter(x => x.status === 'accepted').length} of ${decided.length} changes adopted;` +
    ` the agreed wording is now the baseline for round ${n + 1}`);
  /* N3: a live-numbered contract closes its numbering up HERE, with zero
     manual steps — the round boundary is the one moment the table is quiet by
     construction and the counterparty's sent snapshot is behind us. The N2
     engine does the work (format-preserving, references repointed, ids fixed,
     one audited act), so the numbers stay literal text in the stored document
     and every surface — and every freeze path — reads the same run. A literal
     contract is untouched: it gets the gap notice and the button instead. */
  if (negoLiveNumbered(c) && !negoNumberingLocked(c)){
    try{ negoRenumberApply(c, { by: opts.by, auto: true }); }catch(_){ globalThis.hatiQuiet?.('negotiation:negoAdvanceRound', _); /* the round is closed either way */ }
  }
  return c.negotiation.rounds[c.negotiation.rounds.length - 1];
}
/* ---- A SIGNING LINK CLOSES THE ROUND (4 Oct 2026) ----
   The third door, beside Ready to sign and the outside hand-over: once a
   signing link exists the arguing is over, so the decided changes are archived
   and the agreed wording becomes the baseline the signature rests on. Only
   where a negotiation exists and has changes on its table — issuing a link on
   paper nobody negotiated must not start one (READING MUST NOT WRITE) — and
   negoAdvanceRound refuses on its own where anything is undecided. */
function negoRoundClosesForSigning(c, by){
  if (!c || !c.negotiation || !Array.isArray(c.changes) || !c.changes.length) return null;
  return negoAdvanceRound(c, { by: by || (window.currentUser && window.currentUser()?.name) || 'System' });
}
/* Every change this negotiation has ever carried, live and archived, newest
   round last. What the history panel and the evidence pack read. */
function negoAllChanges(c){
  /* READING MUST NOT WRITE (B-4, 28 Nov 2026): read RAW, never negoInit — the Send screen asks this of a signed contract */
  const out = [];
  const n = c && c.negotiation;
  for (const r of ((n && Array.isArray(n.rounds)) ? n.rounds : [])) out.push(...((r && r.changes) || []).map(x => ({ ...x, roundN: r.n })));
  out.push(...(Array.isArray(c && c.changes) ? c.changes : []).filter(x => x && x.status !== 'superseded'));
  return out;
}
/* A change's wording as it stood at a given hash — the prior revisions being
   recoverable is what makes update-in-place safe. */
function negoRevisionAt(c, id, hash){
  const ch = negoAllChanges(c).find(x => x.id === id);
  if (!ch) return null;
  if (ch.hash === hash) return { ...ch, current: true };
  const r = (ch.revisions || []).find(x => x.hash === hash);
  return r ? { ...r, id, current: false } : null;
}

/* ---------- the redline, as HTML ----------
   RENDERED FROM THE STORED OPS. Never re-diffed. What a reviewer sees is a
   picture of the record, so what was reviewed is provably what was decided on
   — the property that was missing when the diff algorithm changed mid-session
   and the same change started rendering differently on different days. */
function negoChangeHtml(ch, opts = {}){
  if (!ch) return '';
  if (Array.isArray(ch.ops) && ch.ops.length && window.redlineOpsHtml)
    return redlineOpsHtml(ch.ops, opts);
  const e = window.esc || _negoEsc;
  return e(ch.newText || '');
}
/* Kept for callers that hold two strings and no record (the compare surfaces).
   New code files a change and renders its ops. */
function negoDiffHtml(oldText, newText){
  return window.redlineOps ? redlineOpsHtml(redlineOps(oldText, newText)) : _negoEsc(newText);
}

/* ---------- intake normalisation ----------
   The three ways a contract becomes negotiable, converging on ONE shape. This
   is the function that makes the pivot true: after it runs, nothing downstream
   can tell which route the contract arrived by.

     1. standard template  — drafted in the wizard from js/templates.js
     2. custom/user template — state.settings.customTemplates, js/views/library.js
     3. uploaded Word file — docxExtract() in js/docx.js, the one and only place
        Word's format matters from here on

   Returns a descriptor of the normalised document. It does NOT invent wording:
   a contract with no body yet is reported as such rather than given one. */
function negoIntakePath(c){
  if (window.isUpload && window.isUpload(c)) return 'upload';
  if (c.templateId && window.customTemplates && customTemplates().some(t => t.id === c.templateId)) return 'custom-template';
  if (c.templateId) return 'custom-template';
  if (c.template && window.TEMPLATES && TEMPLATES[c.template]) return 'standard-template';
  return c.template ? 'standard-template' : 'unknown';
}
/* Extracted Word text → a rich document, ONE BLOCK PER LINE.
   docxExtract emits one line per Word paragraph, and a Word paragraph is a
   block, so this mapping is a faithful reading rather than a guess. It is also
   the only mapping that survives being negotiated: textToRich() splits on BLANK
   lines, and extracted Word text has none, so a whole contract became a single
   <p> and rewriting one line took the other clauses with it.

   The first heading line is the document's title (<h1>); later ones are section
   headings (<h2>). docLineKind() decides which lines are headings. */
/* STRUCTURE COMES FROM THE WORDING, NOT FROM THE LINE BREAKS.

   This used to emit one <p> per line of the source text, which is only correct
   if every line of the source is a paragraph. Neither intake path produces
   that. The structured PDF reader emits one line per VISUAL line, so a sentence
   that wrapped three times became three paragraphs and "1. Services" became
   body text; the fallback scrape emitted no line breaks at all, so the entire
   agreement became a single paragraph with its page footers inside it.

   docRichFromText reads the numbering, the bullet marks and the capitalisation
   the contract already uses to say what its own parts are, and treats the line
   breaks as what they are — where the page happened to end. Kept as a named
   function because the whole intake path calls it by this name. */
function negoRichFromLines(text){
  if (window.docRichFromText) return docRichFromText(text);
  const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let seenTitle = false;
  return String(text == null ? '' : text).split('\n').map(line => {
    const t = line.trim();
    if (!t) return '';
    const kind = window.docLineKind ? docLineKind(t) : 'text';
    if (kind !== 'heading') return `<p>${e(t)}</p>`;
    if (!seenTitle){ seenTitle = true; return `<h1>${e(t)}</h1>`; }
    return `<h2>${e(t)}</h2>`;
  }).filter(Boolean).join('');
}
function negoNormalizeDocument(c, opts = {}){
  const path = negoIntakePath(c);
  /* An uploaded document's wording lives in upload.extractedText until someone
     edits it. Lifting it into the rich model here — once, at intake — is what
     lets it be negotiated clause by clause like anything else. */
  if (path === 'upload' && c.redlineText == null){
    const text = (c.upload && c.upload.extractedText) || '';
    if (text.trim()){
      c.redlineText = negoRichFromLines(text);
      c.format = window.RICH_FORMAT || 'rich';
    }
  }
  negoInit(c, opts);
  negoMigrate(c);
  const body = negoBodyOf(c);
  const text = (window.docPlainText ? docPlainText(c) : '') || '';
  return {
    path,
    format: (window.docFormat ? docFormat(c.format) : 'text'),
    rich: !!(window.isRich && isRich(c.format)),
    text,
    body,
    clauses: negoClauses(c),
    changes: negoChanges(c),
    round: negoRound(c),
    turn: negoTurn(c),
    baselineText: negoBaseText(c),
    baselineBody: negoBaseBody(c),
    empty: !text.trim(),
  };
}

/* ---------- migration ----------
   Contracts that predate this model carry changes keyed to line strings
   (`clause:#3`) rather than to clause ids. Their clause ids are stamped on
   first open by negoInit; this re-keys the changes.

   Each old change is matched by its `oldText` against the clause bodies of the
   baseline. Anything that matches is re-anchored and carries on. Anything that
   does NOT match is flagged `needsReview` and left visible — never silently
   dropped, because a dropped change is an ask that quietly stops being asked,
   which is the one failure this whole model exists to prevent.

   A contract with nothing pending migrates with nothing to do. */
function negoMigrate(c){
  negoInit(c);
  const changes = c.changes || [];
  if (!changes.length) return { migrated: 0, flagged: 0, already: true };
  const stale = changes.filter(x => !x.hashV || x.hashV < NEGO_HASH_V
    || !/^cl_/.test(String(x.clauseId || '')));
  if (!stale.length) return { migrated: 0, flagged: 0, already: true };

  const clauses = negoClauseList(c);
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();
  const byText = new Map();
  for (const cl of clauses) byText.set(norm(cl.text), cl);

  let migrated = 0, flagged = 0;
  for (const x of stale){
    const want = norm(x.oldText || x.newText);
    let cl = byText.get(want) || null;
    if (!cl && want) cl = clauses.find(k => norm(k.text).includes(want) || want.includes(norm(k.text))) || null;
    /* The change record shape moves too: type → changeType, and the ops it
       never had are computed once, here, from the wording it does have. */
    if (!x.changeType) x.changeType = x.type === 'insert' ? 'insertClause'
      : x.type === 'delete' ? 'deleteClause' : 'modify';
    if (!Array.isArray(x.ops) || !x.ops.length)
      x.ops = x.changeType === 'modify' && window.redlineOps
        ? redlineOps(x.oldText || '', x.newText || '')
        : x.changeType === 'insertClause' ? [{ op: 'ins', text: x.newText || '' }]
        : [{ op: 'del', text: x.oldText || '' }];
    if (cl){
      x.clauseId = cl.clauseId;
      x.clauseLabel = x.clauseLabel || negoClauseLabel(cl);
      x.needsReview = false;
      migrated++;
    } else {
      /* Kept, shown, and marked. The wording is still on the record; what is
         lost is only the certainty about WHICH clause it belongs to, and that
         is exactly what a human is being asked to restore. */
      x.needsReview = true;
      x.needsReviewWhy = 'This change was filed before clauses had durable ids, and its original '
        + 'wording no longer matches any clause in the document. It has been kept for review — '
        + 'confirm which clause it belongs to before deciding it.';
      flagged++;
    }
  }
  if (window.logAudit && (migrated || flagged)) logAudit(c, 'Negotiation',
    `Clause identity migrated — ${migrated} change${migrated === 1 ? '' : 's'} re-anchored to durable clause ids`
    + (flagged ? `; ${flagged} could not be matched and ${flagged === 1 ? 'is' : 'are'} flagged for review (none dropped)` : ''));
  return { migrated, flagged, already: false };
}

/* ---- "WAITING ON THEM" HAS TO BE TRUE BEFORE IT IS SAID ----
   (owner-reported on MK-255, 13 Aug 2026.) We refused a change the
   counterparty had raised. Their card read "Refused · waiting on them", the
   negotiations list banded the whole agreement under "With the other side",
   and the row pill said the same — and the change was not on their copy at
   all. So the product asserted a wait against somebody who could not see the
   thing they were supposedly holding up, and the deal simply stopped.

   THE MODEL IS THE TURN BANNER, which has refused to make this claim about
   our own unsent asks since it was written: it states the wait as what it
   actually IS and offers the send beside it. Copy the honesty, not the code.

   WHAT CAN HONESTLY BE ASKED, and it is less than it looks. Nothing records
   WHEN their copy was last refreshed — the silent catch-up deliberately does
   not stamp the share when it succeeds — so "have they seen THIS refusal"
   cannot be answered exactly. Three options were weighed and A was chosen:

     A  claim it only where a STANDING LINK EXISTS; otherwise say the truth,
        that they have no live copy, and offer the send.        <- BUILT
     B  also use whether they have opened it since.             <- refused
     C  stamp the contract when a payload refresh succeeds.     <- not now

   B IS WORSE THAN IT LOOKS and is the one to argue with later: "they opened
   it" is true of a link opened last week, before this refusal existed, so it
   would replace one untruth with a subtler one — a card reading "opened" that
   the reader takes to mean "seen this". If more precision is ever wanted, C is
   the honest upgrade, not B.

   THREE ANSWERS, NOT TWO, and the third is the whole safety of this. An empty
   share cache means "nobody has asked" as often as it means "there is
   nothing", and reading the first as the second would invent a NEW untruth to
   replace the old one. 'unknown' says nothing and changes nothing.

   (27 Sep 2026: option A's "a STANDING link" was too narrow, and the reading
   moved to the server — see the note directly below. shareIsStanding is still
   the round send's predicate for "can this link be refreshed in place"; it is
   no longer this function's.) */
/* ---- AND "A LIVE COPY" MEANS ONE THEY CAN STILL ANSWER ON (Young ruled
   27 Sep 2026, with the "No link to sign" agent) ----
   This asked one thing — is a STANDING link on the share cache — and only of a
   contract somebody had opened this sitting. Two faults, both measured: an
   unused one-time link and a Word file read as "no copy" once looked up, and a
   deal nobody had opened read as "unknown" and so as theirs, whatever their
   link had become — the Negotiations list filed a deal whose link had run out
   under "With the other side" for as long as it ran out.
   THE ANSWER IS THE SERVER'S NOW, AND IT IS THE RESPOND ROUTE'S OWN QUESTION
   (srvReach, server/server.js): would an answer sent on any of their copies
   be accepted — an open self-updating link, a one-time link unused and not
   overtaken, a Word file that really left for this round; never a read-only,
   history or adviser link. It rides the list, the one-contract read, the share
   list and every send's answer as `_reach` (reachTake, js/core.js, the one
   writer), so this side keeps no second copy of the rule. Absent is still
   'unknown' — local mode, and a deal with nothing pending, where nobody asks. */
function negoTheirCopy(c){
  if (typeof window === 'undefined') return 'unknown';
  /* Their own page has no view of our links at all, and never should — asking
     from that seat could only ever produce a guess. */
  if (window.PORTAL_MODE) return 'unknown';
  const r = c && c._reach && c._reach.reply;
  return (r === 'live' || r === 'none') ? r : 'unknown';
}

/* ---- A NAME ON A CARD IS A GLANCE, NOT A RECORD (owner-asked, 13 Aug 2026) ----
   "Young Mbagaya" becomes "Young M." — first name, then the initial of the
   surname. ONE function, reached by every card that needs it, because the
   alternative is the rule copied into two renderers and drifting apart the
   first time either is touched.

   IT LIVES WITH THE CHANGE MODEL, not with the app shell, and that placement
   was chosen twice. It belongs to the CARD, and every surface that draws a
   card — both card renderers, the review chip, the desk's drafted-by line,
   the counterparty's page and the phone — already stands on this module. In
   the shell it was invisible to every harness that mounts a card without a
   shell, so the shortening silently did nothing there: a feature nothing can
   test. Declared with `function` deliberately — that is what puts it on
   `window`, which is how the other modules reach it; a `const` would be a
   lexical binding nobody else can see, a trap this project has hit before.

   CARDS ONLY, and the boundary matters. The audit trail, the emails, the
   reviewer picker, the signing route and the approval chain all keep the
   whole name: a record and a chooser have to be unambiguous, and "Young M."
   in a list of six colleagues is a guess. A card is read at a glance, in a
   column 285px wide, beside a status and an id.

   NOTHING IS LOST, because every caller keeps the full name in the hover text
   of the line it shortens.

   FOUR SHAPES THAT MUST COME OUT SENSIBLY:
     · nothing at all → nothing at all, never " ." ;
     · one word ("Legal", "Copilot") → itself: there is no surname to cut;
     · already an initial ("Young M.") → itself, with one dot rather than two;
     · THE NAME THAT IS A COMPANY. A counterparty who files under their own
       company name gives us "Nordfrakt Logistik AB" in the author field, and
       initialling that produces "Nordfrakt L.", which is not a shortening of
       anything — it is a different company. So a caller that knows the
       organisation passes it, and a name equal to it comes back whole;
     · AND THE NAME THAT IS ALREADY A LINE. Some records carry an author
       written as "Erik Lindqvist · Nordfrakt Logistik AB" — a person and
       their company already joined with the same separator the card's meta
       line uses. Initialling that reads the company's last word as a surname
       and produces "Erik A.", which is nobody. Anything carrying the
       separator is a composed label rather than a person's name and comes
       back whole. */
function cardName(name, org){
  const full = String(name == null ? '' : name).trim().replace(/\s+/g, ' ');
  if (!full) return '';
  if (full.includes('\u00b7')) return full;
  if (org && full.toLowerCase() === String(org).trim().toLowerCase()) return full;
  const parts = full.split(' ');
  if (parts.length < 2) return full;
  const letter = [...parts[parts.length - 1]][0] || '';
  /* A surname that does not start with a letter is not one we can initial —
     "Young (Legal)" and the like come back whole rather than as "Young (." */
  if (!/\p{L}/u.test(letter)) return full;
  return parts[0] + ' ' + letter.toUpperCase() + '.';
}

/* Read at press time, never cached: a getter, because the value changes on every
   refusal and a copied snapshot would report the wrong one. */
if (typeof window !== 'undefined' && !Object.getOwnPropertyDescriptor(window,'negoFillLastRefusal'))
  Object.defineProperty(window, 'negoFillLastRefusal', { get: () => negoFillLastRefusal, configurable: true });
if (typeof window !== 'undefined' && !Object.getOwnPropertyDescriptor(window,'negoLastRefusal'))
  Object.defineProperty(window, 'negoLastRefusal', { get: () => negoLastRefusal,
    /* a caller about to file a batch clears it first (Deep Check R12-3): only THIS attempt's reason is read */
    set: v => { negoLastRefusal = v == null ? null : String(v); negoLastRefusalRecord = negoLastRefusal; negoLastRefusalKey = v == null ? null : 'set'; negoLastRefusalSpoken = false; }, configurable: true });
if (typeof window !== 'undefined' && !Object.getOwnPropertyDescriptor(window,'negoLastRefusalRecord'))
  Object.defineProperty(window, 'negoLastRefusalRecord', { get: () => negoLastRefusalRecord,
    set: v => { negoLastRefusalRecord = v == null ? null : String(v); }, configurable: true });
if (typeof window !== 'undefined') Object.assign(window, {
  negoPartyDecisions, negoPartyVerdicts, negoPartyLine, negoPartyCount,
  cardName, negoTheirCopy, negoFoldOwnFirstSend, negoFoldWouldTake,
  negoClauseLabel, negoClauseName, negoClauses, negoClauseList, negoClauseById, negoClauseNowById,
  negoMeasuredFrom, negoMeasuredAlike, negoBodyOf,
  negoWordsMoved, negoHeadingAsk, negoStandingHeading, negoFrontClause, negoIsFrontId,
  negoExecuted, negoNumberingLocked, negoNumberingGaps, executedDivergence, negoExecutedText,
  negoBrokenRefs, negoAllRefs, negoActorLabel,
  negoRenumberBlocked, negoRenumberPlan, negoRenumberApply, negoTimeline, negoIntegrityReport, negoLiveNumbered,
  negoAnySignature, negoHandedOver, negoWordingFrozen, negoMayStart, negoMayStartLine, negoInit, negoStampContract, negoFreshenBaseline, negoBaseText, negoBaseBody, negoRound,
  negoChanges, negoChangeById, negoPending, negoOpenChanges,
  negoNextId, negoHashInput, negoHash, negoIssue, negoIssuances, negoShortHash,
  verifyChangeChain, negoVerifyCached, negoRefreshVerification, negoInvalidateVerification,
  NEGO_HASH_V, NEGO_HASH_VERIFIES,
  negoSummariseOps, negoFileChange, negoRefusalSay, negoEditClause, negoFileFilledClause, negoFillSeq, negoFillsInto, negoWordingShared, negoFillsOn, negoFillsOf, negoIsFillChange, NEGO_FILL_NOTES, negoFillOpenCount, negoFillsPaint, negoFillsBody, negoFillsSet, negoFillsSave, negoInsertClause, negoReviseInsert, negoDeleteClause,
  /* PUBLISHED, or the doors that ask read undefined through window and file in
     silence — this codebase's most repeated defect. */
  negoClauseNameKey, negoClauseNamed, negoDupClauseStop, negoAddNamedClause,
  negoTakeTable, negoNoteFor, negoProposedBodyFromText, negoBodyFromText, negoFileProposal, negoBundleFollow, negoParkedUnder, negoResolvedBody, negoResolvedText, negoCommitBody, negoCommitText,
  negoImportReturnedDocx, negoTopicForQuote, negoOriginalBaselineText, negoClauseJourney,
  negoResolve, negoResolveAll, negoWithdraw, negoUnwithdraw, negoRetractDraft, negoMayDiscard,
  negoNormalizeText, negoFindPassage, negoResolvePassage, negoPassageIsWhole,
  negoPostComment, negoTagPeople, negoMentionsIn, negoCommentIsStale, negoTopicFor, negoThreadOf, negoNoteHome, negoMergedThread, negoThreadUnread,
  negoNoteAuthoredBy, negoNoteIsMine, negoMyNote, negoEditNote, negoDeleteNote, negoNoteDelivered,
  negoNoteId, negoNoteKey, negoNoteAnchor, negoNoteQuote, negoNoteHomeFor, negoAnchorState, negoNoteDone, negoNoteThreads, NOTE_QUOTE_MAX,
  negoNoteGiven, negoNoteForMe, negoNoteGive, negoNotesForMe,
  negoNoteSeenBy, negoNoteSeenByMe, negoNoteSee, negoNoteDecide,
  negoNotesReadAt, negoNoteUnread, negoMarkNotesRead,
  negoBuildBody, negoCleanBody, negoCleanText,
  negoProgress, negoReadyToSign, negoOpenPoints,
  negoAlignment, negoAlignmentWhy, negoSigningBlockers, negoBlockerClauses, NG_BLOCK_CLAUSES, negoSignalReady, negoReadySignal, negoSideSigned,
  negoChangeSummary, negoCopilotContext, NEGO_CTX_CHARS,
  negoCopilotRecord, NEGO_COPILOT_CHARS,
  negoVersionOptions, negoVersionChoices, negoVersionByKey, negoVersionRound,
  negoIsLivePair, negoCompareVersions,
  negoTurn, negoHandOver, negoTurnBanner, negoUnsentAsks, negoUnsentDecisions,
  negoHeldBackIds, negoHoldOthers, negoReleaseHold, negoKeptIds, negoWithheldNow,
  negoRoundWasSent, negoRoundSince, negoRoundClosesForSigning,
  negoAdvanceRound, negoAllChanges, negoRevisionAt,
  negoChangeHtml, negoDiffHtml,
  negoIntakePath, negoNormalizeDocument, negoRichFromLines, negoMigrate,
  negoKeepDiscarded, negoDiscardedHashes, negoReasonOf });
if (typeof module !== 'undefined' && module.exports) module.exports = {
  negoHashInput, negoShortHash };
