/* ============================================================================
   HaTi — THE UNIVERSAL FRAME. Six panels every business gets, whatever it does.

   They answer the six questions that do not depend on what kind of business is
   asking: what have we got, where is it concentrated, where is it difficult,
   who are the big names, what do the numbers say, and what needs doing. A
   roofing contractor, a law firm and a hotel all need those, which is why this
   is the frame and not a feature.

   WHAT IT COUNTS, AND WHY THAT EXACT SET. Live contracts — everything except
   Declined. That is the same definition the Copilot snapshot and the Portfolio
   Health Report use (js/ai.js, aiPortfolioSnapshot). Three surfaces that count
   the same book differently is how a customer stops believing any of them, and
   f151 exists to keep them level.

   EVERY FIGURE IS ARITHMETIC OVER state.contracts. Nothing here is written by
   a model, estimated, benchmarked or fetched. Values, dates and categories are
   read off the contract record; rounds and findings are HaTi's own filing and
   scanning record. Where a figure cannot be honest it is not drawn.

   VALUES CAN BE HIDDEN. A member whose account cannot see contract values gets
   the same six panels ranked by NUMBER of contracts instead, and the page says
   so. Silently drawing empty bars for them would be worse than saying it.

   THREE FILTERS CROSS THE WHOLE PAGE: a category, a stage and a
   counterparty. Each panel is filtered by every dimension EXCEPT its own, so
   the control you clicked keeps its full axis with your choice highlighted
   while everything else narrows. That is what makes it a dashboard rather than
   a poster.

   ---- THE OVERVIEW (Young ruled it 28 Sep 2026, by name, off the design
   options page: "kill the bottom 3 cards", then "build") ----
   Headline figures, then ONE CARD PER QUESTION, and every card opens with its
   answer in one plain sentence, then the chart that proves it, then a door to
   its list. WHAT WENT: "What this slice says" (pfReadout / pfSentences), "What
   needs attention" (pfFindings, its pager and PF_FINDINGS_PAGE) and the grey
   note under them (pf_honesty_note) — deleted, not stubbed, the way pfBiggest
   went on 19 Sep. WHAT WAS SAVED FROM THEM: the contract past its end date is
   a headline figure now, and the findings the attention card listed colour
   the risk map instead of a score. WHAT CAME: Value by stage, plain counting
   off the records, and the stage as a third filter. Their words are STALE ON
   THE FACE, inert in both books. Copilot loses nothing: none of the three was
   ever in PF_PANEL_DATA.
   ========================================================================= */

const PF_MAX_ROWS = 8;          // the leaderboard shows the largest eight
const PF_SOON_DAYS = 90;        // "ends soon" — the same window the register's quick filter uses

/* Per sitting, in memory — like every other reading on this page. A filter
   that outlived the sitting would open this page narrowed with nothing on
   screen saying why. */
function pfState(){ if(!state.pf) state.pf={cat:null, cp:null, stage:null}; return state.pf; }
const pfEsc = s => String(s==null?'':s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));

/* The book this frame reads. Declined contracts are not live — the same rule
   the Copilot snapshot applies, deliberately. */
const pfLive = () => (state.contracts||[]).filter(c=>c.status!=='Declined'&&!c.archived);

const pfMoneyOk = () => (typeof canViewValues!=='function') || canViewValues();
/* One place decides what a contract is "worth" for ranking. When values are
   hidden from this member it is 1 per contract, so every panel ranks by count
   and none of them has to know that it is doing so. */
const pfWeight = c => {
  if(!pfMoneyOk()) return 1;
  if(typeof isMonetary==='function' && !isMonetary(c)) return 0;
  return (window.fxHomeValue?fxHomeValue(c):Number(c.value||0));
};
const pfSum = cs => cs.reduce((a, c) => fxPlus(a, pfWeight(c)),0);
const pfMoney = n => pfMoneyOk()
  ? (typeof fmtMoneyShort==='function' ? fmtMoneyShort(n) : String(n))
  : String(n);
const pfPct = (a,b) => b ? Math.round(a/b*100) : 0;
/* A category holding real money must never print 0%. Rounded down it reads
   as nothing there, which is a different claim from a small share. */
const pfShare = (a,b) => (a>0 && pfPct(a,b)===0) ? '&lt;1%' : pfPct(a,b)+'%';
/* Counted nouns go through the dictionary like every other word. Built as
   n + ' contract' + (n===1?'':'s') they printed English inside a Swedish
   sentence — and a half-English screen is still a well-formed screen, so
   nothing would ever have failed over it. */
const pfN = (n, kind) => (typeof i18tn==='function')
  ? i18tn('pf_n_'+kind, n, {n})
  : n+' '+kind+(n===1?'':'s');

const pfCategoryOf = c => (c.metadata&&c.metadata.category)||'';
const pfCatLabel = k => k
  ? ((typeof metaOptLabel==='function') ? metaOptLabel(k) : k)
  : i18t('reg_uncategorised');
const pfExpiry = c => (typeof effectiveExpiry==='function'?effectiveExpiry(c):c.expiry)||null;
const pfDaysTo = iso => (typeof daysUntil==='function') ? daysUntil(iso) : null;
const pfFindingsOf = c => (typeof openFindings==='function' && c.scan) ? openFindings(c) : [];
const pfRounds = c => (c.rounds||[]).length;

/* Cross-filtering. `exclude` names the dimension a panel owns, so that panel
   keeps its whole axis while the rest of the page narrows around it. */
function pfRows(exclude){
  const F=pfState();
  return pfLive().filter(c=>{
    if(exclude!=='cat' && F.cat!=null && pfCategoryOf(c)!==F.cat) return false;
    if(exclude!=='cp'  && F.cp  && (c.counterparty||'')!==F.cp) return false;
    if(exclude!=='stage' && F.stage && (c.status||'')!==F.stage) return false;
    return true;
  });
}
/* A stage is the STORED status, printed through the list's own word and dot
   (STATUS_META via statusLabel / hmStageTone), so a stage reads the same here,
   in Contracts and on Home. Lifecycle order; anything else follows. */
const PF_STAGE_ORDER = ['Draft','Under Review','Signed'];
const pfStageLabel = k => (typeof statusLabel==='function') ? statusLabel(k) : k;
const pfStageTone = k => (typeof window.hmStageTone==='function') ? hmStageTone(k)
  : ((window.STATUS_META && STATUS_META[k] && STATUS_META[k].dot) || 'var(--st-gray-dot)');

/* ---------------------------------------------------------------- chrome --- */
/* THE OVERVIEW CARD (28 Sep 2026): the name and what it answers on one line,
   then — where the card has one — its ANSWER in one plain sentence, then the
   chart, then the foot with the key and the door. The card is the platform's
   (`--radius-lg`); the padding is the one f247 pins the obligations card to,
   so the tabs beside this one sit at the same inset. Every shaped panel is
   drawn through this too, which is what "dressed as Overview cards" means. */
const PF_CARD='background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius-lg);padding:13px 15px;display:flex;flex-direction:column;min-width:0';
const PF_H='display:flex;align-items:baseline;gap:var(--s-2);margin-bottom:10px;flex-wrap:wrap';
const PF_TITLE='font-size:var(--t-card);font-weight:var(--w-title);letter-spacing:-.01em;color:var(--color-text)';
const PF_HINT='font-size:var(--t-label);color:var(--color-neutral-600)';
const PF_SAY='font-size:var(--t-body);line-height:1.5;color:var(--color-text);margin:-4px 0 var(--s-3)';
const PF_FOOT='margin-top:10px;font-size:var(--t-label);line-height:1.5;color:var(--color-neutral-600)';
/* ---- FIT TO SCREEN (owner-picked by name, 29 Sep 2026) ----
   The card is the shared Insights card now (`.igx-card`, index.html's "INSIGHTS
   FITS THE SCREEN" block): it fills its cell of the grid, and its BODY is the
   growing part (`.igx-fill`), so a chart takes whatever height the row gives
   it and the foot sits on the card's floor. PF_CARD is no longer the dressing
   of anything drawn here; it is kept as the named quote f247 measures the
   Obligations card against until that tab wears `.igx-card` as well. */
const pfCard=(title,hint,body,foot,say)=>`<div class="pf-card igx-card">
  <div style="${PF_H}"><span style="${PF_TITLE}">${title}</span>${hint?`<span style="${PF_HINT}">${hint}</span>`:''}</div>
  ${say?`<div class="pf-say" style="${PF_SAY}">${say}</div>`:''}
  <div class="igx-fill">${body}</div>
  ${foot?`<div style="${PF_FOOT}">${foot}</div>`:''}</div>`;
/* A foot that is a ROW: the key at the left, the door at the right wall. */
const pfFootRow = parts => `<div style="display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center">${parts.filter(Boolean).join('')}</div>`;
/* A key swatch — a square for a bar, a disc for a dot, a ring for "not read". */
const pfKey = (col, txt, shape) => `<span style="display:inline-flex;align-items:center;gap:5px">${
  shape==='ring' ? '<i style="width:9px;height:9px;border-radius:50%;border:1.5px solid var(--color-neutral-400);box-sizing:border-box;display:inline-block"></i>'
  : `<i style="width:${shape==='dot'?9:10}px;height:${shape==='dot'?9:10}px;border-radius:${shape==='dot'?'50%':'2px'};background:${col};display:inline-block"></i>`}${txt}</span>`;

/* ---- EVERY FIGURE IS A DOOR ONTO THE LIST THAT MAKES IT ----
   The ids each door opens are recorded while the page is DRAWN and read at
   the PRESS, so the number on a door and the list behind it are one reading:
   `regShowOnly` narrows Contracts to exactly those contracts, with a chip that
   says so and carries the way back. A zero is not a door — nothing is recorded
   for it and nothing is drawn as one. */
let _pfDoors = {};
function pfDoor(key, ids, label){
  const list = (ids||[]).filter(Boolean);
  if(!list.length) return false;
  _pfDoors[key] = { ids:list, label:String(label||'') };
  return true;
}
function pfGoDoor(key){
  const d=_pfDoors[key];
  if(!d || !d.ids.length) return false;
  if(typeof window.regShowOnly==='function'){ regShowOnly(d.ids, d.label); return true; }
  return false;
}
const pfDoorLabel = n => i18tn('pf_ov_door_title', n, {n});

function pfChipsHtml(){
  const F=pfState(); const chips=[];
  if(F.cat!=null) chips.push({k:'cat', l:pfCatLabel(F.cat)});
  if(F.stage) chips.push({k:'stage', l:pfStageLabel(F.stage)});
  if(F.cp) chips.push({k:'cp', l:F.cp});
  if(!chips.length) return '';
  /* A row of the page's grid of its own; the grid's gap is the space under it. */
  return `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
    <span style="font-size:var(--t-label);color:var(--color-neutral-600)">${i18t('pf_focused_on')}</span>
    ${chips.map(c=>`<button data-pf-unfilter="${c.k}" type="button" style="display:inline-flex;align-items:center;gap:4px;border:0;border-radius:var(--radius);min-height:var(--ctl-h-sm);padding:0 var(--pad-ctl-x-sm);font:inherit;font-family:var(--font-heading);font-size:var(--t-meta);font-weight:var(--w-label);cursor:pointer;background:var(--color-accent);color:#fff">${pfEsc(c.l)}${icon('x','w-3 h-3')}</button>`).join('')}
    <button data-pf-clear type="button" class="ui-link">${i18t('reg_clear')}</button>
  </div>`;
}

/* ---------------------------------------------- 1. THE HEADLINE FIGURES ---- */
/* The book's value, then three figures drawn only where they are not zero:
   what ends within ninety days (and whether anybody has decided), what renews
   itself, and what is PAST ITS END DATE — the one fact worth saving from the
   two cards that went on 28 Sep. "Past its end date" is `contractExpired`, the
   product's own derived stage (Signed, and its effective end date has gone),
   so this tile and the Expired chip in Contracts cannot disagree.
   COUNTING IS NOT DRAWING: pfHeadlineData counts, pfFigures draws. */
function pfHeadlineData(){
  const rs=pfRows(null), all=pfLive(), F=pfState();
  const focused = F.cat!=null || !!F.cp || !!F.stage;
  const soon=rs.filter(c=>{ const e=pfExpiry(c); if(!e) return false; const d=pfDaysTo(e); return d!=null&&d>=0&&d<=PF_SOON_DAYS; });
  const soonOpen=soon.filter(c=>!pfRenewalDecided(c));
  const auto=rs.filter(c=>((typeof window.contractRenewsItself==='function')?!!contractRenewsItself(c):((c.metadata&&c.metadata.renewalType)==='auto-renew')));
  const expired=(typeof window.contractExpired==='function') ? contractExpired
    : (c=>{ if(!c||c.status!=='Signed') return false; const e=pfExpiry(c); const d=e?pfDaysTo(e):null; return d!=null&&d<0; });
  const past=rs.filter(c=>expired(c));
  const ids=cs=>cs.map(c=>c.id);
  return { focused, all:all.length, money:pfMoneyOk(),
    book:{ contracts:rs.length, value:pfSum(rs), ids:ids(rs) },
    soon:{ contracts:soon.length, value:pfSum(soon), open:soonOpen.length, ids:ids(soon), days:PF_SOON_DAYS },
    auto:{ contracts:auto.length, ids:ids(auto) },
    past:{ contracts:past.length, value:pfSum(past), ids:ids(past) } };
}
/* "4 contracts · nothing filed on any" — the tile says whether anybody has
   decided, which is the only reason a reader looks at what ends. */
function pfSoonSay(d){
  const n=d.soon.contracts, open=d.soon.open;
  /* "it", "either", "any" — three words a count cannot pick through _one/_other. */
  const tail = !open ? i18t('pf_ov_soon_decided')
    : open===n ? i18t(n===1?'pf_ov_soon_none_it':n===2?'pf_ov_soon_none_either':'pf_ov_soon_none_any')
    : i18t('pf_ov_soon_some_open', {n:open});
  return `${pfN(n,'contracts')} · ${tail}`;
}
function pfFigures(){
  const d=pfHeadlineData();
  /* THE SHARED FIGURE TILE (Fit to Screen, 29 Sep 2026): the same `.igx-fig`
     every Insights tab draws its headline figures with — label, figure, one
     line under it. The tone colours the FIGURE only; a tile with a list
     behind it is a real <button>. */
  const tile=(key,k,v,sub,tone,ids,hero)=>{
    const door=pfDoor(key, ids, k);
    const tag=door?'button':'div';
    const toneCls=tone==='warn'?' igx-warn':tone==='bad'?' igx-bad':'';
    return `<${tag} ${door?`type="button" data-pf-go="${key}" title="${pfEsc(pfDoorLabel(ids.length))}"`:''} class="igx-fig${hero?' is-hero':''}">
    <span class="igx-fig-t">${k}</span>
    <span class="igx-fig-n${toneCls}">${v}</span>
    <span class="igx-fig-s">${sub}</span></${tag}>`;
  };
  const t=[];
  const heroLabel = d.money ? i18t('pf_contracted_value') : i18t('pf_contracts_live');
  const heroValue = d.money ? pfMoney(d.book.value) : String(d.book.contracts);
  const heroNote = d.focused ? i18tn('pf_ov_of_live', d.all, {n:d.book.contracts, m:d.all}) : pfN(d.all,'live');
  t.push(tile('book', heroLabel, heroValue, heroNote, '', d.book.ids, true));
  if(d.soon.contracts) t.push(tile('soon', i18t('pf_ends_soon'),
    d.money ? pfMoney(d.soon.value) : String(d.soon.contracts), pfSoonSay(d), 'warn', d.soon.ids));
  if(d.auto.contracts) t.push(tile('auto', i18t('pf_renews_itself'), String(d.auto.contracts),
    i18t('pf_no_decision_point'), '', d.auto.ids));
  if(d.past.contracts) t.push(tile('past', i18t('pf_ov_past'), String(d.past.contracts),
    d.money ? i18t('pf_ov_past_sub', {v:pfEsc(pfMoney(d.past.value))}) : i18t('pf_ov_past_sub_n'), 'bad', d.past.ids));
  return `<div class="igx-figs" style="--igx-n:${t.length}">${t.join('')}</div>`;
}

/* ------------------------------------------- 2. WHERE THE VALUE SITS ------- */
/* A row is a FILTER, not a door: it focuses the whole page on its category
   and the same press lets it go. The card keeps its whole axis (pfRows('cat'))
   so the reader can always see what they are narrowed to and what else there
   is. The row is the Overview's: name · count · share over a bar, value at the
   right wall. */
function pfCatData(){
  const rs=pfRows('cat');
  const per=new Map();
  rs.forEach(c=>{ const k=pfCategoryOf(c);
    const e=per.get(k)||{k, v:0, n:0}; e.v = fxPlus(e.v, pfWeight(c)); e.n++; per.set(k,e); });
  const rows=[...per.values()].sort((a,b)=>b.v-a.v);
  return { rows, total:rows.reduce((a,r)=>fxPlus(a, r.v),0), max:rows.length?rows[0].v:0, money:pfMoneyOk() };
}
const pfRowFigure = (d, r) => d.money ? pfEsc(pfMoney(r.v)) : String(r.n);
/* The row list of a Portfolio card: it scrolls inside the card (`.igx-scroll`),
   and from three rows it SPREADS down the card's height (`is-spread`) so the
   rows share the cell the way the picture the owner picked draws them. Fewer
   than three stay at the top — two rows pushed to opposite walls read as two
   unrelated things. */
const PF_SPREAD_MIN = 3;
const pfHlClass = n => `pf-hl igx-scroll${n>=PF_SPREAD_MIN?' is-spread':''}`;
/* The one fact a row list's foot still carries: the ranking is by count. */
const pfValuesHiddenFoot = () => `<b>${i18t('pf_values_hidden')}</b> ${i18t('pf_ranked_by_count')}`;
function pfWhereValueSits(){
  const d=pfCatData(), F=pfState();
  if(!d.rows.length) return pfCard(i18t('pf_where_value'), i18t('pf_ov_where_sub'),
    `<div style="font-size:var(--t-meta);color:var(--color-neutral-600);padding:10px 0">${i18t('pf_nothing_here')}</div>`,'');
  const max=d.max||1, total=d.total||1;
  const rows=d.rows.map(r=>{
    const sel=F.cat===r.k, dim=F.cat!=null&&!sel;
    return `<button type="button" data-pf-cat="${pfEsc(r.k)}" class="pf-hr${sel?' on':''}${dim?' dim':''}" title="${pfEsc(sel?i18t('pf_ov_row_again'):i18t('pf_ov_row_focus',{k:pfCatLabel(r.k)}))}">
      <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b style="font-weight:var(--w-title)">${pfEsc(pfCatLabel(r.k))}</b> <span style="color:var(--color-neutral-600)">· ${pfN(r.n,'contracts')} · ${pfShare(r.v,total)}</span></span>
      <span class="pf-hr-v">${pfRowFigure(d,r)}</span>
      <span class="pf-track"><span style="width:${Math.max(2,Math.round(r.v/max*100))}%"></span></span>
    </button>`;
  }).join('');
  /* THE FOOT SAYS ONLY WHAT THE ROWS CANNOT (Fit to Screen, 29 Sep 2026): that
     values are hidden and the ranking is by count. "Press a row to focus the
     page on it" is no longer printed — each row says it on its own hover
     (`pf_ov_row_focus`), the picture the owner picked has no such line, and
     its height is what lets a six-category book show whole on a laptop.
     `pf_ov_press_row` is inert in both books.
     A LIST THAT SCROLLS INSIDE ITS CARD: a long book of categories never
     stretches the page; three or more rows share the card's height rather
     than leaving its lower half empty (`pfHlClass`). */
  const foot = d.money ? '' : pfValuesHiddenFoot();
  return pfCard(i18t('pf_where_value'), i18t('pf_ov_where_sub'), `<div class="${pfHlClass(d.rows.length)}">${rows}</div>`, foot);
}

/* ---------------------------------------------- 3. VALUE BY STAGE ---------- */
/* Added with the Overview (28 Sep 2026): plain counting off the records —
   where the book is today, by the STORED stage. A row focuses the page on its
   stage, exactly as a category row does; the card keeps its own axis. */
function pfStageData(){
  const rs=pfRows('stage');
  const per=new Map();
  rs.forEach(c=>{ const k=c.status||'';
    const e=per.get(k)||{k, v:0, n:0}; e.v = fxPlus(e.v, pfWeight(c)); e.n++; per.set(k,e); });
  const rank=k=>{ const i=PF_STAGE_ORDER.indexOf(k); return i<0?PF_STAGE_ORDER.length:i; };
  const rows=[...per.values()].sort((a,b)=>rank(a.k)-rank(b.k) || b.v-a.v)
    .map(r=>Object.assign(r,{ label:pfStageLabel(r.k), tone:pfStageTone(r.k) }));
  return { rows, total:rows.reduce((a,r)=>fxPlus(a, r.v),0), money:pfMoneyOk() };
}
function pfValueByStage(){
  const d=pfStageData(), F=pfState();
  if(!d.rows.length) return pfCard(i18t('pf_ov_stage'), i18t('pf_ov_stage_sub'),
    `<div style="font-size:var(--t-meta);color:var(--color-neutral-600);padding:10px 0">${i18t('pf_nothing_here')}</div>`,'');
  const total=d.total||1, max=Math.max(...d.rows.map(r=>r.v), 1);
  const meter=`<div class="pf-meter" role="img" aria-label="${pfEsc(i18t('pf_ov_stage'))}">${d.rows.filter(r=>r.v>0).map(r=>
    `<i style="width:${r.v/total*100}%;background:${r.tone}" title="${pfEsc(r.label)}: ${pfRowFigure(d,r)} · ${pfN(r.n,'contracts')}"></i>`).join('')}</div>`;
  const rows=d.rows.map(r=>{
    const sel=F.stage===r.k, dim=!!F.stage&&!sel;
    return `<button type="button" data-pf-stage="${pfEsc(r.k)}" class="pf-hr${sel?' on':''}${dim?' dim':''}" title="${pfEsc(sel?i18t('pf_ov_row_again'):i18t('pf_ov_row_focus',{k:r.label}))}">
      <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${r.tone};margin-right:6px"></span><b style="font-weight:var(--w-title)">${pfEsc(r.label)}</b> <span style="color:var(--color-neutral-600)">· ${pfN(r.n,'contracts')} · ${pfShare(r.v,total)}</span></span>
      <span class="pf-hr-v">${pfRowFigure(d,r)}</span>
      <span class="pf-track"><span style="width:${Math.max(2,Math.round(r.v/max*100))}%;background:${r.tone}"></span></span>
    </button>`;
  }).join('');
  /* A SHARE BAR UNDER EACH STAGE (Fit to Screen, 29 Sep 2026, as in the
     picture the owner picked): the stage's own dot colour, measured against
     the largest stage the way Where the value sits measures its rows, with
     the stage's share of the book beside its count. The meter above says the
     whole; the bars let the rows fill the card rather than float in it. */
  return pfCard(i18t('pf_ov_stage'), i18t('pf_ov_stage_sub'), meter+`<div class="${pfHlClass(d.rows.length)}">${rows}</div>`,
    d.money ? '' : pfValuesHiddenFoot());
}

/* -------------------------------------------------- 4. THE RISK MAP -------- */
/* Contracted value against how many negotiation rounds a contract took.
   ---- COLOURED BY WHAT COPILOT FOUND, NEVER BY A SCORE (28 Sep 2026) ----
   A dot is ruby where a HIGH finding is open, amber where findings are open,
   green where the contract was read and nothing is open, and HOLLOW where it
   has not been read yet — the risk scan's own record (`c.scan`, read through
   openFindings, the reading "What needs attention" listed before it went).
   An unread contract is not a safe one, which is why it is drawn as an
   absence rather than in green. The old risk band (contractRisk / riskPal) is
   no longer asked here.
   A contract with no value cannot be placed on a value axis; it is COUNTED on
   the card rather than silently left off. */
function pfFindState(c){
  if(!c || !c.scan) return null;
  const f=pfFindingsOf(c);
  if(!f.length) return 'none';
  return f.some(x=>x && x.sev==='high') ? 'high' : 'some';
}
const PF_FIND_TONE = { high:'var(--st-ruby-dot)', some:'var(--st-amber-dot)', none:'var(--st-green-dot)' };
const PF_FIND_WORD = { high:'pf_ov_find_high', some:'pf_ov_find_some', none:'pf_ov_find_none' };
function pfRiskData(){
  const all=pfRows('cp');
  const on=all.filter(c=>pfWeight(c)>0);
  const pts=on.map(c=>({ c, v:pfWeight(c), r:pfRounds(c), find:pfFindState(c) }));
  const hi=pts.filter(p=>p.find==='high');
  return { pts, off:all.length-on.length, money:pfMoneyOk(),
    high:{ contracts:hi.length, value:hi.reduce((a,p)=>fxPlus(a, p.v),0) },
    unread:pts.filter(p=>!p.find).length };
}
function pfRiskSay(d){
  const a = d.high.contracts
    ? i18tn('pf_ov_risk_high', d.high.contracts, { c:`<b>${pfN(d.high.contracts,'contracts')}</b>`,
        v: d.money ? ` (${pfEsc(pfMoney(d.high.value))})` : '' })
    : i18t('pf_ov_risk_no_high');
  const b = d.unread ? i18t('pf_ov_risk_unread',{n:d.unread}) : i18t('pf_ov_risk_all_read');
  return `${a}; ${b}.`;
}
/* DRAWN AT THE CARD'S REAL PIXEL WIDTH, so its words stay 11px on every
   screen rather than scaling with a viewBox. The page is built as a string
   before it is measured, so it draws at a stand-in width first and
   wirePortfolioFrame redraws it once the card is on screen (and when the card
   changes size). */
/* AND AT ITS CARD'S REAL HEIGHT where the page fits the screen (29 Sep 2026):
   the map's box grows with its row (`#pf-risk-plot` is the card's growing
   part), so it is drawn as tall as the box is — never shorter than
   PF_RISK_H_MIN, the height its axis words still read at. Where the page is a
   plain scrolling column the box has no height of its own and the map keeps
   PF_RISK_H. */
const PF_RISK_H = 220, PF_RISK_W0 = 430, PF_RISK_H_MIN = 140;
function pfRiskSvg(d, W, Hin){
  W=Math.max(280, Math.round(W||PF_RISK_W0)); const H=Math.max(PF_RISK_H_MIN, Math.round(Hin||PF_RISK_H));
  const F=pfState(), rs=d.pts;
  const L=66, R=16, T=12, B=30;
  const rmax=Math.max(4, ...rs.map(p=>p.r)), vmax=Math.max(...rs.map(p=>p.v), 1);
  const colW=(W-L-R)/(rmax+0.8), x=r=>L+colW*(r+0.4), y=v=>T+(1-v/vmax)*(H-T-B);
  const byR={}; rs.forEach(p=>(byR[p.r]=byR[p.r]||[]).push(p));
  const placed=[];
  Object.keys(byR).forEach(k=>byR[k].sort((a,b)=>b.v-a.v).forEach((p,j)=>{
    const off=(j%2?1:-1)*Math.min(colW*.3, 5+(j%3)*4);
    placed.push(Object.assign({}, p, { x:x(p.r)+(j?off:0), y:y(p.v) })); }));
  /* ONE LABEL PER NAME: two contracts with one counterparty printed the name
     twice a few pixels apart, which reads as a rendering fault. */
  const want=W<420?2:4, named=new Map();
  placed.slice().sort((a,b)=>b.v-a.v).forEach(p=>{
    const nm=String(p.c.counterparty||p.c.name||'').slice(0,34);
    if(nm && !named.has(nm) && named.size<want) named.set(nm, p); });
  const dots=placed.map(p=>{
    const sel=F.cp===(p.c.counterparty||''), fade=!!F.cp&&!sel;
    const tone=p.find?PF_FIND_TONE[p.find]:null;
    const word=p.find?i18t(PF_FIND_WORD[p.find]):i18t('pf_ov_find_unread');
    const dotName=`${pfEsc(p.c.name)} — ${pfEsc(p.c.counterparty||'')}: ${pfEsc(pfMoney(p.v))} · ${pfN(p.r,'rounds')}. ${word}.`;
    return `<g data-pf-cp="${pfEsc(p.c.counterparty||'')}" tabindex="0" role="button" aria-label="${dotName}" aria-pressed="${sel?'true':'false'}" style="cursor:pointer"${fade?' opacity=".3"':''}>
      <title>${dotName} ${pfEsc(i18t('pf_ov_dot_press',{cp:p.c.counterparty||''}))}</title>
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${sel?8:6}" fill="${tone||'var(--color-surface)'}" stroke="${tone?'var(--color-surface)':'var(--color-neutral-400)'}" stroke-width="${tone?2:1.6}"/></g>`;
  }).join('');
  const taken=[];
  const labels=[...named].map(([nm,p])=>({nm,p})).sort((a,b)=>a.p.y-b.p.y).map(({nm,p})=>{
    const right=p.x<W-150, w=nm.length*6.4, x0=right?p.x+10:p.x-10-w;
    let ly=p.y+4;
    for(let k=0;k<12 && taken.some(q=>Math.abs(q.y-ly)<13 && x0<q.x+q.w+6 && q.x<x0+w+6);k++) ly+=13;
    taken.push({x:x0,y:ly,w});
    return `<text x="${(p.x+(right?10:-10)).toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${right?'start':'end'}" font-size="11" font-weight="600" fill="var(--color-text)" stroke="var(--color-surface)" stroke-width="3" paint-order="stroke">${pfEsc(nm)}</text>`;
  }).join('');
  const ax='font-size="11" fill="var(--color-neutral-600)"';
  return `<svg class="pf-risk" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="${pfEsc(i18t('pf_ov_risk_aria'))}" style="display:block;overflow:visible" data-w="${W}" data-h="${H}">
    <line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" stroke="var(--color-neutral-300)"/>
    <line x1="${L}" x2="${W-R}" y1="${y(vmax).toFixed(1)}" y2="${y(vmax).toFixed(1)}" stroke="var(--color-divider)" stroke-dasharray="3 3"/>
    <text x="${L-8}" y="${(y(vmax)+4).toFixed(1)}" text-anchor="end" ${ax}>${pfEsc(pfMoney(vmax))}</text>
    <text x="${L-8}" y="${H-B+4}" text-anchor="end" ${ax}>0</text>
    ${Array.from({length:rmax+1},(_,r)=>`<text x="${x(r).toFixed(1)}" y="${H-B+16}" text-anchor="middle" ${ax}>${r}</text>`).join('')}
    <text x="${W-R}" y="${H-2}" text-anchor="end" ${ax}>${pfEsc(i18t('pf_ov_rounds_axis'))}</text>
    ${dots}<g style="pointer-events:none">${labels}</g></svg>`;
}
function pfRiskMap(){
  const d=pfRiskData();
  const offLine = d.off ? `<span>${i18tn('pf_ov_risk_off', d.off, {n:d.off})}</span>` : '';
  if(d.pts.length<2) return pfCard(i18t('pf_risk_map'), i18t('pf_ov_risk_sub'),
    `<div style="font-size:var(--t-meta);color:var(--color-neutral-600);padding:var(--s-4) 0">${i18t('pf_need_two')}</div>`,
    offLine ? pfFootRow([offLine]) : '');
  const key=pfFootRow([
    pfKey(PF_FIND_TONE.high, i18t('pf_ov_find_high'), 'dot'),
    pfKey(PF_FIND_TONE.some, i18t('pf_ov_find_some'), 'dot'),
    pfKey(PF_FIND_TONE.none, i18t('pf_ov_find_none'), 'dot'),
    `<span title="${pfEsc(i18t('pf_ov_find_unread_title'))}">${pfKey('', i18t('pf_ov_find_unread'), 'ring')}</span>`]);
  return pfCard(i18t('pf_risk_map'), i18t('pf_ov_risk_sub'),
    `<div id="pf-risk-plot" style="min-width:0">${pfRiskSvg(d, PF_RISK_W0)}</div>`,
    key + (offLine ? `<div style="margin-top:4px">${offLine}</div>` : ''), pfRiskSay(d));
}

/* ---- 4. BIGGEST BY CONTRACTED VALUE IS GONE (Young ruled it 19 Sep 2026) ----
   "Delete this card." It ranked the top counterparties by contracted value
   with a bar each, their contract count, their category and a count of their
   open findings, and every row was a door that filtered the whole page to that
   counterparty.
   WHAT IS LOST, said out loud because deleting a surface is as much a change
   as adding one: that ranking. Nothing else — the counterparty FILTER it fed
   is also on every dot of the risk map above it (`data-pf-cp`, one handler,
   both homes), so the door survives the card; the panel was never in
   PF_PANEL_DATA, so Copilot could not read it and loses nothing; and the money
   it summed is still counted on the figures row and in Where value sits.
   `pf_biggest`, `pf_largest`, `pf_in_focus`, `pf_click_a_row` and
   `pf_no_counterparty` are STALE ON THE FACE — inert in both books, never
   deleted, which is how this product retires a sentence. */

/* ------------------------------------------------------- the whole frame --- */
/* THE PICTURE THE OWNER PICKED, as numbers (Fit to Screen, 29 Sep 2026): the
   runway takes 8 parts of the top row and Value by stage 4; Where the value
   sits and the risk map split the bottom row evenly; the top row is 1.1 to the
   bottom row's 1. Without a runway Where the value sits takes the runway's
   place and the risk map has the bottom row to itself (`whole`). f434 reads
   these. The bottom row may grow past its share (`minmax(auto,…)`): on a
   short laptop `pfRiskRoom` gives the WHOLE ROW the height the map needs, so
   the map never draws over its own key and both cards in the row still end on
   one line (the page scrolls a little instead). The first try put the floor
   on the map's card alone, and its neighbour stopped short (owner, 29 Sep). */
const PF_FIT_COLS = { top:'minmax(0,8fr) minmax(0,4fr)', bottom:'minmax(0,6fr) minmax(0,6fr)',
  whole:'minmax(0,1fr)' };
const PF_FIT_ROWS = ['minmax(0,1.1fr)','minmax(auto,1fr)'];
function portfolioFrameHtml(){
  _pfDoors = {};
  if(!pfLive().length) return `<div style="max-width:520px;margin:44px auto;text-align:center;color:var(--color-neutral-600);font-size:var(--t-body);line-height:1.65">
    <b style="color:var(--color-text)">${i18t('pf_empty_title')}</b><br/>${i18t('pf_ov_empty_body')}</div>`;
  /* ---- FIT TO SCREEN (owner-picked by name, 29 Sep 2026) ----
     "Make the pages fit with a page and for the cards to fit together without
     cards being taller than other cards and not covering spaces fully", then
     "Exclude money held too, keep Copilot's answers."
     The page is the shared Insights grid (`.igx-fit`, index.html): exactly the
     tab's height, the four figures in one strip, then TWO rows of cards that
     share what is left about 1.1 : 1 — the renewal runway (8 parts) beside
     Value by stage (4), then Where the value sits (6) beside the risk map (6).
     Every card fills its cell and every chart grows with it. Below 1080px wide
     the grid is a plain scrolling column.
     THE FOUR PROJECT CARDS ARE NOT DRAWN — the workload runway, won and lost,
     money held back and promises still live. Their counting (`*Data`) and
     their PF_PANEL_DATA entries are untouched, so Copilot answers about them
     exactly as before; their renderers are kept with no caller.
     WITHOUT A RENEWAL RUNWAY (a workspace that does only project work, or a
     book with nothing ending in the next eighteen months) the page keeps its
     shape: Where the value sits takes the runway's place beside Value by
     stage, and the risk map — a wide picture that reads better wide — has the
     bottom row to itself. (Three cards in one full-height row was tried and
     measured: the row lists spread so far apart they read as unrelated.) */
  const hasStanding = typeof wsHas!=='function' || wsHas('standing');
  const renewal = hasStanding ? pfRenewalRunway() : '';

  /* THE PILE NOBODY CAN COUNT. Contracts filed before the category existed
     group under nothing, so they quietly fall out of every figure that groups.
     A number with no route to fixing it is a complaint; this one carries the
     route. In the grid it is a row of its own (`auto`) above the figures; the
     grid's gap is the space under it that its own margin used to give. */
  const uncounted = pfLive().filter(c=>!pfCategoryOf(c));
  const nudge = uncounted.length ? `
    <div style="display:flex;gap:11px;align-items:flex-start;flex-wrap:wrap;padding:10px 13px;border-radius:var(--radius);background:var(--st-amber-bg);border:1px solid var(--st-amber-line);color:var(--st-amber-fg);font-size:var(--t-meta);line-height:1.55">
      <span style="flex:1;min-width:220px"><b>${i18t('pf_uncounted_head',{n:uncounted.length})}</b> ${i18t('pf_uncounted_body')}</span>
      ${(typeof canEdit!=='function'||canEdit())?`<button data-pf-fixcats style="flex:none;display:inline-flex;align-items:center;min-height:var(--ctl-h-sm);border:1px solid var(--btn-edge);background:none;color:inherit;border-radius:var(--radius);padding:0 var(--pad-ctl-x-sm);font:inherit;font-family:var(--font-heading);font-size:var(--t-meta);font-weight:var(--w-label);cursor:pointer">${i18t('pf_uncounted_fix')}</button>`:''}
    </div>` : '';
  const chips = pfChipsHtml();

  /* THE GRID'S ROWS, said where the rows are made: one `auto` row for each
     line above the figures that is there, the figures, then the cards. */
  const cards = renewal
    ? [`<div class="igx-row" style="--igx-cols:${PF_FIT_COLS.top}">${renewal}${pfValueByStage()}</div>`,
       `<div class="igx-row" style="--igx-cols:${PF_FIT_COLS.bottom}">${pfWhereValueSits()}${pfRiskMap()}</div>`]
    : [`<div class="igx-row" style="--igx-cols:${PF_FIT_COLS.top}">${pfWhereValueSits()}${pfValueByStage()}</div>`,
       `<div class="igx-row" style="--igx-cols:${PF_FIT_COLS.whole}">${pfRiskMap()}</div>`];
  const rows = [nudge?'auto':'', chips?'auto':'', 'auto'].filter(Boolean).concat(PF_FIT_ROWS).join(' ');

  /* ---- THE OVERVIEW'S OWN RULES (28 Sep 2026; the page's shape moved to the
     shared `.igx-*` rules on 29 Sep) ----
     Every value is a token or a whole pixel. What is here is the drawing
     INSIDE a card; the page's shape is the shared grammar's. The rules that
     only make sense on a page that fits the screen sit under the grammar's
     own width line (1080px): there a chart's box takes the height its row
     gives it (flex basis 0), and three or more rows spread down their card. */
  return `<style>
    .pf-ov{--pf-made:var(--color-accent-600)}
    .pf-hl{display:grid;gap:2px;align-content:start}
    .pf-hr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 12px;align-items:baseline;width:100%;padding:6px 6px 8px;border:0;border-radius:var(--radius);background:none;text-align:left;font:inherit;font-size:var(--t-body);color:var(--color-text);cursor:pointer}
    .pf-hr:hover{background:var(--color-accent-50)}
    .pf-hr.on{background:var(--color-accent-100)}
    .pf-hr.dim{opacity:.45}
    .pf-hr-v{font-family:var(--font-heading);font-weight:var(--w-title);font-variant-numeric:tabular-nums;white-space:nowrap}
    .pf-track{grid-column:1/-1;display:block;height:8px;border-radius:2px;background:var(--color-neutral-100);overflow:hidden}
    .pf-track>span{display:block;height:100%;border-radius:2px;background:var(--pf-made)}
    .pf-meter{flex:none;display:flex;gap:2px;height:12px;margin:2px 6px 10px;border-radius:2px;background:var(--color-neutral-100);overflow:hidden}
    .pf-meter i{display:block;height:100%}
    .pf-risk g[data-pf-cp]:hover circle,.pf-risk g[data-pf-cp]:focus-visible circle{stroke:var(--color-text)}
    .pf-risk g[data-pf-cp]:focus{outline:none}
    .pf-run{display:grid;grid-template-columns:62px minmax(0,1fr);grid-template-rows:var(--pf-run-h,190px) auto;gap:0 6px}
    .pf-yax{position:relative;font-size:var(--t-micro);color:var(--color-quiet);text-align:right}
    .pf-yax span{position:absolute;right:0;transform:translateY(50%);white-space:nowrap;font-variant-numeric:tabular-nums}
    .pf-vbars{position:relative;display:grid;align-items:end;gap:4px;border-bottom:1px solid var(--color-neutral-300);padding:0 2px}
    .pf-gl{position:absolute;left:0;right:0;border-top:1px dashed var(--color-divider);pointer-events:none;z-index:0}
    .pf-col{position:relative;z-index:1;display:flex;flex-direction:column-reverse;gap:2px;height:100%;min-width:0;padding:0;border:0;background:none;font:inherit}
    button.pf-col{cursor:pointer}
    .pf-col i{display:block;border-radius:3px 3px 0 0;min-height:0}
    button.pf-col:hover i{filter:brightness(.92)}
    .pf-vaxis{display:grid;gap:4px;padding:4px 2px 0;font-size:var(--t-micro);color:var(--color-quiet);text-align:center;white-space:nowrap}
    .pf-door{display:inline-flex;align-items:center;gap:4px;margin-left:auto;white-space:nowrap}
    .pf-say .pf-amber{color:var(--st-amber-fg);font-weight:var(--w-title)}
    @media (min-width:1080px){
      #ig-frame .pf-run{flex:1 1 0;min-height:0;grid-template-rows:minmax(0,1fr) auto}
      #ig-frame #pf-risk-plot{flex:1 1 0;min-height:0}
      #ig-frame .pf-hl.is-spread{display:flex;flex-direction:column;justify-content:space-between}
      #ig-frame .pf-hl .pf-hr{padding:4px 6px 5px}
      #ig-frame .pf-meter{height:22px}
    }
    @media (max-width:720px){
      .pf-run{grid-template-columns:48px minmax(0,1fr)}
      .pf-vbars,.pf-vaxis{gap:2px}
    }
  </style>
  ${''/* ---- THE PANELS FILL THE PAGE, LIKE NEGOTIATION FRICTION (owner-asked
         25 Aug 2026) ---- the page hugs its host's padding on both sides, so
         its distance from the nav never moves with the nav. */}
  <div class="pf-ov igx-fit" style="--igx-rows:${rows}">
    ${nudge}
    ${chips}
    ${pfFigures()}
    ${cards.join('')}
  </div>`;
}

/* ---- A DOT IS A FILTER, SO IT TAKES THE KEYBOARD ---- (25 Aug 2026)
   Every dot narrows the whole Insights page to its counterparty. ONE binder
   for the click and the key, because the map is redrawn at its card's own
   width after the page is wired, and a redrawn dot must answer exactly as the
   first one did. The key DISPATCHES a click rather than calling .click(): an
   SVG <g> is an SVGElement and HTMLElement.click() is not on its prototype. */
function pfBindCp(root, again){
  (root||document).querySelectorAll('[data-pf-cp]').forEach(el=>{
    el.addEventListener('click',()=>{
      const F=pfState(), k=el.getAttribute('data-pf-cp'); if(!k) return;
      F.cp = F.cp===k ? null : k; if(typeof again==='function') again(); });
    el.addEventListener('keydown',e=>{
      if(e.key!=='Enter' && e.key!==' ' && e.key!=='Spacebar') return;
      e.preventDefault();
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
  });
}
/* THE MAP IS DRAWN AT ITS CARD'S REAL WIDTH. The first draw (inside the page
   string) is at a stand-in width; this redraws it once the card is measured,
   and again whenever the card changes size by more than a few pixels — never
   on a size it already has, so the observer's own first call is a no-op. */
let _pfRiskRO = null;
/* THE ROW MAKES ROOM FOR THE MAP. Where the grid gives the map's box its
   height, the row the map sits in may never be shorter than the map's card
   with a PF_RISK_H_MIN box: the card's own furniture (title, answer, key) is
   measured, not guessed, since a wrapped line changes it. The floor is set on
   the ROW, so every card in it stretches to the same bottom edge. Elsewhere
   (a plain scrolling column) the row has no floor. Written only when it moves. */
function pfRiskRoom(host, grows){
  const row=host.closest('.igx-row'), card=host.closest('.igx-card');
  if(!row || !card) return;
  const want=grows
    ? Math.ceil(card.getBoundingClientRect().height - host.clientHeight + PF_RISK_H_MIN) + 'px'
    : '';
  if(row.style.minHeight!==want) row.style.minHeight=want;
}
function pfRiskFit(again){
  if(_pfRiskRO){ try{ _pfRiskRO.disconnect(); }catch(_){ globalThis.hatiQuiet?.('views/portfolio:pfRiskFit', _);} _pfRiskRO=null; }
  const host=document.getElementById('pf-risk-plot');
  if(!host) return;
  const draw=bind=>{
    if(!host.isConnected) return false;
    const w=Math.round(host.clientWidth||0);
    /* The box has a height of its own only where the grid gives it one (its
       flex basis is 0 there, and only there — see the page's own rules). */
    const grows=typeof getComputedStyle==='function' && getComputedStyle(host).flexBasis==='0px';
    pfRiskRoom(host, grows);
    const h=grows ? Math.round(host.clientHeight||0) : PF_RISK_H;
    const svg=host.querySelector('svg');
    const drawn=svg?Number(svg.getAttribute('data-w'))||0:0, drawnH=svg?Number(svg.getAttribute('data-h'))||0:0;
    if(w<50 || (Math.abs(w-drawn)<=8 && Math.abs(Math.max(PF_RISK_H_MIN,h)-drawnH)<=8)) return false;
    host.innerHTML=pfRiskSvg(pfRiskData(), w, h);
    if(bind) pfBindCp(host, again);
    return true;
  };
  draw(false);
  if(typeof ResizeObserver==='function'){
    _pfRiskRO=new ResizeObserver(()=>{ draw(true); });
    _pfRiskRO.observe(host);
  }
}

/* Every control on the page, wired once. Clicking a thing you have already
   chosen releases it — the same gesture in and out, so nobody has to find a
   different control to undo a choice. */
function wirePortfolioFrame(rerender){
  const F=pfState();
  /* THE ONE FUNNEL FOR THIS PAGE'S REPAINTS, so the reader's place is kept at
     ONE place rather than at every press — the category, stage and
     counterparty filters, every un-filter chip and Clear all arrive here.
     keepScroll is read through window: this file is loaded on stages that do
     not carry the shell. */
  const again=()=>{
    if(typeof rerender!=='function') return;
    if(typeof window!=='undefined' && typeof window.keepScroll==='function') keepScroll(rerender);
    else rerender();
  };
  /* The map first, so the dots bound below are the ones on screen. */
  pfRiskFit(again);
  /* ---- EVERY FILTER ON THIS PAGE TAKES THE KEYBOARD ---- (25 Aug 2026)
     A <tr> fires neither Enter nor Space by itself, which is why this is
     needed at all — a real <button> would not want it. The dots have their own
     binder (pfBindCp) and are not in this list, or a key would fire twice. */
  const KEYABLE = '[data-pf-open],[data-pf-unfilter]';
  document.querySelectorAll(KEYABLE).forEach(el=>{
    if(el.tagName==='BUTTON') return;   // it already has its own key
    if(!el.hasAttribute('tabindex')) el.tabIndex=0;
    if(!el.getAttribute('role')) el.setAttribute('role','button');
    el.addEventListener('keydown',e=>{
      if(e.key!=='Enter' && e.key!==' ' && e.key!=='Spacebar') return;
      e.preventDefault();
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
  });
  document.querySelectorAll('[data-pf-cat]').forEach(el=>el.addEventListener('click',()=>{
    const k=el.getAttribute('data-pf-cat'); F.cat = F.cat===k ? null : k; again(); }));
  document.querySelectorAll('[data-pf-stage]').forEach(el=>el.addEventListener('click',()=>{
    const k=el.getAttribute('data-pf-stage'); F.stage = F.stage===k ? null : k; again(); }));
  pfBindCp(document, again);
  document.querySelectorAll('[data-pf-unfilter]').forEach(el=>el.addEventListener('click',()=>{
    F[el.getAttribute('data-pf-unfilter')]=null; again(); }));
  document.querySelector('[data-pf-clear]')?.addEventListener('click',()=>{ F.cat=null; F.cp=null; F.stage=null; again(); });
  document.querySelector('[data-pf-fixcats]')?.addEventListener('click',()=>{
    if(typeof runMetaBackfill==='function') Promise.resolve(runMetaBackfill({missingCategory:true})).catch(err => globalThis.hatiQuiet?.('views/portfolio:wirePortfolioFrame', err));
  });
  document.querySelectorAll('[data-pf-open]').forEach(el=>el.addEventListener('click',()=>{
    pfOpenContract(el.getAttribute('data-pf-open'), el.getAttribute('data-pf-find')||''); }));
  /* EVERY FIGURE IS A DOOR (28 Sep 2026): a tile, a month on the runway and
     the runway's own door all open Contracts narrowed to the ids recorded when
     they were drawn. A NAVIGATION, so it does not go through again(). */
  document.querySelectorAll('[data-pf-go]').forEach(el=>el.addEventListener('click',()=>{
    pfGoDoor(el.getAttribute('data-pf-go')); }));
}

/* ---------- OPEN LANDS ON THE FINDING, NOT MERELY ON THE CONTRACT ----------
   (owner-asked 26 Aug 2026: "when you click on open, it should take you to the
   contract in documents page where the side panel is open and the respective
   risk is blinking in light red".)

   IT ADDS NO ROUTE. openWorkspace, roomGoTab and openCheckPanel are the doors
   the product already has, pressed in the order a reader would press them, and
   scanUI.expanded is the panel's own record of which finding is open. Nothing
   here draws a finding, decides one, or keeps a second copy of anything.

   THE ORDER IS LOAD-BEARING. setView renders synchronously, so the room is on
   screen before the tab is chosen and the tab is chosen before the panel opens;
   and the finding is marked EXPANDED BEFORE the panel is built, because
   openCheckPanel renders the panel on the way in and would otherwise draw it
   shut and need a second paint to open it.

   THE BLINK WAITS ONE BEAT and does not care whether it gets one. The panel is
   built synchronously but a side panel can animate in, so the row is marked on
   the next frame; where the row is not there the reader simply gets an open
   panel, which is still most of what they asked for. */
function pfOpenContract(id, findingId){
  const c=(typeof getContract==='function') ? getContract(id) : null;
  const open=()=>{ if(typeof openWorkspace==='function') openWorkspace(id);
    else { state.activeId=id; if(typeof setView==='function') setView('workspace'); } };
  if(!findingId || !c || typeof openCheckPanel!=='function'){ open(); return; }
  try{ if(window.scanUI && scanUI.expanded && scanUI.expanded.add) scanUI.expanded.add(findingId); }catch(_){ globalThis.hatiQuiet?.('views/portfolio:pfOpenContract (1)', _);}
  open();
  try{ if(typeof roomGoTab==='function') roomGoTab(c,'docs'); }catch(_){ globalThis.hatiQuiet?.('views/portfolio:pfOpenContract (2)', _);}
  try{ openCheckPanel(c,'scan'); }catch(_){ globalThis.hatiQuiet?.('views/portfolio:pfOpenContract (3)', _); return; }
  pfMarkFinding(findingId);
}
/* ---- LIGHT RED, THREE TIMES, THEN IT STOPS ----
   The alerts panel's own rule, kept to the letter: something that blinks for
   ever stops being noticed, and the one row that mattered goes past unread with
   it. A reader who has turned animation off gets a steady wash instead of
   silence — the signal is the point, the movement is not. */
function pfMarkFinding(findingId){
  const paint=()=>{
    const row=document.querySelector(`#scan-section [data-scan-toggle="${
      String(findingId).replace(/["\\]/g,'\\$&')}"]`);
    const card=row && row.parentElement;
    if(!card) return;
    card.classList.remove('pf-found');
    void card.offsetWidth;            /* restart it if the same row is opened twice */
    card.classList.add('pf-found');
    if(card.scrollIntoView) card.scrollIntoView({block:'nearest'});
  };
  if(typeof requestAnimationFrame==='function') requestAnimationFrame(()=>requestAnimationFrame(paint));
  else paint();
}

Object.assign(window,{PF_SOON_DAYS,PF_MAX_ROWS,pfState,pfOpenContract,pfMarkFinding,pfLive,pfRows,pfSum,pfWeight,pfN,pfMoneyOk,
  pfPct,pfShare,pfCategoryOf,pfCatLabel,pfFindingsOf,pfRounds,pfFigures,pfWhereValueSits,pfRiskMap,
  portfolioFrameHtml,wirePortfolioFrame,
  PF_STAGE_ORDER,PF_FIND_TONE,pfHeadlineData,pfSoonSay,pfCatData,pfStageData,pfValueByStage,pfFindState,
  pfRiskData,pfRiskSay,pfRiskSvg,pfRiskRoom,pfGoDoor,pfRunSay,PF_FIT_COLS,PF_FIT_ROWS,pfHlClass});

/* ============================================================================
   THE SHAPED FILL. Panels that appear only when a business has that shape of
   agreement, named with that business's own word for a piece of work.

   Nothing here is a second implementation of the frame. They read the same
   live book, obey the same two cross-filters, and are drawn with the same card
   as the six — the only difference is that they can be absent.
   ========================================================================= */

/* Months are counted from the current one, so "0" is this month on every
   screen that draws a runway. The names come from the reader's own locale,
   which is why no month name appears in the dictionary. */
const pfMonth0 = () => { const d=new Date(); return d.getFullYear()*12 + d.getMonth(); };
function pfMonthOf(iso){
  const t=Date.parse(String(iso||'')+'T00:00:00'); if(isNaN(t)) return null;
  const d=new Date(t); return d.getFullYear()*12 + d.getMonth() - pfMonth0();
}
/* A MONTH IS NAMED WITH ITS WHOLE YEAR. This read "Jan 27" — a two-digit year
   beside a month name, which in a product that also prints day-level dates is
   read as the twenty-seventh of January. Reported off the renewal runway
   against the calendar beside it (Young, 11 Aug 2026): the bar was January
   2027 and the calendar's 27th was empty, so the two surfaces looked as though
   they disagreed when they were both right. Four characters of axis buys the
   reader never having to work out which reading is meant. */
function pfMonthLabel(off){
  const abs=pfMonth0()+off, d=new Date(Math.floor(abs/12), abs%12, 1);
  try{ return d.toLocaleDateString(langLocale(),{month:'short',year:'numeric'}); }
  catch(e){ globalThis.hatiQuiet?.('views/portfolio:pfMonthLabel', e); return String(abs%12+1)+'/'+Math.floor(abs/12); }
}
/* A date the way this reader writes dates. A raw 2026-02-12 in the middle of a
   sentence is the machine's format leaking onto the screen. */
function pfDate(iso){
  const t=Date.parse(String(iso||'')+'T00:00:00'); if(isNaN(t)) return String(iso||'');
  try{ return new Date(t).toLocaleDateString(langLocale(),{day:'2-digit',month:'short',year:'numeric'}); }
  catch(e){ globalThis.hatiQuiet?.('views/portfolio:pfDate', e); return String(iso); }
}
const pfAddDays = (iso,n) => { const t=Date.parse(String(iso||'')+'T00:00:00');
  if(isNaN(t)) return null; return new Date(t+n*864e5).toISOString().slice(0,10); };

/* Guarded like every cross-module read in this codebase: a test world (and a
   browser that failed to load one script) stages these views without the
   modules they read, and an unguarded call takes the whole screen down. */
const _wsOne   = () => (typeof wsOne==='function') ? wsOne() : i18t('ww_project');
const _wsMany  = () => (typeof wsMany==='function') ? wsMany() : i18t('ww_project_pl');
const _wsTitle = () => (typeof wsTitle==='function') ? wsTitle() : i18t('ww_project_title');
const _wsCount = n => (typeof wsCount==='function') ? wsCount(n) : pfN(n,'contracts');
const _wsStart = c => (typeof wsStartOf==='function') ? wsStartOf(c)
  : ((c.metadata&&c.metadata.effectiveDate) || null);
const _wsEnd   = c => (typeof wsEndOf==='function') ? wsEndOf(c) : pfExpiry(c);

/* A piece of work, by the one rule the Settings card also reads. */
const pfJobs = ex => pfRows(ex).filter(c=>typeof wsIsProject==='function' && wsIsProject(c));

/* ---- WHAT COUNTS AS WON, LOST, AND STILL OUT ----
   Settled from the statuses HaTi already keeps rather than by inventing a
   quote state, because a state nobody sets is a state that stays empty:
     WON      Signed — an agreement exists, the work is yours.
     LOST     Declined — somebody closed it without a signature.
     STILL OUT Under Review, or a draft with a live share the other side has
              been sent. A draft sitting in your own folder is not awaiting an
              answer; it is awaiting you.
   HaTi knows nothing about WHY one was lost, and the panel says so. */
const pfIsWon  = c => c.status==='Signed';
const pfIsLost = c => c.status==='Declined';
function pfIsOut(c){
  if(c.status==='Under Review') return true;
  const s=state.shareByContract&&state.shareByContract[c.id];
  return c.status==='Draft' && !!s && (s.state==='sent'||s.state==='opened');
}

/* ============================================================================
   COUNTING IS NOT DRAWING (added 2026-08-11)

   Every shaped panel used to do both in one pass: the filtering, the spreading,
   the peak and the exclusions were locals inside an SVG template string, so the
   only way to know what a panel said was to look at it. A reader on Insights
   asked Copilot why their workload runway was so high, and Copilot answered
   about team capacity — it had never heard the phrase, and not one of the
   panel's figures existed anywhere it could reach.

   So each panel is now TWO functions: one that COUNTS and returns plain data,
   and the renderer, which draws that data and counts nothing of its own. One
   arithmetic, several readers — the same shape intelFrictionStats already has,
   and the reason f151 can pin all of them against the same book.

   THE COMPUTED OBJECT CARRIES MORE THAN THE CHART DRAWS, on purpose. A chart
   answers "how big"; the question that got asked was "WHY is it big", and that
   needs the drivers behind a bucket: which contracts are in it, whether their
   start dates are real or defaulted to the day they were signed, how many run
   for a single month so their whole value lands in one column — and everything
   the chart could NOT place, with the reason. An exclusion is a fact to hand
   over, never a silent trim.

   TWO RULES FOR ANYONE EDITING THESE:
   1. The renderers must draw EXACTLY what they drew before. This is a split,
      not a redesign; a moved pixel means something else changed.
   2. Keys are STABLE ENGLISH. Panel titles go through the dictionary, and a
      key of "Arbetsbelastning" gives a model nothing to match on. The reader's
      own label rides alongside as `title`.
   ========================================================================= */

/* How many contracts a bucket names. "The two or three driving a spike", which
   is a different request from the full list — a list is what list_portfolio is
   for. */
const PF_DRIVERS = 3;
/* And how many rows a LIST panel hands over. A workspace with four hundred
   contracts would otherwise ship four hundred rows with every message, and the
   cap is a fact that travels with the list — list_portfolio already reports
   total/shown/truncated for exactly this reason, and a total that quietly
   excludes rows is the one thing worse than a short list. */
const PF_DATA_ROWS = 25;
const pfCapped = (rows, n) => ({ rows:rows.slice(0, n==null?PF_DATA_ROWS:n),
  total:rows.length, shown:Math.min(rows.length, n==null?PF_DATA_ROWS:n),
  truncated:rows.length > (n==null?PF_DATA_ROWS:n) });
/* Where a contract's start date actually came from. wsStartOf falls back to the
   signature date when nothing was recorded, and a month full of work that
   defaulted to the day it was signed looks exactly like a month somebody
   planned. That is one of the two ordinary reasons a runway spikes, and it is
   invisible on the chart. */
const pfStartSource = c => ((c.metadata&&c.metadata.effectiveDate)||(c.fields&&c.fields.effDate))
  ? 'on-file' : ((typeof window.contractSignedAt==='function'?contractSignedAt(c):null) ? 'signature-date' : 'none');
/* Just enough to name a contract in a sentence — never the full record, and
   never its wording. Every figure attached to it comes through pfWeight, which
   is ALREADY the one place money visibility is decided: a member who may not
   see values gets 1 per contract there, so nothing here can carry a value they
   are not allowed. `money.visible` and `measure` on the panel say which of the
   two the numbers are, so nobody reads a headcount as shillings. */
const pfWho = (c, extra) => Object.assign(
  { id:c.id, ...(c.contractNo?{contractNo:c.contractNo}:{}), name:c.name||(window.contractRef?contractRef(c):c.id), counterparty:c.counterparty||'' }, extra||{});
/* The two cross-filters, said out loud: a panel narrowed to one category is
   answering a narrower question than the reader may remember asking. */
function pfScopeOf(){
  const F=pfState();
  return { category:F.cat!=null?(F.cat||'(uncategorised)'):null, counterparty:F.cp||null,
    book:'live contracts (everything except Declined)' };
}
const pfMeasure = () => pfMoneyOk() ? 'value' : 'contracts';

/* ------------------------------------------------- THE WORKLOAD RUNWAY ----- */
/* A piece of work OCCUPIES the months it runs, so its contracted value is
   spread evenly across them. That is the difference between this and a renewal
   runway, where a contract lands on one month and is gone. */
const PF_RUN_BACK = 3, PF_RUN_FWD = 14;
function pfWorkloadRunwayData(){
  const jobs=pfJobs('month').filter(c=>!pfIsLost(c));
  const placed=[], unplaced=[];
  jobs.forEach(c=>{
    const a=pfMonthOf(_wsStart(c)), b=pfMonthOf(_wsEnd(c));
    if(a==null||b==null||b<a) unplaced.push({c,a,b}); else placed.push({c,a,b});
  });
  const m0=-PF_RUN_BACK, m1=PF_RUN_FWD, N=m1-m0+1;
  const buckets=[];
  for(let i=0;i<N;i++){
    const m=m0+i; let won=0, out=0, n=0;
    const inM=[];
    placed.forEach(({c,a,b})=>{ if(a<=m&&m<=b){
      const slice=pfWeight(c)/(b-a+1);
      if(pfIsWon(c)) won+=slice; else out+=slice; n++;
      inM.push({c,a,b,slice}); } });
    /* WHY THIS BUCKET IS THE SIZE IT IS. Not decoration: these two counts are
       the ordinary causes of a spike nobody planned, and neither is on the
       chart. */
    const why={ startDateOnFile:0, startDateFromSignature:0, singleMonth:0 };
    inM.forEach(({c,a,b})=>{
      if(pfStartSource(c)==='signature-date') why.startDateFromSignature++;
      else why.startDateOnFile++;
      if(a===b) why.singleMonth++;
    });
    buckets.push({ offset:m, label:pfMonthLabel(m), won, out, total:won+out, contracts:n,
      past:m<0, why,
      drivers:inM.slice().sort((x,y)=>y.slice-x.slice).slice(0,PF_DRIVERS)
        .map(({c,a,b,slice})=>pfWho(c,{ valueThisMonth:slice, contractValue:pfWeight(c),
          months:b-a+1, status:c.status||'', startDate:_wsStart(c), endDate:_wsEnd(c),
          startDateSource:pfStartSource(c) })) });
  }
  const peakTotal=Math.max(...buckets.map(p=>p.total));
  const peak=buckets.find(p=>p.total===peakTotal&&p.total>0)||null;
  /* PLACED BUT NOWHERE ON THE CHART. Work that finished before the window
     opened, or starts after it closes, contributes to no bar — it is neither
     drawn nor counted in the "could not place" line under the chart. The chart
     is right to leave it out and wrong to say nothing, so it is a fact here. */
  const off=placed.filter(({a,b})=>b<m0||a>m1).map(({c})=>pfWho(c,{ contractValue:pfWeight(c) }));
  const reason=({a,b})=>a==null&&b==null ? 'no start date and no end date'
    : a==null ? 'no start date on record'
    : b==null ? 'no end date on record' : 'end date falls before the start date';
  const byReason=new Map();
  unplaced.forEach(u=>{ const r=reason(u);
    if(!byReason.has(r)) byReason.set(r,[]);
    byReason.get(r).push(pfWho(u.c,{ contractValue:pfWeight(u.c) })); });
  return {
    panel:'workload_runway',
    title:i18t('pf_workload_runway'),
    question:'How much work is on the books, month by month, and how much of it is won versus still out',
    drawn:placed.length>0,
    unit:{ one:_wsOne(), many:_wsMany(), setting:(typeof wsWord==='function'?wsWord():'project') },
    measure:pfMeasure(),
    money:{ visible:pfMoneyOk(), currency:(typeof jxCurrency==='function'?jxCurrency():'') },
    method:"each contract's value is spread evenly over every month between its start and end date, so a piece of work occupies the months it runs",
    scope:pfScopeOf(),
    window:{ monthsBack:PF_RUN_BACK, monthsForward:PF_RUN_FWD, zeroIs:'this month' },
    buckets, peak, peakTotal,
    totals:{ contractsPlaced:placed.length,
      won:buckets.reduce((a,p)=>a+p.won,0), out:buckets.reduce((a,p)=>a+p.out,0),
      monthsBooked:buckets.filter(p=>p.offset>=0&&p.offset<6&&p.won>0).length },
    excluded:{
      couldNotPlace:{ count:unplaced.length,
        reasons:[...byReason].map(([r,cs])=>({ reason:r, count:cs.length,
          contracts:cs.slice(0,PF_DATA_ROWS), contractsTruncated:cs.length>PF_DATA_ROWS })) },
      outsideTheWindow:{ count:off.length, contracts:off.slice(0,PF_DATA_ROWS),
        contractsTruncated:off.length>PF_DATA_ROWS,
        note:'runs entirely before or after the months this chart covers — not drawn and not in couldNotPlace' },
      lostWork:{ note:'Declined work is excluded from this panel; it is counted in won_and_lost' } },
  };
}
/* NO CALLER ON THE PAGE since 29 Sep 2026 (Fit to Screen: the owner took the
   four project cards off Portfolio). Kept, drawing exactly what it drew, with
   pfWorkloadRunwayData and its PF_PANEL_DATA entry untouched — Copilot still
   answers "why is my workload runway so big?" from them. The same holds for
   pfMoneyHeld, pfPromisesLive and pfWonLost below. */
function pfWorkloadRunway(){
  const d=pfWorkloadRunwayData();
  if(!d.drawn) return '';
  const per=d.buckets, m0=-PF_RUN_BACK, m1=PF_RUN_FWD, N=m1-m0+1;
  const peak=d.peakTotal||1;
  const W=920,H=196,px=64,pb=32,bw=(W-px-12)/N;
  const bars=per.map(p=>{
    const x=px+(p.offset-m0)*bw+3, past=p.offset<0;
    const hW=Math.round((H-pb-18)*p.won/peak), hO=Math.round((H-pb-18)*p.out/peak);
    let y=H-pb, g=`<g><title>${pfEsc(pfMonthLabel(p.offset))} — ${pfN(p.contracts,'contracts')} · ${pfEsc(pfMoney(p.won+p.out))}</title>`;
    if(p.won+p.out===0) g+=`<rect x="${x}" y="${H-pb-3}" width="${bw-6}" height="3" rx="1.5" fill="var(--color-divider)"/>`;
    else{
      if(p.won>0){ y-=hW; g+=`<rect x="${x}" y="${y}" width="${bw-6}" height="${Math.max(hW,3)}" rx="3" fill="var(--accent-solid,var(--color-accent))"${past?' opacity=".45"':''}/>`; }
      if(p.out>0){ y-=hO; g+=`<rect x="${x}" y="${y}" width="${bw-6}" height="${Math.max(hO,3)}" rx="3" fill="var(--color-neutral-400)"${past?' opacity=".45"':''}/>`; }
    }
    if((p.offset-m0)%3===0) g+=`<text x="${x+(bw-6)/2}" y="${H-pb+15}" text-anchor="middle" font-size="9.5" fill="var(--color-neutral-600)">${pfMonthLabel(p.offset)}</text>`;
    return g+'</g>';
  }).join('');
  const nowX=px+(0-m0)*bw;
  const booked=d.totals.monthsBooked;
  const body=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${pfEsc(i18t('pf_runway_aria'))}">
    <g stroke="var(--color-divider)" stroke-width="1"><line x1="${px}" y1="${H-pb}" x2="${W-8}" y2="${H-pb}"/></g>
    <line x1="${nowX}" y1="12" x2="${nowX}" y2="${H-pb}" stroke="var(--color-neutral-400)" stroke-width="1" stroke-dasharray="3 3"/>
    <text x="${nowX+4}" y="19" font-size="9.5" font-weight="700" fill="var(--color-neutral-500)">${i18t('pf_today')}</text>
    <text x="${px-8}" y="22" text-anchor="end" font-size="9.5" fill="var(--color-neutral-600)">${pfEsc(pfMoney(peak))}</text>
    <text x="${px-8}" y="${H-pb+3}" text-anchor="end" font-size="9.5" fill="var(--color-neutral-600)">0</text>
    ${bars}</svg>`;
  const key=(col,txt)=>`<span style="display:inline-flex;align-items:center;gap:5px"><i style="width:10px;height:10px;border-radius:var(--radius);background:${col};display:inline-block"></i>${txt}</span>`;
  const foot=`<div style="display:flex;gap:13px;flex-wrap:wrap;align-items:center">
    ${key('var(--accent-solid,var(--color-accent))',i18t('pf_work_won'))}
    ${key('var(--color-neutral-400)',i18t('pf_work_out'))}
    <span style="margin-left:auto">${i18t('pf_months_booked',{n:booked})}</span></div>
    <div style="margin-top:5px">${i18t('pf_runway_foot',{w:_wsOne()})}${d.excluded.couldNotPlace.count
      ? ' '+i18t('pf_runway_unplaced',{n:d.excluded.couldNotPlace.count}) : ''}</div>`;
  return pfCard(i18t('pf_workload_runway'), i18t('pf_workload_hint',{w:_wsOne()}), body, foot);
}

/* ------------------------------------------------------- MONEY HELD BACK --- */
const pfRetVal = c => { const p=Number((c.metadata||{}).retentionPct)||0;
  return p>0 ? moneyTimes(moneyTimes(pfWeight(c), p), 0.01) : 0; };   /* the exact percentage, to the cent (Rule 5) */
const pfRetDue = c => { const d=Number((c.metadata||{}).retentionReleaseDays);
  const end=_wsEnd(c); if(!end) return null;
  return Number.isFinite(d)&&d>0 ? pfAddDays(end,d) : end; };
const PF_HELD_ROWS = 5;
function pfMoneyHeldData(){
  const held=pfJobs(null).filter(c=>pfRetVal(c)>0 && !pfIsLost(c));
  const rows=held.slice().sort((a,b)=>String(pfRetDue(a)||'').localeCompare(String(pfRetDue(b)||'')));
  const late=rows.filter(c=>{ const d=pfRetDue(c); const n=d?pfDaysTo(d):null; return n!=null&&n<0; });
  const row=c=>{ const due=pfRetDue(c), n=due?pfDaysTo(due):null;
    return pfWho(c,{ retentionPct:Number((c.metadata||{}).retentionPct)||0,
      held:pfRetVal(c), contractValue:pfWeight(c), dueBack:due, daysUntilDue:n,
      state:(n!=null&&n<0)?'overdue':(n!=null&&n<=60)?'due soon':'held',
      endDate:_wsEnd(c) }); };
  const capped=pfCapped(rows.map(row));
  return {
    panel:'money_held_back',
    title:i18t('pf_money_held'),
    question:'Which finished work still has retention money outstanding, and when it falls due back',
    drawn:rows.length>0,
    unit:{ one:_wsOne(), many:_wsMany() },
    measure:pfMeasure(),
    money:{ visible:pfMoneyOk(), currency:(typeof jxCurrency==='function'?jxCurrency():'') },
    method:'retention is the contract value times the retention percentage on its record; it falls due the stated number of days after the end date, or on the end date where no delay is recorded',
    scope:pfScopeOf(),
    totals:{ contracts:rows.length, held:rows.reduce((a,c)=>fxPlus(a, pfRetVal(c)),0), overdue:late.length,
      overdueValue:late.reduce((a,c)=>fxPlus(a, pfRetVal(c)),0) },
    /* The panel shows five and says how many more; the data hands over every
       row, and says which of them the reader can actually see. */
    contracts:capped.rows, contractsShown:capped.shown, contractsTruncated:capped.truncated,
    shownOnScreen:Math.min(rows.length,PF_HELD_ROWS),
    truncatedOnScreen:rows.length>PF_HELD_ROWS,
    excluded:{ note:'contracts with no retention percentage recorded, and Declined work, are not counted here' },
  };
}
/* NO CALLER ON THE PAGE since 29 Sep 2026 (see pfWorkloadRunway). */
function pfMoneyHeld(){
  const d=pfMoneyHeldData();
  if(!d.drawn) return '';
  const rows=d.contracts;
  const td='padding:7px var(--s-2);border-bottom:1px solid var(--color-divider);vertical-align:middle';
  const body=`<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:var(--t-meta)"><tbody>${
    rows.slice(0,PF_HELD_ROWS).map(r=>{
      const due=r.dueBack, n=r.daysUntilDue;
      const st=(n!=null&&n<0)?{c:'ruby',t:i18t('pf_ret_overdue')}
        :(n!=null&&n<=60)?{c:'amber',t:i18t('pf_ret_due_soon')}:{c:'gray',t:i18t('pf_ret_held')};
      const pal=st.c==='ruby'?{bg:'var(--st-ruby-bg)',fg:'var(--st-ruby-fg)'}
        :st.c==='amber'?{bg:'var(--st-amber-bg)',fg:'var(--st-amber-fg)'}
        :{bg:'var(--color-neutral-100)',fg:'var(--color-neutral-700)'};
      return `<tr data-pf-open="${pfEsc(r.id)}" style="cursor:pointer">
        <td style="${td};font-weight:var(--w-strong)">${pfEsc(r.name)}
          <div style="font-size:var(--t-label);color:var(--color-neutral-600);font-weight:var(--w-body)">${r.retentionPct}% ${i18t('pf_ret_held_lc')}${due?' · '+i18t('pf_ret_due_back')+' '+pfEsc(pfDate(due)):''}</div></td>
        <td style="${td};text-align:right;font-weight:var(--w-title);font-variant-numeric:tabular-nums;white-space:nowrap">${pfEsc(pfMoney(r.held))}</td>
        <td style="${td};width:1%"><span style="font-size:var(--t-label);font-weight:var(--w-title);padding:1px 7px;border-radius:var(--radius);background:${pal.bg};color:${pal.fg};white-space:nowrap">${st.t}</span></td></tr>`;
    }).join('')}</tbody></table></div>`;
  const head=`<div style="display:flex;align-items:baseline;gap:var(--s-2);font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-neutral-600);margin-bottom:6px">
    <span>${i18t('pf_on_n_jobs',{n:_wsCount(rows.length)})}</span>
    <span style="margin-left:auto;font-size:var(--t-meta);font-weight:var(--w-title);letter-spacing:0;text-transform:none;color:var(--color-text);font-variant-numeric:tabular-nums">${pfEsc(pfMoney(d.totals.held))}</span></div>`;
  return pfCard(i18t('pf_money_held'), i18t('pf_money_held_hint'), head+body,
    `${d.truncatedOnScreen?`<b>${i18t('pf_more_beyond',{n:rows.length-PF_HELD_ROWS})}</b> `:''}${i18t('pf_money_held_foot')}${d.totals.overdue?' '+i18t('pf_money_held_late'):''}`);
}

/* ------------------------------------------------------ PROMISES STILL LIVE */
const pfWarrantyEnd = c => { const m=Number((c.metadata||{}).warrantyMonths)||0;
  const end=_wsEnd(c); if(!m||!end) return null; return pfAddDays(end, Math.round(m*30.4)); };
const PF_PROMISE_ROWS = 5;
function pfPromisesLiveData(){
  const all=pfJobs(null).filter(c=>!pfIsLost(c) && pfWarrantyEnd(c));
  const live=all.filter(c=>{
    const end=_wsEnd(c), w=pfWarrantyEnd(c);
    if(!end||!w) return false;
    const done=pfDaysTo(end), left=pfDaysTo(w);
    return done!=null&&done<0 && left!=null&&left>=0;      // finished, still carried
  }).sort((a,b)=>String(pfWarrantyEnd(a)).localeCompare(String(pfWarrantyEnd(b))));
  const notYetDone=all.filter(c=>{ const done=pfDaysTo(_wsEnd(c)); return done!=null&&done>=0; });
  const expired=all.filter(c=>{ const left=pfDaysTo(pfWarrantyEnd(c)); return left!=null&&left<0; });
  const t0=live.length?Math.min(...live.map(c=>pfMonthOf(_wsEnd(c)))):null;
  const t1=live.length?Math.max(...live.map(c=>pfMonthOf(pfWarrantyEnd(c)))):null;
  return {
    panel:'promises_live',
    title:i18t('pf_promises_live'),
    question:'Which finished work is still carrying a defects or warranty promise, and until when',
    drawn:live.length>0,
    unit:{ one:_wsOne(), many:_wsMany() },
    measure:pfMeasure(),
    money:{ visible:pfMoneyOk(), currency:(typeof jxCurrency==='function'?jxCurrency():'') },
    method:'the promise runs for the recorded number of warranty months after the end date; a contract counts here only once its end date has passed and while the promise has not',
    scope:pfScopeOf(),
    window:t0!=null?{ fromMonth:t0, fromLabel:pfMonthLabel(t0), toMonth:t1, toLabel:pfMonthLabel(t1) }:null,
    totals:{ contracts:live.length, value:live.reduce((a, c) => fxPlus(a, pfWeight(c)),0) },
    contracts:live.map(c=>pfWho(c,{ endDate:_wsEnd(c), promiseEnds:pfWarrantyEnd(c),
      warrantyMonths:Number((c.metadata||{}).warrantyMonths)||0,
      daysLeft:pfDaysTo(pfWarrantyEnd(c)), contractValue:pfWeight(c),
      endMonth:pfMonthOf(_wsEnd(c)), promiseEndMonth:pfMonthOf(pfWarrantyEnd(c)) })).slice(0,PF_DATA_ROWS),
    contractsShown:Math.min(live.length,PF_DATA_ROWS),
    contractsTruncated:live.length>PF_DATA_ROWS,
    shownOnScreen:Math.min(live.length,PF_PROMISE_ROWS),
    truncatedOnScreen:live.length>PF_PROMISE_ROWS,
    excluded:{ stillRunning:{ count:notYetDone.length,
        note:'has a promise recorded but the work has not finished yet, so it is not carried here' },
      alreadyExpired:{ count:expired.length, note:'its promise period has already run out' },
      noPromiseRecorded:{ note:'contracts with no warranty months on record are not counted here at all' } },
  };
}
/* NO CALLER ON THE PAGE since 29 Sep 2026 (see pfWorkloadRunway). */
function pfPromisesLive(){
  const d=pfPromisesLiveData();
  if(!d.drawn) return '';
  const rows=d.contracts, t0=d.window.fromMonth, t1=d.window.toMonth;
  const span=Math.max(t1-t0,1), at=m=>(m-t0)/span*100;
  const body=`<div>${rows.slice(0,PF_PROMISE_ROWS).map(r=>{
    const a=r.endMonth, b=r.promiseEndMonth;
    return `<button data-pf-open="${pfEsc(r.id)}" style="display:grid;grid-template-columns:1fr 104px;gap:9px;align-items:center;width:100%;text-align:left;border:0;background:none;cursor:pointer;font:inherit;padding:5px 3px;border-radius:var(--radius)">
      <span style="min-width:0"><span style="display:block;font-size:var(--t-meta);font-weight:var(--w-strong);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${pfEsc(r.name)}</span>
        <span style="display:block;position:relative;height:10px;margin-top:var(--s-1)">
          <span style="position:absolute;left:${at(a)}%;width:${Math.max(at(b)-at(a),2)}%;top:2px;height:6px;border-radius:var(--radius);background:var(--color-accent-500,var(--color-accent))"></span>
          <span style="position:absolute;left:${at(0)}%;top:-2px;height:14px;border-left:1px dashed var(--color-neutral-400)"></span></span></span>
      <span style="text-align:right;font-size:var(--t-label);color:var(--color-neutral-600);font-variant-numeric:tabular-nums">${i18t('pf_yours_to')} ${pfEsc(pfMonthLabel(b))}</span></button>`;
  }).join('')}</div>`;
  const head=`<div style="display:flex;align-items:baseline;gap:var(--s-2);font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-neutral-600);margin-bottom:6px">
    <span>${i18t('pf_finished_carried')}</span>
    <span style="margin-left:auto;font-size:var(--t-meta);font-weight:var(--w-title);letter-spacing:0;text-transform:none;color:var(--color-text)">${_wsCount(rows.length)}</span></div>`;
  return pfCard(i18t('pf_promises_live'), i18t('pf_promises_hint'), head+body,
    i18t('pf_promises_foot',{a:pfMonthLabel(t0),b:pfMonthLabel(t1)}));
}

/* ------------------------------------------------------ WON AND LOST ------- */
function pfWonLostData(){
  /* THE ONE PANEL THAT LOOKS PAST THE LIVE BOOK. Everywhere else "live" means
     everything except Declined, because a declined contract is not part of
     what you hold. But a LOST piece of work IS a declined contract, so a
     conversion rate computed over the live book can only ever say 100%. */
  const F=pfState();
  const jobs=(state.contracts||[]).filter(c=>{
    if(!(typeof wsIsProject==='function' && wsIsProject(c))) return false;
    if(F.cat!=null && pfCategoryOf(c)!==F.cat) return false;
    if(F.cp && (c.counterparty||'')!==F.cp) return false;
    return true;
  });
  const won=jobs.filter(pfIsWon), lost=jobs.filter(pfIsLost), out=jobs.filter(pfIsOut);
  const wv=pfSum(won), lv=pfSum(lost), ov=pfSum(out);
  const decided=won.length+lost.length;
  const top=cs=>cs.slice().sort((a,b)=>pfWeight(b)-pfWeight(a)).slice(0,PF_DRIVERS)
    .map(c=>pfWho(c,{ contractValue:pfWeight(c), status:c.status||'' }));
  return {
    panel:'won_and_lost',
    title:i18t('pf_won_lost',{W:_wsTitle()}),
    question:'Of the work that has been decided, how much was won and how much lost — and what is still out',
    drawn:!!(won.length||lost.length||out.length),
    unit:{ one:_wsOne(), many:_wsMany() },
    measure:pfMeasure(),
    money:{ visible:pfMoneyOk(), currency:(typeof jxCurrency==='function'?jxCurrency():'') },
    method:'won = status Signed; lost = status Declined; still out = Under Review, or a Draft with a live share the other side has been sent. This is the ONE panel that looks past the live book, because a lost piece of work is a Declined contract',
    scope:Object.assign(pfScopeOf(),{ book:'every contract of this shape, INCLUDING Declined' }),
    won:{ contracts:won.length, value:wv, examples:top(won) },
    stillOut:{ contracts:out.length, value:ov, examples:top(out) },
    lost:{ contracts:lost.length, value:lv, examples:top(lost) },
    decided,
    winRate:{ byCount:decided?pfPct(won.length,decided):0, byValue:(wv+lv)?pfPct(wv,wv+lv):0 },
    excluded:{ note:'HaTi does not record WHY a piece of work was lost; the panel says so and so does this' },
  };
}
/* NO CALLER ON THE PAGE since 29 Sep 2026 (see pfWorkloadRunway). */
function pfWonLost(){
  const d=pfWonLostData();
  if(!d.drawn) return '';
  const wv=d.won.value, lv=d.lost.value, ov=d.stillOut.value, tot=wv+lv+ov||1;
  const decided=d.decided;
  const byCount=d.winRate.byCount, byValue=d.winRate.byValue;
  const seg=(v,col)=>`<span style="display:block;height:100%;width:${v/tot*100}%;background:${col}"></span>`;
  const stat=(k,v,d,col)=>`<div style="background:var(--color-neutral-100);border-left:3px solid ${col};border-radius:var(--radius);padding:7px 10px">
    <div style="font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-neutral-600)">${k}</div>
    <div style="font-family:var(--font-heading);font-size:var(--t-card);font-weight:var(--w-title);letter-spacing:-.02em;font-variant-numeric:tabular-nums">${v}</div>
    <div style="font-size:var(--t-label);color:var(--color-neutral-600)">${d}</div></div>`;
  const body=`<div style="display:flex;height:22px;border-radius:var(--radius);overflow:hidden;border:1px solid var(--color-divider);margin-bottom:9px">
      ${seg(wv,'var(--accent-solid,var(--color-accent))')}${seg(ov,'var(--color-neutral-400)')}${seg(lv,'var(--color-neutral-300)')}</div>
    <div style="display:grid;gap:7px">
      ${stat(i18t('pf_won'),pfMoney(wv),_wsCount(d.won.contracts),'var(--accent-solid,var(--color-accent))')}
      ${stat(i18t('pf_awaiting'),pfMoney(ov),_wsCount(d.stillOut.contracts),'var(--color-neutral-400)')}
      ${stat(i18t('pf_lost'),pfMoney(lv),_wsCount(d.lost.contracts),'var(--color-neutral-300)')}
    </div>
    ${decided?`<div style="margin-top:10px;font-size:var(--t-meta);line-height:1.6;color:var(--color-neutral-700)">
      ${i18t('pf_won_pct',{c:byCount,v:byValue})} ${byValue<byCount?i18t('pf_winning_smaller'):byValue>byCount?i18t('pf_winning_bigger'):''}</div>`:''}`;
  return pfCard(i18t('pf_won_lost',{W:_wsTitle()}), '', body, i18t('pf_won_lost_foot',{w:_wsOne()}));
}

/* ------------------------------------------------------ RENEWAL RUNWAY ----- */
/* The standing shape's own panel: what ends when, and whether anybody has
   decided.

   THE RECORDED ANSWER IS THE SENIOR READING (16 Sep 2026). Until the Renewal
   card could be answered, the only thing in this product that meant "somebody
   has dealt with this renewal" was a done obligation whose description mentions
   renewing — so that is what this panel read, and its own comment said as much.
   There is now a real recorded decision, and a panel still reading only the
   obligation would print "undecided" for a contract whose card says We will
   renegotiate. Two screens disagreeing about what the product does is this
   codebase's most expensive fault class, so the recorded answer is asked FIRST
   and the obligation reading stays underneath it — nothing is lost for the
   records that only ever had one, and there is no migration. */
function pfRenewalDecided(c){
  if(typeof window.renewalDecided==='function' && renewalDecided(c)) return true;
  const obs=(typeof allObligations==='function')?allObligations():[];
  const mine=obs.filter(o=>o&&o.cid===c.id&&/renew/i.test(String(o.desc||'')));
  if(!mine.length) return false;
  const st=(typeof obState==='function')?obState:(o=>o&&o.status==='done'?'done':'open');
  return mine.some(o=>st(o)==='done');
}
const PF_RENEW_MONTHS = 18;
/* `opts.ids` is the page's own ask: the drawn runway makes every month a door,
   so it needs each month's ids. Copilot's copy (pfPanelData) is asked with no
   options and carries no id lists — it rides with every message, and the
   drivers already name the contracts behind a month. */
function pfRenewalRunwayData(opts){
  const withIds=!!(opts&&opts.ids);
  const rs=pfRows('month').filter(c=>!(typeof wsIsProject==='function'&&wsIsProject(c)));
  const N=PF_RENEW_MONTHS, buckets=[];
  const openEnded=rs.filter(c=>!_wsEnd(c));
  for(let i=0;i<N;i++){
    const inM=rs.filter(c=>pfMonthOf(_wsEnd(c))===i);
    const dec=inM.filter(pfRenewalDecided), und=inM.filter(c=>!pfRenewalDecided(c));
    buckets.push({ offset:i, label:pfMonthLabel(i), contracts:inM.length,
      ...(withIds?{ ids:inM.map(c=>c.id) }:{}),
      decided:pfSum(dec), undecided:pfSum(und), total:pfSum(inM),
      /* WHY THIS MONTH LOOKS THE WAY IT DOES. A renewal bucket is one of two
         things — a month somebody has dealt with, or a month nobody has — and
         a bar that is entirely amber means the decisions have not been filed,
         not that the money is at risk. */
      why:{ decidedContracts:dec.length, nothingFiledContracts:und.length,
        endDateOnFile:inM.filter(c=>(c.metadata&&c.metadata.expiryDate)||c.expiry).length },
      drivers:inM.slice().sort((a,b)=>pfWeight(b)-pfWeight(a)).slice(0,PF_DRIVERS)
        .map(c=>pfWho(c,{ contractValue:pfWeight(c), endDate:_wsEnd(c), status:c.status||'',
          renewalDecisionFiled:pfRenewalDecided(c),
          renewalType:(c.metadata&&c.metadata.renewalType)||'' })) });
  }
  const peakTotal=Math.max(...buckets.map(p=>p.total));
  const past=rs.filter(c=>{ const m=pfMonthOf(_wsEnd(c)); return m!=null&&m<0; });
  const beyond=rs.filter(c=>{ const m=pfMonthOf(_wsEnd(c)); return m!=null&&m>=N; });
  return {
    panel:'renewal_runway',
    title:i18t('pf_renewal_runway'),
    question:'Which standing agreements come up for renewal in each of the next eighteen months, and whether the decision has been filed',
    drawn:buckets.some(p=>p.contracts>0),
    measure:pfMeasure(),
    money:{ visible:pfMoneyOk(), currency:(typeof jxCurrency==='function'?jxCurrency():'') },
    /* THE SENTENCE IS PART OF THE READING, and Copilot is handed it verbatim.
       Re-pointing pfRenewalDecided and leaving this describing the old rule
       would have put a stale definition into the model's own context. */
    method:"each standing agreement lands on the single month its end date falls in. 'Decided' means somebody has answered the renewal on the contract's own card — renew, renegotiate or let it lapse — or, on records that never had that, a renewal obligation marked done",
    scope:pfScopeOf(),
    window:{ monthsForward:N, zeroIs:'this month' },
    buckets, peakTotal,
    peak:buckets.find(p=>p.total===peakTotal&&p.total>0)||null,
    totals:{ contracts:rs.length-openEnded.length,
      nextSixMonths:buckets.slice(0,6).reduce((a,p)=>fxPlus(a, p.total),0),
      decided:buckets.reduce((a,p)=>a+p.decided,0),
      undecided:buckets.reduce((a,p)=>a+p.undecided,0),
      /* THE CARD'S ANSWER, counted here so the renderer counts nothing: what
         ends in the next six months, across how many, and how much of it has
         nothing filed — and how many end anywhere on the chart. */
      sixMonths:{ value:buckets.slice(0,6).reduce((a,p)=>fxPlus(a, p.total),0),
        contracts:buckets.slice(0,6).reduce((a,p)=>a+p.contracts,0),
        undecided:buckets.slice(0,6).reduce((a,p)=>a+p.undecided,0),
        undecidedContracts:buckets.slice(0,6).reduce((a,p)=>a+p.why.nothingFiledContracts,0) },
      onTheChart:buckets.reduce((a,p)=>a+p.contracts,0) },
    excluded:{
      openEnded:{ count:openEnded.length, contracts:openEnded.slice(0,PF_DRIVERS).map(c=>pfWho(c,{contractValue:pfWeight(c)})),
        note:'no end date on record, so there is no month to draw them in' },
      alreadyEnded:{ count:past.length, note:'end date already passed — before the first month of this chart' },
      beyondTheWindow:{ count:beyond.length, note:'ends more than eighteen months out' },
      projectWork:{ note:'work with a start and an end is drawn on workload_runway instead' } },
  };
}
/* ---- THE RENEWAL RUNWAY IS AN OVERVIEW CARD (28 Sep 2026) ----
   Its answer first ("KES 208M ends in the next six months across 8 contracts;
   nothing is filed on any of it"), then eighteen month columns on a real axis,
   then the key, what is not on the chart, and the door to the list. EVERY
   MONTH WITH SOMETHING IN IT IS A DOOR onto exactly those contracts; an empty
   month is a flat line and not a door. Drawn as HTML columns rather than an
   SVG so each month is a real button with a key of its own. */
const pfNiceStep = raw => { if(!(raw>0)) return 1;
  const e=Math.pow(10, Math.floor(Math.log10(raw))), f=raw/e;
  return (f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e; };
function pfTicks(max){
  const step=pfNiceStep((max||1)/3), t=[];
  for(let v=step; v<=max*1.05; v+=step) t.push(v);
  return { top:Math.max((max||1)*1.08, t.length?t[t.length-1]:step), t };
}
function pfRunSay(d){
  const six=d.totals.sixMonths, money=d.money.visible;
  if(!six.contracts) return i18t('pf_ov_run_nothing');
  if(money){
    const lead=i18t('pf_ov_run_six',{ v:`<b>${pfEsc(pfMoney(six.value))}</b>`, n:pfN(six.contracts,'contracts') });
    if(!six.undecidedContracts) return `${lead}, ${i18t('pf_ov_run_all_decided')}.`;
    const tail = six.undecidedContracts===six.contracts ? i18t('pf_ov_run_none_any')
      : i18t('pf_ov_run_none_some',{ v:pfEsc(pfMoney(six.undecided)) });
    return `${lead}; <span class="pf-amber">${tail}</span>.`;
  }
  const lead=i18tn('pf_ov_run_six_n', six.contracts, { c:`<b>${pfN(six.contracts,'contracts')}</b>` });
  if(!six.undecidedContracts) return `${lead}, ${i18tn('pf_ov_run_all_decided_n', six.contracts)}.`;
  const tail = six.undecidedContracts===six.contracts ? i18tn('pf_ov_run_none_any_n', six.contracts)
    : i18t('pf_ov_run_none_some_n',{ n:six.undecidedContracts });
  return `${lead}; <span class="pf-amber">${tail}</span>.`;
}
function pfRenewalRunway(){
  const d=pfRenewalRunwayData({ ids:true });
  if(!d.drawn) return '';
  const per=d.buckets, N=PF_RENEW_MONTHS, H=190;
  const { top, t }=pfTicks(d.peakTotal||1);
  const fig=v=>pfEsc(pfMoney(v));
  const cols=per.map(p=>{
    const m=pfMonthLabel(p.offset);
    if(!p.total) return `<div class="pf-col" title="${pfEsc(i18t('pf_ov_month_zero',{m}))}"><i style="height:2px;background:var(--color-neutral-300)"></i></div>`;
    const door=pfDoor('m'+p.offset, p.ids, m);
    const tip=(d.money.visible
      ? i18tn('pf_ov_month_tip', p.contracts, { m, c:pfN(p.contracts,'contracts'), v:pfMoney(p.total), d:pfMoney(p.decided), u:pfMoney(p.undecided) })
      : i18tn('pf_ov_month_tip_n', p.contracts, { m, c:pfN(p.contracts,'contracts'), d:p.why.decidedContracts, u:p.why.nothingFiledContracts }))
      + (door ? ' '+pfDoorLabel(p.ids.length) : '');
    return `<${door?'button type="button" data-pf-go="m'+p.offset+'"':'div'} class="pf-col" title="${pfEsc(tip)}" aria-label="${pfEsc(tip)}">${
      p.decided?`<i style="height:${(p.decided/top*100).toFixed(2)}%;background:var(--pf-made)"></i>`:''}${
      p.undecided?`<i style="height:${(p.undecided/top*100).toFixed(2)}%;background:var(--st-amber-dot)"></i>`:''}</${door?'button':'div'}>`;
  }).join('');
  const grid=`grid-template-columns:repeat(${N},minmax(0,1fr))`;
  /* FOUR CELLS OF ONE GRID (Fit to Screen, 29 Sep 2026): the money axis and
     the columns share the first row, the months sit under the columns in the
     second. The first row is H tall on a scrolling page and takes the card's
     spare height where the page fits the screen (the page's own rules), so
     the bars grow with a bigger window instead of leaving the card empty. */
  const body=`<div class="pf-run" style="--pf-run-h:${H}px">
    <div class="pf-yax">${t.map(v=>`<span style="bottom:${(v/top*100).toFixed(2)}%">${fig(v)}</span>`).join('')}<span style="bottom:0">0</span></div>
    <div class="pf-vbars" role="group" aria-label="${pfEsc(i18t('pf_renewal_aria'))}" style="${grid}">${
      t.map(v=>`<div class="pf-gl" style="bottom:${(v/top*100).toFixed(2)}%"></div>`).join('')}${cols}</div>
    <span></span>
    <div class="pf-vaxis" style="${grid}">${per.map(p=>`<span>${p.offset%3===0?pfEsc(pfMonthLabel(p.offset)):''}</span>`).join('')}</div>
  </div>`;
  const allIds=per.reduce((a,p)=>a.concat(p.ids||[]),[]);
  const door=pfDoor('run', allIds, i18t('pf_renewal_runway'));
  const openEnded=d.excluded.openEnded.count;
  const foot=pfFootRow([
    pfKey('var(--pf-made)', i18t('pf_decided')),
    pfKey('var(--st-amber-dot)', i18t('pf_nothing_filed')),
    openEnded ? `<span title="${pfEsc(i18t('pf_ov_run_no_end_title'))}">${i18tn('pf_ov_run_no_end', openEnded, {n:openEnded})}</span>` : '',
    door ? `<button type="button" data-pf-go="run" class="ui-link pf-door" title="${pfEsc(pfDoorLabel(allIds.length))}">${i18t('pf_ov_all_in',{n:allIds.length})}${icon('chevR','w-3 h-3')}</button>` : '']);
  return pfCard(i18t('pf_renewal_runway'), i18t('pf_ov_run_sub'), body, foot, pfRunSay(d));
}

/* ---- ONE DOOR TO THE PANELS' OWN FIGURES ----
   The names are STABLE ENGLISH and are the contract with Copilot: they appear
   in the tool's schema, in the brief, and in every answer that cites a panel.
   Renaming one renames it in three places at once — the whole reason a
   translated title could never be the key. */
const PF_PANEL_DATA = {
  workload_runway: () => pfWorkloadRunwayData(),
  money_held_back: () => pfMoneyHeldData(),
  promises_live:   () => pfPromisesLiveData(),
  won_and_lost:    () => pfWonLostData(),
  renewal_runway:  () => pfRenewalRunwayData(),
};
const PF_PANEL_NAMES = Object.keys(PF_PANEL_DATA);
/* Which panels belong to this workspace's own shape. A renewal runway on a
   business that only does projects is a reading nobody has asked for.
   SINCE 29 SEP 2026 the four project panels are no longer DRAWN on Portfolio
   (Fit to Screen; "keep Copilot's answers") — this list is what Copilot is
   handed and what it may answer about, not what the page draws, and it is
   unchanged on purpose. */
function pfPanelsForShape(){
  const project = (typeof wsHas!=='function') || wsHas('project');
  const standing = (typeof wsHas!=='function') || wsHas('standing');
  return PF_PANEL_NAMES.filter(k => k==='renewal_runway' ? standing : project);
}
function pfPanelData(name){
  const fn=PF_PANEL_DATA[String(name||'')];
  if(!fn) return { panel:String(name||''), found:false,
    available:PF_PANEL_NAMES.slice(), onThisWorkspace:pfPanelsForShape() };
  try{ return Object.assign({ found:true }, fn()); }
  catch(e){ return { panel:String(name), found:true, drawn:false, error:'could not be counted: '+e.message }; }
}
/* Every panel this workspace draws, counted once. Small — these are aggregates,
   not rows — which is why they can ride along with the brief instead of costing
   a round trip through a tool the model has to think of calling. */
function pfPanelsData(){
  const out={};
  pfPanelsForShape().forEach(k=>{ try{ out[k]=PF_PANEL_DATA[k](); }catch(e){ globalThis.hatiQuiet?.('views/portfolio:pfPanelsData', e);} });
  return out;
}

Object.assign(window,{pfMonthOf,pfMonthLabel,pfDate,pfJobs,pfIsWon,pfIsLost,pfIsOut,pfRetVal,pfRetDue,pfStartSource,
  pfWarrantyEnd,pfWorkloadRunway,pfMoneyHeld,pfPromisesLive,pfWonLost,pfRenewalRunway,pfRenewalDecided,
  pfWorkloadRunwayData,pfMoneyHeldData,pfPromisesLiveData,pfWonLostData,pfRenewalRunwayData,
  PF_PANEL_NAMES,PF_DRIVERS,pfPanelData,pfPanelsData,pfPanelsForShape});
