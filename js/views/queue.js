// HaTi — extracted module (E0). Globals are window-attached on
// purpose: the app is written against a single global scope (inline
// onclick handlers, cross-module calls); modules give file isolation
// for editing, not scope isolation.
/* ============================================================
   VIEW: PIPELINE / MY QUEUE (read-only Kanban board)
   Restyled to the Industry design system (blueprint cards on a light
   ground). The global shell owns the view title/subtitle; this module
   renders only the board body into #content.
   Cards are NOT draggable: a contract's stage is a consequence of real
   actions (sending for review, signing, declining) taken in its
   workspace, never something you set by dropping a card in a column —
   that would let the board assert a status the contract hasn't actually
   reached. Clicking a card opens its workspace, where those actions live.
   ============================================================ */
const PIPE_COLS=[
  {k:'Draft',        label:'Drafting',  color:'var(--st-gray-dot)'},
  {k:'Under Review', label:'In Review', color:'var(--st-amber-dot)'},
  {k:'Signed',       label:'Executed',  color:'var(--st-green-dot)'},
  {k:'Declined',     label:'Closed',    color:'var(--st-ruby-dot)'},
];
const PIPE_CAP=60;
// A single queue card. Click to open the workspace — cards are not draggable,
// so a stage can't be changed from the board (see the header note).
function pipeCard(c){
  const r = contractRisk(c);
  const rp = riskPal(r);
  const stream = streamLabel(c);
  const val = !isMonetary(c) ? 'n/m' : (c.value ? (window.fmtMoneyShortOf ? fmtMoneyShortOf(c) : (window.fmtMoneyShortOf?fmtMoneyShortOf(c):fmtMoneyShort(c.value))) : '—');
  /* THE CARD IS THE REFERENCE'S (second pass, 21 Sep 2026): reference and risk
     on the first line, the COUNTERPARTY in bold, the title under it, and the
     stream — with its colour bar, which came off the card's left edge — beside
     the value in the foot. Every fact the card carried it still carries. */
  return `
    <div data-card="${c.id}" class="q-card" style="background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius-lg);box-shadow:var(--shadow-sm);padding:10px var(--s-3);cursor:pointer;display:flex;flex-direction:column;gap:4px">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
        <span style="font-size:var(--t-label);color:var(--color-neutral-600)">${window.refHtml?refHtml(c):esc(c.id)}</span>
        <span style="background:${rp.bg};color:${rp.fg};font-size:var(--t-label);font-weight:var(--w-strong);letter-spacing:.03em;padding:1px var(--s-2);border-radius:var(--radius);font-variant-numeric:tabular-nums;flex:none">R ${r}</span>
      </div>
      <div style="font-size:var(--t-body);font-weight:var(--w-strong);line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${cPrimary(c)}</div>
      <div style="font-size:var(--t-label);color:var(--color-neutral-600);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${cSecondary(c)}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding-top:4px;margin-top:1px">
        <span style="display:inline-flex;align-items:center;gap:6px;font-size:var(--t-label);color:var(--color-neutral-600);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><span style="flex:none;width:3px;height:12px;background:${folderColor(c)}"></span>${stream}</span>
        ${(typeof canViewValues==='function'&&!canViewValues())?'':/* hidden money is not drawn at all (f259) */`<span style="font-size:var(--t-label);font-weight:var(--w-body);font-variant-numeric:tabular-nums;white-space:nowrap;flex:none;color:${isMonetary(c)?'var(--color-text)':'var(--color-neutral-500)'}">${val}</span>`}
      </div>
    </div>`;
}
function pipeColumnInner(col, list){
  const shown=list.slice(0,PIPE_CAP);
  const more=list.length>PIPE_CAP?`<button data-pipe-more="${col.k}" class="ui-btn ui-btn-sm ui-btn-accent" style="width:100%">+${list.length-PIPE_CAP} more in Register${icon('chevR')}</button>`:'';
  const empty=list.length?'':`<div style="border:1px dashed var(--color-divider);border-radius:var(--radius);padding:22px 10px;text-align:center;font-size:var(--t-label);color:var(--color-neutral-500)">${i18t('queue_nothing_here')}</div>`;
  return shown.map(pipeCard).join('')+empty+more;
}
/* ---- THE BOARD IS A BUILDER, AND THE CONTRACTS PAGE DRAWS IT (20 Sep 2026,
   the redesign order's step 3: "table or board — the board is today's My
   Queue, keep every card fact") ----
   pipeBoardHtml(cs) is the legend and the four columns over WHATEVER LIST it
   is handed; renderPipeline (the routable My Queue page) hands it the whole
   book exactly as before, and the register's Board mode hands it regFiltered()
   so the same filters narrow both shapes. pipeCard is untouched: every fact a
   card carried yesterday it carries today.
   `opts.legend === false` leaves the VALUE STREAMS key off (Young ruled 24 Sep
   2026: "delete this from both the contracts and negotiations pages"). Only
   the Contracts page asks for that; My Queue was not named and keeps its key,
   so the default is the old markup, byte for byte. */
function pipeBoardHtml(cs, opts){
  const valOf=arr=>arr.reduce((s, c) => fxPlus(s, (window.fxHomeValue?fxHomeValue(c):Number(c.value||0))),0);
  const groups=PIPE_COLS.map(col=>{ const list=cs.filter(c=>c.status===col.k); return {col, list, val:valOf(list)}; });

  const columnsHtml=groups.map(g=>`
    <div style="min-width:0;display:flex;flex-direction:column;min-height:0">
      <div style="display:flex;align-items:center;gap:6px;padding:0 2px var(--s-2);min-width:0;flex:none">
        <span style="width:9px;height:9px;border-radius:50%;background:${g.col.color};flex:none;display:inline-block"></span>
        <span style="font-family:var(--font-mono);font-weight:var(--w-title);font-size:var(--t-body);white-space:nowrap">${g.col.label}</span>
        <span style="font-size:var(--t-label);background:color-mix(in srgb,var(--color-accent) 11%,transparent);padding:1px var(--s-2);border-radius:var(--radius);color:var(--color-neutral-700);flex:none;font-variant-numeric:tabular-nums">${g.list.length}</span>
        <span style="flex:1;min-width:4px"></span>
        <span style="font-size:var(--t-label);color:var(--color-neutral-600);white-space:nowrap;flex:none;font-variant-numeric:tabular-nums">${fmtMoneyShort(g.val)}</span>
      </div>
      <div class="pipe-col scroll-thin" style="background:color-mix(in srgb,var(--color-accent) 6%,transparent);border:1px solid var(--color-divider);border-radius:var(--radius);padding:var(--s-2);display:flex;flex-direction:column;gap:var(--s-2);flex:1;min-height:0;overflow-y:auto">
        ${pipeColumnInner(g.col, g.list)}
      </div>
    </div>`).join('');
  return `
    <style>
      .q-card{transition:border-color var(--dur-1) ease,box-shadow var(--dur-1) ease}
      /* keep the category stripe (border-left) on hover — only the other three sides + shadow react */
      .q-card:hover{border-top-color:var(--color-accent)!important;border-right-color:var(--color-accent)!important;border-bottom-color:var(--color-accent)!important;box-shadow:var(--shadow-md)!important}
    </style>
    ${(opts&&opts.legend===false)?'':`<div style="flex:none;margin-bottom:10px">${folderLegendHtml()}</div>`}
    <div class="board-cols board-4" style="flex:1;min-height:0;display:grid;gap:var(--s-3)">${columnsHtml}</div>`;
}
function renderPipeline(){
  document.getElementById('content').innerHTML=`
  <div class="view-enter" style="height:var(--view-h);box-sizing:border-box;padding:var(--page-pad-t) var(--page-pad-x) var(--s-4);display:flex;flex-direction:column">
    ${pipeBoardHtml(state.contracts)}
  </div>`;

  wirePipeline();
  setActiveNav('pipeline');
}
// Restore a drop column to its resting look after a drag feedback state.
// (Kept for the Advice Desk board in advice.js, which still uses drag; the
// contract pipeline below no longer drags.)
function pipeColReset(col){ col.style.borderColor='var(--color-divider)'; col.style.background='color-mix(in srgb,var(--color-accent) 6%,transparent)'; }
function wirePipeline(){
  // Cards only open the workspace — no dragging, so the board can never set a
  // stage the contract hasn't actually reached through a real action.
  document.querySelectorAll('[data-card]').forEach(el=>{
    const id=el.getAttribute('data-card');
    el.addEventListener('click',()=>selectContract(id));
  });
  /* PRESSED ON MY QUEUE, "+N more" is a door from another page, and a door
     lands on fresh filters (Young ruled 27 Sep 2026) — through the register's
     one door, so nothing left on the Contracts page cuts the column it named.
     On the Contracts page's own Board it is a press INSIDE the page and keeps
     what it has always done. */
  document.querySelectorAll('[data-pipe-more]').forEach(el=>el.addEventListener('click',()=>{
    const k=el.getAttribute('data-pipe-more');
    /* the Contracts place on Home is the page now (step 7): a press inside it stays a press inside it */
    if(state.view!=='register' && !(window.regPlaceUp&&regPlaceUp()) && window.regGoFiltered){ regGoFiltered({ stage:k }); return; }
    regState().stage=k; regState().type='all'; regState().sel={}; setView('register'); }));
}

Object.assign(window,{PIPE_CAP,PIPE_COLS,pipeCard,pipeColumnInner,pipeBoardHtml,pipeColReset,renderPipeline,wirePipeline});
