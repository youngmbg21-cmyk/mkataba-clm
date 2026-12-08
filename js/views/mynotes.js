// HaTi — My notes: a person's private ledger.
/* ============================================================================
   MY NOTES (Young, 10 Oct 2026, the "HaTi Proposals" artifact, Part 4: "keep
   the ledger but show me what happens when i click on new note")
   ----------------------------------------------------------------------------
   A table of the person's own notes — each may name a contract (and words in
   it) and a "review by" day — with the note open in a panel on the right, the
   same shape as HaTi's other lists: a press selects, the panel shows it whole.
   + New note puts the form in that panel; Save note stays grey until the note
   has words. A review day puts the note on the person's calendar and in the
   bell on the day; Mark reviewed closes it, Snooze moves it on.

   PRIVATE: stored through js/mine.js (/api/me/items, scoped to the person);
   never on a contract, a share, the history or a colleague's screen.
   Copilot reads them only when the person asks.
   ========================================================================== */
let _mn = { sel:null, mode:'view', filter:'all', ct:'', q:'', form:null, fresh:null };
const MN_WHEN = [['tomorrow',1],['week',7],['two',14],['pick',null],['none',null]];
/* A REFRESH LANDS AT THE SAME SPOT (the owner's rule; PLACE_PARTS.mynotes):
   the tab, the Note and Contract boxes and the chosen note. A half-written
   note is not a place: it comes back through its own draft, as before. */
function mnPlace(){ return { filter:_mn.filter, ct:_mn.ct, q:_mn.q, sel:_mn.mode === 'view' ? _mn.sel : null }; }
function mnPlacePut(p){
  if (!p || typeof p !== 'object') return;
  _mn.filter = MN_TABS.some(t => t[0] === p.filter) ? p.filter : 'all';
  _mn.ct = p.ct ? String(p.ct) : ''; _mn.q = p.q ? String(p.q) : '';
  /* the chosen note waits for the list: it is chosen on the first paint
     that has notes, and only if it is still among them */
  _mnBack = p.sel ? String(p.sel) : null;
}
let _mnBack = null;

const _mnE = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const _mnToday = () => (typeof todayISO === 'function' ? todayISO() : new Date().toISOString().slice(0, 10));
const _mnAdd = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/* "Tue 20 Oct" — the weekday, then the day, no comma (round 20 as drawn) */
const _mnDay = iso => { try{ const d = new Date(iso + 'T00:00:00'); return `${d.toLocaleDateString(langLocale(), { weekday:'short' })} ${d.toLocaleDateString(langLocale(), { day:'numeric', month:'short' })}`; }catch(_){ globalThis.hatiQuiet?.('views/mynotes:_mnDay', _); return iso; } };
const _mnShort = iso => { try{ return new Date(iso + 'T00:00:00').toLocaleDateString(langLocale(), { day:'numeric', month:'short' }); }catch(_){ globalThis.hatiQuiet?.('views/mynotes:_mnShort', _); return iso; } };

/* WHERE A NOTE STANDS: one reading for the row's pill, the panel, the tabs
   and Jambo's words (round 20 as drawn: "Review today", "Review Tue 20 Oct",
   "No review day", "Reviewed 14 Oct"). DUE is the bell's own reading
   (mineNotesDue: a review day on or before today, not yet reviewed) — a day
   past is "late" inside it; LATER is a day still ahead. */
function myNoteState(n){
  if (!n) return { k:'later', word:'' };
  if (n.reviewedAt) return { k:'done', word:i18t('mn_reviewed_on', { d:_mnShort(String(n.reviewedAt).slice(0, 10)) }) };
  if (!n.reviewBy) return { k:'none', word:i18t('mn_no_day') };
  const t = _mnToday();
  if (n.reviewBy < t) return { k:'late', word:i18t('mn_overdue', { d:_mnShort(n.reviewBy) }) };
  if (n.reviewBy === t) return { k:'today', word:i18t('mn_pill_today') };
  return { k:'later', word:i18t('mn_review_on', { d:_mnDay(n.reviewBy) }) };
}
/* THE TABS (round 20 as drawn): All · Due today · Later · Reviewed, each
   with the count of the list it opens */
const MN_TABS = [['all','mn_tab_all'],['today','mn_tab_today'],['later','mn_tab_later'],['done','mn_tab_done']];
const mnInTab = (n, k) => { const st = myNoteState(n).k;
  return k === 'today' ? (st === 'today' || st === 'late') : k === 'later' ? st === 'later' : k === 'done' ? st === 'done' : true; };
/* the find box's words: a note's title and words, the passage it holds, and
   the contract it names */
function mnHit(n, q){
  if (!q) return true;
  const c = _mnContract(n.contractId);
  const hay = [n.title, n.body, n.quote, c && _mnRef(c), c && c.name, c && c.counterparty].map(x => String(x || '').toLowerCase());
  /* a QUESTION ("what did I note about Topeca?", P-27's ask box) is read by its own words: each one left must be found */
  if (typeof mnnIsAsk === 'function' && mnnIsAsk(q)){ const w = mnnAskTerms(q); return !w.length || w.every(t => hay.some(x => x.includes(t))); }
  return hay.some(x => x.includes(q));
}
/* the Contract filter's cut: '' any, '-' no contract, else that contract */
const mnCtPass = (n, ct) => !ct || (ct === '-' ? !n.contractId : String(n.contractId || '') === String(ct));
const mnWords = () => String(_mn.q || '').trim().toLowerCase();
const mnTabNow = () => (MN_TABS.some(t => t[0] === _mn.filter) ? _mn.filter : 'all');
/* THE NOTES THE BOX AND THE CONTRACT CHIP LEAVE — ONE READING for every
   tab's number and the list under it: the number on a tab is the list it
   opens (lane A3's second pass) */
function mnBoxed(){
  const all = typeof mineList === 'function' ? mineList('note') : [];
  const q = mnWords();
  return all.filter(n => mnCtPass(n, _mn.ct) && mnHit(n, q));
}
function myNotesShown(){
  const f = mnTabNow();
  const list = mnBoxed().filter(n => mnInTab(n, f));
  /* DUE FIRST, THEN NEWEST (the list's own head says so) */
  const rank = n => ({ late:0, today:1, later:2, none:3, done:4 }[myNoteState(n).k]);
  return list.slice().sort((a, b) => rank(a) - rank(b) || (myNoteState(a).k === 'later' ? String(a.reviewBy || '9').localeCompare(String(b.reviewBy || '9')) : 0) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}
const _mnContract = id => (id && typeof getContract === 'function') ? getContract(id) : null;
const _mnRef = c => c ? (c.contractNo || c.id) : '';
function _mnCtName(c){ return c ? String(c.counterparty || c.name || '') : ''; }
const _mnLock = () => (typeof icon === 'function') ? icon('lock', 'mn-lock') : '';

/* THE HEAD, THE LEGORA WAY (the owner's pick, 21 Oct 2026, Part 8: "every
   list page the Legora way"; js/views/listhead.js). ONE white card: the title
   row as round 20 drew it ("My notes 5 · 🔒 private to you · Jambo reads them
   only when you ask", + New note at its end), then the one box to search or
   ask in, the tabs All · Due today · Later · Reviewed (a tab with no notes is
   left out unless it is lit; All always stands), then the chip row: the
   Contract filter only once it is ADDED through "+ Filter", and Columns at
   its end. The page keeps every reading and every kept value (_mn, mnPlace);
   the head counts nothing and stores nothing. THE NOTES STAY PRIVATE: the
   box narrows the list in this browser, and a question typed in it goes to
   the panel's own Jambo door (jlAsk) exactly as if typed there — no note is
   handed to him. REVERSES round 20's band (the tabs and the labelled boxes
   "Note" and "Contract" on one row) and its list card's own head. */
const MN_SEAT = 'mynotes';
/* the Contract filter, its choices read off the notes the words and the tab
   leave (every OTHER cut held), so no choice gives no rows; a choice that
   would keep every row narrows nothing and is not offered either */
function mnCtFilter(){
  const all = typeof mineList === 'function' ? mineList('note') : [];
  const q = mnWords(), tab = mnTabNow();
  const base = all.filter(n => mnHit(n, q) && mnInTab(n, tab));
  const count = v => base.filter(n => mnCtPass(n, v)).length;
  const cts = [...new Set(all.map(n => String(n.contractId || '')).filter(Boolean))].map(id => _mnContract(id)).filter(Boolean);
  const opts = [...cts.map(c => [String(c.id), `${_mnRef(c)} · ${_mnCtName(c)}`, count(String(c.id))]),
    ...(all.some(n => !n.contractId) ? [['-', i18t('mn_no_contract'), count('-')]] : [])]
    .filter(o => o[2] < base.length || String(o[0]) === String(_mn.ct || ''));
  return { k:'ct', label:i18t('mn_box_contract'), cur:_mn.ct || '', def:'', opts };
}
/* the columns a reader may hide or move (Columns); the note itself always leads */
const mnColDefs = () => [
  { k:'contract', label:i18t('mn_col_contract'), w:'32%' },
  { k:'review', label:i18t('mn_col_review2'), w:'184px' },
  { k:'written', label:i18t('mn_col_written'), w:'84px' },
];
const mnColKeys = () => { const keys = mnColDefs().map(c => c.k); return typeof lcShown === 'function' ? lcShown(MN_SEAT, keys) : keys; };
const mnKeep = () => { if (typeof placeSave === 'function'){ try{ placeSave(); }catch(_){ globalThis.hatiQuiet?.('views/mynotes:mnKeep', _); /* the place is a convenience */ } } };
/* the page says, at its own render, what the head draws and how each press
   ends in the page's own writer, repaint and place */
function mnHeadReg(){
  if (window.LC_PAGES) window.LC_PAGES[MN_SEAT] = { cols:() => mnColDefs().map(c => ({ k:c.k, label:c.label })), repaint:() => renderMyNotes() };
  if (typeof lhRegister !== 'function') return null;
  return lhRegister(MN_SEAT, {
    noun:'notes',
    total:() => (typeof mineList === 'function' ? mineList('note').length : 0),
    q:() => _mn.q || '',
    setQuery:w => { _mn.q = String(w == null ? '' : w); mnRowsPaint(); },
    boxId:'mn-q', boxAttrs:{ 'data-mn-q':true },
    tabAttr:'data-mn-tab', tabsLabel:i18t('mn_filter'), tabNow:mnTabNow,
    /* the list card's head said the order ("due first, then newest"): each tab says it on hover */
    tabs:() => { const boxed = mnBoxed();
      return MN_TABS.map(([k, key]) => ({ k, label:i18t(key), n:boxed.filter(n => mnInTab(n, k)).length, keep:k === 'all', title:i18t('mn_order_title') })); },
    tab:k => { _mn.filter = MN_TABS.some(t => t[0] === k) ? k : 'all'; renderMyNotes(); mnKeep(); },
    filters:() => [mnCtFilter()],
    apply:p => { if (p && Object.prototype.hasOwnProperty.call(p, 'ct')) _mn.ct = String(p.ct == null ? '' : p.ct); renderMyNotes(); mnKeep(); },
  });
}
function myNotesBandHtml(){
  const all = typeof mineList === 'function' ? mineList('note') : [];
  const top = `<div class="mn-head2 ph-top"><div class="mn-hl"><h1 class="mn-t1">${_mnE(i18t('nav_mynotes'))}</h1><span class="mn-hn">${all.length}</span><span class="mn-hs">${_mnLock()}${_mnE(i18t('mn_head_sub'))}</span></div>
      <button type="button" class="ui-btn ui-btn-primary" id="mn-new">${typeof icon === 'function' ? icon('plus', 'w-3.5 h-3.5') : ''}${_mnE(i18t('mn_new_btn'))}</button></div>`;
  return typeof lhHtml === 'function' ? lhHtml(MN_SEAT, { frame:'card', cls:'mn-band', top }) : `<div class="sap-band mn-band ph-card">${top}</div>`;
}
/* the review pill: today amber, a day ahead quiet, none grey, done green, late red */
const mnPillHtml = st => `<span class="mn-pill is-${st.k}">${_mnE(st.word)}</span>`;
function myNotesTableHtml(list){
  if (!list.length){
    const t = (typeof mineList === 'function' && mineList('note').length) ? i18t('mn_none_here') : i18t('mn_empty');
    return typeof emptyStateHtml === 'function' ? emptyStateHtml({ title:t, sub:i18t('mn_empty_sub') }) : `<p class="mn-empty">${_mnE(t)}</p>`;
  }
  const byK = Object.fromEntries(mnColDefs().map(c => [c.k, c]));
  /* THE LIST'S COLUMNS (owner, 28 Oct 2026, listCols): the note and its contract always stand; where the room is
     short Review steps aside first, then the day written; a reader's own widths are kept */
  const MN_RANK = { review:1, written:2 }, px = w => Number(String(w).replace('px', '')) || 0;
  const FIT = typeof listCols === 'function'
    ? listCols(MN_SEAT, [{ k:'name' }, ...mnColKeys().filter(k => byK[k]).map(k => ({ k, w: k === 'contract' ? 300 : px(byK[k].w), rank: MN_RANK[k] }))], () => renderMyNotes())
    : { cols:[{ k:'name' }, ...mnColKeys().filter(k => byK[k]).map(k => ({ k, w: px(byK[k].w) || 300 }))] };
  const keys = FIT.cols.slice(1).map(c => c.k), fitW = Object.fromEntries(FIT.cols.map(c => [c.k, c]));
  const tag = c => typeof listColTag === 'function' ? listColTag(c) : `<col${c.w ? ` style="width:${c.w}px"` : ''}>`;
  const grip = k => typeof listGripHtml === 'function' ? listGripHtml(MN_SEAT, k) : '';
  const cell = (k, n, st, c) => k === 'contract' ? `<td class="c">${c ? `${typeof refHtml === 'function' ? refHtml(c) : _mnE(_mnRef(c))} <span class="cp">${_mnE(_mnCtName(c))}</span>` : '<span class="cp">—</span>'}</td>`
    : k === 'review' ? `<td>${mnPillHtml(st)}</td>`
    : `<td class="w">${_mnE(_mnShort(String(n.createdAt || '').slice(0, 10)))}</td>`;
  return `<table class="ins-lt mn-t" data-list-seat="${_mnE(MN_SEAT)}"><colgroup>${tag(Object.assign({}, FIT.cols[0], { name:true }))}${keys.map(k => tag(fitW[k])).join('')}</colgroup><thead><tr><th>${_mnE(i18t('mn_col_note'))}${grip('name')}</th>${keys.map(k => `<th data-mn-col="${k}">${_mnE(byK[k].label)}${grip(k)}</th>`).join('')}</tr></thead><tbody>${
    list.map(n => { const st = myNoteState(n), c = _mnContract(n.contractId);
      return `<tr data-mn-row="${_mnE(n.id)}" data-ins-row="${_mnE(n.id)}" tabindex="0" class="${String(n.id) === String(_mn.sel) && _mn.mode === 'view' ? 'is-sel' : ''}${String(n.id) === String(_mn.fresh) ? ' is-fresh' : ''}"${String(n.id) === String(_mn.sel) && _mn.mode === 'view' ? ' aria-current="true"' : ''}>
        <td class="t"><span title="${_mnE(n.title)}">${_mnE(n.title)}</span></td>
        ${keys.map(k => cell(k, n, st, c)).join('')}</tr>`; }).join('')
  }</tbody></table>`;
}
/* the foot: "1–5 of 5" — every note behind the tab, the box and the chip is
   drawn, so nothing more is offered; no foot under an empty list (its own
   words say it) */
const mnFootHtml = list => (list.length && typeof lhFootHtml === 'function') ? lhFootHtml(MN_SEAT, list.length, list.length, 0, { cls:'ins-foot' }) : '';
/* THE NOTE, AS DRAWN (round 20, scene "My notes"): "🔒 My note · written 15
   Oct", its title, the review pill and the contract's reference, Mark
   reviewed · Snooze a week · Open MK-…, its words, Contract and Review as
   rows ("Today, Mon 19 Oct · in your bell"), the private line, Delete note.
   ONE BUILDER for Jambo's panel (a wide window) and the card's own side (a
   narrow one). */
function myNoteParts(n){
  const st = myNoteState(n), c = _mnContract(n.contractId);
  const open = !n.reviewedAt;
  const acts = open
    ? [{ k:'reviewed', kind:'accent', label:i18t('mn_mark_reviewed'), attrs:'data-mn-act="reviewed"' },
       { k:'snooze', label:i18t('mn_snooze'), attrs:'data-mn-act="snooze"' }]
    : [{ k:'unreview', label:i18t('mn_review_again'), attrs:'data-mn-act="unreview" data-mn-undo' }];
  if (c) acts.push({ k:'open', label:i18t('mn_open', { ref:_mnRef(c) }), attrs:'data-mn-act="open"' });
  const day = n.reviewBy ? `${_mnDay(n.reviewBy)}` : '';
  const review = st.k === 'done' ? st.word
    : st.k === 'none' ? i18t('mn_rv_none')
    : st.k === 'today' ? i18t('mn_rv_today', { d:day })
    : st.k === 'late' ? i18t('mn_rv_late', { d:day })
    : i18t('mn_rv_on', { d:day });
  const ctLine = c ? [_mnRef(c), c.name || '', c.counterparty || ''].filter(Boolean).join(' · ') : '';
  const pills = mnPillHtml(st) + (c ? `<span class="mn-ref-chip">${_mnE(_mnRef(c))}</span>` : '');
  const rows = [{ k:'contract', label:i18t('mn_row_contract'), v:c ? _mnE(ctLine) : '' }, { k:'review', label:i18t('mn_row_review'), v:_mnE(review), tone:st.k === 'late' ? 'ruby' : '' }];
  const body = `<div class="mn-note">
      ${n.quote ? `<q class="mn-q">${_mnE(n.quote)}</q>` : ''}
      <p class="mn-body">${_mnE(n.body)}</p></div>
    ${typeof insRowsHtml === 'function' ? insRowsHtml(rows, 'mn-rows') : ''}
    <div class="mn-foot2"><p class="mn-priv">${_mnLock()}<span>${_mnE(i18t('mn_private_all'))}</span></p>
      <button type="button" class="ui-btn ui-btn-sm mn-del" data-mn-act="delete">${_mnE(i18t('mn_delete_note'))}</button></div>`;
  return { head:{ eyebrow:`<span class="mn-eb">${_mnLock()}${_mnE(i18t('mn_eb', { d:_mnShort(String(n.createdAt || '').slice(0, 10)) }))}</span>`, title:n.title || '', pills, acts }, body };
}
function myNoteViewHtml(n){
  if (!n) return `<p class="mn-side-empty">${_mnE(i18t('mn_pick'))}</p>`;
  const p = myNoteParts(n);
  return (typeof insItemHeadHtml === 'function' ? insItemHeadHtml(p.head) : `<h3 class="mn-h">${_mnE(n.title)}</h3>`) + p.body;
}
/* WITH NOTHING CHOSEN, Jambo says the ledger in words counted from it (no
   call), and that he reads a note only when asked; a chip is the page's own
   door */
/* THE FIVE PARTS (owner, 15 Nov 2026, round 1): the privacy promise said once, with a lock; what a note can do (a
   day it comes back on, the bell; a contract it sits on, only where you may see it — both existing features); New
   note the one black button. The new look only. */
function mnJlSayFive(all, due, later){
  const n = all.length;
  const dueRun = () => { _mn.filter = 'today'; _mn.mode = 'view'; renderMyNotes(); if (typeof jlLand === 'function') jlLand('first'); };
  const groups = [{ label:i18t('jov5_mn_priv_g'), rows:[{ mark:'lock', t:i18t('jov5_mn_priv'), s:i18t('jov5_mn_priv_s') }] }];
  if (!n) groups.push({ label:i18t('jov5_mn_can'), rows:[{ mark:'calendar', t:i18t('jov5_mn_can_day'), s:i18t('jov5_mn_can_day_s') }, { mark:'file', t:i18t('jov5_mn_can_c'), s:i18t('jov5_mn_can_c_s') }] });
  return { title:n ? i18tn('jl_mn_say_n', n, { n }) : i18t('jov5_mn_none_t'), sub:n ? (due ? i18tn('jl_mn_say_due', due, { n:due }) : i18t('jov5_mn_none_due')) : i18t('jov5_mn_none_s'),
    glance:n ? [{ n, l:i18t('jov5_mn_notes') }, { n:due, l:i18t('jov5_mn_today'), warn:due > 0, run:due ? dueRun : null }, { n:later, l:i18t('jov5_mn_later') }] : null,
    groups, act:{ label:i18t('jov5_mn_new'), run:() => myNotesNew(), link:due ? { label:i18t('jl_mn_chip_due'), run:dueRun } : null }, src:i18t('jl_mn_src') };
}
function mnJlSay(){
  const all = typeof mineList === 'function' ? mineList('note') : [];
  const n = all.length, due = all.filter(x => mnInTab(x, 'today')).length, later = all.filter(x => mnInTab(x, 'later')).length;
  if (typeof newLookOn === 'function' && newLookOn()){ const five = mnJlSayFive(all, due, later); return Object.assign({ lines:[_mnE(five.title)] }, five); }
  const lines = [n ? i18tn('jl_mn_say_n', n, { n }) : i18t('jl_mn_say_none')];
  if (due) lines.push(i18tn('jl_mn_say_due', due, { n:due }));
  if (later) lines.push(i18tn('jl_mn_say_later', later, { n:later }));
  lines.push(i18t('jl_mn_say_priv'));
  const chips = [];
  if (due) chips.push({ label:i18t('jl_mn_chip_due'), run:() => { _mn.filter = 'today'; _mn.mode = 'view'; renderMyNotes(); if (typeof jlLand === 'function') jlLand('first'); } });
  chips.push({ label:i18t('jl_mn_chip_new'), run:() => myNotesNew() });
  return { lines:[_mnE(lines.join(' '))], chips, src:i18t('jl_mn_src') };
}
function _mnWhenDate(f){
  const w = MN_WHEN.find(x => x[0] === f.when);
  if (!w) return '';
  if (w[0] === 'pick') return f.date || '';
  return w[1] == null ? '' : _mnAdd(_mnToday(), w[1]);
}
function myNoteFormHtml(f, o){
  const ok = !!String(f.body || '').trim();
  const dd = _mnWhenDate(f), c = _mnContract(f.contractId);
  const q = String(f.query || '').toLowerCase();
  const hits = (state.contracts || []).filter(x => !x.archived && (!q || [x.contractNo, x.id, x.name, x.counterparty].join(' ').toLowerCase().includes(q))).slice(0, 8);
  const whenWord = k => i18t('mn_when_' + k);
  /* in Jambo's panel the head already says "New note" */
  return `<div class="mn-form${o && o.panel ? ' is-panel' : ''}">
    ${o && o.panel ? '' : `<h3 class="mn-h">${_mnE(i18t('mn_new_title'))}</h3>`}
    <label for="mn-body">${_mnE(i18t('mn_f_note'))}<textarea id="mn-body" rows="5" maxlength="4000" placeholder="${_mnE(i18t('mn_f_note_ph'))}">${_mnE(f.body || '')}</textarea></label>
    <label for="mn-title">${_mnE(i18t('mn_f_title'))} <span class="mn-hint">${_mnE(i18t('mn_f_title_hint'))}</span><input id="mn-title" type="text" maxlength="120" value="${_mnE(f.title || '')}"></label>
    <div class="mn-field"><label for="mn-ct">${_mnE(i18t('mn_f_contract'))} <span class="mn-hint">${_mnE(i18t('mn_optional'))}</span></label>
      ${c ? `<div class="mn-chosen">${typeof refHtml === 'function' ? refHtml(c) : _mnE(_mnRef(c))}<span>${_mnE(c.name || '')} · ${_mnE(_mnCtName(c))}</span><button type="button" data-mn-act="ct-clear" aria-label="${_mnE(i18t('mn_ct_clear'))}">${typeof icon === 'function' ? icon('x', 'w-3.5 h-3.5') : '×'}</button></div>`
        : `<div class="mn-picker"><input id="mn-ct" type="text" autocomplete="off" value="${_mnE(f.query || '')}" placeholder="${_mnE(i18t('mn_f_contract_ph'))}">${
          f.listOpen ? `<div class="mn-list" role="listbox">${hits.length ? hits.map(x => `<button type="button" role="option" data-mn-ct="${_mnE(x.id)}"><span class="r">${_mnE(_mnRef(x))}</span><span>${_mnE(x.name || '')}</span><span></span><span class="mn-hint">${_mnE(_mnCtName(x))}</span></button>`).join('')
            : `<p class="mn-hint">${_mnE(i18t('mn_ct_none'))}</p>`}</div>` : ''}</div>`}
    </div>
    ${f.quote ? `<q class="mn-q">${_mnE(f.quote)}</q>` : ''}
    <div class="mn-field"><span class="mn-lab">${_mnE(i18t('mn_f_when'))}</span>
      <div class="mn-when" role="group">${MN_WHEN.map(([k, n]) => `<button type="button" data-mn-when="${k}" aria-pressed="${f.when === k}">${_mnE(whenWord(k))}${n ? ' · ' + _mnE(_mnShort(_mnAdd(_mnToday(), n))) : ''}</button>`).join('')}</div>
      ${f.when === 'pick' ? `<input id="mn-date" type="date" min="${_mnAdd(_mnToday(), 1)}" value="${_mnE(f.date || '')}">` : ''}
      <p class="mn-hint">${_mnE(dd ? i18t('mn_when_says', { d:_mnDay(dd) }) : f.when === 'pick' ? i18t('mn_when_pick_say') : i18t('mn_when_none_say'))}</p></div>
    <div class="mn-acts"><button type="button" class="ui-btn ui-btn-sm ui-btn-primary" id="mn-save"${ok ? '' : ` disabled title="${_mnE(i18t('mn_need_words'))}"`}>${_mnE(i18t('mn_save'))}</button>
      <button type="button" class="ui-btn ui-btn-sm" id="mn-cancel">${_mnE(i18t('mn_cancel'))}</button>${ok ? '' : `<span class="mn-hint">${_mnE(i18t('mn_need_words'))}</span>`}</div>
    <p class="mn-priv">${_mnE(i18t('mn_private'))}</p>
  </div>`;
}
/* TWO SHAPES, ONE PAGE (round 20 as drawn): where the width holds Jambo's
   panel (insFits, the lists' own rule) the note opens in HIS panel at the
   window's edge — the list inspector's (insPaintPanel), "Note" in its head,
   the ask box at its foot; narrower, in the card's own side as before. The
   head, the table and the note's builder are one in both. */
/* WHICH NOTE IS CHOSEN once the list is read: wide, the lists' own rule
   (insPick: the one chosen while it is still listed, else the first);
   narrow, the same by hand */
function mnChoose(list, wide){
  if (_mn.mode !== 'view') return;
  if (wide && typeof insPick === 'function'){ _mn.sel = insPick(MN_SEAT, list.map(n => String(n.id))); }
  else if (!list.some(n => String(n.id) === String(_mn.sel))) _mn.sel = list[0] ? list[0].id : null;
}
/* the note (or the new note's form, or Jambo's own words) beside the list:
   Jambo's panel when wide, the card's own side when narrow */
function mnSidePaint(wide){
  const n = _mn.sel ? (typeof mineGet === 'function' ? mineGet(_mn.sel) : null) : null;
  if (!wide){
    const side = document.querySelector('#mn-page .mn-split > #mn-side');
    if (side) side.innerHTML = _mn.mode === 'new' ? myNoteFormHtml(_mn.form) : myNoteViewHtml(n);
    return;
  }
  /* Jambo's panel: the note ("Note"), the new note's form ("New note"), or
     his own words with nothing chosen */
  const base = { seat:MN_SEAT, jlSay:mnJlSay, jlWord:i18t('jl_w_note') };
  if (_mn.mode === 'new' && _mn.form) insPaintPanel(Object.assign(base, { jlWord:i18t('mn_new_title'), item:{ id:'new' },
    head:{ eyebrow:`<span class="mn-eb">${_mnLock()}${_mnE(i18t('mn_eb_new'))}</span>`, title:i18t('mn_new_title') },
    body:`<div class="mn-side mn-side-panel" id="mn-side">${myNoteFormHtml(_mn.form, { panel:true })}</div>` }));
  else if (n){ const p = myNoteParts(n); insPaintPanel(Object.assign(base, { item:{ id:n.id }, head:p.head, acts:p.head.acts, body:`<div class="mn-side mn-side-panel" id="mn-side">${p.body}</div>` })); }
  else insPaintPanel(Object.assign(base, { empty:i18t('mn_pick') }));
}
/* THE BOX'S WORDS NARROW THE ROWS ONLY (the head's setQuery): the table,
   its foot and — only when the chosen note left the list — the note beside
   it. The head is never redrawn here (its numbers follow through the head's
   own lhHeadSync), so the caret stays where the reader is typing. */
function mnRowsPaint(){
  const page = document.getElementById('mn-page');
  if (state.view !== 'mynotes' || !page){ if (state.view === 'mynotes') renderMyNotes(); return; }
  const wide = page.getAttribute('data-ins') === '1';
  const was = String(_mn.sel);
  const list = myNotesShown();
  mnChoose(list, wide);
  const sc = document.getElementById('mn-scroll');
  if (sc) sc.innerHTML = myNotesTableHtml(list);
  if (wide){ const tb = page.querySelector('.mn-t tbody'); if (tb) tb.setAttribute('data-ins-on', '1'); }
  const card = page.querySelector('.mn-card2');
  if (card){
    const old = card.querySelector(`[data-lh-foot="${MN_SEAT}"]`), html = mnFootHtml(list);
    /* in place, so the live region is heard when the count moves (lhFootPut) */
    if (old){ if (!(typeof lhFootPut === 'function' && lhFootPut(old, html))){ if (html) old.outerHTML = html; else old.remove(); } }
    else if (html) card.insertAdjacentHTML('beforeend', html);
  }
  if (_mn.mode === 'view' && String(_mn.sel) !== was) mnSidePaint(wide);
}
/* A PRESS STAYS WHERE IT WAS PRESSED (owner, 9 Nov 2026: "when i press on one of the lines, the page kicks me to the
   top"): a row press draws the page again, so the list's scroll is put back where it stood while the ledger is still
   the one in view (a new filter or tab starts at its top) */
let _mnScrollKey = '';
function renderMyNotes(o){
  const key = [state.view, _mn.filter, _mn.ct, _mn.q].join('|');
  const sc0 = document.querySelector('#content .cu-scroll, #content .mn-scroll, #content .ins-scroll');
  const top0 = sc0 && _mnScrollKey === key ? sc0.scrollTop : 0;
  renderMyNotesDraw(o);
  _mnScrollKey = key;
  if (top0){ const sc = document.querySelector('#content .cu-scroll, #content .mn-scroll, #content .ins-scroll'); if (sc) sc.scrollTop = top0; }
}
function renderMyNotesDraw(o){
  const host = document.getElementById('content'); if (!host) return;
  if (typeof mineLoaded === 'function' && !mineLoaded() && typeof mineLoad === 'function')
    mineLoad().then(() => { if (state.view === 'mynotes') renderMyNotes(); }).catch(err => globalThis.hatiQuiet?.('views/mynotes:renderMyNotesDraw (1)', err));
  const wide = typeof window.insFits === 'function' && insFits() && typeof window.insPaintPanel === 'function';
  const list = myNotesShown();
  if (_mnBack && (typeof mineLoaded !== 'function' || mineLoaded())){
    if (list.some(n => String(n.id) === _mnBack)){ _mn.mode = 'view'; _mn.sel = _mnBack; if (typeof insSelect === 'function') insSelect(MN_SEAT, _mnBack); }
    _mnBack = null;
  }
  mnChoose(list, wide);
  const n = _mn.sel ? (typeof mineGet === 'function' ? mineGet(_mn.sel) : null) : null;
  const keep = document.activeElement && document.activeElement.id && document.activeElement.closest && document.activeElement.closest('#mn-page') ? document.activeElement.id : '';
  const caret = keep ? document.activeElement.selectionStart : null;
  /* the new look (round 6, as drawn): its own page and the note's panel */
  if (wide && _mn.mode !== 'new' && typeof window.newLookOn === 'function' && newLookOn()){ mnnRender(host, list, n, o); return; }
  /* the head says, at this render, what it draws (before it is drawn) */
  mnHeadReg();
  const card = `<section class="ins-card mn-card2" aria-label="${_mnE(i18t('nav_mynotes'))}">
      ${wide ? `<div class="ins-scroll mn-wrap scroll-thin" id="mn-scroll">${myNotesTableHtml(list)}</div>`
        : `<div class="mn-split"><div class="mn-wrap scroll-thin" id="mn-scroll">${myNotesTableHtml(list)}</div>
          <aside class="mn-side scroll-thin" id="mn-side">${_mn.mode === 'new' ? myNoteFormHtml(_mn.form) : myNoteViewHtml(n)}</aside></div>`}
      ${mnFootHtml(list)}
    </section>`;
  host.innerHTML = `<div class="view-enter sap-page ins-page mn-page mn-ins${wide ? '' : ' is-narrow'}" id="mn-page" data-ins-page="mynotes" data-ins="${wide ? 1 : 0}"><style>${myNotesCss()}</style>
    ${myNotesBandHtml()}
    <div class="ins-body">${card}${wide ? `<aside id="ins-panel" class="ins-panel" aria-label="${_mnE(i18t('mn_panel_label'))}"></aside>` : ''}</div></div>`;
  if (wide){
    const tb = host.querySelector('.mn-t tbody'); if (tb) tb.setAttribute('data-ins-on', '1');
    mnSidePaint(true);
  }
  if (typeof lcPlace === 'function') lcPlace(MN_SEAT);
  /* THE CARET GOES TO THE NOTE BOX when the form first draws (asked of the
     paint itself, not of a timer racing it); later repaints keep it where the
     reader had it. */
  if (_mn.mode === 'new' && _mn.form && _mn.form.focus){ _mn.form.focus = false; const b = document.getElementById('mn-body'); if (b) b.focus(); }
  else if (keep && document.getElementById(keep)){ const el = document.getElementById(keep); el.focus(); try{ if (caret != null) el.setSelectionRange(caret, caret); }catch(_){ globalThis.hatiQuiet?.('views/mynotes:renderMyNotesDraw (2)', _);} }
  myNotesWire();
  if (typeof setActiveNav === 'function') setActiveNav('mynotes');
  if (typeof insWatchWidth === 'function') insWatchWidth();
}
/* ---- MY NOTES, AS DRAWN (the new look, round 6) ----
   "My notes · Private · 4 notes · 1 due", + New note; the box and the tabs All · Due · Reviewed; one table — the
   note (its words and when it was written or reviewed), its contract, when it is due (today in amber), and its one
   word (Review, Review again, Open); the foot "Never on a contract, a share or the history". The panel: the note in
   one sentence, THE NOTE in its own grey, BESIDE IT, READ FOR YOU (its contract's approval and end), Jambo's line
   and the DOORS — every press the page's own (data-mn-act, the contract's own door). */
/* P-27, MY NOTES THE LEGORA + STRIPE WAY (owner's pick 20 Nov 2026; REBUILT AS DRAWN 21 Nov 2026): one calm table — the
   Note (its title, THE NOTE'S OWN WORDS on one line under it, and a passage note's paper words with their § on one more
   line) · Contract (name, reference under) · Status (a soft badge: red Overdue and amber Due today with a dot, grey Later,
   grey No day, green ✓ Reviewed) · Due / Reviewed (the day right-aligned, "2 days overdue" red · "today" amber · "in 6
   days" grey under it) · the act, on the row you are on (the chosen one, or the one under the pointer: Mark reviewed ·
   Open · Review again — the panel's own presses, data-mn-act). "Written <day>" and "review again <past day>" leave the
   rows; the panel keeps both days. */
const MNN_ST = { late:['mnn_st_overdue', 'ruby'], today:['mnn_st_today', 'amber'], later:['mnn_st_later', 'gray'], none:['mnn_st_none', 'gray'], done:['mnn_st_done', 'green'] };
function mnnStatusOf(n){ const k = myNoteState(n).k, m = MNN_ST[k] || MNN_ST.later; return { k, w:i18t(m[0]), tone:m[1] }; }
/* the badge as drawn: a dot only where something is owed (Overdue, Due today), a tick on Reviewed, the word alone else */
function mnnBadgeHtml(S){
  const mk = (S.k === 'late' || S.k === 'today') ? '<i></i>' : S.k === 'done' ? (typeof icon === 'function' ? icon('mkTick', 'mnn-tick', 2.2) : '✓') : '';
  return `<span class="apn-st is-${S.tone} mnn-bd is-${S.k}">${mk}${_mnE(S.w)}</span>`;
}
const _mnDays = (a, b) => Math.round((Date.parse(b + 'T00:00:00') - Date.parse(a + 'T00:00:00')) / 864e5);
/* the day the Due column says, and the words under it (their tone: late red, today amber, else grey) */
function mnnWhen(n){
  const st = myNoteState(n).k, t = _mnToday();
  if (st === 'done') return { d:_mnShort(String(n.reviewedAt).slice(0, 10)), s:'', k:st };
  if (!n.reviewBy) return { d:'—', s:i18t('mnn_rel_none'), k:st };
  const k = _mnDays(t, n.reviewBy);
  return { d:_mnShort(n.reviewBy), s:k < 0 ? i18tn('mnn_rel_over', -k, { n:-k }) : k === 0 ? i18t('mnn_rel_today') : i18tn('mnn_rel_in', k, { n:k }), late:k < 0, k:st };
}
/* a passage note's § — read off the paper where it can be found (pd2QuoteOf), never guessed; kept per note and words;
   said with its § sign, as the drawing says it ("§ 5") */
const _mnnSec = new Map();
function mnnSecOf(n){
  if (!n || !n.quote) return '';
  const key = String(n.id) + '|' + n.quote;
  if (_mnnSec.has(key)) return _mnnSec.get(key);
  let sec = ''; try { const c = _mnContract(n.contractId); const q = c && typeof window.pd2QuoteOf === 'function' ? window.pd2QuoteOf(c, [String(n.quote).slice(0, 60)]) : null; sec = q && /§|\d/.test(String(q.sec || '')) ? String(q.sec).trim() : ''; } catch (_){ globalThis.hatiQuiet?.('views/mynotes:mnnSecOf', _); sec = ''; }
  if (sec && !/§/.test(sec)) sec = '§ ' + sec;
  /* only a found § is kept: a paper not yet read in full is asked again at the next paint */
  if (sec) _mnnSec.set(key, sec);
  return sec;
}
/* the row's one act: what the panel's black button would do, or Open where the note is not due */
function mnnActOf(n){
  const st = myNoteState(n).k;
  if (st === 'done') return { w:i18t('mn_review_again'), act:'unreview' };
  if (st === 'today' || st === 'late' || !n.contractId) return { w:i18t('mn_mark_reviewed'), act:'reviewed' };
  return { w:i18t('mnn_open'), act:'open' };
}
function mnnRowHtml(n){
  const st = mnnStatusOf(n), c = _mnContract(n.contractId), wh = mnnWhen(n);
  const on = String(n.id) === String(_mn.sel);
  const title = String(n.title || '').trim(), body = String(n.body || '').replace(/\s+/g, ' ').trim();
  const sec = mnnSecOf(n), A = mnnActOf(n);
  /* THE ACT ON THE ROW YOU ARE ON (as drawn: the chosen row, and the one under the pointer): drawn on every row, shown
     only there (.mnn-rowact, index.html), and a press on it acts on ITS note (myNotesWire chooses the row first) */
  return `<tr data-mn-row="${_mnE(n.id)}" data-ins-row="${_mnE(n.id)}" tabindex="0" class="${on ? 'is-sel' : ''}"><td><div class="cun-name">${_mnE(title || body)}</div>${title && body ? `<div class="mnn-words" title="${_mnE(body)}">${_mnE(body)}</div>` : ''}${n.quote ? `<div class="mnn-ql"><i>“${_mnE(n.quote)}”</i>${sec ? ` <span>${_mnE(sec)}</span>` : ''}</div>` : ''}</td>
    <td class="mnn-ctc">${c ? `<div class="mnn-ct" title="${_mnE(c.name || '')}">${_mnE(c.name || '')}</div><div class="cun-sub">${typeof refHtml === 'function' ? refHtml(c) : _mnE(_mnRef(c))}</div>` : '<span class="apn-none-c">—</span>'}</td>
    <td>${mnnBadgeHtml(st)}</td>
    <td class="mnn-dd">${_mnE(wh.d)}${wh.s ? `<div class="cun-sub is-${wh.k}${wh.late ? ' is-late' : ''}">${_mnE(wh.s)}</div>` : ''}</td>
    <td class="mnn-act"><button type="button" class="ui-link mnn-rowact" data-mn-act="${A.act}"${on ? '' : ' tabindex="-1"'}>${_mnE(A.w)}</button></td></tr>`;
}
/* THE ASK BOX THAT ALSO WRITES A NOTE (as drawn: "Write a note, or ask: “what did I note about Topeca?”"). A question
   narrows the list to the notes it is about — read HERE, in this browser, by its words (the question's own words left
   out), so no note is handed to anyone; anything else, pressed Enter, opens New note with those words in it (the one
   door, myNotesNew). The party named in the hint is one the reader's notes really sit on. */
const MNN_ASK_RE = /\?\s*$|^\s*(what|which|when|where|who|whom|did|do|does|have|has|is|are|any|show|find|list|vad|vilka|vilken|vilket|när|var|vem|har|finns|visa|hitta)\b/i;
const MNN_ASK_SKIP = new Set(('what which when where who whom did do does have has had is are was were any show find list me my mine i '
  + 'note notes noted write wrote written about on for of to the a an in with from that this those these there anything something '
  + 'vad vilka vilken vilket när var vem har hade finns visa hitta mig min mina jag anteckning anteckningar antecknade skrev skrivit '
  + 'om på för av till den det de en ett med från något').split(/\s+/));
const mnnIsAsk = q => MNN_ASK_RE.test(String(q || ''));
function mnnAskTerms(q){
  return String(q || '').toLowerCase().replace(/[“”"'‘’?!.,;:()]/g, ' ').split(/\s+/).filter(w => w && !MNN_ASK_SKIP.has(w));
}
/* AN HONEST BOX (owner, 22 Nov 2026): it narrows your notes, and Enter writes a new one; questions are Jambo's, in his box
   (the old "or ask" words stay inert in both books) */
function mnnAskPh(){ return i18t('mnn_filter_ph'); }
/* MY NOTES' TABS ALL DRAW THE ONE TABLE (All · Due · Reviewed only pick which notes), so a tab press and a typed letter
   redraw only the rows (listRowsSwapHtml). P-27 as drawn: the title with a lock and "Only you see these" beside it (the
   facts line goes: the chips say it), New note (black); the ask box under it (✦, a line under it); chips All · Due (an
   amber dot) · Reviewed with their counts, the chosen one drawn solid, the others dashed, then + Contract, a small menu of
   the contracts your notes sit on (chosen, a chip with its ×). No count under the table (the chips say it). */
let _mnnPanelSel;
function mnnRender(host, list, n, o){
  const all = typeof mineList === 'function' ? mineList('note') : [];
  const due = all.filter(x => ['today', 'late'].includes(myNoteState(x).k)).length;
  const done = all.filter(x => myNoteState(x).k === 'done').length;
  const tabs = [['all', i18t('mn_tab_all'), all.length], ['today', i18t('mnn_tab_due'), due], ['done', i18t('mn_tab_done'), done]];
  const tab = mnTabNow();
  const cts = [...new Set(all.map(x => x.contractId).filter(Boolean))].map(id => _mnContract(id)).filter(Boolean).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
  const ctOn = _mn.ct && _mn.ct !== '-' ? _mnContract(_mn.ct) : null;
  const ctChip = ctOn ? `<button type="button" class="apn-chip is-set" data-mnn-ct="">${_mnE(ctOn.name || _mnRef(ctOn))} <span aria-hidden="true">×</span></button>`
    : cts.length > 1 ? `<span class="apn-rule-w"><button type="button" class="apn-chip is-add" data-mnn-ct-open aria-expanded="false">+ ${_mnE(i18t('mn_row_contract'))}</button><span class="apn-rule-menu" hidden>${cts.map(c => `<button type="button" data-mnn-ct="${_mnE(c.id)}">${_mnE(c.name || _mnRef(c))}</button>`).join('')}</span></span>` : '';
  const chips = tabs.filter(t => t[2] || t[0] === 'all' || t[0] === tab).map(t => `<button type="button" class="apn-tab is-chip${tab === t[0] ? ' is-on' : ''}${tab === t[0] && t[0] !== 'all' ? ' is-narrow' : ''}" data-mnn-tab="${t[0]}">${t[0] === 'today' ? '<i class="apn-cd is-amber" aria-hidden="true"></i>' : ''}${_mnE(t[1])} <span>${t[2]}</span></button>`).join('') + ctChip;
  const glass = typeof icon === 'function' ? icon('search', 'mnn-spark') : '';
  const PAGE = `<div class="view-enter sap-page ap-page is-ins apn-page cun-page mnn-page${all.length ? '' : ' is-empty'}" id="mn-page" data-ins-page="mynotes" data-ins="1">
    <div class="ap-body is-ins"><section class="ap-card apn-card">
      <div class="cun-head"><h2 class="ctf-h">${_mnE(i18t('nav_mynotes'))}</h2><span class="mnn-only">${_mnLock()}${_mnE(i18t('mnn_only_you'))}</span><span class="ctf-sp"></span>
        <button type="button" class="ui-btn ui-btn-primary ctf-new" id="mn-new">${typeof icon === 'function' ? icon('plus', 'w-3.5 h-3.5') : '+'}${_mnE(i18t('mnn_new'))}</button></div>
      <label class="apn-ask mnn-ask is-filter">${glass}<input id="mnn-q" type="search" autocomplete="off" enterkeyhint="done" placeholder="${_mnE(mnnAskPh(list))}" aria-label="${_mnE(mnnAskPh(list))}" value="${_mnE(_mn.q || '')}"></label>
      <div class="apn-bar" data-lh-seat="mynotes-nl">${chips}</div>
      <div class="cu-scroll"><table class="apn-table cun-table mnn-table"><colgroup><col><col style="width:19%"><col style="width:112px"><col style="width:104px"><col style="width:124px"></colgroup>
        <thead><tr><th>${_mnE(i18t('mn_col_note'))}</th><th>${_mnE(i18t('mn_row_contract'))}</th><th>${_mnE(i18t('apn_col_status'))}</th><th class="mnn-dd">${_mnE(i18t(tab === 'done' ? 'mnn_c_reviewed' : 'mnn_c_due'))}</th><th></th></tr></thead>
        <tbody>${list.map(mnnRowHtml).join('') || `<tr><td colspan="5" class="apn-none">${_mnE(all.length ? i18t('mn_none_here') : i18t('mn_empty'))}</td></tr>`}</tbody></table></div>
    </section><aside id="ins-panel" class="ins-panel" aria-label="${_mnE(i18t('mn_panel_label'))}"></aside></div></div>`;
  const sel = n ? String(n.id) : '';
  if (o && o.rows && typeof listRowsSwapHtml === 'function'
    && listRowsSwapHtml({ page: '#mn-page.mnn-page', html: PAGE, table: '.mnn-table', tabSel: '[data-mnn-tab]', tabKey: 'data-mnn-tab' })){
    /* the panel stays as it stands while the rows move, unless the note it reads has gone */
    if (sel === _mnnPanelSel) return;
  } else {
    const at = typeof listCaretAt === 'function' ? listCaretAt('#mnn-q') : null;
    host.innerHTML = PAGE;
    if (typeof listCaretPut === 'function') listCaretPut('#mnn-q', at);
  }
  _mnnPanelSel = sel;
  if (typeof insPaintPanel === 'function'){
    const base = { seat: MN_SEAT, jlSay: mnJlSay, jlWord: i18t('jl_w_note') };
    if (n) insPaintPanel(Object.assign(base, { item: { id: n.id }, head: false, body: mnnPanelHtml(n) }));
    else insPaintPanel(Object.assign(base, { empty: i18t('mn_pick') }));
  }
  myNotesWire();
  if (typeof setActiveNav === 'function') setActiveNav('mynotes');
  if (typeof insWatchWidth === 'function') insWatchWidth();
}
/* P-27, THE NOTE'S PANEL THE LEGORA + STRIPE WAY, AS DRAWN: NO CARDS, NO TILES, NO MONEY. Its status badge and "Only you"
   over the title (a plain, not a serif, headline); the contract under it (a quiet door to it, data-mn-act="open"); THE
   NOTE'S OWN WORDS IN FULL; Due (or Reviewed) large in its tone and Written beside it; Mark reviewed (black) with Snooze a
   week beside it — on a reviewed note Review again with Delete note; then, each under a hairline, "From the paper · §"
   with the passage in the paper's type and Open it on the paper (data-mn-act="passage"), and a timeline of the days the
   note keeps: written, the bell (its review day is the day the bell rings, mineNotesDue — no other day is kept; on a
   reviewed note shown only where it came before the review), marked reviewed. The page's own presses; no AI. Drawn by
   the one builder (jamboOverviewHtml). */
function mnnTimelineHtml(n){
  const E = _mnE, st = myNoteState(n).k, t = _mnToday(), tl = [];
  if (n.createdAt) tl.push({ k:'acc', t:i18t('mnn5_tl_written'), s:_mnShort(String(n.createdAt).slice(0, 10)) });
  if (st === 'done'){
    const rv = String(n.reviewedAt).slice(0, 10);
    if (n.reviewBy && n.reviewBy <= rv) tl.push({ k:'amber', t:i18t('mnn5_tl_rang'), s:_mnShort(n.reviewBy) });
    tl.push({ k:'green', t:i18t('mnn5_tl_marked'), s:_mnShort(rv) });
  } else if (n.reviewBy){
    tl.push({ k:st === 'later' ? 'open' : 'amber', t:i18t(st === 'late' ? 'mnn5_tl_rang' : st === 'today' ? 'mnn5_tl_rings_today' : 'mnn5_tl_rings'), s:_mnShort(n.reviewBy) });
    tl.push({ k:'open', t:i18t(n.reviewBy <= t ? 'mnn5_tl_until' : 'mnn5_tl_then'), s:'', quiet:true });
  } else tl.push({ k:'open', t:i18t('mnn5_tl_no_bell'), s:'', quiet:true });
  return `<ol class="mnn5-tl">${tl.map(x => `<li class="is-${x.k}"><i aria-hidden="true"></i><span${x.quiet ? ' class="is-quiet"' : ''}>${E(x.t)}${x.s ? ` <small>· ${E(x.s)}</small>` : ''}</span></li>`).join('')}</ol>`;
}
function mnnPanelFiveHtml(n){
  const E = _mnE, st = myNoteState(n), S = mnnStatusOf(n), c = _mnContract(n.contractId);
  const what = String(n.title || n.body || '').trim();
  const written = n.createdAt ? _mnShort(String(n.createdAt).slice(0, 10)) : '';
  const groups = [];
  if (n.quote){ const sec = mnnSecOf(n);
    groups.push({ key: 'paper', label: sec ? i18t('mnn5_from_paper_s', { s: sec }) : i18t('mnn5_from_paper'),
      html: `<p class="mnn5-q">“${E(n.quote)}”</p>${c ? `<button type="button" class="ui-link mnn5-lnk" data-mn-act="passage">${E(i18t('mnn5_open_paper'))}</button>` : ''}` }); }
  groups.push({ key: 'timeline', label: i18t('apn5_timeline'), html: mnnTimelineHtml(n) });
  const day = st.k === 'done' ? _mnShort(String(n.reviewedAt).slice(0, 10)) : n.reviewBy ? _mnShort(n.reviewBy) : '—';
  const words = String(n.body || '').trim();
  const mid = `${words && words !== what ? `<p class="mnn5-words">${E(words)}</p>` : ''}<div class="mnn5-figs"><span><small>${E(i18t(st.k === 'done' ? 'mnn_c_reviewed' : 'mnn_c_due'))}</small><b class="is-${st.k}">${E(day)}</b></span>${written ? `<span class="is-w"><small>${E(i18t('mnn5_written_k'))}</small><b>${E(written)}</b></span>` : ''}</div>`;
  const o = { before: `<div class="mnn5-top">${mnnBadgeHtml(S)}<span class="mnn-only">${_mnLock()}${E(i18t('mnn5_only_short'))}</span></div>`,
    title: what.length > 120 ? what.slice(0, 117) + '…' : what,
    subHtml: c ? `<button type="button" class="mnn5-ct" data-mn-act="open" title="${E(i18t('mn_open', { ref: _mnRef(c) }))}">${E([c.name || '', _mnRef(c)].filter(Boolean).join(' · '))}</button>` : E(i18t('mnn5_no_contract')),
    mid, groups, actFirst: true,
    act: { label: i18t(n.reviewedAt ? 'mn_review_again' : 'mn_mark_reviewed'), attr: `data-mn-act="${n.reviewedAt ? 'unreview' : 'reviewed'}"`,
      /* SNOOZE A WEEK (owner's pick on the drawings, 17 Nov 2026: "4 Bring it back") beside Mark reviewed; Delete note
         beside Review again — as drawn, one quiet link beside the black button */
      links: n.reviewedAt ? [{ label: i18t('mn_delete_note'), attr: 'data-mn-act="delete"' }] : [{ label: i18t('mn_snooze'), attr: 'data-mn-act="snooze"' }] } };
  return `<div class="jl-words is-ov mnn5">${jamboOverviewHtml(o, 'mnn')}</div>`;
}
function mnnPanelHtml(n){
  /* THE FIVE PARTS (owner, 16 Nov 2026: "These pages still have old Panels"; drawn and built on "Build the legora way"):
     the note itself as the headline, when it is due and what it sits beside as rows, Mark reviewed (or Review again) the
     one black button, Delete a quiet link — the page's own presses (data-mn-act, data-mnn-ap), nothing new */
  if (typeof jamboOverviewHtml === 'function' && typeof newLookOn === 'function' && newLookOn()) return mnnPanelFiveHtml(n);
  const E = _mnE, st = myNoteState(n), c = _mnContract(n.contractId);
  const head = (st.k === 'today' || st.k === 'late' ? i18t('mnn_p_due', { what: String(n.title || n.body || '') }) : st.k === 'done' ? i18t('mnn_p_done', { what: String(n.title || n.body || '') }) : String(n.title || n.body || ''));
  const row = (l, v, src) => `<div class="pd2-ch-r"><span>${E(l)}</span><b>${E(v)}</b><i>${E(src || '')}</i></div>`;
  let rows = '';
  if (c){
    let ap = null; try { ap = (typeof window.approvalState === 'function') ? window.approvalState(c) : null; } catch (_){ globalThis.hatiQuiet?.('views/mynotes:mnnPanelHtml (1)', _); ap = null; }
    if (ap && ap.required && !ap.ok) rows += row(i18t('mnn_p_approval'), [c.name || '', i18t('mnn_p_asked')].filter(Boolean).join(', '), _mnRef(c));
    /* the end date and its notice AS AMENDED, the Dossier's own reading (effectiveExpiry, renewalNoticeOf; R18 fresh eyes) */
    let ends = null; try { ends = (typeof window.effectiveExpiry === 'function') ? window.effectiveExpiry(c) : null; } catch (_){ globalThis.hatiQuiet?.('views/mynotes:mnnPanelHtml (2)', _); ends = null; }
    ends = ends || c.expiry;
    if (ends){ const nd = (typeof window.renewalNoticeOf === 'function') ? (Number(window.renewalNoticeOf(c)) || 0) : (Number((c.metadata || {}).noticePeriodDays) || 0); rows += row(i18t('mnn_p_ends'), [_mnShort(String(ends).slice(0, 10)), nd ? i18t('mnn_p_notice', { n: nd }) : ''].filter(Boolean).join(' · '), _mnRef(c)); }
  }
  let mine = false; try { mine = !!(c && typeof approvalDecidableNow === 'function' && approvalDecidableNow(c)); } catch (_){ globalThis.hatiQuiet?.('views/mynotes:mnnPanelHtml (3)', _); mine = false; }
  const door = (attr, w, cost) => `<div class="pd2-ch-door"><button type="button" class="rfp-a" ${attr}>${E(w)}</button><span>${E(cost)}</span></div>`;
  const doors = (c ? (mine ? door(`data-mnn-ap="${E(c.id)}"`, i18t('mnn_p_open_ap'), i18t('pd2_ch_free')) : door('data-mn-act="open"', i18t('mn_open', { ref: _mnRef(c) }), i18t('pd2_ch_free'))) : '')
    + (n.reviewedAt ? door('data-mn-act="unreview"', i18t('mn_review_again'), i18t('pd2_ch_free')) : door('data-mn-act="reviewed"', i18t('mn_mark_reviewed'), i18t('pd2_ch_free')))
    + door('data-mn-act="delete"', i18t('mn_delete_note'), '');
  return `<div class="pd2-chosen cun-panel" id="mn-side"><p class="pd2-ch-head">${E(head)}</p><div class="pd2-ch-cap">${E(i18t('mnn_p_note'))}</div><div class="mnn-note">${n.quote ? `<q>${E(n.quote)}</q>` : ''}<p>${E(n.body || '')}</p></div>
    ${rows ? `<div class="pd2-ch-cap">${E(i18t('mnn_p_beside'))}</div><div class="pd2-ch-tbl">${rows}</div>` : ''}
    <div class="pd2-turn"><i class="pd2-jface" aria-hidden="true"></i><div><b>${E(i18t('cn2_jambo'))}</b><p>${E(i18t('mnn_p_jambo'))}</p></div></div>
    <div class="pd2-ch-cap">${E(i18t('pd2_ch_doors'))}</div>${doors}</div>`;
}
if (typeof document !== 'undefined' && !document._mnnWired){ document._mnnWired = true;
  document.addEventListener('click', e => {
    if (typeof state === 'undefined' || state.view !== 'mynotes') return;
    const ap = e.target && e.target.closest ? e.target.closest('[data-mnn-ap]') : null;
    if (ap){ e.preventDefault(); e.stopPropagation(); const id = ap.getAttribute('data-mnn-ap');
      if (typeof apShowRow === 'function') apShowRow(id); if (typeof insSelect === 'function') insSelect('approvals', id); if (typeof setView === 'function') setView('approvals'); return; }
    /* + Contract: a press opens its small menu, a choice narrows the notes to that contract, × lets go */
    const co = e.target && e.target.closest ? e.target.closest('.mnn-page [data-mnn-ct-open]') : null;
    if (co){ e.preventDefault(); const m = co.parentNode.querySelector('.apn-rule-menu'); if (m){ const show = m.hidden; m.hidden = !show; co.setAttribute('aria-expanded', String(show)); } return; }
    const cv = e.target && e.target.closest ? e.target.closest('.mnn-page [data-mnn-ct]') : null;
    if (cv){ e.preventDefault(); _mn.ct = cv.getAttribute('data-mnn-ct') || ''; renderMyNotes(); if (typeof placeSave === 'function') try { placeSave(); } catch (_){ globalThis.hatiQuiet?.('views/mynotes:load (1)', _);} return; }
    { const open = document.querySelector('.mnn-page .apn-rule-menu:not([hidden])'); if (open && !(e.target.closest && e.target.closest('.apn-rule-w'))) open.hidden = true; }
    const t = e.target && e.target.closest ? e.target.closest('[data-mnn-tab]') : null; if (!t) return;
    e.preventDefault(); _mn.filter = t.getAttribute('data-mnn-tab'); renderMyNotes({ rows: true });
  });
  /* THE ASK BOX ALSO WRITES A NOTE (P-27, as drawn): Enter on words that are not a question opens New note with them in
     it — the one door (myNotesNew → the sheet, Save the one writer); a question only narrows, as it is typed */
  document.addEventListener('keydown', e => { if (e.key !== 'Enter' || !e.target || e.target.id !== 'mnn-q' || typeof state === 'undefined' || state.view !== 'mynotes') return;
    const w = String(e.target.value || '').trim(); if (!w || mnnIsAsk(w)) return;
    e.preventDefault(); _mn.q = ''; myNotesNew({ body: w }); });
  document.addEventListener('input', e => { if (!e.target || e.target.id !== 'mnn-q' || typeof state === 'undefined' || state.view !== 'mynotes') return;
    /* the box is not redrawn under the caret: every letter moves the rows and leaves the box alone */
    _mn.q = e.target.value; renderMyNotes({ rows: true }); });
}
/* A NEW NOTE, from + New note, a contract's ⋯ menu or a highlight on the
   paper (the contract and the words already filled in). */
/* A NOTE STARTED ON A CONTRACT STAYS ON THE CONTRACT (owner, 26 Nov 2026: "when i highlight a clause in the contract
   and ask to add to notes, it pushes me to the notes page. The pop up should appear but on top of the paper"): from any
   other page the sheet opens over that page and the reader is never moved; saved, it says so where they are. */
function mnSheetAway(){
  return state.view !== 'mynotes' && typeof window.newLookOn === 'function' && newLookOn() && typeof window.lgpOpen === 'function';
}
function myNotesNew(seed){
  const s = seed || {};
  const away = mnSheetAway();
  const sheet = away || mnSheetOn();
  if (!sheet) _mn.mode = 'new';
  _mn.form = { body:String(s.body || ''), title:'', contractId:s.contractId || '', quote:s.quote || '', clauseId:s.clauseId || '', when:'week', date:'', query:'', listOpen:false, focus:!sheet };
  _mn.filter = 'all'; _mn.ct = ''; _mn.q = '';
  /* a door that writes the box's words says so to the box (a question left
     standing there goes) */
  if (typeof lhBoxSet === 'function') lhBoxSet(MN_SEAT, '');
  if (away){ mnSheetPaint(true); return; }
  if (state.view !== 'mynotes' && typeof setView === 'function') setView('mynotes'); else renderMyNotes();
  if (sheet) mnSheetPaint(true);
}
/* A NEW NOTE IS THE ONE EDIT POP-UP (owner, 19 Nov 2026: "Build 1", as drawn): in the new look beside Jambo's panel
   the note is written in a sheet over My notes — the note, its title, what it is about, when to remind you — and the
   panel stays as it was. Narrower, the page's own form as before. One writer still (myNoteSave → mineSave). */
function mnSheetOn(){
  return typeof window.newLookOn === 'function' && newLookOn() && typeof window.insFits === 'function' && insFits() && typeof window.lgpOpen === 'function';
}
function mnSheetHitsHtml(f){
  const q = String(f.query || '').toLowerCase().trim();
  if (!q) return '';
  const hits = (state.contracts || []).filter(x => !x.archived && [x.contractNo, x.id, x.name, x.counterparty].join(' ').toLowerCase().includes(q)).slice(0, window.LGP_PAGE || 6);
  return hits.length ? hits.map(x => `<button type="button" class="lgp-tick is-pick" data-mn-ct="${_mnE(x.id)}"><span class="lgp-tl">${_mnE(_mnRef(x))} · ${_mnE(x.name || '')}</span><span class="lgp-stg">${_mnE(_mnCtName(x))}</span></button>`).join('')
    : `<p class="lgp-none">${_mnE(i18t('mn_ct_none'))}</p>`;
}
function mnSheetSay(f){
  const dd = _mnWhenDate(f);
  return dd ? i18t('mn_when_says', { d:_mnDay(dd) }) : f.when === 'pick' ? i18t('mn_when_pick_say') : i18t('mn_when_none_say');
}
function mnSheetOpts(){
  const f = _mn.form || {}, c = _mnContract(f.contractId), ok = !!String(f.body || '').trim();
  const about = c
    ? `<div class="lgp-row"><span class="lgp-k">${_mnE(i18t('mn_f_contract'))}</span><span class="lgp-v"><span class="lgp-in is-read">${_mnE(_mnRef(c))} · ${_mnE(c.name || '')}</span><button type="button" class="lgp-use" data-mns-ct-clear>${_mnE(i18t('mn_ct_change'))}</button></span></div>`
    : `<label class="lgp-row"><span class="lgp-k">${_mnE(i18t('mn_f_contract'))}</span><span class="lgp-v"><input class="lgp-in" type="text" autocomplete="off" id="mn-ct" value="${_mnE(f.query || '')}" placeholder="${_mnE(i18t('mn_f_contract_ph'))}"></span></label><div class="lgp-list" id="mns-hits">${mnSheetHitsHtml(f)}</div>`;
  const chips = MN_WHEN.map(([k, n]) => `<button type="button" class="lgp-chip${f.when === k ? ' is-on' : ''}" data-mn-when="${k}" aria-pressed="${f.when === k}">${_mnE(i18t('mn_when_' + k))}${n ? ' · ' + _mnE(_mnShort(_mnAdd(_mnToday(), n))) : ''}</button>`).join('');
  const when = `<div class="lgp-row is-tall"><span class="lgp-k">${_mnE(i18t('mn_f_remind'))}</span><span class="lgp-v"><span class="lgp-chips">${chips}</span></span></div>`
    + (f.when === 'pick' ? `<label class="lgp-row"><span class="lgp-k">${_mnE(i18t('mn_when_pick'))}</span><span class="lgp-v"><input class="lgp-in" type="date" id="mn-date" min="${_mnAdd(_mnToday(), 1)}" value="${_mnE(f.date || '')}"></span></label>` : '')
    + `<p class="lgp-small" id="mns-say">${_mnE(mnSheetSay(f))}</p>`;
  return { id:'mn-sheet', title:i18t('mn_new_title'), sub:i18t('mn_private'), focus:'#mn-body',
    rows:[{ k:i18t('mn_f_note'), id:'mn-body', type:'area', value:f.body || '', ph:i18t('mn_f_note_ph'), max:4000 },
      { k:i18t('mn_f_title'), id:'mn-title', value:f.title || '', ph:i18t('mn_f_title_ph'), max:120 }],
    html:about + (f.quote ? `<p class="lgp-quote"><q>${_mnE(f.quote)}</q></p>` : '') + when,
    primary:{ label:i18t('mn_save'), attr:`id="mn-save"${ok ? '' : ' disabled'}` },
    onClose:() => { if (_mn.mode !== 'new') _mn.form = null; } };
}
function mnSheetPaint(first){ const o = mnSheetOpts(); return first ? lgpOpen(o) : lgpRepaint(o); }
if (typeof document !== 'undefined' && !document._mnSheetWired){ document._mnSheetWired = true;
  const inSheet = e => e.target && e.target.closest ? e.target.closest('#mn-sheet') : null;
  document.addEventListener('click', e => { if (!inSheet(e) || !_mn.form) return;
    const hit = s => e.target.closest(s); let el;
    if ((el = hit('[data-mn-when]'))){ _mn.form.when = el.getAttribute('data-mn-when'); mnSheetPaint(false);
      if (_mn.form.when === 'pick'){ const d = document.getElementById('mn-date'); if (d && typeof fieldFocus === 'function') fieldFocus(d, { focusVisible:false }); } return; }
    if ((el = hit('[data-mn-ct]'))){ _mn.form.contractId = el.getAttribute('data-mn-ct'); _mn.form.query = ''; mnSheetPaint(false); return; }
    if (hit('[data-mns-ct-clear]')){ _mn.form.contractId = ''; _mn.form.query = ''; mnSheetPaint(false);
      const i = document.getElementById('mn-ct'); if (i && typeof fieldFocus === 'function') fieldFocus(i, { focusVisible:false }); }
  });
  document.addEventListener('input', e => { if (!inSheet(e) || !_mn.form) return;
    const id = e.target.id;
    if (id === 'mn-body'){ _mn.form.body = e.target.value; const b = document.getElementById('mn-save'); if (b) b.disabled = !String(_mn.form.body).trim(); }
    else if (id === 'mn-title') _mn.form.title = e.target.value;
    else if (id === 'mn-ct'){ _mn.form.query = e.target.value; const h = document.getElementById('mns-hits'); if (h) h.innerHTML = mnSheetHitsHtml(_mn.form); }
    else if (id === 'mn-date'){ _mn.form.date = e.target.value; const say = document.getElementById('mns-say'); if (say) say.textContent = mnSheetSay(_mn.form); }
  });
  document.addEventListener('submit', e => { if (!inSheet(e)) return; e.preventDefault();
    if (_mn.form && String(_mn.form.body || '').trim()) Promise.resolve(myNoteSave()).catch(err => globalThis.hatiQuiet?.('views/mynotes:load (2)', err)); });
}
function myNotesOpen(id){
  _mn.mode = 'view'; _mn.sel = id; _mn.filter = 'all'; _mn.ct = ''; _mn.q = ''; _mn.form = null;
  if (typeof lhBoxSet === 'function') lhBoxSet(MN_SEAT, '');
  if (typeof insSelect === 'function') insSelect('mynotes', id);
  if (state.view !== 'mynotes' && typeof setView === 'function') setView('mynotes'); else renderMyNotes();
}
async function myNoteSave(){
  const f = _mn.form; if (!f || !String(f.body || '').trim()) return;
  const reviewBy = _mnWhenDate(f);
  try{
    const it = await mineSave('note', { body:f.body, title:f.title, contractId:f.contractId || '', quote:f.quote || '', clauseId:f.clauseId || '', reviewBy });
    _mn.mode = 'view'; _mn.sel = it.id; _mn.fresh = it.id; _mn.form = null;
    if (document.getElementById('mn-sheet') && typeof closeModal === 'function') closeModal();
    /* written over another page: that page stays as it was (mnSheetAway) */
    if (state.view === 'mynotes'){ if (typeof insSelect === 'function') insSelect('mynotes', it.id); renderMyNotes(); }
    if (typeof toast === 'function') toast(reviewBy ? i18t('mn_saved_on', { d:_mnDay(reviewBy) }) : i18t('mn_saved'), 'ok');
  }catch(e){ if (typeof toast === 'function') toast(String((e && (e.error || e.message)) || i18t('mn_not_saved')), 'err'); }
}
async function myNoteAct(act){
  const n = _mn.sel && typeof mineGet === 'function' ? mineGet(_mn.sel) : null; if (!n) return;
  try{
    if (act === 'reviewed'){ await mineSave('note', { ...n, reviewedAt:new Date().toISOString() }, n.id); if (typeof toast === 'function') toast(i18t('mn_marked'), 'ok'); }
    else if (act === 'unreview'){ await mineSave('note', { ...n, reviewedAt:'', reviewBy:n.reviewBy && n.reviewBy >= _mnToday() ? n.reviewBy : _mnAdd(_mnToday(), 1) }, n.id); }
    else if (act === 'snooze'){ const d = _mnAdd(n.reviewBy && n.reviewBy > _mnToday() ? n.reviewBy : _mnToday(), 7);
      await mineSave('note', { ...n, reviewBy:d }, n.id); if (typeof toast === 'function') toast(i18t('mn_snoozed', { d:_mnDay(d) }), 'ok'); }
    else if (act === 'delete'){
      const ok = typeof confirmDialog === 'function' ? await confirmDialog({ title:i18t('mn_delete_q'), message:i18t('mn_delete_msg'), confirmLabel:i18t('mn_delete'), danger:true }) : true;
      if (!ok) return;
      await mineDelete(n.id); _mn.sel = null; if (typeof toast === 'function') toast(i18t('mn_deleted'), 'ok'); }
    else if (act === 'open'){ if (n.contractId && typeof openWorkspace === 'function') openWorkspace(n.contractId); return; }
    /* THE PASSAGE ON THE PAPER (P-27): the contract opens as "Open" opens it, then the note's clause is gone to on the
       paper by the walk's own door (igPaperGoClause, else rlJumpToClause) — asked a few times, bounded, never pressed */
    else if (act === 'passage'){
      if (!n.contractId || typeof openWorkspace !== 'function') return;
      openWorkspace(n.contractId);
      const cid = String(n.clauseId || ''); if (!cid) return;
      let k = 0; const go = () => { let hit = null;
        try { hit = typeof window.igPaperGoClause === 'function' ? window.igPaperGoClause(cid) : null; } catch (_){ globalThis.hatiQuiet?.('views/mynotes:go', _); hit = null; }
        if (!hit && ++k < 12) setTimeout(go, 250); };
      setTimeout(go, 250); return; }
    renderMyNotes();
  }catch(e){ if (typeof toast === 'function') toast(String((e && (e.error || e.message)) || i18t('mn_not_saved')), 'err'); }
}
function myNotesWire(){
  if (document._mnWired) return;
  document._mnWired = true;
  document.addEventListener('click', e => {
    if (state.view !== 'mynotes') return;
    const t = e.target && e.target.closest ? e.target : null; if (!t || !t.closest('#mn-page')) return;
    const hit = s => t.closest(s); let el;
    /* a note being written is kept: + New note brings its form back (after
       ‹ Jambo put his own words in the panel) rather than starting it again */
    if ((el = hit('#mn-new'))){ if (_mn.mode === 'new' && _mn.form){ if (typeof insSelect === 'function') insSelect('mynotes', 'new'); renderMyNotes(); return; } myNotesNew(); return; }
    if ((el = hit('#mn-cancel'))){ _mn.mode = 'view'; _mn.form = null; renderMyNotes(); return; }
    if ((el = hit('#mn-save'))){ if (!el.disabled) Promise.resolve(myNoteSave()).catch(err => globalThis.hatiQuiet?.('views/mynotes:myNotesWire (1)', err)); return; }
    if ((el = hit('[data-mn-when]'))){ _mn.form.when = el.getAttribute('data-mn-when'); renderMyNotes(); if (_mn.form.when === 'pick'){ const d = document.getElementById('mn-date'); if (d) d.focus(); } return; }
    if ((el = hit('[data-mn-ct]'))){ _mn.form.contractId = el.getAttribute('data-mn-ct'); _mn.form.listOpen = false; renderMyNotes(); return; }
    if ((el = hit('[data-mn-act="ct-clear"]'))){ _mn.form.contractId = ''; _mn.form.query = ''; _mn.form.listOpen = true; renderMyNotes(); const i = document.getElementById('mn-ct'); if (i) i.focus(); return; }
    if ((el = hit('#mn-ct'))){ if (_mn.form && !_mn.form.listOpen){ _mn.form.listOpen = true; renderMyNotes(); } return; }
    if ((el = hit('[data-mn-act]'))){
      /* a row's own act (shown on the row under the pointer) acts on ITS note: that row is chosen first */
      const r = el.closest('[data-mn-row]'), rid = r && r.getAttribute('data-mn-row');
      if (rid && String(rid) !== String(_mn.sel)){ _mn.mode = 'view'; _mn.form = null; _mn.sel = rid; _mn.fresh = null; if (typeof insSelect === 'function') insSelect('mynotes', rid); }
      Promise.resolve(myNoteAct(el.getAttribute('data-mn-act'))).catch(err => globalThis.hatiQuiet?.('views/mynotes:myNotesWire (2)', err)); return; }
    if ((el = hit('[data-mn-row]'))){
      if (_mn.mode === 'new' && _mn.form && String(_mn.form.body || '').trim()){ if (typeof toast === 'function') toast(i18t('mn_finish_first'), 'warn'); return; }
      /* the row already chosen, pressed again (a double press): nothing changes, nothing is drawn again (the glitch audit, 24 Oct 2026) */
      if (_mn.mode === 'view' && !_mn.form && String(_mn.sel) === String(el.getAttribute('data-mn-row'))) return;
      _mn.mode = 'view'; _mn.form = null; _mn.sel = el.getAttribute('data-mn-row'); _mn.fresh = null;
      if (typeof insSelect === 'function') insSelect('mynotes', _mn.sel);
      renderMyNotes(); return; }
    if (_mn.form && _mn.form.listOpen && !hit('.mn-picker')){ _mn.form.listOpen = false; renderMyNotes(); }
  });
  /* the tabs, the box and the Contract chip are the list head's own presses
     (js/views/listhead.js): each ends in mnHeadReg's writers above */
  document.addEventListener('input', e => {
    if (state.view !== 'mynotes') return;
    if (!_mn.form) return;
    const id = e.target && e.target.id;
    if (id === 'mn-body'){ const had = !!String(_mn.form.body || '').trim(); _mn.form.body = e.target.value; if (had !== !!_mn.form.body.trim()) renderMyNotes(); }
    else if (id === 'mn-title') _mn.form.title = e.target.value;
    else if (id === 'mn-ct'){ _mn.form.query = e.target.value; _mn.form.listOpen = true; renderMyNotes(); }
    else if (id === 'mn-date'){ _mn.form.date = e.target.value; renderMyNotes(); }
  });
  document.addEventListener('keydown', e => {
    if (state.view !== 'mynotes') return;
    if (e.key === 'Escape' && _mn.form && _mn.form.listOpen){ _mn.form.listOpen = false; renderMyNotes(); return; }
    const row = e.target && e.target.closest ? e.target.closest('[data-mn-row]') : null;
    if (row && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); row.click(); }
    /* the arrows walk the rows, as on every list beside Jambo's panel */
    if (row && (e.key === 'ArrowDown' || e.key === 'ArrowUp')){
      const to = e.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling;
      if (to && to.hasAttribute('data-mn-row')){ e.preventDefault(); to.click(); const again = document.querySelector(`[data-mn-row="${CSS.escape(to.getAttribute('data-mn-row'))}"]`); if (again) again.focus({ preventScroll:false }); }
    }
  });
}
/* THE RAIL'S COUNT follows the store (mineChanged → here). */
function paintMyNotesCount(){
  if (typeof updateSidebarCounts === 'function'){ try{ if (typeof navCountsClear === 'function') navCountsClear(); updateSidebarCounts(); }catch(_){ globalThis.hatiQuiet?.('views/mynotes:paintMyNotesCount', _);} }
}
function myNotesCss(){ return `
  .mn-page{min-height:0}
  /* THE HEAD CARD (round 20's title row, Part 8's rows under it): the page's
     name, its count and the private line, + New note at the end; then the
     list head's box, tabs and chips (js/views/listhead.js, index.html) */
  .mn-ins .sap-band{padding-top:var(--page-pad-t);display:flex;flex-direction:column;gap:var(--s-2)}
  .mn-head2{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--s-3);flex-wrap:wrap}
  .mn-hl{display:flex;align-items:baseline;gap:6px 10px;flex-wrap:wrap;min-width:0}
  .mn-t1{margin:0;font-family:var(--font-title);font-size:20px;font-weight:var(--w-title-serif);letter-spacing:-.01em;line-height:1.2;color:var(--color-text)}
  .mn-hn{color:var(--color-neutral-600);font-variant-numeric:tabular-nums}
  .mn-hs{display:inline-flex;align-items:center;gap:5px;font-size:var(--t-meta);color:var(--color-neutral-600)}
  .mn-lock{width:12px;height:12px;flex:none}
  .mn-ins.is-narrow .ins-body{grid-template-columns:minmax(0,1fr)}
  .mn-ins.is-narrow .mn-card2{min-height:0}
  .mn-split{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 380px}
  .mn-wrap{min-width:0;overflow:auto}
  /* "No notes yet." stands clear of its card's top, as every empty list's words do (the detail round, 25 Oct 2026: it sat 1px under the edge) */
  .mn-wrap > .hati-empty{padding:24px 16px}
  .mn-side{border-left:1px solid var(--color-divider);padding:var(--s-4);overflow:auto;display:flex;flex-direction:column;gap:10px;min-width:0}
  .mn-side.mn-side-panel{border-left:0;padding:0;overflow:visible;gap:0}
  @media (max-width:1039px){ .mn-split{grid-template-columns:minmax(0,1fr)} .mn-side{border-left:0;border-top:1px solid var(--color-divider)} }
  /* THE LIST: the lists' own table, a row a line, the review as a pill */
  .mn-t tbody tr{cursor:pointer}
  /* a row a line, as drawn: a note's title, its contract, its review day */
  .ins-lt.mn-t tbody td{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;height:37px}
  .mn-t tbody tr:hover td{background:var(--surface-2, var(--color-neutral-50))}
  .mn-t tbody tr.is-sel td{background:color-mix(in srgb,var(--color-accent) 8%,transparent)}
  .mn-t tbody tr.is-sel td:first-child{box-shadow:inset 2px 0 0 var(--accent-solid)}
  .mn-t tr.is-fresh td{animation:mnFresh 1.6s ease-out}
  @keyframes mnFresh{from{background:var(--st-green-bg)}to{background:transparent}}
  @media (prefers-reduced-motion:reduce){ .mn-t tr.is-fresh td{animation:none} }
  .mn-t td.t{color:var(--color-text)}
  .mn-t .cp,.mn-t td.w{color:var(--color-neutral-600)}
  .mn-t tr:focus{outline:none}
  .mn-t tr:focus-visible td{box-shadow:inset 0 2px 0 var(--focus-color),inset 0 -2px 0 var(--focus-color)}
  .mn-pill{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:var(--w-label);white-space:nowrap;border:1px solid transparent}
  .mn-pill.is-late{background:var(--st-ruby-bg);color:var(--st-ruby-fg)}
  .mn-pill.is-today{background:var(--st-amber-bg);color:var(--st-amber-fg)}
  .mn-pill.is-later{background:var(--color-surface);border-color:var(--color-divider);color:var(--color-neutral-600,var(--color-text))}
  /* on the chosen row's tint a grey pill keeps an edge, so it still reads */
  .ins-lt tbody tr.is-sel .mn-pill.is-none{box-shadow:inset 0 0 0 1px var(--color-divider)}
  .mn-pill.is-none{background:var(--st-gray-bg);color:var(--st-gray-fg)}
  .mn-pill.is-done{background:var(--st-green-bg);color:var(--st-green-fg)}
  /* THE NOTE IN JAMBO'S PANEL (and the card's side, narrower) */
  .mn-eb{display:inline-flex;align-items:center;gap:5px}
  .mn-ref-chip{display:inline-flex;align-items:center;height:20px;padding:0 8px;border-radius:999px;background:var(--color-accent-50);color:var(--accent-ink);
    font-family:var(--font-ref, var(--font-code));font-size:var(--t-label);white-space:nowrap}
  .mn-note{padding:12px 16px 4px;display:flex;flex-direction:column;gap:10px}
  .mn-side:not(.mn-side-panel) .mn-note{padding:0}
  .mn-rows{border-bottom:0}
  .mn-foot2{padding:8px 16px 16px;display:flex;flex-direction:column;align-items:flex-start;gap:10px}
  .mn-side:not(.mn-side-panel) .mn-foot2{padding:0}
  .mn-h{margin:0;font-size:var(--t-h3, 16px);font-weight:var(--w-strong)}
  .mn-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:var(--t-label);color:var(--color-neutral-600)}
  .mn-q{display:block;font-style:italic;font-size:var(--t-meta);border-left:2px solid var(--color-accent-600);padding-left:8px;color:var(--color-neutral-700,var(--color-text))}
  .mn-body{margin:0;font-size:var(--t-body);line-height:1.6;white-space:pre-wrap;color:var(--color-text)}
  .mn-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .mn-acts .g{flex:1}
  .mn-del{color:var(--st-ruby-fg);border-color:var(--st-ruby-line, var(--st-ruby-fg))}
  .mn-del:hover{background:var(--st-ruby-bg)}
  [data-mn-undo]{background:var(--st-amber-bg);border-color:var(--st-amber-line);color:var(--st-amber-fg)}
  .mn-priv{display:flex;align-items:flex-start;gap:6px;margin:0;font-size:var(--t-label);font-weight:400;color:var(--color-neutral-600);line-height:1.45}
  .mn-priv .mn-lock{margin-top:2px}
  .mn-side-empty,.mn-hint{margin:0;font-size:var(--t-label);font-weight:400;color:var(--color-neutral-600)}
  .mn-form{display:flex;flex-direction:column;gap:12px}
  .mn-form.is-panel{padding:14px 16px}
  .mn-form label,.mn-lab{display:flex;flex-direction:column;gap:4px;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700,var(--color-text))}
  .mn-form label .mn-hint{display:inline}
  .mn-form textarea,.mn-form input[type=text],.mn-form input[type=date]{font:inherit;font-size:var(--t-body);font-weight:400;padding:7px 9px;border:1px solid var(--color-divider);border-radius:var(--radius);background:var(--color-surface);color:var(--color-text);width:100%}
  .mn-form textarea{resize:vertical;min-height:110px;line-height:1.5}
  .mn-form textarea:focus,.mn-form input:focus{outline:none;border-color:var(--color-accent-600);box-shadow:0 0 0 1px var(--color-accent-600)}
  .mn-field{display:flex;flex-direction:column;gap:4px}
  .mn-picker{position:relative}
  .mn-list{position:absolute;left:0;right:0;top:100%;margin-top:2px;background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius);box-shadow:0 10px 24px rgba(0,0,0,.14);z-index:5;max-height:240px;overflow:auto}
  .mn-list button{display:grid;grid-template-columns:auto minmax(0,1fr);gap:1px 8px;width:100%;text-align:left;border:0;background:none;padding:7px 9px;font:inherit;font-size:var(--t-meta);color:var(--color-text);cursor:pointer}
  .mn-list button:hover,.mn-list button:focus-visible{background:var(--color-accent-50);outline:none}
  .mn-list .r{font-family:var(--font-ref, var(--font-code));font-size:var(--t-label)}
  .mn-chosen{display:flex;align-items:center;gap:8px;padding:6px 9px;border:1px solid var(--color-accent-100);background:var(--color-accent-50);border-radius:var(--radius);font-size:var(--t-meta)}
  .mn-chosen button{margin-left:auto;border:0;background:none;color:var(--color-neutral-600);cursor:pointer;font:inherit;font-size:16px}
  .mn-when{display:flex;flex-wrap:wrap;gap:6px}
  .mn-when button{height:var(--ctl-h-sm);padding:0 10px;border:1px solid var(--color-divider);border-radius:999px;background:var(--color-surface);color:var(--color-neutral-700,var(--color-text));font:inherit;font-size:var(--t-label);font-weight:var(--w-label);cursor:pointer}
  .mn-when button[aria-pressed="true"]{background:var(--accent-fill);border-color:var(--accent-fill);color:#fff}
  .mn-when button:focus-visible{outline:2px solid var(--color-accent-600);outline-offset:2px}
`; }

Object.assign(window, { mnSheetAway, mnnStatusOf, mnnWhen, mnnSecOf, mnnActOf, mnnRowHtml, mnPlace, mnPlacePut, renderMyNotes, myNotesNew, myNotesOpen, myNoteState, myNotesShown, paintMyNotesCount, mnSheetOn, mnSheetOpts, mnSheetPaint });
