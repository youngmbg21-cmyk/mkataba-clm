// HaTi — Templates page + the "Our standards" page (view-playbook).
// Globals window-attached like every other view module.
//
// Templates: the built-in HaTi generators (TEMPLATES), the workspace's own
// custom templates (uploaded documents or contracts saved as templates,
// persisted in state.settings.customTemplates through saveSettings so they
// work in both local and server mode), and the bundled HaTi sample PDFs.
// Our standards: the clause library + per-type playbook plus a portfolio
// deviations list. It keeps its route (view-playbook) and now has its own
// sidebar door under Administration. It used to be reached only through the
// Templates page — but setting the rules a company holds paper to is
// governance, done rarely and by an admin, and it does not belong inside the
// screen people open to draft from. The two views still share this file
// because they share the template model, not because they share a door.

/* ============================================================ CUSTOM TEMPLATES */
function customTemplates(){ return (state.settings&&state.settings.customTemplates)||[]; }
/* the ones a new contract may be drafted from: an ARCHIVED template stays on the Templates page and leaves every picker
   (owner, 8 Dec 2026: "Add archive"; the server refuses a new contract from one too) */
function customTemplatesLive(){ return customTemplates().filter(t=>t&&t.archived!==true); }
/* WHERE A CONTRACT CAME FROM — THE ONE READING (owner, 8 Dec 2026: "fix both", shown on the Dossier). Either list: a
   drafting template (templateId/templateRef) or a company standard (libraryTemplateId). Its name and version are the
   contract's own; its state now is the reader's own list where it holds the template, else the server's answer through the
   reader's walls (`c._tpl`, srvTplOriginOf): 'live' · 'archived' · 'hidden' · 'deleted', or null when not known —
   never guessed "deleted". `now` its current version where the reader may see it. Null: made from no template. */
function templateOriginOf(c){
  if(!c) return null;
  const S=(c._tpl&&typeof c._tpl==='object')?c._tpl:null;
  if(c.libraryTemplateId){
    const f=c.templateForm||{};
    return { kind:'library', name:String(f.templateName||c.templateName||''), v:Number(f.versionNumber)||0,
      state:S&&S.kind==='library'?S.state:null, now:S&&S.now?Number(S.now):null };
  }
  const tid=c.templateId||c.templateRef;
  if(!tid) return null;
  let mine=null; try{ mine=customTemplates().find(t=>t&&String(t.id)===String(tid))||null; }catch(_){ globalThis.hatiQuiet?.('views/library:templateOriginOf', _); mine=null; }
  if(mine) return { kind:'list', name:String(mine.name||c.templateName||''), v:Number(c.templateVersion)||0,
    state:mine.archived===true?'archived':'live', now:templateVersionNo(mine) };
  return { kind:'list', name:String(c.templateName||''), v:Number(c.templateVersion)||0,
    state:S&&S.kind==='list'?S.state:null, now:S&&S.now&&S.state!=='hidden'?Number(S.now):null };
}
function saveCustomTemplates(list, opts){
  state.settings=state.settings||{};
  const prev=state.settings.customTemplates;
  state.settings.customTemplates=list;
  // Templates are managed by Admin AND Legal, but PUT /api/settings is
  // admin-only — a Legal user saving one used to get "Settings save failed"
  // and lose the change. Template writes go through their own endpoint.
  /* A REFUSED SAVE PUTS THE LIST BACK (Rule 2 fix P2, reviewer's finding): the server may refuse (new paper, a stream
     move, an out-of-date list); the page then holds the list as it was, so the refusal is not sent again with every
     later save, and answers true only once the server took it */
  if(typeof API_MODE==='function' && API_MODE()){
    return api('settings/templates','PUT',{customTemplates:list})
      .then(()=>true)
      .catch(e=>{
        if(state.settings.customTemplates===list) state.settings.customTemplates=prev;
        /* a delete the server refuses (a contract this page cannot see came from it) is said as itself, a warning */
        if(opts && opts.deleting) toast(e.message,'warn'); else toast('Template save failed: '+e.message,'err');
        if(state.view==='templates' && typeof renderTemplatesPage==='function') renderTemplatesPage();
        return false;
      });
  }
  return saveSettings();
}
const tplCanManage=()=>canEdit();   // Admin + Legal (viewers read-only)
const _tplEsc=s=>String(s||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

// The bundled sample documents (see sample-contracts/) — importable as templates.
const HATI_SAMPLES=[
  {file:'01_Naivas_Supplier_Agreement.pdf',        name:'Navira Supplier Agreement',            folder:'sales'},
  {file:'02_KCB_Overdraft_Facility_Letter.pdf',    name:'KZB Overdraft Facility Letter',        folder:'corp'},
  {file:'03_Britam_Head_Office_Lease.pdf',         name:'Brivam Head Office Lease',             folder:'corp'},
  {file:'04_Givaudan_Flavour_Supply_Terms.pdf',    name:'Gavardin Flavour Supply Terms',        folder:'proc'},
  {file:'05_Siginon_Warehousing_3PL_Agreement.pdf',name:'Sigoran Warehousing & 3PL Agreement',  folder:'dist'},
];

/* Create a working draft whose document body IS the template's text. It flows
   through versioning / compare / share / sealing via the existing
   redlineText (working-text) mechanism — no new document pipeline. */
/* `prefill` is an optional {fieldKey: value} map — see openWizard. It reaches
   BOTH branches below, because a saved template with no blanks still asks the
   contract essentials and those are answers too. */
function createFromCustomTemplate(tid, prefill, ho){
  if(!canEdit()){ if(typeof draftWallToast==='function') draftWallToast(); else toast(i18t('lib_viewers_no_create'),'err'); return; }
  const t=customTemplates().find(x=>x.id===tid);
  if(!t){ toast(i18t('lib_template_not_found'),'err'); return; }
  if(t.archived===true){ toast(i18t('lb_tpl_archived_no_draft',{ name:t.name }),'warn'); return; }
  // A template with blanks goes through the same guided fill as the built-ins,
  // so the contract arrives with structured data rather than raw text.
  const fs=templateFields(t);
  if(fs.length) return openTemplateFillModal(t, prefill, ho);
  /* A template with NO blanks used to create silently — same gap the company
     standard path had. The wording needs nothing filled in, but the contract
     record underneath it still does, so the essentials are asked here too.
     Skip creates exactly what pressing Use created before. */
  if(typeof openContractEssentials==='function'){
    return openContractEssentials({ ...(ho||{}),
      title: t.name, blurb: 'This template needs nothing filled into its wording.', values: prefill,
      folder: t.folder || '',
      /* THE PAPER FOR THE PANE (18 Sep 2026). Built by the same call
         buildFromCustomTemplate makes below — a template with no blanks fills
         with nothing, so this IS the wording the press is about to create. */
      format: templateFormat(t),
      paper: () => fillTemplateBody(templateBody(t), {}, templateFormat(t)),
      onCreate: v => buildFromCustomTemplate(t, {}, { counterpartyEmail: v.cpemail||'', essentials: v }),
      onSkip: () => buildFromCustomTemplate(t, {}),
    });
  }
  if(ho && ho.host) return null;
  buildFromCustomTemplate(t, {});
}
/* The actual creation, shared by the guided fill and the no-blanks path. */
function buildFromCustomTemplate(t, values, opts){
  const u=currentUser();
  const fs=templateFields(t);
  const tFmt=templateFormat(t);
  const body=fillTemplateBody(templateBody(t), values, tFmt);
  const cp=(()=>{ const f=fs.find(x=>x.maps==='counterparty'); return f?String(values[f.key]||''):''; })();
  const cpEmail=String((opts&&opts.counterpartyEmail)||'').trim();
  // The mapped counterparty field is the counterparty — recorded, not only
  // spelled into the title. See js/wizard.js for the fault this closes.
  const c={ id:nextId(), name:t.name+(cp?' — '+cp:''),   /* no "(Draft)" in a name: the stage says it, and a name outlives the stage (the owner's list, 27 Sep 2026) */ counterparty:cp,
    /* Our own entity on this agreement. Blank is not an error — contractParty
       falls back to the workspace, which is what the paper said before this
       question existed. */
    party:String((opts&&opts.party)||'').trim()||undefined,
    value:0, status:'Draft',
    /* The reader's own answer where the door asked for one, else the
       template's filing, else Other — the order this door has always had with
       one rung added on top (18 Sep 2026). */
    template:null, source:'template',
    folder:(opts&&FOLDERS[opts.folder]) ? opts.folder : (FOLDERS[t.folder]?t.folder:'corp'),
    valueType:(typeof window.templateValueType==='function')?window.templateValueType(t):'estimated',   /* the template's own answer (the owner's list, 27 Sep 2026) */
    lastAction:todayStr(), hash:null, signedAt:null, signatory:u?.name||'Authorized signatory',
    compliance:{iprs:false,pki:false},
    comments:[{author:'System',role:'Automation',side:'internal',
      text:`New draft created from your template “${t.name}”.${fs.length?' The details you filled in are already filed as contract data — the register, filters and reports pick them up without re-keying.':' Edit the document text, set the counterparty and value, then share for review.'}`,ts:fmtDT(nowISO())}],
    fields:{}, scan:null, expiry:null,
    redlineText:body, format:tFmt,
    versions:[],
    audit:[{at:nowISO(),user:u?.name||'System',action:'Created',detail:`Created from custom template “${t.name}” v${templateVersionNo(t)}${fs.length?` · ${fs.length} field${fs.length===1?'':'s'} filled`:''}`}],
    signatures:[],
    // PROVENANCE: which template, and which VERSION of it, this draft came from.
    // The template can be edited afterwards — this contract will not change —
    // so recording the version is the only way to answer "which wording is
    // this?" once the template has moved on.
    templateRef:t.id, templateId:t.id, templateName:t.name,
    templateVersion:templateVersionNo(t),
    // N3-T1: template-born, so it numbers live (see js/wizard.js for the rule).
    numbering:'live' };
  if(fs.length) applyTemplateValues(c, fs, values);
  /* Which side of the money, where the fill form asked it — written by the
     essentials' own field, so it lands where every other door puts it. */
  if(opts && opts.side && typeof CONTRACT_ESSENTIALS!=='undefined'){
    const sideF=CONTRACT_ESSENTIALS.find(f=>f.key==='side');
    if(sideF) applyTemplateValues(c, [sideF], { side:opts.side });
  }
  /* THEIR ADDRESS GOES INTO THE ADDRESS BOOK through its one writer
     (js/participants.js), which keeps the record's copy in step. */
  if(cpEmail){ if(window.contactSet) contactSet(c,{ main:true, email:cpEmail }); else c.counterpartyEmail=cpEmail; }
  /* The essentials, when this template had no blanks of its own to carry them.
     Same mapping, applied after so a template field always wins over the
     generic question if a template happened to ask both. */
  if(opts && opts.essentials && typeof applyContractEssentials==='function')
    applyContractEssentials(c, opts.essentials);
  // v1 is captured through captureVersion so it carries the text projection and
  // the canonical form, exactly like every later version
  if(window.captureVersion) captureVersion(c, `Template “${t.name}”`, u?.name||'System');
  c._loaded=true; c._light=false; c._v=0;
  if(window.contractOwnerStamp) contractOwnerStamp(c);
  state.contracts.unshift(c);
  /* A NEW DRAFT OPENS ON KEY TERMS, not on its document — see
     wsTabDefaults. Registered at every creation site because there is no
     single funnel for creating a contract. */
  if(window.roomOpenOnTerms) roomOpenOnTerms(c.id);
  /* AND COPILOT READS IT (Young ruled 17 Sep 2026) — registered at every
     creation site beside roomOpenOnTerms, because there is no single funnel
     for creating a contract. See contractArrived. */
  state.activeId=c.id; state.selId=c.id;
  /* SAVED FIRST, THEN READ (26 Sep 2026, the overnight clean-up): the
     reading's first step is flushSaves(), which can only save what persist()
     has queued — called after contractArrived, the queue was still empty, the
     brief reached the server before the contract did, and every draft made
     here was stamped "No brief — Contract not found" (never retried). */
  persist(c);
  if(window.contractArrived) contractArrived(c);
  toast(`Draft created from “${t.name}”`);
  setView('workspace');
  return c;
}
/* Guided fill for a custom template — the same shape as the built-in wizard. */
function openTemplateFillModal(t, prefill, ho){
  /* `ho` — a host (the New agreement pop-up, 21 Sep 2026): {host, paperHost,
     root}. The boxes, the check and the two acts are built ONCE below and
     either mounted into ho.host or into this door's own dialog. */
  ho=ho||null;
  const fs=(prefill && typeof draftApplyPrefill==='function')
    ? draftApplyPrefill(templateFields(t), prefill) : templateFields(t);
  const inp=f=>{ const id='tf-'+f.key;
    /* The arrow says where the answer is filed, and stands down when that is
       the same word as the label — see the note in js/wizard.js. */
    const _map=f.maps?String(tplMapLabel(f.maps)||''):'';
    /* Where the answer is filed rides on the hover, not after the label (the
       pop-up diet, 13 Sep 2026): a label is a label. */
    const _mapNote='';
    const _mapTitle=(_map && _map.trim().toLowerCase()!==String(f.label||'').trim().toLowerCase()) ? ` title="${_tplEsc(_map).replace(/"/g,'&quot;')}"` : '';
    const lbl=`<span${_mapTitle} style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1)">${_tplEsc(f.label)}${f.required?' <span style="color:var(--st-ruby-fg)">*</span>':''}${_mapNote}</span>`;
    const st='width:100%;height:var(--field-h,28px);border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);padding:0 var(--field-pad-x,10px);font:inherit;font-size:var(--t-body);outline:none';
    /* AN OPTION MAY BE A {v,l} PAIR (the side question is), so it is read
       through fieldOpt, the one reading — printed whole it said "[object
       Object]" three times (seen 9 Oct 2026, the SAP pop-up photographs). */
    if(f.type==='select') return `<label style="display:block">${lbl}<select id="${id}" style="${st}"${(typeof needAttrs==='function'?needAttrs(f,(f.def==null?'':f.def)||((f.opts||[])[0]!=null&&typeof window.fieldOpt==='function'?window.fieldOpt(f.opts[0]).v:'')):'')}>${(f.opts||[]).map(o=>(typeof window.fieldOpt==='function')?window.fieldOpt(o):{v:String(o),l:String(o)}).map(o=>`<option value="${_tplEsc(o.v).replace(/"/g,'&quot;')}" ${String(f.def==null?'':f.def)===o.v?'selected':''}>${_tplEsc(o.l)}</option>`).join('')}</select></label>`;
    const it=f.type==='date'?'date':(f.type==='num'?'number':'text');
    return `<label style="display:block">${lbl}<input id="${id}" type="${it}"${(typeof needAttrs==='function'?needAttrs(f,f.def):'')} value="${String(f.def||'').replace(/"/g,'&quot;')}" placeholder="${_tplEsc(f.ph||'')}" style="${st}"/></label>`; };
  /* ---- THE PAPER BESIDE THE QUESTIONS (upgrade 2, 18 Sep 2026) ----
     The boxes do not change — same questions, same order, same required stars,
     same three acts. They move into the left half of a wider frame and the
     agreement they are going into draws in the right half, from the SAME
     function that draws it after Create. Under FILL_PREVIEW_MIN_W the dialog
     is byte-identical to what it was: a preview that squeezes the questions is
     worse than no preview. */
  const _pv = (typeof fillPreviewFits==='function') && fillPreviewFits();
  /* ---- WHICH SIDE OF THE MONEY, ASKED HERE TOO (the process review,
     4 Oct 2026) ----
     The wizard and the essentials form both ask it; this door never did, so
     every contract made from a saved template left payment terms blind. THE
     SAME FIELD, borrowed by reference from CONTRACT_ESSENTIALS — one
     definition, one label, one set of answers, one mapping onto the record —
     and drawn only where the template does not carry a blank of its own for
     it. */
  const sideF=(fs.some(f=>f.maps==='category'))?null
    :((typeof CONTRACT_ESSENTIALS!=='undefined'&&Array.isArray(CONTRACT_ESSENTIALS))
      ? CONTRACT_ESSENTIALS.find(f=>f.key==='side')||null : null);
  /* WHO PAYS WHOM: the same three presses as the New agreement form (payWhoHtml, round 3 of the first-timer rounds) */
  const sideHtml=sideF?`<div class="pw-field">
        <span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1)">${_tplEsc(sideF.label)}</span>
        ${(typeof payWhoHtml==='function')?payWhoHtml('tf-side', sideF.def||''):''}</div>`:'';
  const fieldsHtml=`
    <div class="field-grid" style="${(typeof FIELD_GRID_CSS==='string'?FIELD_GRID_CSS:'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:var(--s-3)')}">
      ${''/* OUR SIDE, ASKED HERE TOO. A customer's own template may carry a
             blank of its own mapped to `party`, in which case that one wins —
             this answer is set on the record first and applyTemplateValues
             runs after it. Where the template has no such blank, this is the
             only place the entity can be named, and without it every contract
             made from a saved template goes on naming the workspace. */}
      <label style="display:block">
        <span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1)">${i18t('tf_our_party')}</span>
        <input id="tf-party" type="text" value="${_tplEsc((typeof FIRST_PARTY!=='undefined'&&FIRST_PARTY)||'').replace(/"/g,'&quot;')}" placeholder="${_tplEsc(i18t('tf_our_party_ph'))}" style="width:100%;height:var(--field-h,28px);border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);padding:0 var(--field-pad-x,10px);font:inherit;font-size:var(--t-body);outline:none"/></label>
      ${fs.map(inp).join('')}
      ${''/* THE SAME QUESTION THE BUILT-IN TEMPLATES ASK, because this is the
             same act. Saved templates create contracts through their own fill
             form, so adding the address to the guided wizard alone left every
             contract made from "Counterparty Templates" back where it started: asked in
             the negotiation room, and again by the share dialog. */}
      <label style="display:block">
        <span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1)">${i18t('lib_their_email')}</span>
        <input id="tf-cpemail" type="email" value="${_tplEsc(String((prefill&&prefill.cpemail)||'')).replace(/"/g,'&quot;')}" placeholder="${(typeof jxEg==='function'&&jxEg('theirEmail'))||'them@company.co.ke'}" style="width:100%;height:var(--field-h,28px);border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);padding:0 var(--field-pad-x,10px);font:inherit;font-size:var(--t-body);outline:none"/></label>
      ${sideHtml}
      ${''/* WHERE IT IS FILED (Young ruled 18 Sep 2026). Hand-written beside
             the other two record facts for the same reason they are: a saved
             template carries its own blanks and none of them is this, so this
             is the only place the stream can be named on this door. The
             template's own filing is the answer already in the box. */}
      <label style="display:block">
        <span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1)">${i18t('tl_stream')}</span>
        <select id="tf-folder" style="width:100%;height:var(--field-h,28px);border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);padding:0 var(--field-pad-x,10px);font:inherit;font-size:var(--t-body);outline:none">${
          (typeof folderOptionsHtml==='function') ? folderOptionsHtml(t.folder||null, false, { reach:true }) : ''}</select></label>
    </div>`;
  const errHtml=`<div id="tf-err" style="font-size:var(--t-label);color:var(--st-ruby-fg);min-height:15px;margin-top:var(--s-2)"></div>`;
  const tfFolder=()=>((document.getElementById('tf-folder')||{}).value||'');
  let stepTo=null, tfWire=null;   /* the one sheet's steps (f1118, below); a host's form and the page have none */
  const readNow=()=>{ const values={};
    for(const f of fs){ const el=document.getElementById('tf-'+f.key); if(el) values[f.key]=String(el.value||'').trim(); }
    return { t, values, party:((document.getElementById('tf-party')||{}).value||'') }; };
  const skip=()=>{ const fo=tfFolder(); closeModal(); buildFromCustomTemplate(t, {}, { folder:fo }); };
  const create=()=>{
    const values={}, errs=[]; let errAt='';
    for(const f of fs){ const el=document.getElementById('tf-'+f.key); const raw=el?el.value.trim():'';
      const e=validateField(f, raw); if(e){ errs.push(e); errAt=errAt||('tf-'+f.key); } else values[f.key]=raw; }
    const cpEmail=(document.getElementById('tf-cpemail')||{}).value||'';
    if(cpEmail.trim() && !/.+@.+\..+/.test(cpEmail.trim())){
      errs.push(`"${cpEmail.trim()}" is not an email address — leave it blank if you do not have it yet.`); errAt=errAt||'tf-cpemail'; }
    /* on the one sheet in steps, the refused answer's own step comes back into view (stepTo) */
    if(errs.length){ const er=document.getElementById('tf-err'); if(er) er.textContent=errs[0]; if(stepTo) stepTo(errAt); return false; }
    const party=((document.getElementById('tf-party')||{}).value||'').trim();
    const folder=tfFolder();
    const side=((document.getElementById('tf-side')||{}).value||'').trim();
    closeModal(); buildFromCustomTemplate(t, values, { counterpartyEmail:cpEmail.trim(), party, folder, side });
    return true;
  };
  const count=fs.length+3+(sideF?1:0);
  if(ho && ho.host){
    ho.host.innerHTML=fieldsHtml+errHtml;
    if(typeof bindFolderSelect==='function') bindFolderSelect(document.getElementById('tf-folder'));
    if(ho.paperHost && typeof fillPreviewPaneHtml==='function' && typeof fillPreviewWire==='function'){
      ho.paperHost.innerHTML=fillPreviewPaneHtml(fs.filter(f=>!String(f.def||'').trim()).length);
      fillPreviewWire(ho.root||ho.host, 'saved', readNow);
    }
    return { create, skip, count };
  }
  /* ---- THE ONE EDIT POP-UP, THE LEGORA WAY, WHERE THE PAPER DOES NOT FIT (f1118) ----
     The short form is the one sheet: each question a line, its label beside the words, no boxes; the same ids, the
     same three acts, the same check. More than seven lines is a NEXT STEP, never a scroll: the agreement's own facts
     first, then the template's blanks six at a time — every step stays in the form, so Create reads every answer, and
     a refused answer brings its own step back into view. The page (paper beside it) and a host's form keep their own
     layout above. */
  const tfLgpHtml=()=>{
    const E=_tplEsc, q=s=>E(String(s==null?'':s)).replace(/"/g,'&quot;');
    const key=(txt, title)=>`<span class="lgp-k"${title||''}>${txt}</span>`;
    const line=(k, ctl)=>`<label class="lgp-row">${k}<span class="lgp-v">${ctl}</span></label>`;
    /* a need-mark (needAttrs) may carry its own class: it joins the line's, never a second class attribute */
    const need=(f, v)=>{ const a=(typeof needAttrs==='function')?needAttrs(f, v):''; return { attr:a.replace(' class="need-empty"',''), cls:/class="need-empty"/.test(a)?' need-empty':'' }; };
    const blank=f=>{ const id='tf-'+f.key;
      const _map=f.maps?String(tplMapLabel(f.maps)||''):'';
      const tt=(_map && _map.trim().toLowerCase()!==String(f.label||'').trim().toLowerCase()) ? ` title="${q(_map)}"` : '';
      const k=key(`${E(f.label)}${f.required?' <span style="color:var(--st-ruby-fg)">*</span>':''}`, tt);
      if(f.type==='select'){
        const dv=(f.def==null?'':f.def)||((f.opts||[])[0]!=null&&typeof window.fieldOpt==='function'?window.fieldOpt(f.opts[0]).v:'');
        const n=need(f, dv);
        return { id, html:line(k, `<select id="${id}" class="lgp-in${n.cls}"${n.attr}>${(f.opts||[]).map(o=>(typeof window.fieldOpt==='function')?window.fieldOpt(o):{v:String(o),l:String(o)}).map(o=>`<option value="${q(o.v)}" ${String(f.def==null?'':f.def)===o.v?'selected':''}>${E(o.l)}</option>`).join('')}</select>`) };
      }
      const it=f.type==='date'?'date':(f.type==='num'?'number':'text'), n=need(f, f.def);
      return { id, html:line(k, `<input id="${id}" class="lgp-in${n.cls}" type="${it}" autocomplete="off"${n.attr} value="${q(f.def||'')}" placeholder="${q(f.ph||'')}">`) }; };
    const party={ id:'tf-party', html:line(key(E(i18t('tf_our_party'))), `<input id="tf-party" class="lgp-in" type="text" autocomplete="off" value="${q((typeof FIRST_PARTY!=='undefined'&&FIRST_PARTY)||'')}" placeholder="${q(i18t('tf_our_party_ph'))}">`) };
    const email={ id:'tf-cpemail', html:line(key(E(i18t('lib_their_email'))), `<input id="tf-cpemail" class="lgp-in" type="email" autocomplete="off" value="${q((prefill&&prefill.cpemail)||'')}" placeholder="${q((typeof jxEg==='function'&&jxEg('theirEmail'))||'them@company.co.ke')}">`) };
    /* who pays whom is three presses, never a label round buttons (a label would press the first one) */
    const side=sideF?{ id:'tf-side', html:`<div class="lgp-row is-tall">${key(E(sideF.label))}<span class="lgp-v">${(typeof payWhoHtml==='function')?payWhoHtml('tf-side', sideF.def||''):''}</span></div>` }:null;
    const folder={ id:'tf-folder', html:line(key(E(i18t('tl_stream'))), `<select id="tf-folder" class="lgp-in">${(typeof folderOptionsHtml==='function') ? folderOptionsHtml(t.folder||null, false, { reach:true }) : ''}</select>`) };
    const blanks=fs.map(blank);
    const all=[party, ...blanks, email].concat(side?[side]:[], [folder]);
    const groups=[];
    if(all.length<=7) groups.push({ name:'', lines:all });
    else {
      groups.push({ name:i18t('tf_step_agreement'), lines:[party, folder, email].concat(side?[side]:[]) });
      const per=(typeof LGP_PAGE==='number'&&LGP_PAGE)||6, n=Math.ceil(blanks.length/per);
      for(let i=0;i<n;i++) groups.push({ name:n>1?i18t('tf_step_blanks_n',{ n:i+1 }):i18t('tf_step_blanks'), lines:blanks.slice(i*per,(i+1)*per) });
    }
    const multi=groups.length>1;
    const stepsHtml=at=>groups.map((g,i)=>i+1===at?`<b>${E(g.name)}</b>`:E(g.name)).join(' · ');
    const show=at=>{
      document.querySelectorAll('#tf-form [data-tf-step]').forEach(d=>d.toggleAttribute('hidden', Number(d.getAttribute('data-tf-step'))!==at));
      const last=at===groups.length;
      document.getElementById('tf-back')?.toggleAttribute('hidden', at===1);
      document.getElementById('tf-next')?.toggleAttribute('hidden', last);
      document.getElementById('tf-create')?.toggleAttribute('hidden', !last);
      const st=document.getElementById('tf-steps'); if(st) st.innerHTML=stepsHtml(at);
      tfAt=at; };
    let tfAt=1;
    if(multi){
      stepTo=id=>{ const i=groups.findIndex(g=>g.lines.some(l=>l.id===id)); if(i>=0) show(i+1); };
      tfWire=()=>{
        document.getElementById('tf-next')?.addEventListener('click',()=>show(Math.min(groups.length, tfAt+1)));
        document.getElementById('tf-back')?.addEventListener('click',()=>show(Math.max(1, tfAt-1)));
      };
    }
    return `<form class="lgp" id="tf-form" novalidate>
      <div class="lgp-hd"><div class="lgp-ht"><h3 class="lgp-h">${E(t.name)}</h3>${multi?`<p class="lgp-sub lgp-steps" id="tf-steps">${stepsHtml(1)}</p>`:''}</div>
        <button type="button" class="lgp-x" data-lgp-close tabindex="-1" aria-label="${q(i18t('lgp_close'))}">${typeof icon==='function'?icon('x','w-4 h-4'):''}</button></div>
      <div class="lgp-bd">${groups.map((g,i)=>`<div data-tf-step="${i+1}"${i?' hidden':''}>${g.lines.map(l=>l.html).join('')}</div>`).join('')}
        <p class="lgp-err" id="tf-err" role="alert"></p></div>
      <div class="lgp-ft"><button type="button" class="ui-btn lgp-back" id="tf-back" hidden>‹ ${E(i18t('lgp_back'))}</button><span class="lgp-sp"></span>
        ${multi?`<button type="button" id="tf-next" class="ui-btn ui-btn-primary lgp-go">${E(i18t('lgp_next_step'))}</button>`:''}
        <button type="button" id="tf-create" class="ui-btn ui-btn-primary lgp-go"${multi?' hidden':''}>${i18t('lib_create_draft')}</button>
        <button type="button" id="tf-skip" class="ui-btn" title="${q(i18t('lib_create_now_fill_later'))}">${i18t('lib_skip_for_now')}</button>
        <button type="button" data-dlg-cancel id="tf-cancel" class="ui-btn">${i18t('act_cancel')}</button></div></form>`;
  };
  openModal(!_pv ? tfLgpHtml() : `<div style="padding:20px 22px">
    <h3 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-page);margin:0 0 3px">${_tplEsc(t.name)}</h3>
    <div id="tf-cols" style="display:grid;grid-template-columns:${_pv?'minmax(0,1fr) minmax(0,1fr)':'minmax(0,1fr)'};gap:var(--s-4);align-items:start">
    ${fieldsHtml}
    ${_pv?fillPreviewPaneHtml(fs.filter(f=>!String(f.def||'').trim()).length):''}
    </div>
    ${errHtml}
    <div style="display:flex;align-items:center;gap:var(--s-2);margin-top:var(--s-2)">
      <button data-dlg-cancel id="tf-cancel" class="ui-btn">${i18t('act_cancel')}</button>
      <span style="flex:1"></span>
      <button id="tf-skip" class="ui-btn" title="${esc(i18t('lib_create_now_fill_later'))}">${i18t('lib_skip_for_now')}</button>
      <button id="tf-create" class="ui-btn ui-btn-primary">${i18t('lib_create_draft')}</button>
    </div></div>`, _pv
      /* WITH THE PAPER BESIDE IT, A PAGE (SAP pop-ups, owner's go 10 Oct
         2026): the form and the paper fill the work area, Create draft,
         Skip and Cancel at the top. The short form stays a dialog. */
      ? { page:{ acts:['tf-create','tf-skip','tf-cancel'], crumb:`${i18t('nav_contracts')} › ${i18t('na_title')}` } }
      /* the short form: the one sheet (f1118), its own frame, the sheet's width */
      : { maxWidth: window.LGP_W||'480px', ownFrame:true, label:t.name });
  if(tfWire) tfWire();
  if(typeof bindFolderSelect==='function') bindFolderSelect(document.getElementById('tf-folder'));
  /* THE ANSWERS AS THEY STAND, read exactly as the Create press reads them, so
     the preview cannot draw a contract the press would not make. */
  if(_pv && typeof fillPreviewWire==='function') fillPreviewWire(document.getElementById('tf-cols'), 'saved', readNow);
  document.getElementById('tf-cancel').addEventListener('click',closeModal);
  document.getElementById('tf-skip').addEventListener('click',skip);
  document.getElementById('tf-create').addEventListener('click',create);
  return { create, skip, count };
}

function saveTemplateRecord(name, folder, text, source, extra){
  const list=customTemplates().slice();
  const rec={ id:'tpl_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),
    name, folder:FOLDERS[folder]?folder:'corp', text, source:source||'upload',
    by:currentUser()?.name||'—', at:nowISO(), chars:text.length,
    // the blanks and the body they live in — `body` is the text with {{key}}
    // placeholders, `text` stays the original for reference
    fields:[], body:text };
  if(extra) Object.assign(rec, extra);
  list.push(rec);
  saveCustomTemplates(list);
  return rec;
}
function updateTemplateRecord(id, patch){
  const list=customTemplates().map(t=>t.id===id?{...t,...patch}:t);
  saveCustomTemplates(list);
  return list.find(t=>t.id===id);
}

/* "Save as template" from a contract's workspace — reuse paper you like. */
function saveContractAsTemplate(c){
  if(!tplCanManage()){ toast(i18t('lib_viewers_no_save'),'err'); return; }
  /* NEW PAPER IS A GRANT (Deep Check R1-7; owner, 29 Nov 2026: "close it on the server"): asked here too, so every
     way to save a contract as a template asks it, as the server's route now does (paperMaker) */
  if(typeof newPaperBlock==='function' && newPaperBlock()) return;
  const text=docPlainText(c);
  if(!text||text.length<40){ toast(i18t('lb_no_reusable_text'),'err'); return; }
  // a formatted contract is saved as a formatted template — reusing your own
  // paper should not strip the headings and clause numbering off it
  const rich=!!(window.isRich && isRich(c.format) && c.redlineText);
  const saveBody=rich?sanitizeRich(c.redlineText):text;
  const defName=c.name.replace(/\s*\(Draft\)\s*$/,'').replace(/\s*—.*$/,'').trim()||c.name;
  const opts=folderOptionsHtml(c.folder, false);
  /* A PRIVATE CONTRACT'S TEMPLATE STAYS IN ITS PRIVATE STREAM (owner, 29 Nov 2026, Deep Check round 2): the pop-up
     says so before the press, the stream cannot be changed, and the server shows it only to the people it names */
  const privFid=(typeof fxPrivate==='function'&&fxPrivate(c))?String(c.folder):'';
  const privSay=privFid?` <b>${_tplEsc(i18t('lib_tpl_stays_private',{ name:(FOLDERS[privFid]&&FOLDERS[privFid].name)||privFid }))}</b>`:'';
  /* THE ONE EDIT POP-UP, THE LEGORA WAY (f1118): two lines, the name and the stream, label beside the words; the
     same ids, the same check, the same save. Enter in the name presses Save, as the button does. */
  lgpOpen({ id:'tpl-sat', title:i18t('lib_save_as_template'),
    subHtml:`Saves this document's current text (${text.length.toLocaleString()} characters${rich?', with its formatting':''}) as a reusable template. It will appear under <b>${i18t('lib_cp_templates')}</b> ${i18t('lib_and_in_new_menu')}${privSay}`,
    rows:[{ k:i18t('lib_template_name'), id:'tpl-name', value:defName }],
    html:`<label class="lgp-row"><span class="lgp-k">${_tplEsc(i18t('lib_value_stream'))}</span><span class="lgp-v"><select id="tpl-folder" class="lgp-in"${privFid?' disabled':''}>${opts}</select></span></label>`,
    primary:{ label:i18t('lib_save_template'), attr:'id="tpl-save"' }, cancelAttr:'data-dlg-cancel id="tpl-cancel"' });
  document.getElementById('tpl-cancel').addEventListener('click',closeModal);
  bindFolderSelect(document.getElementById('tpl-folder'));
  document.getElementById('tpl-save').addEventListener('click',()=>{
    const name=document.getElementById('tpl-name').value.trim();
    if(!name){ toast(i18t('lb_give_template_name'),'err'); return; }
    saveTemplateRecord(name, privFid||document.getElementById('tpl-folder').value, saveBody, 'contract:'+c.id,
      rich?{ format:RICH_FORMAT, chars:text.length }:null);
    logAudit(c,'Template','Saved as reusable template “'+name+'”'); persist(c);
    closeModal(); toast(i18t('lib_tpl_saved',{ name }), 'ok');
    if(state.view==='templates') renderTemplatesPage();
  });
}

/* ============================================================ CREATE TEMPLATE
   Paste is the primary route, and deliberately so: almost nobody's standard
   contract exists as a PDF they can conveniently upload. It exists in Word,
   open on their screen, and the fastest honest route into HaTi is Ctrl+A,
   Ctrl+C, Ctrl+V. Uploading a file is the secondary route, for paper that
   really does arrive as a PDF.

   The paste box is a contenteditable, not a textarea — a textarea can only
   ever hold plain text, which is the exact loss this is meant to prevent. */
function openCreateTemplateModal(mode, how){
  if(!tplCanManage()){ toast(i18t('lb_viewers_no_add'),'err'); return; }
  /* THE OTHER SIDE'S PAPER STAYS OPEN, OURS IS NEW PAPER (Rule 2 fix P2; owner, 8 Dec 2026: "Their paper stays open"):
     opened as their paper, what is saved is marked theirs, as the server reads it; opened as ours, the grant is asked
     first, before any work is done, as the server's list check asks it */
  const theirs=!!(how&&how.theirs);
  if(!theirs && typeof newPaperBlock==='function' && newPaperBlock()) return;
  const mine=extra=>theirs?{ ...(extra||{}), theirs:true }:extra;
  const opts=folderOptionsHtml(null, false);
  let tab=(mode==='upload')?'upload':'paste';
  let pasted=null;          // { html, format, via, plain }
  let report=null;          // pasteConversionReport(...)
  let editor=null;

  /* READS THE ONE PAIR (25 Aug 2026) — see HATI_FLD in core.js. */
  const FLD=window.HATI_FLD;
  const tabBtn=(k,label,sub)=>`<button data-ct-tab="${k}" style="flex:1;text-align:left;padding:9px var(--s-3);font:inherit;cursor:pointer;border:1px solid ${tab===k?'var(--color-accent)':'var(--color-divider)'};background:${tab===k?'var(--color-accent-100)':'var(--color-surface)'};border-radius:var(--radius)">
      <span style="display:block;font-size:var(--t-body);font-weight:var(--w-strong);color:${tab===k?'var(--color-accent-800)':'var(--color-neutral-800)'}">${label}</span>
      <span style="display:block;font-size:var(--t-label);color:var(--color-neutral-600);margin-top:1px">${sub}</span></button>`;

  (typeof window.nsMount==='function'?window.nsMount:openModal)(`
    <div style="padding:20px 22px">
      <div style="display:flex;align-items:center;gap:var(--s-2);margin-bottom:6px"><span style="color:var(--color-accent)">${icon('copy','w-4 h-4')}</span>
        <h3 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-page);margin:0">${i18t('lib_create_template')}</h3></div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px" id="ct-tabs">
        ${tabBtn('paste','Paste the document','From Word or Google Docs — keeps the formatting')}
        ${tabBtn('upload','Upload a file','A PDF or text file you already have')}
      </div>

      <div style="display:grid;grid-template-columns:1.4fr 1fr;gap:10px;margin-bottom:var(--s-3)">
        <label style="display:block"><span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);margin-bottom:var(--s-1)">${i18t('lib_template_name')}</span>
          <input id="ct-name" placeholder="e.g. Standard Distribution Agreement" style="${FLD}"/></label>
        <label style="display:block"><span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);margin-bottom:var(--s-1)">${i18t('lib_value_stream')}</span>
          <select id="ct-folder" style="${FLD};background:var(--fld-bg)">${opts}</select></label>
      </div>

      <!-- Both panes share one grid cell, so the modal is as tall as the
           taller pane whichever tab is showing — switching tabs must never
           resize the panel, because a centred modal that resizes also moves. -->
      <div id="ct-panes" style="display:grid">
      <div id="ct-pane-paste" style="grid-area:1/1">
        <div style="display:flex;align-items:baseline;gap:var(--s-2);margin-bottom:var(--s-1)">
          <span style="font-size:var(--t-label);font-weight:var(--w-strong)">${i18t('lib_paste_contract_here')}</span>
          <span style="flex:1"></span>
          <button id="ct-preview" class="ui-btn ui-btn-sm">${i18t('lib_preview')}</button>
          <button id="ct-clear" class="ui-btn ui-btn-sm">Clear</button>
        </div>
        <div id="ct-editor" class="scroll-thin doc-surface" style="height:270px;font-size:var(--t-body)"
             data-placeholder="${i18t('lb_open_in_word')}"></div>
        <div id="ct-previewpane" class="scroll-thin doc-surface" style="display:none;height:270px;overflow-y:auto;border:1px solid var(--color-accent-300);background:var(--color-bg);border-radius:0;padding:14px 18px"></div>
        <p style="font-size:var(--t-label);color:var(--color-neutral-600);margin:6px 0 0;line-height:1.5">${RICH_EDITOR_NOTE}</p>
        <div id="ct-report" style="font-size:var(--t-label);margin-top:7px;min-height:16px;line-height:1.5"></div>
      </div>

      <div id="ct-pane-upload" style="grid-area:1/1;visibility:hidden;pointer-events:none">
        <p style="font-size:var(--t-meta);color:var(--color-neutral-600);margin:0 0 var(--s-2);line-height:1.5">${i18t('lib_pdf_or_text')} <b>${i18t('lib_rebuilds_structure')}</b> — headings, bold, italics, numbered clauses and indentation — from the type sizes and positions the PDF states. That recovers most of a document but not all of it: <b>${i18t('lib_pasting_more_faithful')}</b>${i18t('lib_because_clipboard')}</p>
        <label style="display:block;margin-bottom:6px"><span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);margin-bottom:var(--s-1)">${i18t('lib_document_file')}</span>
          <input id="ct-file" type="file" accept=".pdf,.docx,.txt,.md,text/plain,application/pdf" style="${FLD};font-size:var(--t-meta)"/></label>
      </div>
      </div>

      <div id="ct-status" style="font-size:var(--t-label);color:var(--color-neutral-600);min-height:16px;margin:10px 0"></div>
      <div style="display:flex;justify-content:flex-end;gap:var(--s-2)">
        <button data-dlg-cancel id="ct-cancel" class="ui-btn">${i18t('act_cancel')}</button>
        <button id="ct-save" class="ui-btn ui-btn-primary">${i18t('lib_save_template')}</button>
      </div>
    </div>`, {maxWidth:'820px'});

  const st=m=>{ const el=document.getElementById('ct-status'); if(el) el.innerHTML=m||''; };
  const rep=m=>{ const el=document.getElementById('ct-report'); if(el) el.innerHTML=m||''; };
  bindFolderSelect(document.getElementById('ct-folder'));
  document.getElementById('ct-cancel').addEventListener('click',()=>{ /* drawn in New agreement's From scratch tab: Cancel brings the four starts back */ if(typeof window.nsHostBack==='function' && window.nsHostBack()) return; closeModal(); });

  const paint=()=>{
    document.querySelectorAll('[data-ct-tab]').forEach(b=>{
      const on=b.getAttribute('data-ct-tab')===tab;
      b.style.borderColor=on?'var(--color-accent)':'var(--color-divider)';
      b.style.background=on?'var(--color-accent-100)':'var(--color-surface)';
      b.querySelector('span').style.color=on?'var(--color-accent-800)':'var(--color-neutral-800)';
    });
    /* visibility, not display: the hidden pane keeps its place in the shared
       grid cell, so the modal's height — and therefore its centred position —
       is identical on both tabs. */
    const pp=document.getElementById('ct-pane-paste'), pu=document.getElementById('ct-pane-upload');
    pp.style.visibility = tab==='paste'?'':'hidden';  pp.style.pointerEvents = tab==='paste'?'':'none';
    pu.style.visibility = tab==='upload'?'':'hidden'; pu.style.pointerEvents = tab==='upload'?'':'none';
    st('');
  };
  document.getElementById('ct-tabs').addEventListener('click',e=>{
    const b=e.target.closest('[data-ct-tab]'); if(!b) return;
    tab=b.getAttribute('data-ct-tab'); paint();
  });

  /* ---- the paste surface ---- */
  const host=document.getElementById('ct-editor');
  const markEmpty=()=>host.setAttribute('data-empty', (host.textContent||'').trim()?'0':'1');
  editor=richEditor(host, {
    onChange:markEmpty,
    onPaste:res=>{
      pasted=res;
      report=pasteConversionReport(editor.get(), res.plain||'');
      const t=richToText(editor.get());
      const lists=(editor.get().match(/<(ol|ul)\b/g)||[]).length;
      const heads=(editor.get().match(/<h[1-4]\b/g)||[]).length;
      const tables=(editor.get().match(/<table\b/g)||[]).length;
      const kept=[ heads?i18tn('lib_kept_headings',heads,{n:heads}):'',
                   lists?i18tn('lib_kept_lists',lists,{n:lists}):'',
                   tables?i18tn('lib_kept_tables',tables,{n:tables}):'' ].filter(Boolean).join(' · ');
      if(report.ok){
        /* ONE SENTENCE WITH NAMED HOLES. It used to be six fragments glued
           together — half translated, half not — which is a shape no
           translator can put right, because word order is not the same in
           both languages. */
        rep(`<span style="color:var(--color-neutral-700)">${i18t('lib_paste_report',{
          n: t.length.toLocaleString(),
          kept: kept?i18t('lib_paste_kept',{what:kept}):'',
          via: res.via==='text'?i18t('lib_paste_via_text'):'',
          preview: i18t('lib_preview') })}</span>`);
      } else {
        rep(`<span style="display:block;border:1px solid var(--st-ruby-line);background:rgba(176,69,60,.06);border-radius:var(--radius);padding:var(--s-2) 10px;color:var(--st-ruby-fg)">
          <b>${i18t('lib_did_not_come_across')}</b> ${_tplEsc(report.reason)}
          Paste it again, or <button type="button" id="ct-fallback" style="border:0;background:none;padding:0;font:inherit;font-weight:var(--w-strong);color:var(--st-ruby-fg);text-decoration:underline;cursor:pointer">${i18t('lib_use_plain_text')}</button> ${i18t('lib_lose_formatting')}</span>`);
        document.getElementById('ct-fallback')?.addEventListener('click',()=>{
          editor.set(textToRich(res.plain||''));
          pasted={ ...res, via:'text' };
          report={ ok:true, reason:'' };
          rep(`<span style="color:var(--color-neutral-700)">${i18t('lib_using_plain_text')}</span>`);
        });
      }
      markEmpty();
    },
  });
  markEmpty();
  setTimeout(()=>editor.focus(),60);

  document.getElementById('ct-clear').addEventListener('click',()=>{ editor.set(''); pasted=null; report=null; rep(''); markEmpty(); editor.focus(); });
  /* Preview is a toggle over the same pane, not a second modal — reopening a
     modal would throw the editor and everything pasted into it away. It uses
     renderDocHtml, the same renderer the workspace and the counterparty portal
     use, so what is previewed is what everyone downstream will see. */
  let previewing=false;
  const pv=document.getElementById('ct-previewpane'), pvBtn=document.getElementById('ct-preview');
  pvBtn.addEventListener('click',()=>{
    if(previewing){ previewing=false; pv.style.display='none'; host.style.display=''; pvBtn.textContent='Preview'; editor.focus(); return; }
    const html=editor.get();
    if(!richToText(html).trim()){ st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_nothing_to_preview')}</span>`); return; }
    pv.innerHTML=renderDocHtml(html, RICH_FORMAT);
    previewing=true; pv.style.display=''; host.style.display='none'; pvBtn.textContent='Back to editing'; st('');
  });

  /* ---- save ---- */
  document.getElementById('ct-save').addEventListener('click',async()=>{
    const name=document.getElementById('ct-name').value.trim();
    const folder=document.getElementById('ct-folder').value;
    if(!name){ toast(i18t('lb_give_template_name'),'err'); return; }

    if(tab==='paste'){
      const html=editor.get();
      const text=richToText(html);
      if(!text.trim()){ st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_paste_first')}</span>`); return; }
      if(text.length<40){ st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_too_short')}</span>`); return; }
      if(report && !report.ok && !await confirmDialog({
        title:'The conversion looks incomplete',
        message:`${report.reason} Saving now stores it as it appears in the box above.`,
        confirmLabel:'Save anyway', cancelLabel:'Go back and re-paste' })) return;
      const found=detectBlanks(text);
      let extra={ format:RICH_FORMAT, chars:text.length };
      if(found.length && await confirmDialog({
        title:`Turn ${found.length} marked blank${found.length===1?'':'s'} into fill-in fields?`,
        message:`This template already marks ${found.length===1?'a blank':'blanks'} the usual ways — [BRACKETS], {{curly}} or a run of underscores: ${found.slice(0,4).map(d=>d.label).join(', ')}${found.length>4?`, and ${found.length-4} more`:''}. Converting them now means whoever uses this template is asked for each one, and the answers are filed as contract data. You can edit them afterwards either way.`,
        confirmLabel:'Convert them', cancelLabel:'Not now' })){
        // the markers are literal text, so they substitute inside the markup
        const r=convertDetectedBlanks(html, found.filter(d=>html.includes(d.raw)));
        extra={ ...extra, fields:r.fields, body:r.body };
      }
      const rec=saveTemplateRecord(name, folder, html, 'paste', mine(extra));
      closeModal();
      toast(`Template “${name}” saved — ${text.length.toLocaleString()} characters, formatting kept${extra.fields?`, ${extra.fields.length} blank${extra.fields.length===1?'':'s'} detected`:''}`);
      if(state.view==='templates') renderTemplatesPage();
      updateSidebarCounts();
      if(extra.fields) setTimeout(()=>openBlanksEditor(rec.id), 120);
      return;
    }

    /* ---- the secondary route: a file ---- */
    const file=document.getElementById('ct-file').files[0];
    if(!file){ st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_choose_file')}</span>`); return; }
    if(file.size>uploadMax()){ toast(uploadTooBigMsg(file),'err'); return; }
    st('Reading file…');
    try{
      const dataUrl=await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); });
      // Legacy .doc is refused on the bytes, not the extension — nothing is saved.
      const wordKind=detectWordFile(dataUrl, file.type||'', file.name);
      if(wordKind==='doc'){
        st(`<span style="color:var(--st-ruby-fg)">${_tplEsc(WORD_REFUSAL)} ${i18t('lib_open_in_word_paste')} ${i18t('lib_use_other_tab')}</span>`); return; }
      st('Reading the document and rebuilding its structure…');
      // Recover the document's SHAPE, not just its words — headings, bold,
      // italics, clause numbering and indentation are all stated by the PDF and
      // were previously thrown away, which is why an uploaded template used to
      // arrive as a wall of flat text next to a pasted one. Falls back to plain
      // text whenever the reconstruction is not confidently better.
      // A .docx reads as structured plain text (js/docx.js); the paste tab is
      // still the route that keeps Word's rich formatting.
      let rich = wordKind==='docx'
        ? { html:'', text:(await extractWordText(dataUrl)).text, format:TEXT_FORMAT, summary:null }
        : await extractDocRich(dataUrl, file.type||'');
      let text = rich.text;
      // a scanned standard-form contract is still a usable template once read
      if(ocrNeeded(file.type||'', text)){
        st(i18t('ct_up_scan'));
        const ocr=await ocrDocument(dataUrl, file.type||'', {
          onProgress:(done,total,tier)=>{ st(i18t(tier==='local'?'ct_up_page_local':'ct_up_page',{n:Math.min(done+1,total),total})); } });
        // OCR returns words with no type information, so a scan is plain text
        if(ocr.text){ text=ocr.text; rich={ html:'', text, format:TEXT_FORMAT, summary:null }; }
        try{ await ocrRelease(); }catch(e){ globalThis.hatiQuiet?.('views/library:openCreateTemplateModal', e);}   // one file, one document — see the upload path
      }
      if(!text||text.length<40){ st('<span style="color:var(--st-ruby-fg)">Could not extract readable text from this file — try a text-based PDF, re-scan it at a higher resolution, or paste the document instead.</span>'); return; }
      const isRichBody = isRich(rich.format) && !!rich.html;
      const body = isRichBody ? rich.html : text;
      const found=detectBlanks(text).filter(d=>body.includes(d.raw));
      let extra = isRichBody ? { format:RICH_FORMAT, body, chars:text.length } : null;
      if(found.length && await confirmDialog({
        title:`Turn ${found.length} marked blank${found.length===1?'':'s'} into fill-in fields?`,
        message:`This template already marks ${found.length===1?'a blank':'blanks'} the usual ways — [BRACKETS], {{curly}} or a run of underscores: ${found.slice(0,4).map(d=>d.label).join(', ')}${found.length>4?`, and ${found.length-4} more`:''}. Converting them now means whoever uses this template is asked for each one, and the answers are filed as contract data. You can edit them afterwards either way.`,
        confirmLabel:'Convert them', cancelLabel:'Not now' })){
        const r=convertDetectedBlanks(body, found);
        extra={ ...(extra||{}), fields:r.fields, body:r.body };
      }
      const rec=saveTemplateRecord(name, folder, body, 'upload:'+file.name, mine(extra));
      closeModal();
      toast(`Template “${name}” saved — ${text.length.toLocaleString()} characters${isRichBody&&rich.summary&&rich.summary.label?`, structure recovered (${rich.summary.label})`:''}${extra&&extra.fields?`, ${extra.fields.length} blank${extra.fields.length===1?'':'s'} detected`:''}`);
      if(state.view==='templates') renderTemplatesPage();
      updateSidebarCounts();
      if(extra&&extra.fields) setTimeout(()=>openBlanksEditor(rec.id), 120);
    }catch(e){ st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_extraction_failed',{err:_tplEsc(e.message)})}</span>`); }
  });

  paint();
}
/* Kept as the old name so nothing that calls it breaks; it now opens the
   Create-template modal on its file tab. */
const openUploadTemplateModal = () => openCreateTemplateModal('upload');

/* Import one of the bundled HaTi sample PDFs as a custom template. */
async function importHatiSample(i, btn){
  if(!tplCanManage()){ toast(i18t('lb_viewers_no_add'),'err'); return; }
  /* HaTi's sample is filed as one of OUR templates: new paper (Rule 2 fix P2) */
  if(typeof newPaperBlock==='function' && newPaperBlock()) return;
  const s=HATI_SAMPLES[i]; if(!s) return;
  if(btn){ btn.disabled=true; btn.textContent='Importing…'; }
  try{
    const r=await fetch('sample-contracts/'+s.file);
    if(!r.ok) throw new Error('file not found ('+r.status+')');
    const blob=await r.blob();
    const dataUrl=await new Promise((res,rej)=>{ const rd=new FileReader(); rd.onload=()=>res(rd.result); rd.onerror=rej; rd.readAsDataURL(blob); });
    const text=await extractDocText(dataUrl,'application/pdf');
    if(!text||text.length<40) throw new Error('no readable text in this PDF');
    saveTemplateRecord(s.name, s.folder, text, 'sample:'+s.file);
    toast(`Sample “${s.name}” imported to Counterparty Templates`);
    renderTemplatesPage();
  }catch(e){ toast(i18t('lb_import_failed')+e.message,'err'); if(btn){ btn.disabled=false; btn.textContent='Import as template'; } }
}

/* ============================================================ BLANKS EDITOR
   Three ways to create the blanks in a customer's own template, in order of
   reliability: manual selection (always works, no key, no network), Copilot-assisted
   ("Suggest blanks" — the human reviews and edits before anything is saved),
   and auto-detect of [SQUARE BRACKETS] / {{curly}} / underscore runs on import. */
/* The user's current selection, if it lies inside `host`. Returns the Range and
   its text, or null. */
function _richSelection(host){
  const s=window.getSelection && window.getSelection();
  if(!s || !s.rangeCount || s.isCollapsed) return null;
  const r=s.getRangeAt(0);
  if(!host.contains(r.commonAncestorContainer)) return null;
  // CLONE it. getRangeAt returns the selection's own live range, and the very
  // next thing the caller does is open a dialog to name the blank — which takes
  // focus and collapses the selection, taking the range's boundaries with it.
  // A cloned range keeps pointing at the nodes the user actually chose.
  return { range:r.cloneRange(), text:r.toString() };
}
/* Replace a selected range with literal text and return the re-sanitised body.
   Returns null when the range crosses block structure — deleting across a table
   row or two clauses would silently rewrite the document's shape, which is
   never what "make this a blank" means. */
function _richReplaceRange(host, picked, text){
  if(!picked) return null;
  const r=picked.range;
  // the range must live inside ONE block — a selection that swallows a whole
  // clause or a table row would rewrite the document's shape, not fill a gap
  const frag=r.cloneContents();
  if(frag.querySelector && frag.querySelector('p,h1,h2,h3,h4,li,tr,td,th,table,ul,ol,pre,blockquote')) return null;
  try{
    r.deleteContents();
    r.insertNode(document.createTextNode(text));
  }catch(e){ globalThis.hatiQuiet?.('views/library:_richReplaceRange', e); return null; }
  // host holds a rendered .hati-doc wrapper; take its inside, drop the
  // display-only placeholder marking, and sanitise before it becomes storage
  const inner=host.firstElementChild && host.firstElementChild.classList.contains('hati-doc')
    ? host.firstElementChild.innerHTML : host.innerHTML;
  return unmarkPlaceholders(inner);
}

function openBlanksEditor(tid){
  if(!tplCanManage()){ toast(i18t('lb_viewers_no_edit'),'err'); return; }
  const rec=customTemplates().find(x=>x.id===tid);
  if(!rec){ toast(i18t('lib_template_not_found'),'err'); return; }
  /* a template's blanks are what it says: on OUR paper that is new paper, asked at the door, before any work (Rule 2 fix P2) */
  if(rec.theirs!==true && typeof newPaperBlock==='function' && newPaperBlock()) return;
  // work on a copy — nothing is written until Save
  let body=templateBody(rec);
  let fields=(rec.fields||[]).map(f=>({ ...f }));
  let dirty=false, bePage=1;
  // A rich template is NOT edited as raw HTML in a textarea — that would show
  // the customer their own contract as markup and destroy it on the first
  // keystroke. It is shown as the document it is, and a blank is made from the
  // live selection inside it. Free-text editing of a rich body belongs to the
  // template editor, not here.
  const rich=!!(window.isRich && isRich(templateFormat(rec)));
  /* The text a marker-detector or the Copilot should read — the projection for rich
     bodies, so it sees clause numbers and no tags. */
  const bodyText=()=> rich ? richToText(body) : body;

  const draw=()=>{
    const used=bodyPlaceholders(body);
    const orphanFields=fields.filter(f=>!used.includes(f.key));
    const orphanBlanks=used.filter(k=>!fields.some(f=>f.key===k));
    /* THE ONE SHEET (f1118): each blank a line, no boxes; more than six a NEXT PAGE (‹ 1–6 of 9 ›), never a scroll */
    const per=(typeof LGP_PAGE==='number'&&LGP_PAGE)||6, pages=Math.max(1,Math.ceil(fields.length/per));
    bePage=Math.min(Math.max(1,bePage),pages);
    const rows=fields.map((f,i)=>[f,i]).slice((bePage-1)*per, bePage*per).map(([f,i])=>`
      <div data-fld="${i}" style="display:grid;grid-template-columns:1.3fr .9fr 1.2fr auto auto;gap:6px;align-items:center;padding:var(--s-1) 0;border-bottom:1px solid var(--color-divider)">
        <input data-f="label" class="lgp-in" value="${String(f.label||'').replace(/"/g,'&quot;')}" placeholder="${i18t('lb_label')}"/>
        <select data-f="type" class="lgp-in">${TPL_FIELD_TYPES.map(x=>`<option value="${x.k}" ${f.type===x.k?'selected':''}>${x.label}</option>`).join('')}</select>
        <select data-f="maps" class="lgp-in">${TPL_MAPS.map(x=>`<option value="${x.k}" ${(f.maps||'')===x.k?'selected':''}>${x.label}</option>`).join('')}</select>
        <label style="display:inline-flex;align-items:center;gap:var(--s-1);font-size:var(--t-label);color:var(--color-neutral-600);white-space:nowrap"><input data-f="required" type="checkbox" ${f.required?'checked':''} style="accent-color:var(--color-accent)"/>req</label>
        <button type="button" data-del="${i}" title="${i18t('lb_remove_blank')}" aria-label="${i18t('lb_remove_blank')}" class="ui-btn ui-btn-sm ui-btn-icon ui-btn-danger">${icon('x')}</button>
        ${f.type==='select'?`<input data-f="opts" class="lgp-in" value="${String((f.opts||[]).join(', ')).replace(/"/g,'&quot;')}" placeholder="${i18t('lb_choices_comma')}" style="grid-column:1 / -1"/>`:''}
        <div style="grid-column:1 / -1;font-size:var(--t-label);color:var(--color-neutral-500);font-family:var(--font-mono)">{{${f.key}}}${orphanFields.includes(f)?` <span style="color:var(--st-ruby-fg)">${i18t('lib_blank_unused')}</span>`:''}</div>
      </div>`).join('')+(pages>1?`<div class="lgp-lfoot"><span></span><span class="lgp-pager"><button type="button" class="lgp-pg" data-be-page="${bePage-1}"${bePage<=1?' disabled':''} aria-label="${_tplEsc(i18t('lgp_prev'))}">‹</button>${_tplEsc(i18t('lgp_of',{ a:(bePage-1)*per+1, b:Math.min(bePage*per, fields.length), n:fields.length }))}<button type="button" class="lgp-pg" data-be-page="${bePage+1}"${bePage>=pages?' disabled':''} aria-label="${_tplEsc(i18t('lgp_next'))}">›</button></span></div>`:'');
    const host=document.getElementById('be-fields');
    if(host){
      host.innerHTML=rows||`<p class="lgp-none">${i18t('lib_no_blanks_yet')} <b>${i18t('lib_make_this_blank')}</b>.</p>`;
      host.querySelectorAll('[data-be-page]').forEach(b=>b.addEventListener('click',()=>{ bePage=Number(b.getAttribute('data-be-page'))||1; draw(); }));
      host.querySelectorAll('[data-fld]').forEach(row=>{
        const i=Number(row.getAttribute('data-fld'));
        row.querySelectorAll('[data-f]').forEach(el=>el.addEventListener('change',()=>{
          const k=el.getAttribute('data-f');
          if(k==='required') fields[i].required=el.checked;
          else if(k==='opts') fields[i].opts=el.value.split(',').map(s=>s.trim()).filter(Boolean);
          else fields[i][k]=el.value;
          dirty=true; if(k==='type') draw();
        }));
        row.querySelector('[data-del]')?.addEventListener('click',()=>{
          const f=fields[i];
          body=body.split('{{'+f.key+'}}').join(f.label||'_____');
          fields.splice(i,1); dirty=true; draw();
        });
      });
    }
    const pv=document.getElementById('be-body');
    if(pv){
      if(rich) pv.innerHTML=renderDocHtml(markPlaceholders(body, Object.fromEntries(fields.map(f=>[f.key,'{{'+f.key+'}}']))), RICH_FORMAT);
      else if(document.activeElement!==pv) pv.value=body;
    }
    const warn=document.getElementById('be-warn');
    if(warn) warn.innerHTML = orphanBlanks.length
      ? `<span style="color:var(--st-ruby-fg)">${orphanBlanks.length} placeholder${orphanBlanks.length===1?'':'s'} in the body (${orphanBlanks.map(k=>'{{'+k+'}}').join(', ')}) ${orphanBlanks.length===1?'has':'have'} no field — add or remove them before saving.</span>`
      : `<span style="color:var(--color-neutral-600)">${fields.length} blank${fields.length===1?'':'s'} · they become the contract's structured data when someone fills this template in.</span>`;
  };

  /* THE ONE EDIT POP-UP, THE LEGORA WAY (f1118): the sheet's head, lines and foot, in two steps — the paper (where a
     blank is made from a selection) then the blanks (each a line) — both in the form, so Save reads every blank
     wherever the reader stands. The paper keeps its room: a template's wording is not read at the sheet's 480. */
  const E=_tplEsc;
  openModal(`<form class="lgp" id="be-form" novalidate>
    <div class="lgp-hd"><div class="lgp-ht"><h3 class="lgp-h">Blanks in “${E(rec.name)}”</h3>
      <p class="lgp-sub lgp-steps" id="be-steps"><b>${E(i18t('lib_document'))}</b> · ${E(i18t('lib_blanks'))}</p>
      <p class="lgp-sub">The blanks in a template are the database. Anything you mark here becomes a guided field when someone creates a contract, and its value is filed as contract data — so the register, filters, folder routing and reports get structured information with no separate data entry.</p></div>
      <button type="button" class="lgp-x" id="be-x" tabindex="-1" aria-label="${E(i18t('lgp_close'))}">${icon('x','w-4 h-4')}</button></div>
    <div class="lgp-bd">
    <div id="be-step-1">
      <div class="lgp-chips">
        <button type="button" id="be-make" class="ui-btn">${i18t('lib_make_selection_blank')}</button>
        <button type="button" id="be-detect" class="ui-btn">${i18t('lib_detect_brackets')}</button>
        ${(API_MODE()&&state.aiConfigured)?`<button type="button" id="be-suggest" class="ui-btn">${icon('sparkle','w-3.5 h-3.5')} Suggest blanks</button>`:''}
      </div>
      <p class="lgp-small">Template body — select text, then “Make selection a blank”${rich?` · ${i18t('lib_formatted_template')}`:''}</p>
      ${rich
        ? `<div id="be-body" class="scroll-thin doc-surface" style="width:100%;height:210px;overflow-y:auto;border:1px solid var(--color-divider);background:var(--color-bg);border-radius:0;padding:9px 13px;margin-top:var(--s-2)"></div>`
        : `<textarea id="be-body" class="lgp-in is-area scroll-thin" style="width:100%;height:210px;font-size:var(--t-meta);line-height:1.6;font-family:var(--font-mono)"></textarea>`}
    </div>
    <div id="be-step-2" hidden>
      <div id="be-fields"></div>
      <p id="be-warn" class="lgp-small"></p>
    </div>
    <p id="be-status" class="lgp-small" role="status"></p>
    </div>
    <div class="lgp-ft"><button type="button" class="ui-btn lgp-back" id="be-back" hidden>‹ ${E(i18t('lgp_back'))}</button><span class="lgp-sp"></span>
      <button type="button" id="be-next" class="ui-btn ui-btn-primary lgp-go">${E(i18t('lgp_next_step'))}</button>
      <button type="button" id="be-save" class="ui-btn ui-btn-primary lgp-go" hidden>${i18t('lib_save_blanks')}</button>
      <button type="button" data-dlg-cancel id="be-cancel" class="ui-btn">${i18t('act_cancel')}</button>
    </div></form>`, {maxWidth:'760px', ownFrame:true, label:`Blanks in “${rec.name}”`,
    /* Escape and the scrim ask the SAME question Cancel does. Without this they
       walked straight past the guard below and took every unsaved blank with
       them. */
    onBeforeClose:async()=>!dirty || await confirmDialog({ title:'Discard these changes?',
      message:'The blanks you added, renamed or removed since opening this editor will be lost. The template itself is unchanged.',
      confirmLabel:'Discard changes', cancelLabel:'Keep editing', danger:true })});
  draw();
  /* the two steps: Next shows the blanks, Back the paper; the cross asks what Cancel asks */
  const beStep=n=>{ const one=n===1;
    document.getElementById('be-step-1')?.toggleAttribute('hidden', !one); document.getElementById('be-step-2')?.toggleAttribute('hidden', one);
    document.getElementById('be-back')?.toggleAttribute('hidden', one); document.getElementById('be-next')?.toggleAttribute('hidden', !one);
    document.getElementById('be-save')?.toggleAttribute('hidden', one);
    const sp=document.getElementById('be-steps'); if(sp) sp.innerHTML=one?`<b>${E(i18t('lib_document'))}</b> · ${E(i18t('lib_blanks'))}`:`${E(i18t('lib_document'))} · <b>${E(i18t('lib_blanks'))}</b>`; };
  document.getElementById('be-next')?.addEventListener('click',()=>beStep(2));
  document.getElementById('be-back')?.addEventListener('click',()=>beStep(1));
  document.getElementById('be-x')?.addEventListener('click',()=>document.getElementById('be-cancel')?.click());

  const bodyEl=document.getElementById('be-body');
  if(!rich) bodyEl.addEventListener('input',()=>{ body=bodyEl.value; dirty=true; draw(); });
  const status=m=>{ const el=document.getElementById('be-status'); if(el) el.innerHTML=m||''; };

  // ---- 1. manual (the reliable path — no key, no network)
  document.getElementById('be-make').addEventListener('click',async()=>{
    const picked=rich?_richSelection(bodyEl):null;
    const sel=(rich ? (picked?picked.text:'') : bodyEl.value.slice(bodyEl.selectionStart,bodyEl.selectionEnd)).trim();
    if(!sel){ status(`<span style="color:var(--st-ruby-fg)">${i18t('lib_select_text_first')}</span>`); return; }
    if(sel.length>200){ status(`<span style="color:var(--st-ruby-fg)">${i18t('lib_selection_too_long')}</span>`); return; }
    const label=await promptDialog({
      title:'Name this blank',
      message:`“${sel.length<=60?sel:sel.slice(0,60)+'…'}” becomes a fill-in field. The name is what the person using this template sees when they are asked for it.`,
      label:'Blank name', placeholder:'e.g. Distributor name',
      value: sel.length<=40?sel:'', confirmLabel:'Add blank' });
    if(label==null) return;
    const lbl=String(label).trim() || sel.slice(0,40);
    const key=tplKeyFrom(lbl, fields);
    const shape=guessFieldShape(lbl);
    if(rich){
      // Replace the selected RANGE with the placeholder text, in the live
      // document, then re-serialise through the sanitiser. The surrounding
      // formatting is untouched because only the range's contents move.
      const next=_richReplaceRange(bodyEl, picked, '{{'+key+'}}');
      if(next==null){ status(`<span style="color:var(--st-ruby-fg)">${i18t('lib_selection_spans')}</span>`); return; }
      body=next;
    } else {
      body=bodyEl.value.slice(0,bodyEl.selectionStart)+'{{'+key+'}}'+bodyEl.value.slice(bodyEl.selectionEnd);
    }
    fields.push({ key, label:lbl, type:shape.type, maps:shape.maps, required:!!shape.maps, def:'', opts:[] });
    dirty=true; draw(); status(`Added <b>{{${key}}}</b>.`);
  });

  // ---- 3. auto-detect markers already in the paper
  document.getElementById('be-detect').addEventListener('click',async()=>{
    // detect against the READABLE text (no tags), then rewrite the markers in
    // the body — each marker is literal text, so it substitutes either way
    const found=detectBlanks(bodyText()).filter(d=>(!/\{\{/.test(d.raw)||!fields.some(f=>'{{'+f.key+'}}'===d.raw))&&body.includes(d.raw));
    if(!found.length){ status('No [BRACKETS], {{curly}} markers or underscore runs found in this template.'); return; }
    if(!await confirmDialog({
      title:`Convert ${found.length} marker${found.length===1?'':'s'} into blanks?`,
      message:`Found ${found.slice(0,5).map(d=>d.label).join(', ')}${found.length>5?`, and ${found.length-5} more`:''}. Each becomes a fill-in field you can rename, retype and map to contract data. Nothing is saved until you press Save blanks.`,
      confirmLabel:'Convert them' })) return;
    const r=convertDetectedBlanks(body, found);
    // keep any fields already defined, append the new ones with unique keys
    for(const nf of r.fields){ if(!fields.some(f=>f.key===nf.key)) fields.push(nf); }
    body=r.body; dirty=true; draw();
    status(`Converted <b>${r.converted}</b> marker${r.converted===1?'':'s'} into blanks. Check the types and mappings above.`);
  });

  // ---- 2. Copilot-assisted — reviewed and editable before anything is saved
  document.getElementById('be-suggest')?.addEventListener('click',async(e)=>{
    const btn=e.currentTarget; btn.disabled=true; const was=btn.innerHTML;
    btn.innerHTML='Thinking…'; status('Asking Jambo engine for suggestions — nothing is saved until you review them.');
    try{
      // the model reads the document, never the markup
      const r=await api('ai/blanks','POST',{ text: bodyText().slice(0, 60000) });
      let added=0, missed=0;
      for(const f of (r.fields||[])){
        if(!f.find || !body.includes(f.find)){ missed++; continue; }
        const key=tplKeyOk(f.key)&&!fields.some(x=>x.key===f.key) ? f.key : tplKeyFrom(f.label||f.key, fields);
        fields.push({ key, label:String(f.label||key), type:TPL_FIELD_TYPES.some(t=>t.k===f.type)?f.type:'text',
          maps:TPL_MAPS.some(m=>m.k===(f.maps||''))?(f.maps||''):'',
          required:!!f.required, def:'', opts:Array.isArray(f.opts)?f.opts:[] });
        body=body.split(f.find).join('{{'+key+'}}');
        added++;
      }
      dirty=true; draw();
      status(`<b>${added}</b> suggestion${added===1?'':'s'} added${missed?`, ${missed} skipped (the text no longer matched)`:''}. <b>${i18t('lib_review_and_edit')}</b> — nothing is saved until you press Save blanks.${r.note?`<br><span style="color:var(--color-neutral-500)">${_tplEsc(r.note)}</span>`:''}`);
    }catch(err){ status(`<span style="color:var(--st-ruby-fg)">${_tplEsc(err.message)}</span>`); }
    btn.disabled=false; btn.innerHTML=was;
  });

  document.getElementById('be-cancel').addEventListener('click',async()=>{
    if(dirty && !await confirmDialog({ title:'Discard these changes?',
      message:'The blanks you added, renamed or removed since opening this editor will be lost. The template itself is unchanged.',
      confirmLabel:'Discard changes', cancelLabel:'Keep editing', danger:true })) return;
    closeModal();
  });
  document.getElementById('be-save').addEventListener('click',()=>{
    const used=bodyPlaceholders(body);
    const orphan=used.filter(k=>!fields.some(f=>f.key===k));
    if(orphan.length){ status(`<span style="color:var(--st-ruby-fg)">${i18t('lib_orphan_placeholders',{keys:orphan.map(k=>'{{'+k+'}}').join(', ')})}</span>`); return; }
    const bad=fields.find(f=>!String(f.label||'').trim());
    if(bad){ status(`<span style="color:var(--st-ruby-fg)">${i18t('lib_every_blank_label')}</span>`); return; }
    const badSel=fields.find(f=>f.type==='select'&&!(f.opts||[]).length);
    if(badSel){ status(`<span style="color:var(--st-ruby-fg)">${i18t('lib_choice_no_choices',{label:_tplEsc(badSel.label)})}</span>`); return; }
    if(rec.theirs!==true && typeof newPaperBlock==='function' && newPaperBlock()) return;   /* the blanks of our template are new paper (Rule 2 fix P2) */
    updateTemplateRecord(tid, { fields, body, chars:bodyText().length });
    closeModal(); toast(`${fields.length} blank${fields.length===1?'':'s'} saved on “${rec.name}”`);
    if(state.view==='templates') renderTemplatesPage();
  });
}

/* ============================================================ TEMPLATE EDITING
   A template you cannot change is a template you stop trusting: the moment the
   standard paper moves on, every draft generated from it is subtly wrong and
   the only recourse is to delete it and re-import. So a template is editable in
   place — name, value stream, body and blanks on one screen — and every save is
   a VERSION, with who, when and a note.

   The rule that makes editing safe to offer at all: **editing a template never
   touches a contract already created from it.** A contract's body is copied at
   creation, not referenced. That is stated on the editor, on the version list
   and in the audit entry, because a user who is not certain of it will not use
   the feature. */

const templateVersionNo = t => Number((t&&t.version)||1);
const templateVersions  = t => (t&&Array.isArray(t.versions)) ? t.versions : [];

/* How many contracts came from this template — and whether that number is the
   whole truth. In server mode the client holds a working set, which for a very
   large portfolio is capped, so the count is reported as a floor rather than
   quietly presented as complete. */
function templateUsage(tid){
  /* A COMPANY STANDARD'S CONTRACTS CARRY libraryTemplateId (POST
     /api/templates/:id/contracts writes it), never templateId — so the book's
     "used" and "came back changed" for our own paper read it too (round 21's
     "Used 14 times in 12 months · 5 came back changed", 18 Oct 2026). */
  const rows=(state.contracts||[]).filter(c=>c.templateId===tid || c.templateRef===tid || (tid!=null && c.libraryTemplateId===tid));
  const complete=!state.truncated;
  return { count:rows.length, complete, loaded:(state.contracts||[]).length,
    total:(state.serverStats&&state.serverStats.total)||state.totalCount||(state.contracts||[]).length,
    rows };
}
function templateUsageLabel(u){
  if(!u.count) return u.complete ? 'not used yet' : 'not used by any contract loaded here';
  const n=`${u.count} contract${u.count===1?'':'s'}`;
  return u.complete ? `used by ${n}` : `used by at least ${n} (${u.loaded.toLocaleString()} of ${u.total.toLocaleString()} loaded)`;
}

/* Save a new version of a template. The PREVIOUS state is pushed onto the
   version list — history is only ever appended to, never rewritten, so a revert
   is itself a new version rather than an erasure. */
function saveTemplateVersion(tid, patch, note){
  const t=customTemplates().find(x=>x.id===tid);
  if(!t) return null;
  const u=currentUser();
  const prior={ n:templateVersionNo(t), at:t.versionAt||t.at||nowISO(), by:t.versionBy||t.by||'—',
    note:t.versionNote||'Original', name:t.name, folder:t.folder,
    body:templateBody(t), format:templateFormat(t), fields:(t.fields||[]).map(f=>({...f})) };
  const versions=templateVersions(t).concat([prior]);
  const next={ ...t, ...patch,
    versions, version:prior.n+1, versionAt:nowISO(), versionBy:u?.name||'—',
    versionNote:String(note||'').trim()||'Edited' };
  return updateTemplateRecord(tid, next);
}

/* DID THE EDITOR CHANGE WHAT THE TEMPLATE SAYS? (Rule 2 fix P2): only a change to its words or blanks is new paper; a
   save with them as they were is a rename or a re-file. `dirty` is set only by the words and the blanks. */
function tplEditReworded(rec, body, fields, dirty){
  if(!dirty) return false;
  return !(body===templateBody(rec) && JSON.stringify(fields||[])===JSON.stringify((rec&&rec.fields)||[]));
}
/* ---------- the one screen ---------- */
function openTemplateEditor(tid){
  if(!tplCanManage()){ toast(i18t('lb_viewers_no_edit'),'err'); return; }
  const rec=customTemplates().find(x=>x.id===tid);
  if(!rec){ toast(i18t('lib_template_not_found'),'err'); return; }

  // work on a copy — nothing is written until Save
  let name=rec.name, folder=rec.folder;
  let body=templateBody(rec);
  let format=templateFormat(rec);
  let fields=(rec.fields||[]).map(f=>({...f}));
  let editor=null, dirty=false, previewing=false, tePage=1;
  const usage=templateUsage(tid);
  const startedRich=isRich(format);
  const bodyText=()=> isRich(format) ? richToText(body) : body;

  /* THE ONE EDIT POP-UP, THE LEGORA WAY (f1118): the sheet's head, lines and foot, in three steps — the name, its
     stream and what changed; the document; the blanks — all in the form, so Save reads everything wherever the reader
     stands, and a refusal brings its own step back into view. The paper keeps its room: a template's wording is not
     read at the sheet's 480. */
  const E=_tplEsc, vNow=templateVersionNo(rec), vNext=vNow+1;
  /* Delete grey with the reason: a template contracts came from (owner, 8 Dec 2026), or our paper without the new-paper grant */
  const teDelWhy=usage.count ? i18tn('lb_tpl_in_use',usage.count,{ name:rec.name })
    : (rec.theirs!==true && typeof newPaperBlocked==='function' && newPaperBlocked()) ? newPaperBlockLine() : '';
  /* out of a private stream only by an admin (owner, 30 Nov 2026): grey, with the reason under it */
  const teShut=(typeof tplStreamMoveShut==='function')?tplStreamMoveShut(rec.folder):'';
  const TE_STEPS=[i18t('te_step_name'), i18t('lib_document'), i18t('lib_blanks')];
  const teStepsHtml=at=>TE_STEPS.map((n,i)=>i+1===at?`<b>${E(n)}</b>`:E(n)).join(' · ');
  const line=(k, ctl)=>`<label class="lgp-row"><span class="lgp-k">${E(k)}</span><span class="lgp-v">${ctl}</span></label>`;
  openModal(`<form class="lgp" id="te-form" novalidate>
    <div class="lgp-hd"><div class="lgp-ht"><h3 class="lgp-h">${i18t('lib_edit_template')} · v${vNow}</h3>
      <p class="lgp-sub lgp-steps" id="te-steps">${teStepsHtml(1)}</p>
      <p class="lgp-sub">${E(templateUsageLabel(usage))} · saving creates <b>v${vNext}</b>. <button type="button" class="lgp-use" id="te-versions">Versions (${templateVersions(rec).length+1})</button></p></div>
      <button type="button" class="lgp-x" id="te-x" tabindex="-1" aria-label="${E(i18t('lgp_close'))}">${icon('x','w-4 h-4')}</button></div>
    <div class="lgp-bd">
    <div data-te-step="1">
      ${line(i18t('lib_template_name'), `<input id="te-name" class="lgp-in" autocomplete="off" value="${String(name).replace(/"/g,'&quot;')}"/>`)}
      ${line(i18t('lib_value_stream'), `<select id="te-folder" class="lgp-in"${teShut?' disabled':''}>${folderOptionsHtml(folder,false)}</select>`)}
      ${teShut?`<p class="lgp-small" id="te-folder-shut">${E(teShut)}</p>`:''}
      ${line(i18t('lib_what_changed'), `<input id="te-note" class="lgp-in" autocomplete="off" placeholder="${esc(i18t('lib_ph_version_note'))}"/>`)}
      <p class="lgp-small">(recorded against v${vNext})</p>
      <p class="lgp-small"><b>${i18t('lib_existing_unaffected')}</b> A contract copies the wording when it is created; it does not follow the template afterwards. Changes here apply to the next draft you generate.</p>
    </div>
    <div data-te-step="2" hidden>
      <div class="lgp-chips">
        <button type="button" id="te-blank" class="ui-btn ui-btn-sm">${i18t('lib_make_selection_blank')}</button>
        <button type="button" id="te-preview" class="ui-btn ui-btn-sm">${i18t('lib_preview')}</button>
      </div>
      <p class="lgp-small" style="margin-bottom:var(--s-2)">${startedRich?'formatted — paste over it to replace, or edit in place':'plain text — paste formatted paper here to upgrade it'}</p>
      <div id="te-body" class="scroll-thin doc-surface" style="height:230px;font-size:var(--t-body)"
           data-placeholder="${i18t('lb_paste_or_type')}"></div>
      <div id="te-previewpane" class="scroll-thin doc-surface" style="display:none;height:230px;overflow-y:auto;border:1px solid var(--color-accent-300);background:var(--color-bg);border-radius:0;padding:14px 18px"></div>
      <p class="lgp-small">${RICH_EDITOR_NOTE}</p>
    </div>
    <div data-te-step="3" hidden>
      <p class="lgp-small">${i18t('lib_blanks_become_fields')}</p>
      <div id="te-fields"></div>
      <div id="te-warn" class="lgp-small"></div>
    </div>
    <p id="te-status" class="lgp-small" role="status"></p>
    </div>
    <div class="lgp-ft"><button type="button" class="ui-btn lgp-back" id="te-back" hidden>‹ ${E(i18t('lgp_back'))}</button>
      <button type="button" id="te-delete" class="lgp-left is-danger"${teDelWhy?` disabled aria-disabled="true" title="${E(teDelWhy)}" style="opacity:.5;cursor:not-allowed"`:''}>${i18t('lib_delete_template')}</button><span class="lgp-sp"></span>
      <button type="button" id="te-next" class="ui-btn ui-btn-primary lgp-go">${E(i18t('lgp_next_step'))}</button>
      <button type="button" id="te-save" class="ui-btn ui-btn-primary lgp-go" style="white-space:nowrap" hidden>${icon('check2','w-3.5 h-3.5')} Save as v${vNext}</button>
      <button type="button" data-dlg-cancel id="te-cancel" class="ui-btn">${i18t('act_cancel')}</button>
    </div></form>`, {maxWidth:'880px', ownFrame:true, label:i18t('lib_edit_template'),
    /* Same as the blanks editor above: the quiet ways out ask the same question
       the Cancel button asks, or ten minutes of editing goes without a word. */
    onBeforeClose:async()=>!dirty || await confirmDialog({ title:'Discard these changes?',
      message:'The edits you have made since opening this editor will be lost.',
      confirmLabel:'Discard changes', cancelLabel:'Keep editing', danger:true })});

  const st=m=>{ const el=document.getElementById('te-status'); if(el) el.innerHTML=m||''; };
  /* the three steps: Next on, Back back; Delete stands on the first only; a refusal shows its own step (teStep) */
  let teAt=1;
  const teStep=n=>{ teAt=n;
    document.querySelectorAll('#te-form [data-te-step]').forEach(d=>d.toggleAttribute('hidden', Number(d.getAttribute('data-te-step'))!==n));
    document.getElementById('te-back')?.toggleAttribute('hidden', n===1); document.getElementById('te-delete')?.toggleAttribute('hidden', n!==1);
    document.getElementById('te-next')?.toggleAttribute('hidden', n===TE_STEPS.length); document.getElementById('te-save')?.toggleAttribute('hidden', n!==TE_STEPS.length);
    const sp=document.getElementById('te-steps'); if(sp) sp.innerHTML=teStepsHtml(n); };
  document.getElementById('te-next')?.addEventListener('click',()=>teStep(Math.min(TE_STEPS.length, teAt+1)));
  document.getElementById('te-back')?.addEventListener('click',()=>teStep(Math.max(1, teAt-1)));
  document.getElementById('te-x')?.addEventListener('click',()=>document.getElementById('te-cancel')?.click());
  bindFolderSelect(document.getElementById('te-folder'));

  /* ---- the document, in a real rich editor (reuses the paste conversion) ---- */
  const host=document.getElementById('te-body');
  const markEmpty=()=>host.setAttribute('data-empty',(host.textContent||'').trim()?'0':'1');
  editor=richEditor(host, {
    html: isRich(format) ? markPlaceholders(body, {}) : textToRich(body),
    onChange:()=>{ dirty=true; body=editor.get(); format=RICH_FORMAT; markEmpty(); drawFields(); },
    onPaste:res=>{
      // a paste replaces the document, so the format follows it
      format=RICH_FORMAT; dirty=true; body=editor.get();
      const r=pasteConversionReport(body, res.plain||'');
      st(r.ok
        ? `<span style="color:var(--color-neutral-700)">Pasted ${richToText(body).length.toLocaleString()} characters.${res.via==='text'?' The source offered no formatting, so this came in as plain text.':''} <b>${i18t('lib_preview')}</b> before saving.</span>`
        : `<span style="color:var(--st-ruby-fg)"><b>${i18t('lib_did_not_come_across')}</b> ${_tplEsc(r.reason)} ${i18t('lib_undo_and_paste')}</span>`);
      markEmpty(); drawFields();
    },
  });
  // opening a plain-text template in the rich editor does NOT itself change the
  // record — format only moves to 'rich' once the user actually edits or pastes
  format=templateFormat(rec);
  body=templateBody(rec);
  markEmpty();

  /* ---- blanks, kept in sync with the body ---- */
  const usedIn=()=> bodyPlaceholders(isRich(format)?body:body);
  function drawFields(){
    const used=usedIn();
    const orphanFields=fields.filter(f=>!used.includes(f.key));      // a field with no blank
    const orphanBlanks=used.filter(k=>!fields.some(f=>f.key===k));   // a blank with no field
    const host2=document.getElementById('te-fields'); if(!host2) return;
    /* THE ONE SHEET (f1118): each blank a line, no boxes; more than six a NEXT PAGE, never a scroll */
    const per=(typeof LGP_PAGE==='number'&&LGP_PAGE)||6, pages=Math.max(1,Math.ceil(fields.length/per));
    tePage=Math.min(Math.max(1,tePage),pages);
    host2.innerHTML=fields.length?fields.map((f,i)=>[f,i]).slice((tePage-1)*per, tePage*per).map(([f,i])=>`
      <div data-fld="${i}" style="display:grid;grid-template-columns:1.3fr .9fr 1.2fr auto auto;gap:6px;align-items:center;padding:var(--s-1) 0;border-bottom:1px solid var(--color-divider)">
        <input data-f="label" class="lgp-in" value="${String(f.label||'').replace(/"/g,'&quot;')}" placeholder="${i18t('lb_label')}"/>
        <select data-f="type" class="lgp-in">${TPL_FIELD_TYPES.map(x=>`<option value="${x.k}" ${f.type===x.k?'selected':''}>${x.label}</option>`).join('')}</select>
        <select data-f="maps" class="lgp-in">${TPL_MAPS.map(x=>`<option value="${x.k}" ${(f.maps||'')===x.k?'selected':''}>${x.label}</option>`).join('')}</select>
        <label style="display:inline-flex;align-items:center;gap:var(--s-1);font-size:var(--t-label);color:var(--color-neutral-600);white-space:nowrap"><input data-f="required" type="checkbox" ${f.required?'checked':''} style="accent-color:var(--color-accent)"/>req</label>
        <button type="button" data-del="${i}" title="${i18t('lb_remove_blank')}" aria-label="${i18t('lb_remove_blank')}" class="ui-btn ui-btn-sm ui-btn-icon ui-btn-danger">${icon('x')}</button>
        ${f.type==='select'?`<input data-f="opts" class="lgp-in" value="${String((f.opts||[]).join(', ')).replace(/"/g,'&quot;')}" placeholder="${i18t('lb_choices_comma')}" style="grid-column:1 / -1"/>`:''}
        <div style="grid-column:1 / -1;font-size:var(--t-label);color:var(--color-neutral-500);font-family:var(--font-mono)">{{${f.key}}}${orphanFields.includes(f)?` <span style="color:var(--st-ruby-fg)">${i18t('lib_not_used_above')}</span>`:''}</div>
      </div>`).join('')+(pages>1?`<div class="lgp-lfoot"><span></span><span class="lgp-pager"><button type="button" class="lgp-pg" data-te-page="${tePage-1}"${tePage<=1?' disabled':''} aria-label="${E(i18t('lgp_prev'))}">‹</button>${E(i18t('lgp_of',{ a:(tePage-1)*per+1, b:Math.min(tePage*per, fields.length), n:fields.length }))}<button type="button" class="lgp-pg" data-te-page="${tePage+1}"${tePage>=pages?' disabled':''} aria-label="${E(i18t('lgp_next'))}">›</button></span></div>`:'')
      :`<p class="lgp-none">${i18t('lib_no_blanks_press')} <b>${i18t('lib_make_selection_blank')}</b>.</p>`;
    host2.querySelectorAll('[data-te-page]').forEach(b=>b.addEventListener('click',()=>{ tePage=Number(b.getAttribute('data-te-page'))||1; drawFields(); }));
    host2.querySelectorAll('[data-fld]').forEach(row=>{
      const i=Number(row.getAttribute('data-fld'));
      row.querySelectorAll('[data-f]').forEach(el=>el.addEventListener('change',()=>{
        const k=el.getAttribute('data-f');
        if(k==='required') fields[i].required=el.checked;
        else if(k==='opts') fields[i].opts=el.value.split(',').map(s=>s.trim()).filter(Boolean);
        else fields[i][k]=el.value;
        dirty=true; if(k==='type') drawFields();
      }));
      row.querySelector('[data-del]')?.addEventListener('click',()=>{
        // removing a field puts its LABEL back into the document, so the
        // sentence still reads as a sentence rather than losing a word
        const f=fields[i];
        body=body.split('{{'+f.key+'}}').join(f.label||'_____');
        editor.set(isRich(format)?markPlaceholders(body,{}):textToRich(body));
        body=isRich(format)?editor.get():body;
        fields.splice(i,1); dirty=true; drawFields();
      });
    });
    // The warnings OFFER THE REMEDY rather than just reporting the problem —
    // the person is mid-edit, and telling them something is wrong without a way
    // to fix it just makes them cancel.
    const warn=document.getElementById('te-warn');
    if(warn){
      const act=(a,k,label)=>`<button type="button" data-fix="${a}" data-k="${k}" style="border:0;background:none;padding:0;font:inherit;font-size:inherit;font-weight:var(--w-strong);color:inherit;text-decoration:underline;cursor:pointer">${label}</button>`;
      const bits=[];
      if(orphanBlanks.length) bits.push(`<span style="display:block;color:var(--st-ruby-fg)"><b>${orphanBlanks.length} placeholder${orphanBlanks.length===1?'':'s'}</b> in the document with no matching blank: ${orphanBlanks.map(k=>`{{${k}}} — ${act('mk',k,'create the blank')} or ${act('rm',k,'remove it from the document')}`).join('; ')}. Saving is blocked until this is resolved: an unmatched placeholder prints as literal braces in every contract.</span>`);
      if(orphanFields.length) bits.push(`<span style="display:block;color:var(--st-amber-fg);margin-top:3px"><b>${orphanFields.length} blank${orphanFields.length===1?'':'s'}</b> no longer used in the document: ${orphanFields.map(f=>`${_tplEsc(f.label||f.key)} — ${act('del',f.key,'remove the blank')} or ${act('ins',f.key,'put {{'+f.key+'}} back at the end')}`).join('; ')}. Left as-is ${orphanFields.length===1?'it':'they'} will still be asked for, and the answer will go nowhere.</span>`);
      warn.innerHTML = bits.length?bits.join('')
        : `<span style="color:var(--color-neutral-600)">${i18tn('lib_blanks_present',fields.length,{n:fields.length})}</span>`;
      warn.querySelectorAll('[data-fix]').forEach(b=>b.addEventListener('click',()=>{
        const k=b.getAttribute('data-k');
        switch(b.getAttribute('data-fix')){
          case 'mk': {                                   // placeholder → give it a blank
            const shape=guessFieldShape(k);
            fields.push({ key:k, label:k.replace(/_/g,' ').replace(/^./,x=>x.toUpperCase()),
              type:shape.type, maps:shape.maps, required:!!shape.maps, def:'', opts:[] });
            break; }
          case 'rm': {                                   // placeholder → take it out of the document
            setBody(body.split('{{'+k+'}}').join(''));
            break; }
          case 'del': {                                  // unused blank → drop it
            const i=fields.findIndex(f=>f.key===k); if(i>=0) fields.splice(i,1);
            break; }
          case 'ins': {                                  // unused blank → put it back in the document
            const f=fields.find(x=>x.key===k);
            setBody(isRich(format) ? body+`<p>${_tplEsc(f?f.label:k)}: {{${k}}}</p>`
                                   : body+`\n\n${f?f.label:k}: {{${k}}}`);
            break; }
        }
        dirty=true; drawFields();
      }));
    }
  }
  /* Write a new body into the editor and keep every copy of it in step. */
  function setBody(next){
    body=next;
    editor.set(isRich(format) ? markPlaceholders(body,{}) : textToRich(body));
    if(isRich(format)) body=unmarkPlaceholders(editor.get());
  }
  drawFields();

  document.getElementById('te-blank').addEventListener('click',async()=>{
    const picked=_richSelection(host);
    const sel=(picked?picked.text:'').trim();
    if(!sel){ st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_select_value_first')}</span>`); return; }
    if(sel.length>200){ st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_selection_too_long')}</span>`); return; }
    const label=await promptDialog({
      title:'Name this blank',
      message:`“${sel.length<=60?sel:sel.slice(0,60)+'…'}” becomes a fill-in field. The name is what the person using this template sees when they are asked for it.`,
      label:'Blank name', placeholder:'e.g. Distributor name',
      value: sel.length<=40?sel:'', confirmLabel:'Add blank' });
    if(label==null) return;
    const lbl=String(label).trim()||sel.slice(0,40);
    const key=tplKeyFrom(lbl, fields);
    const next=_richReplaceRange(host, picked, '{{'+key+'}}');
    if(next==null){ st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_selection_spans')}</span>`); return; }
    body=next; format=RICH_FORMAT;
    const shape=guessFieldShape(lbl);
    fields.push({ key, label:lbl, type:shape.type, maps:shape.maps, required:!!shape.maps, def:'', opts:[] });
    editor.set(markPlaceholders(body,{}));
    body=unmarkPlaceholders(editor.get());
    dirty=true; drawFields(); st(`Added <b>{{${key}}}</b>.`);
  });

  const pv=document.getElementById('te-previewpane'), pvBtn=document.getElementById('te-preview');
  pvBtn.addEventListener('click',()=>{
    if(previewing){ previewing=false; pv.style.display='none'; host.style.display=''; pvBtn.textContent='Preview'; editor.focus(); return; }
    const shown=isRich(format)?markPlaceholders(body, Object.fromEntries(fields.map(f=>[f.key,f.label||f.key]))):body;
    pv.innerHTML=isRich(format)?renderDocHtml(shown,RICH_FORMAT):documentTextHtml(body);
    previewing=true; pv.style.display=''; host.style.display='none'; pvBtn.textContent='Back to editing'; st('');
  });

  document.getElementById('te-versions').addEventListener('click',async()=>{
    if(dirty && !await confirmDialog({ title:'Leave the editor?',
      message:'You have unsaved changes to this template. Opening the version history will discard them.',
      confirmLabel:'Discard and view versions', cancelLabel:'Keep editing', danger:true })) return;
    /* one pop-up takes the other's place in the standing frame (the flash survey) */
    openTemplateVersions(tid);
  });
  document.getElementById('te-cancel').addEventListener('click',async()=>{
    if(dirty && !await confirmDialog({ title:'Discard these changes?',
      message:`The edits you have made since opening this editor will be lost. “${rec.name}” stays at v${templateVersionNo(rec)}.`,
      confirmLabel:'Discard changes', cancelLabel:'Keep editing', danger:true })) return;
    closeModal();
  });
  document.getElementById('te-delete').addEventListener('click',()=>{ closeModal(); Promise.resolve(deleteTemplateGuarded(tid)).catch(err => globalThis.hatiQuiet?.('views/library:openTemplateEditor', err)); });

  document.getElementById('te-save').addEventListener('click',async()=>{
    const nm=document.getElementById('te-name').value.trim();
    if(!nm){ teStep(1); st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_needs_name')}</span>`); return; }
    if(previewing) pvBtn.click();
    if(isRich(format)) body=unmarkPlaceholders(editor.get());
    const text=bodyText();
    if(!text.trim()){ teStep(2); st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_doc_not_empty')}</span>`); return; }

    // the blank/body sync warnings are BLOCKING in one direction and advisory in
    // the other: a placeholder with no field would render as literal braces in
    // a real contract, which is a broken document; a field with no placeholder
    // just asks a pointless question, which the user may well intend mid-edit.
    const used=usedIn();
    const orphanBlanks=used.filter(k=>!fields.some(f=>f.key===k));
    if(orphanBlanks.length){ teStep(3); st(`<span style="color:var(--st-ruby-fg)">The document uses ${orphanBlanks.map(k=>'{{'+k+'}}').join(', ')} with no matching blank. Add the blank or remove the placeholder — otherwise it prints as literal braces in every contract made from this template.</span>`); return; }
    const orphanFields=fields.filter(f=>!used.includes(f.key));
    if(orphanFields.length && !await confirmDialog({
      title:`Save with ${orphanFields.length} unused blank${orphanFields.length===1?'':'s'}?`,
      message:`${orphanFields.map(f=>f.label||f.key).join(', ')} ${orphanFields.length===1?'is':'are'} no longer used anywhere in the document. `+
        `${orphanFields.length===1?'It':'They'} will still be asked for when someone uses this template, and the answer will not appear in the contract.`,
      confirmLabel:'Save anyway', cancelLabel:'Go back and fix it' })) return;
    const bad=fields.find(f=>!String(f.label||'').trim());
    if(bad){ teStep(3); st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_every_blank_label')}</span>`); return; }
    const badSel=fields.find(f=>f.type==='select'&&!(f.opts||[]).length);
    if(badSel){ teStep(3); st(`<span style="color:var(--st-ruby-fg)">${i18t('lib_choice_no_choices',{label:_tplEsc(badSel.label)})}</span>`); return; }

    /* RENAMING AND RE-FILING ARE NOT NEW PAPER (Rule 2 fix P2): with the words and blanks as they were, only the name and
       the stream are saved, with no new version, and no grant asked — the server's list check reads it the same way.
       Changing what one of OUR templates says asks the grant; the other side's paper stays open. */
    const reworded=tplEditReworded(rec, body, fields, dirty);
    if(!reworded){
      /* "saved" only once the server took it: a refusal keeps the editor open, with the server's reason */
      const list=customTemplates().map(t=>t.id===tid?{ ...t, name:nm, folder:teShut?rec.folder:document.getElementById('te-folder').value }:t);
      const okSaved=await saveCustomTemplates(list);
      if(okSaved===false){ st(`<span style="color:var(--st-ruby-fg)">${_tplEsc(i18t('lib_save_refused'))}</span>`); return; }
      dirty=false; closeModal();
      toast(`“${nm}” saved`,'ok');
      if(state.view==='templates') renderTemplatesPage();
      updateSidebarCounts();
      return;
    }
    if(rec.theirs!==true && typeof newPaperBlock==='function' && newPaperBlock()) return;   /* changing what our template says is new paper (Rule 2 fix P2) */
    const note=document.getElementById('te-note').value.trim();
    const next=saveTemplateVersion(tid, {
      name:nm, folder:teShut?rec.folder:document.getElementById('te-folder').value,
      body, text:body, format:docFormat(format), fields, chars:text.length,
    }, note);
    closeModal();
    toast(`“${nm}” saved as v${templateVersionNo(next)} — contracts already created from it are unchanged`);
    if(state.view==='templates') renderTemplatesPage();
    updateSidebarCounts();
  });
}

/* ---------- version history, with revert ---------- */
function openTemplateVersions(tid){
  const rec=customTemplates().find(x=>x.id===tid);
  if(!rec){ toast(i18t('lib_template_not_found'),'err'); return; }
  const prior=templateVersions(rec);
  const current={ n:templateVersionNo(rec), at:rec.versionAt||rec.at, by:rec.versionBy||rec.by,
    note:rec.versionNote||'Original', name:rec.name, folder:rec.folder,
    body:templateBody(rec), format:templateFormat(rec), fields:rec.fields||[] };
  const all=prior.concat([current]).slice().reverse();
  const canManage=tplCanManage();

  openModal(`<div style="padding:20px 22px">
    <div style="display:flex;align-items:center;gap:var(--s-2);margin-bottom:3px">
      <span style="color:var(--color-accent)">${icon('history','w-4 h-4')}</span>
      <h3 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-page);margin:0">${i18t('lib_versions_of',{name:_tplEsc(rec.name)})}</h3>
    </div>
    <p style="font-size:var(--t-meta);color:var(--color-neutral-600);margin:0 0 var(--s-3);line-height:1.5">${i18t('lib_every_save_kept')} <b>new</b> ${i18t('lib_history_intact')} <b>${i18t('lib_no_contract_changes')}</b>${i18t('lib_copies_wording')}</p>
    <div class="scroll-thin" style="max-height:52vh;overflow-y:auto;display:flex;flex-direction:column;gap:6px">
      ${all.map(v=>`
        <div style="display:flex;align-items:center;gap:9px;border:1px solid ${v.n===current.n?'var(--color-accent-300)':'var(--color-divider)'};background:${v.n===current.n?'var(--color-accent-100)':'var(--color-surface)'};border-radius:var(--radius);padding:var(--s-2) 11px">
          <span style="font-family:var(--font-mono);font-weight:var(--w-strong);font-size:var(--t-meta);color:var(--accent-ink-700);flex:none">v${v.n}</span>
          <span style="min-width:0;flex:1">
            <span style="display:block;font-size:var(--t-meta);color:var(--color-neutral-800);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_tplEsc(v.note||'Saved')}${v.name!==rec.name?` <span style="color:var(--color-neutral-500)">· named “${_tplEsc(v.name)}”</span>`:''}</span>
            <span style="display:block;font-size:var(--t-label);color:var(--color-neutral-500);font-family:var(--font-mono)">${v.by?_tplEsc(v.by)+' · ':''}${v.at?fmtDT(v.at):''} · ${(v.fields||[]).length} blank${(v.fields||[]).length===1?'':'s'} · ${(v.format==='rich'?'formatted':'plain text')}</span>
          </span>
          ${v.n===current.n?`<span class="badge" style="flex:none;background:var(--st-steel-bg);color:var(--st-steel-fg)">current</span>`
            :`<button data-tv-view="${v.n}" class="ui-btn ui-btn-sm" style="flex:none">${i18t('lib_view')}</button>
              ${canManage?`<button data-tv-revert="${v.n}" class="ui-btn ui-btn-sm" style="flex:none"${(rec.theirs!==true && typeof newPaperBlocked==='function' && newPaperBlocked())?` disabled aria-disabled="true" title="${_tplEsc(newPaperBlockLine())}"`:''}>${i18t('lib_revert_to_this')}</button>`:''}`}
        </div>`).join('')}
    </div>
    <div style="display:flex;justify-content:flex-end;gap:var(--s-2);margin-top:14px">
      ${canManage?`<button id="tv-edit" class="ui-btn">${i18t('lib_back_to_editing')}</button>`:''}
      <button id="tv-close" class="ui-btn ui-btn-primary">${i18t('act_close')}</button>
    </div></div>`, {maxWidth:'760px'});

  document.getElementById('tv-close').addEventListener('click',closeModal);
  document.getElementById('tv-edit')?.addEventListener('click',()=>{ openTemplateEditor(tid); });
  document.querySelectorAll('[data-tv-view]').forEach(b=>b.addEventListener('click',()=>{
    const v=all.find(x=>String(x.n)===b.getAttribute('data-tv-view')); if(!v) return;
    openTemplatePreview({ ...v, id:rec.id, name:`${v.name} — v${v.n}`, at:v.at, by:v.by, chars:(v.format==='rich'?richToText(v.body):v.body).length, _readonly:true });
  }));
  document.querySelectorAll('[data-tv-revert]').forEach(b=>b.addEventListener('click',async()=>{
    const v=all.find(x=>String(x.n)===b.getAttribute('data-tv-revert')); if(!v) return;
    /* reverting brings older words back: on OUR paper, new paper — asked before the question, never after (Rule 2 fix P2) */
    if(rec.theirs!==true && typeof newPaperBlock==='function' && newPaperBlock()) return;
    const u=templateUsage(tid);
    /* out of a private stream only by an admin (owner, 30 Nov 2026; New-changes check G6-2): an older version filed in
       another stream brings its wording back, never its stream, for anyone else — the server refuses the move, and the
       whole save with it, so the page kept a move and a revert that never happened */
    const rvShut=(typeof tplStreamMoveShut==='function')?tplStreamMoveShut(rec.folder):'';
    const rvKeep=!!rvShut&&String(v.folder||'')!==String(rec.folder||'');
    if(!await confirmDialog({ title:`Revert “${rec.name}” to v${v.n}?`,
      message:`This copies v${v.n}'s wording, blanks, name and value stream forward as v${templateVersionNo(rec)+1}. Nothing is erased — v${templateVersionNo(rec)} stays in the history.\n\nThe ${u.count?templateUsageLabel(u).replace(/^used by /,''):'contracts'} already created from this template are not affected.${rvKeep?'\n\n'+rvShut:''}`,
      confirmLabel:`Revert to v${v.n}` })) return;
    const text=(v.format==='rich'?richToText(v.body):v.body);
    const next=saveTemplateVersion(tid, { name:v.name, folder:rvKeep?rec.folder:v.folder, body:v.body, text:v.body,
      format:v.format, fields:(v.fields||[]).map(f=>({...f})), chars:text.length }, `Reverted to v${v.n}`);
    closeModal();
    toast(`Reverted to v${v.n} — saved as v${templateVersionNo(next)}`);
    if(state.view==='templates') renderTemplatesPage();
  }));
}

/* ---------- archive and restore (owner, 8 Dec 2026: "Add archive") ----------
   A drafting template is hidden from every picker and kept whole — its wording, blanks and versions — until Restore. Said
   only once the server took it. */
async function tplListArchiveSet(tid, on){
  if(!tplCanManage()){ toast(i18t('lb_viewers_no_edit'),'err'); return false; }
  const t=customTemplates().find(x=>x.id===tid); if(!t) return false;
  const u=currentUser();
  const list=customTemplates().map(x=>{
    if(x.id!==tid) return x;
    const n={ ...x };
    if(on){ n.archived=true; n.archivedAt=nowISO(); n.archivedBy=(u&&u.name)||''; } else { delete n.archived; delete n.archivedAt; delete n.archivedBy; }
    return n;
  });
  const done=await saveCustomTemplates(list);
  if(done===false) return false;
  toast(i18t(on?'lb_tpl_archived_done':'lb_tpl_restored_done',{ name:t.name }),'ok');
  if(state.view==='templates' && typeof renderTemplatesPage==='function') renderTemplatesPage();
  return true;
}
/* ---------- deletion, with the count in front of the decision ---------- */
async function deleteTemplateGuarded(tid){
  if(!tplCanManage()){ toast(i18t('lb_viewers_no_delete'),'err'); return; }
  const t=customTemplates().find(x=>x.id===tid); if(!t) return;
  /* deleting one of OUR templates is new paper's act (Rule 2 fix P2; owner, 8 Dec 2026: "Delete needs permission");
     the other side's paper stays open ("Their paper stays open") */
  if(t.theirs!==true && typeof newPaperBlock==='function' && newPaperBlock()) return;
  const u=templateUsage(tid);
  const vn=templateVersionNo(t);
  /* A TEMPLATE CONTRACTS CAME FROM IS NOT DELETED (owner, 8 Dec 2026: "yes" to "make the list refuse too"): said before
     anything is asked, as the server refuses it (409) — the server is the wall, counting every contract, not only those
     loaded here */
  if(u.count){ toast(i18tn('lb_tpl_in_use',u.count,{ name:t.name }),'warn'); return; }
  const msg = `No contract has been created from this template${u.complete?'':' among those loaded here'}. All ${vn} version${vn===1?'':'s'} of its history are deleted with it.`;
  if(!await confirmDialog({ title:`Delete template “${t.name}”?`, message:msg,
    confirmLabel:'Delete template', danger:true })) return;
  /* said only once the server took it (a bare toast printed nothing; audit-tests/template-delete.test.js found it) */
  const done=await saveCustomTemplates(customTemplates().filter(x=>x.id!==tid),{ deleting:true });
  if(done===false) return;
  toast(i18t('lb_tpl_deleted',{ name:t.name }),'ok');
  renderTemplatesPage(); updateSidebarCounts();
}

/* ---------- "Duplicate & edit" for a built-in ----------
   The twelve built-ins are GENERATORS, not stored text — they are rendered
   from code, so they cannot be edited in place without becoming something
   else. Duplicating one renders it once, converts its fill-in inputs back into
   {{blanks}}, and hands over an ordinary editable template that carries the
   built-in's own field schema. The built-in itself is untouched. */
/* ════ MAKE IT OURS — HaTi'S PAPER BECOMES YOUR OWN (Young asked 18 Sep 2026)
   ═══════════════════════════════════════════════════════════════════════════
   THIS REPLACES duplicateBuiltinTemplate, WHICH WAS WRONG THREE WAYS and had
   no caller anywhere in the product, so twelve drafted agreements sat on the
   list with no way to start from them. Wiring the old one up would have been
   worse than leaving it: it filed the copy under COUNTERPARTY PAPER (labelling
   your own standard as the other side's), it created the settings-blob kind of
   template, which has NO draft state and no publish step — so there was no
   "before it is published" to work in — and it opened the pop-up editor, which
   has no Copilot. The owner's ask was precisely "edit it with Copilot before
   it is published"; the old step could not do any of those three things.

   THE RIGHT ROAD ALREADY EXISTS AND IS PROVEN: it is the one
   `save a contract as a standard` takes — copy the wording into a NEW DRAFT
   COMPANY STANDARD and open the builder, published nowhere. This walks it from
   a built-in instead of from a signed contract.

   NO NEW SERVER ROUTE, and no new permission. POST /api/templates mints the
   template and its v1 draft; PUT …/versions/:vid writes the wording. Both
   already carry `paperMaker`, so who may write new paper is unchanged.

   THE BUILT-IN IS UNTOUCHED. It is rendered through a throwaway contract that
   is never saved, never given an id and never reaches state — the same probe
   the old function used, which was the one part of it that was right. */
function tplBuiltinBlocks(html){
  /* The server stores a block's content as a STRING (it String()s whatever
     arrives), so blocks are plain text — exactly as tplTextBlocks and
     tplRichBlocks do it for save-as-template. Sending an object here would
     store the characters "[object Object]" and look fine until somebody read
     the template. */
  const holder=document.createElement('div');
  holder.innerHTML=html;
  const out=[];
  const walk=el=>{
    for(const node of Array.from(el.children||[])){
      const tag=(node.tagName||'').toLowerCase();
      const text=(node.textContent||'').replace(/\s+/g,' ').trim();
      if(/^h[1-6]$/.test(tag)){ if(text) out.push({ blockType:'heading', content:text }); }
      else if(tag==='p'||tag==='li'||tag==='blockquote'||tag==='pre'){
        if(!text) continue;
        /* A paragraph carrying a blank is a field_group; the builder's own
           reading of what a drafter fills in. */
        out.push({ blockType:/\{\{[^}]+\}\}/.test(text)?'field_group':'fixed_text', content:text });
      }
      else walk(node);
    }
  };
  walk(holder);
  return out;
}
/* The rendered built-in, with its fill-in boxes turned into the blanks they
   stand for. Lifted from the retired function, which got this part right. */
/* A TEMPLATE KEY IS lower_snake_case (the server's TPL_KEY_RE), and HaTi's own
   built-ins name theirs in camelCase — effDate, payDays, inspectDays. The
   server slugs a key it cannot take while the marker in the wording keeps the
   old spelling, so MEASURED on the Raw Material Supply Agreement three of its
   seven blanks came out "unplaced", a contract drawn from the copy printed
   three blanks nobody could fill, and the builder offered the stranded
   markers back as blanks to make. The key is put in the template's own shape
   HERE, on the marker and the field in the same breath (24 Sep 2026). */
const tplBuiltinKey=k=>String(k||'').replace(/([a-z0-9])([A-Z])/g,'$1_$2').toLowerCase()
  .replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').replace(/^([0-9])/,'f$1').slice(0,64)||'field';
function tplBuiltinDraftBody(bid){
  const t=TEMPLATES[bid]; if(!t) return null;
  const fields=templateFields(t).map(f=>({...f, key:tplBuiltinKey(f.key)}));
  const probe=migrateContract({ id:'TPL-PREVIEW', name:t.name, template:bid, counterparty:'',
    value:0, valueType:t.valueType, folder:t.folder, status:'Draft', fields:{} });
  const holder=document.createElement('div');
  holder.innerHTML=docBody(probe);
  holder.querySelectorAll('.seal-in,[data-anchor="sig"]').forEach(el=>el.remove());
  holder.querySelectorAll('input,textarea').forEach(inp=>{
    const raw=inp.getAttribute('data-field')||inp.getAttribute('data-sync')||'';
    const key=raw?tplBuiltinKey(raw):'';
    const known=fields.find(f=>f.key===key);
    const span=document.createElement('span');
    span.textContent = known ? `{{${known.key}}}` : (key?`{{${key}}}`:'_____________');
    if(key && !known) fields.push({ key, label:raw.replace(/([A-Z])/g,' $1').replace(/^./,s=>s.toUpperCase()),
      type:'text', maps:'', required:false, def:'', opts:[] });
    inp.replaceWith(span);
  });
  const html=holder.innerHTML;
  const used=bodyPlaceholders(html);
  return { name:t.name, folder:t.folder, html,
    blocks:tplBuiltinBlocks(html),
    fields:fields.filter(f=>used.includes(f.key)) };
}
/* ---- "MAKE IT OURS" IS A SHORTCUT INTO THE ONE DOOR (decision 1, Young's go
   on "One Door to Standards", 24 Sep 2026) ----
   It opens "From a template you have" on HaTi's own, with THIS template
   already chosen — the same flow the button runs, so the copy it makes is the
   copy every start makes: filed in the template's own value stream, with the
   category its stream states, and opened in the builder with Copilot's list of
   likely blanks. The creation itself lives in the start (nsOpenTemplate). */
/* THE DOOR TO NEW AGREEMENT (owner, 17 Nov 2026): From scratch › From one of our templates, this paper chosen and in view;
   without the new-paper grant, the grant's own refusal (Requests) */
function tplnOursGo(bid){
  if (typeof naNewPaperOk === 'function' && !naNewPaperOk()){ if (typeof window.newPaperBlock === 'function' && window.newPaperBlock()) return; toast(i18t('lb_viewers_no_add'), 'err'); return; }
  return openNewAgreement({ newPaper:true, start:'template', pick:bid });
}
function tplMakeItOurs(bid){
  if(typeof window.newPaperBlock==='function' && window.newPaperBlock()) return;
  if(!tplCanManage()){ toast(i18t('lb_viewers_no_add'),'err'); return; }
  if(!API_MODE()){ toast(i18t('tl_needs_server'),'warn'); return; }
  if(typeof openNewStandard!=='function'){ toast(i18t('tl_edit_failed'),'err'); return; }
  return openNewStandard({ start:'template', tab:'hati', pick:bid });
}

/* ============================================================ BULK CREATION
   Download a CSV with one column per blank, fill it in, upload it. Every row is
   validated BEFORE anything is created — half a batch of employment letters is
   worse than none, because the half-done state is invisible in the register. */
function openBulkCreateModal(t){
  if(!canEdit()){ if(typeof draftWallToast==='function') draftWallToast(); else toast(i18t('lib_viewers_no_create'),'err'); return; }
  const fs=templateFields(t);
  if(!fs.length){ toast(i18t('lb_no_blanks_add_first'),'err'); return; }
  /* THE ONE EDIT POP-UP, THE LEGORA WAY (f1118): two lines — the blank sheet to download, the filled one to bring
     back — what was checked under them, Create drafts the one black button (asleep until every row is valid), Close
     last. The same ids, the same check, nothing created before the press. */
  const E=_tplEsc;
  lgpOpen({ id:'bk-form', title:`Create in bulk — ${t.name||t.kind}`, sub:i18t('lib_bulk_line', { n:TPL_BULK_MAX }),
    html:`<div class="lgp-row"><span class="lgp-k">${E(i18t('bk_row_sheet'))}</span><span class="lgp-v"><button type="button" id="bk-csv" class="ui-btn">${icon('download','w-3.5 h-3.5')} ${i18tn('lib_download_csv',fs.length,{n:fs.length})}</button></span></div>
      <div class="lgp-row"><span class="lgp-k">${E(i18t('bk_row_filled'))}</span><span class="lgp-v"><label class="ui-btn" style="cursor:pointer">${icon('upload','w-3.5 h-3.5')} Upload the filled sheet
        <input id="bk-file" type="file" accept=".csv" style="display:none"/></label></span></div>
      <div id="bk-out" class="lgp-small" role="status"></div>`,
    primary:{ label:i18t('lib_create_drafts'), attr:'id="bk-go" disabled style="opacity:.5"' },
    cancelAttr:'id="bk-cancel"', cancelLabel:i18t('act_close') });

  let ready=null;
  const out=document.getElementById('bk-out');
  const go=document.getElementById('bk-go');
  document.getElementById('bk-cancel').addEventListener('click',closeModal);
  document.getElementById('bk-csv').addEventListener('click',()=>{
    downloadFile(`hati-bulk-${String(t.name||t.kind||'template').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,40)}.csv`, bulkTemplateCsv(t), 'text/csv');
    toast(i18t('lb_sheet_downloaded'));
  });
  document.getElementById('bk-file').addEventListener('change',async e=>{
    const f=e.target.files&&e.target.files[0]; if(!f) return;
    ready=null; go.disabled=true; go.style.opacity='.5';
    out.innerHTML='Checking every row…';
    try{
      const r=parseBulkCsv(t, await f.text());
      if(r.errors.length){
        const byRow={};
        r.errors.forEach(er=>{ (byRow[er.row]=byRow[er.row]||[]).push(er); });
        out.innerHTML=`<div>
          <div style="font-weight:var(--w-strong);color:var(--st-ruby-fg);margin-bottom:5px">${r.errors.length} problem${r.errors.length===1?'':'s'} found — <b>${i18t('lib_nothing_created')}</b>.</div>
          <div class="scroll-thin" style="max-height:160px;overflow-y:auto">
          ${Object.keys(byRow).sort((a,b)=>a-b).map(rn=>`<div style="padding:2px 0;color:var(--st-ruby-fg)">
            ${rn==='0'?`<b>${i18t('lib_sheet')}</b>`:`<b>Row ${rn}</b>`} — ${byRow[rn].map(er=>`${er.cell?`<i>${_tplEsc(er.cell)}</i>: `:''}${_tplEsc(er.msg)}`).join('; ')}</div>`).join('')}
          </div>
          <div style="margin-top:6px;color:var(--color-neutral-700)">${i18t('lib_fix_and_reupload')}</div></div>`;
        return;
      }
      ready=r.rows;
      out.innerHTML=`<div style="color:var(--color-text)">
        <b>${r.rows.length} row${r.rows.length===1?'':'s'} checked, every cell valid.</b> ${i18t('lib_press')} <b>${i18t('lib_create_drafts')}</b> to file them all in one pass.
        <div style="margin-top:5px;color:var(--color-neutral-700);font-size:var(--t-label)">First few: ${r.rows.slice(0,3).map(x=>_tplEsc(x.name)).join(' · ')}${r.rows.length>3?` … and ${r.rows.length-3} more`:''}</div></div>`;
      go.disabled=false; go.style.opacity='1';
    }catch(err){ out.innerHTML=`<span style="color:var(--st-ruby-fg)">${i18t('lib_bad_csv',{err:_tplEsc(err.message)})}</span>`; }
  });
  go.addEventListener('click',()=>{
    if(!ready||!ready.length) return;
    go.disabled=true; go.textContent='Creating…';
    const made=createBulkFromTemplate(t, ready);
    closeModal();
    toast(`${made.length} draft${made.length===1?'':'s'} created from “${t.name||t.kind}”`);
    updateSidebarCounts(); setView('register');
  });
}

/* A template's body, rendered. Rich bodies go through the sanitiser again here
   (defence in depth) and have their {{blanks}} marked so they read as gaps in
   a document rather than as literal braces. */
const _tplSourceLabel = t => {
  const src=String(t.source||'');
  if(src.startsWith('contract:')){ const id=src.slice(9), c=(state.contracts||[]).find(x=>x.id===id);
    return 'From contract '+(window.contractRef&&c?contractRef(c):id); }
  if(src.startsWith('sample:'))   return 'HaTi sample';
  if(src.startsWith('builtin:'))  return 'Copy of HaTi '+src.slice(8);
  if(src.startsWith('upload:'))   return 'Uploaded';
  if(src==='paste')               return 'Pasted';
  return 'Uploaded';
};
function _tplPreviewHtml(tpl){
  const body=templateBody(tpl), fmt=templateFormat(tpl);
  if(window.isRich && isRich(fmt)){
    const labels={}; templateFields(tpl).forEach(f=>{ labels[f.key]=f.label||f.key; });
    return renderDocHtml(markPlaceholders(body, labels), RICH_FORMAT);
  }
  return window.documentTextHtml ? documentTextHtml(body)
    : `<div style="font-size:var(--t-body);line-height:1.65;white-space:pre-wrap">${_tplEsc(body)}</div>`;
}
function openTemplatePreview(tpl){
  openModal(`
    <div style="padding:20px 22px">
      <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:var(--s-1)">
        <h3 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-page);margin:0">${_tplEsc(tpl.name)}</h3>
        <span style="font-size:var(--t-label);color:var(--color-neutral-600)">${FOLDERS[tpl.folder]?.name||''}</span>
      </div>
      <p style="font-size:var(--t-label);color:var(--color-neutral-600);margin:0 0 10px">${tpl.chars?tpl.chars.toLocaleString()+' characters · ':''}added ${tpl.at?fmtDT(tpl.at):''} by ${_tplEsc(tpl.by||'—')}${templateFields(tpl).length?` · <b>${templateFields(tpl).length} blank${templateFields(tpl).length===1?'':'s'}</b>`:' · no blanks yet'}</p>
      ${templateFields(tpl).length?`<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px">${templateFields(tpl).map(f=>`<span style="font-size:var(--t-label);border:1px solid var(--color-divider);background:var(--color-bg);border-radius:var(--radius);padding:2px 7px;color:var(--color-neutral-700)"><b style="font-family:var(--font-mono)">${_tplEsc(f.key)}</b> ${_tplEsc(f.label)}${f.maps?` <span style="color:var(--accent-ink-700)">→ ${_tplEsc(tplMapLabel(f.maps))}</span>`:''}</span>`).join('')}</div>`:''}
      <div class="scroll-thin doc-surface" style="border:1px solid var(--color-divider);border-radius:0;background:var(--color-bg);padding:14px var(--s-4);max-height:55vh;overflow-y:auto">${_tplPreviewHtml(tpl)}</div>
      <div style="display:flex;justify-content:flex-end;gap:var(--s-2);margin-top:14px">
        ${canEdit()?`<button id="tp-blanks" class="ui-btn"${tpl.theirs!==true && typeof newPaperBlocked==='function' && newPaperBlocked()?` disabled aria-disabled="true" title="${_tplEsc(newPaperBlockLine())}"`:''}>${templateFields(tpl).length?'Edit blanks':'Add blanks'}</button>`:''}
        ${canEdit()&&tpl.archived!==true?`<button id="tp-use" class="ui-btn ui-btn-primary">${i18t('lib_use_template')}</button>`:''}
        <button id="tp-close" class="ui-btn">${i18t('act_close')}</button>
      </div>
    </div>`, {maxWidth:'820px'});
  document.getElementById('tp-close').addEventListener('click',closeModal);
  document.getElementById('tp-use')?.addEventListener('click',()=>{ closeModal(); createFromCustomTemplate(tpl.id); });
  document.getElementById('tp-blanks')?.addEventListener('click',()=>{ openBlanksEditor(tpl.id); });
}

/* ============================================================ TEMPLATES PAGE */
/* ============================================================ THE LIBRARY PAGE
   (redesign to the approved comp): a quiet rail on the left — what KIND of
   paper and which value stream — and one dense table on the right that holds
   every template the workspace can draft from. The rail used to end with a
   door to Our standards; that page has its own nav item now.
   A table, not a card wall: past a dozen templates the facts a chooser needs
   (origin, version, how often it is used) read faster as columns, and the
   page stays the same height at 200 templates as at 12. Every verb the old
   card grid offered is still here — Use, Open, bulk creation, blanks,
   versions, delete — the rarer ones behind one … menu per row. */
/* The pile a reader arrives on is what they can USE. 'all' put the whole
   filing cabinet in front of somebody looking for one piece of paper. */
/* THE TAB'S NUMBER IS THE LIST BEHIND IT (round 21 as drawn, check #1,
   19 Oct 2026): "Templates 24" beside "The book 24". The Templates tab counts
   every template and opens on All; Ready is one press away in its rail. */
let _tplPage={ group:'all', stream:null, q:'', showAll:false, kind:'all' };
/* ONE NUMBER, BOTH TABS: how many templates either tab shows before it says
   how many more there are. Written twice, the overview would offer "see all
   12 more" over a list that had already shown eight of them. */
const TPL_PAGE_CAP=8;
/* ---- THE OVERVIEW WALL NO LONGER CAPS ANYTHING (owner-asked 29 Aug 2026) ----
   TPL_OV_MAX and _tplOvFit measured how many of forty-seven TEMPLATE cards fit
   the reader's screen. The wall draws CATEGORY cards now — five libraries and
   one per value stream — a bounded handful that always draws in full, so there
   is nothing to withhold and nothing to measure. Both are STALE, along with
   _tplOvCols and tplOvSlice; flag any mention. TPL_PAGE_CAP above still governs
   the TABLE, which is what it was written for.
   rowsThatFit is untouched. It filled Home's decisions list until that card
   left the page (24 Sep 2026); it stays published for the next list that
   needs it. */
/* The window the overview's "most used" bars measure, and the floor under a
   deviation rate. Three is PRECEDENT_MIN's own reasoning: a rate off one
   contract is not a rate, it is that contract. */
const TPL_RECENT_DAYS=90;
const TPL_DEV_MIN=3;
/* A value stream's own name runs long — "Corporate & Compliance", "Sales &
   Route-to-Market" — and both the rail and the overview's meta line print it
   inside a narrow column. The rail has shortened it this way since it was
   built; the card asks the same function rather than carrying a second copy,
   so the two can never disagree about what a stream is called. */
const tplShortStream=n=>String(n||'').split(' & ')[0].split(' — ')[0];
/* GETTERS: this table is read on every paint, and a plain object built once
   at module load would freeze whatever language the page started in. */
const TPL_GROUP_LABEL={ get all(){ return i18t('lib_grp_all'); }, get company(){ return i18t('lib_grp_company'); },
  get cp(){ return i18t('lib_grp_cp'); }, get builtin(){ return i18t('lib_grp_builtin'); }, get sample(){ return i18t('lib_grp_sample'); } };
function tplPageRows(){
  const rows=[];
  const lib=(typeof tplLibAll==='function')?tplLibAll():{list:[],canManage:false};
  for(const t of lib.list){
    const draft=t.status!=='published';
    /* THE ONE PRESENTING READING (26 Sep 2026): a category the company added
       in Settings is named by tplCategoryName, never looked up in the five
       built-ins alone — or this row printed "Company paper" while the picker
       beside it named the category. */
    const catName=(typeof tplCategoryName==='function'&&t.category)?tplCategoryName(t.category)
      :((typeof TPLLIB_CATEGORIES!=='undefined'&&TPLLIB_CATEGORIES[t.category])||null);
    rows.push({ kind:'company', id:t.id, name:t.name, draft,
      sub:`${catName||'Company paper'}${draft?' · not published':''}`,
      stream:t.folder||null, get origin(){ return i18t('lib_grp_company'); },
      category:catName||null,
      version:t.publishedVersion?('v'+t.publishedVersion):null,
      /* A DATE IS LABELLED WITH WHAT IT IS. The overview prints it beside the
         version, and "12 Aug 2026" on its own is a fact nobody can read —
         published, last used and added are three different claims. */
      used:Number(t.contractsCreated)||0, at:t.lastUsedAt||'', atKind:'used' });
  }
  for(const t of customTemplates()){
    rows.push({ kind:'cp', id:t.id, name:t.name, archived:t.archived===true,
      sub:`${FOLDERS[t.folder]?.name||'—'} · ${_tplSourceLabel(t)}${isRich(templateFormat(t))?' · formatted':''}${t.archived===true?' · '+i18t('lb_tpl_archived_tag'):''}`,
      stream:t.folder, origin:'Counterparty paper', version:'v'+templateVersionNo(t),
      category:tplShortStream(FOLDERS[t.folder]?.name)||null,
      used:templateUsage(t.id).count, at:t.at||'', atKind:'added' });
  }
  const myRole=currentUser()?.role||'viewer';
  for(const t of Object.values(TEMPLATES)){
    if(tplCanManage()&&!templateAllowedForRole(t.id,myRole)) continue;
    rows.push({ kind:'builtin', id:t.id, name:t.name, sub:t.blurb||'', stream:t.folder,
      origin:'HaTi standard', version:t.id, mono:true, category:tplShortStream(FOLDERS[t.folder]?.name)||null,
      used:(typeof builtinUsageCount==='function')?builtinUsageCount(t.id):0, at:'' });
  }
  const already=new Set(customTemplates().filter(t=>t.source&&t.source.startsWith('sample:')).map(t=>t.source.slice(7)));
  HATI_SAMPLES.forEach((s,i)=>rows.push({ kind:'sample', id:'smp'+i, i, name:s.name,
    sub:`${FOLDERS[s.folder]?.name||''} · ${s.file}`, stream:s.folder, origin:'Sample',
    category:tplShortStream(FOLDERS[s.folder]?.name)||null,
    version:null, used:null, imported:already.has(s.file), at:'' }));
  /* Company paper leads (the whole point of publishing it), then the paper
     you brought in, then HaTi's own, then samples — most-used first inside
     each group. */
  const ORD={company:0,cp:1,builtin:2,sample:3};
  rows.sort((a,b)=>(ORD[a.kind]-ORD[b.kind])||((b.used||0)-(a.used||0))||String(a.name).localeCompare(String(b.name)));
  return rows;
}
/* ════ THE RAIL IS WHAT YOU WANT TO DO (Young confirmed 18 Sep 2026) ═══════
   The rail used to be HaTi's own filing cabinet — Company standard,
   Counterparty paper, HaTi standard, Samples — which asks the reader to know
   how this product files things before it will show them anything. The piles
   above it are the questions somebody actually arrives with: what can I use,
   what have we started and not finished, what is going wrong.

   THE ORIGIN ROWS STAY, one group lower. They are a real second question
   ("show me only their paper"), and the overview's own cards narrow by them
   through tplGoBucket — deleting them would break four doors to gain nothing.
   ONE KEY holds either kind, so tplGoBucket is untouched. */
const TPL_PILES=['ready','writing','attention'];
/* Ready = paper you can draft a contract from right now. Writing = your own
   unfinished drafts. A sample is neither until it is imported, at which point
   it IS a counterparty template and answers as one. */
function tplRowPile(r){
  if(!r) return 'all';
  if(r.kind==='company') return r.draft?'writing':'ready';
  if(r.kind==='sample') return 'sample';
  return 'ready';
}
const tplRowWants=r=>!!(r&&_tplAttn[r.kind+':'+r.id]);
/* `over` reads the list as one cut held elsewhere would leave it (the list
   head's counts: a tab's number with every other cut held, a filter's
   choices with the rest held) — the one reading, never a second copy. */
function tplPageFiltered(rows, over){
  const F=over?Object.assign({}, _tplPage, over):_tplPage;
  const q=String(F.q||'').trim().toLowerCase();
  const g=F.group;
  const inGroup=r=>g==='all'||(g==='attention'?tplRowWants(r)
    :TPL_PILES.includes(g)?tplRowPile(r)===g
    :r.kind===g);
  /* `kind` is the wide page's "Where it came from" (SAP benchmark, batch 2),
     a filter of its own beside the piles; the narrow page's rail still
     carries a kind in `group`, which inGroup reads as it always did. */
  const k=F.kind||'all';
  return rows.filter(r=>inGroup(r)
    &&(k==='all'||r.kind===k)
    &&(!F.stream||r.stream===F.stream)
    &&(!q||`${r.name} ${r.sub} ${r.origin}`.toLowerCase().includes(q)));
}
/* Counted ONCE per render in renderTemplatesPage and read by the row builder —
   the Insights panels' own rule, counting is not drawing. A repaint on a search
   keystroke reuses it rather than walking every contract again. */
let _tplAttn={};
function tplPageRowHtml(r){
  const canManage=tplCanManage();
  const RULE='border-bottom:1px solid var(--color-divider)';
  const stripe=r.kind==='company'
    ?(r.draft?'var(--st-amber-dot)':'var(--st-green-dot)')
    :(r.stream?folderColor(r.stream):'var(--color-neutral-300)');
  const version=r.version==null?`<span style="color:var(--color-neutral-400)">—</span>`
    :r.mono?`<span style="font-family:var(--font-mono);font-size:var(--t-label);color:var(--color-neutral-500)">${_tplEsc(r.version)}</span>`
    :`<span style="font-weight:var(--w-title);color:var(--accent-ink-700)">${_tplEsc(r.version)}</span>`;
  /* THE VERBS ARE THE REFERENCE'S .btn.xs (22px, micro, strong) so the row
     holds its 40px. STILL DRAWN AT REST — the reference fades them in on
     hover and the owner ruled against that by name on 19 Sep; the size is
     the artifact's, the visibility is the owner's. */
  /* THE SMALL RUNG, AND THE ROW'S MAIN ACT IN THE ACCENT'S INK RATHER THAN
     ITS FILL (the Compact ladder, 26 Sep 2026): twelve rows each carrying a
     filled button was twelve "main" acts on one screen. */
  const B='class="ui-btn ui-btn-sm tpl-btn-xs"';
  const P='class="ui-btn ui-btn-sm ui-btn-accent tpl-btn-xs"';
  /* ════ EVERY VERB IS VISIBLE AT REST (Young ruled it 19 Sep 2026) ══════════
     *"I do not want to have to hover over a contract in order to see the other
     choices I have as far as buttons."*

     THIS REVERSES 18 SEP'S "TWO VERBS AT REST, THE REST ON DEMAND" and the
     reasoning is kept beside it because it is the half that was wrong. That
     rule quietened the page by making the second and third verbs fade in on
     hover — thirty-seven rows times three buttons is ninety-nine controls —
     and traded away the thing a table is for: **a button you cannot see is a
     button you do not know exists**, and finding out cost a sweep of the mouse
     down the page. The page is quietened the other way instead: the rarer acts
     live behind the dots (see tplRowMoreMenu) and ONE verb per row is filled,
     so the row is scanned by weight rather than by count.

     `.tpl-rest` is STALE — its rule is gone from index.html and nothing here
     emits it.

     EDIT IS ONE PRESS AND ONE WORD. A draft's "Continue editing" and a live
     standard's "Edit" are the same act through the same door (tplLibEdit);
     the only difference is that a live one has its draft minted on the way. */
  let acts='';
  const dots=`<button data-tpl-dots="${_tplEsc(r.kind)}:${_tplEsc(r.id)}" class="ui-btn ui-btn-sm ui-btn-icon tpl-btn-xs" aria-label="${_tplEsc(i18t('lib_more_for',{name:r.name}))}" title="${_tplEsc(i18t('lib_more_for',{name:r.name}))}">${icon('more')}</button>`;
  if(r.kind==='company') acts=r.draft
    ?`<button data-tpllib-edit="${_tplEsc(r.id)}" ${P}>${i18t('lib_continue_editing')}</button>${dots}`
    :`${canManage?`<button data-tpllib-use="${_tplEsc(r.id)}" ${P}>${i18t('lib_use')}</button>`:''}${canManage?`<button data-tpllib-edit="${_tplEsc(r.id)}" ${B}>${i18t('act_edit')}</button>`:''}${dots}`;
  else if(r.kind==='cp') acts=`${canManage&&!r.archived?`<button data-tpl-use="${_tplEsc(r.id)}" ${P}>${i18t('lib_use')}</button>`:''}<button data-tpl-prev="${_tplEsc(r.id)}" ${B}>${i18t('act_open')}</button>${canManage?dots:''}`;
  else if(r.kind==='builtin') acts=`${canManage?`<button data-tpl-builtin="${_tplEsc(r.id)}" ${P}>${i18t('lib_use')}</button>`:''}${canManage?`<button data-tpl-ours="${_tplEsc(r.id)}" ${B}>${i18t('lib_make_ours')}</button>`:''}${canManage?dots:''}`;
  else acts=r.imported
    ?`<span class="badge" style="background:var(--st-green-bg);color:var(--st-green-fg)"><span class="dot" style="background:var(--st-green-dot)"></span>${i18t('lib_imported')}</span>`
    :(canManage?`<button data-sample-imp="${r.i}" ${B}>${i18t('lib_import_as_template')}</button>`:'');
  return `<tr>
    <td style="padding:0 12px 0 14px;height:40px;${RULE}">
      <div style="display:flex;gap:11px;align-items:flex-start">
        ${''/* NO STRIPE beside the name (the artifact's row, 21 Sep 2026): the
               Stream column carries the colour. `stripe` is still computed
               for the draft/company tone and used by nothing here. */}
        <div style="min-width:0">
          <div style="display:flex;align-items:center;gap:var(--s-2);min-width:0">
            <span style="font-size:var(--t-body);font-weight:var(--w-label);color:var(--color-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_tplEsc(r.name)}</span>
            ${r.draft?`<span style="flex:none;font-size:var(--t-figure);font-weight:var(--w-title);padding:1px 7px;border-radius:var(--radius);background:var(--st-amber-bg);color:var(--st-amber-fg)">Draft</span>`:''}
          </div>
          <div style="font-size:var(--t-label);color:var(--color-neutral-500);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px">${_tplEsc(r.sub)}</div>
          ${''/* ---- THE PROBLEM IS PRINTED ON THE THING THAT HAS IT (18 Sep 2026) ----
                It was a name in a panel on the OTHER tab: you read it there,
                then came here and found the row again. The reason is BORROWED
                from tplOverviewData — counted once per render into _tplAttn,
                never recomputed per row — so the two tabs cannot disagree
                about which template is in trouble or why. */}
          ${_tplAttn[r.kind+':'+r.id]?`<div style="font-size:var(--t-label);color:var(--st-ruby-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px">${_tplEsc(_tplAttn[r.kind+':'+r.id])}</div>`:''}
        </div>
      </div></td>
    ${''/* ORIGIN IS A CHIP, AND THE STREAM HAS ITS OWN COLUMN (second pass,
           21 Sep 2026 — the reference frame). The chip's tone is the kind's
           own (LIB_TONE's family: company green, counterparty amber, HaTi
           grey); the stream cell carries the colour bar the name used to. */}
    <td style="padding:0 12px;${RULE};white-space:nowrap"><span class="tpl-origin is-${_tplEsc(r.kind)}">${_tplEsc(r.origin)}</span></td>
    <td style="padding:0 12px;${RULE};font-size:var(--t-meta);font-variant-numeric:tabular-nums">${version}</td>
    <td style="padding:0 12px;${RULE};font-size:var(--t-meta);color:var(--color-neutral-700);white-space:nowrap">${r.stream&&FOLDERS[r.stream]
      ?`<span style="display:inline-flex;align-items:center;gap:6px"><span style="flex:none;width:3px;height:12px;background:${folderColor(r.stream)}"></span>${_tplEsc(tplShortStream(FOLDERS[r.stream].name))}</span>`
      :'<span style="color:var(--color-neutral-400)">—</span>'}</td>
    <td style="padding:0 12px;${RULE};font-family:var(--font-mono);font-size:var(--t-meta);font-weight:var(--w-strong);font-variant-numeric:tabular-nums;color:var(--color-text)">${r.used==null?'—':r.used}</td>
    <td style="padding:0 14px 0 12px;${RULE};white-space:nowrap"><div class="tpl-acts">${acts}</div></td>
  </tr>`;
}
/* ════ A FILTER REPAINTS THE ROWS, NOT THE PAGE (Young ruled it 19 Sep 2026)
   *"When I click across the different options it seems like it is clunky and
   there are delays in navigation."*

   MEASURED on one press of one rail row: the table the reader was looking at
   is **a different node** afterwards, and so are the rail, the counts, the
   search box and the whole OTHER TAB — invisible, behind `hidden`, and rebuilt
   anyway. The work itself is 4–10ms; what it costs is the page: a text
   selection, a focused control and the identity of every row go with it.

   AND A CORRECTION TO THIS NOTE'S FIRST DRAFT, because it claimed more than
   it had measured. It read "scroll 420 before, 0 after — the reader is thrown
   to the top". Driven properly across four presses, before and after, the
   scroll lands on the same number BOTH WAYS: the browser clamps it to
   whatever the new page can hold, and the handler's own `showAll=false`
   (untouched here, it predates this) is what makes the page shorter. One
   configuration happened to clamp to zero and the note generalised from it.
   The rebuild is the real fault and is what this fixes; the clamp is the
   same either way and is not claimed.

   This is THE CONTRACTS PAGE'S OWN RULE, which Templates never got: *a press
   that NAVIGATES may land at the top; a press that FILTERS, PAGES, SORTS or
   TOGGLES may not rebuild what the reader is looking at.*

   THE COUNTS ARE NOT REPAINTED, and that is not an omission. Every rail figure
   is a total over the whole book — `pile.ready` counts every ready template,
   not the filtered ones — so a filter cannot move one. If a rail count ever
   becomes a reading of the FILTERED set, it joins this funnel.

   ONE FUNNEL, so a third filter added later cannot go back to rebuilding. */
function tplPageRefilter(){
  const lit=(sel,attr,val)=>document.querySelectorAll(sel).forEach(b=>
    b.classList.toggle('on',b.getAttribute(attr)===val));
  lit('[data-tpl-group]','data-tpl-group',_tplPage.group);
  lit('[data-tpl-stream]','data-tpl-stream',_tplPage.stream);
  tplPagePaintRows();
}
function tplPagePaintRows(){
  const host=document.getElementById('tpl-rows'); if(!host) return;
  if(typeof host.closest==='function' && host.closest('.tpl-ins')) return tplInsPaint(host);
  const all=tplPageRows();
  const rows=tplPageFiltered(all);
  const searching=!!_tplPage.q.trim()||_tplPage.group!=='all'||!!_tplPage.stream;
  const CAP=TPL_PAGE_CAP;
  const shown=(_tplPage.showAll||searching)?rows:rows.slice(0,CAP);
  const hidden=rows.length-shown.length;
  /* ---- THE HEAD OF A COUNT COLUMN SITS OVER ITS DIGITS (19 Sep 2026) ----
     Version and Used are counts and their cells already state
     `tabular-nums`; the heads did not, so the column read ragged even when
     every number under it was right. `num` is passed by the two count
     columns and by nothing else — a label over words stays a label. */
  const th=(t,num)=>`<th style="font-size:var(--t-micro);font-weight:var(--w-strong);color:var(--color-neutral-500);text-align:left;padding:0 12px;height:34px;border-bottom:1px solid var(--color-divider);white-space:nowrap${num?';font-variant-numeric:tabular-nums':''}">${String(t).split('\u0000')[0]}${String(t).includes('\u0000')&&typeof listGripHtml==='function'?listGripHtml(TPL_WIDE_SEAT,String(t).split('\u0000')[1]):''}</th>`;
  const hiddenKinds=hidden>0?Object.entries(rows.slice(CAP).reduce((m,r)=>{m[r.kind]=(m[r.kind]||0)+1;return m;},{}))
    /* Keyed on the KIND, not on the label's words — comparing the label to
       "Samples" stops being true the moment the label can be translated. */
    .map(([k,n])=>k==='sample'?i18tn('lib_sample_doc',n,{n}):`${n} ${TPL_GROUP_LABEL[k]}`).join(', '):'';
  const count=document.getElementById('tpl-count');
  if(count) count.textContent=i18tn('lib_count',rows.length,{n:rows.length});
  /* THE LIST'S COLUMNS (owner, 28 Oct 2026, listCols): the full table too — the template and Used always stand;
     where the room is short the version steps aside first, then Came from, then the stream; a reader's own
     widths are kept */
  const DEFS=[{ k:'name', t:i18t('lib_col_template') }, { k:'origin', t:i18t('lib_col_origin'), w:150, rank:2 }, { k:'version', t:i18t('lib_col_version'), w:80, num:1, rank:1 },
    { k:'stream', t:i18t('lib_col_stream'), w:150, rank:3 }, { k:'used', t:i18t('lib_col_used'), w:72, num:1 }, { k:'acts', t:'', w:230 }];
  const FIT=typeof listCols==='function'?listCols(TPL_WIDE_SEAT,DEFS,()=>tplPagePaintRows()):{ cols:DEFS };
  const fitK=new Set(FIT.cols.map(c=>c.k)), keep=DEFS.map(d=>fitK.has(d.k));
  const keepTds=html=>keep.every(Boolean)?html:(()=>{ let i=0; return String(html).replace(/<td[\s\S]*?<\/td>/g,m=>keep[i++]===false?'':m); })();
  const tag=c=>typeof listColTag==='function'?listColTag(c):`<col${c.w?` style="width:${c.w}px"`:''}>`;
  host.innerHTML=rows.length?`
    <div class="table-scroll"><table data-list-seat="${_tplEsc(TPL_WIDE_SEAT)}" style="border-collapse:collapse;width:100%;table-layout:fixed"><colgroup>${FIT.cols.map(tag).join('')}</colgroup>
      <tr>${FIT.cols.map(c=>c.k==='acts'?'<th style="border-bottom:1px solid var(--color-divider)"></th>':th(c.t+'\u0000'+c.k,c.num)).join('')}</tr>
      ${shown.map(r=>keepTds(tplPageRowHtml(r))).join('')}
    </table></div>
    ${hidden>0?`<div style="display:flex;align-items:center;padding:11px 14px;font-size:var(--t-meta);color:var(--color-neutral-600)">
      ${i18t('lib_more_kinds',{n:hidden,kinds:hiddenKinds})}<span style="flex:1"></span>
      <button id="tpl-showall" class="ui-link">${i18t('lib_show_all')}${icon('chevR','w-3.5 h-3.5')}</button></div>`:''}`
    :`<div style="padding:28px 14px;text-align:center;font-size:var(--t-meta);color:var(--color-neutral-600)">${i18t('lib_nothing_matches')}</div>`;
  // row verbs (rebound on every paint — the rows are rebuilt wholesale)
  host.querySelectorAll('[data-tpllib-use]').forEach(b=>b.addEventListener('click',()=>tplDraftFrom(b.getAttribute('data-tpllib-use'))));
  host.querySelectorAll('[data-tpllib-open]').forEach(b=>b.addEventListener('click',()=>openTemplateLibDetail(b.getAttribute('data-tpllib-open'))));
  host.querySelectorAll('[data-tpllib-edit]').forEach(b=>b.addEventListener('click',()=>{
    if(typeof tplLibEdit==='function') Promise.resolve(tplLibEdit(b.getAttribute('data-tpllib-edit'))).catch(err => globalThis.hatiQuiet?.('views/library:tplPagePaintRows (1)', err));
    else Promise.resolve(openTemplateLibDetail(b.getAttribute('data-tpllib-edit'))).catch(err => globalThis.hatiQuiet?.('views/library:tplPagePaintRows (2)', err));
  }));
  host.querySelectorAll('[data-tpl-use]').forEach(b=>b.addEventListener('click',()=>createFromCustomTemplate(b.getAttribute('data-tpl-use'))));
  host.querySelectorAll('[data-tpl-prev]').forEach(b=>b.addEventListener('click',()=>{ const t=customTemplates().find(x=>x.id===b.getAttribute('data-tpl-prev')); if(t) openTemplatePreview(t); }));
  host.querySelectorAll('[data-tpl-dots]').forEach(b=>b.addEventListener('click',()=>tplRowMoreMenu(b.getAttribute('data-tpl-dots'))));
  host.querySelectorAll('[data-tpl-ours]').forEach(b=>b.addEventListener('click',()=>tplMakeItOurs(b.getAttribute('data-tpl-ours'))));
  host.querySelectorAll('[data-tpl-builtin]').forEach(b=>b.addEventListener('click',()=>openWizard(b.getAttribute('data-tpl-builtin'))));
  host.querySelectorAll('[data-sample-imp]').forEach(b=>b.addEventListener('click',()=>importHatiSample(Number(b.getAttribute('data-sample-imp')), b)));
  document.getElementById('tpl-showall')?.addEventListener('click',()=>{ _tplPage.showAll=true; tplPagePaintRows(); });
}
/* ════ THE TEMPLATES LIST, THE SAP WAY (SAP benchmark, batch 2 — the
   owner's "go", 9 Oct 2026; the drawing is the target) ════
   Where the inspector fits, the list is a list and a panel: the piles are the
   card's own tabs (Ready to use · Being written · Wants attention · All), the
   rows carry Template, Came from, Code, Value stream and Used, and NO
   buttons — a press selects, and the panel carries the verbs: Draft a
   contract (filled), the kind's second verb, and ⋯ (tplRowMoreMenu, the one
   menu). The panel says what the template ASKS (its questions) and what it
   SAYS (its clauses), read off the template itself — never guessed. Below
   the width line the rail and the table are drawn exactly as before. */
function tplListIns(){ return typeof insFits==='function' && !!insFits() && typeof insPaintPanel==='function'; }
const TPL_PILE_LABEL={ ready:'lib_pile_ready', writing:'lib_pile_writing', attention:'lib_pile_attention', all:'lib_pile_all' };
const _tplReads=new Map();
/* What a template asks and says, read once per template per sitting. */
function tplReadOf(r){
  const key=r.kind+':'+r.id;
  if(_tplReads.has(key)) return _tplReads.get(key);
  let out={ asks:null, says:null, asksN:null };
  try{
    if(r.kind==='builtin'){
      const d=tplBuiltinDraftBody(r.id);
      if(d){ out.asks=d.fields.map(f=>String(f.label||f.key));
        out.says=(typeof clauseSegment==='function'?clauseSegment(d.html):[]).map(c=>c.title).filter(Boolean); }
    } else if(r.kind==='cp'){
      const t=customTemplates().find(x=>x.id===r.id);
      if(t){ out.asks=templateFields(t).map(f=>String(f.label||f.key));
        const body=templateBody(t);
        out.says=(isRich(templateFormat(t))&&typeof clauseSegment==='function')?clauseSegment(body).map(c=>c.title).filter(Boolean):null; }
    } else if(r.kind==='company'){
      const t=(((typeof tplLibAll==='function')?tplLibAll():{list:[]}).list||[]).find(x=>x.id===r.id);
      if(t && t.questionCount!=null) out.asksN=Number(t.questionCount)||0;
    }
  }catch(_){ globalThis.hatiQuiet?.('views/library:tplReadOf', _); /* a template that cannot be read says nothing rather than something wrong */ }
  _tplReads.set(key,out);
  return out;
}
/* ════ OUR PAPER THE LEGORA WAY (the owner's pick, 21 Oct 2026, Part 8:
   "every list page the Legora way") ════
   Where the inspector fits, each tab of the page carries the ONE list head
   (js/views/listhead.js) under the title row: the book a box that narrows
   its index ("Paper first" otherwise as it was, round 21); the Templates list
   the box, its piles as the tab row (All first, as drawn), Came from and
   Value stream only once they are added ("+ Filter") and Columns at the
   row's end; under the list one foot. The page itself — The book ·
   Templates · Our standards, PAPER_TABS — is the switch at the head's right
   (on the box's line, paperLhHtml), as Contracts carries List | Wall. Every reading here is the page's
   own (tplPageRows, tplPageFiltered, tplRowPile, tplRowWants); a press ends
   in the page's own writer and its own repaint. The classic shape below
   INS_MIN_W is drawn exactly as before. */
const TPL_LH_LIST='tpl-list', TPL_LH_BOOK='tpl-book';
/* the full table's own widths (below the panel's mark), kept apart from the list beside the panel */
const TPL_WIDE_SEAT='tpl-list-all';
/* the list's columns after the template's own (which always stands first) */
function tplColDefs(){
  return [{ k:'origin', label:i18t('lib_f_came_from'), w:150 }, { k:'code', label:i18t('lib_col_code'), w:70 },
    { k:'stream', label:i18t('lib_value_stream'), w:140 }, { k:'used', label:i18t('lib_col_used'), w:64, num:true }];
}
/* streams that hold a template, in the company's own order */
function tplStreamsHeld(rows){
  const held=new Set((rows||[]).map(r=>r.stream).filter(Boolean));
  return Object.values(FOLDERS||{}).filter(f=>f&&held.has(f.id));
}
function tplLhReg(ov){
  const KINDS=['company','cp','builtin','sample'];
  const after=()=>{ tplPagePaintRows(); if(typeof lhHeadSync==='function') lhHeadSync(TPL_LH_LIST); if(typeof placeSave==='function') placeSave(); };
  if(typeof LC_PAGES!=='undefined') LC_PAGES[TPL_LH_LIST]={ cols:()=>tplColDefs().map(c=>({ k:c.k, label:c.label })),
    repaint:()=>{ tplPagePaintRows(); if(typeof lhHeadSync==='function') lhHeadSync(TPL_LH_LIST); } };
  lhRegister(TPL_LH_LIST, {
    noun:'templates', boxId:'tpl-search',
    total:()=>tplPageRows().length,
    q:()=>_tplPage.q,
    setQuery:w=>{ _tplPage.q=String(w==null?'':w); _tplPage.showAll=false; tplPagePaintRows(); },
    tabAttr:'data-tpl-group', tabsLabel:i18t('nav_templates'),
    tabNow:()=>(TPL_PILES.includes(_tplPage.group)?_tplPage.group:'all'),
    /* each pile's number is the rows its press shows, the words and the
       chips held (it was a whole-book total, so a chip left a pile's number
       saying more than its list) */
    tabs:()=>{ const rs=tplPageFiltered(tplPageRows(), { group:'all' });
      return ['all', ...TPL_PILES].map(k=>({ k, label:i18t(TPL_PILE_LABEL[k]), keep:k==='all', title:i18t('lib_order_note'),
        n:k==='all'?rs.length:rs.filter(r=>k==='attention'?tplRowWants(r):tplRowPile(r)===k).length })); },
    tab:k=>{ if(k!=='all'&&!TPL_PILES.includes(k)) return; _tplPage.group=k; _tplPage.showAll=false; after(); },
    filters:()=>{ const all=tplPageRows();
      const kindN=k=>tplPageFiltered(all, { kind:k }).length, streamN=s=>tplPageFiltered(all, { stream:s }).length;
      return [
        { k:'kind', label:i18t('lib_f_came_from'), cur:_tplPage.kind||'all', def:'all',
          opts:KINDS.map(k=>[k, TPL_GROUP_LABEL[k], kindN(k)]) },
        { k:'stream', label:i18t('lib_value_stream'), cur:_tplPage.stream||'', def:'',
          opts:tplStreamsHeld(all).map(f=>[f.id, tplShortStream(f.name), streamN(f.id)]) },
      ]; },
    apply:p=>{ if(p&&'kind' in p) _tplPage.kind=KINDS.includes(p.kind)?p.kind:'all';
      if(p&&'stream' in p) _tplPage.stream=p.stream?String(p.stream):null;
      _tplPage.showAll=false; after(); },
  });
  /* the book: the box alone, narrowing the index by name (Paper first) */
  const n=((ov&&ov.cards)||[]).length;
  lhRegister(TPL_LH_BOOK, {
    noun:'book', boxId:'tpl-pf-q', boxAttrs:{ 'data-tpl-pf-q':true },
    total:()=>n,
    q:()=>_tplPf.q,
    setQuery:w=>{ _tplPf.q=String(w==null?'':w); tplBookRepaint(); },
  });
}
function tplInsPaint(host){
  const all=tplPageRows();
  const rows=tplPageFiltered(all);
  /* the card head ("Ready to use (N)" and the order note) went with the
     Legora head: the lit tab says which pile and how many, and the order
     note is every pile tab's hover */
  const dash='<span class="ins-quiet">—</span>';
  const defs=tplColDefs(), byK=Object.fromEntries(defs.map(c=>[c.k,c]));
  const keys=(typeof lcShown==='function')?lcShown(TPL_LH_LIST, defs.map(c=>c.k)):defs.map(c=>c.k);
  const cell={
    origin:r=>`<td><span class="reg-stg ins-pill">${_tplEsc(r.origin)}</span></td>`,
    code:r=>`<td class="tpl-code">${r.mono?_tplEsc(r.version):dash}</td>`,
    stream:r=>`<td>${r.stream&&FOLDERS[r.stream]?_tplEsc(tplShortStream(FOLDERS[r.stream].name)):dash}</td>`,
    used:r=>`<td class="num">${r.used==null?dash:r.used}</td>`,
  };
  /* ROOM TO SPREAD (owner, 28 Oct 2026): where the list has the room, the grey line under the template's
     name (its kind of paper, where it came from, what it is for) is a column of its own, About, and the
     name stands alone (listSpread) */
  const SPREAD=[{ k:'about', label:i18t('lib_col_about'), w:300, spread:1 }];
  /* THE LIST'S COLUMNS (owner, 28 Oct 2026, listCols): Template and Used always stand; where the room is short
     Code steps aside first, then Came from, then Value stream */
  const TPL_RANK={ code:1, origin:2, stream:3 };
  const FIT=typeof listCols==='function'
    ? listCols(TPL_LH_LIST,[{ k:'name' },...SPREAD,...keys.map(k=>Object.assign({},byK[k],{ rank:TPL_RANK[k] }))],()=>tplPagePaintRows())
    : { cols:[{ k:'name' },...keys.map(k=>byK[k])], spread:false };
  const SP=FIT.spread;
  byK.about=SPREAD[0];
  const fitW=Object.fromEntries(FIT.cols.map(c=>[c.k,c]));
  keys.splice(0,keys.length,...FIT.cols.slice(1).map(c=>c.k));
  cell.about=r=>`<td class="tpl-about"${r.sub?` title="${_tplEsc(r.sub)}"`:''}>${r.sub?_tplEsc(r.sub):dash}</td>`;
  const tr=r=>`<tr data-ins-row data-tpl-row="${_tplEsc(r.kind+':'+r.id)}" tabindex="-1">
      <td><span class="ins-c2"><b title="${_tplEsc(r.name)}">${_tplEsc(r.name)}${r.draft?` <span class="tpl-draft-tag">${_tplEsc(i18t('lib_draft_tag'))}</span>`:''}</b>${SP?'':`<span>${_tplEsc(r.sub||'')}</span>`}</span></td>
      ${keys.map(k=>cell[k](r)).join('')}
    </tr>`;
  const tag=c=>typeof listColTag==='function'?listColTag(c):`<col${c&&c.w?` style="width:${c.w}px"`:''}>`;
  const grip=k=>typeof listGripHtml==='function'?listGripHtml(TPL_LH_LIST,k):'';
  host.innerHTML=rows.length?`<table class="ins-lt tpl-lt" data-list-seat="${_tplEsc(TPL_LH_LIST)}"><colgroup>${tag(Object.assign({},FIT.cols[0],{ name:true }))}${keys.map(k=>tag(fitW[k])).join('')}</colgroup>
      <thead><tr><th>${_tplEsc(i18t('lib_col_template'))}${grip('name')}</th>${keys.map(k=>`<th${byK[k].num?' class="num"':''}>${_tplEsc(byK[k].label)}${grip(k)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(tr).join('')}</tbody></table>`
    :`<div class="ins-empty-p">${_tplEsc(i18t('lib_nothing_matches'))}</div>`;
  /* ONE FOOT: every row is drawn, so "1–n of n" and nothing to show more */
  const card=host.closest('.ins-card');
  const foot=card&&card.querySelector('[data-tpl-foot]');
  if(foot&&typeof lhFootHtml==='function'){ const html=lhFootHtml(TPL_LH_LIST, rows.length, rows.length, 0, { cls:'ins-foot' });
    /* in place, so the live region is heard when the count moves (lhFootPut) */
    const cur=foot.querySelector('[data-lh-foot]');
    if(!(cur&&typeof lhFootPut==='function'&&lhFootPut(cur, html))) foot.innerHTML=html; }
  const tb=host.querySelector('tbody');
  const idOf=t=>t.getAttribute('data-tpl-row');
  const byId=new Map(rows.map(r=>[r.kind+':'+r.id,r]));
  const id=insPick('tpl-list', rows.map(r=>r.kind+':'+r.id));
  if(tb) insMarkRow(tb,'[data-ins-row]',idOf,id);
  const paint=k=>{ const r=byId.get(k);
    if(!r){ insPaintPanel({ empty:i18t('lib_panel_none') }); return; }
    insPaintPanel(tplPanelOpts(r)); };
  paint(id);
  if(tb) insListWire(tb,{ rowSel:'[data-ins-row]', idOf,
    onSelect:k=>{ insSelect('tpl-list',k); insMarkRow(tb,'[data-ins-row]',idOf,k); paint(k); },
    onOpen:k=>{ const r=byId.get(k); const a=r&&tplPanelActs(r).acts[0]; if(a&&a.run) a.run(); } });
}
/* THE PANEL'S VERBS ARE THE ROW'S OLD VERBS, through the same functions. */
function tplPanelActs(r){
  const canManage=tplCanManage();
  const acts=[];
  const ref=r.kind+':'+r.id;
  const more={ k:'more', label:'', icon:'more', title:i18t('lib_more_for',{name:r.name}), run:()=>tplRowMoreMenu(ref) };
  if(r.kind==='company'){
    if(r.draft) acts.push({ k:'edit', kind:'accent', label:i18t('lib_continue_editing'), run:()=>tplLibEdit(r.id) });
    else { if(canManage) acts.push({ k:'use', kind:'accent', label:i18t('lib_draft_contract'), run:()=>tplDraftFrom(r.id) });
      if(canManage) acts.push({ k:'edit', label:i18t('act_edit'), run:()=>tplLibEdit(r.id) }); }
    acts.push(more);
  } else if(r.kind==='cp'){
    /* an archived template drafts nothing: its first button is Restore (owner, 8 Dec 2026), never a Draft that only refuses */
    if(canManage && r.archived) acts.push({ k:'restore', kind:'accent', label:i18t('lb_tpl_restore'), run:()=>tplListArchiveSet(r.id,false) });
    else if(canManage) acts.push({ k:'use', kind:'accent', label:i18t('lib_draft_contract'), run:()=>createFromCustomTemplate(r.id) });
    acts.push({ k:'open', label:i18t('act_open'), run:()=>{ const t=customTemplates().find(x=>x.id===r.id); if(t) openTemplatePreview(t); } });
    if(canManage) acts.push(more);
  } else if(r.kind==='builtin'){
    if(canManage) acts.push({ k:'use', kind:'accent', label:i18t('lib_draft_contract'), run:()=>openWizard(r.id) });
    if(canManage) acts.push({ k:'ours', label:i18t('lib_make_ours'), run:()=>tplMakeItOurs(r.id) });
    if(canManage) acts.push(more);
  } else if(!r.imported && canManage){
    acts.push({ k:'import', kind:'accent', label:i18t('lib_import_as_template'), run:()=>importHatiSample(r.i, null) });
  }
  return { acts };
}
function tplPanelOpts(r){
  const { acts }=tplPanelActs(r);
  const stream=r.stream&&FOLDERS[r.stream]?tplShortStream(FOLDERS[r.stream].name):'';
  const eb=[r.mono?`<span class="ins-ref">${_tplEsc(r.version)}</span>`:'', _tplEsc(r.origin), _tplEsc(stream||r.category||'')].filter(Boolean).join(' · ');
  const card=(tplOverviewData().cards||[]).find(c=>c.kind===r.kind&&String(c.id)===String(r.id))||null;
  const rate=card&&card.rate!=null?Math.round(card.rate*100)+'%':'';
  const day=v=>{ try{ return v?new Date(v).toLocaleDateString(langLocale(),{ day:'numeric', month:'short', year:'numeric' }):''; }catch(_){ globalThis.hatiQuiet?.('views/library:day', _); return ''; } };
  const facts=[
    { k:'used', label:i18t('lib_col_used'), v:r.used==null?'':_tplEsc(i18tn('lib_used_n',r.used,{n:r.used})) },
    { k:'last', label:i18t('lib_last_used'), v:r.atKind==='used'?_tplEsc(day(r.at)):'' },
    { k:'changed', label:i18t('lib_bk_changed'), v:rate?_tplEsc(rate):`<span class="ins-quiet">${_tplEsc(i18t('lib_bk_not_checked'))}</span>` },
    { k:'version', label:i18t('lib_col_version'), v:(!r.mono&&r.version)?_tplEsc(r.version):'' },
  ];
  const rd=tplReadOf(r);
  const list=(arr,max)=>{ const shown=arr.slice(0,max); return _tplEsc(shown.join(' · '))+(arr.length>max?` <span class="ins-quiet">${_tplEsc(i18tn('lib_and_more',arr.length-max,{n:arr.length-max}))}</span>`:''); };
  let body=insKvHtml(facts);
  if(rd.asks) body+=insSecHtml(i18t('lib_sec_asks'), rd.asks.length, rd.asks.length?`<p class="ins-p">${list(rd.asks,12)}</p>`:`<p class="ins-note">${_tplEsc(i18t('lib_asks_none'))}</p>`, 'tpl-asks');
  else if(rd.asksN!=null) body+=insSecHtml(i18t('lib_sec_asks'), rd.asksN, `<p class="ins-note">${_tplEsc(i18t('lib_asks_open'))}</p>`, 'tpl-asks');
  if(rd.says&&rd.says.length) body+=insSecHtml(i18t('lib_sec_clauses'), rd.says.length, `<p class="ins-p">${list(rd.says,8)}</p>`, 'tpl-says');
  return { item:{ id:r.kind+':'+r.id },
    head:{ eyebrow:eb, title:r.name, sub:_tplEsc(r.sub||''), acts, moreAria:i18t('reg_more_actions') },
    acts, body };
}

/* The rarer verbs on a counterparty template, one … away: everything the old
   card offered, none of it stealing a column from every row. */
/* ════ ONE MENU, THE SAME ORDER ON EVERY KIND (18 Sep 2026) ════════════════
   Only the other side's paper had a ⋯ before, so the rarer acts existed for
   one kind of template and simply did not for the other three. The menu is
   built once now, and a row is drawn ONLY where it can actually work — a
   built-in has no version history of yours to show — but the order and the
   words never move, so the dots are never a surprise.

   A COMPANY STANDARD'S RARER ACTS LIVE ON ITS OWN PAGE, not in a second copy
   of them here: versions, rename and the shelf are what that page is for, and
   two places to archive a template is how two screens come to disagree. */
function tplRowMoreMenu(ref){
  const cut=String(ref||'').indexOf(':');
  const kind=cut<0?'':String(ref).slice(0,cut), tid=cut<0?String(ref||''):String(ref).slice(cut+1);
  const cp=kind==='cp'?customTemplates().find(x=>x.id===tid):null;
  const lib=kind==='company'?(((typeof tplLibAll==='function')?tplLibAll():{list:[]}).list||[]).find(x=>x.id===tid):null;
  const built=kind==='builtin'?TEMPLATES[tid]:null;
  if(!cp&&!lib&&!built) return;
  const name=(cp&&cp.name)||(lib&&lib.name)||(built&&built.name)||'';
  /* ════ A MENU LOOKS LIKE A MENU (Young ruled it 19 Sep 2026) ═════════════
     *"This pop up does not look like they are buttons or selections it looks
     like a written paper."* MEASURED on the real menu: every row drew
     `border: 0px none` on a transparent ground, 54px tall, in a 490px-wide
     frame — a bold line with a full sentence under it, nine times over. Set
     nine of those in a column and the eye reads PROSE, because nothing about
     them is shaped like a control.

     THREE THINGS CARRY IT NOW and none is new to the product: a SYMBOL from
     the shell's own sprite, ONE short verb, and a count where there is one.
     The sentences are not deleted — they move to `title`, which is where a
     menu's explanation belongs: there when you want it, silent when you do
     not. The destructive row sits under a divider in ruby.

     THE COUNT RIDES THE ROW, NOT THE VERB (`lib_m_versions (4)` was the verb
     and its count welded into one translated string). `<i>` is the count's
     own slot, so a row with none is the same shape as a row with one.

     WIDTH IS PART OF IT: `DLG_W.s` (400) rather than the 490 measured, because
     a menu as wide as a paragraph reads as a paragraph. */
  const sym=n=>`<svg class="tpl-m-i" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  /* a row of new paper an Editor without the grant may not use is grey, its reason as the title (Rule 2 fix P2) */
  const ourPaperShut=!!(cp && cp.theirs!==true && typeof newPaperBlocked==='function' && newPaperBlocked());
  const item=(id,ic,label,sub,n,danger)=>`<button id="${id}" type="button" title="${_tplEsc(sub||'')}"${danger?' style="color:var(--st-ruby-fg)"':''} class="tpl-m-row">
    ${sym(ic)}<b>${label}</b>${n==null?'':`<i>${n}</i>`}</button>`;
  /* a row the reader may not use: grey, pressing nothing, its title the reason (the row itself drawn as every row is) */
  const deadRow=(html,why)=>{
    const h=html.replace(/ title="[^"]*"/,` title="${_tplEsc(why||newPaperBlockLine())}"`).replace(' class="tpl-m-row"',' class="tpl-m-row" disabled aria-disabled="true"');
    return h.includes(' style="') ? h.replace(' style="',' style="opacity:.5;cursor:not-allowed;') : h.replace(' class="tpl-m-row"',' style="opacity:.5;cursor:not-allowed" class="tpl-m-row"');
  };
  const maybeDead=html=>ourPaperShut?deadRow(html):html;
  /* ---- EVERY ROW'S ACT IS NAMED ONCE (19 Sep 2026) ----
     The listeners below used to be the only statement of what a row does, so
     the single-row shortcut further down would have needed a second copy of
     each — and two statements of one act is how they drift. `ACT` names them,
     the wiring presses them, and the shortcut runs the same function. */
  const ACT={
    'tm-vers':   ()=>{ closeModal(); Promise.resolve(openTemplateLibDetail(tid)).catch(err => globalThis.hatiQuiet?.('views/library:tm-vers', err)); },
    'tm-meta':   ()=>{ closeModal(); Promise.resolve(openTemplateLibDetail(tid)).catch(err => globalThis.hatiQuiet?.('views/library:tm-meta', err)); },
    'tm-shelf':  ()=>{ closeModal(); Promise.resolve(openTemplateLibDetail(tid)).catch(err => globalThis.hatiQuiet?.('views/library:tm-shelf', err)); },
    'tm-vers-cp':()=>{ closeModal(); openTemplateVersions(tid); },
    'tm-edit':   ()=>{ closeModal(); openTemplateEditor(tid); },
    'tm-blanks': ()=>{ closeModal(); openBlanksEditor(tid); },
    'tm-bulk':   ()=>{ closeModal(); openBulkCreateModal(cp); },
    'tm-bulk-b': ()=>{ closeModal();
      if(!templateAllowedForRole(built.id,currentUser()?.role||'viewer')){ toast(i18t('lb_not_open_to_role'),'err'); return; }
      openBulkCreateModal(built); },
    'tm-del':    ()=>{ closeModal(); Promise.resolve(deleteTemplateGuarded(tid)).catch(err => globalThis.hatiQuiet?.('views/library:tm-del', err)); },
    'tm-arch':   ()=>{ closeModal(); Promise.resolve(tplListArchiveSet(tid, !(cp&&cp.archived===true))).catch(err => globalThis.hatiQuiet?.('views/library:tm-arch', err)); },
  };
  const rows=[]; const ids=[];
  const push=(id,html)=>{ rows.push(html); ids.push(id); };
  if(lib) push('tm-vers',item('tm-vers','clock',i18t('lib_m_versions'),i18t('lib_m_versions_sub')));
  if(cp) push('tm-vers-cp',item('tm-vers-cp','clock',i18t('lib_m_versions'),i18t('lib_m_versions_sub'),templateVersions(cp).length+1));
  if(cp) push('tm-edit',item('tm-edit','edit',i18t('lib_m_edit'),i18t('lib_m_edit_sub')));
  if(cp) push('tm-blanks',maybeDead(item('tm-blanks','file',templateFields(cp).length?i18t('lib_m_blanks'):i18t('lib_m_blanks_add'),i18t('lib_m_blanks_sub'),templateFields(cp).length||null)));
  if(lib) push('tm-meta',item('tm-meta','edit',i18t('lib_m_rename'),i18t('lib_m_rename_sub')));
  if(cp&&templateFields(cp).length&&cp.archived!==true) push('tm-bulk',item('tm-bulk','grid',i18t('lib_m_bulk'),i18t('lib_m_bulk_sub')));
  if(built) push('tm-bulk-b',item('tm-bulk-b','grid',i18t('lib_m_bulk'),i18t('lib_m_bulk_sub')));
  if(lib) push('tm-shelf',item('tm-shelf','import',i18t('lib_m_shelf'),i18t('lib_m_shelf_sub')));
  const sep=`<div class="tpl-m-sep"></div>`;
  /* a template contracts came from cannot be deleted (owner, 8 Dec 2026): its Delete is grey with the reason, never a live row that only refuses */
  const cpUsed=cp?templateUsage(cp.id).count:0;
  /* ARCHIVE · RESTORE (owner, 8 Dec 2026): the way a used template leaves the pickers, undone by Restore */
  if(cp&&tplCanManage()) push('tm-arch',item('tm-arch',cp.archived===true?'undo':'shelf',cp.archived===true?i18t('lb_tpl_restore'):i18t('lb_tpl_archive'),cp.archived===true?i18t('lb_tpl_restore_sub'):i18t('lb_tpl_archive_sub')));
  if(cp) push('tm-del',cpUsed?deadRow(sep+item('tm-del','bin',i18t('lib_m_delete'),i18t('lib_m_delete_sub'),null,1),i18tn('lb_tpl_in_use',cpUsed,{ name:cp.name })):maybeDead(sep+item('tm-del','bin',i18t('lib_m_delete'),i18t('lib_m_delete_sub'),null,1)));
  const only=(rows.length===1)?ACT[ids[0]]:null;
  /* ════ A POP-UP WITH ONE ROW IN IT IS A BUTTON WEARING A COSTUME ════════
     (Young reported it 19 Sep 2026, off a built-in template's menu.) Every
     other row here is drawn only where it can work — a built-in has no version
     history of yours, no wording of yours to edit, no blanks and nothing to
     delete — so on that kind exactly ONE survives, and the reader pays two
     presses and a dialog to reach a single act.
     So where the menu would offer one thing, it offers it. No dialog, no
     Close, no second click: the row's own handler is run directly. The menu is
     unchanged for every kind that really has a choice to make. */
  if(rows.length===1 && only){ only(); return; }
  /* ════ AND IT WEARS THE HOUSE STYLE (the same report) ═══════════════════
     "Pop ups in the templates page are very bland. Add colouring or lines
     inside them." The heading was a line of text over a list, on a white
     ground, with nothing separating the two — while the send screen, the
     Before-you-sign card and the settings drawers all give a dialog head a
     rule under it and its subject a chip. This page never got that pass.
     NOTHING NEW IS INVENTED: an accent rule under the head (the product's own
     2px accent rule, the register's and the room's), and the template's
     category and value stream as the SAME chips its card on the page behind
     already wears — so the pop-up and the page it came from agree. */
  const t=cp||lib||built||{};
  const fold=(t.folder&&typeof FOLDERS!=='undefined')?FOLDERS[t.folder]:null;
  let catName=''; try{ catName=(typeof tplCategoryName==='function')?tplCategoryName(t.category):''; }catch(_){ globalThis.hatiQuiet?.('views/library:tplRowMoreMenu', _);}
  /* THE STREAM CARRIES ITS OWN COLOUR — FOLDERS' `color` is this product's one
     source of truth for it, the same value the card's edge stripe, the map and
     the reports all read. The category is a filing fact and takes the neutral
     steel tone, because giving it a colour of its own would put two competing
     accents on one line. */
  const chips=(catName?`<span class="tpl-m-chip">${_tplEsc(catName)}</span>`:'')
    +(fold?`<span class="tpl-m-chip is-stream" style="--tpl-m-dot:${fold.color}">${_tplEsc(fold.name)}</span>`:'');
  openModal(`<div style="padding:var(--s-3) var(--s-2) var(--s-2)">
    <div class="tpl-m-head">
      <div class="tpl-m-name">${_tplEsc(name)}</div>
      ${chips?`<div class="tpl-m-chips">${chips}</div>`:''}
    </div>
    <div class="tpl-m-list">${rows.join('')}</div>
    <div style="display:flex;justify-content:flex-end;padding:var(--s-2) 10px 0"><button id="tm-close" class="ui-btn">${i18t('act_close')}</button></div>
  </div>`,{maxWidth:DLG_W.s});
  document.getElementById('tm-close')?.addEventListener('click',closeModal);
  ids.forEach(id=>document.getElementById(id)?.addEventListener('click',ACT[id]));
}
/* ════ ONE BUTTON, ONE QUESTION, THREE STARTS (Young's go on "One Door to
   Standards", 24 Sep 2026) ════
   The five answers of 18 Sep ("Where do the words come from?") are three now,
   and they live in js/views/newstandard.js: from scratch, from a template you
   have (a Word file, a PDF, pasted wording or one of HaTi's — COPIED EXACTLY),
   or from one of our contracts. Every start ends in the same builder with
   Copilot's first move waiting, and none of them asks the name or where it is
   filed — the builder's head shows both, filled in (decision 5).

   The 18 Sep reasoning still holds and is why this is one question: the
   honest thing a person knows at this moment is where the words come from.
   What changed is that four doors copied the words four ways and one of them
   lost every table.

   TWO NAMES STAY, AS PROXIES, so no caller has to learn a new one: the
   head's button (tplNewMenu) and "Make it ours" (tplMakeItOurs) each open the
   one door on the start they always meant. tplConvertDoor, TPL_SOURCES,
   tplPickBuiltin, tplPickContract and tplPickList are GONE — "Convert a
   document" is the start "From a template you have" → Upload a file, and the
   lists they drew are the starts' own now. */
function tplNewMenu(){ return openNewStandard(); }
/* ==================================================== TEMPLATES OVERVIEW ====
   THE PAGE IS TWO TABS (owner-asked 25 Aug 2026, off the demo): "Templates
   overview" is the demo's own card wall, "Templates" is the table this page
   has always been, and the two are asked to work together rather than sit
   side by side.

   THE OVERVIEW IS A SIGNPOST, NOT A SECOND LIBRARY. It answers three
   questions the table cannot — how often is this paper actually used, how
   often does what comes off it end up off-standard, and which templates want
   somebody's attention — and every card, every attention row and the "see
   all" is a DOOR into the table, narrowed to what was pressed. No verb lives
   here that does not live there: Use, Open, blanks, bulk, versions and delete
   are the table's, so there is one place a template is acted on.

   COUNTING IS NOT DRAWING (the Insights panels' own rule): tplOverviewData
   counts and returns plain data, tplOverviewHtml draws that data and computes
   nothing. It counts the SAME population tplPageRows builds, so the two tabs
   can never disagree about what the workspace holds. */

/* Which contracts came from this template. ONE READING PER KIND, each
   borrowed from the function that already owned it — templateUsage for the
   workspace's own paper (company and counterparty alike; both are keyed on
   templateId/templateRef) and builtinUsageRows for HaTi's own. A second
   filter written here is how two screens come to disagree about which
   contracts came from one template. A sample has none until it is imported,
   at which point it IS a counterparty template and answers as one. */
function tplRowContracts(r){
  if(!r) return [];
  if(r.kind==='sample') return [];
  if(r.kind==='builtin') return (typeof builtinUsageRows==='function')?builtinUsageRows(r.id):[];
  return (typeof templateUsage==='function')?templateUsage(r.id).rows:[];
}

/* ---- THE CARDS ARE THE CATEGORIES (owner-asked 29 Aug 2026) ----
   *"The cards should represent the categories in the attached so that you have
   a card for all templates and the respective metrics. You have a card for
   standard contracts, a card for warehousing etc."*

   THIS REVERSES THE MORNING'S FIRST ANSWER IN PLACE. That one read "segmented
   by library" as the template cards GROUPED under library headings; the owner's
   own picture is the table's rail, and what it asks for is a card PER BUCKET —
   one for the whole book, one per library, one per value stream — each carrying
   that bucket's metrics. So the wall stops being a card per template.

   THE BUCKETS ARE THE TABLE'S RAIL, exactly: the five library rows in the rail's
   own order, then every value stream it lists, in its order. A second
   vocabulary here is how the two tabs come to disagree about what a category
   is, and the rail is the thing the owner pointed at.

   A LIBRARY CARD AND THE 'ALL' CARD OVERLAP ON PURPOSE — All templates is the
   sum of the four beneath it, which is what the rail already shows and what a
   reader expects from a row called "All templates".

   THE LABEL IS READ AT DRAW TIME, never stored: TPL_GROUP_LABEL is a getter
   table for exactly this reason, and a stream's name comes off FOLDERS the same
   way, so a language change moves both. */
/* ALL TEMPLATES LAST (the artifact's row, Young 21 Sep 2026: "Templates
   needs to reflect exactly what is in the artifact"). */
const TPL_OV_LIBS=['company','cp','builtin','sample','all'];
/* ONE ROLL-UP, and every bucket is measured the same way. The honesty rules are
   the template card's own, unchanged: the deviation rate's denominator is what
   a playbook has actually READ, and what it has not is stated rather than
   quietly folded in. Summing the rate itself would average an average; summing
   the two COUNTS and dividing once is the same arithmetic the single card does. */
function tplOvRoll(list){
  const cards=list||[];
  const scanned=cards.reduce((n,c)=>n+(c.scanned||0),0);
  const off=cards.reduce((n,c)=>n+(c.off||0),0);
  return { templates:cards.length,
    used:cards.reduce((n,c)=>n+(c.used||0),0),
    scanned, off,
    unscanned:cards.reduce((n,c)=>n+(c.unscanned||0),0),
    rate:scanned?(off/scanned):null };
}
function tplOverviewData(){
  const rows=tplPageRows();
  const cut=Date.now()-TPL_RECENT_DAYS*86400000;
  /* Read through window and inside a try: this page renders in stages that do
     not load reports.js or playbook.js, and a bare cross-module read throws
     rather than falling through. */
  const raisedAt=c=>{ try{ return window.repRaisedAt?repRaisedAt(c):null; }catch(_){ globalThis.hatiQuiet?.('views/library:raisedAt (1)', _); return null; } };
  const devOf=c=>{ try{ return window.deviationSummary?deviationSummary(c):null; }catch(_){ globalThis.hatiQuiet?.('views/library:devOf', _); return null; } };
  const cards=rows.map(r=>{
    const cs=tplRowContracts(r);
    /* A RATE MAY ONLY COUNT PAPER A PLAYBOOK HAS ACTUALLY READ. A contract
       nobody has checked is not an aligned one, and counting it as one
       flatters every template on this page. So the denominator is what was
       CHECKED, and what was not is stated on the card rather than trimmed
       away — the fxMissing rule, on standards instead of money. */
    const scanned=cs.filter(c=>c&&c.playbook);
    const off=scanned.filter(c=>{ const s=devOf(c); return !!(s&&(s.dev+s.miss)>0); });
    const recent=cs.filter(c=>{ const t=raisedAt(c); return t!=null&&t>=cut; }).length;
    return { kind:r.kind, id:r.id, i:r.i, name:r.name, draft:!!r.draft, imported:!!r.imported, archived:r.archived===true,
      stream:r.stream||null, origin:r.origin, category:r.category||null,
      version:r.version||null, mono:!!r.mono, at:r.at||'', atKind:r.atKind||null,
      used:r.used==null?null:r.used,
      scanned:scanned.length, off:off.length, unscanned:cs.length-scanned.length,
      rate:scanned.length?(off.length/scanned.length):null,
      recent };
  });
  /* WHAT WANTS SOMEBODY, WORST FIRST. Three rules and no more: a template
     whose paper keeps coming back off-standard is costing money, a draft is
     work somebody started and nobody can use, and the workspace's own paper
     that nothing has been drafted from was made for a reason nobody acted on.
     A built-in or a sample nobody has used is not a finding — HaTi shipped
     it, nobody in this workspace chose it. */
  const attention=[];
  for(const c of cards){
    if(c.scanned>=TPL_DEV_MIN&&c.rate!=null&&c.rate>=0.5)
      attention.push({ id:c.id, kind:c.kind, name:c.name, rank:0,
        why:i18t('lib_ov_why_deviates',{pct:Math.round(c.rate*100)}) });
    /* ---- A DRAFT IS WORK IN PROGRESS, NOT A FAULT (18 Sep 2026) ----
       This used to raise a row for every unfinished draft, which made the
       alarm list mostly somebody's own unfinished homework — measured on the
       owner's workspace, 19 of 37 templates were "wanting attention" and the
       reason on most of them was simply that nobody had published them yet.
       Drafts have their own pile in the rail now ("Being written"), so this
       list can mean what its name says: something is going wrong.
       `lib_ov_why_draft` stays in both books, inert, for the same reason
       retired sentences always do. */
    else if((c.kind==='company'||c.kind==='cp')&&!c.draft&&!c.archived&&c.used===0)
      attention.push({ id:c.id, kind:c.kind, name:c.name, rank:2, why:i18t('lib_ov_why_unused') });
  }
  attention.sort((a,b)=>a.rank-b.rank||String(a.name).localeCompare(String(b.name)));
  /* THE WALL IS ORDERED BY THE FIGURE ON THE CARD. The table leads with the
     workspace's own paper, which is right for a library; this is a reading of
     ACTIVITY, and a first screen of eight templates nothing has come off is
     not one. Ties keep the table's own order, so the two never shuffle
     against each other without reason. Same population, different question. */
  cards.sort((a,b)=>((b.used||0)-(a.used||0)));
  const mostUsed=cards.filter(c=>c.recent>0)
    .sort((a,b)=>b.recent-a.recent||String(a.name).localeCompare(String(b.name)))
    .slice(0,5);
  const peak=mostUsed.length?mostUsed[0].recent:0;
  /* COUNTING IS NOT DRAWING (the Insights panels' own rule): the roll-up is
     taken here, off the one population, and tplOverviewHtml draws it and works
     nothing out.

     EVERY VALUE STREAM THE WORKSPACE LISTS GETS A CARD, including one holding
     nothing — the rail draws all of them and "have we any warehousing paper?"
     is answered better by a card saying none than by an absence the reader has
     to notice. It says so in its own words, through the same note the single
     card uses.

     THE WORKSPACE'S OWN PUBLISHED PAPER CARRIES NO STREAM (tplPageRows leaves
     it null and gives it a CATEGORY instead), so it lands in no stream card —
     which is exactly how the table's own stream filter behaves, and the two
     agreeing is the property that matters. */
  const bucket=(sec,key,id,tone,own)=>({ sec, key, id, tone, ...tplOvRoll(own) });
  /* A LIBRARY CARD WEARS ITS SHELF'S COLOUR (Young asked it of the artifact,
     20 Sep 2026: "Add color to the top of ... your Library cards in the
     templates tab", and the redesign order builds to that artifact). The
     stream cards have always carried the stream's own colour on the same 3px
     bar; the shelves take the product's own tones — the accent for the
     company's paper, amber for the other side's, steel for HaTi's, the
     Marketing stream's violet for the samples, the page ink for the whole
     shelf — read from tokens where a token exists. Reverses the 29 Aug "none
     on a library card" on the owner's later word. */
  const LIB_TONE={ company:'var(--accent-solid)', cp:'var(--st-amber-dot)', builtin:'var(--st-steel-dot)',
    sample:(typeof FOLDERS==='object'&&FOLDERS&&FOLDERS.mktg&&FOLDERS.mktg.color)||'var(--color-neutral-500)', all:'var(--color-text)' };
  const buckets=[
    ...TPL_OV_LIBS.map(k=>bucket('library', k, k, LIB_TONE[k]||null,
      k==='all' ? cards : cards.filter(c=>c.kind===k))),
    ...(typeof FOLDERS==='object' && FOLDERS ? Object.values(FOLDERS) : [])
      .map(f=>bucket('stream', 'stream:'+f.id, f.id,
        (typeof folderColor==='function')?folderColor(f.id):null,
        cards.filter(c=>c.stream===f.id))),
  ];
  return { cards, buckets, attention, attentionShown:attention.slice(0,5),
    attentionMore:Math.max(0,attention.length-5),
    mostUsed, peak, days:TPL_RECENT_DAYS,
    total:cards.length,
    checked:cards.reduce((n,c)=>n+c.scanned,0),
    unchecked:cards.reduce((n,c)=>n+c.unscanned,0),
    /* In server mode the browser holds a working set; templateUsage already
       answers whether that is the whole book, and a rate measured over half a
       portfolio must say so rather than read as the portfolio's. */
    complete:(typeof templateUsage==='function')?templateUsage('__none__').complete:true };
}

/* ════ HOW THE PAPER IS DOING (Young ruled it 19 Sep 2026) ═════════════
   *"You also have not implemented how the paper is doing tab which was part of
   my request."*

   ── AND IT HAS NO CALLER SINCE 19 SEP 2026 (Young: *"delete the templates
   overview page"*, option (a) of three). The tab went because the book's own
   glance already opens with this card's headline — *Came back changed* — and
   two tabs leading with one number is the fault this product keeps paying
   for. The four readings under that headline went with it, and the one the
   owner was told he was losing by name is *the clause they argue about most*,
   which nothing else in the product says.

   IT IS KEPT WHOLE AND UNREFERENCED, the way tplOverviewHtml beside it is
   kept: every reading deleted outright in this codebase is a reading somebody
   rebuilds from scratch a month later, worse. Two lines put it back — a tab
   button and a section — and `lib_tab_overview` is STALE ON THE FACE but
   live in both books for exactly that. Nothing here reads a route, so an
   unreferenced reading costs nothing but the lines it is written on.

   WHAT WAS THERE WAS A CATALOGUE. The wall counted what the workspace OWNS —
   one card per bucket, "All templates · Used 4 · Deviation rate —" — which
   answers "what have we got", a question the table beside it already answers
   better. It never said whether any of it WORKS.

   THE QUESTION HAS ONE HONEST ANSWER: **when we send our own paper out, how
   much of it comes back changed?** Every figure below is already on the
   record — a contract checked against Our standards records whether it
   followed them — so this READS and never measures: no route, no model, no
   spend, nothing written. COUNTING IS NOT DRAWING: everything is worked out
   here and tplHealthHtml draws it and computes nothing.

   THREE REFUSALS, each deliberate and each the reason a dashboard stays
   trustworthy:

     · **NO SCORE.** Not a rating out of ten, not a letter grade. A number a
       lawyer cannot re-derive from their own contracts is worse than a count
       they can press, and the moment it disagrees with their instinct they
       stop believing the whole page.
     · **NOTHING IS HIDDEN FOR THIN EVIDENCE.** A template with two contracts
       is SHOWN and says it has two, rather than being dropped for failing a
       floor — an absence a reader has to notice is worse than a stated one.
       `TPL_DEV_MIN` still governs what counts as an ALARM (it is the
       attention list's own floor), never what is drawn.
     · **NEVER-CHECKED IS NEVER COUNTED AS CLEAN.** It is its own grey band
       and its own tile. This is `fxMissing`'s rule applied to standards: what
       was left out is counted and SAID. Folding unread paper into the good
       half is how a dashboard starts lying, and it would flatter every
       template on the page. */
const TPL_HEALTH_ROWS = 8;
function tplHealthData(){
  const ov = tplOverviewData();
  /* OUR PAPER IS PAPER WE HAVE SENT. A sample has never left the building and
     a template nothing was drafted from cannot have come back at all, so
     neither is evidence either way — they are not counted, and the templates
     with nothing drafted from them are named in their own count so the
     absence is stated rather than silently dropped. */
  const live = ov.cards.filter(c => c.kind !== 'sample');
  const sent = live.filter(c => (c.used || 0) > 0);
  const idle = live.length - sent.length;
  /* ---- THE LIGHT LIST, ON THIS PAGE (found by driving it, 19 Sep 2026) ----
     `used` is the SERVER's count and `scanned + unscanned` is what this
     browser is actually holding, and in server mode those are different
     numbers: a template can read 38 drafted with none of the 38 loaded. A row
     built off `used` alone then drew an empty track and said "0 drafted, not
     checked", which is a sentence about the working set dressed as a fact
     about the book.

     So a row is only REPORTED ON where something is readable, and the rest
     are counted into `offBook` and SAID rather than dropped — the fxMissing
     rule again. tplOverviewData already carries `complete` for exactly this
     reason; this is the same honesty one level up. */
  const seenOf = c => c.scanned + c.unscanned;
  const readable = sent.filter(c => seenOf(c) > 0);
  const offBook = sent.length - readable.length;
  let checked = 0, changed = 0, unchecked = 0;
  for (const c of readable) { checked += c.scanned; changed += c.off; unchecked += c.unscanned; }
  /* WORST FIRST, AND "WORST" IS THE COUNT, NOT THE RATE. One contract out of
     one is a 100% rate and one argument; nine out of forty is 22% and nine.
     The rate rides each row so a reader can see both. */
  const rows = readable.slice().sort((a, b) =>
    (b.off - a.off) || ((b.rate || 0) - (a.rate || 0)) || String(a.name).localeCompare(String(b.name)));
  const top = rows.filter(r => r.off > 0);
  /* HOW FEW TEMPLATES ACCOUNT FOR HALF THE ARGUMENT. Walked rather than
     assumed: take them worst-first until their share passes half. Zero
     changes means zero templates, not "all of them". */
  let acc = 0, few = 0;
  for (const r of top) { if (acc * 2 >= changed) break; acc += r.off; few++; }
  const clean = readable.filter(c => c.scanned > 0 && c.off === 0);
  /* THE CLAUSE THEY ARGUE ABOUT MOST. A verdict carries its own `category`
     (see the playbook's positions), so this is a tally of what the standards
     check itself already decided — nothing is re-read and no wording is
     looked at. Counted per CONTRACT, so one contract arguing a category twice
     is one argument about it. */
  const byClause = new Map();
  const seenTpl = new Map();
  for (const r of ov.cards) {
    if (r.kind === 'sample') continue;
    let cs = [];
    try { cs = tplRowContracts(r) || []; } catch (_) { globalThis.hatiQuiet?.('views/library:tplHealthData', _); cs = []; }
    for (const c of cs) {
      const vs = c && c.playbook && Array.isArray(c.playbook.verdicts) ? c.playbook.verdicts : null;
      if (!vs) continue;
      const hit = new Set();
      for (const v of vs) {
        if (!v || (v.status !== 'deviation' && v.status !== 'missing')) continue;
        const k = String(v.category || '').trim(); if (!k) continue;
        hit.add(k);
      }
      for (const k of hit) {
        byClause.set(k, (byClause.get(k) || 0) + 1);
        if (!seenTpl.has(k)) seenTpl.set(k, new Set());
        seenTpl.get(k).add(r.kind + ':' + r.id);
      }
    }
  }
  const clauses = [...byClause.entries()]
    .map(([name, n]) => ({ name, n, tpls: (seenTpl.get(name) || new Set()).size }))
    .sort((a, b) => b.n - a.n || String(a.name).localeCompare(String(b.name)))
    .slice(0, TPL_HEALTH_ROWS);
  return {
    checked, changed, unchecked, idle,
    rate: checked ? changed / checked : null,
    few, fewShare: changed ? acc / changed : null,
    clean: clean.length,
    rows: rows.slice(0, TPL_HEALTH_ROWS),
    more: Math.max(0, rows.length - TPL_HEALTH_ROWS),
    clauses,
    sent: sent.length, readable: readable.length, offBook,
    complete: ov.complete !== false,
  };
}

/* Draws what tplHealthData worked out, and works out nothing itself. */
function tplHealthHtml(d){
  const CARD = 'background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius-lg);box-shadow:var(--shadow-sm)';
  const pct = v => v == null ? '—' : Math.round(v * 100) + '%';
  const tile = (tone, fig, figTone, cap, sub) => `<div style="${CARD};padding:13px 15px;border-top:3px solid ${tone}">
    <div style="font-size:26px;font-weight:var(--w-title);letter-spacing:-.02em;line-height:1.1;font-variant-numeric:tabular-nums${figTone ? ';color:' + figTone : ''}">${fig}</div>
    <div style="font-size:var(--t-label);color:var(--color-neutral-600);margin-top:3px">${cap}</div>
    <div style="font-size:var(--t-figure);color:var(--color-neutral-500);margin-top:6px;font-family:var(--font-mono)">${sub}</div></div>`;
  /* THE HEADLINE TAKES ITS INK FROM THE ATTENTION LIST'S OWN THRESHOLD, so a
     ruby figure here and a row in Needs attention can never mean different
     things. Nothing checked at all is not a good score — it is no score, and
     it draws in the plain shade with the reason under it. */
  const headTone = d.rate == null ? 'var(--color-divider)'
    : d.rate >= 0.5 ? 'var(--st-ruby-dot)' : d.rate > 0 ? 'var(--st-amber-dot)' : 'var(--st-green-dot)';
  const headInk = d.rate == null ? null
    : d.rate >= 0.5 ? 'var(--st-ruby-fg)' : d.rate > 0 ? null : 'var(--st-green-fg)';
  const tiles = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:var(--s-3)">
    ${tile(headTone, pct(d.rate), headInk, i18t('lib_h_rate_cap'),
        d.checked ? i18tn('lib_h_rate_sub', d.checked, { n: d.changed, of: d.checked }) : i18t('lib_h_rate_none'))}
    ${tile('var(--st-amber-dot)', d.few, null, i18tn('lib_h_few_cap', d.few, {}),
        d.fewShare == null ? i18t('lib_h_few_none') : i18t('lib_h_few_sub', { pct: Math.round(d.fewShare * 100) }))}
    ${tile('var(--st-green-dot)', d.clean, d.clean ? 'var(--st-green-fg)' : null, i18tn('lib_h_clean_cap', d.clean, {}), i18t('lib_h_clean_sub'))}
    ${tile('var(--color-divider)', d.unchecked, null, i18t('lib_h_unread_cap'), i18t('lib_h_unread_sub'))}
  </div>`;
  /* THE TRACK IS THE ROW'S OWN POPULATION, in three parts that always sum to
     it: came back changed, accepted as written, never checked. A zero part
     draws nothing rather than a hairline nobody can see. */
  const track = r => {
    const total = r.scanned + r.unscanned;
    const w = n => total ? (n / total * 100) : 0;
    const seg = (n, col) => n > 0 ? `<i style="display:block;height:100%;width:${w(n)}%;background:${col}"></i>` : '';
    return `<div style="height:7px;background:var(--color-neutral-200);border-radius:4px;overflow:hidden;display:flex">
      ${seg(r.off, 'var(--st-ruby-dot)')}${seg(r.scanned - r.off, 'var(--st-green-dot)')}${seg(r.unscanned, 'var(--color-neutral-300)')}</div>`;
  };
  const verdict = r => r.scanned === 0
    ? `<span style="color:var(--color-neutral-500)">${i18tn('lib_h_v_unread', r.unscanned, { n: r.unscanned })}</span>`
    : r.off === 0
      ? `<span style="color:var(--st-green-fg)">${i18t('lib_h_v_clean', { n: r.scanned })}</span>`
      : `<span style="color:${r.rate >= 0.5 ? 'var(--st-ruby-fg)' : 'var(--color-text)'};font-weight:${r.rate >= 0.5 ? 'var(--w-strong)' : 'var(--w-body)'}">${i18t('lib_h_v_changed', { n: r.off, of: r.scanned })}</span>`;
  const row = r => `<button data-tpl-ov-card="1" data-tpl-ov-name="${_tplEsc(r.name)}" class="tpl-h-row">
    <span class="tpl-h-nm"><b>${_tplEsc(r.name)}</b><small>${_tplEsc(r.origin)}${r.version ? ' · ' + _tplEsc(r.version) : ''}</small></span>
    <span>${track(r)}</span>
    <span class="tpl-h-v">${verdict(r)}</span></button>`;
  const HEAD = `display:flex;align-items:baseline;gap:var(--s-2);padding:10px 14px;border-bottom:1px solid var(--color-divider)`;
  const arg = d.rows.length ? `<div style="${CARD};overflow:hidden">
    <div style="${HEAD}"><b style="font-size:var(--t-card);font-weight:var(--w-strong)">${i18t('lib_h_where')}</b>
      <span style="margin-left:auto;font-size:var(--t-label);color:var(--color-neutral-500);font-family:var(--font-mono)">${i18t('lib_h_worst_first')}</span></div>
    ${d.rows.map(row).join('')}
    <div style="display:flex;gap:var(--s-4);flex-wrap:wrap;padding:9px 14px;border-top:1px solid var(--color-divider);font-size:var(--t-figure);color:var(--color-neutral-600);font-family:var(--font-mono)">
      <span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;background:var(--st-ruby-dot)"></i>${i18t('lib_h_lg_changed')}</span>
      <span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;background:var(--st-green-dot)"></i>${i18t('lib_h_lg_kept')}</span>
      <span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;background:var(--color-neutral-300)"></i>${i18t('lib_h_lg_unread')}</span>
      ${d.more ? `<span style="margin-left:auto">${i18t('lib_h_more', { n: d.more })}</span>` : ''}
    </div></div>` : `<div style="${CARD};padding:24px 14px;text-align:center;font-size:var(--t-meta);color:var(--color-neutral-600)">${i18t('lib_h_nothing_sent')}</div>`;
  const clauses = d.clauses.length ? `<div style="${CARD};overflow:hidden">
    <div style="${HEAD}"><b style="font-size:var(--t-card);font-weight:var(--w-strong)">${i18t('lib_h_clauses')}</b>
      <span style="margin-left:auto;font-size:var(--t-label);color:var(--color-neutral-500);font-family:var(--font-mono)">${i18t('lib_h_clauses_sub')}</span></div>
    ${d.clauses.map(c => `<div class="tpl-h-row tpl-h-flat">
      <span class="tpl-h-nm"><b>${_tplEsc(c.name)}</b><small>${i18tn('lib_h_cl_tpls', c.tpls, { n: c.tpls })}</small></span>
      <span></span>
      <span class="tpl-h-v"><span style="color:var(--color-text)">${i18tn('lib_h_cl_times', c.n, { n: c.n })}</span></span></div>`).join('')}
  </div>` : '';
  /* TWO ABSENCES, TWO SENTENCES. Nothing drafted from it is a fact about the
     template; nothing of its paper loaded here is a fact about this browser.
     Reading one as the other is how a working set starts reporting as a book. */
  const lines = [
    d.idle ? i18tn('lib_h_idle', d.idle, { n: d.idle }) : '',
    d.offBook ? i18tn('lib_h_offbook', d.offBook, { n: d.offBook }) : '',
  ].filter(Boolean);
  const note = lines.length
    ? `<p style="margin:0;font-size:var(--t-label);color:var(--color-neutral-600)">${lines.join(' ')}</p>` : '';
  return `<div style="display:grid;gap:var(--s-4)">${tiles}${arg}${clauses}${note}</div>`;
}

/* ════ ONE CARD BUILDER, TWO SCREENS (19 Sep 2026) ════════════════════
   These were closures inside tplOverviewHtml. The book (tplBookHtml) draws
   the same buckets in a different arrangement, and a second copy of this
   markup is exactly how two screens come to disagree about what a bucket's
   figures are — THE CLOTHES FOLLOW THE BUILDER. Lifted whole, not rewritten:
   every declaration and every note below is the wall's own. */
const TPL_OV_CARD='background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius-lg,var(--radius));box-shadow:var(--shadow-sm)';
const TPL_OV_HEAD='font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-neutral-600)';
const TPL_OV_LBL='font-size:var(--t-label);font-weight:var(--w-body);color:var(--color-neutral-600);line-height:1.45';
const TPL_OV_FIG='font-size:var(--t-card);font-weight:var(--w-title);font-variant-numeric:tabular-nums;line-height:1.3;margin-top:1px';

/* RUBY IS THE ATTENTION RULE'S OWN THRESHOLD — a red figure on the card and
   a row in Needs attention are the same finding, or the page argues with
   itself. Amber is a rate worth noticing that has not earned the alarm;
   green is the demo's own answer for a low one. */
function tplOvRateInk(c){
  if(c.rate==null) return 'var(--color-neutral-400)';
  if(c.scanned>=TPL_DEV_MIN&&c.rate>=0.5) return 'var(--st-ruby-fg)';
  if(c.rate>=0.25) return 'var(--st-amber-fg)';
  return 'var(--st-green-fg)';
}
function bucketStreamName(b){
  return tplShortStream((typeof FOLDERS==='object'&&FOLDERS&&FOLDERS[b.id]||{}).name)||b.id;
}
function tplOvBucketLabel(b){
  return b.sec==='stream' ? bucketStreamName(b) : (TPL_GROUP_LABEL[b.key]||b.key);
}
/* AND A BUCKET WITH NOTHING IN IT SAYS THAT rather than "nothing has been
   drafted from it", which is a checking gap reported on paper that does not
   exist. */
function tplOvBucketNote(b){
  if(b.templates===0) return i18t('lib_ov_bucket_empty');
  if(b.rate==null) return b.used===0
    ? i18t('lib_ov_bucket_unused') : i18t('lib_ov_bucket_not_checked');
  const first=b.off===0
    ? i18tn('lib_ov_all_clear',b.scanned,{n:b.scanned})
    : i18tn('lib_ov_off_standard',b.scanned,{off:b.off,n:b.scanned});
  return b.unscanned>0?`${first} ${i18tn('lib_ov_unchecked',b.unscanned,{n:b.unscanned})}`:first;
}

/* ---- THE CARD IS A CATEGORY (owner-asked 29 Aug 2026) ----
   The 3px tone bar, the name with its count at the right, a hairline, the two
   figures under quiet labels, the line that qualifies them.

   THE TONE BAR IS THE STREAM'S OWN COLOUR and a library card carries none:
   only the value streams wear a swatch there, which is the owner's own
   picture. A bar that said nothing on five cards would be a mark for a fact
   the section heading already carries.

   THERE IS NO META LINE. The section above the card says whether this is a
   library or a value stream, and the count is on the name's own line, so a
   third line would be one of those facts printed twice. */
/* ---- AND IT IS THE REFERENCE'S CARD SINCE 21 Sep 2026 (Young: "templates
   page does not look like the artifact"): the tone bar is the card's own top
   edge, the name and its mono count share one line, NO HAIRLINE inside, the
   two figures are label-over-mono-figure side by side, the note is micro.
   The classes the tests read (.tpl-ov-card, .tpl-ov-name, .tpl-ov-count,
   .tpl-ov-note) are unchanged; the dress is in index.html under .tpl-tcard.
   A library card with no tone takes the strong rule, as the reference does. */
function tplOvCardHtml(b){
  return `<button class="tpl-ov-card tpl-tcard" data-tpl-ov-bucket="${_tplEsc(b.key)}"
      title="${_tplEsc(i18t('lib_ov_open_in_list'))}" style="border-top-color:${b.tone||'var(--rule-strong)'}">
      <span class="tpl-tcard-h">
        <span class="tpl-ov-name">${_tplEsc(tplOvBucketLabel(b))}</span>
        <span class="tpl-ov-count" title="${_tplEsc(i18tn('lib_ov_head',b.templates,{n:b.templates}))}">${b.templates}</span>
      </span>
      <span class="tpl-tcard-m">
        <span title="${i18t('lib_ov_used_title')}">${i18t('lib_ov_used')}<b>${b.used}</b></span>
        ${''/* A LABEL THAT NEEDS EXPLAINING SAYS SO ON ITS OWN HOVER. */}
        <span title="${i18t('lib_ov_dev_rate_title')}">${i18t('lib_ov_dev_rate')}<b style="color:${tplOvRateInk(b)}">${b.rate==null?'—':Math.round(b.rate*100)+'%'}</b></span>
      </span>
      <span class="tpl-ov-note">${_tplEsc(tplOvBucketNote(b))}</span>
    </button>`;
}
function tplOvAttRowHtml(a){
  return `<button data-tpl-ov-card="${_tplEsc(a.id)}" data-tpl-ov-name="${_tplEsc(a.name)}"
    style="display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--color-divider);background:none;cursor:pointer;font:inherit;color:inherit;padding:var(--s-2) 2px"
    onmouseover="this.style.background='color-mix(in srgb,var(--color-text) 5%,transparent)'" onmouseout="this.style.background='none'">
    <span style="display:block;font-size:var(--t-meta);font-weight:var(--w-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_tplEsc(a.name)}</span>
    <span style="display:block;font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.45">${_tplEsc(a.why)}</span></button>`;
}
function tplOvBarRowHtml(c, peak){
  const w=peak?Math.max(6,Math.round(c.recent/peak*100)):0;
  return `<button data-tpl-ov-card="${_tplEsc(c.id)}" data-tpl-ov-name="${_tplEsc(c.name)}"
      style="display:block;width:100%;text-align:left;border:0;background:none;cursor:pointer;font:inherit;color:inherit;padding:6px 2px">
      <span style="display:flex;align-items:baseline;gap:var(--s-2)">
        <span style="flex:1;min-width:0;font-size:var(--t-meta);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_tplEsc(c.name)}</span>
        <span style="flex:none;font-size:var(--t-meta);font-weight:var(--w-title);font-variant-numeric:tabular-nums">${c.recent}</span>
      </span>
      <span style="display:block;height:6px;margin-top:var(--s-1);background:var(--color-neutral-100)">
        <span style="display:block;height:6px;width:${w}%;background:var(--accent-solid)"></span></span></button>`;
}
/* THE TWO PANELS, built once. The wall stacks them in its right-hand column
   and the book lays them side by side; what they SAY is the same reading. */
/* ONE NAME FOR EACH PANEL, whichever shape draws it — the ids the tests and
   the page's own doors reach for. */
const TPL_OV_IDS = { att: 'tpl-ov-attention', used: 'tpl-ov-mostused' };
function tplOvPanelsHtml(d, o){
  const EMPTY='font-size:var(--t-meta);line-height:1.6;color:var(--color-neutral-600);margin:0';
  /* THE BOOK'S SHAPE (21 Sep 2026, the reference): the two readings are two
     COLUMNS inside the section's one card — micro heads, hairline rows with
     the dot and an Open button, four-pixel bars — and no inner cards. The
     wall's own shape below is untouched (it has no caller). */
  if(o&&o.bare) return `<div class="tpl-ov-panels tpl-wants">
    <div id="${TPL_OV_IDS.att}">
      <div class="tpl-sec-label">${i18t('lib_ov_attention')}</div>
      ${d.attentionShown.length?`<div class="tpl-list">${d.attentionShown.map(a=>`<div class="tpl-li">
        <span class="tpl-dot${a.rank===0?' is-amber':''}"></span>
        <span style="min-width:0"><span class="tpl-li-t">${_tplEsc(a.name)}</span><span class="tpl-li-s">${_tplEsc(a.why)}</span></span>
        <button class="ui-btn ui-btn-sm tpl-btn-xs" data-tpl-ov-card="${_tplEsc(a.id)}" data-tpl-ov-name="${_tplEsc(a.name)}">${i18t('act_open')}</button>
      </div>`).join('')}</div>`:`<p class="tpl-empty">${i18t('lib_ov_attention_none')}</p>`}
      ${d.attentionMore>0?`<p class="tpl-empty" style="margin-top:var(--s-2)">${i18tn('lib_ov_more',d.attentionMore,{n:d.attentionMore})}</p>`:''}
    </div>
    <div id="${TPL_OV_IDS.used}">
      <div class="tpl-sec-label">${i18t('lib_ov_most_used',{n:d.days})}</div>
      ${d.mostUsed.length?d.mostUsed.map(c=>`<button class="tpl-bar" data-tpl-ov-card="${_tplEsc(c.id)}" data-tpl-ov-name="${_tplEsc(c.name)}">
        <span class="tpl-bar-r"><span>${_tplEsc(c.name)}</span><span class="tpl-bar-n">${c.recent}</span></span>
        <span class="tpl-bar-t"><span style="width:${d.peak?Math.max(6,Math.round(c.recent/d.peak*100)):0}%"></span></span>
      </button>`).join(''):`<p class="tpl-empty">${i18t('lib_ov_most_used_none',{n:d.days})}</p>`}
    </div>
  </div>`;
  return `<div class="tpl-ov-panels" style="display:grid;gap:var(--s-3)">
    <section id="${TPL_OV_IDS.att}" style="${TPL_OV_CARD};padding:14px">
      <div style="${TPL_OV_HEAD};margin-bottom:var(--s-2)">${i18t('lib_ov_attention')}</div>
      ${d.attentionShown.length?d.attentionShown.map(tplOvAttRowHtml).join(''):`<p style="${EMPTY}">${i18t('lib_ov_attention_none')}</p>`}
      ${d.attentionMore>0?`<p style="${EMPTY};margin-top:var(--s-2)">${i18tn('lib_ov_more',d.attentionMore,{n:d.attentionMore})}</p>`:''}
    </section>
    <section id="${TPL_OV_IDS.used}" style="${TPL_OV_CARD};padding:14px">
      <div style="${TPL_OV_HEAD};margin-bottom:var(--s-2)">${i18t('lib_ov_most_used',{n:d.days})}</div>
      ${d.mostUsed.length?d.mostUsed.map(c=>tplOvBarRowHtml(c,d.peak)).join(''):`<p style="${EMPTY}">${i18t('lib_ov_most_used_none',{n:d.days})}</p>`}
    </section>
  </div>`;
}

/* ════ THE BOOK — the card wall, in HaTi's own grammar (Young ruled it
   ════ 19 Sep 2026, off "The Template Book" artifact) ═══════════════════
   The overview tab answers *how is the paper doing*. This answers the other
   question the old wall was always really answering — **what have we got** —
   and it answers it in the product's own section grammar rather than as
   eleven cards in one undifferentiated run.

   THE GRAMMAR IS js/section.js AND NOT A SECOND COPY OF IT. CLAUDE.md says
   that grammar is the contract room's first tab and nothing else, and that a
   second screen takes it ONLY on the owner's word. This is that word. What
   comes with it is the whole rule set: name the group, a shut group still
   answers, open what is acted on.

   THREE THINGS FROM THE ARTIFACT WERE NOT BUILT, and each is a question this
   codebase already has an answer to:
     · A BADGE ON EACH LIBRARY CARD saying "Ours" / "Theirs" / "Built in". The
       section above the card already says which library this is and the card
       is already named "Company standard" — the badge is that fact a third
       time, twelve pixels away.
     · A DRAWER ON PRESSING A CARD, showing the figures and then a door onto
       the list. Every figure in it is already ON the card, and the door is
       the card's own. A second door onto an act that has one is the refusal
       this product paid for most often.
     · A META LINE under the name. The 29 Aug note on the card says why there
       is none and it is still true.

   COUNTING IS NOT DRAWING: every figure here is tplOverviewData's, read and
   never recomputed. */
const TPL_BOOK_SECS = ['library', 'stream', 'wants'];
/* ════ THE BOOK, THE SAP WAY (SAP benchmark, batch 2 — the owner's "go",
   9 Oct 2026; the drawing is the target) ════
   The three figures are the PAGE's facts and move into its white head, over
   the tabs. The shelves are a TABLE on one card — Shelf, Templates, Used,
   Came back changed — with a two-way switch Shelves | Value streams; a shelf
   with nothing on it says "none yet". Most used and Needs attention are two
   small cards beside it. This REPLACES the section grammar on this tab (the
   owner's 19 Sep word put it here; the drawing takes it out) — sectionHtml is
   untouched and still the Overview's. Every figure is tplOverviewData's, read
   and never recomputed. */
let _tplBookCut = 'library';
function tplBookRate(d){
  return d.checked ? (d.cards.reduce((n, c) => n + c.off, 0) / d.checked) : null;
}
function tplBookGlanceHtml(d){
  const rate = tplBookRate(d);
  const ink = rate == null ? 'var(--color-neutral-600)'
    : (d.checked >= TPL_DEV_MIN && rate >= 0.5) ? 'var(--st-ruby-fg)'
    : rate >= 0.25 ? 'var(--st-amber-fg)' : 'var(--st-green-fg)';
  const drafted = d.cards.reduce((n, c) => n + (c.used || 0), 0);
  const fig = (label, value, tone, title) => `<div class="tpl-gl"${title ? ` title="${_tplEsc(title)}"` : ''}>
    <p class="tpl-gl-l">${label}</p><p class="tpl-gl-v"${tone ? ` style="color:${tone};font-weight:var(--w-body)"` : ''}>${value}</p></div>`;
  return `<div class="tpl-glance">
    ${fig(i18t('lib_bk_have'), _tplEsc(d.total + ' ' + i18tn('lib_bk_u_tpl', d.total)), null, '')}
    ${fig(i18t('lib_bk_drafted'), _tplEsc(drafted + ' ' + i18t('lib_bk_u_contracts')), null, '')}
    ${fig(i18t('lib_bk_changed'), rate == null ? _tplEsc(i18t('lib_bk_not_checked')) : Math.round(rate * 100) + '%', ink,
       d.checked ? i18t('lib_bk_over', { checked: d.checked, open: d.unchecked }) : i18t('lib_bk_over_none'))}
  </div>`;
}
const TPL_SHELF_SUB = { company:'lib_shelf_sub_company', builtin:'lib_shelf_sub_builtin', sample:'lib_shelf_sub_sample', cp:'lib_shelf_sub_cp' };
/* ---- THE BOOK IS PAPER FIRST (round 21 of the redesign: the owner picked
   "Paper first" by name, 17 Oct 2026; every drawn part built on the owner's
   "build all the gaps", 18 Oct 2026) ----
   An index of every template on its shelf — the chosen one's shelf open, the
   others one line each until pressed — and beside it the chosen template's
   own paper, drawn by the product's ONE document renderer (fillPreviewHtml →
   docBody; a company standard by templateFormDocHtml, the renderer POST
   /contracts uses), under its head (name, version, shelf · stream · used in 12
   months · came back changed · updated) and its verbs (Open in the builder ·
   Draft from it, beside the template's own). On the paper its blanks read as
   blanks, never as boxes, and SMALL MARKS under a clause say where it meets
   one of Our standards and where contracts drawn from it came back changed —
   never wording. Jambo's panel beside the page says the same from the record,
   nothing spent. The choice, the open shelves and the find box are per
   sitting (and kept through a refresh, tplPlace); nothing is written. */
const _tplPf = { pick:null, q:'', open:{}, docs:{}, read:null, chips:[], lq:'', ls:'', quotes:{}, view:'shelves', lf:'', lk:'', shelfPick:'' };
/* true while the page draws the Legora head (Part 8), whose box narrows the
   index: the index then draws no find box of its own (one box, one query) */
let _tplHeadBox = false;
const TPL_PF_SHELVES = ['company', 'builtin', 'sample', 'cp'];
/* the window every figure on the book counts over, said as "in 12 months" */
const TPL_PF_DAYS = 365;
function tplPfKey(c){ return c ? c.kind + ':' + c.id : ''; }
function tplPfGroups(d){
  const q = String(_tplPf.q || '').trim().toLowerCase();
  const cards = (d.cards || []).filter(c => !q || String(c.name || '').toLowerCase().includes(q));
  return TPL_PF_SHELVES.map(k => ({ k, cards: cards.filter(c => c.kind === k) })).filter(g => g.cards.length);
}
function tplPfChosen(d){
  const all = tplPfGroups(d).flatMap(g => g.cards);
  return all.find(c => tplPfKey(c) === _tplPf.pick) || all[0] || null;
}
/* A SHELF IS OPEN where the chosen template sits, where the reader opened it,
   and while a find narrows the index — one line otherwise ("HaTi standard ·
   12"); pressed again it folds. */
function tplPfShelfOpen(k, chosen){
  if (String(_tplPf.q || '').trim()) return true;
  if (_tplPf.open && _tplPf.open[k] != null) return !!_tplPf.open[k];
  return !!(chosen && chosen.kind === k);
}
/* ---- ONE READING PER TEMPLATE: the contracts drafted from it in the last
   TPL_PF_DAYS, how many a playbook has read, how many came back changed, and
   per standard how often — the playbook's own verdicts (deviation or
   missing), the very thing the page's "came back changed" has always counted
   (tplOverviewData, tplHealthData), one contract one vote per standard. ---- */
function tplPfTally(cs, o){
  const opt = o || {};
  const now = opt.now || Date.now(), cut = now - (opt.days || TPL_PF_DAYS) * 864e5;
  const at = typeof opt.raisedAt === 'function' ? opt.raisedAt : (() => null);
  const recent = (cs || []).filter(c => { const t = at(c); return t != null && t >= cut; });
  const byCat = new Map(); const ids = []; let checked = 0;
  for (const c of recent){
    const vs = c && c.playbook && Array.isArray(c.playbook.verdicts) ? c.playbook.verdicts : null;
    if (!vs) continue;
    checked++;
    const hit = new Set();
    for (const v of vs){
      if (!v || (v.status !== 'deviation' && v.status !== 'missing')) continue;
      const k = String(v.category || '').trim(); if (k) hit.add(k);
    }
    if (hit.size) ids.push(c.id);
    for (const k of hit){ const e = byCat.get(k) || { category:k, n:0, ids:[] }; e.n++; e.ids.push(c.id); byCat.set(k, e); }
  }
  return { used:recent.length, usedIds:recent.map(c => c.id), checked, changed:ids.length, ids,
    byCat:[...byCat.values()].sort((a, b) => b.n - a.n || String(a.category).localeCompare(String(b.category))) };
}
function tplPfStats(card){
  if (!card || card.kind === 'sample') return tplPfTally([]);
  let cs = []; try { cs = tplRowContracts({ kind:card.kind, id:card.id }) || []; } catch (_){ globalThis.hatiQuiet?.('views/library:tplPfStats', _); cs = []; }
  const raisedAt = c => { try { return (typeof window !== 'undefined' && window.repRaisedAt) ? repRaisedAt(c) : null; } catch (_){ globalThis.hatiQuiet?.('views/library:raisedAt (2)', _); return null; } };
  return tplPfTally(cs, { raisedAt });
}
/* the template's own record where it has one: the company list's row, theirs */
function tplPfLib(card){
  if (!card || card.kind !== 'company') return null;
  return ((((typeof tplLibAll === 'function') ? tplLibAll() : { list:[] }).list) || []).find(x => String(x.id) === String(card.id)) || null;
}
function tplPfCp(card){
  if (!card || card.kind !== 'cp' || typeof customTemplates !== 'function') return null;
  return customTemplates().find(x => String(x.id) === String(card.id)) || null;
}
/* the version a person names: "v4", a draft "v1 draft"; HaTi's own carry none */
function tplPfVersion(card){
  if (!card || card.mono || card.kind === 'sample') return '';
  const t = tplPfLib(card);
  if (t && t.status !== 'published') return i18t('lib_pf_v_draft', { v:'v' + (t.latestVersion || 1) });
  return card.version || '';
}
/* the stream the template is filed in — a company standard keeps its own
   folder on its record (the list leaves the row's stream empty on purpose) */
function tplPfStream(card){
  const f = (card && card.stream) || ((tplPfLib(card) || {}).folder) || '';
  return f && typeof FOLDERS === 'object' && FOLDERS[f] ? tplShortStream(FOLDERS[f].name) : '';
}
/* WHICH BOOK OF OUR STANDARDS THE PAPER IS READ AGAINST — the builder's own
   key for the workspace's paper (tbPbKey, so the book and the builder agree),
   the contract's own reading for HaTi's (playbookKeyFor on what a contract
   drafted from it would carry). */
function tplPfBookKey(card){
  try {
    if (card && card.kind === 'builtin' && typeof playbookKeyFor === 'function' && typeof TEMPLATES === 'object' && TEMPLATES[card.id]){
      const t = TEMPLATES[card.id];
      return playbookKeyFor({ template:card.id, name:t.name, folder:t.folder, metadata:{} }) || '_default';
    }
    const cat = card && card.kind === 'company' ? (tplPfLib(card) || {}).category : card && card.kind === 'cp' ? (tplPfCp(card) || {}).category : null;
    if (typeof tbPbKey === 'function') return tbPbKey(cat || '');
  } catch (_){ globalThis.hatiQuiet?.('views/library:tplPfBookKey', _);}
  return '_default';
}
/* ---- A BLANK READS AS A BLANK (round 21: "reseller name", amber, under a
   dotted line — never a form box on a template's own paper) ----
   The renderer draws a fill form's read-only boxes; on the book each becomes
   the blank's own words: its label (the template's own, else the box's
   hint), or the answer it starts with. Attribute values arrive escaped. */
function tplPfBlanksHtml(html, labelOf){
  return String(html || '').replace(/<input\b[^>]*>/gi, tag => {
    const a = n => { const m = new RegExp('\\s' + n + '="([^"]*)"', 'i').exec(tag); return m ? m[1] : ''; };
    const key = a('data-field') || a('data-sync');
    const val = a('value');
    const own = typeof labelOf === 'function' ? labelOf(key) : '';
    const label = own ? _tplEsc(own) : (a('placeholder') || _tplEsc(String(key || '').replace(/[_-]+/g, ' ').trim()) || '———');
    const title = val ? i18t('lib_pf_blank_t_v', { v:val }) : i18t('lib_pf_blank_t');
    return `<span class="tpl-pf-blank${val ? ' has-v' : ''}" data-field-key="${_tplEsc(key)}" title="${_tplEsc(title)}">${val || label}</span>`;
  });
}
function tplPfLabels(card){
  const map = {};
  try {
    if (card.kind === 'builtin' && typeof templateFields === 'function' && typeof TEMPLATES === 'object' && TEMPLATES[card.id]) templateFields(TEMPLATES[card.id]).forEach(f => { if (f && f.key) map[f.key] = f.label || ''; });
    if (card.kind === 'cp' && typeof templateFields === 'function'){ const t = tplPfCp(card); if (t) templateFields(t).forEach(f => { if (f && f.key) map[f.key] = f.label || ''; }); }
  } catch (_){ globalThis.hatiQuiet?.('views/library:tplPfLabels', _);}
  map.counterparty = map.counterparty || i18t('ct_counterparty_name');
  map.value = map.value || i18t('lib_pf_blank_value');
  /* a box the template never named reads as its key in words ("effDate" →
     "Eff date"), the way the draft's own questions name it */
  return k => map[k] || String(k || '').replace(/([A-Z])/g, ' $1').replace(/[_-]+/g, ' ').trim().replace(/^./, c => c.toUpperCase());
}
/* A COMPANY STANDARD'S WORDING LIVES ON THE SERVER (the list carries blocks
   for nothing): read once per template per sitting — the live version, else
   the draft — and drawn by templateFormDocHtml, the renderer POST /contracts
   uses. Who updated it last is the version's own record (published by), or,
   for a draft never published, who started it. */
/* the template's own stamp on the list (its last change and newest version):
   a paper read under another stamp is read again, so a publish or an edit in
   the builder is what the book shows on the way back */
function tplPfDocStamp(id){
  const t = ((((typeof tplLibAll === 'function') ? tplLibAll() : { list:[] }).list) || []).find(x => String(x.id) === String(id)) || {};
  return String(t.updatedAt || '') + ':' + String(t.latestVersion || '') + ':' + String(t.status || '');
}
function tplPfDocLoad(id){
  const was = _tplPf.docs[id];
  if (was && (was.html != null || was.busy || was.failed) && was.stamp === tplPfDocStamp(id)) return;
  if (typeof api !== 'function' || typeof templateFormDocHtml !== 'function'){ _tplPf.docs[id] = { failed:true }; return; }
  const stamp = tplPfDocStamp(id);
  _tplPf.docs[id] = { busy:true, stamp };
  return Promise.resolve().then(async () => {
    const d = await api('templates/' + id, 'GET', null, { quiet:true });
    const vs = (d && d.versions) || [];
    const v = vs.find(x => x.status === 'published') || vs.find(x => x.status === 'draft') || null;
    if (!v) return { html:'', meta:null };
    const full = await api(`templates/${id}/versions/${v.id}`, 'GET', null, { quiet:true });
    const html = templateFormDocHtml({ blocks:full.blocks || [], fields:(full.fields || []).map(f => ({
      fieldKey:f.field_key, label:f.label, fieldType:f.field_type, control:f.control, options:f.options, required:f.required })), values:full.values || {} });
    const t = (d && d.template) || {};
    const meta = v.status === 'published' ? { word:'updated', at:v.publishedAt || t.updatedAt, by:v.publishedBy || '' }
      : { word:'started', at:t.createdAt, by:t.createdBy || '' };
    return { html, meta };
  }).then(r => { _tplPf.docs[id] = { html:r.html, meta:r.meta, stamp }; }, () => { _tplPf.docs[id] = { failed:true, stamp }; })
    .then(() => {
      const card = tplPfChosen(tplOverviewData());
      if (card && card.kind === 'company' && String(card.id) === String(id) && document.querySelector('[data-tpl-sec="book"]')) tplBookRepaint();
    });
}
function tplPfPaperHtml(card){
  let html = '';
  if (card.kind === 'company'){
    let doc = _tplPf.docs[card.id];
    if (doc && !doc.busy && doc.stamp !== tplPfDocStamp(card.id)) doc = null;
    if (!doc || doc.busy){ tplPfDocLoad(card.id);
      return `<p class="tpl-empty tpl-pf-none tpl-pf-busy">${typeof busyHtml === 'function' ? busyHtml(i18t('lib_pf_reading')) : _tplEsc(i18t('lib_pf_reading'))}</p>`; }
    html = doc.failed ? '' : (doc.html || '');
    if (!html && !doc.failed) return `<p class="tpl-empty tpl-pf-none">${_tplEsc(i18t('lib_pf_empty'))}</p>`;
  } else {
    try {
      if (card.kind === 'builtin') html = fillPreviewHtml('builtin', { tid: card.id });
      else if (card.kind === 'cp'){ const t = customTemplates().find(x => String(x.id) === String(card.id)); if (t) html = fillPreviewHtml('saved', { t }); }
    } catch (_){ globalThis.hatiQuiet?.('views/library:tplPfPaperHtml', _); html = ''; }
    if (html) html = tplPfBlanksHtml(html, tplPfLabels(card));
  }
  return html ? `<div class="tpl-pf-sheet doc-surface hati-doc">${html}</div>`
    : `<p class="tpl-empty tpl-pf-none">${_tplEsc(i18t(card.kind === 'sample' ? 'lib_pf_sample' : 'lib_pf_no_paper'))}</p>`;
}
/* "used 14 times in 12 months · 5 came back changed · updated 2 Sep by Maria" */
function tplPfFacts(card, st){
  const shelf = tplOvBucketLabel({ key:card.kind, sec:'library' });
  const doc = card.kind === 'company' ? _tplPf.docs[card.id] : null;
  const m = doc && doc.meta;
  let upd = '';
  if (m && m.at){
    let day = ''; try { day = new Date(m.at).toLocaleDateString((typeof langLocale === 'function') ? langLocale() : undefined, { day:'numeric', month:'short' }); } catch (_){ globalThis.hatiQuiet?.('views/library:tplPfFacts', _); day = ''; }
    const who = String(m.by || '').trim().split(/\s+/)[0] || '';
    if (day) upd = i18t(m.word === 'started' ? (who ? 'lib_pf_started_by' : 'lib_pf_started') : (who ? 'lib_pf_updated_by' : 'lib_pf_updated'), { day, who });
  }
  return [shelf, tplPfStream(card),
    card.kind === 'sample' ? '' : i18tn('lib_pf_used12', st.used, { n:st.used }),
    st.changed ? i18tn('lib_pf_came_back', st.changed, { n:st.changed }) : '',
    upd].filter(Boolean).join(' · ');
}
/* ---- THE TEMPLATE'S VERBS (round 21: "Open in the builder" · "Draft from
   it", beside the template's own) ----
   Draft from it opens the ONE New agreement form with this template chosen
   (openNewAgreement, round 4) — the one door every draft goes through; a
   draft standard cannot be chosen there, and says so on the greyed button.
   Open in the builder is the template's own edit (tplLibEdit: a draft version
   when one is live, said in its toast). The rest are tplPanelActs' verbs,
   through the same functions; the rarer ⋯ stays on the list. */
/* ONE DOOR TO DRAFT FROM A COMPANY TEMPLATE (round 21: "Draft from it lands
   on the New agreement form"; check #1, 19 Oct 2026): the list's "Draft a
   contract" and the template's own page open the one form with it chosen,
   as the book's Draft from it does. A stage without the form keeps the
   essentials door. */
function tplDraftFrom(id){
  if (typeof openNewAgreement === 'function') return openNewAgreement({ pick:{ kind:'lib', id } });
  return tplLibNewContract(id);
}
function tplPfVerbs(card){
  const row = { kind:card.kind, id:card.id, i:card.i, name:card.name, draft:card.draft, imported:card.imported, archived:card.archived === true };
  /* "Make it ours" is not pressed here (owner, 17 Nov 2026): a door to New agreement's From scratch takes its place,
     landing on this very paper there (tplnOursGo) */
  let own = []; try { own = (tplPanelActs(row).acts || []).filter(a => !['more', 'use', 'edit', 'ours'].includes(a.k)); } catch (_){ globalThis.hatiQuiet?.('views/library:tplPfVerbs', _); own = []; }
  const out = own.map(a => Object.assign({}, a, { kind:(a.k === 'import' || a.k === 'restore') ? 'accent' : '' }));
  const mayMake = tplCanManage();
  /* ARCHIVE on the page people use (owner, 8 Dec 2026): a live drafting template offers Archive beside Draft from;
     an archived one offers Restore (from tplPanelActs, black) and no Draft that would only refuse */
  if (card.kind === 'cp' && mayMake && card.archived !== true) out.push({ k:'archive', label:i18t('lb_tpl_archive'), run:() => tplListArchiveSet(card.id, true) });
  if (card.kind === 'builtin' && mayMake && typeof openNewAgreement === 'function') out.push({ k:'ours', kind:'link', label:i18t('tpln5_ours_door'), run:() => tplnOursGo(card.id) });
  if (card.kind === 'company' && mayMake) out.push({ k:'builder', label:i18t('lib_pf_open_builder'), run:() => tplLibEdit(card.id) });
  const mayDraft = (typeof canEdit !== 'function') || canEdit();
  const pick = card.kind === 'company' ? 'lib' : card.kind === 'cp' ? 'mine' : card.kind === 'builtin' ? 'tid' : null;
  if (pick && mayDraft && typeof openNewAgreement === 'function' && !(card.kind === 'cp' && card.archived === true)){
    const shut = card.kind === 'company' && card.draft;
    out.push({ k:'draft', kind:'accent', label:i18t('lib_pf_draft_from'), off:shut, why:shut ? i18t('lib_pf_draft_shut') : '',
      run:() => openNewAgreement({ pick:{ kind:pick, id:card.id } }) });
  }
  return out;
}
/* ---- OUR PAPER, AS DRAWN (the new look, round 6) ----
   The chosen paper as a small sheet on the left; on the right one line of what it is (its shelf, how often it
   was used, how many came back changed), STANDARDS — every paper by its use, its last party and month, a press
   chooses — and SHELVES (the list of templates, Our standards), each Open; the foot's New standard is the one
   door to a new standard (#tpl-new's own act). The panel reads the chosen paper's use. */
/* A DAY READ, NEVER "Invalid Date" (owner's picture, 9 Nov 2026): a stored time may be an ISO day, a full stamp, a
   number of milliseconds or words a person typed; what cannot be read as a day is left out, never printed */
function tplnDayOf(v){
  if (v == null || v === '') return null;
  let d = null;
  if (typeof v === 'number' || /^\d{10,}$/.test(String(v))) d = new Date(Number(v));
  else if (/^\d{4}-\d{2}-\d{2}/.test(String(v))) d = new Date(String(v).slice(0, 10) + 'T12:00:00');
  else d = new Date(String(v));
  return d && !isNaN(d.getTime()) ? d : null;
}
function tplnLastOf(card){
  let cs = []; try { cs = tplRowContracts({ kind: card.kind, id: card.id }) || []; } catch (_){ globalThis.hatiQuiet?.('views/library:tplnLastOf (1)', _); cs = []; }
  const dayOf = c => tplnDayOf(c.signedAt) || tplnDayOf(c.createdAt) || tplnDayOf(c.updatedAt);
  const last = cs.map(c => ({ c, d: dayOf(c) })).sort((a, b) => ((b.d ? b.d.getTime() : 0) - (a.d ? a.d.getTime() : 0)))[0];
  if (!last) return { cs, word: '' };
  const d = last.d;
  let mon = ''; try { mon = d ? d.toLocaleDateString((typeof langLocale === 'function') ? langLocale() : undefined, { month: 'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }) : ''; } catch (_){ globalThis.hatiQuiet?.('views/library:tplnLastOf (2)', _); mon = ''; }
  if (/invalid/i.test(mon)) mon = '';
  /* the company's whole name, never its first word read as a person (fix brief, 2 Dec 2026, #16) */
  const who = String(last.c.counterparty || '').trim();
  return { cs, word: [who, mon].filter(Boolean).join(' \u00b7 '), who, mon };
}
/* ---- OUR PAPER: SHELVES, THEN THE LEGORA WAY (owner's pick by prototype, 17 Nov 2026: "I LIKE the shelves landing
   page but the rest is legora"; "there should be a search bar between the papers and the kpi cards"; "make the search
   filter to be above the kpi cards and similar to this" (Contracts); "both pages should have a similar looking filter").
   THREE STEPS ON ONE PAGE, the new look only (tplnOn):
     1 SHELVES (tplnShelvesHtml): the filter line (tplnFilterLineHtml: the box, then Shelves · All on the right, as
       Contracts), four figures — each the list it counts (tplnFigs) — and a coloured shelf per folder (tplnShelfData);
     2 A FOLDER, THE LEGORA WAY (tplnListHtml): the same filter line, one sentence counted from the rows
       (tplnSayHtml), the stream chips, the quoted rows (tplnRowHtml) — grouped by folder under All; a row press
       CHOOSES (Jambo's panel shows it), a second press OPENS its paper;
     3 THE PAPER (tplnPaperHtml): the sheet as before, beside it the facts and the paper's own verbs.
   The head says where you are and carries the way back one step (tplnHeadHtml; Esc too); Our standards is a link to
   its own page. Nothing is read with AI; every door is one that already exists (tplPfVerbs, regShowOnly). ---- */
function tplnOn(){ return typeof window.newLookOn === 'function' && newLookOn() && tplListIns(); }
function tplnView(){ return _tplPf.view === 'list' || _tplPf.view === 'paper' ? _tplPf.view : 'shelves'; }
function tplnPicked(rows){ return (rows || []).find(x => tplPfKey(x.c) === _tplPf.pick) || null; }
function tplnFolderName(fid){ return fid && typeof FOLDERS === 'object' && FOLDERS[fid] ? FOLDERS[fid].name : i18t('tpln5_no_folder'); }
function tplnShelfData(rows){
  const m = new Map();
  for (const x of rows){ const f = tplnFid(x.c); const e = m.get(f) || { fid:f, name:tplnFolderName(f), rows:[], uses:0 }; e.rows.push(x); e.uses += x.last.cs.length; m.set(f, e); }
  return [...m.values()].sort((a, b) => b.uses - a.uses || b.rows.length - a.rows.length || String(a.name).localeCompare(String(b.name)));
}
/* the four figures, each counted off the rows it opens: templates and ready ones on the list, what was drafted and
   what came back changed on Contracts (the tally's own ids) */
function tplnFigs(rows){
  const usedIds = [], chIds = [];
  rows.forEach(x => { (x.st.usedIds || []).forEach(id => usedIds.push(id)); (x.st.ids || []).forEach(id => chIds.push(id)); });
  return { n:rows.length, ready:rows.filter(x => !x.c.draft).length, used:[...new Set(usedIds)], changed:[...new Set(chIds)] };
}
/* P-34, OUR PAPER THE LEGORA + STRIPE WAY (owner's pick 20 Nov 2026: "L+S and park it"). The head carries the title and
   the way back; under it ONE ask box (it narrows the papers, as the old box did) and chips: Shelves · All with their
   counts, + Shelf, + Kind (on a shelf: the shelves as chips, the chosen one set). NO figure cards and NO facts line:
   the three numbers (templates · drafted · came back changed) are said ONCE, in the panel. Each shelf keeps its own soft
   colour (listStreamTone) for its dot, badge and bars. */
function tplnTone(fid){ return typeof listStreamTone === 'function' && fid ? listStreamTone(fid) : 'gray'; }
function tplnKindOf(c){ return c && c.kind ? c.kind : ''; }
function tplnKindName(k){ return tplOvBucketLabel({ key:k, sec:'library' }); }
function tplnShort(fid){ const n = tplnFolderName(fid); return (typeof tplShortStream === 'function' && fid ? tplShortStream(n) : '') || n; }
/* A BADGE NEVER CLIPS MID-WORD (RE-POINTED 22 Nov 2026, batch 7 review): its words in their own run, ending in "…" when
   its column is narrower than the word, the whole word in its title */
function tplnShelfBadge(fid, name){ const t = tplnTone(fid); return `<span class="tpln6-badge" style="background:var(--st-${t}-bg);color:var(--st-${t}-fg)" title="${_tplEsc(tplnFolderName(fid))}"><span class="tpln6-bw">${_tplEsc(name || tplnShort(fid))}</span></span>`; }
function tplnKindBadge(k){ const w = tplnKindName(k); return `<span class="tpln6-badge is-kind" title="${_tplEsc(w)}"><span class="tpln6-bw">${_tplEsc(w)}</span></span>`; }
function tplnFilterLineHtml(rows, shelves){
  const v = tplnView(), allOn = v === 'list' && !_tplPf.ls;
  const chip = (attr, on, w, n, cls) => `<button type="button" class="apn-tab is-chip${on ? ' is-on' : ''}${cls || ''}" ${attr} aria-pressed="${on ? 'true' : 'false'}">${_tplEsc(w)}${n != null ? ` <span>${n}</span>` : ''}</button>`;
  const kinds = [...new Set(rows.map(x => tplnKindOf(x.c)).filter(Boolean))];
  const menu = (open, label, items) => `<span class="apn-rule-w"><button type="button" class="apn-chip is-add" ${open} aria-expanded="false">+ ${_tplEsc(label)}</button><span class="apn-rule-menu" hidden>${items}</span></span>`;
  let chips;
  if (v === 'list' && _tplPf.ls){
    /* on a shelf: the shelves as chips, the chosen one set */
    chips = shelves.map(sh => `<button type="button" class="apn-tab is-chip is-shelf${sh.fid === _tplPf.ls ? ' is-on is-narrow' : ''}" data-tpln-shelfchip="${_tplEsc(sh.fid)}" aria-pressed="${sh.fid === _tplPf.ls ? 'true' : 'false'}" title="${_tplEsc(sh.name)}" style="--sd:var(--st-${tplnTone(sh.fid)}-dot)"><i aria-hidden="true"></i>${_tplEsc(tplnShort(sh.fid))} <span>${sh.rows.length}</span></button>`).join('');
  } else {
    chips = chip('data-tpln-view="shelves"', v === 'shelves', i18t('tpln5_shelves'), shelves.length) + chip('data-tpln-view="list"', allOn, i18t('tpln5_all'), rows.length)
      + (shelves.length > 1 ? menu('data-tpln-menu', i18t('tpln6_shelf'), shelves.map(sh => `<button type="button" data-tpln-shelfchip="${_tplEsc(sh.fid)}">${_tplEsc(sh.name)}</button>`).join('')) : '');
  }
  const kOn = _tplPf.lk ? `<button type="button" class="apn-chip is-set" data-tpln-kind="">${_tplEsc(tplnKindName(_tplPf.lk))} <span aria-hidden="true">×</span></button>`
    : kinds.length && (v !== 'list' || !_tplPf.ls) ? menu('data-tpln-menu', i18t('tpln6_kind'), kinds.map(k => `<button type="button" data-tpln-kind="${_tplEsc(k)}">${_tplEsc(tplnKindName(k))}</button>`).join('')) : '';
  return `<label class="apn-ask tpln6-ask is-filter">${typeof icon === 'function' ? icon('search', 'w-3.5 h-3.5') : ''}<input type="search" data-tpln-q value="${_tplEsc(_tplPf.lq)}" placeholder="${_tplEsc(i18t('lh_filter_ph'))}" aria-label="${_tplEsc(i18t('lh_filter_ph'))}" autocomplete="off"></label>
    <div class="apn-bar tpln6-bar">${chips}${kOn}</div>`;
}
/* SHELVES: calm cards — a dot in the shelf's own colour, the name (never cut where it fits), "N papers · N drafted", at
   most TPLN_FC_SHOWN papers (the ones used most) each with a small used-bar in the shelf's colour, the most used paper's
   opening words in the paper's type; a shelf with more says "· the 3 used most" and ends in "N more papers ›" (it opens
   the shelf's list). A press CHOOSES the shelf (outlined in ink, the panel speaks for it); its Open opens it. */
function tplnShelfNow(shelves){ return shelves.find(y => y.fid === _tplPf.shelfPick) || shelves[0] || null; }
function tplnShelvesHtml(rows){
  const shelves = tplnShelfData(rows), on = tplnShelfNow(shelves);
  /* the used-bars are measured against the paper used most on any shelf, so two shelves' bars compare */
  const gmax = Math.max(1, ...rows.map(x => x.last.cs.length));
  const card = sh => { const tone = tplnTone(sh.fid);
    const top = sh.rows.slice().sort((a, b) => b.last.cs.length - a.last.cs.length).slice(0, TPLN_FC_SHOWN);
    const more = sh.rows.length - top.length;
    /* the opening words of the most used paper, only where it has been used (as drawn: a shelf nobody drafts from is not quoted) */
    const q = top[0] && top[0].last.cs.length ? tplnQuote(top[0].c) : '';
    const paper = x => { const u = x.last.cs.length;
      return `<button type="button" class="tpln6-fp" data-tpln-open="${_tplEsc(tplPfKey(x.c))}" title="${_tplEsc(x.c.name)}"><span>${_tplEsc(x.c.name)}</span><i style="--p:${u ? Math.max(8, Math.round(u / gmax * 100)) : 0}%" aria-hidden="true"></i><em>${u}</em></button>`; };
    const line = i18tn('tpln5_papers', sh.rows.length, { n:sh.rows.length }) + ' · ' + i18tn('tpln6_drafted', sh.uses, { n:sh.uses }) + (more > 0 ? ' · ' + i18t('tpln6_top3', { n:TPLN_FC_SHOWN }) : '');
    return `<div class="tpln6-fc${on && on.fid === sh.fid ? ' is-on' : ''}" role="button" tabindex="0" data-tpln-pickshelf="${_tplEsc(sh.fid)}" style="--sd:var(--st-${tone}-dot)">
      <span class="tpln6-fch"><i aria-hidden="true"></i><b>${_tplEsc(sh.name)}</b></span>
      <small class="tpln6-fcs">${_tplEsc(line)}</small>
      <span class="tpln6-fcl">${top.map(paper).join('')}</span>
      ${more > 0 ? `<button type="button" class="tpln6-more" data-tpln-shelf="${_tplEsc(sh.fid)}">${_tplEsc(i18tn('tpln6_more_papers', more, { n:more }))} ›</button>` : ''}
      ${q ? `<q class="tpln6-fq">${_tplEsc(q)}</q>` : ''}</div>`; };
  return `<div class="tpln5 tpln6 is-shelves">${tplnFilterLineHtml(rows, shelves)}<div class="tpln6-fcg">${shelves.map(card).join('')}</div></div>`;
}
/* ALL AND A SHELF: one calm table — a lettered mark in the shelf's colour, the paper's name with "§ 1 · " and its
   opening words on one line ending in "…" · Shelf (a soft badge in its colour) · Kind (a grey badge) · Drafted from it
   (a small bar and the number) · Signed. A press CHOOSES, a second OPENS the paper (tplnChoose). */
function tplnListHtml(rows){
  const shelves = tplnShelfData(rows), pick = _tplPf.pick;
  const shown = rows.filter(x => (!_tplPf.lf || !x.c.draft) && (!_tplPf.lk || tplnKindOf(x.c) === _tplPf.lk));
  const max = Math.max(1, ...shown.map(x => x.last.cs.length));
  const groups = (_tplPf.ls ? shelves.filter(y => y.fid === _tplPf.ls) : shelves).map(sh => {
    const rs = sh.rows.filter(x => shown.includes(x)); if (!rs.length) return '';
    return rs.map(x => tplnRowHtml(x.c, x.last.cs.length, tplPfKey(x.c) === pick, max)).join('');
  }).join('');
  const ready = _tplPf.lf ? `<button type="button" class="apn-chip is-set" data-tpln-ready-off>${_tplEsc(i18t('tpln5_f_ready'))} ×</button>` : '';
  return `<div class="tpln5 tpln6 is-list">${tplnFilterLineHtml(rows, shelves)}${ready ? `<div class="apn-bar tpln6-bar">${ready}</div>` : ''}
    <table class="apn-table tpln6-table tpln-lrs"><colgroup><col><col style="width:118px"><col style="width:160px"><col style="width:130px"><col style="width:52px"></colgroup>
      <thead><tr><th>${_tplEsc(i18t('tpln6_c_paper'))}</th><th>${_tplEsc(i18t('tpln6_shelf'))}</th><th>${_tplEsc(i18t('tpln6_kind'))}</th><th>${_tplEsc(i18t('tpln6_c_drafted'))}</th><th class="tpln6-n">${_tplEsc(i18t('tpln6_signed'))}</th></tr></thead>
      <tbody>${groups}<tr class="tpln-none"${groups ? ' hidden' : ''}><td colspan="5" class="apn-none">${_tplEsc(i18t('lib_nothing_matches'))}</td></tr></tbody></table></div>`;
}
function tplnRowHtml(c, uses, lit, max){
  const fid = tplnFid(c), q = tplnQuote(c), tone = tplnTone(fid);
  const text = [c.name, tplPfStream(c), q].join(' ').toLowerCase();
  const shown = tplnMatches(text, fid);
  let signed = 0; try { signed = (tplRowContracts({ kind:c.kind, id:c.id }) || []).filter(x => x.status === 'Signed' || x.status === 'Executed').length; } catch (_){ globalThis.hatiQuiet?.('views/library:tplnRowHtml', _); signed = 0; }
  const p = uses ? Math.max(8, Math.round(uses / Math.max(1, max || uses || 1) * 100)) : 0;
  return `<tr class="tpln-lr${lit ? ' is-on is-sel' : ''}" tabindex="0" data-tpl-pf="${_tplEsc(tplPfKey(c))}" aria-selected="${lit ? 'true' : 'false'}" data-tpln-text="${_tplEsc(text)}" data-tpln-stream="${_tplEsc(fid)}"${shown ? '' : ' hidden'}>
    <td><div class="tpln6-nm"><i class="tpln-mk" style="background:var(--st-${tone}-bg);color:var(--st-${tone}-fg)" aria-hidden="true">${_tplEsc(String(c.name || '?').trim().charAt(0).toUpperCase())}</i>
      <span class="tpln-lt"><b class="tpln-n" title="${_tplEsc(c.name)}">${_tplEsc(c.name)}</b>${q ? `<span class="tpln-q"><small>§ 1 ·</small> “${_tplEsc(q)}”</span>` : ''}</span></div></td>
    <td>${fid ? tplnShelfBadge(fid, tplPfStream(c) || tplnShort(fid)) : '<span class="apn-none-c">—</span>'}</td><td>${tplnKindBadge(tplnKindOf(c))}${c.archived === true ? ` <span class="tpln6-badge is-kind"><span class="tpln6-bw">${_tplEsc(i18t('lb_tpl_archived_tag'))}</span></span>` : ''}</td>
    <td><span class="tpln6-ub"><i style="--p:${p}%;--sd:var(--st-${tone}-dot)" aria-hidden="true"></i><b>${uses}</b></span></td><td class="tpln6-n">${signed}</td></tr>`;
}
/* THE PAPER OPEN = TODAY'S LAYOUT, THE STRIPE WAY: the paper on the left (cream, blanks lit amber, our playbook's
   positions marked in green under their clauses — tplPfMarksPaint, as before); beside it IN THE PAGE a column: shelf
   and kind as soft badges; Draft from it (black) and "Make our own version in New agreement ›"; the four facts as a calm
   2×2, each with a thin coloured bar; the blanks as amber chips. Each fact said once (the panel carries what this does not). */
function tplnBlanksOf(card){ try { return card.kind === 'builtin' && typeof templateFields === 'function' && TEMPLATES[card.id] ? templateFields(TEMPLATES[card.id]).map(f => f.label || f.key).filter(Boolean) : []; } catch (_){ globalThis.hatiQuiet?.('views/library:tplnBlanksOf', _); return []; } }
function tplnPaperHtml(x){
  const card = x.c, st = x.st, cs = x.last.cs, fid = tplnFid(card);
  const blanks = tplnBlanksOf(card);
  const verbs = tplPfVerbs(card); _tplPf.acts = verbs;
  /* the black button first, as drawn; each keeps its own index (the one handler reads it) */
  const acts = verbs.map((a, i) => ({ a, i })).sort((p, q) => (q.a.kind === 'accent') - (p.a.kind === 'accent')).map(({ a, i }) => `<button type="button" class="${a.kind === 'accent' ? 'ui-btn ui-btn-primary tpln-go' : a.kind === 'link' ? 'tpln5-door' : 'ctf-pill'}" data-tpl-pf-act="${i}"${a.off ? ` disabled title="${_tplEsc(a.why || '')}"` : ''}>${_tplEsc(a.label)}</button>`).join('');
  const signed = cs.filter(c => c.status === 'Signed' || c.status === 'Executed').length, made = cs.length;
  /* the four facts as drawn: Made in the link's teal, Signed green, Came back changed amber, the blanks amber (the number too) */
  const fact = (w, n, p, ink, cls) => `<div class="tpln6-fa${cls || ''}"><span>${_tplEsc(w)}</span><b>${n}</b><i style="--p:${Math.max(0, Math.min(100, Math.round(p)))}%;--sd:${ink}" aria-hidden="true"></i></div>`;
  const facts = fact(i18t('tpln5_fa_made'), made, made ? 100 : 0, 'var(--accent-ink)') + fact(i18t('tpln5_fa_signed'), signed, made ? signed / made * 100 : 0, 'var(--st-green-dot)')
    + fact(i18t('tpln5_fa_changed'), st.changed, made ? st.changed / made * 100 : 0, 'var(--st-amber-dot)') + fact(i18t('tpln5_fa_blanks'), blanks.length, blanks.length ? 100 : 0, 'var(--st-amber-dot)', blanks.length ? ' is-amber' : '');
  return `<div class="tpln5 is-paper tpln"><aside class="tpln-sheet"><div class="tpln-zoom">${tplPfPaperHtml(card)}</div></aside>
    <section class="tpln5-side tpln6-side"><div class="tpln6-badges">${fid ? tplnShelfBadge(fid) : ''}${tplnKindBadge(tplnKindOf(card))}</div><div class="tpln-acts">${acts}</div>
      <div class="tpln6-facts">${facts}</div>
      ${blanks.length ? `<div class="tpln6-blanks" aria-label="${_tplEsc(i18tn('tpln6_blanks_h', blanks.length, { n:blanks.length }))}"><h4>${_tplEsc(i18t('tpln6_the_blanks'))}</h4><div>${blanks.map(b => `<span class="tpln6-blank">${_tplEsc(b)}</span>`).join('')}</div></div>` : ''}</section></div>`;
}
/* THE HEAD SAYS WHERE YOU ARE, the way back one step above it; Our playbook › and New standard (black) on the right */
function tplnHeadHtml(rows){
  const v = tplnView(), pick = tplnPicked(rows);
  const std = `<button type="button" class="tpln5-std" data-paper-tab="standards">${_tplEsc(i18t('tpln5_std'))}</button>`;
  let neu = '';
  if (tplCanManage()){ const off = typeof newPaperBlocked === 'function' && newPaperBlocked();
    neu = `<button type="button" class="ui-btn ui-btn-primary tpln6-new" data-tpln-new=""${off ? ` disabled title="${_tplEsc(i18t('np_refused') + ' ' + i18t('np_refused_ask'))}"` : ''}>${typeof icon === 'function' ? icon('plus', 'w-3.5 h-3.5') : ''}${_tplEsc(i18t('tpln6_new'))}</button>`; }
  const right = `<span class="tpln5-sp"></span>${std}${neu}`;
  const h1 = w => `<h1 class="tpln5-h1">${_tplEsc(w)}</h1>`;
  /* the paper open: Our playbook › alone on the right (as drawn — Draft from it stands in the column beside the paper) */
  if (v === 'paper' && pick)
    return `<button type="button" class="tpln5-back" data-tpln-back>‹ ${_tplEsc(_tplPf.ls ? tplnFolderName(_tplPf.ls) : i18t('nav_tpl_std'))}</button><div class="tpln5-hrow">${h1(pick.c.name)}<span class="tpln5-sp"></span>${std}</div>`;
  /* a shelf: its name under "‹ Our paper"; All is Our paper itself (its chip set), no way back drawn */
  if (v === 'list' && _tplPf.ls)
    return `<button type="button" class="tpln5-back" data-tpln-back>‹ ${_tplEsc(i18t('nav_tpl_std'))}</button><div class="tpln5-hrow">${h1(tplnFolderName(_tplPf.ls))}${right}</div>`;
  return `<div class="tpln5-hrow">${h1(i18t('nav_tpl_std'))}${right}</div>`;
}
const TPLN_FC_SHOWN = 3;
/* one sentence, counted from the rows the list shows: how many, what came from them, the lead paper a door */
function tplnSayHtml(rows, shelves){
  const lk = (x, w) => `<button type="button" class="tpln5-lk" data-tpl-pf="${_tplEsc(tplPfKey(x.c))}">${_tplEsc(w)}</button>`;
  if (_tplPf.ls){
    const sh = shelves.find(y => y.fid === _tplPf.ls); if (!sh) return '';
    const lead = sh.rows.slice().sort((a, b) => b.last.cs.length - a.last.cs.length)[0];
    return i18tn('tpln5_say_f', sh.rows.length, { name:_tplEsc(sh.name), n:sh.rows.length }) + ' '
      + (sh.uses ? i18tn('tpln5_say_f_used', sh.uses, { n:sh.uses, lead:lk(lead, lead.c.name) }) : _tplEsc(i18t('tpln5_say_f_none')));
  }
  const f = tplnFigs(rows), top = rows.slice().sort((a, b) => (b.st.used || 0) - (a.st.used || 0))[0];
  return i18tn('tpln5_say_all', f.n, { n:f.n, f:shelves.length }) + ' '
    + (f.used.length && top && top.st.used ? i18tn('tpln5_say_used', f.used.length, { n:f.used.length, lead:lk(top, top.c.name) }) : _tplEsc(i18t('tpln5_say_used0'))) + ' '
    + _tplEsc(f.changed.length ? i18tn('tpln5_say_ch', f.changed.length, { n:f.changed.length }) : i18t('tpln5_say_ch0'));
}
function tplnBack(){
  if (tplnView() === 'paper') _tplPf.view = 'list';
  else if (tplnView() === 'list'){ _tplPf.view = 'shelves'; _tplPf.pick = null; _tplPf.lq = ''; _tplPf.ls = ''; _tplPf.lf = ''; }
  tplBookRepaint();
}
/* ---- JAMBO'S PANEL SPEAKS FOR THE STEP (P-34, NO CARDS, NO TILES): the chosen shelf on Shelves and on a shelf's list
   (its badge and name, Open the shelf black and "Draft from <most used>"; "Used most, every shelf" as bars ranked by use;
   "Came back changed" in a sentence), the whole book under All, the chosen paper once one is pressed ---- */
function tplnBarsHtml(items){
  const max = Math.max(1, ...items.map(x => x.n));
  return `<div class="tpln6-bars">${items.map(x => `<${x.attr ? 'button type="button"' : 'div'} class="tpln6-bar"${x.attr ? ' ' + x.attr : ''}><span title="${_tplEsc(x.t)}">${_tplEsc(x.t)}</span><i style="--p:${x.n ? Math.max(8, Math.round(x.n / max * 100)) : 0}%;--sd:var(--st-${x.tone}-dot)" aria-hidden="true"></i><b>${x.n}</b></${x.attr ? 'button' : 'div'}>`).join('')}</div>`;
}
/* a section of the panel as drawn (no cards): its bold head, then its body; a hairline above (CSS) */
function tplnSecHtml(head, body, more){ return `<p class="jov5-label tpln6-h">${_tplEsc(head)}${more ? ` <span>${_tplEsc(more)}</span>` : ''}</p>${body}`; }
function tplnUsedMostHtml(rows){
  const most = rows.slice().sort((a, b) => b.last.cs.length - a.last.cs.length || String(a.c.name).localeCompare(String(b.c.name))).slice(0, 5);
  return tplnBarsHtml(most.map(x => ({ t:x.c.name, n:x.last.cs.length, tone:tplnTone(tplnFid(x.c)), attr:`data-tpln-open="${_tplEsc(tplPfKey(x.c))}"` })));
}
function tplnBookFive(rows, sh){
  const f = tplnFigs(rows), shelves = tplnShelfData(rows);
  const scope = sh ? sh.rows : rows;
  const top = scope.slice().sort((a, b) => b.last.cs.length - a.last.cs.length)[0] || null;
  const changed = scope.reduce((n, x) => n + ((x.st && x.st.changed) || 0), 0);
  const drafted = sh ? sh.uses : f.used.length;
  const say = drafted ? (changed ? i18tn('tpln6_changed_some', changed, { n:changed, of:drafted }) : i18tn('tpln6_changed_none', drafted, { n:drafted })) : i18t('tpln6_changed_unused');
  /* as drawn: the shelf's badge, its name, "N papers · N agreements drafted from them", Open the shelf (black) beside
     "Draft from <the one used most>"; then "Used most, every shelf" as bars, then "Came back changed" in a sentence */
  const o = { before:sh ? `<div class="tpln6-pb">${tplnShelfBadge(sh.fid)}</div>` : '',
    title:sh ? sh.name : i18t('nav_tpl_std'),
    sub:sh ? i18tn('tpln5_papers', sh.rows.length, { n:sh.rows.length }) + ' · ' + i18tn('tpln6_ags_from_them', sh.uses, { n:sh.uses }) : i18tn('tpln5_p_title', f.n, { n:f.n, f:shelves.length }),
    actFirst:true,
    act:sh ? { label:i18t('tpln6_open_shelf'), attr:`data-tpln-shelf="${_tplEsc(sh.fid)}"`, links:top && tplCanDraftFrom(top.c) ? [{ label:i18t('tpln6_draft_this'), attr:`data-tpln-draft="${_tplEsc(tplPfKey(top.c))}" title="${_tplEsc(i18t('tpln6_draft_from', { name:top.c.name }))}"` }] : [] }
      : (top && top.last.cs.length && tplCanDraftFrom(top.c) ? { label:i18t('tpln6_draft_from', { name:top.c.name }), attr:`data-tpln-draft="${_tplEsc(tplPfKey(top.c))}"` } : null),
    groups:[{ key:'used', html:tplnSecHtml(i18t('tpln6_used_most'), tplnUsedMostHtml(rows)) },
      { key:'changed', html:tplnSecHtml(i18t('tpln5_f_changed'), changed ? `<button type="button" class="tpln6-say is-door" data-tpln-ids="changed">${_tplEsc(say)}</button>` : `<p class="tpln6-say">${_tplEsc(say)}</p>`) }] };
  return o;
}
function tplCanDraftFrom(card){ try { const a = tplPfVerbs(card).find(y => y.k === 'draft'); return !!(a && !a.off); } catch (_){ globalThis.hatiQuiet?.('views/library:tplCanDraftFrom', _); return false; } }
function tplnShelfFive(sh){ return tplnBookFive(tplnRowsNow(), sh); }
function tplnRowsNow(){
  const d = tplOverviewData();
  return tplPfGroups(d).flatMap(g => g.cards).filter(c => c.kind !== 'sample').map(c => ({ c, st:tplPfStats(c), last:tplnLastOf(c) }))
    .sort((a, b) => b.last.cs.length - a.last.cs.length || String(a.c.name).localeCompare(String(b.c.name)));
}
function tplnPanelBody(){
  const rows = tplnRowsNow(), v = tplnView(), pick = tplnPicked(rows);
  if (pick && v !== 'shelves'){ _tplPf.acts = tplPfVerbs(pick.c); return { id:'tpln:' + v + ':' + tplPfKey(pick.c), word:pick.c.name, body:tplnPanelHtml(pick.c, { open:v === 'list', paper:v === 'paper' }) }; }
  /* Shelves: the chosen shelf (the most used, until another is pressed); a shelf's list: that shelf; All: the book */
  const shelves = tplnShelfData(rows);
  const sh = v === 'list' ? (_tplPf.ls ? shelves.find(y => y.fid === _tplPf.ls) : null) : tplnShelfNow(shelves);
  const o = tplnBookFive(rows, sh);
  return { id:'tpln:' + v + ':' + (sh ? sh.fid : 'book'), word:sh ? sh.name : i18t('nav_tpl_std'), body:`<div class="jl-words is-ov tpln6-p">${jamboOverviewHtml(o, 'tpln')}</div>` };
}
function tplnHtml(d, groups, card){
  const all = groups.flatMap(g => g.cards).filter(c => c.kind !== 'sample');
  const statOf = c => tplPfStats(c);
  const rows = all.map(c => ({ c, st: statOf(c), last: tplnLastOf(c) })).sort((a, b) => b.last.cs.length - a.last.cs.length || String(a.c.name).localeCompare(String(b.c.name)));
  /* SHELVES, THEN THE LEGORA WAY (17 Nov 2026): the step decides what is drawn; the paper only once one is chosen */
  if (tplnView() === 'paper'){ const x = tplnPicked(rows); if (x) return tplnPaperHtml(x); _tplPf.view = 'list'; }
  if (tplnView() === 'list') return tplnListHtml(rows);
  return tplnShelvesHtml(rows);
}
/* the stream a paper is filed in (its id), read as the page's own stream reader reads it */
function tplnFid(c){ return String((c && c.stream) || ((tplPfLib(c) || {}).folder) || ''); }
/* THE QUOTED ROWS ARE READ, NEVER GUESSED (Shelves, then the Legora way, 17 Nov 2026): a company paper's first line is
   known only once its words are read, and with no paper beside the list nothing read them. The shelves and the list
   read the company papers they show in the background (TPLN_QUOTE_READS a paint, each once per stamp) and put each
   quote in where its row stands — no repaint, so a box being typed in keeps its words and the carousel keeps turning */
const TPLN_QUOTE_READS = 24;
function tplnQuotesFill(){
  if (typeof document === 'undefined' || !tplnOn() || tplnView() === 'paper') return;
  tplnRowsNow().filter(x => x.c.kind === 'company' && !tplnQuote(x.c)).slice(0, TPLN_QUOTE_READS).forEach(x => {
    const p = tplPfDocLoad(x.c.id); if (p && typeof p.then === 'function') p.then(() => tplnQuotePut(x.c), () => {});
  });
}
function tplnQuotePut(c){
  const q = tplnQuote(c); if (!q || typeof document === 'undefined') return;
  const k = tplPfKey(c), at = typeof CSS === 'object' && CSS.escape ? CSS.escape(k) : k.replace(/["\\]/g, '\\$&');
  document.querySelectorAll(`.tpln-lrs [data-tpl-pf="${at}"]`).forEach(r => {
    const lt = r.querySelector('.tpln-lt'); if (!lt || lt.querySelector('.tpln-q')) return;
    lt.insertAdjacentHTML('beforeend', `<span class="tpln-q">§ 1 · “${_tplEsc(q)}${q.length >= 140 ? '…' : ''}”</span>`);
    r.setAttribute('data-tpln-text', (String(r.getAttribute('data-tpln-text') || '') + ' ' + q.toLowerCase()).trim());
  });
  document.querySelectorAll(`.tpln5-cfp[data-tpln-open="${at}"]`).forEach(b => { if (!b.querySelector('q')) b.insertAdjacentHTML('beforeend', `<q>“${_tplEsc(q)}…”</q>`); });
}
/* THE PAPER'S FIRST LINE, QUOTED (the Legora way: each fact shows where on the paper it was read): HaTi's own paper is read
   at once; a company paper once its words have been read for the paper beside the list; never guessed */
function tplnQuote(c){
  const k = tplPfKey(c), stamp = c.kind === 'company' ? tplPfDocStamp(c.id) : 'x';
  const was = _tplPf.quotes[k]; if (was && was.stamp === stamp) return was.q;
  let html = '';
  try {
    if (c.kind === 'company'){ const d = _tplPf.docs[c.id]; html = d && !d.busy && d.stamp === stamp ? (d.html || '') : ''; }
    else if (c.kind === 'builtin' && typeof fillPreviewHtml === 'function') html = fillPreviewHtml('builtin', { tid: c.id });
  } catch (_){ globalThis.hatiQuiet?.('views/library:tplnQuote (1)', _); html = ''; }
  let q = '';
  if (html && typeof document !== 'undefined'){
    const t = (typeof htmlHost === 'function' ? htmlHost(html) : (() => { const d = document.implementation.createHTMLDocument('').createElement('div'); d.innerHTML = String(html == null ? '' : html); return d; })());   /* inert (FE20-3) */
    const p = [...t.querySelectorAll('p, li')].map(e => String(e.textContent || '').replace(/\s+/g, ' ').trim()).find(x => x.length > 24);
    q = p ? p.slice(0, 140) : '';
  }
  /* a paper the company brought in carries its own words (customTemplates): its first real line is quoted, as HaTi's own
     are; with no words nothing is said (RE-POINTED 22 Nov 2026, batch 7 review) */
  if (!q && c.kind === 'cp'){
    let body = ''; try { const t = (typeof customTemplates === 'function' ? customTemplates() : []).find(x => String(x.id) === String(c.id)); body = t ? String(t.body || '') : ''; } catch (_){ globalThis.hatiQuiet?.('views/library:tplnQuote (2)', _); body = ''; }
    if (body){
      let lines;
      if (/<[a-z][\s\S]*>/i.test(body) && typeof document !== 'undefined'){ const t = (typeof htmlHost === 'function' ? htmlHost(body) : (() => { const d = document.implementation.createHTMLDocument('').createElement('div'); d.innerHTML = String(body == null ? '' : body); return d; })()); lines = [...t.querySelectorAll('p, li, div')].map(e => String(e.textContent || '')); }
      else lines = body.split(/\n\s*\n|\n/);
      /* the first real line: a title in capitals is the paper's name, not its opening words */
      const p = lines.map(x => x.replace(/\s+/g, ' ').trim()).find(x => x.length > 24 && x !== x.toUpperCase());
      q = p ? p.slice(0, 140) : '';
    }
    _tplPf.quotes[k] = { q, stamp };
    return q;
  }
  if (!q && c.kind !== 'company'){ const d = String((c.sub || c.description || '')).trim(); q = d.slice(0, 140); }
  if (html || c.kind !== 'company') _tplPf.quotes[k] = { q, stamp };
  return q;
}
/* a need, not only a name: the small words are left out, each word is read by its stem ("warehouse" finds
   "Warehousing"), and a paper shows when ANY word of the need is on it (no AI) */
const TPLN_STOP = new Set(['a', 'an', 'the', 'for', 'of', 'to', 'and', 'or', 'with', 'in', 'on', 'our', 'we', 'us', 'need', 'want', 'paper', 'contract', 'agreement', 'en', 'ett', 'för', 'och', 'med', 'av', 'vi', 'avtal']);
function tplnMatches(text, fid){
  if (_tplPf.ls && fid !== _tplPf.ls) return false;
  const words = String(_tplPf.lq || '').toLowerCase().split(/[^a-z0-9À-ɏ]+/).filter(w => w.length > 1 && !TPLN_STOP.has(w));
  if (!words.length) return true;
  return words.some(w => text.includes(w.length > 5 ? w.slice(0, 5) : w));
}
/* ONE ASK BOX (the Legora way): a name or a need ("a lease for a warehouse") narrows the list where it stands, read
   without AI; Enter on one result opens it */
function tplnAskHtml(){
  return `<form class="tpln-ask" data-tpln-ask><input type="search" data-tpln-q value="${_tplEsc(_tplPf.lq)}" placeholder="${_tplEsc(i18t('tpln_ask_ph'))}" aria-label="${_tplEsc(i18t('tpln_ask_ph'))}" autocomplete="off"></form>`;
}
/* THE STREAMS AS FOLDERS, ON ONE LINE (owner, 14 Nov 2026: "the folders do not go to a second line. At the end of the
   first line should be a more button"): All, then the streams with papers by how many, the rest behind More */
const TPLN_CHIPS_SHOWN = 4;
function tplnChipsHtml(cards){
  const n = new Map(); cards.forEach(c => { const f = tplnFid(c); if (f) n.set(f, (n.get(f) || 0) + 1); });
  const order = [...n.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
  const lit = order.findIndex(([f]) => f === _tplPf.ls);
  const shown = order.slice(0, TPLN_CHIPS_SHOWN); if (lit >= TPLN_CHIPS_SHOWN) shown[TPLN_CHIPS_SHOWN - 1] = order[lit];
  const rest = order.filter(x => !shown.includes(x));
  const name = f => (typeof FOLDERS === 'object' && FOLDERS[f] ? tplShortStream(FOLDERS[f].name) : f);
  const chip = (f, label, k) => `<button type="button" class="tpln-chip${(_tplPf.ls || '') === f ? ' is-on' : ''}" data-tpln-chip="${_tplEsc(f)}"${f && typeof listStreamTone === 'function' ? ` style="--tn:var(--st-${listStreamTone(f)}-bg);--tf:var(--st-${listStreamTone(f)}-fg)"` : ''}>${_tplEsc(label)}${k != null ? ` · ${k}` : ''}</button>`;
  return `<div class="tpln-chips">${chip('', i18t('tpln_all', { n: cards.length }))}${shown.map(([f, k]) => chip(f, name(f), k)).join('')}${rest.length ? `<span class="tpln-more"><button type="button" class="tpln-chip is-more" data-tpln-more aria-expanded="false">${_tplEsc(i18t('tpln_more', { n: rest.length }))}${typeof icon === 'function' ? icon('chevD', 'w-3 h-3') : ''}</button><span class="tpln-menu" hidden>${rest.map(([f, k]) => chip(f, name(f), k)).join('')}</span></span>` : ''}</div>`;
}
/* the list narrowed where it stands: nothing is drawn again, so the box keeps its words and its caret */
function tplnFilter(){
  const rows = [...document.querySelectorAll('.tpln-lrs .tpln-lr')]; let n = 0;
  rows.forEach(r => { const ok = tplnMatches(r.getAttribute('data-tpln-text') || '', r.getAttribute('data-tpln-stream') || ''); r.hidden = !ok; if (ok) n++; });
  const none = document.querySelector('.tpln-lrs .tpln-none'); if (none) none.hidden = n > 0;
  document.querySelectorAll('.tpln-lrs [data-tpln-glab]').forEach(g => { let x = g.nextElementSibling, any = false; while (x && !x.hasAttribute('data-tpln-glab')){ if (x.matches('.tpln-lr') && !x.hidden) any = true; x = x.nextElementSibling; } g.hidden = !any; });
  document.querySelectorAll('[data-tpln-chip]').forEach(b => b.classList.toggle('is-on', b.getAttribute('data-tpln-chip') === (_tplPf.ls || '')));
  return n;
}
if (typeof document !== 'undefined' && !window._tplnWired){
  window._tplnWired = true;
  document.addEventListener('input', e => { const t = e.target; if (!t || !t.matches || !t.matches('[data-tpln-q]')) return; _tplPf.lq = String(t.value || '');
    if (tplnOn() && tplnView() === 'shelves' && _tplPf.lq.trim()){ _tplPf.view = 'list'; _tplPf.ls = ''; _tplPf.lf = ''; _tplPf.pick = null; tplBookRepaint(); tplnBoxBack(); return; }
    tplnFilter(); });
  document.addEventListener('submit', e => { const f = e.target; if (!f || !f.matches || !f.matches('[data-tpln-ask]')) return; e.preventDefault();
    const shown = [...document.querySelectorAll('.tpln-lrs .tpln-lr:not([hidden])')]; if (shown.length === 1) shown[0].click(); });
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const more = t.closest('[data-tpln-more]');
    if (more){ const m = more.parentElement.querySelector('.tpln-menu'); if (m){ m.hidden = !m.hidden; more.setAttribute('aria-expanded', String(!m.hidden)); } return; }
    const ch = t.closest('[data-tpln-chip]');
    if (ch && tplnOn()){ _tplPf.ls = ch.getAttribute('data-tpln-chip') || ''; _tplPf.pick = null; _tplPf.view = 'list'; const m = ch.closest('.tpln-menu'); if (m) m.hidden = true; tplBookRepaint(); return; }
    if (ch){ _tplPf.ls = ch.getAttribute('data-tpln-chip') || ''; const m = ch.closest('.tpln-menu'); if (m){ m.hidden = true; if (typeof tplBookRepaint === 'function') tplBookRepaint(); return; } tplnFilter(); return; }
    if (!t.closest('.tpln-more')) document.querySelectorAll('.tpln-menu:not([hidden])').forEach(m => { m.hidden = true; });
  });
}
function tplPfHtml(d){
  const groups = tplPfGroups(d), card = tplPfChosen(d);
  if (typeof window.newLookOn === 'function' && newLookOn() && tplListIns()) return tplnHtml(d, groups, card);
  const shelfWord = k => tplOvBucketLabel({ key:k, sec:'library' });
  const stats = new Map();
  const statOf = c => { const k = tplPfKey(c); if (!stats.has(k)) stats.set(k, tplPfStats(c)); return stats.get(k); };
  const idx = groups.map(g => {
    const open = tplPfShelfOpen(g.k, card);
    const head = `<button type="button" class="tpl-pf-g" data-tpl-pf-shelf="${_tplEsc(g.k)}" aria-expanded="${open ? 'true' : 'false'}"><span>${_tplEsc(shelfWord(g.k))} · ${g.cards.length}</span><svg class="tpl-pf-g-c" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="${open ? 'M4 6l4 4 4-4' : 'M6 4l4 4-4 4'}"/></svg></button>`;
    if (!open) return head;
    return head + g.cards.map(c => {
      const st = statOf(c);
      const sub = [tplPfVersion(c), c.kind === 'sample' ? '' : i18t('lib_pf_used_short', { n: st.used }), tplPfStream(c)].filter(Boolean).join(' · ');
      const badge = c.draft ? `<span class="tpl-pf-b">${_tplEsc(i18t('lib_pf_draft_pill'))}</span>` : st.changed ? `<span class="tpl-pf-b is-amber">${_tplEsc(i18tn('lib_pf_changed', st.changed, { n: st.changed }))}</span>` : '';
      const on = card && tplPfKey(c) === tplPfKey(card);
      return `<button type="button" class="tpl-pf-i${on ? ' is-on' : ''}" data-tpl-pf="${_tplEsc(tplPfKey(c))}" aria-pressed="${on ? 'true' : 'false'}"><span class="tpl-pf-t"><b>${_tplEsc(c.name)}</b><span>${_tplEsc(sub)}</span></span>${badge}</button>`; }).join('');
  }).join('');
  let paper = `<p class="tpl-empty">${_tplEsc(i18t('lib_nothing_matches'))}</p>`;
  if (card){
    const st = statOf(card);
    const acts = tplPfVerbs(card);
    _tplPf.acts = acts;
    const ver = tplPfVersion(card);
    paper = `<header class="tpl-pf-h"><div class="tpl-pf-hl"><h2>${_tplEsc(card.name)}${ver ? ` <span class="tpl-pf-v">${_tplEsc(ver)}</span>` : ''}</h2><p>${_tplEsc(tplPfFacts(card, st))}</p></div>
        <div class="tpl-pf-acts">${acts.map((a, i) => `<button type="button" class="ui-btn${a.kind === 'accent' ? ' ui-btn-primary' : ''}" data-tpl-pf-act="${i}"${a.off ? ` disabled title="${_tplEsc(a.why || '')}"` : ''}>${_tplEsc(a.label)}</button>`).join('')}</div></header>
      <div class="tpl-pf-scroll" id="tpl-pf-scroll">${tplPfPaperHtml(card)}</div>`;
  }
  return `<div class="tpl-book tpl-pf">
    <aside class="tpl-pf-idx">${_tplHeadBox ? '' : `<label class="tpl-pf-find">${typeof icon === 'function' ? icon('search', 'w-3.5 h-3.5') : ''}<input type="search" data-tpl-pf-q value="${_tplEsc(_tplPf.q)}" placeholder="${_tplEsc(i18t('lib_pf_find'))}" aria-label="${_tplEsc(i18t('lib_pf_find'))}"></label>`}<div class="tpl-pf-list" id="tpl-pf-list">${idx}</div></aside>
    <section class="tpl-pf-paper">${paper}</section>
  </div>`;
}
function tplBookHtml(d){
  return tplPfHtml(d);
}
/* ---- THE PAPER'S CLAUSES, READ OFF THE SHEET THE READER SEES ----
   Every heading on the sheet that is not its title, with the words between it
   and the next ("7. Liability" → number 7, head "Liability"). The marks are
   placed by the same walk, so a mark can only sit under the clause it read. */
function tplPfSheetSections(sheet){
  if (!sheet || !sheet.querySelectorAll) return [];
  let heads = [...sheet.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(h => !h.closest('.tpl-mks') && !h.closest('.rl-paper-head'));
  if (heads.length && heads[0].tagName === 'H1') heads = heads.slice(1);
  /* THE LAST CLAUSE ENDS AT THE SIGNATURES (check #1, 19 Oct 2026): its
     marks went under the signature block. The block is the renderer's own
     paragraph (templateFormDocHtml: "Signed for <party>"), so the first such
     paragraph after the last heading closes that clause. */
  const sigAfter = h => [...sheet.querySelectorAll('p')].find(p => TPL_PF_SIG_RE.test(String(p.textContent || '').trim())
    && (h.compareDocumentPosition(p) & 4) && !p.closest('.tpl-mks')) || null;
  return heads.map((h, i) => {
    const raw = String(h.textContent || '').replace(/\s+/g, ' ').trim();
    const m = /^((?:\d+(?:\.\d+)*|[IVXLC]+))[.)]?\s+(.+)$/.exec(raw);
    const next = heads[i + 1] || null;
    const end = next || sigAfter(h);
    let text = '';
    try { const r = document.createRange(); r.setStartAfter(h); if (end) r.setEndBefore(end); else r.setEnd(sheet, sheet.childNodes.length); text = String(r.toString() || '').replace(/\s+/g, ' ').trim(); } catch (_){ globalThis.hatiQuiet?.('views/library:tplPfSheetSections', _); text = ''; }
    return { el:h, next, end, no:m ? m[1] : '', head:m ? m[2] : raw, text };
  });
}
const TPL_PF_SIG_RE = /^Signed for\b/;
/* where a section's marks go: the end of its own clause wrapper (the
   renderer's [data-anchor]), else just before the next heading's block (or,
   for the last clause, the signatures'), else the end of the sheet */
function tplPfMarkPlace(sheet, sec){
  const wrap = sec.el.closest('[data-anchor]');
  const stop = sec.next || sec.end;
  if (wrap && sheet.contains(wrap) && !(stop && wrap.contains(stop))) return { parent:wrap, before:null };
  if (stop){ let top = stop; while (top.parentNode && top.parentNode !== sheet && !top.parentNode.contains(sec.el)) top = top.parentNode;
    return { parent:top.parentNode, before:top }; }
  let top = sec.el; while (top.parentNode && top.parentNode !== sheet) top = top.parentNode;
  return { parent:top.parentNode || sheet, before:null };
}
/* the same reading as tplPfMarksPaint, of any sheet, painting nothing — the
   template's own page asks it for Jambo's lines (25 Oct 2026) */
/* A POSITION THAT DOES NOT APPLY TO THIS KIND OF PAPER IS "n/a", NEVER "not found" (RE-POINTED 22 Nov 2026, batch 7
   review; the playbook check's own 'na', pbStandardsFor): a paper no money passes under (isMonetary, the template's own
   valueType) has no occasion for payment terms — not on the paper is then not a miss, and it is not counted against
   "N of N met". Nothing else is guessed: every other position not found stays "not found". */
function tplnCovNa(cov, card){
  if (!cov || !cov.rows || !card || card.kind !== 'builtin' || typeof isMonetary !== 'function' || isMonetary({ template:card.id })) return cov;
  const payCat = ((window.CLAUSE_KINDS || []).find(k => k.key === 'payment') || {}).category || '';
  const isPay = x => x.rkey === 'paymentDays' || (payCat && x.category === payCat) || /\bpayment|\bbetalning/i.test(String(x.category || ''));
  const rows = cov.rows.map(x => x.state === 'open' && isPay(x) ? Object.assign({}, x, { state:'na' }) : x);
  const real = rows.filter(x => x.state !== 'na');
  return Object.assign({}, cov, { rows, total:real.length, covered:real.filter(x => x.state !== 'open').length, met:real.filter(x => x.state === 'hit').length, na:rows.length - real.length });
}
function tplPfReadOf(card, sheet){
  if (!card) return null;
  if (!sheet || typeof tbCoverageOf !== 'function') return { key:tplPfKey(card), cov:null, st:tplPfStats(card), secs:[], marks:[], loose:[] };
  const secs = tplPfSheetSections(sheet);
  const list = secs.map((x, i) => ({ head:x.head, text:x.text, s:i }));
  const cov = tplnCovNa(tbCoverageOf(list, tplPfBookKey(card)), card);
  const st = tplPfStats(card);
  const r = tbMarksOf(list, cov, st.byCat);
  return { key:tplPfKey(card), cov, st, secs:secs.map(x => ({ no:x.no, head:x.head })), marks:r.marks, loose:r.loose };
}
function tplPfMarksPaint(card){
  const sheet = document.querySelector('[data-tpl-sec="book"] .tpl-pf-sheet');
  if (!sheet || !card || typeof tbCoverageOf !== 'function'){ _tplPf.read = card ? { key:tplPfKey(card), cov:null, st:tplPfStats(card), secs:[], marks:[], loose:[] } : null; return _tplPf.read; }
  sheet.querySelectorAll('.tpl-mks').forEach(el => el.remove());
  const secs = tplPfSheetSections(sheet);
  const list = secs.map((x, i) => ({ head:x.head, text:x.text, s:i }));
  const cov = tplnCovNa(tbCoverageOf(list, tplPfBookKey(card)), card);
  const st = tplPfStats(card);
  const r = tbMarksOf(list, cov, st.byCat);
  secs.forEach((x, i) => {
    const html = tbMarksHtml(r.marks[i]); if (!html) return;
    const at = tplPfMarkPlace(sheet, x);
    const box = document.createElement('div'); box.innerHTML = html;
    const el = box.firstElementChild; if (el && at.parent) at.parent.insertBefore(el, at.before);
    /* Our paper as drawn (P-34): a met position reads "<what it holds> · our position" under its clause */
    if (el && tplnOn()) el.querySelectorAll('.tpl-mk:not(.is-dev):not(.is-changed)').forEach(m => { if (!m.querySelector('.tpln6-ours')) m.insertAdjacentHTML('beforeend', `<span class="tpln6-ours">· ${_tplEsc(i18t('tpln6_our_position'))}</span>`); });
  });
  _tplPf.read = { key:tplPfKey(card), cov, st, secs:secs.map(x => ({ no:x.no, head:x.head })), marks:r.marks, loose:r.loose };
  return _tplPf.read;
}
/* ---- JAMBO'S PANEL BESIDE THE BOOK (round 21 as drawn, on A1's shared
   panel): "<name> v4, from the record — nothing spent. Used 14 times in 12
   months. 5 came back changed: clause 7 Liability 3 times, clause 11 Payment
   twice. It meets all 6 of Our standards." + Next steps — every word a
   reading the page already made (tplPfTally, tbCoverageOf), no call. ---- */
function tplPfTimes(n){ return n === 2 ? i18t('lib_pf_twice') : i18tn('lib_pf_times', n, { n }); }
function tplPfSaid(card, read){
  const R = read || {};
  const st = R.st || tplPfStats(card);
  const ver = tplPfVersion(card);
  const lines = [i18t('lib_pf_j_record', { name:`<b>${_tplEsc(card.name)}${ver ? ' ' + _tplEsc(ver) : ''}</b>` })];
  if (card.kind === 'sample'){ lines.push(_tplEsc(i18t('lib_pf_sample'))); return lines; }
  let s = st.used ? i18tn('lib_pf_j_used', st.used, { n:st.used }) : i18t('lib_pf_j_unused');
  if (st.changed){
    const where = (st.byCat || []).map(c => {
      const row = R.cov && R.cov.rows ? (R.cov.rows.find(x => x.category === c.category && x.at >= 0) || null) : null;
      let i = row ? row.at : -1;
      if (i < 0 && R.marks) i = R.marks.findIndex(ms => (ms || []).some(m => m.kind === 'changed' && m.category === c.category));
      const sec = i >= 0 && R.secs ? R.secs[i] : null;
      const name = sec ? (sec.no ? i18t('lib_pf_j_clause_n', { n:sec.no, head:sec.head }) : sec.head) : c.category;
      return `${name} ${tplPfTimes(c.n)}`;
    });
    s += ' ' + i18tn('lib_pf_j_changed', st.changed, { n:st.changed, where:where.join(', ') });
  }
  const cov = R.cov;
  if (cov && cov.total){
    /* ONE NUMBER PER PAGE (check #1, 19 Oct 2026): the Our standards tab
       counts every standard; a paper is read against the ones set for its
       kind (resolvePlaybook). Where the two differ the sentence names the
       kind, so "3 of 4" never reads against the tab's 6. */
    const differs = cov.total !== paperStandardsCount();
    const base = differs && tplPfBookKey(card) === '_default';
    const kind = differs && !base && cov.label ? cov.label : '';
    const k = base ? '_base' : kind ? '_for' : '';
    if (cov.met === cov.total) s += ' ' + i18tn('lib_pf_j_meets_all' + k, cov.total, { n:cov.total, kind });
    else { const open = cov.rows.filter(x => x.state !== 'hit').map(x => x.category);
      s += ' ' + i18t('lib_pf_j_meets_some' + k, { met:cov.met, n:cov.total, list:open.join(', '), kind }); }
  }
  lines.push(_tplEsc(s));
  return lines;
}
function tplPfChips(card, read){
  const acts = tplPfVerbs(card).filter(a => !a.off);
  const chip = (k, label) => { const a = acts.find(x => x.k === k); return a ? { label, run:a.run } : null; };
  const out = [
    chip('builder', i18t('lib_pf_c_builder')) || chip('ours', i18t('lib_pf_c_ours')) || chip('open', i18t('lib_pf_c_open')),
    chip('draft', i18t('lib_pf_c_draft')) || chip('import', i18t('lib_pf_c_import')),
  ];
  const st = read && read.st;
  if (st && st.changed) out.push({ label:i18t('lib_pf_c_where'), run:() => { if (typeof landOn === 'function') landOn('[data-tpl-sec="book"] .tpl-mk.is-changed', { block:'center', missing:i18t('lib_pf_c_where_none') }); } });
  return out.filter(Boolean);
}
function tplPfJamboHtml(card, read, o){
  const chips = _tplPf.chips = tplPfChips(card, read);
  const face = (typeof jamboFaceHtml === 'function') ? jamboFaceHtml('hello', 24, 'jl-say-face').replace('<img', '<img data-ink-exempt') : '';
  /* the template's own page hands its description in (it left the page's head, 25 Oct 2026) */
  const lines = tplPfSaid(card, read);
  if (o && o.desc) lines.splice(1, 0, _tplEsc(o.desc));
  return `<div class="jl-words tpl-pf-jl" data-tpl-pf-jl="${_tplEsc(tplPfKey(card))}"><div class="jl-say">${face}<div class="jl-bub">${lines.map(l => `<p>${l}</p>`).join('')}</div></div>
    ${chips.length ? `<p class="jl-next-h">${_tplEsc(i18t('lib_pf_next'))}</p><div class="jl-chips is-flush">${chips.map((c, i) => `<button type="button" class="jl-chip" data-tpl-pf-chip="${i}">${_tplEsc(c.label)}</button>`).join('')}</div>` : ''}</div>`;
}
/* what Jambo says of the page, once the template is let go (‹ Jambo) */
function tplPfPageSay(d){
  const f = tplPfHeadFacts(d);
  const chips = [];
  if (tplCanManage()) chips.push({ label:i18t('lib_pf_c_new'), run:() => tplNewMenu() });
  chips.push({ label:i18t('lib_pf_c_list'), run:() => { tplPageSetTab('list'); if (typeof landOn === 'function') landOn('#tpl-rows tr[data-ins-row]', { block:'nearest' }); } });
  return { lines:[_tplEsc(i18tn('lib_pf_j_page', f.n, { n:f.n })), _tplEsc(i18tn('lib_pf_j_page2', f.used, { n:f.used, c:f.changed }))],
    src:i18t('lib_pf_j_src'), chips };
}
/* the chosen paper's panel, as drawn: one sentence; HOW IT HAS BEEN USED (agreements made from it — signed, live,
   declined —, the standards they departed from, the blanks a draft fills); Jambo's remark where one standard keeps
   coming back changed; DOORS (draft from it, the departures on Contracts). Counted, no call. */
/* THE FIVE PARTS (owner, 15 Nov 2026, round 2): the paper's name as the headline, its record under it; made · signed ·
   came back changed as tiles (changed opens them on Contracts, the page's own data-tpln-changed reading); the blanks a
   draft asks for as rows; Jambo's remark where one standard keeps coming back changed; Draft from it the one black
   button (the paper's own verb), its other verb beside it. Counted, no call. The new look only. */
/* P-34, A CHOSEN PAPER'S PANEL (no cards): its shelf and kind as badges, the name, "Made N agreements · none came back
   changed", Draft from it (black) and Open the paper; "What happened to its drafts" as three bars (drafted → signed →
   came back changed); "A draft asks for · N blanks" as amber chips like the paper's blanks. On the paper itself the
   panel carries what the page's column does not: "What this paper holds" — our positions on it (N of N met, each with
   its §, read off the sheet as the marks are, tplPfMarksPaint) and the latest agreements drafted from it, "All N ›". */
function tplnPanelFive(card, st, cs, signed, blanks, opts){
  const verbs = _tplPf.acts || [];
  const di = verbs.findIndex(a => a.k === 'draft'), dv = di >= 0 ? verbs[di] : null;
  const fid = tplnFid(card), key = _tplEsc(tplPfKey(card));
  const before = `<div class="tpln6-pb">${fid ? tplnShelfBadge(fid) : ''}${tplnKindBadge(tplnKindOf(card))}</div>`;
  const sub = cs.length ? (st.changed ? i18tn('tpln6_made_ch', cs.length, { n:cs.length, c:st.changed }) : i18tn('tpln6_made_none', cs.length, { n:cs.length })) : i18t('jov5_tp_unused');
  const groups = [];
  if (opts && opts.paper){
    /* the paper open: "What this paper holds" — our positions on it, in the paper's order, each with its §, and the
       latest agreements drafted from it with their state as a soft badge, "All N ›" */
    const R = _tplPf.read && _tplPf.read.key === tplPfKey(card) ? _tplPf.read : null;
    const cov = R && R.cov;
    if (cov && cov.total){
      const seen = new Set();
      const rows = cov.rows.filter(x => { const k = x.category + '|' + x.at; if (seen.has(k)) return false; seen.add(k); return true; })
        .sort((a, b) => (a.at < 0 ? 1e6 : a.at) - (b.at < 0 ? 1e6 : b.at));
      const html = rows.map(x => { const sec = x.at >= 0 && R.secs ? R.secs[x.at] : null;
        const mk = x.at >= 0 && R.marks && R.marks[x.at] ? (R.marks[x.at] || []).find(m => m && m.category === x.category && m.kind === 'met') : null;
        const where = sec ? (sec.no ? '§ ' + sec.no : sec.head) : x.state === 'na' ? i18t('tpln6_pos_na') : i18t('tpln6_not_on_paper');
        return `<div class="tpln6-pos${x.state === 'hit' ? '' : x.state === 'na' ? ' is-na' : ' is-amber'}"${x.state === 'na' ? ` title="${_tplEsc(i18t('pb_na_line'))}"` : ''}><i aria-hidden="true"></i><span>${_tplEsc((mk && mk.label) || x.category)}</span><small>${_tplEsc(where)}</small></div>`; }).join('');
      groups.push({ key:'holds', html:tplnSecHtml(i18t('tpln6_pos_on'), `<div class="tpln6-poss">${html}</div>`, i18t('tpln6_pos_met', { met:cov.met, n:cov.total })) });
    }
    const latest = cs.slice().sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || ''))).slice(0, 3);
    if (latest.length){
      /* a signed agreement's badge says "Signed", as drawn, however the record names its state (RE-POINTED 22 Nov 2026) */
      const badge = c => { const done = c.status === 'Signed' || c.status === 'Executed', w = done ? i18t('tpln6_badge_signed') : typeof statusLabel === 'function' ? statusLabel(c.status) : c.status;
        return done ? `<span class="tpln6-badge is-green">✓ ${_tplEsc(w)}</span>` : `<span class="tpln6-badge is-amber"><i aria-hidden="true"></i>${_tplEsc(w)}</span>`; };
      const html = latest.map(c => `<button type="button" class="tpln6-dr" data-tpln-ct="${_tplEsc(c.id)}"><span><b>${_tplEsc(c.name || c.counterparty || c.id)}</b>${c.counterparty ? ` <small>· ${_tplEsc(c.counterparty)}</small>` : ''}</span>${badge(c)}</button>`).join('')
        + (cs.length > latest.length ? `<button type="button" class="tpln6-all" data-tpln-made="${key}">${_tplEsc(i18tn('tpln6_all_n', cs.length, { n:cs.length }))} ›</button>` : '');
      groups.push({ key:'latest', html:tplnSecHtml(i18t('tpln6_latest'), `<div class="tpln6-drs">${html}</div>`) });
    }
    /* the badges and "Made N" stand in the page's column beside the paper: said once, there */
    return { title:i18t('tpln6_holds_t'), sub:i18t('tpln6_holds_s'), actFirst:true, groups };
  }
  /* a paper chosen in a list: its badges, name, "Made N agreements · none came back changed", Draft from it (black)
     beside Open the paper; "What happened to its drafts" as three bars; "A draft asks for · N blanks" as amber chips,
     six and "and N more" (the paper itself holds them all) */
  const made = cs.length;
  const B = [[i18t('tpln6_c_drafted'), made, made ? 100 : 0, 'var(--accent-ink)', ''], [i18t('tpln6_signed'), signed, made ? signed / made * 100 : 0, 'var(--st-green-dot)', ''],
    [i18t('tpln5_f_changed'), st.changed, made ? Math.max(2, st.changed / made * 100) : 0, 'var(--st-amber-dot)', st.changed ? `data-tpln-changed="${key}"` : '']];
  if (made) groups.push({ key:'flow', html:tplnSecHtml(i18t('tpln6_what_happened'), `<div class="tpln6-fun">${B.map(([w, n, p, ink, attr]) => `<${attr ? 'button type="button"' : 'div'} class="tpln6-fr"${attr ? ' ' + attr : ''}><span>${_tplEsc(w)}</span><i style="width:${Math.round(p)}%;background:${ink}" aria-hidden="true"></i><b>${n}</b></${attr ? 'button' : 'div'}>`).join('')}</div>`) });
  if (blanks.length){ const shown = blanks.slice(0, TPLN_BLANKS_SHOWN), rest = blanks.length - shown.length;
    groups.push({ key:'blanks', html:tplnSecHtml(i18tn('tpln6_asks_for', blanks.length, { n:blanks.length }), `<div class="tpln6-chips">${shown.map(b => `<span class="tpln6-blank">${_tplEsc(b)}</span>`).join('')}${rest > 0 ? `<span class="tpln6-more-n">${_tplEsc(i18t('tpln_p_more', { n:rest }))}</span>` : ''}</div>`) }); }
  return { before, title:card.name, sub, actFirst:true,
    groups, act:dv ? { label:dv.label, run:dv.off ? null : () => dv.run(), links:[{ label:i18t('tpln5_open_paper'), attr:`data-tpln-open="${key}"` }] } : { label:i18t('tpln5_open_paper'), attr:`data-tpln-open="${key}"` } };
}
const TPLN_BLANKS_SHOWN = 6;
function tplnPanelHtml(card, opts){
  const E = _tplEsc, st = tplPfStats(card), last = tplnLastOf(card), cs = last.cs;
  const signed = cs.filter(c => c.status === 'Signed').length, declined = cs.filter(c => c.status === 'Declined').length, live = cs.length - signed - declined;
  let blanks = []; try { blanks = card.kind === 'builtin' && typeof templateFields === 'function' && TEMPLATES[card.id] ? templateFields(TEMPLATES[card.id]).map(f => f.label || f.key).filter(Boolean) : []; } catch (_){ globalThis.hatiQuiet?.('views/library:tplnPanelHtml', _); blanks = []; }
  if (typeof newLookOn === 'function' && newLookOn() && typeof jamboOverviewHtml === 'function')
    return `<div class="jl-words is-ov tpln6-p">${jamboOverviewHtml(tplnPanelFive(card, st, cs, signed, blanks, opts), 'tpln')}</div>`;
  const head = cs.length ? i18tn('tpln_p_head', cs.length, { name: card.name, n: cs.length, c: st.changed }) : i18t('tpln_p_unused', { name: card.name });
  const row = (l, v, src) => `<div class="pd2-ch-r"><span>${E(l)}</span><b>${E(v)}</b><i>${E(src || '')}</i></div>`;
  const rows = (cs.length ? row(i18tn('tpln_p_ags', cs.length, { n: cs.length }), [signed ? i18t('tpln_p_signed', { n: signed }) : '', live ? i18t('tpln_p_live', { n: live }) : '', declined ? i18t('tpln_p_declined', { n: declined }) : ''].filter(Boolean).join(' \u00b7 '), '') : '')
    + (st.byCat.length ? row(i18t('tpln_p_dep'), st.byCat.slice(0, 2).map(x => i18tn('tpln_p_dep_v', x.n, { n: x.n, what: String(x.category).toLowerCase() })).join('; '), '') : '')
    + (blanks.length ? row(i18t('tpln_p_blanks'), blanks.slice(0, 4).join(' \u00b7 ') + (blanks.length > 4 ? ' ' + i18t('tpln_p_more', { n: blanks.length - 4 }) : ''), '') : '');
  const top = st.byCat[0];
  const turn = top && top.n >= 2 ? `<div class="pd2-turn"><i class="pd2-jface" aria-hidden="true"></i><div><b>${E(i18t('cn2_jambo'))}</b><p>${E(i18t('tpln_p_jambo', { n: top.n, of: st.used, what: String(top.category).toLowerCase() }))}</p></div></div>` : '';
  const verbs = _tplPf.acts || [];
  const di = verbs.findIndex(a => a.k === 'draft');
  const door = (attr, w, cost) => `<div class="pd2-ch-door"><button type="button" class="rfp-a" ${attr}>${E(w)}</button><span>${E(cost)}</span></div>`;
  const doors = (di >= 0 && !verbs[di].off ? door(`data-tpl-pf-act="${di}"`, verbs[di].label, i18t('pd2_ch_free')) : '')
    + (st.changed ? door(`data-tpln-changed="${E(tplPfKey(card))}"`, i18tn('tpln_p_see_changed', st.changed, { n: st.changed }), i18t('pd2_ch_free')) : '');
  return `<div class="pd2-chosen cun-panel"><p class="pd2-ch-head">${E(head)}</p>${rows ? `<div class="pd2-ch-cap">${E(i18t('tpln_p_used_h'))}</div><div class="pd2-ch-tbl">${rows}</div>` : ''}${turn}${doors ? `<div class="pd2-ch-cap">${E(i18t('pd2_ch_doors'))}</div>${doors}` : ''}</div>`;
}
/* a press on a paper's row: the first CHOOSES it (Jambo's panel shows it), the second OPENS its paper */
function tplnChoose(k){
  if (_tplPf.pick === k && tplnView() === 'list'){ _tplPf.view = 'paper'; }
  else { _tplPf.pick = k; if (tplnView() !== 'list'){ const x = tplnRowsNow().find(y => tplPfKey(y.c) === k); _tplPf.view = 'list'; if (x && !_tplPf.ls) _tplPf.ls = tplnFid(x.c) || ''; } }
  if (typeof insSelect === 'function') insSelect('tpl-book', k);
  tplBookRepaint();
}
function tplnBoxBack(){ const n = document.querySelector('[data-tpl-sec="book"] [data-tpln-q]'); if (n){ try { n.focus({ preventScroll:true }); const L = n.value.length; n.setSelectionRange(L, L); } catch (_){ globalThis.hatiQuiet?.('views/library:tplnBoxBack', _); } } }
function tplnShowIds(which){
  const f = tplnFigs(tplnRowsNow()), ids = which === 'changed' ? f.changed : f.used;
  if (!ids.length || typeof regShowOnly !== 'function') return;
  if (typeof setView === 'function') setView('register');
  regShowOnly(ids, i18t(which === 'changed' ? 'tpln_changed_label' : 'tpln5_drafted_label'));
}
if (typeof document !== 'undefined' && !document._tplnWired){ document._tplnWired = true;
  document.addEventListener('keydown', e => { const r = e.target && e.target.matches && e.target.matches('.tpln5-fc, .tpln6-fc, tr.tpln-lr') ? e.target : null; if (!r) return;
    if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); r.click(); } });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.defaultPrevented || !tplnOn() || tplnView() === 'shelves' || typeof state === 'undefined' || state.view !== 'templates') return;
    if (document.querySelector('.modal-backdrop:not([hidden]), [role="dialog"]:not([hidden])')) return;
    const a = document.activeElement; if (a && a.matches && a.matches('input, textarea') && String(a.value || '')) return;
    e.preventDefault(); tplnBack();
  });
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (tplnOn()){
      const go = (fn) => { e.preventDefault(); fn(); };
      /* P-34: + Shelf and + Kind open their small menu; a shelf chip opens that shelf's list; a kind narrows the papers */
      const mo = t.closest('[data-tpln-menu]');
      if (mo) return go(() => { const m = mo.parentNode.querySelector('.apn-rule-menu'); document.querySelectorAll('.tpln6 .apn-rule-menu').forEach(x => { if (x !== m) x.hidden = true; }); if (m){ m.hidden = !m.hidden; mo.setAttribute('aria-expanded', String(!m.hidden)); } });
      if (!t.closest('.apn-rule-w')) document.querySelectorAll('.tpln6 .apn-rule-menu:not([hidden])').forEach(m => { m.hidden = true; });
      const sc = t.closest('[data-tpln-shelfchip]');
      if (sc) return go(() => { _tplPf.view = 'list'; _tplPf.ls = sc.getAttribute('data-tpln-shelfchip') || ''; _tplPf.pick = null; tplBookRepaint(); });
      const kd = t.closest('[data-tpln-kind]');
      if (kd) return go(() => { _tplPf.lk = kd.getAttribute('data-tpln-kind') || ''; if (tplnView() === 'shelves') _tplPf.view = 'list'; _tplPf.pick = null; tplBookRepaint(); });
      /* a shelf card's press CHOOSES it (outlined, the panel speaks for it); a second press, its "N more papers ›" and the panel's Open open it */
      const ps = t.closest('[data-tpln-open], [data-tpln-shelf]') ? null : t.closest('[data-tpln-pickshelf]');
      if (ps) return go(() => { const k = ps.getAttribute('data-tpln-pickshelf') || '';
        if ((tplnShelfNow(tplnShelfData(tplnRowsNow())) || {}).fid === k){ _tplPf.view = 'list'; _tplPf.ls = k; _tplPf.pick = null; } else _tplPf.shelfPick = k; tplBookRepaint(); });
      const mk = t.closest('[data-tpln-made]');
      if (mk) return go(() => { const x = tplnRowsNow().find(y => tplPfKey(y.c) === mk.getAttribute('data-tpln-made')); if (!x || typeof regShowOnly !== 'function') return; if (typeof setView === 'function') setView('register'); regShowOnly(x.last.cs.map(c => c.id), x.c.name); });
      const ct = t.closest('#ins-panel [data-tpln-ct]');
      if (ct) return go(() => { const id = ct.getAttribute('data-tpln-ct'); if (typeof regOpenContract === 'function') regOpenContract(id); else if (typeof openWorkspace === 'function') openWorkspace(id); });
      const v = t.closest('[data-tpln-view]');
      if (v) return go(() => { const k = v.getAttribute('data-tpln-view'); _tplPf.view = k === 'list' ? 'list' : 'shelves'; _tplPf.ls = ''; _tplPf.lf = ''; _tplPf.lk = ''; _tplPf.pick = null; if (k !== 'list') _tplPf.lq = ''; tplBookRepaint(); });
      const sh = t.closest('[data-tpln-open]') ? null : t.closest('[data-tpln-shelf]');
      if (sh) return go(() => { _tplPf.view = 'list'; _tplPf.ls = sh.getAttribute('data-tpln-shelf') || ''; _tplPf.lf = ''; _tplPf.lq = ''; _tplPf.pick = null; tplBookRepaint(); });
      if (t.closest('[data-tpln-back]')) return go(tplnBack);
      if (t.closest('[data-tpln-ready]')) return go(() => { _tplPf.view = 'list'; _tplPf.ls = ''; _tplPf.lf = 'ready'; _tplPf.pick = null; tplBookRepaint(); });
      if (t.closest('[data-tpln-ready-off]')) return go(() => { _tplPf.lf = ''; tplBookRepaint(); });
      const ids = t.closest('[data-tpln-ids]');
      if (ids) return go(() => tplnShowIds(ids.getAttribute('data-tpln-ids')));
      const op = t.closest('[data-tpln-open]');
      if (op) return go(() => { const k = op.getAttribute('data-tpln-open'); const x = tplnRowsNow().find(y => tplPfKey(y.c) === k); if (!x) return; _tplPf.pick = k; if (tplnView() === 'shelves') _tplPf.ls = tplnFid(x.c) || ''; _tplPf.view = 'paper'; if (typeof insSelect === 'function') insSelect('tpl-book', k); tplBookRepaint(); });
      const dr = t.closest('[data-tpln-draft]');
      if (dr) return go(() => { const x = tplnRowsNow().find(y => tplPfKey(y.c) === dr.getAttribute('data-tpln-draft')); if (!x) return; const a = tplPfVerbs(x.c).find(y => y.k === 'draft'); if (a && a.run && !a.off) a.run(); });
      const pr = t.closest('#ins-panel [data-tpl-pf]');
      if (pr) return go(() => tplnChoose(pr.getAttribute('data-tpl-pf')));
    }
    const tb = t.closest('[data-tpln-tab]');
    if (tb){ e.preventDefault(); const k = tb.getAttribute('data-tpln-tab');
      if (k === 'list') tplPageSetTab('list'); return; }
    const pa = t.closest('#ins-panel [data-tpl-pf-act]');
    if (pa){ e.preventDefault(); const a = (_tplPf.acts || [])[Number(pa.getAttribute('data-tpl-pf-act'))]; if (a && a.run && !a.off) a.run(); return; }
    if (t.closest('[data-tpln-new]')){ e.preventDefault(); const b = document.getElementById('tpl-new'); if (b && !b.disabled) b.click(); else if (typeof openNewStandard === 'function') openNewStandard(); return; }
    const ch = t.closest('[data-tpln-changed]');
    if (ch){ e.preventDefault(); const st = (() => { const d = tplOverviewData(); const c = tplPfChosen(d); return c ? tplPfStats(c) : null; })();
      if (st && st.ids.length && typeof regShowOnly === 'function'){ if (typeof setView === 'function') setView('register'); regShowOnly(st.ids, i18t('tpln_changed_label')); } }
  });
}
function tplPfPanelPaint(){
  if (typeof insPaintPanel !== 'function' || !tplListIns() || tplPageTab() !== 'book') return;
  const host = document.getElementById('ins-panel'); if (!host) return;
  const d = tplOverviewData(); const card = tplPfChosen(d);
  const base = { seat:'tpl-book', jlPh:i18t('jl_ph_any'), jlHome:i18t('nav_tpl_std'), jlSay:() => tplPfPageSay(d) };
  if ((!card || insLetGone('tpl-book')) && !tplnOn()){ insPaintPanel(Object.assign(base, { c:null, item:null })); return; }
  const read = _tplPf.read && _tplPf.read.key === tplPfKey(card) ? _tplPf.read : null;
  if (typeof window.newLookOn === 'function' && newLookOn()){ const P = tplnPanelBody(); insPaintPanel(Object.assign(base, { item:{ id:P.id }, head:false, solo:true, jlWord:P.word, body:P.body, acts:[] })); return; }
  insPaintPanel(Object.assign(base, { item:{ id:tplPfKey(card) }, head:false, solo:true, jlWord:card.name, body:tplPfJamboHtml(card, read), acts:[] }));
}
/* the head's facts: "24 templates · 41 contracts drafted from them in 12
   months · 9 came back changed" — the same tally the index rows print */
function tplPfHeadFacts(d){
  let used = 0, changed = 0;
  ((d && d.cards) || []).forEach(c => { const s = tplPfStats(c); used += s.used; changed += s.changed; });
  return { n:((d && d.cards) || []).length, used, changed };
}
/* the shelves' summary the book drew before round 21: kept, unused by the page */
function tplBookShelvesHtml(d){
  const cut = _tplBookCut === 'stream' ? 'stream' : 'library';
  /* the four shelves (the "All templates" roll-up is the head's own figure) */
  /* the drawing's order: our own paper, HaTi's, the samples, then theirs */
  const SHELF_ORDER = ['company', 'builtin', 'sample', 'cp'];
  const rank = b => { const i = SHELF_ORDER.indexOf(b.key); return i < 0 ? SHELF_ORDER.length : i; };
  const rows = d.buckets.filter(b => b.sec === cut && b.key !== 'all');
  if (cut === 'library') rows.sort((a, b) => rank(a) - rank(b));
  const dash = '<span class="tpl-bk-none">—</span>';
  const tr = b => `<tr data-tpl-ov-bucket="${_tplEsc(b.key)}" tabindex="0" title="${_tplEsc(i18t('lib_ov_open_in_list'))}">
      <td><span class="tpl-bk-name">${_tplEsc(tplOvBucketLabel(b))}</span>${
        TPL_SHELF_SUB[b.key] ? `<span class="tpl-bk-sub">${_tplEsc(i18t(TPL_SHELF_SUB[b.key]))}</span>` : ''}</td>
      <td class="num">${b.templates ? b.templates : `<span class="tpl-bk-none">${_tplEsc(i18t('lib_bk_none_yet'))}</span>`}</td>
      <td class="num">${b.used ? b.used : dash}</td>
      <td class="num" title="${_tplEsc(tplOvBucketNote(b))}">${b.rate == null ? dash : `<span style="color:${tplOvRateInk(b)}">${Math.round(b.rate * 100)}%</span>`}</td>
    </tr>`;
  const seg = (k, label) => `<button type="button" class="${cut === k ? 'on' : ''}" data-tpl-book-cut="${k}" aria-pressed="${cut === k ? 'true' : 'false'}">${_tplEsc(label)}</button>`;
  const card = `<section class="tpl-bk-card" id="tpl-bk-library">
      <div class="ins-cardhead"><h2 class="ins-cardhead-t">${_tplEsc(cut === 'library' ? i18t('lib_bk_library_t') : i18t('lib_value_stream'))} <span class="ins-cardhead-n">(${_tplEsc(i18tn(cut === 'library' ? 'lib_bk_n_shelves' : 'lib_bk_n_streams', rows.length, { n: rows.length }))})</span></h2>
        <span style="flex:1"></span>
        <span class="tpl-bk-seg" role="group">${seg('library', i18t('lib_bk_shelves'))}${seg('stream', i18t('lib_bk_streams_t'))}</span></div>
      <table class="tpl-bk-table"><thead><tr><th>${_tplEsc(i18t(cut === 'library' ? 'lib_bk_col_shelf' : 'lib_value_stream'))}</th><th class="num">${_tplEsc(i18t('nav_templates'))}</th><th class="num">${_tplEsc(i18t('lib_bk_col_used'))}</th><th class="num">${_tplEsc(i18t('lib_bk_changed'))}</th></tr></thead>
        <tbody>${rows.map(tr).join('')}</tbody></table>
    </section>`;
  const used = `<section class="tpl-bk-side" id="${TPL_OV_IDS.used}">
      <h3 class="tpl-bk-side-h">${_tplEsc(i18t('lib_ov_most_used', { n: d.days }))}</h3>
      ${d.mostUsed.length ? d.mostUsed.map(c => `<button class="tpl-bar" data-tpl-ov-card="${_tplEsc(c.id)}" data-tpl-ov-name="${_tplEsc(c.name)}">
        <span class="tpl-bar-r"><span>${_tplEsc(c.name)}</span><span class="tpl-bar-n">${c.recent}</span></span>
        <span class="tpl-bar-t"><span style="width:${d.peak ? Math.max(6, Math.round(c.recent / d.peak * 100)) : 0}%"></span></span>
      </button>`).join('') : `<p class="tpl-empty">${i18t('lib_ov_most_used_none', { n: d.days })}</p>`}
    </section>`;
  const att = `<section class="tpl-bk-side" id="${TPL_OV_IDS.att}">
      <h3 class="tpl-bk-side-h">${_tplEsc(i18t('lib_ov_attention'))} <span class="ins-cardhead-n">(${d.attention.length})</span></h3>
      ${d.attentionShown.length ? `<div class="tpl-list">${d.attentionShown.map(a => `<div class="tpl-li">
        <span class="tpl-dot${a.rank === 0 ? ' is-amber' : ''}"></span>
        <span style="min-width:0"><span class="tpl-li-t">${_tplEsc(a.name)}</span><span class="tpl-li-s">${_tplEsc(a.why)}</span></span>
        <button class="ui-btn ui-btn-sm tpl-btn-xs" data-tpl-ov-card="${_tplEsc(a.id)}" data-tpl-ov-name="${_tplEsc(a.name)}">${i18t('act_open')}</button>
      </div>`).join('')}</div>` : `<p class="tpl-empty">${i18t('lib_ov_attention_none')}</p>`}
      ${d.attentionMore > 0 ? `<p class="tpl-empty" style="margin-top:var(--s-2)">${i18tn('lib_ov_more', d.attentionMore, { n: d.attentionMore })}</p>` : ''}
    </section>`;
  return `<div class="tpl-book tpl-bk">${card}<div class="tpl-bk-col">${used}${att}</div></div>`;
}

/* A SECTION PRESS REPAINTS THE BOOK AND NOTHING ELSE — yesterday's lesson in
   its own costume: a press that FOLDS may not rebuild the page the reader is
   looking at. The section element itself survives, because sectionWire's one
   listener is bound to it and rebuilding it would take the listener with it. */
function tplBookRepaint(){
  const host=document.querySelector('[data-tpl-sec="book"]');
  if(!host) return;
  /* the index keeps its place under the reader's hand (a press low in a long
     index must not throw it back to the top) */
  /* THE NEW LOOK'S LIST TOO (14 Nov 2026, the flash survey): its standards sit in a scroller with no id, which the
     line above never found; every scroller in the book keeps its place but the paper beside it, which shows the
     paper just picked and starts at its top (keepScrollIn, js/components.js) */
  const li=document.getElementById('tpl-pf-list'); const top=li?li.scrollTop:0;
  const draw=()=>{ host.innerHTML=tplBookHtml(tplOverviewData());
    const hd=document.querySelector('[data-tpln-head]'); if(hd&&tplnOn()){ hd.innerHTML=tplnHeadHtml(tplnRowsNow()); if(typeof paperTabsWire==='function') paperTabsWire(); } };
  if(typeof keepScrollIn==='function') keepScrollIn(host, draw, '.tpl-pf-paper, .tpl-pf-paper *'); else draw();
  const li2=document.getElementById('tpl-pf-list'); if(li2&&top) li2.scrollTop=top;
  tplBookWire(host);
  tplPfAfterPaint();
}
/* After the book paints: the marks under the chosen paper's clauses (read
   off the sheet as drawn), then Jambo's panel, which says what they found. */
function tplPfAfterPaint(){
  if(typeof document==='undefined') return;
  const card=tplPfChosen(tplOverviewData());
  try{ tplPfMarksPaint(card); }catch(e){ if(typeof console!=='undefined') console.warn('book: marks failed', e); }
  try{ tplPfPanelPaint(); }catch(e){ if(typeof console!=='undefined') console.warn('book: panel failed', e); }
  try{ tplnQuotesFill(); }catch(e){ if(typeof console!=='undefined') console.warn('book: quotes failed', e); }
}
/* The book's own doors, bound on its host each paint (the rows are rebuilt):
   a shelf row lands on the Templates list narrowed to it; the switch flips
   Shelves | Value streams and repaints the book alone. */
function tplBookWire(host){
  if(!host) return;
  /* PAPER FIRST (round 21): an index row chooses (and Jambo's panel holds it
     again after ‹ Jambo); a shelf's line opens or folds it; the find box
     narrows the index (the caret kept); the chosen template's doors are its
     own verbs */
  /* the list's place is held from the press's very start: choosing the row (insSelect) moves the panel beside it
     before the book is drawn again (the flash survey, 14 Nov 2026) */
  host.querySelectorAll('[data-tpl-pf]').forEach(b=>b.addEventListener('click',()=>{ const k=b.getAttribute('data-tpl-pf');
    if(tplnOn()){ tplnChoose(k); return; }
    _tplPf.pick=k;
    const go=()=>{ if(typeof insSelect==='function') insSelect('tpl-book',k); tplBookRepaint(); };
    if(typeof keepScrollIn==='function') keepScrollIn(host, go, '.tpl-pf-paper, .tpl-pf-paper *'); else go(); }));
  host.querySelectorAll('[data-tpl-pf-shelf]').forEach(b=>b.addEventListener('click',()=>{ const k=b.getAttribute('data-tpl-pf-shelf');
    _tplPf.open[k]=b.getAttribute('aria-expanded')!=='true'; tplBookRepaint();
    const again=document.querySelector(`[data-tpl-pf-shelf="${k}"]`); if(again) try{ again.focus({ preventScroll:true }); }catch(_){ globalThis.hatiQuiet?.('views/library:tplBookWire (1)', _); } }));
  host.querySelectorAll('[data-tpl-pf-act]').forEach(b=>b.addEventListener('click',()=>{ const a=(_tplPf.acts||[])[Number(b.getAttribute('data-tpl-pf-act'))]; if(a&&a.run&&!a.off) a.run(); }));
  const q=host.querySelector('[data-tpl-pf-q]');
  if(q) q.addEventListener('input',()=>{ _tplPf.q=q.value; const at=q.selectionStart; tplBookRepaint(); const n=document.querySelector('[data-tpl-pf-q]'); if(n){ n.focus(); try{ n.setSelectionRange(at,at); }catch(_){ globalThis.hatiQuiet?.('views/library:tplBookWire (2)', _); } } });
  host.querySelectorAll('[data-tpl-book-cut]').forEach(b=>b.addEventListener('click',()=>{
    _tplBookCut=b.getAttribute('data-tpl-book-cut'); tplBookRepaint(); }));
  host.querySelectorAll('tr[data-tpl-ov-bucket]').forEach(tr=>{
    tr.addEventListener('click',()=>tplGoBucket(tr.getAttribute('data-tpl-ov-bucket')));
    tr.addEventListener('keydown',e=>{ if(e.key==='Enter') tplGoBucket(tr.getAttribute('data-tpl-ov-bucket')); });
  });
  host.querySelectorAll('[data-tpl-ov-card]').forEach(b=>b.addEventListener('click',()=>tplGoList(b.getAttribute('data-tpl-ov-name'))));
}
/* ONE LISTENER EACH, armed once at load, reading the live page at press time:
   Jambo's chips beside the book, and a "came back changed" mark — on the
   book's paper or the builder's — which opens the contracts it counts on the
   Contracts list, landing on the first. */
if(typeof document!=='undefined' && typeof window!=='undefined' && !window._tplPfWired){
  window._tplPfWired=true;
  document.addEventListener('click',e=>{
    const t=e.target; if(!t||!t.closest) return;
    const chip=t.closest('[data-tpl-pf-chip]');
    if(chip){ const c=(_tplPf.chips||[])[Number(chip.getAttribute('data-tpl-pf-chip'))]; if(c&&typeof c.run==='function') c.run(); return; }
    const mk=t.closest('[data-tpl-mk-changed]');
    if(mk){ const ids=String(mk.getAttribute('data-tpl-mk-changed')||'').split(',').filter(Boolean);
      if(!ids.length||typeof regShowOnly!=='function') return;
      const name=(document.querySelector('.tpl-pf-hl h2')||document.querySelector('.tb-tname .v')||{}).textContent||'';
      const go=()=>{ regShowOnly(ids, i18t('lib_pf_changed_list',{ name:String(name).replace(/\s+/g,' ').trim(), s:mk.getAttribute('data-tpl-mk-cat')||'' }));
        if(typeof jlLand==='function') jlLand('list'); else if(typeof landOn==='function') landOn('#ct-place .igw-card, #reg-tbody tr[data-row]',{ block:'nearest' }); };
      if(document.getElementById('tb-page')&&typeof tbLeave==='function') tbLeave(go); else go();
    }
  });
}

function tplOverviewHtml(d){
  /* ---- THE CARD, THE ROWS AND THE PANELS ARE LIFTED (19 Sep 2026) ----
     Everything this function used to build inline now lives above it at
     module scope, because the book tab draws the same buckets and two copies
     of that markup is how two screens come to disagree. The arrangement below
     is this wall's own and is unchanged: the two rail captions, one grid so
     every card is one width, and the two panels in a right-hand column. */
  const HEAD=TPL_OV_HEAD;
  /* ---- TWO SECTIONS, THE RAIL'S OWN ----
     Library first, then Value stream, under the rail's own two captions and
     read through the same keys, so the wall and the rail cannot come to call a
     category by different names. The heading spans the wall (grid-column:1/-1)
     so ONE grid governs every card's width — a grid per section would draw
     wider cards in the shorter one.

     NOTHING IS WITHHELD AND THERE IS NO "N MORE". This wall is a bounded
     handful of summary cards rather than a card per template, so the fit that
     used to decide how many of 47 to show has nothing to decide — see the
     note at tplOvFit, which is why it now stands down. */
  const SECTIONS=[['library','lib_library'],['stream','lib_value_stream']];
  const bandHtml=key=>`<div class="tpl-ov-band" style="grid-column:1/-1;display:flex;align-items:baseline;gap:var(--s-2);margin:var(--s-2) 0 0">
    <span style="${HEAD}">${i18t(key)}</span></div>`;
  const buckets=Array.isArray(d.buckets)?d.buckets:[];
  const wall=SECTIONS.map(([sec,key])=>{
    const own=buckets.filter(b=>b.sec===sec);
    return own.length ? bandHtml(key)+own.map(tplOvCardHtml).join('') : '';
  }).join('');
  return `
  <div class="tpl-ov" style="display:grid;gap:var(--s-4);align-items:start">
    <div>
      <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:10px">
        <span style="font-size:var(--t-meta);color:var(--color-neutral-600)">${i18tn('lib_ov_head',d.total,{n:d.total})}</span>
        <span style="font-size:var(--t-meta);color:var(--color-neutral-600)">·</span>
        <span style="font-size:var(--t-meta);color:var(--color-neutral-600)">${i18t('lib_ov_coverage',{checked:d.checked,open:d.unchecked})}</span>
      </div>
      <div class="tpl-ov-cards" id="tpl-ov-cards" style="display:grid;gap:var(--s-3)">${wall}</div>
    </div>
    ${tplOvPanelsHtml(d)}
  </div>`;
}

/* THE TAB IS PER SITTING, IN MEMORY — the Settings page's own rule: a stored
   tab lands a reader somewhere unrelated a week later. */
/* THE BOOK JOINS THE ROW (Young ruled it 19 Sep 2026, off "The Template Book"
   artifact), AND THE OVERVIEW LEAVES IT THE SAME DAY (Young: *"delete the
   templates overview page"*). TWO TABS, TWO QUESTIONS: the book answers WHAT
   HAVE WE GOT, the list is the list. */
const TPL_PAGE_TABS=['book','list'];
let _tplPageTab=null;
/* ---- THE LANDING IS THE FIRST TAB, WHICH IS THE BOOK (Young ruled it
   20 Sep 2026: *"when you Navigate to the templates page, you should First
   Land in the first tab which in this case its The Book"*) ----

   THIS REVERSES 18 SEP 2026, whose reasoning is kept below because it is what
   makes the reversal safe rather than a swing back: it says the overview
   "carries 44 pressable things and not ONE of them is a verb", and landing a
   reader on a screen that cannot act is the cost. THE SCREEN THAT ARGUMENT WAS
   ABOUT NO LONGER EXISTS — the overview tab was deleted on 19 Sep and the BOOK
   replaced it, and the book's cards are doors: each one presses `tplGoBucket`,
   which lands on the table already narrowed to that bucket. The tab a reader
   arrives on now answers "what have we got" AND carries the way to the verbs.

   IT READS `TPL_PAGE_TABS[0]`, NEVER THE WORD 'book'. The owner's ruling is
   "the first tab", so the fallback is the list's own first entry — reorder the
   row and the landing follows it, with no second place to remember.

   It read: THE LANDING IS THE LIBRARY (Young confirmed 18 Sep 2026). THIS
   REVERSES 25 AUG 2026, which asked for "Templates overview" to be the first
   tab. Both tabs stay and the overview keeps everything it reads; what changes
   is which one you arrive on. MEASURED on the running page: the overview
   carries 44 pressable things and not ONE of them is a verb — Use, Open, Edit,
   blanks, bulk, versions and delete all live on the other tab, by its own
   design ("the overview acts on nothing"). Landing a reader on the one screen
   in the section that cannot do anything is the cost this reverses. */
/* A REFRESH LANDS WHERE YOU WERE (Young, 28 Sep 2026): what this page keeps
   across a reload, read by placeSave and put back by placeResume (js/app.js)
   BEFORE the first paint. */
/* …and, since the Legora head (Part 8), the words in each tab's box and the
   list's pile and chips (a question being typed is not kept: it narrows
   nothing, so the page's own query is empty while it stands) */
function tplPlace(){ return { tab:tplPageTab(), pick:_tplPf.pick||null, open:Object.assign({}, _tplPf.open||{}), view:tplnView(), ls:String(_tplPf.ls||''), lq:String(_tplPf.lq||''), lf:_tplPf.lf==='ready'?'ready':'',
  bq:String(_tplPf.q||''), list:{ group:_tplPage.group, kind:_tplPage.kind||'all', stream:_tplPage.stream||null, q:String(_tplPage.q||'') } }; }
/* A REFRESH LANDS AT THE SAME SPOT: the tab, and on the book the template
   that was up and the shelves the reader opened or folded */
function tplPlacePut(p){ if(p&&TPL_PAGE_TABS.includes(p.tab)) _tplPageTab=p.tab;
  if(p&&typeof p.pick==='string') _tplPf.pick=p.pick;
  if(p&&p.open&&typeof p.open==='object') _tplPf.open=Object.fromEntries(Object.entries(p.open).filter(([k])=>TPL_PF_SHELVES.includes(k)).map(([k,v])=>[k,!!v]));
  if(p&&typeof p.bq==='string') _tplPf.q=p.bq;
  if(p&&['shelves','list','paper'].includes(p.view)) _tplPf.view=p.view;
  if(p&&typeof p.ls==='string') _tplPf.ls=p.ls;
  if(p&&typeof p.lq==='string') _tplPf.lq=p.lq;
  if(p) _tplPf.lf=p.lf==='ready'?'ready':'';
  const L=p&&p.list;
  if(L&&typeof L==='object'){
    if(['all','company','cp','builtin','sample',...TPL_PILES].includes(L.group)) _tplPage.group=L.group;
    if(['all','company','cp','builtin','sample'].includes(L.kind)) _tplPage.kind=L.kind;
    if(L.stream==null||typeof L.stream==='string') _tplPage.stream=L.stream||null;
    if(typeof L.q==='string') _tplPage.q=L.q;
  } }
function tplPageTab(){ return TPL_PAGE_TABS.includes(_tplPageTab)?_tplPageTab:TPL_PAGE_TABS[0]; }
/* A tab press is CLASS AND HIDDEN FLIPS, never a re-render: the table holds a
   search box the reader may be typing into, and both doors below (a card, the
   "see all") set that box before switching. */
function tplPageSetTab(k){
  if(!TPL_PAGE_TABS.includes(k)) return;
  /* THE TABLE HAS NO DOOR IN THE NEW LOOK (Shelves, then the Legora way, 17 Nov 2026): its doors open the list */
  if(k==='list'&&tplnOn()){ _tplPf.view='list'; _tplPf.ls=''; _tplPf.lf=''; _tplPf.pick=null; k='book'; _tplPageTab='book'; tplBookRepaint(); }
  _tplPageTab=k;
  /* a tab of the classic row says it is selected; a press of the page's
     switch (the Legora head) says it is pressed, as List | Wall does */
  document.querySelectorAll('[data-tpl-tab]').forEach(t=>{
    const on=t.getAttribute('data-tpl-tab')===k;
    t.classList.toggle('on',on); t.setAttribute(t.getAttribute('role')==='tab'?'aria-selected':'aria-pressed',on?'true':'false');
  });
  document.querySelectorAll('[data-tpl-sec]').forEach(s=>{ s.hidden=s.getAttribute('data-tpl-sec')!==k; });
  document.querySelectorAll('[data-tpl-head]').forEach(s=>{ s.hidden=s.getAttribute('data-tpl-head')!==k; });
  /* the page's ONE switch goes with the head on show (moved, never drawn
     twice: its listeners go with it) */
  const seg=document.querySelector('.tpl-band .paper-seg'), seat=document.querySelector(`[data-tpl-head="${k}"] > [data-lh-seat]`);
  if(seg&&seat&&seg.parentNode!==seat) seat.insertBefore(seg, seat.firstChild);
  /* ONE PANEL FOR THE PAGE: it says what the tab now showing holds — the
     book's chosen template, or the list's chosen row (its own painter) */
  if(document.getElementById('ins-panel')){
    if(k==='book') tplPfPanelPaint();
    else { const host=document.getElementById('tpl-rows'); if(host&&host.closest&&host.closest('.tpl-ins')) tplInsPaint(host); }
  }
}
/* THE TWO TABS WORK TOGETHER HERE. A card, an attention row and a bar all
   land on the same door: switch to the table, narrowed to that template.
   THE NARROWING SAYS SO AND OFFERS THE WAY BACK by construction — it is the
   table's own search box, filled with the name in plain sight, and emptying
   it is the way back. */
function tplGoList(name){
  if(tplnOn()){ _tplPf.view='list'; _tplPf.ls=''; _tplPf.lf=''; _tplPf.pick=null; _tplPf.lq=String(name||''); _tplPageTab='book'; tplBookRepaint(); tplnBoxBack(); return; }
  _tplPage.q=String(name||''); _tplPage.group='all'; _tplPage.stream=null; _tplPage.showAll=false;
  tplPageSetTab('list');
  const box=document.getElementById('tpl-search');
  if(box) box.value=_tplPage.q;
  tplPagePaintRows();
  /* the list head shows the words a door wrote (lhBoxSet) and counts its
     piles and chips again for the cuts it reset */
  if(typeof lhBoxSet==='function') lhBoxSet(TPL_LH_LIST, _tplPage.q);
  if(typeof lhHeadSync==='function') lhHeadSync(TPL_LH_LIST);
  try{ box?.focus(); }catch(_){ globalThis.hatiQuiet?.('views/library:tplGoList', _);}
}

/* ---- AND A CATEGORY CARD LANDS ON ITS OWN NARROWING ----
   (owner-asked 29 Aug 2026, with the card wall.) The template cards narrowed
   the table by NAME through the search box; a CATEGORY narrows it by the
   table's own two filters — the library rail and the stream rail — which is
   what those cards are made of.

   THE NARROWING SAYS SO AND OFFERS THE WAY BACK BY CONSTRUCTION, exactly as
   the search box did: the rail draws the pressed row lit, and "All templates"
   at the top of it is the way back. The search box is CLEARED, so the two
   narrowings can never stack into a list nobody can explain.

   ONE KEY, PARSED ONCE: 'stream:<id>' is a stream and anything else is a
   library, which is the shape the data hands over. An unknown key falls
   through to the whole book rather than to an empty table — a door that lands
   on nothing looks exactly like a broken one. */
function tplGoBucket(key){
  const k=String(key||'');
  if(tplnOn()){ _tplPf.view='list'; _tplPf.ls=k.startsWith('stream:')?k.slice(7):''; _tplPf.lf=''; _tplPf.lq=''; _tplPf.pick=null; _tplPageTab='book'; tplBookRepaint(); return; }
  const stream=k.startsWith('stream:')?k.slice(7):null;
  _tplPage.q='';
  _tplPage.stream=stream;
  const kind=['company','cp','builtin','sample'].includes(k)?k:'all';
  if(tplListIns()){ _tplPage.group='all'; _tplPage.kind=kind; }
  else { _tplPage.kind='all'; _tplPage.group=stream?'all':(['all','company','cp','builtin','sample'].includes(k)?k:'all'); }
  _tplPage.showAll=false;
  tplPageSetTab('list');
  const box=document.getElementById('tpl-search'); if(box) box.value='';
  /* THE RAIL IS WHAT SAYS WHICH NARROWING IS ON, so it is repainted with the
     rows. renderTemplatesPage rebuilds the page and re-reads _tplPage, which
     is what lights the pressed rail row. */
  renderTemplatesPage();
}

/* ---- THE FIT STANDS DOWN, AS A STUB RATHER THAN A DELETION ----
   It measured how many template cards fitted and redrew the wall to fill the
   screen. The wall is category cards now and every one of them draws, always,
   which fills the screen better than any slice of them did. It is left as a
   named no-op because it is published on window and called from
   renderTemplatesPage — this file's own convention, so a third caller cannot
   bring a cap back through a door nobody remembered. */
function tplOvFit(){}
function renderTemplatesPage(){
  const rows=tplPageRows();
  const counts=rows.reduce((m,r)=>{m[r.kind]=(m[r.kind]||0)+1;return m;},{});
  const total=rows.length;
  const lib=(typeof tplLibAll==='function')?tplLibAll():{canManage:false,loaded:true};
  const canManage=tplCanManage();
  /* SHELVES, THEN THE LEGORA WAY (17 Nov 2026): in the new look the book carries the whole page — the head says the
     step, the filter line is the book's own, and the table has no door */
  const T5=tplnOn();
  if(T5&&_tplPageTab==='list') _tplPageTab='book';
  const tab=tplPageTab();
  const ov=tplOverviewData();
  const hf=tplPfHeadFacts(ov);
  const stdN=paperStandardsCount();
  const INS=tplListIns();
  if(INS && !TPL_PILES.includes(_tplPage.group) && _tplPage.group!=='all'){ _tplPage.kind=_tplPage.group; _tplPage.group='all'; }
  _tplAttn=Object.fromEntries((ov.attention||[]).map(a=>[a.kind+':'+a.id,a.why]));
  /* THE LEGORA HEAD (Part 8) where the inspector fits: the two tabs' heads
     are registered before they are drawn, and the book's own find box gives
     way to the head's (the classic shape keeps its own) */
  _tplHeadBox=INS&&typeof lhHtml==='function'&&typeof lhRegister==='function';
  if(_tplHeadBox) tplLhReg(ov);
  /* Counted off the SAME rows the table draws, so a pile's number and its
     list can never disagree. */
  const pile={ ready:0, writing:0, attention:0 };
  for(const r of rows){ const k=tplRowPile(r); if(k in pile) pile[k]++; if(tplRowWants(r)) pile.attention++; }
  /* The count takes its own ink where the pile means something is owed —
     amber for work started, ruby for something going wrong — and the plain
     label shade everywhere else. A live pile keeps the accent, as it did. */
  /* ════ WHICH ROW IS LIT IS A CLASS, NEVER AN INLINE COLOUR (19 Sep 2026)
     It was three inline declarations computed at BUILD time from
     `_tplPage.group`, which is why pressing a filter had to rebuild the whole
     page to restyle one button — see tplPageRefilter. As a class the lit
     state is a flip, and `.on` can then be moved by a painter that touches
     nothing else. The tone a count takes when its pile is NOT live is still
     the caller's (amber for work started, ruby for something wrong), so it
     rides as a custom property the class can override. */
  const railIt=(key,label,n,tone)=>`<button data-tpl-group="${key}" class="tpl-rail${_tplPage.group===key?' on':''}"${tone&&n?` style="--tpl-rail-n:${tone}"`:''}>
    <span style="flex:1">${label}</span><span class="tpl-rail-n">${n}</span></button>`;
  const streamIt=f=>`<button data-tpl-stream="${f.id}" class="tpl-rail tpl-rail-s${_tplPage.stream===f.id?' on':''}">
    <span style="flex:none;width:3px;height:12px;background:${folderColor(f.id)}"></span><span style="flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_tplEsc(tplShortStream(f.name))}</span></button>`;
  /* THE RAIL'S HEADS ARE THE REFERENCE'S .sec-label (21 Sep 2026): the
     product's micro caps, not mono. Dressed by .tpl-railcol .tpl-sec-label. */
  const HEAD='';
  /* NO SENTENCE UNDER THE TITLE and none under the tabs (owner-asked 25 Aug
     2026, "remove these explanations below the headers in all pages where the
     explanation is there"). This page owns its own header, so the sweep that
     emptied the shell's subtitle never reached it; a tab row with a .st-tabsub
     under it would put the same sentence back one line lower. */
  document.getElementById('content').innerHTML=`
  <div class="view-enter sap-page tpl-page${T5?' is-tpln5':''}" data-ins-page="templates" data-ins="${INS?'1':'0'}" style="padding:var(--page-pad);padding-bottom:var(--tpl-pb,var(--page-pad))">
    <div class="sap-band tpl-band ph-card">
    ${''/* the card's title row (.ph-top, 19 Oct 2026): the 12px and the hairline
           under it are the one rule every head card wears, so the tabs stand
           where every head's second row does */}
    <div class="ph-top" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
      ${''/* THE TITLE'S INK SITS WHERE EVERY OTHER PAGE'S DOES. The row is
            centre-aligned for the acts beside it, and a 20px title centred
            against a 28px button lands 3px lower than the shared header's —
            MEASURED, and it is exactly the spread the owner reported on
            25 Aug. Home answers this the same way, by taking one element out
            of the row's alignment rather than by moving the row. */}
      ${T5?`<div class="tpln5-head" data-tpln-head>${tplnHeadHtml(tplnRowsNow())}</div>`:`<div class="tpl-hd-row" style="min-width:0;align-self:flex-start"><h1 style="margin:0;font-family:var(--font-title);font-size:var(--ph-title-size,20px);font-weight:var(--ph-title-w,var(--w-title-serif));letter-spacing:-.005em;color:var(--color-text);line-height:1.2">${i18t('nav_tpl_std')}<span class="tpl-hd-n">${esc(i18tn('lib_pf_h_n',hf.n,{n:hf.n}))}</span></h1>
      ${''/* ROUND 21 AS DRAWN (the owner's "build all the gaps", 18 Oct 2026):
             the page's facts are ONE LINE beside its name — "41 contracts
             drafted from them in 12 months · 9 came back changed" — where the
             book's three figures stood; the same tally the index rows print
             (tplPfHeadFacts → tplPfTally). tplBookGlanceHtml is kept, unused. */}
      <span class="tpl-hd-sub" data-tpl-hd-sub>${esc(i18tn('lib_pf_h_sub',hf.used,{n:hf.used,c:hf.changed}))}</span>
      ${''/* THE ARTIFACT'S OWN LINE under the title (Young, 21 Sep 2026: "exactly
             what is in the artifact") — this REVERSES the 25 Aug "no sentence
             under the title" for this page on the owner's later word. */}
      ${''/* NO LINE UNDER THE TITLE (SAP benchmark, batch 2): the drawing puts
             the book's three figures there instead — they are the page's
             facts. lib_templates_sub is inert. */}</div>
      <span style="flex:1"></span>`}
      ${''/* ONE BUTTON (Young's go on "One Door to Standards", 24 Sep 2026).
             "Convert a document" is gone from beside it again — reversing the
             second pass of 21 Sep, which put it back as a proxy because the
             reference drew both. It was never a sibling act: converting a
             document is one of the three starts behind this button ("From a
             template you have" → Upload a file), where the document is now
             COPIED rather than re-typed. `lib_convert_document` is STALE on
             this page, inert in both books. */}
      ${''/* THE ONE DOOR (owner, 14 Nov 2026): in the new look a new standard starts on the New agreement page's From
             scratch tab, so Our paper is the library only and carries no New standard contract button */}
      ${canManage&&!(typeof newLookOn==='function'&&newLookOn())?`<button id="tpl-new" class="ui-btn ui-btn-primary" ${
        ((typeof newPaperBlocked==='function'&&newPaperBlocked())?` disabled title="${esc(i18t('np_refused'))+' '+esc(i18t('np_refused_ask'))}"`:'')
      }>${(typeof window!=='undefined'&&window.plusLed?window.plusLed(i18t('lib_new_template')):i18t('lib_new_template'))}</button>`:''}
    </div>
    ${''/* THE LIST HEAD UNDER THE TITLE ROW, one per tab and flipped with it
           (tplPageSetTab flips [data-tpl-head]): the book's box; the list's
           box, piles and chips; the page's switch at the box's right */}
    ${T5?'':_tplHeadBox?(()=>{ const seg=paperSegHtml(tab,'templates',{ book:hf.n, list:rows.length, standards:stdN });
      /* ONE switch on the page, in the head on show (tplPageSetTab moves it) */
      return `<div data-tpl-head="book"${tab==='book'?'':' hidden'}>${paperLhHtml(TPL_LH_BOOK,{ frame:'rows' },tab==='book'?seg:'')}</div>
    <div data-tpl-head="list"${tab==='list'?'':' hidden'}>${paperLhHtml(TPL_LH_LIST,{ frame:'rows' },tab==='list'?seg:'')}</div>`; })():`
    <div class="st-tabs tpl-tabs" role="tablist">
      ${''/* "Templates overview" was HERE and is gone (19 Sep 2026). See the
             note on tplHealthData: the card it drew is kept, unreferenced. */}
      <button class="st-tab${tab==='book'?' on':''}" data-tpl-tab="book" role="tab" aria-selected="${tab==='book'?'true':'false'}">${i18t('lib_tab_book')}<span class="st-tab-n">${hf.n}</span></button>
      <button class="st-tab${tab==='list'?' on':''}" data-tpl-tab="list" role="tab" aria-selected="${tab==='list'?'true':'false'}">${i18t('nav_templates')}<span class="st-tab-n">${rows.length}</span></button>
      ${''/* Our standards was this page's third tab until 17 Nov 2026: it is a page of its own now (the Ladder; the owner answered "Remove it") */}
    </div>`}
    </div>

    ${''/* TWO SECTIONS, NOT THREE. The health card (tplHealthHtml) and the
           card wall (tplOverviewHtml) are both still built and both have no
           caller — see the note above tplHealthData for why neither was
           deleted. */}

    ${''/* THE BOOK. ONE READING: `ov` is tplOverviewData's answer, already
           taken above for the attention list the table's rows print, and
           read here rather than asked for a second time. */}
    <section data-tpl-sec="book" ${tab==='book'?'':'hidden'}>${tplBookHtml(ov)}</section>

    <section data-tpl-sec="list" ${tab==='list'?'':'hidden'}>
    ${INS?`<div class="ins-body tpl-ins">
      <section class="ins-card" aria-label="${_tplEsc(i18t('nav_templates'))}">
        ${''/* the piles are the list head's tab row now (Part 8), the card
               head's "Ready to use (N)" with them; the card is the quiet
               table and its foot */}
        <div class="ins-scroll" id="tpl-rows"></div>
        <div class="tpl-foot" data-tpl-foot></div>
      </section>
    </div>`:`
    <div class="tpl-cols" style="display:grid;gap:var(--s-4);align-items:start">
      <div class="tpl-railcol">
        <div class="tpl-sec-label" style="${HEAD}">${i18t('lib_show_me')}</div>
        ${railIt('ready',i18t('lib_pile_ready'),pile.ready)}
        ${railIt('writing',i18t('lib_pile_writing'),pile.writing,'var(--st-amber-fg)')}
        ${railIt('attention',i18t('lib_pile_attention'),pile.attention,'var(--st-ruby-fg)')}
        ${railIt('all',TPL_GROUP_LABEL.all,total)}
        <div class="tpl-sec-label" style="${HEAD}">${i18t('lib_where_from')}</div>
        ${railIt('company',TPL_GROUP_LABEL.company,counts.company||0)}
        ${railIt('cp',TPL_GROUP_LABEL.cp,counts.cp||0)}
        ${railIt('builtin',TPL_GROUP_LABEL.builtin,counts.builtin||0)}
        ${railIt('sample',TPL_GROUP_LABEL.sample,counts.sample||0)}
        <div class="tpl-sec-label" style="${HEAD}">${i18t('lib_value_stream')}</div>
        ${Object.values(FOLDERS).map(streamIt).join('')}
        <!-- Our standards used to hang off this rail, because the clause
             library and playbook had no door of their own. They have one now,
             under Administration, and a governance screen with two homes is
             the fault WO N1 removed — so the rail no longer carries it. -->
      </div>
      <div style="background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius-lg);overflow:hidden">
        <div style="display:flex;align-items:center;gap:var(--s-3);padding:10px 14px;border-bottom:1px solid var(--color-divider)">
          <label class="tpl-search">${icon('search','w-3.5 h-3.5')}<input id="tpl-search" type="search" placeholder="${i18t('lb_search_templates')}" autocomplete="off" value="${_tplEsc(_tplPage.q)}"/></label>
          <span id="tpl-count" style="font-size:var(--t-label);color:var(--color-neutral-600);margin-left:4px"></span>
        </div>
        <div id="tpl-rows" style="overflow-x:auto"></div>
      </div>
    </div>`}
    </section>
    ${''/* JAMBO'S PANEL IS THE PAGE'S, not the list's (round 21: the book draws
           it beside the chosen template's paper): ONE panel at the window's
           edge, painted by whichever tab is showing — the book's template
           (tplPfPanelPaint) or the list's row (tplInsPaint). */}
    ${INS?`<aside id="ins-panel" class="ins-panel" aria-label="${_tplEsc(i18t('lib_panel_label'))}"></aside>`:''}
  </div>`;
  tplPagePaintRows();
  tplOvFit();
  /* THE SECTION GRAMMAR'S ONE LISTENER, bound to the book's own host so a
     press on a section head repaints THIS page and nothing else. The grammar
     does not guess at a painter; the caller hands it one. */
  tplBookWire(document.querySelector('[data-tpl-sec="book"]'));
  /* the book's marks and, on the book's tab, Jambo's panel beside it */
  tplPfAfterPaint();
  document.querySelectorAll('[data-tpl-tab]').forEach(b=>b.addEventListener('click',()=>tplPageSetTab(b.getAttribute('data-tpl-tab'))));
  paperTabsWire();
  /* Every door on the overview lands on the same one: the table, narrowed to
     the template that was pressed. A card, an attention row and a bar are
     three drawings of one act, so they share one handler and one selector. */
  /* (the book's shelf rows and its two cards are wired by tplBookWire above;
     a shelf narrows by the list's own rails, a template by name — two doors
     because they are two acts) */
  document.getElementById('tpl-ov-all')?.addEventListener('click',()=>{
    _tplPage.q=''; _tplPage.group='all'; _tplPage.stream=null; _tplPage.showAll=true;
    tplPageSetTab('list');
    const box=document.getElementById('tpl-search'); if(box) box.value='';
    tplPagePaintRows();
  });
  /* THE CLASSIC SHAPE'S OWN PRESSES (its rail and its box). Where the Legora
     head is drawn, its ONE delegated listener (js/views/listhead.js) takes
     the piles, the chips and the box — each press ends in the spec
     tplLhReg registered — so nothing is bound here a second time. */
  if(!_tplHeadBox){
  document.querySelectorAll('[data-tpl-group]').forEach(b=>b.addEventListener('click',()=>{
    _tplPage.group=b.getAttribute('data-tpl-group'); _tplPage.showAll=false; tplPageRefilter(); }));
  document.querySelectorAll('[data-tpl-stream]').forEach(b=>b.addEventListener('click',()=>{
    const v=b.getAttribute('data-tpl-stream');
    _tplPage.stream=_tplPage.stream===v?null:v; tplPageRefilter(); }));
  document.getElementById('tpl-search')?.addEventListener('input',e=>{ _tplPage.q=e.target.value; tplPagePaintRows(); });
  }
  if(INS && typeof insWatchWidth==='function') insWatchWidth();
  document.getElementById('tpl-new')?.addEventListener('click',tplNewMenu);
  /* Company templates come from the server cache; the first visit renders
     before it is warm, so refresh and repaint the rows when the list moves. */
  /* ---- A FAILED FETCH MUST NOT ASK FOR ANOTHER RENDER ----
     This read `changed || !lib.loaded`, and a failed load never sets `loaded`
     — so one bad response re-rendered the page, which re-fetched, which failed,
     for ever, as fast as the round trip allowed. tplLibRefresh answers `null`
     on a failure now, which is neither "changed" nor "still not loaded": the
     page stops, and SAYS SO rather than looping in silence. */
  if(API_MODE()&&typeof tplLibRefresh==='function')
    tplLibRefresh().then(changed=>{
      if(state.view!=='templates') return;
      if(changed===null){ if(window.toast) toast(i18t('lb_templates_load_failed'),'warn'); return; }
      if(changed||!lib.loaded) renderTemplatesPage();
    }).catch(err => globalThis.hatiQuiet?.('views/library:renderTemplatesPage', err));
  setActiveNav('templates');
}

/* ════ TEMPLATES & STANDARDS — ONE PAGE, ONE DOOR (the process review,
   4 Oct 2026) ════
   The paper and the rulebook it is checked against had two rail doors and two
   pages. They are one page now: the Book, the Templates list and Our
   standards are its three tabs, under one name. A DOOR MERGE, NOT A REWRITE —
   Our standards is still renderPlaybookPage, under its own view id
   ('playbook'), so every link that opened it lands on its tab, a refresh
   comes back to it (the view is what placeSave records), and its own tab row
   (clause library · playbook · deviations) sits under this one as its
   sub-tabs. PAPER_TABS is the one list; the Templates page draws the first
   two itself, and the standards page draws all three with its own lit. */
const PAPER_TABS=['book','list'];
/* EACH TAB CARRIES ITS COUNT (round 21 as drawn: "The book 24 · Templates 24
   · Our standards 6"), the number of what the tab's own list opens on: every
   template in the book, the list's first pile (Ready to use), and Our
   standards' own count (sdData's clauses: the clause library). */
function paperStandardsCount(){ try{ return (typeof clauseLibrary==='function')?(clauseLibrary()||[]).length:null; }catch(_){ globalThis.hatiQuiet?.('views/library:paperStandardsCount', _); return null; } }
function paperTabCounts(){
  let book=null, list=null;
  try{ const rows=tplPageRows(); book=tplOverviewData().cards.length; list=rows.length; }catch(_){ globalThis.hatiQuiet?.('views/library:paperTabCounts', _);}
  return { book, list, standards:paperStandardsCount() };
}
function paperTabsHtml(lit, tight){
  const lbl={ book:i18t('lib_tab_book'), list:i18t('nav_templates'), standards:i18t('nav_our_standards') };
  const n=paperTabCounts();
  return `<div class="st-tabs paper-tabs" role="tablist" style="${tight?'margin-bottom:0;flex:none':'margin-bottom:var(--s-2)'}">${PAPER_TABS.map(k=>
    `<button class="st-tab${k===lit?' on':''}" data-paper-tab="${k}" role="tab" aria-selected="${k===lit?'true':'false'}">${esc(lbl[k])}${n[k]!=null?`<span class="st-tab-n">${n[k]}</span>`:''}</button>`).join('')}</div>`;
}
/* THE PAGE'S SWITCH, THE LEGORA WAY (Part 8): the same three parts, drawn at
   the head's right as Contracts draws List | Wall (.reg-seg, pressed rather
   than selected), each with its count. ONE builder for both views: on the
   Templates page its first two are that page's own flips (data-tpl-tab), on
   Our standards all three change the view (data-paper-tab); all three are
   always drawn, whatever they count. */
function paperSegHtml(lit, here, counts){
  const lbl={ book:i18t('lib_tab_book'), list:i18t('nav_templates'), standards:i18t('nav_our_standards') };
  const n=counts||paperTabCounts();
  return `<div class="reg-seg paper-seg" role="group" aria-label="${esc(i18t('nav_tpl_std'))}">${PAPER_TABS.map(k=>{
    const on=k===lit, attr=(here==='templates'&&k!=='standards')?`data-tpl-tab="${k}"`:`data-paper-tab="${k}"`;
    return `<button type="button" class="${on?'on':''}" ${attr} aria-pressed="${on?'true':'false'}">${esc(lbl[k])}${n[k]!=null?`<span class="n">${esc(String(n[k]))}</span>`:''}</button>`; }).join('')}</div>`;
}
/* THE HEAD WITH THE SWITCH AT THE BOX'S RIGHT: the ONE list head as
   lhHtml draws it, the switch its first child (placed by CSS on the box's
   line). Not on the title's line: there it pushed the page's facts onto a
   second line, so this head's line sat lower than every other page's
   (pages-read-alike 8). lhHeadSync redraws only the tab and chip rows, so the
   switch and the listeners on it stand. */
function paperLhHtml(seat, o, seg){
  const h=lhHtml(seat, Object.assign({}, o||{}, { cls:[(o&&o.cls)||'', 'lh-paper'].join(' ').trim() }));
  const i=h.indexOf('>')+1;
  return h.slice(0,i)+(seg||'')+h.slice(i);
}
/* One handler for the row on both pages. A press on a tab of the OTHER view
   is a page change; on the Templates page the two of its own are the page's
   own flips (data-tpl-tab), and this listens only for the third. Bound ONCE
   per button, however often it is asked. */
function paperTabsWire(){
  document.querySelectorAll('[data-paper-tab]').forEach(b=>{ if(b.dataset.paperBound) return; b.dataset.paperBound='1'; b.addEventListener('click',()=>{
    const k=b.getAttribute('data-paper-tab');
    /* Our standards is its own page now (the Ladder, 17 Nov 2026): the Shelves' "Our standards" door goes there */
    if(k==='standards'){ if(state.view!=='playbook') setView('playbook'); return; }
    if(!PAPER_TABS.includes(k)) return;
    _tplPageTab=k;
    setView('templates');
  }); });
}

/* ============================================================ PLAYBOOK PAGE */
/* ---- THE CARDS LIVE UNDER TABS (owner-asked 20 Aug 2026, "like in the
   settings page"). Clause library · Negotiation playbook · Deviations —
   wearing the Settings page's OWN tab classes (.st-tabs/.st-tab/.st-tabsub),
   one class defined once, so the two pages cannot drift apart.
   ALL THREE SECTIONS STAY IN THE DOM and the inactive ones are [hidden]:
   renderClauseLibrary fills #clause-lib AND #playbook-view by id on every
   paint, so removing a tab's markup would crash the fill — and every id any
   door or test reaches for stays reachable. The chosen tab is per sitting,
   in memory (the Settings page's own rule: a stored tab lands a reader
   somewhere unrelated a week later). */
const PB_PAGE_TABS=['clauses','playbook','deviations'];
const PB_TAB_LABEL={clauses:'lib_clause_library',playbook:'lib_negotiation_playbook',deviations:'lib_portfolio_deviations'};
const PB_TAB_SUB={clauses:'lib_clause_library_sub',playbook:'lib_playbook_sub',deviations:'lib_deviations_sub'};
let _pbPageTab=null;
function pbPageTab(){ return PB_PAGE_TABS.includes(_pbPageTab)?_pbPageTab:'clauses'; }
/* ONE TAB PRESS, whichever row drew the tab (the classic row, or the list
   head's tab row where the inspector fits) and whichever door asks for it
   (a tab, a link in the panel, sdGoTab): it lands whether or not that tab's
   button is drawn (the head leaves out a list with nothing in it).
   A tab press is CLASS AND HIDDEN FLIPS, never a re-render: the clause
   library holds open editors and scroll the reader is in the middle of,
   and the settings page's own rule is that a selection must not rebuild
   the screen under the reader. */
function pbTabGo(k){
  if(!PB_PAGE_TABS.includes(k)) return;
  _pbPageTab=k;
  document.querySelectorAll('[data-pb-tab]').forEach(t=>{
    const on=t.getAttribute('data-pb-tab')===k;
    t.classList.toggle('on',on); t.setAttribute('aria-selected',on?'true':'false');
  });
  document.querySelectorAll('[data-pb-sec]').forEach(s=>{ s.hidden=s.getAttribute('data-pb-sec')!==k; });
  const sub=document.getElementById('pb-tabsub'); if(sub) sub.textContent=i18t(PB_TAB_SUB[k]);
  /* The Inspector's head says what THIS tab holds and carries its own act
     (Add clause · Reset / Add contract type · none). Classic paints nothing. */
  if(typeof pbPaintHead==='function') pbPaintHead();
  /* THE ONE JAMBO PANEL (19 Oct 2026): the three lists share #ins-panel, so
     the tab turned paints its own chosen row there */
  if(document.querySelector('.sd-ins #ins-panel')&&typeof sdWireList==='function') sdWireList(k);
  /* the list head draws the tab now lit, and the chips this list has (only
     Portfolio deviations has any) */
  if(typeof lhHeadSync==='function'&&document.querySelector('[data-lh-seat="'+SD_LH+'"]')){ lhHeadSync(SD_LH); if(typeof placeSave==='function') placeSave(); }
  /* AND IT LANDS AT THE TOP OF THE TAB IT OPENED. Until the row was pinned
     this came for free: reaching a tab meant already being at the top. Now a
     tab can be pressed from the bottom of a long clause library, and a press
     that NAVIGATES may land at the top — this is three different lists.
     stLandTop is the settings page's own reading (js/views/settings.js),
     asked through window because that module is not on every stage. */
  if(typeof stLandTop==='function') stLandTop();
}
function renderPlaybookPage(){
  /* THE LADDER (17 Nov 2026): Standards is a page of its own (js/views/ladder.js); every caller of the old page lands on it */
  if(typeof window.renderStandardsPage==='function') return window.renderStandardsPage();
  const CARD='background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-sm);border-radius:var(--radius-lg)';
  const canEditLib=isAdmin()||currentUser()?.role==='legal';
  /* THE INSPECTOR WHERE THE WIDTH HOLDS IT (Young ruled 26 Sep 2026: all three
     tabs "to have inspector design"). Below INS_MIN_W the page is drawn
     exactly as it was; both shapes share the ONE tab row and its ONE handler
     at the foot of this function. */
  const INS=(typeof insFits==='function'&&insFits()&&typeof insPaintPanel==='function');

  // portfolio deviations (from the existing playbook review results)
  /* A CAP IS A FACT, NEVER A SILENT TRIM (26 Sep 2026, the overnight
     clean-up): the list stops at eight and now says how many it left out. And
     every stored value on a row is printed as text — a contract's name and its
     counterparty are what somebody typed. */
  const devAll=state.contracts
    .map(c=>({c, s:(window.deviationSummary?deviationSummary(c):null)}))
    .filter(x=>x.s&&(x.s.dev+x.s.miss)>0)
    .sort((a,b)=>(b.s.dev+b.s.miss)-(a.s.dev+a.s.miss));
  const devRows=devAll.slice(0,8);
  const devMore=devAll.length-devRows.length;
  const devHtml=devRows.length?devRows.map(x=>`
    <button data-dev-open="${esc(x.c.id)}" style="display:flex;align-items:center;gap:var(--s-2);width:100%;padding:6px 2px;border:0;border-bottom:1px solid color-mix(in srgb,var(--color-text) 7%,transparent);background:none;cursor:pointer;font:inherit;text-align:left;color:inherit" onmouseover="this.style.background='color-mix(in srgb,var(--color-text) 5%,transparent)'" onmouseout="this.style.background='none'">
      <span style="flex:1;min-width:0">
        <span style="display:block;font-size:var(--t-meta);font-weight:var(--w-body);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.c.name||'')}</span>
        <span style="display:block;font-size:var(--t-label);color:var(--color-neutral-600)">${window.refHtml?refHtml(x.c):esc(x.c.id)} · ${esc(x.c.counterparty||'—')}</span>
      </span>
      <span class="badge" style="background:var(--st-amber-bg);color:var(--st-amber-fg);flex:none">${x.s.dev+x.s.miss} deviation${x.s.dev+x.s.miss===1?'':'s'}</span>
    </button>`).join('')+(devMore>0?`<p class="dev-more" style="font-size:var(--t-label);color:var(--color-neutral-600);margin:6px 2px 0">${esc(i18t('st_attention_more',{n:devMore}))}</p>`:'')
    :`<p style="font-size:var(--t-meta);color:var(--color-neutral-600);margin:0;line-height:1.6">${i18t('lib_no_deviations')} <b>${i18t('lib_copilot_review')}</b> ${i18t('lib_from_workspace')}</p>`;

  const tab=pbPageTab();
  /* In the Inspector's shape each tab carries its count, the Templates page's
     own `.st-tab-n` (26 Sep 2026). */
  const sd=INS?sdData():null;
  /* PINNED, LIKE TEAM & SETTINGS (Young ruled 18 Sep 2026: "Similar to the team
     and settings page, the page should scroll behind the tab line"). The class
     is the opt-in and the rule is in index.html; the Templates page's own
     .st-tabs row is deliberately NOT opted in — it was not asked for. */
  /* THE PAGE'S OWN ROW RIDES IN THE PIN WITH IT (4 Oct 2026): Our standards
     is the third tab of Our paper, so the page's row (paperTabsHtml) and this
     page's own sub-tabs pin together as one block — the first glyph is still
     the page's first tab, where ONE HEADER TOP measures it. */
  const tabRow=`<div class="st-tabs-pin" style="flex:none;display:flex;align-items:stretch;min-width:0">${paperTabsHtml('standards', true)}<div class="st-tabs" role="tablist" style="flex:1 1 auto;min-width:0;padding-left:var(--s-4);margin-left:var(--s-4);box-shadow:inset 1px 0 0 var(--color-divider)">${PB_PAGE_TABS.map(k=>
    `<button class="st-tab${k===tab?' on':''}" data-pb-tab="${k}" role="tab" aria-selected="${k===tab?'true':'false'}">${esc(i18t(PB_TAB_LABEL[k]))}${sd?`<span class="st-tab-n">${sd.n[k]}</span>`:''}</button>`).join('')}</div></div>`;

  if(INS){
    _pbHead=sdHeads(sd, canEditLib);
    /* THE LEGORA HEAD (Part 8): the band's three figures go back into the
       head's facts line, the same on every tab; Our paper's switch stands in
       the list head at the box's right, as on the book and the Templates list
       (sdPageHtml). */
    const figs=sdFigsLine(sd);
    _pbHead.facts={ clauses:figs, playbook:figs, deviations:figs };
    _sdData=sd;
    if(typeof lhRegister==='function') sdLhReg(sd);
    document.getElementById('content').innerHTML=sdPageHtml(tabRow, tab, sd);
    sdWire(sd, canEditLib);
  } else {
  _pbHead={ facts:{}, acts:{} }; pbPaintHead();
  document.getElementById('content').innerHTML=`
  <div class="view-enter" style="padding:var(--page-pad)" data-ins-page="playbook" data-ins="0">
    ${''/* THE STANDARDS PAGE'S OWN CLOTHES, WRITTEN IN THE PAGE. It is
          thrown away the moment the reader leaves, so it cannot quietly
          repaint a screen that has not asked for it — the register's own
          precedent, painting its own element for its own reason. */}
    <style>
      .std-row{border:1px solid var(--color-divider);border-radius:var(--radius);background:var(--color-surface);padding:8px 10px}
      .std-row.is-open{border-color:color-mix(in srgb,var(--accent-solid) 34%,transparent)}
      .std-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .std-cat{font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-quiet);flex:none}
      .std-name{font-size:var(--t-meta);font-weight:var(--w-title);color:var(--color-text);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .std-chip{font-size:var(--t-micro);font-weight:var(--w-title);padding:1px 7px;border-radius:var(--radius);white-space:nowrap;flex:none}
      .std-chip-none{color:var(--color-neutral-600);border:1px solid var(--color-divider)}
      .std-open{font-size:var(--t-label);font-weight:var(--w-label);color:var(--accent-ink);background:none;border:0;padding:0 4px;cursor:pointer;font-family:inherit;flex:none;min-height:var(--tap-min);display:inline-flex;align-items:center;border-radius:var(--radius)}
      .std-open:hover{background:color-mix(in srgb,var(--accent-solid) 10%,transparent)}
      ${''/* ONE LINE, CLIPPED BY WIDTH — owner's ruling 2. Never a character
            count: a cut counted in characters ends mid-word at whatever the
            column happens to be, and reads as a broken product rather than
            as a sentence that continues. */}
      .std-clip{margin:4px 0 0;font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .std-body{margin:9px 0 2px;display:flex;flex-direction:column;gap:9px}
      .std-lab{margin:0 0 3px;font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-quiet)}
      .std-quote{font-size:var(--t-label);line-height:1.6;color:var(--color-text);border-left:2px solid var(--color-divider);padding:2px 0 2px 10px;white-space:pre-wrap}
      .std-none{margin:0;font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.6}
      .std-hist{margin:0;font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.6}
      .std-acts{display:flex;align-items:center;gap:10px;flex-wrap:wrap;border-top:1px solid var(--color-divider);padding-top:8px}
      .std-acts button{font-size:var(--t-label);font-weight:var(--w-title);color:var(--accent-ink);background:none;border:0;padding:0;cursor:pointer;font-family:inherit}
      .std-acts button:hover{text-decoration:underline}
      .std-acts button.warn{color:var(--danger)}
    </style>
    ${tabRow}
    <p id="pb-tabsub" class="st-tabsub">${esc(i18t(PB_TAB_SUB[tab]))}</p>

    ${''/* The card headings retired with the tabs — a card titled with the
          word on the pressed tab twelve pixels above is the same word twice.
          The meta line and the controls stay: they carry what the tab
          cannot (who may edit, and the Add clause door). */}
    <section data-pb-sec="clauses" ${tab==='clauses'?'':'hidden'} style="${CARD};padding:var(--s-4)">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        <span style="font-size:var(--t-label);color:var(--color-neutral-600)">${i18t('lib_fallback_wording')} · ${canEditLib?i18t('lib_admin_legal_edit'):i18t('lib_read_only_role')}</span>
        <span style="flex:1"></span>
        ${canEditLib?`<button id="cl-add" class="ui-btn ui-btn-primary">${icon('plus','w-3.5 h-3.5')} ${i18t('lib_add_clause')}</button>`:''}
      </div>
      <!-- idea 21: what your own signed contracts say, offered only where
           this workspace has never saved a standard of its own. It LEADS,
           because on that workspace it is the thing worth doing first. -->
      <div id="standards-draft" class="empty:hidden" style="margin-bottom:10px"></div>
      <div id="clause-lib" style="display:flex;flex-direction:column;gap:var(--s-2)"></div>
      <!-- W3-2: what the workspace's own settled rounds say the fallback
           should be. Empty (and undrawn) until there is real history. -->
      <div id="precedent-panel" class="empty:hidden" style="margin-top:10px"></div>
    </section>

    <section data-pb-sec="playbook" ${tab==='playbook'?'':'hidden'} style="${CARD};padding:var(--s-4)">
      <div id="playbook-view"></div>
    </section>

    <section data-pb-sec="deviations" ${tab==='deviations'?'':'hidden'} style="${CARD};padding:var(--s-4)">
      ${devHtml}
    </section>
  </div>`;

  renderClauseLibrary();   // fills #clause-lib and #playbook-view, wires edit/add/remove
  /* the narrow drawing opens a departure's contract as the wide one does */
  document.querySelectorAll('[data-dev-open]').forEach(b=>b.addEventListener('click',()=>sdOpenContract(b.getAttribute('data-dev-open'))));
  }
  /* A tab press is pbTabGo (class and hidden flips, never a re-render). The
     classic row's buttons are bound here; where the Legora head is drawn its
     ONE delegated listener presses the same function (the spec's tab), so
     the head's tabs are not bound a second time. */
  if(!INS) document.querySelectorAll('[data-pb-tab]').forEach(b=>b.addEventListener('click',()=>pbTabGo(b.getAttribute('data-pb-tab'))));
  /* Either shape arms the watch: a width that crosses the line repaints the
     page in the other shape (INS_PAGE_REPAINT names this page). */
  if(typeof insWatchWidth==='function') insWatchWidth();
  paperTabsWire();
  /* ONE DOOR: the rail lights Templates & standards on this tab too. */
  setActiveNav('templates');
}

/* ════════════════════════════════════════════════════════════════════════
   OUR STANDARDS IN THE INSPECTOR (Young chose it by name, 26 Sep 2026: "all
   the 3 tabs in the our standards page to have inspector design as well")
   ════════════════════════════════════════════════════════════════════════
   Each tab is a list with the chosen item read beside it, and the three are
   LINKED: a standard lists the contracts that depart from it, a book lists
   where its contracts depart, and a departure names the standard it misses —
   each of those a press that lands on the other tab with the right thing
   chosen. What the drawing fixed on the way: a book lists each of its
   standards ONCE (a position and a limit of one name were two chips), and the
   deviations tab lists EVERY contract with a departure, grouped by whether it
   can still change (it showed the top eight and said nothing of the rest).

   NOTHING IS DECIDED HERE. How firm a standard is (stdStanceOf), what its
   fallback says (stdFallbackOf), who departs from what (stdDepartsFrom,
   stdBookContracts, stdBookLines) and what was settled (stdLearned,
   stdHistoryFor) are js/standards.js's readings; this draws them.

   EVERY VERB IS THE ONE IT ALWAYS WAS: the clause editor, the book editor,
   stdOpenPreferred and precedentAdopt, pbRemoveType and pbResetPlaybook. The
   one new act is that removing a STANDARD asks first (stdRemoveClause).
   ONE TAB PRESS FOR BOTH SHAPES (pbTabGo): class and hidden flips, never a
   rebuild; every link below presses it (sdGoTab), drawn button or not. */
const SD_DEV_DEF = { std:'all', book:'all', legal:'all' };
const SD_DEV_CHIPS = ['std', 'book', 'legal'];
let _sdDev = null;
function sdDevFilters(){ if(!_sdDev) _sdDev = { ...SD_DEV_DEF }; return _sdDev; }
/* ════ OUR STANDARDS THE LEGORA WAY (the owner's pick, 21 Oct 2026, Part 8)
   The ONE list head (js/views/listhead.js) under the shared head: the box,
   the three lists as its tab row (Clause library · Negotiation playbook ·
   Portfolio deviations — three lists, not three views of one, drawn as the
   tabs they always were), and on Portfolio deviations its three filters
   only once added ("+ Filter"). The words in the box narrow each list by
   what its rows SAY (sdQHit), so a tab's number is always the rows its press
   shows (_sdShown, written by the list builders as they draw). */
const SD_LH = 'standards';
let _sdQ = '';
const _sdShown = { clauses:[], playbook:[], deviations:[] };
/* a row's words as the reader sees them: its markup without the tags */
function sdRowText(html){
  return String(html||'').replace(/<[^>]*>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/\s+/g,' ').toLowerCase();
}
function sdQHit(html){ const q=String(_sdQ||'').trim().toLowerCase(); return !q || sdRowText(html).includes(q); }
/* the band's three figures, said on the head's facts line (one line, every tab) */
function sdFigsLine(d){
  const n=d.book.length;
  return [ i18tn('sd_h_standards',d.lib.length,{n:d.lib.length}), i18tn('sd_h_required',d.required,{n:d.required}),
    n?i18tn('sd_h_checked',n,{n}):i18t('sd_h_checked_none') ].map(esc).join(' · ');
}
/* A REFRESH LANDS AT THE SAME SPOT (PLACE_PARTS.playbook): the list, its
   filters and the box's words */
function sdPlace(){ return { tab:pbPageTab(), dev:Object.assign({}, sdDevFilters()), q:String(_sdQ||'') }; }
function sdPlacePut(p){
  if(!p||typeof p!=='object') return;
  if(PB_PAGE_TABS.includes(p.tab)) _pbPageTab=p.tab;
  if(p.dev&&typeof p.dev==='object'){ const f=sdDevFilters(); SD_DEV_CHIPS.forEach(k=>{ if(typeof p.dev[k]==='string') f[k]=p.dev[k]; }); }
  if(typeof p.q==='string') _sdQ=p.q;
}
function sdLhReg(d){
  const after=()=>{ sdPaintSection('deviations'); if(typeof lhHeadSync==='function') lhHeadSync(SD_LH); if(typeof placeSave==='function') placeSave(); };
  lhRegister(SD_LH, {
    noun:'standards', boxId:'sd-q',
    total:()=>d.lib.length,
    q:()=>_sdQ,
    setQuery:w=>{ _sdQ=String(w==null?'':w); PB_PAGE_TABS.forEach(k=>sdPaintSection(k, { rows:true })); },
    tabAttr:'data-pb-tab', tabsLabel:i18t('nav_our_standards'),
    tabNow:()=>pbPageTab(),
    tabs:()=>PB_PAGE_TABS.map(k=>({ k, label:i18t(PB_TAB_LABEL[k]), n:(_sdShown[k]||[]).length })),
    tab:k=>pbTabGo(k),
    /* the three filters stand on Portfolio deviations only; each offers what
       it would leave with the other two (and the words) held */
    filters:()=>{
      if(pbPageTab()!=='deviations'||!d.off.length) return [];
      const f=sdDevFilters(), hit=new Map();
      const said=c=>{ if(!hit.has(c)) hit.set(c, sdQHit(sdDevRowHtml(c))); return hit.get(c); };
      const nOf=over=>sdDevRows(d, Object.assign({}, f, over)).filter(said).length;
      const cats=[], seen=new Set();
      d.off.forEach(c=>stdDepartures(c).forEach(v=>{ const k=String(v.category||'').trim().toLowerCase(); if(k&&!seen.has(k)){ seen.add(k); cats.push(v.category); } }));
      const books=[...new Set(d.off.map(stdBookOf))];
      return [
        { k:'std', label:i18t('sd_c_std'), cur:f.std, def:'all', opts:cats.map(x=>[x, x, nOf({ std:x })]) },
        { k:'book', label:i18t('sd_col_book'), cur:f.book, def:'all', opts:books.map(k=>[k, (d.pb[k]||{}).label||k, nOf({ book:k })]) },
        /* "needs Legal's yes" is offered only where a departure needs it */
        { k:'legal', label:i18t('sd_c_legal'), cur:f.legal, def:'all', opts:[['yes', i18t('sd_c_legal_yes'), nOf({ legal:'yes' })]] },
      ]; },
    apply:p=>{ const f=sdDevFilters(); SD_DEV_CHIPS.forEach(k=>{ if(p&&k in p) f[k]=String(p[k]||SD_DEV_DEF[k]); }); after(); },
  });
}
/* "Leave them as they are" puts the offer away for this sitting — the fact it
   states is still true, so it is back on the next visit (the classic card's
   own rule). */
let _sdOfferGone = false;
/* What the head says and carries, per tab — the page's own facts line and its
   one act, painted into the header's two slots (PAGE_HEAD_PAINT). */
let _pbHead = { facts:{}, acts:{} };
/* How many departures a standard's panel names before it counts the rest. */
const SD_WHERE_MAX = 6;
function pbInsMounted(){
  return typeof document!=='undefined' && !!document.querySelector('[data-ins-page="playbook"][data-ins="1"]');
}
function pbPaintHead(){
  if(typeof document==='undefined') return;
  const tab=pbPageTab();
  const f=document.getElementById('page-head-facts'); if(f) f.innerHTML=(_pbHead.facts&&_pbHead.facts[tab])||'';
  const a=document.getElementById('page-head-acts'); if(!a) return;
  a.innerHTML=(_pbHead.acts&&_pbHead.acts[tab])||'';
  a.querySelector('#cl-add')?.addEventListener('click',()=>openClauseEditor(-1));
  a.querySelector('#pb-add')?.addEventListener('click',()=>openPlaybookEditor(null));
  a.querySelector('#pb-reset')?.addEventListener('click',()=>pbResetPlaybook());
}
const sdSame=(a,b)=>String(a==null?'':a).trim().toLowerCase()===String(b==null?'':b).trim().toLowerCase();
const sdRef=c=>(typeof contractRef==='function')?contractRef(c):c.id;
/* A list of names, joined the way the reader's own language joins them. */
function sdList(names, type){
  const L=(names||[]).filter(Boolean);
  try{ if(typeof Intl!=='undefined'&&Intl.ListFormat) return new Intl.ListFormat((typeof langLocale==='function')?langLocale():'en', { style:'long', type:type==='or'?'disjunction':'conjunction' }).format(L); }catch(_){ globalThis.hatiQuiet?.('views/library:sdList', _);}
  return L.join(', ');
}
const sdUnit=u=>(u==='days'||u==='months'||u==='years')?i18t('sd_unit_'+u):String(u||'');
function sdDay(iso, long){
  const d=String(iso||'').slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  if(long){ try{ return new Date(d+'T00:00:00').toLocaleDateString((typeof langLocale==='function')?langLocale():'en-GB',{ day:'numeric', month:'short', year:'numeric' }); }catch(_){ globalThis.hatiQuiet?.('views/library:sdDay', _); return d; } }
  return (typeof regDotDate==='function')?regDotDate(d):d;
}
/* ---- THE READINGS THIS PAGE DRAWS, taken ONCE per paint ---- */
function sdData(){
  const book=(typeof stdCheckedBook==='function')?stdCheckedBook():[];
  const lib=clauseLibrary();
  const pb=playbook();
  const keys=Object.keys(pb);
  const off=book.filter(c=>stdDepartures(c).length);
  return { book, lib, pb, keys, off,
    open:off.filter(stdOpenToChange).length,
    required:lib.filter(cl=>{ const st=stdStanceOf(cl); return !!st&&st.scope==='all'&&st.pos==='required'; }).length,
    n:{ clauses:lib.length, playbook:keys.length, deviations:off.length } };
}
function sdHeads(d, mayEdit){
  const checked=d.book.length;
  const facts={
    clauses:[ i18tn('sd_h_standards',d.lib.length,{n:d.lib.length}),
      d.required?i18tn('sd_h_required',d.required,{n:d.required}):'',
      checked?i18tn('sd_h_depart',d.off.length,{n:d.off.length,of:checked}):i18t('sd_h_unchecked') ].filter(Boolean).map(esc).join(' · '),
    playbook:[ i18tn('sd_h_books',d.keys.length,{n:d.keys.length}), i18t('sd_h_books_how') ].map(esc).join(' · '),
    deviations:(checked?[ i18tn('sd_h_dev',d.off.length,{n:d.off.length,of:checked}), i18tn('sd_h_open',d.open,{n:d.open}) ]:[ i18t('sd_h_unchecked') ]).map(esc).join(' · '),
  };
  const plus=(typeof icon==='function')?icon('plus','w-3.5 h-3.5'):'';
  const acts={
    clauses:mayEdit?`<button type="button" id="cl-add" class="ui-btn ui-btn-primary">${plus}${esc(i18t('lib_add_clause'))}</button>`:'',
    playbook:mayEdit?`<button type="button" id="pb-reset" class="ui-link">${esc(i18t('set_reset_defaults2'))}</button><button type="button" id="pb-add" class="ui-btn ui-btn-primary">${plus}${esc(i18t('set_add_contract_type'))}</button>`:'',
    deviations:'',
  };
  return { facts, acts };
}
/* ---- HOW FIRM A STANDARD IS, in three places: the list, the panel's facts
   and the sentence under its name ---- */
function sdFirm(cl){
  const st=(typeof stdStanceOf==='function')?stdStanceOf(cl):null;
  if(!st) return { word:i18t('sd_firm_none'), where:i18t('sd_where_none'), sentence:i18t('sd_firm_s_none'), req:false };
  const word=i18t(st.pos==='required'?'std_required':st.pos==='forbidden'?'std_forbidden':'std_preferred');
  const types=sdList((st.types||[]).map(t=>t.label));
  const req=st.pos==='required'||st.pos==='forbidden';
  if(st.scope==='all') return { word, req,
    where:types?i18t('sd_where_all_more',{types}):i18t('sd_where_all'),
    sentence:types?i18t('sd_firm_s_all_more',{word,types}):i18t('sd_firm_s_all',{word}) };
  return { word, req, where:i18t('sd_where_some',{types}), sentence:i18t('sd_firm_s_some',{word,types}) };
}
const sdBaseLimit=cat=>((playbook()._default||{}).ranges||[]).find(r=>r&&sdSame(r.label,cat))||null;
function sdLimitWords(r){
  if(!r) return '';
  const n=r.value;
  let s=r.key==='paymentDays'?i18t('sd_lim_days_max',{n}):r.key==='liabilityMonths'?i18t('sd_lim_months_min',{n})
    :(r.op==='<='?i18t('sd_lim_max',{n}):i18t('sd_lim_min',{n}));
  const m=/prefer\s+(\d+)/i.exec(String(r.note||''));
  if(m) s+=' '+i18t('sd_lim_prefer',{n:m[1]});
  return s;
}
/* Who has to say yes to a departure — the book's own escalation, read, never
   guessed. */
function sdLegalLine(cat){
  const lim=sdBaseLimit(cat);
  if(lim&&lim.escalate){
    if(lim.key==='paymentDays') return i18t('sd_legal_days',{n:lim.value});
    if(lim.key==='liabilityMonths') return i18t('sd_legal_months',{n:lim.value});
    return i18t('sd_legal_any');
  }
  const pb=playbook();
  return Object.keys(pb).some(k=>((pb[k]&&pb[k].positions)||[]).some(p=>p&&sdSame(p.category,cat)&&p.escalate))
    ? i18t('sd_legal_any') : '';
}
function sdFbShort(cl){
  const fb=(typeof stdFallbackOf==='function')?stdFallbackOf(cl):null;
  if(!fb) return { text:i18t('sd_fb_none'), none:true };
  return { text:fb.figure!=null?i18t('sd_fb_fig',{figure:fb.figure,unit:sdUnit(fb.unit)}):i18t('sd_fb_words') };
}
function sdCountCell(list){
  if(!list.length) return `<span class="ins-quiet">${esc(i18t('sd_none'))}</span>`;
  const legal=list.filter(x=>stdNeedsLegal(x.v)).length;
  const sub=legal?`<span class="ins-legal">${esc(i18tn('sd_n_legal',legal,{n:legal}))}</span>`
    :(list.every(x=>x.v.status==='missing')?esc(i18t('sd_all_leave_out')):'');
  return `<span class="ins-c2"><b class="ins-cnt ${legal?'is-bad':'is-warn'}">${esc(i18tn('sd_n_contracts',list.length,{n:list.length}))}</b><span>${sub}</span></span>`;
}
/* ROOM TO SPREAD (owner, 28 Oct 2026): where the list has the room, the grey line under a row's name is
   columns of its own and the name stands alone (listSpread); one answer per table, asked as it is drawn */
const _sdSP={}, _sdKeep={};
/* THE LIST'S COLUMNS (owner, 28 Oct 2026, listCols): each table's first column and the one beside it always
   stand; the others step aside in their rank where the room is short; a reader's own widths are kept */
function sdSpread(seat, cols, spread){
  const defs=[Object.assign({ k:'name' },cols[0]), ...spread.map((c,i)=>Object.assign({ k:'s'+i, spread:1 },c)), ...cols.slice(1).map((c,i)=>Object.assign({ k:'c'+i },c))];
  const FIT=typeof listCols==='function'?listCols(seat,defs,()=>sdRepaint()):{ cols:defs.filter(d=>!d.spread), spread:false };
  _sdSP[seat]=!!FIT.spread;
  /* the order the rows write their cells in, and which of them this paint keeps */
  const full=FIT.spread?[defs[0],...defs.filter(d=>d.spread),...defs.slice(1).filter(d=>!d.spread)]:defs.filter(d=>!d.spread);
  _sdKeep[seat]=full.map(d=>FIT.cols.some(c=>c.k===d.k));
  cols.splice(0,cols.length,...FIT.cols.map((c,i)=>Object.assign({},c,i===0?{ name:true }:{})));
  return !!FIT.spread;
}
/* a row's cells, the ones this paint keeps (a table's cells are never nested) */
function sdKeepTds(seat, html){
  const keep=_sdKeep[seat]; if(!keep||keep.every(Boolean)) return html;
  let i=0; return String(html).replace(/<td[\s\S]*?<\/td>/g, m=>keep[i++]===false?'':m);
}
function sdTableHtml(cls, cols, body, seat){
  const tag=c=>typeof listColTag==='function'?listColTag(c):`<col${c&&c.w?` style="width:${c.w}px"`:''}>`;
  return `<table class="ins-lt ${cls}"${seat?` data-list-seat="${esc(seat)}"`:''}><colgroup>${cols.map(tag).join('')}</colgroup><thead><tr>${
    cols.map(c=>`<th>${esc(c.t)}${seat&&typeof listGripHtml==='function'?listGripHtml(seat,c.k):''}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
}
const sdIdCmp=(a,b)=>String(sdRef(a)).localeCompare(String(sdRef(b)),undefined,{numeric:true});
/* ---- 1 · THE CLAUSE LIBRARY ---- */
function sdClauseListHtml(d){
  const cols=[{t:i18t('sd_col_standard')},{t:i18t('sd_col_firm'),w:230},{t:i18t('sd_col_fallback'),w:140,rank:1},{t:i18t('sd_col_departing'),w:150,rank:2}];
  const SP=sdSpread('sd-lib', cols, [{t:i18t('sd_col_topic'),w:170}]);
  let LL=null; try{ LL=(typeof stdLearned==='function')?stdLearned():null; }catch(_){ globalThis.hatiQuiet?.('views/library:sdClauseListHtml', _); LL=null; }
  /* THE ROW SAYS IT (7 Oct 2026, O-18): one small line where this standard's
     settled rounds propose a move — no band, no column of its own. */
  const learnTag=cl=>{ const p=sdLearnProposal(cl, LL); return p?`<span class="sd-learn-tag"><i aria-hidden="true"></i>${esc(i18t('sd_learn_tag',{figure:p.figure,unit:p.unit}))}</span>`:''; };
  const rows=d.lib.map(cl=>{
    const f=sdFirm(cl), fb=sdFbShort(cl), off=stdDepartsFrom(cl.category, d.book);
    return [String(cl.id), `<tr data-ins-row data-sd-row="${esc(String(cl.id))}" tabindex="-1">
      <td><span class="ins-c2"><b title="${esc(cl.name||'')}">${esc(cl.name||'')}</b>${SP?'':`<span>${esc(cl.category||'')}</span>`}${learnTag(cl)}</span></td>
      ${SP?`<td${cl.category?` title="${esc(cl.category)}"`:''}>${cl.category?esc(cl.category):'<span class="ins-quiet">\u2014</span>'}</td>`:''}
      <td><span class="ins-c2"><b class="${f.req?'is-req':''}">${esc(f.word)}</b><span title="${esc(f.where)}">${esc(f.where)}</span></span></td>
      <td><span class="${fb.none?'ins-quiet':''}">${esc(fb.text)}</span></td>
      <td>${d.book.length?sdCountCell(off):`<span class="ins-quiet">—</span>`}</td></tr>`];
  }).filter(r=>sdQHit(r[1]));
  _sdShown.clauses=rows.map(r=>r[0]);
  const body=rows.map(r=>sdKeepTds('sd-lib',r[1])).join('')||`<tr class="ins-empty"><td colspan="${cols.length}">${esc(i18t(d.lib.length?'sd_none_q':'set_no_clauses'))}</td></tr>`;
  return sdTableHtml('sd-lt sd-lib', cols, body, 'sd-lib');
}
/* WHAT YOU HAVE SETTLED FOR — the learned card's own reading, for THIS
   standard: a proposal where the quarter's settled rounds say the line should
   move (and the two buttons the card has always carried, pressing the same
   two acts), a line that is holding, the all-time history, or the honest
   absence. */
/* ---- WHAT YOU HAVE SETTLED FOR: THE EVIDENCE, AND THE DECISION IN PLACE ----
   (7 Oct 2026, work order O-18 to O-21; the owner's D5–D7)
   The quarter's settled rounds for THIS standard: one sentence, the rounds as
   a chart against the preferred and fallback lines, three counted figures,
   and the rounds themselves, each a door to its contract. Then three
   choices — move the preferred, move the fallback, keep it — and the chosen
   one shows the wording it would write, marked, before anything is saved
   (D6: confirm in place; it reverses the 9 Sep rule that opened the editor
   first). Keep is remembered for six months (D7). Every change lands on the
   standard's own trail. The figure is stdHeld's, the worst repeated one (D5).
   Counting only; nothing here asks a model. */
let _sdLearnPick=null;          // { id, move } — the choice being confirmed, this sitting
const _sdLearnDone={};          // id → the sentence said once a move is made, this sitting
function sdLearnProposal(cl, L){
  if(!cl) return null;
  const mine=x=>!!x&&(x.clause===cl.id||sdSame(x.category,cl.category));
  const p=L&&(L.proposals||[]).find(mine);
  if(!p) return null;
  return (typeof stdKeptQuiet==='function'&&stdKeptQuiet(cl,p))?null:p;
}
function sdLearnChartHtml(R, p){
  const vals=R.rounds.map(r=>Number(r.figure)).filter(v=>isFinite(v));
  if(!vals.length) return '';
  const lines=[];
  if(p.preferredFigure!=null) lines.push({ v:p.preferredFigure, cls:'sd-ln-pref', t:i18t('sd_learn_pref_line',{figure:p.preferredFigure,unit:p.unit}) });
  if(p.fallbackFigure!=null&&p.fallbackFigure!==p.preferredFigure) lines.push({ v:p.fallbackFigure, cls:'sd-ln-fb', t:i18t('sd_learn_fb_line',{figure:p.fallbackFigure,unit:p.unit}) });
  const all=vals.concat(lines.map(l=>l.v));
  const lo=Math.min(...all), hi=Math.max(...all), pad=(hi-lo)*0.25||5, a=lo-pad, b=hi+pad;
  const W=380, H=124, x0=34, x1=W-8, y0=14, y1=H-22;
  const y=v=>y1-(v-a)/(b-a)*(y1-y0), x=i=>x0+(vals.length===1?(x1-x0)/2:i*(x1-x0)/(vals.length-1));
  let g='';
  lines.forEach(l=>{ g+=`<line x1="${x0}" x2="${x1}" y1="${y(l.v).toFixed(1)}" y2="${y(l.v).toFixed(1)}" class="${l.cls}"/><text x="${x0-5}" y="${(y(l.v)+3).toFixed(1)}" text-anchor="end" class="sd-ch-t">${esc(String(l.v))}</text>`; });
  if(lines[0]) g+=`<text x="${x1}" y="${(y(lines[0].v)-5).toFixed(1)}" text-anchor="end" class="sd-ch-t">${esc(lines[0].t)}</text>`;
  R.rounds.forEach((r,i)=>{ const at=Number(r.figure)===Number(p.figure);
    g+=`<circle cx="${x(i).toFixed(1)}" cy="${y(Number(r.figure)).toFixed(1)}" r="${at?5:4}" class="${at?'sd-dot-at':'sd-dot'}"><title>${esc((r.counterparty||r.ref)+': '+r.figure+' '+p.unit)}</title></circle>`; });
  g+=`<text x="${x0}" y="${H-6}" class="sd-ch-t">${esc(i18t('sd_learn_oldest'))}</text><text x="${x1}" y="${H-6}" text-anchor="end" class="sd-ch-t">${esc(i18t('sd_learn_latest'))}</text>`;
  return `<div class="sd-learn-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(i18t('sd_learn_chart_aria',{n:vals.length}))}">${g}</svg>
    <div class="sd-learn-legend"><span><i class="sd-k-at"></i>${esc(i18t('sd_learn_settled_at',{figure:p.figure,unit:p.unit}))}</span><span><i class="sd-k-else"></i>${esc(i18t('sd_learn_elsewhere'))}</span></div></div>`;
}
/* The wording a move would write, or null where the wording carries no such
   figure (then the clause editor is the way, as before). */
function sdLearnNewText(cl, p, move){
  if(move==='preferred') return (typeof stdSwapFigure==='function')?stdSwapFigure(cl.preferred, p.preferredFigure, p.figure):null;
  if(move==='fallback'){
    const cur=String(cl.fallback||'').trim();
    if(!cur) return i18t('pc_fallback_text',{figure:p.figure,unit:p.unit,category:p.category});
    return (typeof stdSwapFigure==='function')?stdSwapFigure(cur, p.fallbackFigure, p.figure):null;
  }
  return null;
}
function sdSettledHtml(cl, mayAdopt){
  let L=null; try{ L=(typeof stdLearned==='function')?stdLearned():null; }catch(_){ globalThis.hatiQuiet?.('views/library:sdSettledHtml (1)', _); L=null; }
  const mine=x=>!!x&&(x.clause===cl.id||sdSame(x.category,cl.category));
  const raw=L&&(L.proposals||[]).find(mine);
  const id=String(cl.id);
  if(_sdLearnDone[id]) return `<p class="ins-p sd-learn-done">✓ ${esc(_sdLearnDone[id])}</p><p class="ins-note">${esc(i18t('sd_learn_watching'))}</p>`;
  if(raw && typeof stdKeptQuiet==='function' && stdKeptQuiet(cl,raw)){
    const k=cl.learnKept||{};
    return `<p class="ins-p">${esc(i18t('sd_learn_kept_line',{figure:raw.preferredFigure!=null?raw.preferredFigure:raw.fallbackFigure,unit:raw.unit,date:window.fmtDocDate?fmtDocDate(String(k.until).slice(0,10)):String(k.until).slice(0,10)}))}</p>`;
  }
  const p=raw;
  if(p){
    const R=(typeof stdRoundsFor==='function')?stdRoundsFor(cl):null;
    const says=[ p.preferredFigure!=null?i18t('std_learn_pref_says',{figure:p.preferredFigure,unit:p.unit}):'',
      p.fallbackFigure!=null?i18t('std_learn_fb_says',{figure:p.fallbackFigure,unit:p.unit}):'' ].filter(Boolean).join(' ');
    const stats=R?`<div class="sd-learn-stats">
        <div><b>${R.rounds.length}</b><span>${esc(i18t('sd_learn_stat_rounds'))}</span></div>
        <div><b>${p.seen}</b><span>${esc(i18t('sd_learn_stat_at',{figure:p.figure,unit:p.unit}))}</span></div>
        <div><b>${R.contracts}</b><span>${esc(i18t('sd_learn_stat_contracts'))}</span></div></div>`:'';
    const list=R&&R.rounds.length?`<details class="sd-learn-why"><summary>${esc(i18tn('sd_learn_see_n',R.rounds.length,{n:R.rounds.length}))}</summary><ul>${
      R.rounds.slice().reverse().map(r=>`<li><button type="button" class="ui-link" data-sd-open-c="${esc(r.contractId)}">${esc(r.counterparty||r.ref)} <span class="hati-ref">${esc(r.ref)}</span></button><span class="sd-pill${Number(r.figure)===Number(p.figure)?' is-at':''}">${esc(r.figure+' '+p.unit)}</span></li>`).join('')}</ul></details>`:'';
    const pick=_sdLearnPick&&_sdLearnPick.id===id?_sdLearnPick.move:null;
    const choice=(move,label,sub)=>`<button type="button" class="sd-mv" data-sd-move="${move}" aria-pressed="${pick===move}"><span class="rb" aria-hidden="true"></span><span><b>${esc(label)}</b><small>${esc(sub)}</small></span></button>`;
    const choices=mayAdopt?`<div class="sd-moves-3" role="group" aria-label="${esc(i18t('sd_learn_what_changes'))}">
        ${p.moves.includes('preferred')?choice('preferred',i18t('std_learn_move_pref',{figure:p.figure,unit:p.unit}),i18t('sd_learn_pref_sub')):''}
        ${p.moves.includes('fallback')?choice('fallback',i18t('std_learn_move_fb',{figure:p.figure,unit:p.unit}),i18t('sd_learn_fb_sub',{pref:p.preferredFigure!=null?p.preferredFigure:'—',figure:p.figure,unit:p.unit})):''}
        ${choice('keep',i18t('sd_learn_keep',{figure:p.preferredFigure!=null?p.preferredFigure:(p.fallbackFigure!=null?p.fallbackFigure:''),unit:p.unit}),i18t('sd_learn_keep_sub'))}</div>`:'';
    let confirm='';
    if(pick){
      const cur=pick==='preferred'?String(cl.preferred||''):String(cl.fallback||'');
      const next=pick==='keep'?null:sdLearnNewText(cl,p,pick);
      const prev=(pick!=='keep'&&next!=null&&window.diffHtml)?`<blockquote class="ins-q sd-learn-prev">${diffHtml(cur,next)}</blockquote>`:'';
      const msg=pick==='keep'?i18t('sd_learn_confirm_keep',{date:window.fmtDocDate?fmtDocDate(new Date(Date.now()+(window.STD_KEEP_DAYS||182)*864e5).toISOString().slice(0,10)):''})
        : next==null?i18t('sd_learn_no_figure'):i18t(pick==='preferred'?'sd_learn_confirm_pref':'sd_learn_confirm_fb');
      confirm=`<div class="sd-learn-confirm"><p class="ins-p">${esc(msg)}</p>${prev}<div class="sd-learn-row">
        <button type="button" class="ui-btn ui-btn-sm ui-btn-primary" data-sd-move-go>${esc(i18t(pick==='keep'?'sd_learn_keep_go':next==null?'std_edit_wording':'sd_learn_change'))}</button>
        <button data-dlg-cancel type="button" class="ui-link" data-sd-move-cancel>${esc(i18t('act_cancel'))}</button></div></div>`;
    }
    return `<span class="sd-proposed">${esc(i18t('sd_learn_proposed'))}</span>
      <p class="ins-p sd-learn-lead">${esc(i18t('std_learn_line',{category:p.category,figure:p.figure,unit:p.unit,seen:p.seen,settled:p.settled}))}${says?' '+esc(says):''}</p>
      ${R?sdLearnChartHtml(R,p):''}${stats}${list}${choices}${confirm}
      <p class="ins-note sd-learn-cop">✦ ${esc(i18t('sd_learn_copilot'))}</p>`;
  }
  const h=L&&(L.holding||[]).find(mine);
  if(h) return `<p class="ins-p">${esc(i18t('std_learn_hold_line',{figure:h.figure,unit:h.unit,seen:h.seen,settled:h.settled}))}</p>`;
  let hist=null; try{ hist=(typeof stdHistoryFor==='function')?stdHistoryFor(cl):null; }catch(_){ globalThis.hatiQuiet?.('views/library:sdSettledHtml (2)', _); hist=null; }
  if(hist) return `<p class="ins-p"><b>${esc(i18t('std_your_history'))}</b> ${esc(i18t('std_hist_line',{figure:hist.figure,unit:hist.unit,seen:hist.seen,settled:hist.settled}))}</p>`;
  return `<p class="ins-note">${esc(i18t('sd_settled_none',{category:cl.category||''}))}</p>`;
}
/* THE ONE WRITER of a learned move: the library row is copied (its seeds are
   getters), the wording or the kept decision written, a line added to the
   standard's own trail, saved through saveClauseLibrary like any hand edit,
   and an Undo offered that puts the row back as it was. Signed contracts are
   never touched — the standard is what future drafts and checks read. */
function sdLearnApply(cl, move){
  let L=null; try{ L=(typeof stdLearned==='function')?stdLearned():null; }catch(_){ globalThis.hatiQuiet?.('views/library:sdLearnApply (1)', _); L=null; }
  const mine=x=>!!x&&(x.clause===cl.id||sdSame(x.category,cl.category));
  const p=L&&(L.proposals||[]).find(mine);
  if(!p) return;
  const lib=clauseLibrary().slice();
  const i=lib.findIndex(x=>String(x.id)===String(cl.id));
  if(i<0){ toast(i18t('pc_no_clause'),'err'); return; }
  const before={ ...lib[i] };
  const rec={ ...lib[i] };
  const who=(typeof currentUser==='function'&&currentUser()&&currentUser().name)||'';
  const day=(window.todayISO?todayISO():new Date().toISOString().slice(0,10));
  let text='', done='';
  if(move==='keep'){
    const until=new Date(Date.now()+(window.STD_KEEP_DAYS||182)*864e5).toISOString().slice(0,10);
    const fig=p.preferredFigure!=null?p.preferredFigure:p.fallbackFigure;
    rec.learnKept={ figure:p.figure, seen:p.seen, at:day, until };
    text=i18t('sd_trail_keep',{who,fig,unit:p.unit,seen:p.seen,settled:p.settled,figure:p.figure});
    done=i18t('sd_learn_done_keep',{fig,unit:p.unit});
  } else {
    const next=sdLearnNewText(cl,p,move);
    if(next==null){ if(move==='preferred'&&window.stdOpenPreferred) Promise.resolve(stdOpenPreferred(p)).catch(err => globalThis.hatiQuiet?.('views/library:sdLearnApply (2)', err)); else if(window.openClauseEditor) openClauseEditor(i); return; }
    if(move==='preferred'){ rec.preferred=next; text=i18t('sd_trail_pref',{who,from:p.preferredFigure,figure:p.figure,unit:p.unit,seen:p.seen,settled:p.settled}); done=i18t('sd_learn_done_pref',{figure:p.figure,unit:p.unit}); }
    else { rec.fallback=next; text=i18t('sd_trail_fb',{who,from:p.fallbackFigure!=null?p.fallbackFigure:'—',figure:p.figure,unit:p.unit,seen:p.seen,settled:p.settled}); done=i18t('sd_learn_done_fb',{figure:p.figure,unit:p.unit}); }
  }
  rec.learnTrail=[{ at:day, text }].concat(Array.isArray(rec.learnTrail)?rec.learnTrail:[]).slice(0,20);
  lib[i]=rec;
  saveClauseLibrary(lib);
  _sdLearnPick=null; _sdLearnDone[String(cl.id)]=done;
  sdRepaint();
  toast(done,'ok',{ action:{ label:i18t('sd_learn_undo'), onClick:()=>{
    const l2=clauseLibrary().slice(); const j=l2.findIndex(x=>String(x.id)===String(cl.id));
    if(j<0) return; l2[j]=before; saveClauseLibrary(l2); delete _sdLearnDone[String(cl.id)]; sdRepaint();
  } } });
}
function sdVerdictWord(v){
  if(v.accepted) return { cls:'ins-ok', word:i18t('sd_accepted') };
  if(stdNeedsLegal(v)) return { cls:'ins-legal', word:i18t('sd_needs_legal') };
  return { cls:'ins-soon', word:i18t(v.status==='missing'?'sd_missing':'sd_departs') };
}
function sdClausePanelOpts(cl, d, mayEdit){
  const f=sdFirm(cl);
  const fb=(typeof stdFallbackOf==='function')?stdFallbackOf(cl):null;
  const off=stdDepartsFrom(cl.category, d.book);
  /* THE DRAWING'S PANEL (SAP benchmark, batch 2): how firm is the pill
     beside the name; the four-fact grid and the Guidance section went — the
     list beside it already prints how firm, the fallback and who departs,
     and the limit is in the sentence under the name. */
  let body='';
  const pref=String(cl.preferred||'').trim();
  body+=insSecHtml(i18t('std_ask_for'),'',pref?`<blockquote class="ins-q">${esc(pref)}</blockquote>`:`<p class="ins-note">${esc(i18t('sd_no_wording'))}</p>`,'sd-ask');
  body+=insSecHtml(i18t('std_go_down_to'),'',fb?`<blockquote class="ins-q">${esc(fb.text)}</blockquote>`:`<p class="ins-p">${esc(i18t('std_no_fallback_note'))}</p>`,'sd-fb');
  const listed=off.slice().sort((a,b)=>(stdNeedsLegal(b.v)-stdNeedsLegal(a.v))||(stdOpenToChange(b.c)-stdOpenToChange(a.c))||sdIdCmp(b.c,a.c));
  const shown=listed.slice(0,SD_WHERE_MAX);
  const where=!d.book.length?`<p class="ins-note">${esc(i18t('sd_where_unchecked'))}</p>`
    :!off.length?`<p class="ins-p">${esc(i18tn('sd_where_meets',d.book.length,{n:d.book.length}))}</p>`
    :`<ul class="ins-gl">${shown.map(x=>{ const w=sdVerdictWord(x.v);
        return `<li><button type="button" class="ins-gi" data-sd-godev="${esc(x.c.id)}" data-sd-cat="${esc(cl.category)}"><b>${esc(sdRef(x.c)+' · '+(x.c.counterparty||x.c.name||''))}</b><span>${
          x.v.status==='missing'?esc(i18t('sd_leaves_out')):(x.v.quote?'“'+esc(x.v.quote)+'”':esc(i18t('sd_paper_noquote')))}</span><span class="r ${w.cls}">${esc(w.word)}</span></button></li>`; }).join('')}</ul>${
      off.length>shown.length?`<button type="button" class="ui-link" data-sd-devcat="${esc(cl.category)}" style="margin-top:6px">${esc(i18t('sd_show_all_dev',{n:off.length}))}</button>`:''}`;
  body+=insSecHtml(i18t('sd_sec_where'),d.book.length?off.length:'',where,'sd-where');
  body+=insSecHtml(i18t('sd_sec_settled'),'',sdSettledHtml(cl, mayEdit),'sd-settled');
  /* EVERY CHANGE TO THIS STANDARD, ON ITS OWN TRAIL (O-21). */
  if(Array.isArray(cl.learnTrail)&&cl.learnTrail.length)
    body+=insSecHtml(i18t('sd_sec_changes'),'',`<ul class="sd-trail">${cl.learnTrail.map(t=>`<li><span class="when">${esc(window.fmtDocDate?fmtDocDate(String(t.at).slice(0,10)):String(t.at))}</span><span>${esc(t.text)}</span></li>`).join('')}</ul>`,'sd-changes');
  const acts=[];
  if(mayEdit) acts.push({ k:'edit', kind:'accent', label:i18t('std_edit_wording'),
    run:()=>{ const i=clauseLibrary().findIndex(x=>String(x.id)===String(cl.id)); if(i>=0) openClauseEditor(i); } });
  /* ONTO THE STANDARD'S OWN ROW (owner, 20 Oct 2026): an editor lands in its
     book's editor with the row lit (stdPositionOpen); a reader, who may not
     change it, is taken to the book that holds it, as before. */
  acts.push({ k:'pos', label:i18t('std_change_position'), run:()=>mayEdit&&typeof stdPositionOpen==='function'?stdPositionOpen(cl.category):sdGoBook(stdBookFor(cl.category)) });
  const menu=mayEdit?insMenuItemHtml({ k:'remove', label:i18t('sd_remove'), ruby:true, icon:'trash', says:i18t('sd_remove_says') }):'';
  return {
    item:{ id:String(cl.id) },
    head:{ eyebrow:`${esc(cl.category||'')} · ${esc(i18t('lib_clause_library'))}`, title:cl.name||cl.category||'',
      sub:esc([f.sentence, sdLegalLine(cl.category)].filter(Boolean).join(' ')), statusBeside:true, status:esc(f.word), statusShort:esc(f.word), tone:'gray', acts, menuHtml:menu, moreAria:i18t('reg_more_actions') },
    acts, body,
    onMenu:act=>{ if(act==='remove'){ const i=clauseLibrary().findIndex(x=>String(x.id)===String(cl.id)); if(i>=0) Promise.resolve(stdRemoveClause(i)).catch(err => globalThis.hatiQuiet?.('views/library:onMenu (1)', err)); } },
  };
}
/* ---- 2 · THE NEGOTIATION PLAYBOOK ---- */
function sdBookListHtml(d){
  const cols=[{t:i18t('sd_col_book')},{t:i18t('sd_col_standards'),w:140},{t:i18t('sd_col_contracts'),w:120,rank:1},{t:i18t('sd_col_depart'),w:120,rank:2}];
  const SP=sdSpread('sd-books', cols, [{t:i18t('lib_col_about'),w:220}]);
  const rows=d.keys.map(k=>{
    const b=d.pb[k]||{}, base=k==='_default';
    const lines=stdBookLines(k), cs=stdBookContracts(k,d.book), off=cs.filter(c=>stdDepartures(c).length);
    const legalLines=lines.filter(l=>l.legal).length, offLegal=off.some(c=>stdDepartures(c).some(stdNeedsLegal));
    return [k, `<tr data-ins-row data-sd-book="${esc(k)}" tabindex="-1">
      <td><span class="ins-c2"><b title="${esc(b.label||k)}">${esc(b.label||k)}</b>${SP?'':`<span>${esc(i18t(base?'sd_book_base_sub':'sd_book_type_sub'))}</span>`}</span></td>
      ${SP?`<td>${esc(i18t(base?'sd_book_base_sub':'sd_book_type_sub'))}</td>`:''}
      <td><span class="ins-c2"><b>${lines.length}</b><span${legalLines?' class="ins-legal"':''}>${esc(legalLines?i18tn('sd_n_need_legal',legalLines,{n:legalLines}):i18t('sd_none_legal'))}</span></span></td>
      <td><span class="ins-c2"><b>${esc(base?i18t('sd_all_n',{n:cs.length}):String(cs.length))}</b><span>${esc(i18t('sd_checked'))}</span></span></td>
      <td>${off.length?`<span class="ins-c2"><b class="ins-cnt ${offLegal?'is-bad':'is-warn'}">${off.length}</b><span>${esc(i18t('sd_depart_word'))}</span></span>`:`<span class="ins-quiet">${esc(i18t('sd_none'))}</span>`}</td></tr>`];
  }).filter(r=>sdQHit(r[1]));
  _sdShown.playbook=rows.map(r=>r[0]);
  const body=rows.map(r=>sdKeepTds('sd-books',r[1])).join('')||(d.keys.length?`<tr class="ins-empty"><td colspan="${cols.length}">${esc(i18t('sd_none_q'))}</td></tr>`:'');
  return sdTableHtml('sd-lt sd-books', cols, body, 'sd-books');
}
function sdBookPanelOpts(key, d, mayEdit){
  const b=d.pb[key]||{}, base=key==='_default';
  const lines=stdBookLines(key), cs=stdBookContracts(key,d.book), off=cs.filter(c=>stdDepartures(c).length);
  const counts=new Map();
  cs.forEach(c=>stdDepartures(c).forEach(v=>counts.set(v.category,(counts.get(v.category)||0)+1)));
  const top=[...counts.entries()].sort((a,c)=>c[1]-a[1]);
  /* WHAT CHOOSES THIS BOOK, in the words that choose it: a book the workspace
     wrote carries its own match words; a built-in one prints playbookKeyFor's
     own list (pbTypeWords), so the sentence cannot drift from the rule. */
  const words=base?null:((Array.isArray(b.match)&&b.match.length)?b.match:((typeof pbTypeWords==='function')?pbTypeWords(key):null));
  const sub=base?i18t('sd_book_base_says'):(words&&words.length?i18t('sd_book_type_says',{words:sdList(words,'or')}):i18t('sd_book_type_nowords'));
  const use=base?i18t('sd_every_contract'):i18tn('sd_st_book_use',cs.length,{n:cs.length});
  const status=`${esc(use)} <span class="x">·</span> ${esc(i18tn('sd_st_book_off',off.length,{n:off.length}))}`;
  const tone=off.length?'amber':(cs.length?'green':'gray');
  const lineHtml=l=>{
    const firm=l.pos==='limit'?sdLimitWords(l.limit)
      :i18t(l.pos==='required'?'std_required':l.pos==='forbidden'?'std_forbidden':'std_preferred')+(l.limit?' · '+sdLimitWords(l.limit):'');
    const note=l.pos==='limit'?'':(l.note&&!/^\s*[≤≥<>]/.test(l.note)?l.note:'');
    return `<li><b>${esc(l.category)}${!base&&!l.own?`<span class="ins-inh">${esc(i18t('sd_from_base'))}</span>`:''}</b><span class="d">${esc(firm)}${note?' · '+esc(note):''}</span><span class="r">${
      l.legal?`<span class="ins-legal">${esc(i18t('sd_needs_legal'))}</span>`:'<span class="ins-quiet">—</span>'}</span></li>`;
  };
  let body=insKvHtml([
    { k:'standards', label:i18t('sd_col_standards'), v:String(lines.length) },
    { k:'legal', label:i18t('sd_f_need_legal'), v:String(lines.filter(l=>l.legal).length) },
    { k:'checked', label:i18t('sd_f_checked'), v:String(cs.length) },
    { k:'depart', label:i18t('sd_col_depart'), v:String(off.length) } ]);
  body+=insSecHtml(i18t('sd_sec_its'),lines.length,lines.length?`<ul class="ins-stdl">${lines.map(lineHtml).join('')}</ul>`:`<p class="ins-note">${esc(i18t('set_no_positions'))}</p>`,'sd-its');
  const where=!cs.length?`<p class="ins-note">${esc(i18t('sd_book_unchecked'))}</p>`
    :!top.length?`<p class="ins-p">${esc(i18t('sd_book_meets'))}</p>`
    :`<ul class="ins-gl">${top.map(([cat,n])=>{ const L=d.lib.find(x=>sdSame(x.category,cat));
        return `<li><button type="button" class="ins-gi" data-sd-bookdev="${esc(key)}" data-sd-cat="${esc(cat)}"><b>${esc(cat)}</b><span>${esc(L?L.name:i18t('sd_held_here'))}</span><span class="r">${esc(i18tn('sd_n_contracts',n,{n}))}</span></button></li>`; }).join('')}</ul>
      <button type="button" class="ui-link" data-sd-bookdev="${esc(key)}" style="margin-top:6px">${esc(i18t('sd_show_book_dev'))}</button>`;
  body+=insSecHtml(i18t('sd_sec_book_where'),cs.length?i18t('sd_n_of',{n:off.length,of:cs.length}):'',where,'sd-bwhere');
  const acts=mayEdit?[{ k:'edit', kind:'accent', label:i18t('act_edit'), icon:'pencil', run:()=>openPlaybookEditor(key) }]:[];
  const menu=!mayEdit?'':base
    ?insMenuItemHtml({ k:'reset', label:i18t('set_reset_defaults2'), ruby:true, says:i18t('sd_reset_says') })
    :insMenuItemHtml({ k:'remove', label:i18t('sd_remove_type'), ruby:true, icon:'trash', says:i18t('set_remove_type_msg') });
  return {
    item:{ id:key },
    head:{ eyebrow:`${esc(i18t('lib_negotiation_playbook'))} · ${esc(i18t(base?'sd_eb_book_base':'sd_eb_book_type'))}`, title:b.label||key,
      sub:esc(sub), tone, status, acts, menuHtml:menu, moreAria:i18t('reg_more_actions') },
    acts, body,
    onMenu:act=>{ if(act==='reset') pbResetPlaybook(); else if(act==='remove') pbRemoveType(key); },
  };
}
/* ---- 3 · PORTFOLIO DEVIATIONS ---- */
function sdDevRows(d, f){
  return d.off
    .filter(c=>f.std==='all'||stdDepartures(c).some(v=>sdSame(v.category,f.std)))
    .filter(c=>f.book==='all'||stdBookOf(c)===f.book)
    .filter(c=>f.legal==='all'||stdDepartures(c).some(stdNeedsLegal));
}
const sdLegalN=c=>stdDepartures(c).filter(stdNeedsLegal).length;
const sdDevSort=(a,b)=>(sdLegalN(b)-sdLegalN(a))||(stdDepartures(b).length-stdDepartures(a).length)||sdIdCmp(b,a);
const sdBookLabel=c=>(c.playbook&&c.playbook.label)||((playbook()[stdBookOf(c)]||{}).label)||stdBookOf(c);
const sdByWord=c=>i18t((c.playbook&&c.playbook.source)==='ai'?'sd_by_copilot':'sd_by_rules');
/* (the filters' labelled bar, sdDevChipsHtml, went with the Legora head:
   Standard · Book · Needs Legal's yes are the list head's "+ Filter" chips,
   each with its ×, registered in sdLhReg) */
/* one departing contract's row (the list draws it, the box reads its words) */
function sdDevRowHtml(c){
  const n=stdDepartures(c).length, legal=sdLegalN(c), acc=stdDepartures(c).some(v=>v.accepted);
  let kind=''; try{ kind=(typeof cKind==='function')?cKind(c):''; }catch(_){ globalThis.hatiQuiet?.('views/library:sdDevRowHtml', _); kind=''; }
  const day=sdDay(c.playbook&&c.playbook.checkedAt);
  return `<tr data-ins-row data-sd-dev="${esc(c.id)}" tabindex="-1">
      <td><span class="ins-c2"><b title="${esc(c.name||'')}">${esc(c.name||'')}</b>${_sdSP['sd-dev']?'':`<span>${esc(sdRef(c)+' · '+(c.counterparty||'—'))}</span>`}</span></td>
      ${_sdSP['sd-dev']?`<td>${esc(sdRef(c))}</td><td${c.counterparty?` title="${esc(c.counterparty)}"`:''}>${esc(c.counterparty||'—')}</td>`:''}
      <td><span class="ins-c2"><b class="ins-cnt ${legal?'is-bad':'is-warn'}">${n}</b><span>${legal?`<span class="ins-legal">${esc(i18tn('sd_n_legal_row',legal,{n:legal}))}</span>`:esc(i18t(acc?'sd_accepted_before':'sd_none_legal'))}</span></span></td>
      <td><span class="ins-c2"><b title="${esc(sdBookLabel(c))}">${esc(sdBookLabel(c))}</b><span>${esc(kind)}</span></span></td>
      <td><span class="ins-c2"><b>${esc(day||'—')}</b><span>${esc(sdByWord(c))}</span></span></td></tr>`;
}
function sdDevListHtml(d, rows){
  const cols=[{t:i18t('sd_col_contract')},{t:i18t('sd_col_departures'),w:160},{t:i18t('sd_col_book'),w:170,rank:2},{t:i18t('sd_col_checked'),w:140,rank:1}];
  sdSpread('sd-dev', cols, [{t:i18t('reg_col_ref'),w:100},{t:i18t('cu_col_customer'),w:180}]);
  /* the box's words narrow the rows by what each row says */
  const html=new Map(rows.map(c=>[c, sdDevRowHtml(c)]));
  const shown=rows.filter(c=>sdQHit(html.get(c)));
  let body='';
  const order=[];
  [['open','sd_g_open','sd_g_open_r','amber'],['signed','sd_g_signed','sd_g_signed_r','gray']].forEach(([k,lab,right,tone])=>{
    const g=shown.filter(c=>k==='open'?stdOpenToChange(c):!stdOpenToChange(c)).sort(sdDevSort);
    if(!g.length) return;
    order.push(...g);
    body+=`<tr class="ins-grp" data-sd-grp="${k}"><td colspan="${cols.length}"><span class="ins-g"><i class="ins-dot2 is-${tone}" aria-hidden="true"></i>${esc(i18t(lab))}<span class="n">${g.length}</span><span class="ins-g-r">${esc(i18t(right))}</span></span></td></tr>`+g.map(c=>sdKeepTds('sd-dev',html.get(c))).join('');
  });
  _sdShown.deviations=order.map(c=>c.id);
  if(!shown.length){
    const f=sdDevFilters();
    const narrowing=SD_DEV_CHIPS.some(k=>String(f[k])!==String(SD_DEV_DEF[k]));
    const msg=!d.book.length?i18t('sd_dev_unchecked'):(rows.length&&String(_sdQ||'').trim())?i18t('sd_none_q'):narrowing?i18t('sd_none_match'):i18t('sd_dev_none');
    body=`<tr class="ins-empty"><td colspan="${cols.length}">${esc(msg)}${narrowing?`<br><button type="button" class="ui-link" data-sd-clear style="margin-top:8px">${esc(i18t('ob_clear_filters'))}</button>`:''}</td></tr>`;
  }
  return sdTableHtml('sd-lt sd-dev', cols, body, 'sd-dev');
}
function sdDevPanelOpts(c, d){
  const deps=stdDepartures(c).slice().sort((a,b)=>(stdNeedsLegal(b)-stdNeedsLegal(a))||((a.status==='missing')-(b.status==='missing')));
  const legal=deps.filter(stdNeedsLegal).length;
  const meets=stdMeets(c);
  const total=((c.playbook&&c.playbook.verdicts)||[]).length;
  let kind=''; try{ kind=(typeof cKind==='function')?cKind(c):''; }catch(_){ globalThis.hatiQuiet?.('views/library:sdDevPanelOpts', _); kind=''; }
  const stage=(typeof statusLabel==='function')?statusLabel(c.status):String(c.status||'');
  const bookLabel=sdBookLabel(c);
  const status=esc(i18tn('sd_st_deps',deps.length,{n:deps.length}))+(legal?` <span class="x">·</span> <span class="ins-legal">${esc(i18tn('sd_st_legal',legal,{n:legal}))}</span>`:'');
  let body=insKvHtml([
    { k:'checked', label:i18t('sd_col_checked'), v:esc(sdDay(c.playbook&&c.playbook.checkedAt,true)) },
    { k:'by', label:i18t('sd_f_by'), v:esc(i18t((c.playbook&&c.playbook.source)==='ai'?'sd_copilot':'sd_rules')) },
    { k:'book', label:i18t('sd_col_book'), v:esc(bookLabel), wide:true },
    { k:'meets', label:i18t('sd_f_meets'), v:esc(i18t('sd_meets_n',{n:meets.length,of:total})) },
    { k:'stage', label:i18t('sd_f_stage'), v:esc(stage) } ]);
  body+=deps.map(v=>{
    const L=d.lib.find(x=>sdSame(x.category,v.category));
    const lim=sdBaseLimit(v.category);
    const std=L?(lim?sdLimitWords(lim)+' · ':'')+(L.name||L.category):(v.position||i18t('sd_held_in_book',{book:bookLabel}));
    const who=v.accepted||null;
    return `<section class="ins-sec sd-dep"><div class="ins-dvh"><b>${esc(v.category||'')}</b><span class="st">${esc(i18t(v.status==='missing'?'sd_missing':'sd_departs'))}</span>${
        who?`<span class="ok">${esc(i18t('sd_accepted'))}</span>`:stdNeedsLegal(v)?`<span class="lg">${esc(i18t('sd_needs_legal_yes'))}</span>`:''}</div>
      <p class="ins-lbl">${esc(i18t('sd_lbl_paper'))}</p>${v.status==='missing'?`<p class="ins-p">${esc(i18t('sd_paper_nothing'))}</p>`
        :v.quote?`<blockquote class="ins-q">“${esc(v.quote)}”</blockquote>`:`<p class="ins-note">${esc(i18t('sd_paper_noquote'))}</p>`}
      <p class="ins-lbl">${esc(i18t('sd_lbl_standard'))}</p><p class="ins-p">${esc(std)}</p>
      ${who?`<p class="ins-lbl">${esc(i18t('sd_accepted'))}</p><p class="ins-p">${esc(i18t('sd_accepted_by',{who:who.by||'',date:sdDay(who.at,true),why:who.why||''}))}</p>`:''}
      <button type="button" class="ui-link" style="margin-top:8px" ${L?`data-sd-gostd="${esc(String(L.id))}"`:`data-sd-gobook="${esc(stdBookOf(c))}"`}>${esc(L?i18t('sd_see_std'):i18t('sd_see_book',{book:bookLabel}))}</button></section>`;
  }).join('');
  if(meets.length) body+=insSecHtml(i18t('sd_sec_meets'),meets.length,`<p class="ins-p">${meets.map(v=>esc(v.category||'')).join(' · ')}</p>`,'sd-meets');
  const acts=[{ k:'open', kind:'accent', label:i18t('ins_open_contract'), run:()=>sdOpenContract(c.id) }];
  const may=(typeof canEdit==='function'&&canEdit());
  const ai=!!((typeof API_MODE==='function')&&API_MODE()&&state.aiConfigured);
  const menu=may?insMenuItemHtml({ k:'check', label:i18t('sd_check_again'), icon:'refresh', says:i18t(ai?'sd_check_ai':'sd_check_rules') }):'';
  /* EVERY PARTY BUT OURS under the contract's name (26 Sep 2026) — the list
     panel's own reading and its own lines (insParties / insPartiesHtml), so a
     multi-party contract names them all here too; two parties draw exactly
     the counterparty they drew. */
  const many=(typeof insParties==='function')?insParties(c):[];
  return {
    item:{ id:c.id },
    head:{ eyebrow:`<span class="ins-ref">${esc(sdRef(c))}</span>${kind?' · '+esc(kind):''} · ${esc(stage)}`, title:c.name||'',
      sub:many.length?insPartiesHtml(many):esc(c.counterparty||''), tone:legal?'ruby':'amber', status, acts, menuHtml:menu, moreAria:i18t('reg_more_actions') },
    acts, body,
    onMenu:act=>{ if(act==='check') Promise.resolve(sdCheckAgain(c)).catch(err => globalThis.hatiQuiet?.('views/library:onMenu (2)', err)); },
  };
}
function sdOpenContract(id){
  /* Open contract lands where every list's does (`regOpenContract`): a
     code-named stand-in is stopped first, then Home's Document on the
     reader's own "A contract opens on" ('open'); the room only where Home
     cannot take it. */
  if(typeof codeNameStop==='function'&&codeNameStop(getContract(id))) return;
  if(typeof pdOpenOnHome==='function'&&pdOpenOnHome(id,'open')) return;
  if(typeof selectContract==='function') selectContract(id);
  else if(typeof openWorkspace==='function') openWorkspace(id);
}
/* CHECK AGAIN IS THE CHECKS CARD'S OWN ACT, written out the same way — the
   same runner, the same audit line, the same save — and it asks first where
   Copilot reads, because that read is paid for. The record is fetched whole
   first: the list holds the LIGHT copy, and a save of a light copy is not a
   save of the contract. */
async function sdCheckAgain(c){
  if(!(typeof canEdit==='function'&&canEdit())) return;
  const ai=!!((typeof API_MODE==='function')&&API_MODE()&&state.aiConfigured);
  /* A FIRST CHECK IS NOT ASKED AS "AGAIN" (owner, 16 Nov 2026: the panel's buttons "using common sense"): pressed on
     "Standards · Not checked yet · Check", the question said "…against your standards again?" over "Check again".
     The whole record is read first, so whether it was ever checked is the record's answer, not the light list's. */
  try{ if(typeof ensureFull==='function') await ensureFull(c); }catch(_){ globalThis.hatiQuiet?.('views/library:sdCheckAgain (1)', _); toast(i18t('sd_check_failed'),'err'); return; }
  let before=false; try{ const R=(typeof stdRowReading==='function')?stdRowReading(c):null; before=!!(R&&R.total); }catch(_){ globalThis.hatiQuiet?.('views/library:sdCheckAgain (2)', _); before=false; }
  const k=before?'':'1';
  if(ai&&!await confirmDialog({ title:i18t('sd_check_q'+k,{ref:sdRef(c)}), message:i18t('sd_check_ai'+k), confirmLabel:i18t('sd_check_go'+k) })) return;
  const res=await runPlaybookReview(c);
  if(res&&!res.error){
    c.playbook=res;
    logAudit(c,'Playbook',`Reviewed against ${res.label} — ${deviationSummary(c).dev} deviation(s), ${deviationSummary(c).miss} missing`);
    persist(c);
    toast(i18t('sd_checked_toast',{book:res.label||''}),'ok');
  }
  if(state.view==='playbook') sdRepaint();
}
/* A repaint that keeps the reader's place: the page's own scrollers carry ids
   so keepScroll can put them back. */
function sdRepaint(){ if(typeof keepScroll==='function') keepScroll(()=>renderPlaybookPage()); else renderPlaybookPage(); }
/* ---- THE LINKS BETWEEN THE TABS — each one presses the tab's own button ---- */
/* the one tab press (pbTabGo), so a link lands on its list even where the
   list head leaves that tab out for having nothing in it */
function sdGoTab(k){ pbTabGo(k); }
function sdSelectIn(tab, id){
  const seat={ clauses:'std:clauses', playbook:'std:books', deviations:'std:dev' }[tab];
  if(seat) insSelect(seat, id);
}
function sdGoBook(key){
  sdSelectIn('playbook', key);
  sdGoTab('playbook');
  sdPaintSection('playbook');
}
function sdGoClause(id){
  sdSelectIn('clauses', id);
  sdGoTab('clauses');
  sdPaintSection('clauses');
}
function sdGoDev(o){
  const f=sdDevFilters();
  Object.assign(f, SD_DEV_DEF, o&&o.filters||{});
  if(o&&o.id) sdSelectIn('deviations', o.id);
  /* the list drawn with its filters first, so the tab the press lights (and
     the head's chips) count what it shows */
  sdPaintSection('deviations');
  sdGoTab('deviations');
}
/* ---- THE PAGE ---- */
function sdPageHtml(tabRow, tab, d){
  const offer=(!_sdOfferGone&&typeof stdDraftWorthOffering==='function'&&stdDraftWorthOffering())
    ? (()=>{ const n=(typeof stdSignedBook==='function')?stdSignedBook().length:0;
        return `<div class="ins-offer sd-info" data-sd-offer>${typeof icon==='function'?icon('info','w-4 h-4'):''}<span><b>${esc(i18t('std_draft_still_default'))}.</b> ${esc(i18tn('sd_offer_sub',n,{n}))}</span><span class="sp"></span>
          <button type="button" class="ui-link" data-sd-draft-go title="${esc(i18tn('std_draft_go',n,{n}))}">${esc(i18t('sd_offer_go'))}</button>
          <button type="button" class="ui-btn ui-btn-plain ui-btn-icon" data-sd-draft-no title="${esc(i18t('std_draft_by_hand'))}" aria-label="${esc(i18t('std_draft_by_hand'))}">${typeof icon==='function'?icon('x','w-3.5 h-3.5'):'×'}</button></div>`; })()
    : '';
  /* ---- THE LEGORA WAY (the owner's pick, 21 Oct 2026, Part 8) ---- The
     shared head's lower half is the ONE list head: the box, the three lists
     as its one tab row (they were drawn once per card), the filters of
     Portfolio deviations only once added. The band's three figures are the
     head's facts line (sdFigsLine) and Our paper's switch stands at the
     box's right (paperLhHtml); the cards' own heads ("Clause library (6)" and its search
     box) and the deviations' labelled filter bar went with them. The lists
     are drawn FIRST, so the tab row counts what they show (_sdShown). The
     offer is still an info strip whose way forward is a link. */
  const lists={ clauses:sdClauseListHtml(d), playbook:sdBookListHtml(d), deviations:sdDevListHtml(d, sdDevRows(d, sdDevFilters())) };
  const head=(typeof lhHtml==='function')?paperLhHtml(SD_LH,{ frame:'foot', cls:'sd-band' },paperSegHtml('standards','playbook')):'';
  const sec=(k, label, id, extra)=>`<div class="ins-body" data-pb-sec="${k}"${tab===k?'':' hidden'}>
      <section class="ins-card" aria-label="${esc(i18t(label))}">
        ${extra||''}
        <div class="ins-scroll" id="${id}">${lists[k]}</div>
        <div class="sd-foot" data-sd-foot>${sdFootHtml(k)}</div>
      </section>
    </div>`;
  return `<div class="view-enter ins-page sd-ins sap-page" data-ins-page="playbook" data-ins="1">
    ${head}
    ${sec('clauses', 'lib_clause_library', 'sd-scroll-clauses', offer)}
    ${sec('playbook', 'lib_negotiation_playbook', 'sd-scroll-books')}
    ${sec('deviations', 'lib_portfolio_deviations', 'sd-scroll-dev')}
    ${''/* JAMBO'S PANEL ON OUR STANDARDS (owner, 19 Oct 2026: "our paper page in
           the our standards tab does not have jambo"): the three lists share the
           ONE list panel every list page draws (#ins-panel, jlFrame) — it was
           three bare panels, one per list, never dressed as his */}
    <aside id="ins-panel" class="ins-panel" aria-label="${esc(i18t('sd_panel_clause'))}"></aside>
  </div>`;
}
/* ONE FOOT under each list: every row is drawn, so "1–n of n" */
function sdFootHtml(tab){
  const n=(_sdShown[tab]||[]).length;
  return (typeof lhFootHtml==='function')?lhFootHtml(SD_LH, n, n, 0, { cls:'ins-foot' }):'';
}
/* ONE TAB'S LIST AND PANEL, painted from the readings of THIS paint. A filter,
   a link from another tab or a save redraws the section it touched and
   nothing else — a press that filters may not throw the reader's place.
   Portfolio deviations' list is drawn again on every paint (its filters move
   it); the words in the box draw every list again ({ rows:true }). */
let _sdData = null;
let _sdMayEdit = false;
function sdPaintSection(tab, o){
  const d=_sdData; if(!d) return;
  const sec=document.querySelector(`.sd-ins [data-pb-sec="${tab}"]`); if(!sec) return;
  if(tab==='deviations'||(o&&o.rows)){
    const sc=sec.querySelector('.ins-scroll');
    if(sc) sc.innerHTML=tab==='clauses'?sdClauseListHtml(d):tab==='playbook'?sdBookListHtml(d):sdDevListHtml(d, sdDevRows(d, sdDevFilters()));
    const ft=sec.querySelector('[data-sd-foot]'); if(ft) ft.innerHTML=sdFootHtml(tab);
    if(tab==='deviations') sdWireDevControls(sec);
  }
  sdWireList(tab);
}
/* the empty list's own way back ("Clear filters", where the filters left
   nothing); the filters themselves are the list head's chips */
function sdWireDevControls(sec){
  const f=sdDevFilters();
  sec.querySelectorAll('[data-sd-clear]').forEach(b=>b.addEventListener('click',()=>{ Object.assign(f, SD_DEV_DEF); sdPaintSection('deviations');
    if(typeof lhHeadSync==='function') lhHeadSync(SD_LH); }));
}
/* The list's hands and its panel, per tab: the ids a tab lists, how one row
   is named, what its panel says and what "open" means for it — the editor
   for a standard or a book, the contract for a departure. */
function sdWireList(tab){
  const d=_sdData; if(!d) return;
  const mayEdit=_sdMayEdit;
  /* the ids each list SHOWS (the box's words held), in the order it draws them */
  const spec={
    clauses:{ seat:'std:clauses', attr:'data-sd-row', ids:()=>_sdShown.clauses.slice(),
      panel:id=>{ const cl=d.lib.find(x=>String(x.id)===id); return cl?sdClausePanelOpts(cl,d,mayEdit):null; },
      open:id=>{ if(!mayEdit) return; const i=clauseLibrary().findIndex(x=>String(x.id)===id); if(i>=0) openClauseEditor(i); },
      host:'ins-panel', empty:'sd_panel_none_clause' },
    playbook:{ seat:'std:books', attr:'data-sd-book', ids:()=>_sdShown.playbook.slice(),
      panel:id=>(d.pb[id]?sdBookPanelOpts(id,d,mayEdit):null),
      open:id=>{ if(mayEdit) openPlaybookEditor(id); },
      host:'ins-panel', empty:'sd_panel_none_book' },
    deviations:{ seat:'std:dev', attr:'data-sd-dev', ids:()=>_sdShown.deviations.slice(),
      panel:id=>{ const c=d.off.find(x=>x.id===id); return c?sdDevPanelOpts(c,d):null; },
      open:id=>sdOpenContract(id),
      host:'ins-panel', empty:'sd_panel_none_dev' },
  }[tab];
  if(!spec) return;
  const sec=document.querySelector(`.sd-ins [data-pb-sec="${tab}"]`); if(!sec) return;
  const tb=sec.querySelector('table.sd-lt tbody');
  const idOf=t=>t.getAttribute(spec.attr);
  const id=insPick(spec.seat, spec.ids());
  if(tb) insMarkRow(tb,'[data-ins-row]',idOf,id);
  const paint=k=>{
    /* ONE PANEL FOR THREE LISTS (19 Oct 2026): only the list on show paints it */
    if(sec.hidden) return;
    const o=k?spec.panel(k):null;
    if(!o){ insPaintPanel({ host:spec.host, empty:i18t(spec.empty) }); return; }
    insPaintPanel(o);
    sdWirePanel(spec.host);
  };
  paint(id);
  const row=id&&tb?tb.querySelector(`[${spec.attr}="${CSS.escape(String(id))}"]`):null;
  if(row&&typeof row.scrollIntoView==='function'&&!sec.hidden) row.scrollIntoView({ block:'nearest' });
  if(tb) insListWire(tb,{ rowSel:'[data-ins-row]', idOf,
    onSelect:k=>{ insSelect(spec.seat,k); insMarkRow(tb,'[data-ins-row]',idOf,k); paint(k); },
    onOpen:k=>spec.open(k) });
}
/* The doors inside a panel: to another tab, to a contract, and the two
   learned moves — each of them an act that already exists. */
/* Which standard the panel is showing: the inspector stamps it on its host. */
function sdPanelClauseId(pan){ const h=pan&&(pan.hasAttribute('data-ins-id')?pan:pan.closest('[data-ins-id]')); return h?h.getAttribute('data-ins-id'):null; }
function sdWirePanel(hostId){
  const pan=document.getElementById(hostId); if(!pan) return;
  pan.querySelectorAll('[data-sd-godev]').forEach(b=>b.addEventListener('click',()=>
    sdGoDev({ id:b.getAttribute('data-sd-godev'), filters:{ std:b.getAttribute('data-sd-cat')||'all' } })));
  pan.querySelectorAll('[data-sd-devcat]').forEach(b=>b.addEventListener('click',()=>
    sdGoDev({ filters:{ std:b.getAttribute('data-sd-devcat') } })));
  pan.querySelectorAll('[data-sd-bookdev]').forEach(b=>b.addEventListener('click',()=>{
    const k=b.getAttribute('data-sd-bookdev'), cat=b.getAttribute('data-sd-cat');
    sdGoDev({ filters:{ book:k==='_default'?'all':k, std:cat||'all' } });
  }));
  pan.querySelectorAll('[data-sd-gostd]').forEach(b=>b.addEventListener('click',()=>sdGoClause(b.getAttribute('data-sd-gostd'))));
  pan.querySelectorAll('[data-sd-gobook]').forEach(b=>b.addEventListener('click',()=>sdGoBook(b.getAttribute('data-sd-gobook'))));
  let L=null;
  const learned=()=>{ if(!L){ try{ L=stdLearned(); }catch(_){ globalThis.hatiQuiet?.('views/library:learned', _); L=null; } } return L; };
  const row=k=>((learned()||{}).proposals||[]).find(p=>p.key===k)||null;
  pan.querySelectorAll('[data-sd-pref]').forEach(b=>b.addEventListener('click',()=>{ const x=row(b.getAttribute('data-sd-pref')); if(x) Promise.resolve(stdOpenPreferred(x)).catch(err => globalThis.hatiQuiet?.('views/library:sdWirePanel (1)', err)); }));
  /* THE THREE CHOICES, the confirm, and the doors to the rounds (O-19). */
  pan.querySelectorAll('[data-sd-move]').forEach(b=>b.addEventListener('click',()=>{
    const id=sdPanelClauseId(pan); if(!id) return;
    _sdLearnPick={ id, move:b.getAttribute('data-sd-move') }; sdRepaint();
  }));
  pan.querySelector('[data-sd-move-cancel]')?.addEventListener('click',()=>{ _sdLearnPick=null; sdRepaint(); });
  pan.querySelector('[data-sd-move-go]')?.addEventListener('click',()=>{
    const id=sdPanelClauseId(pan); const cl=id&&clauseLibrary().find(x=>String(x.id)===String(id));
    if(cl&&_sdLearnPick) sdLearnApply(cl,_sdLearnPick.move);
  });
  pan.querySelectorAll('[data-sd-open-c]').forEach(b=>b.addEventListener('click',()=>sdOpenContract(b.getAttribute('data-sd-open-c'))));
  pan.querySelectorAll('[data-sd-fb]').forEach(b=>b.addEventListener('click',()=>{
    const x=row(b.getAttribute('data-sd-fb')); if(!x) return;
    const cl=(typeof clauseById==='function')?clauseById(x.clause):null;
    Promise.resolve(precedentAdopt(x.key,{ ...x, current:cl?String(cl.fallback||'')||null:null })).catch(err => globalThis.hatiQuiet?.('views/library:sdWirePanel (2)', err));
  }));
}
/* THE COMPARISON THE OFFER PROMISES, in a window of its own: the classic
   card's own table (renderStandardsDraft), drawn open. Its moves go through
   stdOpenPreferred as they always did. */
function sdOpenDraftCompare(){
  if(typeof openModal!=='function'||typeof renderStandardsDraft!=='function') return;
  openModal(`<div style="padding:20px 22px">
    <div id="standards-draft"></div>
    <div class="dlg-foot" style="display:flex;justify-content:flex-end;gap:var(--s-2);margin-top:var(--s-3)">
      <button type="button" class="ui-btn" data-sd-draft-close>${esc(i18t('act_close'))}</button></div></div>`,
    { maxWidth:(window.DLG_W&&DLG_W.xl)||'760px' });
  if(typeof stdDraftSetOpen==='function') stdDraftSetOpen(true);
  renderStandardsDraft();
  if(typeof stdDraftSetOpen==='function') stdDraftSetOpen(false);
  document.querySelector('[data-sd-draft-close]')?.addEventListener('click',()=>closeModal());
}
function sdWire(d, mayEdit){
  _sdData=d; _sdMayEdit=!!mayEdit;
  pbPaintHead();
  const root=document.querySelector('.sd-ins'); if(!root) return;
  root.querySelector('[data-sd-draft-go]')?.addEventListener('click',sdOpenDraftCompare);
  root.querySelector('[data-sd-draft-no]')?.addEventListener('click',()=>{ _sdOfferGone=true; root.querySelector('[data-sd-offer]')?.remove(); });
  const dev=root.querySelector('[data-pb-sec="deviations"]'); if(dev) sdWireDevControls(dev);
  PB_PAGE_TABS.forEach(sdWireList);
}

Object.assign(window,{tplnTone,tplnShort,tplnSecHtml,TPLN_BLANKS_SHOWN,tplnKindOf,tplnKindName,tplnShelfBadge,tplnKindBadge,tplnShelfNow,tplnBlanksOf,tplnBarsHtml,tplnUsedMostHtml,tplCanDraftFrom,tplnBack,tplnPanelFive,tplnOursGo,tplPageRows,sdPlace,sdPlacePut,pbTabGo,paperSegHtml,sdSettledHtml,sdLearnApply,sdLearnProposal,sdLearnChartHtml,sdLearnNewText,sdPanelClauseId,tplPlace,tplPlacePut,pbInsMounted,pbPaintHead,sdData,sdHeads,sdFirm,sdLimitWords,sdLegalLine,sdClausePanelOpts,sdBookPanelOpts,sdDevPanelOpts,sdDevRows,sdDevFilters,SD_DEV_DEF,SD_DEV_CHIPS,SD_WHERE_MAX,sdPaintSection,sdGoTab,sdGoBook,sdGoClause,sdGoDev,sdCheckAgain,sdOpenDraftCompare,
  tplOvFit,HATI_SAMPLES,openBlanksEditor,_tplPreviewHtml,_tplSourceLabel,_richSelection,_richReplaceRange,
  templateVersionNo,templateVersions,templateUsage,templateUsageLabel,saveTemplateVersion,
  PAPER_TABS,customTemplatesLive,templateOriginOf,tplListArchiveSet,paperTabsHtml,paperTabsWire,tplEditReworded,openTemplateEditor,openTemplateVersions,deleteTemplateGuarded,tplMakeItOurs,tplBuiltinDraftBody,tplBuiltinKey,openBulkCreateModal,openTemplateFillModal,buildFromCustomTemplate,updateTemplateRecord,createFromCustomTemplate,customTemplates,importHatiSample,openTemplatePreview,openCreateTemplateModal,openUploadTemplateModal,renderPlaybookPage,renderTemplatesPage,tplOverviewData,tplOverviewHtml,tplHealthData,tplHealthHtml,TPL_HEALTH_ROWS,tplPageRefilter,tplRowContracts,tplBookHtml,tplBookShelvesHtml,tplPfHtml,tplPfGroups,tplPfChosen,tplPfPaperHtml,TPL_PF_SHELVES,_tplPf,TPL_PF_DAYS,tplPfShelfOpen,tplPfDocStamp,tplPfTally,tplPfStats,tplPfVersion,tplPfStream,tplPfBookKey,tplPfBlanksHtml,tplPfLabels,tplPfDocLoad,tplPfFacts,tplPfVerbs,tplDraftFrom,tplShortStream,TPL_PF_SIG_RE,tplPfSheetSections,tplPfMarkPlace,tplPfMarksPaint,tplPfReadOf,tplPfTimes,tplPfSaid,tplPfChips,tplPfJamboHtml,tplPfPageSay,tplPfPanelPaint,tplPfHeadFacts,tplPfAfterPaint,paperStandardsCount,paperTabCounts,tplBookRepaint,tplBookWire,tplBookGlanceHtml,TPL_BOOK_SECS,tplOvCardHtml,tplOvPanelsHtml,tplOvRateInk,bucketStreamName,tplPageTab,tplPageSetTab,tplGoList,tplGoBucket,tplOvRoll,TPL_PAGE_TABS,tplRowPile,tplRowWants,TPL_PILES,tplRowMoreMenu,tplPageRowHtml,tplPageFiltered,tplListIns,tplInsPaint,tplPanelOpts,tplPanelActs,tplReadOf,tplColDefs,saveContractAsTemplate,saveCustomTemplates,saveTemplateRecord});
