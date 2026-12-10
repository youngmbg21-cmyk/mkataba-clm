// HaTi — extracted module (E0). Globals are window-attached on
// purpose: the app is written against a single global scope (inline
// onclick handlers, cross-module calls); modules give file isolation
// for editing, not scope isolation.
/* ============================================================
   SHARED: HTML escaping.
   Every user-controlled string interpolated into a template literal has to go
   through this. A contract name is user-controlled twice over — a colleague
   types it, and on a migrated contract it is derived from the uploaded file's
   name, so a maliciously named file in a shared drive is enough. Quotes are
   escaped as well as angle brackets because these values also land inside
   attribute values (title=, data-*).
   ============================================================ */
const ESC_MAP = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, ch=>ESC_MAP[ch]); }

/* ============================================================ ICONS */
const ICONS = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  // the file above with a plus in it — a document being written, not filed
  filenew:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6M9 15h6"/>',
  folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  folderOpen:'<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  check2:'<path d="M20 6 9 17l-5-5"/>',
  seal:'<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M12 2 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6z"/>',
  ban:'<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  chevR:'<path d="m9 18 6-6-6-6"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  columns:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18"/>',
  calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  /* THE CHAT DOOR CAME INTO THIS FAMILY ON 20 SEP 2026, when Young moved it
     out of the shell bar and into the contract's own acts row beside the two
     checks. It had been drawing the 16x16 sprite `#i-chat`; in here it has to
     be a 24-box path like its neighbours, because `icon()` states that viewBox
     and a missing key renders an EMPTY SVG — a box with nothing in it, which
     is the sprite fault in this map's own costume. */
  chat:'<path d="M4 5h16v11h-9l-4.5 4v-4H4z"/>',
  msg:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  send:'<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  shield:'<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1 1 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  finger:'<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
  key:'<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
  building:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  truck:'<path d="M14 18V6a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1"/><path d="M14 9h4l4 4v4a1 1 0 0 1-1 1h-1"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  scroll:'<path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
  /* a saved signature's tab (round 0 of the Legora way, 31 Oct 2026: no typed mark leads a button) */
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  sparkle:'<path d="M9.94 14.06 8 20l-1.94-5.94L0 12l6.06-2.06L8 4l1.94 5.94L16 12z"/><path d="M18 4v4M22 6h-4M18 16v4M22 18h-4"/>',
  arrowLeft:'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  arrowRight:'<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  coins:'<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4M16.71 13.88l.7.71-2.82 2.82"/>',
  hash:'<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  alert:'<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="8" r="0.6" fill="currentColor"/>',
  /* ---- ONE MARK, ONE MEANING (Young ruled it 19 Sep 2026) ----------------
     "Focus mode button and Copilot risk scan symbols look almost exactly the
     same. Change the Copilot risk scan into a different symbol across the
     platform." They looked the same because they WERE the same: this one glyph
     was doing both jobs, drawn from one place.
     `scan` — the viewfinder — KEEPS FOCUS MODE, where four corners round a
     subject is the natural sign for "give me just this".
     `readpaper` is the reading family's own mark: a page with a magnifier over
     it, which is what every one of those presses actually does. It is not only
     the risk scan button — the findings badge on a Contracts row, the playbook
     Run button, the machine-read line on a scanned upload and Copilot's own
     working pulse all move with it, because a badge that no longer matches the
     button that produced it is the fault this change exists to remove. */
  scan:'<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/>',
  readpaper:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5"/><path d="M14 3v5h5"/><circle cx="16.5" cy="15.5" r="3.5"/><path d="m21.5 20.5-2.5-2.5"/>',
  chevD:'<path d="m6 9 6 6 6-6"/>',
  /* THE OTHER THREE MARKS A BUTTON USED TO TYPE (the Compact ladder, 26 Sep
     2026): an up chevron beside the down one, and the three dots of a menu
     that holds the rest. A typed "⋯" or "↑" prints at the reader's text size
     in the text face; these are drawn, so they sit at the rung's icon size in
     the same hairline as every other symbol on the button. */
  chevU:'<path d="m18 15-6-6-6 6"/>',
  chevL:'<path d="m15 18-6-6 6-6"/>',
  more:'<circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  refresh:'<path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/><path d="M21 3v5h-5"/>',
  target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  trend:'<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>',
  network:'<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5V12m0 0-5.2 5m5.2-5 5.2 5"/>',
  /* the ⌘ mark of Explorer's "Try on the map" rows (P-40, as drawn, 21 Nov 2026): a suggestion that redraws the map */
  cmd:'<path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"/>',
  share:'<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  filter:'<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
  sort:'<path d="M7 4v16M3 8l4-4 4 4M17 20V4M21 16l-4 4-4-4"/>',
  cog:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  printer:'<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  expand:'<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  close:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  userplus:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  /* one person — "for Jonas", a stand-in's answer (round 15) */
  user:'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  history:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  leaf:'<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6"/>',
  /* a code name's tag (round 13: a deal kept to its list, on the wall) */
  tag:'<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  /* the archive shelf (round 13: the Contracts place's own Archive button) */
  archive:'<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  /* a request's attachments, as the Requests list counts them (round 20) */
  clip:'<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
  /* a lane that sends a request on (round 20: "⇉ NDA lane") — two arrows side by side */
  lane:'<path d="M3 8h13M13 5l3 3-3 3M3 16h13M13 13l3 3-3 3"/>',
  box:'<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  factory:'<path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M17 18h1M12 18h1M7 18h1"/>',
  wrench:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.9 6.91a2.12 2.12 0 0 1-3-3l6.91-6.9a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/>',
  store:'<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M2 7h20v3a2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0 2 2 0 0 1-4 0Z"/>',
  megaphone:'<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  cart:'<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  briefcase:'<rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  trash:'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
  minus:'<path d="M5 12h14"/>',
  /* THE SAP WAY ROW MARK (owner's pick, 9 Nov 2026): white glyphs drawn to sit inside a filled circle — no ring of their own */
  mkTick:'<path d="m6.5 12.5 3.5 3.5 7.5-8"/>',
  mkBang:'<path d="M12 6.5v7"/><path d="M12 17.5h.01"/>',
  mkInfo:'<path d="M12 10.5v7"/><path d="M12 6.5h.01"/>',
  mkCross:'<path d="m7.5 7.5 9 9M16.5 7.5l-9 9"/>',
  mkDash:'<path d="M7 12h10"/>',
  mkSpark:'<path d="M12 1.5C12.75 7.8 16.2 11.25 22.5 12C16.2 12.75 12.75 16.2 12 22.5C11.25 16.2 7.8 12.75 1.5 12C7.8 11.25 11.25 7.8 12 1.5Z"/>',
  mkStar:'<path d="M12 4.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z"/>',
  pencil:'<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
};
const icon = (n,cls='w-4 h-4',sw=1.6)=>`<svg xmlns="http://www.w3.org/2000/svg" class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]||''}</svg>`;
/* A LABEL THAT OPENS WITH A TYPED "+" (the Compact ladder, 26 Sep 2026 —
   rule 5 of the button review: drawn icons only, no typed plus signs). The
   dictionary keeps its words; the button draws the plus at the rung's icon
   size, in the same hairline as every other mark on it. Takes and returns
   HTML, so it is handed text that is already escaped. */
const plusLed = html => { const s = String(html == null ? '' : html);
  return /^\+\s*/.test(s) ? icon('plus','w-3.5 h-3.5') + s.replace(/^\+\s*/, '') : s; };
document.querySelectorAll('[data-ic]').forEach(el=>el.outerHTML=icon(el.getAttribute('data-ic'), el.getAttribute('data-ic-cls')||'w-4 h-4'));
document.querySelectorAll('[data-ic-big]').forEach(el=>el.innerHTML=icon(el.getAttribute('data-ic-big'),'w-[18px] h-[18px]'));

/* ---- JAMBO'S FACE (owner, 11 Oct 2026: Copilot is called Jambo; "only keep
   him in the Copilot chats for now") ----
   The honeyguide in glasses in simple 3D, smooth shading, his round shape
   (owner, 20 Oct 2026: the feathered bird of 14 Oct blurred at the small
   sizes the panels draw him, so the simple 3D of 11 Oct is back) — and kept
   here as two small pictures
   so every chat — the Jambo window, Home's panel, the phone — shows the same
   face with nothing to fetch. 'hello' beside his answers and his greeting,
   'think' while he works. Decorative: the words beside it carry the meaning,
   so alt is empty. On a computer every face is the ✦ mark (below). */
const JAMBO_FACE = {
  hello: 'data:image/png;base64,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',
  think: 'data:image/png;base64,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',
};
/* ---- ON A COMPUTER JAMBO IS A MARK, NOT A BIRD (Chambers; the owner picked
   it by name, 20 Oct 2026, and said the mascot was negotiable) ----
   One switch for every face the desktop draws: the same signature, the same
   class names and box size, so every layout cell keeps its place, but the
   picture is the four-pointed ✦ in the accent ink. The phone keeps the bird
   (mPhone, js/mobile.js). JAMBO_MARK_PATH is the one drawing; the bar's door
   and Jambo's window head draw it too. */
const JAMBO_MARK_PATH = 'M8 1C8.5 5.2 10.8 7.5 15 8C10.8 8.5 8.5 10.8 8 15C7.5 10.8 5.2 8.5 1 8C5.2 7.5 7.5 5.2 8 1Z';
const jamboBirdHere = () => { try { return typeof window !== 'undefined' && typeof window.mPhone === 'function' && !!window.mPhone(); } catch (_){ globalThis.hatiQuiet?.('components:jamboBirdHere', _); return false; } };
const jamboMarkSvg = (size = 16, cls = '') =>
  `<svg class="jambo-mark${cls ? ' ' + cls : ''}" width="${size}" height="${size}" style="width:${size}px;height:${size}px" viewBox="-4 -4 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="${JAMBO_MARK_PATH}"/></svg>`;
const jamboFaceHtml = (mood = 'hello', size = 28, cls = '') => jamboBirdHere()
  ? `<img class="jambo-face${cls ? ' ' + cls : ''}" src="${JAMBO_FACE[mood] || JAMBO_FACE.hello}" width="${size}" height="${size}" style="width:${size}px;height:${size}px" alt="" draggable="false">`
  : jamboMarkSvg(size, 'jambo-face' + (cls ? ' ' + cls : ''));
/* a still <img data-jambo-face="hello"> in the page's own markup takes its picture */
function jamboFacePaint(root){
  try{ (root || document).querySelectorAll('img[data-jambo-face]').forEach(img => {
    const want = JAMBO_FACE[img.getAttribute('data-jambo-face')] || JAMBO_FACE.hello;
    if (img.getAttribute('src') !== want) img.setAttribute('src', want); }); }catch(_){ globalThis.hatiQuiet?.('components:jamboFacePaint', _);}
}
/* ---- WHEN SOMETHING IS LOADING, SOMETHING MOVES (owner, 11 Oct 2026: "when
   something is loading, there should be some type of movement on screen so
   you know it is loading, as a rule") ----
   ONE marker for every wait: the house's turning ring (.ob-spin, index.html)
   in front of the word that says what is happening. currentColor, so it takes
   the ink of whatever it sits in; it stands still for a reader who asked for
   less motion, and the word still says it. Use it wherever a word like
   "Reading…", "Sending…" or "Checking…" is shown while HaTi waits. */
const _busyEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const busyHtml = text => `<span class="ob-spin" aria-hidden="true"></span>${_busyEsc(text)}`;
/* a button or line that is now waiting: its ring and its word */
const busySet = (el, text) => { if (el) el.innerHTML = busyHtml(text); };
/* ---- AN ANSWER READS FROM ITS FIRST LINE (owner, 20 Oct 2026: "when the
   output or answer is given by jambo, the page pushes me to the bottom of the
   output and i have to scroll up to begin reading. I should start from the
   top where the answer starts then scroll down") ----
   ONE landing for every Jambo conversation: the scroller `sc` is moved so
   the newest turn `last` starts at its top (JAMBO_LAND_GAP above it); an
   answer shorter than the room simply ends at the bottom, as before. With
   `follow` (words still arriving) it only ever moves DOWN, and never past the
   answer's first line, so the reader is not pulled back once they scroll on. */
const JAMBO_LAND_GAP = 8;
function jamboFeedLand(sc, last, o = {}){
  if (!sc) return;
  if (!last){ sc.scrollTop = sc.scrollHeight; return; }
  const top = Math.max(0, Math.round(last.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - JAMBO_LAND_GAP));
  const want = Math.min(top, Math.max(0, sc.scrollHeight - sc.clientHeight));
  if (o.follow && sc.scrollTop >= want) return;
  sc.scrollTop = want;
}
/* the newest of a feed's turns, by the selector its builder draws */
function jamboFeedLast(feed, sel){
  if (!feed) return null;
  const all = feed.querySelectorAll(sel || '.ai-msg');
  return all.length ? all[all.length - 1] : null;
}
Object.assign(window,{ICONS,icon,plusLed,JAMBO_FACE,JAMBO_MARK_PATH,jamboMarkSvg,jamboFaceHtml,jamboFacePaint,busyHtml,busySet,JAMBO_LAND_GAP,jamboFeedLand,jamboFeedLast});
/* ---- LAND ON IT (owner, 18 Oct 2026: "a well crafted rule where you are
   directed towards what you are looking for exactly so you are not searching
   across the page") ----
   THE ONE LANDER every door calls once it has opened the page: it waits,
   bounded, for the thing the press named (a card, a row, a box, a button —
   never just a page), brings it into view, marks it .is-landed (which draws
   nothing since the owner's 21 Oct 2026 ruling: no light on arrival) and
   readies its main button for Enter. It PRESSES NOTHING. The
   ring stays until the reader's next press or key, and follows the thing
   through a repaint (the page drew it again under the same name), so a board
   that refills a moment later does not put it out. A thing that never shows
   is said where the reader looks (opts.missing), never a silent arrival.
   Story: MAP-HISTORY "LAND ON IT". */
const LAND_TRIES = 40, LAND_WAIT = 100, LAND_PULSE_MS = 2000, LAND_KEEP_MS = 1500;
/* the main button: the area's filled one, else its first live one */
const LAND_MAIN = '.ui-btn-primary:not([disabled]), .hb-btn.is-primary:not([disabled]), .is-primary:not([disabled])';
const LAND_ANY = 'button:not([disabled]), [href], input:not([type="hidden"]):not([disabled])';
let _land = null;   // { el, sel, at, obs }
function landOff(){
  if (!_land) return;
  try { if (_land.obs) _land.obs.disconnect(); } catch (_){ globalThis.hatiQuiet?.('components:landOff (1)', _);}
  try { _land.el.classList.remove('is-landed', 'is-landed-held'); } catch (_){ globalThis.hatiQuiet?.('components:landOff (2)', _);}
  _land = null;
}
function landFind(target){
  try {
    if (typeof target === 'function') return target();
    if (typeof target === 'string') return document.querySelector(target);
    return target || null;
  } catch (_){ globalThis.hatiQuiet?.('components:landFind', _); return null; }
}
const landShown = el => !!(el && el.isConnected && el.getClientRects && el.getClientRects().length);
function landOn(target, opts = {}){
  if (typeof document === 'undefined') return Promise.resolve(null);
  return new Promise(resolve => {
    let n = 0;
    const tries = opts.tries || LAND_TRIES;
    const go = () => {
      const el = landFind(target);
      if (!landShown(el)){
        if (++n < tries){ setTimeout(go, opts.wait || LAND_WAIT); return; }
        if (opts.missing && typeof toast === 'function') toast(opts.missing, 'warn');
        resolve(null); return;
      }
      landOff();
      try { el.scrollIntoView({ block: opts.block || 'nearest', inline: 'nearest' }); } catch (_){ globalThis.hatiQuiet?.('components:go (1)', _);}
      el.classList.add('is-landed');
      const L = _land = { el, sel: typeof target === 'string' ? target : null, find: typeof target === 'function' ? target : null, at: Date.now(), obs: null, btn: null };
      /* ITS MAIN BUTTON, READY: Enter does it. A dropdown is never focused by
         hand (on an iPad a focused select IS the system picker): fieldFocus. */
      const ready = host => {
        if (opts.focus === false || !host) return null;
        let b = null;
        try { b = opts.focus ? host.querySelector(opts.focus) : (host.matches && host.matches(LAND_ANY) ? host : (host.querySelector(LAND_MAIN) || host.querySelector(LAND_ANY))); } catch (_){ globalThis.hatiQuiet?.('components:ready (1)', _); b = null; }
        if (!b) return null;
        /* through the one focuser: after a mouse or finger press the button is ready with no ring (fieldFocus) */
        if (b.tagName === 'SELECT'){ if (typeof fieldFocus === 'function') try { fieldFocus(b); } catch (_){ globalThis.hatiQuiet?.('components:ready (2)', _);} }
        else if (typeof fieldFocus === 'function') try { fieldFocus(b, { preventScroll: true }); } catch (_){}
        else try { b.focus({ preventScroll: true }); } catch (_){ globalThis.hatiQuiet?.('components:ready (3)', _);}
        return b;
      };
      L.btn = ready(el);
      /* THE RING AND THE HAND FOLLOW A REPAINT: the page that drew the target
         may draw it again under the same name, or redraw what is inside it; the
         light moves to the new one (without pulsing again once the pulse has
         had its time), and the button the keyboard was readied on is readied
         again, unless the reader has put the keyboard somewhere else. */
      if (typeof MutationObserver === 'function'){
        L.obs = new MutationObserver(() => {
          if (_land !== L) return;
          if (!L.el.isConnected){
            const nu = L.sel ? landFind(L.sel) : L.find ? landFind(L.find) : null;
            if (!nu || nu === L.el) return;
            L.el = nu; nu.classList.add('is-landed');
            if (Date.now() - L.at > LAND_PULSE_MS) nu.classList.add('is-landed-held');
          }
          /* a part drawn late above it (Discover's summary beside Contracts) may push it out of sight: in its first
             moments the landing keeps it in sight */
          if (Date.now() - L.at < LAND_KEEP_MS && L.el.isConnected){
            const r = L.el.getBoundingClientRect();
            if (r.top < 0 || r.bottom > innerHeight) try { L.el.scrollIntoView({ block: opts.block || 'nearest', inline: 'nearest' }); } catch (_){ globalThis.hatiQuiet?.('components:go (2)', _);}
          }
          if (opts.focus !== false && (!L.btn || !L.btn.isConnected)){
            const a = document.activeElement;
            if (!a || a === document.body) L.btn = ready(L.el);
          }
        });
        try { L.obs.observe(document.body, { childList: true, subtree: true }); } catch (_){ globalThis.hatiQuiet?.('components:go (3)', _);}
      }
      resolve(el);
    };
    setTimeout(go, opts.delay || 0);
  });
}
/* the reader's next press or key puts the light out */
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !document._landWired){
  document._landWired = true;
  /* the press that sent the reader here came before the light (the lander
     runs after its click), so any press now is the next one */
  document.addEventListener('pointerdown', () => { if (_land) landOff(); }, true);
  document.addEventListener('keydown', e => { if (_land && !['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) landOff(); }, true);
}
Object.assign(window,{LAND_TRIES,LAND_WAIT,LAND_PULSE_MS,landOn,landOff});
/* ---- AN EMPTY BOX THAT IS OWED AN ANSWER IS AMBER (owner, 13 Oct 2026:
   "where a field needs to be filled out and it is empty, it should be amber
   ... across the platform ... so users are pulled to that field") ----
   OWED IS WHAT detailsOf COUNTS ON A CONTRACT: the other party, the value (a
   0 is no value), the start date and every one of the template's own
   questions. Who we are, their email, the end date, which side of the money
   and the stream are asked but never owed (NEED_NEVER), so they stay white —
   save the New agreement form's stream box, which Create waits on and which
   its own light() marks (owner, 20 Oct 2026).
   A builder marks the box with `needAttrs(f, value)`; ONE capture listener
   keeps its class as it is typed in, and the date picker's face follows its
   box (datePickDress paints through needMark). The amber is a custom
   property (--need-bg) because these boxes wear INLINE clothes no sheet rule
   outranks: their background reads `var(--need-bg, var(--color-surface))`.
   On the paper and in Complete the details the same amber comes from the
   record's own reading (.cd-fld.is-open), never from this. */
const NEED_NEVER = new Set(['party', 'cpemail', 'cpEmail', 'expiry', 'side', 'folder', 'stream']);
const NEED_BG = 'var(--need-bg,var(--color-surface))';
function needKind(f){
  if (!f || f.type === 'stream') return '';
  const k = String(f.maps || f.key || '');
  if (!k || NEED_NEVER.has(k) || NEED_NEVER.has(String(f.key || ''))) return '';
  return (f.type === 'num' || k === 'value') ? 'num' : '1';
}
function needIsEmpty(kind, v){
  const t = String(v == null ? '' : v).trim();
  if (!t) return true;
  return kind === 'num' ? !(Number(t.replace(/[^\d.-]/g, '')) > 0) : false;
}
/* the attributes a builder writes on an owed box; '' on any other */
function needAttrs(f, value){
  const k = needKind(f); if (!k) return '';
  return ` data-need="${k}"${needIsEmpty(k, value) ? ' class="need-empty"' : ''}`;
}
function needMark(el){
  if (!el || !el.getAttribute) return;
  const k = el.getAttribute('data-need'); if (!k) return;
  /* a group where one answer is enough (a name OR an email): amber on all while all are empty */
  const g = el.getAttribute('data-need-any');
  if (g && el.ownerDocument){
    const all = [...el.ownerDocument.querySelectorAll('[data-need-any="' + g.replace(/["\\]/g, '') + '"]')];
    const none = all.every(x => needIsEmpty(x.getAttribute('data-need') || '1', x.value));
    all.forEach(x => { x.classList.toggle('need-empty', none); x.removeAttribute('data-need-on'); });
    return;
  }
  el.removeAttribute('data-need-on');
  const e = needIsEmpty(k, el.value);
  el.classList.toggle('need-empty', e);
  const face = el.nextElementSibling;
  if (face && face.classList && face.classList.contains('dp-face')) face.classList.toggle('need-empty', e);
}
if (typeof document !== 'undefined' && document.addEventListener && !window._needWired) {
  window._needWired = true;
  const on = ev => { const t = ev.target; if (t && t.matches && t.matches('[data-need]')) needMark(t); };
  document.addEventListener('input', on, true);
  document.addEventListener('change', on, true);
}
Object.assign(window,{NEED_BG,needAttrs,needMark});
/* ---- INITIALS, LETTERS ONLY (P-25 review, 22 Nov 2026: "Bowmont (Coulter Harvey LLP)" drew "B(") ----
   The first letter (or digit: "Buyer 01" is "B0") of each of the first two words that have one — a bracket, a dash,
   an ampersand or a quote is never an initial. A name with no space (an address, "amina.otieno@x") splits at its dots and @ instead, so it still gives
   two. None at all → the fallback. Parties (rows, worklist, panel) and People (rows, panel, avatars) read it. */
function nameInitials(name, fallback){
  const s = String(name == null ? '' : name).trim();
  const parts = s.split(/\s/.test(s) ? /\s+/ : /[\s@._-]+/);
  const out = parts.map(w => (w.match(/[\p{L}\p{N}]/u) || [])[0]).filter(Boolean).slice(0, 2).join('');
  return out ? out.toLocaleUpperCase() : (fallback == null ? '·' : fallback);
}
Object.assign(window,{nameInitials});

/* ---- THE WATERMARK SCROLLS WITH THE READING (owner, 22 Nov 2026: "when you scroll on jambo, the waves should scroll
   up as well and not remain frozen at the same location") ----
   The side panel's watermark is drawn by the panel itself (index.html, THE WATERMARK ON EVERY SIDE PANEL), which does
   not scroll: its feed, its talk or its list scrolls inside it. So whatever scrolls inside a watermarked panel lends the
   panel its distance (--wm-y), and the weave and its wash rise by it, up to WM_LIFT_MAX, where they have left the top.
   ONE listener, delegated on document at load (a scroll does not bubble: caught on the way down). A scroller drawn
   again at its top (the panel repainted, a new turn) brings the weave back down: checked while it is lifted. */
const WM_PANELS = '#ig-dock, .ins-panel.is-jambo, .st-cr .st-side';
const WM_LIFT_MAX = 200;
function wmLiftSet(p, y){
  y = Math.max(0, Math.min(WM_LIFT_MAX, Math.round(y || 0)));
  if (p._wmY === y) return;
  p._wmY = y; p.style.setProperty('--wm-y', y + 'px');
  const st = wmStageOf(p); if (st) st.style.setProperty('--wm-y', y + 'px');
}
/* THE WAVES SLIDE AS ONE PICTURE (owner, 23 Nov 2026): each panel kind's weave lives on a stage of its own, outside the
   panel (index.html, THE WAVES SLIDE AS ONE PICTURE), placed on it by anchor; mounted once, never redrawn, so a panel's
   own repaints never touch it. aria-hidden: nothing to read or press. */
const WM_STAGES = [['wm-dock', '#ig-dock'], ['wm-ins', '.ins-panel.is-jambo'], ['wm-st', '.st-cr .st-side']];
function wmStageOf(p){
  if (typeof document === 'undefined' || !p || typeof p.matches !== 'function') return null;
  const hit = WM_STAGES.find(([, sel]) => { try { return p.matches(sel); } catch (_){ globalThis.hatiQuiet?.('components:wmStageOf', _); return false; } });
  return hit ? document.getElementById(hit[0]) : null;
}
function wmStagesMount(){
  if (typeof document === 'undefined' || !document.body || typeof document.createElement !== 'function') return;
  for (const [id] of WM_STAGES){
    if (document.getElementById(id)) continue;
    const st = document.createElement('div');
    st.id = id; st.className = 'wm-stage'; st.setAttribute('aria-hidden', 'true');
    st.innerHTML = '<i class="wm-a"></i><i class="wm-b"></i>';
    document.body.appendChild(st);
  }
}
function wmFollow(p, sc){
  p._wmSc = sc; wmLiftSet(p, sc.scrollTop);
  if (p._wmY && !p._wmWatch) p._wmWatch = setInterval(() => {
    const s = p._wmSc, gone = !p.isConnected;
    wmLiftSet(p, !gone && s && s.isConnected ? s.scrollTop : 0);
    if (gone || !p._wmY){ clearInterval(p._wmWatch); p._wmWatch = null; }
  }, 400);
}
/* listened for only where a page can listen (a bare stand-in document, as the composer tests use, has no listener) */
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  if (document.body) wmStagesMount(); else document.addEventListener('DOMContentLoaded', wmStagesMount, { once: true });
  document.addEventListener('scroll', e => {
    const t = e.target; if (!t || t.nodeType !== 1 || typeof t.closest !== 'function') return;
    const p = t.closest(WM_PANELS); if (!p || p === t) return;
    wmFollow(p, t);
  }, { capture: true, passive: true });
}
Object.assign(window, { WM_PANELS, WM_LIFT_MAX, wmLiftSet, wmFollow, WM_STAGES, wmStageOf, wmStagesMount });
/* ============================================================
   SHARED: contract row (compact list item, used everywhere)
   ============================================================ */
function contractRow(c, {showFolder=false}={}){
  return `
  <button data-open="${c.id}" class="crow w-full text-left group flex items-center gap-3 px-4 py-3 transition">
    <span class="h-8 w-8 shrink-0 grid place-items-center rounded-lg border" style="${isUpload(c)?'background:var(--st-amber-bg);color:var(--st-amber-fg);border-color:var(--st-amber-line)':'background:var(--st-steel-bg);color:var(--color-accent);border-color:var(--st-steel-line)'}" ${isUpload(c)?'title="Uploaded — received from counterparty"':''}>${icon(cIcon(c))}</span>
    <span class="min-w-0 flex-1">
      <span class="block text-sm font-medium truncate group-hover:text-brand-500 transition" style="color:var(--color-text)">${esc(c.name)}</span>
      <span class="block text-[11px] font-mono truncate" style="color:var(--color-neutral-500)">${esc(c.counterparty||'No counterparty yet')}${showFolder?' · '+esc(FOLDERS[c.folder].name):''}</span>
    </span>
    ${(()=>{ const o=openFindings(c); if(!o.length) return '';
      const sm=SEV_META[worstSevOf(o)];
      return `<span class="hidden md:inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${sm.chip}" title="Open scan findings">${icon('readpaper','w-2.5 h-2.5')}${o.length}</span>`; })()}
    ${(typeof canViewValues==='function'&&!canViewValues())?'':/* hidden money is not drawn at all (f259) */`<span class="hidden sm:block text-xs font-mono whitespace-nowrap" style="color:${isMonetary(c)?'var(--color-text)':'var(--color-neutral-500)'}" ${!isMonetary(c)?'title="Non-monetary agreement"':''}>${!isMonetary(c)?'n/m':(c.value?(window.fmtMoneyShortOf?fmtMoneyShortOf(c):fmtMoneyShort(c.value)):'—')}</span>`}
    <span class="shrink-0">${window.contractStatusChip?contractStatusChip(c):statusChip(c.status)}</span>
    <span class="transition shrink-0" style="color:var(--color-neutral-400)">${icon('chevR')}</span>
  </button>`;
}
function wireOpens(root=document){
  root.querySelectorAll('[data-open]').forEach(el=>el.addEventListener('click',()=>openWorkspace(el.getAttribute('data-open'))));
}

Object.assign(window,{esc,contractRow,wireOpens});

/* ============================================================
   A FIELD YOU CAN SEE WHAT YOU TYPED IN
   ============================================================
   Every message box in this product was an <input type="text">: one line, no
   wrapping, and content that scrolls sideways out of view as you write. Past
   about a dozen words the beginning of your own sentence is gone — on a reply
   to a counterparty, on a thread starter, on the question you are putting to
   the Copilot. You cannot re-read what you are about to send, which is exactly
   the moment re-reading matters.

   So they are textareas that grow. One line at rest, so a column of them looks
   no busier than it did; taller as you write; and past `max-height` they stop
   growing and scroll, because a composer that can push the send button off the
   bottom of the panel has traded one problem for a worse one.

   ENTER STILL SENDS. That habit is the whole reason these were inputs, and
   breaking it to gain wrapping would be a poor trade. Shift+Enter is the
   newline — the convention every chat surface uses — and it is the one thing
   here a reader has to be told, so the placeholder-adjacent hint says it where
   there is room for one.

   `chatFieldWire` is idempotent: these panels repaint constantly and a field
   wired twice would grow twice per keystroke. */
const CHAT_FIELD_CLASS = 'chat-field';
function chatFieldGrow(el){
  if (!el || !el.style) return;
  /* Measured from scratch each time: shrinking needs the height released
     first, or a field that only ever grew would never come back down after a
     delete. */
  el.style.height = 'auto';
  /* A FIELD NOBODY CAN SEE CANNOT BE MEASURED. The sidebar has two faces and
     only one is mounted at a time, so the composers on the other are inside a
     display:none subtree where scrollHeight reads 0 — and writing 0px would
     leave a zero-height box the moment that panel was shown. Left at `auto`
     instead, and re-measured when the panel appears (rlSetSideMode calls back
     in). */
  if (!el.scrollHeight) return;
  const max = parseFloat(el.dataset.chatMax || '0');
  el.style.height = Math.min(el.scrollHeight, max > 0 ? max : Infinity) + 'px';
  /* a field inside the two-row card also takes the card's shape (one line
     until the words wrap) when the page puts words in it */
  if (el.closest && el.closest('.jb-card') && typeof jamboCardGrow === 'function') jamboCardGrow(el);
}
function chatFieldWire(root){
  const scope = root || document;
  if (!scope.querySelectorAll) return;
  scope.querySelectorAll('textarea.' + CHAT_FIELD_CLASS).forEach(el => {
    if (el.dataset.chatWired) { chatFieldGrow(el); return; }
    el.dataset.chatWired = '1';
    if (!el.dataset.chatMax){
      const max = parseFloat(getComputedStyle(el).maxHeight);
      if (max && isFinite(max)) el.dataset.chatMax = String(max);
    }
    el.addEventListener('input', () => chatFieldGrow(el));
    /* A paste is not an input event on every browser path, and a pasted
       paragraph is the case that most needs the box to open up. */
    el.addEventListener('paste', () => setTimeout(() => chatFieldGrow(el), 0));
    chatFieldGrow(el);
  });
}
/* The keydown rule, in one place so the six composers cannot drift into
   disagreeing about what Enter does. Returns true when the caller should send.
   IME composition is excluded: mid-composition Enter commits the candidate
   word, and treating that as "send" posts a half-typed message. */
function chatFieldSubmits(ev){
  if (!ev || ev.key !== 'Enter') return false;
  if (ev.shiftKey || ev.altKey || ev.ctrlKey || ev.metaKey) return false;
  if (ev.isComposing || ev.keyCode === 229) return false;
  ev.preventDefault();
  return true;
}
/* Reset after a send: the box has to come back to one line, or the next reply
   is typed into a five-line hole where the last one was. */
function chatFieldReset(el){
  if (!el) return;
  el.value = '';
  chatFieldGrow(el);
}

Object.assign(window,{CHAT_FIELD_CLASS,chatFieldGrow,chatFieldWire,chatFieldSubmits,chatFieldReset});

/* ---- THE TWO-ROW CARD: EVERY JAMBO BOX (owner picked "Two-row card", 20 Oct
   2026: "Two-row card BUT … these need to change as well", the edit page's box
   with its send outside, and Home's panel with Ask over the words) ----
   The words take the whole width; under them ONE row of controls: + (add a
   file, the one upload door) and "Asking about" on the left, a round send on
   the right. The box grows to six lines, then scrolls on a thin bar with no
   arrows. ONE builder, so Home's box, Home's panel, the lists, Import,
   Settings, the Calendar, the clause editor, the builder and the window draw
   one card. Each caller hands its OWN field and send (ids, data hooks and
   listeners untouched); `ctx` is what the box asks about. */
const JB_SEND_ICON = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5"/></svg>';
const JB_PLUS_ICON = '<svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10"/></svg>';
const _jbT = k => (typeof i18t === 'function') ? i18t(k) : k;
/* the round send: the caller's own attributes, its name on the hover and to a
   screen reader (the word "Ask" no longer printed) */
function jamboSendHtml(attrs, label, o = {}){
  return `<button type="${o.submit ? 'submit' : 'button'}" class="jb-send${o.cls ? ' ' + o.cls : ''}" ${attrs || ''} aria-label="${esc(label)}"${o.title === false ? '' : ` title="${esc(o.title || label)}"`}>${JB_SEND_ICON}</button>`;
}
function jamboCardHtml(o = {}){
  const may = typeof window === 'undefined' || typeof window.pdDropMay !== 'function' || window.pdDropMay();
  const plusT = may ? _jbT('jb_add_file') : _jbT('ca_wall_head');
  const plus = o.noFile ? '' : `<button type="button" class="jb-plus" data-jb-file aria-label="${esc(plusT)}" title="${esc(plusT)}"${may ? '' : ' disabled aria-disabled="true"'}>${JB_PLUS_ICON}</button>`;
  return `<div class="jb-card${o.cls ? ' ' + o.cls : ''}"${o.id ? ` id="${o.id}"` : ''}>${o.lead || ''}${o.field || ''}<div class="jb-row">${plus}${o.ctx || ''}<span class="jb-sp"></span>${o.send || ''}</div>${o.tail || ''}</div>`;
}
/* + ADDS A FILE THROUGH THE ONE UPLOAD DOOR (pdDropDoor; the phone's pop-up
   where there is no desk). A page that keeps work is left by its own guard. */
function jamboAddFile(){
  const go = () => { if (!(typeof window.pdDropDoor === 'function' && window.pdDropDoor()) && typeof window.openUploadModal === 'function') window.openUploadModal(); };
  try{
    if (typeof window.clauseEditorOpen === 'function' && window.clauseEditorOpen() && typeof window.ceLeaveGuard === 'function'){
      window.ceLeaveGuard(() => { if (typeof window.rlCloseClauseEditor === 'function') window.rlCloseClauseEditor(); go(); }); return;
    }
    if (typeof window.tbOnScreen === 'function' && window.tbOnScreen() && typeof window.tbLeave === 'function'){ window.tbLeave(go); return; }
  }catch(_){ globalThis.hatiQuiet?.('components:jamboAddFile', _);}
  go();
}
/* the card grows with its words up to six lines (CSS caps it); a field that
   was an input keeps Enter = send (data-jb-enter): its form, else its send */
function jamboCardGrow(t){
  if (!t || !t.style) return;
  t.style.height = 'auto';
  if (!t.scrollHeight) return;
  /* ONE LINE UNTIL THE WORDS WRAP (owner, 20 Oct 2026): the card turns tall
     once the words need a second line, and stays tall until they are gone
     (so it never flips back and forth at the edge of a line) */
  const card = t.closest ? t.closest('.jb-card') : null;
  if (card){
    if (!String(t.value || '').length) card.classList.remove('is-tall');
    else if (!card.classList.contains('is-tall')){
      const cs = getComputedStyle(t);
      const lh = parseFloat(cs.lineHeight) || 21;
      const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
      if (/\n/.test(t.value) || t.scrollHeight > lh * 1.5 + pad) card.classList.add('is-tall');
    }
    t.style.height = 'auto';
    if (!t.scrollHeight) return;
  }
  /* AN EMPTY BOX IS ONE LINE (owner, 22 Oct 2026): its height is never the
     placeholder's — Chrome counts a wrapped placeholder in scrollHeight, so a
     narrow panel's hint used to stand the empty box two or more lines tall */
  if (!String(t.value || '').length){
    const cs = getComputedStyle(t);
    const one = (parseFloat(cs.lineHeight) || 21) + (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0)
      + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
    t.style.height = Math.ceil(Math.max(one, parseFloat(cs.minHeight) || 0)) + 'px';
    return;
  }
  const max = parseFloat(getComputedStyle(t).maxHeight);
  t.style.height = Math.min(t.scrollHeight, max && isFinite(max) ? max : Infinity) + 'px';
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !document._jbCardWired){
  document._jbCardWired = true;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-jb-file]') : null;
    if (b && !b.disabled){ e.preventDefault(); jamboAddFile(); }
  });
  document.addEventListener('input', e => { const t = e.target; if (t && t.matches && t.matches('.jb-card textarea')) jamboCardGrow(t); });
  /* a box emptied or filled by the page (a send, a prefill, a draft kept)
     takes its shape on the next frame: after a send, a focus, or a repaint */
  const refit = () => { try{ document.querySelectorAll('.jb-card > textarea').forEach(t => {
    const tall = t.parentElement.classList.contains('is-tall');
    if ((tall && !t.value) || (!tall && t.value)) jamboCardGrow(t); }); }catch(_){ globalThis.hatiQuiet?.('components:refit', _);} };
  let _jbRefitAsked = false;
  const refitSoon = () => { if (_jbRefitAsked) return; _jbRefitAsked = true;
    (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : f => setTimeout(f, 16))(() => { _jbRefitAsked = false; refit(); }); };
  document.addEventListener('submit', () => setTimeout(refitSoon, 0), true);
  document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('.jb-send')) setTimeout(refitSoon, 0); });
  document.addEventListener('focusin', e => { if (e.target && e.target.matches && e.target.matches('.jb-card > textarea')) refitSoon(); });
  if (typeof MutationObserver === 'function' && document.documentElement){
    try{ new MutationObserver(refitSoon).observe(document.documentElement, { childList: true, subtree: true }); }catch(_){ globalThis.hatiQuiet?.('components:load (1)', _);}
  }
  document.addEventListener('keydown', e => {
    const t = e.target; if (!t || !t.matches || !t.matches('textarea[data-jb-enter]') || e.defaultPrevented) return;
    if (!chatFieldSubmits(e)) return;
    setTimeout(refitSoon, 0);
    const f = t.form || (t.closest && t.closest('form'));
    if (f){ if (typeof f.requestSubmit === 'function') f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); return; }
    const s = t.closest && t.closest('.jb-card') && t.closest('.jb-card').querySelector('.jb-send'); if (s && !s.disabled) s.click();
  });
}
/* ---- THE DOORS ABOVE JAMBO'S BOX (round 1 of the Legora way, owner, 31 Oct 2026: "above the jambo entry field
   should be the doors to board and others with the green links") ----
   Read from the flow map (FLOW_MAP, js/flowmap.js): the doors of the page in front, at most five, each the word
   that opens it from any box, as a green link; a press moves through Jambo's one mover (caGo). In Jambo's panels
   (Home's and the paper's dock, every list panel, Settings) they stand just above the panel's foot, so the foot
   keeps its 56; on Home they share the counts' line (cnCountsHtml). Kept in step with the page by one sync after
   any repaint; a contract's own faces are offered only with a contract in front. Named "ways" so they never meet
   the way back above the box (.jb-door, jamboDoorHtml). Moves nothing, writes nothing. */
const JB_WAY_FEET = ['#ig-dock .igd-foot', '#app-shell .jl-foot', '.st-cr #st-jb-form'];
const JB_WAY_FACES = new Set(['document', 'brief', 'fill', 'sign', 'share', 'history', 'redline', 'next']);
function jamboWaysHere(){
  /* NO LINKS LINE ON THE CLAUSES TAB (owner, 24 Nov 2026: "delete the highlighted area including the links but only for
     this tab so we can better utilize the space"): Jambo's box stands alone there; every other page keeps its line */
  try { if (window.pdShowsDesk && window.pdShowsDesk() && window.pdTab && window.pdTab() === 'doc') return { k: 'doc', doors: [] }; } catch (_){ globalThis.hatiQuiet?.('components:jamboWaysHere (1)', _);}
  let k = null;
  try { k = (typeof window.guideHereKey === 'function') ? window.guideHereKey() : null; } catch (_){ globalThis.hatiQuiet?.('components:jamboWaysHere (2)', _); k = null; }
  if (!k && typeof state !== 'undefined' && state && state.view) k = state.view;
  const row = (k && typeof window.flowMapRow === 'function') ? window.flowMapRow(k) : null;
  if (!row) return { k: k || '', doors: [] };
  const face = JB_WAY_FACES.has(k);
  /* JAMBO THE INSTRUCTOR (js/teach.js): while teaching, "What can I do here?" leads the row */
  const teach = typeof window.teachOn === 'function' && window.teachOn();
  /* THE BOARD'S REMOTE (owner, 27 Nov 2026): 🎛️ stands FIRST on the Board's line, so the fitting that leaves words out
     from the end never takes it — the same press always puts the remote away again (hbRemoteToggle) */
  /* …ON THE OVERVIEW ONLY (owner, 28 Nov 2026: "the Remote should only show up on the overview panel not jambo side
     panel"): while his conversation shows, the line carries no 🎛️ */
  const remote = k === 'board' && typeof window.hbBoardHelloOn === 'function' && window.hbBoardHelloOn()
    && !(typeof window.jamboTalkUp === 'function' && window.jamboTalkUp());
  return { k, doors: (remote ? ['hbremote'] : []).concat(teach ? ['teachhere'] : [], row.d.filter(d => d !== k && (face || !JB_WAY_FACES.has(d)) && !jamboWayGoneSigned(d))) };
}
/* A SIGNED CONTRACT HAS NO EDITING LINKS (owner, 2 Dec 2026: "when a contract has been signed, there should be no links
   to editing the contract"; reverses "grey with why" for these): once any signature stands (negoWordingFrozen) the
   contract's Redline and Fill in links are not drawn at all — an Amendment is the way to change a signed deal */
const JB_WAYS_EDIT = new Set(['redline', 'fill']);
function jamboWayGoneSigned(d){
  if (!JB_WAYS_EDIT.has(d)) return false;
  try {
    const id = jamboWayCid(), c = id && typeof window.getContract === 'function' ? window.getContract(id) : null;
    return !!(c && typeof window.negoWordingFrozen === 'function' && window.negoWordingFrozen(c));
  } catch (_){ globalThis.hatiQuiet?.('components:jamboWayGoneSigned', _); return false; }
}
/* A DEAD BUTTON WEARING A LIVE ONE'S CLOTHES IS GREY, WITH ITS REASON (owner, 27 Nov 2026: "grey them out"): on THEIR paper
   (every upload) "fill in" has nothing of ours to fill unless a detail of our record is owed (pdFillGo opens that form) */
function jamboWayShutWhy(d){
  /* A NEW AGREEMENT IS READ FIRST (owner, 1 Dec 2026, "never skip a process"): Fill in, Redline and Share wait, grey
     with why, until the read is done (js/triage.js's contractReadOwed) */
  /* Fill in is not among them: it comes BEFORE the read (owner, 2 Dec 2026: Arrive → Fill → Read) */
  if (d === 'redline' || d === 'share') try {
    const id = jamboWayCid(), c = id && typeof window.getContract === 'function' ? window.getContract(id) : null;
    if (c && typeof window.contractReadOwed === 'function' && window.contractReadOwed(c)) return _jbT(d === 'share' ? 'sh_unread' : 'ng_start_unread');
  } catch (_){ globalThis.hatiQuiet?.('components:jamboWayShutWhy (1)', _); /* the link stands */ }
  if (d !== 'fill') return '';
  try {
    const id = jamboWayCid(), c = id && typeof window.getContract === 'function' ? window.getContract(id) : null;
    if (c && typeof window.pd2FillHeldWhy === 'function' && window.pd2FillHeldWhy(c) === 'theirs'
      && !(typeof window.pd2TheirsDetailsOwed === 'function' && window.pd2TheirsDetailsOwed(c))) return _jbT('pd2_fill_theirs');
    /* signed wording takes no answer (Deep Check R26-2): grey, with why */
    if (c && typeof window.pd2FillHeldWhy === 'function' && window.pd2FillHeldWhy(c) === 'signed' && typeof window.pd2FillFrozenSay === 'function') return window.pd2FillFrozenSay(c);
  } catch (_){ globalThis.hatiQuiet?.('components:jamboWayShutWhy (2)', _); /* the link stands */ }
  return '';
}
/* which of a row's links stand grey, so a row kept between two papers is redrawn when that changes */
function jamboWaysShutSig(here){ return ((here && here.doors) || []).filter(d => jamboWayShutWhy(d)).join(','); }
function jamboWayShutAttr(d){ const w = jamboWayShutWhy(d); return w ? ` disabled title="${esc(w)}"` : ''; }
function jamboWayWord(k){
  /* P-31 AS DRAWN (21 Nov 2026): beside the Contracts place, a paper chosen on the Wall included, the links line says them
     in full, as the list's own line does ("upload a document · draft a new agreement · discover") */
  try { if (window.CA_CHIP_WALL_WORD && window.CA_CHIP_WALL_WORD[k] && typeof window.regPlaceUp === 'function' && window.regPlaceUp()) return _jbT(window.CA_CHIP_WALL_WORD[k]); } catch (_){ globalThis.hatiQuiet?.('components:jamboWayWord', _); /* the short word stands */ }
  const w = _jbT('ca_w_' + k); return (w && w !== 'ca_w_' + k) ? w : k; }
/* THE LINKS LINE'S WORDS START WITH A CAPITAL (owner, 28 Nov 2026: "the first letter of the word should be big letter"):
   "Fill in · Redline · Share · History", on every row the line draws, carries or shortens */
const jbWayCap = s => { const t = String(s == null ? '' : s); return t ? t.charAt(0).toLocaleUpperCase() + t.slice(1) : t; };
function jamboWaysHtml(here, cls){
  /* the new look's (owner, 31 Oct 2026: built behind the switch until each page is approved) */
  if (typeof window.newLookOn === 'function' && !window.newLookOn()) return '';
  if (!here.doors.length) return '';
  return `<nav class="jb-ways${cls ? ' ' + cls : ''}" data-jb-ways="${esc(here.k)}" data-jb-shut="${esc(jamboWaysShutSig(here))}" aria-label="${esc(_jbT('jb_doors_label'))}">${here.doors.map(d => d === 'hbremote' ? jamboRemoteBtnHtml() : d === 'teachhere' ? `<button type="button" class="jb-way" data-teach-here>${esc(_jbT('teach_here_chip'))}</button>` : `<button type="button" class="jb-way" data-jb-way="${esc(d)}"${jamboWayShutAttr(d)}>${esc(jbWayCap(jamboWayWord(d)))}</button>`).join('')}</nav>`;
}
/* the Board's remote's button: the word "Charts" on a grey pill, light green while the remote is up (owner, 28 Nov 2026:
   "build Charts" — the word replaces the control-knobs emoji; the Board's one listener, hbOnClick) */
function jamboRemoteBtnHtml(){
  const on = typeof window.hbRemoteOn === 'function' && window.hbRemoteOn();
  const w = _jbT('hb_rm_btn');
  return `<button type="button" class="jb-way jb-rm${on ? ' is-on' : ''}" data-hb-remote aria-pressed="${on}" title="${esc(w)}">${esc(_jbT('hb_rm_word'))}</button>`;
}
function jamboWaysSync(){
  if (typeof document === 'undefined') return;
  if (typeof window.newLookOn === 'function' && !window.newLookOn()){ document.querySelectorAll('.jb-ways.is-above-foot').forEach(w => w.remove()); return; }
  const here = jamboWaysHere();
  for (const sel of JB_WAY_FEET){
    document.querySelectorAll(sel).forEach(foot => {
      if (!foot.querySelector('.jb-card')) return;
      /* THE SAP WAY (owner's pick, 10 Nov 2026): where the way back is drawn, the page links ride ITS line
         (jamboDoorHtml) and no row of their own is added; here they are kept in step with the page. */
      const door = foot.querySelector('.jb-door:not([hidden])');
      const dropInDoor = () => { const c = door && door.querySelector('.jb-ways'); if (c) c.remove(); };
      /* THE CONTRACT'S ONE ROW (the contract round, as drawn): its own next-step links stand above the box instead */
      /* …and on the Contracts place too, its folders included (owner, 6 Nov 2026: the folders page showed both rows) */
      /* P-18, ONE ROW (owner, 25 Nov 2026: "the green links above the jambo entry field should never ever as a rule be above
         the jambo or overview presses. They should always be next to them"): where the way back or "Jambo ›" stands, the
         row that stood above the box rides ITS line (jamboWaysCarry), the row itself hidden by the sheet */
      const chipsRow = foot.parentElement && foot.parentElement.querySelector('[data-ig-chips]');
      if (chipsRow && chipsRow.querySelector('[data-ca-chip]')){ const w = foot.previousElementSibling; if (w && w.classList && w.classList.contains('jb-ways')) w.remove(); if (door) jamboWaysCarry(door, chipsRow); else dropInDoor(); return; }
      const prev = foot.previousElementSibling, old = prev && prev.classList && prev.classList.contains('jb-ways') ? prev : null;
      /* a chosen row's or a face's own links (jlOwnPaint, jamboOwnWays) stand there instead, while what drew them stands */
      if (old && old.classList.contains('is-own')){ const f = old.getAttribute('data-own-for'); if (!f || document.querySelector(f)){ if (door && !old.hidden) jamboWaysCarry(door, old); else dropInDoor(); return; } }
      if (door){
        /* THE ROW ABOVE THE BOX IS LEFT WHERE THE PANEL DREW IT (11 Nov 2026): removing it after every repaint flashed it
           on and off; while a line is shown above the box the sheet hides it (index.html, "THE LINKS RIDE THE LINE") */
        const cur = door.querySelector('.jb-ways');
        if (cur && !cur.classList.contains('is-carried') && cur.getAttribute('data-jb-ways') === here.k && cur.childElementCount === here.doors.length && (cur.getAttribute('data-jb-shut') || '') === jamboWaysShutSig(here)) return;
        if (cur) cur.remove();
        const inHtml = jamboWaysHtml(here, 'is-in-door'), sp = door.querySelector('.jb-door-sp');
        if (inHtml && sp) sp.insertAdjacentHTML('afterend', inHtml);
        return;
      }
      if (old && old.getAttribute('data-jb-ways') === here.k && old.childElementCount === here.doors.length && (old.getAttribute('data-jb-shut') || '') === jamboWaysShutSig(here)) return;
      if (old) old.remove();
      const html = jamboWaysHtml(here, 'is-above-foot'); if (!html) return;
      foot.insertAdjacentHTML('beforebegin', html);
    });
  }
}
/* P-18: a row drawn above the box (the contract's own links, a face's or a chosen row's own) carried onto the press's line:
   the same words as presses that press the row's own button (its listeners stay where its builder bound them) */
function jamboWaysCarry(door, row){
  const btns = [...row.querySelectorAll('button')].filter(b => !b.hidden);
  const words = btns.map(b => jbWayCap(String(b.getAttribute('data-jb-full') || b.textContent || '').trim()));
  const sig = btns.map((b, i) => words[i] + (b.disabled ? '\u0002' : '')).join('\u0001');
  const cur = door.querySelector('.jb-ways');
  if (cur && cur.classList.contains('is-carried') && cur.getAttribute('data-jb-carry-sig') === sig) return;
  if (cur) cur.remove();
  if (!btns.length) return;
  const key = b => b.getAttribute('data-jb-way') || b.getAttribute('data-ca-chip') || '';
  const html = `<nav class="jb-ways is-in-door is-carried" data-jb-ways="carried" data-jb-carry-sig="${esc(sig)}" aria-label="${esc(_jbT('jb_doors_label'))}">${btns.map((b, i) => `<button type="button" class="jb-way${b.classList.contains('ca-chip-owed') ? ' ca-chip-owed' : ''}" data-jb-carry="${i}" data-jb-key="${esc(key(b))}"${b.disabled ? ` disabled title="${esc(b.title || '')}"` : ''}>${esc(words[i])}</button>`).join('')}</nav>`;
  const sp = door.querySelector('.jb-door-sp');
  if (sp) sp.insertAdjacentHTML('afterend', html);
}
/* the row a carried press stands for: the dock's chips, else the row right above the foot */
function jamboCarryRow(btn){
  const door = btn.closest('.jb-door'), foot = door && door.parentElement; if (!foot) return null;
  const chips = foot.parentElement && foot.parentElement.querySelector('[data-ig-chips]');
  if (chips && chips.querySelector('[data-ca-chip]')) return chips;
  let prev = foot.previousElementSibling;
  return prev && prev.classList.contains('jb-ways') ? prev : null;
}
/* ONE ROW, NEVER WRAPPED (P-18): what does not fit takes its short form where one exists, and what still does not fit is
   left out from the end. Measured after paint, in ONE place, without touching what already fits (a write only where the
   state changes, so the watcher below is never woken by it). */
const JB_FIT_ROWS = '.jb-ways:not([hidden]):not(.is-home), #ig-dock [data-ig-chips]';
function jamboShortOf(b){
  const k = b.getAttribute('data-jb-way') || b.getAttribute('data-ca-chip') || b.getAttribute('data-jb-key') || '';
  if (!k) return '';
  const full = String(b.getAttribute('data-jb-full') || b.textContent || '').trim();
  for (const key of ['jb_short_' + k, 'ca_w_' + k]){
    const w = _jbT(key);
    if (w && w !== key && w.length < full.length) return jbWayCap(w);
  }
  return '';
}
let _jbFitCanvas = null;
function jamboTextW(text, font){
  try { _jbFitCanvas = _jbFitCanvas || document.createElement('canvas'); const g = _jbFitCanvas.getContext('2d'); g.font = font; return g.measureText(text).width; } catch (_){ globalThis.hatiQuiet?.('components:jamboTextW', _); return text.length * 7; }
}
function jamboWaysFitOne(row){
  const btns = [...row.querySelectorAll(':scope > button')].filter(b => b.classList.contains('is-fit-off') || getComputedStyle(b).display !== 'none'); if (!btns.length) return;
  const cs = getComputedStyle(row); if (cs.display === 'none') return;
  const gap = parseFloat(cs.columnGap) || 0;
  let avail;
  const door = row.classList.contains('is-in-door') ? row.closest('.jb-door') : null;
  if (door){
    const dc = getComputedStyle(door), dg = parseFloat(dc.columnGap) || 0;
    let others = 0, n = 0;
    [...door.children].forEach(ch => { if (ch === row || ch.classList.contains('jb-door-sp') || ch.hidden || getComputedStyle(ch).display === 'none') return; others += ch.getBoundingClientRect().width; n++; });
    avail = door.clientWidth - (parseFloat(dc.paddingLeft) || 0) - (parseFloat(dc.paddingRight) || 0) - others - dg * (n + 1) - (parseFloat(cs.marginRight) || 0) - (parseFloat(cs.marginLeft) || 0);
  } else avail = row.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  if (!(avail > 0)) return;
  const fontOf = b => { const bf = getComputedStyle(b); return [bf.fontStyle, bf.fontWeight, bf.fontSize, bf.fontFamily].join(' '); };
  const full = b => String(b.getAttribute('data-jb-full') || b.textContent || '').trim();
  const extra = b => { const bs = getComputedStyle(b); return (parseFloat(bs.paddingLeft) || 0) + (parseFloat(bs.paddingRight) || 0) + (parseFloat(bs.borderLeftWidth) || 0) + (parseFloat(bs.borderRightWidth) || 0) + 1; };
  const wOf = (b, t) => jamboTextW(t, fontOf(b)) + extra(b);
  const sum = list => list.reduce((a, x) => a + x.w, 0) + gap * Math.max(0, list.length - 1);
  let plan = btns.map(b => ({ b, t: full(b), w: wOf(b, full(b)) }));
  if (sum(plan) > avail) plan = plan.map(x => { const s = jamboShortOf(x.b); return s ? { b: x.b, t: s, w: wOf(x.b, s) } : x; });
  let shown = plan.length;
  while (shown > 0 && sum(plan.slice(0, shown)) > avail) shown--;
  plan.forEach((x, i) => {
    const now = String(x.b.textContent || '').trim();
    if (now !== x.t){ if (!x.b.hasAttribute('data-jb-full')) x.b.setAttribute('data-jb-full', now); x.b.textContent = x.t; }
    if (x.t === full(x.b) && x.b.hasAttribute('data-jb-full') && x.t === x.b.getAttribute('data-jb-full')) x.b.removeAttribute('data-jb-full');
    const off = i >= shown;
    if (x.b.classList.contains('is-fit-off') !== off) x.b.classList.toggle('is-fit-off', off);
  });
}
function jamboWaysFit(){
  if (typeof document === 'undefined') return;
  const S0 = jamboWaysFit._rows || (jamboWaysFit._rows = (typeof WeakSet === 'function') ? new WeakSet() : null);
  document.querySelectorAll(JB_FIT_ROWS).forEach(r => {
    try { jamboWaysFitOne(r); } catch (_){ globalThis.hatiQuiet?.('components:jamboWaysFit', _); /* a convenience */ }
    /* a row that comes into sight later (its line unhidden, a face turned) or changes width is fitted then */
    if (S0 && !S0.has(r) && typeof ResizeObserver === 'function'){ S0.add(r); let lw = -1; new ResizeObserver(() => { const w = r.clientWidth; if (w === lw) return; lw = w; jamboWaysQueue(); }).observe(r); }
  });
  /* a panel's width changes (its slider, a face): fitted again */
  if (typeof ResizeObserver === 'function'){
    const S = jamboWaysFit._seen || (jamboWaysFit._seen = new WeakSet());
    JB_WAY_FEET.concat(['#ig-dock', '#app-shell .ins-panel', '.st-cr .st-side']).forEach(sel => document.querySelectorAll(sel).forEach(el => {
      if (S.has(el)) return; S.add(el);
      let last = -1;
      new ResizeObserver(() => { const w = el.clientWidth; if (w === last) return; last = w; jamboWaysQueue(); }).observe(el);
    }));
  }
}
/* a face's own links above Jambo's box (as drawn: Before you sign's "dossier · clauses · history"), kept while `forSel` stands */
function jamboOwnWays(footSel, html, forSel){
  if (typeof document === 'undefined') return;
  const foot = document.querySelector(footSel); if (!foot) return;
  const prev = foot.previousElementSibling; if (prev && prev.classList && prev.classList.contains('jb-ways')) prev.remove();
  /* an empty row is held too (a face drawn with no links above its box keeps the page's away) */
  if (html != null) foot.insertAdjacentHTML('beforebegin', `<nav class="jb-ways is-above-foot is-own" data-jb-ways="own" data-own-for="${esc(forSel || '')}"${html ? '' : ' hidden'}>${html}</nav>`);
}
/* THE CONTRACT ON THE PAPER GOES WITH A DOOR'S PRESS (owner, 13 Nov 2026: "fix the broken fill in link above Jambo's
   box"): a door that acts on a contract (fill in, redline) was handed none and threw on null */
function jamboWayCid(){
  const pc = (typeof window.pdOnPaper === 'function' && window.pdOnPaper() && typeof window.pdContract === 'function') ? window.pdContract() : null;
  return pc ? pc.id : null;
}
/* ---- TABS NEVER SQUEEZE (owner, 1 Dec 2026: "I see many websites where even if you are in a smaller screen, the buttons
   are never squeezed … why doesn't HaTi have that?") ----
   A row of tabs beside a paper (the Dossier's, the editor's copy) keeps each tab at a comfortable width — its words plus
   TABS_FIT_PAD each side. Where they do not all fit, the last tabs fold into one "More ▾" at the row's end (never the
   open tab, never the first); its menu presses the folded tab's own button, so every door is the one it was. Fitted in
   the same moments as the links line (after a repaint, a resize, a panel's width) through jamboWaysQueue. */
const TABS_FIT_ROWS = '#ig-dock > .igd-head[data-pd-head="paper"], #clause-editor.is-tabbed .ce-dtabs';
const TABS_FIT_PAD = 10;
const TABS_FOLD_FIRST = ['[data-pd-ed-tab], [data-ce-dtab="ed"]', '[data-pd-tab="plan"], [data-ce-dtab="plan"]'];
function tabsContentW(tab){
  let w = 0; const kids = [...tab.children].filter(k => k.offsetParent !== null || getComputedStyle(k).display !== 'none');
  kids.forEach(k => { w += k.getBoundingClientRect().width; });
  const gap = parseFloat(getComputedStyle(tab).columnGap) || 0;
  return w + Math.max(0, kids.length - 1) * gap;
}
/* what the row holds and how wide it is: a fit that finds the same need not move a thing (so its own moves end the loop) */
function tabsSigOf(row){
  const all = [...row.querySelectorAll(':scope > .pd-tab:not([data-tabs-more]), :scope > .tabs-fold > .pd-tab')];
  return Math.round(row.clientWidth) + '|' + all.map(t => (t.classList.contains('on') ? '*' : '') + t.textContent.replace(/\s+/g, ' ').trim()).join('/');
}
function tabsFitOne(row){
  const sig = tabsSigOf(row);
  if (row._tabsSig === sig) return;
  /* put the row back whole first: a wider panel unfolds what it folded */
  const hold = row.querySelector(':scope > .tabs-fold');
  if (hold) [...hold.children].forEach(t => row.insertBefore(t, hold));
  row.querySelectorAll(':scope > [data-tabs-more], :scope > .tabs-fold').forEach(n => n.remove());
  /* …each tab in its own place: the order the row was drawn in, kept on the tab (a fresh row is numbered afresh) */
  const all = [...row.querySelectorAll(':scope > .pd-tab')];
  if (all.some(t => !t.hasAttribute('data-tabs-i'))) all.forEach((t, i) => t.setAttribute('data-tabs-i', String(i)));
  else { const anchor = all[all.length - 1].nextSibling;
    all.slice().sort((x, y) => Number(x.getAttribute('data-tabs-i')) - Number(y.getAttribute('data-tabs-i'))).forEach(t => row.insertBefore(t, anchor)); }
  tabsMenuShut();
  const tabs = () => [...row.querySelectorAll(':scope > .pd-tab')].filter(t => !t.hidden);
  const fits = () => { const L = tabs(); if (L.length < 2) return true;
    if (row.scrollWidth > row.clientWidth + 1) return false;
    /* the editor's copy is drawn tight on purpose (its own 7px): there only a real overflow folds */
    const pad = row.classList.contains('ce-dtabs') ? 0 : TABS_FIT_PAD;
    /* More itself is sized to its own words (flex:0 0 auto), never asked for the tabs' room */
    return L.every(t => t.hasAttribute('data-tabs-more') || t.getBoundingClientRect().width + 0.5 >= tabsContentW(t) + 2 * pad); };
  if (!row.offsetParent || fits()){ row._tabsSig = tabsSigOf(row); return; }
  const more = document.createElement('button');
  more.type = 'button'; more.className = 'pd-tab pd-tab-more'; more.setAttribute('data-tabs-more', '');
  more.setAttribute('aria-haspopup', 'menu'); more.setAttribute('aria-expanded', 'false');
  /* a drawn chevron, never a typed ▾ (DRAWN ICONS ONLY, compact-ladder-verify 8a) */
  more.innerHTML = `<span class="pd-tab-w">${esc(i18t('tabs_more'))}</span>${icon('chevD', 'w-3 h-3')}`;
  const fold = document.createElement('span'); fold.className = 'tabs-fold'; fold.hidden = true;
  const L0 = tabs(); L0[L0.length - 1].after(more); more.after(fold);
  for (let guard = 0; guard < 12 && !fits(); guard++){
    const L = tabs().filter(t => t !== more);
    /* never the open tab, the first, nor a face's way back (the Dossier beside Before you sign / Amend, data-pd-back) */
    const free = L.slice(1).filter(t => !t.classList.contains('on') && t.getAttribute('aria-selected') !== 'true' && !t.hasAttribute('data-pd-back'));
    /* the tabs used least go first (TABS_FOLD_FIRST: the Editor, then the Plan), then from the row's end */
    const cand = TABS_FOLD_FIRST.map(sel => free.find(t => t.matches(sel))).find(Boolean) || free.reverse()[0];
    if (!cand) break;
    fold.insertBefore(cand, fold.firstChild);
  }
  if (!fold.children.length){ more.remove(); fold.remove(); }
  else if ([...fold.children].some(t => t.querySelector('.pd-tab-n'))) more.classList.add('has-n');
  row._tabsSig = tabsSigOf(row);
}
function tabsFitAll(){
  if (typeof document === 'undefined') return;
  document.querySelectorAll(TABS_FIT_ROWS).forEach(r => { r.setAttribute('data-tabs-fit', ''); try { tabsFitOne(r); } catch (_){ globalThis.hatiQuiet?.('components:tabsFitAll', _); /* a convenience */ } });
}
function tabsMenuShut(){ document.querySelectorAll('#tabs-more-menu').forEach(m => m.remove()); document.querySelectorAll('[data-tabs-more][aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')); }
function tabsMenuOpen(more){
  const fold = more.nextElementSibling && more.nextElementSibling.classList.contains('tabs-fold') ? more.nextElementSibling : null; if (!fold) return;
  const items = [...fold.children];
  const m = document.createElement('div'); m.id = 'tabs-more-menu'; m.className = 'tabs-more-menu'; m.setAttribute('role', 'menu');
  m.innerHTML = items.map((t, i) => { const w = t.querySelector('.pd-tab-w'), n = t.querySelector('.pd-tab-n');
    return `<button type="button" role="menuitem" data-tabs-pick="${i}"${t.getAttribute('aria-disabled') === 'true' ? ' aria-disabled="true"' : ''} title="${esc(t.getAttribute('title') || '')}"><span>${esc((w ? w.textContent : t.textContent).trim())}</span>${n ? `<b>${esc(n.textContent.trim())}</b>` : ''}</button>`; }).join('');
  document.body.appendChild(m);
  const r = more.getBoundingClientRect(), mw = m.offsetWidth;
  m.style.top = Math.round(r.bottom + 6) + 'px';
  m.style.left = Math.round(Math.max(8, Math.min(r.right - mw, window.innerWidth - mw - 8))) + 'px';
  more.setAttribute('aria-expanded', 'true');
  m._fold = fold;
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const more = t.closest('[data-tabs-more]');
    /* press it again and it closes; another press anywhere closes it */
    if (more){ e.preventDefault(); e.stopPropagation(); const open = more.getAttribute('aria-expanded') === 'true'; tabsMenuShut(); if (!open) tabsMenuOpen(more); return; }
    const pick = t.closest('[data-tabs-pick]');
    if (pick){ e.preventDefault(); const m = pick.closest('#tabs-more-menu'), fold = m && m._fold, src = fold && fold.children[Number(pick.getAttribute('data-tabs-pick'))];
      tabsMenuShut(); if (src) src.click(); return; }
    if (!t.closest('#tabs-more-menu')) tabsMenuShut();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('tabs-more-menu')) tabsMenuShut(); });
}
let _jbWaysQueued = false;
function jamboWaysQueue(){ if (_jbWaysQueued) return; _jbWaysQueued = true; const run = () => { _jbWaysQueued = false; try { jamboWaysSync(); } catch (_){ /* a convenience */ } try { jamboWaysFit(); } catch (_){ globalThis.hatiQuiet?.('components:run (1)', _); /* a convenience */ } try { tabsFitAll(); } catch (_){ globalThis.hatiQuiet?.('components:run (2)', _); /* a convenience */ } };
  /* its own small task after the repaint, never inside the frame that drew it (home-speed-verify: a switch's freeze) */
  setTimeout(run, 0); }
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  /* a door's press: the one mover */
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-jb-way]'); if (!b) return;
    if (typeof window.caGo === 'function') window.caGo({ kind: 'go', place: b.getAttribute('data-jb-way'), cid: jamboWayCid() });
  });
  /* P-18: a carried press presses the row's own button (its listeners stay where its builder bound them) */
  document.addEventListener('click', e => {
    const cb = e.target && e.target.closest && e.target.closest('[data-jb-carry]'); if (!cb) return;
    const row = jamboCarryRow(cb), src = row && [...row.querySelectorAll('button')].filter(x => !x.hidden)[Number(cb.getAttribute('data-jb-carry'))];
    if (src) src.click();
  });
  /* kept in step with the page: any repaint queues one sync (bound once, at load) */
  if (typeof MutationObserver === 'function'){
    const start = () => { if (!document.body) return; new MutationObserver(muts => { for (const m of muts){ if (m.target && m.target.closest && m.target.closest('.jb-ways, [data-ig-chips], #tabs-more-menu')) continue; jamboWaysQueue(); return; } }).observe(document.body, { childList: true, subtree: true }); jamboWaysQueue(); };
    /* the window's size changes: fitted again */
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('resize', () => jamboWaysQueue());
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
}
Object.assign(window,{ jamboWayShutWhy,JB_SEND_ICON,jamboSendHtml,jamboCardHtml,jamboAddFile,jamboCardGrow});
Object.assign(window,{JB_WAY_FEET,jamboRemoteBtnHtml,jamboWaysHere,jamboWaysHtml,jamboWaysSync,jamboWayWord,jamboOwnWays,jamboWaysCarry,jamboCarryRow,jamboWaysFit,jamboWaysFitOne,jamboShortOf,JB_FIT_ROWS});
Object.assign(window,{TABS_FIT_ROWS,TABS_FIT_PAD,TABS_FOLD_FIRST,tabsFitAll,tabsFitOne,tabsMenuOpen,tabsMenuShut,tabsSigOf,tabsContentW});

/* ═══ THE SLIDER — ONE DIVIDER BESIDE EVERY JAMBO PANEL (owner, 19 Oct 2026:
   "all the new jambo panels do not have a slider like in the redline page.
   They should all have one.") ═════════════════════════════════════════════
   Home's divider (27 Sep 2026, the Document tab's and the Negotiate page's
   handle) made into the ONE builder and the ONE wiring every Jambo side panel
   is a client of: Home on every face (igFitSplit), the panel beside the lists
   and Import (jlFrame) and Settings (stSideHtml). THE CLOTHES FOLLOW THE
   BUILDER: one look (.ig-resizer in index.html), one drag, one clamp.
   · THE GRIP: a 14px press strip lying WHOLLY ON THE PANEL'S SIDE of the seam
     (Young, 6 Oct 2026: the page's own scrollbar beside it stays pressable),
     a 4px × 72px grip in the quiet grey, the accent under the pointer, while
     dragging and on keyboard focus, amber at a floor ([data-at-limit]).
   · THE DRAG follows the POINTER'S POSITION, never the distance travelled,
     with the grab offset kept so the handle does not jump under the finger
     (the strip's left edge is the seam); pointerup AND pointercancel let go —
     Safari may cancel a drag (a system swipe, a second finger).
   · THE KEYS: ArrowLeft widens the panel, ArrowRight narrows it, a step of
     max(8px, 2%); Home, Enter and a double-click put the resting width back
     and forget the choice.
   · THE FLOORS WIN: the panel keeps `min`, the page beside it `restMin`.
   · WHAT IS STORED is the panel's WIDTH, in this browser, under the host's
     own key; nothing stored = nobody has chosen, which is what lets the
     resting place be a width (`w0`) — the panel's own, on every monitor.
   A HOST says where its panel stands, read live at every call:
     { key, w0 (a width, or a function giving one), min, restMin, foldedW,
       avail() the room the page and the panel share, edge() the panel's far
       edge on screen, folded(), off() (stacked, hidden, not drawn),
       apply(w) the ONE writer of the width, place(rez, w)?, dragging(on)?,
       settle()? once a width has settled, pref()?/save(w)? where a host keeps
       its store its own way, resize()? its window-resize answer (bound once) }
   Story: MAP-HISTORY "THE SLIDER ON EVERY JAMBO PANEL". */
const SPLIT_GRIP = 14;
function splitHtml(o = {}){
  const label = (typeof i18t === 'function') ? i18t(o.label || 'int_drag_width') : (o.label || '');
  return `<div id="${esc(o.id || '')}" class="ig-resizer${o.cls ? ' ' + esc(o.cls) : ''}" role="separator" aria-orientation="vertical" tabindex="0" aria-valuemin="${Math.round(Number(o.min) || 0)}" aria-label="${esc(label)}" title="${esc(label)}"${o.hidden ? ' hidden' : ''}><span></span></div>`;
}
/* the reader's stored width, or null; a browser that keeps nothing keeps nothing */
function splitPref(key){
  try { const v = Number(localStorage.getItem(key)); if (v > 0 && isFinite(v)) return Math.round(v); } catch (_){ globalThis.hatiQuiet?.('components:splitPref', _); return null; }
  return null;
}
function splitSave(key, w){
  try { if (w == null) localStorage.removeItem(key); else localStorage.setItem(key, String(Math.round(w))); } catch (_){ globalThis.hatiQuiet?.('components:splitSave', _);}
}
const splitRest = h => Number(typeof h.w0 === 'function' ? h.w0() : h.w0) || h.min || 0;
/* The width the panel takes in a room `avail` wide: the reader's choice or
   the resting width, clamped by both floors. Pure, so a stage can ask it. */
/* how much of the page stays in sight at the panel's widest: the page's own
   floor where the panel squeezes; where it slides over, the same strip on every
   page (SPLIT_PEEK, Home's own IG_LEFT_MIN), so a list whose table is wider
   than the mark slides under the panel like the paper does */
const SPLIT_PEEK = 420;
const splitKeep = h => (h.over === false) ? h.restMin : Math.min(Number(h.restMin) || 0, SPLIT_PEEK);
function splitClamp(want, avail, h){
  let w = Number(want) || splitRest(h);
  const keep = splitKeep(h);
  if (avail > 0){
    if (avail >= keep + h.min) w = Math.min(Math.max(w, h.min), avail - keep);
    else w = Math.max(h.min, Math.min(w, avail));
  } else w = Math.max(w, h.min);
  return Math.round(w);
}
/* PAST THE MARK THE PANEL SLIDES OVER (owner, 24 Oct 2026, over the
   signing page on the iPad: "when you slide the side panel leftwards, it does
   not squeeze the page but rather at some point begins to slide over the
   paper. All pages should do the same starting the marker where the signing
   page side panel begins to do overlay"). The signing copy keeps its A4 sheet
   whole (794px and its gutters), so once its column is narrower than that the
   panel covers the paper instead of squeezing it. Every panel now does the
   same at the same mark: the page beside it narrows until it is SPLIT_OVER_AT
   wide, then holds still and the panel's further width lies OVER it. A
   window too small to give the page the mark at the panel's resting width
   holds the page where the resting width leaves it (nothing slides over at
   rest), and the page's own floor (restMin) still wins. The host is told the
   width that lies over the page, `apply(w, over)`; one with `over: false`
   squeezes as before. Story: MAP-HISTORY "THE SLIDER ON EVERY JAMBO PANEL". */
const SPLIT_OVER_AT = 880;
function splitOver(w, avail, h){
  if (!h || h.over === false || !(avail > 0)) return 0;
  /* a host whose room starts right of the page's own left edge (Settings' board, inside its padding) says where
     the mark falls in ITS room (`overAt`), so the panel starts to slide over at the same spot on the screen as
     the lists' (owner, 28 Oct 2026: "make Customers and Settings match contacts") */
  const at = (typeof h.overAt === 'function') ? (Number(h.overAt()) || SPLIT_OVER_AT) : SPLIT_OVER_AT;
  const hold = Math.max(Number(h.restMin) || 0, Math.min(at, avail - splitRest(h)));
  return Math.max(0, Math.round(hold - (avail - w)));
}
const _splitPrefOf = h => (typeof h.pref === 'function') ? h.pref() : splitPref(h.key);
const _splitSaveOf = (h, w) => { if (typeof h.save === 'function') h.save(w); else splitSave(h.key, w); };
function splitWidth(h){
  if (h.folded()) return h.foldedW;
  return splitClamp(_splitPrefOf(h) ?? splitRest(h), h.avail(), h);
}
/* THE ONE LAYOUT PASS: the host writes the width, the grip is shown at the
   seam or stood down, its floors marked. Every door asks this and nothing
   else writes the width. */
function splitFit(rez, h){
  const w = splitWidth(h);
  const avail = h.avail();
  const over = h.folded() ? 0 : splitOver(w, avail, h);
  h.apply(w, over);
  if (rez){ if (over) rez.setAttribute('data-over', String(over)); else rez.removeAttribute('data-over'); }
  if (!rez) return w;
  if (h.folded() || (typeof h.off === 'function' && h.off()) || !(avail > 0)){ rez.hidden = true; return w; }
  rez.hidden = false;
  if (typeof h.place === 'function') h.place(rez, w);
  const keep = splitKeep(h), atMin = w <= h.min, atMax = avail >= keep + h.min && w >= avail - keep;
  if (atMin || atMax) rez.setAttribute('data-at-limit', atMin ? 'min' : 'max'); else rez.removeAttribute('data-at-limit');
  rez.setAttribute('aria-valuenow', String(w));
  return w;
}
/* THE ONE WIRING, bound once per grip element (a page drawn again draws a
   new grip, and it is bound in its turn) */
function splitWire(rez, h){
  if (!rez) return;
  splitFit(rez, h);
  if (rez.dataset.splitBound) return;
  rez.dataset.splitBound = '1';
  let grabDx = 0;
  const settle = () => { if (typeof h.settle === 'function') h.settle(); };
  const widthAt = x => splitClamp(h.edge() - (x + grabDx), h.avail(), h);
  const onMove = e => { const x = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX; _splitSaveOf(h, widthAt(x)); splitFit(rez, h); };
  const onUp = () => { delete rez.dataset.drag; if (typeof h.dragging === 'function') h.dragging(false);
    document.body.style.cursor = ''; document.body.style.userSelect = '';
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
    settle(); };
  rez.addEventListener('pointerdown', e => { e.preventDefault(); rez.dataset.drag = '1';
    /* the strip's LEFT edge is the seam (it lies on the panel's side) */
    /* measured from the SEAM itself (the edge less the width in force), never the strip's drawn box: a strip shifted by
       a transform (#ig-resizer's -7px) made the panel jump by the shift at the first move (#762) */
    let seam = null; try { seam = h.edge() - splitWidth(h); } catch (_){ globalThis.hatiQuiet?.('components:splitWire (1)', _); seam = null; }
    const hb = rez.getBoundingClientRect(); grabDx = (Number.isFinite(seam) ? seam : hb.left) - e.clientX;
    /* a width transition would make the handle trail the pointer */
    if (typeof h.dragging === 'function') h.dragging(true);
    document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp); });
  rez.addEventListener('keydown', e => {
    if (e.key === 'Home' || e.key === 'Enter'){ e.preventDefault(); _splitSaveOf(h, null); splitFit(rez, h); settle(); return; }
    const avail = h.avail();
    const step = Math.max(8, Math.round(avail * 0.02));
    const d = e.key === 'ArrowLeft' ? step : e.key === 'ArrowRight' ? -step : 0;   /* left widens the panel */
    if (!d) return;
    e.preventDefault(); _splitSaveOf(h, splitClamp(splitWidth(h) + d, avail, h)); splitFit(rez, h); settle();
  });
  rez.addEventListener('dblclick', () => { _splitSaveOf(h, null); splitFit(rez, h); settle(); });
  if (!h._splitResize && typeof h.resize === 'function' && typeof window !== 'undefined' && window.addEventListener){
    h._splitResize = true; window.addEventListener('resize', () => { try { h.resize(); } catch (_){ globalThis.hatiQuiet?.('components:splitWire (2)', _);} });
  }
}
/* ROOM TO SPREAD (owner, 28 Oct 2026: "this design should be for all pages
   with a list", after People's job title left the grey line for its own
   column; "big screen gets the extra columns, small screen keeps today's
   look"). A list's grey line under its name becomes columns of its own only
   where the list has the room for all of them AND the name its floor
   (SPREAD_NAME_MIN); else today's look, the line under the name. The page
   asks listSpread(seat, cols) at its paint (cols = every column the spread
   shape would draw, {w} fixed or none for the one that takes the rest) and
   marks the table data-spread-seat; ONE observer on the page's scroller
   repaints a page whose answer flipped (a window resized, the panel dragged).
   A spread column is <col data-spread>, never counted in the list's floor
   (jlListMin), so the panel never slides over the list to make room for it.
   jsdom measures nothing: room 0 is today's look. */
const SPREAD_NAME_MIN = 300;   /* owner, 28 Oct 2026: "use the stricter rule" (was 240) */
const SPREAD_PAD = 34;
const _spread = new Map(), _spreadFlip = new Map();
let _spreadLater = null;
let _spreadObs = null;
/* the list's room: the page's scroller, up to the panel's edge where an open panel stands over it
   (a page whose scroller runs under the panel, or a panel slid over the page, both measure true) */
function listSpreadMeasure(){
  if (typeof document === 'undefined') return { room: 0, panel: false };
  const cs = document.getElementById('content-scroll');
  if (!cs || !(cs.clientWidth > 0)) return { room: 0, panel: false };
  const left = cs.getBoundingClientRect().left;
  let right = left + cs.clientWidth, panel = false;
  /* the list's panel, Jambo's fixed one or a page's own beside the list in its grid */
  for (const p of Array.from(document.querySelectorAll('#content .ins-panel'))){
    if (p.classList.contains('is-folded') || p.closest('[hidden]')) continue;
    const b = p.getBoundingClientRect();
    if (b.width > 0 && b.left > left && b.left < right){ right = b.left; panel = true; }
  }
  return { room: Math.max(0, Math.round(right - left - SPREAD_PAD)), panel };
}
const listSpreadRoom = () => listSpreadMeasure().room;
function listSpreadNeed(cols){
  let fixed = 0, flex = 0;
  (cols || []).forEach(c => { const w = Number(c && c.w) || 0; if (w > 0) fixed += w; else flex++; });
  return fixed + Math.max(1, flex) * SPREAD_NAME_MIN;
}
/* A PAGE THAT DRAWS ITS PANEL AGAIN WITH ITS LIST measures, mid-paint, a room with no panel in it; it
   keeps the room it last measured beside the panel instead (never more than it measures now), or the
   two answers would chase each other, one paint after another */
function listSpread(seat, cols, repaint, roomOf){
  const need = listSpreadNeed(cols);
  const prev = _spread.get(seat);
  let room, panel = false;
  if (typeof roomOf === 'function') room = roomOf();
  else { const m = listSpreadMeasure(); room = m.room; panel = m.panel;
    if (!panel && prev && prev.panel && prev.room > 0 && room > 0){ room = Math.min(room, prev.room); panel = true; } }
  const on = room > 0 && room >= need;
  _spread.set(seat, { need, on, repaint, roomOf, room, panel });
  if (!_spreadObs && typeof ResizeObserver === 'function' && typeof document !== 'undefined'){
    const cs = document.getElementById('content-scroll');
    if (cs){
      let queued = false;
      _spreadObs = new ResizeObserver(() => { if (queued) return; queued = true;
        (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f => setTimeout(f, 16)))(() => { queued = false; listSpreadCheck(); }); });
      _spreadObs.observe(cs);
    }
  }
  return on;
}
/* a page still on screen whose answer flipped draws again, in its own way — once per change of room */
function listSpreadCheck(){
  if (typeof document === 'undefined') return;
  _spread.forEach((v, seat) => {
    const t = document.querySelector(`[data-spread-seat="${String(seat).replace(/"/g, '')}"]`);
    if (!t || t.closest('[hidden]') || typeof v.repaint !== 'function') return;
    let room, panel = false;
    if (typeof v.roomOf === 'function') room = v.roomOf();
    else { const m = listSpreadMeasure(); room = m.room; panel = m.panel; }
    if (!(room > 0)) return;
    v.room = room; v.panel = panel;
    if ((room >= v.need) === v.on) return;
    /* a last net: one page never draws again for this more than once in a breath */
    const now = Date.now(), last = _spreadFlip.get(seat) || 0;
    /* inside the breath, asked again once it is over — never dropped */
    if (now - last < 600){ if (!_spreadLater){ _spreadLater = setTimeout(() => { _spreadLater = null; listSpreadCheck(); }, 620 - (now - last)); } return; }
    _spreadFlip.set(seat, now);
    try { v.repaint(); } catch (_){ globalThis.hatiQuiet?.('components:listSpreadCheck', _);}
  });
}
/* ---- THE LIST'S COLUMNS, ONE RULE ON EVERY LIST (owner, 28 Oct 2026: "there should be a rule that one
   column should never take that much space"; "the side panel overlapping when it is on a laptop";
   "you are not able to adjust the size of your column. This needs to be added"; the ranking and the
   size rules agreed the same day) ----
   listCols(seat, cols, repaint) is asked by a list at its paint. cols in the order drawn, the first the
   NAME (no w); each other column {k, w, rank} — rank says when it steps aside where the room is short,
   the lowest first (none = it always stays), and the grey line's own columns {spread:1} step aside
   first, all together. The answer: the columns drawn, each with its width; the name holds at least
   SPREAD_NAME_MIN and at most LIST_NAME_MAX, the rest of the room shared evenly among the others. A
   reader's own widths (dragged at a head's edge, LIST_COLW_KEY) are kept per list and win, inside each
   column's floor and ceiling; a double press on the edge forgets one. Nothing that steps aside counts
   in the list's floor (jlListMin reads data-floor and data-spread), so at rest the panel never lies
   over a list: the list gives way first. jsdom measures nothing: room 0 draws every column, no spread. */
const LIST_NAME_MAX = 480;
const LIST_COLW_KEY = 'hati.v1.colw.';
const _listFit = new Map();
function listColWidths(seat){
  try { const v = JSON.parse(localStorage.getItem(LIST_COLW_KEY + seat) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (_){ globalThis.hatiQuiet?.('components:listColWidths', _); return {}; }
}
function listColWidthSet(seat, k, w){
  const all = listColWidths(seat);
  if (w == null) delete all[k]; else all[k] = Math.round(w);
  try { if (Object.keys(all).length) localStorage.setItem(LIST_COLW_KEY + seat, JSON.stringify(all)); else localStorage.removeItem(LIST_COLW_KEY + seat); } catch (_){ globalThis.hatiQuiet?.('components:listColWidthSet', _);}
}
const listColMin = c => c && c.name ? 200 : Math.max(48, Math.round((Number(c && c.w0) || 80) * 0.6));
const listColMax = c => c && c.name ? 640 : Math.round((Number(c && c.w0) || 80) * 3);
function listCols(seat, cols, repaint, quiet){
  const mine = listColWidths(seat);
  const all = (cols || []).map((c, i) => {
    const o = Object.assign({}, c, { name: i === 0 || !!c.name, w0: c.w });
    const u = Number(mine[o.k || (o.name ? 'name' : '')]);
    if (u > 0) o.w = Math.min(listColMax(o), Math.max(listColMin(o), u)), o.mine = true;
    return o;
  });
  const name = all[0];
  if (name && !name.k) name.k = 'name';
  const prev = _listFit.get(seat);
  let { room, panel } = listSpreadMeasure();
  if (!panel && prev && prev.panel && prev.room > 0 && room > 0){ room = Math.min(room, prev.room); panel = true; }
  /* A PAGE THAT DRAWS ITS PANEL AGAIN WITH ITS LIST measures mid-paint a panel not yet in its place; the room
     measured once the page stood still (after the last paint, or on a resize or a drag) is the one used while
     the window keeps its width */
  if (prev && prev.settled > 0 && prev.iw === (typeof innerWidth === 'number' ? innerWidth : 0)){ room = prev.settled; panel = !!prev.settledPanel; }
  /* the room the table really has differs from the scroller's by the page's own padding; learnt after a paint */
  const raw = room;
  if (room > 0) room += (_listOff.get(seat) || 0);
  let shown = all.slice();
  const nameNeed = () => (name && name.mine ? name.w : SPREAD_NAME_MIN);
  const need = () => shown.slice(1).reduce((a, c) => a + (Number(c.w) || 0), 0) + nameNeed();
  if (!(room > 0)) shown = shown.filter(c => !c.spread);
  else {
    if (need() > room) shown = shown.filter(c => !c.spread);
    const order = shown.filter(c => !c.name && Number.isFinite(c.rank)).sort((a, b) => a.rank - b.rank);
    while (need() > room && order.length){ const out = order.shift(); shown = shown.filter(c => c !== out); }
  }
  /* the name's ceiling: past it the room is shared evenly among the others */
  if (room > 0 && name && shown.includes(name)){
    const others = shown.slice(1), fixed = others.reduce((a, c) => a + (Number(c.w) || 0), 0);
    const nameW = name.mine ? name.w : Math.min(LIST_NAME_MAX, Math.max(SPREAD_NAME_MIN, room - fixed));
    if (name.mine || room - fixed > LIST_NAME_MAX){
      name.w = nameW;
      const spare = room - fixed - nameW;
      if (spare > 0 && others.length){ const each = Math.floor(spare / others.length); others.forEach(c => { c.w = (Number(c.w) || 0) + each; }); }
    }
  }
  const keys = shown.map(c => c.k);
  _listFit.set(seat, { room: raw, panel, sig: keys.join('|') + '|' + Math.round((name && name.w) || 0), repaint, cols,
    settled: prev && prev.settled, settledPanel: prev && prev.settledPanel, iw: prev && prev.iw });
  if (quiet) return { cols: shown, keys, has: k => keys.includes(k), spread: shown.some(c => c.spread) };
  listColsWatch();
  listColsLearn(seat, raw);
  return { cols: shown, keys, has: k => keys.includes(k), spread: shown.some(c => c.spread) };
}
const _listOff = new Map(), _listZeroOnce = new Set();
/* after the paint: the table's own room against the one measured; a difference is kept for this list and it
   draws once more — never again for the same difference */
function listColsLearn(seat, raw){
  if (typeof requestAnimationFrame !== 'function') return;
  requestAnimationFrame(() => {
    const t = document.querySelector(`[data-list-seat="${String(seat).replace(/"/g, '')}"]`);
    const host = t && t.parentElement; if (!host || t.closest('[hidden]')) return;
    const cs = getComputedStyle(host);
    const real = host.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    if (!(real > 0)) return;
    /* DRAWN WIDER THAN ITS ROOM (#762: measured before the panel beside it had taken its place, the columns were shared
       out over room it never had): it draws once more on the room its own host really has, once per window width */
    { const v0 = _listFit.get(seat), iw0 = typeof innerWidth === 'number' ? innerWidth : 0;
      if (v0 && t.getBoundingClientRect().width > real + 2 && v0.overIw !== iw0 && typeof v0.repaint === 'function'){
        v0.overIw = iw0; v0.settled = Math.max(0, Math.round(real - (_listOff.get(seat) || 0))); v0.settledPanel = true; v0.iw = iw0;
        try { v0.repaint(); } catch (_){ globalThis.hatiQuiet?.('components:listColsLearn (1)', _);} return; } }
    /* drawn before its page was in sight (no room measured): measured now, drawn once more */
    if (!(raw > 0)){
      if (!(listSpreadMeasure().room > 0) || _listZeroOnce.has(seat)) return;
      _listZeroOnce.add(seat);
      const v0 = _listFit.get(seat); if (v0 && typeof v0.repaint === 'function') try { v0.repaint(); } catch (_){ globalThis.hatiQuiet?.('components:listColsLearn (2)', _);}
      return;
    }
    _listZeroOnce.delete(seat);
    /* the difference is the page's own padding, measured against the room as it stands NOW (a panel drawn
       after the list changes the room, not the padding) */
    const fm = listSpreadMeasure(), fresh = fm.room; if (!(fresh > 0)) return;
    const v = _listFit.get(seat); if (!v) return;
    const was = _listOff.get(seat) || 0, off = Math.round(real - fresh);
    if (Math.abs(off - was) > 4) _listOff.set(seat, off);
    const used = raw + was, now = fresh + (_listOff.get(seat) || 0);
    /* the room as the page stands still, kept for its next paint */
    const before = v.settled;
    v.settled = fresh; v.settledPanel = fm.panel; v.iw = typeof innerWidth === 'number' ? innerWidth : 0;
    if (Math.abs(now - used) <= 4 || (before > 0 && Math.abs(before - fresh) <= 4 && Math.abs(off - was) <= 4)) return;
    if (typeof v.repaint === 'function') try { v.repaint(); } catch (_){ globalThis.hatiQuiet?.('components:listColsLearn (3)', _);}
  });
}
let _listFitObs = null;
let _listFitObsOn = null;
function listColsWatch(){
  if (typeof ResizeObserver !== 'function' || typeof document === 'undefined') return;
  const cs = document.getElementById('content-scroll'); if (!cs) return;
  /* the page's scroller can be built again: the watch follows the one on screen, or a panel taking its room is never seen (#762) */
  if (_listFitObs){ if (_listFitObsOn !== cs){ _listFitObs.disconnect(); _listFitObs.observe(cs); _listFitObsOn = cs; } return; }
  let queued = false;
  _listFitObs = new ResizeObserver(() => { if (queued) return; queued = true;
    (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f => setTimeout(f, 16)))(() => { queued = false; listColsCheck(); }); });
  _listFitObs.observe(cs); _listFitObsOn = cs;
}
/* a list still on screen whose columns would change draws again (a window resized, the panel dragged);
   the same breath's net as the spread's: asked again after it, never dropped */
let _listFitLater = null;
const _listFitFlip = new Map();
function listColsCheck(){
  if (typeof document === 'undefined') return;
  _listFit.forEach((v, seat) => {
    const t = document.querySelector(`[data-list-seat="${String(seat).replace(/"/g, '')}"]`);
    if (!t || t.closest('[hidden]') || typeof v.repaint !== 'function') return;
    const m = listSpreadMeasure(); if (!(m.room > 0)) return;
    const was = v.sig, iw = typeof innerWidth === 'number' ? innerWidth : 0;
    const before = Object.assign({}, v, { room: m.room, panel: m.panel, settled: m.room, settledPanel: m.panel, iw });
    _listFit.set(seat, Object.assign({}, before));
    listCols(seat, v.cols, v.repaint, true);
    const now = (_listFit.get(seat) || {}).sig;
    _listFit.set(seat, before);
    if (now === was) return;
    const t0 = Date.now(), last = _listFitFlip.get(seat) || 0;
    if (t0 - last < 600){ if (!_listFitLater) _listFitLater = setTimeout(() => { _listFitLater = null; listColsCheck(); }, 620 - (t0 - last)); return; }
    _listFitFlip.set(seat, t0);
    try { v.repaint(); } catch (_){ globalThis.hatiQuiet?.('components:listColsCheck', _);}
  });
}
/* the drawing: a <col> per column (its key, its width; data-floor on the name, data-spread on one that
   steps aside), and the grip at a head's right edge */
/* `floor` (the new look's lists, #762): a column that always stands counts its own width in the list's floor, never
   the share of the spare room it was given, or the floor would grow with the room and the panel slide over the list */
const listColTag = (c, floor) => `<col data-k="${esc(String(c.k || ''))}"${c.w ? ` style="width:${Math.round(c.w)}px"` : ''}${c.name ? ` data-floor="${SPREAD_NAME_MIN}"` : (c.spread || Number.isFinite(c.rank)) ? ' data-spread' : (floor && Number(c.w0) > 0) ? ` data-floor="${Math.round(Number(c.mine ? c.w : c.w0))}"` : ''}>`;
const listGripHtml = (seat, k) => `<span class="lc-grip" data-lc-grip="${esc(String(seat))}" data-lc-k="${esc(String(k || ''))}" role="separator" aria-orientation="vertical" title="${esc(typeof i18t === 'function' ? i18t('list_col_grip') : 'Drag to widen; double-press to reset')}"></span>`;
/* THE GRIP: one listener on the document, bound at load; the column under the press is read at press time */
const LIST_GRIP_CSS = '.lc-grip{position:absolute;top:0;right:0;width:9px;height:100%;cursor:col-resize;z-index:2;touch-action:none}'
  + '.lc-grip::after{content:"";position:absolute;top:25%;bottom:25%;right:0;width:1px;background:transparent}'
  + 'th:hover>.lc-grip::after,.lc-grip.is-drag::after{background:var(--rule-strong,#c9c9cf)}'
  + 'th:has(>.lc-grip){position:relative}';
if (typeof document !== 'undefined' && document.head && !document.getElementById('lc-grip-css')){
  const st = document.createElement('style'); st.id = 'lc-grip-css'; st.textContent = LIST_GRIP_CSS; document.head.appendChild(st);
}
if (typeof document !== 'undefined' && document.addEventListener){
  document.addEventListener('pointerdown', e => {
    const g = e.target && e.target.closest && e.target.closest('.lc-grip'); if (!g) return;
    const seat = g.getAttribute('data-lc-grip'), k = g.getAttribute('data-lc-k');
    const tbl = g.closest('table'), col = tbl && tbl.querySelector(`col[data-k="${(window.CSS && CSS.escape) ? CSS.escape(k) : k}"]`);
    const th = g.closest('th'); if (!th) return;
    e.preventDefault(); e.stopPropagation();
    const x0 = e.clientX, w0 = th.getBoundingClientRect().width;
    const v = _listFit.get(seat), def = v && (v.cols || []).find((c, i) => (c.k || (i === 0 ? 'name' : '')) === k);
    const spec = def ? Object.assign({}, def, { w0: def.w, name: (v.cols || []).indexOf(def) === 0 }) : { w0: w0 };
    let w = w0; g.classList.add('is-drag'); document.body.style.cursor = 'col-resize';
    const move = ev => { w = Math.min(listColMax(spec), Math.max(listColMin(spec), w0 + (ev.clientX - x0))); if (col) col.style.width = Math.round(w) + 'px'; };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      g.classList.remove('is-drag'); document.body.style.cursor = '';
      if (Math.abs(w - w0) >= 2){ listColWidthSet(seat, k, w); if (v && typeof v.repaint === 'function') try { v.repaint(); } catch (_){ globalThis.hatiQuiet?.('components:up', _);} } };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }, true);
  document.addEventListener('dblclick', e => {
    const g = e.target && e.target.closest && e.target.closest('.lc-grip'); if (!g) return;
    e.preventDefault(); e.stopPropagation();
    const seat = g.getAttribute('data-lc-grip'), k = g.getAttribute('data-lc-k');
    listColWidthSet(seat, k, null);
    const v = _listFit.get(seat); if (v && typeof v.repaint === 'function') try { v.repaint(); } catch (_){ globalThis.hatiQuiet?.('components:load (2)', _);}
  }, true);
  /* a press on the grip is not a press on the head (a sort) */
  document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('.lc-grip')){ e.preventDefault(); e.stopPropagation(); } }, true);
}
/* the <col> of a column: its width, and data-spread where it is one of the spread ones */
const listColHtml = c => `<col${c && c.w ? ` style="width:${c.w}px"` : ''}${c && c.spread ? ' data-spread' : ''}>`;
Object.assign(window,{LIST_NAME_MAX,LIST_COLW_KEY,listColWidths,listColWidthSet,listColMin,listColMax,listCols,listColsCheck,listColTag,listGripHtml,SPREAD_NAME_MIN,SPREAD_PAD,listSpreadMeasure,listSpreadRoom,listSpreadNeed,listSpread,listSpreadCheck,listColHtml});
Object.assign(window,{SPLIT_GRIP,SPLIT_OVER_AT,SPLIT_PEEK,splitKeep,splitOver,splitHtml,splitPref,splitSave,splitClamp,splitWidth,splitFit,splitWire});

/* ════ ONE GLIDE FOR LISTS (owner, 22 Oct 2026, the motion plan step 3) ════
   A list drawn again after a press (a card accepted moves to its pile) used
   to jump. Its rows now GLIDE from where they were to where they are: each
   row's place is read before the repaint (by its key) and, after it, the row
   is sent back there with a transform and let go — the browser's own motion
   on the compositor, never a layout property. A row that is new fades in. The
   Board's chart glide (hbGlideTake/hbGlidePlay) is the same idea for SVG
   pieces. Nothing moves for a reader who asked for less motion. */
const LIST_GLIDE_MS = 240;
const LIST_GLIDE_EASE = 'cubic-bezier(.2,.7,.3,1)';   /* --ease */
function listGlideOff(){ try { return typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_){ globalThis.hatiQuiet?.('components:listGlideOff', _); return true; } }
function listGlideTake(scope, sel, attr){
  if (typeof document === 'undefined' || listGlideOff()) return null;
  const host = typeof scope === 'string' ? document.querySelector(scope) : scope; if (!host) return null;
  const was = new Map();
  host.querySelectorAll(sel).forEach(el => { const k = el.getAttribute(attr); if (k == null || !el.getClientRects().length) return;
    const r = el.getBoundingClientRect(); was.set(k, { x: r.left, y: r.top }); });
  return was.size ? was : null;
}
function listGlidePlay(scope, sel, attr, was){
  if (!was || typeof document === 'undefined') return 0;
  const host = typeof scope === 'string' ? document.querySelector(scope) : scope; if (!host) return 0;
  let n = 0;
  host.querySelectorAll(sel).forEach(el => {
    if (typeof el.animate !== 'function' || !el.getClientRects().length) return;
    const k = el.getAttribute(attr), o = was.get(k), r = el.getBoundingClientRect();
    if (!o){ el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: LIST_GLIDE_MS, easing: LIST_GLIDE_EASE }); n++; return; }
    const dx = Math.round(o.x - r.left), dy = Math.round(o.y - r.top);
    if (!dx && !dy) return;
    el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: LIST_GLIDE_MS, easing: LIST_GLIDE_EASE }); n++;
  });
  return n;
}
/* the one way a repaint is wrapped: read, repaint, glide (a repaint that
   answers later glides when it lands) */
function listGlideAround(scope, sel, attr, paint){
  const was = listGlideTake(scope, sel, attr);
  const out = paint();
  if (out && typeof out.then === 'function') return out.then(v => { listGlidePlay(scope, sel, attr, was); return v; });
  listGlidePlay(scope, sel, attr, was);
  return out;
}
/* A QUESTION ASKED WHILE JAMBO IS STILL ANSWERING WAITS ITS TURN (owner,
   22 Oct 2026: "fix the bug where Jambo drops questions while busy"). Every
   Jambo box that would have taken nothing hands the words here: they leave the
   box, a transient line says they are next, and they are asked through the
   same door, in order, the moment that host is free. Nothing is stored. */
const JB_LATER_TICK = 200;
const _jbLater = [];
function jamboAskLater(q, busy, run){
  const w = String(q == null ? '' : q).trim();
  if (!w || typeof busy !== 'function' || typeof run !== 'function') return false;
  _jbLater.push({ q: w, busy, run });
  if (typeof window.toast === 'function') window.toast(window.i18t ? window.i18t('jb_ask_later') : 'Jambo will answer that next.', 'ok');
  if (_jbLater.length === 1) setTimeout(jamboLaterTick, JB_LATER_TICK);
  return true;
}
function jamboLaterTick(){
  const h = _jbLater[0]; if (!h) return;
  let b = false; try { b = !!h.busy(); } catch (_){ globalThis.hatiQuiet?.('components:jamboLaterTick (1)', _); b = false; }
  if (b){ setTimeout(jamboLaterTick, JB_LATER_TICK); return; }
  _jbLater.shift();
  try { h.run(h.q); } catch (_){ globalThis.hatiQuiet?.('components:jamboLaterTick (2)', _); /* the host says its own failures */ }
  if (_jbLater.length) setTimeout(jamboLaterTick, JB_LATER_TICK);
}
function jamboLaterCount(){ return _jbLater.length; }
Object.assign(window,{JB_LATER_TICK,jamboAskLater,jamboLaterTick,jamboLaterCount});

Object.assign(window,{LIST_GLIDE_MS,LIST_GLIDE_EASE,listGlideOff,listGlideTake,listGlidePlay,listGlideAround});

/* ════ A PANEL'S FACE CHANGES AT ONCE (owner, 12 Nov 2026: "why can the old tabs
   [not] be deleted across the platform to avoid this?"; REVERSES the "Crossfade"
   pick of 22 Oct 2026) ════
   The crossfade laid a copy of the going face over the panel and faded it out
   while the new face faded in from nothing. The copy carried no ids and sat
   outside the panel, so none of the panel's own styles reached it: for a tenth
   of a second a wrongly drawn face lay over a pale new one (the flash), and any
   second repaint in that time threw the half-faded face away (the stutter).
   Now NOTHING IS COPIED AND NOTHING FADES: the new face is simply there, whole,
   in the same turn. The one thing that still moves is the lit tab's underline,
   which glides to the tab pressed (not for a reader who asked for less motion).
   `keyOf` still says whether the face changed, so only a real change glides. */
const FACE_SWAP_INK_MS = 200;
function faceSwap(host, keyOf, paint, o = {}){
  host = typeof host === 'string' ? document.querySelector(host) : host;
  const before = host ? host._faceKey : null;
  let key = null; try { key = keyOf(); } catch (_){ globalThis.hatiQuiet?.('components:faceSwap (1)', _); key = null; }
  const go = !!(host && before != null && key != null && key !== before && !listGlideOff() && typeof host.animate === 'function' && host.getClientRects().length);
  const ink0 = go && o.ink ? host.querySelector(o.ink) : null;
  const inkWas = ink0 ? { k: ink0.getAttribute(o.inkKey || 'data-key'), r: ink0.getBoundingClientRect() } : null;
  const out = paint();
  if (host){ try { host._faceKey = keyOf(); } catch (_){ globalThis.hatiQuiet?.('components:faceSwap (2)', _); host._faceKey = null; } }
  if (!go) return out;
  /* the underline glides from the tab it was under to the tab pressed */
  const ink1 = inkWas && o.ink ? host.querySelector(o.ink) : null;
  if (ink1 && ink1.getAttribute(o.inkKey || 'data-key') !== inkWas.k && typeof ink1.animate === 'function'){
    const r1 = ink1.getBoundingClientRect(), r0 = inkWas.r;
    if (r1.width && r0.width){
      const dx = Math.round(r0.left - r1.left), sx = Math.max(0.2, Math.min(5, r0.width / r1.width));
      try { ink1.animate([{ transform: `translateX(${dx}px) scaleX(${sx})`, transformOrigin: 'left center' }, { transform: 'none', transformOrigin: 'left center' }],
        { duration: FACE_SWAP_INK_MS, easing: LIST_GLIDE_EASE, pseudoElement: '::after' }); } catch (_){ globalThis.hatiQuiet?.('components:faceSwap (3)', _); /* a browser without pseudo-element motion: the line is simply there */ }
    }
  }
  return out;
}
Object.assign(window,{FACE_SWAP_INK_MS,faceSwap});

/* ---- JAMBO AS A TAB YOU FLIP TO, AND BACK (owner, 19 Oct 2026: "when you
   jump on a page they should be as is, with the panel on the right and an
   entry field for Jambo at the bottom. When you type on the entry field …
   it's essentially another tab for jambo where you can converse with Jambo.
   You then simply click back to go back to … the panel that supports the
   page") ----
   ONE record for whichever right-hand panel is on screen (Home's panel, the
   list panel and Import's, Settings', the Calendar's): `key` names the page
   it belongs to, `on` is the conversation view, `keep` the scrolls of the
   landing panel as it was left. A new key is a new page: the conversation
   view starts closed and fresh (each host keeps its own words and starts
   them again). The view is the panel's; nothing here draws a page.
   ONE TRAIL BUILDER (`jamboTrailHtml`) for every host: its one back first,
   named for where it goes, then where you are — "‹ Redlines  Redlines /
   Jambo" — the same line Home's faces draw (pdTrailHtml). The back is one
   step up; Esc and the bar's ‹ press the same (`jamboTalkBack`). */
/* held across a second load of this file in one page (a stage that loads it
   whole after its region): the record and the hosts' backs are kept */
var _jt = (typeof _jt !== 'undefined' && _jt) || { key: null, on: false, keep: null, fresh: true };
var JT_BACK = (typeof JT_BACK !== 'undefined' && JT_BACK) || {};          // host word -> { back, here } (registered by each host)
/* `here(key)`: the host's page for that key is the one on screen */
function jamboTalkHost(host, back, here){ if (host && typeof back === 'function') JT_BACK[host] = { back, here: typeof here === 'function' ? here : null }; }
/* the page a panel paints for: a new one starts the view closed and fresh;
   true when this call started it */
function jamboTalkLand(key){
  key = String(key || '');
  if (_jt.key === key) return false;
  _jt = { key, on: false, keep: null, fresh: true };
  return true;
}
function jamboTalkKey(){ return _jt.key; }
function jamboTalkShows(key){ return !!_jt.on && (key == null || _jt.key === String(key)); }
/* every scroller of the landing panel that holds an id, read before the view turns */
function jamboScrollKeep(root){
  const out = [];
  try { if (root && root.querySelectorAll) [root, ...root.querySelectorAll('[id]')].forEach(el => { if (el && el.id && el.scrollTop > 0) out.push({ id: el.id, top: el.scrollTop }); }); } catch (_){ globalThis.hatiQuiet?.('components:jamboScrollKeep', _);}
  return out;
}
function jamboScrollPut(keep){
  if (!Array.isArray(keep) || !keep.length || typeof document === 'undefined') return;
  const put = () => keep.forEach(k => { const el = document.getElementById(k.id); if (el) el.scrollTop = k.top; });
  put();
  try { requestAnimationFrame(() => { put(); requestAnimationFrame(put); }); } catch (_){ globalThis.hatiQuiet?.('components:jamboScrollPut', _);}
}
/* typing turned the panel to Jambo: the landing's scrolls are kept first */
function jamboTalkOpen(key, root){
  if (key != null) jamboTalkLand(key);
  if (_jt.on) return false;
  _jt.keep = jamboScrollKeep(root);
  _jt.on = true; _jt.fresh = false;
  return true;
}
/* the view closed; what the landing's scrolls were, for the host to put back */
function jamboTalkClose(){
  const keep = _jt.keep || [];
  _jt.on = false; _jt.keep = null;
  return keep;
}
/* A PAGE CHOSEN IN THE JUMP WINDOW OPENS ON ITS OVERVIEW (owner, 28 Nov 2026: "the conversation history should stay
   but the overview panel should conform to the page's overview"), the page you are on too: the talk view is put away,
   nothing said is lost — "Jambo ›" brings it back */
function jamboTalkLeave(){
  if (!_jt.on) return false;
  _jt.on = false; _jt.keep = null;
  try { if (typeof window !== 'undefined' && typeof window.jlTalkLeft === 'function') window.jlTalkLeft(); } catch (_){ globalThis.hatiQuiet?.('components:jamboTalkLeave', _);}
  return true;
}
/* the conversation view is up on the page in front (the record may name a
   page left behind: then it is not) */
function jamboTalkUp(){
  if (!_jt.on) return false;
  const h = JT_BACK[String(_jt.key || '').split(':')[0]];
  if (!h) return false;
  try { return h.here ? !!h.here(_jt.key) : true; } catch (_){ globalThis.hatiQuiet?.('components:jamboTalkUp', _); return false; }
}
/* the one back: the host whose page the record is for turns its panel back */
function jamboTalkBack(){
  if (!jamboTalkUp()) return false;
  JT_BACK[String(_jt.key || '').split(':')[0]].back(); return true;
}
/* t = { back, up, path: [words], attr } — `attr` is the back's data attribute
   (Home's panel answers data-pd-back; every other host data-jt-back) */
function jamboTrailHtml(t, o){
  if (!t) return '';
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const tr = (k, v) => (typeof i18t === 'function') ? i18t(k, v) : k;
  const inHead = !!(o && o.inHead);
  const attr = t.attr || 'data-jt-back';
  /* BOX FITS THE WAY's back line (the harmony review, owner's yes 9 Nov 2026; the new look): the back button already
     names where it goes, so the path does not say that place a second time ("‹ Dossier / Before you send") */
  const nl = typeof window !== 'undefined' && typeof window.newLookOn === 'function' && window.newLookOn();
  const path = nl && t.path.length > 1 && String(t.path[0]) === String(t.up) ? t.path.slice(1) : t.path;
  const last = path.length - 1;
  const where = path.map((w, i) => i === last ? `<b>${e(w)}</b>` : e(w)).join('<i aria-hidden="true"> / </i>');
  const tip = tr('pd_trail_back', { to: t.up });
  const tag = inHead ? 'span' : 'div';
  return `<${tag} class="pd-trail${inHead ? ' is-in-head' : ''}${t.attr ? '' : ' jt-trail'}" data-pd-trail="${e(t.back)}"><button type="button" class="pd-back" ${attr}="${e(t.back)}" title="${e(tip)}" aria-label="${e(tip)}"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><use href="#i-left"/></svg>${e(t.up)}</button><span class="pd-trail-w">${where}</span></${tag}>`;
}
/* the trail line every host draws over its conversation */
function jamboTalkTrailHtml(host, landing){
  const jb = (typeof i18t === 'function') ? i18t('pd_tab_copilot') : 'Jambo';
  return jamboTrailHtml({ back: host, up: landing, path: [landing, jb] });
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !document._jtWired){
  document._jtWired = true;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-jt-back]') : null; if (!b) return;
    e.preventDefault(); jamboTalkBack();
  });
}
/* ---- ONE PANEL, TWO FACES — THE DOOR ABOVE THE BOX (owner picked "Door above the box", 28 Oct 2026: "the jambo
   tab is not visible just the overview … once you press enter the screen becomes a jambo screen but right above
   the entry fields, the word overview appear and it becomes the door back to the overview"; REVERSES 26 Oct's "an
   Overview tab, then the Jambo tab") ----
   No panel draws a Jambo tab to press. While the conversation shows, the head names him (lit, nothing to press)
   and ONE line stands right above the box: "‹ <landing>" — the one way back, the host's own back (`attr`: Home's
   data-pd-back, every other host data-jt-back) — and THE BIN at its end. Nothing is drawn on the landing. */
function jamboDoorHtml(o){
  o = o || {};
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const tr = (k, v) => (typeof i18t === 'function') ? i18t(k, v) : k;
  const to = o.to || tr('pd_tab_overview');
  const tip = tr('pd_trail_back', { to });
  /* THE SAP WAY (the owner picked it by name, 10 Nov 2026): the page links ride THIS line, at its right end
     before the bin — not a row of their own above the box. jamboWaysSync keeps them in step with the page. */
  let ways = '';
  try { if (o.ways !== false && typeof window.jamboWaysHtml === 'function' && typeof window.jamboWaysHere === 'function') ways = window.jamboWaysHtml(window.jamboWaysHere(), 'is-in-door'); } catch (_){ globalThis.hatiQuiet?.('components:jamboDoorHtml', _); ways = ''; }
  return `<div class="jb-door" data-jb-door${o.on ? '' : ' hidden'}><button type="button" class="jb-door-back" ${o.attr || 'data-jt-back'}="${e(o.back || '')}" title="${e(tip)}" aria-label="${e(tip)}"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><use href="#i-left"/></svg><span>${e(to)}</span></button><span class="jb-door-sp"></span>${ways}${o.bin || ''}</div>`;
}
/* …AND ITS MIRROR ON THE LANDING (owner picked "\"Jambo ›\" above the box", 28 Oct 2026): once something has been
   said, the same spot above the box reads "Jambo ›" and opens the conversation as it was — free, no question asked;
   nothing is drawn while the conversation is empty. Each host registers how it opens (jamboTalkFwdHost). */
var JT_FWD = (typeof JT_FWD !== 'undefined' && JT_FWD) || {};
function jamboTalkFwdHost(host, open){ if (host && typeof open === 'function') JT_FWD[host] = open; }
function jamboFwdHtml(o){
  o = o || {};
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const tr = k => (typeof i18t === 'function') ? i18t(k) : k;
  const jb = tr('pd_tab_copilot'), tip = tr('jb_door_fwd_tip');
  /* THE PAGE LINKS RIDE THIS LINE TOO (owner, 11 Nov 2026: the links went missing once "Jambo ›" stood above the box):
     it is the same spot as the way back, so it carries them the same way, at its right end */
  let ways = '';
  try { if (o.ways !== false && typeof window.jamboWaysHtml === 'function' && typeof window.jamboWaysHere === 'function') ways = window.jamboWaysHtml(window.jamboWaysHere(), 'is-in-door'); } catch (_){ globalThis.hatiQuiet?.('components:jamboFwdHtml', _); ways = ''; }
  return `<div class="jb-door jb-door-fwd-line" data-jb-fwd-door${o.on ? '' : ' hidden'}><button type="button" class="jb-door-back jb-door-fwd${jamboThinkingNow() ? ' is-busy' : ''}" data-jb-fwd="${e(o.host || '')}" title="${e(tip)}" aria-label="${e(tip)}"><span>${e(jb)}</span><span class="jb-fwd-dots" aria-hidden="true"><i></i><i></i><i></i></span><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><use href="#i-right"/></svg></button><span class="jb-door-sp"></span>${ways}</div>`;
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !(typeof window !== 'undefined' && window._jbFwdWired)){
  if (typeof window !== 'undefined') window._jbFwdWired = true;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-jb-fwd]') : null; if (!b) return;
    const go = JT_FWD[b.getAttribute('data-jb-fwd')]; if (typeof go !== 'function') return;
    e.preventDefault(); go();
  });
}
/* ---- THE STATUS LINE (owner, 27 Nov 2026, the work order "what the assistant is doing"; REVERSES 28 Oct 2026's "it
   should not say jambo is thinking, it should just be a different symbol") ----
   ONE builder for every conversation's waiting turn (Home's panel, the lists and Import, Settings, the ✦ window): the
   step in plain words, then three dots pulsing in turn, then Stop. The words follow the work (jamboStatusSet): "Reading
   your question" first, each tool's own line as it runs (jamboStepSay, the tool loop and the stream's progress), "Still
   working on it" once a step has stood JB_STILL_MS. Words only ever PATCHED in place (jamboStatusPatch), never a redraw;
   the episode ends by itself when nothing is thinking (jamboStatusTick). Stop (only where the ask registered a stopper,
   jamboStopOn) ends the wait and a late answer is dropped (jamboStopGone). No tool name, code or "…" is ever shown. */
var JB_STATUS = (typeof JB_STATUS !== 'undefined' && JB_STATUS) || { key: '', vars: null, at: 0, gen: 0, live: false, stop: null, tick: 0 };
const JB_STILL_MS = 20000;
const JB_NEAR_BOTTOM = 80;
const JB_STEP_KEYS = { search_contracts: 'jb_st_search', search_hati: 'jb_st_search_hati', get_contract: 'jb_st_read',
  get_contract_history: 'jb_st_history', get_scan_findings: 'jb_st_findings', list_portfolio: 'jb_st_book',
  compare_contracts: 'jb_st_compare', check_against_playbook: 'jb_st_playbook', get_insights_panel: 'jb_st_insights',
  get_dependents: 'jb_st_family', get_counterparty: 'jb_st_party', get_obligations: 'jb_st_duties',
  walk_through: 'jb_st_walk', deliver_answer: 'jb_st_write' };
function jamboThinkingNow(){ try { return typeof window.aiThinkingNow === 'function' ? !!window.aiThinkingNow() : !!(window.ai && window.ai.busy); } catch (_){ globalThis.hatiQuiet?.('components:jamboThinkingNow', _); return false; } }
/* the words now: never ending in "…" (the dots say it) */
function jamboStatusWords(){
  const S = JB_STATUS, tr = (k, v) => (typeof i18t === 'function') ? i18t(k, v) : k;
  const k = jamboStatusStill() ? 'jb_st_still' : (S.key || 'jb_st_thinking');
  return String(tr(k, S.vars || undefined)).replace(/(…|\.\.\.)\s*$/, '').trim();
}
/* a step that has stood JB_STILL_MS: the words say so, and only then is Stop offered (the owner's picture: words and dots) */
function jamboStatusStill(){ const S = JB_STATUS; return !!(S.at && Date.now() - S.at >= JB_STILL_MS); }
function jamboStatusBegin(){ const S = JB_STATUS; if (S.live) return; S.live = true; S.key = 'jb_st_start'; S.vars = null; S.at = Date.now(); jamboStatusTick(); }
function jamboStatusSet(key, vars){
  const S = JB_STATUS; if (!S.live) jamboStatusBegin();
  S.key = String(key || ''); S.vars = vars || null; S.at = Date.now(); jamboStatusPatch();
}
/* a tool about to run, named in the reader's words: a contract by the number it wears */
function jamboStepSay(tool, input){
  let k = JB_STEP_KEYS[String(tool || '')] || 'jb_st_lookup', vars = null;
  if (k === 'jb_st_read'){
    const id = String((input && (input.id || input.ref)) || '').trim();
    let c = null; try { c = id && typeof window.getContract === 'function' ? window.getContract(id) : null; } catch (_){ globalThis.hatiQuiet?.('components:jamboStepSay', _); c = null; }
    const ref = c ? String(c.contractNo || c.id) : id.slice(0, 24);
    if (ref) vars = { ref }; else k = 'jb_st_read_any';
  }
  jamboStatusSet(k, vars);
}
/* the ask that can be stopped says how (fn), and gets its number back: a later Stop makes it stale */
function jamboStopOn(fn){ JB_STATUS.stop = typeof fn === 'function' ? fn : null; jamboStatusPatch(); return JB_STATUS.gen; }
function jamboStopGone(g){ return g !== JB_STATUS.gen; }
function jamboStop(){
  const S = JB_STATUS, fn = S.stop; if (!fn) return;
  S.gen++; S.stop = null; S.live = false; S.key = ''; S.at = 0;
  try { fn(); } catch (_){ globalThis.hatiQuiet?.('components:jamboStop', _);}
}
function jamboStatusPatch(){
  if (typeof document === 'undefined') return;
  const w = jamboStatusWords(), stop = !!JB_STATUS.stop && jamboStatusStill();
  document.querySelectorAll('[data-jb-thinking]').forEach(el => {
    const sc = el.closest('.jl-talk-sc, #ai-feed, #jl-feed, .igd-scroll, [data-jb-turns]');
    const near = !!sc && (sc.scrollHeight - sc.scrollTop - sc.clientHeight) <= JB_NEAR_BOTTOM;
    const say = el.querySelector('.jb-step'); if (say && say.textContent !== w) say.textContent = w;
    const b = el.querySelector('[data-jb-stop]'); if (b && b.hidden === stop) b.hidden = !stop;
    if (near && sc) sc.scrollTop = sc.scrollHeight;
  });
  /* "Jambo ›" carries the dots while an answer is on its way on the other face */
  const busy = jamboThinkingNow();
  document.querySelectorAll('[data-jb-fwd]').forEach(b => { if (b.classList.contains('is-busy') !== busy) b.classList.toggle('is-busy', busy); });
}
/* one quiet clock while waiting: "Still working on it" on time, and the episode closed once nothing thinks */
function jamboStatusTick(){
  const S = JB_STATUS; if (S.tick) return;
  S.tick = setInterval(() => {
    if (!jamboThinkingNow()){ clearInterval(S.tick); S.tick = 0; S.live = false; S.key = ''; S.at = 0; S.stop = null; jamboStatusPatch(); return; }
    jamboStatusPatch();
  }, 1000);
}
function jamboThinkingHtml(){
  jamboStatusBegin();
  const e = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const tr = k => (typeof i18t === 'function') ? i18t(k) : k;
  return `<div class="jl-bub jb-thinking" data-jb-thinking role="status" aria-live="polite" aria-busy="true"><span class="jb-step">${e(jamboStatusWords())}</span><span class="jb-dots" aria-hidden="true"><span class="jb-dot"></span><span class="jb-dot"></span><span class="jb-dot"></span></span><button type="button" class="jb-stop" data-jb-stop title="${e(tr('jb_stop_tip'))}"${JB_STATUS.stop && jamboStatusStill() ? '' : ' hidden'}>${e(tr('jb_stop'))}</button></div>`;
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !(typeof window !== 'undefined' && window._jbStopWired)){
  if (typeof window !== 'undefined') window._jbStopWired = true;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-jb-stop]') : null; if (!b) return;
    e.preventDefault(); jamboStop();
  });
}
/* the head while the conversation shows: his name, lit, a label — never a second way back */
function jamboTalkLabelHtml(cls){
  return `<span class="pd-tab pd-tab-talk on jb-talk-label${cls ? ' ' + cls : ''}" role="tab" aria-selected="true" aria-current="true">${jamboTalkTabInner()}</span>${jamboHeadCtxHtml()}`;
}
/* WHAT THE NEWEST ANSWER IS ABOUT, BESIDE HIS NAME (owner, 28 Nov 2026: yes to the drawn "Jambo · since yesterday
   16:40"): a "/" command's turn carries its context (`ctx`: since when, which contract); while it is the newest turn
   in the conversation, the head over the conversation says it in grey after his name. Any later turn clears it.
   Drawn with the label, and kept in step on every host that paints the head once (jamboHeadCtxSync). */
function jamboHeadCtxOf(){
  const H = jamboConvo(), m = H.length ? H[H.length - 1] : null;
  return (m && m.role === 'assistant' && typeof m.ctx === 'string') ? m.ctx.trim() : '';
}
function jamboHeadCtxHtml(){
  const t = jamboHeadCtxOf();
  const e = String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return `<span class="jb-head-ctx"${t ? ` title="${e}"` : ' hidden'}>${t ? '· ' + e : ''}</span>`;
}
function jamboHeadCtxSync(root){
  const R = root || (typeof document !== 'undefined' ? document : null); if (!R || !R.querySelectorAll) return;
  const t = jamboHeadCtxOf();
  R.querySelectorAll('.jb-head-ctx').forEach(n => { const w = t ? '· ' + t : ''; if (n.textContent !== w) n.textContent = w; n.hidden = !t; if (t) n.title = t; else n.removeAttribute('title'); });
  /* the box's hint follows the Amend many card (caCmdAmnPhSync): "Tell Jambo how to change the wording…" */
  if (typeof window.caCmdAmnPhSync === 'function') try { window.caCmdAmnPhSync(); } catch (_){ globalThis.hatiQuiet?.('components:jamboHeadCtxSync', _);}
}
/* shown or hidden in place by a host painted once (the list panel, Settings) */
function jamboDoorSync(root, on){
  const d = root && root.querySelector && root.querySelector('[data-jb-door]');
  if (d) d.hidden = !on;
  /* the landing's "Jambo ›": only off the conversation, and only once something has been said */
  const f = root && root.querySelector && root.querySelector('[data-jb-fwd-door]');
  if (f) f.hidden = !!on || !jamboConvo().length;
  return d;
}
/* THE JAMBO TAB'S INSIDE (owner picked "A Jambo tab", 19 Oct 2026): the
   way back to the conversation on every right-hand panel — a chat glyph over
   the word, drawn the way the panel's other tabs are */
/* HIS OWN GREETING, at the top of a one-window panel (owner, 24 Oct 2026: "bring them back") — the words the Jambo
   tab opened on before anything was asked (int_notebook_welcome), one builder for every host */
function jamboHelloHtml(){
  const w = (typeof i18t === 'function') ? i18t('int_notebook_welcome') : '';
  return w ? `<div class="ig-welcome jb-hello text-[12.5px] text-ink/50 leading-relaxed pt-2" data-jb-hello>${w}</div>` : '';
}
function jamboTalkTabInner(){
  const jb = (typeof i18t === 'function') ? i18t('pd_tab_copilot') : 'Jambo';
  const e = String(jb).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  /* HIS FACE IS ON HIS OWN TAB (owner, 19 Oct 2026: "jambo's emoji or symbol
     is being placed on top of the overview page as opposed to its one tab that
     says Jambo"): the Jambo tab wears his face, Overview a plain mark */
  const face = (typeof jamboFaceHtml === 'function') ? jamboFaceHtml('hello', 20, 'pd-tab-face').replace('<img', '<img data-ink-exempt') : '';
  return `<span class="pd-tab-i"><span class="pd-tab-g" aria-hidden="true">${face || '<svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><use href="#i-chat"/></svg>'}</span></span><span class="pd-tab-w">${e}</span>`;
}
/* the Overview tab's mark on every panel (the grid the room's Overview wore) */
var JAMBO_LAND_GLYPH = '\u25A6\uFE0E';
/* ---- ONE JAMBO CONVERSATION EVERYWHERE (owner, 21 Oct 2026: "Jambo keeps ONE
   conversation across the whole app"; reverses "a new page or contract is
   fresh on Home's, a list's and Settings' panels") ----
   The one record is the side panel's (ai.history, js/ai.js); Home's
   (intel.history) reads and writes it, and Settings' turns are kept in it as
   {role:'st', st}. Every host draws EVERY turn, each with the builder of the
   host it was BORN in (aiMsgHtml · igMsgHTML · stJbTurnHtml), says what it read
   (m.read, stamped the first time any host draws it — right after it is said,
   so it names the page it was asked on), and draws it in ONE place at a time:
   a host that paints takes the turns off the others (jamboTurnsTake). A press
   in a turn drawn away from its own host that only works there travels: it
   opens that host, the conversation up, and presses the same button there
   (jamboForeignPress) — said where the reader looks if it cannot. */
function jamboConvo(){ const A = (typeof window !== 'undefined') ? window.ai : null; return (A && Array.isArray(A.history)) ? A.history : []; }
function jamboBornOf(m){ return !m ? 'ig' : m.role === 'st' ? 'st' : m.host === 'ai' ? 'ai' : 'ig'; }
function jamboReadStamp(){
  const H = jamboConvo();
  /* how far it has stamped rides the function itself (no module-level name: a stage may load this file twice) */
  if (!(jamboReadStamp._n <= H.length)) jamboReadStamp._n = 0;
  for (let i = jamboReadStamp._n; i < H.length; i++){
    const m = H[i];
    if (m && !m.read && (m.role === 'assistant' || m.role === 'st') && !m.err && typeof window.aiReadFrom === 'function'){ try { m.read = window.aiReadFrom(); } catch (_){ globalThis.hatiQuiet?.('components:jamboReadStamp', _);} }
  }
  jamboReadStamp._n = H.length;
  jamboHeadCtxSync();
}
function jamboTurnHtml(m, i, H, host){
  const born = jamboBornOf(m);
  let inner = '';
  try {
    /* WALK ME THROUGH IT (js/lesson.js): a lesson draws itself, whichever host shows the conversation */
    inner = (m && m.lesson && typeof window.lessonTurnHtml === 'function') ? window.lessonTurnHtml(m)
      : born === 'ai' ? (typeof window.aiMsgHtml === 'function' ? window.aiMsgHtml(m, i) : '')
      : born === 'st' ? (typeof window.stJbTurnHtml === 'function' && m.st ? window.stJbTurnHtml(m.st) : '')
      : (typeof window.igMsgHTML === 'function' ? window.igMsgHTML(m, i, H) : '');
  } catch (_){ globalThis.hatiQuiet?.('components:jamboTurnHtml', _); inner = ''; }
  if (!inner) return '';
  /* the side panel's builder says what it read itself; the others say it here */
  /* THE SAP WAY: the toolbar under an answer carries the source line inside its More menu (igSapHtml); a builder
     that has already said it is not given a second line here. */
  const read = (born !== 'ai' && m.read && m.read.text && !/data-ai-read/.test(inner)) ? `<div class="ai-read jb-read is-${born}" data-ai-read>${String(m.read.text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</div>` : '';
  /* A MESSAGE ARRIVES ONCE (owner, 20 Nov 2026: "when i type on it, the conversation history disappears then comes
     back"): the hosts draw the conversation again on every turn, and every message replayed its arrival fade, so the
     whole history blinked out and back. A message already drawn once is marked (data-jb-seen) and does not fade
     again; only the newest one arrives. The mark rides the message object itself (one conversation, every host). */
  const seen = jamboTurnSeen(m);
  /* STAY ON THE ANSWER (owner, 20 Nov 2026): a place the answer named is a link under it, gone to on a press (jbGoPress) */
  const go = (m && m.goTo) ? `<div class="ig-go-said jb-go-said"><button type="button" class="ui-link" data-jb-go="${String(m.goTo).replace(/[^\w-]/g, '')}">${(typeof window.i18t === 'function' ? window.i18t('jb_go_there') : 'Take me there ›').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</button></div>` : '';
  /* A SHORT ANSWER, THEN THE PRESSES (owner's pick "The Legora + Stripe way", 1 Dec 2026): a long answer folds after
     three lines under Show more; under it, the doors it is acted on (aiPressesOf — the first black, the others grey,
     each gone to only on a press through jbGoPress) and the questions to ask next as soft chips */
  const P = m && m.presses;
  const E = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T = (k, d) => (typeof window.i18t === 'function' ? window.i18t(k) : d);
  const press = P ? ((P.doors && P.doors.length ? `<div class="jb-press">${P.doors.map((d, k) => `<button type="button" class="ui-btn ui-btn-sm${k === 0 ? ' ui-btn-primary' : ''}" data-jb-go="${String(d.key).replace(/[^\w-]/g, '')}">${E(d.label)}</button>`).join('')}</div>` : '')
    + (P.next && P.next.length ? `<div class="jb-next">${P.next.map(t => `<button type="button" class="jb-next-chip" data-jb-ask="${E(t)}">${E(t)}</button>`).join('')}</div>` : '')) : '';
  const long = jamboTurnLong(m, born);
  /* A REDRAW KEEPS YOUR PLACE (new-changes check G4, 1 Dec 2026): an answer opened with Show more stays open when the
     hosts draw the conversation again — the opening rides the message itself (jamboTurnOpenId), as the arrival mark does */
  const mid = long ? jamboTurnOpenId(m) : 0, opened = !!mid && JB_OPENED.has(mid);
  const body = long ? `<div class="jb-clip" data-jb-clip>${inner}</div><button type="button" class="ui-link jb-more" data-jb-more aria-expanded="${opened}">${E(opened ? T('jb_show_less', 'Show less') : T('jb_show_more', 'Show more'))}</button>` : inner;
  return `<div class="jb-turn${long ? ' is-long' : ''}${opened ? ' is-open' : ''}" data-jb-turn="${i}"${mid ? ` data-jb-mid="${mid}"` : ''} data-jb-born="${born}" data-jb-host="${host}"${seen ? ' data-jb-seen' : ''}>${body}${press}${go}${read}</div>`;
}
/* the answers opened with Show more, by a number each message carries for the sitting (never stored) */
var JB_OPENED = new Set();
function jamboTurnOpenId(m){
  if (!m || typeof m !== 'object') return 0;
  const W = jamboTurnOpenId._w || (jamboTurnOpenId._w = (typeof WeakMap === 'function') ? new WeakMap() : null);
  if (!W) return 0;
  if (!W.has(m)) W.set(m, (jamboTurnOpenId._n = (jamboTurnOpenId._n || 0) + 1));
  return W.get(m);
}
/* an answer long enough to fold: its words, not a lesson, a chart, a card that waits or a table (JB_LONG_CHARS) */
var JB_LONG_CHARS = 360;
function jamboTurnLong(m, born){
  /* the instructor's welcome is never folded (beta run 4, 2 Dec 2026: Grace's "I'm new" answer sat behind Show more and
     read as a general reply; its four lines ARE the first steps) */
  if (!m || m.role !== 'assistant' || m.lesson || m.act || m.compare || m.teachHello || (m.blocks && m.blocks.length) || born === 'st') return false;
  const words = String(m.text || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return words.length > JB_LONG_CHARS;
}
/* Show more · Show less, and an Ask next chip asked through the box of the host it is drawn in */
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !document._jbPressWired){
  document._jbPressWired = true;
  document.addEventListener('click', e => {
    const more = e.target && e.target.closest ? e.target.closest('[data-jb-more]') : null;
    if (more){ e.preventDefault(); const t = more.closest('.jb-turn'); if (!t) return;
      const open = t.classList.toggle('is-open'); more.setAttribute('aria-expanded', String(open));
      const mid = Number(t.getAttribute('data-jb-mid') || 0); if (mid){ if (open) JB_OPENED.add(mid); else JB_OPENED.delete(mid); }
      more.textContent = (typeof window.i18t === 'function') ? window.i18t(open ? 'jb_show_less' : 'jb_show_more') : (open ? 'Show less' : 'Show more'); return; }
    const ask = e.target && e.target.closest ? e.target.closest('[data-jb-ask]') : null; if (!ask) return;
    e.preventDefault(); e.stopPropagation();
    const q = ask.getAttribute('data-jb-ask') || '', host = (ask.closest('.jb-turn') || {}).getAttribute ? ask.closest('.jb-turn').getAttribute('data-jb-host') : '';
    if (!q) return;
    if (host === 'ig' && typeof window.intelAsk === 'function') Promise.resolve(window.intelAsk(q, { typed: true })).catch(err => globalThis.hatiQuiet?.('components:load (3)', err));
    else if (host === 'st' && typeof window.stJbAsk === 'function') window.stJbAsk(q);
    else if (typeof window.aiAskWords === 'function') Promise.resolve(window.aiAskWords(q)).catch(err => globalThis.hatiQuiet?.('components:load (4)', err));
  }, true);
}
/* true when this message has been drawn before; the first ask marks it */
function jamboTurnSeen(m){
  if (!m || typeof m !== 'object') return false;
  const S = jamboTurnSeen._s || (jamboTurnSeen._s = (typeof WeakSet === 'function') ? new WeakSet() : null);
  if (!S) return false;
  if (S.has(m)) return true;
  S.add(m); return false;
}
var JB_TURN_HOSTS = { ai: ['#ai-feed', '#jl-feed'], ig: ['#ig-dock [data-jb-turns]'], st: ['#st-jb-feed [data-st-jb-talk]'] };
/* ONE PLACE AT A TIME: the host painting now keeps the turns; every other
   host's drawn turns go (their charts with them), to be drawn again on its turn */
function jamboTurnsTake(keep){
  if (typeof document === 'undefined') return;
  Object.values(JB_TURN_HOSTS).flat().forEach(sel => {
    let el = null; try { el = document.querySelector(sel); } catch (_){ globalThis.hatiQuiet?.('components:jamboTurnsTake', _); el = null; }
    if (!el || el === keep || (keep && (el.contains(keep) || keep.contains(el)))) return;
    el.querySelectorAll('.jb-turn, .ai-msg, .st-jb-turn').forEach(n => n.remove());
  });
}
/* after a host painted the conversation: the side panel's own presses and
   charts are bound wherever its turns are drawn */
function jamboTurnsAfter(root){
  if (!root) return;
  if (root.querySelector('[data-jb-born="ai"]') && typeof window.aiFeedWire === 'function') try { window.aiFeedWire(root); } catch (_){ globalThis.hatiQuiet?.('components:jamboTurnsAfter (1)', _);}
  if (typeof window.aiChartSweep === 'function') try { window.aiChartSweep(); } catch (_){ globalThis.hatiQuiet?.('components:jamboTurnsAfter (2)', _);}
  if (typeof window.aiHydrateCharts === 'function'){ const b = jamboConvo().flatMap(m => (m && m.blocks) || []); if (b.length) try { Promise.resolve(window.aiHydrateCharts(b)).catch(err => globalThis.hatiQuiet?.('components:jamboTurnsAfter (3)', err)); } catch (_){ globalThis.hatiQuiet?.('components:jamboTurnsAfter (4)', _);} }
}
/* a press in a turn drawn away from its own host: go there and press it there */
var JB_HOST_ROOT = { ig: '#ig-dock', st: '#st-jb-feed' };
function jamboPressKey(el){
  const at = [...el.attributes].filter(a => !/^(class|style|id|title|tabindex|aria-.*|role)$/.test(a.name)).map(a => a.name + '=' + a.value).sort();
  return el.tagName + '|' + at.join('|');
}
function jamboForeignPress(born, i, btn){
  const H = jamboConvo(), m = H[i]; if (!m) return false;
  const key = jamboPressKey(btn);
  const say = () => { if (typeof window.toast === 'function') window.toast(window.i18t ? window.i18t('jb_press_lost') : 'That button could not be found where it was asked.', 'warn'); };
  try {
    if (born === 'ig'){
      if (typeof window.setView === 'function') window.setView('dashboard');
      if (m.paperId && typeof window.pdOpenOnHome === 'function') window.pdOpenOnHome(m.paperId, 'copilot');
      if (typeof window.pdTalkReopen === 'function') window.pdTalkReopen();
    } else if (born === 'st'){
      if (typeof window.setView === 'function') window.setView('team');
      if (typeof window.stTalkReopen === 'function') window.stTalkReopen();
    } else return false;
  } catch (_){ globalThis.hatiQuiet?.('components:jamboForeignPress', _); say(); return true; }
  let n = 0;
  const go = () => {
    const root = document.querySelector(JB_HOST_ROOT[born]);
    const turn = root && root.querySelector(`.jb-turn[data-jb-turn="${i}"][data-jb-host="${born}"]`);
    const twin = turn && [...turn.querySelectorAll('button, a, [role="button"], [data-ca-act]')].find(b => jamboPressKey(b) === key);
    if (twin){ try { twin.scrollIntoView({ block: 'nearest' }); } catch (_){ globalThis.hatiQuiet?.('components:go (4)', _);} twin.click(); return; }
    if (++n < 30){ setTimeout(go, 100); return; }
    say();
  };
  setTimeout(go, 50);
  return true;
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !document._jbForeignWired){
  document._jbForeignWired = true;
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    /* popped out (or in the ✦'s window), a host's talk view says where the words are, with the way back */
    const pb = t.closest('[data-jb-popback]');
    if (pb){ e.preventDefault(); if (typeof window.aiConvoBack === 'function') window.aiConvoBack(); else if (typeof window.aiPopBack === 'function') window.aiPopBack();
      if (document.getElementById('st-jb-feed') && typeof window.stTalkReopen === 'function') window.stTalkReopen();
      else if (typeof window.renderIntelDock === 'function') window.renderIntelDock(); return; }
    const turn = t.closest('.jb-turn[data-jb-born]'); if (!turn) return;
    /* SHOW MORE AND AN ASK-NEXT CHIP ARE THIS PANEL'S OWN (2 Dec 2026, measured: Show more on an answer Jambo gave on the
       Board, read on the Approvals panel, left the page for the Board): the one handler above opens the answer where it is
       read and asks through this panel's own box — never a trip to the host the answer was born in */
    if (t.closest('[data-jb-more], [data-jb-ask]')) return;
    const born = turn.getAttribute('data-jb-born'), host = turn.getAttribute('data-jb-host');
    if (born === host || born === 'ai') return;
    const btn = t.closest('button, a, [role="button"], [data-ca-act]');
    if (!btn || !turn.contains(btn) || btn.disabled) return;
    e.preventDefault(); e.stopPropagation();
    jamboForeignPress(born, Number(turn.getAttribute('data-jb-turn')), btn);
  }, true);
}
/* ---- THE OVERVIEW, THE LEGORA WAY (owner picked it by name, 26 Oct 2026: "Build Jambo's Overview tab The
   Legora Way"; then "we will have an overview tab side panel in each page followed by the jambo tab") ----
   ONE BUILDER for every Overview tab (the list pages' panel, Settings' panel, Home's panel): nothing boxed — one
   head sentence (its first words bold, the rest in the small-text ink), a quiet list of facts (bold name, the link
   at the end of the row, the small reading under it; a reading that needs a look is amber), the source line, then
   "Ask me" and his offers one per line, the verb bold, a call's cost said in grey; the page's working tools
   (`after`: a drop area, Discover, a switch) stand under them, as they are; `before` stands first (Settings' Menu
   door). The greeting is never here: it is the Jambo tab's first words (jamboHelloHtml). Presses are delegated
   once on document and resolve the live run at press time (`slot` names the panel, so two panels never mix). */
/* one store on the window, so a second load of this file (a test's world) shares the listener's runs */
var _jovRuns = (typeof window !== 'undefined' && (window._jovRunsAll || (window._jovRunsAll = {}))) || {};
var _jovE = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
var _jovT = (k, v) => (typeof i18t === 'function') ? i18t(k, v) : k;
/* an offer said as one label ("plan my week · 1 Jambo call") → its verb, the rest and the cost */
function jamboAskOf(label){
  const parts = String(label || '').split(/\s+·\s+/);
  const cost = parts.length > 1 && /\b(call|calls|anrop)\b/i.test(parts[parts.length - 1]) ? parts.pop() : '';
  const words = parts.join(' · ').trim();
  const m = /^(\S+)(\s+[\s\S]*)?$/.exec(words) || [words, words, ''];
  const verb = m[1] ? m[1].charAt(0).toUpperCase() + m[1].slice(1) : '';
  return { verb, rest: (m[2] || '').trim(), cost };
}
function jamboOverviewHtml(o, slot){
  o = o || {}; slot = String(slot || 'ov');
  const runs = _jovRuns[slot] = [];
  const reg = fn => { if (typeof fn !== 'function') return -1; runs.push(fn); return runs.length - 1; };
  /* `attr`: a press the page already listens for (Settings' data-st-jb-ask, data-st-side) — its own door, dressed here */
  const lnk = (i, html, title, cls, attr) => attr ? `<button type="button" class="jov-lnk${cls ? ' ' + cls : ''}" ${attr}${title ? ` title="${_jovE(title)}"` : ''}>${html}</button>`
    : i < 0 ? `<span class="jov-lnk is-dead">${html}</span>`
    : `<button type="button" class="jov-lnk${cls ? ' ' + cls : ''}" data-jov="${_jovE(slot)}:${i}"${title ? ` title="${_jovE(title)}"` : ''}>${html}</button>`;
  /* the head's first words bold, as drawn: a sentence handed in plain has its first sentence (or what stands before
     its colon) put in bold; one that brings its own bold is left as it is */
  const boldFirst = h => { h = String(h || ''); if (/<b[\s>]/i.test(h)) return h;
    const m = /^([^<]*?[.:!?])(\s[\s\S]*|)$/.exec(h); return m ? `<b>${m[1]}</b>${m[2] ? ' ' + m[2].trim() : ''}` : h; };
  const head = o.head ? (o.head.html != null ? boldFirst(o.head.html)
    : `<b>${_jovE(o.head.b || '')}</b>${o.head.s ? ' ' + _jovE(o.head.s) : ''}`) : '';
  const facts = (o.facts || []).filter(f => f && (f.k || f.v || f.html));
  const factHtml = facts.map((f, i) => {
    const link = f.link ? lnk(f.attr ? -1 : reg(f.run), _jovE(f.link), f.title, '', f.attr) : '';
    return `<div class="jov-fact${i === facts.length - 1 ? ' is-last' : ''}${f.k ? '' : ' is-line'}">${f.k ? `<b class="jov-k">${_jovE(f.k)}</b>` : ''}${link}`
      + `<span class="jov-v${f.need ? ' is-need' : ''}">${f.html != null ? f.html : _jovE(f.v || '')}</span></div>`;
  }).join('');
  const asks = (o.asks || []).map(a => a && a.label && !a.verb ? Object.assign(jamboAskOf(a.label), { run: a.run, title: a.title, attr: a.attr }) : a).filter(a => a && a.verb);
  /* THE FIVE PARTS (owner, 15 Nov 2026: "Build the panels in three rounds as recommended"; "Build as drawn",
     which REPLACES the 26 Oct "nothing boxed" for a page that hands in a `title`): headline in the serif · three
     numbers in soft tiles, each the door to the list it counts · rows in soft groups, the row the door · ONE black
     button in a soft card · the small print at the foot. A page that hands in no `title` is drawn as before. */
  if (o.title) return jamboOverviewFiveHtml(o, slot, reg, lnk, asks);
  const askHtml = asks.length ? `<p class="jov-eyebrow">${_jovE(_jovT('jov_ask_me'))}</p><div class="jov-asks">${asks.map(a =>
    lnk(a.attr ? -1 : reg(a.run), `<b>${_jovE(a.verb)}</b>${a.rest ? ' ' + _jovE(a.rest) : ''}${a.cost ? `<span class="jov-cost">· ${_jovE(a.cost)}</span>` : ''}`, a.title, 'is-ask', a.attr)).join('')}</div>` : '';
  return `<div class="jov" data-jov-slot="${_jovE(slot)}">${o.before || ''}${head ? `<p class="jov-head"${o.headAttr ? ' ' + o.headAttr : ''}>${head}</p>` : ''}`
    + `${factHtml ? `<div class="jov-facts">${factHtml}</div>` : ''}${o.srcHtml ? `<p class="jov-src">${o.srcHtml}</p>` : o.src ? `<p class="jov-src">${_jovE(o.src)}</p>` : ''}${askHtml}`
    + `${o.after ? `<div class="jov-after">${o.after}</div>` : ''}</div>`;
}
/* THE FIVE PARTS' SHARED READINGS (no AI, read off the list the browser holds): the signed contracts, newest
   signing first; a contract opens on its paper (roomHomeLand); a set of contracts opens as the Contracts list
   narrowed to it (regShowOnly), so a tile's number is the list it opens */
function jov5Signed(){
  const L = (typeof state !== 'undefined' && state && Array.isArray(state.contracts)) ? state.contracts.filter(c => c && (c.status === 'Signed' || c.status === 'Executed') && !c.archived) : [];
  const day = c => { try { return (typeof window.contractSignedAt === 'function' && window.contractSignedAt(c)) || String(c.lastAction || ''); } catch (_){ globalThis.hatiQuiet?.('components:day', _); return ''; } };
  return L.map(c => ({ c, day: day(c) })).sort((a, b) => String(b.day).localeCompare(String(a.day)));
}
/* a contract's value, short, in its own currency — never shown to a person not allowed to see values, never for
   pay or a contract with no money (the same walls as csvValueCell) */
function jov5Money(c){
  try {
    if (!c || !(Number(c.value) > 0)) return '';
    if (typeof window.canViewValues === 'function' && !window.canViewValues()) return '';
    if (typeof window.isMonetary === 'function' && !window.isMonetary(c)) return '';
    if (typeof window.fxIsPay === 'function' && window.fxIsPay(c)) return '';
    if (typeof window.fmtMoneyShortIn === 'function' && typeof window.contractCurrency === 'function') return window.fmtMoneyShortIn(Number(c.value), window.contractCurrency(c));
  } catch (_){ globalThis.hatiQuiet?.('components:jov5Money', _);}
  return '';
}
function jov5Open(id){ if (typeof window.roomHomeLand === 'function') window.roomHomeLand(id, { open: true }); else if (typeof window.regOpenContract === 'function') window.regOpenContract(id); }
function jov5ShowList(ids, name){ if (typeof window.regShowOnly === 'function') window.regShowOnly(ids, name); }
function jov5ContractRow(c, v, extra){
  return Object.assign({ mark: 'mkTick', tone: 'green', t: (c && (c.name || c.id)) || '', s: (c && c.counterparty) || '', v: v || '', run: () => jov5Open(c.id) }, extra || {});
}
/* the five parts, drawn (jamboOverviewHtml hands over its slot's run list, so presses resolve as every other) */
var JOV5_TONES = { amber: 1, green: 1, dark: 1, red: 1, violet: 1, steel: 1, gray: 1, pink: 1 };
/* THE FIVE PARTS' HEAD AND MARK, for a face that draws its own body (a contract's faces, round 3b): the same eyebrow,
   serif headline and sentence, the same round mark in its tone, so a contract's panel and a page's read alike */
function jov5HeadHtml(o){
  const E = _jovE; o = o || {};
  return `<div class="jov5-intro">${o.eyebrow ? `<p class="jov5-eb">${E(o.eyebrow)}</p>` : ''}<h3 class="jov5-title">${E(o.title || '')}</h3>${o.sub ? `<p class="jov5-sub">${E(o.sub)}</p>` : ''}</div>`;
}
function jov5MarkHtml(mark, tone){
  const ic = (typeof window !== 'undefined' && typeof window.icon === 'function' && mark) ? window.icon(mark, 'jov5-ic', 1.8) : '';
  return `<span class="jov5-mk${JOV5_TONES[tone] ? ' is-' + tone : ''}" aria-hidden="true">${ic}</span>`;
}
function jamboOverviewFiveHtml(o, slot, reg, lnk, asks){
  const E = _jovE;
  const ic = n => (typeof window !== 'undefined' && typeof window.icon === 'function' && n) ? window.icon(n, 'jov5-ic', 1.8) : '';
  const door = (run, attr) => attr ? ` ${attr}` : (typeof run === 'function' ? ` data-jov="${E(slot)}:${reg(run)}"` : '');
  const tag = (run, attr) => (attr || typeof run === 'function') ? 'button' : 'div';
  /* `clear`: nothing waits, said as good news — a tick in a soft green ring over a centred headline */
  const tick = o.clear ? `<svg class="jov5-tick" viewBox="0 0 64 64" aria-hidden="true"><circle class="jov5-ring" cx="32" cy="32" r="30"/><path class="jov5-tk" d="m20 33 8 8 16-17"/></svg>` : '';
  const headIn = `<div class="jov5-intro${o.clear ? ' is-clear' : ''}">${tick}${o.eyebrow ? `<p class="jov5-eb">${E(o.eyebrow)}</p>` : ''}`
    + `${o.tag ? `<div class="jov5-th"><h3 class="jov5-title">${E(o.title)}</h3><span class="jov5-tag${o.tag.tone ? ' is-' + E(o.tag.tone) : ''}">${E(o.tag.text)}</span></div>` : `<h3 class="jov5-title">${E(o.title)}</h3>`}${o.subHtml ? `<p class="jov5-sub">${o.subHtml}</p>` : o.sub ? `<p class="jov5-sub">${E(o.sub)}</p>` : ''}</div>`;
  /* `avatar`: a person's initials in a dark circle beside the headline; `ring`: a share (0–100) drawn as a ring there */
  const pct = o.ring != null ? Math.max(0, Math.min(100, Number(o.ring) || 0)) : null;
  const ring = pct != null ? `<span class="jov5-ring" aria-hidden="true"><svg viewBox="0 0 80 80"><circle class="jov5-rb" cx="40" cy="40" r="34"/><circle class="jov5-rf" cx="40" cy="40" r="34" style="stroke-dashoffset:${(213.6 * (1 - pct / 100)).toFixed(1)}"/></svg>${o.ringBare ? '' : `<b>${pct}%</b>`}</span>` : '';
  /* `avatarTone` / `avaTone`: the initials in a soft status tone instead of the dark circle (Parties P-25: the party's stream; People P-26: green our team, steel the other side) */
  const _avaT = o.avatarTone && JOV5_TONES[o.avatarTone] ? o.avatarTone : (o.avaTone ? String(o.avaTone) : '');
  const head = o.avatar ? `<div class="jov5-who"><span class="jov5-ava${_avaT ? ' is-' + E(_avaT) : ''}" aria-hidden="true">${E(o.avatar)}</span>${headIn}</div>` : ring ? `<div class="jov5-who">${ring}${headIn}</div>` : headIn;
  const glance = (o.glance || []).filter(g => g && g.l != null).slice(0, 3);
  const glanceHtml = glance.length ? `<div class="jov5-glance">${glance.map(g => { const t = tag(g.run, g.attr);
    /* A TILE THAT HOLDS WORDS, NOT A NUMBER ("Every month"), takes the smaller size and may wrap — never past its card
       (owner, 19 Nov 2026: the duty panel's "Every month" ran out of its tile and the panel) */
    const word = /[^\d\s.,%:\u2014\u2013-]/.test(String(g.n == null ? '' : g.n)) && String(g.n).length > 7;
    return `<${t}${t === 'button' ? ' type="button"' : ''} class="jov5-g${t === 'button' ? ' is-door' : ''}${g.warn ? ' is-warn' : ''}${word ? ' is-word' : ''}"${door(g.run, g.attr)}${g.title ? ` title="${E(g.title)}"` : ''}>`
      + `<b>${E(g.n)}</b><span>${E(g.l)}</span></${t}>`; }).join('')}</div>` : '';
  const rowHtml = r => {
    const t = (r.btn || r.link) ? 'div' : tag(r.run, r.attr);
    /* `faces`: up to four people's initials, overlapping, where a row is about people (Parties' contacts, 19 Nov 2026);
       `cls`: a page's own class on the row, for its own tone (Parties' kind badges and an owed fact, P-25 as drawn) */
    const mark = Array.isArray(r.faces) && r.faces.length ? `<span class="jov5-faces" aria-hidden="true">${r.faces.slice(0, 4).map(f => `<i>${E(f)}</i>`).join('')}</span>`
      : r.mark != null ? `<span class="jov5-mk${JOV5_TONES[r.tone] ? ' is-' + r.tone : ''}">${r.markPic ? (window.markHtml ? window.markHtml(r.markPic) : '') : r.markText != null ? E(r.markText) : ic(r.mark)}</span>` : '';
    const act = r.btn ? `<button type="button" class="jov5-pill${r.btn.black ? ' is-black' : ''}"${door(r.btn.run, r.btn.attr)}>${E(r.btn.label)}</button>`
      : r.link ? lnk(r.link.attr ? -1 : reg(r.link.run), E(r.link.label), r.link.title, '', r.link.attr) : '';
    const chev = (t === 'button') ? `<span class="jov5-chev" aria-hidden="true">${ic('chevR')}</span>` : '';
    return `<${t}${t === 'button' ? ' type="button"' : ''} class="jov5-row${t === 'button' ? ' is-door' : ''}${mark ? '' : ' is-plain'}${r.wrap || r.quote ? ' is-wrap' : ''}${r.quote ? ' is-quote' : ''}${r.cls ? ' ' + E(r.cls) : ''}"${t === 'button' ? door(r.run, r.attr) : ''}${r.title ? ` title="${E(r.title)}"` : ''}>`
      + `${mark}${r.k ? `<span class="jov5-k">${E(r.k)}</span>` : ''}<span class="jov5-rt"><b>${E(r.t)}</b>${r.s ? `<span>${E(r.s)}</span>` : ''}${r.stg ? `<span class="jov5-stg"><span class="reg-stg"><i style="background:${E(r.stg.dot || 'currentColor')}"></i>${E(r.stg.label)}</span></span>` : ''}</span>`
      + `${r.swatch ? `<span class="jov5-sw is-${E(r.swatch)}" aria-hidden="true"></span>` : ''}${r.v != null && r.v !== '' ? `<span class="jov5-v${r.need ? ' is-need' : ''}">${E(r.v)}</span>` : ''}${act}${chev}</${t}>`;
  };
  /* a group may carry a quiet link beside its label (`more`: Parties' Edit, + Add), a green link at its foot (`foot`:
     All 4 agreements on Contracts) and its own body where it is a form (`html`: the party's facts typed in place) */
  const gLink = (l, cls) => l && l.label ? `<button type="button" class="${cls}"${door(l.run, l.attr)}>${E(l.label)}</button>` : '';
  const groups = (o.groups || []).filter(g => g && ((g.rows || []).length || g.html)).map(g =>
    `<div class="jov5-sec"${g.key ? ` data-jov5-sec="${E(g.key)}"` : ''}>${g.label ? (g.more ? `<div class="jov5-lh"><p class="jov5-label">${E(g.label)}</p>${gLink(g.more, 'jov5-more')}</div>` : `<p class="jov5-label">${E(g.label)}</p>`) : ''}`
    + `<div class="jov5-group${g.html ? ' is-form' : ''}">${g.html || (g.rows || []).map(rowHtml).join('')}${g.foot ? `<div class="jov5-foot">${gLink(g.foot, 'jov5-flink')}</div>` : ''}</div></div>`).join('');
  const steps = o.steps && (o.steps.items || []).length ? `<div class="jov5-sec">${o.steps.label ? `<p class="jov5-label">${E(o.steps.label)}</p>` : ''}<ol class="jov5-steps">`
    + o.steps.items.map(s => `<li><b>${E(s.b)}</b>${s.s ? ' ' + E(s.s) : ''}</li>`).join('') + '</ol></div>' : '';
  const a = o.act;
  /* `head` names the act's section ("The first decision"); `sayHtml` is a say already escaped by its page (a badge
     beside the words, Read down, P-41) */
  const act = a && (a.say || a.sayHtml || a.label) ? `<div class="jov5-act">${a.head ? `<p class="jov5-label">${E(a.head)}</p>` : ''}${a.sayHtml ? `<p class="jov5-say">${a.sayHtml}</p>` : a.say ? `<p class="jov5-say">${E(a.say)}</p>` : ''}${a.q ? `<p class="jov5-q">${E(a.q)}</p>` : ''}`
    + `<div class="jov5-acts">${a.label ? `<button type="button" class="jov5-go"${door(a.run, a.attr)}>${E(a.label)}</button>` : ''}`
    + `${a.link ? lnk(a.link.attr ? -1 : reg(a.link.run), E(a.link.label), a.link.title, '', a.link.attr) : ''}`
    /* more quiet links after the first, in order (My notes' Snooze a week, owner's pick 17 Nov 2026) */
    + `${(a.links || []).map(l => lnk(l.attr ? -1 : reg(l.run), E(l.label), l.title, '', l.attr)).join('')}</div></div>` : '';
  const askHtml = asks.length ? `<div class="jov5-sec"><p class="jov5-label">${E(_jovT('jov_ask_me'))}</p><div class="jov5-chips">${asks.map(x =>
    x.attr ? `<button type="button" class="jov5-chip" ${x.attr}>${E(x.verb)}${x.rest ? ' ' + E(x.rest) : ''}</button>`
      : `<button type="button" class="jov5-chip" data-jov="${E(slot)}:${reg(x.run)}"${x.title ? ` title="${E(x.title)}"` : ''}>${E(x.verb)}${x.rest ? ' ' + E(x.rest) : ''}</button>`).join('')}</div></div>` : '';
  /* `line`: a span of time drawn as a line, today on the left, the date that matters on the right */
  const L = o.line;
  const lineHtml = L && L.to ? `<div class="jov5-sec">${L.label ? `<p class="jov5-label">${E(L.label)}</p>` : ''}<div class="jov5-line"><i class="jov5-ln"></i><i class="jov5-a"></i><i class="jov5-b"></i>`
    + `<small class="jov5-lf">${E(L.from || '')}</small><small class="jov5-lt">${E(L.to)}</small></div></div>` : '';
  /* `week`: seven days, today dark, a dot per day that holds a date (counted by the page, never guessed) */
  const wk = Array.isArray(o.week) && o.week.length ? `<div class="jov5-week">${o.week.map(d => `<div class="jov5-day${d.today ? ' is-today' : ''}${d.k ? ' has-dates' : ''}"${d.k ? ` title="${E(d.title || '')}"` : ''}>`
    + `<small>${E(d.d)}</small><b>${E(d.n)}</b><i aria-hidden="true"></i></div>`).join('')}</div>` : '';
  /* `crew`: a row of round marks, each in its own colour (the page hands the colour it already keeps), a word under each */
  const crew = Array.isArray(o.crew) && o.crew.length ? `<div class="jov5-crew">${o.crew.map(m => `<div class="jov5-cm"${m.title ? ` title="${E(m.title)}"` : ''}>`
    + `<i><span style="background:${E(m.color || '')}"></span></i>${E(m.label)}</div>`).join('')}</div>` : '';
  /* `mid`: a page's own drawing (a bar, a legend) placed under the tiles, as it is */
  const mid = o.mid ? `<div class="jov5-sec">${o.midLabel ? `<p class="jov5-label">${E(o.midLabel)}</p>` : ''}${o.mid}</div>` : '';
  const order = o.actFirst ? [head, wk, crew, glanceHtml, mid, lineHtml, act, steps, groups] : [head, wk, crew, glanceHtml, mid, lineHtml, steps, groups, act];
  return `<div class="jov jov5" data-jov-slot="${E(slot)}">${o.before || ''}${order.join('')}${askHtml}`
    + `${o.after ? `<div class="jov-after">${o.after}</div>` : ''}`
    + `${o.srcHtml ? `<p class="jov5-src">${o.srcHtml}</p>` : o.src ? `<p class="jov5-src">${E(o.src)}</p>` : ''}</div>`;
}
/* ---- THE BIN ON EVERY JAMBO TAB (owner, 27 Oct 2026: "in settings there is no trash button to clear history …
   review all the pages") ----
   ONE CONVERSATION, ONE BIN: Home's panel had the only one; every panel's Jambo tab now carries it, drawn here and
   pressed here, and it empties the one conversation (aiConvoClear) wherever it is shown. Drawn while the Jambo tab
   is up and something has been said (`on`); a host whose head is painted once toggles it with jamboBinSync. Home's
   keeps its id (#igd-history-clear) and its own press, which also puts away the paper the conversation opened. */
function jamboBinHtml(on, id){
  const t = _jovT('int_clear_conversation');
  const ic = (typeof window !== 'undefined' && typeof window.icon === 'function') ? window.icon('trash', 'w-3.5 h-3.5') : '\u00d7';
  return `<button type="button" ${id ? `id="${_jovE(id)}"` : 'data-jb-bin'} class="ui-btn ui-btn-plain ui-btn-sm ui-btn-icon jb-bin" title="${_jovE(t)}" aria-label="${_jovE(t)}"${on ? '' : ' hidden'}>${ic}</button>`;
}
function jamboBinSync(root, talking){
  const b = root && root.querySelector && root.querySelector('[data-jb-bin]');
  if (b) b.hidden = !(talking && jamboConvo().length);
}
function jamboBinPress(){
  if (typeof window.aiConvoClear === 'function') window.aiConvoClear(); else if (window.ai) window.ai.history = [];
  if (typeof window.aiHostsRepaint === 'function') try { window.aiHostsRepaint(); } catch (_){ globalThis.hatiQuiet?.('components:jamboBinPress (1)', _);}
  if (typeof window.renderAIFeed === 'function') try { window.renderAIFeed(); } catch (_){ globalThis.hatiQuiet?.('components:jamboBinPress (2)', _);}
  if (typeof window.calPlanRepaint === 'function') try { window.calPlanRepaint(); } catch (_){ globalThis.hatiQuiet?.('components:jamboBinPress (3)', _);}
  if (typeof document !== 'undefined') document.querySelectorAll('[data-jb-bin]').forEach(b => { b.hidden = true; });
  if (typeof window.toast === 'function') window.toast(_jovT('int_conversation_deleted'), 'ok');
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !(typeof window !== 'undefined' && window._jbBinWired)){
  if (typeof window !== 'undefined') window._jbBinWired = true;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-jb-bin]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); jamboBinPress();
  });
}
/* a page that still says itself as { lines, chips, src, after } is drawn in the same shape, nothing lost: its first
   line is the head, the others quiet lines of the list, its chips the offers */
function jamboOverviewOf(say){
  say = say || {};
  /* a page that names its facts (head · facts · asks) keeps its chips as the offers and its `after` */
  if (say.title || say.head || say.facts || say.asks) return Object.assign({ asks: (say.chips || []).filter(c => c && c.label && (typeof c.run === 'function' || c.attr)) }, say,
    { head: say.head || ((say.lines || [])[0] ? { html: typeof say.lines[0] === 'string' ? say.lines[0] : say.lines[0].html } : null), src: say.src === false ? '' : (say.src || '') });
  const lines = (say.lines || []).map(l => typeof l === 'string' ? l : (l && l.html) || '').filter(Boolean);
  return { head: lines.length ? { html: lines[0] } : null, facts: lines.slice(1).map(h => ({ html: h })),
    src: say.src === false ? '' : (say.src || ''), asks: (say.chips || []).filter(c => c && c.label && typeof c.run === 'function'),
    after: say.after || '', before: say.before || '' };
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !(typeof window !== 'undefined' && window._jovWired)){
  if (typeof window !== 'undefined') window._jovWired = true;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-jov]'); if (!b) return;
    const v = String(b.getAttribute('data-jov')), at = v.lastIndexOf(':'), slot = v.slice(0, at), i = v.slice(at + 1);
    const fn = (_jovRuns[slot] || [])[Number(i)];
    if (typeof fn === 'function'){ e.preventDefault(); try { fn(); } catch (err){ if (typeof toast === 'function') toast((err && err.message) || String(err), 'err'); } }
  });
}
Object.assign(window,{jamboOverviewFiveHtml,JOV5_TONES,jov5Signed,jov5Money,jov5Open,jov5ShowList,jov5ContractRow,jamboThinkingHtml,JB_STATUS,JB_STILL_MS,JB_STEP_KEYS,jamboStatusWords,jamboStatusStill,jamboStatusBegin,jamboStatusSet,jamboStepSay,jamboStopOn,jamboStopGone,jamboStop,jamboStatusPatch,jamboDoorHtml,jamboFwdHtml,jamboTalkFwdHost,JT_FWD,jamboTalkLabelHtml, jamboHeadCtxOf, jamboHeadCtxHtml, jamboHeadCtxSync,jamboDoorSync,jamboBinHtml,jamboBinSync,jamboBinPress,jamboOverviewHtml,jamboOverviewOf,jamboAskOf,jamboHelloHtml,jamboConvo,jamboBornOf,jamboReadStamp,jamboTurnHtml, JB_LONG_CHARS, jamboTurnLong,jamboTurnSeen,JB_TURN_HOSTS,jamboTurnsTake,jamboTurnsAfter,jamboPressKey,jamboForeignPress,JAMBO_LAND_GLYPH,jamboTalkTabInner,JT_BACK,jamboTalkHost,jamboTalkUp,jamboTalkLand,jamboTalkKey,jamboTalkShows,jamboScrollKeep,jamboScrollPut,jamboTalkOpen,jamboTalkClose, jamboTalkLeave,jamboTalkBack,jamboTrailHtml,jamboTalkTrailHtml});

/* ---- JAMBO'S SAY-CARD: HIS WORDS, IMPOSSIBLE TO MISS ----
   (The owner picked "Jambo's card", 26 Oct 2026, of the approver's "In plain
   words" and the party's "The two minutes": "the output should be in a
   highlighted area or card so they are not missed.") Both ran as plain
   paragraphs under a small grey heading, in the same type as the facts around
   them, and read as more of the same. They wear the ONE soft grey card every
   answer of his already wears — 18px corners, 16px inside, no edge — with a
   line on top saying it is Jambo's and what it was read from. It is the only
   card on the panel, so the eye lands on it; the facts around it stay plain
   rows, which is what makes it carry.
   ONE BUILDER, BOTH HOSTS (the clothes follow the builder): the approver's
   panel and the party's panel draw this and nothing of their own. */
function jamboSayCardHtml(o = {}){
  const E = (typeof esc === 'function') ? esc : (s => String(s == null ? '' : s));
  const T = (k, v) => (typeof i18t === 'function') ? i18t(k, v) : k;
  /* whose words, then what they are: "Jambo · In plain words" (the drawing the
     owner picked, 26 Oct 2026) — his name first, so the card says at a glance
     that this is him and not another fact of the record */
  const who = [T('jb_say_who'), o.who].filter(Boolean).join(' · ');
  const when = o.when ? `<span class="jb-say-when">${E(o.when)}</span>` : '';
  const body = o.html || (o.text ? `<p>${E(o.text)}</p>` : '');
  const foot = o.foot ? `<div class="jb-say-f">${o.foot}</div>` : '';
  /* A × TOP RIGHT (owner, 11 Nov 2026): only where the caller gives it a press (o.close = its attributes) */
  const shut = o.close ? `<button type="button" class="jb-say-x" ${o.close} title="${E(T('jb_say_close'))}" aria-label="${E(T('jb_say_close'))}"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button>` : '';
  return `<div class="jb-say"${o.id ? ` id="${E(o.id)}"` : ''}${o.attrs || ''}>
    <div class="jb-say-h"><b><span class="jb-say-i" aria-hidden="true">&#10022;</span>${E(who)}</b>${when}${shut}</div>
    <div class="jb-say-b">${body}</div>${foot}</div>`;
}
/* the same card before his words exist: what it will cost, and the one press */
function jamboSayAskHtml(o = {}){
  const E = (typeof esc === 'function') ? esc : (s => String(s == null ? '' : s));
  return `<div class="jb-say is-ask"${o.id ? ` id="${E(o.id)}"` : ''}${o.attrs || ''}>
    <div class="jb-say-b">${o.body || ''}</div>${o.foot ? `<div class="jb-say-f">${o.foot}</div>` : ''}</div>`;
}
Object.assign(window, { jamboSayCardHtml, jamboSayAskHtml });

/* ============================================================
   ONE HOME FOR A HALF-TYPED QUESTION (owner, 13 Nov 2026, the flash survey)
   ============================================================
   MEASURED (the rebuild measure, run 43461225946): a question half typed into Jambo's box was lost on nearly every
   press of his panel's own controls — Collapse, Pop out, Minimize, Close, the ✦ — on every page that has the panel.

   WHY. The panel's painter already carried the words across a repaint, but only while the box existed on both sides
   of the write: Collapse, Minimize and Close draw a panel with no box in it, so the words were read and dropped, and
   the ✦ window has a box of its own that never heard about the first one. The words lived in one element and died
   with it.

   SO: the draft is a FACT WITH ONE HOME (flow rule 1). It is held here, in memory only — a draft question is not a
   record, it never travels, it is never saved and it is never read by anything that writes to a contract. Every box
   that asks Jambo the SAME conversation reads and writes this one home, so folding the panel, popping it out,
   minimizing it, closing it or turning to another face all give the words back.

   ONLY A PRESS THAT USES THE WORDS MAY EMPTY IT: jamboDraftClear() is called from the asking paths and nowhere
   else. A painter that finds the box empty and the draft full puts the draft back; it never clears.

   The caret rides along, so a word being fixed mid-sentence does not go on at the end (the 27 Oct 2026 lesson, kept).
   ============================================================ */
/* held on the reader function itself, not in a module-level `let`: this file is also run inside test stages that
   load it twice into one world, where a second `let` of the same name is a crash (f830's Settings stage) */
function jamboDraft(){ return jamboDraft._v || ''; }
function jamboDraftSel(){ return jamboDraft._sel || null; }
function jamboDraftSet(v, sel){
  jamboDraft._v = String(v == null ? '' : v);
  jamboDraft._sel = (sel && sel[0] != null) ? sel : null;
}
function jamboDraftClear(){ jamboDraft._v = ''; jamboDraft._sel = null; }
/* A BOX JOINS THE ONE HOME: it writes the draft on every keystroke, and the painter puts the draft back after a
   write. Bound once per element (the standing lesson: a listener on a painted element is bound once). */
function jamboDraftWire(box){
  if (!box || box.dataset.jbDraft) return;
  box.dataset.jbDraft = '1';
  const put = () => { let sel = null;
    try { if (document.activeElement === box) sel = [box.selectionStart, box.selectionEnd, box.selectionDirection]; } catch (_){ globalThis.hatiQuiet?.('components:put (1)', _); sel = null; }
    jamboDraftSet(box.value, sel); };
  box.addEventListener('input', put);
  box.addEventListener('keyup', put);
  box.addEventListener('blur', put);
}
/* THE PAINTER'S SIDE: after the panel is written, the box takes the draft back. `focus` says whether the reader's
   hand was in the box before the write, so a box nobody was typing in does not steal the keyboard. */
function jamboDraftRestore(box, focus){
  if (!box) return false;
  const v = jamboDraft();
  if (!v) { jamboDraftWire(box); return false; }
  if (box.value !== v) box.value = v;
  jamboDraftWire(box);
  if (focus){ const sel = jamboDraftSel();
    try { box.focus({ preventScroll: true }); if (sel && sel[0] != null) box.setSelectionRange(sel[0], sel[1], sel[2] || 'none'); } catch (_){ globalThis.hatiQuiet?.('components:jamboDraftRestore', _); } }
  return true;
}
/* ---- THE OTHER ASK BOXES KEEP THEIR OWN DRAFTS, BY SEAT (same night) ----
   The list pages' panel box (#jl-q) and Settings' Jambo box (#st-jb-q) answer in their own place, so they are
   not the one conversation above and do not share its draft — but the measure found the same loss in them: any
   repaint of the page drew the box again, empty. Each gets a home of its own, named by a seat. Same rules: in
   memory only, written on every keystroke, put back where the box comes back EMPTY (never over words the painter
   or a door put there), and emptied only where the words are used. */
function boxDraft(seat){ return (boxDraft._m && boxDraft._m[seat]) || ''; }
function boxDraftSet(seat, v){ (boxDraft._m = boxDraft._m || {})[seat] = String(v == null ? '' : v); }
function boxDraftClear(seat){ if (boxDraft._m) boxDraft._m[seat] = ''; }
function boxDraftJoin(box, seat){
  if (!box || !seat) return false;
  if (!box.dataset.boxDraft){
    box.dataset.boxDraft = seat;
    box.addEventListener('input', () => boxDraftSet(seat, box.value));
  }
  const v = boxDraft(seat);
  if (v && !box.value){ box.value = v; return true; }
  return false;
}
/* ---- ONE WATCHER PUTS THE WORDS BACK, WHATEVER REDREW THE BOX (owner, 14 Nov 2026, the flash survey's last round) ----
   The measure's third run still found words lost where a box is drawn by more than one painter: the Calendar's
   own planner draws Jambo's panel over Home's, Settings draws its box from the page and from its talk, and only
   some of those paths put the draft back. Patching each path is how one gets missed, so the putting back has ONE
   place: every keystroke in a known box is written to its home (delegated on the document, so a box needs no
   wiring), and when a known box appears EMPTY while its home holds words, they are put back in the next frame.
   - The asking paths empty the home in the same turn as the box, and the watcher runs a frame later, so a box
     emptied by asking stays empty.
   - A box the reader empties themselves writes '' to its home, so it stays empty.
   - Only boxes named here. Jambo's house's contract picker is NOT: it writes the chosen contract's name back into
     itself, and a kept half-word would fight it. */
/* a `var`, not a `const`: this file is loaded twice into one test world (f830), where a second const is a crash */
var BOX_DRAFT_SEATS = { 'jl-q': 'list', 'st-jb-q': 'settings', 'cal-plan-in': 'calendar' };
function boxDraftOf(id){ return id === 'igd-input' ? jamboDraft() : (BOX_DRAFT_SEATS[id] ? boxDraft(BOX_DRAFT_SEATS[id]) : ''); }
function boxDraftSweep(){
  boxDraftSweep._due = false;
  if (typeof document === 'undefined') return 0;
  let put = 0;
  for (const id of ['igd-input', ...Object.keys(BOX_DRAFT_SEATS)]){
    const el = document.getElementById(id); if (!el || el.disabled || el.value) continue;
    const v = boxDraftOf(id); if (!v) continue;
    el.value = v; put++;
    if (typeof window.chatFieldGrow === 'function') try { chatFieldGrow(el); } catch (_){ globalThis.hatiQuiet?.('components:boxDraftSweep', _); }
  }
  return put;
}
function boxDraftWatch(){
  /* a test stage's stand-in document may carry no listeners at all: then there is nothing to watch (GitHub's f100) */
  if (typeof window === 'undefined' || typeof document === 'undefined' || window.__boxDraftWatch
    || typeof document.addEventListener !== 'function' || !document.documentElement) return;
  window.__boxDraftWatch = true;
  document.addEventListener('input', e => { const t = e.target; if (!t || !t.id) return;
    if (t.id === 'igd-input'){ let sel = null; try { if (document.activeElement === t) sel = [t.selectionStart, t.selectionEnd, t.selectionDirection]; } catch (_){ globalThis.hatiQuiet?.('components:boxDraftWatch (1)', _); sel = null; }
      jamboDraftSet(t.value, sel); }
    else if (BOX_DRAFT_SEATS[t.id]) boxDraftSet(BOX_DRAFT_SEATS[t.id], t.value); }, true);
  if (typeof MutationObserver !== 'function') return;
  const due = () => { if (boxDraftSweep._due) return; boxDraftSweep._due = true;
    (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : f => setTimeout(f, 16))(boxDraftSweep); };
  try { new MutationObserver(due).observe(document.documentElement, { childList: true, subtree: true }); } catch (_){ globalThis.hatiQuiet?.('components:boxDraftWatch (2)', _); }
}
boxDraftWatch();

/* ---- A LIST REDRAWN UNDER THE READER KEEPS ITS PLACE; THE PANE THAT SHOWS WHAT WAS PICKED STARTS AT ITS TOP
   (owner, 14 Nov 2026, the flash survey's last round) ----
   The measure found the Handbook's chapter list and Our paper's list of standards thrown back to their tops when
   a row was pressed low down. keepScroll (js/app.js) puts back every scroller inside #content, which is wrong for
   the pane beside a list: a NEW chapter or a NEW paper should start at its top, not halfway down. So this one
   is told what NOT to keep (`except`, a selector for the reading pane). A scroller is found again by its id, else
   by its classes and its place among its siblings inside the host; anything it cannot find again is left alone. */
function keepScrollIn(host, fn, except){
  if (!host || typeof fn !== 'function') return fn && fn();
  const keyOf = el => { if (el.id) return '#' + el.id;
    const cls = [...el.classList].filter(c => /^[a-z][\w-]*$/i.test(c)).map(c => '.' + c).join('');
    const tag = el.tagName.toLowerCase(); let at = -1;
    try { at = [...host.querySelectorAll(tag + cls)].indexOf(el); } catch (_){ globalThis.hatiQuiet?.('components:keyOf', _); at = -1; }
    return at < 0 ? null : { tag, cls, at }; };
  const tops = [];
  /* AND THE SCROLLERS AROUND IT (GitHub's guard, 14 Nov 2026: Our paper's list lives in a scroller ABOVE the
     redrawn host, which went back to 0): they are not rebuilt, so they are held by reference */
  try { for (let a = host.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement){
    if (a.scrollTop && !(except && a.matches && a.matches(except))) tops.push([a, a.scrollTop]); } } catch (_){ globalThis.hatiQuiet?.('components:keepScrollIn (1)', _); }
  try { for (const el of [host, ...host.querySelectorAll('*')]){ if (!el.scrollTop) continue; if (except && el.matches && el.matches(except)) continue;
    const k = el === host ? null : keyOf(el); if (el === host) tops.push(['host', el.scrollTop]); else if (k) tops.push([k, el.scrollTop]); } } catch (_){ globalThis.hatiQuiet?.('components:keepScrollIn (2)', _); }
  const r = fn();
  const find = k => { if (k === 'host') return host; if (k && k.nodeType === 1) return k; if (typeof k === 'string') return document.querySelector(k);
    return host.querySelectorAll(k.tag + k.cls)[k.at] || null; };
  const put = () => { for (const [k, top] of tops){ let el = null; try { el = find(k); } catch (_){ globalThis.hatiQuiet?.('components:put (2)', _); el = null; } if (el && (!except || !el.matches(except))) el.scrollTop = top; } };
  if (tops.length){ put(); if (typeof requestAnimationFrame === 'function') requestAnimationFrame(put); }
  return r;
}
Object.assign(window, { keepScrollIn });
Object.assign(window, { jamboDraft, jamboDraftSel, jamboDraftSet, jamboDraftClear, jamboDraftWire, jamboDraftRestore,
  boxDraft, boxDraftSet, boxDraftClear, boxDraftJoin, BOX_DRAFT_SEATS, boxDraftSweep, boxDraftWatch });

/* ---- JAMBO'S PANELS ARRIVE RARELY (owner's rule, 15 Nov 2026, in their words: a Jambo panel's arrival moves only
   the first time a page is opened in a day, then again only after 5 hours have passed since it last played; any other
   visit is drawn at once, still; every contract counts as one page; never on a redraw, a tab change, Back or a
   refresh; remembered per person, per computer; less motion asked means never; Jambo's panels only) ----
   ONE watcher sees a panel painted (a five-part panel, the Dossier's card, Before you sign's list) and asks one
   question: is this page's arrival due? The first paint of a page in its window decides — a moving panel plays and
   the page is marked, a still one only marks it — so a later tab change, redraw or Back never plays. A reload and a
   Back are quiet (`jovArriveQuiet`). The motion itself is transform and opacity only (HOW THINGS MOVE). The panels that
   move are the drawing's fourteen: by their slot (JOV_MOVE_SLOTS) and the contract's card and checklist. */
var JOV_MOVE_SLOTS = new Set(['hb', 'ig', 'rdn', 'cal', 'ig-day', 'jl:negotiations', 'jl:approvals', 'jl:obligations', 'jl:migration', 'cun', 'jhn', 'pdob', 'dl2']);
var JOV_ARRIVE_GAP_MS = 5 * 3600 * 1000;
var JOV_ARRIVE_KEY = 'hati.v1.jovArrive';
var JOV_ARRIVE_SEL = '.jov5, .pd2-card.is-five, .pd2-sg.is-five';
var _jovQuietUntil = 0;
var _jovSeen = new WeakSet();
var _jovPlaying = new Map();   // page key -> when it began, so a repaint within the play joins it
function jovArriveQuiet(ms){ _jovQuietUntil = Date.now() + (ms || 2000); }
function jovReducedMotion(){ try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_){ globalThis.hatiQuiet?.('components:jovReducedMotion', _); return false; } }
function jovArriveStore(){
  const u = (typeof currentUser === 'function' && currentUser()) || null; const k = JOV_ARRIVE_KEY + ':' + String((u && u.id) || 'anon');
  return { get(){ try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (_){ globalThis.hatiQuiet?.('components:get', _); return {}; } },
    put(m){ try { localStorage.setItem(k, JSON.stringify(m)); } catch (_){ globalThis.hatiQuiet?.('components:put (3)', _);} } };
}
/* due: never played, played on another day, or 5 hours since it last played */
function jovArriveDue(key, now){
  now = now || Date.now();
  const last = Number(jovArriveStore().get()[key]) || 0;
  if (!last) return true;
  if (new Date(last).toDateString() !== new Date(now).toDateString()) return true;
  return now - last >= JOV_ARRIVE_GAP_MS;
}
function jovArriveMark(key, now){ const st = jovArriveStore(), m = st.get(); m[key] = now || Date.now(); st.put(m); }
/* the page a panel belongs to: a contract is one page; Home's faces each a page; every other page by its view */
function jovPageKeyOf(el){
  const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
  if (el.closest && el.closest('#ig-dock') && document.querySelector('#ig-dock [data-pd-head]') && typeof window.pdContract === 'function'){
    /* EVERY CONTRACT IS ONE PAGE (the owner's rule, 15 Nov 2026): going from one contract to the next is not an
       arrival — keyed by contract, the card rose again on every paper (the flash measure, 16 Nov 2026) */
    const c = pdContract(); if (c && c.id) return 'c'; }
  const v = String(st.view || '');
  const face = (v === 'dashboard' && typeof window.hbFace === 'function') ? ':' + hbFace() : '';
  /* Read down is its own page on the Board's face (P-41: it arrives with its panel, on the same rare beat) */
  const rd = face && typeof window.hbRdnUp === 'function' && window.hbRdnUp() ? ':rd' : '';
  return 'v:' + v + face + rd;
}
function jovMoves(el){
  if (el.matches('.pd2-card.is-five, .pd2-sg.is-five')) return true;
  const slot = String(el.getAttribute('data-jov-slot') || '');
  return JOV_MOVE_SLOTS.has(slot);
}
/* A COUNT-UP IS DRAWN OVER THE NUMBER, NEVER WRITTEN INTO IT (21 Nov 2026). The count used to write '0', '3', '7'…
   into the number's own text and put the true one back at the end, so for most of a second after an arrival the page
   SAID 0 — to a screen reader, to a copy, to anything reading the page (the Board's check read its four figures as
   0,0,0,0 while the book said 10,1,1,1) — and a repaint landing mid-count had to guess which text was whose. Now the
   number's text stays the true number throughout; the counting figure is painted over it (data-jov-count, its
   ::after, index.html) and taken away at the end, by the last frame or by a timer, since frames stop while hidden.
   A leading whole number only; "697M" counts 0…697, then M; never twice at once on one number. */
function jovCountOver(b){
  if (!b || b.hasAttribute('data-jov-count')) return;
  const m = String(b.textContent || '').match(/^(\d{1,6})(\D.*)?$/); if (!m) return;
  const to = Number(m[1]), rest = m[2] || ''; if (!to) return;
  const t0 = performance.now(), dur = 700, delay = 160, was = b.textContent;
  let done = false;
  const finish = () => { if (done) return; done = true; b.removeAttribute('data-jov-count'); };
  /* a redraw that writes a NEW number meanwhile wins: the count stops and the new number shows at once */
  const step = now => { if (done) return; if (!b.isConnected || b.textContent !== was) { finish(); return; }
    const k = Math.min(1, Math.max(0, (now - t0 - delay) / dur)); if (k >= 1) { finish(); return; }
    b.setAttribute('data-jov-count', Math.round(to * (1 - Math.pow(1 - k, 3))) + rest); requestAnimationFrame(step); };
  b.setAttribute('data-jov-count', '0' + rest); requestAnimationFrame(step);
  setTimeout(finish, delay + dur + 120);
}
/* the numbers count up from nothing to what they say */
function jovCountUp(el){
  /* the tiles' numbers, and the Board panel's ring ("4/12" counts 0…4, as drawn, P-39) */
  el.querySelectorAll('.jov5-g b, .hbw2-ring > b').forEach(jovCountOver);
}
function jovPlay(el){
  [...el.children].forEach((ch, i) => ch.style.setProperty('--jov-i', String(i)));
  el.querySelectorAll('.jov5-day, .jov5-cm, .pd2-sg-i, .pd2-spine.is-steps i').forEach((x, j) => x.style.setProperty('--jov-j', String(j)));
  el.classList.add('jov-arrive');
  jovCountUp(el);
  /* THE DOSSIER'S PARTS JOIN ITS CARD'S ARRIVAL (the Dossier L+S, step 1, 23 Nov 2026): when the card plays, the sections
     under it rise in turn, their small graphics draw and their counts climb — the same rare beat, never on their own */
  if (el.matches('.pd2-card.is-five')){ const g = el.closest('#pd-glance');
    if (g){ [...g.children].forEach((ch, i) => ch.style.setProperty('--pd2-i', String(i))); g.classList.add('pd2-arrive');
      g.querySelectorAll('[data-pd2-cu], .pd2-score-n').forEach(jovCountOver);
      setTimeout(() => { try { g.classList.remove('pd2-arrive'); } catch (_){ globalThis.hatiQuiet?.('components:jovPlay (1)', _);} }, 2400);
      /* THE PAPER SETTLES ONTO THE DESK (Round C, as drawn): once, with the card's rare arrival — a small lift and fade */
      const cv = document.getElementById('ig-canvas');
      if (cv && typeof cv.animate === 'function') try { cv.animate([{ opacity: 0.55, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' }); } catch (_){ globalThis.hatiQuiet?.('components:jovPlay (2)', _);} } }
  /* the Board's own figures, lines and bar join its panel's arrival (P-39), never on their own */
  if (el.getAttribute('data-jov-slot') === 'hb' && typeof window.hbArrivePage === 'function') try { window.hbArrivePage(); } catch (_){ globalThis.hatiQuiet?.('components:jovPlay (3)', _);}
  /* READ DOWN ARRIVES WITH ITS PANEL (P-41, as drawn): when its panel plays, the sheet's sentences rise in one after
     another, their graphics draw and the quarter bars grow — on the same rare beat, never on its own */
  const sheet = el.getAttribute('data-jov-slot') === 'rdn' && document.getElementById('rd-page');
  if (sheet){ sheet.querySelectorAll('.rd-row, .rd-q').forEach((x, i) => x.style.setProperty('--rd-i', String(i))); sheet.classList.add('rd-arrive'); }
  setTimeout(() => { try { el.classList.remove('jov-arrive'); if (sheet) sheet.classList.remove('rd-arrive'); } catch (_){ globalThis.hatiQuiet?.('components:jovPlay (4)', _);} }, 2200);
}
/* AN ARRIVAL IS A NEW PAGE, NOT A NEW ELEMENT: the panel a page keeps unchanged is not drawn again (NOTHING CHANGED,
   NOTHING WRITTEN), so the watcher asks which page the panel in sight belongs to; a page different from the last one
   is an arrival, the same page is a redraw or a tab change and never plays (a panel drawn within the first moments of
   a play joins it). */
var _jovLastKey = null;
var _jovKeyOf = new WeakMap();
function jovArriveSweep(nodes){
  const now = Date.now(), quiet = now < _jovQuietUntil || jovReducedMotion();
  const inHost = el => !!(el && el.isConnected && el.closest('#ig-dock, #ins-panel, #ai-panel, .jl-frame') && !(el.parentElement && el.parentElement.closest(JOV_ARRIVE_SEL)));
  const added = [];
  (nodes || []).forEach(n => { if (!n || n.nodeType !== 1) return;
    if (n.matches && n.matches(JOV_ARRIVE_SEL)) added.push(n);
    if (n.querySelectorAll) n.querySelectorAll(JOV_ARRIVE_SEL).forEach(x => added.push(x)); });
  const shown = [...document.querySelectorAll(JOV_ARRIVE_SEL)].filter(el => el.getClientRects().length > 0);
  /* each panel keeps the page it was drawn for; a panel still in sight from the page being left (the moment between
     the page's state turning and its panel being replaced) is not the new page's arrival */
  const cands = [...new Set(added.concat(shown))].filter(inHost).filter(el => {
    const k = jovPageKeyOf(el); if (!_jovKeyOf.has(el)) _jovKeyOf.set(el, k); return _jovKeyOf.get(el) === k; });
  if (!cands.length) return;
  const key = jovPageKeyOf(cands[0]);
  const began = _jovPlaying.get(key);
  if (key === _jovLastKey){
    /* a redraw: only a panel newly drawn within the play's first moments joins it */
    if (began && now - began < 900 && !quiet) added.filter(inHost).forEach(el => { if (!_jovSeen.has(el) && jovMoves(el)){ _jovSeen.add(el); jovPlay(el); } });
    return;
  }
  _jovLastKey = key;
  cands.forEach(el => _jovSeen.add(el));
  if (quiet || !jovArriveDue(key, now)) return;
  jovArriveMark(key, now);
  const moving = cands.filter(jovMoves);
  if (moving.length){ _jovPlaying.set(key, now); moving.forEach(jovPlay); }
}
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined' && !window._jovArriveWired){
  window._jovArriveWired = true;
  /* a reload is quiet: the pages it draws on the way back in are not arrivals */
  try { const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0]; if (nav && nav.type === 'reload') jovArriveQuiet(6000); } catch (_){ globalThis.hatiQuiet?.('components:load (5)', _);}
  const pend = []; let raf = 0, trail = 0;
  const flush = () => { raf = 0; const n = pend.splice(0); try { jovArriveSweep(n); } catch (_){ globalThis.hatiQuiet?.('components:flush', _);} };
  /* a kept panel comes back into sight by being shown, not drawn: one more look just after things settle */
  const later = () => { clearTimeout(trail); trail = setTimeout(() => { try { jovArriveSweep([]); } catch (_){ globalThis.hatiQuiet?.('components:later', _);} }, 160); };
  const start = () => new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) pend.push(n); })); if (!raf) raf = requestAnimationFrame(flush); later(); })
    .observe(document.body, { childList: true, subtree: true });
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
}

Object.assign(window, { jovCountOver, jovArriveQuiet, jovArriveDue, jovArriveMark, jovPageKeyOf, jovArriveSweep, JOV_MOVE_SLOTS, jov5HeadHtml, jov5MarkHtml });

/* ======================================================================================================================
   THE ONE EDIT POP-UP, THE LEGORA WAY (owner's pick by name, 19 Nov 2026: "use legora way"; drawn on today's pages)
   Every edit started in a side panel opens THIS sheet: 480 wide in the middle, never taller than the window allows, a
   serif headline, each line a label beside its words typed in place — NO boxes and NO edge that grows when pressed (the
   closing field rule, f1086) — what HaTi read quoted under its line with Use it, a list of more than LGP_PAGE rows paged
   (‹ 1–6 of 21 ›), more than fits a NEXT STEP (never a scroll), ONE black button then Cancel, Back on the left.
   A line Jambo filled from a person's words says so ("from your words"); nothing is saved before the black button.
   lgpHtml(o) builds it; lgpOpen(o) opens it in the one dialog (openModal, its own frame, no drawn head bar).
     o = { id, title, sub, subHtml, steps:{at, names[]}, jambo (a line: Jambo filled this in),
           rows:[{ k, id, value, ph, type:'text'|'email'|'tel'|'date'|'area'|'select', opts:[{v,t}], from, max,
                   quote:{ cite, words, use:{ label, attr } } }],
           html (extra body: a list, a hint), note (small words in the foot),
           primary:{ label, attr }, alt:{ label, attr } (a second, grey act), back:{ label, attr }, left:{ label, attr, danger }, cancelAttr }
   ====================================================================================================================== */
var LGP_W = '480px';
var LGP_PAGE = 6;
function _lgpT(k, v){ return (typeof i18t === 'function') ? i18t(k, v) : k; }
function lgpRowHtml(r){
  const E = esc, id = r.id ? ` id="${E(r.id)}" name="${E(r.id)}"` : '', ph = r.ph ? ` placeholder="${E(r.ph)}"` : '';
  const max = r.max ? ` maxlength="${Number(r.max)}"` : '';
  /* AN OWED BOX IS AMBER (owner, 1 Dec 2026, item 2, option A): `need` marks a box the sheet's main button refuses
     without; `needAny` names a group where one answer is enough (a name OR an email) — amber while all are empty */
  const nk = r.need || r.needAny ? ` data-need="1"${r.needAny ? ` data-need-any="${E(r.needAny)}"` : ''}${String(r.value == null ? '' : r.value).trim() ? '' : ' data-need-on="1"'}` : '';
  let ctl;
  if (r.type === 'select') ctl = `<select class="lgp-in"${id}>${(r.opts || []).map(o => `<option value="${E(o.v)}"${String(o.v) === String(r.value == null ? '' : r.value) ? ' selected' : ''}>${E(o.t)}</option>`).join('')}</select>`;
  else if (r.type === 'area') ctl = `<textarea class="lgp-in is-area" rows="3"${id}${ph}${max}${nk}>${E(r.value || '')}</textarea>`;
  else if (r.type === 'html') ctl = `<span class="lgp-in is-read">${r.valueHtml || ''}</span>`;
  else ctl = `<input class="lgp-in" type="${E(r.type || 'text')}" autocomplete="off"${id}${ph}${max}${nk} value="${E(r.value == null ? '' : r.value)}">`;
  const from = r.from ? `<span class="lgp-from">${E(_lgpT('lgp_from_words'))}</span>` : '';
  const q = r.quote && r.quote.words ? `<p class="lgp-quote">${E(r.quote.cite || '')}${r.quote.cite ? ': ' : ''}<q>${E(r.quote.words)}</q>${
    r.quote.use ? ` <button type="button" class="lgp-use" ${r.quote.use.attr || ''}>${E(r.quote.use.label)}</button>` : ''}</p>` : '';
  return `<label class="lgp-row${r.type === 'area' ? ' is-tall' : ''}${r.from ? ' is-from' : ''}"><span class="lgp-k">${E(r.k)}</span><span class="lgp-v">${ctl}${from}</span></label>${q}`;
}
/* a paged tick list: items [{id, on, off, label, stage, dot}], chips [{label, attr, on}]; attrs name the presses */
function lgpListHtml(o){
  const E = esc, items = o.items || [], per = o.per || LGP_PAGE, n = items.length;
  const pages = Math.max(1, Math.ceil(n / per)), at = Math.min(Math.max(1, o.page || 1), pages);
  const shown = items.slice((at - 1) * per, at * per);
  const chips = (o.chips || []).length ? `<div class="lgp-chips">${o.chips.map(c => `<button type="button" class="lgp-chip${c.on ? ' is-on' : ''}" ${c.attr || ''}>${E(c.label)}</button>`).join('')}</div>` : '';
  const rows = shown.map(x => `<label class="lgp-tick${x.off ? ' is-off' : ''}"><input type="checkbox" ${o.tickAttr || 'data-lgp-tick'}="${E(x.id)}"${x.on ? ' checked' : ''}${x.disabled ? ' disabled' : ''}><span class="lgp-tl">${E(x.label)}</span>${
    x.stage ? `<span class="lgp-stg"><i style="background:${E(x.dot || 'var(--color-neutral-400)')}"></i>${E(x.stage)}</span>` : ''}</label>`).join('');
  const foot = (o.said || pages > 1) ? `<div class="lgp-lfoot"><span>${E(o.said || '')}</span>${pages > 1 ? `<span class="lgp-pager"><button type="button" class="lgp-pg" ${o.pageAttr || 'data-lgp-page'}="${at - 1}"${at <= 1 ? ' disabled' : ''} aria-label="${E(_lgpT('lgp_prev'))}">‹</button>${E(_lgpT('lgp_of', { a: (at - 1) * per + 1, b: Math.min(at * per, n), n }))}<button type="button" class="lgp-pg" ${o.pageAttr || 'data-lgp-page'}="${at + 1}"${at >= pages ? ' disabled' : ''} aria-label="${E(_lgpT('lgp_next'))}">›</button></span>` : ''}</div>` : '';
  return `${chips}<div class="lgp-list">${rows || `<p class="lgp-none">${E(o.none || '')}</p>`}</div>${foot}`;
}
function lgpHtml(o){
  const E = esc;
  const steps = o.steps && (o.steps.names || []).length ? o.steps.names.map((s, i) => i + 1 === o.steps.at ? `<b>${E(s)}</b>` : E(s)).join(' · ') : '';
  const sub = o.subHtml || (o.sub ? E(o.sub) : '');
  const jb = o.jambo ? `<span class="lgp-jb"><i class="lgp-spark" aria-hidden="true"></i>${E(o.jambo)}</span>` : '';
  const head = `<div class="lgp-hd"><div class="lgp-ht"><h3 class="lgp-h">${E(o.title || '')}</h3>${steps ? `<p class="lgp-sub lgp-steps">${steps}</p>` : ''}${sub ? `<p class="lgp-sub">${sub}</p>` : ''}${jb ? `<p class="lgp-sub">${jb}</p>` : ''}</div>`
    + `<button type="button" class="lgp-x" data-lgp-close tabindex="-1" aria-label="${E(_lgpT('lgp_close'))}">${typeof icon === 'function' ? icon('x', 'w-4 h-4') : ''}</button></div>`;
  const body = `<div class="lgp-bd">${(o.rows || []).map(lgpRowHtml).join('')}${o.html || ''}${o.err ? `<p class="lgp-err" role="alert">${E(o.err)}</p>` : ''}</div>`;
  const left = o.back ? `<button type="button" class="ui-btn lgp-back" ${o.back.attr || ''}>‹ ${E(o.back.label || _lgpT('lgp_back'))}</button>`
    : o.left ? `<button type="button" class="lgp-left${o.left.danger ? ' is-danger' : ''}" ${o.left.attr || ''}>${E(o.left.label)}</button>` : '';
  const note = o.note ? `<span class="lgp-note">${E(o.note)}</span>` : '';
  const prim = o.primary ? `<button type="submit" class="ui-btn ui-btn-primary lgp-go${o.primary.danger ? ' is-danger' : ''}" ${o.primary.attr || ''}>${E(o.primary.label)}</button>` : '';
  const alt = o.alt ? `<button type="button" class="ui-btn" ${o.alt.attr || ''}>${E(o.alt.label)}</button>` : '';
  const cancel = o.noCancel ? '' : `<button type="button" class="ui-btn" ${lgpCancelAttr(o.cancelAttr)}>${E(o.cancelLabel || _lgpT('lgp_cancel'))}</button>`;
  return `<form class="lgp" ${o.id ? `id="${E(o.id)}"` : ''} ${o.attr || ''} novalidate>${head}${body}<div class="lgp-ft">${left}${note}<span class="lgp-sp"></span>${prim}${alt}${cancel}</div></form>`;
}
/* CANCEL ALWAYS CLOSES (brief 2 Dec 2026, bug 4: "Cancel doesn't work in Send the draft to [requester] to check … only ×
   closes it"): a sheet that marked its Cancel for the SAP foot (data-dlg-cancel) without wiring it by its own id lost
   data-lgp-close, the one close every sheet's Cancel answers to. A Cancel with no id of its own keeps it; one with an id
   is closed by its own handler, as before. */
function lgpCancelAttr(a){
  const s = String(a || '').trim();
  if (!s) return 'data-lgp-close';
  if (/\bdata-lgp-close\b/.test(s) || /\bid\s*=/.test(s)) return s;
  return s + ' data-lgp-close';
}
function lgpOpen(o){
  if (typeof openModal !== 'function') return null;
  openModal(o.stepped ? lgpStepsHtml(o) : lgpHtml(o), { maxWidth: LGP_W, ownFrame: true, label: o.title || '', onClose: o.onClose, onBeforeClose: o.onBeforeClose });
  const root = document.getElementById('modal-root');
  /* the cursor lands on the first line, after the dialog's own focus trap has run, with no ring (NO RING AFTER A PRESS) */
  const land = () => { const f = root && root.querySelector(o.focus || '.lgp .lgp-in:not([disabled])'); if (!f || o.focus === false) return;
    try { (typeof fieldFocus === 'function') ? fieldFocus(f, { focusVisible: false }) : f.focus({ preventScroll: true, focusVisible: false }); } catch (_){ globalThis.hatiQuiet?.('components:land', _);} };
  land(); if (typeof requestAnimationFrame === 'function') requestAnimationFrame(land);
  return root && root.querySelector('.lgp');
}
/* redraw the open sheet's body in place (a step, a page of the list) without the dialog arriving again */
function lgpRepaint(o){
  const root = document.getElementById('modal-root'), cur = root && root.querySelector('[role="dialog"] .lgp');
  if (!cur) return lgpOpen(o);
  const box = document.createElement('div'); box.innerHTML = lgpHtml(o);
  const next = box.firstElementChild; cur.replaceWith(next);
  return next;
}
/* A SHEET IN STEPS (openObligationForm's way, made one builder for the pop-ups moved later, 19 Nov 2026): every step's
   part is in o.html as <div data-lgp-step="n">, ALL inside the one form so the black act reads every field wherever the
   reader stands. The foot: ‹ Back (hidden on the first), o.leftHtml, then Next › (o.nextAttr) until the last step, where
   the black act (o.primary, type=button) takes its place, then Cancel. lgpOpen({ stepped:true, … }) opens it;
   lgpStepGo(form, n, names) shows step n. */
function lgpStepsHtml(o){
  const E = esc;
  const foot = `<div class="lgp-ft"><button type="button" class="ui-btn lgp-back" data-lgp-back ${o.backAttr || ''} hidden>‹ ${E(_lgpT('lgp_back'))}</button>${o.leftHtml || ''}<span class="lgp-sp"></span>`
    + `<button type="button" class="ui-btn ui-btn-primary lgp-go" data-lgp-next ${o.nextAttr || ''}>${E(o.nextLabel || _lgpT('of_next'))}</button>`
    + (o.primary ? `<button type="button" class="ui-btn ui-btn-primary lgp-go" data-lgp-act ${o.primary.attr || ''} hidden>${E(o.primary.label)}</button>` : '')
    + (o.noCancel ? '' : `<button type="button" class="ui-btn" ${lgpCancelAttr(o.cancelAttr)}>${E(o.cancelLabel || _lgpT('lgp_cancel'))}</button>`) + '</div></form>';
  return lgpHtml(Object.assign({}, o, { primary: null, back: null, left: null, note: '', attr: `data-lgp-steps ${o.attr || ''}` })).replace(/<div class="lgp-ft">[\s\S]*$/, () => foot);
}
function lgpStepGo(form, n, names){
  if (!form) return 0;
  const parts = Array.from(form.querySelectorAll('[data-lgp-step]')), last = parts.reduce((m, p) => Math.max(m, Number(p.getAttribute('data-lgp-step')) || 1), 1);
  n = Math.min(Math.max(1, Number(n) || 1), last);
  parts.forEach(p => { p.hidden = Number(p.getAttribute('data-lgp-step')) !== n; });
  const q = s => form.querySelector('.lgp-ft ' + s);
  if (q('[data-lgp-back]')) q('[data-lgp-back]').hidden = n <= 1;
  if (q('[data-lgp-next]')) q('[data-lgp-next]').hidden = n >= last;
  if (q('[data-lgp-act]')) q('[data-lgp-act]').hidden = n < last;
  const st = form.querySelector('.lgp-steps');
  if (st && names) st.innerHTML = names.map((s, i) => i + 1 === n ? `<b>${esc(s)}</b>` : esc(s)).join(' · ');
  form.setAttribute('data-lgp-at', String(n));
  return n;
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !document._lgpWired){ document._lgpWired = true;
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target.closest('.lgp [data-lgp-close]') : null;
    if (!t) return; e.preventDefault(); if (typeof closeModalGuarded === 'function') Promise.resolve(closeModalGuarded()).catch(err => globalThis.hatiQuiet?.('components:load (6)', err)); else if (typeof closeModal === 'function') closeModal();
  });
  /* a sheet's form never leaves the page: its own handlers act on the press (submit) or on its button (click) */
  document.addEventListener('submit', e => { if (e.target && e.target.classList && e.target.classList.contains('lgp')){ e.preventDefault();
    /* a sheet in steps: Enter presses what the foot shows (Next ›, or the black act on the last step) */
    if (e.target.hasAttribute('data-lgp-steps')){ const go = e.target.querySelector('.lgp-ft .lgp-go:not([hidden])'); if (go) go.click(); } } }, true);
}
/* A POP-UP'S DROPDOWN LIST IS NEVER CUT BY THE POP-UP (owner, 26 Nov 2026, of the desk's Add someone: "the drop down
   disappears inside the pop up instead of being out so you can see the list"): a list opened under a box inside a pop-up
   stands over everything at the box's width, under it (or above it where the window has no room below), wherever the
   pop-up's own scroller ends; it follows the box while the pop-up scrolls or the window changes size. Measured after it
   is placed, so a frame that is still arriving (moved or scaled) is allowed for. */
var POP_LIST_Z = 90;   // over the dialog (80), under the toasts (110)
/* ONE POP-UP AT A TIME, ACROSS HaTi (brief 2 Dec 2026, bug 19: "opening one closes any other"): every dropdown, date
   picker and menu says it is opening with its own close; the one open before it is closed first */
let _popOneClose = null;
function popOneOpen(close){
  const prev = _popOneClose; _popOneClose = close || null;
  if (prev && prev !== close) try { prev(); } catch (_){ globalThis.hatiQuiet?.('components:popOneOpen', _); /* gone already */ }
}
function popListFloat(list, anchor){
  if (!list || !anchor || typeof window === 'undefined') return false;
  const place = () => {
    if (list.hidden || !list.isConnected || !anchor.isConnected) return;
    const a = anchor.getBoundingClientRect(), vh = window.innerHeight || 800;
    /* placed where the whole list fits, below first; never past the window's edge (MK-527 fix 11, the same fault as
       selectMenuOpen's: a list with too little room ran off the window) */
    const full = Math.min(320, list.scrollHeight || 320);
    const below = vh - a.bottom - 8, above = a.top - 8, up = full > below && above > below;
    const room = Math.max(1, Math.min(320, up ? above : below));
    const S = list.style;
    S.position = 'fixed'; S.zIndex = String(POP_LIST_Z); S.margin = '0'; S.right = 'auto'; S.bottom = 'auto';
    S.width = Math.round(a.width) + 'px'; S.maxHeight = Math.round(room) + 'px'; S.overflowY = 'auto';
    S.left = Math.round(a.left) + 'px'; S.top = '0px';
    const h = list.offsetHeight || 0;
    const want = { x: a.left, y: up ? a.top - 2 - Math.min(h, room) : a.bottom + 2 };
    S.top = Math.round(want.y) + 'px';
    /* a moved or scaled frame makes "fixed" its own: the difference is put back */
    const r = list.getBoundingClientRect();
    if (Math.abs(r.left - want.x) > 1) S.left = Math.round(a.left + (want.x - r.left)) + 'px';
    if (Math.abs(r.top - want.y) > 1) S.top = Math.round(want.y + (want.y - r.top)) + 'px';
  };
  place();
  if (!list._popFloat){
    list._popFloat = place;
    window.addEventListener('scroll', () => { if (list.isConnected) list._popFloat(); }, true);
    window.addEventListener('resize', () => { if (list.isConnected) list._popFloat(); });
  } else list._popFloat = place;
  return true;
}
/* THE WAVE ON EVERY POP-UP (owner, 24 Nov 2026: "Build it on every edit pop-up", then, after an audit, "All pop-ups,
   not pages"): ONE helper puts Jambo's moving weave across the top of a pop-up's FRAME (its look: index.html
   .lgp-wave) — the edit sheets, the older pop-ups (pickers, compare windows, the timeline), the yes/no and "why?"
   boxes and the duties sheet over the page alike. NOT a page drawn in the middle (data-dlg-page), the Send screen
   (data-sh-page, [data-share-sap]) nor New agreement (#na-root): pages carry no wave (serious work). TWO watchers, so
   no builder can forget it: the one dialog (#modal-root, its whole tree) and the layers put straight on the page
   (document.body's own children: confirm, prompt, end or pause, the duties sheet). Writes nothing but the strip; a
   frame that already carries one is left alone, so a redraw never stacks two. */
var LGP_WAVE_HTML = '<i class="lgp-wave" aria-hidden="true"><b class="lgp-wv-a"></b><b class="lgp-wv-b"></b></i>';
var POP_WAVE_FRAME = '.modal-in, .dts-card';
var POP_WAVE_NOT = '[data-dlg-page], [data-sh-page]';
var POP_WAVE_NOT_INSIDE = '#na-root, [data-share-sap]';
function popWaveSkips(f){
  try { return f.matches(POP_WAVE_NOT) || !!f.querySelector(POP_WAVE_NOT_INSIDE); } catch (_){ globalThis.hatiQuiet?.('components:popWaveSkips', _); return true; }
}
function lgpWaveSweep(root){
  if (!root || typeof root.querySelectorAll !== 'function') return 0;
  const frames = Array.from(root.querySelectorAll(POP_WAVE_FRAME));
  if (root.matches && root.matches(POP_WAVE_FRAME)) frames.unshift(root);
  let n = 0;
  for (const f of frames){
    const has = Array.from(f.children).find(k => k.classList && k.classList.contains('lgp-wave'));
    if (popWaveSkips(f)){ if (has){ has.remove(); f.classList.remove('has-pop-wave'); } continue; }
    if (!has){ f.insertAdjacentHTML('afterbegin', LGP_WAVE_HTML); f.classList.add('has-pop-wave'); n++; }
    popWaveFit(f);
  }
  return n;
}
/* THE RIBBON (owner's pick, 24 Nov 2026): the strip stops where the title's first letter starts — measured from the
   frame's top to the top of the title's own words (a range, not the box, so the title's padding is not counted), in the
   frame's own points even while it arrives scaled; no title, or nothing laid out yet, keeps the rule's 18px */
var POP_WAVE_TITLE = '.lgp-h, h1, h2, h3, .rvd-title, .dlg-h';
var POP_WAVE_MAX = 84;
function popWaveFit(f){
  try {
    const t = f.querySelector(POP_WAVE_TITLE); if (!t || typeof document.createRange !== 'function') return null;
    const r = document.createRange(); r.selectNodeContents(t);
    const a = f.getBoundingClientRect(), b = r.getBoundingClientRect();
    if (!a.height || !b.height || !f.offsetHeight) return null;
    const k = a.height / f.offsetHeight || 1;
    const h = Math.round((b.top - a.top) / k);
    if (!(h > 4) || h > POP_WAVE_MAX) return null;
    const v = h + 'px'; if (f.style.getPropertyValue('--pw-h') !== v) f.style.setProperty('--pw-h', v);
    return h;
  } catch (_){ globalThis.hatiQuiet?.('components:popWaveFit', _); return null; }
}
var _lgpWaveObs = null;
function lgpWaveWatch(){
  if (_lgpWaveObs || typeof document === 'undefined' || typeof MutationObserver !== 'function' || !document.body) return false;
  const mr = document.getElementById('modal-root');
  if (!mr) return false;
  _lgpWaveObs = new MutationObserver(() => lgpWaveSweep(mr));
  _lgpWaveObs.observe(mr, { childList: true, subtree: true });
  /* the layers put straight on the page: only body's own children are watched (a toast or a menu costs one test) */
  const onBody = new MutationObserver(recs => { for (const r of recs) for (const x of r.addedNodes) if (x.nodeType === 1 && x !== mr) lgpWaveSweep(x); });
  onBody.observe(document.body, { childList: true });
  lgpWaveSweep(mr);
  return true;
}
if (typeof document !== 'undefined'){
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lgpWaveWatch, { once: true });
  else lgpWaveWatch();
}
Object.assign(window, { popListFloat, POP_LIST_Z });
Object.assign(window, { LGP_WAVE_HTML, POP_WAVE_FRAME, POP_WAVE_TITLE, lgpWaveSweep, popWaveFit, lgpWaveWatch });
Object.assign(window, { lgpCancelAttr, popOneOpen, LGP_W, LGP_PAGE, lgpHtml, lgpRowHtml, lgpListHtml, lgpOpen, lgpRepaint, lgpStepsHtml, lgpStepGo });

/* ═══ E16 B2 — NO CODE IN THE PAGE'S HTML (browser attacks audit, 10 Dec 2026) ═══
   The page rules no longer let code written INTO the page run ('unsafe-inline' is gone from script-src), so a slip in
   escaping cannot become a running script. The handful of on…="…" attributes HaTi drew itself are now marks that
   these listeners read — same look, same press:
   - data-press="<act>"  a press does one of PRESS_ACTS (a fixed list; the attribute names an act, it is never code)
   - data-press-stop     a press inside stops there, as event.stopPropagation() on that element did
   - data-hover-bg / data-rest-bg, data-hover-border / data-rest-border, data-hover-shadow / data-rest-shadow,
     data-hover-child-bg / data-rest-child-bg (its first child; kept while data-drag is set)  pointing at it, and away */
const PRESS_ACTS = {
  'close-modal': () => { if (typeof window.closeModal === 'function') window.closeModal(); },
  'go-dashboard': () => { if (typeof window.setView === 'function') window.setView('dashboard'); },
  'renumber': b => { if (typeof window.negoRenumberOpen === 'function') window.negoRenumberOpen(b.getAttribute('data-renumber-open')); },
};
const HOVER_SEL = '[data-hover-bg],[data-hover-border],[data-hover-shadow],[data-hover-child-bg]';
function hoverPaint(el, on){
  const k = on ? 'hover' : 'rest', d = el.dataset;
  if (d.hoverBg != null) el.style.background = d[k + 'Bg'] || '';
  if (d.hoverBorder != null) el.style.borderColor = d[k + 'Border'] || '';
  if (d.hoverShadow != null) el.style.boxShadow = d[k + 'Shadow'] || '';
  if (d.hoverChildBg != null && el.firstElementChild && (on || !d.drag)) el.firstElementChild.style.background = d[k + 'ChildBg'] || '';
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !window.__pressWired) {
  window.__pressWired = true;
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const stop = t.closest('[data-press-stop]');
    if (stop) stop.addEventListener('click', ev => ev.stopPropagation(), { once: true });
  }, true);
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-press]') : null;
    if (!b || b.disabled) return;
    const act = PRESS_ACTS[b.getAttribute('data-press')]; if (act) act(b, e);
  });
  document.addEventListener('mouseover', e => {
    const el = e.target && e.target.closest ? e.target.closest(HOVER_SEL) : null;
    if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) hoverPaint(el, true);
  });
  document.addEventListener('mouseout', e => {
    const el = e.target && e.target.closest ? e.target.closest(HOVER_SEL) : null;
    if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) hoverPaint(el, false);
  });
}
Object.assign(window, { PRESS_ACTS, hoverPaint });
