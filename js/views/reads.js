// HaTi — Reads: every read of the wording, and the next batch.
/* ============================================================================
   READS (THE THREAD — the owner picked it, 28 Oct 2026, over "The worklist"
   and "Keep reading"; docs/MAP-HISTORY.md "READS IN BATCHES")
   ----------------------------------------------------------------------------
   One quiet list of the questions the team has asked of the wording (a pack
   and a company fact among them), each with how far it got over the contracts
   this person may see, who read last and when, how many are at risk, and the
   next batch on the row itself: "Next 50 →". The row's panel tells the read as
   a thread — Next · the batches, newest first · Asked — and where the answers
   are. NOTHING HERE READS: every door is an existing one (the next batch is asked on
   Discover's New read, rdNewRead; the
   Ledger). The page counts what the server kept: the answers (GET
   /api/columns/summary) and the presses (GET /api/columns/reads).
   ========================================================================== */
const RD_SEAT = 'reads';
const RD_TABS = [['all', 'rd_tab_all'], ['mine', 'rd_tab_mine'], ['packs', 'rd_tab_packs'], ['facts', 'rd_tab_facts']];
let _rd = { sel: null, filter: 'all', q: '', rows: null, asks: null, me: '', loading: false, at: 0, table: null };
let _rdBack = null;
const _rdE = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _rdT = (k, v) => (typeof i18t === 'function') ? i18t(k, v) : k;
const _rdTn = (k, n, v) => (typeof i18tn === 'function') ? i18tn(k, n, { n, ...(v || {}) }) : k;
/* THE NEW DISCOVER'S OWN PLACE (owner, 15 Nov 2026): which of its four screens stands, the read chosen or open, the filters */
const _dsn = { screen: 'list', run: null, sel: null, cid: null, tab: 'all', q: '', f: { folder: '', ask: '', by: '', when: 'all' }, pick: new Set(['all']), status: 'all', party: '', done: null };
/* A REFRESH LANDS AT THE SAME SPOT (PLACE_PARTS.reads): the tab, the box and the chosen row */
function rdPlace(){ return { filter: _rd.filter, q: _rd.q, sel: _rd.sel, table: _rd.table ? { key: _rd.table.key, tab: _rd.table.tab, q: _rd.table.q, cid: _rd.table.cid } : null,
  dsn: { screen: _dsn.screen === 'reading' ? (_dsn.run ? 'results' : 'list') : _dsn.screen, run: _dsn.run, sel: _dsn.sel, f: _dsn.f, lview: _dsn.lview || 'reads', alert: _dsn.alert || null } }; }
function rdPlacePut(p){
  if (!p || typeof p !== 'object') return;
  _rd.filter = RD_TABS.some(t => t[0] === p.filter) ? p.filter : 'all';
  _rd.q = p.q ? String(p.q) : '';
  _rdBack = p.sel ? String(p.sel) : null;
  _rd.table = p.table && p.table.key ? { key: String(p.table.key), tab: String(p.table.tab || 'all'), q: String(p.table.q || ''), cid: p.table.cid ? String(p.table.cid) : null, loaded: false } : null;
  const d = p.dsn && typeof p.dsn === 'object' ? p.dsn : null;
  if (d){ _dsn.resumed = true; _dsn.screen = ['list', 'new', 'results', 'alert'].includes(d.screen) ? d.screen : 'list'; _dsn.run = d.run ? String(d.run) : null; _dsn.sel = d.sel ? String(d.sel) : null;
    _dsn.lview = d.lview === 'alerts' ? 'alerts' : 'reads'; _dsn.alert = d.alert ? String(d.alert) : null;
    if (d.f && typeof d.f === 'object') ['folder', 'ask', 'by', 'when'].forEach(k => { if (typeof d.f[k] === 'string') _dsn.f[k] = d.f[k]; }); }
}
/* THE CONTRACTS THIS PERSON MAY SEE, counted once: "of 500" on every row */
function rdTotal(){
  const cs = (typeof state !== 'undefined' && Array.isArray(state.contracts)) ? state.contracts : [];
  return cs.filter(c => c && !c.archived && !(typeof jamboOnPress === 'function' && jamboOnPress(c))).length;
}
const _rdKey = q => String(q || '').trim().replace(/\s+/g, ' ').toLowerCase();
/* THE ROWS: one per question the team asked (kept or not), one per pack read; counted off the kept answers
   and the presses. A pack's row says how far its questions got together (the fewest answered of its
   questions, since one read answers them all) and the risks across them. */
function rdRows(){
  const asks = _rd.asks || [];
  const R = (typeof AC !== 'undefined' && AC.reads) ? AC.reads : { reads: [], arrivals: {} };
  const reads = R.reads || [], arrivals = R.arrivals || {};
  const total = rdTotal(), me = R.me || '';
  const rows = asks.map(a => {
    const mine = reads.filter(r => (r.askIds || []).includes(a.id) && !r.packId);
    const last = mine[0] || null, arr = arrivals[a.id] || null;
    return { key: 'ask:' + a.id, askIds: [a.id], name: a.name || '', q: a.question || '', fact: !!a.fact, kept: !!a.kept, pack: null,
      by: last ? last.by : (a.by || ''), byId: last ? last.byId : (a.askedBy || ''), when: last ? (last.last || last.at) : (a.last || a.at || ''),
      read: Math.min(a.read || 0, total), total, risk: a.risk || 0, calls: mine.reduce((n, r) => n + (r.calls || 0), 0) + (arr ? arr.calls : 0),
      batches: mine, arrivals: arr, asked: { by: a.by || '', at: a.at || '', keptBy: a.keptBy || '' }, isMine: !!me && (mine.some(r => r.byId === me) || a.askedBy === me) };
  });
  const packs = new Map();
  for (const r of reads){
    if (!r.packId) continue;
    const p = packs.get(r.packId) || { key: 'pack:' + r.packId, askIds: [], name: r.packName || '', q: '', fact: false, kept: true, pack: { id: r.packId, n: 0 },
      by: r.by, byId: r.byId, when: r.last || r.at, read: 0, total, risk: 0, calls: 0, batches: [], arrivals: null, asked: { by: r.by, at: r.at, keptBy: '' }, isMine: false };
    p.askIds = [...new Set(p.askIds.concat(r.askIds || []))]; p.batches.push(r); p.calls += r.calls || 0; p.isMine = p.isMine || (!!me && r.byId === me);
    packs.set(r.packId, p);
  }
  for (const p of packs.values()){
    const its = p.askIds.map(id => asks.find(a => a.id === id)).filter(Boolean);
    p.pack.n = p.askIds.length;
    p.q = its.map(a => a.name).filter(Boolean).join(' · ');
    p.read = its.length ? Math.min(...its.map(a => Math.min(a.read || 0, total))) : 0;
    p.risk = its.reduce((n, a) => n + (a.risk || 0), 0);
  }
  return rows.concat([...packs.values()]).sort((x, y) => String(y.when || '').localeCompare(String(x.when || '')));
}
const rdInTab = (r, k) => k === 'mine' ? r.isMine : k === 'packs' ? !!r.pack : k === 'facts' ? r.fact : true;
const rdHit = (r, q) => !q || [r.name, r.q, r.by].some(x => String(x || '').toLowerCase().includes(q));
const rdWords = () => String(_rd.q || '').trim().toLowerCase();
const rdTabNow = () => (RD_TABS.some(t => t[0] === _rd.filter) ? _rd.filter : 'all');
function rdBoxed(){ const q = rdWords(); return (_rd.rows || []).filter(r => rdHit(r, q)); }
function readsShown(){ return rdBoxed().filter(r => rdInTab(r, rdTabNow())); }
const rdFind = key => (_rd.rows || []).find(r => r.key === key) || null;
/* the next batch for a row, as the plan says it (askColPlan reads the Contracts list as it is filtered now —
   here the list is the whole book this person may see, so the plan is asked of the book) */
function rdPlanOf(r, size){
  if (typeof askColPlan !== 'function') return null;
  const p = askColPlan({ askIds: r.askIds, size: size || (typeof acSize === 'function' ? acSize() : 50) });
  /* on this page the Contracts list is not in front, so the plan's "shown" is the book; the row's own count stands */
  return Object.assign(p, { shown: r.total, read: r.read, unread: Math.max(0, r.total - r.read) });
}
const rdNextN = (r, size) => Math.min(size || (typeof acSize === 'function' ? acSize() : 50), Math.max(0, r.total - r.read));
const rdSizeNow = () => (typeof acSize === 'function') ? acSize() : 50;
/* ONE BUTTON (28 Oct 2026): the same words as the column's card — the rest when it fits a press, else the next batch and what is left after */
const rdNextLabel = (r, size) => (typeof askColNextWords === 'function') ? askColNextWords(Math.max(0, r.total - r.read), size).label : _rdT('rd_next_btn', { n: rdNextN(r, size), calls: _rdTn('rd_calls', rdNextN(r, size)) });
/* "27 Oct, 14:02" / "today, 09:12" — the presses' own clock words (askColWhen) */
const rdWhen = at => (typeof askColWhen === 'function') ? askColWhen(at) : String(at || '').slice(0, 16);

/* THE HEAD, THE LEGORA WAY (js/views/listhead.js): "Reads N · facts", + Ask a column at the end; the box;
   the tabs All · Mine · Packs · Facts; the chip row with Columns */
const rdColDefs = () => [
  { k: 'read', label: _rdT('rd_col_read'), w: '21%' },
  { k: 'risk', label: _rdT('rd_col_risk'), w: '18%' },
  { k: 'next', label: '', w: '13%' },
];
const rdColKeys = () => { const keys = rdColDefs().map(c => c.k); return typeof lcShown === 'function' ? lcShown(RD_SEAT, keys) : keys; };
const rdKeep = () => { if (typeof placeSave === 'function'){ try { placeSave(); } catch (_){ globalThis.hatiQuiet?.('views/reads:rdKeep', _); /* a convenience */ } } };
function rdHeadReg(){
  if (window.LC_PAGES) window.LC_PAGES[RD_SEAT] = { cols: () => rdColDefs().filter(c => c.label).map(c => ({ k: c.k, label: c.label })), repaint: () => renderReads() };
  if (typeof lhRegister !== 'function') return null;
  return lhRegister(RD_SEAT, {
    noun: 'reads',
    total: () => (_rd.rows || []).length,
    q: () => _rd.q || '',
    setQuery: w => { _rd.q = String(w == null ? '' : w); rdRowsPaint(); },
    boxId: 'rd-q', boxAttrs: { 'data-rd-q': true },
    tabAttr: 'data-rd-tab', tabsLabel: _rdT('rd_filter'), tabNow: rdTabNow,
    tabs: () => { const boxed = rdBoxed(); return RD_TABS.map(([k, key]) => ({ k, label: _rdT(key), n: boxed.filter(r => rdInTab(r, k)).length, keep: k === 'all' })); },
    tab: k => { _rd.filter = RD_TABS.some(t => t[0] === k) ? k : 'all'; renderReads(); rdKeep(); },
    filters: () => [],
    apply: () => { renderReads(); rdKeep(); },
  });
}
function readsFacts(){
  const rows = _rd.rows || [];
  const risk = rows.filter(r => !r.pack).reduce((n, r) => n + (r.risk || 0), 0);
  const month = (typeof todayISO === 'function' ? todayISO() : new Date().toISOString().slice(0, 10)).slice(0, 7);
  const reads = ((typeof AC !== 'undefined' && AC.reads && AC.reads.reads) || []);
  const calls = reads.filter(r => String(r.at || '').slice(0, 7) === month).reduce((n, r) => n + (r.calls || 0), 0);
  const qs = rows.filter(r => !r.pack).length;
  return [_rdTn('rd_facts_q', qs), risk ? _rdTn('ac_disc_risk', risk) : '', _rdT('rd_facts_calls', { calls: _rdTn('ac_n_calls', calls) })].filter(Boolean).join(' · ');
}
function readsBandHtml(){
  const n = (_rd.rows || []).length;
  const top = `<div class="rd-head ph-top"><div class="rd-hl"><h1 class="rd-t1">${_rdE(_rdT('nav_reads'))}</h1><span class="rd-hn">${n}</span><span class="rd-hs">${_rdE(readsFacts())}</span></div>
      <button type="button" class="ui-btn ui-btn-primary" id="rd-ask">${typeof icon === 'function' ? icon('plus', 'w-3.5 h-3.5') : ''}${_rdE(_rdT('dsn_new'))}</button></div>`;
  return typeof lhHtml === 'function' ? lhHtml(RD_SEAT, { frame: 'card', cls: 'rd-band', top }) : `<div class="sap-band rd-band ph-card">${top}</div>`;
}
/* THE ROW, THE LIST LANGUAGE (js/listlang.js): a mark leads it — a half circle partly read, a ticked circle
   every contract read —, the bold name with its chips (Pack · N questions, Company fact, Not kept), the grey
   line "question · who · read when"; Read as a thin progress line with "50 of 500"; At risk in words; and
   the next batch on the row itself, or Read again where every contract is read */
function rdChipsHtml(r){
  const chip = (t, w) => (typeof listChipHtml === 'function') ? listChipHtml(t, w) : `<span class="ls-chip">${_rdE(w)}</span>`;
  return (r.pack ? chip('violet', _rdT('rd_chip_pack', { n: r.pack.n })) : r.fact ? chip('steel', _rdT('ac_disc_fact')) : '') + (r.kept || r.fact ? '' : chip('gray', _rdT('rd_chip_loose')));
}
function rdMarkHtml(r){
  if (typeof listMarkHtml !== 'function') return '';
  return r.read >= r.total && r.total ? listMarkHtml('green', 'done', _rdT('rd_mark_done')) : listMarkHtml('amber', 'part', _rdT('rd_mark_part'));
}
function rdRiskHtml(r){
  if (typeof listWordHtml !== 'function') return _rdE(String(r.risk));
  if (!r.read) return `<span class="rd-quiet">—</span>`;
  return r.risk ? listWordHtml('ruby', _rdTn('ac_disc_risk', r.risk), _rdT('rd_of_read', { n: r.read })) : listWordHtml('green', _rdT('rd_none_risk'), _rdT('rd_of_read', { n: r.read }));
}
const rdBarHtml = (n, of) => `<span class="rd-bar" role="img" aria-label="${_rdE(_rdT('ac_th_prog', { read: n, total: of }))}"><i style="width:${of ? Math.round(n / of * 100) : 0}%"></i></span>`;
function readsTableHtml(list){
  if (!list.length){
    const t = (_rd.rows || []).length ? _rdT('rd_none_here') : _rdT('rd_empty');
    return typeof emptyStateHtml === 'function' ? emptyStateHtml({ title: t, sub: _rdT('rd_empty_sub') }) : `<p class="rd-empty">${_rdE(t)}</p>`;
  }
  const byK = Object.fromEntries(rdColDefs().map(c => [c.k, c])), keys = rdColKeys().filter(k => byK[k]);
  const cell = (k, r) => k === 'read' ? `<td><span class="rd-cell">${rdBarHtml(r.read, r.total)}<small>${_rdE(_rdT('rd_of_total', { read: r.read, total: r.total }))}</small></span></td>`
    : k === 'risk' ? `<td>${rdRiskHtml(r)}</td>`
    : `<td>${r.total > r.read ? `<button type="button" class="rd-next" data-rd-next="${_rdE(r.key)}" title="${_rdE(_rdT('ac_th_next_title'))}">${_rdE(_rdT(r.total - r.read <= rdSizeNow() ? 'rd_last_arrow' : 'rd_next_arrow', { n: rdNextN(r) }))}</button>`
      : `<button type="button" class="rd-again" data-rd-again="${_rdE(r.key)}">${_rdE(_rdT('ac_again'))}</button>`}</td>`;
  const line = r => [r.q ? `“${r.q}”` : '', r.by, r.when ? _rdT('ac_read_at', { when: rdWhen(r.when) }) : ''].filter(Boolean).join(' · ');
  return `<table class="ins-lt rd-t"><colgroup><col>${keys.map(k => `<col style="width:${byK[k].w}">`).join('')}</colgroup><thead><tr><th>${_rdE(_rdT('rd_col_question'))}</th>${keys.map(k => `<th data-rd-col="${k}">${_rdE(byK[k].label)}</th>`).join('')}</tr></thead><tbody>${
    list.map(r => `<tr data-rd-row="${_rdE(r.key)}" data-ins-row="${_rdE(r.key)}" tabindex="0" class="${r.key === _rd.sel ? 'is-sel' : ''}"${r.key === _rd.sel ? ' aria-current="true"' : ''}>
        <td><span class="rd-who">${rdMarkHtml(r)}<span class="rd-who-t"><span class="ap-name rd-n"><span class="rd-nm" title="${_rdE(r.name)}">${_rdE(r.name)}</span>${rdChipsHtml(r)}</span><span class="ap-sub rd-sub" title="${_rdE(line(r))}">${_rdE(line(r))}</span></span></span></td>
        ${keys.map(k => cell(k, r)).join('')}</tr>`).join('')
  }</tbody></table>`;
}
/* ---- THE READ TABLE, INSIDE READS (round 4 of the review; the owner picked "The Legora way", 28 Oct 2026; the
   drawing look/r8 p5) ----
   "Open the table" stays on this page (no trip through Contracts): "‹ All reads · Rebate “question” · 16 read ·
   who, when" with Copy the table and Ask again at its end; All · Yes · No for a yes-or-no question (else All ·
   At risk · Not found) and a search box; a row leads with the agreement (bold name, party · ref under), then per
   question its light, the short answer and its §, then Checked; the chosen row's reading in Jambo's panel — the
   words once, Go to § and the tick. The answers are the kept ones, fetched free (askColLoad); nothing here reads. */
function rdTableIds(){
  const cs = (typeof state !== 'undefined' && Array.isArray(state.contracts)) ? state.contracts : [];
  return cs.filter(c => c && c.id && !c.archived && !c._codeNamed && !(typeof jamboOnPress === 'function' && jamboOnPress(c))).map(c => String(c.id));
}
const _rdAns = (k, id) => ((typeof AC !== 'undefined' && AC.ans && AC.ans[k]) || {})[id] || null;
function rdTableRows(r){
  return rdTableIds().map(id => ({ id, c: (typeof getContract === 'function') ? getContract(id) : null, a: r.askIds.map(k => _rdAns(k, id)) }))
    .filter(x => x.c && x.a.some(Boolean));
}
const rdTableYesNo = (r, rows) => r.askIds.length === 1 && rows.some(x => x.a[0] && typeof x.a[0].yes === 'boolean');
const _rdTone = (a, askId) => (typeof askColToneOf === 'function') ? askColToneOf(a, askId) : 'none';
function rdTableIn(x, tab, yn){
  if (tab === 'yes') return !!(x.a[0] && x.a[0].yes === true);
  if (tab === 'no') return !(x.a[0] && x.a[0].yes === true);
  if (tab === 'risk') return x.a.some(a => a && _rdTone(a) === 'ruby');
  if (tab === 'none') return x.a.some(a => a && (a.noWording || !a.found));
  if (tab === 'open') return !x.a.some(a => a && a.checked);
  return true;
}
const rdTableTabs = yn => yn ? [['all', 'rd_tt_all'], ['yes', 'rd_tt_yes'], ['no', 'rd_tt_no']] : [['all', 'rd_tt_all'], ['risk', 'rd_tt_risk'], ['none', 'rd_tt_none']];
const _rdRef = c => (typeof contractRef === 'function') ? contractRef(c) : c.id;
const _rdName = c => { let n = ''; try { n = (typeof bsShortName === 'function') ? String(bsShortName(c) || '').trim() : ''; } catch (_){ globalThis.hatiQuiet?.('views/reads:_rdName', _); n = ''; } return n || String(c.name || '').trim() || c.counterparty || _rdRef(c); };
const _rdWord = a => !a ? '' : a.noWording ? _rdT('ac_no_wording') : a.found ? a.answer : _rdT('ac_not_found');
function rdTableHit(x, q){
  if (!q) return true;
  const hay = [_rdName(x.c), x.c.counterparty, _rdRef(x.c)].concat(x.a.map(_rdWord)).join(' ').toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every(w => hay.includes(w));
}
function rdTableShown(r){
  const t = _rd.table, rows = rdTableRows(r), yn = rdTableYesNo(r, rows);
  const boxed = rows.filter(x => rdTableHit(x, t.q));
  /* the new look's Scorecard adds a tile for what nobody has ticked yet; the old look keeps its three tabs */
  const tabs = rdTableTabs(yn).concat(_rdScOn() ? [['open', 'rd_tt_not_checked']] : []);
  if (!tabs.some(([k]) => k === t.tab)) t.tab = 'all';
  return { rows, yn, boxed, tabs, list: boxed.filter(x => rdTableIn(x, t.tab, yn)) };
}
function rdTableCellHtml(a, askId){
  if (!a) return `<span class="rd-quiet">${_rdE(_rdT('rd_tt_unread'))}</span>`;
  const num = (typeof askColClauseNo === 'function') ? askColClauseNo(a) : '';
  return `<span class="rdt-ans"><span class="ac-ans tone-${_rdTone(a, askId)}"><i></i><span class="rdt-w">${_rdE(_rdWord(a))}${a.found && a.detail ? `, ${_rdE(a.detail)}` : ''}</span></span>${num ? `<span class="rdt-sec">§ ${_rdE(num)}</span>` : ''}</span>`;
}
function rdTableCheckedHtml(x){
  const ck = x.a.map(a => a && a.checked).filter(Boolean);
  if (!ck.length) return `<span class="rd-quiet">—</span>`;
  const k = ck[0];
  return `<span class="rdt-ck" title="${_rdE(_rdT('ac_th_by', { by: k.by || '', when: rdWhen(k.at) }))}">${_rdE(_rdT('ac_th_by', { by: String(k.by || '').split(/\s+/)[0], when: rdWhen(k.at) }))}</span>`;
}
/* THE SCORECARD (owner picked it by name, 12 Nov 2026; drawn first, artifact NN39v3eXJCf9y28T3DWN6o): in the new look the
   read table on Discover wears ONE head of its own instead of the old Reads band — ‹ Discover, the question's name, the
   search box, Copy the table and the one black Ask again, the line of who asked and when, then a row of coloured tiles,
   one per answer and one for Not checked yet, each its count and a filter (the chosen one ringed). The tiles are the
   tabs (data-rdt-tab), counted off the same rows; nothing here reads or writes. */
const _rdScOn = () => typeof window.newLookOn === 'function' && newLookOn();
const RD_SC_TONE = { all: '', yes: 'green', no: 'steel', risk: 'ruby', none: 'steel', open: 'amber' };
function rdScHeadHtml(r, S, sub){
  const t = _rd.table, all = S.boxed.length, seen = rdTableIds().length;
  const tile = ([k, key]) => {
    const n = S.boxed.filter(x => rdTableIn(x, k, S.yn)).length;
    const small = k === 'all' ? _rdTn('rd_sc_of_list', seen)
      : k === 'open' ? _rdT('rd_sc_ticked', { k: all - n, n: all })
      : _rdT('rd_sc_pct', { p: all ? Math.round(n / all * 100) : 0 });
    const label = k === 'all' ? _rdT('rd_sc_all') : _rdT(key), on = t.tab === k;
    if (!n && k !== 'all' && !on) return '';   /* a filter with nothing behind it is not listed */
    return `<button type="button" class="rdsc-tile${RD_SC_TONE[k] ? ' is-' + RD_SC_TONE[k] : ''}${on ? ' is-on' : ''}" data-rdt-tab="${k}" aria-pressed="${on}"><b>${n}</b><span class="rdsc-tl">${_rdE(label)}</span><span class="rdsc-ts">${_rdE(small)}</span></button>`;
  };
  return `<div class="rdsc-head"><div class="rdsc-top"><button type="button" class="ac-link rdt-back" data-rdt-back>${_rdE(_rdT('rd_sc_back'))}</button><h1 class="rdsc-nm" title="${_rdE(r.name)}">${_rdE(r.name)}</h1><span class="rdt-sp"></span>
      <label class="lh-ask rdt-ask rdsc-ask"><input type="search" id="rdt-q" autocomplete="off" spellcheck="false" placeholder="${_rdE(_rdTn('rd_tt_search', S.rows.length))}" value="${_rdE(t.q)}" aria-label="${_rdE(_rdTn('rd_tt_search', S.rows.length))}"></label>
      ${dsnExportHtml('rdt')}${dsnAlertBtnHtml(r.askIds, 'rdt')}<button type="button" class="ui-btn ui-btn-primary ui-btn-sm" data-rdt-again>${_rdE(_rdT('ac_again'))}</button></div>
    <div class="rdsc-sub" title="${_rdE(sub)}">${_rdE(sub)}</div>
    <div class="rdsc-tiles" role="group" aria-label="${_rdE(_rdT('rd_filter'))}">${S.tabs.map(tile).join('')}</div></div>`;
}
function rdTableHtml(r){
  const t = _rd.table, S = rdTableShown(r);
  /* the chosen row is kept until the answers are in (a refresh lands on it), then the first shown stands in */
  if (S.list.length && (!t.cid || !S.list.some(x => x.id === t.cid))) t.cid = S.list[0].id;
  const names = r.askIds.map(k => ((typeof AC !== 'undefined' && AC.asks && AC.asks[k]) || {}).name || r.name);
  const yes = S.yn ? S.rows.filter(x => rdTableIn(x, 'yes', true)).length : 0;
  const risk = S.rows.filter(x => rdTableIn(x, 'risk', false)).length;
  const sub = [r.q ? `“${r.q}”` : _rdT('rd_chip_pack', { n: r.askIds.length }), _rdTn('rd_tt_read', S.rows.length), r.by, r.when ? rdWhen(r.when) : ''].filter(Boolean).join(' · ');
  const tabs = typeof insViewTabsHtml === 'function' ? insViewTabsHtml({ views: S.tabs.map(([k, key]) => ({ k, label: _rdT(key), n: S.boxed.filter(x => rdTableIn(x, k, S.yn)).length, keep: k === 'all' })), cur: t.tab, attr: 'data-rdt-tab', label: _rdT('rd_filter') }) : '';
  const head = _rdScOn() ? rdScHeadHtml(r, S, sub) : `<div class="rdt-head"><button type="button" class="ac-link rdt-back" data-rdt-back>${_rdE(_rdT('rd_tt_back'))}</button><span class="rdt-dot" aria-hidden="true">·</span><b class="rdt-nm">${_rdE(r.name)}</b><span class="rdt-sub" title="${_rdE(sub)}">${_rdE(sub)}</span><span class="rdt-sp"></span><button type="button" class="ac-link" data-rdt-copy${(typeof copyTakeDead === 'function') ? copyTakeDead() : ''}>${_rdE(_rdT('ac_chip_copy'))}</button><button type="button" class="ac-link" data-rdt-again>${_rdE(_rdT('ac_again'))}</button></div>
    <div class="rdt-bar">${tabs}<label class="lh-ask rdt-ask"><input type="search" id="rdt-q" autocomplete="off" spellcheck="false" placeholder="${_rdE(_rdTn('rd_tt_search', S.rows.length))}" value="${_rdE(t.q)}" aria-label="${_rdE(_rdTn('rd_tt_search', S.rows.length))}"></label></div>`;
  const body = !S.rows.length ? `<p class="rdt-empty">${_rdE(_rdT(t.loaded ? 'rd_tt_none_read' : 'rd_tt_loading'))}</p>`
    : !S.list.length ? `<p class="rdt-empty">${_rdE(_rdT('rd_none_here'))}</p>`
    : `<table class="ins-lt rd-t rdt-t"><colgroup><col>${names.map(() => `<col style="width:${Math.round(52 / names.length)}%">`).join('')}<col style="width:16%"></colgroup>
      <thead><tr><th>${_rdE(_rdT('rd_tt_agreement'))}</th>${names.map(n => `<th>${_rdE(n)}</th>`).join('')}<th>${_rdE(_rdT('rd_tt_checked'))}</th></tr></thead><tbody>${
      S.list.map(x => { const on = x.id === t.cid, who = [x.c.counterparty, _rdRef(x.c)].filter(Boolean).join(' · ');
        return `<tr data-rdt-row="${_rdE(x.id)}" tabindex="0" class="${on ? 'is-sel' : ''}"${on ? ' aria-current="true"' : ''}>
          <td><span class="rd-who-t"><span class="ap-name rd-n"><span class="rd-nm" title="${_rdE(_rdName(x.c))}">${_rdE(_rdName(x.c))}</span></span><span class="ap-sub rd-sub" title="${_rdE(who)}">${_rdE(who)}</span></span></td>
          ${x.a.map((a, j) => `<td>${rdTableCellHtml(a, r.askIds[j])}</td>`).join('')}<td>${rdTableCheckedHtml(x)}</td></tr>`; }).join('')
    }</tbody></table>`;
  const say = [_rdTn('ac_n_contracts', S.list.length), S.yn ? _rdTn('rd_tt_say_yes', yes) : risk ? _rdTn('ac_disc_risk', risk) : ''].filter(Boolean).join(' · ');
  const foot = S.list.length && typeof lhFootHtml === 'function' ? lhFootHtml(RD_SEAT, S.list.length, S.list.length, 0, { cls: 'ins-foot', say }) : '';
  return { head, body, foot };
}
/* THE CHOSEN ROW in Jambo's panel: the agreement, then Answer · Where · Words (once) · Checked, Go to § and the tick */
function rdTableSidePaint(r){
  if (typeof insPaintPanel !== 'function') return;
  const t = _rd.table, x = t.cid ? rdTableRows(r).find(y => y.id === t.cid) : null;
  const base = { seat: RD_SEAT, jlSay: rdJlSay, jlWord: _rdT('jl_w_read') };
  if (!x){ insPaintPanel(Object.assign(base, { empty: _rdT('rd_tt_pick') })); return; }
  const i = Math.max(0, x.a.findIndex(Boolean)), a = x.a[i], askId = r.askIds[i];
  const num = (typeof askColClauseNo === 'function') ? askColClauseNo(a) : '';
  const may = typeof askColMay === 'function' && askColMay();
  /* as drawn: the two doors under the reading, Go to § filled and the tick beside it */
  const acts = `<div class="ac-acts rdt-acts"><button type="button" class="ui-btn ui-btn-primary ui-btn-sm" data-rdt-go="${_rdE(askId)}">${_rdE(num ? _rdT('ac_go_clause', { n: num }) : _rdT('ac_go_it'))}</button>${a.noWording ? ''
    : `<button type="button" class="ui-btn ui-btn-sm" data-rdt-ck="${_rdE(askId)}"${may ? '' : ` disabled title="${_rdE(_rdT('ac_mark_viewer'))}"`}>${_rdE(a.checked ? _rdT('rd_tt_untick') : _rdT('rd_tt_tick'))}</button>`}</div>`;
  const row = (k, v) => v ? `<dt>${_rdE(_rdT(k))}</dt><dd>${v}</dd>` : '';
  const many = x.a.length > 1 ? x.a.map((b, j) => b ? `<li><b>${_rdE(((AC.asks || {})[r.askIds[j]] || {}).name || '')}</b> ${rdTableCellHtml(b, r.askIds[j])}</li>` : '').join('') : '';
  const body = `<div class="rd-side rdt-side" id="rd-side"><dl class="ac-fl">
      ${row('ac_f_answer', `<span class="ac-ans tone-${_rdTone(a, askId)}"><i></i><b>${_rdE([_rdWord(a), a.found ? a.detail : ''].filter(Boolean).join(', '))}</b></span>`)}
      ${row('rd_tt_where', a.clause ? _rdE('§ ' + a.clause.replace(/\s*·\s*/, ' ')) : '')}
      ${row('rd_tt_words', a.quote ? `<blockquote class="ac-quote rdt-quote">“${_rdE(a.quote)}”</blockquote>` : '')}
      ${row('ac_f_why', a.why ? _rdE(a.why) : '')}
      ${row('rd_tt_checked', a.checked ? _rdE(_rdT('ac_th_by', { by: a.checked.by || '', when: rdWhen(a.checked.at) })) : _rdE(_rdT('rd_tt_not_checked')))}
    </dl>${many ? `<ul class="rdt-many">${many}</ul>` : ''}${acts}</div>`;
  insPaintPanel(Object.assign(base, { item: { id: 'rdt:' + x.id }, head: { title: [_rdName(x.c), x.c.counterparty].filter(Boolean).join(' · '), sub: _rdE([_rdRef(x.c), r.name].filter(Boolean).join(' · ')), acts: [] }, acts: [], body }));
}
function rdTablePaint(){
  const now = _rd.table ? rdFind(_rd.table.key) : null;
  if (!now || state.view !== 'reads'){ renderReads(); return; }
  const card = document.querySelector('#rd-page .rd-card');
  if (!card){ renderReads(); return; }
  const P = rdTableHtml(now);
  const keep = document.activeElement && document.activeElement.id === 'rdt-q' ? document.activeElement.selectionStart : null;
  /* A PRESS STAYS WHERE IT WAS PRESSED (owner, 9 Nov 2026: "when i press on one of the lines, the page kicks me to the top
     of the page... I should remain on where I pressed"): the table is drawn again, its scroll put back where it stood */
  const was = document.getElementById('rd-scroll'); const top = was ? was.scrollTop : 0;
  card.innerHTML = `${P.head}<div class="ins-scroll rd-wrap scroll-thin" id="rd-scroll">${P.body}</div>${P.foot}`;
  if (top){ const sc = document.getElementById('rd-scroll'); if (sc) sc.scrollTop = top; }
  if (keep != null){ const q = document.getElementById('rdt-q'); if (q){ q.focus(); try { q.setSelectionRange(keep, keep); } catch (_){ globalThis.hatiQuiet?.('views/reads:rdTablePaint', _); /* not a text box */ } } }
  const page = document.getElementById('rd-page');
  if (page && page.getAttribute('data-ins') === '1') rdTableSidePaint(now);
}
async function rdTableLoad(){
  const t = _rd.table; if (!t) return;
  const r = rdFind(t.key); if (!r) return;
  const ids = rdTableIds();
  if (typeof askColLoad === 'function') await Promise.all(r.askIds.map(k => askColLoad(k, ids).catch((err) => { globalThis.hatiQuiet?.('views/reads:rdTableLoad', err); return false; })));
  if (_rd.table !== t) return;
  t.loaded = true; rdTablePaint();
}
function readsTableOpen(key){
  const r = rdFind(key); if (!r) return;
  _rd.table = { key, tab: 'all', q: '', cid: null, loaded: false };
  _rd.sel = key; rdKeep();
  if (state.view !== 'reads' && typeof setView === 'function') setView('reads'); else renderReads();
  Promise.resolve(rdTableLoad()).catch(err => globalThis.hatiQuiet?.('views/reads:readsTableOpen', err));
}
function readsTableBack(){ _rd.table = null; rdKeep(); renderReads(); }
const rdFootHtml = list => (list.length && typeof lhFootHtml === 'function') ? lhFootHtml(RD_SEAT, list.length, list.length, 0, { cls: 'ins-foot' }) : '';
/* THE THREAD (the panel, as drawn): the name, the question; Read the next N · Open the table; then "Next ·
   51–100 — the first N not yet read, in the list's order · N calls · or 100"; each press newest first
   ("1–50 · today, 09:12 — Amina Otieno · 50 calls"); "Asked · when — who · kept in Discover"; and where the
   answers are, with Show the N at risk and Bring the column onto the list */
function readParts(r){
  const n = rdNextN(r), p = rdPlanOf(r, n > 50 ? 100 : 50);
  const size = typeof acSize === 'function' ? acSize() : 50, other = AC_SIZES_OF().find(x => x !== size);
  const nextN = Math.min(size, Math.max(0, r.total - r.read)), otherN = Math.min(other || size, Math.max(0, r.total - r.read));
  const acts = [];
  if (r.total > r.read) acts.push({ k: 'next', kind: 'accent', label: rdNextLabel(r, size), attrs: `data-rd-act="next" data-rd-n="${size}"` });
  else acts.push({ k: 'again', label: _rdT('ac_again'), attrs: 'data-rd-act="again"' });
  acts.push({ k: 'table', label: _rdT('rd_open_table'), attrs: 'data-rd-act="table"' });
  const where = p && p.pick.length ? (typeof askColWhereText === 'function' ? askColWhereText(Object.assign({}, p, { pick: p.pick.slice(0, nextN) })) : '') : _rdT('ac_th_where', { from: r.read + 1, to: r.read + nextN });
  const thread = [];
  if (r.total > r.read) thread.push(`<li><b>${_rdE(_rdT('rd_th_next', { where }))}</b><span>${_rdE(_rdT('rd_th_next_sub', { calls: _rdTn('ac_n_calls', nextN) }))}${other && otherN !== nextN ? ` · <button type="button" class="ac-link" data-rd-act="next" data-rd-n="${other}">${_rdE(_rdT('rd_th_or', { n: otherN }))}</button>` : ''}</span></li>`);
  for (const b of r.batches){
    const span = (b.from && b.to) ? (b.to - b.from + 1 === b.n ? _rdT('ac_th_where', { from: b.from, to: b.to }) : _rdT('ac_th_where_gap', { n: b.n, from: b.from })) : _rdTn('ac_n_contracts', b.n);
    const bits = [b.by, _rdTn('ac_n_calls', b.calls), b.stopped ? _rdT('ac_stopped_word') : ''].filter(Boolean).join(' · ');
    thread.push(`<li><b>${_rdE(span)} · ${_rdE(rdWhen(b.last || b.at))}</b><span>${_rdE(bits)}</span></li>`);
  }
  if (r.arrivals && r.arrivals.n) thread.push(`<li><b>${_rdE(_rdTn('rd_th_arrivals', r.arrivals.n))}</b><span>${_rdE(_rdTn('ac_n_calls', r.arrivals.calls))}${r.arrivals.last ? ` · ${_rdE(_rdT('ac_read_at', { when: rdWhen(r.arrivals.last) }))}` : ''}</span></li>`);
  if (r.asked && r.asked.at) thread.push(`<li><b>${_rdE(_rdT('rd_th_asked', { when: rdWhen(r.asked.at) }))}</b><span>${_rdE([r.asked.by, r.fact ? _rdT('ac_disc_fact') : r.kept ? _rdT('rd_th_kept') : _rdT('rd_chip_loose')].filter(Boolean).join(' · '))}</span></li>`);
  /* NO QUESTION COLUMN ON CONTRACTS (owner, 22 Nov 2026): "Bring the column onto the list" is gone; the at-risk
     contracts are still shown on the list, narrowed (regShowOnly) */
  const whereAns = r.risk ? `<p class="rd-where"><button type="button" class="ac-link" data-rd-act="risk">${_rdE(_rdTn('ac_chip_risk', r.risk))}</button></p>` : '';
  const body = `<section class="ins-sec rd-sec"><h3>${_rdE(_rdT('rd_sec_thread'))}</h3><ul class="rd-thread">${thread.join('')}</ul></section>
    ${whereAns ? `<section class="ins-sec rd-sec"><h3>${_rdE(_rdT('rd_sec_where'))}</h3>${whereAns}</section>` : ''}`;
  return { head: { eyebrow: `<span class="rd-eb">${_rdE(r.pack ? _rdT('rd_chip_pack', { n: r.pack.n }) : r.fact ? _rdT('ac_disc_fact') : _rdT('rd_eb_question'))}</span>`, title: r.name, sub: r.q ? `“${_rdE(r.q)}”` : '', acts }, body };
}
function AC_SIZES_OF(){ return (typeof AC_SIZES !== 'undefined' && Array.isArray(AC_SIZES)) ? AC_SIZES : [50, 100]; }
/* WITH NOTHING CHOSEN, Jambo says the page in words counted from it (no call) */
function rdJlSay(){
  const rows = _rd.rows || [], qs = rows.filter(r => !r.pack);
  const open = qs.filter(r => r.total > r.read).length, risk = qs.reduce((n, r) => n + (r.risk || 0), 0);
  const lines = [qs.length ? _rdTn('jl_rd_say_n', qs.length, { n: qs.length }) : _rdT('jl_rd_say_none')];
  if (open) lines.push(_rdTn('jl_rd_say_open', open, { n: open }));
  if (risk) lines.push(_rdTn('jl_rd_say_risk', risk, { n: risk }));
  const chips = [{ label: _rdT('dsc_chip_ask'), run: () => readsAskNew() }];
  const first = qs.find(r => r.total > r.read);
  if (first) chips.push({ label: rdNextLabel(first, rdSizeNow()), run: () => readsNext(first.key, rdSizeNow()) });
  return { lines: [_rdE(lines.join(' '))], chips, src: _rdT('jl_rd_src') };
}
function rdChoose(list, wide){
  if (wide && typeof insPick === 'function'){ _rd.sel = insPick(RD_SEAT, list.map(r => r.key)); }
  else if (!list.some(r => r.key === _rd.sel)) _rd.sel = list[0] ? list[0].key : null;
}
function rdSidePaint(wide){
  if (!wide || typeof insPaintPanel !== 'function') return;
  const r = _rd.sel ? rdFind(_rd.sel) : null;
  const base = { seat: RD_SEAT, jlSay: rdJlSay, jlWord: _rdT('jl_w_read') };
  if (r){ const p = readParts(r); insPaintPanel(Object.assign(base, { item: { id: r.key }, head: p.head, acts: p.head.acts, body: `<div class="rd-side" id="rd-side">${p.body}</div>` })); }
  else insPaintPanel(Object.assign(base, { empty: _rdT('rd_pick') }));
}
function rdRowsPaint(){
  const page = document.getElementById('rd-page');
  if (state.view !== 'reads' || !page){ if (state.view === 'reads') renderReads(); return; }
  if (_rd.table){ rdTablePaint(); return; }
  const wide = page.getAttribute('data-ins') === '1';
  const was = String(_rd.sel);
  const list = readsShown();
  rdChoose(list, wide);
  const sc = document.getElementById('rd-scroll');
  if (sc) sc.innerHTML = readsTableHtml(list);
  if (wide){ const tb = page.querySelector('.rd-t tbody'); if (tb) tb.setAttribute('data-ins-on', '1'); }
  const card = page.querySelector('.rd-card');
  if (card){
    const old = card.querySelector(`[data-lh-foot="${RD_SEAT}"]`), html = rdFootHtml(list);
    if (old){ if (!(typeof lhFootPut === 'function' && lhFootPut(old, html))){ if (html) old.outerHTML = html; else old.remove(); } }
    else if (html) card.insertAdjacentHTML('beforeend', html);
  }
  if (String(_rd.sel) !== was) rdSidePaint(wide);
}
/* THE PAGE READS WHAT THE SERVER KEPT: the questions counted (summary, every one) and the presses, both
   free; drawn at once from what is already known, drawn again when they land */
async function rdLoad(force){
  if (_rd.loading) return;
  if (!force && _rd.rows && Date.now() - _rd.at < 60000) return;
  _rd.loading = true;
  try {
    /* every question, kept or not (the folded line's own query), read here and kept here: Discover's fold is the Contracts panel's */
    /* the Contracts panel's own summary (and the packs behind it) is not what Discover draws: it is fetched beside, never
       waited for, so the list is not held up by a second trip (owner, 20 Nov 2026: "discover is still slow to loading") */
    if (typeof askColSummary === 'function') Promise.resolve(askColSummary()).catch((err) => { globalThis.hatiQuiet?.('views/reads:rdLoad (1)', err);});
    const [sum] = await Promise.all([api('columns/summary?all=1'), typeof askColReads === 'function' ? askColReads(true) : null]);
    _rd.asks = (sum && sum.asks) || [];
    if (typeof AC !== 'undefined' && AC.asks) _rd.asks.forEach(a => { AC.asks[a.id] = Object.assign(AC.asks[a.id] || {}, a); });
  } catch (_){ globalThis.hatiQuiet?.('views/reads:rdLoad (2)', _); _rd.asks = _rd.asks || []; }
  _rd.loading = false; _rd.at = Date.now();
  /* WHAT LANDED THE SAME IS NOT DRAWN AGAIN (the flash measure, 13 Nov 2026: Board → Discover drew the whole page a
     second time ~55 ms after arriving, with the very rows it had drawn from what was already known) */
  const was = rdRowsKey(_rd.rows);
  _rd.rows = rdRows();
  rdnAnswersAll();
  /* NEVER "LOADING…" FOR EVER (P-42 review, 22 Nov 2026): with no reads at all the rows land the same as they were drawn
     (none), so "the same, not drawn again" left the list saying it was loading for good. A page still saying so is drawn
     again once the load is back, whatever it found. */
  const waiting = typeof document !== 'undefined' && !!document.querySelector('#rd-page [data-dsn-loading]');
  if (state.view === 'reads' && (rdRowsKey(_rd.rows) !== was || waiting)) renderReads();
}
/* THE FOUND COLUMN IS ASKED FOR AS SOON AS THE READS ARE KNOWN, every read's questions in the one load (rdnAnswers
   gathers them), not after the list is drawn; a question already answered here asks for nothing */
function rdnAnswersAll(){
  const R = (typeof AC !== 'undefined' && AC.reads && Array.isArray(AC.reads.reads)) ? AC.reads.reads : [];
  R.forEach(r => (r && Array.isArray(r.askIds) ? r.askIds : []).forEach(k => rdnAnswers(k)));
}
/* DISCOVER IS READY BEFORE IT IS OPENED (owner, 20 Nov 2026: "discover is still slow to loading" — "blank page first then
   the columns fill in then the found column fills in last", 2–5 seconds on the live site). Each of those waits is a trip
   to the server taken only once the page was opened. So, once a sitting, a few seconds after the app has drawn and when
   the browser is idle, the reads, their counts and their answers are fetched quietly (free: no AI, nothing written; the
   server's walls as ever). Opening Discover then draws what is already here, and refreshes it behind as before. Not on
   a phone, and not while Discover is already in front (it loads itself). */
let _dsnWarmed = false;
function dsnWarm(){
  if (_dsnWarmed) return;
  if (typeof window.matchMedia === 'function' && window.matchMedia(typeof M_QUERY === 'string' ? M_QUERY : 'screen and (max-width:767px)').matches) return;
  _dsnWarmed = true;
  const go = () => { if (state.view !== 'reads') rdLoad(true); };
  const idle = () => (typeof requestIdleCallback === 'function') ? requestIdleCallback(go, { timeout: 8000 }) : setTimeout(go, 400);
  setTimeout(idle, 3000);
}
function rdRowsKey(rows){ try { return JSON.stringify(rows || null); } catch (_){ globalThis.hatiQuiet?.('views/reads:rdRowsKey', _); return String(Math.random()); } }
/* A PRESS STAYS WHERE IT WAS PRESSED (owner, 9 Nov 2026), on the list of reads too: a row press draws the page again
   (renderReads), so the list's scroll is put back where it stood — unless the page now shows something else (the list
   became a read's table, or the other way round), which starts at its top */
let _rdScrollMode = '';
function renderReads(o){
  const mode = _rd.table ? 't:' + _rd.table.key : 'list';
  const sc0 = document.querySelector('#rd-page #rd-scroll, #rd-page .cu-scroll');
  const top0 = sc0 && _rdScrollMode === mode && state.view === 'reads' ? sc0.scrollTop : 0;
  renderReadsDraw(o);
  _rdScrollMode = mode;
  if (top0){ const sc = document.querySelector('#rd-page #rd-scroll, #rd-page .cu-scroll'); if (sc) sc.scrollTop = top0; }
}
function renderReadsDraw(o){
  const host = document.getElementById('content'); if (!host) return;
  if (!_rd.rows){ _rd.rows = rdRows(); Promise.resolve(rdLoad(true)).catch(err => globalThis.hatiQuiet?.('views/reads:renderReadsDraw (1)', err)); }
  else if (Date.now() - _rd.at > 60000) Promise.resolve(rdLoad()).catch(err => globalThis.hatiQuiet?.('views/reads:renderReadsDraw (2)', err));
  const wide = typeof window.insFits === 'function' && insFits() && typeof window.insPaintPanel === 'function';
  const list = readsShown();
  if (_rdBack){ if (list.some(r => r.key === _rdBack)){ _rd.sel = _rdBack; if (typeof insSelect === 'function') insSelect(RD_SEAT, _rdBack); } if (_rd.rows && _rd.rows.length) _rdBack = null; }
  const nl = !_rd.table && (wide || _dsn.screen === 'new') && typeof window.newLookOn === 'function' && newLookOn();
  if (!nl) rdChoose(list, wide);
  const keep = document.activeElement && document.activeElement.id && document.activeElement.closest && document.activeElement.closest('#rd-page') ? document.activeElement.id : '';
  const caret = keep ? document.activeElement.selectionStart : null;
  rdHeadReg();
  const tr = _rd.table ? rdFind(_rd.table.key) : null;
  if (_rd.table && !tr && _rd.rows && _rd.rows.length && _rd.at) _rd.table = null;
  const P = tr ? rdTableHtml(tr) : null;
  const card = P ? `<section class="ins-card rd-card is-table" aria-label="${_rdE(tr.name)}">${P.head}<div class="ins-scroll rd-wrap scroll-thin" id="rd-scroll">${P.body}</div>${P.foot}</section>`
    : `<section class="ins-card rd-card" aria-label="${_rdE(_rdT('nav_reads'))}">
      <div class="ins-scroll rd-wrap scroll-thin" id="rd-scroll">${readsTableHtml(list)}</div>
      ${rdFootHtml(list)}
    </section>`;
  /* the new look (round 6, as drawn): its own page — kept questions and packs as one table, the panel reads the chosen one */
  if (!tr && (wide || _dsn.screen === 'new') && typeof window.newLookOn === 'function' && newLookOn()){ rdnRender(host, o); return; }
  host.innerHTML = `<div class="view-enter sap-page ins-page rd-page rd-ins${wide ? '' : ' is-narrow'}" id="rd-page" data-ins-page="reads" data-ins="${wide ? 1 : 0}"><style>${readsCss()}</style>
    ${tr && _rdScOn() ? '' : readsBandHtml()}
    <div class="ins-body">${card}${wide ? `<aside id="ins-panel" class="ins-panel" aria-label="${_rdE(_rdT('rd_panel_label'))}"></aside>` : ''}</div></div>`;
  if (wide && tr) rdTableSidePaint(tr);
  else if (wide){
    const tb = host.querySelector('.rd-t tbody'); if (tb) tb.setAttribute('data-ins-on', '1');
    rdSidePaint(true);
  }
  if (tr && !_rd.table.loaded) Promise.resolve(rdTableLoad()).catch(err => globalThis.hatiQuiet?.('views/reads:renderReadsDraw (3)', err));
  if (typeof lcPlace === 'function') lcPlace(RD_SEAT);
  if (keep && document.getElementById(keep)){ const el = document.getElementById(keep); el.focus(); try { if (caret != null) el.setSelectionRange(caret, caret); } catch (_){ globalThis.hatiQuiet?.('views/reads:renderReadsDraw (4)', _); /* not a text box */ } }
  readsWire();
  if (typeof setActiveNav === 'function') setActiveNav('reads');
  if (typeof insWatchWidth === 'function') insWatchWidth();
}
/* ---- READS, AS DRAWN (the new look, round 6) ----
   "Reads · 2 kept questions · 1 pack not yet run"; the box and the tabs Kept · Packs, what was spent this month;
   one table — Question (and what it is: kept, a column on Contracts, its rule), Answers (yes · no · not read, or
   the answers' own words), Read "5 of 7", Spent, and the row's one press (Read N more, or Open the table); the
   packs under their own line, each "Run on N · N calls"; the foot "A kept answer is never read again" and The
   read table. Every press is an existing door (readsNext, readsTableOpen, rdNewRead → New read). */
const _rdnLoading = new Set();
/* EVERY QUESTION ASKED FOR IN ONE GO, AND ONE REDRAW WHEN THEY LAND (owner, 20 Nov 2026: "fix Discover"): a page drawn
   asks rdnAnswers for each read's questions in turn; those asked while it is drawn are gathered and fetched together
   (askColLoadMany), and the page is drawn again once, not once per question */
let _rdnQueue = null;
/* A FETCH THAT CAME BACK EMPTY IS ASKED AGAIN, THEN SAID (owner, 22 Nov 2026: "the side panel says fetching the answers but
   nothing is happening"): a question was marked asked for good, so a failed load, a load sent before the contracts were
   known (no ids), or answers thrown away later (a rule changed: askColRuleSet) left "Fetching the answers…" for ever. Now
   a finished load lets the question go; one still without answers is asked again, a little later, RDN_TRIES times in all,
   and then the panel says it could not fetch them, with Try again (rdnRetry) — never a wait that does not end. */
const RDN_TRIES = 3, RDN_WAIT_MS = 1500;
const _rdnTries = new Map(), _rdnFailed = new Set();
function rdnFailed(askIds){ return (askIds || []).some(k => _rdnFailed.has(String(k))); }
function rdnRetry(askIds){
  (askIds || []).forEach(k => { _rdnFailed.delete(String(k)); _rdnTries.delete(String(k)); });
  rdnRedrawIfHere();
}
function rdnAnswers(askId){
  const A = (typeof AC !== 'undefined') ? AC : null; if (!A) return null;
  askId = String(askId);
  const got = A.ans && A.ans[askId];
  if (got){ _rdnTries.delete(askId); _rdnFailed.delete(askId); return got; }
  if (!_rdnLoading.has(askId) && !_rdnFailed.has(askId) && typeof window.askColLoadMany === 'function'){
    _rdnLoading.add(askId);
    if (!_rdnQueue){
      _rdnQueue = [];
      Promise.resolve().then(() => {
        const ks = _rdnQueue; _rdnQueue = null;
        const ids = (state.contracts || []).filter(c => c && !c.archived && !c._codeNamed).map(c => String(c.id));
        return Promise.resolve(ids.length ? window.askColLoadMany(ks, ids) : false).catch((err) => { globalThis.hatiQuiet?.('views/reads:rdnAnswers (1)', err); return false; }).then(() => {
          let again = 0;
          ks.forEach(k => {
            _rdnLoading.delete(k);
            if (A.ans && A.ans[k]) { _rdnTries.delete(k); return; }
            /* NOTHING ASKED IS NOT A FAILURE (review of 23 Nov 2026): with no contracts known yet nothing was fetched,
               so the try is not counted, and the page asks again a little later */
            if (!ids.length) { again = Math.max(again, 1); return; }
            const n = (_rdnTries.get(k) || 0) + 1; _rdnTries.set(k, n);
            if (n >= RDN_TRIES) _rdnFailed.add(k); else again = Math.max(again, n);
          });
          if (state.view !== 'reads') return;
          renderReads();
          /* asked again a little later (the contracts may still be on their way); the redraw asks for what is missing */
          if (again) setTimeout(rdnRedrawIfHere, RDN_WAIT_MS * again);
        });
      }).catch(err => globalThis.hatiQuiet?.('views/reads:rdnAnswers (2)', err));
    }
    _rdnQueue.push(String(askId));
  }
  return null;
}
function rdnRedrawIfHere(){ if (state.view === 'reads') renderReads(); }
/* READS, AS DRAWN (owner, 8 Nov 2026, the Reads & Contracts drawing, step 7): "Reads · N questions · N answers kept"
   and + Ask a question on one line; the box and All · On a list · Not finished; one table — Question (its name, its
   words under), Read "k of n", Answers (the top three and Not found), On the list of, Asked (by · when); the panel reads
   the chosen question: its answers, where it shows (Open · Remove, Add to a list), Read the other N, Delete question.
   No cost is said. Every press is an existing door (readsNext → New read, askColDelete). */
/* ANSWER COLOURS (owner's pick by name, 9 Nov 2026; the colour round): each answer wears its own tone as a soft chip (the
   same tone its bar has in the panel: the first answer green, the next amber, Not found grey), and "k of n" gets a thin
   progress bar under it */
const RDN_TONE = { yes: 'green', amb: 'amber', none: 'gray' };
const rdnProgHtml = (k, n) => `<span class="rdn-prog" aria-hidden="true"><i style="width:${n ? Math.round(Math.min(1, k / n) * 100) : 0}%"></i></span>`;
/* ═══ DISCOVER (owner, 12 Nov 2026; drawn first and picked: "The Legora Way", then "the flow you described") ═══
   The Reads page IS the Discover page now: one place for every question asked of the wording. The Contracts list's
   head carries a Discover pill where "+ Ask a column" stood (askColBtnHtml → discoverOpen); it lands here, and what
   is asked here is asked of the contracts that list shows as it is filtered (dscScope: askColShown, said in words by
   regScopeWords).
   THE TOP: "Discover" and its facts; ONE ask box with its one black button ("Ask N contracts", or "Ask the first K of
   N": a read still goes out a batch at a time, askColPlan); chips that only FILL the box — the packs, and questions
   the team asked but nobody kept; the tabs Kept · Packs · Every read.
   THE TABLE is Reads' own (Question · Read · Answers · On the list of · Asked). A row OPENS under itself (dscOpenHtml):
   its answers, the risky first, each with its light, the answer, the § and the words it was read from; a press on an
   answer puts THE PAPER in the panel (dscPaperHtml: the words lit in their own sentence, the neighbours dimmed), with
   Open this contract · Start redlining this clause above Jambo's box. Closed, the panel is the question's summary
   (rdnPanelPaint: answers, where it shows, Read the rest, Keep, Delete question).
   WHILE JAMBO READS (AC.busy, the same run as everywhere: askColAskHere → askColReadRun) the question's row leads the
   table, each answer lands under it, the panel shows the paper of the contract just read, and Stop stands in the ask
   box; stopped, the same button reads the rest (askColCarryOn). Nothing is filed into any contract. */
const DSC_OPEN_MAX = 7, DSC_LIVE_MAX = 6, DSC_TURN_MS = 1400, DSC_CHIPS = 4, DSC_SLICE = 280;
const _dsc = { q: '', askId: null, pack: null, open: null, pick: null, say: '', fix: null, starting: false, liveCid: null, liveAt: 0, t: 0, turnT: 0, text: new Map() };
const _dscAC = () => (typeof AC !== 'undefined') ? AC : null;
const _dscMay = () => typeof askColMay !== 'function' || askColMay();
/* A DISCOVER READ TAKES UP TO 100 A PRESS (owner, 15 Nov 2026: "extend the reading limit to 100 contracts"): the most the
   server reads in one press (COLUMN_MAX = AC_MAX), never the 50 the older column door may remember */
const DSN_READ_MAX = 100;
/* P-42 review (22 Nov 2026): "read 50 or 100 a press" is the reader's choice again (the drawing's 50 | 100), 100 until chosen,
   for this sitting; never more than DSN_READ_MAX */
const DSN_SIZES = [50, DSN_READ_MAX];
const _dscSize = () => (DSN_SIZES.includes(_dsn.size) ? _dsn.size : DSN_READ_MAX);
/* THE CONTRACTS THE ASK GOES TO: the Contracts list as it is filtered now, and that said in words */
/* how many of them the next press reads: the first not yet read, a batch at most (a typed question is new to all) */
/* THE WORDS A CONTRACT'S ANSWER WAS READ FROM, IN THEIR PLACE: the contract's plain wording (its record read whole
   once, ensureFull, as opening it does; kept for the sitting), the quote found in it, its own sentence and a little
   of what stands before and after. Null while it is fetched or where the wording cannot be had: the quote is shown. */
function dscTextOf(cid){
  const k = String(cid);
  if (_dsc.text.has(k)) return _dsc.text.get(k);
  const c = (typeof getContract === 'function') ? getContract(k) : null;
  if (!c){ _dsc.text.set(k, ''); return ''; }
  _dsc.text.set(k, null);
  const read = () => dscPlain(c);
  Promise.resolve((typeof ensureFull === 'function') ? ensureFull(c) : null).catch((err) => { globalThis.hatiQuiet?.('views/reads:dscTextOf', err);}).then(() => { _dsc.text.set(k, read()); discoverLive(true); }).catch(err => globalThis.hatiQuiet?.('views/reads:dscTextOf (chain)', err));
  return null;
}
/* the wording with its paragraphs kept (contractPlainText runs them together): an upload's read text as it was read,
   else the drawn body with a line break after every block. Reads only. */
function dscPlain(c){
  try {
    if (typeof isUpload === 'function' && isUpload(c)) return String((c.upload && c.upload.extractedText) || '');
    if (typeof docBody !== 'function') return (typeof contractPlainText === 'function') ? String(contractPlainText(c) || '') : '';
    const host = document.createElement('div'); host.innerHTML = docBody(c, { marks: false });
    host.querySelectorAll('input').forEach(i => i.replaceWith(document.createTextNode(i.value || i.getAttribute('value') || '')));
    host.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,tr,section,article,blockquote').forEach(el => el.insertAdjacentText('afterend', '\n'));
    host.querySelectorAll('br').forEach(el => el.replaceWith(document.createTextNode('\n')));
    return host.textContent || '';
  } catch (_){ globalThis.hatiQuiet?.('views/reads:dscPlain', _); return ''; }
}
/* THE QUOTE IN ITS PLACE: its own paragraph (the words before and after it there), and the paragraph on each side */
/* ONE FINDER for a quote in the wording (dscSlice's one paper and dscPaperAllHtml's many places agree): the
   paragraphs, where the quote starts and ends in their run-together text, and its first and last paragraph */
function dscLocate(text, quote){
  const lines = String(text || '').split(/\n+/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const q = String(quote || '').replace(/\s+/g, ' ').trim();
  if (!lines.length || q.length < 6) return null;
  const flat = lines.join(' '), low = flat.toLowerCase();
  let i = low.indexOf(q.toLowerCase()), len = q.length;
  if (i < 0 && q.length > 48){ i = low.indexOf(q.slice(0, 48).toLowerCase()); if (i >= 0) len = Math.min(q.length, flat.length - i); }
  if (i < 0) return null;
  const end = Math.min(flat.length, i + len);
  let pos = 0, la = -1, lb = -1; const starts = [];
  lines.forEach((ln, k) => { starts.push(pos); if (la < 0 && i < pos + ln.length + 1) la = k; if (lb < 0 && end <= pos + ln.length + 1) lb = k; pos += ln.length + 1; });
  if (la < 0) la = 0; if (lb < la) lb = lines.length - 1;
  return { lines, starts, flat, i, end, la, lb };
}
function dscSlice(text, quote){
  const L = dscLocate(text, quote); if (!L) return null;
  const { lines, starts, flat, i, end, la, lb } = L;
  let pre = flat.slice(starts[la], i), post = flat.slice(end, starts[lb] + lines[lb].length);
  /* a paper with no paragraphs is one long line: keep the sentence, not the page */
  if (pre.length > DSC_SLICE * 2){ const cut = pre.lastIndexOf('. ', pre.length - 2); pre = '\u2026 ' + (cut >= 0 && pre.length - cut < DSC_SLICE * 2 ? pre.slice(cut + 2) : pre.slice(-DSC_SLICE).replace(/^\S*\s/, '')); }
  if (post.length > DSC_SLICE * 2){ const cut = post.indexOf('. '); post = (cut >= 0 && cut < DSC_SLICE * 2 ? post.slice(0, cut + 1) : post.slice(0, DSC_SLICE).replace(/\s\S*$/, '')) + ' \u2026'; }
  let before = la > 0 ? lines[la - 1] : '', after = lb < lines.length - 1 ? lines[lb + 1] : '';
  if (before.length > DSC_SLICE) before = '\u2026 ' + before.slice(-DSC_SLICE).replace(/^\S*\s/, '');
  if (after.length > DSC_SLICE) after = after.slice(0, DSC_SLICE).replace(/\s\S*$/, '') + ' \u2026';
  return { before, pre, hit: flat.slice(i, end), post, after };
}
function dscPaperHtml(askId, cid){
  const A = _dscAC(), a = A ? ((A.ans[askId] || {})[cid] || null) : null;
  const c = (typeof getContract === 'function') ? getContract(cid) : null;
  if (!c) return `<div class="dsc-paper"><div class="dsc-sheet"><p class="dsc-none">${_rdE(_rdT('dsc_paper_gone'))}</p></div></div>`;
  const num = a && typeof askColClauseNo === 'function' ? askColClauseNo(a) : '';
  const quote = a && a.found ? String(a.quote || '').trim() : '';
  let body;
  if (!a) body = `<p class="dsc-none">${_rdE(_rdT('dsc_paper_wait'))}</p>`;
  else if (a.noWording) body = `<p class="dsc-none">${_rdE(_rdT('ac_no_wording'))}</p>`;
  else if (!quote) body = `<p class="dsc-none">${_rdE(_rdT(a.found ? 'ac_no_quote' : 'dsc_paper_nowords'))}</p>`;
  else {
    const text = dscTextOf(cid), sl = text ? dscSlice(text, quote) : null;
    const lead = sl ? sl.pre.replace(/^\u2026\s*/, '') : '';
    /* THE NUMBER ONCE (owner, 19 Nov 2026: "fix the doubled clause number"): not when the paragraph says it, nor when
       the line above it (the clause's heading, "5. Termination") already does */
    const says = t => !!t && (t.startsWith(num + ' ') || t.startsWith(num + '.'));
    const head = sl ? String(sl.before || '').replace(/^…\s*/, '').replace(/^§\s*/, '') : '';
    const sec = num && !says(lead) && !says(head) ? `<b class="dsc-sec">${_rdE(num)}</b> ` : '';
    body = sl ? `${sl.before ? `<p class="dsc-dim">${_rdE(sl.before)}</p>` : ''}<p>${sec}${_rdE(sl.pre)}<mark>${_rdE(sl.hit)}</mark>${_rdE(sl.post)}</p>${sl.after ? `<p class="dsc-dim">${_rdE(sl.after)}</p>` : ''}`
      : `<p>${sec}<mark>${_rdE(quote)}</mark></p>`;
  }
  const kind = (typeof cKind === 'function') ? cKind(c) : '';
  return `<div class="dsc-paper" data-dsc-paper="${_rdE(cid)}"><div class="dsc-sheet"><h4>${_rdE(String(c.name || kind || _rdRef(c)))}</h4><div class="dsc-pt">${_rdE([c.counterparty, _rdRef(c)].filter(Boolean).join(' · '))}</div>${body}</div></div>`;
}
/* EVERY PLACE THE ANSWERS WERE READ (owner, 19 Nov 2026: "All 4 should be there"): a read of several questions shows
   every found answer's words on ONE paper, in the paper's own order. Quotes in one paragraph, or in paragraphs that
   touch, share one place; each place opens with the paragraph before it (its heading) in ink and names the questions
   it answers above it; places far apart are parted by a gap. A quote the wording no longer holds word for word is
   still shown, as quoted. `focus` (an answer pressed) marks the place to land on. Reads only, like dscPaperHtml. */
function dscPaperAllHtml(askIds, cid, focus){
  const ids = (askIds || []).filter(Boolean);
  if (ids.length < 2) return dscPaperHtml(ids[0], cid);
  const A = _dscAC(), c = (typeof getContract === 'function') ? getContract(cid) : null;
  if (!c) return `<div class="dsc-paper"><div class="dsc-sheet"><p class="dsc-none">${_rdE(_rdT('dsc_paper_gone'))}</p></div></div>`;
  const nameOf = k => ((typeof AC !== 'undefined' && AC.asks && AC.asks[k]) || {}).name || '';
  const got = ids.map(k => ({ k, a: A ? ((A.ans[k] || {})[cid] || null) : null }));
  const found = got.map(x => ({ k: x.k, a: x.a, q: x.a && x.a.found ? String(x.a.quote || '').trim() : '' })).filter(x => x.q);
  const text = found.length ? dscTextOf(cid) : '';
  let body;
  if (!found.length) body = `<p class="dsc-none">${_rdE(_rdT(got.some(x => x.a) ? 'dsc_paper_nowords' : 'dsc_paper_wait'))}</p>`;
  else if (text === null) body = `<p class="dsc-none">${_rdE(_rdT('dsc_paper_wait'))}</p>`;
  else {
    const placed = [], loose = [];
    found.forEach(h => { const L = text ? dscLocate(text, h.q) : null; if (L) placed.push(Object.assign(h, L)); else loose.push(h); });
    placed.sort((x, y) => x.i - y.i);
    const groups = [];
    placed.forEach(h => { const from = Math.max(0, h.la - 1), g = groups[groups.length - 1];
      if (g && from <= g.to + 1){ g.to = Math.max(g.to, h.lb); g.hits.push(h); } else groups.push({ from, to: h.lb, hits: [h] }); });
    const cut = (t, keepEnd) => t.length <= DSC_SLICE * 2 ? _rdE(t)
      : keepEnd ? '… ' + _rdE(t.slice(-DSC_SLICE).replace(/^\S*\s/, '')) : _rdE(t.slice(0, DSC_SLICE).replace(/\s\S*$/, '')) + ' …';
    const lineHtml = (L, k, hits) => {
      const s0 = L.starts[k], line = L.lines[k], e0 = s0 + line.length;
      const ms = hits.filter(h => h.i < e0 && h.end > s0).map(h => ({ a: Math.max(h.i, s0) - s0, b: Math.min(h.end, e0) - s0, k: h.k })).sort((x, y) => x.a - y.a);
      if (!ms.length) return null;
      const runs = []; ms.forEach(m => { const r = runs[runs.length - 1]; if (r && m.a <= r.b){ r.b = Math.max(r.b, m.b); r.ks.push(m.k); } else runs.push({ a: m.a, b: m.b, ks: [m.k] }); });
      let out = '', at = 0;
      runs.forEach((r, n) => { out += n === 0 ? cut(line.slice(at, r.a), true) : _rdE(line.slice(at, r.a));
        out += `<mark data-dsc-mark="${_rdE(r.ks.join(' '))}">${_rdE(line.slice(r.a, r.b))}</mark>`; at = r.b; });
      return out + cut(line.slice(at), false);
    };
    const parts = groups.map(g => {
      const L = g.hits[0], ks = g.hits.map(h => h.k), first = Math.min(...g.hits.map(h => h.la)), on = focus && ks.includes(focus);
      const names = [...new Set(ks.map(nameOf).filter(Boolean))].join(' · ');
      let rows = '';
      for (let k = g.from; k <= g.to; k++){
        const marked = lineHtml(L, k, g.hits);
        if (marked != null) rows += `<p>${marked}</p>`;
        else if (k < first) rows += `<p class="dsc-head">${cut(L.lines[k], false)}</p>`;
        else rows += `<p>${cut(L.lines[k], false)}</p>`;
      }
      return `<div class="dsc-place${on ? ' is-focus' : ''}" data-dsc-place="${_rdE(ks.join(' '))}"${on ? ' data-dsc-focus' : ''}>${names ? `<div class="dsc-q">${_rdE(names)}</div>` : ''}${rows}</div>`;
    });
    loose.forEach(h => { const num = typeof askColClauseNo === 'function' ? askColClauseNo(h.a) : '', on = focus === h.k;
      parts.push(`<div class="dsc-place${on ? ' is-focus' : ''}" data-dsc-place="${_rdE(h.k)}"${on ? ' data-dsc-focus' : ''}>${nameOf(h.k) ? `<div class="dsc-q">${_rdE(nameOf(h.k))}</div>` : ''}<p>${num ? `<b class="dsc-sec">${_rdE(num)}</b> ` : ''}<mark data-dsc-mark="${_rdE(h.k)}">${_rdE(h.q)}</mark></p></div>`); });
    body = parts.join('<div class="dsc-gap" aria-hidden="true">⋯</div>');
  }
  const kind = (typeof cKind === 'function') ? cKind(c) : '';
  return `<div class="dsc-paper" data-dsc-paper="${_rdE(cid)}"><div class="dsc-sheet"><h4>${_rdE(String(c.name || kind || _rdRef(c)))}</h4><div class="dsc-pt">${_rdE([c.counterparty, _rdRef(c)].filter(Boolean).join(' · '))}</div>${body}</div></div>`;
}
/* ONE ANSWER, ONE LINE: its light, the agreement, the answer, the § and the words; its one act at the end */
const _dscRank = t => t === 'ruby' ? 0 : t === 'amber' ? 1 : t === 'none' ? 2 : 3;
/* the row a read in flight leads the table with: its question, how far it got, its answers as they land */
/* the paper turns to the contract just read, no faster than a person can look (DSC_TURN_MS) */
function dscLiveTurn(){
  const A = _dscAC(), b = A && A.busy; if (!b){ _dsc.liveCid = null; return; }
  const got = (b.askId && A.ans[b.askId]) || {}, done = (b.doneIds || []).filter(id => got[id]);
  const last = done[done.length - 1] || null;
  if (!last || last === _dsc.liveCid) return;
  const wait = DSC_TURN_MS - (Date.now() - _dsc.liveAt);
  if (!_dsc.liveCid || wait <= 0){ _dsc.liveCid = last; _dsc.liveAt = Date.now(); return; }
  if (!_dsc.turnT) _dsc.turnT = setTimeout(() => { _dsc.turnT = 0; discoverLive(true); }, wait + 20);
}
/* THE DISCOVER PAGE IS THE NEW DISCOVER'S FOUR SCREENS (owner, 15 Nov 2026) */
function rdnRender(host, o){ dsnRender(host, o); }
/* THE PANEL HAS THREE FACES: the paper of the contract just read (a read in flight), the paper an open question's
   chosen answer was read from, and — nothing open — the question's summary */
function dscPaperLinksHtml(askId, cid){
  return `<button type="button" class="jb-way" data-dsc-open="${_rdE(cid)}" data-dsc-ask="${_rdE(askId)}">${_rdE(_rdT('dsc_l_open'))}</button><button type="button" class="jb-way" data-dsc-redline="${_rdE(cid)}" data-dsc-ask="${_rdE(askId)}">${_rdE(_rdT('dsc_l_redline'))}</button>`;
}
/* THE PAGE IS DRAWN AGAIN AS ANSWERS LAND (askcolumn.js calls this): at most every 400ms, at once where asked */
function discoverLive(now){
  if (typeof state === 'undefined' || state.view !== 'reads' || typeof document === 'undefined' || !document.querySelector('#rd-page.dsc-page')) return;
  if (_rd.table) return;
  if (_dsc.t){ if (!now) return; clearTimeout(_dsc.t); _dsc.t = 0; }
  _dsc.t = setTimeout(() => { _dsc.t = 0; if (state.view === 'reads' && !_rd.table) renderReads(); }, now ? 0 : 400);
}
/* THE ONE WAY IN: the Contracts list's Discover pill, "discover" typed, the Guide's row — all land here */
function discoverOpen(){
  _dsc.say = ''; _dsc.fix = null; _rd.table = null;
  if (!(typeof AC !== 'undefined' && AC.busy)){ _dsn.screen = 'list'; _dsn.cid = null; _dsn.picked = false; }
  if (state.view !== 'reads' && typeof setView === 'function') setView('reads'); else renderReads();
}
function dscSay(msg){ _dsc.say = String(msg || ''); renderReads(); }
/* A QUESTION TURNED DOWN: JAMBO'S PANEL SAYS WHY AND HOW TO ASK IT (owner, 15 Nov 2026, the Legora way). The panel
   turns to his face — your sentence quoted with the words that ask for a list marked, one plain line, and questions one
   contract can answer, each saying what comes back. A press on one only puts it in the question box (the read is still
   the reader's press on Read); your own words are kept and one press puts them back. Written by rule, no Jambo call
   (askColReword), so the panel opens by itself — a folded panel is opened for it. */
const DSN_FIX_GET = { yesno: 'dsn_fix_get_yesno', date: 'dsn_fix_get_date', year: 'dsn_fix_get_year', say: 'dsn_fix_get_say' };
function dsnFixAlts(f){
  if (!f.general) return f.alts;
  return [['dsn_fix_g1', 'say'], ['dsn_fix_g2', 'yesno'], ['dsn_fix_g3', 'say']].map(x => ({ q: _rdT(x[0]), kind: x[1] }));
}
function dsnFixSet(q){
  const f = (typeof askColReword === 'function') ? askColReword(q) : { hit: '', alts: [], general: true };
  _dsc.fix = { yours: String(q || '').trim(), hit: f.hit || '', general: !!f.general, used: null }; _dsc.fix.alts = dsnFixAlts(f);
  try { if (typeof jlFolded === 'function' && jlFolded() && typeof jlFoldSet === 'function') jlFoldSet(false); } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnFixSet', _);}
  dscSay(dsnFixSayWords());
}
function dsnFixSayWords(){ const f = _dsc.fix; return f ? (f.general ? _rdT('dsn_fix_say_g') : _rdTn('dsn_fix_say', f.alts.length)) : ''; }
function dsnFixUse(i){ const f = _dsc.fix, a = f && f.alts[i]; if (!a) return; f.used = i; _dsc.q = a.q; _dsc.askId = null; _dsc.pack = null; _dsc.say = ''; renderReads(); const q = document.getElementById('dsc-q'); if (q) q.focus(); }
function dsnFixBack(){ const f = _dsc.fix; if (!f) return; f.used = null; _dsc.q = f.yours; _dsc.askId = null; dscSay(dsnFixSayWords()); const q = document.getElementById('dsc-q'); if (q) q.focus(); }
function dsnFixShut(){ _dsc.fix = null; dscSay(''); }
function dsnFixKeptHtml(){
  const f = _dsc.fix; if (!f || f.used == null) return '';
  const y = f.yours.length > 56 ? f.yours.slice(0, 54).trim() + '…' : f.yours;
  return `<div class="dsc-say dsn-fix-kept"><span>${_rdE(_rdT('dsn_fix_yours', { q: y }))}</span> <button type="button" class="ac-link" data-dsn-fix-back>${_rdE(_rdT('dsn_fix_put_back'))}</button></div>`;
}
function dsnFixHtml(){
  const f = _dsc.fix, at = f.hit ? f.yours.toLowerCase().indexOf(f.hit.toLowerCase()) : -1;
  const yours = at < 0 ? _rdE(f.yours) : `${_rdE(f.yours.slice(0, at))}<mark>${_rdE(f.yours.slice(at, at + f.hit.length))}</mark>${_rdE(f.yours.slice(at + f.hit.length))}`;
  const rows = f.alts.map((a, i) => { const t = `<span class="dsn-fix-t"><span>${_rdE(a.q)}</span><small>${_rdE(_rdT(DSN_FIX_GET[a.kind] || 'dsn_fix_get_say'))}</small></span>`;
    return f.used === i ? `<div class="dsn-fix-row is-in">${t}<span class="dsn-fix-in">${_rdE(_rdT('dsn_fix_in'))} · <button type="button" class="ac-link" data-dsn-fix-back>${_rdE(_rdT('dsn_fix_undo'))}</button></span></div>`
      : `<button type="button" class="dsn-fix-row" data-dsn-fix-use="${i}">${t}<span class="dsn-fix-a">${_rdE(_rdT('dsn_fix_use'))}</span></button>`; }).join('');
  /* P-42 review (as drawn): what the next press reads is said once, on the page under the box (dsnNewHtml); Count them
     instead stays after a suggestion is used */
  return `<div class="dsn-fix"><div class="dsn-fix-who"><span class="dsn-fix-mark" aria-hidden="true">${typeof icon === 'function' ? icon('sparkle', 'w-3 h-3') : ''}</span>${_rdE(_rdT('dsn_fix_tab'))}</div>
    <blockquote class="dsn-fix-yours">“${yours}”</blockquote>
    <p class="dsn-fix-said">${_rdE(_rdT(f.general ? 'dsn_fix_said_g' : 'dsn_fix_said'))}</p>
    <p class="dsl-h dsn-fix-like">${_rdE(_rdT('dsn_fix_like'))}</p><div class="dsn-fix-rows">${rows}</div>
    <button type="button" class="ac-link dsn-fix-count" data-dsn-fix-count>${_rdE(_rdT('dsn_fix_count'))}</button></div>`;
}
/* ASK: what the box holds (typed words, a team question brought back, or a pack), of the list Contracts shows */
/* Go to the words on the contract's own paper (askColLandOn, the Stakes' lander); redlining opens the contract's
   Redlines through the one door (openRedlineWorkbench: its walls, its blanks question) once the paper is up */
function dscLand(askId, cid, redline){
  const A = _dscAC(), a = A ? ((A.ans[askId] || {})[cid] || null) : null;
  const quote = a && a.found ? String(a.quote || '') : '';
  if (typeof askColLandOn === 'function') askColLandOn(cid, quote); else if (typeof regOpenContract === 'function') regOpenContract(cid);
  if (!redline || typeof openRedlineWorkbench !== 'function') return;
  let n = 0;
  const tick = () => {
    const here = typeof pdContract === 'function' && pdContract() && String(pdContract().id) === String(cid) && document.getElementById('ig-canvas');
    if (here){ openRedlineWorkbench(cid); return; }
    if (++n < 40) setTimeout(tick, 100);
  };
  setTimeout(tick, 150);
}
/* ═══ THE NEW DISCOVER (owner, 14–15 Nov 2026; drawn on photos of the real pages, artifact V69F7v1fg4XdJw3eWcU8TG;
   "For start, use SAP way but the question should be at the top like in Legora way … Results SAP way", then "push both
   and build the new discover") ═══
   FOUR SCREENS, ONE ENGINE. (1) THE LANDING PAGE — every read the team has run, one dated row each (When · Question ·
   Where · Read · Found · By), filters Folder · Question · Asked by · When; a press chooses a read (its summary in the
   panel), a second press opens its results; New read is the one black button. (2) NEW READ — the question on top in one
   box with the one black button, packs and questions asked before as chips that only fill it, then Folder · Status ·
   Party and the folders to tick (All contracts, or any of them; how much each has been read before is a green bar);
   the panel adds the choice up. (3) WHILE IT READS — its own screen: the progress line, a table that fills one contract
   at a time, the paper just read in the panel, Stop; at the end, Open the results. (4) THE RESULTS — the answers of THAT
   ONE read: a full-width search bar, coloured tiles that filter, the table, the paper of the chosen row in the panel.
   The read is the same as ever (askColAskHere → askColReadRun: 50 or 100 at a time, Stop, nothing filed); what this adds
   is WHERE it was asked (AC.scope while Discover is in front; the read's record keeps `where` and `of`). */
const DSN_WHEN_DAYS = { d7: 7, d30: 30, d90: 90 };
const DSN_TILES = 4;
const _dsnTone = t => (t === 'none' || !t) ? 'gray' : t;
const _dsnChip = (t, w) => (typeof listChipHtml === 'function') ? listChipHtml(_dsnTone(t), w) : _rdE(w);
const _dsnLive = () => (typeof state !== 'undefined' && Array.isArray(state.contracts) ? state.contracts : [])
  .filter(c => c && c.id && !c.archived && !c._codeNamed && !(typeof jamboOnPress === 'function' && jamboOnPress(c)) && (typeof canAccessFolder !== 'function' || !c.folder || canAccessFolder(c.folder)));
const _dsnFolderName = fid => (typeof FOLDERS !== 'undefined' && FOLDERS[fid] && FOLDERS[fid].name) || fid;
const _dsnSigned = c => (typeof negoExecuted === 'function') ? !!negoExecuted(c) : c.status === 'Signed';
/* THE FOLDERS ONE CAN ASK: each with its live contracts, in the company's own order */
function dsnFolders(){
  const live = _dsnLive();
  return Object.keys((typeof FOLDERS !== 'undefined' && FOLDERS) || {}).filter(f => typeof canAccessFolder !== 'function' || canAccessFolder(f))
    .map(fid => ({ fid, name: _dsnFolderName(fid), cs: live.filter(c => c.folder === fid) })).filter(x => x.cs.length);
}
/* WHAT THE NEW READ GOES TO: the folders ticked (or all), narrowed by status and party, in the list's own order */
function dsnChosen(){
  const all = _dsn.pick.has('all') || !_dsn.pick.size;
  let cs = _dsnLive().filter(c => all || _dsn.pick.has(c.folder));
  if (_dsn.status === 'signed') cs = cs.filter(_dsnSigned); else if (_dsn.status === 'open') cs = cs.filter(c => !_dsnSigned(c));
  if (_dsn.party) cs = cs.filter(c => String(c.counterparty || '').trim() === _dsn.party);
  return { ids: cs.map(c => String(c.id)), where: all ? ['all'] : [..._dsn.pick] };
}
/* THE READS, ONE ROW EACH (the server's record, counted inside what this person may see) */
function dsnRuns(){
  const R = (typeof AC !== 'undefined' && AC.reads && Array.isArray(AC.reads.reads)) ? AC.reads.reads : [];
  return R.filter(r => r && r.n > 0 && Array.isArray(r.askIds) && r.askIds.length);
}
const dsnRun = id => dsnRuns().find(r => r.id === id) || null;
function dsnRunName(r){
  if (r.packId) return _rdT('rdn_pack', { name: r.packName || _rdT('dsn_pack'), n: r.askIds.length });
  const a = (typeof AC !== 'undefined' && AC.asks) ? AC.asks[r.askIds[0]] : null;
  return (r.names && r.names[0]) || (a && (a.name || a.question)) || _rdT('dsn_question');
}
const dsnRunQuestion = r => { const a = (typeof AC !== 'undefined' && AC.asks) ? AC.asks[r.askIds[0]] : null; return r.packId ? (r.names || []).join(' · ') : ((a && a.question) || ''); };
/* WHERE A READ WAS ASKED: the folders it was given (an older read, without them, says the folders its contracts are in) */
function dsnRunWhere(r){
  const w = Array.isArray(r.where) && r.where.length ? r.where : null;
  if (w && w.includes('all')) return _rdT('dsn_all_contracts');
  const fids = w || [...new Set((r.ids || []).map(id => { const c = typeof getContract === 'function' ? getContract(id) : null; return c && c.folder; }).filter(Boolean))];
  return fids.map(_dsnFolderName).join(', ') || '—';
}
/* how many were chosen: the record's own count */
/* WHAT IS LEFT OF A READ (owner, 16 Nov 2026: "the 'read the x left' button is not working"): the contracts in the
   read's folders that still have no answer to its question(s) — never "chosen minus read this time", which counted
   contracts an earlier read had already answered, so the button offered a read of nothing and nothing happened. The
   same contracts Read the N left then reads (dsnAsk(more): the read's folders, any status, any party). null while the
   answers are still loading: no number is guessed. */
function dsnRunLeft(r){
  if (!r || !Array.isArray(r.askIds) || !r.askIds.length) return 0;
  const got = r.askIds.map(k => rdnAnswers(k));
  if (got.some(g => !g)) return null;
  const w = Array.isArray(r.where) && r.where.length ? r.where : ['all'];
  return _dsnLive().filter(c => w.includes('all') || w.includes(c.folder)).map(c => String(c.id)).filter(id => got.some(g => !g[id])).length;
}
function dsnRunOf(r){
  if (r.of) return r.of;
  /* an older read kept no count: its folders now, else every contract this person may see (as the old page counted) */
  const w = Array.isArray(r.where) && r.where.length && !r.where.includes('all') ? new Set(r.where) : null;
  return Math.max(r.n, w ? _dsnLive().filter(c => w.has(c.folder)).length : rdTotal());
}
/* THE ANSWERS OF ONE READ: its contracts, each with the answer to each of its questions (null while they load) */
function dsnRunRows(r){
  const got = r.askIds.map(k => rdnAnswers(k));
  if (got.some(g => !g)) return null;
  return (r.ids || []).map(id => ({ id, c: typeof getContract === 'function' ? getContract(id) : null, a: r.askIds.map((k, i) => got[i][id] || null) }))
    .filter(x => x.c && x.a.some(Boolean));
}
/* WHAT A READ FOUND, in one chip: the risky first, then the unclear, else nothing unusual */
function dsnFound(rows){
  if (!rows) return '';
  const t = rows.map(x => x.a.map((a, i) => a ? _rdTone(a) : '')).flat();
  const ruby = t.filter(x => x === 'ruby').length, amber = t.filter(x => x === 'amber').length;
  return ruby ? _dsnChip('ruby', _rdTn('dsn_look', ruby)) : amber ? _dsnChip('amber', _rdTn('dsn_unclear', amber)) : _dsnChip('green', _rdT('dsn_nothing'));
}
/* THE ANSWERS GROUPED BY WHAT THEY SAY (the tiles and the panel): biggest first, Not found last */
/* THE TILES' COLOURS (owner, 15 Nov 2026: "only one card is showing … they are all grey"): ruby, amber and green keep
   their meaning; one question's plain facts (Sweden, Kenya, 30 days) each take a quiet colour of their own, the biggest
   first, and the chip in the table wears its tile's colour. A PACK is tiled by what the read found across its questions:
   To look at · Unclear · Nothing unusual · Not found (each contract in exactly one). */
const DSN_FACT_TONES = ['violet', 'pink', 'steel'];
const _dsnMeans = t => ['ruby', 'amber', 'green', 'steel'].includes(t);
function dsnGroups(rows){
  if (!rows) return [];
  if (rows.length && rows[0].a.length > 1){
    const B = { risk: [], amber: [], ok: [], none: [] };
    rows.forEach(x => { const t = x.a.map(a => a ? _rdTone(a) : 'none');
      (t.includes('ruby') ? B.risk : t.includes('amber') ? B.amber : x.a.some(a => a && a.found && !a.noWording) ? B.ok : B.none).push(x.id); });
    return [['risk', 'dsn_t_look', 'ruby'], ['amber', 'dsn_t_unclear', 'amber'], ['ok', 'dsn_nothing', 'green'], ['none', 'ac_not_found', 'gray']]
      .filter(([k]) => B[k].length).map(([k, w, c]) => ({ k: 'g:' + k, l: _rdT(w), n: B[k].length, t: c, c, ids: B[k] }));
  }
  const by = new Map();
  rows.forEach(x => { const a = x.a[0]; const found = a && a.found && !a.noWording; const l = found ? String(a.answer || '').trim() || _rdT('ac_not_found') : _rdT('ac_not_found');
    const k = found ? 'g:' + l.toLowerCase() : 'g:none'; const g = by.get(k) || { k, l, n: 0, t: found ? _rdTone(a) : 'none', ids: [] }; g.n++; g.ids.push(x.id); by.set(k, g); });
  const G = [...by.values()], nf = G.filter(g => g.k === 'g:none'), rest = G.filter(g => g.k !== 'g:none').sort((a, b) => _dscRank(a.t) - _dscRank(b.t) || b.n - a.n);
  let f = 0;
  rest.forEach((g, i) => { g.c = _dsnMeans(g.t) ? g.t : (i < DSN_TILES && f < DSN_FACT_TONES.length ? DSN_FACT_TONES[f++] : 'gray'); });
  nf.forEach(g => { g.c = 'gray'; });
  const out = rest.slice(0, DSN_TILES).concat(nf);
  out.toneOf = new Map(G.map(g => [g.k, g.c]));
  return out;
}
/* the colour one answer's chip wears: its tile's (one question), its meaning or quiet grey (a pack) */
function dsnChipTone(a, G){
  if (!a || !a.found || a.noWording) return 'gray';
  const k = 'g:' + (String(a.answer || '').trim() || _rdT('ac_not_found')).toLowerCase();
  if (G && G.toneOf && G.toneOf.has(k)) return G.toneOf.get(k);
  const t = _rdTone(a); return _dsnMeans(t) ? t : 'gray';
}
/* SORT BY A COLUMN (owner, 15 Nov 2026: "sort the columns by pressing on the header"): a press sorts A to Z, the same
   press again Z to A; until one is pressed the risky answers lead */
const dsnSortTh = (k, w) => { const on = _dsn.sort && _dsn.sort.k === k, d = on ? _dsn.sort.dir : 0;
  return `<th${on ? ` aria-sort="${d > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" class="dsn-th${on ? ' is-on' : ''}${d < 0 ? ' is-desc' : ''}" data-dsn-sort="${_rdE(k)}" title="${_rdE(_rdT('dsn_sort_tip', { col: w }))}"><span>${_rdE(w)}</span><i aria-hidden="true"></i></button></th>`; };
function dsnSortVal(x, k){
  if (k === 'name') return _rdName(x.c);
  if (k === 'no') return _rdRef(x.c);
  if (k === 'party') return _dsnParty(x.c);
  if (k === 'folder') return _dsnFolderName(x.c.folder);
  if (k === 'says'){ const a = x.a[0]; return a && a.found ? ((typeof askColClauseNo === 'function' ? askColClauseNo(a) : '') + ' ' + (a.quote || '')) : '\uffff'; }
  const i = k === 'ans' ? 0 : Number(String(k).slice(1)), a = x.a[i];
  return a && a.found && !a.noWording ? _rdWord(a) : '\uffff';
}
const dsnSteps = on => `<div class="dsn-steps" aria-hidden="true">${['dsn_step_q', 'dsn_step_where', 'dsn_step_read', 'dsn_step_res'].map((k, i) => `${i ? '<em></em>' : ''}<span class="${i === on ? 'is-on' : i < on ? 'is-done' : ''}"><i>${i < on ? '✓' : i + 1}</i>${_rdE(_rdT(k))}</span>`).join('')}</div>`;
const dsnSel = (key, label, opts, cur) => `<label class="dsn-f"><span>${_rdE(label)}</span><select data-dsn-f="${key}">${opts.map(([v, w]) => `<option value="${_rdE(v)}"${v === cur ? ' selected' : ''}>${_rdE(w)}</option>`).join('')}</select></label>`;
const dsnPage = (inner, cls) => `<div class="view-enter sap-page ap-page is-ins apn-page cun-page rdn-page dsc-page dsn-page${cls ? ' ' + cls : ''}" id="rd-page" data-ins-page="reads" data-ins="1" data-dsn-screen="${_dsn.screen}">
    <div class="ap-body is-ins"><section class="ap-card apn-card dsn-card">${inner}</section><aside id="ins-panel" class="ins-panel" aria-label="${_rdE(_rdT('rd_panel_label'))}"></aside></div></div>`;

/* JAMBO'S PANEL ON DISCOVER, THE LEGORA WAY (owner's pick, 15 Nov 2026: "Discover will be one of the centre pieces of
   the platform. Make it stand out but not too much"; "No purple"; "Now build the Legora way for discover"). Nothing
   boxed, one quiet list. The colour comes from Discover itself: the yellow of the words found (--hl-yes, the same as
   while it reads) and the answers' own red, amber and green (dsnGroups, the results page's tiles). Every number and
   sentence is COUNTED from the read's own answers, with no Jambo call; every press is one the page already has
   (data-dsn-open, -more, -keep, -del, -clear, data-dsc-q, #dsn-new), plus an answer opening the results on its own tile
   (data-dsn-gopen) and an example question filling the box (data-dsl-eg; it reads nothing). The reading's faces, the
   results' paper, a pack being built and "how to ask it" stay as built. */
const DSL_DOCS_SHOWN = 3, DSL_ASKED_SHOWN = 3, DSL_EGS = ['dsn_fix_g1', 'dsn_fix_g2', 'dsn_fix_g3'];
/* "Fetching the answers…" while they are on their way; once the asking has given up, says so with Try again */
function rdnWaitHtml(askIds, cls){
  if (!rdnFailed(askIds)) return `<p class="${cls}" data-dsn-loading>${_rdE(_rdT('dsc_loading'))}</p>`;
  return `<p class="${cls}" data-dsn-failed>${_rdE(_rdT('dsc_load_failed'))} <button type="button" class="dsl-a" data-dsn-refetch="${_rdE((askIds || []).join(','))}">${_rdE(_rdT('act_load_retry'))}</button></p>`;
}
const _dslDot = c => `<i class="dsl-dot is-${_rdE(c || 'gray')}" aria-hidden="true"></i>`;
const _dslQuote = a => {
  const q = String((a && a.quote) || '').trim(); if (!q) return '';
  return `<p class="dsl-quote">“${(typeof dsnYesMarked === 'function') ? dsnYesMarked(a) : _rdE(q)}”</p>`;
};
const _dslWhere = (c, a) => { const n = (typeof askColClauseNo === 'function') ? askColClauseNo(a) : ''; return [c ? (c.counterparty || _rdName(c)) : '', n ? '§ ' + n : ''].filter(Boolean).join(' · '); };
function dslSample(lbl){
  return `<div class="dsl-sec"><p class="dsl-lbl">${_rdE(lbl)}</p><p class="dsl-quote">“${_rdE(_rdT('dsl_eg_before'))}<mark class="dsn-yes">${_rdE(_rdT('dsl_eg_mark'))}</mark>${_rdE(_rdT('dsl_eg_after'))}”</p>`
    + `<p class="dsl-back">${_dslDot('green')}<b>${_rdE(_rdT('dsl_eg_answer'))}</b><span>${_rdE(_rdT('dsl_eg_what'))}</span></p></div>`;
}
/* the read chosen on the list of reads (P-42, the Legora + Stripe way, no cards): its badges (Done or N left; kept as a
   column on Contracts), the question, where · by · when; "N need a look. K of N within your rule"; a RING of found
   against chosen beside the answers as bars (each bar opens the results on its own answers, data-dsn-gopen); the one
   to look at, quoted with its §; Open the results; Keep and Delete as quiet links. Counted from the read's own
   answers, no AI. */
const DSL_BARS = 5;
function dsnRingHtml(num, den, tone, word){
  const R = 28, L = 2 * Math.PI * R, off = den > 0 ? L * (1 - Math.max(0, Math.min(1, num / den))) : L;
  return `<svg class="dsn-ring is-${_rdE(tone)}" viewBox="0 0 72 72" aria-hidden="true"><circle class="dsn-rb" cx="36" cy="36" r="${R}"/><circle class="dsn-rf" cx="36" cy="36" r="${R}" stroke-dasharray="${L.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 36 36)"/><text x="36" y="38" text-anchor="middle">${num}/${den}</text><text class="dsn-rw" x="36" y="51" text-anchor="middle">${_rdE(word)}</text></svg>`;
}
function dslReadHtml(r, o){
  const stopped = !!(o && o.stopped), may = _dscMay(), rows = dsnRunRows(r), of = dsnRunOf(r);
  let left = dsnRunLeft(r) || 0;
  if (stopped && o.left != null) left = o.left;
  const ask = (typeof AC !== 'undefined' && AC.asks) ? AC.asks[r.askIds[0]] : null, q = dsnRunQuestion(r), name = dsnRunName(r);
  const tags = `<div class="dsl-tags">${stopped ? dsnBadge('amber', _rdTn('dsn_stopped_left', left), true) : left ? dsnBadge('amber', _rdTn('dsn_n_left', left), true) : rows ? dsnBadge('green', _rdT('dsn_done')) : ''}${!stopped && _dsnKeptOf(r) ? dsnBadge('green', _rdT('dsl_kept_col')) : ''}${r.packId ? dsnBadge('steel', _rdTn('dsn_questions', r.askIds.length)) : ''}</div>`;
  /* P-42 REVIEW (22 Nov 2026, as drawn): the question in the body's own type, not the serif; under it where · by · when;
     the parts parted by hairlines */
  const head = `<div class="dsl-hd">${tags}<h3 class="dsl-title">${_rdE(r.packId ? name : (q || name))}</h3>${stopped ? '' : `<p class="dsl-eb">${_rdE([dsnRunWhere(r), r.by ? _rdT('dsl_asked_by', { name: r.by }) : '', dsnDay(r.last || r.at)].filter(Boolean).join(' · '))}</p>`}</div>`;
  /* stopped, "read them" reads what the stop left (askColCarryOn, as Read the N left on the page); else the rest of the read */
  const more = left && may ? (stopped ? `<button type="button" class="dsl-a" data-dsn-carry>${_rdE(_rdT('dsl_read_them'))}</button>` : `<button type="button" class="dsl-a" data-dsn-more="${_rdE(r.id)}">${_rdE(_rdT('dsl_read_them'))}</button>`) : '';
  const opens = !!(r.id && dsnRun(r.id));
  if (!rows) return `<div class="dsl dsl6">${head}${rdnWaitHtml(r.askIds, 'dsl-say')}</div>`;
  const G = dsnGroups(rows), tone = x => x.a.map((a, i) => a ? _rdTone(a, r.askIds[i]) : 'none');
  const need = rows.filter(x => tone(x).some(t => t === 'ruby' || t === 'amber')).length;
  const found = rows.filter(x => x.a.some(a => a && a.found && !a.noWording)).length, fine = Math.max(0, found - need), rule = !r.packId && ask && ask.rule;
  const most = Math.max(1, ...G.map(g => g.n));
  const bars = G.slice(0, DSL_BARS).map(g => `<button type="button" class="dsl-brow"${opens ? ` data-dsn-gopen="${_rdE(r.id)}" data-dsn-gtab="${_rdE(g.k)}"` : ' disabled'} title="${_rdE(g.l)}"><span class="dsl-bl">${_rdE(g.l)}</span><u aria-hidden="true"><i class="is-${_rdE(g.c || 'gray')}" style="width:${Math.round(g.n / most * 100)}%"></i></u><b>${g.n}</b></button>`).join('');
  /* stopped: the ring counts what was READ of the read's own number (as drawn, "8/13 read") */
  const ringNum = stopped ? Math.max(0, of - left) : found;
  const fig = `<div class="dsl-fig">${dsnRingHtml(ringNum, of, left ? 'amber' : 'green', _rdT(stopped ? 'dsn_ring_read' : 'dsl_ring_found'))}<div class="dsl-bars">${bars}</div></div>`;
  if (stopped) return `<div class="dsl dsl6 is-stopped">${head}<div class="dsl-sec is-rule">${G.length ? fig : ''}${left ? `<p class="dsl-say is-small">${_rdE(_rdTn('dsl_left', left))}${more ? ' ' + more : ''}</p>` : ''}</div></div>`;
  const say = `<b class="${need ? 'is-ruby' : ''}">${_rdE(need ? _rdTn('dsl_need', need) : _rdT('dsl_need_none'))}</b> ${_rdE(_rdT(rule ? 'dsl_fine_rule' : 'dsl_fine', { k: fine, n: rows.length }))}`
    + (left ? ` ${_rdE(_rdTn('dsl_left', left))}${more ? ' ' + more : ''}` : '');
  /* the one to look at: the first answer out of the rule (else unclear), named, quoted, its § after (as drawn) */
  const L = dsnLookOf(r, rows), num = L && typeof askColClauseNo === 'function' ? askColClauseNo(L.a) : '';
  const lookHtml = L ? `<div class="dsl-sec is-rule"><p class="dsl-h">${_rdE(_rdT('dsl_lookone'))}</p><button type="button" class="dsl-look1" data-dsn-gopen="${_rdE(r.id)}" data-dsn-gtab="all"><b>${_rdE(_rdName(L.x.c))}</b> · <span class="dsl-lq">“${(typeof dsnYesMarked === 'function') ? dsnYesMarked(L.a) : _rdE(L.a.quote)}”</span>${num ? ` <span class="dsl-ls">§ ${_rdE(num)}</span>` : ''}</button>` : '';
  /* Keep is the results' own (each question's column head: one door); Delete question has no other door, so it stays here, quiet */
  const del = may && !r.packId ? `<p class="dsl-foot"><button type="button" class="dsl-a is-quiet" data-dsn-del="${_rdE(r.id)}">${_rdE(_rdT('rdn2_delete'))}</button></p>` : '';
  return `<div class="dsl dsl6">${head}<div class="dsl-sec is-rule"><p class="dsl-say is-small">${say}</p>${G.length ? fig : ''}</div>${lookHtml || '<div class="dsl-sec is-rule">'}`
    + `<button type="button" class="dsl-go is-small" data-dsn-open="${_rdE(r.id)}">${_rdE(_rdT('dsn_open_results'))}</button></div>` + del + '</div>';
}
/* nothing read yet (or nothing chosen) */
function dslEmptyHtml(){
  return `<div class="dsl"><p class="dsl-eb">${_rdE(_rdT('nav_reads'))}</p><h3 class="dsl-title is-sans">${_rdE(_rdT('dsl_none_t'))}</h3><p class="dsl-say is-small">${_rdE(_rdT('dsl_none_s'))}</p>`
    + `<div class="dsl-sec is-rule">${dslSample(_rdT('dsl_eg_lbl'))}</div><div class="dsl-sec is-rule"><p class="dsl-say is-small">${_rdT('dsl_steps')}</p>`
    + (_dscMay() ? `<button type="button" class="dsl-go is-small" data-dsn-new>${_rdE(_rdT('dsn_new'))}</button>` : '') + '</div></div>';
}
/* New read (P-42 review, 22 Nov 2026, as drawn): what this press reads and what waits — the SAME count the button and the
   ticks say (dsnPlan: a question or pack already answered for some is read only where it is not); what will be read, three
   by name; what was asked here before (each question once); questions one contract can answer */
function dslNewHtml(){
  const ch = dsnChosen(), p = dsnPlan(ch.ids), n = ch.ids.length, later = Math.max(0, p.unread - p.size), all = ch.where.includes('all');
  const before = Math.max(0, n - p.unread), now = Math.min(p.unread, p.size);
  const say = !n ? _rdE(_rdT('dsl_new_s0')) : !p.unread ? _rdE(_rdT('dsl_new_s_done'))
    : later ? `${_rdE(_rdTn('dsl_new_first', p.size))} ${_rdE(_rdTn('dsl_new_wait', later))}`
    : before ? `${_rdE(_rdTn('dsl_new_some', now, { n: now }))} ${_rdE(_rdTn('dsl_new_before', before, { n: before }))}`
    : `${_rdE(_rdTn('dsl_new_all', n))} ${_rdE(_rdT('dsl_new_none_wait'))}`;
  const cs = ch.ids.map(id => (typeof getContract === 'function' ? getContract(id) : null)).filter(Boolean);
  const open = !!_dsn.allDocs, shown = open ? cs : cs.slice(0, DSL_DOCS_SHOWN), rest = cs.length - DSL_DOCS_SHOWN;
  const parties = new Set(cs.map(c => String(c.counterparty || '').trim()).filter(Boolean)).size;
  const where = all ? _rdT('dsn_all_contracts') : ch.where.map(_dsnFolderName).join(', ');
  const docs = cs.length ? `<div class="dsl-sec is-rule"><p class="dsl-h">${_rdE(_rdT('dsl_will_read', { where }))}</p><div class="dsl-docs${open ? ' is-open' : ''}">`
    + shown.map(c => `<div class="dsl-doc"><b>${_rdE([_rdName(c), c.counterparty || ''].filter(Boolean).join(' · '))}</b></div>`).join('')
    + (rest > 0 ? `<div class="dsl-doc is-more"><button type="button" class="dsl-a" data-dsl-all aria-expanded="${open}">${_rdE(open ? _rdT('dsl_fewer') : _rdTn('dsl_more', rest))}</button><span>${_rdE(_rdTn('dsl_parties', parties))}</span></div>` : '')
    + '</div></div>' : '';
  const idSet = new Set(ch.ids), seen = new Set();
  const asked = n ? (_rd.rows || []).filter(r => !r.pack && r.q && !(typeof askColIsPortfolio === 'function' && askColIsPortfolio(r.q))).filter(r => { const k = _rdKey(r.q); if (seen.has(k)) return false; seen.add(k); return true; }).map(r => {
    const got = rdnAnswers(r.askIds[0]) || {}; const k = Object.keys(got).filter(id => idSet.has(id) && got[id]).length; return { r, k }; }).filter(x => x.k > 0).slice(0, DSL_ASKED_SHOWN) : [];
  const askedHtml = asked.length ? `<div class="dsl-sec is-rule"><p class="dsl-h">${_rdE(_rdT('dsl_asked'))}</p><div class="dsl-asked">` + asked.map(({ r, k }) =>
    `<p class="dsl-ask${_dsc.askId === r.askIds[0] ? ' is-on' : ''}"><button type="button" class="dsl-a" data-dsc-q="${_rdE(r.askIds[0])}" title="${_rdE(r.q)}">${_rdE(r.q)}</button><span> · ${_rdE(_rdT('rdn_of', { k, n }))}${r.by ? ' · ' + _rdE(String(r.by).split(/\s+/)[0]) : ''}</span></p>`).join('') + '</div></div>' : '';
  const egs = _dscMay() ? `<div class="dsl-sec is-rule"><p class="dsl-h">${_rdE(_rdT('dsl_eg_ask'))}</p><div class="dsl-egs">${DSL_EGS.map((k, i) => `<button type="button" class="dsl-a dsl-eg" data-dsl-eg="${i + 1}">${_rdE(_rdT(k))}</button>`).join('')}</div></div>` : '';
  const clear = !all ? `<p class="dsl-foot is-say">${_rdE(_rdT('dsl_clear_say'))} <button type="button" class="dsl-a" data-dsn-clear>${_rdE(_rdT('dsn_clear'))}</button></p>` : '';
  return `<div class="dsl"><p class="dsl-eb">${_rdE(_rdT('dsn_your_read'))}</p><h3 class="dsl-title is-sans">${_rdE(n ? _rdTn('dsl_new_t', n) : _rdT('dsl_new_t0'))}</h3>`
    + `<p class="dsl-say is-small">${say}</p>${docs}${askedHtml}${egs}${clear}</div>`;
}
/* (1) THE LANDING PAGE */
/* P-42, DISCOVER THE LEGORA + STRIPE WAY (owner's pick 21 Nov 2026: "I want all the current features and content present
   on discover but the design should be changed"; "L+S with the reading room"). Every feature below is today's; only the
   frame changes. ALL READS: the title alone and New read; ONE ask box under it (it only FILLS New read: nothing is read
   until the press there); chips All · Kept with their counts, then the four filters as "+ filter" chips (Folder ·
   Question · Asked by · When; set, a chip says its value with its ×); one calm table — Question (and its kept mark) ·
   Status as a soft badge (Done, or "N left") · Answered as a small bar of found against chosen · To look at (a red
   badge, else "Nothing unusual") · Where · By · When. A press chooses (the panel), a second opens the results. */
const _dsnKeptOf = r => { if (!r || r.packId) return false; const a = (typeof AC !== 'undefined' && AC.asks) ? AC.asks[r.askIds[0]] : null; return !!(a && a.kept); };
function dsnListShown(){
  const f = _dsn.f, now = Date.now(), days = DSN_WHEN_DAYS[f.when];
  return dsnRuns().filter(r => (!f.folder || (Array.isArray(r.where) ? (r.where.includes(f.folder) || r.where.includes('all')) : (r.ids || []).some(id => { const c = getContract(id); return c && c.folder === f.folder; })))
    && (!f.ask || r.askIds.includes(f.ask) || r.packId === f.ask) && (!f.by || r.byId === f.by)
    && (!days || now - Date.parse(r.last || r.at) <= days * 864e5) && (_dsn.ltab !== 'kept' || _dsnKeptOf(r)));
}
/* a "+ filter" chip: unset, it opens a small menu of the values the reads hold; set, it reads "Name: value ×" */
function dsnFChip(key, label, opts, cur){
  const hit = cur && opts.find(o => o[0] === cur);
  if (hit) return `<button type="button" class="apn-chip is-set" data-dsn-fset="${_rdE(key)}" data-v="" title="${_rdE(_rdT('dsn_f_clear'))}">${_rdE(label)}: ${_rdE(hit[1])} <span aria-hidden="true">×</span></button>`;
  if (!opts.length) return '';
  return `<span class="apn-rule-w"><button type="button" class="apn-chip is-add" data-dsn-fopen aria-expanded="false">+ ${_rdE(label)}</button><span class="apn-rule-menu" hidden>${opts.map(([v, w]) => `<button type="button" data-dsn-fset="${_rdE(key)}" data-v="${_rdE(v)}">${_rdE(w)}</button>`).join('')}</span></span>`;
}
/* the answers of a read, counted: found against chosen; the risky; what is left */
function dsnRunCount(r){
  const rows = dsnRunRows(r); if (!rows) return null;
  const tone = x => x.a.map((a, i) => a ? _rdTone(a, r.askIds[i]) : 'none');
  return { rows, found: rows.filter(x => x.a.some(a => a && a.found && !a.noWording)).length,
    look: rows.filter(x => tone(x).includes('ruby')).length, unclear: rows.filter(x => !tone(x).includes('ruby') && tone(x).includes('amber')).length };
}
const dsnBadge = (tone, w, dot) => `<span class="apn-st is-${_rdE(tone)}">${dot ? '<i></i>' : ''}${_rdE(w)}</span>`;
function dsnStatusHtml(r){
  const left = dsnRunLeft(r);
  if (left == null) return '<span class="apn-none-c">…</span>';
  return left ? dsnBadge('amber', _rdTn('dsn_n_left', left), true) : dsnBadge('green', _rdT('dsn_done'));
}
/* THE ONE TO LOOK AT in a read (the list's chosen row and its panel say the same one): the first answer out of the rule,
   else unclear, else — for the row's quoted line only — the first answer with words; null while the answers load */
function dsnLookOf(r, rows, anyFound){
  rows = rows || dsnRunRows(r); if (!rows) return null;
  const tone = x => x.a.map((a, i) => a ? _rdTone(a, r.askIds[i]) : 'none');
  const x = rows.find(y => tone(y).includes('ruby')) || rows.find(y => tone(y).includes('amber')) || (anyFound ? rows.find(y => y.a.some(a => a && a.found && a.quote)) : null);
  if (!x) return null;
  const a = x.a.find((y, i) => y && y.quote && ['ruby', 'amber'].includes(_rdTone(y, r.askIds[i]))) || x.a.find(y => y && y.found && y.quote) || null;
  return a ? { x, a } : null;
}
/* THE DAY A READ RAN, as the drawing says it: "today", else "18 Nov" (the time is in the panel) */
function dsnDay(at){
  const d = new Date(at || ''); if (!Number.isFinite(d.getTime())) return '';
  const iso = x => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  if (iso(d) === iso(new Date())) return _rdT('dsn_today');
  try { return d.toLocaleDateString(typeof langLocale === 'function' ? langLocale() : undefined, { day: 'numeric', month: 'short' }); } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnDay', _); return String(at).slice(0, 10); }
}
/* where a read was asked, short: the first folder and "+N" (the whole list in its title) */
function dsnWhereShort(r){
  const all = dsnRunWhere(r), parts = all.split(', ');
  return `<span class="dsn-wh"><span>${_rdE(parts[0])}</span>${parts.length > 1 ? `<b>+${parts.length - 1}</b>` : ''}</span>`;
}
function dsnListHtml(){
  const runs = dsnRuns(), shown = dsnListShown();
  if (_dsn.sel && !shown.some(r => r.id === _dsn.sel)) _dsn.sel = null;
  if (!_dsn.sel && shown[0]) _dsn.sel = shown[0].id;
  const asks = [...new Map(runs.map(r => [r.packId || r.askIds[0], dsnRunQuestion(r) && !r.packId ? dsnRunQuestion(r) : dsnRunName(r)])).entries()];
  const people = [...new Map(runs.map(r => [r.byId, r.by])).entries()].filter(([k]) => k);
  const kept = runs.filter(_dsnKeptOf).length;
  const qs = new Set(runs.flatMap(r => r.askIds)).size;
  const tabs = [['all', _rdT('ctf_tab_all'), runs.length], ['kept', _rdT('rdn_tab_kept'), kept]];
  const chips = tabs.map(t => `<button type="button" class="apn-tab is-chip${(_dsn.ltab || 'all') === t[0] ? ' is-on' : ''}${(_dsn.ltab || 'all') === t[0] && t[0] !== 'all' ? ' is-narrow' : ''}" data-dsn-ltab="${t[0]}">${_rdE(t[1])} <span>${t[2]}</span></button>`).join('')
    + dsnFChip('folder', _rdT('dsn_f_folder'), dsnFolders().map(x => [x.fid, x.name]), _dsn.f.folder)
    + dsnFChip('ask', _rdT('dsn_f_question'), asks, _dsn.f.ask)
    + dsnFChip('by', _rdT('dsn_f_by'), people, _dsn.f.by)
    + dsnFChip('when', _rdT('dsn_f_when'), [['d7', _rdT('dsn_f_7')], ['d30', _rdT('dsn_f_30')], ['d90', _rdT('dsn_f_90')]], _dsn.f.when === 'all' ? '' : _dsn.f.when)
    + (runs.length ? `<span class="apn-sp"></span><span class="dsn-newest">${_rdE(_rdT('dsn_newest'))}</span>` : '');
  /* P-42 REVIEW (22 Nov 2026, as drawn): a row says THE QUESTION (a pack its name and count); the chosen row carries the
     words of the one to look at with their § under it; When is the day ("today", "18 Nov") */
  const row = r => { const C = dsnRunCount(r), of = dsnRunOf(r), q = dsnRunQuestion(r), name = dsnRunName(r), sel = r.id === _dsn.sel;
    const title = r.packId ? name : (q || name);
    const ans = C ? `<span class="dsn-abar"><u aria-hidden="true"><i class="${dsnRunLeft(r) ? 'is-amber' : ''}" style="width:${of ? Math.round(Math.min(1, C.found / of) * 100) : 0}%"></i></u><span>${C.found}/${of}</span></span>` : '<span class="apn-none-c">…</span>';
    const look = !C ? '<span class="apn-none-c">…</span>' : C.look ? dsnBadge('ruby', _rdTn('dsn_look', C.look)) : C.unclear ? dsnBadge('amber', _rdTn('dsn_unclear', C.unclear)) : `<span class="apn-none-c">${_rdE(_rdT('dsn_nothing'))}</span>`;
    const L = sel && C ? dsnLookOf(r, C.rows, true) : null, num = L && typeof askColClauseNo === 'function' ? askColClauseNo(L.a) : '';
    const quote = L ? `<div class="dsn-rq">${num ? `§ ${_rdE(num)} · ` : ''}“${_rdE(String(L.a.quote || '').trim())}”</div>` : '';
    const by = String(r.by || '').trim();
    return `<tr class="dsn-row${sel ? ' is-sel' : ''}" data-dsn-run="${_rdE(r.id)}" tabindex="0"><td><div class="dsn-qline"><span class="cun-name" title="${_rdE(title)}">${_rdE(title)}</span>${_dsnKeptOf(r) ? `<span class="dsn-kept">✓ ${_rdE(_rdT('rdn_kept'))}</span>` : ''}</div>${quote}</td>
    <td>${dsnStatusHtml(r)}</td><td>${ans}</td><td>${look}</td><td class="rdn-c" title="${_rdE(dsnRunWhere(r))}">${dsnWhereShort(r)}</td><td class="rdn-c" title="${_rdE(by)}">${_rdE(by.split(/\s+/)[0] || '')}</td><td class="rdn-c dsn-when" title="${_rdE(rdWhen(r.last || r.at))}">${_rdE(dsnDay(r.last || r.at))}</td></tr>`; };
  /* WHEN SOMETHING LOADS, SOMETHING MOVES: before the reads have come back once, the list says it is loading, never "no
     reads yet" — and once the page's own load has come back (even with nothing), it never says loading again (P-42:
     the empty list stuck on "Loading…", 20 Nov 2026; the load that finds nothing draws again, rdLoad) */
  const loading = !(typeof AC !== 'undefined' && AC.reads) && !_rd.at;
  const may = _dscMay();
  const facts = [_rdT('dsn_line'), _rdTn('dsn_n_reads', runs.length), _rdTn('dsn_questions', qs)].join(' · ');
  const alerts = _dsn.lview === 'alerts';
  const top = `<div class="cun-head rdn-head dsn-lhead"><h2 class="ctf-h">${_rdE(_rdT('nav_reads'))}</h2>${dsnLTabsHtml(runs.length)}<span class="dsn-facts">${_rdE(loading ? _rdT('dsn_line') : alerts ? _rdT('amw_line_list') : facts)}</span><span class="apn-sp"></span>
      <button type="button" class="ui-btn ui-btn-primary dsn-newb" id="dsn-new"><span aria-hidden="true">+</span> ${_rdE(_rdT('dsn_new'))}</button></div>
    <label class="apn-ask dsn-lask">${typeof icon === 'function' ? icon('sparkle', 'w-4 h-4') : ''}<input id="dsn-ask" type="text" autocomplete="off" spellcheck="true" placeholder="${_rdE(_rdT('dsc_ph'))}" value="${_rdE(_dsn.ask || '')}"${may ? '' : ' readonly'}><button type="button" class="ui-btn ui-btn-primary ui-btn-sm" data-dsn-askgo${may ? '' : ` disabled title="${_rdE(_rdT('ac_btn_viewer'))}"`}>${_rdE(_rdT('dsn_ask_go'))}</button></label>
    ${alerts ? '' : `<div class="apn-bar dsn-bar">${chips}</div>`}`;
  if (alerts) return top + amwListHtml();
  /* NO READS AT ALL (as drawn): no table head over nothing, one quiet dashed box that says so */
  if (!loading && !runs.length) return top + `<div class="dsn-empty" data-dsn-empty><b>${_rdE(_rdT('dsn_none_t'))}</b><span>${_rdE(_rdT('dsn_none_s'))}</span></div>`;
  const body = shown.length ? shown.map(row).join('') : loading
    ? `<tr data-dsn-loading><td colspan="7" class="apn-none">${typeof busyHtml === 'function' ? busyHtml(_rdT('loading')) : _rdE(_rdT('loading'))}</td></tr>`
    : `<tr><td colspan="7" class="apn-none">${_rdE(_rdT('dsn_none_here'))}</td></tr>`;
  return top + `<div class="cu-scroll"><table class="apn-table cun-table rdn-table dsn-table dsn-ltable is-ls"><colgroup><col style="width:34%" data-floor="200"><col style="width:10%" data-floor="84"><col style="width:13%" data-floor="104"><col style="width:12%" data-floor="96"><col style="width:14%" data-floor="96"><col style="width:9%" data-floor="64"><col style="width:8%" data-floor="60"></colgroup>
      <thead><tr><th>${_rdE(_rdT('rdn_c_q'))}</th><th>${_rdE(_rdT('dsn_f_status'))}</th><th>${_rdE(_rdT('dsn_c_answered'))}</th><th>${_rdE(_rdT('dsn_t_look'))}</th><th>${_rdE(_rdT('dsn_c_where'))}</th><th>${_rdE(_rdT('dsn_c_by'))}</th><th class="dsn-when">${_rdE(_rdT('dsn_c_when'))}</th></tr></thead>
      <tbody>${body}</tbody></table>
    ${shown.length ? `<p class="dsn-lfoot">${_rdE(_rdT('dsn_list_foot'))}</p>` : ''}</div>`;
}
function dsnListPanel(){
  const r = _dsn.sel ? dsnRun(_dsn.sel) : null;
  return r ? dslReadHtml(r) : dslEmptyHtml();
}
/* (2) NEW READ */
function dsnTeamRead(cs){
  const rows = (_rd.rows || []).filter(r => !r.pack);
  let q = 0, top = null;
  const ids = new Set(cs.map(c => String(c.id))), hit = new Set();
  rows.forEach(r => { const got = rdnAnswers(r.askIds[0]); if (!got) return; let n = 0; Object.keys(got).forEach(id => { if (ids.has(id) && got[id]){ hit.add(id); n++; } });
    if (n){ q++; if (!top || n > top.k) top = { k: n, name: r.name || r.q || '' }; } });
  /* the question read most here names the bar (as drawn, "liability cap · 7 of 8"), the others counted in its title */
  return { k: hit.size, q, n: cs.length, top };
}
function dsnPlan(ids){
  const size = _dscSize(); let unread = ids.length;
  try {
    /* words typed that are a question already asked count as that question (the read would read only what it has not) */
    const key = q => String(q || '').trim().replace(/\s+/g, ' ').toLowerCase(), A = _dscAC();
    const same = !_dsc.askId && _dsc.q && A && A.asks ? Object.values(A.asks).find(x => x && key(x.question) === key(_dsc.q)) : null;
    const askIds = _dsc.pack ? ((typeof askColPackAskIds === 'function') ? askColPackAskIds(_dsc.pack) : []) : (_dsc.askId ? [_dsc.askId] : same ? [same.id] : []);
    if (askIds.length && typeof askColUnread === 'function') unread = askColUnread(askIds, ids).length;
  } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnPlan', _); unread = ids.length; }
  return { size, unread, pick: Math.min(size, unread) };
}
/* THE PACKS, EACH ITS OWN CHIP (P-42 review, 22 Nov 2026, as drawn: "Due diligence · 5 ▾ · Renewals · 3 · Liability · 2"):
   a chip only FILLS the box (nothing is read until Read); the first carries ▾, which opens every pack in one pop-up
   (dsnPackPopHtml) with its own Ask this pack, Edit · Delete on yours, + Save these questions as a pack */
const DSN_PACK_CHIPS = 3;
const _dsnPkName = p => _rdT('dsn_pk_chip', { name: p.name, n: (p.questions || []).length });
function dsnPackRowHtml(){
  const P = _dsnPacks(); if (!P.length) return '';
  const cur = dsnPackCur(), list = [cur].concat(P.filter(p => p !== cur)).filter(Boolean).slice(0, DSN_PACK_CHIPS), open = !!_dsn.pkMenu;
  return list.map((p, i) => { const on = !!(_dsc.pack && _dsc.pack.id === p.id);
    const chip = `<button type="button" class="apn-chip dsn-pkc${on ? ' is-on' : ''}${_dsn.pkFresh === p.id ? ' is-fresh' : ''}" data-dsc-pack="${_rdE(p.id)}" aria-pressed="${on}">${_rdE(_dsnPkName(p))}</button>`;
    return i ? chip : `<span class="dsn-pk${on ? ' is-on' : ''}">${chip.replace('apn-chip dsn-pkc', 'apn-chip dsn-pkc is-first')}<button type="button" class="dsn-pk-v" data-dsn-pkmenu aria-haspopup="dialog" aria-expanded="${open}" aria-label="${_rdE(_rdT('dsn_pk_more'))}"></button>${open ? dsnPackPopHtml() : ''}</span>`; }).join('');
}
function dsnPackPopHtml(){
  const P = _dsnPacks(), may = _dscMay(), peek = dsnPackPeek();
  const row = p => { const mine = dsnPackMay(p), n = (p.questions || []).length;
    const sub = p.builtin ? _rdTn('dsn_pk_n_builtin', n) : [_rdTn('dsn_questions', n), p.byName && !(typeof currentUser === 'function' && currentUser() && String(currentUser().id) === String(p.by)) ? p.byName : _rdT('dsn_pk_you')].filter(Boolean).join(' · ');
    return `<div class="dsn-pkp-row${peek && peek.id === p.id ? ' is-peek' : ''}"><div class="dsn-pkp-n"><button type="button" class="dsn-pkp-name" data-dsn-pkpeek="${_rdE(p.id)}">${_rdE(p.name)}</button><span>${_rdE(sub)}${mine ? ` · <button type="button" class="dsl-a" data-dsn-pkedit="${_rdE(p.id)}">${_rdE(_rdT('dsn_pk_edit'))}</button>` : ''}${mine && !p.builtin ? ` · <button type="button" class="dsl-a is-ruby" data-dsn-pkdel="${_rdE(p.id)}">${_rdE(_rdT('dsn_pk_delete'))}</button>` : ''}</span></div><button type="button" class="rfp-pill dsn-pkp-ask" data-dsn-pkask="${_rdE(p.id)}"${may ? '' : ' disabled'}>${_rdE(_rdT('dsn_pk_ask'))}</button></div>`; };
  return `<div class="dsn-pkpop" role="dialog" aria-label="${_rdE(_rdT('dsn_pk_packs'))}"><div class="dsn-pkp-h"><b>${_rdE(_rdT('dsn_pk_packs'))}</b>${may ? `<button type="button" class="dsl-a" data-dsn-pkbuild>${_rdE(_rdT('dsn_pk_save_these'))}</button>` : ''}</div>${P.map(row).join('')}<p class="dsn-pkp-foot">${_rdE(_rdT('dsn_pk_pop_foot'))}</p></div>`;
}
/* the pack the panel reads while the pop-up is open: the one last pressed in it, else the one in the row first */
function dsnPackPeek(){ const P = _dsnPacks(); return P.find(p => p.id === _dsn.pkPeek) || dsnPackCur(); }
function dsnPackPeekPanel(){
  const p = dsnPackPeek(); if (!p) return dslNewHtml();
  const qs = (p.questions || []).map((x, i) => `<li><span>${i + 1}</span>${_rdE(x.question || x.name || '')}</li>`).join('');
  return `<div class="dsl"><p class="dsl-eb">${_rdE(_rdT('dsn_pack'))}</p><h3 class="dsl-title is-sans">${_rdE(p.name + ' · ' + _rdTn('dsn_questions', (p.questions || []).length))}</h3><p class="dsl-say is-small">${_rdE(_rdT('dsn_pk_one_read'))}</p>`
    + `<div class="dsl-sec is-rule"><p class="dsl-h">${_rdE(_rdT('dsn_pk_the_qs'))}</p><ol class="dsl-pkqs">${qs}</ol>${_dscMay() ? `<button type="button" class="dsl-go is-small" data-dsn-pkask="${_rdE(p.id)}">${_rdE(_rdT('dsn_pk_ask'))}</button>` : ''}</div></div>`;
}
/* the folder chip says what is chosen ("Folder: All", one folder, or "2 folders") and opens a menu of All and each folder */
function dsnFolderChip(F){
  const all = _dsn.pick.has('all') || !_dsn.pick.size, n = all ? 0 : _dsn.pick.size;
  const v = all ? _rdT('dsn_f_all') : n === 1 ? _dsnFolderName([..._dsn.pick][0]) : _rdTn('dsn_f_n_folders', n);
  return `<span class="apn-rule-w"><button type="button" class="apn-chip is-set dsn-fchip" data-dsn-fopen aria-expanded="false">${_rdE(_rdT('dsn_f_folder'))}: ${_rdE(v)}</button><span class="apn-rule-menu" hidden>${[['', _rdT('dsn_f_all')]].concat(F.map(x => [x.fid, x.name])).map(([k, w]) => `<button type="button" data-dsn-fset="nfolder" data-v="${_rdE(k)}">${_rdE(w)}</button>`).join('')}</span></span>`;
}
/* READ 50 OR 100 A PRESS (P-42: "read 50 or 100 a press, DSN_READ_MAX"), the reader's choice for this sitting; 100 until chosen */
const dsnSizeHtml = () => `<span class="dsn-size" role="group" aria-label="${_rdE(_rdT('dsn_size_lbl'))}"><span>${_rdE(_rdT('dsn_size_read'))}</span>${DSN_SIZES.map(n => `<button type="button" class="dsn-size-b${n === _dscSize() ? ' is-on' : ''}" data-dsn-size="${n}" aria-pressed="${n === _dscSize()}">${n}</button>`).join('')}<span>${_rdE(_rdT('dsn_size_press'))}</span></span>`;
function dsnNewHtml(){
  const may = _dscMay(), F = dsnFolders(), ch = dsnChosen(), p = dsnPlan(ch.ids);
  const packOn = !!_dsc.pack, fix = !!_dsc.fix;
  const val = packOn ? _rdT('rdn_pack', { name: _dsc.pack.name, n: (_dsc.pack.questions || []).length }) : (_dsc.q || '');
  const label = !ch.ids.length ? _rdT('dsn_choose') : !p.unread ? _rdT('dsc_ask_all_read', { n: ch.ids.length }) : p.unread <= p.size ? _rdTn('dsn_read_n', p.unread) : _rdT('dsn_read_first', { k: p.pick });
  const off = !may || !ch.ids.length || !p.unread || _dsc.starting;
  const packs = dsnPackRowHtml();
  const parties = [...new Set(_dsnLive().filter(c => _dsn.pick.has('all') || _dsn.pick.has(c.folder)).map(c => String(c.counterparty || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  /* P-42 review: Where on one line — its word, the folder chosen, + Status, + Party — and how many a press reads at the right */
  const filters = `<div class="apn-bar dsn-bar dsn-wbar"><span class="dsn-wl">${_rdE(_rdT('dsn_step_where'))}</span>${dsnFolderChip(F)}${dsnFChip('status', _rdT('dsn_f_status'), [['signed', _rdT('dsn_f_signed')], ['open', _rdT('dsn_f_open')]], _dsn.status === 'all' ? '' : _dsn.status)}${dsnFChip('party', _rdT('dsn_f_party'), parties.map(x => [x, x]), _dsn.party)}<span class="apn-sp"></span>${dsnSizeHtml()}</div>`;
  const ck = on => `<span class="dsn-ck${on ? ' is-on' : ''}" aria-hidden="true">${on ? '✓' : ''}</span>`;
  const need = cs => cs.filter(c => { try { return (typeof needsYouOf === 'function' ? needsYouOf(c) : []).length > 0; } catch (_){ globalThis.hatiQuiet?.('views/reads:need', _); return false; } }).length;
  const line = (key, name, cs) => { const on = key === 'all' ? _dsn.pick.has('all') : _dsn.pick.has(key), T = dsnTeamRead(cs), nd = need(cs);
    const w = T.top ? `${T.top.name.charAt(0).toLowerCase()}${T.top.name.slice(1)} · ${_rdT('rdn_of', { k: T.top.k, n: T.n })}` : _rdT('dsn_nothing_asked');
    return `<tr class="dsn-row${on ? ' is-sel' : ''}" data-dsn-pick="${_rdE(key)}" tabindex="0" role="checkbox" aria-checked="${on}"><td>${ck(on)}</td><td><div class="cun-name">${_rdE(name)}</div></td><td class="rdn-c">${cs.length}</td><td>${nd ? dsnBadge('amber', _rdTn('dsn_need_n', nd)) : ''}</td>
      <td class="rdn-c"><span class="dsn-rdb" title="${_rdE(T.q ? _rdTn('dsn_questions', T.q) : '')}"><span class="rdn-prog" aria-hidden="true"><i style="width:${T.top && T.n ? Math.round(T.top.k / T.n * 100) : 0}%"></i></span><span class="dsn-read-w">${_rdE(w)}</span></span></td></tr>`; };
  /* A QUESTION TURNED DOWN (as drawn): your words kept with Put them back, the one line why in its amber band, and nothing
     else until Read — the folders wait under the next press's words */
  const fixHtml = fix ? `${dsnFixKeptHtml()}<div class="dsn-fixband" role="status">${_rdE(dsnFixSayWords())}</div><p class="dsn-fixwait">${_rdE(_rdT('dsn_fix_next', { read: p.unread ? (p.unread <= p.size ? _rdTn('dsn_read_n', p.unread) : _rdT('dsn_read_first', { k: p.pick })) : _rdT('dsn_fix_read') }))}</p>` : '';
  return `<div class="cun-head rdn-head dsn-nhead"><button type="button" class="dsl-a dsn-back" data-dsn-back>${_rdE(_rdT('dsn_back'))}</button><h2 class="ctf-h">${_rdE(_rdT('dsn_new'))}</h2></div>${dsnSteps(0)}
    <div class="dsc-ask dsn-ask">${typeof icon === 'function' ? icon('sparkle', 'w-4 h-4') : ''}<input id="dsc-q" class="dsc-in" type="text" autocomplete="off" spellcheck="true" aria-label="${_rdE(_rdT('dsc_ph'))}" placeholder="${_rdE(_rdT('dsc_ph'))}" value="${_rdE(val)}"${packOn || !may ? ' readonly' : ''}>
      ${packOn ? `<button type="button" class="rfp-a" data-dsc-unpack>${_rdE(_rdT('dsc_unpack'))}</button>` : ''}<button type="button" class="dsc-btn" id="dsc-go"${off ? ' disabled' : ''}${may ? '' : ` title="${_rdE(_rdT('ac_btn_viewer'))}"`}>${_rdE(label)}</button></div>
    ${fix ? fixHtml : `${_dsc.say ? `<div class="dsc-say" role="status">${_rdE(_dsc.say)}</div>` : ''}
    ${may && !packOn ? `<button type="button" class="dsn-another" data-dsn-pkbuild data-dsn-pkseed="1">+ ${_rdE(_rdTn('dsn_another', DSN_PACK_MAX))}</button>` : ''}
    ${packs ? `<div class="dsc-chips dsn-pkrow"><span class="dsc-quiet">${_rdE(_rdT('dsn_or_pack'))}</span>${packs}${may ? `<button type="button" class="dsl-a" data-dsn-pkbuild>${_rdE(_rdT('dsn_save_pack'))}</button>` : ''}</div>` : ''}
    ${filters}
    <div class="cu-scroll"><table class="apn-table cun-table rdn-table dsn-table"><colgroup><col style="width:6%" data-floor="36"><col style="width:30%" data-floor="160"><col style="width:12%" data-floor="76"><col style="width:14%" data-floor="96"><col style="width:38%" data-floor="220"></colgroup>
      <thead><tr><th></th><th>${_rdE(_rdT('dsn_f_folder'))}</th><th>${_rdE(_rdT('dsn_c_contracts'))}</th><th>${_rdE(_rdT('dsn_c_need'))}</th><th>${_rdE(_rdT('dsn_c_read_before'))}</th></tr></thead>
      <tbody>${line('all', _rdT('dsn_all_contracts'), _dsnLive())}${F.map(x => line(x.fid, x.name, x.cs)).join('')}</tbody></table></div>`}`;
}
function dsnNewPanel(){
  if (_dsc.fix) return dsnFixHtml();
  if (_dsn.pkMenu) return dsnPackPeekPanel();
  return dslNewHtml();
}
/* BUILD A PACK (owner, 15 Nov 2026: "you curate your bundle of due diligence questions coming from your standards …
   There should only be one pack at a time. So you build a new pack, due diligence falls off into a drop down"). The row
   shows ONE pack — the one this person last built or chose (kept in this browser only, a convenience), else Due
   diligence; its name asks it, the arrow beside it opens the others with + Build a pack and Manage packs at the foot.
   Building and managing happen in Jambo's panel on New read. The questions offered come from OUR STANDARDS (the
   playbook's books, read here, never written), each showing the standard it checks — read again from the standards as
   they stand, so a changed standard changes the note, never the question; a person may add their own. A pack holds
   what one read answers (DSN_PACK_MAX = the server's COLUMN_Q_MAX); the server is the wall (POST/PUT/DELETE
   /api/columns/packs: its builder or an admin; the built-in pack changed, never deleted). */
const DSN_PACK_MAX = 8, DSN_PACK_KEY = 'hati.v1.dsnPack';
const _dsnStop = e => { e.preventDefault(); e.stopPropagation(); };
const _dsnPkKey = q => String(q || '').trim().replace(/\s+/g, ' ').toLowerCase();
/* the plain question each kind of standard asks of a paper; a standard not named here asks the general one */
const DSN_STD_Q = {
  'governing law': ["Which country's law governs this contract?", 'Governing law'],
  'data protection': ['Does the other side process personal data for us, and are there processing terms?', 'Personal data'],
  'liability cap': ['Is our liability capped, and at what?', 'Liability cap'],
  'payment terms': ['When must we pay an invoice under this contract?', 'Payment days'],
  'quality & rejection': ['Is there an agreed product specification and a window to reject goods?', 'Quality'],
  'confidentiality': ['How long does the duty to keep things confidential last?', 'Confidentiality'],
  'stamp duty': ['Has stamp duty been assessed and paid?', 'Stamp duty'],
};
function dsnStdQuestions(){
  let pb = {}; try { pb = (typeof playbook === 'function' ? playbook() : null) || (typeof DEFAULT_PLAYBOOK === 'object' ? DEFAULT_PLAYBOOK : {}) || {}; } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnStdQuestions (1)', _); pb = {}; }
  const seen = new Set(), groups = [];
  for (const k of Object.keys(pb)){
    const book = pb[k] || {}, items = [];
    let pos = [], rng = []; try { pos = book.positions || []; rng = book.ranges || []; } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnStdQuestions (2)', _); pos = []; rng = []; }
    const add = (cat, std) => { const c = String(cat || '').trim(); if (!c) return;
      const m = DSN_STD_Q[c.toLowerCase()], question = m ? m[0] : `What does this contract say about ${c.toLowerCase()}?`, key = _dsnPkKey(question);
      if (seen.has(key)) return; seen.add(key); items.push({ question, name: (m ? m[1] : c).slice(0, 40), std: (c + ' · ' + std).slice(0, 80), key }); };
    pos.forEach(x => { let note = ''; try { note = x.note || ''; } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnStdQuestions (3)', _); note = ''; } add(x.category, note || _rdT('std_' + (x.pos || 'preferred'))); });
    rng.forEach(x => add(x.label, x.note || (x.op + ' ' + x.value)));
    if (items.length) groups.push({ label: String(book.label || k), items });
  }
  return groups;
}
const _dsnPacks = () => { const A = _dscAC(); return (A && A.packs) || []; };
function dsnPackCur(){
  const P = _dsnPacks(); let id = '';
  try { id = localStorage.getItem(DSN_PACK_KEY) || ''; } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnPackCur', _); id = ''; }
  return P.find(p => p.id === id) || P.find(p => p.builtin) || P[0] || null;
}
const dsnPackCurSet = id => { try { localStorage.setItem(DSN_PACK_KEY, id || ''); } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnPackCurSet', _); /* this browser keeps nothing */ } };
const dsnPackMay = p => { const u = typeof currentUser === 'function' ? currentUser() : null; if (!u || !_dscMay()) return false;
  return u.role === 'admin' || (!p.builtin && String(p.by || '') === String(u.id)); };
/* the builder's state: what is ticked (by its words), the name, the line being typed, a refusal said in place */
function dsnPackStart(p){
  const qs = new Map(((p && p.questions) || []).map(x => [_dsnPkKey(x.question), { question: x.question, name: x.name, std: x.std || '' }]));
  _dsn.pk = { mode: 'build', id: p ? p.id : null, name: p ? p.name : '', qs, own: '', say: '' }; _dsn.pkMenu = false;
}
function dsnPackPanel(){
  const K = _dsn.pk, tick = on => `<span class="dsn-ck${on ? ' is-on' : ''}" aria-hidden="true">${on ? '✓' : ''}</span>`;
  const n = K.qs.size, full = n >= DSN_PACK_MAX, G = dsnStdQuestions(), fromStd = new Set();
  const line = (x, std) => { const on = K.qs.has(x.key || _dsnPkKey(x.question)), off = !on && full;
    return `<button type="button" class="dsn-pkq${on ? ' is-on' : ''}" data-dsn-pkq="${_rdE(x.key || _dsnPkKey(x.question))}"${off ? ' disabled' : ''} role="checkbox" aria-checked="${on}">${tick(on)}<span class="dsn-pkq-t"><b>${_rdE(x.question)}</b><span>${_rdE(std)}</span></span></button>`; };
  const groups = G.map(g => `<div class="rfp-cap">${_rdE(_rdT('dsn_pk_from_std', { book: g.label }))}</div>${g.items.map(x => { fromStd.add(x.key); return line(x, x.std); }).join('')}`).join('');
  const own = [...K.qs.entries()].filter(([k]) => !fromStd.has(k)).map(([k, x]) => line(Object.assign({ key: k }, x), x.std || _rdT('dsn_pk_yours'))).join('');
  return `<div class="rfp-cap">${_rdE(_rdT('dsn_pk_name'))}</div><input id="dsn-pk-name" class="dsn-pk-in" type="text" maxlength="40" autocomplete="off" placeholder="${_rdE(_rdT('dsn_pk_name_ph'))}" value="${_rdE(K.name)}">
    ${groups}${own ? `<div class="rfp-cap">${_rdE(_rdT('dsn_pk_own'))}</div>${own}` : ''}
    <div class="dsn-pk-ownbox"><input id="dsn-pk-own" class="dsn-pk-in" type="text" maxlength="300" autocomplete="off" placeholder="${_rdE(_rdT('dsn_pk_own_ph'))}" value="${_rdE(K.own)}"${full ? ' disabled' : ''}><button type="button" class="rfp-pill" data-dsn-pkadd${full ? ' disabled' : ''}>${_rdE(_rdT('dsn_pk_add'))}</button></div>
    ${full ? `<p class="dsn-pk-say" role="status">${_rdE(_rdT('dsn_pk_full', { n: DSN_PACK_MAX }))}</p>` : ''}${K.say ? `<p class="dsn-pk-say" role="alert">${_rdE(K.say)}</p>` : ''}
    <div class="dsn-pk-foot"><span class="dsn-pk-count">${_rdE(_rdT('dsn_pk_count', { n, max: DSN_PACK_MAX }))}</span><button type="button" class="rfp-pill" data-dsn-pkcancel>${_rdE(_rdT('dsn_pk_cancel'))}</button><button type="button" class="ui-btn ui-btn-primary" data-dsn-pksave${n && K.name.trim() ? '' : ' disabled'}>${_rdE(_rdT('dsn_pk_save'))}</button></div>`;
}
async function dsnPackSave(){
  const K = _dsn.pk; if (!K || K.busy) return;
  const body = { name: K.name.trim(), questions: [...K.qs.values()].map(x => ({ question: x.question, name: x.name, std: x.std || '' })) };
  K.busy = true;
  try {
    const r = await api(K.id ? 'columns/packs/' + encodeURIComponent(K.id) : 'columns/packs', K.id ? 'PUT' : 'POST', body);
    const p = r && r.pack; if (!p) throw new Error('');
    const A = _dscAC(); if (A){ A.packs = (A.packs || []).filter(x => x.id !== p.id).concat([p]); }
    dsnPackCurSet(p.id); _dsn.pkFresh = p.id; setTimeout(() => { if (_dsn.pkFresh === p.id){ _dsn.pkFresh = null; if (state.view === 'reads') renderReads(); } }, 1600);
    const made = !K.id; _dsn.pk = null;
    toast(_rdT(made ? 'dsn_pk_saved' : 'dsn_pk_changed', { name: p.name, n: (p.questions || []).length }), 'ok', made ? { action: { label: _rdT('dsn_pk_undo'), onClick: () => dsnPackDelete(p, { quiet: true }) } } : undefined);
  } catch (e){ K.say = (e && e.message) || _rdT('dsn_pk_fail'); K.busy = false; }
  renderReads();
}
async function dsnPackDelete(p, o){
  if (!p) return;
  if (!(o && o.quiet)){
    const yes = (typeof confirmDialog === 'function') ? await confirmDialog({ title: _rdT('dsn_pk_del_title', { name: p.name }), message: _rdT('dsn_pk_del_body'), confirmLabel: _rdT('dsn_pk_delete'), danger: true }) : true;
    if (!yes) return;
  }
  try { await api('columns/packs/' + encodeURIComponent(p.id), 'DELETE'); }
  catch (e){ toast((e && e.message) || _rdT('dsn_pk_fail'), 'err'); return; }
  const A = _dscAC(); if (A) A.packs = (A.packs || []).filter(x => x.id !== p.id);
  if (_dsc.pack && _dsc.pack.id === p.id) _dsc.pack = null;
  /* the pack in the row gone: the one most recently built takes its place, else the built-in one */
  const cur = (() => { try { return localStorage.getItem(DSN_PACK_KEY); } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnPackDelete', _); return ''; } })();
  if (cur === p.id){ const next = _dsnPacks().filter(x => !x.builtin).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0]; dsnPackCurSet(next ? next.id : ''); }
  if (!(o && o.quiet)) toast(_rdT('dsn_pk_deleted', { name: p.name }), 'ok', { action: { label: _rdT('dsn_pk_undo'), onClick: () => dsnPackRestore(p) } });
  renderReads();
}
function dsnPackAddOwn(){
  const K = _dsn.pk; if (!K) return;
  const q = String(K.own || '').trim().replace(/\s+/g, ' ');
  if (q.length < 3){ K.say = _rdT('dsc_say_short'); renderReads(); return; }
  if (typeof askColIsPortfolio === 'function' && askColIsPortfolio(q)){ K.say = _rdT('dsn_pk_portfolio'); renderReads(); return; }
  if (K.qs.size >= DSN_PACK_MAX) return;
  K.qs.set(_dsnPkKey(q), { question: q, name: q.slice(0, 40), std: '' }); K.own = ''; K.say = ''; renderReads();
  setTimeout(() => { const o = document.getElementById('dsn-pk-own'); if (o) o.focus({ preventScroll: true }); }, 0);
}
async function dsnPackRestore(p){
  try { const r = await api('columns/packs', 'POST', { id: p.id, name: p.name, questions: p.questions });
    const A = _dscAC(); if (A && r && r.pack) A.packs = (A.packs || []).filter(x => x.id !== p.id).concat([r.pack]); }
  catch (e){ toast((e && e.message) || _rdT('dsn_pk_fail'), 'err'); }
  renderReads();
}
const dsnChosenIn = fid => { const ids = new Set(dsnChosen().ids); return _dsnLive().filter(c => c.folder === fid && ids.has(String(c.id))).length; };
/* (3) WHILE IT READS — THE READING ROOM (P-42, owner's pick 21 Nov 2026: "a serious animation for a law firm … I do not
   like the cards"; "L+S with the reading room"). The page shows THE PAPER BEING READ: "NOW READING · MK-607 · 16 OF 40",
   the contract and its party, the clause's number and the words Jambo read from it — lit YELLOW only where the answer
   is Yes and only the words he named (dsnYesMarked), pale green for the words read otherwise — faint lines round them,
   a quiet line passing down the page; when the next answer lands the paper turns (a short fade). Under it a hairline of
   progress and one sentence counted from the answers so far ("15 of 40 read · 8 Yes · 7 No"); then the answers FILED
   SO FAR in the calm table, the last few ("↑ N more above · show them"), the newest fading in, the contract being read
   now under them with a breathing dot. Only what HaTi holds is shown: the question, the answers and their words. No
   cards, nothing lifts or pops; transform and opacity only, still where less motion is asked. Stopped or done: the
   same table whole, what is left said with its own press (Read the N left, #dsc-carry). */
const DSN_FILED_SHOWN = 4;
const _dsnGc = id => (typeof getContract === 'function' ? getContract(id) : null);
/* the words of one answer, marked: yellow only on a Yes's own words, else the words read in pale green */
function dsnRoomWords(a){
  const q = String((a && a.quote) || '').trim(); if (!q) return '';
  if (a.yes === true && a.yesWords){ const m = dsnYesMarked(a); if (m.includes('<mark')) return m; }
  return `<mark class="dsn-read">${_rdE(q)}</mark>`;
}
function dsnRoomHtml(b, got, doneIds, k, n){
  const last = doneIds.length ? doneIds[doneIds.length - 1] : null, nowId = dsnNowId(b, got);
  const cid = last || nowId, c = cid ? _dsnGc(cid) : null, a = last ? got[last] : null;
  /* THE PAPER TURNS ONLY WHEN THE CONTRACT CHANGES (P-42 review, 22 Nov 2026: measured, the room wore is-turn on every
     400ms repaint, so its fade restarted and the paper sat half-faded): the room on screen says which contract it shows */
  const shown = typeof document !== 'undefined' ? document.querySelector('#rd-page .dsn-room') : null;
  const turn = !!cid && (shown ? shown.getAttribute('data-cid') : _dsn.roomCid) !== String(cid); _dsn.roomCid = cid ? String(cid) : null;
  const num = a && typeof askColClauseNo === 'function' ? askColClauseNo(a) : '';
  const words = a && a.found && !a.noWording ? dsnRoomWords(a) : '';
  /* the clause's own heading where the answer names it ("12. Term."), else its number */
  const cl = a ? String(a.clause || '').replace(/\s+/g, ' ').trim().replace(/[.:]+$/, '').slice(0, 48) : '';
  const lead = cl && cl !== num ? `<b>${_rdE(cl)}.</b> ` : num ? `<b>§ ${_rdE(num)}.</b> ` : '';
  const para = words ? `<p class="dsn-room-p">${lead}“${words}”</p>`
    : a ? `<p class="dsn-room-p is-quiet">${_rdE(_rdT('dsc_paper_nowords'))}</p>` : `<p class="dsn-room-p is-quiet">${_rdE(_rdT('dsc_live_first'))}</p>`;
  const ln = w => `<span class="dsn-room-ln" style="width:${w}%"></span>`;
  return `<div class="dsn-room${turn ? ' is-turn' : ''}" data-cid="${_rdE(cid || '')}" aria-live="polite"><span class="dsn-room-sc" style="${_dsnDelay(2.4)}" aria-hidden="true"></span>
      <div class="dsn-room-eb"><span>${_rdE(_rdT('dsn_room_now'))}</span>${c ? `<span>${_rdE(_rdRef(c))}</span>` : ''}<span>${_rdE(_rdT('rdn_of', { k: Math.max(1, Math.min(n, k || 1)), n }))}</span></div>
      <div class="dsn-room-t">${_rdE(c ? [_rdName(c), _dsnParty(c)].filter(Boolean).join(' · ') : '')}</div>
      ${ln(92)}${ln(84)}${para}${ln(88)}${ln(70)}${ln(90)}</div>`;
}
/* the sentence under the hairline: counted from the answers so far, grouped as the results will be (dsnGroups) */
function dsnTallyWords(rows, k, n){
  const G = dsnGroups(rows).slice(0, 3);
  return [_rdT('dsn_k_of_n_read', { k, n })].concat(G.map(g => `${g.n} ${g.l}`)).join(' · ');
}
/* the contract as the filed table and the results draw it (as drawn): its name, and under it its number and its party */
/* (the owner's rule of 15 Nov 2026 stands: the number always; the party not where every row shares it — it is the read's
   subject, said once under the title, dsnSubjectWords) */
const dsnContractCell = (c, id, S, more) => `<td class="dsn-cc"><div class="cun-name">${_rdE(c ? _rdName(c) : id)}</div><div class="dsn-cc-s">${_rdE(c ? [_rdRef(c), S && S.party ? '' : _dsnParty(c)].filter(Boolean).join(' · ') : '')}</div>${more || ''}</td>`;
/* an answer in its own colour, as words (the reading room's table) */
const dsnAnsWords = (a, askId) => a ? `<span class="dsn-aw is-${_rdE(_dsnTone(_rdTone(a, askId)))}">${_rdE(_rdWord(a))}</span>` : '';
function dsnReadingHtml(){
  const A = _dscAC(), b = A && A.busy, D = _dsn.done || {};
  const name = b ? (b.name || b.question || '') : (D.name || '');
  const askId = b ? (b.askId || (b.asks || [])[0]) : D.askId, got = (askId && A && A.ans[askId]) || {};
  const ask = askId && A && A.asks ? A.asks[askId] : null;
  /* P-42 review (22 Nov 2026, as drawn): the title is THE QUESTION, never its short name */
  const title = (b && b.question) || (ask && ask.question) || (b && b.pack && b.pack.name) || name;
  /* stopped, the read's record may not be written yet (the few still with Jambo finish first): what was answered while it
     read stands in for it, so the table never empties under the stop */
  const fromRun = !b && _dsn.run && dsnRun(_dsn.run) ? dsnRun(_dsn.run).ids : (!b ? (_dsn.lastDone || []) : null);
  const doneIds = b ? (b.doneIds || []).filter(id => got[id]) : (fromRun || []).filter(id => got[id]);
  if (b) _dsn.lastDone = doneIds.slice();
  const k = b ? b.done : (D.k || doneIds.length), n = b ? b.total : (D.n || k);
  const leftN = !b && D.stopped && A && A.stopped ? (A.stopped.left || []).length : 0;
  const run = _dsn.run ? dsnRun(_dsn.run) : null;
  /* the right of the head: Stop while it reads (askColStop's one door; leaving keeps it reading); stopped, Ask another (as
     drawn); finished, Open the results. The exit ramp's throw-away is the results' own "Throw away this read". */
  const right = b ? `<button type="button" class="rfp-pill" id="dsc-stop"${b.stop ? ' disabled' : ''}>${_rdE(_rdT('ac_stop'))}</button>`
    : leftN ? (_dscMay() ? (run ? `<button type="button" class="rfp-pill" data-dsn-again="${_rdE(run.id)}">${_rdE(_rdT('dsn_ask_another'))}</button>` : `<button type="button" class="rfp-pill" data-dsn-again="">${_rdE(_rdT('dsn_ask_another'))}</button>`) : '')
    : `<button type="button" class="ui-btn ui-btn-primary" data-dsn-results>${_rdE(_rdT('dsn_open_results'))}</button>`;
  const rowsAll = doneIds.map(id => ({ id, c: _dsnGc(id), a: [got[id]] })).filter(x => x.c);
  const RS = dsnSubject(((b && Array.isArray(b.all)) ? b.all : doneIds).map(_dsnGc).filter(Boolean));
  const shownIds = b && !_dsn.filedAll ? doneIds.slice(-DSN_FILED_SHOWN) : doneIds, above = doneIds.length - shownIds.length;
  const newest = doneIds[doneIds.length - 1], fresh = b && newest && _dsn.filedLast !== newest; if (b) _dsn.filedLast = newest;
  /* the table as drawn: Contract (number · party under it) · Answer (its words in its colour while it reads; a soft badge
     once stopped) · Where it says so · § */
  const cols = 4;
  const tr = id => { const c = _dsnGc(id), a = got[id];
    const num = a && typeof askColClauseNo === 'function' ? askColClauseNo(a) : '', quote = a && a.found ? String(a.quote || '').trim() : '';
    const ans = b ? dsnAnsWords(a, askId) : (a ? _dsnChip(_rdTone(a, askId), _rdWord(a)) : '');
    return `<tr class="dsn-row${id === _dsc.liveCid ? ' is-sel' : ''}${fresh && id === newest ? ' is-fresh' : ''}">${dsnContractCell(c, id, RS)}<td class="rdn-c">${ans}</td>
      <td class="rdn-c dsn-quote">${quote ? `<span class="dsn-qw">“${_rdE(quote)}”</span>` : `<span class="rdn-q">${_rdE(_rdT('dsn_no_words'))}</span>`}</td><td class="rdn-c dsn-sec">${num ? _rdE(num) : ''}</td></tr>`; };
  /* "Filed so far" said once, in the row that says how many are above (as drawn) */
  const aboveRow = above > 0 ? `<tr class="dsn-row is-above"><td colspan="${cols}">${_rdE(_rdT('dsn_filed_above', { n: above }))} · <button type="button" class="dsl-a" data-dsn-filed>${_rdE(_rdT('dsn_show_them'))}</button></td></tr>`
    : b && _dsn.filedAll && doneIds.length > DSN_FILED_SHOWN ? `<tr class="dsn-row is-above"><td colspan="${cols}"><button type="button" class="dsl-a" data-dsn-filed>${_rdE(_rdT('dsn_show_fewer'))}</button></td></tr>` : '';
  /* stopped with some left: the ones left named, the table's last line (as drawn) */
  const leftNames = leftN ? (A.stopped.left || []).map(_dsnGc).filter(Boolean).map(_rdName) : [];
  const leftRow = leftNames.length ? `<tr class="dsn-row is-left"><td colspan="${cols}" class="dsn-leftline">${_rdE(_rdT('dsn_left_later'))}: ${_rdE(leftNames.slice(0, 8).join(' · '))}${leftNames.length > 8 ? ' ' + _rdE(_rdTn('dsl_more', leftNames.length - 8)) : ''}</td></tr>` : '';
  const table = `<table class="apn-table cun-table rdn-table dsn-table dsn-ftable is-ls">${dsnColgroup([{ w: 26, floor: 170 }, { w: 18, floor: 120 }, { w: 50, floor: 200 }, { w: 6, floor: 44 }])}
      <thead><tr><th>${_rdE(_rdT('dsn_c_contract'))}</th><th>${_rdE(_rdT('dsn_c_answer'))}</th><th>${_rdE(_rdT('dsn_c_says'))}</th><th class="dsn-sec">§</th></tr></thead>
      <tbody>${aboveRow}${shownIds.map(tr).join('')}${leftRow}${!shownIds.length ? `<tr><td colspan="${cols}" class="apn-none">${_rdE(_rdT('dsc_live_first'))}</td></tr>` : ''}</tbody></table>`;
  const head = `<div class="cun-head rdn-head dsn-rhead"><div class="dsn-rh-t"><button type="button" class="dsl-a dsn-back" data-dsn-back>${_rdE(_rdT('dsn_back'))}</button><h2 class="ctf-h" title="${_rdE(title)}">${_rdE(title)}</h2></div><span class="apn-sp"></span><span class="dsn-racts">${right}</span></div>
    ${dsnSteps(b ? 2 : 3)}`;
  if (b) return head + `<div class="cu-scroll dsn-rscroll">${dsnRoomHtml(b, got, doneIds, k, n)}`
    + `<div class="dsn-hair" role="img" aria-label="${_rdE(_rdT('dsc_live_n', { k, n }))}"><i style="width:${n ? Math.round(k / n * 100) : 0}%"></i></div><p class="dsn-tally">${_rdE(dsnTallyWords(rowsAll, k, n))}</p>`
    + `<div class="dsn-rows">${table}</div></div>`;
  const stopBar = leftN ? `<div class="dsn-stopbar">${dsnBadge('amber', _rdTn('dsn_n_left', leftN), true)}<span>${_rdE(_rdTn('dsn_stopped_say', leftN, { k, total: n }))}</span><button type="button" class="ui-btn ui-btn-primary" id="dsc-carry">${_rdE(_rdT('dsc_carry', { n: leftN }))}</button></div>` : '';
  return head + stopBar + `<div class="cu-scroll" id="dsn-read-scroll">${table}</div>`;
}
/* THE LEGORA WAY WHILE IT READS (owner, 15 Nov 2026, replacing the scan light and the waiting rows: "constant / rapid
   movement of the contracts"; drawn start to finish with a pause, artifacts UPVdyB87RwJ7wmw9sSanLL and
   MzNjqViovknShmU3V9h2MJ; "Build the legora way"). The reading page lives only for the length of a read, so nothing in
   the motion is pressed. Above: the DSN_ROWS_SHOWN newest answers, older ones moving up out of sight. Below, the rest of
   the page: the paper being read as a flipbook (its pages turning, a highlight scanning down it), "Reading now" with its
   name, party and number, a line that TYPES — what Jambo is looking for, then the words just found, in turn, on its own
   clock (dsnTypeTick) — and the next papers in line. Nothing here waits on an answer, so a pause while Jambo is slow
   never stills the page. Every motion carries a negative delay off the read's own start, so a repaint never restarts
   it; where less motion is asked it stands still. Words are only what HaTi holds: the question and the quotes found. */
/* the panel keeps the newest DSN_DRIFT_KEEP quotes, piled from the foot up to the top of the panel (owner, 15 Nov 2026:
   "the clause quotes should be piling up and filling the page as they scroll up … Make use of the space") */
const DSN_DRIFT_KEEP = 30;
const _dsnGone = () => (Date.now() - ((_dsn.reading && _dsn.reading.t0) || Date.now())) / 1000;
const _dsnDelay = (period, off) => `animation-delay:${(-(((_dsnGone() + (off || 0)) % period + period) % period)).toFixed(2)}s`;
/* the contract being read now: the first of the batch in hand not yet answered, else the first of the read not yet answered */
function dsnNowId(b, got){
  return ((b && b.ids) || []).find(id => !got[id]) || ((b && b.all) || []).find(id => !got[id]) || null;
}
/* (the flipbook, the typed line and the next papers — dsnLegoraHtml, dsnTypeLines, dsnTypeTick — went with P-42: the
   Reading Room shows the paper itself on the page, dsnRoomHtml) */
/* THE WORDS THAT SAY YES, IN YELLOW (owner, 15 Nov 2026: "highlight … where the search comes back affirmative";
   "Affirmative is the answer is yes and only words that say yes"; drawing 9fYJUU6vQFMteWzNMGgi2Q). Only a Yes answer,
   only the words Jambo named (`yesWords`, kept by the server only where they stand in the quote); found in the quote
   with any spacing; not found, nothing is marked — never a guess. Escaped piece by piece. */
function dsnYesMarked(a){
  const q = String((a && a.quote) || '').trim(), w = String((a && a.yesWords) || '').trim();
  if (!(a && a.yes === true) || !w) return _rdE(q);
  const re = new RegExp(w.split(/\s+/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'i'), m = re.exec(q);
  if (!m) return _rdE(q);
  return _rdE(q.slice(0, m.index)) + '<mark class="dsn-yes">' + _rdE(m[0]) + '</mark>' + _rdE(q.slice(m.index + m[0].length));
}
/* JAMBO'S PANEL WHILE IT READS (P-42, the reading room's panel): the ring of read and Stop at the top, the question and
   "You can leave; it keeps reading."; then FOUND SO FAR FILLS THE PANEL down to Jambo's links (owner: "the space for
   found so far is too small"), newest first, each find sliding in at the top, a YES/NO tag, its words lit yellow only
   where the answer is Yes (dsnYesMarked); the last fading out at the foot. Only the words HaTi holds. */
function dsnDriftHtml(){
  const A = _dscAC(), b = A && A.busy, askId = b ? (b.askId || (b.asks || [])[0]) : null, got = (askId && A.ans[askId]) || {};
  const ids = ((b && b.doneIds) || []).filter(id => got[id] && got[id].found && String(got[id].quote || '').trim()).slice(-DSN_DRIFT_KEEP).reverse();
  const top = ids[0], fresh = top && _dsn.findTop !== top; _dsn.findTop = top;
  const items = ids.map((id, i) => { const c = _dsnGc(id), a = got[id], tag = a.yes === true ? 'is-yes' : a.yes === false ? 'is-no' : '';
    return `<div class="dsn-find ${tag}${fresh && i === 0 ? ' is-new' : ''}"><span class="dsn-find-h">${_rdE([c ? _rdRef(c) : id, c ? _rdName(c) : ''].filter(Boolean).join(' · '))}${tag ? `<em class="dsn-yn ${tag}">${_rdE(_rdT(a.yes ? 'rd_tt_yes' : 'rd_tt_no'))}</em>` : ''}</span><span class="dsn-find-q">“${dsnYesMarked(a)}”</span></div>`; }).join('');
  const k = b ? b.done : 0, n = b ? b.total : 0;
  return `<div class="dsn-live"><div class="dsn-live-top">${dsnRingHtml(k, n, 'amber', _rdT('dsn_ring_read'))}<div class="dsn-live-t"><div class="dsl-tags">${dsnBadge('amber', _rdT('dsn_reading_b'), true)}<button type="button" class="rfp-pill dsn-live-stop" data-dsn-stop${b && b.stop ? ' disabled' : ''}>${_rdE(_rdT('ac_stop'))}</button></div>
    <b class="dsn-live-q">${_rdE(b ? (b.question || (b.askId && A.asks && A.asks[b.askId] && A.asks[b.askId].question) || b.name || '') : '')}</b><span class="dsn-live-s">${_rdE(_rdT('dsn_can_leave'))}</span></div></div>
    <p class="dsl-lbl">${_rdE(_rdT('dsn_found_so_far'))} <span>${_rdE(_rdTn('dsn_found_newest', ids.length))}</span></p>
    <div class="dsn-finds">${items || `<p class="dsl-say">${_rdE(_rdT('dsn_found_none'))}</p>`}</div></div>`;
}
/* THE COLUMNS LEAD WITH WHAT EVERY ROW NEEDS, AND THE SUBJECT STEPS OUT (owner, 15 Nov 2026: "contract number should
   always be there. If you search a particular customer or supplier, then their name should not be in the body because
   they are the subject. If it is a folder for logistics then logistics should not be a column"; "Answer first"). Number
   and Contract always; Party and Folder only where the rows shown differ — one value on every row is the read's
   subject, named once in the line under the title instead (dsnSubject). RE-DRAWN 22 Nov 2026 (P-42 review, as drawn):
   number and party sit UNDER the contract name in one Contract column (dsnContractCell), the shared party left out. */
const _dsnParty = c => String((c && c.counterparty) || '').trim();
function dsnSubject(cs){
  const one = f => { const v = [...new Set(cs.map(f))]; return cs.length && v.length === 1 && v[0] ? v[0] : null; };
  return { party: one(_dsnParty), folder: one(c => c.folder || '') };
}
const dsnColgroup = W => { const t = W.reduce((n, x) => n + x.w, 0) || 1; return `<colgroup>${W.map(x => `<col style="width:${(x.w / t * 100).toFixed(1)}%" data-floor="${x.floor}">`).join('')}</colgroup>`; };
/* the subject, said once in the line under the title: the one party every row shares (the folder is already said there) */
const dsnSubjectWords = cs => { const S = dsnSubject(cs); return S.party || ''; };
/* (4) THE RESULTS OF ONE READ */
function dsnResultsShown(r){
  const rows = dsnRunRows(r); if (!rows) return null;
  const G = dsnGroups(rows), q = _dsn.q.trim().toLowerCase();
  if (_dsn.tab !== 'all' && !G.some(g => g.k === _dsn.tab)) _dsn.tab = 'all';
  const inTab = _dsn.tab === 'all' ? null : new Set((G.find(g => g.k === _dsn.tab) || { ids: [] }).ids);
  const hay = x => [_rdName(x.c), x.c.counterparty, _rdRef(x.c), _dsnFolderName(x.c.folder)].concat(x.a.map(a => a ? _rdWord(a) + ' ' + (a.quote || '') : '')).join(' ').toLowerCase();
  const list = rows.filter(x => (!inTab || inTab.has(x.id)) && (!q || q.split(/\s+/).every(w => hay(x).includes(w))))
    .sort((a, b) => Math.min(...a.a.map(x => x ? _dscRank(_rdTone(x)) : 9)) - Math.min(...b.a.map(x => x ? _dscRank(_rdTone(x)) : 9)));
  if (_dsn.sort && _dsn.sort.k){ const k = _dsn.sort.k, d = _dsn.sort.dir;
    list.sort((a, b) => d * String(dsnSortVal(a, k)).localeCompare(String(dsnSortVal(b, k)), undefined, { numeric: true, sensitivity: 'base' })); }
  return { rows, G, list };
}
/* (4) THE RESULTS, THE LEGORA + STRIPE WAY (P-42): "‹ All reads", the read's name, Ask another (fills New read with the
   same question, dsnFill) and Export (the copy, data-dsn-copy), Read the N left where some are; the line under it; chips
   then ONE line: the search, All N beside it, and Answers ▾ listing the answers' own groups with their dots and counts
   (owner, 23 Nov 2026: the row of answer chips ran on and on; dsnAnsBarHtml, menu items keep data-dsn-tab);
   one calm table — number and contract first, each answer as a soft badge in its tone with a small mark of the rule
   where the question has one (meets · below · not found), the paper's words with their §; each question's column can
   be KEPT as a column on Contracts (data-dsn-keepq); under the table "Throw away this read" (only this read). */
/* OUR PLAYBOOK'S LADDER FOR A QUESTION (P-42: "on a result … our ladder with the answer placed on it"), READ, never
   written, never guessed: the standard is the one the question is about — the question a standard asks (DSN_STD_Q, the
   pack builder's own words), else a standard whose topic the question names — and its ladder is the Playbook's
   (stdLadderOf: what we ask for, the fallbacks in order, what we never accept). Where no standard matches but the
   question carries the company's rule, that rule is the one rung. Null where there is neither: nothing is drawn. */
function dsnLadderFor(askId){
  const ask = (typeof AC !== 'undefined' && AC.asks) ? AC.asks[askId] : null; if (!ask) return null;
  const words = (String(ask.name || '') + ' ' + String(ask.question || '')).toLowerCase(), qk = _dsnPkKey(ask.question);
  let lib = []; try { lib = (typeof clauseLibrary === 'function' ? clauseLibrary() : []) || []; } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnLadderFor', _); lib = []; }
  const byQ = lib.find(cl => { const m = DSN_STD_Q[String(cl.category || '').toLowerCase()]; return m && _dsnPkKey(m[0]) === qk; });
  const byTopic = byQ || lib.find(cl => { const k = String(cl.category || '').trim().toLowerCase(); return k.length > 3 && words.includes(k); });
  const L = byTopic && typeof stdLadderOf === 'function' ? stdLadderOf(byTopic) : null;
  const rungs = [];
  if (L && (L.ask || byTopic.name)) rungs.push({ k: 'ask', t: String(byTopic.name || L.ask) });
  if (L) L.fallbacks.forEach(f => rungs.push({ k: 'fallback', t: String(f.text).replace(/[.\s]+$/, '') }));
  if (!rungs.length && ask.rule) rungs.push({ k: 'ask', t: String(ask.rule) });
  if (!rungs.length) return null;
  return { rungs, never: L ? String(L.never || '').replace(/[.\s]+$/, '') : '', name: byTopic ? String(byTopic.category || '') : '' };
}
/* WHERE AN ANSWER STANDS AGAINST IT: on the rung whose words it is (said word for word), else by the read's own verdict —
   inside our rule (meets), outside it (below the ladder); not found is said; with no rule, nothing is claimed */
function dsnPlaybookOf(a, askId){
  if (!a || !a.found || a.noWording) return { k: 'none', tone: 'gray', word: _rdT('dsn_pb_notfound') };
  const Lad = dsnLadderFor(askId), w = String(a.answer || '').trim().toLowerCase();
  const on = Lad && w.length >= 4 ? Lad.rungs.findIndex(x => String(x.t).toLowerCase().includes(w)) : -1;
  if (a.verdict === 'out') return { k: 'below', tone: 'ruby', word: _rdT('dsn_pb_below_ladder'), on: -1, Lad };
  if (on > 0 && Lad.rungs[on].k === 'fallback') return { k: 'fallback', tone: 'amber', word: _rdT('dsn_pb_fallback'), on, Lad };
  if (a.verdict === 'in' || on === 0) return { k: 'meets', tone: 'green', word: _rdT('dsn_pb_meets_ours'), on, Lad };
  return { k: 'norule', tone: '', word: '', on: -1, Lad };
}
const _dsnRuleMark = (a, askId) => { const P = dsnPlaybookOf(a, askId); if (!P.tone) return '';
  const w = { none: 'dsn_pb_none', below: 'dsn_pb_below', fallback: 'dsn_pb_fb', meets: 'dsn_pb_meets' }[P.k];
  return `<span class="dsn-pb is-${P.tone}">${P.k === 'meets' ? '✓ ' : ''}${_rdE(_rdT(w))}</span>`; };
/* the words the answer was read from, the answer's own words lit where the quote holds them word for word (a Yes: the
   words that say yes) — never a guess */
function dsnQuoteLit(a){
  const q = String((a && a.quote) || '').trim(); if (!q) return '';
  if (a.yes === true && a.yesWords){ const m = dsnYesMarked(a); if (m.includes('<mark')) return m.replace('<mark class="dsn-yes">', '<mark class="dsn-lit">'); }
  const w = String(a.answer || '').trim(), i = w.length >= 3 ? q.toLowerCase().indexOf(w.toLowerCase()) : -1;
  return i < 0 ? _rdE(q) : _rdE(q.slice(0, i)) + '<mark class="dsn-lit">' + _rdE(q.slice(i, i + w.length)) + '</mark>' + _rdE(q.slice(i + w.length));
}
/* `short`: a pack of more than three questions says "✓ kept" in its narrower column, the whole words in its title */
function dsnKeepHtml(askId, short){
  const a = (typeof AC !== 'undefined' && AC.asks) ? AC.asks[askId] : null;
  if (!a || a.fact || !_dscMay()) return '';
  return `<button type="button" class="dsn-keep${a.kept ? ' is-on' : ''}" data-dsn-keepq="${_rdE(askId)}" data-on="${a.kept ? '0' : '1'}" title="${_rdE(a.kept ? _rdT('dsn_kept_col') + ' · ' + _rdT('ac_keep_off') : _rdT('ac_keep_on'))}">${a.kept ? '✓ ' + _rdE(_rdT(short ? 'rdn_kept' : 'dsn_kept_col')) : _rdE(_rdT('dsn_keep'))}</button>`;
}
/* (4) THE RESULTS, AS DRAWN (P-42 review, 22 Nov 2026): the title is THE QUESTION (a pack its name and count); one
   Contract column (its name, its number · party under it); then one column per question, each whole — the answer's
   words, its small mark against our playbook, its § under — the heading whole with Keep (or "kept") under it. One
   question: Contract (and the words read, the answer lit) · Answer · Against our playbook · §. Mark checked and the
   clause are in the chosen row's panel. */
function dsnResultsHtml(r){
  const S = dsnResultsShown(r), may = _dscMay(), left = dsnRunLeft(r) || 0, pack = r.askIds.length > 1;
  const q = dsnRunQuestion(r), title = r.packId ? dsnRunName(r) : (q || dsnRunName(r));
  const head = `<div class="cun-head rdn-head dsn-rhead"><div class="dsn-rh-t"><button type="button" class="dsl-a dsn-back" data-dsn-back>${_rdE(_rdT('dsn_back'))}</button><h2 class="ctf-h" title="${_rdE(title)}">${_rdE(title)}</h2></div><span class="apn-sp"></span><span class="dsn-racts">
      ${may ? `<button type="button" class="rfp-pill" data-dsn-again="${_rdE(r.id)}">${_rdE(_rdT('dsn_ask_another'))}</button>` : ''}${dsnExportHtml('dsn')}${dsnAlertBtnHtml(r.askIds)}${left && may ? `<button type="button" class="ui-btn ui-btn-primary" data-dsn-more="${_rdE(r.id)}">${_rdE(_rdT('dsn_read_left', { n: left }))}</button>` : ''}</span></div>
    ${dsnSteps(3)}<p class="dsn-sub">${_rdE([dsnRunWhere(r), S ? dsnSubjectWords(S.rows.map(x => x.c)) : '', _rdT('dsn_n_read', { n: r.n }), String(r.by || '').split(/\s+/)[0], dsnDay(r.last || r.at)].filter(Boolean).join(' · '))}</p>
    ${dsnAnsBarHtml('dsn', S, _dsn.tab, `<input type="search" id="dsn-q" autocomplete="off" spellcheck="false" placeholder="${_rdE(_rdTn('dsn_search', r.askIds.length))}" aria-label="${_rdE(_rdTn('dsn_search', r.askIds.length))}" value="${_rdE(_dsn.q)}">`)}`;
  if (!S) return head + rdnWaitHtml(r.askIds, 'dsc-quiet dsc-pad');
  if (S.list.length && !S.list.some(x => x.id === _dsn.cid)) _dsn.cid = S.list[0].id;
  const names = r.askIds.map(k => ((typeof AC !== 'undefined' && AC.asks && AC.asks[k]) || {}).name || '');
  const RS = dsnSubject(S.list.map(x => x.c));
  const lead = { k: 'name', w: pack ? 24 : 40, floor: pack ? 150 : 220, th: pack ? _rdT('dsn_c_no_contract') : _rdT('dsn_c_contract'), sort: true };
  const rest = pack ? names.map((n, i) => ({ k: 'q' + i, w: Math.round(76 / names.length), floor: 96, th: n, sort: true, ask: r.askIds[i] }))
    : [{ k: 'ans', w: 24, floor: 130, th: _rdT('dsn_c_answer'), sort: true, ask: r.askIds[0], nokeep: false }, { k: 'pb', w: 24, floor: 150, th: _rdT('dsn_c_playbook') }, { k: 'sec', w: 8, floor: 50, th: '§' }];
  const W = [lead].concat(rest);
  const tr = x => { const a = x.a[0], num = a && typeof askColClauseNo === 'function' ? askColClauseNo(a) : '', quote = a && a.found ? String(a.quote || '').trim() : '';
    const c0 = dsnContractCell(x.c, x.id, RS, !pack && quote ? `<div class="dsn-cc-q">“${dsnQuoteLit(a)}”</div>` : '');
    const cells = pack ? x.a.map((y, i) => { const n2 = y && y.found && typeof askColClauseNo === 'function' ? askColClauseNo(y) : '', t = y ? _rdTone(y, r.askIds[i]) : 'none';
      return `<td class="dsn-qc"${y && y.found ? ` data-dsn-q="${_rdE(r.askIds[i])}"` : ''}>${y ? `<span class="dsn-qa${t === 'ruby' ? ' is-ruby' : ''}">${y.found && !y.noWording ? _rdE(_rdWord(y)) : '—'}</span>${_dsnRuleMark(y, r.askIds[i])}${n2 ? `<span class="dsn-sec-s">§ ${_rdE(n2)}</span>` : ''}` : '—'}</td>`; }).join('')
      : (() => { const P = dsnPlaybookOf(a, r.askIds[0]);
        return `<td class="dsn-qc"><span class="dsn-qa">${a && a.found && !a.noWording ? _rdE(_rdWord(a)) : '—'}</span></td><td>${P.tone ? dsnBadge(P.tone, (P.k === 'meets' ? '✓ ' : '') + P.word) : '<span class="apn-none-c">—</span>'}</td><td class="rdn-c dsn-sec">${num ? _rdE(num) : '—'}</td>`; })();
    return `<tr class="dsn-row${x.id === _dsn.cid ? ' is-sel' : ''}" data-dsn-row="${_rdE(x.id)}" tabindex="0">${c0}${cells}</tr>`; };
  const th = x => x.k === 'sec' ? '<th class="dsn-sec">§</th>' : x.k === 'pb' ? `<th>${_rdE(x.th)}</th>` : x.ask && pack ? dsnSortTh(x.k, x.th).replace(/<\/th>$/, `<div class="dsn-thk">${dsnKeepHtml(x.ask, names.length > 3)}</div></th>`) : x.ask ? dsnSortTh(x.k, x.th).replace(/<\/th>$/, ` ${dsnKeepHtml(x.ask)}</th>`) : dsnSortTh(x.k, x.th);
  return head + `<div class="cu-scroll"><table class="apn-table cun-table rdn-table dsn-table dsn-restable${pack ? ' is-pack' : ''} is-ls">${dsnColgroup(W)}<thead><tr>${W.map(th).join('')}</tr></thead>
    <tbody>${S.list.map(tr).join('') || `<tr><td colspan="${W.length}" class="apn-none">${_rdE(_rdT('rd_none_here'))}</td></tr>`}</tbody></table>
    ${may ? `<div class="dsn-throw"><button type="button" class="dsl-a is-ruby" data-dsn-throw>${_rdE(_rdT('dsn_throw'))}</button><span>· ${_rdE(_rdT('dsn_throw_s'))}</span></div>` : ''}</div>`;
}
/* A RESULT CHOSEN, ITS PANEL (as drawn): its badge(s) against our playbook, the contract and the answer as its title, Open
   the paper (black) · Redline it (the one door each: dscLand → askColLandOn / openRedlineWorkbench); where it was read
   (every place, in the paper's order, for a pack); our playbook's ladder with the answer placed on it; Mark checked. */
function dsnResultPanelHtml(r, cid, focus){
  const c = _dsnGc(cid); if (!c) return dscPaperAllHtml(r.askIds, cid, focus);
  const pack = r.askIds.length > 1, k = focus || r.askIds[0], A = _dscAC(), a = A ? ((A.ans[k] || {})[cid] || null) : null, may = _dscMay();
  const num = a && typeof askColClauseNo === 'function' ? askColClauseNo(a) : '';
  const P = dsnPlaybookOf(a, k);
  const worst = pack ? r.askIds.map(id => dsnPlaybookOf(A ? ((A.ans[id] || {})[cid] || null) : null, id)).find(x => x.k === 'below') : null;
  const tags = pack ? `${worst ? dsnBadge('ruby', _rdT('dsn_pb_below')) : ''}${dsnBadge('gray', _rdTn('dsn_questions', r.askIds.length))}` : (P.tone ? dsnBadge(P.tone, (P.k === 'meets' ? '✓ ' : '') + P.word) : '');
  const ttl = pack ? [_rdName(c), _dsnParty(c)].filter(Boolean).join(' · ') : [_rdName(c), a && a.found ? _rdWord(a) : ''].filter(Boolean).join(' · ');
  const sub = pack ? '' : [_dsnParty(c), num ? '§ ' + num : ''].filter(Boolean).join(' · ');
  const acts = `<div class="dsr-acts"><button type="button" class="dsl-go is-small" data-dsc-open="${_rdE(cid)}" data-dsc-ask="${_rdE(k)}">${_rdE(_rdT('dsr_open_paper'))}</button><button type="button" class="rfp-pill" data-dsc-redline="${_rdE(cid)}" data-dsc-ask="${_rdE(k)}">${_rdE(_rdT('dsr_redline'))}</button></div>`;
  const where = `<div class="dsl-sec is-rule"><p class="dsl-h">${_rdE(_rdT(pack ? 'dsr_every_place' : 'dsc_tab_paper'))}</p><div class="dsr-paper">${pack ? dscPaperAllHtml(r.askIds, cid, focus) : dscPaperHtml(k, cid)}</div>${pack ? `<p class="dsl-say is-tiny">${_rdE(_rdT('dsr_paper_order'))}</p>` : ''}</div>`;
  const Lad = !pack && P.Lad ? P.Lad : (!pack ? dsnLadderFor(k) : null);
  let ladder = '';
  if (Lad && a){
    const lines = Lad.rungs.map((x, i) => { const here = P.on === i;
      return `<li class="is-${x.k === 'ask' ? 'green' : 'amber'}${here ? ' is-here' : ''}"><i aria-hidden="true"></i><span>${_rdE(x.t)} · ${_rdE(_rdT(x.k === 'ask' ? 'dsr_we_ask' : 'dsr_fallback'))}${here ? ` <b>· ${_rdE(_rdT('dsr_this_ct'))}</b>` : ''}</span></li>`; });
    if (Lad.never) lines.push(`<li class="is-gray"><i aria-hidden="true"></i><span>${_rdE(Lad.never)} · ${_rdE(_rdT('dsr_never'))}</span></li>`);
    if (P.on < 0 && P.tone && a.found) lines.push(`<li class="is-${P.tone} is-here is-answer"><i aria-hidden="true"></i><span>${_rdE(_rdWord(a))} · ${_rdE(P.k === 'below' ? _rdT('dsr_below') : P.word)}</span></li>`);
    ladder = `<div class="dsl-sec is-rule"><p class="dsl-h">${_rdE(_rdT('dsr_playbook_asks'))}</p><ul class="dsr-ladder">${lines.join('')}</ul></div>`;
  }
  const ck = !pack && a && !a.noWording && may ? `<p class="dsl-foot"><button type="button" class="dsl-a is-quiet${a.checked ? ' is-ck' : ''}" data-dsn-ck="${_rdE(cid)}">${_rdE(_rdT(a.checked ? 'dsc_checked' : 'dsc_mark'))}</button></p>` : '';
  return `<div class="dsl dsl6 dsr"><div class="dsl-hd">${tags ? `<div class="dsl-tags">${tags}</div>` : ''}<h3 class="dsl-title">${_rdE(ttl)}</h3>${sub ? `<p class="dsl-eb">${_rdE(sub)}</p>` : ''}${acts}</div>${where}${ladder}${ck}</div>`;
}
/* THE ROUTER: which screen stands (a read in flight is always its own screen) */
function dsnRender(host, o){
  const A = _dscAC(), busy = !!(A && A.busy);
  /* ARRIVING FROM ANOTHER PAGE LANDS ON THE LIST OF READS, however you came (a press inside Discover keeps its screen; a
     refresh puts back the place it kept, rdPlacePut; a read in flight is always its own screen) */
  if (!document.querySelector('#rd-page.dsn-page') && !busy){
    if (_dsn.resumed) _dsn.resumed = false; else { _dsn.screen = 'list'; _dsn.cid = null; _dsn.picked = false; _dsn.lview = 'reads'; }
  }
  if (busy) _dsn.screen = 'reading';
  if (_dsn.screen === 'results' && !(_dsn.run && dsnRun(_dsn.run))) _dsn.screen = _dsn.run ? 'results' : 'list';
  if (_dsn.screen === 'alert' && !_dsn.alert) _dsn.screen = 'list';
  dscLiveTurn();
  let inner, panel = '', head = false;
  const r = _dsn.screen === 'results' ? dsnRun(_dsn.run) : null;
  if (_dsn.screen !== 'new') { _dsn.pk = null; _dsn.pkMenu = false; }
  if (_dsn.screen === 'new'){ AC.scope = { ids: dsnChosen().ids }; inner = dsnNewHtml(); panel = _dsn.pk ? dsnPackPanel() : dsnNewPanel(); }
  else if (_dsn.screen === 'reading'){ inner = dsnReadingHtml(); }
  else if (r){ inner = dsnResultsHtml(r); }
  /* ALERT ME WHEN: an alert's own page, laid out as the results are */
  else if (_dsn.screen === 'alert'){ inner = amwPageHtml(); }
  else if (_dsn.screen === 'results'){ inner = `<div class="cun-head rdn-head"><button type="button" class="ac-link dsn-back" data-dsn-back>${_rdE(_rdT('dsn_back'))}</button></div><p class="dsc-quiet dsc-pad">${_rdE(_rdT('dsc_loading'))}</p>`; }
  else { _dsn.screen = 'list'; inner = dsnListHtml(); panel = _dsn.lview === 'alerts' ? amwListPanel() : dsnListPanel(); }
  void head;
  /* the choice stands from New read until the read ends; the list of reads and the results let it go */
  if ((_dsn.screen === 'list' || _dsn.screen === 'results') && !busy && !_dsc.starting && typeof AC !== 'undefined') AC.scope = null;
  /* a repaint keeps what is being typed and where the reader stood */
  const act = document.activeElement, keepId = act && act.closest && act.closest('#rd-page') && act.id ? act.id : '';
  const at = keepId && typeof listCaretAt === 'function' && (keepId === 'dsc-q' || keepId === 'dsn-q') ? listCaretAt('#' + keepId) : null;
  const sc0 = document.querySelector('#rd-page .cu-scroll'), top0 = sc0 ? sc0.scrollTop : 0, same = document.querySelector(`#rd-page[data-dsn-screen="${_dsn.screen}"]`);
  host.innerHTML = dsnPage(inner);
  const sc1 = host.querySelector('.cu-scroll'); if (sc1 && top0 && same && !(o && o.top)) sc1.scrollTop = top0;
  if (keepId && document.getElementById(keepId)){ if (at != null && typeof listCaretPut === 'function') listCaretPut('#' + keepId, at); else document.getElementById(keepId).focus({ preventScroll: true }); }
  dsnPanelPaint(panel, r);
  readsWire();
  if (typeof setActiveNav === 'function') setActiveNav('reads');
  if (typeof insWatchWidth === 'function') insWatchWidth();
}
function dsnPanelPaint(body, r){
  if (typeof insPaintPanel !== 'function') return;
  const base = { seat: RD_SEAT, head: false, jlHome: _rdT('nav_reads'), jlSay: rdJlSay };
  const A = _dscAC(), b = A && A.busy;
  if (_dsn.screen === 'reading' && b){
    insPaintPanel(Object.assign(base, { item: { id: 'drift' }, body: `<div class="dsl dsn-drift-panel">${dsnDriftHtml()}</div>`, jlTabWord: _rdT('dsc_tab_reading', { k: b.done, n: b.total }), jlPh: _rdT('jl_ph_any'), jlLinks: '' }));
    return;
  }
  /* stopped or done, its read known: the read's own panel (ring, answers as bars, Read them) */
  let doneRun = _dsn.screen === 'reading' && _dsn.run ? dsnRun(_dsn.run) : null;
  /* stopped before its record is written: the read as it stood when it stopped (its question, what was answered, what is left) */
  if (!doneRun && _dsn.screen === 'reading' && !b && _dsn.done && _dsn.done.stopped && _dsn.done.askId && A && A.stopped)
    doneRun = { id: _dsn.run || '', askIds: [_dsn.done.askId], ids: (_dsn.lastDone || []).concat(A.stopped.left || []), n: _dsn.done.k || 0, of: _dsn.done.n || 0, where: [], by: '', at: '' };
  /* stopped (as drawn): "Stopped · N left", the question, the ring of what was read and the answers as bars, and what is not read yet */
  const stopLeft = _dsn.done && _dsn.done.stopped && A && A.stopped ? (A.stopped.left || []).length : null;
  if (doneRun){ insPaintPanel(Object.assign(base, { item: { id: 'dsn:done:' + doneRun.id + (stopLeft != null ? ':s' + stopLeft : '') }, body: dslReadHtml(doneRun, stopLeft != null ? { stopped: true, left: stopLeft } : null), jlPh: _rdT('jl_ph_any') })); return; }
  if (_dsn.screen === 'reading'){
    const runIds = ((_dsn.run && dsnRun(_dsn.run)) || {}).ids || [], cid = _dsc.liveCid || runIds[runIds.length - 1] || null, askId = b ? (b.askId || (b.asks || [])[0]) : (_dsn.done && _dsn.done.askId);
    insPaintPanel(Object.assign(base, { item: { id: 'live:' + (cid || '') }, body: cid && askId ? `<div class="rfp-cap">${_rdE(_rdT('dsc_just_read'))}</div>${dscPaperHtml(askId, cid)}` : `<div class="rfp-panel is-drawn rdn-panel"><p class="ac-nl-hint">${_rdE(_rdT('dsc_live_first'))}</p></div>`,
      jlTabWord: _rdT(b ? 'dsc_tab_reading' : 'dsn_tab_done', { k: b ? b.done : 0, n: b ? b.total : 0 }), jlPh: _rdT('dsc_ph_clause'), jlLinks: cid && askId ? dscPaperLinksHtml(askId, cid) : '' }));
    return;
  }
  if (_dsn.screen === 'alert'){
    const w = _amwGet(_dsn.alert);
    if (w && _dsn.acid && _dsnGc(_dsn.acid)){ insPaintPanel(Object.assign(base, { item: { id: 'amw:' + w.id + ':' + _dsn.acid }, body: amwPanelHtml(w, _dsn.acid), jlPh: _rdT('dsc_ph_clause') })); return; }
    insPaintPanel(Object.assign(base, { item: { id: 'amw:' + _dsn.alert }, body: amwListPanelFor(w), jlPh: _rdT('jl_ph_any') }));
    return;
  }
  if (r && _dsn.cid){
    /* EVERY PLACE ITS ANSWERS WERE READ (dscPaperAllHtml); an answer pressed (_dsn.focusAsk) is landed on */
    const focus = r.askIds.includes(_dsn.focusAsk) ? _dsn.focusAsk : null;
    /* P-42 review (as drawn): the result's own panel — its badge, the contract and the answer, Open the paper · Redline it,
       where it was read, our playbook's ladder with the answer on it (dsnResultPanelHtml); the shared top line as on every page */
    insPaintPanel(Object.assign(base, { item: { id: 'paper:' + _dsn.cid + (focus ? ':' + focus : '') }, body: dsnResultPanelHtml(r, _dsn.cid, focus), jlPh: _rdT('dsc_ph_clause') }));
    if (focus && typeof landOn === 'function') landOn('[data-dsc-paper] [data-dsc-focus]', { focus: false, block: 'center', tries: 4 });
    return;
  }
  const pk = _dsn.screen === 'new' && _dsn.pk;
  if (_dsn.screen === 'new' && _dsc.fix && !pk){
    insPaintPanel(Object.assign(base, { item: { id: 'dsn:fix:' + (_dsc.fix.used == null ? '' : _dsc.fix.used) }, body: `<div class="rfp-panel is-drawn rdn-panel">${body}</div>`, jlPh: _rdT('jl_ph_any'),
      jlTabWord: _rdT('dsn_fix_tab'), jlTab0: { label: _rdT('dsn_fix_overview'), run: dsnFixShut } }));
    return;
  }
  const dsl = !pk && /^<div class="dsl[ "]/.test(body || '');
  insPaintPanel(Object.assign(base, { item: { id: 'dsn:' + _dsn.screen + ':' + (_dsn.sel || '') + (pk ? ':pk:' + _dsn.pk.mode : '') }, body: dsl ? body : `<div class="rfp-panel is-drawn rdn-panel${pk ? ' dsn-pk-panel' : ''}">${body}</div>`, jlPh: _rdT('jl_ph_any') },
    pk ? { jlTabWord: _rdT(_dsn.pk.id ? 'dsn_pk_change' : 'dsn_pk_build_t') } : {}));
}
/* START A READ from New read, or the rest of a read from its results */
async function dsnAsk(more){
  const A = _dscAC(); if (!A || A.busy || _dsc.starting) return;
  if (!_dscMay()){ dscSay(_rdT('ac_btn_viewer')); return; }
  let o, ch, typed = '';
  if (more){
    const r = dsnRun(more); if (!r) return;
    const w = Array.isArray(r.where) && r.where.length ? r.where : null;
    _dsn.pick = new Set(w || ['all']); _dsn.status = 'all'; _dsn.party = '';
    ch = dsnChosen();
    const p = r.packId ? (A.packs || []).find(x => x.id === r.packId) : null;
    o = p ? { pack: p } : { askId: r.askIds[0] };
  } else {
    const el = document.getElementById('dsc-q'); if (el && !_dsc.pack) _dsc.q = el.value;
    const q = String(_dsc.q || '').trim(); typed = q;
    if (!_dsc.pack && q.length < 3){ dscSay(_rdT('dsc_say_short')); return; }
    /* turned down BEFORE the page leaves for the reading screen: Jambo's panel says why and how to ask it (dsnFixSet) */
    if (!_dsc.pack && !_dsc.askId && typeof askColIsPortfolio === 'function' && askColIsPortfolio(q)){ dsnFixSet(q); return; }
    ch = dsnChosen();
    if (!ch.ids.length){ dscSay(_rdT('dsn_choose')); return; }
    o = _dsc.pack ? { pack: _dsc.pack } : (_dsc.askId ? { askId: _dsc.askId } : { question: q });
  }
  A.scope = { ids: ch.ids };
  _dsn.reading = { whereWords: ch.where.includes('all') ? _rdT('dsn_all_contracts') : ch.where.map(_dsnFolderName).join(', '), of: ch.ids.length, t0: Date.now() };
  Object.assign(o, { size: _dscSize(), where: ch.where, of: ch.ids.length, onRun: id => { _dsn.run = id; } });
  _dsc.say = ''; _dsc.fix = null; _dsc.liveCid = null; _dsc.liveAt = 0; _dsc.starting = true; _dsn.done = null; _dsn.screen = 'reading';
  renderReads({ top: true });
  let got = null;
  try { const pr = askColAskHere(o); setTimeout(() => { _dsc.starting = false; }, 0); got = await pr; } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnAsk (1)', _); got = null; }
  _dsc.starting = false;
  if (got && (got.short || got.portfolio || got.none)){
    _dsn.screen = more ? 'results' : 'new';
    if (got.portfolio && !more && typed){ dsnFixSet(typed); return; }
    /* from the results or the list there is no box to say it under: said where the reader looks */
    if (more){ renderReads(); if (typeof toast === 'function') toast(_rdT('dsn_all_read_here'), 'ok'); return; }
    dscSay(_rdT(got.short ? 'dsc_say_short' : got.portfolio ? 'dsc_say_count' : 'dsn_all_read_here')); return; }
  if (got){
    const askId = (got.asks && got.asks[0] && got.asks[0].id) || null;
    _dsn.done = { name: (got.asks && got.asks[0] && (o.pack ? o.pack.name : got.asks[0].name)) || '', askId, k: got.done || 0, n: (got.done || 0) + ((got.left || []).length), stopped: !!(got.stopped || (got.err && (got.left || []).length)) };
    if (got.runId) _dsn.run = got.runId;
    _dsc.q = ''; _dsc.askId = null; _dsc.pack = null;
  }
  _rd.loading = false;
  await rdLoad(true);
  if (dsnEndsOnResults()) return;
  renderReads();
  Promise.resolve(dsnWaitForRun()).catch(err => globalThis.hatiQuiet?.('views/reads:dsnAsk (2)', err));
}
/* A STOPPED READ'S RECORD IS WRITTEN ONCE THE FEW STILL WITH JAMBO FINISH: the screen asks again, bounded, until it stands,
   so its panel (the ring, the bars) and Ask another come without a refresh */
async function dsnWaitForRun(){
  for (let i = 0; i < 10 && _dsn.run && !dsnRun(_dsn.run); i++){
    await new Promise(r => setTimeout(r, 1500));
    if (typeof state === 'undefined' || state.view !== 'reads' || _dsn.screen !== 'reading' || (typeof AC !== 'undefined' && AC.busy)) return;
    _rd.loading = false; await rdLoad(true); if (dsnRun(_dsn.run)) renderReads();
  }
}
/* A READ THAT FINISHED GOES STRAIGHT TO ITS RESULTS (owner, 16 Nov 2026: "once the run is over, it should immediately
   jump to the results page instead of leaving us to press to get there"). A read that stopped (Stop, or a batch that
   broke) stays on its own screen, where Read the N left and Cancel read are. Only while the reader is still on that
   screen: one who left Discover meanwhile is not pulled back. */
function dsnEndsOnResults(){
  const D = _dsn.done, A = _dscAC();
  if (!D || D.stopped || (A && (A.busy || A.stopped)) || !_dsn.run || _dsn.screen !== 'reading') return false;
  if (typeof state !== 'undefined' && state.view !== 'reads') return false;
  dsnGo('results', { run: _dsn.run, cid: null, tab: 'all', q: '' });
  return true;
}
/* READ THE REST OF A STOPPED READ (owner, 15 Nov 2026: "the page does not finish reading … and I can't move on"):
   the rest is read on the same screen, and when it ends the screen says so — the count, the heading and its buttons
   follow what happened (before, the screen kept "Stopped" and the old count with no way on) */
async function dsnCarry(){
  const A = _dscAC(); if (!A || A.busy || !A.stopped || typeof askColCarryOn !== 'function') return;
  const D = _dsn.done || {};
  _dsc.liveCid = null; _dsc.liveAt = 0; _dsn.screen = 'reading';
  const pr = askColCarryOn(); renderReads({ top: true });
  let got = null; try { got = await pr; } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnCarry', _); got = null; }
  if (got){ const left = (got.left || []).length, n = D.n || ((got.done || 0) + left);
    _dsn.done = Object.assign({}, D, { k: Math.max(0, n - left), n, stopped: !!(got.stopped || (got.err && left)) }); }
  _rd.loading = false;
  await rdLoad(true);
  if (dsnEndsOnResults()) return;
  renderReads();
}
/* THE EXIT RAMP (owner, 15 Nov 2026: "I should have an exit ramp to cancel the whole work and go back to the discover
   page … a choice to either throw them away or save them"): Cancel stops the read at once and asks ONE question —
   keep what was read, or throw it away — and either way lands on Discover's list of reads */
function dsnCancelOpen(){
  const A = _dscAC(), b = A && A.busy, D = _dsn.done || {};
  const k = b ? b.done : (D.k || 0), n = b ? b.total : (D.n || k);
  openModal(`<div class="rvd-head"><div><div class="rvd-title">${_rdE(_rdT('dsn_cancel_t'))}</div>
      <div class="rvd-sub">${_rdE(_rdT('dsn_cancel_sub', { k, n }))}</div></div></div>
    <div class="rvd-body"><div class="rvd-note">${_rdE(_rdT('dsn_cancel_body'))}</div></div>
    <div class="rvd-foot">
      <button type="button" class="ui-btn ui-btn-primary" data-dsn-cx="keep">${_rdE(_rdT('dsn_cancel_keep'))}</button>
      <button type="button" class="ui-btn ui-btn-danger" data-dsn-cx="drop">${_rdE(_rdT('dsn_cancel_drop'))}</button>
      <button type="button" class="ui-btn" data-dlg-cancel data-dsn-cx="stay">${_rdE(_rdT('dsn_cancel_stay'))}</button>
    </div>`, { maxWidth: '480px' });
}
async function dsnCancelGo(how){
  const A = _dscAC();
  if (typeof closeModal === 'function') closeModal();
  if (how === 'stay') return;
  /* the read stops now (a "No, go on" left it reading) and is waited for, bounded, before leaving */
  if (A && A.busy && typeof askColStop === 'function') askColStop();
  const t0 = Date.now();
  while (A && A.busy && Date.now() - t0 < 15000) await new Promise(r => setTimeout(r, 100));
  if (A && A.busy) { toast(_rdT('dsn_cancel_slow'), 'warn'); return; }
  const runId = _dsn.run, r = runId ? dsnRun(runId) : null;
  if (A) A.stopped = null;
  _dsn.done = null;
  if (how === 'drop' && runId){
    try {
      const out = await api('columns/reads/' + encodeURIComponent(runId), 'DELETE');
      /* what this read wrote leaves this browser too, so the next read reads those contracts again */
      const askIds = (r && r.askIds) || [], ids = (r && r.ids) || [];
      if (A) askIds.forEach(a => { const m = A.ans[a]; if (m) ids.forEach(id => { delete m[id]; }); });
      ((out && out.asks) || []).forEach(a => { if (typeof askColDrop === 'function') try { askColDrop(a); } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnCancelGo (1)', _);} if (A){ delete A.ans[a]; delete A.asked[a]; delete A.asks[a]; } });
      _dsn.run = null; _dsn.sel = null;
      toast(_rdT('dsn_cancel_dropped'), 'ok');
    } catch (e){ toast((e && e.message) || _rdT('dsn_cancel_fail'), 'err'); }
  } else toast(_rdT('dsn_cancel_kept'), 'ok');
  if (typeof askColSummary === 'function') try { await askColSummary(true); } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnCancelGo (2)', _);}
  _rd.loading = false;
  await rdLoad(true);
  dsnGo('list', { cid: null, tab: 'all', q: '' });
  /* a kept read is written on the server once the few contracts still with Jambo finish: the list asks again,
     bounded, until it stands there */
  if (how === 'keep' && runId) for (let i = 0; i < 20 && !dsnRun(runId); i++){
    await new Promise(r => setTimeout(r, 3000));
    if (typeof state === 'undefined' || state.view !== 'reads' || _dsn.screen !== 'list') break;
    _rd.loading = false; await rdLoad(true);
  }
}
/* THE LIST'S ASK BOX ONLY FILLS NEW READ (P-42): the words go into its box, every folder chosen; nothing is read until
   its own press (a list question is turned there, dsnFixSet, as ever) */
function dsnAskFromList(){
  if (!_dscMay() || (typeof AC !== 'undefined' && AC.busy)) return;
  const q = String(_dsn.ask || '').trim();
  _dsc.q = q; _dsc.askId = null; _dsc.pack = null; _dsc.fix = null; _dsc.say = ''; _dsn.ask = '';
  _dsn.pick = new Set(['all']); _dsn.status = 'all'; _dsn.party = '';
  dsnGo('new');
  setTimeout(() => { const box = document.getElementById('dsc-q'); if (box){ box.focus(); try { box.setSelectionRange(box.value.length, box.value.length); } catch (_){ globalThis.hatiQuiet?.('views/reads:dsnAskFromList', _); /* not a text box */ } } }, 0);
}
/* THROW AWAY THIS READ, from its results (P-42): the same throw-away the Cancel read dialog has (dsnCancelGo('drop')):
   only this read; answers kept elsewhere stay. It asks first, since the server keeps no copy to undo from. */
async function dsnThrowAway(){
  if (!_dsn.run || !_dscMay()) return;
  const yes = (typeof confirmDialog === 'function') ? await confirmDialog({ title: _rdT('dsn_throw_t'), message: _rdT('dsn_throw_body'), confirmLabel: _rdT('dsn_cancel_drop'), danger: true }) : true;
  if (yes) Promise.resolve(dsnCancelGo('drop')).catch(err => globalThis.hatiQuiet?.('views/reads:dsnThrowAway', err));
}
/* Jambo's "read the next" on Discover only FILLS New read with that question (a chip never reads on its own) */
function dsnFill(r){
  const A = _dscAC(), p = r.pack && A ? (A.packs || []).find(x => x.id === r.pack.id) : null, a = A && A.asks ? A.asks[r.askIds[0]] : null;
  _dsc.pack = p || null; _dsc.askId = p ? null : r.askIds[0]; _dsc.q = p ? '' : ((a && a.question) || r.q || '');
  _dsn.pick = new Set(['all']); _dsn.status = 'all'; _dsn.party = '';
  dsnGo('new');
}
function dsnGo(screen, o){
  if (screen !== _dsn.screen) _dsn.allDocs = false;
  _dsn.screen = screen; Object.assign(_dsn, o || {});
  _dsn.picked = false;
  if (o && 'run' in o) _dsn.sort = null;
  if (screen !== 'new'){ _dsc.say = ''; }
  if (typeof rdKeep === 'function') rdKeep();
  renderReads({ top: true });
}
if (typeof document !== 'undefined' && !document._dsnCxWired){ document._dsnCxWired = true;
  document.addEventListener('click', e => { const el = e.target && e.target.closest ? e.target.closest('[data-dsn-cx]') : null; if (!el) return;
    e.preventDefault(); e.stopPropagation(); Promise.resolve(dsnCancelGo(el.getAttribute('data-dsn-cx'))).catch(err => globalThis.hatiQuiet?.('views/reads:load (1)', err)); }, true);
}
if (typeof document !== 'undefined' && !document._dsnWired){ document._dsnWired = true;
  const stop = e => { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); };
  document.addEventListener('click', e => {
    if (typeof state === 'undefined' || state.view !== 'reads' || !document.querySelector('#rd-page.dsn-page')) return;
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (!t.closest('#rd-page') && !t.closest('#ins-panel')) return;
    let el;
    if ((el = t.closest('[data-dsn-gopen]'))){ stop(e); dsnGo('results', { run: el.getAttribute('data-dsn-gopen'), cid: null, tab: el.getAttribute('data-dsn-gtab') || 'all', q: '' }); return; }
    if ((el = t.closest('[data-dsl-eg]'))){ stop(e); if (typeof AC !== 'undefined' && AC.busy) return; const q = _rdT(DSL_EGS[Number(el.getAttribute('data-dsl-eg')) - 1] || DSL_EGS[0]); _dsc.q = q; _dsc.askId = null; _dsc.pack = null; _dsc.say = ''; _dsc.fix = null; renderReads(); const box = document.getElementById('dsc-q'); if (box) box.focus(); return; }
    if (t.closest('[data-dsl-all]')){ stop(e); _dsn.allDocs = !_dsn.allDocs; renderReads(); return; }
    /* P-42: the list's chips and "+ filter" menus, the ask box that fills New read, the panel's Stop, show the filed */
    if ((el = t.closest('[data-dsn-ltab]'))){ stop(e); _dsn.ltab = el.getAttribute('data-dsn-ltab'); _dsn.sel = null; renderReads(); return; }
    if ((el = t.closest('[data-dsn-fopen]'))){ stop(e); const m = el.parentNode && el.parentNode.querySelector('.apn-rule-menu');
      document.querySelectorAll('#rd-page .apn-rule-menu').forEach(x => { if (x !== m){ x.hidden = true; const b = x.parentNode && x.parentNode.querySelector('[data-dsn-fopen]'); if (b) b.setAttribute('aria-expanded', 'false'); } });
      if (m){ m.hidden = !m.hidden; el.setAttribute('aria-expanded', String(!m.hidden)); } return; }
    if ((el = t.closest('[data-dsn-fset]'))){ stop(e); const k = el.getAttribute('data-dsn-fset'), v = el.getAttribute('data-v') || '';
      if (k === 'nfolder'){ _dsn.pick = new Set([v || 'all']); _dsn.party = ''; }
      else if (k === 'status') _dsn.status = v || 'all'; else if (k === 'party') _dsn.party = v;
      else if (k === 'when') _dsn.f.when = v || 'all'; else _dsn.f[k] = v;
      if (_dsn.screen === 'list') _dsn.sel = null; renderReads(); return; }
    if (t.closest('[data-dsn-askgo]')){ stop(e); dsnAskFromList(); return; }
    if (t.closest('[data-dsn-stop]')){ stop(e); if (typeof askColStop === 'function') askColStop(); return; }
    if (t.closest('[data-dsn-filed]')){ stop(e); _dsn.filedAll = !_dsn.filedAll; renderReads(); return; }
    if (t.closest('[data-dsn-throw]')){ stop(e); Promise.resolve(dsnThrowAway()).catch(err => globalThis.hatiQuiet?.('views/reads:load (2)', err)); return; }
    if ((el = t.closest('[data-dsn-again]'))){ stop(e); const r = dsnRun(el.getAttribute('data-dsn-again'));
      if (r) dsnFill({ pack: r.packId ? { id: r.packId } : null, askIds: r.askIds, q: dsnRunQuestion(r) });
      else if (_dsn.done && _dsn.done.askId) dsnFill({ pack: null, askIds: [_dsn.done.askId], q: '' }); return; }
    if ((el = t.closest('[data-dsn-keepq]'))){ stop(e); if (typeof askColKeep === 'function') Promise.resolve(askColKeep(el.getAttribute('data-dsn-keepq'), el.getAttribute('data-on') === '1')).catch((err) => { globalThis.hatiQuiet?.('views/reads:load (3)', err);}).then(() => rdLoad(true)).catch(err => globalThis.hatiQuiet?.('views/reads:load (chain) (1)', err)); return; }
    if (t.closest('#dsn-new, [data-dsn-new]')){ stop(e); _dsc.q = ''; _dsc.askId = null; _dsc.pack = null; _dsc.fix = null; _dsc.say = ''; dsnGo('new'); setTimeout(() => { const q = document.getElementById('dsc-q'); if (q) q.focus(); }, 0); return; }
    if (t.closest('[data-dsn-back]')){ stop(e); dsnGo('list', { cid: null, tab: 'all', q: '' }); return; }
    if (t.closest('#dsc-go')){ stop(e); Promise.resolve(dsnAsk()).catch(err => globalThis.hatiQuiet?.('views/reads:load (4)', err)); return; }
    if ((el = t.closest('[data-dsn-fix-use]'))){ stop(e); dsnFixUse(Number(el.getAttribute('data-dsn-fix-use'))); return; }
    if (t.closest('[data-dsn-fix-back]')){ stop(e); dsnFixBack(); return; }
    if (t.closest('[data-dsn-fix-count]')){ stop(e); const f = _dsc.fix; if (f && typeof jlAsk === 'function') jlAsk(f.yours); return; }
    if (t.closest('[data-dsn-results]')){ stop(e); dsnGo(_dsn.run ? 'results' : 'list', { cid: null, tab: 'all', q: '' }); return; }
    if ((el = t.closest('[data-dsn-open]'))){ stop(e); dsnGo('results', { run: el.getAttribute('data-dsn-open'), cid: null, tab: 'all', q: '' }); return; }
    if ((el = t.closest('[data-dsn-more]'))){ stop(e); Promise.resolve(dsnAsk(el.getAttribute('data-dsn-more'))).catch(err => globalThis.hatiQuiet?.('views/reads:load (5)', err)); return; }
    if ((el = t.closest('[data-dsn-refetch]'))){ stop(e); rdnRetry(String(el.getAttribute('data-dsn-refetch') || '').split(',').filter(Boolean)); return; }
    if ((el = t.closest('[data-dsn-run]'))){ stop(e); const id = el.getAttribute('data-dsn-run');
      /* A PRESS CHOOSES, A SECOND OPENS (the list inspector's rule): the read chosen for you on arrival is not yet yours,
         so the first press on it shows its summary, never its results */
      if (_dsn.sel === id && _dsn.picked){ dsnGo('results', { run: id, cid: null, tab: 'all', q: '' }); return; }
      _dsn.sel = id; _dsn.picked = true; renderReads(); return; }
    if ((el = t.closest('[data-dsn-pick]'))){ stop(e); const k = el.getAttribute('data-dsn-pick');
      if (k === 'all') _dsn.pick = new Set(['all']);
      else { _dsn.pick.delete('all'); if (_dsn.pick.has(k)) _dsn.pick.delete(k); else _dsn.pick.add(k); if (!_dsn.pick.size) _dsn.pick.add('all'); }
      _dsn.party = ''; renderReads(); return; }
    if (t.closest('[data-dsn-clear]')){ stop(e); _dsn.pick = new Set(['all']); _dsn.party = ''; renderReads(); return; }
    if ((el = t.closest('[data-dsn-sort]'))){ stop(e); const k = el.getAttribute('data-dsn-sort');
      _dsn.sort = (_dsn.sort && _dsn.sort.k === k) ? { k, dir: -_dsn.sort.dir } : { k, dir: 1 }; renderReads(); return; }
    if ((el = t.closest('[data-dsn-tab]'))){ stop(e); _dsn.tab = el.getAttribute('data-dsn-tab'); _dsn.cid = null; _dsn.amenu = null; renderReads(); return; }
    if ((el = t.closest('[data-dsn-clause]'))){ stop(e); const r = dsnRun(_dsn.run); if (r) dscLand(r.askIds[0], el.getAttribute('data-dsn-clause'), false); return; }
    if ((el = t.closest('[data-dsn-ck]'))){ stop(e); const r = dsnRun(_dsn.run);
      if (r && !el.disabled && typeof askColCheck === 'function') Promise.resolve(askColCheck(r.askIds[0], el.getAttribute('data-dsn-ck'))).catch((err) => { globalThis.hatiQuiet?.('views/reads:load (6)', err);}).then(() => renderReads()).catch(err => globalThis.hatiQuiet?.('views/reads:load (chain) (2)', err)); return; }
    if ((el = t.closest('[data-dsn-row]'))){ stop(e); const id = el.getAttribute('data-dsn-row');
      /* an answer pressed lands on its own place on the paper; the row elsewhere shows them all from the top */
      const q = t.closest('[data-dsn-q]'), f = q ? q.getAttribute('data-dsn-q') : null;
      if (_dsn.cid !== id || (_dsn.focusAsk || null) !== f){ _dsn.cid = id; _dsn.focusAsk = f; renderReads(); } return; }
    if (t.closest('[data-dsn-xlsx]')){ stop(e); dsnExportShut(); const r = dsnRun(_dsn.run), S = r && dsnResultsShown(r); if (S && typeof askColXlsx === 'function') askColXlsx(r.askIds, S.list.map(x => x.id), r.packId ? dsnRunName(r) : (dsnRunQuestion(r) || dsnRunName(r))).catch(err => globalThis.hatiQuiet?.('views/reads:askColXlsx', err)); return; }
    if (t.closest('[data-dsn-copy]')){ stop(e); dsnExportShut(); const r = dsnRun(_dsn.run), S = r && dsnResultsShown(r); if (S && typeof askColCopyMany === 'function') Promise.resolve(askColCopyMany(r.askIds, S.list.map(x => x.id))).catch(err => globalThis.hatiQuiet?.('views/reads:load (7)', err)); return; }
    /* Delete question asks first (askColDelete's own confirm) and cannot be undone; the list of reads is read again after */
    if ((el = t.closest('[data-dsn-del]'))){ stop(e); const r = dsnRun(el.getAttribute('data-dsn-del'));
      if (r && typeof askColDelete === 'function') Promise.resolve(askColDelete(r.askIds[0])).catch((err) => { globalThis.hatiQuiet?.('views/reads:load (8)', err);}).then(() => { _dsn.sel = null; Promise.resolve(rdLoad(true)).catch(err => globalThis.hatiQuiet?.('views/reads:load (9)', err)); }).catch(err => globalThis.hatiQuiet?.('views/reads:load (chain) (3)', err)); return; }
    if ((el = t.closest('[data-dsn-keep]'))){ stop(e); const r = dsnRun(_dsn.sel);
      if (r && typeof askColKeep === 'function') Promise.resolve(askColKeep(r.askIds[0], el.getAttribute('data-dsn-keep') === '1')).catch((err) => { globalThis.hatiQuiet?.('views/reads:load (10)', err);}).then(() => rdLoad(true)).catch(err => globalThis.hatiQuiet?.('views/reads:load (chain) (4)', err)); return; }
  }, true);
  document.addEventListener('change', e => {
    const s = e.target && e.target.closest ? e.target.closest('#rd-page.dsn-page select[data-dsn-f]') : null; if (!s) return;
    const k = s.getAttribute('data-dsn-f'), v = s.value;
    if (k === 'nfolder'){ _dsn.pick = new Set([v || 'all']); _dsn.party = ''; }
    else if (k === 'status') _dsn.status = v; else if (k === 'party') _dsn.party = v;
    else _dsn.f[k] = v;
    renderReads();
  });
  document.addEventListener('input', e => { const id = e.target && e.target.id; if (!_dsn.pk || typeof state === 'undefined' || state.view !== 'reads') return;
    if (id === 'dsn-pk-name'){ _dsn.pk.name = e.target.value; const b = document.querySelector('[data-dsn-pksave]'); if (b) b.disabled = !(_dsn.pk.qs.size && _dsn.pk.name.trim()); }
    if (id === 'dsn-pk-own') _dsn.pk.own = e.target.value; });
  document.addEventListener('keydown', e => { if (typeof state === 'undefined' || state.view !== 'reads') return;
    if (e.key === 'Escape' && _dsn.pkMenu){ e.preventDefault(); _dsn.pkMenu = false; renderReads(); return; }
    if (e.key === 'Enter' && e.target && e.target.id === 'dsn-pk-own'){ e.preventDefault(); dsnPackAddOwn(); } });
  document.addEventListener('pointerdown', e => { if (!_dsn.pkMenu || typeof state === 'undefined' || state.view !== 'reads') return;
    if (e.target && e.target.closest && e.target.closest('.dsn-pk, #ins-panel')) return; _dsn.pkMenu = false; _dsn.pkPeek = null; renderReads(); }, true);
  document.addEventListener('input', e => { if (e.target && e.target.id === 'dsn-ask' && state.view === 'reads') _dsn.ask = e.target.value; });
  document.addEventListener('keydown', e => { if (e.target && e.target.id === 'dsn-ask' && e.key === 'Enter' && !e.isComposing && state.view === 'reads'){ e.preventDefault(); dsnAskFromList(); } });
  document.addEventListener('pointerdown', e => { if (typeof state === 'undefined' || state.view !== 'reads') return;
    if (e.target && e.target.closest && e.target.closest('#rd-page .apn-rule-w')) return;
    document.querySelectorAll('#rd-page.dsn-page .apn-rule-menu:not([hidden])').forEach(x => { x.hidden = true; }); }, true);
  document.addEventListener('input', e => { if (e.target && e.target.id === 'dsn-q' && state.view === 'reads'){ _dsn.q = e.target.value; _dsn.cid = null; renderReads(); } });
  document.addEventListener('keydown', e => {
    if (typeof state === 'undefined' || state.view !== 'reads' || !e.target || !e.target.closest || !document.querySelector('#rd-page.dsn-page')) return;
    if (e.target.id === 'dsc-q' && e.key === 'Enter' && !e.isComposing){ stop(e); Promise.resolve(dsnAsk()).catch(err => globalThis.hatiQuiet?.('views/reads:load (11)', err)); return; }
    const row = e.target.closest('#rd-page [data-dsn-run], #rd-page [data-dsn-row], #rd-page [data-dsn-pick]');
    if (row && e.target === row && (e.key === 'Enter' || e.key === ' ')){ stop(e); row.click(); return; }
    if (row && e.target === row && (e.key === 'ArrowDown' || e.key === 'ArrowUp')){ stop(e);
      const to = e.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling; if (to && to.getAttribute('tabindex') === '0'){ const attr = ['data-dsn-run', 'data-dsn-row', 'data-dsn-pick'].find(a => to.hasAttribute(a)); to.click();
        const again = document.querySelector(`#rd-page [${attr}="${CSS.escape(to.getAttribute(attr))}"]`); if (again) again.focus(); } }
  }, true);
}

if (typeof document !== 'undefined' && !document._rdnWired){ document._rdnWired = true;
  document.addEventListener('click', e => {
    if (typeof state === 'undefined' || state.view !== 'reads') return;
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const A = _dscAC();
    let el;
    if ((el = t.closest('[data-rdn-table]'))){ e.preventDefault(); e.stopPropagation(); readsTableOpen(el.getAttribute('data-rdn-table')); return; }
    if (!t.closest('#rd-page.dsc-page') && !t.closest('#ins-panel')) return;
    if (t.closest('#dsc-stop')){ e.preventDefault(); e.stopPropagation(); if (typeof askColStop === 'function') askColStop(); return; }
    if (t.closest('#dsc-carry, [data-dsn-carry]')){ e.preventDefault(); e.stopPropagation(); dsnCarry(); return; }
    if (t.closest('#dsn-cancel')){ e.preventDefault(); e.stopPropagation(); dsnCancelOpen(); return; }
    if (t.closest('[data-dsc-unpack]')){ e.preventDefault(); e.stopPropagation(); _dsc.pack = null; _dsc.say = ''; renderReads(); const q = document.getElementById('dsc-q'); if (q) q.focus(); return; }
    if (t.closest('[data-dsn-pkmenu]')){ _dsnStop(e); _dsn.pkMenu = !_dsn.pkMenu; renderReads(); return; }
    /* P-42 review: a pack's own Ask this pack (the pop-up or the panel) FILLS the box with that pack, as its chip does; a
       press on a pack's name in the pop-up shows its questions in the panel */
    if ((el = t.closest('[data-dsn-pkask]'))){ _dsnStop(e); if (A && A.busy) return;
      const p = _dsnPacks().find(x => x.id === el.getAttribute('data-dsn-pkask')) || null; _dsn.pkMenu = false; _dsn.pkPeek = null;
      if (p){ dsnPackCurSet(p.id); _dsc.pack = p; _dsc.q = ''; _dsc.askId = null; _dsc.say = ''; _dsc.fix = null; } renderReads(); return; }
    if ((el = t.closest('[data-dsn-pkpeek]'))){ _dsnStop(e); _dsn.pkPeek = el.getAttribute('data-dsn-pkpeek'); renderReads(); return; }
    if ((el = t.closest('[data-dsn-size]'))){ _dsnStop(e); _dsn.size = Number(el.getAttribute('data-dsn-size')); renderReads(); return; }
    if ((el = t.closest('[data-dsn-pkbuild]'))){ _dsnStop(e); dsnPackStart(null);
      /* "+ Another question, read in the same pass" (P-42): the pack builder, the question typed already in it */
      const q0 = String(_dsc.q || '').trim().replace(/\s+/g, ' '); if (el.hasAttribute('data-dsn-pkseed') && q0.length >= 3 && !(typeof askColIsPortfolio === 'function' && askColIsPortfolio(q0))) _dsn.pk.qs.set(_dsnPkKey(q0), { question: q0, name: q0.slice(0, 40), std: '' });
      renderReads(); setTimeout(() => { const n = document.getElementById('dsn-pk-name'); if (n && typeof fieldFocus === 'function') fieldFocus(n); else if (n) n.focus(); }, 0); return; }
    if (t.closest('[data-dsn-pkcancel]')){ _dsnStop(e); _dsn.pk = null; renderReads(); return; }
    if ((el = t.closest('[data-dsn-pkedit]'))){ _dsnStop(e); dsnPackStart(_dsnPacks().find(x => x.id === el.getAttribute('data-dsn-pkedit'))); renderReads(); return; }
    if ((el = t.closest('[data-dsn-pkdel]'))){ _dsnStop(e); Promise.resolve(dsnPackDelete(_dsnPacks().find(x => x.id === el.getAttribute('data-dsn-pkdel')))).catch(err => globalThis.hatiQuiet?.('views/reads:load (12)', err)); return; }
    if (t.closest('[data-dsn-pksave]')){ _dsnStop(e); Promise.resolve(dsnPackSave()).catch(err => globalThis.hatiQuiet?.('views/reads:load (13)', err)); return; }
    if (t.closest('[data-dsn-pkadd]')){ _dsnStop(e); dsnPackAddOwn(); return; }
    if ((el = t.closest('[data-dsn-pkq]')) && _dsn.pk){ _dsnStop(e); const k = el.getAttribute('data-dsn-pkq'), K = _dsn.pk; K.say = '';
      if (K.qs.has(k)) K.qs.delete(k);
      else if (K.qs.size < DSN_PACK_MAX){ const x = dsnStdQuestions().flatMap(g => g.items).find(i => i.key === k); if (x) K.qs.set(k, { question: x.question, name: x.name, std: x.std }); }
      renderReads(); return; }
    if ((el = t.closest('[data-dsc-pack]'))){ e.preventDefault(); e.stopPropagation(); if (A && A.busy) return; _dsn.pkMenu = false;
      const p = ((A && A.packs) || []).find(x => x.id === el.getAttribute('data-dsc-pack')) || null;
      _dsc.pack = (_dsc.pack && p && _dsc.pack.id === p.id) ? null : p; _dsc.q = ''; _dsc.askId = null; _dsc.say = ''; _dsc.fix = null; renderReads(); return; }
    if ((el = t.closest('[data-dsc-q]'))){ e.preventDefault(); e.stopPropagation(); if (A && A.busy) return;
      const id = el.getAttribute('data-dsc-q'), a = A && A.asks ? A.asks[id] : null;
      if (_dsc.askId === id){ _dsc.askId = null; _dsc.q = ''; } else if (a){ _dsc.askId = id; _dsc.q = a.question || ''; }
      _dsc.pack = null; _dsc.say = ''; _dsc.fix = null; renderReads(); const q = document.getElementById('dsc-q'); if (q) q.focus(); return; }
    if ((el = t.closest('[data-dsc-open]'))){ e.preventDefault(); e.stopPropagation(); dscLand(el.getAttribute('data-dsc-ask'), el.getAttribute('data-dsc-open'), false); return; }
    if ((el = t.closest('[data-dsc-redline]'))){ e.preventDefault(); e.stopPropagation(); dscLand(el.getAttribute('data-dsc-ask'), el.getAttribute('data-dsc-redline'), true); return; }
  }, true);
  /* the ask box keeps its words through every repaint; words typed over a question brought back are a new question */
  document.addEventListener('input', e => { if (e.target && e.target.id === 'dsc-q' && typeof state !== 'undefined' && state.view === 'reads'){
    _dsc.q = e.target.value; const A = _dscAC(), a = _dsc.askId && A && A.asks ? A.asks[_dsc.askId] : null;
    if (a && String(a.question || '') !== _dsc.q) _dsc.askId = null;
    if (_dsc.say){ _dsc.say = ''; const s = document.querySelector('#rd-page .dsc-say'); if (s) s.remove(); }
    /* words typed over a suggestion Jambo put in the box are the reader's own again: his panel stops saying "In the box" */
    const f = _dsc.fix; if (f && f.used != null && f.alts[f.used] && f.alts[f.used].q !== _dsc.q){ f.used = null; renderReads(); } } });
}

/* THE DOORS, EVERY ONE AN EXISTING ONE */
function readsOpen(askId){
  _rd.sel = askId ? (String(askId).startsWith('pack:') || String(askId).startsWith('ask:') ? String(askId) : 'ask:' + askId) : _rd.sel;
  _rd.filter = 'all'; _rd.q = '';
  if (typeof lhBoxSet === 'function') lhBoxSet(RD_SEAT, '');
  if (_rd.sel && typeof insSelect === 'function') insSelect(RD_SEAT, _rd.sel);
  _rdBack = _rd.sel;
  if (state.view !== 'reads' && typeof setView === 'function') setView('reads'); else renderReads();
}
/* to the Contracts list, then the act there (the one door: a read goes out from where the answers land) */
/* EVERY PRESS FROM READS LANDS ON THE READ, never first on Jambo's conversation (owner, 29 Oct 2026: the row's
   "Next 50 →" showed the talk, then the read; the panel's button, only drawn on Overview, did not): the words said
   on Reads count as seen before Contracts is painted (pdTalkSeenAll), so both presses are one door */
function rdOnContracts(then){
  if (typeof pdTalkSeenAll === 'function') try { pdTalkSeenAll(); } catch (_){ globalThis.hatiQuiet?.('views/reads:rdOnContracts', _);}
  const go = () => { if (typeof regPlaceSet === 'function') regPlaceSet({ show: 'list' }); if (typeof regFoldersShut === 'function') regFoldersShut(); if (typeof setView === 'function') setView('register'); };
  if (!(typeof window.dkLeavePageThen === 'function' && window.dkLeavePageThen(go))) go();
  let n = 0;
  const tick = () => { if (document.querySelector('#reg-tbody') && typeof askColOn === 'function' && askColOn()){ then(); return; } if (++n < 40) setTimeout(tick, 100); };
  setTimeout(tick, 100);
}
/* EVERY QUESTION IS ASKED IN DISCOVER (owner, 22 Nov 2026: "There is not asking a column again only the features
   related to discovery"): Ask again, a read's next batch and the narrow list's New read all land on Discover's own New
   read (dsnFill: the question, or the pack chosen, in its box; the first not yet read are what its button reads), never
   on Contracts. A press inside the old read table or the narrow list arrives there too (_dsn.resumed keeps the screen). */
function rdNewRead(r){
  _rd.table = null; _dsn.resumed = true;
  if (r) dsnFill(r);
  else { _dsc.q = ''; _dsc.askId = null; _dsc.pack = null; _dsc.fix = null; _dsc.say = ''; _dsn.pick = new Set(['all']); _dsn.status = 'all'; _dsn.party = ''; dsnGo('new'); }
  setTimeout(() => { const q = document.getElementById('dsc-q'); if (q){ q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (_){ globalThis.hatiQuiet?.('views/reads:rdNewRead', _); /* not a text box */ } } }, 0);
}
function readsAskNew(){
  if (state.view === 'reads' && document.querySelector('#rd-page.dsc-page') && _dsn.screen === 'new'){ const q = document.getElementById('dsc-q'); if (q) q.focus(); return; }
  rdNewRead(null);
}
function readsNext(key){ const r = rdFind(key); if (r) rdNewRead(r); }
function readsAgain(key){ const r = rdFind(key); if (r) rdNewRead(r); }
/* OPEN THE TABLE STAYS ON THIS PAGE (round 4): the read table opens inside Reads, never by way of Contracts */
function readsTable(key){ readsTableOpen(key); }
function readsRisk(key){
  const r = rdFind(key); if (!r) return;
  rdOnContracts(async () => { if (typeof askColLoad === 'function') await askColLoad(r.askIds[0], (typeof askColShown === 'function' ? askColShown() : []).slice(0, 500));
    const ids = (typeof askColAtRisk === 'function') ? askColAtRisk(r.askIds[0]) : [];
    if (ids.length && typeof regShowOnly === 'function') regShowOnly(ids, _rdT('ac_risk_label', { name: r.name })); });
}
function readsWire(){
  if (document._rdWired) return;
  document._rdWired = true;
  document.addEventListener('click', e => {
    if (state.view !== 'reads') return;
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const inPage = t.closest('#rd-page'), inPanel = t.closest('#ins-panel');
    if (!inPage && !inPanel) return;
    let el;
    if ((el = t.closest('#rd-ask'))){ readsAskNew(); return; }
    if (_rd.table){
      const tr = rdFind(_rd.table.key);
      if ((el = t.closest('[data-rdt-back]'))){ readsTableBack(); return; }
      if ((el = t.closest('[data-rdt-tab]'))){ _rd.table.tab = el.getAttribute('data-rdt-tab'); rdKeep(); rdTablePaint(); return; }
      if ((el = t.closest('[data-rdt-xlsx]')) && tr){ dsnExportShut(); if (typeof askColXlsx === 'function') askColXlsx(tr.askIds, rdTableRows(tr).map(x => x.id), tr.name || '').catch(err => globalThis.hatiQuiet?.('views/reads:askColXlsx (table)', err)); return; }
      if ((el = t.closest('[data-rdt-copy]')) && tr){ dsnExportShut(); if (typeof askColCopyMany === 'function') Promise.resolve(askColCopyMany(tr.askIds, rdTableRows(tr).map(x => x.id))).catch(err => globalThis.hatiQuiet?.('views/reads:readsWire (1)', err)); return; }
      if ((el = t.closest('[data-rdt-again]')) && tr){ readsAgain(tr.key); return; }
      if ((el = t.closest('[data-rdt-go]')) && _rd.table.cid){ if (typeof AC !== 'undefined') AC.chosen = { askId: el.getAttribute('data-rdt-go'), cid: _rd.table.cid }; if (typeof askColGo === 'function') askColGo(); return; }
      if ((el = t.closest('[data-rdt-ck]')) && _rd.table.cid && !el.disabled){ const cid = _rd.table.cid; if (typeof askColCheck === 'function') askColCheck(el.getAttribute('data-rdt-ck'), cid).then(() => rdTablePaint()).catch(err => globalThis.hatiQuiet?.('views/reads:readsWire (2)', err)); return; }
      if ((el = t.closest('[data-rdt-row]'))){ const id = el.getAttribute('data-rdt-row'); if (_rd.table.cid === id) return; _rd.table.cid = id; rdKeep(); rdTablePaint(); return; }
    }
    if ((el = t.closest('[data-rd-next]'))){ e.stopPropagation(); readsNext(el.getAttribute('data-rd-next'), typeof acSize === 'function' ? acSize() : 50); return; }
    if ((el = t.closest('[data-rd-again]'))){ e.stopPropagation(); readsAgain(el.getAttribute('data-rd-again')); return; }
    if ((el = t.closest('[data-rd-act]')) && _rd.sel){
      const act = el.getAttribute('data-rd-act');
      if (act === 'next') readsNext(_rd.sel, Number(el.getAttribute('data-rd-n')) || (typeof acSize === 'function' ? acSize() : 50));
      else if (act === 'again') readsAgain(_rd.sel);
      else if (act === 'table') readsTable(_rd.sel);
      else if (act === 'risk') readsRisk(_rd.sel);
      else if (act === 'unlist'){ const r = rdFind(_rd.sel); if (r && typeof askColDrop === 'function'){ askColDrop(r.askIds[0]); renderReads(); } }
      else if (act === 'delete'){ const r = rdFind(_rd.sel); if (r && typeof askColDelete === 'function') Promise.resolve(askColDelete(r.askIds[0])).then(() => rdLoad(true)).catch((err) => { globalThis.hatiQuiet?.('views/reads:readsWire (3)', err);}); }
      return;
    }
    if ((el = t.closest('[data-rd-row]'))){
      const key = el.getAttribute('data-rd-row');
      if (_rd.sel === key) return;
      _rd.sel = key;
      if (typeof insSelect === 'function') insSelect(RD_SEAT, key);
      renderReads(); return;
    }
  });
  document.addEventListener('input', e => {
    if (state.view !== 'reads' || !_rd.table || !e.target || e.target.id !== 'rdt-q') return;
    _rd.table.q = e.target.value; rdTablePaint();
  });
  document.addEventListener('keydown', e => {
    if (state.view !== 'reads') return;
    const trow = e.target && e.target.closest ? e.target.closest('[data-rdt-row]') : null;
    if (trow && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); trow.click(); return; }
    if (trow && (e.key === 'ArrowDown' || e.key === 'ArrowUp')){
      const to = e.key === 'ArrowDown' ? trow.nextElementSibling : trow.previousElementSibling;
      if (to && to.hasAttribute('data-rdt-row')){ e.preventDefault(); to.click(); const again = document.querySelector(`[data-rdt-row="${CSS.escape(to.getAttribute('data-rdt-row'))}"]`); if (again) again.focus(); }
      return;
    }
    if (_rd.table && e.key === 'Escape' && !(e.target && e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]'))){ e.preventDefault(); readsTableBack(); return; }
    const row = e.target && e.target.closest ? e.target.closest('[data-rd-row]') : null;
    if (row && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); row.click(); }
    if (row && (e.key === 'ArrowDown' || e.key === 'ArrowUp')){
      const to = e.key === 'ArrowDown' ? row.nextElementSibling : row.previousElementSibling;
      if (to && to.hasAttribute('data-rd-row')){ e.preventDefault(); to.click(); const again = document.querySelector(`[data-rd-row="${CSS.escape(to.getAttribute('data-rd-row'))}"]`); if (again) again.focus({ preventScroll: false }); }
    }
  });
}
function readsCss(){ return `
  .rd-page{min-height:0}
  .rd-ins .sap-band{padding-top:var(--page-pad-t);display:flex;flex-direction:column;gap:var(--s-2)}
  .rd-head{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--s-3);flex-wrap:wrap}
  .rd-hl{display:flex;align-items:baseline;gap:6px 10px;flex-wrap:wrap;min-width:0}
  .rd-t1{margin:0;font-family:var(--font-title);font-size:20px;font-weight:var(--w-title-serif);letter-spacing:-.01em;line-height:1.2;color:var(--color-text)}
  .rd-hn{color:var(--color-neutral-600);font-variant-numeric:tabular-nums}
  .rd-hs{font-size:var(--t-meta);color:var(--color-neutral-600)}
  .rd-ins.is-narrow .ins-body{grid-template-columns:minmax(0,1fr)}
  .rd-wrap{min-width:0;overflow:auto}
  .rd-wrap > .hati-empty{padding:24px 16px}
  .rd-t tbody tr{cursor:pointer}
  .ins-lt.rd-t tbody td{vertical-align:middle;padding-top:8px;padding-bottom:8px}
  .rd-t tbody tr:hover td{background:var(--surface-2, var(--color-neutral-50))}
  .rd-t tbody tr.is-sel td{background:color-mix(in srgb,var(--color-accent) 8%,transparent)}
  .rd-t tbody tr.is-sel td:first-child{box-shadow:inset 2px 0 0 var(--accent-solid)}
  .rd-t tr:focus{outline:none}
  .rd-t tr:focus-visible td{box-shadow:inset 0 2px 0 var(--focus-color),inset 0 -2px 0 var(--focus-color)}
  /* THE ROW: the mark, then the name and its chips on one line, the grey line under (16px inside every card) */
  .rd-who{display:flex;align-items:center;gap:10px;min-width:0}
  .rd-who-t{display:flex;flex-direction:column;min-width:0;flex:1}
  .rd-n{display:flex;align-items:center;gap:8px;min-width:0}
  .rd-nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
  .rd-n .ls-chip{flex:none}
  .rd-sub{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--color-text);font-size:12px;line-height:16px}
  .rd-cell{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
  .rd-cell small{font-size:12px;color:var(--color-text)}
  .rd-bar{display:inline-block;width:92px;height:4px;border-radius:2px;background:var(--color-neutral-100);overflow:hidden;vertical-align:middle;flex:none}
  .rd-bar>i{display:block;height:100%;background:var(--accent-solid);border-radius:2px}
  .rd-quiet{color:var(--color-quiet)}
  .rd-next,.rd-again{border:0;background:none;padding:0;font:inherit;font-size:13px;font-weight:var(--w-label);color:var(--accent-ink);cursor:pointer;white-space:nowrap}
  .rd-again{color:var(--color-text);font-weight:var(--w-body)}
  .rd-next:hover,.rd-again:hover{text-decoration:underline;text-underline-offset:2px}
  /* THE THREAD in Jambo's panel */
  .rd-eb{font-size:var(--t-label);color:var(--color-neutral-600)}
  .rd-thread{list-style:none;margin:0;padding:0 0 0 12px;border-left:2px solid var(--rule);display:grid;gap:10px;font-size:13px}
  .rd-thread li b{font-weight:var(--w-label);display:block}
  .rd-thread li span{display:block;color:var(--color-neutral-600);font-size:12px;line-height:1.45}
  .rd-where{margin:0;font-size:13px;line-height:1.5}
  .rd-where b{font-weight:var(--w-label)}
  #ins-panel .rd-sec{padding-top:0}
  /* THE READ TABLE (round 4, the Legora way): the back line, the tabs and the box, a quiet table */
  .rd-card.is-table{display:flex;flex-direction:column;min-height:0}
  .rdt-head{display:flex;align-items:baseline;gap:6px 8px;padding:14px 16px 0;min-width:0;font-size:13px}
  .rdt-back{flex:none}
  .rdt-dot{color:var(--color-quiet);flex:none}
  .rdt-nm{font-weight:var(--w-strong);flex:none;white-space:nowrap}
  .rdt-sub{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .rdt-sp{flex:1}
  .rdt-head .ac-link{white-space:nowrap;flex:none}
  .rdt-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px 8px;flex-wrap:wrap}
  .rdt-bar .reg-views{margin:0}
  .rdt-ask{flex:0 1 260px;min-width:160px}
  .rdt-t td{vertical-align:middle}
  .rdt-ans{display:inline-flex;align-items:center;gap:8px;min-width:0;max-width:100%}
  .rdt-ans .ac-ans{min-width:0;display:inline-flex;align-items:center;gap:6px}
  .rdt-w{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;padding-right:.2em}
  .rdt-sec{flex:none;font-size:11.5px;color:var(--color-quiet);background:var(--color-neutral-100);border-radius:6px;padding:1px 6px;white-space:nowrap}
  .rdt-ck{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;font-size:12.5px}
  .rdt-empty{padding:24px 16px;margin:0;color:var(--color-quiet)}
  .rdt-quote{margin:0;padding:8px 12px;border-left:3px solid var(--accent-solid);background:color-mix(in srgb,var(--color-accent) 6%,transparent);font-family:var(--font-doc);font-size:14px;line-height:1.5}
  .rdt-many{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:6px;font-size:13px}
  .rdt-t .ac-ans>i,.rdt-side .ac-ans>i,.rdt-many .ac-ans>i{width:8px;height:8px;border-radius:50%;flex:none;background:var(--st-gray-dot)}
  .rdt-t .ac-ans.tone-green>i,.rdt-side .ac-ans.tone-green>i,.rdt-many .ac-ans.tone-green>i{background:var(--st-green-dot)}
  .rdt-t .ac-ans.tone-amber>i,.rdt-side .ac-ans.tone-amber>i,.rdt-many .ac-ans.tone-amber>i{background:var(--st-amber-dot)}
  .rdt-t .ac-ans.tone-ruby>i,.rdt-side .ac-ans.tone-ruby>i,.rdt-many .ac-ans.tone-ruby>i{background:var(--st-ruby-dot)}
  #ins-panel .rdt-side{padding:8px 16px 16px;display:flex;flex-direction:column;gap:14px;min-width:0}
  #ins-panel .rdt-side .ac-fl{display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px 12px;margin:0;font-size:13px;line-height:1.45}
  #ins-panel .rdt-side .ac-fl dt{font-size:12px;color:var(--color-quiet)}
  #ins-panel .rdt-side .ac-fl dd{margin:0;min-width:0}
  #ins-panel .rdt-side .ac-ans{display:inline-flex;align-items:center;gap:8px}
  #ins-panel .rdt-acts{display:flex;gap:8px;flex-wrap:wrap;margin:0}
`; }

/* ============================================================================
   ALERT ME WHEN (owner's pick by name, 23 Nov 2026: the drawing "Alert Me When", built as drawn)
   ----------------------------------------------------------------------------
   Discover's results head: Export ▾ is ONE button opening a small menu (Copy the table · Download as Excel, the one
   table askColTableOf reads), and "🔔 Alert me when" stands where Download as Excel stood. Its window (THE ONE EDIT
   POP-UP, lgpOpen) asks WITH which answers (this read's own groups, as its chips show them, plus Not found and Outside
   our playbook), IN which folders (all I can see, or Discover's own folder list), and says where it TELLS. Start
   alerting keeps a watch of kind 'question' on the server (watchCreate → POST /api/me/watches): the server's sweep
   reads every NEW contract for the question (one Jambo read each, the daily ceilings asked first) and keeps each one
   that answered as chosen. Once running the button reads "Alerting · Not capped", soft green, and opens the alert's
   own page: laid out as the results are — ‹ All alerts, its name, what it watches, Change when · Stop alerting, chips,
   a search, the table newest first, a row press shows the paper's place beside it (Discover's own panel). Discover's
   list carries Reads · Alerts. A Viewer is never offered it (mayActOn); the server refuses one all the same.
   ========================================================================== */
const AMW_LAST_KEY = 'hati.v1.amwLast';
const _amwBell = '<svg class="dsn-amw-ic" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><use href="#i-bell"/></svg>';
function amwMay(){
  const me = (typeof currentUser === 'function') ? currentUser() : null;
  if (me && typeof window.mayActOn === 'function') return !!window.mayActOn(null, me);
  return !me || me.role !== 'viewer';
}
const amwServer = () => typeof API_MODE === 'function' && API_MODE();
const _amwList = () => (typeof watchAlerts === 'function') ? (watchAlerts() || []) : [];
const _amwGet = id => _amwList().find(w => String(w.id) === String(id)) || null;
/* the last choice made in the window, per question: the one thing pre-chosen (a per-viewer convenience, browser storage) */
function amwLastOf(askId){ try { const j = JSON.parse(localStorage.getItem(AMW_LAST_KEY) || '{}'); return (j && j[askId]) || null; } catch (_){ globalThis.hatiQuiet?.('views/reads:amwLastOf', _); return null; } }
function amwLastPut(askId, when){ try { const j = JSON.parse(localStorage.getItem(AMW_LAST_KEY) || '{}') || {}; j[askId] = when; localStorage.setItem(AMW_LAST_KEY, JSON.stringify(j)); } catch (_){ globalThis.hatiQuiet?.('views/reads:amwLastPut', _);} }
/* THE ANSWERS' LINE (owner, 23 Nov 2026: "put All next to the search field and the questions in a dropdown next to All"):
   the search, All N, then Answers ▾ — one button whose small menu lists each answer with its dot and count (HaTi's own
   .apn-rule-menu, as Export ▾). A chosen answer is said ON the button (its dot, words, count) and the button is filled;
   All lets go. `kind` 'dsn' = the results (data-dsn-tab), 'amw' = an alert's page (data-amw-tab); one opener per page. */
function dsnAnsBarHtml(kind, S, tab, input){
  const k = kind === 'amw' ? 'amw' : 'dsn', attr = `data-${k}-tab`, open = _dsn.amenu === k;
  const search = `<label class="dsn-search">${typeof icon === 'function' ? icon('search', 'w-4 h-4') : ''}${input}</label>`;
  if (!S) return `<div class="apn-bar dsn-bar">${search}</div>`;
  const all = `<button type="button" class="apn-tab is-chip${tab === 'all' ? ' is-on' : ''}" ${attr}="all" aria-pressed="${tab === 'all'}">${_rdE(_rdT('ctf_tab_all'))} <span>${S.rows.length}</span></button>`;
  const dot = g => `<i class="dsl-dot is-${_rdE(g.c || 'gray')}" aria-hidden="true"></i>`;
  const on = S.G.find(g => g.k === tab);
  const face = on ? `${dot(on)}<b class="dsn-cl">${_rdE(on.l)}</b> <span>${on.n}</span>` : `${_rdE(_rdT('dsn_answers'))} <span>${S.G.length}</span>`;
  const items = S.G.map(g => `<button type="button" role="menuitemradio" aria-checked="${tab === g.k}" class="${tab === g.k ? 'is-on' : ''}" ${attr}="${_rdE(g.k)}" title="${_rdE(g.l)}">${dot(g)}<b class="dsn-cl">${_rdE(g.l)}</b><span>${g.n}</span></button>`).join('');
  const menu = S.G.length ? `<span class="apn-rule-w dsn-aw"><button type="button" class="apn-tab is-chip dsn-abtn${on ? ' is-on is-narrow' : ''}" data-dsn-aopen="${k}" aria-haspopup="menu" aria-expanded="${open}">${face}<i class="dsn-xv" aria-hidden="true"></i></button>`
    + `<span class="apn-rule-menu dsn-amenu" role="menu"${open ? '' : ' hidden'}>${items}</span></span>` : '';
  return `<div class="apn-bar dsn-bar dsn-abar">${search}${all}${menu}</div>`;
}
function dsnAnsShut(){
  _dsn.amenu = null;
  document.querySelectorAll('.dsn-amenu:not([hidden])').forEach(m => { m.hidden = true; const b = m.parentNode && m.parentNode.querySelector('[data-dsn-aopen]'); if (b) b.setAttribute('aria-expanded', 'false'); });
}
/* EXPORT ▾ — one button, its small menu (HaTi's own .apn-rule-menu): `kind` 'dsn' on the results, 'rdt' on the older table */
function dsnExportHtml(kind){
  const k = kind === 'rdt' ? 'rdt' : 'dsn', open = _dsn.xmenu === k;
  /* both rows are a copy of the results, so both ask "take a copy" (owner's ruling, 8 Dec 2026): without it each is grey
     and its small line is the reason, never a live-looking row */
  const may = typeof copyTakeMay !== 'function' || copyTakeMay();
  const item = (attr, t, s) => may ? `<button type="button" role="menuitem" ${attr}><b>${_rdE(_rdT(t))}</b><span>${_rdE(_rdT(s))}</span></button>`
    : `<button type="button" role="menuitem" ${attr}${copyTakeDead()} style="opacity:.5;cursor:default"><b>${_rdE(_rdT(t))}</b><span>${_rdE(copyTakeWhy())}</span></button>`;
  return `<span class="apn-rule-w dsn-xw"><button type="button" class="${k === 'rdt' ? 'ui-btn ui-btn-sm' : 'rfp-pill'} dsn-xbtn" data-dsn-xopen="${k}" aria-haspopup="menu" aria-expanded="${open}">${_rdE(_rdT('dsn_export'))}<i class="dsn-xv" aria-hidden="true"></i></button>`
    + `<span class="apn-rule-menu dsn-xmenu" role="menu"${open ? '' : ' hidden'}>${item(`data-${k}-copy`, 'ac_chip_copy', 'dsn_x_copy_s')}${item(`data-${k}-xlsx`, 'dsn_xlsx', 'dsn_x_xlsx_s')}</span></span>`;
}
function dsnExportShut(){
  _dsn.xmenu = null;
  document.querySelectorAll('.dsn-xmenu:not([hidden])').forEach(m => { m.hidden = true; const b = m.parentNode && m.parentNode.querySelector('[data-dsn-xopen]'); if (b) b.setAttribute('aria-expanded', 'false'); });
}
/* 🔔 ALERT ME WHEN, or once running "Alerting · Not capped" (soft green) which opens the alert's page; one question only,
   never for a reader who may not act, never without HaTi's server (watches are kept there) */
function dsnAlertBtnHtml(askIds, kind){
  if (!amwServer() || !amwMay() || !Array.isArray(askIds) || askIds.length !== 1) return '';
  const w = (typeof watchAlertOf === 'function') ? watchAlertOf(askIds[0]) : null, cls = kind === 'rdt' ? 'ui-btn ui-btn-sm' : 'rfp-pill';
  if (w) return `<button type="button" class="${cls} dsn-amw is-on" data-amw-page="${_rdE(w.id)}" title="${_rdE(typeof amwTitle === 'function' ? amwTitle(w) : '')}">${_amwBell}<span>${_rdE(_rdT('amw_alerting', { what: typeof amwChosenWords === 'function' ? amwChosenWords(w.params) : '' }))}</span></button>`;
  return `<button type="button" class="${cls} dsn-amw" data-amw-open="${_rdE(askIds[0])}">${_amwBell}<span>${_rdE(_rdT('amw_btn'))}</span></button>`;
}
/* THE ANSWERS A QUESTION HAS GIVEN, as Discover's chips group them (dsnGroups over every kept answer it has here) */
function amwGroupsOf(askId){
  const A = _dscAC(), got = (A && A.ans && A.ans[askId]) || {};
  const rows = Object.keys(got).map(id => ({ id, c: _dsnGc(id), a: [got[id]] })).filter(x => x.c && x.a[0]);
  return dsnGroups(rows).filter(g => g.k !== 'g:none');
}
/* THE WINDOW (THE ONE EDIT POP-UP, lgpOpen): with · in · tell me; Start alerting, then Cancel */
let _amw = null;
function amwOpen(askId, o){
  if (!amwServer()){ if (typeof toast === 'function') toast(_rdT('wt_no_server'), 'warn'); return; }
  const edit = o && o.w ? o.w : null, ask = (typeof AC !== 'undefined' && AC.asks) ? AC.asks[askId] : null;
  const p = edit ? edit.params || {} : (amwLastOf(askId) || {});
  const G = amwGroupsOf(askId);
  /* an answer chosen before that this read no longer groups stays offered, chosen */
  (p.answers || []).forEach(a => { if (!G.some(g => g.l.toLowerCase() === String(a).toLowerCase())) G.push({ k: 'g:' + String(a).toLowerCase(), l: String(a), c: 'gray', n: 0 }); });
  _amw = { askId, edit: edit ? edit.id : null, q: String((edit && edit.ask && edit.ask.question) || (ask && ask.question) || ''), G,
    pick: new Set((p.answers || []).map(a => String(a).toLowerCase())), none: !!p.notFound, out: !!p.outside,
    folders: new Set(edit ? (p.folders || []) : []), fopen: false, err: '' };
  amwPaint(true);
}
function amwSheet(){
  const S = _amw, may = amwMay();
  const chip = (attr, on, l, dot) => `<button type="button" class="lgp-chip amw-chip${on ? ' is-on' : ''}" ${attr} aria-pressed="${on}">${dot ? `<i class="dsl-dot is-${_rdE(dot)}" aria-hidden="true"></i>` : ''}${_rdE(l)}</button>`;
  const withHtml = `<div class="amw-chips">${S.G.map(g => chip(`data-amw-ans="${_rdE(g.l.toLowerCase())}"`, S.pick.has(g.l.toLowerCase()), g.l, g.c || 'gray')).join('')}`
    + chip('data-amw-none', S.none, _rdT('ac_not_found')) + chip('data-amw-out', S.out, _rdT('amw_ch_out')) + '</div>';
  const F = dsnFolders(), all = !S.folders.size;
  const inWords = all ? _rdT('amw_in_all') : [...S.folders].map(_dsnFolderName).join(', ');
  const inHtml = `<span class="amw-in"><span>${_rdE(inWords)}</span> <button type="button" class="ui-link amw-change" data-amw-fchange aria-expanded="${S.fopen}">${_rdE(_rdT(S.fopen ? 'amw_in_done' : 'amw_in_change'))}</button></span>`
    + (S.fopen ? (typeof lgpListHtml === 'function' ? lgpListHtml({ items: [{ id: '', label: _rdT('amw_in_all'), on: all }].concat(F.map(f => ({ id: f.fid, label: f.name, on: S.folders.has(f.fid) }))), tickAttr: 'data-amw-folder', page: S.fpage || 1, pageAttr: 'data-amw-fpage', per: 6 }) : '') : '');
  const row = (k, html, cls) => `<div class="lgp-row is-read amw-row${cls ? ' ' + cls : ''}"><span class="lgp-k">${_rdE(_rdT(k))}</span><span class="lgp-v">${html}</span></div>`;
  return { id: 'amw-form', title: _rdT('amw_btn'), sub: _rdT('amw_sub', { q: S.q }),
    html: row('amw_with', withHtml, 'is-with') + row('amw_in', inHtml) + row('amw_tell', `<span class="amw-tell">${_rdE(_rdT('amw_tell_where'))}</span>`),
    err: S.err, primary: may ? { label: _rdT(S.edit ? 'amw_save' : 'amw_start'), attr: 'data-amw-go' } : null,
    note: may ? '' : _rdT('amw_viewer'), cancelAttr: 'data-lgp-close data-amw-cancel', focus: false };
}
function amwPaint(first){
  if (!_amw) return;
  const o = amwSheet();
  if (first && typeof lgpOpen === 'function') lgpOpen(o); else if (typeof lgpRepaint === 'function') lgpRepaint(o);
}
async function amwGo(){
  const S = _amw; if (!S || S.busy) return;
  if (!amwMay()){ S.err = _rdT('amw_viewer'); amwPaint(); return; }
  const answers = S.G.filter(g => S.pick.has(g.l.toLowerCase())).map(g => g.l);
  if (!answers.length && !S.none && !S.out){ S.err = _rdT('amw_need'); amwPaint(); return; }
  const when = { answers, notFound: S.none, outside: S.out, folders: [...S.folders] };
  S.busy = true;
  const btn = document.querySelector('[data-amw-go]'); if (btn) btn.disabled = true;
  try {
    let w;
    if (S.edit) w = await watchAlertWhen(S.edit, when);
    else {
      try { w = await watchCreate({ kind: 'question', params: Object.assign({ askId: S.askId }, when) }); }
      catch (e){ if (e && e.status === 409 && e.data && e.data.id) w = await watchAlertWhen(e.data.id, when); else throw e; }
    }
    amwLastPut(S.askId, when);
    _amw = null;
    if (typeof closeModal === 'function') closeModal();
    if (typeof toast === 'function') toast(_rdT(S.edit ? 'amw_changed' : 'amw_started', { what: typeof amwChosenWords === 'function' ? amwChosenWords(w && w.params) : '' }), 'ok');
    renderReads();
  } catch (e){
    S.busy = false; S.err = (e && e.message) || _rdT('wt_not_saved'); amwPaint();
  }
}
/* ---- THE ALERT'S OWN PAGE (as drawn, d-page): laid out as Discover's results ---- */
function amwPageOpen(id){
  if (!id) return false;
  _dsn.screen = 'alert'; _dsn.alert = String(id); _dsn.acid = null; _dsn.atab = 'all'; _dsn.aq = ''; _dsn.resumed = true;
  if (typeof watchAlertGet === 'function') Promise.resolve(watchAlertGet(id)).then(() => { if (state.view === 'reads' && _dsn.screen === 'alert') renderReads(); }).catch((err) => { globalThis.hatiQuiet?.('views/reads:amwPageOpen', err);});
  if (state.view !== 'reads' && typeof setView === 'function') setView('reads'); else renderReads({ top: true });
  return true;
}
/* the hits as rows Discover's table and panel read: each its contract and its answer (the alert's own, the kept answer
   where it is loaded) */
function amwRows(w){
  const A = _dscAC(), askId = w.params && w.params.askId;
  if (A && askId){ const into = A.ans[askId] || (A.ans[askId] = {});
    (w.hits || []).forEach(h => { if (!into[h.cid]) into[h.cid] = { found: h.found, answer: h.answer, quote: h.quote, clause: h.clause, verdict: h.verdict }; }); }
  return (w.hits || []).map(h => ({ id: String(h.cid), c: _dsnGc(h.cid), h, a: [(A && askId && A.ans[askId] && A.ans[askId][h.cid]) || h] })).filter(x => x.c);
}
const _amwAnsLabel = h => h.found && h.answer ? String(h.answer) : h.found && h.verdict === 'out' ? _rdT('amw_ch_out') : _rdT('ac_not_found');
function amwShown(w){
  const rows = amwRows(w), by = new Map();
  rows.forEach(x => { const l = _amwAnsLabel(x.h), k = 'a:' + l.toLowerCase(); const g = by.get(k) || { k, l, n: 0, c: x.h.found ? _rdTone(x.a[0]) : 'gray', ids: [] }; g.n++; g.ids.push(x.id); by.set(k, g); });
  const G = [...by.values()];
  if (_dsn.atab !== 'all' && !G.some(g => g.k === _dsn.atab)) _dsn.atab = 'all';
  const inTab = _dsn.atab === 'all' ? null : new Set(G.find(g => g.k === _dsn.atab).ids);
  const q = String(_dsn.aq || '').trim().toLowerCase();
  const hay = x => [_rdName(x.c), x.c.counterparty, _rdRef(x.c), x.h.answer, x.h.quote].join(' ').toLowerCase();
  const list = rows.filter(x => (!inTab || inTab.has(x.id)) && (!q || q.split(/\s+/).every(t => hay(x).includes(t))));
  return { rows, G, list };
}
const _amwWhy = u => _rdT('amw_unread_' + (['ceiling', 'noKey', 'private', 'noWording', 'provider'].includes(u.why) ? u.why : 'provider'));
function amwPageHtml(){
  const w = _amwGet(_dsn.alert);
  const back = `<button type="button" class="dsl-a dsn-back" data-amw-all>${_rdE(_rdT('amw_back'))}</button>`;
  if (!w) return `<div class="cun-head rdn-head dsn-rhead"><div class="dsn-rh-t">${back}<h2 class="ctf-h">${_rdE(_rdT('amw_gone_t'))}</h2></div></div><p class="dsc-quiet dsc-pad">${_rdE(_rdT(typeof watchesLoaded === 'function' && watchesLoaded() ? 'amw_gone' : 'dsc_loading'))}</p>`;
  const S = amwShown(w), may = amwMay(), title = amwTitle(w);
  if (S.list.length && !S.list.some(x => x.id === _dsn.acid)) _dsn.acid = S.list[0].id;
  const folders = (w.params.folders || []).length ? w.params.folders.map(_dsnFolderName).join(', ') : _rdT('amw_in_all_short');
  const sub = [_rdT('amw_line', { q: (w.ask && w.ask.question) || '', what: amwChosenWords(w.params) }), folders, _rdT('amw_since', { day: dsnDay(w.createdAt) }), _rdT('amw_by_you'), _rdTn('amw_caught', S.rows.length)].join(' · ');
  const acts = may ? `<button type="button" class="rfp-pill" data-amw-change>${_rdE(_rdT('amw_change'))}</button><button type="button" class="rfp-pill" data-amw-stop>${_rdE(_rdT('amw_stop'))}</button>` : '';
  const ph = _rdT('amw_search');
  const head = `<div class="cun-head rdn-head dsn-rhead"><div class="dsn-rh-t">${back}<h2 class="ctf-h" title="${_rdE(title)}">${_rdE(title)}</h2></div><span class="apn-sp"></span><span class="dsn-racts">${acts}</span></div>
    <p class="dsn-sub amw-sub" title="${_rdE(sub)}">${_rdE(sub)}</p>
    ${dsnAnsBarHtml('amw', S, _dsn.atab, `<input type="search" id="amw-q" autocomplete="off" spellcheck="false" placeholder="${_rdE(ph)}" aria-label="${_rdE(ph)}" value="${_rdE(_dsn.aq || '')}">`)}`;
  /* A CAP IS A FACT: a contract the alert could not read is said, with why; hits it no longer keeps are counted */
  const unread = (w.unread || []).length ? `<p class="amw-unread" data-amw-unread>${_rdE(_rdTn('amw_unread', w.unread.length))} ${_rdE([...new Set(w.unread.map(_amwWhy))].join(' '))}</p>` : '';
  const dropped = w.dropped ? `<p class="amw-unread">${_rdE(_rdTn('amw_dropped', w.dropped))}</p>` : '';
  const W = [{ k: 'name', w: 40, floor: 220, th: _rdT('dsn_c_contract') }, { k: 'ans', w: 24, floor: 130, th: _rdT('dsn_c_answer') }, { k: 'pb', w: 24, floor: 150, th: _rdT('dsn_c_playbook') }, { k: 'sec', w: 8, floor: 50, th: '§' }];
  const askId = w.params.askId;
  const tr = x => { const a = x.a[0], num = typeof askColClauseNo === 'function' ? askColClauseNo(a) : '', quote = a.found ? String(a.quote || '').trim() : '';
    const badge = `<div class="amw-new"><span class="apn-st is-amber">${_rdE(_rdT('amw_new_badge', { day: dsnDay(x.h.at) }))}</span></div>`;
    const P = dsnPlaybookOf(a, askId);
    return `<tr class="dsn-row${x.id === _dsn.acid ? ' is-sel' : ''}" data-amw-row="${_rdE(x.id)}" tabindex="0">${dsnContractCell(x.c, x.id, null, (quote ? `<div class="dsn-cc-q">“${dsnQuoteLit(a)}”</div>` : '') + badge)}`
      + `<td class="dsn-qc"><span class="dsn-qa">${_rdE(_amwAnsLabel(x.h))}</span></td><td>${P.tone ? dsnBadge(P.tone, (P.k === 'meets' ? '✓ ' : '') + P.word) : '<span class="apn-none-c">—</span>'}</td><td class="rdn-c dsn-sec">${num ? _rdE(num) : '—'}</td></tr>`; };
  const body = S.list.length ? S.list.map(tr).join('')
    : `<tr><td colspan="4" class="apn-none">${_rdE(_rdT(S.rows.length ? 'rd_none_here' : 'amw_none_yet'))}</td></tr>`;
  return head + `<div class="cu-scroll">${unread}${dropped}<table class="apn-table cun-table rdn-table dsn-table dsn-restable amw-table is-ls">${dsnColgroup(W)}<thead><tr>${W.map(x => x.k === 'sec' ? '<th class="dsn-sec">§</th>' : `<th>${_rdE(x.th)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
}
/* the row chosen: Discover's own result panel (its badge, the contract and the answer, Open the paper · Redline it,
   where it was read, our playbook's ladder) — the alert's question as a run of one */
function amwPanelHtml(w, cid){
  const r = { id: '', askIds: [w.params.askId], ids: (w.hits || []).map(h => String(h.cid)) };
  return dsnResultPanelHtml(r, cid, null);
}
/* ---- READS · ALERTS: every alert this person runs, a row each ---- */
function amwListHtml(){
  const L = _amwList();
  if (_dsn.asel && !L.some(w => w.id === _dsn.asel)) _dsn.asel = null;
  if (!_dsn.asel && L[0]) _dsn.asel = L[0].id;
  const row = w => { const hits = w.hits || [], last = hits[0], sel = w.id === _dsn.asel, title = amwTitle(w);
    const folders = (w.params.folders || []).length ? w.params.folders.map(_dsnFolderName).join(', ') : _rdT('amw_in_all_short');
    const unseen = hits.filter(h => !h.seen).length;
    return `<tr class="dsn-row${sel ? ' is-sel' : ''}" data-amw-lrow="${_rdE(w.id)}" tabindex="0"><td><div class="dsn-qline"><span class="cun-name" title="${_rdE(title)}">${_rdE((w.ask && w.ask.question) || title)}</span>${unseen ? dsnBadge('amber', _rdTn('amw_n_new', unseen)) : ''}</div></td>`
      + `<td class="rdn-c" title="${_rdE(amwChosenWords(w.params))}">${_rdE(amwChosenWords(w.params))}</td><td class="rdn-c" title="${_rdE(folders)}">${_rdE(folders)}</td><td class="rdn-c">${hits.length}</td><td class="rdn-c dsn-when">${_rdE(last ? dsnDay(last.at) : '—')}</td></tr>`; };
  const body = L.length ? L.map(row).join('') : `<tr><td colspan="5" class="apn-none">${_rdE(_rdT(amwServer() ? 'amw_list_none' : 'wt_no_server'))}</td></tr>`;
  return `<div class="cu-scroll"><table class="apn-table cun-table rdn-table dsn-table amw-ltable is-ls"><colgroup><col style="width:40%" data-floor="200"><col style="width:20%" data-floor="110"><col style="width:20%" data-floor="110"><col style="width:9%" data-floor="64"><col style="width:11%" data-floor="76"></colgroup>
    <thead><tr><th>${_rdE(_rdT('rdn_c_q'))}</th><th>${_rdE(_rdT('amw_c_answers'))}</th><th>${_rdE(_rdT('dsn_c_where'))}</th><th class="rdn-c">${_rdE(_rdT('amw_c_caught'))}</th><th class="dsn-when">${_rdE(_rdT('amw_c_last'))}</th></tr></thead><tbody>${body}</tbody></table></div>`;
}
/* the chosen alert's panel: what it watches, what it caught and its door */
function amwListPanel(){ return amwListPanelFor(_amwGet(_dsn.asel)); }
function amwListPanelFor(w){
  if (!w) return `<div class="dsl"><p class="dsl-eb">${_rdE(_rdT('amw_tab'))}</p><h3 class="dsl-title is-sans">${_rdE(_rdT('amw_list_none'))}</h3><p class="dsl-say is-small">${_rdE(_rdT('amw_list_how'))}</p></div>`;
  const hits = w.hits || [], last = hits[0], c = last ? _dsnGc(last.cid) : null;
  const lastHtml = last && c ? `<div class="dsl-sec is-rule"><p class="dsl-h">${_rdE(_rdT('amw_last_caught'))}</p><button type="button" class="dsl-look1" data-amw-page="${_rdE(w.id)}"><b>${_rdE(_rdName(c))}</b> · <span class="dsl-lq">“${_rdE(String(last.quote || _amwAnsLabel(last)))}”</span></button></div>` : '';
  return `<div class="dsl dsl6"><div class="dsl-hd"><div class="dsl-tags">${dsnBadge('green', _rdT('amw_running'), true)}</div><h3 class="dsl-title">${_rdE(amwTitle(w))}</h3><p class="dsl-eb">${_rdE((w.ask && w.ask.question) || '')}</p></div>`
    + `<div class="dsl-sec is-rule"><p class="dsl-say is-small">${_rdE(_rdTn('amw_caught', hits.length))} · ${_rdE(_rdT('amw_since', { day: dsnDay(w.createdAt) }))}</p></div>${lastHtml}`
    + `<div class="dsl-sec is-rule"><button type="button" class="dsl-go is-small" data-amw-page="${_rdE(w.id)}">${_rdE(_rdT('amw_open_page'))}</button></div></div>`;
}
/* the list's two tabs, beside its name: Reads · Alerts, each its count */
function dsnLTabsHtml(nReads){
  const n = _amwList().length, on = _dsn.lview === 'alerts' ? 'alerts' : 'reads';
  const tab = (k, w, m) => `<button type="button" role="tab" class="jhn-tab" data-dsn-lview="${k}" aria-selected="${on === k}">${_rdE(w)} <span>${m}</span></button>`;
  return `<div class="jhn-tabs dsn-ltabs" role="tablist" aria-label="${_rdE(_rdT('nav_reads'))}">${tab('reads', _rdT('amw_tab_reads'), nReads)}${tab('alerts', _rdT('amw_tab'), n)}</div>`;
}
/* THE ONE WAY IN TO EVERY ALERT ("alertme" typed, "/", the Guide, the jump window): Discover's list on its Alerts tab */
function amwListOpen(){
  _dsn.screen = 'list'; _dsn.lview = 'alerts'; _dsn.resumed = true; _rd.table = null;
  if (typeof watchLoad === 'function') Promise.resolve(watchLoad(true)).then(() => { if (state.view === 'reads') renderReads(); }).catch((err) => { globalThis.hatiQuiet?.('views/reads:amwListOpen', err);});
  if (state.view !== 'reads' && typeof setView === 'function') setView('reads'); else renderReads({ top: true });
  return true;
}
/* the page in front is an alert (its list or its own page): the Guide's "you are here" */
const amwOnAlerts = () => typeof state !== 'undefined' && state.view === 'reads' && !_rd.table && (_dsn.screen === 'alert' || (_dsn.screen === 'list' && _dsn.lview === 'alerts'));
/* Stop alerting asks, then says it with Undo */
async function amwStop(id){
  const w = _amwGet(id); if (!w) return;
  if (typeof confirmDialog === 'function' && !await confirmDialog({ title: _rdT('amw_stop_q'), message: _rdT('amw_stop_m', { what: amwTitle(w) }), confirmLabel: _rdT('amw_stop'), danger: true })) return;
  try { await watchAlertStop(id, true); }
  catch (e){ if (typeof toast === 'function') toast((e && e.message) || _rdT('wt_not_saved'), 'err'); return; }
  _dsn.screen = 'list'; _dsn.lview = 'alerts'; _dsn.asel = null; renderReads({ top: true });
  if (typeof toast === 'function') toast(_rdT('amw_stopped'), 'ok', { action: { label: _rdT('act_undo'), onClick: async () => {
    try { await watchAlertStop(id, false); if (typeof watchLoad === 'function') await watchLoad(true); } catch (_){ globalThis.hatiQuiet?.('views/reads:onClick', _);}
    if (state.view === 'reads') renderReads(); } } });
}
if (typeof document !== 'undefined' && !document._amwWired){ document._amwWired = true;
  const stop = e => { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); };
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    let el;
    /* ANSWERS ▾: a press opens its menu, the same press again closes it; choosing an answer (data-dsn-tab / data-amw-tab) shuts it */
    if ((el = t.closest('[data-dsn-aopen]'))){ stop(e); const m = el.parentNode && el.parentNode.querySelector('.dsn-amenu'); const open = !!(m && m.hidden);
      dsnExportShut(); dsnAnsShut(); if (m && open){ m.hidden = false; el.setAttribute('aria-expanded', 'true'); _dsn.amenu = el.getAttribute('data-dsn-aopen'); } return; }
    if (t.closest('.dsn-amenu [role="menuitemradio"]')) _dsn.amenu = null;
    /* EXPORT ▾: a press opens its menu, the same press again closes it, another opener moves it */
    if ((el = t.closest('[data-dsn-xopen]'))){ stop(e); const m = el.parentNode && el.parentNode.querySelector('.dsn-xmenu'); const open = !!(m && m.hidden);
      dsnExportShut(); dsnAnsShut(); if (m && open){ m.hidden = false; el.setAttribute('aria-expanded', 'true'); _dsn.xmenu = el.getAttribute('data-dsn-xopen'); } return; }
    if (t.closest('.dsn-xmenu [role="menuitem"]')) setTimeout(dsnExportShut, 0);
    /* the window's own presses */
    if (t.closest('#amw-form')){
      const S = _amw; if (!S) return;
      if ((el = t.closest('[data-amw-ans]'))){ stop(e); const k = el.getAttribute('data-amw-ans'); if (S.pick.has(k)) S.pick.delete(k); else S.pick.add(k); S.err = ''; amwPaint(); return; }
      if (t.closest('[data-amw-none]')){ stop(e); S.none = !S.none; S.err = ''; amwPaint(); return; }
      if (t.closest('[data-amw-out]')){ stop(e); S.out = !S.out; S.err = ''; amwPaint(); return; }
      if (t.closest('[data-amw-fchange]')){ stop(e); S.fopen = !S.fopen; amwPaint(); return; }
      if ((el = t.closest('[data-amw-fpage]'))){ stop(e); S.fpage = Number(el.getAttribute('data-amw-fpage')) || 1; amwPaint(); return; }
      if ((el = t.closest('[data-amw-folder]'))){ e.preventDefault(); const f = el.getAttribute('data-amw-folder');
        if (!f) S.folders.clear(); else if (S.folders.has(f)) S.folders.delete(f); else S.folders.add(f);
        amwPaint(); return; }
      if (t.closest('[data-amw-go]')){ stop(e); Promise.resolve(amwGo()).catch(err => globalThis.hatiQuiet?.('views/reads:load (14)', err)); return; }
      if (t.closest('[data-amw-cancel]')){ _amw = null; return; }
      return;
    }
    if (typeof state === 'undefined' || state.view !== 'reads') return;
    if (!t.closest('#rd-page') && !t.closest('#ins-panel')) return;
    if ((el = t.closest('[data-amw-open]'))){ stop(e); amwOpen(el.getAttribute('data-amw-open')); return; }
    if ((el = t.closest('[data-amw-page]'))){ stop(e); amwPageOpen(el.getAttribute('data-amw-page')); return; }
    if (t.closest('[data-amw-all]')){ stop(e); _dsn.screen = 'list'; _dsn.lview = 'alerts'; renderReads({ top: true }); return; }
    if ((el = t.closest('[data-dsn-lview]'))){ stop(e); _dsn.lview = el.getAttribute('data-dsn-lview') === 'alerts' ? 'alerts' : 'reads'; if (_dsn.lview === 'alerts' && typeof watchLoad === 'function') Promise.resolve(watchLoad(true)).then(() => { if (state.view === 'reads') renderReads(); }).catch((err) => { globalThis.hatiQuiet?.('views/reads:load (15)', err);}); renderReads({ top: true }); return; }
    if ((el = t.closest('[data-amw-lrow]'))){ stop(e); const id = el.getAttribute('data-amw-lrow');
      /* A PRESS CHOOSES, A SECOND OPENS (the list inspector's rule) */
      if (_dsn.asel === id && _dsn.apicked){ amwPageOpen(id); return; }
      _dsn.asel = id; _dsn.apicked = true; renderReads(); return; }
    if ((el = t.closest('[data-amw-tab]'))){ stop(e); _dsn.atab = el.getAttribute('data-amw-tab'); _dsn.acid = null; _dsn.amenu = null; renderReads(); return; }
    if ((el = t.closest('[data-amw-row]'))){ stop(e); const id = el.getAttribute('data-amw-row'); if (_dsn.acid !== id){ _dsn.acid = id; renderReads(); }
      const w = _amwGet(_dsn.alert), h = w && (w.hits || []).find(x => String(x.cid) === id); if (h && !h.seen && typeof watchHitSeen === 'function') Promise.resolve(watchHitSeen(w.id, id)).catch(err => globalThis.hatiQuiet?.('views/reads:load (16)', err)); return; }
    if (t.closest('[data-amw-change]')){ stop(e); const w = _amwGet(_dsn.alert); if (w) amwOpen(w.params.askId, { w }); return; }
    if (t.closest('[data-amw-stop]')){ stop(e); Promise.resolve(amwStop(_dsn.alert)).catch(err => globalThis.hatiQuiet?.('views/reads:load (17)', err)); return; }
  }, true);
  /* Esc and a press outside close the Export menu and the Answers menu */
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.dsn-xmenu:not([hidden]), .dsn-amenu:not([hidden])')){ e.preventDefault(); e.stopPropagation(); dsnExportShut(); dsnAnsShut(); } }, true);
  document.addEventListener('pointerdown', e => { const at = e.target && e.target.closest ? e.target : null;
    if (!(at && at.closest('.dsn-xw')) && document.querySelector('.dsn-xmenu:not([hidden])')) dsnExportShut();
    if (!(at && at.closest('.dsn-aw')) && document.querySelector('.dsn-amenu:not([hidden])')) dsnAnsShut(); }, true);
  document.addEventListener('input', e => { if (e.target && e.target.id === 'amw-q' && typeof state !== 'undefined' && state.view === 'reads'){ _dsn.aq = e.target.value; _dsn.acid = null; renderReads(); } });
  document.addEventListener('keydown', e => { const row = e.target && e.target.closest ? e.target.closest('#rd-page [data-amw-row], #rd-page [data-amw-lrow]') : null;
    if (row && e.target === row && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); row.click(); } });
}

Object.assign(window, { dsnWarm, rdnAnswersAll, dscLocate, dscPaperAllHtml, dsnRunLeft, dsnEndsOnResults, dslReadHtml, dslEmptyHtml, dslNewHtml, dsnRunRows, dsnCarry, dsnCancelOpen, dsnCancelGo, dsnRender, dsnChosen, dsnRuns, dsnGroups, dsnRunWhere, dsnAsk, discoverOpen, discoverLive, dscSlice, readsTableOpen, readsTableBack, rdTableRows, rdPlace, rdPlacePut, renderReads, readsOpen, readsShown, readParts, rdRows, readsFacts, readsNext, readsAskNew,
  dsnExportHtml, dsnExportShut, dsnAnsBarHtml, dsnAnsShut, dsnAlertBtnHtml, amwOpen, amwGo, amwPageOpen, amwPageHtml, amwPanelHtml, amwListHtml, amwListPanel, amwListPanelFor, amwShown, amwStop, amwMay, dsnLTabsHtml, amwListOpen, amwOnAlerts });
