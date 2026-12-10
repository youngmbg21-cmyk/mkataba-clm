// HaTi — Template Builder (Phase B of the Template Library).
//
// Edits exactly one DRAFT version of a library template: blocks (headings,
// fixed wording, field groups, signature blocks, a branding header) and the
// typed fields the wording refers to as {{placeholders}}. The server refuses
// edits to anything but a draft, so this screen can never touch a published
// version no matter what it sends.
//
// The AI upload route (Phase D) lands its output HERE — this builder is the
// one place template content is shaped, whichever door it came in through.

let _tb = null; // { tid, vid, template, versionNumber, blocks[], fields[], dirty }

const TB_BLOCK_META = {
  heading:         { get label(){ return i18t('tb_heading'); },          get tip(){ return i18t('tb_tip_heading'); } },
  fixed_text:      { get label(){ return i18t('tb_fixed_wording'); },    get tip(){ return i18t('tb_tip_fixed'); } },
  field_group:     { get label(){ return i18t('tb_wording_blanks'); }, get tip(){ return i18t('tb_tip_blanks'); } },
  signature_block: { get label(){ return i18t('tb_signature_block'); },  get tip(){ return i18t('tb_tip_sign'); } },
  branding:        { get label(){ return i18t('tb_branding_header'); },  get tip(){ return i18t('tb_tip_branding'); } },
};

/* ═══════ THE DRAFT IS KEPT WHEN YOU PRESS ANYTHING ELSE (17 Sep 2026) ═══════
   The build plan's upgrade 1. This screen was the one place in HaTi where an
   hour's work could vanish on a single press. A draft version lived only in
   what had been typed until somebody pressed Save draft, and EVERY OTHER WAY
   OUT threw it away: Back asked and then discarded, and a press on any sidebar
   door did not even ask — the builder is not a view, so setView replaces
   #content underneath it and viewLayersClosed (js/app.js) knows only about the
   clause editor.

   SO THE FIX IS THE KEEPING, NOT A SECOND WARNING. A guard on every navigation
   would be an interruption on a page that is now safe, and it could not cover
   a refresh or a closed tab anyway. The work being there when you come back
   answers "anything else"; a question cannot.

   IT IS THIS BROWSER'S, AND THE SCREEN SAYS SO. A kept draft never reaches the
   server and never follows anybody to another machine, so the strip prints
   "Draft kept", never "Saved". Save draft is still the one thing that writes a
   version, and Publish still goes through the Design step. A KEPT DRAFT IS NOT
   A SAVED VERSION.

   AND IT NEVER SPEAKS OVER SOMEBODY ELSE'S SAVE. Each draft records `base`, a
   fingerprint of exactly what the server served when it was taken. Where the
   stored draft version has moved since — a colleague pressed Save — the
   restore is ASKED rather than made: putting stale wording silently back over
   a saved version is the fault class this change exists to close, not one to
   introduce at the other end.
   ========================================================================= */
const TB_DRAFT_KEY = 'hati.v1.tbDrafts';
const TB_DRAFT_MAX = 6;    /* how many template versions may hold a kept draft at once */
const TB_DRAFT_MS = 800;   /* the debounce — well under the time one sentence takes to type */
const tbDraftId = (tid, vid) => `${tid}:${vid}`;
/* ---- A BLOCK AS THE BUILDER HOLDS IT, AND AS IT TRAVELS (24 Sep 2026) ----
   `format: 'rich'` rides with a block copied from a document — its content is
   the document's own markup (see TPLFORM_RICH in js/templateform.js). It is
   carried ONLY where it says something, so a plain block is the same three
   keys it always was, on the way in, on the way out and in the kept draft. */
const tbBlockCopy = (b, k) => ({ blockType: b.blockType, content: b.content,
  ...(b.format === 'rich' ? { format: 'rich' } : {}), ...(k != null ? { _k: k } : {}) });
const tbBlockOut = (b, i) => ({ ...(i != null ? { orderIndex: i } : {}), blockType: b.blockType, content: b.content,
  ...(b.format === 'rich' ? { format: 'rich' } : {}) });
const tbRich = b => !!b && b.format === 'rich';
/* The words of a block — what Copilot, the playbook count and every list on
   the rail read. The shared projection where it is on the stage. */
const tbBlockText = b => (typeof tplFormBlockText === 'function' ? tplFormBlockText(b)
  : tbRich(b) ? String((b && b.content) || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : String((b && b.content) || ''));
/* THE FINGERPRINT IS OVER EXACTLY THE TWO SHAPES tbSave WRITES, in tbSave's
   own order, so "has the server moved" is asked of the same bytes the server
   was given. It is a cheap equality and nothing else — not a seal, not a
   version, and never shown to anybody. */
function tbDraftBase(blocks, fields) {
  try {
    /* `format` joins only where it says something, so every plain template's
       fingerprint — and every draft kept before rich blocks existed — is
       byte-identical to what it was. */
    return JSON.stringify([
      (blocks || []).map(b => (b.format === 'rich' ? [b.blockType, b.content, 'rich'] : [b.blockType, b.content])),
      (fields || []).map(f => [f.fieldKey, f.label, f.fieldType, f.control, !!f.required,
        f.defaultValue || '', (f.options || []).join('')]),
    ]);
  } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbDraftBase', _); return ''; }
}
function tbDraftAll() {
  try {
    const m = JSON.parse(localStorage.getItem(TB_DRAFT_KEY));
    return (m && typeof m === 'object' && !Array.isArray(m)) ? m : {};
  } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbDraftAll', _); return {}; }
}
function tbDraftRead(tid, vid) {
  const d = tbDraftAll()[tbDraftId(tid, vid)];
  return (d && Array.isArray(d.blocks) && Array.isArray(d.fields)) ? d : null;
}
function tbDraftDrop(tid, vid) {
  try {
    const m = tbDraftAll(); delete m[tbDraftId(tid, vid)];
    localStorage.setItem(TB_DRAFT_KEY, JSON.stringify(m));
  } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbDraftDrop', _);}
}
/* TRUE ONLY WHERE IT REALLY LANDED. A private window, blocked site data or a
   full quota all refuse, and that refusal is a FACT the strip has to carry:
   for a draft nobody could keep, the old "Unsaved changes" warning is the
   honest sentence and the old blocking guard is the honest guard. So this
   answers whether it wrote, and nothing above it guesses. */
function tbDraftKeep() {
  if (!_tb) return false;
  try {
    const m = tbDraftAll();
    m[tbDraftId(_tb.tid, _tb.vid)] = {
      tid: _tb.tid, vid: _tb.vid, versionNumber: _tb.versionNumber,
      /* The client key `_k` is left behind deliberately: it is this sitting's
         own and tbAdopt mints it again, exactly as tbSave strips it. */
      blocks: _tb.blocks.map(b => tbBlockOut(b)),
      fields: _tb.fields.map(f => ({ ...f })),
      base: _tb.base || '', at: new Date().toISOString(),
    };
    /* BOUNDED, OLDEST OUT FIRST. A store that only ever grows is a quota
       failure waiting for the longest-serving browser in the workspace — and
       the one it would refuse is whichever draft is being typed that day. */
    const ks = Object.keys(m).sort((a, b) => String((m[a] || {}).at).localeCompare(String((m[b] || {}).at)));
    while (ks.length > TB_DRAFT_MAX) delete m[ks.shift()];
    localStorage.setItem(TB_DRAFT_KEY, JSON.stringify(m));
    return true;
  } catch (_) { return false; }
}
const tbDraftWhen = iso => {
  try {
    return new Date(iso).toLocaleTimeString(typeof langLocale === 'function' ? langLocale() : undefined,
      { hour: '2-digit', minute: '2-digit' });
  } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbDraftWhen', _); return ''; }
};
/* Putting a kept draft in place of what the server served. `_k` is minted
   again here rather than carried: it is an index into THIS sitting and `seq`
   counts from it, so a key from another sitting would collide with the next
   block anybody adds. */
function tbAdopt(d) {
  _tb.blocks = (d.blocks || []).map((b, i) => tbBlockCopy(b, i + 1));
  _tb.fields = (d.fields || []).map(f => ({ ...f }));
  _tb.seq = _tb.blocks.length;
  _tb.dirty = true; _tb.kept = true; _tb.restoredAt = tbDraftWhen(d.at);
}

/* ---- ONE FUNNEL: NOTHING MARKS THIS PAGE DIRTY WITHOUT KEEPING IT ----
   Nine presses used to write `_tb.dirty = true` on their own. They all come
   here now, so a tenth cannot be added that moves the wording and forgets the
   draft — which is the shape this fault had in the first place. The FIRST
   touch of a sitting writes synchronously, so the strip the caller is about to
   repaint is already true; every one after it is debounced. */
let _tbKeepTimer = null;
function tbKeepCancel() { if (_tbKeepTimer) { clearTimeout(_tbKeepTimer); _tbKeepTimer = null; } }
function tbKeepNow() { tbKeepCancel(); if (!_tb) return false; _tb.kept = tbDraftKeep(); return _tb.kept; }
function tbTouch() {
  if (!_tb) return;
  const first = !_tb.dirty;
  _tb.dirty = true;
  _tb.restoredAt = null;   /* typing over a restored draft makes it this sitting's */
  tbAutoSoon();
  if (first) return void tbKeepNow();
  tbKeepCancel();
  _tbKeepTimer = setTimeout(() => { _tbKeepTimer = null; if (!_tb) return; tbKeepNow(); tbPatchDirty(); }, TB_DRAFT_MS);
}
/* The record is on the server now, so a restore would put stale wording back
   over a version somebody has saved. One caller: tbSave, both branches. */
function tbDraftSettled() {
  tbKeepCancel();
  tbDraftDrop(_tb.tid, _tb.vid);
  _tb.dirty = false; _tb.kept = false; _tb.restoredAt = null;
  _tb.base = tbDraftBase(_tb.blocks, _tb.fields);
}

async function openTemplateBuilder(tid, vid, opts = {}) {
  if (window.tplLibCancelPending) tplLibCancelPending(); // a stale library list must not paint over the builder
  tbKeepCancel();   /* a timer still holding the LAST template must not fire under this one */
  let t, v;
  /* THE BUILDER ARRIVES IN ONE STEP (owner, 15 Nov 2026: "it first flashes the our paper page before going to
     builder. This is unacceptable"): a door that has to close a page or change the view first hands that over as
     opts.arrive, run only once the template is read and in the same moment the Builder is drawn — so no page is
     shown on the way. With arrive, a failure is THROWN to the door (its button and its own line say it), never a
     toast over a page that stayed put. */
  const arrive = typeof opts.arrive === 'function' ? opts.arrive : null;
  try {
    t = await api('templates/' + tid);
    v = await api(`templates/${tid}/versions/${vid}`);
  } catch (e) { if (arrive) throw e; toast(e.message, 'err'); return; }
  if (v.version.status !== 'draft') { const why = i18t('tb_not_draft', { n: v.version.versionNumber, status: v.version.status }); if (arrive) throw new Error(why); toast(why, 'err'); return; }
  if (arrive) { arrive(); if (window.tplLibCancelPending) tplLibCancelPending(); /* the page arrive drew starts no list that paints over this */ }
  _tb = {
    tid, vid, template: t.template, versionNumber: v.version.versionNumber,
    /* Delete draft (More ▾) reads these: the server's own "may manage", and whether any version ever left draft */
    canManage: !!t.canManage, everPublished: (t.versions || []).some(x => x && x.status && x.status !== 'draft'),
    /* `_k` IS A CLIENT KEY AND NEVER TRAVELS. A section's ask box, its answer
       and its busy state are held against the HEADING BLOCK it belongs to, and
       an index moves the moment somebody presses an arrow. tbSave maps every
       block to {orderIndex, blockType, content}, so this cannot reach the
       server however long it lives here. */
    blocks: v.blocks.map((b, i) => tbBlockCopy(b, i + 1)),
    fields: v.fields.map(f => ({
      fieldKey: f.field_key, label: f.label, section: f.section || '', fieldType: f.field_type,
      control: f.control, options: f.options || [], required: f.required,
      defaultValue: f.default_value || '', helpText: f.help_text || '',
      detectionConfidence: f.detection_confidence, humanReviewed: f.human_reviewed,
    })),
    dirty: false,
    /* Prompt & Build, per sitting and in memory: what was typed into each
       section's ask box, the answer waiting on each one, the outline proposal
       not yet added, and what Copilot has been asked for on this template. */
    seq: v.blocks.length, ask: {}, outline: null, said: '', reads: 0,
    /* The paper and the rail (13 Sep 2026): the thread each section keeps, the
       outline's line of intent per heading, the sections tagged as context,
       the section in hand, the rail's tab, and whether Copilot is walking the
       template section by section. All per sitting, none of it travels. */
    thread: {}, intent: {}, ctx: [], focus: null, tab: 'build', walk: false, refine: null, lastReceipt: null, busy: null,
    /* What the server just served, what this browser is keeping, and whether a
       kept draft was put back on the way in. */
    base: '', kept: false, restoredAt: null,
  };
  _tb.base = tbDraftBase(_tb.blocks, _tb.fields);

  /* ---- AND THE DRAFT COMES BACK ----
     Four answers, and only one of them asks. A draft that says nothing the
     server does not already hold is dropped rather than announced: telling
     somebody their work was restored when it was already saved teaches them to
     stop believing the line. */
  const kept = tbDraftRead(tid, vid);
  const moved = kept && kept.base !== _tb.base;                        /* somebody else saved under it */
  const same = kept && tbDraftBase(kept.blocks, kept.fields) === _tb.base;
  if (kept && same) tbDraftDrop(tid, vid);
  else if (kept && !moved) tbAdopt(kept);

  /* The section in hand at open is the first one still to write, else the
     first — so the rail has something to say before anything is pressed. */
  /* a section that already reads like a note is said on its thread, and is the one in hand */
  const noted = tbNotesOnPaper();
  const secs = tbSections(); const first = noted || secs.find(x => tbSectionOwes(x)) || secs[0];
  /* ARRIVING FROM THE ONE DOOR (24 Sep 2026): the start says what Copilot's
     first move is, and that move LEADS the rail — so no section is in hand
     yet. This stays the open's ONE write of the section in hand (tbFocus is
     the only other), which is why the start does not write it itself. */
  _tb.focus = first && !opts.start ? first.k : null;
  /* ROUND 21 AS DRAWN: a template with sections opens on the Outline tab of
     Jambo's panel (the section in hand lit there); an empty one, or one that
     arrives with a first move (the one door's start), on Build */
  if (secs.length && !opts.start) _tb.tab = noted ? 'build' : 'outline';
  /* a proposal the reader skipped for this template stays skipped */
  _tb.decided = { kept: [], left: tbSkippedOf(), neg: [] };
  if (opts.start) tbStartWith(opts.start);
  /* A fresh open is a NAVIGATION and lands at the top of the paper — the place
     tbPaint holds is a repaint's, never another template's. */
  tbPaint({ fresh: true });
  if (_tb.start && _tb.start.kind === 'template') Promise.resolve(tbBlanksFirst()).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:openTemplateBuilder', err));
  /* kept on the Shelf's paper: the Builder opens already holding them (the same press as Add N sections) */
  if (_tb.start && _tb.start.kind === 'scratch' && _tb.start.add && _tb.outline && Array.isArray(_tb.outline.sections) && _tb.outline.sections.some(x => x.on))
    tbOutlineAdd({ walk: _tb.start.walk !== false });
  /* FROM NOTHING, JAMBO WRITES THE WHOLE FIRST DRAFT AT ONCE (owner, 2 Dec 2026: "create from nothing … build the whole
     contract, then legal can edit clause by clause"; was only for a request, brief 2 Dec 2026 Process B): the sentence
     typed on From nothing was the press that asked; Legal then edits section by section (Apply all, or One by one).
     "I'll write them myself" (walk:false) is the other choice: the sections open empty, nothing drafted */
  /* the library's approved clauses fill some sections first; the whole draft writes the rest (5 Dec 2026: with five
     library clauses in, "every section owes" was never true and Write the whole contract drafted nothing) */
  if (_tb.start && _tb.start.kind === 'scratch' && _tb.start.walk !== false && _tb.said && tbSections().length && tbSections().some(tbSectionOwes)) {
    _tb.scope = 'all'; tbWholeStart(_tb.said, { first: true });
  }
  /* THE CONFLICT IS ASKED OVER THE SERVER'S OWN WORDING, never before it: the
     reader is being asked whether to put their draft back over what is on the
     screen, so what is on the screen has to be the version. */
  if (kept && moved && !same) tbAskRestore(kept);
}

/* The one conflict door. Cancel keeps the draft where it is — untouched and
   still there next time — because a reader who is not sure is not the person
   to throw an hour away. */
function tbAskRestore(d) {
  if (typeof confirmDialog !== 'function') return;
  confirmDialog({
    title: i18t('tb_kept_moved_title'),
    message: i18t('tb_kept_moved_msg', { at: tbDraftWhen(d.at) }),
    confirmLabel: i18t('tb_kept_moved_go'), cancelLabel: i18t('tb_kept_moved_stay'),
  }).then(ok => {
    if (!ok || !_tb || _tb.vid !== d.vid) return;
    tbAdopt(d); tbPaint();
  }).catch((err) => { globalThis.hatiQuiet?.('views/templatebuilder:tbAskRestore', err);});
}

/* ═══════════════════════════ PROMPT & BUILD ═══════════════════════════
   An ask box on every section: say what the section should do, and Copilot
   writes it — out of this workspace's own clause library first, its playbook
   second, and its own drafting last, saying every time which.

   THE BLOCK LIST IS UNCHANGED. A section is a HEADING block plus the wording
   blocks that follow it until the next heading — a reading over the flat list
   the server already stores, never a new shape. Nothing here moves a block,
   and tbSave writes exactly what it always wrote.

   NOTHING ARRIVES UNSEEN. Every answer lands in a CARD above the section with
   Use this / Try again / Write it myself under it; the wording only becomes
   the block's content when a person presses. The plain textarea is untouched
   and still the first thing on the row.
   ===================================================================== */

/* ---- ONE READING OF WHAT A SECTION IS ---- */
function tbSections(blocks) {
  const out = []; let cur = null;
  const bs = blocks || (_tb && _tb.blocks) || [];
  bs.forEach((b, i) => {
    if (b.blockType === 'heading') { cur = { k: b._k, head: tbRich(b) ? tbBlockText(b).replace(/\s+/g, ' ').trim() : (b.content || ''), headIndex: i, body: [] }; out.push(cur); return; }
    if (cur && (b.blockType === 'fixed_text' || b.blockType === 'field_group')) cur.body.push(i);
  });
  return out;
}
const tbSectionAt = k => tbSections().find(s => s.k === k) || null;
const tbSectionText = (sec, blocks) => { const bs = Array.isArray(blocks) ? blocks : (_tb && _tb.blocks) || [];
  return sec ? sec.body.map(i => (bs[i] ? tbBlockText(bs[i]) : '')).join('\n\n').trim() : ''; };
/* ---- A COPIED HEADING OWES NO WORDING (24 Sep 2026) ----
   A section is still to write where its heading was written HERE and nothing
   stands under it. A heading copied from a document is that document's own
   structure — "43 Termination Management Plan" over 43.1, a "Clause 2" line
   over its title, an annex label — and the copy promised that no word
   changed, so nothing is missing under it. Measured on the owner's SaaS
   agreement: 18 of its 118 copied headings stand over nothing, and every one
   was offered a "write this section" prompt and counted as unwritten. ONE
   reading, asked by the paper's prompt, the rail's count, its walk, the
   section in hand at open, and the question Publish asks. */
function tbSectionOwes(sec, blocks) {
  /* passed straight to .some/.every/.filter the second argument is the INDEX — only a list of blocks is a paper */
  if (!Array.isArray(blocks)) blocks = undefined;
  if (!sec || tbSectionText(sec, blocks)) return false;
  const bs = blocks || (_tb && _tb.blocks) || [];
  /* THE PAPER'S TITLE OWES NO WORDING (MK-527 fix 9): an empty heading that stands alone as the title is the title */
  if (sec.headIndex === tbTitleIndex(bs)) return false;
  return !tbRich(bs[sec.headIndex]);
}

/* ---- YOUR OWN PAPER, BEFORE ANY SPEND ----
   CLAUSE_KINDS (js/clausemodel.js) is the product's own heading vocabulary and
   the clause library is keyed on the same categories, so a heading reading
   "Confidentiality" finds the workspace's own mutual-confidentiality wording
   with no model in the room. Read through `window` with a guard: a stage that
   carries the builder but not the clause model offers nothing rather than
   throwing. */
function tbKindOf(head) {
  const KINDS = (typeof window !== 'undefined' && window.CLAUSE_KINDS) || null;
  const h = String(head || '').trim();
  if (!KINDS || !h) return null;
  for (const t of KINDS) if ((t.head && t.head.test(h)) || t.re.test(h)) return t;
  return null;
}
function tbLibraryFor(head) {
  const t = tbKindOf(head); if (!t) return null;
  const lib = (typeof window.clauseLibrary === 'function') ? (clauseLibrary() || []) : [];
  /* `preferred` is a getter on the built-ins (it names the market's own law and
     currency), so it is read here and never spread — the getter trap THE MAP
     names four times over. */
  const e = lib.find(c => c && c.category === t.category);
  const pref = e ? String(e.preferred || '') : '';
  return pref ? { entry: e, kind: t, name: String(e.name || t.category), preferred: pref } : null;
}

/* ---- WHICH BOOK THIS TEMPLATE IS COUNTED AGAINST ----
   playbookKeyFor() reads a CONTRACT — its type and its stream — and a template
   in the builder is neither. Only the two categories that map to a book without
   guessing are mapped; everything else counts against the baseline, and the
   card prints the book's own label so the reader is never left guessing which
   one answered. */
const TB_ASK_MAX = 400;
const TB_PB_KEY = { nda: 'nda', procurement: 'supply' };
/* THE PLAYBOOK FOLLOWS THE KIND OF PAPER ITS NAME SAYS (owner, 3 Dec 2026, MK-527 fix 12: "Quality & rejection", a goods
   clause, was proposed for a services agreement because buying anything read as the goods shelf): the words of the
   paper's name first — services, lease, NDA, goods — and only where they say none, its category */
const TB_PB_BY_NAME = [
  ['nda', /\b(?:nda|non[\s-]?disclosure|confidentiality|sekretess)\b/i],
  ['lease', /\b(?:lease|tenancy|hyresavtal|hyra)\b/i],
  ['services', /\b(?:services?|consult\w*|maintenance|clearing|cleaning|transport\w*|logistics|haulage|staffing|support|tjänst\w*|konsult\w*)\b/i],
  ['supply', /\b(?:supply|goods|products?|materials?|purchase|packaging|leverans|varor)\b/i],
];
const tbPbKind = name => { const n = String(name || ''); const hit = n && TB_PB_BY_NAME.find(([, re]) => re.test(n)); return hit ? hit[0] : ''; };
const tbPbKey = (category, name) => {
  const nm = name != null ? name : ((_tb && _tb.template && _tb.template.name) || '');
  return tbPbKind(nm) || TB_PB_KEY[category != null ? category : ((_tb && _tb.template && _tb.template.category) || '')] || '_default';
};

/* ---- WHAT THE PLAYBOOK ASKS OF THIS TEMPLATE — arithmetic, not a call ----
   Recomputed on every paint. A position with no section is a DOOR; a range a
   section breaks is a DEVIATION, recorded and never blocking (the owner's
   ruling, 12 Sep 2026). pbRangeRead is the same reader the contract review
   uses, so a template and the contracts drawn from it cannot disagree about
   what "45 days" means. */
function tbCoverage(blocks, category) {
  const bs = blocks || (_tb && _tb.blocks) || [];
  return tbCoverageOf(tbSections(bs).map(s => ({ head: s.head, text: tbSectionText(s, bs), s })), tbPbKey(category));
}
/* ════ OUR STANDARDS OVER ANY PAPER (round 21, "Paper first" — the owner's
   yes to the marks, 18 Oct 2026: "build all the gaps") ════
   ONE READING of which of Our standards a paper meets, asked by the builder
   (its blocks, tbCoverage above) AND by Our paper's book (the chosen
   template's own paper, read off the sheet the reader is looking at) — so a
   template and the book's page about it can never disagree about "4 of 6".
   `list` is [{ head, text, s }]: `s` is the caller's own handle and comes back
   as `where`; `at` is its place in the list. `key` names the book
   (resolvePlaybook). Arithmetic, never a call. */
function tbFinderOf(list) {
  const secs = (list || []).map((x, at) => ({ s: x && x.s, head: (x && x.head) || '', t: tbKindOf(x && x.head), text: (x && x.text) || '', at }));
  /* A POSITION OUTSIDE THE SIX KINDS IS FOUND BY ITS OWN NAME (the owner's
     list, 27 Sep 2026): "Stamp duty" has no clause kind, so no section could
     ever be its kind and the row stayed open over a template that had the
     section. A section whose heading names the position covers it too. */
  const norm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const named = (x, category) => { const c = norm(category), h = norm(x.head);
    return !!(c && h && (h === c || (' ' + h + ' ').includes(' ' + c + ' '))); };
  const find = category => secs.find(x => x.text && ((x.t && x.t.category === category) || named(x, category))) || null;
  return { secs, find };
}
function tbSectionFor(list, category) { const hit = tbFinderOf(list).find(category); return hit ? hit.at : -1; }
function tbCoverageOf(list, key) {
  if (typeof window.resolvePlaybook !== 'function') return null;
  const R = resolvePlaybook(key || '_default');
  const { find } = tbFinderOf(list);
  const rows = [];
  (R.positions || []).forEach(p => {
    const hit = find(p.category);
    rows.push({ category: p.category, note: p.note || '', escalate: !!p.escalate,
                state: hit ? 'hit' : 'open', where: hit ? hit.s : null, at: hit ? hit.at : -1 });
  });
  /* ONE ROW A TOPIC (user testing, 2 Dec 2026: "Liability cap" listed twice beside From nothing's contents): a range
     named like a position already listed takes that row's place only when it read a figure off the wording (its
     check is the stricter one); otherwise the position's row stands and the range adds nothing */
  const same = x => String(x || '').trim().toLowerCase();
  const put = (row, read) => { const i = rows.findIndex(x => same(x.category) === same(row.category));
    if (i < 0) rows.push(row); else if (read) rows[i] = row; };
  (R.ranges || []).forEach(r => {
    const t = (window.CLAUSE_KINDS || []).find(k => k.category === r.label
      || (r.key === 'paymentDays' && k.key === 'payment')
      || (r.key === 'liabilityMonths' && k.key === 'liability'));
    const hit = t ? find(t.category) : null;
    if (!hit) { put({ category: r.label, rkey: r.key, note: r.note || '', escalate: !!r.escalate, state: 'open', where: null, at: -1 }, false); return; }
    const m = (typeof window.pbRangeRead === 'function') ? pbRangeRead(r.key, hit.text) : null;
    if (!m) { put({ category: r.label, rkey: r.key, note: r.note || '', escalate: !!r.escalate, state: 'hit', where: hit.s, at: hit.at }, false); return; }
    const n = Number(m[1]);
    const ok = r.op === '<=' ? n <= r.value : n >= r.value;
    put({ category: r.label, rkey: r.key, note: r.note || '', escalate: !!r.escalate,
                state: ok ? 'hit' : 'dev', where: hit.s, at: hit.at, figure: n, want: r.value, op: r.op,
                unit: r.key === 'paymentDays' ? 'days' : r.key === 'liabilityMonths' ? 'months' : '' }, true);
  });
  const covered = rows.filter(x => x.state !== 'open').length;
  return { label: R.label || '', rows, covered, total: rows.length,
           met: rows.filter(x => x.state === 'hit').length,
           deviations: rows.filter(x => x.state === 'dev').length };
}
/* THE MARKS UNDER A CLAUSE — per section, in order: what it meets ("✓ Payment
   within 30 days", the clause library's own name for our standard), what it
   breaks (amber, its figure against ours), and how often contracts drawn from
   this paper came back changed there (`changed`: [{ category, n, ids }], the
   book's own reading of the playbook verdicts, tplPfTally). A changed category
   with no section on this paper comes back in `loose` — said in words, never
   pinned to the wrong clause. Display only: nothing here is wording or filed. */
function tbMarksOf(list, cov, changed) {
  const marks = (list || []).map(() => []);
  const libName = cat => { const l = tbLibraryFor(cat); return l ? l.name : ''; };
  ((cov && cov.rows) || []).forEach(r => {
    if (r.state === 'open' || r.at == null || r.at < 0 || !marks[r.at]) return;
    if (marks[r.at].some(m => m.kind !== 'changed' && m.category === r.category)) return;
    if (r.state === 'hit') marks[r.at].push({ kind: 'met', category: r.category, label: String(libName(r.category) || r.category).replace(/^./, c => c.toUpperCase()) });
    else marks[r.at].push({ kind: 'dev', category: r.category, label: r.category, figure: r.figure, want: r.want, op: r.op, unit: r.unit || '' });
  });
  const loose = [];
  (changed || []).forEach(c => {
    if (!c || !c.n) return;
    const r = ((cov && cov.rows) || []).find(x => x.category === c.category && x.at >= 0);
    const i = r ? r.at : tbSectionFor(list, c.category);
    if (i >= 0 && marks[i]) marks[i].push({ kind: 'changed', category: c.category, n: c.n, ids: c.ids || [] });
    else loose.push(c);
  });
  return { marks, loose };
}
/* ONE BUILDER for the marks, on the book's paper and the builder's alike:
   small, under the clause, never selectable and never read as wording
   (data-not-wording, contenteditable="false"). A "came back changed" mark is
   a door: the contracts it counts, on the Contracts list. */
function tbMarksHtml(list) {
  const ms = (list || []).filter(Boolean);
  if (!ms.length) return '';
  return `<div class="tpl-mks" data-not-wording contenteditable="false">${ms.map(m => {
    if (m.kind === 'met') return `<span class="tpl-mk" title="${esc(i18t('tpl_mk_met_t', { s: m.category }))}"><i></i>${esc(m.label)}</span>`;
    if (m.kind === 'dev') return `<span class="tpl-mk is-dev" title="${esc(i18t('tpl_mk_dev_t', { s: m.category }))}"><i></i>${esc(i18t('tpl_mk_dev', { s: m.label, n: m.figure, want: m.want, op: m.op === '<=' ? '≤' : '≥', u: m.unit ? i18t(m.unit === 'days' ? 'tpl_u_days' : 'tpl_u_months') : '' }).trim())}</span>`;
    return `<button type="button" class="tpl-mk is-changed" data-tpl-mk-changed="${esc((m.ids || []).join(','))}" data-tpl-mk-cat="${esc(m.category)}" title="${esc(i18t('tpl_mk_changed_t', { s: m.category }))}"><i></i>${esc(i18tn('tpl_mk_changed', m.n, { n: m.n }))}</button>`;
  }).join('')}</div>`;
}
/* THE CLAUSES OUR STANDARDS EXPECT AND THIS TEMPLATE DOES NOT HAVE — each
   ONCE, less any the reader chose to leave out. A book can hold a position
   AND a range on one category (the supply book's liability cap): two
   standards, one missing clause. Measured, the contract card listed
   "Liability cap" twice. One reading for the card and for the publish
   question, so the two cannot count one gap differently. */
function tbMissingStandards(cov) {
  const left = ((_tb && _tb.decided) || {}).left || [];
  const out = [];
  (cov ? cov.rows : []).forEach(r => {
    if (r.state === 'open' && !left.includes(r.category) && !out.some(x => x.category === r.category)) out.push(r);
  });
  return out;
}

/* The position a section is judged against, as one sentence for the prompt and
   for the card — null where the playbook says nothing about this category, so
   an answer never claims a standard that was not written down. */
function tbStandardFor(head, category) {
  const t = tbKindOf(head); if (!t || typeof window.resolvePlaybook !== 'function') return null;
  const R = resolvePlaybook(tbPbKey(category));
  const p = (R.positions || []).find(x => x.category === t.category);
  const r = (R.ranges || []).find(x => x.label === t.category
    || (x.key === 'paymentDays' && t.key === 'payment') || (x.key === 'liabilityMonths' && t.key === 'liability'));
  const bits = [];
  if (p) bits.push(`${p.category}: ${p.pos}${p.note ? ' — ' + p.note : ''}${p.escalate ? ' (Legal signs it off)' : ''}`);
  if (r) bits.push(`${r.label} ${r.op} ${r.value}${r.note ? ' — ' + r.note : ''}`);
  return bits.length ? bits.join('. ') : null;
}

/* WHAT THIS WORKSPACE HAS ACTUALLY AGREED — a FIGURE, never wording.
   precedentMine counts settled rounds; it carries numbers, not clauses, so it
   is offered to the model as a fact and named on the card as one. Absent is
   the honest answer where nothing has been settled on this point. */
function tbPrecedentFor(head) {
  const t = tbKindOf(head); if (!t || typeof window.precedentMine !== 'function') return null;
  let mined = null; try { mined = precedentMine(); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbPrecedentFor', _); return null; }
  const row = mined && Object.values(mined).find(x => x && x.category === t.category);
  const nums = row && row.numbers ? (row.numbers.oursAccepted || []) : [];
  if (!nums.length) return null;
  const counts = {};
  nums.forEach(n => { counts[n] = (counts[n] || 0) + 1; });
  const best = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  const n = Number(best);
  if (!isFinite(n) || (counts[best] || 0) < 2) return null;
  return `${t.category}: ${n}${row.unit ? ' ' + row.unit : ''} has been settled ${counts[best]} times on this book.`;
}

/* ---- ONE DOOR ONTO ADDING A BLOCK ----
   The + Add block button and the outline's "Add N sections" press the SAME
   act. A second push into _tb.blocks is how two paths come to disagree about
   what a new block looks like. */
function tbAddBlock(type, content) {
  if (type === 'branding' && _tb.blocks.some(b => b.blockType === 'branding')) { toast(i18t('tb_already_header'), 'err'); return null; }
  const b = { blockType: type, content: content != null ? content : (type === 'signature_block' ? 'Company' : ''), _k: ++_tb.seq };
  _tb.blocks.push(b);
  if (b.content) tbMarkersAdopt();
  tbTouch();
  return b;
}

/* Where a section's wording lives — and where it goes when there is none yet.
   A heading with nothing under it gets ONE wording block, inserted straight
   after it through the same shape tbAddBlock makes, never appended to the end
   of the template where nobody would find it. */
function tbWordingBlock(sec) {
  if (sec.body.length) return sec.body[0];
  const b = { blockType: 'field_group', content: '', _k: ++_tb.seq };
  _tb.blocks.splice(sec.headIndex + 1, 0, b);
  tbTouch();
  return sec.headIndex + 1;
}

/* ---- APPLY ANSWERS THE WHOLE SECTION, NOT ITS FIRST PARAGRAPH (18 Sep 2026) ----
   REPORTED as the second of the seven repairs. The model is shown the section
   through tbSectionText, which joins EVERY body block with a blank line
   between — so it answers the whole section. Apply then wrote sec.body[0] and
   left the rest standing, and a two-paragraph section came out as the new
   wording followed by the old one.

   The accepted text IS the section's wording, so the blocks it replaced go.
   REMOVAL ONLY: tbAddBlock is still the one push into _tb.blocks, and the
   three writers of block CONTENT are unchanged. Highest index first, or each
   splice would move the ones still to come. */
function tbDropExtraBody(sec, keep){
  const extra = ((sec && sec.body) || []).filter(i => i !== keep).sort((a, b) => b - a);
  for (const i of extra) _tb.blocks.splice(i, 1);
  return extra.length;
}

/* ---- WHAT A FAILURE SAYS, ON THE SECTION BEING LOOKED AT ----
   No key, a ceiling, a provider refusal: each has its own sentence and each
   leaves the ordinary textarea one press away. Never a toast that flashes and
   goes — the row keeps the reason until it is answered. */
function tbSay(e) {
  const kind = (e && e.kind) || '';
  if (kind === 'noKey' || (e && e.needsKey)) return i18t('tb_pb_nokey');
  if (kind === 'spendCap' || (e && (e.spendLimit || e.dailyLimit))) return i18t('tb_pb_ceiling');
  if (kind === 'rateLimit') return i18t('tb_pb_busy');
  return i18t('tb_pb_failed', { why: (e && e.message) || '' });
}

/* ═══════════════════════ THE PAPER AND THE RAIL (13 Sep 2026) ═══════════════════════
   Round two of Prompt & Build, built to the owner's word off the "Tag, Talk,
   Apply" vision. The first build put an ask box and a filled button under
   every heading — a form, not a place to write. Now the template is drawn as
   the DOCUMENT it will become (the paper, on the left) and Copilot sits down
   the right in the clause editor's own clothes (the rail). You TAG a section
   and it is the one in hand; you TALK in a thread the section keeps; when you
   like what is on the table you press APPLY and it lands on the paper — the
   same block content a keystroke writes, and nothing else. Then the next.

   WHAT DID NOT MOVE: the block list on the server, tbSave, tbPublish, the
   fields, the blanks reader, the playbook count, the outline route. A section
   is still a heading block and the wording blocks under it (tbSections).

   ONE READING OF "IN HAND": tbFocus is the only writer of _tb.focus, and five
   doors arrive at it — the ✦ in the paper's margin, ◀ ▶ on the focus card,
   the @ picker, Next after an Apply, and "Draft this" on the Playbook tab.
   Copilot never writes into a section it was not tagged for.
   ══════════════════════════════════════════════════════════════════════ */

/* ---- THE OUTLINE: headings only, and nothing is created until you press ----
   On an EMPTY template the rail's first question is the one the sentence box
   used to ask (the owner's ruling, 12 Sep 2026: an empty template only). The
   answer is a list you can untick; Add presses tbAddBlock, the one door. */
async function tbOutlineRun(said) {
  said = String(said == null ? ((document.getElementById('tb-ask') || {}).value || '') : said).trim().slice(0, TB_ASK_MAX);
  if (!said) { toast(i18t('tb_pb_say_first'), 'err'); return; }
  const me = _tb;   /* the answer lands in the template it was asked in (see tbDraft) */
  _tb.outline = { busy: true, said }; _tb.ask._ = ''; tbPaintRail();
  /* The playbook's own required categories go out as "do not propose these" and
     come back added by HaTi, marked. "Your playbook requires this" is a fact
     read off the stored book, never a claim the model makes. */
  const cov = tbCoverage();
  const required = cov ? cov.rows.map(r => r.category) : [];
  try {
    const d = await api('ai/outline', 'POST', { sentence: (said + tbFactsSay()).slice(0, 2000), kind: (_tb.template && _tb.template.category) || '', required });
    if (_tb !== me) return;
    _tb.reads++;
    _tb.outline = tbOutlineFrom(d, said);
    _tb.said = said;
  } catch (e) { if (_tb !== me) return; _tb.outline = { said, error: tbSay(e) }; }
  tbPaintRail(); tbPaintPaper();   /* the paper shows what is proposed, faint (as drawn, 23 Nov 2026) */
}
/* ---- WHERE EACH PROPOSED SECTION'S WORDS WILL COME FROM (one door, 24 Sep
   2026) ---- The owner's rule for a new standard: your clause library FIRST,
   then Our standards, and Copilot drafts only what neither has — and every
   section says which. A reading, asked of the same two functions the rail
   already asks: the library has wording for this heading (lib), the playbook
   holds a position on it but no wording (std), or neither (ai). */
function tbSourceOf(head) { return tbLibraryFor(head) ? 'lib' : tbStandardFor(head) ? 'std' : 'ai'; }
/* ONE READING OF AN OUTLINE, for the rail's own ask and the scratch start:
   the model's headings, then the playbook's open positions it did not name,
   each proposed ONCE. An optional section (an escrow) arrives unticked. */
/* words that name no topic of their own ("terms", "standards", "and") — a heading's topic is in its other words */
const TB_TOPIC_STOP = new Set(['and', 'the', 'terms', 'term', 'standards', 'standard', 'clause', 'clauses', 'general', 'other', 'provisions', 'conditions', 'schedule', 'with', 'from', 'this', 'that', 'their', 'parties', 'party']);
function tbOutlineFrom(d, said) {
  const cov = tbCoverage();
  /* A SECTION IS PROPOSED ONCE. The playbook's rows come from positions AND
     ranges, which can share a category, and a model that ignored "do not
     propose these" would name one again — so the playbook's additions are
     folded against what is already on the list, and against each other. */
  const fold = h => String(h || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  const proposed = ((d && d.sections) || []).map(x => ({ heading: x.heading, intent: x.intent || '', on: !x.optional, optional: !!x.optional, ...(x.nb && x.nb.id ? { nb: x.nb } : {}) }));
  /* A NAME IS NOT THE ONLY WAY TWO SECTIONS ARE ONE. Measured: the model's
     "Limitation of liability" and the playbook's "Liability cap" both went on
     the list, both drew the library's liability clause, and the paper carried
     it twice. Each heading is folded under the KIND the playbook reads it as
     (tbKindOf — the reading the coverage and the library already ask) as well
     as under its own words. */
  const kindOf = h => { const t = tbKindOf(h); return t ? fold(t.category) : null; };
  const seen = new Set();
  /* NOR ONLY ITS KIND (user testing, 2 Dec 2026: the playbook added "Quality & rejection" beside "Pallet Quality
     Standards"): a position whose own topic word a proposed heading already names is that section, not a new one */
  const named = new Set();
  const topicWords = h => fold(h).split(' ').filter(w => w.length >= 4 && !TB_TOPIC_STOP.has(w));
  proposed.forEach(x => { seen.add(fold(x.heading)); const k = kindOf(x.heading); if (k) seen.add(k); topicWords(x.heading).forEach(w => named.add(w)); });
  const mine = [];
  (cov ? cov.rows : []).filter(r => r.state === 'open').forEach(r => {
    const k = kindOf(r.category);
    if (seen.has(fold(r.category)) || (k && seen.has(k))) return;
    if (topicWords(r.category).some(w => named.has(w))) return;
    seen.add(fold(r.category)); if (k) seen.add(k);
    mine.push({ heading: r.category, intent: r.note || '', playbook: true, on: true });
  });
  /* A SECTION JAMBO PROPOSED FROM A LINKED NOTEBOOK DOCUMENT says so (owner's pick, 26 Nov 2026): its source is the Notebook */
  return { said, note: (d && d.note) || '', sections: tbLibOnePerTopic(proposed.concat(mine).map(x => ({ ...x, src: x.nb ? 'nb' : tbSourceOf(x.heading) }))) };
}
/* Add the ticked sections; then WALK ME THROUGH IT is on by default (the
   owner's decision 2, 13 Sep 2026) — the first empty section is put in hand
   with its question. `walk:false` is the "I'll write them myself" chip.
   A section from YOUR LIBRARY arrives written (24 Sep 2026): the list said
   "Your library" beside it before the press, and the words are the
   workspace's own approved clause — so the press that adds the section is the
   press that fills it, through tbAddBlock, the one push. Everything else
   arrives empty, for the walk. */
/* THE NOTEBOOK'S WORDS FOR ONE SECTION, read for the section's own ask: the linked document's labelled sections, through
   GET /api/notebook/:id (the reader's wall), cut at TB_NB_CHARS and said cut; none linked or none readable = nothing */
const TB_NB_CHARS = 12000;
async function tbNbFor(k) {
  const nb = _tb && _tb.nb && _tb.nb[k]; if (!nb) return {};
  try {
    const r = await api('notebook/' + encodeURIComponent(nb.id), 'GET', null, { quiet: true });
    const want = new Set(nb.refs || []);
    const secs = ((r && r.doc && r.doc.sections) || []).filter(x => !want.size || want.has(x.n));
    let text = secs.map(x => (x.part ? '' : (x.n ? x.n + '\n' : '')) + String(x.text || '')).join('\n');
    const cut = text.length > TB_NB_CHARS; if (cut) text = text.slice(0, TB_NB_CHARS);
    return text.trim() ? { notebook: text, notebookName: nb.name || '', notebookNote: nb.note || '', notebookCut: cut } : {};
  } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbNbFor', _); return {}; }
}
function tbOutlineAdd(opts = {}) {
  const list = (_tb.outline && _tb.outline.sections || []).filter(x => x.on);
  if (!list.length) { toast(i18t('tb_pb_none_ticked'), 'err'); return; }
  list.forEach(x => {
    const h = tbAddBlock('heading', x.heading);
    const lib = (x.src || tbSourceOf(x.heading)) === 'lib' ? tbLibraryFor(x.heading) : null;
    tbAddBlock('field_group', lib ? tbLibWords(lib.preferred) : '');
    if (h) _tb.intent[h._k] = x.intent || '';
    /* the Notebook source rides with the section for this sitting, as its intent does: ids, labels and the note only */
    if (h && x.nb && x.nb.id) (_tb.nb || (_tb.nb = {}))[h._k] = { id: x.nb.id, name: x.nb.name || '', refs: Array.isArray(x.nb.refs) ? x.nb.refs : [], note: x.nb.note || '' };
  });
  _tb.outline = null;
  _tb.walk = opts.walk !== false;
  /* A PAPER JAMBO BUILDS WEARS ITS NAME ON TOP (owner, 3 Dec 2026, MK-527 fix 9: it began straight with "Parties and
     Definitions"): a paper started from nothing gets its title as it gets its sections; "Add the title" in the publish
     check stays as the backup */
  if (_tb.start && _tb.start.kind === 'scratch' && !tbHasTitle() && String((_tb.template && _tb.template.name) || '').trim()) tbFixTitle({ quiet: true });
  toast(i18tn('tb_pb_added', list.length, { n: list.length }));
  tbPaint();
  const first = tbSections().find(s => tbSectionOwes(s)) || tbSections()[0];
  if (first) tbFocus(first.k, { scroll: true });
}

/* ═══════════════ COPILOT'S FIRST MOVE, ONE PER START (24 Sep 2026) ═══════════════
   Young's go on "One Door to Standards": every start ends in THIS builder,
   and only Copilot's first move differs —
     from scratch              → the list of sections (tbOutlineFrom), each
                                 saying where its words will come from
     from a template you have  → the list of likely blanks, UNTICKED
                                 (decision 3), and what is NOT a blank
     from one of our contracts → what was taken out, and the check against
                                 Our standards, plus what the other side
                                 changed in negotiation
   All of it is held per sitting (_tb.start and what it carries) and none of
   it travels: a save writes blocks and fields exactly as before. */
function tbStartWith(st) {
  _tb.start = st || null;
  if (!st) return;
  if (st.kind === 'scratch') {
    _tb.said = st.said || '';
    /* THE FACTS CHECKED IN THE POP-UP (owner, 3 Dec 2026) go with every section Jambo writes in this sitting */
    _tb.facts = st.facts || null;
    _tb.outline = st.outline ? tbOutlineFrom(st.outline, st.said || '') : null;
    /* THE SHELF (owner's pick, 14 Nov 2026): the sections were kept or unticked on New agreement's paper before this
       opened, so the same list is read again and the unticked stay off; tbOpen then adds them at once (st.add) */
    /* a standard added on the contents page ("Add it") joins the list the Builder adds */
    if (_tb.outline && Array.isArray(st.extra)) st.extra.forEach(x => { const h = String(x.heading || '').trim(); if (!h || _tb.outline.sections.some(y => String(y.heading).trim().toLowerCase() === h.toLowerCase())) return;
      _tb.outline.sections.push({ heading: h, intent: x.intent || '', on: true, playbook: true, src: tbSourceOf(h) }); });
    if (_tb.outline && Array.isArray(st.off) && st.off.length) {
      const off = new Set(st.off.map(h => String(h || '').trim().toLowerCase()));
      _tb.outline.sections.forEach(x => { if (off.has(String(x.heading || '').trim().toLowerCase())) x.on = false; });
    }
    /* The outline the start asked for is a read spent in this sitting, and
       the card's cost line counts reads — measured, it said "read 0" under
       an answer that had just been paid for. A REFUSED outline keeps the
       sentence in the box it is asked from again: the start promised it
       would be kept, and it was not drawn anywhere. */
    if (st.outline) _tb.reads++;
    else if (st.said) _tb.ask._ = st.said;
    _tb.tab = 'build'; _tb.walk = true;
  } else if (st.kind === 'template') {
    _tb.tab = 'blanks';
    _tb.cands = { busy: true, rows: [], notes: [], leave: [], all: false };
  } else if (st.kind === 'contract') {
    _tb.tab = 'build';
    _tb.taken = (st.taken || []).map(t => ({ ...t }));
    _tb.negotiated = (st.negotiated || []).slice();
    _tb.decided = { kept: [], left: tbSkippedOf(), neg: [] };
  }
}

/* ---- WHAT LOOKS LIKE A BLANK IN A COPIED DOCUMENT ----
   HaTi finds the CANDIDATES itself, and Copilot only labels them — small
   questions, asked in pieces, so a long document never hits a limit. Two
   kinds of candidate:
     · what the document marks as a gap itself — a bracket, a ruled line, a
       Word fill-in field — read by THE SAME matcher that finds the blanks in
       paper the other side sent us (js/uploadblanks.js), never a second one;
     · a FACT a deal usually sets — a company's name, an amount, a date —
       offered only where Copilot can say whether it is one. Without Copilot
       these are not offered at all, and the card says so. */
const TB_CAND_MAX = 60;       /* the most suggestions one copied document offers */
const TB_CAND_CHUNK = 30;     /* asked of Copilot this many at a time — the route's own BLANK_LABEL_MAX */
const TB_CAND_SHOWN = 8;      /* drawn before "… and N more" */
const TB_CO_RE = /\b((?:[A-Z][\w&.'’-]*|[a-z]+[A-Z][\w&.'’-]*)(?:\s+(?:[A-Z][\w&.'’-]*|of|and|&)){0,5}\s+(?:A\/S|ApS|AB|Ltd\.?|Limited|PLC|plc|LLC|Inc\.?|GmbH|AG|S\.A\.|B\.V\.|N\.V\.|Pty\s+Ltd|Oy|ASA|SARL|S\.p\.A\.|Srl|Corp\.?|Corporation))(?![\w])/g;
const TB_MONEY_RE = /(?:[€$£]\s?|\b(?:USD|EUR|GBP|SEK|KES|DKK|NOK|CHF|ZAR|UGX|TZS)\s?)\d{1,3}(?:[,.\s]\d{3})*(?:[.,]\d{1,2})?(?![\d])|\b\d{1,3}(?:[,.\s]\d{3})+(?:[.,]\d{1,2})?\s?(?:USD|EUR|GBP|SEK|KES|DKK|NOK|CHF)\b/g;
const TB_DATE_RE = /\b\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+\d{4}\b/g;
const tbTextBlocks = () => _tb.blocks.map((b, i) => i).filter(i => ['heading', 'fixed_text', 'field_group'].includes(_tb.blocks[i].blockType));
/* How many places a set of words would change — measured by DOING it on a
   copy, longest first, so "nFrakt Group A/S" and "nFrakt" are not counted
   twice where one sits inside the other. */
function tbPlaces(needles) {
  const list = Array.from(new Set((needles || []).filter(Boolean))).sort((a, b) => b.length - a.length);
  let n = 0;
  for (const i of tbTextBlocks()) {
    let b = { ..._tb.blocks[i] };
    for (const x of list) {
      const r = typeof tplFormBlockReplace === 'function' ? tplFormBlockReplace(b, x, '\u0000') : { content: b.content, n: 0 };
      n += r.n; b = { ...b, content: r.content };
    }
  }
  return n;
}
function tbOurName() {
  return String((window.ORG_BRANDING && ORG_BRANDING.companyName) || (typeof FIRST_PARTY === 'string' ? FIRST_PARTY : '') || '').trim();
}
function tbBlankCandidates() {
  const blocks = tbTextBlocks().map(i => _tb.blocks[i]);
  const text = blocks.map(b => tbBlockText(b)).join('\n');
  const ours = tbOurName().toLowerCase();
  const out = []; const seen = new Set();
  const ctx = t => { const at = text.indexOf(t); if (at < 0) return ''; return text.slice(Math.max(0, at - 90), at + t.length + 90).replace(/\s+/g, ' ').trim(); };
  const add = (t, kind, label) => {
    const k = String(t || '').trim(); if (!k || k.length < 3 || seen.has(k) || out.length >= TB_CAND_MAX) return;
    if (ours && k.toLowerCase() === ours) return;
    seen.add(k); out.push({ id: 'c' + (out.length + 1), text: k, kind, label: label || '', context: ctx(k) });
  };
  /* 1. What the document marks itself — the received-paper matcher, walked
        over every block's own markup (or its words, for a plain block). */
  if (typeof upWalk === 'function' && typeof upNodesFrom === 'function') {
    for (const b of blocks) {
      const html = tbRich(b) ? b.content : (typeof esc === 'function' ? esc(b.content) : String(b.content || ''));
      upWalk(upNodesFrom(html, true), ({ hit, node }) => {
        if (hit.kind === 'rule') {
          /* A RULED LINE IS KEYED ON THE WORDS IN FRONT OF IT — the same
             string of underscores elsewhere is a different question — so the
             needle is the line WITH those words, exactly as written. */
          const from = Math.max(0, hit.s - 30);
          const pre = String(node.text || '').slice(from, hit.s).replace(/^\S*\s/, '');
          if (!pre.trim()) return;
          add(pre + hit.raw, 'line', typeof upLabel === 'function' ? upLabel(typeof upLeadName === 'function' ? upLeadName(pre) : typeof upLead === 'function' ? upLead(pre) : pre) : pre.trim());
          return;
        }
        /* A {{marker}} IS ALREADY A BLANK HERE — it is the builder's own
           syntax, and the received-paper matcher reads it as one of its three
           shapes. Offered back, it asked the reader to make a blank of a blank
           (measured: all seven of a HaTi template's, "tick the ones to make
           blanks"). */
        if (/^\{\{[\s\S]*\}\}$/.test(hit.raw)) return;
        const inner = /^\[(.*)\]$/.exec(hit.raw);
        add(hit.raw, 'mark', typeof upLabel === 'function' ? upLabel((inner ? inner[1] : hit.name).replace(/^(?:insert|please add|add|enter|type)\s+/i, '')) : hit.name);
      });
    }
  }
  /* 2. Facts a deal usually sets — only where Copilot will say which they are. */
  if (typeof copilotAvailable === 'function' && copilotAvailable()) {
    for (const re of [TB_CO_RE, TB_MONEY_RE, TB_DATE_RE]) {
      re.lastIndex = 0; let m;
      while ((m = re.exec(text))) { if (m.index === re.lastIndex) re.lastIndex++; add((m[1] || m[0]).trim(), re === TB_CO_RE ? 'party' : re === TB_MONEY_RE ? 'money' : 'date'); }
    }
  }
  return out.map(c => ({ ...c, places: tbPlaces([c.text]) })).filter(c => c.places > 0);
}
/* A variant is kept only where it is really in the document, is not one of
   the document's own DEFINED TERMS ("the Supplier") and is not our own name. */
function tbVariantsOk(vs) {
  const text = tbTextBlocks().map(i => tbBlockText(_tb.blocks[i])).join('\n');
  const ours = tbOurName().toLowerCase();
  return (vs || []).filter(v => {
    const x = String(v || '').trim();
    if (x.length < 3 || (ours && x.toLowerCase() === ours) || !text.includes(x)) return false;
    return !new RegExp(`[“"‘']\\s*${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[”"’']`).test(text);
  });
}
async function tbBlanksFirst() {
  const C = _tb.cands; if (!C) return;
  const cands = tbBlankCandidates();
  const ai = typeof copilotAvailable === 'function' && copilotAvailable();
  const answered = new Map();
  let category = null;
  if (ai && cands.length) {
    try {
      for (let i = 0; i < cands.length; i += TB_CAND_CHUNK) {
        const chunk = cands.slice(i, i + TB_CAND_CHUNK);
        const d = await api('ai/blanks', 'POST', { candidates: chunk.map(c => ({ id: c.id, text: c.text, context: c.context })),
          title: (_tb.template && _tb.template.name) || '', company: tbOurName() }, { quiet: true });
        _tb.reads++;
        (d.items || []).forEach(it => answered.set(it.id, it));
        if (!category && d.category) category = d.category;
      }
    } catch (e) { C.error = tbSay(e); }
  }
  const rows = [], notes = [], leave = [];
  let dropped = 0;
  for (const c of cands) {
    const it = answered.get(c.id);
    if (it && it.kind === 'note') { notes.push({ id: c.id, text: c.text, why: it.why || '', places: c.places }); continue; }
    if (it && it.kind === 'leave') { leave.push({ id: c.id, text: c.text, why: it.why || '' }); continue; }
    /* UNANSWERED, a fact is not offered — HaTi cannot tell a party's name from
       wording that must stand — and a gap the document marks itself is, with
       HaTi's own label. What was left out is COUNTED and said (a cap is a
       fact, never a silent trim): measured, an answer that labelled nothing
       made every name, amount and date vanish without a word. */
    if (!it && !['mark', 'line'].includes(c.kind)) { dropped++; continue; }
    const variants = it ? tbVariantsOk(it.variants) : [];
    rows.push({ id: c.id, text: c.text, label: (it && it.label) || c.label || c.text, type: (it && it.type) || (c.kind === 'money' ? 'num' : c.kind === 'date' ? 'date' : c.kind === 'party' ? 'party' : 'text'),
      variants, places: tbPlaces([c.text, ...variants]), on: false });
  }
  if (!_tb || _tb.cands !== C) return;          /* the reader left, or started again */
  Object.assign(C, { busy: false, rows, notes, leave, nokey: !ai, asked: cands.length, dropped });
  /* THE CATEGORY IS COPILOT'S READING OF THE KIND OF AGREEMENT, filled in
     only where nobody has chosen one yet — and it lands on the head's chip,
     one press from being changed (decision 5). */
  if (category && category !== 'other' && _tb.template && (_tb.template.category || 'other') === 'other') {
    /* The answer lands on THIS template only: the reader may have opened
       another while the PATCH was out, and its head must not take this one's. */
    const tid = _tb.tid;
    /* ONLY THE CATEGORY IS TAKEN FROM THE ANSWER (user testing, 2 Dec 2026: "the stream and description set in the
       dialog were lost"): this PATCH was sent before the reader saved the details, so its copy of the template is older
       than theirs; taken whole it put the old stream back in the Builder, and the next Save of the details sent it */
    try { const r = await api('templates/' + tid, 'PATCH', { category }, { quiet: true });
      if (r && r.template && _tb && _tb.tid === tid) _tb.template = Object.assign({}, _tb.template, { category: r.template.category }); }
    catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbBlanksFirst', _); /* the reading stays a reading; the chip still says Other */ }
    if (!_tb || _tb.tid !== tid) return;
  }
  /* THE PAPER IS NOT REPAINTED: nothing on it moved, and the reader may be
     typing in it while Copilot answered. The rail and the head are. */
  tbPaintRail();
  if (typeof tbPaintHead === 'function') tbPaintHead();
}
/* ---- MAKE N BLANKS — the count follows the ticks ----
   Every ticked suggestion becomes one field, and every place its words stand
   — and any variant Copilot named — becomes that field's marker, through the
   ONE word-replacing act. Longest words first, so a short trading name never
   bites into the long one. Markers land BEFORE the fields exist (the kept
   blank's own order): a field with nothing pointing at it is the bug. */
function tbMakeBlanks() {
  const C = _tb.cands; if (!C) return;
  const on = C.rows.filter(r => r.on); if (!on.length) return;
  const keys = new Set(_tb.fields.map(f => f.fieldKey));
  const mint = label => {
    const base = String(label || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^([0-9])/, 'f$1').slice(0, 60) || 'field';
    let k = base, n = 2; while (keys.has(k)) k = base + '_' + (n++); keys.add(k); return k;
  };
  on.forEach(r => { r.key = mint(r.label); });
  const jobs = [];
  on.forEach(r => [r.text, ...(r.variants || [])].forEach(x => jobs.push({ x, key: r.key })));
  jobs.sort((a, b) => b.x.length - a.x.length);
  const landed = new Map();
  for (const j of jobs) {
    const n = tbReplaceWords(tbTextBlocks(), j.x, '{{' + j.key + '}}');
    if (n) landed.set(j.key, (landed.get(j.key) || 0) + n);
  }
  let places = 0;
  on.forEach(r => {
    const n = landed.get(r.key) || 0; if (!n) return;
    places += n;
    _tb.fields.push({ fieldKey: r.key, label: r.label, section: '', fieldType: TB_BLANK_TYPE[r.type] || 'short_text',
      control: 'free', options: [], required: false, defaultValue: '', helpText: '', detectionConfidence: 'manual', humanReviewed: true });
  });
  C.rows = C.rows.filter(r => !r.on);
  tbTouch();
  toast(i18tn('tb_c_made', landed.size, { n: landed.size, p: places }), 'ok');
  tbPaint();
}
/* A NOTE TO WHOEVER DRAFTS is not wording anybody signs: take it out, or keep
   it where it is. Taking it out is the same one act as every other word
   replacement. */
function tbCandNote(id, remove) {
  const C = _tb.cands; if (!C) return;
  const n = C.notes.find(x => x.id === id); if (!n) return;
  if (remove) { const k = tbReplaceWords(tbTextBlocks(), n.text, ''); if (k) { tbTouch(); toast(i18tn('tb_c_removed', k, { n: k }), 'ok'); } }
  C.notes = C.notes.filter(x => x.id !== id);
  tbPaint();
}

/* ---- FROM ONE OF OUR CONTRACTS: put a deal detail back ----
   The route said which words each blank replaced; putting one back is the
   same one act in reverse, and the field goes with its last marker. */
function tbPutBack(key) {
  const t = (_tb.taken || []).find(x => x.key === key && !x.back); if (!t || !t.value) return;
  const n = tbReplaceWords(tbTextBlocks(), '{{' + key + '}}', t.value, true);
  t.back = true;
  if (!tbPlaceholderUse(key)) _tb.fields = _tb.fields.filter(f => f.fieldKey !== key);
  tbTouch();
  toast(i18tn('tb_k_put_back', n, { n, what: t.value }), 'ok');
  tbPaint();
}
/* A clause the other side moved, found on this template by its heading — the
   label the record kept, folded, against each section's own heading. */
function tbSectionForClause(label, heading) {
  const fold = x => String(x || '').toLowerCase().replace(/\b(?:clause|section|article)\b/g, ' ').replace(/[^a-z]+/g, ' ').trim();
  const want = [fold(heading), fold(label)].filter(x => x.length >= 4);
  if (!want.length) return null;
  return tbSections().find(s => { const h = fold(s.head); return h.length >= 4 && want.some(w => w === h || w.includes(h) || h.includes(w)); }) || null;
}
/* Our first draft of that clause, on the section's own card: Apply is "go back
   to your first draft", and it is the ONE writer Apply always was. */
function tbCompareFirst(clauseId) {
  const x = (_tb.negotiated || []).find(n => n.clauseId === clauseId); if (!x) return;
  const sec = tbSectionForClause(x.clause, x.heading); if (!sec) return;
  tbFocus(sec.k, { scroll: true });
  tbTurn(sec.k, { who: 'ai', text: i18t('tb_k_first_says', { cp: (_tb.start && _tb.start.counterparty) || i18t('tb_k_they') }),
    card: { src: i18t('tb_k_first_src'), tone: 'lib', free: true, text: x.first, before: tbSectionText(sec), rests: '' } });
  tbPaintRail();
}
/* "Add our clause" puts the heading and the library's own wording where the
   agreement's clauses are — before the signatures, never after them. The two
   blocks are made by tbAddBlock (the one push) and then MOVED, not pushed. */
function tbAddStandard(category) {
  const lib = tbLibraryFor(category);
  const at = tbProposalSpot();
  const h = tbAddBlock('heading', category); const w = tbAddBlock('field_group', lib ? tbLibWords(lib.preferred) : '');
  if (h && w && at >= 0 && at < _tb.blocks.indexOf(h)) {
    _tb.blocks = _tb.blocks.filter(b => b !== h && b !== w);
    _tb.blocks.splice(at, 0, h, w);
  }
  tbPaint(); if (h) tbFocus(h._k, { scroll: true });
}
/* WHERE A STANDARD GOES (round 21 as drawn: "Jambo proposes ·
   Confidentiality" sits after Liability and before Governing law). The
   closing clauses — the law, disputes, the forum — end an agreement, so a
   proposal and its Add go before the first of them; with none, before the
   signatures; with neither, -1 (the end). One reading for the paper and Add. */
const TB_CLOSING_RE = /\b(governing law|applicable law|choice of law|law and jurisdiction|jurisdiction|disputes?|dispute resolution|arbitration|tillämplig lag|lagval|tvist(er)?|skiljeförfarande)\b/i;
function tbProposalSpot() {
  const blocks = (_tb && _tb.blocks) || [];
  const plain = b => String(tbRich(b) ? tbRichInner(b.content) : b.content || '').replace(/<[^>]*>/g, ' ');
  const sig = blocks.findIndex(b => b.blockType === 'signature_block');
  const law = blocks.findIndex((b, i) => b.blockType === 'heading' && (sig < 0 || i < sig) && TB_CLOSING_RE.test(plain(b)));
  return law >= 0 ? law : sig;
}

/* ---- THE ONE READING OF WHICH SECTION IS IN HAND ---- */
const TB_RAIL_MIN = 1024;
/* Below 1024 the rail is not drawn — the clause editor's own rule (decision 3):
   two columns stop making sense, and the paper still types. A stage with no
   window (the node harness) draws it. */
const tbRailFits = () => typeof window === 'undefined' || !window.innerWidth || window.innerWidth >= TB_RAIL_MIN;
const tbSectionNo = sec => { const i = tbSections().findIndex(s => s.k === sec.k); return i < 0 ? 0 : i + 1; };
/* THE NUMBER THE PAPER PRINTS (check #2, 19 Oct 2026): the panel said
   "Section 1 · Parties" and "Section 6" where the paper and the Outline say
   "·" and "5." — what the reader sees names a section by the Outline's own
   reading (tbOutlineNo); tbSectionNo stays the @-reference's position. */
/* the builder in front (the bar names it, deskPageName) */
const tbOnScreen = () => typeof document !== 'undefined' && !!document.getElementById('tb-page');
const tbPaperNo = sec => { const secs = tbSections(); const i = secs.findIndex(s => s.k === sec.k); if (i < 0) return ''; const n = tbOutlineNo(secs[i], i); return n === '·' ? '' : n; };
const tbNoHead = (sec, head) => { const n = tbPaperNo(sec); const h = head != null ? head : (sec.head || i18t('tb_untitled')); return n ? `${n} · ${h}` : h; };
const tbThread = k => (_tb.thread[k] = _tb.thread[k] || []);
const tbTurn = (k, t) => { tbThread(k).push(t); return t; };
function tbNextEmpty(fromK) {
  const secs = tbSections(); if (!secs.length) return null;
  const i = secs.findIndex(s => s.k === fromK);
  for (let n = 1; n <= secs.length; n++) { const s = secs[(i + n + secs.length) % secs.length]; if (tbSectionOwes(s) && s.k !== fromK) return s; }
  return null;
}
function tbFocus(k, opts = {}) {
  const sec = k == null ? null : tbSectionAt(k);
  _tb.focus = sec ? sec.k : null;
  _tb.refine = null;
  /* the Outline (round 21) keeps itself open while the reader moves through
     the paper — its row lights the section in hand instead */
  if (sec && !opts.keepTab) _tb.tab = 'build';
  tbPaintRail();
  tbPaintFocusFrame();
  if (sec && opts.scroll) { const el = document.querySelector(`[data-tb-sec="${sec.k}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); }
  if (opts.ask) { const box = document.getElementById('tb-ask'); if (box) { if (opts.prefill != null) box.value = String(opts.prefill); box.focus(); } }
  return sec;
}
function tbStep(d) {
  const secs = tbSections(); if (!secs.length) return;
  const i = secs.findIndex(s => s.k === _tb.focus);
  tbFocus(secs[((i < 0 ? 0 : i) + d + secs.length) % secs.length].k, { scroll: true });
}
function tbSetTab(tab) { _tb.tab = tab; tbPaintRail(); }
function tbSetWalk(on) { _tb.walk = !!on; tbPaintRail(); }

/* ---- WHAT A QUESTION SOUNDS LIKE — HaTi's own, no read ----
   Walk me through it asks one plain question per section, composed from the
   outline's line of intent and the figure the playbook cares about. The draft
   is the one read; the question costs nothing. */
function tbQuestionFor(sec) {
  const intent = (_tb.intent && _tb.intent[sec.k]) || '';
  const std = tbStandardFor(sec.head);
  const parts = [i18t(tbPaperNo(sec) ? 'tb_walk_q' : 'tb_walk_q_un', { n: tbPaperNo(sec), head: sec.head || i18t('tb_untitled') })];
  if (intent) parts.push(intent);
  parts.push(std ? i18t('tb_walk_std', { std: std.replace(/\.\s*$/, '') }) : i18t('tb_walk_nostd'));
  return parts.join(' ');
}
/* What a card rests on, composed from what HaTi actually showed the model —
   never a claim the model makes about itself. */
function tbRestsLine(sec, lib) {
  const bits = [];
  const std = tbStandardFor(sec.head); const pre = tbPrecedentFor(sec.head);
  bits.push(`${i18t('tb_rest_pb')} · ${std || i18t('tb_rest_none')}`);
  if (pre) bits.push(`${i18t('tb_rest_pre')} · ${pre}`);
  bits.push(`${i18t('tb_rest_lib')} · ${lib ? lib.name : i18t('tb_rest_none')}`);
  return i18t('tb_pb_rests', { on: bits.join(' · ') });
}
/* The sections tagged with @ ride along as context: read, never rewritten. */
function tbContextText() {
  return (_tb.ctx || []).map(k => tbSectionAt(k)).filter(s => s && tbSectionText(s))
    .map(s => `${tbSectionNo(s)}. ${s.head}\n${tbSectionText(s)}`).join('\n\n');
}

/* ---- YOUR OWN WORDING, AT NO COST ----
   Pressed from the library chip. No route is called and nothing is spent: the
   card is built from the workspace's own clause library and says so. */
/* THE ONE READING of whether the library has anything to say about this
   section: it has wording, and that wording is not already what the section
   says. Asked at the DRAW (the chip stands down) and at the PRESS (the act
   refuses), so the sign and the wall cannot disagree. Compared on words, not
   bytes — trailing spaces and a line break are not a proposal. */
function tbLibraryOffers(sec, lib) {
  const l = lib || tbLibraryFor(sec && sec.head); if (!l) return false;
  const fold = x => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const w = fold(l.preferred); if (!w) return false;
  if (w === fold(tbSectionText(sec))) return false;
  /* ONE SECTION A TOPIC (user testing, 2 Dec 2026: "Payment within 30 days" went into Fees, Reconciliation and Payment
     Terms): the library's clause is offered only to the section whose heading names its topic best, and never where
     another section already carries it */
  const others = tbSections().filter(x => x.k !== sec.k && (tbKindOf(x.head) || {}).category === l.kind.category);
  if (others.some(x => fold(tbSectionText(x)) === w)) return false;
  return tbLibHomeIs(sec, others.concat([sec]));
}
/* how plainly a heading names its topic: its own word ("Payment terms" → payment) 3, the topic's wording words 2, only a
   neighbouring word ("Fees", "Charges") 1 */
function tbLibScore(head) {
  const t = tbKindOf(head); if (!t) return 0;
  const h = String(head || ''), w = String(t.category || '').split(/\s+/)[0].toLowerCase().replace(/[^a-z]/g, '');
  return (w && new RegExp('\\b' + w, 'i').test(h)) ? 3 : t.re.test(h) ? 2 : 1;
}
/* is `sec` the home of its topic among `list` (in paper order): the best score, the first on a tie */
function tbLibHomeIs(sec, list) {
  const order = tbSections().map(x => x.k);
  const best = list.slice().sort((a, b) => (tbLibScore(b.head) - tbLibScore(a.head)) || (order.indexOf(a.k) - order.indexOf(b.k)))[0];
  return !best || best.k === sec.k;
}
/* the same rule over an outline still being chosen: one "Your library" a topic, the others drafted */
function tbLibOnePerTopic(list) {
  const best = {};
  list.forEach((x, i) => { if (x.src !== 'lib') return; const c = (tbKindOf(x.heading) || {}).category; const sc = tbLibScore(x.heading);
    if (!best[c] || sc > best[c].sc) best[c] = { i, sc }; });
  list.forEach((x, i) => { if (x.src !== 'lib') return; const c = (tbKindOf(x.heading) || {}).category;
    if (best[c] && best[c].i !== i) x.src = tbStandardFor(x.heading) ? 'std' : 'ai'; });
  return list;
}
function tbUseLibrary(k) {
  const sec = tbSectionAt(k); if (!sec) return;
  const lib = tbLibraryFor(sec.head); if (!lib) return;
  if (!tbLibraryOffers(sec, lib)) { toast(i18t('tb_pb_lib_same'), 'warn'); return; }
  tbTurn(k, { who: 'ai', text: i18t('tb_pb_rests_lib', { name: lib.name }),
    card: { src: i18t('tb_pb_src_lib'), tone: 'lib', free: true, text: tbLibWords(lib.preferred) || lib.preferred, before: tbSectionText(sec), rests: tbRestsLine(sec, lib) } });
  tbPaintRail();
}

/* ---- COPILOT DRAFTS THIS SECTION ----
   Through copilotPropose in template mode — the product's own drafting call.
   It is shown the workspace's own wording, its playbook position and any figure
   it has actually settled, and asked to say which it kept. A refinement is the
   same call with the card's own text as the passage. */
async function tbDraft(k, said, o = {}) {
  const sec = tbSectionAt(k); if (!sec) return;
  said = String(said == null ? ((document.getElementById('tb-ask') || {}).value || '') : said).trim().slice(0, TB_ASK_MAX);
  if (!said) { toast(i18t('tb_pb_say_first'), 'err'); return; }
  if (!window.copilotPropose || !(typeof copilotAvailable === 'function' && copilotAvailable())) {
    tbTurn(k, { who: 'you', text: said }); tbTurn(k, { who: 'ai', text: i18t('tb_pb_nokey'), tone: 'amber' }); tbPaintRail(); return;
  }
  const refine = o.refine || _tb.refine || null;
  /* ---- THE ANSWER LANDS IN THE TEMPLATE IT WAS ASKED IN (26 Sep 2026, the
     overnight clean-up) ---- `_tb` is replaced whenever another template is
     opened, and section keys start again at 1 in every one of them — so an
     answer that came back after the reader had moved on found a matching
     section in the NEW template and offered wording written for the old one,
     which Apply then wrote in. tbBlanksFirst already asks this; every await
     here does now. */
  const me = _tb;
  tbTurn(k, { who: 'you', text: said });
  _tb.ask[k] = ''; _tb.busy = k; tbPaintRail();
  const lib = tbLibraryFor(sec.head);
  const before = refine ? refine.text : tbSectionText(sec);
  try {
    const made = await copilotPropose({
      template: true, heading: sec.head, instruction: said + tbPartyNamesSay() + tbFactsSay(),
      /* WHAT IT MUST SETTLE — the outline's own line for this section, shown
         on the rail and never sent (the owner's list, 27 Sep 2026). The
         prompt has always had its place (copilotProposeTemplate, o.intent). */
      intent: (_tb.intent && _tb.intent[sec.k]) || '',
      kind: (_tb.template && _tb.template.category) || '',
      party: (window.ORG_BRANDING && ORG_BRANDING.companyName) || '',
      passage: before,
      library: lib ? lib.preferred : '',
      standard: tbStandardFor(sec.head) || '',
      precedent: tbPrecedentFor(sec.head) || '',
      ...(await tbNbFor(sec.k)),
      others: tbContextText(),
    });
    if (_tb !== me) return;
    _tb.reads++;
    if (!made) tbTurn(k, { who: 'ai', text: i18t('tb_pb_unreadable'), tone: 'amber' });
    else if (!tbCardWording({ text: String(made.proposedText || '') }) && String(made.proposedText || '').trim()) {
      /* A NOTE ABOUT THE WORK CAME BACK AS WORDING: kept off the paper, said in amber, no card */
      tbTurn(k, { who: 'ai', text: i18t('tb_kept_off'), tone: 'amber' });
    }
    else if (!String(made.proposedText || '').trim()) {
      /* AN ANSWER IS NOT WORDING. AI_PROPOSAL_FORMAT asks for an empty
         proposedText where the model cannot draft from what it was shown, so
         this branch is the honest one, not an error: what it said is printed
         and nothing is filed. */
      tbTurn(k, { who: 'ai', answered: String(made.advice || '').trim() || i18t('tb_pb_no_wording') });
    } else {
      tbTurn(k, { who: 'ai', text: String(made.advice || '').trim(),
        card: { src: lib ? i18t('tb_pb_src_lib') : i18t('tb_pb_src_ai'), tone: lib ? 'lib' : 'ai',
          text: String(made.proposedText).trim(), asked: said, read: _tb.reads, before, rests: tbRestsLine(sec, lib),
          ...(made.heading ? { heading: String(made.heading) } : {}) } });
    }
  } catch (e) { if (_tb !== me) return; tbTurn(k, { who: 'ai', text: tbSay(e), tone: 'amber' }); }
  _tb.busy = null; _tb.refine = null; _tb.ctx = [];
  tbPaintRail();
}

/* ════ CLAUSE N ⇄ CONTRACT: JAMBO WRITES THE WHOLE CONTRACT (owner's yes to the drawing, 24 Nov 2026: "when i press
   the highlighted button it should change to entire contract so that when i ask jambo, jambo builds the entire contract
   for me. Jambo can initially ask me questions if clarity is needed") ════
   The tag in Jambo's box names the clause in hand by the paper's own number ("Clause 4"); pressed, it says "Contract"
   and a sentence then goes to the WHOLE contract: (1) a few questions first, one at a time, a choice each and his usual
   pick marked, "Something else" typed — the first, when sections are already written, always "keep them or rewrite
   them too" (no AI for that one); the rest at most SECTION_ASK_MAX from POST /api/ai/section {ask:true}, only what the
   words and the paper do not settle; (2) each section still to write drafted by the same route, one call each, its
   draft a CARD on that section's own thread (the card one section's ask makes, so Apply is tbAccept, Discard tbDiscard,
   Undo as today) and shown in place on the paper, in green, NOT written; Stop keeps what is drafted; a failure is said
   on its row and where he stopped; (3) the person decides: Apply all, one by one, or Discard all. Nothing reaches the
   paper but a person's press (rule 7). */
const TB_WHOLE_Q_MAX = 4;
function tbScopeAll() { return !!(_tb && _tb.scope === 'all' && _tb.blocks.length && !_tb.outline); }
/* the tag's words: the paper's own number, else the heading shortened; "Contract" for the whole */
function tbScopeLabel() {
  if (tbScopeAll()) return i18t('tb_tag_contract');
  const sec = _tb && _tb.focus != null ? tbSectionAt(_tb.focus) : null;
  if (!sec) return i18t('tb_tag_contract');
  const n = tbPaperNo(sec);
  if (n) return i18t('tb_tag_clause', { n: String(n).replace(/\.$/, '') });
  const h = String(sec.head || i18t('tb_untitled')).trim();
  return h.length > 22 ? h.slice(0, 21).trim() + '…' : h;
}
function tbScopeToggle() {
  if (!_tb || !_tb.blocks.length || _tb.outline) return;
  _tb.scope = tbScopeAll() ? 'sec' : 'all';
  _tb.tab = 'build';
  /* back to one clause with none in hand: the first still to write is taken, through the one writer of it */
  if (_tb.scope === 'sec' && _tb.focus == null) { const first = tbNextEmpty(null) || tbSections()[0]; if (first) { tbFocus(first.k); return; } }
  tbPaintRail(); tbPaintPaper();
  const box = document.getElementById('tb-ask'); if (box && typeof fieldFocus === 'function') fieldFocus(box, { focusVisible: false });
}
function tbWholePending(k) {
  const th = (_tb.thread && _tb.thread[k]) || [];
  for (let i = th.length - 1; i >= 0; i--) { const a = th[i] && th[i].card; if (a && a.whole && !a.applied && !a.discarded) return { i, a }; }
  return null;
}
function tbWholeAnswersText(w) {
  const lines = (w.qs || []).map((q, i) => { const a = w.ans[i]; if (!a || a.skip) return ''; return `- ${q.question}: ${a.text}`; }).filter(Boolean);
  return lines.length ? '\n\nTheir answers:\n' + lines.join('\n') : '';
}
/* A CHANGE THAT NAMES ITS SECTIONS CHANGES ONLY THOSE (owner, 3 Dec 2026, MK-527 fix 5: "Fix Fees and Service Levels, use
   Customer not Buyer" got "Nothing is left to write"): read off the words, no model — the sections whose heading's
   words the message all says ("Fees", "Service Levels", or "section 4"), and each word swap it asks ("use Customer not
   Buyer", "Customer instead of Buyer", "replace Buyer with Customer", "change Buyer to Customer") */
const TB_SWAP_RES = [
  /\buse\s+["“'‘]?([A-Za-zÅÄÖåäö][\w\-]{0,30})["”'’]?\s*,?\s+(?:not|instead\s+of|rather\s+than)\s+(?:the\s+)?["“'‘]?([A-Za-zÅÄÖåäö][\w\-]{0,30})["”'’]?/gi,
  /\b(?:the\s+)?["“'‘]?([A-Za-zÅÄÖåäö][\w\-]{0,30})["”'’]?\s+instead\s+of\s+(?:the\s+)?["“'‘]?([A-Za-zÅÄÖåäö][\w\-]{0,30})["”'’]?/gi,
];
const TB_SWAP_TO_RES = [
  /\breplace\s+(?:the\s+)?["“'‘]?([A-Za-zÅÄÖåäö][\w\-]{0,30})["”'’]?\s+with\s+(?:the\s+)?["“'‘]?([A-Za-zÅÄÖåäö][\w\-]{0,30})["”'’]?/gi,
  /\bchange\s+(?:the\s+word\s+)?["“'‘]?([A-Za-zÅÄÖåäö][\w\-]{0,30})["”'’]?\s+(?:to|into)\s+(?:the\s+)?["“'‘]?([A-Za-zÅÄÖåäö][\w\-]{0,30})["”'’]?/gi,
];
const TB_CHANGE_CUE = /\b(?:fix|change|changes|only|rewrite|redo|update|edit|amend|revise|shorten|tighten|improve|adjust|correct|make|add|remove|delete|replace|use|ändra|fixa|bara|skriv\s+om|uppdatera|justera)\b|\bsection\b|\bclause\b|§/i;
const TB_NAME_CUE = /^(?:fix|change|only|rewrite|redo|update|edit|amend|revise|shorten|tighten|improve|adjust|correct|section|clause|ändra|fixa|bara|uppdatera|justera|and|och|also|plus)$/;
const TB_HEAD_SMALL = new Set(['and', 'the', 'of', 'for', 'to', 'in', 'on', 'a', 'an', 'or', 'och', 'av', 'för']);
const tbReEsc = w => String(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tbStem = w => (w.length > 3 ? w.replace(/s$/, '') : w);
function tbWholeTargetOf(msg) {
  const m = String(msg || ''), swaps = [];
  const secs = tbSections(), heads = new Set(secs.map(s => String(s.head || '').toLowerCase()));
  const add = (to, from) => { to = String(to || '').trim(); from = String(from || '').trim();
    if (!to || !from || to.toLowerCase() === from.toLowerCase() || heads.has(from.toLowerCase()) || /^(?:section|clause|it|this|that)$/i.test(from)) return;
    if (!swaps.some(x => x[0].toLowerCase() === from.toLowerCase())) swaps.push([from, to]); };
  TB_SWAP_RES.forEach(re => { re.lastIndex = 0; for (let x; (x = re.exec(m));) add(x[1], x[2]); });
  TB_SWAP_TO_RES.forEach(re => { re.lastIndex = 0; for (let x; (x = re.exec(m));) add(x[2], x[1]); });
  /* the swap's own words never name a section */
  const rest = swaps.reduce((t, [f, to]) => t.replace(new RegExp('\\b(?:' + [f, to].map(tbReEsc).join('|') + ')\\b', 'gi'), ' '), m).toLowerCase();
  /* a heading is named when its words stand together in the message; the longest headings are read first and their
     words used up, so "Service Levels" never also names "Services" */
  /* each word with the word before it: a one-word heading is named only where it stands as a name — after a change word,
     "only", "and", a comma, "section" — never inside another phrase ("the payment terms" is no Term section) */
  const toks = rest.split(/([^a-z0-9åäöéü]+)/);
  const said = [], prev = [];
  let last = '';
  toks.forEach(x => { if (!x) return; if (/^[^a-z0-9åäöéü]+$/.test(x)) { if (/[,;:&]/.test(x)) last = ','; return; }
    if (!TB_HEAD_SMALL.has(x)) { said.push(tbStem(x)); prev.push(last); last = x; } else if (TB_NAME_CUE.test(x)) last = x; });
  const free = p => !p || p === ',' || TB_NAME_CUE.test(p);
  /* "the whole contract", "all of it", "every section" is the whole paper, whatever heading words it also says */
  const whole = /\b(?:whole|entire|every\s+section|all\s+(?:of\s+it|sections|the\s+sections)|everything|hela|alla\s+avsnitt|allt)\b/i.test(m);
  const only = [];
  secs.forEach(s => { const no = String(tbPaperNo(s) || '').replace(/\.$/, '');
    if (no && new RegExp('(?:\\bsection|\\bclause|§)\\s*' + tbReEsc(no) + '(?![\\d.])', 'i').test(m)) only.push(s.k); });
  const title = tbTitleIndex(_tb.blocks || []);
  /* no change word at all is a description of a paper, never a change to named sections */
  if (!TB_CHANGE_CUE.test(m)) return { only: only.filter(k => k !== title), swaps };
  secs.filter(s => s.headIndex !== title).map(s => ({ s, hw: String(s.head || '').toLowerCase().split(/[^a-z0-9åäöéü]+/).filter(w => w && !TB_HEAD_SMALL.has(w) && !/^\d+$/.test(w)).map(tbStem) }))
    .filter(x => x.hw.length && !whole).sort((p, q) => q.hw.length - p.hw.length)
    .forEach(({ s, hw }) => { for (let i = 0; i + hw.length <= said.length; i++) {
      if (hw.every((w, j) => said[i + j] === w) && (hw.length > 1 || free(prev[i]))) { said.splice(i, hw.length, '\u0000'); prev.splice(i, hw.length, ''); if (!only.includes(s.k)) only.push(s.k); return; } } });
  return { only: secs.filter(s => only.includes(s.k) && s.headIndex !== title).map(s => s.k), swaps };
}
/* a word swap made through the whole paper, "the Buyer" → "the Customer", keeping each word's first-letter case; nothing
   inside a {{marker}} or an HTML tag is touched. Returns how many places changed. */
function tbWholeSwap(swaps) {
  let n = 0;
  (swaps || []).forEach(([from, to]) => {
    const re = new RegExp('(\\{\\{[^}]*\\}\\}|<[^>]*>)|\\b' + tbReEsc(from) + '\\b', 'gi');
    const idx = (_tb.blocks || []).map((b, i) => (b && ['heading', 'fixed_text', 'field_group'].includes(b.blockType) ? i : -1)).filter(i => i >= 0);
    n += tbReplaceWords(idx, b => { let k = 0;
      const content = String(b.content || '').replace(re, (mm, keep) => { if (keep) return mm; k++;
        return mm === mm.toUpperCase() && mm.length > 1 ? to.toUpperCase() : /^[A-ZÅÄÖ]/.test(mm) ? to.charAt(0).toUpperCase() + to.slice(1) : to.charAt(0).toLowerCase() + to.slice(1); });
      return { content, n: k }; });
  });
  if (n) tbTouch();
  return n;
}
async function tbWholeStart(said, o = {}) {
  said = String(said || '').trim().slice(0, TB_ASK_MAX);
  if (!said) { toast(i18t('tb_pb_say_first'), 'err'); return; }
  const box = document.getElementById('tb-ask'); if (box) box.value = ''; _tb.ask._all = '';
  /* NAMED SECTIONS AND WORD SWAPS ARE DONE AS ASKED, NOTHING ELSE TOUCHED, NO "keep or rewrite all" asked (fix 5) */
  /* the sentence that made the paper is a description, never a change: the first draft writes every section (Deep Check) */
  const aim = o.first ? { only: [], swaps: [] } : tbWholeTargetOf(said);
  if (aim.only.length || aim.swaps.length) {
    if (aim.swaps.length) {
      /* a swap through the whole paper carries its Undo (Deep Check, 5 Dec 2026: Undo over asking) — put back through the
         same one writer, only while each block still reads what the swap left */
      const was = new Map((_tb.blocks || []).map(b => [b, String((b && b.content) || '')]));
      const swapped = tbWholeSwap(aim.swaps); tbPaintPaper();
      const left = new Map((_tb.blocks || []).map(b => [b, String((b && b.content) || '')]));
      const undo = () => { const idx = (_tb.blocks || []).map((b, i) => (was.has(b) && left.get(b) === String(b.content || '') && was.get(b) !== left.get(b) ? i : -1)).filter(i => i >= 0);
        if (tbReplaceWords(idx, b => ({ content: was.get(b), n: 1 }))) { tbTouch(); tbPaintPaper(); tbPaintRail(); } };
      toast(i18tn('tb_w_swapped', swapped, { n: swapped, list: aim.swaps.map(([f, t]) => `${f} → ${t}`).join(', ') }), swapped ? 'ok' : 'warn',
        swapped ? { action: { label: i18t('act_undo'), onClick: undo } } : undefined); }
    if (!aim.only.length) { tbPaintRail(); return; }
    if (!(typeof copilotAvailable === 'function' && copilotAvailable())) { _tb.whole = { said, phase: 'nokey', qs: [], ans: [], items: [] }; tbPaintRail(); return; }
    _tb.whole = { said, phase: 'loading', qs: [], ans: [], at: 0, items: [] };
    return tbWholeWrite({ only: aim.only });
  }
  const me = _tb;
  /* asked again once his drafts wait: the change goes to the whole draft, with the answers already given */
  if (_tb.whole && _tb.whole.phase === 'ready' && _tb.whole.items.some(x => x.st === 'done' && tbWholePending(x.k))) {
    _tb.whole.change = said; return tbWholeWrite({ again: true });
  }
  if (!(typeof copilotAvailable === 'function' && copilotAvailable())) { _tb.whole = { said, phase: 'nokey', qs: [], ans: [], items: [] }; tbPaintRail(); return; }
  const secs = tbSections();
  const written = secs.filter(s => tbSectionText(s));
  const qs = [];
  if (written.length) qs.push({ own: 'keep', question: i18tn('tb_wq_keep', written.length, { n: written.length }), options: [i18t('tb_wq_keep_a'), i18t('tb_wq_keep_b')], usual: 0 });
  _tb.whole = { said, phase: 'loading', qs, ans: [], at: 0, items: [] };
  tbPaintRail();
  try {
    const d = await api('ai/section', 'POST', { ask: true, sentence: (said + tbFactsSay()).slice(0, 2000), sections: secs.map(s => ({ heading: s.head, written: !!tbSectionText(s) })) }, { quiet: true });
    if (_tb !== me || !_tb.whole || _tb.whole.said !== said) return;
    for (const q of (d && d.questions) || []) if (_tb.whole.qs.length < TB_WHOLE_Q_MAX) _tb.whole.qs.push(q);
  } catch (e) {
    if (_tb !== me || !_tb.whole) return;
    /* the questions are a help, not a gate: unasked, he writes from the words, and says so */
    _tb.whole.askFail = tbSay(e);
    if (e && (e.needsKey || e.kind === 'noKey')) { _tb.whole.phase = 'nokey'; tbPaintRail(); return; }
  }
  _tb.reads++;
  if (!_tb.whole.qs.length) return tbWholeWrite();
  _tb.whole.phase = 'asking'; tbPaintRail();
}
/* ONLY WHAT THE PERSON PRESSES IS AN ANSWER (owner, 3 Dec 2026, MK-527 fix 10: question 3 was answered "No specific
   remedy" unchosen): pressing an answer CHOOSES it and stays on the question; Next moves on only once one is chosen or
   typed, and is grey until then (never "the usual" put in by itself); Skip is its own press. A press in the first
   moments after the question is drawn is let go — the panel may still be settling under the hand (TB_WQ_SETTLE_MS) */
const TB_WQ_SETTLE_MS = 350;
function tbWholeAnswer(o) {
  const w = _tb && _tb.whole; if (!w || w.phase !== 'asking') return;
  const q = w.qs[w.at]; if (!q) return;
  if (o.back) { w.at = Math.max(0, w.at - 1); tbPaintRail(); return; }
  if (!o.back && w.drawnAt && Date.now() - w.drawnAt < TB_WQ_SETTLE_MS) return;
  if (o.opt != null) { if (!q.options[o.opt]) return; w.ans[w.at] = { opt: o.opt, text: q.options[o.opt] }; tbPaintRail({ keep: true }); return; }
  if (o.skip) w.ans[w.at] = { skip: true };
  else if (o.text) w.ans[w.at] = { text: String(o.text).trim().slice(0, 200) };
  else if (o.next) { if (!w.ans[w.at] || w.ans[w.at].skip) return; }
  else return;
  w.at++;
  if (w.at >= w.qs.length) { Promise.resolve(tbWholeWrite()).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbWholeAnswer', err)); return; }
  tbPaintRail();
}
/* how many sections Jambo writes side by side in a whole first draft */
const TB_WHOLE_AT_ONCE = 4;
async function tbWholeWrite(o = {}) {
  const w = _tb && _tb.whole; if (!w) return;
  const me = _tb;
  const keep = w.qs.findIndex(q => q.own === 'keep');
  const rewrite = keep >= 0 && w.ans[keep] && w.ans[keep].opt === 1;
  let targets;
  if (o.only) targets = tbSections().filter(s => o.only.includes(s.k));
  else if (o.again) {
    targets = w.items.filter(x => x.st === 'done' && tbWholePending(x.k)).map(x => tbSectionAt(x.k)).filter(Boolean);
    targets.forEach(s => { const p = tbWholePending(s.k); if (p) p.a.discarded = true; });
  } else { const ti = tbTitleIndex(_tb.blocks); targets = tbSections().filter(s => s.headIndex !== ti && (rewrite ? !tbRich(_tb.blocks[s.headIndex]) : tbSectionOwes(s))); }
  if (!targets.length) { w.phase = 'none'; tbPaintRail(); return; }
  const kept = o.again ? w.kept : tbSections().length - targets.length;
  const only = !!o.only;
  w.kept = kept;
  w.items = targets.map(s => ({ k: s.k, st: 'wait' })); w.phase = 'writing'; w.stop = false; w.why = '';
  /* the person's own words first, the facts last: a cut at the cap never takes their answers or their change */
  const sentence = (w.said + tbWholeAnswersText(w) + (w.change ? `\n\nNow change the whole draft: ${w.change}` : '') + tbPartyNamesSay() + tbFactsSay()).slice(0, 2000);
  tbPaintRail(); tbPaintPaper();
  /* THE WHOLE FIRST DRAFT IN ONE GO (brief 2 Dec 2026, Process B: "each section takes about 30 seconds of waiting, 10+
     minutes for 10+ sections"): TB_WHOLE_AT_ONCE sections are written side by side, each card landing as it comes */
  const one = async it => {
    if (_tb !== me || _tb.whole !== w) return;
    if (w.stop) { it.st = 'stopped'; return; }
    const sec = tbSectionAt(it.k); if (!sec) { it.st = 'fail'; it.why = i18t('tb_w_gone'); return; }
    it.st = 'busy'; tbPaintRail();
    const std = tbStandardFor(sec.head);
    try {
      const nbOf = _tb.nb && _tb.nb[sec.k], nbx = nbOf ? { notebook: { id: nbOf.id, refs: nbOf.refs, note: nbOf.note } } : {};
      /* a section named for a change is changed FROM ITS OWN WORDS (fix 5): what it reads now goes with the ask */
      const now = only ? tbSectionText(sec).slice(0, 900) : '';
      const ask = only ? (`Change ONLY this section, as asked: ${w.said}\n\nIt reads now:\n“${now}”\nKeep everything the ask does not touch.` + tbPartyNamesSay() + tbFactsSay()).slice(0, 2000) : sentence;
      const d = await api('ai/section', 'POST', { sentence: ask, heading: sec.head || i18t('tb_untitled'), intent: (_tb.intent && _tb.intent[sec.k]) || '', ...nbx,
        standards: std ? [{ category: sec.head || '', rule: std }] : [] }, { quiet: true });
      if (_tb !== me || _tb.whole !== w) return;
      _tb.reads++;
      const text = String((d && d.text) || '').trim();
      if (!text || !tbCardWording({ text })) { it.st = 'fail'; it.why = i18t('tb_kept_off'); }
      else {
        it.idx = tbThread(sec.k).length;
        tbTurn(sec.k, { who: 'ai', text: String((d && d.note) || '').trim(), card: { src: i18t('tb_pb_src_ai'), tone: 'ai', whole: true,
          text, asked: w.said, read: _tb.reads, before: tbSectionText(sec), rests: tbRestsLine(sec, null), ...(d && d.heading ? { heading: String(d.heading) } : {}) } });
        it.st = 'done';
        if (d && d.truncated) it.cut = true;
        /* ITS NOTEBOOK, SAID (Deep Check R21-F4, fresh eyes): a section proposed from a Notebook document the reader may
           not see, or whose sections were not found, was written without it; one cut short was read in part */
        if (nbOf && d && d.nbUnseen) it.nbMiss = true;
        else if (nbOf && d && d.notebook && d.notebook.cut) it.nbCut = true;
      }
    } catch (e) {
      if (_tb !== me || _tb.whole !== w) return;
      it.st = 'fail'; it.why = tbSay(e);
      /* no key, a ceiling or a refusal stops the rest: said once, where he stopped */
      if (e && (e.needsKey || e.kind === 'noKey' || e.spendLimit || e.dailyLimit || e.allowanceExhausted || e.status === 429 || e.status === 402)) { w.stop = true; w.why = it.why; }
    }
    tbPaintRail({ keep: true }); tbPaintPaper();
  };
  const queue = w.items.slice();
  await Promise.all(Array.from({ length: Math.min(TB_WHOLE_AT_ONCE, queue.length) }, async () => { while (queue.length) await one(queue.shift()); }));
  if (_tb !== me || _tb.whole !== w) return;
  w.phase = 'ready'; w.change = '';
  tbPaintRail(); tbPaintPaper();
}
function tbWholeStop() { const w = _tb && _tb.whole; if (w && w.phase === 'writing') { w.stop = true; tbPaintRail({ keep: true }); } }
async function tbWholeApplyAll() {
  const w = _tb && _tb.whole; if (!w) return;
  for (const it of w.items) { const p = tbWholePending(it.k); if (p) await tbAccept(it.k, p.i); }
  tbFactsFields();
  tbPaintRail(); tbPaintPaper();
}
/* EVERY FACT HAS A FIELD (owner, 3 Dec 2026, MK-527 fix 4): a fact checked in the pop-up that no field of this template
   answers gets one — empty here (the template is reused), filled from the facts when a contract is drafted from it
   (factsPrefillFor at Draft a contract from it). Never dropped; a field the wording does not place is asked on the
   fill form (the server's publish says so as a note). Returns how many were made. */
function tbFactsFields() {
  if (!_tb || !_tb.facts || typeof factsMissingFields !== 'function') return 0;
  const miss = factsMissingFields((_tb.fields || []).map(f => ({ key: f.fieldKey, label: f.label, type: f.fieldType })), _tb.facts);
  miss.forEach(m => _tb.fields.push({ fieldKey: tbFieldKeyOf(m.key), label: m.label, section: '', fieldType: m.type, control: 'free', options: [],
    required: false, defaultValue: '', helpText: '', detectionConfidence: 'manual', humanReviewed: true }));
  if (miss.length) tbTouch();
  return miss.length;
}
function tbWholeDiscardAll() {
  const w = _tb && _tb.whole; if (!w) return;
  for (const it of w.items) { const p = tbWholePending(it.k); if (p) p.a.discarded = true; }
  tbPaintRail(); tbPaintPaper();
}
/* One by one: the first draft still waiting is taken in hand, its own card (Apply · Discard · Refine) as today */
function tbWholeOneByOne() {
  const w = _tb && _tb.whole; if (!w) return;
  const it = w.items.find(x => tbWholePending(x.k)); if (!it) return;
  _tb.scope = 'sec'; tbFocus(it.k, { scroll: true });
}
function tbWholeLaneHtml() {
  const w = _tb.whole, E = esc;
  const secs = tbSections(), written = secs.filter(s => !tbSectionOwes(s)).length, toWrite = secs.length - written;
  const head = (title, badge) => `<div class="tb-w-head"><b>${E(title)}</b>${badge || ''}</div>`;
  const bdg = (tone, w2, spin) => `<span class="tb-w-bdg is-${tone}">${spin ? '<span class="tb-w-spin" aria-hidden="true"></span>' : '<i aria-hidden="true"></i>'}${E(w2)}</span>`;
  const bar = (n, m, tone) => `<div class="tb-w-prog"><div class="b"><i style="width:${m ? Math.round(n / m * 100) : 0}%" class="is-${tone}"></i></div></div>`;
  if (!w || w.phase === 'none') {
    return `<div class="tb-w">${head(i18t('tb_w_title'), toWrite ? bdg('amber', i18tn('tb_w_to_write', toWrite, { n: toWrite })) : bdg('green', i18t('tb_w_all_written')))}
      ${bar(written, secs.length, 'green')}<div class="tb-w-leg"><span>${E(i18t('tb_w_written_of', { n: written, m: secs.length }))}</span></div>
      <p class="tb-w-say">${E(w && w.phase === 'none' ? i18t('tb_w_nothing') : i18t('tb_w_say'))}</p>
      <p class="tb-w-lbl">${E(i18t('tb_w_try'))}</p><div class="tb-w-chips">${['tb_w_try1', 'tb_w_try2', 'tb_w_try3'].map(k => `<button type="button" class="tb-w-chip" data-tb-wtry="${k}">${E(i18t(k))}</button>`).join('')}</div></div>`;
  }
  const said = `<div class="tb-w-you">${E(w.said)}</div>`;
  if (w.phase === 'nokey') return `<div class="tb-w">${said}<p class="tb-w-say is-amber">${E(i18t('tb_pb_nokey'))}</p></div>`;
  if (w.phase === 'loading') return `<div class="tb-w">${said}<p class="tb-w-say">${typeof busyHtml === 'function' ? busyHtml(i18t('tb_w_thinking')) : E(i18t('tb_w_thinking'))}</p></div>`;
  const done = w.qs.map((q, i) => { const a = w.ans[i]; return i < w.at && a ? `<div class="tb-w-ans"><span class="ok">✓</span><span>${E(q.question)}</span><b>${E(a.skip ? i18t('tb_w_skipped') : a.text)}</b></div>` : ''; }).join('');
  if (w.phase === 'asking') {
    const q = w.qs[w.at], a = w.ans[w.at];
    /* the moment a NEW question is drawn (TB_WQ_SETTLE_MS lets a press that lands while it settles go) */
    if (w.drawnFor !== w.at) { w.drawnFor = w.at; w.drawnAt = Date.now(); }
    const dots = w.qs.map((x, i) => `<i class="${i < w.at ? 'd' : i === w.at ? 'n' : ''}"></i>`).join('');
    return `<div class="tb-w">${said}${done}<div class="tb-wq" data-tb-wq="${w.at}" data-tb-wq-since="${w.drawnAt || 0}">
      <div class="tb-wq-h"><span>${E(i18t('tb_w_before'))}</span><span class="dots" aria-hidden="true">${dots}</span><span>${E(i18t('tb_w_q_of', { k: w.at + 1, n: w.qs.length }))}</span></div>
      <p class="tb-wq-q">${E(q.question)}</p>
      ${q.options.map((o, i) => `<button type="button" class="tb-wq-o${a && a.opt === i ? ' is-on' : ''}" data-tb-wopt="${i}"><span class="k">${i + 1}</span><span class="t">${E(o)}</span>${q.usual === i ? `<span class="s">${E(i18t('tb_w_usual'))}</span>` : ''}</button>`).join('')}
      <div class="tb-wq-o is-other"><span class="k">${q.options.length + 1}</span><input type="text" id="tb-wother" maxlength="200" placeholder="${E(i18t('tb_w_other'))}" aria-label="${E(i18t('tb_w_other'))}" value="${a && a.opt == null && !a.skip ? E(a.text || '') : ''}"></div>
      <div class="tb-wq-f">${w.at > 0 ? `<button type="button" class="tb-w-link" data-tb-wback>‹ ${E(i18t('tb_w_back'))}</button>` : ''}<button type="button" class="tb-w-link" data-tb-wskip>${E(i18t('tb_w_skip'))}</button><span class="sp"></span><button type="button" class="ui-btn ui-btn-sm ui-btn-primary" data-tb-wnext${a && !a.skip && (a.opt != null || a.text) ? '' : ` disabled aria-disabled="true" title="${E(i18t('tb_w_pick_first'))}"`}>${E(i18t('tb_w_next'))}</button></div>
    </div></div>`;
  }
  const n = w.items.length, drafted = w.items.filter(x => x.st === 'done').length;
  const row = it => { const sec = tbSectionAt(it.k); const no = sec ? tbPaperNo(sec) : ''; const p = tbWholePending(it.k);
    const th = (_tb.thread[it.k] || [])[it.idx]; const a = th && th.card;
    const st = it.st === 'busy' ? bdg('violet', i18t('tb_w_writing'), true) : it.st === 'wait' ? bdg('gray', i18t('tb_w_waiting'))
      : it.st === 'fail' ? bdg('red', i18t('tb_w_failed')) : it.st === 'stopped' ? bdg('gray', i18t('tb_w_stopped'))
      : a && a.applied ? bdg('green', i18t('tb_applied')) : a && a.discarded ? bdg('gray', i18t('tb_w_discarded')) : bdg('violet', i18t('tb_w_drafted'));
    const acts = w.phase === 'ready' && p ? `<span class="tb-w-acts"><button type="button" class="tb-w-link" data-tb-use="${it.k}:${p.i}">${E(i18t('tb_pb_apply'))}</button><button type="button" class="tb-w-link is-q" data-tb-discard="${it.k}:${p.i}">${E(i18t('tb_discard'))}</button></span>` : st;
    return `<tr data-tb-wrow="${it.k}"${it.st === 'busy' ? ' class="is-sel"' : ''}><td class="n">${E(no || '·')}</td><td><span class="h">${E((sec && sec.head) || i18t('tb_untitled'))}</span>${it.why ? `<span class="w">${E(it.why)}</span>` : it.cut ? `<span class="w">${E(i18t('tb_w_cut'))}</span>` : it.nbMiss ? `<span class="w">${E(i18t('tb_w_nb_miss'))}</span>` : it.nbCut ? `<span class="w">${E(i18t('tb_w_nb_cut'))}</span>` : ''}</td><td class="r">${acts}</td></tr>`; };
  const table = `<table class="tb-w-tbl"><tbody>${w.items.map(row).join('')}</tbody></table>`;
  if (w.phase === 'writing') {
    return `<div class="tb-w">${said}${done}${head(i18t('tb_w_writing_t'), bdg('violet', i18t('tb_w_n_of', { n: drafted, m: n })))}
      ${bar(drafted, n, 'violet')}<div class="tb-w-leg"><span>${E(i18tn('tb_w_kept', w.kept || 0, { n: w.kept || 0 }))}</span></div>${table}
      <div class="tb-w-f"><button type="button" class="ui-btn ui-btn-sm" data-tb-wstop ${w.stop ? 'disabled' : ''}>${E(i18t('tb_w_stop'))}</button><span class="tb-w-q">${E(w.stop ? i18t('tb_w_stopping') : i18t('tb_w_stop_s'))}</span></div></div>`;
  }
  const waiting = w.items.filter(x => tbWholePending(x.k)).length;
  return `<div class="tb-w">${said}${done}${head(i18tn('tb_w_ready', drafted, { n: drafted }), waiting ? bdg('amber', i18t('tb_w_not_on')) : bdg('green', i18t('tb_w_settled')))}
    ${w.why ? `<p class="tb-w-say is-amber">${E(i18t('tb_w_stopped_why', { why: w.why }))}</p>` : `<p class="tb-w-say">${E(waiting ? i18t('tb_w_ready_say') : i18t('tb_w_settled_say'))}</p>`}
    ${table}
    ${waiting ? `<div class="tb-w-f"><button type="button" class="ui-btn ui-btn-sm ui-btn-primary" data-tb-wall>${E(i18tn('tb_w_apply_all', waiting, { n: waiting }))}</button><button type="button" class="ui-btn ui-btn-sm" data-tb-wone>${E(i18t('tb_w_one'))}</button><span class="sp"></span><button type="button" class="tb-w-link is-q" data-tb-wdrop>${E(i18t('tb_w_discard_all'))}</button></div>
    <p class="tb-w-q">${E(i18t('tb_w_undo_s'))}</p>` : ''}</div>`;
}
/* ---- IS THIS CARD CARRYING WORDING, OR A REMARK ABOUT THE JOB? ----
   (Young reported it 17 Sep 2026, over a screenshot of section 3 of a
   Transportation Management template reading "Without seeing HaTi's own
   standard wording … I risk drafting something that …")

   THE CAUSE IS FIXED ONE LEVEL UP — aiLooksConversational's verb list is
   inverted now, so a refusal comes back as `advice` with an empty
   proposedText and tbSend's `answered` branch prints it with no card at all.
   THIS IS THE SECOND WALL, and it exists because the first one is a
   JUDGEMENT about sentences: the guard has been extended three times and the
   model found a new phrasing each time. Asked again HERE, at the one press
   that writes into the template, so a sentence that slips the reading still
   cannot become a clause.

   ONE READING, TWO ASKERS — the card and the press — so a card that offers
   Apply and a press that refuses it can never be the same card. Where the
   module that answers is not on this stage the answer is "wording", which is
   exactly how this page behaved before the wall existed. */
/* EVERY WAY WORDS REACH THE PAPER ASKS THE SAME WALL (owner, 25 Oct 2026, over
   a Parties section that read "Drafted the Parties section for … template"):
   Apply asks tbCardWording at the press; a library clause and an outline's
   section arrive through tbAddBlock with no press, so they ask it here, and a
   note is left out — the section arrives empty, never written with a remark */
function tbSafeWords(t){ return tbCardWording({ text: t }) ? t : ''; }
/* A LIBRARY CLAUSE TAKES THIS PAPER'S PARTY NAMES (owner, 3 Dec 2026, MK-527 fix 7: the library Fees clause said "The
   Buyer" in a Customer/Supplier contract): every way a library clause comes in (the outline, Add a standard, the
   section's library card) swaps the other side words — Buyer, Client, Purchaser for the paying party's name; Seller,
   Vendor, Provider for the paid party's — keeping "the"/"The"; a paper with no such pair keeps the words */
const TB_CUR_CODES_RE = /\b(?:SEK|EUR|USD|GBP|NOK|DKK|KES|TZS|UGX|RWF|ZAR|CHF|JPY|CNY|INR|AUD|CAD|ISK|PLN)\b/g;
function tbLibWords(t) {
  const w = tbSafeWords(t); if (!w) return '';
  const roles = typeof tbRoleWords === 'function' ? tbRoleWords() : [];
  const PAYER = window.TPL_PAYER_RE || /\b(customer|buyer|client|purchaser)\b/i, PAYEE = window.TPL_PAYEE_RE || /\b(supplier|seller|vendor|provider)\b/i;
  const payer = roles.find(r => PAYER.test(r) && !PAYEE.test(r)), payee = roles.find(r => PAYEE.test(r) && !PAYER.test(r));
  let out = w;
  const swap = (list, to) => { if (!to) return; list.filter(x => x.toLowerCase() !== to.toLowerCase() && !to.toLowerCase().endsWith(' ' + x.toLowerCase()))
    .forEach(x => { out = out.replace(new RegExp('\\b(the|The|THE)\\s+' + x + '\\b', 'g'), (m, the) => the + ' ' + to); }); };
  swap(window.CLASH_PAYER_WORDS || ['Customer', 'Buyer', 'Client', 'Purchaser'], payer);
  swap(window.CLASH_PAYEE_WORDS || ['Supplier', 'Seller', 'Vendor', 'Service Provider', 'Provider', 'Contractor'], payee);
  /* THE LIBRARY'S CURRENCY IS THIS DEAL'S (5 Dec 2026, MK-527 fix 2 seen on the real page: an approved Fees clause said
     "in KES" on a SEK 600,000 snow contract): a currency the facts name replaces any other code in the borrowed words */
  const fv = _tb && _tb.facts && ((_tb.facts.F && _tb.facts.F.value) || _tb.facts.value);
  const cur = String((fv && fv.cur) || '').toUpperCase();
  if (/^[A-Z]{3}$/.test(cur)) out = out.replace(TB_CUR_CODES_RE, m => (m === cur ? m : cur));
  return out;
}
/* A SAVED TEMPLATE IS LOOKED OVER ON OPEN, NEVER CHANGED: any section whose
   wording reads like a note about the drafting is said on its own thread, in
   amber, for a person to look at */
function tbNotesOnPaper(){
  if (!_tb) return null;
  let first = null;
  for (const sec of tbSections()){
    const t = tbSectionText(sec);
    if (t && !tbCardWording({ text: t })){ tbTurn(sec.k, { who: 'ai', text: i18t('tb_note_on_paper'), tone: 'amber' }); first = first || sec; }
  }
  return first;
}
function tbCardWording(a){
  const t = String((a && a.text) || '').trim();
  if (!t) return false;
  try{ if (typeof aiLooksConversational === 'function' && aiLooksConversational(t)) return false; }catch(_){ globalThis.hatiQuiet?.('views/templatebuilder:tbCardWording', _); }
  return true;
}

/* ---- APPLY: the one press that moves wording into the record ----
   It writes the SAME block content a keystroke writes — no second writer — and
   then asks the blanks reader what should be a blank. Walk me through it moves
   the section in hand on to the next empty one; the paper is not scrolled, so
   the words that just landed stay in view. */
async function tbAccept(k, idx) {
  const sec = tbSectionAt(k); const turn = tbThread(k)[idx]; const a = turn && turn.card;
  if (!sec || !a || !a.text || a.applied) return;
  /* THE SECOND WALL, asked at the press — see tbCardWording. The card does not
     draw Apply for one of these, so this is reached only by a door that got
     round the drawing; it refuses in words rather than silently. */
  if (!tbCardWording(a)){
    tbTurn(k, { who: 'ai', text: i18t('tb_not_wording'), tone: 'amber' });
    tbPaintRail();
    return;
  }
  a.snap = tbBlocksSnap();
  const bi = tbWordingBlock(sec);
  /* every [bracketed] gap in Jambo's wording is a field from the press on (MK-527 fix 3); tbMarkersAdopt below makes them */
  _tb.blocks[bi].content = tbGapsToMarkers(a.text).text;
  /* Copilot's wording is plain text, so the block is plain from here on: the
     card showed the section's whole text against it before the press. */
  delete _tb.blocks[bi].format;
  tbDropExtraBody(sec, bi);
  tbTouch();
  /* the heading Jambo was asked to rename (bug 12): the section's own heading block takes the new words */
  if (a.heading && sec.headIndex != null && _tb.blocks[sec.headIndex] && _tb.blocks[sec.headIndex].blockType === 'heading') {
    _tb.blocks[sec.headIndex].content = a.heading; delete _tb.blocks[sec.headIndex].format; }
  a.applied = true;
  a.after = tbBlocksSig();
  const receipt = i18t(tbPaperNo(sec) ? 'tb_pb_applied' : 'tb_pb_applied_un', { n: tbPaperNo(sec), head: sec.head || i18t('tb_untitled') });
  tbTurn(k, { who: 'ai', receipt });
  tbMarkersAdopt();
  tbPaintPaper(); tbPatchDirty();
  Promise.resolve(tbBlanksRun(k, a.text)).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbAccept', err));
  /* APPLY STAYS ON ITS SECTION (user testing, 2 Dec 2026: "Apply moves to the next section by itself. That makes Next
     section skip one"): the receipt is said here, and the chip under it — "Next: …", the next section still to write —
     is the one way on */
  tbPaintRail();
}

/* UNDO IS EXACT OR IT IS NOT OFFERED: the blocks Apply replaced are kept on the
   card, and put back only while the paper is still as Apply left it — a later
   edit is never thrown away by an Undo pressed on an older card */
const tbBlocksSig = () => JSON.stringify(((_tb && _tb.blocks) || []).map(b => [b.blockType, b.content]));
const tbBlocksSnap = () => ((_tb && _tb.blocks) || []).map(b => ({ ...b }));
function tbUndoable(a) { return !!(a && a.applied && a.snap && a.after && a.after === tbBlocksSig()); }
function tbUndo(k, idx) {
  const turn = tbThread(k)[idx]; const a = turn && turn.card;
  if (!tbUndoable(a)) { tbPaintRail(); return; }
  _tb.blocks = a.snap; a.applied = false; a.snap = null; a.after = null;
  tbTouch(); tbPaintPaper(); tbPatchDirty(); tbPaintRail();
  toast(i18t('tb_undone'), 'ok');
}
function tbDiscard(k, idx) {
  const turn = tbThread(k)[idx]; if (!turn || !turn.card || turn.card.applied) return;
  turn.card.discarded = true; tbPaintRail();
}
/* ---- THE BLANKS PROPOSE THEMSELVES ----
   The same reader that turns an uploaded Word file into a template with
   fields, pointed at one section. HELD OUTSIDE _tb.fields until kept, so a
   proposal can never ride a save: tbSave writes _tb.fields and nothing else. */
const TB_BLANK_TYPE = { text: 'short_text', party: 'short_text', num: 'number', date: 'date', select: 'select' };
async function tbBlanksRun(k, text) {
  if (!String(text || '').trim() || !(typeof copilotAvailable === 'function' && copilotAvailable())) return;
  const me = _tb;   /* the answer lands in the template it was asked in (see tbDraft) */
  try {
    const d = await api('ai/blanks', 'POST', { text }, { quiet: true });
    if (_tb !== me) return;
    /* IT IS A READ LIKE THE OTHER TWO (a repair off the 18 Sep list). Every
       Apply fires this second call; it is metered on the server, so leaving it
       out of the count made the card's "read N" a number that did not match
       the bill. Counted where the other two count it: after the answer is
       back. */
    _tb.reads++;
    const have = _tb.fields.map(f => f.fieldKey);
    const rows = (d.fields || [])
      .filter(f => f && f.find && String(text).includes(f.find) && !have.includes(f.key))
      .map(f => ({ k, key: String(f.key || '').slice(0, 64), label: String(f.label || f.key || ''),
                   type: TB_BLANK_TYPE[f.type] || 'short_text', opts: Array.isArray(f.opts) ? f.opts : [],
                   required: !!f.required, maps: String(f.maps || ''), find: String(f.find) }));
    if (rows.length) { _tb.proposed = (_tb.proposed || []).concat(rows); tbPaint(); }
    /* A LIST CUT SHORT IS SAID (Deep Check round 23, fresh eyes): Jambo ran out of room, so some blanks may be
       missing — never the silence that means "nothing to propose" */
    if (d && d.truncated) { tbTurn(k, { who: 'ai', text: i18t('tb_blanks_cut'), tone: 'amber' }); tbPaintRail(); }
  } catch (e) {
    /* AN EMPTY ANSWER IS ORDINARY; A REFUSAL IS A FACT (the same repair). A
       blank nobody proposed is the ordinary case and is still silent — that is
       the branch above, which simply adds no rows. This one is the call not
       coming back at all: no key, the daily ceiling, a provider refusal. It
       was swallowed whole, so a builder that had quietly stopped proposing
       blanks looked identical to one with nothing to propose. tbSay gives each
       its own sentence and it lands on the section being looked at. */
    if (_tb !== me) return;
    tbTurn(k, { who: 'ai', text: tbSay(e), tone: 'amber' });
    tbPaintRail();
  }
}
/* ---- A WORD IN THE WORDING BECOMES SOMETHING ELSE — ONE ACT (24 Sep 2026) ----
   Keeping a suggested blank, making several blanks at once, putting a deal
   detail back, taking out a note to the drafter: four presses, ONE move —
   every occurrence of some words, in the given blocks, replaced — so they share
   this one writer, and what may write a block is still three things (f907
   (7)): Apply, typing, and this. In a copied document only the TEXT between
   tags is touched, never a tag (tplFormBlockReplace). Returns how many places
   changed, which is what every caller reports. */
/* `asText` says the replacement is WORDS rather than a marker, so a copied
   document gets them escaped as its text is ("Smith & Co" → "Smith &amp; Co"). */
const tbEscText = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function tbReplaceWords(indices, find, repl, asText) {
  let n = 0;
  for (const bi of indices || []) {
    const b = _tb.blocks[bi]; if (!b || !find) continue;
    const put = asText && tbRich(b) ? tbEscText(repl) : repl;
    /* a READING of the words may stand for the literal find (MK-527 fixes 3 and 5: a [gap] made a field, a party word
       swapped through the paper) — it returns { content, n }, and this is still the one statement that writes */
    const r = typeof find === 'function' ? find(b) : typeof tplFormBlockReplace === 'function' ? tplFormBlockReplace(b, find, put)
      : { content: String(b.content || '').split(String(find)).join(put), n: String(b.content || '').split(String(find)).length - 1 };
    if (!r.n) continue;
    _tb.blocks[bi].content = r.content;
    n += r.n;
  }
  return n;
}
/* ---- EVERY BLANK JAMBO WRITES HAS ITS FIELD (user testing, 2 Dec 2026: "Publishing failed with about 12 marker without
   a field errors"): a {{marker}} in wording Jambo wrote (Apply, a library clause, a whole-contract card) becomes a
   field at once — its name and kind read off the marker, or off the blank he proposed for it — so publishing never
   stops on a marker HaTi itself put there. "Fix all blanks" does the same for every marker left (one typed by hand);
   "Not a blank" turns a marker back into plain words. ---- */
const TB_MARK_RE = /\{\{\s*([a-z0-9_.]+)\s*\}\}/gi;
const TB_KEY_DATE = /(^|_)(date|day|start|end|expiry|expires|effective|commencement|signed|signing)(_|$)/i;
const TB_KEY_NUM = /(^|_)(amount|value|fee|fees|price|rate|days|weeks|months|years|qty|quantity|volume|count|percent|pct|cap|limit|sum|total)(_|$)/i;
const tbMarkerWords = key => { const w = String(key || '').replace(/[._]+/g, ' ').trim(); return w ? w.charAt(0).toUpperCase() + w.slice(1) : ''; };
/* A MARKER'S KEY IS THE KEY THE SERVER STORES (fresh-eyes check, 3 Dec 2026: {{customer.name}} and {{Customer}} were
   kept as written, the server stored customer_name and customer, so publishing still refused the marker, the next adopt
   pushed the field again and every save after — autosave too — failed "Duplicate field key"): the one cleaning, the
   server's own (TPL_KEY_RE, else tplSlugKey), word for word */
const TB_FIELD_KEY_RE = /^[a-z][a-z0-9_]{0,63}$/;
const tbFieldKeyOf = k => TB_FIELD_KEY_RE.test(String(k || '')) ? String(k)
  : (String(k || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^([0-9])/, 'f$1').slice(0, 64) || 'field');
function tbMarkerField(key) {
  const p = (_tb.proposed || []).find(q => q && q.key === key) || (_tb.proposed || []).find(q => q && tbFieldKeyOf(q.key) === key);
  const type = p ? p.type : TB_KEY_DATE.test(key) ? 'date' : TB_KEY_NUM.test(key) ? 'number' : 'short_text';
  /* a field made from a [bracketed] gap keeps the gap's own words as its label (MK-527 fix 3) */
  const said = _tb.gapLabels && _tb.gapLabels[key];
  return { fieldKey: key, label: (p && p.label) || (said ? said.charAt(0).toUpperCase() + said.slice(1) : '') || tbMarkerWords(key), section: '', fieldType: type,
    control: p && p.opts && p.opts.length ? 'guided' : 'free', options: (p && p.opts) || [], required: !!(p && p.required),
    defaultValue: '', helpText: '', detectionConfidence: 'manual', humanReviewed: true };
}
/* the markers the wording carries that no field answers, in paper order (every block, not only sections) */
function tbMarkersUnfielded() {
  if (!_tb) return [];
  const have = new Set((_tb.fields || []).map(f => f.fieldKey)), out = [];
  (_tb.blocks || []).forEach(b => { String((b && b.content) || '').replace(TB_MARK_RE, (m, k) => { if (!have.has(k) && !out.includes(k)) out.push(k); return m; }); });
  return out;
}
/* EVERY [BRACKETED] GAP BECOMES A FIELD (owner, 3 Dec 2026, MK-527 fix 3): the gap turns into its {{marker}} — the key
   from its words (bracketKeyOf, js/scratch.js, the reading the server's publish check shares), a word-less [●] a
   numbered blank — and tbMarkersAdopt then makes the field, labelled with the gap's words. Returns the new text and
   how many gaps it turned. */
function tbGapsToMarkers(text) {
  if (!_tb || typeof bracketGapsOf !== 'function') return { text: String(text || ''), n: 0 };
  const t = String(text == null ? '' : text), gaps = bracketGapsOf(t);
  if (!gaps.length) return { text: t, n: 0 };
  _tb.gapLabels = _tb.gapLabels || {};
  const taken = new Set((_tb.fields || []).map(f => f.fieldKey));
  (_tb.blocks || []).forEach(b => String((b && b.content) || '').replace(TB_MARK_RE, (m, k) => { taken.add(k); return m; }));
  let out = '', from = 0, n = 0;
  gaps.forEach(g => {
    let key;
    /* "[X] days", "[N] sites": a one-letter stand-in is its own number each time, never one shared field */
    if (g.bare || /^[a-z]$/i.test(g.words)){ let i = 1; while (taken.has('blank_' + i)) i++; key = 'blank_' + i; taken.add(key); }
    else { key = tbFieldKeyOf(typeof bracketKeyOf === 'function' ? bracketKeyOf(g.words) : g.words); _tb.gapLabels[key] = _tb.gapLabels[key] || g.words; }
    out += t.slice(from, g.at) + '{{' + key + '}}'; from = g.at + g.raw.length; n++;
  });
  return { text: out + t.slice(from), n };
}
/* every block of the paper at once (the publish check's fix, and a paper copied in with brackets) */
function tbGapsAllToFields() {
  if (!_tb) return 0;
  let n = 0;
  const idx = (_tb.blocks || []).map((b, i) => (b && ['heading', 'fixed_text', 'field_group'].includes(b.blockType) ? i : -1)).filter(i => i >= 0);
  n = tbReplaceWords(idx, b => { const r = tbGapsToMarkers(b.content); return { content: r.text, n: r.n }; });
  if (n){ tbMarkersAdopt(); tbTouch(); }
  return n;
}
/* the plain [bracketed] gaps still on the paper (the publish check counts them, and refuses while any is left) */
function tbPlainGaps() {
  if (!_tb || typeof bracketGapsOf !== 'function') return 0;
  return (_tb.blocks || []).reduce((n, b) => n + (b && ['heading', 'fixed_text', 'field_group'].includes(b.blockType) ? bracketGapsOf(b.content).length : 0), 0);
}
/* a field for each of them; the proposal it answers is put away. Returns how many were made. */
function tbMarkersAdopt() {
  if (!_tb) return 0;
  let moved = 0;
  /* the wording says the key that is stored: {{customer.name}} → {{customer_name}}, {{Customer}} → {{customer}} */
  (_tb.blocks || []).forEach(b => { if (!b) return; const was = String(b.content || '');
    const now = was.replace(TB_MARK_RE, (m, k) => { const key = tbFieldKeyOf(k); if (key === k) return m; moved++; return '{{' + key + '}}'; });
    if (now !== was) b.content = now; });
  /* a field kept under a key the server would rewrite takes that key; two that end as one are one (never a duplicate) */
  const seen = new Set();
  _tb.fields = (_tb.fields || []).filter(f => { if (!f) return false; const key = tbFieldKeyOf(f.fieldKey || f.label);
    if (key !== f.fieldKey){ f.fieldKey = key; moved++; }
    if (seen.has(key)){ moved++; return false; } seen.add(key); return true; });
  const keys = tbMarkersUnfielded();
  keys.forEach(k => { if (seen.has(k)) return; seen.add(k); _tb.fields.push(tbMarkerField(k)); _tb.proposed = (_tb.proposed || []).filter(q => q.key !== k && tbFieldKeyOf(q.key) !== k); });
  if (keys.length || moved) tbTouch();
  return keys.length;
}
function tbFixAllBlanks() {
  const n = tbMarkersAdopt();
  tbPaint();
  toast(n ? i18tn('tb_fix_all_done', n, { n }) : i18t('tb_fix_all_none'), 'ok');
  return n;
}
/* NOT A BLANK: the marker becomes the plain words it stood for, everywhere the wording carries it, and no field is made */
function tbMarkerToWords(key, words) {
  const w = String(words || tbMarkerWords(key)).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]));
  const re = new RegExp('\\{\\{\\s*' + String(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\}\\}', 'g');
  let n = 0;
  (_tb.blocks || []).forEach(b => { const was = String(b.content || ''); const now = was.replace(re, () => { n++; return w; }); if (now !== was) b.content = now; });
  if (n) tbTouch();
  return n;
}
function tbKeepBlank(i) {
  const p = (_tb.proposed || [])[i]; if (!p) return;
  const sec = tbSectionAt(p.k);
  /* The marker is placed where the wording actually is — by literal
     replacement, the same move the upload path makes — so a field can never
     exist with nothing pointing at it. */
  if (sec) tbReplaceWords(sec.body, p.find, '{{' + p.key + '}}');
  _tb.fields.push({ fieldKey: p.key, label: p.label, section: '', fieldType: p.type,
    control: p.opts.length ? 'guided' : 'free', options: p.opts, required: p.required,
    defaultValue: '', helpText: '', detectionConfidence: 'manual', humanReviewed: true });
  _tb.proposed.splice(i, 1);
  tbTouch(); tbPaint();
}
/* every proposal kept, from the last back, so each index still names its row */
function tbKeepAllBlanks() {
  const n = (_tb.proposed || []).length;
  for (let i = n - 1; i >= 0; i--) tbKeepBlank(i);
  if (n) toast(i18tn('tb_keep_all_done', n, { n }), 'ok');
  return n;
}
function tbDropBlank(i) {
  const p = (_tb.proposed || [])[i]; if (!p) return;
  /* a proposal for a marker already in the wording ("{{customer}}") leaves plain words behind, never the code */
  if (!_tb.fields.some(f => f.fieldKey === p.key)) tbMarkerToWords(p.key, p.label);
  _tb.proposed.splice(i, 1); tbPaint();
}


/* ---- WHAT THE SCREEN DRAWS. Counting is not drawing: every figure below is
   read by one of the functions above and this half computes nothing. ---- */
const TB_TAG = (t, tone) => {
  const c = { steel: ['var(--st-steel-bg)', 'var(--st-steel-fg)', 'var(--st-steel-line)'],
              amber: ['var(--st-amber-bg)', 'var(--st-amber-fg)', 'var(--st-amber-line)'],
              ruby: ['var(--st-ruby-bg)', 'var(--st-ruby-fg)', 'var(--st-ruby-line)'] }[tone]
          || ['var(--surface-2)', 'var(--color-neutral-600)', 'var(--color-divider)'];
  return `<span style="display:inline-flex;align-items:center;font-size:var(--t-micro);font-weight:var(--w-strong);padding:2px 7px;border-radius:var(--radius);white-space:nowrap;background:${c[0]};color:${c[1]};border:1px solid ${c[2]}">${t}</span>`;
};
/* The four refinement chips are presets on the same drafting call; the
   instruction is English because the prompt is. */
const TB_CHIP_ASK = {
  shorter: 'Shorten this section. Keep every obligation and every figure.',
  firmer: 'Make this section firmer in our favour, keeping its structure and every figure.',
  mutual: 'Make the obligations in this section mutual where they are one-sided.',
  plain: 'Rewrite this section in plain English, keeping every obligation and every figure.',
};

/* ---- THE PAPER'S OWN SHEET ----
   Emitted with the page and scoped to .tb-page. The paper borrows the document
   sheet's width and feel; the rail borrows the clause editor's clothes value
   for value (one stylesheet per builder — THE CLOTHES FOLLOW THE BUILDER). */
function tbStyleHtml() {
  return `<style id="tb-style">
  /* THE PAGE OWNS ITS HEIGHT (Young asked 14 Sep 2026: "a scrolling feature
     for the contract being created on the left just like in the editor page …
     the right hand side … should stay intact and not move"). The grid is
     exactly --view-h tall — the shell's own measured room, the way the
     register, the calendar and the contract room size themselves — so the PAGE
     never scrolls: the strip stays put, the paper scrolls inside its own column
     (.tb-scroll) and the rail fills the row and cannot move. The rail used to
     be position:sticky inside a slot exactly its own height — a sticky element
     with nowhere to go, which is why it travelled with the page. */
  .tb-page{display:grid;grid-template-columns:minmax(0,1fr) calc(380px - var(--page-pad-x));grid-template-rows:minmax(0,1fr);gap:16px;align-items:stretch;position:relative;height:var(--view-h);box-sizing:border-box;min-height:0}
  .tb-page.no-rail{grid-template-columns:minmax(0,1fr)}
  .tb-page.no-rail > #tb-railslot{display:none}
  /* THE DIVIDER (14 Sep 2026) — the clause editor's handle, value for value,
     in this page's own sheet (the negotiation sheet that declares .rl-resizer
     is not on every page this one is). It straddles the gap track. */
  .tb-resizer{position:absolute;top:0;bottom:0;width:14px;z-index:6;transform:translateX(-50%);
    cursor:col-resize;display:flex;align-items:center;justify-content:center;touch-action:none}
  .tb-resizer span{width:4px;height:72px;border-radius:var(--radius);background:var(--color-neutral-300);transition:background var(--dur-1)}
  .tb-resizer[data-rl-at-limit] span{background:var(--st-amber-dot)}
  .tb-resizer:hover span,.tb-resizer[data-drag] span{background:var(--color-accent)}
  .tb-page.no-rail > .tb-resizer{display:none}
  .tb-left{min-width:0;min-height:0;display:flex;flex-direction:column}
  .tb-left > .tb-strip{flex:none}
  /* THE PAPER'S OWN SCROLLER. No padding above the paper, so the first line of
     the wording sits exactly where the flowing page put it (refusal 3 — the
     contract's pixels); the shell's thin scrollbar (.scroll-thin on the
     element); a wheel at the end goes nowhere else. */
  .tb-scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 2px 28px}
  .tb-strip{display:flex;align-items:center;gap:10px;flex-wrap:nowrap;margin-bottom:14px;min-width:0}
  /* ════ THE HEAD: the name, the draft chip, the category and the stream (24 Sep 2026) ════
     ONE LINE, and it is the WORDS that give: the two acts and the back square
     never shrink and never wrap inside themselves (the spine's measured fault
     above tbRailHtml), while the name and each chip's value elide — the whole
     of each is on its hover. The chips are pills, which is not a corner. */
  .tb-strip .tb-back{flex:none;width:30px;padding:0}
  .tb-strip .tb-act{flex:none;white-space:nowrap}
  .tb-head{display:flex;align-items:center;gap:8px;min-width:0;flex:0 1 auto}
  .tb-dirty{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
  .tb-tname{display:inline-flex;align-items:center;gap:6px;min-width:0;flex:0 1 auto;background:none;border:0;border-bottom:1px dashed transparent;border-radius:0;padding:0 0 1px;cursor:pointer;
    font:inherit;font-size:14px;font-weight:var(--w-title);color:var(--color-text)}
  .tb-tname .v{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
  .tb-tname-i{width:12px;height:12px;flex:none;color:var(--color-neutral-500)}
  .tb-tname:hover{border-bottom-color:var(--accent-ink)}
  .tb-chipv{flex:none;white-space:nowrap;font-family:var(--font-mono);font-size:var(--t-meta);font-weight:var(--w-strong);color:var(--st-steel-fg);border:1px solid var(--st-steel-line);background:var(--st-steel-bg);border-radius:var(--radius);padding:1px 7px}
  .tb-fchip{display:inline-flex;align-items:center;gap:6px;height:var(--ctl-h);padding:0 var(--pad-ctl-x);min-width:0;flex:0 1 auto;white-space:nowrap;cursor:pointer;
    border:1px solid var(--btn-edge,var(--color-divider));border-radius:999px;background:var(--color-surface);font:inherit;font-size:var(--t-body);color:var(--color-text)}
  .tb-fchip .k{flex:none;color:var(--color-neutral-600)}
  /* round 21's Compare: below 1400 wide the boxes drop their labels, the values stay */
  @media (max-width:1399px){ .tb-fchip .k{display:none} }
  .tb-fchip .v{min-width:0;overflow:hidden;text-overflow:ellipsis}
  .tb-fchip .sw{width:8px;height:8px;border-radius:2px;flex:none}
  .tb-fchip-c{width:10px;height:10px;flex:none;color:var(--color-neutral-500)}
  .tb-fchip:hover{border-color:var(--accent-ink)}
  .tb-fchip.empty{border-style:dashed;border-color:var(--st-amber-dot);background:var(--st-amber-bg);color:var(--st-amber-fg)}
  .tb-fchip.empty .k,.tb-fchip.empty .tb-fchip-c{color:var(--st-amber-fg)}
  .tb-tname:focus-visible,.tb-fchip:focus-visible{outline:2px solid var(--color-accent);outline-offset:2px}
  /* WHO GIVES FIRST. Measured at 1440 with a long stream: shrinking in
     proportion cut "Other" to "Ot…" while forty characters of name stood
     whole. The name gives first (its whole is on the hover and on the Template
     details box), the stream next, the category last — a category is one or two
     words and a cut one names nothing. */
  .tb-head .tb-tname{flex-shrink:4;min-width:6em}
  .tb-head .tb-fchip[data-tb-meta="stream"]{flex-shrink:2}
  .tb-head .tb-fchip[data-tb-meta="category"]{flex-shrink:.3}
  /* THE STRIP'S LADDER, asked of the strip's own width (the divider moves it
     as much as the window does). Measured at 1366 with a restored draft, the
     name was 83px while "Category" and "Stream" stood whole beside it; so the
     two chip keys go first (the whole of each chip is on its hover), then the
     draft chip (Publish says the version twelve pixels away), then Save
     draft's word (its tick stays, the word is on its hover — the review
     buttons' own -tight rung). The name keeps
     six letters' width at every rung — it is the one thing on the strip the
     reader came here to name. Discard never gives: squeezed, its word wrapped
     and the strip grew to 35px (refusal 3). */
  .tb-strip{container-type:inline-size}
  .tb-strip #tb-drop{flex:none;white-space:nowrap}
  @container (max-width:900px){ .tb-fchip .k{display:none} }
  @container (max-width:640px){ .tb-head .tb-chipv{display:none} }
  @container (max-width:620px){ .tb-strip #tb-save .w{display:none} }
  /* THE QUESTION PUBLISH ASKS — drawn in the modal root, dressed here because
     this sheet is on the page for as long as the builder is. */
  .tb-pq{border:1px solid var(--color-divider);border-radius:var(--radius)}
  .tb-pq-o{display:flex;align-items:center;gap:10px;padding:9px 12px;border-bottom:1px solid var(--color-divider);font-size:var(--t-body);line-height:1.45}
  .tb-pq-o:last-child{border-bottom:0}
  .tb-pq-t{flex:1;min-width:0}
  .tb-pq-dot{width:8px;height:8px;border-radius:50%;flex:none}
  .tb-pq-dot.amb{background:var(--st-amber-dot)}
  .tb-pq-dot.gry{background:var(--color-neutral-400)}
  .tb-pq-o .ui-btn{flex:none;font-size:var(--t-meta);padding:0 var(--pad-ctl-x-sm);min-height:var(--ctl-h-sm)}
  /* ════ THE THREE STEPS, IN THE STRIP THAT ALREADY EXISTS (18 Sep 2026) ═════
     The builder never said what the job WAS: you arrived on a document with a
     Jambo beside it and had to work out for yourself that marking the blanks
     and publishing were still to come. The spine says it in three words and is
     a real door — each step presses something that already worked.

     IT COSTS THE PAPER NOTHING. It sits INSIDE the strip's existing row, and
     it is the first thing dropped when the row runs out of width, so it can
     never wrap and push the wording down — refusal 3, and the reason the
     breakpoint is here rather than a nudge on the paper. */
  /* the Branding row's card: a class, not an inline look, so the new look can lay it flat (one white sheet, 9 Nov 2026) */
  .tb-brand{background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-sm);border-radius:var(--radius)}
  .tb-paper{background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-sm);border-radius:0;
    max-width:var(--doc-sheet-max,780px);margin:0 auto;padding:34px 48px 36px 62px;font-size:14px;line-height:1.7;color:var(--color-text)}
  @media (max-width:700px){ .tb-paper{padding:22px 18px 24px 46px} }
  .tb-title{font-family:var(--font-heading);font-size:16px;font-weight:var(--w-strong);text-align:center;margin:0 0 20px;letter-spacing:.01em}
  .tb-brand{font-size:var(--t-micro);color:var(--color-quiet);border-bottom:1px solid var(--color-divider);padding-bottom:8px;margin-bottom:18px}
  .tb-row{position:relative}
  .tb-g{position:absolute;left:-48px;top:1px;display:flex;flex-direction:column;gap:3px;opacity:0;transition:opacity var(--dur-1)}
  /* the paper is clean, as round 21 draws it: a block's move and remove show
     under the hand or the caret only (check #1, 19 Oct 2026) */
  .tb-row:hover>.tb-g,.tb-row:focus-within>.tb-g{opacity:1}
  .tb-g button{width:var(--ctl-h-sm);height:var(--ctl-h-sm);display:grid;place-items:center;border:1px solid var(--color-divider);background:var(--color-surface);
    border-radius:var(--radius);font:inherit;font-size:var(--t-meta);color:var(--color-neutral-600);padding:0;cursor:pointer;line-height:1}
  .tb-g button svg{width:var(--btn-ic);height:var(--btn-ic)}
  .tb-g button:hover{border-color:var(--accent-solid);color:var(--color-text)}
  .tb-g button[data-tb-tag]{color:#5B21B6;border-color:#DDD6FE;background:#F5F3FF;font-size:var(--t-meta)}
  .tb-g button[disabled]{opacity:.35;cursor:default}
  /* A SECTION MOVES AS ONE PIECE (25 Oct 2026): the grip drags it, Up · Down at
     the heading's end move it one place; both show under the hand or the caret,
     as the gutter does, so the paper still arrives clean */
  .tb-g button.tb-grip{border:0;background:none;color:var(--color-neutral-500);cursor:grab;touch-action:none}
  .tb-g button.tb-grip:hover{color:var(--color-text)}
  .tb-g button.tb-grip:active{cursor:grabbing}
  .tb-row-h{display:flex;align-items:baseline;gap:8px}
  .tb-row-h>.tb-h{flex:1 1 auto;min-width:0}
  .tb-smv{flex:none;display:inline-flex;gap:4px;opacity:0;transition:opacity var(--dur-1);align-self:center}
  .tb-row-h:hover>.tb-smv,.tb-row-h:focus-within>.tb-smv{opacity:1}
  @media (hover:none){ .tb-sec.is-on .tb-row-h>.tb-smv{opacity:1} }
  .tb-smv button{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 9px;border:0;border-radius:999px;background:var(--color-neutral-100,#EDEDF0);
    color:var(--color-text);font:inherit;font-size:12px;font-weight:var(--w-label);white-space:nowrap;cursor:pointer}
  .tb-smv button svg{width:13px;height:13px}
  .tb-smv button.tb-smv-x{width:24px;padding:0;justify-content:center;background:none;color:var(--color-neutral-500)}
  .tb-smv button.tb-smv-x:hover{background:var(--color-neutral-100,#EDEDF0);color:var(--color-text)}
  .tb-row-h>.tb-g{flex-direction:row;left:-52px;gap:4px}
  .tb-smv button:hover{background:var(--color-neutral-200,#E3E3E8)}
  .tb-smv button[disabled]{opacity:.4;cursor:default}
  .tb-sec.is-lifting{opacity:.3}
  .tb-lifted{position:fixed;z-index:90;background:var(--color-surface);border-radius:var(--radius-lg);padding:10px 16px 12px;pointer-events:none;
    box-shadow:0 18px 40px -12px rgba(0,0,0,.28),0 0 0 1px rgba(0,0,0,.04);font-size:14px;line-height:1.7;max-height:40vh;overflow:hidden}
  .tb-lifted .tb-g,.tb-lifted .tb-smv{display:none}
  .tb-dropline{position:fixed;z-index:91;height:2px;background:var(--accent-ink);border-radius:2px;pointer-events:none}
  .tb-dropline::before{content:'';position:absolute;left:-5px;top:-4px;width:10px;height:10px;border-radius:50%;background:var(--accent-ink)}
  .tb-droplab{position:fixed;z-index:91;font-size:12px;font-weight:var(--w-strong);color:var(--accent-ink);background:var(--color-surface);
    padding:2px 8px;border-radius:999px;box-shadow:0 0 0 1px color-mix(in srgb,var(--accent-ink) 25%,transparent);white-space:nowrap;pointer-events:none}
  .tb-sec{position:relative;padding:6px 10px 6px 12px;margin:0 -10px 2px -12px;border-radius:0}
  /* the paper arrives clean (round 21; check #2, 19 Oct 2026): the section in
     hand wears its frame only while the reader is writing in it */
  .tb-sec.is-on:focus-within{outline:1px dashed color-mix(in srgb,var(--color-text) 34%,transparent);outline-offset:1px}
  .tb-dot{position:absolute;left:-14px;top:14px;width:7px;height:7px;border-radius:50%;background:var(--color-divider)}
  .tb-sec.is-written>.tb-row-h>.tb-dot{background:var(--accent-solid)}
  .tb-sec.is-dev>.tb-row-h>.tb-dot{background:var(--st-ruby-fg)}
  .tb-sec.is-esc>.tb-row-h>.tb-dot{background:var(--st-amber-fg)}
  .tb-h{display:flex;gap:6px;align-items:baseline;font-size:14px;font-weight:var(--w-strong);margin:0 0 2px;font-family:inherit;line-height:1.5}
  .tb-n{flex:none}
  .tb-ed{outline:none;min-height:1.4em;white-space:pre-wrap;overflow-wrap:anywhere;min-width:2ch}
  .tb-ed:empty::before{content:attr(data-ph);color:var(--color-neutral-500);font-style:italic;font-weight:var(--w-body)}
  .tb-p{margin:0 0 6px;padding:2px 0}
  .tb-ph{color:var(--color-neutral-500);font-style:italic;cursor:text}
  /* A COPIED DOCUMENT'S OWN MARKUP (24 Sep 2026). Its paragraphs, steps,
     contents rows and tables are dressed by the document's own sheet
     (.hati-doc, index.html) so the paper reads as it will print; these lines
     only settle it into this paper — the paper's face and size, and whitespace
     read as HTML reads it (a tab in "3.4<tab>Scope" is a gap, as on the
     contract). The title rule is the sheet's for ONE document; here every
     block is its own wrapper, so a heading kept in a body is not a title. */
  .tb-paper .tb-rich.hati-doc{font-size:14px;line-height:1.7;font-family:inherit;white-space:normal}
  .tb-paper .tb-rich.hati-doc > h1:first-child{text-align:inherit;font-size:1.15em}
  .tb-rh .tb-ed{white-space:normal}
  .tb-rh.lv-1,.tb-rh.lv-2{font-size:16px}
  .tb-rh.lv-3{font-size:15px}
  .tb-rh.lv-4{font-size:14px}
  /* A BLANK ON THE PAPER READS AS A BLANK (round 21 as drawn, the same look
     as Our paper's book): amber, a dashed line under it, its label for words;
     one not yet declared as a field keeps a dashed edge all round */
  .tb-bl{display:inline;padding:0 3px;background:var(--st-amber-bg);border:0;border-bottom:1px dashed var(--st-amber-dot);color:var(--st-amber-fg);
    border-radius:2px;font-size:inherit;font-weight:var(--w-body);line-height:inherit;white-space:nowrap;vertical-align:baseline;cursor:pointer;font-style:normal}
  .tb-bl.is-new{border:1px dashed var(--st-amber-dot)}
  .tb-rows .tb-bl,.tb-list .tb-bl{font-size:12px}
  .tb-sigs{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:26px;margin-top:22px;padding-top:14px;border-top:1px solid var(--color-divider)}
  .tb-sig .tb-sigwho{font-weight:var(--w-strong);font-size:13px}
  .tb-sig .tb-sigline{display:block;border-bottom:1px solid var(--color-neutral-500);height:26px;margin:14px 0 4px}
  .tb-sig small{color:var(--color-quiet);font-size:11px}
  .tb-add{display:flex;gap:8px;align-items:center;justify-content:flex-end;margin-top:26px;padding-top:12px;border-top:1px dashed var(--color-divider)}
  /* the paper ends with its wording (round 21): Add block shows under the hand
     or the caret on a computer; a touch screen, with no hover, always sees it */
  @media (hover:hover){ .tb-paper:not(:hover):not(:focus-within) .tb-add{opacity:0} .tb-add{transition:opacity var(--dur-1)} }
  #tb-railslot{min-width:0;min-height:0;display:flex;flex-direction:column}
  /* THE RAIL IS THE ROW'S HEIGHT, never the window's: it fills its slot and
     its lane scrolls inside it (.tb-lane), exactly as the clause editor's. */
  .tb-rail{flex:1;min-height:0;display:flex;flex-direction:column;min-width:0;
    background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-sm);border-radius:var(--radius);
    font-size:var(--t-meta);color:var(--color-text)}
  .tb-ah{flex:none;display:flex;align-items:center;gap:18px;padding:0 14px;border-bottom:1px solid var(--color-divider)}
  .tb-ah .sp{display:inline-flex;align-items:center;gap:7px;font-size:var(--t-meta);font-weight:var(--w-title);color:var(--accent-ink);padding:var(--s-3) 0;white-space:nowrap}
  .tb-tabs{display:flex;gap:16px;margin-left:auto;min-width:0}
  .tb-tabs button{background:none;border:0;padding:var(--s-3) 1px;font:inherit;font-size:var(--t-meta);color:var(--color-text);border-bottom:2px solid transparent;cursor:pointer;white-space:nowrap}
  .tb-tabs button.is-on{font-weight:var(--w-title);color:var(--accent-ink);border-bottom-color:var(--accent-solid)}
  .tb-tabs .n{font-size:var(--t-micro);font-weight:var(--w-title);margin-left:5px;padding:1px 5px;background:var(--st-steel-bg);color:var(--st-steel-fg)}
  .tb-tabs .n.r{background:var(--st-ruby-bg);color:var(--st-ruby-fg)}
  .tb-disc{flex:none;display:flex;align-items:center;gap:var(--s-2);padding:var(--s-2) 14px;border-bottom:1px solid var(--color-divider);font-size:var(--t-label);color:var(--color-neutral-600)}
  .tb-disc b{color:var(--accent-ink);font-weight:var(--w-title);flex:none}
  .tb-lane{flex:1;min-height:0;overflow:auto;padding:14px}
  .tb-you{display:flex;justify-content:flex-end;margin:0 0 var(--s-3)}
  .tb-you span{max-width:88%;background:var(--color-neutral-100);padding:8px 11px;font-size:var(--t-meta);line-height:1.5;white-space:pre-wrap}
  .tb-ai{margin:0 0 var(--s-4);padding-left:11px;border-left:2px solid var(--st-steel-line)}
  .tb-ai.amber{border-left-color:var(--st-amber-line)} .tb-ai.ruby{border-left-color:var(--st-ruby-line)}
  .tb-ai .t{font-size:var(--t-meta);line-height:1.55;color:var(--color-text);margin:0}
  .tb-card{background:var(--color-neutral-100);color:var(--color-text);border:1px solid var(--color-divider);padding:10px 11px;margin-top:8px}
  .tb-card .n{display:flex;align-items:center;gap:var(--s-2);font-size:var(--t-body);font-weight:var(--w-title)}
  .tb-card .n .g{flex:1;min-width:4px}
  .tb-card .chip{flex:none;font-size:var(--t-figure);font-weight:var(--w-title);padding:2px 6px}
  .tb-card .chip.lib{background:var(--st-steel-bg);color:var(--st-steel-fg)} .tb-card .chip.ai{background:#EDE9FE;color:#5B21B6} .tb-card .chip.dev{background:var(--st-ruby-bg);color:var(--st-ruby-fg)}
  .tb-card .r{display:block;margin-top:6px;font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.45}
  .tb-card .pv{display:block;margin-top:var(--s-2);padding:var(--s-2) 10px;background:var(--color-surface);border:1px solid var(--color-divider);font-size:var(--t-meta);line-height:1.65;max-height:220px;overflow:auto;white-space:pre-wrap}
  .tb-card .pv ins{color:var(--st-green-fg);text-decoration:none;font-weight:var(--w-strong)} .tb-card .pv del{color:var(--st-ruby-fg);text-decoration:line-through}
  .tb-card .av{display:flex;gap:var(--s-2);margin-top:9px;flex-wrap:wrap;align-items:center}
  .tb-card .av button{height:var(--ctl-h-sm);padding:0 var(--pad-ctl-x-sm);font:inherit;font-size:var(--t-meta);font-weight:var(--w-label);background:var(--color-surface);color:var(--accent-ink);border:1px solid var(--color-divider);cursor:pointer}
  .tb-card .av button.p{background:var(--accent-fill);border-color:var(--accent-fill);color:#fff}
  .tb-card .av button:hover{border-color:var(--accent-solid)} .tb-card .av button[disabled]{opacity:.45;cursor:default}
  .tb-card .av .cost{margin-left:auto;font-size:var(--t-micro);color:var(--color-quiet)}
  .tb-card.rcpt{background:var(--color-surface)} .tb-card.rcpt .n{font-size:var(--t-meta);color:var(--st-green-fg)}
  .tb-list{margin:6px 0 0;padding:0;list-style:none} .tb-list li{padding:6px 0;border-top:1px solid var(--color-divider);font-size:var(--t-meta)} .tb-list li:first-child{border-top:0}
  .tb-list label{display:flex;gap:8px;align-items:flex-start;cursor:pointer} .tb-list label>span{min-width:0;flex:1}
  .tb-list .fr{font-size:var(--t-micro);color:var(--st-steel-fg);background:var(--st-steel-bg);padding:0 5px;margin-left:6px;white-space:nowrap}
  .tb-list .it{display:block;font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.45}
  /* Where a proposed section's words will come from (24 Sep 2026): the three
     sources in the three tones the builder already uses for them — the
     library steel, the playbook green, Jambo's own violet. */
  .tb-list .src{font-size:var(--t-micro);font-weight:var(--w-strong);padding:0 5px;margin-left:6px;white-space:nowrap}
  .tb-list .src.lib{background:var(--st-steel-bg);color:var(--st-steel-fg)}
  .tb-list .src.std{background:var(--st-green-bg);color:var(--st-green-fg)}
  .tb-list .src.ai{background:#EDE9FE;color:#5B21B6}
  .tb-list .opt{font-weight:var(--w-body);color:var(--color-neutral-500)}
  .tb-cands .w,.tb-first .w{font-family:var(--font-doc,inherit);color:var(--color-text);overflow-wrap:anywhere}
  .tb-more{border:0;background:none;padding:6px 0 0;font:inherit;font-size:var(--t-label);color:var(--accent-ink);cursor:pointer}
  .tb-first .n{font-size:var(--t-meta)}
  .tb-rows{margin:0;padding:0;list-style:none} .tb-rows li{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--color-divider);font-size:var(--t-meta);flex-wrap:wrap}
  .tb-rows li:first-child{border-top:0} .tb-rows .g{flex:1;min-width:0} .tb-rows .st{font-size:var(--t-label);white-space:nowrap;color:var(--color-neutral-600)}
  .tb-rows .st.ok{color:var(--st-green-fg)} .tb-rows .st.dev{color:var(--st-ruby-fg)} .tb-rows .st.open{color:var(--st-amber-fg)}
  .tb-rows button{display:inline-flex;align-items:center;gap:4px;font:inherit;font-size:var(--t-meta);font-weight:var(--w-label);color:var(--accent-ink);border:1px solid var(--color-divider);background:var(--color-surface);min-height:var(--ctl-h-sm);padding:0 var(--pad-ctl-x-sm);white-space:nowrap;cursor:pointer}
  .tb-rows button.x{color:var(--st-ruby-fg);border-color:var(--st-ruby-line)}
  .tb-rows i.d{width:7px;height:7px;border-radius:50%;background:var(--color-divider);flex:none;display:block} .tb-rows i.d.ok{background:var(--accent-solid)} .tb-rows i.d.dev{background:var(--st-ruby-fg)}
  .tb-rows .sub{display:block;width:100%;font-size:var(--t-label);color:var(--color-neutral-600);font-family:var(--font-mono);line-height:1.4}
  .tb-scope{flex:none;margin:0 13px 9px;padding:8px 10px;background:var(--color-neutral-100);border:1px solid var(--color-divider)}
  .tb-scope .eb{display:flex;align-items:center;gap:6px;font-size:var(--t-figure);font-weight:var(--w-title);color:var(--accent-ink)}
  .tb-scope .eb b{font-weight:var(--w-title);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .tb-scope .eb .g{flex:1;min-width:4px}
  .tb-scope .x{flex:none;width:var(--ctl-h-sm);height:var(--ctl-h-sm);display:inline-grid;place-items:center;padding:0;font:inherit;font-size:var(--t-label);background:none;border:0;color:var(--color-neutral-600);cursor:pointer;letter-spacing:0}
  .tb-scope .x:hover{color:var(--color-text)}
  .tb-scope q{display:block;margin-top:5px;padding-left:8px;quotes:none;border-left:2px solid var(--accent-solid);font-size:var(--t-label);line-height:1.55;color:var(--color-text)}
  .tb-scope q.e{color:var(--color-neutral-500);font-style:italic}
  .tb-scope .ctx{display:inline-flex;align-items:center;gap:5px;margin:7px 6px 0 0;font-size:var(--t-micro);color:var(--color-quiet);background:var(--color-surface);border:1px solid var(--color-divider);padding:1px 7px}
  .tb-scope .ctx button{border:0;background:none;font:inherit;cursor:pointer;color:inherit;padding:0}
  .tb-chips{flex:none;display:flex;gap:7px;flex-wrap:nowrap;overflow-x:auto;padding:0 14px 9px;scrollbar-width:thin;
    -webkit-mask-image:linear-gradient(to right,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 34px),transparent)}
  .tb-chips:empty{padding:0}
  .tb-chips button{flex:none;height:var(--ctl-h-sm);padding:0 var(--pad-ctl-x-sm);font:inherit;font-size:var(--t-meta);font-weight:var(--w-label);white-space:nowrap;background:var(--color-surface);color:var(--color-neutral-600);border:1px solid var(--color-divider);cursor:pointer}
  .tb-chips button:hover{color:var(--color-text);border-color:var(--accent-solid)} .tb-chips button.next{border-color:var(--accent-solid);color:var(--accent-ink)}
  .tb-ask{flex:none;display:flex;gap:var(--s-2);padding:10px 14px;border-top:1px solid var(--color-divider);align-items:flex-end;position:relative}
  .tb-ask textarea{flex:1;min-width:0;height:74px;min-height:74px;max-height:200px;padding:9px 11px;font:inherit;font-size:var(--t-meta);line-height:1.5;resize:none;
    white-space:pre-wrap;overflow-wrap:break-word;background:var(--color-surface);border:1px solid var(--color-divider);color:var(--color-text);outline:none}
  .tb-ask textarea:focus{box-shadow:var(--focus)} .tb-ask textarea[disabled]{background:var(--color-neutral-100)}
  .tb-ask button{flex:none;display:inline-grid;place-items:center;width:var(--ctl-h);height:var(--ctl-h);padding:0;background:var(--accent-fill);border:1px solid var(--color-accent-700);color:#fff;cursor:pointer}
  .tb-ask button svg{width:var(--btn-ic);height:var(--btn-ic)}
  .tb-ask button:hover{background:var(--accent-solid-hover);border-color:var(--accent-solid-hover)} .tb-ask button[disabled]{opacity:.45;cursor:default}
  .tb-pick{position:absolute;left:14px;bottom:92px;width:min(280px,calc(100% - 28px));background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-lg);padding:4px 0;z-index:5;max-height:220px;overflow:auto}
  .tb-pick button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:5px 10px;border:0;background:none;font:inherit;font-size:var(--t-label);cursor:pointer;color:var(--color-text)}
  .tb-pick button:hover{background:var(--color-neutral-100)} .tb-pick small{margin-left:auto;color:var(--color-neutral-500)}
  .tb-pick i.d{width:7px;height:7px;border-radius:50%;background:var(--color-divider);flex:none;display:block} .tb-pick i.d.ok{background:var(--accent-solid)}
  .tb-railfoot{flex:none;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 14px;border-top:1px solid var(--color-divider);font-size:var(--t-label);color:var(--color-neutral-600)}
  .tb-railfoot b{color:var(--color-text);font-variant-numeric:tabular-nums} .tb-railfoot .sp{flex:1}
  .tb-walk{background:none;border:0;font:inherit;font-size:var(--t-micro);color:var(--color-quiet);cursor:pointer;padding:0} .tb-walk.is-on{color:var(--accent-ink)}
  .tb-quiet{font-size:var(--t-label);color:var(--color-neutral-600);margin:0 0 10px;line-height:1.5}
  /* ════ ROUND 21, "PAPER FIRST" — THE BUILDER AS DRAWN (owner's "build all
     the gaps", 18 Oct 2026) ════
     The head is a white card on ONE line (its words give, never its acts —
     the strip's own ladder above). Jambo's panel stands at the window's right
     edge from under the bar to the foot, as beside every list (A1's panel,
     .ins-panel.is-jambo), folding to a 46px strip; the divider still moves
     it. On the paper, the marks under a section and Jambo's proposals in
     place — neither is wording (data-not-wording, never editable). */
  /* the card is drawn by two rings round the row, never by padding: the row
     stays its 30px and the paper's first line does not move (refusal 3) */
  .tb-strip{background:var(--color-surface);border-radius:var(--radius-lg);box-shadow:0 0 0 5px var(--color-surface),0 0 0 6px var(--color-divider)}
  #tb-railslot{margin:calc(-1 * var(--page-pad-t)) calc(-1 * var(--page-pad-x)) calc(-1 * var(--page-pad-b)) 0}
  .tb-rail.tb-jl{border:0;border-left:1px solid var(--color-neutral-300);border-radius:0;box-shadow:none;background:var(--color-surface);overflow:hidden}
  /* THE TWO HALVES FLOAT, LEVEL (25 Oct 2026): wider than 1100 the panel is the white card every list's is
     (.ins-panel.is-jambo) — 8px in from the window's edge, its top on the head card's line, its foot 8px
     over the window's; it started flush under the bar while the head card started 8px lower */
  @media (min-width:1101px){
    /* the head card is drawn by a 6px ring outside its row (the paper's first line may not move): the panel's top meets the ring */
    #tb-railslot{margin:-6px calc(8px - var(--page-pad-x)) calc(8px - var(--page-pad-b)) 0}
    .tb-page:not(.no-rail) > .tb-left{margin-bottom:calc(8px - var(--page-pad-b))}
    /* the panel keeps its 380: its column takes the 8px it now stands in from the edge */
    .tb-page:not(.no-rail):not(.is-railfold){grid-template-columns:minmax(0,1fr) calc(388px - var(--page-pad-x))}
    .tb-rail.tb-jl{border-left:0;border-radius:var(--radius-lg);box-shadow:var(--shadow-sm)}
  }
  .tb-page.is-railfold{grid-template-columns:minmax(0,1fr) calc(46px - var(--page-pad-x))}
  .tb-page.is-railfold > .tb-resizer{display:none}
  .tb-rail.is-folded > :not(.tb-door){display:none}
  .tb-rail:not(.is-folded) > .tb-door{display:none}
  .tb-door{height:100%;width:100%;display:flex;flex-direction:column;align-items:center;gap:10px;padding-top:14px;background:var(--color-accent-50);border:0;color:var(--accent-ink);cursor:pointer;font:inherit}
  .tb-door:hover{background:var(--color-accent-100)}
  .tb-door:focus-visible{outline:2px solid var(--accent-ink);outline-offset:-3px}
  .tb-door-face{width:28px;height:28px;border-radius:50%}
  .tb-door-w{writing-mode:vertical-rl;font-size:var(--t-meta);font-weight:var(--w-strong);letter-spacing:.02em;white-space:nowrap}
  .tb-rail .jl-head{flex:none}
  .tb-rail .tb-ah{padding:0 14px;gap:0}
  .tb-rail .tb-tabs{margin-left:0;gap:18px}
  .tb-rail .tb-tabs .n,.tb-rail .tb-tabs .n.r{background:none;padding:0;margin-left:5px;font-weight:var(--w-body);font-style:italic;color:var(--color-neutral-600)}
  .tb-rail .tb-tabs button.is-on .n{color:inherit}
  /* ---- THE BUILDER WORKS LIKE THE CLAUSE EDITOR, AND WEARS THE ROUND LOOK (owner, 25 Oct 2026) ----
     one head row with the tabs at its end; a section picker as a grey pill; a grey card of what the
     section stands on; Jambo's wording under a left rule with the new words marked green; every chip
     and button a pill; your words round like his answers; the foot ‹ k of n › · Next section */
  .tb-rail .jl-head .tb-tabs{margin-left:0;gap:14px;flex:none}
  .tb-rail .jl-head .tb-tabs button{padding:0 1px;height:56px;border-bottom-width:2px}
  .tb-secpick{flex:none;padding:10px 14px 2px}
  .tb-secpick select{width:100%;height:var(--ctl-h,32px);border:0;border-radius:999px;background:var(--surface-2,#EDEDF0);color:var(--color-text);padding:0 34px 0 14px;font:inherit;font-size:var(--t-meta);font-weight:var(--w-label);text-overflow:ellipsis}
  .tb-ctx{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;margin:0 0 12px;padding:10px 14px;background:var(--surface-2,#EDEDF0);border-radius:var(--radius-lg);font-size:var(--t-label);line-height:1.45}
  .tb-ctx dt{font-weight:var(--w-strong);color:var(--color-neutral-600);white-space:nowrap}
  .tb-ctx dd{margin:0;min-width:0;color:var(--color-text)} .tb-ctx dd.e{color:var(--color-neutral-500)}
  .tb-you span{border-radius:var(--radius-lg);padding:8px 14px}
  .tb-card{border:0;border-radius:var(--radius-lg);background:var(--surface-2,#EDEDF0)}
  .tb-card.rcpt{border-radius:var(--radius-lg)}
  .tb-card .chip{border-radius:999px;padding:2px 8px}
  .tb-card.tb-sug{background:none;border-radius:0;border-left:2px solid var(--color-text);padding:2px 0 2px 12px}
  .tb-card.tb-sug .chip.ai{background:#FBEBD5;color:#9A6700}
  .tb-card.tb-sug .pv{background:none;border:0;padding:0;max-height:none;font-size:var(--t-meta)}
  .tb-card.tb-sug .pv ins{background:#DDF1E8;color:#0B5F52;font-weight:var(--w-body);text-decoration:underline;text-decoration-color:#087363}
  .tb-card .av button{border:0;border-radius:999px;background:var(--color-surface);color:var(--color-text);padding:0 12px}
  .tb-card.tb-sug .av button{background:var(--surface-2,#EDEDF0)}
  .tb-card .av button.p,.tb-card.tb-sug .av button.p{background:var(--accent-fill);color:#fff}
  .tb-card .av .ok{font-size:var(--t-meta);font-weight:var(--w-strong);color:var(--st-green-fg)}
  .tb-chips button{border:0;border-radius:999px;background:var(--surface-2,#EDEDF0);color:var(--color-text);padding:0 12px}
  .tb-chips button.next{background:var(--accent-fill);color:#fff}
  .tb-scope.is-ctx{margin:0 14px 6px;padding:0;background:none;border:0}
  .tb-tagline{display:flex;align-items:center;min-width:0}
  .tb-tag{display:inline-flex;align-items:center;gap:2px;max-width:100%;height:22px;padding:0 2px 0 10px;border-radius:999px;background:var(--color-text);color:#fff;font-size:var(--t-label);font-weight:var(--w-strong);white-space:nowrap}
  .tb-tag .w{overflow:hidden;text-overflow:ellipsis;min-width:0}
  .tb-tag button{flex:none;display:inline-grid;place-items:center;width:18px;height:18px;border:0;border-radius:999px;background:none;color:inherit;font:inherit;cursor:pointer;padding:0}
  .tb-tag button:hover{background:rgba(255,255,255,.22)}
  /* CLAUSE N ⇄ CONTRACT (owner, 24 Nov 2026): the tag is the switch — one line, never broken; Contract in green */
  button.tb-tag{flex:none;border:0;cursor:pointer;gap:6px;padding:0 10px;font:inherit;font-size:var(--t-label);font-weight:var(--w-strong)}
  button.tb-tag .sw{flex:none;opacity:.75}
  button.tb-tag.is-all{background:var(--st-green-fg)}
  button.tb-tag.is-off{background:var(--surface-2);color:var(--color-text)}
  .tb-sec:has(.tb-wprop) .tb-row:not(.tb-row-h) .tb-ed:empty{display:none}
  .tb-wprop{margin:0;padding:4px 6px;border-radius:var(--radius);background:var(--st-green-bg);color:var(--color-doc-text,var(--color-text));text-decoration:underline;text-decoration-color:var(--st-green-dot);text-underline-offset:3px;white-space:pre-wrap}
  .tb-w{display:flex;flex-direction:column;gap:12px;padding:14px 16px}
  .tb-w-head{display:flex;align-items:center;gap:8px}
  .tb-w-head b{font-weight:var(--w-title)}
  .tb-w-head > span{margin-left:auto}
  .tb-w-bdg{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 8px;border-radius:999px;font-size:var(--t-label);font-weight:var(--w-label);white-space:nowrap}
  .tb-w-bdg i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.7}
  .tb-w-bdg.is-amber{background:var(--st-amber-bg);color:var(--st-amber-fg)}
  .tb-w-bdg.is-green{background:var(--st-green-bg);color:var(--st-green-fg)}
  .tb-w-bdg.is-violet{background:var(--st-violet-bg,var(--st-steel-bg));color:var(--st-violet-fg,var(--st-steel-fg))}
  .tb-w-bdg.is-gray{background:var(--st-gray-bg);color:var(--st-gray-fg)}
  .tb-w-bdg.is-red{background:var(--st-ruby-bg);color:var(--st-ruby-fg)}
  .tb-w-spin{width:9px;height:9px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:tbwspin .9s linear infinite}
  @keyframes tbwspin{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:reduce){ .tb-w-spin{animation:none} }
  .tb-w-prog .b{height:6px;border-radius:3px;background:var(--color-neutral-200);overflow:hidden}
  .tb-w-prog .b i{display:block;height:100%}
  .tb-w-prog .is-green{background:var(--st-green-dot)} .tb-w-prog .is-violet{background:var(--st-violet-dot,var(--st-steel-dot))}
  .tb-w-leg{font-size:var(--t-label);color:var(--color-quiet);margin-top:-6px}
  .tb-w-say{margin:0;font-size:var(--t-meta);line-height:1.55}
  .tb-w-say.is-amber{color:var(--st-amber-fg)}
  .tb-w-lbl{margin:0;font-size:var(--t-label);color:var(--color-quiet)}
  .tb-w-chips{display:flex;flex-wrap:wrap;gap:6px}
  .tb-w-chip{height:28px;padding:0 10px;border:1px solid var(--color-divider);border-radius:999px;background:var(--color-surface);font:inherit;font-size:var(--t-label);color:var(--color-text);cursor:pointer}
  .tb-w-chip:hover{background:var(--row-hover)}
  .tb-w-you{align-self:flex-end;max-width:90%;padding:6px 12px;border-radius:var(--radius);background:var(--surface-2);font-size:var(--t-meta)}
  .tb-w-ans{display:flex;align-items:baseline;gap:6px;font-size:var(--t-label);color:var(--color-quiet)}
  .tb-w-ans .ok{color:var(--st-green-fg)} .tb-w-ans b{font-weight:var(--w-label);color:var(--color-text)}
  .tb-wq{display:flex;flex-direction:column;gap:8px;border-left:2px solid var(--st-green-line,var(--color-divider));padding:2px 0 2px 12px}
  .tb-wq-h{display:flex;align-items:center;gap:8px;font-size:var(--t-label);color:var(--color-quiet)}
  .tb-wq-h .dots{display:inline-flex;gap:4px}
  .tb-wq-h .dots i{width:7px;height:7px;border-radius:50%;background:var(--color-neutral-200)}
  .tb-wq-h .dots i.d{background:var(--st-green-dot)} .tb-wq-h .dots i.n{background:var(--color-text)}
  .tb-wq-q{margin:0;font-weight:var(--w-title)}
  .tb-wq-o{display:flex;align-items:center;gap:10px;min-height:36px;padding:6px 10px;border:1px solid var(--color-divider);border-radius:var(--radius);background:var(--color-surface);font:inherit;font-size:var(--t-meta);color:var(--color-text);text-align:left;cursor:pointer}
  .tb-wq-o:hover{background:var(--row-hover)}
  .tb-wq-o.is-on{border-color:var(--st-green-line,var(--st-green-dot));background:var(--row-chosen)}
  .tb-wq-o .k{flex:none;display:grid;place-items:center;width:20px;height:20px;border-radius:6px;background:var(--surface-2);font-size:var(--t-label);color:var(--color-quiet)}
  .tb-wq-o .t{flex:1;min-width:0}
  .tb-wq-o .s{flex:none;font-size:var(--t-label);color:var(--color-quiet)}
  .tb-wq-o.is-other{cursor:text}
  .tb-wq-o.is-other input{flex:1;min-width:0;border:0;background:none;font:inherit;color:var(--color-text);outline:none;padding:0}
  .tb-wq-f,.tb-w-f{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .tb-wq-f .sp,.tb-w-f .sp{flex:1}
  .tb-w-link{border:0;background:none;padding:0;font:inherit;font-size:var(--t-label);font-weight:var(--w-label);color:var(--accent-ink);cursor:pointer;white-space:nowrap}
  .tb-w-link.is-q{color:var(--color-quiet)}
  .tb-w-q{margin:0;font-size:var(--t-label);color:var(--color-quiet)}
  .tb-w-tbl{width:100%;border-collapse:collapse;font-size:var(--t-meta)}
  .tb-w-tbl td{padding:8px 6px;border-bottom:1px solid var(--color-divider);vertical-align:top}
  .tb-w-tbl tr{cursor:pointer} .tb-w-tbl tr:hover td{background:var(--row-hover)} .tb-w-tbl tr.is-sel td{background:var(--row-chosen)}
  .tb-w-tbl .n{width:24px;color:var(--color-quiet);font-variant-numeric:tabular-nums}
  .tb-w-tbl .h{display:block} .tb-w-tbl .w{display:block;margin-top:2px;font-size:var(--t-label);color:var(--st-amber-fg)}
  .tb-w-tbl .r{text-align:right;white-space:nowrap}
  .tb-w-acts{display:inline-flex;gap:10px}
  .tb-railfoot{flex-wrap:nowrap}
  .tb-pg{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;color:var(--color-neutral-600);font-variant-numeric:tabular-nums}
  .tb-pg button{display:inline-grid;place-items:center;width:26px;height:26px;border:0;border-radius:999px;background:var(--surface-2,#EDEDF0);color:var(--color-text);font:inherit;cursor:pointer;padding:0}
  .tb-pg-dev{white-space:nowrap}
  .tb-railfoot .tb-nextbtn{white-space:nowrap}
  .tb-rail .tb-secpick select{-webkit-appearance:none;appearance:none;border:0;border-radius:999px;background-color:var(--surface-2,#EDEDF0);background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 16 16' fill='none' stroke='%231D1D1F' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;cursor:pointer}
  .tb-ai:has(> .tb-card.tb-sug){border-left:0;padding-left:0}
  .tb-railfoot .tb-walk{white-space:nowrap}
  .tb-railfoot{gap:6px}
  .tb-foot{flex:none;padding:10px 12px 8px;border-top:1px solid var(--color-divider);background:var(--color-surface)}
  .tb-foot .tb-ask{border-top:0;align-items:center;gap:8px;min-height:40px;border:1px solid var(--color-neutral-300);border-radius:10px;padding:0 4px 0 12px;background:var(--color-surface)}
  .tb-foot .tb-ask:focus-within{border-color:var(--accent-ink);box-shadow:0 0 0 3px var(--color-accent-100)}
  .tb-foot .tb-ask textarea{height:auto;min-height:24px;max-height:120px;padding:9px 0;border:0;background:transparent;font-size:var(--t-body);line-height:1.4;box-shadow:none}
  .tb-foot .tb-ask textarea:focus{box-shadow:none}
  .tb-foot .tb-ask textarea[disabled]{background:transparent}
  .tb-foot .tb-ask button{width:auto;height:var(--ctl-h-sm);padding:0 var(--pad-ctl-x-sm);border-radius:var(--radius);font:inherit;font-size:var(--t-meta);font-weight:var(--w-strong)}
  .tb-foot .tb-pick{bottom:46px;left:0}
  /* the two-row card (20 Oct 2026): its pick list rides above it */
  .tb-foot .jb-card{position:relative}
  .tb-foot .jb-card .tb-pick{bottom:calc(100% + 6px)}
  .tb-ol{border:1px solid var(--color-divider);border-radius:var(--radius-lg);overflow:hidden}
  .tb-ol-r{display:flex;align-items:center;gap:10px;width:100%;min-height:34px;padding:6px 12px;border:0;border-top:1px solid var(--color-divider);background:none;font:inherit;font-size:var(--t-body);color:var(--color-text);text-align:left;cursor:pointer}
  .tb-ol-r:first-child{border-top:0}
  .tb-ol-r:hover{background:var(--surface-2)}
  .tb-ol-r:focus-visible{outline:2px solid var(--accent-ink);outline-offset:-2px}
  .tb-ol-r.is-sel{background:color-mix(in srgb,var(--color-accent) 8%,transparent);box-shadow:inset 3px 0 0 var(--accent-solid)}
  .tb-ol-r.is-prop{color:var(--color-neutral-600)}
  .tb-ol-n{flex:none;width:18px;text-align:right;color:var(--color-neutral-600);font-variant-numeric:tabular-nums}
  .tb-ol-h{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tb-ol-pill{flex:none;font-size:var(--t-micro);padding:1px 8px;border-radius:999px;border:1px solid var(--color-divider);color:var(--color-quiet);white-space:nowrap}
  .tb-ol-pill.is-amber{background:var(--st-amber-bg);color:var(--st-amber-fg);border-color:transparent}
  .tb-ol-ok{flex:none;color:var(--st-green-fg);display:block}
  .tb-ol-sh{margin:16px 0 4px;font-size:var(--t-meta);font-weight:var(--w-strong);color:var(--color-text)}
  .tb-ol-cnt{font-weight:var(--w-body);color:var(--color-neutral-600);font-variant-numeric:tabular-nums}
  .tb-ol-p{margin:0;font-size:var(--t-meta);line-height:1.5;color:var(--color-neutral-700)}
  .tb-props{display:flex;flex-direction:column;gap:12px;margin:14px 0 18px}
  .tb-prop{border:1.5px dashed color-mix(in srgb,var(--accent-solid) 55%,transparent);border-radius:var(--radius-lg);background:color-mix(in srgb,var(--color-accent) 4%,var(--color-surface));padding:10px 12px;user-select:none;-webkit-user-select:none}
  .tb-prop-h{display:flex;align-items:center;gap:8px;font-size:var(--t-body)}
  .tb-prop-h b{font-weight:var(--w-strong);min-width:0}
  .tb-prop-face{width:18px;height:18px;border-radius:50%;flex:none}
  .tb-prop-sp{flex:1}
  .tb-prop p{margin:6px 0 0;font-size:var(--t-body);color:var(--color-neutral-700);line-height:1.5}
  .tb-paper .tpl-mks{margin:6px 0 2px}
  </style>`;
}

/* ---- A BLANK IS A CHIP ---- "Effective date" rather than {{effective_date}};
   the key on the hover. A marker with no field behind it is drawn amber so
   the person sees it wants declaring; reading the block back turns every chip
   into its marker again, so the record never learns the chips exist. */
function tbChipHtml(key) {
  const f = _tb.fields.find(x => x.fieldKey === key);
  const label = f ? (f.label || key) : key;
  return `<span class="tb-bl${f ? '' : ' is-new'}" contenteditable="false" data-tb-blank="${esc(key)}" title="${f ? esc('{{' + key + '}} · ' + i18t('tb_bl_edit')) : esc(i18t('tb_bl_new'))}">${esc(label)}</span>`;
}
function tbChipsHtml(text) {
  return esc(String(text || '')).replace(/\{\{([a-z0-9_]+)\}\}/gi, (m, key) => tbChipHtml(key));
}
/* ---- A COPIED DOCUMENT IS DRAWN AS THE DOCUMENT (24 Sep 2026) ----
   A rich block's markup goes through the product's own sanitiser on the way
   onto the screen — storage is never trusted at render time — and its blanks
   become the same chips, in the TEXT between tags only. Reading it back is
   the reverse: every chip becomes its marker again and the whole block goes
   through the sanitiser, so what is stored is always the allowlist's shape
   and never the builder's own furniture (a chip, a contenteditable). */
function tbRichChipsHtml(html) {
  const safe = typeof sanitizeRich === 'function' ? sanitizeRich(String(html || '')) : String(html || '');
  return safe.split(/(<[^>]*>)/).map(seg => (!seg || seg[0] === '<') ? seg
    : seg.replace(/\{\{([a-z0-9_]+)\}\}/gi, (m, key) => tbChipHtml(key))).join('');
}
const tbRichTag = html => { const m = /^\s*<(h[1-4])\b/i.exec(String(html || '')); return m ? m[1].toLowerCase() : 'h2'; };
const tbRichInner = html => String(html || '').replace(/^\s*<h[1-4]\b[^>]*>/i, '').replace(/<\/h[1-4]>\s*$/i, '');
function tbReadRich(el, tag) {
  const clone = el.cloneNode(true);
  clone.querySelectorAll('[data-tb-blank]').forEach(x => x.replaceWith(document.createTextNode('{{' + x.getAttribute('data-tb-blank') + '}}')));
  let html = clone.innerHTML;
  if (tag) html = `<${tag}>${html}</${tag}>`;
  if (typeof sanitizeRich === 'function') html = sanitizeRich(html);
  /* A template is not a contract: it carries no clause identity (the server's
     allowlist drops it too, so the kept draft and the save agree). */
  return String(html).replace(/\sdata-clause-id="[^"]*"/g, '');
}
function tbReadEditable(el) {
  let out = '';
  const walk = node => {
    (node.childNodes || []).forEach(ch => {
      if (ch.nodeType === 3) { out += ch.nodeValue; return; }
      if (ch.nodeType !== 1) return;
      const key = ch.getAttribute && ch.getAttribute('data-tb-blank');
      if (key) { out += '{{' + key + '}}'; return; }
      if (ch.tagName === 'BR') { out += '\n'; return; }
      if (/^(DIV|P)$/.test(ch.tagName) && out && !out.endsWith('\n')) out += '\n';
      walk(ch);
    });
  };
  walk(el);
  return out.replace(/ /g, ' ');
}
/* Marked against what stands, through the product's own engine where it is on
   the stage; a section written for the first time is one insertion. */
function tbMarkedHtml(before, after) {
  const b = String(before || '').trim(), a = String(after || '').trim();
  if (!b) return `<ins>${tbChipsHtml(a)}</ins>`;
  try {
    if (typeof window.redlineOps === 'function' && typeof window.redlineOpsBlocksHtml === 'function') return redlineOpsBlocksHtml(redlineOps(b, a));
  } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbMarkedHtml', _); /* fall through to the plain wording */ }
  return tbChipsHtml(a);
}
/* Would this wording deviate from the playbook? Asked of the coverage reading
   over a copy of the blocks with the card's text in the section's place — the
   same arithmetic the Playbook tab prints, never a second judgement. */
function tbCardDeviates(sec, text) {
  const bs = _tb.blocks.map(b => ({ ...b }));
  const bi = sec.body.length ? sec.body[0] : -1;
  if (bi < 0) bs.splice(sec.headIndex + 1, 0, { blockType: 'field_group', content: text, _k: -1 });
  else { bs[bi].content = text; delete bs[bi].format; }
  const c = tbCoverage(bs); if (!c) return false;
  const k = bi < 0 ? -1 : bs[bi]._k;
  return c.rows.some(r => r.state === 'dev' && r.where && (r.where.k === sec.k || (k === -1 && r.where.head === sec.head)));
}
const tbSecState = (sec, cov) => {
  const row = cov && cov.rows.find(r => r.where && r.where.k === sec.k);
  if (row && row.state === 'dev') return 'dev';
  if (tbSectionText(sec)) return 'written';
  const t = tbKindOf(sec.head);
  const pos = t && cov && cov.rows.find(r => r.category === t.category && r.escalate);
  return pos ? 'esc' : '';
};

/* ---- THE PAPER ----
   The blocks drawn in order as the document they will become. A heading opens
   a section that holds the wording blocks after it (tbSections' own reading);
   every block keeps its own gutter — move, remove, and on a heading the ✦
   that tags the section. Nothing here changes what a block IS. */
function tbPaperHtml() {
  const t = _tb.template; const cov = tbCoverage();
  const secs = tbSections(); const bySec = new Map(secs.map(s => [s.headIndex, s]));
  const fits = tbRailFits();
  /* a heading's gutter carries the GRIP that drags its whole section (the
     section's Up · Down sit at the heading's end); every other block keeps its
     own small arrows, which never leave its section (tbMove) */
  const movable = tbMovableSecs(); const mvAt = new Map(movable.map((s, j) => [s.from, j]));
  const GRIP = '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="3.5" r="1.3"/><circle cx="10.5" cy="3.5" r="1.3"/><circle cx="5.5" cy="8" r="1.3"/><circle cx="10.5" cy="8" r="1.3"/><circle cx="5.5" cy="12.5" r="1.3"/><circle cx="10.5" cy="12.5" r="1.3"/></svg>';
  /* only a heading has a gutter (✦ and the grip); every other block carries no buttons (owner, 25 Oct 2026) */
  const G = (i, extra) => `<span class="tb-g">${extra || ''}
      ${mvAt.has(i) ? `<button type="button" class="tb-grip" data-tb-grip="${_tb.blocks[i]._k}" title="${i18t('tb_grip')}" aria-label="${i18t('tb_grip')}">${GRIP}</button>` : ''}</span>`;
  /* a heading's remove sits at its end beside Up · Down: its gutter is one row,
     ✦ and the grip, so it never reaches down over the paragraph under it */
  const DEL = i => `<button type="button" data-tb-del="${i}" title="${i18t('tb_remove_block')}" aria-label="${i18t('tb_remove_block')}">${icon('x')}</button>`;
  let html = ''; let open = false; let n = 0; let sigs = false;
  /* ROUND 21: the marks under each section and Jambo's proposals, drawn in
     place — the proposals where Add will put them (tbProposalSpot: before
     Governing law and the closing clauses, else before the signatures) */
  const marksBy = _tb.blocks.length ? tbMarksAll(cov) : new Map();
  const props = tbProposals(cov); let propsDone = !props.length;
  const propsAt = props.length ? tbProposalSpot() : -1;
  let openK = null;
  const closeSec = () => { if (open) { html += tbMarksHtml(marksBy.get(openK)) + '</div>'; open = false; openK = null; } };
  const putProps = () => { if (!propsDone) { html += `<div class="tb-props">${props.map(tbProposalHtml).join('')}</div>`; propsDone = true; } };
  /* A COPIED DOCUMENT CARRIES ITS OWN TITLE AND ITS OWN NUMBERS. Where any
     block is the document's markup the paper draws no name above it and adds
     no number to any heading — templateFormDocHtml's own two readings, asked
     here so the paper and the published contract cannot disagree. */
  const richDoc = _tb.blocks.some(tbRich);
  const ownNos = richDoc && typeof tplFormNumbersOff === 'function' ? tplFormNumbersOff(_tb.blocks) : false;
  /* a paper that carries its own title heading (MK-527 fix 9) is not given the name a second time above it */
  let titled = richDoc || tbHasTitle();
  const closeSigs = () => { if (sigs) { html += '</div>'; sigs = false; } };
  const title = () => { if (!titled) { html += `<h2 class="tb-title">${esc(t.name)}</h2>`; titled = true; } };
  _tb.blocks.forEach((b, i) => {
    if (b.blockType !== 'signature_block') closeSigs();
    if (b.blockType === 'branding') {
      html += `<div class="tb-row" data-tb-row="${i}"><div class="tb-brand">${i18t('tb_logo_renders')}</div></div>`;
      return;
    }
    title();
    if (b.blockType === 'heading') {
      closeSec();
      if (i === propsAt) putProps();
      /* THE NUMBER THIS HEADING WILL PRINT AS, not its position in the list
         (18 Sep 2026, the third repair). templateFormDocHtml promotes the
         FIRST heading to the document's title, and a title carries no clause
         number; the rest number from 1, and one already carrying its own
         keeps it. Both readings are that renderer's, asked through window so
         the paper and the published contract cannot drift. */
      n++; const own = ownNos || ((typeof tplFormHeadingNumbered === 'function') && tplFormHeadingNumbered(b.content));
      const clauseNo = (n === 1 || own || tbRich(b)) ? '' : String(n - 1) + '.';
      const sec = bySec.get(i); const st = sec ? tbSecState(sec, cov) : '';
      /* A copied heading keeps the level the file gave it; its words are
         edited in place and written back into the same element. */
      const lv = tbRich(b) ? tbRichTag(b.content) : '';
      const head = lv
        ? `<${lv} class="tb-h tb-rh lv-${lv.slice(1)}"><span class="tb-ed tb-hed" contenteditable="true" spellcheck="false" data-tb-content="${i}" data-tb-kind="rheading" data-tb-lv="${lv}" data-ph="${i18t('tb_ph_heading')}">${tbRichChipsHtml(tbRichInner(b.content))}</span></${lv}>`
        : `<h3 class="tb-h">${clauseNo ? `<span class="tb-n">${clauseNo}</span>` : ''}<span class="tb-ed tb-hed" contenteditable="true" spellcheck="false" data-tb-content="${i}" data-tb-kind="heading" data-ph="${i18t('tb_ph_heading')}">${esc(b.content)}</span></h3>`;
      html += `<div class="tb-sec${sec && sec.k === _tb.focus ? ' is-on' : ''}${st ? ' is-' + st : ''}${sec && !tbSectionText(sec) ? ' is-empty' : ''}" data-tb-sec="${b._k}">
        <div class="tb-row tb-row-h" data-tb-row="${i}">${G(i, fits ? `<button type="button" data-tb-tag="${b._k}" title="${i18t('tb_ask_label')}">${typeof icon === 'function' ? icon('sparkle', 'w-3.5 h-3.5') : '✦'}</button>` : '')}
          ${head}<span class="tb-smv">${mvAt.has(i) ? `
            <button type="button" data-tb-sec-up="${b._k}" ${mvAt.get(i) === 0 ? 'disabled' : ''} title="${i18t('tb_sec_up_tip')}">${icon('chevU')}${i18t('tb_sec_up')}</button>
            <button type="button" data-tb-sec-down="${b._k}" ${mvAt.get(i) === movable.length - 1 ? 'disabled' : ''} title="${i18t('tb_sec_down_tip')}">${icon('chevD')}${i18t('tb_sec_down')}</button>` : ''}
            ${DEL(i).replace('<button ', '<button class="tb-smv-x" ')}</span></div>
        ${(() => { const wp = sec ? tbWholePending(sec.k) : null; return wp ? `<p class="tb-p tb-wprop" data-tb-wprop="${b._k}" title="${esc(i18t('tb_w_prop_t'))}">${esc(wp.a.text)}</p>` : ''; })()}
        ${sec && !sec.body.length && tbSectionOwes(sec) && !tbWholePending(sec.k) ? `<p class="tb-p tb-ph" data-tb-ph="${b._k}">${i18t('tb_ph_empty')}</p>` : ''}`;
      open = true; openK = sec ? sec.k : null; return;
    }
    /* A PARAGRAPH CARRIES NO BUTTONS (owner, 25 Oct 2026, over the paragraph's up · down · ×: "delete the
       highlighted features"; and "yes" for the signature lines and the logo row too): its wording is moved with
       its section's grip or Up · Down, and edited in place */
    if (b.blockType === 'fixed_text' || b.blockType === 'field_group') {
      /* The document's own paragraphs, lists and tables, dressed by the
         document's own sheet (.hati-doc) so the paper reads as it will print. */
      if (tbRich(b)) {
        html += `<div class="tb-row" data-tb-row="${i}"><div class="tb-p tb-ed tb-rich hati-doc" contenteditable="true" data-tb-content="${i}" data-tb-kind="rich" data-ph="${i18t('tb_ph_wording')}">${tbRichChipsHtml(b.content)}</div></div>`;
        return;
      }
      html += `<div class="tb-row" data-tb-row="${i}"><div class="tb-p tb-ed" contenteditable="true" data-tb-content="${i}" data-tb-kind="text" data-ph="${i18t('tb_ph_wording')}">${tbChipsHtml(b.content)}</div></div>`;
      return;
    }
    if (b.blockType === 'signature_block') {
      closeSec();
      if (!sigs) { putProps(); html += '<div class="tb-sigs">'; sigs = true; }
      html += `<div class="tb-row tb-sig" data-tb-row="${i}"><span class="tb-ed tb-sigwho" contenteditable="true" data-tb-content="${i}" data-tb-kind="sig" data-ph="${i18t('tb_who_signs')}">${esc(b.content)}</span><span class="tb-sigline"></span><small>${i18t('tb_sig_meta')}</small></div>`;
    }
  });
  closeSigs();
  closeSec();
  title();
  putProps();
  /* THE BUILDER OPENS ON ONE WHOLE PAPER (owner, 14 Nov 2026: "This page should be a whole paper"): with nothing on
     it yet, one quiet line says what lands here (index.html gives the sheet a page's height) */
  /* AS DRAWN (23 Nov 2026): while Jambo's list waits, the paper shows what is proposed, faint, where it will land —
     nothing is on it until Add; with no list, the one quiet line */
  if (!_tb.blocks.length) {
    const ol = _tb.outline && !_tb.outline.busy && (_tb.outline.sections || []).filter(x => x.on);
    html += ol && ol.length ? `<div class="tb-ghost"><p class="tb-empty-line">${esc(i18t('tb_ghost_head'))}</p>${ol.map((x, i) => `<div class="tb-ghost-s"><b>${i ? esc(i + '. ') : ''}${esc(x.heading)}</b><span>${esc(i18t(x.src && x.src !== 'ai' ? 'tb_ghost_lib' : 'tb_ghost_ai'))}</span></div>`).join('')}</div>`
      : `<p class="tb-empty-line">${esc(i18t('tb_empty_paper'))}</p>`;
  }
  html += `<div class="tb-add">
      <select id="tb-addtype" style="border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);font:inherit;height:var(--field-h);padding:0 var(--field-pad-x);font-size:var(--field-size)">
        ${Object.entries(TB_BLOCK_META).map(([k, m]) => `<option value="${k}" title="${esc(m.tip)}">${m.label}</option>`).join('')}
      </select>
      <button type="button" id="tb-addblock" class="ui-btn ui-btn-sm">${icon('plus', 'w-3 h-3')} ${i18t('tb_add_block')}</button>
    </div>`;
  return `<article class="tb-paper" id="tb-paper">${html}</article>`;
}


/* ════ THE RAIL, LEGORA + STRIPE (owner: "Build as drawn", 23 Nov 2026) ════
   ONE reading of a section's state for every tab (tbSecBadge): Written · To write · Differs; the badges and the
   progress are drawn from tbSections / tbSectionOwes / tbCoverage — the same readings the foot and Publish count. */
const tbBadgeHtml = (tone, words) => `<span class="tb-bdg is-${tone}"><i></i>${esc(words)}</span>`;
function tbSecBadge(sec, cov) {
  const st = tbSecState(sec, cov || tbCoverage());
  if (st === 'dev') return tbBadgeHtml('amber', i18t('tb_st_dev'));
  return tbSectionOwes(sec) ? tbBadgeHtml('amber', i18t('tb_st_towrite')) : tbBadgeHtml('green', i18t('tb_st_written'));
}
function tbProgHtml() {
  const secs = tbSections(); if (!secs.length) return '';
  const w = secs.filter(x => !tbSectionOwes(x)).length, at = secs.findIndex(x => x.k === _tb.focus);
  const pct = Math.round(100 * w / secs.length);
  return `<div class="tb-prog"><div class="tb-prog-b"><i style="width:${pct}%"></i></div><div class="tb-prog-l"><span>${esc(i18t('tb_prog', { w, n: secs.length }))}</span>${at >= 0 ? `<span>${esc(i18t('tb_prog_at', { k: at + 1, n: secs.length }))}</span>` : ''}</div></div>`;
}
/* the first words a section's paper says, for a quote under its row (nothing invented: its own text, cut with "…") */
function tbSecQuote(sec, max = 64) {
  const t = String(tbSectionText(sec) || '').replace(/\{\{([a-z0-9_]+)\}\}/gi, '___').replace(/\s+/g, ' ').trim();
  return t ? '“' + (t.length > max ? t.slice(0, max).replace(/\s+\S*$/, '') + '…' : t) + '”' : '';
}
/* every blank the WORDING carries, by key, with the section it stands in and the words round it */
function tbWordingBlanks() {
  const out = [], seen = new Set();
  tbSections().forEach(sec => {
    const bs = _tb.blocks; [sec.headIndex, ...sec.body].forEach(i => {
      const txt = String((bs[i] && bs[i].content) || '').replace(/<[^>]+>/g, ' ');
      txt.replace(/\{\{([a-z0-9_]+)\}\}/gi, (m, k, at) => {
        if (seen.has(k)) return m; seen.add(k);
        const before = txt.slice(Math.max(0, at - 28), at).replace(/\s+/g, ' ').replace(/^\S*\s/, '');
        const after = txt.slice(at + m.length, at + m.length + 24).replace(/\s+/g, ' ').replace(/\s\S*$/, '');
        out.push({ key: k, sec, near: ('“…' + before + '___' + after + '…”').replace(/\{\{[a-z0-9_]+\}\}/gi, '___') });
        return m; });
    });
  });
  return out;
}
/* ---- THE RAIL ---- */
const tbYouHtml = text => `<div class="tb-you"><span>${esc(text)}</span></div>`;
const tbAiHtml = (html, tone) => `<div class="tb-ai${tone ? ' ' + tone : ''}"><p class="t">${html}</p></div>`;
const tbReceiptHtml = text => `<div class="tb-card rcpt"><div class="n">✓ ${esc(text)}</div></div>`;
function tbTurnHtml(t, i, sec) {
  if (t.who === 'you') return tbYouHtml(t.text);
  if (t.receipt) return tbReceiptHtml(t.receipt) + tbProposedRowHtml(sec.k);
  if (t.answered) return tbAiHtml(`<b>${i18t('tb_pb_no_wording')}</b> ${esc(t.answered)}`);
  if (!t.card) return tbAiHtml(esc(t.text || ''), t.tone);
  const a = t.card;
  if (a.discarded) return t.text ? tbAiHtml(esc(t.text)) : '';
  const draftNo = tbThread(sec.k).slice(0, i + 1).filter(x => x.card).length;
  const dev = !a.applied && tbCardDeviates(sec, a.text);
  /* A REMARK ABOUT THE JOB IS NOT A DRAFT, so it is printed as what it is and
     offered nothing to press — no Apply, no Refine, no redline against the
     section it is not wording for. See tbCardWording. */
  if (!tbCardWording(a))
    return tbAiHtml(`<b>${i18t('tb_pb_no_wording')}</b> ${esc(a.text)}`);
  return `<div class="tb-ai">${t.text ? `<p class="t">${esc(t.text)}</p>` : ''}
    <div class="tb-card tb-sug" data-tb-card="${i}" title="${esc((sec.head || i18t('tb_untitled')) + ' — ' + draftNo)}">
      <div class="n">${i18t('tb_sug_head')}<span class="g"></span><span class="chip ${a.tone || 'ai'}">${esc(a.src)}</span>${dev ? `<span class="chip dev">${i18t('tb_ask_first_dev')}</span>` : ''}</div>
      ${a.rests ? `<span class="r">${esc(a.rests)}</span>` : ''}
      <div class="pv">${tbMarkedHtml(a.before, a.text)}</div>
      ${a.applied ? `<div class="av"><span class="ok">✓ ${i18t('tb_applied')}</span>${tbUndoable(a) ? `<button type="button" data-tb-undo="${sec.k}:${i}">${i18t('tb_undo')}</button>` : ''}</div>` : `<div class="av">
        <button type="button" class="p" data-tb-use="${sec.k}:${i}">${i18t('tb_pb_apply')}</button>
        <button type="button" data-tb-discard="${sec.k}:${i}">${i18t('tb_discard')}</button>
        <button type="button" data-tb-refine="${sec.k}:${i}">${i18t('tb_pb_refine')}</button></div>`}
    </div></div>`;
}
/* Proposed blanks sit under the receipt they came from and on the Blanks tab,
   held outside _tb.fields until kept, so nothing a person has not kept can
   ride a save. */
function tbProposedRowHtml(k) {
  const list = (_tb.proposed || []).map((p, i) => ({ p, i })).filter(x => k == null || x.p.k === k);
  if (!list.length) return '';
  /* KEEP ALL, BY SECTION (user testing, 2 Dec 2026: "Deciding on 45 blanks one click at a time is too much"): on the
     Blanks tab the proposals stand under their section's name, with one Keep all over them */
  if (k == null && list.length > 1) {
    const secs = tbSections(), order = secs.map(x => x.k);
    const groups = new Map();
    list.slice().sort((a, b) => order.indexOf(a.p.k) - order.indexOf(b.p.k)).forEach(x => { const g = groups.get(x.p.k) || []; g.push(x); groups.set(x.p.k, g); });
    const head = sk => { const sec = secs.find(x => x.k === sk); return sec ? (sec.head || i18t('tb_untitled')) : i18t('tb_untitled'); };
    return `<div class="tb-keepall"><button type="button" class="ui-btn ui-btn-sm ui-btn-primary" data-tb-keep-all>${esc(i18tn('tb_keep_all', list.length, { n: list.length }))}</button></div>`
      + [...groups].map(([sk, L]) => `<p class="tb-small" style="margin:8px 0 2px">${esc(head(sk))}</p>` + tbProposedListHtml(L)).join('');
  }
  return tbProposedListHtml(list);
}
function tbProposedListHtml(list) {
  return `<ul class="tb-rows" style="margin:0 0 12px">${list.map(({ p, i }) => `<li>
      <span class="tb-bl">${esc(p.label)}</span><span class="st">{{${esc(p.key)}}} · ${esc((window.FIELD_LIB && FIELD_LIB[p.type] && FIELD_LIB[p.type].label) || p.type)}</span><span class="g"></span>
      <button type="button" data-tb-keep="${i}">${i18t('tb_pb_keep')}</button><button type="button" class="x" data-tb-drop="${i}">${i18t('tb_pb_not_blank')}</button></li>`).join('')}</ul>`;
}
function tbSectionListHtml(secs) {
  const cov = tbCoverage();
  return `<ul class="tb-rows">${secs.map(s => { const st = tbSecState(s, cov);
    return `<li><i class="d ${st === 'written' ? 'ok' : st}"></i><span class="g">${tbNoHead(s, esc(s.head || i18t('tb_untitled')))}</span>
      <span class="st ${st === 'dev' ? 'dev' : ''}">${st === 'dev' ? i18t('tb_ask_first_dev') : tbSectionText(s) ? i18t('tb_written') : i18t('tb_empty')}</span>
      <button type="button" data-tb-next="${s.k}">${i18t('tb_open_sec')}</button></li>`; }).join('')}</ul>`;
}
function tbOutlineLaneHtml() {
  const o = _tb.outline;
  if (!o) return tbAiHtml(i18t('tb_pb_first_q'));
  let html = o.said ? tbYouHtml(o.said) : '';
  if (o.busy) return html + tbAiHtml(i18t('tb_pb_thinking'));
  if (o.error) return html + tbAiHtml(esc(o.error), 'amber') + `<div class="tb-card"><div class="av" style="margin-top:0"><button type="button" data-tb-brief-again>${i18t('tb_pb_try_again')}</button></div></div>`;
  /* EVERY SECTION SAYS WHERE ITS WORDS WILL COME FROM (24 Sep 2026): tbSourceOf, asked when the list was made; the
     sentence above COUNTS them (HaTi composes it, never the model). AS DRAWN (23 Nov 2026): no grey card — one quiet
     table, the source a soft badge at the right, the bar of what arrives written and what Jambo drafts; a name
     CHOOSES its row (its intent under it); Add and "I'll write them myself" stand at the panel's foot (tbRailHtml). */
  const SRC = { lib: 'tb_src_lib', std: 'tb_src_std', ai: 'tb_src_ai', nb: 'tb_src_nb' };
  const TONE = { lib: 'gray', std: 'green', ai: 'violet' };
  const pick = o.pick == null ? -1 : o.pick;
  const rows = o.sections.map((x, n) => `<tr class="${n === pick ? 'is-sel' : ''}${x.on ? '' : ' is-off'}"><td class="tb-olt-k"><input type="checkbox" data-tb-out="${n}" ${x.on ? 'checked' : ''} aria-label="${esc(x.heading)}"></td>
      <td><button type="button" class="tb-olt-h" data-tb-olpick="${n}">${esc(x.heading)}</button>${x.optional ? `<span class="tb-olt-o"> · ${i18t('tb_src_optional')}</span>` : ''}${n === pick && x.intent ? `<span class="tb-olt-i">${esc(x.intent)}</span>` : ''}</td>
      <td class="tb-olt-s">${x.src ? tbBadgeHtml(TONE[x.src] || 'gray', i18t(SRC[x.src])) : ''}</td></tr>`).join('');
  const cnt = k => o.sections.filter(x => x.src === k).length;
  const lead = o.sections.some(x => x.src)
    ? i18t('tb_out_lead', { n: o.sections.length, lib: cnt('lib'), std: cnt('std'), ai: cnt('ai') })
    : i18tn('tb_pb_proposed_n', o.sections.length, { n: o.sections.length });
  const kept = o.sections.filter(x => x.on), wr = kept.filter(x => x.src && x.src !== 'ai').length, dr = kept.length - wr;
  const bar = kept.length && o.sections.some(x => x.src) ? `<div class="tb-prog is-src"><div class="tb-prog-b"><i class="is-w" style="width:${Math.round(100 * wr / kept.length)}%"></i><i class="is-d" style="width:${Math.round(100 * dr / kept.length)}%"></i></div>
      <div class="tb-prog-l"><span><i class="tb-dot is-w"></i>${esc(i18t('tb_ol_bar_written', { n: wr }))}</span><span><i class="tb-dot is-d"></i>${esc(i18t('tb_ol_bar_draft', { n: dr }))}</span></div></div>` : '';
  return html + `<div class="tb-ai tb-olist"><p class="t">${lead}${o.note ? ' ' + esc(o.note) : ''} <button type="button" class="ui-link tb-again" data-tb-brief-again>${i18t('tb_pb_start_again')}</button></p>
    ${bar}<table class="tb-olt"><tbody>${rows}</tbody></table></div>`;
}
function tbOutlineFootHtml() {
  const o = _tb && _tb.outline;
  if (!o || o.busy || o.error || !(o.sections || []).length) return '';
  const n = o.sections.filter(x => x.on).length;
  return `<div class="tb-olfoot"><button type="button" class="ui-btn" data-tb-out-mine>${i18t('tb_walk_mine')}</button><span class="sp"></span>
    <button type="button" class="ui-btn ui-btn-primary" data-tb-out-add ${n ? '' : 'disabled'}>${i18tn('tb_pb_add_n', n, { n })}</button></div>`;
}
function tbBuildLaneHtml() {
  const secs = tbSections();
  const on = typeof copilotAvailable === 'function' && copilotAvailable();
  if (!on) return tbAiHtml(i18t('tb_pb_nokey'), 'amber') + (secs.length ? tbSectionListHtml(secs) : '');
  /* THE OPENING ASK IS FOR AN EMPTY TEMPLATE ONLY (the owner's ruling, 12 Sep
     2026): once the paper carries blocks, the rail is about the section in hand. */
  if (_tb.blocks.length && !_tb.outline) {
    const sec = _tb.focus != null ? tbSectionAt(_tb.focus) : null;
    /* FROM ONE OF OUR CONTRACTS, the first move is the check — drawn whenever
       no section is in hand, so ✕ on a section brings it back. */
    if (!sec && _tb.start && _tb.start.kind === 'contract') return tbContractCardHtml() + (secs.length ? tbSectionListHtml(secs) : '');
    if (!sec) return (_tb.said ? `<p class="tb-quiet">${i18t('tb_pb_building')} <i style="font-style:normal;color:var(--color-text)">“${esc(_tb.said)}”</i></p>` : '')
      + tbAiHtml(i18t('tb_pick_lead')) + (secs.length ? tbSectionListHtml(secs) : '');
    let html = tbCtxHtml(sec);
    if (_tb.lastReceipt && _tb.lastReceipt.k === sec.k) html += tbReceiptHtml(_tb.lastReceipt.text);
    const th = tbThread(sec.k);
    /* THREE OPENINGS, NOT TWO. The walk question is for an empty section under
       "walk me through it"; `tb_greet` asks what the section SHOULD say, which
       is the wrong question to put to wording that already exists. A written
       section is told what can be done TO it instead. */
    if (!th.length) html += tbAiHtml(esc(
      _tb.walk && !tbSectionText(sec) ? tbQuestionFor(sec)
      : i18t(tbSectionText(sec) ? 'tb_greet_written' : 'tb_greet', { head: sec.head || i18t('tb_untitled') })));
    th.forEach((t, i) => { html += tbTurnHtml(t, i, sec); });
    if (_tb.busy === sec.k) html += tbAiHtml(i18t('tb_pb_thinking'));
    return html;
  }
  return tbOutlineLaneHtml();
}
function tbPlaybookLaneHtml(cov) {
  if (!cov || !cov.total) return tbAiHtml(i18t('tb_pb_no_book'));
  const secs = tbSections();
  /* AS DRAWN (23 Nov 2026): a small ring says the score; ONE calm table, each position with its rule and, the Legora
     way, the § and the paper's own words that meet it; the row itself shows it on the paper (data-tb-show); a missing
     one keeps its way forward in its row (Draft it · Add the section). The small print stays. */
  const r0 = 22, C = 2 * Math.PI * r0, f = cov.total ? cov.met / cov.total : 0;
  const ring = `<svg class="tb-ring" width="54" height="54" viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="${r0}" fill="none" stroke="var(--color-divider)" stroke-width="6"/><circle cx="27" cy="27" r="${r0}" fill="none" stroke="var(--st-${cov.deviations ? 'amber' : 'green'}-dot)" stroke-width="6" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 27 27)"/><text x="27" y="31" text-anchor="middle" font-size="12" font-weight="600" fill="var(--color-text)">${cov.met}/${cov.total}</text></svg>`;
  const head = `<div class="tb-ringrow">${ring}<div><b>${esc(cov.met === cov.total ? i18t('tb_ring_all') : i18t('tb_ring_some', { met: cov.met, n: cov.total }))}</b><span class="q">${esc(cov.label)}</span></div></div>`;
  const rows = cov.rows.map(r => {
    const why = r.state === 'dev' ? i18t('tb_pb_dev_note', { n: r.figure, want: r.want, note: r.note || '' }) : (r.note || '');
    let door = '', where = '';
    if (r.where) {
      const sec = secs.find(x => x.k === r.where.k), i = sec ? secs.indexOf(sec) : -1;
      const no = sec ? tbOutlineNo(sec, i) : '';
      where = sec ? `<span class="tb-olt-i">${esc((no && no !== '·' ? '§' + no + ' ' : '') + tbSecQuote(sec, 54))}</span>` : '';
    } else {
      const empty = secs.find(x => { const t = tbKindOf(x.head); return t && t.category === r.category; });
      door = empty ? `<button type="button" class="ui-btn ui-btn-sm" data-tb-cover-draft="${empty.k}" data-tb-note="${esc(r.note || '')}">${i18t('tb_draft_this')}</button>`
                   : `<button type="button" class="ui-btn ui-btn-sm" data-tb-cover-add="${esc(r.category)}">${i18t('tb_pb_add_section')}</button>`;
    }
    const badge = r.state === 'hit' ? tbBadgeHtml('green', i18t('tb_st_met')) : r.state === 'dev' ? tbBadgeHtml('amber', i18t('tb_st_dev')) : tbBadgeHtml('amber', i18t('tb_st_missing'));
    return `<tr${r.where ? ` data-tb-show="${r.where.k}" class="is-press"` : ''}><td><span class="tb-olt-hh">${esc(r.category)}</span>${r.escalate ? ` <span class="q">· ${i18t('tb_pb_legal')}</span>` : ''}${why ? `<span class="tb-olt-r">${esc(why)}</span>` : ''}${where}${door ? `<div class="tb-olt-act">${door}</div>` : ''}</td><td class="tb-olt-s">${badge}</td></tr>`;
  }).join('');
  return `${head}<table class="tb-olt is-tab"><thead><tr><th>${esc(i18t('tb_pos_h'))}</th><th class="r">${esc(i18t('tb_ol_status'))}</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="tb-small">${i18t('tb_pb_dev_rides')}</p>`;
}
/* ---- THE LIKELY BLANKS, as Copilot's first move on a copied document ----
   Every row arrives UNTICKED (decision 3): nothing becomes a blank until a
   person ticks it, and the button's count follows the ticks. Below them, what
   is NOT a blank and why — a note to whoever drafts (take it out, or keep
   it), and words left as they are. */
function tbCandsCardHtml() {
  const C = _tb.cands; if (!C) return '';
  if (C.busy) return tbAiHtml(i18t('tb_c_reading'));
  const st = _tb.start || {}; const f = st.facts || null;
  const bits = [];
  if (st.from === 'hati') bits.push(i18t('tb_c_copied_hati'));
  else if (f) bits.push(i18t(st.same ? 'tb_c_copied_same' : 'tb_c_copied', {
    h: i18tn('ns_f_heads', f.heads, { n: f.heads }), n: i18tn('ns_f_numbers', f.numbers, { n: f.numbers }), t: i18tn('ns_f_tables', f.tables, { n: f.tables }) }));
  if (st.scanned) bits.push(i18t('tb_c_scanned'));
  bits.push(C.rows.length ? i18tn('tb_c_found', C.rows.length, { n: C.rows.length }) : i18t('tb_c_found_none'));
  if (C.nokey) bits.push(i18t('tb_c_nokey'));
  else if (C.dropped) bits.push(i18tn('tb_c_unanswered', C.dropped, { n: C.dropped }));
  let html = `<div class="tb-ai"><p class="t">${esc(bits.join(' '))}</p>${C.error ? `<p class="t" style="color:var(--st-amber-fg);margin-top:6px">${esc(C.error)}</p>` : ''}`;
  if (C.rows.length) {
    const shown = C.all ? C.rows : C.rows.slice(0, TB_CAND_SHOWN);
    html += `<div class="tb-card tb-cands"><ul class="tb-list">${shown.map(r => `<li><label><input type="checkbox" data-tb-cand="${esc(r.id)}" ${r.on ? 'checked' : ''} style="margin-top:3px"><span>
      <span class="w">${esc(r.text)}</span>${(r.variants || []).length ? `<span class="w"> · ${esc(r.variants.join(' · '))}</span>` : ''} → <span class="tb-bl">${esc(r.label)}</span>
      <span class="it">${i18tn('tb_c_places', r.places, { n: r.places })}</span></span></label></li>`).join('')}</ul>
      ${!C.all && C.rows.length > TB_CAND_SHOWN ? `<button type="button" class="tb-more" data-tb-cand-all>${i18tn('tb_c_more', C.rows.length - TB_CAND_SHOWN, { n: C.rows.length - TB_CAND_SHOWN })}</button>` : ''}`;
    const n = C.rows.filter(r => r.on).length;
    html += `<div class="av">${C.rows.length > 1 && n < C.rows.length ? `<button type="button" data-tb-cand-keepall>${esc(i18tn('tb_keep_all', C.rows.length, { n: C.rows.length }))}</button>` : ''}<button type="button" class="p" data-tb-cand-make ${n ? '' : 'disabled'}>${n ? i18tn('tb_c_make', n, { n }) : i18t('tb_c_tick')}</button>
      <span class="cost">${i18t('tb_c_follows')}</span></div></div>`;
  }
  if (C.notes.length || C.leave.length) {
    html += `<div class="tb-card tb-cands"><div class="n">${i18t('tb_c_not_blanks')}</div><ul class="tb-rows" style="margin-top:4px">`
      + C.notes.map(x => `<li><span class="g"><span class="w">${esc(x.text)}</span><span class="sub" style="font-family:inherit">${esc(x.why || i18t('tb_c_note_why'))}</span></span>
          <button type="button" class="x" data-tb-note-rm="${esc(x.id)}">${i18t('tb_c_remove')}</button><button type="button" data-tb-note-keep="${esc(x.id)}">${i18t('tb_c_keep')}</button></li>`).join('')
      + C.leave.map(x => `<li><span class="g"><span class="w">${esc(x.text)}</span><span class="sub" style="font-family:inherit">${esc(i18t('tb_c_left', { why: x.why || '' }).replace(/\s+—\s*$/, ''))}</span></span></li>`).join('')
      + `</ul></div>`;
  }
  return html + '</div>';
}
/* ---- FROM ONE OF OUR CONTRACTS: the check ----
   Composed by HaTi from three readings it already had — what the route took
   out, the playbook count this builder has always made (tbCoverage), and the
   clauses the other side changed. No model is asked for any of it. */
function tbContractCardHtml() {
  const st = _tb.start || {}; const D = _tb.decided || { kept: [], left: [], neg: [] };
  const cov = tbCoverage();
  const taken = (_tb.taken || []).filter(t => !t.back);
  const dev = cov ? cov.rows.filter(r => r.state === 'dev') : [];
  const open = tbMissingStandards(cov);
  const hit = cov ? cov.rows.filter(r => r.state === 'hit').length : 0;
  const neg = (_tb.negotiated || []).filter(x => !D.neg.includes(x.clauseId));
  const grp = (label, n) => `<div class="n" style="margin-top:10px">${label}<span class="g"></span><span class="chip lib">${n}</span></div>`;
  let html = `<div class="tb-ai"><p class="t">${esc(i18t('tb_k_lead', { id: st.contractRef || st.contractId || '' }))}</p><div class="tb-card tb-first">`;
  html += grp(i18t('tb_k_taken'), taken.length);
  html += taken.length ? `<ul class="tb-rows">${taken.map(t => `<li><span class="g"><span class="w">${esc(t.value)}</span> → <span class="tb-bl">${esc(t.label)}</span>
      <span class="sub" style="font-family:inherit">${i18tn('tb_c_places', t.places, { n: t.places })}</span></span>
      <button type="button" data-tb-putback="${esc(t.key)}">${i18t('tb_k_put_back_btn')}</button></li>`).join('')}</ul>`
    : `<span class="r">${i18t('tb_k_taken_none')}</span>`;
  if (dev.length) {
    html += grp(i18t('tb_k_differs'), dev.length) + `<ul class="tb-rows">${dev.map(r => {
      const kept = D.kept.includes(r.category); const lib = r.where && tbLibraryFor(r.where.head);
      return `<li><span class="g"><b>${esc(r.where ? r.where.head : r.category)}</b><span class="sub" style="font-family:inherit">${esc(i18t('tb_pb_dev_note', { n: r.figure, want: r.want, note: '' }).trim())}</span></span>
        ${kept ? `<span class="st">${i18t('tb_k_kept')}</span>` : `${r.where && lib ? `<button type="button" data-tb-k-use="${r.where.k}">${i18t('tb_k_use_ours')}</button>` : r.where ? `<button type="button" data-tb-show="${r.where.k}">${i18t('tb_show_me')}</button>` : ''}
        <button type="button" data-tb-k-keep="${esc(r.category)}">${i18t('tb_c_keep')}</button>`}</li>`; }).join('')}</ul>`;
  }
  if (open.length) {
    html += grp(i18t('tb_k_missing'), open.length) + `<ul class="tb-rows">${open.map(r => `<li><span class="g"><b>${esc(r.category)}</b><span class="sub" style="font-family:inherit">${i18t('tb_k_expected')}</span></span>
        <button type="button" data-tb-k-add="${esc(r.category)}">${i18t('tb_k_add_ours')}</button><button type="button" data-tb-k-left="${esc(r.category)}">${i18t('tb_k_leave_out')}</button></li>`).join('')}</ul>`;
  }
  if (neg.length) {
    html += grp(i18t('tb_k_negotiated'), neg.length) + `<ul class="tb-rows">${neg.map(x => {
      const sec = tbSectionForClause(x.clause, x.heading);
      return `<li><span class="g"><b>${esc(x.clause)}</b><span class="sub" style="font-family:inherit">${esc(i18t(x.deleted ? 'tb_k_neg_deleted' : 'tb_k_neg_asked', { cp: st.counterparty || i18t('tb_k_they') }))}</span></span>
        ${sec && x.first && !x.deleted ? `<button type="button" data-tb-k-neg="${esc(x.clauseId)}">${i18t('tb_k_compare')}</button>` : ''}
        <button type="button" data-tb-k-negkeep="${esc(x.clauseId)}">${i18t('tb_k_keep_agreed')}</button></li>`; }).join('')}</ul>`;
  }
  html += grp(i18t('tb_k_matches'), hit);
  return html + '</div></div>';
}
function tbBlanksLaneHtml() {
  const first = tbCandsCardHtml();
  const proposed = tbProposedRowHtml(null);
  /* AS DRAWN (23 Nov 2026): what the paper ASKS, read off the wording — every field, and every blank a written section
     carries that nobody has made a field yet (amber, "Make it a field" in its row: today's field form, holding its
     name; nothing becomes a field by itself). Chips All · Fields · Not yet a field; Add a field by hand under it. */
  const notYet = tbWordingBlanks().filter(x => !_tb.fields.some(f => f.fieldKey === x.key) && !(_tb.proposed || []).some(q => q.key === x.key));
  const f = ['all', 'fields', 'notyet'].includes(_tb.blF) ? _tb.blF : 'all';
  const chips = (_tb.fields.length || notYet.length) ? tbChipRowHtml('data-tb-blf', f, [['all', i18t('tb_ol_all'), _tb.fields.length + notYet.length], ['fields', i18t('tb_bl_fields'), _tb.fields.length], ['notyet', i18t('tb_bl_notyet'), notYet.length]]) : '';
  const fieldRows = f === 'notyet' ? '' : _tb.fields.map((fl, i) => {
    const lib = (window.FIELD_LIB || {})[fl.fieldType] || { label: fl.fieldType };
    const uses = tbPlaceholderUse(fl.fieldKey);
    /* A field the converter detected and nobody has looked at keeps its flag */
    const conf = fl.detectionConfidence !== 'manual' && !fl.humanReviewed
      ? ` <span class="q" style="color:${fl.detectionConfidence === 'low' ? 'var(--st-ruby-fg)' : 'var(--st-amber-fg)'}" title="${i18t('tb_detected_unreviewed')}">${esc(fl.detectionConfidence)} confidence</span>` : '';
    return `<tr><td><span class="tb-bl">${esc(fl.label || fl.fieldKey)}</span>${fl.required ? `<span class="st" style="color:var(--st-ruby-fg)" title="${esc(i18t('tb_req_title'))}">*</span>` : ''}${conf}
        <span class="tb-olt-i" style="font-style:normal">{{${esc(fl.fieldKey)}}} · ${esc(lib.label)}${fl.control === 'guided' ? ` · guided (${fl.options.length})` : ''}${fl.defaultValue ? ' · default set' : ''} · ${uses ? i18tn('tb_in_blocks', uses, { n: uses }) : `<span style="color:var(--st-amber-fg)">${i18t('tb_unplaced')}</span>`}</span></td>
      <td class="tb-olt-s"><span class="tb-blacts"><button type="button" data-tb-fcopy="${i}" title="${i18t('tb_copy_placeholder')}" aria-label="${i18t('tb_copy_placeholder')}">${icon('copy','w-3.5 h-3.5')}</button><button type="button" data-tb-fedit="${i}">${i18t('act_edit')}</button><button type="button" class="x" data-tb-fdel="${i}" title="${i18t('act_delete')}" aria-label="${i18t('act_delete')}">${icon('x','w-3.5 h-3.5')}</button></span></td></tr>`;
  }).join('');
  const notRows = f === 'fields' ? '' : notYet.map(x => {
    const i = tbSections().findIndex(y => y.k === x.sec.k), no = i >= 0 ? tbOutlineNo(x.sec, i) : '';
    return `<tr><td><span class="tb-bl">${esc(x.key)}</span> ${tbBadgeHtml('amber', i18t('tb_bl_notyet'))}<span class="tb-olt-i">${esc((no && no !== '·' ? '§' + no + ' ' : '§ ') + (x.sec.head || '') + ' · ' + x.near)}</span></td>
      <td class="tb-olt-s"><span class="tb-blacts"><button type="button" class="ui-btn ui-btn-sm" data-tb-bl-make="${esc(x.key)}">${esc(i18t('tb_bl_make'))}</button><button type="button" class="ui-btn ui-btn-sm" data-tb-bl-not="${esc(x.key)}">${esc(i18t('tb_pb_not_blank'))}</button></span></td></tr>`;
  }).join('');
  const fixAll = notYet.length ? `<div class="tb-bladd"><button type="button" class="ui-btn ui-btn-sm ui-btn-primary" data-tb-fix-all>${esc(i18tn('tb_fix_all', notYet.length, { n: notYet.length }))}</button></div>` : '';
  const table = fieldRows || notRows ? `<table class="tb-olt is-tab"><tbody>${notRows}${fieldRows}</tbody></table>` : '';
  /* THE CHIPS ON TOP, AND THEY STAY (brief 2 Dec 2026, bug 22: "put the All / Fields / Not yet a field chips at the top,
     keep them visible while scrolling, and show the count of items needing action"): one sticky row before everything
     the tab lists, saying how many still need a decision */
  const owed = notYet.length + ((_tb.proposed || []).length);
  const top = chips ? `<div class="tb-blf-top">${chips}${owed ? `<span class="tb-blf-owed">${esc(i18tn('tb_bl_owed', owed, { n: owed }))}</span>` : ''}</div>` : '';
  return `${top}${first}${proposed}${chips || table ? `<p class="tb-small" style="margin-top:0">${esc(i18t('tb_bl_lead'))}</p>` : ''}${fixAll}${table || (proposed || first ? '' : tbAiHtml(i18t('tb_no_fields')))}
    <div class="tb-bladd"><button type="button" id="tb-addfield" class="ui-link">+ ${esc(i18t('tb_bl_add_hand'))}</button></div>`;
}
function tbScopeHtml() {
  const sec = _tb.focus != null ? tbSectionAt(_tb.focus) : null;
  if (!sec || !_tb.blocks.length || _tb.outline) return '<div id="tb-scope"></div>';
  /* THE SECTION CARD WENT (owner, 25 Oct 2026, "the builder should mirror the redline editing"): it
     stood over the chips and covered "Next: …"; the picker above names the section in hand and the
     ask box carries "This section", as the clause editor's does. Only the sections tagged for
     context stay here, as small chips. */
  const ctx = (_tb.ctx || []).map(k => tbSectionAt(k)).filter(Boolean);
  return `<div id="tb-scope">${ctx.length ? `<div class="tb-scope is-ctx">${ctx.map(c => `<span class="ctx">@ ${tbNoHead(c, esc(c.head))} — ${i18t('tb_for_context')} <button type="button" data-tb-unctx="${c.k}" title="${i18t('tb_untag')}" aria-label="${i18t('tb_untag')}" style="display:inline-flex;vertical-align:middle">${icon('x','w-3 h-3')}</button></span>`).join('')}</div>` : ''}</div>`;
}
function tbChipsRowHtml() {
  const chips = [];
  if (!_tb.blocks.length || _tb.outline) { /* "I'll write them myself" stands at the panel's foot with Add (tbOutlineFootHtml) */ }
  else {
    const sec = _tb.focus != null ? tbSectionAt(_tb.focus) : null;
    if (sec) {
      const txt = tbSectionText(sec); const lib = tbLibraryFor(sec.head);
      const th = tbThread(sec.k); const last = th[th.length - 1];
      if (last && last.receipt) { const nx = tbNextEmpty(sec.k); if (nx) chips.push([`data-tb-next="${nx.k}"`, i18t(tbPaperNo(nx) ? 'tb_next_sec' : 'tb_next_sec_un', { n: tbPaperNo(nx), head: esc(nx.head) }), 'next']); }
      /* ---- YOUR OWN WORDING, ON A SECTION THAT IS ALREADY WRITTEN
             (the build plan's upgrade 3, 18 Sep 2026) ----
         The `!txt` guard was the whole of the gap: Copilot would fill an empty
         section from the clause library and would not offer the same wording
         over one somebody had drafted freehand, which is the more useful half
         and the more common one. Everything the swap needs was already here —
         tbUseLibrary passes the section's own text as `before`, tbMarkedHtml
         draws the two against each other, and Apply is the one writer.
         IT IS STILL NEVER ONE PRESS. On a written section the card arrives as
         a marked-up proposal like every other, and the hover says so rather
         than the label changing: one act, one word for it.
         AND A VERB THAT CANNOT WORK IS NOT DRAWN — where the library's wording
         is already what the section says, there is nothing to propose. */
      if (lib && tbLibraryOffers(sec, lib))
        chips.push([`data-tb-lib="${sec.k}" title="${esc(i18t(txt ? 'tb_pb_lib_over' : 'tb_pb_no_read'))}"`,
          /* SHORT WORDS, ALL OF THEM SHOWN (owner, 14 Nov 2026: "The options should be shorter, firmer and not long names
             options. Also they should not disappear past the edge of the screen"): the new look says Use ours · Shorter ·
             Firmer · Mutual · Plainer, the standard's own name on the hover; the row wraps instead of scrolling away */
          (typeof window.newLookOn === 'function' && window.newLookOn()) ? i18t('tb_pb_use_ours_short') : i18t('tb_pb_use_ours', { name: esc(lib.name) })]);
      if (txt) ['shorter', 'firmer', 'mutual', 'plain'].forEach(c => chips.push([`data-tb-chip="${c}"`, i18t((c === 'mutual' || c === 'plain') && (typeof window.newLookOn === 'function' && window.newLookOn()) ? 'tb_chip_s_' + c : 'tb_chip_' + c)]));
      /* Skip this section stands in the foot with ‹ k of n › and Next section (tbFootHtml, as drawn 23 Nov 2026) */
    }
  }
  return `<div class="tb-chips" id="tb-chips">${chips.map(([attr, label, cls]) => `<button type="button" ${attr}${cls ? ` class="${cls}"` : ''}>${label}</button>`).join('')}</div>`;
}
/* THE TWO-ROW CARD's one builder (components.js), read where it is drawn;
   a page loaded without it (a test's one-file world) draws the bare parts */
const _tbJbCard = o => (typeof jamboCardHtml === 'function') ? jamboCardHtml(o) : `${o.field || ''}${o.ctx || ''}${o.send || ''}${o.tail || ''}`;
const _tbJbSend = (a, l, o = {}) => (typeof jamboSendHtml === 'function') ? jamboSendHtml(a, l, o) : `<button type="${o.submit ? 'submit' : 'button'}" ${a || ''} aria-label="${l}" title="${o.title || l}"></button>`;

function tbAskHtml() {
  const sec = _tb.focus != null ? tbSectionAt(_tb.focus) : null;
  const on = typeof copilotAvailable === 'function' && copilotAvailable();
  const opening = !_tb.blocks.length || !!_tb.outline;
  const ph = opening ? i18t('tb_pb_ph_brief') : tbScopeAll() ? (_tb.whole && _tb.whole.phase === 'asking' ? i18t('tb_w_ph_answer') : _tb.whole && _tb.whole.phase === 'ready' ? i18t('tb_w_ph_change') : i18t('tb_w_ph')) : !sec ? i18t('tb_ph_pick') : _tb.refine ? i18t('tb_ph_refine')
    : tbSectionText(sec) ? i18t('tb_ph_change') : _tb.walk ? i18t('tb_ph_answer') : i18t('tb_pb_ask_ph');
  const draft = tbScopeAll() ? (_tb.ask._all || '') : sec ? (_tb.ask[sec.k] || '') : (_tb.ask._ || '');
  /* ROUND 21 AS DRAWN: the box every Jambo panel carries — one line that
     grows, "Ask for anything, or type /" (the opening brief keeps its own
     question), the word Ask on its button, "/" the places (data-ca-slash,
     leaving through tbLeave so nothing typed is lost) */
  const ph2 = opening || _tb.refine || tbScopeAll() ? ph : i18t('jl_ph_any');
  /* CLAUSE N ⇄ CONTRACT (owner, 24 Nov 2026): the tag names the clause by the paper's number; pressed, the whole contract */
  const all = tbScopeAll();
  const tag = !opening && _tb.blocks.length ? `<div class="tb-tagline"><button type="button" class="tb-tag${all ? ' is-all' : ''}${!sec && !all ? ' is-off' : ''}" data-tb-scope aria-pressed="${all}" title="${esc(i18t(all ? 'tb_tag_to_clause' : 'tb_tag_to_contract'))}"><span class="w">${esc(tbScopeLabel())}</span><span class="sw" aria-hidden="true">⇄</span></button></div>` : '';
  /* THE TWO-ROW CARD (owner picked it, 20 Oct 2026): the one builder */
  return `<div class="tb-foot">${_tbJbCard({ id: 'tb-askrow', field: `<textarea id="tb-ask" rows="1" maxlength="${TB_ASK_MAX}" data-ca-slash placeholder="${esc(ph2)}" title="${esc(ph)}" aria-label="${i18t('tb_ask_label')}" ${on ? '' : 'disabled'}>${esc(draft)}</textarea>`,
    ctx: tag,
    send: _tbJbSend(`data-tb-send ${on ? '' : 'disabled'}`, i18t('int_ask'), { title: on ? i18t('int_ask') : i18t('tb_pb_nokey') }),
    tail: `<div class="tb-pick" id="tb-pick" hidden></div>` })}</div>`;
}
function tbFootHtml() {
  const secs = tbSections();
  if (!secs.length) return `<span>${i18t('tb_foot_none')}</span>`;
  const written = secs.filter(s => !tbSectionOwes(s)).length;
  const cov = tbCoverage(); const dev = cov ? cov.deviations : 0;
  const nx = tbNextEmpty(_tb.focus);
  const at = secs.findIndex(s => s.k === _tb.focus);
  /* THE EDITOR'S FOOT (‹ k of n ›), the written count kept on its title */
  return `<span class="tb-pg" title="${esc(i18t('tb_pb_covered', { n: written, m: secs.length }) + ' ' + i18t('tb_foot_written'))}"><button type="button" data-tb-step="-1" title="${i18t('tb_prev')}" aria-label="${i18t('tb_prev')}">‹</button><span>${i18t('tb_pg', { k: at < 0 ? '–' : at + 1, n: secs.length })}</span><button type="button" data-tb-step="1" title="${i18t('tb_next')}" aria-label="${i18t('tb_next')}">›</button></span>${dev ? `<span class="tb-pg-dev"><b>${dev}</b> ${i18tn('tb_foot_dev', dev, { n: dev })}</span>` : ''}<span class="sp"></span>
    ${(() => { const sec = _tb.focus != null ? tbSectionAt(_tb.focus) : null; return sec && _tb.walk && !tbSectionText(sec) && tbNextEmpty(sec.k) ? `<button type="button" class="tb-skipl" data-tb-skip>${i18t('tb_skip_sec')}</button>` : ''; })()}
    <button type="button" class="tb-walk${_tb.walk ? ' is-on' : ''}" data-tb-walk title="${esc(i18t('tb_walk_title'))}">${i18t('tb_walk')} · ${_tb.walk ? i18t('tb_on') : i18t('tb_off')}</button>
    <button type="button" class="ui-btn ui-btn-sm ui-btn-primary tb-nextbtn" data-tb-next="${nx ? nx.k : ''}" ${nx ? '' : 'disabled'}>${i18t('tb_next_section')}${icon('chevR')}</button>`;
}
/* ════ THE THREE-STEP SPINE WAS BUILT, MEASURED AND TAKEN OUT (18 Sep 2026)
   ═══ It was in the approved plan and the plan was wrong, which is what
   measuring is for. The builder never says what the job IS — wording, then
   blanks, then publish — and a strip of three steps would have said it. It
   cost the contract pixels instead:

     · drawn in the strip, the row wrapped and the first line of the wording
       fell from 184px to 222px;
     · pinned to one line with `flex-wrap:nowrap`, the row stopped wrapping
       and SAVE AND PUBLISH wrapped internally instead — 28px tall each
       became 43px — and the wording still sat at 199px.

   REFUSAL 3 says a change may not grow the distance from the top of the
   window to the first line of the agreement, and there is no width in that
   row to take it from: the strip already carries the back button, the draft
   chip, the dirty line, Save and Publish. Two further facts settle it —
   the rail's own tabs already carry Build / Playbook / BLANKS, and Publish is
   already a button twelve pixels away, so the spine was also a second door
   onto two acts that have one (refusal 5).

   IF IT COMES BACK it belongs in the RAIL, which has vertical room and
   already owns the tab that is step two. That is the owner's call, not a
   thing to force into a row that cannot hold it. The three keys
   tb_step_wording / tb_step_blanks / tb_step_publish are NOT left behind:
   they never shipped, so there is nothing to retire. */
/* ════ JAMBO'S PANEL BESIDE THE PAPER (round 21, "Paper first", scene b — the
   owner's "build all the gaps", 18 Oct 2026) ════
   The rail is Jambo's panel, as beside every list: at the window's right
   edge, his face on his tab, "Builder" for what it holds, "‹ Jambo" back to
   his own words (the Build tab with no section in hand), "›" folding it to a
   strip at the edge (its own remembered fold, TB_FOLD_KEY).
   Its tabs are Build · Outline · Playbook <met>/<total> · Blanks <n>; the
   Outline lists the sections with their blanks, what meets Our standards and
   what Jambo proposes on the paper. The ask box and its hint stand at the
   foot on every tab; a question asked from another tab is answered on Build. */
/* THE BUILDER KEEPS ITS OWN FOLD (check #1, 19 Oct 2026): sharing the list
   panel's key opened the builder folded after Our paper's panel was folded */
const TB_FOLD_KEY = 'hati.v1.tbFold';
let _tbFold = null;
function tbRailFolded() {
  if (_tbFold === null) { try { _tbFold = localStorage.getItem(TB_FOLD_KEY) === '1'; } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbRailFolded', _); _tbFold = false; } }
  return !!_tbFold;
}
function tbRailFold(on) {
  _tbFold = !!on;
  try { if (on) localStorage.setItem(TB_FOLD_KEY, '1'); else localStorage.removeItem(TB_FOLD_KEY); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbRailFold', _);}
  const page = document.getElementById('tb-page'); if (page) page.classList.toggle('is-railfold', !!on);
  tbPaintRail(); tbFitSplit();
}
function tbRailHtml() {
  const tab = _tb.tab || 'build';
  const cov = tbCoverage();
  const nb = _tb.fields.length + (_tb.proposed || []).length + ((_tb.cands && _tb.cands.rows) || []).length;
  const T = (id, label, n, cls) => `<button type="button" role="tab" data-tb-tab="${id}" aria-selected="${tab === id}" class="${tab === id ? 'is-on' : ''}">${label}${n ? `<span class="n${cls ? ' ' + cls : ''}">${n}</span>` : ''}</button>`;
  const face = n => (window.jamboFaceHtml ? jamboFaceHtml('hello', n, n > 22 ? 'tb-door-face' : 'pd-tab-face').replace('<img', '<img data-ink-exempt') : '&#10022;');
  const name = i18t('tb_copilot');
  const pb = cov && cov.total ? i18t('tb_pb_covered', { n: cov.met, m: cov.total }) : '';
  const nOl = _tb.blocks.length && !_tb.outline ? tbSections().length : 0;
  const nbW = tbWordingBlanks().filter(x => !_tb.fields.some(f => f.fieldKey === x.key) && !(_tb.proposed || []).some(q => q.key === x.key)).length;
  const showBack = tab !== 'build' || _tb.focus != null;
  return `<aside class="tb-rail tb-jl${tbRailFolded() ? ' is-folded' : ''}" id="tb-rail" aria-label="${esc(name)}">
    <button type="button" class="tb-door" data-tb-door aria-expanded="false" title="${esc(i18t('int_open_panel'))}" aria-label="${esc(i18t('int_open_panel'))}"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><use href="#i-left"/></svg><span class="tb-door-i">${face(28)}</span><span class="tb-door-w">${esc(name)}</span></button>
    <div class="jl-head tb-jh">
      <button type="button" class="pd-tab on jl-tab" data-tb-jambo title="${esc(name)}"><span class="pd-tab-i"><span class="pd-tab-g" aria-hidden="true">${face(20)}</span></span><span class="pd-tab-w">${esc(name)}</span></button>
      ${''/* ONE ROW, AS THE CLAUSE EDITOR'S (owner, 25 Oct 2026, "the approach should mirror how the redline
             editing is done"): ✦ Jambo, then the tabs at the row's end; no second row, no page word */}
      <span class="jl-sp"></span>
      <span class="tb-tabs" role="tablist">${T('build', i18t('tb_tab_build'))}${T('outline', i18t('tb_tab_outline'), nOl)}${T('playbook', i18t('tb_pb_playbook'), pb, cov && cov.met < cov.total ? 'r' : '')}${T('blanks', i18t('tb_tab_blanks'), nb + nbW)}</span>
      <button type="button" class="pd-back" data-tb-jambo title="${esc(i18t('pd_back_jambo'))}"${showBack ? '' : ' hidden'}><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><use href="#i-left"/></svg>${esc(name)}</button>
      <button type="button" class="ui-btn ui-btn-plain ui-btn-sm ui-btn-icon jl-fold" data-tb-fold aria-expanded="true" title="${esc(i18t('int_collapse_panel'))}" aria-label="${esc(i18t('int_collapse_panel'))}">${typeof icon === 'function' ? icon('chevR') : '›'}</button>
    </div>
    ${tab === 'build' && !tbScopeAll() ? tbSecPickHtml() + (_tb.focus != null && _tb.blocks.length && !_tb.outline ? tbProgHtml() : '') : ''}
    ${(tab === 'build' && !tbScopeAll()) || tab === 'playbook' ? `<div class="tb-disc"><b>✦</b><span>${i18t(tab === 'playbook' ? 'tb_pb_cover_foot' : 'tb_disc')}</span></div>` : ''}
    <div class="tb-lane" id="tb-lane">${tab === 'build' && tbScopeAll() ? tbWholeLaneHtml() : tab === 'build' ? tbBuildLaneHtml() : tab === 'outline' ? tbOutlineTabHtml(cov) : tab === 'playbook' ? tbPlaybookLaneHtml(cov) : tbBlanksLaneHtml()}</div>
    ${tab === 'build' && (!_tb.blocks.length || _tb.outline) ? tbOutlineFootHtml() : ''}
    ${tab === 'build' && !tbScopeAll() ? tbScopeHtml() + tbChipsRowHtml() + (tbSections().length ? `<div class="tb-railfoot" id="tb-railfoot">${tbFootHtml()}</div>` : '') : ''}
    ${tbAskHtml()}
  </aside>`;
}
/* ---- THE SECTION PICKER AND WHAT THE SECTION STANDS ON (owner, 25 Oct 2026: the
   builder works the way the clause editor does) ----
   The editor's clause picker ("● 4. Termination") is the builder's section
   picker; its grey card ("What moved · On your ladder · What you have settled
   for") is the builder's "What it must settle · Our standards · Your library".
   Choosing moves the section in hand (tbFocus) — the one writer of it. */
function tbSecPickHtml() {
  if (!_tb || !_tb.blocks.length || _tb.outline) return '';
  const secs = tbSections(); if (!secs.length) return '';
  const on = _tb.focus != null ? String(_tb.focus) : '';
  const opt = s => { const n = tbPaperNo(s); return `<option value="${s.k}"${String(s.k) === on ? ' selected' : ''}>${esc((n ? n + '. ' : '') + (s.head || i18t('tb_untitled')))}</option>`; };
  /* THE CLAUSE IN HAND IS NAMED, NOT CHOSEN AGAIN (owner, 14 Nov 2026, approved drawing): the new look draws the section's
     name in plain words with "‹ All clauses" back to the list, in place of the drop-down; with none in hand the list
     below is the chooser */
  if ((typeof window.newLookOn === 'function' && window.newLookOn())){
    if (!on) return '';
    const s = secs.find(x => String(x.k) === on); if (!s) return '';
    const n = tbPaperNo(s);
    return `<div class="tb-secpick is-named"><button type="button" class="tb-allsecs" data-tb-allsecs>${esc(i18t('tb_all_secs'))}</button><b class="tb-secname">${esc((n ? n + '. ' : '') + (s.head || i18t('tb_untitled')))}</b><span class="sp"></span>${tbSecBadge(s)}</div>`;
  }
  return `<div class="tb-secpick"><select id="tb-secpick" data-tb-secpick aria-label="${esc(i18t('tb_pick_sec'))}">${on ? '' : `<option value="" selected>${esc(i18t('tb_pick_sec'))}</option>`}${secs.map(opt).join('')}</select></div>`;
}
function tbCtxHtml(sec) {
  if (!sec) return '';
  const settle = (_tb.intent && _tb.intent[sec.k]) || '';
  const std = tbStandardFor(sec.head) || '';
  const lib = tbLibraryFor(sec.head);
  const row = (k, v, none) => `<dt>${esc(i18t(k))}</dt><dd${v ? '' : ' class="e"'}>${esc(v || i18t(none))}</dd>`;
  return `<dl class="tb-ctx">${row('tb_ctx_settle', settle, 'tb_ctx_settle_none')}${row('tb_ctx_std', std, 'tb_ctx_std_none')}${row('tb_ctx_lib', lib ? lib.name : '', 'tb_ctx_lib_none')}</dl>`;
}
/* ---- THE OUTLINE, A TAB OF HIS PANEL (round 21 as drawn) ----
   Every section in paper order — its number as the paper prints it ("·" for
   the unnumbered first), "N blanks" where it asks something, ✓ where it meets
   one of Our standards — then each standard Jambo proposes on the paper
   ("+ Confidentiality · proposed"); then what the blanks ask of whoever drafts
   from it, and how many of Our standards it meets. A row lands on its section
   (landOn); nothing here writes. */
function tbBlankKeys(sec) {
  const bs = (_tb && _tb.blocks) || []; const seen = new Set();
  [sec.headIndex, ...sec.body].forEach(i => String((bs[i] && bs[i].content) || '').replace(/\{\{([a-z0-9_]+)\}\}/gi, (m, k) => { seen.add(k); return m; }));
  return [...seen];
}
function tbOutlineNo(sec, i) {
  const b = _tb.blocks[sec.headIndex];
  if (i === 0) return '·';
  if (tbRich(b) || ((typeof tplFormHeadingNumbered === 'function') && tplFormHeadingNumbered(b && b.content))) return '';
  return String(i);
}
/* the chips over a tab's table: each with its count, a choice with no rows not drawn (A DEAD BUTTON…) */
function tbChipRowHtml(attr, cur, list) {
  return `<div class="tb-chiprow">${list.filter(([k, , n]) => k === 'all' || n > 0).map(([k, label, n]) =>
    `<button type="button" class="tb-chip${cur === k ? ' is-on' : ''}" ${attr}="${k}">${esc(label)} <b>${n}</b></button>`).join('')}</div>`;
}
function tbOlFilter(k) { if (!_tb) return; _tb.olF = k; tbPaintRail({ keep: true }); }
function tbOutlineTabHtml(cov) {
  const secs = tbSections();
  if (!secs.length) return tbAiHtml(i18t('tb_ol_none'));
  /* AS DRAWN (23 Nov 2026): chips with their counts — All · To write · Written · Skipped — over ONE calm table: § as the
     paper prints it, the name, a soft status badge; the chosen row quotes its first words. A row lands on its section
     (as before); a proposed position lands on Jambo's card on the paper; a skipped one has its way back in its row. */
  const props = tbProposals(cov);
  const skipped = cov && cov.total ? tbSkippedOf().filter(c => (cov.rows || []).some(r => r.category === c && r.state === 'open')) : [];
  const owes = secs.filter(x => tbSectionOwes(x)).length;
  const f = ['all', 'todo', 'done', 'skip'].includes(_tb.olF) ? _tb.olF : 'all';
  const chips = tbChipRowHtml('data-tb-olf', f, [['all', i18t('tb_ol_all'), secs.length], ['todo', i18t('tb_st_towrite'), owes], ['done', i18t('tb_st_written'), secs.length - owes], ['skip', i18t('tb_st_skipped'), skipped.length]]);
  const rows = [];
  secs.forEach((x, i) => {
    const owe = tbSectionOwes(x);
    if ((f === 'todo' && !owe) || (f === 'done' && owe) || f === 'skip') return;
    const q = x.k === _tb.focus ? tbSecQuote(x) : '';
    rows.push({ head: x.headIndex, html: `<tr class="${x.k === _tb.focus ? 'is-sel' : ''}" data-tb-ol="${x.k}"><td class="tb-olt-n">${esc(tbOutlineNo(x, i))}</td><td><span class="tb-olt-hh">${esc(x.head || i18t('tb_untitled'))}</span>${q ? `<span class="tb-olt-i">${esc(q)}</span>` : ''}</td><td class="tb-olt-s">${tbSecBadge(x, cov)}</td></tr>` });
  });
  /* the proposed rows stand where the paper draws them (tbProposalSpot) */
  if (f === 'all' && props.length) {
    const spot = tbProposalSpot();
    let at = spot < 0 ? rows.length : rows.findIndex(r => r.head === spot); if (at < 0) at = rows.length;
    rows.splice(at, 0, ...props.map(r => ({ html: `<tr class="is-prop" data-tb-ol-prop="${esc(r.category)}"><td class="tb-olt-n">+</td><td><span class="tb-olt-hh">${esc(r.category)}</span></td><td class="tb-olt-s">${tbBadgeHtml('violet', i18t('tb_ol_proposed'))}</td></tr>` })));
  }
  if (f === 'skip') skipped.forEach(c => rows.push({ html: `<tr><td class="tb-olt-n">–</td><td><span class="tb-olt-hh">${esc(c)}</span> <button type="button" class="ui-link" data-tb-unskip="${esc(c)}">${esc(i18t('tb_ol_unskip'))}</button></td><td class="tb-olt-s">${tbBadgeHtml('gray', i18t('tb_st_skipped'))}</td></tr>` }));
  const nb = _tb.fields.length;
  const line = `<p class="tb-ol-line"><span class="q">${esc(i18t('tb_tab_blanks'))}</span> ${esc(i18t('tb_ol_line_blanks', { n: nb }))}${cov && cov.total ? `<span class="q">${esc(i18t('tb_pb_playbook'))}</span> ${esc(i18t('tb_ol_line_pb', { met: cov.met, n: cov.total }))}` : ''}</p>`;
  return `${chips}<table class="tb-olt is-tab"><thead><tr><th>§</th><th>${esc(i18t('tb_ol_sec'))}</th><th class="r">${esc(i18t('tb_ol_status'))}</th></tr></thead><tbody>${rows.map(r => r.html).join('')}</tbody></table>${line}`;
}
/* ---- JAMBO PROPOSES, ON THE PAPER (round 21: "Jambo proposes ·
   Confidentiality · Add · Skip · Our standard: …") ----
   The standards this template does not carry yet (tbMissingStandards, less
   what the reader skipped for THIS template), each drawn where Add will put
   it — before the signatures, as tbAddStandard places it. Add puts our own
   wording in (the clause library's, free; tbAddStandard → tbAddBlock, the one
   push); Skip takes the proposal away and Jambo does not propose it again
   for this template. Never added without a press. */
/* A SKIP IS KEPT ON THE TEMPLATE (check #1, 19 Oct 2026; it was this
   browser's alone): PUT /api/templates/:id/skipped, read back as the
   template's `skippedStandards`. The proposal leaves at once; a refused save
   puts it back and says so. */
function tbSkippedOf() {
  const t = _tb && _tb.template;
  return t && Array.isArray(t.skippedStandards) ? t.skippedStandards.map(String) : [];
}
async function tbSkip(category, opts) {
  if (!_tb) return;
  const undo = !!(opts && opts.undo);
  const t = _tb.template || (_tb.template = {});
  const was = tbSkippedOf();
  const d = (_tb.decided = _tb.decided || { kept: [], left: [], neg: [] });
  if (undo) d.left = d.left.filter(x => x !== category); else d.left.push(category);
  t.skippedStandards = undo ? was.filter(x => x !== category) : Array.from(new Set([...was, category]));
  try {
    const r = await api(`templates/${_tb.tid}/skipped`, 'PUT', undo ? { category, undo: true } : { category }, { quiet: true });
    if (r && Array.isArray(r.skippedStandards)) t.skippedStandards = r.skippedStandards;
  } catch (e) {
    t.skippedStandards = was;
    d.left = undo ? Array.from(new Set([...d.left, category])) : d.left.filter(x => x !== category);
    toast(e.message, 'err'); tbPaintPaper(); tbPaintRail({ keep: true });
  }
}
function tbProposals(cov) {
  if (!_tb || !_tb.blocks.length || _tb.outline) return [];
  const skipped = tbSkippedOf();
  return tbMissingStandards(cov || tbCoverage()).filter(r => !skipped.includes(r.category));
}
function tbProposalHtml(r) {
  const lib = tbLibraryFor(r.category);
  const said = (lib && lib.entry && lib.entry.guidance) ? String(lib.entry.guidance) : (r.note || (lib ? lib.name : ''));
  const face = window.jamboFaceHtml ? jamboFaceHtml('hello', 18, 'tb-prop-face').replace('<img', '<img data-ink-exempt') : '';
  return `<div class="tb-prop" data-tb-prop="${esc(r.category)}" contenteditable="false" data-not-wording>
    <div class="tb-prop-h">${face}<b>${esc(i18t('tb_prop_h', { s: r.category }))}</b><span class="tb-prop-sp"></span>
      <button type="button" class="ui-btn ui-btn-primary ui-btn-sm" data-tb-prop-add="${esc(r.category)}" title="${esc(i18t(lib ? 'tb_prop_add_t' : 'tb_prop_add_t_none'))}">${esc(i18t('tb_prop_add'))}</button>
      <button type="button" class="ui-btn ui-btn-sm" data-tb-prop-skip="${esc(r.category)}" title="${esc(i18t('tb_prop_skip_t'))}">${esc(i18t('tb_prop_skip'))}</button></div>
    ${said ? `<p>${esc(i18t('tb_prop_std', { s: said.replace(/\s*\.$/, '') }))}</p>` : ''}
  </div>`;
}
/* The marks under the builder's sections: the same reading as Our paper's
   book (tbCoverage → tbMarksOf), and where this template has contracts
   drawn from it, where they came back changed (the book's tally). */
function tbMarksAll(cov) {
  const secs = tbSections();
  let changed = [];
  try { if (typeof tplPfStats === 'function' && _tb && _tb.tid) changed = tplPfStats({ kind: 'company', id: _tb.tid }).byCat || []; } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbMarksAll', _); changed = []; }
  const r = tbMarksOf(secs.map(s => ({ head: s.head, text: tbSectionText(s), s })), cov, changed);
  const by = new Map(); secs.forEach((s, i) => by.set(s.k, r.marks[i] || []));
  return by;
}
function tbMarksRepaint() {
  if (!_tb) return;
  const by = tbMarksAll(tbCoverage());
  document.querySelectorAll('#tb-paper [data-tb-sec]').forEach(el => {
    const k = Number(el.getAttribute('data-tb-sec'));
    const old = el.querySelector(':scope > .tpl-mks'); const html = tbMarksHtml(by.get(k));
    if (old) old.remove();
    if (html) el.insertAdjacentHTML('beforeend', html);
  });
}

/* ════════ THE NAME, THE CATEGORY AND THE STREAM, AT THE TOP (24 Sep 2026) ════════
   Young's decision 5 on "One Door to Standards": whichever door a template
   came through, what it is called and where it is filed sit at the top of the
   builder — filled in from what HaTi already knows, changeable at any time.
   Every chip is a door onto the Template details box the template's own page
   already opens (tplLibMetaModal), with the caret on the field pressed: ONE
   box, two ways in, so the name, the category and the stream keep one writer.

   A STREAM NOBODY CHOSE IS SAID, NEVER GUESSED: the chip draws "choose" on a
   dashed amber edge — work owed, which is what amber means on this page — and
   the question Publish asks names it with its own door.

   THE ROW MAY NOT GROW (the 18 Sep spine note above tbRailHtml is the measurement): a
   strip that wraps pushes the wording down, and so does a button that wraps
   inside itself. So the strip is ONE line, the two acts never wrap, and what
   gives is WORDS — the name and each chip's value elide, the whole of each on
   its hover. */
function tbHeadFacts() {
  const t = (_tb && _tb.template) || {};
  const category = t.category || 'other';
  const f = t.folder && typeof FOLDERS !== 'undefined' ? FOLDERS[t.folder] : null;
  return {
    name: t.name || '', category,
    categoryName: (typeof tplCategoryName === 'function' ? tplCategoryName(category) : '') || category,
    folder: t.folder || '', streamName: t.folder ? ((f && f.name) || t.folder) : '', color: (f && f.color) || '',
  };
}
function tbHeadHtml() {
  const h = tbHeadFacts();
  const caret = icon('chevD', 'tb-fchip-c');
  const chip = (what, key, val, sw, whole) => `<button type="button" class="tb-fchip${val ? '' : ' empty'}" data-tb-meta="${what}"
      title="${esc(val ? i18t('tb_h_chip_title', { k: key, v: whole || val }) : i18t('tb_h_stream_none'))}"><span class="k">${esc(key)}</span>${sw || ''}<span class="v">${esc(val || i18t('tb_h_choose'))}</span>${caret}</button>`;
  /* THE TOP BAR, LEGORA + STRIPE (owner's pick, 24 Nov 2026): ONE ROW — the name on one line with ONE small grey line
     under it (the draft and where it is kept: the one slot, #tb-dirtyslot), a thin divider, then Category and Stream as
     quiet words (an unchosen stream an amber dot), the three acts even on the right */
  return `<span class="tb-hname"><button type="button" class="tb-tname" data-tb-meta="name" title="${esc(i18t('tb_h_rename', { name: h.name }))}"><span class="v">${esc(h.name)}</span></button>`
    + `<span class="tb-hsub"><span class="tb-chipv">${i18t('tb_v_draft', { n: _tb.versionNumber })}</span><span id="tb-dirtyslot" class="tb-hdirty">${tbDirtyHtml()}</span></span></span>`
    + `<span class="tb-hdiv" aria-hidden="true"></span>`
    + chip('category', i18t('tb_h_category'), h.categoryName)
    /* the stream's short name, as Our paper's book says it ("Sales"); its
       whole name on the hover (check #2, 19 Oct 2026) */
    + chip('stream', i18t('tb_h_stream'), typeof window.tplShortStream === 'function' ? window.tplShortStream(h.streamName) : h.streamName, '', h.streamName);
}
function tbPaintHead() { const el = document.getElementById('tb-head'); if (el && _tb) el.innerHTML = tbHeadHtml(); }
/* THE DOOR. The box saves through the template's own PATCH; what comes back
   is the template, so the head repaints from the SERVER'S answer — never from
   what was typed. The paper's title is the name too, so a rename repaints it. */
function tbMetaOpen(focus) {
  if (!_tb || typeof tplLibMetaModal !== 'function') return;
  const tid = _tb.tid;
  tplLibMetaModal(_tb.template, {
    focus,
    onSaved: t => {
      if (!_tb || _tb.tid !== tid || !t) return;
      const renamed = t.name !== (_tb.template && _tb.template.name);
      _tb.template = t;
      tbPaintHead();
      if (renamed) tbPaintPaper();
    },
  });
}

/* ════════ PUBLISH ASKS ONCE, AND NAMES WHAT IS STILL OPEN (24 Sep 2026) ════════
   Decision 2 of "One Door to Standards": publishing while something is open
   ASKS once — the way the builder already treats a difference from Our
   standards, recorded and never blocking — and every item it names is a door
   straight to it. Nothing open, no question: Publish goes on as it always did.

   tbOpenItems is the ONE reading of "what is still open". It spends nothing,
   writes nothing and borrows every figure from a reading the rail already
   draws — tbSections, tbCoverage, the suggestions held for this sitting — so
   the question cannot disagree with the tab twelve pixels away. The order is
   the work's: where it is filed, what is unwritten, the blanks Copilot
   suggested, then the standards. A difference somebody chose to KEEP is still
   said, as a fact (grey), because publishing is where it stops being a draft. */
/* THE PARTIES' NAMES ARE THE PAPER'S OWN (user testing, 2 Dec 2026: "three different names were used for the same
   party"): the names the template defines ("the Customer", "the Pool Operator") are said to Jambo with every draft, and
   any other party word in the wording is a check before publishing (clashcheck.js, kind names) */
function tbDefinedNames() {
  const text = (_tb && _tb.blocks || []).map(b => String((b && b.content) || '')).join('\n');
  /* the PARTIES' names only, never another defined term ("Season Fee"; MK-527 fix 7) */
  return (typeof clashPartyNames === 'function') ? clashPartyNames(text) : (typeof clashDefinedNames === 'function') ? clashDefinedNames(text) : [];
}
/* THE ROLE WORDS FOR A PAPER THAT DEFINES NONE YET (owner, 3 Dec 2026, MK-527 fix 2: "the Pool Operator" from another
   contract leaked into the snow Fees clause): the pair the kind of paper uses — a lease Landlord and Tenant, a licence
   Licensor and Licensee, everything else Customer (who pays) and Supplier (who is paid) — never a word from elsewhere */
function tbRoleWords() {
  const d = tbDefinedNames(); if (d.length >= 2) return d;
  const name = String((_tb && _tb.template && _tb.template.name) || (_tb && _tb.facts && _tb.facts.F && _tb.facts.F.title) || '');
  if (/\b(?:lease|tenancy|hyresavtal)\b/i.test(name)) return ['Landlord', 'Tenant'];
  if (/\b(?:licen[cs]e|licensing)\b/i.test(name)) return ['Licensor', 'Licensee'];
  if (/\b(?:employment|anställning)\b/i.test(name)) return ['Employer', 'Employee'];
  if (/\b(?:nda|non-disclosure|confidentiality|sekretess)\b/i.test(name)) return [];
  return ['Customer', 'Supplier'];
}
/* the facts checked in the pop-up, said to the writer ('' when this sitting has none) */
function tbFactsSay() { return (_tb && _tb.facts && typeof factsSentence === 'function') ? factsSentence(_tb.facts) : ''; }
function tbPartyNamesSay() {
  const d = tbDefinedNames();
  if (d.length) return `\n\nCall the parties only by the names this template defines: ${d.map(n => '"' + n + '"').join(', ')}. Never use any other word for them (such as Supplier, buyer or seller) unless it is one of these.`;
  const r = tbRoleWords(); if (r.length < 2) return '';
  return `\n\nCall the parties only "the ${r[0]}" and "the ${r[1]}"${r[0] === 'Customer' ? ' (the Customer pays, the Supplier is paid)' : ''}. Never use any other word for them (no Buyer, Seller, Operator or any name from another contract).`;
}
/* the wording checks over this template's sections (one reader with the Send screen's: wordingClashes) */
function tbClashes() {
  if (!_tb || typeof wordingClashes !== 'function') return [];
  const ours = [];
  try { if (window.ORG_BRANDING && ORG_BRANDING.companyName) ours.push(ORG_BRANDING.companyName); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbClashes (1)', _); /* none */ }
  try { if (typeof window.FIRST_PARTY === 'string') ours.push(window.FIRST_PARTY); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbClashes (2)', _); /* none */ }
  /* the deal's own currency where the facts name one (a SEK snow contract is not "in SEK, but your company works in
     KES"), else the company's */
  const fv = _tb.facts && ((_tb.facts.F && _tb.facts.F.value) || _tb.facts.value);
  const dealCur = fv && /^[A-Z]{3}$/i.test(String(fv.cur || '')) ? String(fv.cur).toUpperCase() : '';
  return wordingClashes(tbSections().map(x => ({ head: x.head, text: tbSectionText(x), k: x.k })), { template: true, ours, currency: dealCur || (typeof jxCurrency === 'function' ? jxCurrency() : '') });
}
/* A COMPANY'S NAME BECOMES THE COUNTERPARTY'S BLANK (#13): every place it stands, through the one blank rule */
function tbCompanyToBlank(name) {
  const n = String(name || ''); if (!n || !_tb) return 0;
  const re = new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
  let hits = 0;
  /* A HEADING TAKES THE WORD, NEVER THE MARKER (brief 2 Dec 2026, bug 13: "Make it a blank in a heading shows raw code:
     {{counterparty}} Responsibility"): a heading is printed as it is written, so it names the other company by the word
     "Counterparty"; the wording under it takes the blank */
  _tb.blocks.forEach(b => { const was = String(b.content || '');
    const now = was.replace(re, () => { hits++; return b.blockType === 'heading' ? i18t('tb_cp_word') : '{{counterparty}}'; }); if (now !== was) b.content = now; });
  if (hits) { tbMarkersAdopt(); tbTouch(); }
  return hits;
}
/* "USE THE DEFINED NAME EVERYWHERE" (brief 2 Dec 2026, bug 17: "the library payment clause says the Buyer in templates
   that use Customer"): each party word the paper never defined is mapped to the ONE defined name on the same side of the
   money (TPL_PAYER_RE / TPL_PAYEE_RE) — a word with no such single name is left for a person; returns the map */
function tbNamesMap(f) {
  const defined = (f && f.defined) || [], used = (f && f.used) || [], out = {};
  const side = w => (window.TPL_PAYER_RE && window.TPL_PAYER_RE.test(w)) ? 'payer' : (window.TPL_PAYEE_RE && window.TPL_PAYEE_RE.test(w)) ? 'payee' : '';
  used.forEach(w => { const s = side(w); if (!s) return; const same = defined.filter(d => side(d) === s); if (same.length === 1) out[w] = same[0]; });
  return out;
}
function tbNamesUseDefined(f) {
  const map = tbNamesMap(f); let hits = 0;
  Object.entries(map).forEach(([w, d]) => {
    const re = new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
    _tb.blocks.forEach(b => { const was = String(b.content || ''); const now = was.replace(re, () => { hits++; return d; }); if (now !== was) b.content = now; });
  });
  if (hits) tbTouch();
  return hits;
}
/* the fix's words when the names finding has one: Use “Customer” everywhere */
function tbNamesFixWords(it) {
  if (!it || it.kind !== 'clash' || !it.f || it.f.kind !== 'names') return null;
  const m = tbNamesMap(it.f), names = [...new Set(Object.values(m))];
  return names.length ? { name: names.join('” / “') } : null;
}
function tbOpenItems() {
  if (!_tb) return [];
  const out = [];
  if (!(_tb.template && _tb.template.folder)) out.push({ kind: 'stream', tone: 'amb' });
  const empty = tbSections().filter(s => tbSectionOwes(s));
  if (empty.length) out.push({ kind: 'empty', tone: 'amb', n: empty.length, k: empty[0].k, head: empty[0].head || '' });
  const C = _tb.cands;
  if (C && !C.busy && C.rows.length) out.push({ kind: 'cands', tone: 'amb', n: C.rows.length });
  /* a blank the wording carries that is no field asks nobody (the Blanks tab's "Not yet a field", 23 Nov 2026) */
  const nf = tbWordingBlanks().filter(x => !_tb.fields.some(f => f.fieldKey === x.key) && !(_tb.proposed || []).some(q => q.key === x.key)).length;
  if (nf) out.push({ kind: 'blanks', tone: 'amb', n: nf });
  const cov = tbCoverage();
  if (cov) {
    const D = _tb.decided || {};
    cov.rows.filter(r => r.state === 'dev' && r.where).forEach(r => {
      const kept = (D.kept || []).includes(r.category);
      out.push({ kind: 'dev', tone: kept ? 'gry' : 'amb', kept, k: r.where.k, head: r.where.head || r.category });
    });
    const miss = tbMissingStandards(cov).map(r => r.category);
    if (miss.length) out.push({ kind: 'missing', tone: 'amb', n: miss.length, list: miss });
  }
  /* WORDING THAT CONTRADICTS ITSELF (user testing, 2 Dec 2026): each finding a line, its section one press away */
  tbClashes().forEach(f => out.push({ kind: 'clash', tone: 'amb', f, k: f.k }));
  /* A TITLE AND A PLACE TO SIGN, SAID BEFORE PUBLISHING (brief 2 Dec 2026, bug 14: "the warning appears only after
     publishing"): no signature block BLOCKS (owner, 2 Dec 2026: "Block it"), with Add signature block in its row; no
     title at the top is said, with Add the title */
  if (!_tb.blocks.some(b => b.blockType === 'signature_block') && !_tb.fields.some(f => f.fieldType === 'signature_name_title'))
    out.unshift({ kind: 'sig', tone: 'red', blocks: true });
  if (!tbHasTitle()) out.unshift({ kind: 'title', tone: 'amb' });
  /* A [BRACKETED] GAP LEFT AS TEXT BLOCKS PUBLISHING (owner, 3 Dec 2026, MK-527 fix 3): counted, with Make them fields
     in its row; the server's publish refuses it too */
  const gaps = tbPlainGaps();
  if (gaps) out.unshift({ kind: 'gaps', tone: 'red', blocks: true, n: gaps });
  /* TWO PLACES TO SIGN (brief 2 Dec 2026, bug 16: the Warehousing template had two signature blocks): said, Show goes to
     the second */
  const sigs = _tb.blocks.map((b, i) => b.blockType === 'signature_block' ? i : -1).filter(i => i >= 0);
  if (sigs.length > 1) out.push({ kind: 'sig2', tone: 'amb', n: sigs.length, at: sigs[1] });
  /* THE PRICE IS WRITTEN FOR THE PERIOD THE FACTS SAY (owner, 3 Dec 2026): "SEK 600,000 per season" never a price per year */
  const pc = _tb.facts && typeof factsPriceClash === 'function' ? factsPriceClash(_tb.facts, tbSections().map(x => ({ head: x.head, text: tbSectionText(x), k: x.k }))) : null;
  if (pc) out.push({ kind: 'price', tone: 'amb', ...pc });
  return out;
}
/* the paper's title is its first heading (templateFormDocHtml prints it as the h1): a title only when it reads as one —
   the template's own name, or the words an agreement is called by — never a clause heading such as "Parties" */
const TB_TITLE_RE = /\b(agreement|contract|terms|memorandum|deed|lease|licen[cs]e|addendum|amendment|order|policy|undertaking|letter|avtal|kontrakt|villkor|överenskommelse)\b/i;
/* the paper HAS a title when its first heading reads as one (as before); it is taken out of the sections only where
   tbTitleIndex says it stands alone as the title */
function tbHasTitle() { return tbTitleIndex(_tb.blocks || [], { alone: true }) >= 0; }
/* where the title stands: the first block (after the branding) when it is a heading that reads as a title, carries no
   clause number, and is not the paper's only heading (a one-heading paper's heading is its one section; an opening
   paragraph under the title — "This agreement is made between…" — is the title's preamble) — -1 where it has none */
function tbTitleIndex(bs, o) {
  const L = bs || [], i = L.findIndex(b => b && b.blockType !== 'branding');
  const first = L[i]; if (!first || first.blockType !== 'heading') return -1;
  const rest = L.slice(i + 1).filter(b => b && b.blockType !== 'branding');
  if (!(o && o.alone) && rest.length && !rest.some(b => b.blockType === 'heading') && rest[0].blockType !== 'signature_block') return -1;
  const t = String(tbRich(first) ? tbRichInner(first.content) : first.content || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^(?:§\s*)?\d+(?:\.\d+)*\.?\s/.test(t)) return -1;
  const name = String((_tb && _tb.template && _tb.template.name) || '').trim().toLowerCase();
  return t && (TB_TITLE_RE.test(t) || (name && t.toLowerCase() === name)) ? i : -1;
}
/* the two fixes: the title goes on top (the template's name), the signature block at the end */
function tbFixTitle(o = {}) {
  const name = String((_tb.template && _tb.template.name) || '').trim() || i18t('tb_untitled');
  const b = { blockType: 'heading', content: name, _k: ++_tb.seq };
  const at = _tb.blocks.findIndex(x => x.blockType !== 'branding');
  _tb.blocks.splice(at < 0 ? _tb.blocks.length : at, 0, b);
  tbTouch(); if (!o.quiet) tbPaint();
}
function tbFixSig() { tbAddBlock('signature_block'); tbPaint(); }
const TB_PQ_NAMED = 3;   /* missing clauses named in the row before "…" — the rest are on the Playbook tab */
function tbOpenItemLine(it) {
  if (it.kind === 'sig') return i18t('tb_pq_sig');
  if (it.kind === 'gaps') return i18tn('tb_pq_gaps', it.n, { n: it.n });
  if (it.kind === 'title') return i18t('tb_pq_title_missing');
  if (it.kind === 'sig2') return i18t('tb_pq_sig2', { n: it.n });
  if (it.kind === 'stream') return i18t('tb_pq_stream');
  if (it.kind === 'empty') return it.n === 1 ? i18t('tb_pq_empty_one', { head: it.head || i18t('tb_untitled') }) : i18t('tb_pq_empty_other', { n: it.n, head: it.head || i18t('tb_untitled') });
  if (it.kind === 'cands') return i18tn('tb_pq_cands', it.n, { n: it.n });
  if (it.kind === 'blanks') return i18tn('tb_pq_blanks', it.n, { n: it.n });
  if (it.kind === 'dev') return i18t(it.kept ? 'tb_pq_dev_kept' : 'tb_pq_dev', { head: it.head });
  if (it.kind === 'missing') return i18tn('tb_pq_missing', it.n, { n: it.n, list: it.list.slice(0, TB_PQ_NAMED).join(', ') + (it.n > TB_PQ_NAMED ? '…' : '') });
  if (it.kind === 'clash') return (typeof clashSay === 'function') ? clashSay(it.f) : '';
  if (it.kind === 'price') return (typeof factsPriceSay === 'function') ? factsPriceSay(it) : '';
  return '';
}
/* ════ PUBLISH IS ONE POP-UP IN THREE STEPS (owner: "Build as drawn", 23 Nov 2026; replaces three separate pop-ups) ════
   Check · How it looks · On the shelf, the one Legora pop-up (lgpHtml, lines, no boxes). CHECK says the whole check:
   each open thing a line with its own way forward in the row (tbOpenItems, the ONE reading), what is fine in green;
   Publish anyway still publishes with things open (nothing here blocks). HOW IT LOOKS is the 14 Nov choice, unchanged,
   with Back to the check. ON THE SHELF says it went, a short timeline, then Draft a contract from it. */
function tbPubLines(items) {
  const h = tbHeadFacts(), secs = tbSections(), cov = tbCoverage();
  const line = (tone, words, act) => `<div class="tb-del-l"><i style="background:var(--st-${tone}-dot)"></i><span>${esc(words)}</span>${act || ''}</div>`;
  const out = items.map((it, i) => line(it.tone === 'gry' ? 'gray' : it.tone === 'red' ? 'ruby' : 'amber', tbOpenItemLine(it),
    `<span class="sp"></span><button type="button" class="ui-link tb-pq-go" data-tb-pq="${i}">${esc(tbNamesFixWords(it) ? i18t('tb_pq_use_names', tbNamesFixWords(it)) : i18t(it.kind === 'sig' ? 'tb_pq_add_sig' : it.kind === 'gaps' ? 'tb_pq_make_fields' : it.kind === 'title' ? 'tb_pq_add_title' : it.kind === 'stream' ? 'tb_pq_choose' : (it.kind === 'clash' && it.f.kind === 'company') ? 'tb_pq_blank_it' : 'tb_pq_show'))}</button>`));
  const has = k => items.some(it => it.kind === k);
  if (!has('stream') && h.streamName) out.push(line('green', i18t('tb_pq_ok_stream', { name: h.streamName })));
  if (!has('empty') && secs.length) out.push(line('green', i18t('tb_pq_ok_written')));
  if (cov && cov.total && !has('dev') && !has('missing')) out.push(line('green', i18t('tb_pq_ok_pb', { met: cov.met, n: cov.total })));
  if (!has('blanks') && !has('cands')) out.push(line('green', _tb.fields.length ? i18t('tb_pq_ok_blanks', { n: _tb.fields.length }) : i18t('tb_pq_ok_noblanks')));
  return `<div class="tb-del-ls">${out.join('')}</div>`;
}
function tbPublishAskHtml(items) {
  const h = tbHeadFacts();
  return lgpHtml(tbPubOpts(1, { items, name: h.name }));
}
/* what the server refused at Publish, grouped as one list at the top of the check (bug 21); Show goes to the Blanks tab,
   where every field the server asks about is answered */
function tbPubRefusedHtml(list) {
  const L = Array.isArray(list) ? list : []; if (!L.length) return '';
  return `<div class="tb-del-ls tb-pub-refused" role="alert"><p class="lgp-sub" style="margin:0 0 var(--s-2);color:var(--danger)">${esc(i18tn('tb_pub_refused', L.length, { n: L.length }))}</p>`
    + L.map(x => `<div class="tb-del-l"><i style="background:var(--danger)"></i><span>${esc(x)}</span><span class="sp"></span><button type="button" class="ui-link" data-tb-pq-refused>${esc(i18t('tb_pq_show'))}</button></div>`).join('') + `</div>`;
}
function tbPubNames() { return [i18t('tb_ps_check'), i18t('tb_ps_look'), i18t('tb_ps_shelf')]; }
function tbPubOpts(step, st) {
  const steps = { names: tbPubNames(), at: step };
  if (step === 1) return { id: 'tb-pub', steps, title: i18t('tb_pq_title', { name: st.name, n: _tb.versionNumber }),
    sub: st.items.length ? i18tn('tb_pq_lead', st.items.length, { n: st.items.length }) : i18t('tb_pq_lead_none'),
    /* a check that BLOCKS (no signature block) leaves Publish anyway grey with its reason (bug 14, "Block it") */
    html: tbPubRefusedHtml(st.refused) + tbPubLines(st.items), primary: { label: st.items.length ? i18t('tb_pq_go') : i18t('of_next'),
      attr: st.items.some(x => x.blocks) ? `id="tb-pq-go" disabled aria-disabled="true" title="${esc(i18t(st.items.find(x => x.blocks).kind === 'gaps' ? 'tb_pq_gaps_blocks' : 'tb_pq_sig_blocks'))}"` : 'id="tb-pq-go"' },
    cancelAttr: 'id="tb-pq-keep"', cancelLabel: i18t('tb_pq_keep') };
  if (step === 2) {
    const has = !!(st.org && st.org.designId), v = _tb.versionNumber;
    const row = (k, t, d, on, dead) => `<label class="lgp-tick is-radio${dead ? ' is-off' : ''}"${dead ? ' style="cursor:not-allowed"' : ''}>
      <input type="radio" name="tb-look" value="${k}"${on ? ' checked' : ''}${dead ? ' disabled' : ''}>
      <span class="lgp-tl">${esc(t)}<span class="lgp-tsub">${esc(d)}</span></span></label>`;
    const pick = st.look || (has ? 'company' : 'design');
    const note = v > 1 ? lgpRowHtml({ k: i18t('tb_look_note'), id: 'tb-look-note', type: 'area', max: 500, value: st.note || '' }) : '';
    return { id: 'tb-pub', steps, title: i18t('tb_look_title', { name: st.name }), sub: i18t('tb_look_lead'),
      html: `<div class="lgp-list">${row('company', i18t('tb_look_company'), has ? i18t('tb_look_company_d') : i18t('tb_look_company_none'), pick === 'company', !has)}
        ${row('design', i18t('tb_look_design'), i18t('tb_look_design_d'), pick === 'design', false)}</div>${note}`,
      back: { attr: 'id="tb-look-back"' },
      primary: { label: i18t(pick === 'company' ? 'tb_look_publish' : 'tb_look_next'), attr: 'id="tb-look-go"' }, cancelAttr: 'data-dlg-cancel id="tb-look-x"' };
  }
  const when = new Date().toLocaleTimeString(typeof langLocale === 'function' ? langLocale() : undefined, { hour: '2-digit', minute: '2-digit' });
  const tl = (cls, words) => `<div class="tb-tl-r${cls ? ' ' + cls : ''}"><span>${words}</span></div>`;
  return { id: 'tb-pub', steps, title: i18t('tb_pub_ready', { name: st.name }), noCancel: true,
    html: `<p class="tb-pub-badge"><span class="tb-bdg is-green"><i></i>${esc(i18t('tb_pub_on_shelf', { n: st.vn || '' }))}</span></p>
      <p class="lgp-sub" style="margin:0 0 var(--s-3)">${esc(i18t('tb_pub_ready_d'))}</p>
      <div class="tb-tl">${tl('d', esc(i18t('tb_ps_tl_secs', { n: st.secs, w: st.written })))}${tl('d', esc(i18t('tb_ps_tl_pub', { n: st.vn || '', when })))}${tl('n', `<b>${esc(i18t('tb_ps_tl_next'))}</b>`)}</div>`,
    primary: { label: i18t('tb_pub_draft'), attr: 'id="tb-pub-draft"' }, alt: { label: i18t('tb_pub_shelf'), attr: 'id="tb-pub-shelf"' } };
}
/* Each door closes the question FIRST and then acts, so the reader lands on
   the thing it named rather than behind a dialog. Keep writing changes
   nothing — the draft is exactly as it was before Publish was pressed. */
function tbPublishAsk(items) {
  if (!_tb) return;
  const st = { items, name: tbHeadFacts().name, org: null, look: null, note: '' };
  _tb._pub = st;
  lgpOpen(Object.assign(tbPubOpts(1, st), { focus: false }));
  tbPubWire(1);
}

/* ---- PAINTING. The page once; the paper and the rail into their own slots,
   so a repaint of one never rebuilds the other (the 30 Aug lesson: nothing is
   rebuilt while a caret is in it). ---- */
/* ---- THE READER'S PLACE SURVIVES A REPAINT (14 Sep 2026) ----
   The paper scrolls inside its own column now, and tbPaint rebuilds that
   column from scratch — a rebuilt scroller starts at the top. The place is
   held before the write and put back straight after it, synchronously and
   ONCE (dsHoldScroll's shape, deliberately not keepScroll's): keepScroll puts
   the old place back again on the next frame, which would undo the
   scrollIntoView an Add block does a tick later to land on its new heading. */
function tbHoldScroll() { const el = document.getElementById('tb-scroll'); return el ? el.scrollTop : null; }
function tbRestoreScroll(top) { if (top == null) return; const el = document.getElementById('tb-scroll'); if (el) el.scrollTop = top; }
/* ---- THE SHELL'S SCROLLBAR CHANNEL IS DEAD SPACE HERE ----
   VIEW_OWNS_HEIGHT (js/app.js) carries this fact for the five views whose root
   is --view-h tall, and renderPageHeader paints #content-scroll.view-fixed
   from it on every view change. This page is not a view — it is drawn under
   Templates — so it paints the class itself on the way in and takes it off on
   its own two ways out (Back, Publish); every other way out is a setView,
   whose renderPageHeader recomputes it from the view name. */
function tbGutter(on) { const sc = document.getElementById('content-scroll'); if (sc && sc.classList) sc.classList.toggle('view-fixed', !!on); }
/* ---- NO SECOND SAVE AND PUBLISH AT THE FOOT (Young ruled 14 Sep 2026) ----
   The pair under the paper was added when the top bar scrolled away on a long
   template. The strip holds still now, so they were the same two acts twice on
   one screen — and the second Publish broke "at most ONE filled button per
   page" besides. `.tb-strip-foot`, `tb-dirty-bottom`, `tb-save-bottom` and
   `tb-publish-bottom` are STALE. The note lives HERE rather than in the
   markup: a comment inside the emitted page would put those names back on it,
   which is what the net reads. */
/* ════════ THE BUILDER, LEGORA + STRIPE (owner: "Build as drawn", 23 Nov 2026) ════════
   THE ZOOM: the one control every paper carries (rlPaperZoomHtml, the one remembered value rlDocZoom), first in the
   paper's scroller; the paper reads it as a zoom on its slot, as Home's paper does (igApplyZoom). */
function tbApplyZoom() {
  const slot = document.getElementById('tb-paperslot'); if (!slot) return;
  slot.style.zoom = typeof window.rlDocZoomFactor === 'function' ? window.rlDocZoomFactor() : '1';
}
/* MORE ▾, BEFORE SAVE DRAFT (owner, 23 Nov 2026: "Just call the button more so delete is in the dropdown and have to
   come before save draft"): drawn only while the template has NEVER been published — a published one is cited by
   contracts and is archived on its own page, never deleted here. Its one line, Delete draft, asks once (tbDeleteAsk)
   and goes through the server's own DELETE /api/templates/:id; who may is the server's (admin or Legal, t.canManage),
   anyone else sees the line grey with the reason. */
function tbEverPublished() { return !!(_tb && (_tb.everPublished || (_tb.template && (_tb.template.publishedVersion || _tb.template.publishedAt)))); }
function tbMayDelete() { return !!(_tb && _tb.canManage); }
function tbMoreBtnHtml() {
  if (!_tb || tbEverPublished()) return '';
  return `<button id="tb-more" type="button" class="ui-btn tb-act" aria-haspopup="menu" aria-expanded="false">${esc(i18t('tb_more'))} ${icon('chevD', 'w-3 h-3')}</button>`;
}
function tbMoreClose() { const el = document.getElementById('tb-more-pop'); if (el) el.remove();
  const b = document.getElementById('tb-more'); if (b) b.setAttribute('aria-expanded', 'false'); return !!el; }
function tbMoreToggle() {
  if (tbMoreClose()) return;
  if (typeof window.popOneOpen === 'function') window.popOneOpen(tbMoreClose);
  const a = document.getElementById('tb-more'); if (!a || !_tb) return;
  const may = tbMayDelete();
  const el = document.createElement('div');
  el.id = 'tb-more-pop'; el.className = 'pd-acts-pop tb-more-pop'; el.setAttribute('role', 'menu');
  /* ONE-OFF FIRST, TEMPLATE LATER (brief 2 Dec 2026, Process B): the contract is drafted from this paper as it stands,
     nothing published to Our paper; after signing, the contract offers Save as a template */
  const one = typeof window.mayMakeNewPaper !== 'function' || !!window.mayMakeNewPaper();
  el.innerHTML = `<button type="button" role="menuitem" class="pd-acts-r tb-more-r" data-tb-more="oneoff"${one ? '' : ` disabled title="${esc(i18t('tb_oneoff_who'))}"`}>
      <span><span class="tb-more-t">${esc(i18t('tb_oneoff'))}</span><span class="tb-more-s">${esc(i18t('tb_oneoff_sub'))}</span></span></button>`
    + `<button type="button" role="menuitem" class="pd-acts-r is-danger tb-more-r" data-tb-more="delete"${may ? '' : ` disabled title="${esc(i18t('tb_del_who'))}"`}>
      <span><span class="tb-more-t">${esc(i18t('tb_del'))}</span><span class="tb-more-s">${esc(may ? i18t('tb_del_sub') : i18t('tb_del_who'))}</span></span></button>`;
  document.body.appendChild(el);
  const r = a.getBoundingClientRect();
  el.style.top = Math.round(r.bottom + 6) + 'px';
  el.style.right = Math.max(8, Math.round(window.innerWidth - r.right)) + 'px';
  a.setAttribute('aria-expanded', 'true');
  try { if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) el.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 120, easing: 'ease-out' }); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbMoreToggle', _); /* no motion */ }
}
if (typeof document !== 'undefined') {
  document.addEventListener('click', e => {
    const t = e.target; if (!t || !t.closest) return;
    if (t.closest('#tb-more')) { e.preventDefault(); tbMoreToggle(); return; }
    const r = t.closest('#tb-more-pop [data-tb-more]');
    if (r) { e.preventDefault(); if (r.disabled) return; tbMoreClose(); const k = r.getAttribute('data-tb-more');
      if (k === 'delete') tbDeleteAsk(); else if (k === 'oneoff') tbOneOffGo(); return; }
    if (!t.closest('#tb-more-pop')) tbMoreClose();
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && tbMoreClose()) { e.stopPropagation(); document.getElementById('tb-more')?.focus({ preventScroll: true }); } }, true);
}
/* THE ONE QUESTION: what goes (its sections, Jambo's unsaved drafts here), and that no contract used it */
/* the contract drafted from this paper as it stands, unpublished (the server checks who may: new paper's right); the request
   it was built for, if any, rides along (its words, its asker, the link) */
async function tbOneOffGo() {
  if (!_tb) return; const tid = _tb.tid;
  try { await tbSave(true); } catch (e) { toast(tbSay(e), 'err'); return; }
  const rid = (typeof window.intakeBuildingFor === 'function') ? window.intakeBuildingFor(tid) : null;
  const req = rid && typeof window.intakeById === 'function' ? window.intakeById(rid) : null;
  const pre = (req && typeof window.intakePrefillOf === 'function') ? window.intakePrefillOf(req) : {};
  if (rid && typeof window.intakeHoldDraft === 'function') window.intakeHoldDraft(rid);
  if (typeof window.tplLibCreate === 'function') return window.tplLibCreate(tid, Object.assign({}, pre, { oneOff: true }));
}
function tbDeleteAsk() {
  if (!_tb || tbEverPublished() || !tbMayDelete()) return;
  const secs = tbSections(), w = secs.filter(x => !tbSectionOwes(x)).length;
  const name = tbHeadFacts().name, tid = _tb.tid, vid = _tb.vid;
  const line = (tone, words) => `<div class="tb-del-l"><i style="background:var(--st-${tone}-dot)"></i><span>${esc(words)}</span></div>`;
  lgpOpen({ id: 'tb-del', title: i18t('tb_del_title', { name }), sub: i18t('tb_del_lead'),
    html: `<div class="tb-del-ls">${secs.length ? line('amber', i18t('tb_del_secs', { n: secs.length, w })) : ''}${line('amber', i18t('tb_del_drafts'))}${line('green', i18t('tb_del_never'))}</div>`,
    primary: { label: i18t('tb_del'), attr: 'id="tb-del-go"', danger: true }, cancelAttr: 'data-dlg-cancel id="tb-del-x"', focus: false });
  document.getElementById('tb-del-x')?.addEventListener('click', () => closeModal());
  const go = document.getElementById('tb-del-go');
  go?.addEventListener('click', async e => {
    e.preventDefault();
    if (typeof busySet === 'function') busySet(go, i18t('tb_del')); else go.disabled = true;
    try { await api('templates/' + tid, 'DELETE'); }
    catch (err) { go.disabled = false; go.textContent = i18t('tb_del'); toast(err.message, 'err'); return; }
    /* nothing of it is kept: its drafts in this browser, the save timer, the page */
    tbKeepCancel(); tbDraftDrop(tid, vid); _tb = null;
    closeModal();
    if (typeof tplLibRefresh === 'function') { try { await tplLibRefresh(); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbDeleteAsk', _); /* the shelves still open */ } }
    if (typeof setView === 'function') setView('templates');
    toast(i18t('tb_del_done', { name }), 'ok');
  });
}
function tbPaint(opts = {}) {
  const held = opts.fresh ? null : tbHoldScroll();
  document.getElementById('content').innerHTML = `${tbStyleHtml()}
  <div class="view-enter tb-page${tbRailFits() ? '' : ' no-rail'}${tbRailFits() && tbRailFolded() ? ' is-railfold' : ''}" id="tb-page" style="padding:var(--page-pad)">
    <div class="tb-left">
      <div class="tb-strip">
        <button id="tb-back" type="button" class="ui-btn tb-back" title="${esc(i18t('tb_h_back'))}" aria-label="${esc(i18t('tb_h_back'))}">${icon('arrowLeft', 'w-3.5 h-3.5')}</button>
        <span id="tb-head" class="tb-head">${tbHeadHtml()}</span>
        <span style="flex:1"></span>
        ${''/* BELOW 1024 THE RAIL IS NOT DRAWN, AND ITS ADD FIELD WENT WITH IT (the
               owner's list, 27 Sep 2026). The same act, in the strip, only while
               the rail is away — one door on screen at a time. */}
        ${tbRailFits() ? '' : `<button id="tb-addfield-strip" type="button" class="ui-btn tb-act">${icon('plus', 'w-3 h-3')}<span class="w"> ${i18t('tl_add_field')}</span></button>`}
        ${tbMoreBtnHtml()}
        <button id="tb-save" class="ui-btn tb-act" title="${esc(i18t('tb_save_draft'))}" aria-label="${esc(i18t('tb_save_draft'))}">${icon('check2', 'w-3.5 h-3.5')}<span class="w"> ${i18t('tb_save_draft')}</span></button>
        <button id="tb-publish" class="ui-btn ui-btn-primary tb-act">Publish v${_tb.versionNumber}</button>
      </div>
      <!-- THE PAPER SCROLLS INSIDE ITS COLUMN (14 Sep 2026): everything under the
           strip lives in this one scroller, so the strip above and the rail
           beside it never move. -->
      <div class="tb-scroll scroll-thin" id="tb-scroll">
        ${typeof window.rlPaperZoomHtml === 'function' ? window.rlPaperZoomHtml() : ''}
        <div id="tb-paperslot"></div>
      </div>
    </div>
    <div id="tb-railslot"></div>
    <div id="tb-resizer" class="tb-resizer" role="separator" aria-orientation="vertical" tabindex="0"
      aria-label="${esc(i18t('ng_drag_width'))}" title="${esc(i18t('ng_drag_width'))}"><span></span></div>
  </div>`;
  tbPaintPaper(); tbPaintRail(); tbWire(); tbPaintBranding(); tbApplyZoom();
  if (typeof window.deskBarPaint === 'function') window.deskBarPaint();
  document.getElementById('tb-addfield-strip')?.addEventListener('click', () => tbFieldModal(null));
  tbRestoreScroll(held);
  tbGutter(true);
}

/* ============================================================================
   THE DIVIDER (Young asked 14 Sep 2026: "make this page similar in
   functionality to the editor page … you can drag / pull a separator one side
   to be bigger than the other. Leave all else the same.")
   ----------------------------------------------------------------------------
   The clause editor's divider, ported again — ceWireSplit's own five
   properties (one geometry, the pointer's position never its travel, a grab
   offset, the grid observed, an unmeasured grid left alone). What differs is
   said: this grid has a 16px GAP track the handle straddles, so the available
   width is the grid's less the gap; and where NOTHING is stored the sheet's own
   columns hold (a 380px rail), exactly as the negotiation page's divider rests
   on its CSS until somebody moves it — a double-click or Home puts that back.
   The rail's floor is the editor's (340: it is the same rail in the same
   clothes); the paper's floor is the editor's paper floor too.
   ========================================================================== */
const TB_FMIN = 0.45, TB_FMAX = 0.80;
const TB_LEFT_MIN = 380, TB_RIGHT_MIN = 340, TB_GAP = 16;
/* JAMBO'S PANEL HERE IS THE NORMAL WIDTH (owner, 14 Nov 2026: "The jambo in the builder pages is wider than the
   normal jambo"): at rest the rail is the 384 every Jambo panel opens at, and a width dragged before this day is
   forgotten once (a new key), so nobody keeps an old wide panel. A drag from now on is still kept. */
const TB_SPLIT_KEY = 'hati.v1.tbLeftFrac2';
function _tbLeftFrac() {
  try {
    const v = localStorage.getItem(TB_SPLIT_KEY);
    if (v == null || v === '') return null;
    const n = Number(v);
    return (n >= TB_FMIN - 0.001 && n <= TB_FMAX + 0.001) ? n : null;
  } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:_tbLeftFrac', _); return null; }
}
/* THE GRID CARRIES THE PAGE'S OWN PADDING (the editor's does not): the columns
   are laid out inside it, and an absolute handle is placed from the padding
   edge — so both readings take the padding off, or the handle sits a
   page-margin left of the seam (measured: 16px, 14 Sep 2026). */
const _tbPad = grid => { try { const cs = getComputedStyle(grid); return { l: parseFloat(cs.paddingLeft) || 0, r: parseFloat(cs.paddingRight) || 0 }; } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:_tbPad', _); return { l: 0, r: 0 }; } };
const _tbAvail = grid => { const pad = _tbPad(grid); return Math.max(0, grid.clientWidth - pad.l - pad.r - TB_GAP); };
/* COUNTING IS NOT DRAWING: the arithmetic answers on its own and is proved
   without a browser (f907). Both stops in both directions, as the editor's. */
function tbSplit(avail, frac) {
  const f = Math.max(TB_FMIN, Math.min(TB_FMAX, typeof frac === 'number' && isFinite(frac) ? frac : 2 / 3));
  let left = Math.round(f * avail);
  let limit = f <= TB_FMIN ? 'min' : f >= TB_FMAX ? 'max' : null;
  if (avail >= TB_LEFT_MIN + TB_RIGHT_MIN) {
    if (left <= TB_LEFT_MIN) { left = TB_LEFT_MIN; limit = 'min'; }
    else if (left >= avail - TB_RIGHT_MIN) { left = avail - TB_RIGHT_MIN; limit = 'max'; }
  }
  return { left, limit };
}
function tbFitSplit() {
  const grid = document.getElementById('tb-page');
  const rez = grid && grid.querySelector('#tb-resizer');
  if (!grid || !rez) return;
  const frac = _tbLeftFrac();
  /* The sheet's own layout, or no rail at all: nothing is written over it —
     an inline column would beat the stacked rule. The handle still sits on
     the seam the sheet drew. */
  if (grid.classList.contains('is-railfold')) { grid.style.gridTemplateColumns = ''; rez.removeAttribute('data-rl-at-limit'); return; }
  if (grid.classList.contains('no-rail') || !tbRailFits() || frac == null) {
    grid.style.gridTemplateColumns = '';
    rez.removeAttribute('data-rl-at-limit');
    const leftEl = grid.querySelector('.tb-left');
    let w = 0;
    try { w = leftEl ? leftEl.getBoundingClientRect().width : 0; } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbFitSplit', _); w = 0; }
    rez.style.left = w ? (_tbPad(grid).l + w + TB_GAP / 2) + 'px' : '';
    return;
  }
  const avail = _tbAvail(grid);
  if (avail < 160) return;
  const { left, limit } = tbSplit(avail, frac);
  grid.style.gridTemplateColumns = left + 'px minmax(0,1fr)';
  rez.style.left = (_tbPad(grid).l + left + TB_GAP / 2) + 'px';
  if (limit) rez.setAttribute('data-rl-at-limit', limit); else rez.removeAttribute('data-rl-at-limit');
}
function tbWireSplit() {
  const grid = document.getElementById('tb-page');
  const rez = grid && grid.querySelector('#tb-resizer');
  if (!grid || !rez) return;
  tbFitSplit();
  if (rez.dataset.tbSplitBound) return;
  rez.dataset.tbSplitBound = '1';
  const clamp = f => Math.max(TB_FMIN, Math.min(TB_FMAX, f));
  const save = f => { try { localStorage.setItem(TB_SPLIT_KEY, String(f)); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:save (1)', _);} };
  const clear = () => { try { localStorage.removeItem(TB_SPLIT_KEY); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:clear', _);} };
  /* The fraction in force: stored, else the one the sheet is drawing. */
  const fracNow = () => {
    const f = _tbLeftFrac();
    if (f != null) return f;
    const leftEl = grid.querySelector('.tb-left');
    const avail = Math.max(1, _tbAvail(grid));
    try { return clamp((leftEl ? leftEl.getBoundingClientRect().width : avail * 2 / 3) / avail); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:fracNow', _); return 2 / 3; }
  };
  let grabDx = 0;
  const pointerFrac = x => {
    const r = grid.getBoundingClientRect();
    const avail = Math.max(1, _tbAvail(grid));
    return clamp(((x + grabDx) - r.left - _tbPad(grid).l - TB_GAP / 2) / avail);
  };
  const onMove = e => {
    const x = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
    save(pointerFrac(x));
    tbFitSplit();
  };
  const onUp = () => {
    delete rez.dataset.drag;
    document.body.style.cursor = ''; document.body.style.userSelect = '';
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  };
  rez.addEventListener('pointerdown', e => {
    e.preventDefault();
    rez.dataset.drag = '1';
    const hb = rez.getBoundingClientRect();
    grabDx = (hb.left + hb.width / 2) - e.clientX;
    document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });
  rez.addEventListener('keydown', e => {
    if (e.key === 'Home' || e.key === 'Enter') { e.preventDefault(); clear(); tbFitSplit(); return; }
    const step = e.key === 'ArrowLeft' ? -0.02 : e.key === 'ArrowRight' ? 0.02 : 0;
    if (!step) return;
    e.preventDefault();
    save(clamp(fracNow() + step));
    tbFitSplit();
  });
  rez.addEventListener('dblclick', () => { clear(); tbFitSplit(); });
  if (typeof ResizeObserver === 'function' && !grid._tbObs) {
    try { grid._tbObs = new ResizeObserver(() => tbFitSplit()); grid._tbObs.observe(grid); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbWireSplit', _);}
  }
}
function tbPaintPaper() { const s = document.getElementById('tb-paperslot'); if (s) s.innerHTML = tbPaperHtml();
  /* THIN PAGE LINES (owner picked option 2, 9 Nov 2026): where each page would end, over the one sheet (pagesLines) */
  try { const p = document.getElementById('tb-paper'); if (p && typeof window.pagesLines === 'function') pagesLines(p); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbPaintPaper', _);} }
/* `keep` holds the lane's own place: a tick, a Keep or a Leave out changes one
   row of the list the reader is looking at, and must not throw them to its
   top (keepScroll's rule, for this page's own scroller). */
function tbPaintRail(o = {}) {
  const s = document.getElementById('tb-railslot'); if (!s) return;
  const lane = o.keep ? document.getElementById('tb-lane') : null; const top = lane ? lane.scrollTop : null;
  s.innerHTML = tbRailFits() ? tbRailHtml() : '';
  if (top != null) { const l2 = document.getElementById('tb-lane'); if (l2) l2.scrollTop = top; }
  /* "/" in the box leaves through this page's own way out (nothing typed lost) */
  const box = document.getElementById('tb-ask'); if (box) box._caLeave = then => tbLeave(then);
}
function tbPaintScope() { const s = document.getElementById('tb-scope'); if (s) s.outerHTML = tbScopeHtml(); }
function tbPaintFocusFrame() {
  document.querySelectorAll('[data-tb-sec]').forEach(el => el.classList.toggle('is-on', String(el.getAttribute('data-tb-sec')) === String(_tb.focus)));
}
/* ---- ONE READING OF WHAT THE STRIP'S ONE SLOT SAYS ----
   tbPaint and tbPatchDirty each carried their own copy of
   `dirty ? 'Unsaved changes' : ''`. There are three states now, so there is
   one reading: a draft this browser refused to keep still gets the old
   sentence, because for that draft it is the true one. NO NEW SLOT — the
   strip has printed a line in this place since the builder was written, and
   what changed is what it says. */
function tbDirtyLine() {
  if (!_tb || !_tb.dirty) return '';
  if (!_tb.kept) return i18t('tb_unsaved');
  return _tb.restoredAt ? i18t('tb_kept_restored', { at: _tb.restoredAt }) : i18t('tb_kept');
}
/* Discard is drawn only while a RESTORED draft is showing — beside the fact it
   acts on, and never as permanent furniture. Once the reader types, the words
   on screen are this sitting's and the way to throw them away is the way it
   always was: leave without saving. */
function tbDirtyHtml() {
  const line = tbDirtyLine();
  const drop = (_tb && _tb.restoredAt)
    ? `<button id="tb-drop" class="ui-btn ui-btn-sm">${esc(i18t('tb_kept_discard'))}</button>` : '';
  return `<span id="tb-dirty" class="tb-dirty">${esc(line)}</span>${drop}`;
}
function tbPatchDirty() {
  const d = document.getElementById('tb-dirtyslot'); if (d) d.innerHTML = tbDirtyHtml();
  const f = document.getElementById('tb-railfoot'); if (f) f.innerHTML = tbFootHtml();
}
/* Throwing a restored draft away puts the SERVER'S version back on the screen,
   because a screen still showing the draft after "Discard" would be the
   product disagreeing with itself. openTemplateBuilder is that act — one door,
   already written — so this drops the store entry and presses it. */
function tbDropDraft() {
  if (!_tb || !_tb.restoredAt) return;
  const tid = _tb.tid, vid = _tb.vid;
  (typeof confirmDialog === 'function'
    ? confirmDialog({ title: i18t('tb_kept_drop_title'), message: i18t('tb_kept_drop_msg'),
        confirmLabel: i18t('tb_kept_discard'), danger: true })
    : Promise.resolve(true)).then(ok => {
      if (!ok) return;
      tbKeepCancel(); tbDraftDrop(tid, vid); Promise.resolve(openTemplateBuilder(tid, vid)).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbDropDraft (1)', err));
    }).catch((err) => { globalThis.hatiQuiet?.('views/templatebuilder:tbDropDraft (2)', err);});
}
/* Crossing the 1024 line repaints the page once: the rail arrives or leaves,
   the paper keeps its words either way. */
let _tbResizeBound = false; /* bound once for the page's life, never per paint */
function tbOnResize() {
  if (!_tb || !document.getElementById('tb-page')) return;
  const fits = tbRailFits();
  if (fits !== _tb._fits) { _tb._fits = fits; tbPaint(); }
}

/* ---- ONE PRESS AT A TIME — the doors, delegated once per page paint ----
   Both slots are repainted by innerHTML, so their listeners live on the slot,
   never on what is inside it: a partial repaint cannot orphan or double a
   handler. */
function tbSend() {
  const box = document.getElementById('tb-ask'); const said = box ? box.value.trim() : '';
  /* JAMBO, THE SAME ON EVERY PAGE (owner, 18 Oct 2026): a page's name moves
     there as it does on Home, through this page's own way out (tbLeave keeps
     the work); anything else is drafting, as before */
  /* ONE READER FOR EVERY JAMBO BOX (19 Oct 2026): a SURE place or contract
     leaves through tbLeave too; drafting words stay this page's job */
  let goTo = null; try {
    goTo = ((typeof caLeavesFor === 'function') ? caLeavesFor(said, 'builder') : null) || ((typeof caReadPlace === 'function') ? caReadPlace(said) : null);
  } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbSend (1)', _); goTo = null; }
  if (goTo && goTo.kind === 'go' && !(window.caIsCardWord && caIsCardWord(goTo.place)) && typeof caGo === 'function') {
    if (box) box.value = '';
    tbLeave(() => caGo(goTo)); return;
  }
  /* a question asked from another tab is answered on Build, where the
     conversation is (round 21: the box stands at the foot on every tab) */
  if (_tb.tab !== 'build') { _tb.tab = 'build'; tbPaintRail(); }
  if (!_tb.blocks.length || _tb.outline) { Promise.resolve(tbOutlineRun(said)).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbSend (2)', err)); return; }
  if (tbScopeAll()) {
    if (_tb.whole && _tb.whole.phase === 'asking') { if (box) box.value = ''; _tb.ask._all = ''; if (said) tbWholeAnswer({ text: said }); return; }
    if (_tb.whole && (_tb.whole.phase === 'loading' || _tb.whole.phase === 'writing')) return;
    Promise.resolve(tbWholeStart(said)).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbSend (3)', err)); return;
  }
  if (_tb.focus == null) { toast(i18t('tb_ph_pick'), 'err'); return; }
  Promise.resolve(tbDraft(_tb.focus, said)).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbSend (4)', err));
}
function tbBlockOf(el) { const row = el.closest ? el.closest('[data-tb-content]') : null; return row ? Number(row.getAttribute('data-tb-content')) : -1; }
function tbSecOf(el) { const s = el.closest ? el.closest('[data-tb-sec]') : null; return s ? Number(s.getAttribute('data-tb-sec')) : null; }
function tbPickHtml(q) {
  const secs = tbSections().filter(s => !q || String(s.head || '').toLowerCase().includes(q.toLowerCase()));
  if (!secs.length) return '';
  return secs.map(s => `<button type="button" data-tb-pick="${s.k}"><i class="d ${tbSectionText(s) ? 'ok' : ''}"></i>${tbNoHead(s, esc(s.head || i18t('tb_untitled')))}<small>${tbSectionText(s) ? i18t('tb_written') : i18t('tb_empty')}</small></button>`).join('');
}
function tbWire() {
  document.getElementById('tb-back')?.addEventListener('click', () => tbLeave());
  document.getElementById('tb-save')?.addEventListener('click', () => tbSave());
  document.getElementById('tb-publish')?.addEventListener('click', () => tbPublish());
  /* DELEGATED, because #tb-dirtyslot is repainted by tbPatchDirty without a
     tbWire — a listener bound to the button inside it would be orphaned by the
     first keystroke. The strip itself is only ever rebuilt by tbPaint, which
     runs tbWire again, so this is one listener per paint and never two. */
  document.querySelector('.tb-strip')?.addEventListener('click', e => {
    if (!e.target.closest) return;
    if (e.target.closest('#tb-drop')) { tbDropDraft(); return; }
    /* The head is repainted by tbPaintHead without a tbWire, so its three
       doors are answered here, on the strip, for the same reason as Discard. */
    const m = e.target.closest('[data-tb-meta]');
    if (m) tbMetaOpen(m.getAttribute('data-tb-meta'));
  });
  if (!_tbResizeBound && typeof window !== 'undefined' && typeof window.addEventListener === 'function') { _tbResizeBound = true; window.addEventListener('resize', tbOnResize); }
  _tb._fits = tbRailFits();
  tbWireSplit();

  /* ---- THE PAPER ---- */
  const paper = document.getElementById('tb-paperslot');
  paper?.addEventListener('click', e => {
    const el = e.target.closest ? e.target : null; if (!el) return;
    const hit = sel => el.closest(sel);
    let b;
    if ((b = hit('[data-tb-tag]'))) { tbFocus(Number(b.getAttribute('data-tb-tag')), { ask: true }); return; }
    /* Jambo's proposal on the paper: Add puts our standard's own wording where
       the card stood (tbAddStandard, free); Skip takes it away for good */
    if ((b = hit('[data-tb-prop-add]'))) { tbAddStandard(b.getAttribute('data-tb-prop-add')); return; }
    if ((b = hit('[data-tb-unskip]'))) { Promise.resolve(tbSkip(b.getAttribute('data-tb-unskip'), { undo: true })).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbWire (1)', err)); tbPaintPaper(); tbPaintRail({ keep: true }); return; }
    if ((b = hit('[data-tb-prop-skip]'))) { Promise.resolve(tbSkip(b.getAttribute('data-tb-prop-skip'))).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbWire (2)', err)); tbPaintPaper(); tbPaintRail({ keep: true }); return; }
    if ((b = hit('[data-tb-sec-up]'))) { tbMoveSection(Number(b.getAttribute('data-tb-sec-up')), -1); return; }
    if ((b = hit('[data-tb-sec-down]'))) { tbMoveSection(Number(b.getAttribute('data-tb-sec-down')), +1); return; }
    if (hit('[data-tb-grip]')) return;
    if ((b = hit('[data-tb-up]'))) { tbMove(Number(b.getAttribute('data-tb-up')), -1); return; }
    if ((b = hit('[data-tb-down]'))) { tbMove(Number(b.getAttribute('data-tb-down')), +1); return; }
    if ((b = hit('[data-tb-del]'))) { _tb.blocks.splice(Number(b.getAttribute('data-tb-del')), 1); tbTouch(); tbPaint(); return; }
    if ((b = hit('[data-tb-ph]'))) {
      /* The placeholder under an empty heading: one press makes the wording
         block (tbWordingBlock, the one splice) and puts the caret in it. */
      const sec = tbSectionAt(Number(b.getAttribute('data-tb-ph'))); if (!sec) return;
      const bi = tbWordingBlock(sec); tbPaintPaper();
      const ed = document.querySelector(`[data-tb-content="${bi}"]`); if (ed) ed.focus();
      return;
    }
    if ((b = hit('[data-tb-blank]'))) {
      const key = b.getAttribute('data-tb-blank'); const i = _tb.fields.findIndex(f => f.fieldKey === key);
      if (i >= 0) tbFieldModal(i); else { tbSetTab('blanks'); tbFieldModal(null, key); }
      return;
    }
    if (hit('#tb-addblock')) {
      const nb = tbAddBlock(document.getElementById('tb-addtype').value);
      if (nb) { tbPaint(); if (nb.blockType === 'heading') tbFocus(nb._k, { scroll: true }); }
    }
  });
  paper?.addEventListener('focusin', e => {
    const k = tbSecOf(e.target); if (k != null && k !== _tb.focus && tbBlockOf(e.target) >= 0) tbFocus(k, { keepTab: _tb.tab === 'outline' });
    /* A new paragraph typed into the document's markup is a <p>, never a <div>. */
    const ed = e.target.closest ? e.target.closest('[data-tb-kind="rich"]') : null;
    if (ed) { try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbWire (3)', _);} }
  });
  paper?.addEventListener('input', e => {
    const i = tbBlockOf(e.target); if (i < 0) return;
    const el = e.target.closest('[data-tb-content]');
    const kind = el.getAttribute('data-tb-kind');
    _tb.blocks[i].content = kind === 'rich' ? tbReadRich(el)
      : kind === 'rheading' ? tbReadRich(el, el.getAttribute('data-tb-lv') || tbRichTag(_tb.blocks[i].content)) : tbReadEditable(el);
    tbTouch();
    tbPatchDirty();
    const sec = el.closest('[data-tb-sec]');
    if (sec) { const s = tbSectionAt(Number(sec.getAttribute('data-tb-sec'))); if (s) sec.classList.toggle('is-empty', !tbSectionText(s)); }
    if (kind === 'heading' || kind === 'rheading') tbPaintScope();
  });
  paper?.addEventListener('focusout', e => {
    const i = tbBlockOf(e.target); if (i < 0) return;
    const el = e.target.closest('[data-tb-content]');
    /* Leaving a block draws its chips again; the caret has gone, so nothing
       is lost by rebuilding the words. Chips flip the paper's state dot too. */
    const kind = el.getAttribute('data-tb-kind');
    if (kind === 'text') el.innerHTML = tbChipsHtml(_tb.blocks[i].content);
    else if (kind === 'rich') el.innerHTML = tbRichChipsHtml(_tb.blocks[i].content);
    else if (kind === 'rheading') el.innerHTML = tbRichChipsHtml(tbRichInner(_tb.blocks[i].content));
    const sec = el.closest('[data-tb-sec]');
    if (sec) { const s = tbSectionAt(Number(sec.getAttribute('data-tb-sec'))); const st = s ? tbSecState(s, tbCoverage()) : '';
      ['is-written', 'is-dev', 'is-esc'].forEach(c => sec.classList.remove(c)); if (st) sec.classList.add('is-' + st); }
    /* the marks under the sections follow what was just written */
    tbMarksRepaint();
    tbPaintScope();
  });
  /* the grip drags the whole section; the hand is followed on the document
     so a fast move off the paper still lands */
  paper?.addEventListener('pointerdown', e => { const g = e.target.closest && e.target.closest('[data-tb-grip]'); if (g) tbDragStart(e, g); });
  if (!_tbDragBound && typeof document !== 'undefined') { _tbDragBound = true;
    document.addEventListener('pointermove', tbDragMove);
    document.addEventListener('pointerup', () => tbDragEnd(true));
    document.addEventListener('pointercancel', () => tbDragEnd(false)); }
  paper?.addEventListener('keydown', e => {
    const i = tbBlockOf(e.target); if (i < 0) return;
    const kind = e.target.closest('[data-tb-content]').getAttribute('data-tb-kind');
    /* Alt+↑/↓ in a heading moves its whole section */
    if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && _tb.blocks[i] && _tb.blocks[i].blockType === 'heading') {
      e.preventDefault(); const k = _tb.blocks[i]._k;
      if (tbMoveSection(k, e.key === 'ArrowUp' ? -1 : +1)) { const at = _tb.blocks.findIndex(x => x._k === k); const ed = document.querySelector(`[data-tb-content="${at}"]`); if (ed) ed.focus(); }
      return;
    }
    if (e.key === 'Escape') { e.target.blur(); return; }
    if (e.key !== 'Enter') return;
    /* In the document's own markup Enter is the browser's: a new paragraph,
       which the sanitiser keeps as a <p> on the way back. */
    if (kind === 'rich') return;
    e.preventDefault();
    if (kind === 'text' && !e.shiftKey) { try { document.execCommand('insertText', false, '\n'); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbWire (4)', _);} return; }
    e.target.blur();
  });
  paper?.addEventListener('paste', e => {
    if (tbBlockOf(e.target) < 0) return;
    e.preventDefault();
    const text = e.clipboardData ? e.clipboardData.getData('text/plain') : '';
    try { document.execCommand('insertText', false, text); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbWire (5)', _);}
  });

  /* ---- THE RAIL ---- */
  const rail = document.getElementById('tb-railslot');
  /* an answer typed in "Other" lights Next; emptied, Next is grey again unless an answer was pressed (MK-527 fix 10) */
  rail?.addEventListener('input', e => {
    if (!e.target || e.target.id !== 'tb-wother') return;
    const w = _tb && _tb.whole, a = w && w.ans && w.ans[w.at], nx = rail.querySelector('[data-tb-wnext]'); if (!nx) return;
    const on = !!e.target.value.trim() || !!(a && !a.skip && a.opt != null);
    nx.disabled = !on; if (on) { nx.removeAttribute('aria-disabled'); nx.removeAttribute('title'); } else { nx.setAttribute('aria-disabled', 'true'); nx.title = i18t('tb_w_pick_first'); }
  });
  rail?.addEventListener('click', async e => {
    const el = e.target; const hit = sel => (el.closest ? el.closest(sel) : null);
    let b;
    if ((b = hit('[data-tb-tab]'))) { tbSetTab(b.getAttribute('data-tb-tab')); return; }
    /* the Legora + Stripe rail (23 Nov 2026): a name in Jambo's list chooses its row; the chips narrow their table;
       a wording blank's "Make it a field" opens today's field form holding its name */
    if ((b = hit('[data-tb-olpick]'))) { if (_tb.outline) { const n = Number(b.getAttribute('data-tb-olpick')); _tb.outline.pick = _tb.outline.pick === n ? null : n; tbPaintRail({ keep: true }); } return; }
    if ((b = hit('[data-tb-olf]'))) { tbOlFilter(b.getAttribute('data-tb-olf')); return; }
    if ((b = hit('[data-tb-blf]'))) { _tb.blF = b.getAttribute('data-tb-blf'); tbPaintRail({ keep: true }); return; }
    if ((b = hit('[data-tb-bl-make]'))) { tbFieldModal(null, b.getAttribute('data-tb-bl-make')); return; }
    if ((b = hit('[data-tb-bl-not]'))) { tbMarkerToWords(b.getAttribute('data-tb-bl-not')); tbPaint(); return; }
    if (hit('[data-tb-fix-all]')) { tbFixAllBlanks(); return; }
    /* JAMBO'S PANEL (round 21): ‹ Jambo / his tab — his own words, nothing in
       hand; › folds the panel to the edge, its strip opens it again */
    if (hit('[data-tb-jambo]')) { _tb.tab = 'build'; tbFocus(null); return; }
    if (hit('[data-tb-fold]')) { tbRailFold(true); return; }
    if (hit('[data-tb-door]')) { tbRailFold(false); return; }
    /* an Outline row lands on its section on the paper; a proposed one on
       Jambo's card there (LAND ON IT) */
    if ((b = hit('[data-tb-ol]'))) { const k = Number(b.getAttribute('data-tb-ol')); tbFocus(k, { keepTab: true });
      if (typeof landOn === 'function') landOn(`[data-tb-sec="${k}"]`, { block: 'center', focus: false }); return; }
    if ((b = hit('[data-tb-ol-prop]'))) { const c = b.getAttribute('data-tb-ol-prop');
      if (typeof landOn === 'function') landOn(() => [...document.querySelectorAll('[data-tb-prop]')].find(x => x.getAttribute('data-tb-prop') === c) || null, { block: 'center', focus: '[data-tb-prop-add]' }); return; }
    if (hit('[data-tb-send]')) { tbSend(); return; }
    if ((b = hit('[data-tb-step]'))) { tbStep(Number(b.getAttribute('data-tb-step'))); return; }
    if (hit('[data-tb-untag]')) { tbFocus(null); return; }
    if (hit('[data-tb-scope]')) { tbScopeToggle(); return; }
    if ((b = hit('[data-tb-wopt]'))) { tbWholeAnswer({ opt: Number(b.getAttribute('data-tb-wopt')) }); return; }
    if (hit('[data-tb-wback]')) { tbWholeAnswer({ back: true }); return; }
    if (hit('[data-tb-wskip]')) { tbWholeAnswer({ skip: true }); return; }
    if (hit('[data-tb-wnext]')) { const o = document.getElementById('tb-wother'); const v = o ? o.value.trim() : ''; tbWholeAnswer(v ? { text: v } : { next: true }); return; }
    if (hit('[data-tb-wstop]')) { tbWholeStop(); return; }
    if (hit('[data-tb-wall]')) { Promise.resolve(tbWholeApplyAll()).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbWire (6)', err)); return; }
    if (hit('[data-tb-wone]')) { tbWholeOneByOne(); return; }
    if (hit('[data-tb-wdrop]')) { tbWholeDiscardAll(); return; }
    if ((b = hit('[data-tb-wtry]'))) { const box = document.getElementById('tb-ask'); if (box) { box.value = i18t(b.getAttribute('data-tb-wtry')); if (typeof fieldFocus === 'function') fieldFocus(box, { focusVisible: false }); } return; }
    if ((b = hit('[data-tb-wrow]'))) { const k = Number(b.getAttribute('data-tb-wrow')); if (typeof landOn === 'function') landOn(`[data-tb-sec="${k}"]`, { block: 'center', focus: false }); return; }
    if ((b = hit('[data-tb-unctx]'))) { _tb.ctx = (_tb.ctx || []).filter(k => k !== Number(b.getAttribute('data-tb-unctx'))); tbPaintScope(); return; }
    if ((b = hit('[data-tb-pick]'))) {
      const k = Number(b.getAttribute('data-tb-pick')); const box = document.getElementById('tb-ask');
      if (box) { const v = box.value; const at = v.lastIndexOf('@'); const s = tbSectionAt(k);
        box.value = (at >= 0 ? v.slice(0, at) : v) + `@${tbSectionNo(s)} ${s.head} `; box.focus(); }
      if (k !== _tb.focus && !(_tb.ctx || []).includes(k)) { _tb.ctx = (_tb.ctx || []).concat(k); tbPaintScope(); }
      const pick = document.getElementById('tb-pick'); if (pick) pick.hidden = true;
      return;
    }
    if (hit('[data-tb-allsecs]')) { tbFocus(null); return; }
    if ((b = hit('[data-tb-lib]'))) { tbUseLibrary(Number(b.getAttribute('data-tb-lib'))); return; }
    if ((b = hit('[data-tb-chip]'))) { if (_tb.focus != null) Promise.resolve(tbDraft(_tb.focus, TB_CHIP_ASK[b.getAttribute('data-tb-chip')])).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbWire (7)', err)); return; }
    if (hit('[data-tb-skip]')) { const nx = tbNextEmpty(_tb.focus); if (nx) tbFocus(nx.k, { scroll: true }); return; }
    if ((b = hit('[data-tb-next]'))) { const k = b.getAttribute('data-tb-next'); if (k !== '') { _tb.lastReceipt = null; tbFocus(Number(k), { scroll: true }); } return; }
    if ((b = hit('[data-tb-use]'))) { const [k, i] = b.getAttribute('data-tb-use').split(':').map(Number); Promise.resolve(tbAccept(k, i)).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbWire (8)', err)); return; }
    if ((b = hit('[data-tb-undo]'))) { const [k, i] = b.getAttribute('data-tb-undo').split(':').map(Number); tbUndo(k, i); return; }
    if ((b = hit('[data-tb-discard]'))) { const [k, i] = b.getAttribute('data-tb-discard').split(':').map(Number); tbDiscard(k, i); return; }
    if ((b = hit('[data-tb-refine]'))) {
      const [k, i] = b.getAttribute('data-tb-refine').split(':').map(Number);
      _tb.refine = tbThread(k)[i].card; tbPaintRail();
      const box = document.getElementById('tb-ask'); if (box) box.focus();
      return;
    }
    if (hit('[data-tb-out-add]')) { tbOutlineAdd(); return; }
    if (hit('[data-tb-out-mine]')) { tbOutlineAdd({ walk: false }); return; }
    if (hit('[data-tb-brief-again]')) { _tb.outline = null; tbPaintRail(); return; }
    if (hit('[data-tb-walk]')) { _tb.walk = !_tb.walk; tbPaintRail(); return; }
    if ((b = hit('[data-tb-show]'))) { tbFocus(Number(b.getAttribute('data-tb-show')), { scroll: true }); return; }
    if ((b = hit('[data-tb-cover-draft]'))) { tbFocus(Number(b.getAttribute('data-tb-cover-draft')), { scroll: true, ask: true, prefill: b.getAttribute('data-tb-note') || '' }); return; }
    if ((b = hit('[data-tb-cover-add]'))) {
      /* The missing position is a DOOR, and it presses the same add act the
         button on the paper does — heading, then one wording block under it. */
      const name = b.getAttribute('data-tb-cover-add');
      const h = tbAddBlock('heading', name); tbAddBlock('field_group', '');
      tbPaint(); if (h) tbFocus(h._k, { scroll: true, ask: true });
      return;
    }
    if ((b = hit('[data-tb-keep]'))) { tbKeepBlank(Number(b.getAttribute('data-tb-keep'))); return; }
    /* ---- the one door's first moves (24 Sep 2026) ---- */
    if (hit('[data-tb-cand-all]')) { if (_tb.cands) { _tb.cands.all = true; tbPaintRail({ keep: true }); } return; }
    if (hit('[data-tb-cand-make]')) { tbMakeBlanks(); return; }
    if (hit('[data-tb-cand-keepall]')) { if (_tb.cands) { _tb.cands.rows.forEach(r => { r.on = true; }); tbMakeBlanks(); } return; }
    if (hit('[data-tb-keep-all]')) { tbKeepAllBlanks(); return; }
    if ((b = hit('[data-tb-note-rm]'))) { tbCandNote(b.getAttribute('data-tb-note-rm'), true); return; }
    if ((b = hit('[data-tb-note-keep]'))) { tbCandNote(b.getAttribute('data-tb-note-keep'), false); return; }
    if ((b = hit('[data-tb-putback]'))) { tbPutBack(b.getAttribute('data-tb-putback')); return; }
    if ((b = hit('[data-tb-k-use]'))) { const k = Number(b.getAttribute('data-tb-k-use')); tbFocus(k, { scroll: true }); tbUseLibrary(k); return; }
    if ((b = hit('[data-tb-k-keep]'))) { (_tb.decided = _tb.decided || { kept: [], left: [], neg: [] }).kept.push(b.getAttribute('data-tb-k-keep')); tbPaintRail({ keep: true }); return; }
    if ((b = hit('[data-tb-k-add]'))) { tbAddStandard(b.getAttribute('data-tb-k-add')); return; }
    if ((b = hit('[data-tb-k-left]'))) { (_tb.decided = _tb.decided || { kept: [], left: [], neg: [] }).left.push(b.getAttribute('data-tb-k-left')); tbPaintRail({ keep: true }); return; }
    if ((b = hit('[data-tb-k-neg]'))) { tbCompareFirst(b.getAttribute('data-tb-k-neg')); return; }
    if ((b = hit('[data-tb-k-negkeep]'))) { (_tb.decided = _tb.decided || { kept: [], left: [], neg: [] }).neg.push(b.getAttribute('data-tb-k-negkeep')); tbPaintRail({ keep: true }); return; }
    if ((b = hit('[data-tb-drop]'))) { tbDropBlank(Number(b.getAttribute('data-tb-drop'))); return; }
    if ((b = hit('[data-tb-fedit]'))) { tbFieldModal(Number(b.getAttribute('data-tb-fedit'))); return; }
    if ((b = hit('[data-tb-fcopy]'))) {
      const f = _tb.fields[Number(b.getAttribute('data-tb-fcopy'))]; const ph = `{{${f.fieldKey}}}`;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ph);
      toast(i18t('tb_ph_copied', { ph }), 'ok'); return;
    }
    if ((b = hit('[data-tb-fdel]'))) {
      const i = Number(b.getAttribute('data-tb-fdel')); const f = _tb.fields[i];
      const uses = tbPlaceholderUse(f.fieldKey);
      if (uses) {
        const ok = typeof confirmDialog === 'function'
          ? await confirmDialog({ title: `Remove “${f.label || f.fieldKey}”?`, message: `Its marker sits in ${uses} block${uses === 1 ? '' : 's'} of wording — deleting the field replaces the marker with a plain blank there.`, confirmLabel: 'Remove field', danger: true })
          : true;
        if (!ok) return;
        // the marker goes with the field — orphaned {{code}} never reaches a contract
        if (window.templateFormStripMarker)
          _tb.blocks = _tb.blocks.map(x => ({ ...x, content: templateFormStripMarker(x.content, f.fieldKey) }));
      }
      _tb.fields.splice(i, 1); tbTouch(); tbPaint(); return;
    }
    if (hit('#tb-addfield')) { tbFieldModal(null); }
  });
  rail?.addEventListener('change', e => {
    const pk = e.target.closest ? e.target.closest('[data-tb-secpick]') : null;
    if (pk) { if (pk.value !== '') tbFocus(Number(pk.value), { scroll: true }); return; }
    const b = e.target.closest ? e.target.closest('[data-tb-out]') : null;
    if (b) { const x = _tb.outline && _tb.outline.sections[Number(b.getAttribute('data-tb-out'))]; if (x) { x.on = b.checked; tbPaintRail({ keep: true }); tbPaintPaper(); } }
    /* A tick on a suggested blank: the count on "Make N blanks" follows it. */
    const c = e.target.closest ? e.target.closest('[data-tb-cand]') : null;
    if (c && _tb.cands) { const r = _tb.cands.rows.find(x => x.id === c.getAttribute('data-tb-cand')); if (r) { r.on = c.checked; tbPaintRail({ keep: true }); } }
  });
  /* the question card's "Something else": Enter answers with the typed words */
  rail?.addEventListener('keydown', e => {
    if (e.target && e.target.id === 'tb-wother' && e.key === 'Enter') { e.preventDefault(); const v = e.target.value.trim(); if (v) tbWholeAnswer({ text: v }); }
  });
  rail?.addEventListener('input', e => {
    if (e.target.id !== 'tb-ask') return;
    const box = e.target; const sec = _tb.focus != null ? tbSectionAt(_tb.focus) : null;
    _tb.ask[tbScopeAll() ? '_all' : sec ? sec.k : '_'] = box.value;
    /* @ opens the section picker: the word after @ narrows it, a pick puts the
       section's name in the box and tags it as context. */
    const pick = document.getElementById('tb-pick'); if (!pick) return;
    const m = /@([^@\s]*)$/.exec(box.value.slice(0, box.selectionStart == null ? box.value.length : box.selectionStart));
    const html = m && _tb.blocks.length && !_tb.outline ? tbPickHtml(m[1]) : '';
    pick.innerHTML = html; pick.hidden = !html;
  });
  rail?.addEventListener('keydown', e => {
    if (e.target.id !== 'tb-ask') return;
    const pick = document.getElementById('tb-pick');
    if (e.key === 'Escape' && pick && !pick.hidden) { pick.hidden = true; e.preventDefault(); return; }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (pick && !pick.hidden) { const first = pick.querySelector('[data-tb-pick]'); if (first) { first.click(); return; } }
      tbSend();
    }
  });
}

function tbKeyFromLabel(label) {
  const base = String(label || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^([0-9])/, 'f$1').slice(0, 64) || 'field';
  let key = base, n = 2;
  while (_tb.fields.some(f => f.fieldKey === key)) key = base + '_' + (n++);
  return key;
}
const tbPlaceholderUse = key => _tb.blocks.filter(b => b.content.includes(`{{${key}}}`)).length;

/* ---- A SECTION MOVES AS ONE PIECE (owner picked "The Legora Way", 25 Oct 2026) ----
   One press on a heading's up arrow used to move the heading alone, so it left
   its wording under the section above. Now a heading's grip, its Up · Down and
   Alt+↑/↓ all carry the whole section — heading, wording and anything riding
   with it — past a whole section, and the numbers follow by themselves
   (tbOutlineNo reads the order). A paragraph's own arrows stay inside its
   section: they never cross a heading. The first heading of a typed paper is
   the document's TITLE (templateFormDocHtml), so it neither moves nor is
   moved above. Every move says where it went, with Undo. */
function tbMove(i, d) {
  const j = i + d;
  if (j < 0 || j >= _tb.blocks.length) return;
  const b = _tb.blocks[i];
  if (b && b.blockType === 'heading') { tbMoveSection(b._k, d); return; }
  /* a paragraph stays in its own section */
  if (_tb.blocks[j] && _tb.blocks[j].blockType === 'heading' && tbSections().some(s => s.body.includes(i))) return;
  _tb.blocks.splice(i, 1);
  _tb.blocks.splice(j, 0, b);
  tbTouch(); tbPaint();
}
/* the sections that move: each one's span runs from its heading to the next
   heading or the signatures; the title of a typed paper stays where it is */
function tbMovableSecs(blocks) {
  const bs = blocks || _tb.blocks;
  const secs = tbSections(bs).map(s => { let e = s.headIndex + 1;
    while (e < bs.length && bs[e].blockType !== 'heading' && bs[e].blockType !== 'signature_block') e++;
    return { k: s.k, head: s.head, from: s.headIndex, to: e }; });
  return bs.some(tbRich) ? secs : secs.slice(1);
}
/* the blocks with section k put before section `beforeK` (null = after the
   last); null where the sections are not one run (a signature between them) */
function tbBlocksWithSecAt(k, beforeK) {
  const bs = _tb.blocks; const secs = tbMovableSecs(bs);
  const me = secs.find(s => s.k === k); if (!me || beforeK === k) return null;
  if (!secs.length || secs.reduce((n, s) => n + (s.to - s.from), 0) !== secs[secs.length - 1].to - secs[0].from) return null;
  const rest = secs.filter(s => s !== me);
  const at = beforeK == null ? rest.length : rest.findIndex(s => s.k === beforeK);
  if (at < 0) return null;
  rest.splice(at, 0, me);
  const out = bs.slice(0, secs[0].from);
  rest.forEach(s => { out.push(...bs.slice(s.from, s.to)); });
  out.push(...bs.slice(secs[secs.length - 1].to));
  return out;
}
/* what the drop line says: the number the section will print as, and where */
function tbSecDropWords(k, beforeK) {
  const nb = tbBlocksWithSecAt(k, beforeK); if (!nb) return '';
  const secs = tbSections(nb); const i = secs.findIndex(s => s.k === k);
  const b = nb[secs[i].headIndex];
  const n = i === 0 || tbRich(b) || ((typeof tplFormHeadingNumbered === 'function') && tplFormHeadingNumbered(b && b.content)) ? '' : String(i);
  const near = beforeK == null ? secs[i - 1] : secs[i + 1];
  const name = near ? (near.head || i18t('tb_untitled')) : '';
  return i18t(beforeK == null ? (n ? 'tb_drop_after' : 'tb_drop_after_un') : (n ? 'tb_drop_before' : 'tb_drop_before_un'), { n, head: name });
}
function tbMoveSectionTo(k, beforeK) {
  const nb = tbBlocksWithSecAt(k, beforeK); if (!nb) return false;
  if (JSON.stringify(nb.map(b => b._k)) === JSON.stringify(_tb.blocks.map(b => b._k))) return false;
  const snap = _tb.blocks.slice();
  _tb.blocks = nb;
  tbTouch(); tbPaint(); tbFocus(k, { scroll: true, keepTab: _tb.tab === 'outline' });
  const after = tbBlocksSig(); const sec = tbSectionAt(k);
  const n = sec ? tbPaperNo(sec) : '';
  toast(i18t(n ? 'tb_moved' : 'tb_moved_un', { head: (sec && sec.head) || i18t('tb_untitled'), n }), 'ok', { action: { get label() { return i18t('tb_undo'); }, onClick: () => {
    if (tbBlocksSig() !== after) { toast(i18t('tb_move_undo_late'), 'warn'); return; }
    _tb.blocks = snap; tbTouch(); tbPaint(); tbFocus(k, { scroll: true, keepTab: _tb.tab === 'outline' }); toast(i18t('tb_undone'), 'ok');
  } } });
  return true;
}
function tbMoveSection(k, d) {
  const secs = tbMovableSecs(); const i = secs.findIndex(s => s.k === k);
  if (i < 0) return false;
  if (d < 0) return i > 0 ? tbMoveSectionTo(k, secs[i - 1].k) : false;
  if (i >= secs.length - 1) return false;
  return tbMoveSectionTo(k, i + 2 < secs.length ? secs[i + 2].k : null);
}

/* ---- THE GRIP: DRAG THE WHOLE SECTION ----
   Pointer events, so a mouse, a pen and a finger on the iPad all drag the same
   way (the grip carries touch-action:none). The section is lifted as a copy
   that follows the hand, the original fades where it stood, and a green line
   says where it will land and the number it will take. Esc or a cancelled
   pointer puts everything back; nothing moves until the hand lets go. */
let _tbDrag = null; let _tbDragBound = false;
function tbDragEnd(drop) {
  const d = _tbDrag; if (!d) return; _tbDrag = null;
  [d.ghost, d.line, d.lab].forEach(e => { if (e && e.parentNode) e.parentNode.removeChild(e); });
  if (d.src) d.src.classList.remove('is-lifting');
  document.removeEventListener('keydown', d.onKey, true);
  if (drop && d.moved && d.target !== undefined) tbMoveSectionTo(d.k, d.target);
}
function tbDragStart(e, grip) {
  if (_tbDrag || (e.button != null && e.button !== 0)) return;
  const k = Number(grip.getAttribute('data-tb-grip'));
  const src = document.querySelector(`[data-tb-sec="${k}"]`); if (!src) return;
  e.preventDefault();
  try { grip.setPointerCapture && grip.setPointerCapture(e.pointerId); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbDragStart', _);}
  const r = src.getBoundingClientRect();
  const scroller = (() => { let p = src.parentElement; while (p && p !== document.body) { const o = getComputedStyle(p).overflowY; if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p; p = p.parentElement; } return null; })();
  _tbDrag = { k, src, grip, x0: e.clientX, y0: e.clientY, dy: e.clientY - r.top, left: r.left, width: r.width, moved: false, target: undefined, scroller,
    onKey: ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); tbDragEnd(false); } } };
  document.addEventListener('keydown', _tbDrag.onKey, true);
}
function tbDragMove(e) {
  const d = _tbDrag; if (!d) return;
  if (!d.moved) {
    if (Math.abs(e.clientY - d.y0) < 4 && Math.abs(e.clientX - d.x0) < 4) return;
    d.moved = true;
    const g = d.src.cloneNode(true);
    g.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
    g.querySelectorAll('[contenteditable]').forEach(x => x.setAttribute('contenteditable', 'false'));
    [...g.querySelectorAll('*'), g].forEach(x => [...x.attributes].forEach(a => { if (/^data-/.test(a.name)) x.removeAttribute(a.name); }));
    g.className = 'tb-lifted'; g.setAttribute('aria-hidden', 'true');
    g.style.left = (d.left + 18) + 'px'; g.style.width = Math.max(200, d.width - 36) + 'px';
    d.ghost = g; document.body.appendChild(g);
    d.line = document.createElement('div'); d.line.className = 'tb-dropline'; document.body.appendChild(d.line);
    d.lab = document.createElement('span'); d.lab.className = 'tb-droplab'; d.lab.setAttribute('role', 'status'); document.body.appendChild(d.lab);
    d.src.classList.add('is-lifting');
  }
  d.ghost.style.top = (e.clientY - d.dy) + 'px';
  /* near the scroller's edge the paper scrolls under the hand */
  if (d.scroller) { const sr = d.scroller.getBoundingClientRect();
    if (e.clientY < sr.top + 48) d.scroller.scrollTop -= 14; else if (e.clientY > sr.bottom - 48) d.scroller.scrollTop += 14; }
  /* the nearest gap between whole sections */
  const secs = tbMovableSecs();
  const els = secs.map(s => ({ k: s.k, el: document.querySelector(`[data-tb-sec="${s.k}"]`) })).filter(x => x.el);
  if (!els.length) return;
  /* only a gap the reader can see is a place to drop; the edge scroll brings the rest */
  const vis = d.scroller ? d.scroller.getBoundingClientRect() : { top: 0, bottom: (window.innerHeight || 0) };
  let best = null;
  els.forEach((x, i) => { const rr = x.el.getBoundingClientRect();
    const gap = [{ y: rr.top, before: x.k }];
    if (i === els.length - 1) gap.push({ y: rr.bottom, before: null });
    gap.forEach(g => { if (g.y < vis.top || g.y > vis.bottom) return; const dist = Math.abs(e.clientY - g.y); if (!best || dist < best.dist) best = { ...g, dist }; }); });
  if (!best) { d.target = undefined; d.line.style.display = d.lab.style.display = 'none'; return; }
  /* the section's own place — just before itself or just before the one after it — is no move */
  const at = secs.findIndex(s => s.k === d.k);
  const same = best.before === d.k || (best.before == null ? at === secs.length - 1 : (secs[at + 1] && secs[at + 1].k === best.before));
  d.target = same ? undefined : best.before;
  const words = same ? '' : tbSecDropWords(d.k, best.before);
  d.line.style.display = d.lab.style.display = words ? '' : 'none';
  if (!words) return;
  d.line.style.left = d.left + 'px'; d.line.style.width = d.width + 'px'; d.line.style.top = (best.y - 1) + 'px';
  d.lab.textContent = words;
  d.lab.style.top = (best.y - 12) + 'px';
  d.lab.style.left = Math.max(d.left + 12, d.left + d.width - d.lab.offsetWidth - 12) + 'px';
}

/* ---- LEAVING, AND THE LADDER WALKED DOWN RATHER THAN UP (17 Sep 2026) ----
   With the draft kept, the old warning said something untrue: the edits since
   the last save are not lost. So the blocking dialog is spent only where it is
   still the honest answer — a draft this browser REFUSED to keep — and the
   ordinary way out takes the rung below it, a transient confirmation. Question
   2 of the six: the cheapest channel that carries the fact. */
function tbLeave(then) {
  const go = () => { tbGutter(false); if (typeof then === 'function') then(); else openTemplateLibDetail(_tb.tid); };
  if (!_tb.dirty) return go();
  /* THE PENDING KEEP IS SPENT BEFORE ANYTHING ELSE. Leaving inside the
     debounce window must not be the one press that loses the sentence the
     timer was still holding. */
  if (tbKeepNow()) { toast(i18t('tb_kept_toast'), 'ok'); return go(); }
  (typeof confirmDialog === 'function'
    ? confirmDialog({ get title(){ return i18t('tb_leave_without_saving'); }, message: i18t('tb_leave_lost'), confirmLabel: i18t('tb_leave_go'), danger: true })
    : Promise.resolve(true)).then(ok => { if (ok) go(); }).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbLeave', err));
}

async function tbSave(quiet, o = {}) {
  const me = _tb; if (!me) return false;
  /* what is sent, so a change typed while it is on its way is not called saved (it is saved by the next turn) */
  const sig = tbDraftBase(me.blocks, me.fields);
  try {
    await api(`templates/${me.tid}/versions/${me.vid}`, 'PUT', {
      blocks: me.blocks.map((b, i) => tbBlockOut(b, i)),
      fields: me.fields.map((f, i) => ({ ...f, orderIndex: i, humanReviewed: true })),
    }, o.auto ? { quiet: true } : undefined);
    if (_tb !== me) return true;
    /* The version now holds exactly this, so the kept draft is spent: leaving
       it behind would put these same words back on the next open as though
       they were unsaved, and a later one over a colleague's save. */
    if (tbDraftBase(me.blocks, me.fields) === sig) tbDraftSettled(); else tbAutoSoon();
    me.autoFail = null;
    if (!quiet) { toast(i18t('tb_draft_saved')); }
    tbPatchDirty();
    return true;
  } catch (e) {
    /* the quiet save says a failure once a sitting and tries again; a pressed Save says it every time */
    if (!o.auto) toast(e.message, 'err');
    else if (_tb === me) { if (!me.autoFail) toast(i18t('tb_auto_failed'), 'warn'); me.autoFail = String((e && e.message) || '') || 'failed'; tbAutoSoon(TB_AUTOSAVE_RETRY_MS); }
    return false;
  }
}
/* ---- THE SERVER KEEPS THE DRAFT TOO, BY ITSELF (user testing, 2 Dec 2026: "Builder drafts must save to the server
   automatically, not only in this browser"; a save once failed with "could not be reached") ----
   A few seconds after the last change the version is saved quietly through the ONE save (tbSave, auto). A failure is
   said ONCE a sitting and tried again; the browser's kept draft stands meanwhile, so nothing typed is lost. */
const TB_AUTOSAVE_MS = 4000;
const TB_AUTOSAVE_RETRY_MS = 15000;
let _tbAutoTimer = null;
function tbAutoSoon(ms) {
  if (_tbAutoTimer) clearTimeout(_tbAutoTimer);
  const me = _tb;
  _tbAutoTimer = setTimeout(() => { _tbAutoTimer = null; if (_tb === me) Promise.resolve(tbAutoSave()).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbAutoSoon', err)); }, ms || TB_AUTOSAVE_MS);
}
async function tbAutoSave() {
  const me = _tb;
  if (!me || !me.dirty || me.saving || !me.tid || !me.vid) return false;
  if (typeof API_MODE === 'function' && !API_MODE()) return false;
  me.saving = true;
  try { return await tbSave(true, { auto: true }); } finally { me.saving = false; }
}

/* Publish goes THROUGH the Design step — never around it (decision 2 in
   DESIGN-contract-designer.md). The step carries the change-note field and
   the publish call; with a company default already saved it opens
   pre-dressed and Publish is one click. */
function tbPublish() {
  /* THE QUESTION COMES BEFORE THE SAVE (24 Sep 2026): "Keep writing" leaves the draft exactly as it was. One pop-up
     for the whole publish (23 Nov 2026): it opens on Check, which says what is open and what is fine. */
  tbFactsFields();   /* every fact checked has its field before the check reads the paper (MK-527 fix 4) */
  const open = tbOpenItems();
  /* nothing open, no question about it: the one pop-up opens on its second step, How it looks (Back shows the check) */
  if (!open.length) { if (_tb) _tb._pub = { items: [], name: tbHeadFacts().name, note: '' }; return tbPublishGo(); }
  tbPublishAsk(open);
}
async function tbPublishGo() {
  /* a check that BLOCKS is asked again here, whichever press reached it (MK-527 fix 3: a plain [gap]; no signature block) */
  const stop = tbOpenItems().filter(x => x.blocks);
  if (stop.length) { tbPublishAsk(tbOpenItems()); return; }
  /* no marker HaTi put in the wording stops a publish: each has its field before the save */
  tbMarkersAdopt();
  if (!await tbSave(true)) return;
  return tbLookAsk();
}
/* HOW SHOULD IT LOOK? ONE CLEAR CHOICE AFTER PUBLISH (owner, 14 Nov 2026: "Do not skip it but have an option that is clear
   as day to choose between design or skipping designing it"). Use our company look (chosen first) publishes at once in
   the look an admin set in Settings, or the look of the stream the paper is filed in; Design it now opens the design
   step for this paper alone. Neither ever changes the company look (that is an admin's, in Settings). With no company
   look set yet, the first choice says so and Design it now is chosen. */
async function tbLookAsk() {
  if (typeof refreshOrgBranding === 'function') { try { await refreshOrgBranding(); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbLookAsk', _); /* the choice still opens */ } }
  if (!_tb) return;
  const st = _tb._pub || (_tb._pub = { items: [], name: tbHeadFacts().name, note: '' });
  st.name = tbHeadFacts().name; st.org = window.ORG_BRANDING || null;
  const o = Object.assign(tbPubOpts(2, st), { focus: 'input[name="tb-look"]:checked' });
  if (document.querySelector('#modal-root #tb-pub')) lgpRepaint(o); else lgpOpen(o);
  tbPubWire(2);
}
/* PUBLISHED: DRAFT A CONTRACT FROM IT (owner, 14 Nov 2026, part 11): the new paper is on the shelf; the one black button
   goes back to the New agreement page with it already chosen, the other to Our paper where it is kept. */
function tbPublishedLand(tid, name, vn) {
  const st = (_tb && _tb._pub) || { name };
  const secs = _tb ? tbSections() : [];
  Object.assign(st, { name, vn, secs: secs.length, written: secs.filter(x => !tbSectionOwes(x)).length, tid });
  const o = tbPubOpts(3, st);
  if (document.querySelector('#modal-root #tb-pub')) lgpRepaint(o); else lgpOpen(o);
  tbPubWire(3, { tid });
}
function tbPubWire(step, x = {}) {
  const st = _tb && _tb._pub;
  const on = (id, fn) => document.getElementById(id)?.addEventListener('click', e => { e.preventDefault(); fn(e); });
  if (step === 1 && st) {
    document.querySelectorAll('#tb-pub [data-tb-pq]').forEach(b => b.addEventListener('click', e => {
      e.preventDefault();
      const it = st.items[Number(b.getAttribute('data-tb-pq'))];
      /* fixed IN the check, which reads itself again (bug 14): the title on top, the signature block at the end */
      if (it && (it.kind === 'sig' || it.kind === 'title' || it.kind === 'gaps')) { if (it.kind === 'sig') tbFixSig(); else if (it.kind === 'gaps') { tbGapsAllToFields(); tbPaint(); } else tbFixTitle();
        lgpRepaint(tbPubOpts(1, Object.assign(st, { items: tbOpenItems() }))); tbPubWire(1); return; }
      closeModal(); if (!it) return;
      if (it.kind === 'stream') tbMetaOpen('stream');
      else if (it.kind === 'empty' || it.kind === 'dev') tbFocus(it.k, { scroll: true });
      else if (it.kind === 'cands' || it.kind === 'blanks') tbSetTab('blanks');
      else if (it.kind === 'missing') tbSetTab('playbook');
      else if (it.kind === 'clash' && it.f.kind === 'company') { const n = tbCompanyToBlank(it.f.name); tbPaint(); toast(i18tn('tb_pq_blanked', n, { n, name: it.f.name }), 'ok'); }
      else if (it.kind === 'clash' && it.f.kind === 'names' && tbNamesFixWords(it)) { const n = tbNamesUseDefined(it.f); tbPaint(); toast(i18tn('tb_pq_named', n, { n }), 'ok'); }
      else if ((it.kind === 'clash' || it.kind === 'price') && it.k != null) tbFocus(it.k, { scroll: true });
      else if (it.kind === 'sig2') { const el = document.querySelectorAll('.tb-sig')[1]; if (el && typeof window.landOn === 'function') window.landOn(el, { block: 'center', focus: false }); }
    }));
    document.querySelectorAll('#tb-pub [data-tb-pq-refused]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); closeModal(); tbSetTab('blanks'); }));
    on('tb-pq-keep', () => closeModal());
    on('tb-pq-go', () => { Promise.resolve(tbPublishGo()).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbPubWire (1)', err)); });
    return;
  }
  if (step === 2 && st) {
    const pick = () => (document.querySelector('input[name="tb-look"]:checked') || {}).value || 'design';
    const go = document.getElementById('tb-look-go');
    document.querySelectorAll('input[name="tb-look"]').forEach(r => r.addEventListener('change', () => {
      st.look = pick(); if (go) go.textContent = i18t(pick() === 'company' ? 'tb_look_publish' : 'tb_look_next'); }));
    on('tb-look-x', () => closeModal());
    on('tb-look-back', () => { st.note = String((document.getElementById('tb-look-note') || {}).value || ''); st.look = pick();
      lgpRepaint(tbPubOpts(1, Object.assign(st, { items: tbOpenItems() }))); tbPubWire(1); });
    go?.addEventListener('click', async e => {
      e.preventDefault();
      const changeNote = String((document.getElementById('tb-look-note') || {}).value || '').trim();
      if (pick() === 'design') { closeModal(); return tbDesignStepGo(changeNote); }
      if (typeof busySet === 'function') busySet(go, i18t('ds_publishing'));
      try {
        /* design: null = this paper wears no look of its own: its stream's, else the company's */
        const r = await api(`templates/${_tb.tid}/versions/${_tb.vid}/publish`, 'POST', { changeNote, design: null });
        /* its warnings said once, in one alert (bug 21), never one each */
        const W = (r.warnings || []).filter(Boolean);
        if (W.length) toast(W.length > 1 ? i18tn('tb_pub_warn_n', W.length - 1, { first: W[0], n: W.length - 1 }) : W[0], 'warn');
        st.refused = null;
        if (typeof tplLibRefresh === 'function') { try { await tplLibRefresh(); } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbPubWire (2)', _); /* the landing still opens */ } }
        tbPublishedLand(_tb.tid, st.name, r.versionNumber);
      } catch (err) {
        go.disabled = false; go.textContent = i18t('tb_look_publish');
        /* ONE LIST IN THE DIALOG, NEVER A PILE OF ALERTS (brief 2 Dec 2026, bug 21: "about 10 red messages piled on top of
           the dialog and the Publish button"): the server's refusals go back to the check step, grouped, each with Show */
        st.refused = ((err.data && err.data.problems) || [err.message]).map(x => String(x || '')).filter(Boolean);
        lgpRepaint(tbPubOpts(1, Object.assign(st, { items: tbOpenItems() }))); tbPubWire(1);
      }
    });
    return;
  }
  if (step === 3) {
    const tid = x.tid || (st && st.tid);
    /* a paper built for a request drafts FROM THAT REQUEST (bug 6): its words in the form, linked to it, never picked again */
    on('tb-pub-draft', () => {
      /* THE FACTS CHECKED IN THE POP-UP FILL THE FORM'S BOXES (owner, 3 Dec 2026): each box by the fact its name reads as */
      const facts = _tb && _tb.facts, prefill = facts && typeof factsPrefillFor === 'function' ? factsPrefillFor((_tb.fields || []).map(f => ({ key: f.fieldKey, label: f.label, type: f.fieldType })).concat([{ key: 'side', maps: 'category' },
        /* the form's own deal boxes too (5 Dec 2026, seen on the real page: "Nordic Snow AB" and the dates were read but
           the form said "not said yet" — only the template's fields were offered); the value only by its own period rule */
        { key: 'counterparty', label: 'Counterparty' }, { key: 'value', label: 'Contract value total', type: 'number' },
        { key: 'effDate', label: 'Start date', type: 'date' }, { key: 'expiry', label: 'End date', type: 'date' }]), facts) : {};
      const rid = (typeof window.intakeBuildingFor === 'function') ? window.intakeBuildingFor(tid) : null;
      if (rid && typeof window.intakeDraft === 'function'){ closeModal(); return window.intakeDraft(rid, { kind: 'lib', id: tid, name: (st && st.name) || '', prefill }); }
      /* the words go with their reading, so each filled box quotes the words it came from — never "the paper's own" for
         what the person said (5 Dec 2026, seen on the real page: Nordic Snow AB tagged as the paper's own) */
      const asked = typeof scratchWordsOff === 'function' ? scratchWordsOff((_tb && _tb.said) || '') : ((_tb && _tb.said) || '');
      let words = null;
      try { if (asked && typeof draftWordsRead === 'function') words = { what: (st && st.name) || '', who: typeof caDraftWith === 'function' ? caDraftWith(asked) || '' : '', known: false, purpose: '', facts: draftWordsRead(asked) }; } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbPubWire (3)', _); words = null; }
      /* the dates the facts pop-up read off "1 Nov–31 Mar" carry the words they were read from, as the facts showed them */
      const FQ = (facts && facts.Q) || {};
      if (words) [['effDate', 'start', 'start'], ['expiry', 'term', 'end']].forEach(([box, fk, qk]) => {
        if (prefill[box] && FQ[qk] && FQ[qk].q && !words.facts.some(f => f.k === fk)) words.facts.push({ k: fk, say: prefill[box], quote: FQ[qk].q, put: { [box]: prefill[box] } }); });
      if (typeof openNewAgreement === 'function') openNewAgreement({ pick: { kind: 'lib', id: tid }, ...(Object.keys(prefill).length ? { prefill, asked, ...(words ? { words } : {}) } : {}) }); });
    on('tb-pub-shelf', () => { closeModal(); if (typeof openTemplateLibDetail === 'function') Promise.resolve(openTemplateLibDetail(tid)).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbPubWire (4)', err)); });
  }
}
/* DESIGN IT NOW: the design step, for this paper alone */
function tbDesignStepGo(changeNote) {
  tbGutter(false);   /* the Design step is its own page; onBack repaints this one, which paints it on again */
  Promise.resolve(openDesignStep({
    changeNote: changeNote || '',
    mode: 'publish',
    tid: _tb.tid, vid: _tb.vid, versionNumber: _tb.versionNumber,
    templateName: _tb.template.name,
    form: {
      blocks: _tb.blocks.map((b, i) => tbBlockOut(b, i)),
      fields: _tb.fields, values: {},
    },
    onBack: () => tbPaint(),
  })).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:tbDesignStepGo', err));
}

/* ---------- field editor modal ---------- */
function tbFieldModal(index, presetKey) {
  const f = index != null ? { ..._tb.fields[index] } : {
    fieldKey: '', label: presetKey ? String(presetKey).replace(/_/g, ' ') : '', section: '', fieldType: 'short_text', control: 'free',
    options: [], required: false, defaultValue: '', helpText: '',
    detectionConfidence: 'manual', humanReviewed: true,
  };
  const types = Object.entries(window.FIELD_LIB || {}).map(([k, v]) =>
    `<option value="${k}"${f.fieldType === k ? ' selected' : ''}>${v.label}</option>`).join('');
  /* THE ONE EDIT POP-UP, THE LEGORA WAY (f1118): eight lines are more than fit, so TWO STEPS — the question (its
     label, type, how it is answered, the approved options, required) then its default and help (default, section,
     help text) — both in the one form, so Save reads every line wherever the reader stands. Same ids, same checks. */
  const line = (k, ctl, o) => `<label class="lgp-row${o && o.tall ? ' is-tall' : ''}"${o && o.id ? ` id="${o.id}"` : ''}${o && o.hide ? ' style="display:none"' : ''}><span class="lgp-k">${k}</span><span class="lgp-v">${ctl}</span></label>`;
  const stepsHtml = at => [i18t('tbf_step_question'), i18t('tbf_step_more')].map((n, i) => i + 1 === at ? `<b>${esc(n)}</b>` : esc(n)).join(' · ');
  openModal(`<form class="lgp" id="tbf-form" novalidate>
    <div class="lgp-hd"><div class="lgp-ht"><h3 class="lgp-h">${i18t(index != null ? 'tb_field_edit' : 'tb_field_add')}</h3>
      <p class="lgp-sub lgp-steps" id="tbf-steps">${stepsHtml(1)}</p></div>
      <button type="button" class="lgp-x" data-lgp-close tabindex="-1" aria-label="${esc(i18t('lgp_close'))}">${typeof icon === 'function' ? icon('x', 'w-4 h-4') : ''}</button></div>
    <div class="lgp-bd">
    <div id="tbf-step-1">
      ${line(i18t('tb_label'), `<input id="tbf-label" class="lgp-in" autocomplete="off" maxlength="200" value="${esc(f.label)}" placeholder="${esc(i18t('tb_ph_label'))}">`)}
      ${line(i18t('tb_type'), `<select id="tbf-type" class="lgp-in">${types}</select>`)}
      ${line(i18t('tb_answers'), `<select id="tbf-control" class="lgp-in">
            <option value="free"${f.control === 'free' ? ' selected' : ''}>${i18t('tb_free')}</option>
            <option value="guided"${f.control === 'guided' ? ' selected' : ''}>${i18t('tb_guided')}</option>
          </select>`)}
      ${line(`${i18t('tb_approved_options')} <span class="lgp-tsub">${i18t('tb_one_per_line')}</span>`, `<textarea id="tbf-options" class="lgp-in is-area" rows="3">${esc(f.options.join('\n'))}</textarea>`, { tall: true, id: 'tbf-optwrap', hide: f.control !== 'guided' })}
      <label class="lgp-tick"><input type="checkbox" id="tbf-required" ${f.required ? 'checked' : ''}><span class="lgp-tl">${i18t('tb_required')}</span></label>
    </div>
    <div id="tbf-step-2" hidden>
      ${line(i18t('tb_default_value'), `<input id="tbf-default" class="lgp-in" autocomplete="off" maxlength="2000" value="${esc(f.defaultValue)}" placeholder="e.g. {{org.company_name}}">`)}
      ${''/* OUR SIDE, ONE PRESS (user testing, 2 Dec 2026: "Depositor Legal Name and Address … should fill automatically from a
             company record for our side"): the blank takes our company's details from Settings › Company on every new
             contract, chosen in words, never typed as code */}
      <div class="tbf-org" style="display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 6px">${[['company_name', 'tbf_org_name'], ['address', 'tbf_org_addr'], ['registration_number', 'tbf_org_reg']]
        .map(([k, w]) => `<button type="button" class="ui-btn ui-btn-sm" data-tbf-org="${k}">${esc(i18t(w))}</button>`).join('')}</div>
      <p class="lgp-small">${esc(i18t('tb_supports_org'))}</p>
      ${line(i18t('tb_section'), `<input id="tbf-section" class="lgp-in" autocomplete="off" maxlength="200" value="${esc(f.section)}" placeholder="${esc(i18t('tb_ph_section'))}">`)}
      <p class="lgp-small">${i18t('tb_groups_form')}</p>
      ${line(i18t('tb_help_text'), `<input id="tbf-help" class="lgp-in" autocomplete="off" maxlength="1000" value="${esc(f.helpText)}" placeholder="${i18t('tb_shown_under_input')}">`)}
    </div>
    </div>
    <div class="lgp-ft"><button type="button" class="ui-btn lgp-back" id="tbf-back" hidden>‹ ${esc(i18t('lgp_back'))}</button>
      <span class="lgp-note" id="tbf-keyprev" style="font-family:var(--font-mono)">${f.fieldKey ? `{{${esc(f.fieldKey)}}}` : ''}</span><span class="lgp-sp"></span>
      <button type="button" id="tbf-next" class="ui-btn ui-btn-primary lgp-go">${esc(i18t('lgp_next_step'))}</button>
      <button type="button" id="tbf-save" class="ui-btn ui-btn-primary lgp-go" hidden>${i18t(index != null ? 'tb_field_save' : 'tb_field_add')}</button>
      <button type="button" data-dlg-cancel class="ui-btn" data-press="close-modal">${i18t('act_cancel')}</button>
    </div></form>`, { maxWidth: window.LGP_W || '480px', ownFrame: true, label: i18t(index != null ? 'tb_field_edit' : 'tb_field_add') });
  const step = n => { const one = n === 1;
    document.getElementById('tbf-step-1')?.toggleAttribute('hidden', !one); document.getElementById('tbf-step-2')?.toggleAttribute('hidden', one);
    document.getElementById('tbf-back')?.toggleAttribute('hidden', one); document.getElementById('tbf-next')?.toggleAttribute('hidden', !one);
    document.getElementById('tbf-save')?.toggleAttribute('hidden', one);
    const st = document.getElementById('tbf-steps'); if (st) st.innerHTML = stepsHtml(n); };
  document.querySelectorAll('[data-tbf-org]').forEach(bt => bt.addEventListener('click', () => {
    const d = document.getElementById('tbf-default'); if (d) d.value = '{{org.' + bt.getAttribute('data-tbf-org') + '}}'; }));
  document.getElementById('tbf-next')?.addEventListener('click', () => step(2));
  document.getElementById('tbf-back')?.addEventListener('click', () => step(1));
  document.getElementById('tbf-control')?.addEventListener('change', e => {
    document.getElementById('tbf-optwrap').style.display = e.target.value === 'guided' ? '' : 'none';
  });
  document.getElementById('tbf-label')?.addEventListener('input', e => {
    if (index == null) document.getElementById('tbf-keyprev').textContent = '{{' + tbKeyFromLabel(e.target.value) + '}}';
  });
  document.getElementById('tbf-save')?.addEventListener('click', () => {
    const label = document.getElementById('tbf-label').value.trim();
    if (!label) { step(1); toast(i18t('tb_field_needs_label'), 'err'); return; }
    const control = document.getElementById('tbf-control').value;
    const options = document.getElementById('tbf-options').value.split('\n').map(s => s.trim()).filter(Boolean);
    if (control === 'guided' && !options.length) { step(1); toast(i18t('tb_guided_needs_option'), 'err'); return; }
    const next = {
      ...f, label, control, options: control === 'guided' ? options : [],
      fieldType: document.getElementById('tbf-type').value,
      required: document.getElementById('tbf-required').checked,
      defaultValue: document.getElementById('tbf-default').value.trim(),
      section: document.getElementById('tbf-section').value.trim(),
      helpText: document.getElementById('tbf-help').value.trim(),
      humanReviewed: true,
    };
    if (index == null) next.fieldKey = tbKeyFromLabel(label);
    if (index != null) _tb.fields[index] = next; else _tb.fields.push(next);
    tbTouch(); closeModal(); tbPaint();
  });
}

/* ---------- branding panel (org-level, rendered on every template) ----------
   THE BAR HAS LEFT THE BUILDER (owner, 14 Nov 2026: "the Branding, org-wide bar goes from the Builder"): editing it
   from inside one paper changed every contract's header and footer. The company's look is set only in Settings, by
   an admin (How our contracts look); the page draws no #tb-branding, so this painter finds no host and does nothing. */
let _tbBrandOpen = false;
async function tbPaintBranding() {
  const host = document.getElementById('tb-branding');
  if (!host) return;
  let b = null;
  try { b = (await api('org/branding')).branding; } catch (_) { globalThis.hatiQuiet?.('views/templatebuilder:tbPaintBranding', _);}
  b = b || { logoUrl: null, companyName: '', registrationNumber: '', address: '', defaultFooterText: '' };
  const INP = 'width:100%;border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);height:var(--field-h);padding:0 var(--field-pad-x);font:inherit;font-size:var(--field-size);outline:none';
  /* ONE LINE UNDER THE PAPER (round 21 draws the paper ending with its
     wording; check #1, 19 Oct 2026): the company's letterhead is folded to
     its name until pressed — the same form inside, kept open across repaints */
  host.innerHTML = `<details class="tb-bf"${_tbBrandOpen ? ' open' : ''}>
    <summary style="display:flex;align-items:center;gap:10px;cursor:pointer;list-style:none">
      <h4 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-card);margin:0">${i18t('tb_branding')}</h4>
      <span style="font-size:var(--t-label);color:${(typeof newLookOn==='function'&&newLookOn())?'var(--color-neutral-400)':'var(--color-neutral-600)'}">${i18t('tb_org_wide')}</span>
      <span style="flex:1"></span>${icon('chevD', 'w-3.5 h-3.5')}
    </summary>
    <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;margin-top:10px">
      <div style="flex:none;display:flex;flex-direction:column;gap:6px;align-items:center">
        <div style="width:120px;height:64px;border:1px dashed var(--color-divider);border-radius:var(--radius);display:grid;place-items:center;overflow:hidden;background:var(--color-bg)">
          ${b.logoUrl ? `<img src="${esc(b.logoUrl)}" alt="logo" style="max-width:100%;max-height:100%">` : `<span style="font-size:var(--t-label);color:var(--color-neutral-500)">${i18t('tb_no_logo')}</span>`}
        </div>
        <input type="file" id="tb-logo-file" accept="image/png,image/jpeg,image/webp,image/svg+xml" style="display:none">
        <button id="tb-logo-btn" class="ui-btn ui-btn-sm">${icon('upload', 'w-3 h-3')} ${i18t(b.logoUrl ? 'tb_logo_replace' : 'tb_logo_upload')}</button>
      </div>
      <div style="min-width:260px;flex:1;display:grid;grid-template-columns:1fr 1fr;gap:var(--s-2)">
        <input id="tb-b-name" style="${INP}" placeholder="${i18t('tb_company_name')}" value="${esc(b.companyName)}">
        <input id="tb-b-reg" style="${INP}" placeholder="${i18t('tb_reg_number')}" value="${esc(b.registrationNumber)}">
        <input id="tb-b-addr" style="${INP};grid-column:1/-1" placeholder="${i18t('tb_reg_address')}" value="${esc(b.address)}">
        <input id="tb-b-footer" style="${INP};grid-column:1/-1" placeholder="${esc(i18t('tb_ph_footer', { where: jxName() }))}" value="${esc(b.defaultFooterText)}">
        <div style="grid-column:1/-1;display:flex;justify-content:flex-end">
          <button id="tb-b-save" class="ui-btn ui-btn-sm">${i18t('tb_save_branding')}</button>
        </div>
      </div>
    </div></details>`;
  host.querySelector('details.tb-bf')?.addEventListener('toggle', e => { _tbBrandOpen = !!e.target.open; });
  const save = async (logoUrl) => {
    try {
      /* a look change waits for a second admin (the one writer: lookSaveOrSend, js/views/designstep.js) */
      const body = {
        logoUrl: logoUrl !== undefined ? logoUrl : b.logoUrl,
        companyName: document.getElementById('tb-b-name').value.trim(),
        registrationNumber: document.getElementById('tb-b-reg').value.trim(),
        address: document.getElementById('tb-b-addr').value.trim(),
        defaultFooterText: document.getElementById('tb-b-footer').value.trim(),
      };
      const how = typeof window.lookSaveOrSend === 'function' ? await window.lookSaveOrSend(body) : (await api('org/branding', 'PUT', body), 'saved');
      toast(i18t(how === 'sent' ? 'cl_ap_done_send' : 'tb_branding_saved'), 'ok'); Promise.resolve(tbPaintBranding()).catch(err => globalThis.hatiQuiet?.('views/templatebuilder:save (2)', err));
    } catch (e) { toast(e.message, 'err'); }
  };
  document.getElementById('tb-b-save')?.addEventListener('click', () => save());
  document.getElementById('tb-logo-btn')?.addEventListener('click', () => document.getElementById('tb-logo-file').click());
  document.getElementById('tb-logo-file')?.addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 500 * 1024) { toast(i18t('tb_logo_500kb'), 'err'); return; }
    const r = new FileReader();
    r.onload = () => save(String(r.result));
    r.readAsDataURL(file);
  });
}

/* The readings are published and the screen is not: a check drives tbSections
   and tbCoverage over a block list it wrote itself, with no builder open. */
Object.assign(window, {
  tbKeepAllBlanks, tbProposedListHtml,
  tbDefinedNames, tbPartyNamesSay, tbClashes, tbCompanyToBlank,
  TB_TOPIC_STOP, tbLibScore, tbLibHomeIs, tbLibOnePerTopic,
  TB_AUTOSAVE_MS, TB_AUTOSAVE_RETRY_MS, tbAutoSoon, tbAutoSave,
  TB_MARK_RE, TB_FIELD_KEY_RE, tbFieldKeyOf, tbMarkerWords, tbMarkerField, tbMarkersUnfielded, tbMarkersAdopt, tbGapsToMarkers, tbGapsAllToFields, tbPlainGaps, tbFactsFields, tbTitleIndex, tbWholeTargetOf, tbWholeSwap, TB_WQ_SETTLE_MS, tbLibWords, tbRoleWords, tbPbKind, TB_PB_BY_NAME, tbFixAllBlanks, tbMarkerToWords, tbScopeAll, tbScopeLabel, tbScopeToggle, tbWholeStart, tbWholeAnswer, tbWholeWrite, tbWholeStop, tbWholeApplyAll, tbWholeDiscardAll, tbWholeOneByOne, tbWholePending, tbWholeLaneHtml, TB_WHOLE_Q_MAX, tbOlFilter, tbApplyZoom, tbMoreBtnHtml, tbMoreToggle, tbMoreClose, tbDeleteAsk, tbEverPublished, tbMayDelete, tbLookAsk, tbPublishedLand, tbDesignStepGo, openTemplateBuilder, tbCardWording, TB_BLOCK_META, TB_PB_KEY, TB_ASK_MAX, TB_BLANK_TYPE, TB_RAIL_MIN, TB_CHIP_ASK,
  tbSplit, tbFitSplit, tbWireSplit, TB_SPLIT_KEY, TB_FMIN, TB_FMAX, TB_LEFT_MIN, TB_RIGHT_MIN, TB_GAP,
  tbSections, tbSectionText, tbDropExtraBody, tbKindOf, tbLibraryFor, tbLibraryOffers, tbCoverage, tbCoverageOf, tbFinderOf, tbSectionFor, tbMarksOf, tbMarksHtml, tbPbKey, tbStandardFor, tbPrecedentFor,
  tbFocus, tbSetTab, tbRailFits, tbNextEmpty, tbQuestionFor, tbChipsHtml, tbReadEditable, tbPaint, tbPaintRail, tbSend, tbAccept, tbOutlineAdd, tbTurn, tbSetWalk,
  /* The kept draft: the store, its one funnel and the one reading of what the
     strip says — published for the same reason as the rest of this line, so a
     check can drive them without a builder open. */
  TB_DRAFT_KEY, TB_DRAFT_MAX, TB_DRAFT_MS, tbDraftId, tbDraftBase, tbDraftRead, tbDraftKeep, tbDraftDrop,
  tbTouch, tbKeepNow, tbDirtyLine, tbDirtyHtml, tbAdopt, tbDropDraft, tbLeave, tbSave,
  /* A copied document on the paper (24 Sep 2026): the block's two shapes, its
     words, and the chips drawn into — and read back out of — its markup. */
  tbBlockCopy, tbBlockOut, tbBlockText, tbRichChipsHtml, tbReadRich, tbPaperHtml,
  /* One door to standards (24 Sep 2026): the start each door hands over,
     Copilot's first move for it, the one word-replacing act, the head's
     name / category / stream, and the question Publish asks. */
  tbStartWith, tbOutlineFrom, tbSourceOf, tbReplaceWords, tbPlaces, tbTextBlocks, tbBlankCandidates, tbVariantsOk, tbBlanksFirst, tbMakeBlanks,
  tbCandNote, tbPutBack, tbSectionForClause, tbCompareFirst, tbAddStandard, tbCandsCardHtml, tbContractCardHtml,
  TB_CAND_MAX, TB_CAND_CHUNK, TB_CAND_SHOWN,
  tbHeadFacts, tbHeadHtml, tbPaintHead, tbMetaOpen, tbOpenItems, tbOpenItemLine, tbPublishAskHtml, tbPublishAsk, tbPublish, tbPublishGo, TB_PQ_NAMED,
  tbSectionOwes, tbMissingStandards,
  /* A section moves as one piece (25 Oct 2026, "The Legora Way") */
  tbMove, tbMoveSection, tbMoveSectionTo, tbMovableSecs, tbBlocksWithSecAt, tbSecDropWords,
  /* Round 21, "Paper first": Jambo's panel beside the paper, its Outline tab,
     his proposals and the marks on the paper (the book's own readings). */
  tbRailFolded, tbRailFold, tbOutlineTabHtml, tbOutlineNo, tbBlankKeys, tbSkippedOf, tbSkip, tbOnScreen, tbPaperNo, tbNoHead, tbProposals, tbProposalSpot, TB_CLOSING_RE, TB_FOLD_KEY, tbProposalHtml, tbMarksAll, tbMarksRepaint });
