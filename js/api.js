// HaTi — extracted module (E0). Globals are window-attached on
// purpose: the app is written against a single global scope (inline
// onclick handlers, cross-module calls); modules give file isolation
// for editing, not scope isolation.
const API_MODE=()=>!!REMOTE;
/* `opts.quiet` — A READING NOBODY ASKED FOR MAY NOT SHOUT (owner-reported
   9 Sep 2026, off an upload: a red box saying the Copilot answer "was cut
   short … Try again, or narrow what you asked for" over a reading that ran
   because a file landed. Nobody had asked for anything, so there was nothing
   to narrow, and auto-triage's own promise is that its refusals go on the card
   rather than into a toast.) The three readings pass their `quiet` down here,
   because THIS is where the notice is surfaced — each of them already
   suppresses its OWN toast and none of them could reach this one.
   IT SUPPRESSES THE TOAST AND NOTHING ELSE: `notice` still rides back on the
   answer, and the caller is expected to say so where the reader is looking. A
   cap is a FACT, never a silent trim. */
/* `opts.keepalive` — A REQUEST SENT AS THE PAGE GOES AWAY (gap E, 4 Oct 2026):
   presence withdraws a reader's asks for a clause on pagehide, and only a
   keepalive request outlives the page that sent it. Off for everybody else. */
async function api(path, method='GET', body, opts){
  /* A SETTINGS SHEET HOLDS ITS EDITS UNTIL SAVE (P-43): a held setting's write waits in the open sheet and leaves on
     its Save (js/views/settings.js, stHoldApi); everything else goes now, as it always did */
  if(method!=='GET' && !(opts&&opts.unheld) && typeof window!=='undefined' && typeof window.stHoldApi==='function'){
    const held=window.stHoldApi(path, method, body); if(held) return held; }
  /* THE BROWSER'S OWN WORDS NEVER REACH THE READER (owner, 22 Nov 2026): a
     dropped connection threw "Failed to fetch" and about 160 callers printed
     it raw in a red alert. This is the one place a request becomes an Error,
     so the plain sentence is given here; `network` says what kind it was. */
  const _say=(key,fallback,vars)=>{ try{ if(typeof window!=='undefined'&&typeof window.i18t==='function'){ const v=window.i18t(key,vars); if(v&&v!==key) return v; } }catch(_){ globalThis.hatiQuiet?.('api:_say', _); } return fallback; };
  /* THE GUEST'S PROOF RIDES EVERY CALL TO THEIR LINK (Deep Check R10-1 … R10-4, 30 Nov 2026): where the company asks
     a code, every route on a link asks it — the contract, notes, answers, the form, a reading copy — so the ticket the
     code earned (portalTicket, their page's) goes with each call to shares/<token>/…, here, in one place */
  let _ticket='';
  try{ const tm=/^shares\/([^/?]+)/.exec(String(path)); if(tm&&typeof window!=='undefined'&&typeof window.portalTicket==='function') _ticket=window.portalTicket(decodeURIComponent(tm[1]))||''; }catch(_){ globalThis.hatiQuiet?.('api:api (1)', _); _ticket=''; }
  const _headers={ ...(body?{'Content-Type':'application/json'}:{}), ...(_ticket?{'X-Hati-Ticket':_ticket}:{}) };
  let res;
  try{
    res=await fetch('api/'+path,{ method,
      headers:Object.keys(_headers).length?_headers:undefined,
      body:body?JSON.stringify(body):undefined, credentials:'same-origin',
      ...(opts&&opts.keepalive?{keepalive:true}:{}) });
  }catch(e){
    if(e&&e.name==='AbortError') throw e;
    const err=new Error(_say('net_unreachable','HaTi could not be reached. Check your connection and try again.'));
    err.network=true; err.cause=e; throw err;
  }
  let data=null; try{ data=await res.json(); }catch(e){ globalThis.hatiQuiet?.('api:api (2)', e);}
  // Rate-limit / daily-ceiling responses (429) carry a friendly message —
  // surface it centrally so every caller shows it, even ones that otherwise
  // fall back silently to a heuristic.
  /* ---- THE SERVER'S SENTENCE, IN THE READER'S LANGUAGE ----
     The server answers in English — a message answers a REQUEST, and a share
     link carries no account for it to read a language off. This is the ONE
     place a server sentence becomes an Error, so one lookup here reaches all
     ~200 callers and there is no second place it could be done differently.
     srvMsg passes an unknown sentence through untouched, so adding a message
     on the server can never break this. Read through window: js/api.js loads
     before js/i18n.js on some stages, and a bare cross-module read throws. */
  const _sm = m => (typeof window!=='undefined' && typeof window.srvMsg==='function') ? srvMsg(m) : m;
  /* …except for a QUIET caller (the glitch audit, 24 Oct 2026: the readings a
     contract's arrival starts by itself hit the limit, and the red box landed
     on whatever the reader pressed next). A quiet caller is handed the error
     and says it where the reader looks, as its `quiet` promises. */
  if(res.status===429&&data&&data.error&&typeof toast==='function'&&!(opts&&opts.quiet)) toast(_sm(data.error),'err',{limit:true});
  if(!res.ok){
    // Carry the structured flags onto the Error so callers can tell "wait a
    // few minutes" (rate limit) from "an admin has to raise a budget"
    // (spendLimit / allowanceExhausted) and degrade accordingly.
    const err=new Error(_sm(data?.error)||([502,503,504].includes(res.status)
      ? _say('net_unreachable','HaTi could not be reached. Check your connection and try again.')
      : _say('net_srv_fail','HaTi’s server could not do that just now ('+res.status+'). Try again in a moment.',{n:res.status})));
    err.status=res.status; err.data=data||null; if(!(data&&data.error)&&[502,503,504].includes(res.status)) err.network=true;
    /* A PROOF THAT WENT STALE (another tab asked a fresh code): the refusal carries its way forward — the code
       screen, as opening the link does (Deep Check round 10) */
    if(res.status===401&&data&&data.needsCode&&typeof window!=='undefined'&&typeof window.portalCodeScreen==='function'){
      try{ const tm=/^shares\/([^/?]+)/.exec(String(path)); if(tm){ const tk=decodeURIComponent(tm[1]); if(typeof window.portalTicketPut==='function') window.portalTicketPut(tk,''); setTimeout(()=>window.portalCodeScreen(tk,data),0); } }catch(_){ globalThis.hatiQuiet?.('api:api (3)', _);}
    }
    if(data){ err.spendLimit=!!data.spendLimit; err.dailyLimit=!!data.dailyLimit; err.allowanceExhausted=!!data.allowanceExhausted; err.needsKey=!!data.needsKey; err.kind=(typeof data.kind==='string')?data.kind:''; }
    throw err;
  }
  // The server folds a `notice` into an Copilot response when the input was
  // shortened or the configured model was rejected — surface it to the user.
  /* A NOTICE IS NOT A FAILURE (the owner's list, 27 Sep 2026): the answer came
     back and the notice says something about it — that its input was cut, say.
     It was painted red as though the call had failed. */
  if(data&&data.notice&&!(opts&&opts.quiet)&&typeof toast==='function') toast(data.notice,'warn');
  /* every contract that ARRIVES is shown by its readable name (a list page, or one whole record) */
  if(method==='GET' && data && /^contracts(\?|\/[^\/?]+$)/.test(String(path))){
    if(Array.isArray(data.rows)) data.rows.forEach(contractNameShow); else contractNameShow(data);
  }
  return data;
}
/* ---- A NAME THAT CAME FROM A WEB LINK IS SHOWN AS WORDS (owner, 29 Nov 2026: "Yes, show them cleaned") ----
   A contract filed before fileTitleOf existed can carry its file's link spelling — "Supply%20Agreement". It is SHOWN
   decoded on every screen, and the STORED name is never rewritten: the spelling it arrived with rides as
   `_nameStored` (transport, never the record) and persist() puts it back on the way out unless the person renamed it.
   One door in (api(), above, for every contract that arrives), one door out (persist). Decoded only where it decodes
   (a lone % in "50% Rebate" is kept); the extension and underscores are not touched — the name is the person's. */
function contractNameDecoded(name){
  const s=String(name==null?'':name);
  if(!/%[0-9a-f]{2}/i.test(s)) return s;
  try{ return decodeURIComponent(s).replace(/\s+/g,' ').trim(); }catch(_){ globalThis.hatiQuiet?.('api:contractNameDecoded', _); return s; }
}
function contractNameShow(c){
  if(!c || typeof c!=='object' || typeof c.name!=='string' || c._nameStored) return c;
  const shown=contractNameDecoded(c.name);
  if(shown && shown!==c.name){ c._nameStored=c.name; c.name=shown; }
  return c;
}
/* SSE POST for the streaming Copilot chat. Deliberately its OWN helper: api()
   above is JSON-only and every caller relies on that; bending it to also
   speak event-streams would put stream parsing in every JSON call's path.
   Calls onEvent({type:'progress'|'token', ...}) as events arrive and resolves
   with the `final` payload — the same shape api('ai/chat') returns. ANY
   failure (route missing, non-stream response, parse error, network cut
   mid-stream, server error event) throws, and the caller falls back to the
   plain endpoint transparently. */
async function apiStream(path, body, onEvent, opts){
  /* `opts.signal` — a caller's Stop cancels the stream at once (Ask a column, 28 Oct 2026) */
  const res=await fetch('api/'+path,{ method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body), credentials:'same-origin', ...(opts&&opts.signal?{signal:opts.signal}:{}) });
  if(!res.ok||!res.body||!/text\/event-stream/.test(res.headers.get('content-type')||''))
    throw new Error('stream unavailable ('+res.status+')');
  const reader=res.body.getReader(); const dec=new TextDecoder();
  let buf='', final=null;
  const handle=(name,data)=>{
    if(name==='final'){ final=data; return; }
    if(name==='error') throw new Error((data&&data.message)||'stream error');
    if(onEvent) onEvent({type:name,...(data||{})});
  };
  for(;;){
    const {done,value}=await reader.read();
    if(done) break;
    buf+=dec.decode(value,{stream:true});
    let i;
    while((i=buf.indexOf('\n\n'))>=0){
      const frame=buf.slice(0,i); buf=buf.slice(i+2);
      let name='message', data='';
      for(const line of frame.split('\n')){
        if(line.startsWith('event:')) name=line.slice(6).trim();
        else if(line.startsWith('data:')) data+=line.slice(5).trim();
      }
      if(data) handle(name,JSON.parse(data));
    }
  }
  if(!final) throw new Error('stream ended without a final answer');
  // same notice surfacing as api() — the two paths must feel identical
  if(final.notice&&!(opts&&opts.quiet)&&typeof toast==='function') toast(final.notice,'warn');
  return final;
}
async function loadBootstrap(){
  const b=await api('bootstrap');
  REMOTE={ org:b.org, me:b.me, users:b.users };
  /* E16 B4: a saved signature that is not this person's leaves the browser as they sign in (js/signature.js) */
  if(typeof window.sigForgetUnlessFor==='function') window.sigForgetUnlessFor(b.me&&b.me.id?'u:'+b.me.id:null);
  uid=b.uid||uid; rlUid=Number(b.rlUid)||rlUid; state.settings=b.settings||{}; state.tplApprovals=Array.isArray(b.tplApprovals)?b.tplApprovals:[]; state.totalCount=b.count||0; state.aiConfigured=!!b.aiConfigured; state.readGate=!!b.readGate;
  /* the business roles and who holds which: an admin's only (piece 6) */
  state.bizRoles=b.bizRoles||null;
  /* the quarter's access review, as far as it has got: an admin's only (piece 8) */
  state.accessReview=b.accessReview||null;
  state.away=b.away||null;
  /* a party's own facts (its city, its organisation number), for the parties
     this reader may know of — the server's wall decides which (round 19) */
  state.partyRecords=(b.partyRecords&&typeof b.partyRecords==='object')?b.partyRecords:{};
  state.keeping=b.keeping||null;
  /* the day each clash in who may do what was first seen: an admin's only */
  state.clashSeen=b.clashSeen||null;
  state.integrity=b.integrity||null;   /* Rule 8 D9/D11: the history check and the integrity key, admins only */
  /* ---- THE COMPANY'S OWN VALUE STREAMS JOIN FOLDERS HERE ----
     js/templates.js builds FOLDERS at module load, long before anybody has
     signed in, so the shared list cannot be read there — this is the first
     moment it exists. FOLDERS is the ONE map every dropdown, filter chip, card
     stripe, map cluster and report grouping reads, so merging here is what
     makes a colleague's stream appear on all of them without a single reader
     changing. Guarded on the published name: js/templates.js is on every stage
     this file is, but the guard costs nothing and f232 asks for it. */
  if(window.foldersFromSettings) foldersFromSettings();
  // known at sign-in, so the app can warn before a send fails rather than after
  state.emailConfigured=b.emailConfigured!==false;
  // Load contract SUMMARIES (heavy fields stripped) in pages — full bodies load
  // on open. Capped so a very large portfolio can't blow up the initial load.
  /* THE BOOK ARRIVES WHOLE (21 Nov 2026): the pages are gathered aside and put in place in one step. Emptied first and
     filled page by page, anything painted between two pages (a beat, a press) counted an empty or half book — the
     Board's figures read 0 while the real book was on its way. */
  const book=[]; let offset=0; const limit=200; let total=Infinity;
  while(offset<total && book.length<5000){
    const pg=await api('contracts?limit='+limit+'&offset='+offset);
    total=pg.total;
    pg.rows.forEach(r=>{ const c=migrateContract(r); c._light=true; c._loaded=false; c._v=r._v; book.push(c); });
    if(!pg.rows.length) break;
    offset+=pg.rows.length;
  }
  state.contracts=book;
  state.truncated = total>state.contracts.length;
  // screen position is per-device, not shared with teammates
  const ui=lsGet(LS.ui)||{};
  state.view=ui.view||'dashboard';
  state.activeId=(ui.activeId&&state.contracts.some(c=>c.id===ui.activeId))?ui.activeId:null;
  state.folderId=ui.folderId||null;
  if(state.view==='workspace'&&!state.activeId) state.view='dashboard';
}
Object.assign(window,{API_MODE,api,apiStream,loadBootstrap,contractNameDecoded,contractNameShow});
