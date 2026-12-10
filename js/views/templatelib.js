// HaTi — Template Library (company standard templates).
//
// Distinct from the Templates page (js/views/library.js): that screen holds
// the built-in Kenyan papers and the older settings-blob custom templates.
// This library is the structured, versioned model from the Template Library
// brief — a template is the PARENT of contracts, made of blocks and typed
// fields, published immutably, and permissioned: Admin + Legal manage,
// everyone else sees published templates and creates contracts from them.
//
// Server is the source of truth (SQLite tables, /api/templates*). This view
// keeps no local copy beyond the render cache below, so the library reads the
// same for every member of the org.

/* IN THE READER'S LANGUAGE (the owner's list, 27 Sep 2026): per-key getters,
   read when shown (THE GETTER TRAP); the stored thing is the id, never the word. */
const TPLLIB_CATEGORIES = {
  get sales(){ return i18t('tl_cat_sales'); }, get procurement(){ return i18t('tl_cat_procurement'); },
  get employment(){ return i18t('tl_cat_employment'); }, get nda(){ return i18t('tl_cat_nda'); },
  get other(){ return i18t('tl_cat_misc'); },
};
/* ---- AND CATEGORIES ARE A LIST A COMPANY KEEPS, NOT FIVE WORDS IN THE CODE
   (Young ruled 17 Sep 2026) ---- The five above stay literals: they are the
   ones HaTi ships with and every workspace starts from them. What was missing
   is that there was NO WAY TO ADD A SIXTH, anywhere in the product — not a
   hidden door, not an admin screen; the feature had never been built, so a
   workspace whose paper is not sales, procurement, employment or an NDA filed
   everything under "Other".

   THE SHARED LIST IS `state.settings.templateCategories` and it rides
   `saveFilingSettings` beside the value streams, because they are one idea:
   how this company files its paper. Built-ins cannot be renamed or removed —
   they have no store to be renamed into, the same reason the built-in value
   streams cannot be, and a control wired to nothing is worse than no control. */
const tplCatSaved = () => {
  const s = (typeof state === 'object' && state && state.settings) || {};
  return Array.isArray(s.templateCategories) ? s.templateCategories : [];
};
/* THE ONE LIST every category reader asks: built-ins first, in their own
   order, then the company's own. `{id, name, custom}` so one shape answers the
   picker, the label and the settings panel. */
function templateCategories(){
  const out = Object.keys(TPLLIB_CATEGORIES).map(id => ({ id, name: TPLLIB_CATEGORIES[id], custom: false }));
  for (const c of tplCatSaved())
    if (c && c.id && !TPLLIB_CATEGORIES[c.id]) out.push({ id: c.id, name: c.name, custom: true });
  return out;
}
/* THE ONE PRESENTING READING. Every screen that printed
   `TPLLIB_CATEGORIES[t.category] || 'Other'` asks this instead, or a template
   filed under a category the company added would read as "Other" on the card
   and by its real name in the picker — two screens disagreeing about what the
   product says, twelve pixels apart. */
function tplCategoryName(id){
  const hit = templateCategories().find(c => c.id === id);
  return hit ? hit.name : (i18t('tl_other_category') || 'Other');
}
function tplCatSlug(name){
  const base = 'tc_' + String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
  let id = (base === 'tc_' ? 'tc_category' : base), n = 2;
  const taken = () => templateCategories().some(c => c.id === id);
  while (taken()) { id = base + '-' + n; n++; }
  return id;
}
/* THE ONE ACT "make a category" — both doors (the picker's sentinel and the
   settings panel) land here, so neither can add one the other cannot see. */
function addTemplateCategory(name){
  name = String(name || '').trim(); if (!name) return null;
  const existing = templateCategories().find(c => c.name.toLowerCase() === name.toLowerCase());
  if (existing) return existing;
  const row = { id: tplCatSlug(name), name };
  state.settings = state.settings || {};
  state.settings.templateCategories = tplCatSaved().concat([row]);
  if (typeof saveFilingSettings === 'function') saveFilingSettings();
  return { ...row, custom: true };
}
function renameTemplateCategory(id, name){
  name = String(name || '').trim(); if (!name) return false;
  const list = tplCatSaved(); const hit = list.find(c => c && c.id === id);
  if (!hit) return false;
  hit.name = name;
  state.settings.templateCategories = list.slice();
  if (typeof saveFilingSettings === 'function') saveFilingSettings();
  return true;
}
function removeTemplateCategory(id){
  const list = tplCatSaved();
  if (!list.some(c => c && c.id === id)) return false;
  state.settings.templateCategories = list.filter(c => !c || c.id !== id);
  if (typeof saveFilingSettings === 'function') saveFilingSettings();
  return true;
}
/* The picker's own door, the value stream select's twin — one sentinel, one
   binder, and the created category is SELECTED when the box comes back, so the
   reader ends up where they were going (question six). */
function bindCategorySelect(sel){
  /* `dataset` is asked for BEFORE it is written: a real <select> always has
     one, and anything that does not is not an element this can bind — the
     dialog must still open. Binding is the enhancement; drawing the dialog is
     the act. */
  if (!sel || !sel.dataset || sel.dataset.catBound) return; sel.dataset.catBound = '1';
  let last = sel.value;
  sel.addEventListener('change', async () => {
    if (sel.value !== '__new__') { last = sel.value; return; }
    const made = await promptNewName({ title: i18t('tl_new_category'), sub: i18t('tl_new_category_sub'),
      placeholder: i18t('tl_new_category_eg'), ok: i18t('tl_create_category'), make: addTemplateCategory });
    if (made) { sel.innerHTML = tplLibCategoryOptions(made.id); sel.value = made.id; last = made.id; }
    else sel.value = last;
  });
}
const TPLLIB_STATUS = {
  draft:     { label: 'Draft',     bg: 'var(--st-amber-bg)', fg: 'var(--st-amber-fg)', dot: '#c98a2b' },
  published: { get label(){ return i18t('tl_published'); }, bg: 'var(--st-green-bg)', fg: 'var(--st-green-fg)', dot: 'var(--st-green-dot)' },
  archived:  { get label(){ return i18t('tl_archived'); },  bg: 'var(--color-neutral-100)', fg: 'var(--color-neutral-600)', dot: 'var(--color-neutral-400)' },
};
const TPLLIB_ORIGIN = {
  upload: 'Converted from an uploaded document',
  saved_from_contract: 'Saved from a contract',
  built_in_hati: 'Built in HaTi',
};

// render cache — refreshed on every visit, never persisted
let _tplLib = { list: [], canManage: false, loaded: false };
const tplLibCanManage = () => _tplLib.canManage;
/* The list loads async. If the reader has already drilled into a detail or
   the builder by the time the fetch lands, painting the list over it would
   throw their work away — the token says "this response is stale, drop it". */
let _tplLibTok = 0;
const tplLibCancelPending = () => { _tplLibTok++; };

function tplLibStatusBadge(status) {
  const s = TPLLIB_STATUS[status] || TPLLIB_STATUS.draft;
  return `<span class="badge" style="background:${s.bg};color:${s.fg}"><span class="dot" style="background:${s.dot}"></span>${s.label}</span>`;
}

/* ---------- the Company standard templates section ----------
   The library has no page of its own any more: it renders INTO the existing
   Templates page, the one place people look for paper, next to the built-in
   HaTi templates and the older custom ones. The deep screens (detail,
   builder, upload review) still take over the content area and return to the
   Templates page when done. */
const tplLibPublished = () => (_tplLib.list || []).filter(t => t.status === 'published');
/* The stream options for a template form. visibleFolders is the ONE list every
   stream picker in this product reads — see STREAM ACCESS in CLAUDE.md — and it
   keeps a record's current stream on the list even when it is out of reach, so
   re-saving a template cannot silently re-file it. */
function tplStreamOpts(cur){
  const cu = String(cur == null ? '' : cur);
  const fs = (typeof visibleFolders === 'function') ? visibleFolders()
    : Object.values((typeof FOLDERS === 'object' && FOLDERS) || {});
  const ids = fs.map(f => f.id);
  if (cu && !ids.includes(cu) && typeof FOLDERS === 'object' && FOLDERS[cu]) fs.push(FOLDERS[cu]);
  /* THE SAME DOOR THE REST OF THE PRODUCT ALREADY HAS: folderOptionsHtml has
     carried this sentinel since the folders feature and bindFolderSelect knows
     what to do with it. This picker simply never offered it, which is why a
     reader filing a template could not see how a stream is made. Not a second
     implementation — the same three names. */
  return fs.map(f => `<option value="${esc(f.id)}"${f.id === cu ? ' selected' : ''}>${esc(f.name)}</option>`).join('')
    + `<option value="__new__">${esc(i18t('fo_create_new'))}</option>`;
}
const tplLibCount = () => (_tplLib.loaded ? tplLibPublished().length : 0);
/* Refresh the cache. THREE ANSWERS, and the third is what stops a loop:
     true  — the list changed, so a caller should re-render
     false — it is the same list, so nothing needs redrawing
     null  — THE FETCH FAILED and the cache is unchanged

   It used to answer `false` for both "no change" and "it failed", and the
   Templates page then re-rendered on `changed || !lib.loaded` — which is TRUE
   for ever on a failure, because a failed load never sets `loaded`. So one bad
   response put the page into a permanent render-and-refetch loop, hammering
   the server as fast as the round trip allowed, with nothing on screen saying
   anything was wrong. A caller must be able to tell a quiet success from a
   failure, or it cannot know when to stop. */
async function tplLibRefresh() {
  if (!API_MODE()) return false;
  try {
    const before = JSON.stringify((_tplLib.list || []).map(t => t.id + t.status + t.latestVersion));
    const d = await api('templates');
    _tplLib = { list: d.templates || [], canManage: !!d.canManage, loaded: true, failed: false };
    if (typeof updateSidebarCounts === 'function') updateSidebarCounts();
    return JSON.stringify(_tplLib.list.map(t => t.id + t.status + t.latestVersion)) !== before;
  } catch (e) {
    _tplLib = { ..._tplLib, failed: (e && e.message) || 'the template list could not be loaded' };
    return null;
  }
}

/* ---- THE STANDARDS HAVE TO BE ON THE PAGE BEFORE THEY CAN BE OFFERED
   (Young reported it 20 Sep 2026: *"when i try to draft an agreement by
   describing what i want, it still Pulls from hati templates and not Company
   Standard"*) ----
   `tplLibRefresh()` is fired when the "+ Draft new agreement" menu opens and
   is NOT awaited, and both doors under that menu read `tplLibPublished()`
   SYNCHRONOUSLY. A reader who pressed straight through therefore asked with
   an EMPTY company-standard shelf — the ranking working perfectly over a list
   the standards had never reached, and HaTi's own paper the only thing left
   to offer. A race with nobody else in it, and it favours whoever is slow.
   ONE FLIGHT, SHARED, so three doors asking at once cost one fetch.
   THE LATCH IS A BOOLEAN RAISED BEFORE THE PROMISE EXISTS — see A LATCH MAY
   NOT BE ITS OWN PROMISE — and it comes down on a failure, because a load
   that failed must be allowed to be asked again. */
let _tplLibWarming = false, _tplLibWarmDone = null;
function tplLibReady() {
  if (typeof API_MODE !== 'function' || !API_MODE()) return Promise.resolve(false);
  if (_tplLib.loaded) return Promise.resolve(true);
  if (_tplLibWarming) return _tplLibWarmDone;
  _tplLibWarming = true;
  _tplLibWarmDone = tplLibRefresh().catch((err) => { globalThis.hatiQuiet?.('views/templatelib:tplLibReady', err); return null; }).then(() => {
    _tplLibWarming = false;
    return !!_tplLib.loaded;
  });
  return _tplLibWarmDone;
}

async function renderCompanyTemplatesSection() {
  const host = document.getElementById('tpl-company-section');
  if (!host) return;
  if (!API_MODE()) { host.innerHTML = ''; return; }
  const tok = ++_tplLibTok;
  try {
    const d = await api('templates');
    _tplLib = { list: d.templates || [], canManage: !!d.canManage, loaded: true };
  } catch (e) {
    host.innerHTML = `<section style="background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius);padding:var(--s-4);font-size:var(--t-meta);color:var(--st-ruby-fg)">${i18t('tl_load_failed',{err:esc(e.message)})}</section>`;
    return;
  }
  if (typeof updateSidebarCounts === 'function') updateSidebarCounts();
  // stale response, or the reader has moved into a deeper screen meanwhile
  if (tok !== _tplLibTok || !document.getElementById('tpl-company-section')) return;
  host.innerHTML = tplCompanySectionHtml();
  host.querySelectorAll('[data-tpllib-open]').forEach(el =>
    el.addEventListener('click', () => openTemplateLibDetail(el.getAttribute('data-tpllib-open'))));
  host.querySelectorAll('[data-tpllib-use]').forEach(el =>
    el.addEventListener('click', e => { e.stopPropagation(); (window.tplDraftFrom || tplLibNewContract)(el.getAttribute('data-tpllib-use')); }));
  /* ONE DOOR (24 Sep 2026): this section has no host on any page today, and if
     one draws it again its two buttons are the one door's two starts — never
     the Copilot conversion and the blank-page dialog they used to open. */
  host.querySelector('#tpllib-new')?.addEventListener('click', () => openNewStandard());
  host.querySelector('#tpllib-upload')?.addEventListener('click', () => openNewStandard({ start: 'template', tab: 'upload' }));
}

function tplCompanySectionHtml() {
  const CARD = 'background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-sm);border-radius:var(--radius)';
  const canManage = tplLibCanManage();
  const list = _tplLib.list;
  const fmtDay = iso => iso ? new Date(iso).toLocaleDateString(langLocale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  /* Cards, in the same grid and the same shape as Counterparty Templates further down the
     page — one Templates page should not have two visual languages for the same
     idea. The card is a DIV, not a button: the row it replaces was a <button>
     with the "New contract" <button> nested inside it, which is invalid HTML,
     and browsers repair it by closing the outer button early. That ejected the
     New-contract pill and the chevron out of the row and dropped them below it,
     which is the broken layout this replaces. Opening is now a click on the
     card body, so the buttons inside it are ordinary siblings.

     One deliberate departure from Counterparty Templates: the stripe down the left edge
     shows STATUS rather than category. Counterparty Templates colours by folder because
     that is its only classification; here, draft-versus-published is the fact
     you scan for, and a draft that looks published is the mistake worth
     designing against. */
  const st = t => TPLLIB_STATUS[t.status] || TPLLIB_STATUS.draft;
  const cards = list.map(t => `
    <div class="lift" style="${CARD};border-left:4px solid ${st(t).dot};padding:18px;display:flex;flex-direction:column;gap:7px">
      <div data-tpllib-open="${t.id}" style="display:flex;align-items:center;gap:var(--s-2);cursor:pointer" title="${esc(i18t('tl_open_named',{name:t.name}))}">
        <span style="width:32px;height:32px;flex:none;display:grid;place-items:center;border-radius:var(--radius);background:var(--tile-steel-bg);color:var(--tile-steel-fg)">${icon('copy', 'w-3.5 h-3.5')}</span>
        <span style="min-width:0;flex:1">
          <span style="display:block;font-size:var(--t-body);font-weight:var(--w-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.name)}</span>
          <span style="display:block;font-size:var(--t-label);color:var(--color-neutral-600);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(tplCategoryName(t.category))} · ${esc(TPLLIB_ORIGIN[t.origin] || '')}</span>
        </span>
        <span style="flex:none">${tplLibStatusBadge(t.status)}</span>
      </div>
      <div data-tpllib-open="${t.id}" style="font-size:var(--t-label);color:var(--color-neutral-500);cursor:pointer">Last used ${fmtDay(t.lastUsedAt)}</div>
      <div data-tpllib-open="${t.id}" style="display:flex;align-items:center;gap:6px;font-size:var(--t-label);color:var(--color-neutral-600);cursor:pointer">
        <span style="font-family:var(--font-mono);font-weight:var(--w-strong);color:var(--accent-ink-700)" title="${i18t('tl_current_published')}">${t.publishedVersion ? 'v' + t.publishedVersion : (canManage ? 'v' + t.latestVersion + ' draft' : '—')}</span>
        <span>·</span><span title="${i18t('tl_contracts_created')}">${t.contractsCreated} contract${t.contractsCreated === 1 ? '' : 's'}</span>
      </div>
      <div style="display:flex;gap:6px;margin-top:2px;flex-wrap:wrap">
        ${t.status === 'published' && typeof canEdit === 'function' && canEdit()
          ? `<button data-tpllib-use="${t.id}" class="ui-btn ui-btn-sm ui-btn-primary" style="flex:1">${icon('plus', 'w-3 h-3')} ${i18t('tl_new_contract')}</button>` : ''}
        <button data-tpllib-open="${t.id}" class="ui-btn ui-btn-sm" style="${t.status === 'published' && typeof canEdit === 'function' && canEdit() ? '' : 'flex:1'}">${i18t('act_open')}</button>
      </div>
    </div>`).join('');
  /* The section itself now matches Counterparty Templates too: a padded card holding a
     heading row and a grid, rather than a bordered table whose rows ran the
     full width. Same auto-filling columns and same gap, so the two sections
     line up as one page instead of two designs stacked. */
  return `
    <section style="${CARD};padding:var(--s-4)">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:${list.length ? '12px' : '6px'}">
        <h4 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-card);margin:0">${i18t('tl_company_standards')}</h4>
        <span style="font-size:var(--t-label);color:var(--color-neutral-600)">${i18tn('tl_in_library',list.length,{n:list.length})}</span>
        <span style="flex:1"></span>
        ${canManage ? `<button id="tpllib-upload" class="ui-btn ui-btn-secondary">${icon('upload', 'w-3.5 h-3.5')} Convert a document</button>
        <button id="tpllib-new" class="ui-btn ui-btn-primary" ${
          newPaperBlocked()?` disabled title="${esc(newPaperBlockLine())}"`:''
        }>${icon('plus', 'w-3.5 h-3.5')} ${i18t('lib_new_template_plain')}</button>` : ''}
      </div>
      ${cards
        ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px">${cards}</div>`
        : `<p style="font-size:var(--t-meta);color:var(--color-neutral-600);margin:0;line-height:1.6">
        ${canManage
          ? 'No standard templates yet. Convert an uploaded Word document, save an existing contract as a template, or build one from scratch.'
          : 'No published company templates yet — a template manager (Admin or Legal) publishes them here.'}</p>`}
      ${canManage && cards ? `<p style="margin:var(--s-3) 0 0;font-size:var(--t-label);color:var(--color-neutral-500);line-height:1.5">
        Contracts created from a published version stay independent — publishing an edit makes a new version and never changes contracts already created.</p>` : ''}
    </section>`;
}

/* The confirmation step — required, minimal, and unskippable: no path from
   upload to published avoids this screen, and there is no auto-approve. The
   user checks the detected fields (low confidence first), fixes, adds or
   deletes, then continues into the builder. */
let _tplConfirm = null;
async function openTemplateConfirm(tid, vid) {
  tplLibCancelPending();
  let t, v;
  try { t = await api('templates/' + tid); v = await api(`templates/${tid}/versions/${vid}`); }
  catch (e) { toast(e.message, 'err'); return; }
  _tplConfirm = {
    tid, vid, name: t.template.name,
    /* Whether the source was a scan. Carried onto the confirmation screen so
       the banner and the number-field warning appear on the one screen where a
       human is actually looking at the detected fields. */
    scanned: !!t.template.scanned,
    blocks: v.blocks.map(b => ({ blockType: b.blockType, content: b.content })),
    fields: v.fields.map(f => ({
      fieldKey: f.field_key, label: f.label, section: f.section || '', fieldType: f.field_type,
      control: f.control, options: f.options || [], required: f.required,
      defaultValue: f.default_value || '', helpText: f.help_text || '',
      detectionConfidence: f.detection_confidence,
    })),
  };
  tplConfirmPaint();
}
function tplConfirmPaint() {
  const s = _tplConfirm;
  const CARD = 'background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-sm);border-radius:var(--radius)';
  const INP = 'border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);height:var(--field-h);padding:0 var(--field-pad-x);font:inherit;font-size:var(--field-size);outline:none';
  // low confidence first — those are the rows a human most needs to look at
  const rank = { low: 0, medium: 1, high: 2, manual: 3 };
  const order = s.fields.map((f, i) => i).sort((a, b) => (rank[s.fields[a].detectionConfidence] ?? 3) - (rank[s.fields[b].detectionConfidence] ?? 3));
  const types = Object.entries(window.FIELD_LIB || {});
  const rows = order.map(i => {
    const f = s.fields[i];
    const conf = f.detectionConfidence;
    const chip = conf === 'manual' ? '' : `<span class="badge" style="background:${conf === 'low' ? 'var(--st-ruby-bg)' : conf === 'medium' ? 'var(--st-amber-bg)' : 'var(--st-green-bg)'};color:${conf === 'low' ? 'var(--st-ruby-fg)' : conf === 'medium' ? 'var(--st-amber-fg)' : 'var(--st-green-fg)'}">${conf}</span>`;
    return `
    <div style="display:flex;align-items:center;gap:var(--s-2);padding:7px 14px;border-bottom:1px solid var(--color-divider)">
      <span style="flex:none;width:64px">${chip}</span>
      <input data-tc-label="${i}" value="${esc(f.label)}" style="${INP};flex:2;min-width:120px" maxlength="200">
      <select data-tc-type="${i}" style="${INP};flex:1;min-width:110px">${types.map(([k, tt]) => `<option value="${k}"${f.fieldType === k ? ' selected' : ''}>${tt.label}</option>`).join('')}</select>
      <label style="flex:none;display:flex;align-items:center;gap:var(--s-1);font-size:var(--t-label)"><input type="checkbox" data-tc-req="${i}" ${f.required ? 'checked' : ''}>required</label>
      <button data-tc-del="${i}" class="ui-btn ui-btn-sm ui-btn-icon ui-btn-danger" style="flex:none">${icon('x', 'w-3 h-3')}</button>
    </div>`;
  }).join('');
  const blockRows = s.blocks.map(b => `
    <div style="display:flex;gap:var(--s-2);padding:6px 14px;border-bottom:1px solid var(--color-divider);font-size:var(--t-meta)">
      <span class="badge" style="flex:none;background:var(--color-neutral-100);color:var(--color-neutral-600)">${((window.TB_BLOCK_META || {})[b.blockType] || { label: b.blockType }).label}</span>
      <span style="min-width:0;color:var(--color-neutral-700);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(b.content.slice(0, 160))}</span>
    </div>`).join('');
  document.getElementById('content').innerHTML = `
  <div class="view-enter" style="padding:var(--page-pad);display:flex;flex-direction:column;gap:14px;max-width:920px">
    <section style="${CARD};padding:var(--s-4) 18px">
      <h3 style="margin:0 0 var(--s-1);font-family:var(--font-heading);font-size:var(--t-section);font-weight:var(--w-title)">${i18t('tl_check_found')}</h3>
      <p style="margin:0;font-size:var(--t-meta);color:var(--color-neutral-600);line-height:1.55">
        “${esc(s.name)}” — ${s.fields.length} field${s.fields.length === 1 ? '' : 's'} and ${s.blocks.length} block${s.blocks.length === 1 ? '' : 's'} detected.
        Low-confidence fields are listed first: fix their labels and types, delete anything that is not
        really a blank, add anything missed. Nothing publishes until you have been through the builder.</p>
    </section>
    ${s.scanned ? `
    <section id="tc-scan-banner" style="${CARD};padding:var(--s-3) var(--s-4);border-color:var(--st-amber-line);background:var(--st-amber-bg)">
      <p style="margin:0;font-size:var(--t-meta);color:var(--st-amber-fg);line-height:1.55">
        <strong>${i18t('tl_was_scan')}</strong>
        Reading a photograph of paper involves more guesswork than reading a Word file, and digits are
        where mistakes hide — a 3 read as an 8 in an ID or KRA PIN looks perfectly normal on screen.
        Number fields from this document are never marked high confidence, however clear the scan looked.</p>
    </section>` : ''}
    <section style="${CARD}">
      <div style="display:flex;align-items:center;gap:10px;padding:11px 14px;border-bottom:1px solid var(--color-divider)">
        <h4 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-body);margin:0;flex:1">${i18t('tl_fields_found')}</h4>
        <button id="tc-add" class="ui-btn ui-btn-sm">${icon('plus', 'w-3 h-3')} ${i18t('tl_add_field')}</button>
      </div>
      ${rows || `<div style="padding:20px;text-align:center;color:var(--color-neutral-500);font-size:var(--t-meta)">${i18t('tl_no_fields')}</div>`}
    </section>
    <section style="${CARD}">
      <div style="padding:11px 14px;border-bottom:1px solid var(--color-divider)">
        <h4 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-body);margin:0">${i18t('tl_blocks_found')}</h4>
      </div>
      ${blockRows}
    </section>
    <div style="display:flex;justify-content:flex-end;gap:var(--s-2)">
      <button id="tc-continue" class="ui-btn ui-btn-primary">${i18t('tl_looks_right')}</button>
    </div>
  </div>`;
  const upd = (i, k, v2) => { s.fields[i][k] = v2; };
  document.querySelectorAll('[data-tc-label]').forEach(el => el.addEventListener('input', () => upd(Number(el.getAttribute('data-tc-label')), 'label', el.value)));
  document.querySelectorAll('[data-tc-type]').forEach(el => el.addEventListener('change', () => upd(Number(el.getAttribute('data-tc-type')), 'fieldType', el.value)));
  document.querySelectorAll('[data-tc-req]').forEach(el => el.addEventListener('change', () => upd(Number(el.getAttribute('data-tc-req')), 'required', el.checked)));
  document.querySelectorAll('[data-tc-del]').forEach(el => el.addEventListener('click', () => {
    const i = Number(el.getAttribute('data-tc-del'));
    /* Deleting the field also deletes its {{marker}} from the wording — a
       marker with no field would otherwise reach contracts as literal code. */
    const key = s.fields[i] && s.fields[i].fieldKey;
    if (key && window.templateFormStripMarker)
      s.blocks = s.blocks.map(b => ({ ...b, content: templateFormStripMarker(b.content, key) }));
    s.fields.splice(i, 1);
    tplConfirmPaint();
  }));
  document.getElementById('tc-add')?.addEventListener('click', () => {
    s.fields.push({ fieldKey: 'field_' + (s.fields.length + 1), label: '', section: '', fieldType: 'short_text',
      control: 'free', options: [], required: false, defaultValue: '', helpText: '', detectionConfidence: 'manual' });
    tplConfirmPaint();
  });
  document.getElementById('tc-continue')?.addEventListener('click', async () => {
    if (s.fields.some(f => !String(f.label).trim())) { toast(i18t('tl_every_field_label'), 'err'); return; }
    try {
      // a human has now looked at the list — that is what this screen is for
      await api(`templates/${s.tid}/versions/${s.vid}`, 'PUT', {
        blocks: s.blocks.map((b, i) => ({ orderIndex: i, blockType: b.blockType, content: b.content })),
        fields: s.fields.map((f, i) => ({ ...f, orderIndex: i, humanReviewed: true })),
      });
      if(newPaperBlock()) return;
      Promise.resolve(openTemplateBuilder(s.tid, s.vid)).catch(err => globalThis.hatiQuiet?.('views/templatelib:tplConfirmPaint', err));
    } catch (e) { toast(e.message, 'err'); }
  });
}

/* ---------- new contract from a published template ---------- */
/* ASKED HERE TOO, AND NOT ONLY BY THE OTHER TEMPLATES.
   This path used to create the contract the moment you pressed Use and drop
   you straight into the workspace — no counterparty, no value, no dates, no
   email. The template's OWN form is still filled on the contract page, where
   it belongs; what was missing is the contract record underneath it, which is
   what the register filters on and the calendar runs off. Same form as every
   other creation path (openContractEssentials), and Skip creates exactly what
   pressing Use created before. */
/* `prefill` is an optional {key: value} map — see openWizard. A company
   standard is filled server-side, so what a sentence can answer here is the
   contract's own essentials; they arrive in the same boxes, still editable. */
function tplLibNewContract(id, prefill, ho) {
  /* `ho` — a host (the New agreement pop-up, 21 Sep 2026): the essentials
     are mounted into its card and the acts handed back, never a dialog of
     their own. A host on a stage with no essentials form creates nothing. */
  if (typeof openContractEssentials !== 'function') return (ho && ho.host) ? null : tplLibCreate(id, null);
  const t = (_tplLib.list || []).find(x => x.id === id) || null;
  return openContractEssentials({ ...(ho || {}),
    title: (t && t.name) || 'New contract',
    blurb: (t && t.description) ? String(t.description) : 'From your company standard template.',
    values: prefill,
    /* The template's own stream is the answer already in the box (18 Sep 2026).
       The ROUTE keeps the last word: it scope-checks whatever arrives and falls
       back to the category's own folder when nothing does. */
    folder: (t && t.folder) || '',
    /* THE PAPER FOR THE PANE (Young ruled 18 Sep 2026). This template's wording
       lives on the server — the list view carries blocks for nothing — so the
       pane reads the published version and renders it through
       templateFormDocHtml, which is the SAME function POST /contracts calls,
       shared out of js/templateform.js. The route hands back `values` resolved
       by the server's own tplOrgValues, so a {{org.…}} default reads here
       exactly as it will read on the contract. Null where the template has no
       published version: the pane then says the wording could not be read
       rather than drawing an empty sheet. */
    format: 'rich',
    paper: async () => {
      const vid = t && t.publishedVersionId;
      if (!vid || typeof templateFormDocHtml !== 'function') return '';
      const v = await api(`templates/${id}/versions/${vid}`, 'GET', null, { quiet: true });
      return templateFormDocHtml({ blocks: v.blocks || [], fields: (v.fields || []).map(f => ({
        fieldKey: f.field_key, label: f.label, fieldType: f.field_type,
        control: f.control, options: f.options, required: f.required,
      })), values: v.values || {} });
    },
    /* what the words said that the essentials do not ask (the term, payment and notice days, the delivery term) rides
       along, for the template's own fields that state them (tplFormFromRecord on the server) */
    onCreate: values => tplLibCreate(id, Object.assign({}, values, tplLibExtrasOf(prefill))),
    onSkip: () => tplLibCreate(id, null),
  });
}
function tplLibExtrasOf(prefill) {
  const p = prefill || {}, out = {};
  ['termYears', 'payDays', 'noticeDays', 'deliveryTerm'].forEach(k => { if (String(p[k] || '').trim()) out[k] = String(p[k]).trim(); });
  return out;
}
async function tplLibCreate(id, essentials) {
  try {
    const r = await api(`templates/${id}/contracts`, 'POST', essentials ? {
      /* WHO WE ARE AND WHICH SIDE OF THE MONEY (the owner's list, 27 Sep
         2026): both are asked on this form and neither was sent, so the
         contract fell back to the workspace's own name. */
      party: essentials.party || '',
      side: essentials.side || '',
      counterparty: essentials.counterparty || '',
      counterpartyEmail: essentials.cpemail || '',
      value: essentials.value || '',
      effDate: essentials.effDate || '',
      expiry: essentials.expiry || '',
      /* WHERE IT IS FILED. The route has always taken b.folder and checked it
         against the reader's own streams; nothing was sending it. */
      folder: essentials.folder || '',
      termYears: essentials.termYears || '', payDays: essentials.payDays || '', noticeDays: essentials.noticeDays || '', deliveryTerm: essentials.deliveryTerm || '',
      fromRequestBy: (typeof window.intakeHeldBy === 'function' && window.intakeHeldBy()) || '',
      /* born in the currency the sentence said (contractCurrencyTake, js/wizard.js) */
      currency: (typeof window.contractCurrencyTake === 'function' && window.contractCurrencyTake(essentials.value)) || '',
      /* a one-off from paper not yet published (Process B): the server checks the right to write new paper */
      ...(essentials.oneOff ? { oneOff: true } : {}),
    } : {});
    if (r.uid) window.uid = r.uid; // keep the client's MK-counter in step with the server's
    const c = typeof migrateContract === 'function' ? migrateContract(r.contract) : r.contract;
    c._loaded = true;
    if(window.contractOwnerStamp) contractOwnerStamp(c);
    state.contracts.unshift(c);
  /* A NEW DRAFT OPENS ON KEY TERMS, not on its document — see
     wsTabDefaults. Registered at every creation site because there is no
     single funnel for creating a contract. */
  if(window.roomOpenOnTerms) roomOpenOnTerms(c.id);
  /* AND COPILOT READS IT (Young ruled 17 Sep 2026) — registered at every
     creation site beside roomOpenOnTerms, because there is no single funnel
     for creating a contract. See contractArrived. */
  if(window.contractArrived) contractArrived(c);
    toast(`${(window.contractRef ? contractRef(c) : c.id)} created from “${c.templateForm ? c.templateForm.templateName : 'template'}” — company details arrived pre-filled`);
    openWorkspace(c.id);
  } catch (e) { toast(e.message, 'err'); }
}

/* ════ ONE PRESS FROM THE LIST INTO THE WORDING (Young ruled 18 Sep 2026) ═══
   MEASURED on the running product before this existed: changing a clause in a
   published standard took THREE presses across THREE screens — Open, then a
   detail page whose six buttons never say "edit", then "New draft version",
   then a re-drawn page whose only door into the actual work was the smallest
   button on it, sitting inside a version-history row. Copilot was never
   mentioned once on the way, and the word that WAS on the route — "new draft
   version" — describes version control rather than the reader's job. Nobody
   thinks "I need a new draft version"; they think "I want to change the
   payment terms".

   SO THE DRAFT IS MINTED IN THE SAME BREATH AS THE PRESS. This is the
   amendment funnel's own pattern (see AN AMENDMENT IS WRITTEN HERE in
   CLAUDE.md: "Create MINTS A DRAFT AND FILES IT IN THE SAME BREATH"), applied
   to a template: the reader presses Edit, and the machinery that has to happen
   first happens without being asked about. What they are NOT allowed to lose
   is the fact that the live version is untouched, so the builder says which
   version is still live in one line.

   IT IS NOT A SECOND DOOR ONTO A NEW ACT. Everything here already existed and
   was reachable, three screens down; this is one function that walks the same
   three steps in one press. The server is unchanged and so are its guards:
   POST /api/templates/:id/versions carries `paperMaker` exactly as it did.

   THE 409 IS AN ANSWER, NOT A FAILURE. That route refuses a second open draft
   and hands back the one that exists — which is precisely what this wants, so
   a refusal is read rather than toasted. That is why the draft is looked for
   in the detail first AND the refusal is honoured: two readers can press Edit
   in the same second and both land in the same draft. */
/* ════ A TEMPLATE'S WORDING IS A CONTRACT, SO IT SITS ON PAPER ═════════
   (Young ruled it 19 Sep 2026.) *"The page needs to look like it is on a paper
   contract not just across the screen."*

   MEASURED on this very block before it moved: `background: transparent`,
   `box-shadow: none`, **1194px wide** — the whole page, edge to edge — inside
   a box clipped to 420px with a scrollbar. Every other screen in HaTi that
   shows an agreement gives it a sheet; this one gave it nothing, so it read as
   interface rather than as paper.

   NOTHING NEW IS INVENTED HERE. This is the Document tab's own sheet, value
   for value (`--color-doc-warm` ground, `--color-doc-warm-line` edge,
   `--shadow-paper`, `--doc-sheet-max` wide, centred, square-cornered because
   THE CONTRACT STAYS SQUARE), wrapped round the design step's own
   `<article class="doc-surface"><div class="hati-doc">` pairing.

   THAT PAIRING IS THE WHOLE REASON THE FACE ARRIVES. The five design rules in
   index.html read `[data-doc-body]` as an ANCESTOR and name
   `:is(.doc-surface,.rl-paper)` — not `.hati-doc` — so a bare `.hati-doc`
   under the hook gets the sheet and not the typeface. The other answer was to
   widen those 34 selectors (the 11 Sep precedent for `.rl-paper`); this one is
   narrower and already proven on the design step's preview, and because the
   two classes sit on DIFFERENT elements neither can win a size-and-leading tie
   against the other on source order.

   THE DESIGN IS THE WORKSPACE'S, NOT A CONTRACT'S. `resolveDocBranding(null)`
   answers with the org default — which is exactly what a contract drafted from
   this template will wear, so the preview shows the face the paper will really
   print in. Read through `window` in a try, because branding.js is not on
   every stage this page renders in.

   NO CLIP. The 420px box was what made a contract read as a widget; the sheet
   is as long as the wording and the page scrolls, as a page does.

   AND IT COSTS THE WORDING 35 PIXELS, WHICH REFUSAL 3 REFUSES. Measured from
   the top of the window to the first line of the agreement, on the same
   template, before and after: **300 → 335**. That is the sheet's own 34px top
   padding, and it is what MAKES it a sheet — a page of paper whose first line
   sits against the edge is not paper. The owner asked for this screen by name
   (*"the page needs to look like it is on a paper contract"*), so the refusal
   is spent on their ruling rather than argued, and the number is recorded here
   so the next person deciding whether to spend more of it knows what has
   already gone. It is NOT paid for out of the grey around the sheet: that grey
   is the page ground, not spare chrome. */
function tplLibSheetHtml(wording) {
  let b = null;
  try { b = window.resolveDocBranding ? resolveDocBranding(null) : null; } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplLibSheetHtml (1)', _); b = null; }
  const paperAttr = (() => { try { return window.docDesignPaperAttr ? docDesignPaperAttr(b) : ''; } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplLibSheetHtml (2)', _); return ''; } })();
  const paperStyle = (() => { try { return window.docDesignPaperStyle ? docDesignPaperStyle(b) : ''; } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplLibSheetHtml (3)', _); return ''; } })();
  return `<div class="blueprint"${paperAttr} style="background:var(--color-surface);border-color:transparent;box-shadow:var(--shadow-paper);padding:34px var(--s-10) 44px;max-width:var(--doc-sheet-max,860px);margin:0 auto;border-radius:0;${paperStyle}">
    <article class="doc-surface" style="background:transparent"><div class="hati-doc">${wording}</div></article>
  </div>`;
}

/* ---- ONE WRITER FOR RESTORE, TWO DOORS ONTO IT (19 Sep 2026) ----
   The detail page has always had a Restore button; the refusal above now has
   one too, and both press this. `after` is what the caller wants to happen
   once the record has moved — the detail page repaints itself, the refusal
   goes on into the builder — so the ACT is shared and only the landing
   differs. Returns whether it worked, so a caller never walks on into a door
   the server refused. */
async function tplLibRestore(t, after) {
  try {
    await api('templates/' + t.id, 'PATCH', { status: 'restore' });
    /* THE LIST EVERY PICKER READS FOLLOWS THE ACT (26 Sep 2026, the overnight
       clean-up): the template cache is fetched once and the New agreement
       screen reads it as it stands, so an act that moves a template's standing
       refreshes it — or a restored standard stays off the shelf until the
       Templates page is next opened. */
    await tplLibRefresh();
    toast(i18t('tl_restored', { name: t.name }), 'ok');
    if (typeof after === 'function') await after();
    return true;
  } catch (e) { toast((e && e.message) || i18t('tl_restore_failed'), 'err'); return false; }
}

/* The archived refusal itself. Drawn rather than toasted, because it asks a
   question and a toast cannot be answered. */
function tplLibArchivedAsk(t) {
  const esc2 = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  openModal(`<div style="padding:var(--s-4)">
    <h3 style="margin:0 0 var(--s-2);font-family:var(--font-heading);font-size:var(--t-card);font-weight:var(--w-strong)">${esc2(i18t('tl_arch_title', { name: t.name }))}</h3>
    <p style="margin:0 0 var(--s-4);font-size:var(--t-meta);color:var(--color-neutral-700);line-height:1.6">${i18t('tl_arch_says')}</p>
    <div style="display:flex;gap:var(--s-2);flex-wrap:wrap;justify-content:flex-end">
      <button id="tl-arch-no" class="ui-btn">${i18t('tl_arch_leave')}</button>
      <button id="tl-arch-only" class="ui-btn">${i18t('tl_arch_restore')}</button>
      <button id="tl-arch-go" class="ui-btn ui-btn-primary">${i18t('tl_arch_restore_edit')}</button>
    </div>
  </div>`, { maxWidth: DLG_W.m });
  document.getElementById('tl-arch-no')?.addEventListener('click', closeModal);
  document.getElementById('tl-arch-only')?.addEventListener('click', async () => {
    closeModal();
    await tplLibRestore(t, () => { if (typeof renderTemplatesPage === 'function') renderTemplatesPage(); });
  });
  document.getElementById('tl-arch-go')?.addEventListener('click', async () => {
    closeModal();
    /* The record has to have moved before Edit is pressed again, or the wall
       above refuses it a second time — so the re-press is the `after`. */
    await tplLibRestore(t, () => tplLibEdit(t.id));
  });
}

async function tplLibEdit(id) {
  if (newPaperBlock()) return;
  let d;
  try { d = await api('templates/' + id); }
  catch (e) { toast(e.message, 'err'); return; }
  const t = d.template, versions = d.versions || [];
  if (!d.canManage) { toast(i18t('tl_admin_legal_only'), 'err'); return; }
  /* ════ A REFUSAL CARRIES ITS WAY FORWARD (Young ruled it 19 Sep 2026) ═════
     *"I do not understand what the pop up error means."* The message was
     `tl_edit_archived`: *"This template is on the shelf. Restore it before
     changing the wording."* Three faults, and the third is the one that
     matters. **"On the shelf" is OUR word** — nothing on that screen says
     shelf, the product's own word is Archived, and the row the reader pressed
     says neither. It **never named the template**, and Edit can be pressed on
     any of forty. And it **told the reader to press Restore without giving
     them one**: there is no Restore button on that screen, so the sentence was
     an instruction to go and look for a door — breaking this codebase's own
     standing rule that a refusal's way forward sits on the same screen as the
     refusal.

     NO DATE IS PRINTED, because `templates` carries no `archived_at` column.
     Reading `updated_at` and calling it the archive date would be a guess in a
     fact's clothes, and would read as a lie the first time somebody renames an
     archived template. **An absence is stated, never guessed** — so the
     dialog names the template and says what archiving means instead.

     TWO ACTS, BECAUSE THEY ARE TWO DIFFERENT INTENTIONS. "Restore and edit"
     is what somebody pressing Edit meant; "Just restore it" is for somebody
     who wanted the template usable again and nothing more. Both go through
     `tplLibRestore`, the ONE writer, so a second door cannot drift from the
     first. `tl_edit_archived` is STALE ON THE FACE and stays inert in both
     books. */
  if (t.status === 'archived') { tplLibArchivedAsk(t); return; }
  let draft = versions.find(v => v.status === 'draft');
  const live = versions.find(v => v.status === 'published');
  if (!draft) {
    try {
      const r = await api('templates/' + id + '/versions', 'POST');
      draft = { id: r.versionId, versionNumber: r.versionNumber };
    } catch (e) {
      /* Somebody else opened a draft between the read above and this write.
         The route refuses the second one and names the existing draft in its
         body — but api() forwards only a fixed allow-list of error fields and
         `versionId` is not on it, so reading e.versionId here would be a guard
         that is ALWAYS FALSE and would look perfectly correct in the source.
         So the refusal is treated as what it actually means — "there is one
         already" — and we go and read it rather than widening a shared
         function for one caller. */
      try {
        const again = await api('templates/' + id);
        draft = (again.versions || []).find(v => v.status === 'draft');
      } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplLibEdit (1)', _); draft = null; }
      if (!draft) { toast((e && e.message) || i18t('tl_edit_failed'), 'err'); return; }
    }
  }
  /* THE READER IS TOLD WHAT THEY ARE IN, ONCE. A draft that arrived silently
     is a draft somebody publishes by accident believing it was already live. */
  if (live && typeof toast === 'function')
    toast(i18t('tl_editing_draft', { n: draft.versionNumber || (live.versionNumber + 1), live: live.versionNumber }), 'ok');
  Promise.resolve(openTemplateBuilder(id, draft.id)).catch(err => globalThis.hatiQuiet?.('views/templatelib:tplLibEdit (2)', err));
}

/* ---------- create shell ---------- */
/* ---- ONE LIST OF CATEGORIES FOR BOTH DIALOGS, AND "OTHER" APPEARS ONCE ----
   Owner-reported 13 Sep 2026: "other is in the dropdown twice." The create
   dialog prepended its own translated "Other" over a list that already ended
   in one — and in Swedish the two read differently ("Övrigt", then "Other").
   Built here once for the create dialog and the details dialog: Other leads
   (it is the default), is translated, and is drawn exactly once. */
function tplLibCategoryOptions(selected) {
  const sel = selected || 'other';
  const all = templateCategories();
  /* Other leads (it is the default) and is translated; the rest keep their own
     order — the built-ins as HaTi ships them, then the company's own. */
  const rows = all.filter(c => c.id === 'other').concat(all.filter(c => c.id !== 'other'));
  /* The category a template is ALREADY filed under stays on the list even if
     somebody has since removed it, or opening that template would silently
     re-file it under whatever happened to be first — the value stream picker's
     own rule, and the same fault it was written for. */
  if (sel && !rows.some(c => c.id === sel)) rows.push({ id: sel, name: sel });
  return rows.map(c => `<option value="${esc(c.id)}"${sel === c.id ? ' selected' : ''}>${c.id === 'other' ? esc(i18t('tl_other_category')) : esc(c.name)}</option>`).join('')
    + `<option value="__new__">${esc(i18t('tl_create_new_category'))}</option>`;
}
/* ---- CATEGORY AND VALUE STREAM SHARE ONE ROW (13 Sep 2026) ----
   Two short answers side by side use the dialog's width and take a row off its
   height; under about 400px of box they stack. One builder for both dialogs so
   the create screen and the details screen cannot drift apart.
   WHICH STREAM IT IS FILED UNDER (15 Aug 2026, OI-11): the draft-from-template
   picker opens on the value streams, so a template needs one or it lands in
   "Other". Optional on purpose: an unfiled template is an honest state, and
   "Other" is where it goes rather than into a stream somebody guessed for it.
   Built from visibleFolders, the one list every other stream picker reads. */
/* ---- ONE WIRING FOR BOTH DIALOGS ----
   The create screen and the details screen draw the same row from one builder,
   so they bind it from one function too — otherwise "+ New…" works on one and
   is a dead option on the other, which is the drift `tplLibCatStreamRowHtml`
   was written to prevent in the first place. */
function tplLibWireCatStream(idCat, idStream){
  const cat = document.getElementById(idCat);
  const stream = document.getElementById(idStream);
  if (cat && cat.dataset && typeof bindCategorySelect === 'function') bindCategorySelect(cat);
  /* The value stream select is wired by the product's OWN binder, the one the
     wizard and the essentials form have always used. */
  if (stream && stream.dataset && typeof bindFolderSelect === 'function') bindFolderSelect(stream);
}
/* A SENTINEL IS NOT AN ANSWER. Both binders put the box back when the reader
   cancels, so this cannot normally fire — it is the net for a stage where a
   binder never ran (a harness, a module that failed to load), where sending
   "__new__" to the route would file a template under a category that does not
   exist. */
function tplLibPick(id, fallback){
  const el = document.getElementById(id);
  const v = el ? String(el.value || '') : '';
  return (!v || v === '__new__') ? fallback : v;
}
/* A STREAM MAY BE EMPTIED. The same reading as tplLibPick, except that an empty
   choice is the answer "none yet" (null) rather than "keep what it had"; only
   the sentinel, and a box that is not on the page, keep the fallback. */
function tplLibStreamPick(id, fallback){
  const el = document.getElementById(id);
  if (!el) return fallback == null ? null : fallback;
  const v = String(el.value || '');
  if (v === '__new__') return fallback == null ? null : fallback;
  return v || null;
}
function tplLibCatStreamRowHtml(idCat, idStream, category, folder) {
  const FLD = 'width:100%;height:var(--field-h);border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);padding:0 var(--field-pad-x);font:inherit;font-size:var(--field-size);outline:none';
  const LBL = 'display:block;font-size:var(--t-label);font-weight:var(--w-strong);margin-bottom:var(--s-1)';
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-bottom:10px">
        <label style="display:block"><span style="${LBL}">${i18t('tl_category')}</span>
          <select id="${idCat}" style="${FLD}">${tplLibCategoryOptions(category)}</select></label>
        <label style="display:block"><span style="${LBL}">${i18t('tl_stream')}</span>
          <select id="${idStream}" style="${FLD}"><option value="">${i18t('tl_stream_none')}</option>${tplStreamOpts(folder || '')}</select></label>
      </div>`;
}

/* ---- WHO MAY MAKE NEW PAPER — THE REFUSAL (Young ruled 18 Sep 2026) ----
   ONE SENTENCE AND ONE WAY FORWARD, asked by every door that leads to the
   company-standard builder. The pattern is negoMayStart's: the drawn doors go
   `disabled` with the reason on the hover (HaTi knows before the press), and
   the funnel refuses in a 'warn' toast for the doors it cannot dress — a
   'warn' is the kind that carries an ACTION, which is what makes this a
   refusal with a door rather than a dead end. The door is the one that already
   exists: Requests takes the ask as its own record, grants nothing, and has a
   promised date and a tracker. A second door onto asking would drift. */
function newPaperBlocked(){ return !(typeof mayMakeNewPaper!=='function' || mayMakeNewPaper()); }
function newPaperBlockLine(){ return i18t('np_refused')+' '+i18t('np_refused_ask'); }
function newPaperBlock(){
  if(!newPaperBlocked()) return false;
  toast(newPaperBlockLine(),'warn',{ action:{ label:i18t('np_ask_team'),
    onClick(){ if(typeof setView==='function') setView('intake'); } } });
  return true;
}

/* saveContractToLibrary — the "Save as template" dialog that asked a name and
   copied a contract's wording as plain text — is GONE (24 Sep 2026). Its one
   act is the one door's third start, "From one of our contracts"
   (js/views/newstandard.js), which asks nothing and keeps the tables. */

/* ---------- template detail: versions, meta, lifecycle ---------- */
async function openTemplateLibDetail(id) {
  tplLibCancelPending();
  let d;
  try { d = await api('templates/' + id); }
  catch (e) { toast(e.message, 'err'); return; }
  const t = d.template, versions = d.versions || [], canManage = !!d.canManage;
  /* ════ THE PAGE LEADS WITH THE DOCUMENT (Young confirmed 18 Sep 2026) ══════
     MEASURED on the running product: this screen offered SIX buttons and the
     wording of the agreement was on none of them. "Open" opened a filing card
     — a name, a description and a list of versions — which is why nobody could
     find their way to the words. The object page stays (a template does need a
     home for versions, usage and permissions) but the thing it is about now
     leads it.

     The version shown is the one that MATTERS: what the team is drafting from
     today, and only a draft when nothing is live yet. Rendered through
     templateFormDocHtml, the SAME function POST /contracts calls, so this
     preview and the contract cannot disagree about what the template says.
     A failure here is a missing preview, never a missing page. */
  const showVer = versions.find(v => v.status === 'published') || versions.find(v => v.status === 'draft') || null;
  let wording = null, verRead = null;
  if (showVer && typeof templateFormDocHtml === 'function') {
    try {
      const v = await api(`templates/${t.id}/versions/${showVer.id}`, 'GET', null, { quiet: true });
      verRead = v;
      wording = templateFormDocHtml({ blocks: v.blocks || [], fields: (v.fields || []).map(f => ({
        fieldKey: f.field_key, label: f.label, fieldType: f.field_type,
        control: f.control, options: f.options, required: f.required,
      })), values: v.values || {} });
    } catch (_) { globalThis.hatiQuiet?.('views/templatelib:openTemplateLibDetail (1)', _); wording = null; }
  }
  const fmtAt = iso => iso ? fmtDT(iso) : '—';
  const srcC = t.sourceContractId ? (state.contracts || []).find(x => x.id === t.sourceContractId) : null;
  const openDraft = versions.find(v => v.status === 'draft');

  const vRows = versions.slice().reverse().map(v => `
    <div style="display:flex;align-items:flex-start;gap:10px;padding:14px 16px;border-bottom:1px solid var(--color-divider)">
      <span style="flex:none;font-family:var(--font-mono);font-size:var(--t-meta);font-weight:var(--w-strong);color:var(--st-steel-fg);border:1px solid var(--st-steel-line);background:var(--st-steel-bg);border-radius:var(--radius);padding:1px 7px;margin-top:1px">v${v.versionNumber}</span>
      <span style="min-width:0;flex:1">
        <span style="display:block;font-size:var(--t-meta)">${v.status === 'published' ? `Published ${fmtAt(v.publishedAt)}${v.publishedBy ? ' by ' + esc(v.publishedBy) : ''}` : v.status === 'superseded' ? `Superseded — was published ${fmtAt(v.publishedAt)}` : 'Draft in progress'}</span>
        ${v.changeNote ? `<span style="display:block;font-size:var(--t-label);color:var(--color-neutral-600);margin-top:2px">“${esc(v.changeNote)}”</span>` : ''}
        ${v.errorNote ? `<span style="display:block;font-size:var(--t-label);color:var(--st-ruby-fg);margin-top:2px">${esc(v.errorNote)}</span>` : ''}
      </span>
      ${canManage && v.status === 'draft' ? `<button data-tpllib-build="${v.id}" class="ui-btn ui-btn-sm ui-btn-primary" style="flex:none">${icon('pencil', 'w-3 h-3')} Open builder</button>` : ''}
      ${v.status === 'published' ? `<span class="badge" style="background:var(--st-green-bg);color:var(--st-green-fg);flex:none"><span class="dot" style="background:var(--st-green-dot)"></span>${i18t('tl_live')}</span>` : ''}
    </div>`).join('');

  /* ════ ONE THIN LINE, AND JAMBO BESIDE THE PAPER (owner, 25 Oct 2026: "always
     give more room to the paper. Optimize the top bar as space is wasted") ════
     The Library row, the tall card (name, description, facts, five buttons) and
     the second head over the wording ("The wording · Showing v1 · Edit") are ONE
     LINE: ‹ Library · the name · ● Published v1 · the facts, then Edit, ⋯ and
     + New contract. Rename, Archive or Restore, Delete and New draft version are
     in the ⋯; the description is in Jambo's panel, under his greeting, with the
     template's facts and next steps (owner: "this page does not need an
     overview page"). Measured at 1440: the first line of wording 422px → 236px. */
  const st = TPLLIB_STATUS[t.status] || TPLLIB_STATUS.draft;
  const facts = `${esc(tplCategoryName(t.category))} · ${esc(TPLLIB_ORIGIN[t.origin] || '')}${t.sourceContractId ? ` (${esc(window.contractRef && srcC ? contractRef(srcC) : t.sourceContractId)})` : ''} · ${t.contractsCreated} contract${t.contractsCreated === 1 ? '' : 's'} created${t.lastUsedAt ? ` · last used ${fmtAt(t.lastUsedAt)}` : ''}`;
  /* THE ONE BLACK BUTTON (owner's yes to the drawing, 24 Nov 2026): a draft's is Edit in the builder; a published
     template's is + New contract, and Edit steps into More ▾ */
  const blackNew = t.status === 'published' && typeof canEdit === 'function' && canEdit();
  const editShown = canManage && t.status !== 'archived';
  const menu = [
    editShown && blackNew ? { k: 'edit', label: i18t('tl_dt_edit_builder'), icon: 'pencil', dead: newPaperBlocked() ? newPaperBlockLine() : '' } : null,
    canManage ? { k: 'meta', label: i18t('tl_dt_rename'), icon: 'pencil' } : null,
    canManage && t.status === 'published' && !openDraft ? { k: 'newversion', label: i18t('tl_dt_new_version'), icon: 'plus', dead: newPaperBlocked() ? newPaperBlockLine() : '' } : null,
    canManage && t.status !== 'archived' ? { k: 'archive', label: i18t('tl_dt_archive'), icon: 'box' } : null,
    canManage && t.status === 'archived' ? { k: 'restore', label: i18t('tl_restore') } : null,
    canManage && !t.contractsCreated ? { k: 'delete', label: i18t('tl_dt_delete'), icon: 'trash', ruby: true, dead: newPaperBlocked() ? newPaperBlockLine() : '' } : null,
  ].filter(Boolean);
  const INS = typeof insFits === 'function' && !!insFits() && typeof insPaintPanel === 'function';
  document.getElementById('content').innerHTML = `
  <div class="view-enter tpl-dt" id="tpl-dt" style="padding:var(--page-pad);padding-bottom:var(--tpl-dt-pb,var(--page-pad))">
    <div class="ph-card tpl-dt-line">
      <button id="tpllib-back" type="button" class="ui-btn ui-btn-sm tpl-dt-back">‹ ${i18t('tl_dt_library')}</button>
      ${''/* A TEMPLATE'S PAGE, LEGORA + STRIPE (owner's yes to the drawing, 24 Nov 2026): ONE ROW — the name on one
          line with one small grey line under it (status · version · where it came from), a thin divider, the facts as
          quiet words, then More ▾ and the one black button */}
      <span class="tpl-dt-nm">
        <h1 class="tpl-dt-name" title="${esc(t.name)}">${esc(t.name)}</h1>
        <span class="tpl-dt-sub"><span class="tpl-dt-st" style="color:${st.fg}"><span class="dot" style="background:${st.dot}"></span>${esc(st.label)}</span>${showVer ? `<span>&nbsp;· ${esc(i18t('tl_dt_version', { n: showVer.versionNumber }))}</span>` : ''}${TPLLIB_ORIGIN[t.origin] ? `<span>&nbsp;· ${esc(TPLLIB_ORIGIN[t.origin])}</span>` : ''}</span>
      </span>
      <span class="tpl-dt-div" aria-hidden="true"></span>
      <span class="tpl-dt-facts" title="${esc(facts.replace(/&amp;/g, '&'))}"><span class="tpl-dt-f">${esc(i18t('tl_dt_cat'))} <b>${esc(tplCategoryName(t.category))}</b></span><span class="tpl-dt-f">${esc(i18t('tl_dt_made'))} <b>${t.contractsCreated}</b></span>${t.lastUsedAt ? `<span class="tpl-dt-f">${esc(i18t('tl_dt_last'))} <b>${esc(fmtAt(t.lastUsedAt))}</b></span>` : ''}</span>
      <span class="tpl-dt-sp"></span>
      ${menu.length ? `<span class="tpl-dt-more"><span class="ins-more-wrap"><button type="button" class="ui-btn tpl-dt-morebtn" data-ins-more aria-haspopup="true" aria-expanded="false">${esc(i18t('tb_more'))} ${icon('chevD', 'w-3 h-3')}</button><div class="ins-menu" data-ins-menu hidden>${typeof insMenuItemHtml === 'function' ? menu.map(insMenuItemHtml).join('') : ''}</div></span></span>` : ''}
      ${editShown && !blackNew ? `<button id="tpllib-edit-wording" type="button" class="ui-btn ui-btn-primary">${esc(i18t('tl_dt_edit_builder'))}</button>` : ''}
      ${blackNew ? `<button id="tpllib-use" type="button" class="ui-btn ui-btn-primary">${icon('plus', 'w-3 h-3')} ${i18t('tl_new_contract')}</button>` : ''}
    </div>
    ${t.status === 'archived' ? `<p class="tpl-dt-arch">
      Archived — no new contracts can be created from it, but it stays here because ${t.contractsCreated ? 'its contracts permanently cite it' : 'its history matters'}.</p>` : ''}
    <section class="tpl-dt-paper" id="tpl-dt-desk">
      ${wording
        ? `${typeof window.rlPaperZoomHtml === 'function' ? window.rlPaperZoomHtml() : ''}<div class="tpl-dt-sheet" id="tpl-dt-zoom">${tplLibSheetHtml(wording)}</div>`
        : `<div style="padding:22px var(--s-4);font-size:var(--t-meta);color:var(--color-neutral-600);line-height:1.6">${
             showVer ? i18t('tl_wording_unreadable') : i18t('tl_wording_none')}</div>`}
    </section>
    ${INS ? '' : `<section class="tpl-dt-card">
      <div style="padding:16px;border-bottom:1px solid var(--color-divider)">
        <h4 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-card);margin:0">${i18t('tl_version_history')}</h4>
      </div>
      ${vRows || `<div style="padding:22px;text-align:center;color:var(--color-neutral-500);font-size:var(--t-meta)">${i18t('tl_no_versions')}</div>`}
    </section>`}
    ${INS ? `<aside id="ins-panel" class="ins-panel" aria-label="${esc(i18t('lib_panel_label'))}"></aside>` : ''}
  </div>`;
  tplDtStyle();
  /* EVERY PAPER IN PAGES (owner, 9 Nov 2026): a template's wording is cut into the working copy's pages, as a contract's */
  try { const sh = document.querySelector('#tpl-dt .tpl-dt-sheet > .blueprint'); if (sh && typeof window.pagesWatch === 'function') pagesWatch(sh, { mode: 'work', gap: window.PG_GAP, name: '', ref: '' }); } catch (_) { globalThis.hatiQuiet?.('views/templatelib:openTemplateLibDetail (2)', _);}
  tplDtApplyZoom();
  if (INS && typeof tplDtPanelPaint === 'function') tplDtPanelPaint(t, showVer, { versions, verRead, canManage });

  document.getElementById('tpllib-back')?.addEventListener('click', () => setView('templates'));
  document.getElementById('tpllib-use')?.addEventListener('click', () => (window.tplDraftFrom || tplLibNewContract)(t.id));
  /* editing the wording is new paper: without the grant the black button is grey with the reason (Rule 2 fix P2) */
  { const ew = document.getElementById('tpllib-edit-wording');
    if (ew && newPaperBlocked()) { ew.disabled = true; ew.setAttribute('aria-disabled', 'true'); ew.title = newPaperBlockLine(); } }
  document.getElementById('tpllib-edit-wording')?.addEventListener('click', () => tplLibEdit(t.id));
  /* THE ⋯'S ACTS — each the page's one door for it */
  const acts = {
    edit: () => tplLibEdit(t.id),
    meta: () => tplLibMetaModal(t),
    archive: async () => {
      try {
        await api('templates/' + t.id, 'PATCH', { status: 'archived' });
        await tplLibRefresh();   /* an archived standard leaves every picker now (see tplLibRestore) */
        toast(`“${t.name}” archived — existing contracts keep their link to it`, 'ok');
        Promise.resolve(openTemplateLibDetail(t.id)).catch(err => globalThis.hatiQuiet?.('views/templatelib:archive', err));
      } catch (e) { toast(e.message, 'err'); }
    },
    /* The second of the two doors onto tplLibRestore. It used to write the
       PATCH itself with an English toast built inline — so this page and the
       archived refusal would have said different things about the same act. */
    restore: () => tplLibRestore(t, () => openTemplateLibDetail(t.id)),
    delete: async () => {
      /* deleting a template is new paper's act (Rule 2 fix P2; owner, 8 Dec 2026: "Delete needs permission") */
      if (newPaperBlock()) return;
      const ok = typeof confirmDialog === 'function'
        ? await confirmDialog({ title: `Delete “${t.name}”?`, message: 'It has never spawned a contract, so nothing cites it. This cannot be undone.', confirmLabel: 'Delete template', danger: true })
        : true;
      if (!ok) return;
      try { await api('templates/' + t.id, 'DELETE'); await tplLibRefresh(); toast(`“${t.name}” deleted`, 'ok'); setView('templates'); }
      catch (e) { toast(e.message, 'err'); }
    },
    newversion: async () => {
      /* a new version is new paper (POST …/versions asks paperMaker): asked here, the row grey without it */
      if (newPaperBlock()) return;
      try { const r = await api('templates/' + t.id + '/versions', 'POST'); toast(`Draft v${r.versionNumber} created`, 'ok'); Promise.resolve(openTemplateLibDetail(t.id)).catch(err => globalThis.hatiQuiet?.('views/templatelib:newversion', err)); }
      catch (e) { toast(e.message, 'err'); }
    },
  };
  /* the ⋯: press again closes; Esc and a press outside close (tplDtMenuShut,
     bound once on the document) */
  const more = document.querySelector('.tpl-dt-more');
  if (more) {
    const mBtn = more.querySelector('[data-ins-more]'), mList = more.querySelector('[data-ins-menu]');
    mBtn.addEventListener('click', e => { e.stopPropagation(); const open = mList.hidden; mList.hidden = !open; mBtn.setAttribute('aria-expanded', String(open));
      if (open) { const f = mList.querySelector('button'); if (f) f.focus({ preventScroll: true }); } });
    more.addEventListener('keydown', e => { if (e.key === 'Escape' && !mList.hidden) { e.stopPropagation(); tplDtMenuShut(); mBtn.focus({ preventScroll: true }); } });
    mList.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return; tplDtMenuShut();
      const run = acts[b.getAttribute('data-act')]; if (run) run();
    });
  }
  document.querySelectorAll('#tpl-dt > .tpl-dt-card [data-tpllib-build]').forEach(el =>
    el.addEventListener('click', () => {
      const vid = el.getAttribute('data-tpllib-build');
      if(newPaperBlock()) return;
      if (window.openTemplateBuilder) Promise.resolve(openTemplateBuilder(t.id, vid)).catch(err => globalThis.hatiQuiet?.('views/templatelib:openTemplateLibDetail (3)', err));
      else toast(i18t('tl_builder_next_phase'), 'err');
    }));
}

function tplDtMenuShut() {
  const more = document.querySelector('.tpl-dt-more'); if (!more) return;
  const mList = more.querySelector('[data-ins-menu]'), mBtn = more.querySelector('[data-ins-more]');
  if (mList) mList.hidden = true; if (mBtn) mBtn.setAttribute('aria-expanded', 'false');
}
if (typeof document !== 'undefined' && typeof window !== 'undefined' && !window._tplDtWired) {
  window._tplDtWired = true;
  document.addEventListener('click', e => { const more = document.querySelector('.tpl-dt-more'); if (more && !(e.target.closest && more.contains(e.target))) tplDtMenuShut(); });
}
/* JAMBO BESIDE THE TEMPLATE'S PAGE, LEGORA + STRIPE (owner's yes to the drawing, 24 Nov 2026; was one window):
   three tabs — Overview (the five parts: the name and its description, the status as soft badges, our positions as a
   ring, what waits as rows each with its own door, the facts), Blanks (the paper's blanks as one calm table, a row
   marks its blank on the paper) and Versions (the history as a timeline; a draft's own Edit in the builder). Counted
   from the record and the paper, nothing spent, nothing written. */
let _tplDt = { id: '', tab: 'ov', pick: '' };
const TPL_DT_TABS = ['ov', 'bl', 'vs'];
/* the paper's blanks, in the paper's order, each with where it stands: before the first numbered heading is the
   opening, else the heading's own number (§ 2), else its words — read off the stored blocks, never guessed */
function tplDtBlanksOf(ver) {
  const fields = (ver && ver.fields) || [], blocks = ((ver && ver.blocks) || []).slice().sort((a, b) => (a.order_index || a.orderIndex || 0) - (b.order_index || b.orderIndex || 0));
  const out = [], seen = new Set();
  let where = '', first = true, clause = 0;
  for (const b of blocks) {
    const kind = b.block_type || b.blockType, text = String(b.content || '');
    if (kind === 'heading') {
      if (first) { first = false; continue; }
      clause++;
      const m = /^\s*(\d+(?:\.\d+)*)\.?\s/.exec(text.replace(/<[^>]+>/g, ''));
      where = m ? '§ ' + m[1] : '§ ' + clause;
      continue;
    }
    first = false;
    const plain = text.replace(/<[^>]+>/g, ' ');
    const re = /\{\{([a-z0-9_.]+)\}\}/gi; let m;
    while ((m = re.exec(plain))) {
      const key = m[1]; if (seen.has(key)) continue; seen.add(key);
      const f = fields.find(x => (x.field_key || x.fieldKey) === key); if (!f) continue;
      const before = plain.slice(0, m.index).replace(/\{\{[^}]+\}\}/g, '…').trim().split(/\s+/).slice(-7).join(' ');
      out.push({ key, label: f.label || key, type: f.field_type || f.fieldType || '', where, quote: before ? before + ' …' : '' });
    }
  }
  return out;
}
function tplDtKindWord(type) {
  try { const L = window.FIELD_LIB && FIELD_LIB[type]; if (L && L.label) return L.label; } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplDtKindWord', _);}
  return type || '';
}
function tplDtOverviewHtml(t, ver, o) {
  /* AS DRAWN (owner, 24 Nov 2026: "built here is not right"): no boxes — the badges, the name in the page's own type with
     its description under it, our positions as a ring, WHAT WAITS as plain rows with a hairline each and the way forward
     at the row's end, then the facts as a quiet two-column list */
  const st = TPLLIB_STATUS[t.status] || TPLLIB_STATUS.draft, blanks = o.blanks || [];
  let read = null;
  try {
    const d = typeof tplOverviewData === 'function' ? tplOverviewData() : null;
    const card = d && (d.cards || []).find(c => String(c.id) === String(t.id));
    const sheet = document.querySelector('#tpl-dt .tpl-dt-sheet');
    read = card && typeof tplPfReadOf === 'function' ? tplPfReadOf(card, sheet) : null;
  } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplDtOverviewHtml', _); read = null; }
  const cov = read && read.cov && read.cov.total ? read.cov : null;
  const badge = (tone, w) => `<span class="tpl-dt-badge is-${tone}"><i aria-hidden="true"></i>${esc(w)}</span>`;
  const badges = `<div class="tpl-dt-badges">${badge(t.status === 'published' ? 'green' : t.status === 'archived' ? 'gray' : 'amber', t.status === 'draft' ? i18t('tl_dt_not_published') : st.label)}${badge('gray', i18tn('tl_dt_made_n', t.contractsCreated, { n: t.contractsCreated }))}</div>`;
  const pct = cov ? Math.round(cov.met / cov.total * 100) : 0;
  const ring = cov ? `<div class="tpl-dt-ring"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="22" class="b"/><circle cx="28" cy="28" r="22" class="f" style="stroke-dashoffset:${(138.2 * (1 - pct / 100)).toFixed(1)}"/></svg><b>${cov.met}/${cov.total}</b><span><span class="tpl-dt-rt">${esc(cov.met === cov.total ? i18t('tl_dt_pos_all', { n: cov.total }) : i18t('tl_dt_pos_some', { met: cov.met, n: cov.total }))}</span><span class="tpl-dt-rs">${esc(i18t('tl_dt_pos_s'))}</span></span></div>` : '';
  const waits = [];
  const draftVer = (o.versions || []).find(v => v.status === 'draft');
  if (o.canManage && t.status !== 'archived' && draftVer) waits.push({ t: i18t('tl_dt_w_publish'), s: i18t('tl_dt_w_publish_s'), go: 'build:' + draftVer.id, label: i18t('tl_dt_open_builder') });
  if (blanks.length) waits.push({ t: i18tn('tl_dt_w_blanks', blanks.length, { n: blanks.length }), s: i18t('tl_dt_w_blanks_s'), go: 'blanks', label: i18t('tl_dt_see_blanks') });
  if (t.status === 'published' && typeof canEdit === 'function' && canEdit()) waits.push({ t: i18t('tl_dt_w_draft'), s: i18t('tl_dt_w_draft_s'), go: 'draft', label: i18t('tl_new_contract') });
  const srcC = t.sourceContractId ? (state.contracts || []).find(x => x.id === t.sourceContractId) : null;
  const facts = [[i18t('tl_dt_cat'), tplCategoryName(t.category)],
    TPLLIB_ORIGIN[t.origin] ? [i18t('tl_dt_from'), TPLLIB_ORIGIN[t.origin] + (t.sourceContractId ? ' (' + (window.contractRef && srcC ? contractRef(srcC) : t.sourceContractId) + ')' : '')] : null,
    [i18t('tl_dt_last'), t.lastUsedAt ? fmtDT(t.lastUsedAt) : i18t('tl_dt_never')]].filter(Boolean);
  return `<div class="tpl-dt-pane tpl-dt-ov">${badges}
    <div class="tpl-dt-hl"><p class="tpl-dt-ttl">${esc(t.name)}</p>${t.description ? `<p class="tpl-dt-q">${esc(t.description)}</p>` : ''}</div>
    ${ring}
    ${waits.length ? `<div><p class="tpl-dt-lbl">${esc(i18t('tl_dt_waits'))}</p><table class="tpl-dt-tbl is-plain"><tbody>${waits.map(w => `<tr><td><span class="tpl-dt-wt">${esc(w.t)}</span><span class="tpl-dt-ws">${esc(w.s)}</span></td><td class="r"><button type="button" class="tpl-dt-go" data-tpl-dt-go="${esc(w.go)}">${esc(w.label)} ›</button></td></tr>`).join('')}</tbody></table></div>` : ''}
    <dl class="tpl-dt-kv">${facts.map(f => `<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl></div>`;
}
function tplDtBlanksHtml(blanks) {
  if (!blanks.length) return `<div class="tpl-dt-pane"><p class="tpl-dt-h">${esc(i18tn('tl_dt_blanks_n', 0, { n: 0 }))}</p><p class="tpl-dt-q">${esc(i18t('tl_dt_blanks_none'))}</p></div>`;
  return `<div class="tpl-dt-pane"><div class="tpl-dt-hrow"><p class="tpl-dt-h">${esc(i18tn('tl_dt_blanks_n', blanks.length, { n: blanks.length }))}</p><span class="tpl-dt-q">${esc(i18t('tl_dt_blanks_s'))}</span></div>
    <table class="tpl-dt-tbl"><thead><tr><th>${esc(i18t('tl_dt_th_blank'))}</th><th>${esc(i18t('tl_dt_th_kind'))}</th><th class="r">${esc(i18t('tl_dt_th_where'))}</th></tr></thead><tbody>${blanks.map(b =>
      `<tr data-tpl-dt-blank="${esc(b.key)}"${_tplDt.pick === b.key ? ' class="is-on"' : ''} tabindex="0"><td><span class="tpl-dt-bn">${esc(b.label)}</span>${_tplDt.pick === b.key && b.quote ? `<span class="tpl-dt-bq">“${esc(b.quote)}”</span>` : ''}</td><td><span class="tpl-dt-badge is-gray"><i aria-hidden="true"></i>${esc(tplDtKindWord(b.type))}</span></td><td class="r tpl-dt-q">${esc(b.where || i18t('tl_dt_opening'))}</td></tr>`).join('')}</tbody></table>
    <p class="tpl-dt-q">${esc(i18t('tl_dt_blanks_foot'))}</p></div>`;
}
function tplDtVersionsHtml(versions, canManage) {
  const at = iso => iso ? fmtDT(iso) : '—';
  const rows = versions.slice().reverse().map(v => {
    const tone = v.status === 'published' ? 'is-done' : v.status === 'draft' ? 'is-now' : '';
    const what = v.status === 'published' ? i18t('tl_dt_v_pub', { n: v.versionNumber, at: at(v.publishedAt) }) + (v.publishedBy ? ' · ' + v.publishedBy : '')
      : v.status === 'superseded' ? i18t('tl_dt_v_sup', { n: v.versionNumber, at: at(v.publishedAt) }) : i18t('tl_dt_v_draft', { n: v.versionNumber });
    return `<div class="tpl-dt-tl ${tone}"><span><b>${esc(what)}</b>${v.changeNote ? `<span class="tpl-dt-q">“${esc(v.changeNote)}”</span>` : ''}${v.errorNote ? `<span class="tpl-dt-err">${esc(v.errorNote)}</span>` : ''}${canManage && v.status === 'draft' ? `<button type="button" class="ui-btn ui-btn-sm tpl-dt-vbtn" data-tpllib-build="${esc(v.id)}">${esc(i18t('tl_dt_edit_builder'))}</button>` : ''}</span></div>`;
  }).join('');
  return `<div class="tpl-dt-pane"><div class="tpl-dt-hrow"><p class="tpl-dt-h">${esc(i18t('tl_dt_tab_vs'))}</p><span class="tpl-dt-q">${esc(i18tn('tl_dt_vs_n', versions.length, { n: versions.length }))}</span></div>${rows ? `<div class="tpl-dt-tls">${rows}</div>` : `<p class="tpl-dt-q">${esc(i18t('tl_no_versions'))}</p>`}</div>`;
}
function tplDtBuild(tid, vid) {
  if (typeof newPaperBlock === 'function' && newPaperBlock()) return;
  if (window.openTemplateBuilder) Promise.resolve(openTemplateBuilder(tid, vid)).catch(err => globalThis.hatiQuiet?.('views/templatelib:tplDtBuild', err));
  else toast(i18t('tl_builder_next_phase'), 'err');
}
function tplDtTab(k) { if (!TPL_DT_TABS.includes(k)) return; _tplDt.tab = k;
  if (k !== 'bl' && _tplDt.pick) { _tplDt.pick = ''; document.querySelectorAll('#tpl-dt .tpl-dt-sheet .hati-field.is-dtlit').forEach(x => x.classList.remove('is-dtlit')); } if (_tplDt.t) tplDtPanelPaint(_tplDt.t, _tplDt.ver, _tplDt.o); }
/* a row of Blanks pressed: the blank is marked on the paper (amber, a firmer edge) and brought into view; a second
   press on the same row lets it go. Writes nothing. */
function tplDtBlankPick(key) {
  _tplDt.pick = _tplDt.pick === key ? '' : key;
  document.querySelectorAll('#tpl-dt .tpl-dt-sheet .hati-field.is-dtlit').forEach(x => x.classList.remove('is-dtlit'));
  if (_tplDt.pick) {
    const el = document.querySelector(`#tpl-dt .tpl-dt-sheet .hati-field[data-field-key="${CSS.escape(_tplDt.pick)}"]`);
    if (el) { el.classList.add('is-dtlit'); try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplDtBlankPick', _);} }
  }
  if (_tplDt.t) tplDtPanelPaint(_tplDt.t, _tplDt.ver, _tplDt.o);
}
function tplDtPanelPaint(t, ver, o) {
  if (typeof insPaintPanel !== 'function' || !document.getElementById('ins-panel')) return;
  o = o || {};
  if (_tplDt.id !== t.id) _tplDt = { id: t.id, tab: 'ov', pick: '' };
  _tplDt.t = t; _tplDt.ver = ver; _tplDt.o = o;
  const blanks = tplDtBlanksOf(o.verRead), versions = o.versions || [];
  const tab = _tplDt.tab;
  const body = tab === 'bl' ? tplDtBlanksHtml(blanks) : tab === 'vs' ? tplDtVersionsHtml(versions, !!o.canManage) : tplDtOverviewHtml(t, ver, Object.assign({}, o, { blanks }));
  insPaintPanel({ seat: 'tpl-detail', jlPh: i18t('tl_dt_ask_ph'), jlHome: i18t('nav_tpl_std'), item: { id: 'tpl:' + t.id }, head: false, solo: true, jlWord: t.name, body, acts: [],
    jlTabs: [{ k: 'bl', label: i18t('tb_tab_blanks'), n: blanks.length }, { k: 'vs', label: i18t('tl_dt_tab_vs'), n: versions.length }],
    jlTabOn: tab === 'ov' ? '' : tab, jlTabRun: k => tplDtTab(k) });
  const host = document.getElementById('ins-panel'); if (!host) return;
  /* the Overview tab is the panel's home: pressed while another tab shows, it comes back here, not to the page's words */
  host._jlBack = () => { if (_tplDt.tab === 'ov') return false; tplDtTab('ov'); return true; };
  host.querySelectorAll('[data-tpl-dt-blank]').forEach(r => {
    r.addEventListener('click', () => tplDtBlankPick(r.getAttribute('data-tpl-dt-blank')));
    r.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tplDtBlankPick(r.getAttribute('data-tpl-dt-blank')); } });
  });
  host.querySelectorAll('[data-tpllib-build]').forEach(b => b.addEventListener('click', () => tplDtBuild(t.id, b.getAttribute('data-tpllib-build'))));
  host.querySelectorAll('[data-tpl-dt-go]').forEach(b => b.addEventListener('click', () => { const g = b.getAttribute('data-tpl-dt-go');
    if (g.startsWith('build:')) tplDtBuild(t.id, g.slice(6)); else if (g === 'blanks') tplDtTab('bl'); else if (g === 'draft') (window.tplDraftFrom || tplLibNewContract)(t.id); }));
}
/* the paper's zoom, as every paper's (rlSetDocZoom calls it) */
function tplDtApplyZoom() {
  const slot = document.getElementById('tpl-dt-zoom'); if (!slot) return;
  slot.style.zoom = typeof window.rlDocZoomFactor === 'function' ? window.rlDocZoomFactor() : '1';
}
/* the page's own look: the line is one control tall, nothing wraps; the name
   gives way with "…" before the status, facts give way before the buttons */
function tplDtStyle() {
  if (typeof document === 'undefined' || document.getElementById('tpl-dt-css')) return;
  const st = document.createElement('style'); st.id = 'tpl-dt-css';
  st.textContent = `
  .tpl-dt{display:flex;flex-direction:column;gap:12px}
  #app-shell .ph-card.tpl-dt-line{display:flex;align-items:center;gap:12px;padding:16px;min-width:0;flex-wrap:nowrap}
  .tpl-dt-line > *{flex:none}
  .tpl-dt-back{border-radius:999px}
  .tpl-dt-name{margin:0;font-family:var(--font-heading);font-size:15px;font-weight:var(--w-title);color:var(--color-text);min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .tpl-dt-st{display:inline-flex;align-items:center;gap:6px;font-size:var(--t-meta);font-weight:var(--w-strong);white-space:nowrap}
  .tpl-dt-st .dot{width:7px;height:7px;border-radius:50%}
  .tpl-dt-facts{font-size:var(--t-meta);color:var(--color-neutral-600);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1000 auto}
  .tpl-dt-sp{flex:1 1 0;min-width:0}
  .tpl-dt-more{display:inline-flex}
  .tpl-dt-arch{margin:0;font-size:var(--t-label);color:var(--color-neutral-600);background:var(--color-neutral-100);border-radius:var(--radius);padding:var(--s-2) var(--s-3)}
  .tpl-dt-paper{background:var(--color-bg);--pg-ground:var(--color-bg);border:1px solid var(--color-divider);border-radius:var(--radius-lg);overflow:hidden}
  /* the version list's card: a class, not an inline look, so the new look can lay it flat (one white sheet, 9 Nov 2026) */
  .tpl-dt-card{background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-sm);border-radius:var(--radius)}
  .tpl-dt-sheet{padding:var(--s-4)}
  `;
  document.head.appendChild(st);
}

/* ONE BOX, TWO WAYS IN (24 Sep 2026, "One Door to Standards" decision 5).
   The template's own page opens it from its menu; the builder's head opens it
   from the name, the category and the stream chips. `opts.focus` puts the
   caret on the field the reader pressed, and `opts.onSaved` hands the saved
   template back to a caller that must stay where it is — the builder repaints
   its head rather than being navigated away from the draft under the reader's
   hand. Without either, the box behaves exactly as it always did. */
function tplLibMetaModal(t, opts = {}) {
  /* THE ONE EDIT POP-UP, THE LEGORA WAY (f1118): four lines — name, category, value stream, description — the label
     beside the words, no boxes; the same ids, the same binders, the same save. Enter in the name presses Save. */
  const line = (k, ctl) => `<label class="lgp-row"><span class="lgp-k">${esc(k)}</span><span class="lgp-v">${ctl}</span></label>`;
  /* out of a private stream only by an admin (owner, 30 Nov 2026): grey, with the reason under it */
  const shut = (typeof tplStreamMoveShut === 'function') ? tplStreamMoveShut(t.folder) : '';
  lgpOpen({ id: 'tpllib-m', title: i18t('tl_template_details'),
    html: lgpRowHtml({ k: i18t('tl_name'), id: 'tpllib-m-name', value: t.name, max: 160 })
      + line(i18t('tl_category'), `<select id="tpllib-m-cat" class="lgp-in">${tplLibCategoryOptions(t.category)}</select>`)
      + line(i18t('tl_stream'), `<select id="tpllib-m-stream" class="lgp-in"${shut ? ' disabled' : ''}><option value="">${i18t('tl_stream_none')}</option>${tplStreamOpts(t.folder || '')}</select>`)
      + (shut ? `<p class="lgp-small" id="tpllib-m-shut">${esc(shut)}</p>` : '')
      + lgpRowHtml({ k: i18t('tl_description'), id: 'tpllib-m-desc', type: 'area', value: t.description, max: 2000 }),
    primary: { label: i18t('act_save'), attr: 'id="tpllib-m-save"' }, cancelAttr: 'data-lgp-close data-dlg-cancel', focus: false });
  tplLibWireCatStream('tpllib-m-cat', 'tpllib-m-stream');
  /* AFTER THE FRAME'S OWN FOCUS, never before it: openModal hands focus to the
     box's first control on the next tick (trapFocus), and a caret placed now
     would be moved back to the name — measured, the Stream chip landed in the
     Name box. A timer queued after that one runs after it. */
  const at = { name: 'tpllib-m-name', category: 'tpllib-m-cat', stream: 'tpllib-m-stream' }[opts.focus];
  if (at) setTimeout(() => {
    const el = document.getElementById(at); if (!el) return;
    try { el.focus({ preventScroll: true }); if (opts.focus === 'name' && el.select) el.select(); } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplLibMetaModal', _); /* a stage without focus */ }
  }, 0);
  document.getElementById('tpllib-m-save')?.addEventListener('click', async () => {
    const name = document.getElementById('tpllib-m-name').value.trim();
    if (!name) { toast(i18t('tl_needs_name'), 'err'); return; }
    try {
      const r = await api('templates/' + t.id, 'PATCH', {
        name, category: tplLibPick('tpllib-m-cat', t.category || 'other'),
        /* "NONE YET" IS AN ANSWER (26 Sep 2026, the overnight clean-up): only the
           "+ New value stream" sentinel falls back to what the template had. An
           empty choice used to fall back too, so a filed template could never be
           un-filed — Saved said so, and the stream stayed. */
        folder: shut ? (t.folder || null) : tplLibStreamPick('tpllib-m-stream', t.folder || null),
        description: document.getElementById('tpllib-m-desc').value.trim(),
      });
      closeModal(); toast(i18t('tl_saved'));
      if (typeof opts.onSaved === 'function') opts.onSaved(r && r.template ? r.template : null);
      else openTemplateLibDetail(t.id);
    } catch (e) { toast(e.message, 'err'); }
  });
}

/* ============================================================
   The fill form on a contract created from a library template.
   Rendered into #tplform-section on the contract workspace. Open fields are
   typed inputs validated by the shared registry; every change autosaves
   (values + the regenerated wording) through the normal debounced save, so a
   half-finished form survives a closed tab. Fixed wording has no editor here
   or anywhere — it is the template manager's, not the deal-maker's.
   ============================================================ */
function tplFormInputHtml(f, value, idx) {
  const lib = (window.FIELD_LIB || {})[f.fieldType] || { input: 'text', hint: '' };
  const INP = 'width:100%;border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);height:var(--field-h);padding:0 var(--field-pad-x);font:inherit;font-size:var(--field-size);outline:none';
  const v = value == null ? '' : String(value);
  if (f.control === 'guided' || f.fieldType === 'select') {
    const opts = (f.options || []).map(o => `<option value="${esc(o)}"${v === o ? ' selected' : ''}>${esc(o)}</option>`).join('');
    return `<select data-tplf="${idx}" style="${INP}"><option value="">${i18t('tl_choose')}</option>${opts}</select>`;
  }
  if (lib.input === 'textarea') return `<textarea data-tplf="${idx}" style="${INP};height:auto;padding:var(--field-pad-y) var(--field-pad-x);min-height:52px;resize:vertical" placeholder="${esc(lib.hint)}">${esc(v)}</textarea>`;
  if (lib.input === 'file' || lib.input === 'image')
    return `<div style="display:flex;align-items:center;gap:var(--s-2)">
      ${v ? (lib.input === 'image' ? `<img src="${esc(v)}" alt="" style="height:34px;border-radius:var(--radius);border:1px solid var(--color-divider)">` : `<span class="badge" style="background:var(--color-neutral-100);color:var(--color-neutral-700)">attached</span>`) : ''}
      <input type="file" data-tplf-file="${idx}" accept="${lib.input === 'image' ? 'image/png,image/jpeg,image/webp' : '*/*'}" style="font-size:var(--t-label)">
      ${v ? `<button data-tplf-clear="${idx}" class="ui-btn ui-btn-sm">Clear</button>` : ''}
    </div>`;
  const type = { email: 'email', tel: 'tel', date: 'date' }[lib.input] || 'text';
  return `<input type="${type}" data-tplf="${idx}" value="${esc(v)}" placeholder="${esc(lib.hint)}" style="${INP}">`;
}

function renderTemplateFormSection(c) {
  const host = (window.formHostEl ? formHostEl() : document.getElementById('tplform-section'));
  if (!host) return;
  const form = c.templateForm;
  if (!form) { host.innerHTML = ''; return; }
  const locked = c.status === 'Signed' || (c.execution && c.execution.at) || !!c.hash;
  /* A BOX THE FORM WOULD REFUSE IS NOT DRAWN TYPABLE (Deep Check R26-2): from the first signature, or once the paper has
     been on the table, tplFormCommit keeps nothing — the answers are read, and the paper's Fill in is the door */
  const shut = locked || tplFormLocked(c);
  const editable = !shut && typeof canEdit === 'function' && canEdit();
  /* Repair on open. A contract created before delete-time marker cleanup can
     hold literal {{code}} in its stored wording; the form copy it carries
     makes a clean re-render deterministic. Executed records are never
     touched — their wording is sealed. */
  if (!shut && /\{\{/.test(String(c.redlineText || '')) && window.templateFormDocHtml) {
    c.redlineText = templateFormDocHtml(form);
    const canvas = document.getElementById('doc-canvas');
    if (canvas && window.renderDocHtml) canvas.innerHTML = renderDocHtml(c.redlineText, window.RICH_FORMAT || 'rich');
    if (editable) persist(c);
  }
  const fields = (form.fields || []).filter(f => f.fieldType !== 'signature_name_title');
  /* A TEMPLATE WITH NO QUESTIONS DRAWS NO CARD (9 Oct 2026): an empty
     "Contract form" box is a band about an absence. Signatures are not
     questions — the signing flow captures them. */
  if (!fields.length) { host.innerHTML = ''; return; }
  /* the form as the paper answers it (Deep Check R26-1) */
  const shown = window.templateFormAnswered ? templateFormAnswered(form, c.fills) : form;
  const values = shown.values || {};
  const problems = window.templateFormProblems ? templateFormProblems(shown) : [];
  const problemOf = k => { const p = problems.find(x => x.fieldKey === k); return p ? p.problem : null; };
  const required = fields.filter(f => f.required);
  const filled = required.filter(f => String(values[f.fieldKey] || '').trim() !== '');

  const bySection = [];
  for (const f of fields) {
    const name = f.section || '';
    let g = bySection.find(x => x.name === name);
    if (!g) { g = { name, fields: [] }; bySection.push(g); }
    g.fields.push(f);
  }

  host.innerHTML = `
    <div style="display:flex;align-items:center;gap:var(--s-2);padding:11px 14px;border-bottom:1px solid var(--color-divider)">
      <h6 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-meta);margin:0;flex:1">Contract form
        <span style="font-weight:var(--w-body);color:var(--color-neutral-500)">${i18t('tl_from_template_v',{name:esc(form.templateName || '')})}${form.versionNumber || ''}</span></h6>
      <span data-tplf-progress style="font-size:var(--t-label);color:${filled.length === required.length ? 'var(--st-green-fg)' : 'var(--st-amber-fg)'};font-weight:var(--w-strong)">${filled.length}/${required.length} required filled</span>
    </div>
    <div style="padding:10px 14px;display:flex;flex-direction:column;gap:10px">
      ${locked ? `<div style="font-size:var(--t-label);color:var(--color-neutral-600)">${i18t('tl_executed_sealed')}</div>` : ''}
      ${bySection.map(g => `
        ${g.name ? `<div style="font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-neutral-500);margin-top:2px">${esc(g.name)}</div>` : ''}
        ${g.fields.map(f => {
          const idx = form.fields.indexOf(f);
          const problem = String(values[f.fieldKey] || '').trim() !== '' ? problemOf(f.fieldKey) : null;
          return `<label style="display:block">
            <span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);margin-bottom:3px">${esc(f.label || f.fieldKey)}${f.required ? ' <span style="color:var(--st-ruby-fg)">*</span>' : ''}</span>
            ${editable ? tplFormInputHtml(f, values[f.fieldKey], idx)
              : `<span style="display:block;font-size:var(--t-meta);color:var(--color-neutral-800)">${esc(values[f.fieldKey] || '—')}</span>`}
            ${f.helpText ? `<span style="display:block;font-size:var(--t-label);color:var(--color-neutral-500);margin-top:2px">${esc(f.helpText)}</span>` : ''}
            <span data-tplf-err="${idx}" style="display:${problem ? 'block' : 'none'};font-size:var(--t-label);color:var(--st-ruby-fg);margin-top:2px">${esc(problem || '')}</span>
          </label>`;
        }).join('')}`).join('')}
    </div>${editable ? `<div class="tplf-foot"><button type="button" class="ui-btn ui-btn-sm hati-fill-btn" data-tplf-fill="1"></button></div>` : ''}`;
  if (!editable) return;
  tplFormPaintFill(c);
  /* A LISTENER ACTS ON THE RECORD AS IT IS AT THE PRESS (8 Oct 2026): the
     full record can land after this panel was drawn and replace the contract
     object in state; a press bound to the drawn object then wrote to a copy
     nobody keeps, and the next repaint showed the press as lost. */
  const live = () => (typeof getContract === 'function' && getContract(c.id)) || c;
  const commit = (idx, value) => tplFormCommit(live(), idx, value);
  /* THE PRESS ACTS WHEN IT LANDS (8 Oct 2026). Leaving a box for this button
     commits the answer, and that commit repaints the panel between the mouse
     going down and coming up; on CI's browser the click was then dropped and
     the paper never filled. So a pointer press does the whole act on the way
     down — the box still being typed in is committed first, by the same
     writer — and the click that follows is let go; a keyboard press (Enter,
     Space) still arrives as a click. */
  const fillBtn = host.querySelector('[data-tplf-fill]');
  if (fillBtn) {
    let downDone = false;
    fillBtn.addEventListener('pointerdown', e => {
      if (e.button !== 0 || fillBtn.disabled) return;
      const box = host.querySelector('[data-tplf]:focus');
      if (box) commit(Number(box.getAttribute('data-tplf')), box.value);
      downDone = true;
      setTimeout(() => { downDone = false; }, 1500);   // a press dragged off the button sends no click
      tplFormApply(live());
    });
    fillBtn.addEventListener('click', () => {
      if (downDone) { downDone = false; return; }
      tplFormApply(live());
    });
  }
  host.querySelectorAll('[data-tplf]').forEach(el => {
    el.addEventListener('change', () => commit(Number(el.getAttribute('data-tplf')), el.value));
  });
  host.querySelectorAll('[data-tplf-file]').forEach(el => {
    el.addEventListener('change', () => {
      const file = el.files && el.files[0];
      if (!file) return;
      if (file.size > 500 * 1024) { toast(i18t('tl_attachments_500kb'), 'err'); return; }
      const r = new FileReader();
      r.onload = () => commit(Number(el.getAttribute('data-tplf-file')), String(r.result));
      r.readAsDataURL(file);
    });
  });
  host.querySelectorAll('[data-tplf-clear]').forEach(el => {
    el.addEventListener('click', () => commit(Number(el.getAttribute('data-tplf-clear')), ''));
  });

  /* The blanks in the document take clicks too — the workspace repaints
     #content wholesale, so the canvas node (and this listener) is fresh on
     every render and never doubles up. */
  const canvas = document.getElementById('doc-canvas');
  if (canvas && !canvas._tplFormWired) {
    canvas._tplFormWired = true;
    canvas.addEventListener('click', e => {
      const span = e.target.closest?.('.hati-field[data-field-key]');
      if (span) tplFormBlankClick((typeof getContract === 'function' && getContract(c.id)) || c, span);
    });
  }
}

/* ---- ANSWERS ARE KEPT AS YOU TYPE; THE DOCUMENT FILLS ON A PRESS ----
   (Young, 7 Oct 2026: "once someone has filled out a form they need to press
   this button so that the platform fills in the document.") A panel answer
   lands on the form and is saved at once, but the wording is rewritten only
   by "Fill the document" (tplFormApply) — the ONE writer of a form's wording
   from the panel. The in-paper popover is a door IN the document, so it
   fills as it closes.

   AND IT IS ONE PRESS TO THE NEXT BOX. The commit used to repaint the whole
   panel, so the box a reader had just clicked was thrown away under their
   pointer and needed a second click. Now nothing is repainted: the count and
   the field's own error line are written in place (tplFormPaintRow).

   WHAT IS STILL OWED: `form.filledSig` remembers which answers the wording
   last carried; an answer moved since, whose wording would differ, is owed
   (tplFormPending). Signing and every link carrying wording ask it, so a
   forgotten press never travels. */
function tplFormSig(form) {
  const v = (form && form.values) || {};
  return JSON.stringify(Object.keys(v).sort().map(k => [k, v[k]]));
}
/* THE FORM FREEZES WITH THE WORDING (Deep Check R21-2): from the first signature (or the hand-over) the answers the
   paper is drawn from are what was signed — the server refuses a save that moves them, so the form takes none, and
   nothing is then owed ("Fill the document first") that nobody could do. One reading, the wording's own
   (negoWordingFrozen), with a raw fall-back on a stage that does not carry the negotiation model. */
function tplFormSigned(c) {
  if (!c) return false;
  if (typeof window.negoWordingFrozen === 'function') { try { return !!window.negoWordingFrozen(c); } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplFormSigned', _); /* read raw below */ } }
  return (Array.isArray(c.signatures) && c.signatures.length > 0)
    || (Array.isArray(c.signerPlan) && c.signerPlan.some(s => s && s.signed))
    || !!(typeof window.handoverActive === 'function' && window.handoverActive(c));
}
function tplFormSealed(c) { return !!c && (c.status === 'Signed' || !!(c.execution && c.execution.at) || !!c.hash); }
function tplFormLocked(c) {
  return tplFormSealed(c) || tplFormSigned(c) || tplFormNegotiated(c);
}
/* A NEGOTIATED PAPER IS NEVER REBUILT FROM ITS FORM (22 Nov 2026, bug log): "Fill the document" writes the whole
   wording from the template, which would quietly undo every change on the table and every one agreed. Once a change
   stands or the paper has changed hands, its blanks are filed as our change (Fill in the contract, pd2NegoFile).
   Read RAW: reading must not write. */
function tplFormNegotiated(c) {
  if (!c) return false;
  if ((Array.isArray(c.changes) ? c.changes : []).some(x => x && !x.withdrawn)) return true;
  const n = c.negotiation;
  if (!n) return false;
  return !!(n.turnAt || (Array.isArray(n.rounds) && n.rounds.length) || (Number(n.round) || 1) > 1
    || (Array.isArray(n.folded) && n.folded.length));
}
function tplFormPending(c) {
  const form = c && c.templateForm;
  if (!form || form.filledSig == null || tplFormLocked(c) || !window.templateFormDocHtml) return false;
  if (tplFormSig(form) === form.filledSig) return false;
  try { return templateFormDocHtml(form) !== String(c.redlineText || ''); } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplFormPending', _); return false; }
}
/* WHICH ANSWERS THE WORDING DOES NOT CARRY YET (the gaps, round 8 "Owed
   first", 18 Oct 2026: "3 answers are on the paper as you typed them, not yet
   in the wording"): the boxes whose answer moved since the wording was last
   filled (filledSig), read only while tplFormPending says something is owed,
   so the count and the press can never disagree. */
function tplFormPendingKeys(c) {
  if (!tplFormPending(c)) return [];
  const form = c.templateForm;
  let was = [];
  try { was = JSON.parse(form.filledSig) || []; } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplFormPendingKeys', _); was = []; }
  const prev = new Map((Array.isArray(was) ? was : []).filter(x => Array.isArray(x)).map(([k, v]) => [String(k), String(v == null ? '' : v)]));
  const now = form.values || {};
  const keys = new Set([...prev.keys(), ...Object.keys(now)]);
  return [...keys].filter(k => (prev.has(k) ? prev.get(k) : '') !== String(now[k] == null ? '' : now[k]));
}
function tplFormPaintFill(c) {
  const fh = window.formHostEl ? formHostEl() : document.getElementById('tplform-section');
  const btn = fh && fh.querySelector('[data-tplf-fill]');
  if (!btn) return;
  const owed = tplFormPending(c);
  btn.disabled = !owed;
  /* THE PRESS MUST SURVIVE THE ANSWER IT CLOSES (8 Oct 2026): leaving a box
     for this button commits the answer and repaints the button between the
     mouse going down and coming up. Rewriting its insides then took the icon
     the press began on out of the page, and the browser dropped the click
     (CI's fonts put the centre on the icon). It is rewritten only when what
     it says changes; its insides never take the press (.hati-fill-btn > *). */
  const say = i18t(owed ? 'tl_fill_doc' : 'tl_fill_doc_done');
  if (btn.dataset.say !== say) {
    btn.innerHTML = `${icon('sparkle', 'w-3 h-3')} ${esc(say)}`;
    btn.dataset.say = say;
  }
  btn.title = owed ? i18t('tl_fill_doc_hint') : i18t('tl_fill_doc_none');
}
function tplFormPaintRow(c, idx) {
  const host = (window.formHostEl ? formHostEl() : document.getElementById('tplform-section'));
  const form = c.templateForm;
  if (!host || !form) return;
  const fields = (form.fields || []).filter(f => f.fieldType !== 'signature_name_title');
  const values = form.values || {};
  const required = fields.filter(f => f.required);
  const filled = required.filter(f => String(values[f.fieldKey] || '').trim() !== '').length;
  const prog = host.querySelector('[data-tplf-progress]');
  if (prog) {
    prog.textContent = `${filled}/${required.length} required filled`;
    prog.style.color = filled === required.length ? 'var(--st-green-fg)' : 'var(--st-amber-fg)';
  }
  const f = form.fields[idx];
  const err = host.querySelector(`[data-tplf-err="${idx}"]`);
  if (f && err) {
    const problems = window.templateFormProblems ? templateFormProblems(form) : [];
    const p = String(values[f.fieldKey] || '').trim() !== '' ? problems.find(x => x.fieldKey === f.fieldKey) : null;
    err.textContent = p ? p.problem : '';
    err.style.display = p ? 'block' : 'none';
  }
  tplFormPaintFill(c);
  /* the Details tab's count and head read the same answers (12 Oct 2026) */
  if (window.detailsChanged) try { detailsChanged(c); } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplFormPaintRow', _);}
}
function tplFormCommit(c, idx, value, opts) {
  const form = c && c.templateForm;
  const f = form && form.fields[idx];
  if (!f) return false;
  /* a locked form takes no answer: nothing kept, nothing saved (Deep Check R21-2) — every box is drawn read-only then.
     THE PAPER'S OWN ANSWER IS ITS FORM'S TOO (Deep Check R26-1): Fill in on a negotiated paper ({ onPaper: true },
     pd2NegoFile) keeps the answer it wrote into the wording — never once anybody has signed, and "Fill the document"
     still never rebuilds a negotiated paper (tplFormApply asks tplFormLocked). Answers whether it was kept. */
  if ((opts && opts.onPaper) ? (tplFormSealed(c) || tplFormSigned(c)) : tplFormLocked(c)) return false;
  const s = value == null ? '' : String(value).trim();
  form.values = form.values || {};
  /* The first answer on a record made before this marker: the wording carries
     what the form held a moment ago. */
  if (form.filledSig == null) form.filledSig = tplFormSig(form);
  if (s === '') delete form.values[f.fieldKey]; else form.values[f.fieldKey] = s;
  c.lastAction = (typeof todayStr === 'function') ? todayStr() : c.lastAction;
  persist(c); // debounced autosave — a closed tab loses nothing past 400ms
  tplFormPaintRow(c, idx);
  /* A file input's row shows what it holds — that one row is redrawn. */
  const lib = (window.FIELD_LIB || {})[f.fieldType] || {};
  if (lib.input === 'file' || lib.input === 'image') renderTemplateFormSection(c);
  if (window.docThreadPaint && (!window.contractOnScreen || contractOnScreen(c))) docThreadPaint(c);
  return true;
}
function tplFormApply(c) {
  const form = c && c.templateForm;
  if (!form || tplFormLocked(c) || !window.templateFormDocHtml) return false;
  c.redlineText = templateFormDocHtml(form);
  form.filledSig = tplFormSig(form);
  const canvas = document.getElementById('doc-canvas');
  if (canvas && window.renderDocHtml) canvas.innerHTML = renderDocHtml(c.redlineText, window.RICH_FORMAT || 'rich');
  c.lastAction = (typeof todayStr === 'function') ? todayStr() : c.lastAction;
  persist(c);
  /* on Home's Document the paper beside the form is Home's: drawn again (11 Oct 2026) */
  if (window.formOnHome && formOnHome() && window.igPaperRefresh) igPaperRefresh();
  tplFormPaintFill(c);
  /* The Checks card sits under this form and counts what is still empty. */
  if (window.docThreadPaint && (!window.contractOnScreen || contractOnScreen(c))) docThreadPaint(c);
  return true;
}

/* Click a blank in the document: typed input right there. Signatures route
   to the signing flow (never typed), file/stamp fields route to the panel
   (a floating file input helps nobody) — everything else gets a popover. */
function tplFormBlankClick(c, span) {
  const form = c.templateForm;
  if (!form) return;
  const locked = tplFormLocked(c);
  if (locked || !(typeof canEdit === 'function' && canEdit())) return;
  const key = span.getAttribute('data-field-key');
  const idx = (form.fields || []).findIndex(f => f.fieldKey === key);
  if (idx < 0) return;
  const f = form.fields[idx];
  if (f.fieldType === 'signature_name_title' || f.fieldType === 'stamp_image') {
    toast(i18t('tl_signatures_in_signing'));
    return;
  }
  const lib = (window.FIELD_LIB || {})[f.fieldType] || { input: 'text' };
  if (lib.input === 'file' || lib.input === 'image') { tplFormFlashRow(idx); return; }
  tplFormPopover(c, idx, span);
  tplFormFlashRow(idx, { quiet: true });
}
function tplFormFlashRow(idx, opts = {}) {
  const host = (window.formHostEl ? formHostEl() : document.getElementById('tplform-section'));
  const input = host && (host.querySelector(`[data-tplf="${idx}"]`) || host.querySelector(`[data-tplf-file="${idx}"]`));
  if (!input) return;
  try { input.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplFormFlashRow (1)', _);}
  input.style.outline = '2px solid var(--accent-solid)';
  input.style.outlineOffset = '1px';
  setTimeout(() => { input.style.outline = ''; input.style.outlineOffset = ''; }, 1600);
  if (!opts.quiet) { try { input.focus(); } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplFormFlashRow (2)', _);} }
}
function tplFormPopover(c, idx, anchor) {
  document.getElementById('tplf-pop')?.remove();
  const form = c.templateForm;
  const f = form.fields[idx];
  const r = anchor.getBoundingClientRect();
  const pop = document.createElement('div');
  pop.id = 'tplf-pop';
  pop.style.cssText = `position:fixed;z-index:80;top:${Math.round(r.bottom + 6)}px;left:${Math.round(Math.min(Math.max(8, r.left), (window.innerWidth || 1200) - 296))}px;width:284px;background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius);box-shadow:var(--shadow-md);padding:10px var(--s-3)`;
  pop.innerHTML = `
    <div style="font-size:var(--t-label);font-weight:var(--w-strong);margin-bottom:5px">${esc(f.label || f.fieldKey)}${f.required ? ' <span style="color:var(--st-ruby-fg)">*</span>' : ''}</div>
    ${tplFormInputHtml(f, (form.values || {})[f.fieldKey], idx)}
    ${f.helpText ? `<div style="font-size:var(--t-label);color:var(--color-neutral-500);margin-top:var(--s-1)">${esc(f.helpText)}</div>` : ''}
    <div data-tplf-pop-err style="display:none;font-size:var(--t-label);color:var(--st-ruby-fg);margin-top:var(--s-1)"></div>`;
  document.body.appendChild(pop);
  const input = pop.querySelector('[data-tplf]');
  let done = false; // Enter commits, then the focused input's blur fires change — one door only
  const away = e => { if (!pop.contains(e.target)) close(); };
  const close = () => { done = true; pop.remove(); document.removeEventListener('mousedown', away, true); };
  document.addEventListener('mousedown', away, true);
  const commitPop = () => {
    if (done) return;
    const v = input ? input.value : '';
    const s2 = String(v || '').trim();
    if (s2 && window.fieldLibValidate) {
      const problem = fieldLibValidate({ label: f.label, field_key: f.fieldKey, field_type: f.fieldType,
        control: f.control, options: f.options, required: f.required }, s2);
      if (problem) {
        const err = pop.querySelector('[data-tplf-pop-err]');
        err.textContent = problem; err.style.display = 'block';
        return; // an invalid value never leaves the popover
      }
    }
    close();
    tplFormCommit(c, idx, v);
    tplFormApply(c); // a door in the paper fills the paper
  };
  input?.addEventListener('change', commitPop);
  input?.addEventListener('keydown', e => { if (e.key === 'Enter') commitPop(); if (e.key === 'Escape') close(); });
  try { input?.focus(); } catch (_) { globalThis.hatiQuiet?.('views/templatelib:tplFormPopover', _);}
}

Object.assign(window, { tplLibCreate, tplLibExtrasOf, tplFormSigned, tplDtPanelPaint, tplDtApplyZoom, tplDtTab, tplDtBlanksOf, tplDtBlankPick, TPL_DT_TABS, tplDtStyle, tplDtMenuShut, tplFormInputHtml, newPaperBlocked, newPaperBlockLine, newPaperBlock, tplLibCategoryOptions, tplLibCatStreamRowHtml,
  /* The whole cached list, drafts included, for surfaces that render company
     templates as rows of their own (the Templates page's library table)
     rather than through renderCompanyTemplatesSection's card grid. */
  tplLibAll: () => ({ list: _tplLib.list.slice(), canManage: _tplLib.canManage, loaded: _tplLib.loaded, failed: _tplLib.failed || false }),

  renderCompanyTemplatesSection, tplLibPublished, tplLibCount, tplLibRefresh, tplLibReady,
  openTemplateLibDetail, tplLibEdit, tplLibCanManage, tplLibCancelPending,
  tplLibSheetHtml, tplLibRestore, tplLibArchivedAsk,
  tplLibNewContract, renderTemplateFormSection, openTemplateConfirm,
  tplFormPending, tplFormLocked, tplFormPendingKeys, tplFormApply, tplFormSig,
  tplFormCommit, tplFormBlankClick,
  TPLLIB_CATEGORIES, TPLLIB_STATUS, templateCategories, tplCategoryName, tplCatSaved, tplLibStreamPick,
  addTemplateCategory, renameTemplateCategory, removeTemplateCategory,
  bindCategorySelect, tplLibWireCatStream, tplLibPick,
  /* The builder's head chips open this same box (24 Sep 2026). */
  tplLibMetaModal,
});
