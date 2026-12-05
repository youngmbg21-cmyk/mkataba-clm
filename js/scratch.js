/* ============================================================
   A TEMPLATE FROM NOTHING — THE READINGS BOTH HOSTS SHARE (owner, 3 Dec 2026: "Ask Jambo first → contract from
   nothing"; the facts pop-up of Create a template › From nothing, "build it")
   ============================================================
   One sentence to Jambo ("Snow clearing services agreement with Nordic Snow AB, Gothenburg and Norrköping plants,
   1 Nov–31 Mar, 2-hour call-out over 5 cm, SEK 600,000 per season, 30-day payment, 3 seasons, they carry insurance
   and pay for damage") is read into the facts the pop-up shows. This file holds the readings the browser AND the
   server must agree on:

   · WAS IT ASKED FROM NOTHING? Only the clear phrases (owner's pick, 3 Dec 2026, "Clear phrases only"): "from
     scratch", "from nothing", "brand new", "build new", "new paper", "write it new" — never the bare word "new"
     ("Draft a new NDA with Volvo" still offers the NDA template).
   · A FIGURE'S PERIOD (per day · week · month · quarter · season · year, or the total): the period said beside an
     amount, so the price written into the template keeps the value's period (the Publish check).
   · THE FACTS THE WORDS SAY: sites, the season's window, a term in seasons, the value's period, insurance, liability,
     each with the exact words it was read from.

   Reading writes nothing. No DOM, no route: plain functions, exported to both hosts.
   ============================================================ */

/* ---- WAS IT ASKED FROM NOTHING ---- */
const SCRATCH_SAID_RE = /(?:^|[^\p{L}])(?:from\s+scratch|from\s+nothing|brand[\s-]+new|build\s+(?:it\s+|one\s+|a\s+|this\s+)?new|new\s+paper|write\s+(?:it|one|this)\s+(?:from\s+)?new|från\s+grunden|från\s+noll|helt\s+nytt?|nytt\s+papper|bygg\s+(?:det\s+|ett\s+)?nytt)(?=$|[^\p{L}])/iu;
function scratchAsked(sentence){ return SCRATCH_SAID_RE.test(String(sentence || '')); }
/* the words with "from scratch / from nothing" taken out, for a sentence carried onto a CHOSEN paper (MK-527 fix 6), and
   an instruction left bare before a colon ("Build a contract :") taken with it */
function scratchWordsOff(sentence){
  const g = new RegExp(SCRATCH_SAID_RE.source, SCRATCH_SAID_RE.flags.includes('g') ? SCRATCH_SAID_RE.flags : SCRATCH_SAID_RE.flags + 'g');
  let t = String(sentence || '').replace(g, m => (/^[^\p{L}]/u.test(m) ? m.charAt(0) : '') + ' ');
  t = t.replace(/^\s*(?:please\s+)?(?:build|write|draft|create|make|bygg|skriv)\s+(?:me\s+|us\s+)?(?:an?\s+|the\s+|ett?\s+)?(?:contract|agreement|paper|avtal|kontrakt)?\s*:\s*/i, '');
  return t.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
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

/* ---- A CHIP NEVER PROMISES WHAT IT CANNOT DO (part J) ----
   Jambo's follow-up chips are questions a person may ask. One that offers to make, file or save something ("Create this
   as a draft in HaTi", "File this as a new draft contract") promised a contract and, pressed, only sent its words — so
   both hosts drop it (aiPressesOf); where the talk was about drafting, the browser puts the real door in its place:
   Start from nothing, which opens Create a template › From nothing with those words (scratchSheetOpen). */
const SCRATCH_OFFER_RE = /^\s*(?:please\s+)?(?:create|file|save|store|add|put|register|make|turn|convert|submit|skapa|spara|lägg\s+in|registrera)\s+(?:this|it|that|these|them|det|detta|den)\b|\bas\s+a\s+(?:new\s+)?draft\b|\b(?:in|into)\s+hati\b|\bsom\s+(?:ett\s+)?(?:nytt\s+)?utkast\b/i;
const scratchOfferChip = t => SCRATCH_OFFER_RE.test(String(t || ''));
/* ---- WHO PAYS WHOM, READ OFF THE WORDS (owner, 3 Dec 2026, MK-527 fix 1: "we pay them" was read as "they pay us") ----
   "we pay / we buy / we purchase / we hire / our supplier / they supply us" = WE PAY THEM, we are the customer;
   "they pay us / we sell / we supply / our customer / they buy from us" = THEY PAY US, we are the supplier. Answered in
   the record's one meaning, the OTHER company's kind (js/templatefields.js SIDE_WE_PAY): 'supplier' (they supply us)
   or 'customer' (they buy from us); '' when the words say neither; 'both' when they say both, so the caller ASKS. */
const PAY_WE_PAY_RE = /\b(?:we(?:'ll| will| shall| would)?\s+(?:pay|buy|purchase|hire|rent|lease|procure|order)(?!\s+(?:nothing|no\b))|we\s+are\s+(?:the\s+)?(?:customer|buyer|client|purchaser|tenant|lessee|licensee)|our\s+(?:supplier|vendor|contractor|service\s+provider|provider|landlord|carrier)|(?:they|the\s+supplier|the\s+contractor)\s+(?:supply|supplies|provide|provides|deliver|delivers)\s+(?:to\s+)?us|paid\s+by\s+us|(?:they|the\s+supplier|the\s+contractor|(?<!['’])(?!(?:we|not|never|nobody|no|t)\b)[\w&.\-]+)(?:'ll| will| shall)?\s+(?:invoices?|bills?|charges?)\s+us|vi\s+(?:betalar|köper|hyr)|vår\s+leverantör)\b/i;
const PAY_THEY_PAY_RE = /\b(?:(?<!['’])(?!(?:we|not|never|nobody|no|t|who)\b)[\w&.\-]+(?:'ll| will| shall| would)?\s+(?:pay|pays)\s+us|we(?:'re|\s+are|\s+will\s+be|\s+get)\s+paid\s+by|we(?:'ll| will| shall)?\s+(?:invoice|bill|charge)\s+(?!nobody|no\b)|we(?:'ll| will| shall)?\s+(?:sell|supply|provide|deliver)\b(?!\s+(?:to\s+)?(?:nothing))|we\s+are\s+(?:the\s+)?(?:supplier|seller|vendor|contractor|service\s+provider|provider|landlord|lessor|licensor)|our\s+(?:customer|client|buyer)|(?:they|the\s+customer)\s+(?:buy|buys|purchase|purchases)\s+(?:from\s+us)|paid\s+to\s+us|de\s+betalar\s+oss|vi\s+säljer|vår\s+kund)\b/i;
function payWhoOfWords(sentence){
  const s = String(sentence || '');
  const we = PAY_WE_PAY_RE.exec(s), they = PAY_THEY_PAY_RE.exec(s);
  if (we && they) return { side: 'both', quote: we[0].trim() + ' · ' + they[0].trim() };
  if (we) return { side: 'supplier', quote: we[0].trim() };
  if (they) return { side: 'customer', quote: they[0].trim() };
  return { side: '', quote: '' };
}
/* ---- A [BRACKETED] GAP IS A FIELD, NEVER TEXT (owner, 3 Dec 2026, MK-527 fix 3: "[Customer legal name]", "[Site 1
   name]", "[maximum response time]" stayed plain text — not in Fill in, printed as brackets) ----
   A gap is square brackets round words a person fills: at least one letter, under 80 characters, no markup, no
   braces. Not a gap: a list or cross-reference mark ([1], [a], [iv]), an editor's note ([sic], [emphasis added]),
   [Reserved] / [Intentionally left blank]. The browser turns each into a {{marker}} when Jambo's wording is applied;
   the server's publish refuses a version whose wording still carries one (both read THIS list). */
const BRACKET_GAP_RE = /\[([^\[\]{}<>\n]{1,80})\]/g;
const BRACKET_NOT_GAP_RE = /^\s*(?:\d{1,3}|(?![xn]\s*$)[a-z]|(?!x\s*$)[ivxlc]{1,6}|(?:section|clause|article|schedule|annex(?:ure)?|appendix|exhibit|paragraph|para|bilaga|punkt|avsnitt|§)\s*[\w.()]{1,12}|[^"“”]*["“”][^"“”]+["“”][^"“”]*|sic|emphasis\s+(?:added|ours|original)|reserved|intentionally\s+(?:left\s+)?blank|omitted|deleted|redacted)\s*$/i;
function bracketGapsOf(text){
  const t = String(text == null ? '' : text), out = [];
  BRACKET_GAP_RE.lastIndex = 0;
  for (let m; (m = BRACKET_GAP_RE.exec(t));){
    const words = m[1].replace(/&nbsp;|\u00a0/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
    /* a word-less gap ([●], [___], […]) is a gap too: it prints as brackets all the same */
    const bare = /^[\s●•_.…*\-–]+$/.test(m[1]);
    if (!bare && (!/\p{L}/u.test(words) || BRACKET_NOT_GAP_RE.test(words))) continue;
    if (bare){ out.push({ raw: m[0], words: '', at: m.index, bare: true }); continue; }
    out.push({ raw: m[0], words, at: m.index });
  }
  return out;
}
/* the field key a gap's words give ("Customer legal name" → customer_legal_name), the builder's own key shape */
function bracketKeyOf(words){
  const k = String(words || '').replace(/&amp;/g, ' ').replace(/&[a-z]+;/g, ' ').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/^(?:insert|please\s+add|add|enter|type|state)\s+/i, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
  return k ? (/^[0-9]/.test(k) ? 'f' + k : k) : 'blank';
}
const SCRATCH_API = { BRACKET_GAP_RE, BRACKET_NOT_GAP_RE, bracketGapsOf, bracketKeyOf, PAY_WE_PAY_RE, PAY_THEY_PAY_RE, payWhoOfWords, SCRATCH_OFFER_RE, scratchOfferChip, SCRATCH_SAID_RE, scratchAsked, scratchWordsOff, AMOUNT_PERIODS, SCRATCH_TOTAL_RE,
  SCRATCH_PERIOD_KEYS, amountPeriodsOf, scratchPeriodAfter, scratchNum, scratchWordsRead, scratchWindowStart, scratchWindowEnd };
if (typeof module !== 'undefined' && module.exports) module.exports = SCRATCH_API;
if (typeof window !== 'undefined') Object.assign(window, SCRATCH_API);
