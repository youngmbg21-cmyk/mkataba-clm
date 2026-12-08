// HaTi — WHO IS IN THE ROOM: which colleagues have this contract open right now.
/* ============================================================
   THE GAP THIS FILLS

   Young picked "On this contract" by name from three: a row of initials in the
   contract's header, and nothing on the paper.

   Two people open the same agreement on a Tuesday afternoon and neither knows.
   The product already stops them colliding INSIDE a clause — the clause lock
   has recorded who is typing where since September, and refuses the second
   pencil by name — but a lock is about the forty seconds somebody is in a box.
   It says nothing about the hour two colleagues spend working the same
   contract in parallel, each assuming they are alone, and finding out from the
   audit trail afterwards.

   SO THE HEAD SAYS WHO ELSE IS HERE. A row of initials, the quietest thing a
   header can carry, beside the facts that are already there.

   AND NOTHING ON THE PAPER, which was the owner's own instruction and is also
   the right answer: cursors and coloured names in the wording are a document
   people stop trusting. The agreement's pixels are the agreement's
   (CLAUDE.md's third question), and a presence mark that moved while somebody
   was reading a liability cap would be the worst possible place to spend them.

   IT IS THE SAME FACT THE CLAUSE LOCK ALREADY KEEPS, ONE STEP WIDER, so it is
   written in the same place on the record and under the same discipline: a
   merge on the stored row, JSON only, never `version` and never `updated_at`.
   The lock route's own words — "presence is not an edit, and a record that read
   as edited every forty-five seconds would churn the register's own updated
   column and every watcher in the workspace".

   WHY IT IS ITS OWN ROUTE AND NOT THE LOCK'S. Two acts, not one: holding a
   clause is an EDITOR's act and the route refuses anybody else, while reading
   a contract is something a viewer does all day and a viewer in the room is
   exactly who you want to see. One door per act is the rule; two doors onto
   one act is the thing it forbids.

   READING NEVER WRITES. presenceHere answers out of what the last beat
   brought back. It never fetches, so a renderer cannot turn a repaint into a
   request — the lesson deskInit and reviewInit both record.

   AND IT NEVER TRAVELS. The counterparty must not learn how many of our
   people are reading their paper, which is a negotiating fact. buildSharePayload
   is an allow-list so that is true by construction, and the share route strips
   the field as well, because an allow-list holds only until somebody adds a
   field.
   ============================================================ */

/* ---- EVERY SHELL FUNCTION IS REACHED THROUGH `window` ----
   js/core.js declares its shell as `const api = …`, `const currentUser = …`. A
   `const` at the top of a script is a LEXICAL binding, not a property of the
   global object, so a bare call here resolves to core.js's own copy and can
   never be substituted in a harness. js/desk.js and js/review.js both carry
   this warning in almost these words; it is repeated rather than shared
   because the trap is invisible when you fall into it.

   `state` is the opposite case and is left BARE on purpose: it is core.js's
   `const state` and there is no window.state at all. */
const PRESENCE_BEAT_MS = 25000;
/* THREE MISSED BEATS. Two would make a slow network look like somebody leaving
   the room, and the cost of being wrong in that direction is a colleague
   believing they are alone. */
const PRESENCE_GONE_MS = 75000;
/* ---- AN ASK LIVES UNTIL THE ASKER LEAVES, NOT UNTIL THEY LOOK AWAY (gap E,
   4 Oct 2026, the process review's last gaps) ----
   "Ask for it" is kept alive by the asker's own beat (/here refreshes their
   asks), and the beat says nothing while the tab is hidden — so somebody who
   asked for a clause and switched tab to read their mail fell out of the queue
   after the lock's two minutes, although they had not left.

   SO A HIDDEN TAB KEEPS A SECOND, SLOWER BEAT THAT DOES ONE THING: it keeps
   this reader's own asks (`askOnly`). It does not say they are here — the
   server stamps no room for it — so the face row still drops a hidden reader
   after PRESENCE_GONE_MS, exactly as before. It runs only while this reader has
   an ask on the contract, and stops once the server says none is left.

   HOW SLOW: a browser that has throttled a hidden tab wakes it about once a
   minute, so a beat may arrive up to a minute late. The beat plus that minute
   has to stay inside the ask's own window (the lock's two minutes) with room to
   spare — f494 pins that relation, not the number.

   AND LEAVING TAKES THE ASKS AWAY (`leave`): the page closing (pagehide, the
   one event that fires on every way out, including the back-forward cache —
   beforeunload does not fire reliably on phones), or the reader leaving the
   contract inside the app. The holder's queue then stops naming somebody who
   is gone, instead of naming them for two more minutes.
   Leaving inside the app is measured after PRESENCE_LEAVE_MS, because setView
   stops the beat between the room and the negotiate page of the SAME contract
   — that is not leaving, and the beat starting again on it cancels the leave. */
const PRESENCE_ASK_BEAT_MS = 40000;
/* ---- ASKED BEFORE FOLLOWED (owner, 16 Nov 2026) ----
   While somebody here asks, follows or is followed, the beat runs every few
   seconds instead of every twenty-five, so an answer and a walk arrive while
   the two are still talking. An ask nobody answers lapses after a minute and
   a half, and the asker is told. */
const PRESENCE_FAST_BEAT_MS = 2500;
const PRESENCE_TICK_MS = 2500;
const PRESENCE_ASK_WAIT_MS = 90000;
const PRESENCE_LEAVE_MS = 10000;
const _pzMe = () => (window.currentUser ? window.currentUser() : null) || null;
const _pzE = s => String(s == null ? '' : s)
  .replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
/* WHAT THE LAST BEAT BROUGHT BACK, per contract. Per sitting and in memory
   only: this is the most perishable fact in the product and nothing about it
   belongs in the record the browser keeps. */
const _pzSeen = Object.create(null);
let _pzTimer = null, _pzCid = null, _pzBusy = false, _pzAfter = null, _pzWas = null;
/* the beat's own clock, and a beat owed because a press came while one was out */
let _pzLastBeat = 0, _pzAgain = false;
/* what the last beat said of my place and my card, so a leader's move is sent at once (17 Nov 2026) */
let _pzSentSpot = null, _pzSentCard = '';
/* The hidden tab's ask beat, and the leaves waiting out their grace, per
   contract. Per sitting and in memory, like everything else in this file. */
let _pzAskTimer = null, _pzAskBusy = false;
const _pzAskDone = Object.create(null);
const _pzLeave = Object.create(null);

/* Is this a surface that should say anything at all? Never on the
   counterparty's page — who is in our room is ours — and never without a
   server, because there is nobody else to be in the room. */
function presenceOn(){
  if (typeof window === 'undefined') return false;
  if (window.PORTAL_MODE && (typeof PORTAL_MODE === 'function' ? PORTAL_MODE() : PORTAL_MODE)) return false;
  if (!(typeof window.API_MODE === 'function' && window.API_MODE())) return false;
  return !!_pzMe();
}
const _pzLive = r => !!(r && r.at && (Date.now() - Date.parse(r.at)) < PRESENCE_GONE_MS);
/* ---- THE ONE READING ----
   The colleagues who are here and are not you, live only, newest arrival last
   so the row does not reshuffle itself between paints. Reads the cache; never
   fetches. */
function presenceHere(c){
  const cid = String((c && c.id) || c || '');
  if (!cid || !presenceOn()) return [];
  const me = _pzMe() || {};
  return (_pzSeen[cid] || [])
    .filter(r => _pzLive(r) && String(r.id || '') !== String(me.id || ''))
    .sort((a, b) => String(a.at).localeCompare(String(b.at)));
}
/* ---- SAYING SO ----
   One call, and the answer IS the reading. A latch raised before the promise
   exists, because an async body runs synchronously only to its first await —
   the rule this codebase records at "A LATCH MAY NOT BE ITS OWN PROMISE". */
async function presenceSay(cid){
  const id = String(cid || '');
  if (!id || !presenceOn() || _pzBusy) return null;
  /* NOT BEFORE THE RECORD IS ON THE SERVER (9 Oct 2026 review): a fresh upload
     opened its room before its first save landed, and the beat drew a 404 in
     the console every time. A record the server has sent or saved carries its
     version (`_v`); without one there is nobody to be in the room with yet,
     and the next beat asks again. */
  const rec = (typeof window.getContract === 'function') ? window.getContract(id) : null;
  if (rec && rec._v == null) return null;
  _pzBusy = true;
  try {
    /* WHERE THIS READER IS LOOKING rides the beat that was already going
       (idea 14). It is one clause id and it is worked out from the painted
       page, so a reader on a list, a dashboard or a signed contract sends
       nothing at all. */
    const spot = presenceSpotNow();
    _pzLastBeat = Date.now();
    const r = await window.api('contracts/' + encodeURIComponent(id) + '/here', 'POST',
      presenceBeatBody(spot), { quiet: true });
    const rows = (r && Array.isArray(r.here)) ? r.here : [];
    /* THE ASK AND ITS ANSWER, before the walk: an Allow that just arrived is
       what starts the follow the walk then carries out. */
    try{ presenceAnswers(rows); }catch(_){}
    /* AND THE WALK, after the answer and before the paint: arriving at the
       leader's clause is what the reader is waiting for, and the row's lit face
       should already say who they are following when they get there. */
    try{ presenceWalk(rows); }catch(_){ globalThis.hatiQuiet?.('presence:presenceSay (1)', _);}
    const before = JSON.stringify(_pzSeen[id] || []);
    _pzSeen[id] = rows;
    /* REPAINT ONLY WHERE IT MOVED. A header that redrew itself every
       twenty-five seconds would steal the reader's hover and, on the
       negotiation page, their scroll. */
    if (JSON.stringify(rows) !== before && typeof _pzAfter === 'function') { try { _pzAfter(id); } catch (_){ globalThis.hatiQuiet?.('presence:presenceSay (2)', _);} }
    return rows;
  } catch (_){ globalThis.hatiQuiet?.('presence:presenceSay (3)', _);
    /* A BEAT THAT FAILS SAYS NOTHING. It is not an alert and it is not a
       toast: nobody asked for this and a network blip is not news. The row
       simply empties as the last answer ages out. */
    return null;
  } finally {
    _pzBusy = false;
    /* A PRESS THAT CAME WHILE A BEAT WAS OUT (an Allow, an ask, a stop) is
       sent at once rather than waiting for the next tick. */
    if (_pzAgain && _pzCid === id){ _pzAgain = false; Promise.resolve(presenceSay(id)).catch(err => globalThis.hatiQuiet?.('presence:presenceSay (4)', err)); }
  }
}
/* what this reader's beat says: where they are, the clause's name as their
   paper shows it, whom they ask to follow or follow, and their answers */
function presenceBeatBody(spot){
  const b = {};
  if (spot){ b.spot = spot; const n = presenceSpotHeading(spot); if (n) b.spotName = n; }
  /* WHOM I ASK TO FOLLOW ME, and who does (owner, 17 Nov 2026: "they follow me"): the open ask and every
     follower ride as `want`; my answers to others' asks as `allow` / `deny` */
  const want = [...(_pzAsk ? [_pzAsk.id] : []), ..._pzLead].filter((v, i, a) => v && a.indexOf(v) === i);
  if (want.length) b.want = want;
  if (_pzAsk) b.askAt = _pzAsk.at;
  if (_pzAllow.size) b.allow = [..._pzAllow];
  if (_pzDeny.size) b.deny = [..._pzDeny];
  /* …AND THE REDLINE CARD I HAVE OPEN, while anyone follows me: the follower's screen opens the same one */
  const card = presenceCardNow();
  if (card) b.card = card;
  _pzSentSpot = spot || null; _pzSentCard = card;
  if (presenceOnRedlines()) b.face = 'red';
  return b;
}
/* a beat now: at once, or straight after the one already out */
function presenceBeatNow(){
  if (!_pzCid) return;
  if (_pzBusy){ _pzAgain = true; return; }
  Promise.resolve(presenceSay(_pzCid)).catch(err => globalThis.hatiQuiet?.('presence:presenceBeatNow', err));
}
/* while an ask, a follow or a follower is live, the beat runs fast */
function presenceBusyNow(){ return !!(_pzAsk || _pzFollow || _pzLead.size || _pzAllow.size || _pzAskShown); }
/* the redline card this reader has pressed (lit by rlLinkFocus), and whether the Redlines face is up — READS ONLY */
function presenceCardNow(){
  if (typeof document === 'undefined') return '';
  const el = document.querySelector('#pd-redface [data-nego-card].is-linked, .redline-page.rl-face [data-nego-card].is-linked, #view-redline #rl-changes [data-nego-card].is-linked');
  return el ? String(el.getAttribute('data-nego-card') || '') : '';
}
function presenceOnRedlines(){
  try { return !!((typeof window.pdRedShows === 'function' && window.pdRedShows()) || (typeof document !== 'undefined' && document.getElementById('view-redline'))); } catch (_){ globalThis.hatiQuiet?.('presence:presenceOnRedlines', _); return false; }
}
/* ---- THE BEAT ----
   Started when a contract is opened and stopped when it is left. It says
   nothing about being here while the window is hidden, which is both the
   courteous thing and the honest one: a tab behind three others is not
   somebody in the room. Only the slower ask beat runs then (gap E, above). */
function presenceStart(cid, after){
  const id = String(cid || '');
  if (!id || !presenceOn()) return false;
  /* COMING BACK INSIDE THE GRACE IS NOT LEAVING: the room and the negotiate
     page of one contract are two surfaces, and setView stops the beat between
     them. */
  if (_pzLeave[id]){ if (typeof clearTimeout === 'function') clearTimeout(_pzLeave[id]); delete _pzLeave[id]; }
  if (_pzCid === id && _pzTimer) { _pzAfter = after || _pzAfter; return true; }
  presenceStop();
  /* A DIFFERENT CONTRACT IS A DIFFERENT ROOM, so whoever was being followed in
     the last one is not being followed here — the names, the clauses and the
     colleagues are all different. Same contract, the follow stands. */
  if (String(_pzWas || '') !== id){ _pzFollow = null; _pzWent = null; _pzAsk = null; _pzLead.clear(); _pzAllow.clear(); _pzDeny.clear(); _pzStopped.clear(); _pzWentCard = null; presenceAskClose(); }
  _pzCid = id;
  _pzWas = id;
  _pzAfter = after || null;
  Promise.resolve(presenceSay(id)).catch(err => globalThis.hatiQuiet?.('presence:presenceStart', err));
  if (typeof setInterval !== 'function') return true;
  _pzTimer = setInterval(() => {
    if (_pzCid !== id){ presenceStop(); return; }
    if (typeof document !== 'undefined' && document.hidden) return;
    const every = presenceBusyNow() ? PRESENCE_FAST_BEAT_MS : PRESENCE_BEAT_MS;
    /* LEADING, A MOVE GOES AT ONCE: a new clause at the centre or another card pressed is sent on this tick */
    const moved = _pzLead.size > 0 && (presenceCardNow() !== _pzSentCard || presenceSpotNow() !== _pzSentSpot);
    if (!moved && Date.now() - _pzLastBeat < every - 50) return;
    presenceSay(id);
  }, PRESENCE_TICK_MS);
  /* AND THE HIDDEN TAB'S OWN BEAT, which keeps this reader's asks and nothing
     else. Visible, it stands aside: the ordinary beat keeps them already. */
  _pzAskTimer = setInterval(() => {
    if (_pzCid !== id) return;
    if (typeof document === 'undefined' || !document.hidden) return;
    presenceKeepAsks(id);
  }, PRESENCE_ASK_BEAT_MS);
  return true;
}
function presenceStop(){
  if (_pzTimer && typeof clearInterval === 'function') clearInterval(_pzTimer);
  if (_pzAskTimer && typeof clearInterval === 'function') clearInterval(_pzAskTimer);
  const left = _pzCid;
  /* WHICH CONTRACT IT WAS, kept so that following survives a move between the
     room and the negotiate page — the same contract, two surfaces, and setView
     stops the beat between them. Following a DIFFERENT contract's colleague is
     meaningless, so that is where it is dropped: in presenceStart. */
  _pzWas = _pzCid || _pzWas;
  _pzTimer = null; _pzAskTimer = null; _pzCid = null; _pzAfter = null;
  if (typeof presenceAskClose === 'function') presenceAskClose();
  /* LEAVING THE CONTRACT TAKES THIS READER'S ASKS WITH THEM — once the grace
     has passed without the beat starting on it again. */
  if (left) presenceLeaveSoon(left);
}
function presenceWatching(){ return _pzCid; }

/* ---- WHICH ASKS ARE MINE (gap E) ----
   The newest of this reader's asks on the contract as this browser holds it,
   as a signature, or '' when there are none. READS ONLY, and deliberately not
   asked whether the ask is still live by this browser's clock: on a hidden tab
   nothing refreshes the local copy, so a live-only reading would talk itself
   out of keeping the very ask it exists to keep. The SERVER judges what is
   alive; this only decides whether there is anything worth asking it about. */
function presenceMyAsks(cid){
  const id = String(cid || '');
  const me = _pzMe();
  const c = (id && me && typeof window.getContract === 'function') ? window.getContract(id) : null;
  const locks = (c && c.locks && typeof c.locks === 'object' && !Array.isArray(c.locks)) ? c.locks : null;
  if (!locks) return '';
  let sig = '';
  Object.keys(locks).forEach(k => {
    const asked = (locks[k] && Array.isArray(locks[k].asked)) ? locks[k].asked : [];
    asked.forEach(r => {
      if (!r || String(r.id || '') !== String(me.id || '')) return;
      const at = String(r.at || '') + '|' + k;
      if (at > sig) sig = at;
    });
  });
  return sig;
}
/* ---- THE HIDDEN TAB'S BEAT ----
   One quiet call that keeps this reader's own asks and says nothing about
   being here. When the server answers that none is left (handed to somebody
   else, released, lapsed), it stops asking until this reader asks again — a
   new ask is a new signature. A latch raised before the promise exists. */
async function presenceKeepAsks(cid){
  const id = String(cid || '');
  if (!id || !presenceOn() || _pzAskBusy) return null;
  const sig = presenceMyAsks(id);
  if (!sig || _pzAskDone[id] === sig) return null;
  _pzAskBusy = true;
  try {
    const r = await window.api('contracts/' + encodeURIComponent(id) + '/here', 'POST',
      { askOnly: true }, { quiet: true });
    const n = (r && typeof r.asks === 'number') ? r.asks : null;
    if (n === 0) _pzAskDone[id] = sig;
    return n;
  } catch (_){ globalThis.hatiQuiet?.('presence:presenceKeepAsks', _);
    /* A beat that fails says nothing, like the ordinary one. */
    return null;
  } finally { _pzAskBusy = false; }
}
/* ---- LEAVING ----
   Sent so that it survives the page going away: a keepalive request where the
   browser has one, a beacon where it does not. Fire and forget — there is
   nobody left to read an answer. Sent only when this reader has an ask here,
   so leaving a contract you never asked about costs nothing. */
function presenceLeave(cid){
  const id = String(cid || '');
  if (!id || !presenceOn()) return false;
  const sig = presenceMyAsks(id);
  if (!sig || _pzAskDone[id] === sig) return false;
  _pzAskDone[id] = sig;
  const path = 'contracts/' + encodeURIComponent(id) + '/here';
  const body = { leave: true };
  const keeps = typeof Request === 'function' && 'keepalive' in Request.prototype;
  if (!keeps && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function' && typeof Blob === 'function'){
    try { if (navigator.sendBeacon('api/' + path, new Blob([JSON.stringify(body)], { type: 'application/json' }))) return true; } catch (_){ globalThis.hatiQuiet?.('presence:presenceLeave (1)', _);}
  }
  try {
    const p = window.api(path, 'POST', body, { quiet: true, keepalive: true });
    if (p && typeof p.catch === 'function') p.catch((err) => { globalThis.hatiQuiet?.('presence:presenceLeave (2)', err);});
    return true;
  } catch (_){ globalThis.hatiQuiet?.('presence:presenceLeave (3)', _); return false; }
}
function presenceLeaveSoon(cid){
  const id = String(cid || '');
  if (!id || !presenceMyAsks(id) || typeof setTimeout !== 'function') return false;
  if (_pzLeave[id] && typeof clearTimeout === 'function') clearTimeout(_pzLeave[id]);
  _pzLeave[id] = setTimeout(() => {
    delete _pzLeave[id];
    if (_pzCid !== id) presenceLeave(id);
  }, PRESENCE_LEAVE_MS);
  return true;
}

/* ============================================================
   FOLLOW ME — walking through it together (idea 14, 4 Oct 2026)
   ============================================================
   Young picked "Follow me": one leader, the others' pages follow, one press to
   stop.

   THE GAP. Two people on a call, both with the contract open, and the whole
   first minute of every clause goes on "which one are you on — no, the one
   above that". A screen share solves it by taking one person's whole machine
   and giving everybody else a video of it; what people actually want is to be
   looking at the same clause on their own screen, with their own text size,
   their own notes and their own hands.

   SO IT IS A DESTINATION AND NOT A MIRROR. What travels is one clause id —
   where the leader is looking — and the follower's own page goes there,
   through the SAME door a press on a card already uses (rlJumpToClause). No
   cursor, no selection, no scroll position, no keystrokes: the follower keeps
   every power they had, and if they scroll away they simply arrive again when
   the leader moves on.

   THERE IS NO INVITATION AND NOTHING TO ACCEPT. A leader does not start a
   session; a follower picks a name from the row that is already there and
   presses it. That is the whole of the feature, and it is why there is nothing
   to clean up when a call ends: following is per sitting, and a reload is out.

   AND THE WAY OUT IS THE WAY IN — the same face, pressed again. NO BAND was
   added for it, which is the owner's standing rule: a strip saying "Following
   Amina · Stop" would say what the lit face already says, and the cheapest
   channel that does the job is inline state. If the owner wants a strip they
   will ask for one. */
/* WHERE THIS READER IS LOOKING. The clause at the CENTRE of the paper, which
   is what "looking at" means on a page you scroll — not the clause whose
   pencil was last pressed, which is where the reader WAS. Measured off the
   painted page (elementFromPoint), because a rect is not a painted pixel.
   READS ONLY, and answers null anywhere there is no paper. */
/* ON HOME'S PAPER TOO (round 6 as drawn, 18 Oct 2026): the paper beside
   Jambo is where a contract is read now, so a reader there sends where they
   are — the paper's own scroller, while it is up and drawn. */
function presenceHomePaper(){
  if (typeof document === 'undefined') return null;
  const host = document.getElementById('ig-paper'), sc = document.getElementById('ig-paper-scroll');
  if (!host || host.hidden || !sc) return null;
  if (typeof window.igPaperUp === 'function' && !window.igPaperUp()) return null;
  return sc;
}
function presenceSpotNow(){
  if (typeof document === 'undefined') return null;
  const doc = document.getElementById('rl-doc')
    || document.querySelector('#view-redline #rl-doc, .redline-page #rl-doc');
  const box = doc || presenceHomePaper() || document.getElementById('doc-scroll');
  if (!box || !box.getBoundingClientRect) return null;
  const r = box.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const x = Math.round(r.left + r.width / 2);
  const y = Math.round(Math.max(r.top, 0) + Math.min(r.height, (window.innerHeight || r.height)) / 2);
  /* AT THE FOOT OF HOME'S PAPER (round 6 as drawn, Follow me): when the
     paper's own end is in view its last clause can never rise to the centre
     line, so a reader who went to it — "Go to it", or following someone
     there — is on the last clause whose top is in view. Home's paper only
     (#ig-canvas); the Negotiate page reads as before. */
  const end = box.querySelector ? box.querySelector('#ig-canvas') : null;
  if (end && end.getBoundingClientRect().bottom <= r.bottom + 2){
    let last = null;
    (box.querySelectorAll ? box.querySelectorAll('[data-clause], [data-pz-clause]') : []).forEach(k => {
      const q = k.getBoundingClientRect(); if (q.height && q.top >= r.top && q.top <= r.bottom) last = k; });
    if (last) return last.getAttribute('data-clause') || last.getAttribute('data-pz-clause') || null;
  }
  const el = document.elementFromPoint(x, y);
  const cl = el && el.closest ? el.closest('[data-clause]') : null;
  if (cl) return cl.getAttribute('data-clause') || null;
  /* A GAP IS NOT NOWHERE (18 Oct 2026, Follow me on Home): the centre can fall
     between two clauses, or below the last one a paper cannot scroll past —
     the reader is on the clause nearest the centre line, measured off the
     painted clauses inside the paper's own box. */
  let best = null, gap = Infinity;
  (box.querySelectorAll ? box.querySelectorAll('[data-clause]') : []).forEach(k => {
    const q = k.getBoundingClientRect(); if (!q.height || q.bottom < r.top || q.top > r.bottom) return;
    const d = y < q.top ? q.top - y : y > q.bottom ? y - q.bottom : 0;
    if (d < gap){ gap = d; best = k; }
  });
  if (best) return gap <= r.height / 2 ? (best.getAttribute('data-clause') || null) : null;
  /* A PAPER THAT MARKS ONLY ITS HEADINGS (the signing copy beside Before you
     sign, igPaperClauseMarks): the reader is in the clause whose heading is
     the last one at or above the centre line — or the first heading in view,
     when the centre is still above it. */
  let at = null, first = null;
  (box.querySelectorAll ? box.querySelectorAll('[data-pz-clause]') : []).forEach(k => {
    const q = k.getBoundingClientRect(); if (!q.height) return;
    if (q.top <= y) at = k;
    else if (!first && q.top <= r.bottom) first = k;
  });
  const h = at || first;
  return h ? (h.getAttribute('data-pz-clause') || null) : null;
}
/* Per sitting, in memory, and one at a time: following two people would be two
   pages fighting over one scroll. */
let _pzFollow = null, _pzWent = null, _pzWentCard = null;
/* ---- THEY FOLLOW ME, ONCE THEY ALLOW IT (owner, 16 and 17 Nov 2026: "I press on the other colleague's label,
   they then have to approve on the other side, then the process begins" — "they follow me … also on the redline
   cards, not just the paper"). REVERSES "there is no invitation and nothing to accept" (4 Oct 2026) and the
   16 Nov reading in which the presser followed.
   Pressing a colleague's face ASKS THEM TO FOLLOW ME (_pzAsk). Their screen shows the small pop-up, Allow · Not
   now; Allow makes THEM follow ME (their _pzFollow = me): their paper goes where I read and opens the redline card
   I open. I see a ring round their face (_pzLead) and may stop it; they may stop it with a press on my face.
   Everything per sitting, in this browser, riding the beat that was already going. */
let _pzAsk = null;                                  // { id, at } — the colleague I asked to follow me
const _pzLead = new Set();                          // colleagues following me now
const _pzAllow = new Set(), _pzDeny = new Set();    // my answers to colleagues who asked me to follow them
/* leaders I just stopped following: their ask still stands on the record until their next beat, so THAT ask is
   not put to me again — kept in this browser only, never sent (a Not now would read as a refusal). Each ask carries
   its own stamp (`askAt`, the asker's own clock, compared only with itself): a NEW ask from them is asked. */
const _pzStopped = new Map();   // id → the askAt their row carried when I stopped
const _pzAskSeen = Object.create(null);   // id → the askAt their row last carried
function presenceFollowing(){ return _pzFollow; }
function presenceAsking(){ return _pzAsk ? _pzAsk.id : null; }
function presenceAllowed(){ return [..._pzAllow]; }
function presenceLeading(){ return [..._pzLead]; }
const _pzMeId = () => String((_pzMe() || {}).id || '');
/* the colleague's row asks ME to follow them (their `want` names me) */
const _pzWantsMe = r => { const me = _pzMeId(); const w = r && r.want; return !!(me && (Array.isArray(w) ? w.map(String).includes(me) : String(w || '') === me)); };
const _pzLists = (r, k) => { const me = _pzMeId(); return !!(r && Array.isArray(r[k]) && r[k].some(x => String(x) === me)); };
/* ---- THE PRESS ON A FACE ----
   They follow me: the press asks whether to stop it.
   I follow them: the same press stops it.
   I asked them and wait: the same press takes the ask back.
   Otherwise: ask them to follow me. */
function presenceFollow(id){
  const to = String(id || '');
  if (!to) return null;
  const r = presenceRowOf(to);
  if (_pzLead.has(to)){ presenceStopAsk(to); return null; }
  if (_pzFollow === to){
    _pzFollow = null; _pzWent = null; _pzWentCard = null;
    _pzAllow.delete(to); _pzStopped.set(to, _pzAskSeen[to] || (r && r.askAt) || null);
    if (_pzCid){ presencePaint(_pzCid); presenceBeatNow(); }
    presenceFollowSay(to, false);
    return null;
  }
  if (_pzAsk && _pzAsk.id === to){
    _pzAsk = null;
    if (_pzCid){ presencePaint(_pzCid); presenceBeatNow(); }
    presenceSayOnce('pz_ask_cancelled', r, 'ok');
    return null;
  }
  _pzAsk = { id: to, at: Date.now() };
  if (_pzCid){ presencePaint(_pzCid); presenceBeatNow(); }
  presenceSayOnce('pz_ask_sent', r, 'ok');
  return null;
}
function presenceSayOnce(key, r, kind, said){
  if (typeof window.toast !== 'function') return;
  try { window.toast((said && said()) || i18t(key, { who: (r && r.name) || '', first: presenceFirstName(r && r.name) }), kind || 'ok'); } catch (_){ globalThis.hatiQuiet?.('presence:presenceSayOnce', _);}
}
/* ---- THE ANSWERS, READ OFF EACH BEAT ----
   As the one who asked: their Allow makes them a follower (a ring on their face); their Not now, their silence
   past PRESENCE_ASK_WAIT_MS or their leaving ends the ask, said once each; a follower who stops is said once.
   As the one asked: the pop-up shows the ask still unanswered; following, the leader taking it back (or leaving)
   stops it, said once; an answer to an ask no longer standing is dropped. */
function presenceAnswers(rows){
  const list = rows || [];
  const rowOf = id => list.find(x => x && String(x.id) === String(id));
  list.forEach(r => { if (r && r.id != null) _pzAskSeen[String(r.id)] = r.askAt || null; });
  if (_pzAsk){
    const them = rowOf(_pzAsk.id);
    if (!them){ const was = presenceRowOf(_pzAsk.id) || { name: '' }; _pzAsk = null; presenceSayOnce('pz_ask_gone', was, 'warn'); }
    else if (_pzLists(them, 'allow')){ _pzLead.add(String(them.id)); _pzAsk = null; presenceSayOnce('pz_allowed_said', them, 'ok'); }
    else if (_pzLists(them, 'deny')){ _pzAsk = null; presenceSayOnce('pz_ask_no', them, 'warn'); }
    else if (Date.now() - _pzAsk.at > PRESENCE_ASK_WAIT_MS){ _pzAsk = null; presenceSayOnce('pz_ask_lapsed', them, 'warn'); }
  }
  [..._pzLead].forEach(id => {
    const r = rowOf(id);
    if (!r || !_pzLists(r, 'allow')){ _pzLead.delete(id); presenceSayOnce('pz_they_stopped', r || presenceRowOf(id) || { name: '' }, 'ok'); }
  });
  if (_pzFollow){
    const lead = rowOf(_pzFollow);
    if (!lead || !_pzWantsMe(lead)){
      const was = lead || presenceRowOf(_pzFollow) || { name: '' };
      _pzAllow.delete(String(_pzFollow)); _pzFollow = null; _pzWent = null; _pzWentCard = null;
      presenceSayOnce('pz_follow_ended', was, 'warn');
    }
  }
  [..._pzAllow].forEach(id => { const r = rowOf(id); if (!r || !_pzWantsMe(r)) _pzAllow.delete(id); });
  [..._pzDeny].forEach(id => { const r = rowOf(id); if (!r || !_pzWantsMe(r)) _pzDeny.delete(id); });
  [..._pzStopped.keys()].forEach(id => { const r = rowOf(id); if (!r || !_pzWantsMe(r) || (r.askAt || null) !== _pzStopped.get(id)) _pzStopped.delete(id); });
  presenceAskSync(list);
}
/* ---- THE SMALL POP-UP, UNDER THE ONE ASKED'S OWN "HERE NOW" ----
   "Amina asks you to follow along · Allow · Not now". It does not block the page and a press elsewhere leaves it
   standing — an ask waits for its answer — but Esc says Not now. The stop question is the same pop-up, and Esc or
   a press outside closes that one. Placed by measuring the slot in view. */
let _pzAskShown = null;   // { kind: 'ask'|'stop', id }
function presenceAskSync(rows){
  if (_pzAskShown && _pzAskShown.kind === 'stop') return;
  const ask = (rows || []).find(r => r && _pzWantsMe(r) && !_pzAllow.has(String(r.id)) && !_pzDeny.has(String(r.id)) && !_pzStopped.has(String(r.id)) && String(r.id) !== String(_pzFollow || ''));
  if (!ask){ if (_pzAskShown) presenceAskClose(); return; }
  if (_pzAskShown && _pzAskShown.id === String(ask.id) && document.getElementById('pz-ask')) return;
  presenceAskOpen('ask', ask);
}
function presenceStopAsk(id){ const r = presenceRowOf(id); if (r) presenceAskOpen('stop', r); }
function presenceAskHtml(kind, r){
  const who = _pzE(r.name || ''), id = _pzE(r.id);
  if (kind === 'stop') return `<p class="pz-ask-h">${_pzE(i18t('pz_stop_title', { who: r.name || '' }))}</p>
    <p class="pz-ask-p">${_pzE(i18t('pz_stop_body'))}</p>
    <div class="pz-ask-acts"><button type="button" class="ui-btn ui-btn-primary" data-pz-stop="${id}">${_pzE(i18t('pz_stop_go'))}</button><button type="button" class="ui-btn" data-pz-keep="${id}">${_pzE(i18t('pz_stop_keep'))}</button></div>`;
  return `<p class="pz-ask-h">${_pzE(i18t('pz_ask_title', { who: r.name || '' }))}</p>
    <p class="pz-ask-p">${_pzE(i18t('pz_ask_body'))}</p>
    <div class="pz-ask-acts"><button type="button" class="ui-btn ui-btn-primary" data-pz-allow="${id}">${_pzE(i18t('pz_ask_allow'))}</button><button type="button" class="ui-btn" data-pz-deny="${id}" title="${who}">${_pzE(i18t('pz_ask_deny'))}</button></div>`;
}
function presenceAskOpen(kind, r){
  if (typeof document === 'undefined' || !r) return null;
  let el = document.getElementById('pz-ask');
  if (!el){ el = document.createElement('div'); el.id = 'pz-ask'; el.className = 'pz-ask'; el.setAttribute('role', 'dialog'); document.body.appendChild(el); }
  el.setAttribute('aria-label', i18t(kind === 'stop' ? 'pz_stop_title' : 'pz_ask_title', { who: r.name || '' }));
  el.innerHTML = presenceAskHtml(kind, r);
  _pzAskShown = { kind, id: String(r.id) };
  presenceAskPlace();
  return el;
}
function presenceAskClose(){
  _pzAskShown = null;
  const el = (typeof document !== 'undefined') ? document.getElementById('pz-ask') : null;
  if (el) el.remove();
}
/* under the first painted presence slot in view, its right edge on the
   slot's; with none in view, under the bar at the right */
function presenceAskPlace(){
  const el = document.getElementById('pz-ask'); if (!el) return;
  /* "Here now" on the Redlines head first, then the paper's line, then the contract's head (the owner's pick: under "Here now") */
  const rank = x => ({ redlines: 0, paper: 1 }[x.getAttribute('data-pz-slot')] ?? 2);
  const slot = [...document.querySelectorAll('[data-pz-slot]')].sort((a, b) => rank(a) - rank(b))
    .find(x => { const q = x.getBoundingClientRect(); return q.width > 0 && q.bottom > 0 && q.top < window.innerHeight; });
  const w = el.offsetWidth || 320, pad = 16;
  let top = 64, left = window.innerWidth - w - pad;
  if (slot){ const q = slot.getBoundingClientRect(); top = q.bottom + 8; left = Math.min(Math.max(pad, q.right - w), window.innerWidth - w - pad); }
  el.style.top = Math.round(top) + 'px'; el.style.left = Math.round(left) + 'px';
}
/* ALLOW: I follow the one who asked — my paper goes to where they read now, and the card they have open */
function presenceAllow(id){
  const to = String(id || ''); if (!to) return;
  _pzDeny.delete(to); _pzStopped.delete(to); _pzAllow.add(to);
  if (_pzFollow && _pzFollow !== to) _pzAllow.delete(String(_pzFollow));
  _pzFollow = to; _pzWent = null; _pzWentCard = null;
  const r = presenceRowOf(to);
  presenceAskClose();
  if (_pzCid){ presencePaint(_pzCid); }
  presenceFollowSay(to, true);
  if (_pzCid){ const rows = presenceHere(_pzCid); if (rows.some(x => String(x.id) === to)) presenceWalk(rows); presenceBeatNow(); }
  presenceAskSync(_pzCid ? (_pzSeen[_pzCid] || []) : []);
  return r;
}
function presenceDeny(id){
  const to = String(id || ''); if (!to) return;
  _pzAllow.delete(to); _pzDeny.add(to);
  presenceAskClose();
  if (_pzCid){ presencePaint(_pzCid); presenceBeatNow(); }
  presenceAskSync(_pzCid ? (_pzSeen[_pzCid] || []) : []);
}
/* STOP IT, from the one followed: they are no longer asked, so their screen stops */
function presenceStopFollower(id){
  const to = String(id || ''); if (!to) return;
  const r = presenceRowOf(to);
  _pzLead.delete(to); if (_pzAsk && _pzAsk.id === to) _pzAsk = null;
  presenceAskClose();
  if (_pzCid){ presencePaint(_pzCid); presenceBeatNow(); }
  presenceSayOnce('pz_you_stopped', r, 'ok');
}
/* the colleague's row on the contract in front: their name, and where they are */
function presenceRowOf(id){
  const cid = _pzCid || (window.intel && window.intel.paper ? window.intel.paper.id : '');
  return presenceHere(cid).find(r => String(r.id) === String(id || '')) || null;
}
/* WHERE A COLLEAGUE IS, IN WORDS: "clause 11" — the clause their spot names,
   read RAW off the record's clause list (the negotiation's baseline, as the
   Negotiate page's own numbering reads it; never negoClauseList, which would
   start a negotiation), by its number, else its name. '' where it cannot be
   said, and the sentence then says only that they have it open. */
function presenceClauseWord(c, spot, name){
  const id = String(spot || ''); if (!id || !c) return '';
  const base = c.negotiation && c.negotiation.baselineBody;
  let k = null;
  try { k = (base && typeof window.clauseSegmentFind === 'function') ? window.clauseSegmentFind(base, id) : null; } catch (_){ globalThis.hatiQuiet?.('presence:presenceClauseWord (1)', _); k = null; }
  if (!k && typeof document !== 'undefined'){
    /* not on the record's list (a paper drawn from its template's own marks): its heading on the paper */
    const q = (window.CSS && CSS.escape) ? CSS.escape(id) : id;
    const el = document.querySelector(`#ig-paper [data-clause="${q}"] .rl-clause-h, #ig-paper [data-pz-clause="${q}"], #rl-doc [data-clause="${q}"] .rl-clause-h`);
    const t = el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '';
    if (t){ try { k = (typeof window.clauseParseHeading === 'function') ? (window.clauseParseHeading(t) || null) : null; } catch (_){ globalThis.hatiQuiet?.('presence:presenceClauseWord (2)', _); k = null; } if (!k) k = { title: t }; }
  }
  /* NOT ON THIS PAPER BY ITS LABEL (16 Nov 2026): the heading their paper
     showed, sent with the spot, says it */
  const nm = String(name || '').trim();
  if (!k && nm){ try { k = (typeof window.clauseParseHeading === 'function') ? (window.clauseParseHeading(nm) || null) : null; } catch (_){ globalThis.hatiQuiet?.('presence:presenceClauseWord (3)', _); k = null; } if (!k) k = { title: nm }; }
  if (!k) return '';
  const num = String(k.num || '').replace(/[.)\s]+$/, '');
  if (num) return i18t('pz_clause_n', { n: num });
  const title = String(k.title || '').trim();
  return title ? i18t('pz_clause_named', { name: title }) : '';
}
function presenceFirstName(name){ return String(name || '').trim().split(/\s+/)[0] || String(name || ''); }
/* one sentence per state, the hover's and the press's */
function presenceFollowWords(r, kind, c){
  if (!c) c = (typeof window.getContract === 'function' && _pzCid) ? window.getContract(_pzCid) : null;
  const who = String((r && r.name) || ''), where = presenceClauseWord(c, r && r.spot, r && r.spotName);
  return i18t(kind + (where ? '' : '_open'), { who, first: presenceFirstName(who), where });
}
function presenceFollowSay(id, on){
  if (!id || typeof window.toast !== 'function') return;
  const r = presenceRowOf(id); if (!r) return;
  try { window.toast(on ? presenceFollowWords(r, 'pz_follow_said') : i18t('pz_follow_stopped', { who: r.name || '' }), 'ok'); } catch (_){ globalThis.hatiQuiet?.('presence:presenceFollowSay', _);}
}
/* ---- AND THE WALK ----
   Asked after every beat, and it moves the page only when the leader's spot
   has CHANGED since the last time it was followed. Without that the follower's
   page would re-centre itself every twenty-five seconds on a clause they are
   already reading, which is the page taking the reader's place rather than
   keeping up with somebody else.

   IT GOES THROUGH THE DOOR A PRESS ALREADY USES. rlJumpToClause lights the
   clause and scrolls to it; nothing here knows how to move a page of its own,
   so the follower's arrival looks exactly like their own press. */
function presenceWalk(rows){
  if (!_pzFollow) return false;
  const lead = (rows || []).find(r => r && String(r.id) === String(_pzFollow));
  /* THE LEADER LEFT THE ROOM, so there is nobody to follow. Stood down rather
     than left pointing at a name that is gone. */
  if (!lead){ _pzFollow = null; _pzWent = null; _pzWentCard = null; return false; }
  /* THE REDLINE CARD THEY OPENED (owner, 17 Nov 2026: "also on the redline cards"): the same card opens here,
     its clause brought into view — through the press's own door (rlLinkFocus), the Redlines face first */
  const card = lead.card ? String(lead.card) : '';
  if (card && card !== _pzWentCard){ _pzWentCard = card; _pzWent = lead.spot ? String(lead.spot) : _pzWent; return !!presenceCardGo(card, lead.face === 'red'); }
  if (!card) _pzWentCard = null;
  const spot = lead.spot ? String(lead.spot) : '';
  if (!spot || spot === _pzWent) return false;
  _pzWent = spot;
  return !!presenceGo(presenceLocalSpot(spot, lead.spotName));
}
/* ---- THE SAME CLAUSE ON TWO PAPERS (fix, 16 Nov 2026) ----
   A clause's label (its id) is the same on two screens only once it is saved
   on the record. Before that — a contract nobody has changed yet, or a seat
   that cannot save — each screen labels its clauses for itself, so the
   leader's label was not on the follower's paper and the page never moved.
   So the beat also says the clause's heading as the leader's paper shows it,
   and the follower finds its own clause by that: the same words, else the
   same number. READS ONLY. */
function presencePaperBox(){
  if (typeof document === 'undefined') return null;
  return document.getElementById('rl-doc') || presenceHomePaper() || document.getElementById('doc-scroll');
}
function presenceHeadOf(el){
  if (!el) return '';
  const h = el.hasAttribute && el.hasAttribute('data-pz-clause') ? el : (el.querySelector ? el.querySelector('.rl-clause-h') : null);
  return h ? String(h.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80) : '';
}
function presenceClauseEl(box, id){
  if (!box || !id || !box.querySelector) return null;
  const q = (window.CSS && CSS.escape) ? CSS.escape(id) : id;
  return box.querySelector(`[data-clause="${q}"], [data-pz-clause="${q}"]`);
}
function presenceSpotHeading(spot){ return presenceHeadOf(presenceClauseEl(presencePaperBox(), String(spot || ''))); }
const _pzNum = t => { const m = String(t || '').match(/^\s*(?:clause|section|article|§)?\s*(\d+(?:\.\d+)*)/i); return m ? m[1] : ''; };
function presenceLocalSpot(spot, name){
  const id = String(spot || ''), box = presencePaperBox();
  if (!id || !box || presenceClauseEl(box, id)) return id;
  const want = String(name || '').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!want) return id;
  const all = [...box.querySelectorAll('[data-clause], [data-pz-clause]')];
  const idOf = el => el.getAttribute('data-clause') || el.getAttribute('data-pz-clause') || '';
  const same = all.find(el => presenceHeadOf(el).toLowerCase() === want);
  if (same) return idOf(same) || id;
  const n = _pzNum(want);
  const byNum = n ? all.find(el => _pzNum(presenceHeadOf(el)) === n) : null;
  return byNum ? (idOf(byNum) || id) : id;
}
/* THE CARD'S ONE DOOR: the Redlines face on this contract (pdRedOpen, its walls first) if it is not up, then the
   card lit and its clause in view by rlLinkFocus — the very call a press on the card makes. */
let _pzCardTry = null;
function presenceCardGo(card, red){
  const cid = _pzCid; if (!cid || !card) return false;
  const c = (typeof window.getContract === 'function') ? window.getContract(cid) : null;
  const light = () => { try { return (typeof window.rlLinkFocus === 'function') ? window.rlLinkFocus(c, card, 'follow') : false; } catch (_){ globalThis.hatiQuiet?.('presence:light', _); return false; } };
  if (light()) return true;
  if (!red || typeof window.pdRedOpen !== 'function') return false;
  try { window.pdRedOpen(cid); } catch (_){ globalThis.hatiQuiet?.('presence:presenceCardGo', _); return false; }
  /* the face draws after its walls: asked a few times, bounded, for the card to be there */
  if (_pzCardTry) clearTimeout(_pzCardTry);
  let n = 0; const again = () => { _pzCardTry = null; if (_pzWentCard !== card || light() || ++n >= 8) return; _pzCardTry = setTimeout(again, 250); };
  _pzCardTry = setTimeout(again, 250);
  return true;
}
/* THE WALK'S ONE DOOR: Home's paper where it is up (igPaperGoClause — round 6
   as drawn, Follow me on Home), else the Negotiate page's own
   (rlJumpToClause). Either moves the page; neither writes. */
function presenceGo(spot){
  if (presenceHomePaper() && typeof window.igPaperGoClause === 'function'){
    try{ return window.igPaperGoClause(spot); }catch(_){ globalThis.hatiQuiet?.('presence:presenceGo (1)', _); return null; }
  }
  if (typeof window.rlJumpToClause !== 'function') return false;
  try{ return window.rlJumpToClause(spot); }catch(_){ globalThis.hatiQuiet?.('presence:presenceGo (2)', _); return false; }
}
/* THE PAPER LAID OUT AGAIN WHILE FOLLOWING (the signing copy is set into its
   pages after it is drawn, which moves every clause down the paper): the walk
   goes again to where the one followed was last seen. Nothing when not
   following. */
function presenceReWalk(){
  if (!_pzFollow || !_pzCid) return false;
  const rows = presenceHere(_pzCid);
  if (!rows.some(r => String(r.id) === _pzFollow)) return false;
  _pzWent = null;
  return presenceWalk(rows);
}
/* where the walk can work: the Negotiate page, or Home's paper — and Home's
   paper only while it carries clause marks to walk to (the redline's
   sections, or the headings igPaperClauseMarks marked on a paper drawn
   without them, the signing copy among them). A paper with none keeps the
   faces as faces: a button there would be a dead one. */
function presenceCanWalk(){
  if (typeof document === 'undefined') return false;
  if ((document.getElementById('view-redline') || document.querySelector('.redline-page')) && typeof window.rlJumpToClause === 'function') return true;
  const sc = presenceHomePaper();
  return !!sc && typeof window.igPaperGoClause === 'function' && !!(sc.querySelector && sc.querySelector('[data-clause], [data-pz-clause]'));
}

/* ---- THE ROW ----
   Initials, the desk's own shortener so one face never reads two ways in one
   header, and the whole name on the hover. A count takes over past
   PRESENCE_FACES because six initials in a header is a crowd rather than a
   fact — the same ruling the signing route's own face row keeps.

   IT DRAWS NOTHING WHEN NOBODY IS HERE. An empty slot with a caption would be
   a band about an absence, which is the thing the owner ruled out by name. */
const PRESENCE_FACES = 4;
function presenceInitials(name){
  if (window.deskInitials) { try { return deskInitials(name); } catch (_){ globalThis.hatiQuiet?.('presence:presenceInitials', _);} }
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
function presenceRowHtml(c){
  const here = presenceHere(c);
  if (!here.length) return '';
  const shown = here.slice(0, PRESENCE_FACES);
  const extra = here.length - shown.length;
  const all = here.map(r => String(r.name || '')).filter(Boolean).join(', ');
  const say = window.i18tn ? i18tn('pz_here', here.length, { n: here.length }) : (here.length + ' here');
  /* ---- EACH FACE IS THE WAY IN AND THE WAY OUT (idea 14) ----
     A button, because it does something; lit while it is the one being
     followed; and the same press stops. NO BAND was added for the state —
     the owner's standing rule, and the lit face plus its own sentence says
     everything a strip would. The title is the sentence: a face alone cannot
     say "press this to walk through the contract with them". */
  /* ---- AND THE FACE IS A BUTTON ONLY WHERE THE WALK CAN WORK ----
     The walk goes through rlJumpToClause, which needs the negotiate page's
     paper. On the Document tab there is no such page, so a face drawn as a
     button there would be a control that quietly does nothing — the dead-button
     fault this codebase names in four other places. Presence (idea 5) is drawn
     everywhere; Follow me (idea 14) is offered where it works, and the row is
     the same width either way. */
  /* …AND ON HOME'S PAPER (round 6 as drawn, 18 Oct 2026): the faces on the
     paper's line are pressable there, the walk going through Home's own
     door (presenceGo → igPaperGoClause) */
  const canWalk = presenceCanWalk();
  /* EACH PERSON KEEPS ONE TONE (round 9's gaps, third pass: "one colour per
     person"): the house's own avatar reading (regAvatarTone), so a face reads
     alike wherever a surface chooses to colour it — the Redlines head does */
  const tone = r => (typeof window.regAvatarTone === 'function') ? window.regAvatarTone(r.name || r.id || '') : 0;
  const faceHtml = r => {
    /* THEY FOLLOW ME (I allowed it): a ring, and the press asks whether to
       stop it — a button wherever the face is drawn, since stopping needs no paper */
    const me = String(r.id), followsMe = _pzLead.has(me);
    /* ASKING SOMEONE TO FOLLOW ME needs no paper here, so every face is a button (17 Nov 2026); canWalk stays the
       reading of whether THIS paper can be walked */
    void canWalk;
    const on = String(presenceFollowing() || '') === me, asking = String(presenceAsking() || '') === me;
    /* the hover names where they are (round 6 as drawn): "Lina Ek is reading
       clause 11 now. Press to ask to follow…" */
    const t = followsMe ? i18t('pz_follows_you', { who: r.name || '' })
      : asking ? i18t('pz_asking', { who: r.name || '' })
      : presenceFollowWords(r, on ? 'pz_following' : 'pz_follow', c);
    return `<button type="button" class="pz-face pz-t-${tone(r)}${on ? ' is-following' : ''}${asking ? ' is-asking' : ''}${followsMe ? ' is-follows-me' : ''}" data-pz-follow="${_pzE(r.id)}"
      aria-pressed="${on ? 'true' : asking ? 'mixed' : 'false'}" title="${_pzE(t)}">${_pzE(presenceInitials(r.name))}</button>`;
  };
  return `<span class="pz-row" data-pz-here="${here.length}" title="${_pzE(say + (all ? ' — ' + all : ''))}" aria-label="${_pzE(say)}">${
    shown.map(faceHtml).join('')}${
    extra > 0 ? `<span class="pz-more">+${extra}</span>` : ''}</span>`;
}
/* ---- THE SLOT ----
   WIRE WHERE YOU PAINT. The contract room builds its head once per render, so
   anything that changes on its own needs a slot it can repaint into — the
   rulebook's own rule, learnt on the status chip and the fact row. This fills
   `#ws-presence` wherever it exists and does nothing where it does not, so one
   function serves the room, the negotiate page and any head added later. */
function presencePaint(cid){
  if (typeof document === 'undefined') return false;
  const c = (window.getContract && cid) ? getContract(cid) : null;
  const html = c ? presenceRowHtml(c) : '';
  let any = false;
  document.querySelectorAll('[data-pz-slot]').forEach(el => { el.innerHTML = html; any = true; });
  return any;
}

/* ---- ONE DELEGATED PRESS, ARMED AT MODULE LOAD ----
   The row is painted into a slot on a head that is rebuilt every render, so a
   listener bound to the faces would be bound to faces that no longer exist by
   the second paint. Delegated on the document, which is this codebase's own
   rule for exactly that, and it resolves the LIVE element at press time. */
if (typeof document !== 'undefined') document.addEventListener('click', ev => {
  const t = ev.target;
  if (!t || !t.closest) return;
  const a = t.closest('[data-pz-allow], [data-pz-deny], [data-pz-stop], [data-pz-keep]');
  if (a){
    ev.preventDefault(); ev.stopPropagation();
    if (a.hasAttribute('data-pz-allow')) presenceAllow(a.getAttribute('data-pz-allow'));
    else if (a.hasAttribute('data-pz-deny')) presenceDeny(a.getAttribute('data-pz-deny'));
    else if (a.hasAttribute('data-pz-stop')) presenceStopFollower(a.getAttribute('data-pz-stop'));
    else { presenceAskClose(); presenceAskSync(_pzCid ? (_pzSeen[_pzCid] || []) : []); }
    return;
  }
  const f = t.closest('[data-pz-follow]');
  if (!f){
    /* a press outside closes the stop question; an ask waits for its answer */
    if (_pzAskShown && _pzAskShown.kind === 'stop' && !t.closest('#pz-ask')){ presenceAskClose(); presenceAskSync(_pzCid ? (_pzSeen[_pzCid] || []) : []); }
    return;
  }
  ev.preventDefault(); ev.stopPropagation();
  presenceFollow(f.getAttribute('data-pz-follow'));
});
/* Esc: the stop question closes; an ask is answered Not now */
if (typeof document !== 'undefined') document.addEventListener('keydown', ev => {
  if (ev.key !== 'Escape' || !_pzAskShown) return;
  ev.stopPropagation();
  if (_pzAskShown.kind === 'ask') presenceDeny(_pzAskShown.id);
  else { presenceAskClose(); presenceAskSync(_pzCid ? (_pzSeen[_pzCid] || []) : []); }
}, true);
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('resize', () => { if (_pzAskShown) presenceAskPlace(); });

/* ---- AND THE PAGE GOING AWAY (gap E) ----
   Armed once at module load. Every leave still waiting out its grace goes now,
   and so does the contract being watched — the page will not be here to send
   them later. The beat itself is left alone: a page restored from the
   back-forward cache carries on beating, and the reader asks again if they
   still want the clause. */
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('pagehide', () => {
  Object.keys(_pzLeave).forEach(k => {
    if (typeof clearTimeout === 'function') clearTimeout(_pzLeave[k]);
    delete _pzLeave[k];
    presenceLeave(k);
  });
  if (_pzCid) presenceLeave(_pzCid);
});

Object.assign(window, {
  PRESENCE_BEAT_MS, PRESENCE_GONE_MS, PRESENCE_FACES, PRESENCE_ASK_BEAT_MS, PRESENCE_LEAVE_MS,
  presenceOn, presenceHere, presenceSay, presenceStart, presenceStop, presenceWatching,
  presenceMyAsks, presenceKeepAsks, presenceLeave,
  presenceInitials, presenceRowHtml, presencePaint,
  presenceSpotNow, presenceFollow, presenceFollowing, presenceWalk,
  presenceHomePaper, presenceGo, presenceCanWalk,
  presenceRowOf, presenceClauseWord, presenceFirstName, presenceFollowWords, presenceFollowSay, presenceReWalk,
  PRESENCE_FAST_BEAT_MS, PRESENCE_TICK_MS, PRESENCE_ASK_WAIT_MS,
  presenceAsking, presenceAllowed, presenceLeading, presenceCardNow, presenceOnRedlines, presenceCardGo, presenceAnswers, presenceAllow, presenceDeny, presenceStopFollower,
  presenceAskOpen, presenceAskClose, presenceAskSync, presenceBeatBody, presenceBusyNow,
  presenceSpotHeading, presenceLocalSpot,
});
