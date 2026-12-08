// HaTi — THE NEGOTIATION DESK: who is working this negotiation, and who sends.
/* ============================================================
   THE GAP THIS FILLS

   Two questions stand between a person and a redline today: what is your role
   (Admin, Editor, Viewer) and which value streams can you see. Pass both and
   you may change any wording in any contract in that stream. There is no third
   question, so there is no idea of "this negotiation is Young's".

   In a room of three that is fine. It fails the afternoon two people are
   redrafting the same clause without knowing it, and it fails badly the day
   somebody publishes a round the person actually running the deal never agreed
   to. Nothing in the product stopped either.

   So a negotiation now opens a DESK, and the desk asks the third question:
   ARE YOU ON THIS ONE?

   FOUR SEATS, and the whole design rests on the line between the middle two:

     INITIATOR    whoever started it. Stamped once, never changes, grants
                  nothing. It is history — "where did this come from" a year on.
     LEAD         exactly one, accountable, and the ONLY person who reaches the
                  counterparty. Defaults to the initiator; transferable.
     CONTRIBUTOR  named by the lead. Full hands on our own draft — write
                  redlines, correct anyone's wording, comment, escalate. Nothing
                  they do travels.
     READER       everybody else with stream access. Reads the document, the
                  redlines and the history, has no hands, and has one button:
                  ask to join.

   THE LINE: PROPOSING IS NOT REACHING. A contributor may write anything into
   our draft; only the lead may put it in front of the other side. Every hard
   case — reviewers, handovers, holidays, an admin stepping in — resolves
   against that one sentence.

   IT IS THE REVIEW FEATURE'S OWN WALL, ONE STEP EARLIER. js/review.js already
   narrows a person this way: a reviewer corrects wording but cannot publish a
   round, close one, or answer the counterparty. The desk reuses that posture
   rather than inventing a second one, which is why rlActorHeld — the view-side
   reading FIVE renderers ask — is the place the two meet.

   WHAT THE COUNTERPARTY LEARNS: the lead's name, because a deal has a named
   contact and always has. Nothing else. Not the contributors, not the desk,
   not that a colleague asked to join and was refused. buildSharePayload is an
   allow-list, so that is true by construction — and restated in the tests,
   because "true by construction" holds only until somebody adds a field.

   READING NEVER WRITES. deskInit creates c.desk; only the acts call it. The
   same lesson js/review.js records at reviewInit, and for the same reason: a
   render that stamps an empty object onto every contract anybody looks at
   turns every repaint into a save.
   ============================================================ */

/* ---- EVERY SHELL FUNCTION IS REACHED THROUGH `window`, AND IT HAS TO BE ----
   js/core.js declares its shell as `const currentUser = …`, `const getUsers =
   …`. A `const` at the top of a script is a LEXICAL binding, not a property of
   the global object, so a bare call here resolves to core.js's own copy and can
   never be substituted in a harness. js/review.js carries this warning in
   almost these words, and it is repeated rather than shared because the trap is
   invisible when you fall into it.

   `state` is the opposite case and is left BARE on purpose: it is core.js's
   `const state` and there is no window.state at all, so `window.state && …`
   reads as "no settings" forever — which is exactly how the review gate was
   silently disabled on every workspace that switched it on. */
const _dkNow = () => (window.nowISO ? window.nowISO() : new Date().toISOString());
const _dkMe = () => (window.currentUser ? window.currentUser() : null) || null;
const _dkSay = (msg, kind) => { if (window.toast) window.toast(msg, kind); };
const _dkAudit = (c, action, detail) => { if (window.logAudit) window.logAudit(c, action, detail); };
const _dkSave = c => { if (window.persist) window.persist(c); };
function _dkState(){
  try{ if (typeof state !== 'undefined' && state) return state; }catch(_){ globalThis.hatiQuiet?.('desk:_dkState', _);}
  return (typeof window !== 'undefined' && window.state) || null;
}
const _dkE = s => String(s == null ? '' : s)
  .replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const _dkIsAdmin = u => { const me = u || _dkMe(); return !!(me && me.role === 'admin'); };
/* A REASON IS A SENTENCE, NOT AN ESSAY. js/review.js learned this when a pasted
   Copilot answer became the banner; the same box, the same cap, before the same
   thing happens to the lead's decisions card. */
const DK_WHY_MAX = 300;
const _dkClamp = (s, n) => {
  const t = String(s == null ? '' : s).trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
};

/* ---------- the store ----------
   ONE object per contract, and every field on it is about people rather than
   wording. The change model neither reads it nor hashes it — same relationship
   `ch.review` has, and for the same reason: a change is evidence, and a desk is
   an internal arrangement that may be rearranged all day without the record of
   what was proposed moving an inch. */
function deskInit(c){
  if (!c) return null;
  if (!c.desk || typeof c.desk !== 'object' || Array.isArray(c.desk)) c.desk = {};
  if (!Array.isArray(c.desk.contributors)) c.desk.contributors = [];
  if (!Array.isArray(c.desk.joinRequests)) c.desk.joinRequests = [];
  return c.desk;
}
/* THE READ, and it is a read. See the header note on reviewInit. */
function deskOf(c){
  return (c && c.desk && typeof c.desk === 'object' && !Array.isArray(c.desk)) ? c.desk : null;
}
/* A desk exists and has not been closed. Absence is meaningful and is NOT an
   error: every contract that existed before this feature has no desk, and no
   desk means the behaviour this product has always had. Nothing is locked
   retroactively — see deskMayRedline. */
function deskIsOpen(c){
  const d = deskOf(c);
  return !!(d && d.leadId && !d.closedAt);
}
function deskLead(c){
  const d = deskOf(c);
  if (!d || !d.leadId) return null;
  return { id: d.leadId, name: d.leadName || '', email: d.leadEmail || null };
}
function deskInitiator(c){
  const d = deskOf(c);
  if (!d || !d.byId) return null;
  return { id: d.byId, name: d.by || '' };
}
/* Matched on ID FIRST and name second — two colleagues with one name is a real
   workspace and a record written before ids were stamped is a real old record,
   so both are tried in the order that cannot be spoofed. Lifted from
   reviewIsReviewer deliberately: one matching rule for the whole product. */
function _dkSamePerson(a, b){
  if (!a || !b) return false;
  if (a.id && b.id) return String(a.id) === String(b.id);
  return !!a.name && String(a.name) === String(b.name);
}
function deskIsLead(c, u){
  const me = u || _dkMe();
  const lead = deskLead(c);
  return !!(me && lead && _dkSamePerson(lead, me));
}

/* ---------- opening it ----------
   THE CLAIM IS THE FIRST ACT, NOT A FORM. A dialog nobody asked for in front of
   the first redline somebody types is a dialog they will learn to dismiss, and
   an ownership model people dismiss is worse than none — it records the wrong
   name with the same confidence as the right one.

   So the desk is claimed by whoever first files a change on our side, through
   negoFileChange, which is the one funnel every authoring path in the product
   converges on: direct edit, the clause library, Copilot, both playbook
   entrances and the Word round-trip. A path that files a change claims the
   desk; there is no second place to remember.

   AND IT CAN BE CLAIMED DELIBERATELY, from the header, by somebody who wants to
   name a different lead before any wording exists. Same function, same audit
   line — the deliberate route just passes a lead. */
function deskOpen(c, o = {}){
  if (!c) return null;
  const me = _dkMe();
  const lead = o.lead || me;
  if (!lead || !lead.id) return null;
  const d = deskInit(c);
  /* ALREADY CLAIMED IS NOT AN ERROR AND MUST NOT BE A SILENT OVERWRITE. Two
     people press at the same moment; the first wins and the second is told who
     leads, rather than quietly taking it from them. */
  if (d.leadId && !d.closedAt) return d;
  const starter = o.by || me || { id: null, name: 'System' };
  /* The initiator is stamped ONCE. Re-opening a closed desk keeps whoever
     started the negotiation in the first place — that is the fact the field
     exists to hold, and rewriting it would make it a duplicate of the lead. */
  if (!d.byId){
    d.by = String(starter.name || 'System');
    d.byId = starter.id || null;
    d.openedAt = _dkNow();
  }
  d.leadId = lead.id;
  d.leadName = String(lead.name || '');
  d.leadEmail = lead.email || null;
  d.leadSince = _dkNow();
  d.closedAt = null;
  _dkAudit(c, 'Negotiation desk',
    `Negotiation opened by ${d.by} — ${d.leadName}${_dkSamePerson(lead, starter) ? '' : ', named by ' + String(starter.name || 'System')} leads it`);
  return d;
}

/* The funnel's hook. Deliberately quiet: it returns the desk or null and says
   nothing to anybody, because filing a redline is the act the person meant to
   perform and a toast about desk bookkeeping on top of it is noise.

   OUR SIDE ONLY. A change arriving from the counterparty — through a link, a
   returned .docx, or typed in on their behalf — is not somebody in this office
   starting work, and letting it claim the desk would hand the negotiation to
   whoever happened to import their response. */
function deskClaimOnFile(c, side){
  if (!c) return null;
  if (side !== 'owner') return null;
  if (deskIsOpen(c)) return deskOf(c);
  const me = _dkMe();
  if (!me || !me.id) return null;
  return deskOpen(c, { lead: me, by: me });
}

/* ---------- the contributors ----------
   A LIST OF PEOPLE, and the only thing on the desk that changes often. Named by
   the lead, and by an admin — see deskMayManage.

   WHAT REMOVAL DOES NOT DO: it does not touch their drafts. The work belongs to
   the desk rather than to the person who typed it, and a removal that deleted
   wording would be the single most damaging thing this feature could do — you
   take somebody off a deal on Friday and lose four clauses of redlining with
   them. They lose the hands; the work stays where it is. */
function deskContributors(c){
  const d = deskOf(c);
  return (d && Array.isArray(d.contributors)) ? d.contributors : [];
}
function deskIsContributor(c, u){
  const me = u || _dkMe();
  if (!me) return false;
  return deskContributors(c).some(p => _dkSamePerson(p, me));
}
/* Lead or contributor: the people ON THE ROSTER. This is the membership
   question, and it is not the same as "may this person work here" — see
   deskHasSeat directly below, which is what everything actually asks. */
function deskIsMember(c, u){
  const me = u || _dkMe();
  return !!(me && (deskIsLead(c, me) || deskIsContributor(c, me)));
}
/* ---- BEING ASKED TO REVIEW LETS YOU IN WITHOUT JOINING ----
   The design said this from the first day and the first four stages did not
   build it, which broke the internal review outright. Reported off a screenshot
   (Young, 09 Aug 2026): "as an internal reviewer, I can't click on any of these
   buttons. They are frozen."

   Three faults, one cause — the desk was treating a reviewer as a stranger:

     · wireNegotiationTab wires the verdict buttons only when the room is
       editable (`opts.canEdit !== false`), and the mount takes that flag from
       deskMayRedline. A reviewer who was not also a contributor therefore had
       Cleared / Held / Note DRAWN AND DEAD — the exact dead-button fault this
       codebase warns about in four other places.
     · js/review.js's own rule is that a reviewer may correct the wording of the
       clause they were handed; the update-in-place rule folds it into the same
       change. The desk refused that write, so the one thing the review feature
       exists to allow stopped working.
     · The reader's band told them to ask to join a negotiation they had already
       been asked, by name, to do a job on.

   So an OPEN REVIEW IS A SEAT. It is temporary, it expires when they hand back,
   and it is narrow: reviewMyChangeIds already limits a reviewer's card column
   to the clauses they were given, so the seat cannot become a way to work the
   rest of the round. What it deliberately does NOT grant is deskMaySend —
   nothing a reviewer does reaches the counterparty, which is what BOTH features
   already say in their own words. */
function deskReviewSeat(c, u){
  if (typeof window.reviewMineOpen !== 'function') return false;
  try{ return reviewMineOpen(c, u || _dkMe()).length > 0; }catch(_){ globalThis.hatiQuiet?.('desk:deskReviewSeat', _); return false; }
}
/* The question everything asks: may this person put a hand on our draft here.
   Roster, or an open review. */
function deskHasSeat(c, u){
  const me = u || _dkMe();
  return !!(me && (deskIsMember(c, me) || deskReviewSeat(c, me)));
}
/* ---------- what seat is this person in ----------
   'lead' | 'contributor' | 'reader', or null meaning THERE IS NO DESK — which
   is not the same as being a reader and must never be flattened into it. No
   desk is every contract written before this feature and every contract nobody
   has started negotiating; it means "the old rules", and the old rules let any
   Editor with stream access work. Returning 'reader' there would lock the whole
   back catalogue on the morning this shipped. */
function deskRole(c, u){
  const me = u || _dkMe();
  if (!me || !deskIsOpen(c)) return null;
  if (deskIsLead(c, me)) return 'lead';
  if (deskIsContributor(c, me)) return 'contributor';
  return 'reader';
}
/* WHO MAY CHANGE THE ROSTER. The lead, because it is their negotiation, and an
   admin, so nothing is stuck when somebody is away — the same two answers
   reviewMayCancel gives, for the same reason. A contributor cannot add another
   contributor: being let in is not the same as being able to let others in, and
   a roster that grows sideways is a roster nobody is accountable for. */
function deskMayManage(c, u){
  const me = u || _dkMe();
  if (!me || !deskIsOpen(c)) return false;
  return _dkIsAdmin(me) || deskIsLead(c, me);
}

/* ============================================================
   THE RULE — and it is OFF unless somebody switches it on
   ============================================================
   Same shape as the internal-review gate next to it in Settings, and off by
   default for the same reason js/review.js gives in its own words: a gate
   nobody asked for that appears after an update and stops everybody's work is
   not a feature, it is an outage.

   TWO STAGES SHIPPED BEFORE THIS ONE so the desks could be watched filling up
   with real names first. Turning this on is the moment the names start to mean
   something. */
const DESK_RULE_DEFAULT = { on: false, staleDays: 5 };
function deskCfg(){
  const st = _dkState();
  const s = (st && st.settings) || {};
  const g = (s.deskRule && typeof s.deskRule === 'object') ? s.deskRule : {};
  return { on: !!g.on, staleDays: Number(g.staleDays || DESK_STALE_DAYS) };
}
function saveDeskCfg(g){
  const st = _dkState();
  if (!st) return null;
  st.settings = st.settings || {};
  st.settings.deskRule = { on: !!(g && g.on),
    staleDays: Math.max(1, Number((g && g.staleDays) || DESK_STALE_DAYS)) };
  if (window.saveSettings) Promise.resolve(window.saveSettings()).catch(err => globalThis.hatiQuiet?.('desk:saveDeskCfg', err));
  return st.settings.deskRule;
}
const deskEnforced = () => deskCfg().on;

/* ---------- THE TWO PREDICATES EVERYTHING ASKS ----------
   Both answer TRUE wherever the desk has nothing to say, and the order of the
   escapes matters:

   - The rule is off. Nothing changes for anybody, which is what "off by
     default" has to mean or the default is a lie.
   - There is no desk. Every contract written before this feature, and every one
     nobody has started negotiating. No desk means the old rules, and the old
     rules let any Editor with stream access work. Answering false here would
     lock the whole back catalogue on the morning this shipped.
   - No signed-in person. A portal reader, a scenario harness, a background
     render. The desk is about colleagues; it has no opinion here, and the
     counterparty's own wall is a different mechanism entirely. */
function deskMayRedline(c, u){
  if (!deskEnforced()) return true;
  if (typeof window !== 'undefined' && window.PORTAL_MODE) return true;
  if (!deskIsOpen(c)) return true;
  const me = u || _dkMe();
  if (!me) return true;
  /* THE SEAT, not the roster — an open review is a seat. See deskHasSeat. */
  return deskHasSeat(c, me);
}
/* REACHING THE COUNTERPARTY IS THE LEAD'S ACT, and an admin is not exempt: they
   take the lead first, which writes an audit line and changes the chip on
   everybody's screen. Power is fine. Silent power is not. */
function deskMaySend(c, u){
  if (!deskEnforced()) return true;
  if (typeof window !== 'undefined' && window.PORTAL_MODE) return true;
  if (!deskIsOpen(c)) return true;
  const me = u || _dkMe();
  if (!me) return true;
  return deskIsLead(c, me);
}
/* ---- A NOTE TO THE OTHER SIDE IS THE LEAD'S TOO (Deep Check R15-2, 30 Nov 2026; Claude's recommendation on the
   owner's "use your recommendations", for the owner to check) ----
   A note in an outside party's room reaches them, so with the desk rule on it is written by the lead or an admin
   (the server's own reading: POST /api/contracts/:id/messages, the mention route's outside half). A note in our own
   room (Internal) stays open to everybody who may edit. The same four escapes as deskMaySend. */
function deskMayShareNote(c, u){
  if (!deskEnforced()) return true;
  if (typeof window !== 'undefined' && window.PORTAL_MODE) return true;
  if (!deskIsOpen(c)) return true;
  const me = u || _dkMe();
  if (!me) return true;
  return me.role === 'admin' || deskIsLead(c, me);
}
function deskShareNoteBlock(c, u){
  if (deskMayShareNote(c, u)) return null;
  const lead = deskLead(c) || { name: '' };
  return i18t('dk_block_note', { who: lead.name });
}
/* The refusal in one sentence, or null. Every door that refuses prints exactly
   what these return, so the workbench, the share dialog, the readiness panel
   and the funnel cannot each invent their own account of the same rule — the
   discipline reviewGateMessage already keeps. */
function deskBlockMessage(c, u){
  if (deskMayRedline(c, u)) return null;
  const lead = deskLead(c) || { name: '' };
  return i18t('dk_block_redline', { who: lead.name });
}
function deskSendBlock(c, u){
  if (deskMaySend(c, u)) return null;
  const lead = deskLead(c) || { name: '' };
  return deskIsMember(c, u) ? i18t('dk_block_send', { who: lead.name })
    : i18t('dk_block_redline', { who: lead.name });
}

/* Who can be put on a desk. Viewers are out — a viewer cannot change wording
   anywhere else in the product, so a contributor's seat they could not use
   would be a promise the screen cannot keep. The lead is out because they are
   already here, and anyone already on the desk is out for the same reason.

   AND THEY MUST BE ABLE TO OPEN THE CONTRACT. A member restricted to other
   value streams never sees this one — the server keeps it out of every query
   they make — so adding them files a name against a document they cannot
   reach. js/review.js refuses the same thing on the same grounds, and the
   server refuses it for both. */
function deskCandidates(c){
  const lead = deskLead(c);
  const on = new Set(deskContributors(c).map(p => String(p.id || p.name)));
  const folder = c && c.folder;
  const reaches = u => {
    if (!folder || typeof window.canAccessFolder !== 'function') return true;
    try{ return canAccessFolder(folder, u); }catch(_){ globalThis.hatiQuiet?.('desk:reaches', _); return true; }
  };
  return (window.getUsers ? window.getUsers() : []).filter(u =>
    u && u.role !== 'viewer'
    && !(lead && String(u.id) === String(lead.id))
    && !on.has(String(u.id))
    && reaches(u));
}
const _dkEmail = s => String(s || '').trim().toLowerCase();
const _dkIsEmailish = s => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(String(s || '').trim());
/* Best matches first. Same scoring as the review's picker and deliberately so —
   two lists of colleagues that ranked differently would read as one of them
   being broken. */
function deskSearchPeople(q, limit, c){
  const all = deskCandidates(c);
  const s = String(q || '').trim().toLowerCase();
  if (!s) return { hits: all.slice(0, limit || 8), total: all.length };
  const score = u => {
    /* an address is searched by who may see it (#12, colleagueEmailShown); a whole address typed still finds them */
    const mail = typeof window.colleagueEmailShown === 'function' && !!window.colleagueEmailShown();
    const n = String(u.name || '').toLowerCase(), e = mail ? _dkEmail(u.email) : '';
    if (!e && _dkEmail(u.email) === s) return 0;
    if (e === s || n === s) return 0;
    if (n.startsWith(s) || e.startsWith(s)) return 1;
    if (n.indexOf(s) >= 0 || e.indexOf(s) >= 0) return 2;
    return 9;
  };
  return (() => {
    const hits = all.map(u => ({ u, r: score(u) })).filter(x => x.r < 9)
      .sort((a, b) => a.r - b.r || String(a.u.name).localeCompare(String(b.u.name)))
      .map(x => x.u);
    return { hits: hits.slice(0, limit || 8), total: hits.length };
  })();
}
/* What a typed string resolves to: { ok, user } or { ok:false, why }, where
   `why` is a sentence and is printed as-is. FIVE refusals with five different
   sentences, because "not a member", "a viewer", "already on this desk", "the
   lead" and "no such person" are five different mistakes and a single grey
   "invalid" tells you which of them you made: none. */
function deskResolvePerson(q, c, pickedId){
  const raw = String(q || '').trim();
  if (!raw) return { ok: false, why: i18t('dk_pick_someone') };
  /* a person chosen off the list stands while the box still says their name (the list shows no address, #12) */
  const chosen = pickedId != null && pickedId !== '' ? (window.getUsers ? window.getUsers() : []).find(u => u && String(u.id) === String(pickedId)) : null;
  const typed = raw.indexOf('<') >= 0 ? raw.slice(raw.indexOf('<') + 1).replace('>', '').trim() : raw;
  const s = typed.toLowerCase();
  const all = (window.getUsers ? window.getUsers() : []);
  let hit = (chosen && String(chosen.name || '').trim().toLowerCase() === s ? chosen : null)
    || all.find(u => u && _dkEmail(u.email) === s)
    || all.find(u => u && String(u.name || '').trim().toLowerCase() === s);
  if (!hit){
    const near = all.filter(u => u && (String(u.name || '').toLowerCase().indexOf(s) >= 0
      || _dkEmail(u.email).indexOf(s) >= 0));
    if (near.length === 1) hit = near[0];
    else if (near.length > 1) return { ok: false, why: i18t('dk_who_ambiguous', { n: near.length }) };
  }
  if (!hit) return { ok: false,
    why: _dkIsEmailish(typed) ? i18t('dk_who_not_a_member', { email: typed }) : i18t('dk_who_no_match') };
  if (hit.role === 'viewer') return { ok: false, why: i18t('dk_who_is_viewer', { who: hit.name }) };
  if (deskIsLead(c, hit)) return { ok: false, why: i18t('dk_who_is_lead', { who: hit.name }) };
  if (deskIsContributor(c, hit)) return { ok: false, why: i18t('dk_who_already_on', { who: hit.name }) };
  if (c && c.folder && typeof window.canAccessFolder === 'function'){
    let reaches = true;
    try{ reaches = canAccessFolder(c.folder, hit); }catch(_){ globalThis.hatiQuiet?.('desk:deskResolvePerson', _); reaches = true; }
    if (!reaches) return { ok: false, why: i18t('dk_who_no_stream', { who: hit.name }) };
  }
  return { ok: true, user: hit };
}

function deskAddContributor(c, user, o = {}){
  if (!c || !user || !user.id) return null;
  const actor = o.by || _dkMe();
  if (!o.force && !deskMayManage(c, actor)){
    _dkSay(i18t('dk_only_lead_manages', { who: (deskLead(c) || {}).name || '' }), 'err');
    return null;
  }
  if (deskIsContributor(c, user) || deskIsLead(c, user)) return null;
  const d = deskInit(c);
  const row = { id: user.id, name: String(user.name || ''), email: user.email || null,
    at: _dkNow(), byId: (actor && actor.id) || null, by: String((actor && actor.name) || 'System') };
  d.contributors.push(row);
  /* Answering an outstanding request IS adding them, so the request is settled
     here rather than left to whichever caller happened to know about it. */
  _dkSettleJoin(c, user.id, 'approved', actor);
  _dkAudit(c, 'Negotiation desk',
    `${row.name} added as a contributor by ${row.by}`);
  return row;
}
function deskRemoveContributor(c, userId, o = {}){
  const actor = o.by || _dkMe();
  if (!o.force && !deskMayManage(c, actor)){
    _dkSay(i18t('dk_only_lead_manages', { who: (deskLead(c) || {}).name || '' }), 'err');
    return null;
  }
  const d = deskOf(c);
  if (!d || !Array.isArray(d.contributors)) return null;
  const i = d.contributors.findIndex(p => String(p.id) === String(userId));
  if (i < 0) return null;
  const [gone] = d.contributors.splice(i, 1);
  _dkAudit(c, 'Negotiation desk',
    `${gone.name} removed as a contributor by ${String((actor && actor.name) || 'System')}`
    + ' — their drafts stay on the record');
  return gone;
}

/* ---------- handing over ----------
   THE LEAD MOVES, THE INITIATOR DOES NOT. Who started a negotiation is history;
   who is answerable for it today is a live fact, and conflating them would mean
   the record forgot where the deal came from the first time somebody went on
   leave.

   The outgoing lead stays on the desk as a contributor. They were working this
   an hour ago and almost certainly still have wording in flight; dropping them
   to a reader in the same keystroke would be a second, unasked-for decision. */
function deskHandover(c, user, o = {}){
  if (!c || !user || !user.id) return null;
  const actor = o.by || _dkMe();
  if (!o.force && !deskMayManage(c, actor)){
    _dkSay(i18t('dk_only_lead_manages', { who: (deskLead(c) || {}).name || '' }), 'err');
    return null;
  }
  const d = deskOf(c);
  if (!d || !d.leadId) return null;
  const was = deskLead(c);
  if (String(was.id) === String(user.id)) return null;
  /* The new lead may have been a contributor; they cannot be both. */
  const i = d.contributors.findIndex(p => String(p.id) === String(user.id));
  if (i >= 0) d.contributors.splice(i, 1);
  if (was.id && !deskIsContributor(c, was))
    d.contributors.push({ id: was.id, name: was.name, email: was.email || null,
      at: _dkNow(), by: String((actor && actor.name) || 'System'), wasLead: true });
  d.leadId = user.id;
  d.leadName = String(user.name || '');
  d.leadEmail = user.email || null;
  d.leadSince = _dkNow();
  /* ---- THE ONE THING ON THIS DESK THAT TRAVELS ----
     A counterparty has a named contact on our side; that is ordinary commercial
     practice and is already what the portal shows. So when the contact changes,
     they are TOLD, in one sentence, on the next round — rather than discovering
     it because a different name appeared at the top of a page.
     That is the whole difference between a handover and being quietly passed
     around, and it is why this is stamped rather than left implicit.

     Bound to the ROUND it was made in, so the sentence travels once. A note
     that repeated on every round afterwards would read as an error. */
     d.announce = (o.tell === false) ? null : {
    from: was.name, to: d.leadName, at: _dkNow(),
    round: (window.negoRound ? (() => { try{ return negoRound(c); }catch(_){ globalThis.hatiQuiet?.('desk:deskHandover', _); return null; } })() : null),
  };
  _dkSettleJoin(c, user.id, 'approved', actor);
  _dkAudit(c, 'Negotiation desk',
    `Lead handed from ${was.name} to ${d.leadName} by ${String((actor && actor.name) || 'System')}`
    + `${d.announce ? ` — ${c.counterparty || 'the counterparty'} will be told on the next round` : ' — the counterparty will not be told'}`);
  return deskLead(c);
}
/* What the counterparty should be told, or null. Read by buildSharePayload and
   by nothing else. It answers null once the round has moved on, so the sentence
   goes out once. */
function deskAnnouncement(c){
  const d = deskOf(c);
  const a = d && d.announce;
  if (!a || !a.to) return null;
  if (a.round != null && window.negoRound){
    let now = null;
    try{ now = negoRound(c); }catch(_){ globalThis.hatiQuiet?.('desk:deskAnnouncement', _); now = null; }
    if (now != null && Number(now) !== Number(a.round)) return null;
  }
  return i18t('dk_cp_notice', { who: a.to });
}

/* ---------- THE PRICE OF ONE DOOR OUT ----------
   Make one person the only route to the counterparty and the deal goes quiet
   the week they are on leave. That is the failure this whole design would
   otherwise introduce, and it is the counterparty's experience of it that
   matters: they are not waiting on our internal arrangements, they are waiting
   on an answer.

   So: when is the OTHER SIDE waiting on us? Read from the change model rather
   than from a timestamp somebody has to remember to set — the earliest of their
   proposals we have not answered is exactly the moment they started waiting,
   and it is already on the record with a date on it.

   WORKING DAYS, because five calendar days over an Easter weekend is not a
   week of silence and flagging it as one teaches people to ignore the flag. */
function _dkWorkingDaysBetween(a, b){
  const from = new Date(a), to = new Date(b);
  if (isNaN(from) || isNaN(to)) return 0;
  let n = 0;
  const cur = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  while (cur < end){
    cur.setDate(cur.getDate() + 1);
    const wd = cur.getDay();
    if (wd !== 0 && wd !== 6) n++;
  }
  return n;
}
const DESK_STALE_DAYS = 5;
/* ---- AND WHERE NOBODY ON OUR SIDE HAS PICKED IT UP (the owner's list,
   27 Sep 2026) ----
   "The other side is waiting on us" needed an open desk, and a desk opens only
   when somebody on our side files a change or claims it. So a negotiation where
   only THEY have filed — the one where they are most plainly waiting — never
   counted as waiting on us: not on Home, not in the bell, not in the side
   panel's checklist. Such a negotiation now counts too, on the same clock and
   the same standard. It is not live once it is signed, declined or on the
   archive shelf (negoIsLive's own rule), and a desk that was CLOSED is not
   "unclaimed". Read off c.changes RAW: negoPending initialises a negotiation,
   and a reading drawn across the whole book may not write. */
function _dkUnclaimedWaiting(c){
  if (!c || deskIsOpen(c)) return [];
  const d = deskOf(c);
  if (d && d.closedAt) return [];
  if (c.archived || c.status === 'Signed' || c.status === 'Declined') return [];
  return (Array.isArray(c.changes) ? c.changes : [])
    .filter(x => x && x.authorSide === 'counterparty' && x.status === 'pending');
}
/* Their asks still waiting on an answer: the desk's own reading where a desk is
   open, the raw one above where nobody has picked the negotiation up. */
function _dkTheirPending(c){
  if (!c) return [];
  if (!deskIsOpen(c)) return _dkUnclaimedWaiting(c);
  return (window.negoPending ? window.negoPending(c) : [])
    .filter(x => x && x.authorSide === 'counterparty' && x.status === 'pending');
}
function deskWaitingSince(c){
  if (!c) return null;
  /* `createdAt` is the change model's own field for when an ask was raised —
     `at` is the option name the callers pass in and is not what ends up on the
     record. Reading the wrong one answered "nobody is waiting" on every
     contract, silently, which is the exact failure this clock exists to catch. */
  const when = x => String((x && (x.createdAt || x.at)) || '');
  const pend = _dkTheirPending(c).filter(x => when(x));
  if (!pend.length) return null;
  return pend.map(when).sort()[0];
}
/* Null when the deal is moving. An object when it is not, and it names the lead
   because the answer to "why is this quiet" is almost always "ask them" — or
   says there is nobody to ask (`unclaimed`), which is the sharper answer. */
function deskStale(c, nowISO){
  const since = deskWaitingSince(c);
  if (!since) return null;
  const days = _dkWorkingDaysBetween(since, nowISO || _dkNow());
  const limit = Number(deskCfg().staleDays || DESK_STALE_DAYS);
  if (days < limit) return null;
  const lead = deskLead(c) || { name: '' };
  return { days, since, lead, unclaimed: !deskIsOpen(c), n: _dkTheirPending(c).length };
}
/* THE ONE SENTENCE under a quiet negotiation, for Home's card and the bell:
   who leads it, or that nobody on our side has taken it yet — never "led by"
   with no name after it. */
/* HOW LONG THEY HAVE WAITED, ONE COUNT ON EVERY SURFACE (the owner's list,
   27 Sep 2026): Home's tag printed the WORKING days the standard is measured
   in (42) and the side panel's checklist the CALENDAR days since the ask (60)
   for the same negotiation. The checklist's count is the asks table's own
   (a ruling of that panel), so the calendar day is the one count printed
   everywhere; the standard keeps its own unit and says so ("working days"). */
function deskWaitDays(st){
  const t = Date.parse(String((st && st.since) || ''));
  return isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 86400000)) : null;
}
function deskStaleSub(st){
  if (!st || !st.n) return '';
  const who = (st.lead && st.lead.name) || '';
  return (st.unclaimed || !who)
    ? i18tn('dk_stale_sub_nolead', st.n, { n: st.n })
    : i18tn('dk_stale_sub', st.n, { n: st.n, who });
}
/* Every quiet negotiation this person is answerable for. The lead's own, and
   every one of them for an admin — somebody has to be able to see the whole
   board or a deal parked behind an absent colleague is invisible until the
   counterparty chases. THE COUNTERPARTY NEVER SEES ANY OF THIS: it is drawn on
   our dashboard and is not in the share payload. */
function deskStaleInboxFor(cs, u, nowISO){
  const me = u || _dkMe();
  if (!me) return [];
  const out = [];
  (cs || []).forEach(c => {
    if (deskIsOpen(c)){
      if (!(deskIsLead(c, me) || _dkIsAdmin(me))) return;
    } else {
      /* NOBODY LEADS IT, so the person answerable is whoever the contract
         belongs to (contractOwnedBy, the one reading) — and every admin, as
         for a desk. Not every editor: a reminder addressed to everybody is
         read by nobody. */
      if (!_dkUnclaimedWaiting(c).length) return;
      const owns = !!(window.contractOwnedBy && window.contractOwnedBy(c, me));
      if (!(owns || _dkIsAdmin(me))) return;
    }
    const s = deskStale(c, nowISO);
    if (s) out.push({ c, stale: s });
  });
  return out.sort((a, b) => b.stale.days - a.stale.days);
}

/* ---------- SOMEBODY IS LEAVING ----------
   A desk whose lead no longer has an account is a negotiation with no door out:
   nobody can publish a round, and the only person who could hand it over is
   gone. Read by the team screen before it deactivates or deletes anybody, so
   the desks are reassigned while there is still somebody to ask about them. */
function deskLedBy(cs, userId){
  return (cs || []).filter(c => {
    const d = deskOf(c);
    return !!(d && d.leadId && !d.closedAt && String(d.leadId) === String(userId));
  });
}

/* ---------- asking to join ----------
   A LOCKED SCREEN WITH NO WAY FORWARD IS HOW PEOPLE LEARN TO ROUTE AROUND A
   SYSTEM. They phone the lead, the lead pastes wording into an email, and the
   negotiation leaves the product — which is the fragmentation HaTi exists to
   end. So a reader always has exactly one button, and pressing it puts a
   request where the lead already looks for decisions. */
function deskJoinRequests(c){
  const d = deskOf(c);
  return (d && Array.isArray(d.joinRequests)) ? d.joinRequests : [];
}
function deskJoinPending(c){
  return deskJoinRequests(c).filter(r => r && r.status === 'pending');
}
function deskJoinPendingFor(c, u){
  const me = u || _dkMe();
  if (!me) return null;
  return deskJoinPending(c).find(r => String(r.id) === String(me.id)) || null;
}
function _dkSettleJoin(c, userId, status, actor){
  const d = deskOf(c);
  if (!d || !Array.isArray(d.joinRequests)) return;
  d.joinRequests.forEach(r => {
    if (r && r.status === 'pending' && String(r.id) === String(userId)){
      r.status = status;
      r.settledAt = _dkNow();
      r.settledBy = String((actor && actor.name) || 'System');
    }
  });
}
function deskRequestJoin(c, o = {}){
  const me = o.by || _dkMe();
  if (!me || !me.id) return null;
  if (!deskIsOpen(c)) return null;
  if (deskIsMember(c, me)) return null;
  if (deskJoinPendingFor(c, me)) return null;      // asking twice is still one ask
  const d = deskInit(c);
  const row = { id: me.id, name: String(me.name || ''), email: me.email || null,
    at: _dkNow(), why: String(o.why || '').trim().slice(0, DK_WHY_MAX) || null, status: 'pending' };
  d.joinRequests.push(row);
  _dkAudit(c, 'Negotiation desk',
    `${row.name} asked to join this negotiation${row.why ? `; “${row.why}”` : ''}`);
  return row;
}
function deskDeclineJoin(c, userId, o = {}){
  const actor = o.by || _dkMe();
  if (!o.force && !deskMayManage(c, actor)){
    _dkSay(i18t('dk_only_lead_manages', { who: (deskLead(c) || {}).name || '' }), 'err');
    return null;
  }
  const row = deskJoinPending(c).find(r => String(r.id) === String(userId));
  if (!row) return null;
  _dkSettleJoin(c, userId, 'declined', actor);
  _dkAudit(c, 'Negotiation desk',
    `${row.name}'s request to join was declined by ${String((actor && actor.name) || 'System')}`);
  return row;
}
/* Every contract where somebody is waiting on THIS person to answer a request.
   Read by the dashboard, and by nothing else — a filter over state.contracts,
   which the server has already scoped, so it can only list paper this reader is
   allowed to see. Same shape and same reasoning as reviewInboxFor. */
function deskJoinInboxFor(cs, u){
  const me = u || _dkMe();
  if (!me) return [];
  const out = [];
  (cs || []).forEach(c => {
    if (!deskMayManage(c, me)) return;
    deskJoinPending(c).forEach(r => out.push({ c, req: r }));
  });
  return out;
}

/* ============================================================
   THE SHARED DRAWING

   Built HERE and never in a view. The project's own rule, learned the day
   formatting-only changes shipped: a fix in a shared FUNCTION reaches both
   shells, a fix in a renderer reaches one. The desk is drawn on the contract
   room, on the negotiation workbench and on the phone, and all three call this.
   ============================================================ */

/* ---- WHICH SEATS SEE THE DESK AT ALL ----
   ONE predicate, asked by everything, for the reason reviewSeatShowsReview
   gives in its own words: three separate readings of "is this the counterparty
   looking" is how two of them agree and the third does not.

   The desk is INTERNAL. Who works a negotiation on our side is our business,
   and a chip reading "Grace and 2 others" on the counterparty's page would hand
   them our team structure on every repaint. The lead's NAME travels, once, as
   the named contact on the share payload — that is a deliberate and separate
   act, and it is not this chip. */
function deskSeatShowsDesk(opts){
  if (typeof window !== 'undefined' && window.PORTAL_MODE) return false;
  const o = opts || {};
  if (o.previewing) return false;          // the owner's Counterparty View
  if (o.side === 'counterparty') return false;
  return true;
}

/* Initials, for the face. Two letters, because three is a monogram and one is a
   coincidence. */
function deskInitials(name){
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
function _dkFaceHtml(name, isLead, i){
  return `<span class="dk-face${isLead ? ' dk-face-lead' : ''}" title="${_dkE(name)}"
    style="margin-left:${i ? '-7px' : '0'}">${_dkE(deskInitials(name))}</span>`;
}

/* ---- THE WHOLE FEATURE, IN THE HEADER THAT ALREADY EXISTS ----
   Reported as the brief (Young, 09 Aug 2026): "I am concerned about the spacing
   of the page because more information infringes on the contract space leaving
   a user with a cluttered page."

   The instinct with a feature like this is to give it a strip across the top of
   the workbench. That strip would join a queue — the room header, the five
   tabs, the negotiate toolbar, and the review banner — five bands of chrome
   above the first word of the agreement.

   So the rule this is drawn to: A BAND APPEARS ONLY WHEN IT CHANGES WHAT YOU
   CAN DO RIGHT NOW. Who leads a negotiation does not change what you can do. It
   is a fact about the contract, like its value and its stream, and it goes in
   the header where the facts already are — one control, two pixels of height,
   no new row. Being unable to act DOES change what you can do, and that gets a
   band; see deskNoticeHtml, which shares the review banner's single slot rather
   than opening a second one.

   Drawn by roomHeadHtml, so the contract room and the negotiation workbench get
   it from the one function both of them already call. */
function deskChipHtml(c, opts = {}){
  if (!c || !deskSeatShowsDesk(opts)) return '';
  const me = _dkMe();
  if (!me) return '';
  const d = deskOf(c);
  /* ---- NOTHING CLAIMED YET, AND THAT IS A FACT, NOT A DOOR ----
     (owner-asked, 13 Aug 2026 — and it finishes a job started on 11 August,
     when the CLAIMED state stopped being a button for exactly this reasoning
     and this branch was left behind.)

     It was a button reading "Start negotiation" that opened the desk sheet.
     Two faults, both reported:

     IT READ AS A DOOR INTO THE NEGOTIATION AND WAS NOT ONE. The real door is
     the green "Start negotiating" on the Document tab — almost the same
     words, a few inches away, and somewhere else entirely.

     AND IT WAS THE ONE PLACE THE PRODUCT STATED THIS FACT AND ALSO THE ONE
     PLACE THE FACT WAS CHANGED. A fact you can press is a fact somebody
     presses by accident. The header is a row of facts — the reference, the
     stream, the round, the value — and this belongs with them.

     A SPAN, not a disabled button: disabled says "this control is unavailable
     to you", and the truth is that it was never a control. Its title says
     what it SAYS rather than what pressing it would do; the old one ("Open a
     negotiation desk on this contract and lead it") described an act and goes
     with the button. dk_claim and dk_claim_title are retired — flag them as
     stale.

     ASSIGNING PEOPLE DID NOT MOVE. It already lives behind Internal review,
     whose first option is "Assign contributors" and which claims the desk for
     whoever presses it. This chip standing down leaves one door, not none.

     THREE GATES, DECIDED DELIBERATELY NOW THAT THIS IS A STATEMENT:
       · THE ASSIGNMENT RULE: not asked, and never was. Who is working on a
         contract is a fact whether or not the rule that gates redlining is
         switched on — and the CLAIMED chip has never asked either, so asking
         here would have made the two halves of one chip disagree.
       · CAN THIS READER EDIT: no longer asked, and this is the change. A
         viewer used to get an empty corner where everyone else had a control,
         which reads as a fault. A fact is a fact from every chair.
       · SIGNED OR EXECUTED: still not drawn. "Nobody is assigned to this
         contract YET" is untrue once the paper is executed — there is nothing
         left to assign — and the header on a signed contract is busy with
         facts that still matter. */
  if (!deskIsOpen(c)){
    if (c.status === 'Signed' || (window.negoExecuted && window.negoExecuted(c))) return '';
    return `<span id="dk-chip" class="dk-chip dk-chip-static dk-chip-empty"
      title="${_dkE(i18t('dk_none_yet_title'))}">
      <span class="dk-who">${_dkE(i18t('dk_none_yet'))}</span></span>`;
  }
  const lead = deskLead(c);
  const role = deskRole(c, me);
  const others = deskContributors(c);
  /* THREE FACES AT MOST. A stack of nine avatars is a crowd, not information,
     and the count says the rest in four characters. */
  const shown = [lead].concat(others.slice(0, 2));
  const faces = shown.map((p, i) => _dkFaceHtml(p.name, i === 0, i)).join('')
    + (others.length > 2 ? `<span class="dk-face dk-face-more" style="margin-left:-7px">+${others.length - 2}</span>` : '');
  const who = role === 'lead'
    ? (others.length ? i18tn('dk_you_lead_n', others.length, { n: others.length }) : i18t('dk_you_lead'))
    : role === 'contributor' ? i18t('dk_you_contribute', { who: lead.name })
    : i18t('dk_who_leads', { who: lead.name });
  const pending = deskMayManage(c, me) ? deskJoinPending(c).length : 0;
  /* ---- IT SAYS WHO, AND THAT IS ALL IT DOES ----
     Asked for directly (Young, 11 Aug 2026): "that button should not be the
     trigger for assigning contributors. It should just highlight who has been
     assigned what and nothing more. Assigning jobs will be triggered by
     internal review button which is already in place."

     WHY IT WAS A BUTTON, AND WHY THAT WAS THE WRONG SHAPE. It opened the desk
     sheet, which is where seats are handed out — so the one place the product
     STATED a fact was also the one place it was changed. That reads as a
     status pill until you press it, and the header is a row of facts (the
     reference, the stream, the round, the value). A fact you can press is a
     fact somebody presses by accident.

     THE DOOR DID NOT MOVE, it was already elsewhere: "Internal review" on the
     workbench opens the chooser whose first option is Assign contributors, and
     that route claims the desk for the presser when nobody holds it. This chip
     stopping being a second door leaves one door rather than none.

     A SPAN, NOT A DISABLED BUTTON. Disabled says "this control is unavailable
     to you"; the truth is that it was never a control. It keeps its title, so
     the full sentence is still on hover, and drops aria-haspopup, which
     promised a dialog it no longer opens.

     THE PENDING PIP STAYS AND IS STILL ONLY NEWS. It counts colleagues waiting
     to join, which is the thing most likely to send the lead to the desk — it
     reports, and Internal review is where it is answered. */
  return `<span id="dk-chip" class="dk-chip dk-chip-static"
    data-dk-role="${_dkE(role || '')}"
    title="${_dkE(i18t('dk_chip_title', { who: lead.name }))}">
    <span class="dk-faces">${faces}</span>
    <span class="dk-who">${who}</span>
    ${pending ? `<span class="dk-pip" title="${_dkE(i18tn('dk_pending_n', pending, { n: pending }))}">${pending}</span>` : ''}
  </span>`;
}

/* ---- WHOSE HAND WROTE THIS ----
   The question a shared draft creates and a single-author one never did. The
   card already carried the author in its grey meta run ("CL 9.2 · Grace Mwangi ·
   Wanjiru Catering Ltd"), which is where you put a fact nobody is looking for —
   and once two or three people are drafting into one round it is the first
   thing you look for. So it gets its own line, with a face, in the render this
   was designed from.

   ONLY WHERE IT IS INFORMATION. Not on the counterparty's asks — their card
   already says "from Sarova" and their internal staffing is none of our
   business. Not where the reader wrote it themselves. Not on a contract with no
   desk. A caption that appears on every card whatever it says is chrome again,
   which is the thing it was moved out of.

   Built HERE so both card renderers get it from one place: the workbench's
   redlineChangeCardsHtml and the contract tab's negoLiveCardsHtml. That is this
   codebase's own duplication rule, and this feature is exactly the kind that
   gets fixed in one of them and not the other. */
function deskCardByHtml(c, ch, opts = {}){
  if (!c || !ch || !deskSeatShowsDesk(opts)) return '';
  if (!deskIsOpen(c)) return '';
  const side = opts.side === 'counterparty' ? 'counterparty' : 'owner';
  if (ch.authorSide !== side) return '';
  const me = _dkMe();
  const who = String(ch.author || ch.by || '').trim();
  if (!who) return '';
  if (me && String(me.name) === who) return '';
  /* Who last MOVED the wording, where that is not who raised it. The change
     model already stamps revisedBy for exactly this, and a card that named only
     the author would credit the wrong person for a colleague's correction. */
  const revised = String(ch.revisedBy || '').trim();
  const when = ch.createdAt || ch.at || '';
  const day = when ? String(when).slice(0, 10) : '';
  /* A NAME ON A CARD IS A GLANCE (13 Aug 2026) — the one shared shortener,
     cardName in js/core.js, so this line and the two card renderers' own name
     lines cannot drift. The face beside it already carries the whole name in
     its title, and the row carries it too, so nothing is lost. */
  const shortWho = window.cardName ? cardName(who) : who;
  const shortRev = window.cardName ? cardName(revised) : revised;
  return `<div class="dk-card-by" title="${_dkE(who)}${revised && revised !== who ? ' / ' + _dkE(revised) : ''}">
    <span class="dk-face dk-face-sm" title="${_dkE(who)}">${_dkE(deskInitials(who))}</span>
    <span>${_dkE(i18t('dk_drafted_by', { who: shortWho }))}${day ? ' · ' + _dkE(day) : ''}${
      revised && revised !== who ? ' · ' + _dkE(i18t('dk_revised_by', { who: shortRev })) : ''}</span>
  </div>`;
}

/* ---- A CARD WITH NO BUTTONS MUST SAY WHOSE DECISION IT IS ----
   The render's "what you can do instead" line, and the reason it was in the
   render: a contributor opening the counterparty's proposal sees a card with
   the verbs simply absent. Undrawing a control the model would refuse is right
   — a dead button reads as a refusal with no reason — but an absence with no
   sentence is the same fault one step quieter. They conclude the page is
   broken, or that somebody has already dealt with it.

   ONE sentence, only where a verb is actually missing because of the desk, and
   it names the person who can act. Silent when the rule is off, when there is
   no desk, and for the lead, who is missing nothing. */
function deskCardInsteadHtml(c, ch, opts = {}){
  if (!c || !ch || !deskSeatShowsDesk(opts) || opts.readonly) return '';
  if (!deskEnforced() || !deskIsOpen(c)) return '';
  const me = _dkMe();
  if (!me || deskMaySend(c, me)) return '';        // the lead is missing nothing
  /* AND NOT ON A CLAUSE THEY WERE HANDED TO RULE ON. The verdict buttons under
     this card ARE the action; a line saying somebody else decides, printed
     directly above them, tells a reviewer their own job is not theirs. */
  if (typeof window.reviewOpenFor === 'function' && typeof window.reviewIsReviewer === 'function'){
    try{
      const rv = reviewOpenFor(c, ch);
      if (rv && reviewIsReviewer(rv, me)) return '';
    }catch(_){ globalThis.hatiQuiet?.('desk:deskCardInsteadHtml', _);}
  }
  const lead = deskLead(c) || { name: '' };
  const side = opts.side === 'counterparty' ? 'counterparty' : 'owner';
  const theirs = ch.authorSide !== side;
  const member = deskIsMember(c, me);
  const line = theirs
    ? i18t('dk_instead_theirs', { who: lead.name, cp: c.counterparty || i18t('dk_the_counterparty') })
    : member ? i18t('dk_instead_ours', { who: lead.name })
    : i18t('dk_instead_reading', { who: lead.name });
  return `<div class="dk-card-instead">${_dkE(line)}</div>`;
}

/* ---- AND A SUGGESTION SAYS WHOSE TURN IT IS, WITH THE TURN ON IT (4 Oct 2026)
   ---- ONE BUILDER, TWO RENDERERS, the discipline the two lines above it keep:
   the negotiate page's row and the contract tab's card both call this, so a fix
   to one is a fix to both. THE CLOTHES FOLLOW THE BUILDER.

   WHAT IT DRAWS, and it is one strip either way rather than two:
     · to the LEAD — who suggested it, and the two acts. The verbs are on the
       strip because a verb must be visible pixels (f180) and because a
       sentence saying somebody must adopt this, with no way to adopt it, is
       the "absence with no sentence" fault one step quieter.
     · to the AUTHOR — that it is theirs and who decides, or, once it has been
       handed back, the reason. No verbs: it is not theirs to adopt.
     · to ANYBODY ELSE on the desk — who suggested it. No verbs.
   Nothing at all once it is adopted: the wording is simply ours from then on.

   NEVER ON THEIR SEAT. deskSeatShowsDesk is the one predicate for that, and a
   suggestion is the most internal fact on the card — it names a colleague and
   says our own side has not agreed with itself yet. */
function deskCardSuggestHtml(c, ch, opts = {}){
  if (!c || !ch || !deskSeatShowsDesk(opts)) return '';
  const g = deskSuggestion(ch);
  if (!g || g.adoptedAt) return '';
  if (!deskEnforced() || !deskIsOpen(c)) return '';
  const me = _dkMe();
  if (!me) return '';
  const say = deskSuggestionSay(c, ch, me);
  if (!say) return '';
  const mayRule = !opts.readonly && deskMayRuleSuggestion(c, ch, me);
  const verbs = mayRule ? `<div class="dk-sg-verbs">
      <button type="button" class="rl-accept" data-dk-adopt="${_dkE(ch.id)}">${i18t('dk_sg_adopt')}</button>
      <button type="button" class="rl-reject" data-dk-return="${_dkE(ch.id)}">${i18t('dk_sg_return')}</button>
    </div>` : '';
  /* AMBER WHERE IT IS WAITING ON SOMEBODY, which is every case this draws —
     the card's own tones, never a colour of its own. */
  return `<div class="dk-card-sg"${g.returnedAt ? ' data-dk-returned="1"' : ''} data-dk-sg="${_dkE(ch.id)}">
    <span class="dk-sg-k">${i18t('dk_sg_badge')}</span>
    <span class="dk-sg-say">${_dkE(say)}</span>${verbs}
  </div>`;
}
/* THE COUNT, SAID THE SAME WAY EVERYWHERE. Home's one list, the contract's
   checklist and the bell all print one of these two sentences, so none of them
   invents its own account of the same number. */
function deskSuggestionCountSay(c, u){
  const mine = deskSuggestionsFor(c, u);
  if (mine.length) return i18tn('dk_sg_held', mine.length);
  const back = deskSuggestionsBackTo(c, u);
  if (back.length) return i18tn('dk_sg_wait', back.length, { who: (deskLead(c) || {}).name || '' });
  return null;
}

/* ---- THE ONE BAND, AND ONLY WHEN SOMETHING REFUSES ----
   The density rule this feature is drawn to, stated at deskChipHtml: a band
   appears only when it changes what you can do right now. Leading a negotiation
   changes nothing you can do, so a lead and a contributor see NO band at all —
   their state is the chip in the header and the verbs on their own cards.

   A READER is the one seat that needs a sentence, because the page in front of
   them is missing verbs and an unexplained absence reads as a broken page.

   AND IT SHARES THE REVIEW'S SLOT rather than opening a second one. Two stacked
   amber bands above a contract is the clutter this whole design was briefed
   against, so the caller draws the review banner first and this only where that
   came back empty. Most restrictive first: a review hold is a refusal you can
   act on, and it outranks "you are reading". */
/* ---- IT CLEARS, LIKE THE REVIEW'S DOES ----
   The band floats over the page now rather than sitting above the contract
   (see rlFloatingNoticesHtml), and anything floating over a document has to be
   dismissible or it is in the way for the rest of the sitting. Same shape as
   the review's clear, and for the same reasons: in memory, per contract, never
   persisted — a dismissal that outlived the tab is how somebody stops being
   told they are only reading and never finds out why they have no verbs. */
const _dkCleared = new Set();
function deskNoticeCleared(c){ return !!(c && _dkCleared.has(String(c.id))); }
function deskClearNotice(c){ if (c) _dkCleared.add(String(c.id)); }
function deskUnclearNotice(c){ if (c) _dkCleared.delete(String(c.id)); }

function deskNoticeHtml(c, opts = {}){
  if (!c || !deskSeatShowsDesk(opts)) return '';
  if (opts.readonly) return '';
  /* ONLY WHILE THE RULE IS ON (owner's decision, 30 Nov 2026; Deep Check R13's open question): with the desk rule off a
     reader may redline and send like anybody (deskMayRedline's first escape), so "You can read everything here" told
     them less than they may do. The band speaks only where the seat changes what they can do. */
  if (!deskEnforced()) return '';
  if (deskNoticeCleared(c)) return '';
  const me = _dkMe();
  if (!me || !deskIsOpen(c)) return '';
  /* A REVIEWER IS NOT A STRANGER HERE. They were asked, by name, to rule on a
     clause of this negotiation; telling them to ask to join it is nonsense, and
     it sat directly above the verdict buttons contradicting them. Their own
     banner is the review's, which rlOneNoticeHtml already prefers. */
  if (deskHasSeat(c, me)) return '';
  const lead = deskLead(c);
  const asked = deskJoinPendingFor(c, me);
  return `<div class="dk-notice" data-dk-notice="reader">
    <span class="dk-notice-tag">${_dkE(i18t('dk_reading_tag'))}</span>
    <span class="dk-notice-txt">${_dkE(i18t('dk_reading', { who: lead.name }))}</span>
    ${asked
      ? `<span class="dk-notice-said">${_dkE(i18t('dk_asked_already'))}</span>`
      : `<button type="button" class="dk-notice-btn" data-dk-join="1">${_dkE(i18t('dk_ask_to_join'))}</button>`}
    <button type="button" class="dk-notice-x" data-dk-clear="1"
      aria-label="${_dkE(i18t('dk_clear_notice'))}" title="${_dkE(i18t('dk_clear_notice'))}">${(typeof window!=='undefined'&&window.icon)?window.icon('x','w-3.5 h-3.5'):'&times;'}</button>
  </div>`;
}

/* ONE DELEGATED LISTENER on the document, the pattern js/aichart.js uses and
   for the same reason: the chip lives inside a header that several paths
   repaint after the page has wired itself, and an element-bound listener is
   dropped by the first of them. Registered once, at load. */
function deskWireChip(){
  if (typeof document === 'undefined' || document._dkWired) return;
  document._dkWired = true;
  document.addEventListener('click', ev => {
    /* data-dk-open LEFT THIS SELECTOR WITH THE BUTTON (13 Aug 2026). The chip's
       empty state stopped being a control, so nothing emits that attribute and
       a selector matching nothing is one nobody can read. deskOpenFromChip
       itself STAYS and is not dead: the Internal review chooser's "Assign
       contributors" route calls it to claim the desk for whoever presses it,
       which is the one-press rule this chip used to carry. */
    const el = ev.target && ev.target.closest && ev.target.closest('[data-dk-manage]');
    if (!el) return;
    /* The contract the room is open on, resolved the way both views resolve it
       — getContract(state.activeId). A delegated listener has no closure over
       the paint that drew the chip, which is the point of it. */
    const st = _dkState();
    const c = (window.getContract && st) ? window.getContract(st.activeId) : null;
    if (!c) return;
    ev.preventDefault();
    if (window.openDeskSheet) window.openDeskSheet(c);
  });
  /* The notice band's one button. Delegated for the same reason as the chip —
     it lives inside a pane several paths repaint, and an element-bound listener
     is dropped by the first of them. */
  document.addEventListener('click', ev => {
    const el = ev.target && ev.target.closest && ev.target.closest('[data-dk-join]');
    if (!el) return;
    const st = _dkState();
    const c = (window.getContract && st) ? window.getContract(st.activeId) : null;
    if (!c) return;
    ev.preventDefault();
    if (window.openDeskJoinAsk) window.openDeskJoinAsk(c);
  });
  /* And the ✕. Delegated for the same reason, and it repaints through whichever
     renderer is on screen rather than assuming the workbench. */
  document.addEventListener('click', ev => {
    const el = ev.target && ev.target.closest && ev.target.closest('[data-dk-clear]');
    if (!el) return;
    const st = _dkState();
    const c = (window.getContract && st) ? window.getContract(st.activeId) : null;
    if (!c) return;
    ev.preventDefault();
    deskClearNotice(c);
    const card = el.closest && el.closest('.dk-notice');
    if (card && card.remove) card.remove();
  });
}
/* Claiming from the header. One press, no dialog: the person pressing is the
   person who would have been stamped by their first redline anyway, and asking
   them to confirm their own name is a question with one answer. Naming somebody
   else is the Manage-desk sheet's job, which arrives with the contributors. */
function deskOpenFromChip(c){
  const me = _dkMe();
  if (!me) return;
  if (!deskOpen(c, { lead: me, by: me })) return;
  _dkSave(c);
  _dkSay(i18t('dk_opened_toast'));
  if (window.renderRedline && window.state && window.state.view === 'redline') renderRedline();
  else if (window.renderWorkspace) renderWorkspace();
}

/* ============================================================
   THE DESK SHEET — everything else, off the working screen
   ============================================================
   Adding contributors, handing over, answering a request to join: none of it
   belongs on the page somebody is reading a contract on. It opens over the
   room and takes no permanent space at all, which is the fourth of the seven
   density rules this feature was designed to.

   ON THE ONE EDIT POP-UP, THE LEGORA WAY (f1116): the sheet, the hand-over and the join request are the shared
   sheet (lgpHtml, js/components.js) — the people as quiet lines with the label beside them, nothing boxed, one black
   button, Cancel (or Done) last. Every id the wiring and the review's picker read is kept. */
/* one person as a quiet line: the label (Lead, Contributors…) on the first line of its group, the face, the name and
   its small line, then the line's own act */
function _dkLine(k, p, right, lead){
  return `<div class="lgp-row dk-line"><span class="lgp-k">${_dkE(k || '')}</span><span class="lgp-v">
    <span class="dk-face${lead ? ' dk-face-lead' : ''}">${_dkE(deskInitials(p.name))}</span>
    <span class="dk-row-id"><span class="dk-row-name">${_dkE(p.name)}</span>${p.sub ? `<span class="dk-row-sub"${p.title ? ` title="${_dkE(p.title)}"` : ''}>${_dkE(p.sub)}</span>` : ''}</span>
    ${right || ''}</span></div>`;
}
/* the review's picker (reviewWirePicker, prefix dk) on one line: the box typed in place, its list under it */
function _dkPickLine(k){
  return `<div class="lgp-row"><span class="lgp-k">${_dkE(k)}</span><span class="lgp-v" style="position:relative">
      <input id="dk-who" class="lgp-in" type="text" role="combobox" autocomplete="off" spellcheck="false"
        aria-expanded="false" aria-controls="dk-who-list" aria-autocomplete="list" placeholder="${_dkE(i18t('dk_add_ph'))}"/>
      <button type="button" id="dk-who-caret" class="lgp-x" tabindex="-1" aria-label="${_dkE(i18t('dk_show_all'))}">${(typeof window!=='undefined'&&window.icon)?window.icon('chevD','w-3.5 h-3.5'):'&#9662;'}</button>
      <ul id="dk-who-list" role="listbox" hidden
        style="list-style:none;margin:2px 0 0;padding:0;position:absolute;left:0;right:0;top:100%;z-index:5;
        max-height:212px;overflow-y:auto;background:var(--color-surface);border:1px solid var(--color-divider);
        border-radius:var(--radius);box-shadow:var(--shadow-lg)"></ul></span></div>
    <p id="dk-who-say" class="lgp-small"></p>
    <input type="hidden" id="dk-who-id" value=""/>`;
}
/* Enter in the picker's box takes a name (the picker's own keys), never the dialog's act: only the button acts */
function _dkEnterStays(){
  document.querySelector('#modal-root .lgp')?.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target && e.target.tagName === 'INPUT') e.preventDefault(); });
}
const _dkLgpW = () => (typeof window !== 'undefined' && window.LGP_W) || '480px';

function deskSheetHtml(c){
  const me = _dkMe();
  const lead = deskLead(c) || { name: '', id: null };
  const d = deskOf(c) || {};
  const may = deskMayManage(c, me);
  const others = deskContributors(c);
  const pending = may ? deskJoinPending(c) : [];
  const when = at => (window.fmtDT ? String(window.fmtDT(at)).slice(0, 24) : String(at || '').slice(0, 10));
  const contribK = i18tn('dk_contributors_n', others.length, { n: others.length });
  const body = ''
    /* The lead is what this sheet is ABOUT: its line comes first, its face ringed in the accent */
    + _dkLine(i18t('dk_lead_label'), { name: lead.name, sub: d.by ? i18t('dk_started_by', { who: d.by, when: when(d.openedAt) }) : '' },
      may ? `<button type="button" class="ui-btn ui-btn-sm" data-dk-handover="1">${_dkE(i18t('dk_handover_btn'))}</button>` : '', true)
    + (others.length ? others.map((p, i) => _dkLine(i ? '' : contribK, { name: p.name, sub: i18t('dk_added_when', { when: when(p.at) }) },
        may ? `<button type="button" class="ui-btn ui-btn-sm" data-dk-remove="${_dkE(p.id)}">${_dkE(i18t('dk_remove_btn'))}</button>` : '')).join('')
      : `<div class="lgp-row"><span class="lgp-k">${_dkE(contribK)}</span><span class="lgp-v lgp-in is-read">${_dkE(i18t('dk_no_contributors'))}</span></div>`)
    + (may ? _dkPickLine(i18t('dk_add_label')) : '')
    + (pending.length ? pending.map((r, i) => _dkLine(i ? '' : i18tn('dk_requests_n', pending.length, { n: pending.length }),
        { name: r.name, sub: r.why ? `“${_dkClamp(r.why, 120)}”` : '', title: r.why || '' },
        `<span style="display:flex;gap:6px;flex:none">
          <button type="button" class="ui-btn ui-btn-sm" data-dk-approve="${_dkE(r.id)}">${_dkE(i18t('dk_approve_btn'))}</button>
          <button type="button" class="ui-btn ui-btn-sm" data-dk-decline="${_dkE(r.id)}">${_dkE(i18t('dk_decline_btn'))}</button></span>`)).join('') : '')
    /* ---- WHAT THE OTHER SIDE KNOWS, ON THE SHEET THAT CHANGES IT ---- the one line that stops somebody assuming the
       other side already knows something they do not — which is how a handover becomes a surprise. */
    + `<p class="lgp-small dk-cp-knows">${_dkE(i18t('dk_cp_knows', { cp: c.counterparty || i18t('dk_the_counterparty'), who: lead.name }))}</p>`;
  return lgpHtml({ id: 'dk-sheet', title: i18t('dk_sheet_title'), sub: i18t('dk_sheet_sub'), html: body,
    primary: may ? { label: i18t('dk_add_btn'), attr: 'id="dk-add"' } : null,
    cancelLabel: i18t('dk_done_btn'), cancelAttr: 'data-lgp-close id="dk-close"' });
}

function openDeskSheet(c, opts = {}){
  if (!window.openModal || !c) return;
  const again = () => {
    if (typeof opts.after === 'function') return opts.after();
    if (window.state && window.state.view === 'redline' && window.renderRedline) renderRedline();
    else if (window.renderWorkspace) renderWorkspace();
  };
  const paint = () => {
    window.openModal(deskSheetHtml(c), { maxWidth: _dkLgpW(), ownFrame: true, label: i18t('dk_sheet_title') });
    _dkEnterStays();
    /* The desk's own rules, the review's widget. See reviewWirePicker's note on
       why the policy is not shared even though the control is. */
    const picker = window.reviewWirePicker
      ? reviewWirePicker(c, { prefix: 'dk', search: deskSearchPeople, resolve: deskResolvePerson })
      : { get: () => null };
    document.getElementById('dk-add')?.addEventListener('click', () => {
      const box = document.getElementById('dk-who');
      const u = picker.get();
      if (!u){
        /* Refused here with the reason, rather than by a grey button: a
           disabled control tells you nothing about which of the five things
           you got wrong. */
        const r = deskResolvePerson(box ? box.value : '', c);
        _dkSay(r.why || i18t('dk_pick_someone'), 'err');
        if (box) box.focus();
        return;
      }
      if (!deskAddContributor(c, u)) return;
      _dkSave(c);
      _dkSay(i18t('dk_added_toast', { who: u.name }));
      paint(); again();
    });
    document.querySelectorAll('[data-dk-remove]').forEach(b => b.addEventListener('click', () => {
      if (!deskRemoveContributor(c, b.getAttribute('data-dk-remove'))) return;
      _dkSave(c); paint(); again();
    }));
    document.querySelectorAll('[data-dk-approve]').forEach(b => b.addEventListener('click', () => {
      const id = b.getAttribute('data-dk-approve');
      const u = (window.getUsers ? getUsers() : []).find(x => x && String(x.id) === String(id));
      if (!u || !deskAddContributor(c, u)) return;
      _dkSave(c);
      _dkSay(i18t('dk_added_toast', { who: u.name }));
      paint(); again();
    }));
    document.querySelectorAll('[data-dk-decline]').forEach(b => b.addEventListener('click', () => {
      if (!deskDeclineJoin(c, b.getAttribute('data-dk-decline'))) return;
      _dkSave(c); paint(); again();
    }));
    document.querySelector('[data-dk-handover]')?.addEventListener('click', () => openDeskHandover(c, { after: again }));
  };
  paint();
}

/* Handing over. Its own dialog rather than a row in the sheet: it is the one
   act here that changes who is answerable, and an irreversible-feeling decision
   deserves a page of its own to be read on. */
function openDeskHandover(c, opts = {}){
  if (!window.openModal || !c) return;
  const lead = deskLead(c) || { name: '' };
  const cp = c.counterparty || i18t('dk_the_counterparty');
  window.openModal(lgpHtml({ id: 'dk-ho-form', title: i18t('dk_ho_title'), sub: i18t('dk_ho_sub', { who: lead.name }),
    html: _dkPickLine(i18t('dk_ho_new_lead'))
      /* ---- THE WHOLE "NO SURPRISES" QUESTION, IN ONE TICK ----
         Internally a handover is instant, logged and announced. Externally it should produce one courteous sentence at
         the moment they would notice anyway — not a silently different name at the top of their page. Ticked by
         default, because the polite thing should be the quiet path through the form. */
      + `<label class="lgp-tick is-radio"><input id="dk-ho-tell" type="checkbox" checked/><span class="lgp-tl">${_dkE(i18t('dk_tell_them', { cp }))}
        <span class="lgp-tsub">${_dkE(i18t('dk_tell_them_sub', { who: lead.name }))}</span>
        <span class="lgp-tsub">“${_dkE(i18t('dk_cp_notice', { who: '…' }))}”</span></span></label>`,
    primary: { label: i18t('dk_ho_btn'), attr: 'id="dk-hook"' },
    cancelAttr: 'data-lgp-close id="dk-hocancel"' }), { maxWidth: _dkLgpW(), ownFrame: true, label: i18t('dk_ho_title') });
  _dkEnterStays();
  const picker = window.reviewWirePicker
    ? reviewWirePicker(c, { prefix: 'dk', search: deskSearchPeople, resolve: deskResolvePerson })
    : { get: () => null };
  document.getElementById('dk-hook')?.addEventListener('click', () => {
    const box = document.getElementById('dk-who');
    const u = picker.get();
    if (!u){
      const r = deskResolvePerson(box ? box.value : '', c);
      _dkSay(r.why || i18t('dk_pick_someone'), 'err');
      return;
    }
    const tell = !!(document.getElementById('dk-ho-tell') || {}).checked;
    if (!deskHandover(c, u, { tell })) return;
    _dkSave(c);
    window.closeModal();
    _dkSay(i18t('dk_handed_toast', { who: u.name }));
    if (typeof opts.after === 'function') opts.after();
  });
}

/* Asking to join, from the notice band. One line of reason, optional — the
   lead answering it wants to know why, and a request with no reason gets
   answered slower than one with a sentence. */
function openDeskJoinAsk(c, opts = {}){
  if (!window.openModal || !c) return;
  const lead = deskLead(c) || { name: '' };
  window.openModal(lgpHtml({ id: 'dk-join-form', title: i18t('dk_join_title'), sub: i18t('dk_join_sub', { who: lead.name }),
    rows: [{ k: i18t('dk_join_why_label'), id: 'dk-why', type: 'area', max: DK_WHY_MAX, ph: i18t('dk_join_why_ph') }],
    primary: { label: i18t('dk_join_btn'), attr: 'id="dk-jok"' },
    cancelAttr: 'data-lgp-close id="dk-jcancel"' }), { maxWidth: _dkLgpW(), ownFrame: true, label: i18t('dk_join_title') });
  document.getElementById('dk-jok')?.addEventListener('click', () => {
    const why = (document.getElementById('dk-why') || {}).value || '';
    if (!deskRequestJoin(c, { why })) { window.closeModal(); return; }
    _dkSave(c);
    window.closeModal();
    _dkSay(i18t('dk_join_sent', { who: (deskLead(c) || {}).name || '' }));
    if (typeof opts.after === 'function') opts.after();
  });
}


/* ============================================================
   THE SEAT DECIDES — a contributor's redline is a suggestion (4 Oct 2026)
   ============================================================
   Young picked this by name from three in the decision pack: not a mode switch
   beside the text size, and not a per-person setting — THE SEAT DECIDES.

   THE GAP. The desk has said from its first day that a contributor's work
   "does not travel", and that was true of SENDING only. What a contributor
   typed went straight into our draft, so the lead opened the contract on
   Monday to wording they had never agreed to, with nothing to tell them which
   of forty clauses a colleague had changed. The wall was in the right place
   and the lead still had no way to see what they were being asked to stand
   behind.

   SO A CONTRIBUTOR PROPOSES AND THE LEAD ADOPTS. One stamp, written in the
   funnel where the desk already claims itself, by the one question that was
   already being asked: which seat is this person in. A suggestion is kept out
   of every send by the same arithmetic that keeps a held change back, and the
   lead has two acts on it — adopt it, or hand it back with a reason.

   IT IS OFF WHEREVER THE DESK IS OFF, which is everywhere by default, so not
   one workspace sees this until an admin switches the desk rule on. There is
   no second setting: a rule about seats that could be on while seats were off
   would be a rule about nothing.

   WHAT IT NEVER DOES IS THROW WORK AWAY. Handing a suggestion back keeps every
   word of it and adds the reason — the desk's own oldest rule, written at
   deskContributors: you take somebody off a deal and you do not lose four
   clauses of redlining with them. There is no Discard here, and the lead
   cannot edit a suggestion into something else and call it adopted; adopting
   it is adopting what the colleague wrote.

   AND THE COUNTERPARTY LEARNS NOTHING. A suggestion is not in the payload at
   all, so there is nothing to leak: no name, no reason, not the fact that one
   exists. buildSharePayload is an allow-list and the stamp is not on it; the
   route subtracts the ids as well, because an allow-list holds only until
   somebody adds a field. */

/* THE READ. Absent on every change ever filed before today and on every change
   filed by a lead, which is what makes this free to switch on. */
function deskSuggestion(ch){
  const g = ch && ch.suggested;
  return (g && typeof g === 'object' && !Array.isArray(g)) ? g : null;
}
/* OPEN means nobody has adopted it yet. An adopted suggestion keeps its stamp
   — it is how the trail says whose idea a clause was a year later — so the
   question everything asks is not "is it stamped" but "is it still waiting". */
function deskSuggestionOpen(ch){
  const g = deskSuggestion(ch);
  return !!(g && !g.adoptedAt);
}
/* WHICH CHANGES MUST NOT TRAVEL, and it is asked of the record RAW. Reading
   must not write: negoUnsentAsks and friends run negoInit, and a payload being
   built is the last place that may create a negotiation. The arithmetic is
   deliberately narrower than "every open suggestion" in one way — a change the
   counterparty already holds cannot be recalled, so a stamp arriving late on a
   sent ask withholds nothing. That is the same ruling reviewHeldIds makes in
   its own words, and for the same reason: a payload that quietly dropped
   wording they already have reads to them as us rewriting history. */
function deskSuggestedIds(c){
  const out = new Set();
  if (!deskEnforced()) return out;
  const at = (c && c.negotiation && c.negotiation.turnAt) || null;
  /* A suggestion an earlier send KEPT BACK is still unsent whatever the stamp
     says (negotiation.keptIds, written by negoHandOver) — without this the
     second send after it carried it (4 Oct 2026). */
  const kept = new Set((c && c.negotiation && Array.isArray(c.negotiation.keptIds)) ? c.negotiation.keptIds : []);
  for (const x of (Array.isArray(c && c.changes) ? c.changes : [])){
    if (!x || x.status !== 'pending' || x.authorSide === 'counterparty') continue;
    if (!deskSuggestionOpen(x)) continue;
    if (at && !kept.has(x.id) && !(String(x.createdAt || '') > String(at))) continue;
    out.add(x.id);
  }
  return out;
}
/* THE FUNNEL'S HOOK, beside deskClaimOnFile and quiet for the same reason:
   filing a redline is the act the person meant to perform. It stamps only
   where all four are true — the rule is on, a desk is open, there is a signed-in
   person, and that person holds a CONTRIBUTOR's seat rather than the lead's.
   An admin who has not taken the lead is a contributor like any other: the
   desk's own ruling that silent power is not fine, said once more. */
/* WILL THIS FILING BE A SUGGESTION? The stamp's own four questions, asked before the change exists, so the funnel
   can leave the table as it stands while a suggestion waits (Deep Check R13-1, 30 Nov 2026). */
function deskFilingIsSuggestion(c, side){
  if (side !== 'owner') return false;
  if (!deskEnforced() || !deskIsOpen(c)) return false;
  const me = _dkMe();
  if (!me || !me.id) return false;
  if (deskIsLead(c, me)) return false;
  return deskHasSeat(c, me);
}
/* ---- WHICH LIVE CHANGE A FILING MAY REVISE IN PLACE (Deep Check R14-2, R14-3, 30 Nov 2026) ----
   The funnel folds a filing into our live change on the same clause in the same round. With the desk rule on, that
   fold belongs to the seat:
     - the LEAD revises their own draft (an open suggestion only where nothing else stands - then it stays the
       contributor's, waiting to be adopted);
     - a CONTRIBUTOR revises only their own open suggestion, or a change handed to them for review - never the lead's
       draft nor a colleague's suggestion: their wording files as a suggestion of its own beside it (R14-3). A proposed
       new clause has one slot, so another's is refused with the reason (`dk_sg_not_yours`);
     - a colleague whose only seat is an OPEN REVIEW corrects only the changes handed to them (R13-3's narrow reading,
       which the server keeps): anything else is refused with the reason (`dk_review_seat_only`) - never filed for the
       server to turn away (R14-2).
   `cands` are the funnel's live changes on the slot, oldest first. Answers { live } or { refuse: key }. The rule off,
   no desk, nobody signed in, their own page: the first, exactly as before. */
function deskFoldOf(c, side, cands){
  const L = Array.isArray(cands) ? cands : [];
  const first = L[0] || null;
  if (side !== 'owner' || !deskEnforced() || !deskIsOpen(c)) return { live: first };
  if (typeof window !== 'undefined' && window.PORTAL_MODE) return { live: first };
  const me = _dkMe();
  if (!me || !me.id) return { live: first };
  let handed = null;
  try{ handed = (typeof window.reviewMyChangeIds === 'function') ? reviewMyChangeIds(c, me) : null; }catch(_){ globalThis.hatiQuiet?.('desk:deskFoldOf', _); handed = null; }
  const isHanded = x => !!(handed && handed.has(String(x.id)));
  if (deskIsLead(c, me)) return { live: L.find(x => !deskSuggestionOpen(x)) || first };
  if (!deskIsMember(c, me)){
    if (!deskReviewSeat(c, me)) return { live: first };     // a reader: the desk's own refusal stands before this
    const live = L.find(isHanded);
    return live ? { live } : { refuse: 'dk_review_seat_only' };
  }
  const mine = x => { const g = deskSuggestionOpen(x) ? deskSuggestion(x) : null; return !!(g && String(g.byId || '') === String(me.id)); };
  const live = L.find(x => mine(x) || isHanded(x)) || null;
  if (!live && L.some(x => x && x.changeType === 'insertClause')) return { refuse: 'dk_sg_not_yours' };
  return { live };
}
/* the review seat's refusal for a clause, or null - the clause editor's door asks it before it opens (R14-2) */
function deskReviewSeatRefusal(c, clauseId, u){
  if (!deskEnforced() || !deskIsOpen(c)) return null;
  if (typeof window !== 'undefined' && window.PORTAL_MODE) return null;
  const me = u || _dkMe();
  if (!me || deskIsMember(c, me) || !deskReviewSeat(c, me)) return null;
  let handed = null;
  try{ handed = (typeof window.reviewMyChangeIds === 'function') ? reviewMyChangeIds(c, me) : null; }catch(_){ globalThis.hatiQuiet?.('desk:deskReviewSeatRefusal', _); handed = null; }
  const ok = clauseId != null && (Array.isArray(c && c.changes) ? c.changes : []).some(x => x && handed && handed.has(String(x.id))
    && x.status === 'pending' && !x.withdrawn && String(x.clauseId) === String(clauseId));
  if (ok) return null;
  const lead = deskLead(c) || { name: '' };
  return i18t('dk_review_seat_only', { who: lead.name });
}
function deskStampOnFile(c, side, ch){
  if (!ch) return null;
  if (!deskFilingIsSuggestion(c, side)) return null;
  const me = _dkMe();
  /* THE QUESTION TO THE LEAD, through the one ask writer (js/asks.js, 4 Oct
     2026): a row on c.asks and the stamp on the change, its mirror — the
     stamp first, so the change is never on the record unstamped. */
  window.askOpen(c, { kind: 'suggest', of: [ch.id], by: { id: me.id, name: String(me.name || '') },
    to: { role: 'lead' }, at: _dkNow(), stamp: ch.hash || null, target: ch, mirror: { byId: me.id } });
  return ch.suggested;
}
/* WHO MAY RULE ON ONE. The lead, and an admin — the same two deskMayManage
   names, because adopting a colleague's wording into the round we will send is
   the lead's act in exactly the way naming a contributor is. NOBODY RULES ON
   THEIR OWN SUGGESTION: a contributor who became the lead afterwards still
   cannot wave their own through, which is the room's own rule (reviewMark
   keeps it, saMayDecide keeps it) in one more place. */
/* AND THE ONE STUCK CASE, SAID OUT LOUD RATHER THAN PATCHED: a contributor who
   is afterwards made the sole lead cannot adopt their own old suggestion,
   because nobody rules on their own. There is a clean way out and it is the
   funnel's own — they file the wording again, now as the lead, which supersedes
   the suggestion and is not stamped. No work is lost, and the rule does not
   need an exception that would let anybody wave their own wording through. */
function deskMayRuleSuggestion(c, ch, u){
  const me = u || _dkMe();
  if (!me || !deskSuggestionOpen(ch)) return false;
  const g = deskSuggestion(ch);
  if (_dkSamePerson({ id: g.byId, name: g.by }, me)) return false;
  return _dkIsAdmin(me) || deskIsLead(c, me);
}
const _dkChange = (c, id) => (Array.isArray(c && c.changes) ? c.changes : [])
  .find(x => x && String(x.id) === String(id)) || null;
/* ---- ADOPT IT ----
   The stamp is kept and dated rather than deleted: a year on, "whose idea was
   this clause" is a question the trail should be able to answer, and a field
   that erased itself on acceptance would make every adopted suggestion look
   like the lead's own work. */
function deskAdoptSuggestion(c, changeId){
  const ch = _dkChange(c, changeId);
  if (!ch) return null;
  const g = deskSuggestion(ch);
  if (!g) { _dkSay(i18t('dk_sg_notsug'), 'err'); return null; }
  if (!deskSuggestionOpen(ch)) return g;
  const me = _dkMe();
  if (!deskMayRuleSuggestion(c, ch, me)){
    _dkSay(i18t(_dkSamePerson({ id: g.byId, name: g.by }, me) ? 'dk_sg_not_your_own'
      : 'dk_sg_lead_only', { who: (deskLead(c) || {}).name || '' }), 'err');
    return null;
  }
  /* Adopted, through the one ask writer: yes on c.asks, dated on the stamp. */
  window.askAnswer(c, 'sg:' + ch.id, { state: 'yes', at: _dkNow(), target: ch,
    by: { id: me && me.id, name: String((me && me.name) || '') } });
  /* ADOPTED, IT TAKES THE TABLE (Deep Check R13-1, 30 Nov 2026): a suggestion set nothing aside while it waited, so
     the lead's yes is where it answers their ask on the clause, as any counter of the lead's would — the funnel's
     own reading, once. */
  if (ch.status === 'pending' && typeof window.negoTakeTable === 'function'){
    try{ window.negoTakeTable(c, ch, 'owner', _dkNow()); }catch(_){ globalThis.hatiQuiet?.('desk:deskAdoptSuggestion', _);}
  }
  _dkAudit(c, 'Suggestion adopted',
    `${ch.clauseLabel || ch.clauseId || changeId} — ${g.by}'s wording adopted by ${g.adoptedBy}`);
  _dkSave(c);
  return g;
}
/* ---- OR HAND IT BACK ----
   WITH A REASON, REQUIRED. A suggestion handed back without one is a colleague
   staring at a clause with no idea what to do next, which is the fault the
   negotiation's own "Why this change?" box exists to stop. The wording is
   untouched: this is not a rejection that deletes, it is a turn passed back. */
function deskReturnSuggestion(c, changeId, why){
  const ch = _dkChange(c, changeId);
  if (!ch) return null;
  const g = deskSuggestion(ch);
  if (!g) { _dkSay(i18t('dk_sg_notsug'), 'err'); return null; }
  const me = _dkMe();
  if (!deskMayRuleSuggestion(c, ch, me)){
    _dkSay(i18t(_dkSamePerson({ id: g.byId, name: g.by }, me) ? 'dk_sg_not_your_own'
      : 'dk_sg_lead_only', { who: (deskLead(c) || {}).name || '' }), 'err');
    return null;
  }
  const reason = _dkClamp(why, DK_WHY_MAX);
  if (!reason) { _dkSay(i18t('dk_sg_why_needed'), 'err'); return null; }
  /* Handed back, through the one ask writer: returned on c.asks, with the
     reason, and on the stamp. */
  window.askAnswer(c, 'sg:' + ch.id, { state: 'returned', at: _dkNow(), why: reason, target: ch,
    by: { id: me && me.id, name: String((me && me.name) || '') } });
  _dkAudit(c, 'Suggestion handed back',
    `${ch.clauseLabel || ch.clauseId || changeId} — back to ${g.by}: ${reason}`);
  _dkSave(c);
  return g;
}
/* ---- WHAT IS WAITING ON THE LEAD ----
   One reading, read by the card, the send button's count, Home's one list and
   the contract's own checklist, so those four cannot disagree about how many
   suggestions are sitting there. Asked of the record RAW, like deskSuggestedIds
   above and for the same reason. */
function deskSuggestionsFor(c, u){
  const me = u || _dkMe();
  if (!me || !deskEnforced() || !deskIsOpen(c)) return [];
  return (Array.isArray(c && c.changes) ? c.changes : [])
    .filter(x => x && x.status === 'pending' && x.authorSide !== 'counterparty'
      /* A HANDED-BACK SUGGESTION IS NOT WAITING ON THE LEAD. They have already
         answered it; the turn is the author's, and it comes back here when the
         author files again. Exactly one of these two lists holds a suggestion
         at any moment, which is what lets Home count them without adding up to
         more than there are. */
      && deskSuggestionOpen(x) && !x.suggested.returnedAt
      && deskMayRuleSuggestion(c, x, me));
}
/* And what is waiting on the person who wrote it: handed back, with a reason
   to read. The other half of the same list, because a suggestion is always
   waiting on exactly one of the two. */
function deskSuggestionsBackTo(c, u){
  const me = u || _dkMe();
  if (!me || !deskEnforced() || !deskIsOpen(c)) return [];
  return (Array.isArray(c && c.changes) ? c.changes : []).filter(x => {
    const g = deskSuggestion(x);
    return !!(x && x.status === 'pending' && g && !g.adoptedAt && g.returnedAt
      && _dkSamePerson({ id: g.byId, name: g.by }, me));
  });
}
/* THE SENTENCE, in one place. Four surfaces print it and none of them writes
   its own account of the rule — the discipline deskBlockMessage keeps. */
function deskSuggestionSay(c, ch, u){
  const g = deskSuggestion(ch);
  if (!g || g.adoptedAt) return null;
  const me = u || _dkMe();
  const mine = _dkSamePerson({ id: g.byId, name: g.by }, me);
  if (g.returnedAt) return mine ? i18t('dk_sg_back_to_you', { why: g.why || '' })
    : i18t('dk_sg_back_to', { who: g.by, why: g.why || '' });
  return mine ? i18t('dk_sg_yours', { who: (deskLead(c) || {}).name || '' })
    : i18t('dk_sg_theirs', { who: g.by });
}

if (typeof document !== 'undefined') deskWireChip();

Object.assign(window, {
  DK_WHY_MAX, DESK_RULE_DEFAULT, deskCfg, saveDeskCfg, deskEnforced,
  deskMayRedline, deskMaySend, deskBlockMessage, deskSendBlock, deskMayShareNote, deskShareNoteBlock,
  deskInit, deskOf, deskIsOpen, deskLead, deskInitiator, deskIsLead, deskRole,
  deskOpen, deskClaimOnFile,
  deskContributors, deskIsContributor, deskIsMember, deskMayManage,
  deskReviewSeat, deskHasSeat,
  deskCandidates, deskSearchPeople, deskResolvePerson,
  deskAddContributor, deskRemoveContributor, deskHandover,
  deskJoinRequests, deskJoinPending, deskJoinPendingFor, deskRequestJoin,
  deskDeclineJoin, deskJoinInboxFor,
  deskSeatShowsDesk, deskInitials, deskChipHtml, deskNoticeHtml,
  deskNoticeCleared, deskClearNotice, deskUnclearNotice,
  deskCardByHtml, deskCardInsteadHtml,
  deskWireChip, deskOpenFromChip,
  deskSheetHtml, openDeskSheet, openDeskHandover, openDeskJoinAsk,
  DESK_STALE_DAYS, deskAnnouncement, deskWaitingSince, deskStale, deskStaleSub, deskWaitDays, deskStaleInboxFor, deskLedBy,
  /* The working-day walk the quiet clock counts with, published under a name
     of its own (26 Sep 2026) so the list inspector's "past your standard" line
     asks THIS walk rather than keeping a second one — two walks disagree
     about a bank holiday the day one of them is changed. */
  deskWorkingDaysBetween: _dkWorkingDaysBetween,
  /* THE SEAT DECIDES (4 Oct 2026). */
  deskSuggestion, deskSuggestionOpen, deskSuggestedIds, deskStampOnFile, deskFilingIsSuggestion, deskFoldOf, deskReviewSeatRefusal,
  deskMayRuleSuggestion, deskAdoptSuggestion, deskReturnSuggestion,
  deskSuggestionsFor, deskSuggestionsBackTo, deskSuggestionSay,
  deskCardSuggestHtml, deskSuggestionCountSay,
});
