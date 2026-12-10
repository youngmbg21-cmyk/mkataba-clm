// HaTi — E3 obligations + renewal decisions. Globals window-attached.

const OBLIG_RECUR = [['none','One-off'],['monthly','Monthly'],['quarterly','Quarterly'],['annual','Annual']];
/* THE WORD FOR HOW OFTEN, IN THE READER'S LANGUAGE (26 Sep 2026, the
   overnight clean-up). OBLIG_RECUR is the RECORD's list — its keys are what is
   stored and its English is the fallback — and it froze its words at load, so
   the obligation form, the Checks card and the worklist printed "Quarterly" to
   a Swedish reader while Insights, twelve pixels of navigation away, said
   "Kvartalsvis" through int_ob_rep_*. Those keys are the words; this is the one
   reading of them. */
const OB_RECUR_KEY = { none:'ob_recur_none', monthly:'int_ob_rep_monthly', quarterly:'int_ob_rep_quarterly', annual:'int_ob_rep_annual' };
function obRecurLabel(k){
  const en = (OBLIG_RECUR.find(r => r[0] === k) || [])[1];
  const key = OB_RECUR_KEY[k];
  if(!key) return en || String(k || '');
  try{ const t = (typeof i18t === 'function') ? i18t(key) : ''; return (t && t !== key) ? t : (en || String(k)); }
  catch(_){ globalThis.hatiQuiet?.('obligations:obRecurLabel', _); return en || String(k); }
}

/* ---- A DATE FIELD IS NOT ALWAYS A DATE ----

   Everything downstream of an expiry — the calendar grid, the dashboard's
   "decisions due", the register's auto-renew filter — assumes a clean
   YYYY-MM-DD. Most of the time it is one, because the date pickers produce one.
   But an expiry can also arrive from metadata extraction, from a bulk
   migration, or from a spreadsheet a person typed by hand, and then it reads
   "30 September 2026", or a full ISO datetime, or something that is not a date
   at all.

   `new Date("30 September 2026" + "T00:00:00")` is an Invalid Date, and
   `toISOString()` on an Invalid Date THROWS. That threw out of
   renewalDecisionDate, out of renderDashboard and renderCalendar, and took the
   whole portfolio's Home and Calendar screens down — over one record. Two
   working screens, dead, because of one badly typed field on one contract.

   So the value is normalised before any arithmetic touches it: a leading
   YYYY-MM-DD is taken as-is, anything else is offered to Date.parse, and a
   value that survives neither is null. Null is a real answer here — "we do not
   know when this expires" — and every caller already handles it.

   AND Date.parse ON ITS OWN IS NOT THE TEST. Handing it any string at all was
   the second half of the same mistake, one step further down: outside the ISO
   grammar the engine falls back to a legacy parser that will find a date in
   almost anything. `Date.parse("Phase 2")` is 1 February 2001.
   `Date.parse("clause 4.2")` is 2 April 2001. So an expiry a migration left as
   "Phase 2" did not come back as "we do not know" — it came back as a
   confident calendar day twenty-five years ago, and the contract read as long
   expired, sat in the expiring buckets and drew itself on a 2001 calendar.
   A wrong date stated as fact is worse than no date, because nobody goes
   looking for it.

   Only shapes a person actually writes a date in are offered to the parser.
   Anything else is null — which is the honest answer and the handled one. */
const DATE_MONTH_RE = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
const DATE_SHAPES = [
  /^(\d{1,2})(?:st|nd|rd|th)?[ .\-]+([A-Za-z]{3,9})\.?,?[ .\-]+(\d{4})$/,   // 30 September 2026
  /^([A-Za-z]{3,9})\.?[ .\-]+(\d{1,2})(?:st|nd|rd|th)?,?[ .\-]+(\d{4})$/,   // September 30, 2026
];
function dateOnly(v){
  if(v instanceof Date) return isNaN(v.getTime()) ? null : isoDay(v);
  const s = String(v==null?'':v).trim();
  if(!s) return null;
  if(/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0,10);
  // the same year-first date with the other separators
  if(!/^\d{4}[/.]\d{1,2}[/.]\d{1,2}$/.test(s)){
    const shape = DATE_SHAPES.map(re=>re.exec(s)).find(Boolean);
    // a month has to be a month — "Foo 30, 2026" is not a date, it is a label
    if(!shape || !DATE_MONTH_RE.test(shape[1].length>2?shape[1]:shape[2])) return null;
  }
  const t = Date.parse(s);
  if(Number.isNaN(t)) return null;
  const d = new Date(t);
  if(isNaN(d.getTime())) return null;
  return isoDay(d);
}
/* A Date as the calendar day it IS, read in the reader's own timezone.
   `toISOString()` converts to UTC first, so midnight local in Nairobi (UTC+3)
   comes back as the PREVIOUS day — a renewal deadline reported one day early,
   every time, for the market this product is built for. */
const isoDay = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

/* The date by which a renewal decision must be made: expiry minus the notice
   period (from E1 metadata). Null when we don't know both. */
/* THE NOTICE PERIOD AS AMENDED (Deep Check R18-4): family.js's effectiveNotice — a signed amendment that states a notice
   period governs it, as it governs the end date — read through `window` (family.js loads after this module); absent, the
   agreement's own. Every decide-by day reads this, never metadata.noticePeriodDays beside an amended end date. */
function renewalNoticeOf(c){
  try{ if(typeof window!=='undefined' && typeof window.effectiveNotice==='function') return window.effectiveNotice(c) || 0; }catch(_){ globalThis.hatiQuiet?.('obligations:renewalNoticeOf', _);}
  return Number(c && c.metadata && c.metadata.noticePeriodDays) || 0;
}
function renewalDecisionDate(c){
  // family-aware: if a later amendment moved the term, the decision deadline
  // moves with it (window.effectiveExpiry — family.js loads after this module)
  const raw = (window.effectiveExpiry?effectiveExpiry(c):null) || (c&&c.metadata&&c.metadata.expiryDate) || (c&&c.expiry);
  const expiry = dateOnly(raw);
  const notice = renewalNoticeOf(c);
  if(!expiry) return null;                   // not a date we can count from
  if(!notice) return expiry;                 // no notice period known — decide by expiry
  const d = new Date(expiry+'T00:00:00');
  if(isNaN(d.getTime())) return null;
  d.setDate(d.getDate()-notice);
  if(isNaN(d.getTime())) return null;        // arithmetic can still land outside the range
  return isoDay(d);
}
/* An obligation's due date, normalised — the same treatment the expiry gets,
   and for the same reason. `due` is filed from whatever the Copilot scan put in
   it ("31 March 2027" is a perfectly ordinary answer to "ISO yyyy-mm-dd if a
   concrete date is stated") or from a migration spreadsheet somebody typed.
   Nothing throws on it, which is why it went unnoticed: `daysUntil` simply
   returns NaN, every comparison against NaN is false, and the obligation was
   never overdue however long ago it was due. */
const obligationDue = o => (window.dateOnly ? dateOnly(o && o.due) : ((o && o.due) || null));
function obState(o){
  if(o.status==='done') return 'done';
  const due=obligationDue(o);
  if(due && daysUntil(due)<0) return 'overdue';
  return 'open';
}

/* ---- WHOSE DELIVERABLE IS IT? ----

   A contract's obligations are almost never all one side's. A supply agreement
   has things we must do — pay within thirty days, give sixty days' notice — and
   things they must do — deliver monthly, keep insurance current, file quarterly
   returns. The record had one field for this, `assignee`, and it offered a list
   of people in THIS workspace. There was no way to write down "the supplier
   owes us this one".

   So every screen that counted obligations counted both kinds together, and
   "six due this month" could not be read: it might mean six jobs for our team,
   or six things to chase them about. Those are different mornings.

   `party` is the answer, and it is deliberately two values and not a directory
   of people on the other side. We do not have their staff list, we are not
   going to maintain one, and the useful distinction is ours/theirs — the
   counterparty's own internal owner is their business.

   A record filed before this existed has no `party`. It reads as ours, which is
   what it was: the only assignees the form ever offered were our own people. */
const OBLIG_PARTY = [['ours','Us'],['theirs','Counterparty']];
const obligationParty = o => ((o && o.party)==='theirs' ? 'theirs' : 'ours');
const obligationIsTheirs = o => obligationParty(o)==='theirs';
/* Who to chase, in the words a person would use. Their side speaks as the
   counterparty — we hold no names over there — and ours names the colleague, or
   says plainly that nobody has it. */
function obligationOwner(o, c){
  if(obligationIsTheirs(o)) return String((c && c.counterparty) || '').trim() || 'the counterparty';
  return String((o && o.assignee) || '').trim() || 'unassigned';
}
/* ============================================================
   A DOCUMENT THEY MUST HOLD (S8, owner-approved 16 Sep 2026)

   An insurance policy, a KEBS certificate, a food-safety audit: the
   contract requires it, somebody has to hand it over, and it EXPIRES
   — which is the whole difference from an ordinary promise. It is an
   obligation, not a new record: the same list, the same chase, the
   same calendar, the same reminders. What it carries in addition is
   one optional field.

     `doc` = { until, file }   —   ABSENT ON EVERY OBLIGATION ON FILE

   `until` is the day the copy on file stops being good for anything;
   `file` is what was supplied, in the words a person would use. Both
   are optional inside it: a document asked for and never supplied has
   a `doc` with nothing in it, and that is the honest state — it says
   "this is a document" without claiming one arrived.

   `due` keeps its own meaning: when it must be HANDED OVER. A policy
   supplied on time and lapsed since is due-met and lapsed, and those
   are two different sentences on the screen.
   ============================================================ */
const obligationIsDoc = o => !!(o && o.doc && typeof o.doc === 'object');
const obligationDocUntil = o => (obligationIsDoc(o) && window.dateOnly
  ? dateOnly(o.doc.until) : ((obligationIsDoc(o) && o.doc.until) || null));
const obligationDocFile = o => String((obligationIsDoc(o) && o.doc.file) || '').trim();
/* FOUR STATES, AND THE ORDER IS THE ALARM'S: what has run out, what is about
   to, what was never handed over, what is fine. `lapsed` is the only one that
   is a fact about a document HaTi HOLDS; `missing` is a fact about one it does
   not. A document with no expiry recorded is `held` — an absence is stated,
   never guessed into a date. */
const OB_DOC_SOON_DAYS = 30;
function obligationDocState(o){
  if(!obligationIsDoc(o)) return null;
  if(o.status==='done' && !obligationDocUntil(o)) return 'held';
  const until=obligationDocUntil(o);
  if(until){
    const n=daysUntil(until);
    if(n!=null && n<0) return 'lapsed';
    if(n!=null && n<=OB_DOC_SOON_DAYS) return 'soon';
    return 'held';
  }
  return obligationDocFile(o) ? 'held' : 'missing';
}
/* The required documents on one contract, worst first — what a reader opening
   the Overview needs to see, which is never the alphabet. */
const OB_DOC_RANK={ lapsed:0, missing:1, soon:2, held:3 };
function contractDocuments(c){
  return ((c && c.obligations) || []).filter(obligationIsDoc)
    .slice().sort((a,b)=>(OB_DOC_RANK[obligationDocState(a)]??9)-(OB_DOC_RANK[obligationDocState(b)]??9)
      || String(obligationDocUntil(a)||'9999').localeCompare(String(obligationDocUntil(b)||'9999')));
}
/* The one reading behind every count of "a required document has run out" —
   the Overview's chip, the Home alert and the Contracts filter all ask it, so
   they cannot disagree about what lapsed means. */
const contractDocsLapsed = c => contractDocuments(c).filter(o=>obligationDocState(o)==='lapsed');
const contractDocsMissing = c => contractDocuments(c).filter(o=>obligationDocState(o)==='missing');

const obligationsOurs   = list => (list||[]).filter(o=>!obligationIsTheirs(o));
const obligationsTheirs = list => (list||[]).filter(obligationIsTheirs);
function contractObligations(c){ return (c.obligations||[]); }
function allObligations(){
  const out=[];
  /* `counterparty` travels with each one so a screen listing obligations from
     several contracts can name who owes a "theirs" without looking the contract
     up again — and cannot name the wrong one. */
  state.contracts.forEach(c=>{ (c.obligations||[]).forEach(o=>out.push({...o,
    cid:c.id, cname:c.name, counterparty:c.counterparty||'' })); });
  return out;
}
/* Everything still outstanding across the portfolio, soonest first. What the
   dashboard panel reads. Declined contracts are out — a deal nobody is doing
   has no deliverables — and so is anything already done. */
function openObligations(withinDays){
  const live=new Set((state.contracts||[]).filter(c=>c.status!=='Declined'&&!c.archived).map(c=>c.id));
  return allObligations()
    .filter(o=>live.has(o.cid) && obState(o)!=='done')
    .map(o=>{ const due=obligationDue(o); return { ...o, due, days:due?daysUntil(due):null }; })
    .filter(o=>withinDays==null || o.days==null || o.days<=withinDays)
    .sort((a,b)=>{ if(a.days==null) return 1; if(b.days==null) return -1; return a.days-b.days; });
}
/* LATE MEANS LATE WORK (L-1; Deep Check R25-1, 30 Nov 2026): a row of openObligations whose day has passed is late only
   where nobody is waiting on an earlier step (obligationBlocked) — a held-back step is waiting, whatever its date says,
   as the Obligations page, the sidebar badge and every reminder read it. THE ONE QUESTION every count of late duties asks
   (the Board's Duties overdue, its trend and panel, a lesson's late bar, the Home tile, the bell's rows). */
function obligationLateNow(o, c){
  if(!o || o.days == null || !(o.days < 0)) return false;
  const k = c || ((typeof window !== 'undefined' && typeof window.getContract === 'function') ? window.getContract(o.cid) : null);
  return !(k && (obligationBlocked(o, k) || obligationOnHold(o, k)));
}
/* A DEAL ON HOLD READS "ON HOLD", NOT LATE (owner, 30 Nov 2026; Deep Check R25 fresh eyes): an open duty of a contract
   on hold for a dispute is nobody's work while the hold stands — the bell, the morning brief, the reminders and the
   chase already stand down on it (contractOnHold, R25-3/R25-4, FE17-2). THE ONE READING every late count and every
   duty's words ask: obligationLateNow leaves it out, obligationBand / obligationWindow say 'held' ("On hold"). */
function obligationOnHold(o, c){
  if(!o || o.status === 'done' || !c) return false;
  return (typeof contractOnHold === 'function') ? !!contractOnHold(c) : !!(c.hold && c.hold.at);
}
/* nobody may act on it now: held back by an earlier step, or its deal on hold — the question every count of late
   (or due) duties that reads the raw record asks beside obState (a band or window says it as 'waiting' or 'held') */
function obligationWaits(o, c){ return !!(c && (obligationBlocked(o, c) || obligationOnHold(o, c))); }
/* LATE NOW, OFF THE RAW RECORD (a duty of c.obligations, its contract beside it): its day passed and nobody waits on
   anything — what every count of late duties that reads the record itself asks (obligationLateNow's twin for rows
   without `days`) */
function obligationLateOf(o, c){ return !!o && obState(o) === 'overdue' && !obligationWaits(o, c); }
/* late now only: a step held back, or a duty of a deal on hold, is not counted (owner, 30 Nov 2026) */
function overdueObligationCount(){ return allObligations().filter(o=>obState(o)==='overdue'&&!(typeof getContract==='function'&&obligationWaits(o,getContract(o.cid)))).length; }
/* ---- IS THIS AGREEMENT INSIDE ITS RENEWAL WINDOW? (W2-4) ----
   The deterministic half of the renewal adviser, and the ONE reading behind
   the card: no AI, no opinion — dates, and what they mean. Ninety days is
   the same mark the reminder sweep's first milestone uses, so the card
   appears on the screen in the same week the first email goes out.

   AN AMENDMENT NEVER RENEWS ITSELF (parentId), a DECLINED or ARCHIVED
   agreement is not up for renewal, and a term we cannot read is not a claim
   that anything is due. effectiveExpiry is family-aware, so a signed
   amendment that moved the term moves this with it. */
const RENEWAL_WINDOW_DAYS = 90;
/* ---- ONLY AN AGREEMENT IN FORCE IS UP FOR RENEWAL (owner-reported 20 Aug
   2026: a contract uploaded that morning was offered renewal choices) ----
   The gate used to be "not a draft and not declined", which let through
   everything still being negotiated — a contract you are reviewing is not one
   you are renewing, and renewal advice on it is an answer to a question nobody
   asked. IN FORCE is negoExecuted's own reading (signed, sealed, or carrying an
   execution stamp), so an uploaded record that was executed OUTSIDE HaTi — the
   commonest thing a renewal question is actually asked about — still gets the
   card, while paper still in review does not. */
function renewalInForce(c){
  if(!c) return false;
  return (typeof window!=='undefined' && typeof window.negoExecuted==='function')
    ? negoExecuted(c) : !!(c.status==='Signed' || c.hash || (c.execution && c.execution.at));
}
/* ---- WHAT DID YOU DECIDE ABOUT THIS RENEWAL? (owner-approved 16 Sep 2026) ----
   HaTi was very good at saying a renewal deadline was coming and had nowhere to
   write down the answer, so it kept asking about a decision taken three weeks
   ago and the only way to quieten it was to archive a contract still running.

   THE DECISION IS RECORDED AGAINST THE DEADLINE IT ANSWERED, which is the whole
   of the design. `decideBy` and `expiry` are stamped onto the record at the
   press, and a decision only counts while both still hold. Move the expiry or
   correct the notice period and the question is a DIFFERENT question, so the
   answer lapses of its own accord and every reminder starts again — no sweep,
   no migration, no stale suppression anybody has to remember to clear.

   ABSENT ON EVERY RECORD ON FILE. Nothing is backfilled and nothing infers a
   decision from a date.

   READING MUST NOT WRITE: these three read `c.renewalDecision` raw and call
   nothing that initialises anything. `renewalDecisionOf` deliberately does NOT
   ask renewalWindow — renewalWindow asks IT, and the reverse would be a loop. */
const RENEWAL_ANSWERS = ['renew', 'renegotiate', 'lapse'];
/* The question this decision was an answer to. One shape, two readers (the act
   that stamps it and the reading that checks it), so they cannot drift. */
function renewalQuestionOf(c){
  const m = (c && c.metadata) || {};
  const expiry = dateOnly((typeof window!=='undefined' && window.effectiveExpiry ? effectiveExpiry(c) : null)
    || m.expiryDate || (c && c.expiry)) || '';
  return { expiry: String(expiry || ''), notice: String(Number(m.noticePeriodDays) || 0) };
}
function renewalDecisionOf(c){
  /* A NOTICE THAT WAS SERVED IS THE DECISION (21 Sep 2026, the process
     review's fourth item). Serving a non-renewal notice is the answer to
     this question in the strongest form there is — the letter has gone. Until
     a person could record it, the clock went on counting down and the nags
     went on firing at somebody who had already done the thing. It is read
     through `window` with a guard: this module draws on stages without
     js/notice.js, and an ABSENT reading must mean "nothing recorded", never
     "served". */
  let served = null;
  try{ served = (typeof window !== 'undefined' && window.noticeServed) ? noticeServed(c) : null; }catch(_){ served = null; }
  /* ---- BUT NOT SILENTLY OVER A DIFFERENT ANSWER (process review, 4 Oct
     2026) ----
     The served letter still settles the question — it has gone, and the
     reminders stop — but a recorded Renew or Renegotiate that still answers
     today's question is no longer swallowed by it. `recorded` carries the
     other answer so the card says, in its own line, that the two disagree;
     nothing is changed on the reader's behalf. */
  if(served){
    const own = renewalRecordedOf(c);
    /* THE SAME SHAPE AS A RECORDED ANSWER (B10, 8 Oct 2026): `by` is a person
       ({ name }), and `decideBy` is the decide-by date — the day it was served
       is `servedOn`. It read back "Decided by a colleague … Decide-by was
       <the day it was served>". */
    let dd = ''; try{ dd = renewalDecisionDate(c) || ''; }catch(_){ globalThis.hatiQuiet?.('obligations:renewalDecisionOf', _); dd = ''; }
    const who = (served.by && typeof served.by === 'object') ? served.by : { name:String(served.by || '') };
    const out = { answer:'lapse', at:served.at || '', by:who,
      expiry:(c && c.expiry) || '', decideBy:dd || served.servedOn, servedOn:served.servedOn, served:true };
    if(own && own.answer !== 'lapse') out.recorded = own;
    return out;
  }
  return renewalRecordedOf(c);
}
/* THE RECORDED ANSWER ALONE, served notice aside — the half renewalDecisionOf
   asks after the letter. Read raw, writes nothing. */
function renewalRecordedOf(c){
  const d = c && c.renewalDecision;
  if(!d || RENEWAL_ANSWERS.indexOf(d.answer) < 0) return null;
  const q = renewalQuestionOf(c);
  /* A decision filed before this pair was stamped cannot be checked, so it is
     not trusted to silence anything — the safe direction. */
  if(!d.expiry || !d.decideBy) return null;
  if(String(d.expiry) !== q.expiry) return null;
  if(String(d.notice == null ? '' : d.notice) !== q.notice) return null;
  return d;
}
/* A decision that no longer answers the question. Distinguished from "never
   decided" because the card has something to SAY about it: the answer is still
   on the trail, the reminders are running again, and here is why. */
function renewalDecisionStale(c){
  const d = c && c.renewalDecision;
  if(!d || RENEWAL_ANSWERS.indexOf(d.answer) < 0) return false;
  return !renewalDecisionOf(c);
}
/* THE ONE PREDICATE EVERY NAG ASKS. Four surfaces ask a version of "does this
   renewal still need deciding" — this card, the overnight desk, Home's
   decisions list (which the alerts panel reads) and the server's two sweeps.
   Two screens disagreeing about what the product does is this codebase's most
   expensive fault class, so they ask ONE function. */
function renewalDecided(c){ return !!renewalDecisionOf(c); }

/* ---- AN ANSWER IS FOLLOWED BY AN ACT (process review, 4 Oct 2026) ----
   Renew, Renegotiate and Let lapse were written down and started nothing: the
   renewal draft and the notice were separate presses the card did not connect
   to the answer. This is the ONE reading of what the recorded answer still
   owes, so the card can carry that act until it is done:
     renew / renegotiate — 'draft' (no renewal paper yet), 'send' (a draft is
       sitting in Drafting), 'out' (it has gone, waiting on them / signature);
     lapse — 'notice' (the letter is owed), 'served' (it has gone).
   THE PAPER IS THE FAMILY'S OWN: an unsigned, undeclined child that can move
   the term (TERM_CHANGING) and was not made before the answer. A signed one
   moves effectiveExpiry, which changes the question itself — the decision
   then answers an older deadline and the card says so (renewalDecisionStale).
   Read raw through `window` with guards: a stage without js/family.js or
   js/notice.js answers the first step rather than inventing progress. */
const RENEWAL_PAPER_KINDS = ['renewal', 'amendment', 'variation', 'addendum'];
function renewalNextStep(c){
  const d = renewalDecisionOf(c);
  if(!d) return null;
  const out = { answer: d.answer, step: null, child: null, conflict: d.recorded ? d.recorded.answer : null };
  if(d.answer === 'lapse'){
    let served = null;
    try{ served = (typeof window !== 'undefined' && window.noticeServed) ? noticeServed(c) : null; }catch(_){ globalThis.hatiQuiet?.('obligations:renewalNextStep (1)', _); served = null; }
    out.step = served ? 'served' : 'notice';
    return out;
  }
  let kids = [];
  try{ kids = (typeof window !== 'undefined' && typeof window.familyChildren === 'function') ? (familyChildren(c.id) || []) : []; }
  catch(_){ globalThis.hatiQuiet?.('obligations:renewalNextStep (2)', _); kids = []; }
  const since = Date.parse(String(d.at || '')) || 0;
  const madeAt = k => Date.parse(String((k && (k.createdAt || ((k.audit || [])[0] || {}).at)) || '')) || 0;
  const executed = k => !!(k && (k.status === 'Signed' || k.hash || (k.execution && k.execution.at)));
  const open = kids.filter(k => k && k.status !== 'Declined' && !k.archived && RENEWAL_PAPER_KINDS.includes(k.relation)
    && !executed(k) && !(since && madeAt(k) && madeAt(k) < since));
  if(!open.length){ out.step = 'draft'; return out; }
  const child = open.slice().sort((a, b) => madeAt(b) - madeAt(a))[0];
  out.child = child;
  out.step = child.status === 'Draft' ? 'send' : 'out';
  return out;
}

/* ---- WHO THE RENEWAL MAIL ACTUALLY REACHES ----
   The browser twin of the server's `ownerOf` (server/server.js, runReminders),
   written the way obligationReminderTo is the twin of obligationRecipient: the
   whole roster is in every browser already, so this needs no route.

   IT MIRRORS THE SERVER'S THREE STEPS IN ORDER — the owner's id finds a users
   row, else the owner's name does, and an owner who cannot open the contract's
   value stream is not told it exists. WHY IS PART OF THE ANSWER: "nobody is
   recorded" and "recorded but cannot reach the stream" are different facts with
   different fixes, and a card that printed one sentence for both would be
   hiding the one a reader could act on. */
function renewalNoticeTo(c){
  const o = (c && c.owner) || null;
  /* contractOwnerName is the ONE reading of who to print — the stored owner,
     else the `_raisedBy` transport HEAVY carries for records raised before the
     owner field existed. It answers a NAME and never writes; contractOwnerStamp
     and _repairOwner beside it both DO write and may never be called from a
     card that redraws on every paint. */
  const name = String((typeof window.contractOwnerName==='function'
    ? contractOwnerName(c) : ((o && o.name) || (c && c._raisedBy))) || '').trim();
  /* THE SAME ENTRY CONDITION AS THE SERVER'S, and it is narrower than
     contractOwnerName's. `ownerOf` bails on `!full.owner` and the mail goes to
     the admins; contractOwnerName falls through to the `_raisedBy` transport,
     which HEAVY computes off the audit trail for records raised before the
     owner field existed. Naming that person as "getting the reminders" would
     be a sentence the sweep does not honour. The name is still read through
     the one reading — it is the CLAIM that is narrowed, not the lookup. */
  if(!o) return { to:null, why:'none', name };
  let mem = [];
  try{ mem = (typeof window.getUsers === 'function') ? (getUsers() || []) : []; }catch(_){ globalThis.hatiQuiet?.('obligations:renewalNoticeTo (1)', _); mem = []; }
  const addressed = u => /.+@.+\..+/.test(String((u && u.email) || '').trim());
  let hit = null;
  if(o && o.id != null) hit = mem.find(u => u && String(u.id) === String(o.id) && addressed(u)) || null;
  if(!hit && name) hit = mem.find(u => addressed(u)
    && String((u && u.name) || '').trim().toLowerCase() === name.toLowerCase()) || null;
  if(!hit) return { to:null, why:'none', name };
  /* ASKED OF '' AS WELL AS OF A NAMED STREAM. The server's inScope does
     `scope.includes(String(folder || ''))`, so a contract filed in no stream
     needs '' on a restricted person's list — skipping the check for a
     folderless contract would answer "gets the reminders" exactly where the
     server answers "goes to the admins". canAccessFolder takes the same shape,
     so passing '' makes the twin exact rather than merely similar. */
  try{
    if(typeof window.canAccessFolder === 'function' && !canAccessFolder(c.folder || '', hit))
      return { to:null, why:'unreachable', name: hit.name || name };
  }catch(_){ globalThis.hatiQuiet?.('obligations:renewalNoticeTo (2)', _); /* a stage without the folder map answers as if it reaches */ }
  /* WHAT THIS CANNOT KNOW, said here rather than discovered later: a non-admin
     reader is sent neither the workspace folder map nor another member's own
     folderAccess (both are admin-only), so userFolderAccess answers '*' for a
     colleague and this check passes. It therefore never wrongly ACCUSES — the
     worst case is naming somebody the server will in fact route to the admins.
     The server is the wall; this line is a description of it. */
  return { to:hit, why:'owner', name: hit.name || name };
}
function renewalWindow(c){
  if(!c || c.parentId || c.archived) return null;
  if(c.status==='Declined' || c.status==='Draft') return null;
  if(!renewalInForce(c)) return null;
  const expiry = dateOnly((window.effectiveExpiry?effectiveExpiry(c):null)
    || (c.metadata&&c.metadata.expiryDate) || c.expiry);
  if(!expiry) return null;
  const decideBy = renewalDecisionDate(c);
  const days = daysUntil(decideBy||expiry);
  if(days==null || isNaN(days)) return null;
  const notice = renewalNoticeOf(c);
  const auto = contractRenewsItself(c);
  /* ---- A DEADLINE OLDER THAN THE RECORD IS NOT ONE ANYBODY HERE MISSED ----
     The notice period is read out of the wording, and subtracting six months
     from an expiry can easily land before the day the contract was filed. Told
     "you missed this 78 days ago" about a file uploaded this morning, the
     system is accusing the reader of something that was impossible. The date
     is still stated — it is a fact and it still governs — but it is reported
     as PREDATING the record rather than as a miss. `filedAt` is the contract's
     first audit entry, which is when it entered HaTi whatever its paper says. */
  const filed = dateOnly(c.createdAt || ((c.audit||[])[0]||{}).at) || null;
  const before = !!(filed && decideBy && String(decideBy) < String(filed));
  return { expiry, decideBy: decideBy||expiry, days, notice, auto, filed,
    /* PAST the decision date is still IN the window — that is when it matters
       most, and a card that vanished the day the deadline passed would take
       the bad news off the screen at exactly the wrong moment. */
    inWindow: days<=RENEWAL_WINDOW_DAYS, missed: days<0 && !before, predatesRecord: before,
    /* THE ANSWER RIDES THE READING, so every surface that already asks this
       function learns about a recorded decision for free and none of them has
       to keep its own copy of the rule. It is a pure read of the record. */
    decision: renewalDecisionOf(c), decided: renewalDecided(c), staleDecision: renewalDecisionStale(c),
    expiresDays: daysUntil(expiry) };
}
function renewalDecisionsDue(withinDays=30){
  const out=[];
  state.contracts.forEach(c=>{ if(c.status==='Declined'||c.status==='Signed'&&!c.metadata) {/*keep signed w/ renewal*/}
    const dd=renewalDecisionDate(c); if(dd){ const d=daysUntil(dd); if(d>=0&&d<=withinDays) out.push({cid:c.id, cname:c.name, decideBy:dd, days:d}); } });
  return out.sort((a,b)=>a.days-b.days);
}

/* ---- heuristic obligation finder (no key): payment/notice/reporting cues ---- */
function heuristicObligations(text, c){
  const t=String(text||'').replace(/\s+/g,' '); const out=[];   // read across the document's line wrapping
  const add=(desc,quote)=>{ if(out.length<8) out.push({desc, quote:quote?quote.slice(0,160):'', due:'', recurring:'none'}); };
  const sent = t.split(/(?<=[.;])\s+/);
  sent.forEach(s=>{
    if(/\bshall\s+(pay|remit|invoice)\b/i.test(s) && out.every(o=>!/pay/i.test(o.desc))) add('Payment obligation', s);
    else if(/\b(\d{1,3})\s+days'?\s+(?:written\s+)?notice\b/i.test(s)) add('Notice / termination obligation', s);
    else if(/\b(monthly|quarterly|annual|annually|weekly)\b[^.]*\b(report|statement|forecast|return)\b/i.test(s) || /\b(report|statement|forecast)\b[^.]*\b(monthly|quarterly|annually)\b/i.test(s)) add('Reporting obligation', s);
    else if(/\b(deliver|supply|provide)\b.*\bwithin\b/i.test(s) && out.every(o=>!/deliver/i.test(o.desc))) add('Delivery obligation', s);
    else if(/\b(insurance|indemnif\w*|indemnit\w*|maintain\s+cover)\b/i.test(s) && out.every(o=>!/insurance/i.test(o.desc))) add('Insurance / indemnity obligation', s);
  });
  return out;
}
/* THE FLOOR IS NAMED ONCE, and it is read by everything that has to ask the
   same question. A document shorter than this carries no obligations anybody
   could read out of it, so the reader refuses it, the read-stamp is withheld
   for it, and auto-triage asks it through this same name — three readers, one
   number, which is what stops them coming to disagree about "readable". */
const OBLIG_TEXT_MIN = 120;

/* `opts.quiet` SUPPRESSES THE TOAST AND CHANGES NOTHING ELSE — see
   runContractBrief for why it exists. Auto-triage runs this beside two others,
   and three red boxes for one upload is the fault this product has already been
   rung about. WHERE THERE IS NO ANSWER the reason is written onto `opts` for
   the caller to print where the reader is looking; WHERE THERE IS ONE — the
   heuristic below, which is a real reading — a quiet caller gets exactly what a
   loud one gets, because a caller that lost the fallback would be quieter AND
   worse. Every existing caller passes nothing and behaves exactly as it did. */
/* THE WORDS THE DUTIES ARE READ OFF — one reading for every door (the
   owner's go, 10 Oct 2026). A contract filed on a signed copy whose words
   DIFFER from the agreed ones keeps that copy's text (outsideFile), and the
   signed copy is the document of record: a copy saying sixty days must not be
   reminded on the agreed thirty. Everywhere else, as always: an upload's text,
   or the contract's own wording. */
function obligationsText(c){
  const sc = c && c.signedCopy;
  if(sc && typeof sc.text === 'string' && sc.text.trim()) return sc.text;
  return isUpload(c) ? (c.upload&&c.upload.extractedText)||'' : (window.contractPlainText?contractPlainText(c):'');
}
async function extractObligations(c,opts={}){
  const text = obligationsText(c);
  if(!text || text.length<OBLIG_TEXT_MIN){
    if(opts.quiet){ opts.error=i18t('ob_no_readable'); return []; }
    toast(i18t('ob_no_readable'),'err'); return []; }
  if(API_MODE() && state.aiConfigured){
    /* THE WHOLE CONTRACT GOES. It used to slice to 20,000 characters here AND
       again on the server, so obligations drafted at the BACK of an agreement
       — audit rights, insurance, post-termination duties — were never seen.
       Measured against CUAD, 41 of 50 real contracts are longer than that and
       the reader returned NOTHING at all on every truncated one. The ceiling
       is aiDocChars on the server now: one number, set above any real
       contract, and it tells the reader when it bites. */
    /* who "us" and "them" are, so whose job it is can be said (O-31) */
    const ours = (typeof contractParty==='function' ? contractParty(c) : '') || (typeof FIRST_PARTY!=='undefined' ? FIRST_PARTY : '');
    try{ const r=await api('ai/obligations','POST',{ text, ours, theirs: c.counterparty||'' }, { quiet:!!opts.quiet });
      if(r&&r.notice) opts.notice=r.notice;
      return r.obligations||[]; }
    /* THE TOAST IS WHAT IS SUPPRESSED, never the fallback: the loud path
       falls through to the heuristic below and so does this one, or a quiet
       caller would be handed "unavailable" where a person gets a real list. */
    catch(e){ if(opts.strict) throw e; if(!opts.quiet) toast(i18t('ob_scan_unavailable'),'warn'); }
  }
  /* A READ-AGAIN NEVER SWAPS JAMBO'S READING FOR THE BASIC SCAN (dutiesReadAgain): it says why instead */
  if(opts.strict) throw new Error(i18t('dtp_again_nokey'));
  return heuristicObligations(text, c);
}

/* EVERY SURFACE THAT COUNTS OBLIGATIONS, when the obligations change.

   The sidebar badge on Calendar is "due in the next sixty days", and it is
   recomputed at the end of setView() — a SCREEN SWITCH. All three things that
   move that number (adding one, completing one, removing one) happen inside the
   workspace, which is not a screen switch. So the badge went on reading 1 over
   a portfolio with nothing due, and corrected itself silently the next time the
   reader navigated anywhere. The Calendar itself, if it is the open screen, has
   the same problem for the same reason. */
function obligationSurfacesChanged(){
  /* ONE LOOK-UP, NOT TWO (21 Sep 2026, the performance audit's third item).
     This function asked getContract(state.activeId) twice, and getContract
     searches the whole book — so ticking one obligation off walked 3,000
     contracts twice before any surface was even asked whether it was on
     screen. Every painter below already returns on a missing element, so
     what was left to fix is the work done BEFORE them. */
  if(window.updateSidebarCounts) updateSidebarCounts();
  const here = (window.state && window.getContract) ? getContract(state.activeId) : null;
  if(window.state && window.calOnScreen && calOnScreen() && window.renderCalendar) renderCalendar();
  /* AND THE DASHBOARD, now that it counts them too. Same reasoning as the
     calendar above: its numbers are computed during a render, and ticking an
     obligation off is not a screen switch. */
  if(window.state && state.view==='dashboard' && window.renderDashboard) renderDashboard();
  /* AND THE OBLIGATIONS PAGE ITSELF (26 Sep 2026). Its panel carries Mark
     done, so completing an obligation now happens ON this page, and a page
     that went on showing the row as outstanding would be a surface that stayed
     stale — the one thing this funnel exists to stop. Through obwRepaint, so
     the reader keeps their place in the list. */
  if(window.state && state.view==='obligations' && window.obwRepaint) obwRepaint();
  /* AND COPILOT'S WORK (27 Sep 2026). Its Late promises agent lists the chases
     and its New paper panel lists the obligations auto-triage found, so a chase
     sent or an obligation added anywhere has to reach it — through agRepaint,
     which keeps the reader's place and does nothing off that page. */
  if(window.state && state.view==='agents' && window.agRepaint) agRepaint();
  /* AND THE THREAD on the Document tab (since 5 Oct 2026; the Checks card
     before it), whose open row ticks a duty the tab holds. Same reasoning
     again, and the reason this function exists: one count, many surfaces,
     refreshed from ONE place rather than from each of the four callers that
     can change an obligation. docThreadPaint returns at once where there is
     no thread, so this is a no-op everywhere else. */
  if(window.docThreadPaint && here) docThreadPaint(here);
  /* AND THE PANEL'S OBLIGATIONS TAB BESIDE HOME'S PAPER (15 Oct 2026): the
     Board's Obligations view went, so every obligation door lands on that tab,
     and a duty ticked off (or the next one opened) is drawn there at once */
  if(window.state && state.view==='dashboard' && window.pdTab && pdTab()==='oblig' && window.renderIntelDock) renderIntelDock();
  /* AND THE ROOM'S OWN TAB, which carries the outstanding count and the amber
     that says something is overdue (J-2.1). A new surface joins this funnel or
     it goes stale the first time somebody ticks something off somewhere else —
     which is the whole reason this function exists. Both are no-ops off the
     contract room. */
  if(here){
    {
      const c = here;
      if(window.wsPaintTabCounts) wsPaintTabCounts(c);
      if(window.roomPaintObligations) roomPaintObligations(c);
      /* AND THE OVERVIEW'S `Documents they must hold` (S8, 16 Sep 2026), which
         is a fifth surface counting the same list: a required document is an
         ordinary obligation, so supplying one, chasing it or ticking it off
         anywhere else has to reach that table. `renderKeyTermsSide` is not on
         contract.js's export list — it is called bare inside that module — so
         it is asked for by name here and is a no-op off the Overview. */
      if(window.paintOverviewDocs) paintOverviewDocs(c);
    }
  }
}

/* ---- ONE VERB, PRESSED FROM THREE SCREENS ----

   Completing an obligation used to exist only as an inline handler inside the
   workspace panel, which is why it could only ever be done there. It is a verb
   now: the calendar and the dashboard call the same function, so there is one
   place that decides what completing means, one audit line, and one refresh of
   every surface that counts them. A second copy of this logic on the calendar
   is exactly how two screens come to disagree.

   Addressed BY ID rather than by position. The workspace lists a contract's
   obligations in their stored order, but the calendar sorts by date and the
   dashboard filters to what is due — so an index means three different things
   on three screens, and the wrong one would be ticked off. */
function findObligation(cid, obId){
  const c=window.getContract?getContract(cid):null;
  if(!c) return null;
  const list=c.obligations||[];
  const i=list.findIndex(o=>o&&String(o.id)===String(obId));
  return i<0 ? null : { c, o:list[i], i };
}
/* Is an instance of this series already open on that day? Read off the record
   rather than remembered, so it is true however the duplicate came to be —
   a reopen, a second device, an older import. The series is matched by its own
   id where both carry one, and by what a series IS otherwise: the same duty,
   on the same contract, at the same date. */
function obligationSeriesOpenAt(c, want){
  const list=(c&&c.obligations)||[];
  const sid=want&&want.seriesId, due=String((want&&want.due)||'');
  const desc=String((want&&want.desc)||'').replace(/\s+/g,' ').trim().toLowerCase();
  return list.some(x=>{
    if(!x||x.status==='done') return false;
    if(String(x.due||'')!==due) return false;
    if(sid&&x.seriesId) return String(x.seriesId)===String(sid);
    return String(x.desc||'').replace(/\s+/g,' ').trim().toLowerCase()===desc;
  });
}
function toggleObligation(c, i, opts={}){
  if(!canEdit()){ toast(i18t('ob_viewers_no_change'),'err'); return null; }
  const o=(c&&c.obligations||[])[i]; if(!o) return null;
  o.status = o.status==='done' ? 'open' : 'done';
  /* ---- COMPLETION CARRIES A DATE AND A PERSON (J-2.2) ----
     Written HERE and nowhere else, so every surface — the tab, the Checks
     panel, the Calendar, the dashboard — records the same three facts in the
     same way. A caller that supplies no date gets today, which is true: it is
     the day it was ticked. The dialog exists to move that date BACK.

     AND A REPEATING DUTY OPENS ITS NEXT INSTANCE. `recurring` was stored,
     printed on the row and read by nothing at all, so ticking a quarterly
     report off ended it for ever. EXACTLY ONE, with its own id — the reminder
     sweep's dedupe key is `${c.id}:ob:${o.id||due}:…`, so an instance minted
     without a fresh id inherits the previous one's rows and its reminders
     never fire, silently. Built by the one builder the dialog also names, so
     what was promised before the press is what is filed. */
  let next=null;
  if(o.status==='done'){
    obligationMarkDone(o, opts);
    next=obligationNextInstance(o);
    /* ---- EXACTLY ONE, AND THAT HAS TO SURVIVE A REOPEN ----
       "Exactly one" was written as one push per completion, which is only the
       same thing while nobody presses Reopen. Done → Reopen → Done pushed a
       SECOND instance with the same description, the same date and the same
       series — and because the reminder sweep dedupes on the obligation's own
       id, the two duplicates take two dedupe rows and the assignee is nudged
       twice at seven days, twice on the day and twice the day after. The
       question is asked of the LIST rather than of the press: an open instance
       of this series already standing at that date IS the next instance, so
       there is nothing to open. */
    if(next && obligationSeriesOpenAt(c, next)) next=null;
    if(next){
      /* The duty this instance belongs to, stamped on the one it came from
         too, so a series can be read from either end. */
      if(!o.seriesId) o.seriesId=obligationSeriesId(o);
      c.obligations.push(next);
    }
  } else {
    /* Reopening un-completes it. A record still carrying a completion date
       under a status of 'open' is a contradiction the on-time figure counts. */
    obligationClearDone(o);
  }
  logAudit(c,'Obligation',`${o.status==='done'?'Completed':'Reopened'}: ${o.desc}`
    +` — ${obligationIsTheirs(o)?`${c.counterparty||'the counterparty'}'s to deliver`:'ours'}`
    +(o.status==='done'&&o.completedAt?` on ${o.completedAt}`:'')
    +(opts.from?` (from the ${opts.from})`:''));
  if(next) logAudit(c,'Obligation',`Next in series opened: ${next.desc} (due ${next.due})`);
  persist(c);
  if(next && window.toast) toast(i18tn('ob_next_opened',1,{date:next.due}),'ok');
  if(window.renderObligationsSection) renderObligationsSection(c);
  obligationSurfacesChanged();
  return o;
}
/* The calendar's and the dashboard's way in. Returns the obligation so a caller
   can report what happened; null when the record has moved on underneath. */
function toggleObligationById(cid, obId, opts={}){
  const hit=findObligation(cid, obId);
  if(!hit){ toast(i18t('ob_gone_err'),'err'); return null; }
  return toggleObligation(hit.c, hit.i, opts);
}

/* ---- workspace obligations section ---- */
function renderObligationsSection(c){
  const host=document.getElementById('obligations-section'); if(!host) return;
  const obs=c.obligations||[];
  /* AN EXECUTED CONTRACT IS WHERE OBLIGATIONS START, not where they stop.

     This read `canEdit() && c.status !== 'Signed'`, so the moment a deal was
     signed every control in this panel disappeared — no ticking one off, no
     adding the one the scan missed, no correcting a due date. On exactly the
     contracts whose obligations are live. The whole point of tracking a
     quarterly report is that the quarter comes round after signature.

     The 'Signed' guard belongs to the DOCUMENT: sealed wording does not change,
     and nothing here touches the wording. An obligation is a note about what
     the parties have to do, kept alongside it. It stays editable for as long as
     the contract is running. */
  const editable=canEdit();
  /* AND THIS BAND STOPS TOO (16 Sep 2026). It is the fourth surface that says
     "a renewal decision is owed" and it would have gone on saying it after the
     card was answered. renewalDecided is the ONE predicate — never a second
     copy of the rule here. */
  const dd=(typeof renewalDecided==='function'&&renewalDecided(c))?null:renewalDecisionDate(c);
  if(!obs.length && !editable && !dd){ host.innerHTML=''; return; }   // nothing to show; empty:hidden collapses it
  const chip=st=>st==='overdue'?'bg-rose-50 text-rose-600 border-rose-200':st==='done'?'bg-brand-50 text-brand-600 border-brand-200':'bg-gold-500/10 text-gold-600 border-gold-500/25';
  host.innerHTML=`
    <div class="px-5 py-4">
      <div class="flex items-center gap-2 mb-3">
        <span class="text-brand-500">${icon('calendar')}</span>
        <h3 class="text-sm font-display font-600 text-ink">${i18t('ob_obligations')}</h3>
        <span class="ml-auto text-[10px] font-mono text-ink/60">${obs.length}</span>
      </div>
      ${dd?`<div class="mb-3 rounded-lg border ${daysUntil(dd)<0?'border-rose-200 bg-rose-50':'border-gold-500/25 bg-gold-500/8'} px-3 py-2 text-[11px]">
        ${''/* In the reader's language, the days in words (the owner's list, 27 Sep 2026). */}
        <span class="font-600 text-ink">${_obEsc(i18t('ob_rn_by',{date:obDay(dd)}))}</span> <span class="text-ink/60">· ${_obEsc(daysUntil(dd)<0?i18t('ob_rn_passed'):i18tn('ob_rn_days',daysUntil(dd),{n:daysUntil(dd)}))}${renewalNoticeOf(c)?' '+_obEsc(i18t('ob_rn_notice',{expiry:obDay((window.effectiveExpiry&&effectiveExpiry(c))||(c.metadata&&c.metadata.expiryDate)||c.expiry),n:renewalNoticeOf(c)})):''}</span></div>`:''}
      ${''/* ---- THE LIST IS BOUNDED, AND THE ROWS ARE LEGIBLE ----
             Both reported together (Young, 10 Aug 2026): "make the obligations
             card be a set size which obligations are scrollable within", and
             "make them readable as they are currently very faint".

             BOUNDED BY THE LIST, NOT BY THE CARD. The cap sits on the rows so
             the head, the renewal note and the two buttons stay put while the
             obligations scroll under them — a card-level max-height would put
             Add obligation below a scroll nobody knew was there. It is a
             max-height rather than a fixed one: three obligations should not
             leave a third of a card empty to prove a rule about six.

             FAINT WAS A STACK OF SMALL DECISIONS, not one. The meta line ran
             at 10px on ink/55, the quote at 10px on ink/50 and italic, and both
             sat on white — each defensible alone, and together the two lines
             carrying WHOSE it is, WHO owns it and WHAT THE CONTRACT SAYS were
             the least readable things in the panel. The quote especially: it is
             the evidence for the obligation existing at all. Sized and inked
             through .ob-* below, in tokens, so dark mode is not a second guess. */}
      ${obs.length?`<div class="ob-list scroll-thin space-y-1.5 mb-2">${obs.map((o,i)=>{ const st=obState(o); return `
        <div class="rounded-lg border border-line bg-white px-3 py-2">
          <div class="flex items-center gap-2 text-[12px]">
            <span class="inline-block rounded-full border ${chip(st)} px-1.5 py-0.5 text-[9px] font-mono ">${st}</span>
            <span class="text-ink font-600 truncate">${(o.desc||'').replace(/</g,'&lt;')}</span>
            <span class="ob-due ml-auto shrink-0 font-mono">${o.due||'no date'}</span>
          </div>
          <div class="ob-meta mt-1 flex items-center gap-2">
            ${o.recurring&&o.recurring!=='none'?`<span>${_obEsc(obRecurLabel(o.recurring))}</span>·`:''}
            ${''/* Ours or theirs, said on the row rather than inferred from a
                   name. "Wanjiku Kamau" reads as a job; "Kalimo Sugar" beside
                   it would read as one too unless the row says which it is. */}
            <span class="inline-block rounded border px-1 py-px text-[9px] font-mono ${obligationIsTheirs(o)?'border-gold-500/30 bg-gold-500/10 text-gold-700':'border-brand-200 bg-brand-50 text-brand-600'}">${obligationIsTheirs(o)?'theirs':'ours'}</span>
            <span>${String(obligationOwner(o,c)).replace(/</g,'&lt;')}</span>
            ${editable?`<span class="ob-acts ml-auto flex gap-2">
              <button data-ob-toggle="${i}">${o.status==='done'?'reopen':'done'}</button>
              <button data-ob-edit="${i}">edit</button>
              <button data-ob-del="${i}" class="is-del">remove</button></span>`:''}
          </div>
          ${o.quote?`<div class="ob-quote mt-1">“${o.quote.replace(/</g,'&lt;')}”</div>`:''}
        </div>`; }).join('')}</div>`
      :`<p class="text-[11px] text-ink/60 mb-2">${i18t('ob_none_tracked')}</p>`}
      ${''/* ---- A BUTTON THAT CANNOT BE SEEN IS NOT A BUTTON ----
             Reported (Young, 10 Aug 2026): "the buttons are almost
             transparent". They were outlines only — border-brand-200 is a pale
             mint and border-gold-500/30 is amber at three-tenths — with no fill
             behind them, on a white card. At rest they read as two labels
             floating in the empty state's whitespace.

             THE FILL IS THE FIX, not a heavier border. Each takes the tint of
             its own family (accent for the manual add, amber for the Copilot
             sweep, which is the colour every AI act on this page wears), so the
             pair stays quiet against the primary actions elsewhere on the
             screen while being unmistakably pressable. Hover deepens the same
             tint rather than introducing a new one. */}
      ${editable?`<div class="flex flex-wrap gap-2">
        <button id="ob-add" class="ob-btn ob-btn-add">${icon('plus','w-3 h-3')} Add obligation</button>
        <button id="ob-find" class="ob-btn ob-btn-find">${icon('sparkle','w-3 h-3')} Find obligations</button>
      </div>`:''}
    </div>`;
  /* THE SAME DOOR AS THE TAB'S. This panel and the Obligations tab are the two
     per-contract surfaces, and one asking for a completion date while the
     other did not is precisely the drift this file's first rule warns about. */
  host.querySelectorAll('[data-ob-toggle]').forEach(b=>b.addEventListener('click',()=>{
    const i=Number(b.getAttribute('data-ob-toggle'));
    const o=(c.obligations||[])[i];
    if(o&&o.status!=='done'&&window.openObligationDone) openObligationDone(c,i);
    else toggleObligation(c, i);
  }));
  host.querySelectorAll('[data-ob-edit]').forEach(b=>b.addEventListener('click',()=>{
    const i=Number(b.getAttribute('data-ob-edit'));
    openObligationForm(c, { ...obs[i], _i:i }); }));
  /* ONE ACT, AND IT ASKS FIRST (26 Sep 2026, the overnight clean-up). This
     row removed the obligation on the press, while the Obligations tab's
     Remove asks "Remove this obligation?" first — two doors onto one act
     disagreeing about whether a press can lose a promise. Both are
     obligationRemove now, which asks, writes the trail line and repaints. */
  host.querySelectorAll('[data-ob-del]').forEach(b=>b.addEventListener('click',()=>{
    Promise.resolve(obligationRemove(c, Number(b.getAttribute('data-ob-del')))).catch(err => globalThis.hatiQuiet?.('obligations:renderObligationsSection', err)); }));
  document.getElementById('ob-add')?.addEventListener('click',()=>openObligationForm(c));
  document.getElementById('ob-find')?.addEventListener('click',()=>runFindObligations(c));
}
function openObligationForm(c, seed, opts){
  seed=seed||{desc:'',due:'',recurring:'none',assignee:'',quote:'',amount:''};
  /* THE DESK'S "Edit before adding" (O-33) passes its own two words and its
     way back; every other caller passes nothing and gets the form it knew */
  opts=opts||{};
  /* NOBODY NAMES A VIEWER TO DO THE WORK (owner, 20 Nov 2026): a Viewer may do no duty, so the list offers members who
     edit; the server refuses one typed in all the same (srvViewerNamedRefusal) */
  const members=(getUsers()||[]).filter(u=>u&&u.role!=='viewer').map(u=>u.name);
  /* ---- THE ONE EDIT POP-UP, IN TWO SHORT STEPS (owner, 19 Nov 2026: "Build 1", as drawn) ----
     1 The duty: whose, what, due, repeats, what it comes after, who on our side. 2 Money and proof: the amount and
     whether it is a document they must hold. Every field, id and rule below is the one this dialog always had; only
     the look moved onto the one sheet (lgp: lines with the label beside the words, no boxes), and both steps stay in
     the form — the second hidden — so Save reads every field wherever the reader stands. */
  const E=_obEsc, line=(k,ctl,o)=>`<label class="lgp-row${o&&o.tall?' is-tall':''}"${o&&o.id?` id="${o.id}"`:''}${o&&o.hide?' hidden':''}><span class="lgp-k">${k}</span><span class="lgp-v">${ctl}</span></label>`;
  const who=(c.counterparty||'').replace(/</g,'&lt;');
  /* ---- OVER THE DUTIES PAGE, ONE DUTY AT A TIME (owner, 23 Nov 2026: "it should be mandatory to go through adding or
     skipping the pop up as you add a duty therefore no mass additions"; the drawing "Duties, end to end") ----
     opts.over: the same form, its every field and rule, drawn on ONE screen in its own layer OVER the Duties page (the
     page stays behind it: openModal would replace it, which is why "Edit before adding…" used to land on the paper).
     Whose duty starts unchosen (Us · Theirs · Both) and Add duty waits for it; Skip (opts.onSkip) and Cancel. Both is
     kept as ours, as it always was (obd_both_line). */
  const over=!!opts.over;
  const ofHead=over
    ? `<div class="dts-prog" aria-hidden="true"><b style="width:${Math.round(100*Math.max(0,Math.min(1,Number(opts.frac)||0)))}%"></b></div>
      <div class="lgp-hd"><div class="lgp-ht"><h3 class="lgp-h">${E(opts.title||i18t('dts_title'))}</h3>
      <p class="lgp-sub dts-meta"><span>${E(opts.meta||((window.contractRef?contractRef(c):c.id)+' · '+(c.name||'')))}</span>${opts.count?`<span>${E(opts.count)}</span>`:''}</p></div>`
    : `<div class="lgp-hd"><div class="lgp-ht"><h3 class="lgp-h">${E(seed._i!=null?(seed.desc||i18t('ob_edit_cap')):i18t('ob_add_go'))}</h3>
      <p class="lgp-sub lgp-steps" id="of-steps"><b>${E(i18t('of_step_duty'))}</b> · ${E(i18t('of_step_money'))}</p>
      <p class="lgp-sub">${E((window.contractRef?contractRef(c):c.id)+' · '+(c.name||''))}</p></div>`;
  const ofHtml=`<form class="lgp" id="of-form" novalidate>
    ${ofHead}
      <button type="button" class="lgp-x" id="of-x" tabindex="-1" aria-label="${E(i18t('lgp_close'))}">${typeof icon==='function'?icon('x','w-4 h-4'):''}</button></div>
    <div class="lgp-bd">
    <div id="of-step-1">
      ${''/* WHOSE JOB, ASKED BEFORE WHO ON OUR SIDE: the field that decides it comes first, and the one it governs is
              hidden when it does not apply. */}
      ${over&&seed.quote?`<blockquote class="dts-q">\u201c${E(seed.quote)}\u201d</blockquote>`:''}
      <div class="lgp-row"><span class="lgp-k">${over?E(i18t('dts_whose')):i18t('ob_whose')}</span><span class="lgp-v"><span id="of-party" class="lgp-chips">
          ${over?['ours','theirs','both'].map(k=>{ const on=seed.party===k;
            return `<button type="button" class="lgp-chip${on?' is-on':''}" data-of-party="${k}" aria-pressed="${on?'true':'false'}">${E(obWhoseBtn(k==='ours'?'us':k==='theirs'?'them':'both'))}</button>`; }).join(''):OBLIG_PARTY.map(([k,l])=>{ const on=(seed.party==='theirs'?'theirs':'ours')===k;
            return `<button type="button" class="lgp-chip${on?' is-on':''}" data-of-party="${k}" aria-pressed="${on?'true':'false'}">${k==='theirs'?((c.counterparty||'').replace(/</g,'&lt;')||l):l}</button>`; }).join('')}
        </span>${over&&opts.read?`<span class="dts-jb"><i class="dts-spark" aria-hidden="true"></i><span>${E(opts.readSay||'')}</span><button type="button" class="dts-use" data-of-use="${E(opts.read)}">${E(i18t('dts_use',{ w:obWhoseBtn(opts.read==='ours'?'us':opts.read==='theirs'?'them':'both') }))}</button></span>`:''}</span></div>
      ${''/* THE DESCRIPTION WRAPS (Young, 10 Aug 2026): an obligation read out of a clause is a sentence, so it is a
              text area. Ampersand FIRST, then the angle bracket. */}
      ${line(i18t('ob_what_done'),`<textarea id="of-desc" rows="3" class="lgp-in is-area of-desc${(seed.desc||'').trim()?'':' need-empty'}" data-need="1" placeholder="${E(i18t('hint_duty_desc'))}">${(seed.desc||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}</textarea>`,{ tall:true })}
      ${line(i18t('ob_due_date'),`<input id="of-due" type="date" class="lgp-in" data-ph="${E(i18t('hint_duty_due'))}" value="${seed.due||''}"/>`)}
      ${over&&opts.dueFrom?`<p class="dts-from" id="of-due-from">${E(opts.dueFrom)}</p>`:''}
      ${line(i18t('ob_recurring'),`<select id="of-recur" class="lgp-in">${OBLIG_RECUR.map(([k])=>`<option value="${k}" ${seed.recurring===k?'selected':''}>${E(obRecurLabel(k))}</option>`).join('')}</select>`)}
      ${''/* COMES AFTER: THE ONE DOOR ONTO THE ORDER (L-5). It offers its siblings and never itself; drawn only where
              there is a sibling to point at. */}
      ${(() => {
        const sibs = ((c && c.obligations) || []).filter(o => o && o.id && (seed._i == null || o !== (c.obligations || [])[seed._i]));
        if(!sibs.length) return '';
        return `<label class="lgp-row"><span class="lgp-k">${i18t('ob_after')}</span><span class="lgp-v"><select id="of-after" class="lgp-in">
            <option value="">${E(i18t('ob_after_none'))}</option>
            ${sibs.map(o => `<option value="${E(o.id)}"${String(seed.after || '') === String(o.id) ? ' selected' : ''}>${E(o.desc || o.id)}</option>`).join('')}
          </select></span></label><p class="lgp-small">${E(i18t('ob_after_hint'))}</p>`;
      })()}
      ${line(i18t('ob_assign_to'),`<input id="of-assignee" class="lgp-in" list="of-members" autocomplete="off" value="${(seed.assignee||'').replace(/"/g,'&quot;')}" placeholder="${E(i18t('of_assign_ph'))}"/><datalist id="of-members">${members.map(m=>`<option value="${E(m)}">`).join('')}</datalist>`,{ id:'of-assignee-wrap', hide:seed.party==='theirs' })}
      ${over&&opts.watchFrom?`<p class="dts-from" id="of-watch-from"${seed.party==='theirs'?' hidden':''}>${E(opts.watchFrom)}</p>`:''}
    </div>
    <div id="of-step-2" hidden>
      ${''/* THE AMOUNT (J-5.2): the CONTRACT'S currency beside it; drawn on both sides of the toggle (money they owe us
              matters as much as money we owe them); not drawn at all for a reader without the money permission. */}
      ${obligationMoneyVisible() ? line(i18t('ob_amount'),`<span class="of-amt"><i>${E(typeof window.contractCurrency==='function'?contractCurrency(c):'')}</i><input id="of-amount" class="lgp-in" type="number" min="0" step="any" inputmode="decimal" value="${seed.amount!=null&&seed.amount!==''?String(seed.amount).replace(/"/g,'&quot;'):''}" placeholder="${E(i18t('ob_amount_ph'))}"/></span>`) : ''}
      ${''/* IS THIS A DOCUMENT THEY MUST HOLD? (S8): ONE DOOR, this one; its two lines only once the tick is on. */}
      <label class="lgp-tick"><input id="of-isdoc" type="checkbox" ${obligationIsDoc(seed)?'checked':''}/><span class="lgp-tl">${E(i18t('ob_is_doc'))}</span></label>
      ${over&&opts.proofFrom?`<p class="dts-from" id="of-proof-from"${obligationIsDoc(seed)?'':' hidden'}>${E(opts.proofFrom)}</p>`:''}
      <div id="of-doc-wrap" class="${obligationIsDoc(seed)?'':'hidden'}">
        ${line(i18t('ob_doc_file'),`<input id="of-doc-file" type="text" class="lgp-in" value="${((seed.doc&&seed.doc.file)||'').replace(/"/g,'&quot;')}" placeholder="${E(i18t('ob_doc_file_ph'))}"/>`)}
        ${line(i18t('ob_doc_until'),`<input id="of-doc-until" type="date" class="lgp-in" value="${(seed.doc&&seed.doc.until)||''}"/>`)}
      </div>
    </div>
    <p id="of-theirs-note" class="lgp-small ${seed.party==='theirs'?'':'hidden'}">${E(i18t('of_theirs_note',{ who:c.counterparty||i18t('of_the_other_side') }))}</p>
    </div>
    ${over&&opts.past?`<p class="dts-past"><i class="dts-spark" aria-hidden="true"></i><span>${E(opts.past)}</span></p>`:''}
    ${over?`<p class="dts-need" id="of-need"${seed.party?' hidden':''}>${E(i18t('dts_need_whose'))}</p>`:''}
    <div class="lgp-ft">${over?`<button type="button" id="of-save" class="ui-btn ui-btn-primary lgp-go"${seed.party?'':' disabled'}>${E(opts.saveLabel||i18t('dts_add'))}</button>${typeof opts.onSkip==='function'?`<button type="button" id="of-skip" class="ui-btn">${E(i18t('obd_skip'))}</button>`:''}<span class="lgp-sp"></span>`
      :`<button type="button" class="ui-btn lgp-back" id="of-back" hidden>‹ ${E(i18t('lgp_back'))}</button><span class="lgp-sp"></span>
      <button type="button" id="of-next" class="ui-btn ui-btn-primary lgp-go">${E(i18t('of_next'))}</button>
      <button type="button" id="of-save" class="ui-btn ui-btn-primary lgp-go" hidden>${E(opts.saveLabel||i18t(seed._i!=null?'act_save':'ob_add_go'))}</button>`}
      <button type="button" data-dlg-cancel id="of-cancel" class="ui-btn">${E(opts.cancelLabel||i18t('act_cancel'))}</button>
    </div></form>`;
  /* the layer over the page: its own scrim and card, said to be the top layer (data-top-overlay), so Escape and a press
     outside answer it, never the page under it */
  let ofLayer=null;
  if(over){
    document.querySelectorAll('.dts-ov').forEach(x=>x.remove());
    ofLayer=document.createElement('div'); ofLayer.className='dts-ov'; ofLayer.setAttribute('data-top-overlay','');
    ofLayer.innerHTML=`<div class="dts-scrim" data-dts-out></div><div class="dts-card" role="dialog" aria-modal="true" aria-label="${E(opts.title||i18t('dts_title'))}">${ofHtml}</div>`;
    document.body.appendChild(ofLayer);
    if(typeof window.lgpWaveSweep==='function') window.lgpWaveSweep(ofLayer);
  } else openModal(ofHtml, { maxWidth: window.LGP_W || '480px', ownFrame: true, label: i18t(seed._i!=null?'ob_edit_cap':'ob_add_go') });
  const ofEsc=e=>{ if(e.key==='Escape' && ofLayer && document.body.contains(ofLayer) && !document.querySelector('.dp-pop')){ e.preventDefault(); document.getElementById('of-cancel')?.click(); } };
  const done=()=>{ if(ofLayer){ document.removeEventListener('keydown',ofEsc,true); ofLayer.remove(); ofLayer=null; } else closeModal(); };
  /* the sheet over the page is ONE screen: money and proof shown with the duty, no Next ›/‹ Back */
  if(over) document.getElementById('of-step-2')?.removeAttribute('hidden');
  if(ofLayer){ document.addEventListener('keydown',ofEsc,true);
    ofLayer.querySelector('[data-dts-out]')?.addEventListener('click',()=>document.getElementById('of-cancel')?.click());
    document.getElementById('of-skip')?.addEventListener('click',()=>{ done(); opts.onSkip(); }); }
  /* the two steps: Next checks the one field the first step must have, then shows Money and proof; Back returns */
  const ofStep=n=>{ const one=n===1;
    document.getElementById('of-step-1')?.toggleAttribute('hidden', !one); document.getElementById('of-step-2')?.toggleAttribute('hidden', one);
    document.getElementById('of-back')?.toggleAttribute('hidden', one); document.getElementById('of-next')?.toggleAttribute('hidden', !one);
    document.getElementById('of-save')?.toggleAttribute('hidden', one);
    const st=document.getElementById('of-steps'); if(st) st.innerHTML=one?`<b>${E(i18t('of_step_duty'))}</b> · ${E(i18t('of_step_money'))}`:`${E(i18t('of_step_duty'))} · <b>${E(i18t('of_step_money'))}</b>`; };
  document.getElementById('of-next')?.addEventListener('click',()=>{
    if(!(document.getElementById('of-desc')?.value||'').trim()){ toast(i18t('of_need_desc'),'err'); return; } ofStep(2); });
  document.getElementById('of-back')?.addEventListener('click',()=>ofStep(1));
  document.getElementById('of-x')?.addEventListener('click',()=>document.getElementById('of-cancel')?.click());
  document.getElementById('of-form')?.addEventListener('submit',e=>{ e.preventDefault();
    if(!document.getElementById('of-step-2')?.hasAttribute('hidden')) document.getElementById('of-save')?.click(); else document.getElementById('of-next')?.click(); });
  setTimeout(()=>{ const f=document.getElementById('of-desc'); if(f){ try{ (typeof fieldFocus==='function')?fieldFocus(f,{ focusVisible:false }):f.focus({ preventScroll:true }); }catch(_){ globalThis.hatiQuiet?.('obligations:openObligationForm', _);} } },0);
  let party=over?(['ours','theirs','both'].includes(seed.party)?seed.party:''):((seed.party==='theirs')?'theirs':'ours');
  /* THE WHY UNDER A SUGGESTION STAYS TRUE: the line under "Watched by" goes when the name is changed or the duty is
     theirs; the line under the proof tick goes when the tick is taken off */
  const watchSync=()=>{ const w=document.getElementById('of-watch-from'); if(!w) return;
    const v=(document.getElementById('of-assignee')?.value||'').trim();
    w.toggleAttribute('hidden', party==='theirs' || v!==String(seed.assignee||'').trim()); };
  document.getElementById('of-assignee')?.addEventListener('input', watchSync);
  const paintParty=()=>{
    document.querySelectorAll('[data-of-party]').forEach(b=>{
      const on=b.getAttribute('data-of-party')===party;
      b.setAttribute('aria-pressed', on?'true':'false'); b.classList.toggle('is-on', on);
    });
    document.getElementById('of-assignee-wrap')?.classList.toggle('hidden', party==='theirs');
    watchSync();
    document.getElementById('of-theirs-note')?.classList.toggle('hidden', party!=='theirs');
    if(over){ const sv=document.getElementById('of-save'); if(sv) sv.disabled=!party; document.getElementById('of-need')?.toggleAttribute('hidden', !!party); }
  };
  document.querySelector('[data-of-use]')?.addEventListener('click',e=>{ const k=e.currentTarget.getAttribute('data-of-use');
    document.querySelector(`[data-of-party="${k}"]`)?.click(); });
  document.querySelectorAll('[data-of-party]').forEach(b=>b.addEventListener('click',()=>{
    const k=b.getAttribute('data-of-party'); party=k==='theirs'?'theirs':(over&&k==='both')?'both':'ours'; paintParty(); }));
  document.getElementById('of-isdoc')?.addEventListener('change',e=>{
    document.getElementById('of-doc-wrap')?.classList.toggle('hidden', !e.target.checked);
    document.getElementById('of-proof-from')?.toggleAttribute('hidden', !e.target.checked); });
  document.getElementById('of-cancel').addEventListener('click',()=>{ if(over){ done(); if(typeof opts.onCancel==='function') opts.onCancel(); return; } if(typeof opts.onCancel==='function') opts.onCancel(); else closeModal(); });
  document.getElementById('of-save').addEventListener('click',()=>{
    if(over && !party){ toast(i18t('dts_need_whose'),'warn'); return; }
    /* Both sides owe it: kept as ours, as it always was (obd_both_line) */
    const side=party==='both'?'ours':party;
    /* ---- AN EDIT KEEPS WHAT THE FORM DOES NOT OWN (26 Sep 2026, the
       overnight clean-up) ----
       This built a FRESH object and put it in the old one's place, so editing
       the wording of an obligation somebody had already chased and completed
       erased when it was done, by whom and why, when it was chased and by whom,
       its series and where it came from (measured: "Completed date unknown").
       The fields this form draws are written below as before; every other key
       on the record rides through. */
    const OWNS=new Set(['_i','id','desc','due','recurring','party','assignee','status','quote','after','amount','doc']);
    const kept={};
    if(seed._i!=null) Object.keys(seed).forEach(k=>{ if(!OWNS.has(k)) kept[k]=seed[k]; });
    const o={ ...kept, id:seed.id||('ob_'+Math.abs((Date.parse(nowISO())+(c.obligations||[]).length)).toString(36)),
      desc:document.getElementById('of-desc').value.trim(), due:document.getElementById('of-due').value,
      recurring:document.getElementById('of-recur').value,
      party: side,
      /* An obligation that is theirs carries no assignee of ours. Leaving a
         stale colleague's name on it would put their job in our queue. */
      assignee: party==='theirs' ? '' : document.getElementById('of-assignee').value.trim(),
      status:seed.status||'open', quote:seed.quote||'' };
    /* a Viewer typed in by name or address is refused here, with the same words the server says (srvViewerNamedRefusal) */
    if(o.assignee && o.assignee!==String(seed.assignee||'')){
      const q=o.assignee.toLowerCase();
      const v=(getUsers()||[]).find(u=>u&&u.role==='viewer'&&(String(u.name||'').toLowerCase()===q||String(u.email||'').toLowerCase()===q));
      if(v){ toast(i18t('ob_assign_viewer',{ who:v.name||v.email }),'err'); return; }
    }
    /* THE ORDER. Absent means no chain, which is what every obligation on file
       carries — so the key is only ever written when a step is actually chosen,
       and a record that never had one is byte-identical to what it was. */
    const afterSel = (document.getElementById('of-after')?.value || '').trim();
    if(afterSel) o.after = afterSel; else if(seed.after && !document.getElementById('of-after')) o.after = seed.after;
    /* NEVER A ZERO AND NEVER AN EMPTY KEY. An obligation saved without an
       amount carries no `amount` at all, which is what makes every record
       filed before this field existed read identically. A reader without the
       money permission draws no box, so the field is CARRIED FORWARD from the
       record rather than read off a control that is not there — otherwise
       opening an obligation would silently erase its figure. */
    if(!obligationMoneyVisible()){
      if(seed.amount!=null&&seed.amount!=='') o.amount=Number(seed.amount);
    } else {
      const raw=(document.getElementById('of-amount')?.value||'').trim();
      const n=Number(raw);
      if(raw!==''&&isFinite(n)&&n>0) o.amount=n;
    }
    /* ABSENT MEANS NOT A DOCUMENT, which is what every obligation on file
       carries — the key is written only where the tick is on, so a record that
       never had one is byte-identical to what it was. An empty `doc` is a real
       answer and is kept: "this is a document and nothing has arrived". */
    if(document.getElementById('of-isdoc')?.checked){
      const d={}; const f=(document.getElementById('of-doc-file')?.value||'').trim();
      const u=(document.getElementById('of-doc-until')?.value||'').trim();
      if(f) d.file=f; if(u) d.until=u;
      o.doc=d;
    }
    if(!o.desc){ toast('Enter a description','err'); return; }
    c.obligations=c.obligations||[];
    const editing=seed._i!=null;
    /* ---- NO DUPLICATE OBLIGATIONS, EVER (M-4) ----
       (owner-reported 31 Aug 2026: *"never allow for addition of duplicate
       obligations."*)

       THE SCAN ALREADY REFUSED ONE and this form did not — so the one door a
       person types into was the one door with no guard, and with J-5.2 in, a
       duplicated obligation is duplicated MONEY on every figure that sums them.

       IT ASKS obligationAlreadyOn, THE ONE READING, rather than growing a
       second: description matched with whitespace collapsed and case folded,
       exactly as the scan matches, so the two doors cannot come to disagree
       about what "the same obligation" means.

       NEVER AGAINST ITSELF. Editing an obligation and saving it without
       changing its wording is not a duplicate, so the row being edited is left
       out of the comparison — otherwise every second save of an existing
       obligation would be refused.

       REFUSED IN WORDS, never silently dropped: the reader typed it and is owed
       the reason and the name of what it clashes with. */
    const others = { obligations:(c.obligations||[]).filter((_,i)=>!(editing&&i===seed._i)) };
    if(obligationAlreadyOn(others,o)){ toast(i18t('ob_dupe',{ desc:o.desc }),'err'); return; }
    /* ---- A LOOP IS REFUSED IN WORDS (L-5) ----
       Two steps pointing at each other would leave both waiting for ever with
       nothing on screen able to say why. Checked against the list AS IT WOULD
       STAND after this save, which is the only version that can be wrong, and
       named rather than silently cleared: the reader chose that step and is
       owed the reason. Bounded by the list's own length, so a record already
       hand-edited into a loop cannot hang the check either. */
    if(o.after){
      const next = (c.obligations || []).slice();
      if(editing) next[seed._i] = o; else next.push(o);
      const seen = new Set([String(o.id)]);
      let cur = o, hops = next.length + 1;
      while(hops-- > 0){
        const pid = String(cur.after || ''); if(!pid) break;
        const p = next.find(x => x && String(x.id) === pid); if(!p) break;
        if(seen.has(String(p.id))){ toast(i18t('ob_after_loop',{ desc: p.desc || p.id }),'err'); return; }
        seen.add(String(p.id)); cur = p;
      }
    }
    if(editing) c.obligations[seed._i]=o; else c.obligations.push(o);
    /* THE ORDER IS WRITTEN INTO HISTORY (ruling 3). Setting it changes when
       reminders fire, which is closer to a rule than to a note — and unlike
       completing a step, it is not otherwise recorded anywhere. */
    const afterOb = o.after ? (c.obligations || []).find(x => x && String(x.id) === String(o.after)) : null;
    logAudit(c,'Obligation',`${editing?'Updated':'Added'}: ${o.desc}${o.due?` (due ${o.due})`:''}`
      +` — ${party==='theirs'?`${c.counterparty||'the counterparty'}'s to deliver`:`ours${o.assignee?`, assigned to ${o.assignee}`:''}`}`
      +(afterOb?` — comes after "${afterOb.desc||afterOb.id}"`:''));
    persist(c); done(); renderObligationsSection(c); obligationSurfacesChanged();
    if(typeof opts.onSaved==='function') opts.onSaved(o);
  });
}
/* ---- THE SCAN SAYS IT IS WORKING, AT EVERY DOOR (M-3) ----
   (owner-reported 31 Aug 2026, off a screenshot of the contract's Obligations
   tab: *"when you click on find obligations or scanning of obligations, it is
   not clear that something is working in the background so provide a symbol
   that a search is ongoing within the button."*)

   THE BUSY STATE EXISTED AND REACHED ONE DOOR OF TWO. runFindObligations wrote
   it onto `#ob-find` — the Checks card's door — and the contract's own
   Obligations tab draws `#obt-find`, which was never touched at all. The tab
   is the door in the screenshot, so on the screen the owner was looking at, a
   scan that takes twenty seconds said nothing whatsoever.

   ONE HELPER, EVERY DOOR, so a third one added later cannot be forgotten: it
   is a list rather than two lines, and OB_FIND_DOORS is where a new door joins.

   A SYMBOL, NOT ONLY A WORD, which is what was asked for — a spinning ring
   beside the word, defined in HaTi's own sheet and standing still under
   prefers-reduced-motion.

   THE LABEL IS REMEMBERED ON THE ELEMENT rather than rebuilt from a key: these
   two doors do not read the same word (one is a card row, one is a tab act),
   and a helper that put one word back on both would rename the other. */
const OB_FIND_DOORS = ['ob-find', 'obt-find'];
/* ---- ONE SCAN PER CONTRACT AT A TIME (26 Sep 2026, the overnight clean-up) ----
   The busy state lived only on the button, and the Obligations tab draws its
   button fresh on every arrival — so a reader who pressed Find obligations,
   looked at the Document tab and came back found it live again, and a second
   press paid for a second scan of the same contract (measured). The contract
   remembers that a scan is running; a door drawn meanwhile is drawn busy, and
   the funnel refuses a second start. */
const _obFinding = new Set();
const obFinding = c => !!c && _obFinding.has(String(c.id));
function obFindDoorHtml(c, inner){
  return obFinding(c)
    ? `<button type="button" id="obt-find" class="ui-btn" disabled aria-busy="true" data-ob-was="${_obEsc(inner)}"><span class="ob-spin" aria-hidden="true"></span>${_obEsc(i18t('ob_scanning'))}</button>`
    : `<button type="button" id="obt-find" class="ui-btn">${inner}</button>`;
}
function obFindBusy(on){
  OB_FIND_DOORS.forEach(id => {
    const b = document.getElementById(id); if(!b) return;
    if(on){
      if(b.dataset.obWas == null) b.dataset.obWas = b.innerHTML;
      b.disabled = true; b.setAttribute('aria-busy', 'true');
      b.innerHTML = `<span class="ob-spin" aria-hidden="true"></span>${_obEsc(i18t('ob_scanning'))}`;
    } else {
      b.disabled = false; b.removeAttribute('aria-busy');
      if(b.dataset.obWas != null){ b.innerHTML = b.dataset.obWas; delete b.dataset.obWas; }
    }
  });
}
async function runFindObligations(c, opts){
  /* ---- A READING ALREADY MADE IS OFFERED, NOT PAID FOR AGAIN (owner-reported
     9 Sep 2026) ----
     Auto-triage reads a received contract on arrival and PROPOSES what it finds
     — the owner's own ruling that nothing is filed on the reader's behalf — so
     the strip said "20 obligations found" while this row still said "Run →" and
     pressing it spent Copilot money a second time for a list already on the
     record.

     THE FUNNEL, NOT THE TWO DOORS. Both the Checks card and the Obligations
     tab press this one function, and so will the next door; teaching each of
     them separately is how they come to disagree about whether a scan is owed.
     It ENDS in the same review dialog the scan ends in, so nothing about who
     decides has moved: the reader still ticks. Read through `window`, the
     ES-module rule — a stage without js/triage.js scans exactly as it did. */
  /* `fresh` IS A PERSON ASKING FOR A NEW READING (process review, 4 Oct 2026):
     the arrival strip's "Read again" on a tile whose wording has moved. A list
     held from the OLD wording is exactly what they are asking past, so it is
     not offered in place of the reading. Absent on every other caller. */
  const fresh = !!(opts && opts.fresh);
  const held0 = (!fresh && typeof window!=='undefined' && typeof window.triageHeldObligations==='function')
    ? triageHeldObligations(c) : [];
  /* THE DESK OPENS ON THE HELD LIST WHILE ANY OF IT WAITS (O-35); once every
     item is decided the door is "Find obligations" again and reads anew */
  const held = held0.some(o => !obReviewDecision(c, o)) ? held0 : [];
  if(held.length){ openObligationsReview(c, held); return; }
  if(obFinding(c)){ obFindBusy(true); return; }
  _obFinding.add(String(c.id));
  obFindBusy(true);
  /* AND IT STOPS SPINNING WHATEVER HAPPENS. A refusal deep in the reader — no
     key, a provider saying no, a document too short — must not leave a button
     disabled and spinning for the life of the page, which is a dead screen
     wearing a working one's clothes. */
  let found = [];
  try{ found = await extractObligations(c) || []; }
  finally{
    _obFinding.delete(String(c.id));
    /* The doors on screen belong to the contract on screen: they stop
       spinning unless THAT contract's own scan is still running. */
    const onScreen = (state && state.activeId != null) ? { id: state.activeId } : null;
    if(!onScreen || !obFinding(onScreen)) obFindBusy(false);
  }
  /* ---- THE CONTRACT REMEMBERS THAT IT WAS READ (J-2.2) ----
     "No obligations tracked" and "nobody has looked" were the same screen, and
     the Insights obligations page named that as one of its two blind spots.
     Stamped by the SCAN and by nothing else — a stamp written anywhere else
     would claim a reading that never happened — and WHATEVER IT FOUND,
     including nothing: a contract read and genuinely clear is exactly the case
     this fact exists to tell apart from one nobody has opened.

     NOT WHERE THERE WAS NOTHING TO READ. extractObligations refuses a document
     under OBLIG_TEXT_MIN characters in words and returns an empty list, and a
     stamp there would record a reading of a document that could not be read.
     Asked through the same NAMED floor it asks, never a second copy of it. */
  const _obText = obligationsText(c);
  if(_obText && _obText.length>=OBLIG_TEXT_MIN){ obligationsReadStamp(c, _obText); persist(c); }
  /* A FRESH READING REPLACES WHAT THE ARRIVAL HELD, so the strip's tile and
     its held list describe the wording just read rather than the old one —
     still proposed, still unticked, nothing filed. */
  if(fresh && c.triage && c.triage.steps && c.triage.steps.oblig && c.triage.steps.oblig.ok){
    c.triage.steps.oblig = { ok: true, found: found.slice(), cut: '' };
    persist(c);
    if(typeof window.paintKtTriage === 'function' && document.getElementById('kt-triage-slot')
      && (!window.contractOnScreen || (window.contractOverviewShown ? contractOverviewShown(c) : contractOnScreen(c)))) paintKtTriage(c);
  }
  /* ---- THE ANSWER STAYS WITH ITS OWN CONTRACT (26 Sep 2026, the overnight
     clean-up) ----
     A scan takes seconds. A reader who opened another contract meanwhile got
     THIS contract's list painted under the other one's header and this
     contract's review window over it, whose Add then wrote here and painted
     there (measured). Where the reader has moved on, nothing is painted and
     no window opens; they are told, with the way back to review it. */
  if(window.contractOnScreen && !contractOnScreen(c) && !(window.contractOnHome && contractOnHome(c))){
    const ref=(window.contractRef?contractRef(c):c.id);
    toast(i18t('ob_found_elsewhere',{ ref, n:found.length }),'warn',found.length?{ action:{ label:i18t('ob_open_contract'),
      onClick:()=>{ /* the contract's Obligations: the Board's view since stage 5 of the one-page Home plan */
        if(window.roomOpenAt) roomOpenAt(c.id,'oblig'); else if(window.openWorkspace) openWorkspace(c.id);
        setTimeout(()=>{ const live=(window.getContract&&getContract(c.id))||c;
          if(!window.roomOpenAt&&window.roomGoTab) try{ roomGoTab(live,'oblig'); }catch(_){ globalThis.hatiQuiet?.('obligations:onClick', _);}
          openObligationsReview(live, found); }, 0); } } }:undefined);
    return;
  }
  renderObligationsSection(c);
  if(window.roomPaintObligations) roomPaintObligations(c);
  /* AND IT MUST SAY SO OUT LOUD, WITH A WAY FORWARD. This was a BARE toast
     call, which by this product's own rule is SILENT — so pressing Find
     obligations on a contract that returned nothing did nothing visible at
     all, and the reader had no way to tell a working scan from a broken
     button.

     THE SECOND PRESS IS OFFERED BECAUSE IT OFTEN WORKS, and that is measured
     rather than hoped: across the CUAD scorecard's five runs the same
     contract returned 12, then 20, then 0, then 0, then 0 obligations, and
     one that answered nothing on a fifty-contract run answered 24 on the
     next. Silence here is INCONSISTENCY, not blindness — it is not the
     length of the contract (measured on all fifty: silent contracts average
     36,518 characters against 37,813 for answering ones, which is nothing)
     and not its kind (maintenance, distribution, outsourcing and transport
     agreements sit on both sides).

     So the honest thing is neither to claim the contract has no obligations
     nor to hide the result: say what happened and offer the retry, because a
     refusal needs its way forward on the same screen. */
  if(!found.length){
    toast(i18t('ob_none_found'),'warn',{ action:{ label:i18t('ob_try_again'),
      onClick:()=>runFindObligations(c, opts) } });
    return;
  }
  openObligationsReview(c, found);
}
/* ---- Find obligations, AND THE THREE THINGS WRONG WITH IT (J-5.3) ----
   Owner-reported 30 Aug 2026, off a preferred-stock charter carrying 18
   proposals: *"what is the purpose of find obligations? It seems to have a bug
   today."*

   WHAT IT IS FOR, since the screen never says: it reads the wording with
   Copilot and proposes the ongoing duties it finds — payment milestones,
   notice deadlines, deliverables, reporting — each with the verbatim clause it
   came from. The reader ticks; nothing is saved until they confirm. It exists
   so nobody reads forty pages hunting for promises.

   THE THREE:
     1  NO DEDUPE. This handler pushed every ticked proposal with a fresh
        random id and never asked whether it was already on the contract, so
        pressing it twice turned 18 into 36 into 54. With J-5.2 in, a
        duplicated list is duplicated MONEY, which is what makes it the one to
        fix first.
     2  EVERY PROPOSAL ARRIVED TICKED, which is what made (1) so easy to
        trigger — the natural press added all eighteen.
     3  THE CONFIRMATION WAS SILENT. `toast('Added N…')` is a BARE call, and by
        this product's own rule a bare toast prints nothing, so the act that
        changed the record said nothing on screen. It was hardcoded English
        besides.

   EVERY PROPOSAL ARRIVES UNTICKED (process review, 4 Oct 2026): the comment
   above named (2) and the box still drew `checked` on every fresh row, so the
   rule the map states ("proposals arrive unticked") was not what the window
   did. A proposal is Copilot's claim about the wording; adding it is the
   reader's act, one tick at a time. Both doors — the arrival's held list and
   Find obligations — come through this one window, so one box serves both.

   A DUPLICATE IS SHOWN, NOT HIDDEN. It arrives unticked with a word saying
   why — never silently dropped, because the reader has to be able to see that
   the scan found it AND that they already have it. */
/* ONE READING OF "we already have this", asked at the draw and again at the
   add, so a proposal cannot slip in between the two. Matched on the DESCRIPTION
   rather than on an id: the scan mints nothing and a proposal has no identity
   of its own — its wording is the only thing it and the stored obligation
   share. Compared with whitespace collapsed and case folded, because the same
   clause read twice comes back punctuated a little differently. */
const _obKey = s => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').replace(/[.,;:]+$/, '').trim();
function obligationAlreadyOn(c, proposal){
  const k = _obKey(proposal && proposal.desc);
  if(!k) return false;
  return ((c && c.obligations) || []).some(o => _obKey(o && o.desc) === k);
}
/* ============================================================
   THE REVIEW DESK (work order O-31..O-35, 7 Oct 2026; the owner picked
   "Review desk" by name)
   ============================================================
   Copilot's one reading also says, per item, its KIND (dated · on an event ·
   standing), WHOSE JOB it is (us · them · both), the clause it came from, an
   amount where the wording states one, and whether it is a document they
   must hold. Where Copilot could not tell, the desk says "Not sure"; nothing
   is guessed. The desk is the ONE window both doors open (the arrival's held
   list and Find obligations): a list grouped by kind on the left, the chosen
   item on the right, and a foot that counts what is left to decide.
   NOTHING ARRIVES TICKED (the standing rule); "Add all" is the reader's press.
   DECISIONS ARE KEPT FOR THIS WORDING (`c.obReview`, keyed by the triage's
   wording fingerprint): a skipped item stays skipped on a re-read of the same
   wording, and a changed wording starts fresh. Internal: the share payload is
   a list of named fields, and this is not one of them. */
const OB_KINDS = ['dated', 'event', 'standing'];
const OB_WHOSE = ['us', 'them', 'both'];
function obKindOf(o){
  if (o && OB_KINDS.includes(o.kind)) return o.kind;
  /* a stated date or a repeat IS what "dated" means — read, not guessed */
  if (o && (o.due || (o.recurring && o.recurring !== 'none'))) return 'dated';
  return 'unsure';
}
function obWhoseOf(o){ return o && OB_WHOSE.includes(o.party) ? o.party : 'unsure'; }
function obReviewHash(c){
  try { return (typeof window !== 'undefined' && typeof window.triageWordingHash === 'function') ? String(window.triageWordingHash(c) || '') : ''; } catch (_){ globalThis.hatiQuiet?.('obligations:obReviewHash', _); return ''; }
}
/* the desk's decisions for THIS wording; a moved wording reads as none */
/* NOTHING KEPT, NOTHING TO MEASURE (19 Nov 2026): with no decision on file the answer is "none" whatever the wording
   says, so the wording is not read; the hash is asked only where a kept decision is checked, and where one is written.
   Owner, 19 Nov 2026: "the page seems to be slow and dragging" — every duty asked this, each answer read the whole
   contract's text and hashed it, about 500 times a paint on Proposals (45 agreements), 0.7 s for every press. A COUNT
   READS IT ONCE PER CONTRACT (`r` passed down by obReviewTally and obnProjects), never once per duty. */
function obReviewOf(c){
  const r = c && c.obReview;
  if (!r || (!(r.added || []).length && !(r.skipped || []).length)) return { hash: '', added: [], skipped: [] };
  const h = obReviewHash(c);
  if (r.hash === h) return { hash: h, added: (r.added || []).slice(), skipped: (r.skipped || []).slice() };
  return { hash: h, added: [], skipped: [] };
}
function obReviewMark(c, o, how){
  const r = obReviewOf(c), k = _obKey(o && o.desc); if (!k) return;
  r.added = r.added.filter(x => x !== k); r.skipped = r.skipped.filter(x => x !== k);
  if (how === 'added') r.added.push(k); else if (how === 'skipped') r.skipped.push(k);
  r.hash = obReviewHash(c);
  c.obReview = r;
}
function obReviewDecision(c, o, r){
  r = r || obReviewOf(c); const k = _obKey(o && o.desc);
  if (r.skipped.includes(k)) return 'skipped';
  if (r.added.includes(k) || obligationAlreadyOn(c, o)) return r.added.includes(k) ? 'added' : 'already';
  return null;
}
/* THE ONE COUNT the tile, the door and the desk's foot all read */
function obReviewTally(c, found){
  const list = Array.isArray(found) ? found.filter(Boolean) : [];
  const t = { total: list.length, left: 0, added: 0, skipped: 0, already: 0, kinds: { dated: 0, event: 0, standing: 0, unsure: 0 } };
  const r = obReviewOf(c);
  list.forEach(o => { const d = obReviewDecision(c, o, r);
    if (d === 'added') t.added++; else if (d === 'skipped') t.skipped++; else if (d === 'already') t.already++;
    else { t.left++; t.kinds[obKindOf(o)]++; } });
  return t;
}
/* what the arrival read and the desk has not settled: the Obligations tab's
   door reads "Review N proposed" while any wait */
/* the door's word: "Review N proposed" while the desk has work, the number
   the desk's own foot says (O-35) */
function obFindWord(c){
  const n = obReviewWaiting(c).length;
  return _obEsc(n ? i18tn('obd_review_n', n, { n }) : i18t('ob_find'));
}
function obReviewWaiting(c){
  const held = (typeof window !== 'undefined' && typeof window.triageHeldObligations === 'function') ? window.triageHeldObligations(c) : [];
  return held.filter(o => !obReviewDecision(c, o));
}
function obKindSplitText(t){
  return ['dated', 'event', 'standing', 'unsure'].filter(k => t.kinds[k]).map(k => i18t('obd_split_' + k, { n: t.kinds[k] })).join(' · ');
}
/* a day in the reader's language (obDay, the page's own printer) */
function obDeskDay(iso){ try { return obDay(iso); } catch (_){ globalThis.hatiQuiet?.('obligations:obDeskDay', _); return iso; } }
function obWhenChip(o){
  const k = obKindOf(o);
  if (k === 'event') return i18t('obd_when_event');
  if (k === 'standing') return i18t('obd_when_always');
  const parts = [];
  if (o.due) parts.push(obDeskDay(o.due));
  if (o.recurring && o.recurring !== 'none') parts.push(obRecurLabel(o.recurring));
  return parts.join(' · ') || (k === 'unsure' ? i18t('obd_not_sure') : i18t('obd_when_dated'));
}
/* A WHOSE-JOB BUTTON SAYS Us · Theirs · Both sides, NEVER THE OTHER SIDE'S NAME (owner, 19 Nov 2026: "Do not name the
   other side to the button because names can be long") — every button that answers whose job a duty is */
function obWhoseBtn(w){
  if (w === 'them') return i18t('obd_theirs_btn');
  /* P-13, as drawn (20 Nov 2026): the button says "Both" */
  if (w === 'both') return i18t('obd_both_btn');
  if (w === 'us') return i18t('obd_us');
  return i18t('obd_undecided');
}
function obWhoseWord(c, w){
  if (w === 'them') return (c && c.counterparty) || i18t('obd_them');
  if (w === 'both') return i18t('obd_both');
  if (w === 'us') return i18t('obd_us');
  return i18t('obd_not_sure');
}
/* ============================================================
   THE CONTRACT'S DUTIES PAGE — ONE DOOR, ONE PAGE, ONE AT A TIME
   (owner, 23 Nov 2026: "something is not right with the obligations … there is no one end to end process that makes
   sense … Draw a one end to end process for duties that is seamless … it should be mandatory to go through adding or
   skipping the pop up as you add a duty therefore no mass additions"; the drawing "Duties, end to end"; "build it")
   ============================================================
   THE ONE PAGE. In the middle where the paper was (pdMidPage, key 'obs:'): To decide · On the contract · Skipped.
     To decide   what Jambo read off the paper and what our own template promises (triageHeldObligations), each with
                 the paper's words and its §, one press: Decide ›. NO TICKS, NO "ADD ALL", NO ADD IN THE ROW.
     On the contract   the contract's own list (c.obligations): whose, next due, who watches it, a soft badge; a row
                 chooses, Jambo's panel shows it with Mark done · Change · Remove (Chase on theirs).
     Skipped     what a person skipped, each with Bring back.
   EVERY DUTY GOES THROUGH THE SHEET. Decide › opens "Add this duty?" OVER this page (openObligationForm {over}: the
   one form, its every rule — no duplicate, no loop, no Viewer named), whose duty unchosen until a person chooses, then
   Add duty or Skip; the next one opens by itself ("2 of 5"). Cancel stops and leaves the page as it was.
   THE PANEL BESIDE IT (obdFaceFor / obdFaceHtml, drawn by the Dossier while the page is up): nothing chosen, the
   contract's dates and its life (ovMapRenewal) with Decide the first ›; a duty chosen, that duty. No money in it.
   A Viewer reads: no Decide, no acts (mayActOn). */
let _dtp = null;
function dutiesFound(c){
  try { return (typeof window.triageHeldObligations === 'function') ? (window.triageHeldObligations(c) || []).filter(o => o && o.desc) : []; } catch (_){ globalThis.hatiQuiet?.('obligations:dutiesFound', _); return []; }
}
/* from another page: the contract's paper with its Dossier first (roomHomeLand), then its Duties page */
function dutiesGo(cid){
  const c = (typeof window.getContract === 'function') ? getContract(cid) : null; if(!c) return false;
  const here = () => { try { const pc = (typeof pdContract === 'function') ? pdContract() : null; return !!(pc && String(pc.id) === String(cid) && typeof pdOnPaper === 'function' && pdOnPaper()); } catch (_){ globalThis.hatiQuiet?.('obligations:here', _); return false; } };
  if(here() || typeof roomHomeLand !== 'function') return dutiesOpen(c);
  try { if(typeof closeModal === 'function' && document.querySelector('#modal-root [role="dialog"]')) closeModal(); } catch (_){ globalThis.hatiQuiet?.('obligations:dutiesGo (1)', _);}
  try { if(roomHomeLand(cid) === false) return dutiesOpen(c); } catch (_){ globalThis.hatiQuiet?.('obligations:dutiesGo (2)', _); return dutiesOpen(c); }
  let n = 0; const tick = () => { if(here()){ dutiesOpen(getContract(cid) || c); return; } if(++n < 40) setTimeout(tick, 100); else dutiesOpen(getContract(cid) || c); };
  setTimeout(tick, 50);
  return true;
}
/* ---- JAMBO FILLS IN, A PERSON DECIDES (owner, 23 Nov 2026: "build 1, 2 and 3", the drawing "Jambo fills in the duty,
   you decide") ----
   Three readings handed to the sheet; none of them writes, none chooses whose duty, none spends.
   1 DATES (dutyDateHint): the due day and its repeat from the duty's own words and the dates the contract already
     carries (its end, effectiveExpiry) — "three (3) months before expiry" → that many months before the end date —
     each with the line saying how it was worked out. A duty the paper ties to no date says so; nothing is guessed.
   2 WHOSE (dutyReadOf): Jambo's reading on arrival (or our template's own word), shown under the three choices with
     "Use …", which presses the chip for the reader. Nothing is chosen until a person presses.
   3 YOUR PAST CHOICES (dutyPastSay): the same kind of duty (DUTY_TOPICS, by its words) on the reader's OTHER contracts
     — added as ours or theirs, with proof, or skipped — counted off what is already in the book. */
const DUTY_TOPICS = [['insurance', /insur/i], ['payment', /\b(pay|payment|invoice|invoic)/i], ['renewal', /renew/i], ['audit', /audit/i],
  ['report', /report/i], ['quotation', /quot(e|ation)/i], ['records', /record/i], ['data', /\b(data|breach|privacy)\b/i],
  ['confidential', /confiden/i], ['notice', /\bnotice|notif/i], ['delivery', /deliver|provide .*services/i]];
const DUTY_WORD_NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  fourteen: 14, thirty: 30, sixty: 60, ninety: 90 };
function dutyTopicOf(x){ const t = [x && x.desc, x && x.quote].join(' '); const hit = DUTY_TOPICS.find(([, re]) => re.test(t)); return hit ? hit[0] : ''; }
function dutyIsoShift(iso, n, unit){
  const d = new Date(String(iso).slice(0, 10) + 'T00:00:00'); if (isNaN(d.getTime())) return '';
  if (unit === 'm') d.setMonth(d.getMonth() - n); else d.setDate(d.getDate() - n);
  return isNaN(d.getTime()) ? '' : isoDay(d);
}
function dutyDateHint(c, x){
  const out = { due: '', recurring: '', from: '' };
  if (!x) return out;
  const sec = x.clause ? '§' + x.clause : '';
  const words = [x.desc, x.quote].join(' ');
  /* the repeat, from the paper's own word */
  if (x.recurring && x.recurring !== 'none') out.recurring = x.recurring;
  else if (/\bmonthly|each month|every month|per month\b/i.test(words)) out.recurring = 'monthly';
  else if (/\bquarterly|each quarter|every quarter\b/i.test(words)) out.recurring = 'quarterly';
  else if (/\bannual(ly)?|each year|every year|yearly\b/i.test(words)) out.recurring = 'annual';
  if (x.due){ out.due = String(x.due).slice(0, 10); out.from = i18t('dts_from_read', { s: sec || i18t('dtp_tl_paper') }); return out; }
  /* N months / days before the end: the end date the contract already carries */
  const m = words.match(/(?:\((\d+)\)|\b(\d+)\b|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fourteen|thirty|sixty|ninety)\b)(?:\s*\(\d+\))?\s*(months?|days?)\s+(?:before|prior to)\s+(?:the\s+)?(?:expiry|expiration|end|termination)/i);
  const end = dateOnly((typeof window !== 'undefined' && typeof window.effectiveExpiry === 'function' ? window.effectiveExpiry(c) : null)
    || (c && c.metadata && c.metadata.expiryDate) || (c && c.expiry));
  if (m && end){
    const n = Number(m[1] || m[2]) || DUTY_WORD_NUM[String(m[3] || '').toLowerCase()] || 0, unit = /^m/i.test(m[4]) ? 'm' : 'd';
    const due = n ? dutyIsoShift(end, n, unit) : '';
    if (due){ out.due = due; out.from = i18tn(unit === 'm' ? 'dts_from_months' : 'dts_from_days', n, { n, d: obDay(end), s: sec || i18t('dtp_tl_paper') }); return out; }
  }
  const k = obKindOf(x);
  if (k === 'standing') out.from = i18t('dts_from_always', { s: sec || i18t('dtp_tl_paper') });
  else if (k === 'event') out.from = i18t('dts_from_event', { s: sec || i18t('dtp_tl_paper') });
  else if (out.recurring) out.from = i18t('dts_from_repeat', { s: sec || i18t('dtp_tl_paper') });
  return out;
}
function dutyReadOf(x){
  const w = x ? obWhoseOf(x) : 'unsure';
  if (w === 'unsure') return null;
  const read = w === 'them' ? 'theirs' : w === 'both' ? 'both' : 'ours';
  const sec = x.clause ? ' (§' + x.clause + ')' : '';
  return { read, say: i18t(x.origin === 'template' ? 'dts_tpl_reads' : 'dts_jb_reads', { w: obWhoseBtn(w), s: sec }) };
}
function dutyPastSay(c, x){
  const topic = dutyTopicOf(x); if (!topic) return '';
  const others = ((typeof state !== 'undefined' && state && Array.isArray(state.contracts)) ? state.contracts : []).filter(o => o && c && String(o.id) !== String(c.id));
  let ours = 0, theirs = 0, proof = 0, skipped = 0;
  others.forEach(o => {
    const hit = (Array.isArray(o.obligations) ? o.obligations : []).filter(r => r && dutyTopicOf(r) === topic);
    if (hit.length){ if (hit.some(obligationIsTheirs)) theirs++; else ours++; if (hit.some(obligationIsDoc)) proof++; }
    else if (o.obReview && Array.isArray(o.obReview.skipped) && o.obReview.skipped.some(k => dutyTopicOf({ desc: k }) === topic)) skipped++;
  });
  const added = ours + theirs;
  if (!added && !skipped) return '';
  if (skipped > added) return i18tn('dts_past_skipped', skipped, { n: skipped });
  const side = theirs > ours ? obWhoseBtn('them') : obWhoseBtn('us'), n = Math.max(ours, theirs);
  return i18tn(proof && proof >= n ? 'dts_past_added_proof' : 'dts_past_added', n, { n, w: side });
}
/* 4 WHO WATCHES IT (dutyWatchOf, owner 23 Nov 2026): the person who watches the same kind of duty on most of the
   OTHER contracts, else this contract's owner — never a Viewer (they may do no duty); the name is filled in, the line
   under it says why, and the person may change it before pressing Add. Nobody found = nothing filled, nothing said. */
function dutyWatchOf(c, x){
  const ok = new Map(((typeof getUsers === 'function' && getUsers()) || []).filter(u => u && u.name && u.role !== 'viewer').map(u => [String(u.name), u]));
  const topic = dutyTopicOf(x);
  if (topic){
    const tally = new Map();
    ((typeof state !== 'undefined' && state && Array.isArray(state.contracts)) ? state.contracts : []).forEach(o => {
      if (!o || (c && String(o.id) === String(c.id))) return;
      const seen = new Set();
      (Array.isArray(o.obligations) ? o.obligations : []).forEach(r => {
        const a = r && String(r.assignee || '').trim();
        if (a && ok.has(a) && !obligationIsTheirs(r) && dutyTopicOf(r) === topic) seen.add(a);
      });
      seen.forEach(a => tally.set(a, (tally.get(a) || 0) + 1));
    });
    const best = [...tally.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    if (best) return { name: best[0], say: i18tn('dts_watch_past', best[1], { n: best[1] }) };
  }
  const own = typeof contractOwnerName === 'function' ? contractOwnerName(c) : (c && c.owner && c.owner.name);
  if (own && ok.has(String(own))) return { name: String(own), say: i18t('dts_watch_owner') };
  return null;
}
/* 5 WHY THE PROOF BOX IS TICKED (dutyProofSay): only where the reading itself said it is a document they must hold
   (x.doc), naming the clause; insurance says what the document is. A tick the reader set says nothing. */
function dutyProofSay(x){
  if (!x || x.doc !== true) return '';
  const s = x.clause ? '§' + x.clause : i18t('dtp_tl_paper');
  const who = x.origin === 'template' ? 'tpl' : 'jb';
  return i18t(dutyTopicOf(x) === 'insurance' ? 'dts_proof_' + who + '_ins' : 'dts_proof_' + who, { s });
}
/* THE ONE DOOR: every way in (the Duties card, the old Obligations doors, Jambo, the Board) lands here */
function dutiesOpen(c, o){
  /* a door may hand the contract or its id (NC3-2, 1 Dec 2026: the walk's "Open its duties" and the "/" handover's
     Duties passed an id, and the page was opened over a string): an id is read to its contract, an unknown one refused */
  const id = c && typeof c === 'object' ? c.id : c;
  const live = (typeof window.getContract === 'function' && getContract(id)) || (c && typeof c === 'object' ? c : null);
  if(!live) return false;
  return openDutiesPage(live, dutiesFound(live), o || {});
}
/* READ THE DUTIES AGAIN (owner, 23 Nov 2026: "build both"): ONE Jambo reading of the duties alone, on a press, for a
   contract read before Jambo knew the paper's short names. It replaces only the stored list of found duties
   (c.triage.steps.oblig); what is on the contract and every Add / Skip already made stay. A failure is SAID and the
   old list kept; it never falls back to the basic scan. */
let _dtpReading = '';
async function dutiesReadAgain(c){
  if(!c || _dtpReading === String(c.id)) return false;
  if(typeof window.mayActOn === 'function' && !window.mayActOn(c)) return false;
  _dtpReading = String(c.id); _dtpRepaint();
  try{
    if(c._light && !c._loaded && typeof ensureFull === 'function') await ensureFull(c);
    const live = (typeof getContract === 'function' && getContract(c.id)) || c;
    const o = { quiet: true, strict: true };
    const found = await extractObligations(live, o);
    if(o.error) throw new Error(o.error);
    live.triage = (live.triage && typeof live.triage === 'object') ? live.triage : { at: new Date().toISOString(), steps: {} };
    live.triage.steps = live.triage.steps || {};
    live.triage.steps.oblig = { ok: true, found: Array.isArray(found) ? found : [], cut: o.notice || '', again: new Date().toISOString() };
    try { const txt = obligationsText(live); if(txt && txt.length >= OBLIG_TEXT_MIN) obligationsReadStamp(live, txt); } catch (_){ globalThis.hatiQuiet?.('obligations:dutiesReadAgain', _);}
    if(typeof logAudit === 'function') logAudit(live, 'Obligation', `Duties read again: ${live.triage.steps.oblig.found.length} found`);
    persist(live); obligationSurfacesChanged();
    _dtpReading = '';
    if(typeof toast === 'function') toast(i18tn('dtp_again_done', live.triage.steps.oblig.found.length, { n: live.triage.steps.oblig.found.length }), 'ok');
    openDutiesPage(live, null, { tab: 'left' });
    return true;
  }catch(e){
    _dtpReading = ''; _dtpRepaint();
    if(typeof toast === 'function') toast(i18t('dtp_again_failed', { why: String((e && e.message) || '').slice(0, 160) || i18t('dtp_again_nokey') }), 'err');
    return false;
  }
}
function _dtpRepaint(){ try { const b = document.querySelector('#dtp [data-dtp-again]'); if(!b) return; const on = !!_dtpReading;
  b.disabled = on; if(typeof busySet === 'function') busySet(b, on); } catch (_){ globalThis.hatiQuiet?.('obligations:_dtpRepaint', _);} }
function openDutiesPage(c, found, o){
  o = (o && typeof o === 'object') ? o : {};
  /* THE DUTIES PAGE STANDS IN THE MIDDLE, beside its contract's Dossier; the older 920px pop-up is deleted (owner,
     23 Nov 2026: "delete the old versions and merge"). Not there yet: it brings the contract to Home and waits for the
     middle (pdMidWait); o.midReady says it stands */
  if (!o.midReady && typeof window.pdMidWait === 'function')
    return window.pdMidWait(() => openDutiesPage(c, found, Object.assign({}, o, { midReady: true })), c.id);
  const E = _obEsc;
  const may = () => (typeof window.mayActOn !== 'function') || window.mayActOn(c);
  const keep = _dtp && _dtp.cid === String(c.id) ? _dtp : null;
  const S = _dtp = { cid: String(c.id), tab: o.tab || (keep && keep.tab) || '', rec: o.rec != null ? String(o.rec) : (keep ? keep.rec : ''),
    q: keep ? keep.q : '', kind: keep ? keep.kind : '', whose: keep ? keep.whose : '', status: keep ? keep.status : '', menu: '', run: null };
  /* what to decide: Jambo's reading and our template's (dutiesFound); a list handed in by a door with no reading stored
     (a fresh find) is that list, less what is already on the contract */
  const handed = Array.isArray(found) ? found.filter(x => x && x.desc) : [];
  const list = () => { const h = dutiesFound(c); if(!handed.length) return h;
    const k = x => String(x.desc || '').replace(/\s+/g, ' ').trim().toLowerCase(), have = new Set(handed.map(k));
    return handed.filter(x => !(typeof obligationAlreadyOn === 'function' && obligationAlreadyOn(c, x))).concat(h.filter(x => !have.has(k(x)))); };
  const dec = x => obReviewDecision(c, x);
  const todo = () => list().filter(x => !dec(x));
  const skipped = () => list().filter(x => dec(x) === 'skipped');
  const recs = () => (Array.isArray(c.obligations) ? c.obligations : []).filter(Boolean);
  /* a kept To decide with nothing left to decide is not where a door lands: the page opens on what is on the contract */
  if(!S.tab || (S.tab === 'left' && !o.tab && !todo().length)) S.tab = todo().length ? 'left' : 'on';
  /* WHAT JAMBO PROPOSED GOES ON THE RECORD (idea 22), once a sitting per wording: taken on Add duty, refused on Skip */
  const traces = new Map();
  try{
    todo().forEach(x => { if(window.aiTraceNote) traces.set(_obKey(x.desc), aiTraceNote(c, { feature: 'obligations', kind: 'wording', what: x.desc, rested: x.quote || '' })); });
    if(traces.size && window.aiTraceSave) aiTraceSave(c);
  }catch(_){ globalThis.hatiQuiet?.('obligations:openDutiesPage (1)', _);}
  const whoseOfFound = x => { const w = obWhoseOf(x); return w === 'unsure' ? 'none' : w; };
  const whoseOfRec = r => obligationIsTheirs(r) ? 'them' : 'us';
  const statusOfRec = r => {
    if(r.status === 'done') return ['green', i18t('dtp_st_done'), 'done'];
    const due = obligationDue(r);
    if(!due) return ['gray', i18t('dtp_st_nodate'), 'nodate'];
    const d = daysUntil(due);
    if(d < 0) return ['ruby', i18tn('dtp_st_late', -d, { n: -d }), 'late'];
    if(d <= 30) return ['amber', i18tn('dtp_st_due', d, { n: d }), 'soon'];
    return ['green', i18t('dtp_st_ok'), 'ok'];
  };
  const matchQ = x => { const q = String(S.q || '').trim().toLowerCase(); return !q || q.split(/\s+/).every(w => [x.desc, x.quote, x.clause].join(' ').toLowerCase().includes(w)); };
  const quoteHtml = x => (x.quote || x.clause) ? `<span class="obd-lsq">${x.clause ? `<b class="obd-sec">§${E(x.clause)}</b>` : ''}${x.quote ? `&ldquo;${E(x.quote)}&rdquo;` : ''}</span>` : '';
  const badge = (tone, w) => `<span class="obd-bd is-${tone}"><i aria-hidden="true"></i>${E(w)}</span>`;
  const shownFound = arr => arr.filter(x => matchQ(x) && (!S.kind || obKindOf(x) === S.kind) && (!S.whose || whoseOfFound(x) === S.whose));
  const shownRecs = () => recs().map((r, i) => ({ r, i })).filter(({ r }) => matchQ(r) && (!S.whose || whoseOfRec(r) === S.whose) && (!S.status || statusOfRec(r)[2] === S.status));
  const tabsHtml = () => [['left', 'dtp_t_left', todo().length], ['on', 'dtp_t_on', recs().length], ['skipped', 'dtp_t_skipped', skipped().length]]
    .map(([k, w, n]) => `<button type="button" role="tab" data-dtp-tab="${k}" aria-selected="${S.tab === k}">${E(i18t(w))}<span>${n}</span></button>`).join('');
  const CHIPS = () => {
    const pool = S.tab === 'on' ? null : (S.tab === 'left' ? todo() : skipped());
    const out = [];
    if(pool) out.push(['kind', 'obd_ls_c_kind', ['dated', 'event', 'standing', 'unsure'].filter(k => pool.some(x => obKindOf(x) === k)).map(k => [k, k === 'unsure' ? i18t('obd_not_sure') : i18t('obd_f_' + k)])]);
    const ws = pool ? [...new Set(pool.map(whoseOfFound))] : [...new Set(recs().map(whoseOfRec))];
    out.push(['whose', 'obd_ls_c_whose', ['us', 'them', 'both', 'none'].filter(k => ws.includes(k)).map(k => [k, k === 'none' ? i18t('obd_ls_w_none') : obWhoseBtn(k)])]);
    if(!pool) out.push(['status', 'obd_ls_c_status', ['late', 'soon', 'ok', 'nodate', 'done'].filter(k => recs().some(r => statusOfRec(r)[2] === k)).map(k => [k, i18t('dtp_sf_' + k)])]);
    return out;
  };
  const chipsHtml = () => CHIPS().map(([k, w, opts]) => {
    const v = S[k];
    if(v){ const hit = opts.find(x => x[0] === v); return `<span class="obd-chip is-set"><button type="button" data-dtp-chip="${k}">${E(i18t(w))}: ${E(hit ? hit[1] : v)}</button><button type="button" class="obd-chip-x" data-dtp-fx="${k}" aria-label="${E(i18t('obd_ls_clear'))}">${icon('x','w-3 h-3')}</button></span>`; }
    if(!opts.length) return '';
    const menu = S.menu === k ? `<span class="obd-menu" role="menu">${opts.map(([ov, ow]) => `<button type="button" role="menuitem" data-dtp-fv="${k}" data-v="${ov}">${E(ow)}</button>`).join('')}</span>` : '';
    return `<span class="obd-chip"><button type="button" data-dtp-chip="${k}" aria-expanded="${S.menu === k}">+ ${E(i18t(w))}</button>${menu}</span>`;
  }).join('');
  const L = () => list();
  const idxOf = x => L().findIndex(y => _obKey(y.desc) === _obKey(x.desc));
  const tableHtml = () => {
    if(S.tab === 'on'){
      const rows = shownRecs();
      if(!rows.length) return `<p class="obd-empty">${E(i18t(recs().length ? 'obd_none_here' : 'dtp_on_none'))}</p>`;
      return `<table class="obd-tb is-ls dtp-tb"><thead><tr><th class="dtp-c-what">${E(i18t('obd_ls_col_duty'))}</th><th class="dtp-c-who">${E(i18t('dtp_col_whose'))}</th><th class="dtp-c-due">${E(i18t('dtp_col_due'))}</th><th class="dtp-c-by">${E(i18t('dtp_col_by'))}</th><th class="dtp-c-st">${E(i18t('obd_ls_col_st'))}</th></tr></thead><tbody>${rows.map(({ r, i }) => {
        const [tone, w] = statusOfRec(r), due = obligationDue(r);
        return `<tr class="obd-row is-ls dtp-r${String(r.id || i) === S.rec ? ' is-sel' : ''}" data-dtp-rec="${E(r.id || String(i))}"><td class="dtp-c-what"><span class="obd-desc">${E(r.desc || '')}</span>${quoteHtml(r)}</td>
          <td class="dtp-c-who">${E(obWhoseBtn(whoseOfRec(r)))}</td><td class="dtp-c-due">${E(due ? obDay(due) : '—')}</td>
          <td class="dtp-c-by">${E(obligationIsTheirs(r) ? '—' : (r.assignee || i18t('ob_nobody')))}</td><td class="dtp-c-st">${badge(tone, w)}</td></tr>`; }).join('')}</tbody></table>`;
    }
    const pool = S.tab === 'left' ? todo() : skipped(), rows = shownFound(pool);
    if(!rows.length) return `<p class="obd-empty">${E(i18t(pool.length ? 'obd_none_here' : S.tab === 'left' ? 'dtp_left_none' : 'dtp_skip_none'))}</p>`;
    return `<table class="obd-tb is-ls dtp-tb"><thead><tr><th class="dtp-c-what">${E(i18t('obd_ls_col_duty'))}</th><th class="dtp-c-when">${E(i18t('obd_col_when'))}</th><th class="dtp-c-st">${E(i18t('obd_ls_col_st'))}</th><th class="dtp-c-go"><span class="sr-only">${E(i18t('dtp_decide'))}</span></th></tr></thead><tbody>${rows.map(x => {
      const k = idxOf(x), left = S.tab === 'left';
      return `<tr class="obd-row is-ls dtp-r"${left && may() ? ` data-dtp-decide="${k}"` : ''}><td class="dtp-c-what"><span class="obd-desc">${E(x.desc || '')}</span>${quoteHtml(x)}</td>
        <td class="dtp-c-when">${E(obWhenChip(x))}</td><td class="dtp-c-st">${left ? badge('amber', i18t('obd_ls_s_decide')) : badge('gray', i18t('obd_skipped'))}</td>
        <td class="dtp-c-go">${may() ? (left ? `<button type="button" class="ui-btn ui-btn-sm" data-dtp-decide="${k}">${E(i18t('dtp_decide'))} ›</button>` : `<button type="button" class="ui-link" data-dtp-back="${k}">${E(i18t('dtp_bring_back'))}</button>`) : ''}</td></tr>`; }).join('')}</tbody></table>`;
  };
  const footHtml = () => {
    const n = todo().length, R = recs(), them = R.filter(obligationIsTheirs).length;
    const say = S.tab === 'left' ? (n ? i18tn('dtp_foot_left', n, { n }) : i18t('dtp_left_none'))
      : S.tab === 'on' ? i18tn('dtp_foot_on', R.length, { n: R.length, us: R.length - them, them }) : i18tn('dtp_foot_skip', skipped().length, { n: skipped().length });
    return `<span class="obd-count">${E(say)}</span><span class="obd-sp"></span><button type="button" class="ui-btn" data-dtp-close>${E(i18t('obd_close'))}</button>`
      + (n && may() ? `<button type="button" class="ui-btn ui-btn-primary" data-dtp-first>${E(i18t('dtp_first'))} ›</button>` : '');
  };
  const bodyHtml = () => `<div class="obd is-ls dtp" id="dtp">
      <div class="obd-top is-ls"><h3 class="obd-title">${E(i18t('dtp_title'))}</h3><p class="obd-sub">${E(i18t('dtp_sub'))}</p>
        <div class="obd-tabs" role="tablist" data-dtp-part="tabs">${tabsHtml()}</div></div>
      <div class="obd-tools"><input type="search" id="dtp-q" class="obd-find" placeholder="${E(i18t('dtp_find_ph'))}" aria-label="${E(i18t('dtp_find_ph'))}" value="${E(S.q)}"/><span class="obd-chips" data-dtp-part="chips">${chipsHtml()}</span>
        <span class="obd-ready">${may() ? `<button type="button" class="ui-link" data-dtp-again${_dtpReading === S.cid ? ' disabled' : ''}>${E(i18t('dtp_again'))}</button><button type="button" class="ui-btn ui-btn-sm" data-dtp-own>+ ${E(i18t('dtp_own'))}</button>` : ''}</span></div>
      <div class="obd-list is-ls scroll-thin" id="dtp-list" data-dtp-part="list">${tableHtml()}</div>
      <div class="obd-foot" data-dtp-part="foot">${footHtml()}</div></div>`;
  /* THE PANEL: the chosen duty on the contract, else the contract's dates and its life */
  const faceHtml = () => {
    const R = recs(), at = S.tab === 'on' && S.rec ? R.findIndex((r, i) => String(r.id || i) === S.rec) : -1;
    const ref = window.contractRef ? contractRef(c) : c.id;
    const fact = (l, v) => `<div class="obdf-fact"><span>${E(l)}</span><span>${E(v)}</span></div>`;
    if(at >= 0){
      const r = R[at], due = obligationDue(r), theirs = obligationIsTheirs(r), [tone, w] = statusOfRec(r);
      const eye = [r.clause ? '§' + r.clause : '', r.recurring && r.recurring !== 'none' ? obRecurLabel(r.recurring) : '', obWhoseBtn(whoseOfRec(r))].filter(Boolean).join(' · ');
      const rem = theirs ? (r.remindTheirs ? i18t('dtp_rem_theirs') : i18t('dtp_rem_none')) : (due ? i18t('dtp_rem_ours') : i18t('dtp_rem_nodate'));
      const acts = may() ? `<div class="obdf-acts">${r.status !== 'done' ? `<button type="button" class="ui-btn ui-btn-primary" data-dtp-done="${at}">${E(i18t('ob_mark_done'))}</button>` : `<button type="button" class="ui-btn" data-dtp-done="${at}">${E(i18t('ob_reopen_cap'))}</button>`}`
        + `${theirs && r.status !== 'done' ? `<button type="button" class="ui-btn" data-dtp-chase="${E(r.id || '')}">${E(i18t('ob_chase'))}</button>` : ''}<button type="button" class="ui-btn" data-dtp-change="${at}">${E(i18t('dtp_change'))}</button><button type="button" class="ui-btn" data-dtp-remove="${at}">${E(i18t('dtp_remove'))}</button></div>` : '';
      const tl = [r.readAt ? [i18t('dtp_tl_added', { s: r.clause ? '§' + r.clause : i18t('dtp_tl_paper') }), obDay(r.readAt), 'd'] : null,
        r.status === 'done' ? [i18t('dtp_tl_done'), r.completedAt ? obDay(r.completedAt) : '', 'd'] : due ? [i18t('dtp_tl_due'), obDay(due), tone === 'ruby' ? 'r' : 'n'] : null].filter(Boolean);
      return `<div class="obdf" data-obdf><p class="obdf-eye">${E(eye)}</p><h3 class="obdf-t">${E(r.desc || '')}</h3>
        ${r.quote ? `<blockquote class="obdf-q">&ldquo;${E(r.quote)}&rdquo;</blockquote>` : ''}
        ${fact(i18t('dtp_col_due'), due ? obDay(due) : '—')}${fact(i18t('dtp_col_by'), theirs ? (c.counterparty || i18t('obd_theirs_btn')) : (r.assignee || i18t('ob_nobody')))}${fact(i18t('dtp_reminded'), rem)}${fact(i18t('obd_ls_col_st'), w)}
        ${acts}${tl.length ? `<p class="obdf-h">${E(i18t('dtp_tl'))}</p><ol class="obdf-tl">${tl.map(([t, d, k]) => `<li class="is-${k}"><span>${E(t)}</span><small>${E(d)}</small></li>`).join('')}</ol>` : ''}
        <p class="obdf-back"><button type="button" class="ui-link" data-dtp-letgo>‹ ${E(i18t('dtp_overview'))}</button></p></div>`;
    }
    let Rn = null; try { Rn = (typeof window.ovMapRenewal === 'function') ? window.ovMapRenewal(c) : null; } catch (_){ globalThis.hatiQuiet?.('obligations:faceHtml (1)', _); Rn = null; }
    const n = todo().length, them = R.filter(obligationIsTheirs).length;
    const head = n ? i18tn('dtp_ov_wait', n, { n }) : R.length ? i18tn('dtp_ov_on', R.length, { n: R.length }) : i18t('dtp_ov_none');
    const day = d => d ? obDay(d) : '—';
    const next = R.filter(r => r.status !== 'done' && obligationDue(r)).sort((a, b) => String(obligationDue(a)).localeCompare(String(obligationDue(b))))[0];
    const tl = [];
    if(c.triage && c.triage.at && list().length + R.length) tl.push([i18t('dtp_tl_read'), obDay(c.triage.at), 'd']);
    if(R.length) tl.push([i18tn('dtp_tl_on', R.length, { n: R.length }), '', 'd']);
    if(n) tl.push([i18tn('dtp_tl_left', n, { n }), i18t('dtp_now'), 'n']);
    if(next) tl.push([i18t('dtp_tl_next', { d: next.desc || '' }), obDay(obligationDue(next)), '']);
    if(Rn && Rn.by) tl.push([i18t('dtp_tl_notice'), day(Rn.by), '']);
    if(Rn && Rn.end) tl.push([i18t('dtp_tl_ends'), day(Rn.end), '']);
    /* THE RENEWAL IS STILL DECIDED HERE (the hidden Obligations panel held its card until 23 Nov 2026; every renewal door
       — the bell, the Calendar's Decide, needsYouGo 'renewal' → pdOpenOnHome(id,'oblig') — lands on this page and lights
       #renewal-host, NEEDS_LAND): the one decision card, drawn into its holder once the panel stands; empty, it hides */
    const rnHost = Rn && (Rn.end || Rn.by) ? '<div id="renewal-host" class="empty:hidden pd-rn-decide" data-bare="1" data-compact="1"></div>' : '';
    if (rnHost && typeof window.renderRenewalSection === 'function') setTimeout(() => { try { if (document.querySelector('[data-obdf] #renewal-host')) window.renderRenewalSection(getContract(c.id) || c); } catch (_){ globalThis.hatiQuiet?.('obligations:faceHtml (2)', _);} }, 0);
    /* …and the words the renewal was read from, quoted with the clause they stand under, as the old tab's renewal lines
       said them (owner, 22 Oct 2026, the Legora way): the one reader, pdObRenewQuoteHtml; nothing when none was read */
    let rnQ = ''; try { rnQ = (Rn && Rn.quote && typeof window.pdObRenewQuoteHtml === 'function') ? window.pdObRenewQuoteHtml(c, Rn) : ''; } catch (_){ globalThis.hatiQuiet?.('obligations:faceHtml (3)', _); rnQ = ''; }
    const acts = may() ? `<div class="obdf-acts">${n ? `<button type="button" class="ui-btn ui-btn-primary" data-dtp-first>${E(i18t('dtp_first'))} ›</button>` : ''}<button type="button" class="ui-btn" data-dtp-own>+ ${E(i18t('dtp_own'))}</button></div>` : '';
    return `<div class="obdf" data-obdf><p class="obdf-eye">${E(i18t('dtp_title') + ' · ' + ref)}</p><h3 class="obdf-t">${E(head)}</h3>
      ${Rn && Rn.end ? fact(i18t('dtp_ends'), day(Rn.end)) : ''}${Rn && Rn.by ? fact(i18t('dtp_notice'), day(Rn.by)) : ''}${rnQ ? `<div class="pd-rn-q obdf-rnq">${rnQ}</div>` : ''}
      ${fact(i18t('dtp_t_on'), i18t('dtp_on_split', { n: R.length, us: R.length - them, them }))}
      ${tl.length ? `<p class="obdf-h">${E(i18t('dtp_life'))}</p><ol class="obdf-tl">${tl.map(([t, d, k]) => `<li class="is-${k || 'x'}"><span>${E(t)}</span><small>${E(d)}</small></li>`).join('')}</ol>` : ''}
      ${acts}${rnHost}</div>`;
  };
  const panel = () => { try { if (typeof pdGlanceRepaint === 'function') pdGlanceRepaint(); } catch (_){ globalThis.hatiQuiet?.('obligations:panel', _);} };
  const paint = () => {
    const host = document.getElementById('dtp'); if(!host) return;
    const put = (k, h) => { const el = host.querySelector(`[data-dtp-part="${k}"]`); if(el) el.innerHTML = h; };
    const Ls = document.getElementById('dtp-list'), top = Ls ? Ls.scrollTop : 0;
    put('tabs', tabsHtml()); put('chips', chipsHtml()); put('list', tableHtml()); put('foot', footHtml());
    if(Ls) Ls.scrollTop = top;
    panel();
  };
  /* ---- ONE DUTY AT A TIME, IN THE SHEET OVER THIS PAGE ---- */
  const decide = k => {
    const x = L()[k]; if(!x || dec(x) || !may()) return;
    if(!S.run) S.run = { total: todo().length, done: 0 };
    const meta = [x.clause ? '§' + x.clause : '', i18t(x.origin === 'template' ? 'dts_from_tpl' : x.origin === 'price' ? 'dts_from_price' : 'dts_from_jambo')].filter(Boolean).join(' · ');
    const seed = { desc: x.desc || '', due: x.due || '', recurring: x.recurring || 'none', assignee: '', quote: x.quote || '', amount: Number(x.amount) > 0 ? Number(x.amount) : '', party: '' };
    if(x.doc === true) seed.doc = {};
    const tr = traces.get(_obKey(x.desc));
    const onward = () => { S.run.done++; paint();
      const j = L().findIndex(y => !dec(y));
      if(j >= 0) decide(j);
      else { S.run = null; if(typeof toast === 'function') toast(i18t('dtp_all_done'), 'ok'); } };
    const hint = dutyDateHint(c, x), rd = dutyReadOf(x), watch = dutyWatchOf(c, x);
    if (watch) seed.assignee = watch.name;
    if (!seed.due && hint.due) seed.due = hint.due;
    if ((!seed.recurring || seed.recurring === 'none') && hint.recurring) seed.recurring = hint.recurring;
    openObligationForm(c, seed, { over: true, title: i18t('dts_title'), meta, count: i18t('dts_count', { n: S.run.done + 1, m: S.run.total }), frac: S.run.done / Math.max(1, S.run.total),
      dueFrom: hint.from, read: rd ? rd.read : '', readSay: rd ? rd.say : '', past: dutyPastSay(c, x),
      watchFrom: watch ? watch.say : '', proofFrom: dutyProofSay(x),
      onSaved: rec => {
        if(rec){ if(x.clause) rec.clause = String(x.clause).slice(0, 20); rec.readAt = String((c.triage && c.triage.at) || new Date().toISOString()).slice(0, 10);
          if(x.origin === 'price' && x.price){ rec.origin = 'price'; rec.price = Object.assign({}, x.price); }
          if(x.origin === 'template'){ rec.origin = 'template'; if(x.tplKey){ const m = new Set(Array.isArray(c.tplObMinted) ? c.tplObMinted.map(String) : []); m.add(String(x.tplKey)); c.tplObMinted = [...m]; } } }
        obReviewMark(c, x, 'added'); if(tr && window.aiTraceTaken) try { aiTraceTaken(c, tr); } catch (_){ globalThis.hatiQuiet?.('obligations:onSaved (1)', _);}
        persist(c); onward(); },
      onSkip: () => { obReviewMark(c, x, 'skipped'); if(tr && window.aiTraceRefuse) try { aiTraceRefuse(c, tr, i18t('ob_trace_untick')); } catch (_){ globalThis.hatiQuiet?.('obligations:onSkip', _);}
        if(typeof logAudit === 'function') logAudit(c, 'Obligation', `Skipped: ${x.desc}`);
        persist(c); obligationSurfacesChanged(); onward(); },
      onCancel: () => { S.run = null; paint(); } });
  };
  const own = seed => { if(!may()) return;
    openObligationForm(c, Object.assign({ desc: '', due: '', recurring: 'none', assignee: '', quote: '', amount: '', party: '' }, seed || {}),
      { over: true, title: i18t('dts_own_title'), meta: (window.contractRef ? contractRef(c) : c.id) + ' · ' + (c.name || ''),
        onSaved: rec => { S.tab = 'on'; if(rec && rec.id) S.rec = String(rec.id); paint(); }, onCancel: paint }); };
  const change = i => { const r = recs()[i]; if(!r || !may()) return;
    openObligationForm(c, Object.assign({}, r, { _i: (c.obligations || []).indexOf(r) }),
      { over: true, title: i18t('dts_change_title'), saveLabel: i18t('act_save'), meta: [r.clause ? '§' + r.clause : '', (window.contractRef ? contractRef(c) : c.id)].filter(Boolean).join(' · '), onSaved: paint, onCancel: paint }); };
  const press = ev => {
    const t = ev.target && ev.target.closest ? ev.target : null; if(!t) return;
    const at = sel => t.closest(sel);
    let b;
    if((b = at('[data-dtp-tab]'))){ S.tab = b.getAttribute('data-dtp-tab'); S.kind = S.whose = S.status = S.menu = ''; if(S.tab !== 'on') S.rec = ''; paint(); return; }
    if((b = at('[data-dtp-chip]'))){ const k = b.getAttribute('data-dtp-chip'); S.menu = S.menu === k ? '' : k; paint(); return; }
    if((b = at('[data-dtp-fv]'))){ S[b.getAttribute('data-dtp-fv')] = b.getAttribute('data-v'); S.menu = ''; paint(); return; }
    if((b = at('[data-dtp-fx]'))){ S[b.getAttribute('data-dtp-fx')] = ''; S.menu = ''; paint(); return; }
    if(S.menu && !at('.obd-menu')){ S.menu = ''; paint(); }
    if((b = at('[data-dtp-decide]'))){ ev.preventDefault(); decide(Number(b.getAttribute('data-dtp-decide'))); return; }
    if(at('[data-dtp-first]')){ ev.preventDefault(); S.tab = 'left'; paint(); const j = L().findIndex(y => !dec(y)); if(j >= 0) decide(j); return; }
    if(at('[data-dtp-own]')){ ev.preventDefault(); own(null); return; }
    if((b = at('[data-dtp-again]'))){ ev.preventDefault(); if(!b.disabled && may()) Promise.resolve(dutiesReadAgain(c)).catch(err => globalThis.hatiQuiet?.('obligations:press (1)', err)); return; }
    if((b = at('[data-dtp-back]'))){ const x = L()[Number(b.getAttribute('data-dtp-back'))]; if(x && may()){ obReviewMark(c, x, null); persist(c); obligationSurfacesChanged(); } paint(); return; }
    if((b = at('[data-dtp-rec]'))){ S.rec = b.getAttribute('data-dtp-rec'); paint(); return; }
    if(at('[data-dtp-letgo]')){ S.rec = ''; paint(); return; }
    if((b = at('[data-dtp-done]'))){ const i = Number(b.getAttribute('data-dtp-done')), r = recs()[i]; if(r && may()) toggleObligation(c, (c.obligations || []).indexOf(r), { from: 'duties' }); paint(); return; }
    if((b = at('[data-dtp-change]'))){ change(Number(b.getAttribute('data-dtp-change'))); return; }
    if((b = at('[data-dtp-remove]'))){ const r = recs()[Number(b.getAttribute('data-dtp-remove'))]; if(r && may()){ S.rec = ''; Promise.resolve(obligationRemove(c, (c.obligations || []).indexOf(r))).then(paint, paint); } return; }
    if((b = at('[data-dtp-chase]'))){ if(typeof obligationChase === 'function') Promise.resolve(obligationChase(c.id, b.getAttribute('data-dtp-chase'))).catch(err => globalThis.hatiQuiet?.('obligations:press (2)', err)); return; }
    if(at('[data-dtp-close]')){ if(typeof closeModal === 'function') closeModal(); return; }
  };
  const mid = true;
  openModal(bodyHtml(), { maxWidth: 'none', label: i18t('dtp_title'), page: typeof pdMidPage === 'function' ? pdMidPage(i18t('dtp_title')) : undefined,
      onClose: () => { if (typeof pdMidOff === 'function') pdMidOff(); document.querySelectorAll('.dts-ov').forEach(x => x.remove());
        if (_obdNow && _obdNow.c === c){ _obdNow = null; panel(); } if (typeof paintKtTriage === 'function' && document.getElementById('kt-triage-slot')) try { paintKtTriage(c); } catch (_){ globalThis.hatiQuiet?.('obligations:onClose', _);} } });
  if (mid && typeof pdMidOn === 'function' && document.querySelector('#modal-root [data-dlg-page], #modal-under [data-dlg-page]')) pdMidOn('obs:' + c.id);
  _obdNow = { c, face: faceHtml, press, input: q => { S.q = q; const el = document.getElementById('dtp-list'); if(el) el.innerHTML = tableHtml(); } };
  panel();
  /* a renewal's Decide asked for every reading again (roomReadOnArrival): spent HERE, where its door lands now — the hidden
     Obligations panel that spent it is gone, and an ask left unspent was spent by the next ordinary door instead */
  if(typeof window.roomReadAgainSpend === 'function') setTimeout(() => { try { window.roomReadAgainSpend((typeof getContract === 'function' && getContract(c.id)) || c); } catch (_){ globalThis.hatiQuiet?.('obligations:openDutiesPage (2)', _);} }, 0);
  if(o.decide != null) decide(Number(o.decide));
  else if(o.own) own(typeof o.own === 'object' ? o.own : null);
  return true;
}
/* THE DESK'S PANEL (L+S, 23 Nov 2026): the review standing in the middle hands the Dossier its chosen duty to draw
   (obdFaceFor / obdFaceHtml); a press in that panel is the desk's own press (one handler) */
let _obdNow = null;
function obdFaceFor(id){ return !!(_obdNow && _obdNow.c && String(_obdNow.c.id) === String(id) && typeof pdMidUp === 'function' && pdMidUp('obs:' + String(id))); }
function obdFaceHtml(){ return _obdNow ? _obdNow.face() : ''; }
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !document._obdFaceWired){ document._obdFaceWired = true;
  document.addEventListener('click', ev => { const t = ev.target && ev.target.closest ? ev.target : null;
    if (t && _obdNow && (t.closest('[data-obdf]') || t.closest('#dtp'))) _obdNow.press(ev); });
  document.addEventListener('input', ev => { const t = ev.target; if (t && t.id === 'dtp-q' && _obdNow && _obdNow.input) _obdNow.input(t.value); }); }
function openObligationsReview(c, found, back, place){
  place = place || (back && back.place) || null;
  /* ONE PAGE (owner, 23 Nov 2026, "Duties, end to end"): every door into the review lands on the contract's Duties page,
     where each duty is decided one at a time; the desk below answers only the old Obligations page's own place */
  if(!place) return openDutiesPage(c, found, (back && typeof back === 'object') ? back : {});
  const dupe = found.map(o => obligationAlreadyOn(c, o));
  const fresh = dupe.filter(d => !d).length;
  /* ---- WHAT COPILOT PROPOSED HERE GOES ON THE RECORD (idea 22) ----
     RECORDED AT THE DRAW, so the denominator is every proposal the reader was
     SHOWN. A duplicate is neither taken nor refused and is not recorded. The
     reader's adds settle as taken, a Skip as a refusal; an item left alone
     stays `proposed`, which the readers print as "not taken". */
  const trace = found.map((o, i) => {
    if (dupe[i] || !window.aiTraceNote) return null;
    try{
      return aiTraceNote(c, { feature: 'obligations', kind: 'wording',
        what: o && o.desc, rested: (o && o.quote) || '' });
    }catch(_){ globalThis.hatiQuiet?.('obligations:openObligationsReview (1)', _); return null; }
  });
  try{ if (trace.some(Boolean) && window.aiTraceSave) aiTraceSave(c); }catch(_){ globalThis.hatiQuiet?.('obligations:openObligationsReview (2)', _);}
  /* the reader's own changes to an item before it is added: whose job */
  const whoseNow = found.map(o => { const w = obWhoseOf(o); return w === 'them' ? 'them' : w === 'unsure' ? 'unsure' : 'us'; });
  /* `back` is the desk as the reader left it (Edit before adding → Back to
     the list): the same item, the same filter, the list's scroll */
  let filter = (back && back.filter) || 'all', sel = back && back.sel != null ? back.sel : found.findIndex((o, i) => !dupe[i] && !obReviewDecision(c, o));
  if (sel < 0) sel = 0;
  const decision = i => dupe[i] && !obReviewOf(c).added.includes(_obKey(found[i].desc)) ? 'already' : obReviewDecision(c, found[i]);
  const GROUPS = [['dated', 'obd_g_dated'], ['event', 'obd_g_event'], ['standing', 'obd_g_standing'], ['unsure', 'obd_g_unsure']];
  const counts = () => {
    const n = { all: 0, dated: 0, event: 0, standing: 0, unsure: 0, already: 0 };
    found.forEach((o, i) => { if (decision(i) === 'already'){ n.already++; return; } n.all++; n[obKindOf(o)]++; });
    return n;
  };
  /* ---- THE LIST IS A TABLE, THE SAP WAY (owner picked "Table" by name,
     10 Oct 2026, off the "Proposed obligations list" drawing) ----
     Obligation · Whose job · When, each a column named once at the top and
     pinned while the list scrolls; the kinds are grey bands across it with
     their tick box and "N to decide"; what Copilot could not tell is "Not
     sure" in amber, in the cell where the answer goes; a long name keeps to
     two lines, the whole of it on the hover. The chips are gone. Nothing new
     is said: the words, whose job, when, and Added or Skipped once decided. */
  const whoseKey = i => { const o = found[i]; return whoseNow[i] === 'unsure' ? 'unsure' : (obWhoseOf(o) === 'both' && whoseNow[i] === 'us' ? 'both' : whoseNow[i]); };
  const whenUnsure = o => obKindOf(o) === 'unsure' && !o.due && !(o.recurring && o.recurring !== 'none');
  const rowHtml = i => {
    const o = found[i], d = decision(i);
    const state = d === 'added' ? `<span class="obd-st is-added">${_obEsc(i18t('obd_added'))}</span>` : d === 'skipped' ? `<span class="obd-st is-skipped">${_obEsc(i18t('obd_skipped'))}</span>` : '';
    const wk = whoseKey(i), who = obWhoseWord(c, wk);
    return `<tr class="obd-row${i === sel ? ' is-sel' : ''}${d ? ' is-done' : ''}${d === 'already' ? ' is-already' : ''}" data-obd-sel="${i}">
      <td class="obd-c-tk">${d === 'already' ? '<span class="obd-tick-gap"></span>' : `<input type="checkbox" data-ob-pick="${i}" class="obd-tick" aria-label="${_obEsc(o.desc || '')}"${d ? ' disabled' : ''}/>`}</td>
      <td class="obd-c-what"><span class="obd-desc">${_obEsc(o.desc || '')}</span>${state}</td>
      <td class="obd-c-who"><span class="obd-clamp${wk === 'unsure' ? ' obd-ns' : ''}" title="${_obEsc(who)}">${_obEsc(who)}</span></td>
      <td class="obd-c-when"><span class="${whenUnsure(o) ? 'obd-ns' : ''}">${_obEsc(obWhenChip(o))}</span></td></tr>`;
  };
  const bandHtml = (k, tick, word, said) => `<tr class="obd-band" data-obd-band="${k}"><td class="obd-c-tk">${tick}</td><td colspan="3"><span class="obd-band-w">${_obEsc(word)}</span><span class="obd-gn">${_obEsc(said)}</span></td></tr>`;
  const listHtml = () => {
    const shown = i => filter === 'all' ? decision(i) !== 'already' : filter === 'already' ? decision(i) === 'already' : (decision(i) !== 'already' && obKindOf(found[i]) === filter);
    let out = '';
    GROUPS.forEach(([k, w]) => {
      const ids = found.map((_, i) => i).filter(i => shown(i) && decision(i) !== 'already' && obKindOf(found[i]) === k);
      if (!ids.length) return;
      const left = ids.filter(i => !decision(i)).length;
      out += bandHtml(k, `<input type="checkbox" class="obd-tick" data-obd-group="${k}" aria-label="${_obEsc(i18t(w))}"${left ? '' : ' disabled'}/>`, i18t(w), i18tn('obd_to_decide', left, { n: left }))
        + ids.map(rowHtml).join('');
    });
    const al = found.map((_, i) => i).filter(i => decision(i) === 'already' && (filter === 'all' || filter === 'already'));
    if (al.length) out += bandHtml('already', '<span class="obd-tick-gap"></span>', i18t('obd_g_already'), i18t('obd_nothing_to_decide')) + al.map(rowHtml).join('');
    if (!out) return `<p class="obd-empty">${_obEsc(i18t('obd_none_here'))}</p>`;
    return `<table class="obd-tb"><thead><tr><th class="obd-c-tk"><span class="sr-only">${_obEsc(i18t('obd_pick_col'))}</span></th><th class="obd-c-what">${_obEsc(i18t('ob_col_what'))}</th><th class="obd-c-who">${_obEsc(i18t('obd_whose'))}</th><th class="obd-c-when">${_obEsc(i18t('obd_col_when'))}</th></tr></thead><tbody>${out}</tbody></table>`;
  };
  const itemHtml = () => {
    const o = found[sel]; if (!o) return '';
    const d = decision(sel), k = obKindOf(o), w = whoseNow[sel];
    const cur = typeof window.contractCurrency === 'function' ? contractCurrency(c) : '';
    const amt = Number(o.amount) > 0 ? (cur ? cur + ' ' : '') + Number(o.amount).toLocaleString() : '—';
    const both = obWhoseOf(o) === 'both';
    const acts = d === 'already' ? `<p class="obd-note">${_obEsc(i18t('ob_already_on'))}</p>`
      : d === 'added' ? `<p class="obd-note is-ok">${_obEsc(i18t('obd_added'))} · <button type="button" class="ui-link" data-obd-go-tab>${_obEsc(i18t('obd_see_tab'))}</button></p>`
      : d === 'skipped' ? `<p class="obd-note">${_obEsc(i18t('obd_skipped'))} · <button type="button" class="ui-link" data-obd-undo>${_obEsc(i18t('obd_undo'))}</button></p>`
      : `<div class="obd-acts"><button type="button" class="ui-btn ui-btn-primary" data-obd-add>${_obEsc(i18t('obd_add'))}</button><button type="button" class="ui-btn" data-obd-edit>${_obEsc(i18t('obd_edit'))}</button><button type="button" class="ui-btn" data-obd-skip>${_obEsc(i18t('obd_skip'))}</button>${place ? `<span class="obd-acts-say">${_obEsc(i18t('obn_nothing_saved'))}</span>` : ''}</div>`;
    return `<div class="obd-meta">${_obEsc([o.clause ? i18t('obd_clause', { n: o.clause }) : '', i18t(GROUPS.find(g => g[0] === k)[1])].filter(Boolean).join(' · '))}</div>
      <h4 class="obd-ih">${_obEsc(o.desc || '')}</h4>
      ${o.quote ? `<blockquote class="obd-quote">&ldquo;${_obEsc(o.quote)}&rdquo;</blockquote>` : ''}
      <dl class="obd-facts">
        <dt>${_obEsc(i18t('obd_whose'))}</dt><dd><span class="obd-switch" role="group">${(place ? ['us', 'them', 'unsure'] : ['us', 'them']).map(x => `<button type="button" data-obd-whose="${x}" aria-pressed="${w === x}"${d ? ' disabled' : ''}>${_obEsc(obWhoseBtn(x))}</button>`).join('')}</span>${w === 'unsure' && !place ? ` <span class="obd-ns">${_obEsc(i18t('obd_not_sure'))}</span>` : ''}</dd>
        <dt>${_obEsc(i18t('ob_due_date'))}</dt><dd>${_obEsc(o.due ? obDeskDay(o.due) : (k === 'event' ? i18t('obd_when_event') : k === 'standing' ? i18t('obd_when_always') : '—'))}</dd>
        <dt>${_obEsc(i18t('ob_recurring'))}</dt><dd>${_obEsc(o.recurring && o.recurring !== 'none' ? obRecurLabel(o.recurring) : '—')}</dd>
        ${obligationMoneyVisible() ? /* hidden money is not drawn at all (f259) */`<dt>${_obEsc(i18t('obd_amount'))}</dt><dd>${_obEsc(amt)}</dd>` : ''}
        <dt>${_obEsc(i18t('obd_document'))}</dt><dd>${_obEsc(o.doc === true ? i18t('obd_doc_yes') : o.doc === false ? i18t('obd_doc_no') : '—')}</dd>
        ${place ? `<dt>${_obEsc(i18t('obn_reminder'))}</dt><dd>${_obEsc(i18t('obn_reminder_v'))}</dd>` : ''}
      </dl>
      ${both ? `<p class="obd-note">${_obEsc(i18t('obd_both_line'))}</p>` : ''}
      ${o.why ? `<p class="obd-why">${_obEsc(i18t('obd_why', { g: i18t(GROUPS.find(g => g[0] === k)[1]).toLowerCase(), why: o.why }))}</p>` : ''}
      ${acts}`;
  };
  const footCount = () => { const t = obReviewTally(c, found); return i18t('obd_foot', { left: t.left, added: t.added, skipped: t.skipped }); };
  const filtersHtml = () => { const n = counts();
    return [['all', 'obd_f_all'], ['dated', 'obd_f_dated'], ['event', 'obd_f_event'], ['standing', 'obd_f_standing'], ['already', 'obd_f_already']]
      .filter(([k]) => k === 'all' || n[k]).map(([k, w]) => `<button type="button" data-obd-filter="${k}" aria-pressed="${filter === k}">${_obEsc(i18t(w))} <span>${n[k]}</span></button>`).join(''); };
  const leftN = () => obReviewTally(c, found).left;
  openModal(`
    <div class="obd" id="obd">
      ${place ? `<div class="obd-top is-nl"><span class="obd-jdot" aria-hidden="true"></span><p class="obd-sub">${_obEsc(i18tn('obn_found', found.length, { n: found.length, name: c.name || '' }))}</p></div>` : `<div class="obd-top"><div class="flex items-center gap-2"><span class="text-gold-600">${icon('sparkle','w-4 h-4')}</span>
        <h3 class="obd-title">${i18t('ob_proposed')}</h3></div>
        <p class="obd-sub">${_obEsc(i18tn('obd_sub', found.length, { n: found.length }))}</p></div>`}
      <div class="obd-filters" role="group" id="obd-filters">${filtersHtml()}</div>
      <div class="obd-grid"><div class="obd-list scroll-thin" id="obd-list">${listHtml()}</div><div class="obd-item" id="obd-item">${itemHtml()}</div></div>
      <div class="obd-foot"><span class="obd-count" id="obd-count">${_obEsc(footCount())}</span><span class="obd-sp"></span>
        <button id="or-cancel" class="ui-btn">${i18t('obd_close')}</button>
        <button id="obd-all" class="ui-btn">${_obEsc(i18tn('obd_add_all', leftN(), { n: leftN() }))}</button>
        ${''/* THE BUTTON COUNTS WHAT WILL ACTUALLY BE ADDED. Its LABEL is
               written by obPaintAdd and never here — one painter. */}
        <button id="or-add" class="ui-btn ui-btn-primary"></button>
      </div>
    </div>`, (() => {
      /* THE MIDDLE (owner, 21 Oct 2026): beside the Dossier the review stands where the paper was, not as a pop-up */
      const mid = typeof pdMidMay === 'function' && pdMidMay();
      /* the new look's Obligations page (round 5): the desk stands where the list stands, under its tabs, the panel beside */
      if (place) return { maxWidth: 'none', label: i18t('ob_proposed'), page: { below: place.below, beside: place.beside, bare: true },
        onClose: () => { if (typeof place.onClose === 'function') place.onClose(); } };
      return mid ? { maxWidth: 'none', label: i18t('ob_proposed'), page: pdMidPage(i18t('ob_proposed')), onClose: () => { if (typeof pdMidOff === 'function') pdMidOff(); } }
        : { maxWidth: '920px', label: i18t('ob_proposed') };
    })());
  if (typeof pdMidMay === 'function' && typeof pdMidOn === 'function' && document.querySelector('#modal-root [data-dlg-page], #modal-under [data-dlg-page]')) pdMidOn('obs:' + c.id);
  const modal = document.getElementById('modal-root');
  const obPicks = () => Array.prototype.slice.call(
    document.querySelectorAll('#modal-root [data-ob-pick]'));
  /* ---- THE COUNT FOLLOWS THE TICKS, LIVE (owner-reported 1 Sep 2026) ----
     ONE PAINTER AND NO SECOND COPY: the label is not written into the markup
     above at all. Zero is two sentences (nothing new to add is a live Done;
     "tick to add" over fresh proposals is greyed, its label says what to do). */
  function obPaintAdd(){
    const btn = document.getElementById('or-add');
    if (!btn) return;
    const n = obPicks().filter(cb => cb.checked).length;
    btn.textContent = n
      ? i18tn('ob_add_n', n, { n })
      : i18t(fresh && leftN() ? 'ob_add_pick' : 'ob_add_none');
    btn.disabled = !n && fresh && leftN() > 0;
    const all = document.getElementById('obd-all');
    if (all){ const l = leftN(); all.textContent = i18tn('obd_add_all', l, { n: l }); all.disabled = !l; }
    const cnt = document.getElementById('obd-count'); if (cnt) cnt.textContent = footCount();
  }
  /* repaint the list and the item, keeping the ticks and the list's scroll */
  const repaint = () => {
    const ticked = new Set(obPicks().filter(cb => cb.checked).map(cb => cb.getAttribute('data-ob-pick')));
    const L = document.getElementById('obd-list'), top = L ? L.scrollTop : 0;
    if (L){ L.innerHTML = listHtml(); L.scrollTop = top; }
    obPicks().forEach(cb => { if (ticked.has(cb.getAttribute('data-ob-pick')) && !cb.disabled) cb.checked = true; });
    const I = document.getElementById('obd-item'); if (I) I.innerHTML = itemHtml();
    const F = document.getElementById('obd-filters'); if (F) F.innerHTML = filtersHtml();
    obPaintAdd();
  };
  obPaintAdd();
  if (back && back.top){ const L = document.getElementById('obd-list'); if (L) L.scrollTop = back.top; }
  /* the one writer an add goes through, asked again at the wall */
  const addOne = i => {
    const o = found[i];
    if (!o || obligationAlreadyOn(c, o)) return false;
    c.obligations = c.obligations || [];
    const w = whoseNow[i];
    const rec = { id: 'ob_' + Math.random().toString(36).slice(2, 8), desc: o.desc, due: o.due || '', recurring: o.recurring || 'none',
      assignee: '', status: 'open', quote: o.quote || '', party: w === 'them' ? 'theirs' : 'ours' };
    if (Number(o.amount) > 0) rec.amount = Number(o.amount);
    if (o.doc === true) rec.doc = {};
    if (o.clause) rec.clause = String(o.clause).slice(0, 20);
    c.obligations.push(rec);
    obReviewMark(c, o, 'added');
    if (trace[i] && window.aiTraceTaken) try { aiTraceTaken(c, trace[i]); } catch (_){ globalThis.hatiQuiet?.('obligations:addOne', _);}
    return true;
  };
  const settled = (n, skipped) => {
    if(n) logAudit(c,'Obligation',`Added ${n} obligation${n === 1 ? '' : 's'} from Jambo scan` + (skipped ? ` — ${skipped} already on the contract` : ''));
    persist(c); renderObligationsSection(c); obligationSurfacesChanged();
    if (window.roomPaintObligations) roomPaintObligations(c);
  };
  if (modal) modal.addEventListener('change', ev => {
    const t = ev.target;
    if (t && t.closest && t.closest('[data-obd-group]')){
      const k = t.getAttribute('data-obd-group');
      obPicks().forEach(cb => { const i = Number(cb.getAttribute('data-ob-pick')); if (!cb.disabled && obKindOf(found[i]) === k) cb.checked = t.checked; });
      obPaintAdd(); return;
    }
    if (t && t.closest && t.closest('[data-ob-pick]')) obPaintAdd();
  });
  function press(ev){
    const t = ev.target && ev.target.closest ? ev.target : null; if (!t || !t.closest('#obd')) return;
    const f = t.closest('[data-obd-filter]'); if (f){ filter = f.getAttribute('data-obd-filter'); repaint(); return; }
    const row = t.closest('[data-obd-sel]');
    if (row && !t.closest('[data-ob-pick]')){ sel = Number(row.getAttribute('data-obd-sel')); repaint(); return; }
    const ws = t.closest('[data-obd-whose]'); if (ws){ whoseNow[sel] = ws.getAttribute('data-obd-whose'); repaint(); return; }
    if (t.closest('[data-obd-add]')){ if (addOne(sel)){ settled(1, 0); toast(i18tn('ob_added_n', 1, { n: 1 }), 'ok'); } repaint(); return; }
    if (t.closest('[data-obd-skip]')){
      obReviewMark(c, found[sel], 'skipped');
      if (trace[sel] && window.aiTraceRefuse) try { aiTraceRefuse(c, trace[sel], i18t('ob_trace_untick')); } catch (_){ globalThis.hatiQuiet?.('obligations:press (3)', _);}
      persist(c); if (window.paintKtTriage && document.getElementById('kt-triage-slot')) try { paintKtTriage(c); } catch (_){ globalThis.hatiQuiet?.('obligations:press (4)', _);}
      const next = found.findIndex((o, i) => i !== sel && !decision(i)); if (next >= 0) sel = next;
      repaint(); return;
    }
    if (t.closest('[data-obd-undo]')){ obReviewMark(c, found[sel], null); persist(c); repaint(); return; }
    if (t.closest('[data-obd-go-tab]')){ closeModal(); if (window.roomGoTab) try { roomGoTab(c, 'oblig'); } catch (_){ globalThis.hatiQuiet?.('obligations:press (5)', _);} return; }
    if (t.closest('[data-obd-edit]')){
      /* EDIT BEFORE ADDING OPENS THE WINDOW YOU KNOW (O-33): the existing
         form, filled from Copilot's reading; "Back to the list" returns here
         on the same item. No second form. */
      const o = found[sel], at = sel, L0 = document.getElementById('obd-list');
      const back = { sel: at, filter, top: L0 ? L0.scrollTop : 0, place };
      openObligationForm(c, { desc: o.desc || '', due: o.due || '', recurring: o.recurring || 'none', assignee: '', quote: o.quote || '',
        amount: Number(o.amount) > 0 ? Number(o.amount) : '', party: whoseNow[at] === 'them' ? 'theirs' : 'ours', doc: o.doc === true ? {} : undefined },
        { saveLabel: i18t('obd_add_ob'), cancelLabel: i18t('obd_back'),
          onSaved: () => { obReviewMark(c, o, 'added'); if (trace[at] && window.aiTraceTaken) try { aiTraceTaken(c, trace[at]); } catch (_){ globalThis.hatiQuiet?.('obligations:onSaved (2)', _);} persist(c); openObligationsReview(c, found, back); },
          onCancel: () => { openObligationsReview(c, found, back); } });
      return;
    }
    if (t.closest('#obd-all')){
      /* "Add all" is the reader's press: it ticks what is left, then adds */
      obPicks().forEach(cb => { if (!cb.disabled) cb.checked = true; });
      document.getElementById('or-add').click(); return;
    }
  }
  if (modal) modal.addEventListener('click', press);
  document.getElementById('or-cancel').addEventListener('click', () => {
    if (window.paintKtTriage && document.getElementById('kt-triage-slot')) try { paintKtTriage(c); } catch (_){ globalThis.hatiQuiet?.('obligations:openObligationsReview (3)', _);}
    closeModal(); });
  document.getElementById('or-add').addEventListener('click', () => {
    let n = 0; const skipped = dupe.filter(d => d).length;
    obPicks().forEach(cb => { if (!cb.checked) return;
      /* ASKED AGAIN AT THE ADD: the wall, not the sign */
      if (addOne(Number(cb.getAttribute('data-ob-pick')))) n++; });
    if (n || skipped) settled(n, 0);
    if (!n && skipped) logAudit(c, 'Obligation', `Nothing added from Jambo scan — the ${skipped === 1 ? 'one it found is' : skipped + ' it found are'} already on the contract`);
    persist(c); closeModal(); renderObligationsSection(c);
    if (window.paintKtTriage && document.getElementById('kt-triage-slot')) try { paintKtTriage(c); } catch (_){ globalThis.hatiQuiet?.('obligations:openObligationsReview (4)', _);}
    /* AND IT SAYS SO OUT LOUD: 'ok' when something arrived, 'warn' when not */
    toast(n === 0
      ? (skipped ? i18t('ob_added_none_dupes', { d: skipped }) : i18t('ob_added_none'))
      : (skipped ? i18tn('ob_added_n_dupes', n, { n, d: skipped }) : i18tn('ob_added_n', n, { n })),
      n ? 'ok' : 'warn');
  });
}


/* ============================================================
   THE OBLIGATIONS TAB — a home of their own (owner-asked 29 Aug 2026, J-2.1)
   ============================================================
   *"i want to first understand how obligations work in HaTi. I am not sure I
   understand how I follow up on obligations per contract"*

   THEY HAD NO HOME. A contract's promises lived behind a card called CHECKS,
   which is about the things you run BEFORE sending a contract out — the
   playbook pass, the risk scan, the brief. An obligation is the opposite: it
   starts mattering the day the paper is signed and it outlives every one of
   those checks. So the reader who asked "how do I follow up per contract" was
   being sent to a card whose own name says it is somewhere else.

   IT IS A READING AND IT ADDS NO STORE, NO ROUTE AND NO FIELD. Every figure
   here is counted off `c.obligations`, which the record already carries and
   which survives the light contract list. Nothing in this phase writes.

   AND IT BORROWS EVERY READING. `obState` for open/overdue/done,
   `obligationDue` for the date, `obligationIsTheirs` for the side,
   `obligationOwner` for who has it, and `toggleObligation` for the one act. A
   second copy of "is this overdue" is how two screens come to disagree about
   one commitment — which is the whole reason this file has those functions.
   ============================================================ */
const _obEsc = s => String(s == null ? '' : s).replace(/[&<>"]/g,
  ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[ch]));

/* ---- WHO THE REMINDER WOULD ACTUALLY REACH ----
   THE SERVER'S `obligationRecipient` IS THE AUTHORITY and this is its browser
   twin: email first, then name, case-insensitively, and only where the member
   has an address to write to. The whole roster is in every browser already —
   the reviewer picker and the approval rules need it — so this needs no route.

   IT MUST STAY ONE READING. The Insights obligations page worked this out for
   itself when it was built; that copy now asks this function, because two
   answers to "will anybody be told" is exactly how a page comes to contradict
   the sweep that sends the mail.

   NULL IS A FACT, NOT A FAILURE. An obligation whose assignee resolves to
   nobody still gets ONE admin note on day one and then silence for ever — so
   the row says so, which is the cheapest fix in this whole job. */
function obligationReminderTo(o){
  const q = String((o && o.assignee) || '').trim().toLowerCase();
  if(!q) return null;
  let mem = [];
  try{ mem = (typeof window.getUsers === 'function') ? (getUsers() || []) : []; }catch(_){ globalThis.hatiQuiet?.('obligations:obligationReminderTo', _); mem = []; }
  const addressed = u => /.+@.+\..+/.test(String((u && u.email) || '').trim());
  const hit = mem.find(u => addressed(u) && String(u.email).trim().toLowerCase() === q)
    || mem.find(u => addressed(u) && String((u && u.name) || '').trim().toLowerCase() === q);
  return hit || null;
}
/* Is this the reader's own? Asked of the RESOLUTION above rather than of the
   assignee string, so "wanjiku@…" and "Wanjiku Kamau" are one person here
   exactly as they are one person to the sweep. */
function obligationIsMine(o){
  let me = null;
  try{ me = (typeof currentUser === 'function') ? currentUser() : null; }catch(_){ globalThis.hatiQuiet?.('obligations:obligationIsMine', _); me = null; }
  if(!me) return false;
  const to = obligationReminderTo(o);
  return !!(to && String(to.id) === String(me.id));
}
/* ---- WHO THE REMINDER WRITES TO, ASKED BY THE BELL (27 Sep 2026) ----
   Our promises (the server's runOurPromises) writes to the assignee where that
   is a member who can open the contract's stream, and ELSE TO THE CONTRACT'S
   OWNER — "the owner of the obligation" (owner-ruled). Their side keeps the
   assignee alone (runReminders). The bell asks this rather than
   obligationIsMine, so the row and the email reach the same person. The Mine
   filter on the Obligations page still reads the assignee. */
function obligationRemindsMe(o, c){
  let me = null;
  try{ me = (typeof currentUser === 'function') ? currentUser() : null; }catch(_){ globalThis.hatiQuiet?.('obligations:obligationRemindsMe', _); me = null; }
  if(!me) return false;
  const to = obligationReminderTo(o);
  if(to && (!c || typeof canAccessFolder !== 'function' || canAccessFolder(c.folder || '', to)))
    return String(to.id) === String(me.id);
  if(obligationIsTheirs(o) || !c || !c.owner) return false;
  /* The owner as the server reads it: the stored id first, the name second —
     never `_raisedBy`, which the email does not read. */
  const ow = c.owner;
  if(ow.id != null) return String(ow.id) === String(me.id);
  return !!ow.name && String(ow.name).trim().toLowerCase() === String(me.name || '').trim().toLowerCase();
}

/* ---- FOUR BANDS, AND EVERY OBLIGATION LANDS IN EXACTLY ONE ----
   Overdue · due this month · later · completed. The last branch is a catch-all,
   so a record in a shape nobody thought of is drawn rather than dropped.

   AN OBLIGATION WITH NO DATE READS AS 'later' and its row says "no date". It
   is not overdue — nothing can be — and burying it under "completed" would be
   a lie; the row is where that fact belongs, not a fifth band. */
/* ---- AND A FIFTH, FOR A STEP THAT IS SOMEBODY ELSE'S TURN (L-1) ----
   AFTER 'later' AND BEFORE 'done', which is a DEPARTURE FROM THE RENDER the
   owner approved — that drew it second, under Overdue. These bands are ordered
   by what needs you FIRST, and a step waiting on an earlier one needs nobody;
   put second it would sit above work that really is yours to do. It is still
   above 'done', because the money on it is outstanding and the promise is
   live. Said out loud rather than slipped in.

   IT IS ONLY EVER REACHED WITH A CONTRACT. obligationBand takes one now, and
   without it there is no chain to read, so every caller written before this
   answers exactly as it did — which is the whole migration story. */
const OBLIG_BANDS = [
  ['overdue', 'ob_band_overdue'],
  ['month',   'ob_band_month'],
  ['later',   'ob_band_later'],
  ['waiting', 'ob_band_waiting'],
  ['held',    'ob_band_held'],
  ['done',    'ob_band_done'],
];

/* ============================================================================
   THE PAYMENT CHAIN (L-1, owner-instructed 31 Aug 2026 off the before/after
   render: "Build based on your recommendation.")

   ONE NEW FIELD ON AN OBLIGATION — `after`, the id of the step it follows —
   and everything else here is a READING of it. Absent means not in a chain,
   which is every obligation on file today, so THERE IS NO MIGRATION and
   nothing already stored reads differently on any screen.

   WHAT IT BUYS, and the third is the one that matters: the steps draw in
   order; the money on them splits into promised against paid; and a step whose
   predecessor is unpaid STOPS BEING CHASED. Before this, HaTi would email a
   supplier about the commissioning payment on a plant purchase while the
   delivery payment was still outstanding.
   ========================================================================== */
const obligationAfter = o => { const v = String((o && o.after) || '').trim(); return v || null; };
/* The step this one follows, resolved against its OWN contract's list.
   NEVER ITSELF, and a pointer at a step that is not there answers null rather
   than blocking: deleting a step must not silently freeze everything after it,
   and the survivors read as unchained. */
function obligationPrev(o, c){
  const id = obligationAfter(o);
  if(!id) return null;
  /* BY ID AND NEVER BY IDENTITY. The worklist hands these readings a SPREAD
     COPY (`{...o, cid, ...}`), so `x !== o` is true of the row's own original
     and a self-reference would find ITSELF as its predecessor and block for
     ever. Every reading below matches on the id for the same reason. */
  const self = String((o && o.id) || '');
  if(id === self) return null;
  const list = (c && c.obligations) || [];
  return list.find(x => x && String(x.id) === id) || null;
}
/* BLOCKED = the step before it exists and is not done.
   THE DIRECT PREDECESSOR ONLY, and that is not a shortcut — it is what makes
   this safe. Step 4 waits on 3 and 3 waits on 2, so 4 stays blocked for as
   long as 3 is, WITH NO WALK AND THEREFORE NO CYCLE TO FALL INTO. A completed
   step never blocks anything, including itself. */
function obligationBlocked(o, c){
  if(!o || o.status === 'done') return false;
  const p = obligationPrev(o, c);
  return !!p && obState(p) !== 'done';
}
/* THE CHAIN THIS STEP SITS IN, in order, or [] where it is in none.
   Walks BACK to the head and then FORWARD, and both walks carry a seen-set —
   a record hand-edited into a loop must draw something rather than hang the
   contract's page. A chain of one is not a chain. */
function obligationChain(o, c){
  const list = (c && c.obligations) || [];
  if(!o || !list.length) return [];
  /* Start from the STORED object with this id, never the caller's copy, so a
     chain read off a worklist row is the same chain the contract's own tab
     draws — and an obligation with no id can be in no chain at all. */
  const self = String((o && o.id) || '');
  let head = self ? list.find(x => x && String(x.id) === self) : null;
  if(!head) return [];
  const back = new Set([self]);
  for(;;){
    const p = obligationPrev(head, c);
    const pid = p ? String(p.id || '') : '';
    if(!p || !pid || back.has(pid)) break;
    back.add(pid); head = p;
  }
  const out = [head], used = new Set([String(head.id || '')]);
  for(;;){
    const id = String((out[out.length - 1] || {}).id || '');
    if(!id) break;
    const next = list.find(x => x && !used.has(String(x.id || '')) && obligationAfter(x) === id);
    if(!next) break;
    out.push(next); used.add(String(next.id || ''));
  }
  return out.length > 1 ? out : [];
}
/* EVERY CHAIN ON A CONTRACT, AS A PARTITION. Two steps pointing at the same
   predecessor is branching, which this feature deliberately does not do — so
   the second one is left where it is rather than drawn in a chain it would
   also appear in twice. An obligation is in AT MOST ONE of these lists, and
   that is what lets the tab draw the chains and then the bands over what is
   left without anything appearing on the page twice. */
function obligationChains(c){
  const list = (c && c.obligations) || [];
  const out = [], placed = new Set();
  list.forEach(o => {
    const id = String((o && o.id) || '');
    if(!id || placed.has(id)) return;
    const ch = obligationChain(o, c);
    if(!ch.length || ch.some(x => placed.has(String(x.id || '')))) return;
    ch.forEach(x => placed.add(String(x.id || '')));
    out.push(ch);
  });
  return out;
}
/* "Step 2 of 4", for a row that is not being drawn inside its own chain — the
   worklist's, where there is no room to draw the chain itself. */
function obligationStepNo(o, c){
  const ch = obligationChain(o, c);
  if(!ch.length) return null;
  const id = String((o && o.id) || '');
  const i = ch.findIndex(x => String(x.id || '') === id);
  return i < 0 ? null : { n: i + 1, of: ch.length };
}
/* WHAT IS OWED AND WHAT HAS MOVED, over one contract's own currency. THE ONE
   ARITHMETIC behind the tab's money line, and the shape the worklist's foot
   fills in home currency. `paid` is not a new state: it is what completing a
   step already records, so no figure is ever entered twice and the two can
   never disagree. */
function obligationRoll(list){
  let committed = 0, paid = 0, outstanding = 0, overdue = 0;
  (list || []).forEach(o => {
    const n = obligationAmount(o);
    if(n === null) return;
    /* in whole cents (Rule 5) */
    committed = fxPlus(committed, n);
    if(obState(o) === 'done'){ paid = fxPlus(paid, n); return; }
    outstanding = fxPlus(outstanding, n);
    if(obState(o) === 'overdue') overdue = fxPlus(overdue, n);
  });
  return { committed, paid, outstanding, overdue };
}
/* ---- AN OBLIGATION CARRIES AN AMOUNT (J-5.2) ----
   It held a description, a due date, a cadence, an owner, a side and a
   completion record, and it could not hold a NUMBER — so "Second tranche —
   KES 4,000,000" was prose that could not be added up, charted or forecast.
   Disbursement tracking is the market's word for the thing this one missing
   field prevented.

   ONE FIELD, AND NO CURRENCY BESIDE IT. The currency is the CONTRACT'S,
   read through contractCurrency, and is shown as a fixed prefix — a second
   currency stored on the obligation is a second answer that can drift from
   the contract's own. One contract, one currency.

   BLANK BY DEFAULT AND NEVER ZERO. A zero is a figure somebody typed, and an
   obligation with no money on it must read as having none rather than as
   having nothing owed. An obligation saved without one carries no `amount`
   key at all, which is why every existing record draws identically. */
const obligationAmount = o => {
  const n = Number(o && o.amount);
  return (o && o.amount != null && o.amount !== '' && isFinite(n)) ? n : null;
};
const obligationHasAmount = o => obligationAmount(o) !== null;
/* A band's own sum, and the same function the foot total asks. Rows carrying
   no amount contribute nothing rather than a zero. */
const obligationBandTotal = rows => (rows || []).reduce((sum, r) => {
  const n = obligationAmount(r && r.o ? r.o : r);
  return n === null ? sum : fxPlus(sum, n);   /* in whole cents (Rule 5) */
}, 0);
/* Money obeys the product's existing permission, never a new rule of this
   feature's own. Read through `window`: this module draws on stages that do
   not carry the shell, and there the honest answer is that nothing is hidden. */
const obligationMoneyVisible = () => (typeof window.canViewValues === 'function') ? !!canViewValues() : true;
/* WHAT A FIGURE PRINTS. The contract's own currency, through the product's own
   short formatter, so an obligation and the contract it sits on can never be
   written in different money. */
function obligationMoneyText(n, c){
  if(n === null || n === undefined) return '';
  if(typeof window.fmtMoneyShortIn === 'function' && typeof window.contractCurrency === 'function')
    return fmtMoneyShortIn(n, contractCurrency(c));
  if(typeof window.fmtMoneyShort === 'function') return fmtMoneyShort(n);
  return String(n);
}
function obligationBand(o, c){
  const st = obState(o);
  if(st === 'done') return 'done';
  /* ---- WAITING OUTRANKS OVERDUE (L-1) ----
     A held-back step whose date has passed IS late by the calendar and is not
     late by anybody's fault — nobody could have done it. Banding it overdue
     would put work nobody may act on at the top of the page, which is the
     count-that-lies fault this whole job exists to close. `obState` is
     deliberately NOT changed: the calendar, the alerts window and every
     existing reading still see it as open or overdue by its own date.
     WITHOUT A CONTRACT THERE IS NO CHAIN TO READ, so a caller written before
     this answers exactly as it did. */
  if(c && obligationOnHold(o, c)) return 'held';
  if(c && obligationBlocked(o, c)) return 'waiting';
  if(st === 'overdue') return 'overdue';
  const due = obligationDue(o);
  if(!due) return 'later';
  /* ---- "SOON" IS THE NEXT 30 DAYS, NOT THE CALENDAR MONTH (the owner's list,
     27 Sep 2026) ----
     This band was the calendar month: at the month's end it covered a few
     days, and something due in five days sat under "Later" beside a 2029
     date. It is the wide pages' own cutoff now (OB_MONTH_DAYS, read through
     daysUntil exactly as obligationWindow reads it), and the heading says so.
     One reading, and BOTH narrow surfaces — the worklist and the contract's
     tab — and the phone's tab share it, so they move together. Copilot's
     "thisMonth" stays the calendar month its server twin answers (js/ai.js). */
  const d = (typeof daysUntil === 'function') ? daysUntil(due) : null;
  if(d == null || !isFinite(d)) return 'later';
  return (d >= 0 && d <= OB_MONTH_DAYS) ? 'month' : 'later';
}

/* ---- WHAT THE TAB SAYS ABOUT ITSELF ----
   The count is what is still OUTSTANDING, and it is AMBER ONLY WHEN SOMETHING
   IS OVERDUE. A count that is always coloured is a warning nobody reads — the
   sidebar's own rule, applied to a tab. */
/* ---- AND THE COUNT STOPPED LYING (L-1) ----
   "4 outstanding" over four tranches of which two were waiting their turn was
   the tab claiming four things needed somebody this month. `open` counts what
   can be ACTED ON; `waiting` is said beside it in its own words, so nothing is
   hidden — only correctly named. */
function obligationTabState(c){
  const obs = (c && c.obligations) || [];
  let open = 0, overdue = 0, waiting = 0;
  obs.forEach(o => {
    if(obState(o) === 'done') return;
    if(obligationWaits(o, c)){ waiting++; return; }
    open++; if(obState(o) === 'overdue') overdue++;
  });
  return { open, overdue, waiting, total: obs.length };
}

/* ---- THE PANE ----
   ONE FULL-WIDTH CARD, laid out like the History tab rather than like Key
   terms: this is a worklist and not a document, so it wants the width and it
   wants rows ruled edge to edge. */
function roomObligationsHtml(c){
  const obs = (c && c.obligations) || [];
  const editable = (typeof canEdit === 'function') ? canEdit() : false;
  const st = obligationTabState(c);
  const rows = obs.map((o, i) => ({ o, i, band: obligationBand(o, c) }));
  const money = obligationMoneyVisible();

  /* "0 outstanding" over an empty state that already says nothing is tracked is
     the same fact printed twice, and the second printing is the one that reads
     like a fault. The acts stay: they are the way in. */
  /* ---- ONE MONEY LINE, IN THE HEAD (L-2) ----
     Committed against paid, and it goes HERE rather than into a card of its
     own: the head already carries the counts, so this is the cheapest channel
     that carries the fact and it costs the page no height. Drawn only where
     the reader may see money AND there is money to state — a line reading
     "0 paid of 0" is furniture. */
  /* ---- AND IT IS NEVER NETTED (the owner's list, 27 Sep 2026) ----
     "paid X of Y" added money we owe to money owed to us. The wide tab's own
     reading says each direction apart (obMoneyWords, in this contract's own
     currency); a direction with nothing in it is not said. */
  const mw = money ? obMoneyWords(obs, c) : null;
  const moneyLine = (mw && mw.text)
    ? `<span class="obt-paid">${_obEsc(_obCap(mw.text))}</span>` : '';
  const head = `<div class="obt-head">
      ${obs.length ? `<span class="obt-cap">${_obEsc(i18tn('ob_head_open', st.open, { n: st.open }))}</span>` : ''}
      ${st.overdue ? `<span class="obt-over">${_obEsc(i18tn('ob_head_overdue', st.overdue, { n: st.overdue }))}</span>` : ''}
      ${st.waiting ? `<span class="obt-wait">${_obEsc(i18tn('ob_head_waiting', st.waiting, { n: st.waiting }))}</span>` : ''}
      ${moneyLine}
      ${editable ? `<span class="obt-acts">
        <button type="button" id="obt-add" class="ui-btn">${_obEsc(i18t('ob_add'))}</button>
        ${obFindDoorHtml(c, obFindWord(c))}
      </span>` : ''}
    </div>`;

  if(!obs.length)
    return head + `<div class="obt-empty">${_obEsc(i18t('ob_none_tracked'))}</div>`;

  /* THE ROW. State as a dot in its own tone, the promise, then who has it and
     when it falls due — and the acts at the right wall, which is the shape
     every list in this product uses. */
  const row = r => {
    const { o, i } = r;
    const s = obState(o);
    const due = o.due ? String(o.due) : '';
    const theirs = obligationIsTheirs(o);
    /* NOBODY IS GOING TO BE TOLD, and it is said on the row it is true of.
       Only where a reminder could still matter: a completed obligation is
       nobody's to chase, and saying so there would be noise on the one band
       that needs none. */
    /* ONLY ON OURS (the owner's list, 27 Sep 2026): an obligation the other
       side owes always has an owner — them — and the tag read a missing
       colleague on every one of theirs. */
    const unowned = (!theirs && s !== 'done' && !obligationReminderTo(o))
      ? `<span class="obt-unowned" title="${_obEsc(i18t('ob_no_owner_title'))}">${_obEsc(i18t('ob_no_owner'))}</span>` : '';
    /* WHAT THE WIDE TAB SAYS ON THE ROW, SAID HERE TOO: when a document they
       must hold ends (obDocSay, the one reading the Overview asks), and that
       it was chased — and Chase itself on theirs, through the one act. */
    const doc = s === 'done' ? null : obDocSay(o);
    const chase = (editable && theirs && s !== 'done' && o.id)
      ? `<button type="button" data-obt-chase="${_obEsc(o.id)}">${_obEsc(i18t('ob_chase'))}</button>` : '';
    return `<div class="obt-row" data-obt-row="${_obEsc(o.id || '')}">
      <span class="obt-dot obt-dot-${s}" aria-hidden="true"></span>
      <div class="obt-body">
        <div class="obt-what">${_obEsc(o.desc || '')}</div>
        <div class="obt-meta">
          <span class="obt-side obt-side-${theirs ? 'them' : 'us'}">${_obEsc(theirs ? i18t('ob_side_theirs') : i18t('ob_side_ours'))}</span>
          <span>${_obEsc(obligationOwner(o, c))}</span>
          ${o.recurring && o.recurring !== 'none'
            ? `<span>${_obEsc(obRecurLabel(o.recurring))}</span>` : ''}
          ${unowned}
          ${doc ? `<span class="${doc.cls}">${_obEsc(doc.t)}</span>` : ''}
          ${s !== 'done' && o.chasedAt ? `<span>${_obEsc(i18t('ob_chased_short', { date: obDay(o.chasedAt) || o.chasedAt }))}</span>` : ''}
          ${s === 'done' && o.completedBy ? `<span>${_obEsc(i18t('ob_done_by', { who: o.completedBy }))}</span>` : ''}
        </div>
        ${s === 'done' && o.completedNote ? `<div class="obt-quote">${_obEsc(o.completedNote)}</div>` : ''}
        ${o.quote ? `<div class="obt-quote">&ldquo;${_obEsc(o.quote)}&rdquo;</div>` : ''}
      </div>
      ${''/* A COMPLETED ROW SAYS WHEN, and an older one says it does not know.
             Nothing is inferred for the obligations ticked off before this
             field existed: "completed" with no date is the truth they carry. */}
      ${''/* THE AMOUNT, right-aligned in tabular figures beside the date, and
             an em-dash where there is none. NOT DRAWN AT ALL for a reader
             without the money permission — the register's own convention, and
             the reason is that a column of dashes tells somebody a figure is
             being kept from them, which is a different message from "there is
             no figure". */}
      ${money ? `<span class="obt-amt${obligationHasAmount(o) ? '' : ' is-none'}">${
        obligationHasAmount(o) ? _obEsc(obligationMoneyText(obligationAmount(o), c)) : '&mdash;'}</span>` : ''}
      <span class="obt-due">${_obEsc(s === 'done'
        ? (o.completedAt ? (obDay(o.completedAt) || o.completedAt) : i18t('ob_done_unknown'))
        : (due ? (obDay(due) || due) : i18t('ob_no_date')))}</span>
      ${editable ? `<span class="obt-verbs">
        ${chase}
        <button type="button" data-obt-toggle="${i}">${_obEsc(o.status === 'done' ? i18t('ob_reopen') : i18t('ob_done'))}</button>
        <button type="button" data-obt-edit="${i}">${_obEsc(i18t('ob_edit'))}</button>
        <button type="button" data-obt-del="${i}" class="is-del">${_obEsc(i18t('ob_remove'))}</button>
      </span>` : ''}
    </div>`;
  };

  /* ---- THE CHAINS DRAW FIRST, IN ORDER, AND THE BANDS DRAW WHAT IS LEFT ----
     (L-2) A chained step is grouped by its ORDER rather than by its date,
     which is the whole point of the feature; the four bands underneath hold
     only what is in no chain and are otherwise exactly what they were.
     NOTHING IS DRAWN TWICE, and that is by construction rather than by care:
     obligationChains partitions, so a step is in at most one chain, and the
     band pass filters those ids out. */
  const chains = obligationChains(c);
  const inChain = new Set();
  chains.forEach(ch => ch.forEach(o => inChain.add(String(o.id || ''))));

  const chainHtml = chains.map(ch => {
    const chainMw = money ? obMoneyWords(ch, c) : null;
    let paid = 0, over = 0, wait = 0;
    /* a step of a deal on hold waits too, never overdue (obligationWaits; owner, 30 Nov 2026) */
    ch.forEach(o => { if(obState(o) === 'done') paid++;
      else if(obligationWaits(o, c)) wait++;
      else if(obState(o) === 'overdue') over++; });
    const head = `<div class="obt-chain-hd">
        <span class="t">${_obEsc(i18t('ob_chain'))}</span>
        <span class="s">${_obEsc(i18t('ob_chain_sub', { n: ch.length, paid, overdue: over, waiting: wait }))}</span>
        ${chainMw && chainMw.text ? `<i>${_obEsc(_obCap(chainMw.text))}</i>` : ''}
      </div>`;
    return head + ch.map((o, n) => {
      const i = obs.indexOf(o);
      const blocked = obligationBlocked(o, c);
      const onHold = !blocked && obligationOnHold(o, c);   /* its deal on hold: "On hold", never overdue (owner, 30 Nov 2026) */
      const done = obState(o) === 'done';
      /* THE STATE IN ONE WORD, AND THE ROW SAYS WHAT IT WAITS ON. Colour is
         never the only carrier here: a blocked step is set back, its
         connector is dashed AND its chip names the step it waits on. */
      /* "Paid", and the day stays in its own column beside it (the chip said
         "Paid 2026-08-14" next to the very same date — the owner's list,
         27 Sep 2026). */
      const chip = done
        ? `<span class="obt-chip is-done">${_obEsc(i18t('ob_roll_paid'))}</span>`
        : blocked
        ? `<span class="obt-chip is-wait">${_obEsc(i18t('ob_waiting_on', { n: n }))}</span>`
        : onHold
        ? `<span class="obt-chip is-wait">${_obEsc(i18t('ob_w_held'))}</span>`
        : obState(o) === 'overdue'
        ? `<span class="obt-chip is-over">${_obEsc(i18t('ob_band_overdue'))}</span>` : '';
      return `<div class="obt-step${done ? ' is-done' : ''}${blocked || onHold ? ' is-wait' : ''}${
          obState(o) === 'overdue' && !blocked && !onHold ? ' is-over' : ''}" data-obt-row="${_obEsc(o.id || '')}">
        <span class="obt-spine"><i class="obt-pip">${done ? '&#10003;' : (n + 1)}</i></span>
        <div class="obt-body">
          <div class="obt-what">${_obEsc(o.desc || '')}</div>
          <div class="obt-meta">
            <span class="obt-side obt-side-${obligationIsTheirs(o) ? 'them' : 'us'}">${
              _obEsc(obligationIsTheirs(o) ? i18t('ob_side_theirs') : i18t('ob_side_ours'))}</span>
            <span>${_obEsc(obligationOwner(o, c))}</span>
            <span>${_obEsc(i18t('ob_step_n', { n: n + 1, of: ch.length }))}</span>
            ${blocked ? `<span class="obt-quiet">${_obEsc(i18t('ob_waiting_note', { n: n }))}</span>` : ''}
          </div>
        </div>
        ${chip}
        ${money ? `<span class="obt-amt${obligationHasAmount(o) ? '' : ' is-none'}">${
          obligationHasAmount(o) ? _obEsc(obligationMoneyText(obligationAmount(o), c)) : '&mdash;'}</span>` : ''}
        <span class="obt-due">${_obEsc(done ? (o.completedAt ? (obDay(o.completedAt) || o.completedAt) : i18t('ob_done_unknown'))
          : (obligationDue(o) ? (obDay(obligationDue(o)) || obligationDue(o)) : i18t('ob_no_date')))}</span>
        ${editable && i >= 0 ? `<span class="obt-verbs">
          <button type="button" data-obt-toggle="${i}">${_obEsc(done ? i18t('ob_reopen') : i18t('ob_done'))}</button>
          <button type="button" data-obt-edit="${i}">${_obEsc(i18t('ob_edit'))}</button>
        </span>` : ''}
      </div>`;
    }).join('');
  }).join('');

  const bands = OBLIG_BANDS.map(([k, key]) => {
    const mine = rows.filter(r => r.band === k && !inChain.has(String(r.o.id || '')));
    /* A BAND WITH NOTHING IN IT DRAWS NOTHING — the change column's own rule.
       Four empty headings over an empty page is furniture. */
    if(!mine.length) return '';
    /* THE SUM RIDES THE HEADING THAT ALREADY CARRIES A COUNT — no new box, no
       new panel, no band. The cheapest channel that carries the fact. Drawn
       only where there is money in that band to sum. */
    const bandMw = money ? obMoneyWords(mine.map(r => r.o), c) : null;
    return `<div class="obt-band">${_obEsc(i18t(key))}<b>${mine.length}</b>${
      bandMw && bandMw.text ? `<i class="obt-bandsum">${_obEsc(_obCap(bandMw.text))}</i>` : ''}</div>`
      + mine.map(row).join('');
  }).join('');

  return head + chainHtml + bands;
}

/* Painted when the tab is selected, exactly as roomPaintHistory is: a contract
   nobody opens this tab on pays nothing for it. The handlers are bound HERE,
   where the markup is written, because this repaints on every completion and a
   listener bound elsewhere would be attached to nodes that have gone. */
/* A SECOND HOST (the one-page Home plan, stage 4, 14 Oct 2026): Home's Board
   draws this same tab for the contract on the paper. `at` is that host; absent,
   the room's own pane. Every repaint below stays in the host it was made in. */
function roomPaintObligations(c, at){
  const host = at || document.getElementById('ws-obligations-pane');
  if(!host || !c) return;
  host.setAttribute('data-ins-cid', String(c.id));
  /* ---- THE INSPECTOR WHERE THE WIDTH HOLDS IT (26 Sep 2026) ----
     The host is the room's card and carries its dress inline; the Inspector
     draws its own two cards (the list and the panel), so the host sheds the
     dress and fills the pane while the shape is drawn, and takes it back
     exactly as it was when the window is too narrow for it. The marker is
     what insWatchWidth reads to repaint on a width that crosses the line. */
  if(host.dataset.obtStyle == null) host.dataset.obtStyle = host.getAttribute('style') || '';
  host.setAttribute('data-ins-page', 'oblig');
  const INS = typeof window.insFits === 'function' && insFits() && typeof window.insPaintPanel === 'function';
  host.setAttribute('data-ins', INS ? '1' : '0');
  host.classList.toggle('is-ins', INS);
  if(INS){
    host.setAttribute('style', 'width:100%;min-height:0');
    /* A REPAINT KEEPS THE READER'S PLACE: this runs on every completion, and
       the list and the panel each scroll inside themselves. */
    const was = ['obt-scroll', 'obt-panel'].map(id => { const el = host.querySelector('#' + id); return el ? el.scrollTop : null; });
    roomObligationsInspector(c, host);
    ['obt-scroll', 'obt-panel'].forEach((id, n) => { const el = host.querySelector('#' + id); if(el && was[n] != null) el.scrollTop = was[n]; });
    return;
  }
  host.setAttribute('style', host.dataset.obtStyle);
  host.innerHTML = roomObligationsHtml(c);
  const obs = c.obligations || [];
  /* THROUGH THE ONE VERB. toggleObligation is what the calendar, the dashboard
     and the Checks panel all press; a second way to complete an obligation is
     the fault this rulebook opens by warning about. */
  /* COMPLETING ASKS TWO QUESTIONS; REOPENING ASKS NONE. The dialog exists to
     move the date back and to leave a reference — neither of which a reopen
     has anything to say about — and it presses the same verb either way. */
  host.querySelectorAll('[data-obt-toggle]').forEach(b => b.addEventListener('click', () => {
    const i = Number(b.getAttribute('data-obt-toggle'));
    const o = (c.obligations || [])[i];
    if(o && o.status !== 'done') openObligationDone(c, i);
    else toggleObligation(c, i, { from: 'obligations tab' });
  }));
  host.querySelectorAll('[data-obt-edit]').forEach(b => b.addEventListener('click', () => {
    const i = Number(b.getAttribute('data-obt-edit'));
    openObligationForm(c, { ...obs[i], _i: i });
  }));
  host.querySelectorAll('[data-obt-del]').forEach(b => b.addEventListener('click', () => {
    const i = Number(b.getAttribute('data-obt-del'));
    const o = obs[i];
    obs.splice(i, 1);
    if(o) logAudit(c, 'Obligation', `Removed: ${o.desc}`);
    persist(c);
    if(window.renderObligationsSection) renderObligationsSection(c);
    roomPaintObligations(c, host);
    obligationSurfacesChanged();
  }));
  /* CHASE, through the one act the worklist and the wide tab press. */
  host.querySelectorAll('[data-obt-chase]').forEach(b => b.addEventListener('click', () =>
    obligationChase(c.id, b.getAttribute('data-obt-chase'))));
  host.querySelector('#obt-add')?.addEventListener('click', () => openObligationForm(c));
  host.querySelector('#obt-find')?.addEventListener('click', () => runFindObligations(c));
}


/* ============================================================
   COMPLETION MEANS SOMETHING (owner-asked 29 Aug 2026, J-2.2)
   ============================================================
   An obligation had two states — open and done — and nothing else. So there
   was no answer to "was it done on time", and the Insights obligations page
   said so on its own data object (`canSeeCompletedOn:false`). And a QUARTERLY
   duty ticked off ended for ever: `recurring` was stored, printed on the row
   and read by nothing at all.

   SIX FIELDS AND NO MIGRATION. Every one of them is ABSENT on every record
   written before today, and absent means UNKNOWN — never guessed. The eleven
   obligations already ticked off keep exactly the truth they have: done, on a
   day nobody wrote down. An inference dressed as a record is the fault this
   codebase has a standing rule against.
   ============================================================ */

/* ---- WHEN THE NEXT ONE FALLS DUE ----
   ONE CADENCE STEP FROM THE ONE THAT WAS DUE, never from the day it was ticked
   off. A quarterly report due on the 1st is due on the 1st next quarter
   whether it was filed early or three weeks late, and dating the next instance
   from the completion would let a series drift a month a year.

   AND IF THAT DATE IS ALREADY PAST, IT IS ALREADY PAST. The next instance
   arrives overdue, which is true — somebody is behind — and it is what the
   reader needs to see. Skipping forward to the next date in the future would
   quietly erase a missed quarter.

   THE MONTH IS CLAMPED. Adding a month to 31 January in plain JavaScript gives
   3 March; the end of February is what a person means. */
function obligationNextDue(o){
  const due = obligationDue(o);
  const every = String((o && o.recurring) || 'none');
  if(!due || every === 'none' || !OBLIG_RECUR.some(r => r[0] === every)) return null;
  const d = new Date(due + 'T00:00:00');
  if(isNaN(d)) return null;
  const months = every === 'monthly' ? 1 : every === 'quarterly' ? 3 : every === 'annual' ? 12 : 0;
  if(!months) return null;
  const y = d.getFullYear(), m = d.getMonth(), day = d.getDate();
  const last = new Date(y, m + months + 1, 0).getDate();
  return isoDay(new Date(y, m + months, Math.min(day, last)));
}
/* An instance belongs to the duty it was minted from; the first one IS the
   duty, so it stands for itself. */
const obligationSeriesId = o => String((o && (o.seriesId || o.id)) || '');

/* ---- THE NEXT INSTANCE, BUILT BUT NOT FILED ----
   Returned rather than pushed, so the dialog can NAME IT BEFORE THE PRESS and
   the verb can file the same object it showed. Two functions building it would
   be two answers to what the next one looks like.

   ITS OWN ID IS LOAD-BEARING. The reminder sweep's dedupe key is
   `${contract}:ob:${o.id || due}:...`, so an instance minted without a fresh id
   inherits the previous one's dedupe rows and ITS REMINDERS NEVER FIRE —
   silently, which is the worst shape this could take. */
function obligationNextInstance(o){
  const due = obligationNextDue(o);
  if(!due) return null;
  return {
    id: 'ob_' + Math.abs(Date.now() + Math.floor(Math.random() * 1e6)).toString(36),
    seriesId: obligationSeriesId(o),
    desc: o.desc || '', due,
    recurring: o.recurring, party: obligationParty(o),
    assignee: obligationIsTheirs(o) ? '' : (o.assignee || ''),
    quote: o.quote || '', status: 'open',
  };
}

/* ---- THE ONE PLACE A COMPLETION IS WRITTEN ----
   Called by toggleObligation and by nothing else, so every surface — the tab,
   the Checks panel, the Calendar, the dashboard, the phone — records the same
   three facts in the same way.

   THE DATE IS A DAY, THROUGH THE NORMALISER, and it may be moved BACK but not
   forward: things are ticked off late, and a completion dated after today is a
   claim about work nobody has done yet. A wrong date makes the on-time figure
   a lie, which is the whole reason the field exists.

   REOPENING CLEARS IT. A record still carrying a completion date under a
   status of 'open' would be a contradiction the on-time figure would count. */
function obligationMarkDone(o, opts = {}){
  const today = isoDay(new Date());
  const asked = opts.at ? (window.dateOnly ? dateOnly(opts.at) : opts.at) : null;
  o.completedAt = (asked && asked <= today) ? asked : today;
  let by = '';
  try{ by = String(((typeof currentUser === 'function') && currentUser() || {}).name || ''); }catch(_){ globalThis.hatiQuiet?.('obligations:obligationMarkDone', _); by = ''; }
  o.completedBy = by;
  const note = String(opts.note || '').trim();
  if(note) o.completedNote = note.slice(0, OB_NOTE_MAX);
  else delete o.completedNote;
  return o;
}
const OB_NOTE_MAX = 200;
function obligationClearDone(o){
  delete o.completedAt; delete o.completedBy; delete o.completedNote;
  return o;
}
/* Was it done by the day it was due? NULL is the honest answer wherever
   either date is missing — which is every obligation completed before this
   phase, and every one that never carried a due date. The on-time figure
   counts only the ones that can answer. */
function obligationOnTime(o){
  const done = (o && o.completedAt) ? (window.dateOnly ? dateOnly(o.completedAt) : o.completedAt) : null;
  const due = obligationDue(o);
  if(!done || !due) return null;
  return done <= due;
}

/* ---- WHEN THIS CONTRACT WAS LAST READ FOR OBLIGATIONS ----
   "No obligations tracked" and "nobody has looked" were the same screen, and
   the Insights page reported that as one of its two blind spots by name. This
   is the fact that tells them apart, and it is stamped by the SCAN and by
   nothing else — a stamp written anywhere else would claim a reading that
   never happened.

   THE HASH IS OF THE WORDING THAT WAS READ, so a contract read and then
   renegotiated reads as read against text it no longer has. simhash64 is the
   product's own fingerprint and needs no new machinery; where it is absent
   (a stage without js/dedupe.js) the stamp keeps its DATE and carries no
   hash, which is a smaller fact rather than a wrong one. */
function obligationsReadStamp(c, text){
  if(!c) return null;
  /* A MOMENT, NOT A DAY (process review, 4 Oct 2026): a bare day read a
     change proposed later that same day as "the wording moved since" — see
     readingStale, which still answers an old day-only stamp honestly. */
  c.obligationsReadAt = new Date().toISOString();
  let h = null;
  try{ h = (typeof window.simhash64 === 'function') ? simhash64(String(text || '')) : null; }catch(_){ globalThis.hatiQuiet?.('obligations:obligationsReadStamp', _); h = null; }
  if(h) c.obligationsReadHash = String(h); else delete c.obligationsReadHash;
  return c.obligationsReadAt;
}

/* ---- THE DIALOG ----
   Two questions and one press. The date defaults to today and may be moved
   BACK; the note is optional and is one line of evidence — a filing number, a
   reference — rather than a second description.

   WHERE THE DUTY REPEATS IT NAMES THE NEXT ONE BEFORE THE PRESS, because
   opening a new instance is a thing that happens TO the reader's book and a
   product that does it silently is one that surprises them. */
function openObligationDone(c, i){
  const o = (c && c.obligations || [])[i];
  if(!o) return;
  if(typeof canEdit === 'function' && !canEdit()){ toast(i18t('ob_viewers_no_change'), 'err'); return; }
  const today = isoDay(new Date());
  const next = obligationNextInstance(o);
  /* THE ONE EDIT POP-UP, THE LEGORA WAY (owner's pick, 19 Nov 2026): the duty's name as the headline, two lines — the day
     it was done and a note — and, where it repeats, when the next one falls due. Every id is kept. */
  lgpOpen({ id: 'od-form', title: o.desc || i18t('ob_done_title'), sub: i18t('ob_done_title'),
    rows: [{ k: i18t('ob_done_when'), id: 'od-at', type: 'date', value: today },
      { k: i18t('ob_done_note'), id: 'od-note', type: 'area', ph: i18t('ob_done_note_ph'), max: OB_NOTE_MAX }],
    html: `<p class="lgp-sub" style="margin-top:8px">${_obEsc(i18t('ob_done_when_why'))}</p>${next ? `<p id="od-next" class="lgp-sub">${_obEsc(i18t('ob_done_next', { date: next.due }))}</p>` : ''}`,
    primary: { label: i18t('ob_done_go'), attr: 'id="od-go"' }, cancelAttr: 'data-lgp-close id="od-cancel"' });
  { const at = document.getElementById('od-at'); if (at) at.max = today; }
  document.getElementById('od-cancel')?.addEventListener('click', closeModal);
  document.getElementById('od-go')?.addEventListener('click', () => {
    const at = (document.getElementById('od-at') || {}).value || '';
    const note = (document.getElementById('od-note') || {}).value || '';
    closeModal();
    /* THROUGH THE ONE VERB. This dialog collects two answers and presses the
       same function the Calendar presses; it decides nothing of its own. */
    toggleObligation(c, i, { at, note, from: 'obligations tab' });
  });
}


/* ============================================================
   THE WORKLIST — every promise in the book (owner-asked 29 Aug 2026, J-2.3)
   ============================================================
   The Obligations tab answers "what does THIS contract commit us to". The
   question underneath it — *what is waiting on me this week, across everything*
   — had no screen at all: the Calendar answers "what falls in October", which
   is a different question and a worse one to work from.

   IT IS A TABLE OF OBLIGATIONS, NOT OF CONTRACTS, and that is the whole
   difference from the register. A contract with six late promises is one row
   there and six rows here, which is the shape of the morning.

   AND IT COUNTS NOTHING OF ITS OWN. `allObligations` is the one reading of the
   book, `obState` decides overdue, `obligationBand` decides which pile a row
   sits in — the SAME four the contract's own tab uses, so the two cannot
   disagree about what "due this month" means — and `toggleObligation` is the
   one verb. This file adds a page and no arithmetic.
   ============================================================ */
const OBW_KEY = 'hati.v1.obFilters';
/* Per sitting, in memory. A stored filter lands a reader on a narrowed page a
   week later with nothing on screen saying why — the register's own lesson,
   and this page has no saved-view machinery to say it with. */
let _obwF = null;
/* ---- ONE STATEMENT OF WHAT THIS PAGE SHOWS BY DEFAULT (M-6) ----
   Named rather than written into obwFilters, because "is anything narrowing
   this list?" has to be asked of the SAME answer the page opens on — and it is
   not simply "everything is set to All": the State filter opens on `open`,
   which is a cut, and a reading that compared against 'all' would report the
   page as filtered the moment it was drawn. */
const OBW_DEF = { whose:'all', state:'open', side:'all', folder:'all', due:'all' };
/* A REFRESH LANDS WHERE YOU WERE (Young, 28 Sep 2026): what this page keeps
   across a reload, read by placeSave and put back by placeResume (js/app.js)
   BEFORE the first paint. */
/* A REFRESH LANDS AT THE SAME SPOT: the filters, and (round 16) the row the
   reader chose and the weeks they opened or folded by hand */
function obwPlace(){
  const sel = (typeof window.insSelected === 'function') ? insSelected('obligations') : null;
  return { ...obwFilters(), _pick: sel || null, _wk: { all: _obwWeeksAll, open: [..._obwWeeksOpen], shut: [..._obwWeeksShut] }, _sort: typeof _obnSort === 'undefined' ? null : Object.assign({}, _obnSort) };
}
function obwPlacePut(p){
  if(!p) return;
  const { _pick, _wk, _sort, ...f } = p;
  _obwF = { ...OBW_DEF, ...f };
  /* the sort chosen on each tab (P-13 review) */
  if(_sort && typeof _sort === 'object' && typeof OBN_SORTS !== 'undefined') Object.keys(OBN_SORTS).forEach(k => { if(OBN_SORTS[k].includes(_sort[k])) _obnSort[k] = _sort[k]; });
  if(f.only && f.only.cid) _obwOneHold = true;   /* a refresh keeps one contract's narrowing */
  if(_wk){ obwWeeksAll(!!_wk.all); (_wk.open || []).forEach(k => _obwWeeksOpen.add(String(k))); (_wk.shut || []).forEach(k => _obwWeeksShut.add(String(k))); }
  if(_pick && typeof window.insSelect === 'function') insSelect('obligations', _pick);
}
const obwPlaceKeep = () => { if(typeof window.placeSave === 'function') placeSave(); };
function obwFilters(){
  if(!_obwF) _obwF = { ...OBW_DEF };
  return _obwF;
}
/* WHICH FILTERS ARE NARROWING THE LIST, as a list of their own names. Asked by
   the Clear button (which counts them and stands down at zero) and by each
   control (which wears the accent when it is the one doing the narrowing) — one
   reading, so the button and the controls cannot say different things. */
function obwNarrowing(f){
  f = f || obwFilters();
  return Object.keys(OBW_DEF).filter(k => String(f[k]) !== String(OBW_DEF[k]))
    .concat(obwOnly(f) ? ['only'] : [])
    .concat(obwWords(f) ? ['q'] : []);
}
/* ---- THE WORDS TYPED IN THE LIST HEAD'S BOX (Part 8, the Legora way, the
   owner's pick, 21 Oct 2026) ----
   ONE more cut in the one predicate, so the list, every tab's number, every
   filter's choices and the head's "N outstanding" all ask the same question.
   Held with the filters (`f.q`, per sitting, kept across a refresh by
   obwPlace like the rest); at rest there are none, so the default above
   stays the statement of what the page opens on, and a door that lands here
   (obwGoFiltered) states the whole set and so starts without words. A row
   matches on what it says — what is promised, the party, the reference,
   whose it is on our side, who finished it — and on its contract's name,
   which the row's second line carries on its hover. */
const obwWords = f => String((f && f.q) || '').trim().toLowerCase();
function obwSays(o, q){
  const c = o._c || null;
  let who = '';
  if(!obligationIsTheirs(o)){ try{ const m = obligationReminderTo(o); who = (m && m.name) || ''; }catch(_){ globalThis.hatiQuiet?.('obligations:obwSays', _); who = ''; } }
  const ref = (c && typeof window.contractRef === 'function') ? contractRef(c) : '';
  return [o.desc, o.cname || (c && c.name), o.counterparty || (c && c.counterparty), ref, o.cid, c && c.contractNo, who, o.completedBy]
    .map(x => String(x == null ? '' : x)).join(' ').toLowerCase().includes(q);
}
/* ---- A SET SENT HERE FROM ANOTHER SCREEN (28 Sep 2026) ----
   The Insights Reminder Line's figures are doors, and a door's number must
   match the list behind it: "34 will reach nobody" has no filter of its own
   here, so the door hands over the obligations it counted, keyed the list's
   own way (obKeyOf). The register's `only` (regShowOnly) is the pattern — one
   chip that is both the narrowing and the way out of it, and every control
   beside it still narrows within the set. Per sitting like every filter here;
   Clear takes it away. */
function obwOnly(f){
  const o = f && f.only;
  if(!o || !Array.isArray(o.keys)) return null;
  if(!o._set) Object.defineProperty(o, '_set', { value: new Set(o.keys), enumerable: false });
  return o;
}
/* ONE CONTRACT'S OBLIGATIONS ON THIS PAGE (owner, 15 Oct 2026: the
   contract's views went; "Obligations page, filtered"): a door that opened
   the Board's Obligations view of a contract lands here, narrowed to that
   contract by the `only` chip (its × is the way back to every contract). The
   page then draws THAT CONTRACT'S OWN TABLE — the builder the view drew
   (roomPaintObligations: its tabs, amounts, payment chain, Find / "Review N
   proposed" and panel) — so nothing the view carried is lost; its row is
   picked when the door carries one. */
function obOpenOnPage(cid, key){
  const c = window.getContract ? getContract(cid) : null; if(!c) return false;
  const keys = (c.obligations || []).map((o, i) => o ? obKeyOf(c.id, o, i) : null).filter(Boolean);
  const ref = (typeof contractRef === 'function') ? contractRef(c) : c.id;
  if(key){
    if(typeof window.insSelect === 'function') insSelect('oblig:' + c.id, String(key));
    const r = obtRowsOf(c).find(x => x._key === String(key));
    if(r && !obtPass(r, obtView(c.id))) _obtView[c.id] = r.st === 'done' ? 'done' : 'open';
  }
  _obwOneHold = true;
  obwGoFiltered({ state: 'all', only: { keys, label: ref + ' · ' + (c.name || ''), cid: String(c.id) } });
  _obwOneHold = false;
  return true;
}
let _obwOneHold = false;   // raised by obOpenOnPage for the one setView it makes
function obwOneEnd(){ if(_obwOneHold){ _obwOneHold = false; return; } const f = obwFilters(); if(f.only && f.only.cid) f.only = null; }
function obwPaintContract(host, c, f){
  _obwHeadFacts = ''; _obwHeadActs = '';
  obwPaintHead();
  host.innerHTML = `<div class="obw-one"><div class="obw-filters">${obwOnlyChipHtml(f)}</div><div id="obw-one-host"></div></div>`;
  host.querySelector('[data-obw-only-clear]')?.addEventListener('click', () => { f.only = null; obwRepaint(); });
  roomPaintObligations(c, host.querySelector('#obw-one-host'));
}
function obwOnlyChipHtml(f){
  const o = obwOnly(f);
  if(!o) return '';
  const x = typeof icon === 'function' ? icon('x', 'w-3.5 h-3.5') : '';
  return `<span class="obw-only" id="obw-only" title="${_obEsc(i18t('ob_rl_only_title'))}"><span class="obw-only-t" title="${_obEsc(o.label || '')}">${_obEsc(o.label || '')} · ${o.keys.length}</span><button type="button" data-obw-only-clear title="${_obEsc(i18t('ob_rl_only_clear'))}" aria-label="${_obEsc(i18t('ob_rl_only_clear'))}">${x}</button></span>`;
}
/* THE WORDS, ON THE PAGE THAT DRAWS NO BOX (below INS_MIN_W, the full table
   as before): words typed in the wide page's head keep narrowing here, so
   they are said, as a chip with its own ×, never a cut nobody can see */
function obwWordsChipHtml(f){
  const q = String((f && f.q) || '').trim();
  if(!q || !obwWords(f)) return '';
  const x = typeof icon === 'function' ? icon('x', 'w-3.5 h-3.5') : '';
  const what = '\u201c' + q + '\u201d', rm = i18t('lh_remove', { what });
  return `<span class="obw-only obw-words" title="${_obEsc(i18t('lh_box_label'))}"><span class="obw-only-t">${_obEsc(what)}</span><button type="button" data-obw-q-clear title="${_obEsc(rm)}" aria-label="${_obEsc(rm)}">${x}</button></span>`;
}
const OBW_STATE = [['open','ob_f_state_open'],['overdue','ob_f_state_over'],['waiting','ob_f_state_waiting'],
  ['done','ob_f_state_done'],['all','ob_f_state_all']];
const OBW_WHOSE = [['all','ob_f_whose_all'],['mine','ob_f_whose_mine'],['none','ob_f_whose_none']];
const OBW_SIDE  = [['all','ob_f_side_all'],['ours','ob_side_ours'],['theirs','ob_side_theirs']];
const OBW_DUE   = [['all','ob_f_due_all'],['7','ob_f_due_7'],['30','ob_f_due_30'],['90','ob_f_due_90']];

/* THE ONE POPULATION, AND EVERY FILTER NARROWS IT. Read off allObligations —
   which carries the contract's id, name and counterparty on each row, so a
   list spanning contracts can name who owes a "theirs" without looking the
   contract up again and cannot name the wrong one. */
/* ---- THE BOOK, READ ONCE PER PAINT (26 Sep 2026) ----
   Every live, in-scope obligation with its contract riding along and its
   readings made once: the state, the band, the window. It replaced a walk that
   looked every row's contract up in the whole book twice — at three thousand
   contracts that is millions of comparisons for one paint, and the Inspector
   asks this for every view's count. Iterated in the book's own order, so a
   caller that sorts gets exactly the order it always got. */
function obwBook(){
  /* ONE LOOK-UP PER CONTRACT, NOT PER ROW (the performance audit's lesson):
     the live, in-scope contracts are put in a map once, and every row finds
     its record there. */
  const live = new Map();
  (state.contracts || []).forEach(c => {
    if(c && c.status !== 'Declined' && !c.archived && (!window.canAccessFolder || canAccessFolder(c.folder)))
      live.set(c.id, c);
  });
  /* `_i` is where the row sits on its contract, for an obligation old enough
     to carry no id. allObligations walks each contract's list in order, so a
     count per contract IS that index. */
  const at = new Map();
  const out = [];
  allObligations().forEach(o => {
    const i = at.get(o.cid) || 0; at.set(o.cid, i + 1);
    const c = live.get(o.cid);
    if(!c) return;
    const due = obligationDue(o);
    /* THE CONTRACT RIDES ALONG (J-5.2). An amount is stated in the CONTRACT'S
       own currency and converted through the CONTRACT'S own record, so this
       page needs the record rather than the id. Underscored because it is
       transport: nothing writes it back, and it is stripped by the spread
       every consumer already does. */
    out.push({ ...o, st: obState(o), band: obligationBand(o, c), win: obligationWindow(o, c),
      _c: c, _i: i, days: due ? daysUntil(due) : null });
  });
  return out;
}
/* EVERY FILTER, AS ONE PREDICATE, so the list, each view's count and the
   door that narrows to a view ask one question. */
function obwPass(o, f){
  const only = obwOnly(f);
  if(only && !only._set.has(obKeyOf(o.cid, o, o._i))) return false;
  if(f.state === 'open' && o.st === 'done') return false;
  /* OUTSTANDING IS WHAT SOMEBODY COULD DO (round 16 as drawn: All 15 =
     Outstanding 11 + Waiting on a step 1 + Completed 3). A step held back by
     an earlier one is its own tab, not outstanding — as the contract's tab
     already counts it apart. A door that narrows to its own keys
     keeps every one it counted (the number on a door matches its list). */
  if(f.state === 'open' && !only && (o.band === 'waiting' || o.band === 'held')) return false;
  /* OVERDUE MEANS LATE WORK SOMEBODY COULD HAVE DONE (26 Sep 2026). It asked
     obState, so a step held back by an earlier one — late by the calendar and
     by nobody's fault — was counted overdue here while the sidebar's own door
     (obligationsDoorCount) and the group heading below both called it
     waiting: a door reading 1 opened a list of 2. The window is the reading
     both of those already agree with. */
  if(f.state === 'overdue' && o.win !== 'overdue') return false;
  if(f.state === 'done' && o.st !== 'done') return false;
  /* ---- ONE MORE OPTION IN A CONTROL THAT IS ALREADY THERE (L-3) ----
     "What is held up across the whole book?" had no answer and needed no
     new page to get one. Read off the BAND rather than re-deriving it, so
     the cut and the heading it lands under cannot disagree. */
  if(f.state === 'waiting' && o.band !== 'waiting') return false;
  if(f.side === 'ours' && obligationIsTheirs(o)) return false;
  if(f.side === 'theirs' && !obligationIsTheirs(o)) return false;
  if(f.whose === 'mine' && !obligationIsMine(o)) return false;
  /* NOBODY OWNS IT IS A FACT ABOUT OUR SIDE (26 Sep 2026, the owner's
     drawing). An obligation of theirs has no owner here by design — nobody on
     our side owes it — so counting it under "Nobody owns it" filled the cut
     with rows nobody could give an owner to. */
  if(f.whose === 'none' && (obligationIsTheirs(o) || !!obligationReminderTo(o))) return false;
  if(f.folder !== 'all' && !(o._c && o._c.folder === f.folder)) return false;
  if(f.due !== 'all'){
    /* A DATELESS OBLIGATION IS NOT IN A DUE WINDOW. Nothing is ever sent
       about one and no window can contain it; dropping it here is what
       makes "due in 7 days" mean the same thing on this page as it does
       in the bell. */
    if(o.days == null || o.days > Number(f.due)) return false;
  }
  /* the words typed in the list head's box (obwSays, above) */
  if(f.q && obwWords(f) && !obwSays(o, obwWords(f))) return false;
  return true;
}
function obwRows(f){
  f = f || obwFilters();
  return obwBook()
    .filter(o => obwPass(o, f))
    .sort((a, b) => {
      const r = OBLIG_BANDS.findIndex(x => x[0] === a.band) - OBLIG_BANDS.findIndex(x => x[0] === b.band);
      if(r) return r;
      if(a.days == null) return 1; if(b.days == null) return -1;
      return a.days - b.days;
    });
}
/* What the sidebar's own count says: how much is LATE across the book. Amber,
   like every other count that means work owed, and hidden at zero. */
function obligationsDoorCount(){
  /* THROUGH openObligations, which is the ONE reading of what is still
     outstanding across the book — it drops Declined and archived contracts
     itself. Counting off allObligations instead would put a dead deal's
     promises on the sidebar, which is the reading this page and the alerts
     panel both already refuse. */
  /* AND A HELD-BACK STEP IS NOT LATE WORK (L-1). The door's own rule is that
     its number matches the list behind it, and the worklist now bands a
     blocked step apart from the overdue ones. A number counting work nobody
     may do is the fault this feature exists to remove. */
  try{
    const byId = new Map((state.contracts || []).map(c => [c.id, c]));
    return openObligations().filter(o => obligationLateNow(o, byId.get(o.cid) || null)).length;
  }
  catch(_){ globalThis.hatiQuiet?.('obligations:obligationsDoorCount', _); return 0; }
}

/* ---- A DOOR NARROWS TO WHAT ITS OWN NUMBER COUNTED ----
   Home's card counts the dated obligations due inside thirty days and the
   sidebar counts what is LATE, and both landed on this page at its default
   narrowing — every open obligation, dated or not, at any horizon. So a card
   reading 2 opened a list of 4, and a door reading 1 opened the same 4. The
   standing rule is that the number on a door matches the list behind it.

   IT IS ALSO WHAT RESETS THE PAGE. `_obwF` is per sitting and was never
   cleared on arrival, so a named door could land a reader on whatever
   narrowing they had left behind an hour earlier with nothing saying why.
   Every door goes through here and states the whole set, so there is nothing
   stale to inherit. */
function obwGoFiltered(patch){
  _obwF = { whose:'all', state:'open', side:'all', folder:'all', due:'all', ...(patch || {}) };
  /* THE NEW LOOK'S PAGE (obnRender) READS ITS OWN PILLS (16 Nov 2026, #762): a door asking for the late ones
     lands on Late, one asking for their side or ours on that choice, and a fresh landing starts unsearched */
  const p = patch || {};
  _obnTab = 'open';   /* We owe · They owe (19 Nov 2026): Next 30 days leads with what is late, both sides */
  _obnWho = (p.side === 'ours' || p.side === 'theirs') ? p.side : 'all';
  _obnQ = '';
  /* THE NEW LOOK'S CHIPS SAY WHAT THE DOOR ASKED (Deep Check R25-2): the page draws its own chips (_obnF), so a door
     states them whole — Late for a door that counted what is late (the Board's Duties overdue, the sidebar badge),
     Whose for one about a side, nothing left over from an earlier visit; a set handed over (`only`: Explorer's reminder
     line, Jambo) narrows the list under its own chip (obnPassF), on the first tab that holds any of it */
  _obnF = { who: (p.side === 'ours' || p.side === 'theirs') ? p.side : 'all', cid: 'all', st: p.state === 'overdue' ? 'late' : 'all', rem: 'all' };
  { const o = obwOnly(_obwF); if(o && !o.cid){ let rows = []; try{ rows = obnRows().filter(r => o._set.has(r._key)); }catch(_){ globalThis.hatiQuiet?.('obligations:obwGoFiltered', _); rows = []; }
      const tab = ['open', 'later', 'done'].find(k => rows.some(r => obnTwoTabOf(r) === k)); if(tab) _obnTab = tab; } }
  if(typeof setView === 'function') setView('obligations');
  else renderObligationsList();
}
/* ---- A CONTROL THAT IS NARROWING THE LIST SAYS SO (M-6) ----
   (owner-reported 31 Aug 2026: *"it is never clear if there is a filter on so
   you can click clear."*)

   The register settled this question on 25 Aug — an active filter takes
   `--accent-ink`, and the accent is kept for the active one alone — so this
   page takes that answer rather than inventing a second vocabulary. `is-on` is
   set against OBW_DEF, never against 'all', because State opens on a cut.

   ONE more thing on the same row answers it too: the Clear button counts them,
   so the reader learns BOTH which control is narrowing and how many are. */
function obwSelect(id, opts, cur){
  const on = String(cur) !== String(OBW_DEF[id]);
  return `<label class="obw-f${on ? ' is-on' : ''}"><span>${_obEsc(i18t('ob_f_' + id))}</span>
    <select data-obw-f="${id}">${opts.map(([k, key]) =>
      `<option value="${k}"${k === cur ? ' selected' : ''}>${_obEsc(i18t(key))}</option>`).join('')}</select></label>`;
}

/* ---- A FILTER MAY NOT THROW THE READER TO THE TOP ----
   The standing rule: a press that NAVIGATES may land at the top; a press that
   FILTERS, PAGES, SORTS or TOGGLES may not move the reader's place. This page
   replaces `#content` wholesale and is not on VIEW_OWNS_HEIGHT, so the shell's
   own scroller is what scrolls it — the markup goes, the height collapses to
   zero, the browser clamps scrollTop, and the reader is at the top of a list
   they were halfway down. `keepScroll` exists for exactly this and is
   published; the funnel is here so every press that merely re-reads the same
   page arrives at it, which is what the rule needs to hold. */
function obwRepaint(){
  if(typeof keepScroll === 'function') keepScroll(() => renderObligationsList());
  else renderObligationsList();
}
function renderObligationsList(){
  const host = document.getElementById('content');
  if(!host) return;
  /* one contract asked for: its own table (obOpenOnPage) */
  { const fo = obwOnly(obwFilters()); const one = fo && fo.cid && window.getContract ? getContract(fo.cid) : null;
    /* the new look has no narrowed page: one contract asked for lands on its paper's Obligations face, the scope let go */
    if(one && typeof window.pd2ObGo === 'function' && typeof window.newLookOn === 'function' && newLookOn() && typeof insFits === 'function' && insFits()){ obwFilters().only = null; if(pd2ObGo(one.id)) return; }
    if(one){ obwPaintContract(host, one, obwFilters()); return; } }
  /* THE INSPECTOR WHERE THE WIDTH HOLDS IT (26 Sep 2026). Below INS_MIN_W the
     table below is drawn exactly as before, because a panel squeezed beside a
     list too narrow for its columns cuts both. */
  if(typeof window.insFits === 'function' && insFits() && typeof window.insPaintPanel === 'function'){
    /* the new look draws the page as drawn (round 5); the old look is unchanged */
    if(typeof window.newLookOn === 'function' && newLookOn()){ obnRender(host); return; }
    renderObligationsInspector(host);
    return;
  }
  _obwHeadFacts = ''; _obwHeadActs = '';
  obwPaintHead();
  const f = obwFilters();
  const rows = obwRows(f);
  const folders = (window.visibleFolders ? visibleFolders() : (window.FOLDERS || []));
  const narrowing = obwNarrowing(f);
  /* THE THREE COUNTS THE HEAD PRINTS, AND THEY DO NOT OVERLAP (L-3).
     `late` is what is overdue AND actionable — a held-back step whose date has
     passed is counted as waiting, never as late, which is the same reading the
     bands below use and the same one the sidebar's door now counts. */
  const late = rows.filter(r => r.st === 'overdue' && !(r.band === 'waiting' || r.band === 'held')).length;
  const held = rows.filter(r => r.band === 'waiting').length;
  const open = rows.filter(r => r.st !== 'done' && !(r.band === 'waiting' || r.band === 'held')).length;

  const row = o => {
    const theirs = obligationIsTheirs(o);
    const step = obligationStepNo(o, o._c);
    /* ONLY ON OURS — see the contract's tab (the owner's list, 27 Sep 2026). */
    const unowned = (!theirs && o.st !== 'done' && !obligationReminderTo(o))
      ? `<span class="obt-unowned" title="${_obEsc(i18t('ob_no_owner_title'))}">${_obEsc(i18t('ob_no_owner'))}</span>` : '';
    /* CHASING IS ONE ACT ON A THEIRS OBLIGATION and is drawn nowhere else: on
       ours there is nobody to chase, and on a finished one there is nothing to
       chase about. A verb that cannot work is not drawn. */
    const chase = (theirs && o.st !== 'done' && (typeof canEdit !== 'function' || canEdit()))
      ? `<button type="button" data-obw-chase="${_obEsc(o.id)}" data-obw-cid="${_obEsc(o.cid)}">${_obEsc(i18t('ob_chase'))}</button>` : '';
    const okey = obKeyOf(o.cid, o, o._i);
    return `<tr data-obw-row="${_obEsc(o.id)}" data-obw-cid="${_obEsc(o.cid)}" data-obw-key="${_obEsc(okey)}">
      ${''/* ---- A CHAINED ROW NAMES ITS PLACE (L-3) ----
             There is no room to draw the chain itself here, so the row says
             where in one it sits — and a held-back row says what it waits on,
             which is why it is in the band it is in. Both read through the ONE
             chain reading; this page derives nothing of its own. */}
      ${''/* ---- THE OBLIGATION IS CLAMPED, AND IT IS THE DOOR (M-6) ----
             (owner-reported 31 Aug 2026: *"the overdue column needs to be the
             same size in every line therefore shorten the obligation. User can
             click the obligation and it takes them to the contract in
             question's obligation page for the full writing."*)

             A clause read out of a charter can run to forty words, and this
             column let it wrap to six lines — so the row was six lines tall,
             every row a different height, and the date beside it sat at the top
             of whatever height its own row happened to be. Clamped to TWO, so
             every row is one height and the date column holds one vertical.

             NOTHING IS HIDDEN SILENTLY: the whole wording is on the row's own
             title, and one press away in full on the contract's own tab — which
             is where the press has always gone and which nothing on the row
             said. The description carries the underline on hover now, so the
             door the row has always been is visible.

             THE DOT MOVED OUT OF THE TEXT FLOW into a flex row beside it: as an
             inline-block inside a clamped box it would have counted as one of
             the two lines. */}
      <td class="obw-c"><span class="obw-cw">
        <span class="obw-dot obt-dot obt-dot-${(o.band === 'waiting' || o.band === 'held') ? 'wait' : o.st}"></span>
        <span class="obw-txt">
          <span class="obw-what${(o.band === 'waiting' || o.band === 'held') ? ' is-wait' : ''}"
            title="${_obEsc(o.desc || '')}">${_obEsc(o.desc || '')}</span>
          <span class="obw-meta">${o.cname ? _obEsc(o.cname) : (window.refHtml ? refHtml(o._c || o.cid) : _obEsc(o.cid))} &middot; ${window.refHtml ? refHtml(o._c || o.cid) : _obEsc(o.cid)}${
            step ? ' &middot; ' + _obEsc(i18t('ob_step_n', { n: step.n, of: step.of })) : ''}${
            o.band === 'waiting' && step ? ' &middot; ' + _obEsc(i18t('ob_waiting_on', { n: step.n - 1 })) : ''}</span>
        </span></span></td>
      <td class="obw-side"><span class="obt-side obt-side-${theirs ? 'them' : 'us'}">${
        _obEsc(theirs ? i18t('ob_side_theirs') : i18t('ob_side_ours'))}</span></td>
      <td class="obw-who">${_obEsc(theirs ? (o.counterparty || i18t('ob_side_theirs')) : (o.assignee || ''))}${unowned}</td>
      ${''/* THE AMOUNT (J-5.2). Its width comes off the DESCRIPTION column,
             so the table still sums to 100% and nothing else on the row moves.
             A CROSS-CONTRACT list converts, because two rows here can be in two
             currencies — see the foot, which says what it left out. Per ROW the
             figure is stated in its own contract's money, which is what the
             contract's own page says. */}
      ${money ? `<td class="obw-amt${obligationHasAmount(o) ? '' : ' is-none'}">${
        obligationHasAmount(o) ? _obEsc(obligationMoneyText(obligationAmount(o), o._c || o)) : '&mdash;'}</td>` : ''}
      <td class="obw-when">${_obEsc(o.st === 'done'
        ? (o.completedAt ? (obDay(o.completedAt) || o.completedAt) : i18t('ob_done_unknown'))
        : (o.due ? (obDay(o.due) || o.due) : i18t('ob_no_date')))}${
        o.chasedAt ? `<span class="obw-chased" title="${_obEsc(i18t('ob_chased_on', { date: obDay(o.chasedAt) || o.chasedAt, who: o.chasedBy || '' }))}">${_obEsc(i18t('ob_chased'))}</span>` : ''}</td>
      <td class="obw-acts">${chase}<button type="button" data-obw-open="${_obEsc(o.cid)}" data-obw-key="${_obEsc(okey)}">${_obEsc(i18t('ob_open_contract'))}</button></td>
    </tr>`;
  };

  const money = obligationMoneyVisible();
  /* ---- A CROSS-CONTRACT TOTAL CONVERTS, AND SAYS WHAT IT LEFT OUT ----
     Two rows on this page can be in two currencies, so a bare sum would add
     shillings to euros. Converted through fxHomeValue like every other total
     in the product, and where a rate is missing the row is LEFT OUT and the
     figure says so — the standing rule that a silent trim on a money headline
     is the fault the insights panels were rebuilt to stop. */
  /* THE ONE CONVERTER is obwHomeSum, which obMoneyWords asks per direction —
     the very function the wide page's group headings sum through. */
  /* THE LIST'S COLUMNS (owner, 28 Oct 2026, listCols): the full table too — the duty, its day and its acts
     always stand; where the room is short Side steps aside first, then Who, then Amount; a reader's own widths
     are kept */
  const OBT_DEFS = [{ k: 'name', t: i18t('ob_col_what'), cls: 'obw-c' }, { k: 'side', t: i18t('ob_col_side'), cls: 'obw-side', w: 96, rank: 1 },
    { k: 'who', t: i18t('ob_col_who'), cls: 'obw-who', w: 170, rank: 2 }, ...(money ? [{ k: 'amt', t: i18t('ob_amount'), cls: 'obw-amt', w: 120, rank: 3 }] : []),
    { k: 'when', t: i18t('ob_col_when'), cls: 'obw-when', w: 130 }, { k: 'acts', t: '', cls: 'obw-acts', w: 220 }];
  const OBT = typeof listCols === 'function' ? listCols('obligations-all', OBT_DEFS, () => renderObligationsList()) : { cols: OBT_DEFS };
  const obtK = new Set(OBT.cols.map(c => c.k)), obtKeep = OBT_DEFS.map(d => obtK.has(d.k));
  const obtTds = html => obtKeep.every(Boolean) ? html : (() => { let i = 0; return String(html).replace(/<td[\s\S]*?<\/td>/g, m => obtKeep[i++] === false ? '' : m); })();
  const banded = OBLIG_BANDS.map(([k, key]) => {
    const mine = rows.filter(r => r.band === k);
    if(!mine.length) return '';
    /* EACH DIRECTION APART (the owner's list, 27 Sep 2026): one figure per
       band added money we owe to money owed to us. */
    const mw = money ? obMoneyWords(mine) : null;
    return `<tr class="obw-band"><td colspan="${OBT.cols.length}">${_obEsc(i18t(key))}<b>${mine.length}</b>${
      mw && mw.text ? `<i class="obw-bandsum">${_obEsc(_obCap(mw.text))}</i>` : ''}</td></tr>`
      + mine.map(r => obtTds(row(r))).join('');
  }).join('');
  /* ONE TOTAL AT THE FOOT, over every row on the page. Drawn only where there
     is money to state; a foot reading nothing is furniture.
     ---- EACH DIRECTION APART, AND NO "PAID 0" (the owner's list, 27 Sep 2026) ----
     The foot said Committed · Paid · Outstanding · Overdue, and each of those
     added money we owe to money owed to us — "Overdue SEK 10.54M" was SEK
     6.80M owed to us plus SEK 3.74M we owe. And "Paid" read 0 whenever the
     page showed only what is outstanding, which is how it opens. It says what
     the wide page's head says (obMoneyWords, converted; a direction with
     nothing in it is not said) and what it left out for want of a rate.
     "ON THIS PAGE" IS KEPT: these are the rows the filters left. */
  const foot = (() => {
    if(!money) return '';
    const mw = obMoneyWords(rows);
    if(!mw.text && !mw.left) return '';
    return `<div class="obw-total">
      <span>${_obEsc(i18t('ob_total'))}</span>
      <span class="obw-m"><b>${_obEsc(mw.text ? _obCap(mw.text) : i18t('ob_no_money_here'))}</b></span>
      ${mw.left ? `<i class="obw-left">${_obEsc(i18tn('ob_total_left_out', mw.left, { n: mw.left, codes: mw.codes.join(', ') }))}</i>` : ''}</div>`;
  })();

  host.innerHTML = `<div class="obw-page" data-ins-page="obligations" data-ins="0">
    <div class="obw-card">
      <div class="obw-head">
        ${''/* THE HEADLINE NAMES WHAT IT IS COUNTING. `ob_head_open` reads
             "N outstanding" and was computed off the filtered rows whatever
             the state filter said, so a list narrowed to Completed was headed
             "2 outstanding" over two finished obligations — the page stating
             something untrue about the rows directly beneath it. The count is
             the same count; only the word follows the cut. */}
        ${''/* THE WORD FOLLOWS THE CUT — and the waiting cut needed its own,
               or a page narrowed to held-back steps would be headed "N
               outstanding" over rows that are precisely NOT outstanding: the
               page stating something untrue about what is beneath it, which
               is the fault this head has already been corrected for once. */}
        <span class="obt-cap">${_obEsc(f.state === 'done'
          ? i18tn('ob_head_done', rows.length, { n: rows.length })
          : f.state === 'overdue'
          ? i18tn('ob_head_overdue', rows.length, { n: rows.length })
          : f.state === 'waiting'
          ? i18tn('ob_head_waiting', rows.length, { n: rows.length })
          : i18tn('ob_head_open', open, { n: open }))}</span>
        ${late && f.state !== 'overdue' ? `<span class="obt-over">${_obEsc(i18tn('ob_head_overdue', late, { n: late }))}</span>` : ''}
        ${held && f.state !== 'waiting' ? `<span class="obt-wait">${_obEsc(i18tn('ob_head_waiting', held, { n: held }))}</span>` : ''}
      </div>
      <div class="obw-filters">
        ${obwOnlyChipHtml(f)}
        ${obwWordsChipHtml(f)}
        ${obwSelect('whose', OBW_WHOSE, f.whose)}
        ${obwSelect('state', OBW_STATE, f.state)}
        ${obwSelect('side', OBW_SIDE, f.side)}
        <label class="obw-f${f.folder !== OBW_DEF.folder ? ' is-on' : ''}"><span>${_obEsc(i18t('ob_f_folder'))}</span>
          <select data-obw-f="folder"><option value="all"${f.folder === 'all' ? ' selected' : ''}>${_obEsc(i18t('ob_f_folder_all'))}</option>${
            folders.map(x => `<option value="${_obEsc(x.id)}"${f.folder === x.id ? ' selected' : ''}>${_obEsc(x.name)}</option>`).join('')}</select></label>
        ${obwSelect('due', OBW_DUE, f.due)}
        ${''/* ---- CLEAR STATES ITSELF (M-6) ----
               It was a live button whatever the page was showing, so a reader
               could not tell a narrowed list from a whole one by looking at it
               — and pressing it on a whole one did nothing, which reads as a
               broken control. Dead and quiet with nothing narrowing, counting
               and accented when something is; the reason on the hover either
               way, which is this product's rule for what it can know before the
               press. */}
        <button type="button" id="obw-clear" class="ui-btn${narrowing.length ? ' is-on' : ''}"${
          narrowing.length ? '' : ' disabled'} title="${_obEsc(narrowing.length
            ? i18tn('ob_clear_on', narrowing.length, { n: narrowing.length })
            : i18t('ob_clear_none'))}">${_obEsc(i18t('reg_clear'))}${
          narrowing.length ? ` <b>${narrowing.length}</b>` : ''}</button>
      </div>
      ${''/* ---- THE TABLE NAMES ITS COLUMNS (M-6) ----
             (owner-reported 31 Aug 2026: *"the table has no column headers."*)

             It never had any: the bands were the only thing above a row, so a
             reader met six columns of facts with nothing saying what any of
             them was — the amount and the date in particular, which are two
             right-aligned numbers side by side.

             ON THE WIDTHS THE TABLE ALREADY DECLARES, and drawn from the same
             `money` reading as the cells, so the head and the body cannot come
             to disagree about how many columns there are. The last column is
             deliberately unnamed: it holds verbs, and a heading over a verb
             column names nothing a reader needs. */}
      ${rows.length ? `<table class="obw-table" data-list-seat="obligations-all"><colgroup>${OBT.cols.map(c => typeof listColTag === 'function' ? listColTag(c) : '<col>').join('')}</colgroup><thead><tr>
          ${OBT.cols.map(c => c.k === 'acts' ? `<th class="obw-acts"><span class="sr-only">${_obEsc(i18t('ob_col_acts'))}</span></th>`
            : `<th class="${c.cls}">${_obEsc(c.t)}${typeof listGripHtml === 'function' ? listGripHtml('obligations-all', c.k) : ''}</th>`).join('')}
        </tr></thead><tbody>${banded}</tbody></table>${foot}`
        : `<div class="obt-empty">${_obEsc(i18t('ob_none_match'))}</div>`}
    </div></div>`;

  host.querySelectorAll('[data-obw-f]').forEach(sel => sel.addEventListener('change', () => {
    f[sel.getAttribute('data-obw-f')] = sel.value;
    obwRepaint();
  }));
  host.querySelector('#obw-clear')?.addEventListener('click', () => { _obwF = null; obwRepaint(); });
  host.querySelector('[data-obw-only-clear]')?.addEventListener('click', () => { f.only = null; obwRepaint(); });
  host.querySelector('[data-obw-q-clear]')?.addEventListener('click', () => { f.q = ''; obwRepaint(); obwPlaceKeep(); });
  /* WHERE THE READER ENDS UP: the contract, on the tab this row is about. A row
     that opened the Document tab would make them hunt for what they pressed. */
  const go = (cid, key) => obOpenContract(cid, key);
  host.querySelectorAll('[data-obw-open]').forEach(b => b.addEventListener('click', ev => {
    ev.stopPropagation(); go(b.getAttribute('data-obw-open'), b.getAttribute('data-obw-key')); }));
  host.querySelectorAll('[data-obw-row]').forEach(tr => tr.addEventListener('click', () =>
    go(tr.getAttribute('data-obw-cid'), tr.getAttribute('data-obw-key'))));
  host.querySelectorAll('[data-obw-chase]').forEach(b => b.addEventListener('click', ev => {
    ev.stopPropagation();
    Promise.resolve(obligationChase(b.getAttribute('data-obw-cid'), b.getAttribute('data-obw-chase'))).catch(err => globalThis.hatiQuiet?.('obligations:renderObligationsList', err));
  }));
  if(window.setActiveNav) setActiveNav('obligations');
}

/* ════════════════════════════════════════════════════════════════════════
   THE INSPECTOR ON THE OBLIGATIONS PAGE AND ON THE CONTRACT'S TAB
   (Young ruled 26 Sep 2026, off the "Obligations, Standards, Requests" page:
   the Inspector for the page, and the Inspector for the tab)
   ════════════════════════════════════════════════════════════════════════
   The list says what is due when, the panel beside it says everything HaTi
   knows about the one obligation chosen: its wording, its chain, the document
   it asks for, who is reminded and when, and what has happened to it. A press
   selects, a second press — the panel's own button, Enter, a double-click —
   opens the contract on its Obligations tab. ONE BUILDER FOR BOTH HOMES: the
   page and the tab draw the same rows and the same panel, and differ only in
   what the page adds (the contract the obligation sits on) and what the tab
   adds (the tab's own verbs: Edit, Reopen, Remove).

   IT COUNTS NOTHING OF ITS OWN. obState decides overdue, obligationBlocked
   decides waiting, obligationStepNo names the step, obligationReminderTo
   decides who is told, obligationDocState reads the document, and the money
   goes through the one converter every other total uses. The one new reading
   is WHEN, below — and it is new because the owner's drawing asked for due
   windows the book did not have.

   NOT BELOW INS_MIN_W, AND NOT ON THE PHONE: there both keep the list they
   always drew (renderObligationsList's own table, roomObligationsHtml's
   bands), and a width that crosses the line repaints (insWatchWidth). */

/* ---- WHEN IT FALLS DUE, IN SEVEN PILES — the one reading of the windows ----
   The owner's drawing groups by how soon, not by calendar month: a promise
   due on the 1st of next month is closer than one due on the 28th of this
   one. `obligationBand` (this month · later) is UNTOUCHED and still answers
   for the phone's own tab and for Copilot's byBand, which this build does not
   reach. A HELD-BACK STEP IS 'waiting' whatever its date says, the same
   precedence obligationBand gives it: nobody could have done it, so it is not
   late by anybody's fault. */
const OB_WINDOWS = [
  ['overdue', 'ob_w_overdue', 'ruby'],
  ['week',    'ob_w_week',    'amber'],
  ['month',   'ob_w_month',   'steel'],
  ['later',   'ob_w_later',   'gray'],
  ['nodate',  'ob_w_nodate',  'gray'],
  ['waiting', 'ob_w_waiting', 'steel'],
  ['held',    'ob_w_held',    'gray'],
  ['done',    'ob_w_done',    'green'],
];
const OB_WIN_ORDER = OB_WINDOWS.map(w => w[0]);
const OB_WEEK_DAYS = 7, OB_MONTH_DAYS = 30;
function obligationWindow(o, c){
  if(obState(o) === 'done') return 'done';
  if(c && obligationOnHold(o, c)) return 'held';
  if(c && obligationBlocked(o, c)) return 'waiting';
  const due = obligationDue(o);
  if(!due) return 'nodate';
  const d = (typeof daysUntil === 'function') ? daysUntil(due) : null;
  if(d == null || !isFinite(d)) return 'nodate';
  if(d < 0) return 'overdue';
  if(d <= OB_WEEK_DAYS) return 'week';
  if(d <= OB_MONTH_DAYS) return 'month';
  return 'later';
}
const obWinTone = k => ((OB_WINDOWS.find(w => w[0] === k) || [])[2]) || 'gray';

/* ---- SMALL WORDS ---- */
/* A day as a reader says it: "5 Sep", with the year only where it is not this
   year — in the reader's own language (langLocale), never a typed month. */
function obDay(iso, long){
  const s = String(iso || '').slice(0, 10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '';
  const d = new Date(s + 'T00:00:00');
  if(isNaN(d.getTime())) return '';
  const loc = (typeof langLocale === 'function') ? langLocale() : 'en-GB';
  const same = d.getFullYear() === new Date().getFullYear();
  try{ return d.toLocaleDateString(loc, (long || !same) ? { day:'numeric', month:'short', year:'numeric' } : { day:'numeric', month:'short' }); }
  catch(_){ globalThis.hatiQuiet?.('obligations:obDay', _); return s; }
}
/* How far off a date is, in words: late, today, days, months, years. */
function obligationRelWords(days){
  const d = Number(days);
  if(!isFinite(d)) return '';
  if(d < 0) return i18tn('ob_rel_late', -d, { n: -d });
  if(d === 0) return i18t('ob_rel_today');
  if(d <= 90) return i18tn('ob_rel_in_days', d, { n: d });
  const m = Math.round(d / 30.44);
  if(m < 24) return i18tn('ob_rel_in_months', m, { n: m });
  const y = Math.round(d / 365.25);
  return i18tn('ob_rel_in_years', y, { n: y });
}
const _obCap = s => { const t = String(s || ''); return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; };
/* The people named on a row, as the list prints them: initials in a disc and
   "Amina O." beside them. */
function obInitials(name){
  return String(name || '').trim().split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase();
}
function obShortName(name){
  const p = String(name || '').trim().split(/\s+/).filter(Boolean);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : (p[0] || '');
}
/* How often it recurs, in the panel's words and in the row's. */
const OB_REPEAT_KEY = { monthly:'ob_rep_monthly', quarterly:'ob_rep_quarterly', annual:'ob_rep_annual' };
function obRepeatsWord(o, low){
  const k = OB_REPEAT_KEY[String((o && o.recurring) || 'none')];
  if(!k) return low ? '' : i18t('ob_rep_once');
  return i18t(low ? k + '_low' : k);
}
/* THE DOCUMENT, SHORT (for a row) AND WHOLE (for the panel). Read through
   obligationDocState, the one reading the Overview and the filter share. */
function obDocSay(o, whole){
  const st = obligationDocState(o);
  if(!st) return null;
  const until = obligationDocUntil(o);
  const d = until && typeof daysUntil === 'function' ? daysUntil(until) : null;
  if(st === 'lapsed') return { cls:'ins-late', t: whole ? i18tn('ob_doc_lapsed_long', Math.max(1, -d || 1), { date: obDay(until), n: Math.max(1, -d || 1) }) : i18t('ob_doc_lapsed_short') };
  if(st === 'soon') return { cls:'ins-soon', t: whole ? i18tn('ob_doc_soon_long', Math.max(0, d || 0), { date: obDay(until), n: Math.max(0, d || 0) }) : i18t('ob_doc_soon_short', { date: obDay(until) }) };
  if(st === 'missing') return { cls:'ins-soon', t: i18t(whole ? 'ob_doc_missing_long' : 'ob_doc_missing_short') };
  return { cls:'ins-ok', t: until ? (whole ? i18t('ob_doc_held_long', { date: obDay(until, true) }) : i18t('ob_doc_held_short')) : i18t(whole ? 'ob_doc_onfile_long' : 'ob_doc_held_short') };
}

/* ---- THE DUE COLUMN: the day, and what it means today ---- */
function obligationDueSay(o, c){
  const w = obligationWindow(o, c);
  if(w === 'done') return { day: o.completedAt ? obDay(o.completedAt) : i18t('ob_done_unknown'), sub: i18t('ob_due_done'), cls:'ins-ok' };
  const due = obligationDue(o);
  if(w === 'held') return { day: due ? obDay(due) : i18t('ob_no_date_cap'), sub: i18t('ob_w_held'), cls:'ins-wait' };
  if(w === 'waiting'){
    const s = obligationStepNo(o, c);
    return { day: due ? obDay(due) : i18t('ob_no_date_cap'),
      sub: s ? i18t('ob_waiting_on_low', { n: s.n - 1 }) : i18t('ob_w_waiting'), cls:'ins-wait' };
  }
  if(w === 'nodate'){
    const doc = obDocSay(o);
    return { day: i18t('ob_no_date_cap'), sub: doc ? doc.t : '', cls: doc ? doc.cls : '' };
  }
  const d = daysUntil(due);
  return { day: obDay(due), sub: obligationRelWords(d), cls: d < 0 ? 'ins-late' : (d <= OB_WEEK_DAYS ? 'ins-soon' : '') };
}
/* ---- THE WHOSE COLUMN ----
   Theirs is theirs; ours names the colleague HaTi will remind, and where it
   can remind nobody the row says UNASSIGNED in the quiet grey (SAP benchmark,
   owner-approved 9 Oct 2026, was "Nobody" in amber): a state, not an alarm —
   the hover still says what it costs. */
/* The party a duty belongs to, for its initials: theirs is the counterparty,
   ours is the entity on this agreement. */
function obPartyOf(o, c){
  if(obligationIsTheirs(o)) return (o && o.counterparty) || (c && c.counterparty) || '';
  try{ return (typeof window.contractParty === 'function' && contractParty(c)) || ''; }catch(_){ globalThis.hatiQuiet?.('obligations:obPartyOf', _); return ''; }
}
function obWhoCellHtml(o, drawn){
  if(obligationIsTheirs(o)) return `<span class="ins-quiet">${_obEsc(i18t('ob_side_theirs'))}</span>`;
  const m = obligationReminderTo(o);
  if(!m){
    const typed = String((o && o.assignee) || '').trim();
    if(drawn) return `<span class="ob-nobody" title="${_obEsc(typed ? i18t('ob_no_owner_title') : i18t('ob_no_owner_none'))}">${_obEsc(i18t('ob_nobody'))}</span>`;
    return `<span class="ins-unassigned" title="${_obEsc(typed ? i18t('ob_no_owner_title') : i18t('ob_no_owner_none'))}">${_obEsc(i18t('ob_unassigned'))}</span>`;
  }
  return `<span class="ins-who"><i class="ins-av" aria-hidden="true">${_obEsc(obInitials(m.name))}</i><span title="${_obEsc(m.name || '')}">${_obEsc(obShortName(m.name))}</span></span>`;
}
function obAmountCellHtml(o, c){
  return obligationHasAmount(o)
    ? `<span class="ins-amt">${_obEsc(obligationMoneyText(obligationAmount(o), c || o._c || o))}</span>`
    : `<span class="ins-quiet">&mdash;</span>`;
}
/* ---- A CROSS-CONTRACT SUM CONVERTS, AND SAYS WHAT IT LEFT OUT ----
   Lifted out of the table below so the page's group headings and its head
   line sum through the very same converter: two rows on this page can be in
   two currencies, so a bare sum would add shillings to euros. A row whose
   currency has no rate on file is LEFT OUT and counted, never guessed. */
function obwHomeSum(list){
  let sum = 0; const missing = {};
  for(const o of (list || [])){
    const n = obligationAmount(o);
    if(n === null) continue;
    if(typeof window.fxHome === 'function' && o._c){
      const h = fxHome({ ...o._c, value: n });
      if(h && h.missing){ missing[h.code || '?'] = (missing[h.code || '?'] || 0) + 1; continue; }
      sum = fxPlus(sum, (h && typeof h.v === 'number') ? h.v : n);
    } else sum = fxPlus(sum, n);
  }
  return { sum, missing };
}
/* WHAT A LIST OF OBLIGATIONS ADDS UP TO, IN THE FOUR DIRECTIONS MONEY MOVES.
   Money we owe is never added to money owed to us — the owner's drawing says
   them apart, and a single total would be a number that means nothing. With
   `c` the list is one contract's and is stated in that contract's own
   currency; without it the list crosses contracts and is converted. Empty
   where the reader may not see money or where there is none to state. */
function obMoneyWords(list, c){
  if(!obligationMoneyVisible()) return { text:'', left:0, codes:[] };
  const sum = c ? (l => ({ sum: obligationBandTotal(l), missing: {} })) : obwHomeSum;
  const fmt = c ? (n => obligationMoneyText(n, c)) : (n => (typeof window.fmtMoneyShort === 'function' ? fmtMoneyShort(n) : String(n)));
  const rows = list || [];
  const open = rows.filter(x => obState(x) !== 'done'), done = rows.filter(x => obState(x) === 'done');
  const parts = [
    ['ob_mw_owe',  sum(open.filter(x => !obligationIsTheirs(x)))],
    ['ob_mw_owed', sum(open.filter(obligationIsTheirs))],
    ['ob_mw_paid', sum(done.filter(x => !obligationIsTheirs(x)))],
    ['ob_mw_got',  sum(done.filter(obligationIsTheirs))],
  ];
  let left = 0; const codes = new Set();
  parts.forEach(([, h]) => Object.entries(h.missing || {}).forEach(([code, n]) => { left += n; codes.add(code); }));
  return { text: parts.filter(([, h]) => h.sum).map(([k, h]) => i18t(k, { amt: fmt(h.sum) })).join(' · '), left, codes: [...codes] };
}
function obMoneyLeftHtml(m){
  return m && m.left ? ` <span class="ins-quiet">· ${_obEsc(i18tn('ob_total_left_out', m.left, { n: m.left, codes: m.codes.join(', ') }))}</span>` : '';
}

/* ---- THE ROW'S SECOND LINE ----
   On the page it names where the obligation lives (the counterparty, the
   contract's reference, the step it is in the chain); on the tab, where the
   contract is already on screen, it says the facts instead — who owns it, the
   step, how often, the document, when it was chased, who closed it. */
function obPageLine2(o, c){
  const bits = [ _obEsc(o.counterparty || (c && c.counterparty) || ''),
    (window.refHtml && (c || o.cid) ? refHtml(c || o.cid) : _obEsc(o.cid || (c && c.id) || '')) ].filter(Boolean);
  const s = obligationStepNo(o, c);
  if(s) bits.push(_obEsc(i18t('ob_step_low', { n: s.n, of: s.of })));
  return bits.join(' · ');
}
function obligationFactsLine(o, c, withWho){
  const bits = [];
  const done = obState(o) === 'done';
  if(withWho && !obligationIsTheirs(o)){
    const m = obligationReminderTo(o);
    bits.push(m ? _obEsc(obShortName(m.name)) : `<span class="ins-unassigned">${_obEsc(i18t('ob_unassigned_low'))}</span>`);
  }
  const s = obligationStepNo(o, c);
  if(s) bits.push(_obEsc(i18t('ob_step_low', { n: s.n, of: s.of })));
  const rep = obRepeatsWord(o, true);
  if(rep) bits.push(_obEsc(rep));
  const doc = done ? null : obDocSay(o);
  if(doc) bits.push(`<span class="${doc.cls}">${_obEsc(doc.t)}</span>`);
  if(o.chasedAt && !done) bits.push(_obEsc(i18t('ob_chased_short', { date: obDay(o.chasedAt) })));
  if(done && o.completedBy) bits.push(_obEsc(i18t('ob_done_by', { who: o.completedBy })));
  return bits.length ? bits.join(' · ') : _obEsc(i18t(obligationDue(o) ? 'ob_once' : 'ob_any_time'));
}

/* ---- WHERE IT STANDS, IN THE PANEL'S STATUS LINE ---- */
function obligationStatusSay(o, c){
  const w = obligationWindow(o, c);
  const s = obligationStepNo(o, c);
  const due = obligationDue(o);
  const d = due ? daysUntil(due) : null;
  let html;
  if(w === 'done'){
    html = _obEsc(i18t('ob_st_done', { date: o.completedAt ? obDay(o.completedAt) : i18t('ob_done_unknown') }))
      + (o.completedBy ? ` <span class="x">${_obEsc(i18t('ob_st_by', { who: o.completedBy }))}</span>` : '');
  } else if(w === 'overdue'){
    html = `<span class="ins-late">${_obEsc(i18tn('ob_st_overdue', -d, { n: -d }))}</span>`;
  } else if(w === 'held'){
    html = `<span class="ins-wait">${_obEsc(i18t('ob_w_held'))}</span>`;
  } else if(w === 'waiting'){
    html = `<span class="ins-wait">${_obEsc(s ? i18t('ob_waiting_on', { n: s.n - 1 }) : i18t('ob_w_waiting'))}</span>`;
  } else if(w === 'nodate'){
    html = _obEsc(i18t('ob_no_date_cap'));
  } else {
    const when = obligationRelWords(d);
    html = d <= OB_WEEK_DAYS ? `<span class="ins-soon">${_obEsc(_obCap(when))}</span>` : _obEsc(i18t('ob_st_due', { when }));
  }
  if(o.chasedAt && w !== 'done') html += ` <span class="x">· ${_obEsc(i18t('ob_chased_short', { date: obDay(o.chasedAt) }))}</span>`;
  if(s && w !== 'done') html += ` <span class="x">· ${_obEsc(i18t('ob_step_low', { n: s.n, of: s.of }))}</span>`;
  return { tone: obWinTone(w), html };
}

/* ---- WHO IS REMINDED, AND WHEN — the sweep's own rules, said out loud ----
   MIRRORS runReminders and runOurPromises (server/server.js) milestone for
   milestone, the same way the Insights obligations page mirrors it: on our
   side the assignee — else the contract's owner — is told seven days before,
   on the day and the day after (no day-four mail since 27 Sep 2026); where
   nobody resolves — theirs, or
   ours with no colleague HaTi can write to — the admins get ONE note the day
   after; a step held back by an earlier one fires none of those, and on its
   due day the contract's owner (or the admins) is told once that it is held;
   an obligation with no date is never reminded about at all. "Next" is the
   first milestone still ahead, so the sentence is true on the day it is read. */
function _obPlusDays(iso, n){
  const d = new Date(String(iso).slice(0, 10) + 'T00:00:00');
  if(isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + n);
  return isoDay(d);
}
/* WHO THE EMAIL REACHES is a member who can open the contract's stream: the
   server's obligationRecipient and contractOwnerRecipient ask folderScopeFor,
   so a reading that names somebody they would skip promises a mail nobody
   sends (bug log, 13 Oct; the #253 review, 18 Oct 2026). */
function obligationReachable(m, c){
  return (m && (!c || typeof canAccessFolder !== 'function' || canAccessFolder(c.folder || '', m))) ? m : null;
}
/* A PRICE RISE'S FIRST MAIL GOES PRICE_WARN_DAYS AHEAD (js/pricerise.js; the server's runOurPromises and runReminders,
   new-changes check G5-7, 1 Dec 2026): its step leads the "Next:" line wherever the duty's reminders are said */
function obPriceSteps(o, who){
  const n = (typeof window !== 'undefined' && Number(window.PRICE_WARN_DAYS)) || 0;
  return (o && o.origin === 'price' && n > 7) ? [[-n, who]] : [];
}
function obligationReminderSay(o, c){
  if(obState(o) === 'done') return _obEsc(i18t('ob_rem_done'));
  const due = obligationDue(o);
  const d = due ? daysUntil(due) : null;
  const next = steps => {
    const hit = steps.find(([k]) => d + k >= 0);
    return hit ? ' ' + _obEsc(i18t('ob_rem_next', { date: obDay(_obPlusDays(due, hit[0])), who: hit[1] })) : ' ' + _obEsc(i18t('ob_rem_none_left'));
  };
  const admins = i18t('ob_rem_admins');
  /* its deal on hold: no reminder goes while the hold stands (the server's runReminders, R25-3; owner, 30 Nov 2026) */
  if(c && obligationOnHold(o, c)) return _obEsc(i18t('srv_nudge_hold'));
  if(c && obligationBlocked(o, c)){
    const s = obligationStepNo(o, c);
    const ownerName = (typeof window.contractOwnerName === 'function' && contractOwnerName(c)) || '';
    const owner = ownerName ? obligationReachable(obligationReminderTo({ assignee: ownerName }), c) : null;
    return _obEsc(i18t('ob_rem_held', { n: s ? s.n - 1 : '', who: owner ? (owner.name || ownerName) : admins }));
  }
  if(!due) return _obEsc(i18t('ob_rem_nodate'));
  if(obligationIsTheirs(o)){
    /* SAID AS THE SERVER SENDS IT (22 Nov 2026, bug log: "HaTi never reminds them; the admins are told the day after"
       was said whatever was set): runReminders writes to their side 7 days before and on the day where the company and
       this duty both ask (remindTheirsCfg, o.remindTheirs); our colleague who watches it (o.assignee) 7 days before, on
       the day and the day after, the admins four days late; with nobody named, the admins the day after. */
    const { cp, theirOn, m, first, steps } = obTheirsPlan(o, c);
    return _obEsc(i18t(theirOn ? 'ob_rem_theirs_on' : 'ob_rem_theirs_off', { cp }))
      + ' ' + _obEsc(m ? i18t('ob_rem_owned', { who: m.name || first }) : i18t('ob_rem_admins_after')) + next(steps)
      + ` <span class="x">${_obEsc(i18t('ob_rem_chase_hint'))}</span>`;
  }
  /* OUR SIDE IS OUR PROMISES' (runOurPromises, 27 Sep 2026): the assignee,
     else the contract's owner, 7 days before, on the day and the day after —
     and no day-four mail to the admins any more. */
  const m = obligationReachable(obligationReminderTo(o), c);
  const ow = m ? null : obligationOwnerTo(c);
  if(!m && !ow) return `<span class="ins-nobody">${_obEsc(i18t('ob_rem_nobody'))}</span> ${_obEsc(i18t('ob_rem_nobody_more'))}` + next([[1, admins]]);
  const who = m || ow;
  const first = String(who.name || '').trim().split(/\s+/)[0] || who.name || '';
  return _obEsc(i18t(m ? 'ob_rem_ours' : 'ob_rem_ours_owner', { who: who.name || first })) + next(obPriceSteps(o, first).concat([[-7, first], [0, first], [1, first]]));
}
/* WHO IS WRITTEN TO ABOUT A DUTY OWED TO US, AND WHEN — the server's runReminders, read once for the sentence and the
   one line: [days from the due day, who] in order */
/* WHERE THE MORNING RUN WRITES THEIR REMINDER — the server's srvChaseTo, read on the page (fresh eyes on round 17, FE17-4):
   the person chosen on the duty (o.remindTo), one of THEIR contacts on the contract with an address; none chosen, the
   contract's own address. A chosen person who is gone, ours or has no address is nobody (null), as the server reads it. */
const OB_THEIR_ROLES = ['cpsign', 'negotiate', 'advise', 'cpread'];
function obTheirRemindTo(o, c){
  const id = String((o && o.remindTo) || '').trim();
  if(id){
    const p = (Array.isArray(c && c.participants) ? c.participants : []).find(x => x && String(x.id) === id && OB_THEIR_ROLES.includes(String(x.role || '')));
    const em = p ? String(p.email || '').trim() : '';
    return /.+@.+\..+/.test(em) ? em : null;
  }
  const em = String((c && c.counterpartyEmail) || '').trim();
  return /.+@.+\..+/.test(em) ? em : null;
}
function obTheirsPlan(o, c){
  const cp = o.counterparty || (c && c.counterparty) || i18t('ob_side_theirs');
  /* said only where the run really writes: switched on, someone to write to, and a deal not over or in dispute (FE17-4) */
  let theirOn = false; try { theirOn = !!(remindTheirsCfg().on && o.remindTheirs === true && obTheirRemindTo(o, c) && !obChaseShutKey(c)); } catch (_){ globalThis.hatiQuiet?.('obligations:obTheirsPlan', _); theirOn = false; }
  const m = obligationReachable(obligationReminderTo(o), c);
  const first = m ? (String(m.name || '').trim().split(/\s+/)[0] || m.name || '') : '';
  const admins = i18t('ob_rem_admins');
  const steps = (theirOn ? [[-7, cp], [0, cp]] : []).concat(m ? obPriceSteps(o, first).concat([[-7, first], [0, first], [1, first], [4, admins]]) : [[1, admins]])
    .sort((a, b) => a[0] - b[0]);
  return { cp, theirOn, m, first, steps };
}
/* ---- THE REMINDERS IN ONE LINE (SAP benchmark, owner-approved 9 Oct 2026) ----
   The panel says what happens next in one line; "How reminders work" opens
   the whole sentence above (obligationReminderSay), which stays the one
   account of the rules. Same readings, fewer words. */
function obligationReminderLine(o, c){
  if(obState(o) === 'done') return _obEsc(i18t('ob_rem_none_left'));
  const due = obligationDue(o);
  if(c && obligationOnHold(o, c)) return _obEsc(i18t('srv_nudge_hold'));   /* its deal on hold: none goes (owner, 30 Nov 2026) */
  if(c && obligationBlocked(o, c)){
    const s = obligationStepNo(o, c);
    return _obEsc(i18t('ob_rem_l_held', { n: s ? s.n - 1 : '' }));
  }
  if(!due) return _obEsc(i18t('ob_rem_l_nodate'));
  if(obligationIsTheirs(o)){
    const P = obTheirsPlan(o, c);
    if(!P.theirOn && !P.m) return _obEsc(i18t('ob_rem_l_theirs', { cp: P.cp }));
    const dd = daysUntil(due), hit = P.steps.find(([k]) => dd + k >= 0);
    return hit ? _obEsc(i18t('ob_rem_next', { date: obDay(_obPlusDays(due, hit[0])), who: hit[1] })) : _obEsc(i18t('ob_rem_none_left'));
  }
  const m = obligationReachable(obligationReminderTo(o), c);
  const ow = m ? null : obligationOwnerTo(c);
  if(!m && !ow) return _obEsc(i18t('ob_rem_l_nobody'));
  const who = m || ow;
  const first = String(who.name || '').trim().split(/\s+/)[0] || who.name || '';
  const d = daysUntil(due);
  const hit = obPriceSteps(o).concat([[-7], [0], [1]]).find(([k]) => d + k >= 0);
  return hit ? _obEsc(i18t('ob_rem_next', { date: obDay(_obPlusDays(due, hit[0])), who: first })) : _obEsc(i18t('ob_rem_none_left'));
}
/* The contract's owner as a member HaTi can write to — the server's
   contractOwnerRecipient: the stored id first, the name second. */
function obligationOwnerTo(c){
  const ow = c && c.owner;
  if(!ow) return null;
  let mem = [];
  try{ mem = (typeof window.getUsers === 'function') ? (getUsers() || []) : []; }catch(_){ globalThis.hatiQuiet?.('obligations:obligationOwnerTo', _); mem = []; }
  const byId = ow.id != null ? mem.find(u => u && String(u.id) === String(ow.id)) : null;
  if(byId) return /.+@.+\..+/.test(String(byId.email || '').trim()) ? obligationReachable(byId, c) : null;
  return ow.name ? obligationReachable(obligationReminderTo({ assignee: ow.name }), c) : null;
}

/* ---- WHAT HAS HAPPENED TO IT, off the contract's own trail ----
   Read RAW and matched on the obligation's own words, the way every writer in
   this file phrases its line ("Completed: …", "Chased: …"). NULL — not an
   empty list — where the record has no trail on it yet: the light list strips
   `audit`, and "nothing has happened" is a claim this panel may only make once
   it has read the record. Newest first. */
const OB_HIST_VERBS = { Added:'ob_h_added', Updated:'ob_h_updated', Completed:'ob_h_done', Reopened:'ob_h_reopened', Chased:'ob_h_chased' };
function obligationHistory(o, c){
  /* A light row is not an empty trail — see insLatest (26 Sep 2026). */
  if(!c || !Array.isArray(c.audit) || (c._light && !c._loaded)) return null;
  const desc = String((o && o.desc) || '').trim();
  if(!desc) return [];
  return c.audit.filter(a => a && a.action === 'Obligation').map(a => {
    const t = String(a.detail || '');
    const m = /^(Added|Updated|Completed|Reopened|Chased): /.exec(t);
    if(!m) return null;
    const rest = t.slice(m[0].length);
    if(!rest.startsWith(desc)) return null;
    const after = rest.slice(desc.length);
    if(after && !/^\s*(\(|—|$)/.test(after)) return null;
    return { t: i18t(OB_HIST_VERBS[m[1]], { who: a.user || '' }), at: a.at || '' };
  }).filter(Boolean).sort((a, b) => String(b.at).localeCompare(String(a.at)));
}
/* Where the trail is not on the record yet, the obligation's own stamps say
   what they can: when it was chased and when it was closed. */
function obligationStampHistory(o){
  const out = [];
  if(o && o.completedAt) out.push({ t: i18t('ob_h_done', { who: o.completedBy || '' }), at: o.completedAt });
  if(o && o.chasedAt) out.push({ t: i18t('ob_h_chased', { who: o.chasedBy || '' }), at: o.chasedAt });
  return out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
}
function obHistoryHtml(o, c, st){
  let list = obligationHistory(o, c), note = '';
  if(list === null){
    list = obligationStampHistory(o);
    note = i18t(st === 'failed' ? 'ins_latest_failed' : (st === 'none' ? 'ob_h_none' : 'ins_latest_loading'));
  }
  const body = list.length
    ? `<ul class="ins-log">${list.map(l => `<li><span class="t">${_obEsc(l.t)}</span><span class="w">${_obEsc(obDay(l.at) || '')}</span></li>`).join('')}</ul>`
    : '';
  return insSecHtml(i18t('ob_sec_history'), '', body + (note && !(list.length && st === 'none') ? `<p class="ins-note">${_obEsc(note)}</p>` : (!list.length ? `<p class="ins-note">${_obEsc(i18t('ob_h_none'))}</p>` : '')), 'ins-hist');
}

/* ---- THE CHAIN, THE DOCUMENT, THE WORDING ---- */
function obChainSectionHtml(o, c){
  const ch = obligationChain(o, c);
  if(!ch.length) return '';
  const money = obligationMoneyVisible();
  const me = String((o && o.id) || '');
  const rows = ch.map((x, i) => {
    const w = obligationWindow(x, c);
    const tick = typeof icon === 'function' ? icon('check2', '', 2.4) : '';
    const mk = w === 'done' ? `<span class="mk is-ok">${tick}</span>` : w === 'overdue' ? '<span class="mk is-bad"></span>' : (w === 'waiting' || w === 'held') ? '<span class="mk is-hold"></span>' : '<span class="mk"></span>';
    const due = obligationDue(x);
    const sub = w === 'done' ? i18t('ob_chain_paid', { date: x.completedAt ? obDay(x.completedAt) : i18t('ob_done_unknown') })
      : w === 'overdue' ? `<span class="ins-late">${_obEsc(obligationRelWords(daysUntil(due)))}</span>`
      : w === 'held' ? i18t('ob_chain_held', { date: due ? obDay(due) : i18t('ob_no_date') })
      : w === 'waiting' ? i18t('ob_chain_waiting', { date: due ? obDay(due) : i18t('ob_no_date') })
      : (due ? i18t('ob_chain_due', { date: obDay(due) }) : i18t('ob_no_date_cap'));
    return `<li class="${String(x.id || '') === me ? 'is-me' : ''}">${mk}<span class="t"><b title="${_obEsc(x.desc || '')}">${i + 1}. ${_obEsc(x.desc || '')}</b><span>${w === 'overdue' ? sub : _obEsc(sub)}</span></span><span class="m">${
      money && obligationHasAmount(x) ? _obEsc(obligationMoneyText(obligationAmount(x), c)) : ''}</span></li>`;
  }).join('');
  /* MONEY BY DIRECTION, the narrow page's own words (obMoneyWords, the owner's
     list, 27 Sep 2026): "0 paid of 90,000" before anything was paid, and the
     one heading left on the old wording. Nothing to say, nothing drawn. */
  const mw = money ? obMoneyWords(ch, c) : null;
  const rt = mw && mw.text ? `<span class="rt">${_obEsc(mw.text)}</span>` : '';
  return `<section class="ins-sec ins-chain"><h3>${_obEsc(i18t('ob_chain'))}<span class="n">${_obEsc(i18tn('ob_chain_steps', ch.length, { n: ch.length }))}</span>${rt}</h3><ol class="ins-ch">${rows}</ol></section>`;
}
function obDocSectionHtml(o){
  const doc = obDocSay(o, true);
  if(!doc) return '';
  const file = obligationDocFile(o);
  const fi = typeof icon === 'function' ? icon('file') : '';
  return `<section class="ins-sec ins-docsec"><h3>${_obEsc(i18t('ob_sec_doc'))}</h3><div class="ins-docf"><span class="fi" aria-hidden="true">${fi}</span><div><b title="${_obEsc(file)}">${
    _obEsc(file || i18t('ob_doc_nothing'))}</b><span class="${doc.cls}">${_obEsc(doc.t)}</span></div></div></section>`;
}
function obWordingSectionHtml(o){
  const q = String((o && o.quote) || '').trim();
  const arrow = typeof icon === 'function' ? icon('chevR', 'w-3.5 h-3.5') : '';
  if(!q) return insSecHtml(i18t('ob_sec_wording'), '', `<p class="ins-note">${_obEsc(i18t('ob_no_quote'))}</p>`, 'ins-wording');
  return insSecHtml(i18t('ob_sec_wording'), '', `<blockquote class="ins-q">“${_obEsc(q)}”</blockquote>
    <button type="button" class="ui-link" data-ob-show>${_obEsc(i18t('ob_show_in_contract'))}${arrow}</button>`, 'ins-wording');
}

/* ---- "SHOW IT IN THE CONTRACT": the risk scan's own "take me to these words" ----
   The Document tab, then scrollToQuote — never a second finder. The canvas is
   painted a moment after the tab is pressed, so the words are asked for on a
   BOUNDED wait (focusKeyTerms' own idiom) and a failure is SAID, with the way
   forward, rather than landing the reader at the top of the paper in silence. */
const OB_SHOW_TRIES = 14, OB_SHOW_MS = 70;
function obligationShowInContract(cid, quote){
  const c = window.getContract ? getContract(cid) : null;
  if(!c) return;
  const inRoom = (typeof state !== 'undefined') && state.view === 'workspace' && String(state.activeId) === String(cid);
  /* THE PASSAGE IS ON HOME'S PAPER (the room retired, the overnight work
     order, step 8): straight there, the way the room's Document door went
     (pdOpenOnHome on Jambo); the room only by name or on the phone */
  const home = !inRoom && !(typeof window !== 'undefined' && window.innerWidth && window.innerWidth < 768)
    && typeof window.pdOpenOnHome === 'function' && !!pdOpenOnHome(cid, 'copilot');
  if(!inRoom && !home && window.openWorkspace) openWorkspace(cid);
  let n = 0;
  const tryIt = () => {
    n++;
    const live = window.getContract ? getContract(cid) : c;
    if(n === 1 && !home && window.roomGoTab){ try{ roomGoTab(live, 'docs'); }catch(_){ globalThis.hatiQuiet?.('obligations:tryIt (1)', _);} }
    let ok = false;
    try{ ok = !!(typeof window.scrollToQuote === 'function' && window.scanCanvas && scanCanvas() && scrollToQuote(quote)); }catch(_){ globalThis.hatiQuiet?.('obligations:tryIt (2)', _); ok = false; }
    if(ok) return;
    if(n < OB_SHOW_TRIES) setTimeout(tryIt, OB_SHOW_MS);
    else if(window.toast) toast(i18t('ob_show_nofind'), 'warn');
  };
  setTimeout(tryIt, inRoom ? 0 : 90);
}

/* ---- WHERE THE ROW IS ON THE RECORD, AT THE PRESS ----
   By id, never by a remembered index — the list may have moved since the row
   was drawn. An obligation with no id (older, hand-made) falls back to the
   index the row was drawn at. */
function obKeyOf(cid, o, i){ return `${cid}::${(o && o.id) ? o.id : '#' + i}`; }
function obLocate(key){
  const k = String(key || '');
  const cut = k.indexOf('::');
  if(cut < 0) return null;
  const cid = k.slice(0, cut), rest = k.slice(cut + 2);
  const c = window.getContract ? getContract(cid) : null;
  if(!c) return null;
  const list = c.obligations || [];
  let i = rest.startsWith('#') ? Number(rest.slice(1)) : list.findIndex(o => o && String(o.id) === rest);
  if(!(i >= 0 && i < list.length) || !list[i]) return null;
  if(!rest.startsWith('#') && String(list[i].id) !== rest) return null;
  return { c, o: list[i], i };
}

/* ---- THE VERBS, and every one is a door that already existed ----
   Mark done opens the completion window (openObligationDone), Chase asks and
   then emails (obligationChase), Reopen presses toggleObligation, Edit opens
   the obligation form, Remove asks first and then does what the tab's remove
   always did. A THEIRS OBLIGATION CAN STILL BE MARKED DONE — the owner's
   drawing led with Chase and drew nothing else, which would have taken away
   the one way to record that they delivered; it is kept as a second verb. */
function obPanelActs(o, c, i, ctx){
  const may = (typeof canEdit !== 'function') || canEdit();
  const w = obligationWindow(o, c);
  const theirs = obligationIsTheirs(o);
  const acts = [];
  const done = { k:'done', label: i18t('ob_mark_done'), icon:'check2', run: () => { const h = obLocate(obKeyOf(c.id, o, i)); if(h) openObligationDone(h.c, h.i); } };
  if(may && w !== 'done'){
    if(theirs && w === 'held'){
      /* its deal on hold chases nobody: grey, with the reason (owner, 30 Nov 2026) */
      acts.push({ k:'chase', label: i18t('ob_chase'), icon:'send', title: i18t('srv_nudge_hold'), disabled: true });
      acts.push(done);
    } else if(theirs){
      acts.push({ k:'chase', kind:'accent', label: i18t('ob_chase'), icon:'send', title: i18t('ob_chase_title'), run: () => obligationChase(c.id, o.id) });
      acts.push(done);
    } else {
      acts.push(Object.assign(done, { kind: (w === 'waiting' || w === 'held') ? '' : 'accent' }));
      /* ONE DOOR (round 16's notes): Chase is the same act wherever it is drawn,
         and only on theirs — on ours the panel greys it with the reason */
      if(ctx === 'page') acts.push({ k:'chase', label: i18t('ob_chase'), icon:'send', title: i18t('ob_chase_not_ours'), disabled: true });
    }
  }
  if(ctx === 'tab'){
    if(may && w === 'done') acts.push({ k:'reopen', label: i18t('ob_reopen_cap'), run: () => { const h = obLocate(obKeyOf(c.id, o, i)); if(h) toggleObligation(h.c, h.i, { from:'obligations tab' }); } });
    if(may) acts.push({ k:'edit', label: i18t('ob_edit_cap'), icon:'pencil', run: () => { const h = obLocate(obKeyOf(c.id, o, i)); if(h) openObligationForm(h.c, { ...h.o, _i: h.i }); } });
    /* REMOVE, last, at once with Undo (obligationRemove): the old tab's ⋯ menu carried it, the new look's face draws
       these acts only, so it stands here — otherwise no way to take an obligation off is left (#762) */
    if(may && typeof newLookOn === 'function' && newLookOn()) acts.push({ k:'remove', label: i18t('ob_remove_cap'), icon:'trash', title: i18t('ob_remove_says'), run: () => { const h = obLocate(obKeyOf(c.id, o, i)); if(h) Promise.resolve(obligationRemove(h.c, h.i)).catch(err => globalThis.hatiQuiet?.('obligations:run', err)); } });
  } else {
    /* the doors every list draws: Negotiation · Workspace (the Document door
       went, owner 15 Oct 2026; the row itself opens the Board's Obligations) */
    if(typeof insDoorActs === 'function') acts.push(...insDoorActs(c));
  }
  return acts;
}
async function obligationRemove(c, i){
  const o = (c && c.obligations || [])[i];
  if(!o) return false;
  if(typeof canEdit === 'function' && !canEdit()){ toast(i18t('ob_viewers_no_change'), 'err'); return false; }
  /* REMOVED AT ONCE, WITH UNDO (SAP pop-ups, owner's go 10 Oct 2026): SAP
     asks before what cannot be undone, and this can — the toast's Undo puts
     the same obligation back in the same place, and the trail keeps both
     lines, so the record still shows it was taken off and put back. */
  const at = (c.obligations || []).indexOf(o);
  if(at < 0) return false;
  c.obligations.splice(at, 1);
  logAudit(c, 'Obligation', `Removed: ${o.desc}`);
  persist(c);
  if(window.renderObligationsSection) renderObligationsSection(c);
  obligationSurfacesChanged();
  toast(i18t('ob_removed_t'), 'ok', { action: { label: i18t('act_undo'), onClick: () => {
    const live = (window.getContract && getContract(c.id)) || c;
    live.obligations = live.obligations || [];
    if(live.obligations.includes(o)) return;
    live.obligations.splice(Math.min(at, live.obligations.length), 0, o);
    logAudit(live, 'Obligation', `Restored: ${o.desc}`);
    persist(live);
    if(window.renderObligationsSection) renderObligationsSection(live);
    obligationSurfacesChanged();
  } } });
  return true;
}
/* WITH A KEY IT OPENS THE OBLIGATION'S OWN PLACE (28 Sep 2026, the Insights
   Reminder Line's dots): that row is picked on the tab before it paints, and
   a tab left on Completed is put back on Outstanding, where an open one is. */
function obOpenContract(cid, key){
  /* AN OBLIGATION OPENS ITS CONTRACT'S OWN TABLE — the Board's Obligations
     view until 15 Oct 2026, the narrowed Obligations page since (the
     overnight work order, step 2; owner's "Go", 14 Oct 2026; was Home's
     Document on Jambo's Obligations tab, 11 Oct): the list's rows, a
     double-click, Enter and the narrow table's Open all land there, the row
     chosen when the press carries its key. The panel's Document door keeps
     the paper (obPanelActs). */
  if(key){
    if(typeof window.insSelect === 'function') insSelect('oblig:' + cid, key);
    /* THE ROW PRESSED IS THE ROW CHOSEN: the view's tab is moved to one that
       shows it (a completed row to Completed, an open one off a Completed or
       Overdue tab that would hide it to Outstanding) — else the view would
       choose its first row and the panel would describe, and Mark done, a
       different obligation */
    const c = window.getContract ? getContract(cid) : null;
    const r = c ? obtRowsOf(c).find(x => x._key === String(key)) : null;
    if(r && !obtPass(r, obtView(cid))) _obtView[cid] = r.st === 'done' ? 'done' : 'open';
    else if(!r && _obtView[cid] === 'done') _obtView[cid] = 'open';
  }
  /* the room's Obligations tab went home (the one-page Home plan, stage 5):
     the Board's Obligations view, the row chosen there the same way; the
     phone, where Home has no Board view, opens its own tab */
  /* SINCE 15 OCT 2026 the Board's view is gone (owner: "Obligations page,
     filtered"): the Obligations page narrowed to the contract, its own table,
     the row chosen there the same way */
  const phone = typeof window !== 'undefined' && window.innerWidth && window.innerWidth < 768;
  /* THE NEW LOOK: the contract's paper with its Obligations face, the row open (pd2ObGo; the platform review, 6 Nov 2026) */
  if(!phone && typeof window.pd2ObGo === 'function' && pd2ObGo(cid, key)) return;
  if(!phone && typeof window.obOpenOnPage === 'function' && obOpenOnPage(cid, key)) return;
  if(typeof window.roomOpenAt === 'function'){ roomOpenAt(cid, 'oblig'); return; }
  if(!window.openWorkspace) return;
  openWorkspace(cid);
  const c = window.getContract ? getContract(cid) : null;
  if(c && window.roomGoTab) try{ roomGoTab(c, 'oblig'); }catch(_){ globalThis.hatiQuiet?.('obligations:obOpenContract', _);}
}

/* ---- THE PANEL: one builder, two homes ---- */
function obPanelOpts(o, c, i, ctx){
  const theirs = obligationIsTheirs(o);
  const st = obligationStatusSay(o, c);
  const money = obligationMoneyVisible();
  /* who the reminder reaches, as its Reminders line below reads it: a member
     who cannot open the stream is named, and said not reminded */
  const m0 = theirs ? null : obligationReminderTo(o);
  const m = obligationReachable(m0, c);
  const typed = String((o && o.assignee) || '').trim() || (m0 && m0.name) || '';
  const whose = theirs
    ? _obEsc(ctx === 'page' ? i18t('ob_whose_theirs_cp', { cp: o.counterparty || c.counterparty || '' }) : i18t('ob_side_theirs'))
    : (m ? _obEsc(i18t('ob_whose_ours', { who: m.name || typed })) : `<span class="ins-unassigned">${_obEsc(i18t(typed ? 'ob_whose_ours_unknown' : 'ob_whose_ours_nobody', { who: typed }))}</span>`);
  const due = obligationDue(o);
  /* THE PAGE PANEL DRAWS THE DRAWING'S FOUR FACTS (SAP benchmark, owner: less
     clutter): Due, Repeats, Contract, Owner. The contract's own tab keeps all. */
  const facts = [
    { k:'due', label: i18t('ob_fact_due'), v: due ? _obEsc(obDay(due, true)) : '' },
    /* No money, no Amount (SAP benchmark, 9 Oct 2026): an empty box is not a fact. */
    money && obligationHasAmount(o) ? { k:'amount', label: i18t('ob_amount'), v: _obEsc(obligationMoneyText(obligationAmount(o), c)) }
      : (money && ctx === 'tab') ? { k:'amount', label: i18t('ob_amount'), v: '\u2014' } : null,
    { k:'whose', label: i18t('ob_f_whose'), v: whose },
    { k:'repeats', label: i18t('ob_f_repeats'), v: _obEsc(obRepeatsWord(o)) },
  ];
  if(ctx === 'page'){
    let owner = ''; try{ owner = (typeof window.contractOwnerName === 'function' && contractOwnerName(c)) || ''; }catch(_){ globalThis.hatiQuiet?.('obligations:obPanelOpts (1)', _); owner = ''; }
    const keep = facts.filter(x => x && (x.k === 'due' || x.k === 'repeats' || (x.k === 'amount')));
    facts.length = 0; keep.forEach(x => facts.push(x));
    facts.push({ k:'contract', label: i18t('ob_f_contract'), v: _obEsc(c.name || '') },
      { k:'owner', label: i18t('ins_f_owner'), v: _obEsc(owner) });
  }
  let kind = ''; try{ kind = (typeof window.cKind === 'function') ? cKind(c) : ''; }catch(_){ globalThis.hatiQuiet?.('obligations:obPanelOpts (2)', _); kind = ''; }
  const ref = _obEsc(window.contractRef ? contractRef(c) : c.id);
  const eyebrow = ctx === 'page'
    ? `<span class="ins-ref hati-ref">${ref}</span>${kind ? ' · ' + _obEsc(kind) : ''}`
    : `${_obEsc(theirs ? i18t('ob_side_theirs') : i18t('ob_side_ours'))} · ${_obEsc(obRepeatsWord(o))}`;
  const sub0 = theirs ? _obEsc(i18t('ob_sub_theirs', { cp: o.counterparty || c.counterparty || i18t('ob_side_theirs') }))
    : _obEsc(i18t('ob_sub_ours', { cp: c.counterparty || i18t('ob_side_theirs') }));
  /* the party's initials lead the line on the contract's tab, as drawn */
  const sub = ctx === 'tab' ? `<span class="ob-id">${obAvHtml(obPartyOf(o, c))}<span>${sub0}</span></span>` : sub0;
  const may = (typeof canEdit !== 'function') || canEdit();
  const menuHtml = (ctx === 'tab' && may) ? insMenuItemHtml({ k:'remove', label: i18t('ob_remove_cap'), icon:'trash', ruby:true, says: i18t('ob_remove_says') }) : '';
  const acts = obPanelActs(o, c, i, ctx);
  return {
    item: { id: obKeyOf(c.id, o, i) },
    head: { eyebrow, title: o.desc || '', sub, tone: st.tone, status: st.html, statusBeside: ctx === 'page',
      acts, menuHtml, moreAria: i18t('reg_more_actions') },
    acts,
    body: insKvHtml(facts) + obDocSectionHtml(o) + obChainSectionHtml(o, c)
      + (ctx === 'page' ? '' : obWordingSectionHtml(o))
      + insSecHtml(i18t('ob_sec_reminders'), '', `<p class="ins-p">${obligationReminderLine(o, c)} <button type="button" class="ui-link" data-ob-rem-more aria-expanded="false">${_obEsc(i18t('ob_rem_how'))}</button></p><p class="ins-p ob-rem-full" data-ob-rem-full hidden>${obligationReminderSay(o, c)}</p>`, 'ins-rem')
      + (ctx === 'page' ? obWordingSectionHtml(o) : obHistoryHtml(o, c))
      + (ctx === 'page' && typeof window.jlReadsHtml === 'function' ? jlReadsHtml(c) : ''),
    onMenu: act => { if(act === 'remove'){ const h = obLocate(obKeyOf(c.id, o, i)); if(h) Promise.resolve(obligationRemove(h.c, h.i)).catch(err => globalThis.hatiQuiet?.('obligations:onMenu', err)); } },
  };
}
/* DOES IT RENEW BY ITSELF — THE ONE READING (18 Nov 2026, the read-down bug): the contract's renewal type as its wording
   was read ('auto-renew', what the overnight run renews on, server runAutoRenewals); an older record's metadata flag
   counts too. Read down and a contract's own panels read it here; a field nothing writes (c.autoRenew) is never read. */
function contractRenewsItself(c){
  const m = (c && c.metadata) || {};
  return m.renewalType === 'auto-renew' || m.autoRenew === true || m.autoRenewal === true;
}
/* THE NEXT REMINDER'S DAY, as the Reminders line reads it (obligationReminderLine): empty where none goes — done, held
   behind an earlier step, no date, theirs, nobody to write to, or every reminder already gone */
function obligationReminderDay(o, c){
  if(!o || obState(o) === 'done') return '';
  const due = obligationDue(o); if(!due) return '';
  if(c && obligationWaits(o, c)) return '';   /* held back, or its deal on hold: none goes */
  if(obligationIsTheirs(o)) return '';
  if(!(obligationReachable(obligationReminderTo(o), c) || obligationOwnerTo(c))) return '';
  const d = daysUntil(due);
  const hit = obPriceSteps(o).concat([[-7], [0], [1]]).find(([k]) => d + k >= 0);
  return hit ? _obPlusDays(due, hit[0]) : '';
}
/* THE FIVE PARTS ON A CHOSEN DUTY (owner picked "Five Parts" by name, 18 Nov 2026): the duty and when as the headline,
   who owes whom under which contract under it, three numbers (days left or late, the next reminder, how often), the
   facts as rows (the contract a door, obOpenContract), the clause it came from quoted with its own Show it in the
   contract — or said plainly that none was recorded — and the duty's one act as the black button (Mark done; Chase on
   theirs), the same runs obPanelActs draws. The page's panel, the new look only; the contract's own tab is unchanged. */
function obPanelFive(o, c, i){
  const theirs = obligationIsTheirs(o), w = obligationWindow(o, c), due = obligationDue(o);
  const d = due ? daysUntil(due) : null;
  const cp = o.counterparty || c.counterparty || i18t('ob_side_theirs');
  const ref = window.contractRef ? contractRef(c) : c.id;
  const what = o.desc || '';
  const title = w === 'done' ? i18t('jov5_obp_t_done', { what }) : w === 'held' ? i18t('jov5_obp_t_held', { what }) : w === 'waiting' ? i18t('jov5_obp_t_wait', { what })
    : w === 'nodate' || d == null ? i18t('jov5_obp_t_nodate', { what })
    : w === 'overdue' ? i18tn('jov5_obp_t_late', -d, { what, n: -d }) : i18t('jov5_obp_t_due', { what, when: obligationRelWords(d) });
  const rem = obligationReminderDay(o, c);
  const glance = [
    w === 'done' ? { n: o.completedAt ? obDay(o.completedAt) : '—', l: i18t('jov5_obp_g_done') }
      : d == null ? { n: '—', l: i18t('jov5_obp_g_nodate') }
      : d < 0 ? { n: -d, l: i18t('jov5_obp_g_late'), warn: true } : { n: d, l: i18t('jov5_obp_g_left') },
    { n: rem ? obDay(rem) : i18t('jov5_obp_g_none'), l: i18t('jov5_obp_g_rem') },
    /* the tile says it in one word — Monthly · Quarterly · Annual · One-off (owner, 19 Nov 2026: "why dont you just say monthly?") */
    { n: obRecurLabel(String(o.recurring || 'none')), l: i18t('jov5_obp_g_repeats') }];
  const facts = [];
  if(due) facts.push({ mark: 'calendar', t: obDay(due, true), s: i18t('ob_fact_due') });
  if(obligationMoneyVisible() && typeof obligationHasAmount === 'function' && obligationHasAmount(o))
    facts.push({ mark: 'coins', t: obligationMoneyText(obligationAmount(o), c), s: i18t('ob_amount') });
  /* the contract a door (data-obp-contract, wired where the panel is painted): its paper with the Obligations face, this row open */
  facts.push({ mark: 'file', t: c.name || ref, s: [ref, i18t('jov5_obp_contract')].join(' · '), attr: 'data-obp-contract=""' });
  /* EDIT IS BACK ON THE DUTY'S PANEL (owner, 19 Nov 2026: "Build 1", as drawn): the one door the contract's own tab has
     (obPanelActs 'edit' → openObligationForm, the one edit pop-up), drawn only where that tab would draw it */
  if(obPanelActs(o, c, i, 'tab').some(a => a && a.k === 'edit')) facts.push({ mark: 'pencil', t: i18t('ob_edit_line'), s: i18t('ob_edit_line_s'), attr: 'data-obp-edit=""' });
  const from = String(o.quote || '').trim()
    ? { mark: 'file', t: '“' + String(o.quote).trim() + '”', quote: true, link: { label: i18t('ob_show_in_contract'), attr: 'data-ob-show=""' } }
    : { mark: 'alert', tone: 'amber', t: i18t('jov5_obp_noword'), s: i18t('jov5_obp_noword_s'), attr: 'data-obp-contract=""' };
  const acts = obPanelActs(o, c, i, 'page').filter(a => a && !a.disabled && (a.k === 'done' || a.k === 'chase'));
  const first = acts[0], second = acts[1];
  const act = first ? { say: theirs ? i18t('jov5_obp_act_theirs', { cp }) : i18t(obRepeatsWord(o, true) ? 'jov5_obp_act_repeat' : 'jov5_obp_act_once'),
    label: first.label, run: first.run, link: second ? { label: second.label, run: second.run } : null } : null;
  return { eyebrow: [i18t('jov5_obp_eb'), cp, ref].filter(Boolean).join(' · '), title,
    sub: theirs ? i18t('jov5_obp_s_theirs', { cp, name: c.name || ref }) : i18t('jov5_obp_s_ours', { cp, name: c.name || ref }),
    glance, groups: [{ label: i18t('jov5_obp_facts'), rows: facts }, { label: i18t('jov5_obp_from'), rows: [from] }], act,
    /* REMINDERS STAY ONE LINE, THE RULES BEHIND A LINK (the SAP benchmark's ruling; sap-lists-verify 3b/3d): the old
       panel's own section, as it was — who is reminded and when, or that nobody on our side is, never in amber */
    after: `<div class="jov5-sec ins-rem ob-rem-five"><p class="jov5-label">${_obEsc(i18t('ob_sec_reminders'))}</p><p class="ins-p">${obligationReminderLine(o, c)} <button type="button" class="ui-link" data-ob-rem-more aria-expanded="false">${_obEsc(i18t('ob_rem_how'))}</button></p><p class="ins-p ob-rem-full" data-ob-rem-full hidden>${obligationReminderSay(o, c)}</p></div>`,
    src: i18t('jov5_obp_src') };
}
/* A RENEWAL DECISION CHOSEN, in the five parts: the decision and its day as the headline, the contract's end under it,
   and Decide — the renewal's own door (needsYouGo 'renewal', as the row's Decide) — the black button */
function obDecisionFive(r){
  const c = r._c, d = r.days, ref = window.contractRef ? contractRef(c) : c.id;
  let end = ''; try{ end = String((typeof effectiveExpiry === 'function' ? effectiveExpiry(c) : c.expiry) || '').slice(0, 10); }catch(_){ globalThis.hatiQuiet?.('obligations:obDecisionFive', _); end = ''; }
  const open = () => obOpenContract(c.id, r._key);
  return { eyebrow: [i18t('jov5_obp_eb_dec'), c.counterparty, ref].filter(Boolean).join(' · '),
    title: i18t('jov5_obp_t_dec', { name: c.name || ref, when: obligationRelWords(d) }),
    sub: end ? i18t('jov5_obp_s_dec', { name: c.name || ref, cp: c.counterparty || '', day: obDay(end, true) }) : '',
    glance: [{ n: d, l: i18t('jov5_obp_g_left') }, { n: r.due ? obDay(r.due) : '—', l: i18t('ob_fact_due') }, { n: obRepeatsWord(r), l: i18t('jov5_obp_g_repeats') }],
    groups: [{ label: i18t('jov5_obp_facts'), rows: [{ mark: 'file', t: c.name || ref, s: [ref, i18t('jov5_obp_contract')].join(' · '), run: open }] }],
    act: { say: i18t('jov5_obp_act_dec'), label: i18t('ob_wk_decide'), run: () => { if(typeof window.needsYouGo === 'function') needsYouGo('renewal', c.id); } },
    src: i18t('jov5_obp_src') };
}
/* Paint the panel for one obligation, and wire the two presses inside its
   body that are not verbs in its head (Show it in the contract). The trail
   is read once where it is not on the record, and only the History section
   moves when it lands — a reader who arrowed on in the meantime is not
   thrown back (the contract panel's own rule for Latest). */
/* the page's panel is Jambo's: "Your week" with nothing chosen (his words
   counted from the list, obYourWeekSay), the week's ask box */
function obPanelJl(){
  return { jlHome: i18t('jl_w_week'), jlSay: obYourWeekSay, jlPh: i18t('jl_ph_week'), seat: 'obligations' };
}
function obPaintPanel(hostId, o, c, i, ctx, emptyMsg){
  /* Jambo's panel beside the page says what it holds (round 16): "Your week"
     with nothing chosen, "Obligation" with a row chosen */
  const jl = ctx === 'page' ? Object.assign({ jlWord: i18t('jl_w_obligation') }, obPanelJl()) : {};
  if(!o || !c){ insPaintPanel(Object.assign({ host: hostId, empty: emptyMsg }, jl)); if(ctx === 'page') obwPlaceKeep(); return; }
  /* the page's panel in the new look: the five parts (obPanelFive); the contract's own tab keeps its panel */
  if(ctx === 'page' && typeof window.newLookOn === 'function' && newLookOn() && typeof jamboOverviewHtml === 'function'){
    insPaintPanel(Object.assign({ host: hostId }, jl, { item: { id: obKeyOf(c.id, o, i) }, head: false,
      body: `<div class="jl-words is-ov ob-five">${jamboOverviewHtml(obPanelFive(o, c, i), 'obp')}</div>` }));
    obwPlaceKeep();
    /* the panel's two doors by name, as the old panel's were (Show it in the contract keeps data-ob-show) */
    const h5 = document.getElementById(hostId);
    h5?.querySelector('[data-ob-show]')?.addEventListener('click', () => obligationShowInContract(c.id, o.quote || ''));
    h5?.querySelectorAll('[data-obp-contract]').forEach(b => b.addEventListener('click', () => obOpenContract(c.id, obKeyOf(c.id, o, i))));
    h5?.querySelector('[data-obp-edit]')?.addEventListener('click', () => { const ed = obPanelActs(o, c, i, 'tab').find(a => a && a.k === 'edit'); if(ed) ed.run(); });
    h5?.querySelector('[data-ob-rem-more]')?.addEventListener('click', e => { const full = h5.querySelector('[data-ob-rem-full]'); if(!full) return;
      full.hidden = !full.hidden; e.currentTarget.setAttribute('aria-expanded', full.hidden ? 'false' : 'true'); });
    return;
  }
  const opts = obPanelOpts(o, c, i, ctx);
  insPaintPanel(Object.assign({ host: hostId }, jl, opts));
  if(ctx === 'page') obwPlaceKeep();   // the chosen row survives a refresh
  const host = document.getElementById(hostId);
  if(!host) return;
  host.querySelector('[data-ob-show]')?.addEventListener('click', () => obligationShowInContract(c.id, o.quote || ''));
  host.querySelector('[data-ob-rem-more]')?.addEventListener('click', e => {
    const full = host.querySelector('[data-ob-rem-full]'); if(!full) return;
    full.hidden = !full.hidden;
    e.currentTarget.setAttribute('aria-expanded', full.hidden ? 'false' : 'true');
  });
  if(obligationHistory(o, c) !== null) return;
  const api = (typeof API_MODE === 'function') && API_MODE();
  const key = opts.item.id;
  const paintHist = st => {
    if(!host.isConnected || !host._ins || !host._ins.item || host._ins.item.id !== key) return;
    const sec = host.querySelector('.ins-hist'); if(!sec) return;
    const live = window.getContract ? (getContract(c.id) || c) : c;
    const h = obLocate(key);
    const wrap = document.createElement('div');
    wrap.innerHTML = obHistoryHtml(h ? h.o : o, live, st);
    if(wrap.firstElementChild) sec.replaceWith(wrap.firstElementChild);
  };
  /* Only what the list left out — see insLatest's loader (26 Sep 2026). */
  const load = (typeof restoreHeavyFields === 'function') ? restoreHeavyFields
    : (typeof ensureFull === 'function') ? ensureFull : null;
  if(!api || !load){ paintHist('none'); return; }
  Promise.resolve().then(() => load(c)).then(() => paintHist(null)).catch((err) => { globalThis.hatiQuiet?.('obligations:obPaintPanel', err); return paintHist('failed'); });
}

/* ---- THE LIST: grouped by when, the money each group adds up to ----
   `ctx` 'page' names the contract on each row's second line; 'tab' says the
   row's own facts, because the contract is the page it sits on. */
function obListHtml(rows, ctx, c1){
  /* No money on any row, no Amount column (SAP benchmark, 9 Oct 2026). */
  /* THE CONTRACT'S TAB DRAWS THE DRAWING EXACTLY (owner, 9 Oct 2026, batch 3):
     an Amount column always, the party's initials on each row, and an
     unassigned duty of ours says "Nobody" in amber. The Obligations PAGE keeps
     batch 1's rulings (Amount only with money, "Unassigned" in grey). */
  const tabDrawn = ctx === 'tab';
  const money = obligationMoneyVisible() && (tabDrawn || (rows || []).some(r => obligationHasAmount(r)));
  const cols = [
    { t: i18t('ob_col_when'), w: 132 },
    { t: i18t('ob_col_what') },
    { t: i18t('ob_f_whose'), w: 132 },
    ...(money ? [{ t: i18t('ob_amount'), w: 112, r: true }] : []),
  ];
  const tr = (r, W) => {
    const c = r._c || c1;
    const due = obligationDueSay(r, c);
    if(W && obligationDue(r) && /^(overdue|later|w\d)$/.test(W.k)) due.day = obWeekDay(obligationDue(r), W.k === 'overdue' || W.k === 'later');
    const line2 = ctx === 'page' ? obPageLine2(r, c) : obligationFactsLine(r, c, false);
    return `<tr data-ins-row data-ob-key="${_obEsc(r._key)}" tabindex="-1">
      <td><span class="ins-c2"><b>${_obEsc(due.day)}</b><span class="${due.cls}">${_obEsc(due.sub)}</span></span></td>
      <td>${ctx === 'page' || tabDrawn ? `<span class="ob-id">${obAvHtml(tabDrawn ? obPartyOf(r, c) : (r.counterparty || (c && c.counterparty) || ''))}` : ''}<span class="ins-c2"><b title="${_obEsc(r.desc || '')}">${_obEsc(r.desc || '')}</b><span>${line2}</span></span>${ctx === 'page' || tabDrawn ? '</span>' : ''}</td>
      <td>${obWhoCellHtml(r, tabDrawn)}</td>
      ${money ? `<td class="r">${obAmountCellHtml(r, c)}</td>` : ''}
    </tr>`;
  };
  let body = '';
  if(ctx === 'page'){
    /* WEEK BY WEEK on the page (round 16): the groups are weeks, the day a
       weekday ("Mon 19"), a later week folded to one line saying what is in it.
       AS DRAWN (the owner's "build all the gaps", 18 Oct 2026): each week is a
       card of its own — its head (a caret that folds it, its name, its count,
       what it holds, the money it moves), then its rows: the day, who acts
       (initials, the other side's letters, a grey ring for nobody, Jambo's
       face for his finds), what and where, and the row's one act
       (obwRowActHtml). No Whose or Amount column: who is the face and the
       line, the money is the week's. `c1` carries Jambo's finds here. */
    /* THE LIST LANGUAGE (owner, 27 Oct 2026: "keep" the week groups): the duty leads with its mark, then
       what kind it is, when it is due, and the money on it, before its one act */
    const wcols0 = [{ t: i18t('ob_col_what') }, { t: i18t('ob_col_kind'), w: 104 }, { t: i18t('ob_col_when'), w: 120 }, { t: i18t('ob_col_amount'), w: 112, r: true }, { t: i18t('ob_col_act'), w: 140, r: true }];
    /* Late's card has no day column: its day stands beside its act */
    const lcols = [{ t: i18t('ob_col_what') }, { t: i18t('ob_col_act'), w: 240, r: true }];
    const OBW_SPREAD = [{ k: 'party', t: i18t('cu_col_customer'), w: 170, spread: 1 }, { k: 'ref', t: i18t('reg_col_ref'), w: 100, spread: 1 }, { k: 'whose', t: i18t('ob_f_whose'), w: 140, spread: 1 }];
    /* THE LIST'S COLUMNS (owner, 28 Oct 2026, listCols): the duty, its day and its act always stand; where the
       room is short Kind steps aside first, then Amount; one answer for every week's card */
    const OBW_DEFS = [Object.assign({ k: 'name' }, wcols0[0]), ...OBW_SPREAD, { k: 'kind', t: wcols0[1].t, w: 104, rank: 1 }, { k: 'when', t: wcols0[2].t, w: 120 },
      { k: 'amount', t: wcols0[3].t, w: 112, r: true, rank: 2 }, { k: 'act', t: wcols0[4].t, w: 140, r: true }];
    const FIT = typeof listCols === 'function' ? listCols('obligations', OBW_DEFS, () => obwRepaintRows()) : { cols: OBW_DEFS.filter(d => !d.spread), spread: false };
    _obwSP = !!FIT.spread;
    const fitK = new Set(FIT.cols.map(c => c.k));
    _obwKeep = (_obwSP ? OBW_DEFS : OBW_DEFS.filter(d => !d.spread)).map(d => fitK.has(d.k));
    wcols0.splice(0, wcols0.length, ...FIT.cols.map((c, i) => Object.assign({}, c, i === 0 ? { name: true } : {})));
    if(_obwSP) lcols.splice(1, 0, ...FIT.cols.filter(c => c.spread));
    let html = '';
    for(const W of obWeekGroups(rows)){
      const wcols = W.k === 'overdue' ? lcols : wcols0;
      /* Jambo's finds ride in their week as rows of their own (`_find`), never
         counted as promises and never a band */
      const own = { ...W, rows: W.rows.filter(r => !r._find) };
      const shut = obwWeekShut(W);
      /* a week folded shut says what it holds (Late too); an open one its
         sub-line. "Private" rides only a shut week's line: open, the row
         wears its own lock */
      const said = shut ? obWeekSaid(own.rows) + obWeekOneWho(own.rows) : '';
      const sub = shut ? '' : obWeekSub(own);
      const priv = shut && own.rows.some(obwRowPrivate) ? `<span class="obw-priv">${typeof icon === 'function' ? icon('lock', 'w-3 h-3') : ''}${_obEsc(i18t('ob_wk_private'))}</span>` : '';
      const money = obWeekMoneyHtml(own);
      const rng = [W.range, sub].filter(Boolean).join(' · ');
      const head = `<button type="button" class="ob-wk-fold" data-obw-week="${W.k}" aria-expanded="${shut ? 'false' : 'true'}"><i class="ob-wk-car" aria-hidden="true"></i>${_obEsc(W.word)}</button>`;
      const rowsHtml = W.rows.map(r => r._find ? obwKeepTds(obwFindsRowHtml(r)) : W.k === 'overdue' ? obwWeekRowHtml(r, W) : obwKeepTds(obwWeekRowHtml(r, W))).join('')
        .replace(/<tr (data-ins-row|class="obw-finds") /g, shut ? '<tr hidden $1 ' : '<tr $1 ');
      html += `<section class="obw-wk${shut ? ' is-shut' : ''}" data-obw-card="${W.k}"><table class="ins-lt ob-lt obw-wk-lt" data-list-seat="obligations"><colgroup>${
        wcols.map(c => typeof listColTag === 'function' ? listColTag(c) : `<col${c && c.w ? ` style="width:${c.w}px"` : ''}>`).join('')}</colgroup><thead${html || W.k === 'overdue' ? ' class="sr-only"' : ' class="obw-heads"'}><tr>${
        wcols.map(c => `<th${c.r ? ' class="r"' : ''}>${_obEsc(c.t)}${W.k !== 'overdue' && typeof listGripHtml === 'function' && c.k ? listGripHtml('obligations', c.k) : ''}</th>`).join('')}</tr></thead><tbody>`
        + `<tr class="ins-grp${W.fold ? ' is-fold' : ''}${shut ? ' is-shut' : ''}" data-ob-win="${W.win}" data-ob-week="${W.k}"><td colspan="${wcols.length}"><span class="ins-g">${head}<span class="n obw-n">${own.rows.length}</span>${
          rng ? `<span class="ob-wk-rng">${_obEsc(rng)}</span>` : ''}${
          said ? `<span class="ob-wk-said" title="${_obEsc(said)}">${_obEsc(said)}</span>` : ''}${priv}${
          money ? `<span class="ins-g-r">${money}</span>` : ''}</span></td></tr>`
        + rowsHtml + '</tbody></table></section>';
    }
    return { cols: wcols0, body, html };
  }
  for(const [k, key, tone] of OB_WINDOWS){
    const g = rows.filter(r => r.win === k);
    if(!g.length) continue;
    const mw = obMoneyWords(g, ctx === 'tab' ? c1 : null);
    body += `<tr class="ins-grp" data-ob-win="${k}"><td colspan="${cols.length}"><span class="ins-g"><i class="ins-dot2 is-${tone}" aria-hidden="true"></i>${_obEsc(i18t(key))}<span class="n">${g.length}</span>${
      mw.text || mw.left ? `<span class="ins-g-r">${_obEsc(mw.text)}${obMoneyLeftHtml(mw)}</span>` : ''}</span></td></tr>` + g.map(r => tr(r)).join('');
  }
  return { cols, body };
}

/* ---- WEEK BY WEEK (round 16 of the redesign: the owner picked "Week by
   week" by name, 17 Oct 2026, and said yes to Monday to Friday everywhere) ----
   On the Obligations PAGE the open work groups by the WEEK it falls in, the
   working week as the calendar draws it: Late on top, This week and Next week
   open, each later week of the six the calendar shows folded to one line that
   says what is in it, then Later. A Saturday or Sunday opens the working week
   ahead, as the calendar's calWeekStart does; a date that falls on a weekend
   stays in its own week with its own weekday. ONE READING, obWeekKeyOf; the
   contract's tab, the report and the phone keep the windows (OB_WINDOWS). */
const OB_WEEKS_SHOWN = 6;
const _obIsoLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function obWeekMonday(iso){
  const d = new Date(String(iso || '').slice(0, 10) + 'T00:00:00');
  if(isNaN(d.getTime())) return null;
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
/* The Monday of the working week "this week" names: today's, or the next one
   on a Saturday or a Sunday. */
function obThisMonday(){
  const t = new Date(((typeof todayISO === 'function') ? todayISO() : _obIsoLocal(new Date())) + 'T00:00:00');
  if(t.getDay() === 6 || t.getDay() === 0) t.setDate(t.getDate() + (t.getDay() === 6 ? 2 : 1));
  return obWeekMonday(_obIsoLocal(t));
}
function obWeekKeyOf(r){
  if(!r || r.win === 'overdue' || r.win === 'nodate' || r.win === 'waiting' || r.win === 'held' || r.win === 'done') return r ? r.win : 'nodate';
  const mon = obWeekMonday(obligationDue(r)), base = obThisMonday();
  if(!mon || !base) return 'nodate';
  const k = Math.max(0, Math.round((mon - base) / (7 * 864e5)));
  return k >= OB_WEEKS_SHOWN ? 'later' : 'w' + k;
}
/* "19–23 October", "29 October – 2 November": Monday to Friday, in the
   reader's language. */
function obWeekRange(k){
  const base = obThisMonday(); if(!base) return '';
  const a = new Date(base); a.setDate(a.getDate() + 7 * Number(String(k).slice(1)));
  const z = new Date(a); z.setDate(z.getDate() + 4);
  const loc = (typeof langLocale === 'function') ? langLocale() : 'en-GB';
  try{
    return a.getMonth() === z.getMonth()
      ? `${a.getDate()}–${z.toLocaleDateString(loc, { day: 'numeric', month: 'long' })}`
      : `${a.toLocaleDateString(loc, { day: 'numeric', month: 'long' })} – ${z.toLocaleDateString(loc, { day: 'numeric', month: 'long' })}`;
  }catch(_){ globalThis.hatiQuiet?.('obligations:obWeekRange', _); return ''; }
}
function obWeekGroups(rows){
  const keys = ['overdue', ...Array.from({ length: OB_WEEKS_SHOWN }, (_, i) => 'w' + i), 'later', 'nodate', 'waiting', 'held', 'done'];
  const by = {}; (rows || []).forEach(r => { const k = obWeekKeyOf(r); (by[k] = by[k] || []).push(r); });
  const winOf = k => /^w\d$/.test(k) ? 'week' : k;
  return keys.filter(k => by[k] && by[k].length).map(k => {
    const n = /^w(\d)$/.test(k) ? Number(k.slice(1)) : -1;
    const word = k === 'overdue' ? i18t('ob_wk_late') : n === 0 ? i18t('ob_wk_this') : n === 1 ? i18t('ob_wk_next') : n > 1 ? obWeekRange(k) : i18t('ob_w_' + k);
    return { k, win: winOf(k), rows: by[k], word, range: n === 0 || n === 1 ? obWeekRange(k) : '',
      tone: k === 'overdue' ? 'ruby' : n === 0 ? 'amber' : n > 0 ? 'steel' : obWinTone(k), fold: n > 1 || k === 'later' };
  });
}
/* What a folded week holds, in one line: its first two promises, then +N. */
function obWeekSaid(rows){
  const t = (rows || []).map(r => String(r.desc || '').trim()).filter(Boolean);
  return t.slice(0, 2).join(' · ') + (t.length > 2 ? ' · ' + i18t('ob_wk_more', { n: t.length - 2 }) : '');
}
/* The weekday as the week groups say it: "Mon 19"; Late and Later carry the
   month too ("Fri 16 Oct"). */
function obWeekDay(iso, withMonth){
  const d = new Date(String(iso || '').slice(0, 10) + 'T00:00:00');
  if(isNaN(d.getTime())) return '';
  const loc = (typeof langLocale === 'function') ? langLocale() : 'en-GB';
  try{
    const wd = d.toLocaleDateString(loc, { weekday: 'short' });
    return `${wd} ${withMonth ? d.toLocaleDateString(loc, { day: 'numeric', month: 'short' }) : d.getDate()}`;
  }catch(_){ globalThis.hatiQuiet?.('obligations:obWeekDay', _); return obDay(iso); }
}
/* WHICH LATER WEEKS ARE OPEN, per sitting: a press on the week's line opens
   or folds it; "Open every week" opens them all. AS DRAWN every week's card
   carries its caret (▾ open, ▸ folded): Late, This week and Next week open by
   themselves and a press folds them too (`_obwWeeksShut`); the later weeks
   open only when pressed. Nothing stored. */
let _obwWeeksAll = false;
const _obwWeeksOpen = new Set();
const _obwWeeksShut = new Set();
const obWeekFolds = k => /^w[2-9]$/.test(String(k)) || k === 'later';
function obwWeekOpen(k){ return _obwWeeksAll || _obwWeeksOpen.has(k); }
function obwWeekShut(W){ return W.fold ? !obwWeekOpen(W.k) : (!_obwWeeksAll && _obwWeeksShut.has(W.k)); }
function obwWeekToggle(k){
  if(_obwWeeksAll){ _obwWeeksAll = false; obWeekGroups((typeof obwBook === 'function') ? obwBook() : []).forEach(W => { if(W.fold) _obwWeeksOpen.add(W.k); }); }
  if(obWeekFolds(k)){ if(_obwWeeksOpen.has(k)) _obwWeeksOpen.delete(k); else _obwWeeksOpen.add(k); }
  else if(_obwWeeksShut.has(k)) _obwWeeksShut.delete(k); else _obwWeeksShut.add(k);
}
function obwWeeksAll(on){ _obwWeeksAll = !!on; _obwWeeksOpen.clear(); _obwWeeksShut.clear(); }

/* ---- THE WEEK AS DRAWN (round 16 "Week by week", option 2; the owner's
   "build all the gaps", 18 Oct 2026) ----
   What the first build left out: each row's own act (Mark done · Chase or
   "Chase again" · Decide), Jambo's finds as a row in their week, each week's
   sub-line ("19–23 October · both theirs", "a renewal decision", "nothing to
   pay", a folded week's "Private" and "we pay …"), the head's "11 outstanding ·
   1 overdue", and Jambo's panel saying the week. Every press ends in an
   existing door: obligationMarkDone through openObligationDone, the chase
   route through obligationChase, the renewal card through needsYouGo, the
   review desk through runFindObligations. */

/* A RENEWAL DECISION IS A ROW OF ITS WEEK: a decision still to make on a
   contract the reader can see — the Calendar's own reading (renewalDecided,
   renewalDecisionDate), its notice deadline today or inside RENEWAL_WINDOW_DAYS,
   owned by the contract's owner. A row of the page, never an obligation:
   nothing is written; its Decide is the renewal card's own door. */
const OBW_DEC_KEY = '::~renewal';
function obwDecisions(){
  const out = [];
  (state.contracts || []).forEach(c => {
    if(!c || c.status === 'Declined' || c.archived || c._codeNamed) return;
    if(window.canAccessFolder && !canAccessFolder(c.folder)) return;
    if(typeof renewalDecided === 'function' && renewalDecided(c)) return;
    const dd = renewalDecisionDate(c); if(!dd) return;
    const d = (typeof daysUntil === 'function') ? daysUntil(dd) : null;
    if(d == null || !isFinite(d) || d < 0 || d > RENEWAL_WINDOW_DAYS) return;
    let owner = ''; try{ owner = (typeof window.contractOwnerName === 'function' && contractOwnerName(c)) || ''; }catch(_){ globalThis.hatiQuiet?.('obligations:obwDecisions', _); owner = ''; }
    const ref = (typeof window.contractRef === 'function') ? contractRef(c) : c.id;
    const o = { id: '', _dec: true, desc: i18t('ob_wk_dec_desc', { name: c.name || ref }), due: dd, party: 'us', assignee: owner,
      recurring: 'none', status: 'open', cid: c.id, cname: c.name || '', counterparty: c.counterparty || '' };
    out.push({ ...o, st: 'open', band: obligationBand(o, c), win: obligationWindow(o, c), _c: c, _i: -1, days: d, _key: c.id + OBW_DEC_KEY });
  });
  return out;
}
/* JAMBO'S FINDS STILL WAITING, per contract: what the arrival read held back
   for the review desk and nobody has decided (obReviewWaiting, the desk's own
   count). One row each, on this week's first line. */
function obwFinds(){
  return (state.contracts || []).filter(c => c && c.status !== 'Declined' && !c.archived && !c._codeNamed
    && (!window.canAccessFolder || canAccessFolder(c.folder)))
    .map(c => ({ c, n: obwFindN(c) })).filter(x => x.n > 0);
}
/* JAMBO'S FINDS ARE COUNTED ONCE PER CONTRACT, NOT ON EVERY PAINT (owner, 10 Nov 2026: "the agenda page seems to be
   slow" — 592 finds were matched against every duty on each repaint of the Calendar's and Obligations' panels): a
   contract's count is kept while its reading, its duties and its review answers are the same arrays at the same
   lengths and the record's version has not moved; any of those changing counts it again (obReviewWaiting, the one
   count) */
const _obwFindMemo = new Map();
function obwFindN(c){
  const t = (typeof window !== 'undefined' && typeof window.triageOf === 'function') ? window.triageOf(c) : null;
  const o = t && t.steps && t.steps.oblig, found = (o && o.ok && Array.isArray(o.found)) ? o.found : null;
  if(!found || !found.length){ _obwFindMemo.delete(c && c.id); return 0; }
  /* the review's answers read RAW (c.obReview, its two lists' lengths): obReviewOf hashes the whole wording */
  const rv = c.obReview || null, obs = c.obligations || null;
  const key = [c._v, obs ? obs.map(x => x && x.desc).join('\u0001') : '', found.length, rv && rv.hash, rv && rv.added ? rv.added.length : 0, rv && rv.skipped ? rv.skipped.length : 0].join('|');
  const m = _obwFindMemo.get(c.id);
  if(m && m.key === key && m.found === found && m.obs === obs && m.rv === rv) return m.n;
  const n = obReviewWaiting(c).length;
  _obwFindMemo.set(c.id, { key, found, obs, rv, n });
  return n;
}
/* the finds as rows of their week: dated today, so they stand on this week's
   first line ("Mon 19 · today") */
function obwFindRows(){
  const today = (typeof todayISO === 'function') ? todayISO() : _obIsoLocal(new Date());
  return obwFinds().map(x => ({ _find: true, _c: x.c, n: x.n, cid: x.c.id, desc: '', due: today, win: 'week', st: 'open', band: 'week', days: 0, _key: x.c.id + '::~finds' }));
}
/* "Navira Supermarkets’ …", "Kalimo Sugar’s …"; Swedish adds an s unless the
   name already ends in s, x or z. */
function obPossessive(name){
  const n = String(name || '').trim(); if(!n) return '';
  const sv = (typeof langId === 'function' ? langId() : '') === 'sv';
  return sv ? (/[sxz]$/i.test(n) ? n : n + 's') : (/s$/i.test(n) ? n + '’' : n + '’s');
}
function obwFindsRowHtml(x){
  const c = x._c || x.c, n = x.n;
  const doc = [obPossessive(c.counterparty || ''), c.name || ((typeof contractRef === 'function') ? contractRef(c) : c.id)].filter(Boolean).join(' ');
  const face = (typeof jamboFaceHtml === 'function') ? jamboFaceHtml('hello', 22, 'obw-jf').replace('<img', '<img data-ink-exempt') : '';
  const today = obWeekDay((typeof todayISO === 'function') ? todayISO() : _obIsoLocal(new Date()), false);
  const may = (typeof canEdit !== 'function') || canEdit();
  return `<tr class="obw-finds" data-obw-finds="${_obEsc(c.id)}">
      <td><span class="ob-id"><i class="obw-av is-jambo" aria-hidden="true">${face}</i><span class="ins-c2"><b title="${_obEsc(i18tn('ob_finds_t', n, { n, doc }))}">${_obEsc(i18tn('ob_finds_t', n, { n, doc }))}</b><span>${_obEsc(i18tn('ob_finds_sub', n, { n }))}</span></span></span></td>
      ${_obwSP ? `<td${c.counterparty ? ` title="${_obEsc(c.counterparty)}"` : ''}>${_obEsc(c.counterparty || '\u2014')}</td><td>${obwRefHtml({ cid: c.id }, c)}</td><td></td>` : ''}
      <td></td>
      <td><span class="ins-c2"><b>${_obEsc(today)}</b><span>${_obEsc(i18t('ob_wk_today'))}</span></span></td>
      <td></td>
      <td class="r">${may ? `<button type="button" class="ui-btn ui-btn-sm obw-act" data-obw-act="review" data-obw-cid="${_obEsc(c.id)}" title="${_obEsc(i18t('ob_finds_go_title'))}">${_obEsc(i18t('ob_finds_go', { n }))}</button>` : ''}</td>
    </tr>`;
}
/* a row whose contract sits in a private stream: it wears the lock, and its
   money adds into no week's sum (private streams' money adds nowhere) */
function obwRowPrivate(r){
  const c = r && r._c;
  return !!(c && typeof window.streamIsPrivate === 'function' && window.streamIsPrivate(c.folder));
}
/* WHAT AN OPEN WEEK HOLDS, in a few words after its dates: its renewal
   decisions first ("a renewal decision"); else whose it is when one side holds
   it all ("both theirs", "all yours"); else nothing. Late says what late
   means here. */
function obWeekSub(W){
  if(W.k === 'overdue') return i18t('ob_wk_late_sub');
  if(!/^w\d$/.test(W.k)) return '';
  const rows = W.rows || [];
  const d = rows.filter(r => r._dec).length;
  if(d) return i18tn('ob_wk_decs', d, { n: d });
  if(!rows.length) return '';
  const n = rows.length, k = n === 1 ? '1' : n === 2 ? '2' : 'n';
  if(rows.every(r => obligationIsTheirs(r))) return i18t('ob_wk_theirs_' + k);
  if(rows.every(r => !obligationIsTheirs(r) && obligationIsMine(r))) return i18t('ob_wk_yours_' + k);
  return '';
}
/* a folded week of one row says whose it is ("Rebate reconciliation · nobody
   owns it yet") */
function obWeekOneWho(rows){
  if(!rows || rows.length !== 1) return '';
  const r = rows[0];
  if(r._dec) return ' · ' + i18tn('ob_wk_decs', 1, { n: 1 });
  if(obligationIsTheirs(r)) return ' · ' + i18t('ob_wk_theirs_1');
  const m = obligationReminderTo(r);
  if(!m) return ' · ' + i18t('ob_wk_nobody');
  return ' · ' + (obligationIsMine(r) ? i18t('ob_wk_yours_1') : (m.name || ''));
}
/* THE MONEY A WEEK MOVES: "we pay KES 258K", "they pay …" — through the page's
   one converter (obwHomeSum), a row in a private stream left out; This week
   says "nothing to pay" when it moves none. */
function obWeekMoneyHtml(W){
  if(!obligationMoneyVisible()) return '';
  const rows = (W.rows || []).filter(r => !r._dec && !obwRowPrivate(r) && obState(r) !== 'done');
  const fmt = n => (typeof window.fmtMoneyShort === 'function' ? fmtMoneyShort(n) : String(n));
  const ours = obwHomeSum(rows.filter(r => !obligationIsTheirs(r))), theirs = obwHomeSum(rows.filter(obligationIsTheirs));
  const parts = [];
  if(ours.sum) parts.push(i18t('ob_wk_pay', { amt: fmt(ours.sum) }));
  if(theirs.sum) parts.push(i18t('ob_wk_paid', { amt: fmt(theirs.sum) }));
  const left = Object.values(ours.missing || {}).concat(Object.values(theirs.missing || {})).reduce((a, b) => a + b, 0);
  const codes = [...new Set(Object.keys(ours.missing || {}).concat(Object.keys(theirs.missing || {})))];
  if(!parts.length && !left) return W.k === 'w0' ? _obEsc(i18t('ob_wk_no_pay')) : '';
  return _obEsc(parts.join(' · ')) + obMoneyLeftHtml({ left, codes });
}
/* WHO ACTS, AS A FACE: our colleague's initials, the other side's letters in
   their own tint, a grey ring where nobody owns it yet */
function obwRowAvHtml(r, c){
  if(obligationIsTheirs(r)){
    const p = r.counterparty || (c && c.counterparty) || '';
    return `<i class="obw-av is-theirs" title="${_obEsc(p)}" aria-hidden="true">${_obEsc(obInitials(p) || '—')}</i>`;
  }
  const m = obligationReminderTo(r);
  if(!m) return `<i class="obw-av is-nobody" title="${_obEsc(i18t('ob_wk_nobody'))}" aria-hidden="true"></i>`;
  return `<i class="obw-av" title="${_obEsc(m.name || '')}" aria-hidden="true">${_obEsc(obInitials(m.name))}</i>`;
}
/* THE ROW'S SECOND LINE, as drawn: the party, the reference, then what kind
   of promise it is — how often, "theirs" (and when it was chased), a
   colleague's name, "nobody owns it yet", or a decision's "notice deadline" */
/* ROOM TO SPREAD (owner, 28 Oct 2026): where the week has the room, the party, the reference and who
   acts are columns of their own (_obwSP, listSpread); what is left of the line (the step, how often, a
   chase, who did it) stays under the duty, and only where there is something to say */
let _obwSP = false, _obwKeep = null;
/* a week row's cells, the ones this paint keeps (listCols; a table's cells are never nested) */
function obwKeepTds(html){
  if(!_obwKeep || _obwKeep.every(Boolean)) return html;
  let i = 0; return String(html).replace(/<td[\s\S]*?<\/td>/g, m => _obwKeep[i++] === false ? '' : m);
}
const obwRefHtml = (r, c) => (window.refHtml && (c || r.cid) ? refHtml(c || r.cid) : _obEsc(r.cid || (c && c.id) || ''));
/* the line's words stand at the head of their own cell: a capital, as a column says it */
const obwCap = w => { const t = String(w || ''); return t ? t.charAt(0).toLocaleUpperCase() + t.slice(1) : t; };
function obwWhoHtml(r){
  if(r._dec) return _obEsc(obwCap(i18t('ob_wk_notice')));
  if(obligationIsTheirs(r)) return _obEsc(obwCap(i18t('ob_wk_theirs_1')));
  const m = obligationReminderTo(r);
  if(!m) return `<span class="ins-unassigned">${_obEsc(obwCap(i18t('ob_wk_nobody')))}</span>`;
  return _obEsc(obligationIsMine(r) ? obwCap(i18t('ob_wk_yours_1')) : (m.name || ''));
}
function obwLine2(r, c){
  const sp = _obwSP;
  const bits = sp ? [] : [ _obEsc(r.counterparty || (c && c.counterparty) || ''), obwRefHtml(r, c) ].filter(Boolean);
  if(r._dec){ if(!sp) bits.push(_obEsc(i18t('ob_wk_notice'))); return bits.join(' · '); }
  const s = obligationStepNo(r, c);
  if(s) bits.push(_obEsc(i18t('ob_step_low', { n: s.n, of: s.of })));
  const rk = OB_REPEAT_KEY[String(r.recurring || 'none')];
  if(rk) bits.push(_obEsc(i18t(rk.replace('ob_rep_', 'ob_wk_rep_'))));   // "monthly", as drawn
  const done = obState(r) === 'done';
  if(obligationIsTheirs(r)){
    if(!sp) bits.push(_obEsc(i18t('ob_wk_theirs_1')));
    const at = r.chaseFirmAt || r.chasedAt;
    if(at && !done) bits.push(`<span class="obw-chase-on">${_obEsc(i18t(r.chaseFirmAt ? 'ob_wk_chased_again' : 'ob_chased_short', { date: obDay(at) || at }))}</span>`);
  } else {
    const m = obligationReminderTo(r);
    if(sp){ /* who acts is its own column */ }
    else if(!m) bits.push(`<span class="ins-unassigned">${_obEsc(i18t('ob_wk_nobody'))}</span>`);
    else if(!obligationIsMine(r)) bits.push(_obEsc(m.name || ''));
    /* yours, said in words now the mark leads the row in the initials' place (the list language) */
    else bits.push(_obEsc(i18t('ob_wk_yours_1')));
  }
  if(done && r.completedBy) bits.push(_obEsc(i18t('ob_done_by', { who: r.completedBy })));
  return bits.join(' · ');
}
/* THE ROW'S ONE ACT, as drawn — Mark done on ours that is the reader's (or
   nobody's yet), Chase / Chase again on theirs, Decide on a renewal decision.
   None on a step still waiting on an earlier one, on a done row, or for a
   reader who may not change anything (the panel says why). */
function obwRowActHtml(r, c){
  const may = (typeof canEdit !== 'function') || canEdit();
  if(!may || obState(r) === 'done' || r.band === 'waiting' || r.band === 'held' || r.win === 'waiting' || r.win === 'held') return '';
  const key = _obEsc(r._key || '');
  const btn = (k, label, title, extra) => `<button type="button" class="ui-btn ui-btn-sm obw-act${extra || ''}" data-obw-act="${k}" data-obw-key="${key}"${title ? ` title="${_obEsc(title)}"` : ''}>${_obEsc(label)}</button>`;
  if(r._dec) return btn('decide', i18t('ob_wk_decide'), i18t('ob_wk_decide_title'));
  if(obligationIsTheirs(r)){
    if(!r.id) return '';
    const again = (typeof obChaseFirm === 'function') ? obChaseFirm(r) : !!r.chasedAt;
    return btn('chase', i18t(again ? 'ob_wk_chase_again' : 'ob_chase'), i18t(again ? 'ob_chase_firm_title' : 'ob_chase_title'));
  }
  if(obligationIsMine(r) || !obligationReminderTo(r)) return btn('done', i18t('ob_mark_done'), '');
  return '';
}
/* THE ROW'S MARK (the list language, 27 Oct 2026): done a ticked circle, late a triangle, due this week a
   half circle in amber, theirs a clock in steel, the rest a dashed circle — read off the same state
   the row already reads (obState, the week it sits in) */
function obwRowMarkHtml(r, W){
  if(typeof listMarkHtml !== 'function') return '';
  /* the new look: the SAP way mark (listSapMarkHtml); late is never ruby, it is still somebody's move */
  if(typeof listSapOn === 'function' && listSapOn())
    return listSapMarkHtml(obState(r) === 'done' ? 'done' : obligationIsTheirs(r) ? 'them' : (W && (W.k === 'overdue' || W.k === 'w0')) ? 'you' : 'none');
  if(obState(r) === 'done') return listMarkHtml('green', 'done');
  if(W && W.k === 'overdue') return listMarkHtml('ruby', 'late');
  if(obligationIsTheirs(r)) return listMarkHtml('steel', 'wait');
  return (W && W.k === 'w0') ? listMarkHtml('amber', 'part') : listMarkHtml('gray', 'todo');
}
/* WHAT KIND OF DUTY, as far as the record says: a renewal decision, a payment where money is on it;
   anything else a dash — never guessed from its words */
function obwKindHtml(r){
  const k = r._dec ? ['violet', 'ob_kind_decision'] : obligationHasAmount(r) ? ['amber', 'ob_kind_payment'] : null;
  return k && typeof listChipHtml === 'function' ? listChipHtml(k[0], i18t(k[1])) : '<span class="ins-quiet">—</span>';
}
function obwAmountHtml(r, c){
  const n = obligationAmount(r); if(n == null) return '<span class="ins-quiet">—</span>';
  const cur = (typeof contractCurrency === 'function' && c) ? contractCurrency(c) : '';
  return _obEsc(typeof fmtMoneyShortIn === 'function' ? fmtMoneyShortIn(n, cur || undefined) : String(n));
}
function obwWeekRowHtml(r, W){
  const c = r._c;
  const due = obligationDueSay(r, c);
  const iso = obligationDue(r);
  if(iso && /^(overdue|later|w\d)$/.test(W.k)) due.day = obWeekDay(iso, W.k === 'overdue' || W.k === 'later');
  /* the day's words only where they help: Late, and this week's "in 2 days";
     a later week names its days alone, as drawn */
  const weekly = /^(w\d|later)$/.test(W.k);
  const sub = (!weekly || W.k === 'w0') ? due.sub : '';
  const cls = weekly ? '' : due.cls;
  const lock = obwRowPrivate(r) ? `<span class="obw-lock" title="${_obEsc(i18t('ob_wk_private'))}">${typeof icon === 'function' ? icon('lock', 'w-3 h-3') : ''}</span>` : '';
  /* the second line's hover names the contract it sits on, so a row the box
     found by that name says why (Part 8, obwSays) */
  const on = _obEsc(r.cname || (c && c.name) || '');
  const line2 = obwLine2(r, c);
  const party = r.counterparty || (c && c.counterparty) || '';
  const spreadTds = _obwSP ? `<td${party ? ` title="${_obEsc(party)}"` : ''}>${party ? _obEsc(party) : '<span class="ins-quiet">\u2014</span>'}</td><td>${obwRefHtml(r, c) || '<span class="ins-quiet">\u2014</span>'}</td><td>${obwWhoHtml(r)}</td>` : '';
  /* LATE, AS DRAWN: the row starts with who acts; its day and how late it is
     stand on the right, in the late ink, before its one act */
  if(W.k === 'overdue') return `<tr data-ins-row data-ob-key="${_obEsc(r._key)}" tabindex="-1" class="obw-late-row">
      <td><span class="ob-id">${obwRowMarkHtml(r, W)}<span class="ins-c2"><b title="${_obEsc(r.desc || '')}">${_obEsc(r.desc || '')}${lock}</b>${line2 ? `<span${on ? ` title="${on}"` : ''}>${line2}</span>` : ''}</span></span></td>${spreadTds}
      <td class="r obw-act-c"><span class="obw-late-act"><span class="ins-c2 obw-late-when"><b>${_obEsc(due.day)}</b>${sub ? `<span class="${cls}">${_obEsc(sub)}</span>` : ''}</span>${obwRowActHtml(r, c)}</span></td>
    </tr>`;
  return `<tr data-ins-row data-ob-key="${_obEsc(r._key)}" tabindex="-1"${r._dec ? ' data-obw-dec="1"' : ''}>
      <td><span class="ob-id">${obwRowMarkHtml(r, W)}<span class="ins-c2"><b title="${_obEsc(r.desc || '')}">${_obEsc(r.desc || '')}${lock}</b>${line2 ? `<span${on ? ` title="${on}"` : ''}>${line2}</span>` : ''}</span></span></td>${spreadTds}
      <td>${obwKindHtml(r)}</td>
      <td><span class="ins-c2"><b>${_obEsc(due.day)}</b>${sub ? `<span class="${cls}">${_obEsc(sub)}</span>` : ''}</span></td>
      <td class="r obw-amt">${obwAmountHtml(r, c)}</td>
      <td class="r obw-act-c">${obwRowActHtml(r, c)}</td>
    </tr>`;
}
/* THE ACTS, ONE LISTENER, armed once at load: each press reads the row it is
   on at press time and ends in that act's existing door. */
function obwRowAct(k, key, cid){
  if(k === 'review'){ const c = window.getContract ? getContract(cid) : null; if(c) Promise.resolve(runFindObligations(c)).catch(err => globalThis.hatiQuiet?.('obligations:obwRowAct (1)', err)); return; }
  if(k === 'decide'){
    const id = String(key || '').split('::')[0];
    if(typeof window.needsYouGo === 'function') needsYouGo('renewal', id);
    return;
  }
  const h = obLocate(key); if(!h) return;
  if(k === 'done') openObligationDone(h.c, h.i);
  else if(k === 'chase') Promise.resolve(obligationChase(h.c.id, h.o.id)).catch(err => globalThis.hatiQuiet?.('obligations:obwRowAct (2)', err));
}
if(typeof document !== 'undefined' && typeof window !== 'undefined' && !window._obwActWired){
  window._obwActWired = true;
  document.addEventListener('click', e => {
    const b0 = e.target && e.target.closest ? e.target.closest('[data-obw-act]') : null;
    /* Jambo's finds row is pressed whole: its body is the same door as its
       Review N (it holds no promise to choose) */
    const fr = !b0 && e.target && e.target.closest ? e.target.closest('tr.obw-finds') : null;
    const b = b0 || (fr && fr.querySelector('[data-obw-act="review"]'));
    if(!b || !b.closest('.obw-ins')) return;
    e.stopPropagation();
    obwRowAct(b.getAttribute('data-obw-act'), b.getAttribute('data-obw-key'), b.getAttribute('data-obw-cid'));
  }, true);
}

/* ---- YOUR WEEK, IN JAMBO'S WORDS (round 16: the panel beside the
   Obligations page and the Calendar's, with nothing chosen) ----
   ONE READING, counted from the book this page lists (obwBook, the renewal
   decisions, Jambo's finds) — never a Jambo call: this week's late work and
   whose it is, what is due from each side, the decisions, the finds, and what
   next week holds. Both pages say it alike (obYourWeekHtml). */
function obYourWeek(){
  const book = ((typeof obwBook === 'function') ? obwBook() : []).filter(r => r.st !== 'done').concat(obwDecisions());
  const late = book.filter(r => r.win === 'overdue');
  const w0 = book.filter(r => obWeekKeyOf(r) === 'w0'), w1 = book.filter(r => obWeekKeyOf(r) === 'w1');
  return {
    late: late.length,
    lateMine: late.filter(r => !obligationIsTheirs(r) && obligationIsMine(r)).length,
    theirs: w0.filter(r => !r._dec && obligationIsTheirs(r)).length,
    ours: w0.filter(r => !r._dec && !obligationIsTheirs(r)).length,
    decs: w0.filter(r => r._dec).length,
    finds: obwFinds().reduce((n, x) => n + x.n, 0),
    nextDecs: w1.filter(r => r._dec).map(r => r._c),
    next: w1.length,
  };
}
function obYourWeekSentence(){
  const y = obYourWeek();
  const parts = [];
  if(y.late) parts.push(`<span class="late">${_obEsc(i18tn('ob_yw_late', y.late, { n: y.late }))}</span>`
    + (y.lateMine ? ' ' + _obEsc(y.lateMine === y.late ? i18tn('ob_yw_yours', y.late, { n: y.late }) : i18t('ob_yw_some_yours', { n: y.lateMine })) : ''));
  if(y.theirs) parts.push(_obEsc(i18tn('ob_yw_theirs', y.theirs, { n: y.theirs })));
  if(y.ours) parts.push(_obEsc(i18tn('ob_yw_ours', y.ours, { n: y.ours })));
  if(y.decs) parts.push(_obEsc(i18tn('ob_yw_decs', y.decs, { n: y.decs })));
  if(y.finds) parts.push(_obEsc(i18tn('ob_yw_finds', y.finds, { n: y.finds })));
  const joined = parts.length < 2 ? parts.join('') : parts.length === 2 ? parts.join(_obEsc(i18t('ob_yw_and')))
    : parts.slice(0, -1).join(', ') + _obEsc(i18t('ob_yw_and_n')) + parts[parts.length - 1];
  let s = parts.length ? _obEsc(i18t('ob_yw_this', { parts: '\u0001' })).replace('\u0001', joined) : _obEsc(i18t('ob_yw_clear'));
  if(y.nextDecs.length === 1) s += ' ' + _obEsc(i18t('ob_yw_next_dec', { name: y.nextDecs[0].name || ((typeof contractRef === 'function') ? contractRef(y.nextDecs[0]) : y.nextDecs[0].id) }));
  else if(y.nextDecs.length > 1) s += ' ' + _obEsc(i18tn('ob_yw_next_decs', y.nextDecs.length, { n: y.nextDecs.length }));
  else if(y.next) s += ' ' + _obEsc(i18tn('ob_yw_next_n', y.next, { n: y.next }));
  return s;
}
/* the offer, in the words the reader's own setting allows (the Calendar's
   "Jambo may change my calendar") */
function obYourWeekOffer(){
  const lv = (typeof window.calLevelOf === 'function') ? calLevelOf() : 'ask';
  return i18t(lv === 'auto' ? 'ob_yw_offer_auto' : lv === 'never' ? 'ob_yw_offer_never' : 'ob_yw_offer_ask');
}
/* THE OBLIGATIONS PAGE'S PANEL, nothing chosen: the week counted, the offer,
   the Calendar planner's two asks as chips (each says its cost), and the
   Calendar's own setting under them. The chips hand the ask to the Calendar,
   where its planner — the one writer of his blocks — answers. */
/* THE FIVE PARTS (owner, 15 Nov 2026, round 1): nothing owed is never an empty panel — the year ahead as a line to
   the next date a signed contract ends (effectiveExpiry), and the existing finder as the one black button (obwAddOpen
   'find': pick a contract, it reads that one). Something owed: late, this week and next as tiles, the week's facts
   as rows, Plan my week the button, Jambo's calendar switch kept under them. The new look only. */
function obYourWeekSayFive(){
  const book = ((typeof obwBook === 'function') ? obwBook() : []).filter(r => r.st !== 'done');
  const signed = (typeof window.jov5Signed === 'function') ? window.jov5Signed() : [];
  const today = (typeof todayISO === 'function') ? todayISO() : '';
  const ends = signed.map(x => (typeof window.effectiveExpiry === 'function' ? window.effectiveExpiry(x.c) : x.c.expiry) || '').filter(d => d && d >= today).sort();
  const next = ends[0] || '', nEnd = ends.filter(d => d === next).length;
  const dot = d => (typeof regDotDate === 'function') ? regDotDate(d) : d;
  const line = next ? { label: i18t('jov5_ob_year'), from: i18t('jov5_today'), to: i18tn('jov5_ob_end', nEnd, { n: nEnd, day: dot(next) }) } : null;
  const canEditNow = !(typeof canEdit === 'function' && !canEdit());
  if(!book.length){
    return { title: i18t('jov5_ob_none_t'), sub: i18t('jov5_ob_none_s'),
      glance: [{ n: 0, l: i18t('jov5_late_l') }, { n: 0, l: i18t('jov5_ob_tracked') }, { n: signed.length, l: i18t('jov5_signed'), run: signed.length ? () => window.jov5ShowList(signed.map(x => x.c.id), i18t('jov5_signed_list')) : null }],
      line, actFirst: true,
      act: canEditNow ? { say: signed.length ? i18tn('jov5_ob_find_say', signed.length, { n: signed.length }) : i18t('jov5_ob_find_say0'), q: i18t('jov5_ob_find_q'),
        label: i18t('jov5_ob_find'), run: () => obwAddOpen('find'), link: { label: i18t('jov5_ob_add'), run: () => obwAddOpen() } } : null,
      src: i18t('ob_yw_src') };
  }
  const late = book.filter(r => r.win === 'overdue').length;
  const w0 = book.filter(r => obWeekKeyOf(r) === 'w0').length, w1 = book.concat(obwDecisions()).filter(r => obWeekKeyOf(r) === 'w1').length;
  const rows = obYourWeekFacts().map(f => ({ mark: f.need ? 'clock' : 'calendar', tone: f.need ? 'amber' : '', t: f.k, s: f.v, run: f.run }));
  return { title: late ? i18tn('jov5_ob_late_t', late, { n: late }) : w0 ? i18tn('jov5_ob_week_t', w0, { n: w0 }) : i18t('jov5_ob_clear_t'),
    sub: obYourWeekOffer(),
    glance: [{ n: late, l: i18t('jov5_late_l'), warn: late > 0, run: late ? () => { obwFilters().state = 'overdue'; obwRepaint(); } : null },
      { n: w0, l: i18t('jov5_ob_this_week') }, { n: w1, l: i18t('jov5_ob_next_week') }],
    groups: rows.length ? [{ label: i18t('jov5_ob_week_g'), rows }] : [], line,
    act: { label: i18t('jov5_ob_plan'), run: () => { if(typeof window.calHandOff === 'function') calHandOff('week'); } },
    after: (typeof window.calLevelSegHtml === 'function') ? calLevelSegHtml() : '', src: i18t('ob_yw_src') };
}
function obYourWeekSay(){
  const five = (typeof window.newLookOn === 'function' && window.newLookOn()) ? obYourWeekSayFive() : null;
  if(five) return Object.assign({ lines: [_obEsc(five.title)] }, five);
  /* nothing owed anywhere: one sentence about obligations; the calendar's own controls stay on the Calendar (Round 2) */
  const any = (typeof obwBook === 'function') ? obwBook().length : 1;
  if(!any) return { lines: [ { html: _obEsc(i18t('ob_yw_none')), src: '' } ], src: '', chips: [], after: '' };
  return {
    lines: [ { html: obYourWeekSentence(), src: i18t('ob_yw_src') }, { html: _obEsc(obYourWeekOffer()), src: '' } ],
    src: i18t('ob_yw_src'),
    chips: [
      { label: i18t('ob_yw_chip_week'), title: i18t('cal_plan_p_week'), run: () => { if(typeof window.calHandOff === 'function') calHandOff('week'); } },
      { label: i18t('ob_yw_chip_due'), title: i18t('cal_plan_p_due'), run: () => { if(typeof window.calHandOff === 'function') calHandOff('due'); } },
    ],
    after: (typeof window.calLevelSegHtml === 'function') ? calLevelSegHtml() : '',
    /* THE OVERVIEW'S FACTS (The Legora Way, owner 26 Oct 2026): the week's own reading (obYourWeek, obwBook,
       obwDecisions); each link the page's own door (the Overdue tab, the decision's needsYouGo). "Chased" has no
       reading across the book and is left out */
    /* …and his offer stays, a quiet line under them (nothing the panel said is lost) */
    facts: obYourWeekFacts().concat([{ html: _obEsc(obYourWeekOffer()) }]),
  };
}
function obYourWeekFacts(){
  const book = ((typeof obwBook === 'function') ? obwBook() : []).filter(r => r.st !== 'done');
  const decs = obwDecisions();
  const day = r => { const d = obligationDue(r); return d ? ((typeof regDotDate === 'function') ? regDotDate(d) : d) : ''; };
  const out = [];
  const late = book.filter(r => r.win === 'overdue');
  if(late.length) out.push({ k: i18t('jov_ob_late'), v: i18tn('jov_n_then', late.length, { n: late.length, list: [late[0].desc, day(late[0])].filter(Boolean).join(' · ') }), need: true,
    link: i18t('jov_ln_show'), run: () => { obwFilters().state = 'overdue'; obwRepaint(); } });
  const w0 = book.filter(r => obWeekKeyOf(r) === 'w0'), w1 = book.concat(decs).filter(r => obWeekKeyOf(r) === 'w1');
  if(w0.length){ const by = {}; w0.forEach(r => { const d = day(r); if(d) by[d] = (by[d] || 0) + 1; });
    const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
    out.push({ k: i18t('jov_ob_week'), v: top && top[1] > 1 ? i18tn('jov_ob_week_v', w0.length, { n: w0.length, k: top[1], day: top[0] }) : i18tn('jov_ob_n', w0.length, { n: w0.length }) }); }
  const dec = decs.slice().sort((a, b) => (a.days || 0) - (b.days || 0))[0];
  if(dec) out.push({ k: i18t('jov_ob_dec'), v: i18t('jov_ob_dec_v', { name: dec.cname || ((typeof contractRef === 'function') ? contractRef(dec._c) : dec.cid), day: day(dec) }),
    link: i18t('ob_wk_decide'), run: () => { if(typeof window.needsYouGo === 'function') needsYouGo('renewal', dec.cid); } });
  if(w1.length) out.push({ k: i18t('jov_ob_next'), v: i18tn('jov_ob_n', w1.length, { n: w1.length }) });
  return out;
}

/* ---- + ADD AN OBLIGATION (round 16's head): the one form, on the contract
   it belongs to ----
   The page holds every contract's promises, so the press first asks which
   contract (a short list the reader can open, find box on top), then opens
   that contract's own Add form (openObligationForm) — the one door an
   obligation is added through. Nothing else writes. */
function obwAddOpen(mode){
  /* mode 'find': the same picker, then that contract's own finder (runFindObligations, one Jambo call) */
  const find = mode === 'find';
  if(typeof canEdit === 'function' && !canEdit()){ toast(i18t('ob_viewers_no_change'), 'err'); return; }
  const list = (state.contracts || []).filter(c => c && !c.archived && c.status !== 'Declined' && !c._codeNamed
    && (!window.canAccessFolder || canAccessFolder(c.folder)))
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  const row = c => `<button type="button" class="obw-pick-r" data-obw-pick="${_obEsc(c.id)}"><span class="hati-ref">${_obEsc((typeof contractRef === 'function') ? contractRef(c) : c.id)}</span><b>${_obEsc(c.name || '')}</b><span>${_obEsc(c.counterparty || '')}</span></button>`;
  openModal(`<div class="obw-pick">
    <div class="dlg-h"><h3>${_obEsc(i18t(find ? 'ob_find_title' : 'ob_add_title'))}</h3><p>${_obEsc(i18t(find ? 'ob_find_lead' : 'ob_add_lead'))}</p></div>
    <div class="obw-pick-b"><input id="obw-pick-q" type="search" autocomplete="off" placeholder="${_obEsc(i18t('ob_add_find'))}" aria-label="${_obEsc(i18t('ob_add_find'))}">
      <div class="obw-pick-l" id="obw-pick-l">${list.map(row).join('')}</div>
      <p class="obw-pick-none" id="obw-pick-none" hidden>${_obEsc(i18t('ob_add_nomatch'))}</p></div>
    <div class="dlg-f"><button type="button" class="ui-btn" data-dlg-cancel>${_obEsc(i18t('act_cancel'))}</button></div>
  </div>`, { maxWidth: (window.DLG_W && DLG_W.m) || '520px', label: i18t(find ? 'ob_find_title' : 'ob_add_title') });
  const q = document.getElementById('obw-pick-q');
  const L = document.getElementById('obw-pick-l');
  if(q && L) q.addEventListener('input', () => {
    const t = q.value.trim().toLowerCase(); let n = 0;
    L.querySelectorAll('[data-obw-pick]').forEach(b => { const on = !t || b.textContent.toLowerCase().includes(t); b.hidden = !on; if(on) n++; });
    const none = document.getElementById('obw-pick-none'); if(none) none.hidden = !!n;
  });
  if(L) L.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-obw-pick]'); if(!b) return;
    const c = window.getContract ? getContract(b.getAttribute('data-obw-pick')) : null; if(!c) return;
    closeModal();
    if(find){ if(typeof runFindObligations === 'function') runFindObligations(c); return; }
    openObligationForm(c);
  });
  document.querySelector('.obw-pick [data-dlg-cancel]')?.addEventListener('click', () => closeModal());
  try{ q && q.focus(); }catch(_){ globalThis.hatiQuiet?.('obligations:obwAddOpen', _);}
}
/* The counterparty's initials, as on every list (regAvatarHtml, the one builder). */
function obAvHtml(name){ return (typeof window.regAvatarHtml === 'function') ? window.regAvatarHtml(name || '—') : ''; }
function obTableHtml(cols, body){
  return `<table class="ins-lt ob-lt"><colgroup>${cols.map(c => `<col${c.w ? ` style="width:${c.w}px"` : ''}>`).join('')}</colgroup><thead><tr>${
    cols.map(c => `<th${c.r ? ' class="r"' : ''}>${_obEsc(c.t)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
}
const obByWhen = (a, b) => {
  const r = OB_WIN_ORDER.indexOf(a.win) - OB_WIN_ORDER.indexOf(b.win);
  if(r) return r;
  if(a.win === 'done') return String(b.completedAt || '').localeCompare(String(a.completedAt || ''));
  if(a.days == null && b.days == null) return 0;
  if(a.days == null) return 1; if(b.days == null) return -1;
  return a.days - b.days;
};

/* ---- THE PAGE'S VIEWS ARE THE STATE FILTER, AS TABS ----
   The same five cuts the State dropdown offered (OBW_STATE), drawn where the
   owner's drawing draws them; `f.state` is still the one value, so every door
   that lands here narrowed (obwGoFiltered) lands on the matching tab. */
/* ALL LEADS THE ROW (owner, 9 Oct 2026: '"All" filter always needs to be
   first'); the page still opens on Outstanding. */
const OBW_VIEWS = [['all','ob_v_all'],['open','ob_v_out'],['overdue','ob_v_over'],['waiting','ob_v_wait'],['done','ob_v_done']];
const OBW_CHIPS = ['whose', 'side', 'folder', 'due'];
/* THE HEAD'S FACTS LINE AND ITS ACTS (round 16 as drawn; the owner's yes of
   18 Oct 2026 reverses 9 Oct's "no facts line"): "11 outstanding · 1 overdue",
   the same counts the tabs carry, and the list's verbs — Open every week and
   + Add an obligation. Painted into the shared header's two slots
   (PAGE_HEAD_PAINT), because both change on a repaint with no view change.
   THE FILTER FOLD WENT (Part 8, the Legora way, 21 Oct 2026): a filter is
   added from the list head's "+ Filter" and stands as a chip there. */
let _obwHeadFacts = '';
let _obwHeadActs = '';
function obwPaintHead(){
  const el = (typeof document !== 'undefined') ? document.getElementById('page-head-facts') : null;
  if(el) el.innerHTML = _obwHeadFacts;
  const a = (typeof document !== 'undefined') ? document.getElementById('page-head-acts') : null;
  if(!a) return;
  a.innerHTML = _obwHeadActs;
  a.querySelector('[data-obw-weeks]')?.addEventListener('click', () => { obwWeeksAll(!_obwWeeksAll); obwRepaint(); });
  a.querySelector('[data-obw-add]')?.addEventListener('click', () => obwAddOpen());
}
/* ---- THE LIST HEAD, THE LEGORA WAY (Part 8, the owner's pick, 21 Oct 2026:
   "every list page the Legora way") ----
   Under the shared head's title: the one box (search, or ask Jambo), the
   page's views as tabs (OBW_VIEWS, each counted with the rows its press
   shows; a view with none is not drawn unless it is in front, All always),
   then the chips: the set another screen sent (the `only` chip) and a filter
   only once it is ADDED through "+ Filter". js/views/listhead.js draws it and
   counts nothing: every number is this page's one predicate (obwPass) over
   the book the last paint read, and every press ends in this page's own
   writer and its one repaint (obwRepaint), whose panel paint keeps the place.
   The week cards (round 16) stand under it as they were. Registered at this
   page's own paint (this file loads before the head's). */
let _obwPaintBook = null;
let _obwPanelKey;
const obwBookNow = () => _obwPaintBook || obwBook().concat(obwDecisions());
function obwHeadReg(){
  if(typeof window.lhRegister !== 'function') return null;
  const F = () => obwFilters();
  const n = patch => { const f = F(); return obwBookNow().filter(r => obwPass(r, { ...f, ...patch })).length; };
  /* a choice counted with every other cut held; the rest value is never offered */
  const opts = (k, list) => list.filter(([v]) => String(v) !== String(OBW_DEF[k])).map(([v, key]) => [v, i18t(key), n({ [k]: v })]);
  return lhRegister('obligations', {
    noun: 'obligations',
    total: () => obwBookNow().length,
    q: () => String(F().q || ''),
    setQuery: w => { F().q = String(w == null ? '' : w); obwRepaintRows(); obwPlaceKeep(); },
    tabAttr: 'data-obw-view',
    tabsLabel: i18t('ob_views_label'),
    tabs: () => OBW_VIEWS.map(([k, key]) => ({ k, label: i18t(key), n: n({ state: k }), keep: k === 'all' })),
    tabNow: () => F().state,
    tab: k => { if(!OBW_VIEWS.some(v => v[0] === k)) return; F().state = k; obwRepaint(); },
    lead: () => obwOnlyChipHtml(F()),
    filters: () => {
      const f = F();
      const folders = (window.visibleFolders ? visibleFolders() : Object.values(window.FOLDERS || {}));
      return [
        { k: 'whose', label: i18t('ob_f_whose'), cur: f.whose, def: OBW_DEF.whose, opts: opts('whose', OBW_WHOSE) },
        { k: 'side', label: i18t('ob_f_side'), cur: f.side, def: OBW_DEF.side, opts: opts('side', OBW_SIDE) },
        { k: 'folder', label: i18t('ob_f_folder'), cur: f.folder, def: OBW_DEF.folder,
          opts: folders.map(x => [String(x.id), x.name, n({ folder: String(x.id) })]) },
        { k: 'due', label: i18t('ob_f_due'), cur: f.due, def: OBW_DEF.due, opts: opts('due', OBW_DUE) },
      ];
    },
    apply: patch => { const f = F(); Object.keys(patch || {}).forEach(k => { if(OBW_CHIPS.includes(k)) f[k] = String(patch[k]); }); obwRepaint(); },
    /* the `only` chip's ×, where the head drew the chip afresh */
    wire: (head, parts) => { if(parts.includes('lead')) obwOnlyWire(head); },
  });
}
function obwOnlyWire(root){
  const b = root && root.querySelector('[data-obw-only-clear]');
  if(b) b.addEventListener('click', () => { obwFilters().only = null; obwRepaint(); });
}
/* WORDS TYPED IN THE BOX MOVE ONLY THE ROWS: the week cards and the foot
   under them, the head's facts and, where the chosen row went, the panel.
   The box is never drawn again under the reader's caret; the head recounts
   its tabs and chips itself (lhHeadSync). */
function obwRepaintRows(){
  const host = (typeof document !== 'undefined') ? document.getElementById('content') : null;
  if(!host || !host.querySelector('.obw-ins [data-lh-seat="obligations"]')){ obwRepaint(); return; }
  renderObligationsInspector(host, { rows: true });
}
function renderObligationsInspector(host, o){
  const f = obwFilters();
  obwHeadReg();
  const rowsOnly = !!(o && o.rows) && !!host.querySelector('.obw-ins [data-lh-seat="obligations"]');
  /* the page's book: every promise, and each renewal decision still to make */
  const book = obwBook().concat(obwDecisions());
  book.forEach(r => { if(!r._key) r._key = obKeyOf(r.cid, r, r._i); });
  _obwPaintBook = book;
  const rows0 = book.filter(r => obwPass(r, f)).sort(obByWhen);
  const narrowing = obwNarrowing(f).filter(k => k !== 'state');
  /* Jambo's finds are rows of this week while the list holds what is open */
  const finds = (f.state === 'open' || f.state === 'all') && !narrowing.length ? obwFindRows() : [];
  const rows = finds.concat(rows0).sort(obByWhen);   // his finds lead their day, as drawn
  const counts = {};
  OBW_VIEWS.forEach(([k]) => { counts[k] = book.filter(r => obwPass(r, { ...f, state: k })).length; });
  /* NOTHING IS CHOSEN ON ARRIVAL (round 16: Jambo's panel says "Your week");
     a row the reader chose stays chosen, and never hides in a folded week:
     its week opens */
  const keys = rows0.map(r => r._key);
  const wantKey = (typeof insPick === 'function') ? insPick('obligations', keys, { none: true }) : null;
  const want = rows0.find(r => r._key === wantKey);
  const weeksFold = obWeekGroups(rows).some(W => W.fold || obwWeekShut(W));
  if(want){ const wk = obWeekKeyOf(want); if(obWeekGroups([want]).some(W => W.fold) && !obwWeekOpen(wk)) _obwWeeksOpen.add(wk); _obwWeeksShut.delete(wk); }
  const { cols, html } = obListHtml(rows, 'page');
  /* A REAL EMPTY STATE (Round 2, owner's yes 24 Oct 2026): with no obligation in the book, what they are, where
     they come from, and two doors — find them in a contract (the per-contract finder, its cost said) and add one */
  const mayEdit = (typeof canEdit !== 'function') || canEdit();
  const empty = (!book.length && !narrowing.length)
    ? `<section class="obw-wk obw-empty obw-none"><b class="obw-none-t">${_obEsc(i18t('ob_none_yet_t'))}</b><p>${_obEsc(i18t('ob_none_yet'))}</p>${mayEdit
      ? `<div class="obw-none-acts"><button type="button" class="ui-btn ui-btn-primary" data-obw-find>${_obEsc(i18t('ob_none_find'))}</button><button type="button" class="ui-btn" data-obw-add>${_obEsc(i18t('ob_none_add'))}</button></div>` : ''}</section>`
    : `<section class="obw-wk obw-empty"><p>${_obEsc(i18t(narrowing.length ? 'ob_none_match_short' : 'ob_none_here'))}</p>${
    narrowing.length ? `<button type="button" class="ui-link" data-obw-clear>${_obEsc(i18t('ob_clear_filters'))}</button>` : ''}</section>`;
  /* THE FOOT, UNDER THE LAST WEEK, COUNTS WHAT THE TAB COUNTS: every row
     behind it, a folded week's too (its line says what it holds); Jambo's
     finds are not promises and count nowhere. Every row is drawn, so it
     offers no more. */
  const foot = rows0.length && typeof window.lhFootHtml === 'function' ? lhFootHtml('obligations', rows0.length, rows0.length, 0) : '';
  const list = rows.length ? html + foot : empty;
  const over = counts.overdue || 0, out = counts.open || 0;
  _obwHeadFacts = `<span class="obw-hf">${_obEsc(i18tn('ob_head_out', out, { n: out }))}${over ? ` · <span class="obw-hf-late">${_obEsc(i18tn('ob_head_over', over, { n: over }))}</span>` : ''}</span>`;
  _obwHeadActs = `${weeksFold ? `<button type="button" class="ui-btn obw-weeks-btn" data-obw-weeks aria-pressed="${_obwWeeksAll ? 'true' : 'false'}">${_obEsc(i18t(_obwWeeksAll ? 'ob_wk_fold_all' : 'ob_wk_open_all'))}</button>` : ''}`
    + (((typeof canEdit !== 'function') || canEdit()) ? `<button type="button" class="ui-btn obw-add-btn" data-obw-add>${typeof icon === 'function' ? icon('plus', 'w-3.5 h-3.5') : '+'}${_obEsc(i18t('ob_add_btn'))}</button>` : '');
  if(rowsOnly){
    const sc = host.querySelector('#obw-scroll');
    if(sc){ sc.setAttribute('data-cols', String(cols.length)); sc.innerHTML = list; }
  } else {
    host.innerHTML = `<div class="view-enter sap-page ins-page obw-ins" data-ins-page="obligations" data-ins="1">
    ${typeof window.lhHtml === 'function' ? lhHtml('obligations', { frame: 'foot' }) : ''}
    <div class="ins-body">
      <section class="ins-card obw-weeks" aria-label="${_obEsc(i18t('nav_obligations'))}">
        <div class="ins-scroll obw-scroll" id="obw-scroll" data-cols="${cols.length}">${list}</div>
      </section>
      <aside id="ins-panel" class="ins-panel" aria-label="${_obEsc(i18t('ob_panel_label'))}"></aside>
    </div>
  </div>`;
    /* the head's own presses (tabs, + Filter, a chip, ×, the box) are the
       head's, delegated once (js/views/listhead.js); the `only` chip is this
       page's */
    obwOnlyWire(host);
  }
  obwPaintHead();
  /* "Clear the filters" under an empty list: every cut, the words too */
  host.querySelectorAll('#obw-scroll [data-obw-add]').forEach(b => b.addEventListener('click', () => obwAddOpen()));
  host.querySelectorAll('[data-obw-find]').forEach(b => b.addEventListener('click', () => obwAddOpen('find')));
  host.querySelectorAll('[data-obw-clear]').forEach(b => b.addEventListener('click', () => { OBW_CHIPS.forEach(k => { f[k] = OBW_DEF[k]; }); f.only = null; f.q = ''; obwRepaint(); }));
  host.querySelectorAll('[data-obw-week]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); obwWeekToggle(b.getAttribute('data-obw-week')); obwRepaint(); obwPlaceKeep(); }));
  /* A FOLDED WEEK IS ONE LINE, pressed anywhere (round 16: "a folded week
     hides its rows until pressed — its line says what is inside") */
  host.querySelectorAll('tr.ins-grp.is-fold[data-ob-week]').forEach(g => g.addEventListener('click', e => {
    if(e.target.closest && e.target.closest('button,a,[data-obw-week]')) return;
    obwWeekToggle(g.getAttribute('data-ob-week')); obwRepaint(); obwPlaceKeep(); }));
  /* the rows of every week's card are one list to the keyboard and the mouse */
  const tb = host.querySelector('#obw-scroll');
  const idOf = t => t.getAttribute('data-ob-key');
  const byKey = new Map(rows0.map(r => [r._key, r]));
  const id = insPick('obligations', keys, { none: true });
  if(tb) insMarkRow(tb, '[data-ins-row]', idOf, id);
  const paint = k => { const r = byKey.get(k);
    _obwPanelKey = k;
    if(r && r._dec){ obPaintDecision(r); return; }
    const hit = r ? obLocate(k) : null;
    obPaintPanel('ins-panel', hit ? hit.o : null, hit ? hit.c : null, hit ? hit.i : -1, 'page', i18t('ob_panel_none')); };
  /* words typed leave the panel as it stands unless its row went */
  if(!rowsOnly || id !== _obwPanelKey) paint(id);
  if(tb) insListWire(tb, { rowSel:'[data-ins-row]:not([hidden])', idOf,
    onSelect: k => { insSelect('obligations', k); insMarkRow(tb, '[data-ins-row]', idOf, k); paint(k); },
    onOpen: k => { const r = byKey.get(k); if(r && r._dec){ if(typeof window.needsYouGo === 'function') needsYouGo('renewal', r.cid); return; } if(r) obOpenContract(r.cid, k); } });
  if(rowsOnly) return;
  if(typeof insWatchWidth === 'function') insWatchWidth();
  if(window.setActiveNav) setActiveNav('obligations');
}
/* A RENEWAL DECISION CHOSEN: Jambo's panel says its contract (the shared
   contract panel — its facts, Needs you with the renewal's own Decide, what
   Jambo read). */
function obPaintDecision(r){
  if(typeof insPaintPanel !== 'function' || !r || !r._c) return;
  if(typeof window.newLookOn === 'function' && newLookOn() && typeof jamboOverviewHtml === 'function'){
    insPaintPanel(Object.assign({}, obPanelJl(), { host: 'ins-panel', jlWord: i18t('jl_w_decision'), item: { id: r._key }, head: false,
      body: `<div class="jl-words is-ov ob-five">${jamboOverviewHtml(obDecisionFive(r), 'obd')}</div>` }));
    return;
  }
  insPaintPanel(Object.assign({ host: 'ins-panel', c: r._c, jlWord: i18t('jl_w_decision') }, obPanelJl()));
}

/* ---- THE CONTRACT'S TAB, IN THE SAME SHAPE ----
   A switch in place of the page's views (Outstanding · Completed · All, each
   with its count), the tab's facts in one sentence, and Add and Find at the
   right — the tab's own two verbs, unchanged, under their own ids. The view
   is per contract, per sitting, in memory. */
const OBT_VIEWS = [['all','ob_v_all'],['open','ob_v_out'],['overdue','ob_v_over'],['done','ob_v_done']];   /* All first (owner, 9 Oct 2026) */
const _obtView = {};
function obtView(cid){ const v = _obtView[cid]; return OBT_VIEWS.some(x => x[0] === v) ? v : 'open'; }
/* ---- THE CONTRACT'S OBLIGATIONS ON PAPER AND AS A FILE (the one-page Home
   plan, stage 4, 14 Oct 2026: Print and Download on Home's Board) ----
   ONE DOCUMENT BOTH WAYS, so the paper and the file say the same: every
   obligation of the contract, grouped by when as the tab groups them, each
   cell read off the tab's own readers (obligationDueSay, obligationFactsLine,
   obWhoCellHtml, obAmountCellHtml) with their markup taken off — the text
   they draw, already escaped. Amounts only where this reader may see money.
   A STANDALONE DOCUMENT CARRIES NO :root — literal values only. */
function obReportHtml(c){
  const txt = h => String(h == null ? '' : h).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  const rows = obtRowsOf(c).sort(obByWhen);
  const money = obligationMoneyVisible() && rows.some(r => obligationHasAmount(r));
  const ref = (typeof window.contractRef === 'function') ? contractRef(c) : c.id;
  const loc = typeof langLocale === 'function' ? langLocale() : undefined;
  let when = ''; try { when = new Date().toLocaleString(loc, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (_){ globalThis.hatiQuiet?.('obligations:obReportHtml', _);}
  const tone = { ruby: '#be123c', amber: '#b45309', steel: '#0e1a18', gray: '#54635f', green: '#047857' };
  const head = `<tr><th style="width:130px">${_obEsc(i18t('ob_col_when'))}</th><th>${_obEsc(i18t('ob_col_what'))}</th><th style="width:140px">${_obEsc(i18t('ob_f_whose'))}</th>${money ? `<th class="r" style="width:110px">${_obEsc(i18t('ob_amount'))}</th>` : ''}</tr>`;
  let body = '';
  for(const [k, key, t] of OB_WINDOWS){
    const g = rows.filter(r => r.win === k);
    if(!g.length) continue;
    body += `<tr class="g"><td colspan="${money ? 4 : 3}" style="color:${tone[t] || '#0e1a18'}">${_obEsc(i18t(key))} · ${g.length}</td></tr>` + g.map(r => {
      const due = obligationDueSay(r, c), facts = txt(obligationFactsLine(r, c, false));
      return `<tr><td><b>${_obEsc(due.day)}</b><br><span class="q">${_obEsc(due.sub)}</span></td><td><b>${_obEsc(r.desc || '')}</b>${facts ? `<br><span class="q">${facts}</span>` : ''}</td><td>${txt(obWhoCellHtml(r, true))}</td>${money ? `<td class="r">${txt(obAmountCellHtml(r, c))}</td>` : ''}</tr>`;
    }).join('');
  }
  const title = `${i18t('tab_obligations')} · ${ref}`;
  return `<!doctype html><html lang="${typeof langId === 'function' ? langId() : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${_obEsc(title)}</title><style>
body{margin:0;background:#fff;color:#0e1a18;font-family:Aptos,Calibri,'Segoe UI',Arial,sans-serif;font-size:10.5pt;line-height:1.45}
.wrap{max-width:860px;margin:0 auto;padding:32px 28px}
h1{font-size:16pt;margin:0}
.sub,.q{color:#54635f}
.sub{font-size:9.5pt;margin-top:2px}
table{width:100%;border-collapse:collapse;margin-top:18px}
th{text-align:left;font-weight:normal;color:#54635f;font-size:9pt;border-bottom:1px solid #dfe4e3;padding:6px 8px}
td{vertical-align:top;border-bottom:1px solid #dfe4e3;padding:7px 8px}
tr.g td{background:#f4f6f5;font-weight:bold;font-size:9.5pt}
tr{break-inside:avoid}
.r{text-align:right}
.q{font-size:9pt}
footer{margin-top:22px;color:#54635f;font-size:9pt;border-top:1px solid #dfe4e3;padding-top:8px}
@media print{.wrap{padding:0}}
</style></head><body><div class="wrap">
<header><h1>${_obEsc(i18t('tab_obligations'))}</h1><div class="sub">${_obEsc([c.name || '', ref, c.counterparty || ''].filter(Boolean).join(' · '))}</div></header>
${rows.length ? `<table>${head}${body}</table>` : `<p class="q">${_obEsc(i18t('ob_none_tracked'))}</p>`}
<footer>${_obEsc(i18t('ob_rep_foot', { when }))}</footer>
</div></body></html>`;
}
/* THE TAB'S ROWS AND ITS FOUR CUTS, read once: the tab's own counts, and the
   overdue number on the Board's Obligations switch (stage 4), so the door and
   the list behind it agree. */
function obtRowsOf(c){
  return ((c && c.obligations) || []).map((o, i) => ({ ...o, cid: c.id, counterparty: c.counterparty || '', st: obState(o),
    win: obligationWindow(o, c), days: obligationDue(o) ? daysUntil(obligationDue(o)) : null, _c: c, _i: i, _key: obKeyOf(c.id, o, i) }));
}
function obtPass(r, v){
  return v === 'all' ? true : v === 'done' ? r.st === 'done'
    : v === 'overdue' ? (r.st !== 'done' && r.win === 'overdue') : r.st !== 'done';
}
function roomObligationsInspector(c, host){
  const obs = c.obligations || [];
  const editable = (typeof canEdit === 'function') ? canEdit() : false;
  const view = obtView(c.id);
  const all = obtRowsOf(c);
  const pass = obtPass;
  const rows = all.filter(r => pass(r, view)).sort(obByWhen);
  /* THE VIEWS ARE TABS ON THE LIST'S OWN CARD (SAP batch 3, as drawn):
     Outstanding · Overdue · Completed · All, Add and Find on the card's head.
     The facts sentence left with the button group (the tabs say the counts). */
  const seg = `<span class="reg-views obt-tabs" role="tablist" aria-label="${_obEsc(i18t('ob_views_label'))}">${OBT_VIEWS.map(([k, key]) => { const n = all.filter(r => pass(r, k)).length;
    return `<button type="button" role="tab" class="reg-vtab${view === k ? ' on' : ''}${view === k && k !== 'all' && k !== OBT_VIEWS[0][0] ? ' is-narrow' : ''}${!n && view !== k ? ' is-zero' : ''}${k === 'overdue' && n ? ' is-late' : ''}" data-obt-view="${k}" aria-selected="${view === k ? 'true' : 'false'}">${_obEsc(i18t(key))}<span class="n">${n}</span></button>`; }).join('')}</span>`;
  const plus = typeof icon === 'function' ? icon('plus', 'w-3.5 h-3.5') : '';
  const find = typeof icon === 'function' ? icon('search', 'w-3.5 h-3.5') : '';
  const { cols, body } = obListHtml(rows, 'tab', c);
  const empty = `<tr class="ins-empty"><td colspan="${cols.length}">${_obEsc(i18t(obs.length ? 'ob_none_here' : 'ob_none_tracked'))}</td></tr>`;
  host.innerHTML = `<div class="ins-body">
      <section class="ins-card" aria-label="${_obEsc(i18t('tab_obligations'))}">
        <div class="obt-head">${seg}<span class="sp"></span>${editable ? `<button type="button" id="obt-add" class="ui-btn">${plus}${_obEsc(i18t('ob_add'))}</button>
          ${obFindDoorHtml(c, (obReviewWaiting(c).length ? '' : find) + obFindWord(c))}` : ''}</div>
        <div class="ins-scroll" id="obt-scroll">${obTableHtml(cols, rows.length ? body : empty)}</div>
      </section>
      <aside id="obt-panel" class="ins-panel" aria-label="${_obEsc(i18t('ob_panel_label'))}"></aside>
    </div>`;
  host.querySelectorAll('[data-obt-view]').forEach(b => b.addEventListener('click', () => { _obtView[c.id] = b.getAttribute('data-obt-view'); roomPaintObligations(c, host); }));
  host.querySelector('#obt-add')?.addEventListener('click', () => openObligationForm(c));
  host.querySelector('#obt-find')?.addEventListener('click', () => runFindObligations(c));
  const seat = 'oblig:' + c.id;
  const tb = host.querySelector('.ob-lt tbody');
  const idOf = t => t.getAttribute('data-ob-key');
  const id = insPick(seat, rows.map(r => r._key));
  if(tb) insMarkRow(tb, '[data-ins-row]', idOf, id);
  const paint = k => { const hit = k ? obLocate(k) : null;
    obPaintPanel('obt-panel', hit ? hit.o : null, hit ? hit.c : null, hit ? hit.i : -1, 'tab', i18t('ob_panel_none')); };
  paint(id);
  if(tb) insListWire(tb, { rowSel:'[data-ins-row]', idOf,
    onSelect: k => { insSelect(seat, k); insMarkRow(tb, '[data-ins-row]', idOf, k); paint(k); },
    /* A SECOND PRESS ON THE TAB OPENS THE EDITOR: the contract is already the
       page, so the obligation's own form is what "open" can still mean. A
       reader without edit rights has nothing further to open. */
    onOpen: k => { const hit = obLocate(k); if(hit && (typeof canEdit !== 'function' || canEdit())) openObligationForm(hit.c, { ...hit.o, _i: hit.i }); } });
  if(typeof insWatchWidth === 'function') insWatchWidth();
}

/* ---- CHASING THEM (J-2.3) ----
   THE RECORD IS WRITTEN FIRST AND WHATEVER THE MAIL DOES. That the other side
   was chased, and when, is the half that pays off at renewal; a fact that
   depends on a provider being up is not a record. The message is the knock on
   the door and the route is the only thing that knows whether it landed.

   IT ASKS BEFORE IT SENDS, because this is the one act on this page that
   leaves the building — the standing rule for anything that reaches the
   counterparty. */
/* ---- RECORD A REQUIRED DOCUMENT, WITHOUT A WINDOW (S8, for the cohort act) ----
   The obligation form is the door a person TYPES into, and it stays the only
   one. This is the headless writer the cohort act needs — "ask fourteen
   counterparties for the same certificate" cannot open fourteen dialogs — and
   it is narrow on purpose: one description, one date, always theirs, always a
   document.

   IT ASKS THE SAME WALL THE FORM ASKS. `obligationAlreadyOn` is the ONE reading
   of "we already have this", so the typed door and this one cannot come to
   disagree about what a duplicate is. A refusal comes back as a reason, never
   as an exception and never silently, because the cohort's report prints it.

   The shape it writes is the form's own: `party:'theirs'`, no assignee (an
   obligation that is theirs carries none of our colleagues), `doc:{}` — an
   empty doc is a real answer meaning "this is a document and nothing has
   arrived", which is exactly the state an ask starts in. */
function obligationRequireDoc(c, opts){
  const o0 = opts || {};
  const desc = String(o0.desc||'').trim();
  if(!c) return { ok:false, why:i18t('ob_gone') };
  if(!desc) return { ok:false, why:i18t('co_h_askdoc_need') };
  if(typeof canEdit === 'function' && !canEdit()) return { ok:false, why:i18t('ob_viewers_no_change') };
  const o = {
    id:'ob_'+Math.abs(Date.parse(nowISO())+((c.obligations||[]).length)+Math.floor(Math.random()*997)).toString(36),
    desc, due:String(o0.due||''), recurring:'none', party:'theirs', assignee:'',
    status:'open', quote:'', doc:{},
  };
  if(obligationAlreadyOn(c, o)) return { ok:false, why:i18t('ob_dupe',{ desc }) };
  c.obligations = c.obligations || [];
  c.obligations.push(o);
  logAudit(c,'Obligation',`Added: ${desc}${o.due?` (due ${o.due})`:''} — ${c.counterparty||'the counterparty'}'s to deliver, a document we must hold`);
  persist(c);
  return { ok:true, o };
}

/* ---- `opts` IS ADDITIVE, AND THE SHAPE OF THE ANSWER FOLLOWS THE CALLER ----
   A cohort of fourteen cannot ask fourteen questions and cannot print fourteen
   toasts: the one confirm covers the whole run and the one report carries
   every answer. So `opts.confirm === false` skips the question and
   `opts.quiet` moves the reporting from the toast rail to the return value —
   QUIET IS NOT SILENT, which is the house rule: a quiet caller may never be
   quieter AND worse, and this one prints exactly the same three answers
   (it went, it is in the outbox, it was refused and why) in one place instead
   of N. A caller that passes nothing is byte-identical to before. */
/* ============================================================
   CHASE NOW IS THE SEND SCREEN, AS A REMINDER (owner's pick, 19 Nov 2026: "for the reminder email, use the feature we
   already have for sending emails in the contracts. Same approach"; "Build as drawn"). On a computer every Chase door
   (obligationChase, the one door) opens this page instead of a question: the Send screen's own shape — the steps the
   Legora way on the left (Who it goes to: Person · Job title · Email · Phone, typed in place; then What goes · They can ·
   How), the letter in the middle (the chase letter itself, read from the server when it lands, with a note of one's
   own), and Before you send on the right (Goes · Remind again · Mail · History · Names). Send the reminder writes the
   person to the one address book (contactSet), then the same chase route sends it to that person by their id.
   THE UPLOAD IS PARKED (owner, 19 Nov 2026: "Reply only, park upload"; docs/PARKING-LOT.md P-12): they reply by email.
   REMIND AGAIN (owner's yes, 19 Nov 2026): off for the company until an admin switches it on (remindTheirsCfg); then
   the obligation's own switch (o.remindTheirs, to o.remindTo) — 7 days before and on the day, the same letter. */
const REMIND_THEIRS_DEFAULT = { on: false };
function remindTheirsCfg(){
  const s = (typeof state !== 'undefined' && state && state.settings) || {};
  const g = (s.remindTheirs && typeof s.remindTheirs === 'object') ? s.remindTheirs : REMIND_THEIRS_DEFAULT;
  return { on: !!g.on };
}
function saveRemindTheirsCfg(g){
  if(typeof state === 'undefined' || !state) return null;
  state.settings = state.settings || {};
  state.settings.remindTheirs = { on: !!(g && g.on) };
  if(typeof window.saveSettings === 'function') Promise.resolve(window.saveSettings()).catch(err => globalThis.hatiQuiet?.('obligations:saveRemindTheirsCfg', err));
  return state.settings.remindTheirs;
}
/* the page is the computer's; the phone keeps its question (obligationChase) */
function obRemindPageOn(){
  return typeof window !== 'undefined' && (window.innerWidth || 0) >= 768
    && typeof newLookOn === 'function' && !!newLookOn() && typeof API_MODE === 'function' && !!API_MODE();
}
let _obr = null;
function obRemindPeople(c){ return (typeof contactsOf === 'function' ? contactsOf(c) : []).filter(p => p && (p.email || p.name)); }
function obRemindSeed(c, o){
  const ppl = obRemindPeople(c);
  const p = (o.remindTo && ppl.find(x => x.id === o.remindTo)) || ppl.find(x => x.main) || ppl[0] || null;
  return { pid: (p && p.id) || '', name: (p && p.name) || '', title: (p && p.title) || '', email: (p && p.email) || '', phone: (p && p.phone) || '' };
}
function obRemindOpen(cid, obId){
  const hit = findObligation(cid, obId); if(!hit) return false;
  const { c, o } = hit;
  _obr = Object.assign({ cid: String(cid), oid: String(obId), firm: obChaseFirm(o), note: '', remind: o.remindTheirs === true, menu: false, srv: null }, obRemindSeed(c, o));
  if(typeof chasePreviewRead === 'function' && o.id){
    const want = _obr;
    chasePreviewRead(cid, o.id, want.firm).then(r => { if(_obr === want && r && r.ok && r.subject){ want.srv = { subject: String(r.subject), body: String(r.body || '') }; obRemindPaint(); } }, () => {});
  }
  openModal(`<div class="obr-pg" id="obr-pg" data-obr-cid="${_obEsc(cid)}">${obRemindHtml()}</div>`, { page: { bare: true }, label: i18t('obr_title', { who: c.counterparty || i18t('ob_side_theirs') }) });
  /* the page draws its own head (as the Send screen does): the frame's empty one stands down */
  const pg = document.getElementById('obr-pg'), mi = pg && pg.closest('.modal-in'); if(mi) mi.classList.add('is-obr');
  return true;
}
function obRemindLetter(c, o){
  if(_obr && _obr.srv) return _obr.srv;
  const m = (typeof window.agChaseMail === 'function') ? window.agChaseMail(c, o, _obr && _obr.firm) : null;
  return m ? { subject: m.subject, body: m.body } : { subject: '', body: '' };
}
function obRemindHtml(){
  const S = _obr; const hit = S && findObligation(S.cid, S.oid); if(!hit) return '';
  const { c, o } = hit, E = _obEsc;
  const me = (typeof currentUser === 'function' && currentUser()) || {};
  const ppl = obRemindPeople(c);
  const L = (k, v, o2) => `<div class="obr-lr${o2 && o2.cls ? ' ' + o2.cls : ''}"><span class="obr-k">${E(k)}</span><span class="obr-v">${v}</span></div>`;
  const inp = (id, val, ph, type) => `<input id="${id}" type="${type || 'text'}" autocomplete="off" value="${E(val)}" placeholder="${E(ph)}">`;
  const fromBook = S.pid && ppl.some(p => p.id === S.pid) ? `<em class="obr-frm">${E(i18t('obr_from_book'))}</em>` : '';
  const menu = S.menu ? `<div class="obr-menu" id="obr-menu">${ppl.map(p => `<button type="button" data-obr-person="${E(p.id || '')}">${E(p.name || p.email)}<em>${E([p.email, p.title].filter(Boolean).join(' · '))}</em></button>`).join('')}<button type="button" data-obr-person="">${E(i18t('sh_lg_new'))}</button></div>` : '';
  const sec = o.clause ? '§ ' + String(o.clause) : '';
  const due = o.due ? i18t('obr_due', { d: obDay(o.due) }) : '';
  const okMail = /.+@.+\..+/.test(S.email);
  const left = `<div class="obr-l"><p class="obr-lh">${E(i18t('sh_lgx_h_to'))}</p>
    <p class="obr-ls"><b>${E(i18t('sh_st_to'))}</b> · ${E(i18t('sh_st_what'))} · ${E(i18t('sh_st_can'))} · ${E(i18t('sh_st_by'))}</p>
    ${L(i18t('sh_lgx_person'), inp('obr-name', S.name, i18t('obr_name_ph')) + fromBook)}
    ${L(i18t('sh_lgx_title'), inp('obr-title', S.title, i18t('sh_lgx_title_ph')))}
    ${L(i18t('sh_lgx_email'), inp('obr-email', S.email, 'them@company.co.ke', 'email'))}
    ${L(i18t('obr_phone'), inp('obr-phone', S.phone, i18t('obr_phone_ph'), 'tel'), { cls: 'is-opt' })}
    ${ppl.length ? `<div class="obr-add"><button type="button" class="obr-lk" data-obr-menu>${E(i18t(S.menu ? 'obr_menu_shut' : 'obr_someone_else'))}</button>${menu}</div>` : ''}
    <p class="obr-g">${E(i18t('sh_lgx_then'))}</p>
    ${L(i18t('sh_st_what'), `<b>${E(i18t('obr_what', { desc: o.desc || '' }))}</b><small>${E([sec, due, i18t('obr_not_contract')].filter(Boolean).join(' · '))}</small>`, { cls: 'is-tall' })}
    ${L(i18t('sh_lgx_k_can'), `<b>${E(i18t('obr_can'))}</b><small>${E(i18t('obr_can_s'))}</small>`, { cls: 'is-tall' })}
    ${L(i18t('sh_lgx_k_by'), `<b>${E(i18t('obr_how', { me: me.name || '' }))}</b><small>${E(i18t('obr_how_s', { me: me.name || '' }))}</small>`, { cls: 'is-tall' })}</div>`;
  const m = obRemindLetter(c, o);
  const paras = String(m.body || '').split('\n\n').map(p => `<p>${E(p).replace(/\n/g, '<br>')}</p>`);
  const noteBox = `<textarea id="obr-note" rows="2" maxlength="600" placeholder="${E(i18t('obr_note_ph'))}">${E(S.note)}</textarea>`;
  paras.splice(Math.min(1, paras.length), 0, noteBox);
  const mid = `<div class="obr-m"><div class="obr-paper">
    <div class="obr-fr"><span>${E(i18t('sh_lt_subject'))}</span><b>${E(m.subject)}</b></div>
    <div class="obr-fr"><span>${E(i18t('obr_to'))}</span><b>${E(okMail ? [S.name, S.email].filter(Boolean).join(' · ') : i18t('obr_to_none'))}</b></div>
    <div class="obr-fr"><span>${E(i18t('obr_from'))}</span><b>${E(i18t('obr_from_v', { me: me.name || '', org: (typeof contractParty === 'function' ? contractParty(c) : '') || window.FIRST_PARTY || '' }))}</b></div>
    <div class="obr-letter">${paras.join('')}</div></div></div>`;
  const cfg = remindTheirsCfg();
  const nextDay = (() => { const d = obnDue(o); if(d == null) return ''; if(d > 7) return obDay(new Date(Date.now() + (d - 7) * 864e5).toISOString().slice(0, 10)); if(d > 0) return obDay(o.due); return ''; })();
  const remindCard = cfg.on
    ? `<div class="obr-c"><h4>${E(i18t('obr_again_h'))}</h4><label class="obr-sw"><span>${E(i18t('obr_again'))}</span><input type="checkbox" data-obr-remind${S.remind ? ' checked' : ''}></label>${S.remind && nextDay ? `<p class="obr-g2">${E(i18t('obr_again_next', { d: nextDay }))}</p>` : ''}</div>`
    : `<div class="obr-c"><h4>${E(i18t('obr_again_h'))}</h4><p>${E(i18t('obr_again_off'))}</p></div>`;
  const hist = [o.chasedAt ? (o.chasedBy ? i18t('obr_hist_chased', { d: obDay(o.chasedAt), by: o.chasedBy }) : i18t('obr_hist_chased_d', { d: obDay(o.chasedAt) })) : '', o.chaseFirmAt ? i18t('obr_hist_firm', { d: obDay(o.chaseFirmAt) }) : ''].filter(Boolean).join(' ');
  const right = `<aside class="obr-r"><p class="obr-rh">${E(i18t('sh_lt_before'))}</p>
    <div class="obr-c"><h4>${E(i18t('sh_kv_goes'))}</h4><p>${E(i18t('obr_goes'))}</p></div>
    ${remindCard}
    <div class="obr-c"><h4>${E(i18t('sh_nl_mail_k'))}</h4><p>${E(i18t('sh_nl_mail'))}</p></div>
    <div class="obr-c"><h4>${E(i18t('obr_hist_h'))}</h4><p>${E(hist || i18t('obr_hist_none'))}</p></div>
    <div class="obr-c"><h4>${E(i18t('sh_kv_names'))}</h4><p>${E(i18t('sh_lt_never', { org: window.FIRST_PARTY || '' }))}</p></div></aside>`;
  const head = `<div class="obr-h"><b class="obr-t">${E(i18t('obr_title', { who: c.counterparty || i18t('ob_side_theirs') }))}</b><span class="obr-st">${E([c.name || c.id, o.desc || ''].filter(Boolean).join(' · '))}</span><span class="obr-sp"></span>
    <button type="button" class="obr-pill" data-obr-cancel>${E(i18t('act_cancel'))}</button>
    <button type="button" class="obr-pill is-go" data-obr-send${okMail ? '' : ` disabled title="${E(i18t('obr_need_mail'))}"`}>${E(i18t(_obr.firm ? 'obr_send_firm' : 'obr_send'))}</button></div>`;
  return `${head}<div class="obr-body">${left}${mid}${right}</div>`;
}
/* a press or a letter landing draws the page again, keeping where the caret was */
function obRemindPaint(){
  const pg = document.getElementById('obr-pg'); if(!pg || !_obr) return;
  const a = document.activeElement, id = a && a.id && pg.contains(a) ? a.id : '', at = id && typeof a.selectionStart === 'number' ? a.selectionStart : null;
  pg.innerHTML = obRemindHtml();
  if(id){ const n = document.getElementById(id); if(n){ try{ n.focus({ preventScroll: true }); if(at != null) n.setSelectionRange(at, at); }catch(_){ globalThis.hatiQuiet?.('obligations:obRemindPaint', _);} } }
}
async function obRemindSend(){
  const S = _obr; const hit = S && findObligation(S.cid, S.oid); if(!hit) return;
  const { c, o } = hit;
  if(!/.+@.+\..+/.test(S.email)){ toast(i18t('obr_need_mail'), 'warn'); return; }
  const btn = document.querySelector('[data-obr-send]'); if(btn){ btn.disabled = true; }
  /* THE PERSON IS KEPT IN THE ONE ADDRESS BOOK (contactSet), on this contract, then the route finds them by id */
  const ppl = obRemindPeople(c), cur = S.pid ? ppl.find(p => p.id === S.pid) : null;
  const same = cur && cur.name === S.name && cur.email === S.email && (cur.title || '') === S.title && (cur.phone || '') === S.phone;
  let row = same ? cur : null;
  if(!row && typeof contactSet === 'function'){
    const hasMain = typeof contactEmail === 'function' ? !!contactEmail(c) : false;
    row = contactSet(c, cur ? { id: cur.id, name: S.name, email: S.email, title: S.title, phone: S.phone }
      : { main: !hasMain, name: S.name, email: S.email, title: S.title, phone: S.phone });
  }
  if(remindTheirsCfg().on){ o.remindTheirs = !!S.remind; if(S.remind && row && row.id) o.remindTo = row.id; }
  try{ if(typeof saveContract === 'function') await saveContract((typeof getContract === 'function' && getContract(c.id)) || c); }catch(_){ globalThis.hatiQuiet?.('obligations:obRemindSend', _);}
  const r = await obligationChase(S.cid, S.oid, { confirm: false, contactId: (row && row.id) || '', note: S.note });
  _obr = null;
  if(typeof closeModal === 'function') closeModal();
  return r;
}
if(typeof document !== 'undefined' && !document._obrWired){ document._obrWired = true;
  /* the obligation's own switch in its panel: its reminder to them, 7 days before and on the day */
  document.addEventListener('change', e => {
    const t = e.target; if(!t || !t.matches || !t.matches('[data-obt-remind]')) return;
    const hit = findObligation(t.getAttribute('data-obt-remind'), t.getAttribute('data-ob')); if(!hit) return;
    hit.o.remindTheirs = !!t.checked;
    if(typeof logAudit === 'function') logAudit(hit.c, 'Obligation', `${t.checked ? 'Automatic reminders on' : 'Automatic reminders off'}: ${hit.o.desc || ''}`);
    persist(hit.c); obligationSurfacesChanged(); if(typeof obnRepaint === 'function') obnRepaint();
  });
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if(!t || !_obr || !t.closest('#obr-pg')) return;
    if(t.closest('[data-obr-cancel]')){ e.preventDefault(); _obr = null; if(typeof closeModal === 'function') closeModal(); return; }
    if(t.closest('[data-obr-send]')){ e.preventDefault(); Promise.resolve(obRemindSend()).catch(err => globalThis.hatiQuiet?.('obligations:load (1)', err)); return; }
    if(t.closest('[data-obr-menu]')){ e.preventDefault(); _obr.menu = !_obr.menu; obRemindPaint(); return; }
    const pp = t.closest('[data-obr-person]');
    if(pp){ e.preventDefault(); const hit = findObligation(_obr.cid, _obr.oid); const id = pp.getAttribute('data-obr-person');
      const p = id && hit ? obRemindPeople(hit.c).find(x => x.id === id) : null;
      Object.assign(_obr, { pid: (p && p.id) || '', name: (p && p.name) || '', title: (p && p.title) || '', email: (p && p.email) || '', phone: (p && p.phone) || '', menu: false });
      obRemindPaint(); if(!p){ const n = document.getElementById('obr-name'); if(n && typeof fieldFocus === 'function') fieldFocus(n); } return; }
  });
  document.addEventListener('input', e => {
    const t = e.target; if(!t || !_obr || !t.closest || !t.closest('#obr-pg')) return;
    const k = { 'obr-name': 'name', 'obr-title': 'title', 'obr-email': 'email', 'obr-phone': 'phone', 'obr-note': 'note' }[t.id];
    if(!k) return;
    _obr[k] = String(t.value || '');
    if(k === 'email' || k === 'name'){ const to = document.querySelector('#obr-pg .obr-fr:nth-child(2) b'), ok = /.+@.+\..+/.test(_obr.email);
      if(to) to.textContent = ok ? [_obr.name, _obr.email].filter(Boolean).join(' · ') : i18t('obr_to_none');
      const b = document.querySelector('[data-obr-send]'); if(b){ b.disabled = !ok; b.title = ok ? '' : i18t('obr_need_mail'); } }
  });
  document.addEventListener('change', e => {
    const t = e.target; if(!t || !_obr || !t.matches || !t.matches('#obr-pg [data-obr-remind]')) return;
    _obr.remind = !!t.checked; obRemindPaint();
  });
}
/* IS THE NEXT CHASE THE FIRMER ONE? ONE READING, THE ROUTE'S (Deep Check R9-15, fresh eyes on the fix): on a server the
   firmer letter goes only after a first letter that LEFT (`chaseMailedAt`, stamped by the chase route alone) — the
   person's own "Chased" record (`chasedAt`) is written whatever the mail did; with no server it is that record. */
function obChaseFirm(o){
  if(!o) return false;
  if(typeof API_MODE === 'function' && API_MODE()) return !!o.chaseMailedAt;
  return !!o.chasedAt;
}
function obChaseShutKey(c){
  if(!c) return null;
  if(c.status === 'Declined') return 'srv_nudge_declined';
  if(c.archived) return 'srv_nudge_archived';
  if(c.hold && c.hold.at) return 'srv_nudge_hold';
  return null;
}
async function obligationChase(cid, obId, opts){
  const _o = opts || {};
  const _quiet = !!_o.quiet;
  const _no = why => _quiet ? { ok:false, why } : null;
  const hit = findObligation(cid, obId);
  if(!hit){ if(!_quiet) toast(i18t('ob_gone'), 'err'); return _no(i18t('ob_gone')); }
  const { c, o } = hit;
  if(typeof canEdit === 'function' && !canEdit()){ if(!_quiet) toast(i18t('ob_viewers_no_change'), 'err'); return _no(i18t('ob_viewers_no_change')); }
  if(!obligationIsTheirs(o)){ if(!_quiet) toast(i18t('ob_chase_ours'), 'err'); return _no(i18t('ob_chase_ours')); }
  /* A DEAL THAT IS OVER OR IN DISPUTE CHASES NOBODY (Deep Check R17-6): the chase route's own refusal (srvChaseShutWhy),
     said before the Send screen opens, in its own words */
  { const shut = obChaseShutKey(c); if(shut){ if(!_quiet) toast(i18t(shut), 'err'); return _no(i18t(shut)); } }
  /* THE FIRMER, SECOND CHASE (27 Sep 2026, Late promises): the same act, the
     route's own `firm` words, and a stamp of its own — the first chase's day
     stays what it was, because the firmer message quotes it. */
  /* …AND A SECOND CHASE IS THE FIRMER ONE wherever it is pressed (B11, 8 Oct
     2026): the tab's Chase on an obligation already chased sent the first
     message again, word for word. */
  /* ON A COMPUTER, CHASE NOW OPENS THE SEND SCREEN AS A REMINDER (owner's pick, 19 Nov 2026): the page asks who and
     shows the letter; its Send comes back here with confirm:false, the person's id and the note */
  if(_o.confirm !== false && !_quiet && obRemindPageOn()){ obRemindOpen(cid, obId); return null; }
  const firm = obChaseFirm(o);
  const ok = (_o.confirm === false) ? true : await confirmDialog({
    title: i18t(firm ? 'ob_chase_firm_title' : 'ob_chase_title'),
    message: i18t(firm ? 'ob_chase_firm_body' : 'ob_chase_body', { who: c.counterparty || i18t('ob_side_theirs'), desc: o.desc || '' }),
    confirmLabel: i18t('ob_chase_go') });
  if(!ok) return _no(i18t('act_cancel'));
  let by = '';
  try{ by = String(((typeof currentUser === 'function') && currentUser() || {}).name || ''); }catch(_){ globalThis.hatiQuiet?.('obligations:obligationChase', _); by = ''; }
  /* "CHASED" ONLY WHEN THE EMAIL LEFT (owner's ruling, 30 Nov 2026; replaces 29 Aug's "the record whatever the mail
     does"): on a server the duty is stamped Chased by the chase route once the provider took the mail, and this page's
     copy takes the very same stamp and History line; a refused, queued or address-less chase is said to the person and
     in History, and the duty stays unchased. With no server there is no mail: the stamp is the person's own record. */
  const chased = () => { persist(c); obligationSurfacesChanged(); if(state.view === 'obligations') obwRepaint(); };
  if(!window.API_MODE || !API_MODE()){
    if(firm){ o.chaseFirmAt = isoDay(new Date()); o.chaseFirmBy = by; }
    else { o.chasedAt = isoDay(new Date()); o.chasedBy = by; }
    logAudit(c, 'Obligation', `${firm ? 'Chased again, more firmly' : 'Chased'}: ${o.desc} — ${c.counterparty || 'the counterparty'}`);
    chased();
    if(!_quiet) toast(i18t('ob_chased_local'), 'warn');
    return _quiet ? { ok:true, o, sent:false, outbox:false, error:i18t('ob_chased_local') } : o;
  }
  /* AND THEN THE MESSAGE, WHICH MAY OR MAY NOT GO. Three honest answers, the
     shape every other mail in this product reports: it went, it is in the
     outbox, or it was refused and here is why. */
  let mail = { ok:true, o, sent:false, outbox:false, error:'', to:'' };
  try{
    const body = Object.assign({ obligationId: obId }, firm ? { firm: true } : {}, _o.contactId ? { contactId: String(_o.contactId) } : {}, _o.note ? { note: String(_o.note).slice(0, 600) } : {});
    const r = await api(`contracts/${encodeURIComponent(cid)}/chase`, 'POST', body, _quiet?{quiet:true}:undefined);
    /* the route stamps which letter really LEFT (chaseMailedAt) and says it in History (Deep Check R9-15): the page's
       copy takes the very same, so its next save keeps them */
    if(r && r.emailSent && r.stamp) Object.assign(o, r.stamp);
    if(r && r.trailLine) logAudit(c, r.trailLine.action || 'Obligation', r.trailLine.detail);
    if(r && (r.stamp || r.trailLine)) chased();
    if(r && r.emailSent){ mail.sent = true; mail.to = r.to || ''; if(!_quiet) toast(i18t('ob_chase_sent', { to: r.to || '' }), 'ok'); }
    else if(r && r.outbox){ mail.outbox = true; if(!_quiet) toast(i18t('ob_chase_outbox'), 'warn'); }
    else { mail.error = String((r && r.emailError) || i18t('ob_chase_failed')); if(!_quiet) toast(mail.error, 'warn'); }
  }catch(e){ mail.error = String((e && e.message) || i18t('ob_chase_failed')); if(!_quiet) toast(mail.error, 'warn'); }
  return _quiet ? mail : o;
}

/* THE CHAIN'S READINGS ARE PUBLISHED. A name this module defines and another
   reaches through `window` is unreachable unless it is on this list — the
   rlPaperFootHtml fault, which this codebase has paid for six times and which
   fails in SILENCE with a plausible fallback. f232 sweeps for it. */
/* ---- THE OBLIGATIONS PAGE, AS DRAWN (owner picked "The SAP Way, the project list", 10 Nov 2026) ----
   ONE WHITE SHEET, THREE PILLS, TWENTY A PAGE. The head leads with what is late, then Late · Tracked ·
   Proposals; a second line carries the filter box, whose job and the state. TRACKED is a flat table read
   down (duty over its party and stream, whose, when as a tone chip, one act), sorted by when, paged.
   PROPOSALS is a PROJECT LIST: one row per agreement — its stream band, the other side, a progress ring
   and bar (0 of 3 decided), how long it has waited, a status (Not started · N left · Ready to add) — and
   the row opens where it stands, its duties underneath, each answered on its own line. Nothing is saved
   until Add all is pressed; a Skip is kept as the desk keeps it (obReviewMark).
   PAGED BECAUSE THE BOOK GROWS (owner, 10 Nov 2026: "the page is slow"): only the page's own rows are
   built, so 300 duties and 30,000 paint the same. Behind the new-look switch; reads only but for the
   decisions, which go through the one writer (obAddFound). */
let _obnTab = 'open', _obnQ = '', _obnWho = 'all', _obnState = 'open';
let _obnPage = 1, _obnPropPage = 1, _obnPer = 20;
const OBN_PERS = [20, 50, 100];
const _obnWhose = Object.create(null);   /* the reader's answer before it is added: cid::desc -> us|them|both */
function obnRows(){
  const book = obwBook().concat(obwDecisions());
  book.forEach(r => { if(!r._key) r._key = obKeyOf(r.cid, r, r._i); });
  return book;
}
function obnTabOf(r, k){
  const theirs = obligationIsTheirs(r);
  if(k === 'done') return r.st === 'done';
  if(r.st === 'done') return false;
  if(k === 'late') return r.win === 'overdue';
  if(k === 'ours') return !theirs;
  if(k === 'theirs') return theirs;
  return true;
}
/* THE STREAM IS A SOFT CHIP, its tone the list language's own (listStreamTone), never a new colour */
function obnStreamHtml(c){
  if(!c || !c.folder || typeof listChipHtml !== 'function') return '';
  let name = '';
  try{ name = (typeof regStreamName === 'function' && regStreamName(c)) || ''; }catch(_){ globalThis.hatiQuiet?.('obligations:obnStreamHtml', _); name = ''; }
  if(!name) return '';
  const short = (window.STREAM_SHORT && STREAM_SHORT[c.folder]) || name;
  return listChipHtml(listStreamTone(c.folder), short).replace(/ title="[^"]*"/, ` title="${_obEsc(name)}"`);
}
function obnStreamTone(c){
  return (c && c.folder && typeof listStreamTone === 'function') ? listStreamTone(c.folder) : 'gray';
}
/* THE DAY IS A TONE CHIP: late ruby, this week amber, further out green, done grey — the reading
   obligationWindow already made, never a second opinion */
function obnWhenChip(r){
  const dayW = iso => { const x = new Date(String(iso).slice(0, 10) + 'T00:00:00'); const loc = typeof langLocale === 'function' ? langLocale() : undefined;
    return [x.toLocaleDateString(loc, { day: 'numeric', month: 'short' }), x.getFullYear() !== new Date().getFullYear() ? String(x.getFullYear()) : ''].filter(Boolean).join(' '); };
  const due = obligationDue(r), d = due != null ? daysUntil(due) : null;
  if(r.st === 'done') return { tone: 'gray', word: r.completedAt ? i18t('obn_ch_done_on', { d: dayW(r.completedAt) }) : i18t('obn_done') };
  if(r.win === 'held') return { tone: 'gray', word: i18t('ob_w_held') };
  if(!due) return { tone: 'gray', word: i18t('ob_no_date') };
  if(r.win === 'overdue' && d != null && d < 0) return { tone: 'ruby', word: i18tn('obn_ch_late', -d, { n: -d }) };
  if(d != null && d <= 7) return { tone: 'amber', word: d === 0 ? i18t('obn_ch_today') : i18tn('obn_ch_in', d, { n: d }) };
  return { tone: 'green', word: i18t('obn_ch_due', { d: dayW(due) }) };
}
function obnWhoWord(r){
  return _obCap((!r._dec && obligationIsTheirs(r)) ? i18t('cal_nl_theirs') : i18t('cal_nl_ours'));
}
function obnRowHtml(r, keys){
  const c = r._c || (window.getContract ? getContract(r.cid) : null);
  const theirs = obligationIsTheirs(r);
  const ref = window.refHtml ? refHtml(c || r.cid) : _obEsc(r.cid);
  const sub = [_obEsc((c && c.counterparty) || r.counterparty || ''), obnStreamHtml(c), ref].filter(Boolean).join(' · ');
  let quote = r.quote ? String(r.quote) : '';
  if(r._dec && c){ try{ const q = typeof pd2QuoteOf === 'function' ? pd2QuoteOf(c, ['renew', 'notice']) : null; if(q) quote = q.quote; }catch(_){ globalThis.hatiQuiet?.('obligations:obnRowHtml', _);} }
  const sec = r.clause ? '§ ' + String(r.clause) : '';
  const ch = obnWhenChip(r);
  /* THE SAP WAY MARK (owner, 9 Nov 2026, every named list): done · your move · theirs · nothing yet,
     the one map js/listlang.js keeps. The stream's band stands at the row's edge; the mark leads its words. */
  const mk = r.st === 'done' ? 'done' : (!r._dec && obligationIsTheirs(r)) ? 'them'
    : (r.win === 'overdue' || r._dec || (obligationDue(r) && daysUntil(obligationDue(r)) <= 7)) ? 'you' : 'none';
  const may = (typeof canEdit !== 'function') || canEdit();
  const act = r._dec ? `<button type="button" class="obn-pill" data-obn-go="decide" data-cid="${_obEsc(r.cid)}">${_obEsc(i18t('cal_ag_decide'))}</button>`
    : r.st !== 'done' && theirs && may ? `<button type="button" class="obn-pill" data-obn-go="chase" data-cid="${_obEsc(r.cid)}" data-ob="${_obEsc(r.id || '')}">${_obEsc(i18t('ob_chase'))}</button>`
    : r.st !== 'done' && !theirs && may ? `<button type="button" class="obn-pill" data-obn-go="done" data-cid="${_obEsc(r.cid)}" data-i="${r._i}">${_obEsc(i18t('cal_nl_done'))}</button>` : '';
  const open = `<button type="button" class="cal-nl-go obn-open" data-obn-go="open" data-cid="${_obEsc(r.cid)}" data-key="${_obEsc(r._key)}">${_obEsc(i18t('cal_ag_open'))}</button>`;
  return `<tr data-ins-row data-ob-key="${_obEsc(r._key)}" tabindex="-1" class="obn-r">
    <td class="obn-c1" style="border-left:3px solid var(--st-${obnStreamTone(c)}-dot)">${typeof listSapCellHtml === 'function' ? listSapCellHtml(mk, `<div class="obn-what">${_obEsc(r.desc || '')}</div><div class="obn-sub">${sub}</div>${quote ? `<div class="obn-q is-line"><i>&ldquo;${_obEsc(quote)}&rdquo;</i>${sec ? ` · <span>${_obEsc(sec)}</span>` : ''}</div>` : ''}`, ch.word) : ''}</td>
    ${(keys || OBN_KEYS).map(k => k === 'who' ? `<td class="obn-who">${_obEsc(obnWhoWord(r))}</td>`
      : k === 'when' ? `<td class="obn-when"><span class="obn-ch is-${ch.tone}">${_obEsc(ch.word)}</span></td>`
      : k === 'acts' ? `<td class="obn-act">${act}${open}</td>` : '<td></td>').join('')}</tr>`;
}
/* THE NEW LOOK'S COLUMNS UNDER THE ONE COLUMN RULE (listCols; #762, 17 Nov 2026): the tracked list takes the old
   whole list's seat and keys, so a reader's dragged widths carry over; the duty, When and its buttons always stand,
   where the room is short Whose steps aside. The proposals' table keeps every column (its duty rows span them). */
const OBN_KEYS = ['who', 'when', 'acts'];
function obnCols(prop){
  const DEFS = prop
    /* NOTHING UNDER THE PANEL (owner, 19 Nov 2026: "the page seems to extend behind the panel so delete the found
       column and find ways to make the page fit without hiding"): Found is gone (how long a list has waited is said
       in Jambo's panel), and the four that stay are as wide as their words — 850 with the name's 300, the room
       beside the panel on the owner's smallest screen (1366) being 900 */
    /* AS DRAWN (P-13, the Stripe way, owner's pick 20 Nov 2026; reverses 19 Nov's "Found is gone"): Agreement · Other side ·
       Progress · Status · Duties · Found — no act column (Add all decided is the panel's) */
    ? [{ k: 'name', t: 'obn_col_ag' }, { k: 'side', t: 'obn_col_side', w: 130 }, { k: 'prog', t: 'obn_col_prog', w: 150 }, { k: 'status', t: 'obn_col_status', w: 96 }, { k: 'duties', t: 'obn_col_duties', w: 64 }, { k: 'found', t: 'obn_col_found', w: 96 }]
    : [{ k: 'name', t: 'ob_col_what' }, { k: 'who', t: 'obd_whose', w: 110, rank: 2 }, { k: 'when', t: 'obd_col_when', w: 170 }, { k: 'acts', w: 190 }];
  const seat = prop ? 'obligations-prop' : 'obligations-all';
  const FIT = typeof listCols === 'function' ? listCols(seat, DEFS, () => obnRepaint()) : { cols: DEFS };
  const cols = FIT.cols;
  return { seat, keys: cols.slice(1).map(c => c.k), n: cols.length,
    colg: `<colgroup>${cols.map(c => typeof listColTag === 'function' ? listColTag(c, true) : `<col${c.w ? ` style="width:${Math.round(c.w)}px"` : ''}>`).join('')}</colgroup>`,
    th: `<thead><tr>${cols.map(c => c.t ? `<th>${_obEsc(i18t(c.t))}${typeof listGripHtml === 'function' ? listGripHtml(seat, c.k) : ''}</th>` : '<th></th>').join('')}</tr></thead>` };
}
/* ---- THE FOOT THAT SAYS WHERE YOU ARE (as drawn) ---- a page's own rows are the only ones built */
function obnPageCount(total, per){ return Math.max(1, Math.ceil(total / Math.max(1, per))); }
function obnPagerHtml(total, page, per, what){
  const pages = obnPageCount(total, per);
  const from = total ? (page - 1) * per + 1 : 0, to = Math.min(page * per, total);
  const nums = [];
  for(let i = 1; i <= pages; i++){
    if(pages > 7 && i > 2 && i < pages - 1 && Math.abs(i - page) > 1){ if(nums[nums.length - 1] !== '…') nums.push('…'); continue; }
    nums.push(i);
  }
  const btn = (k, w, on, dis) => `<button type="button" class="obn-pn${on ? ' is-on' : ''}" data-obn-page="${k}"${dis ? ' disabled' : ''}>${_obEsc(w)}</button>`;
  return `<div class="obn-pager">
    <span class="obn-pg-say">${_obEsc(i18t('obn_showing', { from, to, n: total, what }))}</span>
    <span class="obn-pg-sp"></span>
    ${btn(page - 1, '‹', false, page <= 1)}${nums.map(n => n === '…' ? '<span class="obn-pe">…</span>' : btn(n, String(n), n === page, false)).join('')}${btn(page + 1, '›', false, page >= pages)}
    <label class="obn-per"><select id="obn-per" aria-label="${_obEsc(i18t('obn_per_label'))}">${OBN_PERS.map(n => `<option value="${n}"${n === per ? ' selected' : ''}>${_obEsc(i18t('obn_per', { n }))}</option>`).join('')}</select></label></div>`;
}
/* ---- THE PROJECT LIST: PROPOSALS BY AGREEMENT ----
   One line per agreement, oldest wait first; what is behind it is read, never counted twice. */
function obnProjects(){
  const late = new Map();
  obwBook().forEach(r => { if(r.st !== 'done' && r.win === 'overdue') late.set(r.cid, (late.get(r.cid) || 0) + 1); });
  const out = [];
  (state.contracts || []).forEach(c => {
    if(!c || c.status === 'Declined' || c.archived || c._codeNamed) return;
    if(window.canAccessFolder && !canAccessFolder(c.folder)) return;
    const held = (typeof window.triageHeldObligations === 'function') ? window.triageHeldObligations(c) : [];
    if(!held.length) return;
    const t = obReviewTally(c, held);
    if(!t.total) return;
    const at = (c.triage && c.triage.at) || '';
    /* HOW FAR IT IS DECIDED: a duty counts once the reader has said whose job it is or skipped it.
       A skip is kept on the record; an answer stands for this sitting until Add all is pressed. */
    const rv = obReviewOf(c);
    const answered = held.filter(o => obReviewDecision(c, o, rv) || obnWhoseNow(c, o) !== 'unsure').length;
    out.push({ c, found: held, tally: t, decided: answered, addable: t.left, ready: obnReadyOf(c, held, rv), sides: obnSidesOf(c, held, rv), late: late.get(c.id) || 0, at,
      days: at ? Math.max(0, -(daysUntil(String(at).slice(0, 10)) || 0)) : null });
  });
  out.sort((a, b) => (b.days == null ? -1 : b.days) - (a.days == null ? -1 : a.days) || b.tally.left - a.tally.left);
  return out;
}
function obnAgeWord(x){
  if(x.days == null) return '—';
  return x.days === 0 ? i18t('cal_today').toLowerCase() : i18tn('obn_ago', x.days, { n: x.days });
}
function obnStatus(x){
  if(!x.addable) return { tone: 'gray', word: i18t('obn_st_skipped') };
  if(x.decided >= x.tally.total) return { tone: 'green', word: i18t('obn_st_ready') };
  if(x.decided) return { tone: 'steel', word: i18tn('obn_st_left', x.tally.total - x.decided, { n: x.tally.total - x.decided }) };
  return { tone: 'gray', word: i18t('obn_st_new') };
}
/* THE RING AND THE BAR SAY WHOSE (owner, 19 Nov 2026: "for these rings, differentiate the colors between us and theirs"):
   each decided duty paints its side's colour, the colours of the We owe · They owe tags (ours amber, theirs steel, both
   sides violet, skipped grey); what is still undecided stays the empty track */
const OBN_SIDE_TONE = { us: 'amber', them: 'steel', both: 'violet', skip: 'gray' };
function obnSidesOf(c, held, rv){
  rv = rv || obReviewOf(c);
  const out = { us: 0, them: 0, both: 0, skip: 0 };
  const recs = (c && c.obligations) || [];
  (held || []).forEach(o => {
    const d = obReviewDecision(c, o, rv);
    if(d === 'skipped'){ out.skip++; return; }
    if(d){ const k = _obKey(o && o.desc), rec = recs.find(r => _obKey(r && r.desc) === k);
      out[rec && rec.party === 'theirs' ? 'them' : 'us']++; return; }
    const w = obnWhoseNow(c, o);
    if(w !== 'unsure') out[w === 'them' ? 'them' : w === 'both' ? 'both' : 'us']++;
  });
  return out;
}
function obnSideParts(sides, total){
  const parts = []; let at = 0;
  ['us', 'them', 'both', 'skip'].forEach(k => { const n = (sides && sides[k]) || 0; if(!n || !total) return;
    const from = at; at += n; parts.push({ k, n, from: 100 * from / total, to: 100 * at / total, tone: OBN_SIDE_TONE[k] }); });
  return parts;
}
function obnSideSay(sides){
  const w = { us: i18t('obd_us'), them: i18t('obd_theirs_btn'), both: i18t('obd_both'), skip: i18t('obd_skipped') };
  return ['us', 'them', 'both', 'skip'].filter(k => sides && sides[k]).map(k => sides[k] + ' ' + w[k]).join(' \u00b7 ');
}
function obnRingHtml(sides, total){
  const parts = obnSideParts(sides, total), done = parts.reduce((s, p) => s + p.n, 0);
  const stops = parts.map(p => `var(--st-${p.tone}-dot) ${p.from.toFixed(2)}% ${p.to.toFixed(2)}%`)
    .concat([`var(--color-neutral-100) ${(total ? 100 * done / total : 0).toFixed(2)}% 100%`]).join(',');
  return `<span class="obn-ring" style="background:conic-gradient(${stops})" aria-hidden="true"><span>${done}/${total}</span></span>`;
}
function obnBarHtml(sides, total){
  return `<span class="obn-bar2">${obnSideParts(sides, total).map(p => `<i class="is-${p.k}" style="width:${(p.to - p.from).toFixed(2)}%;background:var(--st-${p.tone}-dot)"></i>`).join('')}</span>`;
}
function obnWhoseKey(c, o){ return c.id + '::' + String((o && o.desc) || ''); }
function obnWhoseNow(c, o){
  const k = obnWhoseKey(c, o);
  /* NOTHING STARTS DECIDED (owner, 19 Nov 2026: "you have everything starting under us. There should be a first button
     that says undecided"): a duty is Undecided until the reader presses Us, Theirs or Both sides; Jambo's guess never lights
     a button, and Add all takes only what the reader decided (obnReadyOf) */
  return _obnWhose[k] || 'unsure';
}
/* how many of an agreement's waiting duties the reader has given a side: what Add all adds */
function obnReadyOf(c, held, rv){
  rv = rv || obReviewOf(c);
  return (held || []).filter(o => !obReviewDecision(c, o, rv) && obnWhoseNow(c, o) !== 'unsure').length;
}
/* AS DRAWN (P-13): the name with its number under it; the other side; a thin violet bar and "0 of 4"; a soft badge
   (To decide · Ready · Skipped); the duties' count and when Jambo found them, right-aligned */
function obnProjRowStripe(x){
  const c = x.c, E = _obEsc, sel = _obnPick === c.id, st = obnStatus(x);
  const tone = st.tone === 'gray' && x.addable ? 'violet' : st.tone, word = st.tone === 'gray' && x.addable ? i18t('obn_st_decide') : st.word;
  const f = x.tally.total ? Math.round(100 * x.decided / x.tally.total) : 0;
  const found = x.days == null ? '\u2014' : x.days === 0 ? i18t('home_today') : i18tn('obn_found_ago', x.days, { n: x.days });
  return `<tr class="obn-pr is-stripe${sel ? ' is-sel' : ''}" data-obn-ag="${E(c.id)}" data-obn-pick="${E(c.id)}"${sel ? ' aria-current="true"' : ''}>
    <td class="obn-c1"><div class="obn-what">${E(c.name || c.id)}</div><div class="obn-sub">${window.refHtml ? refHtml(c) : E(c.id)}</div></td>
    <td class="obn-pt">${E(c.counterparty || '\u2014')}</td>
    <td class="obn-pg2"><span class="obn-pgs"><span class="obn-pbar"><i style="width:${f}%"></i></span><small>${E(i18t('obn_x_of_y', { n: x.decided, m: x.tally.total }))}</small></span></td>
    <td class="obn-stt"><span class="obs-b is-st-${tone === 'violet' ? 'decide' : tone === 'green' ? 'ontime' : 'sched'}">${E(word)}</span></td>
    <td class="obn-dn">${x.tally.total}</td>
    <td class="obn-fd">${E(found)}</td></tr>`;
}
function obnProjRowHtml(x){
  if(typeof window.newLookOn === 'function' && newLookOn()) return obnProjRowStripe(x);
  const c = x.c, st = obnStatus(x), tone = obnStreamTone(c);
  const may = (typeof canEdit !== 'function') || canEdit();
  const ref = window.refHtml ? refHtml(c) : _obEsc(c.id);
  const lateb = x.late ? `<span class="obn-ch is-ruby obn-lt">${_obEsc(i18tn('obn_n_late', x.late, { n: x.late }))}</span>` : '';
  /* NO MASS ADD (owner, 23 Nov 2026, "Duties, end to end"): the agreement's duties are decided one at a time on its own
     Duties page (data-obn-decide → dutiesGo) */
  const acts = (may && x.tally.left ? `<button type="button" class="cal-nl-go obn-open" data-obn-decide="${_obEsc(c.id)}">${_obEsc(i18t('obn_decide'))} ›</button>` : '');
  /* A PRESS CHOOSES (19 Nov 2026): the row is Jambo's panel's subject (obnLgHtml), where its duties are answered. THE
     DUTIES NO LONGER OPEN UNDER THE ROW (owner, 19 Nov 2026: "the obligations are redundant as they are already in the side
     panel. Delete them"): no Open pill, no duty lines in the list */
  const sel = _obnPick === c.id;
  const head = `<tr class="obn-pr${sel ? ' is-sel' : ''}" data-obn-ag="${_obEsc(c.id)}" data-obn-pick="${_obEsc(c.id)}"${sel ? ' aria-current="true"' : ''}>
    <td class="obn-c1" style="box-shadow:inset 3px 0 0 var(--st-${tone}-dot)"><div class="obn-what">${_obEsc(c.name || c.id)}</div>
      <div class="obn-sub">${[ref, obnStreamHtml(c), lateb].filter(Boolean).join(' · ')}</div></td>
    <td class="obn-pt">${_obEsc(c.counterparty || '—')}</td>
    <td class="obn-pg2"><span class="obn-pgw" title="${_obEsc(obnSideSay(x.sides))}">${obnRingHtml(x.sides, x.tally.total)}<span class="obn-pgb">${obnBarHtml(x.sides, x.tally.total)}<small>${_obEsc(i18t('obn_decided_of', { n: x.decided, m: x.tally.total }))}</small></span></span></td>
    <td class="obn-stt"><span class="obn-ch is-${st.tone}">${_obEsc(st.word)}</span></td>
    <td class="obn-act">${acts}</td></tr>`;
  return head;
}
/* ---- JAMBO'S PANEL ON PROPOSALS (owner, 19 Nov 2026: "when you land on the page it should be five parts. When you press
   a row it should be legora way") ----
   LANDED, THE FIVE PARTS (obnFiveOf): how many duties wait on how many agreements, the oldest three as rows (each
   chooses its agreement), one black button that chooses and opens the oldest, and Look for duties (obwAddOpen).
   A ROW PRESSED, THE LEGORA WAY (obnLgHtml): nothing boxed — the agreement's name, its duties in their own quoted words
   (a time limit marked in yellow), each answered in its row through the same presses the list's chips are
   (data-obn-whose · data-obn-skip · data-obn-unskip), To decide · Decided as tabs, the next agreement one press away,
   and two chips: Add all (the list's own) and a question that only fills Jambo's box. Read, no call; "‹ Overview" and
   Esc let the row go (_jlBack). */
let _obnPick = null, _obnLgTab = 'todo';
function obnFiveOf(rows){
  const duties = rows.reduce((s, x) => s + x.tally.left, 0);
  const late = rows.reduce((s, x) => s + (x.late ? 1 : 0), 0);
  const order = rows.filter(x => x.late).concat(rows.filter(x => !x.late));
  const first = order[0];
  const may = (typeof canEdit !== 'function') || canEdit();
  if(!first) return { eyebrow: i18t('obn5_eb'), title: i18t('obn_pj_none'), sub: i18t('obn5_none_s'), clear: true, src: i18t('obn5_src') };
  const rowOf = (x, i) => ({ mark: 'file', tone: x.late || i === 0 ? 'amber' : '', t: x.c.name || x.c.id,
    s: [x.c.counterparty || '', i18tn('obn5_duties', x.tally.left, { n: x.tally.left }), x.days == null ? '' : i18t('obn5_found', { when: obnAgeWord(x) })].filter(Boolean).join(' \u00b7 '),
    attr: `data-obn-pick="${_obEsc(x.c.id)}"` });
  return { eyebrow: i18t('obn5_eb'), title: i18tn('obn5_t', duties, { n: duties, m: rows.length }), sub: i18t('obn5_s'),
    glance: [{ n: duties, l: i18t('obn5_g_decide'), warn: duties > 0 }, { n: rows.length, l: i18tn('obn5_g_ag', rows.length, { n: rows.length }) },
      { n: late, l: i18t('obn5_g_late'), warn: late > 0, attr: late ? 'data-obn-tab="open"' : '' }],
    groups: [{ label: i18t(first.late ? 'obn5_start_late' : 'obn5_start'), rows: order.slice(0, 3).map(rowOf) }],
    act: { say: i18t('obn5_act'), label: i18t('obn5_open', { name: first.c.name || first.c.id }), attr: `data-obn-pickopen="${_obEsc(first.c.id)}"`,
      link: may ? { label: i18t('obn5_look'), attr: 'data-obn-look=""' } : null },
    src: i18t('obn5_src') };
}
/* the words that set a time limit, marked as the drawing marks them; nothing else is marked, nothing invented */
const OBN_LIMIT_RE = /(?:\b[a-z-]+\s+)?\(\d+\)\s+(?:business\s+|working\s+)?(?:days?|hours?|weeks?|months?|years?)\b|\b\d+\s+(?:business\s+|working\s+)?(?:days?|hours?|weeks?|months?|years?)\b|\b(?:monthly|quarterly|annually|weekly)\b(?:\s+in\s+(?:arrears|advance))?/i;
function obnQuoteHtml(q){
  const t = String(q || '').trim(); if(!t) return '';
  const m = t.match(OBN_LIMIT_RE);
  if(!m) return _obEsc(t);
  return _obEsc(t.slice(0, m.index)) + '<mark>' + _obEsc(m[0]) + '</mark>' + _obEsc(t.slice(m.index + m[0].length));
}
/* PROPOSALS' PANEL, AS DRAWN (P-13, the Stripe way): a ring of how many are decided beside the agreement and where Jambo
   found it; then every duty its own section — its words, its kind or day as a soft badge, the quote, Undecided · Us ·
   Theirs · Both and Skip (the same presses as before: data-obn-whose · data-obn-skip · data-obn-unskip); at the foot
   "N of M decided" and Add all decided (the list's own data-obn-addall; grey with its reason while nothing is ready) */
function obnLgStripe(x){
  const c = x.c, may = (typeof canEdit !== 'function') || canEdit(), E = _obEsc, rv = obReviewOf(c);
  const all = x.found.map((o, i) => ({ o, i, d: obReviewDecision(c, o, rv) }));
  const f = x.tally.total ? x.decided / x.tally.total : 0;
  const ref = window.contractRef ? contractRef(c) : c.id;
  const item = y => {
    const o = y.o, i = y.i, when = obWhenChip(o);
    const said = y.d === 'added' ? `<span class="obn-lg-said is-ok">${E(i18t('obd_added'))}</span>`
      : y.d === 'skipped' ? `<span class="obn-lg-said">${E(i18t('obd_skipped'))}</span><button type="button" class="obn-lg-link" data-obn-unskip data-cid="${E(c.id)}" data-i="${i}">${E(i18t('obd_undo'))}</button>`
      : y.d === 'already' ? `<span class="obn-lg-said">${E(i18t('ob_already_on'))}</span>` : '';
    /* read here, decided on the agreement's own Duties page, one at a time (owner, 23 Nov 2026) */
    const line = said;
    return `<div class="obn-lg-it"><div class="obn-lg-l"><b>${E(o.desc || '')}</b>${when ? `<span class="obs-b">${E(when)}</span>` : ''}</div>`
      + `${o.quote ? `<p class="obn-lg-q">\u201c${obnQuoteHtml(o.quote)}\u201d</p>` : ''}${line ? `<div class="obn-lg-ans">${line}</div>` : ''}</div>`;
  };
  const add = may && x.tally.left ? `<button type="button" class="obn-lg-addall" data-obn-decide="${E(c.id)}">${E(i18t('obn_decide'))} ›</button>` : '';
  return `<div class="obn-lg jl-words is-stripe" data-obn-lg="${E(c.id)}">
    <div class="obn-lg-top is-ring"><span class="obs-rring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="15" class="is-f is-violet" style="${obnArcDash(15, f)}"/></svg><b>${x.decided}/${x.tally.total}</b></span>
      <span class="obn-lg-tw"><b>${E(c.name || c.id)}</b><span>${[c.counterparty ? E(c.counterparty) : '', window.refHtml ? refHtml(c) : E(ref), x.days == null ? '' : E(i18t('obn5_found', { when: obnAgeWord(x) }))].filter(Boolean).join(' \u00b7 ')}</span></span></div>
    ${all.map(item).join('') || `<p class="obn-lg-none">${E(i18t('obn_lg_none'))}</p>`}
    <div class="obn-lg-foot"><span>${E(i18t('obn_decided_of', { n: x.decided, m: x.tally.total }))}</span>${add}</div></div>`;
}
function obnLgHtml(x, rows){
  if(typeof window.newLookOn === 'function' && newLookOn()) return obnLgStripe(x);
  const c = x.c, may = (typeof canEdit !== 'function') || canEdit(), E = _obEsc;
  const rv = obReviewOf(c);
  const all = x.found.map((o, i) => ({ o, i, d: obReviewDecision(c, o, rv) }));
  const todo = all.filter(y => !y.d), done = all.filter(y => y.d);
  if(_obnLgTab === 'done' && !done.length) _obnLgTab = 'todo';
  const shown = _obnLgTab === 'done' ? done : todo;
  const tab = (k, w) => `<button type="button" class="obn-lg-tab${_obnLgTab === k ? ' is-on' : ''}" data-obn-lgtab="${k}">${E(w)}</button>`;
  const item = y => {
    const o = y.o, i = y.i, w = obnWhoseNow(c, o), sec = o.clause ? '\u00a7 ' + String(o.clause) : '';
    const when = obWhenChip(o);
    const said = y.d === 'added' ? `<span class="obn-lg-said is-ok">${E(i18t('obd_added'))}</span>`
      : y.d === 'skipped' ? `<span class="obn-lg-said">${E(i18t('obd_skipped'))}</span><button type="button" class="obn-lg-link" data-obn-unskip data-cid="${E(c.id)}" data-i="${i}">${E(i18t('obd_undo'))}</button>`
      : y.d === 'already' ? `<span class="obn-lg-said">${E(i18t('ob_already_on'))}</span>` : '';
    const line = said;
    return `<div class="obn-lg-it"><div class="obn-lg-l"><b>${E(o.desc || '')}</b>${!y.d && w !== 'unsure' ? `<span class="obn-lg-now is-${E(w)}">${E(obWhoseBtn(w))}</span>` : ''}</div>`
      + `${o.quote ? `<p class="obn-lg-q">\u201c${obnQuoteHtml(o.quote)}\u201d</p>` : ''}`
      + `${sec || when ? `<p class="obn-lg-src">${E([sec, when].filter(Boolean).join(' \u00b7 '))}</p>` : ''}`
      + `${line ? `<div class="obn-lg-ans">${line}</div>` : ''}</div>`;
  };
  const at = rows.findIndex(r => r.c.id === c.id), next = rows[at + 1] || (at > 0 ? rows[0] : null), left = rows.length - 1;
  const nextHtml = next && left > 0 ? `<div class="obn-lg-it is-next"><div class="obn-lg-l"><b>${E(i18tn('obn_lg_more', left, { n: left }))}</b>`
    + `<button type="button" class="obn-lg-next" data-obn-pick="${E(next.c.id)}">${E(i18t('obn_lg_next'))}</button></div>`
    + `<p class="obn-lg-src">${E(i18tn('obn_lg_next_s', next.tally.left, { name: next.c.name || next.c.id, n: next.tally.left }))}</p></div>` : '';
  const chips = [may && x.tally.left ? `<button type="button" class="obn-lg-chip" data-obn-decide="${E(c.id)}">${E(i18t('obn_decide'))} ›</button>` : '',
    `<button type="button" class="obn-lg-chip" data-obn-ask="${E(c.id)}">${E(i18t('obn_lg_ask'))}</button>`].filter(Boolean).join('');
  return `<div class="obn-lg jl-words" data-obn-lg="${E(c.id)}">
    <div class="obn-lg-top"><b>${E(c.name || c.id)}</b><span>${E([c.counterparty || '', x.days == null ? '' : i18t('obn5_found', { when: obnAgeWord(x) }), i18tn('obn5_duties', x.tally.total, { n: x.tally.total })].filter(Boolean).join(' \u00b7 '))}</span></div>
    <div class="obn-lg-tabs" role="tablist">${tab('todo', i18t('obn_lg_todo', { n: todo.length }))}${done.length ? tab('done', i18t('obn_lg_done', { n: done.length })) : ''}</div>
    ${shown.map(item).join('') || `<p class="obn-lg-none">${E(i18t('obn_lg_none'))}</p>`}
    ${nextHtml}
    <div class="obn-lg-chips">${chips}</div></div>`;
}
/* JAMBO BESIDE THE PROJECT LIST: where to start and how the 41 agreements stand — read, no call */
function obnProjPanel(list){
  if(typeof insPaintPanel !== 'function') return;
  const rows = list || obnProjects();
  if(typeof window.newLookOn === 'function' && newLookOn() && typeof jamboOverviewHtml === 'function'){
    const x = _obnPick ? rows.find(r => r.c.id === _obnPick) : null;
    if(!x) _obnPick = null;
    const base = Object.assign({}, obPanelJl(), { host: 'ins-panel', seat: 'obligations-prop', jlWord: i18t('obn_p_prop_word'), head: false });
    if(x) insPaintPanel(Object.assign(base, { item: { id: 'prop:' + x.c.id }, body: obnLgHtml(x, rows) }));
    else insPaintPanel(Object.assign(base, { item: { id: '' }, solo: true, body: `<div class="jl-words is-ov obn-five">${jamboOverviewHtml(obnFiveOf(rows), 'obn')}</div>` }));
    const ph = document.getElementById('ins-panel');
    const hw = ph && ph.querySelector('[data-jl-home] .pd-tab-w');
    if(hw) hw.textContent = (x ? '\u2039 ' : '') + i18t('pd_tab_overview');
    if(ph) ph._jlBack = () => { if(!document.querySelector('.obn-page') || _obnTab !== 'prop') return false; if(_obnPick){ _obnPick = null; _obnLetGo = true; obnRepaint(); } return true; };
    return;
  }
  const first = rows.find(x => x.late) || rows[0];
  const n = { late: 0, part: 0, ready: 0, fresh: 0 };
  rows.forEach(x => { if(x.late) n.late++; if(x.decided >= x.tally.total) n.ready++; else if(x.decided) n.part++; else n.fresh++; });
  const duties = rows.reduce((s, x) => s + x.tally.left, 0);
  const lead = first ? (first.late ? i18t('obn_pj_start_late', { name: first.c.name || '', n: first.tally.left })
    : i18t('obn_pj_start', { name: first.c.name || '', n: first.tally.left })) : i18t('obn_pj_none');
  const line = (tone, w, v) => `<div class="obn-pjl"><span class="obn-dot is-${tone}"></span><span>${_obEsc(w)}</span><b>${v}</b></div>`;
  const body = `<div class="apn-panel"><p class="apn-pl">${_obEsc(lead)}</p>
    <div class="apn-pcap">${_obEsc(i18tn('obn_pj_across', rows.length, { n: rows.length }))}</div>
    ${line('ruby', i18t('obn_pj_late'), n.late)}${line('steel', i18t('obn_pj_part'), n.part)}${line('green', i18t('obn_pj_ready'), n.ready)}${line('gray', i18t('obn_pj_fresh'), n.fresh)}
    <p class="apn-pafter">${_obEsc(i18tn('obn_pj_paged', _obnPer, { n: _obnPer, d: duties }))}</p></div>`;
  insPaintPanel(Object.assign({ host: 'ins-panel', item: { id: 'proposals' }, solo: true, body,
    jlLinks: `<button type="button" class="jb-way" data-obn-tab="open">${_obEsc(i18t('obn_l_out'))}</button><button type="button" class="jb-way" data-jb-way="calendar">${_obEsc(i18t('obn_l_cal'))}</button>${first ? `<button type="button" class="jb-way" data-obn-paper="${_obEsc(first.c.id)}">${_obEsc(i18t('obn_l_paper'))}</button>` : ''}` }, obPanelJl()));
}
/* ---- A PRESS THAT ONLY CHANGES WHICH ROWS SHOW REDRAWS ONLY THE ROWS (10 Nov 2026) ----
   Off the owner's "why is the app slow" review, which named this page. `{ rows: true }`
   rewrites the table's body, each pill's words and which is lit, the line beside the
   filters and the foot, and touches nothing else: the frame, the box and the panel stand,
   so a typed letter costs the rows and nothing more.
   A ROWS PAINT IS SAFE ONLY WHERE THE TABS DRAW THE SAME SHAPE. Late and Tracked draw the
   duty table; Proposals draws the agreements table with its own head and panel, and hides
   the box. So a press that arrives at or leaves Proposals, or a pill that comes or goes,
   draws the whole page — checked below, never assumed — and that road puts the caret back. */
/* ---- WHAT WE OWE, WHAT THEY OWE (owner's pick, 19 Nov 2026: "Build as drawn"; replaces the 10 Nov Late · Tracked table) ----
   "No one will be coming into hati to track obligations. The goal should be to highlight obligations we have vs the
   ones we have agreed will be theirs. The goal for obligations is to remind you of your and their obligations."
   TWO COLUMNS, THE LEGORA WAY: We owe · They owe, each line its day, party, reference, clause, who is reminded and ONE
   act (Mark done · Chase · Decide — the doors the old rows had). Tabs Next 30 days (late first) · Later · Done ·
   Proposed. LANDED, Jambo's panel is the month as a line (obnTimelineFive): late · this week · next week · later, ours
   above, theirs below, then who has NOBODY to remind and its door. A LINE PRESSED, the panel is that obligation the
   Legora way (obnOnePanel): its words quoted with the limit marked, its act, and who is reminded and when.
   Reads only; every act goes through the writer it always did. */
const OBN_COL_SHOWN = 6;
let _obnColAll = { ours: false, theirs: false }, _obnTwoPick = null;
function obnDue(r){ const d = obligationDue(r); return d ? daysUntil(d) : null; }
/* LATE IS THE WINDOW'S WORD, NEVER A DATE SUBTRACTION: a step held back by an earlier one is waiting, not late — the
   reading the sidebar door, the reminders and the old Late pill share (obligationWindow) */
function obnIsLate(r){ return !!r && r.st !== 'done' && (r.win ? r.win === 'overdue' : (obnDue(r) ?? 1) < 0); }
function obnIsHeld(r){ return !!r && r.st !== 'done' && r.win === 'waiting'; }
/* its deal on hold (obligationOnHold, through the window): "On hold", never late, never due */
function obnOnHold(r){ return !!r && r.st !== 'done' && r.win === 'held'; }
function obnTwoTabOf(r){
  if(r.st === 'done') return 'done';
  const d = obnDue(r);
  return (d != null && d <= 30) ? 'open' : 'later';
}
function obnTwoSort(a, b){
  const da = obnDue(a), db = obnDue(b);
  if(a.st === 'done' && b.st === 'done') return String(b.completedAt || '').localeCompare(String(a.completedAt || ''));
  return (da == null ? 1e9 : da) - (db == null ? 1e9 : db);
}
/* THEIR SIDE CAN BE WRITTEN TO: the address the chase route reads (c.counterpartyEmail), or the contact book's */
function obnTheirAddress(c){
  if(!c) return '';
  let a = String(c.counterpartyEmail || '').trim();
  if(!a && typeof contactEmail === 'function'){ try{ a = String(contactEmail(c) || '').trim(); }catch(_){ globalThis.hatiQuiet?.('obligations:obnTheirAddress', _); a = ''; } }
  return /.+@.+\..+/.test(a) ? a : '';
}
/* WHO IS REMINDED, said in one short line (ours: the person the sweep writes to; theirs: whether their side is reachable) */
function obnRemWord(r, c){
  if(r._dec) return i18t('obt_rem_decide');
  if(r.st === 'done') return r.completedAt ? i18t('obn_ch_done_on', { d: obDay(r.completedAt) }) : i18t('obn_done');
  if(obligationIsTheirs(r)){
    if(r.chasedAt) return i18t('obt_rem_chased', { d: obDay(r.chasedAt) });
    /* "reminded automatically" only where the run writes (obTheirsPlan, FE17-4) */
    if(obTheirsPlan(r, c).theirOn) return i18t('obt_rem_theirs_auto');
    return obnTheirAddress(c) || obTheirRemindTo(r, c) ? i18t('obt_rem_theirs_can') : i18t('obt_rem_theirs_none');
  }
  const m = obligationReachable(obligationReminderTo(r), c) || obligationOwnerTo(c);
  if(!m) return i18t('obt_rem_ours_none');
  return i18t('obt_rem_ours', { who: String(m.name || '').trim().split(/\s+/)[0] || m.name || '' });
}
function obnNobody(r, c){
  if(r._dec || r.st === 'done') return false;
  if(obligationIsTheirs(r)) return !(obnTheirAddress(c) || obTheirRemindTo(r, c));
  return !(obligationReachable(obligationReminderTo(r), c) || obligationOwnerTo(c));
}
function obnWhenWord(r){
  const d = obnDue(r);
  if(r.st === 'done') return { t: r.completedAt ? obDay(r.completedAt) : i18t('obn_done'), tone: 'ok' };
  if(obnOnHold(r)) return { t: i18t('obt_on_hold'), tone: 'ok' };
  if(obnIsHeld(r)) return { t: i18t('obt_held'), tone: 'ok' };
  if(d == null) return { t: i18t('ob_no_date'), tone: 'ok' };
  if(obnIsLate(r)) return { t: i18tn('obt_late', Math.max(1, -d), { n: Math.max(1, -d) }), tone: 'late' };
  if(d === 0) return { t: i18t('obn_ch_today'), tone: 'soon' };
  return { t: i18tn('obt_in', d, { n: d }), tone: d <= 7 ? 'soon' : 'ok' };
}
function obnLineHtml(r){
  const c = r._c || (window.getContract ? getContract(r.cid) : null);
  const theirs = !r._dec && obligationIsTheirs(r), w = obnWhenWord(r), E = _obEsc;
  const ref = c && window.contractRef ? contractRef(c) : r.cid;
  const money = (!r._dec && obligationMoneyVisible() && typeof obligationHasAmount === 'function' && obligationHasAmount(r)) ? obligationMoneyText(obligationAmount(r), c) : '';
  const sub = [(c && c.counterparty) || r.counterparty || '', ref, r.clause ? '§ ' + r.clause : '', money].filter(Boolean).join(' · ');
  const may = (typeof canEdit !== 'function') || canEdit();
  const act = r.st === 'done' || !may ? ''
    : r._dec ? `<button type="button" class="obt-act" data-obn-go="decide" data-cid="${E(r.cid)}">${E(i18t('cal_ag_decide'))}</button>`
    /* its deal on hold chases nobody (the route refuses it, srv_nudge_hold): grey, with the reason (owner, 30 Nov 2026) */
    : theirs && obnOnHold(r) ? `<button type="button" class="obt-act" disabled title="${E(i18t('srv_nudge_hold'))}">${E(i18t('ob_chase'))}</button>`
    : theirs ? `<button type="button" class="obt-act" data-obn-go="chase" data-cid="${E(r.cid)}" data-ob="${E(r.id || '')}">${E(i18t('ob_chase'))}</button>`
    : `<button type="button" class="obt-act" data-obn-go="done" data-cid="${E(r.cid)}" data-i="${r._i}">${E(i18t('cal_nl_done'))}</button>`;
  return `<div class="obt-li" data-ins-row data-ob-key="${E(r._key)}" tabindex="-1">
    <div class="obt-l1"><b>${E(r.desc || '')}</b><span class="obt-w is-${w.tone}">${E(w.t)}</span></div>
    <p class="obt-sub">${E(sub)}</p>
    <div class="obt-l3"><span class="obt-rem">${typeof icon === 'function' ? icon('clock', 'w-3.5 h-3.5') : ''}${E(obnRemWord(r, c))}</span>${act}</div></div>`;
}
function obnColHtml(rows, side){
  const all = _obnColAll[side], shown = all ? rows : rows.slice(0, OBN_COL_SHOWN), more = rows.length - shown.length;
  const late = rows.filter(obnIsLate).length;
  const head = [i18tn('obt_n', rows.length, { n: rows.length }), late ? i18tn('obt_n_late', late, { n: late }) : ''].filter(Boolean).join(' · ');
  return `<div class="obt-col" data-obt-side="${side}"><div class="obt-colh"><b>${_obEsc(i18t(side === 'ours' ? 'obt_we_owe' : 'obt_they_owe'))}</b><span>${_obEsc(head)}</span></div>
    ${shown.map(obnLineHtml).join('') || `<p class="obt-none">${_obEsc(i18t(side === 'ours' ? 'obt_none_ours' : 'obt_none_theirs'))}</p>`}
    ${more > 0 ? `<button type="button" class="obt-more" data-obt-more="${side}">${_obEsc(i18tn('obt_more', more, { n: more }))}</button>` : ''}</div>`;
}
/* the sentence over the columns, read from the record, no AI */
function obnTwoSay(ours, theirs){
  const lo = ours.filter(obnIsLate).length, lt = theirs.filter(obnIsLate).length;
  if(!lo && !lt) return i18t('obt_say_clear', { a: ours.length, b: theirs.length });
  return [lo ? i18tn('obt_say_ours', lo, { n: lo }) : i18t('obt_say_ours_none'), lt ? i18tn('obt_say_theirs', lt, { n: lt }) : i18t('obt_say_theirs_none')].join(' ');
}
/* LANDED: the month as a line, ours above and theirs below, then who has nobody to remind */
function obnTimelineFive(book){
  const open = book.filter(r => r.st !== 'done');
  const bucket = r => { const d = obnDue(r); return obnIsLate(r) ? 0 : d == null ? 3 : d <= 7 ? 1 : d <= 14 ? 2 : 3; };
  const n = { ours: [0, 0, 0, 0], theirs: [0, 0, 0, 0] };
  open.forEach(r => { if(obnDue(r) == null || obnDue(r) > 30) return; n[(!r._dec && obligationIsTheirs(r)) ? 'theirs' : 'ours'][bucket(r)]++; });
  const sum = a => a.reduce((s, x) => s + x, 0);
  const tone = i => i === 0 ? 'late' : i === 1 ? 'soon' : 'ok';
  const row = a => `<div class="obt-tl-row">${a.map((x, i) => `<div><b class="is-${tone(i)}">${x}</b></div>`).join('')}</div>`;
  const heads = ['obt_b_late', 'obt_b_week', 'obt_b_next', 'obt_b_later'].map(k => `<div>${_obEsc(i18t(k))}</div>`).join('');
  const mid = `<div class="obt-tl"><div class="obt-tl-lab is-ours">${_obEsc(i18t('obt_we_owe'))}</div>${row(n.ours)}
    <div class="obt-tl-axis"><i class="obt-tl-late"></i><i class="obt-tl-today"></i></div><div class="obt-tl-row is-h">${heads}</div>${row(n.theirs)}
    <div class="obt-tl-lab is-theirs">${_obEsc(i18t('obt_they_owe'))}</div></div>`;
  const nobody = open.filter(r => { const d = obnDue(r); return d != null && d <= 30 && obnNobody(r, r._c || (window.getContract ? getContract(r.cid) : null)); }).sort(obnTwoSort);
  const rows = nobody.slice(0, 3).map(r => { const c = r._c || getContract(r.cid); const theirs = obligationIsTheirs(r);
    return { mark: 'user', tone: 'amber', t: i18t('obt_nb_t', { what: r.desc || '', who: (c && c.counterparty) || '' }), s: [obnWhenWord(r).t, i18t(theirs ? 'obt_nb_theirs' : 'obt_nb_ours')].join(' · '), attr: `data-obt-pick="${_obEsc(r._key)}"` }; });
  const first = nobody[0];
  const lo = n.ours[0], lt = n.theirs[0];
  return { eyebrow: i18t('obt_eb'), title: i18t('obt_t', { a: sum(n.ours), la: lo, b: sum(n.theirs), lb: lt }),
    sub: nobody.length ? i18tn('obt_s_nobody', nobody.length, { n: nobody.length }) : i18t('obt_s_all'),
    mid, groups: rows.length ? [{ label: i18t('obt_nb_label'), rows }] : [],
    act: first ? { say: i18t(obligationIsTheirs(first) ? 'obt_act_theirs' : 'obt_act_ours'), label: i18t('obt_act_open'), attr: `data-obt-pick="${_obEsc(first._key)}"` } : null,
    src: i18t('obt_src') };
}
/* A LINE PRESSED: the obligation the Legora way — its words, its act, who is reminded and when */
/* ---- THE TIMELINE'S RECORDS (owner, 21 Nov 2026: "Build the records") ----
   Who each reminder went to and when: the server writes it where the reminder is sent (ob_reminds), the panel reads it
   once per contract a sitting (GET /api/contracts/:id/ob-reminders) and draws again when it comes. Nothing guessed. */
const _obnRemLog = new Map();
function obnRemLogOf(c){
  if(!c || !c.id) return [];
  const hit = _obnRemLog.get(c.id);
  if(hit) return hit.list || [];
  _obnRemLog.set(c.id, { list: [] });
  if(typeof API_MODE === 'function' && API_MODE() && typeof api === 'function'){
    Promise.resolve(api('contracts/' + encodeURIComponent(c.id) + '/ob-reminders')).then(r => {
      _obnRemLog.set(c.id, { list: (r && Array.isArray(r.reminders)) ? r.reminders : [] });
      if((r && r.reminders && r.reminders.length) && document.querySelector('.obt-page')) obnRepaint();
    }, () => {});
  }
  return [];
}
/* the timeline lines the record holds for one duty: read from the paper, each reminder sent, chased, done or late */
function obnTlRows(r, c, o){
  const tl = [];
  if(r.readAt) tl.push({ t: i18t((r.clause ? 'obs_tl_read_s' : 'obs_tl_read') + (o && o.short ? '_short' : ''), { s: r.clause || '', d: obDay(r.readAt) }), k: 'read' });
  obnRemLogOf(c).filter(x => String(x.ob) === String(r.id || '')).forEach(x => {
    const who = String(x.to || '').trim().split(/\s+/)[0];
    tl.push({ t: who ? i18t(o && o.short ? 'obs_tl_reminded_who_s' : 'obs_tl_reminded_who', { who, d: obDay(String(x.at).slice(0, 10)) }) : i18t('obs_tl_reminded', { d: obDay(String(x.at).slice(0, 10)) }), k: 'read' }); });
  if(r.chasedAt) tl.push({ t: i18t('obs_tl_chased', { d: obDay(r.chasedAt) }), k: 'sent' });
  return tl;
}
/* LATER, AS DRAWN (P-13): the year ahead as twelve small bars, a month lit where the duty falls due (its next instances,
   counted from the record), the months named under it */
function obnYearAheadHtml(r){
  const t0 = new Date((typeof todayISO === 'function' ? todayISO() : new Date().toISOString().slice(0, 10)) + 'T12:00:00');
  const months = [...Array(12)].map((_, i) => { const d = new Date(t0); d.setDate(1); d.setMonth(d.getMonth() + i); return d.toISOString().slice(0, 7); });
  const hit = new Set();
  let cur = r, guard = 0;
  while(cur && guard++ < 40){ const d = String(obligationDue(cur) || cur.due || '').slice(0, 7); if(!d || d > months[11]) break; if(months.includes(d)) hit.add(d);
    let nx = null; try { nx = typeof obligationNextInstance === 'function' ? obligationNextInstance(cur) : null; } catch(_){ globalThis.hatiQuiet?.('obligations:obnYearAheadHtml', _); nx = null; }
    if(!nx || String(obligationDue(nx) || nx.due || '') <= String(obligationDue(cur) || cur.due || '')) break; cur = nx; }
  const lab = i => { try { return new Date(months[i] + '-01T12:00:00').toLocaleDateString(langLocale(), { month: 'short' }); } catch(_){ globalThis.hatiQuiet?.('obligations:lab', _); return months[i].slice(5); } };
  return `<div class="obs-year"><small>${_obEsc(i18t('obs_year_ahead'))}</small><span class="obs-year-bars" aria-hidden="true">${months.map(m => `<i class="${hit.has(m) ? 'is-on' : ''}"></i>`).join('')}</span>`
    + `<span class="obs-year-m" aria-hidden="true">${[0, 3, 6, 9, 11].map(i => `<small>${_obEsc(lab(i))}</small>`).join('')}</span></div>`;
}
/* the big due day and its 30-day line (the duty's panel and the renewal decision's draw it alike) */
function obnBigHtml(r, st, w, label){
  const E = _obEsc, due = String(obligationDue(r) || '').slice(0, 10), dd = obnDue(r);
  return due ? `<div class="obs-big"><span>${E(i18t(label || (r.st === 'done' ? 'obs_was_due' : dd != null && dd < 0 ? 'obs_was_due' : 'obs_due')))}</span><b class="${st === 'late' ? 'is-late' : ''}">${E(obDay(due))}</b>${r.st === 'done' ? '' : `<em class="is-${w.tone}">${E(w.t)}</em>`}</div>`
    /* AS DRAWN (P-13): a line from ten days ago to thirty ahead, its two ends dated, Today marked over it, the due day a dot */
    + (r.st !== 'done' && dd != null ? (() => { const x = Math.max(0, Math.min(100, (dd + 10) / 40 * 100));
      const t0 = typeof todayISO === 'function' ? todayISO() : new Date().toISOString().slice(0, 10);
      const at = n => { const d = new Date(t0 + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
      return `<div class="obs-30" aria-hidden="true"><i class="obs-30-late"></i><i class="obs-30-today"></i><i class="obs-30-due is-${st}" style="--x:${x.toFixed(1)}%"></i><i class="obs-30-end"></i><small class="l">${E(i18t('obs_today'))}</small><small class="a">${E(obDay(at(-10)))}</small><small class="b">${E(obDay(at(30)))}</small></div>`; })() : '') : '';
}
/* A RENEWAL DECISION CHOSEN, THE SAME PANEL AS EVERY ROW (P-13 review, 22 Nov 2026; replaces the boxed five parts here):
   the badges, the decision, the other side and the agreement's number, the day to decide by with its 30-day line, Decide
   (the renewal's own door, needsYouGo 'renewal') and Open the paper; then the renewal's words where the paper holds them
   (pd2QuoteOf), else what the record says: when it ends and that it renews or is given notice in time. Nothing boxed. */
function obnDecPanel(r, c){
  const E = _obEsc, w = obnWhenWord(r), st = 'decide';
  const may = (typeof canEdit !== 'function') || canEdit();
  let end = ''; try { end = String((typeof effectiveExpiry === 'function' ? effectiveExpiry(c) : (c && c.expiry)) || '').slice(0, 10); } catch(_){ globalThis.hatiQuiet?.('obligations:obnDecPanel (1)', _); end = ''; }
  let q = null; try { q = c && typeof window.pd2QuoteOf === 'function' ? pd2QuoteOf(c, ['renew', 'notice']) : null; } catch(_){ globalThis.hatiQuiet?.('obligations:obnDecPanel (2)', _); q = null; }
  const acts = may ? `<button type="button" class="obn-lg-next" data-obn-go="decide" data-cid="${E(r.cid)}">${E(i18t('cal_ag_decide'))}</button>` : '';
  const paper = `<button type="button" class="obn-lg-link" data-obt-paper="${E(r.cid)}" data-key="${E(r._key)}">${E(i18t('obt_open_paper'))}</button>`;
  const ends = c && end ? i18t('jov5_obp_s_dec', { name: c.name || r.cid, cp: c.counterparty || '', day: obDay(end, true) }) : '';
  const words = q && q.quote
    ? `<div class="obn-lg-it"><div class="obn-lg-l"><b>${E(i18t('obs_from_paper', { s: q.sec ? '· ' + q.sec : '' }).trim())}</b></div><p class="obn-lg-q">“${E(q.quote)}”</p>${ends ? `<p class="obn-lg-src">${E(ends)}</p>` : ''}</div>`
    : `<div class="obn-lg-it"><div class="obn-lg-l"><b>${E(i18t('obs_renewal'))}</b></div>${ends ? `<p class="obs-say">${E(ends)}</p>` : ''}<p class="obn-lg-src">${E(i18t('jov5_obp_act_dec'))}</p></div>`;
  return `<div class="obn-lg jl-words obt-one obs-one is-dec" data-obt-one="${E(r._key)}">
    <div class="obn-lg-top"><span class="obs-badges"><span class="obs-b is-ours">${E(i18t('obt_we_owe'))}</span><span class="obs-b is-st-${st}"><i aria-hidden="true"></i>${E(i18t('obs_st_' + st))}</span></span><b>${E(r.desc || '')}</b>
      <span>${obnSubHtml(r, c, true)}</span></div>
    <div class="obn-lg-it">${obnBigHtml(r, st, w, 'obs_decide_by')}<div class="obn-lg-ans">${acts}${paper}</div></div>
    ${words}</div>`;
}
function obnOnePanel(r){
  const c = r._c || (window.getContract ? getContract(r.cid) : null), E = _obEsc;
  if(r._dec) return obnDecPanel(r, c);
  if(r.st === 'done') return obnDonePanel(r, c);
  const theirs = obligationIsTheirs(r), w = obnWhenWord(r);
  const may = (typeof canEdit !== 'function') || canEdit();
  /* the quoted words, pressed, show that passage on the paper (obligationShowInContract, the panel's door before) */
  const quote = r.quote ? `<p class="obn-lg-q obt-q" data-ob-show="" role="button" tabindex="0">“${typeof obnQuoteHtml === 'function' ? obnQuoteHtml(r.quote) : E(r.quote)}”</p>` : '';
  const money = obligationMoneyVisible() && typeof obligationHasAmount === 'function' && obligationHasAmount(r) ? obligationMoneyText(obligationAmount(r), c) : '';
  const meta = [r.clause ? '§ ' + r.clause : '', money, obRepeatsWord(r)].filter(Boolean).join(' · ');
  const acts = r.st === 'done' || !may ? '' : theirs
    ? `<button type="button" class="obn-lg-next" data-obn-go="done" data-cid="${E(r.cid)}" data-i="${r._i}">${E(i18t('obt_they_did'))}</button>${obnOnHold(r)
      /* its deal on hold chases nobody (the route refuses it): grey, with the reason, as on its row (owner, 30 Nov 2026) */
      ? `<button type="button" class="obn-lg-chip" disabled title="${E(i18t('srv_nudge_hold'))}">${E(i18t('obt_chase_now'))}</button>`
      : `<button type="button" class="obn-lg-chip" data-obn-go="chase" data-cid="${E(r.cid)}" data-ob="${E(r.id || '')}">${E(i18t('obt_chase_now'))}</button>`}`
    : `<button type="button" class="obn-lg-next" data-obn-go="done" data-cid="${E(r.cid)}" data-i="${r._i}">${E(i18t('cal_nl_done'))}</button>`;
  const paper = `<button type="button" class="obn-lg-link" data-obt-paper="${E(r.cid)}" data-key="${E(r._key)}">${E(i18t('obt_open_paper'))}</button>`;
  let rem; /* the old "Who is reminded" words (P-13 draws none; their controls stand under the timeline) */
  if(theirs){
    const us = obligationReachable(obligationReminderTo(r), c) || obligationOwnerTo(c);
    const addr = obnTheirAddress(c);
    rem = `<p class="obt-rl">${typeof icon === 'function' ? icon('user', 'w-4 h-4') : ''}${E(us ? i18t('obt_rem_us_watch', { who: us.name || '' }) : i18t('obt_rem_us_admins'))}</p>
      <p class="obt-rl">${typeof icon === 'function' ? icon('send', 'w-4 h-4') : ''}${E(addr ? i18t('obt_rem_them_addr', { a: addr }) : i18t('obt_rem_them_none'))}</p>
      ${!addr && may && c && c.counterparty && typeof partyContactsOpen === 'function' ? `<div class="obn-lg-ans"><button type="button" class="obn-lg-chip" data-obt-contact="${E(c.counterparty)}">${E(i18t('obt_add_contact'))}</button></div>` : ''}
      ${remindTheirsCfg().on && r.st !== 'done' && may ? `<label class="obt-sw"><span>${E(i18t('obr_again'))}</span><input type="checkbox" data-obt-remind="${E(r.cid)}" data-ob="${E(r.id || '')}"${r.remindTheirs === true ? ' checked' : ''}${addr ? '' : ` disabled title="${E(i18t('obt_rem_them_none'))}"`}></label>` : ''}
      ${r.chasedAt ? `<p class="obn-lg-src">${E(r.chasedBy ? i18t('obt_rem_chased_on', { d: obDay(r.chasedAt), who: r.chasedBy }) : i18t('obt_rem_chased_day', { d: obDay(r.chasedAt) }))}</p>` : ''}`;
  } else {
    rem = `<p class="obt-rl">${typeof icon === 'function' ? icon('user', 'w-4 h-4') : ''}${obligationReminderLine(r, c)}</p>
      <p class="obt-rl">${typeof icon === 'function' ? icon('send', 'w-4 h-4') : ''}${E(i18t('obt_rem_how'))}</p>`;
  }
  void rem;
  /* THE STRIPE WAY (P-13): no cards — the badges, the big due day with a 30-day line, the act, the paper's words with
     their §, then a timeline of what happened (only what the record holds: chased, done, the next one) */
  const st = obnStatusOf(r), due = String(obligationDue(r) || '').slice(0, 10);
  const big = obnBigHtml(r, st, w);
  const tl = obnTlRows(r, c);
  if(r.st === 'done' && r.completedAt) tl.push({ t: r.completedBy ? i18t('obs_tl_done_by', { d: obDay(r.completedAt), who: r.completedBy }) : i18t('obs_tl_done', { d: obDay(r.completedAt) }), k: 'done' });
  else if(st === 'late') tl.push({ t: i18t('obs_tl_late', { d: obDay(due) }), k: 'late' });
  let nx = null; try { nx = typeof obligationNextInstance === 'function' ? obligationNextInstance(r) : null; } catch(_){ globalThis.hatiQuiet?.('obligations:obnOnePanel', _); nx = null; }
  const nxd = nx && String(obligationDue(nx) || nx.due || '').slice(0, 10);
  if(nxd) tl.push({ t: i18t('obs_tl_next', { d: obDay(nxd) }), k: 'next' });
  /* LATER, AS DRAWN: "Reminders" — who is reminded and when, ahead of the day (7 days before, again on the day) */
  const later = obnTwoTabOf(r) === 'later';
  let remTl = [];
  if(later && due){
    const at = n => { const d = new Date(due + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    if(!theirs){ const m = obligationReachable(obligationReminderTo(r), c) || obligationOwnerTo(c);
      if(m) remTl = [{ t: i18t('obs_rem_who_when', { who: String(m.name || '').split(/\s+/)[0], d: obDay(at(-7)) }), k: 'read' }, { t: i18t('obs_rem_again', { d: obDay(due) }), k: 'read' }]; }
    else if(remindTheirsCfg().on && r.remindTheirs === true){ const addr = obnTheirAddress(c);
      if(addr) remTl = [{ t: i18t('obs_rem_them_when', { d: obDay(at(-7)) }), k: 'read' }, { t: i18t('obs_rem_again', { d: obDay(due) }), k: 'read' }]; }
  }
  /* THEIR DUTY'S CONTROLS, UNDER THE TIMELINE (owner's pick, 21 Nov 2026: "Into the timeline"): Add a contact on their side
     and Remind them too, where they apply; the old "Who is reminded" section is not drawn */
  const theirCtl = theirs && r.st !== 'done' ? (() => { const addr = obnTheirAddress(c);
    return `${!addr && may && c && c.counterparty && typeof partyContactsOpen === 'function' ? `<button type="button" class="obn-lg-link" data-obt-contact="${E(c.counterparty)}">${E(i18t('obt_add_contact'))}</button>` : ''}`
      + `${remindTheirsCfg().on && may ? `<label class="obt-sw"><span>${E(i18t('obr_again'))}</span><input type="checkbox" data-obt-remind="${E(r.cid)}" data-ob="${E(r.id || '')}"${r.remindTheirs === true ? ' checked' : ''}></label>` : ''}`; })() : '';
  const tlRows = later ? remTl : tl;
  const tlHtml = (tlRows.length || theirCtl) ? `<div class="obn-lg-it"><div class="obn-lg-l"><b>${E(i18t(later ? 'obs_reminders' : 'obs_timeline'))}</b></div>${tlRows.length ? `<ol class="obs-tl-list">${tlRows.map(x => `<li class="is-${x.k}"><i></i>${E(x.t)}</li>`).join('')}</ol>` : ''}${theirCtl ? `<div class="obs-tl-ctl">${theirCtl}</div>` : ''}</div>` : '';
  return `<div class="obn-lg jl-words obt-one obs-one" data-obt-one="${E(r._key)}">
    <div class="obn-lg-top"><span class="obs-badges"><span class="obs-b is-${theirs ? 'theirs' : 'ours'}">${E(i18t(theirs ? 'obt_they_owe' : 'obt_we_owe'))}</span><span class="obs-b is-st-${st}">${st === 'sched' ? '' : '<i aria-hidden="true"></i>'}${E(i18t('obs_st_' + st))}</span></span><b>${E(r.desc || '')}</b>
      <span>${obnSubHtml(r, c, true)}</span></div>
    <div class="obn-lg-it">${later ? String(big).replace(/<div class="obs-30"[\s\S]*?<\/div>/, obnYearAheadHtml(r)) : big}<div class="obn-lg-ans">${acts}${paper}</div></div>
    ${quote ? `<div class="obn-lg-it"><div class="obn-lg-l"><b>${E(i18t('obs_from_paper', { s: r.clause ? '\u00b7 § ' + r.clause : '' }))}</b></div>${quote}${obRepeatsWord(r) ? `<p class="obn-lg-src">${E(obRepeatsWord(r))}</p>` : ''}</div>`
      /* NO QUOTE KEPT (P-13 review): the heading still stands, the clause and how often under it — no words invented */
      : (meta ? `<div class="obn-lg-it"><div class="obn-lg-l"><b>${E(i18t('obs_from_paper', { s: '' }).trim())}</b></div><p class="obn-lg-src">${E(meta)}</p></div>` : '')}
    ${tlHtml}</div>`;
}
/* ---- THE STRIPE WAY (P-13, owner 20 Nov 2026: "Save the stripe way as what we will build in the end"; built 21 Nov 2026;
   reverses the two columns of 19 Nov) ----
   The four tabs are FIGURE TILES, each with a tiny chart of its own count; "+ Whose · + Agreement · + Status · + Reminded"
   chips narrow ONE calm table (soft badges for whose and status, the due day right-aligned, the row's own act); the head's
   late words go (the tiles say it). Nothing new is counted: obnTwoTabOf, obnIsLate, obnDue, obnRemWord, obnProjects. */
let _obnF = { who: 'all', cid: 'all', st: 'all', rem: 'all' };
/* DONE'S PANEL READS LIKE A RECEIPT (P-13, as drawn): a green tick, the duty, Done on beside Was due, the result, the
   timeline of how it got done (only what the record holds), the ring of on time across every done duty, the paper */
function obnDonePanel(r, c){
  const E = _obEsc;
  const due = String(obligationDue(r) || '').slice(0, 10), on = String(r.completedAt || '').slice(0, 10), st = obnStatusOf(r);
  /* the timeline as drawn: read from the paper, reminded, chased, marked done — only what the record holds */
  const tl = obnTlRows(r, c, { short: true });
  if(on) tl.push({ t: r.completedBy ? i18t('obs_tl_done_by', { d: obDay(on), who: r.completedBy }) : i18t('obs_tl_done', { d: obDay(on) }), k: 'done' });
  let all = []; try { all = (Array.isArray(_obnBookLast) ? _obnBookLast : []).filter(x => x.st === 'done'); } catch(_){ globalThis.hatiQuiet?.('obligations:obnDonePanel', _); all = []; }
  const ok = all.filter(x => obnStatusOf(x) === 'ontime').length, th = all.filter(x => obligationIsTheirs(x)), thOk = th.filter(x => obnStatusOf(x) === 'ontime').length;
  const f = all.length ? ok / all.length : 0;
  const ring = all.length ? `<div class="obn-lg-it obs-rec-ring"><span class="obs-rring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="15" class="is-f" style="${obnArcDash(15, f)}"/></svg><b>${ok}/${all.length}</b></span><p>${E(i18t('obs_rec_ring', { a: thOk, b: th.length }))}</p></div>` : '';
  const ew = obnEarlyWord(due, on);
  return `<div class="obn-lg jl-words obt-one obs-one obs-receipt" data-obt-one="${E(r._key)}">
    <div class="obn-lg-top">${st === 'ontime' ? '<span class="obs-tick" aria-hidden="true">✓</span>' : `<span class="obs-tick is-late" aria-hidden="true">${typeof icon === 'function' ? icon('clock', 'w-4 h-4', 2) : '!'}</span>`}<b>${E(r.desc || '')}</b><span>${obnSubHtml(r, c, true)}</span></div>
    <div class="obn-lg-it"><div class="obs-rec-days"><span><small>${E(i18t('obs_col_done'))}</small><b>${E(on ? obDay(on) : '\u2014')}</b></span><span class="is-was"><small>${E(i18t('obs_was_due'))}</small><b>${E(due ? obDay(due) : '\u2014')}</b></span></div>
      <span class="obs-b is-st-${st}">${E([i18t(st === 'ontime' ? 'obs_st_ontime' : 'obs_res_late'), ew].filter(Boolean).join(' · '))}</span></div>
    ${tl.length ? `<div class="obn-lg-it"><div class="obn-lg-l"><b>${E(i18t('obs_timeline'))}</b></div><ol class="obs-tl-list">${tl.map(x => `<li class="is-${x.k}"><i></i>${E(x.t)}</li>`).join('')}</ol></div>` : ''}
    ${ring}
    <div class="obn-lg-it"><button type="button" class="obn-lg-link" data-obt-paper="${E(r.cid)}" data-key="${E(r._key)}">${E(i18t('obt_open_paper'))}</button></div></div>`;
}
/* PROPOSALS' CHIPS, AS DRAWN (P-13): + Agreement · + Other side · + Found; a press steps to the next choice, past the
   last back to all (a choice with no agreement is not offered) */
let _obnPF = { cid: 'all', cp: 'all', fd: 'all' };
function obnFoundKey(x){ return x.days == null ? 'older' : x.days <= 7 ? 'week' : x.days <= 30 ? 'month' : 'older'; }
function obnPropPass(x){ return (_obnPF.cid === 'all' || x.c.id === _obnPF.cid) && (_obnPF.cp === 'all' || String(x.c.counterparty || '') === _obnPF.cp) && (_obnPF.fd === 'all' || obnFoundKey(x) === _obnPF.fd); }
function obnPropChoices(k, all){
  if(k === 'cid') return ['all'].concat(all.map(x => x.c.id));
  if(k === 'cp') return ['all'].concat([...new Set(all.map(x => String(x.c.counterparty || '')).filter(Boolean))]);
  return ['all'].concat(['week', 'month', 'older'].filter(v => all.some(x => obnFoundKey(x) === v)));
}
function obnPropChipsHtml(all){
  const word = (k, v) => v === 'all' ? '+ ' + i18t('obn_pchip_' + k) : k === 'cid' ? ((all.find(x => x.c.id === v) || {}).c || {}).name || v : k === 'cp' ? v : i18t('obn_found_' + v);
  return `<div class="obs-chips" role="group">${['cid', 'cp', 'fd'].map(k => { const on = _obnPF[k] !== 'all';
    return `<button type="button" class="obs-chip${on ? ' is-on' : ''}" data-obs-pchip="${k}" aria-pressed="${on}">${_obEsc(word(k, _obnPF[k]))}${on ? ' <span aria-hidden="true">×</span>' : ''}</button>`; }).join('')}</div>`;
}
if(typeof document !== 'undefined') document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-obs-pchip]'); if(!b) return;
  const k = b.getAttribute('data-obs-pchip'), ch = obnPropChoices(k, obnProjects()); _obnPF[k] = ch[(ch.indexOf(_obnPF[k]) + 1) % ch.length] || 'all';
  const h = document.getElementById('content'); if(h) obnRender(h); });
/* a sort chosen: kept for its tab (and the place), the rows drawn again — Proposals draws whole, the others rows only */
if(typeof document !== 'undefined') document.addEventListener('change', e => { const sel = e.target && e.target.closest && e.target.closest('[data-obs-sort]'); if(!sel) return;
  const tab = sel.getAttribute('data-obs-sort'); if(!OBN_SORTS[tab] || !OBN_SORTS[tab].includes(sel.value)) return;
  _obnSort = Object.assign({}, _obnSort, { [tab]: sel.value });
  if(typeof obwPlaceKeep === 'function') obwPlaceKeep();
  const h = document.getElementById('content'); if(h && h.querySelector('.obn-page')) obnRender(h, tab === 'prop' ? undefined : { rows: true }); });
function obnStatusOf(r){
  if(r.st === 'done'){ const due = String(obligationDue(r) || '').slice(0, 10), on = String(r.completedAt || '').slice(0, 10); return due && on && on > due ? 'donelate' : 'ontime'; }
  if(r._dec) return 'decide';
  if(obnOnHold(r)) return 'held';
  if(obnIsLate(r)) return 'late';
  const d = obnDue(r); return d != null && d <= 14 ? 'soon' : 'sched';
}
/* DONE, AS DRAWN (P-13): the fourth chip is "Done on", by the month it was done */
function obnDoneMonth(r){ return String(r.completedAt || '').slice(0, 7); }
function obnRemKey(r){ if(r.st === 'done') return obnDoneMonth(r) || 'none'; const c = r._c || (window.getContract ? getContract(r.cid) : null); return obnNobody(r, c) ? 'none' : 'some'; }
function obnPassF(r){
  /* a set handed over by a door (obwGoFiltered's `only`) narrows the list; its own chip (obnChipsHtml) is the way out */
  { const o = obwOnly(obwFilters()); if(o && !o.cid && !o._set.has(r._key)) return false; }
  const theirs = !r._dec && obligationIsTheirs(r);
  if(_obnF.who !== 'all' && (_obnF.who === 'theirs') !== theirs) return false;
  if(_obnF.cid !== 'all' && r.cid !== _obnF.cid) return false;
  if(_obnF.st !== 'all' && obnStatusOf(r) !== _obnF.st) return false;
  if(_obnF.rem !== 'all' && obnRemKey(r) !== _obnF.rem) return false;
  return true;
}
/* a chip's choices, in order; a press steps to the next, past the last back to all (a choice with no rows is not offered) */
function obnChipChoices(k, rows){
  if(k === 'who') return ['all', 'ours', 'theirs'].filter(v => v === 'all' || rows.some(r => (v === 'theirs') === (!r._dec && obligationIsTheirs(r))));
  if(k === 'cid') return ['all'].concat([...new Set(rows.map(r => r.cid))]);
  if(k === 'st') return ['all'].concat(['late', 'soon', 'sched', 'held', 'decide', 'ontime', 'donelate'].filter(v => rows.some(r => obnStatusOf(r) === v)));
  if(_obnTab === 'done') return ['all'].concat([...new Set(rows.map(obnRemKey))].filter(v => v && v !== 'none').sort().reverse());
  return ['all'].concat(['none', 'some'].filter(v => rows.some(r => obnRemKey(r) === v)));
}
function obnChipWord(k, v){
  /* on Done the chips read Result and Done on (as drawn) */
  if(v === 'all') return '+ ' + i18t(_obnTab === 'done' && k === 'st' ? 'obs_chip_result' : _obnTab === 'done' && k === 'rem' ? 'obs_chip_doneon' : 'obs_chip_' + k);
  if(k === 'rem' && _obnTab === 'done'){ try { return new Date(v + '-01T12:00:00').toLocaleDateString(langLocale(), { month: 'long', year: 'numeric' }); } catch(_){ globalThis.hatiQuiet?.('obligations:obnChipWord', _); return v; } }
  if(k === 'who') return i18t(v === 'theirs' ? 'obt_they_owe' : 'obt_we_owe');
  if(k === 'cid'){ const c = window.getContract ? getContract(v) : null; return (c && (window.contractRef ? contractRef(c) : c.id)) || v; }
  if(k === 'st') return i18t('obs_st_' + v);
  return i18t(v === 'none' ? 'obs_rem_none' : 'obs_rem_some');
}
function obnChipsHtml(rows){
  void rows;
  /* P-13, as drawn: Later's chips are + Whose · + Agreement and the tab's own filter said as a set chip, "Due: after 30
     days ×" (its × goes back to Next 30 days) */
  const keys = _obnTab === 'later' ? ['who', 'cid'] : ['who', 'cid', 'st', 'rem'];
  const set = _obnTab === 'later' ? `<button type="button" class="obs-chip is-on" data-obn-tabgo="open" aria-pressed="true" title="${_obEsc(i18t('obs_tab_open'))}">${_obEsc(i18t('obs_chip_after30'))} <span aria-hidden="true">×</span></button>` : '';
  const only = obwOnly(obwFilters());
  return `<div class="obs-chips" role="group" aria-label="${_obEsc(i18t('obs_chips'))}">${only && !only.cid ? obwOnlyChipHtml(obwFilters()) : ''}${keys.map(k => { const on = _obnF[k] !== 'all';
    return `<button type="button" class="obs-chip${on ? ' is-on' : ''}" data-obs-chip="${k}" aria-pressed="${on}">${_obEsc(obnChipWord(k, _obnF[k]))}${on ? ' <span aria-hidden="true">×</span>' : ''}</button>`; }).join('')}${set}</div>`;
}
/* ---- THE REVIEW'S DIFFERENCES, MENDED (P-13 review, 22 Nov 2026; the owner asked for an exact match) ---- */
/* a ring's arc as a dash from the top: round-ended, so nought still shows its start mark (as drawn) */
function obnArcDash(r, f){ const C = 2 * Math.PI * r, a = Math.max(0, Math.min(1, Number(f) || 0)) * C; return `stroke-dasharray:${a.toFixed(1)} ${C.toFixed(1)}`; }
/* A DAY AHEAD, AS DRAWN ("next 3 Feb"): no year while it falls in the coming twelve months, the year otherwise (obDay) */
function obDayAhead(iso){
  const s = String(iso || '').slice(0, 10), d = typeof daysUntil === 'function' && /^\d{4}-\d{2}-\d{2}$/.test(s) ? daysUntil(s) : null;
  if(d != null && d >= 0 && d < 365){ try { return new Date(s + 'T00:00:00').toLocaleDateString((typeof langLocale === 'function') ? langLocale() : 'en-GB', { day: 'numeric', month: 'short' }); } catch(_){ globalThis.hatiQuiet?.('obligations:obDayAhead', _); /* the house reading below */ } }
  return obDay(s);
}
/* DONE'S SMALL LINE IS READ FROM THE DONE DUTIES (never a fixed picture): how many were done by the end of each of the
   last six months, rising as they were done; a shaded area under it and a dot at its end, as drawn */
const OBN_SPARK_MONTHS = 6;
function obnDoneByMonth(done){
  const t0 = new Date(((typeof todayISO === 'function') ? todayISO() : new Date().toISOString().slice(0, 10)) + 'T12:00:00');
  const ends = [...Array(OBN_SPARK_MONTHS)].map((_, i) => { const d = new Date(t0); d.setDate(1); d.setMonth(d.getMonth() - (OBN_SPARK_MONTHS - 1 - i)); return d.toISOString().slice(0, 7); });
  const on = (done || []).map(r => String(r.completedAt || '').slice(0, 7)).filter(Boolean);
  return ends.map(m => on.filter(x => x <= m).length);
}
function obnDoneSpark(done){
  const vals = obnDoneByMonth(done), w = 70, h = 26, max = Math.max(1, ...vals), step = w / (vals.length - 1);
  const pts = vals.map((v, i) => [Math.min(w - 3, i * step), h - 3 - (v / max) * (h - 6)].map(n => +n.toFixed(1)));
  const line = pts.map(p => p.join(',')).join(' '), e = pts[pts.length - 1];
  return `<svg class="obs-line" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polygon points="0,${h} ${line} ${e[0]},${h}"/><polyline points="${line}"/><circle cx="${e[0]}" cy="${e[1]}" r="2.6"/></svg>`;
}
/* the line under a duty's name: the other side, the agreement's number in the code face (as Proposals), the clause */
function obnSubHtml(r, c, noClause){
  const E = _obEsc, cp = (c && c.counterparty) || r.counterparty || '';
  const ref = c && typeof window.refHtml === 'function' ? refHtml(c) : (r.cid ? `<span class="hati-ref">${E(r.cid)}</span>` : '');
  return [cp ? E(cp) : '', ref, r.clause && !noClause ? E('\u00a7 ' + r.clause) : ''].filter(Boolean).join(' \u00b7 ');
}
/* the four tiles, each with its tiny chart */
function obnTilesHtml(book, projects, proposedN){
  const inTab = k => book.filter(r => obnTwoTabOf(r) === k);
  const open = inTab('open'), later = inTab('later'), done = inTab('done');
  const late = open.filter(obnIsLate).length;
  const bars = (vals, tones) => { const m = Math.max(1, ...vals); return `<span class="obs-bars" aria-hidden="true">${vals.map((v, i) => `<i class="${tones[i] || ''}" style="height:${Math.max(8, Math.round(100 * v / m))}%"></i>`).join('')}</span>`; };
  /* the red bar is the late ones only: a duty past its day that waits (on hold, or on an earlier step) sits in this week's
     bar, never the red one (owner, 30 Nov 2026) */
  const wk = [0, 0, 0, 0, 0]; open.forEach(r => { const d = obnDue(r); const i = obnIsLate(r) ? 0 : d == null ? 4 : Math.max(1, Math.min(4, 1 + Math.floor(d / 7))); wk[i]++; });
  const lt = [0, 0, 0, 0, 0, 0]; later.forEach(r => { const d = obnDue(r); lt[d == null ? 5 : Math.max(0, Math.min(5, Math.floor((d - 31) / 30)))]++; });
  const ontime = done.filter(r => obnStatusOf(r) === 'ontime').length;
  const nextLater = later.map(r => String(obligationDue(r) || '').slice(0, 10)).filter(Boolean).sort()[0];
  /* AS DRAWN (P-13 review, 22 Nov 2026): the ring 30 across, its arc a round-ended dash, so a ring at nought still
     carries the violet start mark at the top */
  const ring = (a, b) => `<svg class="obs-ring" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="11"/><circle cx="15" cy="15" r="11" class="is-f" style="${obnArcDash(11, b ? a / b : 0)}"/></svg>`;
  const leftP = projects.reduce((s, x) => s + (x.tally ? x.tally.left : 0), 0), allP = projects.reduce((s, x) => s + (x.tally ? (x.tally.total || x.tally.left) : 0), 0) || leftP;
  const tile = (k, n, note, pic, noteTone) => `<button type="button" class="obs-tile${_obnTab === k ? ' is-on' : ''}" data-obn-tab="${k}" aria-pressed="${_obnTab === k}"><span class="obs-tl"><span>${_obEsc(i18t('obs_tab_' + k))}</span><em class="${noteTone || ''}">${_obEsc(note)}</em></span><span class="obs-tn"><b>${n}</b>${pic}</span></button>`;
  return `<div class="obs-tiles obn-bar" data-lh-seat="obligations-nl">`
    + tile('open', open.length, late ? i18tn('obs_n_late', late, { n: late }) : '', bars(wk, ['is-late']), 'is-late')
    + tile('later', later.length, nextLater ? i18t('obs_next', { d: obDayAhead(nextLater) }) : '', bars(lt, []))
    + tile('done', done.length, done.length ? i18tn('obs_on_time', ontime, { n: ontime }) : '', obnDoneSpark(done))
    + (projects.length ? tile('prop', proposedN, i18tn('obs_on_agreements', projects.length, { n: projects.length }), ring(allP - leftP, allP), 'is-violet') : '')
    + `</div>`;
}
/* how early or late it was done, in days ("1 day early", "2 days late", "on the day"); nothing known, nothing said */
function obnEarlyWord(due, on){
  if(!due || !on) return '';
  const d = Math.round((new Date(on + 'T12:00:00') - new Date(due + 'T12:00:00')) / 864e5);
  return d === 0 ? i18t('obs_on_the_day') : d < 0 ? i18tn('obs_days_early', -d, { n: -d }) : i18tn('obs_days_late', d, { n: d });
}
function obnTableRowHtml(r){
  const c = r._c || (window.getContract ? getContract(r.cid) : null), E = _obEsc;
  const theirs = !r._dec && obligationIsTheirs(r), w = obnWhenWord(r), st = obnStatusOf(r);
  const sub = obnSubHtml(r, c);
  const may = (typeof canEdit !== 'function') || canEdit();
  const act = r.st === 'done' || !may ? ''
    : r._dec ? `<button type="button" class="obt-act" data-obn-go="decide" data-cid="${E(r.cid)}">${E(i18t('cal_ag_decide'))}</button>`
    /* its deal on hold chases nobody (the route refuses it, srv_nudge_hold): grey, with the reason (owner, 30 Nov 2026) */
    : theirs && obnOnHold(r) ? `<button type="button" class="obt-act" disabled title="${E(i18t('srv_nudge_hold'))}">${E(i18t('ob_chase'))}</button>`
    : theirs ? `<button type="button" class="obt-act" data-obn-go="chase" data-cid="${E(r.cid)}" data-ob="${E(r.id || '')}">${E(i18t('ob_chase'))}</button>`
    : `<button type="button" class="obt-act" data-obn-go="done" data-cid="${E(r.cid)}" data-i="${r._i}">${E(i18t('cal_nl_done'))}</button>`;
  const nobody = obnNobody(r, c);
  /* a renewal decision says who is reminded like every other row (its owner), never the notice words (P-13 review) */
  const m = !theirs && r.st !== 'done' ? (obligationReachable(obligationReminderTo(r), c) || obligationOwnerTo(c)) : null;
  const ini = m ? String(m.name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase() : '';
  const rem = r.st === 'done' ? `<span class="obs-rem obt-rem">${E(r.completedBy || '')}</span>`
    : nobody ? `<span class="obs-rem obt-rem is-none">${E(i18t('obs_no_contact'))}</span>`
    : m ? `<span class="obs-rem obt-rem"><i class="obs-av">${E(ini)}</i>${E(String(m.name || '').split(/\s+/)[0])}</span>` : `<span class="obs-rem obt-rem">${E(r._dec ? i18t('obt_rem_ours_none') : obnRemWord(r, c))}</span>`;
  const due = String(obligationDue(r) || '').slice(0, 10);
  /* DONE, AS DRAWN (P-13): Result (the badge and how early or late) · Done by · Was due · Done on */
  if(r.st === 'done'){ const on = String(r.completedAt || '').slice(0, 10);
    return `<div class="obs-r obt-li is-done" data-ins-row data-ob-key="${E(r._key)}" tabindex="-1">
    <span class="obs-c obs-duty"><b>${E(r.desc || '')}</b><span>${sub}</span></span>
    <span class="obs-c"><span class="obs-b is-${theirs ? 'theirs' : 'ours'}">${E(i18t(theirs ? 'obt_they_owe' : 'obt_we_owe'))}</span></span>
    <span class="obs-c obs-res"><span class="obs-b is-st-${st}">${st === 'ontime' ? '✓ ' : ''}${E(i18t(st === 'ontime' ? 'obs_st_ontime' : 'obs_res_late'))}</span>${obnEarlyWord(due, on) ? `<span class="obs-res-w">${E(obnEarlyWord(due, on))}</span>` : ''}</span>
    <span class="obs-c"><span class="obs-rem obt-rem">${E(r.completedBy || '\u2014')}</span></span>
    <span class="obs-c obs-due is-was"><b>${E(due ? obDay(due) : '\u2014')}</b></span>
    <span class="obs-c obs-due"><b>${E(on ? obDay(on) : '\u2014')}</b></span></div>`; }
  /* LATER, AS DRAWN (P-13): Duty · Whose · Repeats · Reminded · Due; a duty with no date says so in an amber badge */
  if(_obnTab === 'later' && obnTwoTabOf(r) === 'later') return `<div class="obs-r obt-li is-later" data-ins-row data-ob-key="${E(r._key)}" tabindex="-1">
    <span class="obs-c obs-duty"><b>${E(r.desc || '')}</b><span>${sub}</span></span>
    <span class="obs-c"><span class="obs-b is-${theirs ? 'theirs' : 'ours'}">${E(i18t(theirs ? 'obt_they_owe' : 'obt_we_owe'))}</span></span>
    <span class="obs-c obs-rep">${E(obRepeatsWord(r))}</span>
    <span class="obs-c">${rem}</span>
    <span class="obs-c obs-due">${due ? `<b>${E(obDay(due))}</b><span class="obt-w is-${w.tone}">${E(w.t)}</span>` : `<span class="obs-b is-st-nodate">${E(i18t('obs_no_date_b'))}</span>`}</span></div>`;
  return `<div class="obs-r obt-li" data-ins-row data-ob-key="${E(r._key)}" tabindex="-1">
    <span class="obs-c obs-duty"><b>${E(r.desc || '')}</b><span>${sub}</span></span>
    <span class="obs-c"><span class="obs-b is-${theirs ? 'theirs' : 'ours'}">${E(i18t(theirs ? 'obt_they_owe' : 'obt_we_owe'))}</span></span>
    <span class="obs-c"><span class="obs-b is-st-${st}"><i aria-hidden="true"></i>${E(i18t('obs_st_' + st))}</span></span>
    <span class="obs-c">${rem}</span>
    <span class="obs-c obs-due"><b>${E(due ? obDay(due) : i18t('ob_no_date'))}</b><span class="obt-w is-${w.tone}">${r.st === 'done' ? '' : E(w.t)}</span></span>
    <span class="obs-c obs-act">${act}</span></div>`;
}
/* THE SORT IS A CHOICE (P-13 review, 22 Nov 2026: the drawn "Late first ▾"): each tab its own sensible orders, the choice
   kept per tab (and through a refresh: obwPlace's `_sort`); the list is HaTi's own dropdown (the select is the record,
   selectMenuWire draws the list — one dropdown per press, on an iPad too) */
const OBN_SORTS = { open: ['late', 'soon', 'agreement'], later: ['soon', 'latest', 'agreement'], done: ['recent', 'oldest', 'agreement'], prop: ['oldest', 'newest', 'most'] };
const OBN_SORT_WORD = { late: 'obt_order_late', soon: 'obt_order_soon', agreement: 'obs_sort_agreement', latest: 'obs_sort_latest', recent: 'obt_order_done', oldest: 'obn_said_oldest', newest: 'obs_sort_newest', most: 'obs_sort_most' };
let _obnSort = { open: 'late', later: 'soon', done: 'recent', prop: 'oldest' };
function obnSortOf(tab){ const ks = OBN_SORTS[tab] || OBN_SORTS.open, k = _obnSort[tab]; return ks.includes(k) ? k : ks[0]; }
function obnSortHtml(tab){
  const E = _obEsc, ks = OBN_SORTS[tab] || OBN_SORTS.open, now = obnSortOf(tab);
  return `<label class="obn-said obs-sort" title="${E(i18t('obs_sort_label'))}"><select data-obs-sort="${E(tab)}" aria-label="${E(i18t('obs_sort_label'))}">${ks.map(k => `<option value="${k}"${k === now ? ' selected' : ''}>${E(i18t(OBN_SORT_WORD[k]))}</option>`).join('')}</select>${typeof icon === 'function' ? icon('chevD', 'obs-sort-ic', 2) : ''}</label>`;
}
function obnRowSort(tab){
  const k = obnSortOf(tab), loc = (typeof langLocale === 'function') ? langLocale() : undefined;
  const ag = r => String((r._c && r._c.name) || r.cname || r.cid || '');
  const byAg = (a, b) => ag(a).localeCompare(ag(b), loc, { sensitivity: 'base' });
  if(tab === 'done'){ const on = r => String(r.completedAt || '');
    if(k === 'oldest') return (a, b) => on(a).localeCompare(on(b));
    if(k === 'agreement') return (a, b) => byAg(a, b) || on(b).localeCompare(on(a));
    return (a, b) => on(b).localeCompare(on(a)); }
  if(k === 'agreement') return (a, b) => byAg(a, b) || obnTwoSort(a, b);
  /* latest first; a duty with no date stays at the foot either way */
  if(k === 'latest') return (a, b) => { const da = obnDue(a), db = obnDue(b); return da == null && db == null ? 0 : da == null ? 1 : db == null ? -1 : db - da; };
  /* soonest first on Next 30 days: what is still ahead before what is already late */
  if(k === 'soon' && tab === 'open') return (a, b) => (obnIsLate(a) ? 1 : 0) - (obnIsLate(b) ? 1 : 0) || obnTwoSort(a, b);
  return obnTwoSort;
}
function obnPropSort(){
  const k = obnSortOf('prop'), age = x => (x.days == null ? -1 : x.days);
  if(k === 'newest') return (a, b) => (a.days == null ? 1e9 : a.days) - (b.days == null ? 1e9 : b.days) || b.tally.left - a.tally.left;
  if(k === 'most') return (a, b) => b.tally.left - a.tally.left || age(b) - age(a);
  return (a, b) => age(b) - age(a) || b.tally.left - a.tally.left;
}
/* the book the page last drew (Done's receipt counts its on-time ring over it) */
let _obnBookLast = [];
/* ‹ Overview let the chosen row go: the first row is not chosen again until another tab is pressed */
let _obnLetGo = false;
function obnTwoRender(host, book, projects, proposedN){
  _obnBookLast = book;
  const q = _obnQ.trim().toLowerCase();
  const hit = r => !q || [r.desc, r.cname, r.counterparty, r.cid, r.quote, r.clause].some(v => String(v || '').toLowerCase().includes(q));
  if(!['open', 'later', 'done', 'prop'].includes(_obnTab)) _obnTab = 'open';
  const inTab = k => book.filter(r => obnTwoTabOf(r) === k);
  const counts = { open: inTab('open').length, later: inTab('later').length, done: inTab('done').length };
  const tabRows = inTab(_obnTab);
  ['who', 'cid', 'st', 'rem'].forEach(k => { if(!obnChipChoices(k, tabRows).includes(_obnF[k])) _obnF[k] = 'all'; });
  const rows = tabRows.filter(hit).filter(obnPassF).sort(obnRowSort(_obnTab));
  const ours = rows.filter(r => r._dec || !obligationIsTheirs(r)), theirs = rows.filter(r => !r._dec && obligationIsTheirs(r));
  const lo = inTab('open').filter(r => (r._dec || !obligationIsTheirs(r)) && obnIsLate(r)).length;
  const lt = inTab('open').filter(r => !r._dec && obligationIsTheirs(r) && obnIsLate(r)).length;
  const pill = (k, w) => `<button type="button" class="obn-tab${_obnTab === k ? ' is-on' : ''}" data-obn-tab="${k}">${_obEsc(w)}</button>`;
  void pill; void counts;
  const bar = `${obnTilesHtml(book, projects, proposedN)}
    <div class="apn-bar obn-bar2r">${obnChipsHtml(tabRows)}<label class="apn-box">${typeof icon === 'function' ? icon('search', 'w-3.5 h-3.5') : ''}<input id="obn-q" type="search" autocomplete="off" placeholder="${_obEsc(i18t('obt_filter_ph'))}" value="${_obEsc(_obnQ)}"></label>
    <span class="apn-sp"></span>${obnSortHtml(_obnTab)}</div>`;
  void lo; void lt;
  /* the head's late words go (P-13: the tiles say it) */
  _obwHeadFacts = '';
  if(0) _obwHeadFacts = `<span class="obw-hf">${lo ? `<span class="obt-hf-ours">${_obEsc(i18tn('obt_hf_ours', lo, { n: lo }))}</span>` : ''}${lo && lt ? ' · ' : ''}${lt ? `<span class="obw-hf-late">${_obEsc(i18tn('obt_hf_theirs', lt, { n: lt }))}</span>` : ''}${!lo && !lt ? _obEsc(i18t('obt_hf_none')) : ''}</span>`;
  _obwHeadActs = ((typeof canEdit !== 'function') || canEdit()) ? `<button type="button" class="ui-btn obw-add-btn" data-obw-add>${typeof icon === 'function' ? icon('plus', 'w-3.5 h-3.5') : '+'}${_obEsc(i18t('ob_add_btn'))}</button>` : '';
  const title = `<div class="cun-head"><h2 class="ctf-h">${_obEsc(i18t('nav_obligations'))}</h2><span class="ctf-hf" id="page-head-facts"></span><span class="ctf-sp"></span><span id="page-head-acts" class="apn-acts"></span></div>`;
  /* ONE CALM TABLE (P-13): no sentence over it, no two columns */
  const say = `<p class="obt-say" hidden></p>`;
  void ours; void theirs;
  const cols = (_obnTab === 'done' ? `<div class="obs-th is-done" aria-hidden="true"><span>${_obEsc(i18t('obs_col_duty'))}</span><span>${_obEsc(i18t('obs_col_whose'))}</span><span>${_obEsc(i18t('obs_col_result'))}</span><span>${_obEsc(i18t('obs_col_doneby'))}</span><span>${_obEsc(i18t('obs_col_wasdue'))}</span><span>${_obEsc(i18t('obs_col_done'))}</span></div>`
    : _obnTab === 'later' ? `<div class="obs-th is-later" aria-hidden="true"><span>${_obEsc(i18t('obs_col_duty'))}</span><span>${_obEsc(i18t('obs_col_whose'))}</span><span>${_obEsc(i18t('obs_col_repeats'))}</span><span>${_obEsc(i18t('obs_col_rem'))}</span><span>${_obEsc(i18t('obs_col_due'))}</span></div>`
    : `<div class="obs-th" aria-hidden="true"><span>${_obEsc(i18t('obs_col_duty'))}</span><span>${_obEsc(i18t('obs_col_whose'))}</span><span>${_obEsc(i18t('obs_col_status'))}</span><span>${_obEsc(i18t('obs_col_rem'))}</span><span>${_obEsc(i18t('obs_col_due'))}</span><span></span></div>`)
    + (rows.map(obnTableRowHtml).join('') || `<p class="obt-none">${_obEsc(i18t(q ? 'ob_none_match_short' : 'ob_none_here'))}</p>`);
  /* A PRESS THAT ONLY CHANGES WHICH LINES SHOW REDRAWS ONLY THE LINES: the frame, the box and the panel stand; the tabs'
     words and which is lit, the sentence and the columns are written in place. A tab that comes or goes draws whole. */
  const old = host.querySelector('.obt-page'), oldList = old && old.querySelector('#obn-list');
  const tmp = document.createElement('div'); tmp.innerHTML = bar;
  const fresh = [...tmp.querySelectorAll('[data-obn-tab]')], pills = old ? [...old.querySelectorAll('.obn-bar [data-obn-tab]')] : [];
  const rowsOnly = !!(old && oldList && pills.length === fresh.length && pills.every((b, i) => b.getAttribute('data-obn-tab') === fresh[i].getAttribute('data-obn-tab')));
  let firstPaint = false;
  if(rowsOnly){
    pills.forEach((b, i) => { b.className = fresh[i].className; b.innerHTML = fresh[i].innerHTML; b.setAttribute('aria-pressed', fresh[i].getAttribute('aria-pressed') || 'false'); });
    const ch = old.querySelector('.obs-chips'), ch2 = tmp.querySelector('.obs-chips'); if(ch && ch2) ch.innerHTML = ch2.innerHTML;
    const sd = old.querySelector('.obn-said'), sd2 = tmp.querySelector('.obn-said'); if(sd && sd2) sd.replaceWith(sd2);
    const sy = old.querySelector('.obt-say'); if(sy){ const t2 = document.createElement('div'); t2.innerHTML = say; sy.replaceWith(t2.firstChild); }
    oldList.innerHTML = cols;
  } else {
    firstPaint = true;
    const qEl = document.getElementById('obn-q'), qAt = (qEl && document.activeElement === qEl) ? qEl.selectionStart : null;
    host.innerHTML = `<div class="view-enter sap-page ap-page is-ins apn-page obn-page obt-page cun-page" data-ins-page="obligations" data-ins="1">
      <div class="ap-body is-ins"><section class="ap-card apn-card" id="obn-scroll">${title}${bar}${say}
        <div class="obt-cols obs-table" id="obn-list">${cols}</div></section>
        <aside id="ins-panel" class="ins-panel" aria-label="${_obEsc(i18t('ob_panel_label'))}"></aside></div></div>`;
    if(qAt != null){ const n = document.getElementById('obn-q'); if(n){ n.focus(); try{ n.setSelectionRange(qAt, qAt); }catch(_){ globalThis.hatiQuiet?.('obligations:obnTwoRender', _);} } }
  }
  obwPaintHead();
  const byKey = new Map(book.map(r => [r._key, r]));
  if(_obnTwoPick && !byKey.has(_obnTwoPick)) _obnTwoPick = null;
  const list = host.querySelector('#obn-list');
  const idOf = t => t.getAttribute('data-ob-key');
  const paint = k => {
    const r = k ? byKey.get(k) : null;
    /* a renewal decision draws the same panel as every row (obnOnePanel → obnDecPanel; P-13 review) */
    if(r && typeof jamboOverviewHtml === 'function'){ const body = obnOnePanel(r);
      insPaintPanel(Object.assign({}, obPanelJl(), { host: 'ins-panel', seat: 'obligations', jlWord: i18t('jl_w_obligation'), item: { id: k }, head: false, body })); }
    else if(typeof jamboOverviewHtml === 'function'){
      insPaintPanel(Object.assign({}, obPanelJl(), { host: 'ins-panel', seat: 'obligations', item: { id: '' }, solo: true, head: false,
        body: `<div class="jl-words is-ov obt-five">${jamboOverviewHtml(obnTimelineFive(book), 'obt')}</div>` })); }
    const ph = document.getElementById('ins-panel'), hw = ph && ph.querySelector('[data-jl-home] .pd-tab-w');
    if(hw) hw.textContent = (r ? '‹ ' : '') + i18t('pd_tab_overview');
    if(ph) ph._jlBack = () => { if(!document.querySelector('.obt-page')) return false; if(_obnTwoPick){ _obnTwoPick = null; _obnLetGo = true; obnRepaint(); } return true; };
    if(list && typeof insMarkRow === 'function') insMarkRow(list, '[data-ins-row]', idOf, k);
  };
  /* AS DRAWN (P-13): every tab opens with its first row chosen and its panel beside it (‹ Overview lets it go) */
  if(!_obnTwoPick && !_obnLetGo && rows.length) _obnTwoPick = rows[0]._key;
  paint(_obnTwoPick);
  if(list && typeof insListWire === 'function') insListWire(list, { rowSel: '[data-ins-row]', idOf,
    onSelect: k => { _obnTwoPick = k; paint(k); },
    onOpen: k => { const r = byKey.get(k); if(r && r._dec){ if(typeof window.needsYouGo === 'function') needsYouGo('renewal', r.cid); return; } if(r) obOpenContract(r.cid, k); } });
  if(!firstPaint) return;
  /* BOUND ONCE (Deep Check R25-9): the host stands across visits, so a listener added on every full paint stepped a
     chip once per visit; the set's own x lets the set go */
  if(!host._obnChipWired){ host._obnChipWired = true;
    host.addEventListener('click', e => { if(!host.querySelector('.obt-page')) return;
      if(e.target && e.target.closest && e.target.closest('[data-obw-only-clear]')){ obwFilters().only = null; obnRender(host, { rows: true }); return; }
      const b = e.target && e.target.closest && e.target.closest('[data-obs-chip]'); if(!b) return;
      const k = b.getAttribute('data-obs-chip'), cur = obnRows().filter(r => obnTwoTabOf(r) === _obnTab), ch = obnChipChoices(k, cur);
      _obnF[k] = ch[(ch.indexOf(_obnF[k]) + 1) % ch.length] || 'all'; obnRender(host, { rows: true }); }); }
  const qi = host.querySelector('#obn-q');
  /* THE BOX IS NOT REDRAWN UNDER THE READER'S CARET: every letter moves the lines and leaves the box alone */
  if(qi) qi.addEventListener('input', () => { _obnQ = qi.value; const h = document.getElementById('content'); if(h && h.querySelector('.obt-page')) obnRender(h, { rows: true }); });
  if(typeof insWatchWidth === 'function') insWatchWidth();
  if(window.setActiveNav) setActiveNav('obligations');
}
function obnRender(host, o){
  const book = obnRows();
  const projects = obnProjects();
  if(typeof window.newLookOn === 'function' && newLookOn()) projects.sort(obnPropSort());
  const proposedN = projects.reduce((s, x) => s + x.tally.left, 0);
  const lateN = book.filter(r => obnTabOf(r, 'late')).length;
  const open = book.filter(r => obnTabOf(r, 'open')).length;
  if(_obnTab === 'prop' && !projects.length) _obnTab = 'open';
  /* AS DRAWN (P-13): Proposals opens with its first agreement chosen, its duties in the panel (‹ Overview lets it go) */
  if(_obnTab === 'prop' && !_obnPick && !_obnLetGo && projects.length) _obnPick = projects[0].c.id;
  /* the new look's two columns (owner's pick, 19 Nov 2026); Proposed keeps its project list below */
  if(_obnTab !== 'prop') return obnTwoRender(host, book, projects, proposedN);
  const q = _obnQ.trim().toLowerCase();
  /* ONE PREDICATE for the pills and the list, so a pill's number and its list agree */
  const pass = r => obnTabOf(r, _obnTab === 'late' ? 'late' : _obnState)
    && (_obnWho === 'all' || obnTabOf(r, _obnWho))
    && (!q || [r.desc, r.cname, r.counterparty, r.cid, r.quote].some(v => String(v || '').toLowerCase().includes(q)));
  const rows = _obnTab === 'prop' ? [] : book.filter(pass).sort(obByWhen);
  const pages = obnPageCount(rows.length, _obnPer);
  if(_obnPage > pages) _obnPage = pages;
  const shown = rows.slice((_obnPage - 1) * _obnPer, _obnPage * _obnPer);
  if(typeof window.newLookOn === 'function' && newLookOn()){ const keep = projects.filter(obnPropPass); projects.length = 0; keep.forEach(x => projects.push(x)); }
  const projPages = obnPageCount(projects.length, _obnPer);
  if(_obnPropPage > projPages) _obnPropPage = projPages;
  const projShown = projects.slice((_obnPropPage - 1) * _obnPer, _obnPropPage * _obnPer);
  /* THREE PILLS (as drawn): what is late, what is tracked, what Jambo proposes — each its own count, said once */
  const pill = (k, w, extra) => `<button type="button" class="obn-tab${_obnTab === k ? ' is-on' : ''}${extra || ''}" data-obn-tab="${k}">${_obEsc(w)}</button>`;
  /* the Proposals tab stands under the same four tiles (P-13) */
  void pill;
  const bar = `${obnTilesHtml(book, projects, proposedN)}
  <div class="apn-bar obn-bar2r">
    <label class="apn-box"${_obnTab === 'prop' ? ' hidden' : ''}>${typeof icon === 'function' ? icon('search', 'w-3.5 h-3.5') : ''}<input id="obn-q" type="search" autocomplete="off" placeholder="${_obEsc(i18t('lh_filter_ph'))}" value="${_obEsc(_obnQ)}"></label>
    ${_obnTab === 'prop' ? '' : `<select id="obn-who" class="obn-sel" aria-label="${_obEsc(i18t('obn_who_label'))}">${[['all', 'obn_who_all'], ['ours', 'obn_tab_ours'], ['theirs', 'obn_tab_theirs']].map(([k, w]) => `<option value="${k}"${_obnWho === k ? ' selected' : ''}>${_obEsc(i18t(w))}</option>`).join('')}</select>
    <select id="obn-state" class="obn-sel" aria-label="${_obEsc(i18t('obn_state_label'))}">${[['open', 'obn_s_due'], ['done', 'obn_tab_done']].map(([k, w]) => `<option value="${k}"${_obnState === k ? ' selected' : ''}>${_obEsc(i18t(w))}</option>`).join('')}</select>`}
    ${_obnTab === 'prop' && typeof window.newLookOn === 'function' && newLookOn() ? obnPropChipsHtml(obnProjects()) : ''}
    <span class="apn-sp"></span>
    ${_obnTab === 'prop' && typeof window.newLookOn === 'function' && newLookOn() ? obnSortHtml('prop') : `<span class="obn-said">${_obEsc(_obnTab === 'prop' ? i18t('obn_said_prop', { n: proposedN, m: projects.length }) : i18t('obn_said_track', { n: open, l: lateN }))}</span>`}</div>`;
  const C = obnCols(_obnTab === 'prop');
  const body = _obnTab === 'prop'
    ? (projShown.map(obnProjRowHtml).join('') || `<tr><td colspan="${C.n}" class="obn-none">${_obEsc(i18t('obd_none_here'))}</td></tr>`)
    : (shown.map(r => obnRowHtml(r, C.keys)).join('') || `<tr><td colspan="${C.n}" class="obn-none">${_obEsc(i18t(q ? 'ob_none_match_short' : 'ob_none_here'))}</td></tr>`);
  const table = _obnTab === 'prop'
    ? `<table class="apn-table obn-table is-proj" data-list-seat="${C.seat}">${C.colg}
       ${C.th}<tbody id="obn-body">${body}</tbody></table>`
    : `<table class="apn-table obn-table is-two-line" data-list-seat="${C.seat}">${C.colg}
       ${C.th}<tbody id="obn-body">${body}</tbody></table>`;
  /* ONE COUNT (the harmony review, owner's yes 9 Nov 2026): the title's facts lead with what is late */
  const late = lateN;
  _obwHeadFacts = `<span class="obw-hf">${late ? `<span class="obw-hf-late">${_obEsc(i18t('obn_head_late_lead', { n: late }))}</span> ` : ''}${_obEsc(i18t('obn_head_open', { n: open }))}${proposedN ? ` · ${_obEsc(i18t('obn_head_prop', { n: proposedN }))}` : ''}</span>`;
  /* the head's words go on Proposals too (P-13 as drawn: the tiles say it) */
  if(typeof window.newLookOn === 'function' && newLookOn()) _obwHeadFacts = '';
  _obwHeadActs = ((typeof canEdit !== 'function') || canEdit()) ? `<button type="button" class="ui-btn obw-add-btn" data-obw-add>${typeof icon === 'function' ? icon('plus', 'w-3.5 h-3.5') : '+'}${_obEsc(i18t('ob_add_btn'))}</button>` : '';
  const title = `<div class="cun-head"><h2 class="ctf-h">${_obEsc(i18t('nav_obligations'))}</h2><span class="ctf-hf" id="page-head-facts"></span><span class="ctf-sp"></span><span id="page-head-acts" class="apn-acts"></span></div>`;
  /* P-13, as drawn: Proposals draws no pager foot while every agreement fits on one page */
  const pager = _obnTab === 'prop' && projects.length <= _obnPer ? ''
    : _obnTab === 'prop'
    ? obnPagerHtml(projects.length, _obnPropPage, _obnPer, i18tn('obn_w_ag', projects.length, { n: projects.length }))
    : obnPagerHtml(rows.length, _obnPage, _obnPer, i18tn('obn_w_duty', rows.length, { n: rows.length }));
  const pillKeys = [lateN || _obnTab === 'late' ? 'late' : '', 'open', projects.length ? 'prop' : ''].filter(Boolean);
  const pills = host.querySelectorAll('[data-obn-tab]');
  const rowsOnly = !!(o && o.rows) && _obnTab !== 'prop' && !!host.querySelector('table.obn-table.is-two-line #obn-body')
    && !!host.querySelector('.obn-page .obn-pager') && !!host.querySelector('.obn-said')
    && pills.length === pillKeys.length && [...pills].every((b, i) => b.getAttribute('data-obn-tab') === pillKeys[i]);
  const qEl = (typeof document !== 'undefined') ? document.getElementById('obn-q') : null;
  const qAt = (qEl && document.activeElement === qEl) ? qEl.selectionStart : null;
  if(rowsOnly){
    const tmp = document.createElement('div');
    tmp.innerHTML = bar + pager;
    const fresh = tmp.querySelectorAll('[data-obn-tab]');
    pills.forEach((b, i) => { const f = fresh[i]; if(!f) return; b.className = f.className; b.textContent = f.textContent; });
    const said = host.querySelector('.obn-said'), said2 = tmp.querySelector('.obn-said'); if(said && said2) said.textContent = said2.textContent;
    const pg0 = host.querySelector('.obn-page .obn-pager'), pg1 = tmp.querySelector('.obn-pager'); if(pg0 && pg1) pg0.replaceWith(pg1);
    /* the columns may have stepped aside or come back (listCols): the heads and widths follow the rows */
    const tbl = host.querySelector('table.obn-table.is-two-line'), t2 = document.createElement('table'); t2.innerHTML = C.colg + C.th;
    ['colgroup', 'thead'].forEach(tag => { const a = tbl && tbl.querySelector(':scope > ' + tag), b = t2.querySelector(':scope > ' + tag); if(a && b) a.replaceWith(b); });
    host.querySelector('#obn-body').innerHTML = body;
  } else {
    host.innerHTML = `<div class="view-enter sap-page ap-page is-ins apn-page obn-page cun-page" data-ins-page="obligations" data-ins="1">
    <div class="ap-body is-ins"><section class="ap-card apn-card" id="obn-scroll">${title}${bar}<div class="obn-list" id="obn-list">${table}</div>${pager}</section><aside id="ins-panel" class="ins-panel" aria-label="${_obEsc(i18t('ob_panel_label'))}"></aside></div></div>`;
    /* the fallback replaced the box with everything else: put the caret back so no letter is lost */
    if(qAt != null){ const n = document.getElementById('obn-q'); if(n){ n.focus(); try{ n.setSelectionRange(qAt, qAt); }catch(_){ globalThis.hatiQuiet?.('obligations:obnRender (1)', _);} } }
  }
  obwPaintHead();
  if(_obnTab === 'prop'){ obnProjPanel(projects); }
  else {
    const byKey = new Map(book.map(r => [r._key, r]));
    const paint = k => { const r = byKey.get(k); _obwPanelKey = k;
      if(r && r._dec){ obPaintDecision(r); return; }
      const hit = r ? obLocate(k) : null;
      obPaintPanel('ins-panel', hit ? hit.o : null, hit ? hit.c : null, hit ? hit.i : -1, 'page', i18t('ob_panel_none')); };
    const tb = host.querySelector('#obn-body');
    const idOf = t => t.getAttribute('data-ob-key');
    const keys = shown.map(r => r._key);
    const id = typeof insPick === 'function' ? insPick('obligations', keys, { none: true }) : null;
    if(tb && typeof insMarkRow === 'function') insMarkRow(tb, '[data-ins-row]', idOf, id);
    /* the panel stays as it stands while the rows move, unless the row it is about has gone */
    if(!rowsOnly || id !== _obwPanelKey) paint(id);
    if(tb && typeof insListWire === 'function') insListWire(tb, { rowSel: '[data-ins-row]', idOf,
      onSelect: k => { insSelect('obligations', k); insMarkRow(tb, '[data-ins-row]', idOf, k); paint(k); },
      onOpen: k => { const r = byKey.get(k); if(r && r._dec){ if(typeof window.needsYouGo === 'function') needsYouGo('renewal', r.cid); return; } if(r) obOpenContract(r.cid, k); } });
  }
  const sel = (id2, set, rows) => { const s = host.querySelector(id2); if(s) s.addEventListener('change', () => { set(s.value); obnRender(host, rows ? { rows: true } : undefined); }); };
  /* the foot is new on every paint, so its page-size list is wired every time */
  sel('#obn-per', v => { _obnPer = Number(v) || 20; _obnPage = 1; _obnPropPage = 1; });
  if(typeof selectMenuSweep === 'function') try{ selectMenuSweep(host); }catch(_){ globalThis.hatiQuiet?.('obligations:obnRender (2)', _);}
  if(rowsOnly) return;
  const qi = host.querySelector('#obn-q');
  /* THE BOX IS NOT REDRAWN UNDER THE READER'S CARET: every letter moves the rows and leaves the box alone */
  if(qi) qi.addEventListener('input', () => { _obnQ = qi.value; _obnPage = 1; obnRender(host, { rows: true }); });
  sel('#obn-who', v => { _obnWho = v; _obnPage = 1; }, true);
  sel('#obn-state', v => { _obnState = v; _obnPage = 1; }, true);
  if(typeof insWatchWidth === 'function') insWatchWidth();
  if(window.setActiveNav) setActiveNav('obligations');
}
/* THE ONE WRITER AN ADD GOES THROUGH, wherever the reader is standing: the desk on a contract's own tab
   and the project list on this page both call it, so an obligation is minted in one place only. */
function obAddFound(c, o, whose){
  if(!c || !o || obligationAlreadyOn(c, o)) return false;
  c.obligations = c.obligations || [];
  const rec = { id: 'ob_' + Math.random().toString(36).slice(2, 8), desc: o.desc, due: o.due || '', recurring: o.recurring || 'none',
    assignee: '', status: 'open', quote: o.quote || '', party: whose === 'them' ? 'theirs' : 'ours' };
  /* THE DAY JAMBO READ IT FROM THE PAPER (owner, 21 Nov 2026: "Build the records"): the contract's arrival reading, else
     today — the side panel's timeline says "Read from § N by Jambo · <day>" */
  rec.readAt = String((c.triage && c.triage.at) || new Date().toISOString()).slice(0, 10);
  if(Number(o.amount) > 0) rec.amount = Number(o.amount);
  if(o.doc === true) rec.doc = {};
  if(o.clause) rec.clause = String(o.clause).slice(0, 20);
  c.obligations.push(rec);
  obReviewMark(c, o, 'added');
  return true;
}
function obnRepaint(){ const h = document.getElementById('content'); if(h && h.querySelector('.obn-page')) obnRender(h); }
function obnFindOf(cid, i){
  const c = window.getContract ? getContract(cid) : null; if(!c) return null;
  const held = (typeof window.triageHeldObligations === 'function') ? window.triageHeldObligations(c) : [];
  const o = held[Number(i)];
  return o ? { c, o } : null;
}
if(typeof document !== 'undefined' && !document._obnWired){ document._obnWired = true;
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if(!t) return;
    const tab = t.closest('[data-obn-tab]');
    /* Later's set chip "Due: after 30 days ×": its × goes back to Next 30 days (its own mark, so it is never counted a tab) */
    const tgo = t.closest('[data-obn-tabgo]');
    if(tgo){ e.preventDefault(); _obnTab = tgo.getAttribute('data-obn-tabgo'); _obnPage = 1; _obnTwoPick = null; _obnLetGo = false; const h = document.getElementById('content'); if(h && h.querySelector('.obn-page')) obnRender(h, { rows: true }); return; }
    if(tab){ e.preventDefault(); _obnTab = tab.getAttribute('data-obn-tab'); _obnPage = 1; _obnTwoPick = null; _obnLetGo = false; const h = document.getElementById('content'); if(h && h.querySelector('.obn-page')) obnRender(h, { rows: true }); return; }
    const pg = t.closest('[data-obn-page]');
    if(pg){ e.preventDefault(); const n = Number(pg.getAttribute('data-obn-page')) || 1;
      if(_obnTab === 'prop') _obnPropPage = Math.max(1, n); else _obnPage = Math.max(1, n);
      obnRepaint(); const s = document.getElementById('obn-scroll'); if(s) s.scrollTop = 0; const sl = document.getElementById('obn-list'); if(sl) sl.scrollTop = 0; return; }
    const wh = t.closest('[data-obn-whose]');
    if(wh){ e.preventDefault(); const hit = obnFindOf(wh.getAttribute('data-cid'), wh.getAttribute('data-i'));
      if(hit) _obnWhose[obnWhoseKey(hit.c, hit.o)] = wh.getAttribute('data-obn-whose');
      obnRepaint(); return; }
    const sk = t.closest('[data-obn-skip]'), un = t.closest('[data-obn-unskip]');
    if(sk || un){ e.preventDefault(); const b = sk || un; const hit = obnFindOf(b.getAttribute('data-cid'), b.getAttribute('data-i'));
      if(hit){ obReviewMark(hit.c, hit.o, sk ? 'skipped' : null); persist(hit.c); obligationSurfacesChanged(); }
      obnRepaint(); return; }
    /* NO MASS ADD (owner, 23 Nov 2026): the agreement's Duties page, where each duty is added or skipped on its own */
    const dc = t.closest('[data-obn-decide]');
    if(dc){ e.preventDefault(); dutiesGo(dc.getAttribute('data-obn-decide')); return; }
    const om = t.closest('[data-obt-more]');
    if(om){ e.preventDefault(); const k = om.getAttribute('data-obt-more'); _obnColAll[k] = true; obnRepaint(); return; }
    const opk = t.closest('[data-obt-pick]');
    if(opk){ e.preventDefault(); _obnTwoPick = opk.getAttribute('data-obt-pick'); obnRepaint(); return; }
    const osh = t.closest('.obt-one [data-ob-show]');
    if(osh){ e.preventDefault(); const one = osh.closest('[data-obt-one]'); const k = one && one.getAttribute('data-obt-one');
      const hit = k && typeof obLocate === 'function' ? obLocate(k) : null;
      if(hit) obligationShowInContract(hit.c.id, hit.o.quote || ''); return; }
    const oct = t.closest('[data-obt-contact]');
    if(oct){ e.preventDefault(); const nm = oct.getAttribute('data-obt-contact'); if(typeof partyContactsOpen === 'function') partyContactsOpen(typeof cuKeyOf === 'function' ? cuKeyOf(nm) : nm, { add: true }); return; }
    const opp = t.closest('[data-obt-paper]');
    if(opp){ e.preventDefault(); obOpenContract(opp.getAttribute('data-obt-paper'), opp.getAttribute('data-key')); return; }
    const lt = t.closest('[data-obn-lgtab]');
    if(lt){ e.preventDefault(); _obnLgTab = lt.getAttribute('data-obn-lgtab'); obnRepaint(); return; }
    const po = t.closest('[data-obn-pickopen]');
    if(po){ e.preventDefault(); const id = po.getAttribute('data-obn-pickopen'); _obnPick = id; _obnLgTab = 'todo'; obnRepaint();
      const r = document.querySelector(`.obn-page [data-obn-ag="${(window.CSS && CSS.escape) ? CSS.escape(id) : id}"]`); if(r && r.scrollIntoView) r.scrollIntoView({ block: 'nearest' }); return; }
    if(t.closest('[data-obn-look]')){ e.preventDefault(); obwAddOpen('find'); return; }
    const ask = t.closest('[data-obn-ask]');
    if(ask){ e.preventDefault(); const c = window.getContract ? getContract(ask.getAttribute('data-obn-ask')) : null; const q = document.getElementById('jl-q');
      /* a person's press FILLS the box and spends nothing; sending it is theirs */
      if(q && c){ q.value = i18t('obn_lg_ask_q', { name: c.name || c.id }); q.dispatchEvent(new Event('input', { bubbles: true })); try{ q.focus({ preventScroll: true }); q.setSelectionRange(q.value.length, q.value.length); }catch(_){ globalThis.hatiQuiet?.('obligations:load (2)', _); } }
      return; }
    const pk = t.closest('[data-obn-pick]');
    if(pk && !t.closest('button:not([data-obn-pick])')){ e.preventDefault(); const id = pk.getAttribute('data-obn-pick');
      if(_obnPick !== id){ _obnPick = id; _obnLgTab = 'todo'; obnRepaint(); }
      return; }
    const pp = t.closest('[data-obn-paper]'); if(pp){ e.preventDefault(); if(typeof roomHomeLand === 'function') roomHomeLand(pp.getAttribute('data-obn-paper')); return; }
    const go = t.closest('[data-obn-go]'); if(!go) return;
    e.preventDefault(); e.stopPropagation();
    const k = go.getAttribute('data-obn-go'), cid = go.getAttribute('data-cid');
    const c = window.getContract ? getContract(cid) : null;
    if(k === 'decide'){ if(typeof window.needsYouGo === 'function') needsYouGo('renewal', cid); return; }
    if(k === 'chase'){ Promise.resolve(obligationChase(cid, go.getAttribute('data-ob'))).catch(err => globalThis.hatiQuiet?.('obligations:load (3)', err)); return; }
    if(k === 'done' && c){ openObligationDone(c, Number(go.getAttribute('data-i'))); return; }
    obOpenContract(cid, go.getAttribute('data-key'));
  }, true);
}
Object.assign(window,{obPriceSteps,renewalNoticeOf,obChaseFirm,obChaseShutKey,dutyDateHint,dutyReadOf,dutyPastSay,dutyTopicOf,dutyWatchOf,dutyProofSay,dutiesReadAgain,obdFaceFor,obdFaceHtml,dutiesOpen,dutiesGo,dutiesFound,openDutiesPage,contractRenewsItself,obligationReminderDay,obPanelFive,obDecisionFive, obligationIsDoc,obligationDocUntil,obligationDocFile,obligationDocState,
  OB_DOC_SOON_DAYS,contractDocuments,contractDocsLapsed,contractDocsMissing,
  obligationAfter,obligationPrev,obligationBlocked,obligationLateNow,obligationOnHold,obligationWaits,obligationLateOf,obligationChain,obligationChains,obligationStepNo,obligationRoll,
  obligationAlreadyOn,obligationRequireDoc,obFindBusy,obFinding,OB_FIND_DOORS,obligationAmount,obligationHasAmount,obligationBandTotal,obligationMoneyVisible,obligationMoneyText,
  OB_WEEKS_SHOWN,obWeekKeyOf,obWeekGroups,obWeekRange,obWeekSaid,obWeekDay,obThisMonday,obwWeekOpen,obwWeekToggle,obwWeeksAll,
  obwWeekShut,obWeekFolds,OBW_DEC_KEY,obwDecisions,obwFinds,obwFindRows,obPossessive,obwFindsRowHtml,obwRowPrivate,obWeekSub,obWeekOneWho,obWeekMoneyHtml,obwRowAvHtml,obwLine2,obwRowActHtml,obwWeekRowHtml,obwRowAct,
  obYourWeek,obYourWeekSentence,obYourWeekOffer,obYourWeekSay,obYourWeekFacts,obwAddOpen,obPaintDecision,obPanelJl,obnRender,obAddFound,obnRepaint,obnProjects,obnProjRowHtml,obnProjPanel,obWhoseBtn,obnTwoRender,obnTimelineFive,obnOnePanel,obnLineHtml,obnColHtml,obnTwoTabOf,obnTwoSay,obnRemWord,obnNobody,obnTheirAddress,obTheirRemindTo,obnWhenWord,obnIsLate,obnIsHeld,obnOnHold,OBN_COL_SHOWN,obnFiveOf,obnLgHtml,obnQuoteHtml,OBN_LIMIT_RE,obnPagerHtml,obnPageCount,obnWhenChip,obnStreamHtml,obnStreamTone,obnStatus,obnRingHtml,obnBarHtml,obnSidesOf,obnSideParts,obnSideSay,OBN_SIDE_TONE,obnWhoseNow,obnReadyOf,remindTheirsCfg,saveRemindTheirsCfg,REMIND_THEIRS_DEFAULT,obRemindPageOn,obRemindOpen,obRemindHtml,obRemindPaint,obRemindSend,obRemindSeed,obRemindPeople,obRemindLetter,obnRowHtml,obnTabOf,obnRows,
  OB_WINDOWS,OB_WIN_ORDER,obligationWindow,obWinTone,obDay,obligationRelWords,obInitials,obShortName,obRepeatsWord,obDocSay,
  obligationDueSay,obWhoCellHtml,obAmountCellHtml,obligationReminderLine,obAvHtml,obwHomeSum,obMoneyWords,obPageLine2,obligationFactsLine,obligationStatusSay,
  obligationReminderSay,obligationHistory,obligationStampHistory,obHistoryHtml,obChainSectionHtml,obDocSectionHtml,obWordingSectionHtml,
  obligationShowInContract,obKeyOf,obLocate,obPanelActs,obligationRemove,obOpenContract,obPanelOpts,obPaintPanel,obListHtml,obTableHtml,
  OBW_VIEWS,OBW_CHIPS,obwPlace,obwPlacePut,obwBook,obwPass,obwPaintHead,renderObligationsInspector,OBT_VIEWS,obtView,obtRowsOf,obtPass,obReportHtml,roomObligationsInspector,
  OBLIG_RECUR,obRecurLabel,OBLIG_BANDS,OBLIG_TEXT_MIN,OB_NOTE_MAX,OBW_WHOSE,OBW_STATE,OBW_SIDE,OBW_DUE,obwFilters,obwNarrowing,obwOnly,obwOnlyChipHtml,obOpenOnPage,obwPaintContract,obwOneEnd,obwRows,obwGoFiltered,obligationsDoorCount,renderObligationsList,obwRepaint,obligationSeriesOpenAt,obligationChase,obligationNextDue,obligationSeriesId,obligationNextInstance,obligationMarkDone,obligationClearDone,obligationOnTime,obligationsReadStamp,openObligationDone,obligationReminderTo,obligationOwnerTo,obligationIsMine,obligationRemindsMe,obligationBand,obligationTabState,roomObligationsHtml,roomPaintObligations,OBLIG_PARTY,obligationParty,obligationIsTheirs,obligationOwner,obligationsOurs,obligationsTheirs,findObligation,toggleObligation,toggleObligationById,openObligations,dateOnly,isoDay,renewalDecisionDate,RENEWAL_WINDOW_DAYS,renewalWindow,renewalInForce,obligationDue,obligationSurfacesChanged,obState,RENEWAL_ANSWERS,renewalQuestionOf,renewalDecisionOf,renewalRecordedOf,renewalDecisionStale,renewalDecided,RENEWAL_PAPER_KINDS,renewalNextStep,renewalNoticeTo,contractObligations,allObligations,overdueObligationCount,renewalDecisionsDue,heuristicObligations,obligationsText,extractObligations,renderObligationsSection,openObligationForm,runFindObligations,openObligationsReview,OB_KINDS,OB_WHOSE,obKindOf,obWhoseOf,obReviewOf,obReviewMark,obReviewDecision,obReviewTally,obReviewWaiting,obKindSplitText,obFindWord,obwFindN});
