// HaTi — document designs (the "company standard template" layer).
/* This module is require()d directly (the server and the design tests load it
   without a window), so the translator may not be there. Same guarded shape
   js/fieldlib.js uses: the reader's language where it is available, the
   English word where it is not — never a dictionary key on the page. */
const BR_T = (k, en) => (typeof i18t === 'function' ? i18t(k) : en);
// ONE module for both sides of the wire (window global in the browser,
// CommonJS on the server), because the list of designs IS the contract
// between the Design step, the org_branding storage and every render
// surface: whichever side validates a designId must agree on the catalogue.
//
// Per DESIGN-contract-designer.md: five fixed designs, no free-form editing.
// The design layer wraps the document body — it NEVER rewrites clause text,
// and it never touches the frozen execution.html (the header/footer render
// as chrome outside the body, exactly as the legacy letterhead always has,
// so sealing and verification are unaffected by construction).
//
// Every style below is INLINE. Not a shortcut: the print sheet (#print-root)
// deliberately carries none of the application's stylesheet, so a design
// that leaned on classes would print as unstyled text (see the reasoning at
// js/views/portal.js printExecutionBlock). One string, correct everywhere.

const BR_ESC = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The one logo transport the product accepts (same regex as the server route).
const BR_LOGO_OK = u => typeof u === 'string' && /^data:image\/(png|jpe?g|webp|svg\+xml);base64,/.test(u);

const DESIGN_LOGO_POSITIONS = ['top-left', 'top-center', 'top-right', 'footer'];

/* The catalogue. Eight designs, fixed — adding a ninth is a product decision,
   not a code path. `defaultLogoPos` is a starting point; the customer's saved
   position always wins. `usesAccent` drives the Design step's colour controls
   (no point offering a colour the design will not show). Each design earns
   its place with a distinct structural device: centred rule, thin line, page
   border, horizontal band, summary box, vertical rule, centred ceremony,
   parties panel — never two flavours of the same skeleton. */
const DOC_DESIGNS = [
  { id: 'classic-letterhead', name: 'Classic Letterhead',
    blurb: 'Centred logo and company name over a double rule — traditional official letterhead.',
    bestFor: 'Established firms, banks, professional services',
    defaultLogoPos: 'top-center', usesAccent: false },
  { id: 'modern-minimal', name: 'Modern Minimal',
    blurb: 'Small logo, generous white space, one thin line in your company colour.',
    bestFor: 'Tech companies, startups, agencies',
    defaultLogoPos: 'top-left', usesAccent: true },
  { id: 'formal-legal', name: 'Formal Legal',
    blurb: 'A ruled border around the page and a formal serif header — counsel-prepared.',
    bestFor: 'Law-firm review, regulated industries, high-value deals',
    defaultLogoPos: 'top-right', usesAccent: false },
  { id: 'bold-corporate', name: 'Bold Corporate',
    blurb: 'A full-width band in your brand colour with the logo inside it.',
    bestFor: 'FMCG, retail, consumer brands',
    defaultLogoPos: 'top-left', usesAccent: true },
  { id: 'compact-executive', name: 'Compact Executive',
    blurb: 'Opens with a contract-at-a-glance box; the logo sits quietly in the footer.',
    bestFor: 'Procurement teams and busy signers',
    defaultLogoPos: 'footer', usesAccent: false },
  { id: 'modern-editorial', name: 'Modern Editorial',
    blurb: 'A slim vertical rule in your colour down the left edge, an asymmetric header and a confident title.',
    bestFor: 'Consultancies, media, design-led firms',
    defaultLogoPos: 'top-left', usesAccent: true },
  { id: 'ceremonial', name: 'Ceremonial',
    blurb: 'Centred crest, spaced capitals and an ornamented rule — treaty-grade formality, deliberately monochrome.',
    bestFor: 'High-value signings, boards, landmark deals',
    defaultLogoPos: 'top-center', usesAccent: false },
  { id: 'facing-parties', name: 'Facing Parties',
    blurb: 'Opens with both parties face-to-face in a tinted panel, the key facts on a line beneath.',
    bestFor: 'Partnerships, distribution and joint work',
    defaultLogoPos: 'top-left', usesAccent: true },
];
const docDesignById = id => DOC_DESIGNS.find(d => d.id === id) || null;

/* ---------- structures ----------

   A DESIGN dresses the document: header, footer, typeface, accent. It never
   touches the words. A STRUCTURE re-lays out the body those words sit in —
   the page architecture rather than the outfit. The two are chosen
   independently, so a customer can put counsel-grade typography on a
   two-column page without one choice dictating the other.

   THE RULE EVERY STRUCTURE OBEYS: clause text, clause numbering and field
   values are never rewritten. A structure may restyle the body and it may ADD
   navigation in front of it (a contents page). It may not reorder, reword or
   renumber what is already there — the negotiation record files changes
   against `data-clause-id` on the heading that opens a clause, and moving that
   heading re-points every change filed against it (see js/clausemodel.js).

   That rule is why every structure below is pure CSS, keyed off
   `data-doc-structure` on the paper div exactly as the designs key off
   `data-doc-body`. Nothing about the document HTML changes, so the five render
   surfaces, the sealed copy and the PDF all pick the structure up for free.

   THERE WAS A FIFTH, AND IT WAS NOT A STRUCTURE. `contents-first` prepended a
   contents page and left the body alone — so choosing it meant giving up
   Margin Numbers, Two Columns or Ruled Clauses to get one, and wanting a
   contents page ON a two-column policy booklet was simply not expressible.
   That is a symptom of a wrong shape: a contents page is not a way of laying
   the body out, it is a thing that is either in front of the document or not.

   IT IS ITS OWN FLAG NOW (`contents`, Young 10 Aug 2026), off unless asked
   for, and it composes with all four layouts. normalizeDesignBranding migrates
   the old id, so a document saved as Contents First keeps its contents page. */
const DOC_STRUCTURES = [
  { id: 'standard-flow', name: 'Standard Flow',
    blurb: 'One column, top to bottom — the layout every contract uses today.',
    bestFor: 'A straight replacement for an existing paper form',
    device: 'none' },
  { id: 'margin-numbers', name: 'Margin Numbers',
    blurb: 'Clause headings hang out into a ruled left margin, so the numbers line up in their own column.',
    bestFor: 'Long agreements that get referred back to in disputes',
    device: 'css' },
  { id: 'two-column', name: 'Two Columns',
    blurb: 'The body sets in two narrow columns, the way a policy booklet reads. Usually saves a page.',
    bestFor: 'Standard terms that ride behind every order',
    device: 'css' },
  { id: 'ruled-clauses', name: 'Ruled Clauses',
    blurb: 'A rule above every clause and room around it, so no clause can be skimmed past.',
    bestFor: 'Procurement teams comparing supplier terms',
    device: 'css' },
];
/* The retired id, kept by name because records still carry it. */
const LEGACY_CONTENTS_STRUCTURE = 'contents-first';
const docStructureById = id => DOC_STRUCTURES.find(s => s.id === id) || null;
const DEFAULT_STRUCTURE = 'standard-flow';

/* Pairings the product refuses, and the reason a customer is given. A style
   and a structure can each be sound and still fight each other on the page;
   the Design step greys the structure out and says why rather than letting a
   customer publish something that reads badly. Keyed "<designId>|<structureId>". */
const STRUCTURE_BLOCKED = {
  'ceremonial|two-column': 'Ceremonial spaces its capitals for a full-width line — two narrow columns break the words up.',
  'ceremonial|ruled-clauses': 'Ceremonial is drawn for a signing page; rules between every clause fight its ornament.',
  'compact-executive|two-column': 'Compact Executive is already tightened to fit more on a page — two columns squeeze it past reading size.',
};
const structureBlockedReason = (designId, structureId) =>
  STRUCTURE_BLOCKED[String(designId) + '|' + String(structureId)] || null;

/* ---------- accent colour ---------- */

/* Keep the accent readable as a rule/band on white paper: a colour lighter
   than the threshold is darkened proportionally, hue untouched. Pure, so the
   node test suite can pin the behaviour without a canvas. */
function accentLegible(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return null;
  let [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;   // relative-ish luminance, fine at this precision
  if (lum > 0.62) {
    const k = 0.62 / lum;
    r = Math.round(r * k); g = Math.round(g * k); b = Math.round(b * k);
  }
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

/* The dominant saturated colour in an RGBA pixel array — white, black and
   greys ignored, hues bucketed so anti-aliasing noise cannot outvote the
   brand colour. Returns '#rrggbb' or null (a monochrome logo has no accent
   to offer, and that is an honest answer). Pure for the same reason.

   THE DEFECT THIS REPLACES. The winning bucket used to be averaged whole,
   and the average of a hue bucket is not that hue's ink — it is the ink
   diluted by its own anti-aliased edge. Every letterform is a core of solid
   colour surrounded by a fringe of pixels part-way to the paper behind it,
   and on a logo made of LETTERING rather than a solid block the fringe
   outnumbers the core. Measured on a real customer wordmark: ink #004c78,
   answer #2b6b8e — a navy returned as washed-out steel, on every contract
   that company sends. The old sample size made it worse (see
   extractAccentFromLogo): shrunk to 48x48, a wide wordmark is almost nothing
   BUT fringe.

   The fix is to stop treating the fringe as evidence. Fringe pixels are
   exactly the desaturated members of the bucket — blending toward white
   drains saturation — so the ink is whatever is saturated like the most
   saturated thing present. A solid-block logo is unaffected: its pixels are
   all equally saturated, so the subset is the whole and the answer does not
   move.

   The floor is there so one anomalous pixel cannot become the brand. If the
   saturation threshold admits fewer than the floor, the floor wins and the
   next-most-saturated pixels are taken instead — a compression artefact gets
   a vote, never a veto. */
const BR_INK_SAT = 0.8;        // keep pixels at least this share of the bucket's peak saturation
const BR_INK_FLOOR = 8;        // …but never average fewer than this many

function pickAccentFromPixels(rgba) {
  const buckets = new Map();  // hue bucket → [{r,g,b,sat}, …]
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2], a = rgba[i + 3];
    if (a < 128) continue;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const lum = (max + min) / 510;
    if (lum < 0.12 || lum > 0.92) continue;            // near-black / near-white
    const sat = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255));
    if (sat < 0.25) continue;                          // greys
    let h = 0;
    if (max === r) h = ((g - b) / (max - min)) % 6;
    else if (max === g) h = (b - r) / (max - min) + 2;
    else h = (r - g) / (max - min) + 4;
    const bucket = Math.round(((h * 60) + 360) % 360 / 20);
    const cur = buckets.get(bucket) || [];
    cur.push({ r, g, b, sat });
    buckets.set(bucket, cur);
  }
  let best = null;
  for (const v of buckets.values()) if (!best || v.length > best.length) best = v;
  if (!best || best.length < 8) return null;           // too few pixels to call it a brand colour

  /* The ink, not the ink's edge. */
  best.sort((p, q) => q.sat - p.sat);
  const floor = Math.min(best.length, BR_INK_FLOOR);
  const cut = best[0].sat * BR_INK_SAT;
  let keep = 0;
  while (keep < best.length && best[keep].sat >= cut) keep++;
  keep = Math.max(keep, floor);
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < keep; i++) { r += best[i].r; g += best[i].g; b += best[i].b; }
  const hex = '#' + [r, g, b].map(t => Math.round(t / keep).toString(16).padStart(2, '0')).join('');
  return accentLegible(hex);
}

/* Browser-side: logo data URL → accent hex (or null). Runs once at upload
   time — the result is STORED, never recomputed per render. */
function extractAccentFromLogo(dataUrl) {
  return new Promise(resolve => {
    if (typeof document === 'undefined' || !BR_LOGO_OK(dataUrl)) return resolve(null);
    const img = new Image();
    img.onload = () => {
      try {
        /* SAMPLE BIG ENOUGH TO HAVE AN INSIDE. At 48x48 a wide wordmark has
           almost no interior left — every stroke is a pixel or two across, so
           nearly every sample is part ink and part paper, and the colour read
           back is a blend of the brand and the background it happened to sit
           on. 200px on the long edge keeps the strokes several pixels wide,
           which is what gives pickAccentFromPixels a solid core to find.
           Aspect is preserved for the same reason: squashing a 2500x1169
           wordmark into a square thins the strokes it is trying to measure.
           Still one pass over ~40k pixels, once, at upload — never per render. */
        const LONG = 200;
        const scale = Math.min(1, LONG / Math.max(img.width || LONG, img.height || LONG));
        const w = Math.max(1, Math.round((img.width || LONG) * scale));
        const h = Math.max(1, Math.round((img.height || LONG) * scale));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        const cx = cv.getContext('2d');
        /* Smoothing off: the browser's default resampling invents intermediate
           colours between ink and paper, which is precisely the fringe this
           function is trying not to be fooled by. */
        cx.imageSmoothingEnabled = false;
        cx.drawImage(img, 0, 0, w, h);
        resolve(pickAccentFromPixels(cx.getImageData(0, 0, w, h).data));
      } catch (e) { globalThis.hatiQuiet?.('branding:onload', e); resolve(null); }   // tainted canvas / bad image — no accent, not an error
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

/* ---------- the branding record ---------- */

/* ---- THE HEADER AND THE PAGE NUMBERS (owner, 24 Nov 2026: contract look round 2) ----
   A look may carry `pageMarks`: a header line (its words, with the fields {company} {ref} {title}, and its place) and
   the page numbers (where in the footer, or off, and how they read). ONE CLEANER for both sides of the wire, so the
   server's validation and the browser's reading can never disagree: unknown keys are dropped, the words are capped, a
   place or a format this build does not know is an error the caller says (the server answers 400). Null = nothing set,
   which keeps every page exactly as it was before this feature (the number at the end of the footer line). */
const PAGE_MARK_PLACES = ['left', 'center', 'right'];
const PAGE_NUM_PLACES = ['left', 'center', 'right', 'off'];
const PAGE_NUM_FORMATS = ['page-of', 'of', 'slash'];
const PAGE_HEAD_MAX = 120;
const PAGE_FIELDS = ['company', 'ref', 'title'];
const SIG_LAYOUTS = ['columns', 'stacked'];
/* ---- ROUND 4 (owner, 24 Nov 2026): THE BRAND KIT ----
   FONTS, AN HONEST LIST: only faces HaTi draws itself. On screen and in print the two it serves from its own /fonts
   (Source Serif 4, Geist — never a remote host); the sealed PDF can only set the standard PDF faces (Times, Helvetica)
   and the Word file names a face Word falls back from when it is not installed. Each choice says all four. */
const BR_FONTS = {
  serif: { name: 'Source Serif 4', css: "'Source Serif 4','IBM Plex Serif',Georgia,serif", pdf: 'serif', word: 'Georgia' },
  sans: { name: 'Geist', css: "'Geist','IBM Plex Sans',Arial,sans-serif", pdf: 'sans', word: 'Arial' },
};
const BR_FONT_IDS = Object.keys(BR_FONTS);
/* COLOURS: up to four named; the first IS the paper's accent (the one colour a style already paints with) */
const BR_PALETTE_MAX = 4;
function brPaletteClean(v) {
  if (v == null) return { palette: null, error: null };
  if (!Array.isArray(v)) return { palette: null, error: 'The colours must be a list' };
  if (v.length > BR_PALETTE_MAX) return { palette: null, error: 'At most four colours' };
  const out = [];
  for (const x of v) {
    if (!x || typeof x !== 'object') return { palette: null, error: 'A colour must have a name and a hex value' };
    const hex = String(x.hex || '').trim();
    if (!/^#[0-9a-f]{6}$/i.test(hex)) return { palette: null, error: 'A colour must be a hex value, six digits after the #' };
    const str = (y, n) => String(y == null ? '' : y).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
    out.push({ name: str(x.name, 40), hex: hex.toLowerCase(), use: str(x.use, 60) });
  }
  return { palette: out.length ? out : null, error: null };
}
/* the logo a page wears: the black one on a black-and-white style where there is one, else the colour logo */
function brLogoFor(b) {
  if (!b) return null;
  const d = docDesignById(b.designId);
  if (d && d.usesAccent === false && BR_LOGO_OK(b.logoBlackUrl)) return b.logoBlackUrl;
  return b.logoUrl || null;
}
const SIG_LINES = ['name', 'title', 'date', 'place'];
function pageMarksClean(v) {
  if (v == null || v === '') return { marks: null, error: null };
  if (typeof v !== 'object' || Array.isArray(v)) return { marks: null, error: 'pageMarks must be an object' };
  const str = x => (x == null ? '' : String(x)).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  const headerText = str(v.headerText).slice(0, PAGE_HEAD_MAX);
  const headerPos = v.headerPos == null || v.headerPos === '' ? null : String(v.headerPos);
  if (headerPos && !PAGE_MARK_PLACES.includes(headerPos)) return { marks: null, error: 'Unknown place for the header' };
  const pageNumPos = v.pageNumPos == null || v.pageNumPos === '' ? null : String(v.pageNumPos);
  if (pageNumPos && !PAGE_NUM_PLACES.includes(pageNumPos)) return { marks: null, error: 'Unknown place for the page numbers' };
  const pageNumFmt = v.pageNumFmt == null || v.pageNumFmt === '' ? null : String(v.pageNumFmt);
  if (pageNumFmt && !PAGE_NUM_FORMATS.includes(pageNumFmt)) return { marks: null, error: 'Unknown page number format' };
  const marks = { headerText: headerText && headerPos ? headerText : '', headerPos: headerText && headerPos ? headerPos : null, pageNumPos, pageNumFmt };
  /* ROUND 3 (24 Nov 2026): the signature block's layout and its labelled lines, and the cover page — said only where
     set, so a look from before carries exactly the keys it had */
  if (v.sigLayout != null && v.sigLayout !== '') {
    if (!SIG_LAYOUTS.includes(String(v.sigLayout))) return { marks: null, error: 'Unknown layout for the signature block' };
    marks.sigLayout = String(v.sigLayout);
  }
  if (v.sigLines != null) {
    if (!Array.isArray(v.sigLines)) return { marks: null, error: 'sigLines must be a list' };
    const bad = v.sigLines.find(x => !SIG_LINES.includes(String(x)));
    if (bad != null) return { marks: null, error: 'Unknown line for the signature block' };
    marks.sigLines = SIG_LINES.filter(x => v.sigLines.map(String).includes(x));
  }
  if (v.coverOn != null) marks.coverOn = v.coverOn === true;
  /* round 5: the language of the words HaTi prints on the pages; none = the reader's */
  if (v.furnLang != null && v.furnLang !== '') {
    if (!BR_FURN_LANGS.includes(String(v.furnLang))) return { marks: null, error: 'Unknown language for the page words' };
    marks.furnLang = String(v.furnLang);
  }
  /* round 4: the title and body faces, from the honest list (BR_FONTS); none = the style's own */
  for (const k of ['fontTitle', 'fontBody']) {
    if (v[k] == null || v[k] === '') continue;
    if (!BR_FONT_IDS.includes(String(v[k]))) return { marks: null, error: 'Unknown font' };
    marks[k] = String(v[k]);
  }
  if (v.coverCounts != null) marks.coverCounts = v.coverCounts === true;
  const any = marks.headerPos || marks.pageNumPos || marks.pageNumFmt || marks.sigLayout || (marks.sigLines && marks.sigLines.length) || marks.coverOn || marks.fontTitle || marks.fontBody || marks.furnLang;
  return { marks: any ? marks : null, error: null };
}
/* A FIELD IS FILLED FROM THE CONTRACT, AND A FIELD WITH NO VALUE SAYS NOTHING — never "{ref}": the company's name, the
   contract's printed reference (contractRef: its number, else its id) and its title; the separators a gone field
   leaves behind are tidied away. */
function brFieldsFill(text, c, b) {
  const t = String(text || ''); if (!t) return '';
  const v = { company: String((b && b.companyName) || '').trim(), ref: c ? String(c.contractNo || c.id || '').trim() : '', title: c ? String(c.name || '').trim() : '' };
  return t.replace(/\{(company|ref|title)\}/g, (_, k) => v[k] || '')
    .replace(/(\s*[·|]\s*){2,}/g, ' · ').replace(/^\s*[·|]\s*|\s*[·|]\s*$/g, '').replace(/\s{2,}/g, ' ').trim();
}
/* "Page 2 of 6", "2 of 6", "2 / 6" — the words from the reader's language book */
function brPageNumberSay(fmt, n, m, lang) {
  const key = fmt === 'of' ? 'pg_num_of' : fmt === 'slash' ? 'pg_num_slash' : 'pg_page_of';
  const en = fmt === 'of' ? `${n} of ${m}` : fmt === 'slash' ? `${n} / ${m}` : `Page ${n} of ${m}`;
  return brFurnT(lang, key, { n, m }, en);
}
/* ---- ROUND 5 (owner, 24 Nov 2026): THE PAPER'S OWN LANGUAGE ----
   The words HaTi itself prints on the pages (page numbers, the signature block's labels, the cover's lines) in the
   look's chosen language; none chosen = as before (the reader's on screen, English where no reader is: the server).
   The wording is never translated. The books HaTi has: English and Swedish. */
const BR_FURN_LANGS = ['en', 'sv'];
let _brI18n;
function brI18nApi() {
  if (typeof window !== 'undefined') return typeof window.i18tIn === 'function' ? { i18tIn: window.i18tIn } : null;
  if (_brI18n !== undefined) return _brI18n;
  _brI18n = null;
  try { if (typeof module !== 'undefined' && typeof require === 'function') _brI18n = require('./i18n.js'); } catch (_) { globalThis.hatiQuiet?.('branding:brI18nApi', _); _brI18n = null; }
  return _brI18n;
}
function brFurnT(lang, key, vars, en) {
  let t = '';
  try {
    if (lang && BR_FURN_LANGS.includes(lang)) { const api = brI18nApi(); t = api && api.i18tIn ? api.i18tIn(lang, key, vars) : ''; }
    else if (typeof i18t === 'function') t = i18t(key, vars);
  } catch (_) { globalThis.hatiQuiet?.('branding:brFurnT', _); t = ''; }
  return t && t !== key ? t : en;
}

/* Coerce whatever arrives (org route, snapshot, static-mode settings) into
   one honest shape. Unknown designId → null designId: the renderers then
   fall back to the legacy letterhead rather than guessing a design. */
function normalizeDesignBranding(b) {
  if (!b || typeof b !== 'object') return null;
  const design = docDesignById(b.designId);
  /* NULL, not 'standard-flow', when the record names no structure or names one
     this build does not know. Two reasons, both load-bearing:
       · null emits no attribute and no transform, so a document with no
         structure renders byte-for-byte as it did before this feature — the
         same promise designId already makes;
       · brCompact() below carries only non-null snapshot fields over the org
         default. Defaulting here would make every pre-structure snapshot claim
         "standard flow" and silently override a company default of, say, Two
         Columns on every draft shared before today. */
  const structure = docStructureById(b.structureId);
  /* ---- THE CONTENTS PAGE: TRUE, FALSE, OR NOT SAID ----
     Three states, not two, and the third is the load-bearing one — same reason
     structureId is null rather than 'standard-flow' above. brCompact() carries
     every non-null snapshot field over the org default, so a flat boolean would
     make EVERY record saved before this feature assert `contents: false` and
     silently strip the contents page from a company whose default has one on.
     Null means "this record does not say", which is the truth about all of
     them, and the org default answers.

     AND THE OLD ID STILL MEANS WHAT IT MEANT. A record saved as Contents First
     names a structure this build no longer has; left alone it would resolve to
     no structure and no contents page, which is a document quietly losing a
     page it was published with. Read as the flag it always really was. */
  const legacyContents = String(b.structureId) === LEGACY_CONTENTS_STRUCTURE;
  return {
    designId: design ? design.id : null,
    structureId: structure ? structure.id : null,
    contents: (b.contents === true || legacyContents) ? true
      : b.contents === false ? false : null,
    logoUrl: BR_LOGO_OK(b.logoUrl) ? b.logoUrl : null,
    /* round 4: the black logo (a black-and-white style wears it) and the named colours */
    logoBlackUrl: BR_LOGO_OK(b.logoBlackUrl) ? b.logoBlackUrl : null,
    palette: brPaletteClean(b.palette).palette,
    companyName: String(b.companyName || '').slice(0, 200),
    registrationNumber: String(b.registrationNumber || '').slice(0, 100),
    address: String(b.address || '').slice(0, 500),
    footerText: String(b.footerText != null ? b.footerText : (b.defaultFooterText || '')).slice(0, 500),
    logoPosition: DESIGN_LOGO_POSITIONS.includes(b.logoPosition) ? b.logoPosition
      : (design ? design.defaultLogoPos : 'top-left'),
    accentColor: accentLegible(b.accentColor) || null,
    accentSource: b.accentSource === 'manual' ? 'manual' : 'logo',
    pageMarks: pageMarksClean(b.pageMarks).marks,
  };
}

/* Which look does THIS document wear?  Sealed documents froze their snapshot
   at execution (finalizeExecution stamps it); a snapshot that carries a
   designId was chosen deliberately and wins; anything else follows the
   company default live — so setting the default dresses every draft in the
   portfolio without touching what was already executed. Returns null when
   there is nothing to dress with (no design chosen anywhere), which is the
   signal to keep the legacy letterhead behaviour byte-for-byte. */
function resolveDocBranding(c) {
  const snap = c && c.branding ? normalizeDesignBranding(c.branding) : null;
  /* Sealed = frozen. The snapshot on the record is the whole answer — a
     sealed document must never pick up a later change of company default,
     and one sealed before any design existed stays exactly as it was. */
  if (c && (c.execution || c.status === 'Signed')) return snap && snap.designId ? snap : null;
  if (snap && snap.designId) {
    // deliberate per-document choice — but identity gaps fill from the org default
    const org = typeof window !== 'undefined' && window.ORG_BRANDING ? window.ORG_BRANDING : null;
    return org ? { ...org, ...brCompact(snap) } : snap;
  }
  const org = typeof window !== 'undefined' && window.ORG_BRANDING ? window.ORG_BRANDING : null;
  if (org && org.designId) return snap ? { ...org, ...brCompactIdentity(snap) } : org;
  return null;
}
// snapshot fields that are actually set (so org defaults can fill the rest)
function brCompact(b) {
  const o = {};
  for (const k of Object.keys(b)) if (b[k] !== null && b[k] !== '') o[k] = b[k];
  return o;
}
// identity only — an old snapshot's company details, never its (absent) design
function brCompactIdentity(b) {
  const o = {};
  for (const k of ['logoUrl', 'companyName', 'registrationNumber', 'address', 'footerText'])
    if (b[k]) o[k] = b[k];
  return o;
}

/* The snapshot to stamp onto a contract (share payloads, finalizeExecution).
   Undefined when no design is in play — callers pass it through `|| undefined`
   so pre-design payloads keep their exact current shape. */
function orgBrandingSnapshot() {
  const org = typeof window !== 'undefined' && window.ORG_BRANDING ? window.ORG_BRANDING : null;
  return org && org.designId ? { ...org } : null;
}

/* ---------- rendering ---------- */

const BR_SERIF = "Georgia,'Times New Roman',Times,serif";
const BR_SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif";
const BR_INK = '#212b30';
const BR_SOFT = '#6b7780';
const BR_RULE = '#37474f';
const brAccent = b => b.accentColor || BR_RULE;

/* E16 Deep Check (B1 sibling): the logo's address is cleaned for the attribute like any other words */
const _brAttr = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
function brLogoImg(b, maxH) {
  const src = brLogoFor(b);
  if (!src) return '';
  return `<img src="${_brAttr(src)}" alt="" style="max-height:${maxH}px;max-width:170px;display:inline-block;vertical-align:middle">`;
}
const brIdentityLine = b => [b.registrationNumber, b.address].filter(Boolean).map(BR_ESC).join(' · ');

/* Contract-at-a-glance facts for Compact Executive. Reads only what the
   contract already states; an empty portfolio of facts renders nothing —
   an empty box would be a claim that there was nothing worth knowing. */
function brGlanceFacts(c) {
  if (!c) return [];
  const facts = [];
  const money = typeof window !== 'undefined' && window.isMonetary && window.fmtMoney;
  if (c.counterparty) facts.push(['Counterparty', c.counterparty]);
  if (money && isMonetary(c) && c.value) facts.push(['Contract value', (typeof fmtMoneyOf==='function'?fmtMoneyOf(c):fmtMoney(c.value))]);
  const eff = c.effectiveDate || (c.fields && c.fields.effDate);
  if (eff) facts.push(['Effective date', String(eff)]);
  if (c.expiry) facts.push(['Expires', String(c.expiry)]);
  return facts.slice(0, 4);
}

/* The header chrome for a design. `opts.bleed` lets the Bold Corporate band
   run flush to the paper edge: each surface passes its own padding, because
   the screen paper (30/36) and the print sheet (32/24) are padded differently
   and a band that overshoots prints clipped. No bleed → a rounded band, still
   correct. */
function docDesignHeaderHtml(b, c, opts = {}) {
  const d = docDesignById(b.designId);
  if (!d) return '';
  const pos = b.logoPosition;
  const logoTop = pos !== 'footer' ? brLogoImg(b, d.id === 'classic-letterhead' ? 54 : 40) : '';
  const name = BR_ESC(b.companyName);
  const ident = brIdentityLine(b);

  if (d.id === 'classic-letterhead') {
    const align = pos === 'top-left' ? 'left' : pos === 'top-right' ? 'right' : 'center';
    return `<div data-doc-design="classic-letterhead" style="text-align:${align};padding-bottom:var(--s-3);margin-bottom:22px;border-bottom:4px double ${BR_RULE};font-family:${BR_SERIF};color:${BR_INK}">
      ${logoTop ? `<div style="margin-bottom:7px">${logoTop}</div>` : ''}
      ${name ? `<div style="font-size:var(--t-section);font-weight:var(--w-title);letter-spacing:.12em;text-transform:uppercase">${name}</div>` : ''}
      ${ident ? `<div style="font-size:var(--t-label);color:${BR_SOFT};letter-spacing:.05em;margin-top:2px">${ident}</div>` : ''}
    </div>`;
  }

  if (d.id === 'modern-minimal') {
    const row = pos === 'top-right'
      ? `<span style="flex:1;min-width:0"></span>${logoTop}`
      : pos === 'top-center'
        ? `<span style="flex:1"></span>${logoTop}<span style="flex:1"></span>`
        : `${logoTop}<span style="flex:1;min-width:0"></span>`;
    return `<div data-doc-design="modern-minimal" style="margin-bottom:26px;font-family:${BR_SANS};color:${BR_INK}">
      <div style="display:flex;align-items:flex-start;gap:14px">
        ${row}
        <div style="text-align:right;flex:none">
          ${name ? `<div style="font-size:var(--t-body);font-weight:var(--w-strong)">${name}</div>` : ''}
          ${ident ? `<div style="font-size:var(--t-label);color:${BR_SOFT};line-height:1.5">${ident}</div>` : ''}
        </div>
      </div>
      <div style="width:46px;height:3px;background:${brAccent(b)};border-radius:var(--radius);margin-top:14px"></div>
    </div>`;
  }

  if (d.id === 'formal-legal') {
    const left = pos === 'top-left' ? logoTop
      : `<span style="font-size:var(--t-label);letter-spacing:.22em;color:${BR_SOFT};text-transform:uppercase">${name || '&nbsp;'}</span>`;
    const right = pos === 'top-left'
      ? `<span style="font-size:var(--t-label);letter-spacing:.22em;color:${BR_SOFT};text-transform:uppercase">${name || '&nbsp;'}</span>`
      : (logoTop || `<span style="font-size:var(--t-label);letter-spacing:.22em;color:${BR_SOFT}">&nbsp;</span>`);
    const centered = pos === 'top-center' && logoTop ? `<div style="text-align:center;margin-bottom:var(--s-2)">${logoTop}</div>` : '';
    return `<div data-doc-design="formal-legal" style="margin-bottom:20px;font-family:${BR_SERIF};color:${BR_INK}">
      ${centered}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--s-3);padding-bottom:9px;border-bottom:1px solid ${BR_RULE}">
        ${pos === 'top-center' ? `<span style="font-size:var(--t-label);letter-spacing:.22em;color:${BR_SOFT};text-transform:uppercase">${name || '&nbsp;'}</span><span style="font-size:var(--t-label);letter-spacing:.22em;color:${BR_SOFT}">${ident || '&nbsp;'}</span>` : `${left}${right}`}
      </div>
      ${pos !== 'top-center' && ident ? `<div style="font-size:var(--t-label);color:${BR_SOFT};margin-top:var(--s-1);letter-spacing:.04em">${ident}</div>` : ''}
    </div>`;
  }

  if (d.id === 'bold-corporate') {
    const bleedX = Number(opts.bleedX) || 0, bleedY = Number(opts.bleedY) || 0;
    const margin = bleedX || bleedY ? `margin:-${bleedY}px -${bleedX}px 24px;` : 'margin:0 0 var(--s-6);border-radius:var(--radius);';
    const pad = bleedX || bleedY ? `padding:18px ${bleedX}px 16px;` : 'padding:18px 22px var(--s-4);';
    const chip = logoTop ? `<span style="display:inline-block;background:#fff;border-radius:var(--radius);padding:5px var(--s-2);line-height:0">${logoTop}</span>` : '';
    const justify = pos === 'top-right' ? 'row-reverse' : 'row';
    return `<div data-doc-design="bold-corporate" style="${margin}${pad}background:${brAccent(b)};color:#fff;font-family:${BR_SANS}">
      <div style="display:flex;flex-direction:${justify};align-items:center;gap:14px;${pos === 'top-center' ? 'justify-content:center;text-align:center;' : ''}">
        ${chip}
        <div style="min-width:0">
          ${name ? `<div style="font-size:var(--t-card);font-weight:var(--w-title);letter-spacing:.01em">${name}</div>` : ''}
          ${ident ? `<div style="font-size:var(--t-label);opacity:.85;margin-top:1px">${ident}</div>` : ''}
        </div>
      </div>
    </div>`;
  }

  if (d.id === 'compact-executive') {
    const facts = brGlanceFacts(c);
    const factsBox = facts.length ? `<div style="display:grid;grid-template-columns:repeat(${Math.min(facts.length, 4)},1fr);gap:var(--s-2);background:#eef1f0;border-radius:var(--radius);padding:10px 14px;margin-top:var(--s-3)">
      ${facts.map(([k, v]) => `<div style="min-width:0"><div style="font-size:var(--t-figure);letter-spacing:.08em;text-transform:uppercase;color:${BR_SOFT}">${BR_ESC(k)}</div><div style="font-size:var(--t-meta);font-weight:var(--w-title);color:${BR_INK};overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${BR_ESC(v)}</div></div>`).join('')}
    </div>` : '';
    const headLogo = pos !== 'footer' ? brLogoImg(b, 30) : '';
    return `<div data-doc-design="compact-executive" style="margin-bottom:20px;font-family:${BR_SANS};color:${BR_INK}">
      <div style="display:flex;align-items:center;gap:var(--s-3);${pos === 'top-right' ? 'flex-direction:row-reverse;' : ''}${pos === 'top-center' ? 'justify-content:center;' : ''}">
        ${headLogo}
        <div style="min-width:0;${pos === 'top-center' ? 'text-align:center;' : ''}">
          ${name ? `<div style="font-size:var(--t-meta);font-weight:var(--w-title)">${name}</div>` : ''}
          ${ident ? `<div style="font-size:var(--t-figure);color:${BR_SOFT}">${ident}</div>` : ''}
        </div>
      </div>
      ${factsBox}
    </div>`;
  }

  if (d.id === 'modern-editorial') {
    /* The vertical rule is the paper's (docDesignPaperStyle); the header is an
       asymmetric two-sider: identity one side, a quiet document tag the other. */
    const tag = `<span style="font-size:var(--t-figure);letter-spacing:.22em;color:${brAccent(b)};text-transform:uppercase;border:1px solid ${BR_SOFT}40;border-radius:var(--radius);padding:var(--s-1) 10px;white-space:nowrap;align-self:flex-start">Commercial Agreement</span>`;
    const identity = `<div style="min-width:0">
        ${name ? `<div style="font-size:var(--t-card);font-weight:var(--w-title);letter-spacing:.01em">${name}</div>` : ''}
        ${ident ? `<div style="font-size:var(--t-label);color:${BR_SOFT};margin-top:2px">${ident}</div>` : ''}
      </div>`;
    const centered = pos === 'top-center' && logoTop ? `<div style="text-align:center;margin-bottom:10px">${logoTop}</div>` : '';
    const row = pos === 'top-right'
      ? `${identity}<span style="flex:1"></span>${logoTop}${logoTop ? '' : tag}`
      : `${logoTop ? logoTop : ''}${identity}<span style="flex:1"></span>${tag}`;
    return `<div data-doc-design="modern-editorial" style="margin-bottom:22px;font-family:${BR_SANS};color:${BR_INK}">
      ${centered}
      <div style="display:flex;align-items:flex-start;gap:14px;padding-bottom:var(--s-4);border-bottom:1px solid #e2e8ea">${row}</div>
    </div>`;
  }

  if (d.id === 'ceremonial') {
    /* Centred ceremony. The crest position holds the logo when there is one
       and a monogram ring when there is not — an empty circle would read as a
       missing image, and a missing image on a treaty is a wound. */
    const initial = (b.companyName || '').trim().charAt(0).toUpperCase();
    const crest = logoTop
      ? `<div style="margin:2px 0 var(--s-3)">${logoTop}</div>`
      : initial ? `<div style="width:46px;height:46px;border:1.5px solid ${BR_INK};border-radius:50%;margin:2px auto var(--s-3);display:flex;align-items:center;justify-content:center;font-size:var(--t-section);font-weight:var(--w-title)">${BR_ESC(initial)}</div>` : '';
    const between = c && c.counterparty && b.companyName
      ? `<div style="font-size:var(--t-label);letter-spacing:.06em;color:${BR_SOFT};margin-top:var(--s-4);line-height:2">entered into between<br>
          <b style="color:${BR_INK};letter-spacing:.1em;text-transform:uppercase">${name}</b><br>and<br>
          <b style="color:${BR_INK};letter-spacing:.1em;text-transform:uppercase">${BR_ESC(c.counterparty)}</b></div>` : '';
    return `<div data-doc-design="ceremonial" style="text-align:center;margin-bottom:22px;font-family:${BR_SERIF};color:${BR_INK}">
      ${crest}
      ${name ? `<div style="font-size:var(--t-card);font-weight:var(--w-title);letter-spacing:.26em;text-transform:uppercase">${name}</div>` : ''}
      ${ident ? `<div style="font-size:var(--t-label);letter-spacing:.14em;color:${BR_SOFT};margin-top:5px;text-transform:uppercase">${ident}</div>` : ''}
      <div style="display:flex;align-items:center;gap:var(--s-3);justify-content:center;margin-top:14px">
        <span style="height:1px;width:150px;background:${BR_INK}"></span>
        <span style="width:7px;height:7px;border:1px solid ${BR_INK};transform:rotate(45deg)"></span>
        <span style="height:1px;width:150px;background:${BR_INK}"></span>
      </div>
      ${between}
    </div>`;
  }

  if (d.id === 'facing-parties') {
    /* Both parties face-to-face — the one header where the counterparty is an
       equal on page one. Facts on the meta line follow the compact-executive
       rule: only what the contract actually states, nothing invented. */
    const facts = [];
    if (c) {
      const eff = c.effectiveDate || (c.fields && c.fields.effDate);
      if (eff) facts.push(['Effective', String(eff)]);
      if (c.id) facts.push(['Ref', String((typeof window !== 'undefined' && window.contractRef) ? window.contractRef(c) : (c.contractNo || c.id))]);
      if (c.expiry) facts.push(['Expires', String(c.expiry)]);
    }
    const metaLine = facts.length ? `<div style="display:flex;gap:22px;margin-top:var(--s-3);padding-top:10px;border-top:1px dashed #cfd8dc;font-size:var(--t-label);color:${BR_SOFT}">
        ${facts.map(([k, v]) => `<span>${BR_ESC(k)} <b style="color:${brAccent(b)}">${BR_ESC(v)}</b></span>`).join('')}
      </div>` : '';
    const cp = c && c.counterparty ? BR_ESC(c.counterparty) : '';
    const above = logoTop ? `<div style="margin-bottom:10px;${pos === 'top-right' ? 'text-align:right' : pos === 'top-center' ? 'text-align:center' : ''}">${logoTop}</div>` : '';
    return `<div data-doc-design="facing-parties" style="margin-bottom:22px;font-family:${BR_SANS};color:${BR_INK}">
      ${above}
      <div style="background:#f1f4f5;border:1px solid #e2e8ea;border-left:4px solid ${brAccent(b)};border-radius:var(--radius);padding:15px 19px">
        <div style="font-size:var(--t-figure);letter-spacing:.2em;color:${BR_SOFT};text-transform:uppercase;margin-bottom:10px">Agreement between</div>
        <div style="display:flex;gap:18px;align-items:center">
          <div style="flex:1;min-width:0">
            ${name ? `<div style="font-size:var(--t-card);font-weight:var(--w-title)">${name}</div>` : ''}
            ${ident ? `<div style="font-size:var(--t-label);color:${BR_SOFT};margin-top:3px;line-height:1.5">${ident}</div>` : ''}
          </div>
          ${cp ? `<div style="flex:none;width:30px;height:30px;border-radius:50%;background:${brAccent(b)};color:#fff;display:flex;align-items:center;justify-content:center;font-size:var(--t-figure);letter-spacing:.05em;font-weight:var(--w-title)">AND</div>
          <div style="flex:1;min-width:0;text-align:right">
            <div style="font-size:var(--t-card);font-weight:var(--w-title)">${cp}</div>
            <div style="font-size:var(--t-label);color:${BR_SOFT};margin-top:3px">as per the signature page</div>
          </div>` : ''}
        </div>
        ${metaLine}
      </div>
    </div>`;
  }
  return '';
}

function docDesignFooterHtml(b, c) {
  const d = docDesignById(b.designId);
  if (!d) return '';
  const foot = BR_ESC(brFieldsFill(b.footerText, c, b));
  const logoFoot = b.logoPosition === 'footer' ? brLogoImg(b, 24) : '';
  if (!foot && !logoFoot && !b.companyName) return '';
  const line = [b.companyName ? BR_ESC(b.companyName) : '', foot].filter(Boolean).join(' · ');

  if (d.id === 'classic-letterhead')
    return `<div style="margin-top:26px;padding-top:10px;border-top:1px solid ${BR_RULE};text-align:center;font-family:${BR_SERIF};font-size:var(--t-label);color:${BR_SOFT}">${logoFoot ? logoFoot + '<br>' : ''}${line}</div>`;
  if (d.id === 'formal-legal')
    return `<div style="margin-top:26px;padding-top:9px;border-top:1px solid ${BR_RULE};text-align:center;font-family:${BR_SERIF};font-size:var(--t-micro);letter-spacing:.09em;text-transform:uppercase;color:${BR_SOFT}">${logoFoot ? logoFoot + '<br>' : ''}${line}</div>`;
  if (d.id === 'bold-corporate')
    return `<div style="margin-top:26px;padding-top:10px;border-top:3px solid ${brAccent(b)};display:flex;align-items:center;gap:10px;font-family:${BR_SANS};font-size:var(--t-label);color:${BR_SOFT}">${logoFoot}<span style="flex:1">${line}</span></div>`;
  if (d.id === 'ceremonial')
    return `<div style="margin-top:30px;text-align:center;font-family:${BR_SERIF};font-size:var(--t-figure);letter-spacing:.14em;text-transform:uppercase;color:${BR_SOFT}"><span style="display:block;width:150px;height:1px;background:${BR_INK};margin:0 auto 10px"></span>${logoFoot ? logoFoot + '<br>' : ''}${line}</div>`;
  if (d.id === 'facing-parties')
    return `<div style="margin-top:26px;padding-top:9px;border-top:2px solid ${brAccent(b)};display:flex;align-items:center;gap:10px;font-family:${BR_SANS};font-size:var(--t-figure);color:${BR_SOFT}">${logoFoot}<span style="flex:1">${line}</span></div>`;
  // modern-minimal + compact-executive + modern-editorial: quiet left-aligned rule
  return `<div style="margin-top:26px;padding-top:9px;border-top:1px solid #d5dbd9;display:flex;align-items:center;gap:10px;font-family:${BR_SANS};font-size:var(--t-figure);color:${BR_SOFT}">${logoFoot}<span style="flex:1">${line}</span></div>`;
}

/* Extra inline CSS the paper div itself needs. Formal Legal asks for the
   ruled page border; every design pins its accent onto a custom property so
   the body-typography rules (index.html, [data-doc-body=…]) can colour
   headings without a per-org stylesheet. Appended to the surface's existing
   style attribute, so it must end with a semicolon. */
function docDesignPaperStyle(b) {
  if (!b || !b.designId) return '';
  const accent = `--doc-design-accent:${brAccent(b)};`;
  if (b.designId === 'formal-legal')
    return `${accent}border:1px solid ${BR_RULE};box-shadow:inset 0 0 0 3px var(--color-doc-surface),inset 0 0 0 4px ${BR_RULE};`;
  // Modern Editorial's device is the paper's own left edge, in the accent.
  if (b.designId === 'modern-editorial')
    return `${accent}border-left:4px solid ${brAccent(b)};`;
  return accent;
}

/* The attributes the paper div carries, for BOTH choices:

     data-doc-body="<designId>"        typeface, heading treatment, justification
     data-doc-structure="<structureId>" the page architecture

   The stylesheet in index.html restyles .doc-surface underneath each. An
   attribute rather than inline styles because the body's own classes
   (.doc-surface, .hati-doc) must be out-specified in print, where --font-doc
   is enforced with !important.

   Both attributes ride on one function on purpose: every surface that draws a
   contract already calls this once for the paper div, so a structure reaches
   the screen, the portal, the print sheet, the PDF and the sealed copy without
   five separate edits and the drift that invites. No structure, no attribute,
   no CSS — the document renders exactly as it did before the feature. */
/* THE DESIGN HALF ON ITS OWN, because one surface wants it WITHOUT the other.
   A design says what the document WEARS — typeface, heading treatment,
   justification — and a structure says how the page is BUILT. The negotiate
   page takes the first and must never take the second: `two-column` would put
   the agreement in two columns beside a change column that pairs with clauses
   by position, `margin-numbers` runs a CSS counter that would fight the
   negotiation's own numbering, and `contents-first` PREPENDS a contents page,
   which on that page would be prepended to the baseline every change is filed
   against. See redlineDocHtml, which is its one caller and says so again. */
function docDesignBodyAttr(b) {
  if (!(b && b.designId)) return '';
  /* round 4: a chosen face rides as an attribute the paper's type rules read (index.html, --doc-font-body/-title) */
  const pm = b.pageMarks || {};
  const f = k => (pm[k] && BR_FONTS[pm[k]] ? ` data-doc-${k === 'fontBody' ? 'font-body' : 'font-title'}="${pm[k]}"` : '');
  return ` data-doc-body="${b.designId}"${f('fontBody')}${f('fontTitle')}`;
}
function docDesignPaperAttr(b) {
  if (!b) return '';
  const design = docDesignBodyAttr(b);
  const structure = b.structureId && b.structureId !== DEFAULT_STRUCTURE && docStructureById(b.structureId)
    ? ` data-doc-structure="${b.structureId}"` : '';
  return design + structure;
}

/* The one structure that emits markup rather than restyling. Everything else
   in the catalogue is CSS, so this function returns the body untouched for
   them — and untouched means the SAME STRING, not an equivalent one, so a
   sealed document's bytes cannot drift.

   Contents First PREPENDS a contents page. It never reorders, rewords or
   renumbers the body, which is what keeps `data-clause-id` — and every
   negotiation change filed against it — pointing where it always did.

   The headings are read with a boundary regex rather than a DOM parse because
   this module is dual-host: the server renders the executed copy in Node,
   where there is no document. The input is always our own sanitised fragment
   (js/richdoc.js allowlist) or templateFormDocHtml output, so the markup is
   well-formed and the tags are known. */
const BR_HEADING_RE = /<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
/* Tags out, entities LEFT ALONE. The heading's inner HTML arrives already
   escaped — it came through the sanitiser or through templateFormDocHtml,
   both of which escape text before they emit it. Running BR_ESC over it again
   would double-encode, so "Fees &amp; Charges" would reach the contents page
   as "Fees &amp;amp; Charges" and a customer would read the ampersand's source
   code. Stripping the markup leaves escaped text, which is exactly what is
   safe to interpolate. */
const brStripTags = s => String(s).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

function docStructureBodyHtml(b, bodyHtml) {
  const html = bodyHtml == null ? '' : String(bodyHtml);
  /* The flag, or the id it replaced. Both are tested here rather than relying
     on normalizeDesignBranding having run, because this function is called
     from five surfaces and the server, and a sealed document rendered from a
     raw snapshot must not lose the page it was executed with. */
  if (!b || !(b.contents === true || b.structureId === LEGACY_CONTENTS_STRUCTURE)) return html;

  const heads = [];
  let m;
  BR_HEADING_RE.lastIndex = 0;
  while ((m = BR_HEADING_RE.exec(html)) !== null) {
    const label = brStripTags(m[2]);
    if (label) heads.push({ rank: Number(m[1]), label });
  }
  /* The document's own title is the first heading and is not a destination.
     Drop it only when it really is a lone top-rank heading at the front. */
  if (heads.length && heads[0].rank === 1) heads.shift();
  /* A contents page for two clauses is furniture, not navigation. Below the
     threshold the structure quietly does nothing rather than adding a page
     that helps no one. */
  if (heads.length < 3) return html;

  const rows = heads.map(h => `<li style="display:flex;align-items:baseline;gap:.5em;margin:0 0 .45em;${
    h.rank > 2 ? 'padding-left:1.4em;' : ''}">
      <span style="min-width:0">${h.label}</span>
      <span style="flex:1;border-bottom:1px dotted var(--color-doc-rule,#c9ccd1);height:.6em"></span>
    </li>`).join('');

  return `<nav data-doc-contents="1" style="page-break-after:always;break-after:page;margin:0 0 1.6em">
    <div style="font-size:.82em;font-weight:var(--w-title);letter-spacing:.13em;text-transform:uppercase;
      color:var(--doc-design-accent,var(--color-doc-muted,#43524F));padding-bottom:.35em;
      margin-bottom:.7em;border-bottom:1px solid var(--color-doc-rule,#c9ccd1)">${BR_T('br_contents', 'Contents')}</div>
    <ol style="list-style:none;margin:0;padding:0">${rows}</ol>
  </nav>${html}`;
}

/* The branded cover page for a raw upload whose layout is baked in (print
   only — DESIGN §5's "stapled in front"). The design header runs above it,
   so this block is the title block plus the honesty note. */
function docDesignCoverPageHtml(b, c) {
  const d = docDesignById(b && b.designId);
  if (!d || !c) return '';
  const serif = d.id === 'classic-letterhead' || d.id === 'formal-legal';
  const font = serif ? BR_SERIF : BR_SANS;
  const u = c.upload || {};
  const between = [b.companyName, c.counterparty].filter(Boolean).map(BR_ESC).join(' &amp; ');
  return `<div data-doc-design-cover="1" style="page-break-after:always;font-family:${font};color:${BR_INK};padding-top:60px;text-align:center">
    <div style="font-size:var(--t-micro);letter-spacing:.09em;text-transform:uppercase;color:${BR_SOFT};margin-bottom:18px">${BR_T('br_contract_record', 'Contract record')}</div>
    <div style="font-size:24px;font-weight:var(--w-title);line-height:1.3;max-width:540px;margin:0 auto">${BR_ESC(c.name || 'Contract')}</div>
    ${between ? `<div style="font-size:var(--t-meta);color:${BR_SOFT};margin-top:10px">between ${between}</div>` : ''}
    <div style="width:52px;height:3px;background:${brAccent(b)};margin:26px auto"></div>
    <table style="margin:0 auto;border-collapse:collapse;font-size:var(--t-label);text-align:left">
      ${c.id ? `<tr><td style="padding:3px 14px 3px 0;color:${BR_SOFT}">${BR_T('br_reference', 'Reference')}</td><td style="font-weight:var(--w-strong)">${BR_ESC((typeof window !== 'undefined' && window.contractRef) ? window.contractRef(c) : (c.contractNo || c.id))}</td></tr>` : ''}
      ${u.fileName ? `<tr><td style="padding:3px 14px 3px 0;color:${BR_SOFT}">${BR_T('br_original_file', 'Original file')}</td><td style="font-weight:var(--w-strong)">${BR_ESC(u.fileName)}</td></tr>` : ''}
      ${c.status ? `<tr><td style="padding:3px 14px 3px 0;color:${BR_SOFT}">Status</td><td style="font-weight:var(--w-strong)">${BR_ESC(c.status)}</td></tr>` : ''}
    </table>
    <p style="font-size:var(--t-label);color:${BR_SOFT};margin-top:34px;max-width:440px;margin-left:auto;margin-right:auto;line-height:1.6">This cover page was added by ${BR_ESC(b.companyName || 'the contract owner')}. The document that follows is reproduced from the file as it was received — its own layout and formatting are unchanged.</p>
  </div>`;
}

if (typeof module !== 'undefined' && module.exports)
  module.exports = { DOC_DESIGNS, DESIGN_LOGO_POSITIONS, docDesignById, normalizeDesignBranding,
    accentLegible, pickAccentFromPixels, docDesignHeaderHtml, docDesignFooterHtml,
    docDesignPaperStyle, docDesignPaperAttr, docDesignBodyAttr, docDesignCoverPageHtml,
    DOC_STRUCTURES, DEFAULT_STRUCTURE, docStructureById, structureBlockedReason, docStructureBodyHtml,
    PAGE_MARK_PLACES, PAGE_NUM_PLACES, PAGE_NUM_FORMATS, PAGE_HEAD_MAX, PAGE_FIELDS, pageMarksClean, brFieldsFill, brPageNumberSay, SIG_LAYOUTS, SIG_LINES, BR_FONTS, BR_FONT_IDS, BR_PALETTE_MAX, brPaletteClean, brLogoFor, BR_FURN_LANGS, brFurnT };
if (typeof window !== 'undefined')
  Object.assign(window, { DOC_DESIGNS, DESIGN_LOGO_POSITIONS, docDesignById, normalizeDesignBranding,
    accentLegible, pickAccentFromPixels, extractAccentFromLogo, resolveDocBranding, orgBrandingSnapshot,
    docDesignHeaderHtml, docDesignFooterHtml, docDesignPaperStyle, docDesignPaperAttr, docDesignBodyAttr, docDesignCoverPageHtml,
    DOC_STRUCTURES, DEFAULT_STRUCTURE, docStructureById, structureBlockedReason, docStructureBodyHtml,
    PAGE_MARK_PLACES, PAGE_NUM_PLACES, PAGE_NUM_FORMATS, PAGE_HEAD_MAX, PAGE_FIELDS, pageMarksClean, brFieldsFill, brPageNumberSay, SIG_LAYOUTS, SIG_LINES, BR_FONTS, BR_FONT_IDS, BR_PALETTE_MAX, brPaletteClean, brLogoFor, BR_FURN_LANGS, brFurnT });
