/* ============================================================
   A CONTRACT FROM NOTHING — THE FACTS CARD, THE BUILD, THE DRAFT TAB (owner, 3 Dec 2026: "Ask Jambo first → contract
   from nothing", approved part by part, A–J)
   ============================================================
   A sentence to Jambo that no paper of ours fits (or that says "from scratch") opens New agreement on its FACTS CARD:
   every fact read out of the words, each with the words it was read from, editable (C). ONE press, "Build the
   contract" (D), writes every section at once through POST /api/ai/scratch and SAVES a real draft (E) — a new MK
   number, in the right stream (decision 3: the request's, else the stream this party was last filed in, else the
   default drafts stream), the request linked, the facts kept on the record (`c.scratch`). A save that fails keeps the
   draft here and says so, with Retry. The value's period is asked BEFORE a word of the price is written, and the
   written price is checked against it before saving (decision 2, G): a mismatch blocks and asks which is right.

   It lands on the contract's DRAFT tab (F): the open points (every [blank] still to fill, and what Jambo said is still
   to decide), each section with where its words came from (Library · Playbook · Jambo) and its acts — Accept · Firmer
   · Shorter · Mutual · Rewrite with my note — each a change filed through the one funnel (negoEditClause), with Undo
   (owner's pick, 3 Dec 2026, "Change it right there"). Save as template (I) turns the deal's facts into blanks and
   goes through the existing Save-as-template door.

   WHO MUST NOT: a Viewer never reaches the sheet (openNewAgreement's own wall); a person without the "may write new
   paper" grant sees the facts card, Build greyed with the rule, and Ask an admin · Send as a request (owner's pick,
   "Only with the grant"; the server refuses the build and the save too); a stream the person cannot file in is never
   offered (and the server refuses it); the other side never sees `c.scratch` (it is not on the link's allow-list).
   ============================================================ */

const _sxE = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const _sxT = (k, v) => (typeof i18t === 'function' ? i18t(k, v) : k);
/* the sheet's state while it stands (one at a time) */
let _sx = null;
/* the periods a value can be said for, in the order the box offers them */
const SX_PERIODS = ['season', 'year', 'month', 'quarter', 'week', 'day', 'total'];
const SX_TERM_UNITS = ['season', 'year', 'month', 'week'];
/* the facts card's rows, in the order the owner listed them */
const SX_ROWS = ['title', 'counterparty', 'sites', 'season', 'start', 'end', 'term', 'value', 'payment', 'service', 'insurance', 'liability'];
const SX_TEXT_MAX = 300;

/* ---- WHERE A DRAFT IS FILED (decision 3) ---- the linked request's stream → the stream this party was last filed in
   → the default drafts stream; each only where the person may file (canAccessFolder). '' = none they may use. */
const SX_DEFAULT_STREAM = 'corp';
function scratchStreamsOf(){
  const all = (typeof visibleFolders === 'function' ? (visibleFolders() || []) : []);
  return all.filter(f => f && f.id && (typeof canAccessFolder !== 'function' || canAccessFolder(f.id)));
}
function scratchStreamFor(o){
  const may = new Set(scratchStreamsOf().map(f => String(f.id)));
  const ok = id => (id && may.has(String(id))) ? String(id) : '';
  const r = o && o.req ? o.req : null;
  let last = '';
  try { last = (o && o.party && typeof draftStreamLastWith === 'function') ? (draftStreamLastWith(o.party) || '') : ''; } catch (_){ last = ''; }
  if (last && typeof last === 'object') last = last.id || last.folder || '';
  return ok(r && r.folder) || ok(last) || ok(SX_DEFAULT_STREAM) || '';
}

/* ---- THE KIND OF AGREEMENT, IN THEIR WORDS ("Snow clearing services agreement") ---- */
const SX_NOUN_RE = /\b(?:agreement|contract|nda|sla|msa|dpa|lease|licen[cs]e|avtal|kontrakt|överenskommelse)\b/i;
function scratchTitleOf(said){
  let t = String(said || '').split(/[,;.\n](?:\s|$)/)[0];
  t = t.replace(typeof SCRATCH_SAID_RE !== 'undefined' ? SCRATCH_SAID_RE : /$^/, ' ');
  t = t.replace(/^\s*(?:please\s+|can\s+you\s+|could\s+you\s+|i\s+need\s+|we\s+need\s+)*(?:draft|write|build|create|make|prepare|start|set\s+up|skriv|gör|ta\s+fram|upprätta|bygg)\s+(?:me\s+|us\s+)?(?:up\s+)?/i, '');
  t = t.split(/\s+(?:with|for|med|för|between)\s+/i)[0];
  t = t.replace(/^\s*(?:a|an|the|new|en|ett|ny|nytt)\s+/ig, '').replace(/\s+/g, ' ').trim();
  if (!t || !SX_NOUN_RE.test(t) || t.split(' ').length > 8) return '';
  return t.replace(/(^|\s)(\p{Ll})/gu, (m, p, ch) => p + ch.toUpperCase());
}
const SX_PERIOD_SAY = { day: 'sx_per_day', week: 'sx_per_week', month: 'sx_per_month', quarter: 'sx_per_quarter', season: 'sx_per_season', year: 'sx_per_year', total: 'sx_per_total' };
const SX_UNIT_SAY = { season: 'sx_unit_season', year: 'sx_unit_year', month: 'sx_unit_month', week: 'sx_unit_week', day: 'sx_unit_day', quarter: 'sx_unit_quarter' };

/* ---- WHAT THE WORDS SAY, WITHOUT A MODEL ---- every fact with the words it was read from (Q); nothing guessed but the
   start of a season said with no year, which is said as Jambo's suggestion (Q.start.sug) */
function scratchFreeFacts(said, o){
  const F = {}, Q = {};
  const s = String(said || '');
  const put = (k, v, q, extra) => { if (v == null || v === '' || F[k] != null) return; F[k] = v; if (q) Q[k] = Object.assign({ q: String(q).trim(), by: 'words' }, extra || {}); };
  put('title', scratchTitleOf(s), scratchTitleOf(s) ? (s.match(new RegExp(scratchTitleOf(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')) || [''])[0] : '');
  let who = '';
  try { who = typeof caDraftWith === 'function' ? caDraftWith(s) : ''; } catch (_){ who = ''; }
  if (!who && o && o.prefill && o.prefill.counterparty) who = String(o.prefill.counterparty).trim();
  if (who) put('counterparty', who, s.toLowerCase().includes(who.toLowerCase()) ? who : '');
  const free = typeof scratchWordsRead === 'function' ? scratchWordsRead(s) : {};
  let read = [];
  try { read = typeof draftWordsRead === 'function' ? (draftWordsRead(s) || []) : []; } catch (_){ read = []; }
  const R = k => read.find(f => f.k === k);
  if (free.sites) put('sites', free.sites.v, free.sites.q);
  if (free.window) put('season', free.window.v, free.window.q);
  const st = R('start');
  if (st && st.put && st.put.effDate) put('start', st.put.effDate, st.quote);
  if (free.seasons) put('term', { n: free.seasons.n, unit: 'season' }, free.seasons.q);
  const tm = R('term');
  if (tm && tm.put){ const n = Number(tm.put.termYears || tm.put.termMonths || tm.put.years || tm.put.months || 0);
    const unit = (tm.put.termYears || tm.put.years) ? 'year' : 'month';
    const nn = n || Number((/\d+/.exec(String(tm.quote || '')) || [])[0] || 0);
    if (nn) put('term', { n: nn, unit: /year|år/i.test(String(tm.quote || '')) ? 'year' : unit }, tm.quote); }
  /* a season's window with no year: its next first day, and the last day of its last season — Jambo's suggestion */
  if (free.window && !F.start && typeof todayISO === 'function'){
    const day = scratchWindowStart(free.window, todayISO());
    if (day){ F.start = day; Q.start = { q: free.window.q, by: 'words', sug: true };
      const end = scratchWindowEnd(free.window, day, (F.term && F.term.unit === 'season') ? F.term.n : 1);
      if (end && !F.end){ F.end = end; Q.end = { q: (free.seasons ? free.seasons.q + ' · ' : '') + free.window.q, by: 'words', sug: true }; } }
  }
  const val = R('value');
  if (val && val.put && Number(val.put.value) > 0){
    F.value = { amount: Number(val.put.value), cur: String(val.put.currency || '').toUpperCase(), period: free.period ? free.period.v : '' };
    Q.value = { q: free.period ? free.period.q : val.quote, by: 'words' };
  }
  const pay = R('pay');
  if (pay && pay.put && pay.put.payDays) put('payment', _sxT('sx_pay_days', { n: pay.put.payDays }), pay.quote);
  if (free.service) put('service', free.service.v, free.service.q);
  else { const rs = R('response'); if (rs) put('service', rs.say, rs.quote); }
  if (free.insurance) put('insurance', free.insurance.v, free.insurance.q);
  if (free.liability) put('liability', free.liability.v, free.liability.q);
  return { F, Q };
}

/* ---- MAY THIS PERSON BUILD? ---- the grant, read by the one reading (mayMakeNewPaper); the server is the wall */
function scratchMayBuild(){ try { return typeof mayMakeNewPaper === 'function' ? !!mayMakeNewPaper() : false; } catch (_){ return false; } }

/* ---- THE SHEET ---- */
function scratchSheetOpen(o){
  o = o || {};
  if (typeof canEdit === 'function' && !canEdit()){ if (typeof draftWallToast === 'function') draftWallToast(); else if (typeof toast === 'function') toast(_sxT('wz_viewers_no_create'), 'err'); return false; }
  const said = String(o.asked || o.said || '').trim().slice(0, (typeof DRAFT_SENTENCE_MAX === 'number') ? DRAFT_SENTENCE_MAX : 2000);
  const req = ((o.fromRequest && typeof intakeById === 'function') ? intakeById(o.fromRequest) : null) || o.req || null;
  const { F, Q } = scratchFreeFacts(said, o);
  _sx = { said, F, Q, why: o.why || 'asked', reqId: o.fromRequest || (req && req.id) || null, req,
    folder: '', built: null, saveErr: '', problem: null, busy: '', jb: 'idle', autoBuild: !!o.autoBuild, made: null };
  _sx.folder = scratchStreamFor({ req, party: F.counterparty });
  const page = { acts: ['sx-why', 'sx-cancel', 'sx-build'], beside: '#ig-dock',
    ...((typeof deskShellOn === 'function' && deskShellOn()) ? {} : { crumb: `${_sxT('nav_contracts')} › ${_sxT('na_title')}` }) };
  openModal(`<div id="sx-root" class="sx-root na-root na-one">
    <div class="na-head"><div><h3>${_sxE(_sxT('na_title'))}</h3></div>
      <button type="button" id="sx-x" class="na-x" aria-label="${_sxE(_sxT('act_cancel'))}" title="${_sxE(_sxT('act_cancel'))}">${typeof icon === 'function' ? icon('x', 'w-4 h-4') : '×'}</button></div>
    <div class="sx-body" id="sx-body">
      <p class="sx-lead" id="sx-lead">${scratchLeadHtml()}</p>
      ${said ? `<p class="sx-said"><span class="sx-said-k">${_sxE(_sxT('sx_you_said'))}</span> “${_sxE(said)}”</p>` : ''}
      <section class="sx-card" id="sx-card" aria-label="${_sxE(_sxT('sx_facts_h'))}">
        <div class="sx-card-h"><b>${_sxE(_sxT('sx_facts_h'))}</b><span class="sx-jb" id="sx-jb" aria-live="polite"></span></div>
        <div id="sx-rows"></div>
      </section>
      <section class="na-field na-file sx-file" id="sx-file"><div class="na-file-b"><span class="na-file-l">${_sxE(_sxT('na_filed_in'))}</span><div class="na-seg" id="sx-seg" role="group" aria-label="${_sxE(_sxT('na_filed_in'))}"></div></div></section>
      <div id="sx-out" aria-live="polite"></div>
    </div>
    <div class="na-foot"><span class="na-grow"></span><span class="na-why" id="sx-why" aria-live="polite"></span>
      <button data-dlg-cancel type="button" id="sx-cancel" class="ui-btn">${_sxE(_sxT('act_cancel'))}</button>
      <button type="button" id="sx-build" class="ui-btn ui-btn-primary">${_sxE(_sxT('sx_build'))}</button></div></div>`,
    { maxWidth: (typeof NA_FRAME_NARROW_W === 'number' ? NA_FRAME_NARROW_W : 960) + 'px', label: _sxT('na_title'), page,
      onBeforeClose: () => !(_sx && _sx.busy) });
  const root = document.getElementById('sx-root'); if (!root || typeof root.querySelector !== 'function') return true;
  scratchRowsPaint(); scratchSegPaint(); scratchLight();
  root.addEventListener('input', e => { const t = e.target; if (!t || !t.getAttribute) return; scratchTake(t); scratchLight(); });
  root.addEventListener('change', e => { const t = e.target; if (!t || !t.getAttribute) return; scratchTake(t); scratchLight(); if (t.getAttribute('data-sx-k') === 'value.period') scratchRowsPaint(); });
  root.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const seg = t.closest('[data-sx-stream]'); if (seg){ _sx.folder = seg.getAttribute('data-sx-stream'); scratchSegPaint(); scratchLight(); return; }
    if (t.closest('#sx-x') || t.closest('#sx-cancel')){ if (!_sx.busy) closeModal(); return; }
    if (t.closest('#sx-build')){ scratchBuildPress(); return; }
    const a = t.closest('[data-sx-act]'); if (!a) return;
    const k = a.getAttribute('data-sx-act');
    if (k === 'ours'){ closeModal(); if (typeof openNewAgreement === 'function') openNewAgreement({ asked: said, fromRequest: _sx.reqId, prefill: o.prefill || {}, notScratch: true }); return; }
    if (k === 'retry-save'){ scratchSave(); return; }
    if (k === 'retry-build'){ _sx.built = null; _sx.problem = null; scratchBuildPress(); return; }
    if (k === 'fix-period'){ scratchPeriodFix(a.getAttribute('data-sx-to')); return; }
    if (k === 'take-period'){ _sx.F.value.period = a.getAttribute('data-sx-to'); _sx.problem = null; scratchRowsPaint(); scratchAfterBuild(); return; }
    /* the ask names the right they lack (the grant), never "make me an Editor", which they already are */
    if (k === 'ask-admin'){ if (typeof stAskDirect === 'function') stAskDirect('me:role', _sxT('sx_ask_newpaper'), said); return; }
    if (k === 'send-request'){ const title = (_sx && _sx.F && _sx.F.title) || ''; closeModal(); if (typeof openIntakeForm === 'function') openIntakeForm({ title, need: said }); return; }
  });
  /* JAMBO READS WHAT THE WORDS LEFT (C): only boxes still empty, each answer with the words it was read from */
  if (said && typeof draftAiReady === 'function' && draftAiReady()) scratchJambo();
  else scratchJbSay(_sxT('na_jb_noai'));
  if (_sx.autoBuild) setTimeout(() => { if (_sx && !_sx.busy) scratchBuildPress(); }, 0);
  /* the page opens at its top: what Jambo decided (No paper of ours fits) and your words, then the card */
  return true;
}
function scratchLeadHtml(){
  if (!_sx) return '';
  const k = _sx.why === 'nofit' ? 'sx_lead_nofit' : _sx.why === 'chose' ? 'sx_lead_chose' : 'sx_lead_asked';
  return `${_sxE(_sxT(k))} <button type="button" class="ui-link" data-sx-act="ours">${_sxE(_sxT('sx_use_ours'))}</button>`;
}
function scratchJbSay(words, busy){
  const el = document.getElementById('sx-jb'); if (!el) return;
  el.innerHTML = busy && typeof busyHtml === 'function' ? busyHtml(words) : _sxE(words || '');
}
async function scratchJambo(){
  if (!_sx) return;
  const mine = _sx;
  mine.jb = 'busy'; scratchJbSay(_sxT('sx_jb_reading'), true);
  let out = null;
  try { out = await api('ai/scratch', 'POST', { do: 'facts', sentence: mine.said }, { quiet: true }); }
  catch (e){ if (_sx !== mine) return; mine.jb = 'fail'; scratchJbSay(_sxT('sx_jb_failed', { why: scratchWhy(e) })); return; }
  if (_sx !== mine) return;
  const f = (out && out.facts) || {}, F = mine.F, Q = mine.Q;
  const fill = (k, v, q) => { if (v == null || v === '' || (F[k] != null && F[k] !== '')) return 0; F[k] = v; Q[k] = { q, by: 'jambo' }; return 1; };
  let n = 0;
  for (const k of ['title', 'counterparty', 'sites', 'start', 'end', 'payment', 'service', 'insurance', 'liability']) if (f[k]) n += fill(k, String(f[k].v), f[k].q);
  if (f.season) n += fill('season', String(f.season.v), f.season.q);
  if (f.term && !F.term) n += fill('term', { n: f.term.n, unit: f.term.unit }, f.term.q);
  if (f.value && !F.value) n += fill('value', { amount: f.value.amount, cur: f.value.cur, period: f.value.period || '' }, f.value.q);
  /* the period the words name, where the free reading found the amount but not what it is for */
  if (f.value && F.value && !F.value.period && f.value.period && Number(f.value.amount) === Number(F.value.amount)){ F.value.period = f.value.period; Q.value = { q: f.value.q, by: 'jambo' }; n++; }
  mine.jb = 'done';
  scratchJbSay(n ? _sxT('sx_jb_read_n', { n }) : _sxT('sx_jb_read_none'));
  scratchRowsPaint(); scratchLight();
}
/* A FAILURE IS SAID IN PLAIN WORDS (found running the snow sentence, 3 Dec 2026: the card printed the provider's raw
   JSON): a wall's own sentence (grant, period, empty) is ours and readable; anything from the engine reads through the
   chat's one reader of why Jambo could not answer (aiFailWhy), never the provider's words */
function scratchWhy(e){
  if (!e) return '';
  if (e.kind === 'grant') return _sxT('sx_wall');
  if (e.kind === 'period') return _sxT('sx_period_owed');
  if (e.kind === 'empty' && e.message) return String(e.message);
  if (e.network) return String(e.message || '');
  if (typeof aiFailWhy === 'function') return aiFailWhy(e, !e.kind && !e.status);
  return '';
}
/* one row of the card: the label, the box(es), the words it was read from (or "not said: Jambo writes a blank") */
function scratchRowHtml(k){
  const F = _sx.F, q = _sx.Q[k];
  const L = _sxT('sx_k_' + k);
  const box = (key, val, type, ph, need) => `<input class="sx-in" data-sx-k="${key}" type="${type || 'text'}" value="${_sxE(val == null ? '' : val)}" placeholder="${_sxE(ph || '')}" maxlength="${SX_TEXT_MAX}"${need ? ' data-need="1"' : ''} aria-label="${_sxE(L)}">`;
  let v = '';
  if (k === 'term'){
    const t = F.term || {};
    v = `<input class="sx-in sx-num" data-sx-k="term.n" type="number" min="1" max="99" value="${_sxE(t.n || '')}" placeholder="${_sxE(_sxT('sx_ph_term'))}" aria-label="${_sxE(L)}">`
      + `<select class="sx-in sx-sel" data-sx-k="term.unit" aria-label="${_sxE(L)}">${SX_TERM_UNITS.map(u => `<option value="${u}"${(t.unit || 'year') === u ? ' selected' : ''}>${_sxE(_sxT(SX_UNIT_SAY[u]))}</option>`).join('')}</select>`;
  } else if (k === 'value'){
    const val = F.value || {};
    const owed = Number(val.amount) > 0 && !val.period;
    v = `<input class="sx-in sx-cur" data-sx-k="value.cur" type="text" maxlength="3" value="${_sxE(val.cur || (typeof jxCurrency === 'function' ? jxCurrency() : ''))}" placeholder="${_sxE(_sxT('sx_ph_cur'))}" aria-label="${_sxE(_sxT('sx_k_cur'))}">`
      + `<input class="sx-in sx-amt" data-sx-k="value.amount" type="text" inputmode="decimal" value="${_sxE(val.amount ? String(val.amount) : '')}" placeholder="${_sxE(_sxT('sx_ph_value'))}" aria-label="${_sxE(L)}">`
      + `<select class="sx-in sx-sel${owed ? ' need-empty' : ''}" data-sx-k="value.period" data-need="1" aria-label="${_sxE(_sxT('sx_k_period'))}"><option value="">${_sxE(_sxT('sx_period_pick'))}</option>${SX_PERIODS.map(p => `<option value="${p}"${val.period === p ? ' selected' : ''}>${_sxE(_sxT(SX_PERIOD_SAY[p]))}</option>`).join('')}</select>`;
  } else if (k === 'start' || k === 'end'){
    v = box(k, F[k] || '', 'date', '', false);
  } else v = box(k, F[k] || '', 'text', _sxT('sx_ph_' + k), k === 'title');
  const src = q && q.q
    ? `<span class="sx-q${q.by === 'jambo' ? ' is-jb' : ''}">${_sxE(_sxT(q.sug ? 'sx_q_sug' : q.by === 'jambo' ? 'sx_q_jambo' : 'sx_q_words'))} “${_sxE(q.q)}”</span>`
    : `<span class="sx-q is-none">${_sxE(_sxT(k === 'title' ? 'sx_q_title_none' : 'sx_q_none'))}</span>`;
  const owe = k === 'value' && F.value && Number(F.value.amount) > 0 && !F.value.period ? `<span class="sx-owe">${_sxE(_sxT('sx_period_owed'))}</span>` : '';
  return `<div class="sx-row" data-sx-row="${k}"><span class="sx-k">${_sxE(L)}</span><span class="sx-v">${v}</span>${src}${owe}</div>`;
}
function scratchRowsPaint(){
  const host = document.getElementById('sx-rows'); if (!host || !_sx) return;
  /* a box being typed in keeps its place: only rows not under the hand are drawn again */
  const act = document.activeElement, keepK = act && act.getAttribute && act.closest && act.closest('#sx-rows') ? act.getAttribute('data-sx-k') : null;
  host.innerHTML = SX_ROWS.map(scratchRowHtml).join('');
  if (keepK){ const el = host.querySelector(`[data-sx-k="${keepK}"]`); if (el && typeof el.focus === 'function') try { el.focus({ preventScroll: true }); } catch (_){} }
  if (typeof needMark === 'function') try { needMark(host); } catch (_){}
}
function scratchSegPaint(){
  const seg = document.getElementById('sx-seg'); if (!seg || !_sx) return;
  const list = scratchStreamsOf();
  seg.innerHTML = list.map(f => `<button type="button" class="na-seg-b" data-sx-stream="${_sxE(f.id)}" aria-pressed="${String(f.id) === String(_sx.folder)}">${_sxE(f.name || f.id)}</button>`).join('')
    || `<span class="na-hint">${_sxE(_sxT('sx_no_stream'))}</span>`;
}
/* a box typed in writes its fact (the card is the facts the build reads) */
function scratchTake(t){
  const k = t.getAttribute('data-sx-k'); if (!k || !_sx) return;
  const F = _sx.F, v = String(t.value || '').trim().slice(0, SX_TEXT_MAX);
  if (k === 'term.n' || k === 'term.unit'){ F.term = F.term || { n: 0, unit: 'year' };
    if (k === 'term.n') F.term.n = Math.max(0, Math.min(99, Math.round(Number(v) || 0))); else F.term.unit = v || 'year'; return; }
  if (k.startsWith('value.')){ F.value = F.value || { amount: 0, cur: '', period: '' };
    if (k === 'value.amount') F.value.amount = (typeof scratchNum === 'function' ? scratchNum(v) : Number(v)) || 0;
    else if (k === 'value.cur') F.value.cur = v.toUpperCase();
    else F.value.period = SX_PERIODS.includes(v) ? v : '';
    return; }
  F[k] = v;
}
/* why Build cannot be pressed now ('' = it can) */
function scratchBlockOf(){
  if (!_sx) return 'x';
  if (!scratchMayBuild()) return _sxT('sx_why_grant');
  if (_sx.busy) return _sxT(_sx.busy);
  if (!String(_sx.F.title || '').trim()) return _sxT('sx_why_title');
  /* THE VALUE'S PERIOD IS ASKED FIRST (decision 2, G) */
  if (_sx.F.value && Number(_sx.F.value.amount) > 0 && !_sx.F.value.period) return _sxT('sx_why_period');
  if (!_sx.folder) return _sxT('na_stream_first');
  if (!(typeof draftAiReady === 'function' && draftAiReady())) return _sxT('sx_why_noai');
  return '';
}
function scratchLight(){
  const b = document.getElementById('sx-build'), w = document.getElementById('sx-why');
  const why = scratchBlockOf();
  if (b && !_sx.busy){ b.disabled = !!why; b.title = why || ''; b.textContent = _sxT(_sx.built && _sx.saveErr ? 'sx_retry_save' : 'sx_build'); }
  if (w) w.textContent = why ? String(why).replace(/\.\s*$/, '') : '';
  /* the rule's way forward, on the same screen (Ask an admin · Send as a request) */
  const lead = document.getElementById('sx-lead'), root = document.getElementById('sx-root');
  if (lead && root && !scratchMayBuild() && !root.querySelector('.sx-wall'))
    lead.insertAdjacentHTML('afterend', `<p class="sx-wall">${_sxE(_sxT('sx_wall'))} <button type="button" class="ui-link" data-sx-act="ask-admin">${_sxE(_sxT('ls_ask_admin'))}</button> · <button type="button" class="ui-link" data-sx-act="send-request">${_sxE(_sxT('sx_send_request'))}</button></p>`);
}
function scratchOut(html){ const out = document.getElementById('sx-out'); if (!out) return; out.querySelectorAll('.sx-said-out').forEach(x => x.remove()); if (html) out.insertAdjacentHTML('beforeend', `<div class="sx-said-out">${html}</div>`); }
function scratchBusy(key){
  if (!_sx) return;
  _sx.busy = key || '';
  const b = document.getElementById('sx-build');
  if (b){ b.disabled = true; if (key && typeof busySet === 'function') busySet(b, _sxT(key)); }
  if (!key) scratchLight();
}

/* ---- WHAT THE LIBRARY AND THE PLAYBOOK OFFER THE BUILD (sources, in that order: library, playbook, Jambo) ---- */
function scratchSources(){
  let lib = [];
  try { lib = (typeof clauseLibrary === 'function' ? (clauseLibrary() || []) : []).map(e => ({ id: String(e.id || ''), category: String(e.category || ''), name: String(e.name || ''), text: String(e.preferred || '') }))
    .filter(e => e.id && e.text); } catch (_){ lib = []; }
  let std = [];
  try {
    const R = typeof resolvePlaybook === 'function' ? resolvePlaybook('_default') : null;
    std = ((R && R.positions) || []).map(p => `${p.category}: ${p.pos}${p.note ? ' — ' + p.note : ''}`)
      .concat(((R && R.ranges) || []).map(r => `${r.label} ${r.op} ${r.value}${r.note ? ' — ' + r.note : ''}`));
  } catch (_){ std = []; }
  return { library: lib.slice(0, 40), playbook: std.slice(0, 40) };
}
function scratchFactsBody(){
  const F = _sx.F;
  return { title: F.title, counterparty: F.counterparty, ours: (typeof FIRST_PARTY === 'string' ? FIRST_PARTY : ''), sites: F.sites,
    start: F.start, end: F.end, payment: F.payment, service: F.service, insurance: F.insurance, liability: F.liability,
    extra: F.season ? _sxT('sx_extra_season', { w: F.season }) : '',
    term: F.term && F.term.n ? F.term : null, value: F.value && Number(F.value.amount) > 0 ? F.value : null };
}

/* ---- BUILD (D): every section at once ---- */
async function scratchBuildPress(){
  if (!_sx || _sx.busy) return;
  if (_sx.built && _sx.saveErr){ return scratchSave(); }
  const why = scratchBlockOf(); if (why){ if (typeof toast === 'function') toast(why, 'warn'); scratchLight(); return; }
  const mine = _sx;
  scratchOut(''); scratchBusy('sx_writing');
  let out = null, err = null;
  try { out = await api('ai/scratch', 'POST', Object.assign({ do: 'build', sentence: mine.said, facts: scratchFactsBody() }, scratchSources()), { quiet: true }); }
  catch (e){ err = e; }
  if (_sx !== mine) return;
  scratchBusy('');
  if (err || !out || !Array.isArray(out.sections) || !out.sections.length){
    /* nothing was saved, and that is said, with the way forward */
    scratchOut(`<p class="sx-err">${_sxE(_sxT('sx_build_failed', { why: scratchWhy(err) }))} <button type="button" class="ui-link" data-sx-act="retry-build">${_sxE(_sxT('sx_try_again'))}</button></p>`);
    return;
  }
  mine.built = { title: String(out.title || mine.F.title || ''), roles: Array.isArray(out.roles) ? out.roles : [], sections: out.sections.map(s => ({ ...s, paras: (s.paras || []).slice() })),
    points: Array.isArray(out.points) ? out.points.slice() : [], problems: Array.isArray(out.problems) ? out.problems : [] };
  scratchAfterBuild();
}
/* the checks a built draft must pass before it is saved: the eight sections, and the price for the value's period */
function scratchAfterBuild(){
  const d = _sx && _sx.built; if (!d) return;
  const missing = typeof scratchMustMissing === 'function' ? scratchMustMissing(d.sections) : [];
  if (missing.length){
    const names = missing.map(k => { const m = (SCRATCH_MUST || []).find(x => x.k === k); return m ? m[(typeof langId === 'function' && langId() === 'sv') ? 'sv' : 'en'] : k; });
    scratchOut(`<p class="sx-err">${_sxE(_sxT('sx_must_missing', { list: names.join(', ') }))} <button type="button" class="ui-link" data-sx-act="retry-build">${_sxE(_sxT('sx_try_again'))}</button></p>`);
    return;
  }
  const v = _sx.F.value;
  if (v && Number(v.amount) > 0 && v.period){
    const text = d.sections.filter(s => scratchCovers(s).includes('price')).map(s => s.paras.join('\n')).join('\n');
    const chk = scratchPriceCheck(text, v);
    if (!chk.ok){
      _sx.problem = chk;
      const amt = (v.cur ? v.cur + ' ' : '') + Number(v.amount).toLocaleString((typeof langLocale === 'function' && langLocale()) || undefined);
      const found = chk.found && SX_PERIOD_SAY[chk.found] ? _sxT(SX_PERIOD_SAY[chk.found]) : '';
      scratchOut(`<div class="sx-block" role="alert"><p><b>${_sxE(_sxT('sx_period_clash_h'))}</b> ${_sxE(found ? _sxT('sx_period_clash', { amt, want: _sxT(SX_PERIOD_SAY[v.period]), found }) : _sxT('sx_period_unsaid', { amt, want: _sxT(SX_PERIOD_SAY[v.period]) }))}</p>
        <p class="sx-block-acts"><button type="button" class="ui-btn ui-btn-primary" data-sx-act="fix-period" data-sx-to="${_sxE(v.period)}">${_sxE(_sxT('sx_period_fix', { want: _sxT(SX_PERIOD_SAY[v.period]) }))}</button>${found ? ` <button type="button" class="ui-btn" data-sx-act="take-period" data-sx-to="${_sxE(chk.found)}">${_sxE(_sxT('sx_period_take', { found }))}</button>` : ''}</p></div>`);
      return;
    }
  }
  _sx.problem = null;
  /* a party word that is not one of the two names is no silent patch: it is an open point, said */
  (d.problems || []).filter(p => p && p.k === 'roles').forEach(p => d.points.push(_sxT('sx_point_roles', { words: (p.words || []).join(', ') })));
  d.problems = [];
  scratchSave();
}
/* the price section written again for the value's period (G's loop): checked again on arrival */
async function scratchPeriodFix(){
  const d = _sx && _sx.built; if (!d || _sx.busy) return;
  const at = d.sections.findIndex(s => scratchCovers(s).includes('price')); if (at < 0) return;
  const mine = _sx, sec = d.sections[at];
  scratchBusy('sx_writing_price');
  let out = null, err = null;
  try { out = await api('ai/scratch', 'POST', { do: 'steer', how: 'period', sentence: mine.said, facts: scratchFactsBody(), roles: { ours: d.roles[0] || '', theirs: d.roles[1] || '' },
    section: { heading: sec.heading, text: sec.paras.join('\n\n'), covers: sec.covers } }, { quiet: true }); }
  catch (e){ err = e; }
  if (_sx !== mine) return;
  scratchBusy('');
  if (err || !out || !Array.isArray(out.paragraphs) || !out.paragraphs.length){ scratchOut(`<p class="sx-err">${_sxE(_sxT('sx_build_failed', { why: scratchWhy(err) }))}</p>`); return; }
  d.sections[at] = { ...sec, src: 'ai', paras: out.paragraphs.slice() };
  scratchAfterBuild();
}

/* ---- THE WORDING: the title, every section numbered, every [blank] an amber space on the paper ---- */
const SX_BLANK_RE = /\[([^\[\]\n]{2,90})\]/g;
function scratchBodyHtml(d){
  let n = 0;
  const para = p => _sxE(p).replace(SX_BLANK_RE, (m, w) => `<span class="hati-field" data-field-key="own_${++n}">[${w}]</span>`);
  const html = `<h1>${_sxE(d.title)}</h1>` + d.sections.map((s, i) => `<h2>${i + 1}. ${_sxE(s.heading)}</h2>` + s.paras.map(p => `<p>${para(p)}</p>`).join('')).join('');
  const st = typeof clauseStampIds === 'function' ? clauseStampIds(html) : { html };
  return st.html;
}
/* what the record's value is: the whole deal's, only where the term is counted in the value's own period */
function scratchRecordValue(F){
  const v = F.value; if (!v || !(Number(v.amount) > 0)) return 0;
  return typeof scratchTotalOf === 'function' ? scratchTotalOf(v.amount, v.period, F.term) : 0;
}
/* ---- SAVE (E): a real draft, a new number, the right stream, the request linked, the facts kept ---- */
async function scratchSave(){
  const S = _sx, d = S && S.built; if (!d || S.busy) return;
  /* the stream asked again at the press: a stream the person may not file in is never used */
  if (!S.folder || !scratchStreamsOf().some(f => String(f.id) === String(S.folder))){ scratchLight(); return; }
  scratchBusy('sx_saving');
  const u = typeof currentUser === 'function' ? currentUser() : null;
  const F = S.F;
  let c = S.made;
  if (!c){
    const body = scratchBodyHtml(d);
    const segs = typeof clauseSegment === 'function' ? clauseSegment(body).filter(x => x && x.clauseId) : [];
    c = { id: nextId(), name: d.title + (F.counterparty ? ' — ' + F.counterparty : ''), counterparty: String(F.counterparty || ''),
      value: scratchRecordValue(F), status: 'Draft', template: null, source: 'scratch', folder: S.folder, valueType: 'estimated',
      lastAction: todayStr(), hash: null, signedAt: null, signatory: (u && u.name) || 'Authorized signatory', compliance: { iprs: false, pki: false },
      comments: [], fields: {}, scan: null, expiry: /^\d{4}-\d{2}-\d{2}$/.test(String(F.end || '')) ? F.end : null,
      redlineText: body, format: (typeof RICH_FORMAT === 'string' ? RICH_FORMAT : 'rich'), versions: [],
      audit: [{ at: nowISO(), user: (u && u.name) || 'System', action: 'Created', detail: `Written from nothing by Jambo, every section at once, from: “${S.said.slice(0, 300)}”` }],
      signatures: [], numbering: 'live',
      /* THE FACTS ARE KEPT (E), and each section's source and state (F) — the Draft tab reads them; never travels */
      scratch: { at: nowISO(), sentence: S.said, facts: JSON.parse(JSON.stringify(F)), quotes: JSON.parse(JSON.stringify(S.Q)), roles: d.roles.slice(0, 2),
        sections: d.sections.map((s, i) => ({ id: (segs[i] && segs[i].clauseId) || '', heading: s.heading, src: s.src === 'lib' || s.src === 'std' ? s.src : 'ai',
          lib: s.libName || '', covers: Array.isArray(s.covers) ? s.covers : [], ok: false })),
        points: d.points.slice(0, 12) } };
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(F.start || ''))) c.fields.effDate = F.start;
    if (F.value && F.value.cur && /^[A-Z]{3}$/.test(F.value.cur)) c.metadata = { currency: F.value.cur, confidence: { currency: 'high' } };
    if (F.payment) c.fields.paymentTerms = String(F.payment);
    if (typeof captureVersion === 'function') captureVersion(c, 'Written from nothing', (u && u.name) || 'System');
    c._loaded = true; c._light = false; c._v = 0;
    if (typeof contractOwnerStamp === 'function') contractOwnerStamp(c);
    S.made = c;
  }
  if (!state.contracts.some(x => x && x.id === c.id)) state.contracts.unshift(c);
  /* THE REQUEST IS LINKED (A2): held now, claimed when the contract arrives (contractArrived → intakeClaimDraft) */
  if (S.reqId && typeof intakeHoldDraft === 'function') intakeHoldDraft(S.reqId);
  let res = { ok: true };
  try { res = typeof saveDecision === 'function' ? await saveDecision(c) : (persist(c), { ok: true }); }
  catch (e){ res = { ok: false, refused: (e && e.message) || '' }; }
  if (_sx !== S) return;
  if (!res || !res.ok){
    /* A SAVE THAT FAILS KEEPS THE DRAFT HERE (E): taken off the list again, the text kept on this sheet, Retry */
    state.contracts = state.contracts.filter(x => x !== c);
    if (S.reqId && typeof intakeHoldDraft === 'function') intakeHoldDraft(null);
    S.saveErr = (res && typeof res.refused === 'string' && res.refused) || _sxT('sx_save_failed_plain');
    scratchBusy('');
    scratchOut(`<div class="sx-block" role="alert"><p><b>${_sxE(_sxT('sx_save_failed_h'))}</b> ${_sxE(S.saveErr)}</p><p class="sx-block-acts"><button type="button" class="ui-btn ui-btn-primary" data-sx-act="retry-save">${_sxE(_sxT('sx_retry_save'))}</button></p>
      <details class="sx-kept"><summary>${_sxE(_sxT('sx_kept_text', { n: d.sections.length }))}</summary>${d.sections.map((s, i) => `<p><b>${i + 1}. ${_sxE(s.heading)}</b><br>${_sxE(s.paras.join(' '))}</p>`).join('')}</details></div>`);
    return;
  }
  S.saveErr = '';
  /* LANDS ON THE DRAFT: the paper in the middle, its Draft tab beside it */
  S.busy = '';
  _sx = null;
  closeModal();
  if (typeof pdLandOnDossier === 'function') pdLandOnDossier(true);
  if (typeof roomOpenOnTerms === 'function') roomOpenOnTerms(c.id);
  state.activeId = c.id; state.selId = c.id;
  if (typeof contractArrived === 'function') contractArrived(c);
  if (typeof toast === 'function') toast(_sxT('sx_made', { name: c.name, ref: c.id }), 'ok');
  if (typeof setView === 'function') setView('workspace');
  setTimeout(() => { try { if (typeof pdSetTab === 'function') pdSetTab('draft'); if (typeof renderIntelDock === 'function') renderIntelDock(); } catch (_){} }, 0);
}

/* ============================================================ THE DRAFT TAB (F) */
const SX_SRC_SAY = { lib: 'sx_src_lib', std: 'sx_src_std', ai: 'sx_src_ai' };
const SX_SRC_TONE = { lib: 'steel', std: 'violet', ai: 'green' };
const SX_STEERS = ['firmer', 'shorter', 'mutual'];
const _sxSteer = { busy: '', note: '', undo: null, say: null };   // one press at a time, and its Undo
function scratchDraftTabOn(c){
  if (!c || c.source !== 'scratch' || !c.scratch) return false;
  try { if (typeof negoWordingFrozen === 'function' && negoWordingFrozen(c)) return false; } catch (_){ return false; }
  return true;
}
/* the section's wording as it stands now: our own change still on the table, else the paper's (read RAW, never negoInit) */
function scratchSectionNow(c, id){
  const mineCh = (Array.isArray(c.changes) ? c.changes : []).filter(x => x && x.clauseId === id && x.status === 'pending' && x.authorSide === 'owner' && !x.withdrawn).pop();
  if (mineCh && mineCh.bodyHtml != null) return { text: typeof richToText === 'function' ? richToText(mineCh.bodyHtml) : String(mineCh.newText || ''), ch: mineCh };
  const cl = typeof clauseSegmentFind === 'function' ? clauseSegmentFind(String(c.redlineText || ''), id) : null;
  if (!cl) return null;
  /* the segment's text is its BODY alone (its heading is held apart, clauseSegment), so nothing is cut from it: a
     paragraph that opens "4.1 The Contractor shall…" is wording */
  return { text: String(cl.text || '').trim(), ch: null };
}
function scratchMayWrite(c){
  try { if (typeof mayActOn === 'function' && !mayActOn(c)) return false; } catch (_){ return false; }
  if (typeof canEdit === 'function' && !canEdit()) return false;
  return scratchMayBuild();
}
function scratchDraftTabHtml(c){
  if (!scratchDraftTabOn(c)) return `<p class="sx-tab-none">${_sxE(_sxT('sx_tab_none'))}</p>`;
  const S = c.scratch, may = scratchMayWrite(c);
  let blanks = [];
  try { blanks = (typeof ownBlanksRead === 'function' ? ownBlanksRead(c) : []).filter(b => !String(b.value || '').trim()); } catch (_){ blanks = []; }
  const pts = (Array.isArray(S.points) ? S.points : []);
  const openN = blanks.length + pts.length;
  const okN = S.sections.filter(x => x.ok).length;
  const head = `<div class="sx-tab-h"><b>${_sxE(_sxT('sx_tab_h'))}</b><span class="sx-tab-sub">${_sxE(_sxT('sx_tab_sub', { n: S.sections.length, ok: okN }))}</span></div>`;
  const open = `<section class="sx-tab-sec"><div class="sx-tab-k">${_sxE(_sxT('sx_open_h', { n: openN }))}</div>${openN ? `<ul class="sx-open">${
    blanks.map(b => `<li><button type="button" class="sx-open-b" data-sx-fill="${_sxE(b.key)}"><span class="sx-amber">${_sxE(String(b.ph || '').replace(/^\[|\]$/g, '') || b.label || '')}</span>${b.label && b.label !== String(b.ph || '').replace(/^\[|\]$/g, '') ? `<span class="sx-open-l">${_sxE(b.label)}</span>` : ''}</button></li>`).join('')
  }${pts.map(p => `<li class="sx-open-p">${_sxE(p)}</li>`).join('')}</ul>` : `<p class="sx-tab-none">${_sxE(_sxT('sx_open_none'))}</p>`}</section>`;
  const rows = S.sections.map((s, i) => {
    const now = s.id ? scratchSectionNow(c, s.id) : null;
    const busy = _sxSteer.busy && _sxSteer.busy.startsWith(s.id + ':');
    const undo = _sxSteer.undo && _sxSteer.undo.sec === s.id && _sxSteer.undo.cid === c.id;
    const acts = may && now ? `<div class="sx-acts">${s.ok ? `<span class="sx-ok">${_sxE(_sxT('sx_accepted'))}</span>` : `<button type="button" class="ui-btn ui-btn-sm" data-sx-acc="${_sxE(s.id)}">${_sxE(_sxT('sx_accept'))}</button>`}${
      SX_STEERS.map(h => `<button type="button" class="ui-btn ui-btn-sm" data-sx-steer="${h}" data-sx-sec="${_sxE(s.id)}"${_sxSteer.busy ? ' disabled' : ''}>${_sxE(_sxT('sx_steer_' + h))}</button>`).join('')
    }<button type="button" class="ui-btn ui-btn-sm" data-sx-note-open="${_sxE(s.id)}"${_sxSteer.busy ? ' disabled' : ''}>${_sxE(_sxT('sx_steer_note'))}</button></div>`
      : (!may ? '' : `<span class="sx-q is-none">${_sxE(_sxT('sx_sec_gone'))}</span>`);
    const noteBox = _sxSteer.note === s.id ? `<div class="sx-note"><textarea class="sx-in sx-note-in" id="sx-note-in" rows="2" maxlength="600" placeholder="${_sxE(_sxT('sx_note_ph'))}"></textarea><button type="button" class="ui-btn ui-btn-sm ui-btn-primary" data-sx-steer="note" data-sx-sec="${_sxE(s.id)}">${_sxE(_sxT('sx_note_go'))}</button></div>` : '';
    const say = busy ? `<p class="sx-q">${typeof busyHtml === 'function' ? busyHtml(_sxT('sx_rewriting')) : _sxE(_sxT('sx_rewriting'))}</p>`
      : undo ? `<p class="sx-q is-done">${_sxE(_sxT('sx_rewritten'))} <button type="button" class="ui-link" data-sx-undo="${_sxE(s.id)}">${_sxE(_sxT('act_undo'))}</button></p>`
      : (_sxSteer.say && _sxSteer.say.sec === s.id ? `<p class="sx-q is-err">${_sxE(_sxSteer.say.words)}</p>` : '');
    const tone = SX_SRC_TONE[s.src] || 'green';
    return `<li class="sx-sec${s.ok ? ' is-ok' : ''}" data-sx-sec-row="${_sxE(s.id)}"><div class="sx-sec-h"><button type="button" class="sx-sec-go" data-sx-go="${_sxE(s.id)}"><span class="sx-sec-n">§${i + 1}</span> ${_sxE(s.heading)}</button>
      <span class="sx-badge is-${tone}" title="${_sxE(s.lib || '')}">${_sxE(_sxT(SX_SRC_SAY[s.src] || 'sx_src_ai'))}</span></div>${say}${acts}${noteBox}</li>`;
  }).join('');
  const tpl = may ? `<div class="sx-tab-foot"><button type="button" class="ui-btn" data-sx-tpl>${_sxE(_sxT('lib_save_as_template'))}</button><span class="na-hint">${_sxE(_sxT('sx_tpl_hint'))}</span></div>` : '';
  return `<div class="sx-tab" data-sx-tab="${_sxE(c.id)}">${head}${open}<section class="sx-tab-sec"><div class="sx-tab-k">${_sxE(_sxT('sx_secs_h'))}</div><ol class="sx-secs">${rows}</ol></section>${tpl}</div>`;
}
function scratchTabRepaint(){
  try { if (typeof pdPaint === 'function') pdPaint(); else if (typeof renderIntelDock === 'function') renderIntelDock(); } catch (_){}
}
/* one section rewritten (F): Jambo's words filed as OUR change through the one funnel, Undo on the same row */
async function scratchSteer(c, secId, how, note){
  if (!c || !scratchDraftTabOn(c) || !scratchMayWrite(c) || _sxSteer.busy) return;
  const S = c.scratch, sec = S.sections.find(x => x.id === secId); if (!sec) return;
  const now = scratchSectionNow(c, secId); if (!now) return;
  _sxSteer.busy = secId + ':' + how; _sxSteer.say = null; _sxSteer.note = ''; scratchTabRepaint();
  let out = null, err = null;
  try { out = await api('ai/scratch', 'POST', { do: 'steer', how, note: note || '', sentence: S.sentence || '', facts: S.facts || {},
    roles: { ours: (S.roles || [])[0] || '', theirs: (S.roles || [])[1] || '' }, section: { heading: sec.heading, text: now.text, covers: sec.covers } }, { quiet: true }); }
  catch (e){ err = e; }
  _sxSteer.busy = '';
  if (err || !out || !Array.isArray(out.paragraphs) || !out.paragraphs.length){
    _sxSteer.say = { sec: secId, words: _sxT('sx_steer_failed', { why: scratchWhy(err) }) }; scratchTabRepaint(); return; }
  /* THE VALUE'S PERIOD HOLDS HERE TOO (G): a rewritten price that states another period is not filed */
  const v = S.facts && S.facts.value;
  if ((sec.covers || []).includes('price') && v && Number(v.amount) > 0 && v.period && typeof scratchPriceCheck === 'function'){
    const chk = scratchPriceCheck(out.paragraphs.join('\n'), v);
    if (!chk.ok){ _sxSteer.say = { sec: secId, words: _sxT('sx_steer_period', { want: _sxT(SX_PERIOD_SAY[v.period]) }) }; scratchTabRepaint(); return; }
  }
  let n = 0;
  const html = out.paragraphs.map(p => `<p>${_sxE(p).replace(SX_BLANK_RE, (m, w) => `<span class="hati-field">[${w}]</span>`)}</p>`).join('');
  const was = now.ch ? now.ch.id : null;
  let ch = null;
  try { ch = typeof negoEditClause === 'function' ? await negoEditClause(c, secId, html, { side: 'owner', note: _sxT('sx_steer_why_' + how) }) : null; } catch (e){ err = e; }
  if (!ch){ _sxSteer.say = { sec: secId, words: scratchWhy(err) || (typeof negoRefusalSay === 'function' ? (negoRefusalSay(_sxT('ce_nothing_changed')) || {}).said : '') || _sxT('ce_nothing_changed') }; scratchTabRepaint(); return; }
  n++;
  sec.ok = false;
  _sxSteer.undo = { cid: c.id, sec: secId, ch: ch.id, was };
  if (typeof persist === 'function') persist(c);
  if (typeof toast === 'function') toast(_sxT('sx_steer_done', { what: sec.heading }), 'ok');
  if (typeof igPaintPaper === 'function') try { igPaintPaper(); } catch (_){}
  scratchTabRepaint();
  return n;
}
function scratchUndo(c, secId){
  const u = _sxSteer.undo; if (!u || u.cid !== c.id || u.sec !== secId) return;
  _sxSteer.undo = null;
  try { if (typeof negoRetractDraft === 'function') negoRetractDraft(c, u.ch); } catch (_){}
  if (typeof persist === 'function') persist(c);
  if (typeof igPaintPaper === 'function') try { igPaintPaper(); } catch (_){}
  scratchTabRepaint();
}
function scratchAccept(c, secId){
  if (!scratchMayWrite(c)) return;
  const sec = c.scratch.sections.find(x => x.id === secId); if (!sec) return;
  sec.ok = true;
  if (typeof logAudit === 'function') logAudit(c, 'Edited', `Section “${sec.heading}” accepted as written`);
  if (typeof persist === 'function') persist(c);
  scratchTabRepaint();
}

/* ---- SAVE AS TEMPLATE (I): the deal's facts become blanks, then the existing Save-as-template door ---- */
function scratchTemplateBody(c){
  const F = (c.scratch && c.scratch.facts) || {};
  let html = String(c.redlineText || '');
  /* each own blank becomes the bracketed words it holds, so the template's blank finder reads it */
  html = html.replace(/<span[^>]*class="hati-field(?:-done)?"[^>]*>([\s\S]*?)<\/span>/g, (m, t) => /^\[.*\]$/.test(t.trim()) ? t.trim() : '[' + t.trim() + ']');
  const swap = (val, label) => { const v = String(val == null ? '' : val).trim(); if (v.length < 3) return;
    const re = new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+'), 'g'); html = html.replace(re, '[' + label + ']'); };
  swap(F.counterparty, _sxT('sx_k_counterparty'));
  swap(F.sites, _sxT('sx_k_sites'));
  if (F.value && Number(F.value.amount) > 0){
    const a = Number(F.value.amount);
    const forms = [String(a), a.toLocaleString('en-US'), a.toLocaleString('en-US').replace(/,/g, ' '), a.toLocaleString('sv-SE')];
    forms.forEach(f => swap(f, _sxT('sx_k_value')));
  }
  if (F.payment) swap(F.payment, _sxT('sx_k_payment'));
  return html;
}
function scratchSaveAsTemplate(c){
  if (!c || !scratchMayWrite(c) || typeof saveContractAsTemplate !== 'function') return false;
  const body = scratchTemplateBody(c);
  saveContractAsTemplate(c, { body, name: String((c.scratch && c.scratch.facts && c.scratch.facts.title) || c.name), blanks: true });
  return true;
}

/* ---- PRESSES ON THE DRAFT TAB (delegated, bound once) ---- */
if (typeof document !== 'undefined' && !document._sxWired){
  document._sxWired = true;
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const tab = t.closest('[data-sx-tab]'); if (!tab) return;
    const c = typeof getContract === 'function' ? getContract(tab.getAttribute('data-sx-tab')) : null; if (!c) return;
    const g = (sel, at) => { const el = t.closest(sel); return el ? el.getAttribute(at) : null; };
    let k;
    if ((k = g('[data-sx-go]', 'data-sx-go'))){ if (typeof igPaperGoClause === 'function') igPaperGoClause(k); else if (typeof rlJumpToClause === 'function') rlJumpToClause(k); return; }
    if ((k = g('[data-sx-fill]', 'data-sx-fill'))){ if (typeof pdFillGo === 'function') pdFillGo(c.id, k); return; }
    if ((k = g('[data-sx-acc]', 'data-sx-acc'))){ scratchAccept(c, k); return; }
    if ((k = g('[data-sx-undo]', 'data-sx-undo'))){ scratchUndo(c, k); return; }
    if ((k = g('[data-sx-note-open]', 'data-sx-note-open'))){ _sxSteer.note = _sxSteer.note === k ? '' : k; scratchTabRepaint();
      setTimeout(() => { const b = document.getElementById('sx-note-in'); if (b && typeof fieldFocus === 'function') fieldFocus(b); else if (b) b.focus(); }, 0); return; }
    const st = t.closest('[data-sx-steer]');
    if (st){ const how = st.getAttribute('data-sx-steer'), sec = st.getAttribute('data-sx-sec');
      let note = '';
      if (how === 'note'){ const b = document.getElementById('sx-note-in'); note = String((b && b.value) || '').trim(); if (!note){ if (b && typeof fieldFocus === 'function') fieldFocus(b); return; } }
      scratchSteer(c, sec, how, note); return; }
    if (t.closest('[data-sx-tpl]')){ scratchSaveAsTemplate(c); return; }
  });
}

/* the sheet's state while it stands, read by Jambo's "build it from nothing" (null = no sheet) */
function scratchSheetState(){ return _sx; }
const SCRATCHDRAFT_API = { scratchWhy, scratchSheetOpen, scratchFreeFacts, scratchTitleOf, scratchStreamFor, scratchStreamsOf, scratchMayBuild, scratchBlockOf,
  scratchBuildPress, scratchAfterBuild, scratchSave, scratchBodyHtml, scratchRecordValue, scratchDraftTabOn, scratchDraftTabHtml, scratchSectionNow,
  scratchSteer, scratchUndo, scratchAccept, scratchTemplateBody, scratchSaveAsTemplate, scratchSources, SX_PERIODS, SX_ROWS,
  scratchSheetState };
if (typeof window !== 'undefined') Object.assign(window, SCRATCHDRAFT_API);
