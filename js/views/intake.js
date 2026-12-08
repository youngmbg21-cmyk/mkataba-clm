/* ============================================================
   THE INTAKE FRONT DOOR (W2-2, WORKORDER-gap-map.md)
   ============================================================
   The screen a colleague who may NOT draft uses to ask for a contract, and
   the queue the people who may draft work from. One view, two faces,
   decided by the reader's role — the same shape the Advice Desk already
   uses for outside customers, pointed inward.

   WHY IT IS A REQUEST AND NOT A DRAFT. The obvious build is "let a viewer
   create a Draft contract"; it is wrong twice. It would put unapproved
   paper in the register, in the counts and in everybody's lists, and it
   would hand the right to write contracts to people the workspace
   deliberately did not give it to. A request is its own record: it appears
   in no contract list, it grants nothing, and when it is declined nothing
   is left behind to tidy up.

   ASKING NEVER GRANTS EDIT RIGHTS. That is the whole feature — reach
   without permission creep — and it is why every act that produces actual
   paper still runs through canEdit and the ordinary creation path.

   THE AI IS A SUGGESTION AT THE EDITOR'S ELBOW, never an author: it reads
   the request and names the template it thinks fits, and the editor presses
   the button that creates the draft. Nothing is created without a person. */

const INTAKE_STATUS = {
  open:      { get label(){ return i18t('ik_st_open'); },      tone:'amber' },
  /* ---- SOMEBODY HOLDS IT: "BEING WORKED ON", NEVER "WAITING" (Young ruled
     26 Sep 2026, the second of the three rulings) ----
     Not a status anybody sets: an OPEN request somebody has picked up is
     read as held (intakeStatusKey). The stored status stays `open`, so no
     mail is sent by picking it up — the person who asked is told when it is
     drafted or declined, which is what every screen promises them. */
  held:      { get label(){ return i18t('ik_st_held'); },      tone:'steel' },
  accepted:  { get label(){ return i18t('ik_st_accepted'); },  tone:'steel' },
  /* ---- DRAFTED, NOT YET SENT (4 Oct 2026, the process review's Requests
     stream) ----
     A request read "done" the moment a draft was MINTED, and the person who
     asked was mailed that their contract existed while it sat unsent in
     somebody's Drafting. Minting is now this: the request points at its
     contract and its clock keeps running. It closes ('done') when that
     contract LEAVES Drafting — the server closes it on the save that moves
     it (srvIntakeCloseOn), and contractLeavesDrafting tells this page — and
     the requester's mail goes then. */
  drafted:   { get label(){ return i18t('ik_st_drafted'); },   tone:'steel' },
  done:      { get label(){ return i18t('ik_st_done'); },      tone:'green' },
  declined:  { get label(){ return i18t('ik_st_declined'); },  tone:'ruby'  },
  withdrawn: { get label(){ return i18t('ik_st_withdrawn'); }, tone:'steel' },
};
const IK_LIVE = ['open','accepted'];
let _intake = { list:[], loaded:false };

function intakeMine(){ const me=currentUser(); return (_intake.list||[]).filter(r=>me&&r.by&&r.by.id===me.id); }
function intakeQueue(){ return (_intake.list||[]).filter(r=>IK_LIVE.includes(r.status)); }
/* ONE COUNT, and it answers for the reader's chair: an editor is told what
   is waiting to be picked up, everybody else what they themselves are still
   waiting on. A badge that counted somebody else's work would be noise. */
function intakeCount(){
  if(typeof canEdit==='function'&&canEdit()) return intakeQueue().length;
  return intakeMine().filter(r=>IK_LIVE.includes(r.status)).length;
}
async function loadIntake(){
  /* ---- THE FLAG LANDS ON EVERY PATH, INCLUDING THE ONE THAT FETCHES NOTHING ----
     renderIntake ends with `if(!_intake.loaded) loadIntake().then(renderIntake)`,
     which is a re-render chained onto a promise. In local mode API_MODE() is
     false and this returned on its first line WITHOUT setting the flag, so the
     promise resolved immediately, the render ran again, the flag was still
     false, and it chained again — an unbounded microtask loop that starves the
     event loop and FREEZES THE TAB. Measured from outside the page: responsive
     before, answering nothing at all after.
     "Loaded" here means "we have asked as far as this deployment can ask",
     which in local mode is answered the moment we know there is no server. */
  if(!(typeof API_MODE==='function'&&API_MODE())){ _intake.loaded=true; return; }
  /* THE COMPANY'S OWN PAPER IS ON THE SHELF FIRST (user testing, 2 Dec 2026: "Paper that fits is blank for the raw
     material request, although a Raw Material Supply template exists"): the library loads beside the list, so every
     reading of which paper fits (ikFitOf) sees it */
  const lib=(typeof tplLibReady==='function')?tplLibReady().catch(()=>false):null;
  try{ const r=await api('intake'); _intake.list=(r&&r.requests)||[]; _intake.loaded=true; }
  catch(e){ globalThis.hatiQuiet?.('views/intake:loadIntake', e); _intake.loaded=true; }
  if(lib) await lib;
}

/* ═══ THE CLOCK (S4, 16 Sep 2026) ═════════════════════════════════════════
   *"What it does not carry is the four things that turn an inbox into a
   queue: how it was routed, who is holding it, when it was promised, and a
   way for the person who asked to find out without asking again."*

   THREE FACTS, AND THEY ARE THREE DIFFERENT KINDS OF FACT, which is why they
   are built three different ways:

     ROAD is WORKED OUT, never typed. Nobody asking for a contract knows
     whether it is routine, and asking them would be the enterprise intake
     form this product exists to avoid. It is read off the request's own words
     and this workspace's own book — and it SAYS WHAT IT READ, on the hover,
     because a routing nobody can question is a routing nobody can correct.

     WITH is a NAME somebody put there. There is no clever answer to "who is
     holding this"; somebody picks it up.

     PROMISED is a PROMISE THE TEAM SETS, never a prediction HaTi makes. This
     file computes no date. It prints the one a person typed, and how far off
     it is.

   THE CLOCK STOPS WHEN THE BALL IS THEIRS: a request that has been drafted,
   declined or withdrawn is no longer waiting on us, so its elapsed time is
   frozen at the moment it moved. */
const IK_ROADS = {
  lane:    { get label(){ return i18t('ik_road_lane'); },    tone:'green' },
  routine: { get label(){ return i18t('ik_road_routine'); }, tone:'amber' },
  standard:{ get label(){ return i18t('ik_road_standard'); },tone:'ink'   },
  close:   { get label(){ return i18t('ik_road_close'); },   tone:'ruby'  },
};
/* THE WORDS THAT MEAN "THEIR PAPER", AND A FIGURE IN THE ASK, live in
   js/intakelanes.js since 4 Oct 2026 — the server's lane sweep asks the same
   two patterns, so they are written once. Matched on the requester's own
   sentence, which is the only description of the job that exists at this
   point. A request that says nothing about whose paper it is falls through to
   the ordinary road rather than to the careful one. Read through window: this
   is a module, and a stage without the shared file reads nothing as matching. */
const _ikRx = k => { const x=(typeof window!=='undefined')?window[k]:null; return (x&&typeof x.test==='function')?x:/(?!)/; };
/* Have we ever dealt with this counterparty? Asked of the book the reader can
   already see — no route, and `state.contracts` is the scoped list, so a
   counterparty in a stream this person cannot reach reads as new to them,
   which is the honest answer from their chair. */
function ikKnownCounterparty(name){
  const n=String(name||'').trim().toLowerCase();
  if(!n) return false;
  const cs=(window.state&&Array.isArray(state.contracts))?state.contracts:[];
  return cs.some(c=>c&&String(c.counterparty||'').trim().toLowerCase()===n);
}
/* `{k, why}` — the road, and the sentence that explains it. The lane wins
   over everything: a rule that fired is a fact, not a judgement. */
function intakeRoad(r){
  if(!r) return { k:'standard', why:'' };
  if(r.lane) return { k:'lane', why:i18t('ik_why_lane',{name:r.lane}) };
  const text=`${r.title||''} ${r.need||''}`;
  const theirs=_ikRx('IK_THEIR_PAPER').test(text);
  const money=_ikRx('IK_MONEY').test(text);
  const known=ikKnownCounterparty(r.counterparty);
  const why=[];
  if(theirs) why.push(i18t('ik_why_their_paper'));
  if(r.counterparty && !known) why.push(i18t('ik_why_new_cp'));
  if(money) why.push(i18t('ik_why_money'));
  /* THEIR PAPER WITH A COUNTERPARTY NOBODY HAS DEALT WITH IS A CLOSE READ —
     the artifact's own example, and the two halves are asked together because
     either alone is ordinary work. */
  if(theirs && (!r.counterparty || !known)) return { k:'close', why:why.join(' · ') };
  if(theirs || money) return { k:'standard', why:why.join(' · ') };
  if(!r.counterparty || known) return { k:'routine', why:i18t('ik_why_routine') };
  return { k:'standard', why:why.join(' · ') };
}
/* WHEN THE CLOCK STOPPED, or null while it is still running. */
const IK_STOPPED = ['done','declined','withdrawn'];
function intakeStoppedAt(r){
  if(!r || !IK_STOPPED.includes(r.status)) return null;
  return r.decidedAt || r.updatedAt || null;
}
/* How long this request has taken, in minutes, or null where either end is
   missing. Never negative. */
function intakeMinutes(r){
  if(!r || !r.createdAt) return null;
  const from=Date.parse(r.createdAt); if(!from) return null;
  const toIso=intakeStoppedAt(r);
  const to=toIso?Date.parse(toIso):Date.now();
  if(!to) return null;
  return Math.max(0, Math.round((to-from)/60000));
}
/* THE MEDIAN THE TEAM ACTUALLY ACHIEVES — over requests that STOPPED this
   calendar month, in days to one decimal. Null below IK_MEDIAN_MIN, because a
   median of one is a number dressed as a statistic. */
const IK_MEDIAN_MIN = 2;
function intakeMedianDays(list){
  const now=new Date();
  const ms=(list||[]).filter(r=>{
    const at=intakeStoppedAt(r); if(!at) return false;
    const d=new Date(at); if(isNaN(d)) return false;
    return d.getFullYear()===now.getFullYear() && d.getMonth()===now.getMonth();
  }).map(intakeMinutes).filter(n=>n!=null).sort((a,b)=>a-b);
  if(ms.length<IK_MEDIAN_MIN) return null;
  const mid=Math.floor(ms.length/2);
  const m=(ms.length%2)?ms[mid]:((ms[mid-1]+ms[mid])/2);
  return Math.round((m/1440)*10)/10;
}
/* WHAT THE PROMISED CELL SAYS. Four answers and each is a different fact:
   the request is finished (how long it took), the date has passed, it is
   close, or it is a date. Null where nobody has promised anything — an
   em-dash, never an invented date. */
function intakePromise(r){
  const stopped=intakeStoppedAt(r);
  if(stopped){
    const mins=intakeMinutes(r);
    if(mins==null) return null;
    /* A DECLINED OR WITHDRAWN REQUEST WAS NOT DONE (the owner's list, 27 Sep
       2026): its clock read "done in 24 hours", the same words as one drafted.
       The wide page's own words (intakePromiseSay), and no green. */
    if(r.status==='declined'||r.status==='withdrawn')
      return { k:'done', tone:'ink', text:i18t(r.status==='declined'?'ik_declined_after':'ik_withdrawn_after',{t:ikTookWords(mins)}) };
    return { k:'done', tone:'green', text: mins<60
      ? i18tn('ik_done_min',mins,{n:mins})
      : (mins<1440 ? i18tn('ik_done_hour',Math.round(mins/60),{n:Math.round(mins/60)})
                   : i18tn('ik_done_day',Math.round(mins/1440),{n:Math.round(mins/1440)})) };
  }
  if(!r || !r.promisedAt) return null;
  /* END OF THE PROMISED DAY, not its midnight start: a date promised for
     today is not late at one minute past midnight. */
  const due=Date.parse(String(r.promisedAt).slice(0,10)+'T23:59:59');
  if(!due) return null;
  const left=due-Date.now();
  if(left<0){ const d=Math.max(1,Math.round(-left/86400000));
    return { k:'over', tone:'ruby', text:i18tn('ik_over_day',d,{n:d}) }; }
  const hours=Math.round(left/3600000);
  if(hours<=24) return { k:'soon', tone:'amber', text:i18tn('ik_left_hour',hours,{n:hours}) };
  let when=''; try{ when=new Date(due).toLocaleDateString(langLocale(),{weekday:'short',day:'numeric',month:'short'}); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakePromise', _); when=String(r.promisedAt).slice(0,10); }
  return { k:'ahead', tone:'ink', text:when };
}
/* Past its date, and still ours. Counted on the heading. */
function intakePastDue(list){
  return (list||[]).filter(r=>{ const p=intakePromise(r); return p && p.k==='over'; }).length;
}
/* WHERE THE PERSON WHO ASKED GOES TO FIND OUT. The server minted the token;
   this only builds the address. Null where there is none — a link that cannot
   work is not drawn. */
/* ---- WHO ANSWERS, AND HOW LONG IT USUALLY TAKES (upgrade 4, 18 Sep 2026) ----
   The refusal on "describe what you need" offers Requests, and an offer that
   cannot say what happens next is the dead end it replaced. BOTH HALVES ARE
   FACTS OFF THE RECORD, never a promise: the names are the people who have
   actually picked requests up, and the figure is intakeMedianDays, which
   REFUSES below IK_MEDIAN_MIN rather than average two requests into a claim.
   Either half may be absent and the sentence simply leaves it out; null where
   it can say nothing at all, which is the honest answer on day one. */
function intakeAnswerLine(){
  const list=(_intake&&Array.isArray(_intake.list))?_intake.list:[];
  if(!list.length) return null;
  const names=[];
  for(const r of list){ const n=r&&r.assignee&&String(r.assignee.name||'').trim();
    if(n && !names.includes(n)) names.push(n); }
  const days=intakeMedianDays(list);
  const who=names.length?names.slice(0,2).join(' & '):'';
  if(who && days!=null) return i18t('ik_answers_who_when',{who,days});
  if(who) return i18t('ik_answers_who',{who});
  if(days!=null) return i18t('ik_answers_when',{days});
  return null;
}
function intakeTrackUrl(r){
  if(!r || !r.trackToken) return null;
  try{ return location.origin + '/track/' + encodeURIComponent(r.trackToken); }
  catch(_){ globalThis.hatiQuiet?.('views/intake:intakeTrackUrl', _); return '/track/' + (r.trackToken||''); }
}

/* ═══ CLEARANCE LANES (S3, 16 Sep 2026) ═══════════════════════════════════
   *"A clearance lane is four conditions and a destination, written down and
   named on the record when it fires."* — which is the whole of it, and is
   deliberately NOT a drag-and-drop workflow builder.

   THE RULE LIVES IN SETTINGS, where HaTi keeps its rules; this file only
   READS it. A lane is {id, name, template, folder, maxValue, knownOnly} and
   every condition it does not state is a condition it does not test.

   IT NAMES ITSELF ON THE RECORD WHEN IT FIRES. A rule that cleared a request
   invisibly is a rule nobody can audit, so `lane` is written to the request
   and the row says "Cleared by a lane" with the rule's own name on the hover.

   IT DOES NOT SIGN ANYTHING. The lane produces a draft on the ordinary
   creation path; every wall between a draft and a signature — the signers,
   the approval chain, the check, the cap — is untouched. */
const intakeLanes = () => { try{ return (state.settings&&Array.isArray(state.settings.intakeLanes))?state.settings.intakeLanes:[]; }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeLanes', _); return []; } };
/* WHICH LANE WOULD CLEAR THIS REQUEST — the shared reading (js/intakelanes.js),
   asked of the book this reader can see. The SERVER runs the lanes now
   (runIntakeLanes); this page only reads the same rule. */
function intakeLaneFor(r){
  if(typeof window==='undefined' || typeof window.intakeLaneMatch!=='function') return null;
  return window.intakeLaneMatch(r, intakeLanes(), ikKnownCounterparty);
}

function ikChip(status){
  const s=INTAKE_STATUS[status]||INTAKE_STATUS.open;
  return `<span class="pill-x" style="background:var(--st-${s.tone}-bg);color:var(--st-${s.tone}-fg)">${esc(s.label)}</span>`;
}
/* THE ONE READING OF WHICH WORD A REQUEST WEARS: its stored status, except
   that an open request somebody is holding is being worked on. The tracker
   page on the server asks the same question of the same two columns. */
function intakeStatusKey(r){
  if(r && r.status==='open' && r.assignee && r.assignee.id) return 'held';
  return (r && r.status) || 'open';
}
function ikRowHtml(r, opts={}){
  const when=(()=>{ try{ return new Date(r.createdAt).toLocaleDateString(langLocale(),{day:'numeric',month:'short'}); }catch(_){ globalThis.hatiQuiet?.('views/intake:ikRowHtml', _); return ''; } })();
  const may=(typeof canEdit==='function'&&canEdit());
  const me=currentUser();
  const isMine=!!(me&&r.by&&r.by.id===me.id);
  const acts=[];
  if(may&&r.status==='open') acts.push(`<button class="ui-btn ui-btn-sm" data-ik-draft="${esc(r.id)}">${i18t('ik_act_draft')}</button>`);
  /* S4's two doors, and they only exist for somebody who could act on it.
     "Pick it up" puts the presser's own name on the row — never a picker of
     colleagues, because holding a request is something you do, not something
     you assign to somebody else. */
  if(intakeMayTake(r,may)&&IK_LIVE.includes(r.status)) acts.push(`<button class="ui-btn ui-btn-sm" data-ik-pick="${esc(r.id)}">${
    esc(intakePickLabel(r))}</button>`);
  if(may&&IK_LIVE.includes(r.status)) acts.push(`<button class="ui-btn ui-btn-sm" data-ik-promise="${esc(r.id)}">${
    esc(r.promisedAt?i18t('ik_act_repromise'):i18t('ik_act_promise'))}</button>`);
  /* never on one's own request (owner, 2 Dec 2026, item 18): withdraw is the asker's way (the server refuses too) */
  if(may&&r.status==='open'&&!isMine) acts.push(`<button class="ui-btn ui-btn-sm" data-ik-decline="${esc(r.id)}">${i18t('ik_act_decline')}</button>`);
  if(r.contractId) acts.push(`<button class="ui-btn ui-btn-sm" data-ik-open="${esc(r.contractId)}">${i18t('ik_act_open')}</button>`);
  if(isMine&&IK_LIVE.includes(r.status)) acts.push(`<button class="ui-btn ui-btn-sm" data-ik-withdraw="${esc(r.id)}">${i18t('ik_act_withdraw')}</button>`);
  return `<article class="ik-row" style="border:1px solid var(--color-divider);border-radius:var(--radius);background:var(--color-surface);padding:var(--s-3) 14px;display:grid;grid-template-columns:minmax(0,1fr) max-content;gap:6px 18px;align-items:start">
    <div style="grid-column:1;display:flex;flex-direction:column;gap:6px;min-width:0">
      <div style="display:flex;align-items:baseline;gap:9px;flex-wrap:wrap">
        <span style="font-family:var(--font-mono);font-size:var(--t-label);color:var(--color-neutral-500)">${esc(r.id)}</span>
        <span style="font-size:var(--t-card);font-weight:var(--w-strong);flex:1;min-width:0">${esc(r.title)}</span>
        ${ikChip(intakeStatusKey(r))}
      </div>
      <p style="margin:0;font-size:var(--t-meta);line-height:1.55;color:var(--color-neutral-700);white-space:pre-wrap">${esc(r.need)}</p>
      <div style="font-size:var(--t-label);color:var(--color-neutral-600)">
        ${esc(i18t('ik_asked_by',{name:(r.by&&r.by.name)||'—',date:when}))}${r.counterparty?' · '+esc(r.counterparty):''}${r.folder&&FOLDERS[r.folder]?' · '+esc(FOLDERS[r.folder].name):''}
        ${r.note?`<div style="margin-top:3px;font-style:italic">${esc(r.note)}</div>`:''}
      </div>
      ${acts.length?`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:2px">${acts.join('')}</div>`:''}
    </div>
    ${ikClockHtml(r)}
  </article>`;
}
/* ---- THE THREE FACTS, ON THE RIGHT OF A ROW THAT HAD ROOM FOR THEM ----
   Label above value, the product's own grammar for a fact, and an EM-DASH
   where nobody has said — never a guess and never a blank. The tracker link
   sits beside them because it is the fourth thing the queue was missing and
   it belongs to the same question: where has this got to. */
const IK_TONE = { green:'var(--st-green-fg)', amber:'var(--st-amber-fg)',
  ruby:'var(--st-ruby-fg)', ink:'var(--color-text)' };
function ikFactHtml(label, value, tone, title){
  return `<div style="min-width:78px">
    <div style="font-size:var(--t-label);color:var(--color-neutral-600);white-space:nowrap">${esc(label)}</div>
    <div ${title?`title="${esc(title)}"`:''} style="font-size:var(--t-meta);font-weight:var(--w-strong);white-space:nowrap;color:${IK_TONE[tone]||IK_TONE.ink}">${value||'&mdash;'}</div>
  </div>`;
}
function ikClockHtml(r){
  const road=intakeRoad(r);
  const rd=IK_ROADS[road.k]||IK_ROADS.standard;
  const p=intakePromise(r);
  const url=intakeTrackUrl(r);
  return `<div class="ik-clock" style="grid-column:2;display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap">
    ${ikFactHtml(i18t('ik_f_road'), esc(rd.label), rd.tone, road.why)}
    ${ikFactHtml(i18t('ik_f_with'), r.assignee&&r.assignee.name?esc(r.assignee.name):'', 'ink')}
    ${ikFactHtml(i18t('ik_f_promised'), p?esc(p.text):'', p?p.tone:'ink')}
    ${url?`<button data-ik-track="${esc(r.id)}" title="${esc(i18t('ik_track_title'))}"
      class="ui-link" style="margin-top:15px">${esc(i18t('ik_track'))}</button>`:''}
  </div>`;
}

/* ---- THE ASK. Plain words, one line and a paragraph: a form that demanded
   contract type, value and dates would be the enterprise intake form this
   product exists to avoid, and the person filling it in does not know those
   answers — that is WHY they are asking. Two optional facts (who it is with,
   which stream) because they are the two the requester always does know. */
/* ---- IT TAKES WHAT THE READER ALREADY SAID (upgrade 4, 18 Sep 2026) ----
   "Describe what you need" answers "nothing fits" more often than anything
   else for a business signing thirty contracts a year, and it sent them back
   to the picker holding the same problem they arrived with. The honest next
   step is Requests, which already takes the ask as its own record and grants
   nothing by taking it — so the refusal carries a door to THIS form, with the
   sentence they typed already in the box. Additive: every older caller passes
   nothing and draws exactly what it drew before. */
/* THE ESSENTIALS THE FORM ASKS, in Create's own order, each optional. The
   counterparty and the stream keep the ids they always had (#ik-cp,
   #ik-folder) because the request stores them in columns of their own. */
const IK_FIELD_IDS = { counterparty:'ik-cp', folder:'ik-folder' };
const ikFieldId = k => IK_FIELD_IDS[k] || ('ik-e-'+k);
function intakeFormFields(pre){
  const all=(typeof window!=='undefined'&&typeof window.essentialFields==='function')?window.essentialFields()
    :[{ key:'counterparty', label:i18t('ik_f_who'), type:'text' },{ key:'folder', label:i18t('ik_f_stream'), type:'stream' }];
  const p=pre||{};
  /* Copied by descriptor, never spread — the getter trap: a label is a live
     getter, and {...f} would freeze today's language into it. */
  return all.map(f=>{
    const c=Object.defineProperties({}, Object.getOwnPropertyDescriptors(f));
    const v=p[f.key]!=null?String(p[f.key]):(f.key==='party'?String(f.def||''):'');
    Object.defineProperty(c,'def',{ value:v, enumerable:true, configurable:true, writable:true });
    return c;
  });
}
function ikFieldHtml(f, streams, FLD, LBL){
  const id=ikFieldId(f.key), v=String(f.def||'');
  const lab=`<span style="${LBL}">${esc(String(f.label||f.key))}</span>`;
  if(f.type==='stream') return `<label style="display:block"><span style="${LBL}">${esc(i18t('ik_f_stream'))}</span>
    <select id="${id}" style="${FLD}"><option value="">${esc(i18t('ik_f_stream_unsure'))}</option>
      ${(streams||[]).map(x=>`<option value="${esc(x.id)}"${v===String(x.id)?' selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`;
  /* WHO PAYS WHOM IS THREE BUTTONS (owner, 19 Nov 2026: "Who pays whom should be buttons"): the one builder, its
     answer in the hidden box of the same id, so the request reads it as it read the dropdown */
  if(f.key==='side' && typeof window.payWhoHtml==='function') return `<div style="display:block">${lab}${window.payWhoHtml(id, v)}</div>`;
  if(f.type==='select') return `<label style="display:block">${lab}
    <select id="${id}" style="${FLD}">${(f.opts||[]).map(o=>(typeof window.fieldOpt==='function')?window.fieldOpt(o):{ v:String(o), l:String(o) })
      .map(o=>`<option value="${esc(o.v)}"${v===o.v?' selected':''}>${esc(o.l)}</option>`).join('')}</select></label>`;
  const it=f.type==='date'?'date':(f.type==='num'?'number':(f.type==='email'?'email':'text'));
  return `<label style="display:block">${lab}
    <input id="${id}" type="${it}" value="${esc(v)}" placeholder="${esc(String(f.ph||''))}" style="${FLD}" maxlength="200"${it==='number'?' min="0"':''}/></label>`;
}
/* A TITLE FROM A SENTENCE, for the door that arrives with only a sentence
   (draft-from-a-sentence's "nothing fits"): its first line, cut at a word
   before 80 characters. The person can change it; the form no longer refuses
   them for a box they never saw empty. */
/* One line the way the one edit pop-up lays it (lgp; owner, 19 Nov 2026: "Fix all batches"): the label beside the
   words, no box, the line under the row. Every id is the field's own (ikFieldId). */
function ikSapField(f, streams){
  const id=ikFieldId(f.key), v=String(f.def||'');
  const row=(k,ctl,tag)=>`<${tag||'label'} class="lgp-row"><span class="lgp-k">${esc(String(k))}</span><span class="lgp-v">${ctl}</span></${tag||'label'}>`;
  if(f.type==='stream') return row(i18t('ik_f_stream'), `<select id="${id}" class="lgp-in"><option value="">${esc(i18t('ik_f_stream_unsure'))}</option>
      ${(streams||[]).map(x=>`<option value="${esc(x.id)}"${v===String(x.id)?' selected':''}>${esc(x.name)}</option>`).join('')}</select>`);
  if(f.key==='side' && typeof window.payWhoHtml==='function') return row(f.label||f.key, window.payWhoHtml(id, v), 'div');
  if(f.type==='select') return row(f.label||f.key, `<select id="${id}" class="lgp-in">${(f.opts||[]).map(o=>(typeof window.fieldOpt==='function')?window.fieldOpt(o):{ v:String(o), l:String(o) })
      .map(o=>`<option value="${esc(o.v)}"${v===o.v?' selected':''}>${esc(o.l)}</option>`).join('')}</select>`);
  const it=f.type==='date'?'date':(f.type==='num'?'number':(f.type==='email'?'email':'text'));
  return row(f.label||f.key, `<input id="${id}" class="lgp-in" type="${it}" autocomplete="off" value="${esc(v)}" placeholder="${esc(String(f.ph||''))}" maxlength="200"${it==='number'?' min="0"':''}/>`);
}
function intakeTitleFrom(sentence){
  const line=String(sentence||'').split(/\r?\n/).map(x=>x.trim()).find(Boolean)||'';
  if(line.length<=80) return line.replace(/[.\s]+$/,'');
  const cut=line.slice(0,80), sp=cut.lastIndexOf(' ');
  return (sp>40?cut.slice(0,sp):cut).replace(/[,;:.\s]+$/,'')+'\u2026';
}
/* ---- THE ASK'S OWN WORDS FILL WHAT THEY SAY (user testing, 2 Dec 2026, item 16: "The request's counterparty and value
   aren't pre-filled from the text on step 2") ----
   Leaving step 1, the free reader that reads a sentence to Jambo (draftWordsRead, caDraftWith) reads the title and the
   words; only an EMPTY box is filled — the other company, the value, the start and end — and each stays editable. */
function intakeWordsFill(){
  const g=id=>(document.getElementById(id)||{value:''}).value.trim();
  const words=[g('ik-title'), g('ik-need')].filter(Boolean).join('. ');
  if(!words) return 0;
  const facts=(typeof draftWordsRead==='function')?draftWordsRead(words):[];
  const P=(typeof draftWordsPrefill==='function')?draftWordsPrefill(facts):{};
  let who=''; try{ who=(typeof window.caDraftWith==='function')?String(window.caDraftWith(words)||'').trim():''; }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeWordsFill', _); who=''; }
  const put=(id,v)=>{ const el=document.getElementById(id); if(!el||!v||String(el.value||'').trim()) return 0;
    el.value=String(v); el.dispatchEvent(new Event('input',{ bubbles:true })); el.dispatchEvent(new Event('change',{ bubbles:true })); return 1; };
  let n=put('ik-cp', who);
  /* THEIR EMAIL, read off the words like the rest (user testing, 2 Dec 2026: "the email field stayed empty") */
  n+=put(ikFieldId('cpemail'), P.cpemail);
  n+=put(ikFieldId('value'), P.value); n+=put(ikFieldId('effDate'), P.effDate); n+=put(ikFieldId('expiry'), P.expiry);
  /* FILED WHERE ITS PAPER IS (item 17): the stream of the paper the words name, where none was chosen */
  n+=put('ik-folder', intakeFitFolder({ title:g('ik-title'), need:g('ik-need') }));
  return n;
}
/* ---- A REQUEST IS FILED IN ITS PAPER'S STREAM (user testing, 2 Dec 2026, item 17: "Requests are saved with no
   folder"): the stream of the paper the ask names (ikFitOf, strong only), so only that stream's people see it; none
   named, none filed (the server's rule: a request with no stream is every editor's) */
function intakeFitFolder(r){
  const fit=ikFitOf(r); if(!fit||!fit.strong) return '';
  let t=null;
  try{
    if(fit.kind==='tid') t=(typeof TEMPLATES==='object'&&TEMPLATES)?TEMPLATES[fit.id]:null;
    else if(fit.kind==='lib') t=(typeof tplLibPublished==='function'?tplLibPublished():[]).find(x=>String(x.id)===String(fit.id))||null;
    else t=(typeof customTemplatesLive==='function'?customTemplatesLive():[]).find(x=>String(x.id)===String(fit.id))||null;
  }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeFitFolder', _); t=null; }
  const f=t&&t.folder?String(t.folder):'';
  /* a stream the asker may file in, and only one this workspace has */
  if(!f||!(window.FOLDERS&&FOLDERS[f])) return '';
  if(typeof canAccessFolder==='function'&&!canAccessFolder(f)) return '';
  return f;
}
function openIntakeForm(pre){
  const streams=(typeof visibleFolders==='function')?visibleFolders():Object.values(FOLDERS||{});
  /* THE ONE EDIT POP-UP IN THREE STEPS (lgp; owner, 19 Nov 2026: "Fix all batches"; it was the SAP pop-up of 10 Oct
     2026, "This is what i see for ask for a contract"): 1 the two questions and the attachments, 2 who it is with and
     where it is filed, 3 its value and dates — the optional facts each a line with the label beside the words. All three
     stay in the one form, so Send reads every box wherever the reader stands; every box keeps its id. */
  const fs=intakeFormFields(pre), byKey=k=>fs.find(f=>f.key===k);
  const cell=f=>f?ikSapField(f, streams):'';
  const used=new Set(['counterparty','cpemail','value','effDate','expiry','party','side','folder']);
  const rest=fs.filter(f=>!used.has(f.key));
  const IK_STEPS=[i18t('ik_step_ask'), i18t('ik_step_who'), i18t('ik_step_terms')];
  lgpOpen({ stepped:true, id:'ik-form', focus:'#ik-title', title:i18t('ik_ask_title'),
    steps:{ at:1, names:IK_STEPS },
    subHtml:`<span id="ik-lead">${esc(i18t('ik_lead_asker'))}</span>`,
    html:`<div data-lgp-step="1">
      <label class="lgp-row"><span class="lgp-k">${i18t('ik_f_title')} *</span><span class="lgp-v">
        <input id="ik-title" class="lgp-in" autocomplete="off" value="${esc(String((pre&&pre.title)||''))}" placeholder="${esc(i18t('ik_f_title_ph'))}" maxlength="200"/></span></label>
      <label class="lgp-row is-tall"><span class="lgp-k">${i18t('ik_f_need')} *</span><span class="lgp-v">
        <textarea id="ik-need" class="lgp-in is-area" rows="3" placeholder="${esc(i18t('ik_f_need_ph'))}" maxlength="4000">${esc(String((pre&&pre.need)||''))}</textarea></span></label>
      ${''/* ATTACHMENTS (SAP benchmark, batch 2): stored with the request on
            the server (IK_FILES_MAX of up to IK_FILE_MAX_MB each). The
            browser's own file button is hidden behind HaTi's. */}
      <div class="lgp-row"><span class="lgp-k">${esc(i18t('ik_f_files'))}</span><span class="lgp-v" style="flex-wrap:wrap;padding:var(--s-2) 0">
          <button type="button" class="ui-btn" id="ik-files-go">${icon('upload','w-4 h-4')}${esc(i18t('ik_f_attach'))}</button>
          <span id="ik-files-say" class="lgp-note">${esc(i18t('ik_f_files_note',{ n:IK_FILES_MAX, mb:IK_FILE_MAX_MB }))}</span>
          <input id="ik-files" type="file" multiple accept=".pdf,.docx,.doc,.txt,.png,.jpg,.jpeg,.xlsx,.csv" hidden/>
        </span></div>
    </div>
    ${''/* THE SAME ESSENTIALS CREATE ASKS (4 Oct 2026, the process review):
          CONTRACT_ESSENTIALS through essentialFields, ALL OPTIONAL — they
          ride the request (`answers`) into the drafting screen's boxes. */}
    <div data-lgp-step="2" hidden>
      <p class="lgp-small">${esc(i18t('ik_f_essentials'))}</p>
      ${cell(byKey('counterparty'))}${cell(byKey('cpemail'))}${cell(byKey('party'))}${cell(byKey('side'))}${cell(byKey('folder'))}
    </div>
    <div data-lgp-step="3" hidden>
      <p class="lgp-small">${esc(i18t('ik_f_essentials'))}</p>
      ${cell(byKey('value'))}${cell(byKey('effDate'))}${cell(byKey('expiry'))}${rest.map(cell).join('')}
    </div>
    <p id="ik-err" class="lgp-err" role="alert" hidden></p>`,
    nextAttr:'id="ik-next"', backAttr:'id="ik-back"',
    primary:{ label:i18t('ik_send'), attr:'id="ik-send"' },
    cancelAttr:'data-dlg-cancel id="ik-cancel"', cancelLabel:i18t('act_cancel') });
  const ikForm=()=>document.getElementById('ik-form');
  const ikGo=n=>lgpStepGo(ikForm(), n, IK_STEPS);
  const ikAt=()=>Number(ikForm()?.getAttribute('data-lgp-at')||1);
  /* Next asks only what the first step must have (the two questions), in the same words Send uses */
  /* the library on the shelf before the words are read for a paper and its stream (intakeFitFolder) */
  const libReady=(typeof tplLibReady==='function')?tplLibReady().catch((err)=> { globalThis.hatiQuiet?.('views/intake:openIntakeForm (1)', err); return false; }):Promise.resolve(false);
  document.getElementById('ik-next')?.addEventListener('click',async()=>{
    const err=document.getElementById('ik-err'); if(err) err.hidden=true;
    if(ikAt()===1 && (!(document.getElementById('ik-title')||{value:''}).value.trim()||!(document.getElementById('ik-need')||{value:''}).value.trim())){
      if(err){ err.textContent=i18t('ik_need_both'); err.hidden=false; } return; }
    if(ikAt()===1){ await libReady; intakeWordsFill(); }
    ikGo(ikAt()+1); });
  document.getElementById('ik-back')?.addEventListener('click',()=>ikGo(ikAt()-1));
  ikGo(1);
  const filesIn=document.getElementById('ik-files');
  document.getElementById('ik-files-go')?.addEventListener('click',()=>filesIn&&filesIn.click());
  filesIn?.addEventListener('change',()=>{ const say=document.getElementById('ik-files-say'); const n=filesIn.files.length;
    if(say) say.textContent=n?[...filesIn.files].map(f=>f.name).join(', '):i18t('ik_f_files_note',{ n:IK_FILES_MAX, mb:IK_FILE_MAX_MB }); });
  document.getElementById('ik-cancel')?.addEventListener('click',()=>closeModal());
  document.getElementById('ik-send')?.addEventListener('click',async()=>{
    const g=id=>(document.getElementById(id)||{value:''}).value.trim();
    const err=document.getElementById('ik-err');
    if(err){ err.hidden=true; }
    const say=m=>{ if(err){ err.textContent=m; err.hidden=false; } };
    if(!g('ik-title')||!g('ik-need')){ ikGo(1); say(i18t('ik_need_both')); return; }
    const answers={};
    for(const f of intakeFormFields()){ if(f.key==='counterparty'||f.key==='folder') continue;
      const v=g(ikFieldId(f.key)); if(v) answers[f.key]=v; }
    if(answers.cpemail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers.cpemail)){ ikGo(2); say(i18t('ik_bad_email')); return; }
    if(answers.effDate && answers.expiry && answers.expiry<answers.effDate){ ikGo(3); say(i18t('ik_bad_term')); return; }
    const picked=[...((document.getElementById('ik-files')||{}).files||[])];
    if(picked.length>IK_FILES_MAX){ ikGo(1); say(i18t('ik_files_too_many',{ n:IK_FILES_MAX })); return; }
    if(picked.some(fl=>fl.size>IK_FILE_MAX_MB*1024*1024)){ ikGo(1); say(i18t('ik_file_too_big',{ mb:IK_FILE_MAX_MB })); return; }
    const btn=document.getElementById('ik-send'); if(btn) btn.disabled=true;
    try{
      await libReady;
      const files=await Promise.all(picked.map(fl=>new Promise((res,rej)=>{ const rd=new FileReader();
        rd.onload=()=>res({ name:fl.name, mime:fl.type||'application/octet-stream', dataUrl:String(rd.result||'') });
        rd.onerror=()=>rej(new Error(i18t('ik_file_unread',{ name:fl.name }))); rd.readAsDataURL(fl); })));
      const made=await api('intake','POST',{ title:g('ik-title'), need:g('ik-need'),
        counterparty:g('ik-cp'), folder:g('ik-folder')||intakeFitFolder({ title:g('ik-title'), need:g('ik-need') }), answers, files });
      closeModal();
      await loadIntake();
      /* A lane may have drafted it in the same breath — read it as it lands. */
      if(made && made.request && made.request.lane) try{ intakeLaneArrivals().catch((err)=>{ globalThis.hatiQuiet?.('views/intake:openIntakeForm (2)', err);}); }catch(_){ globalThis.hatiQuiet?.('views/intake:openIntakeForm (3)', _);}
      /* ---- AND IT HANDS BACK THE TRACKER (upgrade 4) ----
         The asker can follow it without a seat and without asking anybody. The
         link is the record's own (intakeTrackUrl); where the server did not
         mint a token the toast is exactly what it always was. */
      const id=(made&&(made.id||(made.request&&made.request.id)))||null;
      const row=id?((_intake.list||[]).find(r=>String(r.id)===String(id))||null):null;
      const url=row?intakeTrackUrl(row):null;
      if(url && window.openIntakeTracker) openIntakeTracker(url);
      else toast(i18t('ik_sent'),'ok');
      if(state.view==='intake') renderIntake();
      if(window.updateSidebarCounts) updateSidebarCounts();
    }catch(e){ say((e&&e.message)||i18t('ik_failed')); if(btn) btn.disabled=false; }
  });
}

/* The link back, as a receipt rather than a page: one line, the link itself,
   and Copy. Nothing else happened, so nothing else is said. */
function openIntakeTracker(url){
  const e=s=>String(s==null?'':s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  openModal(`<div style="padding:24px">
    <h3 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:17px;margin:0 0 6px">${i18t('ik_sent')}</h3>
    <p style="margin:0 0 12px;font-size:var(--t-meta);color:var(--color-neutral-600);line-height:1.5">${i18t('ik_track_lead')}</p>
    <input id="ik-track-url" readonly value="${e(url)}" style="${window.HATI_FLD};font-family:var(--font-mono);font-size:var(--t-label)"/>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px">
      <button id="ik-track-copy" class="ui-btn">${i18t('ik_track_copy')}</button>
      <button id="ik-track-done" class="ui-btn ui-btn-primary">${i18t('act_done')}</button>
    </div></div>`,{ maxWidth:(window.DLG_W&&DLG_W.m)||'520px' });
  document.getElementById('ik-track-done')?.addEventListener('click',closeModal);
  document.getElementById('ik-track-copy')?.addEventListener('click',()=>{
    const el=document.getElementById('ik-track-url'); if(!el) return;
    el.select(); try{ navigator.clipboard.writeText(el.value); }catch(_){ globalThis.hatiQuiet?.('views/intake:openIntakeTracker (1)', _); try{ document.execCommand('copy'); }catch(__){ globalThis.hatiQuiet?.('views/intake:openIntakeTracker (2)', __);} }
    toast(i18t('ik_track_copied'),'ok');
  });
}

/* ---- TURNING A REQUEST INTO PAPER. The paper that fits is READ, not asked
   of a model (round 20 as drawn, owner's yes of 18 Oct 2026): ikFitOf ranks
   our shelves by the words the request shares with each paper — the ranking
   draft from a sentence uses (caDraftRank, round 4's "read without AI") — and
   Jambo's line in the panel names that paper; Start the draft opens the form
   with THAT one chosen, so what the panel says and what the form shows are one
   reading. The EDITOR presses Create; the form's own "Let Jambo fill the form"
   is where a call is spent, its cost said on it. (Until 18 Oct an AI pick,
   POST /api/ai/template, ran silently on the press — intakeSuggestTemplate,
   retired.)

   EVERY SHELF, COMPANY STANDARDS FIRST (4 Oct 2026, the process review's
   Requests stream): it named HaTi's twelve built-ins only, so a workspace
   whose own standard was the right paper was offered the wrong one. The
   candidates are draft-from-a-sentence's own (draftCandidates — standards,
   then saved, then HaTi's), as `kind:id` so a pick names its shelf. */
function ikShelfOf(){
  const all=(typeof window!=='undefined'&&typeof window.draftCandidates==='function')?window.draftCandidates()
    :Object.entries((typeof TEMPLATES!=='undefined'&&TEMPLATES)||{}).map(([id,t])=>({ kind:'builtin', id, name:t.name, blurb:t.blurb||'' }));
  return all.map(c=>({ ...c, key:`${c.kind}:${c.id}` }));
}
/* ---- DRAFT IT OPENS THE ORDINARY DRAFTING SCREEN (4 Oct 2026) ----
   It opened a one-select dialog of HaTi's built-ins and pressed
   createFromTemplate, which asks no questions — so the request's answers were
   typed again by the editor, and a company standard could not be chosen at
   all. It opens openNewAgreement now: every shelf, the suggested paper lit,
   and the request's answers already in the boxes (intakePrefillOf, the shared
   reading). Nothing new mints anything: the screen's own Create does.

   THE LINK IS HELD, NOT GUESSED. The request is held while the screen stands
   and claimed by contractArrived — the one funnel every creation site
   registers with — exactly as the people named on that screen are
   (participantsHold). A screen left without Create drops the hold; one left
   by Create keeps it a little while for the create to land. */
let _ikHold = null;
const IK_HOLD_AFTER_CREATE_MS = 60 * 1000;
function intakeHoldDraft(id){ _ikHold = id ? { id:String(id), at:Date.now() } : null; }
function intakeHeldDraft(){ return _ikHold ? _ikHold.id : null; }
/* who asked for the draft being made now: its filled blanks say "from <name>'s request" (brief 2 Dec 2026, Part C 1) */
function intakeHeldBy(){ const r=_ikHold&&(_intake.list||[]).find(x=>x.id===_ikHold.id); return (r&&r.by&&r.by.name)||''; }
async function intakeClaimDraft(c){
  if(!_ikHold || !c || !c.id) return false;
  const rid=_ikHold.id; _ikHold=null;
  const r=(_intake.list||[]).find(x=>x.id===rid)||null;
  c.intakeRequestId=rid;
  { const b=ikBuildRead(); if(b && b.rid===rid) intakeBuildDone(); }
  try{ logAudit(c,'Requested',`Raised from request ${rid} by ${(r&&r.by&&r.by.name)||'a colleague'}: ${(r&&r.title)||''}`); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeClaimDraft (1)', _);}
  try{ persist(c); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeClaimDraft (2)', _);}
  try{
    /* THE DRAFT IS ON FILE BEFORE THE REQUEST NAMES IT (Deep Check R22-7): the server links only a contract it holds */
    if(typeof flushSaves==='function' && typeof API_MODE==='function' && API_MODE()) await flushSaves();
    await api('intake/'+encodeURIComponent(rid),'PATCH',{ status:'drafted', contractId:c.id });
    iknMovedSet(rid, 'drafted');
    await loadIntake();
    if(window.updateSidebarCounts) updateSidebarCounts();
  }catch(e){ /* the draft exists either way; the request is not linked, and that is said (Deep Check R22-7) */
    try{ toast((e&&e.message)||i18t('ik_failed'),'warn'); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeClaimDraft (3)', _);} }
  return true;
}
/* the words a request was asked in, as one sentence for the drafting sheet's reader */
function intakeAskedOf(r){
  if(!r) return '';
  return [r.title, r.need].map(x=>String(x||'').trim()).filter(Boolean).join('. ').slice(0,(typeof DRAFT_SENTENCE_MAX==='number')?DRAFT_SENTENCE_MAX:2000);
}
/* TAKE & DRAFT (brief 2 Dec 2026, Process A: "it takes the request, picks the matched template, fills from the request
   and creates the draft in one step"): taken by the presser through the one writer (intakePatch), then the one draft door */
async function intakeTakeDraft(id){
  const r=(_intake.list||[]).find(x=>x.id===id); if(!r) return;
  const me=(typeof currentUser==='function')?currentUser():null;
  if(me && !(r.assignee&&r.assignee.id) && intakeMayTake(r, typeof canEdit==='function'&&canEdit())){
    if(!(await intakePatch(id,{ status:r.status, assignee:me.id }))) return;
  }
  return intakeDraft(id);
}
/* THE REQUEST STAYS ATTACHED THROUGH THE BUILDER (brief 2 Dec 2026, bug 6: "Draft a contract from it" after publishing
   opened the form empty): a request with no paper of ours that goes to be built is remembered until its template is
   published; Draft a contract from it then drafts FROM THE REQUEST on that template. Kept in this browser, two weeks. */
const IK_BUILD_KEY='hati.v1.ikBuilding', IK_BUILD_DAYS=14;
/* A LINK NOBODY BOUND IS NO LINK (fresh-eyes check, 3 Dec 2026): the link was kept per BROWSER and, while no template
   was bound to it (tid null), matched EVERY template — a "build our own" left without building, then any unrelated
   paper published and "Draft a contract from it" drafted the old request on the wrong paper (and the one-off draft
   attached it). Now it is kept per PERSON (ikBuildKey), it matches only the template it was bound to, an unbound link
   lives only while the sheet that started it is open (ikBuildWatch) and never past IK_BUILD_UNBOUND_MS. */
const IK_BUILD_UNBOUND_MS=2*36e5;
function ikBuildKey(){ const me=(typeof currentUser==='function')?currentUser():null; return IK_BUILD_KEY+'.'+String((me&&me.id)||'anon'); }
function ikBuildRead(){ try{ const x=JSON.parse(localStorage.getItem(ikBuildKey())||'null'); const age=Date.now()-Number((x&&x.at)||0);
  return x&&x.rid&&age<IK_BUILD_DAYS*864e5&&(x.tid||age<IK_BUILD_UNBOUND_MS)?x:null; }catch(_){ globalThis.hatiQuiet?.('views/intake:ikBuildRead', _); return null; } }
let _ikBuildOb=null;
/* the New agreement sheet that started the link closes with no Builder bound to it (nsOpen binds before it closes): let go */
function ikBuildWatch(rid){
  if(_ikBuildOb){ try{ _ikBuildOb.disconnect(); }catch(_){ globalThis.hatiQuiet?.('views/intake:ikBuildWatch (1)', _);} _ikBuildOb=null; }
  if(typeof MutationObserver!=='function' || typeof document==='undefined' || !document.body) return;
  let seen=!!document.getElementById('na-root');
  const from=Date.now();
  const ob=new MutationObserver(()=>{
    /* past the unbound window the link has lapsed on its own (ikBuildRead): nothing left to watch */
    if(Date.now()-from>IK_BUILD_UNBOUND_MS){ ob.disconnect(); if(_ikBuildOb===ob) _ikBuildOb=null; return; }
    if(document.getElementById('na-root')){ seen=true; return; }
    if(!seen) return;
    ob.disconnect(); if(_ikBuildOb===ob) _ikBuildOb=null;
    const x=ikBuildRead(); if(x && x.rid===String(rid) && !x.tid) intakeBuildDone();
  });
  try{ ob.observe(document.body,{ childList:true, subtree:true }); _ikBuildOb=ob; }catch(_){ globalThis.hatiQuiet?.('views/intake:ikBuildWatch (2)', _); /* no watcher: the link lapses at IK_BUILD_UNBOUND_MS */ }
}
function intakeBuildStart(rid){ try{ localStorage.removeItem(IK_BUILD_KEY); localStorage.setItem(ikBuildKey(), JSON.stringify({ rid:String(rid), tid:null, at:Date.now() })); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeBuildStart', _);} ikBuildWatch(rid); }
function intakeBuildBind(tid){ const x=ikBuildRead(); if(!x||x.tid||!tid) return; x.tid=String(tid); try{ localStorage.setItem(ikBuildKey(), JSON.stringify(x)); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeBuildBind', _);} }
function intakeBuildingFor(tid){ const x=ikBuildRead(); if(!x || !x.tid || !tid || x.tid!==String(tid)) return null;
  const r=(_intake.list||[]).find(y=>y.id===x.rid); return (r&&!r.contractId)?x.rid:null; }
function intakeById(id){ return (_intake.list||[]).find(x=>x&&x.id===id)||null; }
function intakeBuildDone(){ try{ localStorage.removeItem(ikBuildKey()); localStorage.removeItem(IK_BUILD_KEY); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeBuildDone', _);} }
async function intakeDraft(id, over){
  if(!canEdit()){ if(typeof draftWallToast==='function') draftWallToast(); else toast(i18t('ap_viewers_no_create'),'err'); return; }
  const r=(_intake.list||[]).find(x=>x.id===id); if(!r) return;
  /* A DRAFTED REQUEST OPENS ITS DRAFT (user testing, 2 Dec 2026: "a second click creates a duplicate"): once a contract is
     named, Start the draft is Open the draft — it never makes a second one */
  if(r.contractId){ if(typeof openWorkspace==='function') openWorkspace(r.contractId); return; }
  /* THE SHELF IS READ WHOLE BEFORE "NOTHING FITS" IS SAID (user testing, 2 Dec 2026: a brand-new request said no paper
     fits while the company's papers were still on their way): the one wait the form's own Next and Send use */
  try{ if(typeof window.tplLibReady==='function') await window.tplLibReady(); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeDraft', _); }
  /* the paper Jambo's line names (ikFitOf) — read, never asked of a model; or the template just built for it */
  const fit=(over&&over.id)?Object.assign({ strong:true }, over):ikFitOf(r);
  if(typeof openNewAgreement!=='function') return;
  /* THE REQUEST'S OWN WORDS ARE READ AS A SENTENCE TO JAMBO IS (user testing, 2 Dec 2026: Wanjiru asked for 45-day
     payment, 2 years, DAP Stockholm and the form showed 30 days, today and no end — Legal "had to retype everything"):
     the one free reader (draftWordsRead) over its title and words, the request's own answers winning where both speak */
  const asked=intakeAskedOf(r);
  const facts=(typeof draftWordsRead==='function')?draftWordsRead(asked):[];
  /* the facts checked in the From nothing pop-up (over.prefill, owner 3 Dec 2026) win over the free reading */
  const prefill=Object.assign({}, (typeof draftWordsPrefill==='function')?draftWordsPrefill(facts):{}, (over&&over.prefill)||{},
    (typeof window.intakePrefillOf==='function')?window.intakePrefillOf(r):{});
  /* NOTHING FITS, NOTHING IS PICKED (user testing, 2 Dec 2026: a pallet pooling request became a property lease): only a
     paper the ask names itself (fit.strong) is chosen; otherwise the three ways to new paper we already have, the
     request's words carried into each (owner's pick, "Existing ways in") */
  /* NO PAPER OF OURS FITS → A TEMPLATE FROM NOTHING (owner, 3 Dec 2026): New agreement › Create a template › From
     nothing opens with the request's words in "What is it for?" and the request linked; its Builder drafts for it once
     published. Where that page is not on this stage, the three ways to new paper are asked as before. */
  if(!fit||!fit.strong){
    if(typeof window.scratchSheetOpen==='function') return window.scratchSheetOpen({ asked, why:'nofit', fromRequest:r.id, req:r, prefill });
    return intakeNoFitAsk(r, asked, { facts, prefill });
  }
  /* THE DRAFT IS FILED IN ITS PAPER'S OWN STREAM (brief 2 Dec 2026, bug 9: "warehousing went to Procurement"): a company
     template that carries a stream files its draft there, ahead of the stream the request was raised in; the person can
     still choose another on the form */
  const tplFolder=(()=>{ if(fit.kind!=='lib'&&fit.kind!=='mine') return '';
    const L=(typeof window.tplLibPublished==='function')?window.tplLibPublished():[];
    const t=(L||[]).find(x=>x&&String(x.id)===String(fit.id)); return (t&&t.folder)?String(t.folder):''; })();
  if(tplFolder) prefill.folder=tplFolder;
  intakeOpenHeld(r, ()=>openNewAgreement({ pick:{ kind:fit.kind, id:fit.id }, prefill, asked, fromRequest:r.id, backLabel:i18t('nav_intake'),
    words:{ who:String(r.counterparty||''), facts, what:String(fit.name||'') } }));
  /* LAND ON IT: the form opens on the paper chosen, lit */
  if(typeof landOn==='function') landOn('#na-root .na-pick.on', { block:'nearest' });
}
/* THE THREE WAYS TO NEW PAPER, ASKED (one Legora sheet, the first chosen; Continue opens it with the request's words) */
/* "START FROM ONE OF OUR PAPERS" IS THE SHEET'S OWN OUR PAPER TAB (user testing, 2 Dec 2026: it opened Create a template,
   and going back to the request said "No paper fits" again): the closest of our paper listed, nothing picked, the
   request's words in the ask box and its answers in the boxes, Create linking the draft to the request. The other two
   ways open Create a template with the same words in the same ask box, so a tab changed never loses them. */
const IK_NOFIT_WAYS=[ { k:'scratch', start:'scratch' }, { k:'template', ours:true }, { k:'upload', start:'template', tab:'upload' } ];
function intakeNoFitOpen(r, asked, w, got){
  const g=got||{};
  const base={ asked, fromRequest:r.id, backLabel:i18t('nav_intake'), prefill:g.prefill||{},
    words:{ who:String(r.counterparty||''), facts:g.facts||[] } };
  if(w.ours) return intakeOpenHeld(r, ()=>openNewAgreement(base));
  intakeBuildStart(r.id);
  return intakeOpenHeld(r, ()=>openNewAgreement(Object.assign(base, { newPaper:true, start:w.start, tab:w.tab||null, said:asked })));
}
function intakeNoFitAsk(r, asked, got){
  if(typeof lgpOpen!=='function') return intakeNoFitOpen(r, asked, IK_NOFIT_WAYS[0], got);
  const row=(w,i)=>`<label class="lgp-tick is-radio"><input type="radio" name="ik-nofit" value="${esc(w.k)}"${i?'':' checked'}/>
    <span class="lgp-tl">${esc(i18t('ik_nofit_'+w.k))}<span class="lgp-tsub">${esc(i18t('ik_nofit_'+w.k+'_d'))}</span></span></label>`;
  lgpOpen({ id:'ik-nofit', title:i18t('ik_nofit_t'), sub:i18t('ik_nofit_s',{ title:r.title||'' }),
    html:`<div class="lgp-list">${IK_NOFIT_WAYS.map(row).join('')}</div>`,
    primary:{ label:i18t('act_continue'), attr:'id="ik-nofit-go"' }, cancelAttr:'data-dlg-cancel', focus:false });
  document.getElementById('ik-nofit-go')?.addEventListener('click',()=>{
    const k=(document.querySelector('input[name="ik-nofit"]:checked')||{}).value;
    const w=IK_NOFIT_WAYS.find(x=>x.k===k); if(!w) return;
    closeModal();
    intakeNoFitOpen(r, asked, w, got);
  });
  return true;
}
/* THE HOLD BELONGS TO THE SCREEN, WHICHEVER COPY OF IT IS UP (user testing, 2 Dec 2026: MK-519 was made from Start the
   draft and the request "never learned about it"): the hold was tied to the one #na-root element drawn first, so a sheet
   drawn again (a paper picked, the page re-laid) read as "left without Create" and the request was let go. It is kept
   while any New agreement sheet stands; Create or Skip pressed on any of them keeps it long enough to land; the sheet
   gone with neither drops it. */
function intakeOpenHeld(r, open){
  intakeHoldDraft(r.id);
  open();
  if(typeof MutationObserver!=='function') return;
  let pressed=false;
  const onPress=e=>{ const t=e.target; if(t&&t.closest&&t.closest('#na-root #na-create, #na-root #na-skip')) pressed=true; };
  document.addEventListener('click', onPress, true);
  try{
    const ob=new MutationObserver(()=>{
      if(document.getElementById('na-root')) return;
      ob.disconnect(); document.removeEventListener('click', onPress, true);
      if(!pressed){ if(intakeHeldDraft()===r.id) intakeHoldDraft(null); return; }
      setTimeout(()=>{ if(intakeHeldDraft()===r.id) intakeHoldDraft(null); }, IK_HOLD_AFTER_CREATE_MS);
    });
    ob.observe(document.body,{ childList:true, subtree:true });
  }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeOpenHeld', _);}
}
/* ---- ITS CONTRACT LEFT DRAFTING: THE REQUEST IS DONE ----
   Called by contractLeavesDrafting, the ONE act that takes a contract out of
   Draft. The SERVER closes the request on the save that carries the move
   (srvIntakeCloseOn) and mails the person who asked; this only says so on
   this page at once and re-reads the queue once that save has had time to
   land. It writes nothing. */
function intakeContractSent(c){
  if(!c || !c.id) return false;
  const r=(_intake.list||[]).find(x=>x.status==='drafted'&&(x.contractId===c.id||x.id===c.intakeRequestId));
  if(!r) return false;
  r.status='done'; r.decidedAt=new Date().toISOString();
  try{ if(window.updateSidebarCounts) updateSidebarCounts(); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeContractSent (1)', _);}
  try{ setTimeout(()=>{ Promise.resolve(intakeRefresh()).catch(err => globalThis.hatiQuiet?.('views/intake:intakeContractSent (2)', err)); }, 5000); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeContractSent (3)', _);}
  return true;
}
/* ---- THE BELL'S DOOR: the Requests page, on that request ----
   The filters come back to rest first, so the row is in the list it lands
   on; the inspector lights it (insSelect). */
function intakeGoTo(id){
  const f=ikFilters(); Object.assign(f, IK_DEF);
  /* the list head's box says the words at rest too (a question typed there goes) */
  if(typeof lhBoxSet==='function') lhBoxSet(IK_SEAT, '');
  try{ if(typeof window.insSelect==='function') window.insSelect('intake:team', String(id)); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeGoTo', _);}
  /* THE NEW LOOK LANDS ON IT TOO (#762): the tab that lists it, the row chosen, then lit through the one lander */
  const nl=typeof window.newLookOn==='function'&&newLookOn();
  if(nl){ const keep=_ikn; const tab=['open','mine','drafted','advice'].find(k=>{ _ikn=k; return iknRows().list.some(r=>String(r.id)===String(id)); });
    _ikn=tab||keep; _iknSel=String(id); _iknBack=null; }
  if(typeof setView==='function') setView('intake');
  /* the row is drawn once the page (and the list) stands: asked for, bounded, never a fixed wait */
  if(nl){ let n=0; const look=()=>{ const row=document.querySelector(`[data-ikn-row="${CSS.escape(String(id))}"]`);
    if(row&&typeof window.landOn==='function'){ window.landOn(row,{ block:'nearest' }); return; } if(++n<30) setTimeout(look,100); }; setTimeout(look,0); }
}
/* ---- THE TRACKING LINK'S LANDING (user testing, 2 Dec 2026; owner's pick "Sign in first") ----
   The list is asked first (a link opens before the Requests page has been), then the one door above. A request the
   server did not list is not this reader's — said, never shown. */
async function intakeLinkGo(id){
  try{ await loadIntake(); }catch(_){}
  if(!(_intake.list||[]).some(r=>String(r.id)===String(id))){ toast(i18t('ik_link_not_yours'),'warn'); return false; }
  intakeGoTo(id); return true;
}
/* WHAT THE BELL SAYS: open requests nobody holds, raised by a colleague, for
   a reader who may draft. Borrowed off the list GET /api/intake already
   scoped to their streams. One row each, oldest first. */
function intakeAlertRows(){
  if(typeof canEdit!=='function' || !canEdit()) return [];
  const me=_ikMe();
  return (_intake.list||[]).filter(r=>r && r.status==='open' && !(r.assignee&&r.assignee.id)
      && !(me&&r.by&&r.by.id===me.id))
    .sort((a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||'')));
}
/* ---- A DRAFT A LANE MADE FOR YOU (4 Oct 2026, the process review's last
   gaps) ----
   A lane's draft has an owner now (the lane's, intakeLaneOwner), and the
   request is held by that same person — so the bell tells them, as the
   `request` kind it already has: one row per draft, to its owner only, gone
   when the draft leaves Drafting (the request is then `done`), because
   nothing marks an alert seen except the work done. Borrowed off the list
   GET /api/intake already scoped to the reader. */
function intakeLaneDraftRows(){
  if(typeof canEdit!=='function' || !canEdit()) return [];
  const me=_ikMe(); if(!me || me.id==null) return [];
  return (_intake.list||[]).filter(r=>r && r.status==='drafted' && r.lane && r.contractId
      && r.assignee && String(r.assignee.id)===String(me.id))
    .sort((a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||'')));
}
/* ---- AND COPILOT READS IT ON ARRIVAL, LIKE A DRAFT MADE BY HAND ----
   A lane mints on the SERVER, where contractArrived never runs, so Copilot's
   arrival reading waited until somebody sent the draft. The reading stays
   the browser's — triageRun presses the product's own readings, and a server
   copy would be a second opinion about what a contract says — so the server
   marks the draft `arrivalOwed`, and the first editor's browser that holds
   it CLAIMS it (POST /api/contracts/:id/arrival: one claim, ever, so two
   editors opening it at once cannot both pay) and then arrives it through
   the one door every creation uses: contractArrived with `elsewhere` (claim
   nothing this screen holds for a draft of its own) and `read:false`, then
   the one launcher, triageAndPaint, AWAITED — the readings run one contract
   at a time, never several at once (triageRun's own rule).
   ASKED WHEN THIS BROWSER FIRST HOLDS THE BOOK AND THE QUEUE (startApp), on
   the queue's own beat (intakeRefresh), and after this browser raises a
   request a lane may clear in the same breath. A lane draft the queue names
   and the book does not hold yet is taken into the book first, so it is on
   the Contracts list without a reload. */
let _ikArriving = false;
async function intakeLaneArrivals(){
  if(_ikArriving) return 0;
  if(!(typeof API_MODE==='function' && API_MODE())) return 0;
  if(typeof canEdit!=='function' || !canEdit()) return 0;
  if(typeof state==='undefined' || !Array.isArray(state.contracts)) return 0;
  _ikArriving = true;
  let read = 0, took = false;
  const inBook = id => state.contracts.find(x=>x && String(x.id)===String(id)) || null;
  try{
    for(const r of (_intake.list||[])){
      if(!r || !r.lane || !r.contractId || r.status!=='drafted' || inBook(r.contractId)) continue;
      try{
        const row=await api('contracts/'+encodeURIComponent(r.contractId),'GET',undefined,{ quiet:true });
        if(row && row.id && typeof window.contractsTakeRow==='function' && await window.contractsTakeRow(row)) took = true;
      }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeLaneArrivals (1)', _); /* not ours to see, or not reachable: the next beat asks again */ }
    }
    const owed = state.contracts.filter(c=>c && c.arrivalOwed);
    for(const c of owed){
      try{ if(typeof window.ensureFull==='function') await window.ensureFull(c); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeLaneArrivals (2)', _); continue; }
      let got = null;
      try{ got = await api('contracts/'+encodeURIComponent(c.id)+'/arrival','POST',{},{ quiet:true }); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeLaneArrivals (3)', _); continue; }
      delete c.arrivalOwed;
      if(!got || !got.claimed) continue;
      try{ if(typeof window.contractArrived==='function') window.contractArrived(c,{ elsewhere:true, read:false }); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeLaneArrivals (4)', _);}
      try{ if(typeof window.triageAndPaint==='function'){ await window.triageAndPaint(c); read++; } }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeLaneArrivals (5)', _);}
    }
  } finally { _ikArriving = false; }
  if(took){
    try{ if(window.updateSidebarCounts) updateSidebarCounts(); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeLaneArrivals (6)', _);}
    try{ if((state.view==='register' || (typeof window.regPlaceUp==='function' && window.regPlaceUp())) && typeof window.regRepaint==='function') window.regRepaint(); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeLaneArrivals (7)', _);}
  }
  return read;
}
/* ---- THE LANES RUN ON THE SERVER (4 Oct 2026, the process review's Requests
   stream) ----
   They ran in whatever browser had HaTi open with a person in it who may
   draft, every ten minutes, and nowhere else — so a request raised at night
   waited for somebody to open a laptop. The "no server-side catalogue"
   reason given for it was answerable: the server reads the built-in
   catalogue's facts from js/templates.js and mints the draft itself
   (runIntakeLanes, server/server.js), on the request's own POST and on its
   sweep, once per request (a cleared request carries its lane and its
   contract, and nothing clears one twice).

   WHAT IS LEFT HERE IS THE BEAT. An editor's open page re-reads the queue on
   the same ten minutes, so the Requests count and the bell's "asked for a
   contract" rows follow what colleagues raised and what the lanes cleared
   without a reload. It fetches nothing for somebody who may not draft. */
const IK_SWEEP_MS = 10 * 60 * 1000;
let _ikSweepOn = false;
async function intakeRefresh(){
  if(typeof canEdit !== 'function' || !canEdit()) return false;
  try{ await loadIntake(); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeRefresh (1)', _); return false; }
  try{ if(window.updateSidebarCounts) updateSidebarCounts(); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeRefresh (2)', _);}
  try{ if(window.updateAlertBadge) updateAlertBadge(); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeRefresh (3)', _);}
  try{ if(typeof state!=='undefined' && state.view==='intake') renderIntake(); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeRefresh (4)', _);}
  /* A draft a lane made since the last beat is taken in and read (not awaited:
     the readings take the better part of a minute and the beat is done). */
  try{ intakeLaneArrivals().catch((err)=>{ globalThis.hatiQuiet?.('views/intake:intakeRefresh (5)', err);}); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeRefresh (6)', _);}
  return true;
}
function intakeSweepStart(){
  if(_ikSweepOn) return;
  _ikSweepOn = true;
  try{ setInterval(intakeRefresh, IK_SWEEP_MS); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeSweepStart', _);}
}
async function intakeSetStatus(id,status,opts={}){
  const r=(_intake.list||[]).find(x=>x.id===id); if(!r) return;
  let note='';
  if(status==='declined'){
    /* THE DIALOG SAYS WHERE THE WORDS GO, and only where that is true: the
       route emails the requester their reason, so the person typing it
       should know — but a workspace with no mail provider, or one whose
       provider is refusing, must not be promised a delivery. Same rule as
       everywhere else in this product: "sent" has to mean sent. */
    const mails = typeof API_MODE==='function' && API_MODE()
      && !(typeof emailOff==='function' && emailOff())
      && !(typeof emailFailing==='function' && emailFailing());
    const said=await promptDialog({ title:i18t('ik_decline_title'),
      message:i18t('ik_decline_msg')+(mails?' '+i18t('ik_decline_emails'):''),
      confirmLabel:i18t('ik_act_decline'), cancelLabel:i18t('act_cancel'), danger:true });
    if(said==null) return;
    note=String(said||'').trim();
  } else if(status==='withdrawn'){
    if(!await confirmDialog({ title:i18t('ik_withdraw_title'), message:i18t('ik_withdraw_msg'),
      confirmLabel:i18t('ik_act_withdraw') })) return;
  }
  try{
    await api('intake/'+encodeURIComponent(id),'PATCH',{ status, note });
    await loadIntake();
    renderIntake();
    if(window.updateSidebarCounts) updateSidebarCounts();
    toast(status==='declined'?i18t('ik_declined_toast'):i18t('ik_withdrawn_toast'),'ok');
  }catch(e){ toast((e&&e.message)||i18t('ik_failed'),'err'); }
}

function renderIntake(o){
  const host=document.getElementById('content'); if(!host) return;
  const may=(typeof canEdit==='function'&&canEdit());
  /* THE INSPECTOR WHERE THE WIDTH HOLDS IT (26 Sep 2026). Below INS_MIN_W
     the page below is drawn exactly as it was. */
  if(typeof window.insFits==='function'&&insFits()&&typeof window.insPaintPanel==='function'){
    renderIntakeInspector(host, o);
    ikAfterRender(may);
    return;
  }
  _ikHead={ facts:'', acts:'' }; ikPaintHead();
  /* ---- THE QUEUE, AS THE WIDE PAGE READS IT (the owner's list, 27 Sep 2026) ----
     Three faults on this page, each already answered on the wide one:
     · a request you asked for yourself was printed twice for an editor — in
       the queue and under "What you have asked for". The queue is the
       colleagues' requests (its own empty line says so); yours are below,
       with every act the row carries;
     · the queue was newest first, so one past its promised date could sit
       last. It is in the wide page's order: past its promise, then nobody
       holds it (oldest first), then being worked on (intakeStage, ikSort);
     · "Waiting to be picked up (N)" counted every open request, including
       ones somebody already holds. N is the ones nobody holds
       (intakeStatusKey), and the rest of the list is counted beside it. */
  const me=currentUser();
  const mine=intakeMine();
  const IK_RANK=IK_GROUPS.map(g=>g[0]);
  const queue=intakeQueue().filter(r=>!(me&&r.by&&r.by.id===me.id))
    .sort((a,b)=>(IK_RANK.indexOf(intakeStage(a))-IK_RANK.indexOf(intakeStage(b)))||ikSort(a,b));
  const waiting=queue.filter(r=>intakeStatusKey(r)==='open').length, held=queue.length-waiting;
  /* ONE SHAPE FOR "NOTHING HERE" (25 Aug 2026) — it was a bare paragraph, one
     of seven different treatments of the same state across the product.
     Read through window: this is a module. */
  const empty=t=>(typeof window.emptyStateHtml==='function'
    ? window.emptyStateHtml({ icon:'list', title:t })
    : `<p style="font-size:var(--t-body);color:var(--color-neutral-600);line-height:1.6;margin:0">${esc(t)}</p>`);
  host.innerHTML=`
    ${''/* ---- THE PAGE HAS A MARGIN (owner-reported 19 Aug 2026, off a
           screenshot with the left edge ringed: "space is needed between the
           content and the edge of the page to look more professional") ----
           This drew at padding:0, so the heading, the lead and every row sat
           flush against the sidebar. 16px 18px 28px is this product's own page
           measure — the same one Templates, Reports and the template library
           use — rather than a number picked for this screen. */}
    <div class="view-enter" style="padding:var(--page-pad);display:flex;flex-direction:column;gap:22px;max-width:894px" data-ins-page="intake" data-ins="0">
      ${rqKindTabsHtml('contracts')}
      <section style="display:flex;align-items:flex-start;gap:14px;flex-wrap:wrap">
        <div style="flex:1;min-width:220px">
          ${''/* The asker's helping sentence moved into the Ask window (Young
                ruled 26 Sep 2026); the editor's line about the queue stays. */}
          ${may?`<p style="font-size:var(--t-body);color:var(--color-neutral-600);line-height:1.6;margin:0">${esc(i18t('ik_lead_editor'))}</p>`:''}
        </div>
        <button id="ik-new" class="ui-btn ui-btn-primary" style="flex:none">${i18t('ik_ask_btn')}</button>
      </section>
      ${may?`<section>
        ${''/* ---- THE HEADING CARRIES THE CLOCK (S4) ----
              *"the heading says the median the team actually achieves beside
              the number waiting"*. Both figures are BORROWED: the count past
              its date is intakePastDue over the same queue this heading names,
              and the median is over what actually finished this month. A
              median below IK_MEDIAN_MIN draws nothing — a middle value of one
              is a number dressed as a statistic. */}
        <h3 style="font-size:var(--t-body);font-weight:var(--w-title);font-family:var(--font-heading);margin:0 0 9px">${i18t('ik_queue_head',{n:waiting})}<span style="font-weight:var(--w-body);color:var(--color-neutral-600)">${
          (()=>{ const over=intakePastDue(queue); const med=intakeMedianDays(_intake.list||[]);
            const bits=[]; if(held) bits.push(i18tn('ik_head_held',held,{n:held}));
            if(over) bits.push(i18tn('ik_past_due',over,{n:over}));
            if(med!=null) bits.push(i18t('ik_median',{n:med}));
            return bits.length?' · '+bits.map(esc).join(' · '):''; })()}</span></h3>
        <div style="display:flex;flex-direction:column;gap:9px">${queue.length?queue.map(r=>ikRowHtml(r)).join(''):empty(i18t('ik_queue_empty'))}</div>
      </section>`:''}
      <section>
        <h3 style="font-size:var(--t-body);font-weight:var(--w-title);font-family:var(--font-heading);margin:0 0 9px">${i18t('ik_mine_head')}</h3>
        <div style="display:flex;flex-direction:column;gap:9px">${mine.length?mine.map(r=>ikRowHtml(r)).join(''):empty(i18t('ik_mine_empty'))}</div>
      </section>
    </div>`;
  host.querySelector('#ik-new')?.addEventListener('click',()=>openIntakeForm());
  host.querySelectorAll('[data-ik-draft]').forEach(b=>b.addEventListener('click',()=>intakeDraft(b.getAttribute('data-ik-draft'))));
  host.querySelectorAll('[data-ik-decline]').forEach(b=>b.addEventListener('click',()=>intakeSetStatus(b.getAttribute('data-ik-decline'),'declined')));
  host.querySelectorAll('[data-ik-withdraw]').forEach(b=>b.addEventListener('click',()=>intakeSetStatus(b.getAttribute('data-ik-withdraw'),'withdrawn')));
  host.querySelectorAll('[data-ik-open]').forEach(b=>b.addEventListener('click',()=>{ const id=b.getAttribute('data-ik-open');
    if(!(typeof pdOpenOnHome==='function'&&pdOpenOnHome(id,'open'))) openWorkspace(id); }));
  host.querySelectorAll('[data-ik-pick]').forEach(b=>b.addEventListener('click',()=>intakePick(b.getAttribute('data-ik-pick'))));
  host.querySelectorAll('[data-ik-promise]').forEach(b=>b.addEventListener('click',()=>intakePromiseAsk(b.getAttribute('data-ik-promise'))));
  host.querySelectorAll('[data-ik-track]').forEach(b=>b.addEventListener('click',()=>intakeTrackCopy(b.getAttribute('data-ik-track'))));
  rqKindTabsWire(host);
  ikAfterRender(may);
}
/* What every paint of this page does once its markup is down, in either
   shape: say where the reader is, and load or run what has not happened. */
function ikAfterRender(may){
  if(typeof setActiveNav==='function') setActiveNav('intake');
  /* The list is fetched once per sitting and repainted here when it lands —
     the same shape the Advice Desk uses, and the reason the empty state is a
     real sentence rather than a spinner. */
  if(!_intake.loaded) loadIntake().then(()=>{ if(state.view==='intake') renderIntake(); }).catch(err => globalThis.hatiQuiet?.('views/intake:ikAfterRender', err));
  /* The lanes are the server's (runIntakeLanes): nothing runs here. */
  void may;
}

/* ════════════════════════════════════════════════════════════════════════
   ADVICE IS A KIND OF REQUEST (the process review, gap F, 4 Oct 2026)
   ════════════════════════════════════════════════════════════════════════
   Two queues of one shape had two rail doors: Requests (a colleague asks
   for a contract) and the Advice Desk (a customer asks for advice, a review
   or a draft). One door now — Requests — and the kind is the page's first
   tab row: Contracts · Advice.

   A DOOR MERGE, NOT A DATA MERGE, the shape Our paper took with Our
   standards (paperTabsHtml, js/views/library.js). The Advice tab IS the
   Advice desk board, drawn by renderAdviceDesk under its own view id
   ('advice'): its records, routes, rates, the public portal and the
   customer's tracking page are exactly what they were; every
   setView('advice') still lands on it; a refresh comes back to it (the view
   is what placeSave records, so the tab needs no PLACE_PARTS pair of its
   own); and the rail lights Requests on it (NAV_HOME_FOR, js/app.js).

   THE NUMBERS. The Requests door carried intakeCount() and the Advice door
   the open advice requests; requestsDoorCount is the two added, so the
   reader sees the total they saw on the two doors, and each tab carries its
   own half — the door is the sum of the tabs it opens. Two different
   records, so nothing is counted twice. A tab at zero prints no number, as
   the views row under it does. */
const RQ_KINDS = ['contracts', 'advice'];
const RQ_KIND_VIEW = { contracts:'intake', advice:'advice' };
function rqKindCounts(){
  const ik = (typeof intakeCount === 'function') ? intakeCount() : 0;
  const ad = (typeof window !== 'undefined' && typeof window.adviceActiveCount === 'function') ? window.adviceActiveCount() : 0;
  return { contracts: Number(ik) || 0, advice: Number(ad) || 0 };
}
function requestsDoorCount(){ const n = rqKindCounts(); return n.contracts + n.advice; }
/* ---- ONE TAB ROW (SAP benchmark, batch 2 — the owner's "go", 9 Oct 2026) ----
   The drawing's Requests page has ONE row: Open · Mine · Advice · Finished
   this month · All. The kind row (Contracts · Advice) and the views row under
   it were two rows saying where you are. Advice is still its own view (a door
   merge, not a data merge — f495), so its tab is a page change; every other
   tab is a view of the contracts queue and, from the Advice page, lands back
   on Requests at that view. `lit` is 'advice' or a view key; 'contracts'
   means "the view the reader is on". Counts are the list each tab opens.

   THE ROW'S ONE READING (Part 8, the Legora way, 21 Oct 2026): ikTabViews
   is every tab with the rows its press shows and its hover — the words the
   list's own card head used to say ("Open requests · oldest waiting first").
   Requests draws it in the list head (lhTabsHtml); the Advice board and the
   narrow page draw it here, with the kind each tab opens. A tab with no rows
   is left out unless it is lit or All, on all three. */
const IK_CARD_WORDS = { open:'ik_card_open', mine:'ik_card_mine', advice:'ik_card_advice', fin:'ik_card_fin', all:'ik_card_all' };
function ikTabViews(asker, f){
  const g = f || ikFilters();
  const base = ikBase(g, asker);
  const V = asker?IK_V_ASKER:IK_V_TEAM;
  /* the team's Open list leads with the longest wait (round 20); every other
     list, and the asker's, newest first */
  const hover = k => [i18t(IK_CARD_WORDS[k]||'ik_card_all'), i18t(!asker&&k==='open'?'ik_sort_oldest':'ik_sort_newest')].join(' · ');
  /* For the team the Advice tab is a cut of this list (IK_V_TEAM carries it,
     SAP batch 2), counted like every other tab from the list behind it. For
     somebody who only asks it stays the door onto the advice desk, and its
     number is the open advice requests, the door's half. */
  const tabs = V.map(([k,key])=>({ k, kind:'contracts', label:i18t(key),
    n:base.filter(r=>ikPassView(r,k,asker)).length, keep:k==='all', title:hover(k) }));
  /* the asker's Advice tab is a DOOR to the advice desk's own page, not a
     view of this list: kept at zero, so the page is never left without its
     one way in */
  if(asker) tabs.splice(1, 0, { k:'advice', kind:'advice', label:i18t('rq_kind_advice'), n:rqKindCounts().advice, keep:true, title:i18t('ik_card_advice') });
  return tabs;
}
function rqKindTabsHtml(lit){
  const may = (typeof canEdit==='function'&&canEdit());
  const asker = !may;
  const f = ikFilters();
  const cur = lit==='advice' ? 'advice' : (lit && lit!=='contracts' ? lit : f.view);
  const tabs = ikTabViews(asker, f).filter(t=>t.n||t.keep||t.k===cur);
  /* the row says what it was drawn as (lit) and what it shows (sig), so the
     door's beat draws it again where a number moved or a tab came or went */
  const sig = tabs.map(t=>t.k+':'+t.n).join(',');
  return `<div class="reg-views rq-kinds" role="tablist" aria-label="${esc(i18t('rq_kinds_label'))}" data-rq-lit="${esc(lit||'contracts')}" data-rq-sig="${esc(sig)}">${tabs.map(t=>{
    const on = t.k===cur;
    return `<button type="button" role="tab" class="reg-vtab${on?' on':''}${on&&t.k!=='all'&&tabs.indexOf(t)>0?' is-narrow':''}${!t.n&&!on?' is-zero':''}" data-rq-kind="${t.kind}"${
      t.kind==='contracts'?` data-ik-view="${esc(t.k)}"`:''} aria-selected="${on?'true':'false'}"${t.title?` title="${esc(t.title)}"`:''}>${esc(t.label)}<span class="n"${
      t.k==='advice'?' data-rq-n="advice"':''}${t.n?'':' hidden'}>${t.n}</span></button>`; }).join('')}</div>`;
}
/* The numbers move on a load or a save with no repaint of the page (the
   advice list lands after the first paint; the intake beat re-reads the
   queue) — so updateSidebarCounts, which writes the door, writes the tabs on
   the same beat, from the same reading. */
function rqPaintKindCounts(){
  if(typeof document === 'undefined') return;
  /* THE ADVICE LIST LANDS AFTER THE FIRST PAINT (lane A3's second pass: seen
     once after a reload, the tabs counted advice the list did not show): the
     team's list painted with fewer advice requests than there are now is
     painted again, so a tab's number and its list stay one reading */
  const pg = document.querySelector('.ik-ins [data-ik-adv]');
  if(pg && typeof state !== 'undefined' && state.view === 'intake' && Number(pg.getAttribute('data-ik-adv')) !== ikAdviceRows().length){
    if(typeof keepScroll === 'function') keepScroll(()=>renderIntake()); else renderIntake();
    return;
  }
  /* the list head's tab row (Requests): counted again in place, and only
     where a number moved — a recount closes a list left open on "+ Filter" */
  if(ikHeadMoved() && typeof lhHeadSync === 'function') lhHeadSync(IK_SEAT);
  /* the rows this file draws (the Advice board, the narrow page): drawn again
     where what they show has moved, a tab that came or went included (the
     team's Advice tab is a cut of the list, counted like every other tab) */
  document.querySelectorAll('.rq-kinds[data-rq-sig]').forEach(row=>{
    const box = document.createElement('div');
    box.innerHTML = rqKindTabsHtml(row.getAttribute('data-rq-lit') || 'contracts');
    const fresh = box.firstElementChild;
    if(!fresh || fresh.getAttribute('data-rq-sig') === row.getAttribute('data-rq-sig')) return;
    const host = row.parentElement;
    row.replaceWith(fresh);
    rqKindTabsWire(host);
  });
}
/* WHETHER THE LIST HEAD'S TABS STILL SAY WHAT THE LIST HOLDS: the tabs drawn,
   and their numbers, against the one reading. No head, nothing moved. */
function ikHeadMoved(){
  if(typeof document === 'undefined') return false;
  const head = document.querySelector(`[data-lh-seat="${IK_SEAT}"]`); if(!head) return false;
  const pg = (typeof LH_PAGES === 'object' && LH_PAGES) ? LH_PAGES[IK_SEAT] : null;
  if(!pg || typeof pg.tabs !== 'function') return false;
  const cur = String(typeof pg.tabNow === 'function' ? pg.tabNow() : '');
  const want = pg.tabs().filter(t=>t.n||t.keep||String(t.k)===cur).map(t=>t.k+':'+(t.n||0)).join(',');
  const drawn = [...head.querySelectorAll('[role="tab"][data-ik-view]')].map(b=>{
    const n = b.querySelector('.n'); return b.getAttribute('data-ik-view')+':'+(n?(Number(n.textContent.replace(/\D/g,''))||0):0); }).join(',');
  return want !== drawn;
}
/* A press on the other kind is a page change (the two are two views); a
   press on the lit one does nothing. Each tab is bound once: the door's beat
   may draw a row again under the same host. */
function rqKindTabsWire(root){
  const host = root || (typeof document !== 'undefined' ? document : null); if(!host) return;
  host.querySelectorAll('[data-rq-kind]').forEach(b=>{
    if(b.dataset.rqBound) return;
    b.dataset.rqBound = '1';
    b.addEventListener('click',()=>{
      const v = RQ_KIND_VIEW[b.getAttribute('data-rq-kind')];
      if(!v || (typeof state !== 'undefined' && state.view === v)) return;
      /* from the Advice page, a queue tab lands on Requests at that view */
      const iv = b.getAttribute('data-ik-view'); if(iv) ikFilters().view = iv;
      if(typeof setView === 'function') setView(v);
    });
  });
}

/* ════════════════════════════════════════════════════════════════════════
   THE INSPECTOR ON THE REQUESTS PAGE (Young chose it by name, 26 Sep 2026,
   and ruled three things with it: a request a colleague holds is TAKEN OVER
   and that asks first; a held request reads "being worked on"; the helping
   sentence moves into the Ask window)
   ════════════════════════════════════════════════════════════════════════
   The page used a third of the screen: a column of cards 894px wide. It is
   the list and the panel now, full width, from two chairs — the team that
   drafts (every request in its streams, finished ones included, with who
   holds it, the road and the date promised) and the colleague who asked (only
   their own, and what happens next). EVERY VERB IS THE ONE IT ALWAYS WAS:
   Draft it (intakeDraft), Pick it up / Put it down / Take it over
   (intakePick), Promise a date (intakePromiseAsk), Decline and Withdraw
   (intakeSetStatus), Copy the tracker link (intakeTrackCopy). NOTHING HERE
   CALLS A MODEL: looking at a request costs nothing. */
/* "Finished" on the tab (round 20 as drawn); the card it opens still says
   "Finished this month", the pile's own name */
const IK_V_TEAM = [['open','ik_v_open'],['mine','ik_v_mine'],['advice','rq_kind_advice'],['fin','ik_v_finished'],['all','ik_v_all']];
const IK_V_ASKER = [['open','ik_v_open'],['fin','ik_v_fin_asker'],['all','ik_v_all']];
const IK_DEF = { view:'open', who:'all', road:'all', folder:'all', q:'' };
/* THE BAND'S BOXES (round 20 as drawn): Request · Stream · With. How it is
   handled is read in its own column and no longer narrows the list, so
   `road` stays at rest ('all') and is not one of the boxes counted */
const IK_CHIPS = ['who', 'folder'];
let _ikF = null;
function ikFilters(){ if(!_ikF) _ikF={ ...IK_DEF }; return _ikF; }
/* A REFRESH LANDS AT THE SAME SPOT (the owner's rule; PLACE_PARTS.intake):
   the tab, the band's boxes and the chosen row on either seat. Put back
   before the first paint, so nothing is drawn twice; a row no longer on the
   list falls back to insPick's first row, as a filter would. */
function ikPlace(){
  const sel=k=>(typeof insSelected==='function')?insSelected(k):null;
  /* the new look's tab and chosen request (_ikn, _iknSel) are the place too (#762: a refresh lost both) */
  return { ...ikFilters(), sel:{ team:sel('intake:team'), asker:sel('intake:asker') }, nl:_ikn, nlSel:_iknSel!=null?String(_iknSel):null, nlBy:_iknBy||'' };
}
function ikPlacePut(p){
  if(!p||typeof p!=='object') return;
  const f=ikFilters();
  Object.keys(IK_DEF).forEach(k=>{ if(p[k]!=null) f[k]=String(p[k]); });
  /* the chosen row waits for the list (it is fetched once per sitting) */
  const s=p.sel||{};
  _ikBack={ 'intake:team':s.team?String(s.team):null, 'intake:asker':s.asker?String(s.asker):null };
  if(['open','mine','drafted','advice','all'].includes(p.nl)) _ikn=p.nl;
  _iknBack=p.nlSel?String(p.nlSel):null;
  _iknBy=typeof p.nlBy==='string'?p.nlBy:'';
}
let _iknBack=null;   // the new look's chosen request, waiting for the list (as _ikBack does)
let _ikBack=null;
let _ikHead = { facts:'', acts:'' };
function ikPaintHead(){
  if(typeof document==='undefined') return;
  const f=document.getElementById('page-head-facts'); if(f) f.innerHTML=_ikHead.facts;
  const a=document.getElementById('page-head-acts'); if(a){ a.innerHTML=_ikHead.acts;
    a.querySelector('#ik-new')?.addEventListener('click',()=>openIntakeForm()); }
}
const _ikMe = () => { try{ return (typeof currentUser==='function')?currentUser():null; }catch(_){ globalThis.hatiQuiet?.('views/intake:_ikMe', _); return null; } };
const ikIsMine = r => { const me=_ikMe(); return !!(me&&r&&r.by&&r.by.id===me.id); };
const ikHeldByMe = r => { const me=_ikMe(); return !!(me&&r&&r.assignee&&r.assignee.id===me.id); };
/* A DAY AS A READER SAYS IT, in their own language. */
function ikDay(iso, o){
  const s=String(iso||''); if(!s) return '';
  const d=new Date(/^\d{4}-\d{2}-\d{2}$/.test(s)?s+'T00:00:00':s);
  if(isNaN(d.getTime())) return '';
  const opt=Object.assign({ day:'numeric', month:'short' },
    ((o&&o.long)||d.getFullYear()!==new Date().getFullYear())?{ year:'numeric' }:{});
  /* THE WEEKDAY BEFORE THE DAY, NO COMMA (round 20 as drawn: "Tue 20 Oct",
     "Sun 18 Oct"): asked as two parts and set side by side, so the market's
     own "Tue, 20 Oct" never cuts the Promised by column short */
  try{ const day=d.toLocaleDateString(langLocale(), opt);
    return (o&&o.weekday) ? `${d.toLocaleDateString(langLocale(), { weekday:'short' })} ${day}` : day; }
  catch(_){ globalThis.hatiQuiet?.('views/intake:ikDay', _); return s.slice(0,10); }
}
/* How long, in the largest unit that is honest: minutes, hours, days. */
function ikTookWords(min){
  const m=Math.max(0,Number(min)||0);
  if(m<60) return i18tn('ik_t_min',m,{n:m});
  if(m<20*60){ const h=Math.round(m/60); return i18tn('ik_t_hour',h,{n:h}); }
  const d=Math.max(1,Math.round(m/1440)); return i18tn('ik_t_day',d,{n:d});
}
function ikAgeWords(r){
  const t=Date.parse(String((r&&r.createdAt)||''));
  if(!isFinite(t)) return '';
  const days=Math.max(0,Math.floor((Date.now()-t)/86400000));
  if(days===0) return i18t('ik_age_today');
  if(days===1) return i18t('ik_age_yesterday');
  return i18tn('ik_age_days',days,{n:days});
}
/* ---- WHICH PILE A REQUEST SITS IN — one reading for the groups, the head's
   counts, the status line and the views ----
   Past its promise leads (a date somebody gave is late), then nobody holds
   it, then being worked on, then finished. The team's finished pile is THIS
   MONTH's (the page is a worklist, and the month is what the median above it
   is measured over); an older one is its own pile, reached through All. */
function intakeFinishedThisMonth(r){
  const at=intakeStoppedAt(r); if(!at) return false;
  const d=new Date(at); if(isNaN(d.getTime())) return false;
  const n=new Date(); return d.getFullYear()===n.getFullYear()&&d.getMonth()===n.getMonth();
}
function intakeStage(r, asker){
  if(r && r.status==='drafted') return 'drafted';
  if(IK_STOPPED.includes(r&&r.status)) return (asker||intakeFinishedThisMonth(r))?'fin':'old';
  const p=intakePromise(r);
  if(p&&p.k==='over') return 'over';
  return intakeStatusKey(r)==='held'||(r&&r.status==='accepted')?'held':'nobody';
}
const IK_GROUPS = [
  ['over',  'ik_g_over',   'ik_g_over',          'ruby'],
  ['nobody','ik_g_nobody', 'ik_g_nobody_asker',  'amber'],
  ['held',  'ik_g_held',   'ik_g_held',          'steel'],
  ['drafted','ik_g_drafted','ik_g_drafted',       'steel'],
  ['fin',   'ik_g_fin',    'ik_g_fin_asker',     'green'],
  ['old',   'ik_g_old',    'ik_g_old',           'gray'],
];
/* ---- ADVICE REQUESTS SIT IN THE SAME LIST (SAP benchmark, batch 2 — the
   owner: "they all need to be built the SAP way") ----
   The drawing lists both kinds in one table with a Kind column, and the
   Advice tab is a cut of that list. THE RECORDS ARE NOT MERGED: an advice
   request is still js/advice.js's own record and every act on it is that
   page's (openAdviceModal, the board); this is a reading of it in the
   Requests list's shape, team only (an asker never saw the advice desk). */
const IK_ADV_DONE = ['Delivered','Closed'];
function ikAdviceRows(){
  const L=(typeof window!=='undefined'&&window.state&&Array.isArray(state.advice))?state.advice:[];
  const svc=k=>(window.ADVICE_SERVICES&&ADVICE_SERVICES[k]&&ADVICE_SERVICES[k].name)||String(k||'');
  return L.map(a=>({ _adv:true, id:a.id, title:svc(a.service), need:a.description==='Seeded as sample data'?'':(a.description||''),
    by:{ name:a.name||'' }, company:a.company||'', status:a.status, createdAt:a.submittedAt||'', eta:a.eta||'', holder:String(a.assignee||'').trim(), raw:a }));
}
function ikAdviceFinishedThisMonth(r){
  if(!IK_ADV_DONE.includes(r.status)) return false;
  const h=((r.raw&&r.raw.history)||[]).filter(x=>IK_ADV_DONE.includes(x.to)).pop();
  const d=new Date(h&&h.at||''); if(isNaN(d.getTime())) return false;
  const n=new Date(); return d.getFullYear()===n.getFullYear()&&d.getMonth()===n.getMonth();
}
function ikPassView(r, v, asker){
  if(r&&r._adv){
    if(v==='open') return !IK_ADV_DONE.includes(r.status);
    /* the cut's count is the open advice (the door's half), so the cut holds
       exactly those; a finished one is under Finished and All */
    if(v==='advice') return !IK_ADV_DONE.includes(r.status);
    if(v==='fin') return ikAdviceFinishedThisMonth(r);
    return v==='all';
  }
  if(v==='advice') return false;
  if(v==='open') return !IK_STOPPED.includes(r.status);
  if(v==='mine') return ikIsMine(r);
  if(v==='fin') return IK_STOPPED.includes(r.status)&&(asker||intakeFinishedThisMonth(r));
  return true;
}
function ikPassChips(r, f){
  /* AN ADVICE REQUEST under the same boxes (lane A3's second pass: the tab's
     number and the list behind it are one reading): it has no stream, so a
     stream narrows it out; With reads the advice desk's own holder (a name) */
  if(r&&r._adv){
    if(f.folder!=='all') return false;
    const me=_ikMe(), mine=!!(me&&r.holder&&r.holder===String(me.name||'').trim());
    if(f.who==='me'&&!mine) return false;
    if(f.who==='nobody'&&(r.holder||IK_ADV_DONE.includes(r.status))) return false;
    if(f.who==='other'&&!(r.holder&&!mine)) return false;
    return true;
  }
  if(f.who==='me'&&!ikHeldByMe(r)) return false;
  if(f.who==='nobody'&&((r.assignee&&r.assignee.id)||IK_STOPPED.includes(r.status))) return false;
  if(f.who==='other'&&!(r.assignee&&r.assignee.id&&!ikHeldByMe(r))) return false;
  if(f.road!=='all'&&intakeRoad(r).k!==f.road) return false;
  if(f.folder!=='all'&&String(r.folder||'')!==String(f.folder)) return false;
  return true;
}
/* THE ORDER INSIDE A PILE: the oldest ask first where nobody holds it, the
   nearest promise first where somebody does, the latest finish first. */
function ikSort(a, b){
  const ga=intakeStage(a), gb=intakeStage(b);
  if(ga==='nobody'&&gb==='nobody') return String(a.createdAt||'').localeCompare(String(b.createdAt||''));
  if((ga==='fin'||ga==='old')&&(gb==='fin'||gb==='old')) return String(intakeStoppedAt(b)||'').localeCompare(String(intakeStoppedAt(a)||''));
  const pa=a.promisedAt?String(a.promisedAt):'9999', pb=b.promisedAt?String(b.promisedAt):'9999';
  return pa.localeCompare(pb)||String(a.createdAt||'').localeCompare(String(b.createdAt||''));
}
/* THE PROMISED CELL: the day in bold and what it means today under it; a
   finished request says when it finished and how long it took. */
function intakePromiseSay(r){
  if(IK_STOPPED.includes(r.status)){
    const at=intakeStoppedAt(r), mins=intakeMinutes(r);
    const t=mins==null?'':ikTookWords(mins);
    const sub=!t?'':r.status==='declined'?i18t('ik_declined_after',{t}):r.status==='withdrawn'?i18t('ik_withdrawn_after',{t}):i18t('ik_took',{t});
    return { day: at?ikDay(at):'—', sub, cls: r.status==='done'?'ins-ok':'ins-quiet' };
  }
  if(!r.promisedAt) return null;
  const iso=String(r.promisedAt).slice(0,10);
  const d=(typeof daysUntil==='function')?daysUntil(iso):null;
  const day=ikDay(iso,{ weekday:true });
  if(d==null||!isFinite(d)) return { day, sub:'', cls:'' };
  if(d<0) return { day, sub:i18tn('ik_over_day',-d,{n:-d}), cls:'ins-late' };
  if(d===0) return { day, sub:i18t('ik_pr_today'), cls:'ins-soon' };
  if(d===1) return { day, sub:i18t('ik_pr_tomorrow'), cls:'ins-soon' };
  return { day, sub:i18tn('ik_pr_in',d,{n:d}), cls: d<=3?'ins-soon':'' };
}
function ikInitials(name){ return String(name||'').trim().split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0,2).toUpperCase(); }
/* `o.face===false` (the team's list as drawn in round 20): the name alone, no
   initials beside it; "You" in the reader's own weight */
function ikWhoHtml(name, shown, o){
  if(o&&o.face===false) return `<span class="ins-who ik-who${shown&&shown!==name?' is-you':''}"><span title="${esc(name)}">${esc(shown||name)}</span></span>`;
  return `<span class="ins-who"><i class="ins-av" aria-hidden="true">${esc(ikInitials(name))}</i><span title="${esc(name)}">${esc(shown||name)}</span></span>`;
}
function ikWithCellHtml(r, asker, o){
  if(IK_STOPPED.includes(r.status)){
    if(r.status==='declined') return `<span class="ins-quiet">${esc(i18t('ik_st_declined'))}</span>`;
    if(r.status==='withdrawn') return `<span class="ins-quiet">${esc(i18t('ik_st_withdrawn'))}</span>`;
    if(r.lane) return `<span class="ins-ok">${esc(i18t('ik_with_lane'))}</span>`;
    const n=(r.assignee&&r.assignee.name)||r.decidedBy||'';
    return n?ikWhoHtml(n, '', o):`<span class="ins-quiet">—</span>`;
  }
  if(!(r.assignee&&r.assignee.id)) return `<span class="ins-nobody">${esc(i18t('ik_with_nobody'))}</span>`;
  return ikWhoHtml(r.assignee.name||'', (!asker&&ikHeldByMe(r))?i18t('ik_with_you'):'', o);
}
/* WITH, AS THE TEAM'S LIST SAYS IT (round 20 of the redesign, owner picked
   "The SAP way" for Requests, 17 Oct 2026): who holds it, "You" for the
   reader, "Nobody yet" in amber — the asker's own cell, ONE builder — and,
   while it is open, the lane that sent it: a small chip with the lane's mark
   on the same line ("You ⇉ NDA lane", as drawn), the name without initials */
function ikWithListHtml(r){
  /* THE LIST LANGUAGE (owner, 27 Oct 2026, as drawn): nobody is a reading with its dot; a holder
     wears tinted initials over "holds it", the lane that sent it on that grey line */
  if(!IK_STOPPED.includes(r.status)){
    if(!(r.assignee&&r.assignee.id)){
      const w=typeof listWordHtml==='function'?listWordHtml('amber', i18t('ik_with_nobody')):`<span class="ins-nobody">${esc(i18t('ik_with_nobody'))}</span>`;
      return r.lane?`${w} ${ikLaneChipHtml(r.lane)}`:w;
    }
    const name=r.assignee.name||'', tone=typeof listAvatarTone==='function'?listAvatarTone(name):'gray';
    const shown=ikHeldByMe(r)?i18t('ik_with_you'):name;
    return `<span class="ik-holder"><i class="ls-av ik-av" style="background:var(--st-${tone}-bg);color:var(--st-${tone}-fg)" aria-hidden="true">${esc(ikInitials(name))}</i><span class="ins-c2"><b title="${esc(name)}">${esc(shown)}</b><span>${esc(i18t('ik_with_holds'))}${r.lane?` ${ikLaneChipHtml(r.lane)}`:''}</span></span></span>`;
  }
  return ikWithCellHtml(r, false, { face:false });
}
/* the lane's chip — the list's With cell and the panel's head say it alike */
function ikLaneChipHtml(lane, words){
  const ic=typeof icon==='function'?icon('lane','ik-lane-ic'):'';
  return `<span class="ik-lane-chip" title="${esc(i18t('ik_why_lane',{name:lane}))}">${ic}${esc(words||i18t('ik_lane_chip',{lane}))}</span>`;
}
/* the files a request carries, as a count with the clip; none is a dash */
function ikFilesCellHtml(r){
  const n=Array.isArray(r&&r.files)?r.files.length:0;
  return n?`<span class="ik-files-n" title="${esc(i18tn('ik_files_n',n,{n}))}">${typeof icon==='function'?icon('clip','w-3.5 h-3.5'):''}${n}</span>`:`<span class="ins-quiet">—</span>`;
}
/* HOW IT IS HANDLED, READ FROM THE WORDS (round 20 as drawn: the NDA lane's
   request reads "Routine", and the lane is said where it belongs — in With).
   The road a lane's rule would win (intakeRoad's first line) is left out
   here; the rest is intakeRoad's own reading, unchanged. */
function ikRoadShown(r){ return intakeRoad(r&&r.lane?Object.assign({}, r, { lane:'' }):r); }
/* the road as a pill, in the drawing's tones: routine green, standard grey,
   a close read amber */
function ikRoadHtml(r){
  const road=ikRoadShown(r);
  const rd=IK_ROADS[road.k]||IK_ROADS.standard;
  return `<span class="ik-road is-${road.k}"${road.why?` title="${esc(road.why)}"`:''}>${esc(rd.label)}</span>`;
}
/* ---- THE PANEL: what they asked for, where it has got to, and the verbs ---- */
function ikStatusSay(r, asker){
  const g=intakeStage(r, asker);
  const tone=(IK_GROUPS.find(x=>x[0]===g)||[])[3]||'gray';
  const p=intakePromise(r);
  if(g==='over') return { tone, html:`<span class="ins-late">${esc(i18t('ik_s_over',{when:p?p.text:''}))}</span> <span class="x">· ${esc(ikHeldByMe(r)&&!asker?i18t('ik_s_held_you'):i18t('ik_s_with',{who:(r.assignee&&r.assignee.name)||''}))}</span>` };
  if(g==='nobody') return { tone, html:`${esc(i18t(asker?'ik_s_nobody_asker':'ik_s_nobody'))} <span class="x">· ${esc(i18t('ik_s_asked',{age:ikAgeWords(r)}))}</span>` };
  if(g==='held') return { tone, html:`${esc(ikHeldByMe(r)&&!asker?i18t('ik_s_you_work'):i18t('ik_s_they_work',{who:(r.assignee&&r.assignee.name)||''}))}${
    r.promisedAt?` <span class="x">· ${esc(i18t('ik_s_promised',{day:ikDay(String(r.promisedAt).slice(0,10),{weekday:true})}))}</span>`:''}` };
  if(g==='drafted') return { tone, html:`${esc(i18t('ik_s_drafted_unsent',{id:r.contractId||''}))}${
    r.lane?` <span class="x">· ${esc(i18t('ik_s_lane'))}</span>`:''}` };
  const at=intakeStoppedAt(r), mins=intakeMinutes(r), t=mins==null?'':ikTookWords(mins);
  if(r.status==='declined') return { tone:'gray', html:`${esc(i18t('ik_s_declined',{date:ikDay(at)}))}${t?` <span class="x">· ${esc(i18t('ik_s_after',{t}))}</span>`:''}` };
  if(r.status==='withdrawn') return { tone:'gray', html:esc(i18t('ik_s_withdrawn',{date:ikDay(at)})) };
  return { tone:'green', html:`<span class="ins-ok">${esc(r.contractId?i18t('ik_s_drafted',{id:r.contractId}):i18t('ik_st_done'))}</span>${
    (r.lane||t)?` <span class="x">· ${esc([r.lane?i18t('ik_s_lane'):'', t?i18t('ik_s_took',{t}):''].filter(Boolean).join(' · '))}</span>`:''}` };
}
function ikActs(r, asker){
  const may=(typeof canEdit==='function'&&canEdit());
  const live=IK_LIVE.includes(r.status);
  const acts=[], menu=[];
  const track=!!intakeTrackUrl(r);
  /* A REQUEST THAT BECAME A CONTRACT carries the doors every list draws
     (owner, 12 Oct 2026), Workspace filled since the Document door went
     (15 Oct 2026), in place of "Open MK-…". */
  const doorC=r.contractId&&typeof getContract==='function'?getContract(r.contractId):null;
  const doorActs=()=>doorC&&typeof insDoorActs==='function'?insDoorActs(doorC,{ lead:'ws' })
    :(r.contractId?[{ k:'open', kind:'accent', label:i18t('ik_act_open_mk',{id:r.contractId}), run:()=>openWorkspace(r.contractId) }]:[]);
  const openAct=r.contractId?true:null;
  if(asker){
    if(live&&ikIsMine(r)) acts.push({ k:'withdraw', label:i18t('ik_act_withdraw'), title:i18t('ik_withdraw_msg'), run:()=>intakeSetStatus(r.id,'withdrawn') });
    if(openAct&&(r.status==='done'||r.status==='drafted')) acts.unshift(...doorActs());
    if(track) acts.push({ k:'track', label:i18t('ik_act_copy_track'), icon:'link', title:i18t('ik_track_title'), run:()=>intakeTrackCopy(r.id) });
    return { acts, menu:'' };
  }
  /* THE DRAWING'S ROW (round 20 as drawn): "Start the draft" filled, then
     "Promise a day" and "Hand back" (the decline, with its reason — the asker
     is told why) beside it; the rest — pick up / put down / take over,
     withdraw, the tracker link — stays under ⋯ ("everything they do today
     stays", the round's own words). Every verb is the one it always was. */
  if(may&&r.status==='open') acts.push({ k:'draft', kind:'accent', label:i18t('ik_act_draft'), attrs:`data-ik-draft="${esc(r.id)}"`, run:()=>intakeDraft(r.id) });
  if(may&&live) acts.push({ k:'promise', label:r.promisedAt?i18t('ik_act_repromise'):i18t('ik_act_promise'), title:i18t('ik_promise_msg'), run:()=>intakePromiseAsk(r.id) });
  if(may&&r.status==='open'&&!ikIsMine(r)) acts.push({ k:'decline', label:i18t('ik_act_hand_back'), title:i18t('ik_decline_msg'), run:()=>intakeSetStatus(r.id,'declined') });
  if(openAct&&(r.status==='done'||r.status==='drafted')) acts.unshift(...doorActs());
  if(intakeMayTake(r,may)&&live) menu.push(insMenuItemHtml({ k:'pick', label:intakePickLabel(r) }));
  if(live&&(ikIsMine(r)||(typeof isAdmin==='function'&&isAdmin()))) menu.push(insMenuItemHtml({ k:'withdraw', label:i18t('ik_act_withdraw'), says:i18t('ik_withdraw_msg') }));
  if(track) menu.push(insMenuItemHtml({ k:'track', label:i18t('ik_act_copy_track'), icon:'link', says:i18t('ik_track_title') }));
  return { acts, menu:menu.join('') };
}
function ikHistoryHtml(r, asker){
  const h=[];
  const mine=ikIsMine(r);
  h.push({ t: mine?i18t('ik_h_asked_you'):i18t('ik_h_asked',{who:(r.by&&r.by.name)||''}), at:r.createdAt });
  const at=intakeStoppedAt(r);
  const by=String(r.decidedBy||'').trim();
  if(r.status==='drafted') h.push({ t: r.lane?i18t('ik_h_lane',{lane:r.lane,id:r.contractId||''})
    : by?i18t('ik_h_drafted_by',{id:r.contractId||'',who:by}):i18t('ik_h_drafted',{id:r.contractId||''}), at:r.decidedAt||r.updatedAt });
  if(r.status==='done') h.push({ t: r.lane?i18t('ik_h_lane',{lane:r.lane,id:r.contractId||''})
    : by?i18t('ik_h_drafted_by',{id:r.contractId||'',who:by}):i18t('ik_h_drafted',{id:r.contractId||''}), at });
  if(r.status==='declined') h.push({ t: by?i18t('ik_h_declined_by',{who:by}):i18t('ik_h_declined'), at });
  if(r.status==='withdrawn') h.push({ t:i18t('ik_h_withdrawn'), at });
  h.sort((a,b)=>String(b.at||'').localeCompare(String(a.at||'')));
  return insSecHtml(i18t('ik_sec_history'), '', `<ul class="ins-log">${h.map(l=>`<li><span class="t">${esc(l.t)}</span><span class="w">${esc(ikDay(l.at))}</span></li>`).join('')}</ul>`, 'ik-hist');
}
/* A REQUEST'S FILES — the same caps the server holds (IK_FILES_MAX,
   IK_FILE_MAX_MB in server/server.js); the server is the wall. */
const IK_FILES_MAX = 3, IK_FILE_MAX_MB = 5;
function ikFileSize(n){ const b=Number(n)||0; return b>=1048576?(Math.round(b/104857.6)/10)+' MB':Math.max(1,Math.round(b/1024))+' KB'; }
function ikFilesHtml(r, o){
  const L=Array.isArray(r&&r.files)?r.files:[];
  /* THE TEAM'S PANEL AS DRAWN (round 20): "Attachments 1 of 3", each file a
     card — its name, its size and who added it (the person who asked: a
     request's files arrive with the ask, POST /api/intake), and Open */
  if(o&&o.cards){
    const who=ikIsMine(r)?'':String((r.by&&r.by.name)||'').trim().split(/\s+/)[0];
    const sub=fl=>who?i18t('ik_file_by',{ size:ikFileSize(fl.size), who }):i18t('ik_file_by_you',{ size:ikFileSize(fl.size) });
    return insSecHtml(i18t('ik_sec_files'), i18t('ik_files_of',{ n:L.length, max:IK_FILES_MAX }), L.length?`<div class="ik-file-cards">${L.map(fl=>`<div class="ik-file">${
      typeof icon==='function'?icon('file','ik-file-ic'):''}<div class="ik-file-b"><b title="${esc(fl.name)}">${esc(fl.name)}</b><span>${esc(sub(fl))}</span></div><button type="button" class="ui-btn ui-btn-sm" data-ik-file="${esc(fl.id)}" data-ik-fname="${esc(fl.name)}">${esc(i18t('ik_file_open'))}</button></div>`).join('')}</div>`
      :`<p class="ins-note">${esc(i18t('ik_files_none'))}</p>`, 'ik-files');
  }
  return insSecHtml(i18t('ik_sec_files'), L.length||'', L.length?`<ul class="ik-file-list">${L.map(fl=>`<li><button type="button" class="ui-link" data-ik-file="${esc(fl.id)}" data-ik-fname="${esc(fl.name)}">${typeof icon==='function'?icon('file','w-3.5 h-3.5'):''}${esc(fl.name)}</button><span class="ins-quiet"> · ${esc(ikFileSize(fl.size))}</span></li>`).join('')}</ul>`
    :`<p class="ins-note">${esc(i18t('ik_files_none'))}</p>`, 'ik-files');
}
/* The file comes back through the signed-in session and is handed to the
   browser's own save. */
async function intakeFileGet(id, fid, name, o){
  /* OPEN OPENS IT (round 20 as drawn: the file card's Open): a file the
     browser can show — a PDF, a photo, plain text — opens in a tab of its
     own; anything else, or a browser that refuses the tab, is saved. The tab
     is asked for on the press itself, before the file is fetched, so no
     pop-up blocker takes it for an unasked window. */
  const tab=(o&&o.open&&typeof window.open==='function')?window.open('', '_blank'):null;
  try{
    const res=await fetch('api/intake/'+encodeURIComponent(id)+'/files/'+encodeURIComponent(fid),{ credentials:'same-origin' });
    if(!res.ok) throw new Error(i18t('ik_file_get_failed'));
    const blob=await res.blob();
    const url=URL.createObjectURL(blob);
    /* never an SVG or HTML: a file a colleague uploaded must not run as a
       page of ours (a blob URL is this site's origin) */
    if(tab && /^(application\/pdf|image\/(png|jpe?g|gif|webp)|text\/plain)(;|$)/.test(blob.type||'')){
      tab.location.href=url; setTimeout(()=>URL.revokeObjectURL(url), 60000); return;
    }
    if(tab){ try{ tab.close(); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeFileGet (1)', _);} }
    const a=document.createElement('a'); a.href=url; a.download=name||'file';
    document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }catch(e){ if(tab){ try{ tab.close(); }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeFileGet (2)', _);} } toast((e&&e.message)||i18t('ik_file_get_failed'),'err'); }
}
/* "Sent" must mean sent: the page promises an email only where one can go. */
function ikMails(){
  return !!(typeof API_MODE==='function'&&API_MODE()
    && !(typeof emailOff==='function'&&emailOff())
    && !(typeof emailFailing==='function'&&emailFailing()));
}
/* ════════════════════════════════════════════════════════════════════════
   THE REQUEST IN JAMBO'S PANEL, AS DRAWN (round 20 of the redesign, owner
   picked "The SAP way" by name, 17 Oct 2026; every drawn part built on the
   owner's yes of 18 Oct 2026 — "build all the gaps")
   ════════════════════════════════════════════════════════════════════════
   REQ-1042 · Contract · from Sara Nyström · Sales / the title / Routine ·
   "⇉ With you · by the NDA lane" / Start the draft · Promise a day · Hand
   back / What Sara asked for (her own words, quoted) / Counterparty (and
   whether an NDA with them stands today, read from the book) · Stream · How
   it is handled (with its one line) · With · Asked · promised by /
   Attachments 1 of 3 / Jambo: the paper on our shelves that fits. EVERY
   READING IS ONE THAT ALREADY EXISTS: intakeRoad, cuNdaOf (the Parties page's
   NDA column), caDraftRank (draft from a sentence), IK_FILES_MAX. Nothing here
   asks a model and nothing writes. */
const ikFirst = n => String(n||'').trim().split(/\s+/)[0]||'';
/* AN NDA WITH THEM TODAY — the Parties page's own reading (cuNdaOf: the
   confirmed facts of a signed NDA, never the wording), in a few words */
function ikCpNdaWords(name){
  if(!name || typeof window.cuNdaOf!=='function' || typeof window.cuKeyOf!=='function') return '';
  let x=null; try{ x=cuNdaOf(cuKeyOf(name)); }catch(_){ globalThis.hatiQuiet?.('views/intake:ikCpNdaWords', _); x=null; }
  const day=iso=>(typeof regDotDate==='function')?regDotDate(iso):String(iso||'');
  if(!x || x.state==='none') return i18t('ik_cp_nda_none');
  if(x.state==='inforce') return i18t('ik_cp_nda_inforce',{ until:x.forGood?i18t('nda_for_good_lc'):i18t('nda_until',{ d:day(x.ends) }) });
  if(x.state==='ended') return i18t('ik_cp_nda_ended',{ d:day(x.ends) });
  return i18t(x.state==='unconfirmed'?'ik_cp_nda_unconfirmed':'ik_cp_nda_draft');
}
/* The counterparty's name is the door to its contracts on the Contracts place
   (cuOpenCustomer, Parties' own Open party) where the book holds any; a name
   the book has never seen is said plainly */
function ikCpHtml(r){
  const cp=String((r&&r.counterparty)||'').trim(); if(!cp) return '';
  let key='', door=false;
  try{ key=typeof window.cuKeyOf==='function'?cuKeyOf(cp):''; const v=key&&typeof window.cuCustomerOf==='function'?cuCustomerOf(key):null; door=!!(v&&v.items&&v.items.length); }catch(_){ globalThis.hatiQuiet?.('views/intake:ikCpHtml', _); door=false; }
  const name=door?`<button type="button" class="ik-cp-go" data-ik-cp="${esc(key)}" title="${esc(i18t('ik_cp_go',{ cp }))}">${esc(cp)}</button>`:`<span class="ik-cp-n">${esc(cp)}</span>`;
  const nda=ikCpNdaWords(cp);
  return name+(nda?` <span class="ik-cp-nda">· ${esc(nda)}</span>`:'');
}
/* With, as a sentence: "Maria Lindgren (you), sent by the NDA lane" */
function ikWithRowHtml(r){
  if(IK_STOPPED.includes(r.status)) return esc((r.assignee&&r.assignee.name)||r.decidedBy||'');
  if(!(r.assignee&&r.assignee.id)) return `<span class="ins-nobody">${esc(i18t('ik_with_nobody'))}</span>`;
  const n=r.assignee.name||'';
  const who=ikHeldByMe(r)?i18t('ik_with_you_name',{ name:n }):n;
  return esc(r.lane?i18t('ik_with_sent_comma',{ who, lane:r.lane }):who);
}
/* Asked: "Sun 18 Oct · promised by —", the promise in red once it has passed;
   a finished one says how long it took */
function ikAskedHtml(r){
  const day=ikDay(r.createdAt,{ weekday:true });
  if(IK_STOPPED.includes(r.status)){ const m=intakeMinutes(r); return esc(m==null?day:i18t('ik_asked_took',{ day, t:ikTookWords(m) })); }
  const p=intakePromise(r);
  const by=r.promisedAt?ikDay(String(r.promisedAt).slice(0,10),{ weekday:true }):'—';
  return `${esc(day)} · <span class="${p&&p.k==='over'?'ins-late':''}">${esc(i18t('ik_promised_by',{ by }))}</span>`;
}
/* THE TWO PILLS UNDER THE TITLE: how it is handled, then whose it is ("With
   you · by the NDA lane"); a request past its promise says so first, in red;
   a drafted or finished one wears its pile in place of With */
function ikHeadPillsHtml(r){
  const out=[];
  const p=intakePromise(r);
  if(p&&p.k==='over') out.push(`<span class="reg-stg ins-pill is-ruby"><i aria-hidden="true"></i>${esc(i18t('ik_g_over'))}</span>`);
  out.push(ikRoadHtml(r));
  const g=intakeStage(r);
  if(g==='drafted'||g==='fin'||g==='old'){
    const G=IK_GROUPS.find(x=>x[0]===g)||[];
    out.push(`<span class="reg-stg ins-pill is-${esc(G[3]||'gray')}"><i aria-hidden="true"></i>${esc(i18t(G[1]||'ik_g_fin'))}</span>`);
    return out.join('');
  }
  if(!(r.assignee&&r.assignee.id)){ out.push(`<span class="ik-with-chip is-nobody">${esc(i18t('ik_g_nobody'))}</span>`); return out.join(''); }
  const me=ikHeldByMe(r), who=r.assignee.name||'';
  const words=me?(r.lane?i18t('ik_pill_with_you_lane',{ lane:r.lane }):i18t('ik_pill_with_you'))
    :(r.lane?i18t('ik_pill_with_lane',{ who, lane:r.lane }):i18t('ik_pill_with',{ who }));
  out.push(`<span class="ik-with-chip"${r.lane?` title="${esc(i18t('ik_why_lane',{ name:r.lane }))}"`:''}>${r.lane&&typeof icon==='function'?icon('lane','ik-lane-ic'):''}${esc(words)}</span>`);
  return out.join('');
}
/* THE PAPER THAT FITS, READ WITHOUT AI (round 20 as drawn: "Our Mutual NDA
   fits: …"): the request's title and words against every shelf of our paper
   (ikShelfOf = draftCandidates), by draft-from-a-sentence's own ranking
   (caDraftRank; round 4's "read without AI"). The best counts only where it
   shares a word with the ask — none is said as none, never guessed. Start
   the draft chooses THIS one, so the panel and the form cannot disagree. */
function ikFitOf(r){
  if(!r || typeof window.caDraftRank!=='function' || typeof window.caDraftScore!=='function') return null;
  const words=`${r.title||''}\n${r.need||''}`;
  let cands=[]; try{ cands=ikShelfOf(); }catch(_){ globalThis.hatiQuiet?.('views/intake:ikFitOf', _); cands=[]; }
  if(!cands.length) return null;
  /* ONE READING OF "FITS" (owner, 3 Dec 2026, part B: Jambo's draft ask and a request decide alike): where the request's
     title names a kind of deal, only a paper whose title or type shares a word of that kind fits (caDraftStrong —
     "services" or "agreement" is no reason); the closest is still named, never said to fit */
  const kindOf=String(r.title||'').trim()||words;
  const useKind=typeof window.caDraftStrong==='function'&&typeof window.caDraftKindWords==='function'&&caDraftKindWords(kindOf).length>0;
  const pool=useKind?cands.filter(c=>caDraftStrong(kindOf,c)):cands;
  const best=caDraftRank(words, pool.length?pool:cands, null)[0];
  if(!best || caDraftScore(words, best)<=0) return null;
  /* the words said as THE ASK spells them ("plant", not the paper's "Plant") */
  const askSpelling=w=>{ const m=new RegExp('(^|[^A-Za-z0-9À-ÿ])('+String(w).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')(?=$|[^A-Za-z0-9À-ÿ])','i').exec(words); return m?m[2]:w; };
  const shared=((typeof window.caDraftShared==='function')?caDraftShared(words, best):[]).map(askSpelling);
  /* A FIT IS SAID ONLY WHERE THE ASK NAMES THE PAPER ITSELF: a word shared
     with the paper's own name ("NDA"), not only with its description — one
     word in common with a blurb is "the closest", never "fits" (lane A3's
     second check: "plant" made an equipment lease "fit") */
  const said=new Set((typeof window.caDraftWords==='function')?caDraftWords(words):[]);
  const strong=useKind?pool.includes(best):((typeof window.caDraftWords==='function')&&caDraftWords(best.name||'').some(w=>said.has(w)));
  /* the name the New agreement form lists it under (its own row's words), so
     the panel and the form say the same name */
  const name=best.name||(typeof window.caDraftTitleOf==='function'?caDraftTitleOf(best):'');
  return { kind:best.kind==='builtin'?'tid':best.kind, id:best.id, name, shared, strong:!!strong };
}
function ikFitHtml(r){
  const fit=ikFitOf(r);
  const who=ikIsMine(r)?'':ikFirst(r.by&&r.by.name);
  const whose=who?i18t('jl_ik_whose',{ first:who }):i18t('jl_ik_whose_you');
  const MARK='\u0001';
  let html;
  if(!fit) html=esc(i18t('jl_ik_fit_none',{ who:who||i18t('jl_ik_who_you') }));
  else {
    const words=fit.shared.map(w=>i18t('ik_quote',{ t:w })).join(', ');
    const k=(fit.strong&&ikRoadShown(r).k==='routine')?'jl_ik_fit_routine':'jl_ik_fit_closest';
    const asks=who?i18t('jl_ik_asks',{ first:who }):i18t('jl_ik_asks_you');
    html=esc(i18t(k,{ name:MARK, whose, words, asks })).replace(MARK, `<b>${esc(fit.name)}</b>`);
  }
  const face=(typeof jamboFaceHtml==='function')?jamboFaceHtml('hello', 24, 'jl-say-face').replace('<img', '<img data-ink-exempt'):'';
  return insSecHtml(i18t('pd_tab_copilot'), '', `<div class="jl-say ik-fit" data-ik-fit="${esc(fit?fit.kind+':'+fit.id:'')}" title="${esc(i18t('jl_ik_fit_src'))}">${face}<div class="jl-bub">${html}</div></div>`, 'ik-fit-sec');
}
function ikTeamPanelOpts(r, o){
  const { acts, menu, first, mine, stream, stopped }=o;
  const from=mine?i18t('ik_eb_from_you'):i18t('ik_eb_from',{ name:(r.by&&r.by.name)||'' });
  const road=ikRoadShown(r);
  const rd=IK_ROADS[road.k]||IK_ROADS.standard;
  const val=r.answers&&r.answers.value!=null&&String(r.answers.value).trim()!==''?String(r.answers.value):'';
  const rows=[
    { k:'cp', label:i18t('ik_f_cp'), v:ikCpHtml(r) },
    val?{ k:'value', label:i18t('ik_f_value'), v:esc(val) }:null,
    { k:'stream', label:i18t('reg_chip_stream'), v:esc(stream) },
    { k:'road', label:i18t('ik_f_road'), v:esc(road.why?i18t('ik_road_line',{ road:rd.label, why:road.why }):rd.label) },
    { k:'with', label:i18t('ik_f_with'), v:ikWithRowHtml(r) },
    { k:'asked', label:i18t('ik_f_asked'), v:ikAskedHtml(r) } ];
  let body=insSecHtml(mine?i18t('ik_sec_need_you'):i18t('ik_sec_need',{ first }), '',
    r.need?`<blockquote class="ik-ask-q">${esc(i18t('ik_quote',{ t:r.need }))}</blockquote>`:`<p class="ins-note">${esc(i18t('ik_asked_nothing'))}</p>`, 'ik-need');
  body+=(typeof insRowsHtml==='function')?insRowsHtml(rows, 'ik-rows'):insKvHtml(rows);
  if(r.status==='declined') body+=insSecHtml(i18t('ik_sec_declined'), '', r.note?`<blockquote class="ins-q">${esc(r.note)}</blockquote>`:`<p class="ins-note">${esc(i18t('ik_no_reason'))}</p>`, 'ik-why');
  body+=ikFilesHtml(r, { cards:true });
  /* Jambo's line belongs to a request still to be drafted: it names the paper
     Start the draft will choose */
  if(!stopped&&r.status!=='drafted'&&acts.some(a=>a&&a.k==='draft')) body+=ikFitHtml(r);
  return {
    item:{ id:r.id },
    head:{ eyebrow:`<span class="ins-ref">${esc(r.id)}</span> · ${esc(i18t('ik_eb_kind'))} · ${esc(from)}${stream?' · '+esc(stream):''}`, title:r.title||'',
      pills:ikHeadPillsHtml(r), moreBesidePills:true, acts, menuHtml:menu, moreAria:i18t('reg_more_actions') },
    acts, body,
    onMenu:act=>{
      if(act==='pick') Promise.resolve(intakePick(r.id)).catch(err => globalThis.hatiQuiet?.('views/intake:onMenu (1)', err));
      else if(act==='promise') Promise.resolve(intakePromiseAsk(r.id)).catch(err => globalThis.hatiQuiet?.('views/intake:onMenu (2)', err));
      else if(act==='decline') Promise.resolve(intakeSetStatus(r.id,'declined')).catch(err => globalThis.hatiQuiet?.('views/intake:onMenu (3)', err));
      else if(act==='withdraw') Promise.resolve(intakeSetStatus(r.id,'withdrawn')).catch(err => globalThis.hatiQuiet?.('views/intake:onMenu (4)', err));
      else if(act==='track') Promise.resolve(intakeTrackCopy(r.id)).catch(err => globalThis.hatiQuiet?.('views/intake:onMenu (5)', err));
    },
  };
}
/* ---- WITH NOTHING CHOSEN, JAMBO SAYS THE PAGE (A1's shared panel, jlSay):
   counted from the list, no call; a chip is the page's own door ---- */
/* THE FIVE PARTS (owner, 15 Nov 2026, round 1): "choose a request" is never the whole panel — the page explains
   itself in three real steps (asked with up to IK_FILES_MAX files, the paper that fits read without AI, the draft
   started from the request), and Ask for a contract (openIntakeForm) is the one black button; with requests open,
   the unheld are the first thing to do. The new look only. */
function ikJlSayFive(openRows, asker, go){
  const n=openRows.length;
  const steps={ label:i18t('jov5_ik_how'), items:[{ b:i18t('jov5_ik_s1b'), s:i18t('jov5_ik_s1',{ n:IK_FILES_MAX }) },{ b:i18t('jov5_ik_s2b'), s:i18t('jov5_ik_s2') },{ b:i18t('jov5_ik_s3b'), s:i18t('jov5_ik_s3') }] };
  const ask={ say:i18t('jov5_ik_ask_say'), label:i18t('jov5_ik_ask'), run:()=>openIntakeForm() };
  if(asker) return { title:n?i18tn('jl_ik_say_asker',n,{ n }):i18t('jov5_ik_none_t'), sub:i18t('jov5_ik_asker_s'), steps, act:ask, src:i18t('jl_src_list') };
  const unheld=openRows.filter(r=>r._adv?!r.holder:!(r.assignee&&r.assignee.id)).length;
  const yours=openRows.filter(r=>!r._adv&&ikHeldByMe(r)).length;
  const over=intakePastDue(openRows.filter(r=>!r._adv));
  const glance=[{ n, l:i18t('jov5_ik_open') },{ n:yours, l:i18t('jov5_on_you'), warn:yours>0 },{ n:unheld, l:i18t('jov5_ik_unheld'), warn:unheld>0, run:unheld?()=>go('nobody'):null }];
  if(!n) return { title:i18t('jov5_ik_none_t'), sub:i18t('jov5_ik_none_s'), glance, steps, act:Object.assign({ say:i18t('jov5_ik_self') }, { label:ask.label, run:ask.run }), src:i18t('jl_src_list') };
  return { title:i18tn('jl_ik_say_open',n,{ n }), sub:over?i18tn('jl_ik_say_over',over,{ n:over }):(unheld?i18tn('jov5_ik_unheld_s',unheld,{ n:unheld }):i18t('jov5_ik_all_held')),
    glance, actFirst:true, act:unheld?{ say:i18tn('jov5_ik_unheld_s',unheld,{ n:unheld }), label:i18t('jov5_ik_show_unheld'), run:()=>go('nobody'), link:{ label:ask.label, run:ask.run } }:ask,
    steps, src:i18t('jl_src_list') };
}
function ikJlSay(openRows, asker, go){
  return () => {
    if(typeof newLookOn==='function'&&newLookOn()){ const five=ikJlSayFive(openRows, asker, go); return Object.assign({ lines:[esc(five.title)] }, five); }
    const n=openRows.length;
    const lines=[];
    if(asker){
      lines.push(esc(n?i18tn('jl_ik_say_asker',n,{ n }):i18t('jl_ik_say_none')));
      return { lines:[lines.join(' ')], chips:[{ label:i18t('jl_ik_chip_ask'), run:()=>openIntakeForm() }] };
    }
    if(!n) lines.push(esc(i18t('jl_ik_say_none')));
    else {
      lines.push(esc(i18tn('jl_ik_say_open',n,{ n })));
      const unheld=r=>r._adv?!r.holder:!(r.assignee&&r.assignee.id);
      const nobody=openRows.filter(unheld);
      if(nobody.length){
        const oldest=nobody.slice().sort((a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||'')))[0];
        lines.push(esc(i18tn('jl_ik_say_nobody',nobody.length,{ n:nobody.length, age:ikAgeWords(oldest) })));
      }
      const yours=openRows.filter(r=>!r._adv&&ikHeldByMe(r)).length;
      if(yours) lines.push(esc(i18tn('jl_ik_say_yours',yours,{ n:yours })));
      const over=intakePastDue(openRows.filter(r=>!r._adv));
      if(over) lines.push(`<span class="late">${esc(i18tn('jl_ik_say_over',over,{ n:over }))}</span>`);
    }
    const chips=[];
    if(openRows.some(r=>r._adv?!r.holder:!(r.assignee&&r.assignee.id))) chips.push({ label:i18t('jl_ik_chip_nobody'), run:()=>go('nobody') });
    chips.push({ label:i18t('jl_ik_chip_ask'), run:()=>openIntakeForm() });
    return { lines:[lines.join(' ')], chips };
  };
}
function ikPanelOpts(r, asker){
  const first=String((r.by&&r.by.name)||'').trim().split(/\s+/)[0]||'';
  const mine=ikIsMine(r);
  const st=ikStatusSay(r, asker);
  const stream=(r.folder&&window.FOLDERS&&FOLDERS[r.folder])?FOLDERS[r.folder].name:'';
  const withV=IK_STOPPED.includes(r.status)
    ? esc((r.assignee&&r.assignee.name)||'')
    : (r.assignee&&r.assignee.id)?esc(r.assignee.name||'')+(r.lane?` <span class="ins-quiet">${esc(i18t('ik_with_sent_by',{lane:r.lane}))}</span>`:''):`<span class="ins-nobody">${esc(i18t('ik_with_nobody'))}</span>`;
  const stopped=IK_STOPPED.includes(r.status);
  /* the asker's panel, as it was (round 20 drew the team's) */
  const facts=[ { k:'with', label:i18t('ik_f_with'), v:withV },
    { k:'promised', label:i18t('ik_f_promised'), v:r.promisedAt?esc(ikDay(String(r.promisedAt).slice(0,10),{long:true})):'' },
    { k:'cp', label:i18t('ik_f_cp'), v:esc(r.counterparty||'') },
    { k:'stream', label:i18t('ins_f_stream'), v:esc(stream) } ];
  const { acts, menu }=ikActs(r, asker);
  /* THE TEAM'S PANEL, AS DRAWN (round 20, owner picked "The SAP way"; built
     whole on the owner's yes of 18 Oct 2026): the head (reference · kind ·
     who asked · stream, the title, How it is handled and With as two pills,
     the three verbs), what they asked for in their own words, the facts as
     rows, the attachments, and Jambo naming the paper that fits — read from
     the request and our paper, no call. */
  if(!asker) return ikTeamPanelOpts(r, { acts, menu, first, mine, stream, stopped });
  let body=insKvHtml(facts);
  body+=insSecHtml((asker||mine)?i18t('ik_sec_need_you'):i18t('ik_sec_need',{first}), '', `<p class="ins-p" style="white-space:pre-wrap">${esc(r.need||'')}</p>`, 'ik-need');
  body+=ikFilesHtml(r);
  if(r.status==='declined') body+=insSecHtml(i18t('ik_sec_declined'), '', r.note?`<blockquote class="ins-q">${esc(r.note)}</blockquote>`:`<p class="ins-note">${esc(i18t('ik_no_reason'))}</p>`, 'ik-why');
  if(asker && !stopped){
    const holder=String((r.assignee&&r.assignee.name)||'').trim(), hf=holder.split(/\s+/)[0]||holder;
    const p=intakePromise(r);
    const day=r.promisedAt?ikDay(String(r.promisedAt).slice(0,10),{weekday:true}):'';
    /* WHOLE SENTENCES, one per case — a sentence glued from halves does not
       survive translation. */
    const lead=!holder ? i18t('ik_next_nobody')
      : !day ? i18t('ik_next_held',{first:hf})
      : (p&&p.k==='over') ? i18t('ik_next_over',{first:hf,day})
      : i18t('ik_next_promised',{first:hf,day});
    body+=insSecHtml(i18t('ik_sec_next'), '', `<p class="ins-p">${esc(lead)}${ikMails()?' '+esc(i18t('ik_next_mail')):''}</p>`, 'ik-next');
  }
  if(asker) body+=ikHistoryHtml(r, asker);
  const eyebrow=`<span class="ins-ref">${esc(r.id)}</span>${stream?' · '+esc(stream):''}`;
  const sub=(asker||mine)?esc(i18t('ik_sub_you',{date:ikDay(r.createdAt)})):esc(i18t('ik_sub_by',{name:(r.by&&r.by.name)||'',date:ikDay(r.createdAt)}));
  return {
    item:{ id:r.id },
    head:{ eyebrow, title:r.title||'', sub, tone:st.tone, status:st.html, acts, menuHtml:menu, moreAria:i18t('reg_more_actions') },
    acts, body,
    onMenu:act=>{
      if(act==='pick') Promise.resolve(intakePick(r.id)).catch(err => globalThis.hatiQuiet?.('views/intake:onMenu (6)', err));
      else if(act==='promise') Promise.resolve(intakePromiseAsk(r.id)).catch(err => globalThis.hatiQuiet?.('views/intake:onMenu (7)', err));
      else if(act==='decline') Promise.resolve(intakeSetStatus(r.id,'declined')).catch(err => globalThis.hatiQuiet?.('views/intake:onMenu (8)', err));
      else if(act==='withdraw') Promise.resolve(intakeSetStatus(r.id,'withdrawn')).catch(err => globalThis.hatiQuiet?.('views/intake:onMenu (9)', err));
      else if(act==='track') Promise.resolve(intakeTrackCopy(r.id)).catch(err => globalThis.hatiQuiet?.('views/intake:onMenu (10)', err));
    },
  };
}
/* HOW AN ADVICE REQUEST IS HANDLED (round 20 as drawn: "Standard" in the
   column): a lawyer reads the question, every time — the standard road; its
   status is said in the panel's pill, not here */
function ikAdvRoadHtml(){
  return `<span class="ik-road is-standard" title="${esc(i18t('ik_why_advice'))}">${esc((IK_ROADS.standard||{}).label||'')}</span>`;
}
/* AN ADVICE REQUEST'S PANEL, in the contract request's shape: the drawing's
   head, the advice record's own facts, what they asked, and the two doors the
   advice desk already has — its detail (openAdviceModal, where every act on
   it lives) and its board. Nothing here writes. */
function ikAdvicePanelOpts(r){
  const a=r.raw||{};
  const st=(window.adviceStage?adviceStage(r.status):null)||{ label:r.status };
  const q=a.quote||{};
  const fee=q.rate&&typeof fmtMoneyShort==='function'?`${fmtMoneyShort(moneyTimes(q.rate,q.hoursMin))}–${fmtMoneyShort(moneyTimes(q.rate,q.hoursMax))}`:'';
  const left=(window.adviceDaysLeft&&r.eta)?adviceDaysLeft(r.eta):null;
  const done=IK_ADV_DONE.includes(r.status);
  const tone=done?'green':left!=null&&left<0?'ruby':left!=null&&left<=1?'amber':'steel';
  /* ROUND 20'S SHAPE, the request's own (lane A3's second pass): the
     eyebrow, the title, one row of pills (where it stands, then who holds
     it), the doors, what they asked for in their own words quoted, then the
     facts as rows — read off the advice record, nothing new */
  const holder=String(a.assignee||'').trim();
  /* the pills as the request's (round 20): how it is handled, then who holds
     it; where the advice desk has it is a fact row of its own */
  const pills=ikAdvRoadHtml()
    +(done?'':holder?`<span class="ik-with-chip">${esc(i18t('ik_pill_with',{ who:holder }))}</span>`:`<span class="ik-with-chip is-nobody">${esc(i18t('ik_g_nobody'))}</span>`);
  const first=ikFirst(r.by.name);
  const asked=esc(ikDay(r.createdAt,{ weekday:true }))+(done?'':` · <span class="${left!=null&&left<0?'ins-late':''}">${esc(i18t('ik_promised_by',{ by:r.eta?ikDay(r.eta,{ weekday:true }):'—' }))}</span>`);
  const rows=[
    { k:'stands', label:i18t('ik_f_stands'), v:`<span class="reg-stg ins-pill is-${esc(tone)}"><i aria-hidden="true"></i>${esc(st.label||r.status)}</span>` },
    { k:'cp', label:i18t('ik_f_customer'), v:esc(r.by.name||'') },
    r.company?{ k:'company', label:i18t('ik_f_company'), v:esc(r.company) }:null,
    a.contractName?{ k:'contract', label:i18t('ik_f_contract'), v:esc(a.contractName) }:null,
    fee?{ k:'fee', label:i18t('ik_f_fee'), v:esc(fee) }:null,
    { k:'road', label:i18t('ik_f_road'), v:esc(i18t('ik_road_line',{ road:(IK_ROADS.standard||{}).label||'', why:i18t('ik_why_advice') })) },
    { k:'with', label:i18t('ik_f_with'), v:holder?esc(holder):`<span class="ins-nobody">${esc(i18t('ik_with_nobody'))}</span>` },
    { k:'asked', label:i18t('ik_f_asked'), v:asked } ];
  let body=insSecHtml(first?i18t('ik_sec_need',{ first }):i18t('ik_sec_they_asked'), '',
    r.need?`<blockquote class="ik-ask-q">${esc(i18t('ik_quote',{ t:r.need }))}</blockquote>`:`<p class="ins-note">${esc(i18t('ik_asked_nothing'))}</p>`, 'ik-need');
  body+=(typeof insRowsHtml==='function')?insRowsHtml(rows, 'ik-rows'):insKvHtml(rows);
  const acts=[
    { k:'open', kind:'accent', label:i18t('ik_act_open_advice'), run:()=>{ if(window.openAdviceModal) openAdviceModal(r.id); } },
    { k:'board', label:i18t('ik_act_advice_board'), run:()=>setView('advice') } ];
  return { item:{ id:'adv:'+r.id },
    head:{ eyebrow:`<span class="ins-ref">${esc(r.id)}</span> · ${esc(i18t('ik_kind_advice'))} · ${esc(i18t('ik_eb_from',{ name:r.by.name||'' }))}${r.company?' · '+esc(r.company):''}`, title:r.title,
      pills, moreBesidePills:true, acts },
    acts, body };
}
/* ════ THE LIST HEAD, THE LEGORA WAY (the owner's pick, 21 Oct 2026, Part 8;
   js/views/listhead.js) ════════════════════════════════════════════════════
   Under the page's own head (its name, "N open", Ask for a contract): the
   box to search the requests or ask Jambo in, the views as tabs, then a chip
   row — Stream and With appear only once ADDED ("+ Filter"), as "Stream
   Sales ×", "With Nobody yet ×" — with Columns at its right end. It REVERSES
   round 20's band, where the find box and the two boxes stood labelled
   beside the tabs. The page keeps every reading and every kept value: the
   view, the two filters and the words are ikFilters' own keys (ikPlace keeps
   them across a refresh); each press ends in this page's writer and its own
   repaint. A question typed in the box goes to Jambo's panel beside the list
   (jlAsk, the panel's own door), never into the list. The asker, who sees
   only their own, has the box, the tabs and Columns. */
const IK_SEAT = 'intake';
/* THE COLUMNS A READER MAY HIDE OR ORDER (Columns, round 19's one builder):
   round 20's, at round 20's widths; Ref and Request always stand first */
function ikColDefs(asker){
  return asker
    ? [{ k:'with', label:i18t('ik_f_with'), w:170 }, { k:'promised', label:i18t('ik_f_promised'), w:130 }]
    : [{ k:'kind', label:i18t('ik_col_kind'), w:104 }, { k:'road', label:i18t('ik_f_road'), w:140 }, { k:'with', label:i18t('ik_f_with'), w:148 },
      { k:'promised', label:i18t('ik_f_promised'), w:136 }, { k:'files', label:i18t('ik_col_files'), w:56 }, { k:'asked', label:i18t('ik_col_asked'), w:66 }];
}
function ikRepaint(){ if(typeof keepScroll==='function') keepScroll(()=>renderIntake()); else renderIntake(); }
const ikPlaceKeep = () => { if(typeof window!=='undefined'&&typeof window.placeSave==='function') try{ placeSave(); }catch(_){ globalThis.hatiQuiet?.('views/intake:ikPlaceKeep', _);} };
/* the head's box keeps the reader's caret across a repaint of the whole page
   (the list landing, the advice book landing, the ten-minute sweep) */
function ikBoxKeep(){
  if(typeof document==='undefined') return ()=>{};
  const sel=`[data-lh-seat="${IK_SEAT}"] input[data-lh-q]`;
  const a=document.activeElement;
  if(!(a&&a.matches&&a.matches(sel))) return ()=>{};
  const s=a.selectionStart, e=a.selectionEnd;
  return ()=>{ const b=document.querySelector(sel); if(!b||b===a) return;
    try{ b.focus({ preventScroll:true }); b.setSelectionRange(s,e); }catch(_){ globalThis.hatiQuiet?.('views/intake:ikBoxKeep', _);} };
}
function ikLhRegister(asker){
  if(typeof LC_PAGES==='object'&&LC_PAGES)
    LC_PAGES[IK_SEAT]={ cols:()=>ikColDefs(asker).map(c=>({ k:c.k, label:c.label })), repaint:()=>ikRepaint(), hide:['asked'] };
  if(typeof lhRegister!=='function') return null;
  /* a choice's number: the rows it would leave, the view, the other filter
     and the words held */
  const count=patch=>{ const g=Object.assign({}, ikFilters(), patch); return ikBase(g, asker).filter(r=>ikPassView(r,g.view,asker)).length; };
  return lhRegister(IK_SEAT, {
    noun:'requests',
    total:()=>(asker?intakeMine():((_intake&&_intake.list)||[]).concat(ikAdviceRows())).length,
    q:()=>ikFilters().q||'',
    setQuery:w=>{ ikFilters().q=String(w==null?'':w); ikPaintRows(); },
    boxId:'ik-q', boxAttrs:{ 'data-ik-q':true },
    tabAttr:'data-ik-view', tabsLabel:i18t('rq_kinds_label'),
    tabs:()=>ikTabViews(asker),
    tabNow:()=>ikFilters().view,
    /* the asker's Advice tab is the advice desk's own page */
    tab:k=>{ if(asker&&k==='advice'){ if(typeof setView==='function') setView('advice'); return; }
      ikFilters().view=String(k); ikRepaint(); ikPlaceKeep(); },
    filters:()=>{
      if(asker) return [];
      const f=ikFilters();
      const folders=(typeof visibleFolders==='function')?visibleFolders():Object.values(window.FOLDERS||{});
      return [
        { k:'folder', label:i18t('reg_chip_stream'), cur:f.folder, def:IK_DEF.folder,
          opts:folders.map(x=>[x.id, x.name, count({ folder:x.id })]) },
        { k:'who', label:i18t('ik_f_with'), cur:f.who, def:IK_DEF.who,
          opts:[['me',i18t('ik_with_you')],['nobody',i18t('ik_c_who_nobody')],['other',i18t('ik_c_who_colleague')]].map(o=>[o[0], o[1], count({ who:o[0] })]) },
      ];
    },
    apply:patch=>{ const f=ikFilters();
      Object.keys(patch||{}).forEach(k=>{ if(IK_CHIPS.includes(k)) f[k]=String(patch[k]); });
      ikRepaint(); ikPlaceKeep(); },
  });
}
/* THE LIST BEHIND THE TABS — ONE READING for every tab's number and the list
   under it (the number on a door matches the list behind it): the boxes,
   then the find box's words. The view is applied by the caller. */
function ikHit(r, q){
  const w=String(q||'').trim().toLowerCase();
  return !w||[r.id,r.title,r.need,r.counterparty,r.company,r.by&&r.by.name].some(x=>String(x||'').toLowerCase().includes(w));
}
function ikBase(f, asker){
  const all=asker?intakeMine():((_intake&&_intake.list)||[]);
  const base=asker?all:all.concat(ikAdviceRows()).filter(r=>ikPassChips(r,f));
  return base.filter(r=>ikHit(r,f.q));
}
/* ---- REQUESTS, AS DRAWN (the new look, round 6) ----
   "Requests · 3 open · 1 needs an editor"; the box and the tabs Open · Mine · Drafted · Advice; one table — the
   request and the asker's own words, where it stands (the paper that fits, read without AI; what it became),
   who asked and when, its lane, and its one press (Start the draft — the one form —, or Open); the foot "Advice is
   a request too". The panel reads the chosen request: what the ask says, the paper that fits, the doors. */
let _ikn = 'open';
function ikFirstLast(name){ const p = String(name || '').trim().split(/\s+/).filter(Boolean); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : (p[0] || ''); }
function iknRows(){
  const all = ((_intake && _intake.list) || []).concat(ikAdviceRows());
  const me = (typeof currentUser === 'function') ? currentUser() : null;
  const q = String(ikFilters().q || '').trim().toLowerCase();
  const on = r => _ikn === 'open' ? (!r._adv && IK_LIVE.includes(r.status) && !r.contractId) : _ikn === 'mine' ? (!r._adv && me && ((r.assignee && r.assignee.id === me.id) || (r.by && r.by.id === me.id)))
    : _ikn === 'drafted' ? (!r._adv && !!r.contractId) : _ikn === 'advice' ? !!r._adv : true;
  /* P-32, as drawn: "+ Asked by" narrows the tab to one asker (_iknBy); the order stays as it was (the owner, 17 Nov 2026: "the oldest-first order stays gone";
     the drawing lists its sample rows, it sets no sort) */
  const by = r => !_iknBy || iknByKey(r) === _iknBy;
  const list = all.filter(r => ikHit(r, q) && on(r) && by(r));
  return { all, list, tabAll: all.filter(r => on(r)), n: k => { const keep = _ikn; _ikn = k; const x = all.filter(r => on(r)).length; _ikn = keep; return x; } };
}
/* A REQUEST THAT LEFT THE TAB SAYS WHERE IT WENT (brief 2 Dec 2026, bug 22: "a request that moves from Open to Drafted
   seems to vanish … show a small note (Moved to Drafted – view)"): the owner asked for this line. Set when a draft is
   made from a request (intakeClaimDraft), said under the tabs while the reader stands on a tab it is no longer on, and
   gone once they press View or another tab, or after ten minutes */
let _iknMoved = null;
const IKN_MOVED_MS = 10 * 60 * 1000;
function iknMovedSet(id, to){ _iknMoved = id ? { id:String(id), to, at:Date.now() } : null; }
function iknMovedHtml(){
  const m = _iknMoved; if (!m || Date.now() - m.at > IKN_MOVED_MS || _ikn === m.to || _ikn === 'all') return '';
  const r = ((_intake && _intake.list) || []).find(x => x && x.id === m.id); if (!r) return '';
  return `<p class="ikn-moved" role="status">${esc(i18t('ikn_moved', { title: r.title || r.id, to: i18t('ikn_tab_' + m.to) }))} <button type="button" class="ui-link" data-ikn-tab="${esc(m.to)}" data-ikn-moved-go>${esc(i18t('ikn_moved_go'))}</button></p>`;
}
/* "+ ASKED BY" (P-32): the asker one request names — a person's id, else their name as written (advice has no id) */
let _iknBy = '';
function iknByKey(r){ const b = (r && r.by) || {}; return b.id != null && b.id !== '' ? 'id:' + b.id : 'n:' + String(b.name || '').trim().toLowerCase(); }
function iknStands(r){
  if (r._adv) return { t: i18t('ikn_advice', { s: String(r.status || '') }) };
  if (r.contractId){ const c = typeof getContract === 'function' ? getContract(r.contractId) : null;
    let m = null; try { m = c && typeof contractStatusMeta === 'function' ? contractStatusMeta(c) : null; } catch (_){ globalThis.hatiQuiet?.('views/intake:iknStands', _); m = null; }
    return { t: c ? i18t('ikn_became', { name: c.name || '', ref: typeof contractRef === 'function' ? contractRef(c) : c.id, stage: String((m && m.label) || c.status || '').toLowerCase() }) : i18t('ikn_drafted') }; }
  const fit = ikFitOf(r);
  return { t: fit && fit.strong ? i18t('ikn_fits', { name: fit.name }) : i18t('ikn_open'), sub: r.assignee ? '' : i18t('ikn_needs_editor'), fit };
}
/* AGE COLOUR (owner's pick by name, 9 Nov 2026; the colour round): an open request asked today or yesterday reads in green,
   one waiting a week or more in amber, so a stuck ask stands out; a request already drafted keeps the grey */
const IKN_OLD_DAYS = 7;
function iknAgeTone(r){
  if (r.contractId || r._adv) return '';
  const t = Date.parse(String((r && r.createdAt) || '')); if (!isFinite(t)) return '';
  const days = Math.max(0, Math.floor((Date.now() - t) / 86400000));
  return days <= 1 ? ' is-fresh' : days >= IKN_OLD_DAYS ? ' is-old' : '';
}
/* THE SAP WAY, WITH COLOUR (owner's pick by name, 14 Nov 2026: "improve the design of the request page with a bit of
   color"): colour only says a fact. A SAP mark leads each row (the house's one map, LIST_SAP_MARK: your move an amber !,
   with someone a steel i, drafted a green tick); the stream is its soft chip, in the tone the Contracts list gives it
   (listStreamTone); where it stands is a coloured word with the paper that fits under it; only the chosen row's
   Start the draft is filled — the rest are grey pills. */
function iknStateOf(r){
  if (r.contractId) return { mk: 'done', tone: 'green' };
  if (r._adv) return { mk: 'them', tone: 'steel' };
  return r.assignee ? { mk: 'them', tone: 'steel' } : { mk: 'you', tone: 'amber' };
}
/* REQUESTS, THE LEGORA + STRIPE WAY (P-32, owner's pick 20 Nov 2026: "L+S and park it"): one calm table — the Request
   (its title; an advice request's title is the person's QUESTION; the other side; the asker's own words on one line) ·
   Status (a soft badge) · Steps (asked → taken → drafted → sent; advice: submitted → scoping → in progress → delivered) ·
   Asked by · Paper that fits (Became <contract> on Drafted; About <contract> on Advice) · Waiting (red past a week).
   NO BUTTONS ON THE ROWS: Take it, Start the draft, Put it down, Open the contract, Open the request live in the panel.
   The Stream column ("—" on every row) and the row's mark are gone. */
function iknDays(r){ const t = Date.parse(String((r && r.createdAt) || '')); return isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 86400000)) : null; }
function iknIsMe(p){ const me = typeof currentUser === 'function' ? currentUser() : null; return !!(me && p && p.id != null && String(p.id) === String(me.id)); }
/* the asker is me: by id, or (an advice request, which carries no id) by the e-mail it was sent from */
function iknByMe(r){
  const me = typeof currentUser === 'function' ? currentUser() : null; if (!me || !r || !r.by) return false;
  if (r.by.id != null && String(r.by.id) === String(me.id)) return true;
  const em = String((r.by && r.by.email) || (r.raw && r.raw.email) || '').toLowerCase();
  return !!(em && me.email && em === String(me.email).toLowerCase());
}
/* a day as a person says it: "today", else "11 Nov" in the reader's language */
function iknDay(iso){
  const t = Date.parse(String(iso || '')); if (!isFinite(t)) return '';
  const d = new Date(t), n = new Date();
  if (d.toDateString() === n.toDateString()) return i18t('home_today');
  try { return d.toLocaleDateString(typeof langLocale === 'function' ? langLocale() : 'en-GB', { day: 'numeric', month: 'short' }); } catch (_){ globalThis.hatiQuiet?.('views/intake:iknDay', _); return String(iso).slice(0, 10); }
}
function iknIni(name){ const p = String(name || '').trim().split(/\s+/).filter(Boolean); return (((p[0] || '')[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
/* AN ADVICE REQUEST'S CONTRACT (P-32: "About <contract>"): the agreement the asker named, read off the book by its name —
   only where exactly one agreement the reader may see carries that name; else the name as they wrote it, never a guess */
function iknAdvAbout(r){
  if (!r || !r._adv) return null;
  const n = String((r.raw && r.raw.contractName) || '').trim().toLowerCase(); if (!n) return null;
  const cs = (typeof window !== 'undefined' && window.state && Array.isArray(state.contracts)) ? state.contracts : [];
  const hit = cs.filter(c => c && String(c.name || '').trim().toLowerCase() === n);
  return hit.length === 1 ? hit[0] : null;
}
/* AN ADVICE REQUEST'S TITLE IS THE PERSON'S QUESTION (P-32), never the service's name: the first sentence they wrote */
function iknAdvQuestion(r){
  const w = String((r && r.need) || '').trim(); if (!w) return String((r && r.title) || '');
  const m = w.match(/^[\s\S]*?[?.!](?=\s|$)/); return (m ? m[0] : w).trim();
}
function iknTitleOf(r){ return r && r._adv ? iknAdvQuestion(r) : String((r && r.title) || ''); }
/* the asker's own words under the title, on one line; never the title said twice */
function iknWordsOf(r){ const w = String((r && r.need) || '').trim(); return w && w !== iknTitleOf(r) ? w : ''; }
/* the other side: the request's own counterparty, or the advice's agreement's */
function iknSideOf(r){ if (r && r._adv){ const a = iknAdvAbout(r); return a ? String(a.counterparty || '') : ''; } return String((r && r.counterparty) || '').trim(); }
function iknBadgeOf(r){
  if (r._adv) return { tone: 'violet', w: i18t('ikn_st_advice', { s: String(r.status || '') }) };
  /* WHERE THE CHECK STANDS, ON THE BADGE TOO (brief 2 Dec 2026, bug 11: "After Send to requester, the status label still
     says Drafted while the timeline says Sent"): one reading of the check (r.check) for the badge and the timeline */
  if (r.contractId && r.check && r.check.state){
    const who = (typeof ikFirst === 'function' ? ikFirst(r.by && r.by.name) : '') || i18t('ikn_back_them');
    if (r.check.state === 'sent') return { tone: 'amber', w: iknByMe(r) ? i18t('ikn_st_check_you') : i18t('ikn_st_check_with', { first: who }) };
    if (r.check.state === 'change') return { tone: 'ruby', w: i18t('ikn_st_check_change', { first: who }) };
    if (r.check.state === 'ok') return { tone: 'green', w: i18t('ikn_st_check_ok', { first: who }), tick: true };
  }
  if (r.contractId) return { tone: 'green', w: i18t('ikn_tab_drafted'), tick: true };
  if (r.assignee && r.assignee.id) return { tone: 'steel', w: iknIsMe(r.assignee) ? i18t('ikn_st_with_you') : i18t('ikn_s_with', { name: String(r.assignee.name || '').split(/\s+/)[0] }) };
  const d = iknDays(r);
  if (d != null && d >= IKN_OLD_DAYS) return { tone: 'ruby', w: i18tn('ikn_st_noone', d, { n: d }) };
  return { tone: 'amber', w: i18t('ikn_s_needs') };
}
/* the soft badge: a dot in its colour, or a drawn tick on Drafted */
function iknBadgeHtml(r){
  const bd = iknBadgeOf(r);
  const lead = bd.tick ? `<span class="ikn-tick" aria-hidden="true">${typeof icon === 'function' ? icon('check2', 'w-3 h-3') : ''}</span>` : '<i></i>';
  return `<span class="apn-st ikn-st is-${bd.tone}">${lead}${esc(bd.w)}</span>`;
}
function iknAdvAt(r){ const st = String(r.status || '').toLowerCase(); return /deliver|done|closed/.test(st) ? 4 : /progress|work/.test(st) ? 2 : /scop|review/.test(st) ? 1 : 0; }
function iknStepsOf(r){
  const W = r._adv ? ['ikn_sp_submitted', 'ikn_sp_scoping', 'ikn_sp_progress', 'ikn_sp_delivered'] : ['ikn_sp_asked', 'ikn_sp_taken', 'ikn_sp_drafted', 'ikn_sp_sent'];
  let at = 0, tone = iknBadgeOf(r).tone;
  if (r._adv) at = iknAdvAt(r);
  else if (r.contractId){ const c = typeof getContract === 'function' ? getContract(r.contractId) : null;
    /* SENT IS SENT, TO WHOEVER IT WENT (user testing, 2 Dec 2026: "the request's Sent step stays unticked after sending"):
       the draft sent to the requester to check (r.check, the timeline's own reading) or the contract out to the other
       side — the timeline said Sent while the steps waited for the second alone */
    const toAsker = !!(r.check && r.check.state);
    at = toAsker || (c && c.status && c.status !== 'Draft') ? 4 : 3; }
  else at = r.assignee && r.assignee.id ? 2 : 1;
  return W.map((k, i) => ({ w: i18t(k), k: i < at ? 'done' : i === at ? 'on:' + tone : 'next' }));
}
/* the small strip on the row; BIG in the panel (P-32): the steps drawn larger, each word under its dot, the one in play
   ringed in its colour and its word in ink, on one grey line */
function iknStepsHtml(r, big){
  const S = iknStepsOf(r);
  const dot = x => { const on = x.k.indexOf('on:') === 0; return `<i class="apn-sd${x.k === 'done' ? ' is-done' : on ? ' is-on is-' + esc(x.k.slice(3)) : ''}" title="${esc(x.w)}"></i>`; };
  if (!big) return `<span class="apn-steps">${S.map((x, i) => dot(x) + (i < S.length - 1 ? `<b class="apn-sl${x.k === 'done' ? ' is-done' : ''}"></b>` : '')).join('')}</span>`;
  return `<div class="ikn-jr" style="grid-template-columns:repeat(${S.length},minmax(0,1fr))">${S.map(x => { const on = x.k.indexOf('on:') === 0;
    return `<div class="ikn-jr-s${on ? ' is-on' : ''}">${dot(x)}<span>${esc(x.w)}</span></div>`; }).join('')}</div>`;
}
/* the paper: the contract it became, or the advice's agreement, as "<name> · <ref>"; else the standard that fits */
function iknPaperOf(r){
  const ref = c => typeof contractRef === 'function' ? contractRef(c) : c.id;
  const c = r.contractId && typeof getContract === 'function' ? getContract(r.contractId) : null;
  if (r.contractId) return c ? { w: [c.name || '', ref(c)].filter(Boolean).join(' · '), id: c.id } : { w: i18t('ikn_drafted') };
  if (r._adv){ const a = iknAdvAbout(r); const n = String((r.raw && r.raw.contractName) || '').trim();
    return a ? { w: [a.name || '', ref(a)].filter(Boolean).join(' · '), id: a.id } : n ? { w: n } : null; }
  const fit = ikFitOf(r); return fit && fit.strong ? { w: fit.name } : null;
}
function iknRowHtml(r, may, keys){
  void may;
  const sel = String(r.id) === String(_iknSel);
  const title = iknTitleOf(r), words = iknWordsOf(r), side = iknSideOf(r);
  const name = `<div class="ikn-t">${esc(title)}</div>${side ? `<div class="ikn-sub">${esc(side)}</div>` : ''}${words ? `<div class="ikn-ql"><i>“${esc(words)}”</i></div>` : ''}`;
  const mine = iknByMe(r);
  const byName = r.by && r.by.name ? (mine ? i18t('ap_wl_you') : String(r.by.name).split(/\s+/)[0]) : '';
  const d = iknDays(r), late = d != null && d >= IKN_OLD_DAYS && !r.contractId && !r._adv;
  const pp = iknPaperOf(r);
  const cell = {
    stands: () => `<td>${iknBadgeHtml(r)}</td>`,
    steps: () => `<td>${iknStepsHtml(r)}</td>`,
    by: () => `<td>${byName ? `<span class="apn-who ikn-who"><b class="ikn-ini${mine ? ' is-me' : ''}" aria-hidden="true">${esc(iknIni(r.by.name))}</b><span>${esc(byName)}</span></span>` : '<span class="apn-none-c">—</span>'}</td>`,
    paper: () => `<td class="ikn-pp">${pp ? esc(pp.w) : '<span class="apn-none-c">—</span>'}</td>`,
    wait: () => `<td class="ikn-wait">${d == null ? '—' : late ? `<span class="late">${esc(i18tn('ap_pg_days', d, { n: d }))}</span>` : esc(d === 0 ? i18t('home_today') : i18tn('ap_pg_days', d, { n: d }))}</td>`,
  };
  return `<tr data-ikn-row="${esc(r.id)}" class="${sel ? 'is-sel' : ''}${r.contractId ? ' is-done' : ''}" tabindex="-1"><td>${name}</td>
    ${(keys || IKN_KEYS).map(k => cell[k] ? cell[k]() : '<td></td>').join('')}</tr>`;
}
/* THE COLUMNS UNDER THE ONE COLUMN RULE (listCols): Status · Steps · Asked by · Paper that fits (Became on Drafted,
   About on Advice) · Waiting, right-aligned; Steps steps aside first where the room is short, then the paper */
const IKN_KEYS = ['stands', 'steps', 'by', 'paper', 'wait'];
function iknCols(){
  const W = { stands: 150, steps: 92, by: 110, paper: 180, wait: 58 }, R = { steps: 1, paper: 2 };
  const T = { name: 'ikn_c_req', stands: 'apn_col_status', steps: 'apn_col_steps', by: 'ikn_c_by',
    paper: _ikn === 'drafted' ? 'ikn_c_became' : _ikn === 'advice' ? 'ikn_c_about' : 'ikn_c_paper', wait: 'ngn_c_waiting' };
  const DEFS = [{ k: 'name' }, ...IKN_KEYS.map(k => ({ k, w: W[k], rank: R[k] }))];
  const FIT = typeof listCols === 'function' ? listCols(IK_SEAT, DEFS, () => ikRepaint()) : { cols: DEFS };
  const cols = FIT.cols;
  return { keys: cols.slice(1).map(c => c.k), n: cols.length,
    colg: `<colgroup>${cols.map(c => typeof listColTag === 'function' ? listColTag(c, true) : `<col${c.w ? ` style="width:${Math.round(c.w)}px"` : ''}>`).join('')}</colgroup>`,
    th: `<thead><tr>${cols.map(c => T[c.k] ? `<th${c.k === 'wait' ? ' class="ikn-wait-h"' : ''}>${esc(i18t(T[c.k]))}${typeof listGripHtml === 'function' ? listGripHtml(IK_SEAT, c.k) : ''}</th>` : '<th></th>').join('')}</tr></thead>` };
}
let _iknSel = null;
/* a door choosing Requests' tab before the page is drawn (the Advice board's old doors land on the Advice tab, #762) */
function iknTabSet(k){ if (['open', 'mine', 'drafted', 'advice'].includes(k)){ _ikn = k; _iknSel = null; } }
/* the askers on the tab, for "+ Asked by" (only askers with a request on it: a choice with no results is not listed) */
function iknAskers(rows){
  const seen = new Map();
  (rows || []).forEach(r => { const k = iknByKey(r); if (!seen.has(k) && r.by && String(r.by.name || '').trim()) seen.set(k, iknByMe(r) ? i18t('ap_wl_you') : String(r.by.name).trim()); });
  return [...seen.entries()].map(([k, name]) => ({ k, name })).sort((a, b) => a.name.localeCompare(b.name));
}
function iknByChipHtml(askers){
  const E = esc;
  if (_iknBy){ const a = askers.find(x => x.k === _iknBy);
    return `<button type="button" class="ikn-by is-set" data-ikn-by-clear title="${E(i18t('ikn_by_clear'))}">${E(i18t('ikn_by_is', { who: a ? a.name : '' }))}<span aria-hidden="true">×</span></button>`; }
  if (!askers.length) return '';
  return `<label class="ikn-by"><span>+ ${E(i18t('ikn_add_by'))}</span><select class="reg-chip-sel" data-ikn-by aria-label="${E(i18t('ikn_add_by'))}"><option value="" selected disabled hidden></option>${askers.map(a => `<option value="${E(a.k)}">${E(a.name)}</option>`).join('')}</select></label>`;
}
/* REQUESTS' TABS ALL DRAW THE ONE TABLE (read 10 Nov 2026: Open · Mine · Drafted · Advice only pick which requests),
   so a tab press and a typed letter redraw only the rows (listRowsSwapHtml); a tab that comes or goes (a tab at 0
   steps out) draws the whole page, with the caret put back. */
let _iknPanelSel;
function iknRender(host, o){
  const may = (typeof canEdit === 'function' && canEdit());
  let R = iknRows();
  /* an asker no longer on this tab lets go of the chip */
  if (_iknBy && !R.tabAll.some(r => iknByKey(r) === _iknBy)){ _iknBy = ''; R = iknRows(); }
  const open = R.n('open');
  /* a refresh's chosen request comes back once the list has come (ikPlacePut) */
  if (_iknBack && _intake.loaded){ if (R.list.some(r => String(r.id) === _iknBack)) _iknSel = _iknBack; _iknBack = null; }
  if (!_iknSel || !R.list.some(r => String(r.id) === String(_iknSel))) _iknSel = R.list[0] ? R.list[0].id : null;
  const tabs = [['open', i18t('ik_v_open'), open], ['mine', i18t('ik_v_mine'), R.n('mine')], ['drafted', i18t('ikn_tab_drafted'), R.n('drafted')], ['advice', i18t('rq_kind_advice'), R.n('advice')]];
  const C = iknCols();
  /* P-32, AS DRAWN: the title and Ask for a contract (black); ONE ask box (Jambo's mark; letters narrow the list, a
     question that narrows it to nothing goes to Jambo on Enter); the tabs as chips with their counts, Open with its amber
     dot, then "+ Asked by"; one calm table; no foot under it (the chips carry the count) */
  const PAGE = `<div class="view-enter sap-page ap-page is-ins apn-page cun-page ikn-page" data-ins-page="intake" data-ins="1">
    <div class="ap-body is-ins"><section class="ap-card apn-card">
      <div class="cun-head"><h2 class="ctf-h">${esc(i18t('nav_intake'))}</h2><span class="ctf-sp"></span>
        <button type="button" id="ik-new" class="ui-btn ui-btn-primary ctf-new">${typeof icon === 'function' ? icon('plus', 'w-3.5 h-3.5') : ''}${esc(i18t('ik_ask_btn'))}</button></div>
      <label class="apn-ask ikn-ask is-filter">${typeof icon === 'function' ? icon('search', 'w-3.5 h-3.5') : ''}<input id="ikn-q" type="search" autocomplete="off" placeholder="${esc(i18t('lh_filter_ph'))}" aria-label="${esc(i18t('lh_filter_ph'))}" value="${esc(ikFilters().q || '')}"></label>
      <div class="apn-bar ikn-bar" data-lh-seat="intake-nl">${tabs.filter(t => t[2] || t[0] === 'open' || t[0] === _ikn).map(t => `<button type="button" class="apn-tab is-chip${_ikn === t[0] ? ' is-on' : ''}${_ikn === t[0] && t[0] !== 'open' ? ' is-narrow' : ''}" data-ikn-tab="${t[0]}">${t[0] === 'open' ? '<i class="apn-cd is-amber" aria-hidden="true"></i>' : ''}${esc(t[1])} <span>${t[2]}</span></button>`).join('')}<span class="ikn-by-w">${iknByChipHtml(iknAskers(R.tabAll))}</span></div>${iknMovedHtml()}
      <div class="cu-scroll"><table class="apn-table cun-table ikn-table" data-list-seat="${esc(IK_SEAT)}">${C.colg}
        ${C.th}
        <tbody>${R.list.map(r => iknRowHtml(r, may, C.keys)).join('') || `<tr><td colspan="${C.n}" class="apn-none">${esc(i18t('ik_queue_empty'))}</td></tr>`}</tbody></table></div>
    </section><aside id="ins-panel" class="ins-panel" aria-label="${esc(i18t('ins_panel_label'))}"></aside></div></div>`;
  const rowsOnly = !!(o && o.rows) && typeof listRowsSwapHtml === 'function'
    && listRowsSwapHtml({ page: '.ikn-page', html: PAGE, table: '.ikn-table', tabSel: '[data-ikn-tab]', tabKey: 'data-ikn-tab', also: '.ikn-page .ikn-by-w' });
  if (!rowsOnly){
    const at = typeof listCaretAt === 'function' ? listCaretAt('#ikn-q') : null;
    host.innerHTML = PAGE;
    if (typeof listCaretPut === 'function') listCaretPut('#ikn-q', at);
  }
  const r = R.list.find(x => String(x.id) === String(_iknSel)) || null;
  /* a rows-only paint leaves the panel as it stands unless the request it reads has gone */
  if (rowsOnly && String(_iknSel) === String(_iknPanelSel)) return;
  _iknPanelSel = _iknSel;
  if (typeof insPaintPanel === 'function'){
    if (r) insPaintPanel({ seat: IK_SEAT, jlWord: i18t('jl_w_request'), item: { id: String(r.id) }, head: false, body: iknPanelHtml(r, may) });
    else {
      /* nothing chosen (THE FIVE PARTS, 15 Nov 2026): the page said in its words, never "choose one" alone */
      const asker = !may, openAll = R.all.filter(x => !x._adv && IK_LIVE.includes(x.status) && !x.contractId);
      const go = k => { if (k === 'nobody'){ const f = ikFilters(); f.view = 'open'; f.who = 'nobody'; ikRepaint(); if (typeof jlLand === 'function') jlLand('first'); } };
      insPaintPanel({ seat: IK_SEAT, empty: i18t('ik_panel_none'), jlSay: ikJlSay(openAll, asker, go) });
    }
  }
  if (typeof setActiveNav === 'function') setActiveNav('intake');
  if (typeof insWatchWidth === 'function') insWatchWidth();
}
/* THE CHOSEN REQUEST'S PANEL, THE LEGORA + STRIPE WAY (P-32, owner's pick 20 Nov 2026), NO CARDS: the status badge, the
   title, the other side · who asked · when, the acts (Take it black + Start the draft while nobody holds it; Start the
   draft black + Hand on when you hold it; Open the contract on Drafted; Open the request on Advice); the Steps drawn
   larger with their words; In their words, quoted; Read from the ask as plain label rows (Party · NDA, amber when none ·
   Paper that fits / Became / About · Their paper); a timeline (who asked, who took it, how long it waited). The same
   readings the table uses (iknBadgeOf, iknStepsOf, ikFitOf, ikCpNdaWords); no AI, no money. */
function iknPanelLs(r, may){
  const E = esc;
  const byMe = iknByMe(r);
  const c = r.contractId && typeof getContract === 'function' ? getContract(r.contractId) : null;
  const ref = x => typeof contractRef === 'function' ? contractRef(x) : x.id;
  const about = iknAdvAbout(r), side = iknSideOf(r), day = iknDay(r.createdAt);
  const full = String((r.by && r.by.name) || '').trim(), first = full.split(/\s+/)[0] || full;
  const sub = [side, byMe ? i18t('ikn_sub_by_you') : full ? i18t('ikn_sub_by', { who: full }) : '', day].filter(Boolean).join(' · ');
  const held = !!(r.assignee && r.assignee.id), mineHeld = held && iknIsMe(r.assignee);
  const btn = (k, label, attr, title) => `<button type="button" class="ui-btn ${k ? 'ui-btn-primary ' : ''}ikn-lg-b${k ? ' is-k' : ''}" ${attr}${title ? ` title="${E(title)}"` : ''}>${E(label)}</button>`;
  let acts = '';
  if (r._adv) acts = btn(1, i18t('ik_act_open_advice'), `data-ikn-adv="${E(r.id)}"`);
  else if (r.contractId){
    /* BACK TO THE PERSON WHO ASKED (user testing, 2 Dec 2026): the asker answers what was sent them (Looks right black,
       Change this); an editor sends the draft to them to check (black while it is the next step), the contract a grey
       door beside it; one black button a panel */
    const chk = r.check || null, ask = intakeCheckAsk(r), send = intakeCheckMaySend(r, may);
    const again = !!(chk && chk.state === 'change');
    if (ask) acts = btn(1, i18t('ikn_ok'), `data-ikn-ok="${E(r.id)}"`) + btn(0, i18t('ikn_change'), `data-ikn-change="${E(r.id)}"`)
      + (c ? btn(0, i18t('ikn_open_contract'), `data-ikn-open="${E(c.id)}"`) : '');
    else if (send) acts = btn(1, i18t(again ? 'ikn_check_again' : 'ikn_check_send', { first: first || i18t('ikn_back_them') }), `data-ikn-check="${E(r.id)}"`)
      + (c ? btn(0, i18t('ikn_open_contract'), `data-ikn-open="${E(c.id)}"`) : '');
    else if (c) acts = btn(1, i18t('ikn_open_contract'), `data-ikn-open="${E(c.id)}"`);
  }
  else if (!r.contractId && may){
    /* NOT ONE'S OWN (owner, 2 Dec 2026, item 18 "No new role"): the person who asked never takes their own request — a
       colleague does; they still start the draft if they edit (intakeMayTake) */
    const take = intakeMayTake(r, may);
    /* TAKE & DRAFT, ONE PRESS (brief 2 Dec 2026, Process A): a request nobody holds is taken and its draft started at
       once — the matched paper picked, the request's words in the form (intakeTakeDraft) */
    if (!held) acts = take ? btn(1, i18t('ikn_take_draft'), `data-ikn-takedraft="${E(r.id)}"`, i18t('ikn_start_cost'))
      : btn(1, i18t('ikn_start'), `data-ikn-draft="${E(r.id)}"`, i18t('ikn_start_cost'));
    else if (mineHeld) acts = btn(1, i18t('ikn_start'), `data-ikn-draft="${E(r.id)}"`, i18t('ikn_start_cost')) + btn(0, i18t('ikn_hand_on'), `data-ikn-hand="${E(r.id)}"`);
    else acts = btn(1, i18t('ikn_start'), `data-ikn-draft="${E(r.id)}"`, i18t('ikn_start_cost')) + (take ? btn(0, intakePickLabel(r), `data-ikn-pick="${E(r.id)}"`) : '');
    /* HAND BACK (owner's pick, 17 Nov 2026: "Bring it back"): the decline with its reason, a quiet link after the two */
    /* never on one's own request (brief 2 Dec 2026, bug 15): the person who asked does not hand their own ask back */
    if (r.status === 'open' && !byMe) acts += `<button type="button" class="ikn-lg-back" data-ikn-back="${E(r.id)}" title="${E(i18t('ikn_back_cost', { who: ikFirst(full) || i18t('ikn_back_them') }))}">${E(i18t('ik_act_hand_back'))}</button>`;
  }
  /* ONE QUESTION, ASKED AND ANSWERED IN THE PANEL (target process, 2 Dec 2026) */
  if (!r._adv && r.question && !r.question.answeredAt && byMe) acts = btn(1, i18t('ikn_ans_btn'), `data-ikn-answer="${E(r.id)}"`) + acts.replace('ui-btn-primary ', '').replace(' is-k', '');
  else if (!r._adv && intakeAskMay(r, may)) acts += btn(0, i18t('ikn_ask_btn', { first: first || i18t('ikn_back_them') }), `data-ikn-ask="${E(r.id)}"`);
  /* READ FROM THE ASK: plain label rows */
  const rows = [], row = (k, vHtml, tone) => rows.push(`<div class="ikn-rd"><span>${E(k)}</span><b${tone ? ` class="is-${tone}"` : ''}>${vHtml}</b></div>`);
  const cp = String(r.counterparty || '').trim();
  if (!r._adv){
    let cpKey = '', cpDoor = false;
    try { cpKey = cp && typeof window.cuKeyOf === 'function' ? cuKeyOf(cp) : ''; const v = cpKey && typeof window.cuCustomerOf === 'function' ? cuCustomerOf(cpKey) : null; cpDoor = !!(v && v.items && v.items.length); } catch (_){ globalThis.hatiQuiet?.('views/intake:iknPanelLs', _); cpDoor = false; }
    if (cp) row(i18t('ikn_rd_party'), cpDoor ? `<button type="button" class="ikn-lg-a" data-ikn-cp="${E(cpKey)}" title="${E(i18t('ik_cp_go', { cp }))}">${E(cp)}</button>` : E(cp));
    const nda = cp ? ikCpNdaWords(cp) : '';
    if (nda) row(i18t('ikn_rd_nda'), E(nda === i18t('ik_cp_nda_none') ? i18t('ikn_nda_none') : nda), nda === i18t('ik_cp_nda_none') ? 'amber' : '');
    if (c) row(i18t('ikn_rd_became'), `<button type="button" class="ikn-lg-a" data-ikn-open="${E(c.id)}">${E([c.name || '', ref(c)].filter(Boolean).join(' · '))}</button>`);
    else if (!r.contractId){ const fit = ikFitOf(r); row(i18t('ikn_rd_fits'), E(fit && fit.strong ? fit.name : i18t('ikn_fit_none')), fit && fit.strong ? '' : 'quiet'); }
    if (typeof _ikRx === 'function' && _ikRx('IK_THEIR_PAPER').test(`${r.title || ''} ${r.need || ''}`)) row(i18t('ikn_rd_theirs'), E(i18t('ikn_rd_theirs_v')));
    /* WHAT IS KNOWN, AND THE TURNAROUND (target process, 2 Dec 2026) */
    const RD = intakeReadiness(r);
    if (RD && !r.contractId) row(i18t('ikn_rd_known'), E(i18t('ikn_rd_known_v', { n: RD.n, of: RD.of }) + (RD.missing.length ? ' · ' + i18t('ikn_rd_missing', { list: RD.missing.join(', ') }) : '')), RD.missing.length ? 'amber' : '');
    const SG = intakeStageOf(r);
    if (SG.stage && SG.target) row(i18t('ik_tgt_row'), E(i18t('ik_tgt_' + SG.stage, { t: SG.target, d: SG.days == null ? '—' : SG.days }) + (SG.late ? ' · ' + i18t('ik_tgt_late', { n: SG.over }) : '')), SG.late ? 'amber' : '');
    if (r.question) row(i18t('ikn_rd_q'), E(r.question.q), r.question.answeredAt ? '' : 'amber');
    if (r.question && r.question.answer) row(i18t('ikn_rd_qa'), E(r.question.answer));
    if (r.check && r.check.note) row(i18t('ikn_rd_check_note'), E(r.check.note));
    if (r.check && r.check.answer) row(i18t('ikn_rd_check_answer'), E(r.check.answer), r.check.state === 'change' ? 'amber' : '');
    if (r.lane) row(i18t('ikn_rd_lane'), E(r.lane));
    if (r.folder && window.FOLDERS && FOLDERS[r.folder]) row(i18t('ikn_rd_stream'), E(FOLDERS[r.folder].name));
    const who = iknByMe(r) ? '' : full;
    (r.files || []).forEach(fl => row(i18t('ikn_rd_file'), `<button type="button" class="ikn-lg-a" data-ikn-file="${E(fl.id)}" data-ikn-fname="${E(fl.name)}" title="${E(who ? i18t('ik_file_by', { size: ikFileSize(fl.size), who }) : i18t('ik_file_by_you', { size: ikFileSize(fl.size) }))}">${E(fl.name)}</button>`));
  } else {
    const n = String((r.raw && r.raw.contractName) || '').trim();
    if (about) row(i18t('ikn_rd_about'), `<button type="button" class="ikn-lg-a" data-ikn-open="${E(about.id)}">${E([about.name || '', ref(about)].filter(Boolean).join(' · '))}</button>`);
    else if (n) row(i18t('ikn_rd_about'), E(n));
  }
  /* THE TIMELINE: only what the record holds — who asked and when, who holds it, how long it has waited, what it became */
  const tl = [], add = (t, s, k) => tl.push({ t, s, k });
  const nx = i18t('ikn_tl_next');
  add(byMe ? i18t('ikn_tl_you_asked') : i18t('ikn_tl_asked', { who: (r._adv ? full : first) || '—' }), day, 'asked');
  if (r._adv){ const at = iknAdvAt(r); if (at < 3) add(i18t('ikn_tl_adv_' + at), nx, 'next'); else add(i18t('ikn_sp_delivered'), '', 'done'); }
  else if (r.contractId){
    /* the draft is its holder's (a lane drafts for the person it names); else whoever pressed it */
    const holder = r.assignee && r.assignee.name ? r.assignee : null;
    const dWho = holder ? String(holder.name) : String(r.decidedBy || '');
    const dMe = holder ? iknIsMe(holder) : !!(dWho && typeof currentUser === 'function' && currentUser() && String(currentUser().name || '') === dWho);
    if (dWho) add(dMe ? i18t('ikn_tl_you_drafted') : i18t('ikn_tl_drafted', { who: dWho.split(/\s+/)[0] }), iknDay(r.decidedAt), 'asked');
    if (c) add(i18t('ikn_tl_became', { name: [c.name || '', ref(c)].filter(Boolean).join(' · ') }), iknDay(r.decidedAt), 'done');
    const chk = r.check;
    /* ONE TIMELINE, ASKED TO SIGNED (target process, 2 Dec 2026): the contract's own steps follow the request's */
    const signed = c && typeof negoExecuted === 'function' && negoExecuted(c);
    const out = c && !signed && c.status && c.status !== 'Draft';
    if (chk){
      const sentTo = byMe ? i18t('ikn_tl_check_you') : i18t('ikn_tl_check_sent', { who: first || '—' });
      add(sentTo, iknDay(chk.at), chk.state === 'sent' ? 'held' : 'done');
      if (chk.state === 'sent') add(byMe ? i18t('ikn_tl_check_yours') : i18t('ikn_tl_check_wait', { who: first || '—' }), nx, 'next');
      else add(i18t((chk.state === 'ok' ? 'ikn_tl_check_ok' : 'ikn_tl_check_change') + (byMe ? '_you' : ''), { who: first || '—' }), iknDay(chk.answeredAt), chk.state === 'ok' ? 'done' : 'late');
    }
    if (out || signed) add(i18t('ikn_tl_out', { party: String((c && c.counterparty) || '').trim() || i18t('ikn_tl_other_side') }), '', 'done');
    if (signed) add(i18t('ikn_tl_signed'), iknDay((c && (c.signedAt || (c.execution && c.execution.at))) || ''), 'done');
    else if (c && !out) add(i18t(chk && chk.state === 'ok' ? 'ikn_tl_out_next' : 'ikn_tl_signed_next'), nx, 'next');
  } else if (held){
    /* the day it was taken, where the server stamped one (takenAt, P-32 review); an older request says no day */
    add(mineHeld ? i18t('ikn_tl_you_took') : i18t('ikn_tl_took', { who: String(r.assignee.name || '').split(/\s+/)[0] }), iknDay(r.takenAt), 'held');
    add(i18t('ikn_tl_draft_next'), nx, 'next');
  } else {
    const d = iknDays(r);
    if (d != null && d >= IKN_OLD_DAYS) add(i18tn('ikn_tl_noone', d, { n: d }), i18tn('ap_pg_days', d, { n: d }), 'late');
    else add(i18t('ikn_tl_wait_ed'), d == null ? '' : d === 0 ? i18t('home_today') : i18tn('ap_pg_days', d, { n: d }), 'wait');
    add(i18t('ikn_tl_taken_next'), nx, 'next');
  }
  const sec = (h, body, k) => `<section class="ikn-lg-s"${k ? ` data-ikn-sec="${k}"` : ''}>${h ? `<h4>${E(h)}</h4>` : ''}${body}</section>`;
  return `<div class="ikn-lg jl-words" data-ikn-lg="${E(r.id)}">
    <section class="ikn-lg-s is-top">${iknBadgeHtml(r)}<b class="ikn-lg-t">${E(iknTitleOf(r))}</b>${sub ? `<p class="ikn-lg-sub">${E(sub)}</p>` : ''}${acts ? `<div class="ikn-lg-acts">${acts}</div>` : ''}</section>
    ${sec(i18t('apn_col_steps'), iknStepsHtml(r, true), 'steps')}
    ${r.need ? sec(i18t('ikn_p_words'), `<p class="ikn-lg-q">“${E(String(r.need).trim())}”</p>`, 'words') : ''}
    ${rows.length ? sec(i18t('ikn_p_read'), rows.join(''), 'read') : ''}
    ${sec(i18t('apn5_timeline'), `<ol class="ikn-tl">${tl.map(x => `<li class="is-${x.k}"><i></i><span>${E(x.t)}${x.s ? ` <small>· ${E(x.s)}</small>` : ''}</span></li>`).join('')}</ol>`, 'tl')}
  </div>`;
}
/* HAND ON (P-32: "Start the draft black + Hand on when you hold it"): the request goes to a colleague who edits, through
   the one writer of who holds it (intakePatch → PATCH /api/intake/:id, the server looks the person up); "Nobody" puts it
   back on Open. A Viewer is never offered (mayActOn). */
function iknHandOn(id){
  const r = ((_intake && _intake.list) || []).find(x => String(x.id) === String(id)); if (!r || typeof lgpOpen !== 'function') return false;
  const me = typeof currentUser === 'function' ? currentUser() : null;
  /* only who could hold it: not oneself, not the person who asked, not a Viewer, and only someone who can see the
     request's stream (the server refuses the rest; fresh-eyes check, 3 Dec 2026) */
  const users = ((typeof getUsers === 'function' ? getUsers() : []) || []).filter(u => u && (!me || String(u.id) !== String(me.id))
    && !(r.by && String(u.id) === String(r.by.id))
    && (typeof window.mayActOn === 'function' ? window.mayActOn(null, u) : u.role !== 'viewer')
    && (!r.folder || typeof window.canAccessFolder !== 'function' || window.canAccessFolder(r.folder, u)));
  const opts = users.map(u => ({ v: u.id, t: u.name || u.email || '' })).concat([{ v: '', t: i18t('ikn_hand_nobody') }]);
  lgpOpen({ id: 'ikn-hand', title: i18t('ikn_hand_title'), sub: i18t('ikn_hand_sub', { title: r.title || '' }),
    rows: [{ k: i18t('ikn_hand_to'), id: 'ikn-hand-to', type: 'select', opts, value: users[0] ? users[0].id : '' }],
    note: users.length ? '' : i18t('ikn_hand_none'), primary: { label: i18t('ikn_hand_go'), attr: 'id="ikn-hand-go"' } });
  const form = document.getElementById('ikn-hand');
  if (form) form.addEventListener('submit', async ev => { ev.preventDefault();
    const v = String((document.getElementById('ikn-hand-to') || {}).value || ''), u = users.find(x => String(x.id) === v);
    if (typeof closeModal === 'function') closeModal();
    if (await intakePatch(r.id, { status: r.status, assignee: v })) toast(v ? i18t('ikn_handed', { who: (u && u.name) || '' }) : i18t('ik_dropped'), 'ok'); });
  return true;
}
function iknPanelHtml(r, may){
  /* P-32: the new look's panel is the Legora + Stripe way (iknPanelLs), no cards */
  if (typeof window.newLookOn === 'function' && newLookOn()) return iknPanelLs(r, may);
  const E = esc, st = iknStands(r);
  const fit = st.fit && st.fit.strong ? st.fit : null;
  const head = r.contractId ? st.t + '.' : fit ? i18t('ikn_p_fits', { title: r.title || '', name: fit.name }) : i18t('ikn_p_open', { title: r.title || '' });
  const row = (l, v, src, vHtml, srcCls) => `<div class="pd2-ch-r"><span>${E(l)}</span><b>${vHtml || E(v)}</b><i${srcCls ? ` class="${srcCls}"` : ''}>${E(src || '')}</i></div>`;
  /* BROUGHT BACK (owner's picks on the drawings, 17 Nov 2026: "2 Bring it back"): the party's name is the door to their
     contracts (cuOpenCustomer, where the book holds any), whether an NDA with them stands today (ikCpNdaWords, the
     Parties page's own reading), and each file with who added it */
  const cp = String(r.counterparty || '').trim();
  let cpKey = '', cpDoor = false;
  try { cpKey = cp && typeof window.cuKeyOf === 'function' ? cuKeyOf(cp) : ''; const v = cpKey && typeof window.cuCustomerOf === 'function' ? cuCustomerOf(cpKey) : null; cpDoor = !!(v && v.items && v.items.length); } catch (_){ globalThis.hatiQuiet?.('views/intake:iknPanelHtml', _); cpDoor = false; }
  const nda = cp && !r._adv ? ikCpNdaWords(cp) : '';
  const ndaOwed = nda && nda === i18t('ik_cp_nda_none');
  const who = ikIsMine(r) ? '' : String((r.by && r.by.name) || '').trim();
  const files = (r.files || []).map(fl => row(i18t('ikn_files'), '', who ? i18t('ik_file_by', { size: ikFileSize(fl.size), who }) : i18t('ik_file_by_you', { size: ikFileSize(fl.size) }),
    `<button type="button" class="rfp-a" data-ikn-file="${E(fl.id)}" data-ikn-fname="${E(fl.name)}">${E(fl.name)}</button>`)).join('');
  const rows = (cp ? row(i18t('cun_c_party'), cp, i18t('ikn_src_ask'), cpDoor ? `<button type="button" class="rfp-a" data-ikn-cp="${E(cpKey)}" title="${E(i18t('ik_cp_go', { cp }))}">${E(cp)}</button>` : '') : '')
    + (nda ? row(i18t('cu_col_nda'), nda, ndaOwed ? i18t('ikn_p_nda_todo') : '', '', ndaOwed ? 'is-amb' : '') : '')
    + (r.folder && window.FOLDERS && FOLDERS[r.folder] ? row(i18t('reg_chip_stream'), FOLDERS[r.folder].name, i18t('ikn_src_ask')) : '')
    + (fit ? row(i18t('ikn_paper'), fit.name, i18t('ikn_src_fits')) : '')
    + files;
  const door = (attr, w, cost) => `<div class="pd2-ch-door"><button type="button" class="rfp-a" ${attr}>${E(w)}</button><span>${E(cost)}</span></div>`;
  /* AN ADVICE REQUEST KEEPS ITS DOOR (16 Nov 2026, #762: the new look's panel drew none, a dead end) — the advice itself
     (ik_act_open_advice); the board it lived on is gone (owner's pick, 17 Nov 2026: "6 The tab alone") */
  const doors = r._adv ? door(`data-ikn-adv="${E(r.id)}"`, i18t('ik_act_open_advice'), i18t('pd2_ch_free')) : r.contractId ? door(`data-ikn-open="${E(r.contractId)}"`, i18t('ikn_open_go'), i18t('pd2_ch_free'))
    : may ? door(`data-ikn-draft="${E(r.id)}"`, i18t('ikn_start'), i18t('ikn_start_cost'))
      /* HAND BACK (owner's pick, "1 Bring it back"): the decline with its reason, told to whoever asked (intakeSetStatus) */
      + (r.status === 'open' ? door(`data-ikn-back="${E(r.id)}"`, i18t('ik_act_hand_back'), i18t('ikn_back_cost', { who: ikFirst((r.by && r.by.name) || '') || i18t('ikn_back_them') })) : '') : '';
  /* WHICH ROUTE SENT IT IN (owner's pick, "3 Bring it back"): one quiet line under the headline */
  const lane = r.lane ? `<p class="pd2-ch-sub ikn-lane">${E(i18t('ikn_p_lane', { lane: r.lane }))}</p>` : '';
  return `<div class="pd2-chosen cun-panel"><p class="pd2-ch-head">${E(head)}</p>${lane}${r.need ? `<div class="pd2-ch-cap">${E(i18t('ikn_p_words'))}</div><div class="mnn-note"><p>${E(r.need)}</p></div>` : ''}
    ${rows ? `<div class="pd2-ch-cap">${E(i18t('ikn_p_read'))}</div><div class="pd2-ch-tbl">${rows}</div>` : ''}${doors ? `<div class="pd2-ch-cap">${E(i18t('pd2_ch_doors'))}</div>${doors}` : ''}</div>`;
}
function iknOpenDraftOf(id){
  const r = (_intake.list || []).find(x => x && String(x.id) === String(id)); const cid = r && r.contractId; if (!cid) return false;
  if (!(typeof pdOpenOnHome === 'function' && pdOpenOnHome(cid, 'open')) && typeof openWorkspace === 'function') openWorkspace(cid);
  return true;
}
if (typeof document !== 'undefined' && !document._iknWired){ document._iknWired = true;
  document.addEventListener('click', e => {
    if (typeof state === 'undefined' || state.view !== 'intake') return;
    const t = e.target && e.target.closest ? e.target : null; if (!t) return; let el;
    if ((el = t.closest('[data-ikn-tab]'))){ e.preventDefault(); _ikn = el.getAttribute('data-ikn-tab'); _iknMoved = null; renderIntake({ rows: true }); return; }
    if ((el = t.closest('[data-ikn-adv]'))){ e.preventDefault(); e.stopPropagation(); if (typeof window.openAdviceModal === 'function') window.openAdviceModal(el.getAttribute('data-ikn-adv')); return; }
    if (t.closest('[data-ikn-adv-board]')){ e.preventDefault(); e.stopPropagation(); setView('advice'); return; }
    if ((el = t.closest('[data-ikn-draft]'))){ e.preventDefault(); e.stopPropagation(); Promise.resolve(intakeDraft(el.getAttribute('data-ikn-draft'))).catch(err => globalThis.hatiQuiet?.('views/intake:load (1)', err)); return; }
    if ((el = t.closest('[data-ikn-ask]'))){ e.preventDefault(); e.stopPropagation(); intakeAskOpen(el.getAttribute('data-ikn-ask')); return; }
    if ((el = t.closest('[data-ikn-answer]'))){ e.preventDefault(); e.stopPropagation(); intakeAnswerOpen(el.getAttribute('data-ikn-answer')); return; }
    if ((el = t.closest('[data-ikn-check]'))){ e.preventDefault(); e.stopPropagation(); intakeCheckSend(el.getAttribute('data-ikn-check')); return; }
    if ((el = t.closest('[data-ikn-ok]'))){ e.preventDefault(); e.stopPropagation(); Promise.resolve(intakeCheckAnswer(el.getAttribute('data-ikn-ok'), true)).catch(err => globalThis.hatiQuiet?.('views/intake:load (2)', err)); return; }
    if ((el = t.closest('[data-ikn-change]'))){ e.preventDefault(); e.stopPropagation(); Promise.resolve(intakeCheckAnswer(el.getAttribute('data-ikn-change'), false)).catch(err => globalThis.hatiQuiet?.('views/intake:load (3)', err)); return; }
    if ((el = t.closest('[data-ikn-hand]'))){ e.preventDefault(); e.stopPropagation(); iknHandOn(el.getAttribute('data-ikn-hand')); return; }
    if (t.closest('[data-ikn-by-clear]')){ e.preventDefault(); _iknBy = ''; _iknSel = null; renderIntake({ rows: true }); ikPlaceKeep(); return; }
    if ((el = t.closest('[data-ikn-takedraft]'))){ e.preventDefault(); e.stopPropagation(); intakeTakeDraft(el.getAttribute('data-ikn-takedraft')); return; }
    if ((el = t.closest('[data-ikn-pick]'))){ e.preventDefault(); e.stopPropagation(); Promise.resolve(intakePick(el.getAttribute('data-ikn-pick'))).catch(err => globalThis.hatiQuiet?.('views/intake:load (4)', err)); return; }
    if ((el = t.closest('[data-ikn-back]'))){ e.preventDefault(); e.stopPropagation(); Promise.resolve(intakeSetStatus(el.getAttribute('data-ikn-back'), 'declined')).catch(err => globalThis.hatiQuiet?.('views/intake:load (5)', err)); return; }
    if ((el = t.closest('[data-ikn-cp]'))){ e.preventDefault(); e.stopPropagation(); if (typeof window.cuOpenCustomer === 'function'){ cuOpenCustomer(el.getAttribute('data-ikn-cp'));
      /* LAND ON IT: the party's own page, on its agreements (asked for once drawn, bounded) */
      let n = 0; const land = () => { const tb = document.querySelector('.cun-page[data-cu-screen="party"] .cunp-table');
        if (tb && typeof window.landOn === 'function'){ window.landOn(tb, { block: 'nearest', focus: false }); return; } if (++n < 30) setTimeout(land, 80); }; setTimeout(land, 0); } return; }
    if ((el = t.closest('[data-ikn-file]'))){ e.preventDefault(); e.stopPropagation(); const r = (_intake.list || []).find(x => x && x.files && x.files.some(f => String(f.id) === el.getAttribute('data-ikn-file'))); if (r) Promise.resolve(intakeFileGet(r.id, el.getAttribute('data-ikn-file'), el.getAttribute('data-ikn-fname'), { open: true })).catch(err => globalThis.hatiQuiet?.('views/intake:load (6)', err)); return; }
    if ((el = t.closest('[data-ikn-open]'))){ e.preventDefault(); e.stopPropagation(); const id = el.getAttribute('data-ikn-open'); if (!(typeof pdOpenOnHome === 'function' && pdOpenOnHome(id, 'open')) && typeof openWorkspace === 'function') openWorkspace(id); return; }
    if ((el = t.closest('#ik-new')) && t.closest('.ikn-page')){ e.preventDefault(); openIntakeForm(); return; }
    /* A PRESS SELECTS, A DOUBLE PRESS OPENS (the list rule, insListWire; #762): the second press of a double press on the
       chosen row opens a drafted request's draft, as its panel's door does (the row is redrawn between the two presses,
       so the press's own count is read rather than a dblclick) */
    if ((el = t.closest('[data-ikn-row]'))){ const id = el.getAttribute('data-ikn-row'); if (String(id) === String(_iknSel)){ if (e.detail >= 2) iknOpenDraftOf(id); return; } _iknSel = id; renderIntake(); }
  });
  /* Enter on the chosen row opens it too (the keyboard's second press) */
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || typeof state === 'undefined' || state.view !== 'intake' || !_iknSel) return;
    const a = document.activeElement; if (a && a !== document.body && !(a.closest && a.closest('[data-ikn-row]'))) return;
    if (iknOpenDraftOf(_iknSel)){ e.preventDefault(); e.stopPropagation(); }
  });
  /* "+ Asked by": the chosen asker narrows the tab (HaTi's own list writes the select's value) */
  document.addEventListener('change', e => { const s = e.target; if (!s || !s.matches || !s.matches('select[data-ikn-by]') || typeof state === 'undefined' || state.view !== 'intake') return;
    _iknBy = String(s.value || ''); _iknSel = null; renderIntake({ rows: true }); ikPlaceKeep(); });
  /* THE ASK BOX (P-32, "Ask about requests"): letters narrow the list; Enter on words that narrow it to nothing hands them
     to Jambo's own box (jlAsk, the one door), and the list stands whole again */
  document.addEventListener('input', e => { if (!e.target || e.target.id !== 'ikn-q' || typeof state === 'undefined' || state.view !== 'intake') return;
    /* the box is not redrawn under the caret: every letter moves the rows and leaves the box alone */
    ikFilters().q = e.target.value; renderIntake({ rows: true }); });
}
function renderIntakeInspector(host, o){
  const may=(typeof canEdit==='function'&&canEdit());
  if (may && typeof window.newLookOn === 'function' && newLookOn()){ iknRender(host, o); return; }
  const asker=!may;
  const f=ikFilters();
  const V=asker?IK_V_ASKER:IK_V_TEAM;
  if(!V.some(v=>v[0]===f.view)) f.view='open';
  /* the road no longer narrows (no box for it): a value left from before rests */
  f.road=IK_DEF.road;
  const all=asker?intakeMine():((_intake&&_intake.list)||[]);
  /* the whole book's open requests, the boxes at rest: the head's "N open" */
  const openAll=(asker?all:all.concat(ikAdviceRows())).filter(r=>ikPassView(r,'open',asker));
  /* THE HEAD (round 20 as drawn): "Requests 4 open · what colleagues ask Legal
     for · advice too", and the one filled act */
  _ikHead.facts=asker?'':`<span class="ik-hf-n">${esc(i18tn('ik_hf_open',openAll.length,{ n:openAll.length }))}</span><span class="ik-hf-s">${esc(i18t('ik_hf_sub'))}</span>`;
  _ikHead.acts=`<button type="button" id="ik-new" class="ui-btn ui-btn-primary">${typeof icon==='function'?icon('plus','w-3.5 h-3.5'):''}${esc(i18t('ik_ask_btn'))}</button>`;
  /* THE LIST HEAD under the page's own (the box, the tabs, the chips and
     Columns), the head card's lower half; the list and its foot are painted
     by ikPaintRows, which is all the box's words repaint */
  ikLhRegister(asker);
  const keep=ikBoxKeep();
  host.innerHTML=`<div class="view-enter sap-page ins-page ik-ins" data-ins-page="intake" data-ins="1">
    ${typeof lhHtml==='function'?lhHtml(IK_SEAT,{ frame:'foot' }):''}
    <div class="ins-body"${asker?'':` data-ik-adv="${ikAdviceRows().length}"`}>
      <section class="ins-card" aria-label="${esc(i18t('nav_intake'))}">
        <div class="ins-scroll" id="ik-scroll"></div>
        <div class="ins-foot" data-ik-foot></div>
      </section>
      <aside id="ins-panel" class="ins-panel" aria-label="${esc(i18t('ik_panel_label'))}"></aside>
    </div>
  </div>`;
  ikPaintHead();
  _ikPanelK=undefined;
  ikPaintRows();
  keep();
  if(typeof insWatchWidth==='function') insWatchWidth();
}
/* THE LIST, ITS FOOT AND THE PANEL — what the box's words repaint, letter by
   letter, the head and its box left standing (the caret stays). The panel is
   painted again only when the row it shows changes. */
let _ikPanelK;
function ikPaintRows(){
  if(typeof document==='undefined') return;
  const host=document.querySelector('.ik-ins[data-ins="1"]'); if(!host) return;
  const scroll=host.querySelector('#ik-scroll'); if(!scroll) return;
  const may=(typeof canEdit==='function'&&canEdit());
  const asker=!may;
  const f=ikFilters();
  const all=asker?intakeMine():((_intake&&_intake.list)||[]);
  const narrowing=asker?[]:IK_CHIPS.filter(k=>String(f[k])!==String(IK_DEF[k]));
  const base=ikBase(f, asker);
  /* Jambo's words with nothing chosen read the whole book's open requests */
  const openAll=(asker?all:all.concat(ikAdviceRows())).filter(r=>ikPassView(r,'open',asker));
  /* THE DRAWING'S SEARCH BOX: the words a reader would use for a request —
     its title, what was asked, who asked, the counterparty, its reference. */
  const q=String(f.q||'').trim().toLowerCase();
  /* OLDEST WAITING FIRST on the team's Open list (round 20 as drawn: the
     longest wait leads; the Open tab's hover says so); every other list, and
     the asker's, newest first. A late request still says so in red in its
     own Promised by cell. */
  const oldest=!asker&&f.view==='open';
  const rows=base.filter(r=>ikPassView(r,f.view,asker))
    .sort((a,b)=>oldest?String(a.createdAt||'').localeCompare(String(b.createdAt||'')):String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
  /* THE DRAWING'S COLUMNS, in the reader's own choice and order (Columns).
     The asker keeps With in the list, because "who has my request" is the
     asker's whole question; the team's eight are round 20's. Ref is wide
     enough for HaTi's own references (REQ-37E60C) to read whole. */
  const defs=ikColDefs(asker), byK=Object.fromEntries(defs.map(c=>[c.k,c]));
  const keys=(typeof lcShown==='function')?lcShown(IK_SEAT, defs.map(c=>c.k)):defs.map(c=>c.k);
  /* THE LIST LANGUAGE (owner, 27 Oct 2026: the other lists "the same way"): the reference rides the grey
     line under the request, so the Request leads; a mark says what is asked for — a pen for a contract, a
     question for advice — and the Kind is a soft chip in the same tone */
  /* ROOM TO SPREAD (owner, 28 Oct 2026): where the list has the room, the grey line under the request is
     columns of its own — Ref, who asked (or the party, for the asker), the stream, the day asked — and the
     request stands alone (listSpread) */
  const SPREAD=(asker
    ? [{ k:'ref', label:i18t('reg_col_ref'), w:112 }, { k:'party', label:i18t('cu_col_customer'), w:170 }]
    : [{ k:'ref', label:i18t('reg_col_ref'), w:112 }, { k:'by', label:i18t('ap_col_asked_by'), w:160 }, { k:'stream', label:i18t('reg_col_stream'), w:140 }])
    .concat(keys.includes('asked')?[]:[{ k:'asked', label:i18t('ik_col_asked'), w:84 }]).map(c=>Object.assign(c,{ spread:1 }));
  /* THE LIST'S COLUMNS (owner, 28 Oct 2026, listCols): the Request and Promised by always stand; where the room
     is short Files steps aside first, then Kind, How it is handled, With; Asked, when the reader chose it under
     Columns, steps aside last — the reader's own choice wins */
  const IK_RANK={ files:1, kind:2, road:3, with:4, asked:5 };
  const FIT=typeof listCols==='function'
    ? listCols(IK_SEAT,[{ k:'name' },...SPREAD,...keys.map(k=>Object.assign({},byK[k],{ rank:IK_RANK[k] }))],()=>ikRepaint())
    : { cols:[{ k:'name' },...keys.map(k=>byK[k])], spread:false };
  const SP=FIT.spread;
  SPREAD.forEach(c=>{ byK[c.k]=c; });
  keys.splice(0,keys.length,...FIT.cols.slice(1).map(c=>c.k));
  const cols=[Object.assign({ t:i18t('ik_col_request') },FIT.cols[0]), ...FIT.cols.slice(1).map(c=>Object.assign({ t:byK[c.k].label },c))];
  const quiet='<span class="ins-quiet">\u2014</span>';
  const spreadCells=(r,adv)=>({
    ref:()=>`<td class="ik-ref"><span class="ins-ref">${esc(r.id)}</span></td>`,
    by:()=>{ const who=adv?[r.by.name, r.company].filter(Boolean).join(' \u00b7 '):(ikIsMine(r)?i18t('ik_with_you'):((r.by&&r.by.name)||''));
      return `<td class="ik-by"${who?` title="${esc(who)}"`:''}>${who?esc(who):quiet}</td>`; },
    stream:()=>{ const f=(!adv&&r.folder&&window.FOLDERS&&FOLDERS[r.folder])?FOLDERS[r.folder].name:''; return `<td>${f?esc(f):quiet}</td>`; },
    party:()=>`<td${r.counterparty?` title="${esc(r.counterparty)}"`:''}>${r.counterparty?esc(r.counterparty):quiet}</td>`,
  });
  const kindPill=k=>(typeof listChipHtml==='function')?`<span class="ik-kind">${listChipHtml(k==='advice'?'violet':'steel', i18t(k==='advice'?'ik_kind_advice':'ik_kind_contract'))}</span>`
    :`<span class="ap-kind ik-kind">${esc(i18t(k==='advice'?'ik_kind_advice':'ik_kind_contract'))}</span>`;
  const kindMark=k=>(typeof listMarkHtml==='function')?listMarkHtml(k==='advice'?'violet':'steel', k==='advice'?'ask':'draft', i18t(k==='advice'?'ik_kind_advice':'ik_kind_contract')):'';
  const advCells=r=>{
    const left=(window.adviceDaysLeft&&r.eta)?adviceDaysLeft(r.eta):null;
    const late=!IK_ADV_DONE.includes(r.status)&&left!=null&&left<=0;
    return {
      kind:()=>`<td>${kindPill('advice')}</td>`,
      road:()=>`<td>${ikAdvRoadHtml()}</td>`,
      with:()=>`<td class="ik-with">${r.holder?esc(r.holder):IK_ADV_DONE.includes(r.status)?`<span class="ins-quiet">—</span>`:(typeof listWordHtml==='function'?listWordHtml('amber', i18t('ik_with_nobody')):`<span class="ins-nobody">${esc(i18t('ik_with_nobody'))}</span>`)}</td>`,
      files:()=>`<td><span class="ins-quiet">—</span></td>`,
      asked:()=>`<td class="ik-ask">${esc(ikDay(r.createdAt))}</td>`,
      promised:()=>`<td class="ik-pr">${r.eta?(left===0&&late?`<span class="ins-late">${esc(i18t('ik_pr_today_word'))}</span>`:`<span class="${late?'ins-late':''}">${esc(ikDay(r.eta,{ weekday:true }))}</span>`):IK_ADV_DONE.includes(r.status)?`<span class="ins-quiet">—</span>`:`<span class="ik-pr-none">${esc(i18t('ik_pr_none'))}</span>`}</td>`,
    };
  };
  const advTr=r=>{
    const c=Object.assign(advCells(r), SP?spreadCells(r,true):{});
    return `<tr data-ins-row data-ik-row="${esc('adv:'+r.id)}" tabindex="-1">
      <td><span class="ik-req">${kindMark('advice')}<span class="ins-c2"><b title="${esc(r.title)}">${esc(r.title)}</b>${SP?'':`<span title="${esc([r.id, r.by.name, r.company].filter(Boolean).join(' · '))}"><span class="ins-ref">${esc(r.id)}</span> · ${esc([r.by.name, r.company].filter(Boolean).join(' · '))}</span>`}</span></span></td>
      ${keys.map(k=>c[k]()).join('')}
    </tr>`;
  };
  const reqCells=r=>{
    /* ONE LINE, the drawing's: the day, in red once it is today or past;
       a finished request says the day it finished. */
    const prHtml=()=>{
      const pr=intakePromiseSay(r);
      const d=(pr&&r.promisedAt&&!IK_STOPPED.includes(r.status)&&typeof daysUntil==='function')?daysUntil(String(r.promisedAt).slice(0,10)):null;
      /* THE LIST LANGUAGE (as drawn): no promise says so; a day carries how far off it is on the grey line */
      if(!pr) return IK_STOPPED.includes(r.status)?`<span class="ins-quiet">—</span>`:`<span class="ik-pr-none">${esc(i18t('ik_pr_none'))}</span>`;
      const tone=d!=null&&d<0?'ins-late':pr.cls==='ins-soon'?'ins-soon':'';
      if(d===0) return `<span class="ins-late">${esc(i18t('ik_pr_today_word'))}</span>`;
      return `<span class="ik-pr-day${tone?' '+tone:''}">${esc(pr.day)}</span>${pr.sub&&d!=null?`<span class="ik-pr-sub${tone?' '+tone:d<=7?' ins-ok':''}">${esc(pr.sub)}</span>`:''}`;
    };
    return {
      kind:()=>`<td>${kindPill('contract')}</td>`,
      road:()=>`<td>${ikRoadHtml(r)}</td>`,
      /* the asker's own cell, and the team's (the holder, then the lane that sent it) */
      with:()=>asker?`<td>${ikWithCellHtml(r, asker)}</td>`:`<td class="ik-with">${ikWithListHtml(r)}</td>`,
      files:()=>`<td>${ikFilesCellHtml(r)}</td>`,
      asked:()=>`<td class="ik-ask">${esc(ikDay(r.createdAt))}</td>`,
      promised:()=>`<td class="ik-pr">${prHtml()}</td>`,
    };
  };
  const tr=r=>{
    if(r._adv) return advTr(r);
    const stream=(r.folder&&window.FOLDERS&&FOLDERS[r.folder])?FOLDERS[r.folder].name:'';
    const sub=asker
      ? [r.counterparty||'', i18t('ik_row_asked',{date:ikDay(r.createdAt)})].filter(Boolean).join(' · ')
      : [ikIsMine(r)?i18t('ik_with_you'):((r.by&&r.by.name)||''), stream].filter(Boolean).join(' · ');
    const c=Object.assign(reqCells(r), SP?spreadCells(r,false):{});
    return `<tr data-ins-row data-ik-row="${esc(r.id)}" tabindex="-1">
      <td><span class="ik-req">${kindMark('contract')}<span class="ins-c2"><b title="${esc(r.title||'')}">${esc(r.title||'')}</b>${SP?'':`<span title="${esc([r.id, sub, asker?'':i18t('ik_row_asked',{date:ikDay(r.createdAt)})].filter(Boolean).join(' · '))}"><span class="ins-ref">${esc(r.id)}</span> · ${esc(sub)}${asker?'':` · ${esc(i18t('ik_row_asked',{date:ikDay(r.createdAt)}))}`}</span>`}</span></span></td>
      ${keys.map(k=>c[k]()).join('')}
    </tr>`;
  };
  /* ONE LIST, without a heading row per pile — the drawing's flat list; a
     late one says so in red in its own Promised by cell. */
  let body=rows.map(tr).join('');
  if(!rows.length){
    const msg=asker?i18t('ik_mine_empty'):(narrowing.length||q)?i18t('ik_none_match'):(f.view==='open'?i18t('ik_queue_empty'):i18t('ob_none_here'));
    body=`<tr class="ins-empty"><td colspan="${cols.length}">${esc(msg)}${narrowing.length?`<br><button type="button" class="ui-link" data-ik-clear style="margin-top:8px">${esc(i18t('ob_clear_filters'))}</button>`:''}</td></tr>`;
  }
  scroll.innerHTML=`<table class="ins-lt ik-lt${asker?'':' is-team'}" data-list-seat="${esc(IK_SEAT)}"><colgroup>${cols.map(c=>typeof listColTag==='function'?listColTag(c):`<col${c.w?` style="width:${c.w}px"`:''}>`).join('')}</colgroup><thead><tr>${
    cols.map(c=>`<th${c.k&&c.k!=='name'?` data-ik-col="${esc(c.k)}"`:''}>${esc(c.t)}${typeof listGripHtml==='function'?listGripHtml(IK_SEAT,c.k):''}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`;
  /* THE FOOT (the list head's one foot): "1–4 of 4", every row drawn — the
     rows behind the tab, the chips and the words. The asker's own sentence
     stays after it. */
  const foot=host.querySelector('[data-ik-foot]');
  if(foot){ const html=(typeof lhFootHtml==='function')
    ? lhFootHtml(IK_SEAT, rows.length, rows.length, 0, asker?{ extra:` · <span class="ik-foot-note">${esc(i18t('ik_foot_asker'))}</span>` }:undefined)
    : '';
    /* in place, so the live region is heard when the count moves (lhFootPut) */
    const cur=foot.querySelector('[data-lh-foot]');
    if(!(cur&&typeof lhFootPut==='function'&&lhFootPut(cur, html))) foot.innerHTML=html; }
  /* the empty list's way forward: every filter and the words at rest */
  scroll.querySelectorAll('[data-ik-clear]').forEach(b=>b.addEventListener('click',()=>{
    IK_CHIPS.forEach(k=>{ f[k]=IK_DEF[k]; }); f.q='';
    if(typeof lhBoxSet==='function') lhBoxSet(IK_SEAT, '');
    ikRepaint(); ikPlaceKeep(); }));
  const seat=asker?'intake:asker':'intake:team';
  const tb=scroll.querySelector('.ik-lt tbody');
  const idOf=t=>t.getAttribute('data-ik-row');
  const keyOf=r=>r._adv?'adv:'+r.id:r.id;
  const byId=new Map(rows.map(r=>[keyOf(r),r]));
  if(_ikBack&&_intake.loaded){ const want=_ikBack[seat];
    if(want&&byId.has(want)&&typeof insSelect==='function') insSelect(seat, want);
    _ikBack[seat]=null; }
  const id=insPick(seat, rows.map(keyOf));
  if(tb) insMarkRow(tb,'[data-ins-row]',idOf,id);
  /* Jambo's own words with nothing chosen; a chip narrows to what nobody
     holds (Open, With: Nobody yet — the head draws it as its chip) and lands
     on its first row */
  const go=k=>{ if(k==='nobody'){ f.view='open'; f.who='nobody'; ikRepaint(); ikPlaceKeep(); if(typeof jlLand==='function') jlLand('first'); } };
  const paint=k=>{
    _ikPanelK=k||null;
    const r=byId.get(k);
    /* Jambo's panel says what it holds: "Request" (round 20; advice is a request) */
    if(!r){ insPaintPanel({ seat, empty:asker?i18t('ik_panel_none_asker'):i18t('ik_panel_none'), jlSay:ikJlSay(openAll, asker, go) }); return; }
    insPaintPanel(Object.assign({ seat, jlWord:i18t('jl_w_request'), jlSay:ikJlSay(openAll, asker, go) }, r._adv?ikAdvicePanelOpts(r):ikPanelOpts(r, asker)));
    const pan=document.getElementById('ins-panel'); if(!pan) return;
    /* each button bound ONCE (the panel may be kept across a paint now: the last flicker, 14 Nov 2026) */
    pan.querySelectorAll('[data-ik-file]').forEach(b=>{ if(b._ikBound) return; b._ikBound=1; b.addEventListener('click',()=>intakeFileGet(r.id, b.getAttribute('data-ik-file'), b.getAttribute('data-ik-fname'), { open:true })); });
    /* THE COUNTERPARTY'S NAME opens its contracts on the Contracts place
       (Parties' own Open party) and LANDS on the first of them */
    pan.querySelectorAll('[data-ik-cp]').forEach(b=>{ if(b._ikBound) return; b._ikBound=1; b.addEventListener('click',()=>{
      if(typeof window.cuOpenCustomer==='function'){ cuOpenCustomer(b.getAttribute('data-ik-cp')); if(typeof jlLand==='function') jlLand('list'); } }); });
  };
  if(_ikPanelK===undefined||(id||null)!==_ikPanelK) paint(id);
  /* A SECOND PRESS OPENS THE CONTRACT THE REQUEST BECAME, where it became
     one; on anything else the verbs in the panel are the way on. */
  if(tb) insListWire(tb,{ rowSel:'[data-ins-row]', idOf,
    onSelect:k=>{ insSelect(seat,k); insMarkRow(tb,'[data-ins-row]',idOf,k); paint(k); },
    onOpen:k=>{ const r=byId.get(k); if(r&&r._adv){ if(window.openAdviceModal) openAdviceModal(r.id); } else if(r&&r.contractId) openWorkspace(r.contractId); } });
}

/* ---- THE TWO ACTS, AND THE LINK ---- */
/* ---- EACH STAGE HAS A TARGET AND AN OWNER (owner's picks, 2 Dec 2026: "2 · 5 · 3 days"; "Owner of the stage", bell and
   Needs you, no email) ----
   ONE reading of where a request stands against its promised turnaround: taken within `take` days of being asked
   (owner: the editors who may take it), drafted within `draft` days of being taken (owner: who holds it), checked
   within `check` days of being sent back (owner: the person who asked). An admin sets the days on Request lanes
   (state.settings.intakeTargets); 0 is no target. Nothing is stored by reading it. */
const IK_TARGET_DEFAULT = { take:2, draft:5, check:3 };
function intakeTargets(){
  let t={}; try{ t=(state.settings&&state.settings.intakeTargets)||{}; }catch(_){ globalThis.hatiQuiet?.('views/intake:intakeTargets', _); t={}; }
  const n=(v,d)=>{ const x=Number(v); return Number.isFinite(x)&&x>=0?Math.round(x):d; };
  return { take:n(t.take,IK_TARGET_DEFAULT.take), draft:n(t.draft,IK_TARGET_DEFAULT.draft), check:n(t.check,IK_TARGET_DEFAULT.check) };
}
function intakeStageOf(r, now){
  if(!r||r._adv) return { stage:null, late:false };
  const T=intakeTargets(), at=now||Date.now();
  const days=iso=>{ const t=Date.parse(String(iso||'')); return Number.isFinite(t)?Math.max(0,Math.floor((at-t)/864e5)):null; };
  let stage=null, since=null, owner=null;
  if(r.check&&r.check.state==='sent'){ stage='check'; since=r.check.at; owner=r.by&&r.by.id; }
  else if(!r.contractId&&IK_LIVE.includes(r.status)&&r.assignee&&r.assignee.id){ stage='draft'; since=r.takenAt||r.createdAt; owner=r.assignee.id; }
  else if(!r.contractId&&r.status==='open'){ stage='take'; since=r.createdAt; owner=null; }
  if(!stage) return { stage:null, late:false };
  const d=days(since), target=T[stage];
  return { stage, since, owner, days:d, target, late:!!(target&&d!=null&&d>target), over:(target&&d!=null)?Math.max(0,d-target):0 };
}
/* the requests the reader holds that are past their drafting target (their Needs you and bell, until drafted) */
function intakeLateHeldRows(){
  const me=_ikMe(); if(!me||me.id==null||typeof canEdit!=='function'||!canEdit()) return [];
  return (_intake.list||[]).filter(r=>{ const S=intakeStageOf(r); return S.stage==='draft'&&S.late&&String(S.owner)===String(me.id); })
    .map(r=>Object.assign({}, r, { _late:'draft' }));
}
/* ---- HOW MUCH OF WHAT THE PAPER NEEDS IS KNOWN (target process, 2 Dec 2026: "8 of 10 details known – missing …") ----
   The form's own facts (the other company, their email, the value, start, end, who pays whom, the stream), each known
   when the asker typed it or their words say it (the same free reader); nothing is guessed. */
const IK_READY_KEYS=['counterparty','cpemail','value','effDate','expiry','side','folder'];
function intakeReadiness(r){
  if(!r||r._adv) return null;
  const a=r.answers||{};
  const P=(typeof draftWordsPrefill==='function'&&typeof draftWordsRead==='function')?draftWordsPrefill(draftWordsRead(intakeAskedOf(r))):{};
  const has=k=>k==='counterparty'?!!String(r.counterparty||'').trim():k==='folder'?!!r.folder:!!String(a[k]||P[k]||'').trim();
  const lbl=k=>{ const f=(intakeFormFields()||[]).find(x=>x&&x.key===k); return String((f&&f.label)||k).replace(/\s*\([^)]*\)\s*$/,''); };
  const known=IK_READY_KEYS.filter(has), missing=IK_READY_KEYS.filter(k=>!has(k));
  return { n:known.length, of:IK_READY_KEYS.length, missing:missing.map(lbl) };
}
/* the open requests this reader may draft: not drafted yet, live, never their own ask taken on themselves (an editor may
   still draft what they asked — intakeDraft lets them), the oldest first */
function intakeDraftable(){
  if(typeof canEdit!=='function'||!canEdit()) return [];
  return (_intake.list||[]).filter(r=>r&&!r._adv&&!r.contractId&&IK_LIVE.includes(r.status))
    .sort((a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||'')));
}
/* THE REQUEST A CONTRACT WAS DRAFTED FOR, or null (its contract named on the request, or the request on the contract) */
function intakeOfContract(c){
  if(!c) return null;
  return (_intake.list||[]).find(x=>x&&!x._adv&&((x.contractId&&String(x.contractId)===String(c.id))||(c.intakeRequestId&&String(x.id)===String(c.intakeRequestId))))||null;
}
/* ---- THE ASKER CONFIRMS BEFORE IT GOES OUT (owner's pick, 2 Dec 2026: "Hold, with send anyway") ----
   A contract drafted for a colleague's request waits for their Looks right before it goes to the other side: a hold
   on the Send screen's one list (contractReadiness), with its Send it anyway tick. Not where the asker sent it
   themselves, nor once they confirmed. Returns the sentence, or ''. */
function intakeSendHold(c){
  const r=intakeOfContract(c); if(!r||!r.by||!r.by.id) return '';
  const me=_ikMe(); if(me&&String(me.id)===String(r.by.id)) return '';
  const first=ikFirst(r.by.name)||i18t('ikn_back_them');
  const st=r.check&&r.check.state;
  if(st==='ok') return '';
  if(st==='sent') return i18t('ik_hold_waiting',{ first });
  if(st==='change') return i18t('ik_hold_change',{ first });
  return i18t('ik_hold_unsent',{ first });
}
/* ---- BACK TO THE PERSON WHO ASKED (user testing, 2 Dec 2026: "There's no deliver step") ----
   ONE reading of who may do what (the server asks the same: POST /api/intake/:id/check and …/check/answer):
   the asker answers what was sent them; an editor who is not the asker sends a drafted request's draft to them. */
const intakeCheckAsk = r => !!(r && r.check && r.check.state === 'sent' && iknByMe(r));
const intakeCheckMaySend = (r, may) => !!(r && may && !iknByMe(r) && r.contractId && ['drafted', 'done'].includes(r.status)
  && !(r.check && r.check.state === 'sent'));
/* the rows that wait on the reader: an answer they owe (asker), a change asked of what they sent (sender) */
function intakeCheckRows(){
  const me = _ikMe(); if (!me || me.id == null) return [];
  return (_intake.list || []).filter(r => r && r.check && (
      (r.check.state === 'sent' && r.by && String(r.by.id) === String(me.id))
      || (r.check.state === 'change' && r.check.by && String(r.check.by.id) === String(me.id))))
    .map(r => Object.assign({}, r, { _check: r.check.state === 'sent' ? 'ask' : 'change' }))
    /* a question waits on the person who asked, until they answer it */
    .concat((_intake.list || []).filter(r => r && r.question && !r.question.answeredAt && r.by && String(r.by.id) === String(me.id))
      .map(r => Object.assign({}, r, { _check: 'q' })));
}
const intakeAskMay = (r, may) => !!(r && may && !iknByMe(r) && ['open', 'accepted', 'drafted'].includes(r.status) && !(r.question && !r.question.answeredAt));
function intakeAskOpen(id){
  const r = (_intake.list || []).find(x => x && String(x.id) === String(id)); if (!r || typeof lgpOpen !== 'function') return;
  const first = ikFirst(r.by && r.by.name) || i18t('ikn_back_them');
  const R = intakeReadiness(r);
  const ph = R && R.missing.length ? i18t('ikn_ask_ph_missing', { list: R.missing.slice(0, 3).join(', ') }) : i18t('ikn_askq_ph');
  lgpOpen({ id: 'ik-ask', title: i18t('ikn_ask_t', { first }), sub: i18t('ikn_ask_s'),
    html: `<label class="lgp-row"><span class="lgp-l">${esc(i18t('ikn_ask_l'))}</span><textarea id="ik-ask-q" rows="3" maxlength="2000" data-need placeholder="${esc(ph)}"></textarea></label>`,
    primary: { label: i18t('ikn_ask_go'), attr: 'id="ik-ask-go"' }, cancelAttr: 'data-dlg-cancel' });
  document.getElementById('ik-ask-go')?.addEventListener('click', async ev => {
    const q = String((document.getElementById('ik-ask-q') || {}).value || '').trim(); if (!q){ toast(i18t('srv_ik_ask_write'), 'warn'); return; }
    const b = ev.currentTarget; if (b.disabled) return; b.disabled = true; /* the button held before the wait (fresh-eyes check, 3 Dec 2026): ev.currentTarget is null after an await */
    try { await api('intake/' + encodeURIComponent(r.id) + '/ask', 'POST', { question: q }); closeModal(); await loadIntake(); renderIntake(); toast(i18t('ikn_ask_sent', { first }), 'ok'); }
    catch (e){ b.disabled = false; toast((e && e.message) || i18t('ik_failed'), 'err'); }
  });
}
function intakeAnswerOpen(id){
  const r = (_intake.list || []).find(x => x && String(x.id) === String(id)); if (!r || !r.question || typeof lgpOpen !== 'function') return;
  lgpOpen({ id: 'ik-ans', title: i18t('ikn_ans_t'), sub: r.question.q,
    html: `<label class="lgp-row"><span class="lgp-l">${esc(i18t('ikn_ans_l'))}</span><textarea id="ik-ans-a" rows="3" maxlength="2000" data-need placeholder="${esc(i18t('ikn_ans_ph'))}"></textarea></label>`,
    primary: { label: i18t('ikn_ans_go'), attr: 'id="ik-ans-go"' }, cancelAttr: 'data-dlg-cancel' });
  document.getElementById('ik-ans-go')?.addEventListener('click', async ev => {
    const a = String((document.getElementById('ik-ans-a') || {}).value || '').trim(); if (!a){ toast(i18t('srv_ik_ans_write'), 'warn'); return; }
    const b = ev.currentTarget; if (b.disabled) return; b.disabled = true; /* the button held before the wait (fresh-eyes check, 3 Dec 2026): ev.currentTarget is null after an await */
    try { await api('intake/' + encodeURIComponent(r.id) + '/ask/answer', 'POST', { answer: a }); closeModal(); await loadIntake(); renderIntake(); toast(i18t('ikn_ans_done'), 'ok'); }
    catch (e){ b.disabled = false; toast((e && e.message) || i18t('ik_failed'), 'err'); }
  });
}
function intakeCheckSend(id){
  const r = (_intake.list || []).find(x => x && String(x.id) === String(id)); if (!r) return;
  /* NOTHING LEAVES BEFORE JAMBO HAS READ IT (owner, 2 Dec 2026): asked before the door opens (readGateAsk) */
  const rgC = r.contractId && typeof getContract === 'function' ? getContract(r.contractId) : null;
  if (rgC && !intakeCheckSend._ok && typeof readGateOn === 'function' && readGateOn(rgC)){ readGateAsk(rgC).then(ok => { if (ok){ intakeCheckSend._ok = true; try { intakeCheckSend(id); } finally { intakeCheckSend._ok = false; } } }).catch(err => globalThis.hatiQuiet?.('views/intake:intakeCheckSend', err)); return; }
  const first = ikFirst(r.by && r.by.name) || i18t('ikn_back_them');
  if (typeof lgpOpen !== 'function') return;
  lgpOpen({ id: 'ik-check', title: i18t('ikn_check_t', { first }), sub: i18t('ikn_check_s'),
    html: `<label class="lgp-row"><span class="lgp-l">${esc(i18t('ikn_check_note'))}</span><textarea id="ik-check-note" rows="4" maxlength="2000" placeholder="${esc(i18t('ikn_check_note_ph'))}"></textarea></label>`,
    primary: { label: i18t('ikn_check_send', { first }), attr: 'id="ik-check-go"' }, cancelAttr: 'data-dlg-cancel' });
  document.getElementById('ik-check-go')?.addEventListener('click', async ev => {
    const b = ev.currentTarget; if (b.disabled) return; b.disabled = true;
    if (typeof busySet === 'function') busySet(b, i18t('ikn_check_sending'));
    try {
      const out = await api('intake/' + encodeURIComponent(r.id) + '/check', 'POST', { note: (document.getElementById('ik-check-note') || {}).value || '' });
      closeModal(); await loadIntake(); renderIntake();
      const m = out && out.mail;
      toast(m && !m.emailSent ? i18t('ikn_check_sent_nomail', { first }) : i18t('ikn_check_sent', { first }), m && !m.emailSent ? 'warn' : 'ok');
    } catch (e){ b.disabled = false; toast((e && e.message) || i18t('ik_failed'), 'err'); }
  });
}
async function intakeCheckAnswer(id, ok){
  const r = (_intake.list || []).find(x => x && String(x.id) === String(id)); if (!r) return;
  const send = async note => {
    try {
      await api('intake/' + encodeURIComponent(r.id) + '/check/answer', 'POST', { ok, note: note || '' });
      await loadIntake(); renderIntake();
      toast(i18t(ok ? 'ikn_ans_ok_done' : 'ikn_ans_change_done'), 'ok');
      return true;
    } catch (e){ toast((e && e.message) || i18t('ik_failed'), 'err'); return false; }
  };
  if (ok) return send('');
  if (typeof lgpOpen !== 'function') return;
  lgpOpen({ id: 'ik-change', title: i18t('ikn_change_t'), sub: i18t('ikn_change_s'),
    html: `<label class="lgp-row"><span class="lgp-l">${esc(i18t('ikn_change_l'))}</span><textarea id="ik-change-note" rows="4" maxlength="2000" data-need placeholder="${esc(i18t('ikn_change_ph'))}"></textarea></label>`,
    primary: { label: i18t('ikn_change_go'), attr: 'id="ik-change-go"' }, cancelAttr: 'data-dlg-cancel' });
  document.getElementById('ik-change-go')?.addEventListener('click', async ev => {
    const note = String((document.getElementById('ik-change-note') || {}).value || '').trim();
    if (!note){ toast(i18t('ikn_change_say'), 'warn'); return; }
    const b = ev.currentTarget; if (b.disabled) return; b.disabled = true; /* the button held before the wait (fresh-eyes check, 3 Dec 2026): ev.currentTarget is null after an await */
    if (await send(note)) closeModal(); else b.disabled = false;
  });
}
async function intakePatch(id, body){
  try{
    await api('intake/'+encodeURIComponent(id),'PATCH',body);
    await loadIntake(); renderIntake();
    return true;
  }catch(e){ toast((e&&e.message)||i18t('ik_failed'),'err'); return false; }
}
/* HOLDING A REQUEST IS SOMETHING YOU DO. Pressing it again puts it back down,
   so the one control is both halves and there is no way to leave a row held by
   somebody who has stopped working on it without a way to say so. The STATUS
   is carried through unchanged — this call is about who holds it, not about
   where it has got to. */
async function intakePick(id){
  const r=(_intake.list||[]).find(x=>x.id===id); if(!r) return;
  const me=currentUser(); if(!me) return;
  const mine=!!(r.assignee&&r.assignee.id===me.id);
  /* ---- A REQUEST A COLLEAGUE HOLDS IS TAKEN OVER, AND THAT ASKS FIRST
     (Young ruled 26 Sep 2026, the first of the three rulings) ----
     "Pick it up" on a row somebody else was holding moved it to the presser
     in silence — the colleague found out, if at all, from the queue. It is
     named for what it does now, and it asks. */
  if(!mine && r.assignee && r.assignee.id) return intakeTakeOver(id);
  if(await intakePatch(id,{ status:r.status, assignee: mine?'':me.id }))
    toast(mine?i18t('ik_dropped'):i18t('ik_picked'),'ok');
}
/* THE WORD ON THE ONE CONTROL: pick it up, put it down, or take it over. One
   reading, asked by the row and by the panel. */
/* ONE READING of who may take a request: an editor, never the person who asked it (the server asks the same) */
function intakeMayTake(r, may){ return !!(may && r && !ikIsMine(r)); }
function intakePickLabel(r){
  const me=(typeof currentUser==='function')?currentUser():null;
  if(r&&r.assignee&&r.assignee.id&&me&&r.assignee.id===me.id) return i18t('ik_act_drop');
  if(r&&r.assignee&&r.assignee.id) return i18t('ik_act_take');
  return i18t('ik_act_pick');
}
async function intakeTakeOver(id){
  const r=(_intake.list||[]).find(x=>x.id===id); if(!r) return;
  const me=currentUser(); if(!me) return;
  const holder=String((r.assignee&&r.assignee.name)||'').trim();
  const first=holder.split(/\s+/)[0]||holder;
  const ok=(typeof confirmDialog!=='function')?true:await confirmDialog({
    title:i18t('ik_take_title',{first}),
    message:i18t('ik_take_msg',{holder,title:r.title||''}),
    confirmLabel:i18t('ik_act_take') });
  if(!ok) return;
  if(await intakePatch(id,{ status:r.status, assignee:me.id }))
    toast(i18t('ik_taken',{first}),'ok');
}
/* A PROMISED DATE IS A PROMISE, so a person types it. HaTi proposes nothing
   here — not a working-day estimate, not a median, not a road-based guess —
   because the moment it did, the column would stop being a commitment and
   start being a forecast somebody else has to live with. */
async function intakePromiseAsk(id){
  const r=(_intake.list||[]).find(x=>x.id===id); if(!r) return;
  const said=await promptDialog({ title:i18t('ik_promise_title'),
    message:i18t('ik_promise_msg'), value:String(r.promisedAt||'').slice(0,10), date:true, min:(typeof todayISO==='function')?todayISO():'',
    confirmLabel:i18t('ik_act_promise'), cancelLabel:i18t('act_cancel') });
  if(said==null) return;
  const d=String(said||'').trim();
  if(d && !/^\d{4}-\d{2}-\d{2}$/.test(d)){ toast(i18t('ik_promise_bad'),'err'); return; }
  if(await intakePatch(id,{ status:r.status, promisedAt:d }))
    toast(d?i18t('ik_promised'):i18t('ik_promise_cleared'),'ok');
}
/* The link is COPIED rather than opened: the person who needs it is not the
   person pressing the button. */
async function intakeTrackCopy(id){
  const r=(_intake.list||[]).find(x=>x.id===id); if(!r) return;
  const url=intakeTrackUrl(r);
  if(!url){ toast(i18t('ik_track_none'),'warn'); return; }
  try{ await navigator.clipboard.writeText(url); toast(i18t('ik_track_copied'),'ok'); }
  catch(_){ globalThis.hatiQuiet?.('views/intake:intakeTrackCopy (1)', _); try{ window.open(url,'_blank'); }catch(__){ globalThis.hatiQuiet?.('views/intake:intakeTrackCopy (2)', __); toast(url,'warn'); } }
}

Object.assign(window,{ikPlace,iknPanelLs,iknHandOn,iknAdvAbout,iknTitleOf,iknRows,ikPlacePut,iknTabSet,ikWithListHtml,ikFilesCellHtml,INTAKE_STATUS,IK_LIVE,IK_ROADS,IK_TONE,IK_MEDIAN_MIN,IK_STOPPED,
  ikKnownCounterparty,intakeRoad,intakeStoppedAt,intakeMinutes,
  intakeMedianDays,intakePromise,intakePastDue,intakeTrackUrl,intakeLanes,intakeLaneFor,
  intakeRefresh,intakeSweepStart,IK_SWEEP_MS,intakeFormFields,ikFieldHtml,ikFieldId,intakeTitleFrom,intakeHoldDraft,intakeHeldDraft, intakeHeldBy,intakeTakeDraft,IK_BUILD_KEY,intakeBuildStart,intakeBuildBind,intakeBuildingFor,intakeBuildDone,intakeById,ikFirst,iknMovedSet,iknMovedHtml,IKN_MOVED_MS,intakeClaimDraft,intakeAskedOf,intakeDraftable,IK_READY_KEYS,intakeReadiness,intakeAskMay,intakeAskOpen,intakeAnswerOpen,IK_TARGET_DEFAULT,intakeTargets,intakeStageOf,intakeLateHeldRows,intakeOfContract,intakeSendHold,intakeWordsFill,intakeFitFolder,intakeMayTake,intakeCheckAsk,intakeCheckMaySend,intakeCheckRows,intakeCheckSend,intakeCheckAnswer,intakeNoFitAsk,intakeOpenHeld,IK_NOFIT_WAYS,intakeContractSent,intakeGoTo,intakeLinkGo,intakeAlertRows,intakeLaneDraftRows,intakeLaneArrivals,ikShelfOf,IK_HOLD_AFTER_CREATE_MS,ikClockHtml,ikFactHtml,intakePick,intakePromiseAsk,intakeTrackCopy,intakePatch,
  intakeMine,intakeQueue,intakeCount,loadIntake,
  intakeStatusKey,intakePickLabel,intakeTakeOver,intakeStage,intakeFinishedThisMonth,intakePromiseSay,
  ikPaintHead,ikAfterRender,renderIntakeInspector,ikPanelOpts,ikAdvicePanelOpts,ikAdviceRows,ikFilesHtml,intakeFileGet,IK_FILES_MAX,IK_FILE_MAX_MB,ikActs,ikStatusSay,ikFilters,
  IK_V_TEAM,IK_V_ASKER,IK_DEF,IK_CHIPS,IK_GROUPS,ikPassView,ikPassChips,ikSort,ikAgeWords,ikTookWords,ikDay,
  openIntakeForm,intakeAnswerLine,openIntakeTracker,intakeDraft,intakeSetStatus,renderIntake,ikRowHtml,
  ikFitOf,ikFitHtml,ikTeamPanelOpts,ikCpHtml,ikCpNdaWords,ikWithRowHtml,ikAskedHtml,ikHeadPillsHtml,ikJlSay,ikRoadShown,ikRoadHtml,ikLaneChipHtml,ikWithCellHtml,
  IK_SEAT,IK_CARD_WORDS,ikTabViews,ikHeadMoved,ikColDefs,ikLhRegister,ikPaintRows,ikRepaint,
  RQ_KINDS,RQ_KIND_VIEW,rqKindCounts,requestsDoorCount,rqKindTabsHtml,rqPaintKindCounts,rqKindTabsWire,
  _intakeState:_intake});
