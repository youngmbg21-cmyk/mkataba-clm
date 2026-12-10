// HaTi — signature capture pad (Layer 2: the visible mark).
// DocuSign-style: each signer freely chooses Draw / Type / Upload. The result
// is a PNG data URL + metadata; its hash is folded into the SHA-256 seal
// (see sealString/finalizeExecution) so the mark is as tamper-evident as the
// text. Identity (login / email OTP) is handled elsewhere — this is only the
// mark. Globals are window-attached to match the app's single-scope model.

const SIG_W = 520, SIG_H = 170;               // captured mark canvas size (px)
const SIG_LS_KEY = 'hati_saved_sig';          // adopt-and-reuse store (both modes)

// A few handwriting styles for the Type tab. Web-safe cursive stacks — the
// rendered PNG bakes whatever the browser has, so no webfont download needed.
const SIG_FONTS = [
  { id:'flow',    get label(){ return i18t('si_flowing'); },   css:"'Segoe Script','Bradley Hand','Snell Roundhand','Apple Chancery',cursive" },
  { id:'brush',   get label(){ return i18t('si_brush'); },     css:"'Brush Script MT','Segoe Script',cursive" },
  { id:'formal',  get label(){ return i18t('si_formal'); },    css:"'Snell Roundhand','Apple Chancery','Segoe Script',cursive" },
];

/* E16 B4: A SAVED SIGNATURE IS ONE PERSON'S. It was kept per browser, so the next person who signed on that computer
   was offered the last one's mark. It now carries WHO it is (the signed-in person, or on the other side's page the
   link they came by — a one-way fingerprint, never the link itself), is offered only to them, and is cleared at
   sign-out (logout) and when someone else signs in (sigForgetUnlessFor, js/api.js). An older one with no owner is
   not offered and is cleared. */
const _sigAttr = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
function sigWhoNow(){
  try{
    if(typeof REMOTE!=='undefined' && REMOTE && REMOTE.me && REMOTE.me.id) return 'u:'+REMOTE.me.id;
    const m=/[#&]share=t:([^&]+)/.exec(String(location.hash||''));
    if(m){ let h=0x811c9dc5; for(const ch of m[1]){ h^=ch.charCodeAt(0); h=Math.imul(h,0x01000193)>>>0; } return 'link:'+h.toString(36); }
  }catch(e){ globalThis.hatiQuiet?.('signature:sigWhoNow', e); }
  return null;
}
/* E16 Deep Check (B4 sibling): the other things this browser keeps that are ONE PERSON'S words — the template
   builder's unsaved drafts — leave with them too, and are cleared when someone else signs in (LS_WHO_KEY says whose
   they are). What the browser keeps beyond these is a page's place or a setting, never a person's words. */
const SIG_PERSON_KEYS=['hati.v1.tbDrafts'];
const LS_WHO_KEY='hati.v1.lsWho';
function sigForgetPersonal(){
  for(const k of SIG_PERSON_KEYS){ try{ localStorage.removeItem(k); }catch(e){ globalThis.hatiQuiet?.('signature:sigForgetPersonal', e); } }
  try{ localStorage.removeItem(LS_WHO_KEY); }catch(e){ globalThis.hatiQuiet?.('signature:sigForgetPersonal who', e); }
}
function sigForget(){ try{ localStorage.removeItem(SIG_LS_KEY); }catch(e){ globalThis.hatiQuiet?.('signature:sigForget', e); } sigForgetPersonal(); }
function sigForgetUnlessFor(who){
  try{ const s=JSON.parse(localStorage.getItem(SIG_LS_KEY)||'null'); if(s && (!who || s.who!==who)) localStorage.removeItem(SIG_LS_KEY); }
  catch(e){ globalThis.hatiQuiet?.('signature:sigForgetUnlessFor', e); try{ localStorage.removeItem(SIG_LS_KEY); }catch(_){ globalThis.hatiQuiet?.('signature:sigForgetUnlessFor rm', _); } }
  try{ if(localStorage.getItem(LS_WHO_KEY)!==(who||null)){ sigForgetPersonal(); if(who) localStorage.setItem(LS_WHO_KEY, who); } }
  catch(e){ globalThis.hatiQuiet?.('signature:sigForgetUnlessFor who', e); }
}
function getSavedSignature(){
  const who=sigWhoNow();
  try{ const s=JSON.parse(localStorage.getItem(SIG_LS_KEY)||'null'); if(!s) return null;
    if(!who || s.who!==who){ localStorage.removeItem(SIG_LS_KEY); return null; }
    const out={...s}; delete out.who; return out; }
  catch(e){ globalThis.hatiQuiet?.('signature:getSavedSignature', e); return null; }
}
function setSavedSignature(sig){
  try{ const who=sigWhoNow();
    if(sig && who) localStorage.setItem(SIG_LS_KEY, JSON.stringify({...sig, who})); else localStorage.removeItem(SIG_LS_KEY); }
  catch(e){ globalThis.hatiQuiet?.('signature:setSavedSignature', e); }
}

// Render typed text onto a transparent canvas in the chosen style → PNG.
function renderTypedSignature(name, fontCss){
  const cv=document.createElement('canvas'); cv.width=SIG_W; cv.height=SIG_H;
  const ctx=cv.getContext('2d');
  ctx.clearRect(0,0,SIG_W,SIG_H);
  ctx.fillStyle='#15324a'; ctx.textAlign='center'; ctx.textBaseline='middle';
  // shrink to fit width
  let size=64;
  do { ctx.font=`${size}px ${fontCss}`; if(ctx.measureText(name).width<=SIG_W-40) break; size-=2; } while(size>20);
  ctx.fillText(name||'', SIG_W/2, SIG_H/2+4);
  return cv.toDataURL('image/png');
}

// Downscale an uploaded image to fit the mark box, transparent-padded → PNG.
function normaliseUploadedSignature(file){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{
      const cv=document.createElement('canvas'); cv.width=SIG_W; cv.height=SIG_H;
      const ctx=cv.getContext('2d');
      const scale=Math.min((SIG_W-16)/img.width,(SIG_H-16)/img.height,1);
      const w=img.width*scale, h=img.height*scale;
      ctx.drawImage(img,(SIG_W-w)/2,(SIG_H-h)/2,w,h);
      resolve(cv.toDataURL('image/png'));
    };
    img.onerror=()=>reject(new Error(i18t('si_img_fail')));
    const rd=new FileReader(); rd.onload=()=>{ img.src=rd.result; }; rd.onerror=()=>reject(new Error(i18t('si_file_fail'))); rd.readAsDataURL(file);
  });
}

/* Open the pad. Resolves to { form, image, imageHash, typedName, font } or null
   if cancelled. `opts.name` pre-fills the Type tab; `opts.saved` (default true)
   offers the adopted signature if one exists. */
function openSignaturePad(opts={}){
  const wantSaved = opts.saved!==false;
  const saved = wantSaved ? getSavedSignature() : null;
  return new Promise(resolve=>{
    const ov=document.createElement('div');
    ov.id='sig-pad';
    ov.style.cssText='position:fixed;inset:0;z-index:95;display:flex;align-items:center;justify-content:center;padding:var(--s-4)';
    const C='var(--color-divider)', ACC='var(--color-accent)', TXT='var(--color-text)', N6='var(--color-neutral-600)', N7='var(--color-neutral-700)';
    ov.innerHTML=`
      <div style="position:absolute;inset:0;background:color-mix(in srgb,#2b2b2d 45%,transparent)"></div>
      <div class="modal-in" style="position:relative;width:100%;max-width:560px;background:var(--color-surface);border:1px solid ${C};box-shadow:var(--shadow-lg);border-radius:var(--radius);overflow:hidden">
        <div style="padding:var(--s-4) 20px 0">
          <div style="display:flex;align-items:center;gap:var(--s-2);">
            <span style="color:${ACC};display:inline-flex">${icon('finger','w-4 h-4')}</span>
            <h2 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:16px;color:${TXT};margin:0;">${i18t('si_adopt')}</h2>
          </div>
          <p style="font-size:var(--t-meta);color:${N6};margin:6px 0 var(--s-3);line-height:1.5;">${i18t('si_draw_type_upload')}</p>
          <div id="sig-tabs" style="display:flex;gap:var(--s-1);border-bottom:1px solid ${C};">
            ${['draw','type','upload'].map((k,i)=>`<button data-sig-tab="${k}" style="flex:0 0 auto;padding:var(--s-2) 14px;font:inherit;font-size:var(--t-body);font-weight:var(--w-strong);font-family:var(--font-heading);letter-spacing:.02em;cursor:pointer;background:none;border:0;border-bottom:2px solid transparent;color:${N6};">${k==='draw'?'Draw':k==='type'?'Type':'Upload'}</button>`).join('')}
            ${saved?`<button data-sig-tab="saved" style="margin-left:auto;padding:var(--s-2) 14px;font:inherit;font-size:var(--t-body);font-weight:var(--w-strong);font-family:var(--font-mono);cursor:pointer;background:none;border:0;border-bottom:2px solid transparent;color:${N6};">${typeof icon === 'function' ? icon('star', 'w-3.5 h-3.5') : '★'} Saved</button>`:''}
          </div>
        </div>
        <div style="padding:var(--s-4) 20px var(--s-1)">
          <!-- DRAW -->
          <div data-sig-pane="draw">
            <canvas id="sig-canvas" width="${SIG_W}" height="${SIG_H}" style="width:100%;height:auto;border:1.5px dashed ${C};border-radius:var(--radius);background:var(--color-bg);touch-action:none;cursor:crosshair;display:block"></canvas>
            <button id="sig-clear" type="button" class="ui-link" style="margin-top:var(--s-2)">Clear</button>
          </div>
          <!-- TYPE -->
          <div data-sig-pane="type" style="display:none">
            <input id="sig-typed" type="text" value="${String(opts.name||'').replace(/"/g,'&quot;')}" placeholder="${i18t('si_type_full_name')}" style="width:100%;min-height:38px;border:var(--fld-edge);border-bottom:1px solid ${C};background:var(--fld-bg);border-radius:var(--fld-r);padding:var(--s-2) var(--s-3);font-size:var(--t-card);color:${TXT};outline:none;margin-bottom:10px"/>
            <div id="sig-type-preview" style="height:${SIG_H*0.55}px;border:1.5px dashed ${C};border-radius:var(--radius);background:var(--color-bg);display:grid;place-items:center;overflow:hidden"></div>
            <div id="sig-style-pick" style="display:flex;gap:var(--s-2);margin-top:10px;flex-wrap:wrap"></div>
          </div>
          <!-- UPLOAD -->
          <div data-sig-pane="upload" style="display:none">
            <label style="display:grid;place-items:center;height:${SIG_H}px;border:1.5px dashed ${C};border-radius:var(--radius);background:var(--color-bg);cursor:pointer;text-align:center;padding:var(--s-3)">
              <input id="sig-file" type="file" accept="image/*" style="display:none"/>
              <span id="sig-upload-label" style="font-size:var(--t-meta);color:${N7};line-height:1.6">${icon('upload','w-5 h-5')}<br>${i18t('si_click_upload')}</span>
            </label>
          </div>
          <!-- SAVED -->
          ${saved?`<div data-sig-pane="saved" style="display:none">
            <div style="height:${SIG_H}px;border:1.5px solid ${C};border-radius:var(--radius);background:var(--color-bg);display:grid;place-items:center;overflow:hidden"><img src="${window.sigImageSrc?sigImageSrc(saved.image):''}" alt="${i18t('si_saved_signature')}" style="max-width:90%;max-height:80%"/></div>
            <div style="font-size:var(--t-label);color:${N6};margin-top:var(--s-2);font-family:var(--font-mono)">${i18t('si_your_adopted',{form:saved.form})}</div>
          </div>`:''}
        </div>
        ${opts.intent?`
        <label id="sig-intent-row" style="display:flex;align-items:flex-start;gap:9px;margin:0 20px var(--s-2);border:1px solid ${C};border-radius:var(--radius);padding:9px 10px;cursor:pointer">
          <input id="sig-intent" type="checkbox" style="margin-top:2px;width:15px;height:15px;accent-color:${ACC};flex:none"/>
          <span style="font-size:var(--t-meta)"><span style="font-weight:var(--w-strong);display:block;color:${TXT}">${i18t('ct_intend_to_sign')}</span><span style="color:${N7};display:block;line-height:1.4">${(typeof jxEsignature==='function'?jxEsignature():'')}</span></span>
        </label>`:''}
        <div style="display:flex;align-items:center;gap:var(--s-3);padding:var(--s-3) 20px 18px;flex-wrap:wrap;border-top:1px solid ${C};margin-top:var(--s-2)">
          <label style="display:flex;align-items:center;gap:7px;font-size:var(--t-meta);color:${N7};cursor:pointer">
            <input id="sig-adopt" type="checkbox" ${saved?'checked':''} style="width:15px;height:15px;accent-color:${ACC}"/> ${i18t('sgx_save_sig')}
          </label>
          <div style="margin-left:auto;display:flex;gap:var(--s-2)">
            <button data-dlg-cancel id="sig-cancel" class="ui-btn">${i18t('act_cancel')}</button>
            <button id="sig-adopt-go" class="ui-btn ui-btn-primary">${icon('finger','w-4 h-4')} ${i18t('si_adopt_and_sign')}</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(ov);

    /* AND IT MOVES OUT OF THE WAY, like every other pop-up window here —
       one helper, one set of rules. See dragDialog in js/core.js. */
    const undrag = window.dragDialog ? window.dragDialog(ov.querySelector('.modal-in')) : null;
    let tab='draw', fontId=SIG_FONTS[0].id;
    const q=s=>ov.querySelector(s);
    const done=val=>{ if(undrag){ try{ undrag(); }catch(e){ globalThis.hatiQuiet?.('signature:done', e);} }
      document.removeEventListener('keydown',onKey,true); ov.remove(); resolve(val); };
    function onKey(e){ if(e.key==='Escape'){ e.preventDefault(); done(null); } }
    document.addEventListener('keydown',onKey,true);
    ov.addEventListener('mousedown',e=>{ if(e.target===ov||e.target===ov.firstElementChild) done(null); });

    // ---- tabs ----
    const panes=['draw','type','upload','saved'];
    function showTab(k){
      tab=k;
      panes.forEach(p=>{ const el=ov.querySelector(`[data-sig-pane="${p}"]`); if(el) el.style.display = p===k?'':'none'; });
      ov.querySelectorAll('[data-sig-tab]').forEach(b=>{
        const on=b.getAttribute('data-sig-tab')===k;
        b.style.borderBottomColor=on?'var(--color-accent)':'transparent';
        b.style.color=on?'var(--color-accent-800)':'var(--color-neutral-600)';
      });
      if(k==='type') paintTypePreview();
    }
    ov.querySelectorAll('[data-sig-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.getAttribute('data-sig-tab'))));

    // ---- draw ----
    const canvas=q('#sig-canvas'), ctx=canvas.getContext('2d');
    const pen=()=>{ ctx.lineWidth=2.6; ctx.lineJoin='round'; ctx.lineCap='round'; ctx.strokeStyle='#15324a'; };
    pen();
    let drawing=false, drawn=false, lastPt=null;
    /* THE MARK IS SAVED THE SHAPE IT WAS DRAWN (bug log, 26 Oct 2026): where a sheet gives the box a height of
       its own (the phone's 200px box over a 520×170 canvas), the canvas takes the box's shape before anything
       is drawn, so the saved image is not squashed to about 0.55 of its height */
    const sigFit=()=>{
      if(drawn) return;
      const r=canvas.getBoundingClientRect();
      if(!(r.width>0 && r.height>0)) return;
      const want=Math.max(60, Math.min(SIG_W, Math.round(SIG_W*r.height/r.width)));
      if(Math.abs(want-canvas.height)/canvas.height<=0.02) return;
      canvas.width=SIG_W; canvas.height=want; pen();
    };
    sigFit();
    if(typeof requestAnimationFrame==='function') requestAnimationFrame(sigFit);
    const ptOf=e=>{ const r=canvas.getBoundingClientRect(); const sx=canvas.width/r.width, sy=canvas.height/r.height;
      const cx=(e.touches?e.touches[0].clientX:e.clientX)-r.left, cy=(e.touches?e.touches[0].clientY:e.clientY)-r.top;
      return { x:cx*sx, y:cy*sy }; };
    const start=e=>{ e.preventDefault(); drawing=true; lastPt=ptOf(e); };
    const move=e=>{ if(!drawing) return; e.preventDefault(); const p=ptOf(e);
      ctx.beginPath(); ctx.moveTo(lastPt.x,lastPt.y); ctx.lineTo(p.x,p.y); ctx.stroke(); lastPt=p; drawn=true; };
    const end=()=>{ drawing=false; };
    canvas.addEventListener('pointerdown',start); canvas.addEventListener('pointermove',move);
    window.addEventListener('pointerup',end);
    q('#sig-clear').addEventListener('click',()=>{ ctx.clearRect(0,0,canvas.width,canvas.height); drawn=false; });

    // ---- type ----
    const styleWrap=q('#sig-style-pick');
    if(styleWrap){
      styleWrap.innerHTML=SIG_FONTS.map(f=>`<button data-sig-font="${f.id}" style="border:1px solid var(--color-divider);border-radius:var(--radius);padding:6px 14px;font-family:${f.css.replace(/"/g,'&quot;')};font-size:20px;color:var(--color-neutral-700);background:var(--color-surface);cursor:pointer">${String(opts.name||'Your Name').replace(/</g,'&lt;')}</button>`).join('');
      styleWrap.querySelectorAll('[data-sig-font]').forEach(b=>b.addEventListener('click',()=>{ fontId=b.getAttribute('data-sig-font'); paintTypePreview(); }));
    }
    function currentFont(){ return SIG_FONTS.find(f=>f.id===fontId)||SIG_FONTS[0]; }
    function paintTypePreview(){
      const name=q('#sig-typed').value||'';
      const prev=q('#sig-type-preview');
      styleWrap && styleWrap.querySelectorAll('[data-sig-font]').forEach(b=>{
        const on=b.getAttribute('data-sig-font')===fontId;
        b.style.borderColor=on?'var(--color-accent)':'var(--color-divider)';
        b.style.color=on?'var(--color-accent-800)':'var(--color-neutral-700)';
        b.style.boxShadow=on?'0 0 0 3px var(--color-accent-100)':'none';
      });
      prev.innerHTML=`<span style="font-family:${currentFont().css.replace(/"/g,'&quot;')};font-size:40px;color:var(--accent-ink);line-height:1;padding:var(--s-2) var(--s-1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">${(name||'&nbsp;').replace(/</g,'&lt;')}</span>`;
    }
    q('#sig-typed')?.addEventListener('input',paintTypePreview);

    // ---- upload ----
    let uploadedDataUrl=null;
    q('#sig-file')?.addEventListener('change',async e=>{
      const f=e.target.files&&e.target.files[0]; if(!f) return;
      try{ uploadedDataUrl=await normaliseUploadedSignature(f);
        q('#sig-upload-label').innerHTML=`<img src="${_sigAttr(uploadedDataUrl)}" alt="signature" style="max-height:${SIG_H-30}px;max-width:100%"/>`;
      }catch(err){ toast(err.message||i18t('si_img_fail'),'err'); }
    });

    showTab(saved?'saved':'draw');

    // ---- adopt ----
    q('#sig-cancel').addEventListener('click',()=>done(null));
    q('#sig-adopt-go').addEventListener('click',async()=>{
      /* ---- THE INTENT LINE, ASKED HERE (13 Sep 2026) ----
         "I intend to sign electronically" used to be a tick-box on the
         Signing tab that led the queue of refusals. It is the pad's own
         first line now: adopting a mark without it is refused, in words,
         and the answer rides out on the result as `consent` so the caller
         can stamp the record. Only where the caller asked for it — the
         counterparty's page keeps its own consent. */
      if(opts.intent && !(q('#sig-intent')&&q('#sig-intent').checked)){
        toast(i18t('ct_tick_intent_first'),'err');
        const row=q('#sig-intent-row'); if(row){ row.classList.remove('anchor-flash'); void row.offsetWidth; row.classList.add('anchor-flash'); }
        return;
      }
      let form=tab, image=null, typedName=null, font=null;
      if(tab==='saved' && saved){ form=saved.form; image=saved.image; typedName=saved.typedName||null; font=saved.font||null; }
      else if(tab==='draw'){ if(!drawn){ toast(i18t('si_draw_first'),'err'); return; } image=canvas.toDataURL('image/png'); }
      else if(tab==='type'){ typedName=(q('#sig-typed').value||'').trim(); if(!typedName){ toast(i18t('si_type_first'),'err'); return; }
        font=fontId; image=renderTypedSignature(typedName,currentFont().css); }
      else if(tab==='upload'){ if(!uploadedDataUrl){ toast(i18t('si_upload_first'),'err'); return; } image=uploadedDataUrl; }
      if(!image){ toast(i18t('si_add_first'),'err'); return; }
      const imageHash=await sha256(image);
      const out={ form, image, imageHash, typedName, font, consent:!!opts.intent };
      if(q('#sig-adopt').checked) setSavedSignature(out); else if(saved && !q('#sig-adopt').checked) setSavedSignature(null);
      done(out);
    });
  });
}

/* THE WORD FOR HOW A SIGNATURE WAS MADE, in the reader's language (draw ·
   type · upload; 14 Oct 2026): one reading for the signing order and the
   signatures so far on the signing copy. An unknown form keeps its own word. */
function sigFormWord(form){
  const f = String(form || ''); const k = 'sgx_form_' + f; const v = i18t(k);
  return v === k ? i18t('sgx_form_any', { form: f }) : v;
}
Object.assign(window,{openSignaturePad,getSavedSignature,setSavedSignature,sigForget,sigForgetUnlessFor,sigWhoNow,renderTypedSignature,SIG_FONTS,sigFormWord});
