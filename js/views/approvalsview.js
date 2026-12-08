// HaTi — extracted module. Globals are window-attached on purpose: the app is
// written against a single global scope (inline onclick handlers, cross-module
// calls); modules give file isolation for editing, not scope isolation.
/* ============================================================
   VIEW: APPROVALS & SIGNING — a sidebar door onto two lists that already
   exist (the redesign order's step 10, 20 Sep 2026; the owner-approved
   reference draws it as "Approvals & signing" under Work).

   IT READS, IT NEVER DECIDES. Every row is BORROWED:
     · hmDashSlices().myApprovals — the contracts whose approval chain is open
       and waits on this reader (mine) or was raised by them (own); the same
       reading Home's Pending approvals tile, the bell and the phone count.
     · hmMySignings(cs) — the contracts where the next signer is this member,
       with signReadiness's own "N to settle"; the same reading Home's
       decision rows quote.
     · readyToSignItems(cs) — the counterparty's ready-to-sign signal, the
       same list Home's green rows draw.
   NO SECOND WAY TO APPROVE OR SIGN. Signing is the Signing tab's Sign
   button and stays there. APPROVING MOVED ONE DOOR NEARER (4 Oct 2026, the
   process review): an approval this reader may decide carries Approve and
   Refuse here, and both press approvalDecideAsk (js/approvals.js) — the
   room's own verbs, the room's own reasons and the server's own wall, asked
   from where the ask is listed, as the phone already did. Nothing in this
   file writes: approveContract, rejectApprovalStep and signDocument are
   still not called from it (f344, f466). Opening the Signing tab stays.
   ============================================================ */
let _apTab='approvals';
const AP_TABS=['approvals','signatures'];
function apTab(){ return AP_TABS.includes(_apTab)?_apTab:AP_TABS[0]; }
function apSetTab(k){ _apTab=AP_TABS.includes(k)?k:AP_TABS[0]; }

/* ---- LATE PAST A WEEK, NOT AT THREE DAYS (SAP benchmark, owner-approved
   9 Oct 2026) ---- red is spent on the asks that are really overdue. */
const AP_LATE_DAYS=7;
function apLate(r){ return !!r && !r.done && (Number(r.idle)||0)>=AP_LATE_DAYS; }
/* ---- WHAT YOU JUST APPROVED STAYS IN ITS PLACE (the same order) ----
   Per sitting, nothing stored: the row says Approved and the panel carries
   Undo while approvalUndoable says it may. A row back on the live list
   (undone, or asked again) is the list's own again. */
const _apDone=new Map();
function apRowsShown(ap){
  const out=ap.slice();
  for(const [id,d] of [..._apDone]){
    if(out.some(r=>r.c.id===id)){ _apDone.delete(id); continue; }
    const c=(state.contracts||[]).find(x=>x.id===id);
    if(!c){ _apDone.delete(id); continue; }
    out.splice(Math.min(d.idx,out.length),0,Object.assign({},d.row,{ c, done:d }));
  }
  return out;
}
/* The idle count in the reader's own words: today / N days. */
function apWaitingText(days){
  const d=Math.max(0,Number(days)||0);
  return d===0?i18t('home_today'):i18tn('ap_pg_days',d,{n:d});
}
function apRuleText(st){
  if(!st) return '—';
  const step=st.next||(st.chain||[])[0];
  return step?(step.name||(window.approverLabelOf?approverLabelOf(step.approver):'')||'—'):'—';
}
/* ---- THE ROWS, off the readings named above ---- */
/* ---- A PERSONAL APPROVAL IS A REQUEST, AND THE ROW SAYS WHOSE (23 Sep 2026) ----
   Where the thing waiting on this reader is an approval somebody ASKED for,
   "asked by" is the person who asked and "waiting" is counted from the ask —
   both off the request's own record, never re-derived. Everything else is the
   chain's row exactly as it was. */
function apSaWaiting(c){
  const me=(typeof currentUser==='function')?currentUser():null;
  try{ return (typeof signApprovalWaitsOn==='function')?(signApprovalWaitsOn(c,me)[0]||null):null; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apSaWaiting', _); return null; }
}
/* ---- WHO ASKED, AND SINCE WHEN — OFF THE ONE ASK RECORD (4 Oct 2026) ----
   js/asks.js keeps one row per question, whatever its kind: a named
   person's request is its own row, and a rule step's question is opened by
   the server the day the step falls due. So "asked by" and "waiting" are read
   off that row for both kinds; a rule step whose question was never recorded
   (it fell due before the record existed) keeps the contract's own idle
   count, and a question the rule asks names the contract's owner as before. */
function apAskOf(c, req, next){
  try{
    if(req && typeof askById==='function') return askById(c, req.id);
    if(next && !next.sa && typeof askOpenFor==='function') return askOpenFor(c, 'rule', next.ruleId);
  }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apAskOf', _);}
  return null;
}
function apApprovalRows(){
  const D=(typeof hmDashSlices==='function')?hmDashSlices():{};
  return (D.myApprovals||[]).map(x=>{
    const sa=x.mine?apSaWaiting(x.c):null;
    const req=sa&&sa.req;
    const next=x.st&&x.st.next;
    const ask=apAskOf(x.c, req, next);
    const asked=Date.parse((ask&&ask.at)||(req&&req.askedAt)||'');
    const owner=(typeof contractOwnerName==='function')?(contractOwnerName(x.c)||''):'';
    return {
      c:x.c, mine:!!x.mine, own:!!x.own, st:x.st,
      idle:Number.isFinite(asked)?Math.max(0,Math.floor((Date.now()-asked)/86400000)):(x.idle||0),
      askedAt:Number.isFinite(asked)?new Date(asked).toISOString():'',
      rule:req?(typeof saStepName==='function'?saStepName(sa.need):apRuleText(x.st)):apRuleText(x.st),
      ruleSub:req?i18t('sa_pg_rule_sub'):'',
      who:(ask&&ask.by&&ask.by.name)||(req?((req.askedBy&&req.askedBy.name)||''):owner),
      whoId:(ask&&ask.by&&ask.by.id)||(req&&req.askedBy&&req.askedBy.id)||'',
      waitsOn:(x.st&&x.st.approverLabel)||'',
      /* An approval nobody has sent is not "waiting on" its approver — it is
         the lead's move, and the row says so. */
      notAsked:!!(next&&next.sa&&next.status==='unasked'),
    };
  });
}
function apSignatureRows(){
  /* a Viewer signs nothing and issues no signing link: no row is theirs (Round B, the one question) */
  if(typeof window.mayActOn==='function' && !window.mayActOn(null)) return [];
  const cs=(state.contracts||[]).filter(c=>!c.archived);
  const mine=(typeof hmMySignings==='function')?hmMySignings(cs):[];
  const ready=(typeof readyToSignItems==='function')?readyToSignItems(cs):[];
  return [
    ...mine.map(x=>({ c:x.c, kind:'sign', n:x.n, idle:apSignIdle(x.c) })),
    ...ready.filter(r=>!mine.some(m=>m.c.id===r.c.id)).map(r=>({ c:r.c, kind:'ready', by:r.sig&&r.sig.by, idle:apSignIdle(r.c) })),
  ];
}
/* THE DOOR COUNT IS THE ROWS ON THE PAGE, so the number on the sidebar
   matches the list behind it — the standing rule. Signatures the other side
   is ready for are counted too: they wait on somebody here to issue the link. */
function approvalsDoorCount(){
  /* THE NUMBER ON THE DOOR IS THE LIST BEHIND IT (Deep Check FE16-8): Mine lists and counts the departures and the
     changes to our standards waiting on you (apnPiles), so the door counts them too */
  let piles=0; try{ piles=(typeof apnDepRows==='function'?apnDepRows().length:0)+(typeof apnStdRows==='function'?apnStdRows().length:0); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:approvalsDoorCount (1)', _); piles=0; }
  try{ return apApprovalRows().filter(r=>r.mine).length + apSignatureRows().length + piles; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:approvalsDoorCount (2)', _); return 0; }
}

function apValueCell(c){
  if(typeof canViewValues==='function'&&!canViewValues()) return '';
  if(typeof isMonetary==='function'&&!isMonetary(c)) return '—';
  return c.value?(window.fmtMoneyShortOf?fmtMoneyShortOf(c):fmtMoneyShort(c.value)):'—';
}
function apOpenSigning(id, land){
  const c=(state.contracts||[]).find(x=>x.id===id); if(!c) return;
  /* SIGNING IS BESIDE THE PAPER (the one-page Home plan, stage 5): Jambo's
     Before you sign face on Home; the phone keeps its own screens — and the
     door lands on what it opened for (LAND ON IT): the approval's card or
     the Sign button, or the road's stop where a colleague signs ('road') */
  if(window.roomTabHome&&roomTabHome(c,'sign')){ if(typeof jlLand==='function') jlLand(land==='road'?'road':'sign'); return; }
  openWorkspace(id);
  /* the head is built by the render; the tab is pressed after it lands */
  setTimeout(()=>{ try{ roomGoTab(c,'sign'); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apOpenSigning', _);} },80);
}
/* (apTableHtml went with the two tabs: the one list draws its own table, round 15) */
/* ═══ THE LIST INSPECTOR ON THIS PAGE (Young asked for it 26 Sep 2026, with
   the Contracts and Negotiations lists) ═════════════════════════════════════
   The same shape as those two pages: a narrower list, one contract's facts in
   a panel beside it, a press to select and a second press — the panel's own
   button, Enter, a double-click — to open. js/views/inspector.js draws the
   panel and owns the keys; this page hands it the contract, its own section
   and its own verbs.
   IT STILL DECIDES NOTHING. The panel's lead act is this page's own verb —
   apOpenSigning, the Signing tab where the gate and the Sign button are — and
   "Open contract" is the register's own open. approveContract,
   rejectApprovalStep and signDocument are still not called from this file. */
function apInsSeat(tab){ return tab==='signatures'?'signatures':'approvals'; }
/* SINCE IT WAS ASKED, READ FROM THE APPROVAL'S OWN WORDING HASH (round 15,
   "Since last look"): a named approval's stamp (saDrift), or the stamp the
   rule step's question was opened with (asks.js, askRuleFor) against the
   record now (approvalStamp). 'same', 'wording', 'value', 'terms' — or
   'unknown' for a question opened before it carried one. Reads, writes nothing. */
function apSinceLook(r){
  if(!r||r.type!=='approval') return 'unknown';
  const c=r.c;
  try{
    if(r.st&&r.st.next&&r.st.next.sa){
      const req=(typeof apSaWaiting==='function'&&apSaWaiting(c)||{}).req;
      if(req&&req.stamp&&typeof saDrift==='function'){ const d=saDrift(req.stamp, c);
        return !d.length?'same':d.includes('wording')?'wording':d.includes('value')||d.includes('currency')?'value':'terms'; }
    }
    const ask=apAskOf(c, null, r.st&&r.st.next);
    const was=ask&&ask.stamp;
    if(!was||typeof approvalStamp!=='function') return 'unknown';
    const now=approvalStamp(c);
    if(String(was.doc||'')!==String(now.doc||'')) return 'wording';
    if(was.value!==''&&was.value!=null&&Number(was.value)!==Number(now.value)) return 'value';
    const moved=Object.keys(was.fields||{}).some(k=>String((now.fields||{})[k]==null?'':now.fields[k])!==String(was.fields[k]));
    return moved?'terms':'same';
  }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apSinceLook', _); return 'unknown'; }
}
const AP_SINCE_WORDS={ same:'jl_ap_since_same', wording:'jl_ap_since_wording', value:'jl_ap_since_value', terms:'jl_ap_since_terms', unknown:'jl_ap_since_unknown' };
/* "Erik Ström · 3 days ago" */
function apAskedByText(r){
  const ago=r.idle==null?'':(Number(r.idle)===0?i18t('home_today'):i18tn('jl_days_ago',Number(r.idle),{n:Number(r.idle)}));
  return [r.who||'', ago].filter(Boolean).join(' \u00b7 ');
}
/* "Erik's contracts need Jonas's yes before anyone signs" / "Over SEK 2 M: Sara approves before anyone signs" */
function apWhySentence(r){
  if(r.ruleSub){
    const sa=(typeof apSaWaiting==='function')?apSaWaiting(r.c):null;
    const whose=String((typeof contractOwnerName==='function'?contractOwnerName(r.c):'')||'').split(/\s+/)[0];
    const who=String((sa&&sa.req&&sa.req.approverName)||r.waitsOn||'').split(/\s+/)[0];
    if(whose&&who) return apApproverMe(r)?i18t('jl_ap_why_sa_you',{whose}):i18t('jl_ap_why_sa',{whose,who});
  }
  if(r.waitsOn&&apApproverMe(r)) return i18t('jl_ap_why_rule_you',{rule:r.rule});
  return r.waitsOn?i18t('jl_ap_why_rule',{rule:r.rule,who:apWaitsShort(r)}):r.rule;
}
/* JAMBO'S PANEL ON THIS PAGE (round 15, "One worklist" as drawn): the facts
   as rows — Why it waits · Asked by · Value · Since last look — then "Your
   answer, for Jonas" with its own buttons and the sentence saying how it is
   recorded. A signature's panel says what stands before it and who signs. */
function apLeadJlHtml(tab, r, acts){
  if(!r) return '';
  const money=!(typeof canViewValues==='function'&&!canViewValues());
  const val=money?apValueCell(r.c):'';
  if(tab==='approvals'){
    const since=apSinceLook(r);
    const rows=[{ k:'why', label:i18t('ap_wl_why'), v:esc(apWhySentence(r)) },
      { k:'asked', label:i18t('ap_pg_asked_by'), v:esc(apAskedByText(r)) },
      ...(money?[{ k:'value', label:i18t('ins_f_value'), v:esc(val) }]:[]),
      ...(!r.mine?[{ k:'waits', label:i18t('ins_ap_waits'), v:esc(r.notAsked?i18t('sa_pg_not_asked'):(r.waitsOn||'')) }]:[]),
      { k:'since', label:i18t('jl_ap_since'), v:esc(i18t(AP_SINCE_WORDS[since]||AP_SINCE_WORDS.unknown)), tone:since==='same'||since==='unknown'?'':'amber' }];
    let answer='';
    const body=(acts||[]).filter(a=>a&&a.inBody);
    if(body.length){
      const fw=apForWho(r);
      const head=fw?i18t('jl_ap_answer_for',{who:String(fw.name).split(/\s+/)[0]}):i18t('jl_ap_answer');
      const first=body.filter(a=>a.k!=='gate'), gate=body.filter(a=>a.k==='gate');
      let rec='';
      if(fw){
        const me=(typeof currentUser==='function'&&currentUser())||{};
        const aw=(typeof jlAwayOf==='function')?jlAwayOf(fw.id):null;
        const as=(typeof awayByLabel==='function')?awayByLabel(me.name||'', fw):String(me.name||'');
        rec=`<p class="ins-note jl-rec">${esc(i18t(aw&&aw.to?'jl_ap_recorded':'jl_ap_recorded_short',{as,who:String(fw.name).split(/\s+/)[0],day:aw&&aw.to?jlDayWord(aw.to):''}))}</p>`;
      }
      answer=`<section class="ins-sec jl-answer" data-jl-answer><h3>${esc(head)}</h3><div class="ins-acts">${first.map(insActBtnHtml).join('')}</div>${
        gate.length?`<div class="ins-acts">${gate.map(insActBtnHtml).join('')}</div>`:''}${rec}</section>`;
    }
    /* WHAT YOU ARE APPROVING stands above Why it waits (Discover stage 8) */
    return apWhatHtml(r.c)+(typeof insRowsHtml==='function'?insRowsHtml(rows):'')+answer;
  }
  const [a,b]=apWhyLines(r);
  const signs=r.kind==='other'?String((r.signer&&r.signer.name)||''):r.kind==='sign'?i18t('ap_wl_you_sign'):'';
  const aw=r.kind==='other'&&typeof jlAwayOf==='function'&&r.signer?jlAwayOf(r.signer.memberId):null;
  const rows=[{ k:'why', label:i18t('ap_wl_why'), v:esc([a,b].filter(Boolean).join(' \u00b7 ')) },
    ...(signs?[{ k:'signs', label:i18t('jl_ap_signs_h'), v:esc(signs)+(aw&&aw.to?`<span class="sub">${esc(i18t('jl_ap_back_sub',{day:jlDayWord(apDayAfter(aw.to))}))}</span>`:'') }]:[]),
    ...(money?[{ k:'value', label:i18t('ins_f_value'), v:esc(val) }]:[])];
  let holds=[];
  try{ if(r.kind!=='ready'){ if(typeof window.signReadinessFor==='function') holds=(window.signReadinessFor(r.c).holds||[]); else if(typeof signReadiness==='function') holds=(signReadiness(r.c,{light:!!r.c._light}).holds||[]); } }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apLeadJlHtml', _); holds=[]; }
  const list=holds.map(h=>String(h.short||h.label||h.title||'').trim()).filter(Boolean);
  return (typeof insRowsHtml==='function'?insRowsHtml(rows):'')+apSignRuleHtml(r, acts)+(list.length?insSecHtml(i18t('ins_sg_sec'),'',`<ul class="ins-log ins-holds">${list.slice(0,3).map(t=>`<li><span class="t" title="${esc(t)}">${esc(t)}</span></li>`).join('')}</ul>${
    list.length>3?`<p class="ins-note">${esc(i18tn('ins_more_asks',list.length-3,{n:list.length-3}))}</p>`:''}`,'ins-lead'):'');
}
/* ---- WHAT YOU ARE APPROVING (Discover stage 8, owner 25 Oct 2026) ----
   One card for an approver who is not a lawyer, drawn where an approval is
   decided (this panel, above Why it waits; the Before-you-sign rule stop). A
   READING of what HaTi already keeps — never a write, nothing invented:
     the money and when it ends (only where the reader may see values);
     up to three departures from our standards, each with its sentence (the
       standards check, c.playbook — or "not checked yet" said);
     what we asked for and what we gave (the settled changes, counted);
     if you do nothing (only from what is true: nothing is signed without it);
     and the plain-English brief, kept (free) or asked on a press (one call,
       said) — any approver of this contract may press (the server's
       briefAsker). Approve and Refuse do not move. */
const AP_WHAT_DEPARTURES = 3;
function apWhatParts(c){
  const out = { money:'', ends:'', dep:[], depMore:0, depUnread:false, asked:null, brief:'', briefKept:false };
  if(!c) return out;
  if(!(typeof canViewValues==='function'&&!canViewValues())){
    let cur=''; try{ cur=(typeof contractCurrency==='function')?contractCurrency(c):''; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apWhatParts', _); cur=''; }
    if(Number(c.value)>0&&typeof fmtMoneyShortIn==='function') out.money=fmtMoneyShortIn(Number(c.value),cur);
  }
  if(/^\d{4}-\d{2}-\d{2}/.test(String(c.expiry||''))) out.ends=String(c.expiry).slice(0,10);
  const V=(c.playbook&&Array.isArray(c.playbook.verdicts))?c.playbook.verdicts:null;
  if(V){
    const off=V.filter(v=>v&&(v.status==='deviation'||v.status==='missing'));
    off.sort((a,b)=>(b.escalate?1:0)-(a.escalate?1:0));
    out.dep=off.slice(0,AP_WHAT_DEPARTURES); out.depMore=Math.max(0,off.length-AP_WHAT_DEPARTURES);
  } else out.depUnread=true;
  const ch=Array.isArray(c.changes)?c.changes.filter(x=>x&&!x.withdrawn):[];
  if(ch.length){
    const ours=ch.filter(x=>x.authorSide!=='counterparty'), theirs=ch.filter(x=>x.authorSide==='counterparty');
    const got=ours.filter(x=>x.status==='accepted').length, lost=ours.filter(x=>x.status==='rejected');
    out.asked={ ours:ours.length, got, lostN:lost.length, lost:lost.map(x=>String((typeof clauseNameShown==='function'?clauseNameShown(x.clauseLabel||''):x.clauseLabel)||'').trim()).filter(Boolean).slice(0,2),
      gave:theirs.filter(x=>x.status==='accepted').length, theirs:theirs.length };
  }
  const bd=(c._brief&&c._brief.data)||(c._briefLite&&c._briefLite.data)||null;
  const ov=String((bd&&bd.overview)||'').replace(/\s+/g,' ').trim();
  /* a brief kept with no summary in it is still kept: said so, never offered again for another call */
  if(bd){ out.briefKept=true; out.brief=ov?ov.split(/(?<=[.!?])\s+/).slice(0,2).join(' '):i18t('apw_brief_empty'); }
  return out;
}
let _apWhatBusy=null;
function apWhatHtml(c){
  if(!c) return '';
  const P=apWhatParts(c);
  const row=(k,h,body)=>body?`<div class="ap-what-r" data-ap-what="${k}"><b>${esc(h)}</b><div>${body}</div></div>`:'';
  const money=P.money?esc(P.ends?i18t('apw_money_ends',{money:P.money,day:P.ends}):P.money):(P.ends?esc(i18t('apw_ends',{day:P.ends})):'');
  const dep=P.depUnread?esc(i18t('apw_dep_unread'))
    :!P.dep.length?esc(i18t('apw_dep_none'))
    :`<ul class="ap-what-dep">${P.dep.map(v=>`<li><span>${esc(v.category||'')}: ${esc(i18t(v.status==='missing'?'apw_dep_missing':'apw_dep_off'))}</span>${v.quote?`<q>${esc(String(v.quote).slice(0,220))}</q>`:''}</li>`).join('')}</ul>${P.depMore?`<small>${esc(i18tn('apw_dep_more',P.depMore,{n:P.depMore}))}</small>`:''}`;
  const A=P.asked;
  const asked=A?esc([A.ours?i18t('apw_asked_ours',{n:A.ours,got:A.got}):'',A.lost.length?i18t('apw_asked_lost',{what:A.lost.join(', ')}):'',A.theirs?i18t('apw_asked_gave',{n:A.theirs,gave:A.gave}):''].filter(Boolean).join(' ')):'';
  const busy=_apWhatBusy===String(c.id);
  /* HIS WORDS IN HIS CARD (the owner picked "Jambo's card", 26 Oct 2026): the
     plain-words reading ran as a paragraph among the facts and was missed. One
     builder dresses it here and on the party's panel; the facts stay plain
     rows under it, so the card is the only one on the panel and carries. */
  const brief=P.briefKept
    ? jamboSayCardHtml({ who:i18t('apw_k_plain'), text:P.brief, attrs:' data-ap-what-say' })
    : jamboSayAskHtml({ attrs:' data-ap-what-say',
        body:`<p>${esc(i18t('apw_brief_none'))}</p>`,
        foot:`<button type="button" class="ui-btn ui-btn-sm" data-ap-what-brief="${esc(c.id)}"${busy?' disabled':''}>${esc(i18t(busy?'apw_brief_busy':'apw_brief_ask'))}</button><small>${esc(i18t('apw_brief_cost'))}</small>` });
  return `<section class="ins-sec ap-what" data-ap-what-for="${esc(c.id)}"><h3>${esc(i18t('apw_h'))}</h3>
    ${brief}${row('money',i18t('apw_k_money'),money)}${row('dep',i18t('apw_k_dep'),dep)}${row('asked',i18t('apw_k_asked'),asked)}${row('nothing',i18t('apw_k_nothing'),esc(i18t('apw_nothing')))}</section>`;
}
/* THE BRIEF'S ONE DOOR (runContractBrief, js/ai.js): this page spends nothing of its own; the press goes through
   the one writer every other brief goes through, and the server's briefAsker lets an approver of THIS contract ask */
async function apWhatBrief(id){
  const c=(typeof getContract==='function')?getContract(id):null; if(!c||_apWhatBusy||typeof runContractBrief!=='function') return;
  _apWhatBusy=String(id); apWhatRepaint(c);
  try{
    const r=await runContractBrief(c,{ quiet:true });
    if(r&&r.error){ if(typeof toast==='function') toast(i18t('apw_brief_err',{msg:r.error}),'err'); }
    else if(r&&typeof toast==='function') toast(i18t('apw_brief_done'),'ok');
  }finally{ _apWhatBusy=null; apWhatRepaint(c); }
}
function apWhatRepaint(c){
  document.querySelectorAll(`[data-ap-what-for="${CSS.escape(String(c.id))}"]`).forEach(el=>{
    const t=document.createElement('div'); t.innerHTML=apWhatHtml(c); const n=t.firstElementChild; if(n) el.replaceWith(n); });
}
if(typeof document!=='undefined'&&!document._apWhatWired){
  document._apWhatWired=true;
  document.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('[data-ap-what-brief]'):null; if(!b) return; e.preventDefault(); Promise.resolve(apWhatBrief(b.getAttribute('data-ap-what-brief'))).catch(err => globalThis.hatiQuiet?.('views/approvalsview:load (1)', err)); });
}
function apLeadHtml(tab, r){
  if(!r) return '';
  const kv=(label,val,cls)=>`<div><dt>${esc(label)}</dt><dd${cls?` class="${cls}"`:''}${val?` title="${esc(val)}"`:''}>${val?esc(val):'—'}</dd></div>`;
  if(tab==='approvals'){
    const waits=r.notAsked?i18t('sa_pg_not_asked'):(r.waitsOn||'');
    return insSecHtml(i18t('ins_ap_sec'),'',`<dl class="ins-kv">${
      kv(i18t('ap_pg_rule'),r.rule&&r.rule!=='—'?r.rule:'')}${
      kv(i18t('ins_ap_waits'),waits)}${
      kv(i18t('ap_pg_asked_by'),r.who||'')}${
      kv(i18t('ap_pg_waiting'),apWaitingText(r.idle),apLate(r)?'late':'')}</dl>${
      r.ruleSub?`<p class="ins-note" style="margin-top:8px">${esc(r.ruleSub)}</p>`:''}`,'ins-lead');
  }
  /* WHAT STANDS BETWEEN THIS READER AND SIGNING, borrowed from the Signing
     tab's own list (signReadiness) — the first three holds, then a count. A
     light record says so rather than guessing (`light`, the list's own rule). */
  if(r.kind==='ready') return insSecHtml(i18t('ins_sg_sec'),'',`<p class="ins-note">${esc(i18t('ap_pg_ready_sign',{who:r.by||r.c.counterparty||''}))}</p>`,'ins-lead');
  let holds=[];
  try{ if(typeof window.signReadinessFor==='function') holds=(window.signReadinessFor(r.c).holds||[]); else if(typeof signReadiness==='function') holds=(signReadiness(r.c,{light:!!r.c._light}).holds||[]); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apLeadHtml', _); holds=[]; }
  const say=h=>String(h.short||h.label||h.title||'').trim();
  const list=holds.map(say).filter(Boolean);
  return insSecHtml(i18t('ins_sg_sec'),'',`<p class="ins-note">${esc(r.n?i18tn('ap_pg_to_settle',r.n,{n:r.n}):i18t('ap_pg_ready_to_sign'))}</p>${
    list.length?`<ul class="ins-log ins-holds">${list.slice(0,3).map(t=>`<li><span class="t" title="${esc(t)}">${esc(t)}</span></li>`).join('')}</ul>${
      list.length>3?`<p class="ins-note">${esc(i18tn('ins_more_asks',list.length-3,{n:list.length-3}))}</p>`:''}`:''}`,'ins-lead');
}
/* MAY THIS READER DECIDE IT FROM HERE — the one reading, borrowed. Only on
   the reader's own rows: a row raised BY them is theirs to watch. */
function apMayDecide(r){
  if(!r||!r.mine||typeof approvalDecidableNow!=='function') return null;
  try{ return approvalDecidableNow(r.c); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apMayDecide', _); return null; }
}
/* Approve or Refuse, then the list is read again — the row leaves the page
   when the decision is made, which is the confirmation (with the act's own
   toast). Nothing is pressed for the reader beyond the act they chose. */
async function apDecide(id, verdict){
  const c=(state.contracts||[]).find(x=>x.id===id); if(!c) return;
  if(typeof approvalDecideAsk!=='function'){ apOpenSigning(id); return; }
  const before=apApprovalRows(), idx=before.findIndex(r=>r.c.id===id);
  let ruleId=null;
  try{ const d=approvalDecidableNow(c); if(d&&d.kind==='rule'){ const nx=approvalState(c).next; ruleId=nx?nx.ruleId:null; } }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apDecide (1)', _);}
  const ok=await approvalDecideAsk(c, verdict);
  if(ok && verdict==='approved' && idx>=0) _apDone.set(id,{ row:before[idx], idx, ruleId, at:new Date().toISOString() });
  if(ok && state.view==='approvals'){
    try{ if(typeof updateSidebarCounts==='function') updateSidebarCounts(); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apDecide (2)', _);}
    renderApprovalsPage();
  }
}
/* Undo goes through the room's own writer (approvalUndo, js/approvals.js). */
async function apUndo(id){
  const d=_apDone.get(id), c=(state.contracts||[]).find(x=>x.id===id);
  if(!d||!c||typeof approvalUndo!=='function') return;
  const ok=await approvalUndo(c, d.ruleId);
  if(ok) _apDone.delete(id);
  if(state.view==='approvals'){
    try{ if(typeof updateSidebarCounts==='function') updateSidebarCounts(); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apUndo', _);}
    renderApprovalsPage();
  }
}
function apMayUndo(r){
  return !!(r&&r.done&&r.done.ruleId!=null&&typeof approvalUndoable==='function'&&approvalUndoable(r.c, r.done.ruleId));
}
function apInsActs(tab, r){
  if(!r) return [];
  /* The buttons are the decision and the Signing tab; under them the three
     doors every list draws (owner, 12 Oct 2026: Document · Negotiation ·
     Workspace, replacing the sub line's "Open contract" link). None filled:
     this page's filled button is its own verb. */
  /* THE APPROVAL'S PANEL DRAWS NO DOORS (round 15 as drawn, owner's "build
     all the gaps", 18 Oct 2026 — the picked drawing over the 12 Oct "two doors
     on every list panel"): the head goes straight into Why it waits; "Open
     Before you sign" is its way to the paper. A signature's panel keeps them. */
  const open=tab==='approvals'?[]:insDoorActs(r.c);
  if(tab==='approvals' && r.done) return [
    ...(apMayUndo(r)?[{ k:'undo', label:i18t('ap_pg_undo'), title:i18t('ap_pg_undo_title'), run:c=>apUndo(c.id) }]:[]),
    { k:'gate', label:i18t('ap_pg_open_signing'), title:i18t('ap_pg_gate_title'), run:c=>apOpenSigning(c.id) },
    ...open,
  ];
  if(tab==='approvals' && apMayDecide(r)){
    /* "Approve for Jonas · Refuse… · Open Before you sign" (round 15): the
       same answers, the button saying whom it is for; drawn in the panel's
       "Your answer" section (inBody), the doors stay in its head */
    const fw=apForWho(r), first=fw?String(fw.name).split(/\s+/)[0]:'';
    return [
      { k:'approve', kind:'accent', inBody:true, label:fw?i18t('jl_ap_approve_for',{who:first}):i18t('ap_pg_approve'), title:i18t('ap_pg_approve_title'), run:c=>apDecide(c.id,'approved') },
      { k:'refuse', inBody:true, label:i18t('jl_ap_refuse'), title:i18t('ap_pg_refuse_title'), run:c=>apDecide(c.id,'refused') },
      { k:'gate', inBody:true, label:i18t('ap_pg_open_signing'), title:i18t('ap_pg_gate_title'), run:c=>apOpenSigning(c.id) },
      ...open,
    ];
  }
  const lead=tab==='approvals'
    ? { k:'gate', kind:'accent', label:r.mine?i18t('ap_pg_open_gate'):i18t('ap_pg_open'), title:i18t('ap_pg_gate_title'), run:c=>apOpenSigning(c.id) }
    : { k:'sign', kind:'accent', label:i18t('ap_pg_open_signing'), title:i18t('ap_pg_sign_title'), run:c=>apOpenSigning(c.id, r.kind==='other'?'road':'sign') };
  /* a colleague's signature while they are away: the door rides Jambo's
     sentence about the rule (apSignRuleHtml), not the head */
  if(tab!=='approvals'&&apSignAway(r)) lead.inBody=true;
  return [lead, ...open];
}
/* A SIGNER WHO IS AWAY (round 15's notes; rule 7b, JAMBO GUIDES THROUGH THE
   RULES): only they can sign — a stand-in answers approvals and reviews,
   never a signature (awayCovers) — so Jambo says the rule and the proper
   step if it cannot wait: another signer named on Before you sign, before
   anyone has signed (signingLocked); his sentence carries that door. */
function apSignAway(r){
  if(!r||r.kind!=='other'||!r.signer||typeof jlAwayOf!=='function') return null;
  const aw=jlAwayOf(r.signer.memberId);
  return aw&&aw.to?aw:null;
}
function apSignRuleHtml(r, acts){
  const aw=apSignAway(r); if(!aw) return '';
  const who=String((r.signer&&r.signer.name)||'').split(/\s+/)[0]||String((r.signer&&r.signer.name)||'');
  let shut=false; try{ shut=(typeof signingLocked==='function')&&!!signingLocked(r.c); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apSignRuleHtml', _); shut=false; }
  const door=(acts||[]).filter(a=>a&&a.inBody&&a.k==='sign');
  return `<section class="ins-sec jl-answer jl-sign-rule" data-jl-sign-rule><h3>${esc(i18t('jl_ap_sign_rule_h'))}</h3><p class="ins-note jl-rec">${
    esc(i18t(shut?'jl_ap_sign_rule_shut':'jl_ap_sign_rule',{who,day:jlDayWord(apDayAfter(aw.to))}))}</p>${
    door.length?`<div class="ins-acts">${door.map(insActBtnHtml).join('')}</div>`:''}</section>`;
}
function apApprovedPillHtml(){
  return `<span class="reg-stg" style="color:var(--st-green-fg)"><i style="background:var(--st-green-dot)"></i>${esc(i18t('ap_pg_approved'))}</span>`;
}
function apDoneLineHtml(){
  return `<p class="ins-need-line is-green" data-ap-done-line><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><use href="#i-check"/></svg><span><b>${esc(i18t('ap_pg_done_line'))}</b></span></p>`;
}
/* The counterparty's initials beside its name, as on every list (regAvatarHtml). */
function apAvHtml(name){ return (typeof window.regAvatarHtml==='function')?window.regAvatarHtml(name||'—'):''; }
/* ═══ ONE WORKLIST (round 15 of the redesign: the owner picked "One worklist",
   17 Oct 2026) ═══════════════════════════════════════════════════════════════
   Approvals and signatures are one list, grouped by who owes the next step —
   "Yours to answer" (an approval asked of you, one you have still to send, a
   signature that is yours, a ready-to-sign signal for somebody here to act
   on), then "Waiting on others" (approvals you raised that wait on their
   approver). The two tabs went with it; a Kind column says which each row is.
   EVERY ROW IS STILL BORROWED (apApprovalRows, apSignatureRows) and the page
   still decides nothing: the verbs are the panel's, as they were per tab.
   The selection keeps the one seat the doors use ('approvals'), so a door
   that opens this page on a row still lands on it. */
/* SIGNATURES THAT WAIT ON A COLLEAGUE (round 15, "One worklist" as drawn:
   "Sara signs", "Jonas signs · back Friday" under Waiting on others): the
   reader's own contracts — owned, or led at the desk — whose approvals are
   done and whose next signer is somebody else on our side. Nothing here
   counts on the door: the door counts what is yours (approvalsDoorCount). */
function apOtherSignRows(){
  const me=(typeof currentUser==='function')?currentUser():null; if(!me) return [];
  const cs=(state.contracts||[]).filter(c=>c&&!c.archived&&!c._codeNamed&&c.status!=='Signed'&&c.status!=='Declined'
    &&!(window.signRouteOf&&signRouteOf(c)==='outside'));
  const mineOwn=c=>{ try{ if(c.owner&&c.owner.id!=null&&String(c.owner.id)===String(me.id)) return true;
    const l=(typeof deskLead==='function')?deskLead(c):null; return !!(l&&l.id!=null&&String(l.id)===String(me.id)); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:mineOwn', _); return false; } };
  const out=[];
  cs.forEach(c=>{
    if(!mineOwn(c)||typeof nextSigner!=='function') return;
    let ns=null; try{ ns=nextSigner(c); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apOtherSignRows (1)', _); ns=null; }
    if(!ns||ns.party==='counterparty'||ns.signed) return;
    if((ns.memberId&&String(ns.memberId)===String(me.id))||(ns.email&&me.email&&String(ns.email).toLowerCase()===String(me.email).toLowerCase())) return;
    let st=null; try{ st=(typeof approvalState==='function')?approvalState(c):null; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apOtherSignRows (2)', _); st=null; }
    if(st&&st.required&&st.next) return;                       /* an approval still waits: its own row says so */
    let n=0; try{ n=(window.signReadinessFor?signReadinessFor(c):signReadiness(c,{ light:!!(c._light&&!c._loaded) })).n||0; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apOtherSignRows (3)', _); n=0; }
    out.push({ c, kind:'other', n, signer:ns, idle:apSignIdle(c, st) });
  });
  return out;
}
/* HOW LONG A SIGNATURE HAS WAITED (round 15 draws "Sara signs · 1 day",
   "4 days"): since the last yes or the last signature on the record, else
   since the last thing the trail holds (the light list carries it as
   _lastAuditAt) — the one reading for every signature row, the reader's own
   too. Nothing on the record at all is said as none (null → "—"), never
   guessed. */
function apSignIdle(c, st0){
  if(!c) return null;
  let st=st0; if(st===undefined){ try{ st=(typeof approvalState==='function')?approvalState(c):null; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apSignIdle', _); st=null; } }
  const at=x=>{ const t=Date.parse(x); return Number.isFinite(t)?t:null; };
  const yes=[...((st&&st.chain)||[]).filter(x=>x&&x.status==='approved'&&x.at).map(x=>x.at),
    ...((c.signatures||[]).filter(x=>x&&x.at).map(x=>x.at))].map(at).filter(t=>t!=null);
  let since=yes.length?Math.max(...yes):null;
  if(since==null){
    const trail=Array.isArray(c.audit)?c.audit:[];
    const last=trail.length?trail[trail.length-1]:null;
    since=at(c._lastAuditAt)??at(last&&last.at);
  }
  return since==null?null:Math.max(0,Math.floor((Date.now()-since)/86400000));
}
function apWorkRows(){
  const live=apApprovalRows(), ap=apRowsShown(live), sg=apSignatureRows();
  const rows=[...ap.map(r=>Object.assign({},r,{ type:'approval' })), ...sg.map(r=>Object.assign({},r,{ type:'signature' }))];
  const yours=rows.filter(r=>r.type==='signature'||r.mine||r.done||(r.own&&r.notAsked));
  const taken=new Set(rows.map(r=>r.c.id));
  const others=[...rows.filter(r=>!yours.includes(r)),
    ...apOtherSignRows().filter(r=>!taken.has(r.c.id)).map(r=>Object.assign({},r,{ type:'signature' }))];
  apSortRows(yours); apSortRows(others);
  return { yours, others, rows:[...yours, ...others], live, sg };
}
/* THE LIST'S SORT (round 15 drew it on the card's head; Part 8 moved it to
   the right end of the list head's chip row): within each group, the longest
   wait first (the drawing's order), or by value, or by reference. Kept
   across a refresh with the rest of the list's spot (apPlace). */
let _apSort='wait';
const AP_SORTS=['wait','value','ref'];
const AP_SORT_WORDS={ wait:'jl_ap_sort_wait', value:'jl_ap_sort_value', ref:'jl_ap_sort_ref' };
function apSortRows(list){
  const k=AP_SORTS.includes(_apSort)?_apSort:'wait';
  const val=r=>{ try{ return (typeof fxHomeValue==='function')?Number(fxHomeValue(r.c))||0:Number(r.c.value)||0; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:val', _); return 0; } };
  const ref=r=>String((window.contractRef?contractRef(r.c):r.c.id)||'');
  const by={ wait:(a,b)=>(Number(b.idle)||0)-(Number(a.idle)||0), value:(a,b)=>val(b)-val(a), ref:(a,b)=>ref(a).localeCompare(ref(b)) }[k];
  if(by) list.sort(by);
  return list;
}
/* ═══ THE LIST HEAD, THE LEGORA WAY (Part 8: the owner picked "The Legora
   way" for every list page, 21 Oct 2026, and answered "tabs only" for this
   page: ONE plain table, no group headings) ═══════════════════════════════
   The page's head is the shared one (js/views/listhead.js): a box to search
   or ask in, the views as tabs, "+ Filter", the sort at the chip row's end,
   and under the list "1–n of n". THE TABS DO WHAT THE GROUP ROWS DID: All ·
   Yours to answer · Waiting on others, each counted from the ONE reading
   (apWorkRows) with every other cut held; under All the rows that wait on
   the reader come first (apWorkRows' own order). The filters are read off
   the rows on the list — Kind, Stream, Whose turn — and one is offered only
   where its values split the rows. The page keeps its spot across a refresh
   (apPlace / apPlacePut, PLACE_PARTS.approvals). */
const AP_VIEWS=[['all','reg_tab_all'],['yours','ap_wl_yours'],['others','ap_wl_others']];
const AP_F_DEF={ kind:'all', stream:'all', turn:'all' };
let _apView='all', _apF=Object.assign({},AP_F_DEF), _apQ='';
/* the list at rest: All, no filter, no words */
function apListAtRest(){
  _apView='all'; _apF=Object.assign({},AP_F_DEF); _apQ='';
  if(typeof lhBoxSet==='function') lhBoxSet('approvals','');
}
/* THE WHOLE LIST, READ ONCE PER TURN: the head's tabs and filters and the
   rows under them read the same answer; a paint of the page reads it fresh */
let _apBookMemo=null;
function apBook(){
  if(!_apBookMemo){ _apBookMemo=apWorkRows(); Promise.resolve().then(()=>{ _apBookMemo=null; }).catch(err => globalThis.hatiQuiet?.('views/approvalsview:apBook', err)); }
  return _apBookMemo;
}
const apKindOf=r=>r&&r.type==='signature'?'signature':'approval';
const apStreamOf=r=>String((r&&r.c&&r.c.folder)||'');
function apStreamName(id){
  const f=(typeof FOLDERS!=='undefined'&&FOLDERS)?FOLDERS[id]:null;
  return (typeof STREAM_SHORT!=='undefined'&&STREAM_SHORT&&STREAM_SHORT[id])||(f&&f.name)||String(id||'—');
}
/* the words a row carries on the screen: its reference, the party, the
   agreement, why it waits, whose turn and its kind */
function apRowWords(r){
  const ref=(typeof contractRef==='function')?contractRef(r.c):r.c.id;
  let why=[]; try{ why=apWhyLines(r); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apRowWords', _); why=[]; }
  return [ref, r.c.id, r.c.counterparty, r.c.name, ...why, apTurnText(r), i18t(apKindOf(r)==='signature'?'ap_wl_kind_sig':'ap_wl_kind_appr')]
    .filter(Boolean).join(' ').toLowerCase();
}
/* WHOSE TURN AS A CODE — the filter's value, kept across a refresh: never the
   translated, day-dependent words apTurnText says ("You", "Anna signs · back
   Friday"), which a language switch or the next day would stop matching (the
   language rule). One branch per branch of apTurnText, so the rows it groups
   are the rows its words group. */
function apTurnKey(r){
  if(!r) return '';
  const idOf=(id,name)=>String(id!=null&&id!==''?id:(name||''));
  if(r.type==='signature'){
    if(r.kind==='other'){ const s=r.signer||{}; return 'signs:'+idOf(s.memberId, s.name); }
    return r.kind==='sign'?'you-sign':'you';
  }
  if(r.done) return 'approved';
  if(r.mine){ const fw=typeof apForWho==='function'?apForWho(r):null; return fw?'you-for:'+idOf(fw.id, fw.name):'you'; }
  if(r.notAsked) return 'you-send';
  let a=null; try{ a=r.st&&r.st.next&&r.st.next.approver; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apTurnKey', _); a=null; }
  if(a&&a.kind==='member') return 'waits:m:'+idOf(a.id, a.name);
  if(a&&a.role) return 'waits:r:'+String(a.role);
  return 'waits:'+String(r.waitsOn||'');
}
/* ONE READING OF WHAT THE LIST SHOWS: the whole list (W), and a pass that
   cuts it by a view, the filters and the words — every tab's number and
   every filter's count is this pass with one part swapped */
function apListNow(){
  const W=apBook();
  const yours=new Set(W.yours);
  /* Whose turn is matched by its CODE (apTurnKey); its words are the label only */
  const turnWords=new Map();
  const meta=new Map(W.rows.map(r=>{ const turn=apTurnKey(r); if(!turnWords.has(turn)) turnWords.set(turn, apTurnText(r));
    return [r,{ kind:apKindOf(r), stream:apStreamOf(r), turn, words:null }]; }));
  const hit=(r,q)=>{ const w=String(q||'').trim().toLowerCase(); if(!w) return true;
    const m=meta.get(r); if(m.words==null) m.words=apRowWords(r);
    return w.split(/\s+/).every(t=>m.words.includes(t)); };
  const pass=(r,o)=>{ const f=o.f||AP_F_DEF, m=meta.get(r);
    if(o.view==='yours'&&!yours.has(r)) return false;
    if(o.view==='others'&&yours.has(r)) return false;
    for(const k of Object.keys(AP_F_DEF)) if(f[k]!=='all'&&m[k]!==f[k]) return false;
    return hit(r,o.q); };
  const now={ view:_apView, f:_apF, q:_apQ };
  return { W, meta, turnWords, pass, now, rows:W.rows.filter(r=>pass(r,now)) };
}
/* THE TABS: the rows each press shows, every other cut held. All carries
   what the card's head used to say: what the list holds, and that a wait
   turns late after seven days. */
function apTabs(L0){
  const L=L0||apListNow();
  const late=i18tn('jl_ap_late_after',AP_LATE_DAYS,{n:AP_LATE_DAYS});
  return AP_VIEWS.map(([k,key])=>({ k, label:i18t(key), keep:k==='all',
    n:L.W.rows.filter(r=>L.pass(r,Object.assign({},L.now,{ view:k }))).length,
    title:k==='all'?`${i18t('ap_wl_title')} \u00b7 ${late}`:'' }));
}
/* THE FILTERS, read off the rows the list holds with every other cut held:
   a value that leaves nothing is not offered, and a filter whose rows all
   carry one value (it would narrow nothing) is not offered until chosen */
function apFilters(L0){
  const L=L0||apListNow();
  const label={ kind:i18t('ap_wl_kind'), stream:i18t('reg_chip_stream'), turn:i18t('ap_wl_turn') };
  const word={ kind:v=>i18t(v==='signature'?'ap_wl_kind_sig':'ap_wl_kind_appr'), stream:apStreamName, turn:v=>L.turnWords.get(v)||v };
  return Object.keys(AP_F_DEF).map(k=>{
    const rest=L.W.rows.filter(r=>L.pass(r,Object.assign({},L.now,{ f:Object.assign({},L.now.f,{ [k]:'all' }) })));
    const n=new Map(); rest.forEach(r=>{ const v=L.meta.get(r)[k]; if(v) n.set(v,(n.get(v)||0)+1); });
    const cur=_apF[k], applied=cur!=='all';
    /* a chosen value the list no longer holds keeps its own words on its chip */
    if(applied&&!n.has(cur)) n.set(cur,0);
    const opts=(!applied&&n.size<2)?[]:[...n].map(([v,c])=>[v,word[k](v),c]);
    return { k, label:label[k], cur, def:'all', opts };
  });
}
function apSortHtml(){
  const sortOpts=AP_SORTS.map(k=>`<option value="${k}"${(_apSort===k)?' selected':''}>${esc(i18t(AP_SORT_WORDS[k]))}</option>`).join('');
  return (typeof regSortIconHtml==='function')?regSortIconHtml(sortOpts,'ap-sort'):'';
}
/* the page's spec for the shared head, registered at its own render time */
function apHeadRegister(){
  if(typeof lhRegister!=='function') return null;
  const keep=()=>{ if(typeof placeSave==='function') placeSave(); };
  return lhRegister('approvals',{
    noun:'approvals',
    total:()=>apBook().rows.length,
    q:()=>_apQ,
    setQuery:w=>{ _apQ=String(w==null?'':w); apPaintList(); keep(); },
    boxId:'ap-q',
    tabAttr:'data-ap-view',
    tabsLabel:i18t('ap_wl_title'),
    tabs:()=>apTabs(),
    tabNow:()=>_apView,
    tab:k=>{ _apView=AP_VIEWS.some(v=>v[0]===k)?k:'all'; renderApprovalsPage(); keep(); },
    filters:()=>apFilters(),
    apply:patch=>{ Object.keys(patch||{}).forEach(k=>{ if(k in AP_F_DEF) _apF[k]=String(patch[k]==null?'all':patch[k])||'all'; }); renderApprovalsPage(); keep(); },
    right:()=>apSortHtml(),
  });
}
/* A REFRESH LANDS AT THE SAME SPOT (the owner's rule; PLACE_PARTS.approvals):
   the tab, the filters, the words and the sort. The chosen row stays per
   sitting, as before (two people's screens never open on one contract). */
function apPlace(){ return { view:_apView, f:Object.assign({},_apF), q:_apQ, sort:_apSort }; }
function apPlacePut(p){
  if(!p||typeof p!=='object') return;
  _apView=AP_VIEWS.some(v=>v[0]===p.view)?p.view:'all';
  _apF=Object.assign({},AP_F_DEF);
  if(p.f&&typeof p.f==='object') Object.keys(AP_F_DEF).forEach(k=>{ if(p.f[k]!=null&&p.f[k]!=='') _apF[k]=String(p.f[k]); });
  _apQ=p.q?String(p.q):'';
  _apSort=AP_SORTS.includes(p.sort)?p.sort:'wait';
}
/* LAND ON IT: a door that names one row (the directory's "waiting on",
   Home's sign door, Settings' stand-in) arrives on it drawn — a tab, a
   filter or words that would hide it are put back at rest first; a row the
   list does not hold changes nothing */
function apShowRow(id){
  const q=String(id==null?'':id); if(!q) return false;
  let L=null; try{ L=apListNow(); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apShowRow', _); return false; }
  if(!L.W.rows.some(r=>String(r.c.id)===q)||L.rows.some(r=>String(r.c.id)===q)) return false;
  apListAtRest();
  return true;
}
/* the seat a row's panel is drawn for: an approval's or a signature's */
function apRowTab(r){ return r&&r.type==='signature'?'signatures':'approvals'; }
/* WHY IT WAITS — the rule, or what stands before the signature */
/* WHY IT WAITS, IN TWO LINES (round 15 as drawn): "Jonas's yes before
   signing / Erik's contracts need it", "Over SEK 2 M / Sara approves",
   "Ready to sign / nothing in the way", "Erik approved 14 Oct / ready to sign" */
function apWhyLines(r){
  if(r.type==='signature'){
    if(r.kind==='ready') return [i18t('ap_pg_ready_sign',{who:r.by||r.c.counterparty||''}), ''];
    let st=null; try{ st=(typeof approvalState==='function')?approvalState(r.c):null; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apWhyLines (1)', _); st=null; }
    const yes=((st&&st.chain)||[]).filter(x=>x&&x.status==='approved'&&x.at).sort((a,b)=>String(a.at).localeCompare(String(b.at))).pop();
    const ready=r.n?i18tn('jl_ap_settle',r.n,{n:r.n}):i18t('jl_ap_ready');
    if(yes&&yes.by) return [i18t('jl_ap_approved_on',{who:String(yes.by).split(/\s+/)[0],day:(typeof regDotDate==='function'?regDotDate(String(yes.at).slice(0,10)):String(yes.at).slice(0,10))}), r.n?ready:i18t('jl_ap_ready_l2')];
    return [r.n?ready:i18t('jl_ap_ready_l1'), r.n?'':i18t('jl_ap_nothing')];
  }
  if(r.ruleSub){
    const whose=(typeof contractOwnerName==='function')?(contractOwnerName(r.c)||''):'';
    return [r.rule, whose?i18t('jl_ap_whose',{who:String(whose).split(/\s+/)[0]}):r.ruleSub];
  }
  /* A VALUE RULE ASKED ONLY BECAUSE A RATE IS MISSING SAYS SO (user testing, 2 Dec 2026: "an approval was asked under
     Value ≥ SEK 5M, but this contract is KES 3.5M"): with no rate on file the value cannot be compared, and the rule asks
     to be safe (W2-1); the second line names that, so the approver knows the figure was never measured */
  try{ const h=(typeof fxHome==='function')?fxHome(r.c):null;
    if(h&&h.missing&&/\d/.test(String(r.rule||''))&&!r.ruleSub) return [r.rule, i18t('ap_rule_norate',{ cur:h.code, home:(typeof fxHomeCode==='function'?fxHomeCode():'') })]; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apWhyLines (2)', _);}
  return [r.rule, !r.waitsOn?'':apApproverMe(r)?i18t('jl_ap_you_approve'):i18t('jl_ap_approves',{who:apWaitsShort(r)})];
}
/* WHO IT WAITS ON, AS THE LIST SAYS IT (round 15: "Sara approves", Whose turn
   "Sara" — the first name, as "Sara signs"): a named colleague by their first
   name, a role ("an admin", "the legal approver") whole */
/* THE READER IS "YOU" WHEREVER THE PAGE NAMES THEM (round 15: Whose turn
   "You", Lead "You"): the next step's named approver, or a named approval's,
   is the person reading — never said in the third person */
function apApproverMe(r){
  const me=(typeof currentUser==='function')?currentUser():null; if(!me||!r) return false;
  try{ const a=r.st&&r.st.next&&r.st.next.approver; if(a&&a.kind==='member'&&a.id!=null&&String(a.id)===String(me.id)) return true; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apApproverMe (1)', _);}
  try{ if(r.ruleSub){ const sa=apSaWaiting(r.c); const id=sa&&sa.req&&sa.req.approverId; if(id&&String(id)===String(me.id)) return true; } }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apApproverMe (2)', _);}
  return false;
}
function apWaitsShort(r){
  const w=String((r&&r.waitsOn)||'');
  let member=false; try{ const nx=r&&r.st&&r.st.next; member=!!(nx&&nx.approver&&nx.approver.kind==='member'); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apWaitsShort', _); member=false; }
  return member?(w.split(/\s+/)[0]||w):w;
}
function apWhyHtml(r){
  const [a,b]=apWhyLines(r);
  return `<span class="ap-name" title="${esc(a)}">${esc(a)}</span>${b?`<span class="ap-sub" title="${esc(b)}">${esc(b)}</span>`:''}`;
}
/* WHOM THE READER ANSWERS FOR (round 15: "You · for Jonas", "Approve for
   Jonas"): the colleague they stand in for on this approval today — the
   rule's named member, or a named approval's approver or backup — or null
   where they answer as themself. When You're Away's own readings. */
function apForWho(r){
  if(!r||r.type!=='approval'||!r.mine||r.done) return null;
  const me=(typeof currentUser==='function')?currentUser():null; if(!me) return null;
  let d=null; try{ d=(typeof approvalDecidableNow==='function')?approvalDecidableNow(r.c):null; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apForWho (1)', _); d=null; }
  if(!d) return null;
  try{
    if(d.kind==='rule') return (typeof approverForOf==='function')?approverForOf(d.step.approver, me):null;
    const req=d.row&&d.row.req;
    if(req&&typeof saMayDecide==='function'&&saMayDecide(req, me)==='deputy'&&typeof awayForOf==='function')
      return awayForOf(me, req.approverId)||awayForOf(me, req.backupId);
  }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apForWho (2)', _);}
  return null;
}
/* WHOSE TURN — you, or who the approval waits on */
function apTurnText(r){
  if(r.type==='signature'){
    if(r.kind==='other'){ const nm=String((r.signer&&r.signer.name)||'').split(/\s+/)[0]||'\u2014';
      const aw=(typeof jlAwayOf==='function'&&r.signer)?jlAwayOf(r.signer.memberId):null;
      return i18t('jl_ap_signs',{who:nm})+(aw&&aw.to?' \u00b7 '+i18t('jl_ap_back',{day:jlDayWord(apDayAfter(aw.to))}):''); }
    return i18t(r.kind==='sign'?'ap_wl_you_sign':'ap_wl_you');
  }
  if(r.done) return i18t('ap_pg_approved');
  if(r.mine){ const fw=typeof apForWho==='function'?apForWho(r):null; return fw?i18t('jl_ap_you_for',{who:String(fw.name).split(/\s+/)[0]}):i18t('ap_wl_you'); }
  if(r.notAsked) return i18t('ap_wl_you_send');
  return apWaitsShort(r)||'—';
}
/* back the day after the last day away */
function apDayAfter(iso){ const d=new Date(String(iso).slice(0,10)+'T12:00:00'); if(isNaN(d)) return String(iso||''); d.setDate(d.getDate()+1);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
/* the turn as drawn: "You" and a small "for Jonas" beside it */
function apTurnHtml(r){
  const t=apTurnText(r);
  const fw=r.type==='approval'&&r.mine&&!r.done?apForWho(r):null;
  if(!fw) return esc(t);
  return `${esc(i18t('ap_wl_you'))} <span class="ap-for" title="${esc(t)}">${typeof icon==='function'?icon('user','ap-for-ic'):''}${esc(i18t('jl_for',{who:String(fw.name).split(/\s+/)[0]}))}</span>`;
}
/* which of Kind · Why it waits · Whose turn say the same in every row on screen (two rows or more) */
function apSameCols(rows){
  const L=rows||[];
  if(L.length<2) return { kind:false, why:false, turn:false };
  const one=f=>new Set(L.map(f)).size===1;
  return { kind:one(r=>r.type), why:one(r=>apWhyLines(r).join(' \u00b7 ')), turn:one(r=>apTurnText(r)) };
}
/* the one line above the table that says, once, what every row shares: "All 16 wait on you. Each: an
   approval · Value ≥ KES 5M · an Admin approves." Nothing is drawn when no column stepped out. */
function apSameLineHtml(rows, same){
  const L=rows||[], r=L[0];
  if(!r||!(same.kind||same.why||same.turn)) return '';
  const lead=same.turn?(L.every(x=>x.mine&&!x.done)?i18t('ap_same_you',{n:L.length}):i18t('ap_same_turn',{n:L.length,turn:apTurnText(r)})):i18t('ap_same_all',{n:L.length});
  const each=[same.kind?i18t(r.type==='signature'?'ap_wl_kind_sig':'ap_wl_kind_appr'):'',same.why?apWhyLines(r).filter(Boolean).join(' \u00b7 '):''].filter(Boolean).join(' \u00b7 ');
  return `<div class="ap-same" data-ap-same><b>${esc(lead)}</b>${each?` ${esc(i18t('ap_same_each',{what:each}))}`:''}</div>`;
}
function apKindHtml(r){
  return `<span class="ap-kind${r.type==='signature'?' is-sig':''}">${esc(i18t(r.type==='signature'?'ap_wl_kind_sig':'ap_wl_kind_appr'))}</span>`;
}
function apInsPaint(rows){
  const tb=document.querySelector('.ap-table tbody');
  const seat='approvals';
  const idOf=tr=>tr.getAttribute('data-ap-row');
  const id=insPick(seat, tb?[...tb.querySelectorAll('[data-ap-row]')].map(idOf):[]);
  if(tb) insMarkRow(tb,'[data-ap-row]',idOf,id);
  /* words typed in the head's box redraw the rows only (the page's panel
     stands): a panel already painted on the chosen row is left as it is,
     his conversation too; a page drawn afresh brings a fresh panel */
  const host=document.getElementById('ins-panel');
  const same=!!(host&&host._ins&&(host.getAttribute('data-ins-id')||'')===String(id||''));
  const paint=pid=>{
    const r=rows.find(x=>apnKeyOf(x)===pid)||null;
    if(r&&(r.type==='departure'||r.type==='stdchange')) return apnPilePanel(r);
    const tab=apRowTab(r);
    /* THE CHECKLIST LEAVES OUT WHAT THIS PANEL ALREADY SAYS (27 Sep 2026):
       on a signature's panel the lead section is "what stands before signing",
       so a "Your signature" row above it would print it twice. AND ON AN
       APPROVAL'S (owner's yes, 18 Oct 2026, round 15's open question): the
       amber "Your approval is asked for." line went — the list's first group,
       "Yours to answer", and the panel's Approve button already say it. */
    const done=!!(r&&r.done);
    const skip=tab==='signatures'?['sign']:['approval'];
    const acts=apInsActs(tab,r);
    const fw=r?apForWho(r):null;
    /* JAMBO'S PANEL (round 15, "One worklist" as drawn): "Approval" or
       "Signature", the stand-in's "for Jonas" beside the party, the facts as
       rows and "Your answer"; anything else owed is the Needs you section */
    /* P-30: every approval row's panel is the new one — Mine, Waiting on others and Done alike */
    const nl=typeof newLookOn==='function'&&newLookOn()&&r&&r.type==='approval';
    insPaintPanel({ seat, c:r?r.c:null, acts:nl?[]:acts, lead:nl?apnLeadHtml(r,acts):apLeadJlHtml(tab,r,acts), moveSuffix:false,
      statusBeside:true,
      statusHtml:nl?null:done?apApprovedPillHtml():fw?apForPillHtml(fw):null,
      needsHtml:!r||nl?null:done?apDoneLineHtml():null,
      needsSkip:skip,
      order:nl?['lead']:['lead','reads'],
      /* BEFORE YOU DECIDE, AS DRAWN (round 5): no head of facts (the lead names it), its tab and the Dossier's beside it,
         the row's own three links above the box (open the clause · history · ask the asker), the box about this contract */
      /* AS DRAWN (P-30): no second tab (the links' "open the paper" is the way onto the paper), the drawn links
         (open the paper · history · approval rules) and the box's own words */
      noHead:nl, noNeeds:nl, jlTabWord:nl?i18t('apn_p_tab'):'', jlTab2:null,
      jlLinks:nl?apnLinksHtml(r):'', jlPh:i18t('jl_ph_list'),
      empty:i18t('ap_wl_none'),
      jlWord:i18t(tab==='signatures'?'jl_w_signature':'jl_w_approval'),
      jlHome:i18t('nav_approvals'),
      jlSay:()=>apSay(rows) });
  };
  if(!same) paint(id);
  if(tb) insListWire(tb,{ rowSel:'[data-ap-row]', idOf,
    onSelect:pid=>{ insSelect(seat,pid); insMarkRow(tb,'[data-ap-row]',idOf,pid); paint(pid); },
    /* a departure's second press opens the paper where it departs, as its "See it in the paper ›" (owner, 23 Nov 2026) */
    onOpen:pid=>(/^dep:/.test(String(pid))?apnPeekOpen(pid):/^std:/.test(String(pid))?apnPileOpen(pid):apOpenSigning(pid)) });
}
/* BEFORE YOU DECIDE, AS DRAWN (the new look): one sentence, what the paper says in rows (each with where it was read),
   Jambo's remark and what happens after — every word a reading this page already makes, no call; the acts are the panel's own */
/* THE CHOSEN APPROVAL'S PANEL, P-30 (owner's pick 20 Nov 2026): NO CARDS AND NO MONEY — the status badge; the name,
   the other side, the reference and the rule; the acts (Approve black + Decline on Mine; Remind <name> on Waiting on
   others; Undo + Before you sign on Done); the steps drawn larger with their words; what you are approving (what you
   approved, on Done) in the paper's words with §; a timeline. Jambo's box and its links stay at the foot. Every word a
   reading this page already makes; nothing is spent. */
function apnRemindReq(c){
  try{ const rows=typeof signApprovalRows==='function'?signApprovalRows(c):[]; const x=rows.find(y=>y&&y.status==='pending'&&y.req); return x?x.req:null; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnRemindReq', _); return null; }
}
/* THE RULE STEP THAT WAITS, when a company rule (not one named person) asked for the yes: its rule id where the reader may
   remind its approver (may act, is not an approver of it) — or, with `any`, whoever reads */
/* Does the waiting rule step stand on a private stream that names nobody who may approve it (Deep Check R2-10)? The
   one reading, approvalPrivateNobody (js/approvals.js). */
function apnPrivateNobody(r){
  const nx=r&&r.st&&r.st.next; if(!nx||nx.sa||!nx.ruleId||r.done) return false;
  return typeof approvalPrivateNobody==='function'&&approvalPrivateNobody(r.c, nx.approver);
}
function apnRuleStepOf(r, any){
  try{
    const nx=r&&r.st&&r.st.next; if(!nx||nx.sa||!nx.ruleId||r.done||r.mine) return '';
    if(any) return String(nx.ruleId);
    const me=(typeof currentUser==='function'&&currentUser())||null;
    if(!me||(typeof mayActOn==='function'&&!mayActOn(r.c, me))) return '';
    if(typeof userCanApprove==='function'&&userCanApprove(nx.approver, me)) return '';
    return String(nx.ruleId);
  }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnRuleStepOf', _); return ''; }
}
/* the press: the room's own writer sends it (ruleStepRemind, js/approvals.js — the page itself writes nothing); the
   panel is drawn again with the server's record */
async function apnRuleRemind(id, b){
  const c=typeof getContract==='function'?getContract(id):null; if(!c||typeof ruleStepRemind!=='function') return;
  const r=(apWorkRows().rows||[]).find(x=>x.c&&x.c.id===id), who=String((r&&apnApproverOf(r))||'').split(/\s+/)[0]||i18t('sa_admins');
  if(b) b.disabled=true;
  try{ await ruleStepRemind(c, who); } finally{ if(b) b.disabled=false; }
  if(state.view==='approvals'){ const host=document.getElementById('ins-panel'); if(host) host._ins=null; renderApprovalsPage(); }
}
/* a day said short, as drawn ("8 Jul"; the year only when it is not this one; "today" for today) */
function apnShortDay(iso){
  const t=Date.parse(String(iso||'')); if(!isFinite(t)) return '';
  const d=new Date(t), now=new Date();
  if(d.toDateString()===now.toDateString()) return i18t('home_today');
  const loc=(typeof langLocale==='function')?langLocale():'en-GB';
  try{ return d.toLocaleDateString(loc, Object.assign({ day:'numeric', month:'short' }, d.getFullYear()!==now.getFullYear()?{ year:'numeric' }:{})); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnShortDay', _); return String(iso).slice(0,10); }
}
/* when it was asked: the ask's own day, else the days it has waited counted back */
function apnAskedDay(r){
  if(r&&r.askedAt) return apnShortDay(r.askedAt);
  if(r&&r.idle!=null) return apnShortDay(new Date(Date.now()-Number(r.idle)*864e5).toISOString());
  return '';
}
/* when it was decided: "just now" inside the hour, else the day */
function apnDecidedDay(r){
  const iso=r.type==='receipt'?r.c.signedAt:(r.done&&(r.done.at||r.done.when))||'';
  const t=Date.parse(String(iso||'')); if(!isFinite(t)) return '';
  return Date.now()-t<36e5?i18t('apn_just_now'):apnShortDay(iso);
}
/* the reason the reader gave with their yes, read off the one ask record (c.asks: the latest yes) */
function apnYesWhy(c){
  const L=(c&&Array.isArray(c.asks)?c.asks:[]).filter(a=>a&&a.state==='yes'&&a.answeredAt).sort((a,b)=>String(b.answeredAt).localeCompare(String(a.answeredAt)));
  return L.length&&L[0].why?String(L[0].why):'';
}
/* where the approval rests: the departure the quote is from; else how many depart; else every position met; else unchecked
   ("0 off our standard" is never good news before the paper is checked — P-30's check) */
function apnRestsOf(c, q){
  const deps=apnDepartures(c), verd=(c.playbook&&Array.isArray(c.playbook.verdicts))?c.playbook.verdicts:[];
  if(q&&q.why) return q.why;
  if(deps.length) return i18tn('apn5_deps',deps.length,{ n:deps.length });
  if(verd.length) return i18t('apn5_all_met');
  return i18t('apn5_unchecked');
}
/* the panel's three steps, larger, with their words under them: "Amina asked · You decide · Signing" */
function apnStepsBigHtml(r){
  const who=apnApproverOf(r), me=(typeof currentUser==='function'&&currentUser())||{};
  const you=!!(me.name&&String(who).trim()===String(me.name).trim());
  const first=String(who||'').split(/\s+/)[0], asker=String(r.who||'').split(/\s+/)[0];
  const mid=r.done?(you||!first?i18t('apn_step_you_approved'):i18t('apn_tl_approved',{ who:first }))
    :(you?i18t('apn_step_you_decide'):first?i18t('apn_step_decides',{ who:first }):i18t('apn_step_approver'));
  const W=[asker?i18t('apn_tl_asked_by',{ who:asker }):i18t('apn_step_asked'), mid, i18t('apn_step_sign')];
  return apnStepsHtml(r, true, W);
}
/* THE CHOSEN APPROVAL'S PANEL, AS DRAWN (P-30, the Legora + Stripe way; rebuilt 21 Nov 2026 to the drawing): no cards,
   no money — the status badge; the name; the other side · reference · rule “…”; the acts on one line (Approve black +
   Decline on Mine; Remind <name> on Waiting on others; Undo + Before you sign on Done); Steps drawn larger with their
   words; what you are approving (what you approved, on Done) in the paper's words, its § and where it rests; a timeline
   with a dot a step. Sections split by one hairline; Jambo's box and its links stay at the foot. Nothing is spent. */
function apnLeadFiveHtml(r, rule){
  const c=r.c, id=esc(c.id), st=apnStatusOf(r);
  const ref=typeof contractRef==='function'?contractRef(c):c.id;
  const q=apnQuoteShown(c);
  const rests=apnRestsOf(c, q);
  /* the acts by tab: only who may decide is offered Approve (P-30's check: Waiting on others offered it) */
  let acts='';
  const btn=(cls,label,attr,title)=>`<button type="button" class="ui-btn apn5-b${cls}"${title?` title="${esc(title)}"`:''} ${attr}>${esc(label)}</button>`;
  if(r.done){
    acts=(apMayUndo(r)?btn('',i18t('ap_pg_undo'),`data-apn-act="undo" data-id="${id}"`,i18t('ap_pg_undo_title')):'')
      +btn(' is-k',i18t('pd_face_w_signing'),`data-apn-act="gate" data-id="${id}"`,i18t('ap_pg_open_signing'));
  } else if(apMayDecide(r)){
    const fw=apForWho(r), f1=fw?String(fw.name).split(/\s+/)[0]:'';
    acts=btn(' is-k',fw?i18t('jl_ap_approve_for',{ who:f1 }):i18t('ap_pg_approve'),`data-apn-act="approve" data-id="${id}"`)
      +btn('',i18t('apn_decline'),`data-apn-act="refuse" data-id="${id}"`,i18t('ap_pg_refuse_title'));
  } else {
    const req=apnRemindReq(c), rs=req?null:apnRuleStepOf(r);
    if(req) acts=btn('',i18t('apn_remind',{ who:String(req.approverName||'').split(/\s+/)[0]||i18t('sa_admins') }),`data-apn-act="remind" data-id="${id}" data-req="${esc(req.id)}"`);
    /* A RULE'S APPROVER IS REMINDED TOO (owner, 21 Nov 2026): one email, once a day, sent and recorded by the server
       (POST /api/contracts/:id/rule-remind); offered to whoever may act and is not the approver */
    else if(rs&&!apnPrivateNobody(r)){ const f=String(apnApproverOf(r)||'').split(/\s+/)[0]||i18t('sa_admins');
      acts=btn('',i18t('apn_remind',{ who:f }),`data-apn-act="ruleremind" data-id="${id}"`,i18t('apn_remind_t',{ who:f })); }
  }
  /* the timeline: who asked and when, where it waits and for how long (or the yes and its reason), signing next */
  const who=apnApproverOf(r), me=(typeof currentUser==='function'&&currentUser())||{};
  const you=!!(me.name&&String(who).trim()===String(me.name).trim());
  const tl=[];
  tl.push({ tone:'accent', t:r.who?i18t('apn_tl_asked_for',{ who:String(r.who).split(/\s+/)[0] }):i18t('apn_tl_asked_for_none'), s:apnAskedDay(r) });
  /* SINCE IT WAS ASKED: a value, wording or terms that moved after the question was put is a step of its own (amber),
     read from the question's own stamp (apSinceLook) — never lost from the panel */
  if(!r.done){ let since=''; try{ since=typeof apSinceLook==='function'?apSinceLook(r):''; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnLeadFiveHtml (1)', _); since=''; }
    if(since==='value'||since==='wording'||since==='terms') tl.push({ tone:'amber', t:i18t(AP_SINCE_WORDS[since]), s:'' }); }
  if(r.done){ const why=apnYesWhy(c);
    tl.push({ tone:'green', t:(you||!who?(why?i18t('apn_tl_you_approved_q',{ q:why }):i18t('apn_step_you_approved')):(why?i18t('apn_tl_who_approved_q',{ who, q:why }):i18t('apn_tl_approved',{ who }))), s:apnDecidedDay(r) });
    tl.push({ tone:'', t:i18t('apn_step_sign'), s:i18t('apn_tl_next') });
  } else {
    tl.push({ tone:apLate(r)?'ruby':st.tone, t:you||!who?i18t('apn_tl_waits_you'):i18t('apn_st_with',{ who }), s:r.idle!=null?apWaitingText(r.idle):'' });
    /* A PRIVATE STREAM THAT NAMES NOBODY WHO MAY ANSWER THIS STEP (Deep Check R2-10): the real reason, with its way
       forward, where the step stands — no Remind is offered, nobody it would reach may open the contract */
    if(apnPrivateNobody(r)) tl.push({ tone:'amber', t:i18t('apn_tl_private_nobody'), s:'' });
    /* A LIMIT WITH NO RATE ON FILE ASKS, AND SAYS SO (owner's ruling, 2 Dec 2026), as the Dossier's stop says it */
    try{ const rid0=apnRuleStepOf(r,true), rule=rid0&&typeof approvalRules==='function'?approvalRules().find(x=>x&&String(x.id)===String(rid0)):null;
      const h=rule&&rule.cond&&rule.cond.type==='value'&&typeof fxHome==='function'&&typeof approvalValueView==='function'?fxHome(approvalValueView(c)):null;
      if(h&&h.missing) tl.push({ tone:'amber', t:i18t('pd_rd_no_rate',{ cur:h.code||'' }), s:'' }); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnLeadFiveHtml (2)', _); }
    /* the server's record of a hand reminder on the step that waits now: "Reminded Joseph · 21 Nov" */
    const rid=apnRuleStepOf(r,true), rm=rid?(Array.isArray(c.ruleReminds)?c.ruleReminds:[]).filter(x=>x&&String(x.ruleId)===rid).pop():null;
    if(rm) tl.push({ tone:'steel', t:i18t('apn_tl_reminded',{ who:(Array.isArray(rm.to)&&rm.to.length?rm.to.map(n=>String(n).split(/\s+/)[0]).join(', '):String(rm.step||'')) }), s:apnShortDay(rm.at) });
    tl.push({ tone:'', t:i18t('apn_step_sign'), s:i18t('apn_tl_after_yes') });
  }
  const sec=(h,b)=>`<section class="apn5-sec">${h?`<h4 class="apn5-h">${esc(h)}</h4>`:''}${b}</section>`;
  const sub=[esc(c.counterparty||''), `<span class="apn5-ref">${esc(ref)}</span>`, rule?esc(i18t('apn_rule_q',{ rule })):''].filter(Boolean).join(' · ');
  return `<div class="jl-words apn5" data-apn-panel="${id}">
    ${sec('',`<div class="apn5-tag">${apnBadgeHtml(st)}</div><div class="apn5-t">${esc(c.name||'')}</div><div class="apn5-s">${sub}</div>${acts?`<div class="apn5-acts">${acts}</div>`:''}`)}
    ${sec(i18t('apn_col_steps'), apnStepsBigHtml(r))}
    ${sec(i18t(r.done?'apn5_what_done':'apn5_what'), `${q&&q.quote?`<button type="button" class="apn5-q" data-apn-go="clause" data-id="${id}">“${esc(q.quote)}”</button>`:''}<div class="apn5-qs">${esc([q&&q.sec, rests].filter(Boolean).join(' · '))}</div>`)}
    ${sec(i18t('apn5_timeline'), `<ul class="apn5-tl">${tl.map(x=>`<li class="${x.tone?'is-'+esc(x.tone):'is-next'}"><i aria-hidden="true"></i><span>${esc(x.t)}${x.s?` <small>· ${esc(x.s)}</small>`:''}</span></li>`).join('')}</ul>`)}
  </div>`;
}
/* the approver's word in a sentence: "you" where it is the reader */
function apnApproverHtmlWord(r){
  const nm=apnApproverOf(r), me=(typeof currentUser==='function'&&currentUser())||{};
  return me.name&&String(nm).trim()===String(me.name).trim()?i18t('apn_you_lc'):String(nm||'').split(/\s+/)[0];
}
if(typeof document!=='undefined'&&document.addEventListener&&!document._apnActWired){ document._apnActWired=true;
  document.addEventListener('click',async e=>{ const b=e.target&&e.target.closest?e.target.closest('[data-apn-act]'):null; if(!b) return;
    e.preventDefault(); e.stopPropagation(); const k=b.getAttribute('data-apn-act'), id=b.getAttribute('data-id');
    if(k==='approve') return apDecide(id,'approved');
    if(k==='refuse') return apDecide(id,'refused');
    if(k==='undo') return apUndo(id);
    if(k==='gate') return apOpenSigning(id);
    if(k==='ruleremind') return apnRuleRemind(id, b);
    if(k==='remind'){ const c=typeof getContract==='function'?getContract(id):null; if(!c||typeof signApprovalRemind!=='function') return;
      b.disabled=true; try{ await signApprovalRemind(c, b.getAttribute('data-req')); } finally { b.disabled=false; } }
  }); }
function apnLeadHtml(r, acts){
  const c=r.c, q=apnQuote(c), [rule]=apWhyLines(r);
  /* THE FIVE PARTS (owner, 16 Nov 2026: "These pages still have old Panels"; drawn and built on "Build the legora way"):
     the agreement and who asks as the headline, three numbers (value, days waited, how far off our standards), what the
     paper says as rows that open the clause, what Approve and Decline do; no button (Approve and Decline stay on the row,
     apInsActs) — every word a reading this page already makes */
  if(typeof jamboOverviewHtml==='function') return apnLeadFiveHtml(r, rule);
  const money=!(typeof canViewValues==='function'&&!canViewValues());
  const cp=String(c.counterparty||'').trim();   /* the whole name, never its first word (#16) */
  const row=(k,v,src)=>`<div class="apn-pr"><b>${esc(k)}</b><span>${v}</span><i>${esc(src||'')}</i></div>`;
  /* AS DRAWN: each standard the paper departs from (its own words, its §), the standards' reading with its day, the
     value with the reader's signing cap and whether the asker's covers it — all read off the record, no call */
  const deps=apnDepartures(c).slice(0,2).map(v=>{ let sec=''; try{ const qq=v.quote&&typeof pd2QuoteOf==='function'?pd2QuoteOf(c,[String(v.quote)]):null; sec=qq?qq.sec:''; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnLeadHtml (1)', _); sec=''; }
    return row(String(v.category||i18t('apn_p_std')), esc(String(v.position||v.quote||'')), sec); }).join('');
  const chk=c.playbook&&c.playbook.at?i18t('apn_p_checked',{ d:(typeof regDotDate==='function'?regDotDate(String(c.playbook.at).slice(0,10)):String(c.playbook.at).slice(0,10)) }):'';
  const me=(typeof currentUser==='function'&&currentUser())||{};
  let cap=''; try{ const k=typeof signCapOf==='function'?signCapOf(me):null; if(k&&k.answered&&k.limit!=null) cap=i18t('apn_p_your_cap',{ v:(typeof fmtMoneyShort==='function'?fmtMoneyShort(k.limit):String(k.limit)) }); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnLeadHtml (2)', _); cap=''; }
  const valLine=[typeof fmtMoneyShortOf==='function'?fmtMoneyShortOf(c):String(c.value||''), cap].filter(Boolean).join(' · ');
  const rows=[deps,
    row(i18t('apn_p_std'), typeof stdRowWordsHtml==='function'?stdRowWordsHtml(c):'', chk),
    money?row(i18t('apn_p_value'), esc(valLine), i18t('apn_p_rule')):''].filter(Boolean).join('');
  const lead=esc(i18t(r.who?'apn_p_lead_who':'apn_p_lead',{ name:'\u0001', who:String(r.who||'').split(/\s+/)[0], rule:rule||'' })).replace('\u0001',`<b>${esc(c.name||'')}</b>`);
  return `<div class="apn-panel"><p class="apn-pl">${lead}</p>
    <div class="apn-pcap">${esc(i18t('apn_p_says'))}</div>${rows}
    <div class="apn-pj"><span class="apn-pdot" aria-hidden="true"></span><div><div class="apn-pcap">Jambo</div><p>${esc(i18t('apn_p_jambo',{ cp }))}</p></div></div>
    <div class="apn-pcap">${esc(i18t('apn_p_after_h'))}</div><p class="apn-pafter">${esc(i18t(r.who?'apn_p_after_who':'apn_p_after',{ who:String(r.who||'').split(/\s+/)[0] }))}</p></div>`;
}
/* the chosen approval's three links, as drawn (P-30): each an existing door — the paper at the quoted words, its
   history, the approval rules (an admin's Settings; anyone else hears them from Jambo, as the head's button does) */
function apnLinksHtml(r){
  const id=esc(r.c.id);
  return `<button type="button" class="jb-way" data-apn-go="clause" data-id="${id}">${esc(i18t('apn_l_paper'))}</button>`
    +`<button type="button" class="jb-way" data-apn-go="hist" data-id="${id}">${esc(i18t('apn_l_hist'))}</button>`
    +`<button type="button" class="jb-way" data-apn-go="rules" data-id="${id}">${esc(i18t('apn_l_rules'))}</button>`;
}
function apnGo(go, id){
  if(go==='rules'){ if(typeof isAdmin==='function'&&isAdmin()&&typeof openSettingsAt==='function') openSettingsAt('platform','approvals'); else if(typeof apRulesSay==='function') apRulesSay(); return; }
  const c=typeof getContract==='function'?getContract(id):null; if(!c) return;
  if(go==='hist'){ if(typeof hbStripBring==='function') hbStripBring(id,'hist'); return; }
  if(go==='ask'){ const r=(apWorkRows().rows||[]).find(x=>x.c.id===id); const first=String((r&&r.who)||'').split(/\s+/)[0];
    if(typeof openShareModal==='function') Promise.resolve(openShareModal(c,{ purpose:'colleague', colleagues:r&&r.whoId?[{ id:r.whoId, name:r.who }]:undefined, note:i18t('apn_l_ask_note',{ who:first, name:c.name||'' }) })).catch(err => globalThis.hatiQuiet?.('views/approvalsview:apnGo', err)); return; }
  /* the clause: the paper on Home, then the quoted words found and brought into view (bounded) */
  const q=apnQuote(c); if(typeof roomHomeLand==='function') roomHomeLand(id);
  if(!q||typeof igQuoteGo!=='function') return;
  let n=0; const t=setInterval(()=>{ n++; if(document.querySelector('#ig-paper:not([hidden]) #ig-canvas')){ clearInterval(t); igQuoteGo(String(q.quote).replace(/^…|…$/g,'')); } else if(n>40) clearInterval(t); },100);
}
if(typeof document!=='undefined'&&!document._apnGoWired){ document._apnGoWired=true;
  document.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('[data-apn-go]'):null; if(!b) return; e.preventDefault(); apnGo(b.getAttribute('data-apn-go'),b.getAttribute('data-id')); }); }
/* "for Jonas" — a stand-in's answer says whom it is for (the pill beside the party) */
function apForPillHtml(fw){
  return `<span class="reg-stg ap-for-pill" title="${esc(i18t('jl_for',{who:fw.name}))}">${typeof icon==='function'?icon('user','ap-for-ic'):''}${esc(i18t('jl_for',{who:String(fw.name).split(/\s+/)[0]}))}</span>`;
}
/* THE PAGE IN JAMBO'S WORDS (nothing chosen): counted from the list itself,
   no AI — how many wait and on whom, the late ones, whom the reader stands
   in for. Chips: the first of yours (it chooses that row), Approval rules. */
/* THE FIVE PARTS (owner, 15 Nov 2026, round 1): nothing waiting is said as good news (a tick, "All clear."), and
   the panel never stops there: what was signed most recently, and the rule that holds today, both read off what
   the browser holds (jov5Signed, approvalRules). Something waiting: the count is the headline, the first of yours
   the one black button. The new look only. */
function apSayFive(W){
  const yours=W.yours.length, others=W.others.length, late=W.rows.filter(apLate).length;
  const signed=(typeof jov5Signed==='function')?jov5Signed():[];
  let rules=[]; try{ rules=((typeof approvalRules==='function')?approvalRules():[])||[]; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apSayFive', _); rules=[]; }
  const admin=(typeof isAdmin==='function'&&isAdmin()&&typeof openSettingsAt==='function');
  const rulesRun=()=>{ if(admin) openSettingsAt('platform','approvals'); else apRulesSay(); };
  const recent=signed.slice(0,3).map(x=>jov5ContractRow(x.c, typeof jlDayWord==='function'?jlDayWord(x.day):''));
  const ruleRow=rules.length?{ mark:'shield', t:i18tn('jov5_ap_rules_n',rules.length,{n:rules.length}), s:i18t('jov5_ap_rules_s'), run:rulesRun }
    :{ mark:'shield', tone:'amber', t:i18t('jov5_ap_no_rules'), s:i18t('jov5_ap_no_rules_s'), run:rulesRun };
  const glance=[{ n:yours, l:i18t('jov5_on_you'), warn:yours>0, run:yours?()=>{ _apView='yours'; renderApprovalsPage(); }:null },
    { n:others, l:i18t('jov5_on_others'), run:others?()=>{ _apView='others'; renderApprovalsPage(); }:null },
    { n:signed.length, l:i18t('jov5_signed'), run:signed.length?()=>jov5ShowList(signed.map(x=>x.c.id), i18t('jov5_signed_list')):null }];
  const groups=[];
  if(!W.rows.length){
    if(recent.length) groups.push({ label:i18t('jov5_ap_recent'), rows:recent });
    groups.push({ label:i18t('jov5_ap_rules'), rows:[ruleRow] });
    return { title:i18t('jov5_ap_clear'), sub:i18t('ap_wl_none'), clear:true, glance, groups, src:i18t('jl_src_list') };
  }
  const refOf=r=>(window.contractRef?contractRef(r.c):r.c.id);
  const waitRow=r=>({ mark:apLate(r)?'clock':'file', tone:apLate(r)?'amber':'', t:(r.c&&(r.c.name||r.c.id))||'', s:refOf(r)+(r.c&&r.c.counterparty?' · '+r.c.counterparty:''),
    v:apLate(r)?i18t('jov5_late'):'', need:apLate(r), run:()=>{ if(apShowRow(r.c.id)){ if(typeof insSelect==='function') insSelect('approvals', r.c.id); renderApprovalsPage(); } if(typeof jlLand==='function') jlLand('row', r.c.id); } });
  if(yours) groups.push({ label:i18t('jov5_ap_yours'), rows:W.yours.slice(0,3).map(waitRow) });
  if(others) groups.push({ label:i18t('jov5_ap_others'), rows:W.others.slice(0,2).map(r=>Object.assign(waitRow(r),{ s:apWaitsShort(r)||refOf(r) })) });
  groups.push({ label:i18t('jov5_ap_rules'), rows:[ruleRow] });
  const parts=[yours?i18tn('ap_wl_n_yours',yours,{n:yours}):'', others?i18tn('ap_wl_n_others',others,{n:others}):''].filter(Boolean);
  const first=W.yours[0]||null;
  return { title:i18tn('jl_ap_say',W.rows.length,{n:W.rows.length})+'.', sub:parts.join(i18t('jl_and'))+(late?' · '+i18tn('jl_ap_late',late,{n:late,d:AP_LATE_DAYS}):''),
    glance, groups, actFirst:true, act:first?{ say:i18t('jov5_ap_first_say',{ name:(first.c&&(first.c.name||first.c.id))||'' }), label:i18t('jl_ap_chip_first'), run:()=>waitRow(first).run() }:null,
    src:i18t('jl_src_list') };
}
function apSay(rows){
  const W=apWorkRows();
  const n=W.rows.length;
  const five=(typeof newLookOn==='function'&&newLookOn())?apSayFive(W):null;
  if(five) return Object.assign({ lines:[esc(five.title)] }, five);
  if(!n) return { lines:[esc(i18t('ap_wl_none'))] };
  const parts=[W.yours.length?i18tn('ap_wl_n_yours',W.yours.length,{n:W.yours.length}):'', W.others.length?i18tn('ap_wl_n_others',W.others.length,{n:W.others.length}):''].filter(Boolean);
  const lines=[`<b>${esc(i18tn('jl_ap_say',n,{n}))}</b>${parts.length?esc(': '+parts.join(i18t('jl_and'))):''}.`];
  const late=W.rows.filter(apLate).length;
  if(late) lines.push(esc(i18tn('jl_ap_late',late,{n:late,d:AP_LATE_DAYS})));
  const cov=(typeof state!=='undefined'&&state&&state.away&&Array.isArray(state.away.covering))?state.away.covering:[];
  const today=(typeof todayISO==='function')?todayISO():'';
  cov.filter(x=>x&&(!today||(x.from<=today&&today<=x.to))).forEach(x=>{
    lines.push(esc(i18t('jl_ap_cover',{who:String(x.userName||'').split(/\s+/)[0],day:jlDayWord(x.to)}))); });
  const chips=[];
  const first=W.yours[0]||null;
  if(first) chips.push({ label:i18t('jl_ap_chip_first'), verb:i18t('jov_ask_take_v'), rest:i18t('jov_ask_ap_first_r'), run:()=>{
    /* LAND ON IT: a tab, a filter or words that hide the row are put at rest first */
    if(apShowRow(first.c.id)){ if(typeof insSelect==='function') insSelect('approvals', first.c.id); renderApprovalsPage(); }
    const tb=document.querySelector('.ap-table tbody'); const L=tb&&tb._insList;
    const row=tb&&[...tb.querySelectorAll('[data-ap-row]')].find(x=>x.getAttribute('data-ap-row')===String(first.c.id));
    if(L&&row) L.onSelect(String(first.c.id), row);
    if(typeof jlLand==='function') jlLand('row', first.c.id); } });
  if(typeof isAdmin==='function'&&isAdmin()&&typeof openSettingsAt==='function') chips.push({ label:i18t('jl_ap_chip_rules'), verb:i18t('jov_ask_open_v'), rest:i18t('jov_ask_rules_r'), run:()=>openSettingsAt('platform','approvals') });
  /* THE OVERVIEW'S FACTS (The Legora Way, owner 26 Oct 2026): each a reading this page already makes (apWorkRows,
     apLate, state.away.covering), its link the page's own door; "Decided this month" has no reading and is left out */
  const refOf=r=>(window.contractRef?contractRef(r.c):r.c.id);
  const firstTwo=L=>L.slice(0,2).map(refOf).join(', ')+(L.length>2?' '+i18tn('jov_more',L.length-2,{n:L.length-2}):'');
  const facts=[];
  if(W.yours.length) facts.push({ k:i18t('jov_ap_yours'), v:i18tn('jov_n_then',W.yours.length,{n:W.yours.length,list:firstTwo(W.yours)}), link:first?i18t('jov_ln_take'):'', run:chips[0]&&chips[0].run });
  if(W.others.length){ const who=[...new Set(W.others.map(apWaitsShort).filter(Boolean))].slice(0,3).join(', ');
    facts.push({ k:i18t('jov_ap_others'), v:i18tn('jov_n_then',W.others.length,{n:W.others.length,list:who||firstTwo(W.others)}), link:i18t('jov_ln_show'), run:()=>{ _apView='others'; renderApprovalsPage(); } }); }
  if(late){ const lr=W.rows.filter(apLate)[0];
    facts.push({ k:i18t('jov_ap_late'), v:lr?i18tn('jov_ap_late_v',late,{n:late,d:AP_LATE_DAYS,ref:refOf(lr)}):i18tn('jl_ap_late',late,{n:late,d:AP_LATE_DAYS}), need:true }); }
  cov.filter(x=>x&&(!today||(x.from<=today&&today<=x.to))).forEach(x=>{
    facts.push({ k:i18t('jov_ap_cover'), v:i18t('jl_ap_cover',{who:String(x.userName||'').split(/\s+/)[0],day:jlDayWord(x.to)}) }); });
  return { lines, chips, head:{ html:lines[0] }, facts };
}
/* THE PAGE HEAD AS DRAWN (round 15): the two counts on the title's line, and
   Approval rules at its end — an admin's door to Settings */
function apPaintHead(){
  const W=apWorkRows();
  let facts=[W.yours.length?i18tn('ap_wl_n_yours',W.yours.length,{n:W.yours.length}):'', W.others.length?i18tn('ap_wl_n_others',W.others.length,{n:W.others.length}):''].filter(Boolean).join(' \u00b7 ');
  /* the new look, as drawn: "2 to decide · 1 to sign" */
  if(typeof newLookOn==='function'&&newLookOn()){ const P=apnPiles(); const nd=W.yours.filter(r=>r.type==='approval'&&!r.done).length+P.dep.length+P.std.length, ns=W.yours.filter(r=>r.type==='signature'&&!r.done).length;
    facts=[nd?i18tn('apn_to_decide',nd,{ n:nd }):'', ns?i18tn('apn_to_sign',ns,{ n:ns }):''].filter(Boolean).join(' \u00b7 ')||i18t('apn_nothing'); }
  /* the new look says no facts beside the title (P-30: the chips count); the old look keeps them */
  const f=(typeof newLookOn==='function'&&newLookOn())?null:document.getElementById('page-head-facts'); if(f){ f.setAttribute('data-ap-facts',''); f.textContent=facts||i18t('ap_wl_none'); }
  /* the page's own head first (P-30: at some widths the app's page head holds a second slot of the same id) */
  const a=document.querySelector('#ap-scroll #page-head-acts')||document.getElementById('page-head-acts');
  if(a){
    /* EVERYONE SEES IT (round 15 draws it for an Editor): an admin goes to
       the rules themselves; anyone else hears them from Jambo (apRulesSay) */
    const admin=(typeof isAdmin==='function'&&isAdmin()&&typeof openSettingsAt==='function');
    a.innerHTML=`<button type="button" class="ui-btn ap-rules" data-ap-rules>${esc(i18t('ap_pg_rules'))}</button>`;
    const b=a.querySelector('[data-ap-rules]'); if(b) b.addEventListener('click',()=>{ if(admin) openSettingsAt('platform','approvals'); else apRulesSay(); });
  }
}
/* "APPROVAL RULES" FOR SOMEBODY WHO IS NOT AN ADMIN: the rules are the
   company's and an admin sets them, so Jambo says them where the reader
   looks — each rule and who gives its yes, "you" where it is the reader —
   and his answer carries the rule's own door, Ask an admin (aiRuleDoorHtml,
   rule 7b). Read from the rules the browser already holds (approvalRules);
   nothing is spent, nothing changes. */
function apRulesSay(){
  let rules=[]; try{ rules=((typeof approvalRules==='function')?approvalRules():[])||[]; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apRulesSay', _); rules=[]; }
  rules=rules.slice().sort((x,y)=>(x.order||99)-(y.order||99));
  const me=(typeof currentUser==='function')?currentUser():null;
  const line=r=>{ const ap=r.approver||{};
    if(ap.kind==='member'&&me&&ap.id!=null&&String(ap.id)===String(me.id)) return i18t('jl_ap_why_rule_you',{rule:r.name||''});
    let who=''; try{ who=(typeof approverLabelOf==='function')?approverLabelOf(ap):(ap.name||''); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:line', _); who=ap.name||''; }
    return i18t('jl_ap_why_rule',{rule:r.name||'',who}); };
  const head=rules.length?i18tn('jl_ap_rules_say',rules.length,{n:rules.length}):i18t('jl_ap_rules_none');
  const door=(typeof aiRuleDoorHtml==='function')?aiRuleDoorHtml({ kind:'ask_admin', rule:'approvals' }, i18t('ap_pg_rules')):'';
  const html=`<div>${esc(head)}</div>${rules.length?`<ul class="jl-rules">${rules.map(r=>`<li>${esc(line(r))}</li>`).join('')}</ul>`:''}${door}`;
  if(typeof aiPush!=='function'||typeof renderAIFeed!=='function') return false;
  const here=(typeof jlOnScreen==='function')&&jlOnScreen();
  if(here&&typeof jlToWords==='function') jlToWords();
  aiPush('assistant',{ text:html });
  if(!here&&typeof openAI==='function') openAI(); else renderAIFeed();
  return true;
}
/* THE PAGE (Part 8, the list head the Legora way): the shared head's card
   (renderPageHeader: the name, the counts, Approval rules) with the list head
   as its lower half — the box, the tabs, "+ Filter" and the sort — then the
   list's card and Jambo's panel beside it. ONE PLAIN TABLE (the owner's
   "tabs only"): the group rows went; the tabs say who owes the next step.
   Words typed in the box repaint the list's card alone ({ listOnly:true }),
   so the head, its box and the caret stay where they are. */
function renderApprovalsPage(o){
  const listOnly=!!(o&&o.listOnly);
  if(!listOnly) _apBookMemo=null;
  apHeadRegister();
  let L=apListNow();
  /* a kept Whose turn no row of the book carries any more (answered since,
     or kept as words before it was a code) goes back to rest */
  if(_apF.turn!=='all'&&L.W.rows.length&&!L.turnWords.has(_apF.turn)){ _apF.turn='all'; L=apListNow(); }
  /* the rows on screen: the list cut by its tab, its filters and the words;
     under All the ones that wait on the reader first (apWorkRows' order) */
  const W={ rows:L.rows, all:L.W };
  const money=!(typeof canViewValues==='function'&&!canViewValues());
  /* WHICH SHAPE — asked once, recorded on the page (data-ins) so a width
     that crosses the line repaints it. */
  const INS=(typeof insFits==='function')&&insFits()&&typeof insPaintPanel==='function';
  /* the row as the list language draws it: whose turn as the mark, "party · agreement", and the grey line —
     the reference, the kind where its column stepped out, who asked and how long ago */
  const apMark=r=>(typeof listMarkHtml!=='function')?apAvHtml(r.c.counterparty)
    /* the new look: the SAP way mark (listSapMarkHtml); late is never ruby, it says whose move it still is */
    : (typeof listSapOn==='function'&&listSapOn())?listSapMarkHtml(r.done?'done':r.mine?'you':'them', r.done?'':apTurnText(r))
    : r.done?listMarkHtml('green','done'):apLate(r)?listMarkHtml('ruby','late',i18t('jl_late')):r.mine?listMarkHtml('amber','part',apTurnText(r)):listMarkHtml('steel','wait',apTurnText(r));
  /* ROOM TO SPREAD (owner, 28 Oct 2026): where the list has the room, the reference and who asked are
     columns of their own (SP, listSpread below) and the days stay with Waiting, which already says them */
  let SP=false;
  const identSub=(c,r,sameKind)=>[SP?'':(window.refHtml?refHtml(c):esc(c.id)), r&&sameKind&&r.type==='signature'?esc(i18t('ap_wl_kind_sig')):'', !SP&&r&&r.who?esc(i18t('ap_row_asked_by',{ who:r.who })):'', !SP&&r&&r.idle!=null?esc(Number(r.idle)===0?i18t('home_today'):i18tn('jl_days_ago',Number(r.idle),{n:Number(r.idle)})):''].filter(Boolean).join(' \u00b7 ');
  const ident=(c,r,sameKind)=>{ const sub=identSub(c,r,sameKind);
    return `<td><div class="ap-id">${r?apMark(r):apAvHtml(c.counterparty)}<div><span class="ap-name" title="${esc((c.counterparty||'—')+' · '+(c.name||''))}">${esc(c.counterparty||'—')}<span class="ls-sep"> · </span>${esc(c.name||'')}</span>${sub?`<span class="ap-sub" title="${esc(sub.replace(/<[^>]*>/g,''))}">${sub}</span>`:''}</div></div></td>`; };
  /* the rule, a soft chip, and who decides under it (apWhyLines); a signature's sentence as it was */
  const apRuleHtml=r=>{
    if(r.type==='signature'||typeof listChipHtml!=='function') return apWhyHtml(r);
    const [a,b]=apWhyLines(r);
    return `${a?listChipHtml('steel',a):''}${b?`<span class="ap-sub" title="${esc(b)}">${esc(b)}</span>`:''}`;
  };
  const apWaitHtml=r=>{
    if(r.done) return esc(i18t('ap_pg_approved'));
    if(r.idle==null) return '—';
    const late=apLate(r), t=apWaitingText(r.idle);
    /* as drawn: the days, and "late" on the grey line under them once it is */
    return typeof listWordHtml==='function'?listWordHtml(late?'ruby':'amber', t, late?i18t('ap_row_late'):''):esc(t);
  };
  /* the drawing's room (round 15): Whose turn wide enough for "You · for
     Jonas" and "Jonas signs · back Friday", Waiting for "9 days · late" */
  /* widths measured on the words they hold (18 Oct 2026): "Signature" in its
     pill, "Jonas signs · back Wednesday", "100 days · late" — the party keeps
     the rest, 190px or more at 1366 beside Jambo's panel */
  /* 1366 beside Jambo's panel (check A1 #2): Ref gives the party 4px, and a
     party's name takes a second line rather than be cut */
  /* Value 112 so a sum is never cut (Round 1, 24 Oct 2026); the 24 come out of Why, whose words wrap */
  /* A COLUMN THAT SAYS THE SAME IN EVERY ROW STEPS OUT (Round 2, owner's yes 24 Oct 2026): Kind, Why it
     waits and Whose turn are asked of the rows on screen; where two or more rows all say one thing, the
     column goes and the fact is said once, in one line above the table (apSameLineHtml) */
  /* THE LIST LANGUAGE (owner's yes, 27 Oct 2026: the line above the table may go, "replaced by the rule chip
     on each row"): Why it waits never steps out — each row carries its rule; Kind and Whose turn still step
     out where every row says the same, the kind then said in the row's grey line and the turn by its mark.
     The reference rides the grey line, and Our standards is said in words beside the rule.
     A TRAFFIC LIGHT (owner, 28 Oct 2026): Our standards' three lamps fit the 124 it had (slim lamps, .ls-lamp), so
     the list still stands beside Jambo's panel at 1366 (jambos-list-panel-verify 8). */
  const same=Object.assign({}, apSameCols(W.rows), { why:false });
  /* THE LIST'S COLUMNS, ONE RULE (owner, 28 Oct 2026, listCols): the party and the wait always stand; where
     the room is short Our standards steps aside first, then Kind, Rule, Value, Whose turn; the grey line's
     Ref and Asked by are columns only where there is room for them too; a reader's own widths are kept */
  const DEFS=[{k:'name',t:i18t('reg_col_party')},
    {k:'ref',t:i18t('reg_col_ref'),w:100,spread:1},{k:'asker',t:i18t('ap_col_asked_by'),w:160,spread:1},
    ...(same.kind?[]:[{k:'kind',t:i18t('ap_wl_kind'),w:100,rank:2}]),{k:'rule',t:i18t('ap_col_rule'),w:136,rank:3},
    ...(same.turn?[]:[{k:'turn',t:i18t('ap_wl_turn'),w:188,rank:5}]),{k:'std',t:i18t('reg_col_standards'),w:124,rank:1},
    {k:'wait',t:i18t('ap_pg_waiting'),w:120},...(money?[{k:'value',t:i18t('reg_col_value'),right:true,w:112,rank:4}]:[]),
    ...(INS?[{k:'ok',t:'',w:92,rank:1.5}]:[{k:'acts',t:'',w:220}])];
  /* the new look draws its own columns under the same seat (apnRender): this list's fit is not asked then, or two
     shapes would share one seat's measures */
  const FIT=(typeof listCols==='function'&&!(INS&&typeof newLookOn==='function'&&newLookOn()))?listCols('approvals',DEFS,()=>apPaintList()):{ cols:DEFS.filter(d=>!d.spread), has:k=>DEFS.some(d=>d.k===k&&!d.spread), spread:false };
  SP=FIT.spread;
  const head=FIT.cols;
  const acts=r=>{
    if(r.type==='signature') return `<button type="button" class="ui-btn ui-btn-sm ap-go" data-ap-open="${esc(r.c.id)}" title="${esc(i18t('ap_pg_sign_title'))}">${esc(i18t('ap_pg_open_signing'))}</button>`;
    if(r.done) return `<span class="ap-acts">${apMayUndo(r)?`<button type="button" class="ui-btn ui-btn-sm" data-ap-undo="${esc(r.c.id)}" title="${esc(i18t('ap_pg_undo_title'))}">${esc(i18t('ap_pg_undo'))}</button>`:''}<button type="button" class="ui-btn ui-btn-sm ap-go" data-ap-open="${esc(r.c.id)}" title="${esc(i18t('ap_pg_gate_title'))}">${esc(i18t('ap_pg_open'))}</button></span>`;
    if(apMayDecide(r)) return `<span class="ap-acts"><button type="button" class="ui-btn ui-btn-sm ui-btn-accent" data-ap-approve="${esc(r.c.id)}" title="${esc(i18t('ap_pg_approve_title'))}">${esc(i18t('ap_pg_approve'))}</button><button type="button" class="ui-btn ui-btn-sm" data-ap-refuse="${esc(r.c.id)}" title="${esc(i18t('ap_pg_refuse_title'))}">${esc(i18t('ap_pg_refuse'))}</button><button type="button" class="ui-btn ui-btn-sm ap-go" data-ap-open="${esc(r.c.id)}" title="${esc(i18t('ap_pg_gate_title'))}">${esc(i18t('ap_pg_open'))}</button></span>`;
    return `<button type="button" class="ui-btn ui-btn-sm ap-go" data-ap-open="${esc(r.c.id)}" title="${esc(i18t('ap_pg_gate_title'))}">${esc(r.mine?i18t('ap_pg_open_gate'):i18t('ap_pg_open'))}</button>`;
  };
  const cell={
    ref:r=>`<td class="ap-ref">${window.refHtml?refHtml(r.c):esc(r.c.id)}</td>`,
    asker:r=>`<td class="ap-asker"${r.who?` title="${esc(r.who)}"`:''}>${r.who?esc(r.who):'<span class="quiet">\u2014</span>'}</td>`,
    kind:r=>`<td>${apKindHtml(r)}</td>`,
    rule:r=>`<td class="ap-rule">${apRuleHtml(r)}</td>`,
    turn:r=>`<td class="ap-turn" title="${esc(apTurnText(r))}">${apTurnHtml(r)}</td>`,
    std:r=>`<td class="ap-std">${typeof stdRowWordsHtml==='function'?stdRowWordsHtml(r.c):''}</td>`,
    wait:r=>`<td class="ap-wait${r.done?' done':apLate(r)?' late':''}"${apLate(r)&&!r.done?` title="${esc(i18t('jl_late'))}"`:''}>${apWaitHtml(r)}</td>`,
    value:r=>`<td class="r mono ap-val">${apValueCell(r.c)}</td>`,
    acts:r=>`<td class="r">${acts(r)}</td>`,
    /* APPROVE ON THE ROW (round 10, "The Legora way"): beside the panel, one (its column steps aside after Our
       standards and before Kind where room is short — rank 1.5; the panel's Approve always stands)
       quiet Approve on each row this reader may decide; the chosen row's is
       filled (CSS, .is-sel). Refuse asks a reason, so it stays in the panel. */
    ok:r=>`<td class="r ap-ok-c">${!r.done&&r.type!=='signature'&&apMayDecide(r)?`<button type="button" class="ui-btn ui-btn-sm ap-ok" data-ap-approve="${esc(r.c.id)}" title="${esc(i18t('ap_pg_approve_title'))}">${esc(i18t('ap_pg_approve'))}</button>`:''}</td>`,
  };
  const row=r=>`<tr data-ap-row="${esc(r.c.id)}" data-ap-kind="${r.type}"${INS?' tabindex="-1"':''}>
      ${ident(r.c,r,same.kind)}
      ${head.slice(1).map(h=>cell[h.k](r)).join('')}
    </tr>`;
  const n=W.rows.length, total=W.all.rows.length;
  const table=n
    ? `<table class="ap-table${INS?' ap-ins':''}" data-list-seat="approvals"><colgroup>${head.map(c=>typeof listColTag==='function'?listColTag(c):`<col${c.w?` style="width:${c.w}px"`:''}>`).join('')}</colgroup><thead><tr>${head.map(h=>`<th${h.right?' class="r"':''}>${esc(h.t)}${h.k!=='acts'&&h.k!=='ok'&&typeof listGripHtml==='function'?listGripHtml('approvals',h.k):''}</th>`).join('')}</tr></thead><tbody>${
        W.rows.map(row).join('')}</tbody></table>`
    : `<div class="ap-empty">${esc(i18t(total?'ap_wl_none_match':'ap_wl_none'))}</div>`;
  /* THE FOOT (Part 8): "1–n of n" — every row is drawn, nothing more to show */
  const foot=n&&typeof lhFootHtml==='function'?lhFootHtml('approvals',n,n,0,{ cls:'ap-foot ap-wl-foot' }):'';
  /* THE NEW LOOK, AS DRAWN (round 5): its own head and its own table — the switch's page, the old one untouched */
  /* a list-only ask (the box, a column fitting its room: listCols' repaint) is the rows paint here too — the new look
     draws its own columns, so it never needed the whole page (the flash measure, 13 Nov 2026: Board → Approvals) */
  if(INS&&typeof newLookOn==='function'&&newLookOn()) return apnRender(W, (o&&(o.rows||o.listOnly))?{ rows:true }:null);
  const page=document.querySelector('#content .ap-page[data-ins-page="approvals"]');
  const sec=document.getElementById('ap-scroll');
  if(listOnly&&page&&sec&&page.getAttribute('data-ins')===(INS?'1':'0')){
    sec.innerHTML=`${table}${foot}`;
    apListWire(INS, W);
    return;
  }
  const card=`<section class="ap-card" id="ap-scroll">${table}${foot}</section>`;
  document.getElementById('content').innerHTML=`
  <div class="view-enter sap-page ap-page${INS?' is-ins':''}" data-ins-page="approvals" data-ins="${INS?'1':'0'}">
    ${typeof lhHtml==='function'?lhHtml('approvals',{ frame:'foot' }):''}
    ${INS?`<div class="ap-body is-ins">${card}<aside id="ins-panel" class="ins-panel" aria-label="${esc(i18t('ins_panel_label'))}"></aside></div>`:card}
  </div>`;
  apPaintHead();
  apListWire(INS, W);
  if(INS&&typeof insWatchWidth==='function') insWatchWidth();
  setActiveNav('approvals');
}
/* ═══ APPROVALS & SIGNING, AS DRAWN (the new look, round 5; owner 1 Nov 2026: Approve AND Decline on every row) ═══
   The title with what waits ("2 to decide · 1 to sign"), the box that filters, three tabs — Mine · Waiting on others ·
   Done — and ONE table: Agreement · What it rests on (the paper's own words and §, then the standards' reading) · Rule ·
   Waited, the row's acts at its end. Under Mine the approvals first, then a "Signing" group. Done holds what was
   decided and what was signed lately (its receipt). Every press is a door the page already had: Approve and Decline
   are apDecide (Decline asks its reason first), Sign and Receipt open the paper's signing (apOpenSigning). */
let _apnTab='mine', _apnQ='';
const APN_DONE_DAYS=60;
function apnDoneRows(W){
  const decided=W.rows.filter(r=>r.done);
  const ids=new Set(decided.map(r=>String(r.c.id)));
  const since=Date.now()-APN_DONE_DAYS*864e5;
  const signed=(state.contracts||[]).filter(c=>c&&!ids.has(String(c.id))&&typeof negoExecuted==='function'&&negoExecuted(c)&&Date.parse(c.signedAt||'')>=since)
    .map(c=>({ c, type:'receipt', done:true, idle:null }));
  return decided.concat(signed);
}
function apnTabRows(W){
  if(_apnTab==='done') return apnDoneRows(W.all);
  /* a row under Mine waits on the reader, a signature too (apWorkRows puts every signature of theirs there) */
  if(_apnTab==='others') return W.all.others.filter(r=>!r.done);
  /* as drawn: the last contract sealed closes the Signing group, grey, its Receipt one press away (not counted) */
  const last=apnDoneRows(W.all).filter(r=>r.type==='receipt').sort((a,b)=>String(b.c.signedAt||'').localeCompare(String(a.c.signedAt||''))).slice(0,1);
  return W.all.yours.filter(r=>!r.done).map(r=>Object.assign({},r,{ _mine:true })).concat(last);
}
/* what the decision rests on (as drawn): the words of the first standard this paper departs from, else the value's line */
function apnDepartures(c){ return ((c&&c.playbook&&Array.isArray(c.playbook.verdicts))?c.playbook.verdicts:[]).filter(v=>v&&(v.status==='deviation'||v.status==='missing')&&!(v.accepted&&v.accepted.at)); }
function apnQuote(c){
  if(typeof pd2QuoteOf!=='function') return null;
  const d=apnDepartures(c).find(v=>v.quote);
  if(d){ try{ const q=pd2QuoteOf(c,[String(d.quote)]); if(q) return Object.assign({ why:String(d.position||'') },q); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnQuote (1)', _); } }
  const fig=Number(c&&c.value)||0; if(!fig) return null;
  try{ return pd2QuoteOf(c, [fig.toLocaleString('en-US'), String(fig)]); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnQuote (2)', _); return null; }
}
/* THE WORDS SHOWN, NEVER A SUM (P-30: no money anywhere on the page; the drawing quotes "The Client shall pay the
   Contractor the fees set out in Schedule 1" with no figure): the paper's own words up to the first amount, ending in
   "…"; words too few to say anything before the amount are not quoted (the § and where it rests still are). The
   paper's words are never rewritten — only cut, as any quote is. The clause still opens at the whole sentence (apnGo). */
const APN_SUM_RE=/(?:\b(?:KES|KSh|Ksh|USD|EUR|GBP|SEK|UGX|TZS|ZAR|kr)\b\.?\s?|[$€£]\s?)\d|\b\d{1,3}(?:[,\s]\d{3})+(?:\.\d+)?\b|\b\d[\d,.]*\s?(?:KES|KSh|USD|EUR|GBP|SEK|kronor|shillings?|dollars?|euros?)\b/i;
const APN_QUOTE_WORDS=4;
/* the words before the first sum, ending "…", when four words or more say something; else '' */
function apnSumFree(t){
  t=String(t||''); const m=APN_SUM_RE.exec(t); if(!m) return t;
  let cut=t.slice(0,m.index); for(let i=0;i<3;i++) cut=cut.replace(/[\s,;:(–—-]+$/,'').replace(/\s+(?:of|at|is|are|be|being|for|to|a|an|the|by|from|up|was|will)$/i,'');
  return cut.replace(/^…/,'').trim().split(/\s+/).filter(Boolean).length>=APN_QUOTE_WORDS?cut+'…':'';
}
function apnQuoteShown(c){
  const q=apnQuote(c); if(!q) return null;
  const t=String(q.quote||''); if(!APN_SUM_RE.test(t)) return q;
  /* 1 · the clause's next sentence that carries no sum (the one before it where none follows) */
  let S=[]; try{ S=typeof pd2Sentences==='function'?pd2Sentences(c):[]; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnQuoteShown', _); S=[]; }
  const inSec=S.filter(x=>x&&x.sec===q.sec), key=t.replace(/^…|…$/g,'').trim().slice(0,30).toLowerCase();
  /* a real sentence of the clause: four words or more, ending as a sentence does (a signature line "For Highland Corporate Ltd" is not one) */
  const ok=x=>!!x&&!APN_SUM_RE.test(x.t)&&x.t.split(/\s+/).length>=APN_QUOTE_WORDS&&/[.;:!?]$/.test(x.t.trim());
  const i=key?inSec.findIndex(x=>x.t.toLowerCase().indexOf(key)>=0):-1;
  const pick=i>=0?(inSec.slice(i+1).find(ok)||inSec.slice(0,i).reverse().find(ok)):null;
  if(pick) return Object.assign({},q,{ quote:pick.t.replace(/[\s;,:]+$/,'') });
  /* 2 · the words before the sum; 3 · the § alone */
  return Object.assign({},q,{ quote:apnSumFree(t) });
}
function apnPeekLinkHtml(key){
  return `<div class="apn-peek-l"><button type="button" class="ui-link apn-peek" data-apn-peek="${esc(key)}" title="${esc(i18t('apn_peek_t'))}">${esc(i18t('apn_peek'))}</button></div>`;
}
/* APPROVALS, THE LEGORA + STRIPE WAY (P-30, owner's pick 20 Nov 2026: "L+S and park it"): one calm table —
   Agreement (name; the other side and reference; the paper's words the approval is about, with §, on one line) ·
   Status (a soft badge) · Approver (initials and name) · Steps (asked → approver → signing) · Rule · Asked (Decided on
   Done) · "See it in the paper ›". THE ROW KEEPS ONLY THE PAPER LINK: Approve, Decline, Remind, Undo and Before you sign
   live in the side panel (apnLeadFiveHtml). No money in a row, no amber "!" mark; red only when late. */
function apnStatusOf(r){
  const c=r.c;
  if(r.type==='receipt') return { tone:'green', w:i18t('apn_st_signed') };
  if(r.done) return { tone:'green', w:i18t('apn_st_approved') };
  if(r.type==='signature'){
    if(r._mine||r.kind==='sign'||r.kind==='ready') return { tone:'amber', w:i18t('apn_st_you_sign') };
    const nm=String((r.signer&&r.signer.name)||'').split(/\s+/)[0];
    return { tone:'steel', w:nm?i18t('apn_st_with',{ who:nm }):i18t('apn_st_signing') };
  }
  if(apLate(r)) return { tone:'ruby', w:i18tn('apn_st_late',Number(r.idle)||0,{ n:Number(r.idle)||0 }) };
  if(r.mine) return { tone:'amber', w:i18t('apn_st_you') };
  if(r.notAsked) return { tone:'amber', w:i18t('apn_st_send') };
  void c;
  const w=apWaitsShort(r);
  return { tone:'steel', w:w?i18t('apn_st_with',{ who:w }):i18t('apn_st_waits') };
}
/* the soft badge: a dot of its colour, and a tick where it is done (as drawn: "✓ Approved") */
function apnBadgeHtml(st){ return `<span class="apn-st is-${esc(st.tone)}">${st.tone==='green'&&typeof icon==='function'?icon('mkTick','apn-st-ic',2.4):'<i></i>'}${esc(st.w)}</span>`; }
/* who approves (or signs): the reader is "You" */
function apnApproverOf(r){
  const me=(typeof currentUser==='function'&&currentUser())||{};
  if(r.type==='receipt') return '';
  if(r.type==='signature'){ if(r.kind==='other') return String((r.signer&&r.signer.name)||''); return me.name||''; }
  if(r.mine||apApproverMe(r)) return me.name||'';
  let nm=''; try{ const sa=r.ruleSub&&typeof signApprovalRows==='function'?signApprovalRows(r.c).find(x=>x&&x.status==='pending'&&x.req):null; nm=sa&&sa.req&&sa.req.approverName||''; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnApproverOf', _); nm=''; }
  return nm||r.waitsOn||'';
}
function apnApproverHtml(r){
  const nm=apnApproverOf(r); if(!nm) return '<span class="apn-none-c">—</span>';
  const me=(typeof currentUser==='function'&&currentUser())||{};
  const say=me.name&&String(nm).trim()===String(me.name).trim()?i18t('ap_wl_you'):nm;
  /* whose turn, in the list's own words ("You for Jonas", "Jonas signs · back …"), on the cell's hover */
  let turn=''; try{ turn=r.type==='approval'||r.type==='signature'?apTurnText(r):''; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnApproverHtml', _); turn=''; }
  const fw=r.type==='approval'&&r.mine&&!r.done?apForWho(r):null;
  return `<span class="apn-who${say!==nm?' is-you':''}"${turn?` title="${esc(turn)}"`:''}>${apAvHtml(nm)}<span>${esc(fw?turn:say)}</span></span>`;
}
/* the three steps — asked, the approver, signing: done green, the one in play ringed in its status colour, grey to come */
function apnStepsOf(r){
  /* AS DRAWN: the step in play is ringed in its TAB's colour — amber yours, blue a colleague's — late or not (red is the badge's) */
  const st0=apnStatusOf(r), st=st0.tone==='ruby'?{ tone:(r.mine||r._mine)?'amber':'steel' }:st0;
  if(r.type==='receipt') return ['done','done','done'];
  if(r.type==='signature') return ['done','done','on:'+st.tone];
  if(r.done) return ['done','done','next'];
  if(r.notAsked) return ['on:'+st.tone,'next','next'];
  return ['done','on:'+st.tone,'next'];
}
function apnStepsHtml(r, big, words){
  const S=apnStepsOf(r), W=Array.isArray(words)&&words.length===3?words:[i18t('apn_step_asked'), i18t('apn_step_approver'), i18t('apn_step_sign')];
  const dot=(k,i)=>{ const on=k.indexOf('on:')===0; return `<i class="apn-sd${k==='done'?' is-done':on?' is-on is-'+esc(k.slice(3)):''}" title="${esc(W[i])}"></i>`; };
  if(!big) return `<span class="apn-steps" aria-label="${esc(W.join(' → '))}">${S.map((k,i)=>dot(k,i)+(i<2?`<b class="apn-sl${k==='done'?' is-done':''}"></b>`:'')).join('')}</span>`;
  /* AS DRAWN: the dots and the line on one row (the line runs into each dot), the words in a row under them —
     the first under the left dot, the middle centred, the last under the right dot */
  return `<div class="apn-steps is-big"><div class="apn-sbl">${S.map((k,i)=>dot(k,i)+(i<2?`<b class="apn-sl${k==='done'?' is-done':''}"></b>`:'')).join('')}</div><div class="apn-sbw">${W.map(w=>`<small>${esc(w)}</small>`).join('')}</div></div>`;
}
function apnDayOf(r){
  const iso=r.type==='receipt'?r.c.signedAt:(r.done&&(r.done.at||r.done.when))||'';
  if(!iso) return '';
  const d=String(iso).slice(0,10);
  return typeof regDotDate==='function'?regDotDate(d):d;
}
function apnRowHtml(r){
  const c=r.c;
  const ref=window.refHtml?refHtml(c):esc(c.id);
  const st=apnStatusOf(r);
  const q=r.type==='approval'?apnQuoteShown(c):null;
  const sub=[esc(c.counterparty||''), ref].filter(Boolean).join(' · ');
  const quote=q&&q.quote?`<div class="apn-ql"><i>“${esc(q.quote)}”</i>${q.sec?` <span>${esc(q.sec)}</span>`:''}</div>`:'';
  const rule=r.type==='approval'?esc(apWhyLines(r)[0]||'—'):r.type==='signature'?esc(i18t('apn_rule_sign')):'—';
  /* AS DRAWN: the day it was asked ("8 Jul", "today"), the day decided on Done ("just now"); red is the badge's alone */
  const asked=esc((_apnTab==='done'?apnDecidedDay(r):r.type==='approval'?apnAskedDay(r):r.idle!=null?apWaitingText(r.idle):'')||'—');
  return `<tr data-ap-row="${esc(c.id)}" data-ap-kind="${r.type}" class="${r.type==='receipt'?'is-done':''}" tabindex="-1">
    <td><div class="apn-name">${esc(c.name||'')}</div><div class="apn-sub">${sub}</div>${quote}</td>
    <td class="apn-stc">${apnBadgeHtml(st)}</td><td class="apn-apc">${apnApproverHtml(r)}</td><td class="apn-stp">${apnStepsHtml(r)}</td>
    <td class="apn-rule">${rule}</td><td class="apn-wait">${asked}</td><td class="apn-acts">${apnPeekLinkHtml('c:'+c.id)}</td></tr>`;
}
/* ═══ THE THREE PILES (owner's pick, 17 Nov 2026: "Build Three Piles, admins and Legal, optional note, bell only") ═══
   Mine is one list in three titled groups, in the order they matter: DEPARTURES FROM OUR STANDARDS first (they can
   stop a signing), then CHANGES TO OUR STANDARDS, then the contracts waiting for a yes, as before. A departure is
   listed for whoever decides on our standards — an admin, or somebody an admin named (mayDecideStandards; owner,
   17 Nov 2026: "admins plus named people") — or for the colleague it was escalated to (signCheckMayAccept), never a
   Nice to have; a change for a decider who did not propose it (ldMayDecide). Every press is the Standards page's own door
   (ldDepRun, ldDecideOpen), so there is one way to decide each. */
const _apnAge=iso=>{ const t=Date.parse(String(iso||'')); return isFinite(t)?Math.max(0,Math.floor((Date.now()-t)/864e5)):null; };
function apnKeyOf(r){ return r?(r.key||String(r.c&&r.c.id||'')):''; }
function apnDepRows(){
  const me=(typeof currentUser==='function'&&currentUser())||null;
  if(!me||typeof ldStandards!=='function') return [];
  const boss=typeof window.mayDecideStandards==='function'?window.mayDecideStandards(me):String(me.role||'')==='admin';
  const out=[];
  for(const s of ldStandards()){
    if(s.firm==='nice') continue;
    for(const x of s.open){
      const to=x.v.escalation&&x.v.escalation.to;
      if(!boss&&!(to&&to.id&&String(to.id)===String(me.id))) continue;
      const at=(x.v.escalation&&x.v.escalation.at)||(x.c.playbook&&x.c.playbook.at)||'';
      out.push({ type:'departure', key:'dep:'+x.c.id+':'+x.i, c:x.c, v:x.v, i:x.i, s, idle:_apnAge(at), _mine:true });
    }
  }
  return out.sort((a,b)=>(b.idle||0)-(a.idle||0));
}
function apnStdRows(){
  if(typeof ldChanges!=='function'||typeof ldMayDecide!=='function') return [];
  return ldChanges().filter(ldMayDecide).map(ch=>({ type:'stdchange', key:'std:'+ch.id, ch, c:null, idle:_apnAge(ch.at), _mine:true }));
}
function apnPiles(){ return { dep:apnDepRows(), std:apnStdRows() }; }
function apnPileWords(r){
  if(r.type==='departure') return [r.c.name, r.c.counterparty, r.c.id, r.c.contractNo, r.s.name, r.v.quote];
  const d=r.ch.draft||{}; return [d.name, r.ch.by, d.ask, r.ch.why];
}
function apnStdOf(ch){ return ch&&ch.clauseId&&typeof ldStandards==='function'?ldStandards().find(x=>x.id===String(ch.clauseId))||null:null; }
function apnPileRowHtml(r){
  /* THE TABLE'S LOOK (the P-30 review, 22 Nov 2026): a pile row wears the drawn row — the name, the other side and the
     reference, the paper's words with their § on one line; a drawn badge (amber Waits for you, red Late · N days); You;
     no steps (a playbook decision is not signed); the rule on one line; the day it came; the paper link alone. Allow
     once · Refuse (and a change's Approve · Refuse) are the chosen row's panel's, as Approve and Decline are */
  let name, sub, quote='', rule, acts='', at='';
  if(r.type==='departure'){
    const c=r.c, ref=window.refHtml?refHtml(c):esc(c.id);
    const theirs=(typeof window.contractParties==='function'?window.contractParties(c):[]).filter(p=>p&&p.side!=='ours'&&p.name).map(p=>p.name);
    name=c.name||''; sub=[esc((theirs.length?theirs:[c.counterparty||'']).filter(Boolean).join(' · ')), ref].filter(Boolean).join(' · ');
    const w=apnDepWords(r);
    quote=w.quote?`<div class="apn-ql"><i>“${esc(w.quote)}”</i>${w.sec?` <span>${esc(w.sec)}</span>`:''}</div>`
      :r.v.status==='missing'?`<div class="apn-ql"><i>${esc(i18t('apn_dep_missing_l'))}</i></div>`:'';
    rule=r.s.name+' · '+(typeof ldFirmWord==='function'?ldFirmWord(r.s.firm):r.s.firm);
    /* SEE IT IN THE PAPER (owner, 18 Nov 2026): departures only — a look, never a decision */
    acts=apnPeekLinkHtml(r.key);
    at=(r.v.escalation&&r.v.escalation.at)||(c.playbook&&c.playbook.at)||'';
  } else {
    const d=r.ch.draft||{}, st=apnStdOf(r.ch), was=st?st.ladder.ask:'';
    const cut=t=>{ t=String(t||''); return t.length>60?t.slice(0,57)+'…':t; };
    name=d.name||''; sub=esc(r.ch.by||'');
    quote=`<div class="apn-ql"><i>“${esc(was&&was!==d.ask?cut(was)+' → '+cut(d.ask):cut(d.ask))}”</i></div>`;
    const v=st?(st.gov.ver||1):0;
    rule=[(typeof ldFirmWord==='function'?ldFirmWord(d.firm):d.firm), v?i18t('apn_std_ver',{ a:v, b:v+1 }):i18t('apn_std_new')].join(' · ');
    /* a change to a position is not on any one contract's paper: no paper link */
    at=r.ch.at||'';
  }
  const me=(typeof currentUser==='function'&&currentUser())||{};
  return `<tr data-ap-row="${esc(r.key)}" data-ap-kind="${r.type}" tabindex="-1">
    <td><div class="apn-name">${esc(name)}</div><div class="apn-sub">${sub}</div>${quote}</td>
    <td class="apn-stc">${apnBadgeHtml(apnPileStatusOf(r))}</td><td class="apn-apc"><span class="apn-who is-you">${apAvHtml(me.name||'')}<span>${esc(i18t('ap_wl_you'))}</span></span></td>
    <td class="apn-stp"><span class="apn-none-c">—</span></td><td class="apn-rule" title="${esc(rule)}">${esc(rule)}</td><td class="apn-wait">${esc(apnShortDay(at)||'—')}</td><td class="apn-acts">${acts}</td></tr>`;
}
/* a pile row's badge: one of the drawn ones — amber "Waits for you", red "Late · N days" past AP_LATE_DAYS */
function apnPileStatusOf(r){
  const n=Number(r&&r.idle)||0;
  return n>=AP_LATE_DAYS?{ tone:'ruby', w:i18tn('apn_st_late',n,{ n }) }:{ tone:'amber', w:i18t('apn_st_you') };
}
/* a departure's own words on the paper, with their § (never a sum: the same rule as every quote on this page) */
function apnDepWords(r){
  const c=r.c, q=String((r.v&&r.v.quote)||'').trim(); if(!q) return { quote:'', sec:'' };
  let sec=''; try{ const qq=typeof pd2QuoteOf==='function'?pd2QuoteOf(c,[q]):null; sec=qq?qq.sec:''; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnDepWords', _); sec=''; }
  return { quote:apnSumFree(q), sec };
}
/* LAND ON A PILE ROW (the one door, 17 Nov 2026): the Standards page's "Decide in Approvals ›" and Jambo's "Open in
   Approvals" arrive here — Mine, the words cleared, that row chosen with its panel, brought into view (landOn); a row
   the reader does not have is said, never guessed */
function apnLandRow(key){
  const k=String(key||''); if(!k) return false;
  _apnTab='mine'; _apnQ='';
  if(typeof insSelect==='function') insSelect('approvals', k);
  if(typeof setView==='function') setView('approvals');
  let n=0; const t=setInterval(()=>{ n++;
    const tr=[...document.querySelectorAll('#content tr[data-ap-row]')].find(x=>x.getAttribute('data-ap-row')===k);
    if(tr){ clearInterval(t); if(typeof landOn==='function') landOn(tr,{ block:'center', focus:tr.querySelector('.apn-acts button') }); return; }
    if(n>30){ clearInterval(t); if(typeof toast==='function') toast(i18t('apn_land_gone'),'warn'); } },100);
  return true;
}
/* a pile row's press: the Standards page's own doors */
function apnPileAct(kind, key){
  if(kind==='std'){ if(typeof ldDecideOpen==='function') ldDecideOpen(key); return; }
  const m=/^dep:(.+):(\d+)$/.exec(String(key||'')); if(!m||typeof ldDepRun!=='function') return;
  Promise.resolve(ldDepRun(m[1], +m[2], kind)).catch(err => globalThis.hatiQuiet?.('views/approvalsview:apnPileAct', err));
}
function apnPileOpen(key){
  const k=String(key||'');
  if(k.startsWith('dep:')) return apnPileAct('open', k);
  if(k.startsWith('std:')){ const ch=(typeof ldChanges==='function'?ldChanges():[]).find(x=>'std:'+x.id===k);
    if(ch&&ch.clauseId&&typeof ldPickSet==='function') ldPickSet(String(ch.clauseId));
    if(typeof caOpenStandards==='function') caOpenStandards(); }
}
/* ═══ THE PAPER, IN A POP-UP (owner, 18 Nov 2026: "a pop up of the paper you usually see in the dossier redline page …
   big enough to see the paper and the notes on the side … brought to where the issue is but you can scroll up and down
   … press to go to the dossier page itself") ═══
   A LOOK, NEVER A DECISION: the same paper the Dossier's Redlines face draws (redlineDocHtml where a negotiation stands,
   else the working copy, docSheetHtml), read-only, with the Dossier's own notes beside it (pd2NotesPaint at a seat, since
   the second round) with nothing to press. It opens at the clause the departure quotes (landOn); a departure the
   paper leaves out opens at the top and says so. "Open the Dossier ›" is the row's own open (apnPileAct 'open' →
   ldDepRun → signCheckOpenClause), so there is still one way onto the paper. Nothing is written; Esc and × close. */
const APN_PK_LAND_TOP=96;   // how far below the pop-up's head the departure's words stand on arrival
function apnPeekOf(key){
  const r=apnDepRows().find(x=>x.key===String(key||''));
  if(r) return r;
  /* a row someone else decides is still worth a look: read it off the Ladder, the one reading */
  const m=/^dep:(.+):(\d+)$/.exec(String(key||'')); if(!m||typeof ldStandards!=='function') return null;
  for(const s of ldStandards()) for(const x of s.open) if(String(x.c.id)===m[1]&&x.i===+m[2]) return { type:'departure', key:String(key), c:x.c, v:x.v, i:x.i, s };
  return null;
}
/* EVERY ROW HAS ITS PAPER (owner, 18 Nov 2026: "every single line that appears in approvals and signings should have the
   see it in paper link even if it is just sign"): a contract row's key is 'c:<id>'; it opens on the words the row quotes
   (apnQuote: a departure's words, else the value), else at the top */
function apnPeekRowOf(key){
  const k=String(key||'');
  if(k.startsWith('dep:')) return apnPeekOf(k);
  const id=k.startsWith('c:')?k.slice(2):''; const c=id&&typeof getContract==='function'?getContract(id):null;
  if(!c) return null;
  let q=null; try{ q=apnQuote(c); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnPeekRowOf', _); q=null; }
  return { type:'contract', key:k, c, v:{ quote:q?String(q.quote||''):'' }, s:null };
}
/* THE PAPER AS THE DOSSIER DRAWS IT (owner, 18 Nov 2026: "the pop up of the paper looks broken … the backdrop should be
   similar to what is on the paper in the dossier page"): the same wrapper Home's paper wears (igPaperHtml: .ig-redpaper
   round the redlined wording, else the working copy), then cut into white pages on the grey desk by the one cutter
   (pagesWatch, as igPaperPaginate does) */
function apnPeekPaperHtml(c){
  const red=typeof window.pdRedOk==='function'&&pdRedOk(c)&&typeof window.redlineDocHtml==='function';
  let h='';
  try{
    if(red){
      if(typeof window.negoEnsureStyle==='function') try{ negoEnsureStyle(); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnPeekPaperHtml (1)', _); }
      if(typeof window.redlineLayoutCss==='function') try{ redlineLayoutCss(); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnPeekPaperHtml (2)', _); }
      h=`<div class="ig-redpaper nego-onpaper" style="padding:20px 0 40px"><article id="apn-pk-doc" class="doc-surface rl-paper" style="max-width:var(--doc-sheet-max,860px);margin:0 auto">${redlineDocHtml(c,{ side:'owner', readonly:true })}</article></div>`;
    } else if(typeof docSheetHtml==='function') h=docSheetHtml(c,{ copy:'work', canvasId:'apn-pk-doc', readOnly:true });
  }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnPeekPaperHtml (3)', _); h=''; }
  return h||`<p class="apn-pk-empty">${esc(i18t('sc_no_clause'))}</p>`;
}
function apnPeekPages(c){
  const cv=document.getElementById('apn-pk-cv'); if(!cv||!window.pagesWatch) return;
  const sheet=cv.querySelector('.pg-sheet:not(.pg-sign)')||cv.querySelector('.ig-redpaper .rl-zoom > .rl-paper')||cv.querySelector('.ig-redpaper > article.rl-paper');
  if(!sheet) return;
  try{ pagesWatch(sheet,{ mode:'work', gap:window.PG_GAP, corners:true, marks:window.pagesMarksFor?pagesMarksFor(c):null, name:window.pagesLetterheadName?pagesLetterheadName(c):'', ref:(window.contractRef?contractRef(c):c.id)||'' }); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnPeekPages', _); }
}
function apnPeekHead(r){
  const c=r.c, theirs=(typeof window.contractParties==='function'?window.contractParties(c):[]).filter(p=>p&&p.side!=='ours'&&p.name).map(p=>p.name);
  const ref=typeof window.refHtml==='function'?refHtml(c):esc(c.id);
  const say=r.s?i18t(r.v.status==='missing'?'apn_pk_missing':'apn_pk_where',{ std:r.s.name }):i18t(r.v.quote?'apn_pk_at_quote':'apn_pk_as_is');
  return `<div class="apn-pk-h"><div class="apn-pk-ht"><h2 class="apn-pk-t">${esc(c.name||'')}</h2>`
    +`<div class="apn-pk-s">${[esc((theirs.length?theirs:[c.counterparty||'']).filter(Boolean).join(' · ')), ref, esc(say)].filter(Boolean).join(' · ')}</div></div>`
    +`<button type="button" class="ui-link apn-pk-go" data-apn-pk-go="${esc(r.key)}">${esc(i18t('apn_pk_dossier'))}</button>`
    +`<button type="button" class="icon-btn apn-pk-x" data-apn-pk-x aria-label="${esc(i18t('apn_pk_close'))}" title="${esc(i18t('apn_pk_close'))}"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>`;
}
async function apnPeekOpen(key){
  let r=apnPeekRowOf(key); if(!r){ if(typeof toast==='function') toast(i18t('apn_land_gone'),'warn'); return false; }
  const id=r.c.id;
  try{ if(typeof ensureFull==='function') await ensureFull(r.c); }catch(err){ if(typeof toast==='function') toast((err&&err.message)||i18t('sc_no_clause'),'err'); return false; }
  const c=(typeof getContract==='function'&&getContract(id))||r.c; r=Object.assign({}, r, { c });
  openModal(`<div class="apn-pk" data-apn-pk="${esc(r.key)}">${apnPeekHead(r)}
    <div class="apn-pk-b ig-paper-scroll scroll-thin" id="apn-pk-scroll" tabindex="-1"><div class="ig-zoom" id="apn-pk-cv" style="zoom:1">${apnPeekPaperHtml(c)}</div></div></div>`,
    { maxWidth:'min(1320px, 94vw)', height:'calc(100vh - 112px)', label:i18t('apn_pk_aria'), ownFrame:true /* its own head and scroller: the drawn frame leaves it alone */ });
  requestAnimationFrame(()=>{ apnPeekPages(c); apnPeekNotes(c, r); });
  return true;
}
/* THE NOTES ARE THE DOSSIER'S OWN (owner, 18 Nov 2026: "Why dont you simply pull up the same window that is in the dossier
   page"): the Dossier's painter draws them at this seat (pd2NotesPaint(c, { zoom, cv }) → pd2SeatPaint), the same notes, the
   same groups and the same placing beside each clause; then the words this row is about are brought into view */
function apnPeekNotes(c, r){
  const zoom=document.getElementById('apn-pk-cv'), cv=document.getElementById('apn-pk-doc')||(zoom&&zoom.querySelector('.doc-surface')), sc=document.getElementById('apn-pk-scroll');
  if(!zoom||!cv||!sc) return;
  try{ if(typeof pd2NotesPaint==='function') pd2NotesPaint(c,{ zoom, cv }); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnPeekNotes (1)', _); }
  const f=zoom.offsetHeight?zoom.getBoundingClientRect().height/zoom.offsetHeight:1;
  /* LAND ON IT: the words the row quotes, else the top */
  const q=String(r.v&&r.v.quote||'').replace(/\s+/g,' ').trim();
  let hit=null; try{ hit=q.length>=12&&typeof pd2Find==='function'?pd2Find(cv,{ text:[q.slice(0,60), (q.split(/\d/)[0]||'').trim()].filter(t=>t.length>=12) }):null; }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnPeekNotes (2)', _); hit=null; }
  const node=hit&&(hit.el||(hit.range&&hit.range.startContainer));
  const el=node?(node.nodeType===1?node:node.parentElement).closest('section, p, li, div'):null;
  /* the paper takes the keyboard (arrows and Page Down scroll it), never the head's link: no ring on arrival */
  try{ sc.focus({ preventScroll:true }); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnPeekNotes (3)', _);}
  if(el){ const y=(el.getBoundingClientRect().top-sc.getBoundingClientRect().top)/f+sc.scrollTop-APN_PK_LAND_TOP; sc.scrollTop=Math.max(0,y);
    if(typeof landOn==='function') landOn(el,{ block:'nearest', focus:false }); }
}
/* the pop-up's two presses: × closes back to the row; Open the Dossier › closes and opens the contract on purpose, its
   paper with the Dossier (the Cover it once went through is deleted, owner, 20 Nov 2026) (pdOpenOnHome 'open') */
function apnPeekDossier(key){
  const k=String(key||''), m=/^dep:(.+):(\d+)$/.exec(k), id=m?m[1]:(k.startsWith('c:')?k.slice(2):'');
  if(!id) return;
  if(typeof closeModal==='function') closeModal();
  const c=typeof getContract==='function'?getContract(id):null; if(!c) return;
  if(typeof roomHomeLand==='function'&&roomHomeLand(c.id,{ open:true })) return;
  if(typeof pdOpenOnHome==='function') pdOpenOnHome(c.id,'open');
}
if(typeof document!=='undefined'&&document.addEventListener&&!document._apnPeekWired){
  document._apnPeekWired=true;
  document.addEventListener('click',e=>{
    const t=e.target&&e.target.closest?e.target:null; if(!t) return;
    const b=t.closest('.apn-pk [data-apn-pk-go], .apn-pk [data-apn-pk-x]'); if(!b) return;
    e.preventDefault();
    if(b.hasAttribute('data-apn-pk-x')){ if(typeof closeModal==='function') closeModal(); return; }
    apnPeekDossier(b.getAttribute('data-apn-pk-go'));
  });
}
if(typeof document!=='undefined'&&document.addEventListener&&!document._apnPileWired){
  document._apnPileWired=true;
  document.addEventListener('click',e=>{
    const t=e.target&&e.target.closest?e.target:null; if(!t) return;
    const b=t.closest('.apn-table [data-apn-peek], #ins-panel [data-apn-allow], #ins-panel [data-apn-tpl], #ins-panel [data-apn-refuse-dep], #ins-panel [data-apn-std]'); if(!b) return;
    e.preventDefault(); e.stopPropagation();
    if(b.hasAttribute('data-apn-peek')) apnPeekOpen(b.getAttribute('data-apn-peek'));
    else if(b.hasAttribute('data-apn-allow')) apnPileAct('allow', b.getAttribute('data-apn-allow'));
    else if(b.hasAttribute('data-apn-tpl')) apnPileAct('tpl', b.getAttribute('data-apn-tpl'));
    else if(b.hasAttribute('data-apn-refuse-dep')) apnPileAct('refuse', b.getAttribute('data-apn-refuse-dep'));
    else apnPileAct('std', b.getAttribute('data-apn-std'));
  });
}
/* THE PANEL OF A PILE ROW, the five parts, every word read off the record (no call) */
const _apnNum=t=>{ const m=/(\d[\d,.]*)\s*(?:\(\d+\)\s*)?([A-Za-z’'%]+)?/.exec(String(t||'')); return m?{ n:m[1], u:(m[2]||'').replace(/[’']s$/,'') }:null; };
/* A DEPARTURE'S PANEL, IN THE NEW LOOK (the P-30 review, 22 Nov 2026): the drawn panel's parts, no boxed cards — the
   badge, the name, the other side · reference · the position; Allow once (black) and Refuse; what the paper says, with
   its §; the ladder as a quiet list (what we ask for, each fallback and who may give it, what we never accept); a
   timeline. Every word read off the record; the decision is the Standards page's own door (apnPileAct → ldDepRun). */
function apnDepPanelHtml(r){
  const c=r.c, L=r.s.ladder, fbs=L.fallbacks||[], id=esc(r.key);
  const ref=typeof contractRef==='function'?contractRef(c):c.id, st=apnPileStatusOf(r);
  const firm=typeof ldFirmWord==='function'?ldFirmWord(r.s.firm):r.s.firm;
  const may=typeof window.signCheckMayAccept!=='function'||window.signCheckMayAccept(c, r.v);
  /* APPROVE FOR THE WHOLE TEMPLATE (step 3): only on a contract drawn from our template, only for who decides the Playbook */
  const tplMay=may&&typeof window.sgTplKey==='function'&&!!window.sgTplKey(c, r.v)&&typeof window.mayDecideStandards==='function'&&window.mayDecideStandards((typeof currentUser==='function'&&currentUser())||{});
  const acts=may?`<button type="button" class="ui-btn apn5-b is-k" data-apn-allow="${id}" title="${esc(i18t('apn_allow_s'))}">${esc(i18t('apn_allow_once'))}</button>${tplMay?`<button type="button" class="ui-btn apn5-b" data-apn-tpl="${id}" title="${esc(i18t('apn_tpl_s'))}">${esc(i18t('apn_tpl_go'))}</button>`:''}<button type="button" class="ui-btn apn5-b" data-apn-refuse-dep="${id}" title="${esc(i18t('apn_refuse_dep_s'))}">${esc(i18t('ld_refuse'))}</button>`:'';
  const w=apnDepWords(r);
  const says=w.quote?`<button type="button" class="apn5-q" data-apn-pile-peek="${id}">“${esc(w.quote)}”</button>`:`<div class="apn5-q is-none">${esc(i18t('apn_dep_missing_l'))}</div>`;
  const rung=(tone,t,s)=>`<li class="${tone?'is-'+tone:'is-next'}"><i aria-hidden="true"></i><span>${esc(t)}${s?` <small>· ${esc(s)}</small>`:''}</span></li>`;
  const ladder=[rung('green', L.ask||i18t('ld_rung_none'), i18t('apn_r_ask'))]
    .concat(fbs.map((f,k)=>rung('amber', f.text, i18t('ld_rung_fb',{ n:k+1 })+(typeof ldWho==='function'&&f.who?' · '+ldWho(f.who):''))))
    .concat(L.never||r.s.firm==='never'?[rung('ruby', L.never||i18t('ld_rung_none'), i18t('apn_r_never'))]:[]).join('');
  const at=(r.v.escalation&&r.v.escalation.at)||(c.playbook&&c.playbook.at)||'';
  const tl=[rung('accent', i18t('apn_tl_found'), apnShortDay(at)),
    rung(st.tone, i18t('apn_tl_waits_call'), r.idle!=null?apWaitingText(r.idle):''),
    rung('', i18t('apn_step_sign'), i18t('apn_tl_after_call'))].join('');
  const sec=(h,b)=>`<section class="apn5-sec">${h?`<h4 class="apn5-h">${esc(h)}</h4>`:''}${b}</section>`;
  const sub=[esc(c.counterparty||''), `<span class="apn5-ref">${esc(ref)}</span>`, esc(r.s.name+' · '+firm)].filter(Boolean).join(' · ');
  return `<div class="jl-words apn5" data-apn-panel="${id}">
    ${sec('',`<div class="apn5-tag">${apnBadgeHtml(st)}</div><div class="apn5-t">${esc(i18t('apn_dep_t',{ name:c.name||'', std:r.s.name }))}</div><div class="apn5-s">${sub}</div>${acts?`<div class="apn5-acts">${acts}</div>`:''}`)}
    ${sec(i18t('apn_p_says'), `${says}<div class="apn5-qs">${esc([w.sec, r.v.position||''].filter(Boolean).join(' · '))}</div>`)}
    ${sec(i18t('apn_ladder'), `<ul class="apn5-tl is-ladder">${ladder}</ul>`)}
    ${sec(i18t('apn5_timeline'), `<ul class="apn5-tl">${tl}</ul>`)}
  </div>`;
}
function apnStdPanelHtml(r){
  const ch=r.ch, d=ch.draft||{}, st=apnStdOf(ch), v=st?(st.gov.ver||1):0;
  const books=(d.books||[]).map(k=>typeof ldBookLabel==='function'?ldBookLabel(k):k).join(', ');
  const rows=[{ t:i18t('apn_std_ask'), s:(st&&st.ladder.ask&&st.ladder.ask!==d.ask?st.ladder.ask+' → ':'')+(d.ask||''), wrap:true },
    { t:i18t('apn_std_firm'), s:(typeof ldFirmWord==='function'?ldFirmWord(d.firm):d.firm), wrap:true }]
    .concat(books?[{ t:i18t('apn_std_books'), s:books, wrap:true }]:[])
    .concat((d.fallbacks||[]).map((f,k)=>({ mark:'mkDash', tone:'amber', t:f.text, s:i18t('ld_rung_fb',{ n:k+1 }), wrap:true })));
  const o={ eyebrow:i18t('apn_p_tab')+' · '+i18t('apn_group_std'),
    title:i18t('apn_std_t',{ who:ch.by||'', name:d.name||'' }), sub:ch.why?'“'+ch.why+'”':'',
    glance:[{ n:v?'v'+v:'—', l:i18t('apn_t_now') }, { n:'v'+(v+1), l:i18t('apn_t_next') }, { n:(d.fallbacks||[]).length, l:i18t('apn_t_fb') }],
    groups:[{ label:i18t('apn_std_what'), rows }, { label:i18t('apn5_after'), rows:[{ t:i18t('ap_pg_approve'), s:i18t('apn_std_yes_s'), wrap:true }, { t:i18t('ld_refuse'), s:i18t('apn_std_no_s'), wrap:true }] }],
    /* the decision left the row (the P-30 review, 22 Nov 2026): the panel's one black button is the Standards page's own door */
    act:{ label:i18t('ap_pg_approve'), attr:`data-apn-std="${esc(ch.id)}"`, links:[{ label:i18t('ld_refuse'), title:i18t('apn_std_no_s'), attr:`data-apn-std="${esc(ch.id)}"` }] },
    src:i18t('apn_std_src') };
  return `<div class="jl-words is-ov">${jamboOverviewHtml(o,'apn')}</div>`;
}
function apnPilePanel(r){
  insPaintPanel({ seat:'approvals', item:{ id:r.key }, head:false, body:r.type==='departure'?apnDepPanelHtml(r):apnStdPanelHtml(r),
    jlTabWord:i18t('apn_p_tab'), noHead:true, noNeeds:true, moveSuffix:false,
    jlTab2:r.type==='departure'?{ label:i18t('pd_tab_dossier'), run:()=>roomHomeLand(r.c.id) }:null,
    /* "open the clause" OPENS THE PAPER WHERE IT DEPARTS (owner, 23 Nov 2026): the same look as the row's "See it in the
       paper ›" (apnPeekOpen), never the clause editor */
    jlLinks:r.type==='departure'?`<button type="button" class="jb-way" data-apn-pile-peek="${esc(r.key)}">${esc(i18t('apn_l_clause'))}</button><button type="button" class="jb-way" data-apn-go="hist" data-id="${esc(r.c.id)}">${esc(i18t('apn_l_hist'))}</button>`
      :`<button type="button" class="jb-way" data-apn-pile-open="${esc(r.key)}">${esc(i18t('apn_l_std'))}</button>`,
    jlPh:i18t('jl_ph_list'), jlWord:i18t('jl_w_approval'), jlHome:i18t('nav_approvals'), empty:i18t('ap_wl_none') });
}
if(typeof document!=='undefined'&&document.addEventListener&&!document._apnPileOpenWired){
  document._apnPileOpenWired=true;
  document.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('[data-apn-pile-open]'):null; if(!b) return; e.preventDefault(); apnPileOpen(b.getAttribute('data-apn-pile-open')); });
  document.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('[data-apn-pile-peek]'):null; if(!b) return; e.preventDefault(); e.stopPropagation(); Promise.resolve(apnPeekOpen(b.getAttribute('data-apn-pile-peek'))).catch(err => globalThis.hatiQuiet?.('views/approvalsview:load (2)', err)); });
}
/* ---- A PRESS THAT ONLY CHANGES WHICH ROWS SHOW REDRAWS ONLY THE ROWS ----
   (10 Nov 2026, off the owner's "why is the app slow" review; the same change
   Obligations took, and this is the page their screenshots came from.)

   This drew the WHOLE page on every call — frame, title, search box, tabs,
   table, foot and panel — and the typed box called it ON EVERY LETTER, which
   is why the lines below had to put the focus and the caret back by hand: the
   box was being thrown away under the reader's fingers. A tab did the same.
   Swapping #content also makes the browser read 11,837 style rules against the
   new tree, 164 of them `:has()` anchored at the shell while looking inside
   #content, so the cost does not fall with the number of rows.

   `{ rows: true }` now replaces the table body, sets each tab's own count and
   which is lit, rewrites the foot's one line, and repaints the head's facts.
   The box is never replaced, so there is nothing to restore.

   IT FALLS BACK TO THE WHOLE PAGE where the frame it would leave standing is
   no longer the right frame — a tab appearing or leaving the bar, and the
   moment "What it rests on" starts or stops reading the same on every row,
   because that column steps out of the table and the heads and widths change
   with it. Both are checked for below rather than assumed. */
let _apnRule='';
function apnRender(W, o){
  const q=String(_apnQ||'').trim().toLowerCase();
  const all=apnTabRows(W).filter(r=>!q||[r.c.name,r.c.counterparty,r.c.id,r.c.contractNo].some(v=>String(v||'').toLowerCase().includes(q)))
    .filter(r=>!_apnRule||(r.type==='approval'&&apWhyLines(r)[0]===_apnRule));
  const ap=all.filter(r=>r.type==='approval'), sg=all.filter(r=>r.type!=='approval');
  /* THE THREE PILES, under Mine only: departures, then changes to our standards, then the contracts */
  const P=apnPiles(), pq=r=>!q||apnPileWords(r).some(v=>String(v||'').toLowerCase().includes(q));
  const pDep=_apnTab==='mine'?P.dep.filter(pq):[], pStd=_apnTab==='mine'?P.std.filter(pq):[], nPiles=P.dep.length+P.std.length;
  const nDecide=W.all.yours.filter(r=>r.type==='approval'&&!r.done).length, nSign=W.all.yours.filter(r=>r.type==='signature'&&!r.done).length;
  const tabs=[['mine',i18t('apn_tab_mine'),W.all.yours.filter(r=>!r.done).length+nPiles],['others',i18t('apn_tab_others'),W.all.others.filter(r=>!r.done).length],['done',i18t('apn_tab_done'),apnDoneRows(W.all).length]]
    .filter(t=>t[2]||t[0]===_apnTab||t[0]==='mine');
  void nDecide; void nSign;
  const rules=[...new Set(all.filter(r=>r.type==='approval').map(r=>apWhyLines(r)[0]).filter(Boolean))];
  /* AS DRAWN: an amber dot on Mine alone (it is the tab that waits on you); "+ Rule" whenever a rule has rows */
  const dotOf={ mine:'amber' };
  const ruleChip=_apnRule?`<button type="button" class="apn-chip is-set" data-apn-rule="">${esc(_apnRule)} <span aria-hidden="true">×</span></button>`
    :rules.length?`<span class="apn-rule-w"><button type="button" class="apn-chip is-add" data-apn-rule-open aria-expanded="false">+ ${esc(i18t('apn_col_rule'))}</button><span class="apn-rule-menu" hidden>${rules.map(x=>`<button type="button" data-apn-rule="${esc(x)}">${esc(x)}</button>`).join('')}</span></span>`:'';
  /* AN HONEST FILTER (owner, 22 Nov 2026): the box narrows the list and says only that; questions are Jambo's, in his box */
  const askPh=i18t('lh_filter_ph');
  const head=`<label class="apn-ask is-filter">${typeof icon==='function'?icon('search','w-3.5 h-3.5'):''}<input id="apn-q" type="search" autocomplete="off" placeholder="${esc(askPh)}" aria-label="${esc(askPh)}" value="${esc(_apnQ)}"></label>
    <div class="apn-bar" data-lh-seat="approvals-nl">${tabs.map(t=>`<button type="button" class="apn-tab is-chip${_apnTab===t[0]?' is-on':''}${_apnTab===t[0]&&t[0]!=='mine'?' is-narrow':''}" data-apn-tab="${t[0]}">${dotOf[t[0]]?`<i class="apn-cd is-${dotOf[t[0]]}" aria-hidden="true"></i>`:''}${esc(t[1])} <span>${t[2]}</span></button>`).join('')}${ruleChip}</div>`;
  /* THE TABLE, P-30: seven columns, the same on every tab; "Asked" reads "Decided" on Done; Steps, then Approver, then Rule step aside
     first where the room is short (listCols' rank), the paper link last of all */
  const rowsA=ap.map(apnRowHtml), rowsS=sg.map(apnRowHtml);
  /* the widths as drawn: room for a colleague's whole name ("Joseph Mwangi"), Rule and Asked short and quiet */
  /* RE-MEASURED 22 Nov 2026 (the P-30 review: Steps went missing at 1366): every drawn column fits the owner's three screens —
     the badge, a whole colleague's name, the strip, the rule on one line, the day, the paper link */
  const NDEFS=[{k:'name'},{k:'status',w:116},{k:'appr',w:136,rank:2},{k:'steps',w:76,rank:1},{k:'rule',w:84,rank:3},{k:'wait',w:56},{k:'acts',w:118}];
  const NFIT=typeof listCols==='function'?listCols('approvals',NDEFS,()=>apPaintList()):{ cols:NDEFS };
  const on=new Set(NFIT.cols.map(c=>c.k));
  const nw=k=>(NFIT.cols.find(c=>c.k===k)||NDEFS.find(c=>c.k===k));
  const CELL={ appr:'apn-apc', steps:'apn-stp', rule:'apn-rule' };
  const cut=h=>Object.keys(CELL).filter(k=>!on.has(k)).reduce((x,k)=>x.replace(new RegExp(`<td class="${CELL[k]}">[\\s\\S]*?</td>`),''),h);
  const cols=NDEFS.filter(d=>on.has(d.k)||d.k==='name'||d.k==='acts'||d.k==='status'||d.k==='wait').length;
  const grip=k=>typeof listGripHtml==='function'?listGripHtml('approvals',k):'';
  const HW={ name:'apn_col_agreement', status:'apn_col_status', appr:'apn_col_approver', steps:'apn_col_steps', rule:'apn_col_rule', wait:_apnTab==='done'?'apn_col_decided':'apn_col_asked' };
  const shownDefs=NDEFS.filter(d=>!CELL[d.k]||on.has(d.k));
  const th=`<thead><tr>${shownDefs.map(d=>d.k==='acts'?'<th></th>':`<th>${esc(i18t(HW[d.k]))}${grip(d.k)}</th>`).join('')}</tr></thead>`;
  const group=sg.length&&ap.length&&_apnTab!=='done'?`<tr class="apn-group"><td colspan="${cols}">${esc(i18t('apn_group_sign'))}</td></tr>`:'';
  /* ONE TABLE, AS DRAWN (the P-30 review, 22 Nov 2026: the pile headings went): still in the order they matter —
     departures, then changes to our playbook, then the contracts waiting for a yes */
  const piled=pDep.length||pStd.length;
  const pileHtml=pDep.map(apnPileRowHtml).map(cut).join('')+pStd.map(apnPileRowHtml).map(cut).join('');
  const bodyInner=(all.length||piled)?`${pileHtml}${rowsA.map(cut).join('')}${group}${rowsS.map(cut).join('')}`:`<tr><td colspan="${cols}" class="apn-none">${esc(i18t(q?'ap_wl_none_match':'apn_none_'+_apnTab))}</td></tr>`;
  const body=`<tbody>${bodyInner}</tbody>`;
  const shown=pDep.concat(pStd, ap, sg);
  const colg=`<colgroup>${shownDefs.map(d=>{ const c=nw(d.k); return typeof listColTag==='function'?listColTag(Object.assign({ name:d.k==='name' },c),true):`<col${c.w?` style="width:${c.w}px"`:''}>`; }).join('')}</colgroup>`;
  const table=`<table class="ap-table ap-ins apn-table is-ls" data-list-seat="approvals">${colg}${th}${body}</table>`;
  /* NO LINE UNDER THE LIST (as drawn, P-30): the chips carry the counts; "1 for you" under Waiting on others and Done
     was a fault, and under Mine it said the chip's number twice */
  const foot='';
  /* ONE HEAD, P-30: the serif title and Approval rules on one line (the "2 to decide" facts go: the chips say it); the
     ask box under it; the chips with their counts and a dot of their colour, + Rule */
  const title=`<div class="cun-head"><h2 class="ctf-h">${esc(i18t('nav_approvals'))}</h2><span class="ctf-sp"></span><span id="page-head-acts" class="apn-acts"></span></div>`;
  const tbl=document.querySelector('#ap-scroll .apn-table');
  const pills=document.querySelectorAll('.apn-page [data-apn-tab]');
  /* THE WHOLE TABLE IS INSIDE ITS OWN NODE, columns and heads with it: "What it
     rests on" steps out of the table the moment it reads the same on every row,
     and that happens WHILE SOMEBODY IS TYPING — the first letter can narrow the
     list to rows that agree. A rows paint that could not change the heads would
     have handed those presses straight back to the whole-page paint, which is
     the thing being fixed. So it rewrites the table's inside and the bar's
     counts, and still leaves the frame, the box and the panel standing. */
  const rowsOnly=!!(o&&o.rows)&&!!tbl
    &&pills.length===tabs.length&&[...pills].every((b,i)=>b.getAttribute('data-apn-tab')===tabs[i][0]);
  /* THE SAFETY NET: where it does fall back to the whole page — a tab appearing
     or leaving the bar — the box goes with it, so the caret is put back. Typing
     must never lose a letter because a paint took a different road. */
  const qEl=document.getElementById('apn-q');
  const qAt=(qEl&&typeof document!=='undefined'&&document.activeElement===qEl)?qEl.selectionStart:null;
  /* A ROWS PAINT THAT WOULD WRITE WHAT STANDS WRITES NOTHING (the flash measure, 13 Nov 2026): a record that landed in
     the background and changed no row leaves the table, the bar and the panel as they are */
  const tblSrc=colg+th+body;
  if(rowsOnly&&tbl._apnSrc===tblSrc&&[...pills].every((b,i)=>b.classList.contains('is-on')===(tabs[i][0]===_apnTab)
    &&(!b.querySelector('span')||b.querySelector('span').textContent===String(tabs[i][2])))) return;
  if(rowsOnly){
    tbl.innerHTML=tblSrc; tbl._apnSrc=tblSrc;
    pills.forEach((b,i)=>{ b.classList.toggle('is-on',tabs[i][0]===_apnTab);
      const n=b.querySelector('span'); if(n) n.textContent=String(tabs[i][2]); });
  } else {
    document.getElementById('content').innerHTML=`
  <div class="view-enter sap-page ap-page is-ins apn-page cun-page" data-ins-page="approvals" data-ins="1">
    <div class="ap-body is-ins"><section class="ap-card apn-card" id="ap-scroll">${title}${head}${table}${foot}</section><aside id="ins-panel" class="ins-panel" aria-label="${esc(i18t('ins_panel_label'))}"></aside></div>
  </div>`;
    { const t=document.querySelector('#ap-scroll .apn-table'); if(t) t._apnSrc=tblSrc; }
    if(qAt!=null){ const n=document.getElementById('apn-q'); if(n){ n.focus(); try{ n.setSelectionRange(qAt,qAt); }catch(_){ globalThis.hatiQuiet?.('views/approvalsview:apnRender', _);} } }
  }
  apPaintHead();
  apInsPaint(shown);
  if(rowsOnly) return;
  if(typeof insWatchWidth==='function') insWatchWidth();
  setActiveNav('approvals');
  const box=document.getElementById('apn-q');
  /* THE BOX IS NOT REDRAWN UNDER THE READER'S CARET, so nothing has to be put back after a letter */
  if(box) box.addEventListener('input',()=>{ _apnQ=box.value; apnRender(W,{ rows:true }); });
  /* Enter on words no row holds is a question: Jambo answers it beside the list (the panel's own ask, jlAsk), the box emptied */
  if(box) box.addEventListener('keydown',e=>{ if(e.key!=='Enter') return; const t=String(box.value||'').trim(); if(!t) return;
    if(document.querySelector('#ap-scroll .apn-table tbody tr[data-ap-row]')) return;
    e.preventDefault(); if(typeof jlAsk!=='function') return;
    _apnQ=''; box.value=''; apnRender(W,{ rows:true }); jlAsk(t,{ typed:true }); });
}
if(typeof document!=='undefined'&&document.addEventListener&&!document._apnWired){
  document._apnWired=true;
  document.addEventListener('click',e=>{
    const t=e.target&&e.target.closest?e.target:null; if(!t) return;
    const ro=t.closest('.apn-page [data-apn-rule-open]'); if(ro){ e.preventDefault(); const m=ro.parentNode.querySelector('.apn-rule-menu'); if(m){ const show=m.hidden; m.hidden=!show; ro.setAttribute('aria-expanded',String(show)); } return; }
    const rl=t.closest('.apn-page [data-apn-rule]'); if(rl){ e.preventDefault(); _apnRule=rl.getAttribute('data-apn-rule')||''; renderApprovalsPage(); return; }
    { const open=document.querySelector('.apn-page .apn-rule-menu:not([hidden])'); if(open&&!t.closest('.apn-rule-w')){ open.hidden=true; } }
    const tab=t.closest('.apn-page [data-apn-tab]'); if(tab){ e.preventDefault(); _apnTab=tab.getAttribute('data-apn-tab'); renderApprovalsPage({ rows:true }); return; }
    const no=t.closest('.apn-table [data-ap-refuse]'); if(no){ e.preventDefault(); e.stopPropagation(); Promise.resolve(apDecide(no.getAttribute('data-ap-refuse'),'refused')).catch(err => globalThis.hatiQuiet?.('views/approvalsview:load (3)', err)); return; }
    const op=t.closest('.apn-table [data-ap-open]'); if(op){ e.preventDefault(); e.stopPropagation(); apOpenSigning(op.getAttribute('data-ap-open')); return; }
  });
}
/* the words in the box narrow the rows: the list's card alone is drawn again */
function apPaintList(){ return renderApprovalsPage({ listOnly:true }); }
/* the list's presses: beside the panel a press selects and a second opens
   (apInsPaint); below the line each row's own buttons */
function apListWire(INS, W){
  if(INS){ apInsPaint(W.rows); return; }
  document.querySelectorAll('[data-ap-open]').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); apOpenSigning(b.getAttribute('data-ap-open')); }));
  document.querySelectorAll('[data-ap-approve]').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); Promise.resolve(apDecide(b.getAttribute('data-ap-approve'),'approved')).catch(err => globalThis.hatiQuiet?.('views/approvalsview:apListWire (1)', err)); }));
  document.querySelectorAll('[data-ap-refuse]').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); Promise.resolve(apDecide(b.getAttribute('data-ap-refuse'),'refused')).catch(err => globalThis.hatiQuiet?.('views/approvalsview:apListWire (2)', err)); }));
  document.querySelectorAll('[data-ap-undo]').forEach(b=>b.addEventListener('click',e=>{ e.stopPropagation(); Promise.resolve(apUndo(b.getAttribute('data-ap-undo'))).catch(err => globalThis.hatiQuiet?.('views/approvalsview:apListWire (3)', err)); }));
  document.querySelectorAll('[data-ap-row]').forEach(tr=>tr.addEventListener('click',()=>apOpenSigning(tr.getAttribute('data-ap-row'))));
}
/* beside the panel the rows are repainted under the inspector's own wiring:
   the row's Approve is answered by one listener on the document, bound once */
if(typeof document!=='undefined'&&document.addEventListener&&!document._apOkWired){
  document._apOkWired=true;
  document.addEventListener('click',e=>{
    const b=e.target&&e.target.closest?e.target.closest('.ap-table.ap-ins [data-ap-approve]'):null; if(!b) return;
    e.preventDefault(); e.stopPropagation(); Promise.resolve(apDecide(b.getAttribute('data-ap-approve'),'approved')).catch(err => globalThis.hatiQuiet?.('views/approvalsview:load (4)', err));
  });
}
/* THE SORT, AT THE CHIP ROW'S END: one listener on the document, bound once
   (the head keeps the page's own parts standing through a recount; the old
   listener on the select itself is gone) */
if(typeof document!=='undefined'&&document.addEventListener&&typeof window!=='undefined'&&!window._apSortWired){
  window._apSortWired=true;
  document.addEventListener('change',e=>{
    const s=e.target; if(!s||s.id!=='ap-sort') return;
    _apSort=AP_SORTS.includes(s.value)?s.value:'wait';
    renderApprovalsPage();
    if(typeof placeSave==='function') placeSave();
  });
}
Object.assign(window,{apnLandRow,apnPeekOpen,apnPeekRowOf,apnPeekPages,apnPeekLinkHtml,apnPeekOf,apnPeekNotes,apnPeekDossier,APN_PK_LAND_TOP,apnKeyOf,apnDepRows,apnStdRows,apnPiles,apnPileRowHtml,apnPileAct,apnPileOpen,apnDepPanelHtml,apnStdPanelHtml,apnPilePanel,AP_TABS,apTab,apSetTab,apWorkRows,apRowTab,apWhyHtml,apWaitsShort,apTurnText,apKindHtml,
  apOtherSignRows,apSignIdle,apRulesSay,apApproverMe,apSignAway,apSignRuleHtml,AP_SORTS,AP_SORT_WORDS,AP_SINCE_WORDS,apSortRows,apWhyLines,apForWho,apDayAfter,apTurnHtml,apSinceLook,apAskedByText,apWhySentence,apLeadJlHtml,apForPillHtml,apSay,apPaintHead,apSaWaiting,apApprovalRows,apSignatureRows,approvalsDoorCount,renderApprovalsPage,apOpenSigning,
  apInsSeat,apLeadHtml,apInsActs,apInsPaint,apnLeadHtml,apnRender,apnRowHtml,apnDoneRows,apMayDecide,apDecide,apWhatHtml,apWhatParts,apWhatBrief,
  AP_LATE_DAYS,apLate,apRowsShown,apUndo,apMayUndo,apApprovedPillHtml,apDoneLineHtml,
  apnRuleStepOf,apnRuleRemind,apnPileStatusOf,apnDepWords,apnSumFree,AP_VIEWS,AP_F_DEF,apListAtRest,apBook,apStreamName,apRowWords,apListNow,apTabs,apFilters,apSortHtml,apHeadRegister,apPlace,apPlacePut,apShowRow,apPaintList,apListWire});
