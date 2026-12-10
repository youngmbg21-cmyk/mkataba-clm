/* ============================================================
   HOME (THE COUNTER) AND THE BAR'S RECENT (owner picked "Front desk", with
   Jambo's work first in line, 17 Oct 2026; "The SAP way" and the name Home,
   18 Oct 2026. The code keeps the name counter: the view, its ids, cn-*)
   ============================================================
   HOME is the first screen after signing in on a computer: Jambo's
   face, one box, a few chips, and the work that is yours. It keeps nothing
   of its own and files nothing — every row reads a list the house already
   keeps and its button is the door that already does the act:
     · Jambo's work first: his prepared work (hbAgentsData), opening its card
       on the Board (hbOpenAgent);
     · then each contract's owed item, the Board's own reading (hbNeedsList,
       needsYouOf), each pressed through its own door (hbNeedsPress);
     · then, for an admin, ONE row onto Settings' own list (stNeedsAll) —
       pointed to, never copied.
   THE BOX is Jambo's one word table: a place (caReadPlace → caGo) opens on
   the desk; anything else is asked of Jambo beside the page (intelAsk on
   Home), so there is one brain for every box. Typing never acts.

   HOME, RECENT AND BACK take the left menu's place on a computer (the owner
   picked "The SAP way" and the name Home, 18 Oct 2026; it reverses "Desk
   tabs"): no row above the page. The bar reads ‹ · Ha · the page's name ▾;
   the name opens Recent (Home, then the last six pages, newest first, × on
   each), ‹ goes back one page and the Ha mark is Home. Kept per person in
   this browser under their own key. The phone keeps its own screens and
   draws none of it.
   ============================================================ */

const _cnE = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _cnT = (k, v) => (typeof i18t === 'function') ? i18t(k, v) : k;
const _cnTn = (k, n, v) => (typeof i18tn === 'function') ? i18tn(k, n, v) : k;

/* The Counter and the tabs are the computer's; below 768 the phone draws its own. */
function deskShellOn(){
  try { return !(typeof window.mPhone === 'function' && window.mPhone()); } catch (_){ globalThis.hatiQuiet?.('views/counter:deskShellOn', _); return true; }
}

/* ---------------- HOME, RECENT AND BACK, IN THE TOP BAR ----------------
   THE SAP WAY (the owner picked it, and the name Home, 18 Oct 2026; reverses
   "Desk tabs"): no row of tabs above the page. The bar's left reads
   ‹ · Ha · the page's name ▾ — ‹ goes back one page, the Ha mark is Home,
   and the page's name opens Recent: Home first, then your last six pages,
   newest first, each with × to take it off now; the seventh page drops the
   oldest. Present this page is Recent's last row on Home's faces. Kept per
   person in this browser under their own key; the trail ‹ walks is this
   sitting's. Pressed again, Esc, or a press outside closes the menu. */
const DK_KEY = 'hati.v1.deskTabs';
const DK_RECENT = 6;   // pages Recent keeps; the seventh drops the oldest
let _dkMenuOpen = false;
function dkWho(){ const me = (typeof currentUser === 'function') ? currentUser() : null; return String((me && me.id) || 'me'); }
function dkAll(){ try { const v = JSON.parse(localStorage.getItem(DK_KEY) || '{}'); return (v && typeof v === 'object') ? v : {}; } catch (_){ globalThis.hatiQuiet?.('views/counter:dkAll', _); return {}; } }
function dkTabs(){ const t = dkAll()[dkWho()]; return Array.isArray(t) ? t.filter(x => x && typeof x.k === 'string') : []; }
function dkSave(L){
  try {
    const all = dkAll();
    all[dkWho()] = L.slice().sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, DK_RECENT);
    localStorage.setItem(DK_KEY, JSON.stringify(all));
  } catch (_){ globalThis.hatiQuiet?.('views/counter:dkSave', _);}
}
/* Which page the reader is on: a face of Home, a contract on Home's paper,
   or any other page. Home itself is never a Recent row (it is the first). */
const DK_HOME_FACE = { board: 'home:board', calendar: 'home:calendar', explorer: 'home:explorer' };
/* THE BOARD IS HOME (owner, 10 Nov 2026: "Home page should be removed / deleted"): the trail's and Recent's 'home' is the
   Board's face, and the HaTi mark and Recent's first row go there (deskGoCounter keeps its name for its callers) */
const DK_HOME_KEY = 'home:board';
function dkHomeHere(){ try { return deskKeyNow() === DK_HOME_KEY; } catch (_){ globalThis.hatiQuiet?.('views/counter:dkHomeHere', _); return false; } }
/* THE SEND SCREEN AS A PAGE IS IN FRONT (round 11's gaps, 18 Oct 2026: the
   drawing's desk tab "Send · MK-0382"; since the SAP way's bar it is the
   page's name in the bar): named while it is open, never kept in Recent nor
   on the trail ‹ walks — it goes when the screen goes, and ‹ is the paper */
const DK_SEND = 'send:';
function dkSendNow(){ try { const id = (typeof window.pdSendFor === 'function') ? window.pdSendFor() : null; return id ? DK_SEND + id : null; } catch (_){ globalThis.hatiQuiet?.('views/counter:dkSendNow', _); return null; } }
/* a press on another page, or Home, puts the send screen away first — but
   not the paper the waiting letter stands over: going to it is not leaving */
function dkSendWaiting(){ try { return typeof window.pdSendIsWaiting === 'function' && !!window.pdSendIsWaiting(); } catch (_){ globalThis.hatiQuiet?.('views/counter:dkSendWaiting', _); return false; } }
function dkLeaveSend(k){
  const now = dkSendNow(); if (!now || k === now) return;
  if (dkSendWaiting() && k === 'c:' + now.slice(DK_SEND.length)) return;
  if (typeof closeModal === 'function') try { closeModal(); } catch (_){ globalThis.hatiQuiet?.('views/counter:dkLeaveSend', _);}
}
/* the same, through the screen's own guard (a typed note asks first, 22 Oct 2026): true while that question
   is up, and `go` runs once the screen has closed */
function dkLeaveSendThen(k, go){
  const now = dkSendNow(); if (!now || k === now) return false;
  if (dkSendWaiting() && k === 'c:' + now.slice(DK_SEND.length)) return false;
  if (typeof window.closeModalGuarded !== 'function'){ dkLeaveSend(k); return false; }
  Promise.resolve(window.closeModalGuarded()).then(ok => { if (ok !== false && !dkSendNow()) go(); }).catch(err => globalThis.hatiQuiet?.('views/counter:dkLeaveSendThen', err));
  return true;
}
/* A PAGE IN FRONT GOES BEFORE THE BAR MOVES (owner, 20 Oct 2026: New agreement
   stayed up over Home when the HA mark was pressed, Jambo's panel gone from
   beside it): Home and a Recent row first put away a page standing in front
   (not the send screen, which dkLeaveSend keeps), through its own guard — a
   page with something typed asks first, and staying keeps the reader there */
function dkPageUp(){ return typeof document !== 'undefined' && !dkSendNow() && !!document.querySelector('#modal-root [data-dlg-page], #modal-under [data-dlg-page]'); }
function dkLeavePageThen(go){
  if (!dkPageUp() || typeof window.closeModalGuarded !== 'function') return false;
  Promise.resolve(window.closeModalGuarded()).then(ok => { if (ok !== false && !dkPageUp()) go(); }).catch(err => globalThis.hatiQuiet?.('views/counter:dkLeavePageThen', err));
  return true;
}
function deskKeyNow(){
  if (typeof state === 'undefined' || !state || !state.view) return null;
  const v = state.view;
  /* the letter in front names the page; while it waits (Go to clause N) the
     paper is in front and the letter is Recent's first row */
  /* THE BAR NAMES THE PAGE YOU ARE ON (Round 2, owner's yes 24 Oct 2026): the letter names it only while it
     stands in front, on the paper's face; gone to the Calendar, Explorer or a contract's History, the bar
     says that page, never "Send" (the letter still waits, Recent's first row) */
  if (v === 'dashboard'){ const sk = dkSendNow(); const onPaper = (typeof hbFace !== 'function') || hbFace() === 'paper';
    if (sk && !dkSendWaiting() && onPaper) return sk; }
  if (v === 'dashboard'){
    const f = (typeof hbFace === 'function') ? hbFace() : 'board';
    if (f === 'paper'){ const c = (typeof pdContract === 'function') ? pdContract() : null; return c ? 'c:' + c.id : 'home:contracts'; }
    return DK_HOME_FACE[f] || 'home:board';
  }
  if (v === 'workspace' || v === 'doc') return state.activeId ? 'c:' + state.activeId : null;
  return 'v:' + v;
}
/* B-6 (owner, 29 Nov 2026: "make Back reopen the Duties page"): A PAGE STANDING OVER A CONTRACT IS A STEP OF ITS OWN —
   Duties, Key terms, History, Where the deal stands. The trail (and the browser's history) notes 'm:<its key>' while it
   stands; Back reopens it over its contract by its own door. deskKeyNow stays the contract's (the middle page belongs to
   it: pdMidStale, Recent) */
const DK_MID_OPEN = { obs: id => (typeof window.dutiesOpen === 'function' && typeof getContract === 'function' && getContract(id)) ? window.dutiesOpen(getContract(id)) : false,
  kt: id => typeof window.pdKtMid === 'function' ? window.pdKtMid(id) : false,
  hist: id => typeof window.pd2HistOpen === 'function' ? window.pd2HistOpen(id) : false,
  where: id => typeof window.pd2StandsOpen === 'function' ? window.pd2StandsOpen(id) : false };
const DK_MID_WORD = { obs: 'dtp_title', kt: 'og_kt_title', hist: 'tab_history', where: 'ds_eyebrow' };
const DK_MID_TRIES = 30;
function dkMidSplit(k){ const m = String(k || '').match(/^m:([a-z]+):(.+)$/); return m && DK_MID_OPEN[m[1]] ? { kind: m[1], id: m[2] } : null; }
function deskTrailKeyNow(k){
  if (k === undefined) k = deskKeyNow();
  if (!k || !String(k).startsWith('c:') || typeof window === 'undefined' || typeof window.pdMidKeyNow !== 'function') return k;
  const mk = window.pdMidKeyNow(), s = dkMidSplit('m:' + mk);
  return (s && 'c:' + s.id === k) ? 'm:' + mk : k;
}
/* the trail as it stands, read only (the checks read it) */
function dkTrailNow(){ return _dkTrail.slice(); }
function dkTrailDropMid(k){
  if (!k || _dkTrail[_dkTrail.length - 1] !== k) return;
  _dkTrail.pop(); dkHistSync(); deskBarPaint();
}
function dkMidReopen(k){
  const s = dkMidSplit(k); if (!s) return false;
  const want = s.kind + ':' + s.id;
  if (typeof window.pdMidKeyNow === 'function' && window.pdMidKeyNow() === want) return true;
  if (typeof getContract === 'function' && !getContract(s.id)) return false;
  /* the contract's paper first (from Settings or a list it has to arrive), then the page over it by its own door;
     reopened by Back, its way back is the trail's, never the page it was first opened from (both bounded) */
  const onPaper = () => { try { const pc = typeof window.pdContract === 'function' ? window.pdContract() : null;
    return !!(pc && String(pc.id) === s.id && typeof window.pdOnPaper === 'function' && window.pdOnPaper()); } catch (_){ globalThis.hatiQuiet?.('views/counter:onPaper', _); return false; } };
  let n = 0, opened = false;
  const step = () => {
    if (!opened){
      if (!onPaper()){ if (++n < DK_MID_TRIES){ setTimeout(step, 100); return; } }
      opened = true; n = 0;
      try { DK_MID_OPEN[s.kind](s.id); } catch (_){ globalThis.hatiQuiet?.('views/counter:step (1)', _);}
    }
    if (typeof window.pdMidKeyNow === 'function' && window.pdMidKeyNow() === want){ if (typeof window.pdMidFromClear === 'function') window.pdMidFromClear(); return; }
    if (++n < DK_MID_TRIES) setTimeout(step, 100);
  };
  if (!onPaper() && typeof window.pdOpenOnHome === 'function') try { window.pdOpenOnHome(s.id, 'copilot'); } catch (_){ globalThis.hatiQuiet?.('views/counter:dkMidReopen', _);}
  step();
  return true;
}
/* A page's name, read when it is drawn, so it follows the reader's language. */
const DK_VIEW_WORD = { redline: 'nav_negotiations', customers: 'nav_customers', approvals: 'nav_approvals', obligations: 'nav_obligations',
  mynotes: 'nav_mynotes', reads: 'nav_reads', intel: 'nav_insights', jambo: 'nav_jambo', templates: 'nav_tpl_std', playbook: 'ld_page', migration: 'nav_import',
  intake: 'nav_intake', directory: 'nav_directory', team: 'nav_settings_rules', brain: 'nav_brain', register: 'nav_contracts', handbook: 'nav_handbook' };
function deskTabLabel(k){
  k = String(k || '');
  /* 'home' is the Board since Home was deleted (10 Nov 2026) */
  if (k === 'home') return _cnT('hb_face_board');
  { const s = dkMidSplit(k); if (s){ const cl = deskTabLabel('c:' + s.id); return cl ? cl + ' › ' + _cnT(DK_MID_WORD[s.kind]) : ''; } }
  if (k.startsWith(DK_SEND)){
    const c = (typeof getContract === 'function') ? getContract(k.slice(DK_SEND.length)) : null; if (!c) return '';
    return _cnT('dk_send_tab', { ref: (typeof contractRef === 'function') ? contractRef(c) : c.id });
  }
  if (k.startsWith('home:')){ const f = k.slice(5); return f === 'contracts' ? _cnT('nav_contracts') : _cnT('hb_face_' + f); }
  if (k.startsWith('c:')){
    const c = (typeof getContract === 'function') ? getContract(k.slice(2)) : null; if (!c) return '';
    const ref = (typeof contractRef === 'function') ? contractRef(c) : c.id;
    const who = String(c.counterparty || c.name || '').trim();
    return who ? who + ' · ' + ref : String(ref);
  }
  if (k.startsWith('v:')){
    const v = k.slice(2); if (DK_VIEW_WORD[v]) return _cnT(DK_VIEW_WORD[v]);
    try { return (typeof shellTitleFor === 'function' && shellTitleFor(v)) || ''; } catch (_){ globalThis.hatiQuiet?.('views/counter:deskTabLabel', _); return ''; }
  }
  return '';
}
/* the page in front, as the bar names it: Home on Home */
function deskPageName(){
  /* THE ONE SHEET IS A PAGE OF ITS OWN WHILE IT IS UP (the gaps, round 4,
     after the SAP bar, 18 Oct 2026): the bar names it "New agreement" */
  if (deskSheetUp()) return _cnT('na_title');
  /* THE BUILDER IS ITS OWN PAGE (round 21 draws its tab "Builder"; lane D,
     19 Oct 2026): it paints over the page it was opened from without a view
     of its own, so the bar asks it before the page underneath */
  /* A TEMPLATE'S OWN PAGE IS OUR PAPER'S (owner, 25 Oct 2026): it paints
     without a view of its own, so the bar asks it too — it said "Builder" */
  if (typeof document !== 'undefined' && document.getElementById('tpl-dt')) return _cnT('nav_tpl_std');
  if (typeof window !== 'undefined' && typeof window.tbOnScreen === 'function' && window.tbOnScreen()) return _cnT('tb_jl_word');
  const k = deskKeyNow();
  if (!k) return '';
  return deskTabLabel(k);
}
/* THE TRAIL ‹ WALKS: this sitting's pages, oldest first ('home' is Home).
   Back goes to the page before this one and leaves the later ones behind,
   as a browser's back does. */
const DK_TRAIL_MAX = 50;
let _dkTrail = [];
let _dkLand = null;   // { k, back }: the page last arrived on and the panel face it came with
function dkTrailNote(k){
  if (!k || _dkTrail[_dkTrail.length - 1] === k) return;
  _dkTrail.push(k); if (_dkTrail.length > DK_TRAIL_MAX) _dkTrail.shift();
  dkHistPush(k);
}
/* ---- THE BROWSER'S BACK IS HaTi'S BACK (owner, 28 Nov 2026: one history) ----
   Every page the trail notes is a step in the browser's own history too (same address, nothing reloads), so the
   browser's Back button, a mouse's back button and a swipe walk HaTi's trail through deskGoBack — before this they left
   HaTi altogether. A step that stays on the page (a pop-up closed, the sheet's own way out, the panel's step) puts the
   browser's place back; at the first page nothing is held, so the next Back leaves HaTi as a browser's does. */
function dkHistPush(k){
  try {
    if (typeof history === 'undefined' || typeof history.pushState !== 'function') return;
    const st = history.state;
    if (st && st.hati === k && st.n === _dkTrail.length) return;
    history.pushState({ hati: k, n: _dkTrail.length }, '');
  } catch (_){ globalThis.hatiQuiet?.('views/counter:dkHistPush', _);}
}
/* the bar's ‹ walked the trail back: the browser's place follows, so its Back is never a dead press */
let _dkHistQuiet = false;
function dkHistSync(){
  try {
    const st = typeof history !== 'undefined' ? history.state : null;
    if (!st || !st.hati) return;
    const d = _dkTrail.length - (Number(st.n) || 0);
    if (d < 0 && typeof history.go === 'function'){ _dkHistQuiet = true; history.go(d); }
  } catch (_){ globalThis.hatiQuiet?.('views/counter:dkHistSync', _);}
}
function dkHistPop(e){
  if (_dkHistQuiet){ _dkHistQuiet = false; return; }
  if (!deskShellOn()) return;
  const st = e && e.state;
  /* A NEW ADDRESS IS NOT A BACK PRESS (green-up, 30 Nov 2026): a link's fragment arriving in an open tab (#home&go=…,
     #contract=…) is a new history entry with no state of ours, and was read as "Back" — the page walked to the one
     before. It is the link's own door instead (openFromHash), which acts only on the words it knows. */
  if (!(st && st.hati) && typeof location !== 'undefined' && String(location.hash || '').length > 1){
    /* After the current task (green-up, 30 Nov 2026): a caller that set the hash and opens it itself (the page's
       own links, the checks) acts first and clears it; only a fragment still standing is opened here — one door, once. */
    setTimeout(() => {
      try { if (String(location.hash || '').length > 1 && typeof window.openFromHash === 'function') window.openFromHash(); } catch (_){ globalThis.hatiQuiet?.('views/counter:dkHistPop (1)', _);}
    }, 0);
    return;
  }
  const n = (st && st.hati) ? Number(st.n) || 0 : 0;
  if (n >= _dkTrail.length) return;
  const before = _dkTrail.length, last = _dkTrail[_dkTrail.length - 1];
  let went = false; try { went = !!deskGoBack(); } catch (_){ globalThis.hatiQuiet?.('views/counter:dkHistPop (2)', _); went = false; }
  if (!went) return;
  setTimeout(() => { if (_dkTrail.length >= before && _dkTrail[_dkTrail.length - 1] === last){ try { history.pushState({ hati: last, n: _dkTrail.length }, ''); } catch (_){ globalThis.hatiQuiet?.('views/counter:dkHistPop (3)', _);} } }, DK_SETTLE_MS + 60);
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('popstate', dkHistPop);
function deskBackTarget(){
  const now = deskTrailKeyNow() || 'home';
  for (let i = _dkTrail.length - 1; i >= 0; i--){
    const k = _dkTrail[i]; if (k === now) continue;
    if (k === 'home' || deskTabLabel(k)) return { k, i };
  }
  return null;
}
/* ONE TRAIL (owner, 19 Oct 2026): the bar's ‹ is one step up first — the
   clause editor opened from a Redlines row (‹ Redlines, ceRowBack), else the
   step of Jambo's panel (pdTrailBack) — then the pages walked */
function deskStepBack(press){
  const w = typeof window !== 'undefined' ? window : {};
  if (typeof w.clauseEditorOpen === 'function' && w.clauseEditorOpen()){
    if (typeof w.ceTrailOn === 'function' && w.ceTrailOn() && typeof w.ceRowBack === 'function'){ if (press) w.ceRowBack(); return true; }
    return false;
  }
  if (typeof w.pdTrail === 'function' && w.pdTrail()){
    /* A FACE THAT CAME WITH THE PAGE IS NOT A STEP (the glitch audit, 24 Oct
       2026: a contract opened from Approvals landed on Before you sign, and
       the first ‹ only turned the panel back to the Dossier — "I press twice
       to go back"). The face the door opened is part of the page it opened:
       ‹ goes back to the page before. A face the reader opened here is still
       one step up (One trail, 19 Oct 2026); the panel's own back and Esc are
       unchanged. */
    const t = w.pdTrail();
    if (_dkLand && t && _dkLand.k === deskTrailKeyNow() && _dkLand.back === t.back && deskBackTarget()) return false;
    if (press) w.pdTrailBack(); return true; }
  /* JAMBO AS A TAB YOU FLIP TO (owner, 19 Oct 2026): a conversation beside a
     list, Import, Settings or the Calendar is one step up from its landing */
  if (typeof w.jamboTalkUp === 'function' && w.jamboTalkUp()){ if (press) w.jamboTalkBack(); return true; }
  return false;
}
function deskGoBack(){
  /* Back is never an arrival (Jambo's panels arrive rarely, owner 15 Nov 2026) */
  if (typeof window.jovArriveQuiet === 'function') jovArriveQuiet(2000);
  /* A POP-UP OVER A PAGE (layers, 28 Nov 2026): ‹ closes the pop-up and the page it was opened from stands again */
  if (typeof window.modalLayered === 'function' && window.modalLayered() && typeof window.closeModalGuarded === 'function'){ window.closeModalGuarded(); return true; }
  /* while the one sheet is up, ‹ is its way out: asked first, as Cancel asks,
     then back to the page the reader asked from (naSheetBack → deskSheetBackTo).
     The sheet is the page in front, so it goes before a step of the panel
     beside it — the sentence that drafted it stands in Jambo's conversation
     there (19 Oct 2026, one-sheet-as-drawn 7a) */
  if (deskSheetUp() && typeof window.naSheetBack === 'function'){ window.naSheetBack(); return true; }
  /* THE TEMPLATE BUILDER'S WAY OUT IS ‹ (#762: its own back button is the old look's): it leaves through the builder's
     own leave (tbLeave — asks first if anything is unsaved) and lands on the template's page */
  if (deskBuilderUp()){ window.tbLeave(); return true; }
  /* A PAGE IN THE MIDDLE OPENED FROM ANOTHER PAGE (f1099, owner 19 Nov 2026): ‹ goes back to that page in ONE press —
     drawn first, the page in the middle taken away after it, so the paper is never shown on the way */
  const from = typeof window.pdMidFrom === 'function' ? window.pdMidFrom() : '';
  if (from){
    const i = _dkTrail.lastIndexOf(from); if (i >= 0) _dkTrail = _dkTrail.slice(0, i + 1);
    _dkMenuOpen = false;
    if (from === 'home') deskGoCounter(); else deskTabOpen(from);
    if (typeof window.pdMidClose === 'function') window.pdMidClose();
    dkHistSync(); deskBarPaint(); return true;
  }
  /* B-6: A PAGE OVER A CONTRACT THAT IS A STEP OF THE TRAIL — ‹ goes to the step before it (Settings, the Board, the
     contract's paper), never only to the paper beneath unless that is the step before */
  const tk = deskTrailKeyNow();
  if (tk && tk.startsWith('m:') && _dkTrail[_dkTrail.length - 1] === tk){
    const t = deskBackTarget();
    if (t){
      const mk = tk.slice(2);
      _dkTrail = _dkTrail.slice(0, t.i + 1); _dkMenuOpen = false;
      if (t.k === 'home') deskGoCounter(); else deskTabOpen(t.k);
      if (typeof window.pdMidKeyNow === 'function' && window.pdMidKeyNow() === mk && typeof window.pdMidClose === 'function') window.pdMidClose();
      dkHistSync(); deskBarPaint(); return true;
    }
  }
  /* a page standing in the middle beside the Dossier: ‹ brings the paper back (the middle, 21 Oct 2026) */
  if (typeof window.pdMidClose === 'function' && window.pdMidClose()) return true;
  if (deskStepBack(true)){ deskBarPaint(); return true; }
  const t = deskBackTarget(); if (!t) return false;
  _dkTrail = _dkTrail.slice(0, t.i + 1); _dkMenuOpen = false;
  if (t.k === 'home') deskGoCounter(); else deskTabOpen(t.k);
  dkHistSync(); deskBarPaint(); return true;
}
/* THE ONE SHEET AND THE TRAIL: the page settled on when the sheet opened is
   where its ‹ returns (a page the reader is already on is not opened twice) */
function deskMidUp(){ return typeof window !== 'undefined' && typeof window.pdMidUp === 'function' && !!window.pdMidUp(); }
function deskBuilderUp(){ return typeof document !== 'undefined' && !!document.getElementById('tb-page') && typeof window.tbLeave === 'function'; }
function deskSheetUp(){ return typeof window !== 'undefined' && typeof window.naSheetUp === 'function' && !!window.naSheetUp(); }
function deskSheetFrom(){
  return _dkTrail[_dkTrail.length - 1] || (dkHomeHere() ? 'home' : null);
}
function deskSheetBackTo(k){
  if (k){
    const here = k === 'home' ? dkHomeHere() : deskKeyNow() === k;
    if (!here){ if (k === 'home') deskGoCounter(); else deskTabOpen(k); }
  }
  deskBarPaint();
  return !!k;
}
/* Asked after every page is drawn, every face turned and every paper put up.
   The bar is named at once; the page is KEPT in Recent (and on the trail)
   only once it has settled, so a door that passes through the Board on its
   way to a paper leaves one row, not two. */
const DK_SETTLE_MS = 300;
let _dkNoteT = 0;
let _dkNoteNow = null;
function deskTabsSync(){
  if (!deskShellOn()) return;
  /* a page standing in the middle belongs to the page that opened it (the middle, 21 Oct 2026) */
  if (typeof window.pdMidStale === 'function') try { window.pdMidStale(); } catch (_){ globalThis.hatiQuiet?.('views/counter:deskTabsSync (1)', _);}
  deskBarPaint();
  clearTimeout(_dkNoteT);
  const note = () => {
    _dkNoteT = 0; _dkNoteNow = null;
    /* ONE HISTORY, ONLY REAL VISITS (owner, 28 Nov 2026: "when I press back … it does not take me there"): while the New
       agreement sheet stands, the page beneath it is the sheet's (naHomeFirst turns Home under it, a page nobody chose)
       — it is not a visit, so ‹ never walks to it */
    if (deskSheetUp()){ deskBarPaint(); return; }
    const k = deskKeyNow();
    if (k && !k.startsWith(DK_SEND)){
      const L = dkTabs(); let t = L.find(x => x.k === k);
      if (t) t.at = Date.now(); else { t = { k, at: Date.now() }; L.push(t); }
      /* ONE ROW PER CONTRACT: its paper (the contract's page on the Board is gone, owner, 9 Nov 2026) */
      if (k.startsWith('c:')) t.view = 'paper';
      dkSave(L);
    }
    if (!(k && k.startsWith(DK_SEND))){
      const nk = deskTrailKeyNow(k) || (dkHomeHere() ? 'home' : null);
      /* the panel's face the page arrived with (deskStepBack) */
      if (nk && _dkTrail[_dkTrail.length - 1] !== nk){ let tb = null; try { const t = typeof window.pdTrail === 'function' ? window.pdTrail() : null; tb = t ? t.back : null; } catch (_){ globalThis.hatiQuiet?.('views/counter:deskTabsSync (2)', _); tb = null; } _dkLand = { k: nk, back: tb }; }
      dkTrailNote(nk);
    }
    deskBarPaint();
  };
  _dkNoteNow = note;
  _dkNoteT = setTimeout(note, DK_SETTLE_MS);
}
/* A SHEET OPENED BEFORE THE PAGE SETTLED STILL KNOWS WHERE IT CAME FROM (10 Dec 2026, found by GitHub's browser checks on
   #1249): the page in front is noted on the trail only once it has stood DK_SETTLE_MS; New agreement opened sooner than
   that (a quick press, a door that opens a contract and the sheet in one go) read the trail's page BEFORE it, and its
   Cancel / ‹ landed there instead of on the contract the reader asked from. The sheet notes the page in front at once. */
function deskNoteFlush(){
  const note = _dkNoteNow; if (!note) return;
  clearTimeout(_dkNoteT); note();
}

/* Recent's rows: newest first, at most six, the page in front among them */
function deskRecentRows(){
  const now = deskKeyNow();
  /* the Board is the menu's first row (home), never a Recent row too */
  let L = dkTabs().filter(t => t.k !== DK_HOME_KEY && deskTabLabel(t.k));
  if (now && now !== DK_HOME_KEY && !L.some(t => t.k === now) && deskTabLabel(now)) L = L.concat([{ k: now, at: Date.now() }]);
  L = L.slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  if (now){ const i = L.findIndex(t => t.k === now); if (i > 0) L.unshift(L.splice(i, 1)[0]); }
  /* THE WAITING LETTER IS ONE ROW AWAY (round 11's gaps, third pass — the
     drawing's "Send · MK-0382" tab): first, never kept */
  const sk = dkSendWaiting() ? dkSendNow() : null;
  if (sk) L = [{ k: sk, at: Date.now(), waiting: true }].concat(L.filter(t => t.k !== sk));
  return L.slice(0, DK_RECENT);
}
/* what a row is and when, under its name: "Contract · 25 min ago" */
function dkAgo(at, on){
  if (on) return _cnT('dk_ago_now');
  const m = Math.max(0, Math.round((Date.now() - (Number(at) || 0)) / 60000));
  if (m < 1) return _cnT('dk_ago_now');
  if (m < 60) return _cnT('dk_ago_min', { n: m });
  const h = Math.round(m / 60); if (h < 24) return _cnT('dk_ago_h', { n: h });
  const d = Math.round(h / 24); return d <= 1 ? _cnT('dk_ago_yesterday') : _cnT('dk_ago_days', { n: d });
}
function dkKindWord(k){
  if (k.startsWith(DK_SEND)) return _cnT('dk_kind_letter');
  if (k.startsWith('c:')) return _cnT('dk_kind_contract');
  if (k.startsWith('home:')) return _cnT('dk_counter');
  return '';
}
/* Present this page: Home's faces only, and not a contract's own page (round 7) */
function dkPresentOn(){
  if (typeof state === 'undefined' || !state || state.view !== 'dashboard' || typeof hbPresent !== 'function') return false;
  return true;
}
function deskRecentHtml(){
  const now = deskKeyNow(), home = now === DK_HOME_KEY;
  const tick = (typeof icon === 'function') ? icon('check2', 'dk-r-ic', 2) : '';
  const homeIc = '<svg class="dk-r-ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><use href="#i-home"/></svg>';
  const playIc = '<svg class="dk-r-ic" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3.5v9l7-4.5z"/></svg>';
  const row = t => {
    const on = t.k === now, w = deskTabLabel(t.k), away = _cnT('dk_put_away', { what: w });
    const sub = [dkKindWord(t.k), dkAgo(t.at, on)].filter(Boolean).join(' · ');
    return `<div class="dk-r${on ? ' is-on' : ''}"><button type="button" class="dk-r-go" role="menuitem" data-dk-go="${_cnE(t.k)}"${on ? ' aria-current="page"' : ''}><span class="dk-r-tick" aria-hidden="true">${on ? tick : ''}</span><span class="dk-r-w"><span class="dk-r-t">${_cnE(w)}</span><small>${_cnE(sub)}</small></span></button><button type="button" class="dk-r-x" data-dk-x="${_cnE(t.k)}" title="${_cnE(away)}" aria-label="${_cnE(away)}">${typeof icon === 'function' ? icon('x', 'w-3.5 h-3.5') : '×'}</button></div>`;
  };
  const rows = deskRecentRows();
  return `<div class="dk-r dk-r-home${home ? ' is-on' : ''}"><button type="button" class="dk-r-go" role="menuitem" data-dk-counter${home ? ' aria-current="page"' : ''}><span class="dk-r-tick" aria-hidden="true">${home ? tick : homeIc}</span><span class="dk-r-w"><span class="dk-r-t">${_cnE(_cnT('hb_face_board'))}</span><small>${_cnE(_cnT('dk_home_sub'))}</small></span></button></div>
    <div class="dk-r-h">${_cnE(_cnT('dk_recent_head', { n: DK_RECENT }))}</div>
    ${rows.length ? rows.map(row).join('') : `<p class="dk-r-none">${_cnE(_cnT('dk_recent_none'))}</p>`}
    <p class="dk-r-foot">${_cnE(_cnT('dk_recent_foot', { n: DK_RECENT + 1 }))}</p>
    ${dkPresentOn() ? `<button type="button" class="dk-r-act" role="menuitem" data-dk-present>${playIc}${_cnE(_cnT('dk_present'))}</button>` : ''}`;
}
/* the bar's three: ‹ (grey with its reason when there is no page to go back
   to), the Ha mark, and the page's name, which holds Recent */
let _dkMenuHtml = '';
function deskBarPaint(){
  const on = deskShellOn();
  const back = document.getElementById('dk-back'), w = document.getElementById('dk-pg-w'), btn = document.getElementById('dk-page');
  if (back){
    back.hidden = !on;
    const can = deskSheetUp() || deskMidUp() || deskStepBack(false) || !!deskBackTarget();
    back.disabled = !(can || deskBuilderUp());
    /* ‹ SAYS WHERE IT GOES (the glitch audit, 24 Oct 2026: it said only "Back", and a press that
       stepped the panel looked like one that did nothing) */
    let where = '';
    /* from a page in the middle opened from another page, ‹ goes back there, by its name */
    const midFrom = typeof window !== 'undefined' && typeof window.pdMidFrom === 'function' ? window.pdMidFrom() : '';
    if (midFrom) where = deskTabLabel(midFrom);
    else if (can && !deskSheetUp()){
      try {
        const w = typeof window !== 'undefined' ? window : {};
        const t = (deskStepBack(false) && typeof w.pdTrail === 'function') ? w.pdTrail() : null;
        if (t && t.up) where = String(t.up);
        else if (!deskStepBack(false)){ const bt = deskBackTarget(); if (bt) where = deskTabLabel(bt.k); }
      } catch (_){ globalThis.hatiQuiet?.('views/counter:deskBarPaint', _); where = ''; }
    }
    const tip = can ? (where ? _cnT('dk_back_to', { where }) : _cnT('dk_back')) : _cnT('dk_back_none');
    if (back.title !== tip){ back.title = tip; back.setAttribute('aria-label', tip); }
  }
  if (w) w.hidden = !on;
  if (btn){
    const name = deskPageName();
    const word = btn.querySelector('.dk-page-w'); if (word && word.textContent !== name) word.textContent = name;
    if (btn.title !== name) btn.title = name;
    btn.setAttribute('aria-expanded', String(_dkMenuOpen));
    btn.classList.toggle('is-open', _dkMenuOpen);
  }
  const menu = document.getElementById('dk-recent');
  if (menu){
    /* THE LIST STANDS IN FRONT OF EVERY PAGE (owner, 26 Oct 2026: "when you press on the highlighted filter, the
       dropdown does not appear" — on New agreement): the app's frame (#app-shell, position:fixed) is its own
       layer, so the list's z-index inside it could never rise above a page (z 70, drawn outside the frame) —
       it opened BEHIND the New agreement sheet and the send letter. While open it is lifted out to the body,
       fixed under the page's name, above pages and Jambo's window (75), below a question dialog (DLG_Z 80). */
    if (_dkMenuOpen && btn){
      if (menu.parentElement !== document.body) document.body.appendChild(menu);
      const r = btn.getBoundingClientRect();
      menu.classList.add('is-lifted');
      menu.style.top = Math.round(r.bottom + 8) + 'px'; menu.style.left = Math.round(r.left) + 'px';
    }
    if (menu.hidden === _dkMenuOpen) menu.hidden = !_dkMenuOpen;
    const h = _dkMenuOpen ? deskRecentHtml() : '';
    if (_dkMenuHtml !== h || (_dkMenuOpen && !menu.firstChild)){ menu.innerHTML = h; _dkMenuHtml = h; }
  }
}
function deskRecentToggle(open){
  _dkMenuOpen = open == null ? !_dkMenuOpen : !!open;
  deskBarPaint();
  if (_dkMenuOpen){ const b = document.querySelector('#dk-recent .dk-r-go'); if (b && document.activeElement && document.activeElement.id === 'dk-page') try { b.focus({ preventScroll: true }); } catch (_){ globalThis.hatiQuiet?.('views/counter:deskRecentToggle', _);} }
}
/* a row's press: the door that already opens that page */
function deskTabOpen(k){
  k = String(k || ''); _dkMenuOpen = false;
  if (k.startsWith(DK_SEND)){
    if (dkSendWaiting() && typeof window.pdSendWaitSet === 'function'){ window.pdSendWaitSet(false); deskBarPaint(); return true; }
    return !!dkSendNow();
  }
  if (dkLeavePageThen(() => deskTabOpen(k))) return true;
  if (dkLeaveSendThen(k, () => deskTabOpen(k))) return true;
  if (k === 'home'){ deskGoCounter(); return true; }
  if (dkMidSplit(k)) return dkMidReopen(k);
  if (k.startsWith('home:')){
    const f = k.slice(5);
    if (f === 'contracts' && typeof hbOpenContracts === 'function'){ hbOpenContracts(); return true; }
    if (f === 'calendar' && typeof hbOpenCalendar === 'function'){ hbOpenCalendar(); return true; }
    if (f === 'explorer' && typeof hbOpenExplorer === 'function'){ hbOpenExplorer(); return true; }
    if (typeof hbS !== 'function') return false;
    if (state.view === 'dashboard' && typeof hbSetFace === 'function' && document.getElementById('hb-head')){
      hbSetFace('board'); deskTabsSync(); return true; }
    const s = hbS(); s.face = 'board'; if (typeof hbSave === 'function') hbSave();
    if (typeof setView === 'function') setView('dashboard');
    return true;
  }
  if (k.startsWith('c:')){
    const c = (typeof getContract === 'function') ? getContract(k.slice(2)) : null;
    if (!c){ deskTabClose(k); return false; }
    const t = dkTabs().find(x => x.k === k);
    if (typeof pdOpenOnHome === 'function'){ pdOpenOnHome(c.id, 'copilot'); return true; }
    if (typeof openWorkspace === 'function'){ openWorkspace(c.id); return true; }
    return false;
  }
  if (k.startsWith('v:')){
    const v = k.slice(2);
    if (v === 'redline' && typeof openNegotiations === 'function'){ openNegotiations({ list: true }); return true; }
    if (typeof setView === 'function'){ setView(v); return true; }
  }
  return false;
}
/* × takes a page off Recent; the page in front goes to the one used last, else Home */
function deskTabClose(k){
  /* the send screen's page: × is its Cancel, its guard asked */
  if (String(k || '').startsWith(DK_SEND)){ if (typeof window.closeModalGuarded === 'function') Promise.resolve(window.closeModalGuarded()).catch(err => globalThis.hatiQuiet?.('views/counter:deskTabClose', err)); else if (typeof closeModal === 'function') closeModal(); return; }
  const L = dkTabs(); const i = L.findIndex(t => t.k === k);
  const wasNow = deskKeyNow() === k;
  if (i < 0 && !wasNow) return;
  if (i >= 0){ L.splice(i, 1); dkSave(L); }
  if (wasNow){
    const next = L.slice().sort((a, b) => (b.at || 0) - (a.at || 0))[0];
    const keep = _dkMenuOpen;
    if (next) deskTabOpen(next.k); else deskGoCounter();
    _dkMenuOpen = keep;
  }
  deskBarPaint();
}
function deskGoCounter(){ _dkMenuOpen = false; if (dkLeavePageThen(deskGoCounter)) return; if (dkLeaveSendThen(null, deskGoCounter)) return;
  if (typeof state !== 'undefined' && state && state.view === 'dashboard' && typeof hbSetFace === 'function'){ hbSetFace('board'); return; }
  if (typeof hbS === 'function'){ try { hbS().face = 'board'; if (typeof hbSave === 'function') hbSave(); } catch (_){ globalThis.hatiQuiet?.('views/counter:deskGoCounter', _);} }
  if (typeof setView === 'function') setView('dashboard'); }

/* ---------------- THE COUNTER ---------------- */
/* THREE ROWS OF EACH GROUP IN SIGHT (Round A, the one desk): "Show all N"
   lands on the Board, where the whole of it stands */
const CN_ROWS = 3;

function cnNeeds(){ try { return (typeof hbNeedsList === 'function') ? (hbNeedsList() || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/counter:cnNeeds', _); return []; } }
function cnCompany(){ try { return (typeof stNeedsAll === 'function') ? (stNeedsAll() || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/counter:cnCompany', _); return []; } }
/* A BRAND-NEW WORKSPACE (no contract yet, the go-live list not done): the
   admin's one row is Home's own "Finish setting up — N left" door, the same
   reading (hbSetupLeft) and the same act (hbSetupGo); the company row after */
function cnSetup(){ try { const n = (typeof hbSetupLeft === 'function') ? hbSetupLeft() : null; return n > 0 ? n : 0; } catch (_){ globalThis.hatiQuiet?.('views/counter:cnSetup', _); return 0; } }
const _cnToday = () => (typeof todayISO === 'function') ? todayISO() : new Date().toISOString().slice(0, 10);
const _cnFirst = s => String(s || '').trim().split(/\s+/)[0] || '';
/* a name and its English possessive, for the words that say "{whos}" (agPoss) */
const _cnWho = n => ({ who: n, whos: (typeof agPoss === 'function') ? agPoss(n) : n + '\u2019s' });
/* NEEDS YOU, WHOLE (round 23's gaps, 18 Oct 2026: the drawing's list holds
   "a note due today" and "Sara's NDA request" beside each contract's items):
   each contract's owed item (hbNeedsList, the checklist's own reading), a
   note of yours that is due (mineNotesDue, My notes' own — the bell's
   note-due) and a request nobody holds yet (intakeAlertRows, the bell's
   request rows). An approval answered for somebody away carries whom for
   (approvalAnswersFor) and LEADS (round 23 as drawn: "Answer an approval for
   Jonas" above their late redlines, and the lead chip "Jonas's approval"):
   it is a colleague's work held while they are away, which nobody else will
   press; then the urgent; within that, each list's own order. */
function cnRows(){
  const out = cnNeeds().map(x => {
    let fw = null;
    if (x.it.kind === 'approval' && typeof approvalAnswersFor === 'function') try { fw = approvalAnswersFor(x.c); } catch (_){ globalThis.hatiQuiet?.('views/counter:cnRows (1)', _); fw = null; }
    return { k: 'c', kind: x.it.kind, urgent: !!x.it.urgent, x, fw };
  });
  let notes = []; try { notes = (typeof mineNotesDue === 'function') ? (mineNotesDue() || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/counter:cnRows (2)', _); notes = []; }
  const today = _cnToday();
  notes.forEach(n => out.push({ k: 'note', kind: 'mynote', urgent: String(n.reviewBy || '') < today, n }));
  let reqs = []; try { reqs = (typeof intakeAlertRows === 'function') ? (intakeAlertRows() || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/counter:cnRows (3)', _); reqs = []; }
  /* LATE AGAINST ITS TARGET (owner, 2 Dec 2026: 2 · 5 · 3 days): the row is late on the desk of the stage's owner */
  const ikLate = r => { try { return !!(typeof intakeStageOf === 'function' && intakeStageOf(r).late); } catch (_){ globalThis.hatiQuiet?.('views/counter:ikLate', _); return false; } };
  reqs.forEach(r => out.push({ k: 'req', kind: 'request', urgent: ikLate(r), r }));
  /* A DRAFT SENT BACK TO ITS ASKER, AND A CHANGE THEY ASKED (user testing, 2 Dec 2026): tracked until answered — the
     asker's row while it waits on them, the sender's while a change waits on them (intakeCheckRows) */
  let checks = []; try { checks = (typeof intakeCheckRows === 'function') ? (intakeCheckRows() || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/counter:cnRows (4)', _); checks = []; }
  checks.forEach(r => out.push({ k: 'req', kind: 'request', urgent: r._check === 'ask' && ikLate(r), r }));
  let held = []; try { held = (typeof intakeLateHeldRows === 'function') ? (intakeLateHeldRows() || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/counter:cnRows (5)', _); held = []; }
  held.forEach(r => out.push({ k: 'req', kind: 'request', urgent: true, r }));
  /* a watch Jambo kept for you that has fired (the bell's 'watch' rows, js/jambopress.js) */
  let wts = []; try { wts = (typeof watchesFired === 'function') ? (watchesFired() || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/counter:cnRows (6)', _); wts = []; }
  wts.forEach(w => out.push({ k: 'watch', kind: 'watch', urgent: false, w }));
  /* ALERT ME WHEN (owner's pick, 23 Nov 2026): ONE ROW PER HIT not yet opened — a new contract that answered a question
     the way the person asked to be told; it closes when opened (watchHitSeen) */
  let hits = []; try { hits = (typeof watchHitsUnseen === 'function') ? (watchHitsUnseen() || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/counter:cnRows (7)', _); hits = []; }
  hits.forEach(x => out.push({ k: 'watch', kind: 'watch', urgent: false, w: x.w, hit: x.h }));
  /* your own signature leads Your move, under only a colleague's approval held while they are away
     (the bell's own order, owner-reported: "your own signature ranks first of all") */
  const sig = y => Number(y.k === 'c' && y.kind === 'sign');
  return out.map((y, i) => ({ y, i })).sort((a, b) => (Number(!!b.y.fw) - Number(!!a.y.fw)) || (sig(b.y) - sig(a.y)) || (Number(b.y.urgent) - Number(a.y.urgent)) || (a.i - b.i)).map(o => o.y);
}
/* WHAT WAITS FOR YOU, BY AGENT — the Jambo rows of the one desk (ndRead),
   counted by agent: one per piece, the rows the Board's "Jambo prepared" tab
   lists. Jambo's house says it on Your desk ("5 waiting for you") and in each
   room, and those words land on the Board's card (hbOpenAgent, LAND ON IT) —
   one reading, so the house, Home and the Board never disagree. */
function counterWorkByAgent(){
  const by = {}; let ready = 0;
  try { ndRead().jambo.forEach(r => { by[r.agent] = (by[r.agent] || 0) + 1; ready++; }); } catch (_){ globalThis.hatiQuiet?.('views/counter:counterWorkByAgent', _); /* no reading, nothing said */ }
  return { ready, by };
}
/* A ROW'S DOOR LANDS ON ITS TARGET (LAND ON IT): the page opens, then the one
   lander brings the row named into view and lights it; it presses nothing */
const cnSel = v => (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(String(v)) : String(v).replace(/["\\]/g, '\\$&');
function cnLand(sel, gone){ if (typeof landOn === 'function') try { landOn(sel, { missing: _cnT(gone) }); } catch (_){ globalThis.hatiQuiet?.('views/counter:cnLand', _);} }
/* the number on "Needs you" is the things in the one reading (ndRead): Jambo's
   prepared pieces, each owed thing (a bundle counts its contracts) and the
   admin's one row */
/* ONE LIST, ONE COUNT (owner, 10 Nov 2026: Explorer said "183 Need you" where the Board's Needs you card said "98
   things"). The Board counts the ROWS it draws (ndOnBoard; "count rows", 9 Nov 2026) — a bundle of five details is one
   row — and every other reader (the panel button, the Guide, Explorer's Your day, Jambo's panels) asks this one number,
   so no door says a figure its list does not show. The setup row is the Board's own door (hbSetupDoorHtml), not a row. */
function counterNeedsCount(){ try { return ndOnBoard(ndRead()).n; } catch (_){ globalThis.hatiQuiet?.('views/counter:counterNeedsCount', _); return 0; } }
/* NEEDS YOU COUNTS THINGS, EVERYWHERE (owner, 2 Dec 2026: "Things, everywhere"; "her Board says 27 things need her, while
   her Contracts page says Need you 0"): the Board's own rows (ndOnBoard(ndRead())) — n is counterNeedsCount, and each row
   that sits on a contract is counted against it, so Contracts' Needs you tab, its figure and each folder's badge are the
   Board's rows, and the list behind the tab is the contracts they sit on. A row on no contract (a request, a reminder,
   a note of your own) counts in n and opens from the Board. */
function ndRowCids(r){
  if (!r) return [];
  if (r.g === 'jambo') return [String(_ndCid(r.it) || '')].filter(Boolean);
  if (r.bundle) return (r.bundle || []).map(y => String((y && y.x && y.x.c && y.x.c.id) || '')).filter(Boolean);
  const y = r.y;
  if (y && y.k === 'c') return [String((y.x && y.x.c && y.x.c.id) || '')].filter(Boolean);
  if (y && y.k === 'watch' && y.hit) return [String(y.hit.cid || '')].filter(Boolean);
  if (r.al && r.al.id && typeof getContract === 'function' && getContract(r.al.id)) return [String(r.al.id)];
  return [];
}
function counterNeedsByContract(){
  const out = { n: 0, byCid: new Map() };
  try {
    const B = ndOnBoard(ndRead()); out.n = B.n;
    B.jambo.concat(B.you).forEach(r => { const per = r.bundle ? 1 : (typeof newLookOn === 'function' && newLookOn()) ? 1 : (r.n || 1);
      ndRowCids(r).forEach(cid => out.byCid.set(cid, (out.byCid.get(cid) || 0) + per)); });
  } catch (_){ globalThis.hatiQuiet?.('views/counter:counterNeedsByContract', _); /* no reading, nothing said */ }
  return out;
}

/* A ROW'S TITLE SAYS THE ACT ("Answer an approval for Jonas"); the rest of
   the row is the one desk's (ndParts) */
function cnNeedTitle(y){
  const x = y.x, it = x.it;
  if (it.kind === 'approval') return y.fw ? _cnT('cn_need_approval_for', { who: _cnFirst(y.fw.name) }) : _cnT('cn_need_approval');
  if (it.kind === 'details') return _cnTn('cn_need_details', it.n || 1, { n: it.n || 1 });
  /* the act, as drawn ("Decide the renewal") — the renewal piece's own act's
     words (ag_a_renewal), not the checklist's heading */
  if (it.kind === 'renewal') return _cnT('ag_a_renewal');
  return (typeof hbNyWhat === 'function') ? hbNyWhat(x) : '';
}
/* a day said the way a person says it: its weekday within the week, else the date */
function cnDayWords(iso){
  const d = String(iso || '').slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  const loc = (typeof langLocale === 'function') ? langLocale() : undefined;
  const t = new Date(d + 'T00:00:00'), n = new Date(_cnToday() + 'T00:00:00');
  const days = Math.round((t - n) / 864e5);
  try { return (days >= 0 && days < 7) ? t.toLocaleDateString(loc, { weekday: 'long' }) : t.toLocaleDateString(loc, { day: 'numeric', month: 'short' }); } catch (_){ globalThis.hatiQuiet?.('views/counter:cnDayWords', _); return d; }
}
function cnMayMoney(c){
  if (!c || !(Number(c.value) > 0) || typeof fmtMoneyShortOf !== 'function') return false;
  if (typeof canViewValues === 'function' && !canViewValues()) return false;
  if (typeof isMonetary === 'function' && !isMonetary(c)) return false;
  return !(typeof fxIsPay === 'function' && fxIsPay(c));
}
const _cnPill = (ic, words) => ` <span class="cn-pill">${(typeof icon === 'function') ? icon(ic, 'cn-pill-ic') : ''}${_cnE(words)}</span>`;
/* WHAT A REQUEST IS FOR, IN A WORD OR THREE ("Sara's NDA request"): the kind
   of agreement its own title names first — "NDA with Kettle & Co" → "NDA",
   "New supply agreement for Baltic" → "supply agreement" — read off the words
   the asker typed, never guessed: a title that names no agreement says
   nothing, and the short name is "Sara's request". */
const CN_REQ_WHAT_RE = /^\s*(?:(?:a|an|the|new|our|ett|en|nytt|ny|vårt|vår)\s+)?((?:(?!(?:the|a|an|this|that|our|their|my|its|your|den|det|vårt|vår|deras|er|review|check|draft|prepare|renew|sign|amend|update|need|needs|help|please|ask|get|make|write|create|send|granska|skriv|förnya|uppdatera|behöver)\s)[\p{L}&'’-]+\s+){0,2}?(?:agreement|contract|nda|non-?disclosure agreement|lease|licen[cs]e|mou|sow|statement of work|addendum|amendment|msa|dpa|sla|\p{L}*avtal|kontrakt|tillägg))(?=\s+(?:with|for|to|between|med|för|till|mellan)\b|\s*[–—:,(]|\s*$)/iu;
function cnReqWhat(r){
  const m = CN_REQ_WHAT_RE.exec(String((r && r.title) || '').replace(/\s+/g, ' '));
  if (!m) return '';
  const w = m[1].trim();
  /* a word the asker capitalised for the sentence is lowered; an acronym keeps its letters */
  return /^\p{Lu}[\p{Ll}'’-]*(\s|$)/u.test(w) ? w.charAt(0).toLowerCase() + w.slice(1) : w;
}
/* THE SHORT NAME OF A ROW — the lead chip ("Jonas's approval") */
function cnNeedShort(y){
  if (y.k === 'note') return y.urgent ? _cnT('cn_sh_mynote_late') : _cnT('cn_sh_mynote');
  if (y.k === 'watch') return _cnT('wt_sh');
  if (y.k === 'req' && y.r && y.r._check) return _cnT(y.r._check === 'ask' ? 'cn_sh_ik_check' : y.r._check === 'q' ? 'cn_sh_ik_q' : 'cn_sh_ik_change');
  if (y.k === 'req' && y.r && y.r._late) return _cnT('cn_sh_ik_late');
  if (y.k === 'req'){ const what = cnReqWhat(y.r), who = _cnWho(_cnFirst((y.r && y.r.by && y.r.by.name) || ''));
    return what ? _cnT('cn_sh_request_what', { ...who, what }) : _cnT('cn_sh_request', who); }
  const x = y.x, c = x.c, it = x.it, cp = String(c.counterparty || c.name || '').trim(), n = it.n || 1;
  if (it.kind === 'approval') return y.fw ? _cnT('cn_sh_approval_for', _cnWho(_cnFirst(y.fw.name))) : _cnT('cn_sh_approval', { who: cp });
  if (it.kind === 'quiet') return _cnTn('cn_sh_redlines', n, { ..._cnWho(cp), n });
  if (it.kind === 'details') return _cnTn('cn_sh_details', n, { ..._cnWho(cp), n });
  if (it.kind === 'renewal') return _cnT('cn_sh_renewal', _cnWho(cp));
  if (it.kind === 'sign') return _cnT('cn_sh_sign', { who: cp });
  /* a signed copy that did not go out (flag D) */
  if (it.kind === 'copies') return _cnT('cn_sh_copies', _cnWho(cp));
  /* promises Jambo found, not yet confirmed (flag E) */
  if (it.kind === 'promises') return _cnTn('cn_sh_promises', n, { ..._cnWho(cp), n });
  if (['review', 'look', 'refused', 'join', 'note', 'suggest'].includes(it.kind) && it.who) return _cnT('cn_sh_' + it.kind, _cnWho(_cnFirst(it.who)));
  const w = (typeof hbNyWhat === 'function') ? hbNyWhat(x) : '';
  return w ? w.charAt(0).toLowerCase() + w.slice(1) : '';
}
/* a row's own door, as data attributes: the lead chip presses the same one */
function cnNeedDoorAttrs(y){
  if (y.k === 'note') return `data-cn-note="${_cnE(y.n.id)}"`;
  if (y.k === 'req') return `data-cn-req="${_cnE(String((y.r && y.r.id) || ''))}"`;
  if (y.k === 'watch') return `data-cn-watch="${_cnE(String((y.w && y.w.id) || ''))}"${y.hit ? ` data-cn-hit="${_cnE(String(y.hit.cid))}"` : ''}`;
  return `data-cn-need="${_cnE(y.x.it.kind)}" data-cn-id="${_cnE(y.x.c.id)}"`;
}
/* ============================================================
   THE ONE DESK — NEEDS YOU, ONE READING (Round A; the owner picked "The
   Legora Way" by name, 22 Oct 2026: artifact 4ULFepJn9VYKh98XgJjnTA, pictures
   QyvWJ1giHgyhWKuFF9bhG5)
   ============================================================
   ONE list of what waits, and whose move it is: what Jambo has prepared
   (the agents' own ready pieces, agentsData) and what only you can do (Home's
   own rows, cnRows, and the admin's one row). A waiting thing and the piece
   Jambo prepared for it are ONE row, the piece's (ND_MERGE): their redlines
   and his drafted answer, a renewal and its memo, a new contract's details
   and his read, a request and the paper he found. More than three contracts
   owing details read as one row (ND_BUNDLE_MIN). It reads, never writes, and
   is walked once per task (_ndMemo, as hbNeedsList).
   TWO DRAWINGS OF IT, ONE READING: Home draws the top three of each group
   (Home, gone 10 Nov 2026) and "Show all N" lands on the Board, where the whole of it
   stands under Your book (ndBoardHtml, inside hbPrepHtml's card). Each row's
   words come from ONE builder (ndParts), so the two never say different
   things; every button is ONE word on ONE width and presses a door that
   already exists. */
const ND_PAGE = 12;
const ND_BUNDLE_MIN = 4;
const ND_MERGE = { answer: ['quiet'], renewal: ['renewal'], notice: ['renewal'], read: ['details', 'promises'] };
const ND_KIND_OF = { approval: 'approval', refused: 'approval', sign: 'sign', copies: 'sign', promises: 'duty', quiet: 'review', review: 'review', suggest: 'review', look: 'review', details: 'details', renewal: 'renewal' };
const ND_KINDS = ['approval', 'sign', 'review', 'details', 'renewal', 'duty', 'ask', 'jambo'];
const ND_BTN = { approval: 'decide', refused: 'decide', renewal: 'decide', sign: 'sign', copies: 'look', promises: 'review', quiet: 'review', review: 'review', suggest: 'review', look: 'review', details: 'fill', join: 'answer', request: 'answer' };
/* the kinds whose `days` count forward to a day, not how long they waited */
const ND_NOT_WAITED = ['renewal', 'notice', 'soon', 'soon-sign', 'week', 'ours'];
let _ndMemo = null;
/* the Board card's own choices, for the sitting; a refresh keeps them through the Board's place (ndPlace) */
let _nd = { tab: 'all', kind: 'any', q: '', more: 0 };

function ndPieces(){
  /* WORK GOES ONLY TO WHO CAN DO IT (negoMayAnswer's rule): every piece Jambo prepares asks for an act, and a
     company Viewer may do none — they hear what moved under the bell's News */
  const me = (typeof currentUser === 'function') ? currentUser() : null;
  if (me && (typeof window.mayActOn === 'function' ? !window.mayActOn(null, me) : me.role === 'viewer')) return [];
  let D = null; try { D = (typeof agentsData === 'function') ? agentsData() : null; } catch (_){ globalThis.hatiQuiet?.('views/counter:ndPieces', _); D = null; }
  if (!D || !D.agents) return [];
  const keys = Array.isArray(window.AG_KEYS) ? AG_KEYS : [];
  const off = Array.isArray(window.HB_OFF_BOARD) ? HB_OFF_BOARD : ['approve', 'ours'];
  const out = [];
  keys.forEach(k => { if (off.includes(k) || !D.agents[k]) return;
    (D.agents[k].ready || []).forEach(it => { if (it && it.key) out.push({ it, agent: it.agent || k }); }); });
  return out;
}
/* THE BELL'S OWN SIGNALS, SPLIT IN TWO (the rest of Round A: the owner
   picked "The Legora Way" for the bell, 23 Oct 2026, artifact
   WPfQyLgvpcjbTswNtGzwth). buildAlerts stays the one sweep of what the bell
   hears. What asks nothing of you is NEWS (ND_NEWS): drawn under the bell's
   News tab, never counted. Everything else is work: work the one desk already
   holds is not drawn twice (the row of that kind on that contract, ND_AL_ROWS,
   or the piece Jambo prepared for it, ND_AL_PIECES), and the rest joins the
   one desk as a row of its own ('al'), so nothing the bell rang about is lost
   now that it counts what Home counts. */
const ND_NEWS = ['week-walk', 'review-out', 'ap-cleared', 'dep-allowed', 'std-approved', 'std-refused', 'look-approved', 'look-sent-back', 'gift', 'settings-answer', 'finding-sent', 'finding-answer', 'stream-self', 'nego-news'];
const ND_AL_ROWS = { 'review-mine': ['review'], suggest: ['suggest'], look: ['look'], details: ['details'], 'note-mine': ['note'], approval: ['approval', 'refused'], 'ap-refused': ['refused'], 'desk-quiet': ['quiet'], 'desk-join': ['join'], negotiation: ['quiet'], renewal: ['renewal'], signature: ['sign'] };
const ND_AL_PIECES = { negotiation: ['answer'], 'desk-quiet': ['answer'], renewal: ['renewal', 'notice'], details: ['read'] };
/* the admin's own list (stNeedsAll) already holds these: the setup or company row stands for them, last of
   Your move. The mail warning (the owner moved it off the page onto the bell) leads that row's line */
const ND_AL_ADMIN = ['settings-ask', 'access-review', 'email-off'];
/* a look change waiting for a second admin (round 6) is its OWN row, from the bell's look-wait (a decision): never folded into the company row */
const ND_AL_KIND = { 'look-wait': 'approval', negotiation: 'review', 'review-back': 'review', 'suggest-back': 'review', 'cp-ready': 'sign', 'cp-accepted': 'sign', handover: 'sign', signature: 'sign', link: 'sign', mailroom: 'details', renewal: 'renewal', obligation: 'duty', 'cert-lapsed': 'duty', approval: 'approval', 'ap-refused': 'approval', 'dep-refused': 'approval', 'desk-quiet': 'review', 'review-mine': 'review', details: 'details' };
const ND_AL_BTN = { 'look-wait': 'decide', negotiation: 'review', 'review-back': 'review', 'suggest-back': 'review', 'desk-quiet': 'review', 'review-mine': 'review', 'cp-ready': 'sign', 'cp-accepted': 'sign', signature: 'sign', approval: 'decide', 'ap-refused': 'decide', renewal: 'decide', mailroom: 'look', details: 'fill', 'finding-ask': 'answer', 'settings-ask': 'answer', 'desk-join': 'answer' };
function ndIsNews(a){ return !!a && (ND_NEWS.includes(a.kind) || (a.kind === 'watch' && !a.fired)); }
/* WORK GOES ONLY TO WHO CAN DO IT (owner, 20 Nov 2026): for a company Viewer every alert that asks for an act is told
   as NEWS — under the bell's News tab, never counted — but their own note falling due and a watch of theirs that
   fired, which are theirs to act on */
const ND_VIEWER_WORK = ['note-due', 'watch', 'nb-due'];
/* THE OWNER'S ALERTS (owner, 20 Nov 2026: "Owner and admins"): "they are ready to sign", a renewal to decide or an
   ending, a certificate lapsed — work for the contract's owner and the admins (whom HaTi already mails), news for
   every other member. A contract nobody owns is the admins'. */
const ND_OWNER_WORK = ['cp-ready', 'cp-accepted', 'renewal', 'cert-lapsed'];
function ndAlertIsMine(a, me){
  if (!ND_OWNER_WORK.includes(a.kind) || !me) return true;
  if (me.role === 'admin') return true;
  const c = (a.id && typeof getContract === 'function') ? getContract(a.id) : null;
  return !!(c && c.owner && typeof contractOwnedBy === 'function' && contractOwnedBy(c, me));
}
function ndAlerts(){
  let L = []; try { L = (typeof buildAlerts === 'function') ? (buildAlerts() || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/counter:ndAlerts', _); L = []; }
  const me = (typeof currentUser === 'function') ? currentUser() : null;
  const reads = !!me && (typeof window.mayActOn === 'function' ? !window.mayActOn(null, me) : me.role === 'viewer');
  const work = a => a && !ndIsNews(a) && (!reads || ND_VIEWER_WORK.includes(a.kind)) && ndAlertIsMine(a, me);
  return { work: L.filter(work), news: L.filter(a => a && !work(a)) };
}
const _ndCid = it => (it && (it.cid || (it.c && it.c.id))) || '';
function ndAlCovered(a, rows, P, admin){
  /* the same sources Home's own rows read: a note due, a request nobody holds, a watch Jambo kept */
  if (a.kind === 'note-due' || (a.kind === 'request' && !a.lane) || (a.kind === 'watch' && a.fired)) return true;
  if (ND_AL_ADMIN.includes(a.kind)) return admin;
  const cid = String(a.id || '');
  if (a.kind === 'request' && a.lane) return P.some(p => p.it.kind === 'lane' && p.it.r && String(p.it.r.id) === String(a.rid));
  if (!cid) return false;
  /* an ending is not the decision: it keeps ringing after the decision (the bell's two renewal rows), so only
     the week's own date stands for it */
  const ends = a.kind === 'renewal' && !!a.ends;
  const kinds = ends ? [] : (ND_AL_ROWS[a.kind] || []), pk = ends ? [] : (ND_AL_PIECES[a.kind] || []);
  if (rows.some(y => y.k === 'c' && String(y.x.c.id) === cid && kinds.includes(y.x.it.kind))) return true;
  if (P.some(p => String(_ndCid(p.it)) === cid && (pk.includes(p.it.kind) || (a.kind === 'link' && p.agent === 'link')))) return true;
  /* A PRICE RISE KEEPS ITS OWN ROW (owner, 1 Dec 2026): its chip, its badge and its acts are its own, never folded into the week's piece */
  if (a.kind === 'obligation' && a.price) return false;
  /* a duty or an ending this week is in the week's piece (agWeekItems, the Calendar's own reading) */
  const wk = P.find(p => p.it.kind === 'week'), evs = (wk && Array.isArray(wk.it.evs)) ? wk.it.evs : [];
  if (a.kind === 'obligation' && a.obId) return evs.some(e => e && e.type === 'obligation' && String(e.obId) === String(a.obId));
  if (a.kind === 'renewal' && a.ends) return evs.some(e => e && e.type === 'expiry' && String(e.cid) === cid);
  return false;
}
const _ndHash = t => { let h = 0; const x = String(t || ''); for (let i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const ndAlKey = a => 'al:' + a.kind + ':' + (a.id || '') + ':' + _ndHash(a.text);
const _ndAge = iso => { const t = Date.parse(String(iso || '')); return isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 864e5)) : null; };
/* EVERY ROW'S WAIT, ONE READING (owner, 21 Nov 2026: "count every row's wait … so the head and the rows always agree"):
   what a row has no wait on record for is read the way its Waited cell says it — an approval since it was asked (the
   ask record), else since the contract last moved (the Approvals page's idle); details owed since the contract was
   raised (repRaisedAt). The row's cell, the bundle, Needs you's "the oldest has waited", the panel's sentence and the
   brief all read this one age. */
function ndWaitedDays(c, it){
  if (!c || !it) return null;
  const since = t => { const n = typeof t === 'number' ? t : Date.parse(String(t || '')); return isFinite(n) ? Math.max(0, Math.floor((Date.now() - n) / 864e5)) : null; };
  if (it.kind === 'approval'){
    let d = null;
    try { const st = typeof approvalState === 'function' ? approvalState(c) : null, nx = st && st.next;
      const a = nx && !nx.sa && typeof askOpenFor === 'function' ? askOpenFor(c, 'rule', nx.ruleId) : null; d = since(a && a.at); } catch (_){ globalThis.hatiQuiet?.('views/counter:ndWaitedDays (1)', _); d = null; }
    /* A STEP WITH NO QUESTION ON RECORD YET (review of the merged pages, 22 Nov 2026: "134 days" on one load, "today"
       on the next): never `c.lastAction` — a DISPLAY day any act rewrites, and one a sample carries from months ago — but
       a stored time that is the same on every load, whether the heavy fields have come or not: the day the record was
       raised (repRaisedAt: the light list's _raisedAt, else the trail's own first line). Once the server opens the
       step's question (a save, or the reminders' sweep for a step that fell due before its rule was saved), its `at`
       is the wait. */
    if (d != null) return d;
    let t = null; try { t = typeof window.repRaisedAt === 'function' ? repRaisedAt(c) : null; } catch (_){ globalThis.hatiQuiet?.('views/counter:ndWaitedDays (2)', _); t = null; }
    return t == null ? null : since(t);
  }
  if (it.kind === 'details'){
    let t = null; try { t = typeof window.repRaisedAt === 'function' ? repRaisedAt(c) : null; } catch (_){ globalThis.hatiQuiet?.('views/counter:ndWaitedDays (3)', _); t = null; }
    return t == null ? null : since(t);
  }
  return null;
}
/* B-16 (29 Nov 2026): A BELL ROW WAITS TOO — an approval or details row that came from the bell (no checklist row covers
   it) had no wait, so its Waited cell stood empty beside rows that said "today": its own time where it carries one, else
   the one reading the checklist's rows use (ndWaitedDays: the ask's time, else the day the contract was raised) */
const ND_AL_WAITS = ['approval', 'look-wait', 'details', 'mailroom'];
function ndAlAge(a){
  if (!a) return null;
  if (a.at) return _ndAge(a.at);
  if (!ND_AL_WAITS.includes(a.kind) || !a.id || typeof getContract !== 'function') return null;
  const c = getContract(a.id); if (!c) return null;
  let d = null; try { d = ndWaitedDays(c, { kind: ND_AL_KIND[a.kind] === 'approval' ? 'approval' : 'details' }); } catch (_){ globalThis.hatiQuiet?.('views/counter:ndAlAge', _); d = null; }
  return d;
}
function ndAgeOf(y){
  if (y.k === 'c') return y.x && y.x.age != null ? y.x.age : (y.x && typeof ndWaitedDays === 'function' ? ndWaitedDays(y.x.c, y.x.it) : null);
  if (y.k === 'req') return _ndAge(y.r && y.r.createdAt);
  return null;
}
function ndPieceAge(it){
  if (!it || ND_NOT_WAITED.includes(it.kind)) return null;
  const d = Number(it.days); return isFinite(d) && d >= 0 ? d : null;
}
function ndKindOf(y){ return y.k === 'c' ? (ND_KIND_OF[y.x.it.kind] || 'ask') : 'ask'; }
function ndRead(){
  if (_ndMemo) return _ndMemo;
  const P = ndPieces();
  const rows = cnRows();
  /* the rows a piece stands for: its row carries their lateness and their wait */
  const coverOf = it => {
    const cid = it.cid || (it.c && it.c.id), ks = ND_MERGE[it.kind] || [];
    const rq = (it.kind === 'request' || it.kind === 'lane') && it.r && it.r.id;
    return rows.filter(y => (y.k === 'c' && cid && y.x.c.id === cid && ks.includes(y.x.it.kind)) || (rq && y.k === 'req' && y.r && y.r.id === rq));
  };
  P.forEach(p => { p.cov = coverOf(p.it); });
  const covered = new Set(P.flatMap(p => p.cov));
  /* a document the Mailroom gave you says it once, as its own line: reading it IS filling its details in (the bell's own rule) */
  const AL = ndAlerts(), mail = new Set(AL.work.filter(a => a.kind === 'mailroom').map(a => String(a.id)));
  const Y = rows.filter(y => !covered.has(y) && !(y.k === 'c' && y.x.it.kind === 'details' && mail.has(String(y.x.c.id))));
  const det = Y.filter(y => y.k === 'c' && y.x.it.kind === 'details');
  const bundle = det.length >= ND_BUNDLE_MIN;
  const ages = L => L.map(ndAgeOf).filter(a => a != null);
  const you = [];
  let bundled = false;
  Y.forEach(y => {
    if (bundle && y.k === 'c' && y.x.it.kind === 'details'){
      if (bundled) return; bundled = true;
      const a = ages(det);
      you.push({ g: 'you', key: 'b:details', kind: 'details', bundle: det, n: det.length, late: det.filter(d => d.urgent).length, age: a.length ? Math.max(...a) : null });
      return;
    }
    const id = y.k === 'c' ? y.x.c.id + ':' + y.x.it.kind : y.k === 'note' ? y.n.id : y.k === 'req' ? (y.r && y.r.id) : (y.w && y.w.id) + (y.hit ? ':' + y.hit.cid : '');
    you.push({ g: 'you', key: y.k + ':' + id, kind: ndKindOf(y), y, n: 1, late: y.urgent ? 1 : 0, age: ndAgeOf(y) });
  });
  const S = cnSetup(), R0 = cnCompany();
  const seen = new Set();
  AL.work.forEach(a => { if (ndAlCovered(a, rows, P, !!(S || R0.length))) return;
    const key = ndAlKey(a); if (seen.has(key)) return; seen.add(key);
    const lateBy = a.kind === 'obligation' && Number(a.days) < 0 ? -Number(a.days) : null;
    you.push({ g: 'you', key, kind: ND_AL_KIND[a.kind] || 'ask', al: a, n: 1, late: a.late ? 1 : 0, age: lateBy != null ? lateBy : ndAlAge(a) }); });
  const mailOff = AL.work.find(a => a.kind === 'email-off') || null;
  const R = mailOff ? R0.filter(x => !(x && x.key === 'panel:mail')) : R0;
  if (S) you.push({ g: 'you', key: 'setup', kind: 'ask', setup: S, n: 1, late: 0, age: null });
  else if (R0.length){ const a = R.map(x => _ndAge(x && x.at)).filter(x => x != null);
    you.push({ g: 'you', key: 'company', kind: 'ask', company: R, mail: mailOff, n: 1, late: 0, age: a.length ? Math.max(...a) : null }); }
  const tone = it => it.tone === 'ruby' ? 2 : it.tone === 'amber' ? 1 : 0;
  const jambo = P.map(({ it, agent, cov }, i) => {
    const a = [ndPieceAge(it)].concat(ages(cov)).filter(x => x != null);
    if (!a.length && !ND_NOT_WAITED.includes(it.kind)){ const t = Date.parse(String(it.at || it.since || '')); if (isFinite(t)) a.push(Math.max(0, Math.floor((Date.now() - t) / 864e5))); }
    return { g: 'jambo', key: 'p:' + it.key, kind: 'jambo', it, agent, n: 1, late: (it.tone === 'ruby' || cov.some(y => y.urgent)) ? 1 : 0, age: a.length ? Math.max(...a) : null, i };
  }).sort((a, b) => (b.late - a.late) || (tone(b.it) - tone(a.it)) || (a.i - b.i));
  const all = jambo.concat(you);
  const A = all.map(r => r.age).filter(a => a != null);
  const D = { jambo, you, n: all.reduce((s, r) => s + r.n, 0), late: all.reduce((s, r) => s + r.late, 0), oldest: A.length ? Math.max(...A) : null, news: AL.news };
  _ndMemo = D;
  setTimeout(() => { _ndMemo = null; }, 0);
  return D;
}
const ndThings = L => (L || []).reduce((s, r) => s + r.n, 0);
/* THE BOARD COUNTS ROWS (owner, 9 Nov 2026: "count rows"): in the new look the Board's head, tabs and chips say how
   many ROWS it draws, the number Home says; a bundle of five details is one row, one count */
const ndRowsN = L => (typeof newLookOn === 'function' && newLookOn()) ? (L || []).length : ndThings(L);
/* THE ONE DESK'S JAMBO ROWS FOR ONE CONTRACT (the Dossier, beside its paper): the same pieces and the
   same merge as ndRead (ND_MERGE: a piece carries the wait and the red of the rows it stands for), read
   off that contract's own checklist (L, needsYouOf) — never the whole book on a paper's paint */
function ndJamboFor(c, L){
  const cid = String((c && c.id) || ''); if (!cid) return [];
  const age = it => (typeof hbNyAge === 'function') ? hbNyAge(it) : null;
  return ndPieces().filter(p => String(_ndCid(p.it)) === cid).map((p, i) => {
    const ks = ND_MERGE[p.it.kind] || [], cov = (L || []).filter(it => it && ks.includes(it.kind));
    const a = [ndPieceAge(p.it)].concat(cov.map(age)).filter(x => x != null);
    return { g: 'jambo', key: 'p:' + p.it.key, kind: 'jambo', it: p.it, agent: p.agent, n: 1, late: (p.it.tone === 'ruby' || cov.some(it => it.urgent)) ? 1 : 0, age: a.length ? Math.max(...a) : null, i };
  });
}
/* "2 late · the oldest has waited 8 days" — said only where there is something to say */
function ndSumWords(D){
  const days = n => (typeof hbNyDays === 'function') ? hbNyDays(n) : String(n);
  return [D.late ? _cnTn('nd_late', D.late, { n: D.late }) : '', D.oldest ? _cnT('nd_oldest', { days: days(D.oldest) }) : ''].filter(Boolean).join(' · ');
}
function ndStepOf(r){
  const def = (window.AG_DEF && AG_DEF[r.agent]) || null;
  return def && Array.isArray(def.steps) && def.review != null ? { n: def.review + 1, of: def.steps.length } : null;
}
const _ndCall = (fn, it, d) => { try { return (typeof window[fn] === 'function') ? window[fn](it) : d; } catch (_){ globalThis.hatiQuiet?.('views/counter:_ndCall', _); return d; } };
const _ndText = h => String(h || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
/* WHAT A ROW SAYS — the one builder both drawings read: its title, the
   agreement, who or what asked, how long it has waited, its one-word button
   and the door it presses (attrs: the door's own data attribute). */
function ndParts(r){
  const P = { title: '', deal: '', who: '', when: '', late: !!r.late, btn: 'open', attrs: '', step: null, read: '', ref: '', line: '', tag: '', pills: '', priv: '', name: '', party: '' };
  const days = n => (typeof hbNyDays === 'function') ? hbNyDays(n) : String(n);
  /* the agreement's own name, without a trailing " — <the other side>" (bsShortName's reading) */
  const _ndName = c => { if (!c) return ''; try { if (typeof bsShortName === 'function') return String(bsShortName(c) || ''); } catch (_){ globalThis.hatiQuiet?.('views/counter:_ndName', _);} return String(c.name || ''); };
  if (r.g === 'jambo'){
    const it = r.it, c = it.c || null;
    const parts = _ndCall('agCardParts', it, {}) || {};
    P.title = _ndCall('agPieceTitle', it, '') || _ndCall('agPanelTitle', it, '');
    /* a piece about no one contract says its own sum there ("8 dates · 3 duties") */
    P.deal = c ? [c.name, c.counterparty].filter(Boolean).join(' · ') : (it.r && it.r.title) || parts.sum || _ndText(_ndCall('agPieceRefHtml', it, ''));
    P.step = ndStepOf(r);
    P.who = P.step ? _cnT('nd_who_jambo', P.step) : _cnT('nd_read');
    /* a chase says how late, a renewal how long until its day, the rest how long they waited */
    const d = Number(it.days);
    P.when = (it.kind === 'chase' || it.kind === 'chase-firm') ? String(parts.urg || '').split(' · ')[0]
      : (it.kind === 'renewal' || it.kind === 'notice') && isFinite(d) ? (d <= 0 ? String(parts.urg || '').split(' · ')[0] : _cnTn('ins_need_in', d, { n: d }))
      : r.age != null ? days(r.age) : String(parts.urg || '').split(' · ')[0];
    /* NO EMPTY WAITED CELL (P-39, as drawn): a renewal whose day is behind it says "date passed"; a piece read on
       arrival says how long since it was read (its own `at`) */
    if ((it.kind === 'renewal' || it.kind === 'notice') && isFinite(d) && d < 0) P.when = _cnT('nd_when_passed');
    if (!P.when){ const t = Date.parse(String(it.at || it.since || '')); if (isFinite(t)) P.when = days(Math.max(0, Math.floor((Date.now() - t) / 864e5))); }
    P.read = _cnT('nd_read_' + r.agent);
    P.ref = _ndCall('agPieceRefHtml', it, '');
    P.line = _ndCall('agPieceLine', it, '');
    P.btn = 'look';
    P.attrs = `data-nd-look="${_cnE(it.key)}"`;
    /* a renewal's Open is its Decide (ndRowGo): it says what it spends, as Decide does */
    if (it.kind === 'renewal' || it.kind === 'notice') P.tip = _cnT('ins_need_go_terms');
    if (c){ P.name = _ndName(c); P.party = String(c.counterparty || '').trim(); }
    return P;
  }
  if (r.bundle){
    const names = [...new Set(r.bundle.map(y => String(y.x.c.counterparty || y.x.c.name || '').trim()).filter(Boolean))];
    P.title = _cnTn('nd_bundle_details', r.n, { n: r.n });
    P.deal = names.slice(0, 3).join(' · ') + (names.length > 3 ? ' · ' + _cnT('nd_and_more', { n: names.length - 3 }) : '');
    P.when = r.age != null ? days(r.age) : '';
    P.tag = _cnT('nd_bundle_tag', { n: r.n });
    P.btn = 'fill'; P.attrs = 'data-nd-bundle="details"';
    return P;
  }
  if (r.al){
    /* a bell signal of its own: its words, its contract, its own door (a.go) */
    const a = r.al, c = (a.id && typeof getContract === 'function') ? getContract(a.id) : null;
    P.title = String(a.text || '');
    /* its own line first — what came back, who asked, the note (owner, 13 Sep 2026: "what the other side did, in one line") — then the agreement */
    P.deal = [String(a.sub || ''), c ? [c.name, c.counterparty].filter(Boolean).join(' · ') : [a.name, a.ref].filter(Boolean).join(' · ')].filter(Boolean).join(' · ');
    /* good news stays green and flashes once on the sitting it is first seen (owner, 23 Aug 2026; the bell's own `news`) */
    P.good = a.tone === 'green'; P.news = !!a.news;
    if (a.hint) P.tip = String(a.hint);
    P.ref = (c && typeof refHtml === 'function') ? refHtml(c) : '';
    if (c){ P.name = _ndName(c); P.party = String(c.counterparty || '').trim(); P.note = String(a.sub || ''); }
    /* a duty's own day (the bell's reading, openObligations' `days`): "3 days late", never an empty Waited cell */
    if (a.kind === 'obligation' && a.days != null && isFinite(Number(a.days))){ const n = Number(a.days);
      P.when = n < 0 ? _cnTn('hb_days_late', -n, { n: -n }) : n === 0 ? _cnT('ins_days_today') : _cnTn('ins_need_in', n, { n }); P.late = n < 0; }
    P.btn = ND_AL_BTN[a.kind] || 'open';
    P.attrs = `data-nd-al="${_cnE(r.key)}"`;
    return P;
  }
  if (r.setup){ P.title = _cnTn('hb_setup_left', r.setup, { n: r.setup }); P.attrs = 'data-cn-setup'; return P; }
  if (r.company){
    /* THE COMPANY ROW KEEPS THE TABLE'S SHAPE (review of the merged pages, 22 Nov 2026): what waits, and under it the
       first thing in one line (never a sum of money: a clash names "the company's approval rule", `plain`); the
       Agreement column names where the work is, like every row's agreement; Waited says the oldest item's wait */
    P.title = _cnT('cn_company') + ' · ' + (r.company.length + (r.mail ? 1 : 0));
    const first = r.mail || r.company[0] || null;
    P.line = first ? String(first.plain || first.text || '').trim() : '';
    P.deal = P.line;
    P.name = _cnT('cn_company_where');
    P.when = r.age != null ? days(r.age) : _cnT('cn_company_open');
    P.attrs = 'data-cn-co'; return P;
  }
  const y = r.y;
  P.attrs = cnNeedDoorAttrs(y);
  if (y.k === 'note'){
    const n = y.n, text = String(n.title || n.body || '').replace(/\s+/g, ' ').trim();
    P.title = y.urgent ? _cnT('cn_need_note_late', { day: cnDayWords(n.reviewBy) }) : _cnT('cn_need_note');
    P.deal = text ? '“' + (text.length > 90 ? text.slice(0, 89).replace(/\s+\S*$/, '') + '…' : text) + '”' : '';
    P.who = _cnT('cn_need_note_only');
    P.when = y.urgent ? '' : _cnT('ins_days_today');
    return P;
  }
  if (y.k === 'req'){
    const R = y.r || {}, who = (R.by && R.by.name) || '';
    P.title = R._late === 'draft' ? _cnT('cn_need_ik_late', { title: R.title || '', n: (typeof intakeTargets === 'function' ? intakeTargets().draft : 5) })
      : R._check === 'q' ? _cnT('cn_need_ik_q', { first: _cnFirst((R.question && R.question.by && R.question.by.name) || ''), title: R.title || '' })
      : R._check === 'ask' ? _cnT('cn_need_ik_check', { title: R.title || '' })
      : R._check === 'change' ? _cnT('cn_need_ik_change', { first: _cnFirst(who), title: R.title || '' })
      : _cnT('cn_need_request', { ..._cnWho(_cnFirst(who)), title: R.title || '' });
    P.deal = R.counterparty || '';
    P.who = who;
    P.when = r.age != null ? days(r.age) : '';
    P.btn = 'answer';
    return P;
  }
  if (y.k === 'watch' && y.hit){
    /* a hit of an alert on a question: what happened, the contract and its party, when it arrived; its words ride as the
       row's quote (cn2QuoteOf); Open lands on the contract (watchHitGo) */
    const w = y.w || {}, h = y.hit, c = (typeof getContract === 'function') ? getContract(h.cid) : null;
    P.title = (typeof amwHitTitle === 'function') ? amwHitTitle(h) : '';
    P.deal = [c ? _ndName(c) : '', c ? String(c.counterparty || '').trim() : '', typeof amwArrived === 'function' ? amwArrived(h.at) : ''].filter(Boolean).join(' · ');
    P.tag = (typeof amwTagWords === 'function') ? amwTagWords(w) : '';
    P.btn = 'open';
    if (c){ P.name = _ndName(c); P.party = String(c.counterparty || '').trim(); P.ref = (typeof refHtml === 'function') ? refHtml(c) : ''; }
    return P;
  }
  if (y.k === 'watch'){
    const w = y.w || {};
    P.title = (typeof watchFiredWords === 'function') ? watchFiredWords(w) : '';
    P.deal = (typeof watchWords === 'function') ? _cnT('wt_bell_sub', { what: watchWords(w) }) : '';
    return P;
  }
  const x = y.x, c = x.c, it = x.it;
  P.title = cnNeedTitle(y);
  const pay = typeof fxIsPay === 'function' && fxIsPay(c);
  const party = String((pay && c.metadata && c.metadata.jobTitle) || c.counterparty || '').trim();
  P.deal = [c.name, party && !String(P.title).includes(party) ? party : '', (it.kind === 'approval' || it.kind === 'sign') && cnMayMoney(c) ? fmtMoneyShortOf(c) : ''].filter(Boolean).join(' · ');
  /* a colleague's hand-off carries their note first (the bell's own row did: "A pass is a hand-off") */
  if (it.kind === 'look' && it.note) P.deal = '\u201c' + String(it.note) + '\u201d · ' + P.deal;
  if (it.kind === 'look' && it.note) P.note = '\u201c' + String(it.note) + '\u201d';
  P.who = y.fw ? _cnT('cn_need_for', { who: _cnFirst(y.fw.name) }) : String(it.who || '');
  if (x.age != null) P.when = days(x.age);
  else if (it.kind === 'renewal' && it.d != null) P.when = it.d <= 0 ? _cnT('ins_days_today') : _cnTn('ins_need_in', it.d, { n: it.d });
  else { const due = String(it.due || '').slice(0, 10); P.when = /^\d{4}-\d{2}-\d{2}$/.test(due) ? _cnT('cn_due', { day: cnDayWords(due) }) : ''; }
  /* NO EMPTY WAITED CELL (P-39, as drawn; the fault logged 20 Nov 2026): the row's own age (ndWaitedDays, read in
     ndRead), the same number Needs you's head counts. A row with no such record stays empty. */
  if (!P.when && r.age != null) P.when = days(r.age);
  P.btn = ND_BTN[it.kind] || 'open';
  /* the button says what happens (Round 2, 24 Oct 2026): an approval asked of you is "Approve…" */
  if (it.kind === 'approval') P.btn = 'approve';
  P.name = _ndName(c); P.party = party;
  P.money = (it.kind === 'approval' || it.kind === 'sign') && cnMayMoney(c) ? fmtMoneyShortOf(c) : '';
  /* a renewal's Decide says it reads the contract again (the renewal's one door, needsYouGo) */
  if (it.kind === 'renewal') P.tip = _cnT('ins_need_go_terms');
  const priv = c.folder && typeof streamIsPrivate === 'function' && streamIsPrivate(c.folder)
    ? _cnPill('lock', _cnT('cn_private', { stream: ((typeof FOLDERS !== 'undefined' && FOLDERS[c.folder]) || {}).name || '' })) : '';
  const away = y.fw ? _cnPill('users', y.fw.until ? _cnT('cn_need_away', { who: _cnFirst(y.fw.name), day: cnDayWords(y.fw.until) }) : _cnT('cn_need_for', { who: _cnFirst(y.fw.name) })) : '';
  P.pills = away + priv; P.priv = priv;
  /* the contract's number in its one dress (refHtml) — the owner's "there is no contract number in the card", 8 Oct 2026 */
  P.ref = (typeof refHtml === 'function') ? refHtml(c) : _cnE((typeof contractRef === 'function') ? contractRef(c) : c.id);
  return P;
}
const _ndBtnHtml = (P, attrs) => `<button type="button" class="ui-btn ui-btn-sm nd-btn" ${attrs != null ? attrs : P.attrs}${P.tip ? ` title="${_cnE(P.tip)}"` : ''}>${_cnE(_cnT('nd_btn_' + P.btn))}</button>`;
const _ndStepHtml = P => P.step ? `<span class="nd-step" title="${_cnE(_cnT('nd_step_title', P.step))}">${_cnE(_cnT('nd_step', P.step))}</span>` : '';
const _ndTagHtml = P => P.tag ? `<span class="nd-tag">${_cnE(P.tag)}</span>` : '';

/* ---- HOME: THE TOP THREE OF EACH GROUP, EACH ROW TWO LINES ----
   Jambo's work first (his rows say what he read), then your move; a group
   holding more than three says "Show all N", which lands on the Board. */
function ndHomeRowHtml(r){
  const P = ndParts(r);
  /* THE AGREEMENT LEADS (Round 2, owner's yes 24 Oct 2026; reverses "the contract's number LEADS the line"):
     the name in black, then the number, the other side and the ask in grey. A row about no one
     contract keeps its own words first. Jambo's prepared piece says "Review", the act it opens. */
  const named = !!P.name;
  const head = named ? P.name : P.title;
  const party = P.party && ![P.name, P.title].some(t => String(t).toLowerCase().includes(P.party.toLowerCase())) ? P.party : '';
  const sub = named
    ? [P.ref, _cnE(party), _cnE(P.title), _cnE(P.note || ''), _cnE(P.money || '')].filter(Boolean).join(' · ')
    : (P.ref ? P.ref + ' · ' : '') + (r.g === 'jambo' ? `<i class="nd-read">${_cnE(_cnT('nd_read'))}</i> ${_cnE(P.read)}` : _cnE(P.deal));
  const hover = r.g === 'jambo' ? P.line : [_ndText(P.ref), P.deal].filter(Boolean).join(' · ');
  /* MORNING LIGHT'S ROW (round 2 of the Legora way; owner, 31 Oct 2026: "build both, green link as drawn"):
     the other side's initials lead it (Jambo's own work wears his mark), its kind is a tinted word at the head
     of its second line, and its verb is a green link at the end, pressing the same door the button did */
  /* the new look's (built behind the switch until Home is approved); today's row keeps its one grey button */
  const nl = typeof newLookOn === 'function' && newLookOn();
  const bP = r.g === 'jambo' ? Object.assign({}, P, { btn: 'review' }) : P;
  const btn = nl ? _ndLinkHtml(bP) : _ndBtnHtml(bP);
  return `<div class="cn-r nd-r${named ? ' nd-named' : ''}${P.good ? ' nd-good' : ''}${P.news ? ' nd-news' : ''}" data-nd-row="${_cnE(r.key)}"${hover ? ` title="${_cnE(hover)}"` : ''}>${nl ? ndAvHtml(r, P) : ''}<div class="cn-w"><b><span class="nd-t">${_cnE(head)}</span>${named ? '' : _ndStepHtml(P)}${_ndTagHtml(P)}${P.pills}</b><span>${nl ? ndKindHtml(r) : ''}${sub}</span></div>`
    + `<span class="nd-when${P.late ? ' cn-late' : ''}">${_cnE(P.when)}</span>${btn}</div>`;
}
/* the verb as a green link: the button's own words and door, dressed as a link (the row's one press) */
const _ndLinkHtml = P => `<button type="button" class="ui-link nd-btn nd-link" ${P.attrs}${P.tip ? ` title="${_cnE(P.tip)}"` : ''}>${_cnE(_cnT('nd_btn_' + P.btn))}</button>`;
/* whose it is: the other side's initials in their own washed tone (the list language, regAvatarHtml), Jambo's mark on his */
/* THE SAP WAY MARK ON HOME AND NEEDS YOU (owner, 9 Nov 2026: "Home (replacing the party initials)"; the new look):
   the shared mark (listSapMarkHtml) read off the one desk's own row: Jambo's piece a violet star, a good-news row a green
   tick, news of their move a steel i, everything else on this desk is your move, an amber ! (late too: never ruby) */
const ndSapKeyOf = (r, P) => r.g === 'jambo' ? 'jambo' : (P && P.good) ? 'done' : (P && P.news) ? 'them' : 'you';
const ndSapMarkHtml = (r, P) => (typeof listSapMarkHtml === 'function') ? listSapMarkHtml(ndSapKeyOf(r, P), _cnT('nd_kind_' + ndKindOfRow(r))) : '';
function ndAvHtml(r, P){
  if (typeof listSapOn === 'function' && listSapOn()) return ndSapMarkHtml(r, P);
  if (r.g === 'jambo') return `<span class="reg-av nd-av is-jambo" aria-hidden="true">${typeof icon === 'function' ? icon('sparkle', 'w-3.5 h-3.5') : ''}</span>`;
  /* the other side, else the agreement, else (a request) whoever asked; a row about no one has a quiet drawn mark, never letters read off its own title */
  const who = String(P.party || P.name || (r.y && r.y.k === 'req' ? P.who : '') || '').trim();
  if (who && typeof regAvatarHtml === 'function') return regAvatarHtml(who).replace('class="reg-av ', 'class="reg-av nd-av ');
  const ic = r.company ? 'building' : r.setup ? 'cog' : r.bundle ? 'list' : (r.y && r.y.k === 'note') ? 'pencil' : (r.y && r.y.k === 'watch') ? 'target' : 'info';
  return `<span class="reg-av nd-av is-none" aria-hidden="true">${typeof icon === 'function' ? icon(ic, 'w-3.5 h-3.5') : ''}</span>`;
}
/* its kind, in the one desk's own reading: late · prepared by Jambo · due this week · your move */
/* "this week": what falls in the next seven days (the bell's dots and the phone's order read it) */
const CN_WEEK_DAYS = 7;
function ndKindOfRow(r){
  if (r.late) return 'late';
  if (r.g === 'jambo') return 'jambo';
  const due = String((r.y && r.y.x && r.y.x.it && r.y.x.it.due) || '').slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(due) && typeof calToday === 'function'){
    const d = Math.round((new Date(due + 'T00:00:00') - new Date(calToday() + 'T00:00:00')) / 864e5);
    if (d >= 0 && d < CN_WEEK_DAYS) return 'week';
  }
  return 'you';
}
const ndKindHtml = r => { const k = ndKindOfRow(r); return `<span class="nd-kind is-${k}">${_cnE(_cnT('nd_kind_' + k))}</span>`; };

/* ---- THE BELL'S PANEL: ALL OF IT, IN HOME'S OWN ROWS ----
   The Alerts panel's Needs you tab (alertsPanelHtml, js/app.js): how many are
   late and how long the oldest has waited, then both groups whole, every row
   Home's own (ndHomeRowHtml) — no "Show all": the panel scrolls. */
function ndPanelHtml(D){
  const group = (g, L) => L.length ? `<div class="nd-g" data-nd-g="${g}"><span class="nd-g-t">${_cnE(_cnT('nd_g_' + g))}</span><span class="cn-n">· ${ndThings(L)}</span></div>${L.map(ndHomeRowHtml).join('')}` : '';
  const sum = ndSumWords(D);
  return (sum ? `<div class="nd-pan-sum">${_cnE(sum)}</div>` : '') + group('jambo', D.jambo) + group('you', D.you);
}

/* ---- THE BELL, THE NEW LOOK (round 7, as drawn) ----
   The same eight things Home lists (ndRead, in Home's own order, cn2Rows), each a dot in its kind's tone, what it
   is and where, and ONE Open that presses the row's own door; News under it, never counted (ndIsNews). */
/* a decision's colour on the bell: `tint` 'no' (declined, refused) light red, 'yes' (approved, allowed) light green */
function ndTintOf(a){ return a && a.tint === 'no' ? ' is-tint-no' : a && a.tint === 'yes' ? ' is-tint-yes' : ''; }
/* ---- THE BELL, THE LEGORA + STRIPE WAY (P-38, owner 20 Nov 2026) ----
   Chips All · Late · Your move · Jambo with their counts (a chip with nothing is not drawn); ONE small bar of what waits
   (red late, amber your move, violet Jambo prepared) with its legend; the rows grouped Late, Your move, Jambo, each a dot,
   what waits, the agreement and its number, when (red if late) and its OWN act as a small pill (the row's own door,
   ndParts' button word — never the same "Open" on every row); where the paper's words are known, they are quoted
   under it (cn2QuoteHtml). NO MONEY in the rows. News under it, never counted (ndIsNews). */
let _ndbChip = 'all';
const NDB_GROUPS = [['late', ['late']], ['you', ['you', 'week']], ['jambo', ['jambo']]];
function ndbGroupOf(k){ return k === 'late' ? 'late' : k === 'jambo' ? 'jambo' : 'you'; }
/* the act's word ON THE BELL, as drawn (P-38): a row's door is named for what it does there — Open what is late or
   yours to look at, Decide an approval (never "Approve…", which promises the yes before the reading); Jambo's pieces
   keep Look. The press is the row's own door either way (P.attrs). */
/* the agreement's number on the bell's line (as drawn: "Office Lease 2023 · MK-201"), from the row's own contract */
function ndbRefOf(r, P){
  const t = _ndText(P.ref || ''); if (t) return t;
  const c = (r.it && (r.it.c || (r.it.cid && typeof getContract === "function" ? getContract(r.it.cid) : null))) || (r.al && r.al.id && typeof getContract === 'function' ? getContract(r.al.id) : null);
  return c ? String(c.contractNo || c.id || '') : '';
}
function ndbBtnOf(btn, g){ return btn === 'approve' ? 'decide' : (btn === 'look' && g !== 'jambo') ? 'open' : btn; }
function ndBellNlHtml(D){
  const L = cn2Rows(D), news = D.news || [];
  /* THE BOARD'S OWN COUNT (ndWaitCounts): Jambo counts every piece he prepared, the late among them too */
  const n = (({ late, you, jambo }) => ({ late, you, jambo }))(ndWaitCounts(D));
  if (_ndbChip !== 'all' && !n[_ndbChip]) _ndbChip = 'all';
  const row = x => { const r = x.r, P = ndParts(r), g = ndbGroupOf(x.k);
    const title = P.title || P.name || '';
    /* the agreement and its number (never money); a row about no one contract keeps its own line */
    /* AS DRAWN (P-38): every row says "contract · reference" — Jambo's pieces about one agreement too ("Office Lease
       2023 · MK-201"); a piece about no one contract, and the company row, keep their own line */
    const sub = (r.g === 'jambo' && P.name) ? [P.name, ndbRefOf(r, P)].filter(Boolean).join(' · ')
      : (r.g === 'jambo' || r.company) ? _ndText(P.deal || P.line || '')
      : [P.note && !String(title).includes(P.note) ? P.note : '', P.name && P.name !== title ? P.name : (!P.name && P.deal && !String(title).includes(_ndText(P.deal)) ? _ndText(P.deal) : ''), ndbRefOf(r, P) && !String(title).includes(ndbRefOf(r, P)) ? ndbRefOf(r, P) : '', P.party && !String(title).includes(P.party) && !String(P.name).includes(P.party) ? P.party : ''].filter(Boolean).join(' \u00b7 ');
    /* A NO IS LIGHT RED, A YES LIGHT GREEN (owner, 17 Nov 2026), and the decider's note is quoted under it */
    const why = r.y && r.y.k === 'c' && r.y.x.it.kind === 'refused' && r.y.x.it.why ? '“' + String(r.y.x.it.why).slice(0, 140) + '”'
      : r.al && r.al.tint && r.al.sub ? String(r.al.sub) : '';
    const tint = ndTintOf(r.al || (r.y && r.y.k === 'c' && r.y.x.it.kind === 'refused' ? { tint: 'no' } : null));
    const quote = cn2QuoteHtml(r).replace(/^ · /, '');
    return `<div class="ndb-r${tint || (P.good ? ' nd-good' : '')}${P.news ? ' nd-news' : ''}" data-nd-row="${_cnE(r.key)}" data-ndb-g="${g}"><i class="ndb-dot is-${P.good ? 'good' : g}" aria-hidden="true"></i><div class="ndb-w"><b>${_cnE(title)}</b>${sub ? `<span>${_cnE(sub)}</span>` : ''}${quote ? `<span class="ndb-q">${quote}</span>` : ''}${why ? `<span class="ndb-note">${_cnE(why)}</span>` : ''}</div>`
      + `<div class="ndb-e">${P.when ? `<span class="ndb-when${P.late || g === 'late' ? ' is-late' : ''}">${_cnE(P.when)}</span>` : ''}<button type="button" class="ui-btn ui-btn-sm ndb-open" ${P.attrs}${P.tip ? ` title="${_cnE(P.tip)}"` : ''}>${_cnE(_cnT('nd_btn_' + ndbBtnOf(P.btn, g)))}</button></div></div>`; };
  const newsRow = (a, i) => `<button type="button" class="ndb-r is-news${ndTintOf(a)}" data-alert-i="${i}" data-alert-kind="${_cnE(a.kind || '')}"><i class="ndb-dot is-news" aria-hidden="true"></i><div class="ndb-w"><b>${_cnE(a.text || '')}</b>${(a.sub || a.name) ? `<span>${_cnE([a.name, a.sub].filter(Boolean).join(' \u00b7 '))}</span>` : ''}</div></button>`;
  /* YOUR ALERTS (Alert me when, as drawn): each hit of an alert on a question, first, under its own head — a red dot,
     what happened, the contract and its party, the paper's words with their §, the tag that opens the alert's page and
     Open that lands on the contract. Counted in All (the one desk's count), never in Your move. */
  const isHit = x => !!(x.r.y && x.r.y.k === 'watch' && x.r.y.hit);
  const hitRows = L.filter(isHit);
  const hitRow = x => { const r = x.r, P = ndParts(r), quote = cn2QuoteHtml(r).replace(/^ · /, ''), w = r.y.w;
    return `<div class="ndb-r ndb-amw" data-nd-row="${_cnE(r.key)}" data-ndb-g="alerts"><i class="ndb-dot is-late" aria-hidden="true"></i><div class="ndb-w"><b>${_cnE(P.title)}</b>${P.deal ? `<span>${_cnE(P.deal)}</span>` : ''}${quote ? `<span class="ndb-q">${quote}</span>` : ''}${P.tag ? `<button type="button" class="ndb-amw-tag" data-cn-amw="${_cnE(String(w.id))}">${_cnE(P.tag)}</button>` : ''}</div>`
      + `<div class="ndb-e"><button type="button" class="ui-link ndb-amw-open" ${P.attrs}>${_cnE(_cnT('nd_btn_open'))}</button></div></div>`; };
  const alertsHtml = hitRows.length && _ndbChip === 'all' ? `<div class="ndb-h" data-ndb-head="alerts">${_cnE(_cnT('amw_bell_head'))}</div>${hitRows.map(hitRow).join('')}` : '';
  const all = L.length;
  const chip = (k, m) => `<button type="button" class="ndb-chip${_ndbChip === k && k !== 'all' ? ' is-narrow' : ''}" data-ndb-chip="${k}" aria-pressed="${_ndbChip === k}">${_cnE(_cnT('ndb_chip_' + k))} <span>${m}</span></button>`;
  const head = all ? `<div class="ndb-chips" role="group" aria-label="${_cnE(_cnT('ap_scope_you'))}">${chip('all', all)}${['late', 'you', 'jambo'].filter(k => n[k]).map(k => chip(k, n[k])).join('')}</div>`
    + `<div class="ndb-bar" aria-hidden="true">${['late', 'you', 'jambo'].filter(k => n[k]).map(k => `<i class="is-${k}" style="flex:${n[k]}"></i>`).join('')}</div>`
    + `<div class="ndb-legend">${['late', 'you', 'jambo'].filter(k => n[k]).map(k => `<span><i class="is-${k}" aria-hidden="true"></i>${_cnE(_cnTn('ndb_leg_' + k, n[k], { n: n[k] }))}</span>`).join('')}</div>` : '';
  /* on All each row stands once, in its group; the Jambo chip lists every piece he prepared, as its count says */
  const groups = alertsHtml + NDB_GROUPS.filter(([g]) => _ndbChip === 'all' || _ndbChip === g).map(([g, ks]) => { const G = L.filter(x => !isHit(x) && ((_ndbChip === 'jambo' && g === 'jambo') ? x.r.g === 'jambo' : ks.includes(x.k)));
    return G.length ? `<div class="ndb-h" data-ndb-head="${g}">${_cnE(_cnT('ndb_g_' + g))}</div>${G.map(row).join('')}` : ''; }).join('');
  return `<div class="ndb">${all ? head + groups : `<p class="ndb-none">${_cnE(_cnT('ap_nothing_needs_you'))}</p>`}`
    + (news.length && _ndbChip === 'all' ? `<div class="ndb-h">${_cnE(_cnT('ndb_news'))}</div>${news.map(newsRow).join('')}` : '') + `</div>`;
}
/* ---- THE BOARD: ALL OF IT, UNDER YOUR BOOK ----
   Tabs (All · Your move · Jambo prepared), the kinds there are (a kind with
   nothing in the tab is not listed), a find box, five columns, twelve rows at
   a time. Jambo's rows open his piece IN PLACE under the row (Look, the
   piece's own body and acts: opts.look); every other row presses its door. */
function ndKindsOf(L){
  const one = typeof newLookOn === 'function' && newLookOn();
  const by = {}; L.forEach(r => { by[r.kind] = (by[r.kind] || 0) + (one ? 1 : r.n); });
  return ND_KINDS.filter(k => by[k]).map(k => ({ k, n: by[k] }));
}
/* the Board's own share of the reading: a brand-new workspace's "Finish setting up" row stays Home's — the empty
   Board stands its own setup door (hbSetupDoorHtml), never a second one */
function ndOnBoard(D){ const you = D.you.filter(r => !r.setup); return { jambo: D.jambo, you, n: ndRowsN(D.jambo) + ndRowsN(you) }; }
/* LATE IS A CHIP OF ITS OWN (P-39, the Legora + Stripe way): the late of both groups; Your move is yours not late */
/* AN ALERT'S HIT IS NEWS FOR YOU, NOT YOUR MOVE (review of 23 Nov 2026): counted in All, never under Your move —
   on the Board as in the bell, so the number on each door is the list behind it */
const ndIsAlertHit = r => !!(r && r.y && r.y.k === 'watch' && r.y.hit);
const ndYourMove = B => B.you.filter(r => !r.late && !ndIsAlertHit(r));
/* A PRICE RISE IS WARNED BEFORE IT TAKES EFFECT (owner, 1 Dec 2026, as drawn the Legora + Stripe way; js/pricerise.js): a
   confirmed price duty's row reads its own price reading — its badge (Object by … / In N days), the paper's words with
   what moves marked, and its acts (Check the price · Accept); its own chip, "Price rises", counts only them */
function ndPriceOf(r){
  const a = r && r.al; if (!a || a.kind !== 'obligation' || a.obId == null || typeof priceDutyOf !== 'function') return null;
  const c = (a.id && typeof getContract === 'function') ? getContract(a.id) : null; if (!c) return null;
  const o = (Array.isArray(c.obligations) ? c.obligations : []).find(x => x && String(x.id) === String(a.obId)); if (!o) return null;
  const P = priceDutyOf(o, typeof todayISO === 'function' ? todayISO() : undefined);
  return P ? { c, o, P } : null;
}
const ndIsPrice = r => !!ndPriceOf(r);
/* the badge a price row wears: the last day to object while it is ahead, else how far the new price is */
/* a badge's day is short (2 Dec): the badge never cuts its own words */
const ndPrDay = d => { try { return new Date(String(d).slice(0, 10) + 'T00:00:00Z').toLocaleDateString(typeof langLocale === 'function' ? langLocale() : undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' }); } catch (_){ globalThis.hatiQuiet?.('views/counter:ndPrDay', _); return d; } };
function ndPriceBadge(X){
  const P = X.P, day = ndPrDay;
  if (P.objectBy && P.days != null && P.days >= 0) return { cls: 'is-pr-object', w: _cnT('nd_pr_object', { d: day(P.objectBy) }) };
  return { cls: 'is-pr-in', w: P.effDays != null && P.effDays >= 0 ? _cnTn('nd_pr_in', P.effDays, { n: P.effDays }) : _cnT('nd_pr_taken') };
}
/* the paper's words with what moves marked (escaped first, then the one marked run) */
function ndPriceQuoteHtml(X){
  const o = X.o, sec = o.clause ? '§' + String(o.clause).replace(/^§\s*/, '') : '';
  let q = _cnE(String(o.quote || '').replace(/\s+/g, ' ').trim()), m = _cnE(X.P.mark || '');
  if (m && q.includes(m)) q = q.replace(m, `<mark class="nd-pr-mark">${m}</mark>`);
  return q ? `${sec ? `<b class="cn2-sec">${_cnE(sec)}</b> ` : ''}<q class="cn2-src">${q}</q>` : '';
}
function ndPriceActsHtml(r){
  return `<span class="nd-pr-acts"><button type="button" class="ui-link" data-nd-pr-check="${_cnE(r.key)}">${_cnE(_cnT('nd_pr_check'))}</button><i aria-hidden="true">·</i><button type="button" class="ui-link" data-nd-pr-accept="${_cnE(r.key)}">${_cnE(_cnT('nd_pr_accept'))}</button></span>`;
}
function ndInTab(D){ const B = ndOnBoard(D); if (_nd.tab === 'price') return B.jambo.concat(B.you).filter(ndIsPrice); return _nd.tab === 'jambo' ? B.jambo : _nd.tab === 'late' ? B.jambo.concat(B.you).filter(r => r.late) : _nd.tab === 'you' ? ndYourMove(B) : B.jambo.concat(B.you); }
/* the row's status, as its soft badge says it: Late, Your move, Jambo prepared */
function ndStatusOf(r){ return r.late ? 'late' : r.g === 'jambo' ? 'jambo' : 'you'; }
/* ONE COUNT OF WHAT WAITS, EVERYWHERE IT IS SAID (review of the merged pages, 22 Nov 2026: the panel's ring said "3
   Jambo" and the bell's chip "Jambo 3" while Needs you said "Jambo prepared 5"): All, Late (late of both groups),
   Your move (yours not late) and Jambo (EVERY piece he prepared, late or not — the list his chip opens). The Board's
   chips, the panel's ring and its headline, and the bell's chips all read this one function, so the number on a door
   is the list behind it. A late piece is counted under Late and under Jambo: both lists hold it. */
function ndWaitCounts(D){
  const B = ndOnBoard(D || ndRead()), all = B.jambo.concat(B.you);
  return { all: ndRowsN(all), late: ndRowsN(all.filter(r => r.late)), price: ndRowsN(all.filter(ndIsPrice)), you: ndRowsN(ndYourMove(B)), jambo: ndRowsN(B.jambo) };
}
function ndBoardList(D){
  let L = ndInTab(D);
  if (_nd.kind !== 'any') L = L.filter(r => r.kind === _nd.kind);
  const q = String(_nd.q || '').trim().toLowerCase();
  if (q) L = L.filter(r => { const P = ndParts(r); return [P.title, P.deal, P.who, _ndText(P.ref)].join(' ').toLowerCase().includes(q); });
  /* All: the late first, then Jambo's, then yours — each in its own order */
  if (_nd.tab === 'all') L = L.map((r, i) => ({ r, i })).sort((a, b) => (Number(!!b.r.late) - Number(!!a.r.late)) || (a.i - b.i)).map(o => o.r);
  return L;
}
function ndBoardRowHtml(r, opts){
  const P = ndParts(r);
  const piece = r.g === 'jambo';
  const PR = piece ? null : ndPriceOf(r), prB = PR ? ndPriceBadge(PR) : null, prOn = !!PR && _nd.tab === 'price' && ndPricePickKey() === r.key;
  const look = piece && opts && typeof opts.look === 'function' ? opts.look(r.it) : '';
  const btn = piece
    ? `<button type="button" class="ui-btn ui-btn-sm nd-btn${look ? ' is-on' : ''}" data-hb-ag-look="${_cnE(r.it.key)}" aria-expanded="${!!look}">${_cnE(_cnT('nd_btn_look'))}</button>`
    /* the row's act as drawn (P-39: Look · Decide · Open · Approve · Fill in): the word without its "…" (the phone's own
       reading, mNlRowOf), so a small pill never cuts it */
    : PR ? ndPriceActsHtml(r) : _ndBtnHtml(P).replace(/\u2026<\/button>$/, '</button>');
  return `<div class="nd-br${PR ? ' is-price' : ''}${prOn ? ' is-chosen' : ''}${look ? ' is-look' : ''}${P.good ? ' nd-good' : ''}${P.news ? ' nd-news' : ''}" data-nd-row="${_cnE(r.key)}"${piece ? ` data-hb-ag-item="${_cnE(r.it.key)}" data-nd-agent="${_cnE(r.agent)}"` : ''}>`
    /* THE LEGORA + STRIPE WAY (P-39): what waits, and under it the paper's words where they are known (cn2QuoteHtml); a
       soft status badge; the agreement and its number, NEVER MONEY */
    + `<span class="nd-c nd-c-what"${piece && P.line ? ` title="${_cnE(P.line)}"` : ''}>${typeof listSapOn === 'function' && listSapOn() ? ndSapMarkHtml(r, P) : ''}<span class="nd-what-w"><b>${_cnE(P.title)}</b>${(() => { const q = PR ? ndPriceQuoteHtml(PR) : (typeof cn2QuoteHtml === 'function' ? cn2QuoteHtml(r) : '').replace(/^ · /, ''); return q ? `<span class="nd-q">${q}</span>` : (r.company && P.line ? `<span class="nd-sub" title="${_cnE(P.line)}">${_cnE(P.line)}</span>` : ''); })()}</span>${_ndTagHtml(P)}${P.priv}</span>`
    + (prB ? `<span class="nd-c nd-c-st"><span class="nd-st ${prB.cls}">${_cnE(prB.w)}</span></span>` : `<span class="nd-c nd-c-st"><span class="nd-st is-${ndStatusOf(r)}">${_cnE(_cnT('ndb_g_' + ndStatusOf(r)))}</span></span>`)
    /* the number first and never cut; the name gives way with "…" (owner, 23 Oct 2026) */
    /* AS DRAWN (P-39, owner 21 Nov 2026): the agreement's name, then its number — "Office Lease 2023 · MK-201"; the
       name gives way with "…", the number is never cut (reverses 23 Oct's number-first) */
    + (() => { const deal = P.name || P.deal, ref = P.ref || ''; return `<span class="nd-c nd-c-deal" title="${_cnE([deal, _ndText(ref)].filter(Boolean).join(' · '))}">${deal ? `<span class="nd-deal-t">${_cnE(deal)}</span>` : ''}${ref && deal ? '<i class="nd-dot" aria-hidden="true">·</i>' : ''}${ref}</span>`; })()
    /* no "Who or what asked" column (owner, 24 Oct 2026): empty on most rows; the search still reads it */
    + `<span class="nd-c nd-c-when${P.late ? ' cn-late' : ''}">${_cnE(P.when)}</span><span class="nd-c nd-c-next">${btn}</span>${look}</div>`;
}
function ndBoardRowsHtml(D, opts){
  const L = ndBoardList(D);
  if (!L.length) return `<div class="nd-none">${_cnE(_cnT(ndInTab(D).length ? 'nd_none_found' : 'cn_nothing'))}</div>`;
  const cap = ND_PAGE * (1 + (_nd.more || 0));
  const shown = L.slice(0, cap), rest = L.slice(cap);
  let foot = '';
  if (rest.length){
    const by = ndKindsOf(rest).map(x => (x.k === 'jambo' ? _cnT('nd_k_jambo') : _cnT('nd_k_' + x.k)).toLowerCase() + ' ' + x.n);
    foot = `<div class="nd-more"><button type="button" class="ui-link" data-nd-more>${_cnE(_cnTn('cn_show_more', Math.min(ND_PAGE, rest.length), { n: Math.min(ND_PAGE, rest.length) }))}</button><span>${_cnE(_cnT('nd_next', { list: by.join(' · ') }))}</span></div>`;
  }
  return shown.map(r => ndBoardRowHtml(r, opts)).join('') + foot;
}
function ndBoardHtml(opts){
  const o = opts || {};
  const D = ndRead();
  const B = ndOnBoard(D);
  /* nothing waits: no card (the least attention), unless the foot has news of what was done */
  if (!B.n && !o.keep) return '';
  const inTab = ndInTab(D);
  const kinds = ndKindsOf(inTab);
  if (_nd.kind !== 'any' && !kinds.some(x => x.k === _nd.kind)) _nd.kind = 'any';
  const sum = [_cnTn('nd_things', B.n, { n: B.n }), ndSumWords(D)].filter(Boolean).join(' · ');
  /* ("Home shows the top N · this is all of it" went with Home, 10 Nov 2026: the card is the whole list, said once) */
  /* chips with their counts, a soft dot of their colour (P-39); a chip with nothing in it is not drawn (but All) */
  const tab = (k, n) => (k !== 'all' && !n && _nd.tab !== k) ? '' : `<button type="button" class="nd-tab is-chip${_nd.tab === k ? ' on' : ''}${_nd.tab === k && k !== 'all' ? ' is-narrow' : ''}" data-nd-tab="${k}" aria-pressed="${_nd.tab === k}">${k === 'late' ? `<i class="nd-st-dot is-${k}" aria-hidden="true"></i>` : ''}${_cnE(_cnT(k === 'late' ? 'ndb_chip_late' : 'nd_tab_' + k))} <span class="nd-tab-n">${n}</span></button>`;
  const W = ndWaitCounts(D);
  const chip = (k, n) => `<button type="button" class="nd-chip${_nd.kind === k ? ' on' : ''}" data-nd-kind="${k}" aria-pressed="${_nd.kind === k}">${_cnE(_cnT('nd_k_' + k))}${n != null ? ' ' + n : ''}</button>`;
  const jamboOn = _nd.tab === 'jambo' || _nd.kind === 'jambo';
  /* THE FOLD COMES BACK, AS AN ARROW (owner, 27 Nov 2026: "Add a feature to minimize needs chart in the board page";
     reverses P-39's "no Hide" of 20 Nov): the new look draws the minimise arrow at the head's right end (ndFoldArrowHtml,
     the panels' own chevron), the old look keeps its Hide; the head keeps the title and the count either way */
  const arrow = typeof window.newLookOn === 'function' && newLookOn();
  const folded = ndFolded();
  return `<section class="hb-card nd-card${folded ? ' is-folded' : ''}" id="hm-agents"><header class="hb-ch"><span class="hb-ct">${_cnE(_cnT('hb_ny_title'))}</span><span class="hb-cs">${_cnE(sum)}</span><span class="hb-grow"></span>${arrow ? ndFoldArrowHtml(folded) : ndFoldBtnHtml(folded)}</header>`
    + `<div class="nd-main" id="nd-main"${folded ? ' hidden' : ''}><div class="nd-bar"><div class="nd-tabs">${tab('all', W.all)}${tab('late', W.late)}${tab('price', W.price)}${tab('you', W.you)}${tab('jambo', W.jambo)}</div>`
    + `<input type="search" id="nd-q" class="nd-find" autocomplete="off" placeholder="${_cnE(_cnT('nd_find_ph'))}" aria-label="${_cnE(_cnT('nd_find_label'))}" value="${_cnE(_nd.q)}"></div>`
    + (kinds.length > 1 ? `<div class="nd-chips">${chip('any', null)}${kinds.map(x => chip(x.k, x.n)).join('')}</div>` : '')
    + (jamboOn && o.chase ? o.chase : '')
    + `<div class="nd-cols"><span>${_cnE(_cnT('nd_col_what'))}</span><span>${_cnE(_cnT('nd_col_status'))}</span><span>${_cnE(_cnT('nd_col_deal'))}</span><span>${_cnE(_cnT('nd_col_when'))}</span><span aria-label="${_cnE(_cnT('nd_col_next'))}"></span></div>`
    + `<div class="nd-rows" id="nd-rows">${ndBoardRowsHtml(D, o)}</div>${o.foot || ''}</div></section>`;
}
/* the price row chosen on the Price rises chip (the first until one is pressed): the panel beside the Board reads it */
function ndPricePickKey(){
  if (_nd.tab !== 'price') return null;
  let L = []; try { L = ndBoardList(ndRead()); } catch (_){ globalThis.hatiQuiet?.('views/counter:ndPricePickKey', _); L = []; }
  const hit = L.find(r => r.key === _nd.prPick) || L[0];
  return hit ? hit.key : null;
}
/* THE PANEL, AS DRAWN: the badge and the agreement, the paper's words with what moves marked, a timeline from "found" to
   "takes effect", and the acts. Only on the Price rises chip; nothing new is stored. */
function ndPricePanelHtml(){
  if (_nd.tab !== 'price') return '';
  const k = ndPricePickKey(); if (!k) return '';
  let r = null; try { const D = ndRead(); r = D.jambo.concat(D.you).find(x => x.key === k) || null; } catch (_){ globalThis.hatiQuiet?.('views/counter:ndPricePanelHtml', _); r = null; }
  const X = r ? ndPriceOf(r) : null; if (!X) return '';
  const B = ndPriceBadge(X), day = d => ((typeof window.fmtDocDate === 'function' && window.fmtDocDate(d)) || d), o = X.o, P = X.P;
  const at = d => { const v = String(d || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? ' · ' + day(v) : ''; };
  const step = (cls, w) => `<li><i class="${cls}" aria-hidden="true"></i><span>${w}</span></li>`;
  const tl = [step('done', _cnE(_cnT('nd_pr_found')) + _cnE(at(o.readAt))), step('done', _cnE(_cnT('nd_pr_confirmed')) + _cnE(at(o.addedAt || o.createdAt)))];
  if (P.objectBy) tl.push(step(P.days != null && P.days >= 0 ? 'now' : 'done', `<b>${_cnE(_cnT('nd_pr_last'))} · ${_cnE(day(P.objectBy))}</b>`));
  tl.push(step('', _cnE(_cnT('nd_pr_takes')) + ' · ' + _cnE(day(P.effective))));
  return `<div class="nd-pr-panel" data-nd-pr-panel="${_cnE(k)}"><div class="nd-pr-top"><span class="nd-st ${B.cls}">${_cnE(B.w)}</span><b>${_cnE(X.c.name || '')}</b></div>`
    + `<div class="nd-pr-quote">${ndPriceQuoteHtml(X)}</div><ul class="nd-pr-tl">${tl.join('')}</ul>`
    + `<div class="nd-pr-btns"><button type="button" class="ui-btn ui-btn-primary ui-btn-sm" data-nd-pr-check="${_cnE(k)}">${_cnE(_cnT('nd_pr_check'))}</button><button type="button" class="ui-btn ui-btn-sm" data-nd-pr-accept="${_cnE(k)}">${_cnE(_cnT('nd_pr_accept'))}</button></div></div>`;
}
/* Check the price: the duty's own door (its contract's Duties page); Accept: the duty is done, by its one writer */
function ndPriceGo(key, act){
  let r = null; try { const D = ndRead(); r = D.jambo.concat(D.you).find(x => x.key === key) || null; } catch (_){ globalThis.hatiQuiet?.('views/counter:ndPriceGo', _); r = null; }
  const X = r ? ndPriceOf(r) : null; if (!X) return false;
  if (act === 'accept'){
    if (typeof mayActOn === 'function' && !mayActOn(X.c)){ if (typeof toast === 'function') toast(_cnT('viewer_reads_only'), 'warn'); return false; }
    if (typeof toggleObligationById === 'function') toggleObligationById(X.c.id, X.o.id);
    ndBoardRepaint(); return true;
  }
  if (r.al && typeof r.al.go === 'function'){ r.al.go(); return true; }
  return false;
}
/* ---- THE CARD FOLDS TO ITS HEAD (owner, 25 Oct 2026: "add the ability for the needs you card to be able to be
   minimized") ----
   Hide on the card's own head line folds everything under it away, as the Insights card beside it does (the same
   button, the same words, the same store: the Board's own state, hbS().ndFold, kept for this person by hbSave).
   The head keeps the title and how many things wait, so nothing owed drops out of the count; Show opens it again
   (PRESS IT AGAIN AND IT CLOSES). Every door that sends you to the card (Show all N, Look, the bell's row) opens
   it first, so a door always lands on rows (ndShow). No band, no second door. The phone has no card to fold. */
function ndFolded(){ try { return typeof window.hbS === 'function' && !!hbS().ndFold; } catch (_){ globalThis.hatiQuiet?.('views/counter:ndFolded', _); return false; } }
function ndFoldSet(on){ try { if (typeof window.hbS !== 'function') return; const st = hbS(); if (!!st.ndFold === !!on) return; st.ndFold = !!on; if (typeof window.hbSave === 'function') hbSave(); } catch (_){ globalThis.hatiQuiet?.('views/counter:ndFoldSet', _);} }
function ndFoldBtnHtml(folded){
  return `<button type="button" class="hb-btn is-sm nd-fold" data-nd-fold aria-expanded="${!folded}" aria-controls="nd-main" aria-label="${_cnE(_cnT(folded ? 'nd_fold_open' : 'nd_fold_shut'))}">${_cnE(_cnT(folded ? 'hb_ins_show' : 'hb_ins_hide'))}</button>`;
}
/* the new look's minimise arrow: down while open (it folds the card away), up while folded; the same press, the same store */
function ndFoldArrowHtml(folded){
  const w = _cnE(_cnT(folded ? 'nd_fold_open' : 'nd_fold_shut'));
  const ic = typeof window.icon === 'function' ? icon(folded ? 'chevD' : 'chevU', 'w-4 h-4') : (folded ? '\u25BE' : '\u25B4');
  return `<button type="button" class="ui-btn ui-btn-plain ui-btn-sm ui-btn-icon nd-fold-arrow" data-nd-fold aria-expanded="${!folded}" aria-controls="nd-main" aria-label="${w}" title="${w}">${ic}</button>`;
}
/* fold or open, then the Board draws the card again (its head's words follow the fold) */
function ndFoldApply(on){ ndFoldSet(!!on); ndBoardRepaint(); return true; }
/* the find box narrows the rows only: the box being typed in is never redrawn */
function ndRowsRepaint(){
  const el = document.getElementById('nd-rows'); if (!el) return;
  const o = (typeof window.hbNdOpts === 'function') ? hbNdOpts() : {};
  el.innerHTML = ndBoardRowsHtml(ndRead(), o);
}
function ndBoardRepaint(){ if (typeof hbPaintBoard === 'function') try { hbPaintBoard(); } catch (_){ globalThis.hatiQuiet?.('views/counter:ndBoardRepaint', _);} }
/* "Show all N" and Look from Home, and every door onto the card: the Board,
   the tab named, the row named in view (twelve more at a time until it is) */
function ndShow(tab, key){
  /* a door onto the card lands on its rows: a folded card is opened first */
  if (ndFolded()) ndFoldSet(false);
  _nd = { tab: ['all', 'late', 'price', 'you', 'jambo'].includes(tab) ? tab : 'all', kind: 'any', q: '', more: 0 };
  if (key){ const L = ndBoardList(ndRead()); const i = L.findIndex(r => r.key === key || (r.it && r.it.key === key)); if (i >= ND_PAGE) _nd.more = Math.floor(i / ND_PAGE); }
}
function ndOpenBoard(tab, key){
  ndShow(tab, key ? 'p:' + key : null);
  if (key && typeof window.hbAgLookSet === 'function') hbAgLookSet(key);
  if (typeof hbOpenAgent === 'function') return hbOpenAgent(null, key || null);
  return false;
}
function ndPlace(){ return { tab: _nd.tab, kind: _nd.kind, q: _nd.q }; }
function ndPlacePut(p){
  if (!p || typeof p !== 'object') return;
  _nd = { tab: ['all', 'late', 'price', 'you', 'jambo'].includes(p.tab) ? p.tab : 'all', kind: ND_KINDS.includes(p.kind) ? p.kind : 'any', q: String(p.q || '').slice(0, 120), more: 0 };
}
/* the bundled details: the very contracts the row counted, on the Contracts list */
function ndBundleGo(){
  const r = ndRead().you.find(x => x.bundle); if (!r) return false;
  const ids = r.bundle.map(y => y.x.c.id);
  if (typeof regShowOnly === 'function'){ regShowOnly(ids, _cnT('nd_bundle_said')); return true; }
  return false;
}
/* ==== THE ONE DESK'S READINGS THAT OUTLIVED HOME (owner, 10 Nov 2026: "Home page should be removed / deleted") ====
   The Home page is gone: signing in, the HaTi mark, "home" typed and every old link land on the Board, whose head greets
   you (hbBoardHeadHtml). What stays here is what the Board, the bell and the phone read: the one list in Home's old
   order (cn2Rows), the greeting (cn2Greet), its sentence (cn2Say) and the paper's words on a row (cn2QuoteHtml). */
const CN2_RANK = { late: 0, you: 1, jambo: 2, week: 3 };
/* the one list: late, then your move, then Jambo's prepared work, then what falls this week; the desk's own order inside each */
function cn2Rows(D){
  return D.jambo.concat(D.you).filter(r => !r.setup).map((r, i) => ({ r, i, k: ndKindOfRow(r) }))
    .sort((a, b) => ((CN2_RANK[a.k] ?? 1) - (CN2_RANK[b.k] ?? 1)) || (a.i - b.i));
}
function cn2Name(){ const me = (typeof currentUser === 'function') ? currentUser() : null; return String((me && me.name) || '').trim().split(/\s+/)[0] || _cnT('home_greet_there'); }
function cn2Greet(){ const h = new Date().getHours(); return _cnT(h < 12 ? 'cn2_greet_m' : h < 18 ? 'cn2_greet_a' : 'cn2_greet_e', { name: cn2Name() }); }
/* the sentence under the greeting, counted from the list: "1 thing is late, 4 wait on you and I prepared 2 for you." */
function cn2Say(L){
  const n = k => L.filter(x => x.k === k).length;
  /* ONE COUNT (the harmony review, owner's yes 9 Nov 2026): with more than one kind, the sentence leads with the whole
     ("11 wait on you: 7 are your move and I prepared 4"), the same number Jambo's panel and the foot say */
  const many = [n('late'), n('you') + n('week'), n('jambo')].filter(Boolean).length > 1;
  const parts = [n('late') ? _cnTn('cn2_s_late', n('late'), { n: n('late') }) : '', n('you') + n('week') ? _cnTn(many ? 'cn2_s_yours' : 'cn2_s_you', n('you') + n('week'), { n: n('you') + n('week') }) : '',
    n('jambo') ? _cnTn('cn2_s_jambo', n('jambo'), { n: n('jambo') }) : ''].filter(Boolean);
  if (!parts.length) return _cnT('cn2_s_none');
  const all = parts.length > 1 ? parts.slice(0, -1).join(', ') + _cnT('cn2_s_and') + parts[parts.length - 1] : parts[0];
  const s = many ? _cnTn('cn2_s_you', L.length, { n: L.length }) + ': ' + all : all;
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}
/* THE PAPER'S WORDS, ONLY WHERE THEY ARE KNOWN (owner's answer 3): their changes quote the words they propose; owed
   details name the section their blanks stand in; every other row says only what waits */
/* THE PAPER'S WORDS UNDER A ROW, AS DRAWN (P-38, P-39: "§ 2 · “The lease ends on 11 October 2026”", one line ending
   in "…"): read off the record only, never guessed — their waiting change's new words; a renewal's own term sentence
   (hbRdnTermQuote: the sentence on the paper that carries the end date's year); a duty's own quote and clause (the
   bell's overdue duty, a chase); a departure from our standards the approval is about. NEVER MONEY: an approval's
   value is not looked for on the paper. Each { sec, w }; a row with no words on record gets none. */
function cn2QuoteOf(r){
  const secOf = v => { const m = String(v == null ? '' : v).trim().match(/^§?\s*(\d+(?:\.\d+)*)/); return m ? '§ ' + m[1] : ''; };
  const clean = t => String(t || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[“"]|[”"]$/g, '');
  const term = c => { try { const q = typeof window.hbRdnTermQuote === 'function' ? hbRdnTermQuote(c) : null; return q && q.w ? [{ sec: q.sec || '', w: clean(q.w) }] : []; } catch (_){ globalThis.hatiQuiet?.('views/counter:term', _); return []; } };
  const duty = (c, id) => { const o = (Array.isArray(c && c.obligations) ? c.obligations : []).find(x => x && id != null && String(x.id) === String(id));
    return o && o.quote ? [{ sec: secOf(o.clause), w: clean(o.quote) }] : []; };
  if (r && r.g === 'jambo'){
    const it = r.it || {}, c = it.c || (it.cid && typeof getContract === 'function' ? getContract(it.cid) : null); if (!c) return [];
    if (it.kind === 'renewal' || it.kind === 'notice') return term(c);
    if (it.ob && it.ob.quote) return [{ sec: secOf(it.ob.clause), w: clean(it.ob.quote) }];
    return [];
  }
  if (r && r.al){
    const a = r.al, c = a.id && typeof getContract === 'function' ? getContract(a.id) : null; if (!c) return [];
    if (a.kind === 'obligation') return duty(c, a.obId);
    if (a.kind === 'renewal' && !a.ends) return term(c);
    return [];
  }
  if (r && r.y && r.y.k === 'watch' && r.y.hit){ const h = r.y.hit; return h.quote ? [{ sec: secOf(h.clause), w: clean(h.quote) }] : []; }
  const y = r && r.y, x = y && y.x, c = x && x.c, it = x && x.it; if (!c || !it) return [];
  if (it.kind === 'quiet'){
    return (Array.isArray(c.changes) ? c.changes : []).filter(ch => ch && ch.authorSide === 'counterparty' && ch.status === 'pending' && ch.newText).slice(0, 2)
      .map(ch => { const lab = String(ch.clauseLabel || ''), m = lab.match(/^\s*(\d+(?:\.\d+)*)[.)]?\s*(.*)$/);
        return { sec: m ? '§ ' + m[1] + (m[2] ? ' ' + m[2].charAt(0) + m[2].slice(1).toLowerCase() : '') : lab, w: clean(ch.newText) }; });
  }
  if (it.kind === 'renewal') return term(c);
  if (it.kind === 'approval'){
    const v = ((c.playbook && Array.isArray(c.playbook.verdicts)) ? c.playbook.verdicts : []).find(d => d && d.status === 'deviation' && d.quote && !(d.accepted && d.accepted.at));
    return v ? [{ sec: secOf(v.clause || v.section || v.clauseLabel), w: clean(v.quote) }] : [];
  }
  if (it.kind === 'details' && typeof contractBlanks === 'function'){
    let B = []; try { B = contractBlanks(c).filter(b => b && !b.value && b.section); } catch (_){ globalThis.hatiQuiet?.('views/counter:cn2QuoteOf', _); B = []; }
    return [...new Set(B.map(b => b.section))].slice(0, 2).map(t => ({ sec: t, w: '' }));
  }
  return [];
}
function cn2QuoteHtml(r){
  let Q = []; try { Q = cn2QuoteOf(r); } catch (_){ globalThis.hatiQuiet?.('views/counter:cn2QuoteHtml', _); Q = []; }
  return Q.map(q => ` · ${q.sec ? `<b class="cn2-sec">${_cnE(q.sec)}</b>` : ''}${q.sec && q.w ? ' · ' : ''}${q.w ? `<q class="cn2-src">${_cnE(q.w)}</q>` : ''}`).join('');
}

/* COMPANY NEEDS YOU LANDS ON THE EXACT JOB (owner, 16 Nov 2026): one job opens that job; several open Settings
   landed on the first (stNeedGo, Settings' own doors); the email warning alone is its own job (the Outbox) */
function cnCompanyGo(r){
  const R = (r && r.company) || cnCompany(), mail = r ? r.mail : null;
  if (mail && !R.length && typeof mail.go === 'function'){ mail.go(); return true; }
  const one = R.length === 1 && !mail;
  if (typeof stNeedGo === 'function') return stNeedGo(one ? R[0].key : null) !== false;
  if (typeof openSettingsAt === 'function') openSettingsAt('company');
  return true;
}
/* A ROW PRESSED OUTSIDE THE BOARD'S CARD GOES WHERE ITS WORK IS (owner, 16 Nov 2026: "if I press on needs you
   contracts in the Jambo panel in board page they should take me to the contract and not point me to the board"):
   a row about one contract opens that contract (Jambo's prepared piece too — its Dossier carries the piece); a bell
   signal presses its own door; a note, a request or a watch their own pages; only a row about no one contract (a
   bundle, a piece over several) opens the Board's list, on that row. ONE door, read off the row's key. */
function ndRowGo(key){
  let r = null; try { const D = ndRead(); r = D.jambo.concat(D.you).find(x => x.key === key) || null; } catch (_){ globalThis.hatiQuiet?.('views/counter:ndRowGo', _); r = null; }
  if (!r) return ndOpenBoard('all');
  if (r.g === 'jambo'){
    const c = r.it && (r.it.c || (r.it.cid && typeof getContract === 'function' ? getContract(r.it.cid) : null));
    /* a renewal or notice piece opens where the renewal is decided (the contract's Obligations), as Decide does */
    /* their round to answer opens on its Redlines face, as the bell's own negotiation rows do */
    const k = String((r.it && r.it.kind) || '');
    /* a renewal (or its notice deadline) presses the piece's Decide (needsYouGo 'renewal': its Obligations, and Jambo reads the
       contract again, as its hover says) — the same act the Board's card would have pressed one step later */
    if ((k === 'renewal' || k === 'notice') && c && typeof needsYouGo === 'function' && needsYouGo('renewal', c.id)) return true;
    const tab = /^(renewal|notice)$/.test(k) ? 'oblig' : k === 'answer' ? 'red' : 'open';
    if (c && typeof pdOpenOnHome === 'function' && pdOpenOnHome(c.id, tab)) return true;
    if (c && typeof openWorkspace === 'function'){ openWorkspace(c.id); return true; }
    /* the week ahead is about your days, not one contract: its own lead button is the Calendar */
    if (r.it && r.it.kind === 'week' && typeof caGo === 'function'){ caGo({ kind: 'go', place: 'calendar' }); return true; }
    return ndOpenBoard('jambo', r.it && r.it.key);
  }
  if (r.bundle){ ndBundleGo(); return true; }
  if (r.company) return cnCompanyGo(r);
  if (r.al){ if (typeof r.al.go === 'function'){ r.al.go(); return true; } return ndOpenBoard('all', key); }
  const y = r.y;
  if (!y) return ndOpenBoard('all', key);
  if (y.k === 'note'){ if (typeof myNotesOpen === 'function') myNotesOpen(y.n.id); cnLand('[data-mn-row="' + cnSel(y.n.id) + '"]', 'cn_land_note_gone'); return true; }
  if (y.k === 'watch' && y.hit){ if (typeof watchHitGo === 'function') watchHitGo(String((y.w && y.w.id) || ''), String(y.hit.cid)); return true; }
  if (y.k === 'watch'){ if (typeof watchGo === 'function') watchGo(String((y.w && y.w.id) || '')); return true; }
  if (y.k === 'req'){ const id = String((y.r && y.r.id) || ''); if (typeof intakeGoTo === 'function') intakeGoTo(id); cnLand('[data-ik-row="' + cnSel(id) + '"]', 'cn_land_req_gone'); return true; }
  if (y.x && y.x.c && typeof hbNeedsPress === 'function') return hbNeedsPress(y.x.it.kind, y.x.c.id);
  return ndOpenBoard('all', key);
}

/* ---------------- PRESSES, ONE LISTENER EACH, ARMED ONCE ---------------- */
if (typeof document !== 'undefined' && !window._cnWired){
  window._cnWired = true;
  document.addEventListener('click', e => {
    const t = e.target; if (!t || !t.closest) return;
    let el;
    /* a row chosen from the keyboard hands the keyboard back to the page's name,
       never the top of the page (the menu it stood in is gone) */
    const fromMenu = e.detail === 0 && !!t.closest('#dk-recent');   /* asked before the press redraws the menu away */
    const keyBack = () => { if (fromMenu){ const b = document.getElementById('dk-page'); if (b) try { b.focus({ preventScroll: true }); } catch (_){ globalThis.hatiQuiet?.('views/counter:keyBack', _);} } };
    if ((el = t.closest('[data-dk-counter]'))){ deskGoCounter(); keyBack(); return; }
    if ((el = t.closest('[data-dk-back]'))){ deskGoBack(); return; }
    if ((el = t.closest('[data-dk-x]'))){ deskTabClose(el.getAttribute('data-dk-x')); return; }
    if ((el = t.closest('[data-dk-go]'))){ deskTabOpen(el.getAttribute('data-dk-go')); keyBack(); return; }
    if ((el = t.closest('[data-dk-present]'))){ _dkMenuOpen = false; deskBarPaint(); if (typeof hbPresent === 'function') hbPresent(true); return; }
    if ((el = t.closest('[data-dk-recent]'))){ deskRecentToggle(); return; }
    if (_dkMenuOpen && !t.closest('#dk-pg-w, #dk-recent')){ _dkMenuOpen = false; deskBarPaint(); }
    /* THE ONE DESK's own presses, on Home, on the Board's card and in the bell's panel
       (a row pressed in the panel steps the panel aside before its door is taken) */
    /* the bell's list in the new look is drawn as .ndb (ndBellNlHtml): it is the panel too — read as the Board's own
       card, its Company Open did nothing and its Opens pointed at the Board (owner, 16 Nov 2026) */
    const inPanel = !!t.closest('#panel-body .nd-pan, #panel-body .ndb');
    const step = () => { if (inPanel && typeof closeContextPanel === 'function') try { closeContextPanel(); } catch (_){ globalThis.hatiQuiet?.('views/counter:step (2)', _);} };
    if ((el = t.closest('[data-nd-all]'))){ ndOpenBoard(el.getAttribute('data-nd-all')); return; }
    if ((el = t.closest('[data-cn-count]'))){ ndOpenBoard(el.getAttribute('data-cn-count')); return; }
    /* in the bell's panel a prepared piece opens where its work is (its contract), never the Board's list first
       (owner, 16 Nov 2026); on the Board's own card Open still unfolds it in place */
    if ((el = t.closest('[data-nd-look]'))){ step(); const row = inPanel ? el.closest('[data-nd-row]') : null;
      if (row){ ndRowGo(row.getAttribute('data-nd-row')); return; }
      ndOpenBoard('jambo', el.getAttribute('data-nd-look')); return; }
    if ((el = t.closest('[data-nd-bundle]'))){ step(); ndBundleGo(); return; }
    /* a bell signal's row presses the bell's own door; from the slide-out panel the panel steps aside first */
    if ((el = t.closest('[data-nd-al]'))){ const k = el.getAttribute('data-nd-al');
      let r = null; try { r = ndRead().you.find(x => x.key === k) || null; } catch (_){ globalThis.hatiQuiet?.('views/counter:load (1)', _); r = null; }
      step();
      if (r && r.al && typeof r.al.go === 'function') r.al.go(); return; }
    if (t.closest('[data-nd-fold]')){ ndFoldApply(!ndFolded()); return; }
    if ((el = t.closest('[data-ndb-chip]'))){ _ndbChip = el.getAttribute('data-ndb-chip') || 'all'; if (typeof renderContextPanel === 'function') renderContextPanel(); return; }
    if ((el = t.closest('[data-nd-pr-check]'))){ step(); ndPriceGo(el.getAttribute('data-nd-pr-check'), 'check'); return; }
    if ((el = t.closest('[data-nd-pr-accept]'))){ ndPriceGo(el.getAttribute('data-nd-pr-accept'), 'accept'); return; }
    /* on the Price rises chip a row CHOOSES (the panel reads it); its acts open */
    if (_nd.tab === 'price' && !inPanel && !t.closest('button, a, input') && (el = t.closest('#hm-agents [data-nd-row].is-price'))){ _nd = { ..._nd, prPick: el.getAttribute('data-nd-row') }; ndBoardRepaint(); if (typeof window.renderIntelDock === 'function') try { renderIntelDock(); } catch (_){ globalThis.hatiQuiet?.('views/counter:load (2)', _);} return; }
    if ((el = t.closest('[data-nd-tab]'))){ const was = _nd.tab; _nd = { ..._nd, tab: el.getAttribute('data-nd-tab'), more: 0 }; ndBoardRepaint(); if ((was === 'price' || _nd.tab === 'price') && typeof window.renderIntelDock === 'function') try { renderIntelDock(); } catch (_){ globalThis.hatiQuiet?.('views/counter:load (3)', _);} return; }
    if ((el = t.closest('[data-nd-kind]'))){ _nd = { ..._nd, kind: el.getAttribute('data-nd-kind'), more: 0 }; ndBoardRepaint(); return; }
    if ((el = t.closest('[data-nd-more]'))){ _nd = { ..._nd, more: (_nd.more || 0) + 1 }; ndRowsRepaint(); return; }
    /* a row of your move on the Board's card or in the bell's panel presses its own door (Home is gone, 10 Nov 2026) */
    if (!t.closest('#hm-agents.nd-card') && !inPanel) return;
    if (inPanel && t.closest('[data-cn-note],[data-cn-watch],[data-cn-req],[data-cn-need],[data-cn-setup],[data-cn-co]') && !t.closest('[data-cn-amw]')) step();
    /* a note of yours and a request nobody holds: their own pages, landing ON
       the row (LAND ON IT — My notes' row, Requests' row), lit */
    if ((el = t.closest('[data-cn-note]'))){ const id = el.getAttribute('data-cn-note'); if (typeof myNotesOpen === 'function') myNotesOpen(id); cnLand('[data-mn-row="' + cnSel(id) + '"]', 'cn_land_note_gone'); return; }
    /* an alert's own tag opens the alert's page; its Open lands on the contract that set it off */
    if ((el = t.closest('[data-cn-amw]'))){ if (inPanel) step(); if (typeof amwPageOpen === 'function') amwPageOpen(el.getAttribute('data-cn-amw')); return; }
    if ((el = t.closest('[data-cn-watch][data-cn-hit]'))){ if (typeof watchHitGo === 'function') watchHitGo(el.getAttribute('data-cn-watch'), el.getAttribute('data-cn-hit')); return; }
    if ((el = t.closest('[data-cn-watch]'))){ if (typeof watchGo === 'function') watchGo(el.getAttribute('data-cn-watch')); return; }
    if ((el = t.closest('[data-cn-req]'))){ const id = el.getAttribute('data-cn-req'); if (typeof intakeGoTo === 'function') intakeGoTo(id); cnLand('[data-ik-row="' + cnSel(id) + '"]', 'cn_land_req_gone'); return; }
    if ((el = t.closest('[data-cn-need]'))){ if (typeof hbNeedsPress === 'function') hbNeedsPress(el.getAttribute('data-cn-need'), el.getAttribute('data-cn-id')); return; }
    if (t.closest('[data-cn-setup]')){ if (typeof hbSetupGo === 'function') hbSetupGo(); return; }
    if ((el = t.closest('[data-cn-co]'))){ cnCompanyGo(); return; }
    /* THE ROW IS THE DOOR in the bell's panel: a press on a row's words does what its Open does (it did nothing) */
    if (inPanel && !t.closest('button, a, input, select, textarea') && (el = t.closest('[data-nd-row]'))){
      const btn = el.querySelector('button');
      if (btn && !btn.disabled){ btn.click(); return; }
      step(); ndRowGo(el.getAttribute('data-nd-row')); }
  });
  document.addEventListener('input', e => {
    if (e.target && e.target.id === 'nd-q'){ _nd = { ..._nd, q: e.target.value, more: 0 }; ndRowsRepaint(); } });
  document.addEventListener('keydown', e => {
    const t = e.target;
    /* Recent: Esc closes it and hands the keyboard back to the page's name; the arrows walk its rows */
    if (_dkMenuOpen && t && t.closest && t.closest('#dk-pg-w, #dk-recent')){
      if (e.key === 'Escape'){ e.preventDefault(); _dkMenuOpen = false; deskBarPaint(); const b = document.getElementById('dk-page'); if (b) try { b.focus(); } catch (_){ globalThis.hatiQuiet?.('views/counter:load (4)', _);} return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){
        const L = [...document.querySelectorAll('#dk-recent .dk-r-go, #dk-recent .dk-r-act')]; if (!L.length) return;
        e.preventDefault(); const i = L.indexOf(t.closest('.dk-r-go, .dk-r-act'));
        const j = i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length;
        try { L[j].focus(); } catch (_){ globalThis.hatiQuiet?.('views/counter:load (5)', _);} return;
      }
    }
    if (e.key === 'Escape' && _dkMenuOpen){ _dkMenuOpen = false; deskBarPaint(); return; }
  });
}

Object.assign(window, { dkTrailNow, DK_MID_OPEN, DK_MID_WORD, dkMidSplit, deskTrailKeyNow, dkTrailDropMid, dkMidReopen, ndAlAge, ND_AL_WAITS, dkHistPush, dkHistPop, dkHistSync, dkLeavePageThen, deskStepBack, counterWorkByAgent, cnRows, cnNeedShort, cnReqWhat, CN_REQ_WHAT_RE, cnLand,
  deskShellOn, DK_KEY, DK_RECENT, DK_SETTLE_MS, deskKeyNow, deskTabLabel, deskPageName, deskSheetUp, deskSheetFrom, deskSheetBackTo, deskTabsSync, deskNoteFlush, deskRecentRows, deskRecentHtml, deskBarPaint, deskRecentToggle, deskBackTarget, deskGoBack, deskTabOpen, deskTabClose, deskGoCounter, dkHomeHere, DK_HOME_KEY,
  ndRowGo, cnCompanyGo, ND_PAGE, ND_BUNDLE_MIN, ND_MERGE, ND_KINDS, ND_NEWS, ndIsNews, ndAlerts, ndAlCovered, ndPieces, ndJamboFor, ndRead, ndOnBoard, ndWaitCounts, ndParts, ndSumWords, ndAvHtml, ndSapKeyOf, ndSapMarkHtml, ndKindOfRow, ndKindHtml, CN2_RANK, cn2Rows, cn2Say, cn2Greet, cn2Name, cn2QuoteOf, cn2QuoteHtml, ndWaitedDays, ndPanelHtml, ndBellNlHtml, ndTintOf, ndBoardHtml, ndBoardRowsHtml, ndRowsRepaint, ndShow, ndOpenBoard, ndPlace, ndPlacePut, ndBundleGo, ndFolded, ndFoldSet, ndFoldArrowHtml, ndFoldBtnHtml, ndFoldApply,
  CN_ROWS, counterNeedsCount, ndRowCids, counterNeedsByContract, ndPriceOf, ndIsPrice, ndPriceBadge, ndPriceQuoteHtml, ndPricePickKey, ndPricePanelHtml, ndPriceGo });
