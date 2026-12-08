/* HaTi — WALK ME THROUGH IT: the lesson drawn in Jambo's panel (owner, 26 Nov 2026: "Build all the possible charts
   and lessons but tie them to access. If you are not allowed to see the money then it should give you a message
   stating as such"; "Yes and use count. Also use the charts in board to get ideas of charts to build as well").

   THE AI PLANS, HaTi SUPPLIES THE NUMBERS. Jambo's walk_through plan (js/walkplan.js, checked on both hosts) names
   for each step a sentence and a READING. lessonFill turns each reading into a drawing with its figures filled from
   HaTi's OWN counting — the Board's (hbBookData, hbPayFigs, ndRead), the chart recipes' readers, the contract's own
   lists (signBlockers, riskItemsOf, stkLivePoints, c.changes RAW) — over only what this reader may see (the server
   sent nothing else). The figures are kept on the message, so the lesson stays as it was shown.
   MONEY ONLY WITH MONEY RIGHTS (canViewValues): for anyone else a money step says so, offers Ask an admin, and
   draws its count instead (the owner's "use count").

   DRAWN: each sentence arrives word by word, then its drawing builds (CSS keyframes only); timing is TIME-BASED,
   so a redraw continues instead of restarting; a host repaint gets the SAME node back (lessonMount), never a
   rebuilt one; after a reload a lesson stands finished and still. Next · Show it all · progress, then Replay ·
   Save (to My notes, with Undo). A lesson only shows: it never changes a record. */

const LS_WORD_MS = 45, LS_AFTER_MS = 150, LS_STILL_MS = 9000, LS_ALL_MS = 1600;
const LS_GAP = { bars: 110, blocks: 160, table: 70, line: 0, ring: 0, seg: 90 };
const LS_TOP = 7, LS_ROWS = 6;
const _lnE = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const LS_PLURAL = new Set(['ls_act_group', 'ls_dm_w_blanks', 'ls_dl_days', 'ls_ur_days', 'ls_act_open', 'ls_act_ready', 'ls_act_missing', 'ls_act_oldest', 'ls_act_lapsed', 'ls_list_agreements', 'ls_list_duties', 'ls_rn_head', 'ls_rn_next', 'ls_rn_week', 'ls_rn_month', 'ls_rn_tl_first', 'ls_rn_tl_dot', 'ls_waits_head', 'ls_waits_over', 'ls_days', 'ls_n_contracts', 'ls_left_out']);
const _lnT = (k, v) => (LS_PLURAL.has(k) && v && typeof i18tn === 'function') ? i18tn(k, Number(v.n) || 0, v) : (typeof i18t === 'function' ? i18t(k, v) : k);
const LS_STAGE_WORD = { 'Draft': 'home_stage_drafting', 'Under Review': 'home_stage_in_review', 'Signed': 'home_stage_executed',
  /* the book's four parts (owner, 2 Dec 2026; js/bookcount.js) */
  drafting: 'home_stage_drafting', review: 'home_stage_in_review', live: 'home_stage_live', ended: 'home_stage_ended' };
const _lnN = s => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
const _lnBook = () => (typeof hbBook === 'function') ? hbBook('all') : ((window.state && Array.isArray(state.contracts)) ? state.contracts.filter(c => c && !c.archived) : []);
const _lnLive = () => _lnBook().filter(c => c.status !== 'Declined');
/* LIVE MEANS SIGNED AND IN FORCE (owner's pick, 1 Dec 2026): the Board's own reading, never "not declined" */
const _lnInForce = c => (typeof contractIsLive === 'function') ? !!contractIsLive(c) : !!(c && c.status === 'Signed' && !c.archived && !c.parentId);
const lsMoneyOk = () => (typeof canViewValues !== 'function') || !!canViewValues();
const lsMayAct = () => (typeof mayActOn !== 'function') || !!mayActOn(null);
/* the renewal table's windows: this week, this month, and how far its timeline looks ahead */
const LS_RN_WEEK = 7, LS_RN_MONTH = 30, LS_RN_SPAN = 92, LS_RN_SPAN_MAX = 550;
/* the paper's own renewal words and the § they stand under (the Dossier's own reader, pdObRenewQuoteHtml's sources):
   null where nothing was read — the row says so, nothing is guessed */
function _lnRenewQuote(c){
  let R = null; try { R = (typeof ovMapRenewal === 'function') ? ovMapRenewal(c) : null; } catch (_){ globalThis.hatiQuiet?.('lesson:_lnRenewQuote (1)', _); R = null; }
  const q = R && R.quote ? String(R.quote).replace(/\s+/g, ' ').trim() : '';
  if (!q) return null;
  let sec = ''; try { sec = (typeof pdKtSpanClause === 'function') ? pdKtSpanClause(c, q) : ''; } catch (_){ globalThis.hatiQuiet?.('lesson:_lnRenewQuote (2)', _); sec = ''; }
  return { words: q.length > 140 ? q.slice(0, 137).replace(/\s+\S*$/, '') + '…' : q, sec: sec ? '§ ' + sec : '' };
}
/* a value stream's colour: the lists' own tone (listStreamTone), as a token */
function _lnStreamTone(key){ const t = (typeof listStreamTone === 'function' && key) ? listStreamTone(key) : 'gray'; return `var(--st-${t}-dot)`; }
function _lnStreamName(key){ try { const f = (typeof FOLDERS !== 'undefined' && FOLDERS) ? FOLDERS[key] : null; return (typeof STREAM_SHORT !== 'undefined' && STREAM_SHORT && STREAM_SHORT[key]) || (f && f.name) || key || ''; } catch (_){ globalThis.hatiQuiet?.('lesson:_lnStreamName', _); return key || ''; } }
const _lnDays = iso => { if (!iso) return null; try { return (typeof daysUntil === 'function') ? daysUntil(String(iso).slice(0, 10)) : null; } catch (_){ globalThis.hatiQuiet?.('lesson:_lnDays', _); return null; } };
const _lnMonthKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
function _lnMonths(n, back){
  const out = [], now = new Date();
  for (let i = 0; i < n; i++) out.push(_lnMonthKey(new Date(now.getFullYear(), now.getMonth() + (back ? i - n + 1 : i), 1)));
  return out;
}
const _lnExpiry = c => (typeof effectiveExpiry === 'function' ? effectiveExpiry(c) : (c && c.expiry)) || null;
/* whole cents through the money core (Rule 5); a world without js/jurisdiction.js adds as it always did */
const _lnPlus = (a, b) => (typeof fxPlus === 'function' ? fxPlus(a, b) : a + b);
const _lnValue = cs => (typeof hbValueOf === 'function') ? hbValueOf(cs).v : cs.reduce((s, c) => _lnPlus(s, Number(c.value) || 0), 0);
const _lnDuty = o => String((o && (o.desc || o.title || o.text)) || '').trim();
const _lnWhose = o => { const w = (typeof obWhoseOf === 'function') ? obWhoseOf(o) : (o && o.party); return w === 'us' || w === 'them' || w === 'both' ? w : 'unsure'; };
const _lnWhoseKey = w => ({ us: 'ls_ours', them: 'ls_theirs', both: 'ls_both' }[w] || 'ls_unsure');
const _lnRef = c => (typeof contractRef === 'function') ? contractRef(c) : (c && c.id);
const _lnName = c => String((c && (c.name || c.id)) || '');
const _lnAgreements = cs => (typeof agreementsIn === 'function') ? agreementsIn(cs) : cs;
/* THE CONTRACTS BEHIND A COUNT (owner, 28 Nov 2026: "press a bar to see what is inside it"): every bar, slice, point
   and row that counts contracts keeps their ids, so a press opens Contracts showing exactly those (regShowOnly, the
   one door); a count of duties keeps none, since the list behind a door must be what its number counts */
const _lnIds = cs => (cs || []).map(c => c && c.id).filter(Boolean);
/* ---------------- YOUR TARGETS, AND THE TRAFFIC LIGHT AGAINST THEM ----------------
   (owner, 28 Nov 2026: "beautiful and with traffic lights") A light is drawn only against a target THIS PERSON set
   (prefs.walkTargets, PUT /api/me/prefs; only they see it), only for a measure where lower is better: green within
   it, amber up to a quarter over, red beyond that — always with its word beside the colour, never colour alone. A
   number without a target gets no light; its drawing offers Set a target (lessonTargetOpen, one Legora sheet). */
const LS_TARGETS = { days_to_sign: { lk: 'ls_tgt_k_days' }, fig_overdue: { lk: 'hb_f_overdue' }, fig_past: { lk: 'hb_f_past' }, fig_us: { lk: 'hb_f_us', act: true }, waiting_days: { lk: 'ls_tgt_k_wait', act: true } };
const LS_TARGET_MAX = 100000;
const LS_LATE_RED = 30;
function lessonTargets(){
  let u = null; try { u = (typeof currentUser === 'function') ? currentUser() : null; } catch (_){ globalThis.hatiQuiet?.('lesson:lessonTargets', _); u = null; }
  const t = u && u.prefs && u.prefs.walkTargets; return (t && typeof t === 'object') ? t : {};
}
function lessonTargetOf(k){ const v = lessonTargets()[k]; return (v != null && v !== '' && Number.isInteger(Number(v)) && Number(v) >= 0) ? Number(v) : null; }
function lessonLight(v, t){
  if (v == null || t == null || !isFinite(v)) return null;
  if (v <= t) return { k: 'g', lk: 'ls_lt_on', over: 0 };
  const over = Math.round((v - t) * 10) / 10;
  return v <= t * 1.25 ? { k: 'a', lk: 'ls_lt_watch', over } : { k: 'r', lk: 'ls_lt_act', over };
}
const _lnLightHtml = L => L ? `<span class="lsn-lt is-${L.k}"><i aria-hidden="true"></i>${_lnE(_lnT(L.lk, { n: L.over }))}</span>` : '';

/* ---------------- THE SCOPE: which contracts a drawing counts ----------------
   THE DRAWING COUNTS WHAT THE STEP IS ABOUT (owner, 27 Nov 2026: a lesson "for the marketing folder" drew the whole
   book under a sentence about seven contracts). `where` (js/walkplan.js walkWhereClean, checked on both hosts) narrows
   the book to a value stream, a counterparty, a stage; `period` names the months. The book itself is the Board's
   (hbBook: every contract this reader may see, archived left out), so a drawing with no narrowing counts what the
   Board counts. The scope is kept on the drawing and drawn in its head. */
const _lnPartyKey = s => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();   /* the Customers page's own key (cuKeyOf) */
function lessonScope(show){
  const w = (show && show.where) || null;
  let cs = _lnBook();
  if (w && w.stream) cs = cs.filter(c => String(c.folder || '') === String(w.stream));
  if (w && w.party) cs = cs.filter(c => _lnPartyKey(c.counterparty) === _lnPartyKey(w.party));
  if (w && w.stage) cs = cs.filter(c => c.status === w.stage);
  const live = cs.filter(c => c.status !== 'Declined');
  return { cs, live, ids: new Set(cs.map(c => c.id)), where: w, period: (show && show.period) || null };
}
function _lnPeriodMonths(p, n, back){
  if (!p) return _lnMonths(n, back);
  const out = []; let y = Number(p.from.slice(0, 4)), m = Number(p.from.slice(5));
  const end = Number(p.to.slice(0, 4)) * 12 + Number(p.to.slice(5));
  while (y * 12 + m <= end && out.length < 36){ out.push(`${y}-${String(m).padStart(2, '0')}`); m++; if (m > 12){ m = 1; y++; } }
  return out;
}
/* ---------------- THE DRAFTS, READ FOR WHAT HOLDS THEM (owner's pick of the Legora + Stripe way, 30 Nov 2026) --------
   "walk me through my drafts" was answered with the stage chart (Drafting 96 · In review 0 · Executed 0), which says
   nothing about drafts. These four readings say what each draft still needs, how long it has sat, and which are ready —
   counted by HaTi off the ONE reading of what a contract owes (detailsOf), never guessed. Each draft is in exactly one
   readiness group, in this order: its end date has passed (lapsed) · something is owed (missing) · untouched longer
   than LS_DR_SIT days (sitting) · ready to send. A reader without money rights is never owed a value (detailsOf's own
   wall), so "no value" is never counted for them. */
const LS_DR_SIT = 60;
const LS_DR_KINDS = ['ready', 'missing', 'sitting', 'lapsed'];
const LS_DR_LK = { ready: 'ls_dr_ready', missing: 'ls_dr_missing', sitting: 'ls_dr_sitting', lapsed: 'ls_dr_lapsed' };
const LS_DR_TONE = { ready: 'var(--st-green-dot)', missing: 'var(--st-amber-dot)', sitting: 'var(--st-gray-dot)', lapsed: 'var(--st-ruby-dot)' };
const LS_DM_KEYS = ['party', 'value', 'start', 'blanks'];
const LS_DM_LK = { party: 'ls_dm_party', value: 'ls_dm_value', start: 'ls_dm_start', blanks: 'ls_dm_blanks' };
const LS_DA_BANDS = [{ k: 'a0', lk: 'ls_da_a0', lo: 0, hi: 30, tone: 'var(--st-green-dot)' }, { k: 'a1', lk: 'ls_da_a1', lo: 31, hi: 60, tone: 'var(--st-gray-dot)' },
  { k: 'a2', lk: 'ls_da_a2', lo: 61, hi: 90, tone: 'var(--st-amber-dot)' }, { k: 'a3', lk: 'ls_da_a3', lo: 91, hi: Infinity, tone: 'var(--st-ruby-dot)' }];
/* days since anything last happened to a draft: its trail's last line, else the server's own stamp of it */
function _lnAgeDays(c){
  const a = c && Array.isArray(c.audit) && c.audit.length ? c.audit[c.audit.length - 1].at : null;
  const t = Date.parse(a || (c && (c._lastAuditAt || c.updatedAt || c.createdAt)) || '');
  return isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 86400000)) : null;
}
/* what a draft still owes, in the four kinds a person acts on, with the first open blank's section and name */
function _lnOwed(c){
  let d = null; try { d = (typeof detailsOf === 'function') ? detailsOf(c) : null; } catch (_){ globalThis.hatiQuiet?.('lesson:_lnOwed', _); d = null; }
  const open = d && Array.isArray(d.items) ? d.items.filter(x => x && x.open) : [];
  const has = { party: false, value: false, start: false, blanks: 0 }; let first = null;
  open.forEach(x => { if (x.key === 'counterparty') has.party = true; else if (x.key === 'value') has.value = true;
    else if (x.key === 'effDate') has.start = true; else { has.blanks++; if (!first) first = { sec: String(x.sec || ''), label: String(x.label || '') }; } });
  return { n: open.length, has, first };
}
const _lnLapsed = c => { const d = c && c.expiry ? _lnDays(c.expiry) : null; return d != null && d < 0; };
function _lnDraftState(c){
  if (_lnLapsed(c)) return 'lapsed';
  if (_lnOwed(c).n) return 'missing';
  const age = _lnAgeDays(c);
  return age != null && age > LS_DR_SIT ? 'sitting' : 'ready';
}
const _lnDrafts = X => X.live.filter(c => c.status === 'Draft');
/* what is missing on one draft, in words: "No value · 3 blanks open" */
function _lnOwedWords(o){
  const w = [];
  if (o.has.party) w.push(_lnT('ls_dm_w_party')); if (o.has.value) w.push(_lnT('ls_dm_w_value'));
  if (o.has.start) w.push(_lnT('ls_dm_w_start')); if (o.has.blanks) w.push(_lnT('ls_dm_w_blanks', { n: o.has.blanks }));
  return w.join(' · ');
}
/* the drafts a reading names under its picture (the L+S rows): at most LS_UNDER, each a door to its Details */
const LS_UNDER = 3;
function _lnUnderRow(c, extra){
  const o = _lnOwed(c);
  return Object.assign({ k: c.id, t: _lnName(c), party: String(c.counterparty || ''), miss: _lnOwedWords(o), d: _lnAgeDays(c),
    where: o.first ? { sec: o.first.sec, label: o.first.label } : null, owed: o.n }, extra || {});
}
/* money summed the Board's way (hbValueOf): what cannot be converted is LEFT OUT AND COUNTED, and the count is drawn */
function _lnSum(cs, acc){ const r = (typeof hbValueOf === 'function') ? hbValueOf(cs) : { v: cs.reduce((t, c) => _lnPlus(t, Number(c.value) || 0), 0), left: 0 }; if (acc) acc.left += r.left || 0; return r.v; }
const _lnStageOrder = { 'Draft': 0, 'Under Review': 1, 'Signed': 2, 'Declined': 3 };

/* ---------------- THE READINGS: one per WALK_SHOWS key, each from HaTi's own counting ----------------
   Each takes the scope X ({ cs, live, ids, where, period }) and, for one contract, c. A board: { type, items|rows|
   parts|pts, money?, left?, more? }. An item's `k` is what a highlight matches; its words are `t`, an i18n key `lk`,
   a stage `st` or a month `m`, read when drawn. Money is a raw number, formatted when drawn. null = nothing to draw. */
function _lnBars(items, o){ return items.length ? Object.assign({ type: 'bars', items }, o || {}) : null; }
const LS_READ = {
  stages(X, c, money){
    const acc = { left: 0 };
    /* the book's four parts, as the Board's bar (owner, 2 Dec 2026; js/bookcount.js) */
    const B = (typeof bookCountHere === 'function') ? bookCountHere(X.cs) : null;
    const S = B ? ['drafting', 'review', 'live', 'ended'].map(k => { const ids = new Set(B.ids[k]); const L = X.cs.filter(x => ids.has(x.id)); return { k, n: money ? _lnSum(L, acc) : L.length, ids: _lnIds(L) }; })
      : ['Draft', 'Under Review', 'Signed'].map(k => { const L = X.live.filter(x => x.status === k); return { k, n: money ? _lnSum(L, acc) : L.length, ids: _lnIds(L) }; });
    if (!S.some(s => s.n)) return null;
    return _lnBars(S.map(s => ({ k: s.k, st: s.k, lk: LS_STAGE_WORD[s.k], n: s.n, tone: s.k, ids: s.ids })), { money, left: acc.left });
  },
  stages_value(X, c){ return LS_READ.stages(X, c, true); },
  /* the Board's own five figures (hbBookData's predicates), over the scope */
  book_figures(X){
    if (!X.cs.length) return null;
    const ag = _lnAgreements(X.cs);
    /* the book's numbers (owner, 2 Dec 2026; js/bookcount.js): ending = live and ending, past = ended */
    const B = (typeof bookCountHere === 'function') ? bookCountHere(X.cs) : null;
    const ending = B ? B.ending : ag.filter(c => c.status === 'Signed').filter(c => { const d = _lnDays(_lnExpiry(c)); return d != null && d >= 0 && d <= 90; }).length;
    const past = B ? B.ended : ag.filter(c => { try { return typeof contractExpired === 'function' && !!contractExpired(c); } catch (_){ globalThis.hatiQuiet?.('lesson:book_figures', _); return false; } }).length;
    const overdue = (typeof hbOverdue === 'function') ? hbOverdue(X.cs).length : 0;
    const us = (typeof hbWaitingOnUs === 'function') ? hbWaitingOnUs(X.cs).length : 0;
    /* "Live contracts" is the Board's figure, the ONE reading: signed and in force (contractIsLive; owner, 1 Dec 2026) */
    const F = { live: B ? B.live : X.cs.filter(_lnInForce).length, ending, past, overdue, us };
    const keys = ['live', 'ending', 'past', 'overdue'].concat(lsMayAct() ? ['us'] : []);
    return { type: 'table', head: ['ls_h_figure', 'ls_h_count'], rows: keys.map(k => Object.assign({ k, cells: [{ lk: 'hb_f_' + k }, { v: F[k] }], hot: (k === 'overdue' || k === 'past') && F[k] > 0 },
      LS_TARGETS['fig_' + k] ? { tk: 'fig_' + k, v: F[k] } : {})) };
  },
  ending_months(X, c, money){
    const months = _lnPeriodMonths(X.period, 12), by = Object.fromEntries(months.map(m => [m, []])), acc = { left: 0 };
    _lnAgreements(X.cs).filter(x => x.status === 'Signed').forEach(x => { const e = _lnExpiry(x); const k = e ? String(e).slice(0, 7) : ''; if (k in by) by[k].push(x); });
    if (!months.some(m => by[m].length)) return null;
    return _lnBars(months.map(m => ({ k: m, m, n: money ? _lnSum(by[m], acc) : by[m].length, ids: _lnIds(by[m]) })), { money, cols: true, left: acc.left });
  },
  ending_value(X, c){ return LS_READ.ending_months(X, c, true); },
  renewals(X){
    if (typeof renewalDecisionDate !== 'function') return null;
    const all = X.live.filter(c => !(typeof renewalDecided === 'function' && renewalDecided(c)))
      .map(c => ({ c, d: renewalDecisionDate(c) })).filter(x => x.d && (_lnDays(x.d) ?? -1) >= 0)
      .sort((a, b) => String(a.d).localeCompare(String(b.d)));
    if (!all.length) return null;
    const rows = all.slice(0, LS_ROWS);
    /* THE LEGORA + STRIPE WAY (owner's pick, 29 Nov 2026: "i never want to see bland charts"): the days left on each
       decision (a pill lit by how soon), the value stream's own colour down the row, whether it renews by itself or asks
       first as a soft badge, the paper's own renewal words with their § (only where they were read), a timeline of the
       decisions on top and the counts in colour at the foot — all read off the record, nothing guessed */
    const days = all.map(x => _lnDays(x.d));
    return { type: 'table', renew: true, total: all.length, week: days.filter(d => d != null && d <= LS_RN_WEEK).length,
      month: days.filter(d => d != null && d > LS_RN_WEEK && d <= LS_RN_MONTH).length,
      /* the timeline looks three months ahead, or as far as the decisions shown reach (never past ~18 months) */
      span: Math.min(LS_RN_SPAN_MAX, Math.max(LS_RN_SPAN, ...days.slice(0, LS_ROWS).filter(d => d != null).map(d => Math.ceil((d + 5) / 30) * 30))),
      dots: all.map(x => ({ d: _lnDays(x.d), day: String(x.d).slice(0, 10) })).filter(x => x.d != null && x.d <= LS_RN_SPAN_MAX),
      more: all.length - rows.length, allIds: _lnIds(all.map(x => x.c)), head: ['ls_h_agreement', 'ls_h_renews', 'ls_h_decide'], rows: rows.map((x, i) => {
        const self = typeof contractRenewsItself === 'function' && contractRenewsItself(x.c);
        return { k: x.c.id, names: [x.c.id, _lnRef(x.c), _lnName(x.c)], d: _lnDays(x.d), self, party: x.c.counterparty || '',
          stream: x.c.folder || '', quote: _lnRenewQuote(x.c),
          cells: [{ t: _lnName(x.c) }, { lk: self ? 'ls_by_itself' : 'ls_asks_first' }, { day: String(x.d).slice(0, 10) }], hot: i === 0 }; }) };
  },
  /* WAITING ON US: negWhoseMove's own count of what waits on our side (the list's own word), never a guessed wait */
  waiting_us(X){
    if (!lsMayAct()) return { type: 'say', lk: 'ls_viewer' };
    const L = (typeof hbWaitingOnUs === 'function') ? hbWaitingOnUs(X.cs) : [];
    if (!L.length) return null;
    /* THE LEGORA + STRIPE WAY (owner's pick, 29 Nov 2026): DAYS the move has sat with us (the Negotiations list's own
       reading, regNegoWaitDays), longest first, so "longest-waiting first" is true; under each name the party (or "No
       party on file") and what the changes ask of us (regNegoCols' own words), then their first waiting ask's § and
       words (ngnTheirAsks / ngnSecOf / ngnAskWords) — nothing guessed, a line left out where the record has none. */
    const days = c => { try { return typeof regNegoWaitDays === 'function' ? regNegoWaitDays(c) : null; } catch (_){ globalThis.hatiQuiet?.('lesson:days', _); return null; } };
    const all = L.map(c => ({ c, d: days(c) })).sort((a, b) => (b.d == null ? -1 : b.d) - (a.d == null ? -1 : a.d) || _lnName(a.c).localeCompare(_lnName(b.c)));
    const rows = all.slice(0, LS_ROWS);
    const what = c => { try { return typeof regNegoCols === 'function' ? String(regNegoCols(c).changes || '') : ''; } catch (_){ globalThis.hatiQuiet?.('lesson:what', _); return ''; } };
    const ask = c => { try { const A = typeof ngnTheirAsks === 'function' ? ngnTheirAsks(c) : [];
      const ch = A.slice().sort((a, b) => String(a.createdAt || a.at || '').localeCompare(String(b.createdAt || b.at || '')))[0];
      const w = ch && typeof ngnAskWords === 'function' ? ngnAskWords(ch) : '';
      return w ? { sec: typeof ngnSecOf === 'function' ? ngnSecOf(ch) : '', words: w } : null; } catch (_){ globalThis.hatiQuiet?.('lesson:ask', _); return null; } };
    const known = all.map(x => x.d).filter(v => v != null);
    return { type: 'table', waits: true, more: all.length - rows.length, allIds: _lnIds(all.map(x => x.c)), total: all.length, oldest: known.length ? Math.max(...known) : null,
      tk: 'waiting_days', head: ['ls_h_waits', 'ls_h_days_waiting'], rows: rows.map(x => ({ k: x.c.id, names: [x.c.id, _lnRef(x.c), _lnName(x.c)],
        party: x.c.counterparty || '', what: what(x.c), ask: ask(x.c), d: x.d,
        cells: [{ t: _lnName(x.c) }, { t: x.c.counterparty || _lnT('ls_no_party') }, { v: x.d == null ? '—' : x.d }] })) };
  },
  needs_you(X){
    if (!lsMayAct()) return { type: 'say', lk: 'ls_viewer' };
    if (typeof ndRead !== 'function' || typeof ndOnBoard !== 'function' || typeof ndParts !== 'function') return null;
    let B = null; try { B = ndOnBoard(ndRead()); } catch (_){ globalThis.hatiQuiet?.('lesson:needs_you', _); B = null; }
    const cidOf = r => r && (r.cid || (r.it && (r.it.cid || (r.it.c && r.it.c.id))) || (r.x && r.x.c && r.x.c.id) || (r.c && r.c.id)) || '';
    let all = (B ? B.you.concat(B.jambo) : []).filter(Boolean);
    if (X.where) all = all.filter(r => { const id = cidOf(r); return id && X.ids.has(id); });
    if (!all.length) return null;
    const take = all.slice(0, LS_ROWS);
    return { type: 'table', more: all.length - take.length, head: ['ls_h_what', 'ls_h_agreement', 'ls_h_waited'], rows: take.map(r => { const P = ndParts(r) || {};
      return { k: String(r.key || P.title || ''), names: [P.title, P.name, P.deal, P.ref].filter(Boolean), cells: [{ t: P.title || '' }, { t: P.name || P.deal || '' }, { t: P.when || '' }], hot: !!P.late }; }) };
  },
  duties_split(X){
    if (typeof openObligations !== 'function') return null;
    const months = new Set(_lnPeriodMonths(X.period, 1));
    const L = openObligations().filter(o => X.ids.has(o.cid) && o.due && months.has(String(o.due).slice(0, 7)));
    if (!L.length) return null;
    const us = L.filter(o => _lnWhose(o) === 'us').length, them = L.filter(o => _lnWhose(o) === 'them').length, other = L.length - us - them;
    const parts = [{ k: 'us', lk: 'ls_we_owe', n: us, tone: 'accent' }, { k: 'them', lk: 'ls_they_owe', n: them, tone: 'Under Review' }];
    if (other) parts.push({ k: 'other', lk: 'ls_unsure', n: other, tone: 'Draft' });
    return { type: 'ring', parts: parts.filter(p => p.n), mid: String(L.length) };
  },
  duties_months(X){
    if (typeof openObligations !== 'function') return null;
    const months = _lnPeriodMonths(X.period, 6), by = Object.fromEntries(months.map(m => [m, 0]));
    let late = 0;
    openObligations().filter(o => X.ids.has(o.cid)).forEach(o => { if (o.days != null && o.days < 0){ if (typeof obligationLateNow !== 'function' || obligationLateNow(o)) late++; return; }   /* held back = waiting (R25-1) */ const k = o.due ? String(o.due).slice(0, 7) : ''; if (k in by) by[k]++; });
    if (!late && !months.some(m => by[m])) return null;
    return _lnBars([{ k: 'late', lk: 'ls_late', n: late, tone: 'Declined' }].concat(months.map(m => ({ k: m, m, n: by[m] }))), { cols: true });
  },
  duties_late(X){
    const L = (typeof hbOverdue === 'function') ? hbOverdue(X.cs) : [];
    if (!L.length) return null;
    const all = L.slice().sort((a, b) => a.days - b.days), rows = all.slice(0, LS_ROWS);
    /* A TRAFFIC LIGHT ON HOW LATE (owner, 28 Nov 2026): red past LS_LATE_RED days, amber up to it, the days written in it */
    return { type: 'table', more: all.length - rows.length, key: 'ls_late_key', keyVars: { n: LS_LATE_RED }, head: ['ls_h_duty', 'ls_h_whose', 'ls_h_late'], rows: rows.map(o => ({ k: String(o.id || o.cid), stream: _lnStreamOf(X, o.cid), names: [o.cid, o.cname, _lnDuty(o)],
      cells: [{ t: _lnDuty(o), sub: o.cname || '' }, { lk: _lnWhoseKey(_lnWhose(o)) }, { lk: 'ls_days', vars: { n: Math.abs(o.days) }, light: Math.abs(o.days) > LS_LATE_RED ? 'r' : 'a' }] })) };
  },
  risk(X){
    if (typeof contractRisk !== 'function') return null;
    const n = { low: 0, medium: 0, high: 0 };
    const ids = { low: [], medium: [], high: [] };
    X.live.forEach(c => { const r = Number(contractRisk(c)) || 0; const b = r >= 70 ? 'high' : r >= 40 ? 'medium' : 'low'; n[b]++; ids[b].push(c.id); });
    const tot = n.low + n.medium + n.high; if (!tot) return null;
    return { type: 'ring', mid: String(tot), parts: [{ k: 'low', lk: 'ls_low', n: n.low, tone: 'Signed', ids: ids.low }, { k: 'medium', lk: 'ls_medium', n: n.medium, tone: 'Under Review', ids: ids.medium }, { k: 'high', lk: 'ls_high', n: n.high, tone: 'Declined', ids: ids.high }].filter(p => p.n) };
  },
  /* THE RISKIEST, WITH TRAFFIC LIGHTS (owner, 28 Nov 2026, from a photo of this very table: "should be beautiful and with
     traffic lights"): one bar of every live contract by risk on top (its counts are doors), each row's risk a soft badge
     with its dot and word (never the whole row in red), the name in ink and, under it, the worst open finding that makes
     it risky — the scan's own title, never one invented; none found, nothing said */
  risky(X){
    if (typeof contractRisk !== 'function') return null;
    const band = r => r >= 70 ? 'high' : r >= 40 ? 'medium' : 'low';
    const scored = X.live.map(c => ({ c, r: Number(contractRisk(c)) || 0 }));
    const all = scored.filter(x => x.r >= 40).sort((a, b) => b.r - a.r);
    if (!all.length) return null;
    const bar = { high: [], medium: [], low: [] }; scored.forEach(x => bar[band(x.r)].push(x.c.id));
    const sevW = { high: 0, med: 1, low: 2 };
    const why = c => { let f = []; try { f = (typeof openFindings === 'function') ? (openFindings(c) || []) : []; } catch (_){ globalThis.hatiQuiet?.('lesson:why', _); f = []; }
      const w = f.slice().sort((a, b) => (sevW[a.sev] ?? 3) - (sevW[b.sev] ?? 3))[0]; return w && w.title ? String(w.title) : ''; };
    const rows = all.slice(0, LS_ROWS);
    return { type: 'table', more: all.length - rows.length, allIds: _lnIds(all.map(x => x.c)), bar, head: ['ls_h_agreement', 'ls_h_party', 'ls_h_risk'], rows: rows.map(x => ({ k: x.c.id, stream: x.c.folder || '', names: [x.c.id, _lnRef(x.c), _lnName(x.c)],
      cells: [{ t: _lnName(x.c), sub: why(x.c) }, { t: x.c.counterparty || '' }, { lk: x.r >= 70 ? 'ls_high' : 'ls_medium', light: x.r >= 70 ? 'r' : 'a' }] })) };
  },
  signed_months(X){
    const months = _lnPeriodMonths(X.period, 12, true), by = Object.fromEntries(months.map(m => [m, []]));
    X.cs.filter(c => c.status === 'Signed').forEach(c => { const sa = (typeof contractSignedAt === 'function') ? contractSignedAt(c) : c.signedAt; const k = sa ? String(sa).slice(0, 7) : ''; if (k in by) by[k].push(c.id); });
    if (!months.some(m => by[m].length)) return null;
    return { type: 'line', pts: months.map(m => ({ k: m, m, n: by[m].length, ids: by[m] })) };
  },
  days_to_sign(X){
    const raised = c => (typeof repRaisedAt === 'function') ? repRaisedAt(c) : null, signed = c => (typeof repSignedAt === 'function') ? repSignedAt(c) : null;
    const months = _lnPeriodMonths(X.period, 12, true), by = Object.fromEntries(months.map(m => [m, []]));
    X.cs.forEach(c => { const a = raised(c), b = signed(c); if (!a || !b || b < a) return; const k = _lnMonthKey(new Date(b)); if (k in by) by[k].push({ id: c.id, t: _lnName(c), d: (b - a) / 86400000 }); });
    if (!months.some(m => by[m].length)) return null;
    /* each month keeps the agreements it averages (WHY? reads them: the slowest first, and the month without it) */
    return { type: 'line', unit: 'days', tk: 'days_to_sign', pts: months.map(m => ({ k: m, m, n: by[m].length ? Math.round(by[m].reduce((x, y) => x + y.d, 0) / by[m].length) : null,
      ids: by[m].map(x => x.id), each: by[m].map(x => ({ id: x.id, t: x.t, d: Math.round(x.d) })).sort((a, b) => b.d - a.d) })) };
  },
  /* BY COUNTERPARTY, grouped by the Customers page's own key (case and spaces), named as most of its contracts name it */
  parties(X, c, money){
    const by = new Map(), acc = { left: 0 };
    X.live.forEach(x => { const t = String(x.counterparty || '').trim(); if (!t) return; const k = _lnPartyKey(t); if (!by.has(k)) by.set(k, { cs: [], names: new Map() }); const g = by.get(k); g.cs.push(x); g.names.set(t, (g.names.get(t) || 0) + 1); });
    const all = [...by.entries()].map(([k, g]) => ({ k, t: [...g.names.entries()].sort((a, b) => b[1] - a[1])[0][0], n: money ? _lnSum(g.cs, acc) : g.cs.length, ids: _lnIds(g.cs) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
    if (!all.length) return null;
    const top = all.slice(0, LS_TOP), rest = all.slice(LS_TOP);
    if (rest.length) top.push({ k: 'others', lk: 'ls_others', vars: { n: rest.length }, n: rest.reduce((t, x) => t + x.n, 0), quiet: true, ids: rest.flatMap(x => x.ids) });
    return _lnBars(top, { money, left: acc.left });
  },
  parties_value(X, c){ return LS_READ.parties(X, c, true); },
  streams(X, c, money){
    const F = (window.FOLDERS && typeof FOLDERS === 'object') ? FOLDERS : {}, acc = { left: 0 };
    const ids = [...new Set(X.live.map(x => String(x.folder || '')).filter(Boolean))];
    const items = ids.map(id => { const L = X.live.filter(x => String(x.folder) === id); return { k: id, t: (F[id] && F[id].name) || id, names: [id, F[id] && F[id].name], n: money ? _lnSum(L, acc) : L.length, ids: _lnIds(L) }; }).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
    return _lnBars(items, { money, left: acc.left });
  },
  streams_value(X, c){ return LS_READ.streams(X, c, true); },
  /* THEN AND NOW (owner, 28 Nov 2026): live contracts per value stream in the monthly picture the server kept (one a
     month, per stream, never rewritten — hbSnapsNow) against today's count of the same streams. The picture keeps
     streams only, so a party or a stage cannot narrow it, and that is SAID; a month with no picture says which months
     have one. The stream that moved most is drawn in the accent; the change is written on every row. Today's bar is a
     press to today's contracts; the picture's contracts are not kept, so then is no door. */
  then_now(X){
    if (X.where && (X.where.party || X.where.stage)) return { type: 'say', lk: 'ls_then_where' };
    const S = (typeof hbSnapsNow === 'function') ? hbSnapsNow() : null;
    if (S == null) return { type: 'say', lk: 'ls_then_wait' };
    const cur = _lnMonthKey(new Date()), past = S.filter(s => s && s.month < cur && s.byFolder && typeof s.byFolder === 'object' && s.live != null);   // a picture kept before live meant signed says null, never compared
    if (!past.length) return { type: 'say', lk: 'ls_then_none' };
    const want = X.period && X.period.from, snap = want ? past.find(s => s.month === want) : past[past.length - 1];
    if (!snap) return { type: 'say', lk: 'ls_then_no_month', vars: { m: _lnMonthWord(want, true), list: past.slice(-6).map(s => _lnMonthWord(s.month, true)).join(', ') } };
    const F = (window.FOLDERS && typeof FOLDERS === 'object') ? FOLDERS : {};
    const only = X.where && X.where.stream ? String(X.where.stream) : '';
    const now = X.cs.filter(_lnInForce);
    const keys = [...new Set(Object.keys(snap.byFolder).concat(now.map(x => String(x.folder || ''))))].filter(f => f && (!only || f === only));
    const items = keys.map(f => { const L = now.filter(x => String(x.folder) === f), then = Number((snap.byFolder[f] || {}).live) || 0;
      return { k: f, t: (F[f] && F[f].name) || f, names: [f, F[f] && F[f].name], then, n: L.length, ids: _lnIds(L) }; })
      .filter(x => x.then || x.n).sort((a, b) => b.n - a.n || b.then - a.then);
    if (!items.length) return null;
    const most = items.reduce((m, x, i) => Math.abs(x.n - x.then) > Math.abs(items[m].n - items[m].then) ? i : m, 0);
    items.forEach((x, i) => { if (i === most && x.n !== x.then) x.tone = 'accent'; else x.quiet = true; });
    return { type: 'bars', pair: true, thenMonth: snap.month, items };
  },
  /* THE CONTRACTS THEMSELVES: a sentence that names contracts shows them */
  /* DRAFTS BY READINESS: one segmented bar, each part a door to its drafts */
  drafts_ready(X){
    const D = _lnDrafts(X); if (!D.length) return null;
    const by = { ready: [], missing: [], sitting: [], lapsed: [] };
    D.forEach(c => by[_lnDraftState(c)].push(c));
    return { type: 'seg', total: D.length, draftsN: D.length, parts: LS_DR_KINDS.map(k => ({ k, lk: LS_DR_LK[k], tone: LS_DR_TONE[k], n: by[k].length, ids: _lnIds(by[k]) })) };
  },
  /* WHAT'S MISSING ON THE DRAFTS: a bar per kind of detail, biggest first, then the drafts owing the most */
  drafts_missing(X){
    const D = _lnDrafts(X).filter(c => !_lnLapsed(c)); if (!D.length) return null;
    const by = { party: [], value: [], start: [], blanks: [] }; const owing = [];
    D.forEach(c => { const o = _lnOwed(c); if (!o.n) return; owing.push({ c, n: o.n });
      if (o.has.party) by.party.push(c); if (o.has.value) by.value.push(c); if (o.has.start) by.start.push(c); if (o.has.blanks) by.blanks.push(c); });
    if (!owing.length) return { type: 'say', lk: 'ls_dm_none' };
    const items = LS_DM_KEYS.map(k => ({ k, lk: LS_DM_LK[k], tone: 'var(--st-amber-dot)', n: by[k].length, ids: _lnIds(by[k]) })).filter(x => x.n).sort((a, b) => b.n - a.n);
    const top = owing.sort((a, b) => b.n - a.n || _lnName(a.c).localeCompare(_lnName(b.c))).slice(0, LS_UNDER);
    return { type: 'bars', draftsN: D.length, items, under: top.map(x => _lnUnderRow(x.c)), more: owing.length - top.length, allIds: _lnIds(owing.map(x => x.c)) };
  },
  /* HOW LONG THE DRAFTS HAVE SAT: four columns by days since anything happened, then the oldest */
  drafts_age(X){
    const D = _lnDrafts(X); if (!D.length) return null;
    const aged = D.map(c => ({ c, d: _lnAgeDays(c) })).filter(x => x.d != null);
    if (!aged.length) return null;
    const items = LS_DA_BANDS.map(B => { const L = aged.filter(x => x.d >= B.lo && x.d <= B.hi).map(x => x.c); return { k: B.k, lk: B.lk, tone: B.tone, n: L.length, ids: _lnIds(L) }; });
    const old = aged.slice().sort((a, b) => b.d - a.d).slice(0, LS_UNDER - 1);
    return { type: 'bars', cols: true, draftsN: D.length, items, under: old.map(x => _lnUnderRow(x.c)) };
  },
  /* DRAFTS WHOSE END DATE HAS PASSED: each on its own line, drafted → ended → today */
  drafts_lapsed(X){
    const L = _lnDrafts(X).filter(_lnLapsed).sort((a, b) => String(a.expiry).localeCompare(String(b.expiry)));
    if (!L.length) return { type: 'say', lk: 'ls_dl_none' };
    const rows = L.slice(0, LS_ROWS);
    const made = c => { const a = Array.isArray(c.audit) && c.audit.length ? c.audit[0].at : (c._raisedAt || c.createdAt || ''); return String(a || '').slice(0, 10); };
    return { type: 'table', lapsed: true, draftsN: _lnDrafts(X).length, more: L.length - rows.length, allIds: _lnIds(L), head: ['ls_h_agreement', 'ls_h_ended'],
      rows: rows.map(c => ({ k: c.id, stream: c.folder || '', names: [c.id, _lnRef(c), _lnName(c)], made: made(c), ended: String(c.expiry).slice(0, 10), d: -_lnDays(c.expiry),
        cells: [{ t: _lnName(c), sub: String(c.counterparty || '') || _lnT('ls_no_party') }, { day: String(c.expiry).slice(0, 10) }] })) };
  },
  contracts(X, c, money){
    if (!X.live.length) return null;
    const acc = { left: 0 };
    const val = x => _lnSum([x], acc);
    const all = X.live.slice().sort(money ? ((a, b) => val(b) - val(a)) : ((a, b) => (_lnStageOrder[a.status] ?? 9) - (_lnStageOrder[b.status] ?? 9) || _lnName(a).localeCompare(_lnName(b))));
    const rows = all.slice(0, LS_ROWS + 2);
    acc.left = 0;
    return { type: 'table', more: all.length - rows.length, allIds: _lnIds(all), money, head: ['ls_h_agreement', 'ls_h_stage', money ? 'ls_h_value' : 'ls_h_ends'],
      rows: rows.map(x => { const e = _lnExpiry(x); return { k: x.id, stream: x.folder || '', names: [x.id, _lnRef(x), _lnName(x), x.counterparty],
        cells: [{ t: _lnName(x), sub: x.counterparty || '' }, { st: x.status, lk: LS_STAGE_WORD[x.status] || '' }, money ? { money: val(x) } : (e ? { day: String(e).slice(0, 10) } : { t: '—' })] }; }), left: acc.left };
  },
  contracts_value(X, c){ return LS_READ.contracts(X, c, true); },
  approvals(X){
    if (!lsMayAct()) return { type: 'say', lk: 'ls_viewer' };
    if (typeof apWorkRows !== 'function') return null;
    let W = null; try { W = apWorkRows(); } catch (_){ globalThis.hatiQuiet?.('lesson:approvals', _); W = null; }
    const all = W ? W.yours.filter(r => r && r.c && !r.done && X.ids.has(r.c.id)) : [];
    if (!all.length) return null;
    const rows = all.slice(0, LS_ROWS);
    return { type: 'table', more: all.length - rows.length, allIds: _lnIds(all.map(r => r.c)), head: ['ls_h_agreement', 'ls_h_kind', 'ls_h_waited'], rows: rows.map((r, i) => ({ k: r.c.id, names: [r.c.id, _lnRef(r.c), _lnName(r.c)],
      cells: [{ t: _lnName(r.c) }, { lk: r.type === 'signature' ? 'ls_signature' : 'ls_approval' }, { lk: 'ls_days', vars: { n: Number(r.idle) || 0 } }], hot: i === 0 })) };
  },
  pay_days(){
    const P = (typeof hbPayFigs === 'function') ? hbPayFigs() : null; if (!P) return null;
    const items = [{ k: 'wewait', lk: 'ls_cust_pay', f: P.wewait }, { k: 'wepay', lk: 'ls_we_pay', f: P.wepay }].filter(x => x.f && !x.f.none).map(x => ({ k: x.k, lk: x.lk, n: x.f.n }));
    return _lnBars(items, { unit: 'days' });
  },
  /* ---- one contract ---- */
  playbook(X, c){
    const V = c && c.playbook && Array.isArray(c.playbook.verdicts) ? c.playbook.verdicts : null;
    if (!V || !V.length) return { type: 'say', lk: 'ls_no_playbook' };
    const n = { met: 0, dev: 0, missing: 0 };
    V.forEach(v => { if (v.status === 'aligned') n.met++; else if (v.status === 'deviation') n.dev++; else if (v.status === 'missing') n.missing++; });
    const tot = n.met + n.dev + n.missing; if (!tot) return { type: 'say', lk: 'ls_no_playbook' };
    return { type: 'ring', mid: `${n.met}/${tot}`, parts: [{ k: 'met', lk: 'ls_met', n: n.met, tone: 'Signed' }, { k: 'dev', lk: 'ls_not_met', n: n.dev, tone: 'Under Review' }, { k: 'missing', lk: 'ls_missing', n: n.missing, tone: 'Declined' }].filter(p => p.n) };
  },
  /* WHAT JAMBO FOUND is the Clauses tab's own count, read off the paper on screen — so only for the contract whose
     paper IS on screen; for any other the step says where to see it, never another paper's count */
  findings(X, c){
    const onScreen = !!(c && window.intel && intel.paper && intel.paper.mode === 'paper' && String(intel.paper.id) === String(c.id));
    if (!onScreen) return { type: 'say', lk: 'ls_open_clauses' };
    let L = null; try { L = (typeof stkLivePoints === 'function') ? stkLivePoints(c) : null; } catch (_){ globalThis.hatiQuiet?.('lesson:findings', _); L = null; }
    if (!L) return { type: 'say', lk: 'ls_not_read' };
    const n = (typeof stkCounts === 'function') ? stkCounts(L) : { need: 0, look: 0, note: 0 };
    if (!n.need && !n.look && !n.note) return { type: 'say', lk: 'ls_nothing_found' };
    return _lnBars([{ k: 'need', lk: 'ls_need', n: n.need, tone: 'Declined' }, { k: 'look', lk: 'ls_look', n: n.look, tone: 'Under Review' }, { k: 'note', lk: 'ls_note', n: n.note, tone: 'Draft' }]);
  },
  risks_here(X, c){
    const L = (typeof riskItemsOf === 'function') ? riskItemsOf(c).filter(it => !(typeof riskOpenOf === 'function') || riskOpenOf(c, it) !== false) : [];
    if (!L.length) return null;
    const sev = v => v === 'high' ? 'ls_high' : v === 'low' ? 'ls_low' : 'ls_medium';
    const rows = L.slice(0, LS_ROWS);
    return { type: 'table', more: L.length - rows.length, head: ['ls_h_what', 'ls_h_sev'], rows: rows.map(it => ({ k: String(it.key || it.title), names: [it.title], cells: [{ t: it.title || it.kind || '' }, { lk: sev(it.sev) }], hot: it.sev === 'high' })) };
  },
  before_sign(X, c){
    const L = (typeof signBlockers === 'function') ? signBlockers(c) : [];
    if (!L.length) return { type: 'say', lk: 'ls_nothing_stands' };
    const rows = L.slice(0, LS_ROWS);
    return { type: 'table', more: L.length - rows.length, head: ['ls_h_before'], rows: rows.map(b => ({ k: String(b.key), names: [b.label, b.short], cells: [{ t: b.label || b.short || '' }] })) };
  },
  changes(X, c){
    const L = (Array.isArray(c && c.changes) ? c.changes : []).filter(x => x && !x.withdrawn && x.status !== 'superseded' && !x.formattingOnly);
    if (!L.length) return { type: 'say', lk: 'ls_no_changes' };
    const n = st => L.filter(x => x.status === st).length;
    return { type: 'blocks', cols: [{ k: 'all', lk: 'ls_proposed', n: L.length, tone: 'Draft', kind: 'total' }, { k: 'accepted', lk: 'ls_accepted', n: n('accepted'), tone: 'Signed', kind: 'down' },
      { k: 'rejected', lk: 'ls_rejected', n: n('rejected'), tone: 'Draft', kind: 'down' }, { k: 'countered', lk: 'ls_countered', n: n('countered'), tone: 'Under Review', kind: 'down' },
      { k: 'pending', lk: 'ls_open', n: n('pending'), tone: 'Declined', kind: 'left' }] };
  },
  open_changes(X, c){
    const L = (Array.isArray(c && c.changes) ? c.changes : []).filter(x => x && x.status === 'pending' && !x.withdrawn);
    if (!L.length) return { type: 'say', lk: 'ls_no_open' };
    const age = x => { const t = Date.parse(x.createdAt || x.at || ''); return Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 86400000)) : null; };
    const all = L.map(x => ({ x, d: age(x) })).sort((a, b) => (b.d || 0) - (a.d || 0)), rows = all.slice(0, LS_ROWS);
    return { type: 'table', more: all.length - rows.length, head: ['ls_h_clause', 'ls_h_side', 'ls_h_open'], rows: rows.map((r, i) => ({ k: String(r.x.id || i), names: [r.x.clauseLabel],
      cells: [{ t: r.x.clauseLabel || '—' }, { lk: r.x.authorSide === 'counterparty' ? 'ls_them' : 'ls_us' }, r.d == null ? { t: '—' } : { lk: 'ls_days', vars: { n: r.d } }], hot: i === 0 })) };
  },
  contract_duties(X, c){
    const L = (Array.isArray(c && c.obligations) ? c.obligations : []).filter(o => o && (typeof obState !== 'function' || obState(o) !== 'done'));
    if (!L.length) return { type: 'say', lk: 'ls_no_duties' };
    const due = o => (typeof obligationDue === 'function') ? obligationDue(o) : o.due;
    const all = L.slice().sort((a, b) => String(due(a) || '9').localeCompare(String(due(b) || '9'))), rows = all.slice(0, LS_ROWS);
    return { type: 'table', more: all.length - rows.length, head: ['ls_h_duty', 'ls_h_whose', 'ls_h_due'], rows: rows.map(o => { const d = due(o); return { k: String(o.id || _lnDuty(o)), names: [_lnDuty(o)],
      cells: [{ t: _lnDuty(o) }, { lk: _lnWhoseKey(_lnWhose(o)) }, d ? { day: String(d).slice(0, 10) } : { t: '—' }], hot: d != null && (_lnDays(d) ?? 0) < 0 && !(typeof obligationWaits === 'function' && obligationWaits(o, c)) }; }) };   /* held back, or its deal on hold: not late (owner, 30 Nov 2026) */
  },
};

/* ONE READING, ACCESS FIRST: a money reading for someone without money rights is its count, with the message */
function lessonBoard(what, c, show){
  const S = (typeof walkShowOf === 'function') ? walkShowOf(what) : null;
  if (!S || typeof LS_READ[what] !== 'function') return { type: 'say', lk: 'ls_empty' };
  if (S.of === 'contract' && !c) return { type: 'say', lk: 'ls_none_contract' };
  const X = lessonScope(S.whole ? null : show);
  /* the scope this drawing counted, drawn in its head: what it was narrowed to and how many contracts that is */
  const scope = S.of === 'book' ? { stream: X.where && X.where.stream || '', party: X.where && X.where.party || '', stage: X.where && X.where.stage || '',
    period: X.period || null, n: X.live.length, whole: !X.where } : null;
  const read = k => { let b = null; try { b = LS_READ[k](X, c); } catch (_){ globalThis.hatiQuiet?.('lesson:read', _); b = null; } return b; };
  if (S.money && !lsMoneyOk()){
    const twin = read(S.twin);
    return Object.assign(twin || { type: 'say', lk: X.where ? 'ls_none_here' : 'ls_empty' }, { nomoney: true, what: S.twin }, scope ? { scope } : {});
  }
  const got = read(what);
  /* a drafts picture counted the drafts: its head says so ("Drafting · 6 contracts"), never the whole book */
  const sc = scope && got && got.draftsN != null ? Object.assign({}, scope, { stage: 'Draft', n: got.draftsN, whole: false }) : scope;
  return Object.assign(got || { type: 'say', lk: X.where ? 'ls_none_here' : 'ls_empty' }, { what }, sc ? { scope: sc } : {});
}
/* THE PLAN (js/walkplan.js) MADE A LESSON: every drawing filled now, kept with the message */
let _lnSeq = 0;
/* A STEP'S SENTENCE IS READ AS WORDS (owner, 29 Nov 2026, from a photo: "{!MK-248 (…) expires tomorrow, 2026-11-30}"):
   the tone marks Jambo learns for charts ({!…} needs attention, {+…} good, {-…} weak) are drawn as bold, never as
   braces; a date written as 2026-11-30 is said as the reader's own date ("30 Nov 2026"). Applied once, where the plan
   is filled, so what is drawn, what is checked and what is copied all read the same sentence. */
function lessonSayClean(say){
  let t = String(say || '').replace(/\{[!+\-]\s*([^{}]*?)\s*\}/g, (m, w) => { w = w.replace(/\*\*/g, '').trim(); return w ? '**' + w + '**' : ''; });
  /* a stray mark the model left unclosed or unopened never reaches the screen */
  t = t.replace(/\{[!+\-]/g, '').replace(/([.!?)\w])\}/g, '$1');
  t = t.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (m, y, mo, d) => {
    const dt = new Date(+y, +mo - 1, +d);
    if (isNaN(dt) || dt.getMonth() !== +mo - 1) return m;
    try { return dt.toLocaleDateString(typeof langLocale === 'function' ? langLocale() : undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_){ globalThis.hatiQuiet?.('lesson:lessonSayClean', _); return m; }
  });
  return t;
}
function lessonFill(plan){
  if (!plan || !Array.isArray(plan.steps) || !plan.steps.length) return null;
  const c = plan.contractId && typeof getContract === 'function' ? getContract(plan.contractId) : null;
  const steps = plan.steps.map(s => s.show ? { say: lessonSayClean(s.say), board: lessonBoard(s.show.what, c, s.show) } : { say: lessonSayClean(s.say), op: s.op });
  return { id: 'ls' + Date.now().toString(36) + (++_lnSeq), title: String(plan.title || ''), cid: c ? c.id : '', cname: c ? _lnName(c) : '', made: new Date().toISOString(), steps };
}
/* ---------------- EVERY NUMBER IN A SENTENCE IS ONE THE DRAWINGS SHOW ----------------
   (owner, 27 Nov 2026: "The results must be perfect for the user") A sentence said "7 contracts" over a drawing of
   192. Each number Jambo writes — a count, a total, a value, a share, a number of days — is checked against what the
   lesson's drawings show: their figures, their totals, their shares, their scope's count. A lesson that fails goes
   back to him ONCE with what the drawings show (lessonSettle); what still fails is said in plain words built from the
   drawing itself (lessonPlain), never with his number. Dates, years, references and names are not figures. */
const LS_NUM_WORDS = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, sju: 7, åtta: 8, nio: 9, tio: 10, elva: 11, tolv: 12 };
const LS_MONTH_RE = '(?:jan(?:uary|uari)?|feb(?:ruary|ruari)?|mar(?:ch|s)?|apr(?:il)?|ma[jy]|june?|juni|july?|juli|aug(?:ust|usti)?|sep(?:t(?:ember)?)?|oct(?:ober)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const LS_SCALE = { k: 1e3, thousand: 1e3, tusen: 1e3, tkr: 1e3, m: 1e6, mn: 1e6, million: 1e6, millions: 1e6, miljon: 1e6, miljoner: 1e6, mkr: 1e6, bn: 1e9, b: 1e9, billion: 1e9, miljard: 1e9, miljarder: 1e9 };
/* the figures a lesson's drawings show: exact counts, money (with its totals), shares in whole per cent */
function lessonFigures(L){
  const counts = new Set([0]), money = [], pct = new Set(), words = [];
  const add = n => { if (n != null && isFinite(n)) counts.add(Math.round(n)); };
  for (const st of (L && L.steps) || []){
    if (st.op && Array.isArray(st.op.names)) add(st.op.names.length);
    const b = st.board; if (!b) continue;
    if (b.scope && b.scope.n != null) add(b.scope.n);
    if (b.more) add(b.more); if (b.left) add(b.left);
    const nums = [];
    if (b.type === 'bars') b.items.forEach(x => { nums.push(Number(x.n) || 0); if (x.vars && x.vars.n != null) add(x.vars.n);
      if (b.pair){ add(x.then); add(Math.abs((Number(x.n) || 0) - (Number(x.then) || 0))); } });
    if (b.type === 'bars' && b.pair){ const tt = b.items.reduce((a, x) => a + (Number(x.then) || 0), 0), tn = b.items.reduce((a, x) => a + (Number(x.n) || 0), 0); add(tt); add(Math.abs(tn - tt)); }
    if (b.type === 'seg'){ b.parts.forEach(x => nums.push(Number(x.n) || 0)); add(b.total); }
    (b.under || []).forEach(r => { add(r.d); add(r.owed); });
    if (b.type === 'table' && b.lapsed) b.rows.forEach(r => add(r.d));
    if (b.type === 'ring'){ b.parts.forEach(x => nums.push(Number(x.n) || 0)); String(b.mid || '').split('/').forEach(v => add(Number(v))); }
    if (b.type === 'line') b.pts.forEach(x => { if (x.n != null) nums.push(Number(x.n)); });
    if (b.type === 'blocks') b.cols.forEach(x => add(x.n));
    if (b.type === 'table' && b.bar) Object.values(b.bar).forEach(v => add((v || []).length));
    if (b.type === 'table' && b.renew){ add(b.total); add(b.week); add(b.month); add(b.week + b.month); b.rows.forEach(r => add(r.d)); }
    if (b.type === 'table' && b.waits){ add(b.total); if (b.oldest != null) add(b.oldest);
      b.rows.forEach(r => String(r.what || '').replace(/\d+/g, d => { add(Number(d)); return d; })); }
    if (b.type === 'table'){ add(b.rows.length); add(b.rows.length + (b.more || 0));
      b.rows.forEach(r => r.cells.forEach(x => { if (x.v != null) add(Number(x.v)); if (x.vars && x.vars.n != null) add(Number(x.vars.n)); if (x.money != null) money.push(Number(x.money)); [x.t, x.sub].forEach(t => { if (t && /\d/.test(String(t))) words.push(String(t)); }); }));
      add(b.rows.filter(r => r.hot).length); }
    /* how many bars, months or rows the drawing has, and any number its own labels print ("Ending in 90 days") */
    add((b.items || b.pts || b.parts || []).length);
    [].concat(b.items || [], b.parts || [], b.cols || []).forEach(x => { String(_lnLabel(x)).replace(/\d+/g, d => { add(Number(d)); return d; }); });
    (b.rows || []).forEach(r => r.cells.forEach(x => { if (x.lk) String(_lnT(x.lk, x.vars)).replace(/\d+/g, d => { add(Number(d)); return d; }); }));
    const tot = b.money ? nums.reduce((a, v) => _lnPlus(a, v), 0) : nums.reduce((a, v) => a + v, 0);   /* a money total in whole cents (Rule 5) */
    if (b.money){ nums.forEach(v => money.push(v)); money.push(tot); }
    else { nums.forEach(add); add(tot); add(nums.filter(v => v > 0).length); }
    if (tot > 0 && (b.type === 'bars' || b.type === 'ring')) nums.forEach(v => { const p = v / tot * 100; pct.add(Math.floor(p)); pct.add(Math.round(p)); pct.add(Math.ceil(p)); });
  }
  return { counts, money, pct, words };
}
/* the numbers a sentence claims: what is left once dates, years, references, ordinals and drawn names are taken out */
function lessonNumbersOf(say, words){
  let t = lessonWords(say).map(_lnWordText).join(' ');
  (words || []).forEach(w => { if (w) t = t.split(w).join(' '); });
  t = t.replace(/\b[A-Z]{2,5}-[A-Za-z0-9-]*\d[\w-]*/g, ' ')
    .replace(/(?:§|\b(?:clause|section|article|art\.|klausul|avsnitt|punkt|round|runda|version|v))\s*\d+(?:\.\d+)*/gi, ' ')
    .replace(/\b\d{4}-\d{2}(?:-\d{2})?\b/g, ' ')
    .replace(new RegExp('\\b\\d{1,2}(?:st|nd|rd|th|:e|:a)?\\s+' + LS_MONTH_RE + '\\b', 'gi'), ' ')
    .replace(new RegExp('\\b' + LS_MONTH_RE + '\\s+\\d{1,2}(?:st|nd|rd|th)?\\b', 'gi'), ' ')
    .replace(/\b(?:19|20)\d{2}\b/g, ' ').replace(/\bQ[1-4]\b/gi, ' ').replace(/\b\d+(?:st|nd|rd|th|:e|:a)\b/gi, ' ');
  const out = [];
  const re = /(SEK|KES|USD|EUR|GBP|NOK|DKK|kr|\$|€|£)?\s?(\d{1,3}(?:[ ,.]\d{3})+|\d+(?:[.,]\d+)?)\s?(%|percent|procent|tkr|mkr|thousand|tusen|millions?|miljon(?:er)?|billion|miljard(?:er)?|mn|bn|k|m|b)?(?![\w])/gi;
  let m;
  while ((m = re.exec(t))){
    const raw = m[2]; const sep = /^\d{1,3}(?:[ ,.]\d{3})+$/.test(raw);
    const v = sep ? Number(raw.replace(/[ ,.]/g, '')) : Number(raw.replace(',', '.'));
    if (!isFinite(v)) continue;
    const unit = (m[3] || '').toLowerCase();
    if (unit === '%' || unit === 'percent' || unit === 'procent'){ out.push({ s: m[0].trim(), v, pct: true }); continue; }
    const scale = LS_SCALE[unit] || 1;
    out.push({ s: m[0].trim(), v: v * scale, money: !!m[1] || scale > 1 });
  }
  t.split(/[^a-zåäö]+/i).forEach(w => { const n = LS_NUM_WORDS[w.toLowerCase()]; if (n) out.push({ s: w, v: n }); });
  return out;
}
const _lnNear = (v, list, rel) => list.some(x => x === v || (x > 0 && Math.abs(v - x) / x <= rel) || Math.abs(v - x) < 0.5);
/* the steps whose sentence says a number no drawing shows: [{ i, said: ['7', 'SEK 87M'] }] */
function lessonCheck(L){
  const F = lessonFigures(L), counts = [...F.counts];
  const out = [];
  ((L && L.steps) || []).forEach((st, i) => {
    const bad = lessonNumbersOf(st.say, F.words).filter(x => x.pct ? ![...F.pct].some(p => Math.abs(p - x.v) <= 1)
      : x.money ? !_lnNear(x.v, F.money.concat(counts), 0.06)
      : !(F.counts.has(Math.round(x.v)) && Math.abs(x.v - Math.round(x.v)) < 1e-9) && !_lnNear(x.v, F.money, 0.005));
    if (bad.length) out.push({ i, said: bad.map(x => x.s) });
  });
  return out;
}
/* what the drawings show, in words, for the note that sends a lesson back */
function lessonShowsSay(b){
  if (!b) return '';
  const sc = b.scope ? ` (${lessonScopeWords(b.scope)})` : '';
  const f = x => `${_lnLabel(x)} ${_lnFig(x.n, b)}`;
  if (b.type === 'bars' && b.pair) return b.items.map(x => `${_lnLabel(x)} ${_lnPairFig(x)}`).join(', ') + ` (${_lnMonthWord(b.thenMonth, true)} → ${_lnT('ls_then_today')})` + sc;
  if (b.type === 'bars') return b.items.map(f).join(', ') + sc;
  if (b.type === 'ring') return b.parts.map(f).join(', ') + sc;
  if (b.type === 'line') return b.pts.filter(x => x.n != null).map(x => `${_lnMonthWord(x.m, true)} ${_lnFig(x.n, b)}`).join(', ') + sc;
  if (b.type === 'blocks') return b.cols.map(x => `${_lnLabel(x)} ${x.n}`).join(', ');
  if (b.type === 'table') return `${b.rows.length + (b.more || 0)} rows` + sc;
  return _lnT(b.lk || 'ls_empty') + sc;
}
function lessonCheckNote(L, bad){
  return '[HaTi checked the lesson against its drawings. ' + bad.map(x => { let k = x.i; while (k > 0 && !L.steps[k].board) k--;
    return `Step ${x.i + 1} says ${x.said.join(', ')}, but its drawing shows: ${lessonShowsSay(L.steps[k] && L.steps[k].board)}.`; }).join(' ')
    + ' Narrow the drawings to exactly what the person asked about (where: the value stream, the counterparty, the stage; period: the months), or say only numbers the drawings show; then call walk_through again with the corrected lesson.]';
}
/* what still fails after the one retry is said plainly, from the drawing itself — never with an unshown number */
function lessonPlain(L, bad){
  bad.forEach(x => { const st = L.steps[x.i]; if (!st) return;
    if (!st.board){ const nm = (st.op && st.op.names || []).slice(0, 3).join(', ');
      st.say = nm ? _lnT('ls_plain_lit_names', { names: nm }) : _lnT('ls_plain_lit'); st.plain = true; return; }
    const b = st.board, H = lessonHeadOf(b);
    const what = b.type === 'table' ? _lnT(b.head && b.head[0] || 'ls_h_item') : `${_lnT(H[1])} · ${_lnT(H[0])}`;
    st.say = _lnT('ls_plain', { what, scope: b.scope ? lessonScopeWords(b.scope) : L.title }); st.plain = true; });
  return L;
}
/* THE ONE SETTLING, BOTH HOSTS: fill, check, ask once more with what the drawings show, then plain words for the rest.
   `again(note)` asks Jambo with the note (the host's own copilotAsk); a failed ask keeps the first lesson. */
async function lessonSettle(res, again){
  if (!res || !res.lesson) return res;
  let L = lessonFill(res.lesson); if (!L) return res;
  let bad = lessonCheck(L);
  if (bad.length && typeof again === 'function'){
    let r2 = null; try { r2 = await again(lessonCheckNote(L, bad)); } catch (_){ globalThis.hatiQuiet?.('lesson:lessonSettle', _); r2 = null; }
    if (r2 && r2.lesson){ const L2 = lessonFill(r2.lesson); const bad2 = L2 ? lessonCheck(L2) : bad; if (L2 && bad2.length <= bad.length){ res = r2; L = L2; bad = bad2; } }
  }
  if (bad.length) lessonPlain(L, bad);
  return Object.assign({}, res, { _lessonFilled: L });
}

/* THE ANSWER CARRIED A LESSON (both hosts' answer readers ask this first): the message the conversation keeps */
function lessonFromAnswer(res){
  if (!res || !res.lesson) return null;
  const L = res._lessonFilled || lessonFill(res.lesson); if (!L) return null;
  _lnRun.set(L.id, { shown: 1, at: [lsNow()] });
  const sum = (typeof walkSummary === 'function') ? walkSummary(L, L.steps) : String(res.answer || '');
  return { host: 'ai', lesson: L, text: _lnE(sum) };
}

/* ---------------- THE RUN: which steps stand, and WHEN each was revealed (memory only) ---------------- */
const _lnRun = new Map();
const _lnKept = new Map();
const lsNow = () => (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
const lsPhone = () => { try { return typeof matchMedia === 'function' && matchMedia(window.M_QUERY || 'screen and (max-width: 767px)').matches; } catch (_){ globalThis.hatiQuiet?.('lesson:lsPhone', _); return false; } };
function lessonRunOf(L){
  let R = _lnRun.get(L.id);
  /* not run in this sitting (a reload, the phone): the lesson stands finished and still */
  if (!R || lsPhone()){ R = { shown: L.steps.length, at: [], still: true }; if (!_lnRun.has(L.id)) _lnRun.set(L.id, R); }
  return R;
}

/* ---------------- DRAWING ---------------- */
const _lnTone = t => (typeof t === 'string' && t.indexOf('var(') === 0) ? t : t === 'accent' ? 'var(--accent-ink)' : (typeof hmStageTone === 'function' && t) ? (hmStageTone(t) || 'var(--st-gray-dot)') : 'var(--st-gray-dot)';
const _lnMonthWord = (m, long) => { const [y, mo] = String(m).split('-').map(Number); try { return new Date(y, mo - 1, 1).toLocaleDateString(typeof langLocale === 'function' ? langLocale() : undefined, long ? { month: 'short', year: 'numeric' } : { month: 'short' }); } catch (_){ globalThis.hatiQuiet?.('lesson:_lnMonthWord', _); return m; } };
const _lnDayWord = d => { try { return new Date(d + 'T00:00:00').toLocaleDateString(typeof langLocale === 'function' ? langLocale() : undefined, { day: 'numeric', month: 'short' }); } catch (_){ globalThis.hatiQuiet?.('lesson:_lnDayWord', _); return d; } };
function _lnLabel(x){
  if (x.st && x.lk){ const w = String(_lnT(x.lk)); return w.charAt(0) + w.slice(1).toLowerCase(); }   /* as the Board's key draws it: "In review" */
  if (x.st) return (typeof statusLabel === 'function') ? statusLabel(x.st) : x.st;
  if (x.m) return _lnMonthWord(x.m);
  if (x.lk) return _lnT(x.lk, x.vars);
  return String(x.t == null ? '' : x.t);
}
/* then and now on one row: "12 → 15 · +3" (the change always written, never only drawn) */
function _lnPairFig(x){ const d = (Number(x.n) || 0) - (Number(x.then) || 0); return `${x.then} → ${x.n} · ${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)}`; }
function _lnFig(n, b){
  if (n == null) return '—';
  if (b && b.money) return (typeof fmtMoneyShortIn === 'function') ? fmtMoneyShortIn(n) : String(Math.round(n));
  if (b && b.unit === 'days') return _lnT('ls_days', { n });
  return String(n);
}
/* EVERY DRAWING IS A TABLE (owner, 27 Nov 2026: "The tables are not structured or in tables. This is very
   unprofessional"): a white card with a head row naming its columns and figures in one right column; no grey
   shading and no lines inside it (the owner, the same day: "keep them white", "Remove the grey lines inside the charts").
   The heads follow the reading (`b.what`; a money step's count twin names its own). */
const LS_HEADS = { stages: ['ls_h_stage', 'ls_h_contracts'], stages_value: ['ls_h_stage', 'ls_h_value'], ending_months: ['ls_h_month', 'ls_h_contracts'],
  ending_value: ['ls_h_month', 'ls_h_value'], duties_split: ['ls_h_whose', 'ls_h_duties'], duties_months: ['ls_h_due', 'ls_h_duties'], risk: ['ls_h_risk', 'ls_h_contracts'],
  signed_months: ['ls_h_month', 'ls_h_contracts'], days_to_sign: ['ls_h_month', 'ls_h_avg_days'], parties: ['ls_h_party', 'ls_h_contracts'], parties_value: ['ls_h_party', 'ls_h_value'],
  streams: ['ls_h_stream', 'ls_h_contracts'], streams_value: ['ls_h_stream', 'ls_h_value'], pay_days: ['ls_h_who_pays', 'ls_h_days'], playbook: ['ls_h_positions', 'ls_h_count'],
  findings: ['ls_h_finding', 'ls_h_count'], changes: ['ls_h_changes', 'ls_h_count'], then_now: ['ls_h_stream', 'ls_h_then_now'],
  drafts_ready: ['ls_h_readiness', 'ls_h_drafts'], drafts_missing: ['ls_h_missing', 'ls_h_drafts'], drafts_age: ['ls_h_sat', 'ls_h_drafts'] };
function lessonHeadOf(b){
  const H = LS_HEADS[b && b.what];
  return H || ['ls_h_item', b && b.money ? 'ls_h_value' : b && b.unit === 'days' ? 'ls_h_days' : 'ls_h_count'];
}
/* the figure column is as wide as its longest word, so the head and every row line up */
const _lnVw = (strs) => Math.max(4, ...strs.map(x => String(x).length)) + 1 + 'ch';
/* `d(ms)`: an element's planned start → its style, time-based (negative = already part-way); data-ld keeps the plan */
function _lnD(ms, el){ return `data-ld="${Math.round(ms)}" style="animation-delay:${Math.round(ms - el)}ms"`; }
/* THE SCOPE IN WORDS: what the drawing counted — the stream, the counterparty, the stage, the months, how many
   contracts — so a reader never takes a part for the whole (or the whole for a part) */
function lessonScopeWords(sc){
  if (!sc) return '';
  const F = (window.FOLDERS && typeof FOLDERS === 'object') ? FOLDERS : {};
  const bits = [];
  if (sc.whole) bits.push(_lnT('ls_all_contracts'));
  if (sc.stream) bits.push((F[sc.stream] && F[sc.stream].name) || sc.stream);
  if (sc.party) bits.push(sc.party);
  if (sc.stage) bits.push(_lnLabel({ st: sc.stage, lk: LS_STAGE_WORD[sc.stage] || '' }));
  if (sc.period) bits.push(sc.period.from === sc.period.to ? _lnMonthWord(sc.period.from, true) : `${_lnMonthWord(sc.period.from, true)} – ${_lnMonthWord(sc.period.to, true)}`);
  if (sc.n != null) bits.push(_lnT('ls_n_contracts', { n: sc.n }));
  return bits.join(' · ');
}
/* A TABLE'S HEAD COUNTS ITS OWN LIST (the owner's pick of the Legora + Stripe way, 29 Nov 2026): "All contracts you can
   see · 194 contracts" over a list of 53 read as 194 rows; a list of agreements or duties says how many IT holds,
   in bold, after what it was narrowed to — the book's size stays on every other drawing */
const LS_LIST_NOUN = { ls_h_agreement: 'ls_list_agreements', ls_h_duty: 'ls_list_duties' };
const _lnScopeHtml = b => {
  if (!b || !b.scope) return '';
  const noun = b.type === 'table' && b.head && LS_LIST_NOUN[b.head[0]];
  if (!noun) return `<div class="lsn-scope">${_lnE(lessonScopeWords(b.scope))}</div>`;
  const narrow = lessonScopeWords(Object.assign({}, b.scope, { n: null }));
  return `<div class="lsn-scope">${narrow ? _lnE(narrow) + ' · ' : ''}<b>${_lnE(_lnT(noun, { n: b.rows.length + (b.more || 0) }))}</b></div>`;
};
const _lnStreamOf = (X, id) => { const c = ((X && X.cs) || []).find(x => String(x.id) === String(id)); return c ? (c.folder || '') : ''; };
/* what a card leaves out is said in it: rows past the first few, sums missing a currency's contracts */
function _lnFootHtml(b){
  const bits = [];
  /* "and N more" opens the WHOLE list on Contracts (owner, 30 Nov 2026: a line saying more exists, with no way to it,
     was a dead end) — a door only where the list is of contracts this reader can open; otherwise plain words */
  const moreGo = b.more > 0 && Array.isArray(b.allIds) && b.allIds.length;
  if (b.more > 0) bits.push(moreGo ? `<button type="button" class="ui-link lsn-more-go" data-lsn-act="go" data-lsn-go="all:0">${_lnE(_lnT('ls_more_open', { n: b.more, all: b.allIds.length }))}</button>` : _lnE(_lnT('ls_more', { n: b.more })));
  if (b.left > 0) bits.push(_lnE(_lnT('ls_left_out', { n: b.left })));
  return bits.length ? `<div class="lsn-foot">${bits.join(' · ')}</div>` : '';
}
/* a counted item is a press only where it names the contracts it counts (never a figure of duties, never empty) */
function _lnGoAttrs(x, kind, j, b){
  if (!x || !Array.isArray(x.ids) || !x.ids.length || x.quietGo) return '';
  const fig = kind === 'pts' ? _lnFig(x.n, b) : _lnFig(x.n, b);
  return ` data-lsn-act="go" data-lsn-go="${kind}:${j}" aria-label="${_lnE(_lnT('ls_go_aria', { what: _lnLabel(x), n: fig }))}"`;
}
/* EVERY CONTRACT BY RISK, ONE BAR: high · medium · low as a light each, its count and word under it, each a door */
function _lnRiskBarHtml(b){
  const B = b.bar, parts = [['high', 'r', 'ls_high'], ['medium', 'a', 'ls_medium'], ['low', 'g', 'ls_low']].filter(([k]) => (B[k] || []).length);
  const tot = parts.reduce((a, [k]) => a + B[k].length, 0) || 1;
  return `<div class="lsn-rbar"><div class="lsn-rbar-b" role="img" aria-label="${_lnE(parts.map(([k, , lk]) => B[k].length + ' ' + _lnT(lk)).join(', '))}">${parts.map(([k, t]) => `<i class="is-${t}" style="flex:${B[k].length} 1 0"></i>`).join('')}</div>`
    + `<div class="lsn-rbar-k">${parts.map(([k, t, lk]) => `<button type="button" class="lsn-row-go lsn-lt is-${t}" data-lsn-act="go" data-lsn-go="bar:${k}"><i aria-hidden="true"></i><b>${B[k].length}</b> ${_lnE(_lnT(lk))}</button>`).join('')}<span class="lsn-sp"></span><span class="lsn-of">${_lnE(_lnT('ls_n_contracts', { n: tot }))}</span></div></div>`;
}
/* a table's row is a door only where its key is a contract this reader can open */
function _lnRowGo(r, i){
  let c = null; try { c = (r && r.k && typeof getContract === 'function') ? getContract(r.k) : null; } catch (_){ globalThis.hatiQuiet?.('lesson:_lnRowGo', _); c = null; }
  return c ? ` data-lsn-act="go" data-lsn-go="rows:${i}"` : '';
}
/* under a drawing a target can measure: the latest figure against this person's target with its light, then Change
   target; with no target yet, only Set a target (nothing said that the drawing does not already show) */
function _lnTargetFootHtml(tk, has, last){
  const t = lessonTargetOf(tk);
  const btn = `<button type="button" class="ui-link" data-lsn-act="tgt" data-lsn-tk="${_lnE(tk)}">${_lnE(_lnT(has ? 'ls_tgt_change' : 'ls_tgt_set'))}</button>`;
  if (!has || t == null) return `<div class="lsn-tgt">${btn}</div>`;
  const line = last && last.v != null ? `<span>${_lnE(_lnT('ls_tgt_line', { m: _lnMonthWord(last.m, true), v: _lnFig(last.v, { unit: last.unit }), t: _lnFig(t, { unit: last.unit }) }))}</span>${_lnLightHtml(lessonLight(last.v, t))}` : '';
  return `<div class="lsn-tgt">${line}<span class="lsn-sp"></span>${btn}</div>`;
}
/* WHY? (owner, 28 Nov 2026: "'Why?' on any number"): the latest month's average opens, in place, the agreements it
   averages, the slowest first, and what the month would be without the slowest — HaTi's own arithmetic, no AI.
   A press shows it, a second shuts it; every agreement in it is a press to Contracts showing that one. */
function _lnWhyHtml(p){
  const each = (p && p.each) || []; if (!each.length) return '';
  const mw = _lnMonthWord(p.m, true), rows = each.slice(0, LS_ROWS), more = each.length - rows.length;
  const rest = each.slice(1), without = rest.length ? Math.round(rest.reduce((t, x) => t + x.d, 0) / rest.length) : null;
  const say = rest.length ? _lnT('ls_why_without', { name: each[0].t, d: each[0].d, m: mw, v: without }) : _lnT('ls_why_single', { m: mw, name: each[0].t });
  const vw = _lnVw([_lnT('ls_h_days')].concat(rows.map(x => _lnFig(x.d, { unit: 'days' }))));
  return `<div class="lsn-why"><button type="button" class="ui-link" data-lsn-act="why" aria-expanded="false">${_lnE(_lnT('ls_why_q', { m: mw, n: _lnFig(p.n, { unit: 'days' }) }))}</button>`
    + `<div class="lsn-why-b" hidden><p class="lsn-why-say">${_lnE(say)}</p><div class="lsn-why-tbl" style="--lsn-vw:${vw}"><table><thead><tr><th>${_lnE(_lnT('ls_h_agreement'))}</th><th class="is-r">${_lnE(_lnT('ls_h_days'))}</th></tr></thead><tbody>`
    + rows.map((x, j) => `<tr><td><button type="button" class="lsn-row-go" data-lsn-act="go" data-lsn-go="why:${j}">${_lnE(x.t)}</button></td><td class="is-r">${_lnE(_lnFig(x.d, { unit: 'days' }))}</td></tr>`).join('')
    + `</tbody></table>${more > 0 ? `<div class="lsn-foot">${_lnE(_lnT('ls_more', { n: more }))}</div>` : ''}</div></div></div>`;
}
/* WAITING ON US, THE LEGORA + STRIPE WAY (owner's pick, 29 Nov 2026): the head counts THE LIST ("8 negotiations
   waiting on us · oldest 23 days"), narrowed scope words before it; each row a door into its negotiation (the one door,
   openRedlineWorkbench): the name (two lines, then "…"), the party or "No party on file" in amber and what the changes
   ask, the § and words of their first waiting ask; at the right the days and a bar of them — lit against this person's
   own target, with its word, and a plain bar where no target is set. The foot says what is not shown and how many
   are over the target, and sets or changes the target. */
function _lnWaitsHtml(b, D, gap){
  const t = lessonTargetOf(b.tk), max = Math.max(1, ...b.rows.map(r => Number(r.d) || 0));
  const narrow = b.scope ? lessonScopeWords(Object.assign({}, b.scope, { whole: false, n: null })) : '';
  const head = [narrow, `<b>${_lnE(_lnT('ls_waits_head', { n: b.total }))}</b>`, b.oldest != null ? _lnE(_lnT('ls_waits_oldest', { d: _lnFig(b.oldest, { unit: 'days' }) })) : '']
    .filter(Boolean).map((x, i) => i === 0 && narrow ? _lnE(x) : x).join(' · ');
  const over = t == null ? 0 : b.rows.filter(r => r.d != null && r.d > t).length;
  const row = (r, i) => {
    const L = t != null && r.d != null ? lessonLight(r.d, t) : null, go = _lnRowGo(r, i);
    const w = r.d ? Math.max(3, (r.d / max) * 100) : 0;
    const sub = [r.party ? _lnE(r.party) : `<span class="lsn-wt-none">${_lnE(_lnT('ls_no_party'))}</span>`, r.what ? _lnE(r.what) : ''].filter(Boolean).join(' · ');
    const tag = go ? 'button' : 'div';
    return `<${tag}${go ? ' type="button"' : ''} class="lsn-wt-r${go ? ' is-go' : ''}" data-lsn-k="${_lnE(r.k)}" data-lsn-names="${_lnE((r.names || []).filter(Boolean).join('\u0001'))}"${go} ${D(i * gap)}>`
      + `<span class="lsn-wt-w"><span class="lsn-wt-n" title="${_lnE(r.cells[0].t)}">${_lnE(r.cells[0].t)}</span><span class="lsn-wt-s">${sub}</span>`
      + (r.ask ? `<span class="lsn-wt-q">${r.ask.sec ? `<small>${_lnE(r.ask.sec)}</small> ` : ''}“${_lnE(r.ask.words)}”</span>` : '') + `</span>`
      + `<span class="lsn-wt-d"><b class="${L ? 'is-' + L.k : ''}"${L ? ` title="${_lnE(_lnT(L.lk, { n: L.over }))}"` : ''}>${_lnE(r.d == null ? '—' : _lnT('ls_d_short', { n: r.d }))}</b>`
      + `<span class="lsn-wt-tr" aria-hidden="true"><i class="${L ? 'is-' + L.k : ''}" style="width:${w.toFixed(1)}%"></i></span></span>`
      + `<span class="lsn-wt-c" aria-hidden="true">›</span></${tag}>`; };
  const more = b.more > 0 ? `<span>${_lnE(_lnT('ls_more', { n: b.more }))}</span>` : '';
  const badge = over ? `<span class="lsn-badge is-r"><i aria-hidden="true"></i>${_lnE(_lnT('ls_waits_over', { n: over, t }))}</span>` : '';
  const btn = `<button type="button" class="ui-link" data-lsn-act="tgt" data-lsn-tk="${_lnE(b.tk)}">${_lnE(_lnT(t != null ? 'ls_tgt_change' : 'ls_tgt_set'))}</button>`;
  return `<div class="lsn-bd lsn-card lsn-wt" data-lsn-type="table"><div class="lsn-scope">${head}</div>`
    + `<div class="lsn-wt-h" role="presentation"><span>${_lnE(_lnT('ls_h_waits'))}</span><span class="is-r">${_lnE(_lnT('ls_h_days_waiting'))}</span><span></span></div>`
    + b.rows.map(row).join('') + `<div class="lsn-wt-f">${more}${badge}<span class="lsn-sp"></span>${btn}</div></div>`;
}
/* THE RENEWALS TABLE, THE LEGORA + STRIPE WAY: a timeline of the decisions, rows with the stream's stripe, the badge,
   the paper's words and a days-left pill; the foot counts this week and this month in colour and names the streams */
/* a decision day, with its year once it is far enough off to be read as this year's ("1 Jan" 398 days away) */
const _lnRnDay = (day, d) => { if (d == null || d < 300) return _lnDayWord(day); try { return new Date(day + 'T00:00:00').toLocaleDateString(typeof langLocale === 'function' ? langLocale() : undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_){ globalThis.hatiQuiet?.('lesson:_lnRnDay', _); return day; } };
const _lnUrg = d => d == null ? 'n' : d <= LS_RN_WEEK ? 'r' : d <= LS_RN_MONTH ? 'a' : 'n';
function _lnRenewTimelineHtml(b, D){
  const span = b.span || LS_RN_SPAN, pts = (b.dots || []).filter(p => p.d <= span); if (!pts.length) return '';
  const x = d => Math.min(98, Math.max(2, d / span * 100)).toFixed(1) + '%';
  const by = {}; pts.forEach(p => { (by[p.d] = by[p.d] || []).push(p); });
  /* month marks along the axis: every month over three months, every few over a longer look, the year on January */
  const months = [], t0 = new Date(), n = Math.ceil(span / 30), step = Math.max(1, Math.ceil(n / 4));
  for (let k = step; k <= n; k += step){ const m = new Date(t0.getFullYear(), t0.getMonth() + k, 1); const d = Math.round((m - new Date(t0.getFullYear(), t0.getMonth(), t0.getDate())) / 864e5);
    if (d <= span * 0.97) months.push({ d, w: (() => { try { return m.toLocaleDateString(typeof langLocale === 'function' ? langLocale() : undefined, m.getMonth() === 0 || span > 200 ? { month: 'short', year: 'numeric' } : { month: 'short' }); } catch (_){ globalThis.hatiQuiet?.('lesson:_lnRenewTimelineHtml', _); return ''; } })() }); }
  const first = Math.min(...Object.keys(by).map(Number));
  const dots = Object.keys(by).map(Number).sort((a, c) => a - c).map((d, i) => { const g = by[d], u = _lnUrg(d);
    return `<span class="lsn-rt-p is-${u}" style="left:${x(d)}" title="${_lnE(_lnT('ls_rn_tl_dot', { n: g.length, day: _lnRnDay(g[0].day, d) }))}" ${D(200 + i * 60)}>${g.length > 1 ? `<b>${g.length}</b>` : ''}</span>`; }).join('');
  const g0 = by[first], at = first / span * 100, lbl = `<span class="lsn-rt-l is-${_lnUrg(first)}${at < 12 ? ' is-start' : at > 85 ? ' is-end' : ''}" style="left:${x(first)}">${_lnE(_lnT('ls_rn_tl_first', { n: g0.length, day: _lnRnDay(g0[0].day, first) }))}</span>`;
  return `<div class="lsn-rt" aria-hidden="true"><span class="lsn-rt-ax"></span><span class="lsn-rt-now"></span>${lbl}${dots}${months.map(m => `<span class="lsn-rt-m" style="left:${x(m.d)}">${_lnE(m.w)}</span>`).join('')}</div>`;
}
function _lnRenewHtml(b, D, gap){
  const narrow = b.scope ? lessonScopeWords(Object.assign({}, b.scope, { whole: false, n: null })) : '';
  const first = b.rows.length ? b.rows[0].d : null;
  const head = [narrow ? _lnE(narrow) : '', `<b>${_lnE(_lnT('ls_rn_head', { n: b.total }))}</b>`, first != null ? _lnE(_lnT(first === 0 ? 'ls_rn_next_today' : 'ls_rn_next', { n: first })) : ''].filter(Boolean).join(' · ');
  const streams = [];
  const row = (r, i) => {
    const go = _lnRowGo(r, i), tag = go ? 'button' : 'div', u = _lnUrg(r.d);
    if (r.stream && !streams.includes(r.stream)) streams.push(r.stream);
    const sub = [r.party ? _lnE(r.party) : '', `<span class="lsn-rn-b is-${r.self ? 'g' : 'a'}">${_lnE(_lnT(r.self ? 'ls_by_itself' : 'ls_asks_first'))}</span>`].filter(Boolean).join(' · ');
    const q = r.quote ? `<span class="lsn-rn-q">${r.quote.sec ? `<small>${_lnE(r.quote.sec)}</small> ` : ''}“${_lnE(r.quote.words)}”</span>` : `<span class="lsn-rn-q is-none">${_lnE(_lnT('ls_rn_noquote'))}</span>`;
    return `<${tag}${go ? ' type="button"' : ''} class="lsn-rn-r${go ? ' is-go' : ''}${r.hot ? ' is-hot' : ''}" style="--lsn-rn-tone:${_lnStreamTone(r.stream)}" data-lsn-k="${_lnE(r.k)}" data-lsn-names="${_lnE((r.names || []).filter(Boolean).join('\u0001'))}"${go} ${D(i * gap)}>`
      + `<span class="lsn-rn-w"><span class="lsn-rn-n" title="${_lnE(r.cells[0].t)}">${_lnE(r.cells[0].t)}</span><span class="lsn-rn-s">${sub}</span>${q}</span>`
      + `<span class="lsn-rn-d"><b class="is-${u}">${_lnE(r.d == null ? '—' : r.d === 0 ? _lnT('ls_rn_today') : _lnT('ls_days', { n: r.d }))}</b><span>${_lnE(_lnRnDay(r.cells[2].day, r.d))}</span></span></${tag}>`; };
  const rows = b.rows.map(row).join('');
  const more = b.more > 0 ? `<span>${_lnE(_lnT('ls_more', { n: b.more }))}</span>` : '';
  const counts = (b.week ? `<span class="lsn-badge is-r"><i aria-hidden="true"></i>${_lnE(_lnT('ls_rn_week', { n: b.week }))}</span>` : '')
    + (b.month ? `<span class="lsn-badge is-a"><i aria-hidden="true"></i>${_lnE(_lnT('ls_rn_month', { n: b.month }))}</span>` : '');
  const key = streams.length > 1 ? `<span class="lsn-rn-key">${streams.map(k => `<span><i style="background:${_lnStreamTone(k)}"></i>${_lnE(_lnStreamName(k))}</span>`).join('')}</span>` : '';
  return `<div class="lsn-bd lsn-card lsn-rn" data-lsn-type="table"><div class="lsn-scope">${head}</div>${_lnRenewTimelineHtml(b, D)}`
    + `<div class="lsn-rn-h" role="presentation"><span>${_lnE(_lnT('ls_h_agreement'))}</span><span class="is-r">${_lnE(_lnT('ls_h_decide'))}</span></div>`
    + rows + `<div class="lsn-rn-f">${counts}${more}<span class="lsn-sp"></span>${key}</div></div>`;
}
/* ---------------- THE L+S PIECES (owner's pick, 30 Nov 2026) ----------------
   ONE SEGMENTED BAR with its key under it: each part's colour, word and count, every part a door to its contracts */
function _lnSegHtml(b, D, SC){
  const tot = b.total || b.parts.reduce((a, p) => a + (Number(p.n) || 0), 0) || 1;
  const lab = b.parts.filter(p => p.n).map(p => p.n + ' ' + _lnLabel(p)).join(', ');
  const bar = b.parts.map((p, j) => { if (!p.n) return ''; const go = _lnGoAttrs(p, 'parts', j, b), tag = go ? 'button' : 'span';
    return `<${tag}${go ? ' type="button"' : ''} class="lsn-seg-p${go ? ' is-go' : ''}" data-lsn-k="${_lnE(p.k)}" style="flex:${p.n} 1 0;background:${_lnTone(p.tone)}" title="${_lnE(p.n + ' · ' + _lnLabel(p))}"${go}></${tag}>`; }).join('');
  const key = b.parts.map((p, j) => { const go = _lnGoAttrs(p, 'parts', j, b), tag = go ? 'button' : 'div';
    return `<${tag}${go ? ' type="button"' : ''} class="lsn-seg-k${go ? ' is-go' : ''}${p.n ? '' : ' is-none'}" data-lsn-k="${_lnE(p.k)}" ${D(300 + j * 90)}${go}><small><i style="background:${_lnTone(p.tone)}"></i>${_lnE(_lnLabel(p))}</small><b>${_lnE(_lnFig(p.n, b))}</b></${tag}>`; }).join('');
  return `<div class="lsn-bd lsn-card lsn-seg" data-lsn-type="seg">${SC}<div class="lsn-seg-bar" role="img" aria-label="${_lnE(lab)}" data-tot="${tot}">${bar}</div><div class="lsn-seg-key">${key}</div></div>`;
}
/* THE DRAFTS THAT MATTER, UNDER THEIR PICTURE: name, other side, what is missing in words and where on its paper, how
   long it has sat; the row's one button does that work — Fill in (the Details tab, the one door) for a reader who may
   act, Open for one who only reads */
function _lnUnderHtml(b){
  const may = lsMayAct();
  const rows = (b.under || []).map((r, j) => {
    let c = null; try { c = (typeof getContract === 'function') ? getContract(r.k) : null; } catch (_){ globalThis.hatiQuiet?.('lesson:_lnUnderHtml', _); c = null; }
    const fill = may && r.owed > 0;
    const btn = c ? `<button type="button" class="lsn-ur-act" data-lsn-act="go" data-lsn-go="under:${j}">${_lnE(_lnT(fill ? 'ls_ur_fill' : 'ls_ur_open'))}</button>` : '';
    const where = r.where && (r.where.sec || r.where.label) ? `<span class="lsn-ur-q"><b>${_lnE(r.where.sec)}</b>${r.where.sec && r.where.label ? ' · ' : ''}${_lnE(r.where.label)}</span>` : '';
    return `<div class="lsn-ur" data-lsn-k="${_lnE(r.k)}" data-lsn-names="${_lnE([r.k, r.t].join('\u0001'))}"><div class="lsn-ur-m"><div class="lsn-ur-top"><b>${_lnE(r.t)}</b>${r.d != null ? `<span>${_lnE(_lnT('ls_ur_days', { n: r.d }))}</span>` : ''}</div>`
      + `<span class="lsn-ur-s">${_lnE([r.party || _lnT('ls_no_party'), r.miss].filter(Boolean).join(' · '))}</span>${where}</div>${btn}</div>`; }).join('');
  if (!rows) return '';
  const more = b.more > 0 && Array.isArray(b.allIds) && b.allIds.length
    ? `<div class="lsn-foot"><button type="button" class="ui-link lsn-more-go" data-lsn-act="go" data-lsn-go="all:0">${_lnE(_lnT('ls_more_open', { n: b.more, all: b.allIds.length }))}</button></div>` : '';
  return `<div class="lsn-under">${rows}${more}</div>`;
}
/* A LAPSED DRAFT ON ITS OWN LINE: drafted → its end date (red) → today, placed by their dates */
function _lnLapsedHtml(b, D, SC, FT){
  const today = _lnTodayIso();
  /* a label at the left edge starts there, at the right edge ends there, otherwise centred — and a label that would
     land on another (closer than LS_DL_GAP of the line) is left out, its dot kept: nothing overlaps, nothing is cut */
  const LS_DL_GAP = 24;
  const lab = (pos, cls, txt) => `<em${cls ? ` class="${cls}"` : ''} style="left:${pos.toFixed(1)}%;transform:translateX(${pos < 15 ? '0' : pos > 85 ? '-100%' : '-50%'})">${_lnE(txt)}</em>`;
  const rows = b.rows.map((r, j) => {
    const tm = Date.parse(r.made || ''), te = Date.parse(r.ended), tn = Date.parse(today);
    const lo = Math.min(isFinite(tm) ? tm : te, te), span = Math.max(1, tn - lo), at = t => Math.min(96, Math.max(4, ((t - lo) / span) * 92 + 4));
    const pE = at(te), pN = 96, pM = isFinite(tm) ? at(tm) : null;
    const showM = pM != null && Math.abs(pM - pE) >= LS_DL_GAP && Math.abs(pM - pN) >= LS_DL_GAP;
    const go = _lnRowGo(r, j);
    const name = go ? `<button type="button" class="lsn-row-go"${go}>${_lnE(r.cells[0].t)}</button>` : _lnE(r.cells[0].t);
    return `<div class="lsn-lp" data-lsn-k="${_lnE(r.k)}" data-lsn-names="${_lnE((r.names || []).join('\u0001'))}" ${D(j * 90)}${r.stream ? ` style="--lsn-rn-tone:${_lnStreamTone(r.stream)}"` : ''}>`
      + `<div class="lsn-lp-top"><b>${name}</b><span class="lsn-badge is-r"><i aria-hidden="true"></i>${_lnE(_lnT('ls_dl_days', { n: r.d }))}</span></div><span class="lsn-sub">${_lnE(r.cells[0].sub || '')}</span>`
      + `<div class="lsn-lp-tl" aria-hidden="true">${pM != null ? `<span class="is-made" style="left:${pM.toFixed(1)}%"></span>` : ''}${showM ? lab(pM, '', _lnT('ls_dl_made', { day: _lnDayWord(r.made) })) : ''}`
      + `<span class="is-end" style="left:${pE.toFixed(1)}%"></span>${Math.abs(pE - pN) >= LS_DL_GAP ? lab(pE, 'is-end', _lnT('ls_dl_ended', { day: _lnDayWord(r.ended) })) : ''}`
      + `<span class="is-now" style="left:${pN}%"></span>${lab(pN, '', _lnT('ls_dl_today'))}</div></div>`; }).join('');
  return `<div class="lsn-bd lsn-card lsn-lapsed" data-lsn-type="table">${SC}${rows}${FT}</div>`;
}
function lessonBoardHtml(b, start, el){
  const D = ms => _lnD(start + ms, el);
  const gap = LS_GAP[b.type] || 0;
  /* the drafts a picture names go under it, with "and N more" after them (never between the picture and its rows) */
  if (Array.isArray(b.under) && b.under.length) return lessonBoardHtml(Object.assign({}, b, { under: null, more: 0 }), start, el) + _lnUnderHtml(b);
  const SC = _lnScopeHtml(b), FT = _lnFootHtml(b);
  if (b.type === 'seg') return _lnSegHtml(b, D, SC);
  if (b.type === 'table' && b.lapsed) return _lnLapsedHtml(b, D, SC, FT);
  if (b.type === 'say') return `<p class="lsn-says">${_lnE(_lnT(b.lk, b.vars))}${b.scope ? ' (' + _lnE(lessonScopeWords(b.scope)) + ')' : ''}</p>`;
  if (b.type === 'bars'){
    const max = Math.max(1, ...b.items.map(x => Math.max(Number(x.n) || 0, b.pair ? Number(x.then) || 0 : 0)));
    const H = lessonHeadOf(b), right = b.pair ? _lnT(H[1], { m: _lnMonthWord(b.thenMonth, true) }) : _lnT(H[1]);
    const fig = x => b.pair ? _lnPairFig(x) : _lnFig(x.n, b);
    const vw = _lnVw([right].concat(b.items.map(fig)));
    return `<div class="lsn-bd lsn-card lsn-bars${b.cols ? ' is-months' : ''}${b.pair ? ' is-pair' : ''}" data-lsn-type="bars" style="--lsn-vw:${vw}">${SC}<div class="lsn-thd" role="presentation"><span>${_lnE(_lnT(H[0]))}</span><span></span><span class="is-r">${_lnE(right)}</span></div>` + b.items.map((x, i) => {
      const w = x.n ? Math.max(2, (x.n / max) * 100) : 0;
      const go = _lnGoAttrs(x, 'items', i, b), tag = go ? 'button' : 'div';
      return `<${tag}${go ? ' type="button"' : ''} class="lsn-br${x.quiet ? ' is-quiet' : ''}${go ? ' is-go' : ''}" data-lsn-k="${_lnE(x.k)}"${go}><span class="lsn-n" title="${_lnE(_lnLabel(x))}">${_lnE(_lnLabel(x))}</span>`
        + `<span class="lsn-t">${b.pair ? `<span class="lsn-then" style="width:${(x.then ? Math.max(2, (x.then / max) * 100) : 0).toFixed(1)}%" aria-hidden="true"></span>` : ''}<span class="lsn-f" style="width:${w.toFixed(1)}%;--ls-tone:${_lnTone(x.tone || (b.money ? 'accent' : 'accent'))}"><i ${D(i * gap)}></i></span></span>`
        + `<span class="lsn-v" ${D(i * gap + 250)}>${_lnE(fig(x))}</span></${tag}>`; }).join('')
      + (b.pair ? `<div class="lsn-key"><span><i class="is-then"></i>${_lnE(_lnMonthWord(b.thenMonth, true))}</span><span><i class="is-now"></i>${_lnE(_lnT('ls_then_today'))}</span><span><i class="is-most"></i>${_lnE(_lnT('ls_then_most'))}</span></div>` : '') + FT + `</div>`;
  }
  if (b.type === 'table' && b.renew) return _lnRenewHtml(b, D, gap);
  if (b.type === 'table' && b.waits) return _lnWaitsHtml(b, D, gap);
  if (b.type === 'table'){
    const lit = b.rows.some(r => r.tk && lessonTargetOf(r.tk) != null);
    const heads = lit ? b.head.concat(['ls_h_target']) : b.head;
    const head = heads.map((h, j) => `<th${j && j === heads.length - 1 ? ' class="is-r"' : ''}>${_lnE(_lnT(h))}</th>`).join('');
    const cell = (x, j, n) => { let v = x.day ? _lnDayWord(x.day) : x.money != null ? _lnFig(x.money, { money: true }) : x.st ? _lnLabel(x) : x.lk ? _lnT(x.lk, x.vars) : x.v != null ? String(x.v) : String(x.t == null ? '' : x.t);
      const shown = x.light ? `<span class="lsn-badge is-${_lnE(x.light)}"><i aria-hidden="true"></i>${_lnE(v)}</span>` : _lnE(v);
      return `<td${j && j === n - 1 ? ' class="is-r"' : ''}>${shown}${x.sub ? `<span class="lsn-sub">${_lnE(x.sub)}</span>` : ''}</td>`; };
    return `<div class="lsn-bd lsn-card lsn-tbl" data-lsn-type="table">${SC}${b.bar ? _lnRiskBarHtml(b) : ''}<table><thead><tr>${head}</tr></thead><tbody>`
      + b.rows.map((r, i) => { const go = _lnRowGo(r, i, b), n = r.cells.length + (lit ? 1 : 0);
        const cells = r.cells.map((x, j) => { const c = cell(x, j, n); return j === 0 && go ? c.replace(/^<td([^>]*)>([\s\S]*?)(<span class="lsn-sub">|<\/td>)/, (m, a, w, end) => `<td${a}><button type="button" class="lsn-row-go"${go}>${w}</button>${end}`) : c; }).join('');
        const lt = lit ? `<td class="is-r">${r.tk ? (_lnLightHtml(lessonLight(r.v, lessonTargetOf(r.tk))) || '—') : ''}</td>` : '';
        return `<tr class="${r.hot ? 'is-hot' : ''}${r.stream ? ' has-tone' : ''}"${r.stream ? ` style="--lsn-rn-tone:${_lnStreamTone(r.stream)}"` : ''} data-lsn-k="${_lnE(r.k)}" data-lsn-names="${_lnE((r.names || []).filter(Boolean).join('\u0001'))}" ${D(i * gap)}>${cells}${lt}</tr>`; }).join('')
      + `</tbody></table>${b.key ? `<div class="lsn-foot">${_lnE(_lnT(b.key, b.keyVars))}</div>` : ''}${b.rows.some(r => r.tk) ? _lnTargetFootHtml(b.rows.find(r => r.tk).tk, lit) : ''}${FT}</div>`;
  }
  if (b.type === 'ring'){
    const tot = b.parts.reduce((s, p) => s + p.n, 0) || 1, C = 2 * Math.PI * 46; let off = 0;
    const arcs = b.parts.map(p => { const len = p.n / tot * C; const s = `<circle class="lsn-arc" data-lsn-k="${_lnE(p.k)}" r="46" cx="56" cy="56" fill="none" stroke="${_lnTone(p.tone)}" stroke-width="14" stroke-dasharray="${Math.max(0, len - 1.5).toFixed(2)} ${(C - len + 1.5).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 56 56)"/>`; off += len; return s; }).join('');
    const RH = lessonHeadOf(b), rvw = _lnVw([_lnT(RH[1])].concat(b.parts.map(p => _lnFig(p.n, b))));
    return `<div class="lsn-bd lsn-card lsn-ring" data-lsn-type="ring" style="--lsn-vw:${rvw}">${SC}<div class="lsn-ring-pic"><svg viewBox="0 0 112 112" aria-hidden="true">${arcs}<circle class="lsn-cover" r="46" cx="56" cy="56" fill="none" stroke-width="16" stroke-dasharray="${C.toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 56 56)" ${D(0)}/><text x="56" y="62" text-anchor="middle" class="lsn-mid">${_lnE(b.mid || '')}</text></svg></div>`
      + `<div class="lsn-lg"><div class="lsn-thd is-lg" role="presentation"><span>${_lnE(_lnT(RH[0]))}</span><span class="is-r">${_lnE(_lnT(RH[1]))}</span></div>${b.parts.map((p, i) => { const go = _lnGoAttrs(p, 'parts', i, b), tag = go ? 'button' : 'div';
        return `<${tag}${go ? ' type="button"' : ''} class="lsn-li${go ? ' is-go' : ''}" data-lsn-k="${_lnE(p.k)}" ${D(600 + i * 90)}${go}><i style="background:${_lnTone(p.tone)}"></i><span>${_lnE(_lnLabel(p))}</span><b>${_lnE(_lnFig(p.n, b))}</b></${tag}>`; }).join('')}</div>${FT}</div>`;
  }
  if (b.type === 'line'){
    const tgt = b.tk ? lessonTargetOf(b.tk) : null;
    const P = b.pts, vals = P.map(p => p.n).filter(v => v != null), max = Math.max(1, ...vals, tgt || 0), n = P.length;
    const x = i => n > 1 ? (i / (n - 1)) * 100 : 50, y = v => 92 - (v / max) * 80;
    const pts = P.map((p, i) => p.n == null ? null : `${x(i).toFixed(2)},${y(p.n).toFixed(2)}`).filter(Boolean).join(' ');
    const last = P.map((p, i) => [p, i]).filter(([p]) => p.n != null).pop();
    const firstI = P.findIndex(p => p.n != null);
    const lab = (i, every) => (i % every === 0 || i === n - 1) ? `<span style="left:${x(i).toFixed(2)}%">${_lnE(_lnMonthWord(P[i].m))}</span>` : '';
    const LH = lessonHeadOf(b);
    return `<div class="lsn-bd lsn-card lsn-line" data-lsn-type="line">${SC}<div class="lsn-thd is-two" role="presentation"><span>${_lnE(_lnT(LH[0]))}</span><span class="is-r">${_lnE(_lnT(LH[1]))}</span></div><div class="lsn-plot"><div class="lsn-wipe" ${D(0)}><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" vector-effect="non-scaling-stroke"/></svg>`
      + (tgt != null ? `<span class="lsn-tl" style="top:${y(tgt).toFixed(2)}%" aria-hidden="true"></span>` : '')
      + P.map((p, i) => { if (p.n == null) return ''; const go = _lnGoAttrs(p, 'pts', i, b), tag = go ? 'button' : 'i';
        return `<${tag}${go ? ' type="button"' : ''} class="lsn-dot${last && last[1] === i ? ' is-last' : ''}${go ? ' is-go' : ''}" data-lsn-k="${_lnE(p.k)}" style="left:${x(i).toFixed(2)}%;top:${y(p.n).toFixed(2)}%"${go}></${tag}>`; }).join('')
      + (last ? `<b class="lsn-pv is-last" style="left:${x(last[1]).toFixed(2)}%;top:${y(last[0].n).toFixed(2)}%">${_lnE(_lnFig(last[0].n, b))}</b>` : '')
      + (firstI >= 0 && (!last || firstI !== last[1]) && P[firstI].n ? `<b class="lsn-pv is-first" style="left:${x(firstI).toFixed(2)}%;top:${y(P[firstI].n).toFixed(2)}%">${_lnE(_lnFig(P[firstI].n, b))}</b>` : '')
      + `</div></div><div class="lsn-xl">${P.map((_, i) => lab(i, 3)).join('')}</div>`
      + (b.tk ? _lnTargetFootHtml(b.tk, tgt != null, last ? { m: last[0].m, v: last[0].n, unit: b.unit } : null) : '')
      + (b.tk === 'days_to_sign' && last ? _lnWhyHtml(last[0]) : '') + `${FT}</div>`;
  }
  if (b.type === 'blocks'){
    const top = Math.max(1, b.cols[0].n); let run = top;
    const BH = lessonHeadOf(b);
    return `<div class="lsn-bd lsn-card lsn-blocks-card" data-lsn-type="blocks">${SC}<div class="lsn-thd is-two" role="presentation"><span>${_lnE(_lnT(BH[0]))}</span><span class="is-r">${_lnE(_lnT(BH[1]))}</span></div><div class="lsn-blocks" data-lsn-start="${Math.round(start - el)}">` + b.cols.map((c, i) => {
      let lo, hi; if (c.kind === 'total'){ lo = 0; hi = top; } else if (c.kind === 'left'){ lo = 0; hi = c.n; } else { hi = run; lo = Math.max(0, run - c.n); run = lo; }
      return `<div class="lsn-bk" data-lsn-k="${_lnE(c.k)}" data-lsn-i="${i + 1}"><div class="lsn-bk-in"><span class="lsn-blk" style="bottom:${(lo / top * 100).toFixed(1)}%;height:${((hi - lo) / top * 100).toFixed(1)}%;background:${_lnTone(c.tone)}"></span>`
        + `<span class="lsn-bk-n" style="bottom:calc(${(hi / top * 100).toFixed(1)}% + 2px)">${c.n}</span></div><span class="lsn-bk-l">${_lnE(_lnLabel(c))}</span></div>`; }).join('') + `</div></div>`;
  }
  return '';
}
/* THE OPS FOLDED IN: each board collects the later steps that change it (lit names, blocks shown) */
function lessonOpsOf(L, i, shown){
  const out = []; for (let j = i + 1; j < shown && L.steps[j] && !L.steps[j].board; j++) out.push(L.steps[j].op);
  return out;
}
function _lnNameHit(el, names){
  const k = _lnN(el.getAttribute('data-lsn-k'));
  const words = [k, _lnN(el.textContent)].concat(String(el.getAttribute('data-lsn-names') || '').split('\u0001').map(_lnN)).filter(Boolean);
  return names.some(n => { const w = _lnN(n), s = LS_SYN[w] || w; return words.includes(s) || words.includes(w) || (w.length > 3 && words.some(x => x.includes(w))); });
}
const LS_SYN = { draft: 'draft', drafting: 'draft', 'under review': 'under review', 'in review': 'under review', review: 'under review', signed: 'signed', executed: 'signed', declined: 'declined', closed: 'declined',
  ours: 'us', 'we owe': 'us', us: 'us', theirs: 'them', 'they owe': 'them', them: 'them', met: 'met', aligned: 'met', 'not met': 'dev', deviation: 'dev', missing: 'missing',
  'needs you': 'need', 'worth a look': 'look', noted: 'note', 'live contracts': 'live', 'ending in 90 days': 'ending', 'past end date': 'past', 'duties overdue': 'overdue', 'waiting on you': 'us', 'your move': 'us',
  /* the drafts' pictures (NC3-4): their English names to the part's own key, so a lit part is found in either book */
  'ready to send': 'ready', 'missing details': 'missing', 'sitting over 60 days': 'sitting',
  'no party': 'party', 'no other side': 'party', 'no other side named': 'party', 'no value': 'value', 'start date': 'start', 'no start date': 'start', 'blanks open': 'blanks',
  '0–30 days': 'a0', '0-30 days': 'a0', '31–60 days': 'a1', '31-60 days': 'a1', '61–90 days': 'a2', '61-90 days': 'a2', 'over 90 days': 'a3' };
/* lit names and revealed blocks are CLASSES on the standing board, so the change is a transition, never a rebuild */
function lessonOpsApply(bd, ops, allOps){
  if (!bd) return;
  const names = ops.filter(o => o && o.what === 'highlight').flatMap(o => o.names || []);
  const upto = ops.filter(o => o && o.what === 'reveal').reduce((m, o) => Math.max(m, o.upto || 0), 0);
  const items = [...bd.querySelectorAll('[data-lsn-k]')];
  bd.classList.toggle('has-lit', !!names.length && items.some(el => _lnNameHit(el, names)));
  items.forEach(el => el.classList.toggle('is-lit', !!names.length && _lnNameHit(el, names)));
  const blocks = bd.classList.contains('lsn-blocks') ? bd : bd.querySelector('.lsn-blocks');
  if (blocks){
    /* the blocks stand one at a time: block 1, then each reveal; a drawing no later step reveals stands whole */
    const total = blocks.querySelectorAll('.lsn-bk').length;
    const n = (allOps || []).some(o => o && o.what === 'reveal') ? Math.max(1, upto) : total;
    const start = Number(blocks.getAttribute('data-lsn-start')) || 0;
    const first = !blocks.querySelector('.lsn-bk.is-shown');
    let j = 0;
    blocks.querySelectorAll('.lsn-bk').forEach(el => { const i = Number(el.getAttribute('data-lsn-i'));
      if (i <= n && !el.classList.contains('is-shown')){ el.style.setProperty('--ls-bk-delay', ((first ? start : 0) + (j++) * LS_GAP.blocks) + 'ms'); el.classList.add('is-shown'); }
      else if (i > n) el.classList.remove('is-shown'); });
  }
}
/* A SENTENCE'S WORDS: Jambo's **bold** is drawn bold, never as stars; any other markdown mark is left out */
function lessonWords(say){
  /* each word keeps its own pieces, so "**KES 333M**." stays one word: bold figure, plain full stop */
  const out = []; let bold = false;
  String(say || '').replace(/__/g, '**').split(/\s+/).filter(Boolean).forEach(w => {
    const segs = [];
    w.split('**').forEach((p, k) => { if (k) bold = !bold; p = p.replace(/[*_`#]+/g, ''); if (p) segs.push({ t: p, b: bold }); });
    if (segs.length) out.push(segs);
  });
  return out;
}
const _lnWordHtml = w => w.map(x => x.b ? `<b>${_lnE(x.t)}</b>` : _lnE(x.t)).join('');
const _lnWordText = w => w.map(x => x.t).join('');
/* ---------------- EVERY STEP EARNS ITS PLACE (owner's pick of the Legora + Stripe way, 30 Nov 2026) ----------------
   "It still does not give the rich impact that is graphical and drives value in each step." Every step that draws
   carries, under its picture, ONE LINE saying why it matters (HaTi's own sentence for that picture, never the AI's)
   and ONE BUTTON to the work it shows: the contracts it counts (Contracts, the one door regShowOnly), or the page the
   work lives on for a single contract. A step is numbered, and a strip of all the steps stands at the top: where you
   are, and a press goes there. */
const LS_WHY = { stages: 'ls_why_stages', stages_value: 'ls_why_stages_value', book_figures: 'ls_why_book_figures', ending_months: 'ls_why_ending_months', ending_value: 'ls_why_ending_value', renewals: 'ls_why_renewals', waiting_us: 'ls_why_waiting_us', needs_you: 'ls_why_needs_you', duties_split: 'ls_why_duties_split', duties_months: 'ls_why_duties_months', duties_late: 'ls_why_duties_late', risk: 'ls_why_risk', risky: 'ls_why_risky', signed_months: 'ls_why_signed_months', days_to_sign: 'ls_why_days_to_sign', then_now: 'ls_why_then_now', parties: 'ls_why_parties', parties_value: 'ls_why_parties_value', streams: 'ls_why_streams', streams_value: 'ls_why_streams_value', contracts: 'ls_why_contracts', contracts_value: 'ls_why_contracts_value', approvals: 'ls_why_approvals', pay_days: 'ls_why_pay_days', playbook: 'ls_why_playbook', findings: 'ls_why_findings', risks_here: 'ls_why_risks_here', before_sign: 'ls_why_before_sign', changes: 'ls_why_changes', open_changes: 'ls_why_open_changes', contract_duties: 'ls_why_contract_duties', drafts_ready: 'ls_why_drafts_ready', drafts_missing: 'ls_why_drafts_missing', drafts_age: 'ls_why_drafts_age', drafts_lapsed: 'ls_why_drafts_lapsed' };
function lessonWhyOf(b){
  const key = b && b.type !== 'say' ? LS_WHY[b.what] : null;
  if (!key) return '';
  const w = _lnT(key);
  return w && w !== key ? String(w) : '';
}
/* every contract a drawing counts, in the order drawn: its whole list where it has one, else its parts' and rows' */
function _lnBoardIds(b){
  if (!b) return [];
  if (Array.isArray(b.allIds) && b.allIds.length) return b.allIds.slice();
  const out = [], seen = new Set(), push = id => { if (id && !seen.has(String(id))){ seen.add(String(id)); out.push(id); } };
  [].concat(b.items || [], b.parts || [], b.cols || [], b.pts || []).forEach(x => (x && Array.isArray(x.ids) ? x.ids : []).forEach(push));
  if (b.bar) Object.values(b.bar).forEach(v => (v || []).forEach(push));
  (b.rows || []).forEach(r => { let c = null; try { c = (r && r.k && typeof getContract === 'function') ? getContract(r.k) : null; } catch (_){ globalThis.hatiQuiet?.('lesson:_lnBoardIds', _); c = null; } if (c) push(c.id); });
  return out;
}
/* THE STEP'S ONE BUTTON: { lk, vars, ids } to Contracts, or { lk, door } for one contract's page */
const LS_ACT_DOOR = { before_sign: 'sign', changes: 'redline', open_changes: 'redline', risks_here: 'redline', contract_duties: 'duties', playbook: 'contract', findings: 'contract' };
const LS_ACT_DOOR_LK = { sign: 'ls_act_sign', redline: 'ls_act_redline', duties: 'ls_act_duties', contract: 'ls_act_contract' };
function lessonActOf(L, i){
  const s = L && L.steps[i], b = s && s.board;
  if (!b || b.type === 'say') return null;
  const what = b.what;
  if (LS_ACT_DOOR[what]) return L.cid ? { lk: LS_ACT_DOOR_LK[LS_ACT_DOOR[what]], door: LS_ACT_DOOR[what] } : null;
  const pick = k => (b.parts || b.items || []).find(x => x.k === k);
  if (what === 'drafts_ready'){ const p = pick('ready'); if (p && p.n) return { lk: 'ls_act_ready', vars: { n: p.n }, ids: p.ids };
    /* none ready: the biggest group that is not, by its own word */
    const big = (b.parts || []).filter(x => x.n && x.k !== 'ready').sort((x, y) => y.n - x.n)[0];
    if (big) return { lk: 'ls_act_group', vars: { n: big.n, what: _lnLabel(big).toLowerCase() }, ids: big.ids }; }
  if (what === 'drafts_missing' && b.items && b.items[0]) return { lk: 'ls_act_missing', vars: { n: b.items[0].n, what: _lnLabel(b.items[0]).toLowerCase() }, ids: b.items[0].ids };
  if (what === 'drafts_age'){ const o = (b.items || []).slice(1).reverse().find(x => x.n); if (o) return { lk: 'ls_act_oldest', vars: { n: o.n }, ids: o.ids }; }
  if (what === 'drafts_lapsed'){ const ids = _lnBoardIds(b); if (ids.length) return { lk: 'ls_act_lapsed', vars: { n: ids.length }, ids }; }
  const ids = _lnBoardIds(b);
  return ids.length ? { lk: 'ls_act_open', vars: { n: ids.length }, ids } : null;
}
function lessonActRun(L, i){
  const a = lessonActOf(L, i); if (!a) return false;
  if (a.door){
    const id = L.cid;
    if (a.door === 'sign' && typeof pdSignOpen === 'function'){ pdSignOpen(id); return true; }
    if (a.door === 'redline' && typeof openRedlineWorkbench === 'function'){ openRedlineWorkbench(id); return true; }
    /* from Jambo's panel on any page: the one door "from another page" (dutiesGo: the paper first, then its Duties page; NC3-2) */
    if (a.door === 'duties' && typeof dutiesGo === 'function'){ return dutiesGo(id) !== false; }
    if (typeof roomHomeLand === 'function'){ roomHomeLand(id, { open: true }); return true; }
    return false;
  }
  if (!a.ids || !a.ids.length || typeof regShowOnly !== 'function') return false;
  regShowOnly(a.ids, _lnT('ls_go_label', { what: _lnT(a.lk, a.vars).replace(/\s*›\s*$/, '') }));
  return true;
}
/* THE STRIP: one press per step — its number and the first words it says in bold (else its first words) */
function _lnRailWord(st){
  const say = String((st && st.say) || '');
  const bold = (say.match(/\*\*([^*]+)\*\*/) || [])[1];
  const w = String(bold || say.replace(/\*\*/g, '')).replace(/\s+/g, ' ').trim();
  return w.length > LS_RAIL_CH ? w.slice(0, LS_RAIL_CH).replace(/\s+\S*$/, '') + '…' : w;
}
const LS_RAIL_CH = 34;
function lessonRailHtml(L, R){
  const n = L.steps.length; if (n < 2) return '';
  const on = Math.min(R.shown, n) - 1;
  return `<div class="lsn-rail" style="--lsn-rail-n:${n}">${L.steps.map((st, i) => `<button type="button" class="lsn-rail-s${i < R.shown ? ' is-done' : ''}${i === on ? ' is-on' : ''}" data-lsn-act="rail" data-lsn-to="${i}" title="${_lnE(_lnRailWord(st))}"><b>${i + 1}</b><span>${_lnE(_lnRailWord(st))}</span></button>`).join('')}</div>`;
}
/* a press on the strip: a step already shown is brought into view; a later one is shown, and every step before it */
function lessonRailGo(K, L, to){
  const R = _lnRun.get(L.id) || lessonRunOf(L);
  let guard = 0; while (R.shown <= to && guard++ < L.steps.length){ if (!lessonNext(K, L)) break; }
  const st = K.querySelector(`[data-lsn-step="${to}"]`);
  if (st) try { st.scrollIntoView({ block: 'start', behavior: lsReduced() ? 'auto' : 'smooth' }); } catch (_){ globalThis.hatiQuiet?.('lesson:lessonRailGo', _);}
  return !!st;
}
function lessonStepHtml(L, R, i, now){
  const s = L.steps[i];
  const el = (R.still || !R.at[i]) ? 1e9 : now - R.at[i];
  const still = el > LS_STILL_MS;
  const words = lessonWords(s.say);
  const say = words.map((w, j) => `<span class="lsn-w" ${_lnD(j * LS_WORD_MS, el)}>${_lnWordHtml(w)}</span>`).join(' ');
  let bd = '';
  if (s.board){
    const start = words.length * LS_WORD_MS + LS_AFTER_MS;
    const money = s.board.nomoney ? `<div class="lsn-nomoney" ${_lnD(start - 100, el)}><span>${_lnE(_lnT('ls_nomoney'))}</span>${(typeof isAdmin === 'function' && isAdmin()) ? '' : `<button type="button" class="ui-link" data-lsn-act="askadmin">${_lnE(_lnT('ls_ask_admin'))}</button>`}</div>` : '';
    bd = money + lessonBoardHtml(s.board, start, el);
    /* PUT ON THE BOARD (owner, 27 Nov 2026): a drawing of the book asked again as a chart on the Board's page */
    /* THE DRAWING'S OWN LINKS, on one line under it: Copy picture (every drawing), Put on the Board (a book drawing) */
    const toBoard = s.board.scope && s.board.type !== 'say' && !lsPhone() && lessonBoardAsk(s.board);
    const pic = s.board.type !== 'say';
    if (pic || toBoard) bd += `<div class="lsn-tob">${pic ? `<button type="button" class="ui-link" data-lsn-act="pic" data-lsn-step-i="${i}">${_lnE(_lnT('ls_pic'))}</button>` : ''}`
      + `${toBoard ? `<button type="button" class="ui-link" data-lsn-act="board" data-lsn-step-i="${i}">${_lnE(_lnT('ls_to_board'))}</button>` : ''}</div>`;
  }
  if (s.op && s.op.what === 'highlight') bd = lessonEchoHtml(L, i, words.length * LS_WORD_MS + LS_AFTER_MS, el);
  /* WHY IT MATTERS, AND THE ONE THING TO DO, under the picture (owner's pick, 30 Nov 2026) */
  if (s.board && s.board.type !== 'say'){
    const t = words.length * LS_WORD_MS + LS_AFTER_MS + 500;
    const why = lessonWhyOf(s.board), act = lessonActOf(L, i);
    if (why) bd += `<p class="lsn-whyline" ${_lnD(t, el)}>${_lnE(why)}</p>`;
    if (act) bd += `<button type="button" class="lsn-act" data-lsn-act="act" data-lsn-step-i="${i}" ${_lnD(t + 120, el)}>${_lnE(_lnT(act.lk, act.vars))}</button>`;
  }
  return `<div class="lsn-step${still ? ' is-still' : ''}${s.op ? ' is-op' : ''}" data-lsn-step="${i}"><p class="lsn-say"><span class="lsn-num" aria-hidden="true">${i + 1}</span>${say}</p>${bd}</div>`;
}
/* A HIGHLIGHT STEP SHOWS WHAT IT HIGHLIGHTS (owner, 29 Nov 2026: "i click next and i just get those sentences and
   nothing draws or appears"): the rows or bars it lights on the drawing above, said again right under its sentence —
   each with the drawing's own figure, in the lit row's tint. Read off the drawing, nothing new counted. */
function _lnCellWord(c){ return c.day ? _lnDayWord(c.day) : c.money != null ? _lnFig(c.money, { money: true }) : c.st ? _lnLabel(c) : c.lk ? _lnT(c.lk, c.vars) : c.v != null ? String(c.v) : String(c.t == null ? '' : c.t); }
function lessonEchoItems(b, names){
  if (!b || !names || !names.length) return [];
  const hit = (k, label, extra) => { const words = [k, label].concat(extra || []).map(_lnN).filter(Boolean);
    return names.some(n => { const w = _lnN(n), sy = LS_SYN[w] || w; return words.includes(sy) || words.includes(w) || (w.length > 3 && words.some(x => x.includes(w))); }); };
  if (b.type === 'table') return (b.rows || []).map((r, j) => ({ r, j })).filter(({ r }) => hit(r.k, _lnCellWord(r.cells[0] || {}), r.names))
    .map(({ r, j }) => ({ label: _lnCellWord(r.cells[0] || {}), fig: _lnCellWord(r.cells[r.cells.length - 1] || {}), k: r.k, go: _lnRowGo(r, j) ? 'rows:' + j : '' }));
  const kind = b.items ? 'items' : b.parts ? 'parts' : b.cols ? 'cols' : '';
  const list = (kind && b[kind]) || [];
  return list.map((x, j) => ({ x, j })).filter(({ x }) => hit(x.k, _lnLabel(x)))
    .map(({ x, j }) => ({ label: _lnLabel(x), fig: x.n != null ? _lnFig(x.n, b) : '', k: x.k, go: Array.isArray(x.ids) && x.ids.length && !x.quietGo ? kind + ':' + j : '' }));
}
function lessonEchoHtml(L, i, start, el){
  const s = L.steps[i]; let k = i - 1; while (k >= 0 && !L.steps[k].board) k--;
  /* NEVER THE SAME ROWS TWICE (owner, 30 Nov 2026): a row an earlier step of this walk already echoed is not said again */
  const said = new Set();
  for (let p = 0; p < i; p++){ const sp = L.steps[p]; if (!sp || !sp.op || !sp.op.names) continue; let q = p - 1; while (q >= 0 && !L.steps[q].board) q--;
    if (q === k) lessonEchoItems(L.steps[q].board, sp.op.names).forEach(x => said.add(String(x.k || x.label))); }
  const items = lessonEchoItems(k >= 0 ? L.steps[k].board : null, s.op.names).filter(x => !said.has(String(x.k || x.label))).slice(0, 6);
  if (!items.length) return '';
  /* A PILL IS A DOOR (owner, 30 Nov 2026: "why i am getting them if i cant press"): each opens what it names — the
     contract, or the contracts a bar counts — through the drawing's own door (lessonGo); one that names nothing this
     reader can open is plain words, never a pill */
  return `<div class="lsn-echo">${items.map((x, j) => x.go
    ? `<button type="button" class="lsn-ec is-go" data-lsn-act="go" data-lsn-go="${_lnE(x.go)}" data-lsn-at="${k}" ${_lnD(start + j * 90, el)}><b>${_lnE(x.label)}</b>${x.fig ? `<span>${_lnE(x.fig)}</span>` : ''}<i aria-hidden="true">›</i></button>`
    : `<span class="lsn-ec is-word" ${_lnD(start + j * 90, el)}><b>${_lnE(x.label)}</b>${x.fig ? `<span>${_lnE(x.fig)}</span>` : ''}</span>`).join('')}</div>`;
}
function lessonCtlHtml(L, R){
  const n = L.steps.length, dots = L.steps.map((_, i) => `<i class="${i < R.shown ? 'on' : ''}"></i>`).join('');
  const w = L.week ? lessonWeekOf() : null;
  const skip = L.week && w && w.wk === L.week && w.st === 'started' && R.shown < n ? `<button type="button" class="ui-link" data-lsn-act="weekskip">${_lnE(_lnT('ls_week_skip'))}</button>` : '';
  const prog = `<span class="lsn-dots" aria-hidden="true">${dots}</span><span class="lsn-of">${_lnE(_lnT('ls_of', { n: R.shown, m: n }))}</span>`;
  return R.shown < n
    ? `<div class="lsn-ctl"><button type="button" class="ui-btn ui-btn-sm ui-btn-primary" data-lsn-act="next">${_lnE(_lnT('ls_next'))}</button><button type="button" class="ui-link" data-lsn-act="all">${_lnE(_lnT('ls_all'))}</button>${skip}<span class="lsn-prog">${prog}</span></div>`
    : `<div class="lsn-ctl"><button type="button" class="ui-btn ui-btn-sm" data-lsn-act="replay">${_lnE(_lnT('ls_replay'))}</button><button type="button" class="ui-btn ui-btn-sm ui-btn-primary" data-lsn-act="save">${_lnE(_lnT('ls_save'))}</button><span class="lsn-prog">${prog}</span></div>`;
}
function lessonInnerHtml(L, R){
  const now = lsNow();
  const steps = []; for (let i = 0; i < Math.min(R.shown, L.steps.length); i++) steps.push(lessonStepHtml(L, R, i, now));
  return `<div class="lsn-head">${_lnE(L.title)}${L.cname ? `<span class="lsn-cn">${_lnE(L.cname)}</span>` : ''}</div>${lessonRailHtml(L, R)}<div class="lsn-steps">${steps.join('')}</div>${lessonCtlHtml(L, R)}`;
}
/* THE TURN'S HTML (jamboTurnHtml asks this first, every host): the same id, so the live node is put back (lessonMount) */
function lessonTurnHtml(m){
  const L = m && m.lesson; if (!L || !Array.isArray(L.steps)) return '';
  lessonCssOn();
  const R = lessonRunOf(L);
  if (typeof Promise !== 'undefined') Promise.resolve().then(lessonMountAll).catch(err => globalThis.hatiQuiet?.('lesson:lessonTurnHtml', err));
  return `<div class="lsn jb-lesson" data-lsn-id="${_lnE(L.id)}" role="group" aria-label="${_lnE(_lnT('ls_label'))}">${lessonInnerHtml(L, R)}</div>`;
}

/* ---------------- NO STUTTER: the live node stands; only a changed step is drawn again ---------------- */
const _lnSig = el => el.outerHTML.replace(/ style="animation-delay:-?\d+ms"/g, '').replace(/ data-lsn-start="-?\d+"/g, '').replace(/ style="--ls-bk-delay:[^"]*"/g, '').replace(/ class="([^"]*)"/g, (m, c) => ' class="' + c.replace(/\b(is-lit|has-lit|is-shown|is-still)\b/g, '').trim() + '"');
function lessonLessonOf(id){
  const H = (typeof jamboConvo === 'function') ? jamboConvo() : ((window.ai && ai.history) || []);
  const m = (H || []).find(x => x && x.lesson && x.lesson.id === id) || ((window.intel && intel.history) || []).find(x => x && x.lesson && x.lesson.id === id);
  return m ? m.lesson : null;
}
/* a host painted the conversation: each lesson slot gets the node already living, its delays re-timed */
function lessonMountAll(){
  if (typeof document === 'undefined') return;
  document.querySelectorAll('.lsn[data-lsn-id]').forEach(el => {
    const id = el.getAttribute('data-lsn-id'), K = _lnKept.get(id);
    if (K && K !== el && !K.isConnected){ el.replaceWith(K); lessonRetime(K); lessonOpsAll(K); return; }
    if (!K || !K.isConnected) _lnKept.set(id, el);
    lessonOpsAll(el);
  });
}
/* re-attached (the host's innerHTML took it away): every element's delay from its plan and the time passed now */
function lessonRetime(K){
  const L = lessonLessonOf(K.getAttribute('data-lsn-id')); if (!L) return;
  const R = lessonRunOf(L), now = lsNow();
  K.querySelectorAll('.lsn-step').forEach(st => { const i = Number(st.getAttribute('data-lsn-step')); const el = (R.still || !R.at[i]) ? 1e9 : now - R.at[i];
    if (el > LS_STILL_MS) st.classList.add('is-still');
    st.querySelectorAll('[data-ld]').forEach(x => { x.style.animationDelay = (Number(x.getAttribute('data-ld')) - el) + 'ms'; }); });
}
function lessonOpsAll(K){
  const L = lessonLessonOf(K.getAttribute('data-lsn-id')); if (!L) return;
  const R = lessonRunOf(L);
  K.querySelectorAll('.lsn-step').forEach(st => { const i = Number(st.getAttribute('data-lsn-step')); if (!L.steps[i] || !L.steps[i].board) return;
    lessonOpsApply(st.querySelector('.lsn-bd'), lessonOpsOf(L, i, R.shown), lessonOpsOf(L, i, L.steps.length)); });
}
/* the lesson redrawn in place: unchanged steps keep their live nodes (their drawings run on), changed ones go */
function lessonPatch(K, L){
  const R = lessonRunOf(L);
  const t = document.createElement('div'); t.innerHTML = lessonInnerHtml(L, R);
  const wantSteps = [...t.querySelector('.lsn-steps').children], box = K.querySelector('.lsn-steps');
  const have = [...box.children];
  wantSteps.forEach((n, i) => { const o = have[i]; if (o && _lnSig(o) === _lnSig(n)) return; if (o) box.replaceChild(n, o); else box.appendChild(n); });
  for (let i = wantSteps.length; i < have.length; i++) have[i].remove();
  const ctl = K.querySelector('.lsn-ctl'), nctl = t.querySelector('.lsn-ctl');
  if (ctl && nctl && ctl.outerHTML !== nctl.outerHTML) ctl.replaceWith(nctl);
  /* the strip follows: the step it is on, the steps done */
  const rail = K.querySelector('.lsn-rail'), nrail = t.querySelector('.lsn-rail');
  if (rail && nrail && rail.outerHTML !== nrail.outerHTML) rail.replaceWith(nrail);
  lessonOpsAll(K);
}

/* ---------------- THE PRESSES (delegated once on document: a turn's node moves between hosts) ---------------- */
function lessonNext(K, L){
  const R = _lnRun.get(L.id) || lessonRunOf(L);
  if (R.still){ R.still = false; R.at = L.steps.map(() => 0); }
  if (R.shown >= L.steps.length) return false;
  R.at[R.shown] = lsNow(); R.shown++; _lnRun.set(L.id, R);
  if (L.week && R.shown >= L.steps.length) Promise.resolve(lessonWeekMark(L, 'done')).catch(err => globalThis.hatiQuiet?.('lesson:lessonNext (1)', err));
  lessonPatch(K, L);
  const c = K.querySelector('.lsn-ctl');
  if (c) try { c.scrollIntoView({ block: 'nearest', behavior: lsReduced() ? 'auto' : 'smooth' }); } catch (_){ globalThis.hatiQuiet?.('lesson:lessonNext (2)', _);}
  return true;
}
const lsReduced = () => { try { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_){ globalThis.hatiQuiet?.('lesson:lsReduced', _); return false; } };
function lessonAll(K, L){
  const R = lessonRunOf(L); clearInterval(R.timer);
  lessonNext(K, L);
  R.timer = setInterval(() => { if (!K.isConnected && !_lnKept.has(L.id)) { clearInterval(R.timer); return; } const k = _lnKept.get(L.id) || K; if (!lessonNext(k, L)) clearInterval(R.timer); }, LS_ALL_MS);
}
function lessonReplay(K, L){
  const R = lessonRunOf(L); clearInterval(R.timer);
  _lnRun.set(L.id, { shown: 1, at: [lsNow()] });
  K.querySelector('.lsn-steps').innerHTML = '';
  lessonPatch(K, L);
}
/* THE BOARD'S QUESTION FOR A LESSON'S DRAWING: what it counts, by what, for which narrowing — said the way the Board
   reads a chart question ("Show me contracts by stage for Marketing & Brand") */
function lessonBoardAsk(b){
  if (!b || !b.scope) return '';
  const H = lessonHeadOf(b);
  if (b.type === 'table' || !LS_HEADS[b.what]) return '';
  const what = _lnT('ls_by', { a: _lnT(H[1]).toLowerCase(), b: _lnT(H[0]).toLowerCase() });
  const words = lessonScopeWords(Object.assign({}, b.scope, { n: null, whole: false })).split(' · ').filter(Boolean).join(', ');
  const q = _lnT('ls_board_q', { what }) + (words ? _lnT('ls_for', { s: words }) : '');
  /* only a question the Board takes as its own is offered (the one decider, chartAsked) */
  return (typeof chartAsked === 'function' && chartAsked(q)) ? q : '';
}
/* SAVE: the lesson as words in My notes (private to this person), with Undo */
function lessonText(L){
  const line = (b) => { if (!b) return ''; if (b.type === 'say') return _lnT(b.lk, b.vars);
    if (b.type === 'bars' && b.pair) return `${_lnMonthWord(b.thenMonth, true)} → ${_lnT('ls_then_today')}: ` + b.items.map(x => `${_lnLabel(x)}: ${_lnPairFig(x)}`).join(' · ');
    if (b.type === 'bars') return b.items.map(x => `${_lnLabel(x)}: ${_lnFig(x.n, b)}`).join(' · ');
    if (b.type === 'ring') return b.parts.map(x => `${_lnLabel(x)}: ${_lnFig(x.n, b)}`).join(' · ');
    if (b.type === 'line') return b.pts.filter(p => p.n != null).map(p => `${_lnMonthWord(p.m, true)}: ${_lnFig(p.n, b)}`).join(' · ');
    if (b.type === 'blocks') return b.cols.map(x => `${_lnLabel(x)}: ${x.n}`).join(' · ');
    if (b.type === 'table') return b.rows.map(r => r.cells.map(x => x.day ? _lnDayWord(x.day) : x.lk ? _lnT(x.lk, x.vars) : x.v != null ? x.v : x.t).join(' — ')).join('\n');
    return ''; };
  return L.steps.map((s, i) => `${i + 1}. ${lessonWords(s.say).map(_lnWordText).join(' ')}${s.board ? (s.board.nomoney ? '\n' + _lnT('ls_nomoney') : '') + '\n' + line(s.board) : ''}`).join('\n\n');
}
async function lessonSave(L){
  if (typeof mineSave !== 'function') return;
  try {
    const it = await mineSave('note', { title: _lnT('ls_saved_title', { t: L.title }).slice(0, 120), body: lessonText(L).slice(0, 4000), contractId: L.cid || '' });
    if (typeof toast === 'function') toast(_lnT('ls_saved'), 'ok', { action: { label: _lnT('act_undo'), onClick: async () => {
      try { if (it && it.id && typeof mineDelete === 'function') await mineDelete(it.id); toast(_lnT('ls_unsaved'), 'ok'); } catch (e){ toast(_lnT('ls_save_failed', { err: (e && e.message) || '' }), 'err'); } } } });
  } catch (e){ if (typeof toast === 'function') toast(_lnT('ls_save_failed', { err: (e && e.message) || '' }), 'err'); }
}
/* A PRESS WORKS THE FIRST TIME: the node a press began on is the node that ends it (the host's repaint puts the same
   node back), so the click is read off the lesson's id, never off a button the repaint replaced */
if (typeof document !== 'undefined' && !document._lnWired){
  document._lnWired = true;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-lsn-act]') : null; if (!b) return;
    const K = b.closest('.lsn[data-lsn-id]'); if (!K) return;
    const L = lessonLessonOf(K.getAttribute('data-lsn-id')); if (!L) return;
    e.preventDefault(); e.stopPropagation();
    _lnKept.set(L.id, K);
    const act = b.getAttribute('data-lsn-act');
    if (act === 'next') lessonNext(K, L);
    else if (act === 'all') lessonAll(K, L);
    else if (act === 'replay') lessonReplay(K, L);
    else if (act === 'save') Promise.resolve(lessonSave(L)).catch(err => globalThis.hatiQuiet?.('lesson:load (1)', err));
    else if (act === 'board'){ const st = L.steps[Number(b.getAttribute('data-lsn-step-i'))]; const q = st && lessonBoardAsk(st.board); if (q && typeof boardShowGo === 'function') Promise.resolve(boardShowGo(q)).catch(err => globalThis.hatiQuiet?.('lesson:load (2)', err)); }
    else if (act === 'askadmin' && typeof stAskFrom === 'function') stAskFrom('directory', _lnT('ls_money_ask'));
    else if (act === 'go'){ const at = b.getAttribute('data-lsn-at'); const st = b.closest('[data-lsn-step]');
      lessonGo(L, at != null ? Number(at) : (st ? Number(st.getAttribute('data-lsn-step')) : -1), b.getAttribute('data-lsn-go')); }
    else if (act === 'tgt') lessonTargetOpen(b.getAttribute('data-lsn-tk'));
    else if (act === 'act') lessonActRun(L, Number(b.getAttribute('data-lsn-step-i')));
    else if (act === 'rail') lessonRailGo(K, L, Number(b.getAttribute('data-lsn-to')));
    else if (act === 'pic') Promise.resolve(lessonPictureCopy(L, Number(b.getAttribute('data-lsn-step-i')))).catch(err => globalThis.hatiQuiet?.('lesson:load (3)', err));
    else if (act === 'weekskip') lessonWeekMark(L, 'skip').then(ok => { if (ok){ if (typeof toast === 'function') toast(_lnT('ls_week_skipped'), 'ok'); lessonPatch(K, L); } }).catch(err => globalThis.hatiQuiet?.('lesson:load (4)', err));
    else if (act === 'why'){ const box = b.nextElementSibling; if (box){ const open = !!box.hidden; box.hidden = !open; b.setAttribute('aria-expanded', String(open)); } }
  }, true);
}
/* A PRESS ON A COUNT GOES TO THE CONTRACTS IT COUNTS: Contracts showing only those (regShowOnly, the one door; its chip
   says what the list is and is the way back). The lesson stays in the conversation behind "Jambo ›". */
function lessonGo(L, i, ref){
  const s = L && L.steps[i], b = s && s.board; if (!b || !ref) return false;
  const [kind, jj] = String(ref).split(':'), j = Number(jj);
  let x = null;
  if (kind === 'why'){ const last = (b.pts || []).filter(p => p.n != null).pop(); const e = last && last.each && last.each[j]; x = e ? { ids: [e.id], t: e.t } : null; }
  else if (kind === 'rows' && b.waits){ const r = (b.rows || [])[j];
    /* a negotiation waiting on us opens where its work is: the negotiation itself, by the one door */
    if (r && r.k && typeof openRedlineWorkbench === 'function'){ openRedlineWorkbench(r.k); return true; } x = r ? { ids: [r.k], t: r.cells[0].t } : null; }
  else if (kind === 'rows'){ const r = (b.rows || [])[j]; x = r ? { ids: [r.k], t: (r.cells && r.cells[0] && (r.cells[0].t || '')) || r.k } : null; }
  else if (kind === 'under'){ const r = (b.under || [])[j]; if (!r) return false;
    if (lsMayAct() && r.owed > 0 && typeof pdFillOpen === 'function'){ pdFillOpen(r.k); return true; }
    if (typeof roomHomeLand === 'function'){ roomHomeLand(r.k, { open: true }); return true; }
    x = { ids: [r.k], t: r.t }; }
  else if (kind === 'all'){ x = Array.isArray(b.allIds) && b.allIds.length ? { ids: b.allIds, lk: 'ls_go_all_label' } : null; }
  else if (kind === 'bar'){ const ids = b.bar && b.bar[jj]; x = ids && ids.length ? { ids, lk: { high: 'ls_high', medium: 'ls_medium', low: 'ls_low' }[jj] } : null; }
  else x = (b[kind] || [])[j] || null;
  if (!x || !Array.isArray(x.ids) || !x.ids.length || typeof regShowOnly !== 'function') return false;
  regShowOnly(x.ids, _lnT('ls_go_label', { what: _lnLabel(x) }));
  return true;
}
/* SET A TARGET: one Legora sheet, a line per measure this reader can be shown (Waiting on you only for one who may
   act), empty = no target; Save keeps them through the one writer of a person's preferences (stPrefSet), and every
   lesson on screen is drawn again with its lights. Nothing else is changed. */
function lessonTargetKeys(){ return Object.keys(LS_TARGETS).filter(k => !LS_TARGETS[k].act || lsMayAct()); }
function lessonTargetOpen(focusKey, err, typed){
  if (typeof lgpOpen !== 'function') return false;
  const keys = lessonTargetKeys(), T = lessonTargets();
  const o = { id: 'ls-tgt', title: _lnT('ls_tgt_title'), sub: _lnT('ls_tgt_sub'), err: err || '',
    rows: keys.map(k => ({ k: _lnT(LS_TARGETS[k].lk), id: 'ls-tgt-' + k, ph: _lnT('ls_tgt_ph'), max: 6,
      value: typed && k in typed ? typed[k] : (T[k] != null ? String(T[k]) : '') })),
    primary: { label: _lnT('ls_tgt_save'), attr: 'data-ls-tgt-save' },
    focus: '#ls-tgt-' + (keys.includes(focusKey) ? focusKey : keys[0]) };
  const form = err && typeof lgpRepaint === 'function' ? lgpRepaint(o) : lgpOpen(o);
  if (form) form.addEventListener('submit', e => { e.preventDefault(); Promise.resolve(lessonTargetSave(form, focusKey)).catch(err => globalThis.hatiQuiet?.('lesson:lessonTargetOpen', err)); });
  return !!form;
}
async function lessonTargetSave(form, focusKey){
  const keys = lessonTargetKeys(), typed = {}, out = {};
  for (const k of keys){ const el = form.querySelector('#ls-tgt-' + k); const t = el ? String(el.value || '').trim() : ''; typed[k] = t;
    if (t === ''){ out[k] = null; continue; }
    if (!/^\d+$/.test(t) || Number(t) > LS_TARGET_MAX) return lessonTargetOpen(focusKey, _lnT('ls_tgt_bad', { max: LS_TARGET_MAX }), typed);
    out[k] = Number(t); }
  const keep = {}; Object.entries(out).forEach(([k, v]) => { if (v != null) keep[k] = v; });
  const ok = (typeof stPrefSet === 'function') ? await stPrefSet('walkTargets', Object.keys(keep).length ? out : null) : false;
  if (!ok) return false;
  if (typeof closeModal === 'function') closeModal();
  if (typeof toast === 'function') toast(_lnT('ls_tgt_saved'), 'ok');
  lessonRepaintAll();
  return true;
}
/* ---------------- COPY THE DRAWING AS A PICTURE (owner, 28 Nov 2026: "Save and share") ----------------
   The drawing redrawn on a canvas: a standalone picture carries no :root, so every colour is the token's value read
   off the page at the moment of drawing (_lnColour), never a hand-picked one. The same figures as the card, the
   lesson's title and the card's head on top, "HaTi · <day>" at the foot. Copy puts it on the clipboard; a browser
   that will not take a picture there gets it saved as a file instead, and says so (a refusal carries its way on). */
const LS_PIC_W = 640, LS_PIC_SCALE = 2;
function _lnColour(css, fall){
  try {
    if (typeof document === 'undefined' || !document.body) return fall;
    const el = document.createElement('span'); el.style.color = css; el.style.display = 'none'; document.body.appendChild(el);
    const v = getComputedStyle(el).color; el.remove(); return v && v !== 'rgba(0, 0, 0, 0)' ? v : fall;
  } catch (_){ globalThis.hatiQuiet?.('lesson:_lnColour', _); return fall; }
}
function _lnFit(x, t, w){ t = String(t == null ? '' : t); if (x.measureText(t).width <= w) return t; while (t.length > 1 && x.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
function lessonPicture(L, i){
  const s = L && L.steps[i]; let b = s && s.board; if (!b || b.type === 'say' || typeof document === 'undefined') return null;
  if (b.type === 'seg') b = Object.assign({}, b, { type: 'bars', items: b.parts });
  if (b.type === 'table' && b.lapsed) b = Object.assign({}, b, { lapsed: false });
  const ink = _lnColour('var(--color-text)', 'rgb(29,29,31)'), quiet = _lnColour('var(--color-quiet)', 'rgb(106,106,111)'), line = _lnColour('var(--color-divider)', 'rgb(230,230,234)');
  const track = _lnColour('var(--color-neutral-200)', 'rgb(237,237,240)'), accent = _lnColour('var(--accent-ink)', 'rgb(8,115,99)'), grey = _lnColour('var(--st-gray-dot)', 'rgb(160,160,168)');
  const tone = t => _lnColour(_lnTone(t), accent);
  const font = (w, px) => `${w} ${px}px ${getComputedStyle(document.body).fontFamily || 'sans-serif'}`;
  const H = lessonHeadOf(b), rowsN = b.type === 'bars' ? b.items.length : b.type === 'table' ? b.rows.length : b.type === 'ring' ? Math.max(4, b.parts.length) : b.type === 'blocks' ? 6 : 5;
  const bodyH = b.type === 'line' ? 190 : b.type === 'blocks' ? 190 : rowsN * 30 + 10;
  const W = LS_PIC_W, Hh = 96 + bodyH + 44;
  const cv = document.createElement('canvas'); cv.width = W * LS_PIC_SCALE; cv.height = Hh * LS_PIC_SCALE;
  const x = cv.getContext('2d'); if (!x) return null; x.scale(LS_PIC_SCALE, LS_PIC_SCALE);
  x.fillStyle = 'rgb(255,255,255)'; x.fillRect(0, 0, W, Hh);
  const P = 24; let y = 36;
  x.fillStyle = ink; x.font = font(600, 16); x.fillText(_lnFit(x, L.title, W - 2 * P), P, y);
  y += 22; x.fillStyle = quiet; x.font = font(400, 12.5);
  const head = b.scope ? lessonScopeWords(b.scope) : (L.cname || ''); if (head) x.fillText(_lnFit(x, head, W - 2 * P), P, y);
  y += 22; x.fillText(_lnFit(x, _lnT(H[0] || ''), W * .36), P, y);
  x.textAlign = 'right'; x.fillText(b.pair ? _lnT(H[1], { m: _lnMonthWord(b.thenMonth, true) }) : _lnT(H[1] || ''), W - P, y); x.textAlign = 'left';
  y += 8; x.fillStyle = line; x.fillRect(P, y, W - 2 * P, 1); y += 14;
  x.font = font(400, 13);
  if (b.type === 'bars'){
    const max = Math.max(1, ...b.items.map(v => Math.max(Number(v.n) || 0, b.pair ? Number(v.then) || 0 : 0)));
    const nameW = (W - 2 * P) * .36, figW = 110, trackX = P + nameW + 10, trackW = W - P - figW - 10 - trackX;
    b.items.forEach((v, k) => { const yy = y + k * 30;
      x.fillStyle = ink; x.fillText(_lnFit(x, _lnLabel(v), nameW), P, yy + 14);
      x.fillStyle = track; x.fillRect(trackX, yy + 4, trackW, 12);
      if (b.pair && v.then){ x.save(); x.setLineDash([4, 3]); x.strokeStyle = grey; x.lineWidth = 1.5; x.strokeRect(trackX + .75, yy + 2.75, Math.max(2, v.then / max * trackW) - 1.5, 14.5); x.restore(); }
      x.fillStyle = v.quiet ? grey : tone(v.tone || 'accent'); x.fillRect(trackX, yy + 4, v.n ? Math.max(2, v.n / max * trackW) : 0, 12);
      x.fillStyle = ink; x.textAlign = 'right'; x.fillText(b.pair ? _lnPairFig(v) : _lnFig(v.n, b), W - P, yy + 14); x.textAlign = 'left'; });
  } else if (b.type === 'ring'){
    const tot = b.parts.reduce((a, p) => a + p.n, 0) || 1, cx = P + 80, cy = y + bodyH / 2 - 10; let a0 = -Math.PI / 2;
    b.parts.forEach(p => { const a1 = a0 + p.n / tot * Math.PI * 2; x.beginPath(); x.strokeStyle = tone(p.tone); x.lineWidth = 22; x.arc(cx, cy, 60, a0, a1 - .02); x.stroke(); a0 = a1; });
    x.fillStyle = ink; x.font = font(600, 18); x.textAlign = 'center'; x.fillText(String(b.mid || ''), cx, cy + 6); x.textAlign = 'left'; x.font = font(400, 13);
    b.parts.forEach((p, k) => { const yy = y + 10 + k * 30; x.fillStyle = tone(p.tone); x.beginPath(); x.arc(P + 196, yy + 9, 5, 0, Math.PI * 2); x.fill();
      x.fillStyle = ink; x.fillText(_lnFit(x, _lnLabel(p), W - P - 110 - (P + 210)), P + 210, yy + 14); x.textAlign = 'right'; x.fillText(_lnFig(p.n, b), W - P, yy + 14); x.textAlign = 'left'; });
  } else if (b.type === 'line'){
    const tgt = b.tk ? lessonTargetOf(b.tk) : null, pts = b.pts, vals = pts.map(p => p.n).filter(v => v != null), max = Math.max(1, ...vals, tgt || 0);
    const X0 = P + 8, X1 = W - P - 8, Y0 = y + 14, Y1 = y + bodyH - 34, n = pts.length;
    const px = k => n > 1 ? X0 + k / (n - 1) * (X1 - X0) : (X0 + X1) / 2, py = v => Y1 - v / max * (Y1 - Y0);
    if (tgt != null){ x.save(); x.setLineDash([6, 5]); x.strokeStyle = ink; x.globalAlpha = .55; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X0, py(tgt)); x.lineTo(X1, py(tgt)); x.stroke(); x.restore();
      x.fillStyle = quiet; x.font = font(400, 11.5); x.textAlign = 'right'; x.fillText(_lnT('ls_pic_target', { t: _lnFig(tgt, b) }), X1, py(tgt) - 6); x.textAlign = 'left'; x.font = font(400, 13); }
    x.strokeStyle = accent; x.lineWidth = 2; x.beginPath(); let on = false;
    pts.forEach((p, k) => { if (p.n == null) return; if (!on){ x.moveTo(px(k), py(p.n)); on = true; } else x.lineTo(px(k), py(p.n)); }); x.stroke();
    pts.forEach((p, k) => { if (p.n == null) return; x.fillStyle = accent; x.beginPath(); x.arc(px(k), py(p.n), 3.5, 0, Math.PI * 2); x.fill(); });
    const last = pts.map((p, k) => [p, k]).filter(([p]) => p.n != null).pop();
    if (last){ x.fillStyle = ink; x.font = font(600, 12.5); x.textAlign = 'right'; x.fillText(_lnFig(last[0].n, b), px(last[1]) - 6, py(last[0].n) - 8); x.textAlign = 'left'; }
    x.fillStyle = quiet; x.font = font(400, 11.5); x.textAlign = 'center';
    pts.forEach((p, k) => { if (k % 3 === 0 || k === n - 1) x.fillText(_lnMonthWord(p.m), px(k), Y1 + 20); }); x.textAlign = 'left';
  } else if (b.type === 'blocks'){
    const top = Math.max(1, b.cols[0].n), cw = (W - 2 * P) / b.cols.length, Y0 = y + 6, Y1 = y + bodyH - 34; let run = top;
    b.cols.forEach((c, k) => { let lo, hi; if (c.kind === 'total'){ lo = 0; hi = top; } else if (c.kind === 'left'){ lo = 0; hi = c.n; } else { hi = run; lo = Math.max(0, run - c.n); run = lo; }
      const yHi = Y1 - hi / top * (Y1 - Y0), yLo = Y1 - lo / top * (Y1 - Y0);
      x.fillStyle = tone(c.tone); x.fillRect(P + k * cw + 8, yHi, cw - 16, Math.max(2, yLo - yHi));
      x.fillStyle = ink; x.textAlign = 'center'; x.fillText(String(c.n), P + k * cw + cw / 2, yHi - 6);
      x.fillStyle = quiet; x.font = font(400, 11.5); x.fillText(_lnFit(x, _lnLabel(c), cw - 4), P + k * cw + cw / 2, Y1 + 18); x.font = font(400, 13); x.textAlign = 'left'; });
  } else if (b.type === 'table'){
    const cols = b.rows[0] ? b.rows[0].cells.length : 1, cw = (W - 2 * P) / cols;
    b.rows.forEach((r, k) => { const yy = y + k * 30;
      r.cells.forEach((c, j) => { const t = c.day ? _lnDayWord(c.day) : c.money != null ? _lnFig(c.money, { money: true }) : c.st ? _lnLabel(c) : c.lk ? _lnT(c.lk, c.vars) : c.v != null ? String(c.v) : String(c.t == null ? '' : c.t);
        x.fillStyle = r.hot ? _lnColour('var(--st-ruby-fg)', ink) : ink;
        if (j === cols - 1 && j){ x.textAlign = 'right'; x.fillText(_lnFit(x, t, cw - 8), W - P, yy + 14); x.textAlign = 'left'; } else x.fillText(_lnFit(x, t, cw - 10), P + j * cw, yy + 14); }); });
  }
  x.fillStyle = quiet; x.font = font(400, 11.5);
  let day = ''; try { day = new Date().toLocaleDateString(typeof langLocale === 'function' ? langLocale() : undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_){ globalThis.hatiQuiet?.('lesson:lessonPicture', _); day = ''; }
  x.fillText('HaTi' + (day ? ' · ' + day : ''), P, Hh - 18);
  return cv;
}
async function lessonPictureCopy(L, i){
  const cv = lessonPicture(L, i); if (!cv) return false;
  const blob = await new Promise(r => { try { cv.toBlob(r, 'image/png'); } catch (_){ globalThis.hatiQuiet?.('lesson:lessonPictureCopy (1)', _); r(null); } });
  if (!blob){ if (typeof toast === 'function') toast(_lnT('ls_pic_failed'), 'err'); return false; }
  try {
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard || !navigator.clipboard.write) throw new Error('no clipboard');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    if (typeof toast === 'function') toast(_lnT('ls_pic_copied'), 'ok');
    return 'copied';
  } catch (_){ globalThis.hatiQuiet?.('lesson:lessonPictureCopy (2)', _);
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = (String(L.title || 'HaTi').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 60) || 'HaTi') + '.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      if (typeof toast === 'function') toast(_lnT('ls_pic_saved'), 'warn');
      return 'saved';
    } catch (e){ globalThis.hatiQuiet?.('lesson:lessonPictureCopy (3)', e); if (typeof toast === 'function') toast(_lnT('ls_pic_failed'), 'err'); return false; }
  }
}
/* ---------------- THE WEEKLY WALK, BEHIND THE BELL (owner, 28 Nov 2026: "A weekly walk behind the bell") ----------------
   Each week the bell carries ONE quiet row (news, never counted as work): "Your numbers this week, in three steps".
   Its press draws a lesson HaTi writes itself — no AI call, no number in a sentence that a drawing does not show:
   the Board's figures (with "Since then" against the figures of the last weekly walk, once there is one), what waits
   on you (Where they stand for one who only reads), what ends in the coming months. Finishing it, or Not this week,
   clears the row until the next week; a walk started and left stays offered. The person's own record only
   (prefs.weekWalk, PUT /api/me/prefs, checked on the server, never on a colleague's row). */
const LS_WEEK_FIGS = ['live', 'ending', 'past', 'overdue', 'us'];
function lessonWeekKey(d){
  const x = d ? new Date(d) : new Date(), t = new Date(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return y + '-W' + String(w).padStart(2, '0');
}
function lessonWeekOf(){
  let u = null; try { u = (typeof currentUser === 'function') ? currentUser() : null; } catch (_){ globalThis.hatiQuiet?.('lesson:lessonWeekOf', _); u = null; }
  const w = u && u.prefs && u.prefs.weekWalk; return (w && typeof w === 'object' && w.wk) ? w : null;
}
function lessonWeekDue(){
  let u = null; try { u = (typeof currentUser === 'function') ? currentUser() : null; } catch (_){ globalThis.hatiQuiet?.('lesson:lessonWeekDue', _); u = null; }
  if (!u) return false;
  const w = lessonWeekOf(); return !w || w.wk !== lessonWeekKey() || w.st === 'started';
}
const _lnTodayIso = () => (typeof todayISO === 'function') ? todayISO() : new Date().toISOString().slice(0, 10);
function lessonWeekPlan(base){
  return { title: _lnT('ls_week_title'), steps: [
    { say: base ? _lnT('ls_week_s1', { day: _lnDayWord(base.day) }) : _lnT('ls_week_s1_first'), show: { what: 'book_figures' } },
    lsMayAct() ? { say: _lnT('ls_week_s2'), show: { what: 'needs_you' } } : { say: _lnT('ls_week_s2_read'), show: { what: 'stages' } },
    { say: _lnT('ls_week_s3'), show: { what: 'ending_months' } }] };
}
async function lessonWeekStart(){
  const wk = lessonWeekKey(), was = lessonWeekOf();
  const base = was && was.wk === wk ? (was.base || null) : (was && was.figs ? { day: was.day, figs: was.figs } : null);
  const plan = lessonWeekPlan(base), L = lessonFill(plan); if (!L) return false;
  L.week = wk;
  const fb = L.steps[0].board, figs = {};
  if (fb && fb.type === 'table'){
    fb.rows.forEach(r => { if (LS_WEEK_FIGS.includes(r.k)) figs[r.k] = Number(r.cells[1] && r.cells[1].v) || 0; });
    if (base && base.figs){
      fb.head = fb.head.concat(['ls_h_since']);
      fb.rows.forEach(r => { const b0 = base.figs[r.k], d = b0 == null ? null : (figs[r.k] || 0) - Number(b0);
        r.cells = r.cells.concat([{ t: d == null ? '—' : (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d) }]); });
    }
  }
  if (typeof stPrefSet === 'function') await stPrefSet('weekWalk', { wk, st: 'started', day: _lnTodayIso(), figs, base: base || null });
  const m = lessonFromAnswer({ lesson: plan, _lessonFilled: L, answer: '' }); if (!m) return false;
  const A = (typeof window !== 'undefined') ? window.ai : null;
  if (A && Array.isArray(A.history)) A.history.push(Object.assign({ role: 'assistant' }, m));
  try { if (typeof teachShow === 'function') teachShow(); else if (typeof aiHostsRepaint === 'function') aiHostsRepaint(); } catch (_){ globalThis.hatiQuiet?.('lesson:lessonWeekStart (1)', _);}
  try { if (typeof updateAlertBadge === 'function') updateAlertBadge(); } catch (_){ globalThis.hatiQuiet?.('lesson:lessonWeekStart (2)', _);}
  return L;
}
async function lessonWeekMark(L, st){
  const w = lessonWeekOf(); if (!w || !L || w.wk !== L.week || w.st === st) return false;
  const ok = (typeof stPrefSet === 'function') ? await stPrefSet('weekWalk', Object.assign({}, w, { st })) : false;
  try { if (ok && typeof updateAlertBadge === 'function') updateAlertBadge(); } catch (_){ globalThis.hatiQuiet?.('lesson:lessonWeekMark', _);}
  return ok;
}
function lessonRepaintAll(){
  if (typeof document === 'undefined') return;
  document.querySelectorAll('.lsn[data-lsn-id]').forEach(K => { const L = lessonLessonOf(K.getAttribute('data-lsn-id')); if (L) lessonPatch(K, L); });
}

/* ---------------- THE LOOK: scoped to .lsn, HaTi's tokens only ---------------- */
const LS_CSS = `
.lsn{ margin:2px 0 4px; min-width:0; }
.lsn-head{ font-weight:var(--w-strong); font-size:14px; line-height:1.35; margin:0 0 8px; color:var(--color-text); }
.lsn-cn{ display:block; font-weight:var(--w-body); font-size:12px; color:var(--color-quiet); }
.lsn-step{ margin:0 0 12px; min-width:0; }
.lsn-say{ margin:0 0 8px; font-size:13.5px; line-height:1.5; color:var(--color-text); }
.lsn-w{ opacity:0; animation:lsn-fade .22s ease-out forwards; }
.lsn-says{ margin:0; font-size:12.5px; color:var(--color-quiet); }
.lsn-nomoney{ display:flex; flex-wrap:wrap; gap:4px 10px; align-items:baseline; margin:0 0 8px; padding:8px 10px; border-radius:var(--radius); background:var(--st-amber-bg); color:var(--st-amber-fg); font-size:12.5px; line-height:1.45; opacity:0; animation:lsn-fade .3s forwards; }
.lsn-nomoney .ui-link{ font-size:12.5px; }
.lsn-bd{ min-width:0; }
.lsn-scope{ padding:8px 12px 0; font-size:12px; line-height:1.4; color:var(--color-text); font-weight:var(--w-label); overflow-wrap:anywhere; }
.lsn-tob{ margin:6px 0 0; display:flex; justify-content:flex-end; flex-wrap:wrap; gap:4px 16px; }
.lsn-tob .ui-link{ font-size:12.5px; }
.lsn-foot{ padding:4px 12px 8px; font-size:11.5px; line-height:1.4; color:var(--color-quiet); }
.lsn-card{ border:1px solid var(--color-divider); border-radius:var(--radius); background:var(--color-surface); overflow:hidden; }
.lsn-thd{ display:grid; grid-template-columns:minmax(0,36%) minmax(0,1fr) var(--lsn-vw,6ch); gap:10px; align-items:center; padding:6px 12px; background:var(--color-surface); font-size:11.5px; color:var(--color-quiet); white-space:nowrap; }
.lsn-thd span{ overflow:hidden; text-overflow:ellipsis; }
.lsn-thd .is-r{ text-align:right; }
.lsn-thd.is-two, .lsn-thd.is-lg{ grid-template-columns:minmax(0,1fr) var(--lsn-vw,auto); }
.lsn-bars{ display:block; }
.lsn-br{ display:grid; grid-template-columns:minmax(0,36%) minmax(0,1fr) var(--lsn-vw,6ch); align-items:center; gap:10px; min-height:30px; padding:0 12px; font-size:12.5px; }
.lsn-n{ color:var(--color-quiet); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; transition:color var(--dur-2) var(--ease); }
/* A LONG NAME TAKES TWO LINES, THEN "…" (the house rule), never one line cut short */
.lsn-n{ white-space:normal; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow-wrap:anywhere; line-height:1.3; }
.lsn-br{ padding-top:4px; padding-bottom:4px; }
.lsn-t{ position:relative; height:12px; min-width:0; }
.lsn-f{ position:absolute; left:0; top:0; bottom:0; display:block; }
.lsn-f i{ display:block; height:100%; border-radius:2px; background:var(--ls-tone); transform-origin:left center; transform:scaleX(0); animation:lsn-growx .5s cubic-bezier(.2,.7,.2,1) forwards; transition:background-color var(--dur-2) var(--ease); }
.lsn-br.is-quiet .lsn-f i{ background:var(--st-gray-dot); }
.lsn-v{ text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; color:var(--color-text); opacity:0; animation:lsn-fade .3s forwards; }
.lsn-bd.has-lit .lsn-br:not(.is-lit) .lsn-f i{ background:var(--color-neutral-300); }
.lsn-bd.has-lit .lsn-br.is-lit .lsn-n, .lsn-bd.has-lit .lsn-br.is-lit .lsn-v{ color:var(--color-text); font-weight:var(--w-strong); }
.lsn-tbl{ overflow-x:auto; }
.lsn-tbl th:first-child, .lsn-tbl td:first-child{ padding-left:12px; }
.lsn-tbl th:last-child, .lsn-tbl td:last-child{ padding-right:12px; }
.lsn-tbl thead th{ background:var(--color-surface); font-size:11.5px; }
.lsn-tbl table{ width:100%; border-collapse:collapse; font-size:12.5px; table-layout:auto; }
.lsn-tbl th{ font-weight:var(--w-body); color:var(--color-quiet); text-align:left; padding:6px 8px 6px 0; white-space:nowrap; }
.lsn-tbl td{ padding:7px 8px 7px 0; vertical-align:top; color:var(--color-text); overflow-wrap:anywhere; }
/* a word never breaks mid-word ("Execute|d", owner's photo, 29 Nov 2026): only the agreement's name may wrap anywhere;
   a stage, a date or a figure stays whole on its line */
.lsn-tbl td:not(:first-child){ white-space:nowrap; overflow-wrap:normal; }
.lsn-tbl .is-r{ text-align:right; white-space:nowrap; padding-right:0; }
.lsn-tbl tbody tr{ opacity:0; animation:lsn-rise .35s ease-out forwards; transition:background-color var(--dur-2) var(--ease); }
.lsn-tbl tr.is-hot td{ color:var(--st-ruby-fg); }
.lsn-tbl tr.is-lit{ background:var(--row-chosen); }
/* the value stream's colour down a contract's row (the Legora + Stripe way, 29 Nov 2026) */
.lsn-tbl tr.has-tone td:first-child{ box-shadow:inset 3px 0 0 var(--lsn-rn-tone); }
.lsn-scope b{ font-weight:var(--w-strong); color:var(--color-text); }
.lsn-echo{ display:flex; flex-wrap:wrap; gap:6px; margin-top:8px; }
.lsn-ec{ display:inline-flex; align-items:baseline; gap:8px; max-width:100%; padding:5px 10px; border-radius:8px; background:var(--row-chosen); font-size:12.5px; opacity:0; animation:lsn-rise .35s ease-out forwards; }
.lsn-ec b{ font-weight:var(--w-strong); min-width:0; overflow-wrap:anywhere; }
.lsn-ec span{ color:var(--color-quiet); white-space:nowrap; }
/* THE L+S FRAME (owner's pick, 30 Nov 2026): the strip of steps, the step's number, why it matters, its one button */
.lsn-rail{ display:grid; grid-template-columns:repeat(var(--lsn-rail-n), minmax(0,1fr)); gap:4px; margin:2px 0 14px; }
.lsn-rail-s{ all:unset; box-sizing:border-box; cursor:pointer; min-width:0; padding-top:7px; border-top:3px solid var(--color-divider); font-size:11.5px; line-height:1.3; color:var(--color-quiet); }
.lsn-rail-s b{ display:block; font-weight:var(--w-strong); }
.lsn-rail-s span{ display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; overflow-wrap:anywhere; }
.lsn-rail-s.is-done{ border-top-color:var(--accent-ink); color:var(--color-text); }
.lsn-rail-s.is-on b{ color:var(--accent-ink); }
.lsn-rail-s:focus-visible{ outline:2px solid var(--accent-ink); outline-offset:2px; }
.lsn-num{ display:inline-grid; place-items:center; width:20px; height:20px; margin-right:6px; border-radius:50%; background:var(--color-text); color:var(--color-surface, white); font-size:11.5px; font-weight:var(--w-strong); vertical-align:1px; }
.lsn-whyline{ margin:6px 0 0; font-size:12.5px; line-height:1.4; color:var(--color-quiet); opacity:0; animation:lsn-rise .35s ease-out forwards; }
.lsn-act{ display:inline-flex; align-items:center; gap:6px; margin-top:8px; border:0; border-radius:999px; padding:5px 12px; background:var(--color-neutral-100); color:var(--color-text); font:inherit; font-size:12.5px; font-weight:var(--w-strong); cursor:pointer; opacity:0; animation:lsn-rise .35s ease-out forwards; }
.lsn-act:hover{ background:var(--row-hover); }
/* one segmented bar, its key a row of four doors */
.lsn-seg-bar{ display:flex; gap:2px; height:14px; margin:4px 12px 0; border-radius:999px; overflow:hidden; }
.lsn-seg-p{ all:unset; display:block; height:100%; min-width:4px; cursor:default; }
.lsn-seg-p.is-go{ cursor:pointer; }
.lsn-seg-key{ display:grid; grid-template-columns:repeat(auto-fit, minmax(128px, 1fr)); gap:4px; padding:8px 8px 10px; }
.lsn-seg-k{ all:unset; box-sizing:border-box; min-width:0; border-radius:8px; padding:6px 6px; opacity:0; animation:lsn-rise .35s ease-out forwards; }
.lsn-seg-k.is-go{ cursor:pointer; }
.lsn-seg-k.is-go:hover{ background:var(--row-hover); }
.lsn-seg-k small{ display:block; font-size:11.5px; line-height:1.3; color:var(--color-quiet); overflow-wrap:anywhere; }
.lsn-seg-k small i{ display:inline-block; width:8px; height:8px; border-radius:2px; margin-right:5px; vertical-align:0; }
.lsn-seg-k b{ font-size:17px; font-weight:var(--w-title); font-variant-numeric:tabular-nums; }
.lsn-seg-k.is-none{ opacity:.55; }
/* the drafts that matter, under their picture */
.lsn-under{ margin-top:8px; border-top:1px solid var(--color-divider); }
.lsn-ur{ display:grid; grid-template-columns:minmax(0,1fr) auto; gap:10px; align-items:start; padding:9px 2px; border-bottom:1px solid var(--color-divider); }
.lsn-ur-top{ display:flex; justify-content:space-between; gap:8px; align-items:baseline; }
.lsn-ur-top b{ font-weight:var(--w-strong); min-width:0; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; }
.lsn-ur-top span{ font-size:12px; color:var(--color-quiet); white-space:nowrap; }
.lsn-ur-s{ display:block; font-size:12.5px; color:var(--color-quiet); }
.lsn-ur-q{ display:block; margin-top:2px; font-size:12.5px; }
.lsn-ur-q b{ font-weight:var(--w-strong); color:var(--st-amber-fg); }
.lsn-ur-act{ border:0; border-radius:999px; padding:4px 10px; background:var(--color-neutral-100); font:inherit; font-size:12.5px; font-weight:var(--w-strong); color:var(--color-text); cursor:pointer; white-space:nowrap; }
.lsn-ur-act:hover{ background:var(--row-hover); }
.lsn-under .lsn-foot{ padding:8px 2px 0; }
/* a lapsed draft on its own line: drafted → ended → today */
.lsn-lp{ padding:10px 12px 12px; border-left:3px solid var(--lsn-rn-tone, transparent); border-bottom:1px solid var(--color-divider); opacity:0; animation:lsn-rise .35s ease-out forwards; }
.lsn-lp:last-of-type{ border-bottom:0; }
.lsn-lp-top{ display:flex; justify-content:space-between; gap:8px; align-items:baseline; }
.lsn-lp-tl{ position:relative; height:34px; margin:6px 2px 0; }
.lsn-lp-tl::before{ content:""; position:absolute; left:0; right:0; top:8px; height:2px; background:var(--color-divider); }
.lsn-lp-tl span{ position:absolute; top:3px; width:12px; height:12px; margin-left:-6px; border-radius:50%; border:2px solid var(--color-surface, white); background:var(--st-gray-dot); }
.lsn-lp-tl span.is-end{ background:var(--st-ruby-dot); }
.lsn-lp-tl span.is-now{ background:var(--color-text); }
.lsn-lp-tl em{ position:absolute; top:18px; font-style:normal; font-size:11px; color:var(--color-quiet); white-space:nowrap; }
.lsn-lp-tl em.is-end{ color:var(--st-ruby-fg); }
.lsn-ec.is-go{ border:0; cursor:pointer; font:inherit; font-size:12.5px; color:inherit; text-align:left; }
.lsn-ec.is-go:hover{ background:var(--row-hover); }
.lsn-ec.is-go i{ font-style:normal; color:var(--color-accent-700, var(--color-quiet)); }
.lsn-ec.is-word{ background:none; padding:0 2px; }
.lsn-more-go{ font-size:inherit; }
.lsn-sub{ display:block; color:var(--color-quiet); font-size:11.5px; }
.lsn-ring{ display:block; }
.lsn-ring-pic{ display:flex; justify-content:center; padding:12px 12px 10px; }
.lsn-ring svg{ width:112px; height:112px; display:block; }
.lsn-cover{ stroke:var(--color-surface); stroke-dashoffset:0; animation:lsn-sweep .9s cubic-bezier(.4,.1,.2,1) forwards; }
.lsn-mid{ font-size:18px; font-weight:var(--w-strong); fill:var(--color-text); }
.lsn-arc{ transition:opacity var(--dur-2) var(--ease); }
.lsn-bd.has-lit .lsn-arc:not(.is-lit){ opacity:.3; }
.lsn-lg{ display:block; font-size:12.5px; min-width:0; }
.lsn-li{ display:grid; grid-template-columns:8px minmax(0,1fr) var(--lsn-vw,auto); gap:8px; align-items:center; min-height:30px; padding:0 12px; min-width:0; opacity:0; animation:lsn-fade .3s forwards; }
.lsn-li i{ width:8px; height:8px; border-radius:50%; flex:none; }
.lsn-li span{ overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--color-quiet); }
.lsn-li b{ text-align:right; font-weight:var(--w-body); font-variant-numeric:tabular-nums; color:var(--color-text); }
.lsn-bd.has-lit .lsn-li.is-lit span{ color:var(--color-text); font-weight:var(--w-strong); }
.lsn-line{ min-width:0; }
.lsn-plot{ position:relative; height:120px; margin:22px 16px 0; }
.lsn-wipe{ position:absolute; inset:0; clip-path:inset(0 100% 0 0); animation:lsn-wipe 1.1s ease-out forwards; }
.lsn-wipe svg{ position:absolute; inset:0; width:100%; height:100%; overflow:visible; }
.lsn-wipe polyline{ stroke:var(--accent-ink); stroke-width:2.5px; stroke-linejoin:round; }
.lsn-dot{ position:absolute; width:7px; height:7px; margin:-3.5px 0 0 -3.5px; border-radius:50%; background:var(--color-surface); border:1.5px solid var(--accent-ink); }
/* A COUNT IS A PRESS (a <button> row is FLEX, never grid: the same columns as the head's grid, the same gap) */
.lsn-br.is-go, .lsn-li.is-go{ display:flex; width:100%; box-sizing:border-box; border:0; margin:0; background:none; font:inherit; color:inherit; text-align:left; cursor:pointer; transition:background-color var(--dur-2) var(--ease); }
.lsn-br.is-go{ gap:10px; }
.lsn-br.is-go .lsn-n{ flex:0 0 36%; min-width:0; }
.lsn-br.is-go .lsn-t{ flex:1 1 0; }
.lsn-br.is-go .lsn-v{ flex:0 0 var(--lsn-vw,6ch); }
.lsn-li.is-go{ gap:8px; }
.lsn-li.is-go span{ flex:1 1 0; min-width:0; }
.lsn-li.is-go b{ flex:0 0 var(--lsn-vw,auto); }
.lsn-br.is-go:hover, .lsn-li.is-go:hover{ background:var(--row-hover); }
.lsn-br.is-go:focus-visible, .lsn-li.is-go:focus-visible, .lsn-row-go:focus-visible, .lsn-dot.is-go:focus-visible{ outline:2px solid var(--accent-ink); outline-offset:-2px; }
.lsn-dot.is-go{ padding:0; cursor:pointer; z-index:1; }
.lsn-dot.is-go::before{ content:""; position:absolute; inset:-9px; border-radius:50%; }
.lsn-dot.is-go:hover{ background:var(--accent-ink); }
.lsn-row-go{ all:unset; cursor:pointer; overflow-wrap:anywhere; border-radius:4px; }
.lsn-row-go:hover{ text-decoration:underline; text-underline-offset:2px; }
/* THE TARGET AND ITS LIGHT: a dashed line at the target; the latest figure against it, the light with its word */
/* THEN AND NOW: then a dashed outline behind today's bar; a key says which is which, in words */
.lsn-then{ position:absolute; left:0; top:-2px; bottom:-2px; box-sizing:border-box; border:1.5px dashed var(--color-neutral-400); border-radius:3px; pointer-events:none; }
.lsn-key{ display:flex; flex-wrap:wrap; gap:4px 14px; padding:6px 12px 8px; font-size:11.5px; color:var(--color-quiet); }
.lsn-key span{ display:inline-flex; align-items:center; gap:6px; }
.lsn-key i{ width:14px; height:8px; border-radius:2px; box-sizing:border-box; }
.lsn-key i.is-then{ border:1.5px dashed var(--color-neutral-400); }
.lsn-key i.is-now{ background:var(--st-gray-dot); }
.lsn-key i.is-most{ background:var(--accent-ink); }
/* A SOFT BADGE WITH ITS DOT: a light in a table cell (risk, lateness) */
.lsn-badge{ display:inline-flex; align-items:center; gap:6px; padding:1px 8px; border-radius:999px; font-weight:var(--w-label); white-space:nowrap; }
.lsn-badge i{ width:7px; height:7px; border-radius:50%; flex:none; }
.lsn-badge.is-r{ background:var(--st-ruby-bg); color:var(--st-ruby-fg); } .lsn-badge.is-r i{ background:var(--st-ruby-dot); }
.lsn-badge.is-a{ background:var(--st-amber-bg); color:var(--st-amber-fg); } .lsn-badge.is-a i{ background:var(--st-amber-dot); }
.lsn-badge.is-g{ background:var(--st-green-bg); color:var(--st-green-fg); } .lsn-badge.is-g i{ background:var(--st-green-dot); }
.lsn-rbar{ padding:10px 12px 4px; }
.lsn-rbar-b{ display:flex; gap:3px; height:10px; }
.lsn-rbar-b i{ border-radius:3px; min-width:4px; }
.lsn-rbar-b i.is-r{ background:var(--st-ruby-dot); } .lsn-rbar-b i.is-a{ background:var(--st-amber-dot); } .lsn-rbar-b i.is-g{ background:var(--st-green-dot); }
.lsn-rbar-k{ display:flex; flex-wrap:wrap; align-items:center; gap:4px 14px; padding-top:8px; font-size:12px; }
.lsn-rbar-k b{ font-weight:var(--w-strong); color:var(--color-text); }
.lsn-rbar-k .lsn-of{ color:var(--color-quiet); }
.lsn-tl{ position:absolute; left:0; right:0; height:0; border-top:1.5px dashed var(--color-text); opacity:.55; pointer-events:none; }
.lsn-tgt{ display:flex; align-items:center; gap:6px 10px; flex-wrap:wrap; padding:8px 12px; font-size:12px; color:var(--color-quiet); }
.lsn-tgt .ui-link{ font-size:12.5px; }
/* WAITING ON US, THE LEGORA + STRIPE WAY: a row = name · party and what the changes ask · their ask's § and words,
   then the days and their bar, then ›; the whole row is the door into the negotiation */
.lsn-wt .lsn-scope{ font-weight:var(--w-body); color:var(--color-quiet); }
.lsn-wt .lsn-scope b{ font-weight:var(--w-strong); color:var(--color-text); }
.lsn-wt-h, .lsn-wt-r{ display:grid; grid-template-columns:minmax(0,1fr) 76px 10px; gap:0 10px; align-items:center; }
.lsn-wt-h{ padding:8px 12px 4px; font-size:11.5px; color:var(--color-quiet); }
.lsn-wt-h .is-r{ text-align:right; }
.lsn-wt-r{ width:100%; padding:7px 12px; border:0; border-top:1px solid var(--color-divider); background:none; text-align:left; font:inherit; color:inherit; }
.lsn-wt-r.is-go{ cursor:pointer; }
.lsn-wt-r.is-go:hover{ background:var(--row-hover); }
.lsn-wt-w{ display:flex; flex-direction:column; gap:1px; min-width:0; }
.lsn-wt-n{ font-size:13px; font-weight:var(--w-label); color:var(--color-text); display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; overflow-wrap:anywhere; line-height:1.3; }
.lsn-wt-s, .lsn-wt-q{ font-size:12px; line-height:1.35; color:var(--color-quiet); overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.lsn-wt-q{ color:var(--color-text); }
.lsn-wt-q small{ font-size:12px; color:var(--color-quiet); }
.lsn-wt-none{ color:var(--st-amber-fg); }
.lsn-wt-d{ display:flex; flex-direction:column; align-items:flex-end; gap:5px; }
.lsn-wt-d b{ font-size:12.5px; font-weight:var(--w-strong); font-variant-numeric:tabular-nums; white-space:nowrap; color:var(--color-text); }
.lsn-wt-d b.is-r{ color:var(--st-ruby-fg); } .lsn-wt-d b.is-a{ color:var(--st-amber-fg); } .lsn-wt-d b.is-g{ color:var(--st-green-fg); }
.lsn-wt-tr{ display:block; width:100%; height:6px; border-radius:3px; background:var(--color-neutral-200); overflow:hidden; }
.lsn-wt-tr i{ display:block; height:100%; border-radius:3px; background:var(--accent-ink); }
.lsn-wt-tr i.is-r{ background:var(--st-ruby-dot); } .lsn-wt-tr i.is-a{ background:var(--st-amber-dot); } .lsn-wt-tr i.is-g{ background:var(--st-green-dot); }
.lsn-wt-c{ color:var(--color-quiet); font-size:16px; line-height:1; }
.lsn-wt-f{ display:flex; align-items:center; flex-wrap:wrap; gap:6px 10px; padding:8px 12px; border-top:1px solid var(--color-divider); font-size:11.5px; color:var(--color-quiet); }
.lsn-wt-f .ui-link{ font-size:12.5px; }
/* THE RENEWALS TABLE, THE LEGORA + STRIPE WAY (owner's pick, 29 Nov 2026) */
.lsn-rn .lsn-scope{ font-weight:var(--w-body); color:var(--color-quiet); }
.lsn-rn .lsn-scope b{ font-weight:var(--w-strong); color:var(--color-text); }
.lsn-rt{ position:relative; height:52px; margin:4px 16px 6px; }
.lsn-rt-ax{ position:absolute; left:0; right:0; top:26px; height:2px; border-radius:2px; background:var(--color-neutral-200); }
.lsn-rt-now{ position:absolute; left:0; top:17px; width:2px; height:20px; border-radius:1px; background:var(--color-text); }
.lsn-rt-p{ position:absolute; top:19px; width:16px; height:16px; margin-left:-8px; border-radius:50%; border:2px solid var(--color-surface); background:var(--accent-ink); display:grid; place-items:center; opacity:0; animation:lsn-rise .35s ease-out forwards; }
.lsn-rt-p b{ font-size:9px; font-weight:var(--w-strong); color:var(--color-surface); line-height:1; }
.lsn-rt-p.is-r{ background:var(--st-ruby-dot); } .lsn-rt-p.is-a{ background:var(--st-amber-dot); }
.lsn-rt-l{ position:absolute; top:0; transform:translateX(-50%); font-size:11px; font-weight:var(--w-strong); white-space:nowrap; color:var(--accent-ink); }
.lsn-rt-l.is-r{ color:var(--st-ruby-fg); } .lsn-rt-l.is-a{ color:var(--st-amber-fg); }
.lsn-rt-l.is-start{ transform:none; margin-left:-6px; } .lsn-rt-l.is-end{ transform:translateX(-100%); }
.lsn-rt-m{ position:absolute; top:38px; transform:translateX(-50%); font-size:11px; color:var(--color-quiet); }
.lsn-rn-h, .lsn-rn-r{ display:grid; grid-template-columns:minmax(0,1fr) auto; gap:0 12px; align-items:start; }
.lsn-rn-h{ padding:6px 12px 4px 15px; font-size:11.5px; color:var(--color-quiet); }
.lsn-rn-h .is-r{ text-align:right; }
.lsn-rn-r{ width:100%; padding:8px 12px 8px 12px; border:0; border-top:1px solid var(--color-divider); border-left:3px solid var(--lsn-rn-tone, var(--st-gray-dot)); background:none; text-align:left; font:inherit; color:inherit; }
.lsn-rn-r.is-hot{ background:var(--row-chosen); }
.lsn-rn-r.is-go{ cursor:pointer; }
.lsn-rn-r.is-go:hover{ background:var(--row-hover); }
.lsn-rn-w{ display:flex; flex-direction:column; gap:2px; min-width:0; }
.lsn-rn-n{ font-size:13px; font-weight:var(--w-label); color:var(--color-text); display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; overflow-wrap:anywhere; line-height:1.3; }
.lsn-rn-s{ font-size:12px; line-height:1.4; color:var(--color-quiet); }
.lsn-rn-b{ display:inline-block; font-size:11px; font-weight:var(--w-strong); border-radius:999px; padding:0 7px; white-space:nowrap; }
.lsn-rn-b.is-a{ background:var(--st-amber-bg); color:var(--st-amber-fg); } .lsn-rn-b.is-g{ background:var(--st-green-bg); color:var(--st-green-fg); }
.lsn-rn-q{ font-size:12px; line-height:1.35; color:var(--color-text); overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
.lsn-rn-q small{ font-size:12px; color:var(--color-quiet); }
.lsn-rn-q.is-none{ color:var(--color-quiet); }
.lsn-rn-d{ display:flex; flex-direction:column; align-items:flex-end; gap:3px; }
.lsn-rn-d b{ font-size:12px; font-weight:var(--w-strong); font-variant-numeric:tabular-nums; white-space:nowrap; border-radius:6px; padding:1px 7px; background:var(--st-gray-bg); color:var(--st-gray-fg); }
.lsn-rn-d b.is-r{ background:var(--st-ruby-bg); color:var(--st-ruby-fg); } .lsn-rn-d b.is-a{ background:var(--st-amber-bg); color:var(--st-amber-fg); }
.lsn-rn-d span{ font-size:11.5px; color:var(--color-quiet); white-space:nowrap; }
.lsn-rn-f{ display:flex; align-items:center; flex-wrap:wrap; gap:6px 10px; padding:8px 12px; border-top:1px solid var(--color-divider); font-size:11.5px; color:var(--color-quiet); }
.lsn-rn-key{ display:flex; flex-wrap:wrap; gap:4px 10px; }
.lsn-rn-key span{ display:inline-flex; align-items:center; gap:5px; white-space:nowrap; }
.lsn-rn-key i{ width:8px; height:8px; border-radius:2px; }
.lsn-sp{ flex:1 1 0; }
.lsn-lt{ display:inline-flex; align-items:center; gap:6px; font-weight:var(--w-strong); white-space:nowrap; }
.lsn-lt i{ width:8px; height:8px; border-radius:50%; flex:none; }
.lsn-lt.is-g{ color:var(--st-green-fg); } .lsn-lt.is-g i{ background:var(--st-green-dot); }
.lsn-lt.is-a{ color:var(--st-amber-fg); } .lsn-lt.is-a i{ background:var(--st-amber-dot); }
.lsn-lt.is-r{ color:var(--st-ruby-fg); } .lsn-lt.is-r i{ background:var(--st-ruby-dot); }
/* WHY? opened in place under the drawing */
.lsn-why{ padding:0 12px 10px; }
.lsn-why > .ui-link{ font-size:12.5px; }
.lsn-why-b{ margin-top:6px; }
.lsn-why-say{ margin:0 0 6px; font-size:12.5px; line-height:1.5; color:var(--color-text); }
.lsn-why-tbl table{ width:100%; border-collapse:collapse; font-size:12.5px; }
.lsn-why-tbl th{ font-weight:var(--w-body); color:var(--color-quiet); text-align:left; padding:4px 8px 4px 0; white-space:nowrap; font-size:11.5px; }
.lsn-why-tbl td{ padding:5px 8px 5px 0; vertical-align:top; color:var(--color-text); }
.lsn-why-tbl .is-r{ text-align:right; white-space:nowrap; padding-right:0; width:var(--lsn-vw,auto); }
.lsn-why-tbl .lsn-foot{ padding:4px 0 0; }
.lsn-dot.is-last, .lsn-dot.is-lit{ background:var(--accent-ink); width:9px; height:9px; margin:-4.5px 0 0 -4.5px; }
.lsn-pv{ position:absolute; transform:translate(-100%,-150%); font-size:12px; font-weight:var(--w-strong); white-space:nowrap; padding-right:4px; }
.lsn-pv.is-first{ transform:translate(0,-150%); font-weight:var(--w-body); color:var(--color-quiet); }
.lsn-xl{ position:relative; height:26px; margin:0 16px; font-size:11px; color:var(--color-quiet); }
.lsn-xl span{ position:absolute; top:3px; transform:translateX(-50%); white-space:nowrap; }
.lsn-xl span:first-child{ transform:none; }
.lsn-xl span:last-child{ transform:translateX(-100%); }
.lsn-blocks{ display:grid; grid-auto-flow:column; grid-auto-columns:minmax(0,1fr); gap:6px; padding:22px 12px 12px; }
.lsn-bk-in{ position:relative; height:140px; }
.lsn-blk{ position:absolute; left:0; right:0; border-radius:2px; transform-origin:bottom; transform:scaleY(0); }
.lsn-bk-n{ position:absolute; left:0; right:0; text-align:center; font-size:12.5px; font-weight:var(--w-strong); opacity:0; }
.lsn-bk-l{ display:block; margin-top:4px; text-align:center; font-size:11.5px; line-height:1.2; color:var(--color-quiet); opacity:0; overflow-wrap:anywhere; }
.lsn-bk.is-shown .lsn-blk{ animation:lsn-growy .45s cubic-bezier(.2,.7,.2,1) var(--ls-bk-delay,0ms) forwards; }
.lsn-bk.is-shown .lsn-bk-n, .lsn-bk.is-shown .lsn-bk-l{ animation:lsn-fade .3s calc(var(--ls-bk-delay,0ms) + 200ms) forwards; }
.lsn-ctl{ display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin:4px 0 2px; }
.lsn-prog{ margin-left:auto; display:flex; align-items:center; gap:8px; color:var(--color-quiet); font-size:12px; white-space:nowrap; }
.lsn-dots{ display:flex; gap:5px; }
.lsn-dots i{ width:6px; height:6px; border-radius:50%; background:var(--color-neutral-300); }
.lsn-dots i.on{ background:var(--color-text); }
.lsn-step.is-still *{ animation:none !important; opacity:1; }
.lsn-step.is-still .lsn-f i, .lsn-step.is-still .lsn-bk.is-shown .lsn-blk{ transform:none; }
.lsn-step.is-still .lsn-wipe{ clip-path:none; }
.lsn-step.is-still .lsn-cover{ display:none; }
@keyframes lsn-fade{ to{ opacity:1; } }
@keyframes lsn-rise{ from{ opacity:0; transform:translateY(6px); } to{ opacity:1; transform:none; } }
@keyframes lsn-growx{ to{ transform:scaleX(1); } }
@keyframes lsn-growy{ to{ transform:scaleY(1); } }
@keyframes lsn-wipe{ to{ clip-path:inset(0 0 0 0); } }
@keyframes lsn-sweep{ to{ stroke-dashoffset:-289; } }
@media (prefers-reduced-motion: reduce){
  .lsn *{ animation:none !important; transition:none !important; }
  .lsn-w, .lsn-ec, .lsn-whyline, .lsn-act, .lsn-seg-k, .lsn-lp, .lsn-rt-p, .lsn-v, .lsn-li, .lsn-nomoney, .lsn-tbl tbody tr, .lsn-bk.is-shown .lsn-bk-n, .lsn-bk.is-shown .lsn-bk-l{ opacity:1; }
  .lsn-f i, .lsn-bk.is-shown .lsn-blk{ transform:none; }
  .lsn-wipe{ clip-path:none; }
  .lsn-cover{ display:none; }
}
`;
function lessonCssOn(){
  if (typeof document === 'undefined' || document.getElementById('lsn-css')) return;
  const el = document.createElement('style'); el.id = 'lsn-css'; el.textContent = LS_CSS; document.head.appendChild(el);
}

Object.assign(window, { lessonSayClean, lessonEchoItems, lessonEchoHtml, LS_WEEK_FIGS, lessonWeekKey, lessonWeekOf, lessonWeekDue, lessonWeekPlan, lessonWeekStart, lessonWeekMark, LS_PIC_W, lessonPicture, lessonPictureCopy, LS_TARGETS, LS_TARGET_MAX, lessonTargets, lessonTargetOf, lessonLight, lessonTargetKeys, lessonTargetOpen, lessonTargetSave, lessonRepaintAll, lessonGo, lessonBoardAsk, lessonWords, lessonHeadOf, LS_HEADS, lessonScope, lessonScopeWords, lessonFigures, lessonNumbersOf, lessonCheck, lessonCheckNote, lessonPlain, lessonSettle, LS_WORD_MS, LS_AFTER_MS, LS_STILL_MS, LS_ALL_MS, LS_GAP, LS_READ, lsMoneyOk, lsMayAct, lessonBoard, lessonFill, lessonFromAnswer,
  lessonRunOf, lessonBoardHtml, lessonStepHtml, lessonInnerHtml, lessonTurnHtml, lessonMountAll, lessonRetime, lessonOpsApply, lessonOpsOf, lessonPatch,
  lessonNext, lessonAll, lessonReplay, lessonText, lessonSave, lessonLessonOf, lessonCssOn, _lnRun, _lnKept });
