// HaTi — E1 metadata extraction ("file it for me"). Globals are
// window-attached (see components.js) so cross-module calls keep working.

/* Canonical metadata field set. Each contract may carry c.metadata with these
   keys and c.metadata.confidence[field] in {high,medium,low}. */
/* ---- WHAT KIND OF AGREEMENT IS THIS -- THE PRODUCT'S OWN WORDS, OFFERED ----
   (Young ruled 22 Sep 2026: *"make the contract type on the overview a
   dropdown too"*, the morning after the same ask for a party's role word.)

   THE FIELD STAYS FREE TEXT, because an uploaded document may call itself
   anything and a closed list would DROP whatever Copilot read off the paper.
   So this is the value-stream picker's own mechanism -- it OFFERS and never
   REFUSES: the twelve words below, whatever is already on the record first
   where it is not one of them, and a last row that types the document's own
   words straight onto it.

   AND THE WORDS ARE ENGLISH, WHICH IS THE OPPOSITE OF THE PARTY ROLE BESIDE
   IT, for a reason worth writing down. A party's role word is what THE PAPER
   calls them, so a Swedish contract says "Leverantor" and offering Swedish is
   right. This one is a MATCHING KEY: playbookKeyFor lowercases it and runs it
   past the built-in type patterns, copilotPlaybookKey on the server mirrors
   that pass for pass, and f133 requires the two hosts to answer the same key.
   A translated word would match none of them and take the baseline book
   instead of the right one, silently -- so this is the RECORD-keeps-English
   rule, the same one RELATION_DOC_WORD and the audit lines follow.

   THE TWELVE ARE READ OFF TEMPLATES, not typed here, so they are the SAME
   words cKind writes onto every drafted contract -- which is what makes an
   uploaded contract and a drafted one spell one type one way and resolve to
   one playbook. The literal is the FALLBACK for a stage without js/templates.js,
   written the way docLibWording carries its own fallback wording. */
const CONTRACT_TYPE_FALLBACK = Object.freeze(['Raw Material Supply','Packaging Supply',
  'Contract Manufacturing','Equipment Lease','Warehousing','Distribution Logistics',
  'Distributor','Retail Listing','Marketing Services','NDA','Lease','Professional Services']);
function contractTypeKinds(){
  try{
    const t=(typeof TEMPLATES!=='undefined')?TEMPLATES:null;
    if(t){ const out=[];
      for(const id in t){ const k=t[id]&&t[id].kind; if(k && out.indexOf(k)<0) out.push(k); }
      if(out.length) return out; }
  }catch(_){ globalThis.hatiQuiet?.('metadata:contractTypeKinds', _);}
  return CONTRACT_TYPE_FALLBACK.slice();
}
/* The sentinel a picker's last row carries. It is a screen's word for "let me
   type one" and MAY NEVER REACH THE RECORD -- every writer walls it. */
const META_PICK_OTHER = '__other__';
/* {v,l} pairs, the shape fieldOpt and every picker in this product reads.
   WHATEVER IS ALREADY ON THE RECORD LEADS where it is not on the list, so a
   reading of "Master Services Agreement" is never quietly replaced by opening
   the box. One reading, so any field that grows a `picks` list gets the same
   offers-never-refuses behaviour without a second copy of it. */
function metaPickOptions(words, current){
  const out=(words||[]).map(w=>({ v:String(w), l:String(w) }));
  const cur=String(current==null?'':current).trim();
  if(cur && !out.some(o=>o.v.toLowerCase()===cur.toLowerCase())) out.unshift({ v:cur, l:cur });
  return out;
}

/* THE RENEWAL TERM READ OFF THE WORDING, in months, or 0. Only a period
   that sits in a renewal sentence: the agreement's own initial term is not
   it. A number in figures wins over its spelt-out twin ("twelve (12)"). */
const META_NUM_WORDS={ one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12,
  eighteen:18, 'twenty-four':24, thirty:30, 'thirty-six':36 };
function metaRenewalTermRead(text){
  const t=String(text||'').replace(/\s+/g,' ');
  const re=/renew(?:s|ed|al)?\b[^.;]{0,120}?\b(?:for|by)\s+(?:a\s+|an\s+)?(?:further|successive|additional|consecutive|subsequent|like)?\s*(?:periods?|terms?)?\s*(?:of\s+)?(?:([a-z]+)[\s-]+)?\(?(\d{1,3})?\)?[\s-]*(year|month)s?\b/i;
  const m=re.exec(t);
  if(!m) return /renew(?:s|ed|al)?\b[^.;]{0,60}?\b(?:annually|yearly|(?:on\s+)?an\s+annual\s+basis|year\s+to\s+year)\b/i.test(t)?12:0;
  let n=m[2]?Number(m[2]):(META_NUM_WORDS[String(m[1]||'').toLowerCase()]||(/^(?:a|an|one)$/i.test(String(m[1]||''))?1:0));
  if(!n && !m[1] && !m[2]) n=1;
  if(!n) return 0;
  const months=/year/i.test(m[3])?n*12:n;
  return months>0&&months<=600?months:0;
}
/* "renews for 12 months", or '' — the ONE reading every surface prints. */
function renewalTermText(c){
  const n=Number(((c&&c.metadata)||{}).renewalTermMonths)||0;
  return n>0?i18tn('me_renews_for',n,{ n }):'';
}
const META_FIELDS = [
  { k:'counterparty',     get label(){ return i18t('me_counterparty'); },   type:'text' },
  /* `picks` is "free text, and here are words to offer". The TYPE is still
     text, so the extraction review screen and the upload confirm -- which both
     branch on type -- draw exactly the box they drew before, and a reading off
     the paper can still be corrected there in any words at all. */
  { k:'contractType',     get label(){ return i18t('me_contract_type'); },  type:'text',
    get picks(){ return contractTypeKinds(); } },
  /* CATEGORY is not contractType. contractType is the document's own words
     ("Raw Material Supply Agreement") and is free text, so nothing can count
     it. Category is a short closed list, which is what every figure that says
     "where the value sits" has to group by. */
  { k:'category',         get label(){ return i18t('me_category'); },       type:'select', opts:['customer','supplier','employment','lease','licence','partner','funding','other'] },
  { k:'effectiveDate',    get label(){ return i18t('me_effective_date'); }, type:'date' },
  { k:'expiryDate',       get label(){ return i18t('me_expiry_date'); },    type:'date' },
  { k:'value',            get label(){ return i18t('me_value'); },          type:'num'  },
  { k:'currency',         get label(){ return i18t('me_currency'); },       type:'text' },
  { k:'renewalType',      get label(){ return i18t('fa_renewal'); },        type:'select', opts:['auto-renew','fixed','evergreen','unknown'] },
  /* HOW LONG EACH AUTOMATIC RENEWAL RUNS (Young, 9 Oct 2026: "fix issue b").
     Without it a renewal past its end date could only be said as "probably
     renewed" — the server rolls the end date on by it (runAutoRenewals). */
  { k:'renewalTermMonths', get label(){ return i18t('me_renewal_term'); },  type:'num'  },
  { k:'noticePeriodDays', get label(){ return i18t('me_notice_days'); },  type:'num'  },
  { k:'governingLaw',     get label(){ return i18t('me_governing_law'); },  type:'text' },
  { k:'paymentTerms',     get label(){ return i18t('me_payment_terms'); },  type:'text' },
  /* ---- A JOB'S OWN TWO FACTS (owner picked "Pay section — the SAP way",
     17 Oct 2026) ----
     Asked only of an employment contract (`when`, read off the record's own
     category): the Overview's eight carry them in place of payment terms and
     the liability cap (ovEssKeys), and the contract's panel reads them in its
     tiles (bsJobTiles). Probation is whole months, as contracts state it. */
  { k:'jobTitle',          get label(){ return i18t('me_job_title'); },        type:'text', when:m=>String((m||{}).category||'')==='employment' },
  { k:'probationMonths',   get label(){ return i18t('me_probation_months'); }, type:'num',  when:m=>String((m||{}).category||'')==='employment' },
  /* ---- what an agreement leaves behind, and what it exposes ----
     These four are the ones a business carries after the work is done or
     while the price is out of its hands. They are read off the document like
     everything above; none of them asks anyone to type a number in. */
  { k:'retentionPct',        get label(){ return i18t('me_retention_pct'); },     type:'num' },
  { k:'retentionReleaseDays',get label(){ return i18t('me_retention_release'); }, type:'num' },
  { k:'warrantyMonths',      get label(){ return i18t('me_warranty_months'); },   type:'num' },
  { k:'liabilityCapped',     get label(){ return i18t('me_liability_cap'); },     type:'select', opts:['capped','uncapped','unclear'] },
  { k:'priceReview',         get label(){ return i18t('me_price_review'); },      type:'select', opts:['nochange','ceiling','indexed','open','unclear'] },
  /* ---- THE COMMERCIAL TERMS A TRADING AGREEMENT IS ACTUALLY ARGUED OVER
     (S2, owner-approved 16 Sep 2026) ----
     A supply or distribution agreement lives or dies on the rebate, the tier
     ladder, how long you have to reject a delivery and whether the appointment
     is exclusive. None of the four was anywhere in HaTi, so the Overview's own
     section could only ever have shown a dash for each. They are read off the
     document like every field above them and TYPED AS THE PAPER WRITES THEM:
     a rebate is "3% over 120,000 t", not a number, because the threshold is
     half the term and a bare percentage would be a figure with no meaning. */
  { k:'volumeRebate',        get label(){ return i18t('me_volume_rebate'); },     type:'text' },
  { k:'rebateTiers',         get label(){ return i18t('me_rebate_tiers'); },      type:'text' },
  { k:'rejectionWindowDays', get label(){ return i18t('me_rejection_window'); },  type:'num'  },
  { k:'exclusivity',         get label(){ return i18t('me_exclusivity'); },       type:'select', opts:['exclusive','nonexclusive','unclear'] },
  /* ---- THE TWO THE EXPOSURE REGISTER COUNTS AND NOTHING ELSE RECORDED
     (S10, 16 Sep 2026) ----
     Written exactly parallel to `liabilityCapped`, which is the field they
     stand beside on every screen: a short closed list, read off the document,
     with `unclear` as the honest answer where the wording does not settle it.
     WITHOUT THEM two of the exposure register's five rows would have to be
     derived from wording at draw time, which is a judgement the product would
     be making silently on a page a lawyer reads as fact. */
  { k:'indemnityCapped',     get label(){ return i18t('me_indemnity_cap'); },     type:'select', opts:['capped','uncapped','none','unclear'] },
  { k:'terminateForConvenience', get label(){ return i18t('me_terminate_conv'); }, type:'select', opts:['yes','no','unclear'] },
  /* ---- THE THREE NEARLY EVERY AGREEMENT HAS, AND NOTHING RECORDED
     (Young ruled 21 Sep 2026: "the fields there should be ones that are found
     in most contracts no matter the type of contract" — and, of the three,
     "take all three") ----
     Confidentiality, how a dispute is settled and whether the agreement can be
     handed to somebody else are in an NDA, a lease, a licence, an employment
     contract and a supply agreement alike. None of the three was anywhere in
     HaTi, so the Overview's own deal card could only ever have been shaped by
     the terms that ARE recorded — which is why it read like a supply contract.

     TWO ARE TEXT AND ONE IS A LIST, and that is a judgement about each:
     confidentiality is "five years from disclosure" on one paper and
     "perpetual for trade secrets" on the next, and disputes is a forum AND an
     institution ("SCC arbitration, Stockholm"), so both are typed as the paper
     writes them — volumeRebate's own reasoning. Assignment really is a short
     closed list, and it is written exactly parallel to liabilityCapped beside
     it, with `unclear` as the honest answer where the wording does not settle
     it. */
  { k:'confidentiality',  get label(){ return i18t('me_confidentiality'); }, type:'text' },
  { k:'disputes',         get label(){ return i18t('me_disputes'); },        type:'text' },
  { k:'assignment',       get label(){ return i18t('me_assignment'); },      type:'select', opts:['consent','free','prohibited','unclear'] },
];
/* One table for every select option in META_FIELDS. GETTERS, not literals: an
   object literal of translated strings freezes whatever language was current
   when the module loaded, and this file loads once. Note 'fixed' belongs to
   renewalType only — the price option is 'nochange' precisely so the two
   cannot collide in here. */
const META_OPT_LABEL = {
  get ''(){ return '—'; },
  get 'auto-renew'(){ return i18t('mo_auto_renew'); },
  get fixed(){ return i18t('mo_fixed'); },
  get evergreen(){ return i18t('mo_evergreen'); },
  get unknown(){ return i18t('mo_unknown'); },
  get customer(){ return i18t('mo_customer'); },
  get supplier(){ return i18t('mo_supplier'); },
  get employment(){ return i18t('mo_employment'); },
  get lease(){ return i18t('mo_lease'); },
  get licence(){ return i18t('mo_licence'); },
  get partner(){ return i18t('mo_partner'); },
  get funding(){ return i18t('mo_funding'); },
  get other(){ return i18t('mo_other_category'); },
  get capped(){ return i18t('mo_capped'); },
  get uncapped(){ return i18t('mo_uncapped'); },
  get exclusive(){ return i18t('mo_exclusive'); },
  get nonexclusive(){ return i18t('mo_nonexclusive'); },
  get unclear(){ return i18t('mo_unclear'); },
  get nochange(){ return i18t('mo_nochange'); },
  get ceiling(){ return i18t('mo_ceiling'); },
  get indexed(){ return i18t('mo_indexed'); },
  get open(){ return i18t('mo_open'); },
  /* S10's two. `none` is "there is no indemnity here", which is a different
     answer from `unclear` — "the wording does not settle it" — and the
     exposure register counts neither. */
  get none(){ return i18t('mo_none_stated'); },
  get yes(){ return i18t('mo_yes'); },
  get no(){ return i18t('mo_no'); },
  /* assignment's three. `free` cannot collide with any other field's option —
     this table is keyed by VALUE across every field in META_FIELDS, which is
     why the price option is 'nochange' and not 'fixed'. */
  get consent(){ return i18t('mo_assign_consent'); },
  get free(){ return i18t('mo_assign_free'); },
  get prohibited(){ return i18t('mo_assign_prohibited'); },
};
/* ---- THE RECORD KEEPS ENGLISH (21 Sep 2026) ----
   An audit line naming a field has to read the same a year later in whatever
   language the reader has since chosen, so it cannot use META_FIELDS' labels,
   which are translated getters. A SECOND TABLE OF ENGLISH NAMES WAS THE OTHER
   ANSWER AND IS THE WORSE ONE: two lists to keep in step, and the day they
   drift the trail names a field that no longer exists. The key IS the English
   name — `paymentTerms` — so it is simply spaced out, which cannot drift from
   the field set because it is derived from it. */
const metaEnName = k => String(k == null ? '' : k)
  .replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
const metaOptLabel = v => { const s=String(v==null?'':v);
  return (s in META_OPT_LABEL) ? META_OPT_LABEL[s] : s; };
/* ---- THE EFFECTIVE DATE A READING FOUND GOES WHERE THE OVERVIEW PRINTS IT
   (Young's go, 23 Sep 2026) ----
   Four doors copy what a reading found onto the record — the upload's own
   confirm (applyMetadata), the import queue's confirm (applyReviewedMeta), the
   import re-read (migRerunAi) and Fill from document. They copied the
   counterparty, the value and the expiry; only the last copied the effective
   date. So a date Copilot read, and a person CONFIRMED on the upload screen,
   was kept in the background (metadata) and never reached c.fields.effDate —
   the field the Overview prints, the check before signing compares, Copilot's
   own card reads and the room's Term is measured from. The Overview said "—"
   beside an expiry that had arrived through the very same press.

   ONE HELPER FOR ALL FOUR, so a fifth door is one call rather than a fifth copy
   of the rule. THE IMPORTER'S OWN BUILD (migBuildAndSave) IS DELIBERATELY NOT
   A CALLER: most of what it brings in is paper executed elsewhere, which is
   sealed the moment it lands (EXECUTED_IMMUTABLE freezes `fields`), and an
   unconfirmed machine reading written there could never be corrected. A
   working import takes the date when a person confirms it in the queue.
   ONLY AN ISO DAY IS A DAY (the ktDayDot lesson): anything else
   writes nothing, because a date box cannot hold it and a screen would print
   it as NaN. `overwrite` is the caller's own rule and only the import queue's
   confirm asks for it — there a person has just confirmed this very value,
   and that function already overwrites the expiry beside it. Everywhere else
   an answer already on the record is somebody's and is never replaced.
   Returns whether it wrote. */
const META_ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
function metaEffDateOnto(c, m, opts){
  if(!c || !m) return false;
  const day = String(m.effectiveDate == null ? '' : m.effectiveDate).trim();
  if(!META_ISO_DAY.test(day)) return false;
  const cur = String((c.fields && c.fields.effDate) || '').trim();
  if(cur === day) return false;
  if(cur && !(opts && opts.overwrite)) return false;
  c.fields = c.fields || {};
  c.fields.effDate = day;
  return true;
}
/* ---- A CONFIRMED REVIEW MERGES; IT NEVER REPLACES (the owner's list,
   27 Sep 2026) ----
   "Confirming a key-terms review replaces every recorded term. Anything typed
   on the Overview that the review did not include is lost without warning."
   Both confirm paths — applyMetadata (an upload's confirm, the settings
   backfill) and the import queue's applyReviewedMeta — wrote the dialog's
   answer over the whole record. The dialog carries only its own boxes, and a
   backfill fills those boxes from a FRESH reading, so a term somebody typed
   on the Overview was either dropped (a key the dialog does not draw: our
   party, the template's own answers, the evidence of an older reading) or
   blanked (a box the new reading could not fill — and the reviewer never saw
   the typed value, so they cannot have meant to clear it).

   THE ONE READING OF HOW A REVIEW LANDS, asked by both paths:
     · a key the review did not carry survives, untouched;
     · a box left EMPTY does not erase an answer already on file — empty is
       '' or null, a number not above nought (what an empty number box
       yields), or the honest "cannot tell" answers `unclear` / `unknown`,
       which a person's typed answer outranks;
     · anything else is what a person just confirmed, and it wins, with its
       confidence;
     · the evidence of what each value was read from is merged by key.
   Returns a NEW object; the caller assigns it. */
const META_NO_ANSWER = new Set(['unclear', 'unknown']);
function metaIsBlankAnswer(v){
  if(v == null) return true;
  if(typeof v === 'number') return !(v > 0);
  const t = String(v).trim();
  return t === '' || META_NO_ANSWER.has(t);
}
function metaMergeReviewed(prev, m){
  const old = (prev && typeof prev === 'object') ? prev : {};
  const out = Object.assign({}, old);
  const conf = Object.assign({}, (old.confidence && typeof old.confidence === 'object') ? old.confidence : {});
  const mc = (m && m.confidence && typeof m.confidence === 'object') ? m.confidence : {};
  for(const [k, v] of Object.entries(m || {})){
    if(k === 'confidence') continue;
    if(k === 'sourceSpans'){
      out.sourceSpans = Object.assign({}, (old.sourceSpans && typeof old.sourceSpans === 'object') ? old.sourceSpans : {},
        (v && typeof v === 'object') ? v : {});
      continue;
    }
    if(metaIsBlankAnswer(v) && !metaIsBlankAnswer(old[k])) continue;
    out[k] = v;
    if(k in mc) conf[k] = mc[k]; else delete conf[k];
  }
  out.confidence = conf;
  return out;
}
/* Kept because other modules read it directly. The values it holds are the
   same four renewal options, now answered by the one table above. */
const RENEWAL_LABEL = { get 'auto-renew'(){ return metaOptLabel('auto-renew'); },
  get fixed(){ return metaOptLabel('fixed'); }, get evergreen(){ return metaOptLabel('evergreen'); },
  get unknown(){ return metaOptLabel('unknown'); }, get ''(){ return '—'; } };

/* ---- heuristic fallback: no API key, extract what regex reliably can ---- */
/* a date as the paper writes it (2026-11-01 · 01/11/2026 · 1 November 2026 · 1st November, 2026), and its ISO day */
const DATE_ANY = '\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[\\/.]\\d{1,2}[\\/.]\\d{4}|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?[A-Za-z]{3,9},?\\s+\\d{4}';
function metaDateIso(s){
  const t = String(s || '').trim();
  let x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t); if (x) return `${x[1]}-${x[2]}-${x[3]}`;
  x = /^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/.exec(t); if (x) return `${x[3]}-${x[2].padStart(2, '0')}-${x[1].padStart(2, '0')}`;
  x = /^(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]{3,9}),?\s+(\d{4})$/.exec(t);
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  if (x && MON[x[2].slice(0, 3).toLowerCase()]) return `${x[3]}-${String(MON[x[2].slice(0, 3).toLowerCase()]).padStart(2, '0')}-${x[1].padStart(2, '0')}`;
  return null;
}
function heuristicExtract(text){
  // flatten the source document's line wrapping — these patterns read across
  // clauses ("…laws of the\nRepublic of Kenya") and would otherwise stop at a break
  const t = String(text||'').replace(/\s+/g,' '); const conf = {};
  const set = (o,k,v,c)=>{ if(v!=null && v!==''){ o[k]=v; conf[k]=c; } };
  const m = {};
  // dates: dd/mm/yyyy, d Month yyyy, yyyy-mm-dd
  const dates = [];
  const push = iso => { if(iso && !dates.includes(iso)) dates.push(iso); };
  const MON = {jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
  (t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/g)||[]).forEach(push);
  (t.match(/\b(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})\b/g)||[]).forEach(s=>{ const [d,mo,y]=s.split(/[\/.]/); push(`${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`); });
  (t.match(/\b(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})\b/g)||[]).forEach(s=>{ const p=s.match(/(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/); const mo=MON[p[2].slice(0,3).toLowerCase()]; if(mo) push(`${p[3]}-${String(mo).padStart(2,'0')}-${String(p[1]).padStart(2,'0')}`); });
  /* A DATE IS READ BESIDE ITS OWN WORDS, NEVER GUESSED FROM WHERE IT FALLS (user testing, 2 Dec 2026, #11: RL-001 got an
     end date of 31 Dec 2028 that the paper never gives — this took the EARLIEST date anywhere as the start and the
     LATEST as the end, so a notice day or a schedule's date became a term). The start is the date a start phrase
     names ("effective from", "commences on", "dated", "made on", "entered into on"); the end the date an end phrase
     names ("expires on", "until", "terminates on", "ends on", "valid until"). What no phrase names stays empty. */
  const near = (re) => { const x = new RegExp(re.source + '[^.;]{0,40}?(' + DATE_ANY + ')', 'i').exec(t); return x ? metaDateIso(x[x.length - 1]) : null; };
  set(m, 'effectiveDate', near(/\b(?:effective(?:\s+date)?|commenc\w*|start(?:s|ing)?(?:\s+date)?|dated|made\s+(?:on|this)|entered\s+into\s+(?:on|this))\b/), 'low');
  set(m, 'expiryDate', near(/\b(?:expir\w*|until|terminat\w*\s+on|end(?:s|ing)?\s+on|valid\s+(?:until|through)|through)\b/), 'low');
  void dates;
  // value: KES / Kshs / USD amounts
  /* every digit kept (fix brief, 2 Dec 2026, #1): "2.000.000" and "2 000 000" are two million, read by draft.js's one amount rule */
  const val = t.match(/\b(?:KES|Kshs?|USD|US\$|\$)\s*(\d{1,3}(?:[,.\s\u00a0]\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:\.\d+)?)\s*(million|m|bn|billion)?/i);
  if(val){ let n=(typeof window!=='undefined'&&typeof window.draftAmountNum==='function')?window.draftAmountNum(val[1]):Number(val[1].replace(/,/g,'')); const u=(val[2]||'').toLowerCase(); if(u==='million'||u==='m') n*=1e6; if(u==='bn'||u==='billion') n*=1e9; set(m,'value',n,'low'); const cur=/usd|\$/i.test(val[0])?'USD':(typeof jxCurrency==='function'?jxCurrency():'KES'); set(m,'currency',cur,'low'); }
  // governing law
  const gl = t.match(/govern(?:ed|ing)[^.]*\blaws?\s+of\s+([A-Z][A-Za-z &]+?)[.,\n)]/i);
  if(gl) set(m,'governingLaw',gl[1].trim().replace(/\s+the\s+$/i,''),'low');
  // payment terms
  /* ONE READING OF "WHAT COUNTS AS 30 DAYS" (the owner's list, 27 Sep 2026):
     the playbook's reader, which reads "thirty (30) days"; this copy did not. */
  const pay = (typeof window!=='undefined'&&typeof window.pbRangeRead==='function') ? window.pbRangeRead('paymentDays', t)
    : (t.match(/\bwithin\s+(?:[a-z]+(?:[\s-][a-z]+)?\s+)?\(?(\d{1,3})\)?\s+days\b[^.]*\b(?:invoice|payment|delivery)\b/i) || t.match(/\b(?:net|payment terms?)\s*[:\-]?\s*(?:[a-z]+(?:[\s-][a-z]+)?\s+)?\(?(\d{1,3})\)?\s*days\b/i));
  if(pay) set(m,'paymentTerms',pay[1]+' days','low');
  // notice period
  const notice = t.match(/\(?\b(\d{1,3})\)?\s+(?:days|months?)['’]?\s+(?:prior\s+)?(?:written\s+)?notice\b/i);
  if(notice){ let d=Number(notice[1]); if(/month/i.test(notice[0])) d*=30; set(m,'noticePeriodDays',d,'low'); }
  // renewal
  if(/automatically\s+renew|auto-?renew/i.test(t)) set(m,'renewalType','auto-renew','low');
  else if(/evergreen|continue\s+(?:indefinitely|until\s+terminated)/i.test(t)) set(m,'renewalType','evergreen','low');
  else if(/fixed\s+term|expires?\s+on|term\s+of\s+\d/i.test(t)) set(m,'renewalType','fixed','low');
  /* the renewal term: "renew for successive periods of twelve (12) months",
     "further one-year terms" — months, a year being twelve */
  { const rt=metaRenewalTermRead(t); if(rt) set(m,'renewalTermMonths',rt,'low'); }

  /* ---- category: first match wins, most specific first ----
     Deliberately ordered. "Employment" beats "services" because a contract of
     service says both; "lease" beats "supplier" because a lease of premises
     mentions rent and supply of services in the same breath. */
  const CAT = [
    ['employment', /contract of (?:service|employment)|employment agreement|the employee\b|staff contract|anställningsavtal/i],
    ['lease',      /\blease\b|tenancy|licence to occupy|the (?:landlord|tenant|lessor|lessee)\b|demised premises/i],
    ['licence',    /software (?:as a service|licence|license)|end.user licence|subscription (?:agreement|terms)|\bSaaS\b|licensed software/i],
    ['funding',    /\bgrant agreement\b|funding agreement|the (?:donor|grantor|grantee)\b|disburse(?:d|ment) of (?:the )?funds/i],
    ['partner',    /memorandum of understanding|consortium|partnership agreement|joint venture|implementing partner/i],
    ['supplier',   /\b(?:supply|purchase|procurement|vendor|subcontract)\w* agreement\b|the (?:supplier|vendor|subcontractor|seller)\b|purchase order/i],
    /* "the Employer" is the construction word for the customer — a works
       contract names neither. Read from the contractor's side, which is the
       side HaTi's user is on. A subcontract is caught by 'supplier' above,
       which is tested first for exactly that reason. */
    ['customer',   /\b(?:services|distribution|sale|reseller|framework)\w* agreement\b|the (?:customer|client|buyer|purchaser|distributor|employer)\b|scope of works?\b|contract for [^.]{0,24}works\b|\bworks contract\b/i],
  ];
  for(const [k,re] of CAT){ if(re.test(t)){ set(m,'category',k,'low'); break; } }

  // retention: the percentage held back, and how long before it comes home
  /* "retain 10%" is read on its own. The earlier patterns all required the word
     "retention" and the figure inside one sentence, which a numbered clause
     breaks: "2. RETENTION. The Employer shall retain 10%…" puts a full stop
     between them, and [^.] stops dead at it. Found by running a real roofing
     contract through the browser, not by reading the pattern. */
  const ret = t.match(/\bretain(?:s|ed|age)?\b[^.]{0,40}?(\d{1,2}(?:\.\d+)?)\s*(?:%|per\s?cent)/i)
           || t.match(/retention[^.]{0,60}?(\d{1,2}(?:\.\d+)?)\s*(?:%|per\s?cent)/i)
           || t.match(/(\d{1,2}(?:\.\d+)?)\s*(?:%|per\s?cent)[^.]{0,40}?\bretention\b/i);
  if(ret) set(m,'retentionPct',Number(ret[1]),'low');
  const rel = t.match(/retention[^.]{0,140}?(\d{1,3})\s*(days?|months?|years?)[^.]{0,80}?(?:practical completion|completion|handover|defects? liability|making good)/i)
           || t.match(/(?:released?|repaid|returned)[^.]{0,60}?(\d{1,3})\s*(days?|months?|years?)[^.]{0,60}?(?:practical completion|completion|handover)/i);
  if(rel) set(m,'retentionReleaseDays',unitDays(rel[1],rel[2]),'low');

  // defects liability / warranty period, always stored in months
  const war = t.match(/(?:defects?\s+liability|warrant(?:y|ies)|guarantee)\s+period[^.]{0,60}?(\d{1,3})\s*(days?|months?|years?)/i)
           || t.match(/warrants?[^.]{0,80}?for\s+(?:a\s+period\s+of\s+)?(\d{1,3})\s*(days?|months?|years?)\s+(?:from|after|following)/i);
  if(war){ const d=unitDays(war[1],war[2]); if(d>0) set(m,'warrantyMonths',Math.round(d/30),'low'); }

  // is our liability capped, and can the price move without our say-so
  if(/(?:aggregate|total)\s+liabilit\w+[^.]{0,120}?(?:shall not exceed|limited to|capped at)|liabilit\w+[^.]{0,60}(?:shall not exceed|capped at)/i.test(t))
    set(m,'liabilityCapped','capped','low');
  else if(/unlimited liabilit|liabilit\w+[^.]{0,60}shall not be limited|without limit(?:ation)? (?:as to|of) (?:amount|liability)|nothing[^.]{0,70}limits?[^.]{0,20}liabilit/i.test(t))
    set(m,'liabilityCapped','uncapped','low');

  if(/(?:increase|adjust|revis)\w*[^.]{0,90}?(?:shall not exceed|no more than|capped at|subject to a maximum of)\s*\d{1,2}\s*(?:%|per\s?cent)/i.test(t))
    set(m,'priceReview','ceiling','low');
  else if(/consumer price index|\bCPI\b|cost of living index|indexed? (?:to|in line with)|indexation/i.test(t))
    set(m,'priceReview','indexed','low');
  else if(/may[^.]{0,40}\b(?:vary|revise|increase|adjust)\b[^.]{0,40}\b(?:price|prices|rates?|fees?|charges)\b/i.test(t))
    set(m,'priceReview','open','low');
  else if(/(?:price|prices|rates?|fees?)[^.]{0,60}?(?:shall remain|remain) fixed|fixed for the (?:term|duration|period)/i.test(t))
    set(m,'priceReview','nochange','low');

  m.confidence = conf;
  return m;
}
/* days / months / years as written, in days. Months are 30 and years 365 —
   HaTi is reading a period out of prose, not settling an account on it. */
function unitDays(n, unit){
  const v=Number(n)||0, u=String(unit||'').toLowerCase();
  if(u.startsWith('year')) return v*365;
  if(u.startsWith('month')) return v*30;
  return v;
}

/* ---- what actually gets sent for extraction ----
   A blind head-slice sent the first eight to twelve pages of a long agreement
   and nothing else — but renewal, termination, notice and expiry clauses
   usually sit at the BACK, so exactly the fields the reminder system depends on
   were the ones most likely to be missing or wrong.

   Instead we assemble: the front (parties, recitals, definitions, commercial
   terms), the back (signature blocks, schedules, execution dates), and a window
   around every mention of the term-critical vocabulary — merged where they
   overlap, joined in original document order, with explicit markers so the
   model knows text was elided and does not infer anything from the gaps. */
const AI_PAYLOAD_MAX = () => Number((state.aiCfg&&state.aiCfg.limits&&state.aiCfg.limits.maxChars)||60000);
const EXTRACT_FRONT = 15000, EXTRACT_BACK = 10000, EXTRACT_WINDOW = 1500;
/* Lower `prio` = kept longer. When the budget runs out the lowest-priority
   windows are dropped first — definitions before termination, as it should be:
   a missing definition costs a label, a missing termination clause costs the
   renewal reminder. */
const EXTRACT_TERMS = [
  { prio:1, re:/renew|terminat|expir|notice|term of this agreement|duration/gi },
  { prio:2, re:/govern|jurisdiction|payment|invoice|price|escalat/gi },
  /* S2: the rebate ladder, the rejection window and the exclusivity grant are
     commercial terms, so they rank with the others rather than with the
     boilerplate — and each sits in the middle of the agreement, which is the
     part a front-and-back slice throws away. */
  { prio:2, re:/rebate|volume|tier|exclusiv|sole distributor|appoint|reject|non-?conform|shortage|discrepanc/gi },
  /* Retention, the defects period and the liability cap sit in the middle of a
     long agreement, which is exactly the part a front-and-back slice throws
     away. They rank with the commercial terms, not with the boilerplate,
     because each of them is money or exposure a business keeps carrying after
     the work is finished. */
  { prio:2, re:/retention|retain|defects? liability|warrant|guarantee period|practical completion|handover/gi },
  /* S10 lifts indemnity and the convenience break OUT of the boilerplate
     band. Both are counted on the exposure register, so a slice that threw
     them away would leave two rows permanently reading "unclear" — and the
     convenience break is the one term that decides whether an exclusive
     appointment is a lock-in. */
  { prio:2, re:/indemnif|indemnit|hold harmless|terminat\w* for convenience|without cause|at any time on \d+ days/gi },
  { prio:3, re:/stamp duty|force majeure|liabilit/gi },
  { prio:4, re:/assign|confidential/gi },
];
const _clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
/* Merge overlapping / touching spans and return them in document order. */
function _mergeSpans(spans){
  const s=spans.slice().sort((a,b)=>a.start-b.start);
  const out=[];
  for(const sp of s){
    const last=out[out.length-1];
    if(last && sp.start<=last.end) last.end=Math.max(last.end, sp.end);
    else out.push({ start:sp.start, end:sp.end });
  }
  return out;
}
const _spanLen = spans => spans.reduce((a,s)=>a+(s.end-s.start),0);

function buildExtractionPayload(text, opts={}){
  const t = String(text||'');
  const cap = Math.max(2000, Number(opts.maxChars||AI_PAYLOAD_MAX()));
  if(t.length<=cap) return { text:t, sections:1, omitted:0, full:true };

  // The anchors are never dropped. If they alone exceed the budget, split it
  // 60/40 between them rather than losing the back of the document entirely.
  let front=EXTRACT_FRONT, back=EXTRACT_BACK;
  if(front+back>cap){ front=Math.floor(cap*0.6); back=cap-front; }
  let accepted=[{ start:0, end:Math.min(front,t.length) },
                { start:Math.max(0,t.length-back), end:t.length }];
  accepted=_mergeSpans(accepted);

  // Candidate windows around every term-critical mention, in priority order.
  const cands=[];
  for(const { prio, re } of EXTRACT_TERMS){
    re.lastIndex=0; let m;
    while((m=re.exec(t))){
      cands.push({ prio, order:m.index,
        start:_clamp(m.index-EXTRACT_WINDOW,0,t.length),
        end:_clamp(m.index+m[0].length+EXTRACT_WINDOW,0,t.length) });
      if(re.lastIndex===m.index) re.lastIndex++;   // zero-width guard
    }
  }
  cands.sort((a,b)=> a.prio-b.prio || a.order-b.order);

  // Greedily take windows while they fit. A window that does not fit is skipped
  // rather than ending the loop — a later, smaller one may still fit, and the
  // priority order is preserved either way.
  let dropped=0;
  for(const c of cands){
    const trial=_mergeSpans(accepted.concat([{start:c.start,end:c.end}]));
    if(_spanLen(trial)<=cap) accepted=trial; else dropped++;
  }

  // Join in original document order, naming every gap so the model knows text
  // was elided and does not read meaning into the join.
  const parts=[]; let cursor=0, omitted=0;
  for(const s of accepted){
    if(s.start>cursor){ const gap=s.start-cursor; omitted+=gap;
      parts.push(`\n\n[... ${gap.toLocaleString(jxLocale())} characters omitted ...]\n\n`); }
    parts.push(t.slice(s.start,s.end));
    cursor=s.end;
  }
  if(cursor<t.length){ const gap=t.length-cursor; omitted+=gap;
    parts.push(`\n\n[... ${gap.toLocaleString(jxLocale())} characters omitted ...]`); }
  return { text:parts.join(''), sections:accepted.length, omitted, dropped, full:false, sourceChars:t.length };
}

/* ---- thorough mode ----
   Off by default. When on, the WHOLE document is read in overlapping 30,000-
   character windows, one deep-tier extraction per window, merged field by
   field. It multiplies cost, which the settings UI and the pre-flight estimate
   both say plainly. */
const THOROUGH_CHUNK = 30000, THOROUGH_OVERLAP = 3000;
function thoroughChunks(text){
  const t=String(text||'');
  if(t.length<=THOROUGH_CHUNK) return [t];
  const out=[]; let i=0;
  while(i<t.length){
    out.push(t.slice(i, i+THOROUGH_CHUNK));
    if(i+THOROUGH_CHUNK>=t.length) break;
    i += THOROUGH_CHUNK-THOROUGH_OVERLAP;
  }
  return out;
}
const CONF_RANK={ high:3, medium:2, low:1 };
/* Later chunks win a tie for the fields that live at the back of an agreement;
   earlier chunks win for the fields that are settled on page one. Anything not
   listed defaults to earlier-wins, which is the safer bet for identity fields. */
const LATE_WINS = new Set(['expiryDate','renewalType','noticePeriodDays']);
function mergeThorough(results){
  const out={ confidence:{}, sourceSpans:{} };
  const best={};
  results.forEach((meta,i)=>{
    if(!meta) return;
    for(const f of META_FIELDS){
      const k=f.k, v=meta[k];
      if(v==null || v==='' || (f.type==='num' && !(Number(v)>0))) continue;
      const rank=CONF_RANK[(meta.confidence||{})[k]]||1;
      const cur=best[k];
      if(!cur){ best[k]={ v, rank, i, span:(meta.sourceSpans||{})[k], conf:(meta.confidence||{})[k]||'low' }; continue; }
      if(rank>cur.rank){ best[k]={ v, rank, i, span:(meta.sourceSpans||{})[k], conf:(meta.confidence||{})[k]||'low' }; continue; }
      if(rank===cur.rank && LATE_WINS.has(k) && i>cur.i)
        best[k]={ v, rank, i, span:(meta.sourceSpans||{})[k], conf:(meta.confidence||{})[k]||'low' };
      // ties on every other field keep the earlier chunk's answer
    }
  });
  for(const [k,b] of Object.entries(best)){
    out[k]=b.v; out.confidence[k]=b.conf;
    if(b.span) out.sourceSpans[k]=b.span;
  }
  out._thorough={ chunks:results.length, read:results.filter(Boolean).length };
  return out;
}

/* ---- the single server-Copilot extraction call ----
   One place that decides what text is sent (buildExtractionPayload, not a blind
   head-slice) and which budget it draws on. Throws on failure so the caller can
   distinguish a spend ceiling from a transport error. */
async function aiExtractMetadata(text, opts={}){
  const thorough = opts.thorough!=null ? !!opts.thorough
    : !!(state.aiCfg&&state.aiCfg.limits&&state.aiCfg.limits.thoroughExtract);
  const t = String(text||'');

  if(thorough && t.length>THOROUGH_CHUNK){
    // one deep-tier call per overlapping window, merged field by field
    const chunks = thoroughChunks(t);
    const results = [];
    for(let i=0;i<chunks.length;i++){
      if(typeof opts.onChunk==='function') opts.onChunk(i, chunks.length);
      try{
        const r = await api('ai/extract','POST',
          { text: chunks[i], allowance: !!opts.allowance, thorough: true, part: i+1, parts: chunks.length });
        const m = r.metadata || {};
        if(r.sourceSpans) m.sourceSpans = r.sourceSpans;
        results.push(m);
      }catch(e){
        // a budget ceiling mid-way still leaves everything read so far usable
        if(!results.length) throw e;
        results.push(null);
        break;
      }
    }
    const merged = mergeThorough(results);
    merged._payload = { chars:t.length, sections:chunks.length, omitted:0, thorough:true };
    return merged;
  }

  // one Copilot call per contract — a 25-file batch has to get through the 15-minute
  // light-tier limit of 40 calls
  const payload = buildExtractionPayload(t);
  const r = await api('ai/extract','POST', { text: payload.text, allowance: !!opts.allowance });
  const meta = r.metadata || {};
  if(r.sourceSpans) meta.sourceSpans = r.sourceSpans;
  meta._payload = { chars: payload.text.length, sections: payload.sections,
    omitted: payload.omitted, sourceChars: payload.sourceChars||t.length };
  return meta;
}

/* ============================================================================
   HaTi CHECKS ITS OWN ARITHMETIC.

   Reported off a real upload (Young, 11 Aug 2026): the expiry came back as
   29 August 2026 on a contract whose own quoted phrase read "remain in force
   for 3 years from the effective date", with an effective date of 9 August
   2026. Three years from then is 2029, not three weeks later.

   A DURATION IS A SUM, AND A SUM CAN BE CHECKED. When the document states a
   term as a length of time from a date HaTi already has, the end date is not a
   matter of opinion — so it is worked out here and compared. Nothing is
   silently overwritten: the review card shows the mismatch, says what the
   document implies, and offers the computed date as one press. The human still
   confirms, which is the whole point of that screen.

   WHY IT MATTERS MORE THAN IT LOOKS: an expiry date is not decoration. It
   drives the renewal reminder, the calendar, the register's expiry views and
   the runway charts. A date three years early does not merely look wrong, it
   fires an alarm nobody needs and hides the one they do.
   ========================================================================= */
const TERM_WORDS = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8,
  nine:9, ten:10, eleven:11, twelve:12, eighteen:18, twenty:20, thirty:30 };
/* A month is not 30 days when a lawyer says "12 months from 9 August" — they
   mean the same day of the month. Calendar arithmetic, then, not multiplication. */
function termAdd(iso, n, unit){
  const t = Date.parse(String(iso||'')+'T00:00:00'); if(isNaN(t)) return null;
  const d = new Date(t);
  if(/^year/.test(unit))      d.setFullYear(d.getFullYear()+n);
  else if(/^month/.test(unit))d.setMonth(d.getMonth()+n);
  else if(/^week/.test(unit)) d.setDate(d.getDate()+n*7);
  else                        d.setDate(d.getDate()+n);
  return d.toISOString().slice(0,10);
}
const _termN = raw => { const k=String(raw||'').toLowerCase();
  return /^\d+$/.test(k) ? Number(k) : (TERM_WORDS[k]||0); };
/* Reads a stated term out of the document. "twelve (12) months" is the shape
   contracts actually use, so the bracketed digits are allowed to follow the
   word and win — they are the drafter's own restatement. */
function metaReadTerm(text){
  const t = String(text||'').replace(/\s+/g,' ');
  const NUM = '(\\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|eighteen|twenty|thirty)';
  const UNIT = '(day|week|month|year)s?';
  const pats = [
    new RegExp('(?:remain(?:ing)? in (?:full )?force|continue in (?:full )?force)[^.]{0,60}?(?:for )?(?:a )?(?:period|term) of '+NUM+'\\s*(?:\\((\\d{1,3})\\)\\s*)?'+UNIT,'i'),
    new RegExp('(?:remain(?:ing)? in (?:full )?force|continue in (?:full )?force)[^.]{0,40}?for '+NUM+'\\s*(?:\\((\\d{1,3})\\)\\s*)?'+UNIT,'i'),
    new RegExp('(?:term|duration) of this agreement[^.]{0,60}?'+NUM+'\\s*(?:\\((\\d{1,3})\\)\\s*)?'+UNIT,'i'),
    new RegExp('for (?:an? )?(?:initial )?(?:period|term) of '+NUM+'\\s*(?:\\((\\d{1,3})\\)\\s*)?'+UNIT,'i'),
  ];
  for(const re of pats){
    const m = t.match(re);
    if(!m) continue;
    const n = m[2] ? Number(m[2]) : _termN(m[1]);
    if(n>0) return { n, unit:String(m[3]||m[2]||'').toLowerCase(), quoted:m[0].trim().slice(0,140) };
  }
  return null;
}
/* Attaches meta.checks.expiryDate when the document's own term disagrees with
   the extracted end date. Tolerance is 40 days: a contract that says "3 years"
   and ends on the anniversary minus a day is not a mistake worth shouting
   about, and one that is three YEARS out is. */
const TERM_TOLERANCE_DAYS = 40;
function metaCheckTerm(text, meta){
  if(!meta || !meta.effectiveDate) return meta;
  const term = metaReadTerm(text);
  if(!term) return meta;
  const expected = termAdd(meta.effectiveDate, term.n, term.unit);
  if(!expected) return meta;
  const got = meta.expiryDate;
  const gap = got ? Math.abs((Date.parse(got+'T00:00:00')-Date.parse(expected+'T00:00:00'))/864e5) : Infinity;
  if(isFinite(gap) && gap <= TERM_TOLERANCE_DAYS) return meta;
  meta.checks = meta.checks || {};
  meta.checks.expiryDate = { expected, n:term.n, unit:term.unit, quoted:term.quoted, had:got||'' };
  /* A field HaTi can show is wrong is not a field it may call confident. */
  meta.confidence = meta.confidence || {};
  meta.confidence.expiryDate = 'low';
  return meta;
}

/* ---- run extraction: server Copilot if configured, else heuristic ---- */
async function extractMetadata(text, seed, opts={}){
  let meta = null;
  if(API_MODE() && state.aiConfigured){
    try{ meta=await aiExtractMetadata(text, opts); meta._source='ai'; }
    catch(e){ globalThis.hatiQuiet?.('metadata:extractMetadata (1)', e); /* fall through to heuristic — the 429 toast has already fired */ }
  }
  if(!meta){ meta=heuristicExtract(text); meta._source='heuristic'; }
  /* AN END WITH NO START IS KEPT ONLY WHERE IT WAS READ SURELY (user testing, 2 Dec 2026, #12: "Effective: fill in" beside
     "Ends 31 Dec 2027"): a low-or-medium-confidence end date on a paper whose start is not known is dropped, never shown
     as a filled fact; the person fills both, or Jambo reads them again */
  if(meta && meta.expiryDate && !meta.effectiveDate && (meta.confidence||{}).expiryDate!=='high'){
    delete meta.expiryDate; if(meta.confidence) delete meta.confidence.expiryDate; }
  // seed with what the uploader already typed (higher trust than a low-conf guess)
  /* Checked before the seed is applied, so a date the uploader typed in
     themselves is never second-guessed by a phrase in the document. */
  try{ meta=metaCheckTerm(text, meta); }catch(e){ globalThis.hatiQuiet?.('metadata:extractMetadata (2)', e);}
  if(seed){ meta.confidence=meta.confidence||{};
    if(seed.counterparty){ meta.counterparty=seed.counterparty; meta.confidence.counterparty='high'; }
    if(seed.value){ meta.value=seed.value; meta.confidence.value='high'; if(!meta.currency) meta.currency=(typeof jxCurrency==='function'?jxCurrency():'KES'); }
    if(seed.expiry){ meta.expiryDate=seed.expiry; meta.confidence.expiryDate='high';
      if(meta.checks) delete meta.checks.expiryDate; }
  }
  return meta;
}

/* ---- THE STEPS A LONG READING IS SHOWN IN (f1120: the one edit pop-up, the Legora way) ----
   More than about seven lines is a NEXT STEP, never a scroll, so the facts read off a document are shown a group at
   a time: who, when, money, the trading terms, the risk. Each group is cut at six lines; a field no group names
   (one added later) rides in the last. ONE reading of the groups, used by this review and the upload's own card,
   so the two never order the same facts differently. Reading only: it returns the fields, it writes nothing. */
const META_STEP_GROUPS = [
  { name:'me_step_parties', keys:['counterparty','contractType','category','jobTitle','probationMonths','governingLaw'] },
  { name:'me_step_dates',   keys:['effectiveDate','expiryDate','renewalType','renewalTermMonths','noticePeriodDays'] },
  { name:'me_step_money',   keys:['value','currency','paymentTerms','priceReview','retentionPct','retentionReleaseDays'] },
  { name:'me_step_trade',   keys:['volumeRebate','rebateTiers','rejectionWindowDays','exclusivity','warrantyMonths'] },
  { name:'me_step_risk',    keys:['liabilityCapped','indemnityCapped','terminateForConvenience','confidentiality','disputes','assignment'] },
];
const META_STEP_MAX = 6;
function metaStepGroups(fields){
  const fs = (fields||[]).filter(Boolean), named = new Set(), out = [];
  const push = (name, list) => { for(let i=0;i<list.length;i+=META_STEP_MAX) out.push({ name, fields:list.slice(i, i+META_STEP_MAX) }); };
  META_STEP_GROUPS.forEach(g => { g.keys.forEach(k => named.add(k));
    push(g.name, g.keys.map(k => fs.find(f => f.k===k)).filter(Boolean)); });
  const rest = fs.filter(f => !named.has(f.k));
  if(rest.length) push('me_step_more', rest);
  return out;
}

/* ---- review-and-confirm panel: the human always confirms before save ---- */
function openMetaReview(meta, onConfirm, opts={}){
  const c = meta.confidence||{};
  /* low and medium say so beside the box, in words; nothing is a coloured box (the Legora way) */
  const badge = lvl => lvl==='low' ? `<span class="lgp-from" style="color:var(--st-amber-fg)">low</span>`
    : lvl==='medium' ? `<span class="lgp-from">med</span>` : '';
  const p = meta._payload;
  // Say how much of the document was actually read — "Copilot-extracted" over the
  // first eight pages is a materially different claim from over all of it.
  const coverage = !p ? ''
    : p.thorough ? ` · whole document read in ${p.sections} overlapping section${p.sections===1?'':'s'} (thorough mode)`
    : p.omitted ? ` · read the front, the back and ${p.sections-2>0?p.sections-2:0} clause window${p.sections-2===1?'':'s'} of a ${Number(p.sourceChars||0).toLocaleString(jxLocale())}-character document`
    : ` · read the whole ${Number(p.chars||0).toLocaleString(jxLocale())}-character document`;
  const src = (meta._source==='ai' ? 'Read with Jambo' : 'Read without Jambo') + coverage;
  /* A QUEUE NEEDS A DOOR. Opened one at a time from a backfill, this dialog had
     Cancel — which meant "next", not "stop" — so the only way out of a run of
     forty was to dismiss forty. Escape did end it, but silently, which is worse
     than no exit: nothing told you it had stopped or how much was left.
     When a caller supplies onStop the dialog says where you are in the queue,
     offers Skip and Stop as separate buttons, and treats clicking away or
     pressing Escape as Stop — because that is what a person means by it. */
  const queued = typeof opts.onStop === 'function';
  const pos = (queued && opts.queue) ? ` · <b>${i18t('me_queue_pos',{i:opts.queue.i,n:opts.queue.n})}</b>` : '';
  /* The phrase each value came from, shown under the field. This is what turns
     the confirm step from a leap of faith into a glance — the same
     verbatim-quoting pattern the clause review already uses. */
  const spans = meta.sourceSpans||{};
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  /* WHERE HaTi DISAGREES WITH ITSELF, IT SAYS SO — under the field, in amber,
     with the date the document implies and one press to take it. Not applied
     silently: this screen exists because a person confirms, and a value that
     changed itself while they were reading it is the one thing that would make
     them stop trusting the rest. */
  const checks = meta.checks||{};
  const checkLine = k => { const ck=checks[k]; if(!ck) return '';
    const pretty = iso => { const t=Date.parse(String(iso)+'T00:00:00');
      if(isNaN(t)) return String(iso);
      try{ return new Date(t).toLocaleDateString(langLocale(),{day:'2-digit',month:'short',year:'numeric'}); }
      catch(e){ globalThis.hatiQuiet?.('metadata:pretty', e); return String(iso); } };
    return `<p class="lgp-small" data-mf-check style="color:var(--st-amber-fg)">
      ${esc(i18t('me_term_mismatch',{n:ck.n, unit:i18t('me_unit_'+String(ck.unit).replace(/s$/,'')), from:pretty(meta.effectiveDate), to:pretty(ck.expected)}))}
      <button type="button" class="lgp-use" data-mf-use="${k}" data-mf-val="${esc(ck.expected)}">${esc(i18t('me_term_use',{d:pretty(ck.expected)}))}</button>
      ${spans[k] ? '' : `<span style="display:block;margin-top:3px"><i>“${esc(String(ck.quoted).slice(0,120))}”</i></span>`}</p>`; };
  const spanLine = k => { const q=spans[k]; if(!q) return '';
    const t=String(q).replace(/\s+/g,' ').trim().slice(0,180);
    if(!t) return '';
    return `<p class="lgp-quote">found: <q>${esc(t)}</q></p>`; };
  /* one line: the label beside the words, what was found quoted under it (THE ONE EDIT POP-UP, f1120) */
  const line = (f, ctl) => `<label class="lgp-row"><span class="lgp-k">${f.label}</span><span class="lgp-v">${ctl}${badge(c[f.k])}</span></label>${spanLine(f.k)}${checkLine(f.k)}`;
  const field = f => {
    const v = meta[f.k]!=null ? meta[f.k] : '';
    if(f.type==='select'){
      return line(f, `<select data-mf="${f.k}" class="lgp-in">
          ${/* NOTHING READ IS NOT THE FIRST ANSWER (27 Sep 2026). With no empty
               choice, a term the reading could not find drew as the list's
               first option — "customer", "auto-renew", "capped" — and Confirm
               filed that as if a person had chosen it. Drawn only where
               nothing was read, so a reading that found an answer draws the
               list it always drew. */ v===''?'<option value="" selected>—</option>':''}${f.opts.map(o=>`<option value="${o}" ${v===o?'selected':''}>${metaOptLabel(o)}</option>`).join('')}</select>`);
    }
    const it = f.type==='date'?'date':(f.type==='num'?'number':'text');
    return line(f, `<input data-mf="${f.k}" type="${it}" value="${String(v).replace(/"/g,'&quot;')}" class="lgp-in"/>`);
  };
  /* MORE THAN FITS IS A NEXT STEP, NEVER A SCROLL (the one edit pop-up, f1120): the groups are steps, all in the
     one form so Confirm reads every field wherever the reader stands; Confirm is there on every step, as it was
     at the foot of the old scroll, and Next shows the following group. */
  const groups = metaStepGroups(META_FIELDS.filter(f=>!f.when||f.when(meta)));
  const names = groups.map(g=>i18t(g.name));
  const stepsAt = n => names.map((s,i)=>i===n?`<b>${esc(s)}</b>`:esc(s)).join(' · ');
  openModal(`<form class="lgp" id="mr-form" novalidate>
    <div class="lgp-hd"><div class="lgp-ht"><h3 class="lgp-h">${i18t('me_review_extracted')}</h3>
      ${groups.length>1?`<p class="lgp-sub lgp-steps" id="mr-steps">${stepsAt(0)}</p>`:''}
      <p class="lgp-sub">${src}. <span style="color:var(--st-amber-fg)">${i18t('me_low_confidence')}</span> ${i18t('me_fields_highlighted')}${pos}</p></div>
      <button type="button" class="lgp-x" id="mr-x" tabindex="-1" aria-label="${esc(i18t('lgp_close'))}">${typeof icon==='function'?icon('x','w-4 h-4'):''}</button></div>
    <div class="lgp-bd">
      ${opts.ocrNotice?`<p class="lgp-small" style="color:var(--st-amber-fg)">${String(opts.ocrNotice).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))} Every field below is capped at <b>medium</b> confidence until you confirm it.</p>`:''}
      ${groups.map((g,i)=>`<div data-mr-pane="${i}"${i?' hidden':''}>${g.fields.map(field).join('')}</div>`).join('')}
    </div>
    <div class="lgp-ft">
      <button type="button" class="ui-btn lgp-back" id="mr-back" hidden>‹ ${esc(i18t('lgp_back'))}</button>
      ${queued?`<button type="button" id="mr-stop" class="ui-btn">${i18t('me_stop')}</button>`:''}
      <span class="lgp-sp"></span>
      <button type="submit" id="mr-save" class="ui-btn ui-btn-primary lgp-go">${opts.saveLabel||'Confirm & save'}</button>
      ${groups.length>1?`<button type="button" id="mr-next" class="ui-btn">${esc(i18t('of_next'))}</button>`:''}
      <button type="button" data-dlg-cancel id="mr-cancel" class="ui-btn">${queued?i18t('me_skip_this'):i18t('act_cancel')}</button>
    </div></form>`, { maxWidth: window.LGP_W || '480px', ownFrame: true, label: i18t('me_review_extracted') });
  let at = 0;
  const goStep = n => { at = Math.max(0, Math.min(groups.length-1, n));
    document.querySelectorAll('#mr-form [data-mr-pane]').forEach(el=>el.toggleAttribute('hidden', Number(el.getAttribute('data-mr-pane'))!==at));
    document.getElementById('mr-back')?.toggleAttribute('hidden', at===0);
    document.getElementById('mr-next')?.toggleAttribute('hidden', at===groups.length-1);
    const st=document.getElementById('mr-steps'); if(st) st.innerHTML=stepsAt(at); };
  document.getElementById('mr-next')?.addEventListener('click',()=>goStep(at+1));
  document.getElementById('mr-back')?.addEventListener('click',()=>goStep(at-1));
  /* the head's × is Cancel (Skip, in a queue): it tells the caller, as the scrim does */
  document.getElementById('mr-x')?.addEventListener('click',()=>document.getElementById('mr-cancel')?.click());
  // A scrim click closes the modal (openModal wiring) without telling the
  // caller — for an upload that silently discarded the whole contract. Treat
  // it exactly like Cancel so the pending save still completes.
  let settled=false;
  const leave=()=>{ if(settled) return; settled=true;
    if(queued) opts.onStop(); else if(opts.onCancel) opts.onCancel(); };
  document.getElementById('modal-scrim').addEventListener('click',leave);
  /* Escape reaches core's own handler, which closes the dialog and tells nobody.
     In a queue that stranded the run halfway with no message at all. */
  document.addEventListener('keydown',function esc(e){
    if(e.key!=='Escape'){ if(settled) document.removeEventListener('keydown',esc); return; }
    document.removeEventListener('keydown',esc); leave();
  });
  document.querySelectorAll('[data-mf-use]').forEach(b=>b.addEventListener('click',e=>{
    e.preventDefault();
    const k=b.getAttribute('data-mf-use'), el=document.querySelector(`[data-mf="${k}"]`);
    if(el){ el.value=b.getAttribute('data-mf-val'); el.dispatchEvent(new Event('change',{bubbles:true})); }
    /* the warning has been answered; leaving it up would read as unresolved */
    b.closest('[data-mf-check]')?.remove();
  }));
  document.getElementById('mr-stop')?.addEventListener('click',()=>{ settled=true; closeModal(); opts.onStop(); });
  document.getElementById('mr-cancel').addEventListener('click',()=>{ settled=true; closeModal(); if(opts.onCancel) opts.onCancel(); });
  document.getElementById('mr-save').addEventListener('click',e=>{
    e.preventDefault();
    settled=true;
    const out={ confidence:{} };
    document.querySelectorAll('[data-mf]').forEach(el=>{ const k=el.getAttribute('data-mf'); let v=el.value;
      const f=META_FIELDS.find(x=>x.k===k); if(f.type==='num') v=v===''?0:Number(v);
      out[k]=v; out.confidence[k]= (c[k]&&el.value===String(meta[k]!=null?meta[k]:''))?c[k]:'high'; });
    // keep the evidence with the record — a reviewer later can see what phrase
    // each value was read from, and how much of the document was read
    if(meta.sourceSpans) out.sourceSpans=meta.sourceSpans;
    if(meta._payload) out._payload=meta._payload;
    if(meta._thorough) out._thorough=meta._thorough;
    out.confirmedAt=nowISO(); out.confirmedBy=currentUser()?.name||'';
    closeModal(); onConfirm(out);
  });
}

/* ---- backfill: extract metadata for existing uploads, one at a time,
   each queued for human review before it is written. ---- */
async function runMetaBackfill(opts={}){
  /* TWO ERRANDS, ONE QUEUE. The original: uploads nobody has confirmed yet.
     The second, added with the category field: contracts that WERE confirmed,
     back when there was no category to confirm, and therefore cannot be
     grouped by anything. Those are already "done" by the first test, so
     without this they would sit uncountable forever with no way to reach
     them. */
  const needCat = !!opts.missingCategory;
  const todo = needCat
    ? state.contracts.filter(c=>c.status!=='Declined' && !c.archived && !(c.metadata&&c.metadata.category))
    : state.contracts.filter(c=>isUpload(c) && !(c.metadata&&c.metadata.confirmedAt));
  if(!todo.length){ toast(i18t(needCat?'me_all_categorised':'me_all_confirmed')); return; }
  const lbl=document.getElementById('meta-backfill-lbl');
  let done=0, idx=0, stopped=false;
  const total=todo.length;
  const reset=()=>{ if(lbl) lbl.textContent=i18t('set_extract_metadata'); };
  /* Stopping is a real outcome, not an abort: it says what was done, what is
     left, and where to pick it up. A run that ends in silence teaches people
     never to start one. */
  const stop=()=>{
    if(stopped) return; stopped=true; reset();
    const left=todo.length;
    /* "Stopped after 0" is a sentence nobody writes. The count only earns a
       mention once there is one. */
    toast(left ? i18tn(done?'me_stopped_cat':'me_stopped', left, {n:left, done})
               : i18t('me_all_done_after',{n:done}));
  };
  const next=async()=>{
    if(stopped) return;
    if(!todo.length){ reset(); toast(i18t('me_all_done_after',{n:done})); return; }
    const c=todo.shift(); idx++;
    if(lbl) lbl.textContent=i18t('me_reading_n',{name:c.name, n:todo.length});
    try{ await ensureFull(c); }catch(e){ globalThis.hatiQuiet?.('metadata:next (1)', e);}
    const text=(c.upload&&c.upload.extractedText)||contractPlainText(c);
    if(!text || text.length<200){
      /* Nothing readable in the file. For the original errand that is a skip —
         there is nothing to extract. For the category errand it is not: a
         person can still say what kind of agreement this is, and refusing to
         ask them would leave the contract uncountable with no route out. */
      if(!needCat) return next();
      const bare=Object.assign({}, c.metadata||{},
        { confidence:Object.assign({}, (c.metadata&&c.metadata.confidence)||{}), _source:'heuristic' });
      openMetaReview(bare, m=>{ applyMetadata(c, m); persist(c); done++; Promise.resolve(next()).catch(err => globalThis.hatiQuiet?.('metadata:next (2)', err)); },
        { saveLabel:i18t('me_save_next'), onCancel:next, onStop:stop, queue:{i:idx,n:total} });
      return;
    }
    const meta=await extractMetadata(text, {counterparty:c.counterparty, value:c.value, expiry:c.expiry});
    openMetaReview(meta, m=>{ applyMetadata(c, m); persist(c); done++; Promise.resolve(next()).catch(err => globalThis.hatiQuiet?.('metadata:next (3)', err)); },
      { saveLabel:i18t('me_save_next'), onCancel:next, onStop:stop, queue:{i:idx,n:total} });
  };
  Promise.resolve(next()).catch(err => globalThis.hatiQuiet?.('metadata:runMetaBackfill', err));
}

/* ---- THE CONTRACT'S OWN GOVERNING LAW (fix 7, Young ruled 23 Sep 2026: "A,
   show the governing law the contract names") ----
   The negotiate page's paper printed "Jurisdiction: Sweden (EU/GDPR)" under the
   title of a contract governed by Kenyan law, because it read the WORKSPACE'S
   market — where this company sits — and presented it as a fact about the
   paper. ONE reading of the paper's own choice: what the record says, which is
   exactly what the Overview's Governing law cell prints, and nothing where the
   record says nothing. The market is never a stand-in for it. */
function contractGoverningLaw(c){
  return String((c&&c.metadata&&c.metadata.governingLaw)||'').replace(/\s+/g,' ').trim();
}

Object.assign(window,{contractGoverningLaw,META_FIELDS,metaRenewalTermRead,renewalTermText,META_NUM_WORDS,metaMergeReviewed,metaIsBlankAnswer,CONTRACT_TYPE_FALLBACK,contractTypeKinds,META_PICK_OTHER,metaPickOptions,RENEWAL_LABEL,metaEnName,metaEffDateOnto,termAdd,metaReadTerm,metaCheckTerm,TERM_TOLERANCE_DAYS,META_OPT_LABEL,metaOptLabel,unitDays,heuristicExtract,buildExtractionPayload,thoroughChunks,mergeThorough,THOROUGH_CHUNK,EXTRACT_TERMS,aiExtractMetadata,extractMetadata,openMetaReview,runMetaBackfill,META_STEP_GROUPS,META_STEP_MAX,metaStepGroups});
