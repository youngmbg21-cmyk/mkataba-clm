/* ============================================================================
   THE PHONE — one contract.

   Read js/mobile.js first. This file is the contract screen (Document / Key
   terms / History), the sticky next-action bar, the overflow sheet, the share
   sheet and the renumber preview.

   WHAT IT DOES NOT DECIDE, and this is the whole design:

     · what the next action IS — wsNextAction(c), the same function the desktop
       action bar reads. Six labels, one authority. A phone that worked out its
       own next step would eventually offer the seal in the middle of a
       negotiation, which is precisely the mistake that function exists to stop.
     · whether the document may be edited or renumbered — negoRenumberBlocked()
       and the executed check the server already enforces. The phone HIDES; the
       server REFUSES. If those two ever disagree, the server is right and this
       screen is a bug.
     · what the history says — negoTimeline(c), rendered here as sentences and
       grouped by the same event kinds the desktop's timeline uses.
     · whether the record is intact — negoIntegrityReport(c), which recomputes
       every fingerprint. The phone prints the verdict; it never forms one.
     · what a share link may do — the server enforces purpose. This sheet picks
       one of three and says plainly what each cannot do.
   ============================================================================ */

/* The contract this screen is about: the app's own idea of it, so opening one
   on the phone and widening the window lands on the same record. */
function mContract(){
  const id = state.activeId;
  return (id && typeof getContract==='function') ? getContract(id) : null;
}

/* Executed means sealed, and sealed means no seat edits it — not this one, not
   the desktop, not the counterparty. Read from the record the same way the
   status chip reads it. */
function mLocked(c){ return !!(c && c.status==='Signed'); }

/* ------------------------------------------------------------- THE HEADER --*/
function mContractHeadHtml(c){
  const s = mS();
  const tab = k => `<button class="m-ctab${s.tab===k?' on':''}" data-m-ctab="${k}">`;
  const party = (typeof cParty==='function' ? cParty(c) : c.counterparty) || i18t('home_no_counterparty_yet');
  /* THE NEW LOOK (round 8, the admin's own switch): the black bar — back, the agreement, its state in amber words;
     the tabs stay under it, underlined, and More keeps its place at the bar's end */
  if(typeof window.newLookOn==='function' && window.newLookOn()){
    /* the state word is the phone's own pill's (mPill: the one reading), said as words */
    const word = String(mPill(c)).replace(/<[^>]*>/g,'').trim();
    return `<div class="m-nl-cbar">
        <button class="m-head-btn" data-m-act="back" aria-label="${i18t('m_back')}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
        <span class="m-nl-cname">${mEsc(c.name||(window.contractRef?contractRef(c):c.id))}</span>
        <span class="m-nl-cst">${mEsc(word)}</span>
        <button class="m-head-btn" data-m-act="overflow" aria-label="${i18t('mc_more_actions')}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/></svg></button>
      </div>
      <div class="m-nl-ctabs">
        ${tab('det')}${i18t('tab_details')}${mDetCountHtml(c)}</button>
        ${tab('doc')}${i18t('tab_document')}</button>
        ${tab('terms')}${i18t('tab_overview')}</button>
        ${tab('oblig')}${i18t('tab_obligations')}${mObligCountHtml(c)}</button>
        ${tab('hist')}${i18t('tab_history')}</button>
      </div>`;
  }
  return `
    <div class="m-pagehead" style="padding:var(--s-2) var(--s-2) 0">
      <div style="display:flex;align-items:center;gap:2px;padding-bottom:var(--s-2)">
        <button class="m-head-btn" data-m-act="back" aria-label="${i18t('m_back')}" style="color:var(--accent-ink-700)">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
        </button>
        <div style="flex:1;min-width:0">
          <div style="font-size:var(--t-section);font-weight:var(--w-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${mEsc(c.name||(window.contractRef?contractRef(c):c.id))}</div>
          <div style="display:flex;align-items:center;gap:var(--s-2);margin-top:1px">
            ${mPill(c)}
            <span style="flex:1;min-width:0;font-size:var(--t-card);color:var(--color-neutral-600);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${window.refHtml?refHtml(c):mEsc(c.id)} · ${mEsc(party)}</span>
          </div>
          ${mDeskLineHtml(c)}
        </div>
        <button class="m-head-btn" data-m-act="overflow" aria-label="${i18t('mc_more_actions')}">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/></svg>
        </button>
      </div>
      <div style="display:flex">
        ${tab('det')}${i18t('tab_details')}${mDetCountHtml(c)}</button>
        ${tab('doc')}${i18t('tab_document')}</button>
        ${tab('terms')}${i18t('tab_overview')}</button>
        ${tab('oblig')}${i18t('tab_obligations')}${mObligCountHtml(c)}</button>
        ${tab('hist')}${i18t('tab_history')}</button>
      </div>
    </div>`;
}

/* ---------------------------------------------------- THE OBLIGATIONS TAB --*/
/* ---- THE PROMISES, IN YOUR POCKET (upgrade 7, 18 Sep 2026) ----
   The obligations system is the best object in the product for the person who
   is not at a desk: it knows what each side promised, when it is due, who owes
   it, how much it is worth, what is chained behind it and which document has
   to be on file. The phone knew none of it — no tab, no row, no count; the
   word appeared nowhere in the four mobile files. The owner who reads a
   contract outside the depot on his phone is the exact person who needs to
   know a rebate claim is seventeen days late.

   NOTHING NEW IS READ OR COMPUTED. Every reading below is the desktop's own,
   shared between the two shells exactly as the rest of this file shares
   hmDashSlices and regFiltered: obligationTabState for the count,
   obligationBand for the piles, obState, obligationDue, obligationOwner,
   obligationIsTheirs, obligationAmount, obligationBlocked. This is a RENDERER,
   which is why it had to be written at all — a fix in a shared function
   reaches both shells and a desktop renderer does not.

   TWO VERBS, AND THEY ARE THE DESKTOP'S OWN. Chase them and Mark done press
   obligationChase and the openObligationDone/toggleObligation pair the
   contract room's own tab presses — the same funnel, the same guards, the
   same audit line, the same repaint. The phone files no negotiation CHANGE of
   its own and that rule is untouched; an obligation is not a change to the
   wording, and "the rebate claim is seventeen days late" is exactly the fact
   somebody away from a desk has to be able to act on.
   A VERB THAT CANNOT WORK IS NOT DRAWN: the chase refuses an obligation that
   is ours or already done, so it is offered only where it would really go out.
   THE REQUIRED DOCUMENTS RIDE IN ON THE SAME LIST — a document obligation IS
   an ordinary obligation carrying a `doc` shape, so it was already in this
   list; what it gains here is its own state line, in the desktop table's own
   tones. Each reading is guarded: this file is staged without
   js/obligations.js. */
const M_OB_DOC_TONE = { lapsed:'ruby', missing:'ruby', soon:'amber', held:'' };
const M_OB_BANDS = ['overdue','waiting','held','month','later','done'];   /* 'held': its deal on hold (owner, 30 Nov 2026) */
const mObligList = c => ((c && c.obligations) || []);
/* ---- THE PHONE'S OWN DETAILS PAGE (owner picked "B", 12 Oct 2026) ----
   One column: the count and its bar, then the boxes by section with the
   sections still owing something first, then Fill the document and See the
   document. THE READING IS THE DESKTOP'S (detailsOf) AND SO IS EVERY WRITER:
   the contract's details are the Overview card's `data-kt` boxes
   (wireKeyTerms), a paper blank is `data-blankf` (wireBlankForm), a company
   form's field is `data-tplf` (tplFormCommit) — so an answer typed here is
   the same answer the computer shows. */
/* THE PAPER'S BLANKS WAIT FOR THE NEGOTIATION, ON THE PHONE TOO (the owner's answer Q3, 1 Dec 2026; the computer's
   Dossier since #1144, pd2DetailsHtml): while a change is open (pd2FillHeldWhy 'open') the paper's blanks are not
   listed, not counted and take no answer — one quiet line says how many wait; the deal's own details (party, value,
   start day, an NDA's facts — not words on the paper) stay boxes. Settled, the list is back. The reading is detailsOf,
   narrowed here once, so the tab's number, the head's count and the boxes agree. */
const mDetOnPaper=x=>x&&x.kind!=='kt'&&x.kind!=='nda';
function mDetRead(c){
  let d=null; try{ d=(typeof detailsOf==='function')?detailsOf(c):null; }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mDetRead (1)', _); d=null; }
  if(!d) return { d:null, waits:0 };
  let held=''; try{ held=(typeof window.pd2FillHeldWhy==='function')?window.pd2FillHeldWhy(c):''; }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mDetRead (2)', _); held=''; }
  if(held!=='open'||!d.live) return { d, waits:0 };
  const waits=d.items.filter(x=>mDetOnPaper(x)&&x.open).length;
  const items=d.items.filter(x=>!mDetOnPaper(x));
  return { d:Object.assign({},d,{ items, all:items.length, left:items.filter(x=>x.open).length, held:true }), waits };
}
function mDetCountHtml(c){
  const d=mDetRead(c).d;
  return (d&&d.left)?`<span class="m-ctab-n">${d.left}</span>`:'';
}
function mDetBoxHtml(c, x, bmap){
  const IN='width:100%;height:44px;padding:0 12px;font:inherit;font-size:16px;border:var(--fld-edge);border-bottom:'+(x.open?'1px solid var(--st-amber-line)':'var(--fld-under)')+';border-radius:var(--fld-r);background:var(--fld-bg);color:var(--color-text)';
  if(x.kind==='kt'){
    /* A TERM FIXED BY THE FIRST SIGNATURE IS ITS ANSWER, NEVER A BOX (Deep Check R29-1): the computer's own reading
       (paperTermFrozen — the printed terms of a paper drawn from the record, and the value on every paper); the server
       refuses the change, so a box here took an answer the save threw away. The reason is said under it (no hover). */
    if(typeof paperTermFrozen==='function'&&paperTermFrozen(c,x.key)){
      const v=x.key==='party'?((typeof contractParty==='function'?contractParty(c):'')||c.party||'')
        :x.key==='counterparty'?(c.counterparty||'')
        :x.key==='value'?(Number(c.value)>0?(typeof mMoney==='function'?mMoney(c):String(c.value)):'')
        :((c.fields&&c.fields.effDate)||'');
      return `<div style="font-size:16px">${mEsc(String(v||'').trim()||'\u2014')}</div><div class="m-note" style="margin-top:2px">${mEsc(i18t('ov_paper_frozen'))}</div>`;
    }
    if(x.key==='party') return `<input type="text" data-kt="party" value="${mEsc(c.party||'')}" placeholder="${mEsc((typeof contractParty==='function'?contractParty(c):'')||'')}" style="${IN}">`;
    if(x.key==='counterparty') return `<input type="text" data-kt="counterparty" value="${mEsc(c.counterparty||'')}" style="${IN}">`;
    /* base pay and an NDA's facts are confirmed through their own doors on a computer (round 8) */
    if(x.key==='value'&&typeof fxIsPay==='function'&&fxIsPay(c)) return `<div class="m-note">${mEsc(i18t('det_on_computer'))}</div>`;
    if(x.key==='value') return `<input type="text" inputmode="numeric" data-kt="value" value="${(Number(c.value)>0)?mEsc(Number(c.value).toLocaleString(typeof jxLocale==='function'?jxLocale():undefined)):''}" placeholder="0" style="${IN}">`;
    if(x.key==='effDate') return `<input type="date" data-kt="effDate" value="${mEsc((c.fields&&c.fields.effDate)||'')}" style="${IN}">`;
    return '';
  }
  if(x.kind==='nda') return `<div class="m-note">${mEsc(i18t('det_on_computer'))}</div>`;
  if(x.kind==='tplf'){
    const form=c.templateForm||{}; const idx=(form.fields||[]).findIndex(f=>f&&String(f.fieldKey)===x.key);
    if(idx<0) return '';
    /* THE FORM AS THE PAPER ANSWERS IT, AND NO LIVE BOX ON A FORM THAT TAKES NO ANSWER (Deep Check round 26, fresh eyes):
       on a negotiated, signed or sealed paper tplFormCommit keeps nothing, so the box is its answer in words — the one
       Fill in kept on the paper (templateFormAnswered) — and filling in is the computer's Fill in on the paper */
    const vals=(typeof templateFormAnswered==='function')?templateFormAnswered(form,c.fills).values:(form.values||{});
    if(typeof tplFormLocked==='function'&&tplFormLocked(c)){ const v=String(vals[x.key]==null?'':vals[x.key]).trim();
      return v?`<div style="font-size:16px">${mEsc(v)}</div>`:`<div class="m-note">${mEsc(i18t('det_on_computer'))}</div>`; }
    if(typeof tplFormInputHtml!=='function') return '';
    return tplFormInputHtml(form.fields[idx], vals[x.key], idx).replace(/style="[^"]*"/,`style="${IN}"`);
  }
  const b=bmap.get(x.key); if(!b) return '';
  const type=b.type==='date'?'date':(b.type==='number'?'number':'text');
  return `<input type="${type}" data-blankf="${mEsc(b.key)}" value="${mEsc(b.value==null?'':b.value)}" placeholder="${mEsc(b.ph||'')}" style="${IN}">`;
}
/* the paper's blanks that wait for the negotiation: one quiet line, no button (the computer's pd2_dx_after · pd2_dx_after_w) */
function mDetWaitHtml(waits){
  return waits?`<div class="m-card" data-m-det-wait style="margin:0 var(--s-3) var(--s-3);padding:var(--s-3) var(--s-4)">
      <div style="font-weight:var(--w-strong)">${mEsc(i18tn('pd2_dx_after',waits,{n:waits}))}</div>
      <div class="m-note" style="margin-top:4px">${mEsc(i18t('pd2_dx_after_w'))}</div></div>`:'';
}
function mDetHtml(c){
  const R=mDetRead(c), d=R.d, waits=R.waits;
  const may=(typeof canEdit!=='function'||canEdit())&&!mLocked(c);
  /* ONLY THE PAPER'S BLANKS OWED, WHILE A CHANGE IS OPEN, IS THE WAIT LINE (fresh-eyes check, 3 Dec 2026): mDetRead takes
     them out, so nothing was left and the page said "Jambo has nothing to suggest" (a Viewer too) — the computer's
     pd2DetailsHtml says "N to fill in · after the negotiation", and so does the phone, for every seat (no button on it) */
  if(d&&d.live&&!d.all&&waits) return `<div class="m-scroll" id="m-det">${mDetWaitHtml(waits).replace('margin:0 var(--s-3) var(--s-3)','margin:var(--s-3)')}</div>`;
  /* a Viewer is told the true reason, not "nothing to suggest" (Round C) */
  if(d&&d.live&&d.all&&typeof window.mayActOn==='function'&&!window.mayActOn(c)) return `<div class="m-scroll"><div class="m-card" style="margin:var(--s-3);padding:var(--s-4)"><div class="m-note">${mEsc(i18t('viewer_reads_only'))}</div></div></div>`;
  if(!d||!d.live||!d.all||!may) return `<div class="m-scroll"><div class="m-card" style="margin:var(--s-3);padding:var(--s-4)"><div class="m-note">${mEsc(i18t(d&&d.all&&!d.left?'det_all_filled':'det_jambo_none'))}</div></div></div>`;
  const bs=(typeof contractBlanks==='function')?(contractBlanks(c)||[]):[];
  const bmap=new Map(bs.map(b=>[String(b.key),b]));
  const secs=(typeof detailsSections==='function'?detailsSections(d):[]).slice().sort((a,b)=>(b.left>0)-(a.left>0));
  const done=d.all-d.left, pct=Math.round(done*100/d.all);
  const owesFill=!!(c.templateForm&&typeof tplFormPending==='function'&&tplFormPending(c));
  /* the one quiet line, no button (the computer's pd2_dx_after · pd2_dx_after_w) */
  const wait=mDetWaitHtml(waits);
  return `<div class="m-scroll" id="m-det">
    <div class="m-card" style="margin:var(--s-3);padding:var(--s-3) var(--s-4)">
      <div style="display:flex;align-items:center;gap:8px"><span style="flex:1;font-weight:var(--w-strong)">${mEsc(i18t('det_head'))}</span>
        <span data-m-det-count style="font-size:var(--t-card);color:${d.left?'var(--color-neutral-600)':'var(--st-green-fg)'}">${mEsc(i18t('det_n_of_m',{ done, all:d.all }))}</span></div>
      <div style="height:4px;border-radius:999px;background:var(--color-bg);overflow:hidden;margin-top:8px"><i style="display:block;height:100%;width:${pct}%;background:var(--accent-fill)"></i></div>
    </div>
    ${secs.map(g=>`<div class="m-card" style="margin:0 var(--s-3) var(--s-3);padding:var(--s-3) var(--s-4)">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><span style="flex:1;font-weight:var(--w-strong)">${mEsc(g.name)}</span>
        <span style="font-size:var(--t-card);color:${g.left?'var(--st-amber-fg)':'var(--st-green-fg)'}">${mEsc(g.left?i18tn('det_left_n',g.left,{n:g.left}):i18t('det_sec_done'))}</span></div>
      ${g.items.slice().sort((a,b)=>(b.open?1:0)-(a.open?1:0)).map(x=>{ const box=mDetBoxHtml(c,x,bmap); return box?`<label style="display:block;margin-bottom:12px"><span style="display:block;font-size:14px;font-weight:var(--w-strong);margin-bottom:4px">${mEsc(x.label)}</span>${box}</label>`:''; }).join('')}
    </div>`).join('')}
    ${wait}
    <div style="display:flex;flex-direction:column;gap:8px;margin:0 var(--s-3) var(--s-6)">
      ${c.templateForm&&!d.held&&!(typeof tplFormLocked==='function'&&tplFormLocked(c))?`<button class="m-btn m-btn-primary" data-m-det="fill"${owesFill?'':' disabled'}>${mEsc(i18t('tl_fill_doc'))}</button>`:''}
      <button class="m-btn" data-m-det="see">${mEsc(i18t('det_see_doc'))}</button>
    </div>
  </div>`;
}
function mDetWire(root){
  const c=mContract(); if(!c||!root.querySelector('#m-det')) return;
  if(typeof wireKeyTerms==='function') try{ wireKeyTerms(c); }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mDetWire (1)', _);}
  if(typeof wireBlankForm==='function') try{ wireBlankForm(c, root.querySelector('#m-det')); }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mDetWire (2)', _);}
  root.querySelectorAll('#m-det [data-tplf]').forEach(el=>el.addEventListener('change',()=>{
    if(typeof tplFormCommit==='function') tplFormCommit(c, Number(el.getAttribute('data-tplf')), el.value);
  }));
  /* the count and the tab's number follow the answer, without redrawing the box under the thumb */
  root.querySelectorAll('#m-det input, #m-det select').forEach(el=>el.addEventListener('change',()=>setTimeout(()=>{
    const d=mDetRead(c).d; if(!d) return;
    const n=root.querySelector('[data-m-det-count]'); if(n) n.textContent=i18t('det_n_of_m',{ done:d.all-d.left, all:d.all });
    const t=root.querySelector('[data-m-ctab="det"]'); if(t) t.innerHTML=mEsc(i18t('tab_details'))+mDetCountHtml(c);
    const f=root.querySelector('[data-m-det="fill"]'); if(f) f.disabled=!(c.templateForm&&typeof tplFormPending==='function'&&tplFormPending(c));
  },0)));
  root.querySelector('[data-m-det="fill"]')?.addEventListener('click',()=>{
    if(typeof tplFormApply==='function'&&tplFormApply(c)&&window.toast) toast(i18t('det_filled_toast'),'ok');
    mS().tab='doc'; mRender();
  });
  root.querySelector('[data-m-det="see"]')?.addEventListener('click',()=>{ mS().tab='doc'; mRender(); });
}
function mObligCountHtml(c){
  if(typeof obligationTabState!=='function') return '';
  let st; try{ st=obligationTabState(c); }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mObligCountHtml', _); return ''; }
  if(!st.open) return '';
  /* Amber only when something is overdue — the desktop tab's own rule, and the
     sidebar counts' before it. A count that is always coloured is not read. */
  return `<span class="m-ctab-n${st.overdue?' is-late':''}">${st.open}</span>`;
}
function mObligRowHtml(o, c, i){
  const esc=mEsc;
  const band = (typeof obligationBand==='function') ? obligationBand(o, c) : 'later';
  const due = (typeof obligationDue==='function') ? obligationDue(o) : (o&&o.due);
  const theirs = (typeof obligationIsTheirs==='function') ? obligationIsTheirs(o) : false;
  const who = (typeof obligationOwner==='function') ? (obligationOwner(o, c)||'') : '';
  /* THE FIGURE IS PRINTED BY THE PRODUCT'S OWN PRINTER, in the contract's own
     currency — a bare 840000 beside a promise is not money, it is a number. */
  const amt = (typeof obligationAmount==='function') ? obligationAmount(o) : null;
  const money = (typeof obligationMoneyVisible==='function') ? obligationMoneyVisible() : false;
  const amtText = (amt!=null && typeof obligationMoneyText==='function') ? obligationMoneyText(amt, c) : (amt==null?'':String(amt));
  const day = iso => iso
    ? new Date(String(iso)+'T00:00:00').toLocaleDateString(langLocale(),{day:'2-digit',month:'short',year:'numeric'})
    : '';
  const when = day(due) || i18t('ob_no_date');
  const tone = band==='overdue' ? 'var(--st-ruby-fg)' : (band==='waiting'||band==='held') ? 'var(--color-neutral-500)' : 'var(--color-neutral-600)';
  /* ---- THE DOCUMENT LINE, where this promise is a piece of paper ---- */
  let docLine='';
  if(o && o.doc && typeof obligationDocState==='function'){
    let st=''; try{ st=obligationDocState(o)||''; }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mObligRowHtml', _); st=''; }
    const until=(typeof obligationDocUntil==='function')?obligationDocUntil(o):'';
    const file=(typeof obligationDocFile==='function')?obligationDocFile(o):'';
    const dtone=M_OB_DOC_TONE[st];
    const good = until
      ? (st==='lapsed' ? i18t('ov_doc_lapsed',{date:day(until)}) : i18t('m_ob_doc_good',{date:day(until)}))
      : i18t(st==='missing'?'ov_doc_never':'ov_doc_unsaid');
    docLine=`<div class="m-ob-doc" data-m-ob-doc="${esc(st)}" style="margin-top:2px;font-size:var(--t-meta);line-height:1.45;color:${
      dtone?`var(--st-${dtone}-fg)`:'var(--color-neutral-600)'}">${esc(good)}${file?' \u00b7 '+esc(file):''}</div>`;
  }
  /* ---- THE TWO VERBS, the desktop's own ---- */
  const may = (typeof canEdit!=='function') || canEdit();
  const done = o && o.status==='done';
  const acts=[];
  /* a deal on hold chases nobody (the route refuses it): no Chase is drawn there (owner, 30 Nov 2026) */
  if(may && theirs && !done && band!=='held' && typeof obligationChase==='function')
    acts.push(`<button type="button" class="m-ob-act" data-m-ob-chase="${esc(String((o&&o.id)||''))}">${esc(i18t('ov_doc_chase'))}</button>`);
  if(may)
    acts.push(`<button type="button" class="m-ob-act" data-m-ob-done="${i}">${esc(i18t(done?'ob_reopen':'ob_mark_done'))}</button>`);
  const row = acts.length
    ? `<div class="m-ob-acts" style="display:flex;gap:10px;margin-top:6px">${acts.join('')}</div>` : '';
  return `<div class="m-ob-row" style="padding:10px 0;border-top:1px solid var(--color-divider)">
    <div style="font-size:var(--t-card);line-height:1.45">${esc(String((o&&o.desc)||'').trim()||i18t('ob_no_wording'))}</div>
    <div style="display:flex;align-items:baseline;gap:8px;margin-top:3px;font-size:var(--t-meta);color:${tone}">
      <span>${esc(when)}</span>
      <span style="color:var(--color-neutral-500)">${theirs?esc(i18t('ob_side_theirs')):esc(i18t('ob_side_ours'))}${who?' \u00b7 '+esc(who):''}</span>
      ${(money&&amt!=null)?`<span style="margin-left:auto;font-family:var(--font-mono)">${esc(amtText)}</span>`:''}
    </div>${docLine}${row}</div>`;
}
function mObligHtml(c){
  const list = mObligList(c);
  /* IN THE TAB'S OWN SCROLLER, like Document, Overview and History (11 Oct
     2026): drawn straight into the flex column, each card was squeezed to fit
     the screen and its overflow:hidden cut the Chase / Mark done row in half —
     and a long list could not be scrolled at all. */
  if(!list.length) return `<div class="m-scroll"><div class="m-card" style="margin:var(--s-4);padding:16px">
    <p style="margin:0;font-size:var(--t-card);color:var(--color-neutral-600);line-height:1.5">${mEsc(i18t('ob_none_tracked'))}</p></div></div>`;
  const band = o => (typeof obligationBand==='function') ? obligationBand(o, c) : 'later';
  let html = '';
  for(const k of M_OB_BANDS){
    const rows = list.filter(o => band(o)===k);
    if(!rows.length) continue;          /* an empty band draws nothing — the desktop's own rule */
    html += `<div class="m-card" style="margin:var(--s-4) var(--s-4) 0;padding:12px 14px">
      <div style="font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-600)">${
        mEsc(i18t('ob_band_'+k))} · ${rows.length}</div>
      ${rows.map(o=>mObligRowHtml(o, c, list.indexOf(o))).join('')}</div>`;
  }
  return `<div class="m-scroll">${html}<div style="height:var(--s-4)"></div></div>`;
}

/* ------------------------------------------------------- THE DOCUMENT TAB --*/

/* Three notices, at most one of which is ever true at a time.

   The gap notice is offered only where renumbering is actually possible.
   negoRenumberBlocked answers that — 'locked' for an executed contract (and for
   a contract that numbers live), 'table' while there are changes on the table —
   and this reads its answer rather than guessing from the status. */
/* ---- THE INTERNAL REVIEW, ON A PHONE ----
   READ ONLY, AND IT SAYS SO. The phone shell files no changes of its own — that
   is deliberate and documented — and a verdict is a change to what may leave
   the building, so it belongs on the same side of that line. What a phone MUST
   carry is the fact: a person who opens a contract on the train has to be able
   to see that three of their redlines are sitting with their boss, and that two
   more are being held back and will not go out. A screen that stayed silent
   about a hold would have them believe they had sent something they had not.

   Drawn from reviewState and reviewHeldIds — the same two functions the
   workbench reads, so the phone and the desk cannot disagree. */
function mReviewNoticeHtml(c){
  if(!window.reviewState) return '';
  /* Clearable here too, and by the same session-only rule — the phone has less
     room than the desk, not more. reviewBannerCleared is the one flag, so a
     notice cleared on the desk is cleared here for that sitting. */
  if(window.reviewBannerCleared && reviewBannerCleared(c)) return '';
  let st=null; try{ st=reviewState(c); }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mReviewNoticeHtml', _); return ''; }
  const held=(window.reviewHeldIds?reviewHeldIds(c).size:0);
  if(st.phase!=='yours' && st.phase!=='waiting' && !held) return '';
  /* NAMED ONLY WHERE THIS READER IS IN THAT REVIEW — the same rule the desk
     applies. `st.rv` is whichever review leads; on the waiting side that can be
     somebody else's, and the phone was printing their reviewer's name to
     anyone. */
  const seen = !window.reviewMaySee || reviewMaySee(st.rv);
  const line = st.phase==='yours' ? i18t('rv_phone_yours',{who:st.rv.by})
    : st.phase==='waiting' ? (seen ? i18t('rv_phone_waiting',{who:st.rv.reviewer.name})
                                   : i18t('rv_waiting_title_anon'))
    : '';
  const bits=[];
  if(line) bits.push(`<div style="font-size:16px;font-weight:var(--w-strong);color:var(--st-amber-fg)">${mEsc(line)}</div>`);
  if(held) bits.push(`<div class="m-note" style="margin-top:3px">${mEsc(i18tn('rv_phone_held',held,{n:held}))}</div>`);
  if(st.phase==='yours') bits.push(`<div class="m-note" style="margin-top:3px">${mEsc(i18t('rv_phone_desktop'))}</div>`);
  return `<div class="m-notice" style="display:flex;align-items:flex-start;gap:var(--s-2);background:var(--st-amber-bg);border-color:var(--st-amber-line)">
    <span style="flex:1;min-width:0">${bits.join('')}</span>
    <button type="button" data-m-rv-clear aria-label="${mEsc(i18t('rv_clear_banner'))}"
      style="flex:none;font:inherit;font-size:var(--t-page);line-height:1;border:0;background:transparent;color:inherit;opacity:.65;padding:2px var(--s-1)">&times;</button>
  </div>`;
}

/* ---- THE DESK, ON THE SCREEN WITH THE LEAST ROOM ON IT ----
   One line and one face under the contract's name, and no way to manage
   anything: rearranging a desk is a desk-sized job. What a phone must carry is
   the FACT — that this negotiation belongs to somebody, and whether that
   somebody is you — because a person who opens a contract on the train and
   finds the verbs missing needs the sentence, not a mystery.

   A lead and a contributor get the quiet line. A reader gets the amber one with
   the one button they have, exactly as the workbench does; mDeskNoticeHtml is
   the phone's own drawing of deskNoticeHtml's state, sharing the model rather
   than the markup, because the two shells legitimately look different. */
function mDeskLineHtml(c){
  if(!window.deskIsOpen) return '';
  /* ---- AND WHEN NOBODY IS ASSIGNED, IT SAYS SO (13 Aug 2026) ----
     The desktop chip's empty state stopped being a "Start negotiation" button
     and became a plain statement; this line is the phone's drawing of the
     same fact, so it says the same thing. It was silent here before, which
     was defensible while the desktop's version was a control the phone
     deliberately did not offer — and is not, now that both are statements.
     No face: there is nobody to draw. Not on an executed contract, for the
     same reason the desktop leaves it out — "yet" is untrue once the paper is
     signed. */
  if(!deskIsOpen(c)){
    if(c && (c.status==='Signed' || (window.negoExecuted && negoExecuted(c)))) return '';
    return `<div class="m-note" style="margin-top:2px">${mEsc(i18t('dk_none_yet'))}</div>`;
  }
  const role=window.deskRole?deskRole(c):null;
  const lead=deskLead(c)||{name:''};
  if(!role) return '';
  const word=role==='lead'?i18t('dk_you_lead')
    :role==='contributor'?i18t('dk_you_contribute',{who:lead.name})
    :i18t('dk_who_leads',{who:lead.name});
  return `<div class="m-note" style="display:flex;align-items:center;gap:6px;margin-top:2px">
    <span class="dk-face" style="width:18px;height:18px;font-size:8px">${mEsc(deskInitials(lead.name))}</span>
    <span>${mEsc(word)}</span></div>`;
}
function mDeskNoticeHtml(c){
  if(!window.deskIsOpen || !deskIsOpen(c)) return '';
  /* only while the desk rule is on, as the computer's band (deskNoticeHtml; owner, 30 Nov 2026) */
  if(typeof window.deskEnforced!=='function' || !deskEnforced()) return '';
  /* THE SEAT, as the computer's band asks it (deskHasSeat): a reviewer named on this negotiation is not told to ask to join */
  if(typeof window.deskHasSeat!=='function' || deskHasSeat(c)) return '';
  const lead=deskLead(c)||{name:''};
  const asked=window.deskJoinPendingFor?deskJoinPendingFor(c):null;
  return `<div class="m-notice" style="display:flex;align-items:flex-start;gap:var(--s-2);background:var(--st-amber-bg);border-color:var(--st-amber-line)">
    <span style="flex:1;min-width:0">
      <div style="font-size:var(--t-card);font-weight:var(--w-strong);color:var(--st-amber-fg)">${mEsc(i18t('dk_reading',{who:lead.name}))}</div>
      <div class="m-note" style="margin-top:3px">${mEsc(asked?i18t('dk_asked_already'):i18t('dk_phone_ask'))}</div>
    </span>
    ${asked?'':`<button type="button" data-dk-join="1" style="flex:none;font:inherit;font-size:var(--t-body);font-weight:var(--w-title);
      border:1.5px solid currentColor;background:transparent;color:inherit;border-radius:var(--radius);padding:5px 11px">${mEsc(i18t('dk_ask_to_join'))}</button>`}
  </div>`;
}

function mDocNoticesHtml(c){
  /* The review line rides ABOVE the numbering notices and outside the early
     returns below: an executed contract has no review to run, but a contract
     whose numbers are live still very much can, and the old structure would
     have swallowed the notice on the first branch that matched. */
  /* The desk's band shares the review's slot here too — same rule as the
     workbench (rlOneNoticeHtml), and the phone has less room than the desk, not
     more. Most restrictive first: a review hold is a refusal you can act on. */
  const rv = mLocked(c) ? '' : (mReviewNoticeHtml(c) || mDeskNoticeHtml(c));
  if(mLocked(c)) return `
    <div class="m-notice" style="background:var(--st-gray-bg);border-color:var(--st-gray-line)">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
      <span style="font-size:var(--t-card);color:var(--color-neutral-700);line-height:1.45">${i18t('mc_executed_sealed')}</span>
    </div>`;

  const blocked = (typeof negoRenumberBlocked==='function') ? negoRenumberBlocked(c) : 'locked';
  if(blocked==='locked' && typeof negoLiveNumbered==='function' && negoLiveNumbered(c)) return rv + `
    <div class="m-notice" style="background:var(--st-steel-bg);border-color:var(--st-steel-line)">
      <span style="width:8px;height:8px;border-radius:50%;background:var(--st-steel-dot);flex:none"></span>
      <span style="font-size:var(--t-card);color:var(--st-steel-fg);line-height:1.45">${i18t('mc_numbers_live')}</span>
    </div>`;
  if(blocked) return rv;

  let plan = null;
  try{ plan = (typeof negoRenumberPlan==='function') ? negoRenumberPlan(c) : null; }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mDocNoticesHtml', _); plan=null; }
  const moves = plan && Array.isArray(plan.moves) ? plan.moves.filter(mv=>mv && mv.from!==mv.to) : [];
  if(!moves.length) return rv;
  if(typeof window.mayActOn==='function' && !window.mayActOn(c)) return rv;   // Renumber is an edit; a Viewer is not offered it (Round C)
  const refs = (plan && Array.isArray(plan.refs) ? plan.refs.length : 0);
  return rv + `
    <div class="m-notice" style="display:block;background:var(--st-amber-bg);border-color:var(--st-amber-line)">
      <div style="font-size:16px;font-weight:var(--w-strong);color:var(--st-amber-fg)">${i18t('mc_numbering_gap')}</div>
      ${''/* in the reader's language (Deep Check FE29-2, fresh eyes): this line was English on a Swedish screen */}
      <div class="m-note" style="margin-top:3px">${mEsc([i18tn('mc_gap_old',moves.length,{n:moves.length}), refs?i18tn('mc_gap_refs',refs,{n:refs}):''].filter(Boolean).join(' '))}</div>
      <button class="m-btn" style="margin-top:10px;border-color:var(--st-amber-fg);color:var(--st-amber-fg)" data-m-act="renumber">${i18t('mc_renumber')}</button>
    </div>`;
}

/* ---- AND THE PHONE'S NOTICES CAME OFF THE TOP OF THE CONTRACT TOO ----
   They were drawn in flow, above .m-paper, which on a single-column screen is
   exactly the band the desktop was asked to lose (Young, 12 Aug 2026). They
   float bottom-right now, folded behind one bell, clear of the Copilot
   launcher — and they share the DESKTOP's fold state (rlNoticesFolded), so a
   contract whose notices a reader has put away stays that way whichever shell
   they open it in. One mechanism, two shells, no second notice system.

   Not the desktop's markup, though: a 42px bell and 12px type are a desk's
   measurements. This is the phone's own drawing of the same idea, which is the
   arrangement mDeskNoticeHtml already uses for the desk band. */
function mNoticeStackHtml(c){
  const cards = mDocNoticesHtml(c);
  if(!cards) return '';
  const id = mEsc(String((c && c.id) || ''));
  const folded = (typeof rlNoticesFolded==='function') ? rlNoticesFolded(c) : true;
  if(folded) return `<div class="m-notices" id="m-notices">
    <button type="button" class="m-notices-fab" data-rl-notices-open="${id}"
      aria-label="${mEsc(i18t('ng_notices_fab'))}"><svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><use href="#i-bell"/></svg><span class="m-notices-dot"></span></button>
  </div>`;
  return `<div class="m-notices m-notices-open" id="m-notices">
    <button type="button" class="m-notices-min" data-rl-notices-min="${id}">${mEsc(i18t('ng_notices_min'))} &#9662;</button>
    ${cards}
  </div>`;
}
/* ---- THE PAPER IS READ HERE, NEVER TYPED INTO (owner, 9 Oct 2026) ----
   The Document tab is never edited: blanks are filled from the side panel's
   form on a computer, and the paper shows the answers. docBody draws a Draft's
   blanks as boxes for the desktop's listeners, and the phone wires none — so a
   box here took the typing and lost it without a word. Every box becomes the
   answer (or a dash) through the desktop's own readOnlyDocHtml, the paper's
   own fill buttons and editable runs stand down, and where a Draft still has
   empty terms the line under the paper says where they are filled. */
function mDocReadOnly(body){
  let html = String(body||''), open = 0;
  try{
    const d = document.createElement('div');
    d.innerHTML = html;
    open = Array.from(d.querySelectorAll('input,textarea')).filter(el=>!String(el.value||'').trim()).length;
    if(typeof window.readOnlyDocHtml==='function') d.innerHTML = readOnlyDocHtml(d.innerHTML);
    d.querySelectorAll('input,textarea,select').forEach(el=>{
      const sp = document.createElement('span'); sp.className='field-frozen';
      sp.textContent = String(el.value||'').trim() || '\u2014'; el.replaceWith(sp);
    });
    d.querySelectorAll('.hati-fill-btn,[data-tplf-fill]').forEach(el=>el.remove());
    d.querySelectorAll('[contenteditable]').forEach(el=>el.removeAttribute('contenteditable'));
    html = d.innerHTML;
  }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mDocReadOnly', _); /* a stage without a document keeps the paper as drawn */ }
  return { html, open };
}
function mDocHtml(c){
  let body = '', open = 0;
  try{ body = (typeof docBody==='function') ? docBody(c) : ''; ({ html:body, open } = mDocReadOnly(body)); }
  catch(e){ globalThis.hatiQuiet?.('mobile-contract:mDocHtml (1)', e); body = `<div class="m-note">${i18t('mc_could_not_draw')}</div>`; }
  /* WHO SIGNS, on the phone's paper too (owner, 23 Nov 2026): the computer's own painter, pagesSignNames, on the
     drawn markup; the phone files nothing, so a line nobody is named on keeps "For company" (no amber space) */
  try{ if(typeof window.pagesSignNames==='function' && c){ const d = document.createElement('div'); d.innerHTML = body;
    if(window.pagesSignNames(d, c, { owed:false })) body = d.innerHTML; } }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mDocHtml (2)', _); }
  const owed = open && c && c.status==='Draft' && (typeof canEdit!=='function' || canEdit());
  return `
    <div class="m-scroll" style="padding:var(--s-3)">
      <div class="m-paper">${body}</div>
      ${owed?`<div class="m-note" data-m-doc-owed="${open}" style="margin:var(--s-2) var(--s-1) 0">${mEsc(i18t('mc_fill_on_computer'))}</div>`:''}
      <div style="height:8px"></div>
    </div>
    ${mNoticeStackHtml(c)}`;
}

/* ------------------------------------------------------ THE KEY-TERMS TAB --
   The facts a person checks before they act, in the order they ask for them.
   Read straight off the record and its extracted metadata — no second store,
   and an empty one says "Not set" in the colour that means "this is why the
   contract is not moving". */
function mTermsHtml(c){
  const md = (c && c.metadata) || {};
  const dateOf = v => { if(!v) return null;
    const t = Date.parse(String(v)+'T00:00:00');
    return isNaN(t) ? String(v) : new Date(t).toLocaleDateString(langLocale(),{day:'2-digit',month:'short',year:'numeric'}); };
  const money = (typeof canViewValues!=='function' || canViewValues());
  const rows = [
    /* OUR SIDE, ABOVE THEIRS. The two together are the sentence the paper opens
       with, and the desktop's Key terms panel reads them as a pair — this list
       is the same facts on a phone. Read-only here, like every row: it is set
       when the contract is drafted, or on the desktop panel. Never blank —
       an unanswered party IS the workspace (contractParty). */
    { get label(){ return i18t('tf_our_party'); },
      value:(typeof contractParty==='function'?contractParty(c):(c.party||'')) },
    { get label(){ return i18t('m_counterparty'); }, value:(typeof cParty==='function'?cParty(c):c.counterparty)||'', miss:true },
    /* an employment contract's money is its pay, the desktop's own line (payBaseLine) */
    money && typeof fxIsPay==='function' && fxIsPay(c) ? { get label(){ return i18t('ov_f_pay'); }, value:(typeof payBaseLine==='function'?payBaseLine(c):''), miss:true }
    : money ? { get label(){ return i18t('mc_contract_value'); }, value:(typeof isMonetary==='function'&&!isMonetary(c))?i18t('ct_non_monetary'):(Number(((typeof effectiveValueView==='function'?effectiveValueView(c):c)||c).value)>0?mMoney(c):''), miss:true } : null,
    { get label(){ return i18t('mc_start_date'); }, value:dateOf(md.effectiveDate||(c.fields&&c.fields.effDate)) },
    { get label(){ return i18t('mc_expiry'); }, value:dateOf((typeof effectiveExpiry==='function'?effectiveExpiry(c):null)||c.expiry) },
    /* AN NDA: who keeps it secret and until when — the desktop's one reading
       (ndaOf), read-only here like every row; a reading nobody has confirmed says so */
    ...(()=>{ const N=(typeof ndaOf==='function')?ndaOf(c):null; if(!N||!N.is) return [];
      const until=N.forGood?i18t('nda_for_good'):(N.ends?dateOf(N.ends):'');
      return [{ get label(){ return i18t('nda_f_dir'); }, value:(N.dir&&typeof ndaDirWords==='function')?ndaDirWords(N.dir):'' },
        { get label(){ return i18t('nda_f_ends'); }, value:until&&!N.confirmed?`${until} · ${i18t('nda_unconfirmed')}`:until }]; })(),
    { get label(){ return i18t('mc_payment_terms'); }, value:md.paymentTerms },
    /* the notice AS AMENDED, beside the amended end date above (renewalNoticeOf, the computer's one reading; R18 fresh eyes) */
    ...(()=>{ const n=(typeof renewalNoticeOf==='function')?(Number(renewalNoticeOf(c))||0):(Number(md.noticePeriodDays)||0);
      return [{ get label(){ return i18t('mc_notice_period'); }, value:n>0?i18tn('ct_notice_n_days',n,{n}):'' }]; })(),
    { get label(){ return i18t('mc_renewal'); }, value:[(typeof metaOptLabel==='function'&&md.renewalType)?metaOptLabel(md.renewalType):md.renewalType,
      ((md.renewalType==='auto-renew'||md.autoRenew===true||md.autoRenewal===true)&&typeof renewalTermText==='function')?renewalTermText(c):''].filter(Boolean).join(' · ') },
    { get label(){ return i18t('me_category'); }, value:(typeof metaOptLabel==='function'&&md.category)?metaOptLabel(md.category):md.category },
    /* The label already carries the unit ("Retention held (%)", "Warranty
       period (months)"), so the value is the bare number. Appending " months"
       here would print an English word beside a Swedish label — a half-English
       screen is still a well-formed screen, which is why nothing would catch it. */
    { get label(){ return i18t('me_retention_pct'); }, value:md.retentionPct||'' },
    { get label(){ return i18t('me_warranty_months'); }, value:md.warrantyMonths||'' },
    { get label(){ return i18t('me_liability_cap'); }, value:(typeof metaOptLabel==='function'&&md.liabilityCapped)?metaOptLabel(md.liabilityCapped):md.liabilityCapped },
    { get label(){ return i18t('me_price_review'); }, value:(typeof metaOptLabel==='function'&&md.priceReview)?metaOptLabel(md.priceReview):md.priceReview },
    { get label(){ return i18t('mc_governing_law'); }, value:md.governingLaw },
    { get label(){ return i18t('mc_filed_under'); }, value:(typeof FOLDERS==='object'&&FOLDERS[c.folder]&&FOLDERS[c.folder].name)||'' },
    { get label(){ return i18t('mc_contract_id'); }, value:(window.contractRef?contractRef(c):c.id) },
  ].filter(Boolean);
  const missing = rows.filter(r=>r.miss && !String(r.value||'').trim()).length;
  /* THE CONTRACT BRIEF, READ-ONLY (WO-2). The phone renders the cached memo
     and decides nothing of its own — generating and rewriting stay on the
     desktop's Checks card, the same split as every other phone surface. Money
     is already absent for a reader the server masks it from. */
  const b = c && c._brief && c._brief.data;
  /* ONE MARKER, BOTH SHELLS: the figures a reader has to check are bolded by
     the desktop's own pass (briefMark, which escapes before it marks), so the
     phone cannot come to disagree with the laptop about what matters. Without
     that module loaded it falls back to plain escaped text. */
  const mk = t => (typeof briefMark==='function') ? briefMark(t) : mEsc(t);
  const briefFig = `<style>.m-brief .br-fig{font-weight:var(--w-title);color:var(--accent-ink);
    background:color-mix(in srgb,var(--color-accent) 12%,transparent);border-radius:var(--radius);padding:0 3px}</style>`;
  const briefBlock = b ? `${briefFig}
      <div class="m-card m-brief" style="margin:var(--s-4) var(--s-4) 0;padding:14px">
        <div style="font-size:var(--t-meta);font-weight:var(--w-title);color:var(--color-neutral-600);margin-bottom:6px">${mEsc(i18t('br_title'))}</div>
        <div style="font-size:var(--t-card);line-height:1.6">${mk(b.overview||'')}</div>
        ${(c._brief&&c._brief.truncated)?`<div style="margin-top:var(--s-2);padding:7px 10px;border-radius:var(--radius);font-size:var(--t-label);line-height:1.5;color:var(--st-amber-fg);background:var(--st-amber-bg);border-left:3px solid var(--st-amber-dot)">${mEsc(i18t('br_partial'))} — ${mEsc(i18t('br_partial_sub'))}</div>`:''}
        ${(b.watchouts||[]).length?`<ul style="margin:var(--s-2) 0 0;padding-left:18px;list-style:none">${(b.watchouts||[]).map(w=>`<li style="font-size:var(--t-body);line-height:1.55;margin:6px 0;padding:var(--s-2) 10px;border-radius:var(--radius);background:var(--st-amber-bg);border-left:3px solid var(--st-amber-dot)">${mk(w.point||'')}</li>`).join('')}</ul>`:''}
      </div>` : '';
  return `
    <div class="m-scroll">
      ${briefBlock}
      <div class="m-card m-list" style="margin:var(--s-4)">
        ${rows.map(r=>{
          const empty = !String(r.value||'').trim();
          return `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:14px;padding:13px 14px">
            <span style="font-size:var(--t-card);color:var(--color-neutral-600);flex:none">${mEsc(r.label)}</span>
            <span style="font-size:16px;font-weight:var(--w-body);text-align:right;min-width:0;color:${empty&&r.miss?'var(--danger)':'var(--color-text)'}">${mEsc(empty?(r.miss?i18t('ct_not_set'):'—'):r.value)}</span>
          </div>`;
        }).join('')}
      </div>
      ${missing?`<div class="m-note" style="margin:0 var(--s-4) var(--s-6)">${mEsc(i18tn('mc_terms_missing',missing,{n:missing}))}</div>`:''}
    </div>`;
}

/* --------------------------------------------------------- THE HISTORY TAB --
   The record as sentences, newest first, with the reason quoted where somebody
   gave one. The filters are the five kinds of beat a contract has; each maps
   onto the event kinds negoTimeline already emits, so the phone is grouping
   what exists rather than inventing a taxonomy of its own. */
const M_HIST_GROUP = {
  proposed:'change', withdrawn:'change', 'round-closed':'change',
  decided:'decision', signature:'signing', sealed:'signing',
  renumbered:'numbering', link:'sharing', copies:'sharing',
};
const M_HIST_DOT = {
  change:'var(--st-steel-dot)', decision:'var(--st-amber-dot)', signing:'var(--st-green-dot)',
  numbering:'var(--tile-ruby-fg)', sharing:'var(--color-neutral-500)', other:'var(--color-neutral-400)',
};
const M_HIST_CHIPS = [['all','mc_hist_all'],['change','mc_hist_change'],['decision','mc_hist_decision'],
  ['signing','mc_hist_signing'],['numbering','mc_hist_numbering'],['sharing','mc_hist_sharing']];
/* A trail entry carries no kind, so its group is read off the verb the trail
   recorded — the same English verbs logAudit writes (a record keeps English). */
function mHistGroupOf(e){
  if(e && e.kind && M_HIST_GROUP[e.kind]) return M_HIST_GROUP[e.kind];
  const t = String((e && e._k==='system' && e.text) || '');
  if(!t) return 'other';
  if(/\b(sign|signed|signature|seal|sealed|executed)\b/i.test(t)) return 'signing';
  if(/\b(approv\w*|reject\w*|declin\w*)\b/i.test(t)) return 'decision';
  if(/\b(shar\w*|link|sent)\b/i.test(t)) return 'sharing';
  if(/\brenumber\w*\b/i.test(t)) return 'numbering';
  return 'other';
}

function mHistHtml(c){
  const s = mS();
  let ev = [];
  /* ONE TRAIL (9 Oct 2026): the room's History tab reads roomHistoryEvents —
     the negotiation's beats AND the record's own trail (created, sent,
     approved, signed…). The phone read negoTimeline alone, so a contract that
     had never been redlined said "nothing has happened" over a full trail. The
     trail arrives with the whole record (mHydrate), which repaints this tab. */
  try{ ev = (typeof window.roomHistoryEvents==='function') ? roomHistoryEvents(c)
    : (typeof negoTimeline==='function') ? negoTimeline(c) : []; }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mHistHtml', _); ev=[]; }
  ev = ev.slice().reverse();   // newest first: the point of a phone glance is what just happened
  const shown = ev.filter(e => s.hist==='all' || mHistGroupOf(e)===s.hist);

  const chips = M_HIST_CHIPS.map(([k,key])=>
    `<button class="m-chip${s.hist===k?' on':''}" data-m-hist="${k}">${mEsc(i18t(key))}</button>`).join('');

  const when = at => { const t=Date.parse(at||''); return isNaN(t)?'' :
    (window.dateFmtOf ? dateFmtOf(langLocale(),{dateStyle:'medium',timeStyle:'short'}).format(new Date(t))
      : new Date(t).toLocaleString(langLocale(),{dateStyle:'medium',timeStyle:'short'})); };

  /* ONE DAY, ONE LINE (owner, 12 Oct 2026, as the desk's History): the dots
     of entries on the same day are joined by a thin line from the first dot's
     middle to the last's; a day with one entry draws none. The dot's middle
     sits 13 + 7 + 4.5px down its row. */
  const dayOf = e => String((e && e.at) || '').slice(0, 10);
  const list = shown.length ? shown.map((e, i)=>{
    const g = mHistGroupOf(e);
    const reason = e.note || e.reply || null;
    const d = dayOf(e), up = i > 0 && dayOf(shown[i-1]) === d, down = i < shown.length - 1 && dayOf(shown[i+1]) === d;
    const line = (up || down) ? `<span class="m-hist-line" aria-hidden="true" style="position:absolute;left:4px;width:1px;background:var(--rule);top:${up?'0':'24.5px'};bottom:${down?'0':'calc(100% - 24.5px)'}"></span>` : '';
    return `<div style="position:relative;display:flex;gap:11px;padding:13px 0;border-bottom:1px solid var(--color-divider)">${line}
      <span style="position:relative;z-index:1;width:9px;height:9px;border-radius:50%;background:${M_HIST_DOT[g]};flex:none;margin-top:7px"></span>
      <span style="min-width:0;flex:1">
        <span style="display:flex;align-items:baseline;gap:var(--s-2)">
          <span style="flex:1;min-width:0;font-size:var(--t-card);font-weight:var(--w-strong);line-height:1.35">${mEsc(e.text)}</span>
          ${e.round?`<span style="flex:none;font-size:var(--t-card);color:var(--color-neutral-600)">${mEsc(i18t('mc_round_n',{n:e.round}))}</span>`:''}
        </span>
        ${e.clauseLabel?`<span style="display:block;font-size:var(--t-card);color:var(--color-neutral-600);margin-top:2px">${mEsc(e.clauseLabel)}</span>`:''}
        ${reason?`<span style="display:block;font-size:var(--t-card);color:var(--color-neutral-700);margin-top:5px;padding-left:9px;border-left:2px solid var(--color-neutral-300);line-height:1.5">“${mEsc(reason)}”</span>`:''}
        <span style="display:block;font-size:var(--t-card);color:var(--color-neutral-600);margin-top:var(--s-1)">${mEsc([e.actor, when(e.at)].filter(Boolean).join(' · '))}</span>
      </span>
    </div>`;
  }).join('') : `<div style="padding:22px 2px;text-align:center;font-size:var(--t-card);color:var(--color-neutral-600)">${
    mEsc(i18t(s.hist==='all' ? 'mc_hist_none' : 'mc_hist_none_kind'))}</div>`;

  const v = s.verify;
  return `
    <div class="m-scroll">
      <div class="m-chips" style="padding:14px var(--s-4) var(--s-1)">${chips}</div>
      <div class="m-note" style="padding:6px var(--s-4) 0">${i18t('mc_labels_as_then')}</div>
      ${v?`
      <div style="margin:var(--s-3) var(--s-4) 0;display:flex;gap:10px;border-radius:var(--radius);padding:13px;animation:mFadeIn .3s ease;
        background:${v.ok?'var(--st-green-bg)':'var(--st-ruby-bg)'};border:1px solid ${v.ok?'var(--st-green-line)':'var(--st-ruby-line)'}">
        <span style="min-width:0">
          <span style="display:block;font-size:16px;font-weight:var(--w-strong);color:${v.ok?'var(--st-green-fg)':'var(--st-ruby-fg)'}">
            ${mEsc(i18t(v.ok?'mc_record_verified':'ng_integrity_failed'))}</span>
          <span class="m-note" style="display:block;margin-top:2px">${mEsc(v.ok?v.detail:(v.firstBroken||v.detail))} · ${mEsc(String(v.at).slice(0,19).replace('T',' '))} UTC</span>
        </span>
      </div>`:''}
      <div class="m-card" style="margin:var(--s-3) var(--s-4) 0;padding:var(--s-1) 14px;box-shadow:none">${list}</div>
      <div style="display:flex;gap:10px;margin:var(--s-3) var(--s-4) var(--s-6)">
        <button class="m-btn" style="flex:1" data-m-act="verify">${i18t('mc_verify_integrity')}</button>
        <button class="m-btn" style="flex:1" data-m-act="export-history">${i18t('mc_export_history')}</button>
      </div>
    </div>`;
}

/* ------------------------------------------------- THE STICKY ACTION BAR ---
   One sentence of guidance and at most one button, both taken from
   wsNextAction. A viewer, a declined contract and an executed one each produce
   their own honest version of "nothing for you to press here". */
function mActionBarHtml(c){
  let na = null;
  try{ na = (typeof wsNextAction==='function') ? wsNextAction(c) : null; }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mActionBarHtml (1)', _); na=null; }
  const viewer = (typeof canEdit==='function') && !canEdit();
  const guide = na ? na.guide
    : viewer ? i18t('m_guide_viewer')
    : c.status==='Declined' ? i18t('m_guide_closed')
    : i18t('m_guide_set');
  /* A next action can carry a sentence and no button — the intent-to-sign
     branch does, since the desktop dropped its "Review & sign below" primary
     (10 Aug 2026). Honoured here for the same reason the phone reads
     wsNextAction at all: one authority, or the two shells drift. */
  const btn = na && !na.noButton;
  /* ---- A SIGN THAT CANNOT SIGN IS GREY, AND SAYS WHAT STANDS (9 Oct 2026) ----
     It was a filled button that always refused, naming tabs the phone does not
     have. signBlockers(c) is the one list the desktop's button and
     signDocument read; where it holds anything the button is greyed and the
     items are listed here, in the bar, with where they are settled. Empty, the
     press signs exactly as before. */
  let bl = [];
  if(btn && (na.kind==='sign'||na.kind==='sign-scroll') && typeof window.signBlockers==='function'){
    try{ bl = signBlockers(c)||[]; }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mActionBarHtml (2)', _); bl = []; }
  }
  const M_BL_SHOWN = 4;
  const blHtml = bl.length ? `<ul class="m-sign-holds" style="margin:0 0 6px;padding-left:18px;font-size:var(--t-card);line-height:1.45;color:var(--color-neutral-700)">${
      bl.slice(0, M_BL_SHOWN).map(x=>`<li>${mEsc(String(x.short||x.label||''))}</li>`).join('')}${
      bl.length>M_BL_SHOWN?`<li>${mEsc(i18tn('ins_more_asks', bl.length-M_BL_SHOWN, { n: bl.length-M_BL_SHOWN }))}</li>`:''}</ul>
      <div class="m-note" style="margin-bottom:8px">${mEsc(i18t('mc_settle_on_computer'))}</div>` : '';
  /* THE NEW LOOK (round 8): the sheet under the paper — the six stops with the one you stand at (the Dossier's own
     reading, dossierNowStage), the sentence in bold, what still holds signing, the act and "Read it first" */
  if(typeof window.newLookOn==='function' && window.newLookOn()){
    let now = ''; try{ now = (typeof dossierNowStage==='function') ? dossierNowStage(c) : ''; }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mActionBarHtml (3)', _); now = ''; }
    const ST = (Array.isArray(window.DOSSIER_STAGES)?window.DOSSIER_STAGES:['arrive','fill','read','nego','sign','live']), at = ST.indexOf(now);
    const yours = btn && !bl.length;
    const road = at < 0 ? '' : `<div class="m-nl-road">${ST.map((k,i)=>i===at
      ? `<b>${mEsc(i18t('pol_rd_'+k))}${yours?', '+mEsc(i18t('pol_your_move')):''}</b>` : `<span class="${i<at?'is-done':''}">${mEsc(i18t('pol_rd_'+k))}</span>`).join(' · ')}</div>`;
    const sign = btn && (na.kind==='sign'||na.kind==='sign-scroll');
    return `<div class="m-actionbar m-nl-sheet">${road}
      <div class="m-nl-guide">${guide}</div>${blHtml}
      ${btn?`<div class="m-nl-btns">${bl.length
        ? `<button class="m-nl-go" data-m-na="${mEsc(na.kind)}" disabled aria-disabled="true">${mEsc(na.label)}</button>`
        : `<button class="m-nl-go" data-m-na="${mEsc(na.kind)}">${mEsc(na.label)}</button>`}${
        sign?`<button class="m-nl-pill" data-m-nl-read>${mEsc(i18t('m_nl_read_first'))}</button>`:''}</div>`:''}
    </div>`;
  }
  return `
    <div class="m-actionbar">
      <div class="m-note" style="margin-bottom:${btn?'8px':'0'}">${guide}</div>
      ${blHtml}
      ${btn?(bl.length
        ? `<button class="m-btn" data-m-na="${mEsc(na.kind)}" disabled aria-disabled="true">${mEsc(na.label)}</button>`
        : `<button class="m-btn m-btn-primary" data-m-na="${mEsc(na.kind)}">${mEsc(na.label)}</button>`):''}
    </div>`;
}

const M_ROW_WRITES = ['look-done', 'edit', 'edit-locked', 'share', 'renumber', 'renumber-locked', 'template'];
function mContractHtml(){
  const c = mContract();
  if(!c) return `
    <div class="m-pagehead"><div class="m-title">${i18t('mc_no_contract_open')}</div></div>
    <div class="m-scroll"><div class="m-card" style="margin:var(--s-4);padding:var(--s-6);text-align:center">
      <div class="m-note">${i18t('mc_pick_from_contracts')}</div>
      <button class="m-btn m-btn-primary" style="margin-top:14px" data-m-tab="contracts">${i18t('mc_open_contracts')}</button>
    </div></div>`;
  const s = mS();
  const body = s.tab==='det' ? mDetHtml(c) : s.tab==='terms' ? mTermsHtml(c) : s.tab==='oblig' ? mObligHtml(c) : s.tab==='hist' ? mHistHtml(c) : mDocHtml(c);
  return mContractHeadHtml(c) + body + mActionBarHtml(c);
}

/* -------------------------------------------------------- OVERFLOW SHEET ---
   Everything else this contract can do. The two acts an executed contract must
   never offer — editing and renumbering — are shown greyed with the reason, not
   removed: a control that vanishes reads as a feature you have lost, and a
   control that explains itself reads as the lock it is. */
function mOverflowSheetHtml(){
  const c = mContract();
  if(!c) return '';
  const locked = mLocked(c);
  /* SIGNED WORDING IS NOT RENUMBERED (Deep Check R29-2): the one reading, negoRenumberBlocked — grey with its reason */
  /* NOR WHILE CHANGES ARE ON THE TABLE (Deep Check FE29-4, fresh eyes): negoRenumberApply refuses 'table', so the row
     offered a sheet of moves whose button only said "refused" — grey now, and the press says to settle them first */
  const renumWhy = (typeof negoRenumberBlocked==='function') ? negoRenumberBlocked(c) : null;
  const renumShut = locked || renumWhy==='signed' || renumWhy==='table';
  /* A colleague's "look at this" is answered here, by the desktop's own
     lookDone — the one ask writer; whoever sent it is told. Drawn only while
     one waits on this reader. */
  let looks = [];
  try{ const me = (typeof currentUser==='function') ? currentUser() : null;
    looks = (me && typeof window.asksLookFor==='function' && typeof window.lookDone==='function') ? (asksLookFor(c, me)||[]) : []; }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mOverflowSheetHtml', _); looks = []; }
  const items = [
    looks.length ? { k:'look-done', get label(){ return i18t('mc_look_done'); } } : null,
    locked ? { k:'edit-locked', get label(){ return i18t('mc_edit_document'); }, muted:true }
           : { k:'edit', get label(){ return i18t('mc_edit_document'); }, desk:true },
    { k:'share', get label(){ return i18t('mc_share_link'); } },
    { k:'history', get label(){ return i18t('mc_history'); } },
    { k:'verify', get label(){ return i18t('mc_verify_integrity'); } },
    { k:'export-history', get label(){ return i18t('mc_export_history'); } },
    renumShut ? { k:'renumber-locked', get label(){ return i18t('mc_renumber'); }, muted:true }
           : { k:'renumber', get label(){ return i18t('mc_renumber'); } },
    { k:'copilot', get label(){ return i18t('mc_ask_copilot'); } },
    { k:'compare', get label(){ return i18t('mc_compare_versions'); }, desk:true },
    { k:'template', get label(){ return i18t('mc_save_as_template'); }, desk:true },
  /* a Viewer reads: the rows that would change the contract or send it are not offered (Round C, owner 20 Nov 2026) */
  ].filter(Boolean).filter(i => !(typeof window.mayActOn==='function' && !window.mayActOn(c)) || !M_ROW_WRITES.includes(i.k));
  return `
    <div class="m-grab"></div>
    ${items.map(i=>`
      <button class="m-row" data-m-act="${i.k}" style="padding:0 var(--s-3);border-radius:var(--radius)">
        <span style="flex:1;font-size:16px;font-weight:var(--w-body);color:${i.muted?'var(--color-neutral-400)':'var(--color-text)'}">${mEsc(i.label)}</span>
        ${i.desk?`<span style="flex:none;font-size:var(--t-card);color:var(--color-neutral-600)">${i18t('m_computer')}</span>`:''}
      </button>`).join('')}
    <button data-dlg-cancel class="m-btn m-btn-quiet" style="margin-top:6px" data-m-act="close-sheet">${i18t('act_cancel')}</button>`;
}

/* ------------------------------------------------------------ SHARE SHEET --
   One link, one purpose. The three are the three the server knows about, and
   the note under each says what that link CANNOT do — which is the half people
   get wrong. The picking happens here; the enforcing happens there. */
const M_SHARE_KINDS = [
  ['negotiate','mc_share_k_negotiate','mc_share_k_negotiate_note'],
  ['sign','mc_share_k_sign','mc_share_k_sign_note'],
  ['view','mc_share_k_view','mc_share_k_view_note'],
];
function mShareSheetHtml(){
  const s = mS();
  const kinds = M_SHARE_KINDS.map(([k,labelKey,noteKey])=>{
    const label = mEsc(i18t(labelKey)), note = mEsc(i18t(noteKey));
    const on = s.share===k;
    return `<button class="m-share-kind${on?' on':''}" data-m-share="${k}">
      <span class="m-radio"><span class="m-radio-dot" style="background:${on?'var(--accent-solid)':'transparent'}"></span></span>
      <span style="min-width:0;flex:1">
        <span style="display:block;font-size:16px;font-weight:var(--w-strong)">${label}</span>
        <span class="m-note" style="display:block;margin-top:2px">${note}</span>
      </span>
    </button>`;
  }).join('');
  const expiry = s.share==='view' ? 30 : 14;
  const cta = mEsc(i18t(s.share==='negotiate' ? 'mc_share_cta_negotiate'
    : s.share==='sign' ? 'mc_share_cta_sign' : 'mc_share_cta_view'));
  /* THE PROTOTYPE HAD A SWITCH HERE AND IT DOES NOT EXIST.
     "Require email verification" was drawn as a toggle, and there is nothing
     on the server for it to set: a counterparty signature is ALWAYS verified by
     a one-time code to the invited address, and no other link kind mints one at
     all. A switch that changes nothing is worse than no switch — it tells the
     reader they have made a security decision they have not made. So the fact
     is stated instead, and it says which of the three links it applies to. */
  /* AND IT SAYS WHAT IS TRUE (9 Oct 2026). It claimed the code "is not
     optional" on every link. The server asks a signing code where email can
     carry one (else the signature is recorded as unverified), and a code
     before a named link OPENS only where an admin turned that on — off by
     default (linkCodeCfg, the one setting). */
  const codeOn = (typeof window.linkCodeCfg==='function') ? !!linkCodeCfg().on : false;
  const mailOff = (typeof window.emailOff==='function') ? !!emailOff() : false;
  const verifyNote = mEsc([
    i18t(s.share==='sign' ? (mailOff ? 'mc_share_code_sign_nomail' : 'mc_share_code_sign')
      : s.share==='negotiate' ? 'mc_share_code_neg' : 'mc_share_code_view'),
    codeOn ? i18t('mc_share_code_open') : ''].filter(Boolean).join(' '));
  /* ---- WHAT IS WORTH CHECKING, BEFORE IT LEAVES (the owner's list, 27 Sep
     2026) ----
     The desktop's send screen lists what the record is missing before the
     press (readinessPanelHtml); the phone sent blind. The SAME reading
     (contractReadiness), folded to a count and opened on a tap, the way the
     desktop folds its notes. It reads; it decides nothing. */
  const mc = mContract();
  let probs = [];
  try{ probs = (mc && typeof window.contractReadiness==='function') ? (window.contractReadiness(mc)||[]) : []; }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mShareSheetHtml', _); probs = []; }
  const ready = probs.length ? `<details class="m-card" style="margin-top:var(--s-3);padding:11px 14px;background:var(--st-amber-bg);border:1px solid var(--st-amber-line)">
      <summary style="cursor:pointer;font-size:16px;font-weight:var(--w-strong);color:var(--st-amber-fg)">${mEsc(i18tn('co_worth_checking_n', probs.length, { n: probs.length }))}</summary>
      <ul style="margin:8px 0 0;padding-left:18px;font-size:15px;line-height:1.6;color:var(--st-amber-fg)">${probs.map(x=>`<li>${mEsc(x.label)}</li>`).join('')}</ul>
    </details>` : '';
  return `
    <div class="m-grab"></div>
    <div class="m-sheet-title">${i18t('mc_share_link')}</div>
    <div class="m-sheet-note">${mEsc(i18t('mc_share_one_purpose'))}</div>
    ${ready}
    <div style="display:flex;flex-direction:column;gap:var(--s-2)">${kinds}</div>
    <div class="m-card m-list" style="margin-top:var(--s-3);background:var(--color-bg)">
      <div style="display:flex;align-items:center;gap:var(--s-3);padding:13px 14px">
        <span style="flex:1;font-size:16px">${i18t('mc_expires')}</span>
        <span style="font-size:16px;font-weight:var(--w-strong)">${mEsc(i18tn('ct_notice_n_days',expiry,{n:expiry}))}</span>
      </div>
      <div style="padding:13px 14px">
        <div style="font-size:16px">${i18t('mc_email_verification')}</div>
        <div class="m-note" style="margin-top:2px">${verifyNote}</div>
      </div>
    </div>
    <label style="display:block;margin-top:var(--s-3)">
      <span class="m-capline" style="display:block;margin-bottom:5px">${i18t('mc_send_it_to')}</span>
      <input class="m-input" id="m-share-email" inputmode="email" autocomplete="off" placeholder="them@theircompany.co.ke" value="${mEsc(s.shareEmail||'')}">
    </label>
    ${s.shareErr?`<div class="m-err">${mEsc(s.shareErr)}</div>`:''}
    <button class="m-btn m-btn-primary" style="margin-top:var(--s-3)" data-m-act="share-create">${cta}</button>
    <button data-dlg-cancel class="m-btn m-btn-quiet" style="margin-top:var(--s-2)" data-m-act="close-sheet">${i18t('act_cancel')}</button>`;
}

/* --------------------------------------------------- THE SIGNER PICKER ------
   (owner-decided, 23 Aug 2026, after the cost was stated twice.)

   THE FAULT IT CLOSES. The phone's green primary read "Add signers" — because
   wsNextAction says so, and that action is right: naming the signers is what
   OPENS signing, so on a contract with no route it is genuinely the next thing
   to do. mDoNextAction had no branch for it. No sheet, no toast, no navigation:
   a filled primary button, the loudest control on the screen, that did
   absolutely nothing. The worst shape a dead press can take, because the
   reader has been told this is the one thing left.

   IT REVERSES THE PHONE'S STANDING RULE, and that is the owner's call recorded
   in the work order rather than a drift: "the phone files NO changes of its
   own" has held since the mobile shell was built, and a signing route is a
   change. What makes it survivable is that it files that change through the
   DESKTOP'S OWN AUTHORITY — saveSignerPlan in js/approvals.js, extracted from
   the editor's Save handler and now asked by both — so the row shape, the
   refusal, the audit line and the persist are one piece of code with two
   editors. The phone decides how a refusal is SAID and nothing else. It still
   files no NEGOTIATION changes: grep the mobile files for negoFileChange and
   changes.push and find nothing, which is the half of the rule that was really
   about wording.

   TWO ROWS, NOT N. The desktop editor is a reorderable list with member
   pickers, a contacts datalist and per-row roles; a phone screen that tried to
   be that would be a form nobody finishes with a thumb. This asks the question
   the route actually needs — WHO SIGNS FOR US, AND WHO SIGNS FOR THEM — with
   both slots prefilled from the record exactly as the desktop prefills them,
   and says plainly that reordering and extra signers live on a computer. A
   route of two is what almost every contract has; the desktop is one sentence
   away for the rest. */
function mSignersState(c){
  const s = mS();
  if(s.signers && s.signersFor === c.id) return s.signers;
  const plan = (c.signerPlan || []).slice();
  const mine = plan.find(x => x && x.party !== 'counterparty');
  const theirs = plan.find(x => x && x.party === 'counterparty');
  const me = (typeof currentUser === 'function' && currentUser()) || null;
  const them = (typeof counterpartyContact === 'function' ? counterpartyContact(c) : null) || {};
  /* THEIR SLOT NEVER OPENS ON THE COMPANY'S NAME (27 Sep 2026) — the desktop
     window's own rule, asked through the same reading. It fell back to the
     contract's counterparty, and a company in a box that asks for a person is
     now a refusal on Save. */
  const isCo = n => typeof window.signerIsCompany === 'function'
    && window.signerIsCompany(c, { party: 'counterparty', name: n });
  const theirName = them.name && !isCo(them.name) ? them.name : '';
  s.signersFor = c.id;
  s.signers = {
    ours: { id: mine && mine.id, party: 'internal',
      name: (mine && mine.name) || (me ? me.name : ''),
      email: (mine && mine.email) || (me ? me.email : ''),
      role: (mine && mine.role) || '',
      memberId: (mine && mine.memberId) || (me ? me.id : '') },
    theirs: { id: theirs && theirs.id, party: 'counterparty',
      name: (theirs && theirs.name) || theirName,
      email: (theirs && theirs.email) || (typeof contactEmail === 'function' && contactEmail(c)) || them.email || c.counterpartyEmail || '',
      role: (theirs && theirs.role) || '', memberId: '' },
  };
  return s.signers;
}
function mSignersSheetHtml(){
  const c = mContract();
  if(!c) return '';
  /* SHUT ONCE ANYBODY HAS SIGNED — the desktop editor's own first line, and
     for its own reason: a signature is given to a specific arrangement. The
     phone says so and offers the computer, because restarting a route is not
     a thumb-sized decision. */
  if(typeof signingLocked === 'function' && signingLocked(c)) return `
    <div class="m-grab"></div>
    <div class="m-sheet-title">${i18t('mc_signers_title')}</div>
    <div class="m-sheet-note">${i18t('mc_signers_locked')}</div>
    <button class="m-btn m-btn-quiet" style="margin-top:var(--s-3)" data-m-act="close-sheet">${i18t('act_close')}</button>`;
  const st = mSignersState(c);
  const extra = Math.max(0, (c.signerPlan || []).length - 2);
  const slot = (k, cap, who) => `
    <div style="border:1px solid var(--color-divider);padding:13px 14px;margin-top:10px">
      <div class="m-capline" style="margin-bottom:6px">${cap}</div>
      <input class="m-input" data-m-signer="${k}.name" inputmode="text" autocomplete="off"
        placeholder="${i18t('mc_signer_name_ph')}" value="${mEsc(who.name || '')}">
      <input class="m-input" style="margin-top:var(--s-2)" data-m-signer="${k}.email" inputmode="email" autocomplete="off"
        placeholder="${i18t('mc_signer_email_ph')}" value="${mEsc(who.email || '')}">
      <input class="m-input" style="margin-top:var(--s-2)" data-m-signer="${k}.role" inputmode="text" autocomplete="off"
        placeholder="${i18t('mc_signer_role_ph')}" value="${mEsc(who.role || '')}">
    </div>`;
  return `
    <div class="m-grab"></div>
    <div class="m-sheet-title">${i18t('mc_signers_title')}</div>
    <div class="m-sheet-note">${i18t('mc_signers_note')}</div>
    ${slot('ours', i18t('mc_signs_for_us', { us: mEsc((typeof contractParty === 'function' ? contractParty(c) : '') || i18t('mc_our_side')) }), st.ours)}
    ${slot('theirs', i18t('mc_signs_for_them', { them: mEsc(c.counterparty || i18t('ct_a_counterparty')) }), st.theirs)}
    ${extra ? `<div class="m-note" style="margin-top:10px">${i18t('mc_signers_more_on_computer', { n: extra })}</div>`
            : `<div class="m-note" style="margin-top:10px">${i18t('mc_signers_reorder_on_computer')}</div>`}
    ${mS().signersErr ? `<div class="m-err">${mEsc(mS().signersErr)}</div>` : ''}
    <button class="m-btn m-btn-primary" style="margin-top:var(--s-3)" data-m-act="signers-save">${i18t('mc_signers_save')}</button>
    <button data-dlg-cancel class="m-btn m-btn-quiet" style="margin-top:var(--s-2)" data-m-act="close-sheet">${i18t('act_cancel')}</button>`;
}
/* THE SAVE IS THE DESKTOP'S. This builds two rows and hands them over; every
   rule about what a route IS — the shape, the refusal, the audit line, the
   persist — belongs to saveSignerPlan and is not repeated here. */
function mSignersSave(){
  const c = mContract();
  if(!c) return;
  const s = mS();
  const st = mSignersState(c);
  if(typeof window.saveSignerPlan !== 'function'){
    s.signersErr = i18t('mc_signers_unavailable'); mRender(); return;
  }
  /* THE WHOLE ROUTE GOES TO THE ONE SAVE (27 Sep 2026). This handed over the
     two slots alone, and every other signer on the route was dropped — while
     the sheet told the reader they "are kept exactly as they are" — and a
     counterparty-first route came back ours-first. The save now also asks
     whether every party that signs has somebody named, so a route cut to two
     rows would be refused over a guarantor it still names. The two slots
     replace their own rows, in place; everything else is handed back as it
     was. */
  const route = (c.signerPlan || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  const rows = route.map(r => (st.ours.id && r.id === st.ours.id) ? { ...r, ...st.ours }
    : (st.theirs.id && r.id === st.theirs.id) ? { ...r, ...st.theirs } : r);
  if (!st.ours.id) rows.unshift(st.ours);
  if (!st.theirs.id) rows.push(st.theirs);
  const why = saveSignerPlan(c, rows);
  if(why){ s.signersErr = why; mRender(); return; }
  s.signersErr = ''; s.signers = null; s.signersFor = null;
  mCloseSheet();
  if(window.toast) toast(i18t('ap_route_saved'), 'ok');
}

/* -------------------------------------------------------- RENUMBER SHEET ---
   Old number → new number, and the references that move with them. Nothing
   happens until Confirm, and the plan shown is the plan applied — both come
   from clauseRenumberPlan through negoRenumberPlan, so the preview cannot
   drift from the act. */
function mRenumberSheetHtml(){
  const c = mContract();
  if(!c) return '';
  /* the sheet says the true reason where the act would be refused (FE29-4): changes on the table come first */
  if(typeof negoRenumberBlocked==='function' && negoRenumberBlocked(c)==='table') return `
    <div class="m-grab"></div>
    <div class="m-sheet-title">${i18t('mc_renumber')}</div>
    <div class="m-sheet-note">${mEsc(i18t('ng_settle_changes_first'))}</div>
    <button class="m-btn m-btn-quiet" data-m-act="close-sheet">${i18t('act_close')}</button>`;
  let plan = null;
  try{ plan = (typeof negoRenumberPlan==='function') ? negoRenumberPlan(c) : null; }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mRenumberSheetHtml', _); plan=null; }
  const moves = plan && Array.isArray(plan.moves) ? plan.moves.filter(mv=>mv && mv.from!==mv.to) : [];
  const refs = plan && Array.isArray(plan.refs) ? plan.refs : [];
  if(!moves.length) return `
    <div class="m-grab"></div>
    <div class="m-sheet-title">${i18t('mc_renumber')}</div>
    <div class="m-sheet-note">${i18t('mc_nothing_to_renumber')}</div>
    <button class="m-btn m-btn-quiet" data-m-act="close-sheet">${i18t('act_close')}</button>`;
  return `
    <div class="m-grab"></div>
    <div class="m-sheet-title">${i18t('mc_renumber')}</div>
    <div class="m-sheet-note">${i18t('mc_nothing_moves')}</div>
    <div class="m-card m-list" style="background:var(--color-bg)">
      ${moves.map(mv=>`
        <div style="display:flex;align-items:center;gap:10px;padding:var(--s-3) 14px">
          <span style="flex:1;min-width:0;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${mEsc(mv.title||mv.heading||'')}</span>
          <span style="flex:none;font-size:16px;color:var(--color-neutral-600)">${mEsc(mv.from)}</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-400)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
          <span style="flex:none;font-size:16px;font-weight:var(--w-strong)">${mEsc(mv.to)}</span>
        </div>`).join('')}
    </div>
    ${refs.length?`<div class="m-note" style="margin-top:10px">${mEsc(i18t('ng_refs_repointed',{n:refs.length}))}</div>`:''}
    <button class="m-btn m-btn-primary" style="margin-top:var(--s-3)" data-m-act="renumber-apply">${mEsc(i18tn('ng_renumber',moves.length,{n:moves.length}))}</button>
    <button data-dlg-cancel class="m-btn m-btn-quiet" style="margin-top:var(--s-2)" data-m-act="close-sheet">${i18t('act_cancel')}</button>`;
}

/* ------------------------------------------------------------- BEHAVIOUR ---*/

/* THE PHONE ASKS THE SAME QUESTION THE DESKTOP DIALOG ASKS, and it must get the
   same answer: shareModalPrefill holds the order — signing route, then the last
   link sent, then the address on Key terms. This screen used to open with an
   empty box on a contract the app could already address, which is the same
   fault the desktop had in a different form: one record of who the counterparty
   is being ignored in favour of nothing at all.

   TWO DOORS reach this sheet (the next-action button and the overflow sheet),
   so the prefill lives here rather than at either of them. A value the reader
   has already typed is never overwritten. */
function mOpenShareSheet(){
  const s = mS(), c = mContract();
  let email = String(s.shareEmail||'').trim();
  if(!email && c && window.shareModalPrefill){
    try{
      const pre = shareModalPrefill(window.cachedShares ? cachedShares(c) : [], c);
      email = String((pre && pre.email) || '').trim();
    }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mOpenShareSheet', _); email = ''; }
  }
  mOpenSheet('share', { shareEmail: email });
}

function mContractAct(k, btn){
  const s = mS();
  const c = mContract();

  if(k==='overflow'){ mOpenSheet('overflow'); return; }
  if(k==='renumber'){ mOpenSheet('renumber'); return; }
  if(k==='share'){ mOpenShareSheet(); return; }
  if(k==='history'){ mCloseSheet(); s.tab='hist'; mRender(); return; }
  if(k==='copilot'){ mCloseSheet(); if(window.openAI) openAI(); return; }
  if(k==='look-done'){ mCloseSheet(); if(c && window.lookDone) lookDone(c); mRender(); return; }
  /* ---- ON A PHONE A GREY ROW CANNOT EXPLAIN ITSELF, SO IT TALKS ----
     These three rows are already drawn dimmed, and each explained itself with
     a BARE toast — which prints nothing. So the reader tapped a grey row and
     got exactly what a broken row gives: no movement and no word. Touch has no
     hover, so the desktop's answer (a title attribute) is not available here
     and the message IS the explanation. 'warn' rather than 'err': nothing
     failed and nothing was refused unexpectedly — this is a rule, stated. */
  if(k==='edit'||k==='compare'||k==='template'){ mCloseSheet(); if(window.toast) toast(i18t('mc_desk_msg'),'warn'); return; }
  if(k==='edit-locked'){ mCloseSheet(); if(window.toast) toast(i18t('mc_sealed_no_edit'),'warn'); return; }
  /* the true reason: executed (never renumbers), or signed by one party / handed over (fixed until signing restarts) */
  if(k==='renumber-locked'){ mCloseSheet();
    const bl = (c && !mLocked(c) && typeof negoRenumberBlocked==='function') ? negoRenumberBlocked(c) : null;
    const why = bl==='signed'
      ? ((typeof negoHandedOver==='function' && negoHandedOver(c)) ? 'ne_handed_over' : 'ne_signed_frozen')
      : bl==='table' ? 'ng_settle_changes_first' : 'mc_never_renumber';
    if(window.toast) toast(i18t(why),'warn'); return; }

  if(k==='verify'){
    mCloseSheet(); s.tab='hist'; mRender();
    if(typeof negoIntegrityReport==='function' && c){
      negoIntegrityReport(c).then(r=>{ s.verify=r; mRender();
        if(window.toast) toast(i18t(r.ok ? 'mc_verify_ok_toast' : 'mc_verify_bad_toast'), r.ok?'ok':'err');
      }).catch((caughtErr)=>{ globalThis.hatiQuiet?.('mobile-contract:mContractAct (1)', caughtErr); if(window.toast) toast(i18t('mc_verify_failed'),'err'); });
    }
    return;
  }
  if(k==='export-history'){
    mCloseSheet();
    if(!c || typeof negoIntegrityReport!=='function') return;
    negoIntegrityReport(c).then(r=>{
      const html = (typeof negoHistoryExportHtml==='function') ? negoHistoryExportHtml(c, r) : '';
      if(html && window.downloadFile) downloadFile(`${(window.contractRef?contractRef(c):c.id)}-negotiation-history.html`, html, 'text/html');
      if(window.toast) toast(i18t(r.ok?'mc_history_exported_ok':'mc_history_exported_bad'), r.ok?'ok':'warn');
    }).catch((caughtErr)=>{ globalThis.hatiQuiet?.('mobile-contract:mContractAct (2)', caughtErr); if(window.toast) toast(i18t('mc_export_failed'),'err'); });
    return;
  }

  if(k==='renumber-apply'){
    if(!c) return;
    try{
      const applied = (typeof negoRenumberApply==='function') ? negoRenumberApply(c) : null;
      /* ---- AND IT IS SAVED (audit finding 11, 14 Aug 2026) ----
         negoRenumberApply rewrites the wording, writes a history line and
         captures a version — all in memory. Nothing here persisted, so the
         toast below said "recorded in History" over a change that vanished on
         the next reload, taking the repointed cross-references and the history
         line with it. The desktop caller has always saved; this one never did.
         Silent data loss with a confirmation on top of it. */
      if(applied && window.persist) persist(c);
      mCloseSheet();
      /* `applied.headings` is an ARRAY of headings, not a count — the desktop
         reads .length and this printed "[object Object],[object Object]",
         which is the clearest evidence this path had never been run. */
      const n = applied ? (Array.isArray(applied.headings) ? applied.headings.length : Number(applied.headings)||0) : 0;
      if(window.toast) toast(applied ? i18tn('mc_renumbered',n,{n}) : i18t('mc_renumber_refused'), applied?'ok':'warn');
    }catch(e){ if(window.toast) toast(e.message||i18t('mc_renumber_refused'),'err'); }
    mRender();
    return;
  }

  if(k==='share-create'){ Promise.resolve(mShareCreate()).catch(err => globalThis.hatiQuiet?.('mobile-contract:mContractAct (3)', err)); return; }
}

/* The next action, performed. Deliberately the same six kinds wsNextAction
   emits — a seventh here would be a step the desktop does not know about. */
function mDoNextAction(kind){
  const c = mContract();
  if(!c) return;
  if(kind==='evidence'){ if(window.downloadEvidence) downloadEvidence(c); return; }
  /* The readiness act, which the retired floating card used to carry on the
     desktop. The phone reaches the same function through window — one path. */
  if(kind==='issue-signing'){
    if(window.issueSigningAct) return issueSigningAct(c);
    if(window.toast) toast(i18t('mc_nego_on_computer'),'warn');
    return;
  }
  if(kind==='review-changes'){
    /* The workbench, on the phone, with the desktop shell stepping back in
       under a back bar — see the m-redline rules in js/mobile.js. It is the one
       screen the phone does not redraw, because it already reduces to a single
       column and because rebuilding where wording is argued over is the most
       expensive thing in this app to get subtly wrong. */
    if(window.openRedlineWorkbench){ openRedlineWorkbench(c.id); return; }
    if(window.toast) toast(i18t('mc_nego_on_computer'),'warn');   /* same rule as the three rows above */
    return;
  }
  /* ---- THE DEAD PRESS, CLOSED ---- The head's green primary reads "Add
     signers" whenever the route is not open, and nothing here answered it. */
  if(kind==='add-signers'){ mOpenSheet('signers', { signersErr: '' }); return; }
  /* A FILE THEY SIGN (26 Sep 2026): the handover builds the agreed Word file
     and the filing reads a signed copy beside the agreed words — a computer's
     work. Said, never a dead press. */
  if(kind==='ho-hand'||kind==='ho-file'){ if(window.toast) toast(i18t('ho_on_computer'),'warn'); return; }
  if(kind==='share'){ mOpenShareSheet(); return; }
  /* filling in has a page on the phone now (owner's "B", 12 Oct 2026) */
  if(kind==='terms'){ mS().tab='det'; mRender(); return; }
  if(kind==='review'){
    /* A STAGE IS A CLAIM, AND IT HAS ONE ACT (9 Oct 2026): contractLeavesDrafting
       moves it, writes the trail line and asks Copilot's reading — the phone
       set the status by hand. */
    if(c.status==='Draft' && window.contractLeavesDrafting){
      if(contractLeavesDrafting(c, 'sent for review') && window.persist) persist(c);
      if(window.toast) toast(i18t('mc_moved_to_review'),'ok');
      mRender();
    }
    return;
  }
  if(kind==='sign'||kind==='sign-scroll'){
    /* Signing is the one act that must not be a two-tap affair on a phone with
       nothing else on screen: it needs the intent box, the mark and the seal,
       and those live on the signing surface. */
    if(window.signDocument && kind==='sign'){ Promise.resolve(signDocument(c)).catch(err => globalThis.hatiQuiet?.('mobile-contract:mDoNextAction', err)); return; }
    if(window.toast) toast(i18t('mc_confirm_intent'),'warn');
    return;
  }
}

/* Create the share, through the same endpoint and the same payload builder the
   desktop dialog uses. Purpose travels with it; the server is what enforces it. */
async function mShareCreate(){
  const s = mS();
  const c = mContract();
  if(!c) return;
  const email = String(s.shareEmail||'').trim();
  if(!email){ s.shareErr=i18t('mc_share_need_email'); mRender(); return; }
  if(typeof API_MODE==='function' && !API_MODE()){
    s.shareErr=''; mCloseSheet();
    if(window.toast) toast(i18t('mc_sharing_needs_server'),'err');
    return;
  }
  /* A SIGNING LINK FROM THE PHONE ASKS THE DESKTOP'S ONE ISSUING CHECK
     (signLinkRefusal, 4 Oct 2026) — this sheet posts itself, so without it
     the phone was the door round the desk, the review and the check. Said in
     the sheet's own error line, where the address is. */
  /* AND EVERY OTHER KIND ITS OWN ROW OF THE SAME CHECK (linkRefusal, 4 Oct
     2026): a negotiation or read-only link from the phone asked nothing at
     all, so the phone was the door round the desk and the hold. */
  if(s.share==='sign' && window.signLinkRefusal){
    let no=null; try{ no=signLinkRefusal(c,{ email }); }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mShareCreate', _); no=null; }
    if(no){ s.shareErr=no.why; mRender(); return; }
  }else if(window.linkRefusal){
    let no=null; try{ no=linkRefusal(c,{ purpose:s.share, email }); }catch(_){ no=null; }
    if(no){ s.shareErr=no.why; mRender(); return; }
  }
  /* NOTHING LEAVES BEFORE JAMBO HAS READ IT, FROM THE PHONE TOO (fresh-eyes check, 3 Dec 2026): this sheet posts
     /api/shares itself, so the server's read refusal came back as bare error text; the computer's doors ask the one
     gate first (readGateAsk) — its sheet says why, with Read now. The address typed stays in the sheet's state. */
  if(typeof window.readGateOn==='function' && window.readGateOn() && typeof window.readGateAsk==='function'){
    let ok=false; try{ ok=await window.readGateAsk(c); }catch(_){ globalThis.hatiQuiet?.('mobile-contract:mShareCreate (1)', _); ok=false; }
    if(!ok){ s.shareErr=''; mCloseSheet(); return; }
  }
  s.shareErr=''; mRender();
  try{
    if(window.ensureFull) await ensureFull(c);
    const docHash = (window.sha256 && window.canonicalDoc) ? await sha256(canonicalDoc(c)) : null;
    const who = { name:'', email, phone:'' };
    const payload = buildSharePayload(c, docHash, who, { purpose:s.share });
    const r = await api('shares','POST',{ payload, channel:'email', recipient:who,
      expiryDays: s.share==='view'?30:14, durable:s.share!=='sign', purpose:s.share });
    /* Whether they can answer now — the desktop's one writer (reachTake). */
    if(window.reachTake) reachTake(c, r);
    /* ---- THE PHONE IS A THIRD SEND DOOR, and it had the same gap ----
       (owner-reported 23 Aug 2026, on the desktop; found here by walking every
       door rather than only the one reported.) This sheet posts to /api/shares
       itself rather than going through the desktop dialog, so a contract shared
       from a phone stayed "Drafting" exactly as a published round did.
       ONE ACT, SHARED WITH BOTH DESKTOP DOORS — contractLeavesDrafting, reached
       through window like everything else this shell borrows. AFTER the send,
       so a failure moves nothing; the catch below owns that path.
       IT DOES NOT BRANCH ON PURPOSE, matching the desktop dialog: a read-only
       adviser copy and a signing link both put this wording in front of
       somebody outside the building, which is what the rule is about. */
    /* D1 (9 Oct 2026): only once the email really went — a link queued in
       the outbox or refused reached nobody, so the contract stays a draft.
       AND THEN WHAT THE DESKTOP'S SEND DOES, THE SAME ONE ACT (Deep Check R9-11): the version as it went out, their
       move, the signing round closed, out of Draft — shareHandOver; the phone only left Draft. A held signing link
       reached nobody yet. The History line is the route's own (trailLine), added here word for word. */
    let left=false;
    if(r && r.trailLine && window.logAudit){ logAudit(c, r.trailLine.action||'Shared', r.trailLine.detail); left=true; }
    if(r && r.emailSent && !r.heldForTurn && window.shareHandOver){ shareHandOver(c, { purpose:s.share, who:email }); left=true; }
    if(left && window.persist) persist(c);
    mCloseSheet();
    if(window.toast) toast(r && r.emailSent
      ? i18t(s.share==='view'?'mc_share_sent_view':s.share==='sign'?'mc_share_sent_sign':'mc_share_sent_negotiate',{ email })
      : i18t('mc_share_not_mailed',{ email }), (r && r.emailSent)?'ok':'warn');
    if(window.refreshShareOverview) Promise.resolve(refreshShareOverview()).catch(err => globalThis.hatiQuiet?.('mobile-contract:mShareCreate (2)', err));
  }catch(e){
    s.shareErr = (e && e.message) || i18t('mc_share_failed');
    mRender();
  }
}

function mWireContract(root){
  const s = mS();
  root.querySelectorAll('[data-m-ctab]').forEach(b=>b.addEventListener('click',()=>{
    s.tab = b.getAttribute('data-m-ctab'); mRender();
  }));
  /* Read it first: the paper, from its top */
  root.querySelectorAll('[data-m-nl-read]').forEach(b=>b.addEventListener('click',()=>{
    if(s.tab!=='doc'){ s.tab='doc'; mRender(); }
    const sc = document.querySelector('#m-root .m-scroll'); if(sc) sc.scrollTop = 0;
  }));
  mDetWire(root);
  root.querySelectorAll('[data-m-hist]').forEach(b=>b.addEventListener('click',()=>{
    s.hist = b.getAttribute('data-m-hist'); mRender();
  }));
  root.querySelectorAll('[data-m-na]').forEach(b=>b.addEventListener('click',()=>{
    mDoNextAction(b.getAttribute('data-m-na'));
  }));
  root.querySelectorAll('[data-m-share]').forEach(b=>b.addEventListener('click',()=>{
    s.share = b.getAttribute('data-m-share'); mRender();
  }));
  const em = root.querySelector('#m-share-email');
  if(em) em.addEventListener('input',()=>{ s.shareEmail = em.value; });
  /* ---- THE SIGNER PICKER'S SIX FIELDS ----
     Kept in the sheet's own state on every keystroke, exactly as the share
     sheet keeps its address, so a repaint — the error line appearing, the
     keyboard opening — never throws away what has been typed. Bound to the
     ELEMENT rather than delegated because these fields are rebuilt with the
     sheet and there is nothing to arm once. */
  root.querySelectorAll('[data-m-signer]').forEach(inp=>{
    inp.addEventListener('input',()=>{
      const c = mContract(); if(!c) return;
      const [slot, field] = String(inp.getAttribute('data-m-signer')||'').split('.');
      const st = mSignersState(c);
      if(st[slot] && field) st[slot][field] = inp.value;
    });
  });
}

Object.assign(window,{ mContract, mLocked, mContractHtml, mDocHtml, mTermsHtml, mHistHtml, mDetHtml, mDetCountHtml, mDetRead, mDetWire,
  mActionBarHtml, mOverflowSheetHtml, mShareSheetHtml, mRenumberSheetHtml,
  mSignersSheetHtml, mSignersSave, mSignersState,
  mContractAct, mWireContract, mDoNextAction, mShareCreate, mOpenShareSheet, mNoticeStackHtml,
  M_HIST_GROUP, M_SHARE_KINDS });
