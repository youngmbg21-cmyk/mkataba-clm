// HaTi — W-1: draft from a sentence. Globals window-attached.

/* ---------------------------------------------------------------------------
   TYPE WHAT YOU NEED, AND IT FINDS THE PAPER YOU ALREADY HAVE.

   "Two-year supply agreement with Nandi Dairy, 45-day payment, 90 days'
   notice" — and back comes the template this workspace already holds that
   fits, with that template's own questions answered from the sentence, in
   boxes a person then confirms.

   IT IS AN OPTION AND NEVER THE DEFAULT (owner-asked). "Draft from a
   template" is untouched and behaves exactly as it did; this is a fourth row
   in the same menu, so nobody who knows which template they want ever meets
   it.

   THREE RULES DECIDE WHAT THIS IS ALLOWED TO DO, and each is a refusal:

   1. IT PICKS FROM YOUR OWN PAPER AND WRITES NO WORDING. Every candidate is a
      template the ordinary picker already offers — the built-ins, this
      workspace's saved templates, its published company standards — read from
      the SAME three sources that picker reads, so the two doors can never
      offer different paper. A model drafting clauses from scratch walks
      around the playbook, the clause library and every guard this product
      has, and nothing here asks it to.

   2. IT MINTS NOTHING. The last thing it does is press a door that already
      exists — the wizard's own answer step, the saved-template fill, the
      company standard's essentials — so the contract is created by the same
      function, with the same validation and the same audit line, as one
      drafted by hand. f270 greps this file for a creation of its own.

   3. NOTHING ARRIVES UNSEEN. Every value Copilot reads lands in an editable
      box on a screen the reader has to press Create on. A field the chosen
      template does not declare is dropped here as well as at the route
      (draftApplyPrefill) — the browser's half of one wall.

   AND WHERE IT CANNOT RUN IT SAYS SO. No Copilot key, a refusal, nothing that
   fits: each says which, on the same screen, with the ordinary picker one
   press away. A door that opens on silence is worse than a door that is not
   drawn. */

/* One reading of "what paper can this person start from", normalised for the
   model: id, what it is called, what it is for, and the questions it asks.
   Read through `typeof`, so a stage carrying only the built-ins offers only
   those rather than throwing. */
/* ---- THE COMPANY'S OWN STANDARD IS LOOKED AT FIRST (Young ruled it
   20 Sep 2026) ----
   *"the pull should generate from the company Standard contracts. If there is
   no relevant contract then you can manually select from the other options or
   describe that you want the contract from HaTi contracts or other buckets."*

   THREE BUCKETS, IN ONE ORDER, and the order is a FACT off the record rather
   than a judgement the model makes: paper this workspace has approved and
   published outranks paper somebody saved, which outranks the paper HaTi
   ships. `DRAFT_BUCKETS` is the one statement of it — the list this file
   builds in, the word the offer card prints, and the ranking the route is
   told — so a fourth bucket is a line added here and nowhere else.

   IT IS A PREFERENCE AND NOT A WALL, because the owner named both escapes:
   *Pick one myself* is on the same screen and always was, and a sentence that
   names a bucket ("use the HaTi template") is honoured — see the route. */
const DRAFT_BUCKETS = [
  { kind:'lib',     rank:1, en:'company standard', get label(){ return i18t('dr_from_lib'); } },
  { kind:'mine',    rank:2, en:'saved template',   get label(){ return i18t('dr_from_mine'); } },
  { kind:'builtin', rank:3, en:'HaTi template',    get label(){ return i18t('dr_from_builtin'); } },
];
const draftBucket = kind => DRAFT_BUCKETS.find(b => b.kind === kind) || null;
const draftBucketLabel = kind => { const b = draftBucket(kind); return b ? b.label : ''; };
const draftBucketRank = kind => { const b = draftBucket(kind); return b ? b.rank : 99; };

/* ---- WHY YOU DID NOT GET YOUR OWN STANDARD (Young reported it 20 Sep 2026:
   *"it still Pulls from hati templates and not Company Standard"*) ----
   The ranking prefers a company standard and SAYS which shelf it took, but
   it never said the one thing a reader in this position actually needs: was
   my standard passed over, or was there none to pass over? Those are
   different faults and the card was silent on both. A FACT OFF THE RECORD,
   never a guess and never the model's word, drawn only where it is true. */
function draftNoStandards(cands){
  return !(cands||[]).some(c => c && c.kind === 'lib');
}

function draftCandidates(){
  const out=[];
  /* how often the company has used each paper: alike in words, the most used leads (caDraftRank) */
  const usesOf=(kind,id)=>{ try{ if(kind==='lib'){ const t=(typeof tplLibPublished==='function'?tplLibPublished():[]).find(x=>String(x.id)===String(id)); return Number(t&&t.contractsCreated)||0; }
    if(kind==='mine') return Number((typeof templateUsage==='function'?templateUsage(id):{}).count)||0;
    return (typeof builtinUsageCount==='function')?builtinUsageCount(id):0; }catch(_){ globalThis.hatiQuiet?.('draft:usesOf', _); return 0; } };
  const push=(kind,id,name,blurb,fields)=>{ const k=String(id||''); if(!k||!name) return;
    out.push({ kind, id:k, name:String(name), blurb:String(blurb||''), uses:usesOf(kind,k),
      fields:(fields||[]).filter(f=>f&&f.key).map(f=>({ key:String(f.key), label:String(f.label||f.key),
        /* AN OPTION IS A {v,l} PAIR HERE TOO. `f.opts.map(String)` sent the
           model "[object Object]" three times over for "Which side are we
           on?", so it could not answer that question at all. Asked through
           `fieldOpt`, the product's ONE reading of an option, and BOTH halves
           travel: the model matches on the words a person reads and answers
           with the value the box stores. */
        type:String(f.type||'text'), required:!!f.required,
        ...(Array.isArray(f.opts)&&f.opts.length?{opts:f.opts.map(o=>(typeof fieldOpt==='function')
          ? fieldOpt(o) : { v:String(o), l:String(o) })}:{}) })) }); };
  /* The built-in papers, gated by the same role rule the picker uses. */
  if(typeof myCreatableTemplates==='function')
    for(const t of myCreatableTemplates()) push('builtin', t.id, t.kind||t.name, t.blurb, (typeof templateFields==='function')?templateFields(t):[]);
  /* This workspace's own saved templates, and its published company
     standards. Both are editor-only doors, exactly as they are in the picker. */
  const mayEdit = (typeof canEdit!=='function') || canEdit();
  if(mayEdit && typeof customTemplates==='function')
    for(const t of (typeof customTemplatesLive==='function'?customTemplatesLive():customTemplates())) push('mine', t.id, t.name, t.description||t.blurb, (typeof templateFields==='function')?templateFields(t):[]);
  /* ---- A COMPANY STANDARD ASKS THE ESSENTIALS, AND IT USED TO ARRIVE WITH
     NO QUESTIONS AT ALL ---- an empty `fields` made the standards the least
     described paper on the list, so a model asked to fill boxes had nothing
     to fill and every reason to pick something else. Its questions are the
     ones its own door asks — `openContractEssentials` — so those are what
     travel, from `essentialFields()`, the same reading that draws them. */
  if(mayEdit && typeof tplLibPublished==='function')
    for(const t of tplLibPublished()) push('lib', t.id, t.name, t.description,
      (typeof essentialFields==='function') ? essentialFields() : []);
  /* Standards first, saved next, HaTi's own last — stable within a bucket, so
     the picker's own order survives inside each one. */
  return out.map((c,i)=>({c,i}))
    .sort((a,b)=> (draftBucketRank(a.c.kind)-draftBucketRank(b.c.kind)) || (a.i-b.i))
    .map(x=>x.c);
}

/* THE WALL, ON THIS SIDE. A value may only reach a box the chosen template
   actually declares: anything else is dropped rather than carried. Returns a
   COPY of the field list with `def` moved, because these lists are read from
   live getters (a built-in's value label names the workspace currency) and
   writing through them would freeze what the next reader sees. */
function draftApplyPrefill(fields, prefill){
  const p=prefill||{};
  return (fields||[]).map(f=>{
    const has=Object.prototype.hasOwnProperty.call(p, f.key);
    const v=has?String(p[f.key]==null?'':p[f.key]):'';
    if(!has || !v) return f;
    /* WORDS AND THE PAPER DISAGREE ON WHO PAYS: ASKED, NEVER GUESSED (MK-527 fix 1) — the paper's chosen pill and the
       words' answer differ, so neither is chosen and the box says both (payWhoHtml's ask) */
    if(f.key==='side' && f.maps==='category' && (v==='customer'||v==='supplier')){
      let was=''; try{ was=String(f.def||''); }catch(_){ globalThis.hatiQuiet?.('draft:draftApplyPrefill', _); was=''; }
      if((was==='customer'||was==='supplier') && was!==v){
        const a=Object.defineProperties({}, Object.getOwnPropertyDescriptors(f));
        Object.defineProperty(a,'def',{ value:'', enumerable:true, configurable:true, writable:true });
        Object.defineProperty(a,'sideAsk',{ value:{ words:v, paper:was }, enumerable:true, configurable:true, writable:true });
        return a;
      }
    }
    /* Copied by DESCRIPTOR, never spread — `label` and `def` are getters on
       the built-ins, and {...f} reads them once and freezes the answer. This
       is the getter trap THE MAP names four times over. */
    const c=Object.defineProperties({}, Object.getOwnPropertyDescriptors(f));
    Object.defineProperty(c,'def',{ value:v, enumerable:true, configurable:true, writable:true });
    return c;
  });
}
/* The same rule as a plain map, for the two doors that take values rather
   than fields (the company standard's essentials form). */
function draftPrefillFor(fields, prefill){
  const keys=new Set((fields||[]).map(f=>f&&f.key));
  const out={};
  for(const k of Object.keys(prefill||{})) if(keys.has(k) && String(prefill[k]||'').trim()) out[k]=String(prefill[k]).trim();
  return out;
}

/* Which of the questions were answered, named rather than valued: the VALUES
   are one press away in boxes that can be corrected, and printing them here
   as well would be the same fact twice with the second copy uneditable. */
function draftFilledLabels(fields, prefill){
  const p=prefill||{};
  return (fields||[]).filter(f=>f&&Object.prototype.hasOwnProperty.call(p,f.key)&&String(p[f.key]||'').trim())
    .map(f=>String(f.label||f.key));
}

const DRAFT_SENTENCE_MAX = 2000;
/* Copilot is reachable when there is a server to ask and a key on it. Asked
   the way every other Copilot door asks it, so this row is dead in exactly
   the places the others are. */
const draftAiReady = () => !!(typeof API_MODE==='function' && API_MODE() && typeof state!=='undefined' && state && state.aiConfigured);

function openDraftFromSentence(){
  if(typeof canEdit==='function' && !canEdit()){ if(typeof draftWallToast==='function') draftWallToast(); else toast(i18t('wz_viewers_no_create'),'err'); return; }
  /* ---- THE SENTENCE BOX LIVES ON THE NEW AGREEMENT POP-UP (Young, 21 Sep
     2026) ---- the artifact draws "Or describe what you need" ABOVE the
     paper you already have, on one screen, with the caret put in it here.
     The dialog below is kept whole and DORMANT (the Templates overview's own
     precedent) for a stage that does not carry the pop-up; draftRead,
     draftOffer and draftNothingFits read the same ids on either screen. */
  if(typeof openNewAgreement==='function') return openNewAgreement({ say:true });
  const cands=draftCandidates();
  if(!cands.length){ toast(i18t('wz_no_templates_role'),'err'); return; }
  /* Quotes as well, because one of these lands in an ATTRIBUTE. */
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  const ready=draftAiReady();
  const TA='width:100%;min-height:96px;border:1px solid var(--color-divider);background:var(--color-surface);'
    +'border-radius:var(--radius);padding:10px 12px;font:inherit;font-size:var(--t-body);color:inherit;outline:none;resize:vertical';
  openModal(`<div style="padding:20px 22px">
    <h3 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-page);margin:0 0 3px">${i18t('dr_title')}</h3>
    <p style="font-size:var(--t-meta);color:var(--color-neutral-600);margin:0 0 var(--s-3);line-height:1.55">${i18t('dr_lead')}</p>
    ${''/* THE SHELF HINT RIDES THE BOX, not a third sentence on the lead: the
           pop-up diet's own answer for machinery, and this is the one control
           where knowing you may name a shelf changes what you type. */}
    <textarea id="dr-say" rows="3" maxlength="${DRAFT_SENTENCE_MAX}" placeholder="${esc(i18t('dr_ph'))}" title="${esc(i18t('dr_shelf_hint'))}" style="${TA}"></textarea>
    ${ready?'':`<p id="dr-nokey" style="font-size:var(--t-meta);color:var(--color-neutral-600);margin:10px 0 0;line-height:1.55">${i18t('dr_no_ai')}</p>`}
    <div id="dr-out" style="margin-top:12px"></div>
    <div style="display:flex;align-items:center;gap:var(--s-2);margin-top:var(--s-4)">
      <button data-dlg-cancel id="dr-cancel" class="ui-btn">${i18t('act_cancel')}</button>
      <span style="flex:1"></span>
      <button id="dr-pick" class="ui-btn">${i18t('dr_pick_myself')}</button>
      ${ready?`<button id="dr-read" class="ui-btn ui-btn-primary">${i18t('dr_read_it')}</button>`:''}
    </div></div>`, { maxWidth:'620px' });
  const say=document.getElementById('dr-say');
  if(say) say.focus();
  document.getElementById('dr-cancel').addEventListener('click', closeModal);
  /* THE WAY BACK IS THE ORDINARY PICKER, on the same screen — the standing
     rule that a refusal carries its remedy. It is the door that already
     exists, opened with nothing chosen, not a second copy of it. */
  document.getElementById('dr-pick').addEventListener('click',()=>{ closeModal(); if(typeof openWizard==='function') openWizard(); });
  /* Warmed on the way in so the press usually waits for nothing. */
  if(typeof tplLibReady==='function') tplLibReady();
  const read=document.getElementById('dr-read');
  if(read) read.addEventListener('click',()=>draftRead());
  if(say && read) say.addEventListener('keydown',e=>{ if(e.key==='Enter' && (e.metaKey||e.ctrlKey)) read.click(); });
}

/* One press, one call, one spend. */
/* ---- THE CANDIDATES ARE READ AT THE PRESS (Young reported it 20 Sep 2026:
   *"it still Pulls from hati templates and not Company Standard"*) ----
   They were read when the dialog OPENED, one tick after a company-standard
   fetch that nobody awaited — so a reader who typed quickly asked over a
   list with no standards on it at all, and the ranking had nothing to
   prefer. The list is read here instead, once the shelf is known to be
   loaded; `tplLibReady` is one shared flight, so this waits for the warm
   already going rather than starting a second one. */
async function draftRead(given){
  const say=document.getElementById('dr-say'), btn=document.getElementById('dr-read'), out=document.getElementById('dr-out');
  if(!say||!btn||!out) return;
  const sentence=String(say.value||'').trim();
  if(!sentence){ draftSay(out, i18t('dr_say_something')); say.focus(); return; }
  /* The button's MARKUP is kept, not its text: it carries Copilot's sparkle,
     and restoring textContent put back the word without it (26 Sep 2026). */
  const was=btn.innerHTML;
  btn.disabled=true; (window.busySet?busySet(btn,i18t('ct_working')):(btn.textContent=i18t('ct_working'))); out.innerHTML='';
  try{
    /* A CALLER MAY NAME THE LIST; otherwise it is read HERE, at the press.
       The door passes nothing, deliberately — see the note above. */
    if(!given && typeof tplLibReady==='function') await tplLibReady();
    const all=given||draftCandidates();
    if(!all.length){ draftSay(out, i18t('wz_no_templates_role')); return; }
    /* HE CHOOSES ONLY AMONG THE CLOSEST BY THE WORDS (user testing, 2 Dec 2026: "Raw material supply…" got Pallet Pool
       Rental twice): where the words name a paper, only the papers that share the most of them go to Jambo — the same
       narrowing as the New agreement sheet's (naJamboFill) */
    const scoreOf=c=>(typeof window.caDraftScore==='function')?window.caDraftScore(sentence,c):0;
    const topN=Math.max(0,...all.map(scoreOf));
    const cands=topN>0?all.filter(c=>scoreOf(c)===topN):all;
    const r=await api('ai/draft','POST',{ sentence, candidates:cands.map(c=>({ id:c.id, name:c.name, blurb:c.blurb, fields:c.fields, kind:c.kind })) });
    const pick=cands.find(c=>c.id===(r&&r.templateId));
    if(!pick){ draftNothingFits(out, sentence, String((r&&r.why)||''), String((r&&r.closestName)||'')); return; }
    /* Keys the chosen template does not ask for are dropped HERE as well as
       at the route: two halves of one wall, so neither host has to trust the
       other about what this template's questions are. */
    const keys=new Set(pick.fields.map(f=>f.key));
    const prefill={};
    for(const f of (Array.isArray(r.fields)?r.fields:[]))
      if(f && keys.has(f.key) && String(f.value||'').trim()) prefill[f.key]=String(f.value).trim();
    /* WHAT A BOX COULD NOT TAKE is said too, as the New agreement sheet says it (a choice it does not offer, a date or a
       number it cannot hold) — the two doors say the same thing for the same sentence */
    const left=(Array.isArray(r&&r.notApplied)?r.notApplied:[]).slice();
    for(const f of pick.fields){ const v=prefill[f.key]; if(v==null) continue;
      const opts=Array.isArray(f.opts)?f.opts.map(o=>(o&&typeof o==='object')?String(o.v):String(o)):null;
      const bad=(opts&&opts.length&&!opts.includes(v))||(f.type==='date'&&!/^\d{4}-\d{2}-\d{2}$/.test(v))||((f.type==='number'||f.type==='num')&&!/^-?\d+(?:\.\d+)?$/.test(v));   // templates say 'num'
      if(bad){ left.push({ box:String(f.label||f.key), v }); delete prefill[f.key]; } }
    draftOffer(pick, prefill, String((r&&r.why)||''), all, left);
  }catch(e){
    /* A refusal SAYS which — no key, a provider that said no, a rate limit —
       where the reader is looking, and leaves the sentence they typed alone. */
    draftSay(out, (e&&e.message)?String(e.message):i18t('dr_failed'));
  }finally{ btn.disabled=false; btn.innerHTML=was; }
}
/* ---- "NOTHING FITS" IS AN ANSWER, AND IT HAS TWO DOORS (upgrade 4) ----
   Built to the drawing, 18 Sep 2026. The refusal itself is unchanged and still
   leads, and it still mints nothing. What is added under it:

   THE REASON THE MODEL GAVE, where it gave one. The route already returns
   `why` beside the pick, and on a no-pick it is the one thing that tells a
   reader whether to rephrase or to stop trying — "nothing fits" alone cannot.
   Printed as the model's words, escaped, and simply absent where it said
   nothing: an absence is stated, never invented.

   SEND THIS AS A REQUEST. Requests already takes the ask as its own record and
   grants nothing by taking it, and the reader has already written what they
   need — so the form opens with those very words in it, through
   openIntakeForm, the door every other caller opens. Under it, what actually
   happens next: who has been picking requests up and how long they usually
   take, both read off the record by intakeAnswerLine, which REFUSES rather
   than averages two requests into a promise. The list is fetched quietly
   first, because this dialog is reachable without ever having opened Requests.

   WRITE A TEMPLATE FROM THIS, and only where this reader may make new paper —
   mayMakeNewPaper, the product's ONE reading of that grant, which is off by
   default, so for most people this door is simply not drawn and Requests is
   the whole answer. It presses the Templates page's own create door; nothing
   is minted by this dialog. */
async function draftNothingFits(out, sentence, why, closest){
  draftSay(out, i18t('dr_nothing_fits'));
  const p=out.querySelector('#dr-note'); if(!p) return;
  const said=String(why||'').trim(), near=String(closest||'').trim();
  if(said||near){
    const q=document.createElement('p');
    q.id='dr-why';
    q.style.cssText='margin:7px 0 0;font-size:var(--t-meta);color:var(--color-neutral-700);line-height:1.55';
    /* THE NEAREST IS NAMED AND NOT OFFERED — it is a span, never a press. */
    q.textContent=(near?i18t('dr_closest_is',{name:near})+' ':'')+said;
    p.insertAdjacentElement('afterend', q);
  }
  const row=document.createElement('div');
  row.id='dr-doors';
  row.style.cssText='display:flex;gap:9px;flex-wrap:wrap;margin-top:11px';
  (out.querySelector('#dr-why')||p).insertAdjacentElement('afterend', row);

  if(typeof openIntakeForm==='function'){
    const b=document.createElement('button');
    b.type='button'; b.id='dr-ask-team'; b.className='ui-btn';
    b.style.cssText='font-size:var(--t-meta);padding:5px 11px';
    b.textContent=i18t('dr_send_as_request');
    b.addEventListener('click',()=>{ closeModal(); openIntakeForm({ need:String(sentence||''), title:(typeof intakeTitleFrom==='function')?intakeTitleFrom(sentence):'' }); });
    row.appendChild(b);
  }
  /* THE SECOND DOOR IS NOT FOR MOST PEOPLE, and that is the governance rule
     working rather than a gap: writing new paper is the grant that is off by
     default. Drawn only where pressing it would do something. */
  /* AND IT IS THE ONE DOOR'S FIRST START (24 Sep 2026): "From scratch", with
     the reader's own sentence already in the box, so Copilot proposes the
     sections of exactly the paper they asked for — never a blank dialog that
     asks for a name first. */
  if(typeof mayMakeNewPaper==='function' && mayMakeNewPaper() && typeof openNewStandard==='function'){
    const t=document.createElement('button');
    t.type='button'; t.id='dr-write-template'; t.className='ui-btn';
    t.style.cssText='font-size:var(--t-meta);padding:5px 11px';
    t.textContent=i18t('dr_write_template');
    t.addEventListener('click',()=>{ closeModal(); openNewStandard({ start:'scratch', said:String(sentence||'') }); });
    row.appendChild(t);
  }
  /* WHAT HAPPENS NEXT, where the record can say. Quietly loaded and quietly
     skipped: a refusal must never fail over a second fetch. */
  if(typeof intakeAnswerLine!=='function') return;
  try{ if(typeof loadIntake==='function') await loadIntake(); }catch(_){ globalThis.hatiQuiet?.('draft:draftNothingFits (1)', _);}
  let line=null; try{ line=intakeAnswerLine(); }catch(_){ globalThis.hatiQuiet?.('draft:draftNothingFits (2)', _); line=null; }
  if(!line || !document.getElementById('dr-doors')) return;
  const n=document.createElement('p');
  n.id='dr-answers';
  n.style.cssText='margin:7px 0 0;font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.5';
  n.textContent=line;
  row.insertAdjacentElement('afterend', n);
}
function draftSay(out, msg){
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  out.innerHTML=`<p id="dr-note" style="font-size:var(--t-meta);color:var(--color-neutral-600);margin:0;line-height:1.55">${esc(msg)}</p>`;
}
/* What it found, and the one press that takes it. */
function draftOffer(pick, prefill, why, all, notApplied){
  const out=document.getElementById('dr-out'); if(!out) return;
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const filled=draftFilledLabels(pick.fields, prefill);
  out.innerHTML=`<div id="dr-found" style="border:1px solid var(--color-divider);border-radius:var(--radius);padding:12px 14px;background:var(--color-surface)">
    <span style="display:block;font-family:var(--font-mono);font-size:var(--t-micro);color:var(--color-neutral-500);margin-bottom:5px">${i18t('dr_suggests')}</span>
    <span id="dr-name" style="display:block;font-size:var(--t-body);font-weight:var(--w-strong);color:var(--color-text)">${esc(pick.name)}</span>
    ${''/* WHICH SHELF IT CAME OFF. A fact read off the record, not the model's
           word for it, and it belongs beside the name because the whole point
           of the ruling is that the reader can see whether they were given
           the company's own paper. One line on a card that already exists —
           never a band. */}
    ${''/* AND WHERE IT IS NOT ONE, WHY NOT. An absence is stated, never left
           to be inferred from a shelf name: with no standard on the list
           there was none to prefer, and with one there the model's own `why`
           below says what it did not cover. */}
    ${draftBucketLabel(pick.kind)?`<span id="dr-from" style="display:block;font-size:var(--t-label);color:var(--color-neutral-600);margin-top:2px">${
      esc(draftBucketLabel(pick.kind))}${pick.kind!=='lib'&&draftNoStandards(all)?` · ${esc(i18t('dr_no_standards'))}`:''}</span>`:''}
    ${why?`<p style="font-size:var(--t-meta);color:var(--color-neutral-600);margin:5px 0 0;line-height:1.55">${esc(why)}</p>`:''}
    ${''/* NAMED, NOT VALUED. The values are one press away in boxes that can be
           corrected; printed here as well they would be the same fact twice,
           and the uneditable copy is the one that reads as decided. */}
    ${filled.length?`<p id="dr-filled" style="font-size:var(--t-label);color:var(--color-neutral-600);margin:8px 0 0;line-height:1.5">${
      esc(i18tn('dr_also_filled', filled.length, { list: filled.join(', ') }))}</p>`
      :`<p id="dr-filled" style="font-size:var(--t-label);color:var(--color-neutral-600);margin:8px 0 0;line-height:1.5">${i18t('dr_filled_none')}</p>`}
    ${''/* WHAT WAS NOT APPLIED IS SAID (owner's pick, 1 Dec 2026; f1367): their words this paper has no box for */}
    ${(notApplied||[]).length?`<p id="dr-not-applied" style="font-size:var(--t-label);color:var(--st-amber-fg);margin:6px 0 0;line-height:1.5">${
      esc(i18t('na_jb_not_applied',{ list:(notApplied||[]).slice(0,6).map(w=>(w&&typeof w==='object')?String(w.box)+': '+String(w.v):'\u201c'+String(w)+'\u201d').join(' \u00b7 ') }))}</p>`:''}
    <div style="margin-top:10px"><button id="dr-go" class="ui-btn ui-btn-primary">${i18t('dr_use_it')}</button></div>
  </div>`;
  document.getElementById('dr-go').addEventListener('click',()=>draftHandOff(pick, prefill));
}

/* THE HAND-OFF, AND THE WHOLE POINT OF IT: three doors that already exist,
   each opened pre-filled. Nothing is created here — every one of these ends
   at the same Create button a person reaches by hand. */
function draftHandOff(pick, prefill){
  /* THE POP-UP IS THE PICKER NOW (21 Sep 2026): where the New agreement
     pop-up is open the chosen paper lights on its own screen and its
     questions arrive pre-filled in the card; nothing closes and nothing
     opens. Answers false where it is not, and the three doors below stand. */
  if(typeof naPickFromDraft==='function' && naPickFromDraft(pick, prefill)) return;
  closeModal();
  if(pick.kind==='builtin'){ if(typeof openWizard==='function') openWizard(pick.id, prefill); return; }
  if(pick.kind==='mine'){ if(typeof createFromCustomTemplate==='function') createFromCustomTemplate(pick.id, prefill); return; }
  if(typeof tplLibNewContract==='function') tplLibNewContract(pick.id, prefill);
}

/* ---- THE DETAILS IN YOUR WORDS, READ WITHOUT AI (owner, 24 Oct 2026: "Free
   reader" — "I should be able to simply write the type of contract i want with
   the details in the jambo side panel and it drops me in step 2 with the details
   filled in") ----
   A reading of the sentence, never a guess and never a model: how long it runs,
   the payment days, the notice, the value and the start, each with the exact
   words it was read from (shown on the sheet as "Where in your words"). The
   values become a prefill whose keys are every name the three forms use for the
   same fact; draftApplyPrefill's wall then lets only the boxes the chosen paper
   declares take them. A value in another currency than the form's is said and
   not filled: no rate is ever guessed. */
const DRAFT_NUM_WORDS = { one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12,
  en:1, ett:1, 'två':2, tre:3, fyra:4, fem:5, sex:6, sju:7, 'åtta':8, nio:9, tio:10, tolv:12 };
const DRAFT_MONTHS = { jan:0, january:0, januari:0, feb:1, february:1, februari:1, mar:2, march:2, mars:2, apr:3, april:3, may:4, maj:4,
  jun:5, june:5, juni:5, jul:6, july:6, juli:6, aug:7, august:7, augusti:7, sep:8, sept:8, september:8, oct:9, october:9, okt:9, oktober:9,
  nov:10, november:10, dec:11, december:11 };
/* Kenya's own ways of writing it (KSh, Kshs, shillings) read as KES, as kr and kronor read as SEK (1 Dec 2026) */
const DRAFT_CUR_RE = '(SEK|KES|KSHS|KSH|EUR|USD|GBP|NOK|DKK|kr|kronor|shillings?|€|\\$|£)';
/* the eleven Incoterms 2020 rules, as a request or a paper names them */
const DRAFT_INCOTERM_RE = '(EXW|FCA|FAS|FOB|CFR|CIF|CPT|CIP|DAP|DPU|DDP)';
const draftNumOf = w => { const x = String(w || '').toLowerCase(); return /^\d+$/.test(x) ? Number(x) : (DRAFT_NUM_WORDS[x] || 0); };
/* ---- AN AMOUNT AS IT IS WRITTEN, EVERY DIGIT KEPT (fix brief, 2 Dec 2026, #1: "SEK 2,000,000" was read as 2000) ----
   The numeral's whole run is read: thousands may be grouped by a comma, a point or a space ("2,000,000", "2.000.000",
   "2 000 000"); where both a comma and a point stand, the LAST one is the decimal mark ("1,250.50", "1.250,50"); one mark
   followed by exactly three digits groups thousands ("2,500" = 2500), by one or two digits it is a decimal ("1.5M").
   A word after it multiplies (k, m, million, miljoner, thousand, tusen). Returns 0 for what is not an amount. */
const DRAFT_AMOUNT_RE = '\\d{1,3}(?:(?:,|\\.|\\s|\\u00a0|\\u202f)\\d{3})+(?:[.,]\\d{1,2})?(?!\\d)|\\d+(?:[.,]\\d{1,2})?(?!\\d)';
function draftAmountNum(raw, mult){
  let t = String(raw == null ? '' : raw).trim().replace(/[\s\u00a0\u202f]+/g, ' ');
  if (!/^\d[\d ,.]*$/.test(t)) return 0;
  t = t.replace(/ (?=\d{3}(?!\d))/g, '');
  if (/ /.test(t)) return 0;
  const lastC = t.lastIndexOf(','), lastP = t.lastIndexOf('.');
  let n;
  if (lastC >= 0 && lastP >= 0){
    const dec = lastC > lastP ? ',' : '.', grp = dec === ',' ? '.' : ',';
    n = Number(t.split(grp).join('').replace(dec, '.'));
  } else {
    const mark = lastC >= 0 ? ',' : (lastP >= 0 ? '.' : '');
    const parts = mark ? t.split(mark) : [t];
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) n = parts.every((x, i) => i === 0 || x.length === 3) ? Number(parts.join('')) : NaN;
    else n = Number(parts.join('.'));
  }
  if (!isFinite(n) || n <= 0) return 0;
  const m = String(mult || '').toLowerCase();
  if (/^(k|thousand|tusen)$/.test(m)) n *= 1e3; else if (/^(m|mn|million|millions|miljon|miljoner)$/.test(m)) n *= 1e6;
  return Math.round(n * 100) / 100;
}
function draftWordsRead(sentence){
  const s = String(sentence || '');
  const out = [];
  const add = (k, say, quote, put) => { if (!out.some(f => f.k === k)) out.push({ k, say, quote: String(quote || '').trim(), put: put || {} }); };
  const NUMW = '(\\d{1,3}|' + Object.keys(DRAFT_NUM_WORDS).join('|') + ')';
  /* PAYMENT: "45-day payment", "payment within 45 days", "net 45", "45 dagars betalning" */
  let m = new RegExp('\\bnet\\s*(\\d{1,3})\\b', 'i').exec(s)
    || new RegExp('\\b(\\d{1,3})[\\s-]*days?[\'’]?\\s*(?:payment|credit|to pay)\\b', 'i').exec(s)
    || new RegExp('\\b(?:pay(?:ment)?|paid|invoices?(?:\\s+(?:are|is))?\\s+(?:paid|due))\\s+(?:with)?in\\s+(\\d{1,3})\\s*days?\\b', 'i').exec(s)
    || new RegExp('\\b(\\d{1,3})\\s*dagars\\s*betal\\w*', 'i').exec(s);
  if (m){ const n = String(Number(m[1])); add('pay', i18tn('na_rd_days', Number(n), { n }), m[0], { payDays: n, paymentDays: n, creditDays: n }); }
  /* WHO PAYS WHOM (MK-527 fix 1): "we pay them" fills Who pays whom as "We pay them" (the record's 'supplier': they supply
     us); words saying both ways fill nothing and say so, so the person answers */
  const pw = typeof payWhoOfWords === 'function' ? payWhoOfWords(s) : { side: '' };
  if (pw.side === 'supplier' || pw.side === 'customer') add('side', i18t(pw.side === 'supplier' ? 'na_rd_we_pay' : 'na_rd_they_pay'), pw.quote, { side: pw.side });
  else if (pw.side === 'both') add('side', i18t('na_rd_pays_both'), pw.quote, {});
  /* NOTICE: "90 days' notice", "notice of 90 days", "90 dagars uppsägning"; months are said, filled only as days */
  m = new RegExp('\\b' + NUMW + '[\\s-]*(days?|months?)[\'’]?\\s*(?:written\\s+)?notice\\b', 'i').exec(s)
    || new RegExp('\\bnotice(?:\\s+period)?(?:\\s+of)?\\s+' + NUMW + '\\s*(days?|months?)\\b', 'i').exec(s)
    || new RegExp('\\b' + NUMW + '\\s*(dagars|månaders)\\s*uppsägning\\w*', 'i').exec(s);
  let noticeAt = -1;
  if (m){ const n = draftNumOf(m[1]); const days = /^(day|dag)/i.test(m[2]);
    if (n){ noticeAt = m.index; add('notice', i18tn(days ? 'na_rd_days' : 'na_rd_months', n, { n }), m[0], days ? { noticeDays: String(n) } : {}); } }
  /* TERM: "two-year", "for 3 years", "24 months", "två år" — not the notice's own months */
  const tRe = new RegExp('\\b' + NUMW + '[\\s-]*(years?|yrs?|months?|år|månader|månad)\\b(?![\'’]?\\s*(?:written\\s+)?notice)', 'ig');
  let term = null;
  for (let t; (t = tRe.exec(s));){ if (t.index === noticeAt) continue; const n = draftNumOf(t[1]); if (n){ term = { n, months: /^(y|år)/i.test(t[2]) ? n * 12 : n, quote: t[0], year: /^(y|år)/i.test(t[2]) }; break; } }
  /* START: "from 1 November 2026", "starting 2026-11-01", "från 1 november 2026" */
  let start = '';
  m = /\b(?:from|starting(?:\s+on)?|start(?:s|ing)?\s+on|commencing|från|med\s+start)\s+(\d{4})-(\d{2})-(\d{2})\b/i.exec(s);
  if (m) start = `${m[1]}-${m[2]}-${m[3]}`;
  else { m = /\b(?:from|starting(?:\s+on)?|start(?:s|ing)?\s+on|commencing|från|med\s+start)\s+(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-zåäö]{3,9})\.?\s+(\d{4})\b/i.exec(s);
    if (m && DRAFT_MONTHS[m[2].toLowerCase()] != null){ const d = new Date(Date.UTC(Number(m[3]), DRAFT_MONTHS[m[2].toLowerCase()], Number(m[1])));
      if (!isNaN(d)) start = d.toISOString().slice(0, 10); } }
  const startQ = m ? m[0] : '';
  if (term){
    const put = {};
    if (start){ const d = new Date(start + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + term.months); d.setUTCDate(d.getUTCDate() - 1); put.expiry = d.toISOString().slice(0, 10); }
    /* the term in years, for a paper's own term field (tplFieldFact termYears) */
    if (term.year) put.termYears = String(term.n);
    add('term', term.year ? i18tn('na_rd_years', term.n, { n: term.n }) : i18tn('na_rd_months', term.n, { n: term.n }), term.quote, put);
    out.find(f => f.k === 'term').months = term.months;
  }
  if (start) add('start', (typeof fmtDocDate === 'function') ? fmtDocDate(start) : start, startQ, { effDate: start });
  /* VALUE: a currency beside an amount ("SEK 1.2M", "1,200,000 kr", "€500k") */
  const MULT = '(k|m|mn|millions?|miljoner|miljon|thousand|tusen)';
  m = new RegExp(DRAFT_CUR_RE + '\\s?(' + DRAFT_AMOUNT_RE + ')(?:\\s?' + MULT + ')?(?![A-Za-z])', 'i').exec(s)
    || new RegExp('\\b(' + DRAFT_AMOUNT_RE + ')(?:\\s?' + MULT + ')?\\s?' + DRAFT_CUR_RE + '(?![A-Za-z])', 'i').exec(s);
  if (m){
    const curFirst = /^\D/.test(m[0]);
    const cur = String(curFirst ? m[1] : m[3]).toUpperCase().replace(/^KRONOR$|^KR$/, 'SEK').replace(/^KSHS?$|^SHILLINGS?$/, 'KES').replace('€', 'EUR').replace('$', 'USD').replace('£', 'GBP');
    const raw = String(curFirst ? m[2] : m[1]), mult = String((curFirst ? m[3] : m[2]) || '').toLowerCase();
    const num = draftAmountNum(raw, mult);
    if (num > 0){
      /* THE AMOUNT KEEPS THE CURRENCY IT WAS SAID IN (user testing, 2 Dec 2026: "KES 3.5 million" was stored, and
         written into the contract, as SEK 3 500 000): the value is filled and its currency carried with it (`cur`), so
         the new contract is stamped in that currency (draftCurrencyOf, the New agreement sheet's Create) */
      const shown = (typeof fmtMoneyShortIn === 'function') ? fmtMoneyShortIn(num, cur) : `${cur} ${num}`;
      /* A PRICE PER SEASON IS NOT THE CONTRACT'S VALUE (5 Dec 2026, MK-527 seen on the real page: "SEK 600,000 per season"
         went into the Contract value box): an amount said per season, month, quarter, week or day is shown with its period and fills no value box
         — never multiplied into a total (the same rule as the volume below, and the facts' factsBoxPeriod) */
      /* a year stays the value, as user testing settled ("SEK 2,000,000 per year" is 2,000,000, 2 Dec 2026) */
      const per = /^\s*(?:(?:per|a|an|each|every|\/)\s*(season|month|quarter|week|day)\b|(seasonal(?:ly)?|monthly|quarterly|weekly|daily)\b|per\s+(säsong|månad|kvartal|vecka|dag))/i.exec(s.slice(m.index + m[0].length));
      if (per) add('value', shown + ' ' + per[0].trim(), m[0] + per[0], { currency: cur });
      else add('value', shown, m[0], { value: String(Math.round(num)), currency: cur });
      const vf = out.find(f => f.k === 'value'); vf.cur = cur;
      /* the amount as said, with its period, for the readers that keep a period (the facts' Value line) — never a box */
      vf.amount = Math.round(num); if (per) vf.per = String(per[1] || per[2] || per[3] || '').toLowerCase();
    }
  }
  /* THE DELIVERY TERM (user testing, 2 Dec 2026: a request for "DAP Stockholm" reached a form that never heard it): one
     of the eleven Incoterms rules, with the place after it where one is named ("DAP Stockholm", "FCA Mombasa port") */
  m = new RegExp('\\b' + DRAFT_INCOTERM_RE + '\\b(?:\\s+(?:incoterms?(?:\\s*20\\d\\d)?\\s*,?\\s*)?([A-ZÅÄÖ][A-Za-zÅÄÖåäö\\-]+(?:\\s+[A-ZÅÄÖ][A-Za-zÅÄÖåäö\\-]+)?))?').exec(s);
  if (m){ const term = (m[1] + (m[2] ? ' ' + m[2] : '')).trim(); add('delivery', term, m[0], { deliveryTerm: term, incoterm: m[1] }); }
  /* HOW MUCH, AND FOR HOW LONG (user testing, 2 Dec 2026: "500 tonnes of silica sand per month" — neither the volume nor
     the sand was picked up): the amount, its unit and its period as said. A paper's tonnes-a-year box takes it only
     when it was said a year; a monthly figure is shown, never multiplied into a yearly one (the server's
     AI_PERIOD_RULE, the same rule for Jambo) */
  const UNIT = '(tonnes?|tons?|metric\\s+tonnes?|mt|kg|kilos?|litres?|liters?|units?|pieces?|pcs|bags?|pallets?|containers?|trucks?|loads?|cartons?|bottles?)';
  const PER = '(?:\\s*(per\\s+(?:year|annum|month|week|day)|a\\s+(?:year|month|week|day)|each\\s+(?:year|month|week)|yearly|annually|monthly|weekly|daily|p\\.?\\s?a\\.?|om\\s+året|per\\s+(?:år|månad|vecka)|i\\s+månaden))?';
  m = new RegExp('\\b(' + DRAFT_AMOUNT_RE + ')\\s*' + UNIT + '\\b' + PER, 'i').exec(s);
  let qtyAt = null;
  if (m){
    const n = draftAmountNum(m[1], ''), per = String(m[3] || '').toLowerCase();
    if (n > 0){
      const year = /year|annum|annual|p\.?\s?a|året|år/.test(per);
      const what = m[0].trim();
      add('volume', what, what, Object.assign({ quantity: what }, year && /^(?:metric\s+)?(?:tonnes?|tons?|mt)$/i.test(m[2]) ? { volume: String(n) } : {}));
      qtyAt = { start: m.index, end: m.index + m[0].length - (m[3] ? m[3].length : 0), per: !!m[3], n, tonnes: /^(?:metric\s+)?(?:tonnes?|tons?|mt)$/i.test(m[2]) };
    }
  }
  /* THE RESPONSE TIME: "response time 24 hours", "respond within 4 hours", "response within 2 days" — in hours */
  m = /\b(?:respon(?:se|d|ds|ding)(?:\s+time)?|call[\s-]?out|on[\s-]?site\s+within|svarstid)\s*(?:of|is|:|=|-|within|in|inom)?\s*(?:within\s+)?(\d{1,3})\s*(hours?|hrs?|h|days?|timmar|dagar)\b/i.exec(s);
  if (m){ const n = Number(m[1]) * (/^(?:day|dag)/i.test(m[2]) ? 24 : 1);
    if (n > 0) add('response', i18tn('na_rd_hours', n, { n }), m[0], { respHrs: String(n), responseHours: String(n) }); }
  /* WHAT IS BOUGHT, RIGHT AFTER ITS AMOUNT: "500 tonnes of silica sand" — the strongest saying of it */
  if (qtyAt){
    const after = s.slice(qtyAt.end).match(/^\s+(?:of\s+)?([A-Za-zÅÄÖåäö][A-Za-zÅÄÖåäö-]*(?:\s+[a-zåäö][a-zåäö-]*){0,3}?)(?=\s*(?:[,.;:()\n]|$|\bfrom\b|\bto\b|\bat\b|\bfor\b|\bwith\b|\bworth\b|\bon\b|\bover\b|\bper\b|\ba\s+(?:year|month|week|day)\b|\beach\b|\bevery\b|\bmonthly\b|\byearly\b|\bannually\b|\bweekly\b|\bdaily\b))/);
    const what = after ? after[1].trim() : '';
    if (what && what.length >= 3 && !/^(?:per|a|an|the|each|every|monthly|yearly|annually|weekly|daily)$/i.test(what)){
      add('product', what, after[0].trim(), { packType: what, product: what, material: what, goods: what });
      /* the period said after the goods ("500 tonnes of silica sand per month") is the amount's period */
      const v = out.find(f => f.k === 'volume'), tail = s.slice(qtyAt.end + after[0].length);
      const pm = v && !qtyAt.per ? new RegExp('^' + PER).exec(tail) : null;
      if (pm && pm[1]){ const span = s.slice(qtyAt.start, qtyAt.end + after[0].length + pm[0].length).trim();
        v.say = (v.say + ' ' + pm[0].trim()).trim(); v.quote = span; v.put = { quantity: v.say };
        if (/year|annum|annual|p\.?\s?a|året|år/i.test(pm[1]) && qtyAt.tonnes) v.put.volume = String(qtyAt.n); }
    }
  }
  /* WHAT IS SUPPLIED: "the supply of corrugated cartons", "supplying PET preforms" — the words up to the next comma,
     to whichever of the papers' own boxes names it (packaging, product, material, equipment) */
  m = /\b(?:supply|supplying|deliver(?:y|ing)|provision)\s+of\s+([A-Za-zÅÄÖåäö0-9][^,.;:()\n]{2,60}?)(?=\s*(?:[,.;:()\n]|$|\bfrom\b|\bto\b|\bat\b|\bfor\b|\bwith\b|\bworth\b|\bon\b))/i.exec(s);
  if (m){ const what = m[1].trim(); add('product', what, m[0], { packType: what, product: what, material: what, goods: what }); }
  /* …AND THE OTHER WAYS PEOPLE SAY IT (user testing, 2 Dec 2026: "Material supplied showed as not said yet although I
     wrote silica sand"): "material: silica sand", "supplying silica sand", "to supply us silica sand", "for silica sand"
     — the words named as what is bought, never a word about the deal itself (a year, us, the agreement) */
  if (!out.some(f => f.k === 'product')){
    const NOT = /^(?:a|an|the|us|our|you|your|them|their|it|this|that|\d|one|two|three|year|years|month|months|day|days|agreement|contract|raw|materials?|goods|products?|supply|services?)\b/i;
    const PATS = [
      /\b(?:materials?|products?|goods|commodity|item|items)\s*(?::|=|-|\bis\b|\bare\b|\bwill be\b)\s*([A-Za-zÅÄÖåäö][^,.;:()\n]{2,50}?)(?=\s*(?:[,.;:()\n]|$|\bfrom\b|\bat\b|\bwith\b|\bworth\b))/i,
      /\b(?:supplying|supplies|supply|deliver(?:s|ing)?|sell(?:s|ing)?|buy(?:ing)?|purchas(?:e|ing))\s+(?:us\s+|to\s+us\s+)?(?:with\s+)?(?:\d[\d.,]*\s*(?:tonnes?|tons?|kg|kilos?|litres?|liters?|units?|bags?|pallets?|containers?)\s+(?:of\s+)?)?([A-Za-zÅÄÖåäö][^,.;:()\n]{2,50}?)(?=\s*(?:[,.;:()\n]|$|\bfrom\b|\bto\b|\bat\b|\bfor\b|\bwith\b|\bworth\b|\bon\b|\bover\b|\bper\b|\bevery\b|\beach\b|\bmonthly\b|\bstarting\b|\buntil\b|\bagreement\b))/i,
      /* "we need quicklime for the kilns", "we require 3 forklifts": what is needed, never what it is for */
      /\b(?:need|needs|require|requires|order|orders|ordering)\s+(?:some\s+|more\s+)?([a-zåäö][a-zåäö-]{2,}(?:\s+[a-zåäö][a-zåäö-]{2,}){0,2}?)(?=\s*(?:[,.;:()\n]|$|\bfor\b|\bfrom\b|\bat\b|\bto\b|\bworth\b|\bon\b|\bover\b|\bper\b|\bstarting\b))/i,
      /* "they pay for damage", "liable for loss": what a party answers for, never what is bought (5 Dec 2026) */
      /(?<!\b(?:pay|pays|paid|paying|liable|responsible|accountable|compensate|compensates|charge|charges|account)\s+)\bfor\s+(?:the\s+)?([a-zåäö][a-zåäö-]{2,}(?:\s+[a-zåäö][a-zåäö-]{2,}){0,3})(?=\s*(?:[,.;:()\n]|$|\bfrom\b|\bat\b|\bworth\b|\bon\b|\bover\b|\bper\b|\bstarting\b))/i,
    ];
    for (const re of PATS){
      const g = new RegExp(re.source, 'gi');
      for (let x; (x = g.exec(s));){
        const what = String(x[1] || '').trim().replace(/\s+(?:agreement|contract)$/i, '');
        /* a company is who supplies, never what (Silica Mining Ltd) */
        if (what.length < 3 || NOT.test(what) || /\b(?:agreement|contract)\b/i.test(what)
          || /\b(?:ltd|limited|ab|inc|llc|llp|plc|gmbh|oy|as|bv|co|corp|company)\.?$/i.test(what) || /^[A-ZÅÄÖ][\w&'-]*(?:\s+[A-ZÅÄÖ][\w&'-]*)+$/.test(what)) continue;
        add('product', what, x[0], { packType: what, product: what, material: what, goods: what }); break;
      }
      if (out.some(f => f.k === 'product')) break;
    }
  }
  /* THEIR EMAIL: an address in the sentence goes to the sheet's Their email box, which every paper has (fix brief,
     2 Dec 2026, #7: "email young.mbagaya@yahoo.com" was said "Not applied (this paper has no box for it)") */
  m = /(?:^|[\s(<:,;])([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})(?=$|[\s)>.,;:!?])/.exec(s);
  if (m) add('email', m[1], m[1], { cpemail: m[1] });
  return out;
}
/* ---- WHICH STREAM IT IS FILED IN, READ — NEVER GUESSED (owner, 1 Dec 2026: "jambo should already be highlighting or
   recommending which folder the contract should go to. If I do not have access … jambo should state this and ask me
   to ask for admin permission"; "yes allow another stream") ----
   ONE reading, no model. In order, the first that speaks:
   1. THE WORDS: a stream whose name shares a word with the sentence — by its word family (caDraftWords) or as the
      start of the other ("transport" · "Transportation", five letters at least). One stream ahead = picked; two or
      more alike = all suggested, none picked (a close call is the person's); the one ahead that the person may not
      file in = `wall`, named so they can ask an admin, never picked, and nothing else picked for them.
   2. THE PARTY: the stream their latest contract with this party was filed in.
   3. THE PAPER: the template's own stream.
   4. THE ONLY ONE: the person may file in one stream alone.
   A private stream the person is not named on is never read, named or suggested (o.streams carry `priv`/`may`).
   Returns { pick, why: 'words'|'party'|'paper'|'only', quote, both: [ids], wall } or null. */
const DRAFT_STREAM_PREFIX = 5;
function draftStreamFor(sentence, o){
  o = o || {};
  const S = (o.streams || []).filter(x => x && x.id && x.name && !(x.priv && !x.may));
  if (!S.length) return null;
  const may = S.filter(x => x.may);
  const fam = t => (typeof caDraftWords === 'function') ? caDraftWords(t) : String(t || '').toLowerCase().split(/[^a-z0-9à-ÿ]+/).filter(w => w.length > 2);
  const stem = t => (typeof caDraftWords === 'function') ? caDraftWords(t, 'stem') : fam(t);
  /* the party's own name says who, never what ("Kenya Logistics Ltd" picks no Logistics) */
  const partyW = new Set(String(o.party || '').toLowerCase().split(/[^a-z0-9à-ÿ]+/).filter(Boolean));
  const raw = ((typeof caDraftWords === 'function') ? caDraftWords(sentence, true) : fam(sentence)).filter(w => !partyW.has(w));
  const pre = (a, b) => a.length >= DRAFT_STREAM_PREFIX && b.length >= DRAFT_STREAM_PREFIX && (a.startsWith(b) || b.startsWith(a));
  const hitsOf = x => {
    const F = new Set(fam(x.name)), T = stem(x.name);
    return raw.filter(w => { const f = fam(w)[0], st = stem(w)[0]; return (f && F.has(f)) || (st && T.some(t => pre(t, st))); });
  };
  const scored = S.map(x => ({ x, hit: hitsOf(x) })).filter(r => r.hit.length);
  if (scored.length){
    const top = Math.max(...scored.map(r => r.hit.length));
    const tops = scored.filter(r => r.hit.length === top);
    const quote = [...new Set(tops.flatMap(r => r.hit))].join(', ');
    if (tops.length === 1){
      const r = tops[0];
      return r.x.may ? { pick: r.x.id, why: 'words', quote, both: [], wall: null } : { pick: '', why: 'words', quote, both: [], wall: r.x.id };
    }
    const ok = tops.filter(r => r.x.may);
    if (ok.length === 1) return { pick: ok[0].x.id, why: 'words', quote, both: [], wall: null };
    if (ok.length) return { pick: '', why: 'words', quote, both: ok.map(r => r.x.id), wall: null };
    return { pick: '', why: 'words', quote, both: [], wall: tops[0].x.id };
  }
  const has = id => may.some(x => x.id === id);
  if (o.lastWith && has(o.lastWith)) return { pick: o.lastWith, why: 'party', quote: '', both: [], wall: null };
  if (o.paper && has(o.paper)) return { pick: o.paper, why: 'paper', quote: '', both: [], wall: null };
  if (may.length === 1) return { pick: may[0].id, why: 'only', quote: '', both: [], wall: null };
  return null;
}
/* the stream this party's latest contract in the reader's book was filed in ('' when none) */
function draftStreamLastWith(party){
  const n = String(party || '').trim().toLowerCase(); if (!n) return '';
  const book = (typeof state === 'object' && state && Array.isArray(state.contracts)) ? state.contracts : [];
  const mine = book.filter(c => c && c.folder && String(c.counterparty || '').trim().toLowerCase() === n);
  mine.sort((a, b) => String(b.updated_at || b.created || '').localeCompare(String(a.updated_at || a.created || '')));
  return mine.length ? String(mine[0].folder) : '';
}
/* every value the reading found, as one prefill (each form takes only the boxes it declares) */
/* the currency an amount in the sentence was said in ('KES', 'SEK' …), '' where none was said */
function draftCurrencyOf(sentence){ const f = draftWordsRead(sentence).find(x => x.k === 'value'); return (f && /^[A-Z]{3}$/.test(f.cur || '')) ? f.cur : ''; }
function draftWordsPrefill(facts){ return (facts || []).reduce((p, f) => Object.assign(p, f.put || {}), {}); }

Object.assign(window,{DRAFT_STREAM_PREFIX,draftStreamFor,draftStreamLastWith,DRAFT_BUCKETS,draftNoStandards,draftBucket,draftBucketLabel,draftBucketRank,draftCandidates,draftApplyPrefill,draftPrefillFor,draftFilledLabels,draftAiReady,openDraftFromSentence,draftRead,draftOffer,draftNothingFits,draftHandOff,DRAFT_SENTENCE_MAX,draftWordsRead,draftWordsPrefill,draftCurrencyOf,DRAFT_INCOTERM_RE,draftAmountNum,DRAFT_AMOUNT_RE,DRAFT_NUM_WORDS,DRAFT_MONTHS,draftNumOf});
