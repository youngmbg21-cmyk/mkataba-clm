/* ============================================================
   AUTO-TRIAGE ON UPLOAD (owner-approved design, 9 Sep 2026)
   ============================================================
   A received contract lands and, until now, waited for four separate presses
   on three different screens: write the brief, check it against Our standards,
   scan it for risk, find the obligations. Every one of those is a button that
   already exists. What this adds is that they happen TOGETHER, at the moment
   the document is filed, and say what they found in one place.

   NOTHING NEW BECOMES POSSIBLE. This file runs no reading of its own — it
   presses the product's own four, in order, and records what came back. A
   second copy of any of them is how two screens come to disagree about what a
   contract says, so f273 greps this file for the api calls it must never make.

   IT SPENDS, AND THAT IS WHY IT IS ASKED FOR. Three of the four readings cost
   a Copilot call (the risk scan is deterministic rule-matching and costs
   nothing). Today NOTHING in HaTi spends unless a person presses a button, so
   this is asked for on the upload screen with a tick-box the reader can clear —
   the one moment somebody is already standing there confirming what was read
   off the document.

   OBLIGATIONS ARE PROPOSED, NEVER FILED. The scan's list is HELD on the triage
   record and a person still ticks it in the ordinary review dialog. A
   commitment must not reach the record unread, and that guard is not an option
   this feature offers.

   NO VIEW, NO ROUTE, NO NEW STORE BEYOND `c.triage` — the shelf js/precedent.js,
   js/payterms.js and js/standards.js already sit on. Its own file because TWO
   surfaces read it (the upload path and Home) and, written inside either, the
   other would reach it through `window` on a stage that does not carry that
   view, get undefined, and quietly do nothing — the rlPaperFootHtml family. */

/* The four readings, in the order they run. RISK FIRST AND DELIBERATELY: it is
   the only one that costs nothing and answers instantly, so the contract's own
   Checks card has something on it before the paid readings have come back. */
const TRIAGE_STEPS = ['risk', 'brief', 'playbook', 'oblig', 'fill'];
/* nothing is read on arrival any more (readOnce, owner 27 Nov 2026): the old arrival reading, kept behind one switch, off */
const TRIAGE_ON_ARRIVAL = false;
const TRIAGE_READ_FIRST = true;
/* and Jambo reads it by himself as it arrives (owner, 2 Dec 2026), the one read, no plan */
const READ_ON_ARRIVAL = true;

/* ---- AND THE FIFTH IS THE OTHER HALF OF THE OWNER'S ASK (17 Sep 2026) ----
   *"When it lands in overview the open fields have to be pre-filled."* A
   reading that tells you what a contract says, over a contract whose own
   blanks are still empty, has read a form rather than an agreement — so
   filling them is part of arriving, not a separate errand.

   IT RUNS LAST, AND THAT IS THE POINT: the four readings above are about the
   wording, and this one CHANGES the wording (a blank is a word on the page).
   Run first it would have the brief summarising a document the other four
   never saw. Run last, every reading above describes the paper as it stood,
   and the next arrival reading — asked when the wording has MOVED, see
   triageNeedsRead — describes it as it stands now. */

/* ---- WHICH CONTRACTS ARE READ ON ARRIVAL ----
   EVERY ONE OF THEM, since Young ruled it on 17 Sep 2026: *"anytime you create
   a agreement, including using the door in image 1, copilot has to read the
   agreement before it lands in overview."*

   THIS REVERSES WHAT THIS LINE USED TO SAY, and the old reasoning is kept
   because it is the thing that was wrong: *"a contract HaTi drafted was
   written here, against this playbook, from this workspace's own wording —
   there is nothing to discover in it."* Three answers to that, each measured
   rather than argued. Our own standard paper against our own playbook is a
   real question and the Standards page exists to ask it. The risk scan is
   deterministic and free, and it finds things in our own templates. And a
   drafted contract's obligations are commitments somebody has to keep
   whoever typed them.

   WHAT IT STILL REFUSES is a record with nothing on it to read — an id and a
   status. A reading of nothing reports a clean contract, which is the wrong
   answer wearing a right one's clothes, and triageRun's own no-text guard
   says the same thing one step later for the same reason.

   `source === 'upload'` SURVIVES AS A FACT ABOUT THE DOCUMENT, not as the
   gate it used to be: the upload screen's tick-box is still the owner's 9 Sep
   ruling and still governs that one door. */
const triageApplies = c => !!(c && (c.id || c.template || c.source));

/* WHAT THE READINGS ARE READ FROM, and it is the record rather than a fresh
   run: each of the four already stores its answer where its own screen reads
   it, so this is a summary of facts that exist and never a second reading.
   Returns null where triage never ran, which is every contract filed before
   this and every one whose reader cleared the tick-box. */
const triageOf = c => (c && c.triage && typeof c.triage === 'object') ? c.triage : null;

/* Has the reader dealt with this card? Stamped by an ACT — pressing the card
   or one of its verbs — never by a render. A card that cleared itself the
   moment Home drew it would be a reading that writes, and one that cleared on
   the contract being opened would be the same fault one screen along. */
const triageSeen = c => { const t = triageOf(c); return !!(t && t.seenAt); };

/* THE CARD'S OWN POPULATION: what has been read and not yet acknowledged.
   Archived and declined contracts are off it by construction — a card about a
   contract nobody is going to act on is furniture. */
function triageCards(list){
  const cs = Array.isArray(list) ? list
    : ((typeof window !== 'undefined' && window.state && Array.isArray(state.contracts)) ? state.contracts : []);
  return cs.filter(c => c && !c.archived && c.status !== 'Declined'
    && triageOf(c) && !triageSeen(c));
}

/* ---- WHAT THE CARD SAYS ABOUT EACH READING ----
   COUNTING IS NOT DRAWING (the Insights panels' rule): this returns plain data
   and no markup, and js/views/home.js draws it. A step that did not run says
   so with its own reason; a step that ran says what it found. */
/* THE THREE STATES A TILE CAN BE IN, and the third is the one that was
   missing (owner-reported 9 Sep 2026, off a strip caught mid-run: "No brief ·
   Standards not checked · Obligations not read" on a contract whose brief
   arrived a minute later). A step that has not been ATTEMPTED yet is simply
   absent from `t.steps` — and read as `!ok` that is indistinguishable from one
   that was attempted and failed, so every tile accused the reading of failing
   while it was still working, with no reason under it because there was none.
   ONE TABLE, THREE HEADS PER READING, so a caller cannot forget the third. */
const TRIAGE_HEADS = {
  brief:    { ok: 'tri_t_brief',  no: 'tri_t_brief_no',  ing: 'tri_t_brief_ing' },
  playbook: { ok: 'tri_t_std',    no: 'tri_t_std_no',    ing: 'tri_t_std_ing' },
  oblig:    { ok: 'tri_t_oblig',  no: 'tri_t_oblig_no',  ing: 'tri_t_oblig_ing' },
  /* `none` IS THE FOURTH HEAD AND ONLY THE FILL TILE HAS ONE (Young reported
     it 20 Sep 2026). Every other reading either ran or did not; this one has a
     third outcome — it looked and there was nothing to look at — and reporting
     that as `ok` is how the tile came to read "Open fields filled in" over a
     contract with placeholders still open. A head per outcome, so a caller
     cannot draw a tick over an absence again. */
  fill:     { ok: 'tri_t_fill',   no: 'tri_t_fill_no',   ing: 'tri_t_fill_ing',
              /* TWO HEADS FOR THE TWO KINDS OF NOTHING, because one of them is
                 not nothing: a company-standard contract with fields still
                 open has them on its own right-hand panel, and a head reading
                 "No open fields to fill" over a body saying "fills in from its
                 own panel" is a tile contradicting itself twelve pixels apart.
                 `none` is the honest emptiness; `form` is the pointer. */
              none: 'tri_t_fill_none', form: 'tri_t_fill_panel',
              /* AND A THIRD SINCE 26 SEP 2026: an upload the other side signs
                 their way has blanks, and they are filled in THEIR copy — so
                 "No open fields to fill" would be false and so would a tick.
                 See uploadBlanksTheirs. */
              theirs: 'tri_t_fill_theirs' },
  /* `filed` LEFT THE STRIP on 4 Oct 2026 for `risk` (see triageTiles); its
     words stay inert in both books. */
  risk:     { ok: 'tri_t_risk',   no: 'tri_t_risk_no',   ing: 'tri_t_risk_ing' },
};
/* IS IT STILL READING? `_triaging` is set for the life of the run and deleted
   in its `finally`, so this is true exactly while a reading could still land.
   It is in memory and dies with the sitting, which is right: a run cannot
   survive a reload, so a step still absent afterwards really has not run. */
const triageBusy = c => !!(c && c._triaging);
/* The three tiles that are readings OF THE WORDING, and so can fall behind it.
   Risk is free and re-run on every scan; filed is a fact about the record. */
const TRIAGE_STALE_KEYS = ['brief', 'playbook', 'oblig'];
function triageReadingStale(c, key){
  try{ return (typeof readingStale === 'function') ? readingStale(c, key) === true : false; }
  catch(_){ globalThis.hatiQuiet?.('triage:triageReadingStale', _); return false; }
}

function triageTiles(c){
  const t = triageOf(c); if (!t) return [];
  const s = t.steps || {};
  const out = [];
  /* A CAP IS SAID ON THE TILE IT HAPPENED TO. It used to be a red box over the
     whole page reading "Try again, or narrow what you asked for" — written for
     somebody who ASKED, and nobody asked for this. Appended rather than
     replacing the detail, because what WAS read is still worth reading. */
  /* `okLive` IS THE ANSWER READ OFF THE RECORD RATHER THAN OFF THE NOTE, and
     only the brief passes one. A note is DURABLE and the reading it describes
     may not be — see the brief's own block below — so where a tile can ask
     the thing itself it asks the thing itself. Absent, the note decides,
     which is every other tile and is unchanged.
     THE BUSY STATE STILL WINS, and by construction rather than by care: the
     head takes `ing` first, the strip's tone and mark both branch on
     `working` before they look at `ok`, and the detail and the count are
     suppressed while it is true. So a re-run over a contract that already
     carries a brief reads as working, not as done. */
  const add = (key, detail, count, live, none) => {
    const st = s[key];
    const working = key !== 'filed' && !st && triageBusy(c);
    const ok = key === 'filed' ? true : (live ? !!live.ok : !!(st && st.ok));
    /* NOTHING TO DO IS NOT THE SAME AS DONE. Only ever true where the step
       really ran and really filled nothing, so a failure still reads as a
       failure and a tile mid-flight still reads as working. */
    const nothing = !working && ok && !!none;
    /* THE CAP RIDES THE READING IT HAPPENED TO, so a tile reading a live
       store has to say whether the cap belongs to what it is looking at —
       otherwise a brief somebody wrote later wears the old run's warning,
       which is this section's own fault one size smaller. */
    const cut = ok && (live ? live.cut : (st || {}).cut)
      ? ((typeof i18t === 'function') ? i18t('tri_cut') : '') : '';
    /* ---- THE WORDING MOVED UNDER IT (process review, 4 Oct 2026) ----
       A round lands and the brief, the standards check and the obligations
       read go on describing the wording from before; the Overview's readings
       table said so and this strip, the first thing on the page, did not.
       readingStale (js/signcheck.js) is the ONE reading — the playbook's hash
       first, the dates otherwise — so the tile and the table cannot disagree.
       Only `true` is said: "we do not know" prints as the tile it always was.
       Said FIRST in the detail, so every surface that draws these tiles
       (the strip, Home's card, Copilot's work) says it without a second
       sentence of its own; the strip adds the one press that reads again. */
    const stale = !working && ok && TRIAGE_STALE_KEYS.includes(key) && triageReadingStale(c, key);
    const d = working ? '' : [stale ? ((typeof i18t === 'function') ? i18t('tri_stale') : '') : '',
      detail || '', cut].filter(Boolean).join(' — ');
    const heads = TRIAGE_HEADS[key];
    out.push({ key, ok, working, stale, none: nothing ? none : null,
      /* A STEEL TILE, NOT A GREEN ONE AND NOT A RUBY ONE. Nothing is wrong and
         nothing was achieved; `ok:false` here would read as an accusation and
         the tick read as a claim. The strip's own tone table branches on this. */
      headKey: (nothing && (heads[none] || heads.none)) ? (heads[none] || heads.none)
        : heads[working ? 'ing' : (ok ? 'ok' : 'no')],
      detail: d,
      /* ---- THE TECHNICAL SENTENCE RIDES THE HOVER (21 Sep 2026) ----
         `whyRaw` is what the server or the transport really said. It is a fact
         an admin needs and not one a reader should be shown on the face, so it
         goes where this product already puts machinery: the tile's own title.
         Absent on every record on file, and absent on every tile that ran. */
      hint: (!working && !ok && st && st.whyRaw && st.whyRaw !== (st.why || '')) ? st.whyRaw : '',
      /* ---- A NOTHING-TO-DO TILE MAY STILL CARRY A NUMBER (Young reported it
         21 Sep 2026: "the open fields does not tell you how many fields are
         still open") ----
         It could not: `nothing` forced the count to null, so the one tile that
         had a number worth reading drew a steel dash and buried its total at
         the end of a two-line detail the sheet then cut. The tile is NOT a
         tick — the 20 Sep ruling stands and is what `none` is for — but the
         head and the COUNT are two different facts, and only the head was
         ever about "nothing was filled".
         ONLY `working` SUPPRESSES A COUNT NOW. Every other tile passes null
         on this path already (a `none` state means the step filled nothing),
         so the fill tile's open count is the whole of what this lets through
         — and the strip's own mark and tone rules read the number first. */
      count: (working || count == null) ? null : count });
  };

  /* ---- THE TILE ASKS THE BRIEF, NOT A NOTE ABOUT IT (owner-reported
     10 Sep 2026) ----
     *"The Key terms strip and the Contract brief card contradict each other."*
     The strip said "Brief written" and the card four inches below said "Not
     written yet", on one contract, at the same moment.

     BOTH WERE RIGHT ABOUT DIFFERENT THINGS, which is what made it look like a
     broken card rather than a stale note. The CARD reads the brief itself, so
     it was right. The STRIP read a note WRITTEN ONCE at upload and never
     repaired — and the 10 Sep fix below, which records a cut-short brief as
     not-done, changed how a NEW run records that step and cannot reach a note
     already on file. Every contract read before that commit carries
     `{ ok:true, line, cut }` for ever. So that fix was right and incomplete.

     THE REMEDY IS A READING, NOT A REPAIR. The tile asks whether there IS a
     brief, live, and falls back to the note only where there is nothing to
     look at — so an old wrong note is simply not read, nothing has to be
     migrated, and a brief a person writes later turns the tile green by
     itself, which it could never do before.

     BOTH FIELDS, AND THAT PAIR IS THE TRAP. `_brief` is transport that rides
     the SINGLE contract's GET; `_hasBrief` is the boolean the LIST route
     attaches. Read `_brief` alone and this is right locally and wrong in
     server mode on a light row — this codebase's recorded defect class, twice
     paid for (the dashboard's raised-by-me, Reports' cycle time).
     js/views/home.js reads the same pair for the same reason. */
  const b = s.brief || {};
  const brief = (c && c._brief) || null;
  const hasBrief = !!(c && (c._brief || c._hasBrief));
  add('brief',
    /* THE LINE COMES FROM THE BRIEF TOO — `triageBriefLine` is the one reading,
       so the tile can never say something the panel behind it does not. On a
       light row there is a brief and nothing to draw a line from: say nothing
       rather than reach for a stored line that may describe an older one. */
    hasBrief ? (brief ? triageBriefLine(brief) : '')
      /* WITH NO BRIEF the reason is the record's own where it has one — a
         cut-short answer already says so, in the words that name what to do
         about it — and otherwise the plain fact that there is none to open. */
      : (b.why || ((typeof i18t === 'function') ? i18t('tri_brief_none') : '')),
    null,
    /* ---- THE CUT IS THE BRIEF'S OWN FACT WHERE IT CARRIES ONE ---- (10 Sep 2026)
       A cut-short brief is KEPT now, marked with its own `truncated` flag, so
       the exact answer is on the thing being read rather than inferred from a
       note beside it. That flag is asked first.

       THE NOTE'S CAP SURVIVES AS THE FALLBACK, for a brief written before the
       flag was persisted — and it is drawn only over the brief the note
       DESCRIBED, which is the same brief when it yields the same line: a
       comparison rather than a guess, and cheap. Rewrite the brief and the line
       moves, so the old run's warning does not follow it. */
    { ok: hasBrief,
      cut: !!(hasBrief && brief && (brief.truncated
        || (b.ok && b.cut && b.line && b.line === triageBriefLine(brief)))) });

  const p = triagePlaybookNow(c, s.playbook || {});
  add('playbook', p.ok ? (p.cats && p.cats.length ? p.cats.join(', ') : '') : (p.why || ''),
    p.ok ? (p.dev || 0) + (p.miss || 0) : null);

  const o = s.oblig || {};
  const found = Array.isArray(o.found) ? o.found : [];
  add('oblig',
    /* `desc` IS THE FIELD, and it is the product's own: the server's schema
       requires it, the heuristic writes it, and the review dialog and every
       obligation surface read it. Written as `text` this tile printed a count
       with nothing under it — a number the reader cannot act on. */
    o.ok ? found.map(x => x && x.desc).filter(Boolean).slice(0, 3).join(' · ') : (o.why || ''),
    o.ok ? found.length : null);
  /* ---- THE TILE COUNTS ONLY WHAT IS LEFT (work order O-35) ----
     "N to review" with the split by kind while the review desk has work, and
     "Obligations sorted · 9 added · 7 skipped" once every item is decided.
     The number is the desk's own "to decide" (obReviewTally, one count). */
  if (o.ok && found.length && typeof obReviewTally === 'function' && out.length && out[out.length - 1].key === 'oblig'){
    const T = obReviewTally(c, found), tile = out[out.length - 1];
    if (!tile.working){
      if (T.left){ tile.headKey = 'tri_t_oblig_review'; tile.count = T.left; tile.detail = [obKindSplitText(T), tile.detail].filter(Boolean).join(' — '); }
      else if (T.added || T.skipped){ tile.headKey = 'tri_t_oblig_sorted'; tile.count = null; tile.detail = i18t('obd_sorted_line', { added: T.added, skipped: T.skipped }); }
    }
  }

  /* ---- WHAT WAS FILLED IN, NAMED AND NEVER VALUED ----
     The names of the boxes that were answered, and not one of their values.
     That is DRAFT FROM A SENTENCE's own ruling, taken here for its own reason:
     the values are a few pixels away in editable boxes a reader can correct,
     and the uneditable copy is the one that reads as decided. The count is
     what was filled; what was LEFT is the detail's other half, because a
     reading that says "filled 3" over a form with five gaps has told you a
     third of what you need. */
  const fl = s.fill || {};
  const names = Array.isArray(fl.filled) ? fl.filled : [];
  /* ---- THE TILE SAYS WHAT HAPPENED, NOT WHAT IT ATTEMPTED ---- (20 Sep 2026)
     `none` is recorded by the run (see runFillBlanks) and read LIVE where the
     step is older than that and carries none — the brief's own remedy, for the
     brief's own reason: a note written once cannot be repaired, and a reading
     asked of the record answers correctly for every contract on file with no
     migration. Absent on both sides, the tile behaves exactly as it did. */
  let fillNone = (fl.ok && !names.length) ? (fl.none || null) : null;
  let left = fl.left || 0;
  /* ---- WHOSE BLANKS THEY ARE IS ASKED LIVE, BOTH WAYS (26 Sep 2026) ----
     Who runs the signing can change after this reading ran — until the
     handover it is one press on the Signing tab — and the panel beside this
     tile asks it live (uploadBlanksLive), so the tile does too. Switched to
     their signing, the note's open count is about blanks nobody here fills;
     switched back, a recorded "theirs" is no longer true, and the blanks are
     counted as they stand now rather than read as filled. What Copilot DID
     fill before a switch stays named — it happened; only the open count,
     which is a claim about now, is dropped. */
  if (fl.ok && typeof uploadBlanksTheirs === 'function'){
    if (uploadBlanksTheirs(c)){ left = 0; if (!names.length) fillNone = 'theirs'; }
    else if (fillNone === 'theirs'){
      fillNone = null;
      try{ left = (typeof contractBlanksOpen === 'function') ? contractBlanksOpen(c).length : 0; }catch(_){ globalThis.hatiQuiet?.('triage:triageTiles (1)', _); left = 0; }
    }
  }
  /* ---- A TILE WITH FIELDS STILL OPEN IS NOT A TICK (26 Sep 2026, the
     overnight clean-up) ----
     The run filled some and left some, and the tile read "Open fields filled
     in" with a tick over "3 still open" — the head claiming the job done in
     the same breath as its own detail saying it was not (and with nothing
     filled at all, a tick over a count of zero). Where fields are still open
     NOW, the tile says what the form's tile says: they are on the panel,
     which ones, and how many — steel, never green. Asked live, so a blank
     answered since this ran is not "still open". */
  if (fl.ok && left > 0 && !fillNone){
    let open = null;
    try{ open = (typeof contractOpenFieldNames === 'function') ? contractOpenFieldNames(c) : null; }catch(_){ globalThis.hatiQuiet?.('triage:triageTiles (2)', _); open = null; }
    if (open && open.length) fillNone = 'form';
    else if (open) left = 0;
  }
  if (fl.ok && !names.length && !fillNone && !left && typeof contractBlanksNone === 'function'){
    try{ fillNone = contractBlanksNone(c); }catch(_){ globalThis.hatiQuiet?.('triage:triageTiles (3)', _); fillNone = null; }
  }
  const NONE_WHY = { form: 'tri_fill_form', upload: 'tri_fill_upload',
                     nego: 'tri_fill_nego', none: 'tri_fill_nothing', theirs: 'tri_fill_theirs',
                     /* A signed contract (27 Sep 2026) — see contractBlanksNone. */
                     sealed: 'tri_fill_sealed' };
  /* ---- "OPEN FIELDS ARE ON THE PANEL" HAS TO SAY WHICH (Young reported it
     21 Sep 2026: "the open fields is not sharing anything meaningful") ----
     The `form` reason said *"This contract fills in from its own panel on the
     right"* — true, and a fact about the SCREEN rather than about this
     contract, told to a reader who is looking at that panel. It names the
     first few and counts the rest now, which is the SAME SHAPE the filled
     branch two lines below already uses, so the two halves of this tile read
     alike. Every name is borrowed (contractOpenFieldNames); nothing here
     counts twice. The old sentence survives as the answer where the names
     cannot be read, which is the honest fallback rather than a guess. */
  const openNames = (fillNone === 'form' && typeof contractOpenFieldNames === 'function')
    ? (()=>{ try{ return contractOpenFieldNames(c); }catch(_){ globalThis.hatiQuiet?.('triage:triageTiles (4)', _); return []; } })() : [];
  add('fill',
    /* THE COUNT MOVED TO THE CHIP, so the detail names and does not tally.
       "— 16 more" beside a chip reading 19 is two numbers about one thing on
       one tile, and a reader has to work out which is which. The chip says how
       many there are; these say which ones you would meet first. */
    (fillNone === 'form' && openNames.length)
      ? openNames.slice(0, 3).join(' · ')
    : fillNone
      ? ((typeof i18t === 'function') ? i18t(NONE_WHY[fillNone] || NONE_WHY.none) : '')
      : fl.ok
      ? [names.slice(0, 3).join(' · '),
         left ? ((typeof i18tn === 'function') ? i18tn('tri_fill_left', left, { n: left }) : '') : '']
        .filter(Boolean).join(' — ')
      : (fl.why || ''),
    /* WHAT THE NUMBER IS ABOUT FOLLOWS WHAT THE TILE SAYS: where the head
       reads "open fields are on the panel" the number is how many are OPEN;
       everywhere else it is how many were filled, as it always was. */
    (fillNone === 'form' && openNames.length) ? openNames.length
      : (fl.ok ? names.length : null), null, fillNone);

  /* ---- RISKS FOUND TAKES FILED'S PLACE (Young, 4 Oct 2026: "we replace the
     automatic scan for 'filed' ... with the risk scan so the scan is never
     missed") ----
     The scan has always run first on arrival (step 1 below) and never had a
     tile; Filed repeated the stream and the owner, which the line under the
     title already prints. The count is the risk list's own (js/risks.js
     riskOpenOf) — what is still to be read — so this tile, the Checks badge
     and the Redlines card's list agree. Read LIVE off the record wherever the
     scan is on it, the brief's own remedy for a note written once. A clean
     scan is a tick under "No risks found", never a steel dash.
     triageFiledLine stays published for its other readers and is no longer
     drawn here. */
  const rk = s.risk || {};
  const rkLive = c.scan ? { ok: true } : null;
  const rkOpen = !c.scan ? []
    : (typeof window !== 'undefined' && typeof window.riskOpenOf === 'function') ? window.riskOpenOf(c)
    : (typeof openFindings === 'function') ? openFindings(c) : [];
  const rkRan = !!(rkLive || rk.ok);
  /* named by the ONE short title, as the Board's risks pack (bug log, 13 Oct) */
  const rkName = x => (x && x.src && typeof window !== 'undefined' && typeof window.riskTitleOf === 'function') ? window.riskTitleOf(x) : (x && x.title);
  add('risk', rkRan ? rkOpen.slice(0, 2).map(rkName).join(' · ') : (rk.why || ''),
    rkRan && rkOpen.length ? rkOpen.length : null, rkLive);
  const rkTile = out[out.length - 1];
  if (rkTile && rkTile.key === 'risk' && rkTile.ok && !rkTile.working && !rkOpen.length)
    rkTile.headKey = 'tri_t_risk_clear';
  return out;
}

/* ---- WHY A READING DID NOT HAPPEN, IN WORDS A READER CAN ACT ON (Young
   reported it 21 Sep 2026: "Hati is not writing contracts briefs") ----
   MEASURED on the owner's own screen: *"The brief could not be written.
   Copilot request failed: fetch failed."* Every catch in this file printed
   `String(e.message)` straight onto the tile, so a transport error written for
   a developer was the sentence a non-developer was shown, and it says nothing
   about whether the key is missing, the budget is spent or the provider is
   down — three different problems with three different fixes.

   THE VOCABULARY IS ALREADY THIS PRODUCT'S. The server's error carries its
   KIND (noKey · rateLimit · spendCap · provider) and aiDegrade has named those
   four in the chat since 12 Sep 2026. This is the same four, worded for a tile
   rather than for a bubble.

   ONE READING, EVERY STEP. Four catches printed a raw message and only one was
   reported; a fix at one of four call sites is waiting for the next one (the
   ktDayDot lesson, 17 Sep). Every step asks this.

   THE TECHNICAL SENTENCE IS NOT LOST — it rides the tile's own hover, which is
   where machinery belongs. */
function triageWhy(e){
  const T = k => (typeof i18t === 'function') ? i18t(k) : '';
  const raw = String((e && (e.message || e.error)) || e || '').trim();
  const kind = (e && e.kind) || '';
  const say =
    (kind === 'noKey'     || /needsKey|no api key|\b401\b/i.test(raw)) ? T('tri_why_nokey') :
    (kind === 'rateLimit' || /\b429\b|rate limit/i.test(raw))          ? T('tri_why_ratelimit') :
    (kind === 'spendCap'  || /spend|budget/i.test(raw))                 ? T('tri_why_spend') :
    (kind === 'provider')                                               ? T('tri_why_provider') :
    (/fetch failed|network|ENOTFOUND|ECONN|timeout|abort/i.test(raw))   ? T('tri_why_offline') :
    raw ? raw : T('tri_why_offline');
  return { say, raw };
}
/* What a step records when it could not run. `whyRaw` is additive and absent
   on every record on file, so an older note reads exactly as it did. */
function triageFail(e){ const w = triageWhy(e); return { ok: false, why: w.say, whyRaw: w.raw }; }

function triageFiledLine(c){
  const f = (typeof FOLDERS === 'object' && FOLDERS && c && FOLDERS[c.folder]) ? FOLDERS[c.folder].name : '';
  const who = (c && c.owner && c.owner.name) ? c.owner.name : '';
  return [f, who].filter(Boolean).join(' · ');
}

/* THE STANDARDS TILE READS THE CHECK AS IT STANDS NOW (the owner's list,
   27 Sep 2026): it printed the count its arrival run stored, so after a
   re-check on the Checks card the two disagreed. Where the step succeeded and
   the record carries a standards check, the count and the names are read off
   c.playbook with the Checks card's own arithmetic (deviationSummary); a step
   that failed keeps its own reason. */
function triagePlaybookNow(c, p){
  if (!p || !p.ok || !c || !c.playbook || !Array.isArray(c.playbook.verdicts)) return p || {};
  const sum = (typeof deviationSummary === 'function') ? deviationSummary(c) : null;
  if (!sum) return p;
  const cats = c.playbook.verdicts.filter(v => v && (v.status === 'deviation' || v.status === 'missing'))
    .map(v => v.category).filter(Boolean);
  return Object.assign({}, p, { dev: sum.dev || 0, miss: sum.miss || 0, cats: cats.slice(0, 4) });
}
/* The one-line summary the collapsed row and the register both read. Built from
   the SAME step record the tiles are, so the two can never disagree about what
   was found. */
function triageLine(c){
  const t = triageOf(c); if (!t) return '';
  const s = t.steps || {}, bits = [];
  const T = (k, n, o) => (typeof i18tn === 'function') ? i18tn(k, n, o)
    : (typeof i18t === 'function' ? i18t(k + '_other', o) : '');
  const pNow = triagePlaybookNow(c, s.playbook || {});
  if (pNow.ok){
    const bad = (pNow.dev || 0) + (pNow.miss || 0);
    /* THE PRODUCT'S OWN PHRASE FOR THIS NUMBER. checkVerdict has called
       deviations-plus-missing "N to look at" since the Checks card was built,
       and it is the honest one: a standard the contract is SILENT about has
       not been deviated from, it is absent. The approved drawing said
       "deviations", and the tile beside this still names the categories, which
       is what tells the two apart. */
    bits.push(bad ? T('tri_n_look', bad, { n: bad })
      : (typeof i18t === 'function' ? i18t('tri_n_clean') : ''));
  }
  if (s.oblig && s.oblig.ok){
    const n = (s.oblig.found || []).length;
    bits.push(T('tri_n_oblig', n, { n }));
  }
  if (!bits.length && t.error) bits.push(t.error);
  return bits.join(' · ');
}

/* Did anything at all come back? The card's own tone reads this: a triage that
   read the contract is teal (it arrived, nothing is wrong), one that could not
   read it is amber (something needs you). */
const triageReadAnything = c => {
  const t = triageOf(c); if (!t) return false;
  const s = t.steps || {};
  return TRIAGE_STEPS.some(k => s[k] && s[k].ok);
};
/* ---- A NEW AGREEMENT IS READ BEFORE ANYTHING MOVES (owner, 1 Dec 2026: "when I am drafting a new agreement, I should
   never get to negotiate or the negotiate ball should never be black before the read is completed … the main black
   button should immediately ask me to read then follow the reading process. Never skip a process" — our paper and
   theirs, wait while Jambo cannot read, new agreements only) ----
   ONE READING, asked by the Dossier's stage line and black button, every negotiate door (negoMayStart), the Send screen,
   and — its twin srvReadOwed — the server. READ means a read that brought something back: the arrival reading with a
   step that answered (a run that read nothing is not a read: the person waits and tries again), or the clause read.
   Raw on the record, never through a language or a hash, so a read is not lost by changing language. OWED only on a
   contract marked readFirst (new agreements, since 27 Nov 2026), never on their page, never on a signed paper. */
function contractReadDone(c){
  if (!c) return false;
  if (c.triage && c.triage.at && (c.triage.readBefore === true || (!c._triaging && triageReadAnything(c)))) return true;
  const b = c.breakdown;
  return !!(b && b.ok && Array.isArray(b.points));
}
function contractReadOwed(c){
  if (!c || !c.readFirst || !TRIAGE_READ_FIRST) return false;
  if (typeof window !== 'undefined' && window.PORTAL_MODE) return false;
  if (c.status === 'Signed' || c.status === 'Declined' || c.archived) return false;
  if (typeof window !== 'undefined' && typeof window.negoExecuted === 'function' && window.negoExecuted(c)) return false;
  return !contractReadDone(c);
}

/* ---- THE RUN ----
   SEQUENTIAL, NEVER PARALLEL. This codebase already records what concurrent
   AI calls cost — "a few key-term edits produced NINE concurrent POST
   /api/ai/extract calls" — and three at once would race the budget guard on
   the hot path of the thing it is measuring.

   IT PRESSES THE PRODUCT'S OWN READINGS and stores what they store, in the
   places their own screens read: c.scan, c.playbook, the server-side brief
   cache. The only thing it keeps for itself is the SUMMARY and the held
   obligation proposals. */
async function triageRun(c, opts = {}){
  if (!c) return null;
  if (typeof canEdit === 'function' && !canEdit()) return null;
  /* Not twice at once. A second press while the first is in flight would pay
     for every reading again and race two writers onto one record. */
  if (c._triaging) return null;
  /* A READ CONTRACT IS NEVER UNREAD AGAIN (fix, 1 Dec 2026): a reading run again over a contract already read (its
     blanks filled, an agreed change, Read again) keeps the fact that it was read, so no door it opened (negotiate, send,
     Fill in) shuts again "until Jambo has read it" while the new run reads, nor if that run brings nothing back.
     Asked BEFORE this run marks itself as running. contractReadDone and the server's srvReadOwed read it. */
  const wasRead = contractReadDone(c);
  c._triaging = true;
  const paint = () => { try{ if (opts.onStep) opts.onStep(c); }catch(_){ globalThis.hatiQuiet?.('triage:paint', _); } };
  const t = { at: (typeof nowISO === 'function') ? nowISO() : new Date().toISOString(),
    by: (typeof currentUser === 'function' && currentUser()) ? currentUser().name : '',
    steps: {}, seenAt: null };
  if (wasRead) t.readBefore = true;
  /* read again because an agreed change moved the wording (triageWordingMoved): the Dossier says so instead of "once on arrival" */
  if (opts.agreed) t.agreed = true;
  /* read again because a person asked (the Dossier's Read again; new-changes check G4): never "once on arrival" */
  else if (opts.again) t.again = true;
  c.triage = t;
  /* ---- IS THERE A DOCUMENT TO READ AT ALL? ----
     A scanned lease whose text never came out of the file is the commonest
     shape this feature meets, and on it the risk scan — which is rule-matching
     over a string — "succeeds" by finding nothing in nothing. Left there the
     card would report a contract as read and clean when not one word of it had
     been seen, which is the exact wrong answer wearing a right one's clothes.

     THIS IS NOT A READER'S OWN READABILITY FLOOR AND MUST NOT BECOME ONE.
     Each reader applies its own — OBLIG_TEXT_MIN for the obligations scan, the
     standards check its own — and a copy of either here is how they would come
     to disagree about what "readable" means. What is asked here is strictly
     weaker and obviously true: is there any text at all. A short document
     still goes to the readers and still gets each one's own refusal. */
  const docText = (() => {
    try{
      if (typeof isUpload === 'function' && isUpload(c)) return (c.upload && c.upload.extractedText) || '';
      return (typeof contractPlainText === 'function') ? contractPlainText(c) || '' : '';
    }catch(_){ globalThis.hatiQuiet?.('triage:triageRun (1)', _); return ''; }
  })();
  if (!String(docText).trim()){
    for (const k of TRIAGE_STEPS) t.steps[k] = { ok: false, why: triageNoText() };
    t.error = triageNoText();
    if (typeof logAudit === 'function') logAudit(c, 'Read', 'Auto-triage: no text could be read from the document');
    if (typeof persist === 'function') persist(c);
    delete c._triaging;
    paint();
    return t;
  }
  try{
    /* 1 — RISK. Deterministic rule-matching, no model, no spend. */
    try{
      if (typeof runScan !== 'function') t.steps.risk = { ok: false, why: triageAbsent() };
      else {
        runScan(c);
        const n = (typeof openFindings === 'function') ? openFindings(c).length : 0;
        t.steps.risk = { ok: true, open: n };
      }
    }catch(e){ t.steps.risk = triageFail(e); }
    paint();

    /* 2 — THE BRIEF. Quiet: its refusal is printed on the card, not toasted. */
    try{
      /* `o` IS THE OUT-PARAM, and that is this product's own shape for these
         three readings rather than a new one: each already writes its refusal
         onto the options bag it was handed, and a cap it had to make now rides
         back the same way. api() no longer toasts one for a quiet caller — see
         its own note — so carrying it here is what stops a suppressed box
         becoming a silent trim. */
      /* `fresh` IS A PERSON ASKING FOR EVERY READING AGAIN — a renewal's
         Decide (roomReadOnArrival, 27 Sep 2026). The brief is the one reading
         here with a cache (the server keeps it per wording), so without
         `force` it would hand back the brief it already had and the reader
         would be looking at last month's date under "read again". The other
         three always ask afresh. Absent on every other caller. */
      const o = { quiet: true, force: !!opts.fresh };
      const r = (typeof runContractBrief === 'function')
        ? await runContractBrief(c, o) : { error: triageAbsent() };
      if (r && r.error) t.steps.brief = triageFail(r.error);
      /* ---- A READING THAT WAS NOT KEPT IS NOT RECORDED AS DONE ----
         (owner-reported 10 Sep 2026: "contract brief in the top highlight says
         brief written but as you can see on the bottom highlighted area on the
         contract brief, I had to click write brief for a second time. This
         should not be the case if it was already written before.")

         REPRODUCED, and both halves were telling the truth about different
         things. A brief the provider CUT SHORT is deliberately not written to
         the briefs table — the route's own note says why, in its own words:
         "the reader is told, and the next press asks again rather than being
         handed a permanent half-answer." So it existed in memory for that one
         sitting and was gone the moment the contract was read back. This record
         is DURABLE, though, so the strip went on saying the brief was written
         for ever while the card beside it correctly said there was none.

         AND THE PREMISE UNDER IT IS GONE — REVERSED IN PLACE 10 Sep 2026.
         Owner-ruled that a written brief must survive a refresh, so the route
         KEEPS a cut-short brief now, marked with its own flag. A step recorded
         "not done" over a brief the record really holds would be the same
         contradiction pointing the other way — the note and the thing it
         describes disagreeing about one brief.

         SO IT IS RECORDED AS DONE, PARTIALLY: the line off the brief that
         exists, and the cap said beside it. `tri_brief_cut` is STALE and is
         left inert in both books. The tile does not depend on any of this —
         since 10 Sep it asks the brief itself and falls back to the note only
         where there is nothing to look at, which is what makes a note that
         goes wrong harmless rather than load-bearing. */
      else if (r) t.steps.brief = { ok: true, line: triageBriefLine(r),
        cut: o.notice || (r.truncated
          ? ((typeof i18t === 'function') ? i18t('tri_cut') : '') : '') };
      else t.steps.brief = { ok: false, why: (typeof i18t === 'function') ? i18t('tri_no_answer') : '' };
    }catch(e){ t.steps.brief = triageFail(e); }
    paint();

    /* 3 — OUR STANDARDS. Stored on c.playbook exactly as the Checks card's own
       press stores it, with the same audit line, so the two paths leave the
       record in one shape. */
    try{
      const o = { quiet: true };
      const r = (typeof runPlaybookReview === 'function')
        ? await runPlaybookReview(c, o) : { error: triageAbsent() };
      if (r && r.error) t.steps.playbook = triageFail(r.error);
      else if (r && r.verdicts){
        c.playbook = r;
        const sum = (typeof deviationSummary === 'function') ? deviationSummary(c) : { dev: 0, miss: 0 };
        const cats = (r.verdicts || []).filter(v => v.status === 'deviation' || v.status === 'missing')
          .map(v => v.category).filter(Boolean);
        t.steps.playbook = { ok: true, dev: sum.dev || 0, miss: sum.miss || 0,
          cats: cats.slice(0, 4), cut: o.notice || '' };
        if (typeof logAudit === 'function')
          logAudit(c, 'Playbook', `Reviewed against ${r.label} — ${sum.dev} deviation(s), ${sum.miss} missing`);
      } else t.steps.playbook = { ok: false, why: (typeof i18t === 'function') ? i18t('tri_no_answer') : '' };
    }catch(e){ t.steps.playbook = triageFail(e); }
    paint();

    /* 4 — OBLIGATIONS. PROPOSED AND HELD. runFindObligations is deliberately
       NOT the door used here: it ends by throwing its review dialog up, which
       is right for somebody who pressed a button and wrong for a reading that
       ran because a file landed. The list waits on the card. */
    try{
      const o = { quiet: true };
      if (typeof extractObligations !== 'function') o.error = triageAbsent();
      const found = o.error ? [] : (await extractObligations(c, o) || []);
      if (o.error) t.steps.oblig = triageFail(o.error);
      else{
        t.steps.oblig = { ok: true, found, cut: o.notice || '' };
        /* THE CONTRACT REMEMBERS IT WAS READ, by the same stamp the manual
           scan writes and on the same NAMED floor it asks — OBLIG_TEXT_MIN,
           never a number typed again here. Where that name cannot be reached
           the stamp is WITHHELD rather than guessed: a stamp claims a reading
           happened, and the quiet direction is to claim nothing. */
        if (typeof obligationsReadStamp === 'function'){
          const txt = (typeof isUpload === 'function' && isUpload(c))
            ? (c.upload && c.upload.extractedText) || ''
            : (typeof contractPlainText === 'function' ? contractPlainText(c) : '');
          const floor = (typeof OBLIG_TEXT_MIN === 'number') ? OBLIG_TEXT_MIN : Infinity;
          if (txt && txt.length >= floor) obligationsReadStamp(c, txt);
        }
      }
    }catch(e){ t.steps.oblig = triageFail(e); }

    /* 4b — THE DATED WINDOWS IN THE WORDING (work order O-40, D9). Read once
       per wording for Overview 2's Time Machine and kept on the contract
       (c.datedWindows); not a tile and not one of the five steps, so a
       stage without js/views/overview2.js reads exactly as it did. It never
       throws and never fails the run: without it the tab draws the record's
       own dates and says once that the wording's windows were not read. */
    try{ if (typeof runDatedWindows === 'function') await runDatedWindows(c, { quiet: true, fresh: !!(opts && opts.fresh) }); }catch(_){ globalThis.hatiQuiet?.('triage:triageRun (2)', _);}

    /* 5 — FILL THE OPEN BLANKS. Last, because it is the one reading that
       CHANGES the paper — see TRIAGE_STEPS. The record answers first and for
       free; a model is asked only about what is left, and only where there is
       a key. */
    /* ---- A SIGNED CONTRACT'S BLANKS ARE NOT FILLED (27 Sep 2026) ----
       A blank is a word on the page, and a signed contract's words are
       final: the server refuses a save that changes `fields` on an executed
       record (EXECUTED_IMMUTABLE). This step had only ever met drafts and
       deals still being argued, until a renewal's Decide began reading
       signed contracts again — and there the record answered first, wrote a
       field, and the refused save took EVERY reading this run made down
       with it (measured: 409 "fields cannot be changed after signature").
       So the step stands down and says why, in the tile's own words —
       contractBlanksNone's `sealed`. negoWordingFrozen is the one reading
       (executed, any signature, handed over); the status is the fallback on
       a stage without the change model. */
    const frozen = (() => {
      try{ return c.status === 'Signed' || (typeof negoWordingFrozen === 'function' && !!negoWordingFrozen(c)); }
      catch(_){ globalThis.hatiQuiet?.('triage:triageRun (3)', _); return c.status === 'Signed'; }
    })();
    try{
      if (frozen) t.steps.fill = { ok: true, filled: [], left: 0, none: 'sealed' };
      else if (typeof runFillBlanks !== 'function') t.steps.fill = { ok: false, why: triageAbsent() };
      else {
        const f = await runFillBlanks(c, { quiet: true });
        t.steps.fill = f && f.error
          ? { ok: false, why: f.error }
          /* THE NAMES ONLY. See the tile's own note: a value printed where it
             cannot be corrected is the copy that reads as decided. */
          /* AND THE REASON THERE WAS NOTHING, recorded at the moment it was
             true. A note is durable and the contract is not — a record that
             gains a blank tomorrow must not keep yesterday's "nothing to
             fill" — so the tile reads this note FIRST and falls back to the
             live reading, which is the brief's own shape. */
          : { ok: true, filled: (f.filled || []).map(x => x.label || x.key), left: (f.left || []).length,
              none: ((f.filled || []).length || (f.left || []).length) ? null
                : (typeof contractBlanksNone === 'function' ? contractBlanksNone(c) : null) };
      }
    }catch(e){ t.steps.fill = triageFail(e); }
    paint();

    /* THE ONE AUDIT LINE, and it says what was read rather than what was
       found — the findings are on the record and have their own lines. */
    if (typeof logAudit === 'function')
      logAudit(c, 'Read', `Auto-triage: ${TRIAGE_STEPS.filter(k => t.steps[k] && t.steps[k].ok).length} of ${TRIAGE_STEPS.length} readings completed`);
    /* ---- WHAT WAS READ, STAMPED ON WHAT WAS READ ---- (17 Sep 2026)
       The wording as it stood when these five ran, so triageNeedsRead can ask
       whether it has moved since. Stamped AFTER the fill step, so a blank this
       run answered is inside the wording this run is recorded against and the
       very next question does not report its own work as drift.

       A FAILED RUN IS STAMPED TOO, deliberately: the "do not silently retry a
       reading that failed and pay for it twice" rule is the whole reason
       triageAndPaint asks before it runs, and a run left unstamped would be
       retried on every send for ever. The card's own "Run it again" is a
       person's press and does not come through here. */
    t.hash = triageWordingHash(c);
    if (typeof persist === 'function') persist(c);
  } finally {
    delete c._triaging;
  }
  paint();
  return t;
}

/* ---- HAS THE WORDING MOVED SINCE COPILOT READ IT? ----
   THE OBLIGATIONS SCAN'S OWN HASHER, through the playbook's wrapper, and not a
   second one. `playbookStale` already asks this question of the standards
   review with exactly this tool; a hasher written here would be a second
   opinion about what "the same wording" means, and two readings of that would
   disagree the first time either was tuned. Null where the hasher is not on
   this stage — and null is read as "we do not know", never as "it moved". */
function triageWordingHash(c){
  try{
    if (typeof playbookHashOf !== 'function') return null;
    const txt = (typeof isUpload === 'function' && isUpload(c))
      ? ((c.upload && c.upload.extractedText) || '')
      /* { marks:true }: the text every stamp on file was hashed over (the scan's
         tags included), so a reading kept before stays a reading of these words */
      : ((typeof contractPlainText === 'function') ? contractPlainText(c, { marks: true }) || '' : '');
    return String(txt).trim() ? playbookHashOf(txt) : null;
  }catch(_){ globalThis.hatiQuiet?.('triage:triageWordingHash', _); return null; }
}

/* ---- IS A READING OWED? ----
   THIS REPLACES "ONCE, EVER" (17 Sep 2026), and the sentence it replaces is
   why. Read at creation and never again, a template contract would be
   described for ever as the form it was on the day it was made: the brief
   summarising blanks, the standards pass measuring a page nobody had filled
   in. Read on every send instead and a contract that went round four rounds
   would be read four times whether a word moved or not.

   SO IT IS ONCE PER WORDING. No reading at all is owed one. A reading whose
   stamped wording differs from the wording now is owed another — which is
   exactly the send after the blanks were filled, and exactly a round that
   changed a clause, and is NOT a send that changed nothing.

   AND A NULL HASH MEANS NO. Either side unknown is "we cannot tell whether
   this moved", and spending on a maybe, on a path nobody pressed a button on,
   is the fault this whole guard exists to prevent. The card's own "Run it
   again" is how a person overrules that, and it always was. */
function triageNeedsRead(c){
  if (!c || !triageApplies(c)) return false;
  const t = triageOf(c);
  if (!t) return true;
  const was = t.hash, now = triageWordingHash(c);
  return !!(was && now && was !== now);
}

/* ---- THE NOTES FOLLOW THE WORDING (owner, 11 Nov 2026) ----
   Asked: "what happens to the notes once the counterparty accepts the changes
   … do the notes disappear, when does the paper update". Found: the paper took
   the agreed words at once, but the risks, the standards check and the clause
   review went on describing the OLD words until the next send or until
   somebody opened Clauses. Offered three ways; the owner picked
   "Automatically", which lifts "Jambo spends only on a press" for this one
   door, by name.

   SO A DECISION THAT MOVED THE WORDING READS IT AGAIN, ONCE. negoResolve calls
   triageWordingMoved after it rewrites the paper. Nothing runs there: a timer
   is (re)started, so accepting four changes in a row is ONE reading, made of
   the words that stand when the run of decisions ends.

   WHAT IT WILL NOT DO:
     · read a contract nobody has read (an upload whose box was left unticked
       stays unread: a reading with a stamped wording must already exist);
     · read where the wording did not move (a rejection, a reopen that puts the
       same words back): the hashes are compared when the timer fires;
     · read behind the wall (a private stream waits for a press, jamboOnPress),
       on their page (PORTAL_MODE), for a viewer, or with no AI key;
     · spend twice: triageAndPaint's own once-per-wording guard is the door, so
       the next send finds the reading already made.
   The clause review (c.breakdown) is read again too where one was kept and is
   now of other words, AFTER the arrival readings, never beside them. */
const TRIAGE_MOVED_MS = 2500;
const _triMoved = new Map();
function triageMovedMay(c){
  if (!c || !c.id) return false;
  if (typeof window !== 'undefined' && window.PORTAL_MODE === true) return false;
  if (!(typeof API_MODE === 'function' && API_MODE() && typeof state === 'object' && state && state.aiConfigured)) return false;
  if (typeof canEdit === 'function' && !canEdit()) return false;
  if (typeof jamboOnPress === 'function' && jamboOnPress(c)) return false;
  return true;
}
/* the arrival readings are of other words now (a reading exists, both wordings known, and they differ) */
function triageMovedDue(c){
  const t = triageOf(c); if (!t || !t.hash) return false;
  const now = triageWordingHash(c);
  return !!(now && now !== t.hash);
}
/* the kept clause review is of other words now */
function triageMovedClauses(c){
  try { return typeof bdStale === 'function' && !!bdStale(c); } catch (_){ globalThis.hatiQuiet?.('triage:triageMovedClauses', _); return false; }
}
function triageWordingMoved(c){
  if (!triageMovedMay(c)) return false;
  /* nothing was ever read: nothing to keep true */
  if (!(triageOf(c) && triageOf(c).hash) && !(c.breakdown && c.breakdown.ok)) return false;
  const id = String(c.id);
  if (_triMoved.has(id)) clearTimeout(_triMoved.get(id));
  _triMoved.set(id, setTimeout(() => { _triMoved.delete(id); try { triageMovedRun(id); } catch (_){ globalThis.hatiQuiet?.('triage:triageWordingMoved', _); /* the card says what a reading could not do */ } }, TRIAGE_MOVED_MS));
  return true;
}
/* the timer's end: the LIVE record (a refresh may have swapped the object), asked again, then read in turn */
function triageMovedRun(id){
  const c = (typeof getContract === 'function') ? getContract(id) : null;
  if (!c || !triageMovedMay(c)) return Promise.resolve(false);
  /* a reading is running: ask again when it has had time to end */
  if (c._triaging){ triageWordingMoved(c); return Promise.resolve(false); }
  const due = triageMovedDue(c), clauses = triageMovedClauses(c);
  if (!due && !clauses) return Promise.resolve(false);
  const repaint = () => { try {
    const on = (typeof window !== 'undefined' && typeof window.pdContract === 'function') ? window.pdContract() : null;
    /* Home's paper, its notes and its Dossier (the room's own surfaces are repainted by the reading itself) */
    if (on && String(on.id) === id && typeof window.igPaintPaper === 'function') window.igPaintPaper();
  } catch (_){ globalThis.hatiQuiet?.('triage:repaint', _);} };
  const first = (due && typeof triageAndPaint === 'function') ? triageAndPaint(c, { agreed: true }) : null;
  return Promise.resolve(first).catch((err) => { globalThis.hatiQuiet?.('triage:triageMovedRun (1)', err); return null; }).then(() => {
    repaint();
    const live = (typeof getContract === 'function' && getContract(id)) || c;
    if (!triageMovedClauses(live) || typeof bdRun !== 'function' || !triageMovedMay(live)) return true;
    return Promise.resolve(bdRun(live)).catch((err) => { globalThis.hatiQuiet?.('triage:triageMovedRun (2)', err); return null; }).then(() => { repaint(); return true; });
  });
}

/* ---- THE DOOR AT CREATION (Young ruled 17 Sep 2026) ----
   *"anytime you create a agreement, including using the door in image 1,
   copilot has to read the agreement before it lands in overview."*

   MEASURED BEFORE IT WAS BUILT, twice. The 17 Sep change before this one hooked
   the reading to contractLeavesDrafting — the moment a contract is SENT — so
   every contract in the product still landed on its Overview tab reporting
   five readings as "Not read yet", which is the screenshot the owner sent back.
   The reasoning recorded at the time was that a template contract at creation
   is "a form with its blanks still in it", and that is true of exactly ONE of
   the seven doors: the wizard asks its questions BEFORE it mints anything, so
   a contract from the menu's first row arrives with its answers already in it.

   IT IS REGISTERED AT EVERY CREATION SITE, beside contractOwnerStamp and
   roomOpenOnTerms, which is this codebase's own shape for this — there is no
   single funnel for creating a contract and CLAUDE.md says so. A test holds
   the eighth door to it, exactly as f170 holds roomOpenOnTerms.

   A BULK ARRIVAL IS REFUSED BY NAME. The back-catalogue importer files
   hundreds at once into its own review queue, and three model calls apiece is
   a bill nobody pressed a button for. Those contracts are read when somebody
   opens one and sends it, through contractLeavesDrafting, which is where they
   were read before this existed.

   IT DOES NOT AWAIT, and triageAndPaint's own note says why: the readings take
   the better part of a minute and nobody should watch a spinner before their
   own contract appears. */
function contractArrived(c, opts){
  const o = opts || {};
  /* JAMBO THE INSTRUCTOR: a contract added ticks a new person's first step (js/teach.js; nothing while teaching is off) */
  if (typeof window !== 'undefined' && typeof window.teachDid === 'function') try { window.teachDid('add'); } catch (_){ globalThis.hatiQuiet?.('triage:contractArrived (1)', _);}
  /* ---- WHO WAS NAMED WHILE THE PAPER WAS BEING CHOSEN (21 Sep 2026) ----
     The drafting screen collects people before the record exists, so they are
     held in memory and claimed HERE — the one funnel every creation site
     already registers with. BEFORE THE GUARDS BELOW, deliberately: a contract
     that is too empty to be worth reading is still a contract somebody just
     named three colleagues on. A bulk import claims nothing: nobody stood at
     that screen. */
  /* `elsewhere` (4 Oct 2026): a lane's draft, minted on the server and met
     here later (intakeLaneArrivals) — what this screen holds is not its. */
  const held = c && !o.bulk && !o.elsewhere;
  let named = false;
  if (held){ try{ if (typeof participantsClaim === 'function') named = participantsClaim(c) > 0; }catch(_){ globalThis.hatiQuiet?.('triage:contractArrived (2)', _);} }
  /* ---- AND THE ADDRESS IT ARRIVED WITH IS IN THE ADDRESS BOOK (4 Oct 2026) ----
     A creation form, the server's template route or an import wrote the
     record's contact; the people list is the one store of the other side's
     people, so the address goes in through its one writer here — every door,
     bulk included, because this costs nothing and spends nothing. */
  if (c){ try{ if (typeof contactAdopt === 'function' && contactAdopt(c)) named = true; }catch(_){ globalThis.hatiQuiet?.('triage:contractArrived (3)', _);} }
  if (named && typeof persist === 'function'){ try{ persist(c); }catch(_){ globalThis.hatiQuiet?.('triage:contractArrived (4)', _);} }
  /* AND THE REQUEST IT WAS DRAFTED FOR (4 Oct 2026): Requests' Draft it opens
     the drafting screen with the request held, and the contract that screen
     makes is claimed here, the same way (intakeClaimDraft, js/views/intake.js). */
  if (held){ try{ if (typeof window !== 'undefined' && typeof window.intakeClaimDraft === 'function') Promise.resolve(window.intakeClaimDraft(c)).catch(err => globalThis.hatiQuiet?.('triage:contractArrived (5)', err)); }catch(_){ globalThis.hatiQuiet?.('triage:contractArrived (6)', _);} }
  /* ---- A BUILT-IN TEMPLATE'S OWN PROMISES, ON ARRIVAL (the owner's list,
     27 Sep 2026) ----
     They were minted only by an Overview edit, so a draft made in one pass
     through the wizard carried none of them until somebody touched a field.
     Minted here too — the same writer, which mints each promise once and
     never brings back one a person removed; a promise whose date is still
     unknown waits for the field that gives it, as before. */
  if (c && !o.bulk && c.template && typeof mintTemplateObligations === 'function'){
    try{ if (mintTemplateObligations(c) && typeof persist === 'function') persist(c); }catch(_){ globalThis.hatiQuiet?.('triage:contractArrived (7)', _);}
  }
  if (!c || o.bulk) return false;
  /* A DRAFT FROM OUR PAPER: Jambo owes his first words too (round 4 of the first-timer rounds) */
  if (!o.elsewhere) try { firstDraftOwe(c); } catch (_){ globalThis.hatiQuiet?.('triage:contractArrived (8)', _);}
  /* ---- THE UPLOAD'S TICK-BOX STILL GOVERNS ITS OWN READING (4 Oct 2026) ----
     The upload door now arrives through here like every other door — so the
     people it names, the address it carries and the promises it makes are
     claimed the same way — but the owner's 9 Sep ruling stands: NO BOX MEANS
     NO READING. `read:false` is that box left unticked. */
  /* JAMBO READS A CONTRACT ONCE: the contract is marked as waiting for its one read (`readFirst`, kept on the record):
     it opens on its Plan tab and its notes wait; a contract that arrived before this keeps its old ways */
  if (TRIAGE_READ_FIRST && !o.elsewhere && !c.readFirst){ c.readFirst = true; if (typeof persist === 'function') try { persist(c); } catch (_){ globalThis.hatiQuiet?.('triage:contractArrived (9)', _);} }
  if (o.read === false) return false;
  /* JAMBO READS IT BY HIMSELF, ONCE, AS IT ARRIVES (owner, 2 Dec 2026: "all contracts read once when they are created …
     only read [again] when you have added a plan"; reverses 27 Nov "the one read starts on a person's press"): the one
     read (readOnce) starts now, without a plan; his notes are on the paper by the time it is opened. A plan is an extra
     (Read again with a plan). Not for a draft made elsewhere (a lane's), nor one this reader may not act on. */
  if (READ_ON_ARRIVAL && !o.elsewhere){
    /* a private stream's contract waits for a person's press (jamboOnPress), unless this arrival IS one (the upload's
       own "read it" tick, o.read === true); readOnce refuses an unpressed read behind the wall as well */
    const asked = o.read === true;
    if (!asked && typeof jamboOnPress === 'function' && jamboOnPress(c)) return false;
    setTimeout(() => { try { const live = (typeof getContract === 'function' && getContract(c.id)) || c;
      if (typeof window.readOnce === 'function') Promise.resolve(window.readOnce(live, { auto: !asked })).catch(err => globalThis.hatiQuiet?.('triage:contractArrived (10)', err)); } catch (_){ globalThis.hatiQuiet?.('triage:contractArrived (11)', _);} }, 0);
    return true;
  }
  /* JAMBO READS A CONTRACT ONCE (owner's yes to the drawing "Read once", 27 Nov 2026: "when you upload a new contract or
     when you create a new agreement, the [notes] do not appear until the contract is read … add a plan if you want or
     not then it reads"): nothing is read on arrival — not the summary, duties, risks and playbook check, not the
     company's facts. The contract opens on its Plan tab and the one read (readOnce, js/views/breakdown.js) starts on a
     person's press. TRIAGE_ON_ARRIVAL keeps the old reading behind one switch, off. */
  if (!TRIAGE_ON_ARRIVAL) return false;
  /* THE COMPANY'S FACTS ARE READ ON ARRIVAL (Discover stage 4): one read for every fact that is on, cached per wording */
  if (!o.elsewhere && typeof window !== 'undefined' && typeof window.askColFactsArrive === 'function'){ try { Promise.resolve(window.askColFactsArrive(c)).catch(err => globalThis.hatiQuiet?.('triage:contractArrived (12)', err)); } catch (_){ globalThis.hatiQuiet?.('triage:contractArrived (13)', _); /* said in the facts panel */ } }
  if (typeof triageAndPaint !== 'function') return false;
  if (!triageApplies(c)) return false;
  /* a ticked box (or the drop area, which reads by design and says its cost)
     is a person asking — the press a private folder's contract waits for */
  /* `arrival`: an upload's reading ends in Jambo's first words (firstReadOwe) */
  try{ triageAndPaint(c, o.read === true ? { asked: true, arrival: true } : { arrival: true }); }catch(_){ globalThis.hatiQuiet?.('triage:contractArrived (14)', _); return false; }
  return true;
}

/* A READING THAT IS NOT ON THIS STAGE SAYS SO RATHER THAN VANISHING. Left
   unrecorded, a missing module produced a tile that simply was not drawn — the
   card silently claiming three readings where four were owed, which is the
   silence this whole feature is written against. */
const triageNoText = () => (typeof i18t === 'function') ? i18t('tri_no_text') : 'no text';
const triageAbsent = () => (typeof i18t === 'function') ? i18t('tri_not_available') : 'unavailable';

/* One short sentence off the brief, for the tile. The brief's own summary
   where it has one; never composed here, because prose about a legal document
   is not this file's to write. */
/* THE BRIEF'S OWN SHAPE, AND IT IS ONE LEVEL DOWN (owner-reported 9 Sep 2026:
   the tile drew its tick with nothing under it). The route answers
   { v, at, by, inputHash, truncated, data } and every field a reader ever sees
   lives under `data` — renderBriefSection reads exactly that. Written against a
   `summary` and a `headline` that no brief has ever carried, this returned ''
   on every contract in the product.

   THE SAME CLASS AS THE OBLIGATIONS TILE READING `text` WHERE THE FIELD IS
   `desc`, which was caught before it shipped and this was not: a tile reading a
   field that does not exist fails as an EMPTY LINE rather than as an error, so
   nothing anywhere says so. Both were found by dumping what a real run actually
   renders. Read the answer, not the schema you remember.

   THE FIRST SENTENCE OF `overview`, because that field is two to four of them
   and a tile holds one line — and because it is the brief's OWN answer to what
   this contract is, so the tile can never say something the panel behind it
   does not. A very short opener ("This is a supply agreement.") tells nobody
   anything, so there the whole overview is clamped instead. */
function triageBriefLine(b){
  const d = (b && b.data) || {};
  const s = String(d.overview || '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  const first = (s.match(/^[^.!?]+[.!?]/) || [s])[0].trim();
  const flat = first.length < 40 ? s : first;
  return flat.length > 120 ? flat.slice(0, 119).replace(/\s+\S*$/, '') + '…' : flat;
}

/* ---- THE READING IS OFFERED, NEVER MADE TWICE (owner-reported 9 Sep 2026)
   ----
   *"although it ran the obligations in image 1, there are not there in image 2
   meaning I have to run obligations again."* The strip said "20 obligations
   found" and the Checks card beside it said "Run →", because the owner's own
   fourth ruling is that auto-triage PROPOSES obligations and files none — a
   person still ticks. Both were telling the truth and the pair read as a
   product that had lost its own answer, and pressing Run spent Copilot money a
   second time for a list already on the record.

   THIS IS WHAT IS STILL WAITING TO BE TICKED: the proposals triage made, less
   anything now on the contract. `obligationAlreadyOn` is the product's own
   dedupe — the same reading the review dialog unticks a duplicate with — so
   once they are ticked this empties by itself and the ordinary scan comes back.
   RULING 4 IS UNTOUCHED: nothing here files anything. */
function triageHeldObligations(c){
  const t = triageOf(c);
  const o = t ? (t.steps || {}).oblig : null;
  const read = (o && o.ok && Array.isArray(o.found)) ? o.found : [];
  /* AND WHAT OUR OWN TEMPLATE PROMISES (owner, 23 Nov 2026): proposals beside Jambo's, decided one at a time the same way */
  let tpl = []; try { tpl = (typeof window !== 'undefined' && typeof window.templateDutyProposals === 'function') ? (window.templateDutyProposals(c) || []) : []; } catch (_){ globalThis.hatiQuiet?.('triage:triageHeldObligations (1)', _); tpl = []; }
  /* AND A PRICE RISE THE PAPER SETS (owner, 1 Dec 2026; js/pricerise.js): proposed the same way, with its day and the last day to object */
  try { if (typeof window !== 'undefined' && typeof window.priceRiseProposals === 'function') tpl = tpl.concat(window.priceRiseProposals(c, typeof todayISO === 'function' ? todayISO() : undefined) || []); } catch (_){ globalThis.hatiQuiet?.('triage:triageHeldObligations (2)', _);}
  const seen = new Set(read.map(x => String((x && x.desc) || '').replace(/\s+/g, ' ').trim().toLowerCase()));
  const found = read.concat(tpl.filter(x => !seen.has(String(x.desc || '').replace(/\s+/g, ' ').trim().toLowerCase())));
  if (!found.length) return [];
  if (typeof obligationAlreadyOn !== 'function') return found;
  return found.filter(x => x && !obligationAlreadyOn(c, x));
}

/* ---- ACKNOWLEDGING IT ----
   An ACT, never a render: the card clears because somebody pressed it. */
function triageAck(c){
  const t = triageOf(c); if (!t || t.seenAt) return false;
  t.seenAt = (typeof nowISO === 'function') ? nowISO() : new Date().toISOString();
  if (typeof persist === 'function') persist(c);
  return true;
}

/* ═══════════════════════════════════════════════════════════════════
   JAMBO SPEAKS FIRST ON AN UPLOAD (round 1 of Jambo's journey; owner,
   22 Oct 2026: "First thing after uploading a contract, jambo pops up to
   advise you IN VERY NATURAL AND PLAIN LANGUAGE" — and, asked "May Jambo
   speak first on arrival?", "Yes").
   ───────────────────────────────────────────────────────────────────
   WHERE: only in his panel beside the paper on Home, as turns in the one
   conversation — never a band, a strip or a window (the house rule). Two
   turns: who the other side is (with your history with them) and the
   contract in short; then what to push back on, what to read later, and the
   road he recommends.
   WHAT IT READS: only what the arrival reading already put on the record —
   the brief's line, the risk list (riskOpenOf), the standards check
   (stdDepartures) — and your own book (partyHistoryOf). NO NEW AI CALL, no
   outside call. The road is arithmetic: anything to push back on means
   negotiate; nothing means send.
   WHAT IT WRITES: two stamps on the reading's own record, `sayOwed` (an
   upload's reading finished) and `saidAt` (he said it), so he speaks ONCE
   per reading, on the paper of THAT contract, whenever the reader is there.
   A contract read before this existed carries no `sayOwed` and stays quiet.
   WHAT IT PRESSES: nothing. Each answer is a person's press on an existing
   door: the fill-in door on the other side's name, the Redlines face, the
   share card. Typing never acts.
   ═══════════════════════════════════════════════════════════════════ */
const FIRST_READ_SHOW = 3;
const _frT = (k, v) => (typeof i18t === 'function') ? i18t(k, v) : k;
const _frTn = (k, n, v) => (typeof i18tn === 'function') ? i18tn(k, n, v) : k;
const _frE = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
/* the first sentence of a longer line, so a point stays one line */
const _frFirst = s => { const t = String(s || '').replace(/\s+/g, ' ').trim(); const m = t.match(/^[^.!?]+[.!?]/); return (m ? m[0] : t).trim(); };
function firstReadFrozen(c){
  try { return !!c && (c.status === 'Signed' || (typeof negoWordingFrozen === 'function' && !!negoWordingFrozen(c))); }
  catch (_){ globalThis.hatiQuiet?.('triage:firstReadFrozen', _); return !!c && c.status === 'Signed'; }
}
/* THE ONE READING of what he says first. Pure: reads the record, writes nothing. */
function firstReadOf(c){
  if (!c) return null;
  const t = triageOf(c) || {};
  const steps = t.steps || {};
  const party = String(c.counterparty || '').trim();
  const short = (steps.brief && steps.brief.ok && steps.brief.line) ? String(steps.brief.line) : '';
  let hist = null; try { hist = (typeof partyHistoryOf === 'function') ? partyHistoryOf(c) : null; } catch (_){ globalThis.hatiQuiet?.('triage:firstReadOf (1)', _); hist = null; }
  /* the risk list's open items: the worst ones are worth pushing back on now, the rest are for reading later */
  let open = []; try { open = (typeof riskOpenOf === 'function') ? (riskOpenOf(c) || []) : []; } catch (_){ globalThis.hatiQuiet?.('triage:firstReadOf (2)', _); open = []; }
  const word = it => {
    const title = (typeof riskTitleOf === 'function') ? riskTitleOf(it) : String(it.title || '');
    const why = _frFirst((typeof riskWhyOf === 'function' ? riskWhyOf(it) : '') || it.say || '');
    return { title: String(title || '').trim(), why: why && why !== title ? why : '' };
  };
  const push = open.filter(it => it.sev === 'high').map(word);
  const later = open.filter(it => it.sev !== 'high').map(word);
  /* and where it departs from your own standards: a push-back, said in your words */
  let dep = []; try { dep = (typeof stdDepartures === 'function') ? (stdDepartures(c) || []) : []; } catch (_){ globalThis.hatiQuiet?.('triage:firstReadOf (3)', _); dep = []; }
  const seen = new Set(push.map(x => x.title.toLowerCase()));
  dep.forEach(v => { const cat = String((v && v.category) || '').trim(); if (!cat || seen.has(cat.toLowerCase())) return; seen.add(cat.toLowerCase());
    push.push({ title: cat, why: _frT('fr_std_off') }); });
  const frozen = firstReadFrozen(c);
  const road = frozen ? null : (push.length ? 'negotiate' : 'send');
  return { party, short, hist, push: push.filter(x => x.title), later: later.filter(x => x.title), road, frozen,
    unread: !!t.error };
}
/* the two turns, in his words */
function firstReadTurns(c, R){
  R = R || firstReadOf(c); if (!R) return [];
  const cid = c.id;
  const list = (L, cls) => {
    const shown = L.slice(0, FIRST_READ_SHOW);
    const more = L.length - shown.length;
    return `<ul class="fr-list ${cls}">${shown.map(x => `<li><b>${_frE(x.title)}</b>${x.why ? ` ${_frE(x.why)}` : ''}</li>`).join('')}</ul>`
      + (more > 0 ? `<p class="fr-more">${_frE(_frTn('fr_more', more, { n: more }))}</p>` : '');
  };
  /* 1 · who, in short, and your history with them */
  const one = [];
  if (R.unread) one.push(_frE(_frT('fr_unread')));
  else one.push(_frE(R.party ? _frT('fr_party', { who: R.party }) : _frT('fr_party_none')));
  let hs = ''; try { hs = (typeof partyHistorySay === 'function') ? partyHistorySay(R.hist) : ''; } catch (_){ globalThis.hatiQuiet?.('triage:firstReadTurns', _); hs = ''; }
  if (hs) one.push(_frE(hs));
  if (R.short) one.push(_frE(_frT('fr_short', { line: R.short })));
  const partyChoices = R.party
    ? [{ label: _frT('fr_yes_them'), fr: 'yes', cid }, { label: _frT('fr_not_them'), fr: 'other', cid }]
    : [{ label: _frT('fr_name_them'), fr: 'other', cid }];
  /* AND HE OFFERS TO LOOK THEM UP (round 3): a plain web search, its cost on the button (js/jambopress.js) */
  if (R.party && typeof window.partyWebMayFor === 'function' && window.partyWebMayFor(c)) partyChoices.push(window.partyWebChoice(c));
  const turns = [{ role: 'assistant', text: one.map(x => `<p>${x}</p>`).join(''), choices: R.unread ? null : partyChoices, firstRead: cid }];
  if (R.unread) return turns;
  /* 2 · push back, read later, the road */
  const two = [];
  if (R.push.length){ two.push(`<p>${_frE(_frTn('fr_push_head', R.push.length, { n: R.push.length }))}</p>${list(R.push, 'is-push')}`); }
  else if (!R.frozen) two.push(`<p>${_frE(_frT('fr_push_none'))}</p>`);
  if (R.later.length) two.push(`<p>${_frE(_frT(R.frozen ? 'fr_know_head' : 'fr_later_head'))}</p>${list(R.later, 'is-later')}`);
  if (R.road) two.push(`<p>${_frE(_frT(R.road === 'negotiate' ? 'fr_road_nego' : 'fr_road_send'))}</p>`);
  if (!two.length) return turns;
  const nego = { label: _frT('fr_go_nego'), fr: 'nego', cid }, send = { label: _frT('fr_go_send'), fr: 'send', cid };
  const roadChoices = R.road === 'negotiate' ? [Object.assign({ lead: true }, nego), send] : R.road === 'send' ? [Object.assign({ lead: true }, send), nego] : null;
  turns.push({ role: 'assistant', text: two.join(''), choices: roadChoices, firstRead: cid });
  return turns;
}
/* ---- JAMBO SPEAKS FIRST ON A DRAFT (round 4 of the first-timer rounds; the
   owner: "Yes to both asks", then picked "He speaks", 22 Oct 2026) ----
   A contract drafted from our own paper arrived with nobody saying what comes
   next. Now, once, beside its Dossier, he says what is still open (detailsOf,
   the ONE reading of what is owed — no AI, nothing spent) and what comes after:
   send it to them to mark up. The same moment and the same limits as an
   upload's first words (firstReadDue: never over a face, a hand in the panel or
   an answer on its way). NOTHING IS STORED: owed in this sitting, said once,
   never again; an amendment, a renewal or a request's lane draft is not owed. */
const _frDraftOwed = new Set();
function firstDraftOwe(c){
  if (!c || c.parentId || String(c.status || '') !== 'Draft') return false;
  if (typeof isUpload === 'function' && isUpload(c)) return false;
  _frDraftOwed.add(String(c.id));
  return true;
}
function firstDraftOwed(c){ return !!c && _frDraftOwed.has(String(c.id)); }
/* the reader already took the fill-in door his words would point to: they are no longer owed */
function firstDraftDrop(id){ _frDraftOwed.delete(String(id)); }
function firstDraftOf(c){
  if (!c) return null;
  let D = null; try { D = (typeof detailsOf === 'function') ? detailsOf(c) : null; } catch (_){ globalThis.hatiQuiet?.('triage:firstDraftOf', _); D = null; }
  const open = ((D && D.items) || []).filter(x => x && x.open);
  const T = (typeof TEMPLATES === 'object' && TEMPLATES && c.template) ? TEMPLATES[c.template] : null;
  const paper = String((T && T.name) || c.templateName || c.name || '').trim();
  return { party: String(c.counterparty || '').trim(), paper, owed: open.map(x => ({ key: x.key, label: String(x.label || '') })) };
}
function firstDraftList(labels){
  const L = labels.map(l => l ? l.charAt(0).toLowerCase() + l.slice(1) : l).filter(Boolean);
  try { return new Intl.ListFormat((typeof langLocale === 'function') ? langLocale() : undefined, { style: 'long', type: 'conjunction' }).format(L); }
  catch (_){ globalThis.hatiQuiet?.('triage:firstDraftList', _); return L.join(', '); }
}
function firstDraftTurns(c, R){
  R = R || firstDraftOf(c); if (!R) return [];
  const cid = c.id, party = R.party || _frT('fr_draft_them');
  const one = R.owed.length ? _frT('fr_draft_open', { paper: R.paper, party, list: firstDraftList(R.owed.map(x => x.label)) })
    : _frT('fr_draft_whole', { paper: R.paper, party });
  const two = R.owed.length ? _frT('fr_draft_next', { party }) : _frT('fr_draft_done', { party });
  const send = { label: _frT('fr_draft_send', { party }), fr: 'dsend', cid };
  /* READ FIRST (owner, 1 Dec 2026, "never skip a process"): while the read is owed his first words offer the read alone */
  if (contractReadOwed(c)) return [{ role: 'assistant', text: `<p>${_frE(one)}</p>`, firstRead: cid },
    { role: 'assistant', text: `<p>${_frE(_frT('fr_draft_read_first', { party }))}</p>`, choices: [{ label: _frT('dos_go_read'), fr: 'read', cid, lead: true }], firstRead: cid }];
  const choices = R.owed.length ? [{ label: _frT('fr_draft_fill'), fr: 'fill', cid, key: R.owed[0].key, lead: true }, send] : [Object.assign({ lead: true }, send)];
  return [{ role: 'assistant', text: `<p>${_frE(one)}</p>`, firstRead: cid },
    { role: 'assistant', text: `<p>${_frE(two)}</p>`, choices, firstRead: cid }];
}
/* the reading of an UPLOAD finished: he owes his first words (asked by triageAndPaint) */
function firstReadOwe(c){
  if (!c || !(typeof isUpload === 'function' && isUpload(c))) return false;
  const t = triageOf(c); if (!t || t.saidAt || t.sayOwed) return false;
  t.sayOwed = true;
  if (typeof persist === 'function') try { persist(c); } catch (_){ globalThis.hatiQuiet?.('triage:firstReadOwe (1)', _);}
  /* on Home's paper now: the panel opens and he speaks; elsewhere he waits for the paper */
  if (typeof contractOnHome === 'function' && contractOnHome(c) && typeof intel === 'object' && intel){
    intel.dockOpen = true;
    if (typeof renderIntelDock === 'function') try { renderIntelDock(); } catch (_){ globalThis.hatiQuiet?.('triage:firstReadOwe (2)', _);}
  }
  return true;
}
/* asked as Home's panel paints, before it decides whether to turn to his
   conversation: the contract on the paper owes its first words — say them */
function firstReadDue(){
  try {
    if (typeof pdOnPaper !== 'function' || !pdOnPaper() || typeof pdContract !== 'function') return false;
    const c = pdContract(); const t = c ? triageOf(c) : null;
    /* never snatch the panel from a hand in it (pdHandIn, js/paperdesk.js) */
    if (!c || (typeof window.pdHandIn === 'function' && window.pdHandIn(c))) return false;
    /* A DRAFT FROM OUR PAPER: the same moment and limits, said once, nothing stored */
    if (firstDraftOwed(c)){
      if (typeof pdFaceNow === 'function' && pdFaceNow()) return false;
      if (typeof pdTab === 'function' && pdTab() !== 'copilot') return false;
      if (typeof intel !== 'object' || !intel || !Array.isArray(intel.history) || intel.busy) return false;
      const dt = firstDraftTurns(c); _frDraftOwed.delete(String(c.id)); if (!dt.length) return false;
      dt.forEach(m => intel.history.push(m));
      return true;
    }
    if (!t || !t.sayOwed || t.saidAt || c._triaging) return false;
    /* only beside the Dossier, never over an open face */
    if (typeof pdFaceNow === 'function' && pdFaceNow()) return false;
    if (typeof pdTab === 'function' && pdTab() !== 'copilot') return false;
    if (typeof intel !== 'object' || !intel || !Array.isArray(intel.history)) return false;
    /* NOT WHILE AN ANSWER IS ON ITS WAY: the panel counts words that arrive then as the late answer of the
       page that asked and does not turn to them; the paint after the answer lands says these */
    if (intel.busy) return false;
    const turns = firstReadTurns(c); if (!turns.length) return false;
    t.saidAt = (typeof nowISO === 'function') ? nowISO() : new Date().toISOString();
    if (typeof persist === 'function') try { persist(c); } catch (_){ globalThis.hatiQuiet?.('triage:firstReadDue (1)', _);}
    turns.forEach(m => intel.history.push(m));
    return true;
  } catch (_){ globalThis.hatiQuiet?.('triage:firstReadDue (2)', _); return false; }
}
/* a press on one of his first answers: the existing door, nothing more */
function firstReadPress(ch, m){
  if (!ch) return false;
  /* the after-signature answers have their own doors (js/jambopress.js) */
  if (['ics', 'cal', 'oblig', 'learn', 'later'].includes(ch.fr)) return (typeof window.signedTurnPress === 'function') ? window.signedTurnPress(ch, m) : false;
  /* "Look them up online": his own door, the turn waits for the search (js/jambopress.js) */
  if (ch.fr === 'web') return (typeof window.partyWebPress === 'function') ? window.partyWebPress(ch, m) : false;
  const c = (typeof getContract === 'function') ? getContract(ch.cid) : null;
  /* an answer is spent once pressed; "Yes, that's them" leaves the offer to look them up standing */
  if (m){ const keep = ch.fr === 'yes' && Array.isArray(m.choices) ? m.choices.filter(x => x && x.fr === 'web') : [];
    m.choices = keep.length ? keep : null; }
  const say = text => { if (typeof intel === 'object' && intel && Array.isArray(intel.history)) intel.history.push({ role: 'assistant', text: _frE(text) }); };
  if (!c){ say(_frT('fr_gone')); return true; }
  if (ch.fr === 'yes'){ say(_frT('fr_said_yes', { who: String(c.counterparty || '').trim() })); return true; }
  if (ch.fr === 'other'){
    /* LAND ON IT: the panel turns back from the talk to the Dossier and the one fill-in door lands on the
       name (the owed row when blank, its Key terms line once it has one); no words that would pull the
       panel back to the talk */
    if (typeof pdTalkBack === 'function') try { pdTalkBack(); } catch (_){ globalThis.hatiQuiet?.('triage:firstReadPress (1)', _);}
    if (typeof pdFillOpen === 'function') try { pdFillOpen(c.id, { key: 'counterparty' }); } catch (_){ globalThis.hatiQuiet?.('triage:firstReadPress (2)', _);}
    return true;
  }
  /* a draft's first words: fill in what is open (the panel back to the Dossier, landed on the first owed line),
     or the one send screen, set to Negotiate (they mark it up; nothing can be signed on that link) */
  if (ch.fr === 'fill'){
    if (typeof pdTalkBack === 'function') try { pdTalkBack(); } catch (_){ globalThis.hatiQuiet?.('triage:firstReadPress (3)', _);}
    if (typeof pdFillOpen === 'function') try { pdFillOpen(c.id, { key: ch.key || '' }); } catch (_){ globalThis.hatiQuiet?.('triage:firstReadPress (4)', _);}
    return true;
  }
  /* his Read: the reading's first step, the Plan tab beside this paper (else the read itself) */
  if (ch.fr === 'read'){
    if (typeof pdTalkBack === 'function') try { pdTalkBack(); } catch (_){ globalThis.hatiQuiet?.('triage:firstReadPress (5)', _);}
    if (typeof pdSetTab === 'function') try { pdSetTab('plan'); if (typeof renderIntelDock === 'function') renderIntelDock(); } catch (_){ globalThis.hatiQuiet?.('triage:firstReadPress (6)', _);}
    return true;
  }
  if (ch.fr === 'dsend'){
    if (typeof openShareModal === 'function') try { Promise.resolve(openShareModal(c, { purpose: 'negotiate' })).catch(err => globalThis.hatiQuiet?.('triage:firstReadPress (7)', err)); } catch (_){ globalThis.hatiQuiet?.('triage:firstReadPress (8)', _);}
    return true;
  }
  if (ch.fr === 'nego'){
    if (typeof CA_GO === 'object' && CA_GO && typeof CA_GO.redline === 'function') try { CA_GO.redline(c); } catch (_){ globalThis.hatiQuiet?.('triage:firstReadPress (9)', _);}
    return true;
  }
  if (ch.fr === 'send'){
    /* the share card his word "share" answers with: Send to them · Share inside */
    if (typeof intel === 'object' && intel && Array.isArray(intel.history)) intel.history.push({ role: 'assistant', text: '', act: { kind: 'go', place: 'share', cid: c.id } });
    return true;
  }
  return false;
}

Object.assign(window, { contractReadDone, contractReadOwed, TRIAGE_MOVED_MS, triageWordingMoved, triageMovedRun, triageMovedDue, triageMovedMay, FIRST_READ_SHOW, firstReadOf, firstReadTurns, firstReadOwe, firstReadDue, firstReadPress, firstDraftOwe, firstDraftOwed, firstDraftDrop, firstDraftOf, firstDraftList, firstDraftTurns, TRIAGE_STEPS, TRIAGE_HEADS, TRIAGE_STALE_KEYS, triageReadingStale, triageBusy, triageAbsent, triageNoText, triageApplies, triageOf, triageSeen, triageCards,
  triageWordingHash, triageNeedsRead, contractArrived, READ_ON_ARRIVAL,
  triageTiles, triageFiledLine, triageLine, triageReadAnything, triageRun, triageBriefLine,
  triageWhy, triageFail,
  triageHeldObligations,
  triageAck });
