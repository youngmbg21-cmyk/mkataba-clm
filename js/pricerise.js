/* ============================================================
   A PRICE RISE IS WARNED BEFORE IT TAKES EFFECT (owner, 1 Dec 2026: "Build the Legora + Stripe way" — the
   drawing "Two gaps, drawn", gap 1)
   ============================================================
   READ OFF THE PAPER, NEVER GUESSED. A clause that raises the price (a fixed per cent, or in line with an index such
   as CPI) is found in the contract's own words; the day it takes effect is worked out from the clause ("on 1 January",
   "on each anniversary of the Effective Date") and the contract's own start date; the last day to object from a
   notice it gives ("no later than thirty (30) days before"). What the paper does not say stays null and is said so.

   ONE FACT, ONE HOME: the rise becomes a DUTY on the contract (a proposal on its Duties page, decided like every other
   duty — nothing is written by reading). Once it is a duty, everything already built follows: the Calendar, the
   reminders, and the Board's Needs you, where it shows PRICE_WARN_DAYS ahead (not 7 like other duties) with the
   paper's words, a soft badge (Object by … / In N days) and its acts (Check the price · Accept).

   Both hosts read this file (the server's reminder at PRICE_WARN_DAYS uses priceRiseDays). Reading writes nothing.
   ============================================================ */

/* how far ahead a confirmed price rise joins Needs you and is reminded (the drawing: "60 and 7 days before") */
const PRICE_WARN_DAYS = 60;

const _prMonths = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const _prWordNums = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30, sixty: 60, ninety: 90 };
const _prIso = d => d.toISOString().slice(0, 10);
const _prDay = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };

/* the sentence is about money changing: a price, fee, rate, rent or charge that rises, is adjusted or indexed */
const PRICE_SUBJECT = /\b(?:price|prices|fee|fees|rate|rates|rent|charge|charges|tariff|sum|sums|amount payable)\b/i;
const PRICE_PCT = /\b(?:increase|increased|rise|raised|adjust(?:ed)?|escalat\w*)\b[^.]{0,80}?\bby\s+(?:[a-z][a-z\- ]{0,30}\(\s*)?(\d{1,2}(?:\.\d+)?)\s*(?:%|per\s?cent)/i;
/* "may increase/raise/revise/change/vary its prices … on/upon/by giving thirty (30) days' (prior) (written) notice" */
const PRICE_ON_NOTICE = /\b(?:may|can|shall be entitled to|is entitled to|reserves the right to|has the right to)\b[^.;]{0,60}?\b(?:increase|raise|revise|change|adjust|vary|amend)\b[^.;]{0,80}?\b(?:on|upon|by giving|with|giving|after)\s+(?:(?:the|a|its|their|to|[A-Z][a-z]+)\s+){0,3}(?:not less than\s+|at least\s+)?(?:([a-z]+)\s*\(\s*)?(\d{1,3}|[a-z]+)\s*\)?\s*(?:calendar\s+|business\s+)?days?['’]?\s+(?:prior\s+|advance\s+)?(?:written\s+)?notice/i;
const PRICE_INDEX = /\b(?:consumer price index|\bCPI\b|retail price index|\bRPI\b|cost of living index|indexation|index(?:ed)? (?:to|in line with))/i;
const PRICE_INDEX_WORDS = /consumer price index|\bCPI\b|retail price index|\bRPI\b|cost of living index|indexation|index(?:ed)? (?:to|in line with)/i;

/* the paper split into numbered paragraphs, each with its own § (the number it starts with, or its heading's) */
function _prParas(text){
  const out = []; let sec = '';
  String(text || '').split(/\n+/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean).forEach(p => {
    const m = /^(?:clause|section|§)?\s*(\d{1,2}(?:\.\d{1,2}){0,2})[.)]?\s+/i.exec(p);
    if (m) sec = m[1];
    out.push({ sec, text: p });
  });
  return out;
}
/* the contract's own start: the record's dates first, then the paper's effective date, then the signing day */
function _prStart(c){
  const f = (c && c.fields) || {};
  for (const v of [c && c.effectiveDate, f.effDate, c && c.startDate, c && c.start, c && c.signedAt]){ const d = _prDay(v); if (d) return d; }
  return null;
}
/* the next day, on or after today, that a yearly rise falls on */
function _prNextYearly(month, day, today){
  let d = new Date(Date.UTC(today.getUTCFullYear(), month - 1, day));
  if (d < today) d = new Date(Date.UTC(today.getUTCFullYear() + 1, month - 1, day));
  return d;
}
/* the day the clause says it takes effect, or null (never guessed) */
function _prEffective(t, c, today){
  const named = /\b(?:on|from|with effect from|each|every)\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(?:day\s+of\s+)?([A-Za-z]{3,9})\b/.exec(t)
    || /\b(?:on|from|each|every)\s+([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?\b/.exec(t);
  if (named){
    const a = named[1], b = named[2];
    const month = _prMonths[String(isNaN(+a) ? a : b).toLowerCase()], day = +(isNaN(+a) ? b : a);
    if (month && day >= 1 && day <= 31) return _prNextYearly(month, day, today);
  }
  if (/\banniversary\b|\b(?:annually|each year|every year|yearly|once a year|per annum)\b/i.test(t)){
    const s = _prStart(c); if (!s) return null;
    return _prNextYearly(s.getUTCMonth() + 1, s.getUTCDate(), today);
  }
  return null;
}
/* the notice the paper gives to object before the rise, in days, or null */
function _prNotice(t){
  const m = /\b(?:object|objection|dispute|reject|terminate|termination)\b[^.]{0,120}?\b(?:no later than|not later than|at least|within)\s+(?:([a-z]+)\s*\(\s*)?(\d{1,3}|[a-z]+)\s*\)?\s+(?:calendar\s+|business\s+)?days?\b[^.]{0,60}?\b(?:before|prior to|of (?:the )?notice)/i.exec(t);
  if (!m) return null;
  const n = /^\d+$/.test(m[2]) ? +m[2] : _prWordNums[String(m[2] || m[1] || '').toLowerCase()];
  return n > 0 && n <= 365 ? n : null;
}
/* the words to mark in the quote: the part that says how and when the price moves */
function _prMarkOf(t){
  const p = PRICE_PCT.exec(t);
  if (p){ const w = p[0].replace(/^.*?\b(increase\w*|rise|raised|adjust\w*|escalat\w*)\b/i, '$1'); return t.charAt(p.index + p[0].length) === ')' ? w + ')' : w; }
  const m = /\b(?:adjust|increas|revis|index)\w*\b[^.;]{0,60}?\b\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\b/i.exec(t)
    || /\b(?:adjust|increas|revis|index)\w*\b[^.;]{0,60}?(?:\bannually\b|\beach year\b|\bevery year\b|\banniversary\b)/i.exec(t);
  return m ? m[0].trim() : '';
}

/* THE SAME PAPER IS READ ONCE (Green-up 2, 1 Dec 2026). The to-decide duties are listed for EVERY contract on each
   Board ⇄ Paper switch (triageHeldObligations → priceRiseProposals), and reading the paper of a template contract
   means drawing its whole body (docPlainText → freezeContractHtml → docBody) — 430 contracts a switch, which made the
   switch slower than opening the Board (home-speed-verify). So each contract remembers its last reading beside
   everything the reading is made of: the day, the stored words of every kind (compared as the same string), the
   template, the filled-in blanks and the dates. Anything of those moved = read afresh; nothing is ever written. */
const _prKept = (typeof WeakMap === 'function') ? new WeakMap() : null;
function _prKeyOf(c, today){
  let fields = ''; try { fields = JSON.stringify([c.fields || null, c.fills || null]); } catch (_){ globalThis.hatiQuiet?.('pricerise:_prKeyOf', _); fields = String(Math.random()); }
  return [String(today || new Date().toISOString().slice(0, 10)), c.status, !!c.archived, c.format, c.template, c.redlineText, c.upload && c.upload.extractedText, c.text,
    c.execution && c.execution.html, c.signedCopy && c.signedCopy.text, fields, c.counterparty, c.value, c.name,
    c.effectiveDate, c.startDate, c.start, c.signedAt];
}
function priceRiseRead(c, today){
  if (!c || typeof c !== 'object' || !_prKept) return _priceRiseReadNow(c, today);
  const key = _prKeyOf(c, today), was = _prKept.get(c);
  if (was && was.key.length === key.length && was.key.every((v, i) => v === key[i])) return was.val ? { ...was.val } : null;
  const val = _priceRiseReadNow(c, today);
  _prKept.set(c, { key, val });
  return val ? { ...val } : null;
}
/* THE ONE READING: the contract's price rise, or null. `today` an ISO day (tests pass it; the page passes todayISO()) */
function _priceRiseReadNow(c, today){
  if (!c || c.status === 'Declined' || c.archived) return null;
  let text = '';
  try { text = (typeof docPlainText === 'function') ? docPlainText(c) : ((c.upload && c.upload.extractedText) || c.text || ''); } catch (_){ globalThis.hatiQuiet?.('pricerise:_priceRiseReadNow', _); text = ''; }
  if (!text) return null;
  const T = _prDay(today) || _prDay(new Date().toISOString());
  const paras = _prParas(text);
  for (let i = 0; i < paras.length; i++){
    const p = paras[i], t = p.text;
    if (!PRICE_SUBJECT.test(t)) continue;
    const pct = PRICE_PCT.exec(t), idx = PRICE_INDEX_WORDS.test(t);
    /* A RISE AT ONE SIDE'S WORD, ON NOTICE (user testing, 2 Dec 2026, #19: "AIT may raise its prices on thirty (30) days'
       notice" was read as nothing) — no figure and no day: kind 'notice', its notice days, never a dated duty */
    const onNotice = !pct && !idx ? PRICE_ON_NOTICE.exec(t) : null;
    if (onNotice){
      const n = /^\d+$/.test(onNotice[2]) ? +onNotice[2] : _prWordNums[String(onNotice[2] || onNotice[1] || '').toLowerCase()];
      return { kind: 'notice', pct: null, sec: p.sec || '', quote: (q => q.length > 320 ? q.slice(0, 317) + '…' : q)(t.replace(/^(?:clause|section|§)?\s*\d{1,2}(?:\.\d{1,2}){0,2}[.)]?\s+/i, '')),
        mark: onNotice[0].trim(), effective: null, objectBy: null, noticeDays: n > 0 && n <= 365 ? n : null, yearly: false };
    }
    if (!pct && !idx) continue;
    /* the notice may sit in the same paragraph or the one after it (§7.3 after §7.2) */
    const near = t + ' ' + ((paras[i + 1] && paras[i + 1].text) || '');
    const eff = _prEffective(t, c, T);
    const notice = _prNotice(near);
    const objectBy = eff && notice ? new Date(eff.getTime() - notice * 86400000) : null;
    return {
      kind: pct ? 'pct' : 'index', pct: pct ? Number(pct[1]) : null,
      sec: p.sec || '', quote: (q => q.length > 320 ? q.slice(0, 317) + '…' : q)(t.replace(/^(?:clause|section|§)?\s*\d{1,2}(?:\.\d{1,2}){0,2}[.)]?\s+/i, '')), mark: _prMarkOf(t),
      effective: eff ? _prIso(eff) : null, objectBy: objectBy && objectBy >= T ? _prIso(objectBy) : null,
      noticeDays: notice, yearly: /anniversary|annually|each year|every year|yearly|per annum|\b(?:each|every)\s+\d{1,2}/i.test(t)
    };
  }
  return null;
}
/* days from today to an ISO day (negative = passed) */
function priceRiseDays(iso, today){ const a = _prDay(iso), b = _prDay(today) || _prDay(new Date().toISOString()); return a && b ? Math.round((a - b) / 86400000) : null; }

/* the duty a rise becomes, PROPOSED (the Duties page asks; nothing is written here). None when the paper gives no day,
   or a price duty already stands on the contract. Due on the last day to object where the paper gives one, else the
   day it takes effect: the day that matters. */
function priceRiseProposals(c, today){
  const R = priceRiseRead(c, today); if (!R || !R.effective) return [];
  const obs = Array.isArray(c.obligations) ? c.obligations : [];
  if (obs.some(o => o && o.origin === 'price' && o.price && o.price.effective === R.effective)) return [];
  const t = (k, v) => (typeof i18t === 'function') ? i18t(k, v) : k;
  const when = (typeof window !== 'undefined' && typeof window.fmtDocDate === 'function' && window.fmtDocDate(R.effective)) || R.effective;
  const desc = t(R.kind === 'pct' ? 'pr_desc_pct' : 'pr_desc_index', { sec: R.sec ? '§' + R.sec : '', pct: R.pct, when }).replace(/\s+/g, ' ').trim();
  return [{ desc, due: R.objectBy || R.effective, recurring: R.yearly ? 'yearly' : 'none', party: 'us', quote: R.quote, clause: R.sec, kind: 'dated', origin: 'price',
    price: { kind: R.kind, pct: R.pct, effective: R.effective, objectBy: R.objectBy, noticeDays: R.noticeDays, mark: R.mark } }];
}
/* a duty that is a price rise, with its days worked out for today (the next year's on a yearly duty: same lead time) */
function priceDutyOf(o, today){
  if (!o || o.origin !== 'price' || !o.price) return null;
  const P = o.price, due = o.due || P.objectBy || P.effective;
  const lead = P.effective && due ? priceRiseDays(P.effective, due) : 0;
  const nowDue = (typeof obligationDue === 'function' ? obligationDue(o) : null) || due;
  const eff = lead && nowDue ? _prIso(new Date(_prDay(nowDue).getTime() + lead * 86400000)) : (P.effective || nowDue);
  return { kind: P.kind, pct: P.pct, mark: P.mark || '', effective: eff, objectBy: P.objectBy ? nowDue : null,
    days: priceRiseDays(nowDue, today), effDays: priceRiseDays(eff, today) };
}

const PRICE_RISE_API = { PRICE_WARN_DAYS, priceRiseRead, priceRiseDays, priceRiseProposals, priceDutyOf };
if (typeof module !== 'undefined' && module.exports) module.exports = PRICE_RISE_API;
if (typeof window !== 'undefined') Object.assign(window, PRICE_RISE_API);
