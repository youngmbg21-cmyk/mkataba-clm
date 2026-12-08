// HaTi — E4 playbook engine + clause library. Globals window-attached.
/* The positions below used to name Kenya outright. They read the active
   jurisdiction pack now (js/jurisdiction.js) — the ENGINE is market-neutral and
   the market is a setting, so "keep governing law at home" is one rule rather
   than one rule per country. Seed wording is still practice-shaped rather than
   invented: a pack supplies the place, the forum and the arbitration seat, and
   nothing here composes a legal position a pack has not declared. */
// Reviews incoming paper against the org's preferred/fallback positions
// (Ironclad-Jurist style), augmenting the existing rule-engine scan.

/* ---- clause library (E4-T1): seeded from local practice, editable ---- */
const DEFAULT_CLAUSE_LIBRARY = [
  { id:'cl-law', category:'Governing law',
    get name(){ return `${jxAdjective()} governing law & forum`; },
    get preferred(){ return jxPreferredLaw(); },
    get fallback(){ return jxFallbackLaw(); },
    get guidance(){ return `Keep governing law and forum in ${jxName()}. Foreign law/forum makes enforcement slow and costly and may bypass ${jxAdjective()} protections.`; } },
  { id:'cl-pay', category:'Payment terms', name:'Payment within 30 days',
    get preferred(){ return `The Buyer shall pay each undisputed invoice within thirty (30) days of receipt, in ${jxCurrency()}, exclusive of VAT.`; },
    fallback:'Payment within forty-five (45) days of a valid invoice.',
    guidance:'Prefer ≤ 30 days; 45 days is the outer limit. Anything longer needs Finance sign-off.' },
  { id:'cl-liab', category:'Liability cap', name:'Liability cap at 12 months fees',
    preferred:'Each party’s aggregate liability under this Agreement is capped at the total fees paid in the twelve (12) months preceding the claim, save for liability that cannot be limited at law.',
    fallback:'Liability capped at the total contract value.',
    guidance:`A cap should be at least 12 months of fees and must carve out what ${jxLaw()} will not allow to be limited (e.g. death/personal injury, fraud).` },
  { id:'cl-conf', category:'Confidentiality', name:'Mutual confidentiality',
    preferred:'Each party shall keep the other’s confidential information secret and use it only for this Agreement, for the term and three (3) years after.',
    fallback:'Confidentiality for the term and two (2) years after.',
    guidance:'Mutual, survives termination by 2–3 years.' },
  /* ---- THE MARKET SPEAKS THROUGH THIS ONE TOO (18 Sep 2026) ----
     Its three sentences were hardcoded Kenyan while `cl-law` beside it has
     always been a getter off the market pack, so a Swedish workspace judged
     its paper against the Data Protection Act 2019 and the ODPC. Nobody had
     noticed because nothing PRINTED this wording: it was guidance, read by a
     lawyer who knew better. Upgrade 1 puts it in the drafted contract, where a
     Kenyan statute in a Swedish agreement is a defect a customer signs.
     GETTERS, NEVER LITERALS — an object literal freezes load-time language and
     the market is switched while the page is open. */
  { id:'cl-dp', category:'Data protection',
    get name(){ return `${jxDataProtection()} compliance`; },
    get preferred(){ const r=(jx().dataProtectionRegulator||'').trim();
      return `Where personal data is processed, each party complies with ${jxDataProtection()}${r?` and applicable ${r} guidance`:''}, and only processes such data on documented instructions.`; },
    get fallback(){ return `The parties comply with ${jxDataProtection()}.`; },
    get guidance(){ const r=(jx().dataProtectionRegulator||'').trim();
      return `Required whenever personal data changes hands. Reference ${jxDataProtection()}${r?` and the ${r}`:''}.`; } },
  { id:'cl-term', category:'Termination', name:'Termination on notice + cause',
    preferred:'Either party may terminate for material breach not remedied within thirty (30) days of notice, or for convenience on ninety (90) days’ written notice.',
    fallback:'Termination for uncured material breach on 30 days’ notice.',
    guidance:'Always include a cure period and clear notice mechanics.' },
];

/* ---- playbook (E4-T2/T3): per contract-type positions, FMCG ---- */
// pos: required|preferred|forbidden; range: {field, op, value} soft check.
const DEFAULT_PLAYBOOK = {
  _default: {
    label:'All contracts (baseline)',
    positions: [
      { category:'Governing law', pos:'required', clause:'cl-law', escalate:true, get note(){ return `${jxAdjective()} law & forum.`; } },
      { category:'Data protection', pos:'preferred', clause:'cl-dp', escalate:false, note:'Where personal data is involved.' },
    ],
    ranges: [
      { key:'paymentDays', label:'Payment terms', op:'<=', value:45, escalate:true, note:'≤ 45 days (prefer 30).' },
      { key:'liabilityMonths', label:'Liability cap', op:'>=', value:12, escalate:true, note:'≥ 12 months’ fees.' },
    ],
  },
  supply: { label:'Supply / raw material / packaging', extends:'_default',
    positions:[ { category:'Quality & rejection', pos:'required', escalate:false,
                  /* Named where the market has a standards body to name; a plain
                     specification requirement where it does not. */
                  get note(){ const sb=jxStandardsBody(); return sb ? `${sb} spec + rejection window.` : 'Agreed product specification + rejection window.'; } },
                { category:'Liability cap', pos:'preferred', clause:'cl-liab', escalate:true } ],
    ranges:[] },
  services: { label:'Professional / marketing services', extends:'_default',
    positions:[ { category:'Confidentiality', pos:'required', clause:'cl-conf', escalate:false },
                { category:'Liability cap', pos:'required', clause:'cl-liab', escalate:true } ],
    ranges:[] },
  lease: { label:'Property lease', extends:'_default',
    get positions(){ const sd=jxStampDuty();
      /* A market with no lease stamp duty gets no position to deviate from,
         rather than one citing a statute that does not apply to it. */
      return sd ? [{ category:'Stamp duty', pos:'required', escalate:true, note:`Stamp duty assessed & paid (${sd.statute}).` }] : []; },
    ranges:[] },
  nda: { label:'NDA', extends:'_default',
    positions:[ { category:'Confidentiality', pos:'required', clause:'cl-conf', escalate:false } ],
    ranges:[] },
};
/* THE WORDS A BUILT-IN BOOK IS CHOSEN BY — ONE LIST, TWO READERS (26 Sep
   2026). playbookKeyFor matches a contract's TYPE against these patterns, in
   this order; the Our standards page prints what they say on the book's own
   panel ("Chosen for contracts whose type mentions …"), so the sentence on the
   screen cannot drift from the rule it describes. Each pattern is written out
   whole because the server's copilotPlaybookKey keeps the same four and f133
   holds the two files to the same text. A stem is what is MATCHED
   (`manufactur` meets manufacturing and manufacturer alike); PB_STEM_SAYS is
   only how a stem is SPELLED for a reader, and changes no match. */
const PB_TYPE_PATTERNS = [
  ['nda',      'nda|non-disclosure'],
  ['lease',    'lease'],
  ['services', 'professional|marketing|services|advisory|agency'],
  ['supply',   'supply|packaging|raw material|manufactur|co-pack|distribut|warehous|freight|logistics|retail'],
];
const PB_TYPE_RES = PB_TYPE_PATTERNS.map(([key, src]) => [key, new RegExp(src)]);
const PB_STEM_SAYS = { nda:'NDA', manufactur:'manufacturing', 'co-pack':'co-packing', distribut:'distribution', warehous:'warehousing' };
/* The words a reader would write for one built-in book, or null for a book
   that is not one of the four. */
function pbTypeWords(key){
  const hit = PB_TYPE_PATTERNS.find(x => x[0] === key);
  return hit ? hit[1].split('|').map(w => PB_STEM_SAYS[w] || w) : null;
}
// Map a contract kind/folder to a playbook key.
function playbookKeyFor(c){
  /* ---- THE TYPE DECIDES, AND ONLY THEN THE VALUE STREAM (upgrade 5) ----
     18 Sep 2026, and the reordering IS the build. The BUILT-IN supply line
     asked both questions in ONE breath -- `/supply|.../.test(k) || f ===
     'proc'` -- so whichever matched first won, and for an uploaded document,
     where the type has to be extracted and the stream is just where somebody
     filed it, the stream won constantly: a software licence filed under
     Procurement came back judged against your SUPPLY standards, and that
     answer looked exactly like a right one.
     Four passes now, in this order and no other:
       1. THE WORKSPACE'S OWN BOOKS, by their match words, against the type OR
          the value stream -- UNCHANGED, and deliberately so. A custom book is
          a rule this workspace wrote down; one naming a stream means that
          stream. "The custom types, which already win first and still do."
       2. THE BUILT-IN TYPE PATTERNS. All twelve built-in templates match
          here on their kind alone, so the stream half of the old line was
          pure redundancy for drafted contracts and nothing about those
          contracts changes.
       3. A TYPE THAT WAS READ AND MATCHED NOTHING TAKES THE BASELINE. This is
          the reordering. An honestly generic book beats a confidently wrong
          one, and the Overview's reading row NAMES the book now, so a reader
          sees "checked against the baseline" rather than silently getting
          supply standards.
       4. THE BUILT-IN STREAM FALLBACK, for a contract whose type nobody read
          -- cKind saying "External Document" or the bare "Contract", with no
          extraction on the record. Those behave exactly as they did.
     The server's copilotPlaybookKey mirrors this pass for pass; f133 runs both
     over the same contracts and requires the same key. */
  const k=((typeof contractTypeRead==='function'?contractTypeRead(c):cKind(c))||'').toLowerCase(), f=c.folder;
  /* "DID ANYBODY READ A TYPE" is the SAME question core.js asks, asked of the
     answer rather than re-derived: contractTypeRead hands back the placeholder
     itself when there is no extraction to prefer. The literal beside it is a
     FALLBACK for a stage without js/core.js, written the way docLibWording
     carries its own fallback wording — and it has to be one, because an
     ABSENT constant read as "a type was read" would take the value-stream
     fallback away from every upload on such a stage, which is the loud
     direction. f133 stages the real pair and pins the two hosts equal. */
  const SAYS_NOTHING=(typeof CKIND_SAYS_NOTHING!=='undefined')?CKIND_SAYS_NOTHING:/^(external document|contract)$/i;
  const said=!!k && !SAYS_NOTHING.test(k);
  // 1. user-defined books with custom match keywords win first, as they always did
  try{ const pb=playbook();
    for(const key in pb){ const p=pb[key];
      if(key==='_default'||!p||!Array.isArray(p.match)||!p.match.length) continue;
      if(p.match.some(w=>{ w=String(w||'').toLowerCase().trim(); return w && (k.includes(w)||f===w); })) return key; }
  }catch(_){ globalThis.hatiQuiet?.('playbook:playbookKeyFor', _);}
  // 2. the built-in patterns, asked of the TYPE alone, in PB_TYPE_PATTERNS' order
  for(const [key, re] of PB_TYPE_RES) if(re.test(k)) return key;
  // 3. a type that was read and matched nothing takes the baseline
  if(said) return '_default';
  // 4. the value stream, for a contract whose type nobody read
  if(f==='proc'||f==='sales'||f==='dist'||f==='mfg') return 'supply';
  return '_default';
}

function clauseLibrary(){ return (state.settings&&state.settings.clauseLibrary)||DEFAULT_CLAUSE_LIBRARY; }
function playbook(){ return (state.settings&&state.settings.playbook)||DEFAULT_PLAYBOOK; }
function savePlaybook(pb){ state.settings=state.settings||{}; state.settings.playbook=pb; if(typeof saveSettings==='function') Promise.resolve(saveSettings()).catch(err => globalThis.hatiQuiet?.('playbook:savePlaybook', err)); }
function resolvePlaybook(key){
  const pb=playbook(); const p=pb[key]||pb._default||DEFAULT_PLAYBOOK._default;
  const base=(p.extends&&pb[p.extends])?pb[p.extends]:(p.extends?DEFAULT_PLAYBOOK[p.extends]:null);
  return { label:p.label, positions:[...(base?base.positions:[]),...(p.positions||[])], ranges:[...(base?base.ranges:[]),...(p.ranges||[])] };
}
function clauseById(id){ return clauseLibrary().find(c=>c.id===id); }

/* ============================================================================
   EVERY STANDARD ON THE OUR STANDARDS PAGE IS CHECKED (Young ruled it 23 Sep
   2026, fix 3 of the seven he approved: "Our standards")
   ============================================================================
   REPORTED off his Warehousing agreement: Prepare redlines said "Every playbook
   position is aligned — nothing to propose" on a contract whose liability cap,
   termination periods and missing confidentiality clause were all off his own
   standards. TWO FAULTS UNDER ONE MESSAGE:
     · THE CHECK READ ONE BOOK. resolvePlaybook hands back the few positions of
       the book the contract TYPE picks — four for a services agreement — so
       Termination, which sits on the Our standards page like every other
       standard, was never asked about on any contract whose book did not name
       it. The reader sees six standards on that page and was told about four.
     · AN ANSWER THAT NEVER CAME READ AS A CLEAN ONE. "aligned === verdicts" is
       true of an EMPTY list, and a Copilot answer cut short by its token
       ceiling (2,500 for six verdicts with a redline each) arrives empty or
       half-finished — and was saved, and was then called clean everywhere.

   THE LIST, ONE PER CATEGORY: every clause library entry (the standards the
   page shows), then any category the contract type's book adds that the
   library does not carry (a lease's stamp duty, a supply agreement's
   rejection window). The BOOK still decides how hard a standard is held — its
   required/preferred and its escalation override the library's defaults — and
   a book RANGE is folded into the standard of the same name rather than asked
   as a second question, so "Liability cap" is one row with one answer, not two
   rows that can disagree. A library entry the book does not name is asked as
   PREFERRED and never escalates: the book is still where a workspace says what
   needs Legal. */
function pbStandardsFor(c){
  const key=playbookKeyFor(c);
  const book=resolvePlaybook(key);
  const norm=s=>String(s==null?'':s).trim().toLowerCase();
  const out=[], at=new Map();
  const put=std=>{
    const k=norm(std.category); if(!k) return null;
    if(at.has(k)) return at.get(k);
    at.set(k,std); out.push(std); return std;
  };
  for(const L of (clauseLibrary()||[])){
    if(!L||!L.category) continue;
    put({ category:String(L.category), pos:'preferred', clause:L.id||null, escalate:false,
      note:String(L.guidance||'') });
  }
  for(const p of (book.positions||[])){
    if(!p||!p.category) continue;
    const s=put({ category:String(p.category), pos:p.pos||'preferred', clause:p.clause||null,
      escalate:!!p.escalate, note:String(p.note||'') });
    if(!s) continue;
    s.pos=p.pos||s.pos; s.escalate=!!p.escalate;
    if(p.clause) s.clause=p.clause;
    if(p.note) s.note=String(p.note);
  }
  for(const r of (book.ranges||[])){
    if(!r||!r.label) continue;
    const s=put({ category:String(r.label), pos:'preferred', clause:null, escalate:!!r.escalate,
      note:String(r.note||'') });
    if(!s) continue;
    s.range={ key:r.key, op:r.op, value:r.value, note:String(r.note||'') };
    if(r.escalate) s.escalate=true;
  }
  return { key, label:book.label, standards:out };
}
/* What the MODEL is shown for each standard: the words it is judged against,
   never a library id it has no way to read. A getter-backed library entry is
   read HERE, at the press, so the wording follows the market setting. */
function pbStandardsSent(standards){
  return (standards||[]).map(s=>{
    const L=s.clause?clauseById(s.clause):null;
    const o={ category:s.category, pos:s.pos, escalate:!!s.escalate, note:s.note||'' };
    if(L){ o.standard=String(L.preferred||''); o.fallback=String(L.fallback||''); }
    if(s.range) o.range={ op:s.range.op, value:s.range.value, limit:s.range.note||`${s.range.op} ${s.range.value}` };
    return o;
  });
}
/* ---- WHICH VERDICTS ARE WORK — the ONE reading ----
   `na` (a standard with no occasion in this kind of contract — payment terms in
   an NDA) joined the three statuses with this fix, and six readers were asking
   "is it not aligned?" to mean "is it a departure", which would have counted
   every "does not apply" as one and proposed wording for it. Asked through
   this instead, so a fifth status cannot repeat that.
   IT NAMES WHAT IS SETTLED, NOT WHAT IS OPEN, on purpose: the settled answers
   are the ones HaTi knows (met, an older record's 'ok', does not apply), and
   anything else — a word no engine here writes — stays WORK, exactly as the
   old "not aligned" reading kept it. A standards check that drops what it
   cannot read is the fault this fix exists to close. */
const PB_SETTLED_STATUSES=['aligned','ok','na'];
function pbVerdictOpen(v){ return !!v && !PB_SETTLED_STATUSES.includes(String(v.status||'')); }
/* Pair what came back with what was asked. A verdict is matched to its
   standard by category — exactly, or where one name contains the other ("
   Termination" and "Termination for convenience") — and a standard counts as
   CHECKED where at least one verdict answers it. Nothing the model said is
   dropped: an answer that matches no standard is kept at the end, because it
   is still a finding about this contract. */
function pbAlignVerdicts(standards, verdicts){
  const norm=s=>String(s==null?'':s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const cats=(standards||[]).map(s=>norm(s.category));
  const pairOf=v=>{
    const k=norm(v&&v.category); if(!k) return -1;
    let i=cats.indexOf(k);
    if(i<0) i=cats.findIndex(x=>x&&(k.includes(x)||x.includes(k)));
    return i;
  };
  const tagged=(verdicts||[]).filter(v=>v&&typeof v==='object').map((v,n)=>({ v, i:pairOf(v), n }));
  const seen=new Set(tagged.filter(t=>t.i>=0).map(t=>t.i));
  tagged.sort((a,b)=>((a.i<0?1e9:a.i)-(b.i<0?1e9:b.i))||(a.n-b.n));
  return { verdicts:tagged.map(t=>t.v), checked:seen.size };
}
/* ---- "EVERY STANDARD IS MET" MAY ONLY BE SAID OF A FINISHED CHECK ----
   true  — every standard asked about came back answered
   false — some came back unanswered, or nothing came back at all
   null  — a review filed before this was recorded: it does not say how many
           standards it was asked, so it is neither finished nor unfinished,
           and nothing may call it clean on its behalf */
function pbReviewComplete(r){
  if(!r||!Array.isArray(r.verdicts)||!r.verdicts.length||r.truncated) return false;
  if(r.standards==null) return null;
  return Number(r.checked||0)>=Number(r.standards||0);
}
/* The saved check Prepare redlines may use without asking again: finished,
   about the wording as it stands, and asked about every standard the page
   holds TODAY (a standard added since is a standard it never saw). Anything
   less is run again — the confirm says it costs a call before it does. */
function pbReviewUsable(c){
  const r=c&&c.playbook;
  if(pbReviewComplete(r)!==true) return false;
  /* A reading that cannot be taken is "do not reuse", never a throw on the
     press: the next step runs a fresh check and says what it costs first. */
  try{
    if(playbookStale(c)!==false) return false;
    const norm=s=>String(s==null?'':s).trim().toLowerCase();
    const had=new Set((r.categories||[]).map(norm));
    return pbStandardsFor(c).standards.every(s=>had.has(norm(s.category)));
  }catch(_){ globalThis.hatiQuiet?.('playbook:pbReviewUsable', _); return false; }
}

/* ---- WHAT A RANGE READS OUT OF WORDING — one reading, two callers ----
   These two patterns were written inline inside playbookReviewHeuristic and are
   now asked for by name, because the template builder counts the SAME ranges
   while a company standard is being written (Prompt & Build) and a second copy
   of "what counts as 45 days" is how a template and the contracts drawn from it
   come to disagree about whether they are aligned.
   It returns the match object the heuristic already used — [0] is the quote and
   [1] the figure — so its callers are unchanged, and null where the wording says
   nothing, which is not the same as saying zero. */
/* "THIRTY (30) DAYS" IS THE COMMONEST WAY A CONTRACT WRITES A FIGURE (the
   owner's list, 27 Sep 2026) and none of these read it: the word before the
   bracket stopped every pattern. PB_FIG is the figure as contracts write it —
   an optional number in words, then the digits, bracketed or not — and [1] is
   still the digits, so every caller reads the same group. */
const PB_FIG = '(?:[a-z]+(?:[\\s-][a-z]+)?\\s+)?\\(?(\\d{1,3})\\)?';
const PB_RANGE_READERS = {
  paymentDays: t => t.match(new RegExp('within\\s+' + PB_FIG + '\\s*(?:calendar\\s+|business\\s+)?days?\\b[^.]*\\b(?:invoice|payment|delivery)', 'i'))
                 || t.match(new RegExp('\\b(?:net|payment terms?)\\s*[:\\-]?\\s*' + PB_FIG + '\\s*days', 'i')),
  liabilityMonths: t => t.match(new RegExp('\\(?(\\d{1,3})\\)?\\s+months?[^.]*\\b(?:fees|liabilit)', 'i'))
                     || t.match(/liab[^.]*?\(?(\d{1,3})\)?\s+months/i),
};
function pbRangeRead(key, text){
  const f = PB_RANGE_READERS[key]; if(!f) return null;
  /* Read ACROSS the line wrapping, exactly as the heuristic does — a clause
     split over three lines in a textarea is one sentence on paper. */
  return f(String(text||'').replace(/\s+/g,' ')) || null;
}

/* ============================================================================
   THE SMALLEST CHANGE THAT MEETS A POSITION
   (Young's go on the artifact "The Nuanced Redline", 15 Sep 2026 — decisions
   1 and 2. The full story is in docs/MAP-HISTORY.md under this heading.)
   ============================================================================
   REPORTED off a distribution agreement. Clause 7 — INVOICING, PAYMENT AND
   SET-OFF — carries seven rules: what an invoice must say, when it is paid,
   what a non-compliant invoice does, how a dispute runs, interest on late
   payment, the credit limit, and the right of set-off. The playbook disagreed
   with exactly one of them, the payment period. The redline struck ALL SEVEN
   and put the workspace's standard payment sentence in their place, deleting
   the interest charge, the dispute procedure, the credit limit and the set-off
   right with nothing whatever in place of any of them. The replacement also
   spoke about "the Buyer", in a contract whose parties are the Distributor and
   the Manufacturer. The owner's words for the rule: "the redline has to be
   nuanced and only tackle where the misalignment is".

   THREE FAULTS, NOT ONE:
     · THE UNIT WAS THE WHOLE CLAUSE. A numbered heading and everything under
       it is one clause, so a disagreement with one sub-paragraph was filed as
       a change to all of them.
     · WHAT WAS FILED WAS A CLAUSE, NOT A POSITION. The library's `preferred`
       wording stands alone on a blank page, and it LED — the batch read
       `it.preferred || it.draft`. The model's own answer, which
       AI_REDLINE_RULE already requires to be THAT CLAUSE'S OWN WORDING
       carrying the smallest change, was ranked below it.
     · NOTHING MEASURED THE LOSS. No step asked whether the wording about to be
       struck was wording the finding had complained about.

   SO ON A CLAUSE THE CONTRACT ALREADY HAS, what is filed is worked out in this
   order, and the library's whole clause is not in it:

     1. THE FIGURE. Where the position is argued in a number and the block
        holding the finding's own quote carries one, our number is written into
        THEIR sentence — words and digits, the qualifier kept — and every other
        block of the clause comes through byte for byte. The act is
        ladderWriteFigure, which the figure ladder already uses for exactly
        this; nothing new here decides what a number means.
     2. THE FITTED DRAFT. The model's wording for this clause, which the prompt
        already requires to keep every word that is not off-position.
     3. NOTHING. An honest refusal beats a paste: the batch counts it and
        leaves it for a person to decide.

   THE LIBRARY'S OWN WORDING KEEPS ITS JOB UNCHANGED. It is what goes in where
   the contract has no clause on the point at all — which is what it was
   written for — and on a located clause it is still offered by name, behind a
   question that says how much of the clause it would replace.

   READING ONLY. Nothing in here files, spends, writes or draws. */

/* Of the quote's own long words, to claim one block of a clause — and the
   winner must be clear of the runner-up by the lead. Both mirror
   RL_PB_MATCH_MIN / RL_PB_MATCH_LEAD, which is the same question asked one
   level up (which CLAUSE is this quote in); the bar is a little lower here
   because the field is one clause's own blocks rather than a whole contract,
   and because refusing simply falls through to the fitted draft. */
const PB_QUOTE_MIN=0.6;
const PB_QUOTE_LEAD=0.15;
const _pbFitNorm=s=>String(s==null?'':s).replace(/\s+/g,' ').trim().toLowerCase();
const _pbFitWords=s=>_pbFitNorm(s).split(/[^a-z0-9]+/).filter(w=>w.length>3);

/* A clause's own blocks, in order, as plain text. A DOM is required and there
   is NO GUESS WITHOUT ONE: splitting the text would throw away the markup of
   every block the change does not touch, which is the whole promise being made
   here. A stage with no document answers null and every caller falls through
   to the wording it already had. */
function pbClauseBlocks(bodyHtml){
  if(typeof document==='undefined'||!document.createElement) return null;
  let root;
  try{ root=(typeof htmlHost === 'function' ? htmlHost(bodyHtml) : (() => { const d = document.implementation.createHTMLDocument('').createElement('div'); d.innerHTML = String(bodyHtml == null ? '' : bodyHtml); return d; })()); }
  catch(_){ globalThis.hatiQuiet?.('playbook:pbClauseBlocks', _); return null; }
  return Array.from(root.children||[]).map(el=>String(el.textContent||'').replace(/\s+/g,' ').trim());
}

/* WHICH BLOCK THE FINDING IS ABOUT, or -1. Containment first, because the
   quote is required to be one continuous run copied exactly; then the word
   overlap the clause finder uses, with the same instinct — A TIE IS A NO. A
   clause of one block IS that block and needs no search. */
function pbQuoteBlock(bodyHtml,quote){
  const blocks=pbClauseBlocks(bodyHtml);
  if(!blocks||!blocks.length) return -1;
  if(blocks.length===1) return 0;
  const q=_pbFitNorm(quote);
  if(!q) return -1;
  const held=[];
  blocks.forEach((t,i)=>{ const b=_pbFitNorm(t); if(b&&(b.includes(q)||q.includes(b))) held.push(i); });
  if(held.length===1) return held[0];
  if(held.length>1) return -1;
  const qw=_pbFitWords(q);
  if(!qw.length) return -1;
  let best=-1,bestScore=0,runnerUp=0;
  blocks.forEach((t,i)=>{
    const have=new Set(_pbFitWords(t));
    let hit=0; for(const w of qw) if(have.has(w)) hit++;
    const score=hit/qw.length;
    if(score>bestScore){ runnerUp=bestScore; bestScore=score; best=i; }
    else if(score>runnerUp) runnerUp=score;
  });
  if(bestScore<PB_QUOTE_MIN) return -1;
  if(bestScore-runnerUp<PB_QUOTE_LEAD) return -1;
  return best;
}

/* That one block's wording replaced, and NOTHING ELSE MOVED. The element and
   its class survive, so a hati-lv-2 sub-paragraph is still a hati-lv-2
   sub-paragraph and the step, the gutter and the shape of every other block
   come through the filing untouched — which is what makes the picture small,
   because the change really is small. */
function pbSwapBlock(bodyHtml,idx,text){
  if(typeof document==='undefined'||!document.createElement) return null;
  let root;
  try{ root=(typeof htmlHost === 'function' ? htmlHost(bodyHtml) : (() => { const d = document.implementation.createHTMLDocument('').createElement('div'); d.innerHTML = String(bodyHtml == null ? '' : bodyHtml); return d; })()); }
  catch(_){ globalThis.hatiQuiet?.('playbook:pbSwapBlock', _); return null; }
  const el=root.children&&root.children[idx];
  if(!el) return null;
  el.textContent=String(text==null?'':text);
  return root.innerHTML;
}

/* ---- ONLY THE QUOTED RUN MOVES (owner, 13 Oct 2026) ----
   Where the finding's quote is one run INSIDE its block and the wording does
   not already carry the block's other words, the wording takes the quote's
   place and nothing else in the block moves: the number "21.1", a bold title,
   the sentences before and after, and their markup come through byte for
   byte. Where the wording already re-says the rest of the block (a rewrite of
   the whole paragraph), or the quote cannot be found in the block's own text,
   null — and the caller swaps the block as it always did.
   Matching is whitespace- and case-blind, the way every quote here is read. */
function pbSpliceQuote(bodyHtml,idx,quote,words){
  const q=_pbFitNorm(quote), w=String(words==null?'':words).trim();
  if(q.length<8||!w) return null;
  if(typeof document==='undefined'||!document.createElement||!document.createTreeWalker) return null;
  let root;
  try{ root=(typeof htmlHost === 'function' ? htmlHost(bodyHtml) : (() => { const d = document.implementation.createHTMLDocument('').createElement('div'); d.innerHTML = String(bodyHtml == null ? '' : bodyHtml); return d; })()); }
  catch(_){ globalThis.hatiQuiet?.('playbook:pbSpliceQuote', _); return null; }
  const el=root.children&&root.children[idx]; if(!el) return null;
  /* the block's text, its text nodes, and a map from the folded text back */
  const nodes=[]; const tw=document.createTreeWalker(el,4); for(let n=tw.nextNode();n;n=tw.nextNode()) nodes.push(n);
  let raw=''; const at=[]; nodes.forEach((n,k)=>{ const t=n.nodeValue||''; for(let i=0;i<t.length;i++){ raw+=t[i]; at.push([k,i]); } });
  let fold='', back=[], sp=true;
  for(let i=0;i<raw.length;i++){
    const ch=raw[i];
    if(/\s/.test(ch)){ if(!sp){ fold+=' '; back.push(i); sp=true; } continue; }
    fold+=ch.toLowerCase(); back.push(i); sp=false;
  }
  if(fold.endsWith(' ')){ fold=fold.slice(0,-1); back.pop(); }
  if(fold.startsWith(' ')){ fold=fold.slice(1); back.shift(); }
  const s=fold.indexOf(q); if(s<0) return null;
  if(fold.indexOf(q,s+1)>=0) return null;                       /* said twice: no single address */
  const before=fold.slice(0,s).trim(), after=fold.slice(s+q.length).trim();
  if(!/[\p{L}\p{N}]/u.test(before+after)) return null;          /* the quote IS the block */
  /* A REWRITE OF THE WHOLE BLOCK opens with the block's opening words or
     closes with its closing words; such wording replaces the block whole */
  const wf=_pbFitNorm(w), aw=after.split(' ').filter(Boolean);
  const bw=before.split(' ').filter(Boolean);
  while(bw.length&&/^\(?(\d+(\.\d+)*|[a-z]|[ivxl]+)\)?[.):]?$/.test(bw[0])) bw.shift();   /* its numbering is not its words */
  if(bw.length>=3&&wf.includes(bw.slice(0,4).join(' '))) return null;
  if(aw.length>=3&&wf.includes(aw.slice(-4).join(' '))) return null;
  const a=back[s], b=back[s+q.length-1];
  const [ka,ia]=at[a], [kb,ib]=at[b];
  /* the wording goes where the quote began; the rest of the quoted run goes */
  if(ka===kb){ const t=nodes[ka].nodeValue; nodes[ka].nodeValue=t.slice(0,ia)+w+t.slice(ib+1); }
  else {
    nodes[ka].nodeValue=nodes[ka].nodeValue.slice(0,ia)+w;
    for(let k=ka+1;k<kb;k++) nodes[k].nodeValue='';
    nodes[kb].nodeValue=nodes[kb].nodeValue.slice(ib+1);
  }
  return root.innerHTML;
}

/* ---- JAMBO'S INSTRUCTION IS NOT WORDING (owner, 10 Nov 2026) ----
   The owner's screen: a playbook draft for 3.3 came back as an INSTRUCTION —
   *Amend Section 3.3 to add: "The liquidated damages cap …" Also amend Section
   8.3 to add: "A failure by Supplier …"* — and the whole sentence, instruction,
   quote marks and 8.3's wording included, was written over the quoted sentence
   of 3.3 as if it were contract text.
   THE PROMPT IS NOT THE WALL; this reading is. A draft that OPENS with "amend /
   revise / replace / add to … Section N" is read as instructions: each one's
   quoted wording, its clause number, and whether it ADDS (to add, by adding,
   insert) or REPLACES (to read, replace). The instructions for THIS clause
   (`own` numbers: its heading's and its quoted block's; "3.3" is under "3")
   give the wording; the rest are handed back as `also`, never written here.
   Null where the draft is plain wording, which is every ordinary draft. */
const PB_DRAFT_ASK_RE=/(?:^|[\s.;,])(?:also\s+|and\s+)?(amend|revise|modify|update|change|replace|insert\s+(?:into|in)|add\s+to|add)\s+(?:the\s+)?(?:sub-?)?(?:section|clause|article|paragraph|§)\s*(\d+(?:\.\d+)*)\b/gi;
function pbDraftRead(draft,own){
  const src=String(draft==null?'':draft).trim();
  if(!src) return null;
  const hits=[]; PB_DRAFT_ASK_RE.lastIndex=0;
  for(let m=PB_DRAFT_ASK_RE.exec(src);m;m=PB_DRAFT_ASK_RE.exec(src)) hits.push({ at:m.index, end:PB_DRAFT_ASK_RE.lastIndex, verb:m[1].toLowerCase(), ref:m[2] });
  /* only a draft that OPENS with an instruction is one: wording that happens
     to mention "amend Section 5" further in is wording */
  if(!hits.length||src.slice(0,hits[0].at).replace(/[\s.;,]/g,'').length>0) return null;
  const asks=[];
  hits.forEach((h,k)=>{
    const seg=src.slice(h.end,k+1<hits.length?hits[k+1].at:src.length);
    const open=/["“]/.exec(seg); if(!open) return;
    const tail=seg.slice(open.index+1);
    let close=-1; for(let i=tail.length-1;i>=0;i--){ if(tail[i]==='"'||tail[i]==='”'){ close=i; break; } }
    if(close<0) return;
    const words=tail.slice(0,close).replace(/\s+/g,' ').trim();
    if(!/\p{L}/u.test(words)) return;
    const how=seg.slice(0,open.index).toLowerCase();
    const add=/^(add|insert)/.test(h.verb)?!/\bread\b|\breplac/.test(how):/\badd|\binsert|\bappend/.test(how);
    asks.push({ ref:h.ref, add, words });
  });
  if(!asks.length) return null;
  const mine=(own||[]).map(x=>String(x||'').replace(/\.$/,'')).filter(Boolean);
  const isMine=r=>mine.length?mine.some(o=>r===o||r.startsWith(o+'.')):asks.length===1;
  const here=asks.filter(a=>isMine(a.ref));
  return { words:here.map(a=>a.words).join(' '), add:here.length>0&&here.every(a=>a.add),
    also:asks.filter(a=>!isMine(a.ref)).map(a=>({ ref:a.ref, add:a.add, words:a.words })) };
}
/* THE CLAUSE'S OWN NUMBERS for pbDraftRead: its heading's and the number that
   opens the block the finding quoted. */
function pbOwnRefs(cl,quote){
  const out=[];
  const h=/^\s*\(?(\d+(?:\.\d+)*)/.exec(String((cl&&(cl.headingText||cl.num))||''));
  if(h) out.push(h[1]);
  const blocks=pbClauseBlocks(cl&&cl.bodyHtml);
  const at=blocks?pbQuoteBlock(cl.bodyHtml,quote):-1;
  const b=at>=0?/^\s*(\d+(?:\.\d+)+)/.exec(blocks[at]):null;
  if(b) out.push(b[1]);
  return out;
}
/* ADDED, NOT SWAPPED: the wording goes at the END of the block the finding
   quoted (else the clause's last block), after its last character, and every
   word and mark already there stays byte for byte. Same answer shape as
   pbFitInto; null where there is nothing to add or it is already there. */
function pbFitAdd(bodyHtml,quote,words,at0){
  const w=String(words==null?'':words).trim();
  if(!w||typeof document==='undefined'||!document.createElement||!document.createTreeWalker) return null;
  if(typeof window==='undefined'||!window.richToText) return null;
  const blocks=pbClauseBlocks(bodyHtml);
  if(!blocks||!blocks.length) return null;
  /* `at0`: a block named by its number ("Open 8.3"), where there is no quote */
  let at=(typeof at0==='number'&&at0>=0&&at0<blocks.length)?at0:pbQuoteBlock(bodyHtml,quote); if(at<0) at=blocks.length-1;
  if(_pbFitNorm(blocks[at]).includes(_pbFitNorm(w))) return null;
  let root;
  try{ root=(typeof htmlHost === 'function' ? htmlHost(bodyHtml) : (() => { const d = document.implementation.createHTMLDocument('').createElement('div'); d.innerHTML = String(bodyHtml == null ? '' : bodyHtml); return d; })()); }catch(_){ globalThis.hatiQuiet?.('playbook:pbFitAdd (1)', _); return null; }
  const el=root.children&&root.children[at]; if(!el) return null;
  const tw=document.createTreeWalker(el,4); let last=null;
  for(let n=tw.nextNode();n;n=tw.nextNode()) if(/\S/.test(n.nodeValue||'')) last=n;
  if(last){
    const t=last.nodeValue.replace(/\s+$/,'');
    last.nodeValue=t+' '+w;
    /* a bold run (a title) does not dress the added sentence */
    const p=last.parentNode;
    if(p&&p!==el&&/^(B|STRONG|I|EM|U)$/.test(p.nodeName)){ last.nodeValue=t; p.parentNode.insertBefore(document.createTextNode(' '+w),p.nextSibling); }
  } else el.appendChild(document.createTextNode(w));
  const html=root.innerHTML;
  let text=''; try{ text=richToText(html); }catch(_){ globalThis.hatiQuiet?.('playbook:pbFitAdd (2)', _); return null; }
  if(!text) return null;
  return { text, html, block:at, blocks:blocks.length, add:true };
}

/* ---- ANOTHER CLAUSE'S ASK, PLACED IN ITS OWN BLOCK (owner, 11 Nov 2026) ----
   The ONE placing of pbDraftRead's `also` wording, for every door that takes
   it (the clause editor's carried card, the review window's Open, Prepare
   redlines' filing): the block numbered `ref` ("8.3") inside the clause, the
   wording ADDED after it (pbFitAdd), or for "to read" put in its place with its
   number kept. No numbered block: an add goes after the clause's last block; a
   replace answers null, because nothing says which words it would replace.
   Null where nothing would change. */
function pbRefBlock(bodyHtml,ref){
  const r=String(ref||'').replace(/\.$/,''); if(!r) return -1;
  const blocks=pbClauseBlocks(bodyHtml); if(!blocks) return -1;
  const re=new RegExp('^\\(?'+r.replace(/\./g,'\\.')+'(?![\\d.]\\d)');
  return blocks.findIndex(t=>re.test(t));
}
function pbPlaceAt(bodyHtml,ref,words,add){
  const w=String(words==null?'':words).trim(); if(!w) return null;
  const at=pbRefBlock(bodyHtml,ref);
  if(add) return pbFitAdd(bodyHtml,'',w,at);
  if(at<0) return null;
  const blocks=pbClauseBlocks(bodyHtml);
  if(_pbFitNorm(blocks[at]).includes(_pbFitNorm(w))) return null;
  const num=/^\s*(\(?\d+(?:\.\d+)*\)?\.?)\s+/.exec(blocks[at]);
  const html=pbSwapBlock(bodyHtml,at,(num&&!w.startsWith(num[1])?num[1]+' ':'')+w);
  if(!html||typeof window==='undefined'||!window.richToText) return null;
  let text=''; try{ text=richToText(html); }catch(_){ globalThis.hatiQuiet?.('playbook:pbPlaceAt', _); return null; }
  return text?{ text, html, block:at, blocks:blocks.length }:null;
}

/* THE NUMBER OUR POSITION ASKS FOR, read by the topic's OWN reader — the one
   precedent and the ladder already use — out of wording the workspace
   approved. Null where the position is not argued in a number at all
   (governing law, data protection), which is most of them, and null where no
   reader exists for the topic. Nothing is guessed and nothing is parsed here
   that is not parsed elsewhere by the same function. */
function pbPositionFigure(category,wordings){
  if(typeof window==='undefined') return null;
  const key=window.ruleKind?ruleKind(category):null;
  const topic=(key&&window.precedentTopicByKey)?precedentTopicByKey(key):null;
  if(!topic||!topic.unit||typeof topic.num!=='function'||!window.ladderFigure) return null;
  for(const w of (wordings||[])){
    const n=ladderFigure(topic,w);
    if(n!=null) return { n, unit:topic.unit, topic };
  }
  return null;
}

/* THE SMALLEST CHANGE THAT MEETS THIS POSITION ON A CLAUSE WE ALREADY HAVE, or
   null. `cl` is the located clause, `v` the verdict, and the two library
   wordings are passed in rather than re-read so this stays a pure reading.

   `text` is what gets FILED and compared (the whole clause as it would read);
   `preview` is the one block that moved, which is what a card shows — the two
   describe the same press and are deliberately not the same string, because a
   card that previewed the whole clause would look like the paste this exists
   to prevent. */
/* ---- THE ADDRESS, NOT THE SEATBELT (Young ruled 15 Sep 2026) ----
   *"why would a suggestion try and delete clauses nobody complained about or
   not impact by our standards?"*

   IT NEVER MEANT TO, and that is the whole answer. A suggested wording is a
   piece of text with NO ADDRESS ON IT — it does not know which part of which
   clause it belongs in — and the act that puts wording into a clause knows
   exactly one move: replace everything. So on a clause that is a CONTAINER (a
   numbered heading with six rules under it) a suggestion about one of them
   takes the other five with it. Not as a decision. As collateral.

   It was built that way because both sides of the swap are usually one
   paragraph: the library's own clauses are single paragraphs, and so is the
   position they carry. Swapping our paragraph for their paragraph is right
   until the other side writes six rules under one heading, which is ordinary
   drafting in a commercial agreement.

   THE ADDRESS ALREADY EXISTS AND WAS BEING THROWN AWAY. The finding quotes the
   wording it objected to; pbQuoteBlock reads the block out of that quote. That
   is precisely how the figure path has always kept the rest of a clause byte
   for byte. This is that same reading, offered to ANY wording rather than to a
   number alone — so the promise "only tackle where the misalignment is" stops
   being a property of one of the four suggestions and becomes a property of
   all of them.

   AND IT DEMOTES THE QUESTION TO A SEATBELT. Where an address is read nothing
   is lost, so pbUnquotedLoss counts zero and there is nothing to ask. The
   question is for the one case left — no address could be read — which is the
   only way a suggestion still replaces a whole clause.

   NULL IS AN HONEST ANSWER: no document, no blocks, no confident address, or
   wording that does not move the block it landed in. Every caller falls back
   to exactly what it had, so a stage without a DOM is byte-identical.

   READING ONLY. It files nothing, spends nothing and draws nothing. */
function pbFitInto(bodyHtml,quote,words){
  const w=String(words==null?'':words).trim();
  if(!w) return null;
  if(typeof window==='undefined'||!window.richToText) return null;
  const blocks=pbClauseBlocks(bodyHtml);
  if(!blocks||!blocks.length) return null;
  const at=pbQuoteBlock(bodyHtml,quote);
  if(at<0||blocks[at]==null) return null;
  /* The figure path's own no-op test, asked of the BLOCK rather than the
     clause: wording identical to what it replaces is not a change. */
  if(_pbFitNorm(w)===_pbFitNorm(blocks[at])) return null;
  /* THE SENTENCE, NOT THE PARAGRAPH, where the quote is one (owner, 13 Oct
     2026: Jambo's ask for 21.1 kept its quoted sentence and added one, and the
     filed change struck ALL of 21.1 — its number, its title and two sentences
     nobody asked about — "+69 −110"). The block is the paragraph; the quote is
     the address inside it. */
  /* A WHOLE-PARAGRAPH REWRITE KEEPS THE PARAGRAPH'S OWN NUMBER ("33.1",
     "(a)") where the wording leaves it off (owner, 13 Oct 2026: "33.1 Danish
     law applies." was struck number and all) */
  const num=/^\s*(\d+(?:\.\d+)*\.?|\(\d+\)|\([a-z]{1,4}\)|[a-z]\))\s+/i.exec(blocks[at]);
  const whole=(num&&!_pbFitNorm(w).startsWith(_pbFitNorm(num[1])))?num[1]+' '+w:w;
  const html=pbSpliceQuote(bodyHtml,at,quote,w)||pbSwapBlock(bodyHtml,at,whole);
  if(!html) return null;
  let text='';
  try{ text=richToText(html); }catch(_){ globalThis.hatiQuiet?.('playbook:pbFitInto', _); return null; }
  if(!text) return null;
  return { text, html, block:at, blocks:blocks.length };
}

/* ---- A CLAUSE'S NAME IS NOT PART OF ITS WORDING (Young reported it 21 Sep
   2026: "Copilot added the name of the clause when the name of the clause was
   already there. Ensure copilot does not duplicate information") ----
   MEASURED on the owner's own screen: the heading read *3. Stock Accuracy &
   Temperature SLA* and the wording proposed under it began *"3.  Stock
   Accuracy & Temperature SLA.  The Provider shall maintain..."* — the same
   seven words, printed twice, twelve pixels apart, with the second copy marked
   up as an insertion the counterparty is being asked to accept.

   THE PROMPT IS NOT THE WALL. AI_REDLINE_RULE already asks for the clause's own
   wording and a model may still open with the heading it can see; a tighter
   sentence is one more thing that can be ignored on any given answer, and the
   reader would still be looking at it. This is the wall, at the one reading
   every proposal goes through.

   IT REFUSES RATHER THAN GUESSES. It cuts only where the opening really is
   this clause's OWN name — folded free of its number, its punctuation and its
   case — and only where words are left after the cut. A clause whose first
   sentence happens to begin with a word from its heading is untouched, because
   the whole heading has to match. `headingText` is what the record holds;
   `headingHtml` is read only when there is no text, through the product's own
   richToText. */
function pbClauseHeadWords(cl){
  let h = String((cl && cl.headingText) || '').trim();
  if(!h && cl && cl.headingHtml && typeof window!=='undefined' && window.richToText){
    try{ h = String(richToText(cl.headingHtml)||'').trim(); }catch(_){ globalThis.hatiQuiet?.('playbook:pbClauseHeadWords', _); h=''; }
  }
  /* The drafter's own numbering is not part of the name — "3. Stock Accuracy"
     and "Stock Accuracy" are one heading. */
  return h.replace(/^\s*\(?[0-9]+(?:\.[0-9]+)*\)?[.)]?\s*/, '').trim();
}
const _pbHeadFold = t => String(t||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function pbDropRepeatedHeading(text, cl){
  const src = String(text==null?'':text);
  const head = pbClauseHeadWords(cl);
  const hf = _pbHeadFold(head);
  if(!src.trim() || hf.split(' ').filter(Boolean).length < 2) return src;
  /* THE DRAFTER'S OWN NUMBER COMES OFF FIRST, or the first full stop in
     "3.  Stock Accuracy" would end the opening after the digit. Then the
     opening is the run up to the first sentence end or line break, which is
     the most a repeated heading can be. */
  const after = src.replace(/^[\s\u00a0]*\(?[0-9]+(?:\.[0-9]+)*\)?[.)]?[\s\u00a0]*/, '');
  /* THE SEPARATORS A DRAFTER REALLY USES between a heading and its wording:
     a full stop, a dash, a colon or a middle dot. Widening the stop set is
     safe because the part before it still has to fold to the WHOLE heading. */
  const m = /^([^.\n\r\u2013\u2014:\u00b7]{1,140})[.\u2013\u2014:\u00b7]?[\s\u00a0]*/.exec(after);
  if(!m) return src;
  if(_pbHeadFold(m[1]) !== hf) return src;
  const rest = after.slice(m[0].length).replace(/^[\s\u00a0.]+/, '');
  /* NOTHING LEFT IS NOT AN ANSWER: a proposal that is ONLY the heading is
     handed back untouched, so the funnel's own no-op and empty-insert guards
     answer for it rather than this reading inventing a refusal. */
  return /\p{L}/u.test(rest) ? rest : src;
}
function pbFitWording(cl,v,preferred,draft,how){
  /* THE WALL, AT THE TOP, so both branches and both callers inherit it. */
  if(draft) draft = pbDropRepeatedHeading(draft, cl);
  const body=cl&&cl.bodyHtml;
  const blocks=pbClauseBlocks(body);
  const n=blocks?blocks.length:0;
  const fig=pbPositionFigure(v&&v.category,[preferred,v&&v.position]);
  if(fig&&body&&typeof window!=='undefined'&&window.ladderWriteFigure&&window.richToText&&blocks){
    const at=pbQuoteBlock(body,v&&v.quote);
    if(at>=0&&blocks[at]!=null&&ladderFigure(fig.topic,blocks[at])!=null){
      const was=blocks[at];
      const now=ladderWriteFigure(was,fig.n,fig.unit);
      if(now&&_pbFitNorm(now)!==_pbFitNorm(was)){
        const html=pbSwapBlock(body,at,now);
        let text='';
        if(html){ try{ text=richToText(html); }catch(_){ globalThis.hatiQuiet?.('playbook:pbFitWording', _); text=''; } }
        if(text) return { kind:'figure', text, preview:now, html, block:at, blocks:n };
      }
    }
  }
  if(draft){
    /* THE DRAFT TAKES THE FIGURE PATH'S ADDRESS TOO (15 Sep 2026). The prompt
       already requires the model's wording to be THIS CLAUSE'S own carrying the
       smallest change, so where the finding names a block that is where it
       goes and every other block comes through byte for byte. Where no address
       reads, it is the fragment it always was and the caller's seatbelt
       answers for it. */
    /* an instruction that ADDS a sentence is added, never swapped over the
       quote (pbDraftRead, 10 Nov 2026); already there, nothing to change */
    if(how&&how.add&&body){
      const added=pbFitAdd(body,v&&v.quote,draft);
      return added?{ kind:'draft', text:added.text, preview:String(draft), html:added.html, block:added.block, blocks:n }:null;
    }
    const into=body?pbFitInto(body,v&&v.quote,draft):null;
    if(into) return { kind:'draft', text:into.text, preview:String(draft),
      html:into.html, block:into.block, blocks:n };
    /* ---- AN UNADDRESSED DRAFT IS THE SMALLEST CHANGE ONLY WHERE THERE IS
       NOTHING ELSE IN THE CLAUSE TO LOSE (Young ruled it 21 Sep 2026) ----
       *"this avoids the current build where hati deletes an entire clause in
       its subclauses only to add a company standard which does not address
       other clauses that were deleted automatically."*
       MEASURED on the owner's own screen: "Replaces all 69 words — keeps
       none", drawn under the heading COPILOT'S DRAFT. pbFitInto found no
       address, so the model's whole-clause rewrite fell through as `fit` and
       the batch — which files the fitted wording unattended — filed it.
       IT ASKS THE WALL'S OWN READING, so the preview, the lead and the wall
       cannot disagree about what would be lost: pbUnquotedLoss counts the
       blocks the finding never named that would not survive, and answers 0 on
       a one-block clause, where a rewrite takes nothing away that nobody
       asked about. Above zero there is no smallest change, and NOTHING is the
       honest answer — the named wordings are still on the card for a person
       to press, and that press still asks. */
    if(pbUnquotedLoss(body,v&&v.quote,draft)>0) return null;
    return { kind:'draft', text:String(draft), preview:String(draft), html:null, block:-1, blocks:n };
  }
  return null;
}

/* THE WALL — HOW MUCH OF THIS CLAUSE WOULD GO THAT NOBODY ASKED ABOUT.
   Every block of the clause that does NOT survive into the proposed wording
   and that the finding's quote never named. Zero is the only safe answer for a
   filing a machine makes on its own; anything above it is the clause-7 fault,
   and a person has to say yes to it in words.

   Survival is judged on WORDS, not bytes: a block whose wording comes through
   with a figure or a phrase changed is not lost, and comparing text exactly
   would call every edited block a deletion. */
function pbUnquotedLoss(bodyHtml,quote,newText){
  const blocks=pbClauseBlocks(bodyHtml);
  if(!blocks||blocks.length<2) return 0;
  const q=_pbFitNorm(quote);
  const now=new Set(_pbFitWords(newText));
  let gone=0;
  blocks.forEach(t=>{
    const b=_pbFitNorm(t);
    if(!b) return;
    if(q&&(b.includes(q)||q.includes(b))) return;            /* the finding named it */
    const w=_pbFitWords(b);
    if(!w.length) return;
    let hit=0; for(const x of w) if(now.has(x)) hit++;
    if(hit/w.length<PB_QUOTE_MIN) gone++;                     /* its wording is not there any more */
  });
  return gone;
}

/* ---- heuristic playbook review (no key): deterministic clause checks ----
   ONE ANSWER PER STANDARD since fix 3 (23 Sep 2026): it walks the same list
   the Copilot check is sent — pbStandardsFor — so the two engines are asked
   the same questions and a reader who switches the key off sees the same rows.
   A standard with a RANGE is read for its figure first, exactly as the range
   pass read it; where the figure cannot be read, liability falls back to the
   presence check (it always did) and payment says missing (it always did). */
function playbookReviewHeuristic(c, text){
  const t=String(text||'').replace(/\s+/g,' '); const T=t.toLowerCase();   // read across the document's line wrapping
  const std=pbStandardsFor(c);
  const verdicts=[];
  const V=(category,status,quote,position,redline,escalate)=>verdicts.push({category,status,quote:quote||'',position:position||'',redline:redline||'',escalate:!!escalate});
  const sentence=re=>{ const m=t.match(re); return m?m[0].trim():''; };
  const presence=p=>{
    const cat=String(p.category||'').toLowerCase();
    if(cat==='governing law') return { present:/govern(?:ed|ing)[^.]*law/i.test(t), quote:sentence(/[^.]*govern(?:ed|ing)[^.]*law[^.]*\./i) };
    if(cat==='data protection') return { present:/data protection act|odpc|personal data|gdpr|data protection/i.test(t), quote:sentence(/[^.]*(data protection|personal data)[^.]*\./i) };
    if(cat==='confidentiality') return { present:/confidential/i.test(t), quote:sentence(/[^.]*confidential[^.]*\./i) };
    if(cat==='liability cap') return { present:/liab[^.]*cap|cap[^.]*liab|aggregate liability|limitation of liability/i.test(t), quote:sentence(/[^.]*liab[^.]*\./i) };
    if(cat==='stamp duty') return { present:/stamp dut/i.test(t), quote:sentence(/[^.]*stamp dut[^.]*\./i) };
    if(cat==='termination') return { present:/terminat/i.test(t), quote:sentence(/[^.]*terminat[^.]*\./i) };
    if(cat==='payment terms') return { present:/\b(?:payment|invoice)/i.test(t), quote:sentence(/[^.]*\b(?:payment|invoice)[^.]*\./i) };
    if(cat==='quality & rejection'){ const sb=(jxStandardsBody()||'').toLowerCase();
      return { present:new RegExp(`(${sb?sb+'|':''}reject|specification|spec\\b|quality)`,'i').test(t), quote:sentence(/[^.]*(reject|specification|quality)[^.]*\./i) }; }
    return { present:T.includes(cat), quote:'' };
  };
  std.standards.forEach(p=>{
    const cl=p.clause?clauseById(p.clause):null;
    if(p.range&&p.range.key==='paymentDays'){ const r=p.range, m=pbRangeRead(r.key,t);
      if(m){ const d=Number(m[1]); const ok=r.op==='<='?d<=r.value:d>=r.value; V(p.category, ok?'aligned':'deviation', m[0].trim(), r.note||`${r.op} ${r.value} days`, ok?'':clauseById('cl-pay')?.preferred||'', !ok&&p.escalate); }
      else V(p.category,'missing','',r.note||'Payment terms', clauseById('cl-pay')?.preferred||'', p.escalate);
      return; }
    if(p.range&&p.range.key==='liabilityMonths'){ const r=p.range, m=pbRangeRead(r.key,t);
      if(m){ const d=Number(m[1]); const ok=d>=r.value; V(p.category, ok?'aligned':'deviation', m[0].trim(), r.note||`≥ ${r.value} months`, ok?'':clauseById('cl-liab')?.preferred||'', !ok&&p.escalate); return; }
      /* no explicit months: the presence check below answers, as it did */ }
    if(String(p.category).toLowerCase()==='governing law'){
      /* Relative to the workspace, not to Kenya: the pack excludes the home
         market's own names, so switching the setting moves what counts as
         foreign without touching this line. */
      const seats=(typeof jxForeignMarkers==='function'?jxForeignMarkers():[]).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
      const foreign=seats?new RegExp(`laws?\\s+of\\s+(${seats})`,'i').test(t):false;
      if(foreign){ V(p.category,'deviation',presence(p).quote,`${jxAdjective()} law & forum`, cl?cl.preferred:'', true); return; } }
    const got=presence(p);
    if(got.present) V(p.category,'aligned',got.quote,cl?cl.name:p.note||'','',false);
    else V(p.category,'missing','',cl?cl.name:(p.note||p.category), cl?cl.preferred:'', p.escalate);
  });
  return { key:std.key, label:std.label, verdicts, source:'heuristic',
    standards:std.standards.length, checked:std.standards.length,
    categories:std.standards.map(x=>x.category) };
}
/* `opts.quiet` SUPPRESSES THE TOAST AND CHANGES NOTHING ELSE — see
   runContractBrief for why it exists. WHERE THERE IS NO ANSWER (nothing
   readable) the reason is handed back for the caller to print; WHERE THERE IS
   ONE — the heuristic below, which is a real check against the standards — a
   quiet caller falls through to it exactly as a loud one does, or it would be
   quieter AND worse. Every existing caller passes nothing. */
/* ---- WHAT THE REVIEW READS, AND THE FLOOR UNDER IT — named once ----
   (A12, 11 Sep 2026.) runPlaybookReview refused a document under 120
   characters inline; "Prepare redlines" greys its row on the SAME rule, and a
   second copy of "is there anything readable here" is how the row and the
   runner come to disagree about one document. The server mirrors the floor as
   COPILOT_PB_TEXT_MIN. */
const PB_TEXT_MIN=120;
function playbookText(c){ return isUpload(c) ? (c.upload&&c.upload.extractedText)||'' : (window.docPlainText?docPlainText(c):''); }
/* ---- WHAT THE REVIEW READ, SO IT CAN SAY WHETHER IT IS STALE ----
   (owner-approved 13 Sep 2026, the pre-signature check, phase 1.)

   The review recorded WHAT it found and never WHICH WORDING it found it in, so
   nothing could answer the question the signing door needs to ask: is the
   review on file about the wording that is about to be signed, or about
   wording from three rounds ago?

   THE SAME HASHER THE OBLIGATIONS READ ALREADY USES (simhash64, through
   obligationsReadStamp's own reading) so the two cannot come to disagree about
   what "the wording moved" means. Stamped HERE, once, on both branches — the
   model's and the heuristic's — rather than at the four sites that store the
   result, because a stamp at the stores is a stamp that will be forgotten at
   the fifth. */
/* THE SAME WORDS ARE FINGERPRINTED ONCE (owner, 11 Nov 2026; measured on GitHub: the Clauses tab on a 40-section
   contract spent 27 ms of one press fingerprinting the same wording again and again, because every reading that asks
   "is this still the wording I read" came through here). The last few wordings keep their fingerprint; a wording
   that differs by one letter is a different string and is worked out afresh. Nothing but the answer is kept. */
const PB_HASH_KEEP = 6;
const _pbHashMemo = [];
function playbookHashOf(text){
  try{
    if (typeof window.simhash64 !== 'function') return null;
    const t = String(text || '');
    for (const m of _pbHashMemo) if (m.t === t) return m.h;
    const h = String(simhash64(t));
    _pbHashMemo.unshift({ t, h });
    if (_pbHashMemo.length > PB_HASH_KEEP) _pbHashMemo.length = PB_HASH_KEEP;
    return h;
  }
  catch(_){ globalThis.hatiQuiet?.('playbook:playbookHashOf', _); return null; }
}
/* THE ONE READING OF "the review on file is about older wording".
     true  — it read something else
     false — it read this
     null  — we do not know (no review, or one filed before this was recorded)
   An absence is stated, never guessed: an older review is not fresh and is not
   stale either, and printing the second would be inventing a fact. */
function playbookStale(c){
  const r = c && c.playbook;
  if(!r || !r.wordingHash) return null;
  const now = playbookHashOf(playbookText(c));
  if(!now) return null;
  return String(r.wordingHash) !== now;
}
/* ---- A RE-RUN DOES NOT THROW AWAY WHAT SOMEBODY DECIDED (18 Sep 2026) ----
   REPORTED as the first of the seven repairs. HaTi tells you to re-run the
   standards check after every round of redlines, and every re-run built a
   fresh `c.playbook` and dropped the lot: the reason a colleague wrote when
   they accepted a departure, who they were, and the escalation they answered.
   The risk scan has always defended its dismissed findings — it keeps them in
   `c.scan.dismissed`, a sibling of the findings rather than a field on one —
   and this is the same defence, written for verdicts, which carry their
   decision ON the verdict and so cannot use that trick.

   THE PAIRING IS THE CATEGORY, IN ORDER. A category is not unique: the supply
   playbook carries "Liability cap" as a position AND as a range, so a map
   keyed on the category alone would hand both decisions to the first one. A
   queue per category, shifted in the order the verdicts are built, gives the
   first "Liability cap" the first one's decision, which is what a person
   reading the two rows would expect.

   AN ACCEPTANCE ANSWERS AN OPEN DEPARTURE, so it is carried onto `deviation`
   and `missing` and nowhere else: where the wording was actually fixed there
   is nothing left to accept, and keeping the stamp would let it resurface
   against a later departure nobody agreed to.

   AND IT SAYS WHEN THE WORDING MOVED UNDER IT. `signCheckAccept` records the
   quote it was answering, so a re-run can tell "the same departure, still
   there" from "they reworded it and it is still wrong". The second keeps the
   stamp — the reason and the name are a record and are never thrown away —
   and marks it `staleQuote`, which stops it SETTLING the row. Signing on an
   acceptance of wording that has since changed is the exact failure this
   check exists to prevent. An acceptance with no quote on it (one made before
   this was written) is carried as it stands: an absence is not a claim. */
function pbCarryDecisions(prev, next){
  if(!next || !Array.isArray(next.verdicts)) return next;
  const old = (prev && Array.isArray(prev.verdicts)) ? prev.verdicts : [];
  if(!old.length) return next;
  const queues = new Map();
  for(const v of old){
    if(!v || (!v.accepted && !v.escalation)) continue;
    const k = String(v.category||'');
    if(!queues.has(k)) queues.set(k, []);
    queues.get(k).push(v);
  }
  if(!queues.size) return next;
  const norm = x => String(x==null?'':x).replace(/\s+/g,' ').trim().toLowerCase();
  next.verdicts = next.verdicts.map(v=>{
    if(!v) return v;
    const q = queues.get(String(v.category||''));
    const was = (q && q.length) ? q.shift() : null;
    if(!was) return v;
    if(v.status!=='deviation' && v.status!=='missing') return v;
    const out = { ...v };
    if(was.escalation) out.escalation = was.escalation;
    if(was.accepted){
      const on = norm(was.accepted.quote);
      out.accepted = (on && on !== norm(v.quote)) ? { ...was.accepted, staleQuote:true } : was.accepted;
    }
    return out;
  });
  return next;
}
/* ---- AN AMENDMENT IS NOT MISSING WHAT ITS AGREEMENT SAYS (Young, 8 Oct
   2026: "this amendment was found to have 4 risks" — the head said 7, and the
   other 3 were standards "not in this document") ----
   A document filed UNDER an agreement (an amendment, an addendum, a statement
   of work…) changes or adds to that agreement and repeats nothing else, so a
   standard it does not mention is in the agreement it amends — never missing.
   Said as "Doesn't apply", with where it lives; a DEVIATION still counts,
   because an amendment that moves the liability cap off our standard is the
   very thing the check is for. Applied once, in this runner's stamp, which
   every caller that stores a check goes through. */
const pbAmendsAnother = c => !!(c && c.parentId && c.relation);
function pbInParentVerdicts(c, r){
  if(!pbAmendsAnother(c) || !r || !Array.isArray(r.verdicts)) return r;
  return { ...r, verdicts: r.verdicts.map(v => (v && v.status === 'missing')
    ? { ...v, status:'na', inParent:true, escalate:false } : v) };
}
async function runPlaybookReview(c,opts={}){
  let text = playbookText(c);
  /* A LIGHT ROW IS NOT AN EMPTY CONTRACT (the owner's list, 27 Sep 2026): in
     server mode an upload's text is left off the list row, so the review said
     "No readable clause text" until something else loaded the record. The
     record is loaded whole once before that answer is given. */
  if((!text || text.length<PB_TEXT_MIN) && c && !c._loaded && typeof window.ensureFull==='function'){
    try{ await window.ensureFull(c); }catch(_){}
    text = playbookText(c);
  }
  if(!text || text.length<PB_TEXT_MIN){
    if(opts.quiet) return { error:i18t('pb_no_readable_clause') };
    toast(i18t('pb_no_readable_clause'),'err'); return null; }
  const stamp = r0 => { const r = pbInParentVerdicts(c, r0); return (r && !r.error)
    ? { ...pbCarryDecisions(c && c.playbook, r), wordingHash:playbookHashOf(text), checkedAt:new Date().toISOString() } : r; };
  if(API_MODE() && state.aiConfigured){
    /* A HALF-FINISHED CHECK IS NEVER SAVED (fix 3, 23 Sep 2026). A cut-short
       answer and an empty one are refusals in words, handed back the way this
       runner already hands back "nothing readable" — a quiet caller gets the
       sentence, a loud one sees it — so no caller can store it and no screen
       can later read an unfinished check as a clean contract. */
    const refuse=key=>{ const why=i18t(key);
      if(opts.quiet) return { error:why, [key==='pb_cut_short'?'truncated':'empty']:true };
      toast(why,'warn'); return null; };
    let r=null;
    const std=pbStandardsFor(c);
    try{
      // The whole wording goes. A standards check reading only the front of an
      // agreement reports "aligned" on a contract whose deviation is at the
      // back, which is worse than not checking at all. Ceiling: aiDocChars.
      r=await api('ai/playbook','POST',{ text,
        playbook:{ label:std.label, positions:pbStandardsSent(std.standards), ranges:[] },
        kind:cKind(c), role:(typeof ourSideOf==='function')?ourSideOf(c):undefined }, { quiet:!!opts.quiet });
    }catch(e){ if(!opts.quiet) toast(i18t('pb_review_unavailable'),'warn'); }
    if(r&&r.notice) opts.notice=r.notice;
    if(r){
      if(r.truncated) return refuse('pb_cut_short');
      const got=pbAlignVerdicts(std.standards, r.verdicts||[]);
      if(!got.verdicts.length) return refuse('pb_came_back_empty');
      return stamp({ key:std.key, label:std.label, verdicts:got.verdicts, source:'ai',
        /* the side it was read as (the record's, ourSideOf; the server echoes what it allowed) */
        role:(r.role&&typeof r.role==='object')?{ pays:String(r.role.pays||''), nda:String(r.role.nda||'') }:null,
        standards:std.standards.length, checked:got.checked,
        categories:std.standards.map(x=>x.category) });
    }
  }
  return stamp(playbookReviewHeuristic(c, text));
}
/* ---- A CONTRACT NEVER CHECKED IS CHECKED THE FIRST TIME SOMEONE OPENS IT (owner picked "B", 19 Nov 2026) ----
   Every new contract is checked on arrival (contractArrived → triageRun's playbook step) and again when an agreed change
   moves the wording (triageWordingMoved). What still said "Not checked yet" were the ones that road never reached: older
   contracts, bulk imports, an upload whose box was left unticked. Opening one is now the press: ONE quiet check, the same
   reader and the same record as the Check press (runPlaybookReview → c.playbook, the same audit line), once a sitting.
   The owner's walls stand: never a private stream (jamboOnPress), their page, a viewer, or with no AI key; never over a
   check already kept; never beside the arrival reading still running. While it runs the Playbook fact says so; a refusal
   is said there too, with the Check press as its way forward (pbOpenCheckState, read by pd2Facts). */
const _pbOpenTried = new Set();
const _pbOpenState = new Map();
function pbOpenCheckMay(c){
  if (!c || !c.id || c.playbook) return false;
  /* NEVER ON A SIGNED CONTRACT (Deep Check FE16-9, decided by Claude's recommendation): no AI call is spent and nothing is
     written onto a signed record, the overnight checks' own rule (the server's isExecutedRow). Undo: remove this line. */
  if (c.status === 'Signed' || c.hash || (c.execution && c.execution.at)) return false;
  if (typeof window !== 'undefined' && window.PORTAL_MODE === true) return false;
  if (!(typeof API_MODE === 'function' && API_MODE() && typeof state === 'object' && state && state.aiConfigured)) return false;
  if (typeof canEdit === 'function' && !canEdit()) return false;
  if (typeof jamboOnPress === 'function' && jamboOnPress(c)) return false;
  if (c._triaging) return false;
  /* JAMBO READS ONCE (owner, 27 Nov 2026): the playbook check is part of the one read (readOnce); a contract not yet read
     is never checked on its own the first time it is opened */
  if (c.readFirst && !(c.triage && c.triage.at) && !(typeof window !== 'undefined' && typeof window.stkOf === 'function' && window.stkOf(c))) return false;
  return true;
}
function pbOpenCheckState(c){ return (c && !c.playbook && _pbOpenState.get(String(c.id))) || null; }
function pbOpenCheckRepaint(id){
  try { const on = (typeof window.pdContract === 'function') ? window.pdContract() : null;
    if (on && String(on.id) === id){ if (typeof window.pdGlanceRepaint === 'function') window.pdGlanceRepaint(); if (typeof window.igPaintPaper === 'function') window.igPaintPaper(); } } catch (_){ globalThis.hatiQuiet?.('playbook:pbOpenCheckRepaint (1)', _);}
  try { const s = (typeof window.mS === 'function') ? window.mS() : null;
    if (s && s.screen === 'contract' && String(state.activeId) === id && typeof window.mRender === 'function') window.mRender(); } catch (_){ globalThis.hatiQuiet?.('playbook:pbOpenCheckRepaint (2)', _);}
}
function pbCheckOnOpen(id){
  const c = (typeof getContract === 'function') ? getContract(id) : null;
  if (!pbOpenCheckMay(c)) return null;
  const k = String(c.id);
  if (_pbOpenTried.has(k)) return null;
  _pbOpenTried.add(k);
  _pbOpenState.set(k, { run: true });
  setTimeout(() => pbOpenCheckRepaint(k), 0);
  return Promise.resolve().then(() => runPlaybookReview(c, { quiet: true })).catch((err) => { globalThis.hatiQuiet?.('playbook:pbCheckOnOpen', err); return ({ error: i18t('pb_review_unavailable') }); }).then(r => {
    const live = (typeof getContract === 'function' && getContract(k)) || c;
    if (r && !r.error && Array.isArray(r.verdicts)){
      _pbOpenState.delete(k);
      if (!live.playbook){
        live.playbook = r;
        const sm = deviationSummary(live);
        if (typeof logAudit === 'function') logAudit(live, 'Playbook', `Reviewed against ${r.label} — ${sm.dev} deviation(s), ${sm.miss} missing`);
        if (typeof persist === 'function') persist(live);
      }
    } else _pbOpenState.set(k, { why: (r && r.error) || i18t('pb_review_unavailable') });
    pbOpenCheckRepaint(k);
    return r;
  });
}
function deviationSummary(c){
  const r=c.playbook; if(!r) return null;
  const dev=r.verdicts.filter(v=>v.status==='deviation').length;
  const miss=r.verdicts.filter(v=>v.status==='missing').length;
  const esc=r.verdicts.filter(v=>(v.status==='deviation'||v.status==='missing')&&v.escalate).length;
  /* `complete` rides beside `ok` (fix 3): ok says nothing open was FOUND,
     complete says every standard was ASKED — and only the two together may be
     read as "every standard is met". */
  return { dev, miss, esc, total:r.verdicts.length, ok:dev===0&&miss===0, complete:pbReviewComplete(r) };
}

/* ---- workspace playbook review panel (E4-T5) ----

   REDRAWN TO THE QUIET LIST (see the Contract Scan card, which reads the same
   way). It used to lead every row with a shouted status pill — ALIGNED,
   DEVIATION, MISSING — beside the category, then print the matched sentence,
   then the preferred position, then a link. Five things per row, on a panel
   that is scanned rather than read, and the one fact a reader actually wants
   from it — is anything wrong — was the hardest to pick out of the noise.

   So the status became a small coloured mark at the left, the category became
   the line you read, and everything else folds away until the row is opened.
   Nothing was dropped: the quoted wording, the preferred position and "apply
   as a redline" are all inside the row, exactly as the Scan card holds its own
   detail.

   BUT IT ARRIVES OPEN (changed 2026-08-11, asked for directly). The rows were
   shut on arrival, so pressing "Playbook review" and waiting for it produced a
   list of four headings and nothing you could act on — the quoted wording, the
   standard it misses and "apply as a redline" were all one press further away,
   four times over. You ran the review to read the findings; making you ask for
   each one again is asking twice.

   NOTE THE DELIBERATE ASYMMETRY WITH THE CHANGE CARDS, which are shut until
   somebody opens them (see "A CARD IS SHUT UNTIL SOMEBODY OPENS IT"). That
   rule exists because a busy round arrives as forty cards and a wall of open
   ones is unreadable. A playbook review is a handful of findings a reader
   opened a panel specifically to read, and it is the whole content of that
   panel. The number, and whether the list is the destination or the index, is
   what separates the two.

   SO THE SET RECORDS WHAT IS SHUT, not what is open — the reader's exceptions
   rather than the default. Keyed by contract AND category: the old key was the
   row's INDEX, which is not a fact about anything, so row 2 folded on one
   contract came back folded on the next contract's unrelated row 2. Held in
   memory for the sitting, never persisted. */
window.pbUI = window.pbUI || { shut:new Set() };
const pbFoldKey = (c,v,i) => `${(c&&c.id)||'?'}::${String((v&&v.category)||i)}`;

const PB_MARK = {
  aligned:   { bg:'var(--st-green-bg)', fg:'var(--st-green-fg)', glyph:'&#10003;', word:'matches Our playbook' },
  deviation: { bg:'var(--st-amber-bg)', fg:'var(--st-amber-fg)', glyph:'!',        word:'off Our standard' },
  missing:   { bg:'var(--st-ruby-bg)',  fg:'var(--st-ruby-fg)',  glyph:'!',        word:'not in this document' },
  /* a standard with no occasion in this kind of contract (fix 3) — quiet grey,
     never a departure and never proposed */
  na:        { bg:'var(--st-gray-bg)',  fg:'var(--st-gray-fg)',  glyph:'&ndash;', word:'does not apply here' },
};
const _pbEsc = s => String(s==null?'':s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));

/* The one line under the category. It says what the verdict MEANS, in the
   reader's words rather than the engine's — "Our standard is ≤ 45 days" is a
   sentence; "deviation" is a label you have to translate first. */
/* ONE READING, TWO DRESSES (owner-reported 26 Aug 2026, off a scan card
   printing the literal characters "&middot;" where a separator belongs).

   This was ONE function and it returned MARKUP. The clause editor's scan rail
   needs the same sentence as plain text, so it stripped the tags out of the
   markup and escaped what was left — and stripping tags does not touch an
   ENTITY, so the ampersand was escaped a second time and "&middot;" arrived on
   screen as five visible characters.

   So the sentence is built once in plain characters and dressed once. Nothing
   on the playbook panel moves: `·` and `&middot;` render identically, and the
   only strings _pbEsc touches here are the position, exactly as before.

   THE STANDING RULE: a reading that has to serve a markup slot AND a text slot
   is built as text and dressed at the slot. Never dressed and then undressed —
   the undressing is lossy and the loss is silent. */
function pbVerdictWords(v){
  const pos=String((v&&v.position)||'').trim();
  const st=(v&&v.status)||'';
  if(st==='aligned') return pos ? `Matches Our playbook · ${pos}` : 'Matches Our playbook';
  if(st==='na') return i18t(v.inParent ? 'pb_na_in_parent' : 'pb_na_line');
  if(st==='deviation') return pos ? `Our standard is ${pos}` : 'Off Our standard';
  return pos ? `Not in this document · Our standard is ${pos}` : 'Not in this document';
}
function pbVerdictLine(v){ return _pbEsc(pbVerdictWords(v)); }
/* The pill on the header. Escalation outranks a plain count, because "two of
   these need Legal" is a different message from "two of these are open".

   AN EMPTY REVIEW IS NOT AN ALIGNED ONE. deviationSummary counts deviations and
   missing items, so a review that came back with NO verdicts at all — the
   Copilot route answering with an empty list, or a contract type with no
   positions behind it — scored zero of each and was reported as "aligned". A
   green badge over an empty list is the worst thing this panel can say: it
   tells a reader their contract was checked and passed when nothing was
   checked at all. So no verdicts, no pill, and the card says so in words. */
function pbHeadPill(sm){
  if(!sm||!sm.total) return '';
  const chip=(bg,fg,txt)=>`<span style="flex:none;font-size:var(--t-label);font-weight:var(--w-title);border-radius:var(--radius);padding:2px 9px;background:${bg};color:${fg}">${txt}</span>`;
  /* GREEN ONLY OVER A FINISHED CHECK (fix 3): nothing found in a check that
     did not ask about every standard is not "all aligned" — it is "not every
     standard answered", which the line under the heading says in words. */
  if(sm.ok) return sm.complete===true ? chip('var(--st-green-bg)','var(--st-green-fg)','all aligned') : '';
  if(sm.esc) return chip('var(--st-ruby-bg)','var(--st-ruby-fg)',`${sm.esc} to escalate`);
  const n=sm.dev+sm.miss;
  return chip('var(--st-amber-bg)','var(--st-amber-fg)',`${n} to fix`);
}

/* ---- WHAT HAS BEEN PROPOSED INTO THIS CONTRACT, READ OFF THE NEGOTIATION ----
   (owner-asked 10 Sep 2026, as the second half of retiring this panel's own
   Apply.)

   THIS LIST USED TO READ c.clauseInserts, A STORE WITH ONE WRITER — the very
   button that has just gone — so it would have drawn permanently empty. And it
   was already incomplete before that: a standard added from the clause
   editor's scan rail or the Playbook review window never wrote a row, so the
   panel's record of "clauses proposed" quietly missed two of the three doors.

   SO IT IS RE-POINTED RATHER THAN RETIRED, and that is the stronger half: it
   reads the negotiation's OWN pending insertClause asks, which is where every
   door lands, so the list finally covers all of them and there is one fewer
   store to keep in step. What it loses is a row for a proposal whose round has
   since closed and been archived — which is a proposal that is no longer
   pending, and this heading says "proposed".

   IT READS WITHOUT WRITING. `negoChanges` calls `negoInit`, which CREATES a
   negotiation and stamps clause ids into the stored wording; this panel is
   drawn on contracts that have never had one, so the record is read RAW —
   the trap negoClauseNamed already records against exactly this reading.

   THE SHAPE IS pbShowInsert'S OWN, so the "Show me" button beside each row is
   unchanged and still lands on the clause rather than on the negotiation. */
function pbProposedClauses(c){
  const out=[];
  for(const ch of ((c&&c.changes)||[])){
    if(!ch || ch.changeType!=='insertClause') continue;
    if(ch.withdrawn || ch.status==='superseded' || ch.status==='rejected') continue;
    if((ch.authorSide||'owner')!=='owner') continue;
    /* The row's own `x.name||'Clause'` is the fallback and always was — naming
       one here as well would be two answers to one question.

       AND THE SUB-LINE ONLY CLAIMS A PLACE WHERE THE RECORD HOLDS ONE. The
       panel's own path anchored every clause at the END of the document and
       the note said so; the negotiation's own path anchors AHEAD of the
       execution wording, which is why that door was retired — so a row for a
       clause added by the rail or the review window must not go on printing
       "proposed for the end of the document". `afterClauseId` is what the
       change records, and an absent one really is the end. */
    out.push({ name:String(ch.headingText||'').trim(),
      where:ch.afterClauseId?'awaiting':'end', at:ch.at||null, by:ch.author||null,
      changeId:ch.id||null, clauseId:ch.clauseId||null });
  }
  return out;
}
function renderPlaybookSection(c){
  const host=document.getElementById('playbook-section'); if(!host) return;
  const editable=canEdit()&&c.status!=='Signed';
  const r=c.playbook;
  const ins=pbProposedClauses(c);
  // the card must still render when a clause has been inserted but no review has
  // been run — otherwise the record of what was added would have nowhere to live
  /* Nothing run and nothing inserted → nothing to draw. The INVITATION to run
     a review moved to the Checks card at the top of this column (one row,
     beside the scan and the obligations); this card is where the VERDICTS go,
     and it stays away until there are some. It still draws for a contract with
     inserted clauses but no review, because that record has nowhere else to
     live. */
  if(!r && !ins.length){ host.innerHTML=''; return; }
  const sm=deviationSummary(c);
  /* The heading names the ENGINE THAT RAN, never the one that might have. The
     Scan card carries the same rule and the same reason: a panel headed
     "Copilot review" over checks a regular expression made is a lie the reader
     has no way to catch. */
  const head = (r && r.source==='ai') ? 'Jambo review &middot; vs Our playbook' : 'Playbook review &middot; vs Our playbook';
  const HEAD='font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-neutral-600);margin:0';
  const rowsHtml = r ? r.verdicts.map((v,i)=>{
    const m=PB_MARK[v.status]||PB_MARK.missing;
    const id=pbFoldKey(c,v,i);
    const open=!pbUI.shut.has(id);
    const detail = (v.quote || (pbVerdictOpen(v)&&v.position) || (editable&&v.redline));
    return `
    <div style="border-top:1px solid var(--color-divider)">
      <button ${detail?`data-pb-row="${_pbEsc(id)}"`:''} style="display:flex;align-items:flex-start;gap:9px;width:100%;text-align:left;border:0;background:none;font:inherit;color:inherit;padding:9px 2px;${detail?'cursor:pointer':'cursor:default'}">
        <span aria-hidden="true" style="flex:none;margin-top:1px;width:17px;height:17px;border-radius:50%;background:${m.bg};color:${m.fg};display:grid;place-items:center;font-size:var(--t-label);font-weight:var(--w-title);line-height:1">${m.glyph}</span>
        <span style="flex:1;min-width:0">
          <span style="display:block;font-size:var(--t-body);font-weight:var(--w-strong);color:var(--color-text);line-height:1.35">${_pbEsc(v.category)}</span>
          <span style="display:block;font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.45;margin-top:1px">${pbVerdictLine(v)}</span>
        </span>
        ${v.escalate&&pbVerdictOpen(v)?`<span title="${i18t('pb_needs_legal')}" style="flex:none;font-size:var(--t-figure);font-weight:var(--w-title);color:var(--st-ruby-fg)">escalate</span>`:''}
      </button>
      ${open&&detail?`<div style="padding:0 2px 10px 28px;display:flex;flex-direction:column;gap:6px">
        ${v.quote?`<div style="font-size:var(--t-label);line-height:1.6;color:var(--color-neutral-700);border-left:2px solid var(--color-divider);padding-left:9px;font-style:italic">&ldquo;${_pbEsc(String(v.quote).slice(0,220))}${String(v.quote).length>220?'&hellip;':''}&rdquo;</div>`:''}
        ${pbVerdictOpen(v)&&v.position?`<div style="font-size:var(--t-label);line-height:1.6;color:var(--color-neutral-700)"><b>${i18t('pb_our_standard')}</b> ${_pbEsc(v.position)}</div>`:''}
        ${''/* ---- THIS PANEL IS A READING, AND NOTHING ON IT FILES (owner-asked
               10 Sep 2026: "ONE DOOR ONTO ADDING A CLAUSE") ----
               It carried "Apply suggested wording as a redline", a FOURTH way
               to put a standard on the table, with its own filing path
               (applyClauseRedline) and its own landing rule — it anchored a new
               clause after the LAST clause in the document where the
               negotiation's own path deliberately anchors ahead of the
               execution wording, because text below a signature block can be
               argued as outside what was signed. Two doors onto one act do not
               fail; they drift, and these two already had.

               So the panel says what is missing or off standard and nothing
               more. ADDING STAYS WHERE IT IS: the clause editor's Playbook scan
               rail and the Playbook review window, both through
               rlFilePlaybookProposal, both now through negoAddNamedClause.

               WHAT IT COSTS, said out loud: a reader on the Document tab can no
               longer add a standard from there and must open the negotiation.
               `pb_apply_suggested` is STALE and left inert in both books. */}
      </div>`:''}
    </div>`;
  }).join('') : '';

  host.innerHTML=`
    <div style="padding:var(--s-3) 14px">
      <div style="display:flex;align-items:center;gap:var(--s-2);margin-bottom:${r?'2px':'8px'}">
        <h6 style="${HEAD};flex:1">${head}</h6>
        ${pbHeadPill(sm)}
      </div>
      ${!r
        ? `<p style="font-size:var(--t-meta);color:var(--color-neutral-700);line-height:1.55;margin:0">${i18t('pb_check_contract')}</p>`
        : !r.verdicts.length
        ? `<p style="font-size:var(--t-meta);color:var(--color-neutral-700);line-height:1.55;margin:0">${i18t('pb_came_back_with')} <b>${i18t('pb_nothing_to_report')}</b> ${i18t('pb_not_same_as_passing')} <b>${_pbEsc(r.label)}</b> ${i18t('pb_may_have_no_positions')} <b>${i18t('nav_our_standards')}</b>${i18t('pb_then_rerun')}</p>`
        : `<p style="font-size:var(--t-label);color:var(--color-neutral-500);margin:0 0 var(--s-1)">${r.standards!=null
            /* HOW MANY OF THE STANDARDS WERE ANSWERED, where the check says
               (fix 3). An older review never recorded it and keeps its old
               line rather than having a count guessed for it. */
            ? i18t('pb_checked_of',{k:Number(r.checked||0),n:Number(r.standards||0)})
            : `${i18t('pb_against_the')} <b>${_pbEsc(r.label)}</b> playbook`}${r.source==='ai'?'':' &middot; basic checks'}</p>
      <div>${rowsHtml}</div>`}
      ${ins.length?`<div style="margin-top:10px;border-top:1px solid var(--color-divider);padding-top:9px">
        ${''/* ---- THEY ARE PROPOSED, NOT INSERTED ----
               This said "Clauses inserted into this document", and they are
               not in the document: every door files one as a
               TRACKED CHANGE awaiting Accept or Reject, deliberately, so
               preferred wording gets a fingerprint and a decision like any
               other ask. The heading promised the opposite, and "Show me" then
               searched the Document tab — a clean read of the AGREED text,
               which by design does not contain a pending proposal. It could
               never find it, and reported that the clause "may have been
               edited or removed", which was untrue twice over. */}
        <div style="font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-neutral-500);margin-bottom:6px">${i18t('pb_clauses_proposed')}</div>
        ${ins.map((x,i)=>`<div style="display:flex;align-items:center;gap:var(--s-2);padding:3px 0">
          <span style="flex:none;color:var(--color-accent)">${icon('plus','w-3 h-3')}</span>
          <span style="flex:1;min-width:0">
            <span style="display:block;font-size:var(--t-meta);font-weight:var(--w-strong);color:var(--color-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_pbEsc(x.name||'Clause')}</span>
            <span style="display:block;font-size:var(--t-label);color:var(--color-neutral-500)">${clauseInsertNote(x.where)}${x.by?' &middot; '+_pbEsc(x.by):''}${x.at?' &middot; '+fmtDT(x.at):''}</span>
          </span>
          <button data-pb-jump="${i}" class="ui-btn ui-btn-sm" style="flex:none">${i18t('pb_show_me')}</button>
        </div>`).join('')}
      </div>`:''}
      ${editable?`<div style="margin-top:10px">
        <button id="pb-run" class="ui-btn ui-btn-sm" style="display:inline-flex;align-items:center">${icon('readpaper','w-3 h-3')} ${r?'Re-run':'Run'} playbook review</button>
      </div>`:''}
    </div>`;
  /* Expand/collapse is a repaint of this card only — the same shape the Scan
     card uses, and the reason the open set lives outside this function. */
  host.querySelectorAll('[data-pb-row]').forEach(b=>b.addEventListener('click',()=>{
    const id=b.getAttribute('data-pb-row');
    pbUI.shut.has(id)?pbUI.shut.delete(id):pbUI.shut.add(id);
    renderPlaybookSection(c);
  }));
  host.querySelectorAll('[data-pb-jump]').forEach(b=>b.addEventListener('click',()=>{
    const x=ins[Number(b.getAttribute('data-pb-jump'))]; if(!x) return;
    pbShowInsert(c,x);
  }));
  document.getElementById('pb-run')?.addEventListener('click',async()=>{
    const btn=document.getElementById('pb-run'); btn.disabled=true; btn.innerHTML=`<span class="animate-pulse">${i18t('pb_reviewing')}</span>`;
    const res=await runPlaybookReview(c);
    if(res){ c.playbook=res; logAudit(c,'Playbook',`Reviewed against ${res.label} — ${deviationSummary(c).dev} deviation(s), ${deviationSummary(c).miss} missing`); persist(c); }
    renderPlaybookSection(c); renderSignButton&&renderSignButton(c);
  });
}
/* ---- WHERE THAT CLAUSE WENT — ONE READING, TWO CALLERS (owner-reported
   10 Sep 2026: "When I click on apply this suggested wording it needs to take
   me where it has been added in the contract.") ----

   THE "Show me" BUTTON HAS DONE THIS SINCE IT WAS BUILT and Apply did not: it
   filed the change, repainted the room and left the reader on the Document tab
   with a toast telling them to go and look. So the journey existed and only the
   press that most needs it could not reach it. Lifted out of that button's own
   handler rather than copied, because two answers to "where did it go" is how
   the two come to land in different places.

   SHOW IT WHERE IT ACTUALLY IS. A proposal lives in the negotiation until it is
   accepted, so that is where this goes — the workbench, scrolled to the change.
   Only once it HAS been accepted is it in the document, and then the old
   document-side jump is the right one; try that first so an accepted clause
   still shows in place.

   THE SIDE PANEL COMES DOWN WITH IT, and closeModal is what does that: the
   panel openSidePanel draws wires its own ✕ to closeModal, so one call takes
   whichever of the two is up. A closeSidePanel() was written here first and
   there is no such function — a guarded call to a name nothing publishes is
   this codebase's most repeated defect, and it would have left the reader on
   the negotiation behind a drawer about the page they had just left. */
function pbShowInsert(c, x){
  if(!x) return false;
  if(jumpToInsertedClause(x.name)) return true;
  if(x.changeId && window.openRedlineWorkbench){
    if(window.closeModal) closeModal();
    openRedlineWorkbench(c.id);
    const cid=x.clauseId||x.changeId;
    /* THE SAME BEAT THE BUTTON HAS ALWAYS USED. The workbench mounts and paints
       before the jump can find a clause to scroll to. */
    setTimeout(()=>{ if(window.rlJumpToClause) rlJumpToClause(cid,{edit:false}); },420);
    return true;
  }
  toast(`“${x.name}” was proposed but its change can no longer be found — it may have been withdrawn`,'err');
  return false;
}
/* Insert a preferred clause as a redline addition (uses E2 redline text).

   An inserted clause used to be appended to the end of the document with no
   marker of any kind — no heading, no label, nothing in the workspace to say it
   had happened or where it had landed. In a contract that is not a small thing:
   you cannot review, negotiate or seal wording you cannot find. Every insertion
   now:

     · lands as a NAMED section, so it reads as a clause and not as an orphan
       paragraph glued to whatever came last;
     · says plainly where it went (the end of the document — the one place that
       cannot disrupt the existing clause numbering);
     · is recorded on the contract, listed in the review card, and jumpable to;
     · scrolls the document to it and flashes it, so the very first thing you
       see after inserting is the clause in its new home. */
function clauseInsertNote(where){
  /* Says what actually happened. "appended to the end of the document" read as
     a completed edit; it is a proposal sitting in the negotiation, and where it
     would land is the end of the document. */
  if(where==='end') return 'proposed for the end of the document · awaiting a decision';
  /* WHERE THE RECORD NAMES AN ANCHOR, THE PLACE IS NOT OURS TO STATE — the
     clause sits after whichever clause that is, and printing "the end of the
     document" would be this row asserting something the change does not say. */
  if(where==='awaiting') return 'proposed · awaiting a decision';
  return String(where||'');
}
/* ---- NO LIVE CALLER SINCE 10 Sep 2026, AND KEPT EXPORTED ALL THE SAME ----
   Its two callers were the panel's "Apply suggested wording as a redline",
   retired that day on the owner's ask for ONE door onto adding a clause, and
   openClausePicker's DEFAULT onPick — already dead, because that picker's one
   caller (#nego-insert-lib) passes its own.

   This file's convention for a builder whose feature has gone is negoCounter-
   LineHtml's: keep it exported rather than delete it, so a third caller cannot
   bring the feature back through a door nobody remembered — and here that
   matters more than usual, because this path anchors a new clause after the
   LAST clause in the document while the negotiation's own deliberately anchors
   AHEAD of the execution wording. It also writes c.clauseInserts, a store
   nothing reads any more.

   IT IS POINTED AT negoAddNamedClause ANYWAY, so a caller revived later
   inherits the wall by construction rather than by remembering — and its old
   guard named negoDupClauseAsk, a model function that no longer exists, which
   would have been a silent no-op: this codebase's most repeated defect.
   f279 asserts it has no caller.

   AND THE JOURNEY AT THE END OF IT WENT UNREACHABLE WITH IT, said out loud
   rather than left to be discovered. pbShowInsert(c,row) below is the answer to
   the owner's own report of the same morning — "when I click on apply this
   suggested wording it needs to take me where it has been added" — and it was
   put HERE because this was the press that needed it. Neither surviving door
   walks the reader to the clause: both are mid-task on a page the paper is
   already beside, and jumping away on every press would throw them out of the
   list they are working through. The walk is still one press away on every row
   of the proposed list above, which since the same day covers those two doors
   for the first time. */
async function applyClauseRedline(c, clauseText, label){
  if(!clauseText) return null;
  const name=String(label||'Clause').trim();
  const u=(window.currentUser?currentUser():null);

  /* PREFERRED WORDING IS A PROPOSAL, NOT AN EDIT.

     This used to append the clause straight onto c.redlineText — the document
     simply grew, with nothing to review and nothing to accept. That was the
     same untracked editing the negotiation model replaced everywhere else, and
     it was reachable from the Docs page, which is now for reading, checking and
     signing only.

     So it files a tracked insertClause change instead: it gets a fingerprint, a
     hash, a place in the chain and an Accept/Reject like any other ask. Both
     callers benefit — the clause library and the playbook review's "apply this
     wording" — because the destination changed, not each button. */
  if(window.negoInsertClause && window.negoInit){
    negoInit(c);
    const clauses=(window.negoClauseList?negoClauseList(c):[]);
    const after=clauses.length?clauses[clauses.length-1].clauseId:null;
    /* The heading is written the way THIS paper writes headings — see
       clauseHeadingFor; the playbook's own insert asks the same one call. */
    const heading=(window.clauseHeadingFor?clauseHeadingFor(name,clauses):name);
    /* ---- A STANDARD THAT IS ALREADY HERE IS SAID BEFORE IT IS ADDED ----
       (owner-reported 10 Sep 2026.) THE THIRD DOOR onto this act, and it asks
       the SAME reading with the SAME words as the others: no door here writes a
       sentence of its own, so four surfaces cannot come to warn about four
       different things.

       IT REFUSES NOTHING — REVERSED IN PLACE 10 Sep 2026 (owner-asked: "Today
       it is a question that refuses nothing. I want it to be impossible.").
       What stood here was that two clauses on one subject is sometimes exactly
       what somebody wants and only the reader can tell. The owner has met that
       dialog and ruled the other way, and the half of the reasoning that
       survives is the half that mattered: the reader still has a way forward,
       it is simply the RIGHT one — open the ask that is already there and
       change its wording, or withdraw it.

       REFUSED BEFORE ANYTHING IS WRITTEN, which is why the wall sits inside the
       one act rather than after the filing: negoInsertClause files, stamps a
       fingerprint and pushes a row; a refusal after that would be refusing
       something that had already happened.

       AND THIS BUILDER HAS NO LIVE CALLER (see the note at the top of it). It
       is pointed at the one act anyway, so a caller revived later inherits the
       wall by construction rather than by remembering — a guard here naming a
       model function that no longer exists would be a silent no-op, which is
       this codebase's most repeated defect. */
    const bag={ side:'owner', author:(u&&u.name)||'This workspace',
      summary:`Preferred wording inserted from the playbook — ${name}` };
    const add=window.negoAddNamedClause;
    const ch=add
      ? await add(c, { headingText:heading, afterClauseId:after,
          bodyHtml:(window.textToRich?textToRich(clauseText):`<p>${String(clauseText)}</p>`) }, bag)
      : await negoInsertClause(c, after,
          { headingText:heading, bodyHtml:(window.textToRich?textToRich(clauseText):`<p>${String(clauseText)}</p>`) }, bag);
    if(!ch && bag.refused){ toast(bag.refused.message,'warn'); return null; }
    if(ch){
      /* clauseId as well as changeId: the workbench scrolls to a CLAUSE, and
         without it "Show me" reaches the negotiation and then stops. */
      const row={ name, where:'end', at:nowISO(),
        by:(u&&u.name)||'System', changeId:ch.id, clauseId:ch.clauseId||null };
      c.clauseInserts=(c.clauseInserts||[]).concat([row]);
      logAudit(c,'Playbook',`Preferred wording (${name}) proposed as ${'#'+ch.id} — it is a tracked change awaiting a decision, not an edit to the document`);
      persist(c); renderWorkspace();
      /* ---- AND IT TAKES YOU THERE (owner-reported 10 Sep 2026) ----
         "When I click on apply this suggested wording it needs to take me where
         it has been added in the contract."

         It filed, repainted the room and left the reader on the Document tab
         with a toast telling them to go and look — so the one press that most
         needs the journey was the one press that could not reach it, while the
         "Show me" button eight rows down had done exactly this since it was
         built. pbShowInsert is that button's own reading, lifted out rather
         than copied, so the two cannot land in different places.

         THE TOAST STILL SPEAKS, and it says what happened rather than what to
         do next: the reader is now looking at the clause, so "review it in the
         negotiation" would be telling them to go where they already are. What
         it names is the fingerprint, which is the fact the screen does not
         carry — and it is 'ok' rather than silent, because a bare call prints
         nothing and this act leaves a record.

         THE JOURNEY IS LAST. persist and renderWorkspace run first, so a
         failure anywhere in the walk cannot cost the filing. */
      toast(i18t('pb_proposed_as',{name,id:'#'+ch.id}),'ok');
      pbShowInsert(c,row);
    }
    return ch;
  }
  if(window.toast) toast(i18t('pb_nego_unavailable'),'err');
  return null;
}

/* Scroll the document to an inserted clause and flash it.

   Matches the LAST occurrence of the clause name, because a clause can be
   inserted more than once and the most recent one is the one being asked about.

   The hard part is that "the clause" is not always an element. A formatted
   document gives us the <h3> we wrote and the blocks after it. A PLAIN-TEXT
   document does not: documentTextHtml renders the whole body as one
   `white-space:pre-wrap` block, so the smallest element containing the clause is
   the entire contract — which is why highlighting "the block" lit up the whole
   page. There, the clause has to be found as a RANGE OF TEXT and wrapped for the
   duration of the flash, then unwrapped again. */
function _clauseFlashClear(root){
  root.querySelectorAll('.clause-flash').forEach(el=>{
    if(el.hasAttribute('data-clause-flash-wrap')){
      const p=el.parentNode; if(!p) return;
      while(el.firstChild) p.insertBefore(el.firstChild, el);
      el.remove(); p.normalize();
    } else el.classList.remove('clause-flash');
  });
}
/* Where the clause sits in the document's text: from its name to the start of
   the next heading-like line, or to the end. */
function _clauseTextSpan(text, name){
  const NAME=String(name||'').toUpperCase();
  if(!NAME) return null;
  const start=text.lastIndexOf(NAME);
  if(start<0) return null;
  // a blank line followed by an ALL-CAPS line is the next section starting
  const re=/\n[ \t]*\n(?=[^a-z\n]{4,}[\n$])/g;
  re.lastIndex=start+NAME.length;
  const m=re.exec(text);
  return { start, end: m ? m.index : text.length };
}
/* Map character offsets in a subtree's text to a DOM Range. */
function _rangeFromOffsets(root, start, end){
  const w=document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let pos=0, sn=null, so=0, en=null, eo=0, n;
  while((n=w.nextNode())){
    const len=n.nodeValue.length;
    if(sn===null && pos+len>start){ sn=n; so=start-pos; }
    if(sn!==null && pos+len>=end){ en=n; eo=end-pos; break; }
    pos+=len;
  }
  if(!sn||!en) return null;
  try{ const r=document.createRange(); r.setStart(sn,Math.max(0,so)); r.setEnd(en,Math.max(0,eo)); return r; }
  catch(e){ globalThis.hatiQuiet?.('playbook:_rangeFromOffsets', e); return null; }
}
function jumpToInsertedClause(name){
  const canvas=document.getElementById('doc-canvas'); if(!canvas) return false;
  const want=String(name||'').trim();
  if(!want) return false;
  _clauseFlashClear(canvas);

  // ---- formatted document: the heading we wrote, plus its body ----
  const heads=Array.from(canvas.querySelectorAll('h1,h2,h3,h4'))
    .filter(h=>(h.textContent||'').trim().toLowerCase()===want.toLowerCase());
  if(heads.length){
    const head=heads[heads.length-1];
    const lvl=Number(head.tagName[1]);
    const run=[head];
    for(let el=head.nextElementSibling; el; el=el.nextElementSibling){
      // stop at the next heading of the same or higher rank — that is the next clause
      if(/^H[1-4]$/.test(el.tagName) && Number(el.tagName[1])<=lvl) break;
      run.push(el);
    }
    run.forEach(el=>el.classList.add('clause-flash'));
    try{ head.scrollIntoView({behavior:'smooth', block:'center'}); }catch(e){ globalThis.hatiQuiet?.('playbook:jumpToInsertedClause (1)', e); head.scrollIntoView(); }
    setTimeout(()=>run.forEach(el=>el.classList.remove('clause-flash')), 2600);
    return true;
  }

  // ---- plain text: wrap just the clause's own characters ----
  const span=_clauseTextSpan(canvas.textContent||'', want);
  if(span){
    const range=_rangeFromOffsets(canvas, span.start, span.end);
    if(range){
      const mark=document.createElement('span');
      mark.className='clause-flash';
      mark.setAttribute('data-clause-flash-wrap','1');
      let ok=true;
      try{ range.surroundContents(mark); }
      catch(e){ globalThis.hatiQuiet?.('playbook:jumpToInsertedClause (2)', e);
        try{ mark.appendChild(range.extractContents()); range.insertNode(mark); }
        catch(e2){ globalThis.hatiQuiet?.('playbook:jumpToInsertedClause (3)', e2); ok=false; }
      }
      if(ok){
        try{ mark.scrollIntoView({behavior:'smooth', block:'center'}); }catch(e){ globalThis.hatiQuiet?.('playbook:jumpToInsertedClause (4)', e); mark.scrollIntoView(); }
        setTimeout(()=>_clauseFlashClear(canvas), 2600);
        return true;
      }
    }
  }

  // ---- not found: it went to the end, so go there rather than do nothing ----
  const scroller=canvas.closest('.scroll-thin')||canvas.parentElement;
  if(scroller) scroller.scrollTo({ top:scroller.scrollHeight, behavior:'smooth' });
  return false;
}

function openClausePicker(c, opts){
  const lib=clauseLibrary();
  /* ---- THE SIGN ON THE FOURTH DOOR (owner-asked 10 Sep 2026) ----
     negoAddNamedClause is the WALL and this row can know before the press, so
     it says so and offers nothing rather than refusing after it. The heading is
     built the way the filing will build it — the same one call — or the sign
     would be answering about a different name from the wall. Null where the
     model is not loaded, which draws the list exactly as it drew before.

     AND IT READS WITHOUT WRITING: negoClauseList calls negoInit, which CREATES
     a negotiation and stamps clause ids into the stored wording, so DRAWING a
     row would start one. It is asked only where a negotiation already exists —
     which costs nothing, because negoDupClauseStop's own reading is guarded the
     same way and answers null there too, so the sign and the wall still agree. */
  const clauses=(c&&c.negotiation&&window.negoClauseList)?negoClauseList(c):[];
  const stopFor=cl=>(!window.negoDupClauseStop||!c)?null
    :negoDupClauseStop(c, window.clauseHeadingFor
      ? clauseHeadingFor(cl.name, clauses)
      : cl.name);
  openModal(`
    <div class="p-6">
      <h3 class="font-serif font-600 text-lg text-ink mb-1">${i18t('pb_insert_from_library')}</h3>
      ${''/* No 50vh cap: the side panel this now opens in scrolls itself, and
             a scroll box inside a scroll box is two bars for one list. */}
      <div class="space-y-2">
        ${lib.map(cl=>{ const stop=stopFor(cl); return `<div class="rounded-lg border border-line bg-white p-3">
          <div class="flex items-center gap-2"><span class="text-[10px] font-mono text-ink/45">${cl.category}</span>
            <span class="text-[12.5px] font-600 text-ink">${cl.name}</span>
            ${stop
              ? `<span class="ml-auto text-[11px] font-600 text-ink/55" title="${_pbEsc(stop.message)}">${i18t('ng_dup_clause_here')}</span>`
              : `<button data-cl-ins="${cl.id}" class="ui-btn ui-btn-sm ui-btn-accent ml-auto">${i18t('pb_insert')}</button>`}</div>
          ${''/* The wording opens on a press (the pop-up diet, 13 Sep 2026):
                 the reader picks by name, then reads. */}
          <details class="mt-1"><summary class="text-[11px] text-ink/55 cursor-pointer">${i18t('pb_read_wording')}</summary>
            <div class="mt-1 text-[11px] text-ink/65">${_pbEsc(cl.preferred)}</div></details>
          ${stop?`<div class="mt-1 text-[11px] text-ink/55">${_pbEsc(stop.message)}</div>`:''}
        </div>`; }).join('')}
      </div>
      <div class="flex justify-end mt-4"><button id="cp-close" class="ui-btn">${i18t('act_close')}</button></div>
    </div>`);
  document.getElementById('cp-close').addEventListener('click',closeModal);
  /* ---- NO DEFAULT, AND THAT IS THE POINT (owner-asked 10 Sep 2026) ----
     This defaulted to applyClauseRedline — a second filing path with its own
     landing rule and no wall against duplicates. It was already dead, because
     this picker's one caller passes its own onPick; leaving it wired is
     precisely the "third caller brings the feature back through a door nobody
     remembered" that keeping the builder exported is meant to prevent. A
     picker opened with nothing to do with what it picks does nothing. */
  const onPick=(opts&&typeof opts.onPick==='function')?opts.onPick:null;
  document.querySelectorAll('[data-cl-ins]').forEach(b=>b.addEventListener('click',()=>{ const cl=clauseById(b.getAttribute('data-cl-ins')); closeModal(); if(onPick) onPick(cl); }));
}

Object.assign(window,{pbOpenCheckMay,pbOpenCheckState,pbCheckOnOpen,pbAmendsAnother,pbInParentVerdicts,PB_TYPE_PATTERNS,PB_STEM_SAYS,pbTypeWords,DEFAULT_CLAUSE_LIBRARY,DEFAULT_PLAYBOOK,pbCarryDecisions,PB_TEXT_MIN,playbookText,PB_RANGE_READERS,pbRangeRead,PB_QUOTE_MIN,PB_QUOTE_LEAD,pbClauseBlocks,pbQuoteBlock,pbSwapBlock,pbPositionFigure,pbFitWording,pbFitInto,pbUnquotedLoss,pbFitAdd,pbDraftRead,PB_DRAFT_ASK_RE,pbOwnRefs,pbRefBlock,pbPlaceAt,pbClauseHeadWords,pbDropRepeatedHeading,playbookKeyFor,clauseLibrary,playbook,savePlaybook,resolvePlaybook,clauseById,pbStandardsFor,pbStandardsSent,PB_SETTLED_STATUSES,pbVerdictOpen,pbAlignVerdicts,pbReviewComplete,pbReviewUsable,playbookReviewHeuristic,runPlaybookReview,playbookStale,playbookHashOf,deviationSummary,renderPlaybookSection,pbProposedClauses,applyClauseRedline,pbShowInsert,openClausePicker,jumpToInsertedClause,clauseInsertNote,pbVerdictWords,pbVerdictLine,pbHeadPill,pbFoldKey,_clauseTextSpan,_rangeFromOffsets,_clauseFlashClear,pbSpliceQuote});
