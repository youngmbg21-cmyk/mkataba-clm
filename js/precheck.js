/* ============================================================
   CHECKS BEFORE JAMBO READS — THE PAPER'S OWN GAPS, FOUND WITHOUT A MODEL
   (the in-house counsel test, 1 Dec 2026; owner's picks "checks before reading" and "NDA core-clause check")
   ============================================================
   The counsel found papers Jambo read straight past: clause 7 missing between 6 and 8, a "Schedule 2 — Service
   Levels" heading with nothing under it, "[●]" left in the price, an NDA with no survival period. Each is a fact of
   the paper itself, so HaTi finds it by reading the words — no model, nothing spent, the same answer every time.

   THIS FILE IS THE READING, loaded by the BROWSER and NODE alike (the js/nda.js pattern). It writes nothing and calls
   no route. The Plan tab says what it found before the read (pd2PreChecksHtml); nothing found is said too.

   WHAT IT LOOKS FOR
     · gap      a top-level clause number skipped (1, 2, 4): only small gaps between numbers the paper itself prints
                at the start of a line, so a list of years or prices is never read as clauses
     · sched    a Schedule / Annex / Appendix / Exhibit / Bilaga heading with no wording under it
     · blanks   spaces still to fill: the contract's own open blanks (contractBlanks, passed in) and the usual
                placeholders left in the words ([●], [insert …], ____, TBC)
     · NDA      for an NDA only: no duty to keep the information secret · no exclusions (public, already known,
                independently developed, lawfully received) · no survival period after the agreement ends */

const PRECHECK_GAP_MAX = 3;        // a jump of more than this is another list, never "missing clauses"
const PRECHECK_SCHED_MIN = 25;     // fewer real characters than this under a schedule heading is empty
const PRECHECK_HEAD_MAX = 90;      // a schedule HEADING is a short line of its own, never a sentence that names one
const PRECHECK_SHOWN = 6;

const _pcNum = /^\s*(?:(?:clause|section|article|klausul|punkt)\s+)?(\d{1,2})\s*[.)](?!\d)\s*\S/i;
const _pcSched = /^\s*(schedule|annex(?:ure)?|appendix|exhibit|attachment|bilaga)\s+([0-9]{1,2}|[A-Z]{1,2}|[IVX]{1,4})\b/i;
const _pcPlaceholder = /\[\s*(?:●|•|\*+|_+|\.{3,}|…|x{2,}|insert[^\]]{0,40}|tbc|tbd|to be (?:confirmed|agreed)|fyll i[^\]]{0,30})\s*\]|_{4,}|\bTBC\b|\bTBD\b/gi;
const _pcStrip = s => String(s || '').replace(_pcPlaceholder, ' ').replace(/[\s\-–—:.,;()[\]]+/g, ' ').trim();

/* the paper's own top-level numbers, in the order printed; a gap is a small skip between two of them */
function precheckGaps(text){
  const nums = [];
  for (const line of String(text || '').split(/\r?\n/)){
    const m = line.match(_pcNum); if (!m) continue;
    const n = Number(m[1]); if (!(n >= 1)) continue;
    /* only a number that goes ON from the last one counts (a restart is a new list: the schedules' own 1, 2, 3) */
    if (nums.length && n <= nums[nums.length - 1]) { if (n === 1) break; continue; }
    nums.push(n);
  }
  if (nums.length < 3) return [];
  const out = [];
  for (let i = 1; i < nums.length; i++){
    const a = nums[i - 1], b = nums[i];
    if (b - a > 1 && b - a <= PRECHECK_GAP_MAX + 1) for (let k = a + 1; k < b; k++) out.push({ k: 'gap', n: String(k), between: [String(a), String(b)] });
  }
  return out;
}
/* a schedule heading with nothing under it before the next heading or the end */
function precheckSchedules(text){
  const lines = String(text || '').split(/\r?\n/), heads = [];
  lines.forEach((line, i) => { const t = line.trim(); if (t.length <= PRECHECK_HEAD_MAX && _pcSched.test(t)) heads.push({ i, name: t.replace(/\s+/g, ' ') }); });
  const out = [], seen = new Set();
  heads.forEach((h, j) => {
    const end = j + 1 < heads.length ? heads[j + 1].i : lines.length;
    const body = lines.slice(h.i + 1, end).join(' ');
    const key = h.name.toLowerCase().match(_pcSched).slice(1, 3).join(' ');
    /* a schedule named twice (a contents list, then the schedule itself) is judged by its LAST heading */
    if (_pcStrip(body).length < PRECHECK_SCHED_MIN) { if (!seen.has(key)) out.push({ k: 'sched', name: h.name.slice(0, 60), key }); }
    else { const at = out.findIndex(x => x.key === key); if (at >= 0) out.splice(at, 1); seen.add(key); }
  });
  return out.map(({ k, name }) => ({ k, name }));
}
/* spaces still to fill: the contract's own open blanks, else the placeholders left in the words */
function precheckBlanks(text, blanks){
  const open = (Array.isArray(blanks) ? blanks : []).filter(b => b && !String(b.value == null ? '' : b.value).trim()).length;
  const left = (String(text || '').match(_pcPlaceholder) || []).length;
  const n = Math.max(open, left);
  return n ? [{ k: 'blanks', n }] : [];
}
/* AN NDA'S THREE CORE CLAUSES: a duty to keep it secret, the usual exclusions, and how long it lasts */
const PRECHECK_NDA = [
  ['nda_duty', /\b(?:keep|hold|treat|maintain)\b[^.]{0,80}\b(?:confidential|in confidence|secret)|\bshall not\b[^.]{0,40}\b(?:disclose|divulge|reveal)|\bnon-disclosure obligations?\b|\b(?:hålla|behandla)\b[^.]{0,60}\b(?:hemlig|konfidentiell)|\binte\b[^.]{0,30}\b(?:röja|avslöja|lämna ut)/i],
  ['nda_excl', /\bpublic(?:ly)? (?:domain|available|known)|\balready (?:known|in (?:its|the \w+'?s?) possession)|\bindependently developed|\blawfully (?:received|obtained)|\bfrom a third party (?:without|not under)|\ballmänt (?:känd|tillgänglig)|\bredan (?:känd|kände)/i],
  ['nda_survive', /\bsurviv(?:e|es|al)\b|\bcontinue[sd]? (?:in (?:full )?force|to (?:apply|bind))|\bfor (?:a period of )?(?:\w+ )?\(?\d*\)? ?(?:years?|months?) (?:after|from|following)|\b(?:years?|months?) (?:after|from|following) (?:the )?(?:termination|expiry|end|disclosure|date)|\b(?:gäller|fortsätter)\b[^.]{0,60}\s(?:år|månader)(?![a-zåäö])/i],   /* \b does not see å: the Swedish words end by a lookahead */
];
function precheckNda(text){
  const t = String(text || '');
  if (t.replace(/\s+/g, '').length < 200) return [];   // too little wording to say anything is missing
  return PRECHECK_NDA.filter(([, re]) => !re.test(t)).map(([k]) => ({ k }));
}
/* THE ONE READING: what the paper is missing, before Jambo reads it. `blanks` is the contract's own open list
   (contractBlanks); `nda` says whether it is an NDA (ndaIs). Returns { found, checked } — checked names what was
   looked at, so "nothing missing" is said only of what was really checked. */
function precheckPaper(text, opts){
  const o = opts || {};
  const t = String(text || '');
  if (!t.trim()) return { found: [], checked: [] };
  const found = [...precheckGaps(t), ...precheckSchedules(t), ...precheckBlanks(t, o.blanks), ...(o.nda ? precheckNda(t) : [])];
  return { found, checked: ['numbers', 'schedules', 'blanks'].concat(o.nda ? ['nda'] : []) };
}

const PRECHECK_API = { PRECHECK_GAP_MAX, PRECHECK_SCHED_MIN, PRECHECK_HEAD_MAX, PRECHECK_SHOWN, PRECHECK_NDA, precheckGaps, precheckSchedules, precheckBlanks, precheckNda, precheckPaper };
if (typeof window !== 'undefined') Object.assign(window, PRECHECK_API);
if (typeof module !== 'undefined' && module.exports) module.exports = PRECHECK_API;
