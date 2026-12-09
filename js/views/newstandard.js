// HaTi — ONE DOOR TO A STANDARD CONTRACT (Young's go on "One Door to
// Standards", 24 Sep 2026, every decision as recommended).
//
// "+ New standard contract" on the Templates page asks ONE question — how do
// you want to start? — and has three answers. Every answer ends in the same
// builder (js/views/templatebuilder.js), with Copilot's first move waiting:
//   From scratch              → the list of sections, each saying where its
//                               words will come from
//   From a template you have  → the list of likely blanks, unticked
//   From one of our contracts → the check against Our standards
//
// FOUR DOORS USED TO DO THIS, and each copied the words its own way: "Convert
// a document" had Copilot re-type the whole file (a long one ran out of room —
// the owner's SaaS agreement failed there), "Save as template" in a contract's
// menu left every table behind, pasted wording was filed as the OTHER side's
// paper, and "Make it ours" filed a copy under "Other". They are one door now.
//
// NOTHING HERE WRITES WORDING OF ITS OWN. A document is read by the readers
// every uploaded contract already goes through (js/docx.js, the PDF reader,
// the OCR path) and cut into blocks by the one copier (tplFormCopyBlocks,
// js/templateform.js) — every heading, number and table, word for word. A
// contract is copied by its own route. A blank page is an empty template.
//
// THE NAME, CATEGORY AND VALUE STREAM ARE NOT ASKED HERE (decision 5): HaTi
// fills them in from what it already knows, and the builder's head shows them,
// each one press from the Template details box that already exists.

const NS_SAY_MAX = 600;
/* The three answers, in the order the drawing gives them. `k` is stable
   English — it is what a door names when it opens one start directly. */
const NS_STARTS = [
  { k: 'scratch',  ic: 'sparkle', get t(){ return i18t('ns_scratch'); },  get d(){ return i18t('ns_scratch_sub'); } },
  { k: 'template', ic: 'upload',  get t(){ return i18t('ns_template'); }, get d(){ return i18t('ns_template_sub'); } },
  { k: 'contract', ic: 'file',    get t(){ return i18t('ns_contract'); }, get d(){ return i18t('ns_contract_sub'); } },
];
const NS_TABS = ['upload', 'paste', 'hati'];
const nsEsc = s => (typeof esc === 'function' ? esc(s) : String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));
const nsW = k => ((typeof DLG_W === 'object' && DLG_W) ? DLG_W[k] : null) || ({ s: '400px', m: '520px', l: '640px', xl: '760px' })[k];
const nsApi = () => typeof API_MODE === 'function' && API_MODE();
/* WHO MAY START. Writing a company standard from nothing or from a document is
   new paper (mayMakeNewPaper, 18 Sep 2026). Starting from one of our contracts
   is the route "Save as template" always was, and it keeps its own gate — the
   template manager's — rather than borrowing a narrower one. */
const nsNewPaperOff = () => typeof newPaperBlocked === 'function' && newPaperBlocked();
const NS_GATED = ['scratch', 'template'];

const NS_TITLE = 'font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-section);margin:0 0 var(--s-1)';
const NS_LEAD = 'margin:0 0 16px;font-size:var(--t-meta);color:var(--color-neutral-600);line-height:1.55';
const NS_FLD = 'width:100%;box-sizing:border-box;height:var(--field-h);border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);padding:0 var(--field-pad-x);font:inherit;font-size:var(--field-size);outline:none';

/* The dialog's own few rules, emitted once. Every value is a token. */
function nsStyle() {
  if (document.getElementById('ns-style')) return;
  const st = document.createElement('style'); st.id = 'ns-style';
  st.textContent = `
  .ns-tile{display:flex;gap:12px;width:100%;text-align:left;padding:13px 14px;border:1px solid var(--color-divider);background:var(--color-surface);
    border-radius:var(--radius);font:inherit;color:var(--color-text);cursor:pointer;margin-bottom:8px}
  .ns-tile:hover,.ns-tile:focus-visible{border-color:var(--accent-solid);box-shadow:inset 0 0 0 1px var(--accent-solid)}
  .ns-tile[disabled]{cursor:not-allowed;opacity:.55;box-shadow:none;border-color:var(--color-divider)}
  .ns-tile .ic{flex:none;width:30px;height:30px;border-radius:var(--radius);display:grid;place-items:center;background:var(--st-steel-bg);color:var(--st-steel-fg)}
  .ns-tile .t{display:block;font-size:var(--t-body);font-weight:var(--w-title)}
  .ns-tile .d{display:block;font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.5}
  .ns-foot{display:flex;align-items:center;gap:8px;margin-top:16px;flex-wrap:wrap}
  .ns-foot .q{font-size:var(--t-label);color:var(--color-neutral-600)}
  .ns-foot .sp{flex:1}
  .ns-link{border:0;background:none;padding:0;font:inherit;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--accent-ink);cursor:pointer;text-decoration:underline;text-underline-offset:2px}
  .ns-tabs{display:flex;gap:0;border:1px solid var(--color-divider);border-radius:var(--radius);overflow:hidden;margin-bottom:14px}
  .ns-tabs button{flex:1;height:var(--ctl-h);border:0;border-left:1px solid var(--color-divider);background:var(--color-surface);font:inherit;font-size:var(--t-body);font-weight:var(--w-label);color:var(--color-text);cursor:pointer}
  .ns-tabs button:first-child{border-left:0}
  .ns-tabs button.on{background:var(--accent-fill);color:#fff;font-weight:var(--w-strong)}
  .ns-pane[hidden]{display:none}
  .ns-drop{display:block;border:1px dashed var(--color-neutral-400);border-radius:var(--radius);padding:18px;text-align:center;font-size:var(--t-meta);color:var(--color-neutral-600);cursor:pointer}
  .ns-drop input{display:block;margin:10px auto 0;font-size:var(--t-label)}
  .ns-got{margin-top:12px;border:1px solid var(--color-divider);border-radius:var(--radius);padding:10px 12px;font-size:var(--t-meta);background:var(--color-surface)}
  .ns-got b{font-weight:var(--w-title)}
  .ns-got .ok{color:var(--st-green-fg);font-weight:var(--w-strong);margin-left:6px}
  .ns-got .facts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .ns-got .facts span{font-size:var(--t-label);background:var(--st-steel-bg);color:var(--st-steel-fg);padding:1px 7px;border-radius:var(--radius)}
  .ns-say{min-height:18px;margin-top:8px;font-size:var(--t-label);line-height:1.5;color:var(--color-neutral-600)}
  .ns-say.err{color:var(--st-ruby-fg)}
  .ns-list{max-height:300px;overflow:auto;border:1px solid var(--color-divider);border-radius:var(--radius)}
  .ns-row{display:block;width:100%;text-align:left;padding:9px 12px;border:0;border-top:1px solid var(--color-divider);background:var(--color-surface);font:inherit;color:inherit;cursor:pointer}
  .ns-row:first-child{border-top:0}
  .ns-row:hover{background:var(--color-neutral-100)}
  .ns-row.on{background:var(--st-steel-bg);box-shadow:inset 3px 0 0 var(--accent-solid)}
  .ns-row .n{display:block;font-size:var(--t-body);font-weight:var(--w-strong)}
  .ns-row .s{display:block;font-size:var(--t-label);color:var(--color-neutral-600)}
  .ns-note{margin:10px 0 0;font-size:var(--t-label);color:var(--color-neutral-600)}
  .ns-paste{height:220px;overflow:auto;border:1px solid var(--color-divider);border-radius:0;padding:12px 14px;font-size:var(--t-body);background:var(--color-surface)}`;
  document.head.appendChild(st);
}

/* ═══════════════════════════ THE ONE QUESTION ═══════════════════════════ */
/* where a start's Back and Cancel return: the New agreement page's From scratch tab when it opened us (opts.back) */
let _nsFrom = null;
/* A START OPENS IN THE PAGE THAT ASKED FOR IT (owner, 14 Nov 2026: "this pop up is appearing in the board page as opposed
   to staying in the new agreement page"): pressed from New agreement's From scratch tab, each start's form is drawn INTO
   that tab (opts.host = #na-np), never a pop-up that takes the page away and lands over the Board. Back puts the four
   starts back in the same place; the press that opens the Builder still closes the page. Anywhere else, the pop-up as
   before (nsMount falls back to openModal). */
let _nsHost = null, _nsHostWas = '';
function nsHostSet(el) { _nsHost = el && el.isConnected ? el : null; _nsHostWas = _nsHost ? _nsHost.innerHTML : ''; }
function nsHostOn() { return !!(_nsHost && _nsHost.isConnected); }
function nsMount(html, opts) {
  if (!nsHostOn()) { openModal(html, opts); return; }
  _nsHost.innerHTML = `<div class="na-np-start">${html}</div>`;
  _nsHost.classList.add('is-start');
  /* the pop-up's own frame padding is the page's to give here: the form sits on the tab's edge like the starts did */
  const f = _nsHost.querySelector('.na-np-start > div'); if (f) f.style.padding = '0';
  /* the page's own Cancel and Escape belong to the page: a start's Cancel here is its Back */
  _nsHost.querySelectorAll('[data-dlg-cancel]').forEach(b => b.removeAttribute('data-dlg-cancel'));
  /* drawn where the four starts stood: the page does not move, so the tabs above stay in sight */
}
function nsHostBack() {
  if (!nsHostOn()) return false;
  _nsHost._nsl = null;   /* the start's own presses end with it */
  if (_nsShelf) { _nsShelf = null; nsShelfDock(); }
  _nsHost.innerHTML = _nsHostWas;
  _nsHost.classList.remove('is-start');
  _nsHost = null;   /* the starts are back; the next Continue names the place again */
  return true;
}
function openNewStandard(opts = {}) {
  /* ONE DOOR (owner, 23 Nov 2026: "how can we build it so we have one door"): every way to make a new paper of our own
     from OUTSIDE the New agreement page (Our paper's Create a template, Upload, a paper's Make it ours, Jambo's "build a
     new one") opens that page on its Create a template tab, the start a door named already open inside it. The
     pop-up below asked the same question as the tab; it stays only for the phone and where nobody is signed in. */
  if (!opts.host && nsOneDoorOn()) {
    const blocked = typeof newPaperBlocked === 'function' && newPaperBlocked();
    if (!blocked) return openNewAgreement({ newPaper: true, start: opts.start || null, pick: opts.pick || null, said: opts.said || '', asked: opts.said || '', tab: opts.tab || null });
    /* without the new-paper grant the tab is not drawn: the wall says why, with its Ask (the other side's paper needs no grant) */
    if (opts.start !== 'cp' && typeof newPaperBlock === 'function') { newPaperBlock(); return; }
  }
  _nsFrom = typeof opts.back === 'function' ? opts.back : null;
  nsHostSet(opts.host || null);
  if (opts.start && NS_STARTS.some(s => s.k === opts.start)) return nsGo(opts.start, opts);
  nsStyle();
  const off = nsNewPaperOff();
  const why = off ? i18t('np_refused_ask') : '';
  /* AS DRAWN (SAP pop-ups, 10 Oct 2026): "How do you want to start?" over
     ONE list of choices — the three starts and the other side's paper as
     the fourth — the first chosen, and Continue on the foot. A start this
     person may not use is greyed with the reason in its line. */
  const rows = NS_STARTS.map(sc => ({ k: sc.k, t: sc.t, d: sc.d, dead: off && NS_GATED.includes(sc.k) }))
    .concat([{ k: 'cp', t: i18t('ns_cp_t'), d: i18t('ns_cp_d'), dead: false }]);
  const first = (rows.find(r => !r.dead) || rows[0]).k;
  /* THE ONE EDIT POP-UP, THE LEGORA WAY (f1118): the four answers are quiet choice lines on the one sheet — a ring,
     the name, its one line under it — the first chosen; Continue the one black button, Cancel last. */
  const row = ({ k, t, d, dead }) => `<label class="lgp-tick is-radio${dead ? ' is-off' : ''}"${dead ? ' style="cursor:not-allowed"' : ''}>
      <input type="radio" name="ns-start" ${k === 'cp' ? 'id="ns-cp"' : `data-ns-start="${k}"`} value="${k}"${k === first ? ' checked' : ''}${dead ? ` disabled title="${nsEsc(why)}"` : ''}/>
      <span class="lgp-tl">${nsEsc(t)}<span class="lgp-tsub">${nsEsc(dead ? why : d)}</span></span></label>`;
  lgpOpen({ id: 'ns-form', title: i18t('ns_title'), sub: i18t('ns_lead'),
    html: `<div class="lgp-list">${rows.map(row).join('')}</div>`,
    primary: { label: i18t('act_continue'), attr: 'id="ns-continue"' }, cancelAttr: 'data-dlg-cancel id="ns-close"', focus: false });
  /* opened from the New agreement page's From scratch tab, Cancel goes back to that page (opts.back) */
  document.getElementById('ns-close')?.addEventListener('click', () => { if (typeof opts.back === 'function') opts.back(); else closeModal(); });
  document.getElementById('ns-continue')?.addEventListener('click', () => {
    const k = (document.querySelector('input[name="ns-start"]:checked') || {}).value;
    if (!k) return;
    closeModal();
    /* THE OTHER SIDE'S PAPER presses the door that has always filed it. */
    if (k === 'cp') { if (typeof openCreateTemplateModal === 'function') openCreateTemplateModal('paste', { theirs: true }); return; }
    nsGo(k, opts);
  });
}
const nsOneDoorOn = () => typeof openNewAgreement === 'function' && typeof newLookOn === 'function' && !!newLookOn()
  && !(typeof mPhone === 'function' && mPhone());
function nsGo(k, opts = {}) {
  /* WHERE THERE IS NO SERVER there is no company library, so each start
     presses the door the local product has always had for it — nothing that
     worked in the local demo stops working. */
  if (!nsApi()) {
    if (k === 'contract') return nsOpenContract(opts);
    if (typeof openCreateTemplateModal === 'function') return openCreateTemplateModal(k === 'template' && opts.tab === 'upload' ? 'upload' : 'paste');
    return toast(i18t('tl_needs_server'), 'warn');
  }
  if (NS_GATED.includes(k) && typeof newPaperBlock === 'function' && newPaperBlock()) return;
  if (k === 'scratch') return nsOpenScratch(opts);
  if (k === 'template') return nsOpenTemplate(opts);
  if (k === 'contract') return nsOpenContract(opts);
}
const nsBack = () => { /* back in the standing frame, not a pop-up arriving again (the flash survey); to the tab that opened it, where one did */ if (nsHostBack()) return; if (typeof _nsFrom === 'function') return _nsFrom(); openNewStandard(); };
function nsFootHtml(goLabel, goTitle) {
  return `<div class="ns-foot"><button type="button" id="ns-back" class="ui-btn">${nsEsc(i18t('act_back'))}</button><span class="sp"></span>
    <button type="button" id="ns-go" class="ui-btn ui-btn-primary"${goTitle ? ` title="${nsEsc(goTitle)}"` : ''}>${nsEsc(goLabel)}</button></div>`;
}
const nsSayOn = (msg, err) => { const el = document.getElementById('ns-say'); if (!el) return; el.textContent = msg || ''; el.classList.toggle('err', !!err); };
/* What a failure says — the builder's own sentences, so a start and the rail
   cannot word one refusal two ways. */
function nsWhy(e) {
  const kind = (e && e.kind) || '';
  if (kind === 'noKey' || (e && e.needsKey)) return i18t('tb_pb_nokey');
  if (kind === 'spendCap' || (e && (e.spendLimit || e.dailyLimit))) return i18t('tb_pb_ceiling');
  if (kind === 'rateLimit') return i18t('tb_pb_busy');
  return i18t('tb_pb_failed', { why: (e && e.message) || '' });
}

/* ONE ACT: a draft template, its v1, opened in the builder with its first
   move. Every start ends here, so none of them can open the builder a
   different way. */
async function nsCreate(t) {
  const d = await api('templates', 'POST', { name: t.name, category: t.category || 'other', folder: t.folder || null,
    origin: t.origin || 'built_in_hati', description: t.description || '', ...(t.sourceType ? { sourceType: t.sourceType } : {}) });
  const det = await api('templates/' + d.template.id);
  const draft = (det.versions || []).find(v => v.status === 'draft');
  if (!draft) throw new Error(i18t('tl_edit_failed'));
  return { tid: d.template.id, vid: draft.id, template: d.template };
}
/* A COPY THAT DID NOT LAND LEAVES NOTHING BEHIND. The draft template is made
   first — the route that writes its wording needs its id — so a refused write
   (a document past the server's ceiling of 500 blocks a version, a dropped
   connection) takes the empty draft back out rather than leaving it in the
   library under the document's name. The refusal itself is still said. */
async function nsFill(made, body) {
  try { await api(`templates/${made.tid}/versions/${made.vid}`, 'PUT', body); }
  catch (e) { try { await api('templates/' + made.tid, 'DELETE', undefined, { quiet: true }); } catch (_) { globalThis.hatiQuiet?.('views/newstandard:nsFill', _); /* said below */ } throw e; }
}
/* THE START'S PAGE CLOSES AND THE VIEW TURNS ONLY WHEN THE BUILDER IS READ AND DRAWN, in one step (opts.arrive):
   closing first showed the page underneath, and turning to Templates first showed Our paper, while the Builder was
   still being read (owner, 15 Nov 2026). A failure is thrown to the start, whose button and line say it. */
function nsOpen(tid, vid, start) {
  if (typeof tplLibRefresh === 'function') tplLibRefresh().catch((err) => { globalThis.hatiQuiet?.('views/newstandard:nsOpen', err);});
  /* the request this paper is being built for stays attached to it (bug 6, intakeBuildBind) */
  if (typeof window.intakeBuildBind === 'function') window.intakeBuildBind(tid);
  return openTemplateBuilder(tid, vid, { start, arrive: () => {
    closeModal();
    if (typeof state === 'object' && state && state.view !== 'templates' && typeof setView === 'function') setView('templates');
  } });
}

/* ═══════════════════════════ FROM SCRATCH ═══════════════════════════════
   What is it for? — then Copilot proposes the SECTIONS, headings only, and
   the builder opens with the list waiting (tbOutlineFrom). The same outline
   route the builder's rail has always asked; the answer now also carries a
   suggested NAME and CATEGORY, which fill the builder's head. */
/* a name Jambo returns is kept only when it names a paper, never an instruction nor "Contract :" (MK-527 fix 8) */
function nsNameOk(t) {
  t = String(t || '').replace(/\s+/g, ' ').trim();
  if (!t || /:\s*$|^\s*(?:contract|agreement|avtal)\s*:/i.test(t)) return '';
  if ((typeof SCRATCH_SAID_RE !== 'undefined' && SCRATCH_SAID_RE.test(t)) || /^(?:please\s+)?(?:draft|write|build|create|make|prepare|skriv|gör|bygg)\b/i.test(t)) return '';
  if (/^(?:(?:a|an|the|new|en|ett|ny|nytt)\s+)*(?:contract|agreement|paper|template|avtal|kontrakt|mall)s?$/i.test(t)) return '';
  return t;
}
function nsNameFromSentence(said) {
  /* THE ONE NAMER first (MK-527 fix 8): "Build a contract from scratch: Snow clearing services agreement …" is named
     "Snow Clearing Services Agreement", never its instruction */
  const named = typeof window.scratchTitleOf === 'function' ? window.scratchTitleOf(said) : '';
  if (named) return named;
  const first = String(said || '').split(/[:.;\n]/)[0].trim();
  const instr = (typeof SCRATCH_SAID_RE !== 'undefined' && SCRATCH_SAID_RE.test(first))
    || /^\s*(?:please\s+)?(?:draft|write|build|create|make|prepare|start|skriv|gör|bygg)\b/i.test(first);
  /* a bare kind word ("Contract", "Agreement") is never a name (Deep Check, 5 Dec 2026) */
  if (first && first.length <= 60 && !instr && nsNameOk(first)) return first.charAt(0).toUpperCase() + first.slice(1);
  /* A LONG SENTENCE STILL NAMES ITS PAPER (owner, 14 Nov 2026: the paper is named from your words, not "New standard
     contract"): what is leased is read off "leasing us …"/"lease of …", else the kind the free draft reader names;
     nothing read, nothing named (the caller falls back to Untitled) — never a guess */
  const cap = t => t.replace(/\b([a-z])/g, (m, c) => c.toUpperCase());
  const lease = String(said || '').match(/\b(?:leas(?:e|es|ing)(?:\s+(?:us|to\s+us|of))?)\s+(?:the\s+|some\s+|our\s+)?([a-z][a-z-]*(?:\s+[a-z][a-z-]*)?)\b/i);
  if (lease && !/^(?:a|an|it|them|for|to|from|with)$/i.test(lease[1])) return cap(lease[1].replace(/\s+(?:for|to|from|with)$/i, '')) + ' Lease Agreement';
  const kind = (typeof window.caDraftKindOf === 'function') ? String(window.caDraftKindOf(said) || '').trim() : '';
  return kind && kind.length <= 48 ? kind.charAt(0).toUpperCase() + kind.slice(1) : '';
}
function nsOpenScratch(o = {}) {
  if (nsLgOn()) return nsLgScratch(o);
  nsStyle();
  let ai = typeof copilotAvailable === 'function' && copilotAvailable();
  nsMount(`<div style="padding:24px">
    <h3 style="${NS_TITLE}">${nsEsc(i18t('ns_scratch'))}</h3>
    <label style="display:block;margin:10px 0 0"><span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);margin-bottom:var(--s-1)">${nsEsc(i18t('ns_what_for'))}</span>
      <textarea id="ns-say-box" rows="4" maxlength="${NS_SAY_MAX}" placeholder="${nsEsc(i18t('ns_what_for_ph'))}" style="${NS_FLD};height:auto;padding:var(--field-pad-y) var(--field-pad-x);resize:vertical;min-height:96px">${nsEsc(o.said || '')}</textarea></label>
    ${ai ? `<p class="ns-next" style="margin:var(--s-2) 0 0;font-size:var(--t-label);color:var(--color-quiet)">${nsEsc(i18t('ns_what_next'))}</p>` : ''}
    <div id="ns-say" class="ns-say"></div>
    ${nsFootHtml(ai ? i18t('ns_propose') : i18t('ns_open_builder'), ai ? '' : i18t('tb_pb_nokey'))}
  </div>`, { maxWidth: nsW('l'), label: i18t('ns_scratch') });
  const box = document.getElementById('ns-say-box'); if (box) setTimeout(() => box.focus(), 40);
  document.getElementById('ns-back')?.addEventListener('click', nsBack);
  const go = document.getElementById('ns-go');
  go?.addEventListener('click', async () => {
    const said = String((box && box.value) || '').trim().slice(0, NS_SAY_MAX);
    if (ai && !said) { nsSayOn(i18t('tb_pb_say_first'), true); return; }
    go.disabled = true; const was = go.textContent; go.textContent = i18t(ai ? 'ns_proposing' : 'ns_opening'); nsSayOn('');
    let d = null;
    if (ai) {
      try { d = await api('ai/outline', 'POST', { sentence: said, kind: '', required: [], title: true }, { quiet: true }); }
      catch (e) {
        /* A REFUSAL CARRIES ITS WAY FORWARD ON THE SAME SCREEN: the reason is
           said, and the button becomes the one press still open — an empty
           builder with the sentence kept beside it. */
        nsSayOn(nsWhy(e), true); ai = false; go.disabled = false; go.textContent = i18t('ns_open_builder'); go.title = ''; return;
      }
    }
    try {
      const cats = typeof templateCategories === 'function' ? templateCategories().map(c => c.id) : ['sales', 'procurement', 'employment', 'nda', 'other'];
      const made = await nsCreate({ name: nsNameOk(d && d.title) || nsNameFromSentence(said) || i18t('ns_untitled'),
        category: d && cats.includes(d.category) ? d.category : 'other', origin: 'built_in_hati' });
      await nsOpen(made.tid, made.vid, { kind: 'scratch', said, outline: d ? { sections: d.sections || [], note: d.note || '' } : null });
    } catch (e) { go.disabled = false; go.textContent = was; nsSayOn(e.message || String(e), true); }
  });
}

/* ═══════════════════════ FROM A TEMPLATE YOU HAVE ═══════════════════════
   A Word file, a PDF, pasted wording or one of HaTi's — COPIED EXACTLY, then
   Copilot answers small questions about which words look like blanks. */
/* Read a file the way every uploaded contract is read: the Word reader with
   its structure, the PDF reader with its structure, OCR for a scan. What comes
   back is markup the copier can cut, and the KIND of file it was. */
async function nsReadFile(file, say) {
  if (!file) throw new Error(i18t('tl_choose_file_first'));
  if (!/\.(docx|pdf|txt|md)$/i.test(file.name || '')) throw new Error(i18t('ns_file_kinds'));
  if (typeof uploadMax === 'function' && file.size > uploadMax()) throw new Error(typeof uploadTooBigMsg === 'function' ? uploadTooBigMsg(file) : i18t('ns_file_kinds'));
  const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  const mime = file.type || '';
  const word = typeof detectWordFile === 'function' ? detectWordFile(dataUrl, mime, file.name) : (/\.docx$/i.test(file.name) ? 'docx' : null);
  if (word === 'doc') throw new Error(typeof WORD_REFUSAL === 'string' ? WORD_REFUSAL : i18t('ns_file_kinds'));
  let html = '', text = '', kind = 'text', report = null;
  if (word === 'docx') {
    const w = await extractWordText(dataUrl);
    html = w.html || ''; text = w.text || ''; report = w.report || null; kind = 'docx';
  } else if (/pdf/i.test(mime) || /\.pdf$/i.test(file.name)) {
    kind = 'pdf_digital';
    try {
      const r = await readPdfStructured(dataUrlBytes(dataUrl).buffer);
      html = r.html || ''; text = r.text || ''; report = r.report || null;
    } catch (_) { globalThis.hatiQuiet?.('views/newstandard:nsReadFile (1)', _); text = typeof extractDocText === 'function' ? await extractDocText(dataUrl, 'application/pdf') : ''; }
    if (typeof ocrNeeded === 'function' && ocrNeeded('application/pdf', text) && typeof ocrDocument === 'function') {
      say && say(i18t('ns_reading_scan'));
      const ocr = await ocrDocument(dataUrl, 'application/pdf', {
        onProgress: (d, t) => { say && say(i18t('ns_reading_page', { n: Math.min(d + 1, t), m: t })); } });
      try { await ocrRelease(); } catch (_) { globalThis.hatiQuiet?.('views/newstandard:nsReadFile (2)', _);}
      if (ocr && ocr.text) { text = ocr.text; html = ''; kind = 'pdf_scanned'; }
    }
  } else {
    text = new TextDecoder().decode(dataUrlBytes(dataUrl));
  }
  /* A file with no structure of its own is lifted the way the document tab
     lifts a working text — headings and lists read off the lines, never
     invented beyond them. */
  if (!html && text) html = typeof docRichFromText === 'function' ? docRichFromText(text) : textToRich(text);
  if (!String(text || '').trim() && !String(html || '').replace(/<[^>]*>/g, '').trim()) throw new Error(i18t('ns_file_unreadable'));
  return { html, text, kind, report, fileName: file.name };
}
/* The document's OWN title, never a guess: its first heading, else a short
   first line — cut after the kind of document where a party's name follows
   ("…Agreement for nFrakt's …" is the SaaS Agreement). A title set in
   capitals is written as a name is. Failing all of it, the file's name. */
const NS_DOC_NOUN = /\b(agreement|contract|terms(?: and conditions)?|conditions|deed|addendum|order|policy|schedule|letter|memorandum|licen[cs]e|lease|charter|mandate|undertaking)\b/i;
function nsTitleCase(s) {
  const small = /^(a|an|and|as|at|by|for|in|of|on|or|the|to|with)$/i;
  return s.toLowerCase().split(/\s+/).map((w, i) => (i && small.test(w)) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
function nsDocTitle(html, fileName) {
  const text = h => String(h || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  /* The first short line near the top that NAMES a kind of document is the
     title — a cover page's "CONFIDENTIAL" or a first clause "1 SCOPE" is not. */
  const els = Array.from(String(html || '').matchAll(/<(p|h[1-4])\b[^>]*>([\s\S]*?)<\/\1>/gi)).slice(0, 16).map(m => text(m[2])).filter(Boolean);
  let t = els.find(x => x.length <= 160 && NS_DOC_NOUN.test(x)) || '';
  if (t) {
    const cut = /^(.{6,}?\b(?:agreement|contract|terms(?: and conditions)?|conditions|deed|addendum|order|policy|licen[cs]e|lease))\s+(?:for|between|by and between|with|of|in respect of|relating to|dated)\b/i.exec(t);
    if (cut) t = cut[1];
    if (t === t.toUpperCase() && /[A-Z]/.test(t)) t = nsTitleCase(t);
    return t.slice(0, 120);
  }
  return String(fileName || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_]+/g, ' ').trim().slice(0, 120);
}
/* THE COPY — through the product's own sanitiser, then the one copier. It is
   checked, not claimed: "no word changed" is said only where the blocks joined
   back together ARE the markup that was read. */
function nsCopy(html, report, fileName) {
  let safe = typeof sanitizeRich === 'function' ? sanitizeRich(String(html || '')) : String(html || '');
  safe = safe.replace(/\sdata-clause-id="[^"]*"/g, '');
  const blocks = tplFormCopyBlocks(safe);
  const same = blocks.map(b => b.content).join('') === safe;
  const heads = (safe.match(/<h[1-4]\b[^>]*>(?!\s*<\/h)/gi) || []).length;
  const tables = (safe.match(/<table\b/gi) || []).length;
  let numbers = report && Number(report.numbered) > 0 ? Number(report.numbered) : 0;
  if (!numbers) for (const m of safe.matchAll(/<(?:p|h[1-4]|li)\b[^>]*>([\s\S]*?)<\/(?:p|h[1-4]|li)>/gi))
    if (/^\s*(?:\d+(?:\.\d+)*[.)]?|\([a-z0-9]{1,4}\)|[a-z][.)])[\s\t]/i.test(m[1].replace(/<[^>]*>/g, ''))) numbers++;
  return { blocks, html: safe, same, facts: { heads, numbers, tables }, name: nsDocTitle(safe, fileName) };
}
function nsFactsHtml(c) {
  const f = c.facts;
  const bits = [i18tn('ns_f_heads', f.heads, { n: f.heads }), i18tn('ns_f_numbers', f.numbers, { n: f.numbers }),
    i18tn('ns_f_tables', f.tables, { n: f.tables })];
  if (c.same) bits.push(i18t('ns_f_same'));
  return `<div class="facts">${bits.map(b => `<span>${nsEsc(b)}</span>`).join('')}</div>`;
}
/* THE CATEGORY A HaTi TEMPLATE ALREADY STATES — its value stream says which
   side of the money it was drafted for, and the NDA is an NDA. The same two
   facts save-as-template reads off a contract; nothing here is guessed. */
const NS_BUILTIN_CATEGORY = { proc: 'procurement', sales: 'sales' };
const nsBuiltinCategory = t => (t && /\bNDA\b|non-disclosure/i.test(`${t.kind} ${t.name}`)) ? 'nda' : (NS_BUILTIN_CATEGORY[t && t.folder] || 'other');
function nsOpenTemplate(o = {}) {
  if (nsLgOn()) return nsLgTemplate(o);
  nsStyle();
  let tab = NS_TABS.includes(o.tab) ? o.tab : (o.pick ? 'hati' : 'upload');
  let got = null;       /* the copy from the file tab: { blocks, html, same, facts, name, kind } */
  let pasted = null;    /* the paste tab's copy, refreshed on each paste */
  let pick = o.pick || null;
  let editor = null;
  const builtins = (typeof TEMPLATES === 'object' ? Object.values(TEMPLATES) : [])
    .filter(t => typeof templateAllowedForRole !== 'function' || templateAllowedForRole(t.id, (typeof currentUser === 'function' && currentUser() || {}).role || 'viewer'));
  const tabBtn = k => `<button type="button" data-ns-tab="${k}" class="${tab === k ? 'on' : ''}" aria-pressed="${tab === k}">${nsEsc(i18t('ns_tab_' + k))}</button>`;
  nsMount(`<div style="padding:24px">
    <h3 style="${NS_TITLE}">${nsEsc(i18t('ns_template'))}</h3>
    <div class="ns-tabs" role="group" style="margin-top:10px">${NS_TABS.map(tabBtn).join('')}</div>
    <div class="ns-pane" data-ns-pane="upload"${tab === 'upload' ? '' : ' hidden'}>
      <label class="ns-drop">${nsEsc(i18t('ns_file_choose'))}<input type="file" id="ns-file" accept=".docx,.pdf,.txt,.md"></label>
      <div id="ns-got"></div>
    </div>
    <div class="ns-pane" data-ns-pane="paste"${tab === 'paste' ? '' : ' hidden'}>
      <div id="ns-paste" class="ns-paste scroll-thin doc-surface" data-placeholder="${nsEsc(i18t('lb_open_in_word'))}"></div>
      <div id="ns-pasted"></div>
    </div>
    <div class="ns-pane" data-ns-pane="hati"${tab === 'hati' ? '' : ' hidden'}>
      <div class="ns-list">${builtins.map(t => `<button type="button" class="ns-row${pick === t.id ? ' on' : ''}" data-ns-hati="${nsEsc(t.id)}" aria-pressed="${pick === t.id}">
        <span class="n">${nsEsc(t.name)}</span><span class="s">${nsEsc(((typeof FOLDERS === 'object' && FOLDERS[t.folder]) || {}).name || '')}</span></button>`).join('')}</div>
    </div>
    <div id="ns-say" class="ns-say"></div>
    ${nsFootHtml(i18t('ns_open_builder'))}
  </div>`, { maxWidth: nsW('l'), label: i18t('ns_template') });
  const go = document.getElementById('ns-go');
  const ready = () => { if (go) go.disabled = !(tab === 'upload' ? !!got : tab === 'paste' ? !!pasted : !!pick); };
  const paintTab = () => {
    document.querySelectorAll('[data-ns-tab]').forEach(b => { const on = b.getAttribute('data-ns-tab') === tab; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    document.querySelectorAll('[data-ns-pane]').forEach(p => { p.hidden = p.getAttribute('data-ns-pane') !== tab; });
    nsSayOn(''); ready();
    if (tab === 'paste' && editor) setTimeout(() => editor.focus(), 30);
  };
  document.getElementById('ns-back')?.addEventListener('click', nsBack);
  document.querySelectorAll('[data-ns-tab]').forEach(b => b.addEventListener('click', () => { tab = b.getAttribute('data-ns-tab'); paintTab(); }));
  document.querySelectorAll('[data-ns-hati]').forEach(b => b.addEventListener('click', () => {
    pick = b.getAttribute('data-ns-hati');
    document.querySelectorAll('[data-ns-hati]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    ready();
  }));
  const gotHtml = (c, label) => `<div class="ns-got"><b>${nsEsc(label)}</b><span class="ok">✓ ${nsEsc(i18t('ns_copied'))}</span>${nsFactsHtml(c)}</div>`;
  document.getElementById('ns-file')?.addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0]; got = null; ready();
    const out = document.getElementById('ns-got'); if (out) out.innerHTML = '';
    if (!file) return;
    nsSayOn(i18t('ns_reading'));
    try {
      const r = await nsReadFile(file, m => nsSayOn(m));
      got = { ...nsCopy(r.html, r.report, r.fileName), kind: r.kind, fileName: r.fileName };
      nsSayOn(''); if (out) out.innerHTML = gotHtml(got, r.fileName);
    } catch (err) { got = null; nsSayOn(err.message || String(err), true); }
    ready();
  });
  /* THE PASTE SURFACE IS THE ONE THE OTHER SIDE'S PAPER HAS ALWAYS USED
     (richEditor, js/richpaste.js) — Word's formatting kept — and what it
     holds becomes OUR standard now, not a counterparty template. */
  const host = document.getElementById('ns-paste');
  if (host && typeof richEditor === 'function') {
    /* Copied on a PASTE (the facts card) and again at the press — never on
       every keystroke, which would re-cut a long document per letter. */
    const hasWords = () => !!String(editor.get() || '').replace(/<[^>]*>/g, '').trim();
    editor = richEditor(host, { onChange: () => { pasted = hasWords() ? (pasted || { pending: true }) : null; ready(); },
      onPaste: () => { const h = editor.get(); pasted = nsCopy(h, null, ''); const out = document.getElementById('ns-pasted'); if (out) out.innerHTML = gotHtml(pasted, pasted.name || i18t('ns_tab_paste')); ready(); } });
  }
  paintTab();
  go?.addEventListener('click', async () => {
    if (go.disabled) return;
    go.disabled = true; const was = go.textContent; go.textContent = i18t('ns_opening');
    try {
      return await nsTplMake(tab, { pick, got, copy: tab === 'paste' ? (editor ? nsCopy(editor.get(), null, '') : pasted) : got });
    } catch (e) { go.disabled = false; go.textContent = was; nsSayOn(e.message || String(e), true); }
  });
}
/* ONE WAY TO MAKE A STANDARD FROM A TEMPLATE YOU HAVE, for the pop-up and the start drawn in New agreement's tab
   (the Legora way, 14 Nov 2026): HaTi's own paper by its id, else a copy read from a file or pasted. */
async function nsTplMake(tab, o) {
  if (tab === 'hati') {
    const pick = o.pick;
    const t = (typeof TEMPLATES === 'object' && TEMPLATES[pick]) || null;
    const built = typeof tplBuiltinDraftBody === 'function' ? tplBuiltinDraftBody(pick) : null;
    if (!t || !built || built.blocks.length < 2) throw new Error(i18t('lb_could_not_convert'));
    const made = await nsCreate({ name: built.name, category: nsBuiltinCategory(t), folder: built.folder || null,
      origin: 'built_in_hati', description: i18t('lib_ours_desc', { name: built.name }) });
    await nsFill(made, {
      blocks: built.blocks.map((b, i) => ({ ...b, orderIndex: i })),
      fields: built.fields.map((f, i) => ({ fieldKey: f.key, label: f.label || f.key, orderIndex: i,
        fieldType: 'short_text', control: 'free', required: !!f.required })) });
    return nsOpen(made.tid, made.vid, { kind: 'template', from: 'hati', builtin: pick });
  }
  const c = o.copy;
  if (!c || !c.blocks || !c.blocks.length) throw new Error(i18t('ns_file_unreadable'));
  const made = await nsCreate({ name: c.name || i18t('ns_untitled'), category: 'other', folder: null, origin: 'upload',
    sourceType: tab === 'upload' && ['docx', 'pdf_digital', 'pdf_scanned'].includes(c.kind) ? c.kind : null });
  await nsFill(made, { blocks: c.blocks.map((b, i) => ({ ...b, orderIndex: i })), fields: [] });
  return nsOpen(made.tid, made.vid, { kind: 'template', from: tab, facts: c.facts, same: c.same, scanned: c.kind === 'pdf_scanned' });
}

/* ══════════════════════ FROM ONE OF OUR CONTRACTS ══════════════════════
   Any contract with wording — signed or still in negotiation, which is what
   the old door already accepted whatever its name said. The route copies it
   (keeping its tables), takes the deal details out and says which clauses the
   other side changed; the builder opens on the check. */
const nsHasWording = c => !!(c && (c.redlineText || (c.upload && (c.upload.extractedText || Number(c.upload.textChars) > 0))));
function nsOpenContract() {
  if (nsLgOn()) return nsLgContract();
  nsStyle();
  const all = ((typeof state === 'object' && state && state.contracts) || []).filter(nsHasWording)
    .slice().sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
  if (!all.length) { toast(i18t('lib_pick_none'), 'warn'); return; }
  let pick = null; let q = '';
  const row = c => `<button type="button" class="ns-row${pick === c.id ? ' on' : ''}" data-ns-c="${nsEsc(c.id)}" aria-pressed="${pick === c.id}">
    <span class="n">${nsEsc(c.name || (window.contractRef ? contractRef(c) : c.id))}</span><span class="s">${[window.refHtml ? refHtml(c) : nsEsc(c.id), nsEsc(c.counterparty || ''), nsEsc(typeof statusLabel === 'function' ? statusLabel(c.status) : c.status)].filter(Boolean).join(' · ')}</span></button>`;
  const rows = () => {
    const f = q.toLowerCase();
    const hit = all.filter(c => !f || [c.name, c.id, c.contractNo, c.counterparty].some(x => String(x || '').toLowerCase().includes(f)));
    return hit.slice(0, 200).map(row).join('') || `<div style="padding:12px;font-size:var(--t-meta);color:var(--color-neutral-600)">${nsEsc(i18t('ns_c_none'))}</div>`;
  };
  nsMount(`<div style="padding:24px">
    <h3 style="${NS_TITLE}">${nsEsc(i18t('ns_contract'))}</h3>
    <input id="ns-c-q" type="search" placeholder="${nsEsc(i18t('ns_c_search'))}" autocomplete="off" style="${NS_FLD};margin:10px 0 10px">
    <div class="ns-list" id="ns-c-list">${rows()}</div>
    <p class="ns-note">${nsEsc(i18t('lib_pick_contract_lead'))}</p>
    <div id="ns-say" class="ns-say"></div>
    ${nsFootHtml(i18t('ns_use_contract'))}
  </div>`, { maxWidth: nsW('l'), label: i18t('ns_contract') });
  const go = document.getElementById('ns-go'); if (go) go.disabled = true;
  const list = document.getElementById('ns-c-list');
  const wire = () => list.querySelectorAll('[data-ns-c]').forEach(b => b.addEventListener('click', () => {
    pick = b.getAttribute('data-ns-c');
    list.querySelectorAll('[data-ns-c]').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    if (go) go.disabled = false;
  }));
  wire();
  document.getElementById('ns-c-q')?.addEventListener('input', e => { q = e.target.value || ''; list.innerHTML = rows(); wire(); });
  document.getElementById('ns-back')?.addEventListener('click', nsBack);
  go?.addEventListener('click', async () => {
    const c = all.find(x => x.id === pick); if (!c || go.disabled) return;
    if (!nsApi()) { closeModal(); return typeof saveContractAsTemplate === 'function' ? saveContractAsTemplate(c) : null; }
    /* THE BUILDER DOOR ASKS WHO MAY MAKE NEW PAPER, as "Save as template"
       always did before it opened the builder — asked BEFORE the draft is
       made now, so a refusal leaves no orphan template behind. The start is
       still drawn live: the route itself carries templateManager, not
       paperMaker (f331's wall). */
    if (typeof newPaperBlock === 'function' && newPaperBlock()) return;
    go.disabled = true; const was = go.textContent; go.textContent = i18t('ns_opening');
    try { return await nsCtrMake(c); } catch (e) { go.disabled = false; go.textContent = was; nsSayOn(e.message || String(e), true); }
  });
}
/* ONE WAY TO MAKE A STANDARD FROM ONE OF OUR CONTRACTS, for the pop-up and the start drawn in the tab */
async function nsCtrMake(c) {
  const r = await api(`contracts/${c.id}/save-as-template`, 'POST', {});
  return nsOpen(r.templateId, r.versionId, { kind: 'contract', contractId: c.id, contractRef: (window.contractRef ? contractRef(c) : c.id), contractName: c.name || (window.contractRef ? contractRef(c) : c.id),
    counterparty: c.counterparty || '', taken: r.taken || [], negotiated: r.negotiated || [] });
}

/* ══════════ THE FOUR STARTS, DRAWN IN NEW AGREEMENT'S FROM SCRATCH TAB (owner's picks by name, 14 Nov 2026) ══════════
   From a template you have, From one of our contracts and The other side's paper: THE LEGORA WAY — nothing boxed, one
   ask box, the streams as chips, each paper's own first line quoted, and the act in the row you chose. From nothing:
   THE SHELF — your sentence beside a small paper that takes its name from your words, then Jambo's proposed sections on
   that paper to keep or untick, and the Builder opens already holding them. Drawn only in the tab (nsHostOn) in the
   new look; anywhere else each start is the pop-up it always was. Every act is the one these starts always had
   (nsTplMake, nsCtrMake, nsCreate + nsOpen, saveTemplateRecord). */
const nsLgOn = () => nsHostOn() && typeof newLookOn === 'function' && !!newLookOn();
const nsLgHost = () => (nsHostOn() ? _nsHost : null);
const nsLgTone = fid => (fid && typeof listStreamTone === 'function') ? listStreamTone(fid) : 'gray';
const nsLgInitials = s => String(s || '').split(/[\s&,()/-]+/).filter(w => /^[A-ZÅÄÖ0-9]/.test(w)).slice(0, 2).map(w => w.charAt(0)).join('') || String(s || '?').trim().charAt(0).toUpperCase();
const nsLgStreamName = fid => { const f = fid && typeof FOLDERS === 'object' ? FOLDERS[fid] : null; return f ? ((typeof STREAM_SHORT === 'object' && STREAM_SHORT && STREAM_SHORT[fid]) || f.name) : ''; };
/* the first sentence of a paper that reads as wording (over 24 letters), never guessed */
function nsLgFirstLine(html) {
  if (!html || typeof document === 'undefined') return '';
  const t = (typeof htmlHost === 'function' ? htmlHost(String(html).replace(/<br\s*\/?>/gi, ' ')) : (() => { const d = document.implementation.createHTMLDocument('').createElement('div'); d.innerHTML = String(String(html).replace(/<br\s*\/?>/gi, ' ') == null ? '' : String(html).replace(/<br\s*\/?>/gi, ' ')); return d; })());   /* inert (FE20-3) */
  /* a sentence of wording (over 40 letters), its blanks shown as … rather than their keys */
  const p = [...t.querySelectorAll('p, li')].map(e => String(e.textContent || '').replace(/\{\{[^}]*\}\}/g, '…').replace(/\s+/g, ' ').trim()).find(x => x.length > 40);
  return p ? p.slice(0, 160) : '';
}
const nsLgQuote = q => q ? `§ 1 · “${q}${q.length >= 160 ? '…' : ''}”` : '';
function nsLgHead(title, sub) {
  return `<button type="button" class="nsl-back" data-nsl-back>‹ ${nsEsc(i18t('nsl_all_starts'))}</button><h3 class="nsl-t">${nsEsc(title)}</h3>${sub ? `<p class="nsl-sub">${nsEsc(sub)}</p>` : ''}`;
}
/* ONE ROW BUILDER for every list here: a round mark in the stream's tone, the name, a side word, the first line quoted,
   a word at the right; the chosen row opens in place with its sentence and its one black button */
function nsLgRowHtml(r) {
  return `<div class="nsl-r${r.on ? ' is-on' : ''}" role="button" tabindex="0" aria-pressed="${r.on ? 'true' : 'false'}" data-nsl-row="${nsEsc(r.key)}">
    <i class="nsl-mk" style="background:var(--st-${r.tone}-bg);color:var(--st-${r.tone}-fg)" aria-hidden="true">${nsEsc(r.mark)}</i>
    <span class="nsl-tx"><span class="nsl-l1"><b>${nsEsc(r.name)}</b>${r.side ? `<span class="nsl-side" style="color:var(--st-${r.tone}-fg)">${nsEsc(r.side)}</span>` : ''}</span>${r.quote ? `<span class="nsl-q">${nsEsc(r.quote)}</span>` : ''}${r.on ? `<span class="nsl-open"><span class="nsl-ss">${nsEsc(r.openWords || '')}</span><button type="button" class="ui-btn ui-btn-primary ui-btn-sm" data-nsl-go="${nsEsc(r.key)}">${nsEsc(r.goLabel)}</button></span>` : ''}</span>
    <span class="nsl-n">${r.right || ''}</span></div>`;
}
/* THE STREAMS AS CHIPS ON ONE LINE: All, then the streams by how many, four shown and the rest behind More */
function nsLgChipsHtml(counts, on, more, total) {
  const ids = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  const shown = more ? ids : ids.slice(0, 4);
  const chip = (id, label, n, tone) => `<button type="button" class="nsl-chip${on === id ? ' is-on' : ''}" data-nsl-chip="${nsEsc(id)}">${tone ? `<i class="nsl-dot" style="background:var(--st-${tone}-dot)"></i>` : ''}${nsEsc(label)} <em>${n}</em></button>`;
  return `<div class="nsl-chips">${chip('', i18t('nsl_all'), total, '')}${shown.map(id => chip(id, nsLgStreamName(id) || id, counts[id], nsLgTone(id))).join('')}${!more && ids.length > 4 ? `<button type="button" class="nsl-chip" data-nsl-more>${nsEsc(i18t('nsl_more'))}${typeof icon === 'function' ? icon('chevD', 'w-3 h-3') : ''}</button>` : ''}</div>`;
}
/* a need, not only a name (the same reading Our paper's ask box makes): small words left out, each word by its stem */
function nsLgMatches(text, q) {
  const stop = (typeof TPLN_STOP !== 'undefined' && TPLN_STOP) || new Set();
  const words = String(q || '').toLowerCase().split(/[^a-z0-9À-ɏ]+/).filter(w => w.length > 1 && !stop.has(w));
  if (!words.length) return true;
  const t = String(text || '').toLowerCase();
  return words.some(w => t.includes(w.length > 5 ? w.slice(0, 5) : w));
}
/* the back link and a row's press, delegated once on the tab itself (its insides are redrawn) */
function nsLgWire(host, on) {
  host._nsl = on;
  if (host.dataset.nslWired) return;
  host.dataset.nslWired = '1';
  host.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('[data-nsl-back]')) { e.preventDefault(); nsBack(); return; }
    if (host._nsl && host._nsl.click) host._nsl.click(e, t);
  });
  host.addEventListener('keydown', e => { if (host._nsl && host._nsl.key) host._nsl.key(e); });
  host.addEventListener('input', e => { if (host._nsl && host._nsl.input) host._nsl.input(e); });
  host.addEventListener('change', e => { if (host._nsl && host._nsl.change) host._nsl.change(e); });
  ['dragover', 'dragleave', 'drop'].forEach(ev => host.addEventListener(ev, e => { if (host._nsl && host._nsl.drag) host._nsl.drag(ev, e); }));
}
const nsLgSay = (host, msg, err) => { const el = host && host.querySelector('[data-nsl-say]'); if (!el) return; el.textContent = msg || ''; el.classList.toggle('err', !!err); };

/* ---------------- FROM A TEMPLATE YOU HAVE — the Legora way ---------------- */
const _nsBuiltinMeta = {};
function nsLgBuiltinMeta(id) {
  if (_nsBuiltinMeta[id]) return _nsBuiltinMeta[id];
  let secs = [], q = '';
  try {
    const b = typeof tplBuiltinDraftBody === 'function' ? tplBuiltinDraftBody(id) : null;
    if (b) { secs = (b.blocks || []).filter(x => x.blockType === 'heading').map(x => String(x.content || '').replace(/<[^>]*>/g, '').replace(/^\s*\d+(\.\d+)*\.?\s*/, '').trim()).filter(Boolean); q = nsLgFirstLine(b.html); }
  } catch (_) { globalThis.hatiQuiet?.('views/newstandard:nsLgBuiltinMeta', _); /* a paper that cannot be read shows its name alone */ }
  return (_nsBuiltinMeta[id] = { secs, q });
}
function nsLgTemplate(o = {}) {
  nsStyle();
  const st = { q: '', ls: '', more: false, pick: (typeof TEMPLATES === 'object' && o.pick && TEMPLATES[o.pick]) ? o.pick : null, got: null, paste: false, pasted: null, busy: false };
  let editor = null;
  const builtins = (typeof TEMPLATES === 'object' ? Object.values(TEMPLATES) : [])
    .filter(t => typeof templateAllowedForRole !== 'function' || templateAllowedForRole(t.id, (typeof currentUser === 'function' && currentUser() || {}).role || 'viewer'));
  const counts = {}; builtins.forEach(t => { if (t.folder) counts[t.folder] = (counts[t.folder] || 0) + 1; });
  const listHtml = () => {
    const rows = [];
    if (st.got) rows.push(nsLgRowHtml({ key: '__file', on: true, tone: 'green', mark: '✓', name: st.got.fileName || i18t('nsl_your_file'), side: i18t('nsl_your_file'),
      quote: nsLgQuote(nsLgFirstLine(st.got.html)), openWords: i18t('ns_copied'), goLabel: i18t('ns_open_builder') }));
    builtins.forEach(t => {
      const m = nsLgBuiltinMeta(t.id), stream = nsLgStreamName(t.folder);
      if (st.ls && t.folder !== st.ls) return;
      if (!nsLgMatches([t.name, stream, m.q, t.blurb].join(' '), st.q)) return;
      rows.push(nsLgRowHtml({ key: t.id, on: !st.got && st.pick === t.id, tone: nsLgTone(t.folder), mark: nsLgInitials(t.name), name: t.name, side: stream,
        quote: nsLgQuote(m.q), right: m.secs.length ? nsEsc(i18tn('nsl_secs_n', m.secs.length, { n: m.secs.length })) : '',
        openWords: m.secs.length ? i18t('nsl_open_secs', { n: m.secs.length, list: m.secs.join(' · ') }) : '', goLabel: i18t('ns_open_builder') }));
    });
    return rows.join('') || `<p class="nsl-none">${nsEsc(i18t('nsl_none'))}</p>`;
  };
  const paint = () => {
    const host = nsLgHost(); if (!host) return;
    nsMount(`<div class="nsl">${nsLgHead(i18t('ns_template'), i18t('nsl_tpl_sub'))}
      <div class="nsl-ask" data-nsl-drop><span class="nsl-ask-ic" aria-hidden="true">${typeof icon === 'function' ? icon('search', 'w-4 h-4') : ''}</span>
        <input type="search" id="nsl-q" value="${nsEsc(st.q)}" placeholder="${nsEsc(i18t('nsl_tpl_ph'))}" aria-label="${nsEsc(i18t('nsl_tpl_ph'))}" autocomplete="off">
        <label class="nsl-or">${nsEsc(i18t('nsl_choose_file'))}<input type="file" id="nsl-file" accept=".docx,.pdf,.txt,.md" hidden></label>
        <button type="button" class="nsl-or" data-nsl-paste>${nsEsc(i18t('nsl_or_paste'))}</button></div>
      ${st.paste ? `<div class="nsl-paste"><div id="nsl-paste-box" class="ns-paste scroll-thin doc-surface" data-placeholder="${nsEsc(i18t('lb_open_in_word'))}"></div>
        <div class="nsl-paste-f"><button type="button" class="ui-btn ui-btn-sm" data-nsl-paste-x>${nsEsc(i18t('act_cancel'))}</button><button type="button" class="ui-btn ui-btn-primary ui-btn-sm" data-nsl-paste-go>${nsEsc(i18t('ns_open_builder'))}</button></div></div>` : ''}
      ${nsLgChipsHtml(counts, st.ls, st.more, builtins.length)}
      <div class="nsl-say" data-nsl-say></div>
      <div class="nsl-list" id="nsl-list">${listHtml()}</div></div>`);
    if (st.paste) { const box = document.getElementById('nsl-paste-box'); if (box && typeof richEditor === 'function') editor = richEditor(box, {}); }
  };
  const repaintList = () => { const el = document.getElementById('nsl-list'); if (el) el.innerHTML = listHtml(); };
  const go = async (btn, tab, data) => {
    if (st.busy) return; st.busy = true;
    const was = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = i18t('ns_opening'); }
    try { await nsTplMake(tab, data); }
    catch (e) { st.busy = false; if (btn) { btn.disabled = false; btn.textContent = was; } nsLgSay(nsLgHost(), e.message || String(e), true); }
  };
  const readFile = async file => {
    if (!file) return;
    nsLgSay(nsLgHost(), i18t('ns_reading'));
    try { const r = await nsReadFile(file, m => nsLgSay(nsLgHost(), m)); st.got = { ...nsCopy(r.html, r.report, r.fileName), kind: r.kind, fileName: r.fileName, html: r.html }; nsLgSay(nsLgHost(), ''); repaintList(); }
    catch (err) { st.got = null; nsLgSay(nsLgHost(), err.message || String(err), true); }
  };
  const host = nsLgHost(); if (!host) return;
  nsLgWire(host, {
    click: (e, t) => {
      const g = t.closest('[data-nsl-go]');
      if (g) { e.preventDefault(); e.stopPropagation(); const k = g.getAttribute('data-nsl-go');
        if (k === '__file') return go(g, 'upload', { copy: st.got });
        return go(g, 'hati', { pick: k }); }
      if (t.closest('[data-nsl-paste]')) { st.paste = true; paint(); setTimeout(() => editor && editor.focus && editor.focus(), 30); return; }
      if (t.closest('[data-nsl-paste-x]')) { st.paste = false; paint(); return; }
      if (t.closest('[data-nsl-paste-go]')) { const html = editor ? editor.get() : ''; return go(t.closest('[data-nsl-paste-go]'), 'paste', { copy: nsCopy(html, null, '') }); }
      if (t.closest('[data-nsl-more]')) { st.more = true; paint(); return; }
      const c = t.closest('[data-nsl-chip]'); if (c) { st.ls = c.getAttribute('data-nsl-chip'); paint(); return; }
      const r = t.closest('[data-nsl-row]'); if (r) { const k = r.getAttribute('data-nsl-row'); if (k === '__file') return; st.got = null; st.pick = st.pick === k ? null : k; repaintList(); }
    },
    key: e => { const r = e.target && e.target.closest && e.target.closest('[data-nsl-row]'); if (r && (e.key === 'Enter' || e.key === ' ') && e.target === r) { e.preventDefault(); r.click(); } },
    input: e => { if (e.target && e.target.id === 'nsl-q') { st.q = e.target.value || ''; repaintList(); } },
    change: e => { if (e.target && e.target.id === 'nsl-file') Promise.resolve(readFile(e.target.files && e.target.files[0])).catch(err => globalThis.hatiQuiet?.('views/newstandard:change (1)', err)); },
    drag: (ev, e) => { const z = e.target && e.target.closest && e.target.closest('[data-nsl-drop]'); if (!z) return; e.preventDefault();
      z.classList.toggle('is-over', ev === 'dragover'); if (ev === 'drop') Promise.resolve(readFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0])).catch(err => globalThis.hatiQuiet?.('views/newstandard:drag (1)', err)); },
  });
  paint();
  /* ARRIVED FOR ONE PAPER (Our paper's door): it is chosen, its Open in the builder ready, and in view; nothing pressed */
  if (st.pick) { const r = host.querySelector(`[data-nsl-row="${(window.CSS && CSS.escape) ? CSS.escape(st.pick) : st.pick}"]`);
    if (r) { if (typeof landOn === 'function') landOn(r, { block: 'nearest' }); else try { r.scrollIntoView({ block: 'nearest' }); } catch (_) { globalThis.hatiQuiet?.('views/newstandard:nsLgTemplate', _); } } }
}

/* ---------------- FROM ONE OF OUR CONTRACTS — the Legora way ---------------- */
function nsLgContract() {
  nsStyle();
  const all = ((typeof state === 'object' && state && state.contracts) || []).filter(nsHasWording)
    .slice().sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
  if (!all.length) { toast(i18t('lib_pick_none'), 'warn'); nsHostBack(); return; }
  const signed = c => typeof negoExecuted === 'function' && negoExecuted(c);
  const st = { q: '', f: '', pick: null, busy: false };
  const lineOf = c => nsLgFirstLine(c.redlineText ? (typeof textToRich === 'function' ? textToRich(c.redlineText) : '<p>' + nsEsc(c.redlineText).replace(/\n+/g, '</p><p>') + '</p>') : '<p>' + nsEsc(String((c.upload && c.upload.extractedText) || '')).replace(/\n+/g, '</p><p>') + '</p>');
  const nSigned = all.filter(signed).length;
  const listHtml = () => all.filter(c => (!st.f || (st.f === 'signed') === signed(c)) && nsLgMatches([c.name, c.counterparty, c.id, c.contractNo].join(' '), st.q)).slice(0, 200).map(c => {
    const ref = typeof contractRef === 'function' ? contractRef(c) : c.id, ok = signed(c), tone = ok ? 'green' : 'amber';
    return nsLgRowHtml({ key: c.id, on: st.pick === c.id, tone: nsLgTone(c.folder), mark: nsLgInitials(c.counterparty || c.name), name: c.name || ref,
      side: [c.counterparty, ref].filter(Boolean).join(' · '), quote: nsLgQuote(lineOf(c)),
      right: `<span class="nsl-st" style="color:var(--st-${tone}-fg)"><i class="nsl-dot" style="background:var(--st-${tone}-dot)"></i>${nsEsc(ok ? i18t('nsl_signed') : (typeof statusLabel === 'function' ? statusLabel(c.status) : c.status))}</span>`,
      openWords: i18t('nsl_ctr_open'), goLabel: i18t('nsl_ctr_go') });
  }).join('') || `<p class="nsl-none">${nsEsc(i18t('nsl_none'))}</p>`;
  const chip = (id, label, n) => `<button type="button" class="nsl-chip${st.f === id ? ' is-on' : ''}" data-nsl-f="${id}">${nsEsc(label)} <em>${n}</em></button>`;
  const paint = () => nsMount(`<div class="nsl">${nsLgHead(i18t('ns_contract'), i18t('nsl_ctr_sub'))}
    <div class="nsl-ask"><span class="nsl-ask-ic" aria-hidden="true">${typeof icon === 'function' ? icon('search', 'w-4 h-4') : ''}</span><input type="search" id="nsl-q" value="${nsEsc(st.q)}" placeholder="${nsEsc(i18t('nsl_ctr_ph'))}" aria-label="${nsEsc(i18t('nsl_ctr_ph'))}" autocomplete="off"></div>
    <div class="nsl-chips">${chip('', i18t('nsl_all'), all.length)}${nSigned ? chip('signed', i18t('nsl_signed'), nSigned) : ''}${all.length - nSigned ? chip('open', i18t('nsl_unsigned'), all.length - nSigned) : ''}</div>
    <div class="nsl-say" data-nsl-say></div><div class="nsl-list" id="nsl-list">${listHtml()}</div></div>`);
  const repaintList = () => { const el = document.getElementById('nsl-list'); if (el) el.innerHTML = listHtml(); };
  const host = nsLgHost(); if (!host) return;
  nsLgWire(host, {
    click: async (e, t) => {
      const g = t.closest('[data-nsl-go]');
      if (g) { e.preventDefault(); e.stopPropagation(); const c = all.find(x => x.id === g.getAttribute('data-nsl-go')); if (!c || st.busy) return;
        if (!nsApi()) { closeModal(); return typeof saveContractAsTemplate === 'function' ? saveContractAsTemplate(c) : null; }
        if (typeof newPaperBlock === 'function' && newPaperBlock()) return;
        st.busy = true; const was = g.textContent; g.disabled = true; g.textContent = i18t('ns_opening');
        try { await nsCtrMake(c); } catch (err) { st.busy = false; g.disabled = false; g.textContent = was; nsLgSay(nsLgHost(), err.message || String(err), true); }
        return; }
      const f = t.closest('[data-nsl-f]'); if (f) { st.f = f.getAttribute('data-nsl-f'); paint(); return; }
      const r = t.closest('[data-nsl-row]'); if (r) { const k = r.getAttribute('data-nsl-row'); st.pick = st.pick === k ? null : k; repaintList(); }
    },
    key: e => { const r = e.target && e.target.closest && e.target.closest('[data-nsl-row]'); if (r && (e.key === 'Enter' || e.key === ' ') && e.target === r) { e.preventDefault(); r.click(); } },
    input: e => { if (e.target && e.target.id === 'nsl-q') { st.q = e.target.value || ''; repaintList(); } },
  });
  paint();
}

/* ---------------- FROM NOTHING — the Shelf ---------------- */
/* THE PROPOSAL AS ONE CALM TABLE (owner: "Build as drawn", 23 Nov 2026): beside the sentence, chips with their counts
   (All · Your library · Jambo drafts · Our playbook; a choice with none not drawn), then tick · section · where its
   words come from as a soft badge. A name CHOOSES its row (st.sel, the panel quotes it); the tick is the same tick as
   the contents page's (data-nss-sec). Reads st only. */
function nsKeepTableHtml(st) {
  const L = st.list || [], E = nsEsc;
  const SRC = { lib: 'tb_src_lib', std: 'tb_src_std', ai: 'tb_src_ai', nb: 'tb_src_nb' }, TONE = { lib: 'gray', std: 'green', ai: 'violet', nb: 'pink' };
  const n = k => L.filter(x => (x.src || 'ai') === k).length;
  const f = ['all', 'nb', 'lib', 'std', 'ai'].includes(st.f) ? st.f : 'all';
  const chip = (k, label, c) => (k === 'all' || c) ? `<button type="button" class="nsk-chip${f === k ? ' is-on' : ''}" data-nsk-f="${k}">${E(label)} <b>${c}</b></button>` : '';
  const chips = `<div class="nsk-chips">${chip('all', i18t('nsk_all'), L.length)}${chip('nb', i18t('tb_src_nb'), n('nb'))}${chip('lib', i18t('tb_src_lib'), n('lib'))}${chip('ai', i18t('tb_src_ai'), n('ai'))}${chip('std', i18t('tb_src_std'), n('std'))}</div>`;
  const rows = L.map((x, i) => {
    const src = x.src || 'ai'; if (f !== 'all' && src !== f) return '';
    const lib = i === st.sel && src === 'lib' && typeof tbLibraryFor === 'function' ? tbLibraryFor(x.heading) : null;
    const q = i === st.sel ? (lib ? '“' + _nsFirstSentence(lib.preferred) + '”' : (x.intent || '')) : '';
    return `<tr class="${i === st.sel ? 'is-sel' : ''}${x.on ? '' : ' is-off'}"><td class="nsk-k"><input type="checkbox" data-nss-sec="${i}"${x.on ? ' checked' : ''} aria-label="${E(x.heading)}"></td>
      <td><button type="button" class="nsk-h" data-nss-pick="${i}">${i + 1}. ${E(x.heading)}</button>${x.nb ? `<span class="nsk-nb">${E(nsnFromSay(x.nb))}</span>` : ''}${q ? `<span class="nsk-q">${E(q)}</span>` : ''}</td>
      <td class="nsk-s"><span class="tb-bdg is-${TONE[src]}"><i></i>${E(i18t(SRC[src]))}</span></td></tr>`; }).join('');
  return `${chips}<div class="nsk-wrap"><table class="nsk-t"><thead><tr><th></th><th>${E(i18t('nsk_sec'))}</th><th class="r">${E(i18t('nsk_from'))}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
/* WHEN A LIBRARY CLAUSE PLAINLY DOES NOT FIT (as drawn, 23 Nov 2026): no AI — the party words the clause's own text
   uses, set against the reader's sentence. Said only where the clause names a party role the sentence never does;
   nothing is changed, it is a line in the panel. */
const NS_ROLES = ['Buyer', 'Seller', 'Supplier', 'Customer', 'Distributor', 'Licensee', 'Licensor', 'Landlord', 'Tenant', 'Lessor', 'Lessee', 'Employer', 'Employee', 'Contractor', 'Client', 'Carrier', 'Agent', 'Purchaser', 'Vendor', 'Service Provider'];
function nsMisfitRoles(clause, said) {
  const t = String(clause || ''), s = String(said || '').toLowerCase();
  const inClause = NS_ROLES.filter(r => new RegExp('\\b' + r + 's?\\b').test(t));
  if (!inClause.length || !s.trim()) return [];
  return inClause.filter(r => !s.includes(r.toLowerCase()));
}
/* ---------------- FROM THE NOTEBOOK (owner's pick "The Legora + Stripe way", 26 Nov 2026) ----------------
   On From nothing the person links up to NSN_MAX documents from the Notebook (Company · Mine, the shelves they may see:
   GET /api/notebook is the wall). Each linked document is ONE ROW: its name, a soft badge (Jambo decides · Your note ·
   Say what to bring), the sections it prints, its first words quoted, and the choice answered IN the row — Let Jambo
   decide, or Say what to bring (one open line). Propose the sections sends only ids and notes; the server reads the
   documents (nbLinkedRead) and the contents page marks each section drawn from one ("From the Notebook", its §s). */
const NSN_MAX = 5, NSN_NOTE_MAX = 400;
let _nsnList = null;
const _nsnFull = new Map();
async function nsnListLoad() {
  if (_nsnList) return _nsnList;
  const r = await api('notebook', 'GET', null, { quiet: true });
  _nsnList = Array.isArray(r && r.docs) ? r.docs : [];
  return _nsnList;
}
async function nsnDocLoad(id) {
  if (_nsnFull.has(id)) return _nsnFull.get(id);
  const r = await api('notebook/' + encodeURIComponent(id), 'GET', null, { quiet: true });
  const d = (r && r.doc) || null; if (d) _nsnFull.set(id, d); return d;
}
/* the labels the document prints (its "Start" — the title and words before its first heading — is not one) */
const nsnLabels = d => [...new Set(((d && d.sections) || []).map(x => x.n).filter(n => n && n !== 'Start'))];
/* the first words of its first labelled section, the heading line left out */
function nsnFirstWords(d) {
  const x = ((d && d.sections) || []).find(y => y.n && y.n !== 'Start' && String(y.text || '').trim());
  if (!x) return null;
  const lines = String(x.text).split('\n').map(l => l.trim()).filter(Boolean);
  const body = lines.length > 1 ? lines.slice(1).join(' ') : lines[0].replace(/^\S+\s+/, '');
  return { n: x.n, q: _nsFirstSentence(body) };
}
const nsnBadgeOf = l => l.mode === 'jambo' ? ['green', 'nsn_b_jambo'] : (String(l.note || '').trim() ? ['steel', 'nsn_b_note'] : ['amber', 'nsn_b_say']);
function nsnBadgeHtml(l, i) { const [t, k] = nsnBadgeOf(l); return `<span class="tb-bdg is-${t}" id="nsn-bd-${i}"><i></i>${nsEsc(i18t(k))}</span>`; }
/* THE CARD WAY IN (owner's pick, 26 Nov 2026, as drawn): nothing linked = ONE dashed card (book mark, a heading, one line,
   Link a document); the press opens it into the shelves the reader may see (Company · Mine) with a search, FOUR ROWS
   SHOWN and the rest scrolling inside the card (shelves and search held), a count under it; a linked document is a
   solid card of the same shape (mark, name, badge, ×; shelf · kind · size · its first to last label; first words
   quoted; Let Jambo decide · Say what to bring; what to bring TYPED in words, a hint under it); "+ Link another" under
   the cards. */
const NSN_ROWS_SHOWN = 4;
const NSN_BOOK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z"/><path d="M4 19a2 2 0 0 1 2-2h13"/><path d="M9 7h6"/></svg>';
const nsnShelfOf = d => d.shelf || (d.mine ? 'mine' : 'company');
function nsnPickRowsHtml(st) {
  const E = nsEsc, L = st.nb || [];
  const shelf = st.nbShelf === 'mine' ? 'mine' : 'company', q = String(st.nbQ || '').trim().toLowerCase();
  const docs = (_nsnList || []).filter(d => nsnShelfOf(d) === shelf && (!q || String(d.name || '').toLowerCase().includes(q)));
  const full = L.length >= NSN_MAX;
  const rows = docs.length ? docs.map(d => { const on = L.some(l => l.id === d.id);
    return `<div class="nsn-prow"><div class="nsn-pt"><span class="nsn-pn">${E(d.name)}</span><span class="nsn-meta">${d.kind ? E(i18t('nb_kind_' + d.kind)) + ' · ' : ''}${E(i18tn('nsn_secs', d.sections || 0, { n: d.sections || 0 }))}</span></div>`
      + (on ? `<span class="nsn-meta">${E(i18t('nsn_is_linked'))}</span>` : `<button type="button" class="ui-btn nsn-lk" data-nsn-link="${E(d.id)}"${full ? ` disabled title="${E(i18t('nsn_max', { n: NSN_MAX }))}"` : ''}>${E(i18t('nsn_link_row'))}</button>`) + '</div>'; }).join('')
    : `<p class="nsn-say">${E(i18t(q ? 'nsn_none_match' : 'nsn_shelf_empty'))}</p>`;
  const count = docs.length > NSN_ROWS_SHOWN ? `<div class="nsn-pcount">${E(i18tn('nsn_count', docs.length, { n: docs.length }))}</div>` : '';
  return `<div class="nsn-plist" id="nsn-plist">${rows}</div>${count}`;
}
function nsnHtml(st) {
  const E = nsEsc, L = st.nb || [];
  const mark = `<span class="nsn-ic">${NSN_BOOK}</span>`;
  const pick = () => {
    if (!st.nbPick) return '';
    const inner = st.nbErr ? `<p class="nsn-say is-err">${E(st.nbErr)}</p>`
      : !_nsnList ? `<p class="nsn-say">${typeof busyHtml === 'function' ? busyHtml(i18t('nsn_loading')) : E(i18t('nsn_loading'))}</p>`
      : `<div class="nsn-ptabs">${['company', 'mine'].map(k => `<button type="button" class="nsn-pt-b${(st.nbShelf === 'mine' ? 'mine' : 'company') === k ? ' is-on' : ''}" data-nsn-shelf="${k}">${E(i18t('nsn_shelf_' + k))}</button>`).join('')}</div>
        <label class="nsn-srch"><span aria-hidden="true">⌕</span><input type="search" id="nsn-q" value="${E(st.nbQ || '')}" placeholder="${E(i18t('nsn_search_ph'))}" aria-label="${E(i18t('nsn_search_ph'))}"></label>
        <div id="nsn-pbody">${nsnPickRowsHtml(st)}</div>`;
    return `<div class="nsn-card is-empty is-pick"><div class="nsn-chead">${mark}<div class="nsn-cbody"><div class="nsn-ct">${E(i18t('nsn_pick_t'))}</div><div class="nsn-meta">${E(i18t('nsn_pick_s'))}</div></div><button type="button" class="nsl-or" data-nsn-pick aria-expanded="true">${E(i18t('nsn_done'))}</button></div><div class="nsn-pick">${inner}</div></div>`;
  };
  if (!L.length && !st.nbPick) return `<div class="nsn"><div class="nsn-card is-empty">${mark}<div class="nsn-cbody"><div class="nsn-ct">${E(i18t('nsn_empty_t'))}</div><div class="nsn-meta">${E(i18t('nsn_empty_s'))}</div></div><button type="button" class="ui-btn nsn-lk" data-nsn-pick aria-expanded="false">${E(i18t('nsn_link_doc'))}</button></div></div>`;
  const cards = L.map((l, i) => {
    const d = l.doc, labels = nsnLabels(d);
    const facts = [i18t('nsn_shelf_' + (l.shelf === 'mine' ? 'mine' : 'company')), l.kind ? i18t('nb_kind_' + l.kind) : '', l.n ? i18tn('nsn_secs', l.n, { n: l.n }) : '',
      labels.length > 1 ? i18t('nsn_range', { a: labels[0], b: labels[labels.length - 1] }) : (labels[0] || ''), d ? '' : i18t('nsn_loading')].filter(Boolean).join(' · ');
    const first = nsnFirstWords(d), q = first ? first.q : '';
    return `<div class="nsn-card">${mark}<div class="nsn-cbody"><div class="nsn-top"><span class="nsn-name">${E(l.name)}</span>${nsnBadgeHtml(l, i)}<button type="button" class="nsn-x" data-nsn-x="${E(l.id)}" aria-label="${E(i18t('nsn_unlink', { name: l.name }))}">${typeof icon === 'function' ? icon('x', 'w-4 h-4') : ''}</button></div>
      <div class="nsn-meta">${E(facts)}</div>
      ${q ? `<p class="nsn-q">“${E(q)}” <span>${E(first.n)}</span></p>` : ''}
      <div class="nsn-mode" role="group" aria-label="${E(l.name)}"><button type="button" data-nsn-mode="jambo" data-nsn-id="${E(l.id)}" aria-pressed="${l.mode === 'jambo'}">${E(i18t('nsn_m_jambo'))}</button><button type="button" data-nsn-mode="note" data-nsn-id="${E(l.id)}" aria-pressed="${l.mode === 'note'}">${E(i18t('nsn_m_note'))}</button></div>
      ${l.mode === 'note' ? `<textarea class="nsn-note" rows="2" maxlength="${NSN_NOTE_MAX}" data-nsn-note="${E(l.id)}" data-nsn-i="${i}" placeholder="${E(i18t('nsn_note_ph'))}">${E(l.note || '')}</textarea><p class="nsn-hint">${E(i18t('nsn_note_hint'))}</p>` : ''}</div></div>`;
  }).join('');
  const more = L.length && !st.nbPick && L.length < NSN_MAX ? `<button type="button" class="nsl-or nsn-more" data-nsn-pick aria-expanded="false">${E(i18t('nsn_link_another'))}</button>` : '';
  return `<div class="nsn">${cards}${pick()}${more}</div>`;
}
/* the ids and notes Propose sends; a note left empty is Jambo's to decide */
/* where a section's words will come from, as the contents page and the panel say it: "Data Processing Agreement, § 3, § 7" */
const nsnFromSay = nb => nb ? [String(nb.name || ''), ...(Array.isArray(nb.refs) ? nb.refs : [])].filter(Boolean).join(', ') : '';
const nsnBody = st => (st.nb || []).map(l => ({ id: l.id, note: l.mode === 'note' ? String(l.note || '').trim().slice(0, NSN_NOTE_MAX) : '' }));
/* THE REQUEST LINE ON FROM NOTHING: the request it is built for, with × to let it go; else the New agreement sheet's
   own "Start from a request" pill (the same picker, na-fr-*), drawn only while requests wait and only for who may draft */
function nsReqLineHtml(st) {
  const r = st.req && typeof intakeById === 'function' ? intakeById(st.req) : null;
  if (r) return `<div class="na-fromreq-row nss-req"><span class="na-fromreq-pill is-on">${typeof NA_INBOX_SVG === 'string' ? NA_INBOX_SVG : ''}<span>${nsEsc(i18t('nsl_req_on', { title: r.title || r.id }))}</span><button type="button" class="nss-req-x" data-nss-req-x aria-label="${nsEsc(i18t('nsl_req_off'))}" title="${nsEsc(i18t('nsl_req_off'))}">${typeof icon === 'function' ? icon('x', 'w-4 h-4') : ''}</button></span></div>`;
  const L = typeof intakeDraftable === 'function' ? intakeDraftable() : [];
  if (!L.length) return '';
  return `<div class="na-fromreq-row nss-req"><button type="button" id="nss-req-btn" class="na-fromreq-pill" aria-haspopup="dialog" aria-expanded="false">${typeof NA_INBOX_SVG === 'string' ? NA_INBOX_SVG : ''}<span>${nsEsc(i18t('na_from_req_start'))}</span><span class="na-fromreq-n">${L.length}</span>${typeof NA_CARET_SVG === 'string' ? NA_CARET_SVG : ''}</button></div>`;
}
/* HOW IT IS WRITTEN (owner, 2 Dec 2026: "add a selection from whole vs clause by clause"): one choice of two grey
   pills, Whole contract first; the one black button opens the Builder that way (walk true: Jambo writes every section
   at once; clause: the sections open empty) */
function nsHowHtml(st) {
  const E = nsEsc, how = st.how === 'clause' ? 'clause' : 'whole';
  return `<div class="nss-how"><span class="nss-how-l">${E(i18t('nsl_how_t'))}</span><div class="nsn-mode" role="group" aria-label="${E(i18t('nsl_how_t'))}"><button type="button" data-nss-how="whole" aria-pressed="${how === 'whole'}">${E(i18t('nsl_how_whole'))}</button><button type="button" data-nss-how="clause" aria-pressed="${how === 'clause'}">${E(i18t('nsl_how_clause'))}</button></div><p class="nss-how-s">${E(i18t(how === 'clause' ? 'nsl_how_clause_s' : 'nsl_how_whole_s'))}</p></div>`;
}
function nsLgScratch(o = {}) {
  nsStyle(); nsShelfWire();
  const ai = typeof copilotAvailable === 'function' && copilotAvailable();
  /* FROM A REQUEST, AS THE OTHER STARTS (owner, 2 Dec 2026): the request this paper is built for (o.req, or one chosen
     here with the New agreement sheet's own picker) is the Builder's (intakeBuildStart); built for none, a link left
     over from an earlier sitting is let go, so a Publish never drafts for a request nobody chose */
  const req0 = o.req && typeof intakeById === 'function' ? intakeById(String(o.req)) : null;
  if (req0 && typeof intakeBuildStart === 'function') intakeBuildStart(req0.id);
  else if (typeof intakeBuildDone === 'function') intakeBuildDone();
  const st = { req: req0 ? req0.id : null, how: 'whole', said: String(o.said || ''), step: 'say', d: null, list: null, busy: false, name: '', sel: -1, extra: [], nb: [], nbPick: false, nbShelf: 'company', nbErr: '', nbQ: '' };
  _nsShelf = { st, kept: () => (st.list || []).filter(x => x.on).length };
  const SRC = { lib: 'tb_src_lib', std: 'tb_src_std', ai: 'tb_src_ai', nb: 'tb_src_nb' };
  const nameOf = () => st.name || nsNameFromSentence(st.said) || '';
  const paperHtml = () => {
    /* THE CONTENTS PAGE (owner, 14 Nov 2026: "the paper should stay the same size, if there are more clauses, they
       should go on a scroll"): one line a section — tick, number, name, a dotted line to where its words come from;
       unticked struck through; the list scrolls inside the paper, its title and key stay put. A press on a name shows
       that section in Jambo's panel (nsShelfPanelHtml). */
    if (st.step === 'keep' && st.list) {
      const srcs = new Set(st.list.map(x => x.src));
      const key = ['nb', 'lib', 'std', 'ai'].filter(k => srcs.has(k)).map(k => `<span><i class="nss-kd is-${k}"></i>${nsEsc(i18t('nsl_key_' + k))}</span>`).join('');
      return `<div class="nss-pg is-toc"><h4>${nsEsc(nameOf() || i18t('ns_untitled'))}</h4><h5>${nsEsc(i18t('nsl_contents'))}</h5>
        <div class="nss-tl" id="nss-tl">${st.list.map((x, i) => `<div class="nss-tr${x.on ? '' : ' is-off'}${st.sel === i ? ' is-sel' : ''}"><input type="checkbox" data-nss-sec="${i}"${x.on ? ' checked' : ''} aria-label="${nsEsc(x.heading)}"><button type="button" class="nss-tn" data-nss-pick="${i}">${i + 1}. ${nsEsc(x.heading)}</button><span class="nss-dots" aria-hidden="true"></span><span class="nss-w is-${x.src || 'ai'}"${x.nb ? ` title="${nsEsc(nsnFromSay(x.nb))}"` : ''}>${nsEsc(i18t(SRC[x.src || 'ai']))}</span></div>`).join('')}</div>
        <div class="nss-key">${key}</div></div>
        <div class="nss-under"><span>${nsEsc(i18t('nsl_kept', { n: kept(), m: st.list.length }))}</span><span>${nsEsc(i18t('nsl_press_name'))}</span></div>`;
    }
    return `<div class="nss-pg"><h4 id="nss-name">${nsEsc(nameOf() || i18t('nsl_new_paper'))}</h4><div class="nss-bars" aria-hidden="true">${'<div><i></i><i></i><i class="s"></i></div>'.repeat(4)}</div></div>
      <p class="nss-note">${nsEsc(i18t('nsl_new_note'))}</p>`;
  };
  const kept = () => (st.list || []).filter(x => x.on).length;
  const leftHtml = () => {
    if (st.step === 'keep') {
      const n = kept();
      return `<label class="nss-fld"><span>${nsEsc(i18t('ns_what_for'))}</span><textarea id="nss-say" rows="3" maxlength="${NS_SAY_MAX}">${nsEsc(st.said)}</textarea></label>
        ${nsKeepTableHtml(st)}
        ${nsHowHtml(st)}
        <div class="nss-foot"><button type="button" class="ui-btn" data-nsl-back>${nsEsc(i18t('act_back'))}</button><button type="button" class="ui-btn" data-nss-again>${nsEsc(i18t('tb_pb_start_again'))}</button><span class="sp"></span>
        <button type="button" class="ui-btn ui-btn-primary" data-nss-open${n ? '' : ' disabled'}>${nsEsc(i18tn(st.how === 'clause' ? 'nsl_open_clause_n' : 'nsl_open_n', n, { n }))}</button></div>`;
    }
    return `<label class="nss-fld"><span>${nsEsc(i18t('ns_what_for'))}</span><textarea id="nss-say" rows="5" maxlength="${NS_SAY_MAX}" placeholder="${nsEsc(i18t('ns_what_for_ph'))}">${nsEsc(st.said)}</textarea></label>
      <div class="nss-ex">${nsEsc(i18t('nsl_try'))} <button type="button" class="nsl-or" data-nss-ex="1">${nsEsc(i18t('nsl_ex1_t'))}</button><button type="button" class="nsl-or" data-nss-ex="2">${nsEsc(i18t('nsl_ex2_t'))}</button><button type="button" class="nsl-or" data-nss-ex="3">${nsEsc(i18t('nsl_ex3_t'))}</button></div>
      ${nsnHtml(st)}
      <div class="nss-foot"><button type="button" class="ui-btn" data-nsl-back>${nsEsc(i18t('act_back'))}</button><span class="sp"></span><button type="button" class="ui-btn ui-btn-primary" data-nss-go${ai ? '' : ` title="${nsEsc(i18t('tb_pb_nokey'))}"`}>${nsEsc(ai ? i18t('ns_propose') : i18t('ns_open_builder'))}</button></div>`;
  };
  const sub = () => st.step === 'keep' && st.list
    ? i18t(st.list.some(x => x.src === 'nb') ? 'tb_out_lead_nb' : 'tb_out_lead', { n: st.list.length, nb: st.list.filter(x => x.src === 'nb').length, lib: st.list.filter(x => x.src === 'lib').length, std: st.list.filter(x => x.src === 'std').length, ai: st.list.filter(x => x.src === 'ai').length })
    : i18t('nsl_new_sub');
  const paint = () => {
    const tl = document.getElementById('nss-tl'), top = tl ? tl.scrollTop : 0;
    nsMount(`<div class="nsl">${nsReqLineHtml(st)}${nsLgHead(i18t('ns_scratch'), sub())}<div class="nss-two"><div class="nss-l">${leftHtml()}<div class="nsl-say" data-nsl-say></div></div><div class="nss-r">${paperHtml()}</div></div></div>`);
    const t2 = document.getElementById('nss-tl');
    if (t2) { t2.scrollTop = top; const end = () => t2.classList.toggle('is-end', t2.scrollTop + t2.clientHeight >= t2.scrollHeight - 2); end(); t2.addEventListener('scroll', end); }
    nsShelfDock();
  };
  st.repaint = paint;
  const open = async (btn, walk) => {
    if (st.busy) return; st.busy = true;
    const was = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = i18t('ns_opening'); }
    try {
      const cats = typeof templateCategories === 'function' ? templateCategories().map(c => c.id) : ['sales', 'procurement', 'employment', 'nda', 'other'];
      const d = st.d;
      /* A TEMPLATE'S DESCRIPTION IS WHAT IT IS FOR, NEVER ONE DEAL'S WORDS (user testing, 2 Dec 2026: "the Pallet Pool
         template's description is the request text I typed in the earlier test" — and those words, "our", "year", then
         matched every later request to it): it says "Use when …" for the kind of paper it is, from its own name */
      /* WHO PAYS, AS CHECKED ON THE FACTS (MK-527 fix 1): we pay them = a purchasing paper, they pay us = a sales paper */
      const paid = st.facts && st.facts.F ? st.facts.F.pays : '';
      const cat = paid === 'supplier' && cats.includes('procurement') ? 'procurement' : paid === 'customer' && cats.includes('sales') ? 'sales'
        : d && cats.includes(d.category) ? d.category : 'other';
      const made = await nsCreate({ name: nameOf() || i18t('ns_untitled'), category: cat, origin: 'built_in_hati',
        description: i18t('ns_desc_from_name', { name: nameOf() || i18t('ns_untitled') }), ...(st.facts && st.facts.folder ? { folder: st.facts.folder } : {}) });
      /* THE BUILDER OPENS ALREADY HOLDING THE SECTIONS KEPT HERE: the same outline, the unticked named, added at once */
      const off = (st.list || []).filter(x => !x.on).map(x => x.heading);
      const noteOf = id => { const l = (st.nb || []).find(x => x.id === id); return l && l.mode === 'note' ? String(l.note || '').trim() : ''; };
      const secs = d ? (d.sections || []).map(x => x.nb ? { ...x, nb: { ...x.nb, note: noteOf(x.nb.id) } } : x) : [];
      await nsOpen(made.tid, made.vid, { kind: 'scratch', said: st.said, outline: d ? { sections: secs, note: d.note || '' } : null, off, extra: st.extra.filter(x => x.on).map(x => ({ heading: x.heading, intent: x.intent || '' })), add: !!d, walk, facts: st.facts || null });
    } catch (e) { st.busy = false; if (btn) { btn.disabled = false; btn.textContent = was; } nsLgSay(nsLgHost(), e.message || String(e), true); }
  };
  const propose = async btn => {
    st.said = String(st.said || '').trim().slice(0, NS_SAY_MAX);
    if (!st.said && ai) { nsLgSay(nsLgHost(), i18t('tb_pb_say_first'), true); return; }
    if (st.busy) return;
    /* THE FACTS FIRST (owner, 3 Dec 2026): Propose opens the facts pop-up — every fact read from the words, each one
       changeable; its own Propose goes on exactly as today, the facts carried with the words. Cancel changes nothing. */
    if (st.said && typeof factsSheetOpen === 'function') {
      const req = st.req && typeof intakeById === 'function' ? intakeById(st.req) : null;
      const facts = await factsSheetOpen({ said: st.said, req, facts: st.facts && st.facts.said === st.said ? st.facts : null, docs: (st.nb || []).map(l => l.name) });
      if (!facts) return;
      st.facts = { ...facts, said: st.said };
      /* the paper is named by the Agreement fact as checked (the outline's own name only where none is said) */
      if (String((facts.F && facts.F.title) || '').trim()) st.name = String(facts.F.title).trim();
      btn = document.querySelector('[data-nss-go]') || btn;
    }
    if (!ai) return open(btn, true);
    st.busy = true; btn.disabled = true; btn.textContent = i18t('ns_proposing'); nsLgSay(nsLgHost(), '');
    try {
      const nbOut = nsnBody(st);
      const fx = typeof factsSentence === 'function' && st.facts ? factsSentence(st.facts) : '';
      const d = await api('ai/outline', 'POST', { sentence: (st.said + fx).slice(0, 2000), kind: '', required: [], title: true, ...(nbOut.length ? { notebook: nbOut } : {}) }, { quiet: true });
      st.busy = false;
      st.d = d; st.name = (st.facts && st.facts.F && String(st.facts.F.title || '').trim()) || nsNameOk(d && d.title) || nsNameFromSentence(st.said) || '';
      /* the same list the Builder would draw (tbOutlineFrom): the model's headings, then Our standards' open positions */
      st.list = typeof tbOutlineFrom === 'function' ? tbOutlineFrom(d, st.said).sections : ((d && d.sections) || []).map(x => ({ heading: x.heading, intent: x.intent || '', on: !x.optional }));
      st.step = 'keep'; paint();
    } catch (e) { st.busy = false; btn.disabled = false; btn.textContent = i18t('ns_propose'); nsLgSay(nsLgHost(), nsWhy(e), true); }
  };
  const host = nsLgHost(); if (!host) return;
  nsLgWire(host, {
    click: (e, t) => {
      const rb = t.closest('#nss-req-btn'); if (rb) { e.preventDefault(); if (typeof naFromReqToggle === 'function') naFromReqToggle(rb, { onPick: id => {
          const r = typeof intakeById === 'function' ? intakeById(id) : null; if (!r) return;
          st.req = r.id; if (typeof intakeBuildStart === 'function') intakeBuildStart(r.id);
          st.said = typeof intakeAskedOf === 'function' ? intakeAskedOf(r) : String(r.need || r.title || '');
          st.step = 'say'; st.list = null; st.d = null; st.name = ''; paint();
          const box = document.getElementById('nss-say'); if (box && typeof fieldFocus === 'function') fieldFocus(box, { focusVisible: false }); } });
        return; }
      if (t.closest('[data-nss-req-x]')) { st.req = null; if (typeof intakeBuildDone === 'function') intakeBuildDone(); paint(); return; }
      const ex = t.closest('[data-nss-ex]'); if (ex) { st.said = i18t('nsl_ex' + ex.getAttribute('data-nss-ex')); paint(); return; }
      if (t.closest('[data-nsn-pick]')) { st.nbPick = !st.nbPick; st.nbQ = ''; paint();
        if (st.nbPick && !_nsnList) nsnListLoad().then(() => { st.nbErr = ''; paint(); }, e2 => { st.nbErr = nsWhy(e2); paint(); });
        return; }
      const sh = t.closest('[data-nsn-shelf]'); if (sh) { st.nbShelf = sh.getAttribute('data-nsn-shelf'); paint(); return; }
      const lk = t.closest('[data-nsn-link]'); if (lk) { const id = lk.getAttribute('data-nsn-link'); const d = (_nsnList || []).find(x => x.id === id);
        if (!d || st.nb.some(l => l.id === id) || st.nb.length >= NSN_MAX) return;
        const l = { id, name: d.name, shelf: nsnShelfOf(d), kind: d.kind || '', n: d.sections || 0, mode: 'jambo', note: '', doc: _nsnFull.get(id) || null };
        st.nb.push(l); st.nbPick = false; st.nbQ = ''; paint();
        if (!l.doc) nsnDocLoad(id).then(doc => { l.doc = doc; paint(); }, () => {});
        return; }
      const ux = t.closest('[data-nsn-x]'); if (ux) { const id = ux.getAttribute('data-nsn-x'); st.nb = st.nb.filter(l => l.id !== id); paint(); return; }
      const md = t.closest('[data-nsn-mode]'); if (md) { const l = st.nb.find(x => x.id === md.getAttribute('data-nsn-id')); if (l) { l.mode = md.getAttribute('data-nsn-mode') === 'note' ? 'note' : 'jambo'; paint();
        if (l.mode === 'note') { const box = document.querySelector(`[data-nsn-note="${CSS.escape(l.id)}"]`); if (box) try { box.focus(); } catch (_) { globalThis.hatiQuiet?.('views/newstandard:click (1)', _);} } } return; }
      const kf = t.closest('[data-nsk-f]'); if (kf) { st.f = kf.getAttribute('data-nsk-f'); paint(); return; }
      const g = t.closest('[data-nss-go]'); if (g) { Promise.resolve(propose(g)).catch(err => globalThis.hatiQuiet?.('views/newstandard:click (2)', err)); return; }
      if (t.closest('[data-nss-again]')) { st.step = 'say'; st.list = null; st.d = null; st.name = ''; st.sel = -1; st.extra = []; paint(); return; }
      const pk = t.closest('[data-nss-pick]'); if (pk) { const i = Number(pk.getAttribute('data-nss-pick')); st.sel = st.sel === i ? -1 : i; paint(); return; }
      const hw = t.closest('[data-nss-how]'); if (hw) { st.how = hw.getAttribute('data-nss-how') === 'clause' ? 'clause' : 'whole'; paint(); return; }
      const op = t.closest('[data-nss-open]'); if (op) { if (!kept()) { nsLgSay(nsLgHost(), i18t('tb_pb_none_ticked'), true); return; } open(op, st.how !== 'clause'); }
    },
    input: e => {
      if (e.target && e.target.id === 'nsn-q') { st.nbQ = e.target.value || ''; const pb = document.getElementById('nsn-pbody'); if (pb) pb.innerHTML = nsnPickRowsHtml(st); return; }
      const nn = e.target && e.target.getAttribute && e.target.getAttribute('data-nsn-note');
      if (nn) { const l = st.nb.find(x => x.id === nn); if (!l) return; l.note = String(e.target.value || '').slice(0, NSN_NOTE_MAX);
        const i = Number(e.target.getAttribute('data-nsn-i')), b = document.getElementById('nsn-bd-' + i);
        if (b) b.outerHTML = nsnBadgeHtml(l, i); return; }
      if (e.target && e.target.id === 'nss-say') { st.said = e.target.value || '';
        if (st.step === 'say') { const h = document.getElementById('nss-name'); if (h) h.textContent = nsNameFromSentence(st.said) || i18t('nsl_new_paper'); } }
    },
    change: e => {
      const b = e.target && e.target.closest && e.target.closest('[data-nss-sec]'); if (!b || !st.list) return;
      const x = st.list[Number(b.getAttribute('data-nss-sec'))]; if (x) { x.on = b.checked; paint(); }
    },
  });
  paint();
  const box = document.getElementById('nss-say'); if (box) setTimeout(() => { try { box.focus(); } catch (_) { globalThis.hatiQuiet?.('views/newstandard:nsLgScratch', _);} }, 40);
}

/* JAMBO'S PANEL BESIDE THE CONTENTS PAGE (owner, 14 Nov 2026: "the jambo panel is too empty for my comfort"): what
   the list is made of, how it stands against Our standards (tbCoverageOf over the ticked headings — the reading the
   Builder makes), and what happens next; a name pressed on the paper turns it to that section: what it covers, where
   its words come from, and a library section's first line. Read from the proposal and the book, no AI. */
let _nsShelf = null;
const nsShelfUp = () => !!(_nsShelf && _nsShelf.st.step === 'keep' && _nsShelf.st.list && nsHostOn());
const nsSayUp = () => !!(_nsShelf && _nsShelf.st.step === 'say' && nsHostOn());
function nsShelfDock() { if (typeof renderIntelDock === 'function') { try { renderIntelDock(); } catch (_) { globalThis.hatiQuiet?.('views/newstandard:nsShelfDock', _); /* the panel draws on its next turn */ } } }
const _nsFirstSentence = h => { const t = String(h || '').replace(/<[^>]*>/g, ' ').replace(/\{\{[^}]*\}\}/g, '…').replace(/\s+/g, ' ').trim(); const m = t.match(/^.{20,220}?[.;](\s|$)/); return (m ? m[0] : t.slice(0, 200)).trim(); };
function nsShelfPanelHtml() {
  if (!nsShelfUp()) return '';
  const st = _nsShelf.st, L = st.list, E = nsEsc;
  const SRC = { lib: 'tb_src_lib', std: 'tb_src_std', ai: 'tb_src_ai', nb: 'tb_src_nb' };
  if (st.sel >= 0 && L[st.sel]) {
    const x = L[st.sel], src = x.src || 'ai';
    const lib = src === 'lib' && typeof tbLibraryFor === 'function' ? tbLibraryFor(x.heading) : null;
    const first = lib ? _nsFirstSentence(lib.preferred) : '';
    return `<div class="nsj"><button type="button" class="nsj-back" data-nsj-all>‹ ${E(i18t('nsj_all', { n: L.length }))}</button>
      <p class="nsj-say">${st.sel + 1}. ${E(x.heading)}</p>
      ${x.intent ? `<p class="nsj-cap">${E(i18t('nsj_covers'))}</p><p class="nsj-t">${E(x.intent)}</p>` : ''}
      <p class="nsj-cap">${E(i18t('nsj_from'))}</p><p class="nsj-q2"><span class="nss-w is-${src}">${E(i18t(SRC[src]))}</span> · ${E(src === 'nb' ? i18t('nsj_from_nb', { where: nsnFromSay(x.nb) }) : i18t('nsj_from_' + src))}</p>
      ${first ? `<p class="nsj-cap">${E(i18t('nsj_opens'))}</p><p class="nsj-quote">“${E(first)}”</p>` : ''}
      ${(() => { const r = lib ? nsMisfitRoles(String(lib.preferred || '').replace(/<[^>]*>/g, ' '), st.said) : []; return r.length ? `<p class="nsj-t nsj-misfit">${E(i18t('nsj_misfit', { roles: r.map(w => (typeof langId === 'function' && langId() && langId() !== 'en') ? w : (/^[AEIOU]/.test(w) ? 'an ' : 'a ') + w).join(', ') }))}</p>` : ''; })()}
      <p class="nsj-t is-quiet">${E(i18t(x.on ? 'nsj_on' : 'nsj_off'))}</p></div>`;
  }
  const n = k => L.filter(x => (x.src || 'ai') === k).length, tot = L.length || 1;
  const parts = ['nb', 'lib', 'std', 'ai'].filter(k => n(k));
  const cat = st.d && st.d.category;
  const key = typeof tbPbKey === 'function' ? tbPbKey(cat || '', st.name || (typeof nsNameFromSentence === 'function' ? nsNameFromSentence(st.said) : '') || '') : '_default';
  const on = L.map((x, i) => ({ x, i })).filter(o => o.x.on);
  const cov = typeof tbCoverageOf === 'function' ? tbCoverageOf(on.map(o => ({ head: o.x.heading, text: o.x.heading, s: o.i })), key)   /* a kept heading is on the paper: the Builder writes it */ : null;
  const rows = cov ? cov.rows : [];
  const hit = rows.filter(r => r.state === 'hit').length;
  const stdHtml = rows.length ? rows.map(r => r.state === 'hit'
      ? `<div class="nsj-sr"><i class="nsj-d is-ok"></i>${E(r.category)}<span class="nsj-sw is-ok">${E(i18t('nsj_covered', { n: (r.where != null ? r.where + 1 : '') }))}</span></div>`
      : `<div class="nsj-sr"><i class="nsj-d is-gap"></i>${E(r.category)}<span class="nsj-sw is-gap">${E(i18t('nsj_missing'))} · <button type="button" class="nsl-or" data-nsj-add="${E(r.category)}">${E(i18t('nsj_add'))}</button></span></div>`).join('')
    : `<p class="nsj-t is-quiet">${E(i18t('nsj_no_std'))}</p>`;
  return `<div class="nsj"><p class="nsj-say">${E(i18tn('nsj_said', L.length, { n: L.length }))}</p>
    <div><div class="nsj-bar">${parts.map(k => `<span class="is-${k}" style="width:${(n(k) / tot * 100).toFixed(2)}%"></span>`).join('')}</div>
      <div class="nsj-lg">${parts.map(k => `<span><i class="nss-kd is-${k}"></i>${E(i18t('nsj_n_' + k, { n: n(k) }))}</span>`).join('')}</div></div>
    ${nsnPanelHtml(st)}
    <div><p class="nsj-cap">${E(i18t('nsj_std_h', { hit, all: rows.length }))}</p><div class="nsj-std">${stdHtml}</div></div>
    <div><p class="nsj-cap">${E(i18t('nsj_then_h'))}</p><p class="nsj-t is-quiet">${E(i18t(st.how === 'clause' ? 'nsj_then' : 'nsj_then_whole', { k: _nsShelf.kept() }))}</p></div></div>`;
}
/* WHAT EACH LINKED DOCUMENT GAVE (the server's count, d.notebook): a document Jambo drew nothing from is said, a cut one
   too, and one the reader may no longer see is counted — never a silent drop */
function nsnPanelHtml(st) {
  const nb = st.d && st.d.notebook; if (!nb || !(Array.isArray(nb.docs) && nb.docs.length) && !nb.unseen) return '';
  const E = nsEsc;
  const rows = (nb.docs || []).map(d => `<div class="nsj-sr"><i class="nss-kd is-nb"></i>${E(d.name)}<span class="nsj-sw${d.used ? ' is-ok' : ''}">${E(d.used ? i18tn('nsj_nb_used', d.used, { n: d.used }) : i18t('nsj_nb_none'))}${d.cut ? ' · ' + E(i18t('nsj_nb_cut')) : ''}</span></div>`).join('');
  return `<div><p class="nsj-cap">${E(i18t('nsn_head'))}</p><div class="nsj-std">${rows}${nb.unseen ? `<p class="nsj-t is-quiet">${E(i18tn('nsj_nb_unseen', nb.unseen, { n: nb.unseen }))}</p>` : ''}</div></div>`;
}
function nsShelfWire() {
  if (typeof document === 'undefined' || document._nsjWired) return;
  document._nsjWired = true;
  document.addEventListener('click', e => {
    if (!nsShelfUp()) return;
    const st = _nsShelf.st, t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('[data-nsj-all]')) { e.preventDefault(); st.sel = -1; st.repaint(); return; }
    const a = t.closest('[data-nsj-add]');
    if (a) { e.preventDefault();
      /* ADD IT: a standard not on the paper is ticked back if it was unticked, else added at the foot (and to the Builder) */
      const cat = a.getAttribute('data-nsj-add'), kind = typeof tbKindOf === 'function' ? tbKindOf(cat) : null;
      const same = x => String(x.heading).toLowerCase() === cat.toLowerCase() || (kind && typeof tbKindOf === 'function' && (tbKindOf(x.heading) || {}).category === kind.category);
      const was = st.list.find(same);
      if (was) was.on = true;
      else { const x = { heading: cat, intent: '', on: true, playbook: true, src: typeof tbSourceOf === 'function' ? tbSourceOf(cat) : 'std' }; st.list.push(x); st.extra.push(x); }
      st.repaint(); }
  });
}

/* ---------------- THE OTHER SIDE'S PAPER — the Legora way, simple ----------------
   One line says what it is for, then one drop area. Once read: Name, Whose paper, Stream, Blanks, Save their paper, and
   the opening of their paper on HaTi's one paper width. Saved, it is kept as THEIR paper (theirs, party) and Draft on
   it now opens New agreement on Their paper with it chosen. WHOSE PAPER is read off their own words where a company
   name is written there (never guessed), else typed. */
function nsTheirParty(text) {
  const me = String((typeof FIRST_PARTY === 'object' && FIRST_PARTY && FIRST_PARTY.name) || (typeof FIRST_PARTY === 'string' ? FIRST_PARTY : '')).toLowerCase();
  const re = /\b([A-Z][A-Za-z0-9&'.-]*(?:\s+[A-Z][A-Za-z0-9&'.-]*){0,4}\s+(?:Ltd|Limited|LLC|Inc|PLC|plc|AB|GmbH|S\.A\.|SA|LLP|Corp|Corporation|Company))\b\.?/g;
  const head = String(text || '').slice(0, 3000);
  let m; while ((m = re.exec(head))) { const n = m[1].trim(); if (!me || n.toLowerCase() !== me) return n; }
  return '';
}
function nsOpenTheirs() {
  nsStyle();
  const st = { m: 'drop', html: '', text: '', fileName: '', source: 'paste', name: '', party: '', folder: '', blanks: [], turn: true, saved: null, busy: false };
  let editor = null;
  const folders = (typeof visibleFolders === 'function' ? visibleFolders() : Object.values(typeof FOLDERS === 'object' ? FOLDERS : {})) || [];
  const purpose = `<p class="nso-purpose">${nsEsc(i18t('nsl_cp_purpose'))}</p>`;
  const head = nsLgHead(i18t('ns_cp_t'), '');
  const dropHtml = () => `<div class="nso-drop" data-nsl-drop><b>${nsEsc(i18t('nsl_cp_drop'))}</b>
    <span><label class="nsl-or">${nsEsc(i18t('nsl_choose_file'))}<input type="file" id="nso-file" accept=".docx,.pdf,.txt,.md" hidden></label> · <button type="button" class="nsl-or" data-nso-paste>${nsEsc(i18t('nsl_cp_paste'))}</button></span>
    <span class="nso-hint">${nsEsc(i18t('nsl_cp_kept'))}</span></div>`;
  const pasteHtml = () => `<div class="nsl-paste"><div id="nso-paste-box" class="ns-paste scroll-thin doc-surface" data-placeholder="${nsEsc(i18t('lb_open_in_word'))}"></div>
    <div class="nsl-paste-f"><button type="button" class="ui-btn ui-btn-sm" data-nso-paste-x>${nsEsc(i18t('act_cancel'))}</button><button type="button" class="ui-btn ui-btn-primary ui-btn-sm" data-nso-read>${nsEsc(i18t('nsl_cp_read_go'))}</button></div></div>`;
  const secsN = () => { try { return (nsCopy(st.html, null, '').blocks || []).filter(b => b.blockType === 'heading').length; } catch (_) { globalThis.hatiQuiet?.('views/newstandard:secsN', _); return 0; } };
  const opening = () => {
    if (typeof document === 'undefined') return '';
    const t = document.createElement('div'); t.innerHTML = typeof sanitizeRich === 'function' ? sanitizeRich(st.html) : st.html;
    const kids = [...t.children]; let n = 0; const out = [];
    for (const k of kids) { out.push(k.outerHTML); n += String(k.textContent || '').length; if (n > 1200 || out.length >= 8) break; }
    return out.join('');
  };
  const lineHtml = (k, label, inner, change) => `<div class="nso-line"><span class="nso-lab">${nsEsc(label)}</span><span class="nso-val">${inner}</span>${change ? `<button type="button" class="nsl-or" data-nso-change="${k}">${nsEsc(i18t('nsl_cp_change'))}</button>` : ''}</div>`;
  const readHtml = () => {
    const n = secsN(), b = st.blanks.length;
    const streamSel = `<select id="nso-stream" aria-label="${nsEsc(i18t('nsl_cp_stream'))}"><option value="">${nsEsc(i18t('nsl_stream_pick'))}</option>${folders.map(f => `<option value="${nsEsc(f.id)}"${f.id === st.folder ? ' selected' : ''}>${nsEsc(f.name)}</option>`).join('')}</select>`;
    return (st.saved ? `<div class="nso-ok"><span>${nsEsc(i18t('nsl_cp_saved', { name: st.saved.name }))}</span><span class="sp"></span><button type="button" class="ui-btn ui-btn-primary ui-btn-sm" data-nso-draft>${nsEsc(i18t('nsl_cp_draft'))}</button><button type="button" class="ui-btn ui-btn-sm" data-nsl-back>${nsEsc(i18t('nsl_cp_back'))}</button></div>` : '')
      + lineHtml('name', i18t('nsl_cp_name'), `<input id="nso-name" value="${nsEsc(st.name)}" ${st.saved ? 'disabled' : ''}>`, !st.saved)
      + lineHtml('party', i18t('nsl_cp_whose'), `<input id="nso-party" value="${nsEsc(st.party)}" placeholder="${nsEsc(i18t('nsl_cp_whose_ph'))}" ${st.saved ? 'disabled' : ''}>`, !st.saved)
      + lineHtml('stream', i18t('nsl_cp_stream'), st.saved ? nsEsc(nsLgStreamName(st.folder) || '') : streamSel, false)
      + `<div class="nso-line"><span class="nso-lab">${nsEsc(i18t('nsl_cp_blanks'))}</span><span class="nso-val">${b ? `<label class="nso-tick"><input type="checkbox" id="nso-turn"${st.turn ? ' checked' : ''}${st.saved ? ' disabled' : ''}> ${nsEsc(i18tn('nsl_cp_blanks_n', b, { n: b }))}</label>` : nsEsc(i18t('nsl_cp_blanks_none'))}</span></div>`
      + (st.saved ? '' : `<div class="nso-save"><button type="button" class="ui-btn ui-btn-primary" data-nso-save>${nsEsc(i18t('nsl_cp_save'))}</button></div>`)
      + `<div class="nso-sheet"><div class="nso-mini doc-surface">${opening()}<div class="nso-pgno">${nsEsc(i18tn('nsl_cp_first', n, { n }))}</div></div></div>`;
  };
  const paint = () => {
    nsMount(`<div class="nsl nso">${head}${purpose}<div class="nsl-say" data-nsl-say></div>${st.m === 'drop' ? dropHtml() : st.m === 'paste' ? pasteHtml() : readHtml()}</div>`);
    if (st.m === 'paste') { const box = document.getElementById('nso-paste-box'); if (box && typeof richEditor === 'function') { editor = richEditor(box, {}); setTimeout(() => editor.focus && editor.focus(), 30); } }
  };
  const took = (html, text, fileName, source) => {
    st.html = html; st.text = text || (typeof richToText === 'function' ? richToText(html) : String(html).replace(/<[^>]*>/g, ' '));
    st.fileName = fileName || ''; st.source = source;
    st.name = (typeof nsDocTitle === 'function' ? nsDocTitle(html, fileName) : '') || String(fileName || '').replace(/\.[a-z0-9]+$/i, '') || '';
    st.party = nsTheirParty(st.text);
    st.blanks = typeof detectBlanks === 'function' ? detectBlanks(st.text) : [];
    st.m = 'read'; paint();
  };
  const readFile = async file => {
    if (!file) return;
    nsLgSay(nsLgHost(), i18t('nsl_cp_reading'));
    try { const r = await nsReadFile(file, m => nsLgSay(nsLgHost(), m)); took(r.html, r.text, r.fileName, 'upload'); }
    catch (err) { nsLgSay(nsLgHost(), err.message || String(err), true); }
  };
  const save = () => {
    if (st.busy) return;
    const name = String((document.getElementById('nso-name') || {}).value || st.name).trim();
    st.party = String((document.getElementById('nso-party') || {}).value || '').trim();
    st.folder = String((document.getElementById('nso-stream') || {}).value || st.folder || '');
    st.turn = !!(document.getElementById('nso-turn') || {}).checked;
    if (!name) { nsLgSay(nsLgHost(), i18t('lb_give_template_name'), true); return; }
    if (String(st.text || '').trim().length < 40) { nsLgSay(nsLgHost(), i18t('lib_too_short'), true); return; }
    st.busy = true;
    let extra = { format: typeof RICH_FORMAT === 'string' ? RICH_FORMAT : 'rich', chars: st.text.length, theirs: true, party: st.party };
    if (st.turn && st.blanks.length && typeof convertDetectedBlanks === 'function') {
      const r = convertDetectedBlanks(st.html, st.blanks.filter(d => st.html.includes(d.raw)));
      extra = { ...extra, fields: r.fields, body: r.body };
    }
    const rec = typeof saveTemplateRecord === 'function' ? saveTemplateRecord(name, st.folder || 'corp', st.html, st.source, extra) : null;
    st.busy = false;
    if (!rec) return;
    st.name = name; st.saved = rec; paint();
    if (typeof updateSidebarCounts === 'function') try { updateSidebarCounts(); } catch (_) { globalThis.hatiQuiet?.('views/newstandard:save', _);}
  };
  const host = nsLgHost(); if (!host) return;
  nsLgWire(host, {
    click: (e, t) => {
      if (t.closest('[data-nso-paste]')) { st.m = 'paste'; paint(); return; }
      if (t.closest('[data-nso-paste-x]')) { st.m = 'drop'; paint(); return; }
      if (t.closest('[data-nso-read]')) { const html = editor ? editor.get() : ''; if (!String(html).replace(/<[^>]*>/g, '').trim()) { nsLgSay(nsLgHost(), i18t('lib_paste_first'), true); return; } took(html, '', '', 'paste'); return; }
      const ch = t.closest('[data-nso-change]'); if (ch) { const el = document.getElementById('nso-' + ch.getAttribute('data-nso-change')); if (el && typeof fieldFocus === 'function') fieldFocus(el); else if (el) el.focus(); return; }
      if (t.closest('[data-nso-save]')) { save(); return; }
      if (t.closest('[data-nso-draft]') && st.saved) { const id = st.saved.id, party = st.saved.party || ''; closeModal(); if (typeof openNewAgreement === 'function') openNewAgreement({ paper: 'kept', kept: id, prefill: party ? { counterparty: party } : null }); }
    },
    change: e => { if (e.target && e.target.id === 'nso-file') Promise.resolve(readFile(e.target.files && e.target.files[0])).catch(err => globalThis.hatiQuiet?.('views/newstandard:change (2)', err)); if (e.target && e.target.id === 'nso-stream') st.folder = e.target.value || ''; },
    input: e => { if (e.target && e.target.id === 'nso-name') st.name = e.target.value || ''; if (e.target && e.target.id === 'nso-party') st.party = e.target.value || ''; },
    drag: (ev, e) => { const z = e.target && e.target.closest && e.target.closest('[data-nsl-drop]'); if (!z) return; e.preventDefault();
      z.classList.toggle('is-over', ev === 'dragover'); if (ev === 'drop') Promise.resolve(readFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0])).catch(err => globalThis.hatiQuiet?.('views/newstandard:drag (2)', err)); },
  });
  paint();
}

Object.assign(window, { nsReqLineHtml, nsHowHtml, nsSayUp, nsnHtml, nsnBody, nsnFromSay, NSN_MAX, nsKeepTableHtml, nsMisfitRoles, NS_ROLES, NS_STARTS, NS_TABS, NS_SAY_MAX, NS_GATED, openNewStandard, nsGo, nsOpenScratch, nsOpenTemplate, nsOpenContract,
  nsMount, nsHostSet, nsHostBack, nsHostOn, nsTplMake, nsCtrMake,
  nsShelfPanelHtml, nsShelfUp,
  nsLgOn, nsLgInitials, nsLgRowHtml, nsLgFirstLine, nsLgMatches, nsLgTemplate, nsLgContract, nsLgScratch, nsOpenTheirs, nsTheirParty,
  nsReadFile, nsCopy, nsDocTitle, nsNameFromSentence, nsNameOk, nsBuiltinCategory, nsHasWording, nsCreate, nsFill });
