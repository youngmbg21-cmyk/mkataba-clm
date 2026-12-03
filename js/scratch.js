/* ============================================================
   A CONTRACT FROM NOTHING — THE READINGS BOTH HOSTS SHARE (owner, 3 Dec 2026: "Ask Jambo first → contract from
   nothing", the flow approved by name; build A–J)
   ============================================================
   One sentence to Jambo ("Snow clearing services agreement with Nordic Snow AB, Gothenburg and Norrköping plants,
   1 Nov–31 Mar, 2-hour call-out over 5 cm, SEK 600,000 per season, 30-day payment, 3 seasons, they carry insurance
   and pay for damage") becomes a whole draft contract. This file holds the readings the browser AND the server must
   agree on, so neither host can say one thing while the other does another:

   · WAS IT ASKED FROM NOTHING? Only the clear phrases (owner's pick, 3 Dec 2026, "Clear phrases only"): "from
     scratch", "from nothing", "brand new", "build new", "new paper", "write it new" — never the bare word "new"
     ("Draft a new NDA with Volvo" still offers the NDA template).
   · THE EIGHT SECTIONS EVERY CONTRACT FROM NOTHING CARRIES, locked on: parties & definitions, scope, term, price &
     payment, liability & insurance, termination, governing law & disputes, signature block.
   · A FIGURE'S PERIOD (per day · week · month · quarter · season · year, or the total): the value check before saving
     (decision 2): the price clause must state the value for the SAME period the value was given for. A yearly amount
     in a "monthly charge" clause blocks and asks; nothing is ever divided or multiplied to make them agree.
   · ONE NAME A PARTY (problem D: "no Buyer in a lease"): every role word a section uses must be one of the two the
     draft chose ("the Customer", "the Contractor"); any other is a stray, asked again once, then said.
   · A LIBRARY CLAUSE KEEPS ITS WORDS: only its party words are swapped for the draft's (a role map), never reworded.

   Reading writes nothing. No DOM, no route: plain functions, exported to both hosts.
   ============================================================ */

/* ---- WAS IT ASKED FROM NOTHING ---- */
const SCRATCH_SAID_RE = /(?:^|[^\p{L}])(?:from\s+scratch|from\s+nothing|brand[\s-]+new|build\s+(?:it\s+|one\s+|a\s+|this\s+)?new|new\s+paper|write\s+(?:it|one|this)\s+(?:from\s+)?new|från\s+grunden|från\s+noll|helt\s+nytt?|nytt\s+papper|bygg\s+(?:det\s+|ett\s+)?nytt)(?=$|[^\p{L}])/iu;
function scratchAsked(sentence){ return SCRATCH_SAID_RE.test(String(sentence || '')); }

/* ---- THE EIGHT SECTIONS, LOCKED ON ----
   `re` reads a heading as covering that section (a heading may cover two: "Term and termination"). Order is the
   order a contract of any kind is laid out in; sections the deal needs beyond these (service levels, health and
   safety) stand between scope and the money. The words are the reader's: `en`/`sv` are the heading a section is
   given when Jambo names none. */
const SCRATCH_MUST = [
  { k: 'parties', en: 'Parties and definitions', sv: 'Parter och definitioner', re: /\b(?:parties|party|definitions?|interpretation|parter|definitioner|tolkning)\b/i },
  { k: 'scope', en: 'Scope of the services', sv: 'Uppdragets omfattning', re: /\b(?:scope|services?|the\s+work|works|deliverables|supply|supplies|goods|omfattning|tjänster?|uppdrag(?:et)?|leverans(?:er)?)\b/i },
  { k: 'term', en: 'Term', sv: 'Avtalstid', re: /\b(?:term|duration|commencement|contract\s+period|seasons?|avtalstid|giltighet(?:stid)?|avtalsperiod)\b/i },
  { k: 'price', en: 'Price and payment', sv: 'Pris och betalning', re: /\b(?:prices?|pricing|fees?|charges?|payments?|remuneration|compensation|consideration|pris(?:er)?|ersättning|betalning(?:svillkor)?|avgift(?:er)?)\b/i },
  { k: 'liability', en: 'Liability and insurance', sv: 'Ansvar och försäkring', re: /\b(?:liabilit(?:y|ies)|insurance|indemnit(?:y|ies)|damages?|ansvar(?:sbegränsning)?|försäkring(?:ar)?|skadestånd)\b/i },
  { k: 'termination', en: 'Termination', sv: 'Uppsägning och hävning', re: /\b(?:terminat\w*|cancell\w*|uppsägning|hävning)\b/i },
  { k: 'law', en: 'Governing law and disputes', sv: 'Tillämplig lag och tvister', re: /\b(?:governing\s+law|applicable\s+law|disputes?|jurisdiction|arbitration|tillämplig\s+lag|tvist(?:er)?|skiljeförfarande)\b/i },
  { k: 'signature', en: 'Signatures', sv: 'Underskrifter', re: /\b(?:signatures?|signing|execution|executed|underskrift(?:er)?|undertecknande)\b/i },
];
const SCRATCH_MUST_KEYS = SCRATCH_MUST.map(m => m.k);
/* which of the eight a section covers: what it declared, else what its heading says */
function scratchCovers(sec){
  if (!sec) return [];
  const said = (Array.isArray(sec.covers) ? sec.covers : []).filter(k => SCRATCH_MUST_KEYS.includes(k));
  if (said.length) return [...new Set(said)];
  const h = String(sec.heading || '');
  /* "Term and termination": the word "term" alone, never the start of "termination" */
  return SCRATCH_MUST.filter(m => m.re.test(h)).map(m => m.k);
}
/* the eight a list of sections leaves out ([] = all there) */
function scratchMustMissing(sections){
  const have = new Set((sections || []).flatMap(scratchCovers));
  return SCRATCH_MUST_KEYS.filter(k => !have.has(k));
}

/* ---- A FIGURE'S PERIOD ----
   The server's AMOUNT_PERIODS (the box-and-quote rule of 2 Dec 2026) lives HERE now, with the season added (a snow
   contract is priced by the winter): one list, both hosts. `total` is apart — a box that says "total" is not a
   period of time, and is read only where a figure for the whole contract is asked about. */
const AMOUNT_PERIODS = [
  ['day', /\b(?:daily|per\s+day|a\s+day|each\s+day|per\s+diem|dagligen|per\s+dag|om\s+dagen)\b/i],
  ['week', /\b(?:weekly|per\s+week|a\s+week|each\s+week|veckovis|per\s+vecka|i\s+veckan)\b/i],
  ['month', /\b(?:monthly|per\s+(?:calendar\s+)?month|a\s+month|each\s+(?:calendar\s+)?month|every\s+month|per\s+mo|\/\s*mo(?:nth)?|månadsvis|per\s+månad|i\s+månaden|månatlig\w*|månadsavgift|månadshyra)\b/i],
  ['quarter', /\b(?:quarterly|per\s+quarter|a\s+quarter|each\s+quarter|kvartalsvis|per\s+kvartal)\b/i],
  ['season', /\b(?:per\s+(?:winter\s+)?season|a\s+season|each\s+(?:winter\s+)?season|every\s+season|seasonal(?:ly)?|per\s+winter|each\s+winter|a\s+winter|for\s+each\s+season|per\s+säsong|varje\s+säsong|säsongsvis|per\s+vinter(?:säsong)?)\b/i],
  ['year', /\b(?:yearly|annual(?:ly)?|per\s+(?:year|annum)|a\s+year|each\s+year|every\s+year|p\.?\s?a\.?|\/\s*y(?:ea)?r|årlig\w*|per\s+år|om\s+året|årsavgift|årshyra)\b/i],
];
const SCRATCH_TOTAL_RE = /\b(?:in\s+total|total\s+(?:fee|price|sum|amount|value|contract\s+(?:price|value))|lump[\s-]sum|for\s+the\s+(?:whole|entire)\s+(?:term|contract|agreement)|one[\s-]off|totalt|engångs\w*)\b/i;
const SCRATCH_PERIOD_KEYS = AMOUNT_PERIODS.map(p => p[0]).concat(['total']);
function amountPeriodsOf(words){ const t = String(words || ''); return AMOUNT_PERIODS.filter(([, re]) => re.test(t)).map(([k]) => k); }
/* the period said right after an amount: the first period words within the next few words ('' = none said) */
function scratchPeriodAfter(sentence, at){
  const tail = String(sentence || '').slice(Math.max(0, at || 0), (at || 0) + 40);
  const cut = tail.split(/[,;.](?:\s|$)/)[0];
  const hits = AMOUNT_PERIODS.map(([k, re]) => { const m = re.exec(cut); return m ? { k, i: m.index } : null; }).filter(Boolean).sort((a, b) => a.i - b.i);
  if (hits.length) return hits[0].k;
  return SCRATCH_TOTAL_RE.test(cut) ? 'total' : '';
}

/* ---- AN AMOUNT AS WRITTEN, EVERY DIGIT KEPT (the same reading as the browser's draftAmountNum) ---- */
const SCRATCH_NUM_RE = /\d{1,3}(?:(?:,|\.|\s| | )\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d{1,2})?(?!\d)/g;
function scratchNum(raw){
  let t = String(raw == null ? '' : raw).trim().replace(/[\s  ]+/g, ' ');
  if (!/^\d[\d ,.]*$/.test(t)) return 0;
  t = t.replace(/ (?=\d{3}(?!\d))/g, '');
  if (/ /.test(t)) return 0;
  const lastC = t.lastIndexOf(','), lastP = t.lastIndexOf('.');
  let n;
  if (lastC >= 0 && lastP >= 0){ const dec = lastC > lastP ? ',' : '.', grp = dec === ',' ? '.' : ','; n = Number(t.split(grp).join('').replace(dec, '.')); }
  else {
    const mark = lastC >= 0 ? ',' : (lastP >= 0 ? '.' : '');
    const parts = mark ? t.split(mark) : [t];
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) n = parts.every((x, i) => i === 0 || x.length === 3) ? Number(parts.join('')) : NaN;
    else n = Number(parts.join('.'));
  }
  return isFinite(n) && n > 0 ? n : 0;
}

/* ---- THE VALUE CHECK (decision 2: before saving) ----
   `text` is the price clause; `v` = { amount, period } as the facts card holds it. The clause must name the amount,
   and the period said beside it (or in a "monthly charge" / "annual fee" phrase anywhere in it) must be the value's.
   Returns { ok, why: ''|'amount'|'period'|'nosay', found } — `found` the period the clause says instead. */
const SCRATCH_PERIOD_LABEL_RE = /\b(monthly|annual|yearly|quarterly|weekly|daily|seasonal|månads|års|kvartals|vecko|säsongs)[\s-]*(?:fee|charge|price|rent|payment|sum|amount|remuneration|avgift|hyra|pris|ersättning|betalning)s?\b/gi;
const SCRATCH_PERIOD_LABEL_OF = { monthly: 'month', månads: 'month', annual: 'year', yearly: 'year', års: 'year', quarterly: 'quarter', kvartals: 'quarter', weekly: 'week', vecko: 'week', daily: 'day', seasonal: 'season', säsongs: 'season' };
function scratchPriceCheck(text, v){
  const t = String(text || ''), amount = Number(v && v.amount) || 0, want = String((v && v.period) || '');
  if (!amount || !want) return { ok: true, why: '', found: '' };
  const hits = [];
  for (let m; (m = SCRATCH_NUM_RE.exec(t));) if (scratchNum(m[0]) === amount) hits.push(m.index + m[0].length);
  SCRATCH_NUM_RE.lastIndex = 0;
  if (!hits.length) return { ok: false, why: 'amount', found: '' };
  const said = new Set();
  for (const at of hits){ const p = scratchPeriodAfter(t, at); if (p) said.add(p); }
  for (let m; (m = SCRATCH_PERIOD_LABEL_RE.exec(t));){ const p = SCRATCH_PERIOD_LABEL_OF[m[1].toLowerCase()]; if (p) said.add(p); }
  SCRATCH_PERIOD_LABEL_RE.lastIndex = 0;
  const other = [...said].find(p => p !== want && p !== 'total');
  if (want === 'total') return other ? { ok: false, why: 'period', found: other } : { ok: true, why: '', found: 'total' };
  if (other) return { ok: false, why: 'period', found: other };
  if (!said.has(want)) return { ok: false, why: 'nosay', found: '' };
  return { ok: true, why: '', found: want };
}

/* ---- ONE NAME A PARTY ----
   The role words a contract may give a party. A section that uses one the draft did not choose is a stray ("the
   Buyer" in a lease); longer words first, so "Service Provider" is one word, never "Provider" as well. */
const SCRATCH_ROLE_WORDS = ['Service Provider', 'Disclosing Party', 'Receiving Party', 'Contracting Authority', 'Buyer', 'Seller', 'Supplier', 'Customer', 'Client',
  'Contractor', 'Subcontractor', 'Provider', 'Vendor', 'Purchaser', 'Lessor', 'Lessee', 'Landlord', 'Tenant', 'Licensor', 'Licensee', 'Employer', 'Employee',
  'Consultant', 'Distributor', 'Principal', 'Discloser', 'Recipient', 'Lender', 'Borrower', 'Carrier', 'Shipper', 'Manufacturer', 'Operator',
  'Köparen', 'Säljaren', 'Leverantören', 'Kunden', 'Beställaren', 'Entreprenören', 'Hyresvärden', 'Hyresgästen', 'Uppdragsgivaren', 'Uppdragstagaren', 'Konsulten'];
const scratchRoleBare = w => String(w || '').replace(/^\s*(?:the|den|det)\s+/i, '').replace(/["“”'’]/g, '').trim();
const scratchEsc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function scratchRoleStrays(text, roles){
  const keep = new Set((roles || []).map(r => scratchRoleBare(r).toLowerCase()).filter(Boolean));
  let t = String(text || '');
  /* a chosen role's own words are masked first, so "Service Provider" chosen never reads as "Provider" */
  for (const r of [...keep].sort((a, b) => b.length - a.length)) t = t.replace(new RegExp('\\b' + scratchEsc(r) + '\\b', 'gi'), ' ');
  const out = [];
  for (const w of SCRATCH_ROLE_WORDS){
    const re = new RegExp('(?<![\\p{L}])' + scratchEsc(w) + '(?![\\p{L}])', 'u');   // the capital is the defined term ("the Supplier", never "a supplier")
    if (re.test(t)){ out.push(w); t = t.replace(new RegExp('(?<![\\p{L}])' + scratchEsc(w) + '(?![\\p{L}])', 'gu'), ' '); }
  }
  return out.filter(w => !keep.has(w.toLowerCase()));
}
/* a library clause keeps its words; only its party words become the draft's (map: [{ from, to }]) */
function scratchRoleMapApply(text, map){
  let t = String(text || '');
  const pairs = (Array.isArray(map) ? map : []).map(p => ({ from: scratchRoleBare(p && p.from), to: scratchRoleBare(p && p.to) }))
    .filter(p => p.from && p.to && p.from.toLowerCase() !== p.to.toLowerCase() && SCRATCH_ROLE_WORDS.some(w => w.toLowerCase() === p.from.toLowerCase()))
    .sort((a, b) => b.from.length - a.from.length);
  if (!pairs.length) return t;
  /* one pass with every word at once, so "Supplier→Customer, Customer→Supplier" swaps and never runs twice */
  const re = new RegExp('(?<![\\p{L}])(' + pairs.map(p => scratchEsc(p.from)).join('|') + ')(?![\\p{L}])', 'gu');
  return t.replace(re, w => { const p = pairs.find(x => x.from.toLowerCase() === w.toLowerCase()); return p ? p.to : w; });
}

/* ---- WHAT THE FREE READER FINDS IN THE WORDS (no model) ----
   The facts the card asks beyond the shared reader's (draftWordsRead: payment days, start, value, response): the
   sites, the season's window, a term in seasons, the value's period, insurance and liability. Each with the exact
   words it was read from; what is not said is not returned. */
const SCRATCH_MON = { jan: 1, january: 1, januari: 1, feb: 2, february: 2, februari: 2, mar: 3, march: 3, mars: 3, apr: 4, april: 4, may: 5, maj: 5, jun: 6, june: 6, juni: 6,
  jul: 7, july: 7, juli: 7, aug: 8, august: 8, augusti: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, okt: 10, oktober: 10, nov: 11, november: 11, dec: 12, december: 12 };
const SCRATCH_NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, en: 1, ett: 1, två: 2, tre: 3, fyra: 4, fem: 5 };
const SCRATCH_MON_RE = '(jan(?:uary|uari)?|feb(?:ruary|ruari)?|mar(?:ch|s)?|apr(?:il)?|may|maj|jun[ei]?|jul[yi]?|aug(?:ust|usti)?|sept?(?:ember)?|o[ck]t(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
/* the comma-parted pieces of a sentence, each with where it starts */
function scratchPieces(s){
  const out = []; const re = /[^,;.]+/g;
  for (let m; (m = re.exec(s));) if (m[0].trim()) out.push({ t: m[0].trim(), at: m.index + (m[0].length - m[0].trimStart().length) });
  return out;
}
const scratchCap = s => { const t = String(s || '').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; };
function scratchWordsRead(sentence){
  const s = String(sentence || '');
  const out = {};
  /* SITES: "Gothenburg and Norrköping plants", "at the Mombasa and Nairobi depots" */
  let m = null;
  for (const p of scratchPieces(s)){
    m = /(?:^|\s)(?:(?:at|for|on)\s+(?:the\s+|our\s+)?)?((?:[A-ZÅÄÖ][\p{L}-]+)(?:\s*(?:\band\b|&|\boch\b|\/)\s*[A-ZÅÄÖ][\p{L}-]+)*)\s+(plants?|sites?|factor(?:y|ies)|warehouses?|depots?|premises|offices?|locations?|facilit(?:y|ies)|mills?|terminals?|stores?|anläggning(?:ar|en|arna)?|fabrik(?:er|en)?|lager)\b/u.exec(p.t);
    if (m){ out.sites = { v: (m[1] + ' ' + m[2]).replace(/\s+/g, ' ').trim(), q: (m[1] + ' ' + m[2]).trim() }; break; }
  }
  /* THE SEASON'S WINDOW: "1 Nov–31 Mar", "from 1 November to 31 March" — a window each year, no year said */
  const D = '(\\d{1,2})(?:st|nd|rd|th)?\\s*' + SCRATCH_MON_RE + '\\.?';
  m = new RegExp('(?:from\\s+)?' + D + '\\s*(?:[–—-]|to|till|until|through)\\s*' + D + '(?!\\s*\\d{4})', 'iu').exec(s);
  if (m){
    const a = SCRATCH_MON[m[2].toLowerCase().slice(0, 3) === 'maj' ? 'maj' : m[2].toLowerCase()] || SCRATCH_MON[m[2].toLowerCase().slice(0, 3)];
    const b = SCRATCH_MON[m[4].toLowerCase()] || SCRATCH_MON[m[4].toLowerCase().slice(0, 3)];
    if (a && b) out.window = { v: m[0].replace(/^from\s+/i, '').trim(), q: m[0].trim(), from: { d: Number(m[1]), m: a }, to: { d: Number(m[3]), m: b } };
  }
  /* A TERM COUNTED IN SEASONS OR WINTERS: "3 seasons", "three winters" */
  m = /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|en|ett|två|tre|fyra|fem)[\s-]*(seasons?|winters?|säsonger|säsong|vintrar|vinter)\b/i.exec(s);
  if (m){ const n = /^\d+$/.test(m[1]) ? Number(m[1]) : (SCRATCH_NUMW[m[1].toLowerCase()] || 0); if (n) out.seasons = { n, q: m[0].trim() }; }
  /* SERVICE LEVELS: "2-hour call-out over 5 cm", "response within 4 hours", "99.5% uptime" */
  m = /\b(\d{1,3}(?:[.,]\d)?)[\s-]*(hours?|hrs?|h|minutes?|mins?|timmar|timme|minuter)[\s-]*(?:call[\s-]?out|response|respons\w*|utryckning\w*|inställelsetid)(?:\s+(?:over|above|when|if|after|from|at|vid|över)\s+[^,;.]{1,40})?/i.exec(s)
    || /\b(?:call[\s-]?out|response|respond|utryckning)\s*(?:time\s*)?(?:of|within|in|inom)?\s*(\d{1,3})\s*(hours?|hrs?|h|minutes?|mins?|timmar)(?:\s+(?:over|above|when|if|after|from|at|vid|över)\s+[^,;.]{1,40})?/i.exec(s)
    || /\b\d{2,3}(?:[.,]\d+)?\s*%\s*(?:uptime|availability|tillgänglighet)\b/i.exec(s);
  if (m) out.service = { v: m[0].trim(), q: m[0].trim() };
  /* INSURANCE AND LIABILITY: the part of the sentence that says them, "they carry insurance", "pay for damage" */
  for (const p of scratchPieces(s)){
    const bits = p.t.split(/\s+(?:and|och)\s+/i);
    const who = /^(?:they|the\s+contractor|the\s+supplier|dem|de)\b/i.test(p.t) ? 'theirs' : /^(?:we|us|the\s+customer|vi)\b/i.test(p.t) ? 'ours' : '';
    for (const b of bits){
      const full = who && !/^(?:they|we|the\s+\w+|de|vi)\b/i.test(b) ? (p.t.split(/\s+/)[0] + ' ' + b) : b;
      if (!out.insurance && /\b(?:insur\w*|försäkr\w*)\b/i.test(b)) out.insurance = { v: scratchCap(full), q: b.trim(), who };
      else if (!out.liability && /\b(?:liab\w*|damages?|indemn\w*|liable|cap(?:ped)?|ansvar\w*|skad\w*)\b/i.test(b)) out.liability = { v: scratchCap(full), q: b.trim(), who };
    }
  }
  /* THE VALUE'S PERIOD: what follows the amount ("SEK 600,000 per season") */
  m = /(?:SEK|KES|KSHS?|EUR|USD|GBP|NOK|DKK|kr|kronor|€|\$|£)\s?\d[\d\s,. ]*(?:\s?(?:k|m|mn|million|miljoner|thousand|tusen))?|\d[\d\s,. ]*(?:\s?(?:k|m|mn|million|miljoner|thousand|tusen))?\s?(?:SEK|KES|EUR|USD|GBP|NOK|DKK|kr|kronor)\b/i.exec(s);
  if (m){ const p = scratchPeriodAfter(s, m.index + m[0].length); if (p) out.period = { v: p, q: s.slice(m.index, m.index + m[0].length + 40).split(/[,;](?:\s|$)/)[0].trim() }; }
  return out;
}
/* the next day a window's first day falls on, on or after `today` (ISO) — the start, said as Jambo's suggestion */
function scratchWindowStart(win, today){
  if (!win || !win.from) return '';
  const t = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(today || '')); if (!t) return '';
  let y = Number(t[1]);
  const iso = yy => `${yy}-${String(win.from.m).padStart(2, '0')}-${String(win.from.d).padStart(2, '0')}`;
  if (iso(y) < t[0]) y++;
  return iso(y);
}
/* the last day of the last season: the window's end, in the year after the start where the window crosses the new
   year, plus the seasons after the first */
function scratchWindowEnd(win, start, seasons){
  if (!win || !win.to || !/^\d{4}-\d{2}-\d{2}$/.test(String(start || ''))) return '';
  const y0 = Number(start.slice(0, 4)), crosses = win.to.m < win.from.m || (win.to.m === win.from.m && win.to.d < win.from.d);
  const y = y0 + (crosses ? 1 : 0) + Math.max(0, (Number(seasons) || 1) - 1);
  return `${y}-${String(win.to.m).padStart(2, '0')}-${String(win.to.d).padStart(2, '0')}`;
}

/* ---- THE NUMBER OF PERIODS A TERM IS ----
   The record's value is the whole deal's: a value per season times the seasons, per year times the years — only
   where the term is counted in the SAME unit as the value's period (both said); anything else is left owed, never
   guessed. */
function scratchTotalOf(amount, period, term){
  const a = Number(amount) || 0; if (!a || !period) return 0;
  if (period === 'total') return a;
  const t = term || {};
  const n = Number(t.n) || 0, unit = String(t.unit || '');
  if (!n) return 0;
  if (unit === period) return Math.round(a * n * 100) / 100;
  if (period === 'month' && unit === 'year') return Math.round(a * n * 12 * 100) / 100;
  if (period === 'quarter' && unit === 'year') return Math.round(a * n * 4 * 100) / 100;
  return 0;
}

/* ---- A CHIP NEVER PROMISES WHAT IT CANNOT DO (part J) ----
   Jambo's follow-up chips are questions a person may ask. One that offers to make, file or save something ("Create this
   as a draft in HaTi", "File this as a new draft contract") promised a contract and, pressed, only sent its words — so
   both hosts drop it (aiPressesOf); where the talk was about drafting, the browser puts the real door in its place:
   Create draft contract, which opens the facts card and builds it (scratchSheetOpen, autoBuild). */
const SCRATCH_OFFER_RE = /^\s*(?:please\s+)?(?:create|file|save|store|add|put|register|make|turn|convert|submit|skapa|spara|lägg\s+in|registrera)\s+(?:this|it|that|these|them|det|detta|den)\b|\bas\s+a\s+(?:new\s+)?draft\b|\b(?:in|into)\s+hati\b|\bsom\s+(?:ett\s+)?(?:nytt\s+)?utkast\b/i;
const scratchOfferChip = t => SCRATCH_OFFER_RE.test(String(t || ''));
const SCRATCH_API = { SCRATCH_OFFER_RE, scratchOfferChip, SCRATCH_SAID_RE, scratchAsked, SCRATCH_MUST, SCRATCH_MUST_KEYS, scratchCovers, scratchMustMissing, AMOUNT_PERIODS, SCRATCH_TOTAL_RE,
  SCRATCH_PERIOD_KEYS, amountPeriodsOf, scratchPeriodAfter, scratchNum, scratchPriceCheck, SCRATCH_ROLE_WORDS, scratchRoleBare, scratchRoleStrays,
  scratchRoleMapApply, scratchWordsRead, scratchWindowStart, scratchWindowEnd, scratchTotalOf };
if (typeof module !== 'undefined' && module.exports) module.exports = SCRATCH_API;
if (typeof window !== 'undefined') Object.assign(window, SCRATCH_API);
