/* ============================================================
   THE FACTS — ONE PAGE THAT LOOKS LIKE A WORK DOCUMENT (owner, 3 Dec 2026: "When you ask jambo, it takes you to this
   window with the prompt written … You link the respective documents then propose. … When you press propose, it gives
   you a fact sheet pop up in which you can change things … then you push it through the same process as today";
   "a bigger pop up that looks like a work document which carries all the facts, designed with the colours and drop
   downs, and you can scroll on. All facts on one page"; "build it").
   ============================================================
   THE WAY IN: a drafting ask to Jambo that no paper of ours fits, or that says "from scratch", and a request nothing
   fits, open New agreement › Create a template › From nothing with the words already in "What is it for?"
   (`scratchSheetOpen` → openNewAgreement {newPaper, start:'scratch'}). Nothing else on that page changed.

   THE POP-UP: Propose the sections opens it (`factsSheetOpen`, a promise: the facts, or null for Cancel). Every fact
   read from the words is a coloured field on a white paper, numbered sections 1–6, the words it was read from in the
   margin: green from your words · violet Jambo suggests · amber needs you · grey from HaTi. Currency, the value's
   period, the term's unit, the payment days and the stream are drop-downs. A value with no period is owed (amber, the
   margin asks, Propose waits). Jambo reads the words once more on opening (POST /api/ai/scratch do:'facts') and fills
   ONLY empty fields; no Jambo, the free reading stands and is said.

   THEN, THE SAME PROCESS AS TODAY: the facts go with the outline ask (`factsSentence`), into the Builder (_tb.start.facts:
   every section Jambo writes keeps each fact's shape and writes a deal's names, amounts and dates as [blanks] — it is a
   template), the Publish check says a price written for another period (`factsPriceClash`), and Draft a contract from it
   fills the form's boxes from the facts (`factsPrefillFor`). The stream chosen here files the template.

   THE OWNER'S EXCEPTION (3 Dec 2026): this pop-up is wider (1040) and longer than the one Legora sheet (480, six lines
   a step), on purpose: "All facts on one page".

   WHO MUST NOT: a Viewer never reaches New agreement (its own wall, said); a person without the "may write new paper"
   right is sent to New agreement's Our paper with their words, and told who lifts it (`scratchSheetOpen`); a stream
   they may not file in is never offered (`scratchStreamsOf`), and the server files only where they may.
   ============================================================ */

const _sxE = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const _sxT = (k, v) => (typeof i18t === 'function' ? i18t(k, v) : k);

/* the periods a value can be said for, in the order the drop-down offers them */
const SX_PERIODS = ['season', 'year', 'quarter', 'month', 'week', 'day', 'total'];
const SX_TERM_UNITS = ['season', 'year', 'quarter', 'month', 'week', 'day'];
const SX_CURRENCIES = ['SEK', 'EUR', 'USD', 'GBP', 'NOK', 'DKK', 'KES'];
const SX_PAY_DAYS = [10, 14, 15, 20, 30, 45, 60, 90];
const SX_TEXT_MAX = 300;
/* each fact as said to the writer: short enough that all twelve fit beside the person's own words under the cap */
const SX_SAY_FACT_MAX = 120;
const SX_PERIOD_SAY = { day: 'sx_per_day', week: 'sx_per_week', month: 'sx_per_month', quarter: 'sx_per_quarter', season: 'sx_per_season', year: 'sx_per_year', total: 'sx_per_total' };
const SX_UNIT_SAY = { season: 'sx_unit_season', year: 'sx_unit_year', month: 'sx_unit_month', week: 'sx_unit_week', day: 'sx_unit_day', quarter: 'sx_unit_quarter' };
/* the facts, in the paper's six sections (the owner's drawing) */
const SX_SECTIONS = [
  { h: 'sx_sec_parties', rows: ['ours', 'counterparty', 'pays'] },
  { h: 'sx_sec_work', rows: ['title', 'sites', 'service'] },
  { h: 'sx_sec_when', rows: ['season', 'start', 'end', 'term'] },
  { h: 'sx_sec_money', rows: ['value', 'payDays'] },
  { h: 'sx_sec_risk', rows: ['insurance', 'liability'] },
  { h: 'sx_sec_filing', rows: ['folder', 'docs'] },
];
/* the facts a person can see counted (HaTi's own — our company, the stream, the linked documents — are not "read") */
const SX_READ_KEYS = ['counterparty', 'pays', 'title', 'sites', 'service', 'season', 'start', 'end', 'term', 'value', 'payDays', 'insurance', 'liability'];

/* ---- WHERE THE TEMPLATE IS FILED ---- the request's stream, else New agreement's one reader of a stream from the words
   (draftStreamFor: the words · the party's last · the only one) — never a guessed default; each only where the person may
   file (canAccessFolder). '' = none singled out: the person chooses. */
function scratchStreamsOf(){
  const all = (typeof visibleFolders === 'function' ? (visibleFolders() || []) : []);
  return all.filter(f => f && f.id && (typeof canAccessFolder !== 'function' || canAccessFolder(f.id)));
}
function scratchStreamFor(o){
  o = o || {};
  const list = scratchStreamsOf(), may = new Set(list.map(f => String(f.id)));
  const ok = id => (id && may.has(String(id))) ? String(id) : '';
  const r = o.req || null;
  if (ok(r && r.folder)) return ok(r.folder);
  let read = null;
  try {
    const party = String(o.party || '');
    read = typeof draftStreamFor === 'function' ? draftStreamFor(o.said || '', { streams: list.map(f => ({ id: f.id, name: f.name || f.id, may: true })), party,
      lastWith: typeof draftStreamLastWith === 'function' ? draftStreamLastWith(party) : '' }) : null;
  } catch (_){ globalThis.hatiQuiet?.('views/factsheet:scratchStreamFor', _); read = null; }
  return ok(read && read.pick);
}

/* ---- THE KIND OF AGREEMENT, IN THEIR WORDS ("Snow clearing services agreement") ---- */
const SX_NOUN_RE = /\b(?:agreement|contract|nda|sla|msa|dpa|lease|licen[cs]e|avtal|kontrakt|överenskommelse)\b/i;
/* ONE NAMER (MK-527 fix 8: "Contract : Snow Clearing…" and "BUILD A CONTRACT FROM SCRATCH" were names): the
   instruction before a colon is never the name — the part that says what kind of paper it is, is; a bare
   "Contract"/"Agreement" names nothing. Used by the facts card AND the template's own name (nsNameFromSentence). */
const SX_GENERIC_NAME_RE = /^(?:(?:a|an|the|new|our|en|ett|ny|nytt)\s+)*(?:contract|agreement|paper|template|avtal|kontrakt|mall)s?$/i;
function scratchTitleOf(said){
  let t = String(said || ''), generic = false;
  const colon = t.match(/^([^:\n]{0,120}):\s*([\s\S]+)$/);
  if (colon) { const after = colon[2].split(/[,;.\n](?:\s|$)/)[0];
    const before = colon[1].replace(typeof SCRATCH_SAID_RE !== 'undefined' ? SCRATCH_SAID_RE : /$^/, ' ');
    const bare = before.replace(/^\s*(?:please\s+)?(?:draft|write|build|create|make|prepare|start|skriv|gör|bygg)\s+(?:me\s+|us\s+)?/i, '').trim();
    /* "Contract : Snow Clearing for Acme" — a bare kind word before the colon names nothing; the words after do */
    if (SX_GENERIC_NAME_RE.test(bare)) { t = colon[2]; generic = true; }
    /* "Lease: warehouse in Malmö" — one kind word, then what it is about: "Warehouse Lease" */
    else if (/^\s*[\p{L}-]+\s*$/u.test(colon[1]) && SX_NOUN_RE.test(colon[1]) && !SX_NOUN_RE.test(after)) {
      const what = after.split(/\s+(?:in|at|with|for|of|med|för|i|på)\s+/i)[0].trim();
      t = what && what.split(/\s+/).length <= 4 ? what + ' ' + colon[1].trim() : colon[1]; }
    else t = SX_NOUN_RE.test(after) || !SX_NOUN_RE.test(before) ? colon[2] : colon[1]; }
  t = t.split(/[,;.\n](?:\s|$)/)[0];
  t = t.replace(typeof SCRATCH_SAID_RE !== 'undefined' ? SCRATCH_SAID_RE : /$^/, ' ');
  t = t.replace(/^\s*(?:please\s+|can\s+you\s+|could\s+you\s+|i\s+need\s+|we\s+need\s+)*(?:draft|write|build|create|make|prepare|start|set\s+up|skriv|gör|ta\s+fram|upprätta|bygg)\s+(?:me\s+|us\s+)?(?:up\s+)?/i, '');
  /* "We need a cleaning contract" names the cleaning contract, never "We Need …" (Deep Check, 5 Dec 2026) */
  t = t.replace(/^\s*(?:i|we)\s+(?:need|want|would\s+like|require|behöver|vill\s+ha)\s+/i, '');
  t = t.split(/\s+(?:with|for|med|för|between)\s+/i)[0];
  t = t.replace(/^\s*(?:a|an|the|new|en|ett|ny|nytt)\s+/ig, '').replace(/\s+/g, ' ').trim();
  t = t.replace(/^[\s:–—-]+|[\s:–—-]+$/g, '').replace(/^(?:contract|agreement|avtal|kontrakt)\s*[:–—-]\s*/i, '').trim();
  if (!t || (!generic && !SX_NOUN_RE.test(t)) || SX_GENERIC_NAME_RE.test(t) || t.split(' ').length > 8) return '';
  return t.replace(/(^|\s)(\p{Ll})/gu, (m, p, ch) => p + ch.toUpperCase());
}

/* ---- WHAT THE WORDS SAY, WITHOUT A MODEL ---- every fact with the words it was read from (Q[k] = {q, by}); nothing
   guessed but the days of a season said with no year, which are Jambo's suggestion (by:'sug') */
function scratchFreeFacts(said, o){
  const F = {}, Q = {};
  const s = String(said || '');
  const put = (k, v, q, by) => { if (v == null || v === '' || F[k] != null) return; F[k] = v; Q[k] = { q: String(q || '').trim(), by: by || 'words' }; };
  const title = scratchTitleOf(s);
  if (title) put('title', title, (s.match(new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')) || [title])[0]);
  let who = '';
  try { who = typeof caDraftWith === 'function' ? caDraftWith(s) : ''; } catch (_){ globalThis.hatiQuiet?.('views/factsheet:scratchFreeFacts (1)', _); who = ''; }
  if (!who && o && o.prefill && o.prefill.counterparty) who = String(o.prefill.counterparty).trim();
  if (who) put('counterparty', who, s.toLowerCase().includes(who.toLowerCase()) ? who : '');
  /* WHO PAYS WHOM, off the words (MK-527 fix 1): "we pay them" = we are the customer; words saying both are ASKED */
  const pw = typeof payWhoOfWords === 'function' ? payWhoOfWords(s) : { side: '' };
  if (pw.side === 'supplier' || pw.side === 'customer') put('pays', pw.side, pw.quote);
  else if (pw.side === 'both'){ F.pays = ''; Q.pays = { q: pw.quote, by: 'both' }; }
  const free = typeof scratchWordsRead === 'function' ? scratchWordsRead(s) : {};
  let read = [];
  try { read = typeof draftWordsRead === 'function' ? (draftWordsRead(s) || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/factsheet:scratchFreeFacts (2)', _); read = []; }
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
  if (free.window && !F.start && typeof todayISO === 'function' && typeof scratchWindowStart === 'function'){
    const day = scratchWindowStart(free.window, todayISO());
    if (day){ F.start = day; Q.start = { q: free.window.q, by: 'sug' };
      const end = scratchWindowEnd(free.window, day, (F.term && F.term.unit === 'season') ? F.term.n : 1);
      if (end && !F.end){ F.end = end; Q.end = { q: (free.seasons ? free.seasons.q + ' · ' : '') + free.window.q, by: 'sug' }; } }
  }
  const val = R('value');
  /* the amount said per season fills no value box (draftWordsRead), yet the facts keep it with its period */
  const amt = val ? Number((val.put && val.put.value) || val.amount) : 0;
  if (val && val.put && amt > 0){
    F.value = { amount: amt, cur: String(val.put.currency || '').toUpperCase(), period: free.period ? free.period.v : '' };
    Q.value = { q: free.period ? free.period.q : val.quote, by: 'words' };
  }
  const pay = R('pay');
  if (pay && pay.put && Number(pay.put.payDays) > 0) put('payDays', Number(pay.put.payDays), pay.quote);
  if (free.service) put('service', free.service.v, free.service.q);
  else { const rs = R('response'); if (rs) put('service', rs.say, rs.quote); }
  if (free.insurance) put('insurance', free.insurance.v, free.insurance.q);
  if (free.liability) put('liability', free.liability.v, free.liability.q);
  return { F, Q };
}

/* A FAILURE IS SAID IN PLAIN WORDS: never the provider's own words (aiFailWhy is the chat's one reader of them) */
function scratchWhy(e){
  if (!e) return '';
  if (e.network) return String(e.message || '');
  if (typeof aiFailWhy === 'function') return aiFailWhy(e, !e.kind && !e.status);
  return '';
}

/* ---- THE WAY IN ---- Jambo's drafting ask with no paper that fits, or "from scratch", and a request nothing fits,
   land on From nothing with the words in "What is it for?". A Viewer meets New agreement's own wall; a person without
   the "may write new paper" right gets Our paper with their words, and is told who lifts it. */
function scratchSheetOpen(o){
  o = o || {};
  const said = String(o.asked || o.said || '').trim();
  if (typeof canEdit === 'function' && !canEdit()){ if (typeof draftWallToast === 'function') draftWallToast(); else if (typeof toast === 'function') toast(_sxT('wz_viewers_no_create'), 'err'); return false; }
  if (typeof openNewAgreement !== 'function') return false;
  const may = typeof naNewPaperOk === 'function' ? naNewPaperOk() : false;
  if (!may){
    if (typeof toast === 'function') toast(_sxT('sx_no_grant'), 'warn');
    openNewAgreement({ asked: said, fromRequest: o.fromRequest || null, prefill: o.prefill || {} });
    return true;
  }
  /* A CAP IS A FACT: "What is it for?" holds NS_SAY_MAX characters; longer words are cut there, and that is said */
  const max = typeof NS_SAY_MAX === 'number' ? NS_SAY_MAX : 600;
  if (said.length > max && typeof toast === 'function') toast(_sxT('sx_said_cut', { n: max }), 'warn');
  openNewAgreement({ newPaper: true, start: 'scratch', said: said.slice(0, max), asked: said, fromRequest: o.fromRequest || null });
  return true;
}

/* ════════════════════════════ THE POP-UP ════════════════════════════ */
let _fs = null;   // the sheet while it stands (one at a time)

function factsSheetOpen(o){
  o = o || {};
  const said = String(o.said || '').trim();
  const req = o.req || null;
  const { F, Q } = scratchFreeFacts(said, o);
  const prev = o.facts || null;   /* a second press keeps what was checked the first time */
  if (prev){ Object.assign(F, JSON.parse(JSON.stringify(prev.F || {}))); Object.assign(Q, JSON.parse(JSON.stringify(prev.Q || {}))); }
  const streams = scratchStreamsOf();
  const folder = (prev && prev.folder != null) ? prev.folder : scratchStreamFor({ req, party: F.counterparty, said });
  /* the currency the drop-down shows is the fact's (never a value said with none) */
  if (F.value && !F.value.cur) F.value.cur = (typeof jxCurrency === 'function' ? jxCurrency() : '') || 'SEK';
  return new Promise(resolve => {
    const me = { said, F, Q, folder, streams, docs: Array.isArray(o.docs) ? o.docs.slice() : [], jb: '', done: false, resolve };
    _fs = me;
    const end = v => { if (me.done) return; me.done = true; if (_fs === me) _fs = null; resolve(v); };
    me.end = end;
    openModal(factsSheetHtml(me), { maxWidth: FS_W + 'px', label: _sxT('sx_facts_h'), onClose: () => end(null) });
    const root = document.getElementById('fs-root'); if (!root || typeof root.querySelector !== 'function') return;
    factsPaint(me);
    root.addEventListener('input', e => { const t = e.target; if (!t || !t.getAttribute || !t.getAttribute('data-fs-k')) return; factsTake(me, t); factsSize(t); factsLight(me); });
    /* a drop-down repaints the paper (its colour, what is owed); a text box leaving does not, so the press that moved
       the hand to another box keeps its target — its line's colour and margin are put right in place */
    root.addEventListener('change', e => { const t = e.target; if (!t || !t.getAttribute || !t.getAttribute('data-fs-k')) return; factsTake(me, t);
      if (t.tagName === 'SELECT') factsPaint(me); else factsLineMend(me, t); });
    root.addEventListener('click', e => {
      const t = e.target && e.target.closest ? e.target : null; if (!t) return;
      if (t.closest('#fs-x') || t.closest('[data-dlg-cancel]')){ closeModal(); return; }
      /* no stream to file in: the rule's own door (7b), asked of an admin, nothing pressed for them */
      if (t.closest('[data-fs-ask]')){ if (typeof stAskDirect === 'function') Promise.resolve(stAskDirect('me:stream', _sxT('sx_ask_stream'), said)).catch(err => globalThis.hatiQuiet?.('views/factsheet:factsSheetOpen (1)', err)); return; }
      if (t.closest('#fs-go')){ if (factsOwed(me).length) { factsLight(me); return; }
        const out = { F: me.F, Q: me.Q, folder: me.folder };
        me.done = true; if (_fs === me) _fs = null; closeModal(); resolve(out); }
    });
    /* JAMBO READS WHAT THE WORDS LEFT: only fields still empty, each with the words it was read from */
    if (said && !prev && typeof draftAiReady === 'function' && draftAiReady()) Promise.resolve(factsJambo(me)).catch(err => globalThis.hatiQuiet?.('views/factsheet:factsSheetOpen (2)', err));
    else if (!prev) { me.jb = 'none'; factsLight(me); }
  });
}
const FS_W = 1040;

function factsSheetHtml(me){
  const key = [['g', 'sx_key_words'], ['v', 'sx_key_jambo'], ['a', 'sx_key_owed'], ['s', 'sx_key_hati']]
    .map(([c, k]) => `<span class="fs-key is-${c}"><i></i>${_sxE(_sxT(k))}</span>`).join('');
  return `<div id="fs-root" class="fs-root" role="document">
    <div class="fs-hd"><div class="fs-hd-t"><h3>${_sxE(_sxT('sx_facts_h'))}</h3><p>${_sxE(_sxT('sx_facts_sub'))}</p><div class="fs-keys">${key}</div></div>
      <button type="button" id="fs-x" class="fs-x" aria-label="${_sxE(_sxT('act_cancel'))}" title="${_sxE(_sxT('act_cancel'))}">${typeof icon === 'function' ? icon('x', 'w-4 h-4') : '×'}</button></div>
    <div class="fs-desk" id="fs-desk"><div class="fs-paper" id="fs-paper"></div></div>
    <div class="fs-ft"><span class="fs-cnt" id="fs-cnt" aria-live="polite"></span><span class="fs-sp"></span>
      <button type="button" id="fs-go" class="ui-btn ui-btn-primary">${_sxE(_sxT('ns_propose'))}</button>
      <button type="button" data-dlg-cancel class="ui-btn">${_sxE(_sxT('act_cancel'))}</button></div></div>`;
}

/* the colour a fact wears: g your words (or your own change) · v Jambo's · s HaTi's · a owed · e not said */
function factsTone(me, k){
  if (k === 'ours' || k === 'folder' || k === 'docs') return 's';
  if (factsOwed(me).includes(k)) return 'a';
  if (!factsHas(me, k)) return 'e';
  const q = me.Q[k] || {};
  return (q.by === 'jambo' || q.by === 'sug') ? 'v' : 'g';
}
function factsHas(me, k){
  const v = me.F[k];
  if (k === 'term') return !!(v && Number(v.n) > 0);
  if (k === 'value') return !!(v && Number(v.amount) > 0);
  return v != null && String(v).trim() !== '';
}
/* what Propose waits for: a value with no period (said BEFORE a word of the price is written), and who pays where the
   words said both ways (asked, never guessed; MK-527 fix 1) */
function factsOwed(me){
  const v = me.F.value, out = [];
  if (v && Number(v.amount) > 0 && !v.period) out.push('value');
  if (!me.F.pays && me.Q && me.Q.pays && me.Q.pays.by === 'both') out.push('pays');
  return out;
}
function factsOurName(){
  try { if (typeof FIRST_PARTY === 'object' && FIRST_PARTY && FIRST_PARTY.name) return String(FIRST_PARTY.name); } catch (_){ globalThis.hatiQuiet?.('views/factsheet:factsOurName (1)', _); /* none */ }
  try { if (typeof FIRST_PARTY === 'string' && FIRST_PARTY) return FIRST_PARTY; } catch (_){ globalThis.hatiQuiet?.('views/factsheet:factsOurName (2)', _); /* none */ }
  try { if (window.ORG_BRANDING && ORG_BRANDING.companyName) return String(ORG_BRANDING.companyName); } catch (_){ globalThis.hatiQuiet?.('views/factsheet:factsOurName (3)', _); /* none */ }
  return '';
}
/* a drop-down drawn as a field (its own small chevron, so a value line of three fits on one row; the menu is still the
   select's own, one per press) */
const _fsSel = (key, opts, cur, tone, label, blank) => `<span class="fs-f is-${tone} is-sel"><select data-fs-k="${key}" data-sel-face="1" aria-label="${_sxE(label)}">${blank != null ? `<option value=""${cur ? '' : ' selected'}>${_sxE(blank)}</option>` : ''}${opts.map(([v, w]) => `<option value="${_sxE(v)}"${String(v) === String(cur) ? ' selected' : ''}>${_sxE(w)}</option>`).join('')}</select></span>`;
const _fsIn = (key, val, tone, label, ph, type, extra) => `<span class="fs-f is-${tone}"><input data-fs-k="${key}" type="${type || 'text'}" value="${_sxE(val == null ? '' : val)}" placeholder="${_sxE(ph || '')}" aria-label="${_sxE(label)}" maxlength="${SX_TEXT_MAX}"${extra || ''}></span>`;

function factsLineHtml(me, k){
  const F = me.F, L = _sxT('sx_k_' + k), tone = factsTone(me, k), q = me.Q[k];
  const ph = _sxT('sx_ph_' + k);
  let v = '';
  if (k === 'ours') v = `<span class="fs-f is-s is-ro">${_sxE(factsOurName() || '—')}</span>`;
  else if (k === 'folder'){
    v = me.streams.length ? _fsSel('folder', me.streams.map(f => [f.id, f.name || f.id]), me.folder, 's', L, me.folder ? null : _sxT('nsl_stream_pick'))
      : `<span class="fs-say">${_sxE(_sxT('sx_no_stream'))}</span> <button type="button" class="ui-link" data-fs-ask>${_sxE(_sxT('sx_ask_admin'))}</button>`;
  } else if (k === 'docs'){
    v = me.docs.length ? me.docs.map(d => `<span class="fs-f is-s is-ro">${_sxE(d)}</span>`).join('') : `<span class="fs-say">${_sxE(_sxT('sx_docs_none'))}</span>`;
  } else if (k === 'term'){
    const t = F.term || {};
    v = _fsIn('term.n', t.n || '', tone, L, _sxT('sx_ph_term'), 'text', ' inputmode="numeric" size="3"')
      + _fsSel('term.unit', SX_TERM_UNITS.map(u => [u, _sxT(SX_UNIT_SAY[u])]), t.unit || 'year', tone, _sxT('sx_k_unit'));
  } else if (k === 'value'){
    const val = F.value || {}, cur = val.cur || (typeof jxCurrency === 'function' ? jxCurrency() : '') || 'SEK';
    const curs = SX_CURRENCIES.includes(cur) ? SX_CURRENCIES : [cur].concat(SX_CURRENCIES);
    const amt = Number(val.amount) > 0 ? Number(val.amount).toLocaleString('en-US') : '';
    /* owed, only the period wears amber: the currency and the amount keep the colour of where they were read */
    const read = tone !== 'a' ? tone : (q && (q.by === 'jambo' || q.by === 'sug') ? 'v' : 'g');
    v = _fsSel('value.cur', curs.map(c => [c, c]), cur, read, _sxT('sx_k_cur'))
      + _fsIn('value.amount', amt, read, L, _sxT('sx_ph_value'), 'text', ' inputmode="decimal"')
      + _fsSel('value.period', SX_PERIODS.map(p => [p, _sxT(SX_PERIOD_SAY[p])]), val.period || '', tone === 'a' ? 'a' : (q && q.periodBy === 'jambo' ? 'v' : read), _sxT('sx_k_period'), _sxT('sx_period_pick'));
  } else if (k === 'pays'){
    /* the record's one meaning (SIDE_WE_PAY): 'supplier' = they supply us, we pay them */
    v = _fsSel('pays', [['supplier', _sxT('sx_pays_we')], ['customer', _sxT('sx_pays_they')]], F.pays || '', tone, L, _sxT('sx_pays_pick'));
  } else if (k === 'payDays'){
    const n = Number(F.payDays) || 0, list = n && !SX_PAY_DAYS.includes(n) ? SX_PAY_DAYS.concat([n]).sort((a, b) => a - b) : SX_PAY_DAYS;
    v = _fsSel('payDays', list.map(d => [d, _sxT('sx_days_n', { n: d })]), n || '', tone, L, _sxT('sx_pay_pick'))
      + `<span class="fs-say">${_sxE(_sxT('sx_from_invoice'))}</span>`;
  } else if (k === 'start' || k === 'end') v = _fsIn(k, F[k] || '', tone, L, '', 'date');
  else v = _fsIn(k, F[k] || '', tone, L, ph);
  /* the margin: where it was read (your words quoted; Jambo's "from" his words), what HaTi filled, or the question owed */
  let note = '';
  if (tone === 'a') note = `<span class="fs-mn is-a">${_sxE(_sxT(k === 'pays' ? 'sx_owed_pays' : 'sx_owed_value', { said: (q && q.q) || '' }))}</span>`;
  else if (tone === 's') note = `<span class="fs-mn is-s">${_sxE(_sxT(k === 'ours' ? 'sx_mn_ours' : k === 'folder' ? 'sx_mn_folder' : 'sx_mn_docs'))}</span>`;
  else if (tone === 'e') note = `<span class="fs-mn is-e">${_sxE(_sxT('sx_q_none'))}</span>`;
  else if (q && q.by === 'you') note = `<span class="fs-mn is-g">${_sxE(_sxT('sx_mn_you'))}</span>`;
  else if (q && q.q) note = `<span class="fs-mn is-${tone}" title="${_sxE(q.q)}">${tone === 'v' ? `<b>${_sxE(_sxT('sx_mn_from'))}</b>` : ''}<q>${_sxE(q.q)}</q></span>`;
  else if (tone === 'v') note = `<span class="fs-mn is-v">${_sxE(_sxT('sx_key_jambo'))}</span>`;
  return `<div class="fs-l${tone === 'a' ? ' is-owed' : ''}" data-fs-line="${k}"><span class="fs-lk">${_sxE(L)}</span><span class="fs-vals">${v}</span>${note}</div>`;
}
function factsPaperHtml(me){
  const title = String(me.F.title || '').trim() || _sxT('nsl_new_paper');
  const day = typeof todayISO === 'function' && typeof fmtDocDate === 'function' ? (fmtDocDate(todayISO()) || '') : '';
  return `<h1 class="fs-t">${_sxE(title)}</h1><div class="fs-st">${_sxE(_sxT('sx_paper_sub', { day }))}</div>`
    + SX_SECTIONS.map((s, i) => `<div class="fs-h"><b>${i + 1}</b>${_sxE(_sxT(s.h))}</div>${s.rows.map(k => factsLineHtml(me, k)).join('')}`).join('');
}
/* a field as wide as its words (never cut, never a wide empty box) */
function factsSize(t){
  if (!t || t.tagName !== 'INPUT' || t.type === 'date') return;
  const n = Math.max(String(t.value || '').length, String(t.placeholder || '').length, 2);
  t.size = Math.min(n + 1, 46);
}
function factsPaint(me){
  const host = document.getElementById('fs-paper'); if (!host) return;
  const act = document.activeElement, keepK = act && act.closest && act.closest('#fs-paper') ? act.getAttribute('data-fs-k') : null;
  const desk = document.getElementById('fs-desk'), top = desk ? desk.scrollTop : 0;
  host.innerHTML = factsPaperHtml(me);
  host.querySelectorAll('input[data-fs-k]').forEach(factsSize);
  if (desk) desk.scrollTop = top;
  if (keepK){ const el = host.querySelector(`[data-fs-k="${keepK}"]`); if (el) try { el.focus({ preventScroll: true }); } catch (_){ globalThis.hatiQuiet?.('views/factsheet:factsPaint (1)', _); /* gone */ } }
  if (typeof popupControlsDress === 'function') try { popupControlsDress(host); } catch (_){ globalThis.hatiQuiet?.('views/factsheet:factsPaint (2)', _); /* plain controls still work */ }
  factsLight(me);
}
/* one line put right where it stands (a text box left): its fields' colour and its margin, nothing redrawn under the hand */
function factsLineMend(me, t){
  const line = t.closest && t.closest('[data-fs-line]'); if (!line) return;
  const k = line.getAttribute('data-fs-line'), tone = factsTone(me, k);
  line.querySelectorAll('.fs-f').forEach(f => { if (!f.classList.contains('is-ro')) f.className = f.className.replace(/\bis-[gvase]\b/, 'is-' + tone); });
  const tmp = document.createElement('div'); tmp.innerHTML = factsLineHtml(me, k);
  const mn = tmp.querySelector('.fs-mn'), was = line.querySelector('.fs-mn');
  if (was && mn) was.replaceWith(mn); else if (mn) line.appendChild(mn);
  line.classList.toggle('is-owed', tone === 'a');
  factsLight(me);
}
/* the foot: how many facts, from where; what is owed; Jambo's own line while he reads */
function factsLight(me){
  const owed = factsOwed(me);
  const go = document.getElementById('fs-go');
  if (go){ go.disabled = !!owed.length; go.title = owed.length ? _sxT(owed[0] === 'pays' ? 'sx_why_pays' : 'sx_why_period') : ''; }
  const cnt = document.getElementById('fs-cnt'); if (!cnt) return;
  const has = SX_READ_KEYS.filter(k => factsHas(me, k));
  const words = has.filter(k => factsTone(me, k) === 'g').length, jb = has.filter(k => factsTone(me, k) === 'v').length;
  const head = _sxT('sx_cnt_n', { n: has.length });
  const tail = owed.length ? ` · <b>${_sxE(_sxT('sx_cnt_owed', { n: owed.length }))}</b>`
    : (words ? ' · ' + _sxE(_sxT('sx_cnt_words', { n: words })) : '') + (jb ? ' · ' + _sxE(_sxT('sx_cnt_jambo', { n: jb })) : '');
  const say = me.jb === 'busy' ? `<span class="fs-jb">${typeof busyHtml === 'function' ? busyHtml(_sxT('sx_jb_reading')) : _sxE(_sxT('sx_jb_reading'))}</span>`
    : me.jb === 'fail' ? `<span class="fs-jb">${_sxE(_sxT('sx_jb_failed', { why: me.jbWhy || '' }))}</span>`
    : me.jb === 'none' ? `<span class="fs-jb">${_sxE(_sxT('na_jb_noai'))}</span>` : '';
  cnt.innerHTML = `${_sxE(head)}${tail}${say}`;
}
/* a field typed in writes its fact, and is the person's own from then on */
function factsTake(me, t){
  const k = t.getAttribute('data-fs-k'); if (!k) return;
  const F = me.F, v = String(t.value || '').trim().slice(0, SX_TEXT_MAX);
  if (k === 'folder'){ me.folder = v; return; }
  const own = base => { me.Q[base] = { q: '', by: 'you' }; };
  if (k === 'term.n' || k === 'term.unit'){ F.term = F.term || { n: 0, unit: 'year' };
    if (k === 'term.n') F.term.n = Math.max(0, Math.min(99, Math.round(Number(v.replace(/\D/g, '')) || 0))); else F.term.unit = SX_TERM_UNITS.includes(v) ? v : 'year';
    own('term'); return; }
  if (k.startsWith('value.')){ F.value = F.value || { amount: 0, cur: '', period: '' };
    if (k === 'value.amount') F.value.amount = (typeof scratchNum === 'function' ? scratchNum(v) : Number(v.replace(/[^\d.]/g, ''))) || 0;
    else if (k === 'value.cur') F.value.cur = v.toUpperCase();
    else F.value.period = SX_PERIODS.includes(v) ? v : '';
    own('value'); return; }
  if (k === 'payDays'){ F.payDays = Number(v) || 0; own('payDays'); return; }
  if (k === 'pays'){ F.pays = (v === 'supplier' || v === 'customer') ? v : ''; own('pays'); return; }
  F[k] = v; own(k);
  if (k === 'title'){ const h = document.querySelector('#fs-paper .fs-t'); if (h) h.textContent = v || _sxT('nsl_new_paper'); }
}
async function factsJambo(me){
  me.jb = 'busy'; factsLight(me);
  let out = null;
  try { out = await api('ai/scratch', 'POST', { do: 'facts', sentence: me.said }, { quiet: true }); }
  catch (e){ if (me.done) return; me.jb = 'fail'; me.jbWhy = scratchWhy(e); factsLight(me); return; }
  if (me.done) return;
  const f = (out && out.facts) || {}, F = me.F, Q = me.Q;
  const fill = (k, v, q) => { if (v == null || v === '' || factsHas(me, k)) return 0; F[k] = v; Q[k] = { q: String(q || ''), by: 'jambo' }; return 1; };
  /* a title Jambo reads is kept only when it names a paper, never the instruction (fix 8) */
  if (f.title && f.title.v && typeof window.nsNameOk === 'function' && !window.nsNameOk(f.title.v)) f.title = null;
  for (const k of ['title', 'counterparty', 'sites', 'start', 'end', 'service', 'insurance', 'liability', 'season']) if (f[k] && f[k].v) fill(k, String(f[k].v), f[k].q);
  if (f.payment && f.payment.v){ const n = Number((/\d+/.exec(String(f.payment.v)) || [])[0] || 0); if (n) fill('payDays', n, f.payment.q); }
  if (f.term && Number(f.term.n) > 0) fill('term', { n: Number(f.term.n), unit: SX_TERM_UNITS.includes(f.term.unit) ? f.term.unit : 'year' }, f.term.q);
  if (f.value && Number(f.value.amount) > 0) fill('value', { amount: Number(f.value.amount), cur: String(f.value.cur || '').toUpperCase(), period: SX_PERIODS.includes(f.value.period) ? f.value.period : '' }, f.value.q);
  /* the period his reading names, where the free reading found the amount but not what it is for */
  /* the amount stays the person's (its colour and quote kept); only the period is his */
  if (f.value && F.value && !F.value.period && SX_PERIODS.includes(f.value.period) && Number(f.value.amount) === Number(F.value.amount)){ F.value.period = f.value.period; Q.value = Object.assign({}, Q.value, { periodBy: 'jambo', periodQ: String(f.value.q || '') }); }
  me.jb = 'done';
  factsPaint(me);
}

/* ════════════════ THE FACTS, CARRIED THROUGH TODAY'S PROCESS ════════════════ */
/* what the writer is told (English: the instruction language of every model call), added after the person's words */
function factsSentence(facts){
  const F = (facts && facts.F) || {};
  const per = p => p === 'total' ? 'in total' : p ? 'per ' + p : '';
  const lines = [];
  const add = (k, v) => { if (v != null && String(v).trim()) lines.push(`- ${k}: ${String(v).trim().slice(0, SX_SAY_FACT_MAX)}`); };
  add('Agreement', F.title); add('The other company', F.counterparty);
  add('Who pays', F.pays === 'supplier' ? 'WE pay the other company: we are the Customer, they are the Supplier'
    : F.pays === 'customer' ? 'the other company pays US: we are the Supplier, they are the Customer' : '');
  add('Sites', F.sites); add('Service levels', F.service);
  add('Season', F.season); add('Starts', F.start); add('Ends', F.end);
  if (F.term && Number(F.term.n) > 0) add('Runs for', `${F.term.n} ${F.term.unit || 'year'}${Number(F.term.n) === 1 ? '' : 's'}`);
  if (F.value && Number(F.value.amount) > 0) add('Value', `${F.value.cur || ''} ${Number(F.value.amount)} ${per(F.value.period)}`.replace(/\s+/g, ' '));
  if (Number(F.payDays) > 0) add('Payment', `${F.payDays} days from the invoice date`);
  add('Insurance', F.insurance); add('Liability', F.liability);
  if (!lines.length) return '';
  const p = F.value && F.value.period ? per(F.value.period) : '';
  return `\n\nTHE FACTS OF THIS AGREEMENT, checked by the person:\n${lines.join('\n')}\nThis is a reusable template: keep each fact's shape${p ? ` (the price is stated ${p})` : ''}, and write the deal's own names, amounts and dates as [blanks] named for the fact, e.g. [price ${p || 'amount'}].`;
}
/* the Publish check: a price section written for another period than the facts say (the same check as before, read
   on the template's own words: a [blank] "per season" says the period) */
const SX_PRICE_HEAD_RE = /\b(?:price|prices|pricing|fee|fees|charges?|remuneration|consideration|compensation|payment|value|contract\s+sum|ersättning|pris|avgift|arvode|betalning|kontraktssumma)\b/i;
/* a section only about paying (invoicing, days to pay) is read only where no price section stands */
const SX_PAY_ONLY_RE = /^\s*(?:payment|payments|invoicing|betalning|fakturering)(?:\s+terms)?\s*$/i;
function factsPriceClash(facts, sections){
  const F = (facts && facts.F) || {};
  const want = F.value && Number(F.value.amount) > 0 ? F.value.period : '';
  if (!want) return null;
  const all = (sections || []).filter(s => SX_PRICE_HEAD_RE.test(String(s.head || '')) && String(s.text || '').trim());
  const priced = all.filter(s => !SX_PAY_ONLY_RE.test(String(s.head || '')));
  const secs = priced.length ? priced : all;
  if (!secs.length) return null;
  const said = new Set();
  secs.forEach(s => { (typeof amountPeriodsOf === 'function' ? amountPeriodsOf(s.text) : []).forEach(p => said.add(p));
    if (typeof SCRATCH_TOTAL_RE !== 'undefined' && SCRATCH_TOTAL_RE.test(String(s.text))) said.add('total'); });
  if (said.has(want)) return null;
  const found = [...said].filter(p => p !== want)[0] || '';
  return { want, found, k: secs[0].k, head: secs[0].head };
}
function factsPriceSay(it){
  const want = _sxT(SX_PERIOD_SAY[it.want] || 'sx_per_total');
  return it.found ? _sxT('sx_pq_period', { head: it.head, want, found: _sxT(SX_PERIOD_SAY[it.found] || 'sx_per_total') })
    : _sxT('sx_pq_period_unsaid', { head: it.head, want });
}
/* Draft a contract from it: each of the form's boxes filled from the fact its name reads as (only an empty box; the
   form's own reading is the rest) */
/* a role word (supplier, customer, contractor) is NOT the other company: a template with a box for each would put their
   name in ours. Only words that mean "the other side" fill it. */
const SX_FIELD_OF = [
  ['counterparty', /\b(?:counter[\s-]?party|other\s+(?:company|party|side)|motpart(?:en)?)\b/i],
  /* insurance before the money and the liability: "insurance coverage amount" is the insurance */
  ['insurance', /\b(?:insurance|insured|försäkring\w*)\b/i],
  ['liability', /\b(?:liabilit\w*|ansvar\w*)\b/i],
  /* the days to pay before the money and the term: "Payment terms (days)" is neither a price nor the contract's term */
  ['payDays', /\b(?:payment\s+(?:days|terms?|period)|days\s+to\s+pay|invoice\s+days|betalningsvillkor|betalningsdagar)\b/i],
  ['service', /\b(?:service\s+levels?|response(?:\s+time)?|call[\s-]?out|sla|svarstid|inställelsetid)\b/i],
  ['sites', /\b(?:sites?|premises|locations?|address|plants?|depots?|plats|anläggning\w*)\b/i],
  ['start', /\b(?:start\w*|commence\w*|effective|begin\w*|startdatum)\b/i],
  ['end', /\b(?:end\s+date|expir\w*|terminat\w*\s+date|until|slutdatum)\b/i],
  /* money before the season: "Price per season" is a price, never the season's days */
  ['value', /\b(?:price|fee|value|amount|sum|remuneration|pris|avgift|belopp)\b/i],
  ['term', /\b(?:term|duration|number\s+of\s+(?:seasons|years|months)|avtalstid)\b/i],
  ['season', /\b(?:season|säsong)\b/i],
];
/* the fact a box answers: a party's NAME box by the role it names and who pays (tplPartyFact, the form's own reading:
   "Service Provider legal name" is the other company where we pay them), else the first fact its words name */
function factsKeyOfBox(f, facts){
  const F = (facts && facts.F) || {};
  const label = (() => { try { return String(f.label || ''); } catch (_){ globalThis.hatiQuiet?.('views/factsheet:factsKeyOfBox', _); return ''; } })();
  const words = `${f.key} ${label}`.replace(/[_-]+/g, ' ');
  if (typeof tplPartyFact === 'function' && (F.pays === 'supplier' || F.pays === 'customer')){
    const p = tplPartyFact({ label, fieldKey: f.key, fieldType: f.type || '' }, F.pays);
    if (p === 'counterparty') return 'counterparty';
    if (p === 'ourName') return 'ours';
  }
  const hit = SX_FIELD_OF.find(([, re]) => re.test(words));
  return hit ? hit[0] : '';
}
/* the period a box's name says ('' none): "price per season" → season, "total fee" → total */
function factsBoxPeriod(words){
  const w = String(words || '');
  if (typeof SCRATCH_TOTAL_RE !== 'undefined' && SCRATCH_TOTAL_RE.test(w)) return 'total';
  if (/\btotal\b/i.test(w)) return 'total';
  const p = typeof amountPeriodsOf === 'function' ? amountPeriodsOf(w) : [];
  if (p.length) return p[0];
  const lab = /\b(monthly|annual|yearly|quarterly|weekly|daily|seasonal)\b/i.exec(w);
  return lab ? ({ monthly: 'month', annual: 'year', yearly: 'year', quarterly: 'quarter', weekly: 'week', daily: 'day', seasonal: 'season' })[lab[1].toLowerCase()] : '';
}
function factsPrefillFor(fields, facts){
  const F = (facts && facts.F) || {}, out = {};
  (fields || []).forEach(f => {
    if (!f || !f.key) return;
    /* who pays: the form's own Who pays whom box (key side, maps category), in the record's one meaning */
    if (f.key === 'side'){ if (F.pays === 'supplier' || F.pays === 'customer') out.side = F.pays; return; }
    const words = `${f.key} ${(() => { try { return String(f.label || ''); } catch (_){ globalThis.hatiQuiet?.('views/factsheet:factsPrefillFor', _); return ''; } })()}`.replace(/[_-]+/g, ' ');
    const k = factsKeyOfBox(f, facts); if (!k) return;
    let v = '';
    /* a figure fills a box only where the box names the same period ("price per season"; a total only "total"): a
       per-season figure in a "Contract value" box would lower the value approvals and signing limits read */
    if (k === 'value') v = F.value && Number(F.value.amount) > 0 && factsBoxPeriod(words) === (F.value.period || '-') ? String(F.value.amount) : '';
    else if (k === 'payDays') v = Number(F.payDays) > 0 ? String(F.payDays) : '';
    else if (k === 'term') v = F.term && Number(F.term.n) > 0 ? (/\b(?:number|seasons|years|months)\b/i.test(words) || f.type === 'number' ? String(F.term.n) : factsTermSay(F.term)) : '';
    else if (k === 'ours') v = factsOurName();
    else v = String(F[k] || '');
    if (v && !(f.key in out)) out[f.key] = v;
  });
  return out;
}

/* "3 seasons", "2 years" (the record's words, English as the paper's) */
function factsTermSay(t){ const n = Number(t && t.n) || 0; const u = (t && t.unit) || 'year'; return n ? `${n} ${u}${n === 1 ? '' : 's'}` : ''; }
/* EVERY FACT HAS A FIELD (owner, 3 Dec 2026, MK-527 fix 4: "the contract left them empty or 'no box for it'"): the facts
   that hold a value and that no box of the template answers, each as the field to make — its key, its label, its type.
   The Builder makes them (tbFactsFields) so the form drafted from the template asks them and the facts fill them; the
   template's own fields stay empty (owner, 3 Dec 2026: the template is reused). */
const SX_FACT_FIELD = {
  counterparty: ['counterparty', 'Counterparty', 'short_text'], sites: ['sites', 'Sites', 'short_text'],
  service: ['service_levels', 'Service levels', 'short_text'], season: ['season', 'Season', 'short_text'],
  start: ['start_date', 'Start date', 'date'], end: ['end_date', 'End date', 'date'], term: ['contract_term', 'Contract term', 'short_text'],
  payDays: ['payment_days', 'Payment days', 'number'], insurance: ['insurance', 'Insurance', 'short_text'], liability: ['liability', 'Liability', 'short_text'],
};
function factsMissingFields(fields, facts){
  const F = (facts && facts.F) || {};
  const have = new Set(), keys = new Set((fields || []).map(f => f && f.key));
  (fields || []).forEach(f => { if (!f || !f.key) return; const k = factsKeyOfBox(f, facts); if (!k) return;
    if (k === 'value'){ const words = `${f.key} ${String(f.label || '')}`.replace(/[_-]+/g, ' ');
      if (F.value && factsBoxPeriod(words) === (F.value.period || '-')) have.add('value'); return; }
    have.add(k); });
  const out = [];
  const val = (k) => k === 'term' ? !!(F.term && Number(F.term.n) > 0) : k === 'payDays' ? Number(F.payDays) > 0 : String(F[k] || '').trim() !== '';
  Object.keys(SX_FACT_FIELD).forEach(k => { if (have.has(k) || !val(k)) return; const [key, label, type] = SX_FACT_FIELD[k];
    if (!keys.has(key)) out.push({ k, key, label, type }); });
  if (F.value && Number(F.value.amount) > 0 && !have.has('value')){
    const p = F.value.period || 'total';
    const key = p === 'total' ? 'total_price' : 'price_per_' + p;
    if (!keys.has(key)) out.push({ k: 'value', key, label: p === 'total' ? 'Total price' : `Price per ${p}`, type: 'number' });
  }
  return out;
}
const FACTSHEET_API = { factsBoxPeriod, factsKeyOfBox, factsTermSay, SX_FACT_FIELD, factsMissingFields, SX_PERIODS, SX_TERM_UNITS, SX_PERIOD_SAY, SX_UNIT_SAY, SX_SECTIONS, SX_READ_KEYS, FS_W, scratchStreamsOf, scratchStreamFor, scratchTitleOf,
  scratchFreeFacts, scratchWhy, scratchSheetOpen, factsSheetOpen, factsOwed, factsTone, factsSentence, factsPriceClash, factsPriceSay, factsPrefillFor };
if (typeof window !== 'undefined') Object.assign(window, FACTSHEET_API);
