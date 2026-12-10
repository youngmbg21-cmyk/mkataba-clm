// HaTi — extracted module (E0). Globals are window-attached on
// purpose: the app is written against a single global scope (inline
// onclick handlers, cross-module calls); modules give file isolation
// for editing, not scope isolation.
/* ---------- counterparty portal (opened from a share link) ---------- */
window.PORTAL_OPTS={};
/* The mirror of the owner's returned-changes strip. When a counterparty has
   proposed edits and the other side has ruled on them, the reshared link used to
   arrive looking like any other first-time share — leaving them to diff two
   documents by eye to find out what happened to their proposal. */
/* The Word round-trip is gone from both sides. A counterparty reads, marks
   up and answers the contract on this page; there is no file to take away and
   none to bring back. js/docx.js still READS a .docx, because a contract can
   still ARRIVE as one — that is intake, and a different thing entirely. */
/* A stored clause name on its way to the screen, in the product's one format —
   negotiation.js's own reading, reached through window so a stage without that
   module prints the raw name rather than throwing. */
const _pvClauseName = s => (window.negoClauseName ? negoClauseName(s)
  : String(s == null ? '' : s));
function portalVersions(){
  const p=PORTAL_OPTS.payload;
  return (p&&p.contract&&Array.isArray(p.contract.versions))?p.contract.versions:[];
}
/* The wording this reader should be compared against, best source first. The
   third is the one that matters most for inbound contracts and was missing:
   when a counterparty sends their own paper and it comes back edited, the thing
   they need to see is what was done to THEIR document. That is a first send,
   not a reshare, so neither of the other two baselines exists — and the most
   consequential change in the whole product was going unannounced. */
function portalChangedText(){
  const now=portalCurrentText();
  if(!now||!now.trim()) return null;
  const moved = before => before && before.trim() && normText(before)!==normText(now);

  const prior=PORTAL_OPTS.prior;                       // a copy they opened before
  if(prior&&prior.text){
    return moved(prior.text)
      ? { kind:'reshare', before:prior.text, after:now, at:prior.at, openedAt:prior.openedAt }
      : null;                                          // reshared, but nothing moved
  }
  const sent=portalVersions().filter(v=>v.label==='Sent to you');
  const previous=sent.length>1?sent[sent.length-2]:null;   // the snapshot of the last send
  if(previous&&moved(previous.text))
    return { kind:'reshare', before:previous.text, after:now, at:previous.at, openedAt:null };

  const p=PORTAL_OPTS.payload;                         // their own paper, as it arrived
  const filed=(p&&p.contract&&p.contract.upload&&p.contract.upload.extractedText)||'';
  if(moved(filed))
    return { kind:'yourpaper', before:filed, after:now, at:null, openedAt:null };
  return null;
}
function portalCurrentText(){
  const p=PORTAL_OPTS.payload;
  return (p&&p.contract&&p.contract.docText)||'';
}
/* ---------- HAS THIS READER SEEN THIS REVISION? ----------
   The banner is a NOTICE, not a decision: it says the sender moved the wording
   since you last opened it. A notice you cannot put down is a notice that stops
   being read — it sat above the contract on every visit with no way to say "yes,
   I have looked", so the one signal that means "something moved" became part of
   the furniture.

   KEYED ON THE WORDING, NOT ON THE FACT OF A REVISION. The next revision is a
   different text, and it must raise the banner again however recently the last
   one was put down. Hashing the text the reader is being shown is what makes
   "read" mean "read THIS", rather than "stop telling me about this contract".

   Per browser, like every other reading preference here: this is one person
   saying they have looked, and it is not the counterparty's answer to anything
   — nothing about it is written to the record or sent to the sender. */
const PT_READ_KEY='hati.v1.ptRevisionRead';
function ptReadMap(){
  try{ return JSON.parse(localStorage.getItem(PT_READ_KEY)||'{}')||{}; }catch(e){ globalThis.hatiQuiet?.('views/portal:ptReadMap', e); return {}; }
}
function ptRevisionKey(ch){
  const p=PORTAL_OPTS.payload||{};
  const id=(p.contract&&p.contract.id)||'?';
  const t=String((ch&&ch.after)||'');
  let h=0; for(let i=0;i<t.length;i++){ h=(h*31+t.charCodeAt(i))|0; }
  return id+':'+((h>>>0).toString(36));
}
function ptRevisionRead(ch){ return !!(ch && ptReadMap()[ptRevisionKey(ch)]); }
function ptSetRevisionRead(ch, read){
  if(!ch) return;
  const m=ptReadMap(), k=ptRevisionKey(ch);
  if(read) m[k]=1; else delete m[k];
  try{ localStorage.setItem(PT_READ_KEY, JSON.stringify(m)); }catch(e){ globalThis.hatiQuiet?.('views/portal:ptSetRevisionRead', e);}
}
/* Put the notice down, or bring it back. Taking it down is a node removal —
   the page behind it must not be rebuilt for a notice — but putting it back
   needs the markup that is no longer there, so that one repaints. Marking
   something unread is the rare half of a rare control; the repaint is cheap
   where it is almost never spent. */
function portalHideRevisedBanner(){
  document.querySelectorAll('#pt-revised').forEach(n=>n.remove());
}
function portalShowRevisedBanner(p){
  if(document.getElementById('pt-revised')) return;
  if(window.renderSharePortal) renderSharePortal(PORTAL_OPTS.payload, PORTAL_OPTS);
}
/* Wired from both places the banner is drawn, through one function, because it
   IS drawn in two places (the negotiate seat and the signing seat) and a
   dismiss bound at only one of them is a dismiss that works on one screen. */
function portalWireRevisedBanner(p){
  document.getElementById('pt-see-changes')?.addEventListener('click',()=>openPortalCompare(p));
  document.getElementById('pt-revised-dismiss')?.addEventListener('click',()=>{
    ptSetRevisionRead(portalChangedText(), true);
    portalHideRevisedBanner();
    if(window.toast) toast(i18t('po_marked_read_reopen'));
  });
}

function portalRevisedBanner(){
  const ch=portalChangedText();
  /* Read means read: the notice does not come back for this wording. */
  if(!ch || ptRevisionRead(ch)) return '';
  const st=(window.diffStats?diffStats(ch.before,ch.after):{add:0,del:0});
  const when=ch.openedAt||ch.at;
  const org=esc((PORTAL_OPTS.payload&&PORTAL_OPTS.payload.org)||'The sender');
  const headline=ch.kind==='yourpaper'
    ? `${org} has made changes to the document you sent`
    : `${org} has revised this contract since you last opened it`;
  const sub=ch.kind==='yourpaper'
    ? `+${st.add} added · −${st.del} removed · measured against your own paper`
    : `+${st.add} added · −${st.del} removed · your copy was dated ${fmtDT(when)}`;
  return `
    <div id="pt-revised" style="display:flex;align-items:center;gap:var(--s-3);flex-wrap:wrap;border:1px solid var(--st-amber-line);background:var(--st-amber-bg);border-left:4px solid var(--st-amber-dot);border-radius:var(--radius);padding:13px 17px;margin:0 0 18px;box-shadow:var(--shadow-sm)">
      <span class="pt-pip" style="flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--st-amber-dot);color:#fff;font-size:var(--t-card);font-weight:var(--w-title)">!</span>
      <span style="flex:1;min-width:220px;line-height:1.45">
        <span style="display:block;font-size:var(--t-card);font-weight:var(--w-strong);color:var(--st-amber-fg)">${headline}</span>
        <span style="display:block;font-size:var(--t-meta);color:var(--color-neutral-600);font-family:var(--font-mono)">${sub}</span>
      </span>
      <button id="pt-see-changes" type="button" class="ui-btn" style="flex:none;border-color:var(--st-amber-dot);background:var(--st-amber-dot);color:#fff">${i18t('po_see_what_changed')}</button>
      <button id="pt-revised-dismiss" title="${i18t('po_mark_read_wont_come_back')}"
        aria-label="${i18t('po_mark_read_dismiss')}"
        style="flex:none;width:var(--ctl-h);height:var(--ctl-h);display:grid;place-items:center;border:1px solid var(--st-amber-line);background:transparent;color:var(--st-amber-fg);border-radius:var(--radius);cursor:pointer;padding:0;line-height:1">${icon('x','w-3.5 h-3.5')}</button>
    </div>
    <style>
      @keyframes pt-pulse{0%,100%{box-shadow:0 0 0 0 rgba(184,134,43,.55)}50%{box-shadow:0 0 0 6px rgba(184,134,43,0)}}
      #pt-revised .pt-pip{animation:pt-pulse 1.9s ease-out infinite}
      @media (prefers-reduced-motion:reduce){ #pt-revised .pt-pip{animation:none} }
    </style>`;
}
/* A2 + B — the same full-window surface the owner reviews their edits in,
   pointed at the other pair of texts, and ending in the three answers a reader
   actually has: accept, counter, decline. */
function openPortalCompare(p){
  const ch=portalChangedText(); if(!ch) return;
  const st=(window.diffStats?diffStats(ch.before,ch.after):{add:0,del:0});
  const COL='width:100%;max-width:860px;margin-left:auto;margin-right:auto';
  /* THE SENDER'S COVERING NOTE USED TO CLOSE THIS DIALOG, under its own
     heading at the foot. Gone (13 Aug 2026, owner-asked): the dialog is opened
     to read what changed and it now ends with the wording. The note is in
     their inbox — see renderShareWorkbench for the whole rule and the other
     three places it used to print. */
  openModal(`
    <div style="height:100%;display:flex;flex-direction:column;min-height:0">
      <div style="flex:none;padding:20px 26px 14px;border-bottom:1px solid var(--color-divider)">
        <div style="${COL}">
          <div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap">
            <h3 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-page);margin:0">What ${esc(p.org||'the sender')} changed</h3>
            <span style="font-size:var(--t-micro);font-weight:var(--w-title);background:var(--st-amber-bg);color:var(--st-amber-fg);border-radius:var(--radius);padding:3px 9px">${i18t('po_since_your_copy',{when:fmtDT(ch.openedAt||ch.at)})}</span>
          </div>
          <p style="font-size:var(--t-meta);color:var(--color-neutral-600);margin:7px 0 0">+${st.add} added · −${st.del} removed ·
            <span style="background:var(--st-green-bg);color:var(--st-green-fg);padding:0 var(--s-1);border-radius:var(--radius)">added</span>
            <span style="background:var(--st-ruby-bg);color:var(--st-ruby-fg);text-decoration:line-through;padding:0 var(--s-1);border-radius:var(--radius)">removed</span></p>
        </div>
      </div>
      <div class="scroll-thin" style="flex:1;min-height:0;overflow-y:auto;padding:22px 26px;background:var(--color-bg)">
        <div style="${COL}">
          <div style="background:var(--color-doc-surface);box-shadow:var(--shadow-md);border-radius:0;padding:30px 36px;font-size:var(--t-card);line-height:1.95;color:var(--color-doc-text);white-space:pre-wrap;font-family:var(--font-body)">${diffHtml(ch.before,ch.after)}</div>
        </div>
      </div>
      <div style="flex:none;padding:14px 26px;border-top:1px solid var(--color-divider)">
        <div style="${COL};display:flex;align-items:center;gap:9px;flex-wrap:wrap">
          ${''/* ---- THIS SCREEN IS FOR READING, AND IT SAYS SO ----
                 It used to end in Decline / Propose further edits / Accept
                 these changes. Those are the answers to the CONTRACT, and they
                 are all still on the page behind this one (#pt-accept,
                 #pt-decline, #pt-changes) — offering them again here made a
                 window whose only job is "show me what moved" the place a
                 negotiation could be settled by somebody who had opened it to
                 look. Two people pressing Accept from a diff viewer is one
                 accept too many.

                 What this window owes the reader is the other thing: a way to
                 put the notice down, and a way to pick it back up if they were
                 not finished. Nothing here is sent to the sender and nothing is
                 written to the record. */}
          <span style="font-size:var(--t-meta);color:var(--color-neutral-600);min-width:150px;flex:1">${i18t('po_marking_read_only')}</span>
          <button id="pc-unread" class="ui-btn">${i18t('po_mark_unread')}</button>
          <button id="pc-read" class="ui-btn ui-btn-primary">${i18t('po_mark_read')}</button>
        </div>
      </div>
    </div>`, {maxWidth:'min(1180px, 96vw)', height:'calc(100vh - 40px)'});
  document.getElementById('pc-read').addEventListener('click',()=>{
    ptSetRevisionRead(ch, true);
    closeModal();
    portalHideRevisedBanner();
    if(window.toast) toast(i18t('po_marked_read'));
  });
  document.getElementById('pc-unread').addEventListener('click',()=>{
    ptSetRevisionRead(ch, false);
    closeModal();
    /* Bringing it back is the point of the control — a reader who opened this
       by accident, or ran out of time half way down, must be able to leave it
       standing. */
    portalShowRevisedBanner(p);
    if(window.toast) toast(i18t('po_marked_unread'));
  });
}
/* The counterparty's Compare — the mirror of the owner's toolbar button, and
   the answer to "how do I see what changed" when no banner happens to be up.
   Always available whenever the contract has been sent more than once; picks
   any two of the versions that travelled with the payload. */
/* Has anything actually happened on this contract that a history could show?
   Read from the change records the payload carried, so the button never opens
   an empty screen on a contract nobody has proposed anything on. */
function portalHasHistory(){
  const src=(PORTAL_OPTS.payload&&PORTAL_OPTS.payload.contract)||{};
  const chs=Array.isArray(src.changes)?src.changes.filter(x=>x&&x.status!=='superseded'):[];
  return chs.length>0;
}
/* IS THERE A SECOND TEXT TO MEASURE AGAINST? Compare used to be offered only
   where two versions had been sent or the wording had moved since the reader's
   last copy — so on a FIRST round, when a counterparty is looking at four asks
   and most wants to know what the document used to say, the button was not
   there at all. The original travels in the payload, so on round one it is the
   comparison, and this asks the honest question: is there anything to put
   beside what they are reading? */
function portalHasCompare(){
  const now=portalCurrentText();
  if(portalVersions().length>1 || portalChangedText()) return true;
  /* A LIVE ROUND IS THE COMMONEST CASE OF ALL, and it used to be the one with
     no button. Pending changes do not move the document — the agreed wording
     has not shifted — so the original and the current copy read word for word
     the same while three asks sit on the table, and every "is there anything to
     compare" test answered no. The owner's Compare solved this long ago by
     offering the PROPOSED state as its own comparable (js/versioning.js); the
     same is true here, so the same answer applies. */
  const src=(PORTAL_OPTS.payload&&PORTAL_OPTS.payload.contract)||{};
  const pend=(Array.isArray(src.changes)?src.changes:[])
    .filter(x=>x&&x.status==='pending'&&!x.withdrawn).length;
  if(pend) return true;
  const orig=portalOriginalText();
  return !!(orig && now && normText(orig)!==normText(now));
}
function portalCompareBar(){
  const vs=portalVersions();
  const ch=portalChangedText();
  const hist=portalHasHistory();
  const cmp=portalHasCompare();
  if(!cmp && !hist) return '';
  const line = vs.length>1
    ? `This contract has <b>${vs.length} versions</b>, numbered the same as ${esc((PORTAL_OPTS.payload&&PORTAL_OPTS.payload.org)||'the sender')} sees them. You can compare any two.`
    : (ch&&ch.kind==='yourpaper'
        ? `The wording differs from the paper you sent. You can see exactly what was changed.`
        : ch
        ? `The wording has moved since the copy you were sent. You can see exactly what changed.`
        /* THE HISTORY AND THE COMPARISON ARE EACH A REASON FOR THIS BAR TO
           EXIST. It used to appear only where there were two versions or a
           fresh revision, so a counterparty on round one — asked to answer four
           changes — could neither read the story of how the wording got there
           nor put it beside the wording it started as. */
        : cmp && hist
        ? `Read every change in the order it happened, or put the wording beside the original.`
        : cmp
        ? `Put the wording you are reading beside the original, and see exactly what moved.`
        : `Every change proposed on this contract, in the order it happened, with what was decided.`);
  return `
    <div id="pt-history" style="display:flex;align-items:center;gap:11px;flex-wrap:wrap;border:1px solid var(--color-divider);background:var(--color-surface);border-radius:var(--radius);padding:11px var(--s-4);margin:0 0 18px;box-shadow:var(--shadow-sm)">
      <span style="flex:none;display:inline-flex;color:var(--color-accent)">${icon('history','w-4 h-4')}</span>
      <span style="flex:1;min-width:180px;font-size:var(--t-body);color:var(--color-neutral-700);line-height:1.5">${line}</span>
      ${hist?`<button id="pt-hist" class="ui-btn pt-verb" style="flex:none"
        title="${i18t('po_every_change_oldest')}">${
        icon('history','w-3.5 h-3.5',2)}Negotiation history</button>`:''}
      ${cmp?`<button id="pt-compare" class="ui-btn pt-verb" style="flex:none"
        title="${i18t('po_two_versions_side')}">${
        icon('columns','w-3.5 h-3.5',2)}Compare wording</button>`:''}
    </div>`;
}
/* ---------- ONE DEFINITION OF WHAT A READING VERB LOOKS LIKE ----------
   These two buttons render from TWO functions — portalCompareBar above, for
   the signing screen, and portalReadingBtnsHtml below, for the negotiation
   workbench — and the treatment was fixed in one of them. The workbench pair
   came out tinted; the signing pair stayed white with no icon, which is the
   original complaint still shipping on the screen nobody re-checked. Measured
   rather than guessed: rgb(204,251,241) on one seat, rgb(255,255,255) on the
   other, same two verbs.

   So the look lives here, in a stylesheet both screens inject, rather than in
   whichever function somebody edits next. --color-accent-100 filled, the accent
   as the border, accent-800 for the text: loud enough to find, quiet enough not
   to read as a primary action, which neither screen has in that row. */
function portalVerbStyle(){
  if(document.getElementById('pt-verb-style')) return;
  const el=document.createElement('style'); el.id='pt-verb-style';
  /* .ui-btn.pt-verb, NOT .pt-verb — AND THAT IS THE WHOLE BUG.

     Both are one class, so they weigh the same, and a tie is settled by which
     stylesheet comes last. This one is injected when the page renders, and
     index.html's .ui-btn sits in a block that ends up after it — so .ui-btn
     won and the button went back to surface-white with --color-text on it.

     It passed every check I ran because the test harness copies index.html's
     styles in and then mounts the OWNER's screen first, which injects its own
     stylesheet before the portal ever renders. That put this sheet last and
     the tie fell the other way. The harness was not lying; it was answering a
     different question from the one production asks.

     Two classes beats one, whatever the order, so the sheet can be injected
     whenever and by whichever screen gets there first. */
  el.textContent=`
    /* ---- NO FILL: THEY MATCH THE DEAL VERBS BESIDE THEM (owner-reported
       23 Aug 2026: "the highlighted buttons should not be shaded inside and
       should resemble the ready to sign button") ----
       These carried an accent TINT while Ready to sign, Decline and Share a
       read-only copy — the deal verbs on the same row — are plain .ui-btn on a
       transparent face. So the READING controls were the loudest things on a
       row whose actual acts sat beside them unshaded, which is the weighting
       upside down.
       Flat is not grey, which is the lesson this product has learned three
       times: the border and the ink stay the workspace accent, so they are
       still plainly controls. Only the wash goes. Reaches pt-hist, pt-compare,
       pt-more and pt-bell — every button that wears this class — because a row
       where three lose the tint and one keeps it is the report coming straight
       back. */
    .ui-btn.pt-verb{color:var(--color-text);background:var(--surface-2);
      border-color:transparent;}
    .ui-btn.pt-verb:hover{background:var(--color-neutral-200);
      border-color:transparent;}
    /* SINCE THE REDESIGN (21 Sep 2026) THE ROW WEARS ONE FACE: every .ui-btn is
       the white face with the hairline edge and the page ink, so the reading
       controls, the bell, More and the deal verbs beside them are one set of
       controls again. The note above is kept because its RELATION still
       holds — nothing here is louder than the acts — only the clothes moved
       with the rest of the product; counterparty-reading-and-more-verify 1c
       measures the row as a relation against the deal verbs. THE LEGORA LOOK
       (owner, 23 Oct 2026): the one face is now the grey pill with no edge,
       the same as every .ui-btn. */
    .ui-btn.pt-verb svg{flex:none;}`;
  document.head.appendChild(el);
}
/* THE SAME TWO BUTTONS, WITHOUT THE CARD THEY USED TO ARRIVE IN.
   On the counterparty's workbench the reading bar was a second card stacked
   under the identity card: one sentence of explanation and two buttons, taking
   a band of height off the top of the document on a page whose whole job is to
   let somebody read a contract. The sentence is not carried up — carrying it up
   would rebuild the bulk being removed — and it was never the thing being
   clicked: each button's title says what it does, in the same words.

   The buttons sit in the identity card beside the type stepper, which is where
   a reader already looks for them.

   portalCompareBar() stays for the older signing screen, whose header is a dark
   band rather than a card with a row to join. */
/* WHY THESE ARE NOT ui-btn-secondary ANY MORE.

   That class exists for "a secondary action beside a primary" — it is
   transparent with a border at 45% opacity, and it recedes on purpose so it
   does not compete with the filled button next to it. There is no filled button
   next to it here. Nothing in this row is the main thing to do; the main thing
   is on the contract. So the pair was receding from a rival that never arrives,
   in a row of four identically-outlined pills, having lost the clock icon that
   used to sit beside them when they lived in a card of their own — no shape to
   aim at, only words. They were missed, repeatedly, by the person who put them
   there.

   Three separate ways to find them now, none of them loud: an icon, an accent
   tint, and a rule that says these two are verbs and the stepper beside them is
   not. The tint follows the Copilot launcher's own treatment (index.html
   #cmd-ai) — a colour-mix against the surface, so it holds in both themes
   rather than assuming a light one. */
function portalReadingBtnsHtml(opts={}){
  /* The negotiation page carries the history as a TAB (portalTabsHtml, which
     wears this button's id), so there it asks for Compare alone: one door onto
     one screen. The signing screen still draws the button. */
  const hist=!opts.noHist&&portalHasHistory();
  const cmp=portalHasCompare();
  return `
    <span class="pw-id-read">
      ${hist?`<button id="pt-hist" class="ui-btn pt-verb pw-id-verb"
        title="${i18t('po_every_change_oldest')}">${
        icon('history','w-3.5 h-3.5',2)}Negotiation history</button>`:''}
      ${cmp?`<button id="pt-compare" class="ui-btn pt-verb pw-id-verb"
        title="${i18t('po_two_versions_side')}">${
        icon('columns','w-3.5 h-3.5',2)}Compare wording</button>`:''}
      ${''/* READY TO SIGN USED TO BE MIRRORED HERE, and it is the real button
             now (owner-asked, 12 Aug 2026). The mirror existed because the act
             had two homes — a copy up here and the live one in the strip below
             — and a copy that recomputed the readiness gate would have been two
             sentences free to disagree. The strip is gone and the verbs moved
             into this row wholesale, so there is one button again, carrying its
             own gate, its own tooltip and its own handler. See
             portalNegoFootHtml, whose slot is now inside .pw-id. */}
    </span>
    <span class="pw-id-rule" aria-hidden="true"></span>`;
}

/* ---------- THEIR OWN "MORE" (owner-asked, 15 Aug 2026) ----------
   The owner's room has an overflow menu with nine rows in three groups. The
   counterparty had none, and three of those rows are things a person reading a
   contract they are being asked to sign obviously wants: a clean PDF, a Word
   file with the marks in it, and the room to read without a header.

   THREE ROWS, AND THE OTHER SIX ARE NOT OVERSIGHTS. Import their Word file
   writes to OUR record; Save as template fills OUR library; Delete this draft
   destroys OUR contract; the sealed Record row is our filing copy. Compare
   versions is the one that looks like a gap and is not — this page already
   carries Compare wording a few pixels to the left, and a second door onto one
   act is the duplication this rulebook opens with.

   NOTES AND FOCUS MODE LEFT IT (29 Sep 2026, Young: neither "should be
   hidden"): Notes is a button beside the bell, Focus a button beside the text
   size. The menu keeps the two files.

   IT IS A MENU AND MUST NEVER BECOME A <select>. PDF, Word and Focus mode are
   ACTS; a select would sit there afterwards wearing the last one as though it
   were a setting. Same rule, same words, as the history head's own menu.

   The .room-menu clothes are the app's, defined once in index.html — this page
   is inside the same document, so it inherits them rather than growing a
   private copy that drifts. */
function portalMoreMenuHtml(){
  const canWord=!!(window.docxExportTracked&&window.redlineDocHtml);
  return `
    <div class="pw-more-wrap">
      ${''/* ---- MORE IS WHITE INSIDE, LIKE ITS NEIGHBOURS (owner-asked 23 Aug
             2026) ---- It carried .pt-verb, which fills the face with
             --color-accent-100: MEASURED rgb(204,251,241) against the
             transparent faces of Ready to sign, Share a read-only copy and
             Decline, all three of which are plain .ui-btn. So the least
             important control in the row was the only filled one and read as
             its primary act.

             THE CLASS IS DROPPED FROM THIS BUTTON, NOT CHANGED. .pt-verb is
             the SIGNING screen's reading verbs, and it wears the workspace
             accent for a reason this rulebook records three times over — a
             neutral control there reads as furniture. Gutting the class to fix
             one button in another row would take that with it. */}
      <button id="pt-more" class="ui-btn pw-id-verb" type="button"
        aria-haspopup="true" aria-expanded="false" title="${i18t('po_more_title')}">
        <span aria-hidden="true" style="font-size:var(--t-card);line-height:1">&#8943;</span>
        <span class="pw-more-word">${i18t('ct_more')}</span>
        <span class="pw-more-caret" aria-hidden="true">${icon('chevD','w-3 h-3')}</span></button>
      <div id="pt-more-menu" class="room-menu hidden">
        <div class="mgroup">${i18t('ct_export')}</div>
        <button type="button" id="pt-pdf" title="${i18t('po_pdf_title')}">${
          icon('printer','w-3.5 h-3.5')}PDF<span class="mnote">${i18t('po_clean_copy')}</span></button>
        ${canWord?`<button type="button" id="pt-word" title="${i18t('po_word_title')}">${
          icon('file','w-3.5 h-3.5')}Word<span class="mnote">${i18t('po_tracked_changes')}</span></button>`:''}
      </div>
    </div>`;
}
/* Opening and closing it, and the three acts. Wired from renderShareWorkbench
   beside the other header controls.

   THE OUTSIDE-PRESS LISTENER IS ARMED ONCE, on the document, and guarded on the
   menu still being there: this header is rebuilt by portalPaintAlerts and by
   every refill of the verb slot, so a listener added per paint would stack one
   per repaint — the same fault the history head's menu was fixed for, in the
   same week. */
let _ptMoreWired=false;
function wirePortalMore(c,p){
  portalArmPageKeys();
  const btn=document.getElementById('pt-more'), menu=document.getElementById('pt-more-menu');
  if(!btn||!menu) return;
  const shut=()=>{ menu.classList.add('hidden'); btn.setAttribute('aria-expanded','false'); };
  if(!btn.dataset.ptWired){
    btn.dataset.ptWired='1';
    btn.addEventListener('click',ev=>{
      ev.stopPropagation();
      const open=menu.classList.toggle('hidden');
      btn.setAttribute('aria-expanded',open?'false':'true');
    });
    /* Every row closes the menu before it acts. A print dialog or a download
       opening over a menu still standing is a menu the reader has to dismiss
       afterwards to see the page they just acted on. */
    document.getElementById('pt-pdf')?.addEventListener('click',()=>{ shut(); portalExportPdf(c); });
    document.getElementById('pt-word')?.addEventListener('click',()=>{ shut(); portalExportWord(c); });
  }
}
/* The two files, ONE function each, pressed from the Copies card (and from
   More, where that menu is drawn). */
function portalExportPdf(c){
  if(window.exportPDF) exportPDF(c);
  else if(window.toast) toast(i18t('po_export_unavailable'),'err');
}
function portalExportWord(c){
  if(window.exportWordTracked)
    exportWordTracked(c,{ side:'counterparty', author:portalResponderName()||portalMyPartyName(PORTAL_OPTS&&PORTAL_OPTS.payload)||(c&&c.counterparty)||'Counterparty' });
  else if(window.toast) toast(i18t('po_export_unavailable'),'err');
}
/* THE PAGE'S DOCUMENT-LEVEL KEYS AND PRESSES, armed once whether or not a
   More menu is drawn (it is not, on the negotiation page, since 29 Sep 2026). */
function portalArmPageKeys(){
  if(_ptMoreWired) return;
  _ptMoreWired=true;
  /* ---- THE WAY OUT OF FOCUS MODE, WIRED ONCE ON THE DOCUMENT ----
     DELEGATED, and armed inside the same once-only guard as the outside-press
     listener above, for the reason this page has already learned twice: this
     header is repainted by portalPaintAlerts and by every verb-slot refill, so
     a listener bound to the element stacks one per paint. Delegation also
     means the button works whichever render put it there.

     rlSetFocus(false) rather than a toggle: this button only ever means LEAVE.
     It cannot be pressed when focus is off, because it is not shown then, and
     a toggle here would turn focus back on if the class ever fell out of step
     with the button's visibility. */
  document.addEventListener('click',ev=>{
    const x=ev.target&&ev.target.closest&&ev.target.closest('[data-rl-focus-exit]');
    if(!x) return;
    if(window.rlSetFocus) rlSetFocus(false);
  });
  /* ---- FOCUS IS A BUTTON ON THE CONTROL ROW NOW (Young picked "Where we
     are", 29 Sep 2026: "the focus mode should not be hidden") ----
     It was a row in this menu; it sits beside the text size, where the
     negotiation page keeps its own. Delegated for the reason above. Focus is
     a way of reading the CONTRACT, so pressed from another tab it goes to
     the Redlines tab first. */
  document.addEventListener('click',ev=>{
    const x=ev.target&&ev.target.closest&&ev.target.closest('#pt-focus');
    if(!x||!window.rlSetFocus) return;
    const on=!(window.rlFocusOn&&rlFocusOn());
    if(on) portalSetTab('redlines');
    rlSetFocus(on);
  });
  document.addEventListener('click',ev=>{
    const m=document.getElementById('pt-more-menu'), b=document.getElementById('pt-more');
    if(!m||!b||m.classList.contains('hidden')) return;
    if(ev.target&&ev.target.closest&&(ev.target.closest('#pt-more-menu')||ev.target.closest('#pt-more'))) return;
    m.classList.add('hidden'); b.setAttribute('aria-expanded','false');
  });
  document.addEventListener('keydown',ev=>{
    if(ev.key!=='Escape') return;
    const m=document.getElementById('pt-more-menu'), b=document.getElementById('pt-more');
    if(!m||m.classList.contains('hidden')) return;
    /* Escape closes the MENU first and does not fall through to focus mode's
       own Escape — one key, one effect per press, nearest layer wins. */
    ev.preventDefault();
    m.classList.add('hidden'); if(b) b.setAttribute('aria-expanded','false');
  });
}
/* ---- READY TO SIGN HAD A MIRROR HERE, AND DOES NOT NEED ONE ----
   From 12 Aug 2026 it was drawn twice: the live button in the strip under the
   header, and a copy beside Compare wording that forwarded its click to it. The
   copy held no opinion of its own on purpose — the readiness gate (negoAlignment)
   lives on the real button, and a second copy of that rule would have been free
   to disagree the day either was edited — so it rendered hidden and mirrored the
   real one's existence, disabled state, label and tooltip.

   The strip is gone (owner-asked, same day: nothing sits in a card across the
   page) and its verbs moved into the identity row wholesale, so there is ONE
   Ready to sign again, in the place the mirror used to stand, carrying its own
   gate. The mirror, its sync, its click forward and its CSS all went with the
   duplication that justified them.

   THE TRAP THIS RECORDS, because it nearly shipped: deleting the strip and
   keeping the mirror would have left NO button at all. The mirror renders
   hidden and un-hides only when it finds the real one — a deliberately safe
   default, and exactly the wrong survivor. Move the real button; delete the
   copy. */

/* ---- THE SAME HISTORY THE OWNER READS, ON THEIR SIDE OF THE GLASS ----
   openHistoryTimeline is the owner's screen and it is mounted here unchanged:
   one component, both chairs, exactly as the workbench itself already is. What
   makes that safe is not a filter added here — it is that this page's contract
   is rebuilt from the SHARE PAYLOAD, which already decided what may cross the
   table. Internal notes never travelled (buildSharePayload walls `note` to the
   counterparty's own), so nothing this screen draws from a note can leak: what
   is never sent needs no hiding.

   ONE THING IT DOES SHOW, and it is worth knowing rather than discovering: the
   AUTHOR string travels whole, and where a change was drafted with Copilot the
   tool can be named in that string. That has always been true of the change
   CARDS on this page; the history is simply another place it appears. Redacting
   it on the way out is not a free fix — the author is inside the change's
   fingerprint, so an edited name makes their copy unable to verify the chain
   and it reports the mismatch as tampering. If it is to be closed, it belongs
   at the point the name is composed, not here.

   The export rides along for the same reason as the timeline: it is a pure
   function of this same rebuilt contract, so it can carry nothing the page
   itself could not. */
function openPortalHistory(p){
  /* On the negotiation page the history is a TAB: go there rather than open a
     second copy of the same screen over it. */
  if(document.getElementById('pt-hist-pane') && document.getElementById('pt-hist')){ portalSetTab('history'); return; }
  if(typeof window.openHistoryTimeline!=='function'){
    toast(i18t('po_history_unavailable2'),'err'); return;
  }
  /* Said out loud rather than left to PORTAL_MODE, which would also answer it:
     this is the counterparty's chair, so the Side filter reads Ours/Theirs from
     where THEY sit. */
  openHistoryTimeline(portalNegoContract(p), {}, { seat:'counterparty' });
}
/* THE WORDING THIS NEGOTIATION STARTED FROM. Round 1's baseline travels in the
   payload (buildSharePayload sends negotiation.baselineText), so "what has been
   done to this contract since the beginning" is answerable on their side even
   when only one version has ever been sent — which is every first round, and
   was exactly when Compare used to disappear. */
function portalOriginalText(){
  const sn=(PORTAL_OPTS.payload&&PORTAL_OPTS.payload.contract&&PORTAL_OPTS.payload.contract.negotiation)||{};
  const rounds=Array.isArray(sn.rounds)?sn.rounds:[];
  const first=rounds.length?rounds.slice().sort((a,b)=>(a.n||0)-(b.n||0))[0]:null;
  return String((first&&first.baselineText)||sn.baselineText||'').trim();
}
function openPortalVersionCompare(p){
  const vs=portalVersions().slice();
  const now=portalCurrentText();
  const items=[];
  const filed=(p&&p.contract&&p.contract.upload&&p.contract.upload.extractedText)||'';
  /* The original leads the list: it is the thing a reader most often wants to
     measure against, and on a first round it is the only other text there is. */
  const orig=portalOriginalText();
  if(orig && normText(orig)!==normText(now||'') && !vs.some(v=>normText(v.text)===normText(orig))
     && normText(orig)!==normText(filed||''))
    items.push({ get label(){ return i18t('po_original_before'); }, text:orig });
  // Same caption on both sides of the deal — "v2 · Edited by Young Mbagaya"
  // reads identically here and in HaTi, so a version can be named out loud.
  const cap=v=>{
    // "v2 · Edited by Young Mbagaya · Young Mbagaya" reads like a stutter, and
    // "· System" says nothing — only append an author the caption omits.
    const named=v.by && v.by!=='System' && !String(v.label||'').toLowerCase().includes(String(v.by).toLowerCase());
    return `v${v.n} · ${v.label}${named?` · ${v.by}`:''}`;
  };
  if(filed.trim() && !vs.some(v=>normText(v.text)===normText(filed)))
    items.push({ get label(){ return i18t('po_paper_as_arrived'); }, text:filed });
  items.push(...vs.map(v=>({ label:cap(v), text:v.text })));
  const last=vs[vs.length-1];
  if(now&&(!last||normText(last.text)!==normText(now))) items.push({ get label(){ return i18t('po_current_reading'); }, text:now });
  /* ---- WHAT THE DOCUMENT WOULD SAY IF EVERY LIVE ASK WERE ACCEPTED ----
     The owner has had this since js/versioning.js:496 and the counterparty had
     not, which is why Compare read as broken on their side exactly when it was
     most wanted: mid-round, two texts that are word-for-word identical because
     tracked changes have not moved the wording yet.

     Built by the product's own negoBuildBody over THIS page's rebuilt contract,
     so it is the same construction the owner sees rather than a second one that
     can disagree. Last in the list, which also makes it the default right-hand
     side — so opening Compare on a live round shows "where we started" against
     "what is being asked for" without touching a control. */
  try{
    if(window.negoBuildBody && window.richToText && window.negoChanges){
      const nc=portalNegoContract(p);
      const pend=negoChanges(nc).filter(x=>x&&x.status==='pending'&&!x.withdrawn).length;
      if(pend){
        const prop=richToText(negoBuildBody(nc,x=>x&&(x.status==='accepted'||(x.status==='pending'&&!x.withdrawn))));
        if(prop.trim() && normText(prop)!==normText(now||''))
          items.push({ label:`Proposed — with ${pend} pending redline${pend===1?'':'s'}`, text:prop });
      }
    }
  }catch(_){ globalThis.hatiQuiet?.('views/portal:openPortalVersionCompare', _); /* one malformed change must not take Compare down */ }
  if(items.length<2) return;
  const opts=items.map((it,i)=>`<option value="${i}">${esc(it.label)}</option>`).join('');
  const SEL='font:inherit;font-size:var(--t-body);border:1px solid var(--color-divider);background:var(--color-surface);padding:7px 9px;border-radius:var(--radius);color:inherit;min-width:0;flex:1';
  const COL='width:100%;max-width:860px;margin-left:auto;margin-right:auto';
  openModal(`
    <div style="height:100%;display:flex;flex-direction:column;min-height:0">
      <div style="flex:none;padding:20px 26px 14px;border-bottom:1px solid var(--color-divider)">
        <div style="${COL}">
          <h3 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-page);margin:0 0 10px">${i18t('po_compare_versions')}</h3>
          <div style="display:flex;align-items:center;gap:var(--s-2);flex-wrap:wrap">
            <select id="pv-a" style="${SEL}">${opts}</select>
            <span style="color:var(--color-neutral-500);flex:none">→</span>
            <select id="pv-b" style="${SEL}">${opts}</select>
            <button id="pv-go" class="ui-btn ui-btn-primary" style="flex:none">${i18t('po_compare')}</button>
          </div>
          <p id="pv-legend" style="font-size:var(--t-meta);color:var(--color-neutral-600);margin:9px 0 0"></p>
        </div>
      </div>
      <div class="scroll-thin" style="flex:1;min-height:0;overflow-y:auto;padding:22px 26px;background:var(--color-bg)">
        <div id="pv-out" style="${COL};font-size:var(--t-body);color:var(--color-neutral-600)">${i18t('po_pick_two_press')} <b>${i18t('po_compare')}</b>.</div>
      </div>
      <div style="flex:none;padding:14px 26px;border-top:1px solid var(--color-divider)">
        <div style="${COL};display:flex;align-items:center;gap:9px">
          <span style="font-size:var(--t-meta);color:var(--color-neutral-600);flex:1">${i18t('po_nothing_sends')}</span>
          <button id="pv-close" class="ui-btn">${i18t('act_close')}</button>
        </div>
      </div>
    </div>`, {maxWidth:'min(1180px, 96vw)', height:'calc(100vh - 40px)'});
  const A=document.getElementById('pv-a'), B=document.getElementById('pv-b');
  A.value=String(Math.max(0,items.length-2)); B.value=String(items.length-1);
  const run=()=>{
    const a=items[Number(A.value)], b=items[Number(B.value)];
    if(!a||!b) return;
    if(a===b){ document.getElementById('pv-out').innerHTML=`<div style="font-size:var(--t-body);color:var(--color-neutral-600)">${i18t('po_same_version')}</div>`; return; }
    /* BOTH SIDES ARE READ IN ONE SHAPE FIRST (owner-reported 23 Aug 2026).
       The comparables on this list come from three different serialisers — the
       negotiation's baseline and the Proposed reading through richToText, a
       captured version through docPlainText, the filed paper straight out of
       the upload — and they do not agree about whether a blank line sits
       between blocks. The diff keeps whitespace runs as tokens, so a pair from
       two different writers reported every gap as a change while the counter
       above it, which ignores whitespace, said almost nothing had moved.
       diffCompareText is the shared reading; through window because it lives
       in another module, with the raw text as the fallback so a stage without
       versioning.js still compares rather than throwing. */
    const rd=window.diffCompareText||(x=>String(x==null?'':x));
    const aText=rd(a.text), bText=rd(b.text);
    const st=(window.diffStats?diffStats(aText,bText):{add:0,del:0});
    document.getElementById('pv-legend').innerHTML=`+${st.add} added · −${st.del} removed ·
      <span style="background:var(--st-green-bg);color:var(--st-green-fg);padding:0 var(--s-1);border-radius:var(--radius)">added</span>
      <span style="background:var(--st-ruby-bg);color:var(--st-ruby-fg);text-decoration:line-through;padding:0 var(--s-1);border-radius:var(--radius)">removed</span>`;
    document.getElementById('pv-out').innerHTML=`<div style="background:var(--color-doc-surface);box-shadow:var(--shadow-md);border-radius:0;padding:30px 36px;font-size:var(--t-card);line-height:1.95;color:var(--color-doc-text);white-space:pre-wrap;font-family:var(--font-body)">${diffHtml(aText,bText)}</div>`;
  };
  document.getElementById('pv-go').addEventListener('click',run);
  document.getElementById('pv-close').addEventListener('click',closeModal);
  run();
}
/* Every control that submits something. Gathered in one place so a press can
   disable the lot: the buttons used to sit live and unchanged through the whole
   round trip, which reads as nothing having happened and invites a second and
   third press on a contract response. */
const PORTAL_ACTIONS=['pt-sign','pt-accept','pt-redline','pt-changes','pt-decline',
  'pt-redline-submit','pc-accept','pc-counter','pc-decline','pt-nego-send',
  /* The room's own controls. On a negotiation link the room IS the page, so a
     press that left THESE live while the request was in flight would look like
     nothing had happened — the exact invitation to press twice this list
     exists to remove. */
  'nego-cp-ready','nego-cp-decline','nego-send-decisions',
  /* The identity row's deal verbs. Ready to sign and Decline were reached
     through a mirror that carried this duty for them; the mirror is gone and
     the real buttons stand where it stood, so they take the duty directly. A
     door that still LOOKS live while the request is in flight is the second
     and third press this list exists to remove. */
  'pt-nego-ready','pt-nego-decline',
  /* THE LAST PRESS BEFORE A SIGNATURE TRAVELS (26 Sep 2026, the overnight
     clean-up): "Sign anyway", "Verify & sign" and "Try signing again" were
     not on this list, so a double press sent the signature twice — the second
     refused as "already submitted", printed over a signature that had in fact
     gone (measured). */
  'pt-unver-go','pt-otp-go','pt-sign-retry'];
function portalActionButtons(){
  return PORTAL_ACTIONS.map(id=>document.getElementById(id)).filter(Boolean);
}
function portalSetBusy(pressedId, label){
  for(const b of portalActionButtons()){
    if(!b.dataset.idle) b.dataset.idle=b.innerHTML;
    b.disabled=true; b.style.opacity='.5'; b.style.cursor='default';
    if(b.id===pressedId) b.innerHTML=window.busyHtml?busyHtml(label||i18t('po_sending')):esc(label||i18t('po_sending'));
  }
}
function portalSetIdle(){
  for(const b of portalActionButtons()){
    /* A Sign button held for a reason stays held (O-5/O-6). */
    b.disabled=!!b.dataset.ptHold; b.style.opacity=''; b.style.cursor='';
    if(b.dataset.idle){ b.innerHTML=b.dataset.idle; delete b.dataset.idle; }
  }
}
/* Answered. The controls stay visible so the page still reads as the thing they
   acted on, but they are spent and say so rather than looking ready to press. */
function portalSetDone(pressedId, label){
  for(const b of portalActionButtons()){
    b.disabled=true; b.style.cursor='default';
    if(b.id===pressedId){
      b.innerHTML=esc(label);
      b.style.opacity='1'; b.style.background='var(--color-neutral-100)';
      b.style.borderColor='var(--color-divider)'; b.style.color='var(--color-neutral-600)';
      b.style.boxShadow='none';
    } else { b.style.opacity='.4'; }
  }
  const rl=document.getElementById('pt-redline-text'); if(rl) rl.readOnly=true;
}
/* THE HEADLINE HAS TO AGREE WITH WHAT JUST HAPPENED.

   Signing left the green banner at the top of the page reading "Ready to sign —
   read the wording below, then sign or respond on the right", with the
   confirmation sitting in a box much further down beside the buttons. So the
   biggest thing on the screen went on instructing someone to do the thing they
   had just done. The buttons were correctly spent; the page still said
   otherwise, and on a page this long that is what a reader takes away. */
/* ---- THE SIGNATURES THE PAPER CARRIES ON THIS PAGE (O-1) ----
   The live list the share route serves, plus the one this reader gave a moment
   ago (held until the next fetch brings it back from the server). Where the
   route served none, the copy's own list. */
let _ptJustSigned=null;
function portalLiveSignatures(c){
  const live=Array.isArray(PORTAL_OPTS&&PORTAL_OPTS.signatures)?PORTAL_OPTS.signatures.slice():((c&&c.signatures)||[]).slice();
  if(_ptJustSigned && !live.some(x=>x&&x.name===_ptJustSigned.name&&(x.side==='theirs'||x.party==='counterparty'))) live.push(_ptJustSigned);
  return live;
}
/* Paint the marks onto whatever signing copy this page is showing. `preview`
   is their own mark, faint, while the email code is being entered. */
function portalPaintSignMarks(c, preview){
  if(!window.pagesSignMarks||!window.pagesSignRows) return;
  const sigs=portalLiveSignatures(c);
  if(preview) sigs.push({ ...preview, side:'theirs', preview:true });
  document.querySelectorAll('#pt-doc .pg-sign article, #doc-canvas').forEach(root=>{
    if(!root.closest('.pg-sign')) return;
    try{ pagesSignMarks(root, pagesSignRows(c, sigs)); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalPaintSignMarks', _);}
  });
}
/* ---- THE FORM BECOMES A RECEIPT (7 Oct 2026, work order O-2) ----
   Once this link's answer was a signature, the sign step stops being a form
   with an "already submitted" note over it: it says what they did, as whom,
   when and how it was checked, and what happens next. Read from the server's
   own record of their answer (lastResponse, which carries the title now), or
   from the signature given a moment ago on this page. */
/* WAS THIS LINK'S ANSWER A SIGNATURE? Then the page says what happened
   (signed, the wording is final), never "ask for a fresh link" (O-3). */
function portalSignedHere(){
  return !!(_ptJustSigned || (PORTAL_OPTS && PORTAL_OPTS.lastResponse && PORTAL_OPTS.lastResponse.action==='sign'));
}
function portalSignedRecord(opts){
  if(_ptJustSigned) return _ptJustSigned;
  const lr=opts&&opts.lastResponse;
  if(lr&&lr.action==='sign') return { name:lr.name||'', title:lr.title||'', at:lr.at||null, verified:lr.verified!==false&&lr.verified!==null };
  return null;
}
function portalReceiptHtml(p, rec){
  const row=(k,v)=>v?`<div style="display:contents"><dt style="color:var(--color-neutral-600)">${esc(k)}</dt><dd style="margin:0;min-width:0;overflow-wrap:anywhere">${v}</dd></div>`:'';
  const who=esc(rec.name||'')+(rec.title?', '+esc(rec.title):'');
  const party=esc(portalMyPartyName(p));
  const when=rec.at?esc(window.fmtDT?fmtDT(rec.at):String(rec.at)):'';
  const mail=(PORTAL_OPTS.share&&PORTAL_OPTS.share.recipientEmail)||'';
  const check=rec.verified?esc(i18t('po_rc_checked',{email:mail||i18t('po_rc_your_address')})):esc(i18t('po_rc_unchecked'));
  const done=!!portalExecuted();
  /* What happens next, said from the order the page already holds. */
  /* NO EMAIL, NO PROMISE OF ONE (8 Oct 2026): with email off the copy is on
     this link, so that is what is said. */
  const mailOn=PORTAL_OPTS.emailConfigured!==false;
  let next=i18t(mailOn?'po_rc_next_told':'po_rc_next_told_nomail',{who:(p&&p.sharedBy)||i18t('po_the_sender')});
  const order=Array.isArray(PORTAL_OPTS.signingOrder)?PORTAL_OPTS.signingOrder:[];
  const waiting=[]; order.forEach(st=>(st.rows||[]).forEach(r=>{ if(!r.signed&&!r.you) waiting.push(r.name||r.party); }));
  if(!done&&waiting.length) next=i18t(mailOn?'po_rc_next_waiting':'po_rc_next_waiting_nomail',{who:waiting.filter(Boolean).slice(0,2).join(', ')});
  return `<div class="ps-receipt" role="status" aria-live="polite">
    <div style="display:flex;align-items:center;gap:8px;font-size:var(--t-card);font-weight:var(--w-title);color:var(--st-green-fg);margin-bottom:10px">${icon('check2','w-4 h-4')} ${esc(i18t('po_rc_you_signed'))}</div>
    <dl style="display:grid;grid-template-columns:auto minmax(0,1fr);gap:5px 14px;margin:0 0 12px;font-size:var(--t-label);line-height:1.45">
      ${row(i18t('po_rc_as'),who)}${row(i18t('po_rc_for'),party)}${row(i18t('po_rc_when'),when)}${row(i18t('po_rc_check'),check)}
    </dl>
    ${done
      ? `<div style="border-radius:var(--radius);background:var(--st-green-bg);color:var(--st-green-fg);padding:9px 11px;font-size:var(--t-label);line-height:1.5;margin-bottom:10px"><b>${esc(i18t('po_rc_all_signed'))}</b> ${esc(i18t('po_rc_final',{who:(p&&p.sharedBy)||i18t('po_the_sender')}))}</div>
         <button type="button" id="pt-rc-pdf" class="ui-btn ui-btn-primary" style="width:100%">${icon('download','w-3.5 h-3.5')} ${esc(i18t('po_rc_download'))}</button>`
      : `<p style="margin:0;font-size:var(--t-label);line-height:1.5;color:var(--color-neutral-700)">${esc(next)}</p>`}
  </div>`;
}
/* After a signature lands: hold it for the paper, paint it into their box,
   and turn the sign step into the receipt. */
function portalAfterSign(p, info){
  _ptJustSigned={ side:'theirs', name:info.name||'', title:info.title||'', at:(window.nowISO?nowISO():new Date().toISOString()),
    image:(info.sig&&info.sig.image)||'', typedName:(info.sig&&info.sig.typedName)||'', font:(info.sig&&info.sig.font)||'',
    verified:!!info.verified };
  try{ portalPaintSignMarks(p.contract); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalAfterSign', _);}
  const body=document.getElementById('pt-sign-body');
  if(body) body.innerHTML=portalReceiptHtml(p,_ptJustSigned);
  document.getElementById('pt-rc-pdf')?.addEventListener('click',()=>portalExportPdf(p.contract));
}
function portalMarkSigned(p, info){
  /* The band this wrote into (#pt-agreed) was removed; the receipt is the
     sign step itself now (portalAfterSign). Kept as a name so a caller that
     still reaches it does the right thing. */
  if(!document.getElementById('pt-agreed')){ portalAfterSign(p, info); return; }
  const band=document.getElementById('pt-agreed');
  const who=esc((info&&info.name)||'You');
  /* ---- AND IT IS SPOKEN ---- (25 Aug 2026)
     This is the single most consequential moment on the counterparty's page —
     they have just executed a contract — and the whole confirmation was a
     BAND REPAINTED IN PLACE, which changes nothing a screen reader is told:
     the page it was reading still says "ready to sign". role="status" is what
     makes the swap an announcement. Set on the ELEMENT rather than in the
     markup, because the band draws in several states and only THIS one is an
     answer to a press. */
  band.setAttribute('role','status');
  band.setAttribute('aria-live','polite');
  band.setAttribute('aria-atomic','true');
  band.style.background='var(--st-green-bg)';
  band.style.borderLeftColor='var(--st-green-fg)';
  band.innerHTML=`
    <span style="flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--st-green-dot);color:#fff;font-size:var(--t-card);font-weight:var(--w-title)" aria-hidden="true">✓</span>
    <span style="flex:1;min-width:220px;line-height:1.5">
      <span style="display:block;font-family:var(--font-heading);font-weight:var(--w-strong);font-size:16px;color:var(--st-green-fg)">${i18t('po_signed_this',{who})}</span>
      <span style="display:block;font-size:var(--t-meta);color:var(--color-neutral-700);margin-top:2px">${fmtDT(nowISO())} · sent to ${esc((p&&p.sharedBy)||'the sender')} at ${esc((p&&p.org)||'their organisation')}. There is nothing further for you to do here — keep this link to read the contract.</span>
    </span>`;
}
/* IS THE DEAL OVER? The one question this page could not ask.

   The server answers it live (`executed` on the share endpoint) because a
   signature that lands after the link was refreshed is exactly the case that
   matters. The payload answers it for a static-mode link, which has no server
   to ask and whose copy is all there is. Either way it is a fact about a deal
   this reader is a party to, and it is the fact that ends their round. */
function portalExecuted(){
  const srv=PORTAL_OPTS&&PORTAL_OPTS.executed;
  if(srv) return { at:(srv&&srv.at)||null };
  const pc=PORTAL_OPTS&&PORTAL_OPTS.payload&&PORTAL_OPTS.payload.contract;
  return (pc&&pc.executed) ? { at:pc.executed.at||null } : null;
}
/* Every reason this copy cannot be submitted, in one read. Three of them
   existed and were checked one at a time in five places; the fourth — the
   contract has been signed — was checked nowhere at all. */
/* HANDED OVER TO THEM (26 Sep 2026, redline here, sign there): the agreed
   words left the sender's workspace as a Word file to be signed on this side,
   so nothing answered here can change them. The server refuses an answer too;
   this is the sentence that stops a reader writing one. */
const portalHandedOver = () => !!(PORTAL_OPTS && PORTAL_OPTS.handover && PORTAL_OPTS.handover.live);
/* ---- SIGNING HAS STARTED (Young, 30 Sep 2026) ----
   A signing link retires the negotiation link it follows (the server's
   shareRetiredBySigning). That is not "a newer copy was sent to you" — the
   signing link may have gone to somebody else on their side — so this page
   says what happened and follows the signing on its Signing tab. */
function portalSigningStarted(){
  const s=PORTAL_OPTS&&PORTAL_OPTS.superseded;
  return (s && s.reason==='signing-link-issued') ? s : null;
}
const portalReadOnly = () => !!(PORTAL_OPTS.superseded||PORTAL_OPTS.responded||portalExecuted()||portalHandedOver());
/* The deal is done, the link is answered, or the wording has moved on since it
   was sent. Any of the three means nothing on this page can be submitted, and
   the page should say so at the top rather than letting someone fill a form
   that will be refused. */
function portalClosedBanner(){
  /* Executed first. A signed contract that is ALSO an older copy is finished
     either way, and "a newer version was sent to you" would send the reader
     looking for a link that no longer has anything for them to do. */
  const done=portalExecuted();
  if(done) return `
    <div id="pt-executed" style="display:flex;align-items:flex-start;gap:var(--s-3);border:1px solid var(--st-green-line);background:var(--st-green-bg);border-left:4px solid var(--st-green-fg);border-radius:var(--radius);padding:13px 17px;margin:0 0 18px;box-shadow:var(--shadow-sm)">
      <span style="flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--st-green-dot);color:#fff;font-size:var(--t-meta);font-weight:var(--w-title)" aria-hidden="true">✓</span>
      <span style="flex:1;min-width:0;line-height:1.5">
        <span style="display:block;font-size:var(--t-card);font-weight:var(--w-strong);color:var(--st-green-fg)">${i18t('po_executed_sealed')}</span>
        <span style="display:block;font-size:var(--t-meta);color:var(--st-green-fg);margin-top:2px">The wording is final and read-only${done.at?` — signed ${fmtDT(done.at)}`:''}. You can still read this copy and keep this link. Nothing further can be proposed, decided or signed here; if something has to change, ask ${esc((PORTAL_OPTS.payload&&PORTAL_OPTS.payload.sharedBy)||'the sender')} to record an amendment.</span>
      </span>
    </div>`;
  /* THE AGREED WORDS ARE WITH THEM TO SIGN, or the version handed over was
     withdrawn. The file is theirs to download from here; the design and the
     signing are theirs. A withdrawn version says so, so nobody signs it. */
  const ho=PORTAL_OPTS&&PORTAL_OPTS.handover;
  if(ho&&ho.live) return `
    <div id="pt-handover" style="display:flex;align-items:flex-start;gap:var(--s-3);border:1px solid var(--st-steel-line);background:var(--st-steel-bg);border-left:4px solid var(--st-steel-dot);border-radius:var(--radius);padding:13px 17px;margin:0 0 18px;box-shadow:var(--shadow-sm)">
      <span style="flex:1;min-width:0;line-height:1.5">
        <span style="display:block;font-size:var(--t-card);font-weight:var(--w-strong);color:var(--st-steel-fg)">${esc(i18t('po_ho_title'))}</span>
        <span style="display:block;font-size:var(--t-meta);color:var(--st-steel-fg);margin-top:2px">${esc(i18t('po_ho_line',{ when:fmtDT(ho.at), sender:(PORTAL_OPTS.payload&&PORTAL_OPTS.payload.sharedBy)||i18t('po_the_sender') }))}</span>
        ${PORTAL_OPTS.token?`<a id="pt-ho-file" class="ui-btn" style="margin-top:8px;display:inline-flex;text-decoration:none" href="api/shares/${encodeURIComponent(PORTAL_OPTS.token)}/handover-file${portalTicket(PORTAL_OPTS.token)?`?t=${encodeURIComponent(portalTicket(PORTAL_OPTS.token))}`:''}" download>${esc(i18t('po_ho_download'))}${ho.fileName?` · ${esc(ho.fileName)}`:''}</a>`:''}
      </span>
    </div>`;
  /* Only over the copy that WAS handed over: a round sent on this link after
     the reopen is the new version, and it says nothing about the old one. */
  const pAt=String((PORTAL_OPTS.payload&&PORTAL_OPTS.payload.at)||'');
  if(ho&&ho.withdrawnAt&&(!pAt||pAt<=String(ho.withdrawnAt))) return `
    <div id="pt-handover-withdrawn" style="display:flex;align-items:flex-start;gap:var(--s-3);border:1px solid var(--st-ruby-line);background:var(--st-ruby-bg);border-left:4px solid var(--st-ruby-dot);border-radius:var(--radius);padding:13px 17px;margin:0 0 18px;box-shadow:var(--shadow-sm)">
      <span style="flex:1;min-width:0;line-height:1.5">
        <span style="display:block;font-size:var(--t-card);font-weight:var(--w-strong);color:var(--st-ruby-fg)">${esc(i18t('po_ho_withdrawn_title'))}</span>
        <span style="display:block;font-size:var(--t-meta);color:var(--st-ruby-fg);margin-top:2px">${esc(i18t('po_ho_withdrawn_line',{ when:fmtDT(ho.at), gone:fmtDT(ho.withdrawnAt), sender:(PORTAL_OPTS.payload&&PORTAL_OPTS.payload.sharedBy)||i18t('po_the_sender') }))}</span>
      </span>
    </div>`;
  const sup=PORTAL_OPTS.superseded;
  if(!sup || portalSigningStarted()) return '';
  return `
    <div id="pt-superseded" style="display:flex;align-items:flex-start;gap:var(--s-3);border:1px solid var(--st-ruby-line);background:var(--st-ruby-bg);border-left:4px solid var(--st-ruby-dot);border-radius:var(--radius);padding:13px 17px;margin:0 0 18px;box-shadow:var(--shadow-sm)">
      <span style="flex:none;margin-top:1px;color:var(--st-ruby-fg);display:inline-flex">${icon('alert','w-4 h-4')}</span>
      <span style="flex:1;min-width:0;line-height:1.5">
        <span style="display:block;font-size:var(--t-card);font-weight:var(--w-strong);color:var(--st-ruby-fg)">${i18t('po_older_copy')}</span>
        <span style="display:block;font-size:var(--t-meta);color:var(--st-ruby-fg);margin-top:2px">A newer version of this contract was sent to you on ${fmtDT(sup.at)}. You can still read this copy and compare it, but signing or responding has to happen on the most recent link. If you cannot find it, ask ${esc((PORTAL_OPTS.payload&&PORTAL_OPTS.payload.sharedBy)||'the sender')} to send it again.</span>
      </span>
    </div>`;
}
function portalRoundBanner(c, p){
  const decided=(c.rounds||[]).filter(r=>r.resolution&&r.resolution.decision);
  if(!decided.length) return '';
  const latest=decided[decided.length-1];
  const accepted=decided.filter(r=>r.resolution.decision==='accepted').length;
  const org=esc((p&&p.org)||'The other side');
  const verb=latest.resolution.decision==='accepted'?'accepted your proposed changes':'reviewed your proposed changes';
  const tally=decided.length>1
    ? `${accepted} of your ${decided.length} rounds accepted`
    : (latest.resolution.decision==='accepted'?'Your edits were adopted':'Your edits were not adopted');
  return `
    <div id="pt-banner" style="display:flex;align-items:center;gap:var(--s-3);flex-wrap:wrap;border:1px solid var(--st-amber-line);background:var(--st-amber-bg);border-left:4px solid var(--st-amber-dot);border-radius:var(--radius);padding:13px 17px;margin:0 0 18px;box-shadow:var(--shadow-sm)">
      <span class="pt-pip" style="flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--st-amber-dot);color:#fff;font-size:var(--t-card);font-weight:var(--w-title)">!</span>
      <span style="flex:1;min-width:200px;line-height:1.45">
        <span style="display:block;font-size:var(--t-card);font-weight:var(--w-strong);color:var(--st-amber-fg)">${org} ${verb}</span>
        <span style="display:block;font-size:var(--t-meta);color:var(--color-neutral-600);font-family:var(--font-mono)">${i18t('po_round_tally',{n:latest.n,tally,when:fmtDT(latest.resolution.at||latest.at)})}</span>
      </span>
      ${latest.resolution.decision==='accepted'?`<span style="flex:none;font-size:var(--t-meta);color:var(--st-amber-fg)">${i18t('po_wording_reflects')}</span>`:''}
    </div>
    <style>
      @keyframes pt-pulse{0%,100%{box-shadow:0 0 0 0 rgba(184,134,43,.55)}50%{box-shadow:0 0 0 6px rgba(184,134,43,0)}}
      #pt-banner .pt-pip{animation:pt-pulse 1.9s ease-out infinite}
      @media (prefers-reduced-motion:reduce){ #pt-banner .pt-pip{animation:none} }
    </style>`;
}
/* ---- the conversation, beside the document ----
   The portal could tell a reader THAT their round was turned down and never
   why: the reasoning lived in a parallel email thread, which is exactly the
   fragmentation this product exists to end. Both halves of every round now
   travel in the share payload (buildSharePayload), and this renders them as
   what they are — a conversation about a document, next to the document.

   Everything here is counterparty-facing and every field is escaped: comments
   are typed by people on both sides, and this page has no login. */
function portalThreadHtml(c, p){
  const rounds=(c&&c.rounds)||[];
  const said=rounds.filter(r=>r.comment || (r.resolution&&r.resolution.comment));
  if(!said.length) return '';
  // raw here on purpose: bubble() escapes every field it is given, and escaping
  // twice would print "Mwangi &amp; Sons" at the counterparty
  const org=(p&&p.org)||'The other side';
  const bubble=(who,when,text,mine)=>`
    <div style="display:flex;flex-direction:column;gap:2px;align-items:${mine?'flex-end':'flex-start'}">
      <div style="font-size:var(--t-label);color:var(--color-neutral-500);font-family:var(--font-mono)">${esc(who)}${when?` · ${fmtDT(when)}`:''}</div>
      <div style="max-width:92%;border:1px solid ${mine?'var(--color-divider)':'var(--color-accent-300)'};background:${mine?'var(--color-bg)':'var(--color-accent-100)'};border-radius:var(--radius);padding:var(--s-2) 11px;font-size:var(--t-meta);line-height:1.55;color:var(--color-neutral-800)">${esc(text)}</div>
    </div>`;
  /* What was said about individual clauses, under the round it belonged to.
     A reason attached to one change is more use than the same words in a lump
     at the top, and it is where the reader is already looking. */
  const clauseExchanges=(r,orgName)=>{
    const parts=(r.blockDecisions||[]).filter(b=>b.note||b.reply);
    if(!parts.length) return '';
    return `<div style="display:flex;flex-direction:column;gap:7px;margin-top:2px">${parts.map(b=>`
      <div style="border:1px solid var(--color-divider);border-radius:var(--radius);padding:7px 10px;background:var(--color-bg)">
        <div style="font-size:var(--t-meta);line-height:1.55;color:var(--color-neutral-800)">
          ${b.before?`<span style="text-decoration:line-through;color:var(--st-ruby-fg)">${esc(String(b.before).trim())}</span> `:''}
          ${b.after?`<span style="color:var(--st-green-fg)">${esc(String(b.after).trim())}</span>`:''}
          <span style="font-size:var(--t-label);font-weight:var(--w-title);margin-left:6px;color:${b.decision==='accept'?'var(--st-green-fg)':'var(--st-ruby-fg)'}">${b.decision==='accept'?'ADOPTED':'NOT ADOPTED'}</span>
        </div>
        ${b.note?`<div style="margin-top:var(--s-1);font-size:var(--t-label);color:var(--color-neutral-700)"><b>${i18t('po_you_said')}</b> ${esc(b.note)}</div>`:''}
        ${b.reply?`<div style="margin-top:3px;font-size:var(--t-label);color:var(--color-neutral-700)"><b>${esc(orgName)}:</b> ${esc(b.reply)}</div>`:''}
      </div>`).join('')}</div>`;
  };
  const verdict=r=>{
    if(!r.resolution||!r.resolution.decision) return '';
    const ok=r.resolution.decision==='accepted';
    return `<div style="font-size:var(--t-label);font-weight:var(--w-strong);color:${ok?'var(--st-green-fg)':'var(--st-ruby-fg)'};margin-left:2px">${ok?'Adopted':'Not adopted'}${r.resolution.at?` · ${fmtDT(r.resolution.at)}`:''}</div>`;
  };
  return `
    <div id="pt-thread" style="border:1px solid var(--color-divider);background:var(--color-surface);border-radius:var(--radius);padding:14px 18px;margin:0 0 18px;box-shadow:var(--shadow-sm)">
      <div style="display:flex;align-items:center;gap:var(--s-2);margin-bottom:11px">
        <span style="flex:none;color:var(--color-accent);display:inline-flex">${icon('history','w-4 h-4')}</span>
        <span style="font-size:var(--t-body);font-weight:var(--w-strong)">${i18t('po_discussion_so_far')}</span>
        <span style="margin-left:auto;font-size:var(--t-label);color:var(--color-neutral-500);font-family:var(--font-mono)">${said.length} round${said.length===1?'':'s'}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:var(--s-3)">
        ${said.map(r=>`
          <div style="display:flex;flex-direction:column;gap:6px;border-left:2px solid var(--color-divider);padding-left:11px">
            <div style="font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-neutral-500)">${i18t('po_round_n',{n:esc(String(r.n))})}</div>
            ${r.comment?bubble(r.by||'You', r.at, r.comment, true):''}
            ${r.resolution&&r.resolution.comment?bubble(org, r.resolution.at, r.resolution.comment, false):''}
            ${clauseExchanges(r, org)}
            ${verdict(r)}
          </div>`).join('')}
      </div>
    </div>`;
}
/* Points this reader raised that were NOT adopted, and are therefore still
   live between the parties. A rejected change that simply disappears reads as
   agreement; it is not. */
function portalOpenPointsHtml(c, p){
  const pts=(c&&c.openPoints)||[];
  if(!pts.length) return '';
  const org=esc((p&&p.org)||'The other side');
  /* A reply box on the point itself. This card carries the disagreement — it is
     where the reader meets "Net-30 stands, or a 2% price increase" — and until
     now the only thing it offered was an instruction to open a formal round.
     Answering a sentence with a sentence belongs here, not in a panel further
     down the page behind a dropdown of every clause in the contract. */
  /* NO REPLY BOX HERE ANY MORE. These boxes were wired by wirePortalDiscuss,
     which went with the discussion panel — leaving a Send button that did
     nothing, which is the exact fault this product has spent a session
     removing. The panel was deleted with no replacement, so the reply goes with
     it and the card is what it says it is: the points still open between the
     parties, for reading. Proposing wording is still the redline; answering a
     specific change is still its thread in the negotiation room. */
  const canReply=false;
  return `
    <div id="pt-openpoints" style="border:1px solid var(--st-amber-line);background:var(--st-amber-bg);border-radius:var(--radius);padding:14px 18px;margin:0 0 18px;box-shadow:var(--shadow-sm)">
      <div style="display:flex;align-items:center;gap:var(--s-2);margin-bottom:9px">
        <span style="flex:none;color:var(--st-amber-dot);display:inline-flex">${icon('alert','w-4 h-4')}</span>
        <span style="font-size:var(--t-body);font-weight:var(--w-strong);color:var(--st-amber-fg)">${i18t('po_still_open_between')}</span>
        <span style="margin-left:auto;font-size:var(--t-label);color:var(--st-amber-fg);font-family:var(--font-mono)">${pts.length} point${pts.length===1?'':'s'}</span>
      </div>
      ${''/* NAME A CONTROL THAT IS ACTUALLY ON THIS SCREEN. This said "press
             Propose edits", which no button has been called since the respond
             panel was rewritten, and which does not exist at all on a link
             issued for signature — so the one card carrying the live
             disagreement pointed at nothing. */}
      <p style="margin:0 0 10px;font-size:var(--t-meta);line-height:1.55;color:var(--st-amber-fg)">${org} did not adopt ${pts.length===1?'this change':'these changes'}. The wording below is unchanged in the contract. ${
        portalIssuedForSigning(p)
          ? `This link was sent to you for signature, so the wording cannot be edited on it — press <b>${i18t('po_not_ready_sign')}</b> and tell ${org} what you want changed.`
          : `Press <b>${i18t('po_not_ready_sign')}</b> and then <b>Change the wording yourself</b> to come back on ${pts.length===1?'it':'them'}.`}</p>
      <div style="display:flex;flex-direction:column;gap:var(--s-2)">
        ${pts.map((pt,i)=>`
          <div style="border:1px solid var(--st-amber-line);background:var(--color-surface);border-radius:var(--radius);padding:9px var(--s-3);font-size:var(--t-meta);line-height:1.6">
            ${pt.before?`<div><span style="font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-neutral-500)">${i18t('po_contract_says')}</span>
              <div style="color:var(--color-neutral-800)">${esc(pt.before)}</div></div>`:''}
            ${pt.after?`<div style="margin-top:5px"><span style="font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-neutral-500)">${i18t('po_you_asked_for')}</span>
              <div style="color:var(--st-ruby-fg)">${esc(pt.after)}</div></div>`:''}
            ${pt.ask?`<div style="margin-top:5px;font-size:var(--t-meta);color:var(--color-neutral-700)"><b>${i18t('po_you_said')}</b> ${esc(pt.ask)}</div>`:''}
            ${pt.reason?`<div style="margin-top:var(--s-1);font-size:var(--t-meta);color:var(--color-neutral-700)"><b>${i18t('po_their_reply')}</b> ${esc(pt.reason)}</div>`:''}
            ${canReply?discussPointReplyHtml('point:'+pt.id, PORTAL_OPTS.messages||[], {
              idp:'pt-op-'+i, mine:'counterparty',
              label:'Still open — '+discussTrim(pt.after||pt.before,60),
              placeholder:'e.g. Would you take Net-45?' }):''}
          </div>`).join('')}
      </div>
    </div>`;
}

/* ---- talking about a point, without proposing wording ----
   The counterparty could say a great deal about this contract and only ever by
   redrafting it: every exchange had to wear the costume of a formal round. This
   is the light channel — a question, an answer, a "would you take Net-45?" —
   and it deliberately changes nothing about the document. */
function portalDiscussTopics(c){
  return window.discussTopics ? discussTopics(c, portalCurrentText() || docPlainText(c)) : [];
}
function portalDiscussHtml(c, p){
  if (!window.discussPanelHtml) return '';
  // static-mode shares have no server to carry a conversation; offering a box
  // that could not deliver would be worse than not offering one
  const live = !!PORTAL_OPTS.token;
  return discussPanelHtml({
    messages: PORTAL_OPTS.messages || [],
    topics: portalDiscussTopics(c),
    mine: 'counterparty',
    idp: 'pt-discuss',
    get title(){ return i18t('po_ask_or_reply'); },
    get blurb(){ return i18t('po_discuss_blurb',{ org:(p && p.org) || i18t('po_the_sender') }); },
    disabled: !live,
    get disabledNote(){ return i18t('po_discuss_off'); },
  });
}
function wirePortalDiscuss(c, p){
  if (!window.wireDiscussPanel || !PORTAL_OPTS.token) return;
  const topics = portalDiscussTopics(c);
  const post = async (topic, topicLabel, body) => {
    const author = fval('pt-name') || (PORTAL_OPTS.share && PORTAL_OPTS.share.recipientName) || '';
    if (!author) throw new Error('Enter your full name in the panel on the right first.');
    return api('shares/' + PORTAL_OPTS.token + '/messages', 'POST', { author, topic, topicLabel, body });
  };
  /* Both surfaces repaint together: a reply sent on an open point has to appear
     in the general thread too, or the two would tell different stories about
     the same conversation. */
  const repaint = res => {
    PORTAL_OPTS.messages = (res && res.messages) || PORTAL_OPTS.messages || [];
    const panel = document.getElementById('pt-discuss-panel');
    if (panel) panel.outerHTML = portalDiscussHtml(c, p);
    const points = document.getElementById('pt-openpoints');
    if (points) points.outerHTML = portalOpenPointsHtml(c, p);
      if (window.toast) toast(i18t('po_sent_unchanged'));
  };
  wireDiscussPanel({ idp: 'pt-discuss', topics, send: post, onSent: repaint });
  if (window.wireDiscussPoints) wireDiscussPoints({ send: post, onSent: repaint });
}

/* ---- editing a clause at a time (item 4, phase 1) ----
   The counterparty used to be handed the entire agreement as one stretch of
   plain text in a single box: scroll to find clause 4, edit it in place, and
   write one comment covering every unrelated change. It invited accidental
   deletions, and it was Erik's whole impression of the product while the
   owner's side had become clause-aware.

   The unit is the line, because the shared text is already one line per block —
   richToText emits it that way, so a heading, a paragraph and a numbered clause
   each arrive as exactly one line. Editing one line and rejoining is therefore
   EXACT: with nothing edited the reassembled text is the original, byte for
   byte, which is the property that makes this safe to do at all.

   Nothing about the wire format changes. The reassembled text goes down the
   same redline route as before, so the server, the owner's review screen and
   every existing test see precisely what they saw before. */
let PORTAL_CLAUSE_EDITS = {};
/* Phase 2: a reason per clause. One comment per round meant "we need changes to
   payment, delivery and liability" arriving as a single lump, leaving the other
   side to work out which sentence explained which edit. A reason belongs to the
   change it is about. */
let PORTAL_CLAUSE_NOTES = {};
function portalClauseUnits(text){
  return String(text==null?'':text).split('\n').map((line,i)=>({
    i, text:line, kind:(window.docLineKind?docLineKind(line):'text'),
    prefix:(window.docClausePrefix?docClausePrefix(line):'') }));
}
/* Rebuild the whole document from the units and whatever was changed. */
function portalClauseText(units, edits){
  const e=edits||{};
  return units.map(u=>Object.prototype.hasOwnProperty.call(e,u.i)?e[u.i]:u.text).join('\n');
}
function portalClauseEditorHtml(c){
  const units=portalClauseUnits(portalCurrentText()||docPlainText(c));
  const rows=units.filter(u=>u.text.trim()).map(u=>{
    const edited=Object.prototype.hasOwnProperty.call(PORTAL_CLAUSE_EDITS,u.i);
    const shown=edited?PORTAL_CLAUSE_EDITS[u.i]:u.text;
    const heading=u.kind==='heading';
    return `
      <div data-cl="${u.i}" style="border:1px solid ${edited?'var(--st-amber-dot)':'var(--color-divider)'};background:${edited?'var(--st-amber-bg)':'var(--color-surface)'};border-radius:var(--radius);padding:10px 13px">
        <div data-cl-view="${u.i}" style="display:flex;align-items:flex-start;gap:10px">
          <span style="flex:1;min-width:0;font-size:${heading?'13.5px':'13px'};line-height:1.7;${heading?'font-weight:var(--w-title);letter-spacing:.02em;':''}color:var(--color-doc-text);white-space:pre-wrap">${esc(shown)}</span>
          <button data-cl-edit="${u.i}" class="ui-btn ui-btn-sm" style="flex:none">${edited?'Edit again':'Change'}</button>
        </div>
        ${edited?`<div style="margin-top:6px;font-size:var(--t-label);color:var(--st-amber-fg);display:flex;align-items:center;gap:7px;flex-wrap:wrap">
          <span>${i18t('po_you_changed_this')}</span>
          ${PORTAL_CLAUSE_NOTES[u.i]?`<span style="color:var(--color-neutral-700);font-size:var(--t-label)">“${esc(PORTAL_CLAUSE_NOTES[u.i])}”</span>`:''}
          <button data-cl-undo="${u.i}" type="button" class="ui-link">${i18t('po_undo')}</button></div>`:''}
      </div>`;
  }).join('');
  const n=Object.keys(PORTAL_CLAUSE_EDITS).length;
  return `
    <div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:11px">
      <span style="font-size:var(--t-meta);color:var(--color-neutral-700)">${i18t('po_press')} <b>${i18t('po_change')}</b> ${i18t('po_on_any_clause')}</span>
      <span style="flex:1"></span>
      <span id="pt-cl-count" style="font-size:var(--t-meta);font-weight:var(--w-strong);color:${n?'var(--st-amber-fg)':'var(--color-neutral-500)'}">${n?`${n} change${n===1?'':'s'}`:'No changes yet'}</span>
    </div>
    <div id="pt-cl-list" style="display:flex;flex-direction:column;gap:7px">${rows}</div>`;
}
function wirePortalClauseEditor(c, p){
  const host=document.getElementById('pt-clause-editor'); if(!host) return;
  const units=portalClauseUnits(portalCurrentText()||docPlainText(c));
  const repaint=()=>{ host.innerHTML=portalClauseEditorHtml(c); wire(); };
  function wire(){
    host.querySelectorAll('[data-cl-edit]').forEach(b=>b.addEventListener('click',()=>{
      const i=Number(b.getAttribute('data-cl-edit'));
      const row=host.querySelector(`[data-cl="${i}"]`); if(!row) return;
      const cur=Object.prototype.hasOwnProperty.call(PORTAL_CLAUSE_EDITS,i)?PORTAL_CLAUSE_EDITS[i]:units[i].text;
      row.innerHTML=`
        <textarea data-cl-input="${i}" spellcheck="false" style="width:100%;min-height:78px;border:var(--fld-edge);border-bottom:var(--fld-under);border-radius:var(--fld-r);padding:9px 11px;font:inherit;font-size:var(--t-body);line-height:1.7;color:var(--color-doc-text);background:var(--fld-bg);outline:none;resize:vertical">${esc(cur)}</textarea>
        <label style="display:block;margin-top:7px">
          <span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-600);margin-bottom:3px">${i18t('po_why_optional')}</span>
          <textarea data-cl-note="${i}" class="chat-field" rows="1" placeholder="e.g. Net-60 is our standard payment term." style="width:100%;border:var(--fld-edge);border-bottom:var(--fld-under);border-radius:var(--fld-r);padding:7px 10px;font:inherit;font-size:var(--t-meta);background:var(--fld-bg);outline:none">${esc(PORTAL_CLAUSE_NOTES[i]||'')}</textarea>
        </label>
        <div style="display:flex;gap:7px;justify-content:flex-end;margin-top:7px">
          <button data-dlg-cancel data-cl-cancel="${i}" class="ui-btn ui-btn-sm">${i18t('act_cancel')}</button>
          <button data-cl-save="${i}" class="ui-btn ui-btn-sm ui-btn-primary">${i18t('po_keep_this_change')}</button>
        </div>`;
      const ta=row.querySelector(`[data-cl-input="${i}"]`); if(ta){ ta.focus(); }
      row.querySelector(`[data-cl-cancel="${i}"]`).addEventListener('click',repaint);
      row.querySelector(`[data-cl-save="${i}"]`).addEventListener('click',()=>{
        const v=ta?ta.value:'';
        if(window.chatFieldWire) chatFieldWire(row);
        const noteEl=row.querySelector(`[data-cl-note="${i}"]`);
        const note=noteEl?String(noteEl.value||'').trim():'';
        // a clause edited back to what it said is not a change, and carries no reason
        if(v===units[i].text){ delete PORTAL_CLAUSE_EDITS[i]; delete PORTAL_CLAUSE_NOTES[i]; }
        else { PORTAL_CLAUSE_EDITS[i]=v; if(note) PORTAL_CLAUSE_NOTES[i]=note; else delete PORTAL_CLAUSE_NOTES[i]; }
        repaint();
      });
    }));
    host.querySelectorAll('[data-cl-undo]').forEach(b=>b.addEventListener('click',()=>{
      const i=Number(b.getAttribute('data-cl-undo'));
      delete PORTAL_CLAUSE_EDITS[i]; delete PORTAL_CLAUSE_NOTES[i]; repaint();
    }));
  }
  repaint();          // render first, THEN attach — wire() alone had nothing to bind to
}
/* The per-clause reasons, in a shape the other side can match to what they see.
   The owner reviews DIFF FRAGMENTS ("thirty (30)" → "sixty (60)"), not line
   numbers, so a note keyed by line index would be meaningless there. Each note
   travels with the whole line before and after the change, which is enough for
   the review screen to line them up. */
function portalClauseNotes(c){
  const units=portalClauseUnits(portalCurrentText()||docPlainText(c));
  const out=[];
  for(const key of Object.keys(PORTAL_CLAUSE_EDITS)){
    const i=Number(key);
    const note=String(PORTAL_CLAUSE_NOTES[i]||'').trim();
    if(!note || !units[i]) continue;
    out.push({ before:units[i].text, after:PORTAL_CLAUSE_EDITS[i], note:note.slice(0,600) });
  }
  return out;
}
/* The text the counterparty is proposing, whichever surface they used. */
function portalProposedText(c){
  const ta=document.getElementById('pt-redline-text');
  if(ta && !document.getElementById('portal-plain')?.classList.contains('hidden')) return ta.value||'';
  const units=portalClauseUnits(portalCurrentText()||docPlainText(c));
  return portalClauseText(units, PORTAL_CLAUSE_EDITS);
}

/* ---- the negotiation, as the counterparty sees it --------------------------
   THE SAME COMPONENT the owner uses (js/views/negotiation.js), rendered with
   side:'counterparty'. Not a portal-shaped imitation of it — the same file, the
   same three panes, the same fingerprints, the same margin badges.

   Before this, the two sides read screens built from different code: the owner
   reviewed a redline in reviewProposedRound's modal while the counterparty was
   handed the document as clauses to retype. Both were reasonable screens and
   neither could be checked against the other, so "we are both looking at the
   same thing" was a claim rather than a property. Now it is a property, and
   f37 asserts it by diffing what the two sides render.

   Decisions taken here are held on this page until the reader sends them. There
   is no per-change write endpoint and inventing one would mean a public,
   no-login URL that mutates a contract on every click; the response route that
   already carries a redline carries the decisions too, as `negoDecisions`. */
let PORTAL_NEGO_DECISIONS = {};
/* Asks of THEIR OWN that the owner refused and they have chosen to withdraw.
   Held here for the same reason and sent on the same call: withdrawing is what
   clears the deadlock a single refusal creates, and a withdrawal that never
   left the browser is a deadlock the reader believes they have already
   cleared. */
let PORTAL_NEGO_WITHDRAWN = {};
/* Whether this reader has already signalled readiness on this page load. */
let PORTAL_READY_SENT = false;
/* DECISIONS ALREADY SENT, on this page load.

   The room repaints after a send, and it repaints from the SHARE PAYLOAD — a
   snapshot taken before the decisions existed. Clearing the held decisions
   without remembering them therefore put every card back to "pending" with
   Accept and Reject on it a moment after the reader had answered and sent it,
   which reads as the send having done nothing. The one impression this whole
   change exists to remove.

   So an answered-and-sent decision stays answered on their screen. It is not
   pretending: it is what they sent, and the next copy of the link carries it
   back from the owner's record as the real status. */
let PORTAL_NEGO_SENT = {};
let PORTAL_NEGO_WITHDRAWN_SENT = {};
/* WHAT THE RECORD ITSELF SAYS, as the link last served it.

   Held decisions are kept in the browser and the record is kept on the server,
   and the page has to be able to tell them apart — otherwise a decision that
   was sent, applied and came back on a refreshed payload is indistinguishable
   from one still sitting in this browser waiting to go. It was not
   distinguishable: reloading a link whose answers had been applied offered
   "Undo" on them, and one harmless click brought back "Send 1 decision" for an
   answer the owner was already holding.

   So the payload's own statuses are kept beside the held ones. A held decision
   that says what the record already says is not held — it is finished, and it
   is dropped. */
let PORTAL_NEGO_FILED = {};
/* CHANGES THIS READER HAS ASKED FOR, and the reason they need somewhere to go.

   The room gives the counterparty a Change button on every clause, and pressing
   it files a real fingerprinted change in their name. It then had NOWHERE TO
   GO. The postbox in the change index counted decisions only — answers to the
   owner's asks — so a counterparty who did the one thing the room exists for
   was left with a change index full of their own work, two buttons reading
   Decline and Ready to sign, and no send. Close the tab and it was gone. The
   owner's app never heard of it.

   Held here exactly as decisions are, and posted on the same response call as
   `negoProposed`. The owner's side re-files each one through negoFileChange, so
   the fingerprint and the chain are minted on the record copy rather than
   trusted from a public page. */
let PORTAL_NEGO_PROPOSED = {};
let PORTAL_NEGO_PROPOSED_SENT = {};
/* ---- THE READ-ONLY COPY THIS READER CAN HAND ON ----
   Their insurer, their counsel, their board wants to READ the deal. Until now
   the only thing they could hand over was this link — which carries the power
   to ANSWER, and answers made on it are made in their name. So the honest move
   was to forward nothing, and the dishonest one was easy.

   `POST shares/:token/derive-view` has minted a strictly weaker ticket since
   Stage 8 and nothing in any page ever called it: the route was proven by
   f123 and unreachable by a human. This is the door.

   NOTHING ABOUT IT IS HELD ON THIS PAGE ANY MORE (12 Aug 2026). A minted link
   used to be kept in a list and drawn under the verbs, so it could survive the
   repaint that answering a change causes. The panel was removed at the owner's
   ask, and the list went with it rather than lingering as state nothing reads
   and every save writes: the link is handed over once, in a dialog, at the
   moment it is minted — see openDerivedLinkDialog. The durable record of who
   holds what was never here anyway; it is the owner's own share panel, which
   lists every child link and can revoke any of them. */
/* Exactly the route's own conditions, read on this side so the button is
   absent rather than refused. A view link cannot delegate (privilege
   laundering) and a signing link's holder was asked to sign, not to
   distribute — both are 403s at the server, and a button that always fails is
   worse than no button. */
function portalCanDerive(){
  if (!PORTAL_OPTS.token || portalReadOnly()) return false;
  if (PORTAL_OPTS.viewOnly === true) return false;
  return (PORTAL_OPTS.purpose || 'negotiate') === 'negotiate';
}
/* WHO IS ANSWERING. Read from the room first, because the room is the page the
   counterparty was sent and the field is in it; then from the respond panel,
   which is where it lives on a signing link; then from the address the sender
   put on the share.

   Reading only `#pt-name` was the second of the three reasons their Send did
   nothing: that input sits on the page UNDERNEATH the full-window room, so once
   the room became the landing it was unreachable, and every send failed its own
   first line — "Enter your full name" — against a box nobody could see.

   A PERSON, never an organisation. The contract's `counterparty` is a company
   and is deliberately not in this chain: filing "Nordfrakt Logistik AB" as the
   name of whoever pressed the button would put a company where a signature
   needs a human. It is a display fallback only — see portalResponderLabel. */
function portalResponderName(){
  /* ---- THE HEADER'S NAME BOX IS GONE, AND THE CHAIN GREW A LINK ----
     #nego-cp-name stays first because the signing screen and the retired room
     still draw a box; the remembered name is what the workbench's box used to
     leave behind, and it is a PERSON, typed by them.

     share.recipientName is LAST rather than gone. It is whatever the sender
     typed into the recipient field, which on real links is regularly the
     counterparty COMPANY — and the box carried exactly that as its seed, so a
     reader who pressed Send without touching it filed the organisation anyway.
     Keeping it here therefore preserves today's behaviour rather than changing
     it; what is lost is the chance to correct it, and what replaces that is
     the remembered name above it, which the reader's own typing sets. */
  return fval('nego-cp-name') || fval('pt-name')
    || (window.negoRememberedName ? negoRememberedName() : '')
    || portalRecipientPerson();
}
/* ---- A COMPANY IS NOT A PERSON (8 Oct 2026) ----
   The recipient field often holds the counterparty COMPANY, and the trail then
   read "accepted by Juno Limited". Where it names a party (or our own org)
   rather than a person, it is no answer: portalEnsureResponderName asks the
   reader's name once, at their first Send, and remembers it. */
function portalRecipientPerson(){
  const n=String((PORTAL_OPTS.share&&PORTAL_OPTS.share.recipientName)||'').trim();
  if(!n) return '';
  const fold=s=>String(s||'').replace(/\s+/g,' ').trim().toLowerCase();
  const p=PORTAL_OPTS.payload||{}, ct=p.contract||{};
  const firms=[ct.counterparty, p.org, ct.party].concat(Array.isArray(ct.parties)?ct.parties.map(x=>x&&x.name):[]).map(fold).filter(Boolean);
  return firms.includes(fold(n)) ? '' : n;
}
/* ---- ASKED ONCE, WHEN IT MATTERS ----
   The box that used to stand in the header for the whole sitting collected one
   string: the person stamped on every change filed and every comment posted
   from this page. The owner asked for the box to go (12 Aug 2026); the fact it
   collected cannot go with it — portalRespond and portalNegoComment both refuse
   without it, and refusing while pointing at a box that no longer exists is the
   "a page whose Send could never succeed" fault this file already carries a
   scar from.

   So the chain above answers first — and on almost every link it does, because
   the sender addressed the link to somebody. The question is asked ONLY when
   every link in that chain is empty, which is the state that used to be a hard
   refusal pointing at a box: a dead end, and now a way forward. Remembered on
   the way through, so it is asked once per browser and not once per press.
   Returns '' when the reader cancels, and the caller refuses exactly as it did.

   NOT asked on the common path, deliberately. A modal between a reader and the
   Send they just pressed is a worse interruption than the box it replaces, and
   it would be asking a question the page can already answer. */
async function portalEnsureResponderName(){
  const have=portalResponderName();
  if(have) return have;
  if(!window.promptDialog) return '';
  const given=await promptDialog({
    title:i18t('po_who_are_you'),
    message:i18t('po_who_are_you_why'),
    label:i18t('ng_your_full_name'),
    value:'', placeholder:i18t('ng_your_full_name'),
    confirmLabel:i18t('act_save'),
  });
  const name=String(given==null?'':given).trim();
  if(!name) return '';
  if(window.negoRememberName) negoRememberName(name);
  return name;
}
/* The same name, for showing on the screen, where an organisation is a better
   answer than a blank. Never used to attribute a response. */
const portalResponderLabel = c =>
  portalResponderName() || portalMyPartyName(PORTAL_OPTS&&PORTAL_OPTS.payload) || (c&&c.counterparty) || 'The counterparty';
/* What changed, on the landing page.
   The sender approved this list on step 1 of Share and it travelled with the
   link — so someone opening the link a week later still sees what they were
   asked to look at, rather than an unexplained document. It is shown ABOVE the
   contract because "what am I being asked about" comes before "here is
   everything". Escaped and rendered as plain lines: it is text a person typed,
   and it is never markup. */
/* ---- RETIRED, 13 Aug 2026 — THE FOURTH DRAWING OF THE SENDER'S NOTE ----
   This panel was headed "What changed" and looked like a summary the product
   had produced. It was not: it was filled from `changeSummary`, which is the
   sender's own step-1 textarea in the share dialog — the same words the
   banner and the respond-panel box printed, wearing a third title. Leaving it
   would have meant the covering note was still on the counterparty's screen,
   which is the thing being removed.

   The function is kept as a stub rather than deleted so an older payload
   still carrying the field cannot start drawing it again through some other
   caller. Nothing calls it. It draws nothing. Flag any new call as stale.
   The MINT stops writing the field at all — see doSend in js/core.js. */
function portalChangeSummaryHtml(){ return ''; }

/* ---------- WORK IN PROGRESS SURVIVES A RELOAD ----------

   Everything this reader has done and not yet sent lives in three module
   variables, and a module variable is exactly as durable as the tab. So a
   counterparty who answered four changes, closed the laptop and came back had
   answered nothing: the page rebuilt from the share payload and every card was
   undecided again. Wording they had typed into a Change went the same way, and
   that is more work to lose than a click.

   It is now kept in their own browser, against the link it belongs to. Three
   properties matter and each is deliberate:

     · IT IS NOT A RECORD. Nothing here has been agreed with anybody. It is a
       draft of a reply, and it says so on every card until it is sent.
     · IT IS KEYED BY THE LINK. A different link is a different negotiation, and
       held answers must never follow a reader from one deal to another.
     · IT EXPIRES. A draft reply nobody sent three months ago is not something
       to resurrect on a link that has moved on several rounds since.

   Every read and write is wrapped: this page runs on a no-login origin where
   localStorage can throw outright, and a convenience that cannot remember must
   never be able to take the page down. */
const PORTAL_HELD_KEY = t => `hati.negoHeld.${t}`;
const PORTAL_HELD_TTL = 30*24*60*60*1000;        // a month, then it is stale news
function portalSaveHeld(){
  const t=PORTAL_OPTS&&PORTAL_OPTS.token; if(!t) return;
  try{
    const any=Object.keys(PORTAL_NEGO_DECISIONS).length
      || Object.keys(PORTAL_NEGO_WITHDRAWN).length
      || Object.keys(PORTAL_NEGO_PROPOSED).length;
    if(!any){ localStorage.removeItem(PORTAL_HELD_KEY(t)); return; }
    localStorage.setItem(PORTAL_HELD_KEY(t), JSON.stringify({ v:1, at:Date.now(),
      decisions:PORTAL_NEGO_DECISIONS, withdrawn:PORTAL_NEGO_WITHDRAWN,
      proposed:PORTAL_NEGO_PROPOSED }));
  }catch(e){ globalThis.hatiQuiet?.('views/portal:portalSaveHeld', e); /* a browser that will not remember is not a reason to stop */ }
}
function portalLoadHeld(){
  PORTAL_NEGO_DECISIONS={}; PORTAL_NEGO_WITHDRAWN={}; PORTAL_NEGO_PROPOSED={};
  const t=PORTAL_OPTS&&PORTAL_OPTS.token; if(!t) return;
  portalLoadSent();
  try{
    const raw=localStorage.getItem(PORTAL_HELD_KEY(t)); if(!raw) return;
    const held=JSON.parse(raw);
    if(!held || held.v!==1) return;
    if(!held.at || (Date.now()-held.at)>PORTAL_HELD_TTL){ localStorage.removeItem(PORTAL_HELD_KEY(t)); return; }
    PORTAL_NEGO_DECISIONS=held.decisions&&typeof held.decisions==='object'?held.decisions:{};
    PORTAL_NEGO_WITHDRAWN=held.withdrawn&&typeof held.withdrawn==='object'?held.withdrawn:{};
    PORTAL_NEGO_PROPOSED=held.proposed&&typeof held.proposed==='object'?held.proposed:{};
    /* An older blob may still carry `derived` — ignored rather than migrated.
       Those links are live on the server and listed in the owner's panel; the
       copy this page kept was only ever for drawing a panel that is gone. */
  }catch(e){ globalThis.hatiQuiet?.('views/portal:portalLoadHeld', e); PORTAL_NEGO_DECISIONS={}; PORTAL_NEGO_WITHDRAWN={}; PORTAL_NEGO_PROPOSED={}; }
}
/* ---- AND WHAT WAS SENT SURVIVES A RELOAD (26 Sep 2026, the overnight
   clean-up) ----
   PORTAL_NEGO_SENT lived only in memory, and Send clears the held store. So a
   reader who answered, sent and reloaded before the owner's browser had
   collected the answer met the change as "Awaiting you" again, with Accept and
   Reject live — and a second, different answer was posted on top of the first
   and applied after it, leaving two "decided" lines on the owner's trail.
   Measured: two responses waiting, the change ending "rejected".

   Kept per link beside the held store, for the same month, and only ANSWERS
   and WITHDRAWALS: their ids are the owner's own. A proposal is not kept here
   — the owner's copy re-files it under an id of its own, so a remembered one
   could never be matched to its filed twin and would draw twice; a proposal
   sent again is caught by the owner's side as a duplicate anyway.

   It is dropped the moment the record catches up (portalNegoContract), and not
   read at all once the server says the last answer from this link has been
   applied — from then on the copy of the link IS the record, and a memory kept
   past that point would hide a change the owner reopened afterwards. */
const PORTAL_SENT_KEY = t => `hati.negoSent.${t}`;
function portalSaveSent(){
  const t=PORTAL_OPTS&&PORTAL_OPTS.token; if(!t) return;
  try{
    const any=Object.keys(PORTAL_NEGO_SENT).length || Object.keys(PORTAL_NEGO_WITHDRAWN_SENT).length;
    if(!any){ localStorage.removeItem(PORTAL_SENT_KEY(t)); return; }
    localStorage.setItem(PORTAL_SENT_KEY(t), JSON.stringify({ v:1, at:Date.now(),
      decisions:PORTAL_NEGO_SENT, withdrawn:PORTAL_NEGO_WITHDRAWN_SENT }));
  }catch(e){ globalThis.hatiQuiet?.('views/portal:portalSaveSent', e); /* a browser that will not remember is not a reason to stop */ }
}
function portalLoadSent(){
  const t=PORTAL_OPTS&&PORTAL_OPTS.token; if(!t) return;
  /* A sitting that has sent something already knows what it sent. */
  if(Object.keys(PORTAL_NEGO_SENT).length || Object.keys(PORTAL_NEGO_WITHDRAWN_SENT).length) return;
  try{
    const lr=PORTAL_OPTS.lastResponse;
    if(lr && lr.applied===true){ localStorage.removeItem(PORTAL_SENT_KEY(t)); return; }
    const raw=localStorage.getItem(PORTAL_SENT_KEY(t)); if(!raw) return;
    const sent=JSON.parse(raw);
    if(!sent || sent.v!==1) return;
    if(!sent.at || (Date.now()-sent.at)>PORTAL_HELD_TTL){ localStorage.removeItem(PORTAL_SENT_KEY(t)); return; }
    PORTAL_NEGO_SENT=sent.decisions&&typeof sent.decisions==='object'?sent.decisions:{};
    PORTAL_NEGO_WITHDRAWN_SENT=sent.withdrawn&&typeof sent.withdrawn==='object'?sent.withdrawn:{};
  }catch(e){ globalThis.hatiQuiet?.('views/portal:portalLoadSent', e); PORTAL_NEGO_SENT={}; PORTAL_NEGO_WITHDRAWN_SENT={}; }
}
/* Sent, or overtaken by the record — either way it is no longer a draft. */
function portalDropHeld(){
  const t=PORTAL_OPTS&&PORTAL_OPTS.token; if(!t) return;
  try{ localStorage.removeItem(PORTAL_HELD_KEY(t)); }catch(e){ globalThis.hatiQuiet?.('views/portal:portalDropHeld', e);}
}

/* Is this answer already somewhere other than this browser? Either it has been
   sent from this page, or the record itself already carries it. Both mean the
   answer is not waiting on anybody, and re-registering it as held is what made
   a settled decision ask to be sent again. */
function portalDecisionSettled(ch){
  const sent=PORTAL_NEGO_SENT[ch.id];
  if(sent && sent.status===ch.status) return true;
  return PORTAL_NEGO_FILED[ch.id]===ch.status;
}
/* Does this ask's wording differ from that copy of it (none counts as differing)? Text and rich body both,
   canonically, so serialisation noise is not a revision */
function portalAskDiffers(a, b){
  if(!a || !b) return true;
  const canon=h=>{ try{ return window.canonicalRich?canonicalRich(String(h||'')):String(h||''); }catch(_){ globalThis.hatiQuiet?.('views/portal:canon', _); return String(h||''); } };
  return String(a.newText||'')!==String(b.newText||'') || canon(a.bodyHtml)!==canon(b.bodyHtml);
}
function portalNegoContract(p){
  /* A contract-shaped record for the component to read. The changes and the
     baseline come from the payload, so this page cannot show a fingerprint the
     owner's copy does not have. */
  const src = (p && p.contract) || {};
  const c = migrateContract({ ...src, status:'Under Review',
    folder: src.folder || (TEMPLATES[src.template]||{}).folder || 'corp' });
  c.changes = Array.isArray(src.changes) ? src.changes.map(x=>({ ...x, thread:(x.thread||[]).slice() })) : [];
  /* THE DISCUSSION CHANNEL, ON THE RECORD THE ROOM READS — and MERGED IN, not
     merely handed over.

     A reply on a fingerprint cannot be written to this page's copy of the
     contract: the copy is rebuilt from the share payload on every repaint, and
     the payload is a snapshot taken before the reply existed. So the reply is
     filed as a message under the change's own topic, and it has to be put back
     here on the way through — exactly as PORTAL_NEGO_PROPOSED is for wording
     they have asked for, and for exactly the same reason.

     Without this, a counterparty typed an answer, saw it appear, pressed Accept
     on the same change a moment later, and watched their own words vanish. The
     reply was never lost — it was on the server the whole time — but a page
     that shows you your comment and then takes it away has told you it was
     lost, which is the same thing to the person reading it. */
  const msgs = Array.isArray(PORTAL_OPTS.messages) ? PORTAL_OPTS.messages : [];
  c._messages = msgs;
  /* baselineBody carries the durable clause ids the changes are anchored on.
     Rebuilding it from the text projection instead would re-segment the
     document and mint FRESH ids on this page, and every fingerprint the owner
     filed would then name a clause that does not exist here. */
  const sn = src.negotiation || {};
  c.negotiation = { round:sn.round||1,
    turn:sn.turn||'owner', turnAt:sn.turnAt||null,
    baselineBody:sn.baselineBody||'',
    baselineText:sn.baselineText||portalCurrentText()||docPlainText(c)||'',
    chainHead:sn.chainHead||null, chainSeq:sn.chainSeq||0,
    hashV:sn.hashV||null,
    /* Who has signalled readiness, both sides. Without it their page cannot
       tell them where the deal stands — they would reopen the link after
       saying they were ready and find no trace of having said it. */
    ready:sn.ready||undefined,
    /* THE ROUNDS THAT ARE OVER, rebuilt from the payload — see buildSharePayload.
       The round carries the ids of the changes that belonged to it and the
       changes themselves arrive once, in the payload's change list, so this is
       where the two are put back together.

       AND IT TAKES THEM OUT OF THE LIVE LIST. That list is what the index draws
       as "on the table"; before this, every change ever decided was in it, so
       something settled two rounds ago sat among this round's open questions
       looking exactly as live as they did. */
    rounds:[],
    seq:sn.seq||c.changes.length };
  const archived = new Set();
  for (const r of (Array.isArray(sn.rounds) ? sn.rounds : [])){
    const ids = Array.isArray(r.changeIds) ? r.changeIds : [];
    for (const id of ids) archived.add(id);
    c.negotiation.rounds.push({ n:r.n, at:r.at||null,
      baselineBody:r.baselineBody||'', baselineText:r.baselineText||'',
      changes:c.changes.filter(x=>x&&ids.includes(x.id)).map(x=>({ ...x })) });
  }
  if(archived.size) c.changes = c.changes.filter(x=>x&&!archived.has(x.id));
  /* Changes THIS reader asked for, put back. The payload is a snapshot taken
     before they existed, so rebuilding from it alone would make a change they
     filed a moment ago vanish on the room's next repaint. Sent ones stay too:
     they are answered from the owner's record on the next copy of the link. */
  for(const [id,src] of [...Object.entries(PORTAL_NEGO_PROPOSED_SENT).map(x=>[x[0],{...x[1],sentByMe:true}]),
                         ...Object.entries(PORTAL_NEGO_PROPOSED)]){
    const at=c.changes.findIndex(x=>x.id===id);
    if(at<0){ c.changes.push({ ...src, id }); continue; }
    /* A REVISION OF AN ASK THAT HAD ALREADY ARRIVED (22 Oct 2026, the bug log: "revising their own ask that
       has ALREADY been sent revises it in place, and the revision is lost on the next repaint"): the
       payload still carries the version that went; while it is still pending there, the revision held
       here (or sent and not yet answered) is what this reader sees, under the same number */
    const was=c.changes[at];
    if(src.revises && was && was.status==='pending' && was.authorSide==='counterparty' && portalAskDiffers(was, src))
      c.changes[at]={ ...was, ...src, id, thread:was.thread||[] };
  }
  /* THE COUNTER HAS TO CLEAR WHAT IS ALREADY HELD, or the second ask collides
     with the first. negoNextId mints from negotiation.seq, and seq is rebuilt
     from the payload on every repaint — so a reader who asked for two changes
     got CHG-001 twice, the re-injection above saw the id already present, and
     their second ask silently replaced their first. */
  /* EVERY id this negotiation has ever used, not just the ones still on the
     table. Taking the closed rounds out of the live list above must not take
     their ids out of the counter — CHG-001 to CHG-005 archived and nothing live
     would restart the count at CHG-001, and a reader's next ask would arrive
     wearing a fingerprint that already belongs to something else. */
  const everyChange=c.changes.concat(
    ...(c.negotiation.rounds||[]).map(r=>r.changes||[]));
  const held=everyChange.map(x=>/^CHG-(\d+)$/.exec(String(x.id||'')))
    .filter(Boolean).map(m=>Number(m[1]));
  c.negotiation.seq=Math.max(c.negotiation.seq||0, everyChange.length, ...(held.length?held:[0]));
  /* AND SO DOES THE HASH CHAIN. negoIssue links each new change onto
     `chainHead` and stamps it with `++chainSeq`, both of which the payload
     answers for — as it stood before any of these existed. Rebuilding from the
     payload alone therefore gave a reader's second ask the same seq as their
     first and a prevChangeHash pointing past it, and the room told them, in
     red, that their own chain was broken. Wind both forward to the last record
     actually on this page. */
  const chain=everyChange.filter(x=>x&&x.hash&&(x.seq||0)>(c.negotiation.chainSeq||0));
  if(chain.length){
    const last=chain.reduce((a,b)=>((b.seq||0)>=(a.seq||0)?b:a));
    c.negotiation.chainHead=last.hash;
    c.negotiation.chainSeq=last.seq||c.negotiation.chainSeq;
  }
  /* Every thread, whole, on every change — including the ones this reader filed
     themselves a moment ago, which is why it runs after they have been put
     back. */
  if(window.negoMergedThread)
    for(const ch of c.changes) ch.thread = negoMergedThread(c, ch, msgs);
  /* What the record says about each change, before this page's own held
     answers are laid over it. Read from the payload, which IS the record as of
     the last time the link was caught up. */
  PORTAL_NEGO_FILED={};
  for(const x of (Array.isArray(src.changes)?src.changes:[]))
    if(x&&x.id) PORTAL_NEGO_FILED[x.id]=x.status||'pending';
  /* A SENT ANSWER THE RECORD NOW CARRIES IS NOT MEMORY ANY MORE — it is the
     record, and it is let go (and so is one whose change the copy of the link
     no longer holds: its round has closed). See portalSaveSent. */
  { let moved=false;
    const gone=new Set((Array.isArray(src.changes)?src.changes:[]).filter(x=>x&&x.id&&x.withdrawn).map(x=>x.id));
    for(const id of Object.keys(PORTAL_NEGO_SENT)){
      const f=PORTAL_NEGO_FILED[id], sent=PORTAL_NEGO_SENT[id];
      if(f===undefined || (sent && f===sent.status)){ delete PORTAL_NEGO_SENT[id]; moved=true; } }
    for(const id of Object.keys(PORTAL_NEGO_WITHDRAWN_SENT))
      if(PORTAL_NEGO_FILED[id]===undefined || gone.has(id)){ delete PORTAL_NEGO_WITHDRAWN_SENT[id]; moved=true; }
    if(moved) portalSaveSent(); }
  // a decision taken on this page but not yet sent is shown as taken
  for(const ch of c.changes){
    // sent first, then held — a decision taken again after sending wins
    const s=PORTAL_NEGO_SENT[ch.id];
    if(s) ch.status=s.status, ch.reply=s.reply||ch.reply||null, ch.sentByMe=true;
    let d=PORTAL_NEGO_DECISIONS[ch.id];
    /* The record has caught up with this answer, so it is not waiting on
       anything any more. Kept as a held decision it would go on offering Undo
       and asking to be sent a second time. */
    if(d && PORTAL_NEGO_FILED[ch.id]===d.status){ delete PORTAL_NEGO_DECISIONS[ch.id]; d=null; portalSaveHeld(); }
    if(d){ ch.status=d.status; ch.reply=d.reply||ch.reply||null; ch.sentByMe=false;
      /* ANSWERED HERE, NOT YET ANYWHERE ELSE. The one state on this page that
         looks finished and is not: the card says "accepted" and the other side
         has heard nothing. The component draws it; the page is the only thing
         that knows it. */
      ch.heldByMe=true; }
    // and so is an ask of their own they have taken off the table
    if(PORTAL_NEGO_WITHDRAWN[ch.id]||PORTAL_NEGO_WITHDRAWN_SENT[ch.id])
      ch.withdrawn={ by:portalResponderLabel(c), side:'counterparty', at:nowISO() };
  }
  /* A COUNTER HELD ON THIS PAGE NAMES ITS COUNTER (8 Oct 2026). The held
     decision carries the status alone, so the parked ask read "Under #" with
     no number: the counter that parks it is the one whose bundle names it. */
  for(const ch of c.changes){
    if(!ch || ch.status!=='countered' || ch.counteredBy) continue;
    const top=c.changes.find(x=>x&&x!==ch&&Array.isArray(x.bundle)&&x.bundle.some(b=>b&&b.id===ch.id));
    if(top) ch.counteredBy=top.id;
  }
  return c;
}
/* WHICH SCREEN IS THIS LINK?

   Two, and the contract decides — not a button.

     NEGOTIATING — changes are on the table and undecided. The link IS the
     negotiation room: the same three panes, spacing and navigation the owner
     is looking at, opened as the page rather than hidden behind "Open the
     negotiation room". A counterparty who has to find a button to reach the
     thing they were sent has been sent a lobby, not a document.

     SIGNING — every change is resolved, or none was ever proposed. Then the
     room is the wrong screen: there is nothing left to redline, and what they
     need is the clean document and the signing panel. Showing three panes of
     an empty change index at that point is asking someone to read a diff of
     nothing.

   Read from the record, so it cannot claim a state the changes do not support.
   `superseded` and `responded` copies stay on the reading view either way —
   they are history, and history is not signable. */
/* Did the SENDER issue this link for signature, as against did this page work
   out that a signing screen is the sensible one to show?

   portalNegoPhase answers the second question and is right to infer — a link
   created before purposes existed still has to open on something. This answers
   the first, and never infers: purposeChosen is set only where somebody picked
   'Sign' in the share dialog. Everything else — a legacy link, a link on a
   contract with nothing proposed yet — is not a signing link and keeps every
   verb it has always had. */
function portalIssuedForSigning(p){
  return !!(p && (p.purposeChosen==='sign'
    || (PORTAL_OPTS && PORTAL_OPTS.purpose==='sign')));
}
function portalNegoPhase(p){
  const src=(p&&p.contract)||{};
  const changes=(Array.isArray(src.changes)?src.changes:[]).filter(x=>x&&x.status!=='superseded');
  const pending=changes.filter(x=>x.status==='pending').length;
  /* An executed contract joins them. It is the strongest form of the same
     fact: this copy is history, and history is not signable. */
  if(portalReadOnly()) return { phase:'read', changes:changes.length, pending };
  /* THE LINK SAYS WHAT IT IS. It used to be worked out from the change set,
     and the arithmetic made a decision that is not arithmetic's to make:
     resolve the last change — even by refusing it — and the room the
     counterparty had been negotiating in became a request for their signature,
     with nobody having said the deal was done.

     A negotiation link is the room, resolved or not, until a signing link
     supersedes it. A signing link is the document and the respond panel. Both
     are stated by the sender when the link is made.

     Where no purpose was stated — a link created before purposes existed — the
     old reading still applies, so an existing link opens on exactly the screen
     it opened on yesterday. */
  const purpose=p&&p.purpose;
  /* THE THIRD PURPOSE, and the only one that is not a seat at the table. A
     view link goes to somebody outside the deal, so it is checked before the
     other two and before any inference: a reader who may do nothing must never
     reach a screen assembled for a reader who may do something. The server
     already refuses their requests (refuseIfViewOnly); this is what stops the
     page offering them in the first place. */
  if(purpose==='view'||(p&&p.viewOnly)) return { phase:'view', changes:changes.length, pending, reason:'link-is-view-only' };
  if(purpose==='negotiate') return { phase:'negotiate', changes:changes.length, pending, reason:'link-is-a-negotiation' };
  if(purpose==='sign') return { phase:'sign', changes:changes.length, pending, reason:'link-is-for-signature' };
  if(!changes.length) return { phase:'sign', changes:0, pending:0, reason:'nothing-proposed' };
  if(!pending) return { phase:'sign', changes:changes.length, pending:0, reason:'all-resolved' };
  return { phase:'negotiate', changes:changes.length, pending };
}

function portalNegoHtml(p){
  const src=(p&&p.contract)||{};
  /* The sign branch comes FIRST, before the no-changes early return — a
     contract nobody proposed anything on is the commonest signing link there
     is, and returning '' for it would leave the reader with a document and no
     word about why they were sent it. */
  const phase=portalNegoPhase(p).phase;
  /* THE GREEN BAND IS RETIRED (Signing copy, 28 Sep 2026): what it said is the
     first stage of the list beside the signing copy — see
     portalBeforeSignStagesHtml. portalAgreedHtml has no caller now. */
  if(phase==='sign') return '';
  /* ON A NEGOTIATION LINK THE CARD IS NOTHING BUT A DUPLICATE.

     This used to render the whole negotiation into a card in the page column —
     a summary, a preview pane, a button marked "Open the negotiation room" and
     a second send — and then the room opened over the top of it. Everything in
     the card was unreachable behind a fixed full-window overlay, but it was
     still IN the page: a second "open the room" button and a second send that a
     keyboard could tab to, and a second element for every id the room uses,
     which is what silently rewired half the room's controls to a copy nobody
     could see.

     What survives is the pair of empty hosts. The component still mounts into
     #pt-nego — hidden — because that mount is what the parity test diffs the
     two sides against, and losing it would lose the proof that neither side is
     looking at a lesser screen.

     A negotiation link with nothing on the table is still a negotiation link,
     and still gets the room: this used to return '' for that case, so a
     counterparty invited to negotiate a clean draft landed on a signing panel
     with nowhere to propose anything. */
  if(phase==='negotiate')
    return `
    <div id="pt-nego-wrap" style="border:1px solid var(--color-divider);background:var(--color-surface);border-radius:var(--radius);
      box-shadow:var(--shadow-sm);overflow:hidden;margin:0 0 18px">
      <div style="padding:14px 18px;border-bottom:1px solid var(--color-divider);background:var(--color-bg)">
        <span style="display:block;font-family:var(--font-heading);font-weight:var(--w-strong);font-size:16px">${i18t('po_the_negotiation')}</span>
        <span style="display:block;font-size:var(--t-meta);color:var(--color-neutral-600);line-height:1.55;margin-top:3px">The same workbench ${esc((p&&p.org)||'the sender')} works on — the contract with every change marked, the tracked changes beside it, and the discussion beside those. Accept or reject what they have proposed, press <b>${i18t('po_direct_edit')}</b> ${i18t('po_under_clause_counter')}</span>
      </div>
      <div id="pt-nego" style="padding:var(--s-3)"></div>
      <div id="pt-nego-foot" style="padding:var(--s-3) 18px;border-top:1px solid var(--color-divider);background:var(--color-bg);display:flex;align-items:center;gap:10px;flex-wrap:wrap"></div>
    </div>`;
  if(!Array.isArray(src.changes) || !src.changes.length) return '';
  return `
    <div id="pt-nego-wrap" style="border:1px solid var(--color-divider);background:var(--color-surface);border-radius:var(--radius);
      box-shadow:var(--shadow-sm);overflow:hidden;margin:0 0 18px">
      <div style="padding:14px 18px;border-bottom:1px solid var(--color-divider);background:var(--color-bg);display:flex;align-items:flex-start;gap:11px;flex-wrap:wrap">
        <span style="flex:1;min-width:200px">
          <span style="display:block;font-family:var(--font-heading);font-weight:var(--w-strong);font-size:16px">${i18t('po_the_negotiation')}</span>
          <span style="display:block;font-size:var(--t-meta);color:var(--color-neutral-600);line-height:1.55;margin-top:3px">Every change on this contract, with its own fingerprint. This is the same screen ${esc((p&&p.org)||'the sender')} is looking at — same clauses, same changes, same statuses. Accept or reject the ones they have proposed, or discuss any of them without changing the contract.</span>
        </span>
        ${''/* the workbench mounts below, already visible — there is no room and no door */}
      </div>
      <div id="pt-nego" style="height:min(78vh,860px);padding:var(--s-3)"></div>
      <div id="pt-nego-foot" style="padding:var(--s-3) 18px;border-top:1px solid var(--color-divider);background:var(--color-bg);display:flex;align-items:center;gap:10px;flex-wrap:wrap"></div>
    </div>`;
}
/* The banner that replaces the negotiation once there is nothing to negotiate.

   It says what was settled and how, because "ready to sign" with no account of
   what happened is a request to sign on trust. Everything it states is counted
   from the change records the link was sent with. */
function portalAgreedHtml(p){
  const src=(p&&p.contract)||{};
  const ph=portalNegoPhase(p);
  const changes=(Array.isArray(src.changes)?src.changes:[]).filter(x=>x&&x.status!=='superseded');
  const acc=changes.filter(x=>x.status==='accepted').length;
  const rej=changes.filter(x=>x.status==='rejected').length;
  const org=esc((p&&p.org)||'the sender');
  /* Read from the CHANGE SET, not from the phase's reason. The phase now
     answers "what is this link for", which a link created for signature
     answers the same way whether anything was ever proposed on it or not. What
     was actually negotiated is a different question, and this is it. */
  const line=!changes.length
    ? `No changes were proposed on this contract — ${org} has sent it to you as it stands.`
    : `All ${changes.length} change${changes.length===1?'':'s'} on this contract ${changes.length===1?'has':'have'} been resolved`
      + `${acc?` — ${acc} adopted into the wording`:''}${rej?`, ${rej} not taken`:''}. Nothing is outstanding between you.`;
  return `
    <div id="pt-agreed" style="border:1px solid var(--st-green-line);background:var(--st-green-bg);border-left:4px solid var(--st-green-fg);border-radius:var(--radius);
      padding:14px 18px;margin:0 0 18px;display:flex;align-items:flex-start;gap:var(--s-3);flex-wrap:wrap">
      <span style="flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--st-green-dot);color:#fff;font-size:var(--t-card);font-weight:var(--w-title)" aria-hidden="true">✓</span>
      <span style="flex:1;min-width:220px;line-height:1.5">
        ${''/* ---- IT DOES NOT SAY "READY TO SIGN" WHERE NOTHING CAN BE ----
               Where nobody has been named to sign, the amber notice beside the
               Sign button says so — and a green heading at the top of the same
               page promising the opposite is the contradiction a reader
               resolves by deciding the product is broken. The FACT this banner
               carries is still true and still worth saying: there is nothing
               outstanding between the two sides. Only the heading moves, and
               only on the state where it would be a lie. */}
        <span style="display:block;font-family:var(--font-heading);font-weight:var(--w-strong);font-size:16px;color:var(--st-green-fg)">${
          (p&&p.signingOpen===false)?i18t('po_nothing_outstanding'):i18t('po_ready_to_sign')}</span>
        <span style="display:block;font-size:var(--t-meta);color:var(--color-neutral-700);margin-top:2px">${line} ${
          (p&&p.signingOpen===false)?i18t('po_read_then_respond'):i18t('po_read_then_act')}</span>
      </span>
      ${''/* ---- IT OPENS THE RECORD, NOT A SECOND WORKBENCH ----
             (owner-asked, 12 Aug 2026.) This used to unhide a read-only copy of
             the negotiation workbench in the page: the round queue, the document
             with its marks and the whole Tracked Changes column, mounted under
             the wording somebody was about to sign. What a reader wants at that
             moment is the ACCOUNT of what happened, which is the history the
             owner reads and which this page has always been able to open — so
             the door leads there instead, through openPortalHistory, the same
             one function "Negotiation history" above it calls. The space goes
             back to the wording.

             THE BUTTON IS DRAWN ONLY WHERE THERE IS SOMETHING TO SHOW, which is
             the same question portalHasHistory asks of the same records, so the
             door can never open onto an empty dialog. Wired in the signing
             screen's own wiring rather than in wirePortalNego — that function
             returns early when #pt-nego is absent, and #pt-nego is exactly what
             this branch no longer draws. */}
      ${changes.length?`<button id="pt-nego-open" class="ui-btn" style="flex:none"
        title="${i18t('po_every_change_oldest')}">${i18t('po_review_what_changed')}</button>`:''}
    </div>`;
}

/* ---- WHERE THE DEAL VERBS ARE STANDING ----
   Two pages draw #pt-nego-foot from this one builder. On the SIGNING screen it
   is the foot of the negotiation card, with room for a sentence beside the
   buttons. On the negotiation workbench it is a group inside the identity row
   (owner-asked, 12 Aug 2026) — a header has room for verbs and none for
   paragraphs, so the words stand down there and are said where they are
   already said. Set by whichever renderer built the slot; read by the builder.
   A flag rather than a DOM probe: the builder must give the same answer
   whether or not the slot happens to be mounted when it runs. */
let PORTAL_FOOT_COMPACT=false;
/* ---- DID OUR ROUND REACH THEM? (owner-reported 23 Aug 2026, MK-349) ----
   This page has always stamped a change "Sent" off its own memory of pressing
   the button, and had no way to learn what happened next — so it went on
   saying "Sent" whether the owner had collected the round or not, and a reader
   whose acceptance was sitting uncollected could not tell.

   THREE READINGS, AND THE THIRD IS SILENCE. 'received' and 'waiting' are facts
   the server reports off the answer's own row; null is an older link whose row
   records nothing, and an unknown must not be printed as a "no" — the same
   rule negoTheirCopy states for the mirror of this question on the owner's
   side. Silence changes nothing and claims nothing.

   IT COMES BACK LIVE. The page re-fetches the share while it is open, so this
   turns over from "waiting" to "received" under the reader without a reload —
   which is the whole point: the moment their round lands is the moment they
   want to stop wondering. */
/* ---- HAVE THEY ALREADY SAID THEY ARE READY? (owner-reported 23 Aug 2026:
   "when i click ready to sign button it greys out correctly but when I refresh
   the page, the ready to sign is back to normal") ----
   The spent state was PORTAL_READY_SENT alone — a flag in THIS SITTING's
   memory, which a reload wipes. So the button came back live over a readiness
   that had already gone, and the obvious thing to do with a live button is
   press it again.

   THE RECORD IS THE DURABLE HALF, and it already travels: buildSharePayload
   carries `negotiation.ready` for BOTH sides, so their own signal comes back
   with the next copy of the link and survives any reload. The sitting's flag
   stays in front of it because the record lags — it is written when the owner
   collects the round, and between the press and that moment only this page
   knows.

   A REFUSED READINESS CORRECTLY LEAVES THE BUTTON LIVE, and that is the reason
   this reads the record rather than "did I send one": a claim that went stale
   between the press and the collection is not recorded, and the reader must be
   able to say it again once whatever was outstanding is settled. */
function portalReadySpent(){
  if(PORTAL_READY_SENT) return true;                       // this sitting, ahead of everything
  const n=(PORTAL_OPTS.payload&&PORTAL_OPTS.payload.contract&&PORTAL_OPTS.payload.contract.negotiation)||null;
  if(n && n.ready && n.ready.counterparty) return true;    // the RECORD has it — definitive
  /* IN FLIGHT. The record lags: it is written when the owner's browser collects
     the round, which on the live beat is up to forty-five seconds after the
     press. Between those two moments the server is the only thing that knows,
     and it says so on lastResponse — so a reload in that window still finds the
     button spent instead of offering the same claim a second time.

     AND `applied` IS WHAT TELLS A REFUSAL FROM A DELIVERY. Marked applied while
     the record still shows no readiness means it was read, judged and REFUSED
     (it went stale between the press and the collection). That claim was never
     recorded, so the button must come back — the reader has to be able to say
     it again once whatever was outstanding is settled. Anything else strands
     them behind a spent button over a signal nobody holds. */
  const lr=PORTAL_OPTS.lastResponse;
  return !!(lr && lr.action==='ready' && lr.applied!==true);
}
function portalDeliveryState(){
  const lr=PORTAL_OPTS && PORTAL_OPTS.lastResponse;
  if(!lr || !lr.at) return null;              // nothing sent from here yet
  if(lr.applied===true) return 'received';
  if(lr.applied===false) return 'waiting';
  return null;                                 // an older link: unknown, so nothing is said
}
function portalNegoFootHtml(p){
  const n=Object.keys(PORTAL_NEGO_DECISIONS).length;
  /* The token is NOT part of this. See renderShareWorkbench: a copy with no way
     back can still be answered — the answer leaves as a code instead of a
     request — so the verbs stay and only their destination changes. Without
     this the column offered Accept and Reject and the foot offered no Send. */
  const live=!portalReadOnly();
  /* WHY THERE ARE NO VERBS, on the page that has room to say it. In the header
     the same sentence travels to the workbench as readonlyWhy and is said
     once, where the verbs would have been — see renderShareWorkbench. */
  if(!live && PORTAL_FOOT_COMPACT) return '';
  if(!live) return `<span id="nego-readonly-why" style="font-size:var(--t-meta);color:var(--color-neutral-600)">${esc(
    portalExecuted() ? i18t('po_ro_executed')
    : portalSigningStarted() ? i18t('po_signing_started_ro')
    : PORTAL_OPTS.superseded ? i18t('po_ro_superseded_open')
    : portalSignedHere() ? i18t('po_ro_signed')
    : PORTAL_OPTS.responded ? i18t('po_ro_answered')
    : i18t('po_ro_no_channel'))}</span>`;
  /* ---- THE DEAL-LEVEL VERBS LIVE HERE NOW ----
     The retired room carried Ready to sign and Decline on its own bar. They
     are acts about the WHOLE deal, not about one change, so they belong to
     the page rather than to a card — and the readiness gate is the engine's
     own reading (negoReadyToSign), never inferred from an empty column:
     resolving the last change does not make anybody ready, saying so does. */
  /* The gate is ALIGNMENT, not merely every-change-answered: a refused ask
     that nobody has withdrawn is answered and still contested, and telling
     the other side you are ready over a contested point is the untruth the
     room's gate existed to prevent. Same engine reads, same answer. */
  const c=portalNegoContract(PORTAL_OPTS.payload||p);
  const al=(window.negoAlignment&&c)?negoAlignment(c):{ aligned:false };
  const readyOk=!!(al&&al.aligned);
  const whyNot=(window.negoAlignmentWhy&&c)?(negoAlignmentWhy(c,'counterparty')||'Changes are still waiting on a decision.')
    :'Changes are still waiting on a decision.';
  const spent=portalReadySpent();
  /* ONE CELL FOR THE WORDS, the verbs beside it. The two sentences used to be
     siblings of the buttons with the second forced onto its own line
     (flex-basis:100%), which was three stacked rows before a reader had
     decided anything — affordable at the foot of the page, not at the top of
     it now the strip sits under the header. Stacked here instead, so the
     strip is one row of verbs with its explanation to the left. */
  /* THE TWO SENTENCES STAND DOWN IN THE HEADER, and neither is lost.
     "Your decisions are held here until you send them" is the wall line's own
     sentence, printed a second time twelve pixels above it — the workbench
     draws that wall for exactly this reader and it is the one band this page
     keeps. The count it carries when decisions are held rides on the Send
     button's own label ("Send 2 decisions"). And "1 change still waiting on a
     decision" is on the Ready button's tooltip and, larger, in the round queue
     down the left, which names the outstanding clause rather than counting it. */
  const words=PORTAL_FOOT_COMPACT?'':`
    <span style="flex:1;min-width:150px;display:grid;gap:2px">
      <span style="font-size:var(--t-meta);color:${n?'var(--st-amber-fg)':'var(--color-neutral-600)'}">
        ${n?`<b>${esc(i18tn('pt_ready_n', n, { n }))}</b> ${esc(i18t('pt_nothing_reached', { who: (p&&p.org)||i18t('pt_the_sender') }))}`
          :esc(i18t('pt_decisions_held'))}
      </span>
      ${readyOk||spent?'':`<span id="pt-ready-why" style="font-size:var(--t-label);line-height:1.5;color:var(--color-neutral-600)">${esc(whyNot)}</span>`}
    </span>`;
  return `${words}
    ${''/* ---- THE BATCH SEND IS THE BAND, NOT THIS (15 Aug 2026, owner-reported) ----
           Reported as "you sometimes have multiple send alerts": with anything
           held, this header carried "Send 1 decision" while the band at the top
           of the change column carried "Send all 6" — two batch sends on one
           screen, DISAGREEING, because this one counts decisions only and the
           band counts everything that has not left the page. The band's number
           is the honest one: the postbox both of them press sends the
           counter-proposals too.
           So on the WORKBENCH this stands down and the band is the one send.
           PORTAL_FOOT_COMPACT is exactly the right discriminator — it is set by
           renderShareWorkbench and reset by renderSharePortal — because the
           SIGNING screen has no change column and therefore no band, and a
           reader holding decisions there would otherwise have no batch send at
           all. Same reasoning as the sentences this flag already stands down.
           The per-card Send is untouched on both. */}
    ${n && !PORTAL_FOOT_COMPACT?`<button id="pt-nego-send" class="ui-btn ui-btn-primary nego-pulse" style="flex:none">${i18tn('po_send_n_decisions',n,{n})}</button>`:''}
    <button id="pt-nego-ready" class="ui-btn" ${readyOk&&!spent?'':'disabled'}
      title="${esc(spent?i18t('po_ready_spent_title'):readyOk?i18t('po_ready_tell_title'):whyNot)}"
      style="flex:none">${spent?i18t('po_readiness_sent'):i18t('po_ready_to_sign')}</button>
    <button id="pt-nego-decline" class="ui-btn ui-btn-danger" style="flex:none">${i18t('po_decline')}</button>
    ${portalCanDerive()?`<button id="pt-derive" class="ui-btn" style="flex:none"
      title="${i18t('po_mint_readonly')}">${i18t('po_share_readonly')}</button>`:''}
    ${portalEditHtml()}`;
}
/* ---- EDIT, THE ONE WAY INTO THE WORDING (Young ruled 28 Sep 2026) ----
   *"the landing page should come with a button at the top that says edit but
   you can not edit on the landing page until you click edit"* — and the
   Redlines column keeps every row's buttons. So the paper draws no pencil
   (noPaperPencil) and this is the door: it opens the editing page they
   already have on the first clause, not typing, a clean page. Row Edit and
   Counter still open it on their own clause. Drawn only on the workbench
   (PORTAL_FOOT_COMPACT), only where the link can be answered, and only where
   the editing page can take the window (clauseEditorFits); the one filled
   button in this header. */
function portalEditHtml(){
  if(!PORTAL_FOOT_COMPACT || portalReadOnly()) return '';
  if(!(window.rlOpenClauseEditor && (!window.clauseEditorFits || clauseEditorFits()))) return '';
  return `<button id="pt-edit" type="button" class="ui-btn ui-btn-primary" style="flex:none" data-pt-edit
      title="${esc(i18t('po_edit_title'))}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>${esc(i18t('po_edit'))}</button>`;
}
function portalOpenEditor(){
  const host=document.getElementById('pt-nego');
  if(!host || typeof host._rlOpenEditor!=='function') return false;
  /* EDIT GOES TO THE REDLINES FIRST (Young, 3 Oct 2026: Edit pressed on Where
     we are opened half an editor over the other tab). The editor sits BESIDE
     their Redlines column (ceFitToTheirs); on any other tab that column is
     under a pane and inert, so the editor had nothing to sit beside. */
  if(_ptTab!=='redlines') portalSetTab('redlines');
  /* EDIT OPENS THE CLAUSE THE READER IS ON (beta test, 1 Dec 2026: Erik pressed Edit to answer the liability clause and
     always landed on clause 1). The clause last pointed at, pressed or highlighted (portalReaderClauseSet), else the first
     clause in view, else the first clause. */
  /* AND THE MENU IT WAS PRESSED IN CLOSES (beta run 4, 2 Dec 2026: Erik pressed More → Edit and the menu stayed open
     over the paper, so he thought Edit had done nothing). */
  const pop=document.getElementById('pol-pop'); if(pop && !pop.hidden){ pop.hidden=true; const m=document.getElementById('pol-more'); if(m) m.setAttribute('aria-expanded','false'); }
  const id=portalReaderClause(host);
  if(!id) return false;
  return host._rlOpenEditor(id, { typing:false });
}
/* THE READER'S CLAUSE: one remembered id, set where the reader points, presses or highlights on the paper; read only
   while that clause is still drawn. Nothing stored. */
let _ptClause='';
function portalReaderClauseSet(id){ if(id && id!=='front') _ptClause=String(id); }
function portalReaderClause(host){
  const css=v=>(window.CSS && CSS.escape) ? CSS.escape(v) : v;
  if(_ptClause && host.querySelector(`#rl-doc [data-clause="${css(_ptClause)}"]`)) return _ptClause;
  const all=[...host.querySelectorAll('#rl-doc [data-clause]:not([data-clause="front"])')];
  const sc=host.querySelector('#nego-scroll-work') || host;
  const top=sc.getBoundingClientRect ? sc.getBoundingClientRect().top : 0;
  /* THE CLAUSE MOST IN VIEW, not the first one touching the top (beta run 4, 2 Dec 2026: Erik scrolled to Liability and
     Edit opened Payment, whose last line still showed at the top). */
  const r0=sc.getBoundingClientRect ? sc.getBoundingClientRect() : { top:0, bottom:(window.innerHeight||0) };
  const bot=Math.min(r0.bottom||0, window.innerHeight||r0.bottom||0) || r0.bottom;
  let el=null, best=0;
  for(const e of all){ const r=e.getBoundingClientRect(); const seen=Math.min(r.bottom, bot)-Math.max(r.top, top); if(seen>best+0.5){ best=seen; el=e; } }
  el=el || all[0];
  return el ? el.getAttribute('data-clause') : '';
}
/* Delegated once: the header is repainted by every verb-slot refill. */
if(typeof document!=='undefined' && !document._ptEditWired){
  document._ptEditWired=true;
  document.addEventListener('click', ev=>{
    const b=ev.target && ev.target.closest && ev.target.closest('[data-pt-edit]');
    if(b){ ev.preventDefault(); portalOpenEditor(); }
  });
}
/* ---- THE LINK IS HANDED OVER ONCE, AND THE PANEL IS GONE ----
   (owner-asked, 12 Aug 2026: remove the box at the foot of the strip entirely.)

   It used to be a standing list under the verbs — every copy this reader had
   minted, each with its own Copy button — rebuilt on every repaint so that
   answering a change could not make a link vanish before it was copied.

   REMOVING THE LIST WITHOUT REPLACING IT WOULD HAVE BROKEN THE FEATURE, not
   trimmed it: that panel was the ONLY place a minted link was ever displayed.
   The route returns it, the list drew it, and the toast said "copy it below".
   Delete the list alone and "Share a read-only copy" becomes a button that
   creates real, live, owner-revocable access to the contract and shows the
   person who pressed it nothing at all — silent access grants, which is worse
   than the button not existing.

   So the hand-over moved to the moment of minting: one dialog, the link
   selected and ready to copy, and the same sentence the panel carried about
   what the ticket IS. Once it is closed the link is not recoverable from this
   page — deliberate, and said on the dialog in as many words, because a
   promise that it can be found later is exactly what is no longer true. The
   owner still sees every child link in their own share panel and can revoke
   it, which is where the durable record always lived. */
function openDerivedLinkDialog(d, org){
  const link=String((d&&d.link)||'');
  const who=String((d&&d.name)||'').trim();
  const ov=document.createElement('div');
  ov.id='pt-derive-dialog';
  ov.style.cssText='position:fixed;inset:0;z-index:94;display:grid;place-items:center;padding:var(--s-4)';
  ov.innerHTML=`
    <div style="position:absolute;inset:0;background:color-mix(in srgb,#2b2b2d 50%,transparent)"></div>
    <div class="modal-in" role="dialog" aria-modal="true" aria-labelledby="pt-derive-t"
      style="position:relative;width:100%;max-width:31rem;background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-lg);border-radius:var(--radius);padding:22px var(--s-6)">
      <h3 id="pt-derive-t" style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-section);margin:0 0 var(--s-1);line-height:1.3">${i18t('po_readonly_created')}</h3>
      <p style="font-size:var(--t-body);color:var(--color-neutral-700);line-height:1.55;margin:0 0 14px">${
        who?`For <b>${esc(who)}</b>. `:''}${i18t('po_readonly_copy_now')}</p>
      <div style="display:flex;align-items:center;gap:var(--s-2);flex-wrap:wrap;margin-bottom:var(--s-3)">
        <input readonly value="${esc(link)}" id="pt-derived-link"
          style="flex:1;min-width:200px;border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);font-family:var(--font-mono);color:var(--color-text);outline:none;height:var(--field-h);padding:0 var(--field-pad-x);font-size:var(--field-size)">
        <button class="ui-btn" id="pt-derive-copy" style="flex:none">${i18t('po_copy')}</button>
      </div>
      ${''/* The panel's own sentence, kept whole. A reader who passes a link on
             believing it private has been misled by our silence. */}
      <p style="font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.55;margin:0 0 var(--s-4)">
        Anyone with this link can read the contract. They cannot accept, reject, propose wording or sign.
        ${d&&d.expiresAt?`Access ends ${esc(portalDayWords(d.expiresAt))} at the latest, and sooner if your own link ends first. `:'Access ends when your own link does. '}
        ${esc(org||'The sender')} can see it and can withdraw it at any time.
      </p>
      <div style="display:flex;justify-content:flex-end;gap:var(--s-2)">
        <button id="pt-derive-done" class="ui-btn" style="background:var(--color-accent);border-color:var(--color-accent);color:#fff">${i18t('po_done')}</button>
      </div>
    </div>`;
  document.body.appendChild(ov);
  const box=ov.querySelector('#pt-derived-link');
  /* AND IT MOVES OUT OF THE WAY, like every other pop-up window here — one
     helper, one set of rules. See dragDialog in js/core.js. */
  const undrag = window.dragDialog ? window.dragDialog(ov.querySelector('[role="dialog"]')) : null;
  const close=()=>{ if(undrag){ try{ undrag(); }catch(e){ globalThis.hatiQuiet?.('views/portal:close (1)', e);} }
    ov.remove(); document.removeEventListener('keydown',onKey); };
  function onKey(e){ if(e.key==='Escape') close(); }
  document.addEventListener('keydown',onKey);
  ov.querySelector('#pt-derive-done').addEventListener('click',close);
  ov.querySelector('#pt-derive-copy').addEventListener('click',async()=>{
    box?.select?.();
    try{ await navigator.clipboard.writeText(link); }catch(e){ globalThis.hatiQuiet?.('views/portal:openDerivedLinkDialog (1)', e); try{ document.execCommand('copy'); }catch(_){ globalThis.hatiQuiet?.('views/portal:openDerivedLinkDialog (2)', _);} }
    toast(i18t('po_readonly_copied'),'ok');
  });
  /* NOT dismissed by a click on the backdrop, unlike confirmDialog. This is
     the one and only sight of the link; a stray click outside the card must
     not be able to throw it away. */
  try{ box?.focus(); box?.select?.(); }catch(_){ globalThis.hatiQuiet?.('views/portal:openDerivedLinkDialog (3)', _);}
}
/* A reply on one fingerprint, sent immediately. It is not a response — it
   changes no wording, opens no round and does not close the link — so it goes
   down the messages route rather than the respond route, exactly as the
   discussion panel's replies do. Their name is required for the same reason it
   is required everywhere else: an unattributed comment on a contract is not
   worth having.

   ONE HANDLER FOR BOTH MOUNTS. The room and the embedded tab are the same
   component, and only the room had this — so the reply box on the embedded copy
   reported "comment posted" and posted it nowhere, onto a record thrown away on
   the next repaint. */
/* `how.confirms`: the Notes drawer says "sent" itself (rlNotesSend), so the
   handler stays quiet there; the change card has no line of its own. */
const portalNegoComment = p => async (_c, ch, msg, how) => {
  if(!PORTAL_OPTS.token){ toast(i18t('po_no_channel_back'),'err'); return { ok:false }; }
  const author=await portalEnsureResponderName();
  if(!author){ toast(i18t('po_enter_full_name'),'err'); return { ok:false }; }
  try{
    /* A NOTE ON THE CONTRACT ITSELF (no change) joins the general topic, and
       the note's own facts — its anchor, what it answers — ride as meta so
       the owner's seat draws it exactly as one of theirs (11 Sep 2026). */
    const res=await api('shares/'+PORTAL_OPTS.token+'/messages','POST',
      { author, ...((how&&how.team)?{ room:'team' }:{}), topic:(window.negoTopicFor?negoTopicFor(ch):(ch?'change:'+ch.id:'general')),
        topicLabel: ch ? `Change #${ch.id}${ch.clauseLabel?' · '+ch.clauseLabel:''}` : i18t('di_contract_generally'),
        body:msg.text, meta:(window.negoNoteMeta?negoNoteMeta(msg):undefined) });
    PORTAL_OPTS.messages=(res&&res.messages)||PORTAL_OPTS.messages||[];
    if(!(how&&how.confirms)) toast(i18t('di_comment_sent_to',{ who:(p&&p.org)||i18t('di_the_sender') }),'ok');
    portalNotesAfterPost();
    return { ok:true };
  }catch(e){ toast(portalErrText(e,i18t('pt_comment_fail')),'err'); return { ok:false }; }
};
/* Done, from their seat, on the same link. */
const portalNoteDone = () => async (_c, m, on) => {
  if(!PORTAL_OPTS.token || m==null || m.channelId==null) return false;
  const author=portalResponderName()||'';
  const res=await api('shares/'+PORTAL_OPTS.token+'/messages/'+m.channelId,'PATCH',{ done:!!on, author });
  PORTAL_OPTS.messages=(res&&res.messages)||PORTAL_OPTS.messages||[];
  return true;
};
/* ---------- THEIR NOTES DRAWER (Young asked 11 Sep 2026) ----------
   Their page has no shell, so it has no #context-panel; this is the same
   panel — rlChatPanelPaint, one room, the same pin, reply and Done — drawn in
   an aside of this page's own, the alerts panel's shape. Opened by Comment on
   a highlight, by a marker on the paper, and by the Notes row in More. */
let _ptNotes=null;   /* { c, p, who } — what the page last mounted */
function portalNotesShellHtml(){
  const out=portalOutOn();
  return `<div id="pt-notes-scrim" class="pt-alerts-scrim" hidden></div>
  <aside id="pt-notes" class="pt-alerts pt-notes${out?' is-out':''}" role="dialog" aria-modal="false"
    aria-label="${esc(i18t('po_notes'))}" aria-hidden="true">
    <header class="pt-alerts-head">
      ${out?portalPanelTabsHtml('notes'):`<span class="pt-alerts-title">${esc(i18t('po_notes'))}</span>`}
      <button id="pt-notes-close" class="pt-alerts-x" type="button"
        title="${esc(i18t('act_close'))}" aria-label="${esc(i18t('act_close'))}">${icon('x','w-3.5 h-3.5')}</button>
    </header>
    <div id="pt-notes-body" class="pt-notes-body"></div>
  </aside>`;
}
function portalNotesOpts(){
  const x=_ptNotes||{};
  return { side:'counterparty', readonly:false,
    canComment:!!PORTAL_OPTS.token && !PORTAL_OPTS.superseded,
    /* their own team's room, as ours (owner, 8 Nov 2026), where the link can keep it and the outside look is on */
    theirTeam:!!PORTAL_OPTS.token && !PORTAL_OPTS.superseded && portalOutOn(),
    seenScope:PORTAL_OPTS.token||'', messages:PORTAL_OPTS.messages||[],
    persist:false, by:x.who, author:x.who,
    onComment:portalNegoComment(x.p), onDone:portalNoteDone(x.p),
    openNotes:(_c,pin)=>portalOpenNotes({ pin }) };
}
function portalNotesPaint(){
  const body=document.getElementById('pt-notes-body');
  const x=_ptNotes;
  if(!body||!x||!x.c||!window.rlChatPanelPaint) return;
  rlChatPanelPaint(body, x.c, portalNotesOpts());
  /* LIVE NOTES B: a ping repaints through THIS page's own paint (its messages are the link's), and an open aside
     tells the sender when it first showed their note */
  body._rlRepaint=portalNotesPaint;
  const panel=document.getElementById('pt-notes');
  if(panel&&panel.classList.contains('open')) portalNotesReadSend();
}
/* ---- LIVE NOTES B, THEIR SIDE ----
   READ: the first time this page SHOWS a note of the sender's, the server stamps it (POST /api/shares/:token/read);
   the server decides which rows are the link's to stamp, so a list is only a suggestion. Sent once per note a sitting. */
const _ptReadSent=new Set();
function portalNotesReadSend(){
  if(!PORTAL_OPTS.token||PORTAL_OPTS.superseded) return;
  const ids=(Array.isArray(PORTAL_OPTS.messages)?PORTAL_OPTS.messages:[])
    .filter(m=>m&&m.side==='owner'&&m.id!=null&&!(m.meta&&m.meta.readAt)&&!_ptReadSent.has(String(m.id))).map(m=>m.id);
  if(!ids.length) return;
  ids.forEach(id=>_ptReadSent.add(String(id)));
  const t=portalTicket(PORTAL_OPTS.token);
  fetch('api/shares/'+encodeURIComponent(PORTAL_OPTS.token)+'/read',{ method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ ids, t }) }).catch((err)=>{ globalThis.hatiQuiet?.('views/portal:portalNotesReadSend', err);});
}
/* LIKE from their seat: the same six, through their own link, on a note of their own room (the server's wall) */
async function portalReact(channelId, emoji){
  if(!PORTAL_OPTS.token||channelId==null) return false;
  try{
    const r=await fetch('api/shares/'+encodeURIComponent(PORTAL_OPTS.token)+'/messages/'+encodeURIComponent(channelId)+'/react',
      { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ emoji, t:portalTicket(PORTAL_OPTS.token) }) });
    const d=await r.json().catch((err)=> { globalThis.hatiQuiet?.('views/portal:portalReact (1)', err); return null; });
    if(!r.ok||!d){ toast(portalErrText({ message:d&&d.error },i18t('ng_lv_like_fail')),'err'); return false; }
    if(d.me){ window._rlNpLikeKey=d.me; try{ sessionStorage.setItem('hati.ptLike.'+PORTAL_OPTS.token, d.me); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalReact (2)', _);} }
    if(Array.isArray(d.messages)) PORTAL_OPTS.messages=d.messages;
    portalNotesPaint();
    return true;
  }catch(_){ globalThis.hatiQuiet?.('views/portal:portalReact (3)', _); toast(i18t('ng_lv_like_fail'),'err'); return false; }
}
/* A PING (never words): read the link's answer again and repaint the notes aside and the bell; the rest of the page
   is the poll's, as before */
async function portalLiveTake(){
  const token=PORTAL_OPTS.token; if(!token) return;
  const { ok, d }=await portalFetchShare(token);
  if(!ok||!d||!Array.isArray(d.messages)) return;
  PORTAL_OPTS.messages=d.messages;
  if(window.liveRepaintNotes&&_ptNotes&&_ptNotes.c) liveRepaintNotes(_ptNotes.c.id);
  try{ if(_ptNotes&&_ptNotes.c) portalPaintAlerts(_ptNotes.c, _ptNotes.p); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalLiveTake', _);}
  /* the panel head's Notes count, as after their own post (portalNotesAfterPost) */
  portalOutHeadRefresh();
}
function portalLiveStart(token, d){
  if(!token||(d&&(d.adviser||d.readOnly))) return;
  window._ptLiveToken=token; window._ptLiveTicket=portalTicket(token);
  try{ const k=sessionStorage.getItem('hati.ptLike.'+token); if(k) window._rlNpLikeKey=k; }catch(_){ globalThis.hatiQuiet?.('views/portal:portalLiveStart', _);}
  if(typeof window.liveNotesEnsure==='function') liveNotesEnsure();
}
/* THE PRESS THAT OPENED IT CLOSES IT (owner's rule, 11 Sep 2026): the More
   menu's Notes row pressed over an open aside takes it down, and a marker
   pressed while the aside is showing its own thread does the same; a marker
   for ANOTHER thread swaps. `_ptNotesKey` is what the aside is showing. */
let _ptNotesKey=null;
function portalOpenNotes(o){
  const panel=document.getElementById('pt-notes'), scrim=document.getElementById('pt-notes-scrim');
  if(!panel) return false;
  const key=(o&&o.key)||null;
  const open=panel.classList.contains('open');
  if(open&&String(_ptNotesKey||'')===String(key||'')){ portalNotesClose(); return false; }
  _ptNotesKey=key;
  portalNotesPaint();
  panel.classList.add('open'); panel.setAttribute('aria-hidden','false');
  if(portalOutOn()){ const bell=document.getElementById('pt-bell'); if(bell) bell.setAttribute('aria-expanded','true'); }
  /* Reading the notes is what marks them seen: the bell row and the door's
     count go with it. */
  portalNotesMarkSeen();
  portalNotesReadSend();
  try{ if(_ptNotes&&_ptNotes.c) portalPaintAlerts(_ptNotes.c, _ptNotes.p); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalOpenNotes', _);}
  /* NO SCRIM (4 Oct 2026): our drawer leaves the contract lit and pressable
     (notes-two-rooms-verify: "the scrim does not come up"); theirs now does
     the same. Escape, the × and the door shut it. */
  if(scrim) scrim.hidden=true;
  return true;
}
function portalNotesClose(){
  const panel=document.getElementById('pt-notes'), scrim=document.getElementById('pt-notes-scrim');
  if(!panel||!panel.classList.contains('open')) return;
  panel.classList.remove('open'); panel.setAttribute('aria-hidden','true');
  if(scrim) scrim.hidden=true;
  if(portalOutOn()){ const bell=document.getElementById('pt-bell'); const al=document.getElementById('pt-alerts'); if(bell&&!(al&&al.classList.contains('open'))) bell.setAttribute('aria-expanded','false'); }
  _ptNotesKey=null;
  /* Whatever the drawer was holding is dropped, as the shell's own does. */
  try{ if(window.rlNotesPanelClosed) rlNotesPanelClosed(); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalNotesClose', _);}
}
/* After a note of theirs lands: the marks on the paper follow the channel,
   which is where their note now lives. */
function portalNotesAfterPost(){
  const x=_ptNotes; const host=document.getElementById('pt-nego');
  try{ if(x&&x.c&&host&&window.rlPaintNoteMarks) rlPaintNoteMarks(host, x.c, portalNotesOpts()); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalNotesAfterPost (1)', _);}
  /* THE COUNT FOLLOWS THE NOTE (beta test, 1 Dec 2026: "Notes 0" stayed after a note was sent): the panel head and the
     bell are redrawn from the messages just taken */
  portalOutHeadRefresh();
  try{ if(x&&x.c) portalPaintAlerts(x.c,x.p); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalNotesAfterPost (2)', _);}
}
/* the panel head alone (Changes · Notes with their counts), swapped in place: never the panel under it, so a message
   being typed, a fold or a scroll stays as it was (A REDRAW KEEPS YOUR PLACE AND YOUR WORDS) */
function portalOutHeadRefresh(){
  try{
    if(!_polCtx||!portalOutOn()) return;
    const hd=document.querySelector('#pol-side .pol-side-hd'); if(!hd) return;
    const box=document.createElement('div'); box.innerHTML=portalOutHeadHtml(_polCtx.c);
    const fresh=box.querySelector('.pol-side-hd'); if(fresh && fresh.outerHTML!==hd.outerHTML) hd.replaceWith(fresh);
  }catch(_){ globalThis.hatiQuiet?.('views/portal:portalOutHeadRefresh', _);}
}
/* ---- THE BOX AT THE FOOT OF THEIR CHANGES (owner picked "The Legora Way" for the other side's page,
   24 Oct 2026) ----
   "Write to Highland Corporate…" where Jambo's box stands on our side. It is not a second way to write a
   note: what is typed is handed to the Notes drawer's own composer and that composer's own send is pressed
   (rlNotesSend, the one funnel), so the drawer opens on the note as it lands. Drawn only where the link
   may write notes at all (the drawer's own rule). */
function portalWriteFootHtml(opts){
  if(!PORTAL_OPTS.token||PORTAL_OPTS.superseded) return '';
  const who=String((opts&&opts.org)||window.FIRST_PARTY||'').trim();
  const ph=who?i18t('po_write_to',{ who }):i18t('po_notes');
  return `<div class="pt-write" data-pt-write>
    <input type="text" id="pt-write-in" class="pt-write-in" placeholder="${esc(ph)}" aria-label="${esc(ph)}" autocomplete="off">
    ${typeof window.jamboSendHtml==='function'?window.jamboSendHtml('data-pt-write-go',i18t('ng_card_note_add'),{ cls:'pt-write-go' }):`<button type="button" class="pt-write-go" data-pt-write-go>${esc(i18t('ng_card_note_add'))}</button>`}
  </div>`;
}
function portalWriteSend(){
  const box=document.getElementById('pt-write-in');
  const words=String((box&&box.value)||'').trim();
  const panel=document.getElementById('pt-notes');
  if(!panel||!panel.classList.contains('open')) portalOpenNotes({});
  if(!words) return false;
  const ta=document.querySelector('#pt-notes-body .rl-np-in'), send=document.querySelector('#pt-notes-body [data-rl-chat-send]');
  if(!ta||!send) return false;
  ta.value=words; ta.dispatchEvent(new Event('input',{ bubbles:true }));
  send.click();
  if(box) box.value='';
  return true;
}
if(typeof document!=='undefined'){
  document.addEventListener('click', ev => {
    const b=ev.target&&ev.target.closest&&ev.target.closest('[data-pt-write-go]'); if(!b) return;
    ev.preventDefault(); portalWriteSend();
  });
  document.addEventListener('keydown', ev => {
    if(ev.key!=='Enter'||ev.shiftKey||ev.isComposing||!ev.target||ev.target.id!=='pt-write-in') return;
    ev.preventDefault(); portalWriteSend();
  });
}
let _ptNotesWired=false;
function wirePortalNotes(){
  if(_ptNotesWired) return;
  _ptNotesWired=true;
  document.addEventListener('click', ev => {
    const t=ev.target;
    if(!t||!t.closest) return;
    if(t.closest('#pt-notes-close')||t.closest('#pt-notes-scrim')){ portalNotesClose(); return; }
    if(t.closest('#pt-notes-door')){ ev.preventDefault(); portalOpenNotes({}); }
  });
  document.addEventListener('keydown', ev => { if(ev.key==='Escape' && !document.querySelector('[data-top-overlay]')) portalNotesClose(); });
}
/* THE ONE READING of the sentence naming this reader's party. Null on every
   ordinary link, where PORTAL_PARTY is absent. The other parties are named
   only as a COUNT and a promise about order — who else is on the paper is on
   the paper itself, and this line is about what the reader may do. */
/* ---- BEFORE YOU SIGN: THE FIRST THREE STAGES (Young picked "Signing copy",
   28 Sep 2026) ----
   Our Signing tab keeps one list before a signature, in four stages (paper ·
   read · people · sign — SIGN_STAGES). Their page draws the same four, each
   one borrowed from what THEIR copy already carries and nothing else:

     1 THE WORDING — counted from the change records the link was sent with,
       the green band's own sentence (portalAgreedHtml, which has no caller
       now), with its "What changed" door (#pt-nego-open, same id, same
       openPortalHistory);
     2 THE READING — the signing copy beside this list is the copy both sides
       sign;
     3 THE PEOPLE — THE WHOLE SIGNING ORDER (Young, 28 Sep 2026: "show the
       full planned order of signers"): every step, who signs in it, for which
       side, and who has signed and when, from `signingOrder`, which the SERVER
       reads live off the stored route on every open (shareSigningOrder) —
       names, capacities and order only, never an address. Where a link has no
       order (not a sign link, an older server, no route) it falls back to who
       has signed, off p.contract.signatures, and "You · Your turn";
     4 THE SIGNATURE — drawn by the page itself, around the controls it has
       always had.

   A stage that is settled wears a tick; the one in hand wears its number. */
function portalBeforeSignStagesHtml(c, p, o={}){
  /* o.negotiating: drawn on the NEGOTIATION link's Signing tab (Young, 29 Sep
     2026), where nothing can be signed yet — so no "Your turn" line, and the
     reading and the order are said as what comes next. */
  const src=(p&&p.contract)||{};
  const org=(p&&p.org)||i18t('pt_the_sender');
  const changes=(Array.isArray(src.changes)?src.changes:[]).filter(x=>x&&x.status!=='superseded');
  const open=changes.filter(x=>x.status==='pending'&&!x.withdrawn).length;
  const acc=changes.filter(x=>x.status==='accepted').length;
  const rej=changes.filter(x=>x.status==='rejected').length;
  const executed=portalExecuted();
  const stage=(n,ok,head,body)=>`<li class="ps-stage${ok?' is-ok':''}"><span class="ps-ico" aria-hidden="true">${ok?'&#10003;':n}</span><div class="ps-sb"><h3 class="ps-st">${esc(head)}</h3>${body}</div></li>`;
  const wording = !changes.length
    ? esc(i18t('po_stage_wording_none',{org}))
    : open
    ? esc(i18tn('po_stage_wording_open',open,{n:open}))
    : esc(i18tn('po_stage_wording_n',changes.length,{n:changes.length,
        how:(acc?i18t('po_stage_adopted',{n:acc}):'')+(rej?i18t('po_stage_not_taken',{n:rej}):'')}));
  const sigs=(Array.isArray(src.signatures)?src.signatures:[]).filter(s=>s&&s.name);
  const order=portalSigningOrderHtml(executed, o);
  const started=!!(o.negotiating && portalSigningStarted());
  const people = order ? order.html : (sigs.length
      ? sigs.map(s=>`<p class="ps-who"><b>${esc(s.name)}</b>${s.title?` &middot; ${esc(s.title)}`:''}<span class="ps-when ok">${
          esc(i18t('po_stage_signed_at',{at:s.at&&window.fmtDT?fmtDT(s.at):(s.at||'')}))}</span></p>`).join('')
      : `<p class="ps-line">${esc(i18t(o.negotiating?'po_stage_order_later':'po_stage_none_yet',{org}))}</p>`)
    + ((executed || o.negotiating) ? '' : `<p class="ps-who"><b>${esc(i18t('po_stage_you'))}</b><span class="ps-when now">${esc(i18t('po_stage_your_turn'))}</span></p>`);
  /* Once signing has started, this copy's own count is a snapshot from when it
     was sent and may still show changes open; what is true is the day the
     signing began. */
  const wordingLine = started ? esc(i18t('po_stage_wording_agreed_on',{ when:portalDayWords(portalSigningStarted().at) })) : wording;
  return stage(1, !open || started, i18t(o.negotiating&&open&&!started?'po_stage_wording_agree':'po_stage_wording'),
      `<p class="ps-line">${wordingLine}</p>${changes.length?`<button id="pt-nego-open" type="button" class="ui-link ps-door"
        title="${i18t('po_every_change_oldest')}">${i18t('po_review_what_changed')}</button>`:''}`)
    + stage(2, executed, i18t('po_stage_read'), `<p class="ps-line">${esc(i18t(started?'po_stage_read_started':o.negotiating?'po_stage_read_later':'po_stage_read_line',{org}))}</p>`)
    + (o.noSigners
      ? stage(3, false, i18t('po_tab_signing'), `<p class="ps-line">${esc(i18t('po_no_signers_line',{org}))}</p>${typeof o.other === 'string' ? o.other : ''}`)
      : stage(3, executed || !!(order && order.done), i18t((order || o.negotiating) ? 'po_stage_order' : 'po_stage_people'), people));
}
/* The signing order as their page draws it: one numbered step per row group,
   each person's name and capacity, the party they sign for, and where they
   stand — signed (with the day), signing now, your turn, or waiting on the
   step before. Null where the link carries no order. */
function portalSigningOrderHtml(executed, o={}){
  const steps=(PORTAL_OPTS&&Array.isArray(PORTAL_OPTS.signingOrder))?PORTAL_OPTS.signingOrder:null;
  if(!steps||!steps.length||!steps.some(st=>st&&Array.isArray(st.rows)&&st.rows.length)) return null;
  const nowIdx=executed?-1:steps.findIndex(st=>(st.rows||[]).some(r=>r&&!r.signed));
  const row=(r,i)=>{
    const where = r.signed
      ? `<span class="ps-when ok">${esc(i18t('po_stage_signed_at',{at:r.at&&window.fmtDT?fmtDT(r.at):(r.at||'')}))}</span>`
      : i===nowIdx
      ? `<span class="ps-when now">${esc(i18t(r.you?(o.negotiating?'po_stage_your_turn_link':'po_stage_your_turn'):'po_stage_signing_now'))}</span>`
      : `<span class="ps-when">${esc(i18t('po_stage_waiting'))}</span>`;
    /* On the negotiation link, their side's rows also say when the signing
       link went out (the server sends the day, never the address). */
    const sent=(o.negotiating && !r.signed && r.linkAt)
      ? `<span class="ps-when">${esc(i18t('po_stage_link_sent',{ when:portalDayWords(r.linkAt) }))}</span>` : '';
    return `<p class="ps-who${r.you?' is-you':''}"><b>${esc(r.name||'')}</b>${r.title?` &middot; ${esc(r.title)}`:''}${
      r.you?` <span class="ps-you">${esc(i18t('po_stage_you_mark'))}</span>`:''}${
      r.party?`<span class="ps-party">${esc(i18t('po_stage_for',{party:r.party}))}</span>`:''}${where}${sent}</p>`;
  };
  const html=`<ol class="ps-order">${steps.map((st,i)=>`<li class="ps-ostep${i===nowIdx?' is-now':''}"><span class="ps-on" aria-label="${
      esc(i18t('po_stage_step',{n:i+1}))}">${i+1}</span><div class="ps-orows">${(st.rows||[]).filter(Boolean).map(r=>row(r,i)).join('')}</div></li>`).join('')}</ol>`;
  return { html, done: nowIdx===-1 };
}
/* The page's own dressing, beside the head it borrows from the negotiation
   page (portalWorkbenchStyle). Tokens only: this is the product's own page. */
function portalSignStyle(){
  if(document.getElementById('ps-style')) return;
  const el=document.createElement('style'); el.id='ps-style';
  el.textContent=`
    .ps-page{min-height:100vh;background:var(--color-bg);display:flex;flex-direction:column;gap:12px;
      padding:9px var(--s-4) var(--s-6);box-sizing:border-box;}
    .ps-page .pw-id{flex:none;}
    /* The reading verbs' trailing rule divides them from what followed them
       on the negotiation page; here nothing follows. */
    .ps-page .pw-id-rule{display:none;}
    .ps-grid{display:grid;gap:18px;align-items:start;grid-template-columns:minmax(0,1fr);width:100%;max-width:1400px;margin:0 auto;}
    .ps-grid>*{min-width:0;}
    @media(min-width:1024px){.ps-grid{grid-template-columns:minmax(0,1fr) 380px;}
      .ps-side{position:sticky;top:12px;max-height:calc(100vh - 24px);overflow:auto;}}
    .ps-side{background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius);
      box-shadow:var(--shadow-sm);padding:0 0 var(--s-3);}
    .ps-h{font-family:var(--font-heading);font-weight:var(--w-strong);font-size:15px;color:var(--color-text);
      margin:0;padding:12px var(--s-4);border-bottom:2px solid var(--color-accent-600);}
    .ps-side>.ps-note{margin:var(--s-3) var(--s-4) 0;}
    .ps-stages{list-style:none;margin:0;padding:0;}
    .ps-stage{display:flex;gap:10px;padding:12px var(--s-4);border-bottom:1px solid var(--color-divider);}
    .ps-stage:last-child{border-bottom:0;}
    .ps-ico{flex:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;margin-top:1px;
      font-size:var(--t-label);font-weight:var(--w-strong);background:var(--st-amber-bg);color:var(--st-amber-fg);}
    .ps-stage.is-ok .ps-ico{background:var(--st-green-bg);color:var(--st-green-fg);}
    .ps-sb{flex:1;min-width:0;}
    .ps-st{margin:0 0 3px;font-family:var(--font-heading);font-size:var(--t-body);font-weight:var(--w-strong);color:var(--color-text);}
    .ps-line{margin:0;font-size:var(--t-meta);line-height:1.5;color:var(--color-neutral-600);}
    .ps-door{margin-top:4px;font-size:var(--t-meta);}
    .ps-who{margin:4px 0 0;font-size:var(--t-meta);line-height:1.45;color:var(--color-text);display:flex;flex-wrap:wrap;gap:0 6px;align-items:baseline;}
    .ps-who b{font-weight:var(--w-strong);}
    .ps-when{flex-basis:100%;font-size:var(--t-label);}
    .ps-when.ok{color:var(--st-green-fg);} .ps-when.now{color:var(--st-amber-fg);}
    .ps-when{color:var(--color-neutral-600);}
    .ps-order{list-style:none;margin:2px 0 0;padding:0;}
    .ps-ostep{display:flex;gap:8px;padding:6px 0;border-top:1px solid var(--color-divider);}
    .ps-ostep:first-child{border-top:0;padding-top:2px;}
    .ps-on{flex:none;width:18px;text-align:right;font-size:var(--t-label);font-weight:var(--w-strong);
      color:var(--color-neutral-600);font-variant-numeric:tabular-nums;line-height:1.9;}
    .ps-ostep.is-now .ps-on{color:var(--st-amber-fg);}
    .ps-orows{flex:1;min-width:0;}
    .ps-orows .ps-who:first-child{margin-top:0;}
    .ps-party{flex-basis:100%;font-size:var(--t-label);color:var(--color-neutral-600);}
    .ps-you{font-size:var(--t-label);color:var(--color-neutral-600);}
    .ps-code{display:block;font-size:var(--t-label);line-height:1.5;color:var(--color-neutral-600);text-align:center;}`;
  document.head.appendChild(el);
}
/* ---- THE STATE WORD BESIDE THEIR TITLE (Mirror, 28 Sep 2026) ----
   Our head prints the contract's state in coloured text beside its name; theirs
   does too, from the PLAIN lifecycle table only. contractStatusTextHtml is not
   used here and must not be: its overlays are our readings — a hold and its
   reason (internal), "Counterparty ready to sign" (our view of them), a
   hand-over's wait — none of which this page may say. */
/* ---- WHAT STANDS BETWEEN THIS READER AND SIGNING (7 Oct 2026, O-5/O-6) ----
   Two things only, both facts the page already holds: an ask of ours still
   waiting on their answer (O-5, the server refuses the same), and a signer
   before them on the order who has not signed yet (O-6). Either one greys the
   Sign button with its reason, takes "Sign here" off the paper and sets the
   head's pill, so the order and the button can never disagree. */
function portalOpenAsks(p){
  const ch=(p&&p.contract&&Array.isArray(p.contract.changes))?p.contract.changes:[];
  const sent=(typeof PORTAL_NEGO_SENT!=='undefined'&&PORTAL_NEGO_SENT)||{};
  return ch.filter(x=>x&&x.status==='pending'&&!x.withdrawn&&x.authorSide==='owner'&&!sent[x.id]);
}
function portalTurnWait(){
  const order=Array.isArray(PORTAL_OPTS&&PORTAL_OPTS.signingOrder)?PORTAL_OPTS.signingOrder:null;
  if(!order) return null;
  const at=order.findIndex(st=>(st.rows||[]).some(r=>r&&r.you));
  if(at<0) return null;
  const before=[];
  order.slice(0,at).forEach(st=>(st.rows||[]).forEach(r=>{ if(r&&!r.signed) before.push(r.name||r.party||''); }));
  return before.filter(Boolean).length?before.filter(Boolean):null;
}
function portalSignHold(p){
  if(portalExecuted()||portalSignedHere()) return null;
  const wait=portalTurnWait();
  if(wait) return { kind:'wait', names:wait, why:i18t(PORTAL_OPTS.emailConfigured===false?'po_hold_wait_nomail':'po_hold_wait',{who:wait.slice(0,2).join(', ')}) };
  const asks=portalOpenAsks(p);
  if(asks.length) return { kind:'points', asks, why:i18t('po_hold_points') };
  return null;
}
function portalStatusWordHtml(c){
  /* ON A SIGNING LINK THE PILL SAYS WHERE THE SIGNING STANDS (O-6): the
     contract's own status word said "Under Review" on a page whose one job is
     a signature. */
  try{
    if(PORTAL_OPTS && (PORTAL_OPTS.purpose==='sign' || Array.isArray(PORTAL_OPTS.signingOrder)) && PORTAL_OPTS.payload){
      const pill=(dot,fg,t)=>`<span class="pw-id-stat room-stat" style="color:${fg}"><i style="background:${dot}"></i>${esc(t)}</span>`;
      const G=['var(--st-green-dot)','var(--st-green-fg)'], A=['var(--st-amber-dot)','var(--st-amber-fg)'], B=['var(--color-accent-600)','var(--accent-ink)'];
      const ex=portalExecuted();
      if(ex) return pill(...G, i18t('po_pill_fully')+(ex.at?' · '+(window.portalDayWords?portalDayWords(ex.at):String(ex.at).slice(0,10)):''));
      if(portalSignedHere()){ const w=[]; (PORTAL_OPTS.signingOrder||[]).forEach(st=>(st.rows||[]).forEach(r=>{ if(r&&!r.signed&&!r.you) w.push(r.name||r.party); }));
        return pill(...G, w.filter(Boolean).length?i18t('po_pill_signed_wait',{who:w.filter(Boolean)[0]}):i18t('po_pill_signed')); }
      const h=portalSignHold(PORTAL_OPTS.payload);
      if(h&&h.kind==='wait') return pill(...A, i18t('po_pill_waiting',{who:h.names[0]}));
      if(h&&h.kind==='points') return pill(...A, i18tn('po_pill_points',h.asks.length,{n:h.asks.length}));
      return pill(...B, i18t('po_pill_turn'));
    }
    /* A NEGOTIATION LINK RETIRED BY SIGNING (bug log): its payload is the
       snapshot sent with it, so the pill still read "In Review" after the
       signing had begun. The link's own news wins over the snapshot. */
    if(PORTAL_OPTS && PORTAL_OPTS.payload){
      const pill=(dot,fg,t)=>`<span class="pw-id-stat room-stat" style="color:${fg}"><i style="background:${dot}"></i>${esc(t)}</span>`;
      const ex=portalExecuted();
      if(ex) return pill('var(--st-green-dot)','var(--st-green-fg)', i18t('po_pill_fully')+(ex.at?' · '+(window.portalDayWords?portalDayWords(ex.at):String(ex.at).slice(0,10)):''));
      if(portalSigningStarted()) return pill('var(--st-amber-dot)','var(--st-amber-fg)', i18t('po_pill_signing_started'));
    }
  }catch(_){ globalThis.hatiQuiet?.('views/portal:portalStatusWordHtml', _);}
  const meta = (window.STATUS_META && c && STATUS_META[c.status]) || null;
  if(!meta) return '';
  return `<span class="pw-id-stat room-stat" style="color:${meta.tx}"><i style="background:${meta.dot}"></i>${esc(meta.label)}</span>`;
}
/* ---- WHICH OUTSIDE PARTY THIS PAGE IS (owner's D2, 8 Oct 2026) ----
   On a multi-party contract the payload carries the parties and the link's
   own party id (the server stamps both off the link's row); this reader is
   that party, not the first one. Everywhere else: the counterparty, as ever. */
function portalMyPartyName(p){
  try{
    const ct=(p&&p.contract)||{}, id=p&&p.party&&p.party.id;
    const hit=id&&Array.isArray(ct.parties)?ct.parties.find(x=>x&&String(x.id)===String(id)&&x.side!=='ours'):null;
    return (hit&&hit.name)||ct.counterparty||'';
  }catch(_){ globalThis.hatiQuiet?.('views/portal:portalMyPartyName', _); return (p&&p.contract&&p.contract.counterparty)||''; }
}
/* Does this reader's party sign? Only a party recorded as `none` does not;
   absent a party list, the counterparty signs, as ever. */
function portalMySigns(p){
  try{
    const ct=(p&&p.contract)||{}, id=p&&p.party&&p.party.id;
    const hit=id&&Array.isArray(ct.parties)?ct.parties.find(x=>x&&String(x.id)===String(id)):null;
    return !hit || hit.involvement!=='none';
  }catch(_){ globalThis.hatiQuiet?.('views/portal:portalMySigns', _); return true; }
}
/* Who the deal is with, said from outside: every outside party where there is
   more than one, else the counterparty. */
function portalWithNames(c){
  const ps=Array.isArray(c&&c.parties)?c.parties.filter(x=>x&&x.side!=='ours'&&x.name):[];
  return ps.length>1?ps.map(x=>x.name).join(', '):((c&&c.counterparty)||'');
}
function portalPartyLine(){
  try{
    /* Read off the payload the link served, which is where it is written, and
       through `window` because nothing declares a PORTAL_PARTY binding. */
    const me = (PORTAL_OPTS && PORTAL_OPTS.payload && PORTAL_OPTS.payload.party) || null;
    if(!me || !me.role) return '';
    const more = Number(me.others || 0);
    return ' ' + esc(i18t('py_you_are', { role: me.role }))
      + (more ? ' ' + esc(i18t('py_guarantor_after')) : '');
  }catch(_){ globalThis.hatiQuiet?.('views/portal:portalPartyLine', _); return ''; }
}
function wirePortalNego(c, p){
  /* ---- THE COUNTERPARTY'S PAGE IS THE WORKBENCH ----
     One negotiation surface, both sides of the table. This used to open the
     three-pane negotiation ROOM over the page — the layout the product retired
     — so the counterparty was negotiating in a different, older product than
     the owner. The room is gone from every route; what mounts here is the same
     redlineEmbed the design ships, with this page's own rules on it:

       · answers and counter-asks are HELD (PORTAL_NEGO_DECISIONS /
         _PROPOSED) and travel only when the postbox is pressed — the same
         hold-then-send this page has always had;
       · no Copilot: this page has no panel, so no AI Assist and no selection
         menu — Direct Edit is the counter-proposal route;
       · the banner speaks to THEM, not about them: their table, their hold.

     The mount rebuilds from portalNegoContract on every change, because this
     page's copy of the contract is reassembled from the payload plus what is
     held — the same rule the room lived by. */
  if(!window.redlineEmbed) return;
  const host=document.getElementById('pt-nego');
  if(!host) return;
  const who=portalResponderLabel(c);
  _ptNotes={ c, p, who };
  wirePortalNotes();
  /* ---- A SIGNING LINK SHOWS WHAT WAS SETTLED; IT DOES NOT REOPEN IT ----
     W6/D4. Signing on trust with no account of what was agreed is the thing
     this product exists to remove, so a signing link has always been able to
     look back. WHAT IT LOOKS BACK AT CHANGED ON 12 AUG 2026: it was a read-only
     mount of this component in the page — the round queue, the marked document
     and the Tracked Changes column, under the wording being signed — and it is
     now the Negotiation history dialog, which is the record rather than a
     second working surface. See portalAgreedHtml. This function therefore no
     longer runs on the signing screen at all: the branch draws no #pt-nego, so
     the early return above takes it.

     The guard below stays regardless, because it is the one that stops a
     signing link ever rendering Direct Edit and the send-decisions postbox — a
     quieter route back into a negotiation the sender declared finished by
     issuing this link. The link states what it is (portalIssuedForSigning reads
     the stored purpose), and the seat is derived from that rather than from
     what is left pending. */
  /* THE LINK MUST SAY SO. Not portalNegoPhase, which also INFERS a signing
     phase for a link that stated no purpose at all — every link created before
     purposes existed, and every one with nothing proposed on it yet. Those keep
     the reading they have always had, or this quietly takes the ability to
     propose edits away from links that were never meant to be signing links.
     Only a link the sender explicitly issued for signature loses the
     negotiating verbs. */
  const signing=portalIssuedForSigning(p);
  /* NO CHANNEL BACK IS NOT READ-ONLY, and treating it as one was a real fault
     (found by the re-audit, 14 Aug 2026). `live` used to require the token, so
     a reader whose copy could not reach this server was shown the negotiation
     with NO Accept and NO Reject at all — nothing to press, and a line telling
     them to reply to an email. Meanwhile the SIGNING screen in the very same
     state still offered Sign, Accept and Decline and minted a copyable response
     code. Two screens, one state, opposite answers; and the more consequential
     act was the one that still worked.
     Their answers are held on THIS PAGE either way — that is what the wall line
     has always promised and what holdsDecisions means — so being unable to
     reach us changes only how the answer travels, not whether one can be given.
     REACH is therefore its own reading, and it gates the two things that
     genuinely need the network: the discussion channel (it posts to a route)
     and minting a derived link. Deciding is not one of them. */
  const reachable=!!PORTAL_OPTS.token;
  const live=!portalReadOnly() && !signing;
  const org=(p&&p.org)||'the sender';
  const facts=portalNegoFacts(c);
  /* ---- ONE LINE, AND THE COUNT WHERE THE ACT IS ---- (owner-approved 13 Sep
     2026, group 1 of the build plan.)

     THE BAND STAYS — it is the one this page keeps, by the owner's own word,
     and the promise it makes is the reason the reader can decide freely. What
     went is the SECOND printing of two facts it was making the reader read on
     every visit:

     · the held-answers count, which was the Send button's own label twelve
       pixels away (it says how many decisions the press will send, on both of
       this seat's Sends, and the held-decisions card repeats the promise under
       its own). A count printed twice reads as an alarm the second time.
     · a clause about replies travelling only when a visibility switch is set,
       which described a control this seat does not have: the counterparty has
       ONE note room and everything written in it is for the sender. It was
       true when their seat carried that switch and has not been true since.

     The promise itself is unchanged and is now a KEY rather than a literal, so
     it reads in both languages like the no-channel branch beside it. */
  /* ---- WHICH PARTY THEY ARE, AND WHO COMES AFTER (22 Sep 2026) ----
     On a contract with more than one outside party the reader has to be told
     which of them this page is: "You are the Provider; the Guarantor signs
     after the wording is agreed." Drawn only there — `PORTAL_PARTY` is on the
     payload only where the sender was asked which party, which is only on a
     multi-party contract — so an ordinary counterparty's page is byte-
     identical. It is a clause on the wall line that already exists, never a
     second band. */
  /* ---- THE "YOUR TABLE" STRIP IS GONE ON THE ORDINARY LINK (Young said
     yes, 29 Sep 2026) ---- Its promise rides the Send all button's hover and
     heads the check before Send; its round and resolved count are on Where we
     are. It STAYS where it says something nothing else does: a copy with no
     live link back (Send gives a code instead), a multi-party link (which
     party they are), and every read-only reason below. */
  const party=portalPartyLine();
  const banner = (live && reachable && !party) ? ''
    : live
    ? `<div class="rl-wall" role="status"><span class="rl-wall-ic">${(window.markHtml ? markHtml('locked') : '')}</span><span><b>${i18t('po_your_table')}</b> ${
        reachable
        ? esc(i18t('po_wall_live'))
        /* THE PROMISE IS THE SAME; WHAT SEND DOES IS DIFFERENT, and the reader
           has to know that before they start rather than after they press it. */
        : esc(i18t('po_wall_no_channel'))
      }${party} <span id="pt-nego-facts" style="opacity:.75">${facts}</span></span></div>`
    /* THE DELIVERY SENTENCE IS ON BOTH BRANCHES, and the read-only one is the
       branch that needs it MOST — which is why it is not an afterthought here.
       Measured: the moment the owner collects their round the negotiation can
       come into alignment, this page flips read-only, and that is exactly the
       moment the reader wants to be told their answer landed. Drawn on the
       live branch only, the sentence would appear while it still said
       "waiting" and vanish on the tick that turned it to "received".
       Whether this copy can still be answered is a different question from
       whether their last answer arrived; the fact is theirs either way. */
    : `<div class="rl-wall" role="status"><span class="rl-wall-ic">${(window.markHtml ? markHtml('locked') : '')}</span><span>${esc(
        portalExecuted() ? i18t('po_ro_executed')
        : portalSigningStarted() ? i18t('po_signing_started_ro')
        : PORTAL_OPTS.superseded ? i18t('pa_superseded')
        : portalSignedHere() ? i18t('po_ro_signed')
        : i18t('po_ro_plain'))}</span></div>`;
  redlineEmbed(host, c, {
    side:'counterparty',
    readonly:!live,
    /* Said, not merely absent — the panel a reader opened expecting to be able
       to answer must explain why it has no verbs. */
    /* THE MORE SPECIFIC REASON WINS. A link can be read-only for several
       reasons at once, and they are not equally useful: "a newer copy was sent
       to you" and "this contract is executed" tell a reader what to do next,
       while "this is a signing link" only explains the absence of buttons.
       So this one speaks only when it is the ONLY thing to say — otherwise it
       would talk over the notice the reader actually needs. */
    /* AND THE OTHER READ-ONLY REASONS COME THROUGH THE SAME LINE NOW. They used
       to be said by the strip, which stood on the page whether or not it had
       verbs on it; the strip is a group in the header and a header has no room
       for a sentence, so the reason travels here — one voice, in the place the
       verbs would have been, exactly as the note above intends. */
    readonlyWhy:(signing && !portalReadOnly() && !PORTAL_OPTS.superseded)
      ? i18t('po_ro_agreed_sign',{ org:esc(org) })
      : (!live
        ? (portalExecuted() ? i18t('po_ro_executed')
          : portalSigningStarted() ? i18t('po_signing_started_ro')
          : PORTAL_OPTS.superseded ? i18t('po_ro_superseded_open')
          : portalSignedHere() ? i18t('po_ro_signed')
          : PORTAL_OPTS.responded ? i18t('po_ro_answered')
          /* NOT the no-channel case any more — that state is no longer read-only,
             and the wall line above says how the answer travels instead. */
          : i18t('po_ro_plain'))
        : undefined),
    holdsDecisions:true,
    canComment:!!PORTAL_OPTS.token && !PORTAL_OPTS.superseded,
    seenScope:PORTAL_OPTS.token||'',
    messages:PORTAL_OPTS.messages||[],
    persist:false,
    by:who, author:who,
    noAi:true,
    /* No pencil on the paper: the wording is typed in only after Edit. */
    noPaperPencil:true,
    /* THEY TYPE ON THE PAPER (owner, 2 Dec 2026, fix 12): a press in a clause, Edit, Propose a change and Counter open
       that clause for typing in place; Save or Discard before another (rlInlineOpen) */
    inlineEdit:true,
    /* No Copilot on this page. A highlight inside ONE clause makes it the reader's clause and puts the Propose door
       beside it (beta test, 1 Dec 2026: selecting the liability clause's words did nothing at all). */
    selMenu(ctx){ if(!ctx || ctx.spans || !ctx.clauseId) return; portalReaderClauseSet(ctx.clauseId);
      const css=v=>(window.CSS && CSS.escape) ? CSS.escape(v) : v;
      const sec=document.querySelector(`#pt-nego .rl-zoom > .rl-paper section[data-clause="${css(ctx.clauseId)}"]`);
      if(sec && portalOutOn()) portalOutPropose(sec); },
    bannerHtml:banner,
    /* THE WHOLE WINDOW, as the owner's page gives it. The cap was
       min(78vh, 860px) and it is what produced a 419px contract pane against
       the owner's 925px: the component was being asked to lay three columns
       out inside a card in a 1100px grid with a 360px aside beside it.
       renderShareWorkbench gives it the page instead. */
    org, height:'100%',
    pendingDecisions:Object.keys(PORTAL_NEGO_DECISIONS).length,
    pendingProposals:Object.keys(PORTAL_NEGO_PROPOSED).length,
    heldDecisionIds:Object.keys(PORTAL_NEGO_DECISIONS),
    /* From the counterparty's seat, a settled owner-ask in the payload IS a
       decision that has travelled — decisions on their asks are nobody
       else's to make. Held ones are excluded; they have not gone yet. */
    sentDecisionIds:[...new Set([
      ...(c.changes||[]).filter(x=>x&&x.authorSide==='owner'
        &&(x.status==='accepted'||x.status==='rejected')&&!x.heldByMe&&!x.withdrawn).map(x=>x.id),
      ...Object.keys(PORTAL_NEGO_SENT||{})])],
    unsentIds:Object.keys(PORTAL_NEGO_PROPOSED),
    /* The transport already walled this payload — nothing unsent is in it —
       and the rebuilt copy's turn stamp cannot re-derive the wall. See
       redlineDocHtml. */
    hiddenIds:[],
    onChange(rec){
      /* ---- A CHANGE THAT ARRIVED ON THE PAYLOAD HAS ALREADY BEEN SENT ----
         (owner-reported 16 Aug 2026: "The counterparty side the changes do not
         seem to be working." Reproduced, and it predates the clause panel.)

         The guard below was `!PORTAL_NEGO_PROPOSED_SENT[ch.id]`, and that store
         starts EMPTY in a fresh browser — it only fills when this reader
         presses Send. So on a link carrying asks this side had already made in
         an earlier round, the first act of any kind swept every one of them
         into "held here until you send them": a reader who redlined once was
         told six changes were not sent and offered "Send all 6", over asks the
         owner had been looking at for a week. Measured on the harness: nothing
         held before the first edit, six held straight after it.

         READ FROM THE PAYLOAD, NOT STORED. The payload IS the record of what
         has reached the other side, so asking it each time cannot go stale, and
         a refreshed link brings its own answer with it. Nothing to persist,
         nothing to migrate, and no second store to keep in step with the
         first. */
      const arrived = new Set((((p||{}).contract||{}).changes||[])
        .map(x => x && x.id).filter(Boolean));
      const arrivedById = new Map((((p||{}).contract||{}).changes||[]).filter(x => x && x.id).map(x => [x.id, x]));
      for(const ch of (rec.changes||[])){
        // a held decision is one that differs from what was sent — see the
        // history on portalDecisionSettled
        if(ch.status!=='pending' && ch.authorSide==='owner' && !portalDecisionSettled(ch))
          PORTAL_NEGO_DECISIONS[ch.id]={ status:ch.status, reply:ch.reply||null };
        else if(ch.status==='pending' && ch.authorSide==='owner') delete PORTAL_NEGO_DECISIONS[ch.id];
        // wording THEY have asked for, held by value until sent
        if(ch.authorSide==='counterparty' && ch.status==='pending'
          && !arrived.has(ch.id) && !PORTAL_NEGO_PROPOSED_SENT[ch.id])
          PORTAL_NEGO_PROPOSED[ch.id]={ ...ch, thread:[] };
        /* …and an ask that HAS arrived, revised here since (22 Oct 2026): its wording now differs from the
           version that went, so the revision is held too — unsent, offered for Send, kept across a repaint
           (portalNegoContract puts it back over the payload's copy) — and travels as a new ask, which
           supersedes the old one on our side */
        else if(ch.authorSide==='counterparty' && ch.status==='pending' && arrived.has(ch.id)
          && portalAskDiffers(arrivedById.get(ch.id), ch) && portalAskDiffers(PORTAL_NEGO_PROPOSED_SENT[ch.id], ch))
          PORTAL_NEGO_PROPOSED[ch.id]={ ...ch, thread:[], revises:ch.id };
        /* And one that HAS arrived unchanged can never be held: a stale entry from before
           this rule would otherwise sit in the store for the life of the
           browser, since nothing else ever removes it. */
        else if(arrived.has(ch.id) && PORTAL_NEGO_PROPOSED[ch.id]) delete PORTAL_NEGO_PROPOSED[ch.id];
      }
      portalSaveHeld();
      const foot=document.getElementById('pt-nego-foot');
      if(foot){ foot.innerHTML=portalNegoFootHtml(p); wirePortalNegoFoot(c,p); }
      /* ONE COUNT, MANY SURFACES: the number on the bell has to move at the
         same moment the wall line's and the Send button's do, or the bell
         says 3 over a column saying 2 — which is the fault this feature would
         otherwise create. Repaint, never re-render: a reader may have the
         panel open. */
      if(window.portalPaintAlerts) portalPaintAlerts(c, p);
    },
    onWithdraw(_c, id, on){ if(on) PORTAL_NEGO_WITHDRAWN[id]=true; else delete PORTAL_NEGO_WITHDRAWN[id]; portalSaveHeld(); },
    /* A DRAFT TAKEN BACK HAS TO LEAVE THE STORE, or it is put straight back.
       portalNegoContract re-injects every entry in PORTAL_NEGO_PROPOSED on each
       repaint — that is what stops a change this reader filed a moment ago
       vanishing when the room redraws — so a retract that cleared only the
       rebuilt copy was undone by the very next paint. Reported as the button
       doing nothing. The engine's own rules ran and passed; this is the half
       only the page can do. */
    onRetract(_c, id){ delete PORTAL_NEGO_PROPOSED[id]; portalSaveHeld(); },
    onComment:portalNegoComment(p),
    onDone:portalNoteDone(p),
    openNotes:(_c,pin)=>portalOpenNotes({ pin }),
    onSendDecisions(){ Promise.resolve(portalRespond(p,'decisions')).catch(err => globalThis.hatiQuiet?.('views/portal:onSendDecisions', err)); },
    rerender(){ wirePortalNego(portalNegoContract(p), p); },
  });
  const foot=document.getElementById('pt-nego-foot');
  if(foot){ foot.innerHTML=portalNegoFootHtml(p); wirePortalNegoFoot(c,p); }
  portalOutPaint(c, p);
  /* ---- "REVIEW WHAT CHANGED" IS NOT WIRED HERE ANY MORE ----
     It used to unhide a read-only mount of this same workbench on the signing
     screen, so its listener lived at the bottom of this function — below the
     `if(!host) return` at the top. The mount is gone (see portalAgreedHtml) and
     with it that host, so a handler left here would never be attached and the
     button would be drawn, pressable and dead. It is wired where the signing
     screen wires its other reading verb, beside #pt-hist. */
}
/* ---- HANDING THE DEAL TO SOMEBODY WHO ONLY NEEDS TO READ IT ----
   The route (`shares/:token/derive-view`) does all the deciding: a view ticket
   cannot delegate, a signing ticket's holder was asked to sign rather than to
   distribute, and the child's expiry is capped at the parent's. Nothing is
   re-judged here — portalCanDerive only keeps the button off a page where the
   answer is already known, so the common case is a link and not a refusal.

   The name is asked for and optional. It is what the OWNER sees beside the
   child in their share panel, so "Nordfrakt insurers" is the difference
   between a link they can reason about and an anonymous one they may revoke
   on suspicion. */
async function portalDeriveView(c, p){
  if(!portalCanDerive()) return;
  const btn=document.getElementById('pt-derive');
  const name=await (window.promptDialog?promptDialog({
    get title(){ return i18t('po_share_readonly'); },
    message:`Who is this for? They will be able to READ this contract and nothing else — no accepting, rejecting, proposing wording or signing. ${esc((p&&p.org)||'The sender')} can see the copy and can withdraw it.`,
    placeholder:'e.g. our insurers, or outside counsel' }):Promise.resolve(''));
  /* Cancelled is not "unnamed" — promptDialog answers null for the first and
     an empty string for the second, and minting on a cancel would leave a live
     ticket somebody had just decided against. */
  if(name==null) return;
  if(btn){ btn.disabled=true; btn.textContent='Creating…'; }
  try{
    const r=await api('shares/'+PORTAL_OPTS.token+'/derive-view','POST',{ name:String(name||'').slice(0,120) });
    if(!r||!r.link) throw new Error('The link could not be created');
    /* Straight into the reader's hands. The ticket is live on the server the
       moment this returns, so the ONE screen that shows it opens before
       anything else can repaint over it. */
    openDerivedLinkDialog({ link:r.link, name:String(name||'').trim(), expiresAt:r.expiresAt||null },
      (p&&p.org)||'The sender');
  }catch(e){
    toast(e.message||'Could not create a read-only link','err');
  }
  /* Put the button back either way — on failure especially, rather than
     leaving "Creating…" standing over an act that did not happen. */
  const foot=document.getElementById('pt-nego-foot');
  if(foot){ foot.innerHTML=portalNegoFootHtml(p); wirePortalNegoFoot(c,p); }
}
function wirePortalNegoFoot(c, p){
  /* The pulse on this button is defined in the room's stylesheet — one
     animation for both postboxes rather than two that can drift. The sheet
     goes in <head> and re-adding is a no-op, so asking for it here costs
     nothing and removes the assumption that the room has already opened. */
  if(window.negoEnsureStyle) negoEnsureStyle();
  document.getElementById('pt-nego-send')?.addEventListener('click',()=>portalRespond(p,'decisions'));
  document.getElementById('pt-nego-ready')?.addEventListener('click',()=>portalRespond(p,'ready'));
  document.getElementById('pt-derive')?.addEventListener('click',()=>portalDeriveView(c,p));
  document.querySelectorAll('[data-pt-derive-copy]').forEach(b=>b.addEventListener('click',async()=>{
    const i=b.getAttribute('data-pt-derive-copy');
    const box=document.querySelector(`[data-pt-derived="${i}"]`); if(!box) return;
    box.select?.();
    try{ await navigator.clipboard.writeText(box.value); }catch(e){ globalThis.hatiQuiet?.('views/portal:wirePortalNegoFoot (1)', e); try{ document.execCommand('copy'); }catch(_){ globalThis.hatiQuiet?.('views/portal:wirePortalNegoFoot (2)', _);} }
    toast(i18t('po_readonly_copied'),'ok');
  }));
  document.getElementById('pt-nego-decline')?.addEventListener('click',async()=>{
    /* A refusal the other side cannot understand is a refusal they will argue
       with — the reason is required, exactly as the room required it. */
    const reason=await (window.promptDialog?promptDialog({get title(){ return i18t('po_decline_contract_q'); },
      message:'This ends the negotiation on this link. Say why — they will be told, and it goes on the record.',
      placeholder:'e.g. The liability cap is below our board minimum.'}):Promise.resolve(''));
    if(reason==null) return;
    if(!String(reason).trim()){ toast(i18t('po_reason_required'),'err'); return; }
    Promise.resolve(portalRespond(p,'decline',{ comment:String(reason).trim() })).catch(err => globalThis.hatiQuiet?.('views/portal:wirePortalNegoFoot (3)', err));
  });
}
/* The negotiation room is RETIRED. Both sides of the table use the one
   workbench now — see wirePortalNego — and the code that opened the room from
   this page is gone rather than dormant: a door that still opens is a door
   somebody walks through. */

/* ---------- THE PAGE KEEPS UP WITH THE DEAL ----------

   The owner's screen has polled for years: it picks up the other side's answers
   within a cycle, and every count and banner on it is live. This page rendered
   once, at the moment it was opened, and then never moved. So the counterparty
   sat looking at wording that had been revised, at asks that had already been
   answered, at a turn banner that still said it was their move — and had no way
   to know, because nothing on the page ever told them to reload.

   That is the last asymmetry between the two screens, and it is a read, not a
   write. The architecture note this page is built on says a public no-login URL
   must not MUTATE a contract per click, which is right and is untouched here:
   this asks the same GET the link already answers, on a slow timer.

   WHAT IT MUST NOT DO IS EAT THEIR WORK. A repaint rebuilds the whole page, and
   a reader half-way through rewriting four clauses would lose them — which is
   exactly the fault fixed one release ago in the redline editor, reintroduced
   by a timer. So a refresh that lands while they are working does not happen:
   they are told, once, and choose when. */
const PORTAL_POLL_MS = 45000;         // idle cadence
/* M-5: while the reader is actively working the page, a live back-and-forth
   should not sit up to 45s behind reality. Poll every ~10s when there has been
   recent interaction, and fall back to 45s when idle — the same "fast when
   active, slow when idle" shape the internal app uses, at no extra cost to a
   reader who has walked away. */
const PORTAL_POLL_ACTIVE_MS = 10000;
let _ptPollTimer=null, _ptPollSig=null, _ptPollToken=null, _ptPollInFlight=false;
let _ptLastActivity=0, _ptActivityWired=false;
function portalPollDelay(){ return (Date.now()-_ptLastActivity) < 120000 ? PORTAL_POLL_ACTIVE_MS : PORTAL_POLL_MS; }

/* One place that turns a server answer into render options, so the first paint
   and every refresh after it cannot drift apart. */
function portalRenderOpts(token, d){
  return { token, responded:d.responded, share:d.share||{},
    /* Whether the LAST answer this reader sent has reached the owner's record.
       See portalDeliveryState — three readings, and the third says nothing. */
    lastResponse:d.lastResponse||null,
    prior:d.prior||null, superseded:d.superseded||null,
    /* Read LIVE, not from the payload: a signature that landed after this link
       was last refreshed is precisely the case that matters. */
    executed:d.executed||null,
    /* Read live like `executed`: handed over as a Word file, or withdrawn. */
    handover:d.handover||null,
    /* Read live like `executed`: the signing order, sign links only — see
       shareSigningOrder on the server for what it carries and what it never does. */
    signingOrder:Array.isArray(d.signingOrder)?d.signingOrder:null,
    /* who signs, names and titles only, every link (shareSignerNames): printed under their paper's lines */
    signerNames:Array.isArray(d.signerNames)?d.signerNames:null,
    /* Read live like the order: every signature made so far, for the paper
       (work order O-1). Null where the route serves none. */
    signatures:Array.isArray(d.signatures)?d.signatures:null,
    emailConfigured:d.emailConfigured!==false, messages:d.messages||[],
    /* WHO DOES WHAT (22 Nov 2026), read LIVE like the messages: the overlap only (dutyPayload on the server) */
    duties:(d.duties&&Array.isArray(d.duties.rows))?d.duties:null,
    /* The server states it on the envelope as well as inside the payload, and
       the render reads whichever arrives — a reader who may do nothing must not
       depend on one of two flags surviving a refactor. */
    viewOnly:d.viewOnly===true||d.purpose==='view',
    /* Read on the envelope for the same reason as viewOnly above: the router
       must not depend on one of two flags surviving a refactor. A history link
       is also marked viewOnly by the server — it is a read-only pass — so this
       one is checked FIRST in renderSharePortal. */
    historyOnly:d.historyOnly===true||d.purpose==='history',
    /* The share ROW's purpose — what the sender chose, as against what the
       payload guessed. See portalIssuedForSigning. */
    purpose:d.purpose||null };
}
/* A fingerprint of everything on this page a reader would notice moving. Kept
   deliberately narrow: the engagement log ticks on every open, and a page that
   repainted because it had been looked at would never stop repainting. */
function portalSignature(d){
  if(!d) return '';
  const c=(d.payload&&d.payload.contract)||{};
  /* CONTENT ONLY, and `payload.at` is deliberately not in it. That stamp moves
     every time the owner's link is refreshed in place — which happens on their
     side for reasons this reader cannot see — and a signature watching it would
     report a change over an identical page. Everything the stamp could tell us
     is already below: the wording, the asks and their statuses, whose turn it
     is, and what has been said. */
  const parts=[
    String(c.docText||c.redlineText||''),
    (Array.isArray(c.changes)?c.changes:[]).map(x=>`${x.id}:${x.status}:${x.hash||''}:${x.withdrawn?'w':''}`).join(','),
    String((c.negotiation&&c.negotiation.turn)||''), String((c.negotiation&&c.negotiation.turnAt)||''),
    String((c.negotiation&&c.negotiation.round)||''),
    `op${(c.openPoints||[]).length}`, `v${(c.versions||[]).length}`, `rd${(c.rounds||[]).length}`,
    d.executed?`x:${d.executed.at||'1'}`:'', d.superseded?`s:${d.superseded.at||'1'}`:'',
    d.handover?`h:${d.handover.live?1:0}:${d.handover.withdrawnAt||''}`:'',
    /* A signature landing on the route moves the order their page draws. */
    Array.isArray(d.signingOrder)?'so'+d.signingOrder.map(st=>(st.rows||[]).map(r=>r.signed?1:0).join('')).join('.'):'',
    d.responded?'r':'', String((d.messages||[]).length),
    String((d.share&&d.share.expiresAt)||''),
    /* THE ONE EXCEPTION TO "CONTENT ONLY", and it earns it. Whether the last
       answer this reader sent has been COLLECTED is not content, but unlike
       payload.at it is a fact about THEIR OWN act, it is drawn on this page,
       and it flips exactly once per round. Left out, the sentence saying
       "waiting to be picked up" would go on saying it after it had been. */
    (d.lastResponse&&d.lastResponse.applied!=null)?`ap${d.lastResponse.applied?1:0}`:'',
    /* A signature landing anywhere puts a mark on the paper. */
    Array.isArray(d.signatures)?'sg'+d.signatures.length:'',
    /* who does what: a line read again, or either side's answer landing */
    (d.duties&&Array.isArray(d.duties.rows))?'dw'+d.duties.rows.map(r=>r.key+r.state+(r.ours?r.ours.answer:'')+(r.theirs?r.theirs.answer:'')).join(','):'',
  ].join('');
  let h=0; for(let i=0;i<parts.length;i++) h=(h*31+parts.charCodeAt(i))>>>0;
  return parts.length+'.'+h.toString(16);
}
/* Is the reader in the middle of something a repaint would destroy? */
function portalBusy(){
  try{
    if(typeof window.rlInlineDirty==='function' && rlInlineDirty()) return true;   // a clause typed on the paper, not saved
    if(Object.keys(PORTAL_CLAUSE_EDITS).length) return true;      // clauses rewritten, not sent
    if(Object.keys(PORTAL_NEGO_DECISIONS).length
      || Object.keys(PORTAL_NEGO_PROPOSED).length
      || Object.keys(PORTAL_NEGO_WITHDRAWN).length) return true;  // answers held, not sent
    const rl=document.getElementById('portal-redline');
    if(rl && !rl.classList.contains('hidden')) return true;       // the editor is open
    if(document.getElementById('confirm-overlay')) return true;
    if(document.getElementById('prompt-overlay')) return true;
    const modal=document.getElementById('modal-root');
    if(modal && String(modal.innerHTML||'').trim()) return true;
    return false;
  }catch(_){ globalThis.hatiQuiet?.('views/portal:portalBusy', _); return true; }   // cannot tell ⇒ assume they are working
}
/* What a poll that came back should do. A pure read of the two answers, so the
   rule is one thing a test can hold rather than three scattered conditions. */
function portalPollDecide(d, prevSig){
  if(!d) return 'same';
  const sig=portalSignature(d);
  if(prevSig && sig===prevSig) return 'same';
  /* THE DEAL IS OVER, OR THIS COPY IS. Repainted whatever the reader is doing —
     not to be rude, but because everything they are working on has just become
     unsendable, and letting them carry on typing into it is the worse outcome.
     The banner that replaces it says exactly what happened. */
  if(d.executed || d.superseded || (d.handover && d.handover.live)) return 'repaint';
  return portalBusy() ? 'notify' : 'repaint';
}
/* The quiet strip. It appears once, says what moved, and waits — it never
   reloads under somebody's hands. */
function portalUpdatedNoticeHtml(){
  return `<div id="pt-updated" role="status" style="position:sticky;top:0;z-index:40;display:flex;align-items:center;gap:var(--s-3);
      border-bottom:1px solid var(--st-amber-line);background:var(--st-amber-bg);padding:10px var(--s-6);font-size:var(--t-body);color:var(--st-amber-fg);box-shadow:var(--shadow-sm)">
    <span style="flex:none;display:inline-flex">${icon('alert','w-4 h-4')}</span>
    <span style="flex:1;min-width:0;line-height:1.5"><b>${i18t('po_contract_updated')}</b>
      Your unsent work is still here — send it or set it aside, then refresh to see the new copy.</span>
    <button id="pt-updated-go" class="ui-btn" style="flex:none">${i18t('po_refresh_now')}</button>
  </div>`;
}
function portalShowUpdatedNotice(){
  if(document.getElementById('pt-updated')) return;      // said once, not once a minute
  const root=document.getElementById('share-root'); if(!root) return;
  root.insertAdjacentHTML('afterbegin', portalUpdatedNoticeHtml());
  document.getElementById('pt-updated-go')?.addEventListener('click',()=>portalRefreshNow('asked'));
}
/* ---- THE TICKET A CODE EARNS (idea 8, 4 Oct 2026) ----
   Kept for this browser and this link only, and in sessionStorage rather than
   localStorage: a borrowed laptop should not still be inside somebody else's
   deal tomorrow morning. It is the SERVER that decides whether it is still
   good — this only carries it. */
const PT_TICKET_KEY = t => 'hati.ptTicket.' + t;
/* How long the code lasts, as the route that mints it says so. Said on the
   screen rather than discovered when it stops working. */
const PT_CODE_MINUTES = 10;
/* The address said back without being given away. The SERVER draws this mask
   on its own refusal (shareCodeMask) and the /otp route answers with the whole
   address — that address was the sender's own choice and the route has always
   returned it — so this redraws the same shape rather than printing it, and the
   two surfaces of one screen cannot read differently. */
function portalMaskAddress(email){
  const e=String(email||'').trim(), at=e.indexOf('@');
  if(at<1) return '';
  const u=e.slice(0,at);
  return (u.length<=2?u[0]:u.slice(0,2))+'…@'+e.slice(at+1);
}
/* the links on this page that asked a code at the door (R10-7): a code proved later to sign is their proof too */
const PT_DOOR_CODED=new Set();
function portalTicket(token){
  try{ return sessionStorage.getItem(PT_TICKET_KEY(token)) || ''; }catch(_){ globalThis.hatiQuiet?.('views/portal:portalTicket', _); return ''; }
}
function portalTicketPut(token, t){
  try{ if(t) sessionStorage.setItem(PT_TICKET_KEY(token), t); else sessionStorage.removeItem(PT_TICKET_KEY(token)); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalTicketPut', _);}
}
async function portalFetchShare(token){
  const t=portalTicket(token);
  const r=await fetch('api/shares/'+encodeURIComponent(token)+(t?('?t='+encodeURIComponent(t)):''));
  const d=await r.json().catch((err)=> { globalThis.hatiQuiet?.('views/portal:portalFetchShare', err); return null; });
  /* THE NEW LOOK FOR PEOPLE OUTSIDE (round 8): every answer says whether the company shows it */
  if(d && typeof d.outsideLook==='boolean'){ window._outsideLook=d.outsideLook; if(typeof window.outsideLookApply==='function') outsideLookApply(); }
  return { status:r.status, ok:r.ok, d };
}
/* Repaint from the server's current answer, keeping the reader where they were
   on the page — a refresh that jumps them back to the top reads as the page
   having reset rather than caught up. */
function portalRepaint(token, d){
  let y=0; try{ y=window.scrollY||0; }catch(_){ globalThis.hatiQuiet?.('views/portal:portalRepaint (1)', _);}
  renderSharePortal(d.payload, portalRenderOpts(token, d));
  _ptPollSig=portalSignature(d);
  try{ window.scrollTo(0, y); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalRepaint (2)', _);}
}
async function portalRefreshNow(reason){
  if(!_ptPollToken || _ptPollInFlight) return 'skipped';
  _ptPollInFlight=true;
  try{
    const { status, ok, d }=await portalFetchShare(_ptPollToken);
    /* The link died while they held it open — withdrawn by the sender, or
       expired. That is a whole-page answer and it is shown immediately. */
    if(status===410){ portalStopPolling(); renderSharePortal(null,{ gone:(d&&d.gone)||'expired', goneMsg:d&&d.error, goneWho:d }); return 'gone'; }
    if(!ok || !d) return 'error';
    /* Still waiting for an earlier signer. Painted once — a waiting page that
       repainted on every tick would flicker for nobody's benefit — and the
       poll carries on, because this page's whole promise is that it notices
       the turn arriving by itself. */
    /* An early signer's page is the real one now (O-29): it repaints like any
       other when something moves, and the turn arriving turns it live. */
    if(d.dormant && d.payload){
      const what=(reason==='asked') ? 'repaint' : portalPollDecide(d, _ptPollSig);
      if(what!=='same'){ portalRepaint(_ptPollToken, d); return 'repaint'; }
      return 'dormant';
    }
    if(d.dormant){
      if(!document.getElementById('pt-dormant')) renderSharePortal(null,{ dormant:d.dormant, token:_ptPollToken });
      return 'dormant';
    }
    /* The turn just arrived on a page that was dormant: repaint regardless of
       the content signature — the previous paint had no contract on it. */
    if(document.getElementById('pt-dormant')){ portalRepaint(_ptPollToken, d); return 'repaint'; }
    const what=(reason==='asked') ? 'repaint' : portalPollDecide(d, _ptPollSig);
    if(what==='repaint'){ portalRepaint(_ptPollToken, d); return 'repaint'; }
    if(what==='notify'){ portalShowUpdatedNotice(); return 'notify'; }
    return 'same';
  }catch(e){ globalThis.hatiQuiet?.('views/portal:portalRefreshNow', e); return 'error'; }        // a dropped connection is not news; the next tick retries
  finally{ _ptPollInFlight=false; }
}
function portalStopPolling(){ if(_ptPollTimer){ clearTimeout(_ptPollTimer); _ptPollTimer=null; } }
/* M-5: a self-rescheduling timer, so each tick picks the active-or-idle delay
   afresh rather than being locked to one interval for the life of the page. */
function portalScheduleNextPoll(){
  if(_ptPollToken==null) return;
  _ptPollTimer=setTimeout(async()=>{ await portalRefreshNow('tick'); portalScheduleNextPoll(); }, portalPollDelay());
}
function portalStartPolling(token, d){
  portalStopPolling();
  portalLiveStart(token, d);
  _ptPollToken=token; _ptPollSig=portalSignature(d);
  _ptLastActivity=Date.now();   // opening the link is itself activity
  try{
    // Recent interaction bumps the cadence to ~10s. Wired once, not per repaint,
    // so repeated starts do not stack listeners.
    if(!_ptActivityWired){
      ['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{ _ptLastActivity=Date.now(); }, { passive:true }));
      /* Coming back to the tab is the moment somebody most wants the truth, and
         it costs one request rather than a faster timer for everybody. */
      document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ _ptLastActivity=Date.now(); Promise.resolve(portalRefreshNow('visible')).catch(err => globalThis.hatiQuiet?.('views/portal:portalStartPolling (1)', err)); } });
      _ptActivityWired=true;
    }
    portalScheduleNextPoll();
  }catch(_){ globalThis.hatiQuiet?.('views/portal:portalStartPolling (2)', _); /* a page that cannot keep a timer still renders */ }
}

async function portalEntry(encoded){
  if(encoded.startsWith('t:')){        // server-backed share token
    const token=encoded.slice(2);
    try{
      const { status, ok, d }=await portalFetchShare(token);
      if(status===410){ renderSharePortal(null,{ gone:(d&&d.gone)||'expired', goneMsg:d&&d.error, goneWho:d }); return; }
      /* ---- A NAMED GUEST'S LINK ASKS WHO IS OPENING IT (idea 8, 4 Oct 2026)
         ---- The server refused the payload, so there is nothing of the deal
         on this screen to be skipped past: the page cannot show the contract
         because it has not been given it. A stale ticket is dropped here
         rather than argued with. */
      if(status===401 && d && d.needsCode){ PT_DOOR_CODED.add(token); portalTicketPut(token, ''); portalCodeScreen(token, d); return; }
      if(!ok) throw new Error(d?.error||'not found');
      /* A dormant bound link (W7): show the waiting page AND start polling —
         the poll is what turns it into the signing page when the earlier
         signer signs. */
      if(d.dormant && !d.payload){ renderSharePortal(null,{ dormant:d.dormant, token }); portalStartPolling(token, d); return; }
      renderSharePortal(d.payload, portalRenderOpts(token, d));
      portalStartPolling(token, d);
    }catch(e){ globalThis.hatiQuiet?.('views/portal:portalEntry', e); renderSharePortal(null); }
    return;
  }
  renderSharePortal(b64d(encoded));    // static-mode share (payload in the URL)
}
/* ============================================================
   THE VIEWER'S SCREEN — a read-only copy for somebody outside the deal
   ============================================================
   WP-1.4. The reader is an advisor, an insurer, a lawyer being asked whether
   this is normal. They get the wording and the marks, and no way to touch
   anything.

   BUILT SEPARATELY FROM THE OTHER TWO SCREENS, not as the negotiate page with
   its buttons hidden. Hiding controls leaves every id, every handler and every
   tab stop in the document, and the next person to add a control to the shared
   page adds it here too without knowing. This screen renders from the viewer
   payload the server assembled by allow-list, and there is nothing on it to
   hide because nothing was ever put on it.

   IT SAYS WHAT IT IS, TWICE. A banner naming who shared it and the date it was
   frozen, and a watermark that survives the reader printing it and passing the
   paper on. A read-only copy that looks like the live contract will eventually
   be read as the live contract.

   PRINT IS THE POINT. The likeliest thing an advisor does with this link is
   print it to PDF and mark it up in their own way. So the print stylesheet is
   part of the feature, not a nicety: banner and chrome off, watermark and
   marks kept. */
function portalViewerRedlineHtml(c){
  const changes=Array.isArray(c.changes)?c.changes:[];
  if(!changes.length) return '';
  const rows=changes.map(ch=>{
    /* From the reader's chair: the viewer is the counterparty's page. */
    const whoM = ch.authorSide === 'counterparty' ? 'us' : 'them';
    const marks=(Array.isArray(ch.ops)&&ch.ops.length&&window.redlineOpsHtml)
      ? redlineOpsHtml(ch.ops, { who: whoM })
      : (window.redlineOps&&window.redlineOpsHtml)
        ? redlineOpsHtml(redlineOps(String(ch.oldText||''),String(ch.newText||'')), { who: whoM })
        : esc(String(ch.newText||''));
    /* Outcome as VISUAL STATE only. Who ruled on it, when, and why are the
       negotiation's story and the story belongs to the parties — the payload
       does not carry them (viewerPayload, server/server.js), so there is
       nothing here to leak even by accident. */
    const st=String(ch.status||'pending');
    const chip=st==='accepted'?'Agreed':st==='rejected'?'Not agreed':'Still open';
    return `<li class="pv-chg" data-status="${esc(st)}">
      <div class="pv-chg-head"><span class="pv-chg-where">${esc(_pvClauseName(ch.clauseLabel)||'Clause')}</span>
        <span class="pv-chg-state">${chip}</span></div>
      <div class="pv-chg-body">${marks}</div></li>`;
  }).join('');
  return `<section class="pv-changes" aria-label="${i18t('po_proposed_changes')}">
    <h2>${i18t('po_proposed_changes')}</h2>
    <p class="pv-note">Struck-through text is proposed for removal; underlined text is proposed
      to be added. Whether each one was agreed is shown beside it.</p>
    <ol class="pv-list">${rows}</ol></section>`;
}

function portalViewerStyle(){
  if(document.getElementById('pv-style')) return;
  const el=document.createElement('style'); el.id='pv-style';
  el.textContent=`
    .pv-wrap{min-height:100vh;background:var(--color-bg);}
    .pv-banner{background:var(--color-accent-900);color:#fff;padding:13px var(--s-6);}
    .pv-banner b{font-family:var(--font-mono);font-weight:var(--w-strong);}
    .pv-banner .pv-sub{display:block;font-size:var(--t-meta);color:var(--color-accent-200);margin-top:3px;line-height:1.5;}
    .pv-page{max-width:920px;margin:0 auto;padding:26px var(--s-6) 60px;}
    .pv-sheet{position:relative;background:var(--color-doc-surface);box-shadow:var(--shadow-md);border-radius:0;padding:34px var(--s-10);overflow:hidden;}
    /* The watermark is behind the words and never on top of them: a copy an
       advisor cannot read is a copy they ask to be re-sent unmarked. */
    .pv-sheet::before{content:attr(data-mark);position:absolute;inset:0;display:grid;place-items:center;
      transform:rotate(-28deg);font-family:var(--font-mono);font-size:clamp(26px,7vw,58px);
      font-weight:var(--w-title);letter-spacing:.08em;color:rgba(17,24,39,.055);white-space:pre;pointer-events:none;z-index:0;}
    .pv-sheet>*{position:relative;z-index:1;}
    .pv-changes{margin-top:22px;}
    .pv-changes h2{font-family:var(--font-heading);font-size:16px;font-weight:var(--w-strong);margin:0 0 var(--s-1);}
    .pv-note{font-size:var(--t-meta);color:var(--color-neutral-600);line-height:1.55;margin:0 0 var(--s-3);}
    .pv-list{list-style:none;margin:0;padding:0;display:grid;gap:10px;}
    .pv-chg{background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius);padding:11px 13px;}
    .pv-chg-head{display:flex;gap:10px;align-items:baseline;margin-bottom:5px;}
    .pv-chg-where{font-family:var(--font-mono);font-size:var(--t-meta);font-weight:var(--w-strong);}
    .pv-chg-state{font-size:var(--t-label);color:var(--color-neutral-600);}
    .pv-chg-body{font-size:var(--t-card);line-height:1.75;color:var(--color-doc-text);}
    .pv-foot{margin-top:26px;font-size:var(--t-meta);color:var(--color-neutral-600);line-height:1.6;}
    @media print{
      .pv-banner,.pv-foot{display:none!important;}
      .pv-wrap,.pv-page{background:#fff;padding:0;max-width:none;}
      .pv-sheet{box-shadow:none;border-radius:0;padding:0;}
      .pv-sheet::before{color:rgba(17,24,39,.09);}
      .pv-chg{break-inside:avoid;}
    }`;
  document.head.appendChild(el);
}

function renderShareViewer(p, opts={}){
  PORTAL_MODE=true; PORTAL_OPTS=opts; PORTAL_OPTS.payload=p;
  const root=document.getElementById('share-root');
  document.getElementById('app-shell').classList.add('hidden');
  portalViewerStyle();
  const c=(p&&p.contract)||{};
  const org=(p&&p.org)||'the sender';
  const asOf=(p&&p.asOf)?fmtDT(p.asOf):'';
  const round=(p&&p.round)||1;
  const to=(opts.share&&opts.share.recipientName)||'';
  const mark=((opts.share&&opts.share.recipientEmail)||'').trim()||'CONFIDENTIAL — VIEW ONLY';
  /* ---- THE WORDING, WHICHEVER OF THE TWO FORMS IT ARRIVES IN ----
     Reported with a screenshot of an empty white box (Young, 11 Aug 2026), on
     the first read-only link anybody sent: banner, watermark and footnote all
     drawn correctly around a hole where the contract should be.

     This read `c.redlineText` alone, which is the STORED wording — and a
     contract drafted from a template has none. Its words are rendered on
     demand from the template and the record's own fields, which is the same
     property that makes clause ids unstable on those contracts (see
     negoStampContract). An upload has no stored wording either. So the
     read-only copy was blank for every one of the twelve built-ins and for
     every migrated file, and correct only for a contract somebody had
     redlined.

     THE PAGE CANNOT RENDER A TEMPLATE ITSELF, and that is deliberate rather
     than an oversight: the server's viewerPayload strips this copy down to the
     wording and the marks, because an outside reader gets the argument and not
     the arguers. Handing it the template and every field back would undo that
     trim to solve a rendering problem. So the OWNER's side renders the body
     once, at the moment the link is made, and sends the finished document —
     see `viewBody` in buildSharePayload.

     AN EMPTY PAYLOAD SAYS SO. Every view link minted before this carries
     neither form on a template contract, and a viewer is the one screen with
     no way to report a fault: they cannot respond, and the sender never learns
     the page was blank. It asks for a fresh copy instead, which is the fix. */
  const src=c.redlineText || c.viewBody || '';
  const body=src
    ? (window.readOnlyDocHtml?readOnlyDocHtml(src):esc(src))
    : `<p style="font-size:var(--t-body);line-height:1.6;color:var(--st-ruby-fg)">${
        esc(i18t('po_view_body_failed',{ org }))}</p>`;
  root.innerHTML=`
  <div class="pv-wrap">
    <header class="pv-banner" role="status">
      <b>Read-only copy shared by ${esc(org)}${to?` with ${esc(to)}`:''}</b>
      <span class="pv-sub">${esc(c.name||'Contract')}${portalWithNames(c)?` · with ${esc(portalWithNames(c))}`:''}
        &middot; Round ${esc(String(round))}${asOf?` &middot; as it stood on ${esc(asOf)}`:''}.
        You can read and print this copy. You cannot edit it, respond to it or sign it —
        send any comments to ${esc(org)} directly.</span>
    </header>
    <div class="pv-page">
      <div class="pv-sheet" data-mark="${esc(mark)}"${window.docDesignPaperAttr&&window.resolveDocBranding?docDesignPaperAttr(resolveDocBranding(c)):''} style="${window.docDesignPaperStyle&&window.resolveDocBranding?docDesignPaperStyle(resolveDocBranding(c)):''}">
        ${window.templateBrandingHeaderHtml?templateBrandingHeaderHtml(c,{bleedX:40,bleedY:34}):''}
        <article class="doc-surface">${window.docStructureBodyHtml&&window.resolveDocBranding?docStructureBodyHtml(resolveDocBranding(c),body):body}</article>
        ${window.templateBrandingFooterHtml?templateBrandingFooterHtml(c):''}
        ${portalViewerRedlineHtml(c)}
      </div>
      <p class="pv-foot">This is a fixed copy of the contract as it stood on ${esc(asOf||'the date it was shared')}.
        The contract may have changed since. Ask ${esc(org)} for a current copy if you need one.</p>
    </div>
  </div>`;
}

/* ============================================================
   THE COUNTERPARTY'S WORKBENCH — the same screen, at the same size
   ============================================================
   W1/W2. Their negotiation link used to mount the shared workbench as a CARD:
   a 1100px two-column grid, the component height-capped at min(78vh, 860px),
   a 360px sticky aside beside it. Measured in Chromium at 1440x940 from one
   contract, that gave them a 419px contract pane where the owner had 925px,
   a page 2761px tall against the owner's 940px, a Discussion tab clipped
   outside its own panel, and change cards breaking mid-identifier. The owner's
   renderRedline() hands the same component the whole window.

   A LESSER SCREEN FOR THE OTHER SIDE IS THE THING THIS ROOM EXISTS NOT TO BE.
   Everything needed to read, judge, propose and answer is here, at the size
   the owner reads it at.

   WRITTEN AS ITS OWN SCREEN rather than as the old page with parts hidden —
   the same reasoning as the viewer above. Hiding leaves every id, handler and
   tab stop in the document, and the duplicates this replaces were not
   incidental: #pt-doc rendered a SECOND, unmarked copy of the contract below
   the workbench, showing the wording BEFORE the counterparty's own proposal,
   with nothing to say so. Two documents on one page disagreeing about what the
   contract says is worse than either alone. #portal-redline was a third
   surface — a standalone clause editor duplicating the Direct Edit already in
   the workbench.

   WHAT THEY DO NOT GET, and why (unchanged, carried through from the embed
   options): no Copilot — it reads our whole portfolio and our playbook; no
   clause library — it IS our negotiating position; no Save Draft — our draft
   state, meaningless outside the workspace; no Share or Import — a
   counterparty who can re-share has published our contract onward; no side
   toggle — they ARE the counterparty view, permanently; no round controls —
   the owner drives rounds; and no back arrow, because there is no page behind
   theirs (negoRoomHasExit already encodes exactly that rule).

   AND NO BULK VERBS EITHER, as of 10 Aug 2026. This seat kept Accept all and
   Reject all longest, on the argument that "I agree to all of it" is a real and
   common answer and withholding the button withholds only their time. They are
   gone now: the press disposes of every ask we filed at once, from a header,
   with no clause in front of the reader. The per-card verbs are unchanged and
   the head counts what is left, so the answer is still reachable — six presses
   instead of one. See redlinePanesHtml, which is where it was drawn. */
/* ============================================================
   THE COUNTERPARTY'S OWN BELL, AND THEIR OWN ALERTS PANEL
   ============================================================
   (owner-asked, 13 Aug 2026.) The owner has a bell in the top bar: it carries
   a count, and pressing it slides an ALERTS panel in from the right listing
   everything waiting on them, each row a door to the thing itself. The
   counterparty had nothing of the kind — they get a page and are left to work
   out for themselves what is outstanding.

   THE OWNER'S BELL AND PANEL CANNOT BE REUSED, and that is the whole shape of
   this job rather than a detail. They live inside the app shell, and this page
   hides that shell completely (renderShareWorkbench adds `hidden` to
   #app-shell). Un-hiding it to get at them would drop the entire workspace —
   the sidebar, the register, every contract in the book — onto a page that
   must never show any of it. So this is its own bell and its own panel, built
   in this screen, wearing the same shape.

   EVERY COUNT IS BORROWED, NEVER INVENTED. The same standing rule the owner's
   panel follows: a bell saying 3 over a column showing 2 is the fault this
   feature would otherwise create. Each row below reads the SAME thing the page
   already prints — the held decisions come from PORTAL_NEGO_DECISIONS, which
   is what the wall line counts and what the Send button's own label says; the
   undecided changes are the cards' own population; "the wording changed" is
   portalChangedText, which is what the Compare button exists for.

   AND COUNTING MUST NOT WRITE. c.changes is read RAW. negoChanges() runs
   negoInit(), which CREATES a negotiation on any contract that has none — the
   trap the owner's own panel is already written around, and one that would be
   silent here because this page rebuilds its contract on every repaint.

   NOTHING INTERNAL EVER LEAKS. There is nothing to leak by construction: every
   reading below is about the counterparty's own work, taken from the payload
   and from what this browser is holding. No reviewer, no colleague, no roster
   and no hint that a review happened — none of those facts exist on this side
   of the wall at all. */
const PT_ALERT_TONE = { amber:'var(--st-amber-dot)', green:'var(--st-green-dot)',
  ruby:'var(--st-ruby-dot)', gray:'var(--color-neutral-400)' };
/* Days before expiry at which the link's end date stops being trivia and
   becomes something to act on. A date three weeks out is a fact nobody needs
   in an alerts list. */
const PT_EXPIRY_SOON = 10;
function portalAlerts(c, p){
  const out = [];
  const push = (kind, tone, text, go) => out.push({ kind, tone, text, go: go || null });
  /* READ-ONLY PAGES DO NOT LIST WORK. Executed, superseded, already answered:
     those are facts, not doors, and a panel offering four things to do on a
     sealed contract is worse than no panel. Said plainly and nothing else. */
  const ex = portalExecuted();
  if (ex) return [{ kind:'closed', tone:'green', text:i18t('pa_executed'), go:null }];
  if (portalSigningStarted()) return [{ kind:'closed', tone:'green', text:i18t('pa_signing_started'),
    go: document.getElementById('pt-tab-signing') ? () => portalSetTab('signing') : null }];
  if (PORTAL_OPTS.superseded) return [{ kind:'closed', tone:'amber', text:i18t('pa_superseded'), go:null }];
  if (PORTAL_OPTS.responded) return [{ kind:'closed', tone:'gray', text:portalSignedHere()?i18t('po_ro_signed'):i18t('pa_answered'), go:null }];

  const changes = (c && Array.isArray(c.changes)) ? c.changes : [];
  /* 1. WHAT IS WAITING ON THEIR ANSWER — the other side's live asks that this
        browser is not already holding a decision on. The same population the
        change cards draw and the round queue counts. */
  const waiting = changes.filter(x => x && x.authorSide === 'owner'
    && x.status === 'pending' && !x.withdrawn && !PORTAL_NEGO_DECISIONS[x.id]);
  if (waiting.length) push('answer', 'amber', i18tn('pa_awaiting', waiting.length, { n:waiting.length }),
    () => portalGoToChange(waiting[0].id));
  /* 2. WHAT THEY HAVE DECIDED AND NOT SENT. Exactly the number the wall line
        prints and the Send button carries — one reading, three surfaces. */
  const held = Object.keys(PORTAL_NEGO_DECISIONS).length
    + Object.keys(PORTAL_NEGO_PROPOSED).length;
  if (held) push('held', 'amber', i18tn('pa_held', held, { n:held }),
    () => portalPressSend());
  /* ---- DID OUR ROUND REACH THEM — IN THE BELL, NOT ON THE PAGE ----
     (owner-reported 23 Aug 2026: "keep the alerts in the bell ... because they
     are now popping up and staying on screen which is distracting.")

     This shipped the day before as a sentence in the wall band, which is drawn
     on every paint and never goes away — so the one thing added to this page
     was also the one thing permanently in front of the reader. It is a STATUS,
     not a standing instruction: worth a glance, worth being able to find, and
     not worth a line of the header for the life of the sitting. The bell is
     the shelf this product already keeps for exactly that.

     GREEN FOR ARRIVED, GREY FOR IN FLIGHT — never amber. Amber on this panel
     means work owed by THIS reader and neither of these is: one is good news,
     the other is somebody else's turn. portalDeliveryState still answers three
     ways and the third says nothing, so an older link adds no row at all. */
  const dlv = portalDeliveryState();
  if (dlv) push(dlv === 'received' ? 'delivered' : 'in-flight',
    dlv === 'received' ? 'green' : 'gray',
    i18t(dlv === 'received' ? 'po_answer_received' : 'po_answer_waiting',
      { who: (PORTAL_OPTS.payload && PORTAL_OPTS.payload.org) || 'the sender' }), null);
  /* 3. THE WORDING MOVED SINCE THEY LAST LOOKED — the Compare button's own
        reading, so the alert and the button cannot disagree about whether
        there is anything to compare. */
  if (portalChangedText()) push('changed', 'amber', i18t('pa_wording_changed'),
    () => { const b = document.getElementById('pt-compare'); if (b) b.click(); });
  /* 4. A REPLY ARRIVED ON A CLAUSE. negoThreadUnread is the cards' own
        predicate — the same one that puts the dot on a card's Discuss. */
  if (window.negoThreadUnread && window.negoMergedThread){
    const msgs = PORTAL_OPTS.messages || [];
    const replied = changes.filter(ch => {
      try {
        const t = negoMergedThread(c, ch, msgs);
        return negoThreadUnread(t, 'counterparty',
          window.negoThreadSeenAt ? negoThreadSeenAt(PORTAL_OPTS.token || '', ch.id) : 0);
      } catch (_) { globalThis.hatiQuiet?.('views/portal:portalAlerts', _); return false; }
    });
    if (replied.length) push('reply', 'gray', i18tn('pa_reply', replied.length, { n:replied.length }),
      () => portalGoToChange(replied[0].id));
  }
  /* 4b. A NOTE FROM THE SENDER they have not read — the press opens the
         drawer, and opening it is what clears the row. */
  const notes = portalNotesUnread();
  if (notes.length) push('note', 'gray', i18tn('pa_note', notes.length,
    { n:notes.length, who:(PORTAL_OPTS.payload && PORTAL_OPTS.payload.org) || i18t('pt_the_sender') }),
    () => portalOpenNotes({}));
  /* 5. YOU CAN TELL THEM YOU ARE READY TO SIGN — only where this page actually
        offers the act, read off the button's own gate rather than recomputed. A
        second copy of negoAlignment here would be free to disagree with the
        button an inch below it.
        THE ROW SAYS WHAT ITS PRESS DOES (Young said yes, 27 Sep 2026). It read
        "They are waiting for you to sign", which is not true — nobody asked
        them to sign, and the press does not sign: it presses their own Ready to
        sign button, which tells us they are ready. So the row is that button's
        OWN sentence, the words on its hover, asked by key: one act, one
        sentence, and the two cannot drift. pa_ready_to_sign is INERT in both
        books. */
  const ready = document.getElementById('pt-nego-ready');
  /* NOTHING NEGOTIATED, NOTHING OWED (P-44's logged fault, fixed in its review, 22 Nov 2026): on a first share with no
     change on the paper the page said "For you: tell them you are ready to sign" with nothing open and no History — the
     row now waits for a negotiated paper (a change on it, none open) */
  const negotiated = changes.some(x => x && x.status !== 'superseded' && !x.withdrawn);
  if (ready && !ready.disabled && negotiated && !waiting.length && !held && portalMySigns(PORTAL_OPTS.payload))
    push('sign', 'green', i18t('po_ready_tell_title'), () => ready.click());
  /* 6. WHEN THE LINK DIES. A fact, stated once, and only when it is close —
        no door, because there is nothing on this page that changes it. */
  const exp = PORTAL_OPTS.share && PORTAL_OPTS.share.expiresAt;
  if (exp){
    const days = Math.ceil((Date.parse(exp) - Date.now()) / 86400000);
    if (isFinite(days) && days <= PT_EXPIRY_SOON)
      push('expiry', days <= 2 ? 'ruby' : 'gray',
        days <= 0 ? i18t('pa_expired') : i18tn('pa_expires', days, { n:days, when:portalDayWords(exp) }),
        /* the new look's row asks them (P-44 review, as drawn: "Ask"): their notes, where they write to us */
        portalOutOn() && PORTAL_OPTS.token ? () => portalOpenNotes({}) : null);
  }
  return out;
}
/* A ROW IS A DOOR, and a door that leaves the panel covering the thing it
   pointed at is not one — so every `go` runs with the panel already shut. */
function portalGoToChange(id){
  const card = document.querySelector(`[data-nego-card="${(window.CSS && CSS.escape) ? CSS.escape(String(id)) : String(id)}"]`);
  if (!card) return;
  card.scrollIntoView({ block:'center', behavior:'smooth' });
  try { card.focus({ preventScroll:true }); } catch (_) { globalThis.hatiQuiet?.('views/portal:portalGoToChange', _);}
}
/* The page's ONE postbox, pressed by proxy — never a second transport. Same
   discipline as the card's own Send. */
function portalPressSend(){
  const btn = document.querySelector('#pt-nego-foot [data-pt-send], #nego-send-decisions');
  if (btn && !btn.disabled) btn.click();
}
/* ---- THE BELL, IN THEIR HEADER ROW ----
   Beside Negotiation history and Compare wording, wearing the same treatment.
   IT COUNTS AND IT HIDES AT ZERO. The owner's old dot was hard-coded markup —
   always on, counting nothing — and an always-on badge is one people learn to
   ignore, which is exactly what had happened to it. */
function portalBellHtml(){
  return `<button id="pt-bell" class="ui-btn pt-verb pw-id-verb pt-bell" type="button"
    aria-haspopup="dialog" aria-expanded="false" aria-controls="pt-alerts"
    title="${esc(i18t('pa_bell_title'))}" aria-label="${esc(i18t('pa_bell_title'))}"
    ><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><use href="#i-bell"/></svg><span id="pt-bell-dot" class="pt-bell-dot" hidden>0</span></button>`;
}
/* ---- AND THE PANEL, FROM THE RIGHT ----
   The owner's shape: a title saying ALERTS, a dimmed backdrop, and three ways
   out — the ✕, the backdrop and Escape. Rendered once into the page (not into
   the workbench mount, which the embed rebuilds on every change). */
/* THE PANEL'S TWO FACES, AS DRAWN (P-44 review, 22 Nov 2026): Alerts and Notes as two tabs with their counts at the
   head of ONE right panel — the two asides stand in one place and the tab press swaps them (portalPanelTab); the x
   shuts it. Their counts follow portalPaintAlerts. */
function portalPanelTabsHtml(on){
  const tab=(k,w)=>`<button type="button" class="pt-ptab${k===on?' is-on':''}" data-pt-ptab="${k}" aria-pressed="${k===on}">${esc(w)} <span class="pt-ptab-n" data-pt-ptab-n="${k}"></span></button>`;
  return `<span class="pt-ptabs" role="group">${tab('alerts',i18t('pa_tab_alerts'))}${PORTAL_OPTS&&PORTAL_OPTS.token?tab('notes',i18t('po_notes')):''}</span>`;
}
function portalPanelTab(k){
  if(k==='notes'){ portalAlertsClose(); const n=document.getElementById('pt-notes'); if(!n||!n.classList.contains('open')) portalOpenNotes({}); return; }
  portalNotesClose(); portalAlertsOpen(true);
}
function portalAlertsShellHtml(){
  const out=portalOutOn();
  return `<div id="pt-alerts-scrim" class="pt-alerts-scrim" hidden></div>
  <aside id="pt-alerts" class="pt-alerts${out?' is-out':''}" role="dialog" aria-modal="false"
    aria-label="${esc(i18t('pa_title'))}" aria-hidden="true">
    <header class="pt-alerts-head">
      ${out?portalPanelTabsHtml('alerts'):`<span class="pt-alerts-title">${esc(i18t('pa_title'))}</span>`}
      <button id="pt-alerts-close" class="pt-alerts-x" type="button"
        title="${esc(i18t('pa_close'))}" aria-label="${esc(i18t('pa_close'))}">${icon('x','w-3.5 h-3.5')}</button>
    </header>
    <div id="pt-alerts-body" class="pt-alerts-body"></div>
  </aside>`;
}
let PT_ALERT_ROWS = [];
/* ---- AND THE PAGE'S OWN NOTICES COME IN HERE ----
   The workbench folds its notices behind a floating amber bell. On THIS page
   that bell stood down when the header got one (two bells about one contract
   is worse than none), so the notices it used to fold are printed at the top
   of this panel instead — the header bell is the one door, and nothing it
   replaced may become unreachable. rlSeatAlertsHtml is the ONE population, so
   a notice added to the workbench's stack arrives here too rather than
   existing on one seat only.

   NOTHING INTERNAL COMES WITH THEM: on this seat rlOneNoticeHtml's two
   sources — the review banner and the desk band — both refuse before they
   draw a word, so what reaches this panel is the readiness signal and
   whatever else is explicitly meant for the counterparty. */
function portalSeatNoticesHtml(c){
  if (!window.rlSeatAlertsHtml) return '';
  try { return rlSeatAlertsHtml(c, { side:'counterparty', readonly:portalReadOnly() }) || ''; }
  catch (_) { globalThis.hatiQuiet?.('views/portal:portalSeatNoticesHtml', _); return ''; }
}
function portalAlertsBodyHtml(rows, notices){
  const n = String(notices || '');
  const wrap = n ? `<div class="pt-alerts-notices">${n}</div>` : '';
  if (!rows.length) return wrap + `<div class="pt-alerts-empty">
    <div class="pt-alerts-tick">&#10003;</div>
    <div class="pt-alerts-none">${esc(i18t('pa_nothing'))}</div>
    <div class="pt-alerts-sub">${esc(i18t('pa_nothing_sub'))}</div>
  </div>`;
  return wrap + `<div class="pt-alerts-scope">${esc(i18t('pa_scope'))}</div>`
    + rows.map((a, i) => a.go
      ? `<button class="pt-alert" data-pt-alert="${i}" data-pt-kind="${esc(a.kind)}" type="button">
          <span class="pt-alert-dot" style="background:${PT_ALERT_TONE[a.tone] || PT_ALERT_TONE.gray}"></span>
          <span class="pt-alert-t">${esc(a.text)}</span></button>`
      /* A FACT IS NOT A DOOR. The expiry date and the read-only reasons have
         nowhere to send anybody, so they are not drawn as pressable. */
      : `<div class="pt-alert pt-alert-flat" data-pt-kind="${esc(a.kind)}">
          <span class="pt-alert-dot" style="background:${PT_ALERT_TONE[a.tone] || PT_ALERT_TONE.gray}"></span>
          <span class="pt-alert-t">${esc(a.text)}</span></div>`).join('');
}
/* ---- THE ALERTS, AS DRAWN (P-44 review, 22 Nov 2026; their page's new look) ----
   Chips All · Your move · News (a choice with no rows is not listed), one bar of the two, then a row an alert: its dot,
   what it says in ink, where it stands under it (the contract and round; the clause and its words for an answer owed),
   the time at the right and the row's OWN button (Answer · Send · Tell them · Compare · Read · Ask). The same rows the
   bell counts (portalAlerts) and the same doors (a.go): nothing here is new work, and nothing internal is in them. */
let _ptAlK='all';
const PT_AL_MOVE=['answer','held','sign','changed'];
const PT_AL_ACT={ closed:'po_for_you_go', answer:'pa_act_answer', held:'pa_act_send', sign:'pa_act_tell', changed:'pa_act_compare', reply:'pa_act_read', note:'pa_act_read', expiry:'pa_act_ask' };
function portalOutAlertsHtml(rows, notices, c){
  const n=String(notices||'');
  const wrap=n?`<div class="pt-alerts-notices">${n}</div>`:'';
  const live=rows.filter(r=>r&&r.kind!=='closed');
  if(!rows.length) return wrap+`<div class="pt-alerts-empty"><div class="pt-alerts-none">${esc(i18t('pa_nothing'))}</div><div class="pt-alerts-sub">${esc(i18t('pa_nothing_sub'))}</div></div>`;
  const isMove=r=>PT_AL_MOVE.includes(r.kind);
  const move=live.filter(isMove).length, news=rows.length-move;
  if(_ptAlK==='move'&&!move) _ptAlK='all'; if(_ptAlK==='news'&&!news) _ptAlK='all';
  const chip=(k,w,cnt,dot)=>`<button type="button" class="pt-al-chip${_ptAlK===k?' is-on':''}" data-pt-al-k="${k}" aria-pressed="${_ptAlK===k}">${dot?'<i aria-hidden="true"></i>':''}${esc(w)} <span>${cnt}</span></button>`;
  const chips=`<div class="pt-al-chips">${chip('all',i18t('ctf_tab_all'),rows.length)}${move?chip('move',i18t('pa_k_move'),move,true):''}${news?chip('news',i18t('pa_k_news'),news):''}</div>`;
  const bar=`<div class="pt-al-bar" aria-hidden="true">${move?`<i class="is-move" style="flex:${move}"></i>`:''}${news?`<i class="is-news" style="flex:${news}"></i>`:''}</div>`;
  const org=(PORTAL_OPTS.payload&&PORTAL_OPTS.payload.org)||i18t('pt_the_sender');
  const round=(window.negoRound&&c)?negoRound(c):1;
  const waiting=(c&&Array.isArray(c.changes)?c.changes:[]).filter(x=>x&&x.authorSide==='owner'&&x.status==='pending'&&!x.withdrawn&&!PORTAL_NEGO_DECISIONS[x.id]);
  const subOf=r=>{
    if(r.kind==='answer'&&waiting[0]){ const ch=waiting[0]; const F=portalWasNowText(ch);
      return [esc(i18t('pa_sub_round',{ name:(c&&c.name)||'', n:round })), esc(portalOutClause(ch).replace(/^(§ \S+).*$/,'$1'))+(F?` \u00b7 \u201c${esc(F)}\u201d`:'')]; }
    if(r.kind==='reply'||r.kind==='note') return [esc(i18t('pa_sub_from',{ org }))];
    if(r.kind==='expiry') return [esc(i18t('pa_sub_expiry',{ org }))];
    return [];
  };
  const shown=rows.map((r,i)=>({ r,i })).filter(({ r })=>_ptAlK==='all'||(_ptAlK==='move'?isMove(r):!isMove(r)));
  return wrap+chips+bar+shown.map(({ r,i })=>{
    const act=PT_ALERT_ROWS[i]&&PT_ALERT_ROWS[i].go&&PT_AL_ACT[r.kind]?`<button type="button" class="pt-al-act" data-pt-alert="${i}" data-pt-kind="${esc(r.kind)}">${esc(i18t(PT_AL_ACT[r.kind]))}</button>`:'';
    const when=r.kind==='expiry'&&PORTAL_OPTS.share&&PORTAL_OPTS.share.expiresAt?portalShortDay(PORTAL_OPTS.share.expiresAt):r.kind==='answer'?i18t('pa_today'):'';
    return `<div class="pt-al-row" data-pt-kind="${esc(r.kind)}"><span class="pt-al-dot is-${isMove(r)?'move':'news'}" aria-hidden="true"></span>
      <div class="pt-al-main"><b>${esc(r.text)}</b>${subOf(r).map(x=>`<small>${x}</small>`).join('')}</div>
      <div class="pt-al-side">${when?`<span class="pt-al-when">${esc(when)}</span>`:''}${act}</div></div>`; }).join('');
}
function portalShortDay(iso){
  const t=Date.parse(iso); if(!isFinite(t)) return '';
  try{ return new Date(t).toLocaleDateString(langLocale(),{ day:'numeric', month:'short' }); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalShortDay', _); return String(iso).slice(0,10); }
}
/* a change's struck and new words, a word or two either side: "within 30 days" -> "within 45 days" (the change's own
   marks; nothing is read that the card does not already show) */
function portalWasNow(ch){
  if(!ch) return null;
  let ops=Array.isArray(ch.ops)&&ch.ops.length?ch.ops:null;
  if(!ops&&window.redlineOps&&(ch.oldText!=null||ch.newText!=null)){ try{ ops=redlineOps(String(ch.oldText||''),String(ch.newText||'')); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalWasNow', _); ops=null; } }
  if(!ops) return null;
  const L=ops.filter(o=>o&&o.text); const first=L.findIndex(o=>o.op!=='keep'); if(first<0) return null;
  let last=first; for(let i=L.length-1;i>=0;i--){ if(L[i].op!=='keep'){ last=i; break; } }
  const before=first>0?String(L[first-1].text).split(/(\s+)/).filter(Boolean).slice(-2).join(''):'';
  const after=last<L.length-1?String(L[last+1].text).split(/(\s+)/).filter(Boolean).slice(0,2).join(''):'';
  const mid=L.slice(first,last+1);
  const was=(before+mid.filter(o=>o.op!=='ins').map(o=>o.text).join('')+after).replace(/\s+/g,' ').trim();
  const now=(before+mid.filter(o=>o.op!=='del').map(o=>o.text).join('')+after).replace(/\s+/g,' ').trim();
  const cut=t=>t.length>90?t.slice(0,88).replace(/\s+\S*$/,'')+'\u2026':t;
  return { was:cut(was), now:cut(now) };
}
function portalWasNowText(ch){ const W=portalWasNow(ch); return W?`${W.was} \u2192 ${W.now}`:''; }
function portalWasNowHtml(ch){ const W=portalWasNow(ch); return W?`<span class="pol-wn"><del>${esc(W.was)}</del> \u2192 <ins>${esc(W.now)}</ins></span>`:''; }
/* The keyboard's way out, held between the open and the close. */
let PT_ALERTS_TRAP=null;
function portalAlertsOpen(on){
  const panel=document.getElementById('pt-alerts');
  const scrim=document.getElementById('pt-alerts-scrim');
  const bell=document.getElementById('pt-bell');
  if(!panel) return;
  panel.classList.toggle('open', !!on);
  panel.setAttribute('aria-hidden', on?'false':'true');
  if(scrim) scrim.hidden=!on || portalOutOn();
  if(bell) bell.setAttribute('aria-expanded', on?'true':'false');
  /* ---- AND THE KEYBOARD STAYS INSIDE IT ---- (25 Aug 2026)
     Every row here is a door, exactly as on the owner's own panel, and Tab
     used to walk out of it into the contract behind. ONE PLACE, because this
     function is the single answer to "is the panel showing" — the bell, the
     ✕, the scrim and Escape all arrive here. Read through window: this is a
     module, and a bare cross-module read throws rather than falling through,
     which on the counterparty's page would take the whole panel down. */
  if(on && !PT_ALERTS_TRAP && typeof window.trapFocus==='function')
    PT_ALERTS_TRAP=window.trapFocus(panel);
  else if(!on && PT_ALERTS_TRAP){ try{ PT_ALERTS_TRAP(); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalAlertsOpen', _);} PT_ALERTS_TRAP=null; }
}
const portalAlertsClose = () => portalAlertsOpen(false);
/* Repainted rather than re-rendered, so the count and the rows follow the page
   without the panel closing under a reader who has it open. */
function portalPaintAlerts(c, p){
  const bell=document.getElementById('pt-bell');
  if(!bell) return;
  let rows=[]; try{ rows=portalAlerts(c,p)||[]; }catch(_){ globalThis.hatiQuiet?.('views/portal:portalPaintAlerts', _); rows=[]; }
  PT_ALERT_ROWS=rows;
  const notices=portalSeatNoticesHtml(c);
  const dot=document.getElementById('pt-bell-dot');
  /* THE COUNT COUNTS, AND IT HIDES AT ZERO. A read-only page's single sentence
     is not a count — there is nothing waiting on anybody — so it does not
     wear a number. */
  const n=rows.filter(r=>r.kind!=='closed').length;
  if(dot){ dot.textContent=n>9?'9+':String(n); dot.hidden=!n; }
  const nn=document.getElementById('pt-notes-n'), un=portalNotesUnread().length;
  if(nn){ nn.textContent=un>9?'9+':String(un); nn.hidden=!un; }
  /* AND THE BELL ITSELF STANDS DOWN WHEN THERE IS NOTHING AT ALL, which is
     what stops it being furniture on a finished contract. */
  /* A NOTICE IS NOT A COUNT, but it is still something to read — so it keeps
     the bell on screen without putting a number on it. Hiding the bell with a
     notice behind it would make that notice unreachable, which is the one
     thing the floating bell standing down must not cost. */
  bell.hidden=portalOutOn() ? false : (!rows.length && !notices);
  const body=document.getElementById('pt-alerts-body');
  if(body) body.innerHTML=portalOutOn() ? portalOutAlertsHtml(rows, notices, c) : portalAlertsBodyHtml(rows, notices);
  document.querySelectorAll('[data-pt-ptab-n="alerts"]').forEach(x=>{ x.textContent=n?String(n):''; });
  document.querySelectorAll('[data-pt-ptab-n="notes"]').forEach(x=>{ x.textContent=un?String(un):''; });
  /* "Waiting on you", and whose turn it is beside the title, are these same
     rows: they move when the bell moves. */
  const turn=document.getElementById('pt-turn');
  if(turn) turn.innerHTML=portalTurnHtml();
  if(document.getElementById('pt-where-pane')){ _ptCtx={ c, p };
    if(_ptTab==='where') portalPaintWhere(); else if(_ptTab==='signing') portalPaintSignPane(); }
}
function wirePortalAlerts(c, p){
  portalPaintAlerts(c, p);
  const root=document.getElementById('share-root');
  if(!root || root._ptAlertsWired) return;
  root._ptAlertsWired=true;
  /* ONE DELEGATED LISTENER on the page root: the header and the panel body are
     both repainted by paths that run after this, and an element-bound handler
     is dropped by the first of them. */
  document.addEventListener('click', ev => {
    const t=ev.target;
    if(!t || !t.closest) return;
    if(t.closest('#pt-bell')){ ev.preventDefault();
      /* the new look's one panel: the bell pressed again shuts whichever face is up (press it again and it closes) */
      const nOpen=document.getElementById('pt-notes'); if(portalOutOn() && nOpen && nOpen.classList.contains('open')){ portalNotesClose(); return; }
      portalAlertsOpen(document.getElementById('pt-alerts')
        && !document.getElementById('pt-alerts').classList.contains('open'));
      return; }
    if(t.closest('#pt-alerts-close') || t.closest('#pt-alerts-scrim')){ portalAlertsClose(); return; }
    /* A PRESS OUTSIDE SHUTS IT (the new look draws the panel with no dimmed backdrop, so the backdrop's press is any
       press beside the panel; P-44 review follow-up, 22 Nov 2026) */
    { const al=document.getElementById('pt-alerts');
      if(portalOutOn() && al && al.classList.contains('open') && !t.closest('#pt-alerts') && !t.closest('#pt-notes')
        && !t.closest('[data-pt-ptab]') && !t.closest('[data-top-overlay]') && !t.closest('#modal-root')){ portalAlertsClose(); return; } }
    const ptab=t.closest('[data-pt-ptab]');
    if(ptab){ ev.preventDefault(); portalPanelTab(ptab.getAttribute('data-pt-ptab')); return; }
    const pak=t.closest('[data-pt-al-k]');
    if(pak){ ev.preventDefault(); _ptAlK=pak.getAttribute('data-pt-al-k')||'all'; if(_ptCtx) portalPaintAlerts(_ptCtx.c,_ptCtx.p); return; }
    const row=t.closest('[data-pt-alert]');
    if(row){
      const a=PT_ALERT_ROWS[Number(row.getAttribute('data-pt-alert'))];
      /* THE PANEL CLOSES BEHIND THE DOOR, before the door is opened, so
         nothing lands under a panel that is still covering it. */
      portalAlertsClose();
      if(a && typeof a.go==='function') a.go();
    }
  });
  document.addEventListener('keydown', ev => {
    if(ev.key==='Escape' && !document.querySelector('[data-top-overlay]')) portalAlertsClose();
  });
}
function portalAlertsStyle(){
  if(document.getElementById('pt-alerts-style')) return;
  const el=document.createElement('style'); el.id='pt-alerts-style';
  el.textContent=`
    .pt-bell{position:relative;}
    .pt-notes-n{display:inline-block;min-width:16px;height:16px;margin-left:5px;padding:0 var(--s-1);border-radius:var(--radius);
      background:var(--st-amber-fg);color:var(--color-surface);font-family:var(--font-mono);font-size:var(--t-label);
      font-weight:var(--w-title);line-height:16px;text-align:center;}
    .pt-notes-n[hidden]{display:none;}
    .pt-bell-dot{position:absolute;top:-5px;right:-5px;min-width:16px;height:16px;padding:0 var(--s-1);
      border-radius:var(--radius);background:var(--color-text);color:var(--color-surface);
      font-family:var(--font-mono);font-size:var(--t-label);font-weight:var(--w-title);line-height:16px;text-align:center;}
    .pt-alerts-scrim{position:fixed;inset:0;background:rgba(0,0,0,.38);z-index:70;}
    .pt-alerts{position:fixed;top:0;right:0;bottom:0;width:min(360px,88vw);z-index:71;
      background:var(--color-surface);border-left:1px solid var(--color-divider);
      box-shadow:-14px 0 40px rgba(0,0,0,.18);display:flex;flex-direction:column;
      transform:translateX(102%);transition:transform var(--dur-3) ease,visibility 0s linear var(--dur-3);
      visibility:hidden;}
    .pt-alerts.open{transform:none;visibility:visible;transition:transform var(--dur-3) ease;}
    .pt-alerts-head{flex:none;display:flex;align-items:center;gap:var(--s-2);
      padding:var(--s-3) 14px;border-bottom:1px solid var(--color-divider);}
    .pt-alerts-title{flex:1;font-size:var(--t-label);font-weight:var(--w-title);letter-spacing:.12em;
      color:var(--color-neutral-600);}
    .pt-alerts-x{border:0;background:none;font:inherit;line-height:1;cursor:pointer;display:inline-grid;place-items:center;
      width:var(--ctl-h);height:var(--ctl-h);border-radius:var(--radius);color:var(--color-neutral-600);padding:0;}
    .pt-alerts-x:hover{background:var(--surface-2);color:var(--color-text);}
    .pt-alerts-body{flex:1;min-height:0;overflow-y:auto;padding:10px var(--s-3);}
    .pt-notes-body{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;padding:0;}
    /* OUR DRAWER'S WIDTH (Young, 3 Oct 2026: "the notes panel in counterparty
       should resemble the owner side"): the notes face tops at 460, as ours
       does (RL_RIGHT_W0); the alerts aside keeps its 360. */
    .pt-alerts.pt-notes{width:min(460px,92vw);}
    .pt-notes-body .rl-np{display:flex;flex-direction:column;min-height:0;flex:1;}
    /* The workbench's own notice cards, printed here instead of folded behind
       a second bell. They are built for a floating stack about 320px wide, so
       they need nothing but room to be a block. */
    .pt-alerts-notices{display:grid;gap:var(--s-2);margin-bottom:10px;}
    .pt-alerts-notices>*{max-width:100%;position:static;}
    .pt-alerts-scope{font-size:var(--t-micro);
      color:var(--color-quiet);margin-bottom:var(--s-2);}
    .pt-alert{display:flex;gap:9px;width:100%;padding:9px 2px;border:0;
      border-bottom:1px solid color-mix(in srgb,var(--color-text) 7%,transparent);
      background:none;font:inherit;text-align:left;color:inherit;cursor:pointer;align-items:flex-start;}
    .pt-alert-flat{cursor:default;}
    .pt-alert:not(.pt-alert-flat):hover{background:color-mix(in srgb,var(--color-text) 5%,transparent);}
    .pt-alert-dot{width:8px;height:8px;border-radius:50%;flex:none;margin-top:5px;}
    .pt-alert-t{flex:1;min-width:0;font-size:var(--t-meta);line-height:1.45;font-weight:var(--w-strong);}
    .pt-alerts-empty{padding:26px 6px;text-align:center;}
    .pt-alerts-tick{width:38px;height:38px;margin:0 auto 10px;display:grid;place-items:center;
      border-radius:50%;background:var(--st-green-bg);color:var(--st-green-fg);}
    .pt-alerts-none{font-size:var(--t-body);font-weight:var(--w-strong);color:var(--color-text);}
    .pt-alerts-sub{font-size:var(--t-meta);color:var(--color-neutral-600);margin-top:var(--s-1);line-height:1.5;}
    /* ---- NO BELL ON THE PHONE, AND THAT IS DELIBERATE ----
       Below 768px this page draws its notices in flow and the header has no
       room for another control. The phone keeps what it has. */
    @media screen and (max-width:767px){ .pt-bell{display:none;} .pt-alerts,.pt-alerts-scrim{display:none;} }
  `;
  document.head.appendChild(el);
}
function portalWorkbenchStyle(){
  if(document.getElementById('pw-style')) return;
  const el=document.createElement('style'); el.id='pw-style';
  el.textContent=`
    /* THE WHOLE WINDOW, MEASURED FROM THE WINDOW. --view-h is the app
       shell's content-scroll height, measured for the owner's chrome — on
       this standalone page it can resolve to a fraction of the screen, which
       cut the portal off two-thirds down and left a dead white band under
       it. The counterparty is the customer; their page fills their screen. */
    .pw-page{height:100vh;height:100dvh;box-sizing:border-box;display:flex;flex-direction:column;
      gap:9px;padding:9px var(--s-4) var(--s-3);background:var(--color-bg);min-height:0;overflow:hidden;}
    html,body{background:var(--color-bg);}
    /* ---- IT WRAPS AT EVERY WIDTH, NOT ONLY ON A PHONE (15 Aug 2026) ----
       This row wrapped below 1024 and nowhere else, which was true while it
       held a title, two reading verbs, a bell and a stepper. The reading switch
       and the More menu added about 320px to it, and at 1180 the deal verbs ran
       off the right-hand edge of the window — MEASURED, not guessed.
       Raising the breakpoint would have been a number to re-guess the next time
       something joins this row. Wrapping on content is the answer that needs no
       number: the row takes one line while one line is enough and takes a second
       when it is not. Below 1024 the verbs still claim a whole row of their own
       (see the media query) — that is a different rule, about a phone, and it
       stays. row-gap so a wrapped line is not welded to the one above it. */
    .pw-id{display:flex;align-items:center;gap:11px;row-gap:9px;flex-wrap:wrap;
      flex:none;background:var(--color-surface);
      border:1px solid var(--color-divider);border-radius:var(--radius);padding:9px 14px;box-shadow:var(--shadow-sm);}
    /* The title is what gives way first: it is the one thing in the row that can
       shorten without losing a control, and it already ellipsises. */
    .pw-id-main{flex:1 1 220px;}
    /* CHAMBERS (21 Oct 2026): the mark is the word HaTi in the title serif, no tile — as our own bar draws it */
    .pw-id-badge{height:30px;flex:none;padding:0 2px;background:transparent;color:var(--color-text);display:inline-flex;align-items:center;
      font-family:var(--font-title);font-weight:600;font-size:18px;letter-spacing:0;}
    .pw-id-main{min-width:0;line-height:1.3;}
    .pw-id-main h1{margin:0;font-family:var(--font-title);font-weight:var(--w-title-serif);font-size:16px;
      white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;}
    /* THE TITLE AND ITS STATE ON ONE LINE, the room head's own pair (Mirror,
       28 Sep 2026): the name gives way first, the state word never does. */
    .pw-id-titlerow{display:flex;align-items:baseline;gap:10px;min-width:0;}
    .pw-id-stat{flex:none;font-size:var(--t-meta);font-weight:var(--w-strong);white-space:nowrap;}
    /* The control row's gap between how you READ and the reading verbs. */
    .pw-id-sp{flex:1 1 0;min-width:0;}
    .pw-id-sub{display:block;font-size:var(--t-label);color:var(--color-neutral-600);font-family:var(--font-mono);
      white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
    /* THE DEAL VERBS SIT WHERE THE NAME BOX USED TO (owner-asked, 12 Aug 2026).
       The strip that carried them across the page is gone and its slot moved in
       here — same id, same builder, same wiring funnel, so every refill site
       and portalSetBusy reach it exactly as before. margin-left:auto pushes the
       group to the right-hand end, which is the corner the reader's eye already
       goes to for an act on this page. */
    .pw-id .pw-foot{margin-left:auto;}
    /* ---- THE SECOND LINE: READING ON THE LEFT, ACTS ON THE RIGHT ----
       flex-basis:100% is what makes it a LINE rather than more items in the
       wrapping run above — the pair used to arrive there only when the row
       happened to overflow, which depended on the length of the contract's
       name. See the note at the markup. */
    .pw-id-row2{flex:0 0 100%;display:flex;align-items:center;gap:10px;
      flex-wrap:wrap;row-gap:9px;min-width:0;}
    /* ---- THE OVERFLOW MENU, AND THE ROW IT HAS TO LIVE IN ----
       position:relative on the wrapper, not on .pw-id: the menu is absolutely
       placed and .pw-id is a wrapping flex row, so hanging it off the row would
       put it at the row's corner rather than under its own button once the row
       wrapped. Right-aligned because this control sits at the right-hand end of
       the reading group and a left-aligned panel would run off the edge. */
    .pw-more-wrap{position:relative;flex:none;}
    .pw-more-wrap .room-menu{right:0;left:auto;top:calc(100% + 6px);}
    .pw-more-caret{display:inline-flex;transition:transform var(--dur-1) ease;}
    #pt-more[aria-expanded="true"] .pw-more-caret{transform:rotate(180deg);}
    /* The reading switch is the owner's own control, drawn by the shared
       builder, so it needs no colours here — only the room to sit in a row
       that was built before it existed. */
    .pw-id .rl-readwrap{flex:none;}
    /* ---- FOCUS MODE ON THIS PAGE ----
       The owner's rl-focused stands down the app shell, which this page does
       not have; what has to go here is this page's own header and its notice
       stack. Kept as its own class for exactly that reason — see rlSetFocus.
       The wall line is NOT hidden: it is the sentence promising that decisions
       stay on this page until Send, and a reading posture must not take a
       promise off the screen. */
    body.pw-focused .pw-id{display:none;}
    body.pw-focused .pw-notes{display:none;}
    body.pw-focused .pw-page{padding-top:6px;}
    /* THE WAY OUT. The negotiation page shows its own copy through
       .redline-page.rl-focus; this page is not that page, so it shows the same
       button through its own posture class. The LOOK is not repeated here —
       the .rl-focus-exit rule in the negotiation stylesheet is unscoped for
       position, colour and type, so one dress serves both. Hidden by default,
       because the button lives in the DOM the whole time. */
    .rl-focus-exit{display:none;}
    body.pw-focused .rl-focus-exit{display:inline-flex;}
    /* EDITING ON THIS PAGE (Young, 28 Sep 2026): Edit hands the contract's area
       to the clause editor and keeps the Redlines column beside it; the head
       and notices step aside as focus does, and the column leaves room at its
       foot for the editor's Discard / Save, pinned under it. */
    body.pw-editing .pw-id{display:none;}
    body.pw-editing .pw-notes{display:none;}
    body.pw-editing #pt-nego #rl-side{padding-bottom:var(--pw-edit-foot,0px);box-sizing:border-box;}
    /* The two reading verbs — see portalReadingBtnsHtml for why they stopped
       being ui-btn-secondary. The tint is mixed against whatever surface is
       under it, so the pair reads the same in either theme. */
    .pw-id-read{display:inline-flex;align-items:center;gap:7px;flex:none;}
    /* Size only. The COLOUR lives in portalVerbStyle (.pt-verb) because these
       same two buttons also render on the signing screen, and a treatment kept
       in one screen's stylesheet is a treatment the other screen misses. */
    /* Two classes here too, and for the same reason: .ui-btn sets its own
       font-size and padding, so a single-class rule loses the tie wherever
       this sheet happens to land. */
    .ui-btn.pw-id-verb{flex:none;font-size:var(--t-body);padding:0 var(--pad-ctl-x);min-height:var(--ctl-h);}
    /* Verbs on the left of it, reading controls on the right. Without this the
       row is one undifferentiated run of pills. */
    .pw-id-rule{width:1px;height:22px;flex:none;background:var(--color-divider);margin:0 1px;}
    /* The banners the old page carried in its main column — closed, revised,
       round, compare, message-from-sender. They carry facts the workbench does
       not render, so they are re-homed rather than dropped. */
    .pw-notes{flex:none;display:grid;gap:6px;}
    .pw-notes:empty{display:none;}
    /* The workbench takes everything that is left, and scrolls inside its own
       columns — which is the whole difference between this and the card. */
    .pw-mount{flex:1;min-height:0;display:flex;flex-direction:column;}
    .pw-mount>*{flex:1;min-height:0;}
    /* THE DEAL-LEVEL VERBS ARE A STRIP ON THE PAGE, AND IT IS VISIBLE. Send,
       Ready to sign and Decline live in #pt-nego-foot (portalNegoFootHtml) —
       acts about the WHOLE deal, so they belong to the page, not to a card.
       This bar shipped with [hidden] on it: correct on the day, because the
       workbench's change column still drew its own pulsing send beside the
       cards — and wrong the day the new design took that visible send away
       (the owner got Publish Round on their toolbar; this page has no
       toolbar). The counterparty's every deal verb was unreachable pixels
       while every test passed, pressing buttons no reader could see. The
       strip is styled here and NEVER hidden on this page; f180 pins it
       visible.
       It was a CARD AT THE FOOT of the page until 11 Aug 2026, when the
       owner asked for that card to go so the workbench could run to the
       bottom. The element and its id survive — every refill site, every
       test and portalSetBusy all reach it by id — it now sits under the
       header as a plain strip, no card chrome, and the workbench below it
       takes everything that is left. */
    .pw-foot{flex:none;display:flex;align-items:center;gap:10px;flex-wrap:wrap;
      padding:0 3px;}
    .pw-foot:empty{display:none;}
    @media (max-width:1024px){
      /* Below the three-column width the page is allowed to grow and scroll:
         a fixed-height flex layout on a phone is how a document becomes
         unreadable rather than merely cramped. Degrading deliberately, as the
         work order asks, instead of inheriting the desktop grid. */
      .pw-page{height:auto;overflow:visible;}
      .pw-mount{min-height:70vh;}
      /* The identity row now carries the two reading buttons, the stepper AND
         every deal verb — Send, Ready to sign, Decline, Share a read-only copy.
         On a desktop that fits on one line; on a phone it must be allowed to
         fall onto a second rather than squeeze the contract's name to nothing.
         The verbs keep their own row when they wrap, which is what stops Send
         landing beside the contract's title with no gap. */
      .pw-id{flex-wrap:wrap;}
      .pw-id .pw-foot{margin-left:0;flex-basis:100%;}
      /* A group separator means nothing once the groups have wrapped onto
         different lines. */
      .pw-id-rule{display:none;}
    }`;
  document.head.appendChild(el);
}

/* ============================================================================
   WHERE WE ARE — THEIR PAGE HAS TABS (Young picked "Where we are" off three
   options, 29 Sep 2026: "Note that this is where the customer will see their
   working progress")
   ----------------------------------------------------------------------------
   Three tabs on the control row: Where we are · Redlines · History. The
   Redlines tab is the page as it was; the other two are panes laid OVER the
   workbench, which stays mounted and laid out underneath (inert while
   covered) so a reader who looks at where things stand loses nothing they
   were holding, and the paper is never measured at zero width.

   NOTHING ON "WHERE WE ARE" IS A SECOND READING:
     · the journey's round and "resolved" are the wall line's own
       (negoRound, negoProgress);
     · "Waiting on you" is the BELL'S rows (portalAlerts, via PT_ALERT_ROWS),
       each the same door the bell presses, pressed from the Redlines tab;
     · "Lately" is the History tab's own model (negoTimeline), newest first.
   The PDF and Word copies stay in More: one door onto one act.

   WHERE THEY LAND: on this tab the first time a link is opened, and whenever
   something new has come FROM THE OTHER SIDE since the last visit (a change,
   a decision, a note); otherwise wherever they left it. Decided once per
   sitting — a repaint or a poll never moves a reader who is looking at
   something. Kept per link in this browser only (hati.ptPlace.<token>). */
const PT_TABS=['where','redlines','history','signing'];
const PT_PLACE_KEY=t=>`hati.ptPlace.${t}`;
let _ptTab='redlines';
let _ptTabFor=null;          // the token the tab was decided for, this sitting
let _ptCtx=null;             // { c, p } — the contract the page last painted
/* A day in words, in the reader's language ("12 Oct 2026") — never the ISO
   slice the link's end date used to print. */
function portalDayWords(iso){
  const t=Date.parse(iso);
  if(!isFinite(t)) return String(iso==null?'':iso).slice(0,10);
  try{ return new Date(t).toLocaleDateString(langLocale(),{ day:'numeric', month:'short', year:'numeric' }); }
  catch(_){ globalThis.hatiQuiet?.('views/portal:portalDayWords', _); return String(iso).slice(0,10); }
}
function portalTabsHtml(){
  const tab=(k,id,label,tip)=>`<button type="button" id="${id}" class="pw-tab" role="tab" data-pt-tab="${k}"
    aria-selected="${_ptTab===k?'true':'false'}"${tip?` title="${esc(tip)}"`:''}>${esc(label)}</button>`;
  /* The History tab wears the old button's id (#pt-hist) and the old rule: a
     contract with nothing proposed has no history to show, so no tab. */
  return `<span class="pw-tabs" role="tablist" aria-label="${esc(i18t('po_tabs_label'))}">${
    tab('where','pt-tab-where',i18t('po_tab_where'))}${
    tab('redlines','pt-tab-redlines',i18t('po_tab_redlines'))}${
    (portalHasHistory()||portalOutOn())?tab('history','pt-hist',i18t('po_tab_history'),i18t('po_every_change_oldest')):''}${
    tab('signing','pt-tab-signing',i18t('po_tab_signing'))}</span>`;
}
/* Notes, beside the bell (it was a row in More). Same id, same delegated
   handler (wirePortalNotes), same drawer. */
function portalNotesDoorHtml(){
  return `<button type="button" id="pt-notes-door" class="ui-btn pw-id-verb" title="${esc(i18t('po_notes_title'))}">${
    icon('msg','w-3.5 h-3.5')}${esc(i18t('po_notes'))}<span id="pt-notes-n" class="pt-notes-n" hidden>0</span></button>`;
}
/* ---- A NOTE FROM THE SENDER RINGS THEIR BELL (8 Oct 2026) ----
   Their notes from our side that this reader has not seen: our side's
   messages on the contract's own thread (a reply on a change is the bell's
   'reply' row already). Seen = the newest such note's server time when they
   last opened the drawer, kept in THIS browser for THIS link — they have no
   account, so the per-viewer store is the only one there is. Internal notes
   never reach this list: the server scopes the channel, and our own thread
   never travels. */
const PT_NOTES_SEEN = 'hati.ptNotesSeen.';
function portalNotesSeenAt(){
  try{ return (PORTAL_OPTS.token && localStorage.getItem(PT_NOTES_SEEN+PORTAL_OPTS.token)) || ''; }catch(_){ globalThis.hatiQuiet?.('views/portal:portalNotesSeenAt', _); return ''; }
}
function portalNotesUnread(){
  if(!PORTAL_OPTS.token) return [];
  const seen=portalNotesSeenAt();
  return (Array.isArray(PORTAL_OPTS.messages)?PORTAL_OPTS.messages:[]).filter(m=>m&&m.side==='owner'
    &&!/^change:/.test(String(m.topic||''))&&m.at&&(!seen||String(m.at)>seen));
}
function portalNotesMarkSeen(){
  const at=(Array.isArray(PORTAL_OPTS.messages)?PORTAL_OPTS.messages:[]).map(m=>String((m&&m.at)||'')).sort().pop();
  if(!at||!PORTAL_OPTS.token) return;
  try{ if(at>portalNotesSeenAt()) localStorage.setItem(PT_NOTES_SEEN+PORTAL_OPTS.token, at); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalNotesMarkSeen', _);}
}
/* Focus, beside the text size (it was a row in More). Pressed through the
   delegated listener in wirePortalMore. */
function portalFocusBtnHtml(){
  return `<button type="button" id="pt-focus" class="ui-btn pw-id-verb" data-rl-focus aria-pressed="false"
    title="${esc(i18t('ct_focus_mode'))} · ${esc(i18t('ct_esc_to_leave'))}">${icon('scan','w-3.5 h-3.5')}${esc(i18t('ct_focus_word'))}</button>`;
}
/* WHAT HAS COME FROM THE OTHER SIDE, as a fingerprint: their changes and the
   state each stands in, the round, and how many notes they have written. The
   reader's own acts never move it, so answering does not throw them back to
   Where we are on the next visit. */
function portalNewsSig(p){
  const src=(p&&p.contract)||{};
  const ch=(Array.isArray(src.changes)?src.changes:[]).filter(x=>x&&x.authorSide==='owner')
    .map(x=>`${x.id}:${x.status||''}`).sort().join(',');
  const rounds=(src.negotiation&&Array.isArray(src.negotiation.rounds))?src.negotiation.rounds.length:0;
  const notes=(PORTAL_OPTS.messages||[]).filter(m=>m&&m.side!=='counterparty').length;
  const sup=(PORTAL_OPTS.superseded&&PORTAL_OPTS.superseded.at)||'';
  return `${ch}|${rounds}|${notes}|${sup}`;
}
function portalPlaceRead(){
  const t=PORTAL_OPTS&&PORTAL_OPTS.token; if(!t) return null;
  try{ const v=JSON.parse(localStorage.getItem(PT_PLACE_KEY(t))||'null'); return v&&v.v===1?v:null; }
  catch(_){ globalThis.hatiQuiet?.('views/portal:portalPlaceRead', _); return null; }
}
function portalPlaceSave(){
  const t=PORTAL_OPTS&&PORTAL_OPTS.token; if(!t) return;
  try{ localStorage.setItem(PT_PLACE_KEY(t), JSON.stringify({ v:1, tab:_ptTab,
    sig:portalNewsSig(PORTAL_OPTS.payload), at:Date.now() })); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalPlaceSave', _);}
}
function portalLandingTab(p){
  const st=portalPlaceRead();
  /* THEY LAND ON THE CONTRACT (owner's pick, 1 Dec 2026, after the beta test: the first page showed only our change, and
     "Open the redlines" had to be guessed as "read the contract"). The first visit, and a visit with something new from
     us, open on Redlines — the paper with our changes marked; Where we are stays one tab away. A link that can only be
     read still opens on Where we are. */
  /* ON A PHONE they still land on Where we are: their Redlines at a phone's width draws the changes but not the paper
     (an open item for the owner, 1 Dec 2026), so the contract-first landing waits for that layout */
  let phone=false; try{ phone=!!(window.matchMedia && window.matchMedia('screen and (max-width:767px)').matches); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalLandingTab', _); phone=false; }
  const land=portalReadOnly()||phone?'where':(p&&p.purpose==='sign')?'signing':'redlines';
  if(!st) return land;
  if(st.sig!==portalNewsSig(p)) return land;
  return PT_TABS.includes(st.tab)?st.tab:'redlines';
}
function portalSetTab(k, o={}){
  if(!PT_TABS.includes(k)) k='redlines';
  if(k==='history' && !document.getElementById('pt-hist')) k='redlines';
  const page=document.getElementById('pw-page');
  _ptTab=k;
  if(!page) return;
  if(k!=='redlines' && window.rlFocusOn && rlFocusOn() && window.rlSetFocus) rlSetFocus(false);
  page.dataset.ptTab=k;
  page.querySelectorAll('.pw-tab[data-pt-tab]').forEach(b=>b.setAttribute('aria-selected', b.dataset.ptTab===k?'true':'false'));
  const nego=document.getElementById('pt-nego');
  if(nego) nego.inert = k!=='redlines';
  const where=document.getElementById('pt-where-pane'), hist=document.getElementById('pt-hist-pane'),
    sign=document.getElementById('pt-sign-pane');
  if(where){ where.hidden = k!=='where'; if(k==='where') portalPaintWhere(); }
  if(hist){ hist.hidden = k!=='history'; if(k==='history') portalPaintHistoryPane(); }
  if(sign){ sign.hidden = k!=='signing'; if(k==='signing') portalPaintSignPane(); }
  if(k==='redlines' && _polCtx && portalOutOn()) requestAnimationFrame(()=>portalOutPaintNotes(_polCtx.c, _polCtx.p));
  { const X=_polCtx||_ptCtx; if(X && portalOutOn()) portalOutPaintSide(X.c, X.p); }
  if(o.save!==false) portalPlaceSave();
}
function wirePortalTabs(c, p){
  _ptCtx={ c, p };
  const t=(PORTAL_OPTS&&PORTAL_OPTS.token)||'';
  /* Decided once per link per sitting; every later render keeps the reader's
     tab. */
  if(_ptTabFor!==t){ _ptTabFor=t; _ptTab=portalLandingTab(p); }
  portalSetTab(_ptTab);
  const root=document.getElementById('share-root');
  if(!root || root._ptTabsWired) return;
  root._ptTabsWired=true;
  document.addEventListener('click', ev => {
    const t=ev.target; if(!t||!t.closest) return;
    const tab=t.closest('.pw-tab[data-pt-tab]');
    if(tab){ ev.preventDefault(); portalSetTab(tab.dataset.ptTab); return; }
    const row=t.closest('[data-pt-where-row]');
    if(row){
      const r=PT_ALERT_ROWS[Number(row.dataset.ptWhereRow)];
      if(!r||!r.go) return;
      portalSetTab('redlines');
      /* The workbench has to be on screen before its door can scroll to it. */
      setTimeout(()=>{ try{ r.go(); }catch(_){ globalThis.hatiQuiet?.('views/portal:wirePortalTabs', _);} }, 0);
      return;
    }
    if(t.closest('[data-pt-where-history]') || t.closest('#pt-sign-pane #pt-nego-open')){ portalSetTab('history'); return; }
    if(t.closest('[data-pt-where-notes]')){ ev.preventDefault(); portalOpenNotes({}); return; }
    const copy=t.closest('[data-pt-copy]');
    if(copy && _ptCtx){ ev.preventDefault();
      if(copy.dataset.ptCopy==='word') portalExportWord(_ptCtx.c); else portalExportPdf(_ptCtx.c); }
  });
}
/* ---- WHOSE TURN IT IS: ONE READING (Young said yes to the label, 29 Sep
   2026) ---- Off the bell's rows: work owed by this reader ('answer', 'held',
   'sign') makes it theirs; a closed page has no turn (its state word says why);
   otherwise it is with the sender. Drawn beside the title and on Where we are. */
/* THE ROUND AND WHAT IS RESOLVED, one reading: the wall line printed it and
   the journey on Where we are prints it now. */
function portalNegoFacts(c){
  const prog=(window.negoProgress&&c)?negoProgress(c):{ done:0, total:0 };
  return `Round ${window.negoRound?negoRound(c):1} &middot; Resolved: ${prog.done} of ${prog.total}`;
}
function portalTurn(rows){
  const r=(rows||[]);
  if(portalExecuted() || r.some(x=>x&&x.kind==='closed')) return null;
  return r.some(x=>x&&(x.kind==='answer'||x.kind==='held'||x.kind==='sign')) ? 'you' : 'them';
}
function portalTurnHtml(){
  const t=portalTurn(PT_ALERT_ROWS);
  if(!t) return '';
  const org=(PORTAL_OPTS.payload&&PORTAL_OPTS.payload.org)||i18t('pt_the_sender');
  return `<span class="pw-turn is-${t}">${esc(t==='you'?i18t('po_turn_you'):i18t('po_turn_them',{ org }))}</span>`;
}
/* ---- WHERE WE ARE IS THE SHARED SHEET (Young picked "The shared sheet" by
   name, 4 Oct 2026: "looks awful like two different pages patched into one")
   ----
   ONE page: the very sheet every party reads (standsHtml, the same reading
   our own tab and the public link draw), with ONE line inside its head that
   belongs to this reader — what waits on them, with the door to it, and who
   to talk to. What went: the second title, the "Waiting on you" card, the
   contact card, the second journey, Lately (it is the History tab's), the
   "What every party can see" rule, and the disclaimer. The bell still lists
   every row; this line names the first and counts the rest.
   A stage without js/dealstands.js draws the line alone rather than a hole. */
function portalWhereMineHtml(c, p, D){
  const org=(p&&p.org)||i18t('pt_the_sender');
  const rows=(PT_ALERT_ROWS||[]);
  const changes=(c&&Array.isArray(c.changes))?c.changes:[];
  const waiting=changes.filter(x=>x&&x.authorSide==='owner'&&x.status==='pending'&&!x.withdrawn&&!PORTAL_NEGO_DECISIONS[x.id]);
  const owed=rows.filter(r=>r&&(r.kind==='answer'||r.kind==='held'||r.kind==='sign'));
  const closed=rows.find(r=>r&&r.kind==='closed');
  const door=(r,word)=>r&&r.go?`<button type="button" class="ui-btn ui-btn-accent" data-pt-where-row="${rows.indexOf(r)}">${esc(word)}</button>`:'';
  let line='', act='', isOwed=false;
  if(closed){ line=esc(closed.text); act=door(closed, i18t('po_for_you_go')); }
  else if(waiting.length){
    const l=String(waiting[0].clauseLabel||''), clause=l&&window.clauseNameShown?(clauseNameShown(l)||l):l;
    const more=owed.length-1+Math.max(0,waiting.length-1);
    line=`<span class="ds-mine-k">${esc(i18t('po_for_you'))}</span> ${esc(i18t('po_for_you_answer_verb'))} <b>${esc(clause||i18t('ds_a_clause'))}</b>${
      more>0?' '+esc(i18tn('po_for_you_more',more,{ n:more })):''}`;
    act=door(rows.find(r=>r&&r.kind==='answer'), i18t('po_for_you_answer')); isOwed=true; }
  else if(owed.length){
    line=`<span class="ds-mine-k">${esc(i18t('po_for_you'))}</span> ${esc(owed[0].text)}${owed.length>1?' '+esc(i18tn('po_for_you_more',owed.length-1,{ n:owed.length-1 })):''}`;
    act=door(owed[0], i18t('po_for_you_go')); isOwed=true; }
  else {
    const ours=D&&(D.waiting||[]).find(w=>w.ours);
    line=esc(i18t('po_for_you_none'))+(ours&&ours.n?' '+esc(i18tn('po_for_you_them',ours.n,{ n:ours.n, who:ours.party })):''); }
  const who=(p&&p.sharedBy)||org;
  const contact=`${esc(i18t('po_your_contact',{ who }))}${PORTAL_OPTS.token?` (<button type="button" class="ui-link" data-pt-where-notes>${esc(i18t('po_write_notes'))}</button>)`:''}`;
  return `<div class="ds-mine${isOwed?' is-owed':''}"><span class="ds-mine-dot" aria-hidden="true"></span>
    <div class="ds-mine-t">${line} · ${contact}</div>${act}</div>`;
}
function portalWhereHtml(c, p){
  if(portalOutOn() && typeof dealStands==='function') return portalOutWhereHtml(c, p);
  if(typeof standsHtml!=='function'||typeof dealStands!=='function')
    return `<div class="pw-where">${portalWhereMineHtml(c, p, null)}</div>`;
  /* THE READER'S OWN PARTY on a multi-party contract (owner's D2, 8 Oct
     2026): the link's party id, which the server stamps off the link's row. */
  const seat=(p&&p.party&&p.party.id)||'';
  const D=dealStands(c, seat?{ seat }:undefined);
  const you=D&&(D.parties.find(x=>x.seat)||D.parties.find(x=>!x.ours)||{}).name||'';
  const started=portalSigningStarted(), executed=portalExecuted();
  const stepSub=(started&&!executed)?{ signed:i18t('po_step_signing_under_way') }:{};
  return `<div class="pw-where">${standsHtml(c,{ data:D, you, lately:false, stepSub, mine:portalWhereMineHtml(c, p, D) })}</div>`;
}
/* ---- WHERE THE DEAL STANDS, AS DRAWN (P-44 review, 22 Nov 2026; their page's new look) ----
   The serif title with "Seen by every party"; what waits on THIS reader as the one amber band with its black button
   (work owed and its act — the band rule's two tests; nothing owed, no band, one quiet line); the four stops with their
   days; Still open · Settled as chips over ONE table — What is open (the clause's § and name, the struck and new words)
   · Waiting on (a soft badge) · From (the party and the day). No figures row (not a "how are we doing" page) and no
   party chips (the panel names who is in it). Read off dealStands (the one reading every party sees) and the changes
   this link carries — never our review, our notes, money or a person we keep inside. */
let _polWhereK='open';
function portalOutShort(name){
  const n=String(name||'').trim();
  const cut=n.replace(/(\s+(corporate|corporation|company|co\.?|ltd\.?|limited|llc|inc\.?|plc|ab|gmbh|group|holdings))+\s*$/i,'').trim();
  return cut||n;
}
function portalOutStopsHtml(c, p, D){
  const src=(p&&p.contract)||{};
  const live=(Array.isArray(src.changes)?src.changes:(c.changes||[])).filter(x=>x&&x.status!=='superseded'&&!x.withdrawn);
  const open=live.filter(x=>x.status==='pending').length;
  const sent=PORTAL_OPTS&&PORTAL_OPTS.share&&PORTAL_OPTS.share.sentAt;
  const started=portalSigningStarted(), executed=portalExecuted();
  const at=executed?4:started?3:(D&&D.agreed)?2:1;
  const sub=k=>k==='shared'?(sent?i18t('pol_st_sent',{ when:portalShortDay(sent) }):'')
    :k==='negotiating'?(at===1?(open?i18tn('pol_st_round_open',open,{ n:open, r:(D&&D.round)||1 }):i18t('pol_st_round_none',{ r:(D&&D.round)||1 })):i18t('pol_st_done'))
    :k==='agreed'?(at>2?i18t('pol_st_done'):at===2?i18t('pol_st_now'):i18t('pol_st_not_yet'))
    :(executed?i18t('pol_st_done'):at===3?i18t('po_step_signing_under_way'):i18t('pol_st_not_yet'));
  return `<ol class="pol-stops">${POL_ROAD.map((k,i)=>`<li class="${i<at?'is-done':i===at?'is-now':''}"><span class="pol-stop-dot" aria-hidden="true"></span><b>${esc(i18t('pol_st_'+k))}</b><small>${esc(sub(k))}</small></li>`).join('')}</ol>`;
}
function portalOutWhereHtml(c, p){
  const seat=(p&&p.party&&p.party.id)||'';
  const D=dealStands(c, seat?{ seat }:undefined);
  const org=(p&&p.org)||i18t('pt_the_sender'), short=portalOutShort(org);
  const rows=(PT_ALERT_ROWS||[]);
  const changes=(c&&Array.isArray(c.changes))?c.changes:[];
  const live=changes.filter(x=>x&&x.status!=='superseded'&&!x.withdrawn&&!x.superseded);
  const waiting=live.filter(x=>x.authorSide==='owner'&&x.status==='pending'&&!PORTAL_NEGO_DECISIONS[x.id]);
  const owed=rows.filter(r=>r&&(r.kind==='answer'||r.kind==='held'||r.kind==='sign'));
  const closed=rows.find(r=>r&&r.kind==='closed');
  let band='';
  if(closed) band=`<p class="pol-w-line">${esc(closed.text)}${closed.go?` <button type="button" class="ui-link" data-pt-where-row="${rows.indexOf(closed)}">${esc(i18t('po_for_you_go'))}</button>`:''}</p>`;
  else if(waiting.length){ const ans=rows.find(r=>r&&r.kind==='answer');
    /* its door IS the bell's own row (Where we are borrows, never re-counts): Redlines, landed on the first ask */
    band=`<div class="pol-w-band"><span class="pol-w-dot" aria-hidden="true"></span><p><b>${esc(i18t('po_for_you'))}</b> ${esc(i18tn('pol_w_wait',waiting.length,{ n:waiting.length, org:short }))}</p><button type="button" class="pol-send" ${ans&&ans.go?`data-pt-where-row="${rows.indexOf(ans)}"`:'data-pol-go="redlines"'}>${esc(i18t('pol_open_redlines'))}</button></div>`; }
  else if(owed.length){ const r=owed[0]; band=`<div class="pol-w-band"><span class="pol-w-dot" aria-hidden="true"></span><p><b>${esc(i18t('po_for_you'))}</b> ${esc(r.text)}</p>${r.go?`<button type="button" class="pol-send" data-pt-where-row="${rows.indexOf(r)}">${esc(i18t(r.kind==='held'?'pa_act_send':r.kind==='sign'?'pa_act_tell':'po_for_you_go'))}</button>`:''}</div>`; }
  else band=`<p class="pol-w-line">${esc(live.some(x=>x.status==='pending')?i18t('pol_w_them',{ org:short }):i18t('pol_w_none'))}</p>`;
  const open=live.filter(x=>x.status==='pending'), settled=live.filter(x=>x.status!=='pending');
  if(_polWhereK==='settled'&&!settled.length&&open.length) _polWhereK='open';
  const W=portalDuties();
  if(_polWhereK==='duties'&&!(W&&W.read)) _polWhereK='open';
  const L=_polWhereK==='settled'?settled:open;
  const by=ch=>ch.authorSide==='owner'?short:i18t('pol_h_you');
  /* a refused point is NOT agreed: it wears ruby, never the green a taken one wears (P-44 review follow-up, 22 Nov 2026) */
  const waitOn=ch=>ch.status!=='pending'?`<span class="pol-ob ${ch.status==='accepted'?'is-grn':'is-red'}"><i aria-hidden="true"></i>${esc(i18t(ch.status==='accepted'?'pol_h_o_accepted':'pol_h_o_rejected'))}</span>`
    :ch.authorSide==='owner'?`<span class="pol-ob is-amb"><i aria-hidden="true"></i>${esc(i18t(PORTAL_NEGO_DECISIONS[ch.id]?'pol_w_decided':'pol_w_your'))}</span>`
    :`<span class="pol-ob"><i aria-hidden="true"></i>${esc(i18t('pol_w_theirs',{ org:short }))}</span>`;
  const row=ch=>{ const cl=portalOutClause(ch)||i18t('ds_a_clause'); const m=cl.match(/^§ (\S+)\s*(.*)$/);
    const day=ch.createdAt||ch.at||'';
    return `<tr><td><div class="pol-w-cl">${m?`<span class="pol-sec">§ ${esc(m[1])}</span><b>${esc(m[2]||cl)}</b>`:`<b>${esc(cl)}</b>`}</div>${portalWasNowHtml(ch)}</td><td>${waitOn(ch)}</td><td class="pol-w-from">${esc(by(ch))}${day?' \u00b7 '+esc(portalShortDay(day)):''}</td></tr>`; };
  const chip=(k,n)=>`<button type="button" class="pol-chip${_polWhereK===k?' is-on':''}" data-pol-w-k="${k}" aria-pressed="${_polWhereK===k}">${esc(i18t(k==='open'?'pol_w_k_open':k==='duties'?'pol_wd_k':'pol_w_k_settled'))} <span>${n}</span></button>`;
  /* THE PHONE KEEPS ITS WAY TO NOTES (P-44 review follow-up, 22 Nov 2026): at a phone's width the bell and More's Notes
     are not on screen, so their contact and "Write in Notes" stand under the band there — drawn for the phone only (the
     drawing is the desktop page, whose bell carries Notes) */
  const pn=PORTAL_OPTS&&PORTAL_OPTS.token?`<p class="pol-w-pnotes">${esc(i18t('po_your_contact',{ who:(p&&p.sharedBy)||org }))} · <button type="button" class="ui-link" data-pt-where-notes>${esc(i18t('po_write_notes'))}</button></p>`:'';
  return `<div class="pw-where pol-where"><div class="pol-w-head"><h2 class="pol-w-h">${esc(i18t('ds_eyebrow'))}</h2><span class="pol-tag">${esc(i18t('ds_seen_by_all'))}</span></div>
    ${band}${pn}${portalOutStopsHtml(c, p, D)}
    <div class="pol-w-chips">${chip('open',open.length)}${chip('settled',settled.length)}${W&&W.read?chip('duties',W.total):''}</div>
    ${_polWhereK==='duties'?portalOutDutiesHtml(W, short):`<table class="pol-w-t"><thead><tr><th>${esc(i18t(_polWhereK==='settled'?'pol_w_c_settled':'pol_w_c_open'))}</th><th>${esc(i18t('pol_w_c_wait'))}</th><th>${esc(i18t('pol_w_c_from'))}</th></tr></thead>
    <tbody>${L.length?L.map(row).join(''):`<tr><td colspan="3" class="pol-small">${esc(i18t(_polWhereK==='settled'?'pol_w_none_settled':'pol_w_none_open'))}</td></tr>`}</tbody></table>`}</div>`;
}
/* ---- WHO DOES WHAT, THEIR WAY: THE LEGORA WAY (owner, 22 Nov 2026: "Legora way for the other side") ----
   Nothing boxed, one quiet list. Each line: who (You · the sender · Both · ? where the paper does not say), the duty in
   plain words, and under it the clause's § and the paper's own words; the answer IN ITS ROW — the sender's answer, then
   Agree · Not how we read it (Undo once given). A clause still argued is answered in Redlines first; "?" lines are
   settled there. The list is the server's live reading (dutyPayload: the overlap only); an answer goes by the link
   (POST /api/shares/:token/duties) and the page draws what the server sends back. */
let _polWdChip='all', _polWdBusy='';
function portalDuties(){ const d=PORTAL_OPTS&&PORTAL_OPTS.duties; return d&&Array.isArray(d.rows)?d:null; }
function portalOutDutiesHtml(W, org){
  if(!W||!W.read) return `<p class="pol-small">${esc(i18t('pol_wd_none'))}</p>`;
  const ini=n=>String(n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x.charAt(0).toUpperCase()).join('');
  const may=!portalReadOnly()&&!(PORTAL_OPTS&&PORTAL_OPTS.viewOnly);
  const kOf=r=>r.whose==='them'?'yours':r.whose==='us'?'theirs':r.whose==='both'?'both':'none';
  const cnt=k=>k==='all'?W.rows.length:W.rows.filter(r=>kOf(r)===k).length;
  if(_polWdChip!=='all'&&!cnt(_polWdChip)) _polWdChip='all';
  const word=k=>k==='all'?i18t('pd2_dl_ch_all'):k==='yours'?i18t('pol_wd_ch_yours'):k==='theirs'?i18t('pol_wd_ch_theirs',{ who:org }):k==='both'?i18t('pd2_dl_ch_both'):i18t('pd2_dl_not_said');
  const chips=['all','yours','theirs','both','none'].filter(k=>k==='all'||cnt(k)).map(k=>`<button type="button" class="pol-wd-chip${_polWdChip===k?' is-on':''}" data-pol-wd-chip="${k}" aria-pressed="${_polWdChip===k}">${esc(word(k))} <i>${cnt(k)}</i></button>`).join('');
  const mark=r=>r.whose==='them'?`<span class="pol-wd-m is-you">${esc(i18t('pol_wd_you'))}</span>`:r.whose==='us'?`<span class="pol-wd-m is-them">${esc(ini(org))}</span>`:r.whose==='both'?`<span class="pol-wd-m">${esc(i18t('pol_wd_both'))}</span>`:'<span class="pol-wd-m is-none">?</span>';
  const red=w=>`<button type="button" class="ui-link" data-pol-go="redlines">${esc(i18t(w))}</button>`;
  const ans=r=>{ const k=esc(r.key), busy=_polWdBusy===r.key?' disabled':'';
    if(r.state==='open') return `<span class="pol-wd-wait">${esc(i18t('pd2_dl_st_open'))}</span>${red('pd2_dl_open_red')}`;
    if(r.state==='none') return red('pd2_dl_settle_red');
    if(r.state==='agreed') return `<span class="pol-wd-ok">${esc(i18t('pd2_dl_both_agree'))} ✓</span>`;
    const undo=may&&r.theirs?`<button type="button" class="ui-link" data-pol-wd-ans="${k}" data-v="clear"${busy}>${esc(i18t('pd2_dl_undo'))}</button>`:'';
    const sender=r.ours?(r.ours.answer==='yes'?`<span class="pol-wd-ok">${esc(i18t('pol_wd_they_ok',{ who:org }))}</span>`:`<span class="pol-wd-no">${esc(i18t('pol_wd_they_no',{ who:org }))}</span>`):`<span class="pol-small">${esc(i18t('pol_wd_they_wait',{ who:org }))}</span>`;
    if(r.state==='disputed') return sender+(r.theirs&&r.theirs.answer==='no'?`<span class="pol-wd-no">${esc(i18t('pol_wd_you_no'))}</span>`:'')+undo+(r.ours&&r.ours.answer==='no'?red('pd2_dl_settle_red'):'');
    if(r.theirs) return sender+`<span class="pol-wd-ok">${esc(i18t('pol_wd_you_agree'))}</span>`+undo;
    if(!may) return sender;
    return sender+`<button type="button" class="pol-wd-btn" data-pol-wd-ans="${k}" data-v="yes"${busy}>${esc(i18t('pd2_dl_agree'))}</button><button type="button" class="ui-link" data-pol-wd-ans="${k}" data-v="no"${busy}>${esc(i18t('pd2_dl_not_ours'))}</button>`; };
  const rows=W.rows.filter(r=>_polWdChip==='all'||kOf(r)===_polWdChip).map(r=>`<div class="pol-wd-r" data-pol-wd-row="${esc(r.key)}">${mark(r)}<div class="pol-wd-t"><b>${esc(r.desc)}</b><span>${r.clause?`§ ${esc(r.clause)}`:''}${r.clause&&(r.quote||r.whose==='none')?' · ':''}${r.quote?`“${esc(r.quote)}”`:r.whose==='none'?esc(i18t('pol_wd_unsaid')):''}</span></div><div class="pol-wd-a">${ans(r)}</div></div>`).join('');
  return `<div class="pol-wd"><div class="pol-wd-chips">${chips}<span class="pol-wd-note">${esc(i18t('pd2_dl_note'))}</span></div><div class="pol-wd-list">${rows}</div>${W.cut?`<p class="pol-small">${esc(i18tn('pd2_dl_cut',W.cut,{ n:W.cut }))}</p>`:''}</div>`;
}
async function portalDutyAnswer(key, answer){
  if(_polWdBusy||!PORTAL_OPTS||!PORTAL_OPTS.token||portalReadOnly()) return;
  _polWdBusy=key; portalPaintWhere();
  try{
    const t=(typeof portalTicket==='function')?portalTicket(PORTAL_OPTS.token):'';
    const r=await api('shares/'+PORTAL_OPTS.token+'/duties','POST',{ key, answer, t });
    if(r&&r.duties) PORTAL_OPTS.duties=r.duties;
  }catch(e){ if(typeof toast==='function') toast((e&&e.message)||i18t('pd_failed'),'err'); }
  finally{ _polWdBusy=''; portalPaintWhere(); }
}
/* ---- THE SIDE PANELS ON WHERE WE ARE AND SIGNING, AS DRAWN (P-44 review, 22 Nov 2026) ----
   Where we are: "The deal", the round and what waits on whom, what is settled; Who is in it (the parties with what each
   does, their contact named — the person who sent the link, whom this page already names); What has happened, a short
   timeline from their own link (sent, what waits, what comes next). Signing: the step in hand, what it waits on, its
   one black button (the redlines), Who signs, and what their copy will be. No Jambo box on their page; no money. */
function portalOutWhoHtml(c, p, D){
  const org=(p&&p.org)||'';
  const who=String((p&&p.sharedBy)||'').trim();
  const ini=n=>String(n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(x=>x.charAt(0).toUpperCase()).join('');
  const parties=(D&&D.parties)||[];
  return parties.map(x=>{ const mine=!x.ours; const does=[x.negotiates?i18t('pol_does_neg'):'', x.signs?i18t('pol_does_sign'):''].filter(Boolean);
    if(x.ours&&who) does.push(i18t('pol_your_contact',{ who }));
    return `<div class="pol-pp"><span class="pol-pp-ini${mine?' is-you':''}" aria-hidden="true">${esc(ini(x.name))}</span><div><b>${esc(x.name)}</b>${mine?` <small>${esc(i18t('pol_you_mark'))}</small>`:''}<span>${esc(does.join(' \u00b7 '))}</span></div></div>`; }).join('')
    || `<p class="pol-small">${esc(org)}</p>`;
}
function portalOutWhereSideHtml(c, p){
  const seat=(p&&p.party&&p.party.id)||'';
  const D=typeof dealStands==='function'?dealStands(c, seat?{ seat }:undefined):null;
  const org=(p&&p.org)||i18t('pt_the_sender'), short=portalOutShort(org);
  const live=((c&&c.changes)||[]).filter(x=>x&&x.status!=='superseded'&&!x.withdrawn&&!x.superseded);
  const waiting=live.filter(x=>x.authorSide==='owner'&&x.status==='pending');
  const theirs=live.filter(x=>x.authorSide==='counterparty'&&x.status==='pending');
  const settled=live.filter(x=>x.status!=='pending').length;
  const round=(D&&D.round)||1;
  const title=portalExecuted()?i18t('pol_ws_t_done'):waiting.length?i18tn('pol_ws_t_you',waiting.length,{ r:round, n:waiting.length }):theirs.length?i18tn('pol_ws_t_them',theirs.length,{ r:round, n:theirs.length, org:short }):i18t('pol_ws_t_none',{ r:round });
  const sub=settled?i18tn('pol_ws_settled',live.length,{ n:settled, of:live.length }):i18t('pol_ws_settled_none');
  const sent=PORTAL_OPTS&&PORTAL_OPTS.share&&PORTAL_OPTS.share.sentAt;
  const tl=[{ t:i18t('pol_tl_shared',{ org:short }), at:sent?portalShortDay(sent):'', k:'done' }];
  if(waiting.length) tl.push({ t:i18tn('pol_tl_wait',waiting.length,{ n:waiting.length }), at:i18t('pol_tl_now'), k:'now' }, { t:i18t('pol_tl_you_send'), at:'', k:'next' });
  else if(theirs.length) tl.push({ t:i18t('pol_tl_with_them',{ org:short }), at:i18t('pol_tl_now'), k:'now' });
  else if(!portalExecuted()) tl.push({ t:i18t('pol_tl_agree'), at:'', k:'next' });
  return `<div class="pol-side-in pol-side-page"><div class="pol-side-body">
    <p class="pol-ps-eb">${esc(i18t('pol_ws_eb'))}</p><h3 class="pol-ps-t">${esc(title)}</h3><p class="pol-ps-sub">${esc(sub)}</p>
    <div class="pol-ps-sec"><h4 class="pol-ps-h">${esc(i18t('pol_ws_who'))}</h4>${portalOutWhoHtml(c, p, D)}</div>
    <div class="pol-ps-sec"><h4 class="pol-ps-h">${esc(i18t('pol_ws_happened'))}</h4><ol class="pol-tl">${tl.map(x=>`<li class="is-${x.k}"><span class="pol-tl-dot" aria-hidden="true"></span><span class="pol-tl-t">${esc(x.t)}</span><span class="pol-tl-at">${esc(x.at)}</span></li>`).join('')}</ol></div>
  </div></div>`;
}
/* the four steps before a signature, each with its own state (Open · Not yet · Done) — one reading for the page and its
   panel; nothing here can be signed */
function portalOutSignSteps(c, p){
  const org=(p&&p.org)||i18t('pt_the_sender'), short=portalOutShort(org);
  const src=(p&&p.contract)||{};
  const changes=(Array.isArray(src.changes)?src.changes:(c.changes||[])).filter(x=>x&&x.status!=='superseded'&&!x.withdrawn);
  const open=changes.filter(x=>x.status==='pending').length;
  const started=portalSigningStarted(), executed=portalExecuted();
  const agreed=executed||!!started||(changes.length>0&&!open);
  const order=portalSigningOrderHtml(executed,{ negotiating:true });
  const st=(done,now)=>done?'done':now?'open':'later';
  return [
    { k:'wording', t:i18t('pol_sg_wording'), s:agreed?i18t('pol_sg_wording_done'):open?i18tn('pol_sg_wording_open',open,{ n:open }):i18t('pol_sg_wording_none',{ org:short }), st:st(agreed,!agreed) },
    { k:'read', t:i18t('po_stage_read'), s:i18t(started?'po_stage_read_started':'pol_sg_read',{ org:short }), st:st(executed,agreed) },
    { k:'order', t:i18t('po_stage_order'), s:order?'':i18t('pol_sg_order',{ org:short }), html:order?order.html:'', st:st(executed||!!(order&&order.done),!!started) },
    { k:'sign', t:i18t('po_stage_sign'), s:started?portalSignLastWords(p):i18t('pol_sg_sign',{ org:short }), st:st(executed,!!started) }];
}
/* the fourth step's words once signing has started — the old pane's own sentence (whose link, whose turn), one reading */
function portalSignLastWords(p){
  const org=(p&&p.org)||i18t('pt_the_sender');
  const started=portalSigningStarted();
  const rows=(Array.isArray(PORTAL_OPTS.signingOrder)?PORTAL_OPTS.signingOrder:[]).flatMap(st=>(st&&st.rows)||[]);
  const mine=rows.find(r=>r&&r.you);
  const theirs=rows.filter(r=>r&&r.side==='theirs').map(r=>r.name).filter(Boolean);
  return !started ? i18t('po_stage_sign_later',{ org })
    : mine ? i18t(mine.signed?'po_stage_sign_done_you':'po_stage_sign_started_you',
        { when: mine.linkAt ? portalDayWords(mine.linkAt) : portalDayWords(started.at) })
    : theirs.length ? i18t('po_stage_sign_started_theirs',{ names: theirs.join(', ') })
    : i18t('po_stage_sign_started_none',{ org });
}
function portalOutSignHtml(c, p){
  const org=(p&&p.org)||i18t('pt_the_sender'), short=portalOutShort(org);
  const steps=portalOutSignSteps(c, p);
  const badge=x=>`<span class="pol-ob${x.st==='open'?' is-amb':x.st==='done'?' is-grn':''}">${x.st==='open'?'<i aria-hidden="true"></i>':''}${esc(i18t(x.st==='open'?'pol_sg_open':x.st==='done'?'pol_sg_done':'pol_sg_later'))}</span>`;
  return `<div class="pw-sign pol-sign"><h2 class="pol-w-h">${esc(i18t(portalExecuted()?'po_signed_head':'po_before_you_sign'))}</h2>
    <p class="pol-sg-sub">${esc(i18t('pol_sg_sub',{ org:short }))}</p>
    <ol class="pol-sg">${steps.map((x,i)=>`<li class="is-${x.st}"><span class="pol-sg-n" aria-hidden="true">${i+1}</span><div class="pol-sg-b"><b>${esc(x.t)}</b>${x.s?`<small>${esc(x.s)}</small>`:''}${x.html||''}</div>${badge(x)}</li>`).join('')}</ol></div>`;
}
function portalOutSignSideHtml(c, p){
  const seat=(p&&p.party&&p.party.id)||'';
  const D=typeof dealStands==='function'?dealStands(c, seat?{ seat }:undefined):null;
  const steps=portalOutSignSteps(c, p);
  const at=steps.findIndex(x=>x.st!=='done');
  const now=at<0?null:steps[at];
  const title=now?i18t('pol_ss_t',{ n:at+1, of:steps.length, what:i18t('pol_ss_'+now.k) }):i18t('po_signed_head');
  const sub=!now?'':now.k==='wording'?(now.s||''):now.s;
  const act=now&&now.k==='wording'&&!portalReadOnly()?`<button type="button" class="pol-send" data-pol-go="redlines">${esc(i18t('pol_open_redlines'))}</button>`:'';
  return `<div class="pol-side-in pol-side-page"><div class="pol-side-body">
    <p class="pol-ps-eb">${esc(i18t('po_tab_signing'))}</p><h3 class="pol-ps-t">${esc(title)}</h3>${sub?`<p class="pol-ps-sub is-tight">${esc(now&&now.k==='wording'&&now.st==='open'?i18t('pol_ss_sub_open',{ s:sub }):sub)}</p>`:''}${act}
    <div class="pol-ps-sec"><h4 class="pol-ps-h">${esc(i18t('pol_ss_who'))}</h4>${portalOutWhoHtml(c, p, D)}</div>
    <p class="pol-small pol-ps-foot">${esc(i18t('pol_ss_copy'))}</p>
  </div></div>`;
}
/* ---- THE SIGNING TAB ON A NEGOTIATION LINK ----
   The signing page's own four stages (portalBeforeSignStagesHtml), said as
   what comes next: nothing can be signed on this link, so the fourth stage
   says where the signing will happen. */
function portalSignPaneHtml(c, p){
  if(portalOutOn()) return portalOutSignHtml(c, p);
  const org=(p&&p.org)||i18t('pt_the_sender');
  const started=portalSigningStarted();
  const rows=(Array.isArray(PORTAL_OPTS.signingOrder)?PORTAL_OPTS.signingOrder:[]).flatMap(st=>(st&&st.rows)||[]);
  const mine=rows.find(r=>r&&r.you);
  const theirs=rows.filter(r=>r&&r.side==='theirs').map(r=>r.name).filter(Boolean);
  const last = !started ? i18t('po_stage_sign_later',{ org })
    : mine ? i18t(mine.signed?'po_stage_sign_done_you':'po_stage_sign_started_you',
        { when: mine.linkAt ? portalDayWords(mine.linkAt) : portalDayWords(started.at) })
    : theirs.length ? i18t('po_stage_sign_started_theirs',{ names: theirs.join(', ') })
    : i18t('po_stage_sign_started_none',{ org });
  return `<div class="pw-sign"><section class="ps-side">
    <h2 class="ps-h">${esc(i18t(portalExecuted()?'po_signed_head':'po_before_you_sign'))}</h2>
    <ol class="ps-stages">${portalBeforeSignStagesHtml(c, p, { negotiating:true })}
      <li class="ps-stage${portalExecuted()?' is-ok':''}"><span class="ps-ico" aria-hidden="true">${portalExecuted()?'&#10003;':'4'}</span><div class="ps-sb">
        <h3 class="ps-st">${esc(i18t('po_stage_sign'))}</h3><p class="ps-line">${esc(last)}</p></div></li></ol>
  </section></div>`;
}
function portalPaintSignPane(){
  const pane=document.getElementById('pt-sign-pane');
  if(!pane||pane.hidden||!_ptCtx) return;
  try{ pane.innerHTML=portalSignPaneHtml(_ptCtx.c, _ptCtx.p); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalPaintSignPane', _); pane.innerHTML=''; }
}
function portalPaintWhere(){
  const pane=document.getElementById('pt-where-pane');
  if(!pane||pane.hidden||!_ptCtx) return;
  let html='';
  try{ html=portalWhereHtml(_ptCtx.c, _ptCtx.p); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalPaintWhere', _); html=''; }
  pane.innerHTML=html;
}
/* ---- THE HISTORY TAB IS THE HISTORY LINK'S OWN SCREEN ----
   negoTimelineScreenHtml, seated on their chair, with the same filters, the
   integrity check and the export, wired by ONE function that the read-only
   history link uses too (portalHistoryScreen). */
function portalHistoryScreen(host, c0){
  if(!host) return;
  /* the seal is the server's to check (it holds the key): its answer rides the link's live "executed" fact, so this
     page's verify says matches / altered from the server, and "not checked here" only when it truly was not */
  const sealOk=PORTAL_OPTS&&PORTAL_OPTS.executed?PORTAL_OPTS.executed.sealOk:undefined;
  const c=typeof sealOk==='boolean'?Object.assign({},c0,{ _sealRecordOk:sealOk }):c0;
  const paint=(f={})=>{
    host.innerHTML = window.negoTimelineScreenHtml
      ? negoTimelineScreenHtml(c, f, { seat:'counterparty' })
      : `<div style="padding:20px;font-size:var(--t-body);color:var(--color-neutral-600)">${i18t('po_history_unavailable')}</div>`;
    host.querySelectorAll('[data-ht-filter]').forEach(s=>s.addEventListener('change',()=>{
      const g=k=>{ const el=host.querySelector('#ht-f-'+k); return el&&el.value?el.value:''; };
      paint({ clauseId:g('clauseId'), actor:g('actor'), side:g('side'), round:g('round'), outcome:g('outcome') });
    }));
    host.querySelector('#ht-clear')?.addEventListener('click',()=>paint({}));
    host.querySelector('#ht-verify')?.addEventListener('click',async()=>{
      const box=host.querySelector('#ht-verify-result'); if(!box) return;
      if(typeof window.negoIntegrityReport!=='function'){
        box.innerHTML=`<div style="font-size:var(--t-meta);color:var(--color-neutral-600);padding:var(--s-2) 0">${i18t('po_verification_unavailable')}</div>`;
        return; }
      const r=await negoIntegrityReport(c);
      box.innerHTML=window.negoVerifyResultHtml?negoVerifyResultHtml(r):'';
    });
    host.querySelector('#ht-export')?.addEventListener('click',async()=>{
      if(typeof window.negoIntegrityReport!=='function'||!window.negoHistoryExportHtml) return;
      const r=await negoIntegrityReport(c);
      const html=negoHistoryExportHtml(c, r);
      if(window.downloadFile) downloadFile(`${(window.contractRef?contractRef(c):c.id)||'contract'}-negotiation-history.html`, html, 'text/html');
    });
  };
  paint({});
}
function portalPaintHistoryPane(){
  const pane=document.getElementById('pt-hist-pane');
  if(!pane||pane.hidden||!_ptCtx) return;
  portalHistoryScreen(pane, _ptCtx.c);
  if(portalOutOn()){ const list=pane.querySelector('#ht-list'); if(list) list.insertAdjacentHTML('beforebegin', portalOutHistoryHtml(_ptCtx.c, _ptCtx.p)); }
}
/* ---- THEIR HISTORY, THE LEGORA + STRIPE WAY (P-44, owner's pick 21 Nov 2026: "Legora and stripe. For the history on both
   sides") ----
   The same History as ours: newest first, one calm table — Time · Who · What happened · Kind · Outcome — under day rows
   with their counts, the kind and the outcome soft badges, their own acts saying "You"; a search and chips (All ·
   Changes · Decisions) with results only; two switches in the head: The wording (each change's struck and new words
   under its row; off, one line of them) and The notes (each change's discussion under its row — ONLY their room's
   notes, the messages the server scoped to this link (srvMsgScope); our internal notes never travel). A reply or
   "Write one" opens their own notes drawer (portalOpenNotes), the one door they write in. Read off negoTimeline (names
   and parties in words, never our change codes); no review, no names we keep inside, nothing written. */
let _polHistW = false, _polHistN = false, _polHistK = 'all', _polHistWho = '', _polHistWhoPick = false;
/* THEIR OWN LINK'S FACTS AND THEIR NOTES AS ROWS (P-44 review, 22 Nov 2026, as drawn): "Shared the contract with you"
   (the day this link was sent), "Opened the link" (their first open), and a row per note in THEIR rooms — the messages
   the server gave this link (srvMsgScope: their room with us and their own team's; ours never travel). */
function portalOutHistExtra(c, p){
  const out = [];
  const org = (p && p.org) || i18t('pt_the_sender');
  const sh = (PORTAL_OPTS && PORTAL_OPTS.share) || {};
  if (sh.sentAt) out.push({ kind: 'shared', at: sh.sentAt, side: 'owner', actor: String((p && p.sharedBy) || org), _say: i18t('pol_h_shared') });
  if (sh.firstOpenedAt) out.push({ kind: 'opened', at: sh.firstOpenedAt, side: 'counterparty', _say: i18t('pol_h_opened') });
  const msgs = Array.isArray(PORTAL_OPTS && PORTAL_OPTS.messages) ? PORTAL_OPTS.messages : [];
  const chs = (c && Array.isArray(c.changes)) ? c.changes : [];
  const ids = new Set(msgs.map(m => String((m && m.id) || '')));
  msgs.filter(m => m && String(m.body || m.text || '').trim() && m.at).forEach(m => {
    const cid = (String(m.topic || '').match(/^change:(.+)$/) || [])[1];
    const ch = cid ? chs.find(x => x && String(x.id) === cid) : null;
    const cl = ch ? portalOutClause(ch).replace(/^(§ \S+).*$/, '$1') : (m.anchor && m.anchor.clauseLabel ? portalOutClause({ clauseLabel: m.anchor.clauseLabel }).replace(/^(§ \S+).*$/, '$1') : '');
    const reply = !!(m.replyTo && ids.has(String(m.replyTo)));
    const mine = m.side === 'counterparty' || m.side === 'their-team';
    out.push({ kind: 'note', at: m.at, side: mine ? 'counterparty' : 'owner', actor: String(m.author || ''),
      _say: i18t(reply ? (mine ? 'pol_h_note_reply_you' : 'pol_h_note_reply') : 'pol_h_note_wrote', { clause: cl || i18t('ds_a_clause') }) });
  });
  return out;
}
function portalOutHistoryHtml(c, p){
  const ev = (typeof window.negoTimeline === 'function' ? negoTimeline(c) : []).concat(portalOutHistExtra(c, p))
    .sort((a, b) => String(a.at || '').localeCompare(String(b.at || ''))).reverse();
  const org = (p && p.org) || i18t('pt_the_sender');
  const mine = portalMyPartyName(p) || i18t('pol_you');
  const you = i18t('pol_h_you');
  const whoOf = e => e.side === 'counterparty' ? you : e.kind === 'shared' ? (e.actor || portalOutShort(org)) : (e.actor || org);
  const clause = e => String(e.clauseLabel || '').trim();
  const sum = e => { const x = e.ch && String(e.ch.summary || '').trim(); return x && !/^#?CHG-/i.test(x) ? x : ''; };
  const what = e => {
    const cl = clause(e), s = sum(e);
    if (e.kind === 'proposed') return i18t(cl ? 'pol_h_proposed_on' : 'pol_h_proposed', { clause: cl }) + (s ? ': ' + s : '');
    if (e.kind === 'decided') return i18t(e.outcome === 'accepted' ? 'pol_h_accepted' : 'pol_h_rejected', { clause: cl || i18t('ds_a_clause') }) + (e.reply ? ` — “${e.reply}”` : '');
    if (e.kind === 'withdrawn') return i18t('pol_h_withdrawn', { clause: cl || i18t('ds_a_clause') });
    if (e.kind === 'round-closed') return i18t('pol_h_round_closed', { n: e.round });
    if (e._say) return e._say;
    return String(e.text || '').replace(/#?CHG-\d+/g, '').replace(/\s{2,}/g, ' ').trim();
  };
  /* A PARKED ASK HAS AN OUTCOME TOO (owner, 12 Nov 2026, "Fix 5"): "countered" only where the counter itself is on their
     copy; one held back for our own review never travels (shareHeldBackIds), so there the ask reads as still waiting,
     and nothing tells them a review exists. */
  const onCopy = id => !!id && (c.changes || []).some(x => x && String(x.id) === String(id));
  const oc = e => (e.kind === 'proposed' && e.ch && e.ch.status === 'countered')
    ? (onCopy(e.ch.counteredBy) ? ['amb', i18t('pol_h_o_countered')] : ['amb', i18t('pol_h_waiting')])
    : e.outcome === 'pending' ? ['amb', i18t('pol_h_waiting')] : e.outcome === 'accepted' ? ['grn', i18t('pol_h_o_accepted')]
    : e.outcome === 'rejected' ? ['red', i18t('pol_h_o_rejected')] : e.outcome === 'withdrawn' ? ['gry', i18t('pol_h_o_withdrawn')] : ['', ''];
  const kind = e => e.kind === 'proposed' ? ['amb', i18t('hist6_k_change')] : e.kind === 'decided' ? [e.outcome === 'rejected' ? 'red' : 'grn', i18t('hist6_k_decision')]
    : e.kind === 'withdrawn' ? ['gry', i18t('hist6_k_withdrawn')] : (e.kind === 'round-closed' || e.kind === 'shared') ? ['stl', i18t('hist6_k_sent')]
    : e.kind === 'note' ? ['vio', i18t('hist6_k_note')] : e.kind === 'opened' ? ['gry', i18t('pol_h_k_opened')] : ['gry', i18t('hist6_k_event')];
  /* the chips, as drawn: All · Changes · Notes, and "+ Who" (You or their party) — a choice with no rows is not listed */
  const K = { all: () => true, change: e => e.kind === 'proposed' || e.kind === 'decided' || e.kind === 'withdrawn', note: e => e.kind === 'note' };
  const isYou = e => e.side === 'counterparty';
  const whoOk = e => !_polHistWho || (_polHistWho === 'you' ? isYou(e) : !isYou(e));
  if (!K[_polHistK] || !ev.some(K[_polHistK])) _polHistK = 'all';
  const shown = ev.filter(K[_polHistK]).filter(whoOk);
  /* the day as ours says it (P-44 review, as drawn: "Today, Sat 21 Nov") */
  const day = at => { try { const d = new Date(at); if (isNaN(d)) return '';
    const said = new Intl.DateTimeFormat(window.langLocale ? langLocale() : undefined, { weekday: 'short', day: 'numeric', month: 'short' }).formatToParts(d).filter(x => x.type !== 'literal').map(x => x.value).join(' ');
    return d.toDateString() === new Date().toDateString() ? i18t('ct_hist_day_today', { d: said }) : said; } catch (_){ globalThis.hatiQuiet?.('views/portal:day', _); return ''; } };
  const hm = at => { try { const d = new Date(at); return isNaN(d) ? '' : d.toLocaleTimeString(window.langLocale ? langLocale() : undefined, { hour: '2-digit', minute: '2-digit' }); } catch (_){ globalThis.hatiQuiet?.('views/portal:hm', _); return ''; } };
  const words = (ch, o) => (ch && typeof window.histWordingHtml === 'function') ? histWordingHtml(ch, o) : '';
  /* their room's notes on one change: the messages this link was given (the server's wall), on the change's own topic */
  const msgs = Array.isArray(PORTAL_OPTS.messages) ? PORTAL_OPTS.messages : [];
  const ini = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x.charAt(0).toUpperCase()).join('');
  const notesOf = ch => msgs.filter(m => m && String(m.topic || '') === 'change:' + String(ch.id)).sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
  const notesHtml = e => { const L = notesOf(e.ch), cl = clause(e) || i18t('ds_a_clause');
    const body = L.length ? L.map(m => `<div class="hist6-msg"><span class="hist6-ini${m.side === 'counterparty' ? ' is-us' : ''}" aria-hidden="true">${esc(ini(m.author))}</span><div><b>${esc(m.side === 'counterparty' ? you : (m.author || org))}</b> <small>${esc(hm(m.at))}</small><p>${esc(String(m.body || ''))}</p></div></div>`).join('')
      + `<button type="button" class="hist6-reply" data-pol-h-note>${esc(i18t('hist6_reply', { clause: cl }))}</button>`
      : `<p class="hist6-none">${esc(i18t('hist6_no_notes'))} · <button type="button" class="hist6-a" data-pol-h-note>${esc(i18t('hist6_writeone'))}</button></p>`;
    return `<div class="hist6-nt">${body}</div>`; };
  const groups = [];
  for (const e of shown){ const k = day(e.at); const g = groups[groups.length - 1]; if (g && g.k === k) g.rows.push(e); else groups.push({ k, rows: [e] }); }
  const body = groups.map(g => `<tr class="pol-h-day"><td colspan="5">${esc(g.k || '—')}<span>${esc(i18tn('pol_h_n_events', g.rows.length, { n: g.rows.length }))}</span></td></tr>`
    + g.rows.map(e => { const [t, w] = oc(e), [kt, kw] = kind(e); const said = what(e), hasCh = !!e.ch && (e.kind === 'proposed' || e.kind === 'decided');
      const peek = hasCh && !_polHistW && words(e.ch) ? `<div class="hist6-peek">${words(e.ch, { keep: 4 })}</div>` : '';
      const subW = hasCh && _polHistW && words(e.ch) ? `<div class="pol-h-wd">${words(e.ch)}</div>` : '';
      const subN = hasCh && _polHistN ? notesHtml(e) : '';
      const key = esc((said + ' ' + whoOf(e)).toLowerCase());
      return `<tr data-pol-h="${key}"${subW || subN ? ' class="has-sub"' : ''}><td>${esc(hm(e.at))}</td><td>${esc(whoOf(e))}</td><td>${esc(said)}${peek}</td><td><span class="pol-kb is-${kt}">${esc(kw)}</span></td><td>${w ? `<span class="pol-ob is-${t}"><i aria-hidden="true"></i>${esc(w)}</span>` : '<span class="pol-dash" aria-hidden="true">\u2014</span>'}</td></tr>`
        + (subW || subN ? `<tr class="pol-h-sub" data-pol-h="${key}"><td colspan="2"></td><td colspan="3">${subW}${subN}</td></tr>` : ''); }).join('')).join('');
  const n = k => ev.filter(K[k]).filter(whoOk).length;
  const whoW = k => k === 'you' ? i18t('pol_h_you') : portalOutShort(org);
  const both = ev.some(isYou) && ev.some(e => !isYou(e));
  const who = _polHistWho ? `<button type="button" class="pol-chip is-on is-set" data-pol-h-who="">${esc(i18t('pol_h_who_is', { who: whoW(_polHistWho) }))} <span aria-hidden="true">\u00d7</span></button>`
    : both ? `<span class="pol-who-add"><button type="button" class="pol-chip is-add" data-pol-h-whopick aria-expanded="${_polHistWhoPick}">+ ${esc(i18t('pol_h_c_who'))}</button>${_polHistWhoPick ? `<span class="hist6-side-pop pol-who-pop" role="menu"><button type="button" role="menuitem" data-pol-h-who="you">${esc(whoW('you'))}</button><button type="button" role="menuitem" data-pol-h-who="them">${esc(whoW('them'))}</button></span>` : ''}</span>` : '';
  const chips = ['all', 'change', 'note'].filter(k => k === 'all' || n(k)).map(k => `<button type="button" class="pol-chip${_polHistK === k ? ' is-on' : ''}" data-pol-h-k="${k}" aria-pressed="${_polHistK === k}">${esc(i18t(k === 'all' ? 'ctf_tab_all' : k === 'change' ? 'pol_h_k_changes' : 'hist6_c_notes'))} <span>${n(k)}</span></button>`).join('') + who;
  const sw = (id, on, w) => `<button type="button" class="hist6-tg${on ? ' is-on' : ''}" data-pol-h-sw="${id}" aria-pressed="${on}"><i aria-hidden="true">${on ? '✓' : ''}</i>${esc(i18t(w))}</button>`;
  void mine;
  const openN = (c.changes || []).filter(x => x && x.status === 'pending' && !x.withdrawn && !x.superseded).length;
  return `<div class="pol-hist pol6"><div class="pol-hist-hd"><b>${esc(i18t('po_tab_history'))}</b><span>${esc(i18t('ct_hist_reading'))} \u00b7 ${esc(i18tn('ct_hist_events', ev.length, { n: ev.length }))}${openN ? ' \u00b7 ' + esc(i18tn('ct_hist_open_n', openN, { n: openN })) : ''}</span></div>
    <div class="pol-hist-bar"><label class="pol-hist-q"><span class="sr-only">${esc(i18t('pol_h_search'))}</span><input type="search" id="pol-hist-q" placeholder="${esc(i18t('pol_h_search'))}" autocomplete="off"></label>${chips}<span class="pol-sp"></span>
      <span class="hist6-sw" role="group" aria-label="${esc(i18t('hist6_show'))}">${sw('w', _polHistW, 'hist6_wording')}${sw('n', _polHistN, 'hist6_notes')}</span></div>
    <table class="pol-hist-t"><thead><tr><th>${esc(i18t('pol_h_c_time'))}</th><th>${esc(i18t('pol_h_c_who'))}</th><th>${esc(i18t('pol_h_c_what'))}</th><th>${esc(i18t('hist6_c_kind'))}</th><th>${esc(i18t('pol_h_c_outcome'))}</th></tr></thead>
    <tbody>${body || `<tr><td colspan="5" class="pol-small">${esc(i18t('pol_h_none'))}</td></tr>`}</tbody></table>
    <p class="pol-small pol-h-wall">${esc(i18t('pol_h_wall', { org }))}</p></div>`;
}
if(typeof document!=='undefined' && !document._polHistWired){
  document._polHistWired=true;
  document.addEventListener('input', ev => {
    const q=ev.target; if(!q || q.id!=='pol-hist-q') return;
    const v=String(q.value||'').trim().toLowerCase();
    document.querySelectorAll('.pol-hist-t tbody tr[data-pol-h]').forEach(tr=>{ tr.hidden=!!v && !tr.getAttribute('data-pol-h').includes(v); });
  });
  /* the two switches and the chips draw the history again; a note's reply opens their own notes drawer */
  document.addEventListener('click', ev => {
    const t=ev.target && ev.target.closest ? ev.target : null; if(!t || !t.closest('.pol-hist')) return;
    let el;
    if((el=t.closest('[data-pol-h-sw]'))){ ev.preventDefault(); if(el.getAttribute('data-pol-h-sw')==='w') _polHistW=!_polHistW; else _polHistN=!_polHistN; portalPaintHistoryPane(); return; }
    if((el=t.closest('[data-pol-h-k]'))){ ev.preventDefault(); _polHistK=el.getAttribute('data-pol-h-k')||'all'; portalPaintHistoryPane(); return; }
    if((el=t.closest('[data-pol-h-whopick]'))){ ev.preventDefault(); _polHistWhoPick=!_polHistWhoPick; portalPaintHistoryPane(); return; }
    if((el=t.closest('[data-pol-h-who]'))){ ev.preventDefault(); _polHistWho=el.getAttribute('data-pol-h-who')||''; _polHistWhoPick=false; portalPaintHistoryPane(); return; }
    if(t.closest('[data-pol-h-note]')){ ev.preventDefault(); portalOpenNotes({}); return; }
  });
}
/* ---- A REASON AFTER EVERY SAVE, ON THEIR SIDE TOO (Young asked 29 Sep
   2026: "just like in the owner page, for every redline, when you save the
   notes option should come up so you can enter a reason") ----
   Our seat opens the notes drawer on the change. Theirs cannot use a note for
   this: a note posts to us the moment it is written, and the change it
   explains is still held on their page until Send. So the reason is the
   change's own `why` — held with it, sent with it (portalRespond already
   carries `why`), and read on our side as "Why they asked". Asked every
   time they save; the box holds what they gave last time. Skipping is fine. */
function portalAskReason(c, ch){
  if(!ch || !ch.id || typeof window.promptDialog!=='function') return Promise.resolve(null);
  const org=(PORTAL_OPTS.payload&&PORTAL_OPTS.payload.org)||i18t('pt_the_sender');
  const held=PORTAL_NEGO_PROPOSED[ch.id];
  const label=String(ch.clauseLabel||'');
  const clause=label&&window.clauseNameShown?(clauseNameShown(label)||label):label;
  return promptDialog({
    title: clause ? i18t('po_reason_title_on',{ clause:String(clause) }) : i18t('po_reason_title'),
    message: i18t('po_reason_msg',{ org }),
    placeholder: i18t('po_reason_ph'),
    value: (held&&held.why)||ch.why||'',
    multiline: true,
    confirmLabel: i18t('po_reason_add'),
    cancelLabel: i18t('po_reason_skip'),
  }).then(v=>{
    if(v==null) return null;
    const why=String(v).trim();
    if(!why) return null;
    ch.why=why;
    if(PORTAL_NEGO_PROPOSED[ch.id]){ PORTAL_NEGO_PROPOSED[ch.id].why=why; portalSaveHeld(); }
    if(window.toast) toast(i18t('po_reason_added'),'ok');
    return { why };
  });
}
function portalTabsStyle(){
  if(document.getElementById('pw-tabs-style')) return;
  const el=document.createElement('style'); el.id='pw-tabs-style';
  el.textContent=`
    .pw-tabs{display:inline-flex;align-items:stretch;gap:2px;flex:0 1 auto;min-width:0;max-width:100%;overflow-x:auto;
      scrollbar-width:none;align-self:stretch;margin-bottom:-9px;}
    .pw-tabs::-webkit-scrollbar{display:none;}
    .pw-tab{border:0;background:none;cursor:pointer;font:inherit;font-size:var(--t-card);font-weight:var(--w-label);
      color:var(--color-neutral-600);padding:4px 12px 8px;border-bottom:2px solid transparent;white-space:nowrap;}
    .pw-tab:hover{color:var(--color-text);}
    .pw-tab[aria-selected="true"]{color:var(--color-text);font-weight:var(--w-strong);border-bottom-color:var(--accent-fill);}
    .pw-tab:focus-visible{outline:2px solid var(--accent-fill);outline-offset:-2px;}
    .pw-rl-only{display:inline-flex;align-items:center;gap:10px;min-width:0;flex-wrap:wrap;}
    .pw-page:not([data-pt-tab="redlines"]) .pw-rl-only,
    .pw-page:not([data-pt-tab="redlines"]) .pw-notes,
    .pw-page:not([data-pt-tab="redlines"]) .rl-q-tab{display:none;}
    .pw-mount{position:relative;}
    .pw-mount>.pw-pane{position:absolute;inset:0;z-index:6;overflow:auto;background:var(--color-bg);}
    #pt-hist-pane .ht{max-width:880px;max-height:none;overflow:visible;margin:0 auto;background:var(--color-surface);
      border:1px solid var(--color-divider);border-radius:var(--radius-lg);}
    .pw-where{max-width:1180px;margin:0 auto;padding:18px 2px 28px;display:flex;flex-direction:column;gap:18px;}
    /* ONE STARTING LINE WITH THE OVERVIEW (Young, 4 Oct 2026: "the sentences
       start very close to the edge ... the same starting line from the edge as
       the overview page"). The Overview's first letter sits a card's border
       and 16px inside its sheet; here the heading, the journey and every
       card's words start on that same line (--pw-inset: the card's 1px border
       and its 16px). */
    /* THE SHARED SHEET IS THE WHOLE PAGE (4 Oct 2026): .ds-sheet carries its
       own 1px border and 16px inset, the Overview's own starting line. The
       old page's styles (.pw-where-head, .pw-shrule, .pw-journey, .pw-jst,
       .pw-where-grid, .pw-card, .pw-wrow, .pw-contact, .pw-late) are stale. */
    .pw-copy{display:flex;align-items:center;gap:12px;padding:8px 6px;border-bottom:1px solid var(--rule-faint);}
    .pw-copy:last-child{border-bottom:0;}
    .pw-copy>span{flex:1;min-width:0;display:flex;flex-direction:column;font-size:var(--t-body);}
    .pw-copy>span>span{font-size:var(--t-label);color:var(--color-neutral-600);}
    .pw-sign{max-width:760px;margin:0 auto;padding:18px 4px 28px;}
    .pw-sign .ps-side{position:static;max-height:none;}
    /* whose turn: a dot and a word, no pill (Chambers, 21 Oct 2026) */
    .pw-turn{flex:none;align-self:center;display:inline-flex;align-items:center;gap:6px;font-size:var(--t-label);font-weight:var(--w-label);
      padding:0;white-space:nowrap;border:0;border-radius:0;background:none;color:var(--st-gray-fg);}
    .pw-turn::before{content:'';width:7px;height:7px;border-radius:50%;flex:none;background:var(--st-gray-dot);}
    .pw-turn.is-you{color:var(--st-amber-fg);}
    .pw-turn.is-you::before{background:var(--st-amber-dot);}
    @media (max-width:760px){.pw-tab{padding-left:9px;padding-right:9px;}}
    @media (max-width:480px){.pw-tab{font-size:var(--t-body);padding-left:7px;padding-right:7px;}}`;
  document.head.appendChild(el);
}

function renderShareWorkbench(p, opts={}){
  PORTAL_MODE=true; PORTAL_OPTS=opts; PORTAL_OPTS.payload=p;
  /* The verbs stand in the identity row on this page, so the builder drops the
     paragraph that used to sit beside them. See portalNegoFootHtml. */
  PORTAL_FOOT_COMPACT=true;
  portalLoadHeld();          // before the room is built — the room is built FROM these
  portalWorkbenchStyle();
  portalTabsStyle();
  portalSignStyle();     // the Signing tab draws the signing page's stages
  portalVerbStyle();   // renderShareWorkbench is also reached directly, not only via renderSharePortal
  const root=document.getElementById('share-root');
  document.getElementById('app-shell').classList.add('hidden');
  FIRST_PARTY=p.org;
  const c=portalNegoContract(p);
  const org=(p&&p.org)||'the sender';
  /* ---- THE SENDER'S COVERING NOTE IS AN EMAIL, NOT A PAGE ELEMENT ----
     (owner-asked, 13 Aug 2026.) An envelope strip reading "Message from
     <name>: …" sat across the top of this page, above the wall line. It is
     gone, and so are the three other places this page reproduced the same
     typed words: the box in the respond panel, the block at the foot of the
     Compare wording dialog, and the "What changed" panel — which wore a
     different title but was filled from the sender's own textarea in the
     share dialog.

     THE NOTE ITSELF IS NOT LOST AND WAS NEVER PRIMARILY HERE. It travels in
     the EMAIL, word for word, under "Message from <name>", and in the
     WhatsApp text; both are untouched. What the reader opens the link for is
     the contract, and the covering note belongs in the covering letter.

     THE SERVER STOPS SENDING IT TOO, which is what makes this true of links
     already sitting in somebody's inbox rather than only of new ones — see
     GET /api/shares/:token. Nothing has to be migrated.

     TWO THINGS THAT LOOK LIKE THIS AND ARE NOT:
       · the per-clause DISCUSSION channel, which is a conversation between
         the two sides stored separately and still reads on its own cards;
       · the one COURTESY sentence when the person handling our side hands
         over (leadNotice, immediately below). That is a fact about who they
         are dealing with, not a covering note, and it stays.
     AND THE WALL LINE STAYS, AND STAYS FIRST. The message banner sat above
     it; only the message goes. */

  /* ---- THE CONTACT ON OUR SIDE HAS CHANGED, AND THEY ARE TOLD ----
     One sentence, on the round the handover happened and no other. It is the
     ONLY thing about our internal arrangements that ever reaches this page:
     they learn that the person they have been dealing with has handed the file
     on, which is ordinary courtesy, and nothing about who else works it, who
     drafted a clause, or that a desk exists at all.
     Discovering a new name at the top of a page with no explanation is how a
     counterparty comes to feel handled; this is the difference. */
  const out=portalOutOn();
  const handover=(p&&p.leadNotice)
    ? `<div class="rl-wall" role="status"><span class="rl-wall-ic">${(window.markHtml ? markHtml('bust-in-silhouette') : '')}</span><span>${esc(p.leadNotice)}</span></div>` : '';
  root.innerHTML=`
  <div class="pw-page" id="pw-page">
    ${''/* ---- THE WAY OUT OF FOCUS MODE (owner-asked 23 Aug 2026) ----
           Focus mode stands this page's header down, and the header is where
           the More menu that turned it on lives — so a reader who pressed it
           had NO visible way back, only Escape, which nobody would guess.
           MEASURED before: .rl-focus-exit did not exist on this page at all.

           THE SAME BUTTON THE NEGOTIATION PAGE USES — same class, same data
           attribute — so it inherits that page's dressing and its handler
           rather than growing a second way to leave one posture. It is always
           in the DOM and shown only while focus is on, for the reason the
           negotiation page states: the control that turns focus ON is inside
           the strip focus mode hides.

           BOTTOM RIGHT, owner-chosen off three options: match the negotiation
           page exactly rather than give the two pages different corners.
           Nothing else is pinned there on this page — the floating notices
           stack draws no bell on the counterparty's seat. */}
    <button type="button" class="rl-focus-exit" data-rl-focus-exit
      title="${i18t('ng_leave_focus')}">${i18t('ng_exit_focus')}</button>
    ${''/* ---- THE HEAD IS OURS, TURNED ROUND (Young picked Mirror, 28 Sep 2026) ----
           The room head's shape: the title with its state in coloured text
           beside it, one quiet line under it, the acts at the right — and a
           second row that is the negotiation page's control row (how you are
           reading, whose colour is whose, the reading verbs, the text size).
           TWO READINGS OF OURS ARE DELIBERATELY NOT BORROWED: the state word is
           the plain lifecycle word (STATUS_META), never contractStatusTextHtml,
           whose overlays include a HOLD and its reason — an internal fact — and
           "Counterparty ready to sign", which is our reading of THEM. And the
           quiet line names who it is FROM, because on this page "with" named
           the reader's own company back to them. */}
    ${out?portalOutBarHtml(c,p,opts):''}
    <section class="pw-id">
      <span class="pw-id-badge">HaTi</span>
      <span class="pw-id-main">
        <span class="pw-id-titlerow"><h1>${esc(c.name||'Contract')}</h1>${portalStatusWordHtml(c)}<span id="pt-turn"></span></span>
        <span class="pw-id-sub">${window.refHtml?refHtml(c):esc(c.id||'')} &middot; ${esc(i18t('po_from_org',{org}))}
          &middot; shared by ${esc(p.sharedBy||org)}${opts.share&&opts.share.expiresAt
            ?` &middot; ${esc(i18t('po_link_open_until',{when:portalDayWords(opts.share.expiresAt)}))}`:''}</span>
      </span>
      ${''/* THE NAME BOX HAS GONE (owner-asked, 12 Aug 2026), AND THE FACT IT
             COLLECTED HAS NOT. It stood in this row for the whole sitting to
             collect one string — the person stamped on every change they file
             and every comment they post. It is asked at the moment of sending
             now, once, and remembered: see portalEnsureResponderName, which
             also explains why NOT asking would have been the wrong kind of
             tidy (the box arrived pre-filled with whatever the sender addressed
             the link to, which on a real link was the counterparty COMPANY —
             a person's box answered with an organisation, and now with nowhere
             to correct it). */}
      ${''/* Negotiation history and Compare wording — the reading verbs, on
             the row with the other reading controls. See portalReadingBtnsHtml. */}
      ${''/* ---- AND THEIR OWN BELL (owner-asked, 13 Aug 2026) ----
             The owner has one in the top bar with a count and a panel behind
             it; the counterparty had nothing, and was left to work out for
             themselves what was outstanding. The owner's cannot be reused —
             it lives in the app shell, which this page hides completely — so
             this is its own, wearing the same shape. See portalAlerts. */}
      ${out?'<div class="pol-pop" id="pol-pop" hidden>':''}
      ${out?'':portalBellHtml()}
      ${''/* KEPT IN MORE, THOUGH NOT DRAWN (P-44 review follow-up, 22 Nov 2026): the drawing puts their notes behind the
             bell (Alerts · Notes) and shows More closed; the Notes door stays in More, as before, beside Decline */}
      ${portalNotesDoorHtml()}
      ${''/* ---- AND MORE COMES BACK, CARRYING THE COPIES (Young ruled 4 Oct
             2026: "for space limitations, in the home page, you will have to
             delete the export button and keep it under the more button as it
             is designed today") ----
             This REVERSES the 29 September decision that emptied it. That day
             Notes and Focus moved out of More onto the page and PDF and Word
             moved to a Copies card on Where we are, which left the menu with
             nothing in it, so it was switched off rather than left as an empty
             button. The argument then was sound and is no longer: nothing else
             wanted that column in September, and the shared page wants it now.

             NOTHING WAS WRITTEN FOR THIS. portalMoreMenuHtml has sat here in
             full the whole time — the same Export heading, the same two rows,
             the same wiring in wirePortalMore — with nobody calling it. This
             is turning something back on, and it is how the owner's own
             contract room has carried its copies all along. */}
      ${portalMoreMenuHtml()}
      ${''/* The same reading control the owner's bench carries — the
             counterparty is the customer, and squinting at 11px wording is
             not a seat-relative fact. The stepper is the shared component
             (rlSetDocType updates every mounted .redline-page, this embed
             included). */}
      ${''/* Their own overflow: a clean PDF, a Word file with the marks, and
             focus mode. See portalMoreMenuHtml for the six rows it deliberately
             does not carry. */}
      ${''/* THE MORE MENU HAS NO CALLER (29 Sep 2026): Notes and Focus left it
             for the page, and PDF and Word for the Copies card on Where we
             are, so nothing was left in it. portalMoreMenuHtml is kept. */}
      ${''/* ---- AND EVERY DEAL VERB, WHERE THE NAME BOX USED TO BE ----
             Send / Ready to sign / Decline / Share a read-only copy. They were
             a strip across the page under this row until the owner asked for
             that card to go so the contract could have the space (12 Aug 2026)
             — the second such move: it was a card at the FOOT of the page until
             11 Aug.

             THE SLOT MOVED, NOTHING ELSE DID. Same id, same builder
             (portalNegoFootHtml), same wiring funnel (wirePortalNegoFoot), so
             every refill site, portalSetBusy and f180 reach it exactly as
             before, and the signing screen's own #pt-nego-foot — a different
             page, inside its own card — is untouched. NEVER hidden: see the
             .pw-foot note in portalWorkbenchStyle for the week this bar spent
             as [hidden] and what that cost. */}
      ${''/* ---- HOW THE CONTRACT READS, ON ITS OWN LINE (owner-reported
             23 Aug 2026: "the redlined, as agreed and with changes should move
             to the highlighted area just like how it is in the negotiations
             page") ----
             Redlined / As agreed / With changes is the owner's own switch
             through the one shared builder (rlReadSegsHtml) — never a second
             copy — and their document renderer has always honoured the setting.
             It used to sit up among the identity row's controls; the deal verbs
             wrapped to a second line beneath and left that line empty on its
             left. So the two now share that line the way the negotiation page's
             control bar does: how you are READING on the left, what you can DO
             on the right.
             ONE ROW ELEMENT, so the pair cannot come apart: flex-basis:100%
             forces the break rather than relying on the identity row happening
             to wrap, which depended on how long the contract's name was.
             #pt-nego-foot keeps its id, its class and its builder — every
             refill site, portalSetBusy and f180's roll call reach it exactly as
             before; only its parent changed. */}
      <div id="pt-nego-foot" class="pw-foot"></div>
      ${out?`<span class="pol-pop-tools">${portalReadingBtnsHtml({ noHist:true })}${portalFocusBtnHtml()}${''/* P-44 review: History's
             Verify integrity and Export history moved here (the drawing's History has neither; this is their door) */}<button type="button" class="ui-btn pw-id-verb" data-pol-hist-act="export">${esc(i18t('ct_export_history'))}</button><button type="button" class="ui-btn pw-id-verb" data-pol-hist-act="verify">${esc(i18t('ct_hist_verify'))}</button></span></div>`:''}
      ${''/* ---- THE SECOND ROW IS THE NEGOTIATION PAGE'S CONTROL ROW (28 Sep
             2026, Mirror) ----
             The reading switch, then the key naming whose colour is whose (it
             was in the head of the change column on this page and on the
             control row on ours — rlCtlLegendHtml is that one builder), then at
             the right the two reading verbs and the text size. The deal verbs
             moved up beside the bell and More, where our acts sit. */}
      ${''/* ---- AND ITS LEFT END IS THE PAGE'S TABS (Young picked "Where we
             are", 29 Sep 2026) ----
             Where we are · Redlines · History, where the one-choice reading
             switch ("Redlined") stood: the Redlines tab IS that reading. What
             reads the contract (the key, Compare wording, the text size,
             Focus) is drawn on the Redlines tab only. */}
      <div class="pw-id-row2">
        ${portalTabsHtml()}
        ${out?`<span class="pw-id-sp"></span>${portalOutTopHtml()}`:`
        <span class="pw-rl-only">${window.rlCtlLegendHtml ? rlCtlLegendHtml(c, 'counterparty') : ''}</span>
        <span class="pw-id-sp"></span>
        <span class="pw-rl-only pw-rl-tools">
          ${portalReadingBtnsHtml({ noHist:true })}
          ${''/* the zoom moved onto the paper's own ground, top right
                 (owner, 11 Oct 2026): redlinePanesHtml draws it */}
          ${portalFocusBtnHtml()}
        </span>`}
      </div>
    </section>
    <div class="pw-notes">
      ${portalClosedBanner()}
      ${portalRevisedBanner()}
      ${portalRoundBanner(c,p)}
      ${handover}
    </div>
    <div class="pw-mount"><div id="pt-nego"></div>${''/* The other two tabs lie
           OVER the workbench, which stays mounted and laid out under them, so
           nothing the reader holds on the Redlines tab is lost by looking at
           where things stand. See portalSetTab. */}
      <div class="pw-pane" id="pt-where-pane" role="tabpanel" aria-labelledby="pt-tab-where" hidden></div>
      <div class="pw-pane" id="pt-hist-pane" role="tabpanel" aria-labelledby="pt-hist" hidden></div>
      <div class="pw-pane" id="pt-sign-pane" role="tabpanel" aria-labelledby="pt-tab-signing" hidden></div>${
      out?'<aside class="pol-side" id="pol-side" aria-label="'+esc(i18t('po_tab_where'))+'"></aside><div class="pol-foot" id="pol-foot"></div>':''}</div>
  </div>
  ${''/* The panel is a LAYER over the page, rendered beside .pw-page rather
         than inside the workbench mount — the embed rebuilds that mount on
         every change, and a panel inside it would close under a reader who
         had it open. */}
  ${portalAlertsShellHtml()}${portalNotesShellHtml()}`;
  portalAlertsStyle();
  /* The reading control: the stepper presses the shared rlSetDocType, which
     updates every mounted workbench root, this embed included. */
  if(window.rlWireTypeStep) rlWireTypeStep(root);
  /* The reading bar's own controls. They are rendered by portalCompareBar into
     this screen as well as the signing one, and were only ever WIRED on the
     signing screen — so on the negotiation link, which is where a reader most
     needs them, both buttons were dead markup. */
  document.getElementById('pt-compare')?.addEventListener('click',()=>openPortalVersionCompare(p));
  /* #pt-hist is the History TAB on this page, pressed through wirePortalTabs. */
  portalWireRevisedBanner(p);
  /* The shared component, wired exactly as the old page wired it. Same
     function, same options — this changes the room the workbench stands in,
     never the workbench. */
  wirePortalNego(c, p);
  /* ---- AND THE BELL, AFTER THE WORKBENCH ----
     Wired LAST, deliberately: two of its readings are taken off the page the
     workbench has just drawn — the Ready-to-sign button's own disabled gate,
     and the change cards it counts — so painting before the mount exists
     would read an empty page and hide a bell that should be lit. */
  wirePortalAlerts(c, p);
  /* Their overflow menu. After the header is on the page, and it wires its own
     rows plus one document-level listener that is armed exactly once — see
     wirePortalMore. The reading switch beside it needs no wiring at all: its
     presses are already delegated on `document` by the component. */
  wirePortalMore(c, p);
  /* Focus mode's Escape is the component's own, armed once, and it is what
     takes a reader back out of the mode this menu can now put them into. It is
     idempotent by design. */
  if(window.rlWireFocusKey) rlWireFocusKey();
  /* The tabs, LAST: "Waiting on you" is the bell's own rows, painted just
     above, and the landing tab is decided once per sitting. */
  wirePortalTabs(c, p);
  /* Polling is NOT started here. portalEntry owns it — it holds the token and
     the fetched envelope, which is what portalStartPolling actually takes.
     Starting it from the renderer passed the wrong arguments AND left a live
     interval behind on every render, which under the test harness is a node
     process that never exits. */
}

/* ---- THE NEW LOOK FOR PEOPLE OUTSIDE: THEIR NEGOTIATION PAGE (round 8, second half; the review room's drawing,
   behind the company's own setting, outsideLookOn) ----
   The black bar says whose view of what; the tabs underline; Download Word and More at the right, every verb of
   today's head kept under More (the bell, Notes, More's copies, Ready to sign, Decline, Share a read-only copy,
   Edit, Compare wording, Focus) — the same elements with their own ids and handlers, only gathered. On Redlines the
   change column steps aside for "Where we are" (dealStands, the one reading every party sees) and each ask of
   ours still waiting gets a numbered dot on the paper and a note beside it whose Accept · Counter · Reject press
   the column card's OWN verbs (POL_VERB) — nothing new is filed and nothing is sent. The foot bar's Send back
   presses the column's own postbox (portalPressSend). READS RAW: c.changes only, never negoChanges. */
function portalOutOn(){ return typeof window.outsideLookOn === 'function' && !!window.outsideLookOn(); }
const POL_VERB = { accept: id => `[data-nego-accept="${id}"]`, reject: id => `[data-nego-reject="${id}"]`,
  counter: id => `[data-rl-cp-editor-change="${id}"]`, undo: id => `[data-nego-undo="${id}"]` };
/* our asks this reader answers: still pending, or answered here and held (heldByMe / the decisions store) */
function portalOutAsks(c){
  return (c && Array.isArray(c.changes) ? c.changes : []).filter(x => x && x.authorSide === 'owner' && !x.withdrawn && !x.superseded
    && (x.status === 'pending' || x.heldByMe || PORTAL_NEGO_DECISIONS[x.id]));
}
function portalOutDecided(ch){ return !!(ch && (ch.heldByMe || PORTAL_NEGO_DECISIONS[ch.id])); }
function portalOutClause(ch){
  let l = String((ch && ch.clauseLabel) || '');
  try { if (l && window.clauseNameShown) l = clauseNameShown(l) || l; } catch (_) { globalThis.hatiQuiet?.('views/portal:portalOutClause', _);}
  return l.replace(/^(\d+(?:\.\d+)*)\.?\s+/, '§ $1 ');
}
function portalOutBarHtml(c, p, opts){
  const org = (p && p.org) || i18t('pt_the_sender');
  const mine = portalMyPartyName(p);
  const who = portalResponderName() || '';
  const t = (opts && opts.token) || (PORTAL_OPTS && PORTAL_OPTS.token) || '';
  const byCode = !!(t && portalTicket(t));
  return `<header class="pol-bar"><span class="pol-mark">HaTi</span>
    <span class="pol-what">${esc(i18t(mine ? 'pol_bar_what' : 'pol_bar_what_nm', { mine, name: c.name || i18t('reg_col_contract'), org }))}</span>
    ${''/* THE BELL IN THEIR BAR, AS DRAWN (P-44 review, 22 Nov 2026): it stood inside More's pop, hidden and 0 wide; now it
           is on the black bar beside their name, its count red, and it opens the panel with Alerts · Notes */}${portalBellHtml()}
    <span class="pol-who">${esc(who)}${who && byCode ? ' · ' : ''}${byCode ? esc(i18t('pol_by_code')) : ''}</span></header>`;
}
/* CLEAN · REDLINE AT THE TOP, AS DRAWN (P-44 review, 22 Nov 2026): on Redlines only, how the paper reads — Clean drops
   the marks, the dots and the notes beside it (a reading, per sitting; nothing is written); Redline · N shows them */
let _polClean = false;
function portalOutReadHtml(){
  const n = (_polCtx && portalOutAsks(_polCtx.c).length) || 0;
  return `<span class="pol-read" role="group" aria-label="${esc(i18t('ng_read_group'))}"><button type="button" class="pol-read-b${_polClean ? ' is-on' : ''}" data-pol-read="clean" aria-pressed="${_polClean}">${esc(i18t('int_red_clean'))}</button><button type="button" class="pol-read-b${_polClean ? '' : ' is-on'}" data-pol-read="red" aria-pressed="${!_polClean}">${esc(i18t('pol_read_red'))}${n ? ` \u00b7 ${n}` : ''}</button></span>`;
}
function portalOutTopHtml(){
  return `<span class="pol-top">${portalOutReadHtml()}<button type="button" class="pol-pill" data-pt-copy="word">${esc(i18t('pol_download_word'))}</button>
    <button type="button" class="pol-pill" id="pol-more" aria-haspopup="true" aria-expanded="false" aria-controls="pol-pop">${esc(i18t('pol_more'))}</button></span>`;
}
/* ONE ROAD ON THEIR SIDE (the owner, 8 Nov 2026: their pages as page views): the four stops every party may see,
   in the words of their Where we are tab (po_step_*): Shared · Negotiating · Agreed · Signed. Round 8's six stops
   (Arrive · Read · Fill …) named our own steps and are retired here (pol_rd_* stay inert in both books). */
const POL_ROAD = ['shared', 'negotiating', 'agreed', 'signed'];
function portalOutRoadHtml(D, mineMove){
  const at = D && D.executed ? 4 : D && D.agreed ? 2 : 1;
  return `<ol class="pol-road">${POL_ROAD.map((k, i) => `<li class="${i < at ? 'is-done' : i === at ? 'is-now' : ''}"><span class="pol-rd-dot" aria-hidden="true"></span>
    <span class="pol-rd-k">${esc(i18t('po_step_' + k))}</span>${i === at && mineMove != null ? `<span class="pol-rd-mv">${esc(mineMove ? i18t('pol_your_move') : i18t('pol_their_move'))}</span>` : ''}</li>`).join('')}</ol>`;
}
/* THE PANEL'S FACES (owner, 8 Nov 2026: "the redline cards just like in hati"): Redlines is the change column
   itself (#rl-side, the cards our own Redlines face draws, their seat), Where we are is the shared reading; Notes
   opens their notes, as the Notes chip does on our side. The face is a sitting's choice, never stored. */
let _polFace = 'red';
function portalOutFace(){ return _polFace === 'where' || _polFace === 'send' || _polFace === 'notes' ? _polFace : 'red'; }
/* THE PANEL'S HEAD (owner, 12 Nov 2026, reviewing their white page: "Fix 1 and 2"; REVERSES the 8 Nov drawing's
   "Redlines · Where we are · Notes"): ONE DOOR — Where we are is the page's own tab at the top, so the panel no longer
   repeats it (the panel still shows that summary by itself after Send back); and ONE COUNT PER PLACE — the top tab says
   how many answers are theirs ("Redlines · 1 answer for you"), the column's heading counts every card, so this tab
   carries no third number that disagreed with both. */
/* AS DRAWN (P-44 review, 22 Nov 2026): ONE segment, Changes N · Notes N — Notes turns THIS panel to their notes (the
   same notes panel the bell's Notes shows, rlChatPanelPaint on their seat: their rooms only, the server's wall), and
   under it the round and when our asks came */
function portalOutNotesN(){
  return (Array.isArray(PORTAL_OPTS && PORTAL_OPTS.messages) ? PORTAL_OPTS.messages : []).filter(m => m && !m.replyTo && !m.done && String(m.body || m.text || '').trim()).length;
}
function portalOutHeadHtml(c){
  const f = portalOutFace();
  const asks = portalOutAsks(c), theirs = (c && c.changes || []).filter(x => x && x.authorSide === 'counterparty' && x.status === 'pending' && !x.withdrawn && !x.superseded);
  const nC = asks.length + theirs.length, nN = portalOutNotesN();
  const org = (PORTAL_OPTS && PORTAL_OPTS.payload && PORTAL_OPTS.payload.org) || i18t('pt_the_sender');
  const newest = asks.map(x => x.createdAt || x.at || '').filter(Boolean).sort().pop();
  const day = newest ? (String(newest).slice(0, 10) === new Date().toISOString().slice(0, 10) ? i18t('pa_today') : portalShortDay(newest)) : '';
  const round = window.negoRound ? negoRound(c) : 1;
  const line = asks.length ? i18t('pol_rd_line', { n: round, org: portalOutShort(org), day }) : i18t('pol_rd_line_none', { n: round });
  const seg = (k, w, n) => `<button type="button" role="tab" class="pol-seg-b${(f === k || (k === 'red' && f !== 'notes')) ? ' is-on' : ''}" aria-selected="${f === k}" data-pol-face="${k}">${esc(w)} <span>${n}</span></button>`;
  return `<div class="pol-side-hd is-seg"><div class="pol-seg" role="tablist" aria-label="${esc(i18t('po_tab_redlines'))}">${seg('red', i18t('pol_seg_changes'), nC)}${PORTAL_OPTS && PORTAL_OPTS.token ? seg('notes', i18t('po_notes'), nN) : ''}</div></div>
    ${f === 'notes' ? '' : `<p class="pol-rd-line">${esc(line)}</p>`}`;
}
/* SEND BACK, IN THE PANEL (owner, 8 Nov 2026, the drawings' step 7): the check before send stands in the panel
   instead of a pop-up — who it goes to, what goes (portalSendLines, the one reading the pop-up listed), a message
   with it, and one button that sends through portalRespond with the check already made. Not yet puts it away. */
function portalOutSendHtml(c, p){
  const org = (p && p.org) || i18t('pt_the_sender');
  /* the reason rides in Notes on this side now (as ours), so "no reason given" is not said here */
  const none = ' — ' + i18t('po_send_no_reason');
  const lines = portalSendLines(p).map(l => l.endsWith(none) ? l.slice(0, -none.length) : l);
  const who = String((p && (p.sharedBy || p.from)) || '').trim();
  return `<div class="pol-side-in">${portalOutHeadHtml(c)}
    <div class="pol-side-body"><p class="pol-say">${esc(who ? i18t('pol_send_to_who', { who, org }) : i18t('pol_send_to', { org }))}</p>
      <h3 class="pol-h">${esc(i18t('pol_send_what'))}</h3>
      ${lines.length ? `<ul class="pol-open pol-send-list">${lines.map(l => `<li><span class="pol-o-v">${esc(l)}</span></li>`).join('')}</ul>` : `<p class="pol-small">${esc(i18t('pol_send_none'))}</p>`}
      <label class="pol-h pol-send-lab" for="pol-send-msg">${esc(i18t('pol_send_msg'))}</label>
      <textarea id="pol-send-msg" class="pol-send-msg" rows="3" placeholder="${esc(i18t('pol_send_msg_ph', { org }))}"></textarea></div>
    <div class="pol-side-ft pol-send-ft"><button type="button" class="pol-send pol-send-go" id="pol-send-go"${lines.length ? '' : ' disabled'}>${esc(i18t('pol_send_go', { org }))}</button>
      <span>${esc(i18t('pol_send_after', { org }))} <button type="button" class="ui-link" data-pol-face="red">${esc(i18t('pol_send_not_yet'))}</button></span></div></div>`;
}
function portalOutSideHtml(c, p){
  const org = (p && p.org) || i18t('pt_the_sender');
  const mine = portalMyPartyName(p) || i18t('pol_you');
  const seat = (p && p.party && p.party.id) || '';
  const D = typeof dealStands === 'function' ? dealStands(c, seat ? { seat } : undefined) : null;
  const asks = portalOutAsks(c), left = asks.filter(x => !portalOutDecided(x));
  const theirs = (c.changes || []).filter(x => x && x.authorSide === 'counterparty' && x.status === 'pending' && !x.withdrawn && !x.superseded);
  const say = D && D.executed ? i18t('pol_say_done')
    : left.length ? i18tn('pol_say_yours', left.length, { org, mine, n: left.length })
    : asks.length ? i18tn('pol_say_ready', asks.length, { org, n: asks.length })
    : theirs.length ? i18t('pol_say_theirs', { org }) : i18t('pol_say_none');
  const mineMove = D && D.executed ? null : (left.length || asks.length) ? true : theirs.length ? false : null;
  const open = [...asks, ...theirs];
  const seen = new Set();
  const openRows = open.filter(ch => { const k = String(ch.clauseId || ch.id); if (seen.has(k)) return false; seen.add(k); return true; }).map(ch => {
    const F = typeof rlPlainFigureOf === 'function' ? rlPlainFigureOf(ch) : null;
    const ours = ch.authorSide === 'owner';
    const v = F ? i18t(ours ? 'pol_open_offered' : 'pol_open_asked', { now: F.now, was: F.was, org })
      : i18t(ours ? 'pol_open_from' : 'pol_open_yours', { org });
    return `<li><span class="pol-o-k">${esc(portalOutClause(ch) || i18t('ds_a_clause'))}</span><span class="pol-o-v">${esc(v)}</span></li>`;
  }).join('');
  const agreed = D ? (D.settledPoints || []).filter(x => x && x.settled && x.clause) : [];
  const last = agreed.map(x => x.at).filter(Boolean).sort().pop();
  const agreedRow = agreed.length ? `<li><span class="pol-o-k">${esc(agreed.map(x => portalOutClause({ clauseLabel: x.clause }).replace(/^§ (\S+).*$/, '§ $1')).join(' · '))}</span>
    <span class="pol-o-v">${esc(last ? i18t('pol_agreed_on', { when: portalDayWords(last) }) : i18t('pol_agreed'))}</span></li>` : '';
  /* WHAT WE TURNED DOWN, WITH OUR REASON (16 Nov 2026, #762): the reply travels to them by rule (the clause panel drew
     it, hidden in this look) — said here, on the clause, in our words */
  let NC = c; try { NC = (p && typeof portalNegoContract === 'function') ? (portalNegoContract(p) || c) : c; } catch (_){ globalThis.hatiQuiet?.('views/portal:portalOutSideHtml', _); NC = c; }
  const refused = ((NC && NC.changes) || c.changes || []).filter(x => x && x.authorSide === 'counterparty' && x.status === 'rejected' && !x.withdrawn && String(x.reply || '').trim())
    .map(ch => `<li><span class="pol-o-k">${esc(portalOutClause(ch) || i18t('ds_a_clause'))}</span><span class="pol-o-v">\u201c${esc(String(ch.reply).trim())}\u201d</span></li>`).join('');
  return `<div class="pol-side-in">${portalOutHeadHtml(c)}
    <div class="pol-side-body"><p class="pol-say">${esc(say)}</p>${portalOutRoadHtml(D, mineMove)}
      ${openRows ? `<h3 class="pol-h">${esc(i18t('pol_still_open'))}</h3><ul class="pol-open">${openRows}</ul>` : ''}
      ${agreedRow ? `<h3 class="pol-h">${esc(i18t('pol_agreed_h'))}</h3><ul class="pol-open">${agreedRow}</ul>` : ''}
      ${refused ? `<h3 class="pol-h">${esc(i18t('pol_refused_h'))}</h3><ul class="pol-open">${refused}</ul>` : ''}
      <p class="pol-small">${esc(i18t('pol_both_see'))}</p></div>
    <div class="pol-side-ft">${PORTAL_OPTS && PORTAL_OPTS.token
      ? `${esc(i18t('pol_questions', { org }))} <button type="button" class="ui-link" data-pt-where-notes>${esc(i18t('pol_reply_box'))}</button>.`
      : esc(i18t('pol_questions_none', { org }))}</div></div>`;
}
function portalOutFootHtml(c, p){
  const org = (p && p.org) || i18t('pt_the_sender');
  const asks = portalOutAsks(c), done = asks.filter(portalOutDecided).length;
  const box = document.getElementById('nego-send-decisions');
  const can = !!(box && !box.disabled) && !portalReadOnly();
  /* SEND BACK SAYS WHY IT WAITS (beta test, 1 Dec 2026: "Send back · 0 of 1" looked ready, did nothing and said nothing).
     Until there is something to send, the line beside it names what is owed first, and the button keeps its place but
     wears the grey of a waiting button: a press takes the reader to that change (portalOutSendWhy). */
  const busy = !!(box && box.disabled && box.dataset && box.dataset.busy) || !!(document.querySelector('#pol-send-go[disabled]'));
  const why = can || busy || portalReadOnly() ? '' : portalOutSendWhy(c, org);
  /* ASK {ORG} A QUESTION (owner's yes, 1 Dec 2026): the other side has no Jambo; this opens the Notes they already have, on
     the room {org} reads (portalOpenNotes → rlNpRoomNow), never a second way to send. */
  const ask = !portalReadOnly() && PORTAL_OPTS && PORTAL_OPTS.token && !PORTAL_OPTS.superseded;
  return `<span class="pol-ft-say${why ? ' is-why' : ''}">${esc(why || i18t('pol_foot_say', { org }))}</span>
    ${ask ? `<button type="button" class="pol-pill" id="pol-ask">${esc(i18t('pol_ask_org', { org: portalOutShort(org) }))}</button>` : ''}
    <button type="button" class="pol-pill" id="pol-later"${portalReadOnly() ? ' disabled' : ''}>${esc(i18t('pol_later'))}</button>
    <button type="button" class="pol-send${why ? ' is-waiting' : ''}" id="pol-send"${can ? '' : (why ? ` aria-disabled="true" title="${esc(why)}"` : ' disabled')}>${esc(i18t('pol_send_back', { n: done, of: asks.length }))}</button>`;
}
/* what Send back waits for, in words: the first of {org}'s changes not yet answered, else nothing of theirs yet */
function portalOutSendWhy(c, org){
  const left = portalOutAsks(c).filter(x => !portalOutDecided(x));
  if (left.length) return i18t(left.length === 1 ? 'pol_send_why_first' : 'pol_send_why_many', { org, clause: portalOutClause(left[0]) || i18t('ds_a_clause'), n: left.length });
  return i18t('pol_send_why_none', { org });
}
/* the dots and the notes beside the paper: painted after the workbench, never into the record */
function portalOutPaintNotes(c, p){
  const host = document.getElementById('pt-nego'); if (!host) return 0;
  host.querySelectorAll('.pol-dot, .pol-note').forEach(e => e.remove());
  const zoom = host.querySelector('.rl-zoom'), paper = zoom && zoom.querySelector('.rl-paper');
  if (!zoom || !paper){ host.classList.remove('has-pol-notes'); return 0; }
  /* the paper gives way only while notes stand beside it (the CSS reads this class); set before any note is placed, as
     the notes are placed off the paper's own edge */
  host.classList.toggle('has-pol-notes', portalOutAsks(c).some(ch => paper.querySelector(`section[data-nego-card-anchor~="${(window.CSS && CSS.escape) ? CSS.escape(ch.id) : String(ch.id).replace(/"/g, '\\"')}"] .nego-body`)));
  const org = (p && p.org) || i18t('pt_the_sender');
  const css = v => (window.CSS && CSS.escape) ? CSS.escape(v) : String(v).replace(/"/g, '\\"');
  let n = 0, floor = 0;
  for (const ch of portalOutAsks(c)){
    const sec = paper.querySelector(`section[data-nego-card-anchor~="${css(ch.id)}"]`);
    const body = sec && sec.querySelector('.nego-body'); if (!body) continue;
    n++;
    const dot = document.createElement('span');
    dot.className = 'pol-dot'; dot.setAttribute('contenteditable', 'false'); dot.setAttribute('data-pol-dot', ch.id); dot.textContent = String(n);
    const ins = body.querySelectorAll('ins');
    if (ins.length) ins[ins.length - 1].after(dot);
    else { const bl = body.querySelectorAll('p, li'); (bl.length ? bl[bl.length - 1] : body).appendChild(dot); }
    const F = typeof rlPlainFigureOf === 'function' ? rlPlainFigureOf(ch) : null;
    const why = String((window.negoReasonOf ? negoReasonOf(ch) : ch.why) || '').trim();
    const dec = portalOutDecided(ch) ? ((PORTAL_NEGO_DECISIONS[ch.id] || {}).status || ch.status) : '';
    const live = !portalReadOnly();
    const act = (k, w) => host.querySelector(POL_VERB[k](css(ch.id))) ? `<button type="button" class="ui-link" data-pol-act="${k}" data-pol-id="${esc(ch.id)}">${esc(w)}</button>` : '';
    /* AS DRAWN (P-44 review, 22 Nov 2026): "Highland asks 45 days", who wrote it and when under it; a decision held here
       says so on the note, its Undo beside it. KEPT, THOUGH NOT DRAWN (review follow-up, 22 Nov 2026): an undecided
       note keeps its Accept · Counter · Reject — each presses the card's own verb (POL_VERB), so it is the same door
       beside the words, and Counter is the one way from the paper to the clause page */
    const acts = !live ? '' : dec
      ? `<span class="pol-nt-dec">${esc(i18t(dec === 'rejected' ? 'pol_dec_rejected' : 'pol_dec_accepted'))}</span>${act('undo', i18t('pol_undo')) ? ' · ' + act('undo', i18t('pol_undo')) : ''}`
      : [act('accept', i18t('ng_accept')), act('counter', i18t('pol_counter')), act('reject', i18t('ng_reject'))].filter(Boolean).join('');
    void why;
    const short = portalOutShort(org);
    const at = ch.createdAt || ch.at || '';
    const when = at ? (String(at).slice(0, 10) === new Date().toISOString().slice(0, 10) ? i18t('pa_today') : portalShortDay(at)) : '';
    const byLine = [String(ch.author || '').trim(), when].filter(Boolean).join(' \u00b7 ');
    const note = document.createElement('div');
    note.className = 'pol-note' + (dec ? ' is-dec' : ''); note.setAttribute('data-pol-note', ch.id);
    note.innerHTML = `<span class="pol-nt-n">${n}</span><div class="pol-nt-b"><div class="pol-nt-t">${esc(F ? i18t('pol_note_asks_fig', { org: short, now: F.now }) : i18t('pol_note_asks_cl', { org: short, clause: portalOutClause(ch) || i18t('ds_a_clause') }))}</div>${
      byLine ? `<div class="pol-nt-q">${esc(byLine)}</div>` : ''}${acts ? `<div class="pol-nt-a">${acts}</div>` : ''}</div>`;
    zoom.appendChild(note);
    const left = paper.offsetLeft + paper.offsetWidth + 24;
    note.style.left = left + 'px';
    const sc = host.querySelector('#nego-scroll-work'), room = Math.min(zoom.clientWidth, sc ? sc.clientWidth - (zoom.offsetLeft || 0) : zoom.clientWidth);
    note.style.width = Math.max(120, Math.min(260, room - left - 16)) + 'px';
    const zr = zoom.getBoundingClientRect(), dr = dot.getBoundingClientRect();
    const top = Math.max(floor, Math.round(dr.top - zr.top - 6));
    note.style.top = top + 'px';
    floor = top + note.offsetHeight + 12;
  }
  return n;
}
/* PROPOSE A CHANGE (owner, 8 Nov 2026): pointing at a clause shows one quiet door beside it, in the notes' column; it
   opens the same clause page Counter opens (the workbench's own _rlOpenEditor), typing ready. One element, moved. */
function portalOutPropose(sec){
  const host = document.getElementById('pt-nego'); if (!host || portalReadOnly() || !PORTAL_OPTS || !PORTAL_OPTS.token) return;
  const zoom = host.querySelector('.rl-zoom'), paper = zoom && zoom.querySelector('.rl-paper'); if (!zoom || !paper) return;
  let b = zoom.querySelector('.pol-propose');
  if (!sec){ if (b) b.hidden = true; return; }
  const id = sec.getAttribute('data-clause'); if (!id || id === 'front') return;
  if (!b){ b = document.createElement('button'); b.type = 'button'; b.className = 'pol-propose ui-link'; b.setAttribute('contenteditable', 'false'); zoom.appendChild(b); }
  let name = ''; try { const h = sec.querySelector('h1, h2, h3, h4, .nego-head, .clause-head'); name = h ? h.textContent.replace(/\s+/g, ' ').trim() : ''; } catch (_){ globalThis.hatiQuiet?.('views/portal:portalOutPropose', _);}
  b.textContent = i18t(name ? 'pol_propose_on' : 'pol_propose', { clause: name });
  b.setAttribute('data-pol-propose', id);
  const zr = zoom.getBoundingClientRect(), sr = sec.getBoundingClientRect();
  b.style.left = (paper.offsetLeft + paper.offsetWidth + 24) + 'px';
  b.style.top = Math.max(0, Math.round(sr.top - zr.top)) + 'px';
  b.hidden = false;
}
/* the lit card's note wears its shade: read off the card our own code lit (.is-linked), never a second choice */
function portalOutSyncLink(){
  const lit = document.querySelector('#pt-nego #rl-side .rl-card.is-linked');
  const id = lit && lit.getAttribute('data-nego-card');
  document.querySelectorAll('#pt-nego .pol-note').forEach(n => n.classList.toggle('is-linked', !!id && n.getAttribute('data-pol-note') === id));
}
let _polCtx = null;
/* MORE ▾ ON A CARD, AS DRAWN (P-44 review, 22 Nov 2026): the card shows the clause, who and when, the words and its three
   verbs; why we asked folds under More ▾ (the same line, our reason as it travelled) — one press opens it, again closes */
function portalOutCardMore(){
  document.querySelectorAll('#pt-nego #rl-side [data-nego-card]').forEach(card => {
    const why = card.querySelector('.rl-card-whyq'), verbs = card.querySelector('.rl-card-verbs');
    if (!why || !verbs || verbs.querySelector('.pol-more')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pol-more'; b.setAttribute('aria-expanded', 'false');
    b.textContent = i18t('pol_card_more') + ' \u25be'; verbs.appendChild(b);
  });
}
/* the side panel for the tab in front: Redlines' faces (the cards' head, Send back, Notes), Where we are's and Signing's
   own (P-44 review); History has none, as drawn */
function portalOutPaintSide(c, p){
  const side = document.getElementById('pol-side'); if (!side) return;
  const pg = document.getElementById('pw-page');
  const tab = (pg && pg.dataset.ptTab) || _ptTab;
  if (tab === 'where'){ side.innerHTML = portalOutWhereSideHtml(c, p); if (pg) pg.setAttribute('data-pol-shows', 'page'); return; }
  if (tab === 'signing'){ side.innerHTML = portalOutSignSideHtml(c, p); if (pg) pg.setAttribute('data-pol-shows', 'page'); return; }
  if (portalOutFace() === 'notes'){
    if (!side.querySelector('#pol-notes-body')) side.innerHTML = `<div class="pol-side-in">${portalOutHeadHtml(c)}<div class="pol-side-body pol-notes-in" id="pol-notes-body"></div></div>`;
    else { const hd = side.querySelector('.pol-side-hd'); if (hd) hd.outerHTML = portalOutHeadHtml(c); }
    const host = side.querySelector('#pol-notes-body');
    if (host && window.rlChatPanelPaint && !host.contains(document.activeElement)){ try { rlChatPanelPaint(host, c, portalNotesOpts()); } catch (_){ globalThis.hatiQuiet?.('views/portal:portalOutPaintSide', _);} }
    if (pg) pg.setAttribute('data-pol-shows', 'notes'); return;
  }
  if (!(portalOutFace() === 'send' && side.querySelector('#pol-send-msg') === document.activeElement))
    side.innerHTML = portalOutFace() === 'send' ? portalOutSendHtml(c, p) : portalOutSideHtml(c, p);
  if (pg) pg.setAttribute('data-pol-shows', portalOutFace());
}
function portalOutPaint(c, p){
  if (!portalOutOn()) return;
  _polCtx = { c, p };
  const foot = document.getElementById('pol-foot');
  portalOutPaintSide(c, p);
  if (foot) foot.innerHTML = portalOutFootHtml(c, p);
  portalOutPaintNotes(c, p);
  portalOutCardMore();
  requestAnimationFrame(() => { portalOutPaintNotes(c, p); portalOutSyncLink(); });
  const red = document.getElementById('pt-tab-redlines');
  if (red){ const left = portalOutAsks(c).filter(x => !portalOutDecided(x)).length;
    red.innerHTML = `${esc(i18t('po_tab_redlines'))}${left ? ` <span class="pol-tab-n" aria-label="${esc(i18tn('pol_tab_redlines', left, { n: left }))}">${left}</span>` : ''}`; }
  const rd = document.querySelector('.pol-top .pol-read'); if (rd) rd.outerHTML = portalOutReadHtml();
  const ng = document.getElementById('pt-nego'); if (ng) ng.classList.toggle('pol-clean', _polClean);
}
/* one listener, at load: the More pop, the notes' presses (the card's own verbs), Save for later, Send back */
if (typeof document !== 'undefined' && !document._polWired){
  document._polWired = true;
  document.addEventListener('click', ev => {
    const t = ev.target; if (!t || !t.closest || !portalOutOn()) return;
    if (t.closest('#pt-nego')) setTimeout(portalOutSyncLink, 0);
    const pop = document.getElementById('pol-pop'), more = document.getElementById('pol-more');
    if (t.closest('#pol-more')){ ev.preventDefault(); const open = pop && pop.hidden; if (pop) pop.hidden = !open; more.setAttribute('aria-expanded', open ? 'true' : 'false'); return; }
    if (pop && !pop.hidden && !t.closest('#pol-pop') && !t.closest('#pt-alerts') && !t.closest('.pt-more-menu')){ pop.hidden = true; if (more) more.setAttribute('aria-expanded', 'false'); }
    const a = t.closest('[data-pol-act]');
    if (a){ ev.preventDefault(); const k = a.dataset.polAct, id = a.dataset.polId;
      const css = v => (window.CSS && CSS.escape) ? CSS.escape(v) : v;
      const b = document.querySelector('#pt-nego ' + POL_VERB[k](css(id)));
      if (b && !b.disabled) b.click(); return; }
    const pr = t.closest('[data-pol-propose]');
    if (pr){ ev.preventDefault(); const host = document.getElementById('pt-nego'); const id = pr.getAttribute('data-pol-propose'); pr.hidden = true;
      if (host && typeof host._rlOpenEditor === 'function' && id) host._rlOpenEditor(id, { typing: true }); return; }
    const fc = t.closest('[data-pol-face]');
    if (fc){ ev.preventDefault(); const k = fc.dataset.polFace; _polFace = k === 'where' || k === 'notes' ? k : 'red'; if (_polCtx) portalOutPaint(_polCtx.c, _polCtx.p); return; }
    const ha = t.closest('[data-pol-hist-act]');
    if (ha){ ev.preventDefault(); const k = ha.getAttribute('data-pol-hist-act'); const pop2 = document.getElementById('pol-pop'); if (pop2) pop2.hidden = true;
      portalSetTab('history'); setTimeout(() => { const b = document.querySelector('#pt-hist-pane #ht-' + (k === 'verify' ? 'verify' : 'export')); if (b) b.click(); }, 0); return; }
    const mo = t.closest('#pt-nego .pol-more');
    if (mo){ ev.preventDefault(); ev.stopPropagation(); const card = mo.closest('[data-nego-card]'); const on = !card.classList.contains('pol-more-open'); card.classList.toggle('pol-more-open', on); mo.setAttribute('aria-expanded', String(on)); return; }
    const rdb = t.closest('[data-pol-read]');
    if (rdb){ ev.preventDefault(); _polClean = rdb.getAttribute('data-pol-read') === 'clean'; if (_polCtx) portalOutPaint(_polCtx.c, _polCtx.p); return; }
    const pg = t.closest('[data-pol-go]');
    if (pg){ ev.preventDefault(); _polFace = 'red'; portalSetTab(pg.getAttribute('data-pol-go')); return; }
    const wk = t.closest('[data-pol-w-k]');
    if (wk){ ev.preventDefault(); const k = wk.getAttribute('data-pol-w-k'); _polWhereK = k === 'settled' || k === 'duties' ? k : 'open'; portalPaintWhere(); return; }
    const wdc = t.closest('[data-pol-wd-chip]');
    if (wdc){ ev.preventDefault(); const k = wdc.getAttribute('data-pol-wd-chip'); _polWdChip = _polWdChip === k && k !== 'all' ? 'all' : k; portalPaintWhere(); return; }
    const wda = t.closest('[data-pol-wd-ans]');
    if (wda && !wda.disabled){ ev.preventDefault(); Promise.resolve(portalDutyAnswer(wda.getAttribute('data-pol-wd-ans'), wda.getAttribute('data-v') || 'yes')).catch(err => globalThis.hatiQuiet?.('views/portal:load (1)', err)); return; }
    const nt = t.closest('.pol-note');
    if (nt && !t.closest('button, a')){ const id = nt.getAttribute('data-pol-note');
      const css = v => (window.CSS && CSS.escape) ? CSS.escape(v) : v;
      const card = id && document.querySelector(`#pt-nego #rl-side [data-nego-card="${css(id)}"]`);
      if (card){ if (portalOutFace() !== 'red'){ _polFace = 'red'; if (_polCtx) portalOutPaint(_polCtx.c, _polCtx.p); }
        card.click(); try { card.scrollIntoView({ block: 'nearest' }); } catch (_){ globalThis.hatiQuiet?.('views/portal:load (2)', _);} }
      return; }
    if (t.closest('#pol-ask')){ ev.preventDefault();
      /* the question goes to {org}: their shared room, whatever room was last chosen; Alerts make way (portalPanelTab) */
      try { const x = _polCtx && _polCtx.c; const ext = x && window.negoNoteRoomList ? negoNoteRoomList(x, portalNotesOpts(), 'counterparty').find(r => r.external) : null;
        if (ext && window.rlNpSetRoom) rlNpSetRoom(ext.key); } catch (_){ globalThis.hatiQuiet?.('views/portal:load (3)', _);}
      if (typeof portalPanelTab === 'function') portalPanelTab('notes'); else portalOpenNotes({});
      return; }
    /* SAVE BEFORE YOU MOVE ON: a clause still being typed in holds Send back's panel too (the send itself is held in
       portalRespond, the one gate) */
    if (t.closest('#pol-send, #pol-send-go') && typeof window.rlInlineDirty === 'function' && rlInlineDirty()){ ev.preventDefault();
      if (typeof toast === 'function') toast(i18t('ng_inline_finish_first'), 'warn'); return; }
    if (t.closest('#pol-send[aria-disabled="true"]')){ ev.preventDefault();
      const left = _polCtx ? portalOutAsks(_polCtx.c).filter(x => !portalOutDecided(x)) : [];
      if (left.length){ if (portalOutFace() !== 'red'){ _polFace = 'red'; portalOutPaint(_polCtx.c, _polCtx.p); } portalGoToChange(left[0].id); }
      else if (typeof toast === 'function') toast(t.closest('#pol-send').getAttribute('title') || '', 'warn');
      return; }
    if (t.closest('#pol-send')){ ev.preventDefault(); _polFace = 'send'; if (_polCtx) portalOutPaint(_polCtx.c, _polCtx.p);
      setTimeout(() => { const m = document.getElementById('pol-send-msg'); if (m) try { m.focus({ preventScroll: true }); } catch (_){ globalThis.hatiQuiet?.('views/portal:load (4)', _);} }, 0); return; }
    if (t.closest('#pol-send-go')){ ev.preventDefault(); const b = t.closest('#pol-send-go'); if (b.disabled || !_polCtx) return;
      const msg = String((document.getElementById('pol-send-msg') || {}).value || '').trim();
      b.disabled = true;
      Promise.resolve(portalRespond(_polCtx.p, 'decisions', { checked: true, comment: msg })).finally(() => {
        _polFace = 'where'; if (_polCtx && portalOutOn()) portalOutPaint(_polCtx.c, _polCtx.p); }).catch(err => globalThis.hatiQuiet?.('views/portal:load (5)', err));
      return; }
    if (t.closest('#pol-later')){ ev.preventDefault(); portalSaveHeld();
      const org = (PORTAL_OPTS && PORTAL_OPTS.payload && PORTAL_OPTS.payload.org) || i18t('pt_the_sender');
      if (typeof toast === 'function') toast(i18t('pol_later_done', { org }), 'ok'); }
  });
  /* THE PROPOSE DOOR STAYS WHERE IT WAS PUT (beta test, 1 Dec 2026): it moves to the clause pointed at and stays there
     while the pointer crosses the margin towards it (it used to hide the moment the pointer left the clause, so it could
     not be reached). A press or a touch on a clause puts it there too, so a tablet shows it. */
  document.addEventListener('mouseover', ev => {
    const t = ev.target; if (!t || !t.closest || !portalOutOn()) return;
    if (t.closest('.pol-propose')) return;
    const sec = t.closest('#pt-nego .rl-zoom > .rl-paper section[data-clause]');
    /* pointing moves the door only: the reader's clause is what they press or highlight, never what the pointer crossed
       on its way up to Edit */
    if (sec) portalOutPropose(sec);
  });
  document.addEventListener('pointerdown', ev => {
    const t = ev.target; if (!t || !t.closest) return;
    const sec = t.closest('#pt-nego .rl-paper section[data-clause]');
    if (!sec) return;
    portalReaderClauseSet(sec.getAttribute('data-clause'));
    if (portalOutOn() && sec.closest('.rl-zoom > .rl-paper')) portalOutPropose(sec);
  });
  /* the notes stand beside the paper as laid out NOW: redrawn when Redlines comes into view and when the window changes */
  let _polRz = 0;
  if (typeof window.addEventListener === 'function') window.addEventListener('resize', () => { clearTimeout(_polRz); _polRz = setTimeout(() => { if (_polCtx && portalOutOn()) portalOutPaintNotes(_polCtx.c, _polCtx.p); }, 120); });
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    const pop = document.getElementById('pol-pop');
    if (pop && !pop.hidden){ pop.hidden = true; const m = document.getElementById('pol-more'); if (m){ m.setAttribute('aria-expanded', 'false'); m.focus(); } }
  });
}

/* ---- W7: THE WAITING PAGE A DORMANT SIGNING LINK OPENS TO ----
   A bound link before its turn serves no contract at all — the server answers
   a `dormant` envelope instead of a payload, so there is nothing on this page
   to hide and nothing on it to press. It is deliberately NOT the gone/expired
   card: the link is real and will work, and a signer told "invalid link"
   phones the sender, while one told "you are after the MD" waits — or chases
   the right person. The page keeps polling and comes alive by itself the
   moment the turn arrives. */
function renderShareDormant(d, opts={}){
  PORTAL_MODE=true; PORTAL_OPTS=opts;
  const root=document.getElementById('share-root');
  document.getElementById('app-shell').classList.add('hidden');
  const who = d.waitingOnParty==='counterparty'
    ? `<strong>${esc(d.waitingOn||'an earlier signer')}</strong> signs before you on the agreed order`
    : `${esc(d.org||'the sender')}'s own signatures are not yet complete`;
  root.innerHTML=`<div id="pt-dormant" style="min-height:100vh;display:grid;place-items:center;background:var(--color-bg);padding:0 var(--s-4);">
    <div style="background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-lg);border-radius:var(--radius);padding:var(--s-8);text-align:center;max-width:26rem;">
      <div style="color:var(--st-amber-dot);margin-bottom:var(--s-3);display:flex;justify-content:center;">${icon('clock','w-8 h-8')}</div>
      <h1 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:20px;color:var(--color-text);margin:0;">${i18t('po_not_your_turn')}</h1>
      <p style="font-size:var(--t-body);color:var(--color-neutral-700);margin-top:var(--s-2);line-height:1.6;">This is your personal signing link${d.contractName?` for <strong>“${esc(d.contractName)}”</strong>`:''}${d.org?` from ${esc(d.org)}`:''}${d.order&&d.total?` — you are signer ${d.order} of ${d.total}`:''}. ${who}.</p>
      <p style="font-size:var(--t-meta);color:var(--color-neutral-600);margin-top:10px;line-height:1.6;">Keep this link. This page checks automatically and will come alive the moment it is your turn — nothing is needed from you until then.${d.expiresAt?` The link expires on ${esc(portalDayWords(d.expiresAt))}.`:''}</p>
    </div></div>`;
}

/* ---------- THE HISTORY LINK'S WHOLE SCREEN ----------
   Not a modal over an empty page: the history IS the page here, so closing it
   would have to close nothing. The timeline itself is the product's own
   component (negoTimelineScreenHtml), the same one both seats already read, so
   there is one history in this product and not a second one written for
   outsiders — which is what would drift.

   What differs from the owner's copy is the DATA, not the screen, and the
   server decided it: historyPayload carries the changes and the round shape
   and leaves the agreement, the uploaded file and the round baselines behind.
   Nothing on this page can leak the document, because the document was never
   sent to it.

   Verify integrity and Export history are wired the same way the owner's modal
   wires them, against the same functions. A reader with no account can check
   the record has not been altered, which is the point of handing somebody a
   history rather than a paragraph claiming what it says. */
function renderShareHistory(p, opts={}){
  PORTAL_MODE=true; PORTAL_OPTS=opts; PORTAL_OPTS.payload=p;
  const root=document.getElementById('share-root');
  document.getElementById('app-shell')?.classList.add('hidden');
  const c=portalNegoContract(p);
  const org=(p&&p.org)||'the sender';
  const expires=opts.share&&opts.share.expiresAt
    ? ` &middot; ${esc(i18t('po_link_open_until',{when:portalDayWords(opts.share.expiresAt)}))}` : '';
  const paint=()=>{
    root.innerHTML=`
      <div style="min-height:100vh;background:var(--color-bg);padding:14px var(--s-4) 28px;">
        <div style="max-width:860px;margin:0 auto;display:flex;flex-direction:column;gap:10px;">
          <section style="display:flex;align-items:center;gap:11px;background:var(--color-surface);
            border:1px solid var(--color-divider);border-radius:var(--radius);padding:9px 14px;box-shadow:var(--shadow-sm);">
            <span style="width:30px;height:30px;flex:none;border-radius:var(--radius);background:var(--color-accent);
              color:#fff;display:grid;place-items:center;font-family:var(--font-mono);font-weight:var(--w-strong);font-size:var(--t-body);">HT</span>
            <span style="min-width:0">
              <span style="display:block;font-family:var(--font-heading);font-weight:var(--w-strong);font-size:16px;
                white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.name||'Contract')}</span>
              <span style="display:block;font-size:var(--t-label);color:var(--color-neutral-600);font-family:var(--font-mono);
                white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${window.refHtml?refHtml(c):esc(c.id||'')}${
                portalWithNames(c)?` &middot; with ${esc(portalWithNames(c))}`:''} &middot; shared by ${esc(p.sharedBy||org)}${expires}</span>
            </span>
          </section>
          ${''/* Says what this link is BEFORE the reader starts looking for the
                 contract on it. A record with no document is a surprise worth
                 spending two lines on. */}
          <div class="rl-wall" role="status"><span class="rl-wall-ic">${(window.markHtml ? markHtml('scroll') : '')}</span><span>
            <b>${i18t('po_record_not_contract')}</b> Every change proposed on
            ${esc((window.contractRef?contractRef(c):c.id)||'this contract')}, in the order it happened, with what was decided. This link
            is read-only and the agreement itself does not travel with it &mdash; there is nothing
            here to answer or sign.</span></div>
          <div style="background:var(--color-surface);border:1px solid var(--color-divider);
            border-radius:var(--radius);box-shadow:var(--shadow-sm);overflow:hidden;">
            ${''/* The seat is the ONE thing this page says differently: the
                   Side filter reads "Ours"/"Theirs" from THEIR chair, so
                   'owner' is labelled Theirs here. Nothing else about the
                   component changes, and no event's side value moves. */}
            <div id="pt-hist-mount"></div>
          </div>
        </div>
      </div>`;
    /* The screen and its wiring are ONE function with the negotiation
       page's History tab (portalHistoryScreen); the filters repaint the mount,
       never the page. */
    portalHistoryScreen(document.getElementById('pt-hist-mount'), c);
  };
  paint({});
}

/* ============================================================
   CHECK IT IS YOU — the code at the door (idea 8, 4 Oct 2026)
   ============================================================
   Young picked "The guest list": several named people per party, each with
   their own link AND THEIR OWN CODE. This is the screen the code is typed on.

   THERE IS NOTHING OF THE DEAL ON IT, and that is not a design choice — the
   server refused the payload, so this page has not been given the contract to
   show. A screen that hid what it was holding could be skipped; this one has
   nothing to skip to.

   IT NAMES THE INBOX WITHOUT GIVING IT AWAY (the server's own mask), so the
   holder knows which account to open and a stranger learns no address.

   AND IT SAYS WHAT IT IS FOR, once: a link addressed to a person, checked. No
   account to make, nothing to remember, and twenty minutes before the code
   runs out — which is said rather than discovered. */
function portalCodeScreen(token, d){
  const root=document.getElementById('share-root')||document.body;
  const to=(d&&d.to)||'';
  /* NO EMAIL, SO THE CODE WAITS WITH THE SENDER (8 Oct 2026): the page says
     who to ask rather than claiming it was sent. */
  const noMail=!!(d&&d.emailConfigured===false);
  const asker=(d&&d.sharedBy)||i18t('pt_the_sender');
  /* THE OUTSIDE LOOK (owner, 8 Nov 2026: their pages as page views): the expired page's own frame — the black bar
     saying whose link it is, then a quiet column, nothing boxed. Same ids, same wiring below. */
  const out=typeof window.outsideLookOn==='function' && window.outsideLookOn();
  const org=(d&&d.org)||asker;
  root.innerHTML=`${out?`<div class="pnl-wrap pt-code-out"><header class="pnl-bar"><b>HaTi</b><span>${esc(i18t('pnl_bar_from',{ org }))}</span><span class="pnl-sp"></span><span>${esc(i18t('pnl_not_signed'))}</span></header>`:''}<div class="pt-code-wrap"><div class="pt-code">
    <p class="pt-code-brand">HaTi</p>
    <h1>${esc(i18t('po_code_title'))}</h1>
    <p class="pt-code-sub" id="pt-code-sub">${esc(noMail?i18t('po_code_sub_ask',{who:asker}):to?i18t('po_code_sub',{to}):i18t('po_code_sub_plain'))}</p>
    <div class="pt-code-row">
      <input id="pt-code-in" inputmode="numeric" autocomplete="one-time-code" maxlength="6"
        aria-label="${esc(i18t('po_code_title'))}" placeholder="000000">
      <button type="button" id="pt-code-go" class="ui-btn ui-btn-primary">${esc(i18t('po_code_go'))}</button>
    </div>
    <p class="pt-code-say" id="pt-code-say" role="status"></p>
    <button type="button" id="pt-code-send" class="ui-link">${esc(i18t('po_code_send'))}</button>
    <p class="pt-code-fine">${esc(i18t('po_code_fine'))}</p>
  </div></div>${out?'</div>':''}
  <style>
    .pt-code-wrap{min-height:100vh;display:grid;place-items:center;background:var(--color-bg);padding:24px;}
    .pt-code{background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius-lg);
      box-shadow:var(--shadow-sm);padding:28px 30px;max-width:420px;width:100%;}
    .pt-code-brand{margin:0 0 18px;font-size:var(--t-micro);color:var(--color-quiet);}
    .pt-code h1{margin:0 0 6px;font-family:var(--font-heading);font-size:var(--t-page);font-weight:var(--w-strong);}
    .pt-code-sub{margin:0 0 18px;font-size:var(--t-body);color:var(--color-neutral-700);line-height:1.6;}
    .pt-code-row{display:flex;gap:8px;}
    #pt-code-in{flex:1;height:var(--field-h);border:1px solid var(--field-line);border-radius:var(--radius);
      padding:0 12px;font:inherit;font-size:var(--t-card);letter-spacing:.22em;background:var(--color-bg);color:var(--color-text);}
    #pt-code-in:focus{outline:none;border-color:var(--color-accent-500);}
    .pt-code-say{margin:10px 0 0;font-size:var(--t-meta);min-height:1.2em;color:var(--st-ruby-fg);}
    .pt-code-say.is-ok{color:var(--color-neutral-600);}
    #pt-code-send{margin-top:14px;}
    .pt-code-fine{margin:16px 0 0;padding-top:12px;border-top:1px solid var(--color-divider);
      font-size:var(--t-micro);color:var(--color-quiet);line-height:1.6;}
  </style>`;
  const say=(t,ok)=>{ const e=document.getElementById('pt-code-say'); if(e){ e.textContent=t||''; e.classList.toggle('is-ok',!!ok); } };
  const box=document.getElementById('pt-code-in');
  /* ASKING FOR A CODE SPENDS OUTBOUND MAIL, so a refresh must not spend it
     again. One mark per link per sitting: the first arrival sends, every
     later one waits for the press. */
  const sentKey='hati.ptCodeSent.'+token;
  const sentAlready=()=>{ try{ return !!sessionStorage.getItem(sentKey); }catch(_){ globalThis.hatiQuiet?.('views/portal:sentAlready', _); return false; } };
  const markSent=()=>{ try{ sessionStorage.setItem(sentKey,'1'); }catch(_){ globalThis.hatiQuiet?.('views/portal:markSent', _);} };
  const send=async()=>{
    say(i18t('po_code_sending'), true);
    try{
      /* THE PRODUCT'S OWN CODE ROUTE, not a second one. f358 (7e) records
         that a second pair was written for this and reverted; the code a guest
         proves their inbox with is the same code the signature asks for. */
      const r=await fetch('api/shares/'+encodeURIComponent(token)+'/otp',{ method:'POST',
        headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ for:'open' }) });
      const j=await r.json().catch((err)=> { globalThis.hatiQuiet?.('views/portal:send (1)', err); return null; });
      /* the server's sentence in the reader's language (Deep Check R10-8): this screen reads the route itself, not api() */
      if(!r.ok) return say((j&&j.error&&window.srvMsg?srvMsg(j.error):j&&j.error)||i18t('po_code_send_failed'));
      markSent();
      const sub=document.getElementById('pt-code-sub');
      const to=(j&&j.sentTo)?portalMaskAddress(j.sentTo):'';
      if(sub&&to&&!noMail&&!(j&&j.emailConfigured===false)) sub.textContent=i18t('po_code_sub',{to});
      /* "SENT" MUST MEAN SENT: mailReportPublic's own four states, and the
         outbox is honest delivery rather than a failure. */
      const queued=!!(j&&!j.emailSent&&!j.emailConfigured);
      say(j&&j.emailSent?i18t('po_code_sent',{n:PT_CODE_MINUTES})
        :queued?i18t('po_code_outbox_ask',{who:asker})
        :((j&&j.emailError)||i18t('po_code_send_failed')),
        !!(j&&(j.emailSent||queued)));
      if(box) box.focus();
    }catch(_){ globalThis.hatiQuiet?.('views/portal:send (2)', _); say(i18t('po_code_send_failed')); }
  };
  const go=async()=>{
    const code=String((box&&box.value)||'').replace(/\D/g,'');
    if(code.length<6) return say(i18t('po_code_six'));
    say(i18t('po_code_checking'), true);
    try{
      const r=await fetch('api/shares/'+encodeURIComponent(token)+'/verify-otp',{ method:'POST',
        headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ code }) });
      const j=await r.json().catch((err)=> { globalThis.hatiQuiet?.('views/portal:go (1)', err); return null; });
      if(!r.ok||!j||!j.verify) return say((j&&j.error&&window.srvMsg?srvMsg(j.error):j&&j.error)||i18t('po_code_wrong'));
      portalTicketPut(token, j.verify);
      say(i18t('po_code_ok'), true);
      await portalEntry('t:'+token);
    }catch(_){ globalThis.hatiQuiet?.('views/portal:go (2)', _); say(i18t('po_code_wrong')); }
  };
  document.getElementById('pt-code-go')?.addEventListener('click', go);
  document.getElementById('pt-code-send')?.addEventListener('click', send);
  box?.addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); Promise.resolve(go()).catch(err => globalThis.hatiQuiet?.('views/portal:portalCodeScreen (1)', err)); } });
  /* The first code is sent without being asked for, because a reader who has
     just opened a link they were emailed has already asked for it by opening
     it. A refresh does not ask again — it says the code is already out and
     waits for the press. */
  if(sentAlready()) say(noMail?i18t('po_code_outbox_ask',{who:asker}):i18t('po_code_already'), true); else Promise.resolve(send()).catch(err => globalThis.hatiQuiet?.('views/portal:portalCodeScreen (2)', err));
}

function renderSharePortal(p, opts={}){
  /* The signing screen draws the verbs at the foot of a card, which has room
     for the sentence beside them. Reset here rather than only set on the
     workbench, because one browser reaches both screens in one sitting —
     "Review what changed" and back. */
  PORTAL_FOOT_COMPACT=false;
  /* Before any branch below picks a screen: every one of them can render the
     reading verbs, and each used to depend on whichever stylesheet its own
     screen happened to inject. See portalVerbStyle. */
  portalVerbStyle();
  /* A dormant bound link routes out even ahead of the view link: the server
     sent no payload at all, so every branch below would read as an invalid
     link when the truth is "not yet". */
  if(opts&&opts.dormant) return renderShareDormant(opts.dormant, opts);
  /* ---- THE VIEW LINK LEAVES HERE, BEFORE ANYTHING IS ASSEMBLED ----
     First statement in the function, ahead of portalLoadHeld and the whole
     page build. A view link has no held decisions to restore, no respond
     panel, no send. Routing it out at the top rather than branching inside the
     page is what makes "there is nothing on that screen to hide" true rather
     than aspirational — the negotiate page's controls are never constructed at
     all, so no future addition to them can leak onto a reader's copy. */
  /* ---- A HISTORY LINK LEAVES FIRST, AHEAD OF THE VIEW LINK ----
     Ahead, because the server marks a history payload viewOnly as well — it is
     a read-only pass and every write route must treat it as one — and the view
     branch below would otherwise swallow it and render a contract screen for a
     payload that deliberately has no contract in it. Most specific first. */
  if((opts&&opts.historyOnly)||(p&&(p.historyOnly||p.purpose==='history')))
    return renderShareHistory(p, opts);
  if((opts&&opts.viewOnly)||(p&&(p.viewOnly||p.purpose==='view')))
    return renderShareViewer(p, opts);
  /* ---- AND THE NEGOTIATION SEAT GETS ITS OWN FULL-WINDOW SCREEN ----
     Same reason, one step further in: the negotiate page's duplicates are not
     hidden here, they are never built. What is left below this line is the
     SIGNING screen and the invalid/expired states. */
  try{
    if(p && p.kind==='hati-share' && p.contract
      && portalNegoPhase(p).phase==='negotiate') return renderShareWorkbench(p, opts);
  }catch(_){ globalThis.hatiQuiet?.('views/portal:renderSharePortal (1)', _); /* fall through to the page below rather than showing nothing */ }
  PORTAL_MODE=true; PORTAL_OPTS=opts; PORTAL_OPTS.payload=p;
  /* Whatever this reader had answered and not sent, put back — see
     portalLoadHeld. Before the room is built, because the room is built FROM
     these. */
  portalLoadHeld();
  const root=document.getElementById('share-root');
  document.getElementById('app-shell').classList.add('hidden');
  // Is there actually a document to render? Three ways there can be:
  // an uploaded file, a built-in template the portal can regenerate, or the
  // contract's OWN body (redlineText) — which is how every contract created
  // from a custom template carries its wording. That third case was missing,
  // so those contracts were reported to the counterparty as an invalid link.
  const validDoc = p && p.kind==='hati-share' && p.contract &&
    (p.contract.source==='upload' || !!p.contract.redlineText || !!TEMPLATES[p.contract.template]);
  if(!validDoc){
    const gone=opts.gone;   // 'expired' | 'revoked' — the link was real but is no longer active
    if(gone && typeof window.outsideLookOn==='function' && outsideLookOn()){ root.innerHTML=portalGoneNlHtml(opts); portalGoneNlWire(opts); return; }
    root.innerHTML=`<div style="min-height:100vh;display:grid;place-items:center;background:var(--color-bg);padding:0 var(--s-4);">
      <div style="background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-lg);border-radius:var(--radius);padding:var(--s-8);text-align:center;max-width:24rem;">
        <div style="color:${gone?'var(--st-amber-dot)':'var(--st-ruby-dot)'};margin-bottom:var(--s-3);display:flex;justify-content:center;">${icon(gone?'clock':'ban','w-8 h-8')}</div>
        <h1 style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:20px;color:var(--color-text);margin:0;">${gone==='revoked'?'Link withdrawn':gone==='expired'?'Link expired':'Invalid share link'}</h1>${
          ''/* WHOSE IT WAS (8 Oct 2026): the contract and who sent it, off the 410. */}${
          gone&&opts.goneWho&&(opts.goneWho.contractName||opts.goneWho.sender)?`<p id="pt-gone-who" style="font-size:var(--t-body);color:var(--color-text);margin:8px 0 0;line-height:1.5;">${
            opts.goneWho.contractName?`<b>${esc(opts.goneWho.contractName)}</b>`:''}${opts.goneWho.contractName&&opts.goneWho.sender?' · ':''}${
            opts.goneWho.sender?esc(i18t('po_gone_from',{ who:opts.goneWho.sender+(opts.goneWho.org?', '+opts.goneWho.org:'') })):''}</p>`:''}
        <p style="font-size:var(--t-body);color:var(--color-neutral-700);margin-top:6px;line-height:1.5;">${opts.goneMsg||(gone?'This share link is no longer active. Ask the sender to reshare the contract.':'This link is malformed or truncated. Ask the sender to generate a fresh one.')}</p>
      </div></div>`;
    return;
  }
  FIRST_PARTY=p.org;
  /* THE STATUS THIS PAGE GIVES THE CONTRACT IT BUILDS.
     It was 'Under Review', unconditionally, because the payload carried no
     status and a contract needs one to render. That was harmless right up to
     the moment the deal was signed: every guard in the shared Negotiation
     component that closes a finished negotiation reads `c.status === 'Signed'`,
     so on this page not one of them could ever fire. The executed fact now
     travels (see buildSharePayload) and the server reports it live, so the
     record this page builds can tell the truth about which of the two it is. */
  /* What is left below this line renders the SIGNING screen and the
     read-only/expired states — the negotiate seat left at the top of this
     function (renderShareWorkbench). So "propose your edits" has no business
     here: a signing link is issued when the sender has declared the wording
     final, and a standalone clause editor on it is a second route back into a
     negotiation that was closed. W6. */
  const signingSeat=portalIssuedForSigning(p);   // chosen, never inferred
  /* ROUND 5 (owner's yes, 24 Oct 2026; reverses "the button stays and still refuses in words"): where nobody is
     named to sign yet, steps 3 and 4 are ONE step, Signing, saying so in one sentence; no form, no amber box */
  const noSigners=!!(p&&p.signingOpen===false)&&!portalExecuted()&&!portalSignedRecord(opts);
  const c=migrateContract({ ...p.contract, status:portalExecuted()?'Signed':'Under Review',
    folder:p.contract.folder || (TEMPLATES[p.contract.template]||{}).folder || 'corp' });
  /* Display-side repair: a copy shared before delete-time marker cleanup can
     carry literal {{code}} in its wording — the form the payload also carries
     makes a clean re-render deterministic. Executed copies are left alone. */
  if(c.templateForm && !portalExecuted() && /\{\{/.test(String(c.redlineText||'')) && window.templateFormDocHtml)
    c.redlineText=templateFormDocHtml(c.templateForm);
  const input=(id,label,ph)=>`
    <label style="display:block;margin-bottom:10px;"><span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1);font-family:var(--font-heading);letter-spacing:.02em;">${label}</span>
    <input id="${id}" type="text" placeholder="${ph}" style="width:100%;border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);font-family:var(--font-body);color:var(--color-text);outline:none;height:var(--field-h);padding:0 var(--field-pad-x);font-size:var(--field-size)"/></label>`;
  const TA='width:100%;border:1px solid var(--color-divider);background:var(--color-surface);border-radius:var(--radius);padding:var(--s-2) 11px;font-size:var(--t-body);font-family:var(--font-body);color:var(--color-text);outline:none;';
  /* ROUND 5 (owner's yes, 24 Oct 2026): the answers behind "Not ready to sign?" are one builder, so a page where
     nobody is named to sign yet keeps them (Decline, Agree to the wording, Tell them what you want changed) under
     its one Signing step, the door named for what is behind it, while the signing form itself is not drawn */
  const portalOtherHtml=word=>`
          <button id="pt-other-toggle" type="button" aria-expanded="false" aria-controls="pt-other" class="ui-link" style="display:flex;width:100%;justify-content:center;margin:0" data-pt-other-word="${esc(i18t(word))}">${esc(i18t(word))}</button>
          <div id="pt-other" class="hidden" style="display:flex;flex-direction:column;gap:9px;border-top:1px solid var(--color-divider);padding-top:11px">
            <label style="display:block"><span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1);font-family:var(--font-heading);letter-spacing:.02em;">${esc(i18t('po_reason_label',{who:(p&&p.sharedBy)||i18t('po_the_sender')}))}</span>
            <textarea id="pt-comment" rows="3" placeholder="${esc(i18t('po_why_ph'))}" style="${TA}"></textarea></label>
            ${''/* ---- A BUTTON THAT OPENS NOTHING IS WORSE THAN NO BUTTON ----
                   "Change the wording yourself" opens #portal-redline, and W6
                   deliberately stops that editor being built on a link the
                   sender ISSUED for signature — a signing link states the
                   wording is final, and f113 pins that it carries no redline
                   surface. The button was left behind when the panel went, so
                   on every signing link it threw on a null element and did
                   nothing at all: the one control a reader presses when they
                   want changes, silently broken, on the screen where being
                   stuck is most expensive.

                   It is drawn where it works and not where it does not, and the
                   route that IS open says what happens next — which is the
                   owner's own process: they tell us, we send them a negotiation
                   link, they redline on that. */}
            ${[...(signingSeat ? [] : [['pt-redline','history','Change the wording yourself',
                 'Edit the clauses you want changed. They see exactly what you altered and accept or reject each one.']]),
               ['pt-changes','alert','Tell them what you want changed',
                 signingSeat
                   ? `Describe it in the box above. This link was sent to you for signature, so the wording cannot be edited on it — ${esc((p&&p.org)||'the sender')} will send you a link you can redline on.`
                   : 'Describe it in the box above. The wording stays as it is for now.'],
               ['pt-accept','check2','Agree to the wording — but don’t sign yet','Tells them you are happy with the text. Nothing is signed and nothing is binding.']]
              .map(([id,ic,label,why])=>`<div>
                <button id="${id}" class="ui-btn" style="width:100%;text-align:left;display:flex;align-items:center">${icon(ic,'w-3.5 h-3.5')} ${label}</button>
                <span style="display:block;font-size:var(--t-label);line-height:1.5;color:var(--color-neutral-600);margin:var(--s-1) 2px 0">${why}</span>
              </div>`).join('')}
            <div style="border-top:1px solid var(--color-divider);padding-top:9px">
              <button id="pt-decline" class="ui-btn ui-btn-danger" style="width:100%">${i18t('po_decline_contract')}</button>
              <span style="display:block;font-size:var(--t-label);line-height:1.5;color:var(--color-neutral-600);margin:var(--s-1) 2px 0">${i18t('po_ends_the_deal')}</span>
            </div>
          </div>`;
  /* ---- THE SIGNING PAGE IS OUR SIGNING TAB, TURNED ROUND (Young picked
     "Signing copy", 28 Sep 2026) ----
     It was the last page in the product still wearing the old dress: a dark
     bar across the top, a 1100px two-column card, and two bands above the
     wording — the history band and a green "Ready to sign" — before a form.
     Now: the same head their negotiation page wears (the title and its state,
     one quiet line, the reading verbs at the right), the SIGNING COPY in the
     middle at full size, and on the right the one list our Signing tab keeps
     before a signature, in its four stages — the wording, the reading, the
     people, the signature (portalBeforeSignHtml).
     THE TWO BANDS ARE GONE AND NOTHING THEY SAID IS LOST (the owner was told,
     as the band rule asks): the history band's two verbs are in the head
     (portalReadingBtnsHtml — the same ids, #pt-hist and #pt-compare), and the
     green band's count of what was settled, with its "What changed" door
     (#pt-nego-open, the same id and handler), is the list's first line. Every
     id this page's handlers, portalRespond and the suite reach for is kept. */
  portalWorkbenchStyle(); portalSignStyle();
  root.innerHTML=`
  <div class="ps-page">
    <section class="pw-id">
      <span class="pw-id-badge">HaTi</span>
      <span class="pw-id-main">
        <span class="pw-id-titlerow"><h1>${esc(c.name||'Contract')}</h1>${portalStatusWordHtml(c)}</span>
        <span class="pw-id-sub">${window.refHtml?refHtml(p.contract):esc(p.contract.id)} &middot; ${esc(i18t('po_from_org',{org:(p&&p.org)||''}))}
          &middot; shared by ${esc(p.sharedBy)} &middot; ${fmtDT(p.at)}${opts.share&&opts.share.expiresAt?` &middot; ${esc(i18t('po_link_open_until',{when:portalDayWords(opts.share.expiresAt)}))}`:''}</span>
      </span>
      ${portalReadingBtnsHtml()}
    </section>
    <div class="ps-grid portal-grid">
      <div id="pt-main" style="min-width:0">
        ${portalClosedBanner()}
        ${portalRevisedBanner()}
        ${portalRoundBanner(c,p)}
        ${portalNegoHtml(p)}
        ${portalOpenPointsHtml(c,p)}
        ${''/* THE "TALK IT THROUGH" PANEL IS GONE, on both sides.

               It was a general message box sitting beside a negotiation whose
               whole point is that every exchange attaches to a specific
               fingerprinted change. Two channels for the same conversation is
               how the two drift apart, and the panel was the one that could not
               say WHICH clause anybody meant.

               Removed rather than hidden. The message route it used still
               exists and still carries the per-change threads in the room. */}
        ${portalThreadHtml(c,p)}
        ${portalTemplateFormHtml(c,p)}
        ${''/* ---- THEIR SIGNING LINK SHOWS THE SIGNING COPY (Young ruled 25 Sep
               2026) ---- the finished document, exactly as the Signing tab
               draws it and through the same builder: the design at full
               strength on A4 pages, the fields as the words filled in, "Page 2
               of 6", and the place THEY sign marked. It is zoomed to fit this
               column; the pages themselves never re-break. A stage without the
               contract view keeps the one sheet it always drew. */}
        ${window.signCopySheetHtml
          ? `<div id="pt-doc">${signCopySheetHtml(c,{ wrapId:'pt-signwrap', canvasId:'' })}</div>`
          : `<div id="pt-doc" class="blueprint"${window.docDesignPaperAttr&&window.resolveDocBranding?docDesignPaperAttr(resolveDocBranding(c)):''} style="background:var(--color-doc-surface);box-shadow:var(--shadow-md);border-radius:0;padding:30px 36px;${window.docDesignPaperStyle&&window.resolveDocBranding?docDesignPaperStyle(resolveDocBranding(c)):''}">
          ${window.templateBrandingHeaderHtml?templateBrandingHeaderHtml(c,{bleedX:36,bleedY:30}):''}
          <article class="doc-surface">${window.docStructureBodyHtml&&window.resolveDocBranding?docStructureBodyHtml(resolveDocBranding(c),readOnlyDocHtml(docBody(c))):readOnlyDocHtml(docBody(c))}</article>
          ${window.templateBrandingFooterHtml?templateBrandingFooterHtml(c):''}
        </div>`}
        <!-- Rewriting a contract used to happen in a twelve-row box inside the
             360px column on the right. It happens here now, at the size of the
             document it replaces. -->
        ${signingSeat ? '' : `
        <div id="portal-redline" class="hidden" style="background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius);box-shadow:var(--shadow-md);overflow:hidden">
          <div style="padding:var(--s-4) 22px;border-bottom:1px solid var(--color-divider);display:flex;align-items:flex-start;gap:var(--s-3);background:var(--color-bg)">
            <span style="flex:1;min-width:0">
              <span style="display:block;font-family:var(--font-heading);font-weight:var(--w-strong);font-size:16px;">${i18t('po_propose_your_edits')}</span>
              <span style="display:block;font-size:var(--t-meta);color:var(--color-neutral-600);line-height:1.5;margin-top:3px;">Change the clauses you want to change. ${esc(p.org)} sees your edits as a tracked redline — additions and deletions highlighted — and can accept or reject each one on its own. The document's headings, numbering and layout are kept; you are editing the words, not the formatting.</span>
            </span>
            <button data-dlg-cancel id="pt-redline-cancel" class="ui-btn" style="flex:none">${i18t('act_cancel')}</button>
          </div>
          <div id="pt-clause-editor" class="scroll-thin" style="padding:18px 22px;max-height:min(62vh,620px);overflow-y:auto;background:var(--color-doc-surface)"></div>
          <div id="portal-plain" class="hidden">
            <textarea id="pt-redline-text" class="scroll-thin" spellcheck="false" style="display:block;width:100%;height:min(62vh,620px);border:0;outline:none;resize:vertical;padding:26px var(--s-8);font:inherit;font-size:var(--t-card);line-height:1.95;color:var(--color-doc-text);background:var(--color-doc-surface);"></textarea>
          </div>
          <div style="padding:14px 22px;border-top:1px solid var(--color-divider);display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--color-bg)">
            <span id="pt-redline-count" style="font-size:var(--t-meta);color:var(--color-neutral-600)">${i18t('po_name_from_panel')}</span>
            <button id="pt-plain-toggle" type="button" class="ui-link">${i18t('po_edit_whole_doc')}</button>
            <span style="flex:1"></span>
            <button id="pt-redline-submit" class="ui-btn ui-btn-primary">${i18t('po_submit_edits')}</button>
          </div>
        </div>
        `}
      </div>
      <aside class="ps-side portal-aside">
        <h2 class="ps-h">${esc(i18t(portalExecuted()?'po_signed_head':'po_before_you_sign'))}</h2>
        <ol class="ps-stages">${portalBeforeSignStagesHtml(c,p,{ noSigners, other: noSigners ? `<div style="display:flex;flex-direction:column;gap:var(--s-2);margin-top:var(--s-2)">${portalOtherHtml('po_other_answers')}</div>` : '' })}${noSigners ? `</ol>
        <div id="portal-result" style="margin:var(--s-3) var(--s-4) 0;"></div>
      </aside>` : `
        <li class="ps-stage"><span class="ps-ico" aria-hidden="true">4</span><div class="ps-sb">
        <h3 class="ps-st">${esc(i18t('po_stage_sign'))}</h3>
        ${''/* The sender's covering note was reproduced here too, headed
                "Message from <name>". Gone with the other three drawings of it
                (13 Aug 2026) — it is in their inbox, under that same heading.
                portalChangeSummaryHtml went with it: the "What changed" panel
                wore a different title but was filled from the sender's own
                textarea in the share dialog, so leaving it would have meant
                the note was still on their screen. */}
        <div id="pt-sign-body">${portalSignedRecord(opts)?portalReceiptHtml(p, portalSignedRecord(opts)):`
        ${opts.responded?`<div style="margin-bottom:14px;border-radius:var(--radius);background:var(--st-steel-bg);border:1px solid var(--color-divider);padding:9px 11px;font-size:var(--t-label);color:var(--st-steel-fg);display:flex;align-items:center;gap:6px;">${icon('check2','w-3.5 h-3.5')} A response was already submitted for this link.</div>`:''}
        <p style="font-size:var(--t-label);color:var(--color-neutral-700);margin:0 0 14px;line-height:1.5;">${opts.token?`Your response is delivered to ${esc(p.sharedBy)} automatically — nothing to send back.`:`Your response is packaged as a secure code — send it back to ${esc(p.sharedBy)} to record it on the contract.`}</p>
        ${input('pt-name','Full name *','e.g. Grace Njeri')}
        ${input('pt-title','Title / role','e.g. Legal Counsel')}
        ${''/* THE EMAIL IS SAID, NOT ASKED (7 Oct 2026, O-4): the code always goes
               to the address this link was sent to (W8), so a box to type in
               changed nothing. Where the link records an address it is
               printed, with where the code goes; an old link with none keeps
               the box. THE COMMENT BOX LEFT THIS STEP (owner's D1): what was
               typed while signing reached no screen. A reason is asked where
               it matters, under "Not ready to sign?". */}
        ${(opts.share&&opts.share.recipientEmail)
          ? `<div style="margin-bottom:var(--s-3)"><span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);color:var(--color-neutral-700);margin-bottom:var(--s-1);font-family:var(--font-heading);letter-spacing:.02em;">${i18t('po_work_email')}</span>
              <span style="display:block;font-size:var(--t-body);color:var(--color-text);overflow-wrap:anywhere">${esc(opts.share.recipientEmail)}</span>
              <span style="display:block;font-size:var(--t-label);color:var(--color-neutral-600);margin-top:2px">${i18t(opts.emailConfigured===false?'po_code_goes_here_nomail':'po_code_goes_here')}</span>
              <input type="hidden" id="pt-email" value="${esc(opts.share.recipientEmail)}"/></div>`
          : input('pt-email','Work email','you@company.co.ke')}
        ${''/* ---- "PROPOSE A DIFFERENT VALUE" IS GONE (removed 2026-08-11, on
               request, for every contract) ----
               It sat at the top level of this panel, between the reader's own
               details and the Sign button, so it read as part of signing. It
               never was: portalRespond only ever looked at it on the `changes`
               route, which lives behind "Not ready to sign?", and a figure
               typed here before pressing Sign was silently discarded.

               It was also the wrong shape for the job. A price is agreed in
               the wording — the value clause is a clause like any other, and
               changing it through the redline gives it a fingerprint, a round
               and a decision. This box changed a NUMBER ON THE RECORD beside a
               document that still said something else.

               THE READING SIDE STAYS. A round already stored with a
               proposedValue still shows it, and "Accept & apply value" still
               works on those — history is not rewritten because the way of
               making more of it was closed. */}
        ${''/* ONE ACT, THEN THE OTHERS BEHIND A DOOR.

               Five buttons used to sit here as equals: Approve & sign, Accept
               the wording (without signing), Propose edits (redline), Request
               changes, Decline. Three of them overlap in a first-time reader's
               head — "request changes" and "propose edits" are the same
               sentence in English — and every one of them was named after what
               the SYSTEM does rather than what the PERSON does. A procurement
               manager who signs forty contracts a year can work it out. A
               caterer opening her first one cannot, and this is the screen
               where getting it wrong is most expensive.

               The link already knows what it is for (see the purpose picker on
               the sender's side), and on a signing link the answer is: sign.
               So that is the button. The other four keep their ids, their
               handlers and their behaviour — they move behind one line of
               plain English, and each is relabelled to describe the act rather
               than the mechanism. */}
        ${''/* ---- FOR REVIEW ONLY, SAID BEFORE THE BUTTON RATHER THAN AFTER ----
               Nobody on the sender's side has named who signs, so nothing here
               can be signed (see signingRouteOpen; the server is the wall).

               THE BUTTON STAYS AND STILL REFUSES IN WORDS. That is what the
               owner asked for — "when you click the sign feature, the error
               appears that this contract is for review only" — and it is the
               right shape anyway: a reader who came here to sign needs to be
               TOLD, and a button that has quietly vanished tells them nothing.
               What this notice adds is that they learn it before typing their
               name and their title into three boxes.

               It says what still works, because almost everything does. "You
               cannot sign" on its own reads as a broken page; "you cannot sign,
               and here is everything you can do" reads as a stage of a
               negotiation, which is what it is. */}
        ${(p&&p.signingOpen===false)?`<div style="margin:0 0 var(--s-3);border:1px solid var(--st-amber-line);background:var(--st-amber-bg);border-radius:var(--radius);padding:10px var(--s-3);">
          <div style="display:flex;align-items:center;gap:6px;font-size:var(--t-meta);font-weight:var(--w-title);color:var(--st-amber-fg);margin-bottom:5px">${icon('alert','w-3.5 h-3.5')} ${i18t('po_review_only')}</div>
          <p style="margin:0;font-size:var(--t-meta);line-height:1.55;color:var(--st-amber-fg)">${esc(i18t('po_no_signers_yet',{org:(p&&p.org)||'the sender'}))}</p>
        </div>`:''}
        <div style="display:flex;flex-direction:column;gap:var(--s-2);">
          ${''/* THE BUTTON NAMES THE SIGNER (Signing copy, 28 Sep 2026) — our own
                 button's "Sign as X", kept in step with the name box below as it
                 is typed (see renderSharePortal's wiring). The code the server
                 sends first is said beside it, because a cost stays by its button. */}
          ${(()=>{ const h=portalSignHold(p); if(!h||h.kind!=='points') return ''; const a=h.asks[0];
            const lab=esc(String((a&&a.clauseLabel)||'')||i18t('po_a_clause'));
            return `<div style="border-radius:var(--radius);background:var(--st-amber-bg);color:var(--st-amber-fg);padding:9px 11px;font-size:var(--t-label);line-height:1.5"><b style="display:block">${esc(i18tn('po_hold_points_head',h.asks.length,{n:h.asks.length}))}</b><span style="color:var(--color-text)">${lab}</span></div>
              <button id="pt-go-point" type="button" class="ui-btn" style="width:100%">${esc(i18t('po_go_to_point'))}</button>`; })()}
          <button id="pt-sign" class="ui-btn ui-btn-lg ui-btn-primary" style="width:100%"${portalSignHold(p)?' disabled data-pt-hold="1"':''}>${icon('finger','w-4 h-4')} <span id="pt-sign-word">${i18t('po_sign_this_contract')}</span></button>
          ${portalSignHold(p)?`<span class="ps-why" style="display:block;text-align:center;font-size:var(--t-label);line-height:1.5;color:var(--color-neutral-600)">${esc(portalSignHold(p).why)}</span>`:''}
          ${(opts.token&&PORTAL_OPTS.emailConfigured!==false&&!portalExecuted())?`<span class="ps-code">${esc(i18t('po_code_first'))}</span>`:''}
          ${portalOtherHtml('po_not_ready_sign')}
        </div>`}</div>
        </div></li></ol>
        <div id="portal-result" style="margin:var(--s-3) var(--s-4) 0;"></div>
      </aside>`}
    </div>
  </div>
`;
  /* The door to the other four. It opens in place and stays open — somebody who
     has decided they are not signing today should not have to find it twice. */
  document.getElementById('pt-other-toggle')?.addEventListener('click',e=>{
    const box=document.getElementById('pt-other');
    const open=box.classList.toggle('hidden')===false;
    e.currentTarget.setAttribute('aria-expanded',open?'true':'false');
    e.currentTarget.textContent=open?'Hide the other options':(e.currentTarget.getAttribute('data-pt-other-word')||'Not ready to sign?');
  });
  /* Optional: on a link already signed the sign step is the receipt
     (portalReceiptHtml) and these buttons are not drawn. */
  document.getElementById('pt-sign')?.addEventListener('click',()=>portalRespond(p,'sign'));
  document.getElementById('pt-go-point')?.addEventListener('click',()=>{ if(window.portalSetTab) portalSetTab('redlines'); });
  document.getElementById('pt-changes')?.addEventListener('click',()=>portalRespond(p,'changes'));
  document.getElementById('pt-accept')?.addEventListener('click',()=>portalRespond(p,'accept'));
  document.getElementById('pt-rc-pdf')?.addEventListener('click',()=>portalExportPdf(c));
  portalWireRevisedBanner(p);
  document.getElementById('pt-compare')?.addEventListener('click',()=>openPortalVersionCompare(p));
  document.getElementById('pt-hist')?.addEventListener('click',()=>openPortalHistory(p));
  /* ---- TWO DOORS, DIFFERENT WORDS, ONE FUNCTION ----
     "Negotiation history" sits in the reading bar, where a reader looks for the
     record whatever state the deal is in. "Review what changed" sits inside the
     green banner that has just told them how many changes were settled and how,
     and it answers the question that sentence raises. Both are kept — each is
     worded from where it stands — and both call openPortalHistory, so there is
     one screen and one refusal (a missing timeline module says so in a toast,
     rather than doing nothing). */
  document.getElementById('pt-nego-open')?.addEventListener('click',()=>openPortalHistory(p));
  // the shared Negotiation component, rendered for this side
  wirePortalNego(portalNegoContract(p), p);
  wirePortalTemplateForm(p);
  /* THE SIGNING COPY'S PAGES, and the place this reader signs marked on them —
     their own line is the second (ours comes first on the paper). */
  try{
    const sh=document.querySelector('#pt-doc .pg-sheet');
    if(sh&&window.signCopyWatch){
      if(!portalExecuted()&&window.pagesSignFlags) pagesSignFlags(sh.querySelector('article'),portalSignHold(p)?-1:1);
      portalPaintSignMarks(c);
      signCopyWatch(sh,c,()=>{ if(window.signCopyFit) signCopyFit(sh); });
    }
  }catch(_){ globalThis.hatiQuiet?.('views/portal:renderSharePortal (2)', _);}
  if(portalReadOnly()){
    for(const b of portalActionButtons()){ b.disabled=true; b.style.opacity='.4'; b.style.cursor='default'; }
    const rl=document.getElementById('pt-redline-text'); if(rl) rl.readOnly=true;
  }
  document.getElementById('pt-decline')?.addEventListener('click',()=>portalRespond(p,'decline'));
  // E2: the redline editor takes over the main column, so the document being
  // rewritten and the box you rewrite it in are the same size.
  /* HOW MANY CLAUSES THEY HAVE REWRITTEN AND NOT SENT. */
  const stagedEdits=()=>Object.keys(PORTAL_CLAUSE_EDITS).length;
  /* THE EDITOR DOES NOT EAT WORK ON THE WAY IN.

     This reset PORTAL_CLAUSE_EDITS on every open, unconditionally. The editor
     is not a modal — it is a panel that hides the document and is hidden by the
     same button that shows it, and the room's "Propose a change" clicks that
     button too. So the ordinary path through a negotiation destroyed the work:
     rewrite four clauses, press "Review what changed" to check them against the
     other side's asks, come back, and all four were gone. Nothing asked, nothing
     warned, and the panel reopened looking like the document had never been
     touched — which reads as the edits having been sent rather than binned.

     Opening now keeps whatever is staged. The reset belongs to the two moments
     that genuinely end a draft: it was sent (portalRespond clears it), or its
     author said to throw it away — which is asked for below rather than
     assumed. */
  const showRedline=(on,opts={})=>{
    document.getElementById('portal-redline').classList.toggle('hidden',!on);
    document.getElementById('pt-doc').classList.toggle('hidden',on);
    if(opts.fresh){ PORTAL_CLAUSE_EDITS={}; PORTAL_CLAUSE_NOTES={}; }
    if(on) wirePortalClauseEditor(c, p);
    try{ document.getElementById('pt-main')?.scrollIntoView({behavior:'smooth',block:'start'}); }catch(_){ globalThis.hatiQuiet?.('views/portal:showRedline', _);}
  };
  /* The escape hatch. Clause-at-a-time is right for the ordinary case — change
     the payment term, change the delivery window — but a counterparty who
     wants to restructure the document wholesale should not have to fight it. */
  document.getElementById('pt-plain-toggle')?.addEventListener('click',()=>{
    const plain=document.getElementById('portal-plain');
    const clauses=document.getElementById('pt-clause-editor');
    const toPlain=plain.classList.contains('hidden');
    const ta=document.getElementById('pt-redline-text');
    if(toPlain){
      // carry whatever they have already changed across, rather than losing it
      ta.value=portalProposedText(c);
      plain.classList.remove('hidden'); clauses.classList.add('hidden');
      const _pt=document.getElementById('pt-plain-toggle'); if(_pt) _pt.textContent='Back to editing clause by clause';
      setTimeout(()=>ta.focus(),120);
    } else {
      plain.classList.add('hidden'); clauses.classList.remove('hidden');
      const _pt=document.getElementById('pt-plain-toggle'); if(_pt) _pt.textContent='Edit the whole document instead';
    }
  });
  document.getElementById('pt-redline')?.addEventListener('click',()=>{
    /* Belt as well as braces: the button is no longer drawn where the panel is
       not built, and if a fourth route ever draws it anyway this refuses in
       words rather than throwing on a null and looking like a dead product. */
    const panel=document.getElementById('portal-redline');
    if(!panel){ toast(i18t('po_sign_link_only',{ org:(p&&p.org)||i18t('po_the_sender') }),'err'); return; }
    showRedline(panel.classList.contains('hidden'));
  });
  /* CANCEL IS A DISCARD, so it says so and asks first — but only when there is
     something to lose. Closing an editor nobody typed into is not a decision
     worth a dialog. */
  document.getElementById('pt-redline-cancel')?.addEventListener('click',async()=>{
    const n=stagedEdits();
    if(!n){ showRedline(false); return; }
    let ok=true;
    if(typeof window.confirmDialog==='function'){
      ok=await window.confirmDialog({ title:`Discard ${n} rewritten clause${n===1?'':'s'}?`,
        message:`You have rewritten ${n} clause${n===1?'':'s'} and not sent ${n===1?'it':'them'} yet. Discarding throws the wording away; closing the editor instead keeps it here until you send it.`,
        confirmLabel:'Discard them', cancelLabel:'Keep editing', danger:true });
    }
    if(!ok) return;
    showRedline(false,{ fresh:true });
  });
  document.getElementById('pt-redline-submit')?.addEventListener('click',()=>portalRespond(p,'redline'));
  // prefill the recipient's details from the share (they can still edit them)
  const setIf=(id,v)=>{ const el=document.getElementById(id); if(el&&v&&!el.value) el.value=v; };
  if(opts.share){
    setIf('pt-name',opts.share.recipientName); setIf('pt-email',opts.share.recipientEmail);
  }
  /* THE TITLE THE SENDER ALREADY KNOWS (7 Oct 2026, O-4): the signing route
     names this signer's title, so the box starts with it rather than empty. */
  try{
    const me=(Array.isArray(opts.signingOrder)?opts.signingOrder:[]).flatMap(st=>st.rows||[]).find(r=>r&&r.you);
    if(me&&me.title) setIf('pt-title',me.title);
  }catch(_){ globalThis.hatiQuiet?.('views/portal:renderSharePortal (3)', _);}
  /* ---- AND THE NAME THIS BROWSER ALREADY GAVE ----
     Under the share's own name, never over it: the sender addressed this to
     somebody, and that is who it is for. Below that, a reader who has typed
     their name here before does not get asked again on every refresh — which
     is what a page you work through a round of changes on has to stop doing.
     The other box, #nego-cp-name in the room, is seeded and kept by
     negoNameFieldHtml; this is the same fact on the page underneath it. */
  if(window.negoRememberedName) setIf('pt-name', negoRememberedName());
  /* Keeping what is typed is negoWireNameMemory's job — one delegated
     listener covering this box and the room's, so the two cannot disagree
     about what was remembered. */
  if(window.negoWireNameMemory) negoWireNameMemory();
  /* THE SIGN BUTTON SAYS WHO IS SIGNING, and keeps saying it as the name box
     is typed in — our own button's "Sign as X" (Signing copy, 28 Sep 2026). */
  const signWord=()=>{ const w=document.getElementById('pt-sign-word'); const n=document.getElementById('pt-name');
    if(!w) return; const v=String((n&&n.value)||'').trim();
    w.textContent=v?i18t('po_sign_as',{name:v}):i18t('po_sign_this_contract'); };
  document.getElementById('pt-name')?.addEventListener('input',signWord);
  signWord();
}
/* What a Send carries, as lines a person reads, off the same three stores the
   request is built from. Empty when nothing is held. */
function portalSendLines(p){
  const src=((p&&p.contract&&p.contract.changes)||[]);
  const label=id=>{ const x=src.find(ch=>ch&&ch.id===id) || PORTAL_NEGO_PROPOSED[id] || {};
    const l=String(x.clauseLabel||'');
    return (l&&window.clauseNameShown?(clauseNameShown(l)||l):l) || id; };
  const none=' — '+i18t('po_send_no_reason');
  const out=[];
  for(const id of Object.keys(PORTAL_NEGO_DECISIONS)){
    const d=PORTAL_NEGO_DECISIONS[id]||{};
    const verb=d.status==='accepted'?i18t('po_send_accept'):d.status==='rejected'?i18t('po_send_reject')
      :d.status==='countered'?i18t('po_send_counter'):i18t('po_send_answer');
    out.push(`${verb}: ${label(id)}${d.status==='rejected'&&!String(d.reply||'').trim()?none:''}`);
  }
  for(const id of Object.keys(PORTAL_NEGO_PROPOSED)){
    const x=PORTAL_NEGO_PROPOSED[id]||{};
    out.push(`${i18t('po_send_change')}: ${label(id)}${String(x.why||'').trim()?'':none}`);
  }
  for(const id of Object.keys(PORTAL_NEGO_WITHDRAWN)) out.push(`${i18t('po_send_withdraw')}: ${label(id)}`);
  return out;
}
async function portalSendCheck(p, action){
  const lines=portalSendLines(p);
  if(!lines.length) return true;          // nothing held: the route's own answer stands
  if(typeof window.confirmDialog!=='function') return true;
  const org=(p&&p.org)||i18t('pt_the_sender');
  return !!(await window.confirmDialog({
    title: i18t('po_send_check_title',{ org }),
    message: `${i18t(action==='ready'?'po_send_check_lead_ready':'po_send_check_lead',{ org })}\n\n${lines.map(l=>'• '+l).join('\n')}`,
    multiline: true,
    confirmLabel: i18tn('po_send_check_go', lines.length, { n:lines.length, org }),
    cancelLabel: i18t('po_send_check_back'),
  }));
}
/* ---- HATI COULD NOT BE REACHED (8 Oct 2026) ----
   The browser's own words for a dropped connection ("Failed to fetch",
   "NetworkError…", "Load failed") reached their screen raw. Said as what it
   is, and what it cost them: on a Send their answers stay held on this page
   (`kept`), anywhere else nothing was sent. Any other refusal is the
   server's own sentence, unchanged. */
const PT_NET_FAIL = /failed to fetch|networkerror|load failed|network request failed|network error/i;
function portalErrText(e, fallback, kept){
  const m=String((e&&e.message)||'');
  if((e&&e.network) || (e&&e.name==='TypeError'&&!m) || PT_NET_FAIL.test(m)
    || (e&&[502,503,504].includes(e.status)&&!(e.data&&e.data.error))) return i18t(kept?'po_unreachable_kept':'po_unreachable');
  return m || fallback || i18t('po_something_went_wrong');
}
async function portalRespond(p, action, extra){
  /* SAVE BEFORE YOU MOVE ON, AT THE ONE SEND (reviewer, 2 Dec 2026): every way to send back passes here */
  if(typeof window.rlInlineDirty==='function' && rlInlineDirty()){ if(typeof toast==='function') toast(i18t('ng_inline_finish_first'),'warn'); return; }
  /* THE SAME REFUSAL THE SERVER MAKES, one layer earlier — the wall is on the
     server (POST /api/shares/:token/respond), and this is here so a reader who
     somehow reaches a signing control on a review link is told why in words
     rather than watching a request fail. A negotiate link is the room, not the
     signature; the sender said so when they made it. */
  if(action==='sign' && p && p.purpose==='negotiate'){
    toast(i18t('po_review_link_no_sign'),'err');
    return;
  }
  /* AND THE SAME FOR A CONTRACT NOBODY HAS BEEN NAMED TO SIGN. The wall is the
     server's (see the respond route); this is the sentence, said before the
     request rather than after it. Only an explicit false refuses: a payload
     built before this field existed carries nothing, and guessing on their
     behalf would refuse signatures the sender fully intended. */
  /* THE SAME HOLD THE BUTTON SHOWS (O-5/O-6): a button re-enabled by an
     idle reset still cannot sign over an open point or out of turn. */
  if(action==='sign' && p){ const h=portalSignHold(p); if(h){ toast(h.why,'err'); return; } }
  if(action==='sign' && p && p.signingOpen===false){
    toast(i18t('po_no_signers_toast',{org:(p&&p.org)||'the sender'}),'err');
    return;
  }
  /* ---- THE CHECK BEFORE SEND (Young, 29 Sep 2026) ----
     Every Send on this page reaches here, so this is the one place the reader
     is shown what is about to leave: each answer, each new change, each ask
     taken back. A change or refusal with no reason is pointed out; it never
     stops the Send. Cancelled, nothing leaves and nothing is cleared. */
  if((action==='decisions'||action==='ready') && !(extra&&extra.checked)){
    const go=await portalSendCheck(p, action);
    if(!go) return;
  }
  const name=await portalEnsureResponderName(), title=fval('pt-title'), email=fval('pt-email');
  /* The comment box lives on the respond panel, which is on the page
     UNDERNEATH the full-window room — the same trap that made the name check
     unpassable. Declining requires a reason, so a decline pressed in the room
     failed on a box nobody could reach. The room asks for it and passes it in
     here, and everything reached from the panel still reads the panel. */
  /* A SIGNATURE CARRIES NO COMMENT (owner's D1, 7 Oct 2026): the box lives
     under "Not ready to sign?" and is the reason for a change or a decline. */
  const comment=action==='sign'?'':((extra&&extra.comment!=null)?String(extra.comment):fval('pt-comment'));
  if(!name){
    /* They were ASKED and said no — portalEnsureResponderName put the question
       in front of them rather than pointing at a box somewhere on the page,
       which is what this used to do and what stopped being possible when the
       box left the header. Nothing to focus, so nothing is claimed about it. */
    toast(i18t('po_enter_full_name'),'err');
    return;
  }
  /* Decisions on the other side's fingerprinted changes. This is not a change
     request and not an acceptance of the whole document — it is an answer to
     each specific ask, which is the unit the Negotiation tab works in. It rides
     the same response route as everything else, so the server, the import path
     and every existing test see the shape they already saw. */
  if(action==='decisions' || action==='ready'){
    const decisions=Object.keys(PORTAL_NEGO_DECISIONS)
      .map(id=>({ id, status:PORTAL_NEGO_DECISIONS[id].status, reply:PORTAL_NEGO_DECISIONS[id].reply||null }));
    const withdrawn=Object.keys(PORTAL_NEGO_WITHDRAWN);
    /* Wording they have asked for, travelling with the decisions. Sent as a
       DRAFT rather than as a finished change: the owner's copy re-files each
       one through negoFileChange, so the fingerprint and its place in the chain
       are minted on the record rather than trusted from a no-login page. */
    /* ---- THE REASON TRAVELS, AND IT DID NOT ----
       This hand-picks the fields that cross, and `why` was not among them. The
       workbench on this page asks the reader "why?" in a two-step save, files
       it on the change, holds it here by value in PORTAL_NEGO_PROPOSED — and
       then dropped it at the moment of sending. So a counterparty explained
       every ask, pressed Send, and the owner's cards arrived bare: the reason
       was collected on a public page and thrown away one line before the wire.
       `note` stays too — it is provenance and is a different thing. */
    const proposed=Object.keys(PORTAL_NEGO_PROPOSED).map(id=>{
      const x=PORTAL_NEGO_PROPOSED[id];
      return { id, clauseId:x.clauseId, changeType:x.changeType||'modify',
        oldText:x.oldText||'', newText:x.newText||'', bodyHtml:x.bodyHtml||null,
        headingText:x.headingText||null, afterClauseId:x.afterClauseId||null,
        clauseLabel:x.clauseLabel||null, why:x.why||null, note:x.note||null };
    });
    if(action==='decisions' && !decisions.length && !withdrawn.length && !proposed.length){
      toast(i18t('po_nothing_to_send'),'err'); return; }
    /* READINESS AND THE DECISIONS TRAVEL TOGETHER, in one request.

       They used to be two: answer the changes, press Send, then separately say
       you were done. Forgetting the middle step lost the round — the owner got
       a readiness signal about a change set that had not moved, and the reader
       had no way to tell their answers were still sitting in their browser.
       "Did I remember to press Send?" is not a question a negotiation should
       be able to fail on. */
    const res={ v:1, kind:'hati-response', id:p.contract.id, docHash:p.docHash, action,
      name, title, email, comment, negoDecisions:decisions,
      negoWithdrawn:withdrawn.length?withdrawn:undefined,
      negoProposed:proposed.length?proposed:undefined, at:nowISO() };
    /* NO WAY BACK IS NOT NO ANSWER. This branch used to refuse here — "reply to
       the email you received" — and drop `res` on the floor, so a reader whose
       copy could not reach this server had no way to answer the asks in front
       of them. The signing branch below has always minted a copyable code for
       exactly this state, and the OWNER's import box says in so many words that
       it accepts one. The negotiation half simply never got it.
       Their answers are held on their own page either way (PORTAL_NEGO_*), so
       nothing is cleared here — the code IS the send, and until the owner
       imports it the reader's page should go on showing what they decided. */
    if(!PORTAL_OPTS.token){
      const noWayBack=action==='ready' ? i18t('po_readiness_lower') : i18t('po_answers_lower');
      portalSetDone(action==='ready'
        ? (document.getElementById('pt-nego-ready') ? 'pt-nego-ready' : 'nego-cp-ready')
        : (document.getElementById('nego-send-decisions') ? 'nego-send-decisions' : 'pt-nego-send'),
        i18t('po_code_ready_short'));
      portalOfferResponseCode(p, res, noWayBack);
      return;
    }
    /* Whichever control was actually pressed reports back on itself. The send
       lives in the change index on a negotiation link and in the foot of the
       card on a signing link, so both are offered and the one on the page
       wins. */
    const pressed=action==='ready'
      ? (document.getElementById('pt-nego-ready') ? 'pt-nego-ready' : 'nego-cp-ready')
      : (document.getElementById('nego-send-decisions') ? 'nego-send-decisions' : 'pt-nego-send');
    portalSetBusy(pressed, i18t('po_sending'));
    try{
      /* THE RESPONSE IS THE BODY, as it is for every other action on this
         route — the server reads req.body.kind directly. This one call wrapped
         it as { response: … }, so even once the action whitelist accepted
         'decisions' the server saw a body with no `kind` and answered 400
         Invalid response. Two bugs in one line, and the second was hidden
         behind the first. */
      await api('shares/'+PORTAL_OPTS.token+'/respond','POST',res);
      /* Remembered, not discarded — see PORTAL_NEGO_SENT. */
      for(const d of decisions) PORTAL_NEGO_SENT[d.id]={ status:d.status, reply:d.reply||null };
      for(const id of withdrawn) PORTAL_NEGO_WITHDRAWN_SENT[id]=true;
      for(const pr of proposed) PORTAL_NEGO_PROPOSED_SENT[pr.id]={ ...PORTAL_NEGO_PROPOSED[pr.id] };
      PORTAL_NEGO_DECISIONS={}; PORTAL_NEGO_WITHDRAWN={}; PORTAL_NEGO_PROPOSED={};
      portalDropHeld();                        // it has gone; it is not a draft any more
      portalSaveSent();                        // and what went is remembered past a reload
      if(action==='ready') PORTAL_READY_SENT=true;
      const n=decisions.length, np=proposed.length;
      /* What actually went, named. "2 decisions sent" was the only sentence
         this could produce, so a reader who had sent nothing but their own
         proposed wording was told a number that did not describe it. */
      const sentBits=[];
      if(np) sentBits.push(i18tn('po_n_proposals',np,{n:np}));
      if(n) sentBits.push(i18tn('po_n_decisions',n,{n}));
      const sentWhat=sentBits.join(` ${i18t('po_and')} `)||i18t('po_your_answer');
      /* ---- 'ok', NOT A BARE CALL (15 Aug 2026, OI-10) ----
         These two confirm an act that has LEFT THIS PAGE and reached the other
         company, which is the test for whether a toast is owed: it travels and
         it cannot be taken back. Bare, they were silent — and the reader had
         just pressed Send on a batch, watched the cards clear and been told
         nothing, which reads as a button that did not work. Reported as exactly
         that. The button's own label changes too (portalSetDone), but a label
         on the control you pressed is not a confirmation you notice. */
      if(action==='ready'){
        portalSetDone(pressed,i18t('po_ready_done'));
        toast(i18t('po_ready_toast',{ org:p.org||i18t('po_the_sender_generic'),
          extra:sentBits.length?i18t('po_ready_toast_extra',{what:sentWhat}):'' }),'ok');
      } else {
        portalSetDone(pressed,i18t('po_answer_done',{what:sentWhat}));
        toast(i18t('po_answer_toast',{what:sentWhat,org:p.org||i18t('po_the_sender_generic')}),'ok');
      }
      /* Repaint, so the room shows the decisions as sent rather than still
         waiting to be. The room is their page — there is nowhere else for the
         outcome to appear. */
      /* AND THE BELL, in the same breath (26 Sep 2026, the overnight
         clean-up): it went on saying "1 decision is held on this page —
         press Send" after the send, over a Send that had nothing left to
         send, until something else repainted it. */
      const fresh=portalNegoContract(p);
      wirePortalNego(fresh, p);   // repaint the workbench with the fresh record
      if(window.portalPaintAlerts) try{ portalPaintAlerts(fresh, p); }catch(_){}
    }catch(e){
      portalSetIdle();
      toast(portalErrText(e,(action==='ready'?'Could not send':'Could not send your decisions'),true),'err');
    }
    return;
  }
  if(action==='sign' && !email){ toast(i18t('po_work_email_required'),'err'); return; }
  /* A template contract signs only over a complete, valid form — the same
     gate the owner's screen applies, refused here before the signature pad
     opens rather than after the server bounces it. */
  if(action==='sign' && portalTemplateForm(p) && window.templateFormProblems){
    /* the form as the paper answers it: a box filled in on the paper before it was sent is answered (Deep Check R26-1);
       the refusal in the reader's own language, the owner's list's own sentence (R26-3) */
    const probs=templateFormProblems(window.templateFormAnswered?templateFormAnswered(portalTemplateForm(p),p.contract&&p.contract.fills):portalTemplateForm(p));
    if(probs.length){
      toast(i18tn('sgx_fields',probs.length,{n:probs.length,list:probs.slice(0,3).map(x=>x.label).join(', ')+(probs.length>3?'…':'')}),'err');
      return;
    }
  }
  if(action==='changes' && !comment){ toast(i18t('po_add_comment_explaining'),'err'); return; }
  if(action==='decline' && !comment){ toast(i18t('po_add_comment_explaining'),'err'); return; }
  // Capture the counterparty's signature mark (free choice: draw / type / upload).
  let sig=null;
  if(action==='sign' && typeof openSignaturePad==='function'){
    /* THE INTENT LINE, as our own pad carries it (Signing copy, 28 Sep
       2026): the first thing on the pad says what signing means, and the pad
       will not take the mark until it is ticked. Our signCheck adds it on
       our seat; theirs had never asked for it. */
    sig=await openSignaturePad({ name, intent:true });
    if(!sig) return;   // signer cancelled the pad
  }
  /* Server-backed signing normally verifies the signer's email with a one-time
     code. Where the server has no mail provider the code cannot reach them, so
     they sign without it — and the page says so before they do, rather than
     leaving them to discover it as a failure. */
  if(action==='sign' && PORTAL_OPTS.token){
    if(PORTAL_OPTS.emailConfigured===false) return portalSignUnverified(p, {name,title,email,comment,sig});
    /* ONE CODE, ONE PROOF, TWO GATES (Deep Check R10-7): a guest who proved their inbox to open the link signs with
       that proof; a second code would be mailed, and asking for it would clear the proof they opened with */
    const held=portalTicket(PORTAL_OPTS.token);
    if(held){ PT_DOOR_CODED.add(PORTAL_OPTS.token); return portalVerifyAndSign(p, {name,title,email,comment,sig}, { verify:held }); }
    return portalStartOtp(p, {name,title,email,comment,sig});
  }
  // E2: a redline is a change request carrying proposed edited text + its base.
  let proposedText=null, baseText=null, sendAction=action;
  if(action==='redline'){
    // whichever surface they used — clause by clause, or the whole document
    const cRec=migrateContract({...p.contract, status:'Under Review', folder:p.contract.folder||'corp'});
    proposedText=String(portalProposedText(cRec)||'').trim();
    if(!proposedText){ toast(i18t('po_edit_before_submit'),'err'); return; }
    const beforeText=String(portalCurrentText()||docPlainText(cRec)||'').trim();
    if(proposedText===beforeText){ toast(i18t('po_press_change_first'),'err'); return; }
    // the base must be the same TEXT the counterparty edited, not the markup
    // behind it, or the returned redline diffs against tags
    baseText=p.contract.redlineText
      ? ((window.isRich&&isRich(p.contract.format)) ? richToText(p.contract.redlineText) : p.contract.redlineText)
      : normText(freezeContractHtml(migrateContract({...p.contract, status:'Under Review', folder:p.contract.folder||'corp'})));
    sendAction='changes';
  }
  /* The field this read is gone (see the note where it was drawn), so this is
     always ''. Kept as a named constant rather than deleted from the response
     shape: the payload's `proposedValue` is read by the owner's round card and
     by versioning's accept-and-apply, and a key that stops being sent is a
     harder change to reason about than one that is reliably null. */
  const proposedValue = '';
  const clauseNotes = (action==='redline')
    ? portalClauseNotes(migrateContract({...p.contract, status:'Under Review', folder:p.contract.folder||'corp'}))
    : null;
  const response={ v:1, kind:'hati-response', id:p.contract.id, docHash:p.docHash, action:sendAction, name, title, email, comment,
    proposedValue: proposedValue||null, proposedText, baseText, at:nowISO(),
    templateValues:portalTemplateValues(p),
    clauseNotes: (clauseNotes&&clauseNotes.length)?clauseNotes:null,
    signatureForm:sig?sig.form:null, signatureImage:sig?sig.image:null, signatureImageHash:sig?sig.imageHash:null,
    signatureTypedName:sig?sig.typedName:null, signatureFont:sig?sig.font:null };
  const label={sign:i18t('po_lab_signature'),accept:i18t('po_lab_acceptance'),
    changes:i18t('po_lab_change_request'),decline:i18t('po_lab_decline_notice')}[sendAction];
  // Which control the reader actually pressed, so it is the one that reports back.
  const pressed={sign:'pt-sign',accept:'pt-accept',redline:'pt-redline-submit',
    changes:'pt-changes',decline:'pt-decline'}[action] || null;
  const doneLabel={sign:i18t('po_done_signed_sent'),accept:i18t('po_done_acceptance_sent'),
    changes:i18t('po_done_changes_sent'),decline:i18t('po_done_decline_sent')}[sendAction]||i18t('po_done_sent');
  if(PORTAL_OPTS.token){
    portalSetBusy(pressed,i18t('po_sending'));
    try{
      await api('shares/'+PORTAL_OPTS.token+'/respond','POST',response);
      portalSetDone(pressed, doneLabel);
      /* SENT IS THE MOMENT THE DRAFT STOPS BEING A DRAFT. Cleared here, and
         only here, because the editor no longer wipes itself on open — see
         showRedline. Cleared on failure would be worse than the bug it
         replaced: nothing was recorded, and their wording would be gone. */
      if(action==='redline'){ PORTAL_CLAUSE_EDITS={}; PORTAL_CLAUSE_NOTES={}; }
      document.getElementById('portal-result').innerHTML=`
        <div style="border:1px solid color-mix(in srgb,var(--st-green-dot) 30%,transparent);background:var(--st-green-bg);border-radius:var(--radius);padding:var(--s-4);text-align:center;">
          <div style="display:flex;align-items:center;justify-content:center;gap:6px;color:var(--st-green-fg);font-size:var(--t-body);font-weight:var(--w-strong);margin-bottom:var(--s-1);">${icon('check2','w-4 h-4')} ${i18t('po_delivered',{what:label[0].toUpperCase()+label.slice(1)})}</div>
          <p style="font-size:var(--t-label);color:var(--color-neutral-700);margin:0;">${i18t('po_notified_done',{who:esc(p.sharedBy),org:esc(p.org)})}</p>
        </div>`;
    }catch(e){
      // Nothing was recorded, so the controls come back — a spent-looking
      // button on a failed send is worse than no feedback at all.
      portalSetIdle();
      toast(portalErrText(e),'err');
      const box=document.getElementById('portal-result');
      if(box) box.innerHTML=`<div style="border:1px solid var(--st-ruby-line);background:var(--st-ruby-bg);border-radius:var(--radius);padding:var(--s-3) 14px;font-size:var(--t-meta);line-height:1.55;color:var(--st-ruby-fg)"><b>${i18t('po_not_sent')}</b> ${esc(portalErrText(e))}</div>`;
    }
    return;
  }
  portalSetDone(pressed, doneLabel);
  portalOfferResponseCode(p, response, label);
}
/* ---------- THE RESPONSE CODE — ONE BUILDER, TWO SCREENS ----------
   A share link that cannot reach this server still has to be answerable, and
   the code is how: the reader copies it, sends it back by email or WhatsApp,
   and the owner pastes it into "Import their Word file". The owner's box says
   so in those words.

   IT WAS BUILT FOR ONE OF THE TWO SCREENS. The signing screen minted a code
   whenever there was no token; the NEGOTIATION screen — answering each of the
   other side's asks — refused instead, with "This copy has no channel back —
   reply to the email you received", and threw the fully-built response away.
   So a counterparty could sign a contract with no route home, but could not
   say "yes to clause 3, no to clause 7", which is the commoner act and the one
   a negotiation link exists for. Meanwhile the owner's import box went on
   offering to receive a code that half the product could not produce.

   ONE BUILDER, and the SLOT is what differs, because the two screens are
   genuinely different shapes: the signing screen has a result column and fills
   it (unchanged, to the pixel); the negotiation workbench has no such slot —
   it is a document and a change column — so the code arrives in a dialog of its
   own. That is the same answer openDerivedLinkDialog gives for the same reason,
   and for the same reason it is NOT dismissable by a backdrop click: this is
   the one showing, and losing it loses the reader's answers. */
function portalOfferResponseCode(p, response, label){
  const code=b64e(response);
  const who=esc((p&&p.sharedBy)||i18t('po_the_sender'));
  const org=esc((p&&p.org)||'');
  const slot=document.getElementById('portal-result');
  const head=i18t('po_your_x_ready',{what:label});
  const lead=i18t('po_code_send_back',{who,org});
  if(slot){
    slot.innerHTML=`
      <div style="border:1px solid var(--color-divider);background:var(--st-steel-bg);border-radius:var(--radius);padding:13px;">
        <div style="display:flex;align-items:center;gap:6px;color:var(--accent-ink);font-size:var(--t-meta);font-weight:var(--w-strong);margin-bottom:6px;">${icon('check2','w-3.5 h-3.5')} ${head}</div>
        <p style="font-size:var(--t-label);color:var(--color-neutral-700);margin:0 0 var(--s-2);line-height:1.5;">${lead}</p>
        <textarea id="pt-code" readonly rows="4" style="width:100%;border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);padding:10px;font-size:var(--t-label);font-family:var(--font-mono);color:var(--color-text);outline:none;word-break:break-all;">${code}</textarea>
        <button id="pt-copy" class="ui-btn ui-btn-primary" style="margin-top:var(--s-2);width:100%">${icon('copy','w-3 h-3')} ${i18t('po_copy_response_code')}</button>
      </div>`;
    document.getElementById('pt-copy').addEventListener('click',async()=>{
      const ta=document.getElementById('pt-code'); ta.select();
      try{ await navigator.clipboard.writeText(ta.value); }catch(e){ globalThis.hatiQuiet?.('views/portal:portalOfferResponseCode (1)', e); document.execCommand('copy'); }
      toast(i18t('po_response_code_copied'),'ok');
    });
    return code;
  }
  const ov=document.createElement('div');
  ov.id='pt-code-dialog';
  ov.style.cssText='position:fixed;inset:0;z-index:94;display:grid;place-items:center;padding:var(--s-4)';
  ov.innerHTML=`
    <div style="position:absolute;inset:0;background:color-mix(in srgb,#2b2b2d 50%,transparent)"></div>
    <div class="modal-in" role="dialog" aria-modal="true" aria-labelledby="pt-code-t"
      style="position:relative;width:100%;max-width:33rem;background:var(--color-surface);border:1px solid var(--color-divider);box-shadow:var(--shadow-lg);border-radius:var(--radius);padding:22px var(--s-6)">
      <h3 id="pt-code-t" style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-section);margin:0 0 var(--s-1);line-height:1.3">${head}</h3>
      <p style="font-size:var(--t-body);color:var(--color-neutral-700);line-height:1.55;margin:0 0 var(--s-3)">${lead}</p>
      <textarea id="pt-code" readonly rows="5" style="width:100%;border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);padding:10px;font-size:var(--t-label);font-family:var(--font-mono);color:var(--color-text);outline:none;word-break:break-all;">${code}</textarea>
      <p style="font-size:var(--t-label);color:var(--color-neutral-600);line-height:1.55;margin:10px 0 var(--s-4)">${i18t('po_code_only_showing')}</p>
      <div style="display:flex;justify-content:flex-end;gap:var(--s-2)">
        <button id="pt-copy" class="ui-btn ui-btn-primary">${icon('copy','w-3 h-3')} ${i18t('po_copy_response_code')}</button>
        <button id="pt-code-done" class="ui-btn">${i18t('po_done')}</button>
      </div>
    </div>`;
  document.body.appendChild(ov);
  /* AND IT MOVES OUT OF THE WAY, like every other pop-up window here — one
     helper, one set of rules. See dragDialog in js/core.js. */
  const undrag = window.dragDialog ? window.dragDialog(ov.querySelector('[role="dialog"]')) : null;
  const close=()=>{ if(undrag){ try{ undrag(); }catch(e){ globalThis.hatiQuiet?.('views/portal:close (2)', e);} }
    ov.remove(); document.removeEventListener('keydown',onKey); };
  function onKey(e){ if(e.key==='Escape') close(); }
  document.addEventListener('keydown',onKey);
  ov.querySelector('#pt-code-done').addEventListener('click',close);
  ov.querySelector('#pt-copy').addEventListener('click',async()=>{
    const ta=ov.querySelector('#pt-code'); ta.select();
    try{ await navigator.clipboard.writeText(ta.value); }catch(e){ globalThis.hatiQuiet?.('views/portal:portalOfferResponseCode (2)', e); try{ document.execCommand('copy'); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalOfferResponseCode (3)', _);} }
    toast(i18t('po_response_code_copied'),'ok');
  });
  /* Deliberately no backdrop-click close — see the note above. */
  return code;
}
/* Signing where no verification code can be sent. The signature is real and
   binding; what is missing is HaTi's independent check that the signer holds
   that email address. Saying so here, on the record and on the certificate, is
   the difference between a weaker proof and a false one. */
/* ---------- the template form, on the counterparty's page ----------
   A contract created from a library template arrives with its form: blocks,
   field definitions, and the values filled so far. Open fields render as
   typed inputs — validated by the same registry as the owner's screen — and
   every change autosaves to the share (POST template-values), so a
   half-finished form survives a closed tab. Fixed wording has no editor here:
   the only door this page has into the document is the fields. */
function portalTemplateForm(p){ return (p && p.contract && p.contract.templateForm) || null; }
function portalTemplateValues(p){
  const form=portalTemplateForm(p);
  if(!form || !form.values || !Object.keys(form.values).length) return undefined;
  return { ...form.values };
}
function portalTemplateFormHtml(c,p){
  const form=portalTemplateForm(p);
  if(!form) return '';
  const fields=(form.fields||[]).filter(f=>f.fieldType!=='signature_name_title');
  if(!fields.length) return '';
  const values=form.values||{};
  const editable=!portalExecuted()&&!portalReadOnly();
  const INP='width:100%;border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);height:var(--field-h);padding:0 var(--field-pad-x);font:inherit;font-size:var(--field-size);outline:none';
  const required=fields.filter(f=>f.required);
  const filled=required.filter(f=>String(values[f.fieldKey]||'').trim()!=='');
  const inputFor=(f,idx)=>{
    const lib=(window.FIELD_LIB||{})[f.fieldType]||{input:'text',hint:''};
    const v=values[f.fieldKey]==null?'':String(values[f.fieldKey]);
    if(f.control==='guided'||f.fieldType==='select'){
      const opts=(f.options||[]).map(o=>`<option value="${esc(o)}"${v===o?' selected':''}>${esc(o)}</option>`).join('');
      return `<select data-ptf="${idx}" style="${INP}" ${editable?'':'disabled'}><option value="">${i18t('po_choose')}</option>${opts}</select>`;
    }
    if(lib.input==='textarea') return `<textarea data-ptf="${idx}" style="${INP};height:auto;padding:var(--field-pad-y) var(--field-pad-x);min-height:48px;resize:vertical" placeholder="${esc(lib.hint)}" ${editable?'':'disabled'}>${esc(v)}</textarea>`;
    if(lib.input==='file'||lib.input==='image')
      return `<div style="display:flex;align-items:center;gap:var(--s-2)">${v?`<span class="badge" style="background:var(--color-neutral-100);color:var(--color-neutral-700)">attached</span>`:''}<input type="file" data-ptf-file="${idx}" accept="${lib.input==='image'?'image/png,image/jpeg,image/webp':'*/*'}" style="font-size:var(--t-label)" ${editable?'':'disabled'}></div>`;
    const type={email:'email',tel:'tel',date:'date'}[lib.input]||'text';
    return `<input type="${type}" data-ptf="${idx}" value="${esc(v)}" placeholder="${esc(lib.hint)}" style="${INP}" ${editable?'':'disabled'}>`;
  };
  const groups=[];
  for(const f of fields){
    const name=f.section||'';
    let g=groups.find(x=>x.name===name);
    if(!g){ g={name,fields:[]}; groups.push(g); }
    g.fields.push(f);
  }
  return `
  <div id="pt-tplform" style="background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius);box-shadow:var(--shadow-sm);margin-bottom:18px;overflow:hidden">
    <div style="display:flex;align-items:center;gap:var(--s-2);padding:var(--s-3) var(--s-4);border-bottom:1px solid var(--color-divider)">
      <span style="font-family:var(--font-heading);font-weight:var(--w-strong);font-size:var(--t-body);flex:1">${i18t('po_fill_details')}</span>
      <span style="font-size:var(--t-label);color:${filled.length===required.length?'var(--st-green-fg)':'var(--st-amber-fg)'};font-weight:var(--w-strong)">${filled.length}/${required.length} required</span>
      <span id="pt-tplform-state" style="font-size:var(--t-label);color:var(--color-neutral-500)"></span>
    </div>
    <div style="padding:var(--s-3) var(--s-4);display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px">
      ${groups.map(g=>`
        ${g.name?`<div style="grid-column:1/-1;font-size:var(--t-micro);font-weight:var(--w-title);color:var(--color-neutral-500)">${esc(g.name)}</div>`:''}
        ${g.fields.map(f=>{
          const idx=form.fields.indexOf(f);
          return `<label style="display:block;min-width:0">
            <span style="display:block;font-size:var(--t-label);font-weight:var(--w-strong);margin-bottom:3px">${esc(f.label||f.fieldKey)}${f.required?' <span style="color:var(--st-ruby-fg)">*</span>':''}</span>
            ${inputFor(f,idx)}
            ${f.helpText?`<span style="display:block;font-size:var(--t-label);color:var(--color-neutral-500);margin-top:2px">${esc(f.helpText)}</span>`:''}
            <span data-ptf-err="${idx}" style="display:none;font-size:var(--t-label);color:var(--st-ruby-fg);margin-top:2px"></span>
          </label>`; }).join('')}`).join('')}
    </div>
  </div>`;
}
function wirePortalTemplateForm(p){
  const box=document.getElementById('pt-tplform');
  if(!box) return;
  const form=portalTemplateForm(p);
  const stateEl=()=>document.getElementById('pt-tplform-state');
  const commit=async(idx,value)=>{
    const f=form.fields[idx]; if(!f) return;
    const s=value==null?'':String(value).trim();
    const err=box.querySelector(`[data-ptf-err="${idx}"]`);
    if(s && window.fieldLibValidate){
      const problem=fieldLibValidate({label:f.label,field_key:f.fieldKey,field_type:f.fieldType,
        control:f.control,options:f.options,required:f.required}, s);
      if(err){ err.textContent=problem||''; err.style.display=problem?'block':'none'; }
      if(problem) return;                    // an invalid value never leaves the input
    } else if(err){ err.style.display='none'; }
    form.values=form.values||{};
    if(s==='') delete form.values[f.fieldKey]; else form.values[f.fieldKey]=s;
    // the document below is the rendering of this form — keep the two in step
    if(window.templateFormDocHtml){
      p.contract.redlineText=templateFormDocHtml(form);
      const doc=document.querySelector('#pt-doc article');
      if(doc && window.readOnlyDocHtml && window.renderDocHtml){
        /* The signing copy's own projection where it is drawn, so an answer
           typed into the form reads as a word on the page, not a tinted box;
           the pages re-break by themselves (the page-maker watches the sheet). */
        const html=renderDocHtml(p.contract.redlineText, window.RICH_FORMAT||'rich');
        doc.innerHTML=(window.docSignBodyHtml&&doc.closest('.pg-sign'))?docSignBodyHtml(html):readOnlyDocHtml(html);
        if(doc.closest('.pg-sign')&&!portalExecuted()&&window.pagesSignFlags) pagesSignFlags(doc,1);
        if(doc.closest('.pg-sign')) portalPaintSignMarks(p.contract);
      }
    }
    if(PORTAL_OPTS.token){
      const el=stateEl(); if(el) el.textContent='Saving…';
      try{
        await api('shares/'+PORTAL_OPTS.token+'/template-values','POST',{ values:{ [f.fieldKey]: s } });
        const el2=stateEl(); if(el2) el2.textContent='Saved — closing this tab loses nothing';
      }catch(e){ const el2=stateEl(); if(el2) el2.textContent='Could not save: '+(e.message||''); }
    }
  };
  box.querySelectorAll('[data-ptf]').forEach(el=>
    el.addEventListener('change',()=>commit(Number(el.getAttribute('data-ptf')),el.value)));
  box.querySelectorAll('[data-ptf-file]').forEach(el=>
    el.addEventListener('change',()=>{
      const file=el.files&&el.files[0]; if(!file) return;
      if(file.size>500*1024){ toast(i18t('po_attachments_500kb'),'err'); return; }
      const r=new FileReader();
      r.onload=()=>commit(Number(el.getAttribute('data-ptf-file')),String(r.result));
      r.readAsDataURL(file);
    }));

  /* The grey blanks in the document take clicks too: a typed input opens
     right where the reader is looking, validated and autosaved through the
     same commit as the panel above. Signature blanks route to the Sign
     button; file/stamp blanks route to the panel's file input. */
  const doc=document.getElementById('pt-doc');
  if(doc && !doc._tplWired){
    doc._tplWired=true;
    doc.addEventListener('click', e=>{
      const span=e.target.closest?.('.hati-field[data-field-key]');
      if(!span || portalExecuted() || portalReadOnly()) return;
      const key=span.getAttribute('data-field-key');
      const idx=(form.fields||[]).findIndex(f=>f.fieldKey===key);
      if(idx<0) return;
      const f=form.fields[idx];
      const flashPanel=()=>{
        const input=box.querySelector(`[data-ptf="${idx}"]`)||box.querySelector(`[data-ptf-file="${idx}"]`);
        if(!input) return;
        try{ input.scrollIntoView({block:'center',behavior:'smooth'}); }catch(_){ globalThis.hatiQuiet?.('views/portal:flashPanel (1)', _);}
        input.style.outline='2px solid var(--accent-solid)'; input.style.outlineOffset='1px';
        setTimeout(()=>{ input.style.outline=''; input.style.outlineOffset=''; },1600);
        try{ input.focus(); }catch(_){ globalThis.hatiQuiet?.('views/portal:flashPanel (2)', _);}
      };
      if(f.fieldType==='signature_name_title'||f.fieldType==='stamp_image'){
        toast(i18t('po_sigs_on_press_sign'));
        return;
      }
      const lib=(window.FIELD_LIB||{})[f.fieldType]||{input:'text',hint:''};
      if(lib.input==='file'||lib.input==='image'){ flashPanel(); return; }
      // in-place popover, same validation and autosave as the panel
      document.getElementById('ptf-pop')?.remove();
      const r=span.getBoundingClientRect();
      const pop=document.createElement('div');
      pop.id='ptf-pop';
      pop.style.cssText=`position:fixed;z-index:80;top:${Math.round(r.bottom+6)}px;left:${Math.round(Math.min(Math.max(8,r.left),(window.innerWidth||1200)-296))}px;width:284px;background:var(--color-surface);border:1px solid var(--color-divider);border-radius:var(--radius);box-shadow:var(--shadow-md);padding:10px var(--s-3)`;
      const INP='width:100%;border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);height:var(--field-h);padding:0 var(--field-pad-x);font:inherit;font-size:var(--field-size);outline:none';
      const v=(form.values||{})[f.fieldKey]==null?'':String(form.values[f.fieldKey]);
      const inputHtml=(f.control==='guided'||f.fieldType==='select')
        ? `<select data-ptf-pop style="${INP}"><option value="">${i18t('po_choose')}</option>${(f.options||[]).map(o=>`<option value="${esc(o)}"${v===o?' selected':''}>${esc(o)}</option>`).join('')}</select>`
        : lib.input==='textarea'
          ? `<textarea data-ptf-pop style="${INP};height:auto;padding:var(--field-pad-y) var(--field-pad-x);min-height:52px">${esc(v)}</textarea>`
          : `<input type="${({email:'email',tel:'tel',date:'date'})[lib.input]||'text'}" data-ptf-pop value="${esc(v)}" placeholder="${esc(lib.hint||'')}" style="${INP}">`;
      pop.innerHTML=`
        <div style="font-size:var(--t-label);font-weight:var(--w-strong);margin-bottom:5px">${esc(f.label||f.fieldKey)}${f.required?' <span style="color:var(--st-ruby-fg)">*</span>':''}</div>
        ${inputHtml}
        ${f.helpText?`<div style="font-size:var(--t-label);color:var(--color-neutral-500);margin-top:var(--s-1)">${esc(f.helpText)}</div>`:''}
        <div data-ptf-pop-err style="display:none;font-size:var(--t-label);color:var(--st-ruby-fg);margin-top:var(--s-1)"></div>`;
      document.body.appendChild(pop);
      const input=pop.querySelector('[data-ptf-pop]');
      let done=false; // Enter commits, then the focused input's blur fires change — one door only
      const away=ev=>{ if(!pop.contains(ev.target)) closePop(); };
      const closePop=()=>{ done=true; pop.remove(); document.removeEventListener('mousedown',away,true); };
      document.addEventListener('mousedown',away,true);
      const commitPop=()=>{
        if(done) return;
        const val=input?input.value:'';
        const s2=String(val||'').trim();
        if(s2 && window.fieldLibValidate){
          const problem=fieldLibValidate({label:f.label,field_key:f.fieldKey,field_type:f.fieldType,
            control:f.control,options:f.options,required:f.required}, s2);
          if(problem){ const err=pop.querySelector('[data-ptf-pop-err]'); err.textContent=problem; err.style.display='block'; return; }
        }
        closePop();
        Promise.resolve(commit(idx, val)).catch(err => globalThis.hatiQuiet?.('views/portal:commitPop', err));
        const panel=box.querySelector(`[data-ptf="${idx}"]`);
        if(panel) panel.value=s2;
      };
      input?.addEventListener('change',commitPop);
      input?.addEventListener('keydown',ev=>{ if(ev.key==='Enter') commitPop(); if(ev.key==='Escape') closePop(); });
      try{ input?.focus(); }catch(_){ globalThis.hatiQuiet?.('views/portal:wirePortalTemplateForm', _);}
    });
  }
}

async function portalSignUnverified(p, info){
  const box=document.getElementById('portal-result');
  box.innerHTML=`
    <div style="border:1px solid var(--st-amber-line);background:var(--st-amber-bg);border-radius:var(--radius);padding:13px;">
      <div style="display:flex;align-items:center;gap:6px;font-size:var(--t-meta);font-weight:var(--w-strong);color:var(--st-amber-fg);margin-bottom:5px;">${icon('alert','w-3.5 h-3.5')} Signing without an email check</div>
      <p style="font-size:var(--t-meta);color:var(--st-amber-fg);margin:0 0 10px;line-height:1.55;">${i18t('po_cannot_verify',{email:esc(info.email),how:i18t('po_not_independently_verified')})}</p>
      <button id="pt-unver-go" class="ui-btn ui-btn-lg ui-btn-primary" style="width:100%">${icon('finger','w-4 h-4')} ${i18t('po_sign_anyway')}</button>
      <button data-dlg-cancel id="pt-unver-cancel" type="button" class="ui-link" style="display:flex;width:100%;justify-content:center;margin:6px 0 0">${i18t('act_cancel')}</button>
    </div>`;
  document.getElementById('pt-unver-cancel').addEventListener('click',()=>{ box.innerHTML=''; portalSetIdle(); });
  document.getElementById('pt-unver-go').addEventListener('click',async()=>{
    const response={ v:1, kind:'hati-response', id:p.contract.id, docHash:p.docHash, action:'sign',
      name:info.name, title:info.title, email:info.email, comment:info.comment, at:nowISO(),
      templateValues:portalTemplateValues(p),
      signatureForm:info.sig?info.sig.form:null, signatureImage:info.sig?info.sig.image:null,
      signatureImageHash:info.sig?info.sig.imageHash:null,
      signatureTypedName:info.sig?info.sig.typedName:null, signatureFont:info.sig?info.sig.font:null };
    portalSetBusy('pt-sign','Signing…');
    try{
      await api('shares/'+PORTAL_OPTS.token+'/respond','POST',response);
      portalSetDone('pt-sign','Signed and sent');
      portalMarkSigned(p, { ...info, verified:false });
      box.innerHTML=`
        <div style="border:1px solid color-mix(in srgb,var(--st-green-dot) 30%,transparent);background:var(--st-green-bg);border-radius:var(--radius);padding:var(--s-4);text-align:center;">
          <div style="display:flex;align-items:center;justify-content:center;gap:6px;color:var(--st-green-fg);font-size:var(--t-body);font-weight:var(--w-strong);margin-bottom:var(--s-1);">${icon('check2','w-4 h-4')} Signed</div>
          <p style="font-size:var(--t-label);color:var(--color-neutral-700);margin:0;">Your signature has been delivered to ${esc(p.sharedBy)} at ${esc(p.org)}. It is recorded as not independently verified, because this server cannot send verification codes.</p>
        </div>`;
    }catch(e){ portalSetIdle(); toast(portalErrText(e),'err'); box.innerHTML=''; }
  });
}

/* two-step counterparty signing with email one-time code (server mode)

   W8: the code goes to the address the OWNER invited — the server reads it
   off the share record and ignores anything typed on this page. The old copy
   here said "signing with a different address is allowed (e.g. a colleague
   signs)"; that handover is exactly what W8 removes, because a code sent to
   a typed address proves control of A mailbox, not the RIGHT one. A
   colleague who should sign gets their own link on the signing route. */
let _ptLastOtpSend=0;   // L1: resend cooldown
async function portalStartOtp(p, info){
  const box=document.getElementById('portal-result');
  _ptLastOtpSend=Date.now();
  const invited=(PORTAL_OPTS.share&&PORTAL_OPTS.share.recipientEmail)||'';
  box.innerHTML=`<div style="border:1px solid var(--color-divider);background:var(--st-steel-bg);border-radius:var(--radius);padding:13px;font-size:var(--t-label);color:var(--color-neutral-700);">${i18t('po_sending_code_to')} <strong>${esc(invited||'the address this link was issued to')}</strong>…</div>`;
  let emailSent=true, sentTo=invited, emailWhy='';
  try{
    const r=await api('shares/'+PORTAL_OPTS.token+'/otp','POST',{});
    emailSent=r.emailSent!==false;
    sentTo=r.sentTo||invited;
    /* ---- THE REAL REASON, NOT ALWAYS "NOT CONFIGURED" ----
       The banner below blamed configuration whatever had happened. The route
       answers with mailReportPublic, which distinguishes "no provider on this
       server" from "the provider refused it" — the commonest real failure — and
       that sentence was being thrown away, so a workspace WITH email set up was
       told it had none. */
    emailWhy=r.emailError||'';
  }catch(e){
    /* The one refusal with no way forward on this page: the link records no
       address to verify against. Said in full, with the way out, rather than
       as a toast that scrolls away. */
    box.innerHTML=`<div style="border:1px solid var(--st-ruby-line);background:var(--st-ruby-bg);border-radius:var(--radius);padding:var(--s-3) 14px;font-size:var(--t-meta);line-height:1.55;color:var(--st-ruby-fg)"><b>${i18t('po_cannot_send_code')}</b> ${esc(portalErrText(e,' '))}</div>`;
    portalSetIdle();
    return;
  }
  box.innerHTML=`
    <div style="border:1px solid var(--color-divider);background:var(--color-surface);border-radius:var(--radius);padding:13px;">
      <div style="display:flex;align-items:center;gap:6px;font-size:var(--t-meta);font-weight:var(--w-strong);color:var(--color-text);margin-bottom:var(--s-1);">${icon('key','w-3.5 h-3.5')} ${i18t('po_verify_to_sign')}</div>
      <p style="font-size:var(--t-label);color:var(--color-neutral-600);margin:0 0 var(--s-2);line-height:1.5;">${i18t('po_sent_code_to',{email:esc(sentTo)})}</p>
      ${(sentTo&&info.email&&sentTo.toLowerCase()!==String(info.email||'').toLowerCase())?`<p style="margin:0 0 var(--s-2);font-size:var(--t-label);border-radius:var(--radius);background:color-mix(in srgb,var(--st-amber-dot) 10%,transparent);border:1px solid color-mix(in srgb,var(--st-amber-dot) 30%,transparent);color:var(--st-amber-fg);padding:6px 10px;line-height:1.5;">${i18t('po_code_goes_only_to_full',{email:esc(sentTo)})}</p>`:''}
      ${emailSent?'':`<p style="margin:0 0 var(--s-2);font-size:var(--t-label);border-radius:var(--radius);background:color-mix(in srgb,var(--st-amber-dot) 10%,transparent);border:1px solid color-mix(in srgb,var(--st-amber-dot) 30%,transparent);color:var(--st-amber-fg);padding:6px 10px;line-height:1.5;">${esc(emailWhy||i18t('po_code_not_sent_generic'))} ${i18t('po_ask_sender_for_code',{who:esc((PORTAL_OPTS.payload&&PORTAL_OPTS.payload.sharedBy)||i18t('po_the_sender'))})}</p>`}
      <input id="pt-otp" inputmode="numeric" maxlength="6" placeholder="______" style="width:100%;border:var(--fld-edge);border-bottom:var(--fld-under);background:var(--fld-bg);border-radius:var(--fld-r);padding:var(--s-2) 11px;text-align:center;font-size:18px;font-family:var(--font-mono);letter-spacing:.4em;color:var(--color-text);outline:none;"/>
      <button id="pt-otp-go" class="ui-btn ui-btn-lg ui-btn-primary" style="margin-top:var(--s-2);width:100%">${icon('finger','w-4 h-4')} ${i18t('po_verify_and_sign')}</button>
      <button id="pt-otp-resend" type="button" class="ui-link" style="display:flex;width:100%;justify-content:center;margin:6px 0 0">${i18t('po_resend_code')}</button>
    </div>`;
  document.getElementById('pt-otp-go').addEventListener('click',()=>portalVerifyAndSign(p, info));
  /* THEIR MARK, FAINT, IN THEIR BOX while the code is entered (O-1, picture
     6): they see where it goes before they confirm. */
  try{ portalPaintSignMarks(p.contract, { name:info.name, title:info.title, image:info.sig&&info.sig.image }); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalStartOtp (1)', _);}
  /* L1: a 30-second cooldown on Resend, with a live countdown, so rapid taps do
     not fire repeated sends (each of which silently resets the code and the
     input) and the signer gets an acknowledgement rather than nothing. */
  const resendBtn=document.getElementById('pt-otp-resend');
  const RESEND_COOLDOWN=30000;
  let _cd=null;
  const tickCooldown=()=>{
    const left=Math.ceil((RESEND_COOLDOWN-(Date.now()-_ptLastOtpSend))/1000);
    if(left>0){ resendBtn.disabled=true; resendBtn.style.opacity='.55'; resendBtn.style.cursor='default'; resendBtn.textContent=i18t('po_resend_code_in',{n:left}); }
    else { resendBtn.disabled=false; resendBtn.style.opacity=''; resendBtn.style.cursor='pointer'; resendBtn.textContent=i18t('po_resend_code'); if(_cd){ clearInterval(_cd); _cd=null; } }
  };
  tickCooldown(); _cd=setInterval(tickCooldown, 1000);
  resendBtn.addEventListener('click',()=>{
    if(Date.now()-_ptLastOtpSend < RESEND_COOLDOWN) return;
    if(_cd){ clearInterval(_cd); _cd=null; }
    Promise.resolve(portalStartOtp(p, info)).catch(err => globalThis.hatiQuiet?.('views/portal:portalStartOtp (2)', err));
  });
  document.getElementById('pt-otp').focus();
}
async function portalVerifyAndSign(p, info, opts){
  const held=(opts&&opts.verify)||'';   /* the proof the guest opened with (R10-7) */
  const codeVal=held?'':fval('pt-otp');
  if(!held && !/^\d{6}$/.test(codeVal)){ toast(i18t('po_enter_6_digit'),'err'); return; }
  /* ONE PRESS AT A TIME, from the moment the code is sent to be checked (see
     PORTAL_ACTIONS). A wrong code gives the buttons back. */
  const _otpBtn=document.getElementById('pt-otp-go');
  if(_otpBtn&&_otpBtn.disabled) return;
  portalSetBusy('pt-otp-go', i18t('po_sending'));
  let verify;
  // no email in the body: the server verified the address IT chose (W8), and
  // possession of the code is the whole proof
  if(held) verify=held;
  else{
    try{ const v=await api('shares/'+PORTAL_OPTS.token+'/verify-otp','POST',{ code:codeVal }); verify=v.verify; }
    catch(e){ portalSetIdle(); toast(portalErrText(e),'err'); return; }
    /* the new proof is the one the link now knows: kept where the link asks a code at the door, so the page's next
       look does not ask for a code again (R10-7) */
    if(PT_DOOR_CODED.has(PORTAL_OPTS.token)) portalTicketPut(PORTAL_OPTS.token, verify);
  }
  const response={ v:1, kind:'hati-response', id:p.contract.id, docHash:p.docHash, action:'sign',
    name:info.name, title:info.title, email:info.email, comment:info.comment, verify, at:nowISO(),
    templateValues:portalTemplateValues(p),
    signatureForm:info.sig?info.sig.form:null, signatureImage:info.sig?info.sig.image:null, signatureImageHash:info.sig?info.sig.imageHash:null,
    signatureTypedName:info.sig?info.sig.typedName:null, signatureFont:info.sig?info.sig.font:null };
  /* U-3: submit as a retryable step. A failure AFTER the code verified is the
     most expensive place in the whole product to lose feedback — a first-time
     counterparty cannot tell a success from a failure on a binding act. On
     error, an inline card with an explicit "Try signing again" is rendered into
     #portal-result (the verify token is still valid, so the retry re-sends the
     already-verified signature), instead of a toast that scrolls away while the
     success panel never appears. */
  const submitSigned=async()=>{
    const _retry=document.getElementById('pt-sign-retry');
    if(_retry){ if(_retry.disabled) return; portalSetBusy('pt-sign-retry', i18t('po_sending')); }
    try{
      await api('shares/'+PORTAL_OPTS.token+'/respond','POST',response);
      portalSetDone('pt-sign','Signed and sent');
      portalMarkSigned(p, { ...info, verified:true });
      document.getElementById('portal-result').innerHTML=`
        <div style="border:1px solid color-mix(in srgb,var(--st-green-dot) 30%,transparent);background:var(--st-green-bg);border-radius:var(--radius);padding:var(--s-4);text-align:center;">
          <div style="display:flex;align-items:center;justify-content:center;gap:6px;color:var(--st-green-fg);font-size:var(--t-body);font-weight:var(--w-strong);margin-bottom:var(--s-1);">${icon('check2','w-4 h-4')} Signed &amp; verified</div>
          <p style="font-size:var(--t-label);color:var(--color-neutral-700);margin:0;">${i18t('po_verified_delivered',{who:esc(p.sharedBy),org:esc(p.org)})}</p>
        </div>`;
    }catch(e){
      /* a held proof the link no longer knows (a newer code was asked since): the code is asked, as before (R10-7) */
      /* only the code's own refusal means the proof went stale; any other refusal is said as it is */
      /* (api() puts the code screen up for it: the guest proves the code again, then signs with the new proof) */
      if(held && e.status===401 && e.data && e.data.needsCode){ PT_DOOR_CODED.add(PORTAL_OPTS.token); portalTicketPut(PORTAL_OPTS.token, ''); portalSetIdle(); return; }
      const out=document.getElementById('portal-result');
      if(out){
        out.innerHTML=`
          <div style="border:1px solid var(--st-ruby-line);background:var(--st-ruby-bg);border-radius:var(--radius);padding:14px;">
            <div style="display:flex;align-items:center;gap:6px;color:var(--st-ruby-fg);font-size:var(--t-body);font-weight:var(--w-strong);margin-bottom:var(--s-1);">${icon('alert','w-4 h-4')} ${i18t('po_signature_failed')}</div>
            <p style="font-size:var(--t-label);color:var(--color-neutral-700);margin:0 0 10px;line-height:1.5;">${esc(portalErrText(e,'The connection dropped before your signature was recorded.'))} You’re already verified — you can try again without a new code.</p>
            <button id="pt-sign-retry" class="ui-btn ui-btn-lg ui-btn-primary" style="width:100%">${icon('finger','w-4 h-4')} Try signing again</button>
          </div>`;
        document.getElementById('pt-sign-retry')?.addEventListener('click',submitSigned);
      } else toast(portalErrText(e),'err');
    }
  };
  await submitSigned();
}

/* ---------- PDF export (print pipeline) ---------- */
/* The contract text itself, for an uploaded/migrated document. The export used
   to print only the certificate and the audit trail, on the reasoning that the
   original file is a separate attachment — but a PDF of a contract that doesn't
   contain the contract is not much use. Print the extracted text, labelled for
   what it is: a transcription. The stored file stays the authoritative copy. */
function uploadedTextForPrint(c){
  const u=c.upload||{};
  // a rich working text prints as the document it is, sanitised at render
  const rich=!!(window.isRich && isRich(c.format) && c.redlineText);
  const raw=String((c.redlineText||u.extractedText||'')).trim();
  const text=rich?richToText(raw):raw;
  if(!text) return `
    <p style="font-size:var(--t-label);color:var(--st-ruby-fg);line-height:1.6;">No machine-readable text could be extracted from this file, so the wording cannot be printed here. Refer to the original document (<strong>${esc(u.fileName||'attached file')}</strong>).</p>`;
  const body=rich
    ? renderDocHtml(raw, RICH_FORMAT)
    : (window.documentTextHtml)
    ? documentTextHtml(raw,{size:'11px', lh:'1.55'})
    : `<div style="white-space:pre-wrap;font-size:var(--t-label);line-height:1.55">${raw.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}</div>`;
  return `
    <div style="margin-top:22px;">
      <div style="font-family:var(--font-doc);font-weight:var(--w-strong);font-size:var(--t-body);border-bottom:1px solid var(--color-doc-rule);padding-bottom:6px;margin-bottom:10px;color:var(--color-doc-text);">
        Contract text${(window.uploadWordingEdited?uploadWordingEdited(c):!!c.redlineText)?' (working text)':''}
      </div>
      ${body}
      <p class="doc-muted" style="font-size:var(--t-figure);margin-top:10px;line-height:1.5;">${i18t('po_text_extracted_from')} <strong>${esc(u.fileName||'the uploaded file')}</strong>${(window.uploadWordingEdited?uploadWordingEdited(c):!!c.redlineText)?' and edited in HaTi':''}. Signatures, stamps and page layout are not reproduced — the stored original file remains the authoritative document.</p>
    </div>`;
}
/* THE EXECUTION BLOCK, FOR PRINT.

   A signed contract's page carries the seal roundel, who signed and how, the
   sealed text fingerprint and the document seal. The printed copy carried none
   of it: exportPDF took its body from docBody(), which only folds the block in
   when `c.status === 'Signed' && c.execution.html` — a frozen body captured at
   signing. A contract signed without one, or an uploaded document (whose body
   is the file, not HTML), printed with the wording, a lone SHA-256 box and an
   audit trail: no signatures, no "Executed & Sealed", nothing to show it had
   been executed at all. The one page that most needs to prove it was signed was
   the one that did not.

   Rendered here explicitly rather than hoped for, and written in INLINE styles
   because the print sheet does not carry the application's stylesheet — the
   page's own block is built from utility classes that print as unstyled text.
   The wording and the values are the page's; only the styling is restated. */
/* DID HATI TAKE THIS SIGNATURE?

   The only question that decides whether a printed page carries HaTi's marks.
   A contract executed on paper, or in somebody else's system, and then filed
   here was not signed by us and is not ours to stamp — printing it must give
   back what was filed and nothing more. Adding a seal, a fingerprint or an
   audit trail to a document somebody else executed is HaTi asserting a part in
   an act it had no part in.

   Same for a document merely uploaded and never signed here: there is no
   execution to attest, so there is nothing to attest to. */
const printIsHatiExecuted = c =>
  String(c.status||'')==='Signed' && !isExternallyExecuted(c)
  && (Array.isArray(c.signatures) ? c.signatures.length > 0 : false);

function printExecutionBlock(c){
  if(!printIsHatiExecuted(c)) return '';
  const external=false;
  const u=c.upload||{};
  const hash=external?(u.fileHash||'—'):((c.hash&&c.hash!=='PRE-SEEDED')?c.hash:'—');
  const sigs=Array.isArray(c.signatures)?c.signatures:[];
  const partyLabel=s=>s.party==='counterparty'?'Counterparty':s.party==='first'?'First party':(s.role||'Signer');
  const cap=s=>(window.signatureCapacity?signatureCapacity(s):'')||'';
  const cell=s=>`
    <td style="vertical-align:top;padding:0 10px 10px 0;width:50%;">
      <div style="border:1px solid var(--color-divider);border-radius:var(--radius);padding:9px 11px;">
        <div style="font-size:var(--t-figure);letter-spacing:.08em;text-transform:uppercase;color:#5F6D6B;margin-bottom:3px;">${esc(partyLabel(s))}</div>
        ${(window.sigImageSrc?sigImageSrc(s.image):'')?`<img src="${esc(sigImageSrc(s.image))}" alt="" style="height:38px;max-width:190px;object-fit:contain;display:block;margin:2px 0 5px;"/>`:''}
        <div style="font-weight:var(--w-strong);font-size:var(--t-meta);">${esc(s.name||'—')}${cap(s)?', '+esc(cap(s)):''}</div>
        <div style="font-size:var(--t-label);color:#5F6D6B;line-height:1.5;">${esc([s.email,s.form?s.form+' signature':s.method,s.at?fmtDT(s.at):''].filter(Boolean).join(' · '))}</div>
      </div>
    </td>`;
  const rows=[];
  for(let i=0;i<sigs.length;i+=2) rows.push(`<tr>${cell(sigs[i])}${sigs[i+1]?cell(sigs[i+1]):'<td></td>'}</tr>`);
  const sigTable=sigs.length
    ? `<table style="width:100%;border-collapse:collapse;margin-top:10px;">${rows.join('')}</table>`
    : `<div style="margin-top:10px;border:1px solid var(--color-divider);border-radius:var(--radius);padding:9px 11px;font-size:var(--t-label);color:#5F6D6B;">${c.signatory?('Signed by '+esc(c.signatory)):'Signatories not recorded'}</div>`;
  return `
    <div style="margin-top:26px;page-break-inside:avoid;border:1px solid ${external?'#8fa8c2':'var(--st-green-line)'};border-radius:var(--radius);padding:var(--s-4) 18px;background:${external?'#f2f6fa':'#f2f8f4'};">
      <table style="width:100%;border-collapse:collapse;"><tr>
        <td style="width:70px;vertical-align:top;">
          <svg width="62" height="62" viewBox="0 0 96 96" aria-hidden="true">
            <circle cx="48" cy="48" r="46" fill="#fff"/>
            <circle cx="48" cy="48" r="46" fill="none" stroke="${external?'var(--color-accent)':'#086B54'}" stroke-width="2"/>
            <circle cx="48" cy="48" r="38" fill="${external?'color-mix(in srgb,var(--color-accent) 11%,transparent)':'rgba(8,107,84,.10)'}" stroke="${external?'#8fa8c2':'#C79A3E'}" stroke-width="1.5"/>
            <text x="48" y="45" text-anchor="middle" font-family="Inter, system-ui, Arial, Helvetica, sans-serif" font-weight="700" font-size="12" fill="${external?'#3f6087':'var(--st-green-dot)'}">${external?'ON FILE':'SEALED'}</text>
            <text x="48" y="58" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="7" fill="${external?'var(--color-accent)':'var(--st-green-fg)'}">${external?'MIGRATED':'SHA-256'}</text>
          </svg>
        </td>
        <td style="vertical-align:top;">
          <div style="font-family:Inter,system-ui,-apple-system,'Segoe UI',Arial,sans-serif;font-weight:var(--w-title);font-size:16px;">${external?'Executed outside HaTi':'Executed &amp; Sealed'}</div>
          <div style="font-size:var(--t-label);color:#5F6D6B;margin-top:2px;line-height:1.5;">${external
            ? `Signed before it was migrated into HaTi. <strong>${i18t('po_no_esig_here')}</strong> — the signatures are on the original document.`
            : ((c.execution&&c.execution.esignature)||jxEsignatureShort())}</div>
          ${external?'':sigTable}
          ${(!external&&!isUpload(c))?`<div style="margin-top:10px;border:1px solid var(--color-divider);border-radius:var(--radius);padding:9px 11px;">
            <div style="font-size:var(--t-figure);letter-spacing:.08em;text-transform:uppercase;color:#5F6D6B;margin-bottom:3px;">${i18t('po_sealed_fingerprint')}</div>
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:var(--t-label);word-break:break-all;">${esc((c.execution&&c.execution.textHash)||'—')}</div>
          </div>`:''}
          <div style="margin-top:10px;border-radius:var(--radius);padding:10px var(--s-3);background:#1d1f20;color:#f4f5f6;">
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:var(--t-figure);letter-spacing:.08em;color:#c79a3e;margin-bottom:3px;">${external?'ORIGINAL FILE FINGERPRINT (SHA-256)':'DOCUMENT SEAL (SHA-256)'}</div>
            <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:var(--t-label);word-break:break-all;">${esc(hash)}</div>
            <div style="font-size:var(--t-label);color:#b9bec4;margin-top:var(--s-1);">${esc((window.contractSignedLabel?contractSignedLabel(c):c.signedAt)||'Timestamp recorded')}</div>
          </div>
        </td>
      </tr></table>
    </div>`;
}

/* Two exports, because a signed contract gets sent to people and also gets
   filed, and those want opposite things.

   The DISTRIBUTION copy is what leaves the building: the customer's letterhead,
   the wording, the signatures. Nothing that says which software produced it.
   HaTi's masthead used to print above the customer's own branding on their own
   contract, and "Generated by HaTi CLM" used to sit under it — neither was ever
   a decision, they were simply always on, and on a document going to a
   counterparty they read as somebody else's advertising on your paper.

   The RECORD copy is what you keep: the same document plus HaTi's attestation
   of the part it played — the seal and the audit trail. That evidence is worth
   having the first time a counterparty argues about when they signed, which is
   why the answer here is to separate the two rather than delete one. It is the
   same split DocuSign draws between the agreement and its certificate.

   The audit trail was already gated on HaTi having actually executed the
   contract (printIsHatiExecuted) — a document signed on paper or in someone
   else's system never carried it. That gate is untouched; `record` narrows it
   further to the copy that asked for it. */
/* The signing copy's pages for a print: drawn off-screen with the same
   builder the Signing tab uses, broken into pages by the same page-maker, and
   rebuilt one box per sheet of A4. '' where nothing can be measured. */
function exportSignPagesHtml(c, execBlock){
  if(!window.signCopySheetHtml||!window.pagesLayout||!window.pagesPrintPages||typeof document==='undefined') return '';
  const host=document.createElement('div');
  host.className='pp-measure';
  host.innerHTML=signCopySheetHtml(c,{ wrapId:'pp-wrap', canvasId:'' });
  document.body.appendChild(host);
  try{
    const sheet=host.querySelector('.pg-sheet');
    const art=sheet&&sheet.querySelector('article');
    if(!sheet||!art) return '';
    /* The execution, once, in its print dress — as the one long sheet printed it. */
    if(execBlock){ art.querySelectorAll('.seal-in,[data-anchor="sig"]').forEach(n=>n.remove()); art.insertAdjacentHTML('beforeend',execBlock); }
    const info=pagesLayout(sheet,{ mode:'sign', pageH:window.PG_SIGN_H||1122.5, gap:0,
      running:window.pagesLetterheadName?pagesLetterheadName(c):'',
      marks:window.pagesMarksFor?pagesMarksFor(c):null,
      foot:(label,k,n)=>window.pagesSignFoot?pagesSignFoot(c,label,k,n):'',
      frame:sheet.getAttribute('data-pg-frame')||'' });
    if(!info) return '';
    return pagesPrintPages(sheet);
  }catch(_){ globalThis.hatiQuiet?.('views/portal:exportSignPagesHtml', _); return ''; }
  finally{ host.remove(); }
}
function exportPDF(c, opts){
  /* NOTHING LEAVES BEFORE JAMBO HAS READ IT (owner, 2 Dec 2026): asked before the door opens (readGateAsk) */
  if (!(opts && (opts._rgOk || opts.record)) && typeof readGateOn === 'function' && readGateOn(c)){ readGateAsk(c).then(ok => { if (ok) exportPDF(c, Object.assign({}, opts || {}, { _rgOk: true })); }).catch(err => globalThis.hatiQuiet?.('views/portal:exportPDF', err)); return; }
  const record = !!(opts && opts.record);
  let bodyHtml;
  if(isUpload(c) && !printIsHatiExecuted(c)){
    /* A document that came in from outside and was not signed here prints as
       the wording it arrived with, and nothing else. The certificate card that
       used to head it — file name, size, value, status, fingerprint — is HaTi's
       filing metadata, and stapling it to somebody else's executed contract
       makes the print a HaTi artefact rather than a copy of the agreement. */
    bodyHtml=uploadedTextForPrint(c);
  } else if(isUpload(c)){
    // Signed HERE, on an uploaded base: the original file is a separate
    // attachment, so the print is the certificate for the signature we took.
    const u=c.upload||{};
    bodyHtml=`
      <div style="border:1px solid var(--color-divider);border-radius:var(--radius);padding:var(--s-4);margin-bottom:var(--s-4);">
        <div style="font-family:Inter,system-ui,-apple-system,'Segoe UI',Arial,sans-serif;font-weight:var(--w-title);font-size:var(--t-card);margin-bottom:2px;">${esc(c.name)}</div>
        <div style="font-size:var(--t-label);color:#5F6D6B;margin-bottom:10px;">${esc(i18t('po_external_received',{who:c.counterparty||'—',folder:FOLDERS[c.folder].name}))}</div>
        <table style="font-size:var(--t-label);border-collapse:collapse;">
          <tr><td style="padding:2px var(--s-3) 2px 0;color:#5F6D6B;">${i18t('po_original_file')}</td><td style="font-weight:var(--w-strong);">${esc(u.fileName||'—')} (${u.size?Math.round(u.size/1024):0} KB)</td></tr>
          <tr><td style="padding:2px var(--s-3) 2px 0;color:#5F6D6B;">${i18t('po_value')}</td><td style="font-weight:var(--w-strong);">${!isMonetary(c)?'Non-monetary':(c.value?(window.fmtMoneyOf?fmtMoneyOf(c):fmtMoney(c.value)):'—')}</td></tr>
          <tr><td style="padding:2px var(--s-3) 2px 0;color:#5F6D6B;">Status</td><td style="font-weight:var(--w-strong);">${c.status}</td></tr>
          <tr><td style="padding:2px var(--s-3) 2px 0;color:#5F6D6B;">${i18t('po_file_fingerprint')}</td><td style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:var(--t-figure);word-break:break-all;">${u.fileHash||'—'}</td></tr>
        </table>
      </div>
      <p style="font-size:var(--t-label);color:#1B2A28;line-height:1.6;">${isExternallyExecuted(c)
        ? `This is a HaTi <strong>filing record</strong> for a contract executed outside HaTi and migrated in. No electronic signature was taken in HaTi — the signatures are on the original document (<strong>${esc(u.fileName||'the attached file')}</strong>), which is retained here and travels with this record. The fingerprint below identifies that exact file; it is not a signature.`
        : `This is a HaTi signing certificate for an externally-supplied contract. The original document (<strong>${esc(u.fileName||'the attached file')}</strong>) is retained in HaTi and travels with this certificate. The seal below binds this certificate to that exact file by its SHA-256 fingerprint.`}</p>
      ${uploadedTextForPrint(c)}`;
  } else {
    const holder=document.createElement('div');
    /* docBody folds the page's own execution block into a frozen body. That
       block is built from the application's utility classes, which the print
       sheet does not carry, so it prints as a heap of unstyled text — and the
       print-styled block below would then be the second copy. Take the wording
       only, and let printExecutionBlock render the execution once, properly. */
    holder.innerHTML=docBody(c,{ marks:false });   /* a copy that leaves the building carries no scan marks */
    holder.querySelectorAll('.seal-in, [data-anchor="sig"]').forEach(n=>n.remove());
    /* An unfilled blank prints as a paper form's blank line — an underscore
       run, never the on-screen grey box and never the field's label. */
    holder.querySelectorAll('.hati-field').forEach(n=>{
      const line=document.createElement('span');
      line.style.cssText='display:inline-block;min-width:130px;border-bottom:1px solid #5F6D6B;';
      line.innerHTML='&nbsp;';
      n.replaceWith(line);
    });
    holder.querySelectorAll('input').forEach(inp=>{
      const span=document.createElement('span');
      span.style.cssText="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:var(--w-strong);border-bottom:1px solid #A9B3B1;padding:0 3px;";
      span.textContent=(window.fieldDisplayValue?fieldDisplayValue(inp):(inp.value||inp.getAttribute('value')||''))||'________';
      inp.replaceWith(span);
    });
    bodyHtml=holder.innerHTML;
  }
  /* Built once, and it decides whether the bare seal box below is needed: the
     execution block already carries the seal, and printing both put the same
     fingerprint on the page twice — which on a document about provenance reads
     like two different seals. */
  const execBlock=printExecutionBlock(c);
  /* Whether this page may carry HaTi's marks at all. Everything below the
     document — the seal box, the audit trail — is HaTi describing its own part
     in the contract, and on a document we did not execute we had none. */
  const marks=printIsHatiExecuted(c) && record;
  /* The trail is stored text and is printed as text (26 Sep 2026, the
     overnight clean-up): its lines carry what colleagues typed, and this page
     is written into a window that runs in our own origin. */
  const audit=(c.audit||[]).map(e=>`
    <tr><td style="padding:3px 10px 3px 0;white-space:nowrap;color:#5F6D6B;">${esc(fmtDT(e.at))}</td>
    <td style="padding:3px 10px 3px 0;font-weight:var(--w-strong);">${esc(e.action)}</td>
    <td style="padding:3px 0;">${esc(e.detail)} <span style="color:#5F6D6B;">(${esc(e.user)})</span></td></tr>`).join('');
  // The masthead, the audit trail and the contract now share one family — the
  // platform runs on the design's two faces throughout. The contract is still a
  // document surface and still carries the document ink, measure and leading,
  // exactly as it does on screen, so the PDF matches the page it came from.
  /* The design travels to paper too: the same inline-styled header/footer the
     screen shows, the ruled page border where the design has one, and — for a
     raw upload whose own layout is baked into the file — the branded cover
     page in front of the transcription (DESIGN-contract-designer.md §5).
     The band bleeds to the sheet edge only on the DISTRIBUTION copy: the
     record copy stacks HaTi's masthead above the letterhead, and a bled band
     would print over it. */
  const printDesign=window.resolveDocBranding?resolveDocBranding(c):null;
  const printCover=(printDesign&&printDesign.designId&&isUpload(c)&&!record&&window.docDesignCoverPageHtml)?docDesignCoverPageHtml(printDesign,c):'';
  /* ---- THE PDF IS THE SIGNING COPY'S OWN PAGES (Young ruled 25 Sep 2026) ----
     "Signing copy — the Signing tab, the other side's signing link, Export to
     PDF, Print." Our own paper prints as the signing copy's pages, built by the
     same page-maker the Signing tab draws with, so the break points, the
     letterhead, the running head and "Page 2 of 6" are the screen's. The
     execution prints once, at the end of the wording, as it always has. HaTi's
     own record — the masthead, the seal box, the audit trail — follows the
     agreement on pages of its own, never above page one, where it would push
     every page off its sheet. Where there is no layout to measure (a stage
     with no browser) or the paper is theirs, the one long sheet prints
     exactly as before. */
  const signPages=(!isUpload(c)&&typeof exportSignPagesHtml==='function')?exportSignPagesHtml(c,execBlock):'';
  if(signPages){
    const recordPart=record?`<div class="pp-record" style="font-family:Inter,system-ui,-apple-system,'Segoe UI',Arial,sans-serif;padding:64px 84px;color:#1d1f20;break-before:page;page-break-before:always">
      <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid var(--color-accent);padding-bottom:10px;margin-bottom:var(--s-6);">
        <div style="font-weight:var(--w-title);font-size:18px;">HaTi <span style="font-weight:var(--w-body);font-size:var(--t-label);color:#5F6D6B;">${i18t('po_contract_lifecycle')}</span></div>
        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:var(--t-label);color:#5F6D6B;">${(window.contractRef?contractRef(c):c.id)} · generated ${fmtDT(nowISO())}</div>
      </div>
      ${marks&&(!execBlock)&&c.hash&&c.hash!=='PRE-SEEDED'?`<div style="margin-bottom:var(--s-6);padding:var(--s-3);border:1px solid var(--color-divider);border-radius:var(--radius);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:var(--t-label);word-break:break-all;"><strong>${isExternallyExecuted(c)?'SHA-256 ORIGINAL FILE FINGERPRINT':'SHA-256 DOCUMENT SEAL'}</strong><br/>${isExternallyExecuted(c)?((c.upload&&c.upload.fileHash)||'—'):c.hash}<br/><span style="color:#5F6D6B;">${(window.contractSignedLabel?contractSignedLabel(c):c.signedAt)||''}${isExternallyExecuted(c)?' · executed outside HaTi':''}</span></div>`:''}
      ${marks&&audit?`<div><div style="font-weight:var(--w-strong);font-size:var(--t-body);border-bottom:1px solid var(--color-divider);padding-bottom:6px;margin-bottom:var(--s-2);">${i18t('po_audit_trail')}</div><table style="font-size:var(--t-label);border-collapse:collapse;width:100%;">${audit}</table></div>`:''}
      <div style="margin-top:var(--s-6);font-size:var(--t-figure);color:#A9B3B1;text-align:center;">Generated by HaTi CLM · ${FIRST_PARTY}</div>
    </div>`:'';
    document.getElementById('print-root').innerHTML=`<div class="pp-doc">${signPages}</div>${recordPart}`;
    if(window.pagesPrintPageRule) pagesPrintPageRule(true);
    if (!(typeof window!=='undefined' && window.PORTAL_MODE)){
      logAudit(c,'Exported',record?'Full record exported (seal and audit trail)':'PDF export generated');
      persist(c); renderAuditSection(c);
    }
    window.print();
    return;
  }
  document.getElementById('print-root').innerHTML=`
    <div${printDesign&&window.docDesignPaperAttr?docDesignPaperAttr(printDesign):''} style="font-family:Inter,system-ui,-apple-system,'Segoe UI',Arial,sans-serif;max-width:760px;margin:0 auto;padding:var(--s-8) var(--s-6);color:#1d1f20;${printDesign&&window.docDesignPaperStyle?docDesignPaperStyle(printDesign):''}">
      ${record?`<div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid var(--color-accent);padding-bottom:10px;margin-bottom:var(--s-6);">
        <div style="font-family:Inter,system-ui,-apple-system,'Segoe UI',Arial,sans-serif;font-weight:var(--w-title);font-size:18px;">HaTi <span style="font-weight:var(--w-body);font-size:var(--t-label);color:#5F6D6B;">${i18t('po_contract_lifecycle')}</span></div>
        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:var(--t-label);color:#5F6D6B;">${(window.contractRef?contractRef(c):c.id)} · generated ${fmtDT(nowISO())}</div>
      </div>`:''}
      ${window.templateBrandingHeaderHtml?templateBrandingHeaderHtml(c,record?{}:{bleedX:24,bleedY:32}):''}
      ${printCover}
      <div class="doc-surface">${printDesign&&window.docStructureBodyHtml?docStructureBodyHtml(printDesign,bodyHtml):bodyHtml}</div>
      ${window.templateBrandingFooterHtml?templateBrandingFooterHtml(c):''}
      ${execBlock}
      ${marks&&(!execBlock)&&c.hash&&c.hash!=='PRE-SEEDED'?`<div style="margin-top:var(--s-6);padding:var(--s-3);border:1px solid var(--color-divider);border-radius:var(--radius);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:var(--t-label);word-break:break-all;"><strong>${isExternallyExecuted(c)?'SHA-256 ORIGINAL FILE FINGERPRINT':'SHA-256 DOCUMENT SEAL'}</strong><br/>${isExternallyExecuted(c)?((c.upload&&c.upload.fileHash)||'—'):c.hash}<br/><span style="color:#5F6D6B;">${(window.contractSignedLabel?contractSignedLabel(c):c.signedAt)||''}${isExternallyExecuted(c)?' · executed outside HaTi':''}</span></div>`:''}
      ${marks&&audit?`<div style="margin-top:var(--s-6);page-break-inside:avoid;"><div style="font-family:Inter,system-ui,-apple-system,'Segoe UI',Arial,sans-serif;font-weight:var(--w-strong);font-size:var(--t-body);border-bottom:1px solid var(--color-divider);padding-bottom:6px;margin-bottom:var(--s-2);">${i18t('po_audit_trail')}</div><table style="font-size:var(--t-label);border-collapse:collapse;width:100%;">${audit}</table></div>`:''}
      ${record?`<div style="margin-top:var(--s-6);font-size:var(--t-figure);color:#A9B3B1;text-align:center;">Generated by HaTi CLM · ${FIRST_PARTY}</div>`:''}
    </div>`;
  /* ---- A READER'S OWN COPY IS NOT AN ENTRY IN OUR RECORD (15 Aug 2026) ----
     The counterparty can print from their link now, and this is the one
     function that does it. Their page holds a contract rebuilt from a share
     payload: it is not the record, nothing they do to it may be written to the
     record, and persist() from that seat would push a reconstruction back over
     the real one. renderAuditSection is not on their page at all.
     THE PRINT ITSELF IS UNCHANGED — same wording, same branding, same seal
     block; only what we write down about it differs by seat. Our own exports go
     on being audited exactly as before. */
  if (!(typeof window!=='undefined' && window.PORTAL_MODE)){
    logAudit(c,'Exported',record?'Full record exported (seal and audit trail)':'PDF export generated');
    persist(c); renderAuditSection(c);
  }
  window.print();
}

function metrics(){
  // Prefer server-computed aggregates (accurate at any scale, even when the
  // client only holds a capped working set); fall back to the in-memory set.
  const s=state.serverStats;
  if(s) return { totalValue:s.totalValue||0, pending:s.pending||0, signed:s.signed||0,
    declined:s.declined||0, drafts:s.drafts||0, expired:s.expired||0, expiredValue:s.expiredValue||0 };
  const cs=(state.contracts||[]).filter(c=>!c.archived);   // the shelf is off the books (WO-5)
  /* ACTIVE VALUE IS THE VALUE OF WHAT IS STILL RUNNING. This counted every
     contract that was not Declined, so a supply agreement that ended in 2023
     went on contributing its whole face value to the headline figure on the
     dashboard for ever. See contractExpired in js/core.js — the same read the
     status chip and the calendar use, so the number and the badges agree. */
  const gone=c=>!!(window.contractExpired&&contractExpired(c));
  const active=cs.filter(c=>c.status!=='Declined'&&!gone(c));
  const expired=cs.filter(gone);
  return {
    totalValue:active.reduce((s, c) => fxPlus(s, (window.fxHomeValue?fxHomeValue(c):Number(c.value||0))),0),
    pending:cs.filter(c=>c.status==='Under Review').length,
    signed:cs.filter(c=>c.status==='Signed').length,
    declined:cs.filter(c=>c.status==='Declined').length,
    drafts:cs.filter(c=>c.status==='Draft').length,
    expired:expired.length,
    expiredValue:expired.reduce((s, c) => fxPlus(s, (window.fxHomeValue?fxHomeValue(c):Number(c.value||0))),0),
  };
}
async function refreshStats(){
  if(!API_MODE()) return;
  /* THE SIDEBAR READS THESE FIGURES TOO (26 Sep 2026, the overnight clean-up):
     the Contracts door prints serverStats.total, and nothing repainted it when
     the figures landed — so archiving or deleting a contract left the door one
     step behind the page until the next navigation (measured). */
  try{ state.serverStats=await api('stats'); if(state.view==='dashboard') renderDashboard();
    if(window.updateSidebarCounts) updateSidebarCounts(); }catch(e){ globalThis.hatiQuiet?.('views/portal:refreshStats', e);}
}

/* ═══ AN EXPIRED OR WITHDRAWN LINK, THE NEW LOOK (round 8, as drawn; the company's "new look for people outside") ═══
   Nothing from the agreement: who sent it and the day it stopped, what the holder can do — ask for a new link (the
   one press, POST /api/shares/:token/ask-new: the sender is told in HaTi and by email) and that no assistant answers
   here. The drawing's response-code box is not built: HaTi has no step that takes a code on an expired link. */
function portalGoneNlHtml(opts){
  const w = opts.goneWho || {}, org = w.org || i18t('pnl_the_sender'), sender = w.sender || org, exp = opts.gone === 'expired';
  const day = w.expiredAt ? (()=>{ try{ return new Date(w.expiredAt).toLocaleDateString(typeof langLocale==='function'?langLocale():'en-GB',{ day:'numeric', month:'long' }); }catch(_){ globalThis.hatiQuiet?.('views/portal:portalGoneNlHtml', _); return ''; } })() : '';
  const head = exp ? (day ? i18t('pnl_exp_said', { org, day }) : i18t('pnl_exp_said_nodate', { org })) : i18t('pnl_rev_said', { org });
  const tok = PORTAL_OPTS && PORTAL_OPTS.token || opts.token || (location.hash.match(/^#share=t:([^&]+)/) || [])[1] || '';
  const asked = !!w.linkAsked;
  const askRow = exp && tok ? `<div class="pnl-row"><span>${esc(i18t('pnl_ask_new'))}</span><b id="pnl-ask-said">${esc(asked ? i18t('pnl_asked', { who: sender }) : i18t('pnl_ask_who', { who: sender }))}</b>${asked ? '<i></i>' : `<button type="button" class="ui-link" id="pnl-ask" data-tok="${esc(tok)}">${esc(i18t('pnl_ask'))}</button>`}</div>` : '';
  return `<div class="pnl-wrap"><header class="pnl-bar"><b>HaTi</b><span>${esc(w.contractName ? i18t('pnl_bar_from', { org }) : i18t('pnl_bar_from', { org }))}</span><span class="pnl-sp"></span><span>${esc(i18t('pnl_not_signed'))}</span></header>
    <main class="pnl-gone"><span class="pnl-ic" aria-hidden="true">${typeof icon==='function'?icon(exp?'clock':'ban','w-5 h-5'):''}</span>
      <h1>${esc(i18t(exp ? 'pnl_exp_h' : 'pnl_rev_h'))}</h1>${!exp && (w.contractName || w.sender) ? `<p id="pt-gone-who" class="pnl-who">${w.contractName ? `<b>${esc(w.contractName)}</b>` : ''}${w.contractName && w.sender ? ' \u00b7 ' : ''}${w.sender ? esc(i18t('po_gone_from', { who: w.sender + (w.org ? ', ' + w.org : '') })) : ''}</p>` : ''}<p class="pnl-say">${esc(head)} ${esc(i18t('pnl_nothing'))}</p>
      <div class="pnl-cap">${esc(i18t('pnl_can_do'))}</div>
      ${askRow}
      <p class="pnl-foot">${esc(i18t('pnl_no_assistant', { org }))}</p></main></div>`;
}
function portalGoneNlWire(opts){
  const b = document.getElementById('pnl-ask');
  if (b) b.addEventListener('click', async () => { b.disabled = true;
    try{ const r = await fetch('api/shares/' + encodeURIComponent(b.getAttribute('data-tok')) + '/ask-new', { method:'POST', headers:{ 'content-type':'application/json' }, body:'{}' });
      if (!r.ok) throw new Error(((await r.json().catch((err)=> { globalThis.hatiQuiet?.('views/portal:portalGoneNlWire', err); return ({}); })).error) || 'refused');
      const w = opts.goneWho || {}, said = document.getElementById('pnl-ask-said'); if (said) said.textContent = i18t('pnl_asked', { who: w.sender || w.org || i18t('pnl_the_sender') }); b.remove();
      if (typeof toast === 'function') toast(i18t('pnl_asked_toast'), 'ok'); }
    catch(e){ b.disabled = false; if (typeof toast === 'function') toast((e && e.message) || String(e), 'err'); } });
}
Object.assign(window,{portalOutHeadRefresh,portalOutSendWhy,portalReaderClause,portalReaderClauseSet,portalNotesReadSend,portalReact,portalLiveTake,portalLiveStart,portalOutShort,portalOutWhereHtml,portalOutWhereSideHtml,portalOutSignHtml,portalOutSignSideHtml,portalOutSignSteps,portalOutAlertsHtml,portalOutPaintSide,portalOutHistExtra,portalOutReadHtml,portalOutCardMore,portalOutNotesN,portalWasNow,portalWasNowHtml,portalPanelTabsHtml,portalPanelTab,portalShortDay,portalGoneNlHtml,portalGoneNlWire,portalOutOn,portalOutAsks,portalOutBarHtml,portalOutSideHtml,portalOutFootHtml,portalOutPaintNotes,portalOutPaint,portalOutFace,portalOutHeadHtml,portalOutSyncLink,portalOutPropose,portalOutSendHtml,portalOutHistoryHtml,portalWriteFootHtml,portalWriteSend,portalAskDiffers,portalOpenAsks,portalMyPartyName,portalWithNames,portalTurnWait,portalSignHold,portalSignedHere,portalSignedRecord,portalReceiptHtml,portalLiveSignatures,portalPaintSignMarks,portalCodeScreen,portalTicket,portalTicketPut,portalMaskAddress,portalSigningStarted,portalSigningOrderHtml,portalSendLines,portalSendCheck,portalTurn,portalSignPaneHtml,portalExportPdf,portalExportWord,portalAskReason,portalSetTab,portalTabsHtml,portalWhereHtml,portalHistoryScreen,portalDayWords,portalNewsSig,portalLandingTab,portalHandedOver,portalDeliveryState,portalReadySpent,portalAlerts,portalOpenNotes,portalNotesClose,portalNotesPaint,portalNotesShellHtml,portalNegoComment,portalNoteDone,portalSeatNoticesHtml,portalBellHtml,portalAlertsShellHtml,portalAlertsBodyHtml,
  portalAlertsOpen,portalAlertsClose,portalPaintAlerts,wirePortalAlerts,portalAlertsStyle,
  portalGoToChange,portalPressSend,PT_READ_KEY,ptReadMap,ptRevisionKey,ptRevisionRead,ptSetRevisionRead,portalHideRevisedBanner,portalShowRevisedBanner,portalWireRevisedBanner,portalRevisedBanner,portalChangedText,openPortalCompare,PORTAL_POLL_MS,portalRenderOpts,portalSignature,portalBusy,portalPollDecide,portalUpdatedNoticeHtml,portalShowUpdatedNotice,portalRefreshNow,portalStartPolling,portalStopPolling,portalExecuted,portalReadOnly,printExecutionBlock,printIsHatiExecuted,portalChangeSummaryHtml,portalNegoHtml,portalNegoContract,portalNegoFootHtml,wirePortalNego,wirePortalNegoFoot,PORTAL_OPTS,portalSignUnverified,portalDiscussHtml,wirePortalDiscuss,portalDiscussTopics,portalClauseNotes,portalClauseUnits,portalClauseText,portalClauseEditorHtml,wirePortalClauseEditor,portalProposedText,portalThreadHtml,portalOpenPointsHtml,exportPDF,exportSignPagesHtml,metrics,uploadedTextForPrint,portalEntry,portalRespond,portalStartOtp,portalVerifyAndSign,refreshStats,renderSharePortal,renderShareDormant,renderShareViewer,renderShareHistory,portalViewerRedlineHtml,renderShareWorkbench,portalIssuedForSigning,portalCanDerive,portalDeriveView,openDerivedLinkDialog,portalReadingBtnsHtml,portalEnsureResponderName,portalEditHtml,portalOpenEditor});
