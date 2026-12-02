/* ============================================================
   THE BOOK'S NUMBERS — ONE DEFINITION EACH, EVERY PAGE AND JAMBO (owner, 2 Dec 2026: "lets fix this issue once and
   for all"; the fix brief's #5, and "her Board says 27 things need her, while her Contracts page says Need you 0")
   ============================================================
   The owner's picks, 2 Dec 2026:
     · the book splits four ways that add up to its total: Drafting · In review · Live · Ended
       ("Drafting · In review · Live · Ended");
     · In review is a paper sent out or being negotiated, never a draft ("Split: Drafting · In review");
     · Ended is signed and past its end date — a self-renewing contract rolls on; declined and archived are their own
       words, never "ended" ("Past end date only");
     · Needs you counts THINGS, everywhere ("Things, everywhere") — that reading is js/views/counter.js's ndRead, not
       here, because it is a person's work and not a fact of the book.

   WRITTEN DEFINITIONS (what every count asks; nothing else counts these):
     IN THE BOOK  an agreement the reader can see: not archived, not declined, not an amendment (an amendment is part
                  of its agreement), not a working file of the other side's paper (it takes a number when filed).
     LIVE         in the book, signed or executed by any store, not past its end as amended (contractIsLive / the
                  server's srvContractIsLive — the end, the renewal and the notice are theirs).
     ENDED        in the book, executed, not live.
     IN REVIEW    in the book, not executed, status Under Review.
     DRAFTING     in the book, not executed, anything else (a Draft).
     ENDING       live, its end as amended (effectiveExpiry) between today and BOOK_ENDING_DAYS ahead.
     TOTAL        everything in the book = drafting + review + live + ended.

   BOTH HOSTS READ THIS FILE. The host hands in what differs between them (`o`): `live(c)` (contractIsLive /
   srvContractIsLive), `endOf(c)` (effectiveExpiry / effExpiryReader) and `daysTo(iso)` (daysUntil / the workspace's
   day). Reading writes nothing.
   ============================================================ */

const BOOK_ENDING_DAYS = 90;
const BOOK_STAGES = ['drafting', 'review', 'live', 'ended'];

const _bkExecuted = c => !!(c && (c.status === 'Signed' || c.hash || (c.execution && c.execution.at)));
/* js/outside.js's contractIsWorkingFile, word for word (this file is loaded before it on neither host's terms) */
const _bkWorking = c => !!(c && /^RL-\d+$/i.test(String(c.id == null ? '' : c.id)) && !c.contractNo);

/* in the book: an agreement the reader can see that is neither put away nor turned down */
function bookIn(c){
  return !!c && !c.archived && !c.parentId && c.status !== 'Declined' && !_bkWorking(c);
}
/* the one stage of an agreement in the book: 'drafting' | 'review' | 'live' | 'ended'; null outside the book */
function bookStageOf(c, o){
  if (!bookIn(c)) return null;
  const live = o && typeof o.live === 'function' ? !!o.live(c) : _bkExecuted(c);
  if (live) return 'live';
  if (_bkExecuted(c)) return 'ended';
  return (c.status === 'Under Review' || c.status === 'In Review') ? 'review' : 'drafting';
}
/* live, and its end as amended falls within `days` from today (0 = today) */
function bookEndingWithin(c, days, o){
  if (bookStageOf(c, o) !== 'live') return false;
  const end = o && typeof o.endOf === 'function' ? o.endOf(c) : (c.expiry || null);
  if (!end) return false;
  const d = o && typeof o.daysTo === 'function' ? o.daysTo(end) : null;
  return d != null && isFinite(d) && d >= 0 && d <= (days == null ? BOOK_ENDING_DAYS : days);
}
/* every count at once, with the ids behind each (the number on a door is the list behind it) */
function bookFigures(cs, o){
  const out = { total: 0, drafting: 0, review: 0, live: 0, ended: 0, ending: 0,
    ids: { total: [], drafting: [], review: [], live: [], ended: [], ending: [] } };
  for (const c of (Array.isArray(cs) ? cs : [])){
    const st = bookStageOf(c, o); if (!st) continue;
    out.total++; out.ids.total.push(c.id);
    out[st]++; out.ids[st].push(c.id);
    if (st === 'live' && bookEndingWithin(c, BOOK_ENDING_DAYS, o)){ out.ending++; out.ids.ending.push(c.id); }
  }
  return out;
}

/* THE BROWSER'S OWN READERS (live, the end as amended, the day), read through window when this file runs in a page; the
   server hands in its own (srvBookOpts in server/server.js). Where a reader is not on the stage, its own rule stands in. */
function bookBrowserOpts(){
  const W = (typeof window !== 'undefined') ? window : {};
  const endOf = c => (typeof W.effectiveExpiry === 'function' ? W.effectiveExpiry(c) : null) || c.expiry || (c.metadata && c.metadata.expiryDate) || null;
  const daysTo = iso => typeof W.daysUntil === 'function' ? W.daysUntil(iso)
    : Math.ceil((new Date(String(iso).slice(0, 10) + 'T00:00:00') - Date.now()) / 86400000);
  return {
    live: c => typeof W.contractIsLive === 'function' ? !!W.contractIsLive(c)
      : typeof W.contractExpired === 'function' ? _bkExecuted(c) && !W.contractExpired(Object.assign({}, c, { status: 'Signed' }))
      /* neither reader on the stage: executed and not past its end */
      : _bkExecuted(c) && !(() => { const e = endOf(c), d = e ? daysTo(e) : null; return d != null && d < 0; })(),
    endOf, daysTo
  };
}
const bookCountHere = cs => bookFigures(cs, bookBrowserOpts());
const bookStageHere = c => bookStageOf(c, bookBrowserOpts());

const BOOK_COUNT_API = { BOOK_ENDING_DAYS, BOOK_STAGES, bookIn, bookStageOf, bookEndingWithin, bookFigures, bookBrowserOpts, bookCountHere, bookStageHere };
if (typeof module !== 'undefined' && module.exports) module.exports = BOOK_COUNT_API;
if (typeof window !== 'undefined') Object.assign(window, BOOK_COUNT_API);
