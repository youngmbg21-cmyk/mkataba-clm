/* ============================================================
   CHECKS BEFORE JAMBO READS — THE PAPER'S OWN GAPS, FOUND WITHOUT A MODEL
   (the in-house counsel test, 1 Dec 2026; owner's picks "checks before reading" and "NDA core-clause check")
   ============================================================
   The counsel found papers Jambo read straight past: clause 7 missing between 6 and 8, a "Schedule 2 — Service
   Levels" heading with nothing under it, "[●]" left in the price, an NDA with no survival period. Each is a fact of
   the paper itself, so HaTi finds it by reading the words — no model, nothing spent, the same answer every time.

   THIS FILE IS THE READING, loaded by the BROWSER and NODE alike (the js/nda.js pattern). It writes nothing and calls
   no route. The Plan tab says what it found before the read (pd2PreChecksHtml); nothing found is said too. The text it
   is given keeps the paper's LINES (pd2PreTextOf): every check reads a heading as a line of its own.

   WHAT IT LOOKS FOR
     · gap      a top-level clause number skipped (1, 2, 4): only small gaps, in the longest run of clause numbers the
                paper prints at the start of a line ("4.", "Clause 4", "§ 4"), so a list inside a clause, a
                list of parties or a list of years is never read as the clauses
     · sched    a Schedule / Annex / Appendix / Exhibit / Bilaga heading with no wording under it — judged by the
                LAST heading of that name, so a contents list never hides an empty schedule, nor makes one
     · blanks   spaces still to fill: the contract's own open blanks where it has a reader of them, else the
                placeholders left in the words ([●], [insert …], TBC); a signature line is never a blank
     · NDA      for an NDA only: no duty to keep the information secret · no exclusions (public, already known,
                independently developed, received from a third party) · no survival period after it ends */

const PRECHECK_GAP_MAX = 3;        // a jump of more than this is another list, never "missing clauses"
const PRECHECK_SCHED_MIN = 25;     // fewer real characters than this under a schedule heading is empty
const PRECHECK_HEAD_MAX = 90;      // a HEADING is a short line of its own, never a sentence that names one
const PRECHECK_SHOWN = 6;

/* a clause number at the start of a line: "4.", "4.  Term", "Clause 4", "Section 4 —", "§ 4 Lag"; never "4.1" (a
   sub-clause), "4)" (a list inside a clause), "Clause 4 shall…" (a sentence naming one) nor "12 Main Street" (an address) */
const _pcNum = /^\s*(?:(?:[Cc]lause|[Ss]ection|[Aa]rticle|[Kk]lausul|[Pp]unkt|CLAUSE|SECTION|ARTICLE|KLAUSUL|PUNKT|§)\s*(\d{1,2})(?!\d|\.\d)(?=\s*$|\s*[.:\-–—]|\s+[A-ZÅÄÖ])|(\d{1,2})\.(?!\d))/;   // case kept: a capital after the number, never "shall"
/* a schedule heading: the word (any case), then an id that IS one — digits, or 1–2 CAPITAL letters, or a capital roman
   numeral — and then nothing, or a dash, colon or full stop (never "Schedule of payments", "Appendix to this Agreement") */
const _pcSchedWord = /^\s*(schedule|annex(?:ure)?|appendix|exhibit|attachment|bilaga)\s+(\S+)(.*)$/i;
const _pcSchedId = /^(?:\d{1,2}|[A-Z]{1,2}|[IVX]{1,4})[.:]?$/;
const _pcSchedRest = /^\s*(?:$|[-–—:.]|\(|[A-ZÅÄÖ])/;
/* placeholders left in the words: bracketed marks and the open TBC/TBD (capitals only: "tbd" in a sentence is prose) */
const _pcBracket = /\[\s*(?:●|•|\*+|_+|x{2,}|insert[^\]]{0,40}|tbc|tbd|to be (?:confirmed|agreed)|fyll i[^\]]{0,30})\s*\]/gi;
const _pcCaps = /\bTB[CD]\b/g;
const _pcLine = /_{4,}/g;
/* a line that carries a signature, a name, a title, a date or a witness: its rule is where a hand writes, never a blank */
const _pcSignLine = /\b(?:sign(?:ed|ature)?|by|name|title|date|witness|for and on behalf|underskrift|namnförtydligande|datum|ort|befattning)\b/i;
const _pcStrip = s => String(s || '').replace(_pcBracket, ' ').replace(_pcLine, ' ').replace(/[\s\-–—:.,;()[\]]+/g, ' ').trim();
const _pcLines = text => String(text || '').split(/\r\n|\r|\n/);
const _pcCut = (s, n) => { const a = Array.from(String(s || '')); return a.length > n ? a.slice(0, n).join('') + '…' : a.join(''); };

/* the paper's own clause numbers, in runs (a restart at 1 starts a new run); gaps are read in the longest run */
/* AN ARTICLE NUMBERED IN ROMAN IS READ TOO (user testing, 2 Dec 2026, #16: RL-001 went from Article IV to Article X and
   nothing was said): "ARTICLE IV", "Article IV — Term", "Section XII." A heading NAMED as an article, section or clause
   is one list however far it jumps (up to PRECHECK_GAP_LABELLED), so a run of several missing is said whole. */
const _pcRomanHead = /^\s*(?:[Cc]lause|[Ss]ection|[Aa]rticle|CLAUSE|SECTION|ARTICLE)\s+([IVXLC]{1,7})(?=\s*$|\s*[.:\-–—]|\s+[A-ZÅÄÖ])/;
const _pcLabelled = /^\s*(?:[Cc]lause|[Ss]ection|[Aa]rticle|[Kk]lausul|[Pp]unkt|CLAUSE|SECTION|ARTICLE|KLAUSUL|PUNKT|§)\s*\d/;
const PRECHECK_GAP_LABELLED = 8;
function _pcRoman(r){
  const V = { I: 1, V: 5, X: 10, L: 50, C: 100 }; let n = 0;
  for (let i = 0; i < r.length; i++){ const a = V[r[i]], b = V[r[i + 1]] || 0; if (!a) return 0; n += a < b ? -a : a; }
  return n;
}
function _pcToRoman(n){
  const T = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let out = '';
  for (const [v, w] of T) while (n >= v){ out += w; n -= v; }
  return out;
}
/* A LIST INSIDE A CLAUSE IS NOT THE CLAUSES (fresh-eyes check, 3 Dec 2026: "1. deliver… 2. install…" inside clause 5
   started a new run, clauses 6–10 then joined it, and 3, 4 and 5 were said missing "between 2 and 6"): each number
   joins the run it continues — the one whose last number is just below it, the latest touched where two do; a 1 that
   continues none starts a new run; any other number joins the run that has come furthest, when it is past that run's
   last, so a real gap (1, 2, 3, 5) is still read and a repeated number is never one */
function precheckGaps(text){
  const runs = []; let tick = 0;
  for (const line of _pcLines(text)){
    const r = line.match(_pcRomanHead);
    const m = r ? null : line.match(_pcNum);
    if (!r && !m) continue;
    const n = r ? _pcRoman(r[1]) : Number(m[1] || m[2]); if (!(n >= 1)) continue;
    const item = { n, roman: !!r, labelled: !!r || _pcLabelled.test(line) };
    /* a roman list and a digit list are two lists */
    const mine = runs.filter(run => run[0].roman === item.roman);
    const last = run => run[run.length - 1].n;
    const next = mine.filter(run => last(run) === n - 1).sort((a, b) => b.t - a.t)[0];
    let to = next;
    if (!to && n !== 1 && mine.length){
      const far = mine.reduce((a, run) => last(run) > last(a) || (last(run) === last(a) && run.t > a.t) ? run : a);
      if (last(far) >= n) continue;
      to = far;
    }
    if (!to){ to = []; runs.push(to); }
    to.push(item); to.t = ++tick;
  }
  const best = runs.reduce((a, r) => r.length > a.length ? r : a, []);
  if (best.length < 3) return [];
  const out = [], say = (it, k) => it.roman ? _pcToRoman(k) : String(k);
  for (let i = 1; i < best.length; i++){
    const a = best[i - 1], b = best[i], gap = b.n - a.n, max = (a.labelled && b.labelled) ? PRECHECK_GAP_LABELLED : PRECHECK_GAP_MAX;
    if (gap > 1 && gap <= max + 1) for (let k = a.n + 1; k < b.n; k++) out.push({ k: 'gap', n: say(b, k), between: [say(a, a.n), say(b, b.n)] });
  }
  return out;
}
/* a schedule heading, or null */
function _pcSchedOf(line){
  const t = String(line || '').trim(); if (!t || t.length > PRECHECK_HEAD_MAX) return null;
  const m = t.match(_pcSchedWord); if (!m || !_pcSchedId.test(m[2]) || !_pcSchedRest.test(m[3])) return null;
  return { name: t.replace(/\s+/g, ' '), key: m[1].toLowerCase().replace(/ure$/, '') + ' ' + m[2].replace(/[.:]$/, '').toUpperCase() };
}
/* a schedule heading with nothing under it, judged by the LAST heading of that name (the schedule itself, after any
   contents list) — its wording runs to the next heading of any schedule, or the end */
function precheckSchedules(text){
  const lines = _pcLines(text), heads = [];
  lines.forEach((line, i) => { const h = _pcSchedOf(line); if (h) heads.push(Object.assign(h, { i })); });
  const last = new Map(); heads.forEach((h, j) => last.set(h.key, j));
  const out = [];
  for (const j of last.values()){
    const h = heads[j], end = j + 1 < heads.length ? heads[j + 1].i : lines.length;
    if (_pcStrip(lines.slice(h.i + 1, end).join(' ')).length < PRECHECK_SCHED_MIN) out.push({ k: 'sched', name: _pcCut(h.name, 60) });
  }
  return out;
}
/* the placeholders left in the words; a rule on a signature line is where a hand writes, never a blank */
function precheckLeft(text){
  let n = 0;
  for (const line of _pcLines(text)){
    n += (line.match(_pcBracket) || []).length + (line.match(_pcCaps) || []).length;
    if (!_pcSignLine.test(line)) n += (line.match(_pcLine) || []).length;
  }
  return n;
}
/* spaces still to fill: where the contract has a reader of its blanks (contractBlanks found any), ITS open count — an
   answer filled in Details is stored apart from the words, so the words still show the mark; else the marks left */
function precheckBlanks(text, blanks){
  const list = Array.isArray(blanks) ? blanks.filter(Boolean) : [];
  const n = list.length ? list.filter(b => !String(b.value == null ? '' : b.value).trim()).length : precheckLeft(text);
  return n ? [{ k: 'blanks', n }] : [];
}
/* AN NDA'S THREE CORE CLAUSES: a duty to keep it secret, the usual exclusions, and how long it lasts (English and
   Swedish; a Swedish word is ended by a lookahead, since \b does not see å, ä or ö) */
const PRECHECK_NDA = [
  ['nda_duty', new RegExp([
    '\\b(?:keep|hold|treat|maintain|protect)\\b[^.]{0,80}\\b(?:confidential|in confidence|secret)',
    '\\b(?:shall|will|must|agrees?|undertakes?|may)\\s+(?:to\\s+)?(?:not|never)\\s+(?:to\\s+)?(?:\\w+\\s+){0,2}(?:disclose|divulge|reveal|make available)',
    '\\bnot\\s+to\\s+(?:disclose|divulge|reveal)',
    '\\bnon-disclosure obligations?\\b|\\bobligations? of confidentiality\\b|\\bconfidentiality obligations?\\b',
    '(?:iaktta|iakttaga)\\s+(?:\\S+\\s+)?sekretess|tystnadsplikt|sekretess(?:skyldighet|åtagande|förpliktelse)|hemlighålla',
    '\\b(?:hålla|behandla)\\s[^.]{0,60}(?:hemlig|konfidentiell)|\\binte\\s[^.]{0,30}(?:röja|avslöja|lämna ut)'].join('|'), 'i')],
  ['nda_excl', new RegExp([
    '\\bpublic(?:ly)? (?:domain|available|known)|\\b(?:generally|otherwise) (?:available|known) to the public|\\bavailable to the public',
    '\\balready (?:known|in (?:its|the \\w+\'?s?) possession)|\\bknown to the (?:recipient|receiving party)[^.]{0,40}\\b(?:before|prior)',
    '\\b(?:independently developed|developed independently)|\\b(?:lawfully|rightfully) (?:received|obtained|in)',
    '\\bfrom a third party (?:without|not under|who)',
    'allmänt (?:känd|tillgänglig)|redan (?:känd|kände)|självständigt (?:utvecklad|framtagen)|från tredje (?:man|part)'].join('|'), 'i')],
  ['nda_survive', new RegExp([
    '\\bsurviv(?:e|es|al)\\b|\\bcontinue[sd]? (?:in (?:full )?force|to (?:apply|bind))',
    '\\bfor (?:a period of )?(?:\\w+ )?\\(?\\d*\\)? ?(?:years?|months?) (?:after|from|following)',
    '\\b(?:years?|months?) (?:after|from|following) (?:the )?(?:termination|expiry|end|disclosure|date)',
    '\\b(?:gäller|fortsätter)\\b[^.]{0,60}\\s(?:år|månader)(?![a-zåäö])'].join('|'), 'i')],
];
function precheckNda(text){
  const t = String(text || '');
  if (t.replace(/\s+/g, '').length < 200) return [];   // too little wording to say anything is missing
  return PRECHECK_NDA.filter(([, re]) => !re.test(t)).map(([k]) => ({ k }));
}
/* THE ONE READING: what the paper is missing, before Jambo reads it. `blanks` is the contract's own list
   (contractBlanks); `nda` says whether it is an NDA (ndaIs); `noBlanks` leaves the blanks out (their paper: Fill in is
   not ours to press). Returns { found, checked } — checked names what was looked at, so "nothing missing" is said
   only of what was really checked. */
function precheckPaper(text, opts){
  const o = opts || {};
  const t = String(text || '');
  if (!t.trim()) return { found: [], checked: [] };
  const found = [...precheckGaps(t), ...precheckSchedules(t), ...(o.noBlanks ? [] : precheckBlanks(t, o.blanks)), ...(o.nda ? precheckNda(t) : [])];
  return { found, checked: ['numbers', 'schedules'].concat(o.noBlanks ? [] : ['blanks'], o.nda ? ['nda'] : []) };
}

const PRECHECK_API = { PRECHECK_GAP_MAX, PRECHECK_SCHED_MIN, PRECHECK_HEAD_MAX, PRECHECK_SHOWN, PRECHECK_NDA, precheckGaps, precheckSchedules, precheckLeft, precheckBlanks, precheckNda, precheckPaper };
if (typeof window !== 'undefined') Object.assign(window, PRECHECK_API);
if (typeof module !== 'undefined' && module.exports) module.exports = PRECHECK_API;
