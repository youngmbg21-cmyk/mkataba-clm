/* ============================================================
   THE STANDARDS PAGE'S OWN READINGS (owner-approved design, 9 Sep 2026)
   ============================================================
   Three questions the Our standards page asks and nothing answered before:

     · what STANCE does a clause carry — required or preferred — so the closed
       row can say it without opening anything (owner's ruling 1);
     · what would a FIRST playbook look like for a workspace that has none,
       read off the contracts that company has already signed (idea 21);
     · what do the rounds we have SETTLED this quarter say our standards should
       be (idea 20).

   A READING WITH NO VIEW, on the shelf js/precedent.js and js/payterms.js
   already sit on: it annotates nothing, writes nothing, and asks the three
   files it needs through `typeof` so a stage without them answers honestly
   rather than confidently. THERE IS NO ROUTE AND THERE MUST NEVER BE ONE —
   what a company signs and where it settles is that workspace's own business,
   and every figure here is counted in the browser off `state.contracts`, the
   caller's already-scoped bootstrap.

   COUNTING, NOT MODELLING. No model is asked anything by this file. Every
   number can be opened to the contracts or rounds it was read from, which is
   the whole reason a person can be asked to trust it. */

/* A quarter. The window idea 20 reads, and it is a WINDOW rather than a
   cadence: a proposal to move a standing position should rest on how the
   company is behaving now, not on something it did two years ago. */
const STD_WINDOW_DAYS = 92;
/* The same floor js/precedent.js already uses, for the same reason: a figure
   settled once is an anecdote. Asked of the WINDOW, so a subject argued twice
   this quarter is not proposed — which is correct, and is why a young
   workspace sees nothing here rather than a proposal built on two rounds. */
const STD_MIN_ROUNDS = (typeof PRECEDENT_MIN === 'number') ? PRECEDENT_MIN : 3;
/* Idea 21's own floor: how many signed contracts must carry a fact before the
   commonest value is worth calling a pattern. */
const STD_DRAFT_MIN = 3;
/* And how much of a majority. Below this the book does not agree with itself,
   and the honest answer is to propose nothing rather than pick a winner. */
const STD_DRAFT_SHARE = 0.5;

const _stdLib = () => (typeof clauseLibrary === 'function') ? (clauseLibrary() || []) : [];
const _stdPb = () => {
  if (typeof playbook === 'function') { try { return playbook() || {}; } catch (_) { globalThis.hatiQuiet?.('standards:_stdPb', _); /* no state */ } }
  return (typeof DEFAULT_PLAYBOOK === 'object' && DEFAULT_PLAYBOOK) || {};
};
const _stdBase = () => {
  const pb = _stdPb();
  return pb._default || ((typeof DEFAULT_PLAYBOOK === 'object' && DEFAULT_PLAYBOOK) || {})._default || {};
};
const _stdSame = (a, b) => String(a == null ? '' : a).trim().toLowerCase()
  === String(b == null ? '' : b).trim().toLowerCase();

/* ---- 1 · THE STANCE A CLAUSE CARRIES -------------------------------------
   Owner's ruling: the closed row shows Required or Preferred, which today
   lives on the Negotiation playbook tab.

   READ EVERY TIME IT IS DRAWN, NEVER STORED. That was the whole condition on
   showing it here: one fact drawn in two places is the thing that drifts, and
   a reading cannot drift from its own source.

   THE BASELINE IS WHAT IT REPORTS WHERE THERE IS ONE, and that is the only
   honest single answer. A stance is per contract TYPE — a liability cap is
   preferred on supply paper and required on services — so there is no one
   stance for a clause. What IS true of every contract is the _default block,
   so that is the chip; where a type is stricter the row says so on its hover
   rather than over-stating in a word. A RANGE counts as a preference with an
   outer limit, which is what a range is.

   WHERE THERE IS NO BASELINE AT ALL the answer is `scope:'some'` rather than
   silence — see the note at that branch — and a clause no type mentions
   returns null and the row draws nothing. */
const STD_STANCE_RANK = { forbidden: 3, required: 3, preferred: 1 };
function stdStanceOf(cl){
  if (!cl) return null;
  const base = _stdBase();
  const hit = (list) => (Array.isArray(list) ? list : []).find(p => p
    && ((cl.id && p.clause && p.clause === cl.id) || _stdSame(p.category, cl.category)));
  const bp = hit(base.positions);
  let pos = bp ? String(bp.pos || '') : '';
  if (!pos) {
    const rg = (Array.isArray(base.ranges) ? base.ranges : [])
      .find(r => r && _stdSame(r.label, cl.category));
    if (rg) pos = 'preferred';
  }
  /* WHAT THE TYPES SAY, gathered once and read two ways below. Named by the
     type's own label, because that is what a reader will look for on the
     Negotiation playbook tab. */
  const types = [];
  const pb = _stdPb();
  for (const key of Object.keys(pb)) {
    if (key === '_default') continue;
    const t = pb[key]; if (!t) continue;
    const tp = hit(t.positions);
    if (tp && tp.pos) types.push({ key, label: t.label || key, pos: tp.pos });
  }
  /* A BASELINE IS TRUE OF EVERY CONTRACT, so it is what the chip says; a type
     that is STRICTER rides the hover rather than over-stating in one word. */
  if (pos) {
    const rank = STD_STANCE_RANK[pos] || 0;
    return { pos, scope: 'all', from: bp ? 'position' : 'range',
      types: types.filter(t => (STD_STANCE_RANK[t.pos] || 0) > rank) };
  }
  /* WITH NO BASELINE, SAYING NOTHING IS THE LEAST USEFUL HONEST ANSWER.
     Confidentiality is required on services paper and carries no baseline at
     all, so a silent row tells a reader nothing about the clause they push
     hardest on. The chip states the strongest stance any type takes and marks
     itself PARTIAL — a quieter chip, and the types named on its hover — which
     is true where a bare word would not be. */
  if (!types.length) return null;
  const strongest = types.slice().sort((a, b) =>
    (STD_STANCE_RANK[b.pos] || 0) - (STD_STANCE_RANK[a.pos] || 0)
    || (a.label < b.label ? -1 : a.label > b.label ? 1 : 0))[0];
  return { pos: strongest.pos, scope: 'some', from: 'position',
    types: types.filter(t => t.pos === strongest.pos) };
}

/* ---- 2 · WHAT THE FALLBACK SAYS, SHORT ------------------------------------
   The closed row carries the fallback as a figure where the wording carries
   one — "Fallback 45 days" is the fact a person is actually deciding against.
   READ FROM THE WORDING, never stored beside it, and precedentFigure is the
   ONE reader: it already knows "forty-five (45) days" as well as "45 days",
   which is how legal drafting and this product's own library both write a
   number. Where it can read none the row says only that a fallback exists. */
const STD_UNITS = [['days?', 'days'], ['months?', 'months'], ['years?', 'years']];
function stdFigureIn(text){
  if (typeof precedentFigure !== 'function') return null;
  for (const [re, unit] of STD_UNITS) {
    const n = precedentFigure(text, re);
    if (n != null) return { figure: n, unit };
  }
  return null;
}
function stdFallbackOf(cl){
  const t = String((cl && cl.fallback) || '').trim();
  if (!t) return null;
  return Object.assign({ text: t }, stdFigureIn(t) || { figure: null, unit: null });
}
const stdPreferredFigure = cl => stdFigureIn(String((cl && cl.preferred) || ''));

/* ---- 3 · WHAT THIS QUARTER'S SETTLED ROUNDS SAY (idea 20) ------------------
   js/precedent.js already mines settled rounds and already proposes a
   FALLBACK; this is that reading widened, not a second one beside it —
   precedentMine does the counting, PRECEDENT_MIN is the floor, and the worst
   REPEATED figure is still the line (never an average, which is a number
   nobody signed, and never the extreme, which may be the one deal everybody
   regrets).

   TWO THINGS ARE NEW AND ONLY TWO. It reads a WINDOW, and it compares the
   settled figure against the PREFERRED as well as the fallback.

   AND THE SECOND OF THOSE REVERSES A RULE THIS PRODUCT HAD WRITTEN DOWN,
   which is said out loud rather than slipped in. precedentSuggestions' own
   note reads: "THE ONLY SUGGESTION MADE IS ABOUT THE FALLBACK, never the
   preferred position. A preferred position is what the company wants; history
   cannot argue with an aspiration." That reasoning is real and is kept here in
   full. What the owner ruled against it (9 Sep 2026) is the other half: where
   a company settles at 45 in seven of nine rounds, asking for 30 is not an
   aspiration, it is a round of negotiation spent every time for a figure
   nobody gets. So the proposal is MADE — and adopting one opens the clause
   editor rather than writing, because the preferred is the wording HaTi
   drafts with and a person should read a change to it before it ships.
   precedentSuggestions itself is UNTOUCHED and still proposes fallbacks only. */
/* THE ONE READING OF "WHERE THIS SUBJECT SETTLES" — the worst figure this
   workspace has agreed to more than once. Lifted out because the quarterly
   card and the clause row's own history line both print it, and two copies of
   this arithmetic is how a card and a row come to disagree about one number.
   Null below the floor, which is what makes silence the honest default. */
function stdHeld(row, topic, min){
  if (!row || !topic || !topic.num || !topic.unit) return null;
  const settled = row.numbers.oursAccepted.concat(row.numbers.theirsAccepted)
    .filter(n => n != null && isFinite(n));
  if (settled.length < (min == null ? STD_MIN_ROUNDS : min)) return null;
  const counts = new Map();
  for (const n of settled) counts.set(n, (counts.get(n) || 0) + 1);
  const repeated = [...counts.entries()].filter(([, n]) => n > 1).map(([v]) => v);
  if (!repeated.length) return null;
  const held = (topic.dir === 'lower-is-worse') ? Math.min(...repeated) : Math.max(...repeated);
  return { figure: held, unit: topic.unit, seen: counts.get(held) || 0, settled: settled.length };
}

/* This clause's own history, for the line inside its open row. Unwindowed —
   the row is answering "where has this ever landed", not "what should change
   this quarter" — and it is the same arithmetic the card uses. */
function stdHistoryFor(cl){
  if (!cl || typeof precedentMine !== 'function' || !Array.isArray(window.PRECEDENT_TOPICS)) return null;
  const t = PRECEDENT_TOPICS.find(x => x.clause === cl.id
    || _stdSame(x.category, cl.category));
  if (!t) return null;
  let mined = null;
  try { mined = precedentMine(); } catch (_) { globalThis.hatiQuiet?.('standards:stdHistoryFor', _); return null; }
  const h = stdHeld(mined && mined[t.key], t);
  return h ? Object.assign({ key: t.key, category: t.category }, h) : null;
}

/* ---- THE ROUNDS BEHIND A STANDARD'S SETTLED FIGURE (7 Oct 2026, O-18) ----
   The same window and the same mining as stdLearned, for ONE standard: every
   settled figure, oldest first, with the contract it came from. Counting only;
   nothing is asked of a model. Null where the standard carries no figure. */
function stdRoundsFor(cl, opts = {}){
  if (!cl || typeof precedentMine !== 'function' || !Array.isArray(window.PRECEDENT_TOPICS)) return null;
  const t = PRECEDENT_TOPICS.find(x => x.clause === cl.id || _stdSame(x.category, cl.category));
  if (!t || !t.num || !t.unit) return null;
  const win = stdWindow(opts.days);
  let mined = null;
  try { mined = precedentMine({ since: win.from.toISOString() }); } catch (_) { globalThis.hatiQuiet?.('standards:stdRoundsFor', _); mined = null; }
  const row = mined && mined[t.key];
  if (!row) return null;
  const rounds = (row.settledRounds || []).slice()
    .sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
  return { key: t.key, unit: t.unit, dir: t.dir || null, rounds, contracts: (row.contracts || []).length };
}
/* A "KEEP IT AS IT IS" IS REMEMBERED (O-20): the standard carries the dated
   decision, and the proposal stays quiet until the date passes or the pattern
   gets stronger (more rounds at the figure than when it was kept). */
const STD_KEEP_DAYS = 182;
function stdKeptQuiet(cl, p){
  const k = cl && cl.learnKept;
  if (!k || !p) return false;
  const until = Date.parse(k.until || '');
  if (!isFinite(until) || until < Date.now()) return false;
  return !(Number(p.seen) > Number(k.seen || 0)) || Number(p.figure) !== Number(k.figure);
}
/* THE FIGURE IN THE WORDING, MOVED (O-19): "thirty (30) days" becomes
   "forty-five (45) days", in the wording's own style. Null where the wording
   carries no such figure, and then the clause editor is the way to change it. */
const STD_WORDS = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const STD_TENS = ['', '', 'twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
function stdNumberWords(n){
  n = Math.floor(Number(n));
  if (!isFinite(n) || n < 0 || n > 999) return null;
  if (n < 20) return STD_WORDS[n];
  if (n < 100) return STD_TENS[Math.floor(n / 10)] + (n % 10 ? '-' + STD_WORDS[n % 10] : '');
  const r = n % 100;
  return STD_WORDS[Math.floor(n / 100)] + ' hundred' + (r ? ' and ' + stdNumberWords(r) : '');
}
function stdSwapFigure(text, from, to){
  const src = String(text || '');
  if (from == null || to == null) return null;
  const fw = stdNumberWords(from), tw = stdNumberWords(to);
  if (fw) {
    const re = new RegExp('\\b' + fw.replace(/-/g, '[- ]') + '\\s*\\(\\s*' + from + '\\s*\\)', 'i');
    if (re.test(src)) return src.replace(re, m => {
      const cap = /^[A-Z]/.test(m) ? tw.charAt(0).toUpperCase() + tw.slice(1) : tw;
      return `${cap} (${to})`;
    });
  }
  const bare = new RegExp('\\b' + from + '\\b');
  return bare.test(src) ? src.replace(bare, String(to)) : null;
}
function stdWindow(days){
  const n = Number(days) > 0 ? Number(days) : STD_WINDOW_DAYS;
  const to = new Date();
  const from = new Date(to.getTime() - n * 86400000);
  return { from, to, days: n };
}
function stdLearned(opts = {}){
  if (typeof precedentMine !== 'function' || !Array.isArray(window.PRECEDENT_TOPICS))
    return null;
  const win = stdWindow(opts.days);
  let mined = null;
  try { mined = precedentMine({ since: win.from.toISOString() }); } catch (_) { globalThis.hatiQuiet?.('standards:stdLearned', _); mined = null; }
  if (!mined) return null;
  const lib = _stdLib();
  const byId = new Map(lib.map(cl => [cl.id, cl]));
  const proposals = [], holding = [];
  let rounds = 0;
  for (const t of PRECEDENT_TOPICS) {
    const row = mined[t.key];
    if (!row || !t.num || !t.unit) continue;
    rounds += row.total || 0;
    const h = stdHeld(row, t);
    if (!h) continue;
    const held = h.figure;
    const cl = byId.get(t.clause) || null;
    const fb = cl ? stdFallbackOf(cl) : null;
    const pf = cl ? stdPreferredFigure(cl) : null;
    /* WHICH LINE NEEDS MOVING, and it can be neither, one, or both. */
    const moves = [];
    if (cl && pf && pf.figure !== held) moves.push('preferred');
    if (cl && fb && fb.figure !== held) moves.push('fallback');
    const base = { key: t.key, category: t.category, clause: t.clause,
      figure: held, unit: t.unit, seen: h.seen, settled: h.settled,
      preferredFigure: pf ? pf.figure : null, fallbackFigure: fb ? fb.figure : null,
      contracts: (row.contracts || []).slice(0,
        (typeof PRECEDENT_EXAMPLES === 'number') ? PRECEDENT_EXAMPLES : 3) };
    /* A POSITION THAT IS HOLDING SAYS SO AND OFFERS NOTHING. A card where
       every row demands a decision is one people stop opening. */
    if (moves.length) proposals.push(Object.assign(base, { moves }));
    else holding.push(base);
  }
  return { window: win, rounds, proposals, holding };
}

/* ---- 4 · A FIRST PLAYBOOK, READ OFF WHAT WAS SIGNED (idea 21) -------------
   For a workspace with no standards at all, the page today is three empty tabs
   and an Add button — which is the state a new customer meets on day one, so
   it is the state that decides whether they ever set standards.

   IT READS THE RECORD, NOT THE WORDING. Every figure comes off `metadata`,
   which IS this product's reading of a contract: extracted on upload, printed
   back with the verbatim span it came from, and confirmed by a person on the
   Key terms panel. So every count here traces to a field somebody has already
   seen. Re-reading 34 agreements to derive a standard would be slower, would
   need a model, and would rest on nothing anybody had checked.

   WHAT IT THEREFORE CANNOT PROPOSE IS NAMED, NEVER GUESSED. A confidentiality
   duration and a liability cap in months are not fields the record holds, so
   they come back under `unreadable` and the screen says so. A cap or an
   omission is a FACT — the standing rule — and inventing a standard is the one
   thing this feature must never do. */
/* HOW EACH SUBJECT IS COMPARED AGAINST THE STANDARD, and it is not one
   question. `figure` lines a counted number up against the figure in the
   preferred wording. `home` asks the only question a governing law has an
   answer to — does this name our own market — because the standard there is
   the workspace's market setting rather than a number, and the product
   already publishes that reading (jxNamesHome, asked by the playbook check
   and by the risk scan). `none` is the honest answer where the record holds a
   category and the standard holds prose: nothing lines up, and the row says
   so rather than inventing a comparison.

   THE ROW USED TO SAY "nothing to compare" ON GOVERNING LAW AND THAT WAS THE
   CARD DESCRIBING ITS OWN LIMIT AS THOUGH IT WERE A FACT ABOUT THE RECORD
   (owner-reported 9 Sep 2026, pointing at the standard sitting visible eight
   rows below saying Sweden). It was worse than a wording fault: with the
   comparison missing, the card was silently dropping the strongest finding it
   could make — a Required standard that the signed book does not follow. */
const STD_DRAFT_SUBJECTS = [
  { key: 'law', category: 'Governing law', clause: 'cl-law', kind: 'text', compare: 'home',
    read: c => String((c.metadata && c.metadata.governingLaw) || '').trim() },
  { key: 'payment', category: 'Payment terms', clause: 'cl-pay', kind: 'days', compare: 'figure',
    read: c => (typeof payDays === 'function') ? payDays(c) : null },
  { key: 'term', category: 'Termination', clause: 'cl-term', kind: 'days', compare: 'figure',
    read: c => { const n = Number(c.metadata && c.metadata.noticePeriodDays);
      return isFinite(n) && n > 0 ? n : null; } },
  { key: 'liability', category: 'Liability cap', clause: 'cl-liab', kind: 'text', compare: 'none',
    read: c => { const v = String((c.metadata && c.metadata.liabilityCapped) || '').trim();
      return (v === 'capped' || v === 'uncapped') ? v : ''; } },
];
/* THE HOME MARKET, ASKED THROUGH `typeof` LIKE EVERY OTHER CROSS-FILE READ
   HERE. A stage without js/jurisdiction.js answers null and the governing law
   row falls back to exactly what it did before this — no comparison, and the
   sentence that says so. An honest absence, never a guessed jurisdiction. */
const _stdHomeName = () => (typeof jxName === 'function') ? (jxName() || null) : null;
const _stdNamesHome = v => (typeof jxNamesHome === 'function') ? !!jxNamesHome(v) : false;
/* The subjects the library holds a clause for and this reading cannot answer.
   Listed so the screen can say which ones the customer has to write by hand. */
const STD_DRAFT_UNREADABLE = ['Confidentiality', 'Data protection'];

const stdSignedBook = () => ((window.state && Array.isArray(state.contracts)) ? state.contracts : [])
  .filter(c => c && c.status === 'Signed' && !(c.archived && c.archived.at));

function stdDraftFromSigned(){
  const signed = stdSignedBook();
  const lib = _stdLib();
  const byId = new Map(lib.map(cl => [cl.id, cl]));
  const rows = [];
  for (const s of STD_DRAFT_SUBJECTS) {
    const vals = [];
    for (const c of signed) {
      let v = null;
      try { v = s.read(c); } catch (_) { globalThis.hatiQuiet?.('standards:stdDraftFromSigned', _); v = null; }
      if (v == null || v === '' || (s.kind === 'days' && !isFinite(v))) continue;
      vals.push(v);
    }
    const have = vals.length;
    const counts = new Map();
    for (const v of vals) {
      const k = (s.kind === 'days') ? String(v) : String(v).trim().toLowerCase();
      const e = counts.get(k) || { n: 0, sample: v };
      e.n++; counts.set(k, e);
    }
    /* The commonest value, and a stable order so two runs agree: by count,
       then by the value itself. */
    const ranked = [...counts.entries()].sort((a, b) => (b[1].n - a[1].n)
      || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    const top = ranked.length ? ranked[0] : null;
    /* TWO COUNTS, BECAUSE THEY ANSWER TWO QUESTIONS AND ONLY ONE OF THEM IS
       ALWAYS THE SAME. `topN` is how often the commonest value appears, which
       is what decides whether there is a usual value at all; `seen` is what
       the row PRINTS, and on a home comparison that is how many name the home
       market rather than how many share a spelling. Written as one number
       they disagree the moment a subject is compared any way but by counting
       duplicates. */
    const topN = top ? top[1].n : 0;
    const share = have ? topN / have : 0;
    const usual = top ? top[1].sample : null;
    /* WHAT THE STANDARD SAYS TODAY, so the row can be read as a comparison
       rather than as an instruction. A figure lines up against a figure; a
       governing law lines up against the workspace's own market; where the
       standard is prose and the record holds a category there is nothing to
       line up, and the row says what was signed and leaves the judgement
       alone. */
    const cl = byId.get(s.clause) || null;
    const home = (s.compare === 'home') ? _stdHomeName() : null;
    const cur = (cl && s.compare === 'figure') ? stdPreferredFigure(cl) : null;
    const current = (s.compare === 'home') ? home : (cur ? cur.figure : null);
    /* HOW MANY OF THE SIGNED ONES MEET THE STANDARD. On a home comparison that
       is a real count of the book; anywhere else the question is only whether
       the commonest value equals the standard, which is what it has always
       been. */
    const homeN = (s.compare === 'home' && home) ? vals.filter(_stdNamesHome).length : 0;
    const seen = (s.compare === 'home' && home) ? homeN : topN;
    const agrees = (s.compare === 'home')
      ? (home && have ? homeN === have : null)
      : ((current != null && usual != null) ? Number(current) === Number(usual) : null);
    rows.push({ key: s.key, category: s.category, clause: s.clause, kind: s.kind,
      compare: s.compare,
      value: usual, seen, have, topN, signed: signed.length,
      /* What is NOT met, so the screen prints the finding rather than working
         it out again and risking a different answer from the count beside it. */
      differ: (s.compare === 'home' && home) ? (have - homeN) : 0,
      confidence: have ? Math.round(share * 100) : 0,
      distinct: counts.size,
      current, agrees,
      /* PROPOSED means there is a pattern AND it differs from what the
         standard already says. Where they agree the row is good news and
         offers nothing — a table where every row demands a decision is one
         nobody reads to the end. */
      pattern: have >= STD_DRAFT_MIN && share >= STD_DRAFT_SHARE,
      /* PROPOSED IS A FIGURE AND ONLY EVER A FIGURE, which is the ONE DOOR
         rule rather than a limit of the reading. A governing law is moved by
         changing the workspace's market, which is a settings act with a door
         of its own; a button here would be a second way into it, and two
         doors onto one act drift. So the home row STATES its finding and
         presses nothing. */
      proposed: s.compare === 'figure'
        && have >= STD_DRAFT_MIN && share >= STD_DRAFT_SHARE && agrees === false });
  }
  return { signed: signed.length, rows,
    proposed: rows.filter(r => r.proposed).length,
    agreeing: rows.filter(r => r.agrees === true).length,
    unreadable: STD_DRAFT_UNREADABLE.slice() };
}

/* HAS THIS WORKSPACE SET ITS OWN STANDARDS, or is it still on HaTi's?
   THE DESIGN CALLED THIS "no standards yet" AND THAT STATE DOES NOT EXIST:
   clauseLibrary() and playbook() both fall back to HaTi's own defaults, so
   every workspace has six clauses and a baseline from its first minute. What
   IS real, detectable and exactly the day-one case idea 21 was drawn for is a
   workspace that has never SAVED either — it is running on wording somebody
   else wrote, which is the thing worth offering to fix. Saying "no standards
   yet" over six visible standards would be the page contradicting itself. */
function stdUsingDefaults(){
  const st = (window.state && state.settings) || {};
  return !Array.isArray(st.clauseLibrary) && !(st.playbook && typeof st.playbook === 'object');
}
/* And the offer is only worth making where the book can answer. Below the
   floor there is nothing to read and the page says nothing. */
function stdDraftWorthOffering(){
  return stdUsingDefaults() && stdSignedBook().length >= STD_DRAFT_MIN;
}

/* ---- 5 · WHO DEPARTS FROM WHAT (the Inspector, Young ruled 26 Sep 2026) ----
   The three tabs of Our standards became a list with the chosen item read
   beside it, and the three are LINKED: a standard lists the contracts that
   depart from it, a book lists where its contracts depart, and a departure
   names the standard it misses. Every one of those is a count over the SAME
   population, so the population is one reading here and the three tabs ask it.

   THE CHECKED BOOK is every contract carrying a stored standards check, less
   the shelf and the closed deals (Insights' own LIVE rule: a deal nobody is
   doing has no departures worth a reader's time). It reads `c.playbook` RAW
   and runs nothing: a contract nobody has checked is not "clean", it is not in
   the count at all, and every screen says how many were checked.

   A DEPARTURE is the verdict deviationSummary already counts (deviation or
   missing). An ACCEPTED one still departs — somebody decided to sign it
   anyway, and the page says so — but it no longer needs Legal. */
const STD_DEPART_STATUSES = ['deviation', 'missing'];
function stdCheckedBook(){
  return ((window.state && Array.isArray(state.contracts)) ? state.contracts : [])
    .filter(c => c && !(c.archived && c.archived.at) && c.status !== 'Declined'
      && c.playbook && Array.isArray(c.playbook.verdicts));
}
function stdDepartures(c){
  const vs = (c && c.playbook && Array.isArray(c.playbook.verdicts)) ? c.playbook.verdicts : [];
  return vs.filter(v => v && STD_DEPART_STATUSES.includes(String(v.status || '')));
}
function stdMeets(c){
  const vs = (c && c.playbook && Array.isArray(c.playbook.verdicts)) ? c.playbook.verdicts : [];
  return vs.filter(v => v && (v.status === 'aligned' || v.status === 'ok'));
}
const stdNeedsLegal = v => !!(v && v.escalate && !v.accepted);
/* ---- THE ROW'S READING (the list language, owner, 27 Oct 2026: "In words") ----
   How ONE contract measures against Our standards, for a list row: the worst news leads ("2 missing",
   "1 differs from ours", "All 8 met"), the rest in the grey line under it. RAW over the stored check
   and nothing run: null where no check is stored, which a row says as "Not checked yet" — never clean.
   A cut-short check is never stored (pbStandardsFor's rule), so "All N met" only reads a finished one.
   "Does not apply" (na) counts in neither the met nor the total. Counting only: the words are
   js/listlang.js's (stdRowWordsHtml), as this file draws nothing. */
function stdRowReading(c){
  const vs = (c && c.playbook && Array.isArray(c.playbook.verdicts)) ? c.playbook.verdicts : null;
  if (!vs) return null;
  const counted = vs.filter(v => v && String(v.status || '') !== 'na');
  const miss = counted.filter(v => v.status === 'missing').length;
  /* anything not settled is work (PB_SETTLED_STATUSES' rule): a word no engine writes counts as differing, never met */
  const off = counted.filter(v => !['missing', 'aligned', 'ok'].includes(String(v.status || ''))).length;
  const met = counted.filter(v => v.status === 'aligned' || v.status === 'ok').length;
  return { miss, off, met, total: counted.length };
}
/* THE BOOK A CONTRACT WAS CHECKED AGAINST is the one its check STAMPED — the
   Overview prints that one, never a book re-resolved today. An older check
   carries no key and answers today's reading. */
function stdBookOf(c){
  const k = c && c.playbook && c.playbook.key;
  if (k) return String(k);
  try { return (typeof playbookKeyFor === 'function') ? playbookKeyFor(c) : '_default'; } catch (_) { globalThis.hatiQuiet?.('standards:stdBookOf', _); return '_default'; }
}
/* Every checked contract that departs from one standard, with the verdict
   that says how. Matched by the standard's NAME, which is how the check names
   its verdicts (pbStandardsFor, one per category). */
function stdDepartsFrom(category, book){
  const out = [];
  for (const c of (book || stdCheckedBook())) {
    const v = stdDepartures(c).find(x => _stdSame(x.category, category));
    if (v) out.push({ c, v });
  }
  return out;
}
/* The contracts a book governs: every checked contract for the baseline,
   which is where every contract starts; the contracts stamped with it for a
   contract type. */
function stdBookContracts(key, book){
  const all = book || stdCheckedBook();
  return key === '_default' ? all : all.filter(c => stdBookOf(c) === key);
}
/* WHAT A BOOK HOLDS, EACH STANDARD ONCE. resolvePlaybook hands back the
   baseline's positions and ranges followed by the book's own, and a position
   and a limit of the same name are ONE standard — "Liability cap" was two
   chips on the supply and services books. `own` says whether the book wrote
   it or inherited it from the baseline. Ordered by how hard it is held. */
const STD_LINE_RANK = { required: 0, forbidden: 1, limit: 2, preferred: 3 };
function stdBookLines(key){
  const pb = _stdPb();
  const own = pb[key] || {};
  const resolved = (typeof resolvePlaybook === 'function') ? resolvePlaybook(key) : { positions: [], ranges: [] };
  const norm = s => String(s == null ? '' : s).trim().toLowerCase();
  /* WHAT THE BOOK WROTE ITSELF, asked by NAME and read ONCE: a built-in book's
     positions can be a getter (the lease book's follow the market), which
     hands back new objects on every read, so an identity test would call the
     lease book's own stamp duty "from the baseline". */
  const ownCats = new Set([].concat(
    (own.positions || []).map(p => norm(p && p.category)),
    (own.ranges || []).map(r => norm(r && r.label))).filter(Boolean));
  const isOwn = k => key === '_default' || ownCats.has(k);
  const lines = [], at = new Map();
  for (const p of (resolved.positions || [])) {
    if (!p || !p.category) continue;
    const k = norm(p.category);
    const mine = isOwn(k);
    if (at.has(k)) { const l = at.get(k); if (mine) { l.pos = p.pos || l.pos; l.note = p.note || l.note; l.own = true; }
      l.legal = l.legal || !!p.escalate; continue; }
    const l = { category: String(p.category), pos: p.pos || 'preferred', note: String(p.note || ''),
      legal: !!p.escalate, own: mine, limit: null, clause: p.clause || null };
    at.set(k, l); lines.push(l);
  }
  for (const r of (resolved.ranges || [])) {
    if (!r || !r.label) continue;
    const k = norm(r.label);
    const mine = isOwn(k);
    if (at.has(k)) { const l = at.get(k); l.limit = r; l.legal = l.legal || !!r.escalate; l.own = l.own || mine; continue; }
    const l = { category: String(r.label), pos: 'limit', note: String(r.note || ''),
      legal: !!r.escalate, own: mine, limit: r, clause: null };
    at.set(k, l); lines.push(l);
  }
  const rank = l => (STD_LINE_RANK[l.pos] != null ? STD_LINE_RANK[l.pos] : 9);
  return lines.sort((a, b) => rank(a) - rank(b));
}
/* THE BOOK A STANDARD'S POSITION IS HELD IN: the baseline where it names it,
   else the first contract type that does, else the baseline — which is where
   "Change the position" takes a reader. */
function stdBookFor(category){
  const pb = _stdPb();
  const names = b => !!b && ((b.positions || []).some(p => p && _stdSame(p.category, category))
    || (b.ranges || []).some(r => r && _stdSame(r.label, category)));
  if (names(pb._default || _stdBase())) return '_default';
  for (const key of Object.keys(pb)) if (key !== '_default' && names(pb[key])) return key;
  return '_default';
}
/* STILL OPEN TO CHANGE: not signed, and no signature given on either side. */
function stdOpenToChange(c){
  if (!c || c.status === 'Signed') return false;
  try { if (typeof negoWordingFrozen === 'function' && negoWordingFrozen(c)) return false; } catch (_) { globalThis.hatiQuiet?.('standards:stdOpenToChange', _);}
  return true;
}

/* ---- WHAT OUR STANDARD SAYS FOR ONE FACT (the gaps, round 8 "Owed first",
   18 Oct 2026: the drawn "Our standard for freight: 6 months · Use it" under an
   owed box) ----
   A box is matched to a standard only where its own label NAMES the fact the
   standard's figure is about — a notice period, payment terms, a liability
   cap, a confidentiality period — through this explicit table, never by a
   guess about what a box might mean. The figure is read off OUR STANDARD'S
   OWN PREFERRED WORDING (the clause library: what the Our standards page
   shows) by precedent's one figure reader for that topic, which already
   knows "ninety (90) days' written notice". A box asking for a date, a
   standard without a figure, or a label that names none of these: null, and
   nothing is offered. COUNTING, NOT MODELLING — no route, no model. */
const STD_FACT_OF = [
  ['term', /\bnotice\b/i],
  ['payment', /\bpayment\b|\bpay(?:able)? within\b|\bdays? to pay\b/i],
  ['liability', /\bliabilit/i],
  ['conf', /\bconfidential/i],
];
const STD_FACT_NOT = /\b(?:date|until|from|dated|start|end)\b/i;
function stdValueFor(label){
  const t = String(label == null ? '' : label).trim();
  if (!t || STD_FACT_NOT.test(t)) return null;
  const hit = STD_FACT_OF.find(([, re]) => re.test(t)); if (!hit) return null;
  const topic = (typeof precedentTopicByKey === 'function') ? precedentTopicByKey(hit[0]) : null;
  if (!topic || !topic.unit || typeof topic.num !== 'function') return null;
  const cl = _stdLib().find(x => x && ((topic.clause && x.id === topic.clause) || _stdSame(x.category, topic.category)));
  if (!cl || !String(cl.preferred || '').trim()) return null;
  let n = null; try { n = topic.num(String(cl.preferred)); } catch (_) { globalThis.hatiQuiet?.('standards:stdValueFor', _); n = null; }
  if (n == null || !Number.isFinite(Number(n))) return null;
  return { figure: Number(n), unit: topic.unit, category: String(cl.category || topic.category || ''), clause: String(cl.id || '') };
}

Object.assign(window, { stdRoundsFor, stdKeptQuiet, STD_KEEP_DAYS, stdNumberWords, stdSwapFigure, STD_WINDOW_DAYS, STD_MIN_ROUNDS, STD_DRAFT_MIN, STD_DRAFT_SHARE,
  STD_STANCE_RANK, STD_DRAFT_SUBJECTS, STD_DRAFT_UNREADABLE,
  stdStanceOf, stdFigureIn, stdFallbackOf, stdPreferredFigure,
  stdWindow, stdHeld, stdHistoryFor, stdLearned, stdSignedBook, stdDraftFromSigned,
  stdUsingDefaults, stdDraftWorthOffering,
  STD_DEPART_STATUSES, stdCheckedBook, stdDepartures, stdMeets, stdNeedsLegal, stdBookOf, stdRowReading,
  stdDepartsFrom, stdBookContracts, STD_LINE_RANK, stdBookLines, stdBookFor, stdOpenToChange, STD_FACT_OF, STD_FACT_NOT, stdValueFor });
