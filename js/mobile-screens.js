/* ============================================================================
   THE PHONE — Home, Contracts, Approvals, Portfolio.

   Read js/mobile.js first: it owns the breakpoint, the shell and the rule that
   nothing in the phone computes anything for itself. This file is the four
   tabbed screens, and it keeps that rule strictly:

     · every figure on Home comes from hmDashSlices(), the same function the
       desktop dashboard reads
     · every row on Contracts comes from regFiltered(), the same function the
       desktop register reads, driven through the same regState() the desktop
       filters write to — so a stream filtered on the phone is still filtered
       when the window is widened
     · every approval comes from approvalState() and is decided by
       approveContract() / rejectApprovalStep(), which is where the rules about
       who may approve what actually live

   The one thing assembled here rather than upstream is the "Needs you" list,
   and it is assembled from slices that already exist — it decides nothing about
   what belongs on it beyond the order they are read in.
   ============================================================================ */

/* Slices, fetched once per paint. Wrapped because a phone can be looking at
   the app before the session has finished arriving, and a dashboard figure
   that throws should cost a card, not the whole screen. */
function mSlices(){
  try{ return (typeof hmDashSlices==='function') ? hmDashSlices() : null; }
  catch(e){ try{ console.error('[hati] phone could not read the dashboard figures', e); }catch(_){ globalThis.hatiQuiet?.('mobile-screens:mSlices', _);} return null; }
}

/* ------------------------------------------------------------------ HOME ---*/

/* WHAT NEEDS YOU, in the order a person would ask.

   Five kinds, each already computed by the dashboard for its own cards:
   approvals sitting on you, counterparties waiting on your answer, paper they
   declined, renewal decisions coming due, and reviews that have stopped moving.
   Nothing here decides what qualifies — each slice arrives already decided. */
function mNeedsYou(D){
  if(!D) return [];
  const out = [];
  /* ---- ONE FACT, ONE READING (flow rule 1, 9 Oct 2026) ----
     The rows the desktop's checklist and bell draw come from needsYouOf(c),
     every kind of them, and SEVERAL PER CONTRACT: this list used to keep one
     reason per contract and build its own, so a colleague's "look at this"
     vanished behind an approval on the same contract, and a note, a
     suggestion, a review or a request to join never showed at all. The words
     are the inspector's own (insNeedWords). The phone's older slices below
     stay for what needsYouOf does not carry — their redlines waiting, paper
     they declined, a review gone quiet — and a contract repeats only where
     the REASON differs. */
  const seen = new Set();
  const push = (c, kind, dot, reason, tone) => {
    if(!c || !reason) return;
    const k = c.id + '|' + kind;
    if(seen.has(k)) return;
    seen.add(k);
    out.push({ c, kind, dot, reason, tone });
  };
  const TONE = { ruby:['var(--st-ruby-dot)','var(--st-ruby-fg)'], amber:['var(--st-amber-dot)','var(--st-amber-fg)'],
    green:['var(--st-green-dot)','var(--st-green-fg)'], quiet:['var(--st-green-dot)','var(--color-neutral-600)'] };
  const had = c => out.some(r => r.c === c);

  /* An approval first, in the phone's own words: its row opens the phone's
     Approvals card, so "the pack is on the Signing tab" would name a tab the
     phone does not have. needsYouOf's own approval row (below) then repeats
     nothing. */
  (D.myApprovals||[]).filter(x=>x.mine).forEach(x=>{
    /* Off the ROW, not the trail — HEAVY strips `audit` in server mode, so this
       silently dropped the name on every real workspace. Same reading as the
       Approvals card below. */
    const whoName = (typeof contractOwnerName==='function') ? contractOwnerName(x.c) : null;
    push(x.c, 'approval', 'var(--st-amber-dot)',
      i18t('m_waiting_your_approval') + (whoName?i18t('m_requested_by',{who:whoName}):''), 'var(--st-amber-fg)');
  });

  if(typeof needsYouOf==='function'){
    (D.cs||[]).forEach(c=>{
      let items=[]; try{ items = needsYouOf(c)||[]; }catch(_){ globalThis.hatiQuiet?.('mobile-screens:mNeedsYou (1)', _); items=[]; }
      items.forEach(it=>{
        let w=null; try{ w = (typeof insNeedWords==='function') ? insNeedWords(c, it) : null; }catch(_){ globalThis.hatiQuiet?.('mobile-screens:mNeedsYou (2)', _); w=null; }
        const title = (w && w.title) || '';
        const line = (w && w.plain && it.kind!=='approval') ? title + ' · ' + w.plain : title;
        const t = it.urgent ? TONE.ruby : it.kind==='sign' ? TONE.green : it.kind==='renewal' ? TONE.quiet : TONE.amber;
        push(c, it.kind, t[0], line, t[1]);
      });
    });
  }

  /* ---- THEY HAVE BEEN WAITING ON US (the owner's list, 27 Sep 2026) ----
     Home's first decision on the desktop — a negotiation where the other side
     has waited past the standard — was not on the phone at all. The same slice
     (hmDashSlices' myStaleDesks, the desk's own reading), in the same words. */
  (D.myStaleDesks||[]).forEach(x=>{
    const st = x.stale||{};
    push(x.c,'quiet','var(--st-amber-dot)',
      i18t('dk_stale_card',{who:x.c.counterparty||i18t('home_no_counterparty')})+((window.deskWaitDays&&deskWaitDays(st)!=null)?' · '+i18t('dk_stale_tag',{n:deskWaitDays(st)}):''),
      'var(--st-amber-fg)');
  });

  /* The counterparty is waiting on an answer. wsNextAction is the authority on
     whether that is true — the same authority the desktop's own action bar
     uses — so the phone cannot come to a different conclusion about whose turn
     it is than the contract page does. */
  (D.cs||[]).forEach(c=>{
    if(c.status==='Signed'||c.status==='Declined') return;
    let na=null; try{ na = (typeof wsNextAction==='function') ? wsNextAction(c) : null; }catch(_){ globalThis.hatiQuiet?.('mobile-screens:mNeedsYou (3)', _); na=null; }
    if(na && na.kind==='review-changes') push(c,'redlines','var(--st-amber-dot)', na.guide, 'var(--st-amber-fg)');
    else if(na && (na.kind==='sign'||na.kind==='sign-scroll')) push(c,'sign','var(--st-green-dot)', na.guide, 'var(--st-green-fg)');
  });

  /* The two weak reasons stay one per contract, as they always were: a
     contract already on this list for something to do is not repeated for
     having gone quiet. */
  (D.cs||[]).filter(c=>c.status==='Declined').forEach(c=>{
    if(had(c)) return;
    push(c,'declined','var(--st-ruby-dot)',i18t('m_declined_read_reason'),'var(--st-ruby-fg)');
  });

  (D.decisions||[]).forEach(x=>{
    push(x.c,'renewal','var(--st-green-dot)',
      x.d===0?i18t('m_renewal_due_today'):i18tn('m_renewal_due_in',x.d,{n:x.d}), 'var(--color-neutral-600)');
  });

  (D.waitingLongest||[]).filter(x=>x.idle>14).forEach(x=>{
    if(had(x.c)) return;
    push(x.c,'idle','var(--st-amber-dot)',i18tn('m_in_review_no_movement',x.idle,{n:x.idle}),'var(--color-neutral-600)');
  });

  return out;
}

/* The four-to-eleven metric tiles, two across.

   THE READER'S OWN CHOICE, NOT A FIXED FOUR. The design this screen was drawn
   from shows exactly four tiles, hard-coded. The desktop lets you pick from
   eleven and remembers the pick per person — and a phone that ignored that pick
   would be a phone showing you somebody else's dashboard. So it reads
   currentKpiSel(), the same preference, from the same place, and the gear opens
   the same catalogue as a sheet. Two across at 320px, so the figure and its
   caption both fit; the list simply runs on down the page past four. */
function mKpiHtml(D){
  if(!D) return '';
  const sel = (typeof currentKpiSel==='function' ? currentKpiSel() : []).filter(id=>D.KPI_CATALOG[id]);
  if(!sel.length) return '';
  /* ROUND 6: one ink for every figure (no coloured tiles) */
  const cards = sel.map(id=>{
    const k = D.KPI_CATALOG[id];
    return `<button class="m-kpi" data-m-kpi="${id}">
      <span class="m-kpi-label">${mEsc(k.label)}</span>
      <span class="m-kpi-val">${k.val}</span>
      <span class="m-kpi-sub">${k.delta}</span>
      ${''/* THE PAYMENT-TERMS SPLIT RIDES TOO (the owner's list, 27 Sep 2026): the
             tile's one number carries two directions and only the sub-line says
             which is which (home.js, payterms). Drawn where a tile has one and
             says something the count does not — the split, not a second count. */}
      ${id==='payterms'&&k.sub?`<span class="m-kpi-sub">${mEsc(k.sub)}</span>`:''}
    </button>`;
  }).join('');
  return `<div class="m-kpi-grid">${cards}</div>`;
}

/* ---- THE PHONE'S HOME, THE NEW LOOK (round 8, second half; the review room's drawing, behind the admin's own switch) ----
   The computer's new Home, phone-shaped: the greeting, its one sentence, and THE ONE DESK (ndRead, ordered by cn2Rows)
   — each row the agreement, then how late or when, the other side, and the paper's own words where they are known
   (cn2QuoteHtml), one word at the right for the act. NOTHING IS COUNTED HERE: the sentence reads the rows drawn. A row
   opens its contract (the phone's one door, data-m-open); a row about no one contract is drawn read-only, "Open on the
   computer" (mNlLooseRowOf; owner, 30 Nov 2026). The ask
   box is Jambo's, under the list as drawn; Portfolio and More stay below it. */
function mNlOn(){ return typeof window.newLookOn==='function' && !!window.newLookOn(); }
function mNlRowOf(x){
  const r = x.r;
  /* EVERY ROW ABOUT ONE CONTRACT IS DRAWN (Deep Check FE29-1, fresh eyes): a bell signal of its own (r.al — "they are
     ready to sign", an approval refused, a duty late), a piece Jambo prepared that names its contract by id only, and an
     alert of yours that fired on a contract were dropped here, so the phone's Home said less than the computer's */
  const byId = id => (id != null && id !== '' && typeof getContract==='function') ? (getContract(String(id)) || null) : null;
  const c = (r.y && r.y.x && r.y.x.c) || (r.it && (r.it.c || byId(r.it.cid))) || (r.bundle && r.bundle[0] && r.bundle[0].x && r.bundle[0].x.c)
    || (r.al && byId(r.al.id)) || (r.y && r.y.hit && byId(r.y.hit.cid)) || null;
  if(typeof ndParts!=='function') return null;
  let P = null; try{ P = ndParts(r); }catch(_){ globalThis.hatiQuiet?.('mobile-screens:mNlRowOf (1)', _); P = null; }
  if(!P) return null;
  if(!c) return mNlLooseRowOf(x, P);
  const jb = r.g==='jambo';
  const head = r.bundle ? P.title : (P.name || c.name || (window.contractRef?contractRef(c):c.id));
  const party = r.bundle ? P.deal : (P.party || ((typeof cParty==='function'?cParty(c):c.counterparty)||''));
  const what = jb ? String(P.line||P.read||'').replace(/<[^>]*>/g,'') : (P.name ? P.title : P.deal);
  const when = P.when ? `<span class="${P.late?'m-nl-late':'m-nl-when'}">${mEsc(P.when)}</span> · ` : '';
  let q = ''; try{ q = (!jb && typeof cn2QuoteHtml==='function') ? cn2QuoteHtml(r) : ''; }catch(_){ globalThis.hatiQuiet?.('mobile-screens:mNlRowOf (2)', _); q = ''; }
  const word = String(i18t('nd_btn_'+(jb?'review':P.btn)) || i18t('nd_btn_open')).replace(/\u2026$/,'');
  return { k:x.k, html: `<button class="m-nl-row" data-m-open="${mEsc(c.id)}">
      <span class="m-nl-main"><span class="m-nl-nm">${mEsc(head)}</span>
        <span class="m-nl-ln">${when}${mEsc(party)}${what&&!r.bundle?' · '+mEsc(what):''}${q}</span></span>
      <span class="m-nl-act">${mEsc(word)}</span></button>` };
}
/* ---- A ROW ABOUT NO ONE CONTRACT IS DRAWN TOO, READ-ONLY (owner's decision, 30 Nov 2026; reverses round 8's "a row
   about no one contract is left to the computer", Deep Check R29 fresh eyes) ----
   Your own note falling due, a request, the company's admin row, a look change to approve, the week ahead Jambo
   prepared, a watch of yours that fired: the computer's Needs you lists them (ndRead, the same walls — a Viewer gets
   only their own note and watch), so the phone's Home says them too, in the same words (ndParts). The phone has no
   page for any of them and files nothing, so the row is no button: it says "Open on the computer" where its act
   word would stand. No new phone pages. */
function mNlLooseRowOf(x, P){
  const r = x.r, jb = r.g==='jambo';
  const head = P.name || P.title || '';
  const what = jb ? String(P.deal||P.line||P.read||'').replace(/<[^>]*>/g,'') : (P.name ? P.title : P.deal);
  /* the wait said once: where the row's own words already carry it ("first 4 Dec", "due today"), not said again */
  const when = P.when && ![what, head].some(t => String(t||'').toLowerCase().includes(String(P.when).toLowerCase())) ? `<span class="${P.late?'m-nl-late':'m-nl-when'}">${mEsc(P.when)}</span>` : '';
  const ln = [when, what ? mEsc(what) : ''].filter(Boolean).join(' · ');
  if(!head && !ln) return null;
  return { k:x.k, html: `<div class="m-nl-row is-ro" data-m-nl-ro="${mEsc(r.key||'')}">
      <span class="m-nl-main"><span class="m-nl-nm">${mEsc(head)}</span>${ln?`<span class="m-nl-ln">${ln}</span>`:''}</span>
      <span class="m-nl-act is-ro">${mEsc(i18t('m_nl_on_computer'))}</span></div>` };
}
function mHomeNlHtml(){
  let L = [];
  try{ L = (typeof ndRead==='function' && typeof cn2Rows==='function') ? cn2Rows(ndRead()) : []; }catch(_){ globalThis.hatiQuiet?.('mobile-screens:mHomeNlHtml', _); L = []; }
  const rows = L.map(x=>({ x, row: mNlRowOf(x) })).filter(y=>y.row);
  const say = typeof cn2Say==='function' ? cn2Say(rows.map(y=>y.x)) : '';
  const greet = typeof cn2Greet==='function' ? cn2Greet() : '';
  return `<div class="m-scroll m-nl-home">
      <h1 class="m-nl-hello">${mEsc(greet)}</h1>
      <p class="m-nl-say">${mEsc(say)}</p>
      <div class="m-nl-list">${rows.length ? rows.map(y=>y.row.html).join('') : `<p class="m-nl-none">${mEsc(i18t('m_nothing_needs_you'))}</p>`}</div>
      <form class="m-ask m-nl-ask" data-m-ask role="search"><input id="m-ask" type="text" enterkeyhint="send" autocomplete="off" placeholder="${mEsc(i18t('m_ask_ph'))}" aria-label="${mEsc(i18t('m_ask_ph'))}"></form>
      <div class="m-card m-list m-nl-more">
        <button class="m-row" data-m-act="portfolio"><span style="flex:1">${i18t('m_portfolio')}</span>${M_CHEV}</button>
        <button class="m-row" data-m-act="more"><span style="flex:1">${i18t('m_more')}</span>${M_CHEV}</button>
      </div>
    </div>`;
}
function mHomeHtml(){
  if(mNlOn()) return mHomeNlHtml();
  const D = mSlices();
  const needs = mNeedsYou(D);
  const expiring = (D && D.expiring) || [];

  /* ROUND 6 (owner's yes, 24 Oct 2026; the computer's Home on the phone): Needs you is ONE quiet list — the
     agreement first, its number, the other side and the ask in grey, and one short word for the act (the
     computer's nd_btn_* words); no dot, no coloured sentence. The whole row stays the one door. */
  const M_ACT_WORD = { approval:'nd_btn_approve', sign:'nd_btn_sign', redlines:'nd_btn_review', review:'nd_btn_review',
    renewal:'nd_btn_decide', details:'nd_btn_fill', note:'nd_btn_answer', 'note-mine':'nd_btn_answer', ask:'nd_btn_answer' };
  const needsHtml = needs.length ? `
    <div class="m-lbl m-needs-h">${i18t('m_waiting_on_you',{n:needs.length})}</div>
    <div class="m-card m-list m-needs">
      ${needs.map(n=>`
        <button class="m-row" data-m-open="${mEsc(n.c.id)}" data-m-need="${mEsc(n.kind||'')}">
          <span style="flex:1;min-width:0">
            <span class="m-row-name">${mEsc(n.c.name||(window.contractRef?contractRef(n.c):n.c.id))}</span>
            <span class="m-row-sub">${window.refHtml?refHtml(n.c)+' · ':''}${mEsc((typeof cParty==='function'?cParty(n.c):n.c.counterparty)||i18t('home_no_counterparty_yet'))} · ${mEsc(n.reason)}</span>
          </span>
          <span class="m-act-word">${mEsc(i18t(M_ACT_WORD[n.kind]||'nd_btn_open'))}</span>
        </button>`).join('')}
    </div>` : `
    <div class="m-card" style="margin:0 var(--s-4);padding:30px 20px;text-align:center">
      <div style="font-size:18px;font-weight:var(--w-strong)">${i18t('m_nothing_needs_you')}</div>
      <div class="m-note" style="margin-top:var(--s-1)">${i18t('m_nothing_needs_sub')}</div>
    </div>`;

  const expHtml = expiring.length ? `
    <div class="m-lbl" style="margin:14px var(--s-4) 6px">${i18t('m_expiring_next')}</div>
    <div class="m-card m-list" style="margin:0 var(--s-4)">
      ${expiring.slice(0,6).map(x=>`
        <button class="m-row" data-m-open="${mEsc(x.c.id)}">
          <span style="flex:1;min-width:0">
            <span class="m-row-name" style="font-weight:var(--w-body)">${mEsc(x.c.name||(window.contractRef?contractRef(x.c):x.c.id))}</span>
            <span class="m-row-sub">${mEsc((typeof cParty==='function'?cParty(x.c):x.c.counterparty)||'—')}</span>
          </span>
          <span style="flex:none;font-size:var(--t-card);color:var(--color-neutral-600);white-space:nowrap">${mEsc(x.d===0?i18t('home_today'):i18t('cal_in_days',{n:x.d}))}</span>
        </button>`).join('')}
    </div>` : '';

  /* ROUND 6: it opens as the computer's Home does — "What do you need, Amina?" and the one ask box, which IS
     Jambo (its words go to his conversation, openAI); no floating button, no metric tiles (the Portfolio row
     below keeps the figures) */
  const me = (typeof currentUser==='function') ? currentUser() : null;
  const first = String((me&&me.name)||'').trim().split(/\s+/)[0] || i18t('home_greet_there');
  return `
    <div class="m-pagehead m-home-head">
      <div class="m-title">${mEsc(i18t('cn_hello',{name:first}))}</div>
    </div>
    <div class="m-scroll">
      <form class="m-ask" data-m-ask role="search"><input id="m-ask" type="text" enterkeyhint="send" autocomplete="off" placeholder="${mEsc(i18t('m_ask_ph'))}" aria-label="${mEsc(i18t('m_ask_ph'))}"></form>
      ${needsHtml}
      ${expHtml}
      <div class="m-card m-list" style="margin:14px var(--s-4) var(--s-6)">
        <button class="m-row" data-m-act="portfolio">
          <span style="flex:1;font-size:16px;font-weight:var(--w-body);color:var(--accent-ink-700)">${i18t('m_portfolio')}</span>
          <span style="font-size:var(--t-card);color:var(--color-neutral-600)">${i18t('m_figures_streams')}</span>
          ${M_CHEV}
        </button>
        <button class="m-row" data-m-act="more">
          <span style="flex:1;font-size:16px;font-weight:var(--w-body);color:var(--accent-ink-700)">${i18t('m_more')}</span>
          <span style="font-size:var(--t-card);color:var(--color-neutral-600)">${i18t('m_more_sub')}</span>
          ${M_CHEV}
        </button>
      </div>
    </div>`;
}

/* The metric catalogue as a sheet. Same eleven metrics, same one-must-stay
   floor, SAME CEILING OF FOUR, same saved preference as the desktop popover —
   it is the same functions underneath, wearing a shape a thumb can hit. The
   ceiling is KPI_MAX and is read, never repeated: a second copy of the number
   is a second thing to change. */
function mKpiSheetHtml(){
  const sel = (typeof currentKpiSel==='function') ? currentKpiSel() : [];
  const all = (typeof kpiCatalogOrder==='function') ? kpiCatalogOrder() : [];
  const max = (typeof KPI_MAX==='number') ? KPI_MAX : 4;
  const full = sel.length >= max;
  const rows = all.map(id=>{
    const on = sel.includes(id), shut = full && !on;
    /* A row that cannot be turned on goes quiet rather than staying bright and
       refusing on the tap — the same statement the desktop rows make. */
    return `<button class="m-row" data-m-kpi-toggle="${id}"${shut?' style="opacity:.45"':''}>
      <span style="flex:1;min-width:0"><span class="m-row-name" style="font-weight:var(--w-body)">${mEsc(KPI_META[id]||id)}</span></span>
      <span style="flex:none;width:22px;height:22px;border-radius:var(--radius);display:grid;place-items:center;border:1.5px solid ${on?'var(--accent-solid)':'var(--color-divider)'};background:${on?'var(--accent-solid)':'transparent'};color:#fff">
        ${on?`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`:''}
      </span>
    </button>`;
  }).join('');
  return `
    <div class="m-grab"></div>
    <div class="m-sheet-title">${i18t('m_show_metrics')}</div>
    <div class="m-sheet-note">${full?mEsc(i18t('m_max_metrics',{max})):i18t('m_same_choice')}</div>
    <div class="m-sheet-note" style="font-weight:var(--w-title)">${i18t('home_metrics_count',{n:sel.length,max})}</div>
    <div class="m-card m-list">${rows}</div>
    <button class="m-btn m-btn-quiet" style="margin-top:var(--s-3)" data-m-act="kpi-reset">${i18t('m_reset_four')}</button>
    <button class="m-btn m-btn-quiet" style="margin-top:var(--s-2)" data-m-act="close-sheet">${i18t('m_done')}</button>`;
}

/* ------------------------------------------------------------- CONTRACTS ---
   The register, filtered by the same state the desktop filters by. The chips
   are three groups on one scrolling line, hairline-separated: the four
   statuses, then the categories present in the book, then the value streams.
   Statuses write regState().stage, categories .category and streams .type —
   exactly what the desktop's own dropdowns write.

   Categories come BEFORE streams deliberately. Appended last they sat ten
   chips along, past every status and every folder, which is further than a
   thumb travels. */
/* ROUND 6 (owner's yes, 24 Oct 2026): the head says the book in numbers — "30 live · KES 817.70M" — live read
   as the computer's Contracts foot reads it (not archived, not closed, not an amendment), the value the Home
   figures' own total (mSlices), said only to a reader who may see values */
function mBookLine(){
  const all = state.contracts||[];
  const live = all.filter(c=>((typeof contractIsLive==='function')?contractIsLive(c):(c&&!c.archived&&c.status==='Signed'&&!c.parentId))).length;   // the ONE reading of live (contractIsLive)
  const D = (typeof mSlices==='function') ? mSlices() : null;
  const value = (D && D.money && typeof fmtMoneyShort==='function') ? fmtMoneyShort(D.m.totalValue) : '';
  return i18tn('ngl_n_live',live,{n:live.toLocaleString(jxLocale())}) + (value ? ' \u00b7 ' + value : '');
}
function mContractsHtml(){
  const R = (typeof regState==='function') ? regState() : { query:'', stage:'all', type:'all' };
  let rows = [];
  try{ rows = (typeof regFiltered==='function') ? regFiltered() : (state.contracts||[]); }
  catch(e){ globalThis.hatiQuiet?.('mobile-screens:mContractsHtml', e); rows = state.contracts||[]; }

  const STATUS_CHIPS = [
    { k:'all', get label(){ return i18t('m_all'); } },
    /* Getters like the 'all' chip above it: this table is rebuilt on every
       paint, but a plain string would still freeze the language of whichever
       paint happened to run first after a switch. */
    { k:'Draft', get label(){ return i18t('m_chip_drafting'); } },
    { k:'Under Review', get label(){ return i18t('m_chip_in_review'); } },
    { k:'Signed', get label(){ return i18t('m_chip_executed'); } },
    { k:'Declined', get label(){ return i18t('m_chip_closed'); } },
  ];
  /* The same filter the desktop register applies to its stream tabs. The rows
     below already come from regFiltered(), which drops out-of-reach streams —
     without this the phone offered chips that could only ever return nothing. */
  const streams = (typeof visibleFolders==='function')
    ? visibleFolders().map(f=>f.id)
    : Object.keys((typeof FOLDERS==='object'&&FOLDERS)||{});
  const statusChips = STATUS_CHIPS.map(c=>`
    <button class="m-chip${R.stage===c.k?' on':''}" data-m-stage="${mEsc(c.k)}">${mEsc(c.label)}</button>`).join('');
  const streamChips = streams.map(f=>`
    <button class="m-chip${R.type===f?' on':''}" data-m-stream="${mEsc(f)}">
      <span class="m-chip-dot" style="background:${(typeof folderColor==='function')?folderColor(f):'var(--color-neutral-400)'}"></span>${mEsc(FOLDERS[f].name)}
    </button>`).join('');
  /* Category chips, but only the ones this book actually contains. The desktop
     can afford to list all eight in a dropdown; eight more chips on a phone,
     six of them matching nothing, is a row nobody scrolls. One category is not
     a filter either — it selects everything — so the group only appears once
     there is a choice to make. */
  const present = [];
  (state.contracts||[]).forEach(c=>{ const k=(c.metadata&&c.metadata.category)||'';
    if(k && present.indexOf(k)<0) present.push(k); });
  const catOrder = (typeof regCategories==='function') ? regCategories() : [];
  present.sort((a,b)=>catOrder.indexOf(a)-catOrder.indexOf(b));
  const catChips = present.length>1 ? present.map(k=>`
    <button class="m-chip${R.category===k?' on':''}" data-m-cat="${mEsc(k)}">${mEsc(
      (typeof regCatLabel==='function')?regCatLabel(k):k)}</button>`).join('') : '';

  const total = (state.contracts||[]).length;
  const list = rows.length ? `
    <div class="m-card m-list" style="margin:var(--s-4)">
      ${rows.map(c=>`
        <button class="m-reg-row" data-m-open="${mEsc(c.id)}">
          <span style="display:flex;align-items:flex-start;gap:var(--s-2)">
            <span style="flex:1;min-width:0;font-size:16px;font-weight:var(--w-strong);line-height:1.3">${mEsc(c.name||(window.contractRef?contractRef(c):c.id))}</span>
            ${mPill(c)}
          </span>
          <span class="m-row-sub">${window.refHtml?refHtml(c)+' · ':''}${mEsc((typeof cParty==='function'?cParty(c):c.counterparty)||i18t('home_no_counterparty_yet'))}</span>
          <span style="display:flex;gap:10px;margin-top:5px;font-size:var(--t-card)">
            <span style="font-weight:var(--w-strong)">${mEsc(mMoney(c))}</span>
            ${''/* ROUND 6: no date, no dash */}${(e=>e&&e!=='\u2014'?`<span style="color:var(--color-neutral-600)">${mEsc(e)}</span>`:'')(mExpiry(c))}
          </span>
        </button>`).join('')}
    </div>
    <div style="padding:0 var(--s-4) var(--s-6);text-align:center;font-size:var(--t-card);color:var(--color-neutral-600)">
      ${rows.length===total ? i18t('m_showing_all',{n:total}) : i18t('m_n_of_total_match',{n:rows.length,total})}
      ${''/* A NAMED SET CARRIES ITS WAY BACK (26 Sep 2026): a Home tile can
            now narrow this list to exactly the contracts behind its number,
            and a chip cannot undo that — so where one is in force its name is
            said and the way out is beside it. */}
      ${(typeof regState==='function' && regState().only) ? `<div style="margin-top:var(--s-2)">${mEsc(regState().only.label||'')}</div><button class="m-btn m-btn-quiet" style="margin-top:var(--s-2)" data-m-act="clear-filters">${i18t('m_clear_all_filters')}</button>` : ''}
    </div>`
  : `
    <div class="m-card" style="margin:var(--s-4);padding:34px 20px;text-align:center">
      <div style="font-size:16px;font-weight:var(--w-strong)">${mEsc(i18t(total?'reg_none_match':'pf_empty_title'))}</div>
      ${''/* the way in is said only to who has the + button (a Viewer has none) */}${(total||typeof canEdit!=='function'||canEdit())?`<div class="m-note" style="margin-top:var(--s-1)">${mEsc(i18t(total?'reg_widen':'m_start_from_template'))}</div>`:''}
      ${total?`<button class="m-btn m-btn-quiet" style="margin-top:14px" data-m-act="clear-filters">${i18t('m_clear_all_filters')}</button>`:''}
    </div>`;

  return `
    <div class="m-pagehead" style="padding-bottom:0">
      <div style="display:flex;align-items:flex-start;gap:var(--s-2);margin-bottom:10px">
        <div style="flex:1;min-width:0">
          <div class="m-title" style="margin-top:0">${i18t('m_contracts')}</div>
          <div class="m-sub">${mEsc(mBookLine())}</div>
        </div>
        ${''/* NO DRAFTING DOOR FOR A VIEWER (Deep Check R21-F3, fresh eyes): the desktop draws no Draft for one
               (hbDraftBtnHtml), and every row of this sheet refuses them */}${(typeof canEdit!=='function'||canEdit())?`<button class="m-new" data-m-act="new" aria-label="${i18t('m_new_contract')}">${mEsc(i18t('m_new_short'))}</button>`:''}
      </div>
      <div class="m-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-neutral-600)" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
        <input id="m-reg-q" value="${mEsc(R.query||'')}" placeholder="${i18t('m_search_contracts')}" autocomplete="off">
      </div>
      <div class="m-chips" style="margin:0 -16px">${statusChips}${catChips?'<span class="m-chip-sep"></span>'+catChips:''}<span class="m-chip-sep"></span>${streamChips}</div>
    </div>
    <div class="m-scroll">${list}</div>`;
}

/* ---------------------------------------------------------- NEGOTIATIONS ---
   The same page as the desktop's, in the phone's own row shape. Everything that
   DECIDES anything is the desktop's: regFiltered() (already scoped to live
   negotiations by mRender before this runs), NEGO_BANDS for the three groups
   and their order, negWhoseMove / negoMovePillHtml for the pill. This file
   contributes markup and nothing else — the same division of labour the
   Contracts screen above already keeps.

   NO FILTER BAR HERE, and that is not the desktop's rule being dropped: the
   phone's Contracts screen carries its chips because a register of 145 needs
   them, and the handful being argued over right now does not. The search box
   goes with them. What the phone must keep is the GROUPING and the PILL, which
   are what make this page a negotiations page rather than a short register. */
function mNegotiationsHtml(){
  let rows = [];
  try{ rows = (typeof regFiltered==='function') ? regFiltered() : []; }
  catch(e){ globalThis.hatiQuiet?.('mobile-screens:mNegotiationsHtml', e); rows = []; }
  const live = (typeof negoLiveList==='function') ? negoLiveList().length : rows.length;

  if(!rows.length) return `
    <div class="m-pagehead">
      <div class="m-title">${i18t('ng_door_title')}</div>
    </div>
    <div class="m-scroll">
      <div class="m-card" style="margin:var(--s-4);padding:30px 20px;text-align:center">
        <div style="font-size:16px;font-weight:var(--w-strong)">${mEsc(i18t('ng_door_none'))}</div>
        <div class="m-note" style="margin-top:5px;line-height:1.5">${mEsc(i18t('ng_door_none_how'))}</div>
        <button class="m-btn m-btn-quiet" style="margin-top:14px" data-m-tab="contracts">${mEsc(i18t('ng_open_register'))}</button>
      </div>
    </div>`;

  const bands = (typeof NEGO_BANDS!=='undefined') ? NEGO_BANDS : [];
  const dot = (typeof NEGO_BAND_DOT!=='undefined') ? NEGO_BAND_DOT : {};
  const counts = (typeof negoBandCounts==='function') ? negoBandCounts(rows) : {};
  const card = c => `
    <button class="m-reg-row" data-m-nego="${mEsc(c.id)}">
      <span class="m-stripe" style="background:${(typeof folderColor==='function')?folderColor(c):'var(--color-neutral-300)'}"></span>
      <span style="display:flex;align-items:flex-start;gap:var(--s-2)">
        <span style="flex:1;min-width:0;font-size:16px;font-weight:var(--w-strong);line-height:1.3">${mEsc(c.name||(window.contractRef?contractRef(c):c.id))}</span>
      </span>
      <span class="m-row-sub">${mEsc(c.counterparty||i18t('ng_door_them'))}</span>
      <span style="display:flex;gap:var(--s-2);margin-top:7px;align-items:center">
        ${(typeof negoMovePillHtml==='function')?negoMovePillHtml(c):''}
      </span>
    </button>`;
  /* One section per band, in the fixed order, each with its NAME and its COUNT
     beside its colour — so this reads in grey-scale exactly as the desktop's
     does. An empty group still prints, for the same reason: "Waiting on you ·
     0" is worth reading. */
  const groups = bands.map(b => {
    const mine = rows.filter(c => c._ngBand === b.k);
    return `
      <div class="m-ngband">
        <span class="m-ngband-dot" style="background:${dot[b.tone]||'var(--color-neutral-400)'}"></span>
        <span class="m-ngband-k">${mEsc(b.label)}</span>
        <span class="m-ngband-n">${counts[b.k]||0}</span>
      </div>
      ${mine.length ? `<div class="m-card m-list" style="margin:0 var(--s-4) 14px">${mine.map(card).join('')}</div>` : ''}`;
  }).join('');

  return `
    <div class="m-pagehead">
      <div class="m-title">${i18t('ng_door_title')}</div>
      <div class="m-sub">${mEsc(i18tn('ngl_n_live', live, { n: live }))}</div>
    </div>
    <div class="m-scroll"><div style="padding-top:14px">${groups}</div></div>`;
}

/* The New-contract sheet: the three ways paper gets in, and nothing else.
   Every route calls the same function the desktop's + menu calls.

   IT USED TO LIST THE COMPANY STANDARDS ABOVE THEM, and they are gone for the
   reason the desktop menu's list went (Young, 09 Aug 2026): each of those rows
   is the first route, "Draft from a template", opened one level down — and
   openWizard's picker leads with the same standards. A sheet that answers "how
   does a contract get in here" with a scrolling column of contract names is
   answering a different question. The footnote counting the built-in templates
   went with them: a count of a list you cannot see, on a panel whose whole
   point is now three doors.

   The [data-m-newlib] wiring below stays — it costs nothing with no row
   carrying it, and it is what a future row would need. */
function mNewSheetHtml(){
  const routes = `
    <button class="m-row" data-m-act="new-wizard">
      <span style="flex:1;min-width:0">
        <span class="m-row-name" style="font-weight:var(--w-body)">${i18t('m_draft_from_template')}</span>
        <span class="m-row-sub">${i18t('m_hati_standard')}</span>
      </span>
      <span style="flex:none;font-size:var(--t-card);color:var(--color-neutral-600)">${i18t('m_computer')}</span>
    </button>
    <button class="m-row" data-m-act="new-upload">
      <span style="flex:1;min-width:0">
        <span class="m-row-name" style="font-weight:var(--w-body)">${i18t('m_upload_received')}</span>
        <span class="m-row-sub">${i18t('m_their_word_pdf')}</span>
      </span>${M_CHEV}
    </button>
    <button class="m-row" data-m-act="new-import">
      <span style="flex:1;min-width:0">
        <span class="m-row-name" style="font-weight:var(--w-body)">${i18t('m_import_many')}</span>
        <span class="m-row-sub">${i18t('m_import_many_sub')}</span>
      </span>
      <span style="flex:none;font-size:var(--t-card);color:var(--color-neutral-600)">${i18t('m_computer')}</span>
    </button>`;
  return `
    <div class="m-grab"></div>
    <div class="m-sheet-title" style="margin-bottom:10px">${i18t('m_new_contract')}</div>
    ${''/* No caption above them. "Other ways in" was true while the standards
           sat on top and is a heading about nothing now that they do not. */}
    <div class="m-card m-list" style="background:var(--color-bg)">${routes}</div>
    <button data-dlg-cancel class="m-btn m-btn-quiet" style="margin-top:var(--s-3)" data-m-act="close-sheet">${i18t('act_cancel')}</button>`;
}

/* ------------------------------------------------------------- APPROVALS ---
   The reader's own queue. Same list the dashboard's approvals card shows —
   contracts with an incomplete chain where this person is an eligible approver
   on a pending step — and the two verbs are the two the rules already expose.
   A rejection cannot be sent without a reason, because the reason is what goes
   back to the person who asked. */
function mApprovalItems(){
  const D = mSlices();
  return ((D && D.myApprovals) || []).filter(x=>x.mine);
}

function mApprovalsHtml(){
  const items = mApprovalItems();
  const s = mS();
  const cards = items.map(x=>{
    const c = x.c;
    const open = s.apprOpen===c.id;
    const rejecting = s.apprReject===c.id;
    /* ---- WHO RAISED IT COMES OFF THE ROW, NOT THE TRAIL ----
       In server mode HEAVY strips `audit` off every light row, and the phone is
       reading light rows, so this was always undefined — and the card's LABEL
       flips with it, so an approver saw "Waiting · 4 days ago" instead of
       "Requested by · Ilana Mwangi · 4 days ago". The name and the date are
       carried on the row for exactly this (contractOwnerName reads the stored
       owner first, then the server's _raisedBy stop-gap). */
    /* A PERSONAL APPROVAL WAS ASKED FOR BY SOMEBODY (23 Sep 2026): the
       person who sent it, off the request's own record, rather than whoever
       raised the contract. */
    const saReq = (typeof apSaWaiting==='function') ? ((apSaWaiting(c)||{}).req||null) : null;
    const reqBy = saReq ? ((saReq.askedBy&&saReq.askedBy.name)||null)
      : (typeof contractOwnerName==='function') ? contractOwnerName(c) : null;
    const reqAt = saReq ? saReq.askedAt : (typeof repRaisedAt==='function') ? repRaisedAt(c) : null;
    const saAs = (saReq && typeof saMayDecide==='function' && typeof currentUser==='function') ? saMayDecide(saReq, currentUser()) : null;
    const requested = (reqBy||reqAt) ? { user:reqBy, at:reqAt?new Date(reqAt).toISOString():null } : null;
    return `
    <div class="m-card" style="margin-bottom:var(--s-3)">
      <button class="m-row" data-m-appr="${mEsc(c.id)}" style="align-items:flex-start;padding:14px">
        <span style="flex:1;min-width:0">
          <span class="m-row-name">${mEsc(c.name||(window.contractRef?contractRef(c):c.id))}</span>
          <span class="m-row-sub">${mEsc((typeof cParty==='function'?cParty(c):c.counterparty)||'—')}</span>
        </span>
        ${mPill(c)}
      </button>
      ${open?`
      <div style="border-top:1px solid var(--color-divider);padding:14px">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--s-3) 14px">
          <div><div class="m-note">${i18t('m_counterparty')}</div><div style="font-size:16px;font-weight:var(--w-body);margin-top:1px">${mEsc((typeof cParty==='function'?cParty(c):c.counterparty)||'—')}</div></div>
          ${(typeof canViewValues==='function'&&!canViewValues()) ? ''/* hidden money is not drawn at all (f259) */
            : (typeof fxIsPay==='function'&&fxIsPay(c))
            ? `<div><div class="m-note">${i18t('ov_f_pay')}</div><div style="font-size:16px;font-weight:var(--w-strong);margin-top:1px">${mEsc(((typeof canViewValues!=='function'||canViewValues())&&typeof payBaseLine==='function'&&payBaseLine(c))||'—')}</div></div>`
            : `<div><div class="m-note">${i18t('m_value')}</div><div style="font-size:16px;font-weight:var(--w-strong);margin-top:1px">${mEsc(mMoney(c))}</div></div>`}
          ${''/* In the reader's language (26 Sep 2026, the overnight clean-up):
                 these four were English literals on a translated screen. */}
          <div style="grid-column:1 / -1"><div class="m-note">${requested&&requested.user?i18t('m_appr_requested_by'):i18t('m_waiting')}</div><div style="font-size:16px;font-weight:var(--w-body);margin-top:1px">${
            [requested&&requested.user ? mEsc(requested.user) : '',
             x.idle ? mEsc(i18tn('m_days_ago',x.idle,{n:x.idle})) : mEsc(i18t('m_since_today'))].filter(Boolean).join(' · ')}</div></div>
        </div>
        ${saReq&&typeof saShowsLine==='function'?`<div style="margin-top:var(--s-3)"><div class="m-note">${i18t('sa_card_you_approve')}</div><div style="font-size:16px;margin-top:1px">${mEsc(saShowsLine(c,saReq.shows))}</div></div>`:''}
        ${saReq&&saReq.note?`<div style="margin-top:var(--s-3);border-left:3px solid var(--color-divider);padding:2px 0 2px 10px">“${mEsc(saReq.note)}”</div>`:''}
        ${''/* THE DESKTOP CARD'S NOTE BOX, ON THE PHONE. An admin deciding in
               the approver's place must say why, and a refusal with nowhere to
               type the reason is a door that cannot work — so the box is drawn
               for every personal approval, required only where it is. */}
        ${saReq?`<div style="margin-top:var(--s-3)"><div class="m-note">${i18t(saAs==='admin'?'sa_card_note_admin':'sa_card_note')}</div><textarea class="m-area" id="m-appr-note" rows="2" maxlength="${typeof SA_NOTE_MAX==='number'?SA_NOTE_MAX:600}">${mEsc(s.apprNote||'')}</textarea></div>`:''}
        <div style="display:flex;gap:10px;margin-top:14px">
          <button class="m-btn m-btn-primary" style="flex:1.4" data-m-approve="${mEsc(c.id)}">${i18t('m_approve')}</button>
          <button class="m-btn" style="flex:1;border-color:var(--st-ruby-line);color:var(--st-ruby-fg)" data-m-reject="${mEsc(c.id)}">${i18t('m_reject')}</button>
        </div>
        ${rejecting?`
        <div style="margin-top:var(--s-3)">
          <div style="font-size:var(--t-card);font-weight:var(--w-strong);margin-bottom:5px">${i18t('m_why_rejecting')}</div>
          <textarea class="m-area" id="m-reject-why" rows="3" placeholder="${i18t('m_reason_goes_back')}"${s.apprErr?' style="border-color:var(--danger)"':''}>${mEsc(s.apprWhy||'')}</textarea>
          ${s.apprErr?`<div class="m-err">${i18t('m_give_reason')}</div>`:''}
          <button class="m-btn m-btn-danger" style="margin-top:10px" data-m-reject-send="${mEsc(c.id)}">${i18t('m_reject_send_back')}</button>
        </div>`:''}
      </div>`:''}
    </div>`;
  }).join('');

  return `
    <div class="m-pagehead">
      <div class="m-title">${i18t('m_approvals')}</div>
      <div class="m-sub">${items.length?mEsc(i18tn('m_appr_waiting',items.length,{n:items.length})):mEsc(i18t('m_all_caught_up'))}</div>
    </div>
    <div class="m-scroll">
      <div style="margin:var(--s-4)">
        ${items.length?cards:`
        <div class="m-card" style="padding:var(--s-6);text-align:center">
          <div style="font-size:16px;font-weight:var(--w-strong)">${i18t('m_no_approvals')}</div>
          <div class="m-note" style="margin-top:3px">${i18t('m_new_requests_here')}</div>
        </div>`}
      </div>
    </div>`;
}

/* ------------------------------------------------------------- PORTFOLIO ---
   The figures, plainly, and an honest line about where the rest of them are.
   Every number is read from the same slices the dashboard prints. */
function mPortfolioHtml(){
  const D = mSlices();
  const stages = (D && D.stages) || [];
  const money = !!(D && D.money);
  const rows = [];
  if(money && D) rows.push({ get label(){ return i18t('m_total_value'); }, value: fmtMoneyShort(D.m.totalValue) });
  if(D) rows.push({ get label(){ return i18t('m_agreements'); }, value: String((typeof agreementsIn==='function'?agreementsIn(D.cs):D.cs).length) });
  stages.forEach(s=>rows.push({ label:s.label, value:String(s.n) }));
  if(D) rows.push({ get label(){ return i18t('m_expiring_90'); }, value:String((D.exp90||[]).length) });
  if(D) rows.push({ get label(){ return i18t('m_high_risk'); }, value:String((D.highRisk||[]).length) });

  return `
    <div class="m-pagehead" style="display:flex;align-items:center;gap:var(--s-1);padding:var(--s-2) var(--s-2)">
      <button class="m-head-btn" data-m-act="back" aria-label="${i18t('m_back')}" style="color:var(--accent-ink-700)">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
      </button>
      <div style="font-size:var(--t-page);font-weight:var(--w-strong);font-family:var(--font-heading,inherit)">${i18t('m_portfolio')}</div>
    </div>
    <div class="m-scroll">
      ${''/* ROUND 6 (owner's yes, 24 Oct 2026): Home lost its metric tiles; the figures each person CHOSE (payment terms,
            cycle time …) moved here, the Portfolio row being Home's door to "figures and streams", so none is lost */}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:var(--s-2);margin:var(--s-4) var(--s-4) 6px">
        <span class="m-lbl">${i18t('m_your_metrics')}</span>
        <button class="m-kpi-gear" data-m-act="kpis" aria-label="${i18t('m_choose_metrics')}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 9 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>
        </button>
      </div>
      ${mKpiHtml(D)}
      <div class="m-card m-list" style="margin:var(--s-4)">
        ${rows.map(r=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:var(--s-3);padding:13px 14px">
          <span style="font-size:var(--t-card);color:var(--color-neutral-600)">${mEsc(r.label)}</span>
          <span style="font-size:16px;font-weight:var(--w-strong)">${mEsc(r.value)}</span>
        </div>`).join('')}
      </div>
      <div class="m-note" style="margin:0 var(--s-4) var(--s-6)">${i18t('m_reports_desk_work')}</div>
    </div>`;
}

/* ------------------------------------------------------- SCREEN BEHAVIOUR ---
   mScreenAct handles the named actions the shell hands down; mWireScreen wires
   the things that are not a data-m-act button (the search field, the rows). */
function mScreenAct(k, btn){
  const s = mS();
  if(typeof mCopilotAct==='function' && mCopilotAct(k)) return;
  if(k==='portfolio'){ mGo('portfolio'); return; }
  if(k==='more'){ mGo('more'); return; }
  if(k==='new'){ if(typeof canEdit==='function'&&!canEdit()){ if(typeof draftWallToast==='function') draftWallToast(); else if(window.toast) toast(i18t('wz_viewers_no_create'),'err'); return; } mOpenSheet('new'); return; }
  if(k==='kpis'){ mOpenSheet('kpis'); return; }
  if(k==='kpi-reset'){
    if(typeof setKpiSel==='function' && typeof DEFAULT_KPI_SEL!=='undefined') setKpiSel(DEFAULT_KPI_SEL.slice());
    mRender(); return;
  }
  if(k==='clear-filters'){
    const R = (typeof regState==='function') ? regState() : null;
    /* `only` too — a set sent to the register from another screen is a filter
       like any other, and the phone builds no calendar to have sent one, so
       this is the only door it has out of one inherited across a resize. */
    /* EVERY FILTER, THROUGH THE DESKTOP'S OWN RESTING STATE (the owner's list,
       27 Sep 2026): five filters were left on — signed, payment terms,
       documents, on hold, renewal — because this listed them by hand.
       regFiltersAtRest walks the bar's own list, query and `only` included. */
    if(R){
      if(typeof window.regFiltersAtRest==='function') window.regFiltersAtRest(R);
      else { R.query=''; R.stage='all'; R.type='all'; R.category='all'; R.view=null; R.only=null; R.page=1; }
    }
    mRender(); return;
  }
  /* A NEW DRAFT IS A COMPUTER'S WORK, SAID (9 Oct 2026): the agreement it
     makes is filled from the side panel's form, and the phone's paper is read,
     never typed into — so the row says "Computer" like Import many, and the
     press says so rather than opening a desktop dialog the phone cannot
     finish. Upload stays: its dialog fits a phone, and a received paper is
     often in the reader's pocket. */
  if(k==='new-wizard'){ mCloseSheet(); if(window.toast) toast(i18t('mc_desk_msg'),'warn'); return; }
  if(k==='new-upload'){ mCloseSheet(); if(window.openUploadModal) openUploadModal(); return; }
  if(k==='new-import'){ mGo('handoff',{ deskView:'migration' }); return; }
  if(typeof mContractAct==='function') mContractAct(k, btn);
}

function mWireScreen(root){
  const s = mS();

  /* Open a contract. state.activeId is the desktop's own idea of "the contract
     you are looking at", so setting it here means the two shells agree. */
  root.querySelectorAll('[data-m-open]').forEach(b=>b.addEventListener('click',()=>{
    const id = b.getAttribute('data-m-open');
    state.activeId = id; state.selId = id;
    /* never checked against the Playbook: its first open is the press (pbCheckOnOpen, the computer's too) */
    if(window.pbCheckOnOpen) try{ window.pbCheckOnOpen(id); }catch(_){ globalThis.hatiQuiet?.('mobile-screens:mWireScreen', _);}
    /* An approval is decided on the phone's own Approvals card, opened on
       that contract — the place an approval email lands too. */
    if(b.getAttribute('data-m-need')==='approval' && mApprovalItems().some(x=>x.c && x.c.id===id)){
      mGo('approvals',{ apprOpen:id, apprReject:null, apprWhy:'', apprErr:false, apprNote:'' }); return;
    }
    mGo('contract',{ tab:'doc' });
  }));

  /* A row on the Negotiations screen opens the NEGOTIATION, not the contract
     page — the same destination the desktop table's row press has. */
  root.querySelectorAll('[data-m-nego]').forEach(b=>b.addEventListener('click',()=>{
    const id = b.getAttribute('data-m-nego');
    if(window.openRedlineWorkbench) openRedlineWorkbench(id);
    else { state.activeId = id; state.selId = id; mGo('contract',{ tab:'doc' }); }
  }));

  /* The register's chip groups write straight into regState(). */
  /* ---- THE PAGE HEAD SURVIVES A SEARCH KEYSTROKE, SO ITS CONTROLS BIND ONCE ----
     The search handler below replaces only `.m-scroll` and then re-wires the
     WHOLE root. Everything in `.m-pagehead` — the search box and all three chip
     rows — is outside that swap and therefore survives, collecting one more
     listener on every keystroke. The tenth letter typed ran the handler ten
     times, each doing its own rebuild and its own re-wire.
     The `.m-scroll` bindings below are deliberately NOT guarded: that markup is
     genuinely new after each swap and must be wired again.
     Safe to bind once because every one of these reads regState() fresh inside
     the handler rather than closing over this paint's copy. */
  const mHeadOnce=(el,key,type,fn)=>{
    if(!el||!el.dataset) return;
    if(el.dataset[key]) return;
    el.dataset[key]='1';
    el.addEventListener(type,fn);
  };
  root.querySelectorAll('[data-m-stage]').forEach(b=>mHeadOnce(b,'mbStage','click',()=>{
    const R = regState(); R.stage = b.getAttribute('data-m-stage'); R.page = 1; mRender();
  }));
  root.querySelectorAll('[data-m-stream]').forEach(b=>mHeadOnce(b,'mbStream','click',()=>{
    const R = regState(); const k = b.getAttribute('data-m-stream');
    R.type = (R.type===k) ? 'all' : k; R.page = 1; mRender();
  }));
  root.querySelectorAll('[data-m-cat]').forEach(b=>mHeadOnce(b,'mbCat','click',()=>{
    const R = regState(); const k = b.getAttribute('data-m-cat');
    R.category = (R.category===k) ? 'all' : k; R.page = 1; mRender();
  }));

  /* Search: repaint the list only, and put the caret back where it was. A full
     repaint on every keystroke would otherwise take the keyboard down. */
  const q = root.querySelector('#m-reg-q');
  /* the box narrows the list as you type and only searches (owner, 29 Oct 2026: "AI questions should only go
     to the jambo panel"; it said "or ask Jambo" and sent a question there since round 6) */
  /* Home's ask box IS Jambo: its words go to his one conversation */
  const ask = root.querySelector('[data-m-ask]');
  mHeadOnce(ask,'mbHomeAsk','submit', e=>{
    e.preventDefault();
    const inp = ask.querySelector('#m-ask'); const words = String((inp&&inp.value)||'').trim();
    if(!words) return;
    if(inp) inp.value = '';
    if(window.openAI) openAI(words);
  });
  mHeadOnce(q,'mbQuery','input', ()=>{
    const R = regState(); R.query = q.value; R.page = 1;
    const host = root.querySelector('.m-scroll');
    if(host){
      const tmp = document.createElement('div');
      tmp.innerHTML = mContractsHtml();
      const fresh = tmp.querySelector('.m-scroll');
      if(fresh){ host.innerHTML = fresh.innerHTML; mWireScreen(root); }
    }
  });

  root.querySelectorAll('[data-m-kpi]').forEach(b=>b.addEventListener('click',()=>{
    /* A metric tile is a question about a slice of the register, so it opens
       the register already asking it — the same drill-through the desktop card
       performs, through the same filter state. */
    const D = mSlices(); const id = b.getAttribute('data-m-kpi');
    const kpi = D && D.KPI_CATALOG[id];
    const go = kpi && kpi.go;
    /* ---- EVERY TILE OPENS THE LIST BEHIND ITS NUMBER (26 Sep 2026, the
       overnight clean-up) ----
       This read only the register's own filters, so every tile whose number
       comes from somewhere else — Negotiations (one of the four at rest),
       Obligations, Owed to us, Copilot coverage, Import, Payment terms — opened
       the whole Contracts list, a list that could not show the number the tile
       had just said (measured). A negotiation goes to the phone's negotiations
       list; a set of contracts narrows Contracts to exactly those, through the
       register's own named-set filter; a desk-only page gets the phone's
       honest "open this on a computer" screen. */
    /* ---- AND IT LANDS ON FRESH FILTERS (Young ruled 27 Sep 2026) ----
       A tile is a door from another screen. Each branch here cleared its own
       short list — the stage and the quick filter, never the stream, the
       category or the search — so a filter left on the Contracts screen went on
       cutting the list under a tile that had counted the whole book. The
       register's one door clears them all; `open:false` because this screen
       opens itself. */
    const land = patch => {
      if(typeof regGoFiltered==='function') regGoFiltered(patch, { open:false });
    };
    const onlyIds = (ids, label) => {
      const list = Array.from(new Set((ids||[]).filter(Boolean)));
      land({ only: list.length ? { ids:list, label:String(label||'') } : null });
    };
    if(go && go.nav==='redline'){ mGo('negotiations'); return; }
    if(go && go.nav){ mGo('handoff', { deskView:go.nav }); return; }
    if(go && go.intelTab){ mGo('handoff', { deskView:'dashboard' }); return; } /* Insights is gone (29 Oct 2026): its figures are on the Board */
    if(go && go.copilot==='unread'){
      const live = (state.contracts||[]).filter(c=>c && !c.archived && c.status!=='Declined');
      onlyIds(live.filter(c=>!(window.copilotRead && copilotRead(c))).map(c=>c.id), kpi.label);
      mGo('contracts'); return;
    }
    if(go && go.obligations && typeof openObligations==='function'){
      const f = go.obligations;
      let list = openObligations(f.due!=null ? Number(f.due) : undefined);
      if(f.due!=null) list = list.filter(o=>o.days!=null);
      if(f.side==='theirs' && typeof obligationIsTheirs==='function') list = list.filter(o=>obligationIsTheirs(o));
      onlyIds(list.map(o=>o.cid), kpi.label);
      mGo('contracts'); return;
    }
    if(go) land(Object.assign({ stage: go.stage||'all', view: go.view||null }, go.sort ? { sort: go.sort } : {}));
    mGo('contracts');
  }));

  root.querySelectorAll('[data-m-kpi-toggle]').forEach(b=>b.addEventListener('click',()=>{
    const id = b.getAttribute('data-m-kpi-toggle');
    let cur = currentKpiSel().slice();
    const max = (typeof KPI_MAX==='number') ? KPI_MAX : 4;
    if(cur.includes(id)){
      if(cur.length<=1){ if(window.toast) toast(i18t('m_keep_one_metric'),'err'); return; }
      cur = cur.filter(x=>x!==id);
    } else {
      /* The ceiling, refused in words on this shell too. The dimmed row says it
         first; this is the rule behind the row. */
      if(cur.length>=max){ if(window.toast) toast(i18t('m_max_metrics',{max}),'err'); return; }
      cur.push(id);
    }
    setKpiSel(cur);
    mRender();
  }));

  root.querySelectorAll('[data-m-newlib]').forEach(b=>b.addEventListener('click',()=>{
    mCloseSheet();
    if(window.tplLibNewContract) tplLibNewContract(b.getAttribute('data-m-newlib'));
  }));

  /* ---- approvals ---- */
  root.querySelectorAll('[data-m-appr]').forEach(b=>b.addEventListener('click',()=>{
    const id = b.getAttribute('data-m-appr');
    s.apprOpen = (s.apprOpen===id) ? null : id;
    s.apprReject = null; s.apprWhy=''; s.apprErr=false; s.apprNote='';
    mRender();
  }));
  root.querySelectorAll('[data-m-approve]').forEach(b=>b.addEventListener('click',async()=>{
    const c = getContract(b.getAttribute('data-m-approve'));
    if(!c) return;
    /* The note box is drawn for a personal approval only, so every other
       approval reaches approveContract exactly as it always did. */
    const noteBox = root.querySelector('#m-appr-note');
    const note = noteBox ? String(noteBox.value||'').trim() : '';
    /* The decision is async since 9 Oct 2026 (it re-reads the record and is
       said only once the server has it): the sheet repaints after it lands. */
    b.disabled = true;
    try{ await approveContract(c, note||undefined); }catch(e){ if(window.toast) toast(e.message||i18t('m_could_not_approve'),'err'); }
    s.apprOpen=null; s.apprNote=''; mRender();
  }));
  root.querySelectorAll('[data-m-reject]').forEach(b=>b.addEventListener('click',()=>{
    s.apprReject = b.getAttribute('data-m-reject'); s.apprErr=false; mRender();
  }));
  root.querySelectorAll('[data-m-reject-send]').forEach(b=>b.addEventListener('click',async()=>{
    const why = (root.querySelector('#m-reject-why')||{}).value || '';
    if(!String(why).trim()){ s.apprWhy=''; s.apprErr=true; mRender(); return; }
    const c = getContract(b.getAttribute('data-m-reject-send'));
    if(!c) return;
    b.disabled = true;
    try{ await rejectApprovalStep(c, String(why).trim()); }
    catch(e){ if(window.toast) toast(e.message||i18t('m_could_not_reject'),'err'); }
    s.apprReject=null; s.apprOpen=null; s.apprWhy=''; s.apprErr=false;
    mRender();
  }));
  const why = root.querySelector('#m-reject-why');
  if(why) why.addEventListener('input',()=>{ s.apprWhy = why.value; });
  const apNote = root.querySelector('#m-appr-note');
  if(apNote) apNote.addEventListener('input',()=>{ s.apprNote = apNote.value; });

  if(typeof mWireContract==='function') mWireContract(root);
}

Object.assign(window,{ mNlOn, mNlRowOf, mNlLooseRowOf, mHomeNlHtml, mHomeHtml, mContractsHtml, mBookLine, mNegotiationsHtml, mApprovalsHtml, mPortfolioHtml,
  mKpiSheetHtml, mNewSheetHtml, mNeedsYou, mApprovalItems, mSlices, mScreenAct, mWireScreen });
