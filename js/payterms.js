/* HaTi — PAYMENT TERMS, COUNTED (owner-asked 2 Sep 2026)
   ══════════════════════════════════════════════════════════════════════════
   Payment terms were captured in five places and countable in none of them.
   The record holds a SENTENCE — "30 days from invoice", "Net 45", "within
   sixty (60) days of delivery" — and nothing can average a sentence. This is
   the reading that turns it into a number of days, or into an honest
   "don't know".

   IT ADDS NO STORE, NO ROUTE AND NO FIELD. Every figure is counted in the
   browser off `state.contracts` — the caller's own already-scoped bootstrap —
   exactly as the portfolio panels and the obligations report are, so it is
   live on every draw and there is nothing to schedule or invalidate. There
   must never be a route: how long a company waits to be paid is that
   workspace's business. f267 sweeps this file for every network verb.

   COUNTING IS NOT DRAWING (the Insights panels' own rule): this file returns
   plain data and draws nothing. The drawing is intelPayTermsHtml, beside the
   other tab bodies.

   ---- IT LIVES IN ITS OWN FILE, AND THAT IS LOAD-BEARING ----
   Two surfaces ask it: the Home tile and the Insights tab. Written inside
   either view, the other would read it through `window` on a stage that does
   not carry that view and get `undefined` — the tile would then count zero,
   silently, which is this codebase's most repeated defect (see the
   rlPaperFootHtml family). Its own file, loaded before both, cannot fail that
   way. Same shelf as js/precedent.js: a deterministic reading with no view.

   ---- IT READS THE RECORD, NOT THE WORDING ----
   `c.metadata.paymentTerms` is already the product's reading of the document:
   Copilot extracts it, the upload screen prints it back with the exact phrase
   it came from for a person to confirm, and Key terms lets it be overtyped.
   Re-parsing the whole agreement here would be slow on every dashboard paint
   AND could disagree with what the reader was shown and confirmed.

   SO "NOT RECORDED" MEANS SOMETHING: nobody has read this contract's payment
   terms yet. That is the actionable fact, and it is why the count is printed
   rather than folded away.

   ---- THREE OTHER PARSERS EXIST AND ARE DELIBERATELY UNTOUCHED ----
   js/playbook.js reads days out of the full CONTRACT TEXT for its per-contract
   standards check; js/precedent.js reads them out of a CHANGE's wording. Those
   are different questions on different inputs, so they are not copies of this
   one and re-pointing them would change what two other features report. Noted
   in BUGLOG rather than swept.                                              */

/* THE DEFAULT STANDARD, AND IT IS NOT A SECOND OPINION. 45 is
   DEFAULT_PLAYBOOK's own paymentDays value; this literal is the answer for a
   stage that does not load js/playbook.js at all. f267 pins the two together,
   so moving the playbook's number fails there rather than leaving this one
   quietly stale. */
const PAY_STD_FALLBACK = 45;

/* Buckets are DIGITS, so they read the same in both languages and need no
   dictionary key — the register's dotted-date reasoning. `max` is inclusive. */
const PAY_BUCKETS = [
  { k:'0–30',  max:30 },
  { k:'31–45', max:45 },
  { k:'46–60', max:60 },
  { k:'61–90', max:90 },
  { k:'90+',   max:Infinity },
];

/* Only these two categories are a SIDE. A lease, a licence, an employment
   contract or a partnership has payment terms and no direction that "we wait"
   or "we pay" describes honestly, so they are counted out and named rather
   than pushed into whichever pile looks tidier. */
const PAY_SIDES = { customer:'customer', supplier:'supplier' };

/* ---- THE ONE PARSER ----
   Everything the metadata field can honestly hold. Written to understand more
   than the extraction writes, because a person may overtype the field by hand
   on Key terms and will not write it the way the model did. */
function payParseDays(text){
  const t = String(text == null ? '' : text).trim();
  if(!t) return null;
  /* Legal drafting writes the number twice — "sixty (60) days" — and the
     bracketed figure is the one to take, exactly as precedentFigure does.
     Asked FIRST, or the bare-number rule below reads the spelled-out word's
     neighbours instead. */
  const paren = t.match(/\((\d{1,3})\)\s*(?:calendar\s+|working\s+|business\s+)?(?:day|månad|month)/i);
  if(paren) return payClampDays(Number(paren[1]), /month|månad/i.test(paren[0]));
  /* "Net 30" and "netto 30" — the trade shorthand, which the extraction does
     not write but a person types constantly. */
  const net = t.match(/\b(?:net|netto)\s*[:\-]?\s*(\d{1,3})\b/i);
  if(net) return payClampDays(Number(net[1]), false);
  /* "30 days", "30 dagar", "2 months", "2 månader" — a figure with a unit. */
  const unit = t.match(/\b(\d{1,3})\s*(?:calendar\s+|working\s+|business\s+)?(day|dag|månad|month)/i);
  if(unit) return payClampDays(Number(unit[1]), /month|månad/i.test(unit[2]));
  /* A bare number typed into the field. It is a field labelled "Payment
     terms", so a lone figure means days — and NOTHING ELSE in the string, or
     "invoice 12345" would read as twelve days. */
  const bare = t.match(/^(\d{1,3})$/);
  if(bare) return payClampDays(Number(bare[1]), false);
  return null;
}
/* A month is thirty days, which is what metadata.js already does with a notice
   period stated in months. Nothing outside a plausible range is returned: a
   contract does not pay in 0 days and a five-year credit term is a misread. */
function payClampDays(n, isMonths){
  if(!Number.isFinite(n)) return null;
  const d = isMonths ? n * 30 : n;
  return (d >= 1 && d <= 365) ? d : null;
}

/* ---- ONE READING PER CONTRACT ---- */
const payDays = c => payParseDays(c && c.metadata && c.metadata.paymentTerms);
const paySide = c => PAY_SIDES[(c && c.metadata && c.metadata.category) || ''] || null;
/* OUR SIDE, AS THE RECORD SAYS IT (the in-house counsel test, 1 Dec 2026; owner's pick: reuse Who pays whom and the NDA's
   direction): what every read is told and what its result says it was read as. Never guessed: '' where nothing is set.
   The server allow-lists the same two (readRoleClean) and says them to the model (readRoleSays). */
const OUR_SIDE_NDA = ['mutual', 'ours', 'theirs'];
const ourSideOf = c => ({ pays: paySide(c) || '', nda: (c && c.nda && OUR_SIDE_NDA.includes(c.nda.dir)) ? c.nda.dir : '' });
const ourSideSame = (a, b) => !!a && !!b && String(a.pays || '') === String(b.pays || '') && String(a.nda || '') === String(b.nda || '');
/* in words: "the customer (we pay them) · NDA: we keep theirs secret"; '' where nothing is on record */
function ourSideWords(r){
  if (!r) return '';
  const t = (k) => (typeof i18t === 'function') ? i18t(k) : k;
  const parts = [r.pays === 'customer' ? t('side_we_customer') : r.pays === 'supplier' ? t('side_we_supplier') : '',
    r.nda ? t('side_nda_' + r.nda) : ''].filter(Boolean);
  return parts.join(' \u00b7 ');
}

/* WHERE MONEY DOES NOT PASS, PAYMENT TERMS ARE NOT A FACT ABOUT THE CONTRACT.
   isMonetary is the product's ONE answer to that and every money surface asks
   it, so an NDA is never counted here and never reported as "not recorded". */
const payInScope = c => (typeof isMonetary !== 'function') || isMonetary(c);

/* The live book, the portfolio's own definition: everything except Declined
   and archived. Read RAW — nothing here touches c.changes, so counting a
   contract cannot start a negotiation on it. */
function payLiveBook(){
  return ((typeof state === 'object' && state && state.contracts) || [])
    .filter(c => c && c.status !== 'Declined' && !c.archived && payInScope(c));
}

/* ---- TWO TARGETS, ONE PER SIDE (owner-ruled 2 Sep 2026) ----
   "What if we want to pay under one payment term while we get paid under a
   different payment term?" The playbook's paymentDays is per contract TYPE, so
   two different types could already carry two numbers; what it cannot say is
   that the SAME type is answered differently depending on which side of the
   deal we are on. This pair is that answer, and it is the only new setting.

   ABSENT MEANS NOBODY HAS SET ONE, and then the playbook answers exactly as it
   did before, so every workspace already running reads identically and there
   is nothing to migrate. A target that IS set wins over the playbook for its
   own side, deliberately: the default playbook carries paymentDays for every
   kind, so a playbook that won would leave the pair unable to reach a single
   contract anywhere. The panel says which is answering.

   ONE PAIR, WORKSPACE-WIDE. Per type AND per side is four numbers a small
   business would have to keep true; the two questions a treasury policy
   actually asks are how fast money should come in and how slowly it may go
   out. It rides the ordinary settings blob like reviewGate does — a pair of
   numbers is not an access map, so it needs no atomic route of its own. */
function payTargetDays(v){
  const n = Number(v);
  return Number.isFinite(n) && n >= 1 && n <= 365 ? Math.round(n) : null;
}
function payTargets(){
  const s = (typeof state === 'object' && state && state.settings) || {};
  const t = (s.payTargets && typeof s.payTargets === 'object') ? s.payTargets : {};
  return { customer: payTargetDays(t.customer), supplier: payTargetDays(t.supplier) };
}

/* WITHOUT A TARGET THE STANDARD IS THE PLAYBOOK'S, PER CONTRACT KIND — the
   number an admin already sets in Settings, so supply paper can carry a
   different limit from services with nothing more to configure. */
function payStandardFor(c){
  const s = paySide(c);
  if(s){ const t = payTargets()[s]; if(t != null) return t; }
  try{
    if(typeof resolvePlaybook !== 'function' || typeof playbookKeyFor !== 'function') return PAY_STD_FALLBACK;
    const pb = resolvePlaybook(playbookKeyFor(c));
    const r = ((pb && pb.ranges) || []).find(x => x && x.key === 'paymentDays');
    const v = r && Number(r.value);
    return Number.isFinite(v) && v > 0 ? v : PAY_STD_FALLBACK;
  }catch(e){ return PAY_STD_FALLBACK; }
}

/* OVER STANDARD IS ASKED OF THE CONTRACT'S OWN STANDARD, never of a bucket —
   the buckets are a picture and the count has to be exact. It reads the same
   way on both sides deliberately: on the customer side a longer term is cash
   arriving late, on the supplier side it is a term we negotiated past our own
   policy, which is a governance fact rather than a good one. Both are
   departures from the rule the workspace set; the screens name which half is
   which rather than leaving one number to be misread. */
const payOver = c => { const d = payDays(c); return d != null && d > payStandardFor(c); };

const payWeight = c => {
  if(typeof canViewValues === 'function' && !canViewValues()) return 1;
  const v = window.fxHomeValue ? fxHomeValue(c) : Number((c && c.value) || 0);
  return Number.isFinite(v) && v > 0 ? v : 0;
};
const payBucketOf = d => (PAY_BUCKETS.find(b => d <= b.max) || PAY_BUCKETS[PAY_BUCKETS.length - 1]).k;

/* WHICH BUCKET THE STANDARD'S RULE IS DRAWN AFTER. The last bucket that sits
   wholly inside the standard, so the shaded region never under-claims: with a
   standard of 50 the 46–60 bucket really does hold contracts over it, and
   shading it is the safe direction. The COUNTS never come from this — they are
   payOver, per contract, exact. */
function payStandardSplit(std){
  let i = -1;
  PAY_BUCKETS.forEach((b, n) => { if(b.max <= std) i = n; });
  return i;   // -1 means every bucket is over the standard
}

/* ---- THE WHOLE READING ---- */
function payTermsData(){
  const book = payLiveBook();
  const moneyOk = (typeof canViewValues !== 'function') || canViewValues();

  const noTerms = [], noSide = [];
  const side = {
    customer: { key:'customer', rows:[], n:0, value:0, over:[], overValue:0 },
    supplier: { key:'supplier', rows:[], n:0, value:0, over:[], overValue:0 },
  };

  book.forEach(c => {
    const d = payDays(c);
    if(d == null){ noTerms.push(c); return; }
    const s = paySide(c);
    if(!s){ noSide.push(c); return; }
    const std = payStandardFor(c);
    const w = payWeight(c);
    /* HOW FAR THIS CONTRACT SITS FROM ITS TARGET IN THE DIRECTION THAT COSTS
       YOU (owner-ruled 2 Sep 2026: "the card should have contracts that put
       you at a disadvantage"). Later than target on the money coming in,
       SOONER than target on the money going out. Computed on the ROW rather
       than only for the drivers below, so a contract carrying no value on a
       value-weighted book still reports the distance it is out by — its SHARE
       of the gap is nil, which is a fact about its size, not about whether it
       is on bad terms. */
    const away = Math.max(0, s === 'customer' ? d - std : std - d);
    const row = { id:c.id, ref:(window.contractRef?contractRef(c):c.id), name:(c.name || (window.contractRef?contractRef(c):c.id) || ''), counterparty:(c.counterparty || ''),
                  gapAway:away, disadvantage:away > 0,
                  /* THE STREAM IS CARRIED AS ITS ID, never as a name. The label
                     is a view's job (FOLDERS lives with the screens), and a
                     name resolved here would freeze whatever language was
                     current when the reading ran — the getter trap this file
                     records four times over. */
                  folder:(c.folder || ''),
                  side:s, days:d, standard:std, over:d > std, value:w, bucket:payBucketOf(d) };
    const S = side[s];
    S.rows.push(row); S.n++; S.value += w;
    if(row.over){ S.over.push(row); S.overValue += w; }
  });

  /* THE AVERAGE IS WEIGHTED BY VALUE, and says so — a plain mean over
     contracts lets twelve small agreements outvote the one that carries the
     book. Where money is hidden from this reader, or where nothing carries a
     value, it falls back to a straight mean and the basis changes with it, so
     the figure never claims a weighting it did not use.

     ONE BASIS FOR THE PAGE, NEVER ONE PER SIDE (owner-reported 2 Sep 2026).
     Decided per side, a book where one side's contracts carry a value and the
     other's do not printed "weighted by value" under one figure and "averaged
     across" under the other twelve pixels away, which reads as a mistake — and
     it made THE GAP a subtraction of two numbers worked out different ways,
     which is a correctness fault rather than a cosmetic one. Value only where
     money is visible AND every side that has rows can actually be weighted;
     otherwise both are a straight mean. */
  const weightOf = S => S.rows.reduce((a, r) => a + r.value, 0);
  const withRows = ['customer','supplier'].map(k => side[k]).filter(S => S.rows.length);
  const basis = (moneyOk && withRows.length && withRows.every(S => weightOf(S) > 0)) ? 'value' : 'count';
  const avg = S => {
    if(!S.rows.length) return null;
    if(basis === 'value') return Math.round(S.rows.reduce((a, r) => a + r.days * r.value, 0) / weightOf(S));
    return Math.round(S.rows.reduce((a, r) => a + r.days, 0) / S.rows.length);
  };

  const buckets = S => PAY_BUCKETS.map(b => {
    const rows = S.rows.filter(r => r.bucket === b.k);
    return { k:b.k, n:rows.length, value:rows.reduce((a, r) => a + r.value, 0) };
  });

  ['customer','supplier'].forEach(k => {
    const S = side[k];
    S.avgDays = avg(S);
    S.basis = S.rows.length ? basis : null;
    S.buckets = buckets(S);
    S.overN = S.over.length;
    /* THIS SIDE'S OWN STANDARD, where its contracts all share one. With a
       target set that is the target; without one it is the playbook's, which
       can differ by contract type — so a side holding two types with two
       limits has NO single standard and the chart draws it no boundary line
       rather than picking one and implying it governs the rest. */
    const ss = [...new Set(S.rows.map(r => r.standard))];
    S.standard = ss.length === 1 ? ss[0] : null;
    S.splitAfter = S.standard != null ? payStandardSplit(S.standard) : null;
  });

  /* THE GAP is the whole point of this page, and it only means anything when
     BOTH sides can answer. With one side empty it is null rather than a
     number worked out against nothing. */
  const gap = (side.customer.avgDays != null && side.supplier.avgDays != null)
    ? side.customer.avgDays - side.supplier.avgDays
    : null;

  /* One standard is printed where every contract shares it, which is the
     ordinary case. Where the playbook gives different kinds different limits,
     the page says so instead of picking one and implying it governs all. */
  const stds = [...new Set([].concat(side.customer.rows, side.supplier.rows).map(r => r.standard))];

  /* THE EXCEPTIONS, BOTH SIDES, WORST FIRST — B's list folded into A's page
     (owner-ruled 2 Sep 2026). Ranked by VALUE rather than by days, because
     what a reader acts on first is the biggest contract on bad terms, not the
     longest term on a small one. Days break a tie. */
  const exceptions = [].concat(side.customer.over, side.supplier.over)
    .sort((a, b) => (b.value - a.value) || (b.days - a.days) || String(a.id).localeCompare(String(b.id)));

  /* ---- WHAT IS DRIVING THE GAP (owner-asked 2 Sep 2026) ----
     "How will i then identify the contracts that are driving the gap if I want
     to address them?" Nothing answered it. The exceptions list above is every
     contract PAST its standard, and being past the standard and driving the
     gap are simply not the same list: on the book that prompted this the gap
     read 15 days — paid in 45 against a 45-day limit, paying in 30 — and the
     exceptions list was EMPTY. The page reported a problem and then reported
     that nothing was wrong.

     THE MEASURE IS ONE CONTRACT AT A TIME AND IT IS EXACTLY TRUE: bring this
     one contract onto its side's target and the gap closes by this many days,
     holding every other contract where it is. Its share of its own side times
     its distance from the target in the gap-widening direction — later than
     target on the money coming in, sooner than target on the money going out.
     The share follows the BASIS above, so the arithmetic is the same
     arithmetic the two headline averages were worked out with.

     FLOORED AT ZERO, because a contract already inside its target is not
     driving anything, and IT DOES NOT ADD UP TO THE GAP AND NEVER CLAIMS TO:
     moving several at once is not the sum of moving each alone, since the
     contracts pulling the other way are floored out. So a figure is printed
     per row and no total. */
  const drivers = [];
  ['customer','supplier'].forEach(k => {
    const S = side[k];
    const W = weightOf(S);
    S.rows.forEach(r => {
      const share = basis === 'value' ? (W > 0 ? r.value / W : 0) : (1 / S.rows.length);
      const days = Math.round(share * r.gapAway * 10) / 10;
      if(days > 0) drivers.push(Object.assign({}, r, { gapDays:days }));
    });
  });
  drivers.sort((a, b) => (b.gapDays - a.gapDays) || (b.value - a.value) || String(a.id).localeCompare(String(b.id)));

  /* ---- ONE TABLE, EVERY COUNTED CONTRACT (owner-asked 2 Sep 2026) ----
     *"make this one scrollable table with only 'What is driving the gap'"* —
     so the two lists that stood here become one population with the facts as
     COLUMNS: how many days of the gap this contract accounts for, and whether
     it is past its own standard. A contract can be one, the other, both or
     neither, and a reader sorting by the gap sees the drivers lead by
     construction rather than by being put in a separate box.

     NOTHING IS LOST AND NOTHING IS COUNTED TWICE: `drivers` and `exceptions`
     are still the two readings, still exactly as they were, and every row here
     carries its own answer to both — so the head's counts and the rows can
     never disagree. Ranked by the gap, then by value, then by id, which is the
     drivers' own order with the rest of the book behind them. */
  const gapOf = {};
  drivers.forEach(r => { gapOf[r.id] = { gapDays:r.gapDays }; });
  const rows = [].concat(side.customer.rows, side.supplier.rows)
    .map(r => Object.assign({}, r, gapOf[r.id] || { gapDays:0 }))
    .sort((a, b) => (b.gapDays - a.gapDays) || (b.value - a.value) || String(a.id).localeCompare(String(b.id)));

  const named = cs => cs.map(c => ({ id:c.id, name:(c.name || (window.contractRef?contractRef(c):c.id) || ''), counterparty:(c.counterparty || '') }));

  return {
    panel:'payment_terms',
    counted: side.customer.n + side.supplier.n,
    standard: stds.length === 1 ? stds[0] : PAY_STD_FALLBACK,
    standardVaries: stds.length > 1,
    standardSplitAfter: payStandardSplit(stds.length === 1 ? stds[0] : PAY_STD_FALLBACK),
    bucketKeys: PAY_BUCKETS.map(b => b.k),
    customer: side.customer,
    supplier: side.supplier,
    gap,
    basis,
    targets: payTargets(),
    exceptions,
    drivers,
    rows,
    /* THE CARD'S OWN POPULATION (owner-ruled 2 Sep 2026). Every contract on
       terms that cost you, whatever its size — a different question from
       `exceptions`, which is every contract past the standard in the LITERAL
       direction and therefore includes a supplier you pay later than your own
       policy. That is money you keep, so it is a governance fact rather than a
       disadvantage, and it is what the Contracts filter is for. */
    against: rows.filter(r => r.disadvantage),
    overN: side.customer.overN + side.supplier.overN,
    /* A CAP OR AN OMISSION IS A FACT, NEVER A SILENT TRIM — the standing rule
       every money figure in this product already follows. Both are NAMED, so
       a rate is never quietly worked out over half the book. */
    noTerms: { n:noTerms.length, rows:named(noTerms) },
    noSide:  { n:noSide.length,  rows:named(noSide) },
    bookN: book.length,
    money: { visible:moneyOk, currency:(typeof jxCurrency === 'function' ? jxCurrency() : '') },
    /* What could not be converted into one currency, in the same shape every
       other converted figure here reports it. */
    missingFx: (window.fxMissing ? fxMissing(side.customer.rows.concat(side.supplier.rows)
      .map(r => ({ id:r.id }))) : {}),
  };
}

/* WHAT THE HOME TILE COUNTS. Borrowed by the tile rather than counted there,
   so the tile and the tab can never disagree about what "over standard"
   means — this product's own standing rule about one reading and many
   surfaces. */
function payOverStandard(){
  const d = payTermsData();
  return { n:d.overN, customer:d.customer.overN, supplier:d.supplier.overN,
           counted:d.counted, value:d.customer.overValue + d.supplier.overValue };
}

/* ---- WHICH PARTY IS US, ASKED, NEVER GUESSED (owner's pick "Jambo asks on upload", 2 Dec 2026; user testing #13: every
   upload said "did not know who pays whom") ----
   paperPartiesOf: the parties the paper's own opening names ("between GULIZ LLC (the "Buyer") and SAINT-GOBAIN AS (the
   "Supplier")", or a "BETWEEN:" block of numbered parties), each with the role the paper gives it — read off the words,
   no model; at most four. ourNamesKnown: every name this book already holds as OUR company on a contract (c.party) and
   the workspace's own — remembered without a new store. sideOfTheirRole: the other party's role read as Who pays whom
   says it, in Who pays whom's own words (PAY_WHO: 'customer' = we pay them, 'supplier' = they pay us): they are the
   Supplier → 'customer', they are the Buyer → 'supplier'; '' where the role says neither. (Fixed 3 Dec 2026: it
   used to return THEIR side, so answering "which party is us" recorded who pays whom back to front.) */
const PAPER_ROLE_SUPPLIER = /^(?:supplier|seller|vendor|contractor|service provider|provider|licensor|lessor|landlord|consultant|manufacturer|carrier|distributor's supplier)$/i;
const PAPER_ROLE_CUSTOMER = /^(?:buyer|purchaser|customer|client|licensee|lessee|tenant|distributor|reseller|employer)$/i;
function paperPartiesOf(c){
  let text = '';
  try { text = (typeof docPlainText === 'function') ? docPlainText(c) : ((c && c.upload && c.upload.extractedText) || (c && c.text) || ''); } catch (_){ text = ''; }
  const head = String(text || '').slice(0, 4000);
  const roleOf = s => { const m = /\(\s*(?:hereinafter\s+)?(?:(?:referred\s+to|called|known)\s+as\s+)?(?:the\s+)?[“"'‘]?([A-Za-z][A-Za-z ]{1,24}?)[”"'’]?\s*\)/i.exec(s); return m ? m[1].trim() : ''; };
  /* A PARTY'S NAME IS ITS NAME, NEVER ITS ADDRESS (user testing, 2 Dec 2026: "Which one is you?" offered part of
     Maersk's street address and "nShift [address] [address]"): the name ends at its company form (A/S, AB, Ltd …)
     where one stands, else at the end of its own line or the first comma; what still reads as an address (a street
     number, a postcode) is no name and is left out */
  const FORM = /\b(?:A\/S|ApS|AB(?:\s*\(publ\))?|ASA|AS|Oyj|Oy|GmbH|AG|SAS|SARL|S\.A\.|SA|B\.V\.|BV|N\.V\.|NV|Ltd\.?|Limited|L\.L\.C\.|LLC|LLP|Inc\.?|Incorporated|Corp\.?|Corporation|PLC|plc|Pty(?:\s+Ltd\.?)?|Sp\.\s?z\s?o\.o\.)(?=$|[\s,;:.)(“"'])/;
  const nameOf = s => {
    let t = String(s || '').replace(/^[\s:]+/, '').replace(/^\s*(?:\(?\d+\)?[.)]?|\(?[a-z]\)|[a-z][.)])\s+/i, '');
    const f = FORM.exec(t.slice(0, 160));
    if (f) t = t.slice(0, f.index + f[0].length);
    else t = t.split(/\n/)[0].split(/,|\(|\bof\b|\ba company\b|\bincorporated\b|\bregistered\b|\bwhose\b|\bhaving\b|\bwith (?:its|an)\b/i)[0];
    t = t.replace(/\s+/g, ' ').replace(/[\s:;,]+$/, '').replace(f ? /$^/ : /\.+$/, '').trim();
    if (!f && (/\d/.test(t) || t.split(' ').length > 7)) return '';
    return t;
  };
  const out = [];
  const add = (seg) => { const name = nameOf(seg); if (!name || name.length < 2 || name.length > 80 || /^(?:the|this|both|each|and)\b/i.test(name)) return;
    if (!out.some(p => p.name.toLowerCase() === name.toLowerCase())) out.push({ name, role: roleOf(String(seg).replace(/\s+/g, ' ')) }); };
  /* the lines are kept: an address sits on the lines under the name */
  const lined = head.replace(/[ \t ]+/g, ' ');
  const b = /\bbetween\b\s*:?\s*([\s\S]+?)\s+\band\b\s*:?\s*([\s\S]+?)(?:\s*\(\s*(?:together|collectively|each)|[.;]\s|\bwhereas\b|\bit is agreed\b|\n\s*\n|$)/i.exec(lined);
  if (b){ add(b[1]); add(b[2]); }
  if (out.length < 2){
    out.length = 0;
    const blk = /\bBETWEEN\s*:?\s*\n([\s\S]{0,1600}?)(?:\n\s*(?:WHEREAS|RECITALS|BACKGROUND|IT IS AGREED|NOW THEREFORE)\b|$)/i.exec(head);
    if (blk) blk[1].split(/\n\s*(?:\(?\d\)?[.)]|\(?[a-z]\)|AND\b)\s*/i).forEach(seg => { if (seg.trim()) add(seg); });
  }
  return out.slice(0, 4);
}
function ourNamesKnown(){
  const out = new Set();
  const add = n => { const k = String(n || '').trim().toLowerCase(); if (k) out.add(k); };
  try { (window.state && Array.isArray(state.contracts) ? state.contracts : []).forEach(c => { if (c && c.party) add(c.party); }); } catch (_){ /* none */ }
  try { if (typeof window.FIRST_PARTY === 'string') add(window.FIRST_PARTY); } catch (_){ /* none */ }
  return out;
}
const sideOfTheirRole = role => PAPER_ROLE_SUPPLIER.test(String(role || '').trim()) ? 'customer' : PAPER_ROLE_CUSTOMER.test(String(role || '').trim()) ? 'supplier' : '';
/* WHICH ONE IS YOU? — THE ANSWER'S ONE WRITER (user testing, 2 Dec 2026; moved off the desk, fresh-eyes check, 3 Dec 2026):
   OUR company on this agreement (c.party), the other side's name where none is set, and Who pays whom from the other
   party's role in the paper — the Key terms box's own write (metadata.category, high, a trail line). Returns
   { name, side } or null. */
function whoIsUsSet(c, i){
  if (!c) return null;
  let P = []; try { P = paperPartiesOf(c) || []; } catch (_){ P = []; }
  const us = P[Number(i)]; if (!us) return null;
  const them = P.filter((p, j) => j !== Number(i));
  c.party = us.name;
  if (!String(c.counterparty || '').trim() || String(c.counterparty).trim().toLowerCase() === us.name.toLowerCase()) c.counterparty = them[0] ? them[0].name : c.counterparty;
  const side = them.length ? sideOfTheirRole(them[0].role) : '';
  c.metadata = c.metadata || {}; c.metadata.confidence = c.metadata.confidence || {};
  if (side){ c.metadata.category = side; c.metadata.confidence.category = 'high'; }
  c.lastAction = (typeof todayStr === 'function') ? todayStr() : c.lastAction;
  if (typeof logAudit === 'function') logAudit(c, 'Edited', `Our company on this agreement: ${us.name}${side ? ` (we are the ${side})` : ''}`);
  if (typeof persist === 'function') persist(c);
  return { name: us.name, side };
}
Object.assign(window, {
  PAY_STD_FALLBACK, PAY_BUCKETS, PAY_SIDES,
  payParseDays, payClampDays, payDays, paySide, OUR_SIDE_NDA, ourSideOf, ourSideSame, ourSideWords, payInScope, payLiveBook,
  payTargetDays, payTargets,
  payStandardFor, payOver, payWeight, payBucketOf, payStandardSplit,
  payTermsData, payOverStandard, PAPER_ROLE_SUPPLIER, PAPER_ROLE_CUSTOMER, paperPartiesOf, ourNamesKnown, sideOfTheirRole, whoIsUsSet,
});
