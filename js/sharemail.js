/* ============================================================
   THE LETTER — THE EMAIL A SEND WRITES, WRITTEN ONCE
   (round 11 of the redesign: the owner picked "The letter" by name, and
   answered "1. Keep it.": the note stays the only part the sender writes,
   17 Oct 2026)
   ============================================================
   The send screen draws the email the other side will get, word for word:
   from, to, subject, the note, the invitation, their link and the foot. The
   server writes the same email when the send is pressed. Two copies of one
   letter drift — the screen would promise one sentence and the inbox receive
   another — so the words live HERE, loaded by the BROWSER and the SERVER alike
   (the js/outside.js pattern), and both hosts build from these functions.

   THIS FILE IS THE WORDING ONLY. It reads nothing, writes nothing, sends
   nothing and calls no route. Every fact arrives in its argument: who sends,
   the workspace, the contract's name, the recipient's name, the note, the
   purpose, the link and when it expires. On the screen the link does not exist
   yet (it is made by the press), so the screen passes null and draws a
   placeholder where the address will stand.

   EACH LETTER IS RETURNED TWICE: as `body`, the exact text the server mails,
   and as `parts`, the same text in pieces for the screen to draw (the note is
   a box there, and the link a mark). The body is built FROM the parts, so the
   two cannot disagree.

   Kinds of part: lead · hello · msgHead · msg · say · link · foot.
   ============================================================ */

const SHARE_MAIL_NOTE_MAX = 1000;
/* THE SUBJECT IS THE SENDER'S TO CHANGE (owner, 29 Oct 2026): a subject typed on
   the send screen replaces HaTi's own on the email and the Word file's mail.
   One line, at most SHARE_SUBJECT_MAX characters, no line breaks (a header);
   empty means HaTi's own. A cap is a fact: the screen's box holds no more. */
const SHARE_SUBJECT_MAX = 200;
function shareSubjectClean(v){
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, SHARE_SUBJECT_MAX);
}

function _smJoin(parts){
  /* the server's own joins, kept byte for byte: each part after the lead
     starts on a blank line, the note under its heading, the link under the
     invitation */
  const out = [];
  for (const p of parts){
    if (p.k === 'lead' || p.k === 'hello') out.push(p.t);
    else if (p.k === 'msgHead') out.push(`\n${p.t}`);
    else if (p.k === 'msg') out.push(p.t);
    else if (p.k === 'link') out.push(p.t);
    else out.push(`\n${p.t}`);
  }
  return out.join('\n');
}

/* The line the note stands under in the email; the screen draws it over the
   box even while the box is empty (an empty note sends neither). */
function shareMailNoteHead(sender){ return `Message from ${sender || ''}:`; }

/* ============================================================
   THE LETTER AS DRAWN (round 11's gaps, 18 Oct 2026: the owner's "build all
   the gaps", and "1. Keep it.": the note is still the only part the sender
   writes; HaTi's part may say more, as drawn)
   ============================================================
   "Hello Anna," · the note · what this round answers ("Lindqvist & Co AB has
   answered 1 of your 2 redlines:" and a line per answer) · the button ("Open
   round 2") · what the link lets them do, and the one-time code where the
   company asks for it · the sender's sign-off ("Maria Lindgren · Legal
   counsel · Lindqvist & Co AB"). The subject names the round and who it is
   from: "Round 2 of the Master services agreement, from Lindqvist & Co AB".
   Every fact arrives in the argument; the answers are READ off the copy that
   travels (shareAnswersOf over the payload's own contract), so the screen,
   which reads the same payload, and the inbox say the same. */
const _smFirst = n => String(n || '').trim().split(/\s+/)[0] || '';
/* "the Master services agreement": a name that brings its own article keeps it */
function _smThe(name, cap, coded){
  const n = String(name || '').trim() || 'contract';
  if (coded) return n;
  const t = /^(the|a|an)\s/i.test(n) ? n.replace(/^The\s/, 'the ') : 'the ' + n;
  return cap ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}
/* THE ROUND THIS SEND OPENS: a send that hands the table over after the round
   on it was already sent once starts the next one (negoHandOver's own rule,
   negoRoundWasSent) — read off the negotiation the copy carries */
function shareRoundOf(neg){
  const n = neg || {};
  const round = Number(n.round) > 0 ? Number(n.round) : 1;
  const rs = Array.isArray(n.rounds) ? n.rounds : [];
  const since = String(n.roundAt || (round > 1 && rs.length ? ((rs[rs.length - 1] || {}).at || '') : '') || n.startedAt || '');
  const sent = !!n.turnAt && String(n.turnAt) > since;
  return (n.turn !== 'counterparty' && sent) ? round + 1 : round;
}
/* "Clause 11 · Payment terms" from a clause's own label ("11. Payment terms") */
function shareClauseParts(label){
  const l = String(label || '').replace(/\s+/g, ' ').trim();
  const m = /^(?:clause\s+)?(\d+(?:\.\d+)*)\s*[.):·—–-]?\s*(.+)$/i.exec(l);
  return m ? { n: m[1], name: m[2].trim() } : { n: '', name: l };
}
function shareClauseSay(label){
  const p = shareClauseParts(label);
  return p.n ? `Clause ${p.n} · ${p.name}` : (p.name || 'A clause');
}
/* THE FIGURE A CHANGE MOVES: the first number in `text` that `base` does not
   carry, with the word that follows it ("45 days", "75%"); null where none */
const _SM_FIG = /(\d+(?:[.,]\d+)?)(\s*%|\s+[A-Za-zÀ-ɏ]+)?/g;
function shareFigureOf(text, base){
  const had = new Set([...String(base || '').matchAll(_SM_FIG)].map(m => m[1]));
  for (const m of String(text || '').matchAll(_SM_FIG)){
    if (had.has(m[1])) continue;
    const u = String(m[2] || '').trim();
    return { n: m[1], unit: u === '%' ? '%' : u.toLowerCase() };
  }
  return null;
}
const _smFigSay = (f, bare) => !f ? '' : f.unit === '%' ? f.n + '%' : (f.unit && !bare) ? f.n + ' ' + f.unit : f.n;
/* WHAT THIS SEND ANSWERS, read off the copy that travels: their asks on the
   table this round (open, or decided since the table last changed hands —
   turnAt), and which of them this send answers (decided since, or countered by
   a change of ours that travels in it); and our own new asks. Nothing is
   written; the same reading on both hosts. */
/* `stored` (optional): the whole record the copy was made from. The copy that
   travels does not carry WHEN a change was decided (the payload is an
   allow-list, and that stays ours), so the day an answer was given is read
   from the record by id — the copy still decides WHAT travels. */
function shareAnswersOf(contract, stored){
  const ch = Array.isArray(contract && contract.changes) ? contract.changes.filter(Boolean) : [];
  const at = String(((contract && contract.negotiation) || {}).turnAt || '');
  const byId = new Map(ch.map(x => [String(x.id), x]));
  const rec = new Map((Array.isArray(stored && stored.changes) ? stored.changes : []).filter(Boolean).map(x => [String(x.id), x]));
  const decidedAt = x => String(x.resolvedAt || (rec.get(String(x.id)) || {}).resolvedAt || '');
  const ours = x => x && x.authorSide !== 'counterparty';
  const fresh = x => !at || String(x.createdAt || '') > at;
  /* WHAT THE COPY CARRIES, THE LETTER NAMES (owner, 26 Oct 2026: Redlines said 4 not sent, the email named one).
     A change of ours filed before the table last changed hands but kept back then (holdIds: a solo send's rest;
     keptIds: what a send withheld) never left either — it travels in this copy, so it is named here, the same
     reading as the column's count (negoUnsentAsks). Read off the record the copy was made from, else the copy. */
  const negOf = r => (r && r.negotiation && typeof r.negotiation === 'object') ? r.negotiation : {};
  const keptN = stored ? negOf(stored) : negOf(contract);
  const kept = new Set([...(Array.isArray(keptN.holdIds) ? keptN.holdIds : []), ...(Array.isArray(keptN.keptIds) ? keptN.keptIds : [])].map(String));
  const unsent = x => fresh(x) || kept.has(String(x.id));
  /* never handed over in this record (no turnAt): every answer given is this send's */
  const since = x => !!decidedAt(x) && (!at || decidedAt(x) > at);
  const theirs = ch.filter(x => x.authorSide === 'counterparty' && !x.withdrawn && x.status !== 'superseded'
    && (x.status === 'pending' || x.status === 'countered' || ((x.status === 'accepted' || x.status === 'rejected') && since(x))));
  const used = new Set();
  const lines = [];
  for (const t of theirs){
    const clause = shareClauseSay(t.clauseLabel || t.clauseId);
    if ((t.status === 'accepted' || t.status === 'rejected') && since(t)){
      lines.push({ id: t.id, clause, say: t.status === 'accepted' ? 'they accept your change.' : 'they keep the current wording.' });
      continue;
    }
    const k = t.status === 'countered' ? byId.get(String(t.counteredBy || '')) : null;
    if (k && ours(k) && k.status === 'pending' && unsent(k)){
      used.add(String(k.id));
      const mine = shareFigureOf(k.newText, t.oldText), hers = shareFigureOf(t.newText, t.oldText);
      const said = mine && hers ? `they propose ${_smFigSay(mine)} (you asked for ${_smFigSay(hers, hers.unit === mine.unit && hers.unit !== '%')}).` : 'they propose new wording.';
      lines.push({ id: t.id, clause, say: said });
    }
  }
  let asked = theirs.length;
  /* a counter that SUPERSEDED their ask carries its id (counterOf); the ask
     itself does not travel, so it is counted here */
  for (const k of ch){
    if (!ours(k) || k.status !== 'pending' || !unsent(k) || !k.counterOf || used.has(String(k.id))) continue;
    if (theirs.some(t => String(t.id) === String(k.counterOf))) continue;
    used.add(String(k.id)); asked++;
    lines.push({ id: k.counterOf, clause: shareClauseSay(k.clauseLabel || k.clauseId), say: 'they propose new wording.' });
  }
  const own = ch.filter(k => ours(k) && k.status === 'pending' && unsent(k) && !used.has(String(k.id)))
    .map(k => ({ id: k.id, clause: shareClauseSay(k.clauseLabel || k.clauseId) }));
  const num = x => { const m = /^Clause (\d+)/.exec(x.clause); return m ? Number(m[1]) : 1e9; };
  lines.sort((a, b) => num(a) - num(b)); own.sort((a, b) => num(a) - num(b));
  return { asked, lines, own };
}
/* the words a link of each kind is introduced with, opened with and promises */
const SHARE_MAIL_KIND = {
  negotiate: { subj: (o, n) => `Round ${n} of ${_smThe(o.cName)}, from ${o.org}`, btn: n => `Open round ${n}`,
    line: 'You can propose changes on your own page. Nothing can be signed on this link.' },
  sign: { subj: o => `${_smThe(o.cName, true, o.coded)} to sign, from ${o.org}`, btn: () => 'Open it to sign',
    line: 'You sign this exact wording on your own page.' },
  view: { subj: o => `${_smThe(o.cName, true, o.coded)}, from ${o.org}`, btn: () => 'Open it',
    line: 'You can read it on your own page, and nothing else can be done on this link.' },
  advise: { subj: o => `Your advice on ${_smThe(o.cName, false, o.coded)}, from ${o.org}`, btn: () => 'Open the clauses',
    line: 'You see only the clauses you were asked about, and can leave notes. Nothing can be signed or changed on this link.' },
  status: { subj: o => `Where we stand on ${_smThe(o.cName, false, o.coded)}, from ${o.org}`, btn: () => 'See where we stand',
    line: 'The page shows where the deal stands: the journey, whose move it is, what is settled and what is open. It carries no wording and nothing to press.' },
  history: { subj: o => `The negotiation history of ${_smThe(o.cName, false, o.coded)}, from ${o.org}`, btn: () => 'Open the history',
    line: 'The page is the record of the negotiation: every change proposed, by whom, and what was decided. There is nothing on it to sign.' },
  /* a link stored before its kind was asked: what every such page lets them do */
  any: { subj: o => `${_smThe(o.cName, true, o.coded)}, from ${o.org}`, btn: () => 'Open it',
    line: 'You can read it and answer on your own page.' },
};
/* THE EMAIL SAYS WHAT IT IS (owner's yes to the drawing, 14 Nov 2026): one plain sentence naming the agreement, the
   round and what they can do, said whether or not a note is written (the drawn letter said only "Open round 1:") */
const SHARE_MAIL_WHAT = {
  /* PLAIN LETTER, as drawn (owner, 15 Nov 2026: "shorten it to 'Round 2 is ready for you to read.'"; reverses
     naming the agreement here, which the subject already does): the round only */
  negotiate: (c, n) => `Round ${n} is ready for you to read. You can reply with your own changes.`,
  sign: c => `${c} is ready for you to sign.`,
  view: c => `${c} is ready for you to read.`,
  advise: c => `Your advice is asked on some clauses of ${c}.`,
  status: c => `Here is where we stand on ${c}.`,
  history: c => `Here is the negotiation history of ${c}.`,
  any: c => `${c} is ready for you.`,
};
const _smCap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
/* THE ROUND IN ONE SENTENCE, IN THE SENDER'S VOICE (Plain letter, owner's pick by name, 14 Nov 2026): what this send
   answers and what it proposes, read off the same answers the lists used to print (shareAnswersOf), said as a person
   writes it: "We accept your change to clause 2, Term and Termination, and propose changes to five clauses: Pricing
   and Payment, … and Liability." Nothing is invented: each clause is named as the reading names it; '' when there is
   nothing to say. */
const _SM_NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const _smCount = n => _SM_NUM[n] || String(n);
const _smAnd = xs => xs.length < 2 ? (xs[0] || '') : xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(', ')}, and ${xs[xs.length - 1]}`;
function _smClauseOne(clause){ const p = shareClauseParts(String(clause || '').replace(/^Clause\s+/i, '')); return p.n ? `clause ${p.n}, ${p.name}` : (p.name || 'a clause'); }
function _smClauseName(clause){ const p = shareClauseParts(String(clause || '').replace(/^Clause\s+/i, '')); return p.name || 'a clause'; }
const _smGroup = (rows, one, many) => rows.length === 1 ? one(_smClauseOne(rows[0].clause))
  : many(`${_smCount(rows.length)} clauses: ${_smAnd(rows.map(r => _smClauseName(r.clause)))}`);
function smRoundSentence(A){
  if (!A) return '';
  const lines = Array.isArray(A.lines) ? A.lines : [], own = Array.isArray(A.own) ? A.own : [];
  const segs = [];
  const acc = lines.filter(l => /^they accept your change/.test(l.say));
  const kept = lines.filter(l => /^they keep the current wording/.test(l.say));
  const fig = lines.filter(l => /^they propose .+ \(you asked for .+\)\.$/.test(l.say));
  const fresh = lines.filter(l => !acc.includes(l) && !kept.includes(l) && !fig.includes(l));
  if (acc.length) segs.push(_smGroup(acc, c => `accept your change to ${c}`, c => `accept your changes to ${c}`));
  if (kept.length) segs.push(_smGroup(kept, c => `keep the current wording of ${c}`, c => `keep the current wording of ${c}`));
  for (const l of fig){ const m = /^they propose (.+) \(you asked for (.+)\)\.$/.exec(l.say); segs.push(`propose ${m[1]} for ${_smClauseOne(l.clause)} (you asked for ${m[2]})`); }
  if (fresh.length) segs.push(_smGroup(fresh, c => `propose new wording for ${c}`, c => `propose new wording for ${c}`));
  if (own.length) segs.push(_smGroup(own, c => `propose a change to ${c}`, c => `propose changes to ${c}`));
  if (!segs.length) return '';
  return `We ${segs.length === 1 ? segs[0] : segs.slice(0, -1).join(', ') + ', and ' + segs[segs.length - 1]}.`;
}
const SHARE_MAIL_CODE = 'Before the page opens, we send a one-time code to this address.';
/* The share email (channel email) and the Word email (channel word).
   o = { channel, purpose, sender, title, org, cName, recName, message, link,
         expires, round, answers, codeOn } — `answers` is shareAnswersOf's
   reading of the copy that travels, `round` shareRoundOf's. */
/* A CODE-NAMED DEAL IS NAMED BY ITS CODE AND NUMBER (round 11's gaps, second
   pass, 18 Oct 2026, the Compare's rule in every option: "the email names only
   the code name and number, for example Subject: Round 2 of Project Falcon
   (MK-0412)"). `x.code` is the deal's code name and `x.ref` its number, passed
   by both hosts from their own reading (server cnOf, browser c._codeName);
   where they are given, the real name appears nowhere in the letter. */
function shareMailNameOf(x){
  const code = String((x && x.code) || '').trim();
  if (!code) return null;
  const ref = String((x && x.ref) || '').trim();
  return ref ? `${code} (${ref})` : code;
}
function shareMailOf(o){
  const x = o || {};
  const sender = String(x.sender || '');
  const org = x.org || 'HaTi';
  const coded = shareMailNameOf(x);
  const cName = coded || x.cName || 'a contract';
  const rec = x.recName ? `, ${x.recName}` : '';
  const msg = x.message ? String(x.message).slice(0, SHARE_MAIL_NOTE_MAX) : '';
  const link = x.link == null ? null : String(x.link);
  const parts = [];
  if (x.channel === 'word'){
    const note = () => { if (msg){ parts.push({ k: 'msgHead', t: shareMailNoteHead(sender) }); parts.push({ k: 'msg', t: msg }); } };
    const hist = x.purpose === 'history';
    parts.push({ k: 'lead', t: hist
      ? `${sender} at ${org} has sent you the negotiation history of "${cName}"${rec} as a Word file.`
      : `${sender} at ${org} has sent you "${cName}"${rec} as a Word file.` });
    note();
    if (hist) parts.push({ k: 'say', t: 'The attached document is the record of the negotiation — every change proposed, by whom, and what was decided, with its own integrity check. There is nothing on it to mark up or sign.' });
    else {
      parts.push({ k: 'say', t: 'The attached document carries their proposed changes as Word tracked changes, and their notes as Word comments.' });
      parts.push({ k: 'say', t: `Mark it up in Word and send the file back to ${sender} — they will bring your changes into HaTi.` });
    }
    parts.push({ k: 'foot', t: `Replies to this email reach ${sender} directly.` });
    const subject = shareSubjectClean(x.subject) || (hist ? `${sender} sent you the negotiation history of "${cName}"` : `${sender} sent you "${cName}" to mark up`);
    return { subject, parts, body: _smJoin(parts) };
  }
  const kind = SHARE_MAIL_KIND[x.purpose] || SHARE_MAIL_KIND.any;
  const round = Number(x.round) > 0 ? Number(x.round) : 1;
  const first = _smFirst(x.recName);
  /* THE LETTER AS DRAWN (the new look; owner, 31 Oct 2026: "Email as drawn"): Dear, the note, their link as one plain
     line, Kind regards and the sender. With no note the answers are said instead, so the letter is never empty. */
  if (x.drawn && x.purpose !== 'colleague'){
    parts.push({ k: 'hello', t: first ? `Dear ${first},` : 'Hello,' });
    if (msg) parts.push({ k: 'msg', t: msg });
    else {
      /* PLAIN LETTER (owner's pick by name, 14 Nov 2026): the round is ONE sentence in the sender's voice, the detail
         behind the button — no lists, no second size (smRoundSentence) */
      const A0 = (x.purpose === 'negotiate' && x.answers) ? x.answers : null;
      const said = smRoundSentence(A0);
      if (said) parts.push({ k: 'round', t: said });
    }
    const what = SHARE_MAIL_WHAT[x.purpose] || SHARE_MAIL_WHAT.any;
    parts.push({ k: 'what', t: _smCap(what(_smThe(cName, false, coded), round)) });
    parts.push({ k: 'say', t: kind.btn(round) + ':', list: 'link' });
    parts.push({ k: 'link', t: link, at: true });
    if (x.codeOn && x.purpose !== 'status') parts.push({ k: 'say', t: SHARE_MAIL_CODE });
    parts.push({ k: 'say', t: 'Kind regards,', list: 'sign' });
    /* signed like every other letter to the other side: the name, then title and company in the quiet line */
    parts.push({ k: 'sign', t: sender, sub: [String(x.title || '').trim(), sender ? org : ''].filter(Boolean).join(', ') });
    /* THE SMALL PRINT answers the usual questions: who the link is for, how long it lasts, how to reach a person (every
       email to the other side carries replyTo, mailReplyFor) */
    /* a link that lasts the whole negotiation says so; a date only where the link really ends (x.durable, both hosts) */
    const lasts = x.durable ? 'It stays open for the whole negotiation.' : x.expires ? `It stays open until ${chaseDayWords(x.expires, 'en')}.` : '';
    parts.push({ k: 'fine', t: ['This link is for you.', lasts, sender ? `Replies to this email reach ${sender}.` : ''].filter(Boolean).join(' ') });
    const subject0 = shareSubjectClean(x.subject) || (coded
      ? (x.purpose === 'negotiate' ? `Round ${round} of ${coded}` : kind.subj({ cName: coded, org, coded: true }, round))
      : kind.subj({ cName, org }, round));
    return { subject: subject0, parts, body: _smLetterJoin(parts), html: _smDrawnInviteHtml(parts, org) };
  }
  parts.push({ k: 'hello', t: first ? `Hello ${first},` : 'Hello,' });
  if (msg) parts.push({ k: 'msg', t: msg });
  const A = (x.purpose === 'negotiate' && x.answers) ? x.answers : null;
  if (A && A.lines && A.lines.length){
    const k = A.lines.length, m = Math.max(A.asked || 0, k);
    parts.push({ k: 'say', t: m === 1 ? `${org} has answered your redline:` : `${org} has answered ${k} of your ${m} redlines:`, list: 'ans' });
    for (const l of A.lines) parts.push({ k: 'ans', t: `${l.clause}: ${l.say}`, clause: l.clause, rest: l.say });
  }
  if (A && A.own && A.own.length){
    const n = A.own.length;
    parts.push({ k: 'say', t: `${org} ${A.lines && A.lines.length ? 'also ' : ''}proposes ${n === 1 ? 'a change' : n + ' changes'} of its own:`, list: 'own' });
    for (const l of A.own) parts.push({ k: 'ans', t: `${l.clause}.`, clause: l.clause, rest: '' });
  }
  parts.push({ k: 'btn', t: kind.btn(round) });
  parts.push({ k: 'link', t: link, at: true });
  parts.push({ k: 'say', t: kind.line + (x.codeOn && x.purpose !== 'status' ? ' ' + SHARE_MAIL_CODE : '') });
  parts.push({ k: 'foot', t: [sender, String(x.title || '').trim(), org].filter(Boolean).join(' · ') });
  /* a code-named deal: the code and number only, as drawn ("Round 2 of
     Project Falcon (MK-0412)") — a proper name takes no "the" */
  const subject = shareSubjectClean(x.subject) || (coded
    ? (x.purpose === 'negotiate' ? `Round ${round} of ${coded}` : kind.subj({ cName: coded, org, coded: true }, round))
    : kind.subj({ cName, org }, round));
  return { subject, parts, body: _smLetterJoin(parts), html: _smLetterHtml(parts) };
}
/* THE LETTER'S JOINS: a blank line between its blocks; the answers under
   their line; the address under the button's words */
function _smLetterJoin(parts){
  const out = [];
  for (const p of parts){
    const t = p.t == null ? '' : p.t;
    if (p.k === 'sign') out.push('\n' + t + (p.sub ? '\n' + p.sub : ''));
    else if (p.k === 'ans' || p.k === 'link') out.push('\n' + t);
    else if (p.k === 'btn') out.push((out.length ? '\n\n' : '') + t + ':');
    else out.push((out.length ? '\n\n' : '') + t);
  }
  return out.join('');
}
/* AND THE SAME LETTER AS HTML, for the inbox that draws one: the button a
   button. A standalone document carries no :root — literal values only. */
/* the letter's one green (a standalone email carries no :root — a literal, written once) */
const SM_LINK_INK = '#0b7a5f';
/* THE LETTERS' OTHER COLOURS, ONE SET (an email carries no :root): ink, the quiet line, the hairline */
const SM_INK = '#1f2933', SM_MUTE = '#667085', SM_HAIR = '#d0d5dd';
/* THE ONE BUTTON A LETTER CARRIES: their link, filled green, white words (both letters draw it from here) */
const SM_BTN_STYLE = `display:inline-block;background:${SM_LINK_INK};color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:6px;font-weight:600`;
function _smLetterHtml(parts){
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const link = (parts.find(p => p.k === 'link') || {}).t;
  const out = [];
  for (let i = 0; i < parts.length; i++){
    const p = parts[i];
    /* a letter with no button carries its link as one plain line (the drawn letter) */
    if (p.k === 'link'){ if (!parts.some(b => b.k === 'btn') && link) out.push(`<p style="margin:0 0 14px"><a href="${e(link)}" style="color:${SM_LINK_INK}">${e(link)}</a></p>`); continue; }
    if (p.k === 'sign'){ out.push(`<p style="margin:0 0 14px">${e(p.t)}</p>`); continue; }
    if (p.k === 'ans'){
      const run = [];
      while (i < parts.length && parts[i].k === 'ans'){ run.push(parts[i]); i++; }
      i--;
      out.push(`<div style="margin:0 0 14px;padding:2px 0 2px 12px;border-left:3px solid ${SM_HAIR}">${run.map(r =>
        `<p style="margin:0 0 4px"><b>${e(r.clause)}${r.rest ? ':' : '.'}</b>${r.rest ? ' ' + e(r.rest) : ''}</p>`).join('')}</div>`);
    } else if (p.k === 'btn'){
      out.push(link ? `<p style="margin:0 0 14px"><a href="${e(link)}" style="${SM_BTN_STYLE}">${e(p.t)}</a></p>`
        : `<p style="margin:0 0 14px"><b>${e(p.t)}</b></p>`);
    } else if (p.k === 'msg'){
      out.push(`<p style="margin:0 0 14px;white-space:pre-wrap">${e(p.t)}</p>`);
    } else if (p.k === 'foot'){
      out.push(`<p style="margin:18px 0 0;color:${SM_MUTE}">${e(p.t)}</p>`);
    } else out.push(`<p style="margin:0 0 ${p.list ? 6 : 14}px">${e(p.t)}</p>`);
  }
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:${SM_INK};max-width:600px">${out.join('')}</div>`;
}

/* The text a WhatsApp send opens with (the browser composes it; the server
   mails nothing on that channel). o = { sender, org, cName, message, link,
   expires } — expires may be null. Its own joins: blank lines between. */
function shareWaTextOf(o){
  const x = o || {};
  /* a code-named deal names its code and number only, as its email does (shareMailNameOf) */
  const parts = [{ k: 'lead', t: `${x.sender || ''} at ${x.org || ''} shared "${shareMailNameOf(x) || x.cName || ''}" for your review.` }];
  if (x.message) parts.push({ k: 'msg', t: String(x.message) });
  parts.push({ k: 'say', t: 'Open it here — review, sign, request changes or decline, no account needed:' });
  parts.push({ k: 'link', t: x.link == null ? null : String(x.link), at: true });
  if (x.expires) parts.push({ k: 'foot', t: `This link expires on ${chaseDayWords(x.expires, 'en')}.` });   /* a day in words, never digits (BUGLOG 19928) */
  const body = parts[0].t
    + (x.message ? `\n\n${String(x.message)}` : '')
    + `\n\n${parts.find(p => p.k === 'say').t}\n${x.link == null ? '' : String(x.link)}`
    + (x.expires ? `\n\n${parts[parts.length - 1].t}` : '');
  return { subject: '', parts, body };
}

/* The email a signing link bound to one of THEIR signers sends — their turn,
   in their language (the server's langForEmail, else the sender's). The words
   are the books' (mail_*), so `t(key, vars)` is the host's translator for
   that language; `codeOn` is whether this server can send the one-time code;
   `stepOf(row)` is the host's signing step (srvSignStep · signStepOf).
   o = { signer, plan, cName, org, them, link, expiresAt, t, codeOn, stepOf } */
function signerTurnMailOf(o){
  const x = o || {};
  const t = typeof x.t === 'function' ? x.t : (k => k);
  const stepOf = typeof x.stepOf === 'function' ? x.stepOf : (r => Number(r && r.order) || 0);
  const signer = x.signer || {};
  const cName = x.cName || 'a contract';
  const org = x.org || 'the sender';
  const plan = Array.isArray(x.plan) ? x.plan : [];
  const total = plan.length;
  const posText = signer.order && total ? t('mail_turn_pos', { n: signer.order, total }) : '';
  /* THE WHOLE ORDER, NAMED (7 Oct 2026, O-28): who signs before and after
     them, for which side, so nobody opens a link expecting to sign and finds
     somebody else's turn. Names and sides only; never an address. */
  const them = x.them || '';
  const rows = plan.slice().sort((a, b) => stepOf(a) - stepOf(b) || (a.order || 0) - (b.order || 0));
  const order = rows.length > 1 ? t('mail_turn_order', { list: rows.map((r, i) =>
    `${i + 1}. ${String(r.id) === String(signer.id) ? t('mail_turn_you') : (r.name || '—')}`
    + ` (${r.party === 'counterparty' ? (them || '—') : org})`).join(' · ') }) : '';
  const parts = [{ k: 'hello', t: `${t('mail_hello')}${signer.name ? ' ' + signer.name : ''},` },
    { k: 'say', t: t('mail_turn_body', { name: cName, org, pos: posText }) }];
  if (order) parts.push({ k: 'say', t: order, order: true });
  parts.push({ k: 'say', t: t('mail_open_link'), open: true });
  parts.push({ k: 'link', t: x.link == null ? null : String(x.link), at: true });
  /* ONLY WHAT IS TRUE (B9, 8 Oct 2026): the code is sent only where this
     server can send mail (the respond route asks for it exactly then). */
  parts.push({ k: 'say', t: t(x.codeOn ? 'mail_code_note' : 'mail_link_personal') });
  if (x.expiresAt) parts.push({ k: 'foot', t: t('mail_link_expires', { date: String(x.expiresAt).slice(0, 10) }) });
  parts.push({ k: 'foot', t: t('mail_automated_notice') });
  const P = k => parts.find(p => p.k === k);
  const say = parts.filter(p => p.k === 'say');
  const feet = parts.filter(p => p.k === 'foot');
  const body = `${P('hello').t}\n\n`
    + say[0].t
    + (order ? '\n\n' + order : '')
    + `\n\n${say.find(p => p.open).t}\n${x.link == null ? '' : String(x.link)}\n\n`
    + say[say.length - 1].t
    + (x.expiresAt ? `\n\n${feet[0].t}` : '')
    + `\n\n${feet[feet.length - 1].t}`;
  return { subject: t('mail_turn_subject', { name: cName }), parts, body };
}

/* ---- THE EMAIL TO A COLLEAGUE (owner picked "The Send Screen" by name, 20
   Oct 2026: "send the above summary to @Young" opens the send screen as "a
   colleague", Jambo's summary as the note) ----
   ONE LETTER FOR ONE ACT: the pass route (POST /api/contracts/:id/pass) mails
   it, whichever door pressed — Jambo's send card or the send screen — and the
   screen draws it word for word. A colleague opens the contract INSIDE HaTi:
   the link is the app's own address, never a guest link. In the colleague's
   language: `t(key, vars)` is the host's translator (the server's tFor for
   the address, the screen's i18t), the books' mail_* words.
   o = { t, sender, title, org, recName, ref, cName, code, note, review, link, fromJambo, what } (what 'handover': the pack) */
const PASS_NOTE_MAX = 2000;
function passMailOf(o){
  const x = o || {};
  const t = typeof x.t === 'function' ? x.t : (k => k);
  const sender = String(x.sender || '');
  const ref = String(x.ref || '');
  const cName = shareMailNameOf({ code: x.code, ref }) || x.cName || ref || 'a contract';
  const first = _smFirst(x.recName);
  const note = x.note ? String(x.note).slice(0, PASS_NOTE_MAX) : '';
  /* the note straight after "Hello Young," — where the screen draws its box */
  const parts = [{ k: 'hello', t: first ? `${t('mail_hello')} ${first},` : `${t('mail_hello')},` }];
  if (note) parts.push({ k: 'msg', t: note });
  /* B-10 (29 Nov 2026): a handover pack is said as one, in the line and the subject — never "Jambo's summary" */
  const handover = x.what === 'handover';
  parts.push({ k: 'say', t: t(handover ? 'mail_pass_line_handover' : x.review ? 'mail_pass_line_review' : 'mail_pass_line', { who: sender, ref, name: cName }) });
  parts.push({ k: 'btn', t: t('mail_pass_btn', { ref: ref || cName }) });
  parts.push({ k: 'link', t: x.link == null ? null : String(x.link), at: true });
  parts.push({ k: 'say', t: t('mail_pass_inside') });
  parts.push({ k: 'foot', t: [sender, String(x.title || '').trim(), x.org || ''].filter(Boolean).join(' · ') });
  const subject = handover ? t('mail_pass_subject_handover', { ref: ref || cName, who: _smFirst(sender) || sender })
    : x.fromJambo
    ? t('mail_pass_subject_jambo', { ref: ref || cName, who: _smFirst(sender) || sender })
    : t('mail_pass_subject', { who: sender, name: cName });
  return { subject, parts, body: _smLetterJoin(parts), html: _smLetterHtml(parts) };
}

/* ---- THEY ASKED FOR A NEW LINK (round 8, the owner's yes 1 Nov 2026) ----
   To the person who sent a link that has run out, when its holder presses "Ask for a new link" on the expired page:
   who asked, about which agreement, and the door to the contract (the app's address, never a link token).
   o = { t, sender, who, ref, cName, code, sentOn, link } */
function linkAskMailOf(o){
  const x = o || {};
  const t = typeof x.t === 'function' ? x.t : (k => k);
  const ref = String(x.ref || '');
  const cName = shareMailNameOf({ code: x.code, ref }) || x.cName || ref || 'a contract';
  const who = String(x.who || '') || t('mail_la_someone');
  const first = _smFirst(x.sender);
  const parts = [{ k: 'hello', t: first ? `${t('mail_hello')} ${first},` : `${t('mail_hello')},` },
    { k: 'say', t: t('mail_la_line', { who, name: cName, on: String(x.sentOn || '') }) },
    { k: 'say', t: t('mail_la_next') },
    { k: 'btn', t: t('mail_la_btn', { ref: ref || cName }) },
    { k: 'link', t: x.link == null ? null : String(x.link), at: true }];
  return { subject: t('mail_la_subject', { who, name: cName }), parts, body: _smLetterJoin(parts), html: _smLetterHtml(parts) };
}

/* ---- THE OTHER SIDE'S LETTERS, THE LEGORA WAY (owner, 8 Nov 2026: "the legora way makes sense"; the letters
   they get read as the invitation's drawn letter) ----
   One shape: the greeting, what happened in plain words, the link as one line under its words, then Kind regards
   and the sender. Sent so wherever the company's "new look for people outside" is on (the server's outsideLookOn);
   the hosts decide, these only write. A standalone email carries no :root — literal values only. */
const SM_QUIET = SM_MUTE;
function _smE(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function _smDrawnShell(inner){
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:${SM_INK};max-width:600px">${inner}</div>`;
}
/* o = { hello, paras: [text | { quote: [text] }], link: { label, url }, after: [text], sign: { bye, name, title, org } } */
function smDrawnLetter(o){
  const x = o || {};
  const P = (t, mb) => `<p style="margin:0 0 ${mb == null ? 14 : mb}px;white-space:pre-wrap">${_smE(t)}</p>`;
  const html = [], text = [];
  if (x.hello){ html.push(P(x.hello)); text.push(x.hello); }
  for (const p of (x.paras || [])){
    if (p && Array.isArray(p.quote)){
      html.push(`<div style="margin:0 0 16px;border-left:2px solid ${SM_HAIR};padding:2px 0 2px 14px">${p.quote.map(q => P(q, 6)).join('')}</div>`);
      text.push(p.quote.join('\n'));
    } else if (p){ html.push(P(p)); text.push(String(p)); }
  }
  if (x.link && x.link.url){
    html.push(`<p style="margin:0 0 14px"><a href="${_smE(x.link.url)}" style="color:${SM_LINK_INK};font-weight:600">${_smE(x.link.label || x.link.url)}</a><br><span style="color:${SM_QUIET};font-size:13px">${_smE(x.link.url)}</span></p>`);
    text.push(`${x.link.label ? x.link.label + ':\n' : ''}${x.link.url}`);
  }
  for (const a of (x.after || [])) if (a){ html.push(P(a)); text.push(String(a)); }
  const sg = x.sign || null;
  if (sg && (sg.name || sg.org)){
    const sub = [sg.title, sg.name ? sg.org : ''].filter(Boolean).join(', ');
    html.push(`<p style="margin:4px 0 2px">${_smE(sg.bye || 'Kind regards,')}</p><p style="margin:0">${_smE(sg.name || sg.org)}${sub ? `<br><span style="color:${SM_QUIET}">${_smE(sub)}</span>` : ''}</p>`);
    text.push(`${sg.bye || 'Kind regards,'}\n${sg.name || sg.org}${sub ? '\n' + sub : ''}`);
  }
  return { body: text.join('\n\n'), html: _smDrawnShell(html.join('')) };
}
/* THE INVITATION, IN THE SAME SHAPE AS THE OTHER LETTERS (owner, 8 Nov 2026: "make the invitation email match
   the others"): smDrawnLetter's type and colours, the answers as its quote with the clause in bold, and the
   sign-off as name over title and company. The words are the parts'.
   THE LINK IS A BUTTON (owner, 11 Nov 2026, the send page "The SAP Way": "Button in both"; REVERSES 8 Nov's
   "the link named with its address under it" for this letter only): "Open round 1" a filled green button that
   carries their link, as the send screen draws it. The plain-text part keeps the words over the address. */
/* THE EMAIL, REFINED (owner's yes, 14 Nov 2026): the company's name on top, quiet and small; the green button a pill;
   the small print last, grey, under one hairline; no box round the letter */
const SM_PILL_STYLE = SM_BTN_STYLE.replace('padding:10px 16px;border-radius:6px', 'padding:12px 24px;border-radius:999px');
function _smDrawnInviteHtml(parts, org){
  const P = (t, mb) => `<p style="margin:0 0 ${mb == null ? 14 : mb}px;white-space:pre-wrap">${_smE(t)}</p>`;
  const out = [];
  if (org) out.push(`<p style="margin:0 0 24px;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:${SM_QUIET};font-weight:600">${_smE(org)}</p>`);
  for (let i = 0; i < parts.length; i++){
    const p = parts[i], nx = parts[i + 1] || {};
    if (p.k === 'ans'){
      const run = [];
      while (i < parts.length && parts[i].k === 'ans'){ run.push(parts[i]); i++; }
      i--;
      out.push(`<div style="margin:0 0 16px;border-left:2px solid ${SM_HAIR};padding:2px 0 2px 14px">${run.map(r =>
        `<p style="margin:0 0 6px"><b>${_smE(r.clause)}${r.rest ? ':' : '.'}</b>${r.rest ? ' ' + _smE(r.rest) : ''}</p>`).join('')}</div>`);
    } else if (p.k === 'say' && p.list === 'link' && nx.k === 'link'){
      const url = nx.t == null ? '' : String(nx.t), label = String(p.t).replace(/:\s*$/, '');
      if (url) out.push(`<p style="margin:6px 0 22px"><a href="${_smE(url)}" style="${SM_PILL_STYLE}">${_smE(label)}</a></p>`);
      i++;
    } else if (p.k === 'say' && p.list === 'sign' && nx.k === 'sign'){
      out.push(`<p style="margin:4px 0 2px">${_smE(p.t)}</p><p style="margin:0">${_smE(nx.t)}${nx.sub ? `<br><span style="color:${SM_QUIET}">${_smE(nx.sub)}</span>` : ''}</p>`);
      i++;
    } else if (p.k === 'fine'){
      out.push(`<p style="margin:26px 0 0;padding-top:14px;border-top:1px solid ${SM_HAIR};font-size:13px;color:${SM_QUIET}">${_smE(p.t)}</p>`);
    } else if (p.k === 'link' || p.k === 'sign'){ /* drawn with the line before it */ }
    else out.push(P(p.t, p.list ? 8 : 14));
  }
  return _smDrawnShell(out.join(''));
}
/* AN EXISTING LETTER, LAID OUT THE LEGORA WAY: for the letters whose words live in the books in the reader's own
   language (the signer's turn, the chase, the handover, the signed copy), the words are kept and only the shape
   changes — paragraphs as written, an address as its link, and the automated notice replaced by the sender's
   name where one is known. o = { sign: { bye, name, title, org }, drop: [paragraph to leave out] } */
function smTextLetterHtml(body, o){
  const x = o || {};
  const drop = new Set((x.drop || []).map(s => String(s).trim()));
  const paras = String(body || '').split(/\n{2,}/).map(s => s.trim()).filter(s => s && !drop.has(s));
  const url = /^(https?:\/\/\S+|\S+#share=\S+)$/;
  const html = paras.map(p => {
    const lines = p.split('\n');
    const last = lines[lines.length - 1].trim();
    if (url.test(last)){
      const label = lines.slice(0, -1).join(' ').replace(/:\s*$/, '');
      return `<p style="margin:0 0 14px"><a href="${_smE(last)}" style="color:${SM_LINK_INK};font-weight:600">${_smE(label || last)}</a><br><span style="color:${SM_QUIET};font-size:13px">${_smE(last)}</span></p>`;
    }
    return `<p style="margin:0 0 14px;white-space:pre-wrap">${_smE(p)}</p>`;
  });
  const sg = x.sign || null;
  if (sg && (sg.name || sg.org)){
    const sub = [sg.title, sg.name ? sg.org : ''].filter(Boolean).join(', ');
    html.push(`<p style="margin:4px 0 2px">${_smE(sg.bye || 'Kind regards,')}</p><p style="margin:0">${_smE(sg.name || sg.org)}${sub ? `<br><span style="color:${SM_QUIET}">${_smE(sub)}</span>` : ''}</p>`);
  }
  return _smDrawnShell(html.join(''));
}
/* THE REMINDER (Resend, and the unopened nudge). o = { sender, title, org, cName, code, ref, recName, link, expires,
   since, waiting: [clause], unopened } — days already in words */
function reminderMailOf(o){
  const x = o || {};
  const cName = shareMailNameOf(x) || x.cName || 'the agreement';
  const first = _smFirst(x.recName);
  const the = _smThe(cName, false, !!shareMailNameOf(x));
  const w = Array.isArray(x.waiting) ? x.waiting.filter(Boolean) : [];
  const paras = [];
  if (x.unopened) paras.push(`${x.sender || x.org || 'We'} shared ${the} with you${x.since ? ' on ' + x.since : ''}, and it has not been opened yet.`);
  else paras.push(`${_smThe(cName, true, !!shareMailNameOf(x))} has been with you${x.since ? ' since ' + x.since : ''}${w.length ? `, and ${w.length === 1 ? 'one answer waits' : w.length + ' answers wait'} on you: ${w.join(' and ')}.` : '.'}`);
  const L = smDrawnLetter({ hello: first ? `Dear ${first},` : 'Hello,', paras,
    link: { label: x.unopened ? 'Open it' : 'Open it and answer', url: x.link },
    after: [x.expires ? `The link works until ${x.expires}. If someone else should answer, reply to this email and say who.` : 'If someone else should answer, reply to this email and say who.'],
    sign: { name: x.sender, title: x.title, org: x.org } });
  return { subject: `${_smThe(cName, true, !!shareMailNameOf(x))} is waiting for you`, ...L };
}
/* THE ONE-TIME CODE, saying what it is for: opening the link, or confirming a signature (the page that asked
   knows which). Plain words in both looks; the drawn shape where the host passes `drawn`.
   o = { code, open, cName, sender, minutes, drawn } */
function codeMailOf(o){
  const x = o || {};
  const code = String(x.code || '');
  const min = Number(x.minutes) || 10;
  const what = x.cName ? `the ${String(x.cName)}` : 'the agreement';
  const lines = [`Your code is ${code}.`,
    x.open ? `It opens the link${x.sender ? ' ' + x.sender + ' sent you' : ''} about ${what}. It works for ${min} minutes.`
      : `It confirms it is you before your signature on ${what} is recorded. It works for ${min} minutes.`,
    'If you did not ask for a code, you can ignore this email. Nothing opens or is signed without it.'];
  const subject = x.open ? `Your code to open ${what}` : `Your signing code for ${what}`;
  if (!x.drawn) return { subject, body: lines.join('\n\n') };
  const html = _smDrawnShell(`<p style="margin:0 0 14px">Your code is <b style="font-size:20px;letter-spacing:.12em">${_smE(code)}</b></p>`
    + lines.slice(1).map(l => `<p style="margin:0 0 14px">${_smE(l)}</p>`).join(''));
  return { subject, body: lines.join('\n\n'), html };
}
const SHARE_MAIL_API = { smDrawnLetter, smTextLetterHtml, reminderMailOf, codeMailOf, linkAskMailOf, PASS_NOTE_MAX, passMailOf, SHARE_MAIL_NOTE_MAX, SHARE_SUBJECT_MAX, shareSubjectClean, shareMailNoteHead, shareMailNameOf, shareMailOf, shareWaTextOf, signerTurnMailOf,
  shareRoundOf, shareClauseParts, shareClauseSay, shareFigureOf, shareAnswersOf, smRoundSentence, SHARE_MAIL_KIND, SHARE_MAIL_CODE };
if (typeof window !== 'undefined') Object.assign(window, SHARE_MAIL_API);
if (typeof module !== 'undefined' && module.exports) module.exports = SHARE_MAIL_API;

/* ============================================================
   THE CHASE — A REMINDER ABOUT A PROMISE OF THEIRS, WRITTEN ONCE
   (round 23's gaps, 18 Oct 2026, the owner's "build all the gaps": Look on
   a chase shows the email whole — To, Subject, the body, signed by the
   person who sends it)
   ============================================================
   The Counter's Look draws the chase the other side will get, and POST
   /api/contracts/:id/chase mails it (srvChaseSend). One letter, two hosts,
   so the screen cannot promise one sentence while the inbox receives
   another. The words are the books' (mail_ob_chase_*): `t` is the host's
   translator for the RECIPIENT's language, and the days arrive already in
   words in that language. `dated` says whether the promise has a due day
   at all (an undated one has its own sentence); `soon` that the day has
   not come yet ("is due on", never "was due on"). `link` is the standing
   link they already hold (null where none: no line). The letter is signed
   by `sender`, the person pressing, for `party`, our company on this
   agreement (c.party, else the workspace) — as drawn; with nobody pressing
   the automated notice stands where the name would.
   o = { t, firm, dated, soon, vars:{ desc, name, id, due, first }, link, sender, party }
   AS DRAWN (round 23's gaps, second pass, 18 Oct 2026): "This is a reminder
   about the insurance certificate under our Supply agreement (MK-0368), which
   was due on 14 October. Could you send it, or let us know when it will
   come?" — a promise that is a THING is said as one and asked for
   (mail_ob_chase_thing_*, chaseWhatOf); one written as an ACT keeps its
   quotation marks and asks where it stands. The agreement is named as ours,
   unquoted; the day without its year inside the year (chaseDayWords). */
function chaseMailOf(o){
  const x = o || {};
  const t = typeof x.t === 'function' ? x.t : (k => k);
  const w = chaseWhatOf(x.vars && x.vars.desc);
  const v = { ...(x.vars || {}), about: w.thing ? t('mail_ob_chase_the', { noun: w.noun }) : String((x.vars && x.vars.desc) || '') };
  const firm = !!x.firm, soon = x.dated && x.soon ? '_soon' : '';
  /* every key written whole, so a search for one finds where it is said */
  const K = w.thing ? { at: 'mail_ob_chase_thing_line', soon: 'mail_ob_chase_thing_line_soon', none: 'mail_ob_chase_thing_line_nodate' }
    : { at: 'mail_ob_chase_line', soon: 'mail_ob_chase_line_soon', none: 'mail_ob_chase_line_nodate' };
  const line = firm ? t(x.dated ? 'mail_ob_chase_firm_line' + soon : 'mail_ob_chase_firm_line_nodate', v)
    : t(!x.dated ? K.none : soon ? K.soon : K.at, v);
  const link = x.link ? String(x.link) : null;
  const who = String(x.sender || '').trim();
  const parts = [{ k: 'hello', t: `${t('mail_hello')},` }, { k: 'say', t: line }];
  if (link) parts.push({ k: 'say', t: t('mail_ob_chase_open'), open: true }, { k: 'link', t: link });
  parts.push(who ? { k: 'sign', t: [who, String(x.party || '').trim()].filter(Boolean).join(', ') }
    : { k: 'foot', t: t('mail_automated_notice') });
  const body = `${parts[0].t}\n\n${line}` + (link ? `\n\n${t('mail_ob_chase_open')}\n${link}` : '') + `\n\n${parts[parts.length - 1].t}`;
  return { subject: t(firm ? 'mail_ob_chase_firm_subject' : 'mail_ob_chase_subject', v), parts, body };
}
/* WHAT IS LATE, IN THE LETTER'S OWN GRAMMAR (round 23's gaps, second pass):
   the drawing's row reads "Their insurance certificate is 5 days late." and
   its letter "a reminder about the insurance certificate". A promise written
   as a THING ("Insurance certificate", "the insurance certificate") is said
   as one — its article dropped, its first letter lowered unless the word is
   an acronym ("Q3 report", "ISO certificate") — so the row can say "Their …"
   and the letter "the …". One written as an ACT ("Deliver the Q3 stock
   report") cannot be theirs or be sent: it stays as typed. Read off the
   words, nothing rewritten in the record: { thing, noun, desc }. */
const CHASE_ACT_RE = /^(?:deliver|provide|send|submit|pay|give|notify|inform|maintain|keep|renew|return|complete|perform|procure|obtain|file|report|confirm|arrange|issue|supply|make|ensure|hold|invoice|share|publish|deposit|install|carry|conduct|train|review|update|register|attend|sign|execute|transfer|refund|remit|settle|furnish|produce|prepare|present|schedule|book|order|comply|leverera|skicka|betala|lämna|ge|meddela|upprätthålla|förnya|returnera|utföra|tillhandahålla|ordna|rapportera|bekräfta|underhålla|genomföra|teckna|inkomma|sända|uppdatera|granska|hålla|säkerställa)$/i;
function chaseWhatOf(desc){
  const d = String(desc || '').replace(/\s+/g, ' ').trim().replace(/[.;:,\s]+$/, '');
  if (!d) return { thing: false, noun: '', desc: '' };
  if (CHASE_ACT_RE.test(d.split(' ')[0].replace(/[^\p{L}-]/gu, ''))) return { thing: false, noun: '', desc: d };
  let n = d.replace(/^(?:the|a|an|their|our|its)\s+/i, '');
  if (!n) return { thing: false, noun: '', desc: d };
  if (/^\p{Lu}[\p{Ll}'’-]*$/u.test(n.split(' ')[0])) n = n.charAt(0).toLowerCase() + n.slice(1);
  return { thing: true, noun: n, desc: d };
}
/* THE DAY IN WORDS, IN THE READER'S LANGUAGE — one reading for the screen and
   the inbox: a calendar day read as that day (UTC, so no time zone moves it),
   "14 October" inside the year it is written in, "14 October 2027" outside
   it; anything unreadable left as written. `today` is the writer's ISO day. */
function chaseDayWords(v, lang, today){
  const iso = String(v || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return v || '';
  const sameYear = String(today || '').slice(0, 4) === iso.slice(0, 4);
  try { return new Date(iso + 'T00:00:00Z').toLocaleDateString(lang === 'sv' ? 'sv-SE' : 'en-GB',
    Object.assign({ day: 'numeric', month: 'long', timeZone: 'UTC' }, sameYear ? {} : { year: 'numeric' })); } catch (_){ globalThis.hatiQuiet?.('sharemail:chaseDayWords', _); return iso; }
}
const CHASE_MAIL_API = { chaseMailOf, chaseWhatOf, chaseDayWords, CHASE_ACT_RE };
if (typeof window !== 'undefined') Object.assign(window, CHASE_MAIL_API);
if (typeof module !== 'undefined' && module.exports) Object.assign(module.exports, CHASE_MAIL_API);
