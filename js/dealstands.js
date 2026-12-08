/* ============================================================
   WHERE THE DEAL STANDS — one reading, drawn on three surfaces
   (Young picked idea 15 on 3 Oct 2026; built 4 Oct)
   ============================================================
   *"On idea 15, show me a full page render of how the page would look like
   compared to today. Also, where will this be on the owner side?"* — and then
   "Build all your recommendations."

   THE PAGE IS THE OVERLAP, NOT THE SUM. This is the one rule the whole idea
   stands on. Every other feature in the product adds something to a screen one
   side owns; this is a single page with no owner, read by people who are
   negotiating against each other. So a fact goes on it only if it can be shown
   to EVERY party. If it cannot be shown to one of them it is not on the page
   at all — not hidden for that reader, not greyed, not there. Anything else
   would need the page to know who is reading, and the whole value is that it
   does not.

   WHAT THAT RULES OUT, BY NAME, and each of these is a wall somewhere else in
   this product that a careless line here would walk straight through:
     · the internal review — the counterparty never learns one happened;
     · who on our side was asked to do what — notes handed to a colleague, the
       desk's seats, who is holding the pen; none of it travels today;
     · any party's notes or private room — the 3 Oct wall put each note in one
       named party's room, and a shared page carrying notes would undo it;
     · PEOPLE. Not even our own negotiator's name. A change's author travels to
       the counterparty today, but a third party who only signs has never been
       told who argues on our side, and this page is read by all of them. So
       "Lately" says the SIDE and the act, never the person;
     · money that has not been put to every party;
     · anything that reads as advice — no score, no risk grade, no "unusual".
       Those are readings made for one side, and this page has no side.

   WHAT IS LEFT IS STILL THE VALUABLE PART: the journey, whose move it is and
   since when, the round, how many points are settled and which are not, and
   what happened lately. Every one of those is a fact about the DEAL rather
   than about a party.

   READING MUST NOT WRITE. negoChanges, negoAllChanges, negoRound and
   negoProgress all run negoInit, which CREATES a negotiation on a contract
   that has none — and this reading is asked for every contract that has a
   status link, including signed paper that was imported and never negotiated.
   So everything here reads c.changes and c.negotiation RAW, exactly as every
   count over the book does.

   IT SPENDS NOTHING. No model writes a word of this page. Every sentence is
   worked out, which is what lets it be served to a stranger at a public link
   without a key, a budget or a wait.

   THE SERVER HAS ITS OWN COPY (srvDealStands) because the public page is
   served outside the application. The two are pinned alike by f451, the way
   copilotNegotiation and negoCopilotRecord are pinned alike by f47: two
   surfaces may DRAW differently, the reading may never differ. */

/* The four steps every deal walks, in order. Shared, so the browser and the
   server cannot disagree about which one is lit. */
const DEAL_STEPS = ['shared', 'negotiating', 'agreed', 'signed'];
/* How many of the latest events the page carries. A cap is a fact: the page
   says it is showing the latest few, it does not pretend they are all. */
const DEAL_LATELY_MAX = 5;
/* And how many open points it names before it stops naming them. */
const DEAL_POINTS_MAX = 8;

/* ---- THE RAW READS ----
   Each one answers from the record as stored and starts nothing. */
function dsChanges(c){ return Array.isArray(c && c.changes) ? c.changes.filter(Boolean) : []; }
/* ---- ONLY WHAT HAS GONE TO THEM (Deep Check R3-1, 29 Nov 2026) ----
   The page is the overlap, so an ask of OURS that has not been handed to them — a draft, one our reviewer holds,
   a colleague's suggestion the lead has not adopted — is not on it: none of those has left (they are all asks
   created after the last hand-over, or kept back by it — the server's rvUnsentOurs arithmetic, word for word).
   And an ask of theirs we parked under such a counter reads as it stood before (its bundle's `was`), as the
   link copy reads it (srvLinkStrip). A view of the record, never written back. Both hosts read it. */
function dsUnsentOursIds(c){
  const n = c && c.negotiation;
  const at = (n && n.turnAt) || null;
  /* kept back by a send (keptIds) or by a single card's send (holdIds, negoHeldBackIds) — neither left */
  const kept = new Set(((n && Array.isArray(n.keptIds)) ? n.keptIds : []).concat((n && Array.isArray(n.holdIds)) ? n.holdIds : []).map(String));
  return new Set(dsChanges(c).filter(x => x.status === 'pending' && x.authorSide !== 'counterparty'
    && (!at || kept.has(String(x.id)) || String(x.createdAt || '') > String(at))).map(x => String(x.id)));
}
/* AN ASK THEY HOLD, REVISED SINCE AND NOT SENT AGAIN, is still on their table as it went: the latest revision filed at or
   before the hand-over (a revision keeps its own createdAt), never the unsent wording. Null where none went. */
function dsSentVersionOf(c, x){
  const n = c && c.negotiation, at = (n && n.turnAt) || null;
  if (!at || !Array.isArray(x && x.revisions)) return null;
  const went = x.revisions.filter(r => r && String(r.createdAt || '') <= String(at)).pop();
  if (!went) return null;
  return { ...x, oldText: went.oldText, newText: went.newText, ops: went.ops, bodyHtml: went.bodyHtml, summary: went.summary,
    changeType: went.changeType || x.changeType, createdAt: went.createdAt };
}
function dsShownOf(c){
  if (!c || c._dsShown) return c;
  /* THEIR PAGE READS THE COPY THEY WERE SENT, which already holds only what went (srvLinkStrip) — and its turnAt can be
     the hand-over before this one, so the arithmetic would hide what they hold. Their seat reads its copy as it is. */
  if (typeof window !== 'undefined' && window.PORTAL_MODE) return c;
  const out = dsUnsentOursIds(c);
  if (!out.size) return c;
  const all = dsChanges(c);
  const changes = all.map(x => out.has(String(x.id)) ? dsSentVersionOf(c, x) : x).filter(Boolean).map(x => {
    if (x.status !== 'countered' || !x.counteredBy || !out.has(String(x.counteredBy))) return x;
    const k = all.find(y => String(y.id) === String(x.counteredBy));
    const b = k && Array.isArray(k.bundle) ? k.bundle.find(e => e && String(e.id) === String(x.id)) : null;
    return { ...x, status: (b && b.was && b.was !== 'countered') ? b.was : 'pending', counteredBy: null };
  });
  return Object.defineProperty({ ...c, changes }, '_dsShown', { value: true });
}
function dsRounds(c){ const n = c && c.negotiation; return Array.isArray(n && n.rounds) ? n.rounds : []; }
function dsRound(c){ const n = c && c.negotiation; return Math.max(1, Number((n && n.round) || dsRounds(c).length + 1) || 1); }
function dsSignatures(c){ return Array.isArray(c && c.signatures) ? c.signatures.filter(Boolean) : []; }
/* HAS IT BEEN SIGNED — negoExecuted's own three stores, asked through window
   because that reading lives in js/negotiation.js and this file is loaded
   before it on one of the stages. The fallback is the same arithmetic rather
   than a guess, so a stage without the module reads the record, never a
   nearby approximation. */
function dsExecuted(c){
  if (typeof window !== 'undefined' && window.negoExecuted) { try { return !!negoExecuted(c); } catch (_){ globalThis.hatiQuiet?.('dealstands:dsExecuted', _);} }
  return !!(c && (c.status === 'Signed' || c.hash || (c.execution && c.execution.at)));
}
/* A change still on the table. Superseded and parked asks are answered
   THROUGH the proposal that replaced them — counting them again would say
   two points are open where a reader can see one. */
function dsLive(c){ return dsChanges(c).filter(x => x.status !== 'superseded' && x.status !== 'countered' && !x.withdrawn); }
function dsOpen(c){ return dsLive(c).filter(x => x.status === 'pending'); }

/* ---- WHOSE MOVE, SAID AS A PARTY RATHER THAN AS A SEAT ----
   negWhoseMove answers 'you' or 'them', which are words only a seat can read.
   This page has no seat, so the answer is a NAME — and the name comes from
   the parties list, which is the same list the page's own header prints. */
function dsPartyNames(c, seat){
  let ps = [];
  try { ps = (typeof window !== 'undefined' && window.contractParties) ? contractParties(c) : []; } catch (_){ globalThis.hatiQuiet?.('dealstands:dsPartyNames', _); ps = []; }
  if (!ps.length) ps = [{ name: (c && c.party) || '', side: 'ours', involvement: 'negotiate' },
    { name: (c && c.counterparty) || '', side: 'theirs', involvement: 'negotiate' }];
  /* `seat` (their page only, owner's D2 8 Oct 2026): the outside party this
     link belongs to, so a multi-party sheet names the READER as "them". */
  const seatId = seat ? String(seat) : '';
  return ps.filter(p => p && p.name).map(p => ({
    name: String(p.name), ours: p.side === 'ours',
    ...(seatId && p.id != null && String(p.id) === seatId && p.side !== 'ours' ? { seat: true } : {}),
    negotiates: p.side === 'ours' || p.involvement === 'negotiate' || p.involvement === 'both',
    /* A NEGOTIATING PARTY SIGNS TOO (js/parties.js: "both involvements sign;
       only none does not") — the sheet said "Juno · negotiates" and the line
       under it asked Juno to say it was ready to sign (8 Oct 2026). */
    signs: p.side === 'ours' || p.involvement !== 'none' }));
}
/* The day the last thing happened on a side, so "since Tuesday" is a fact
   rather than a feeling. Null where nothing has happened yet, and an absence
   is STATED rather than guessed at. */
function dsSinceDays(c, side){
  const at = dsChanges(c).filter(x => x.authorSide === side)
    .map(x => x.createdAt || x.at || '').filter(Boolean).sort().slice(-1)[0];
  if (!at) return null;
  const t = Date.parse(at);
  if (!isFinite(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / 864e5));
}

/* THE OTHER SIDE OF A CHANGE: the reader's own party on their seat, else the
   first outside party — what every two-party contract has always read. */
function dsThem(parties){ return parties.find(p => p.seat) || parties.find(p => !p.ours) || null; }
/* ---- THE ONE READING ---- */
function dealStands(c, o){
  if (!c) return null;
  /* the page EVERY party reads asks o.shared: only what has gone to them (dsShownOf). Our own working screens — the
     Dossier's deal row, the Board's counts — read our drafts too: an open draft of ours is still our move. */
  if (o && o.shared) c = dsShownOf(c);
  const parties = dsPartyNames(c, o && o.seat);
  const us = parties.find(p => p.ours) || null;
  const them = dsThem(parties);
  const live = dsLive(c), open = dsOpen(c);
  const settled = live.length - open.length;
  const executed = dsExecuted(c);
  const started = dsSignatures(c).length > 0;
  /* AGREED means every point on the table has an answer AND something was
     actually negotiated — the same read negoReadyToSign makes, written here
     off the raw changes so it starts nothing. */
  const agreed = executed || started || (live.length > 0 && open.length === 0);

  /* WHOSE MOVE. An open ask belongs to the side that did NOT write it, which
     is the only form of the question that means the same thing to everybody
     reading. With nothing open the deal is with nobody, and that is said. */
  let move = null;
  if (executed) move = null;
  else if (open.length){
    const theirs = open.filter(x => x.authorSide === 'owner').length;   /* we asked; they answer */
    const ours = open.length - theirs;
    const side = theirs >= ours ? 'theirs' : 'ours';
    const who = side === 'theirs' ? them : us;
    move = { party: (who && who.name) || '', n: open.length,
      days: dsSinceDays(c, side === 'theirs' ? 'owner' : 'counterparty') };
  }

  const steps = DEAL_STEPS.map(k => ({
    key: k,
    done: k === 'shared' ? true : k === 'negotiating' ? agreed : k === 'agreed' ? agreed : executed,
  }));
  const nowAt = steps.findIndex(s => !s.done);
  if (nowAt >= 0) steps[nowAt].now = true;

  return {
    ref: (typeof window !== 'undefined' && window.contractRef) ? contractRef(c) : (c.contractNo || c.id),
    name: String(c.name || ''),
    parties, steps, move, agreed, executed,
    round: dsRound(c),
    total: live.length, settled, open: open.length,
    points: dsPoints(c, open, parties),
    settledPoints: dsSettled(c, parties),
    waiting: dsWaiting(open, parties),
    lately: dsLately(c, parties),
    updatedAt: dsUpdatedAt(c),
  };
}

/* ---- THE OPEN POINTS, named by their clause and by who holds them ----
   The clause's NAME, never the change's id: CHG-4 means nothing to anybody
   who is not inside the negotiation, and a reference the reader cannot look
   up is furniture. */
function dsPoints(c, open, parties){
  const us = parties.find(p => p.ours), them = dsThem(parties);
  const seen = new Set();
  const out = [];
  for (const ch of open){
    const key = String(ch.clauseId || ch.id || '');
    if (seen.has(key)) continue;
    seen.add(key);
    let clause = dsClauseOf(ch);
    try { if (clause && typeof window !== 'undefined' && window.negoClauseName) clause = negoClauseName(clause) || clause; } catch (_){ globalThis.hatiQuiet?.('dealstands:dsPoints', _);}
    const holder = ch.authorSide === 'owner' ? them : us;
    const author = ch.authorSide === 'owner' ? us : them;
    /* WHO PROPOSED IT AND WHAT IT PROPOSES (SAP batch 3): the party, never a
       person, and the change's own one-line summary — the line both sides
       already read on its card. */
    out.push({ clause, with: (holder && holder.name) || '', by: (author && author.name) || '',
      what: dsWhat(ch), kind: ch.changeType || ch.kind || '' });
    if (out.length >= DEAL_POINTS_MAX) break;
  }
  return out;
}

/* ---- WHAT WAITS ON EACH PARTY (the shared sheet, Young 4 Oct 2026) ----
   One figure per party that negotiates: the open points it holds, counted by
   CLAUSE as the list names them, never capped. It replaces "Whose move — X
   for 0 days", which named one side and said a number nobody could act on. */
function dsWaiting(open, parties){
  const us = parties.find(p => p.ours), them = dsThem(parties);
  const byName = new Map(parties.filter(p => p.negotiates).map(p => [p.name, 0]));
  const seen = new Set();
  for (const ch of open){
    const key = String(ch.clauseId || ch.id || '');
    if (seen.has(key)) continue;
    seen.add(key);
    const holder = ch.authorSide === 'owner' ? them : us;
    if (holder && holder.name) byName.set(holder.name, (byName.get(holder.name) || 0) + 1);
  }
  return parties.filter(p => byName.has(p.name)).map(p => ({ party: p.name, ours: p.ours, n: byName.get(p.name) || 0 }));
}
/* A CLAUSE IS NAMED BY ITS LABEL, never by an inside id. Where the change
   carries no label the reading says nothing ('') and the drawing writes "a
   clause" — an id like cl_7f or CHG-4 means nothing outside the negotiation. */
const DS_INSIDE_ID = /^(?:CHG-\d|cl[_-]|c[_-]\w|chg[_-])/i;
function dsClauseOf(ch){
  const raw = String((ch && (ch.clauseLabel || ch.clauseId)) || '');
  return (!ch || !ch.clauseLabel) && DS_INSIDE_ID.test(raw) ? '' : raw;
}
/* ---- AND WHAT IS AGREED, named the same way ----
   A count alone ("8 points are settled") tells a reader the deal is moving
   and nothing about what it now says. The clause NAMES are what a finance
   director opening this link actually wants, and they are already public to
   every party: a settled point IS the paper. Capped like the open list, and
   the cap is stated rather than trimmed in silence. */
/* A change's one-line summary, as its card says it; never its wording whole. */
function dsWhat(ch){
  const t = String((ch && ch.summary) || '').replace(/\s+/g, ' ').trim();
  return t.length > 140 ? t.slice(0, 139) + '\u2026' : t;
}
function dsSettled(c, parties){
  const seen = new Set(), out = [];
  for (const ch of dsLive(c)){
    if (ch.status === 'pending') continue;
    const key = String(ch.clauseId || ch.id || '');
    if (seen.has(key)) continue;
    seen.add(key);
    let clause = dsClauseOf(ch);
    try { if (clause && typeof window !== 'undefined' && window.negoClauseName) clause = negoClauseName(clause) || clause; } catch (_){ globalThis.hatiQuiet?.('dealstands:dsSettled', _);}
    out.push({ clause, settled: ch.status === 'accepted', what: ch.status === 'accepted' ? dsWhat(ch) : '', at: ch.resolvedAt || '' });
    if (out.length >= DEAL_POINTS_MAX) break;
  }
  return out;
}

/* ---- LATELY, SAID WITHOUT NAMING A PERSON ----
   negoTimeline prints "Elin Carlsson accepted #CHG-3", which is right on a
   page one side owns. Here the actor is the PARTY. A third party that only
   signs has never been told who argues on our side, and this page is read by
   all of them at one address. */
function dsLately(c, parties){
  const us = parties.find(p => p.ours), them = dsThem(parties);
  const nameOf = side => ((side === 'owner' ? us : them) || {}).name || '';
  const ev = [];
  for (const ch of dsChanges(c)){
    if (ch.status === 'superseded') continue;
    let clause = dsClauseOf(ch);
    try { if (clause && typeof window !== 'undefined' && window.negoClauseName) clause = negoClauseName(clause) || clause; } catch (_){ globalThis.hatiQuiet?.('dealstands:dsLately', _);}
    const at = ch.createdAt || ch.at || '';
    const round = Number(ch.roundN) || 0;
    if (at) ev.push({ at, kind: 'asked', party: nameOf(ch.authorSide), clause, round });
    if ((ch.status === 'accepted' || ch.status === 'rejected') && (ch.resolvedAt || at))
      ev.push({ at: ch.resolvedAt || at, kind: ch.status === 'accepted' ? 'settled' : 'declined',
        party: nameOf(ch.authorSide === 'owner' ? 'counterparty' : 'owner'), clause, round });
  }
  for (const r of dsRounds(c)) if (r && r.at) ev.push({ at: r.at, kind: 'round', party: '', round: r.n });
  for (const s of dsSignatures(c)) if (s && s.at) ev.push({ at: s.at, kind: 'signed', party: s.party || s.name || '' });
  return ev.filter(x => x.at).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, DEAL_LATELY_MAX);
}

/* When the page last had anything to say. Not "now": a page that says it was
   refreshed a second ago when nothing has moved for a week is telling the
   reader something untrue about the deal. */
function dsUpdatedAt(c){
  const days = dsLately(c, dsPartyNames(c));
  return (days[0] && days[0].at) || c.updatedAt || c.lastAction || null;
}

/* ============================================================
   THE PAGE AS DRAWN (the new look, owner 31 Oct 2026: "Both pages as drawn")
   ============================================================
   The review room's "Where the deal stands": the six stages, each open point with each side's position and whose
   move it is, and what is agreed. ONE READING for BOTH hosts — this file is also required by the server, so the
   owner's tab and the status link read the same words off the same STORED record. Still the overlap: party names,
   never a person, no review, no notes, no advice. Pure: it reads its argument, writes nothing. */
const DP_STAGES = ['arrive', 'fill', 'read', 'nego', 'sign', 'live'];   // fill, then Jambo reads, then negotiate (owner, 2 Dec 2026)
const DP_SIDE_MAX = 64;
function dpText(c){
  const n = c && c.negotiation;
  return String((n && n.baselineBody) || (c && (c.redlineText || c.text)) || '');
}
/* a blank still on the paper: a bracketed placeholder ("[DATE]") or a line to write on */
/* RULE 16 (the loop check): the page is read on the server too, so the markup is taken out by walking the text ONCE (what
   `<[^>]+>` did, without starting again at every "<": a body of 60,000 "<" held the server for seconds), and a closing run
   of full stops and commas is trimmed by hand (`[.,;:]+$` was tried from each of its own characters). Same answers. */
function dsCutTags(s, rep){
  s = String(s == null ? '' : s); let out = '', i = 0;
  for (;;) {
    const a = s.indexOf('<', i); if (a < 0) break;
    const b = s.indexOf('>', a + 1); if (b < 0) break;
    if (b === a + 1) { out += s.slice(i, a + 1); i = a + 1; continue; }
    out += s.slice(i, a) + rep; i = b + 1;
  }
  return out + s.slice(i);
}
function dsTrimPunct(s){ s = String(s); let e = s.length; while (e > 0 && '.,;:'.indexOf(s.charAt(e - 1)) >= 0) e--; return s.slice(0, e); }
function dpBlankLeft(c){ return /\[[A-Z][A-Z0-9 _-]{1,30}\]|_{4,}/.test(dsCutTags(dpText(c), ' ')); }
/* the six stages, off the record: arrived (when), read (a brief read or a triage kept), filled (no blank left),
   negotiating (the round and whose move), signing, live */
function dpStages(c, D){
  const arrived = String((c && c.upload && c.upload.uploadedAt) || (c && (c.createdAt || c.created)) || '');
  const read = !!(c && ((c.briefRead && typeof c.briefRead === 'object' && Object.keys(c.briefRead).length) || c.triage));
  const fill = !dpBlankLeft(c);
  /* ONE ORDER, NEVER BACK (fix brief, 2 Dec 2026, #9): Negotiate stands until the wording is agreed, Fill comes after it
     and is ticked only once nothing is left to fill, Sign after both — the Dossier's own reading (dossierNowStage) */
  const agreed = !!(D && D.agreed), executed = !!(D && D.executed);
  /* a new agreement not read yet stands at Read, nothing after it lit (owner, 1 Dec 2026; js/triage.js's one reading, in
     the browser — the server's page has no such reading and draws as before) */
  const owed = typeof contractReadOwed === 'function' && !!contractReadOwed(c);
  /* FILL, THEN READ, THEN NEGOTIATE (owner, 2 Dec 2026; reverses 26 Nov's order): the details first, Jambo reads the
     complete paper, then the negotiation; a negotiation already begun stands as begun whatever is left */
  const started = !!(D && (agreed || (D.round || 1) > 1 || (Array.isArray(D.points) && D.points.length)));
  const fillNow = !executed && !fill && !started;
  return [
    { k: 'arrive', state: 'done', at: arrived },
    /* a space still empty once negotiating is not ticked: it waits (grey), filled after the round, before signing */
    { k: 'fill', state: executed || fill ? 'done' : started ? 'later' : 'now' },
    { k: 'read', state: fillNow ? 'later' : owed && !started ? 'now' : (read || started) ? 'done' : 'later' },
    { k: 'nego', state: agreed ? 'done' : fillNow || (owed && !started) ? 'later' : 'now', round: D ? D.round : 1, move: dpShort(D && D.move && D.move.party) },
    { k: 'sign', state: executed ? 'done' : agreed ? 'now' : 'later' },
    { k: 'live', state: D && D.executed ? 'now' : 'later' }
  ];
}
/* a change's two positions in a few words: what it takes out and what it puts in, a lone figure carrying the word
   after it ("30 days" / "60 days"), each cut to DP_SIDE_MAX with … and how much more there is */
function dpSidesOf(ch){
  const ops = (ch && Array.isArray(ch.ops) && ch.ops.length) ? ch.ops : [{ op: 'del', text: (ch && ch.oldText) || '' }, { op: 'ins', text: (ch && ch.newText) || '' }];
  const words = t => String(t || '').replace(/\s+/g, ' ').trim();
  const pick = kind => {
    const out = [];
    ops.forEach((o, i) => {
      if (!o || o.op !== kind) return;
      let t = words(o.text); if (!t) return;
      if (/^\S+$/.test(t)){
        const nx = ops.slice(i + 1).find(x => x && x.op !== 'ins' && x.op !== 'del');
        const w = nx ? words(nx.text).split(' ')[0] : '';
        if (w && /^[A-Za-zÅÄÖåäö]/.test(w)) t += ' ' + dsTrimPunct(w);
      }
      out.push(dsTrimPunct(t));
    });
    const all = out.join(', ');
    if (all.length <= DP_SIDE_MAX) return { words: all, more: 0 };
    const cut = all.slice(0, DP_SIDE_MAX).replace(/\s+\S*$/, '');
    return { words: cut + '…', more: Math.max(1, Math.round((all.length - cut.length) / 60)) };
  };
  return { removed: pick('del'), added: pick('ins') };
}
/* "Clause 5 · Payment" or "5. Payment" → "§ 5 Payment", as the drawing names a point */
function dpSec(t){ const m = String(t || '').match(/^(?:clause\s+)?(\d+(?:\.\d+)*)\.?\s*(?:·\s*)?(.*)$/i); return m ? ('§ ' + m[1] + (m[2] ? ' ' + m[2] : '')) : String(t || ''); }
/* a party by its first word, as the drawing heads its column ("Highland") */
function dpShort(n){ return String(n || '').trim().split(/\s+/)[0] || ''; }
/* the drawn table's rows and the agreed line, both hosts */
function dpPage(c, D, o){
  if (o && o.shared) c = dsShownOf(c);
  const parties = (D && D.parties) || [];
  const us = parties.find(p => p.ours) || null, them = dsThem(parties);
  const rows = [];
  const seen = new Set();
  for (const ch of dsOpen(c)){
    const key = String(ch.clauseId || ch.id || '');
    if (seen.has(key)) continue; seen.add(key);
    const S = dpSidesOf(ch);
    const theirs = ch.authorSide !== 'owner';
    const holder = theirs ? us : them;
    rows.push({ clause: dpSec(dsClauseOf(ch)), ours: theirs ? S.removed : S.added, theirs: theirs ? S.added : S.removed, move: dpShort(holder && holder.name) });
    if (rows.length >= DEAL_POINTS_MAX) break;
  }
  /* AGREED: every numbered clause of the paper no live change touches, and every point settled by acceptance */
  /* a clause is known by its number on both sides ("5. Payment" on the paper, "Clause 5 · Payment" on a change) */
  const numOf = t => { const m = String(t || '').match(/(\d+(?:\.\d+)*)/); return m ? m[1] : ''; };
  const touched = new Set(dsLive(c).filter(x => x.status !== 'accepted').map(x => numOf(x.clauseLabel)).filter(Boolean));
  const heads = [];
  const _hs = dpText(c), _ho = /<h[1-4]/gi, _hc = /<\/h[1-4]>/gi; let _hm;
  while ((_hm = _ho.exec(_hs)) !== null) {
    const g = _hs.indexOf('>', _hm.index + 3); if (g < 0) break;
    _hc.lastIndex = g + 1; const cm = _hc.exec(_hs); if (!cm) break;
    const inner = _hs.slice(g + 1, cm.index); _ho.lastIndex = cm.index + cm[0].length;
    /* the heading's TEXT, its entities read back ("Supply &amp; Specification" is "Supply & Specification"; it is escaped once, where drawn) */
    const t = dsCutTags(inner, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    if (/^\d/.test(t) && !touched.has(numOf(t))) heads.push(t);
  }
  const sentAt = ((c && c.negotiation && Array.isArray(c.negotiation.rounds)) ? c.negotiation.rounds : []).map(r => r && (r.sentAt || r.closedAt)).filter(Boolean).sort()[0] || '';
  return { us: dpShort(us && us.name), them: dpShort(them && them.name), usFull: (us && us.name) || '', themFull: (them && them.name) || '', rows, agreed: heads.map(dpSec), sentAt, stages: dpStages(c, D) };
}
const DEAL_PAGE_API = { dsShownOf, DP_STAGES, dpStages, dpSidesOf, dpPage, dpBlankLeft, dpSec, dpShort, dealStands };
if (typeof module !== 'undefined' && module.exports) Object.assign(module.exports, DEAL_PAGE_API);

if (typeof window !== 'undefined') Object.assign(window, {
  dealStands, DEAL_STEPS, DP_STAGES, dpStages, dpSidesOf, dpPage, dpBlankLeft, DEAL_LATELY_MAX, DEAL_POINTS_MAX,
  dsShownOf, dsChanges, dsRounds, dsRound, dsLive, dsOpen, dsPartyNames, dsPoints, dsSettled, dsLately, dsUpdatedAt, dsSinceDays,
  dsWaiting, dsClauseOf, DS_INSIDE_ID, dsThem,
});

/* ============================================================
   AND THE DRAWING — the in-app one, for the two surfaces inside HaTi
   ============================================================
   The owner's Where we are tab and the counterparty's page draw THIS. The
   public link is served by the server, outside the application's stylesheet,
   so it builds its own standalone copy in literal values — the rule every
   standalone document in this product follows (healthreport.js, weekly.js, the
   exports, the emails). Two surfaces may DRAW differently; what f451 pins is
   that the two READINGS cannot differ.

   NOTHING HERE IS A SECOND READING. Every number and every name comes from
   dealStands above, which is itself built out of the record's raw fields. */
function dsEsc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x])); }
function dsT(k, v){ try { return (typeof i18t === 'function') ? i18t(k, v) : k; } catch (_){ globalThis.hatiQuiet?.('dealstands:dsT', _); return k; } }
function dsTn(k, n, v){ try { return (typeof i18tn === 'function') ? i18tn(k, n, v) : k; } catch (_){ globalThis.hatiQuiet?.('dealstands:dsTn', _); return k; } }
function dsDay(iso){
  if (!iso) return '';
  try { if (typeof portalDayWords === 'function') return portalDayWords(iso); } catch (_){ globalThis.hatiQuiet?.('dealstands:dsDay (1)', _);}
  const t = Date.parse(iso);
  if (!isFinite(t)) return String(iso).slice(0, 10);
  try { return new Date(t).toLocaleDateString((typeof langLocale === 'function') ? langLocale() : 'en-GB',
    { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_){ globalThis.hatiQuiet?.('dealstands:dsDay (2)', _); return String(iso).slice(0, 10); }
}
/* ONE SENTENCE PER EVENT, and the actor is always a PARTY. */
function dsClauseWord(x){ return (x && x.clause) || dsT('ds_a_clause'); }
function dsEventText(e){
  if (e.kind === 'round') return dsT('ds_ev_round', { n: e.round });
  if (e.kind === 'signed') return dsT('ds_ev_signed', { who: e.party || '' });
  if (e.kind === 'settled') return dsT('ds_ev_settled', { clause: dsClauseWord(e) });
  if (e.kind === 'declined') return dsT('ds_ev_declined', { clause: dsClauseWord(e) });
  return dsT('ds_ev_asked', { who: e.party || '', clause: dsClauseWord(e) });
}
function dsRoleWord(p){
  const bits = [];
  if (p.negotiates) bits.push(dsT('ds_role_negotiates'));
  if (p.signs) bits.push(dsT('ds_role_signs'));
  return bits.join(' · ');
}
/* The one builder both in-app surfaces call.
   THE SHARED SHEET (Young picked it by name, 4 Oct 2026; "go with your
   recommendation" put the same sheet on all three places): ONE title, the
   parties, one line that belongs to the reader, ONE row of facts, ONE
   progress line, Agreed beside Still open, and a short line at the foot.
   What went: the eyebrow over a second title, the contract's name said again
   under the room's own, "Whose move — X for 0 days", and the disclaimer.
     opts.head  — the owner's own line about the link (ours only);
     opts.mine  — the reader's own line ("For you: answer 12. Governing Law");
     opts.you   — the reader's party, so its figure says "you" (a seat word,
                  and only where the surface knows who is reading);
     opts.stepSub — a step's own word the surface knows better (signing under
                  way on their link);
     opts.lately — false where Lately lives on another tab. */
function standsHtml(c, opts = {}){
  const D = (opts.data) || dealStands(c, { shared: true });
  if (!D) return '';
  const wantJourney = opts.journey !== false, wantLately = opts.lately !== false;
  const sub = opts.stepSub || {};
  const steps = D.steps.map(s => `<li class="ds-st${s.done ? ' is-done' : ''}${s.now ? ' is-now' : ''}"${s.now ? ' aria-current="step"' : ''}>
    <span class="ds-dot" aria-hidden="true"></span><b>${dsEsc(dsT('ds_step_' + s.key))}</b>
    <span>${dsEsc(sub[s.key] || (s.now && s.key === 'negotiating'
      ? dsT('ds_step_open_short', { n: D.round, k: D.open })
      : s.done ? '' : dsT('ds_step_not_yet')))}</span></li>`).join('');
  /* ONE ROW OF FACTS: the round, how much is settled, and what waits on each
     party that negotiates. The reader's own figure is amber when it is not 0. */
  const facts = [[dsT('ds_round'), String(D.round), ''], [dsT('ds_settled_fact'), dsT('ds_k_of_n', { k: D.settled, n: D.total }), '']];
  if (!D.executed) (D.waiting || []).forEach(w => {
    const mine = !!opts.you && w.party === opts.you;
    /* AMBER IS THE READER'S OWN FIGURE: their party on their link, our party on
       our tab (the drawing's amber 3 under our own name). */
    const own = opts.you ? mine : !!w.ours;
    facts.push([mine ? dsT('ds_waiting_you') : dsT('ds_waiting_on', { who: w.party }), String(w.n), own && w.n ? 'ds-warn' : '']);
  });
  const av = name => (typeof window !== 'undefined' && typeof window.regAvatarHtml === 'function') ? window.regAvatarHtml(name) : '';
  /* ---- THE DRAWING'S SHEET (SAP benchmark, batch 3, owner 9 Oct 2026:
     "Build exactly the drawings of SAP way"; "same look for them") ----
     A top card (the title, "Seen by every party", when it last moved, the
     reader's own acts; the figures with the parties beside them; the four
     steps), then Still open as a TABLE — clause, what is proposed, proposed by
     — and Settled and Lately as two cards beside it. Still the overlap only:
     party names, never a person's. */
  const agreedList = (D.settledPoints && D.settledPoints.length)
    /* A REFUSED POINT IS SETTLED, NOT AGREED (8 Oct 2026): the list is headed
       "Settled" and each row carries its own mark — a tick where the change
       was taken, a cross and "not taken" where it was refused. */
    ? D.settledPoints.map(p => `<div class="ds-li${p.settled ? '' : ' is-refused'}"><span class="ds-tick" aria-hidden="true">${p.settled ? '✓' : '✕'}</span><span class="ds-li-b"><b>${dsEsc(dsClauseWord(p))}</b>${
        p.settled ? (p.what ? `<i>${dsEsc(p.what)}</i>` : '') : `<i>${dsEsc(dsT('ds_not_taken'))}</i>`}</span>${p.at ? `<span class="ds-li-at">${dsEsc(dsDay(p.at))}</span>` : ''}</div>`).join('')
      + (D.settled > D.settledPoints.length
        ? `<div class="ds-li ds-quiet">${dsEsc(dsTn('ds_and_more', D.settled - D.settledPoints.length, { n: D.settled - D.settledPoints.length }))}</div>` : '')
    : `<div class="ds-li ds-quiet">${dsEsc(dsT('ds_settled_none'))}</div>`;
  const points = D.points.length
    ? `<table class="ds-pt-table"><thead><tr><th>${dsEsc(dsT('ds_col_clause'))}</th><th>${dsEsc(dsT('ds_col_what'))}</th><th>${dsEsc(dsT('ds_col_by'))}</th></tr></thead><tbody>${
        D.points.map(p => { const mine = !!opts.you && p.with === opts.you;
          /* THEIR SEAT STILL SAYS WHICH POINT WAITS ON THEM (4 Oct 2026, the
             multi-party page): "with you" under the clause, on their link only. */
          return `<tr class="ds-pt${mine ? ' is-mine' : ''}"><td class="ds-pt-cl">${dsEsc(dsClauseWord(p))}${mine ? `<i class="ds-pt-you">${dsEsc(dsT('ds_with_you'))}</i>` : ''}</td><td>${p.what ? dsEsc(p.what) : '<span class="ds-quiet">—</span>'}</td><td>${
            p.by ? `<span class="ds-by">${av(p.by)}<span>${dsEsc(p.by)}</span></span>` : ''}</td></tr>`; }).join('')}</tbody></table>`
      + (D.open > D.points.length ? `<div class="ds-li ds-quiet">${dsEsc(dsTn('ds_and_more', D.open - D.points.length, { n: D.open - D.points.length }))}</div>` : '')
    : `<div class="ds-li ds-quiet">${dsEsc(dsT('ds_none_open'))}</div>`;
  const lately = D.lately.length
    ? D.lately.map(e => `<div class="ds-late"><span>${dsEsc(dsDay(e.at))}</span><div>${dsEsc(dsEventText(e))}</div>${e.round ? `<i class="ds-r">R${dsEsc(e.round)}</i>` : ''}</div>`).join('')
    : `<div class="ds-quiet ds-late-none">${dsEsc(dsT('ds_nothing_yet'))}</div>`;
  const waitOn = (!D.executed && D.move && D.move.party)
    ? `<span class="ds-ch-r">${dsEsc(opts.you && D.move.party === opts.you ? dsT('ds_waiting_you_l') : dsT('ds_waiting_on_l', { who: D.move.party }))}</span>` : '';
  return `<section class="ds-sheet">
    <div class="ds-card ds-top">
      <div class="ds-hrow">
        <h2 class="ds-h1">${dsEsc(dsT('ds_eyebrow'))}</h2>
        <span class="ds-tag">${dsEsc(dsT('ds_seen_by_all'))}</span>
        ${D.updatedAt ? `<span class="ds-moved">· ${dsEsc(dsT('ds_last_moved', { when: dsDay(D.updatedAt) }))}</span>` : ''}
        <span class="ds-hsp"></span>
        ${opts.acts || ''}
      </div>
      ${opts.head || ''}
      ${opts.mine || ''}
      <div class="ds-figrow">
        <div class="ds-facts">${facts.map(([k, v, cls]) => `<div><span>${dsEsc(k)}</span><b${cls ? ` class="${cls}"` : ''}>${dsEsc(v)}</b></div>`).join('')}</div>
        <div class="ds-parties">${D.parties.map(p => `<span class="ds-pch${p.ours ? ' is-ours' : ''}">${av(p.name)}<b>${dsEsc(p.name)}</b>${
          dsRoleWord(p) ? `<span>${dsEsc(dsRoleWord(p))}</span>` : ''}</span>`).join('')}</div>
      </div>
      ${wantJourney ? `<ol class="ds-j">${steps}</ol>` : ''}
    </div>
    <div class="ds-cols${wantLately ? '' : ' no-late'}">
      <div class="ds-card ds-open"><div class="ds-ch"><span class="ds-h">${dsEsc(dsT('ds_still_open_c', { n: D.open }))}</span>${waitOn}</div>${points}</div>
      <div class="ds-side">
        <div class="ds-card"><div class="ds-ch"><span class="ds-h">${dsEsc(dsT('ds_settled_c', { n: D.settled }))}</span></div><div class="ds-list">${agreedList}</div></div>
        ${wantLately ? `<div class="ds-card"><div class="ds-ch"><span class="ds-h">${dsEsc(dsT('ds_lately'))}</span></div><div class="ds-list">${lately}</div></div>` : ''}
      </div>
    </div>
  </section>`;
}
/* THE PAGE AS DRAWN, for the owner's tab (the new look): ‹ Paper is the page's own way back; the title and its line;
   the six stages; Still open with each side's position and whose move; Agreed; the foot. Built from dpPage only. */
function standsDrawnHtml(c, opts = {}){
  const D = dealStands(c, { shared: true }); if (!D) return '';
  const P = dpPage(c, D, { shared: true });
  const day = iso => dsDay(iso);
  const stg = P.stages.map(st => {
    const sub = st.k === 'arrive' ? day(st.at) : st.k === 'nego' && st.state === 'now' ? [dsT('ds2_round', { n: st.round }), st.move ? dsT('ds2_move_of', { who: st.move }) : ''].filter(Boolean).join(' · ')
      : st.state === 'done' && st.k !== 'read' ? dsT('ds2_done') : '';
    return `<li class="ds2-st is-${st.state}"><i aria-hidden="true"></i><b>${dsEsc(dsT('dos_st_' + st.k))}</b>${sub ? `<span>${dsEsc(sub)}</span>` : ''}</li>`;
  }).join('');
  const side = x => `${dsEsc(x.words || '—')}${x.more ? ` <small>${dsEsc(dsTn('ds2_more', x.more, { n: x.more }))}</small>` : ''}`;
  const rows = P.rows.map(r => `<tr><td class="ds2-cl">${dsEsc(r.clause || dsT('ds_a_clause'))}</td><td>${side(r.ours)}</td><td>${side(r.theirs)}</td><td>${dsEsc(r.move)}</td></tr>`).join('');
  const agreed = P.agreed.length ? `<tr class="ds2-ag"><td>${dsEsc(P.agreed.join(' · '))}</td><td colspan="3">${dsEsc(P.sentAt ? dsT('ds2_as_sent', { when: day(P.sentAt) }) : dsT('ds2_as_drafted'))}</td></tr>` : '';
  return `<section class="ds2" data-ds2>
    <div class="ds2-head"><h2 class="ds2-h">${dsEsc(dsT('ds_eyebrow'))}</h2><span class="ds2-sp"></span>${opts.acts || ''}</div>
    <p class="ds2-sub">${dsEsc([D.name, dsT('ds2_between', { us: P.usFull, them: P.themFull }), dsT('ds2_overlap'), D.updatedAt ? dsT('ds_last_moved', { when: day(D.updatedAt) }) : ''].filter(Boolean).join(' · '))}</p>
    ${opts.head || ''}
    <ol class="ds2-spine">${stg}</ol>
    <table class="ds2-t"><thead><tr><th>${dsEsc(dsT('ds2_open', { n: D.open }))}</th><th>${dsEsc(P.us)}</th><th>${dsEsc(P.them)}</th><th>${dsEsc(dsT('ds2_whose'))}</th></tr></thead>
      <tbody>${rows || `<tr><td colspan="4" class="ds2-none">${dsEsc(dsT('ds_none_open'))}</td></tr>`}</tbody>
      ${agreed ? `<tbody><tr class="ds2-agh"><th colspan="4">${dsEsc(dsT('ds2_agreed'))}</th></tr>${agreed}</tbody>` : ''}</table>
    <p class="ds2-foot">${dsEsc(dsT('ds2_foot'))}</p>
  </section>`;
}
/* The owner's tab. A SLOT painted on arrival, because what it says moves with
   every change filed or answered. */
/* A SECOND HOST (the overnight work order, step 8): the contract strip on
   Home's Board turns to Where we are through its ⋯ and passes its own host,
   which carries the contract it is about (data-ds-cid) — so the owner's
   acts below act on THAT contract, not on whatever the room last opened. */
function paintStandsPane(c, at){
  const host = at || ((typeof document !== 'undefined') && document.getElementById('ws-stands-pane'));
  if (!host || !c) return;
  /* THE OWNER'S OWN LINE goes through opts.head. It is painted rather than
     built: whether a status page is on is the server's answer and arrives
     after the sheet, so the sheet draws at once and the line fills in behind
     it (dsLoadShares). A page that waited on a fetch before saying anything
     would say nothing at all on a slow morning. */
  /* NO SEAT WORD HERE: our tab is word for word what the other parties read,
     so every figure names its party (opts.you is the counterparty page's). */
  host.innerHTML = (typeof window !== 'undefined' && typeof window.newLookOn === 'function' && window.newLookOn())
    ? standsDrawnHtml(c, { acts: dsOwnerActsHtml(c) }) : standsHtml(c, { acts: dsOwnerActsHtml(c) });
  dsWireOwner();
  Promise.resolve(dsLoadShares(c)).catch(err => globalThis.hatiQuiet?.('dealstands:paintStandsPane', err));
}
if (typeof window !== 'undefined') Object.assign(window, {
  standsHtml, standsDrawnHtml, paintStandsPane, dsEventText, dsRoleWord, dsDay, dsEsc, dsClauseWord,
});

/* ============================================================
   THE OWNER'S OWN LINE — who can see this page, and the two acts
   (idea 15, part two, 4 Oct 2026)
   ============================================================
   A LINE IN THE HEAD, NOT A STRIP ACROSS THE PAGE. It started as a strip in
   the drawing Young approved, and his own rule refuses a new band without
   being asked first — so it was redrawn as a quiet line under the title,
   which says the same thing for less attention and needs no permission. The
   SAP rule, applied to the smallest thing on the screen.

   IT IS THE ONLY THING ON THIS PAGE NOBODY ELSE IS GIVEN. Everything below it
   is word for word what the other parties read; this line is about the LINK
   rather than about the deal, so it belongs to whoever owns the link.

   IT IS PAINTED, NOT BUILT. Whether a status page is on is the server's
   answer, and it arrives after the sheet. So the sheet draws at once and the
   line fills in behind it — a page that waited on a fetch to say anything
   would be a page that says nothing on a slow morning. */
let _dsShares = Object.create(null);     /* per contract, this sitting only */
function dsStatusShare(shares){
  return (shares || []).find(s => s && s.purpose === 'status' && !s.revokedAt && !s.revoked_at) || null;
}
function dsStatusUrl(tok){
  try { return location.origin + '/deal/' + tok; } catch (_){ globalThis.hatiQuiet?.('dealstands:dsStatusUrl', _); return '/deal/' + tok; }
}
/* The parties a status page is readable by: every outside party on the
   contract. It is one address, so naming them is naming the audience rather
   than naming a recipient. */
function dsAudience(c){
  const them = dsPartyNames(c).filter(p => !p.ours).map(p => p.name).filter(Boolean);
  return them.join(', ');
}
/* THE OWNER'S ACTS ON THE TITLE'S LINE (SAP batch 3): Open Negotiate · See
   History as two links, then the status link's own slot — "Share a status
   link" as the one filled button while there is none. Ours only. */
function dsOwnerActsHtml(c){
  return `<span class="ds-acts"><button type="button" class="ui-link" data-ds-go="negotiate">${dsEsc(dsT('ds_open_negotiate'))}</button>
    <span class="sep" aria-hidden="true">·</span><button type="button" class="ui-link" data-ds-go="history">${dsEsc(dsT('ds_see_history'))}</button>
    ${standsOwnerHeadHtml(c)}</span>`;
}
function standsOwnerHeadHtml(c){
  const st = _dsShares[c && c.id];
  if (st === undefined) return `<span class="ds-own" data-ds-own="loading"></span>`;
  const live = dsStatusShare(st);
  /* THE ONE LINK CHECK, ASKED BEFORE THE PRESS (linkRefusal, 4 Oct 2026):
     a status page reaches every outside party, so the hold, the desk and the
     reviewer's posture hold it. Greyed with the check's own sentence rather
     than opening a send screen that would refuse at its last step. */
  let no = null;
  if (!live && typeof window !== 'undefined' && typeof window.linkRefusal === 'function'){
    try { no = linkRefusal(c, { purpose: 'status' }); } catch (_){ globalThis.hatiQuiet?.('dealstands:standsOwnerHeadHtml', _); no = null; }
  }
  if (!live) return `<span class="ds-own" data-ds-own="off">
    <button type="button" class="ui-btn ui-btn-primary" data-ds-share${no ? ` disabled aria-disabled="true" title="${dsEsc(no.why)}"` : ''}>${typeof icon === 'function' ? icon('share', 'w-3.5 h-3.5') : ''} ${dsEsc(dsT('ds_link_share_btn'))}</button></span>`;
  const who = dsAudience(c);
  return `<span class="ds-own" data-ds-own="on">
    <span class="sep" aria-hidden="true">·</span>
    <span>${dsEsc(dsT('ds_link_on'))} <b>${dsEsc(dsT('ds_link_on_word'))}</b>${who ? ' — ' + dsEsc(dsT('ds_link_seen_by', { who })) : ''}</span>
    <span class="sep" aria-hidden="true">·</span>
    <button type="button" class="ui-link" data-ds-copy="${dsEsc(dsStatusUrl(live.token))}">${dsEsc(dsT('ds_link_copy'))}</button>
    <span class="sep" aria-hidden="true">·</span>
    <button type="button" class="ui-link" data-ds-off="${dsEsc(live.token)}">${dsEsc(dsT('ds_link_off_act'))}</button></span>`;
}
/* Asked once per contract per sitting, and only while the tab is open. */
async function dsLoadShares(c){
  if (!c || _dsShares[c.id] !== undefined) return;
  _dsShares[c.id] = null;
  if (typeof window.contractShares !== 'function') return;
  try { _dsShares[c.id] = await contractShares(c); } catch (_){ globalThis.hatiQuiet?.('dealstands:dsLoadShares', _); _dsShares[c.id] = null; }
  dsHostsFor(c).forEach(host => { const slot = host.querySelector('[data-ds-own]'); if (slot) slot.outerHTML = standsOwnerHeadHtml(c); });
}
/* every sheet on screen about this contract: the room's pane and the strips' */
function dsHostsFor(c){
  if (!c || typeof document === 'undefined') return [];
  const out = [];
  const room = document.getElementById('ws-stands-pane');
  if (room && window.state && String(state.activeId) === String(c.id)) out.push(room);
  document.querySelectorAll('[data-ds-cid]').forEach(h => { if (String(h.getAttribute('data-ds-cid')) === String(c.id)) out.push(h); });
  return out;
}
/* the contract a press is about: its sheet's own, else the room's */
function dsPressContract(el){
  const host = el && el.closest && el.closest('[data-ds-cid]');
  const id = host ? host.getAttribute('data-ds-cid') : (window.state ? state.activeId : null);
  return (window.getContract && id != null) ? getContract(id) : null;
}
/* THE TWO ACTS, delegated once at module load so a repainted sheet keeps
   them. Copying a link is a convenience; switching the page off is a promise
   withdrawn, so it says so and then repaints. */
function dsWireOwner(){
  if (typeof document === 'undefined' || document._dsWired) return;
  document._dsWired = true;
  document.addEventListener('click', async e => {
    const cp = e.target.closest && e.target.closest('[data-ds-copy]');
    if (cp){
      e.preventDefault();
      const url = cp.getAttribute('data-ds-copy');
      try { await navigator.clipboard.writeText(url); if (window.toast) toast(dsT('ds_link_copied'), 'ok'); }
      catch (_){ globalThis.hatiQuiet?.('dealstands:dsWireOwner (1)', _); if (window.toast) toast(url, 'warn'); }
      return;
    }
    const off = e.target.closest && e.target.closest('[data-ds-off]');
    if (off){
      e.preventDefault();
      const c = dsPressContract(off);
      if (!c) return;
      /* A PROMISE WITHDRAWN IS A DECISION, so it is asked for rather than
         taken on one press — the parties are reading this page right now. */
      if (window.confirmDialog && !(await confirmDialog({ title: dsT('ds_off_title'),
        message: dsT('ds_off_ask'), confirmLabel: dsT('ds_link_off_act'), danger: true }))) return;
      try { await api('shares/' + off.getAttribute('data-ds-off') + '/revoke', 'POST', {}); }
      catch (err){ if (window.toast) toast((err && err.message) || dsT('ds_off_failed'), 'err'); return; }
      delete _dsShares[c.id];
      if (window.toast) toast(dsT('ds_off_done'), 'ok');
      dsHostsFor(c).forEach(h => paintStandsPane(c, h.id === 'ws-stands-pane' ? null : h)); Promise.resolve(dsLoadShares(c)).catch(err => globalThis.hatiQuiet?.('dealstands:dsWireOwner (2)', err));
      return;
    }
    const go = e.target.closest && e.target.closest('[data-ds-go]');
    if (go){
      e.preventDefault();
      const c = dsPressContract(go);
      if (!c) return;
      if (go.getAttribute('data-ds-go') === 'negotiate'){ if (window.openRedlineWorkbench) openRedlineWorkbench(c.id); }
      else if (window.roomGoTab) roomGoTab(c, 'history');
      return;
    }
    const sh = e.target.closest && e.target.closest('[data-ds-share]');
    if (sh){
      e.preventDefault();
      const c = dsPressContract(sh);
      if (c && window.openShareModal) Promise.resolve(openShareModal(c, { purpose: 'status' })).catch(err => globalThis.hatiQuiet?.('dealstands:dsWireOwner (3)', err));
    }
  });
}
if (typeof window !== 'undefined') Object.assign(window, {
  standsOwnerHeadHtml, dsOwnerActsHtml, dsLoadShares, dsStatusShare, dsStatusUrl, dsAudience, dsWireOwner, dsHostsFor, dsPressContract,
});
