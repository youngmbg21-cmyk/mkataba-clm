/* ============================================================
   COPILOT DOES THE WORK — "COPILOT PREPARES, YOU PRESS"
   (Young, 7 Oct 2026: "Create a proposal for agents doing work like sending
   contracts to colleagues ... by just asking copilot"; then "I should be able
   to type @ and names of people begin to appear and then I can choose a
   person and say send this contract number and add a note"; then "You should
   be able to draft a contract from here as well. Just say what you want and
   the suitable options appear"; then "Build all the ideas".)
   ============================================================
   The Copilot ask box (#igd-input, on the Board and on the Paper) gains:
   - @ — a list of people that narrows as you type; # — the same for contracts.
     A chosen one becomes a name in the box that Copilot never has to guess.
   - SEND: "send #MK-447 to @Jane Mwangi … note: …" answers with a CARD in the
     panel — the contract, the person, the note — and ONE Send button. The
     press is POST /api/contracts/:id/pass (the address is the person's own,
     resolved by the server, never typed); what happened is said honestly
     (sent / in the outbox / refused, with why); a real send writes a History
     line "(asked Copilot)".
   - DRAFT: "draft a supply agreement with Bredo …" answers with what Copilot
     understood and the suitable starting points (see caDraft*).
   READING NEVER SPENDS: both are read here, with no model call. Anything else
   in the box goes on to Copilot exactly as before.
   NOTHING LEAVES THE BUILDING WITHOUT A PRESS: the card prepares; Send sends.
   ============================================================ */

const CA_PICK_MAX = 6;            // rows the @ / # list draws; the rest are narrowed by typing
const CA_NOTE_MAX = 2000;         // the note the server keeps: the pass route's own cap, PASS_NOTE_MAX (js/sharemail.js)
const CA_SEND_RE = /^\s*(?:please\s+)?(?:send|share|pass|forward|give)\b/i;
const CA_NOTE_RE = /\b(?:note|message|saying|and say|tell (?:him|her|them))\s*[:\-–—]?\s*/i;

/* ---- WHO MAY BE CHOSEN ----
   Colleagues are the workspace's own people (getUsers — the same list the
   negotiation notes tag from), less the reader; the person on the open
   contract's other side is offered too and marked, because sending to the
   other side has its own door (the send screen) — choosing them says so. */
function caPeople(c){
  const me = (typeof currentUser === 'function') ? currentUser() : null;
  let users = [];
  try { users = (typeof getUsers === 'function' ? getUsers() : []) || []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caPeople', _); users = []; }
  const out = users.filter(u => u && u.name && (!me || String(u.id) !== String(me.id)))
    .map(u => ({ kind: 'colleague', id: String(u.id), name: String(u.name), email: String(u.email || ''),
      sub: [u.title || u.jobTitle || '', u.role ? ((typeof roleName === 'function') ? roleName(u.role) : u.role) : ''].filter(Boolean)[0] || '' }));
  const cp = c && String(c.counterpartyName || c.counterpartyContact || '').trim();
  if (cp && !out.some(p => p.name.toLowerCase() === cp.toLowerCase()))
    out.push({ kind: 'theirs', id: '', name: cp, email: String(c.counterpartyEmail || ''), sub: String(c.counterparty || '') });
  return out;
}
/* WHO CAN OPEN IT (owner picked "The Send Screen", 20 Oct 2026: "People who
   can open MK-451", one who cannot greyed with the reason): a colleague whose
   streams leave the contract out is offered greyed, never hidden — the
   browser's reading (canAccessFolder) is cosmetics; the pass route refuses it
   too (no-access). `why` is the sentence; empty when they can. */
function caPeopleFor(c){
  const ref = c ? caRef(c) : '';
  return caPeople(c).map(p => {
    /* A VIEWER CANNOT ANSWER A HAND-OFF (Deep Check R1-6; owner, 29 Nov 2026: "grey Viewers out"): every list here
       ends in a pass (Jambo's @ send, the Send screen's "a colleague", the Handover pack's To), which the server
       refuses a Viewer — offered greyed with the reason, never live */
    if (p.kind === 'colleague' && typeof mayActOn === 'function' && typeof getUsers === 'function'){
      let v = null; try { v = (getUsers() || []).find(x => x && String(x.id) === p.id) || null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caPeopleFor (1)', _); v = null; }
      if (v && !mayActOn(null, v)) return Object.assign({}, p, { why: _caT('ca_is_viewer') });
    }
    if (p.kind !== 'colleague' || !c || !c.folder || typeof canAccessFolder !== 'function' || typeof getUsers !== 'function') return p;
    let u = null; try { u = (getUsers() || []).find(x => x && String(x.id) === p.id) || null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caPeopleFor (2)', _); u = null; }
    let ok = true; try { ok = !u || canAccessFolder(c.folder, u); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caPeopleFor (3)', _); ok = true; }
    if (ok) return p;
    /* a stream with no name of its own reads as a dash: the shorter sentence then */
    const stream = String((typeof streamLabel === 'function') ? streamLabel(c.folder) : '').replace(/^[\s—–-]+$/, '');
    return Object.assign({}, p, { why: _caT(stream ? 'ca_cannot_open_in' : 'ca_cannot_open', { ref, stream }) });
  });
}
function caContracts(){
  const cs = (typeof state !== 'undefined' && state && Array.isArray(state.contracts)) ? state.contracts : [];
  return cs.filter(c => c && !c.archived && c.status !== 'Declined');
}
function caRef(c){ return (typeof contractRef === 'function') ? contractRef(c) : (c && c.id) || ''; }
/* A CONTRACT NUMBER IN ANY FORM (owner, 15 Oct 2026: "mk 450" was answered
   "no contract MK-450", though it exists): "mk 450", "mk450", "#MK-450" and
   "contract 450" are written as the contract's own reference, but only where a
   contract the reader can see carries it — "in 2026" stays words, and a number
   nobody can see is left as typed for the honest "not one you can see". The
   ONE normaliser, read by Jambo's words (caActOf) and the Board's (hbParse). */
/* A NUMBER WRITTEN WITH ITS ZEROS IS THE SAME NUMBER (owner, 19 Oct 2026:
   "do what the user asks in plain language"): "mk 377" is MK-0377 where the
   book numbers it so — the letters and the number, the zeros in front let go */
const caRefCanon = s => String(s || '').toUpperCase().replace(/-0+(?=\d)/, '-');
const caRefNum = s => String(s || '').replace(/^\D+/, '').replace(/^0+(?=\d)/, '');
function caRefFix(q){
  const cs = ((typeof state !== 'undefined' && state && Array.isArray(state.contracts)) ? state.contracts : []).filter(c => c && !c.archived);
  /* the zeros let go where the one rule is loaded (caRefCanon, caRefNum); the plain reading where it is not */
  const canon = (typeof caRefCanon === 'function') ? caRefCanon : (v => String(v || '').toUpperCase());
  const num = (typeof caRefNum === 'function') ? caRefNum : (v => String(v || '').replace(/^\D+/, ''));
  const find = cand => cs.find(x => String(caRef(x)).toUpperCase() === cand || String(x.id).toUpperCase() === cand)
    || cs.find(x => canon(caRef(x)) === canon(cand) || canon(x.id) === canon(cand));
  /* the letters may run into the number ("mkB2"): every split is tried */
  const fit = (a, b) => { const w = (a + b).toUpperCase(); for (const k of [a.length, 2, 3, 4]){ const c = k < w.length && find(w.slice(0, k) + '-' + w.slice(k)); if (c) return c; } return null; };
  let s = String(q || '').replace(/#?\b([A-Za-z]{2,4})([- ]?)([A-Za-z0-9]*\d[A-Za-z0-9]*)\b/g, (m0, a, sep, b) => {
    const c = fit(a, b); if (c) return caRef(c);
    /* "open mkB2": the word before is not the letters — the number may stand alone */
    const t = sep === ' ' && /^([A-Za-z]{2,4})([A-Za-z0-9]*\d[A-Za-z0-9]*)$/.exec(b); const c2 = t && fit(t[1], t[2]);
    return c2 ? a + sep + caRef(c2) : m0;
  });
  s = s.replace(/\b(?:contract|agreement|avtal(?:et)?)\s+(?:no\.?\s*|number\s+|nr\.?\s*)?#?(\d+)\b/gi, (m0, n) => {
    const hits = cs.filter(x => num(caRef(x)) === num(n));
    return hits.length === 1 ? caRef(hits[0]) : m0;
  });
  /* the number on its own ("352", the owner's iPad, 15 Oct 2026, drew a chart
     titled "352"): it is the one contract it numbers, when there is one */
  s = s.replace(/^\s*#?(\d+)\s*$/, (m0, n) => {
    const hits = cs.filter(x => num(caRef(x)) === num(n));
    return hits.length === 1 ? caRef(hits[0]) : m0;
  });
  return s;
}
/* EVERY NUMBER IN AN ANSWER IS A LINK (owner, 15 Oct 2026): after a feed is
   painted, a contract reference in an answer — drawn by refHtml or written as
   words by the model — becomes a press that opens that contract on Home
   (regOpenContract, the Contracts place's own door). Only a reference a
   contract the reader can see carries; the reader's own words stay words. */
const CA_REF_RE = /\b[A-Z]{2,4}-[A-Z0-9]*\d[A-Z0-9]*\b/g;
function caRefLinkPaint(root){
  if (!root || typeof document === 'undefined' || !root.querySelectorAll) return;
  const cs = ((typeof state !== 'undefined' && state && Array.isArray(state.contracts)) ? state.contracts : []).filter(c => c && !c.archived);
  if (!cs.length) return;
  const by = new Map(); cs.forEach(c => { by.set(String(caRef(c)).toUpperCase(), c.id); by.set(String(c.id).toUpperCase(), c.id); });
  const mark = (el, id) => { el.setAttribute('data-ref-open', id); el.setAttribute('role', 'link'); el.tabIndex = 0; el.classList.add('is-link'); };
  root.querySelectorAll('.hati-ref:not([data-ref-open])').forEach(el => { const id = by.get(el.textContent.trim().toUpperCase()); if (id) mark(el, id); });
  root.querySelectorAll('.ai-bub:not(.ig-bub-me)').forEach(bub => {
    const walk = document.createTreeWalker(bub, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.parentElement && n.parentElement.closest('a, button, code, textarea, input, .hati-ref, [data-ref-open]')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; let n; while ((n = walk.nextNode())) if (CA_REF_RE.test(n.nodeValue)){ CA_REF_RE.lastIndex = 0; nodes.push(n); }
    nodes.forEach(t => {
      const txt = t.nodeValue; const frag = document.createDocumentFragment(); let at = 0, m, hit = false;
      CA_REF_RE.lastIndex = 0;
      while ((m = CA_REF_RE.exec(txt))){
        const id = by.get(m[0].toUpperCase()); if (!id) continue;
        hit = true; frag.appendChild(document.createTextNode(txt.slice(at, m.index)));
        const sp = document.createElement('span'); sp.className = 'hati-ref'; sp.textContent = m[0]; mark(sp, id); frag.appendChild(sp);
        at = m.index + m[0].length;
      }
      if (!hit) return;
      frag.appendChild(document.createTextNode(txt.slice(at)));
      t.parentNode.replaceChild(frag, t);
    });
  });
}
function caRefOpen(id){
  if (!id) return;
  if (typeof regOpenContract === 'function') return regOpenContract(id);
  if (typeof openWorkspace === 'function') openWorkspace(id);
}
if (typeof document !== 'undefined'){
  document.addEventListener('click', e => {
    const el = e.target && e.target.closest ? e.target.closest('[data-ref-open]') : null; if (!el) return;
    e.preventDefault(); caRefOpen(el.getAttribute('data-ref-open'));
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target && e.target.closest ? e.target.closest('[data-ref-open]') : null; if (!el) return;
    e.preventDefault(); caRefOpen(el.getAttribute('data-ref-open'));
  });
}
/* The contract the panel is ABOUT, when there is one: the paper that is up. */
function caOpenContract(){
  try {
    const p = (typeof intel !== 'undefined' && intel) ? intel.paper : null;
    return p && typeof getContract === 'function' ? getContract(p.id) || null : null;
  } catch (_){ globalThis.hatiQuiet?.('copilotacts:caOpenContract', _); return null; }
}
const _caE = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const _caT = (k, v) => (typeof i18t === 'function') ? i18t(k, v) : k;

/* ---- WHAT IS BEING TYPED AFTER @ OR # ----
   The word from the last @ or # before the caret, up to the caret; a name has
   spaces in it, so the query runs to the caret (at most 40 letters). */
function caTokenAt(text, caret){
  const t = String(text || '').slice(0, caret == null ? undefined : caret);
  const m = t.match(/(^|\s)([@#])([^@#\n]{0,40})$/);
  if (!m) return null;
  return { sigil: m[2], q: m[3], start: t.length - m[3].length - 1 };
}
function caMatches(sigil, q, c){
  const t = String(q || '').trim().toLowerCase();
  if (sigil === '@'){
    const all = caPeopleFor(c);
    return all.filter(p => !t || p.name.toLowerCase().split(/\s+/).some(w => w.startsWith(t)) || p.name.toLowerCase().startsWith(t));
  }
  const open = caOpenContract();
  const all = caContracts();
  const hit = all.filter(x => !t || [caRef(x), x.name, x.counterparty].some(v => String(v || '').toLowerCase().includes(t)));
  /* on the Paper, # starts on the contract that is open */
  if (open) hit.sort((a, b) => (b.id === open.id) - (a.id === open.id));
  return hit;
}

/* ---- THE LIST ABOVE THE BOX ---- */
let _caPop = null;   // { sigil, q, start, rows, on }
/* ONE ROW FOR A PERSON, wherever a person is picked (Jambo's @ list, the
   send screen's "a colleague"): the clothes follow the builder. `attr` is the
   press's data attribute; a greyed row carries its reason and no press. */
function caPersonRowHtml(r, i, on, attr){
  const off = !!r.why;
  return `<div class="ca-opt${on ? ' on' : ''}${off ? ' is-off' : ''}" role="option" aria-selected="${on}"${off ? ' aria-disabled="true"' : ''} ${attr || 'data-ca-pick'}="${i}">
        <span class="av" aria-hidden="true">${_caE(r.name.split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase())}</span>
        <span class="who"><b>${_caE(r.name)}</b><small>${_caE(off ? r.why : [r.sub, r.email].filter(Boolean).join(' · '))}</small></span>
        <em>${_caE(off ? '' : _caT(r.kind === 'theirs' ? 'ca_on_contract' : 'ca_colleague'))}</em></div>`;
}
function caPopHtml(P){
  const rows = P.rows.slice(0, CA_PICK_MAX);
  const open = P.sigil === '@' ? caOpenContract() : null;
  const head = open ? _caT('ca_pop_people_on', { ref: caRef(open) }) : _caT(P.sigil === '@' ? 'ca_pop_people' : 'ca_pop_contracts', { q: P.q });
  const body = rows.length ? rows.map((r, i) => P.sigil === '@'
    ? caPersonRowHtml(r, i, i === P.on)
    : `<div class="ca-opt${i === P.on ? ' on' : ''}" role="option" aria-selected="${i === P.on}" data-ca-pick="${i}">
        <span class="ref hati-ref">${_caE(caRef(r))}</span>
        <span class="who"><b>${_caE(r.name || '')}</b><small>${_caE([r.counterparty, (typeof statusLabel === 'function') ? statusLabel(r.status) : r.status].filter(Boolean).join(' · '))}</small></span><em></em></div>`).join('')
    : `<p class="ca-none">${_caE(_caT('ca_pop_none'))}</p>`;
  const more = P.rows.length > rows.length ? `<p class="ca-hint">${_caE(_caT('ca_pop_more', { k: rows.length, n: P.rows.length }))}</p>` : '';
  return `<h5>${_caE(head)}</h5><div role="listbox">${body}</div>${more}<p class="ca-hint">${_caE(_caT('ca_pop_keys'))}</p>`;
}
function caPopClose(){
  _caPop = null;
  const el = document.getElementById('ca-pop'); if (el) el.remove();
}
function caPopPaint(inp){
  const dock = document.getElementById('ig-dock'); if (!dock || !_caPop) return;
  let el = document.getElementById('ca-pop');
  if (!el){ el = document.createElement('div'); el.id = 'ca-pop'; el.className = 'ca-pop'; dock.appendChild(el); }
  el.innerHTML = caPopHtml(_caPop);
  /* it sits just above the box, inside the panel, never over the paper */
  const box = inp && inp.parentElement;
  if (box){ const r = box.getBoundingClientRect(), d = dock.getBoundingClientRect(); el.style.bottom = Math.max(8, d.bottom - r.top + 6) + 'px'; }
}
function caPopRead(inp){
  const tok = caTokenAt(inp.value, inp.selectionStart);
  if (!tok){ caPopClose(); return; }
  const rows = caMatches(tok.sigil, tok.q, caOpenContract());
  /* the light starts on the first row that can be chosen (a greyed one cannot) */
  const first = rows.slice(0, CA_PICK_MAX).findIndex(r => !r.why);
  _caPop = { sigil: tok.sigil, q: tok.q, start: tok.start, rows, on: Math.max(0, first) };
  caPopPaint(inp);
}
/* A choice replaces "@Ja" with "@Jane Mwangi " and remembers who that is. */
const _caChosen = new Map();   // "@Jane Mwangi" / "#MK-447" -> { kind, id, name }
function caChoose(inp, i){
  const P = _caPop; if (!P) return;
  const r = P.rows[i]; if (!r || r.why) return;
  const label = P.sigil === '@' ? '@' + r.name : '#' + caRef(r);
  _caChosen.set(label, P.sigil === '@' ? { kind: r.kind, id: r.id, name: r.name } : { kind: 'contract', id: r.id, name: caRef(r) });
  const v = inp.value, caret = inp.selectionStart;
  inp.value = v.slice(0, P.start) + label + ' ' + v.slice(caret);
  const at = P.start + label.length + 1;
  try { inp.setSelectionRange(at, at); inp.focus(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caChoose (1)', _);}
  if (typeof chatFieldGrow === 'function') try { chatFieldGrow(inp); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caChoose (2)', _);}
  caPopClose();
}

/* ---- THE BOX'S KEYS AND WORDS, delegated at module load (the dock is
   rebuilt on every answer; a listener armed once resolves the LIVE box). The
   keydown is CAPTURED so Enter chooses from the list instead of asking. */
if (typeof document !== 'undefined' && !document._caWired){
  document._caWired = true;
  document.addEventListener('input', e => {
    const t = e.target; if (!t || t.id !== 'igd-input') return;
    if (!String(t.value || '').trim()) _caChosen.clear();
    caPopRead(t);
  });
  document.addEventListener('keydown', e => {
    const t = e.target; if (!t || t.id !== 'igd-input' || !_caPop) return;
    const n = Math.min(_caPop.rows.length, CA_PICK_MAX);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){
      if (!n) return;
      e.preventDefault(); e.stopPropagation();
      _caPop.on = (_caPop.on + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; caPopPaint(t); return;
    }
    if ((e.key === 'Enter' || e.key === 'Tab') && n){ e.preventDefault(); e.stopPropagation(); caChoose(t, _caPop.on); return; }
    if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); caPopClose(); }
  }, true);
  document.addEventListener('mousedown', e => {
    const o = e.target && e.target.closest ? e.target.closest('[data-ca-pick]') : null;
    if (o){ e.preventDefault(); const inp = document.getElementById('igd-input'); if (inp) caChoose(inp, Number(o.getAttribute('data-ca-pick'))); return; }
    if (_caPop && !(e.target && e.target.closest && e.target.closest('#ca-pop, #igd-input'))) caPopClose();
  });
  /* the card's presses, read off the element at press time */
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-ca-act]') : null; if (!b) return;
    e.preventDefault();
    Promise.resolve(caCardPress(Number(b.getAttribute('data-ca-turn')), b.getAttribute('data-ca-act'), b)).catch(err => globalThis.hatiQuiet?.('copilotacts:load (1)', err));
  });
}

/* ---- READING WHAT WAS ASKED (no model) ----
   SEND: a send verb, a chosen colleague, and a contract (a chosen #, a typed
   reference, or the paper that is up). The note is what follows "note:" (or
   "saying", "message"); "for review" is kept as the purpose. */
function caFindContract(q){
  q = caRefFix(q);
  for (const [label, v] of _caChosen) if (v.kind === 'contract' && q.includes(label)){ const c = (typeof getContract === 'function') ? getContract(v.id) : null; if (c) return c; }
  const m = String(q).match(/\b([A-Z]{2,4}-[A-Z0-9]+)\b/);
  if (m){ const c = caContracts().find(x => caRef(x).toUpperCase() === m[1].toUpperCase() || String(x.id).toUpperCase() === m[1].toUpperCase()); if (c) return c; }
  return caOpenContract();
}
function caFindPerson(q){
  for (const [label, v] of _caChosen) if ((v.kind === 'colleague' || v.kind === 'theirs') && q.includes(label)) return v;
  /* an @Name typed in full without choosing it from the list still counts —
     but only when it names exactly one person */
  const m = String(q).match(/@([A-Za-zÀ-ÿ'’.\- ]{2,40})/);
  if (!m) return null;
  const words = m[1].trim().toLowerCase();
  const hits = caPeople(caOpenContract()).filter(p => words.startsWith(p.name.toLowerCase()) || p.name.toLowerCase() === words);
  return hits.length === 1 ? { kind: hits[0].kind, id: hits[0].id, name: hits[0].name } : null;
}
function caNoteOf(q){
  const m = String(q).match(CA_NOTE_RE);
  if (!m) return '';
  return String(q).slice(m.index + m[0].length).trim().replace(/^["“]|["”]$/g, '').slice(0, CA_NOTE_MAX);
}
/* "SEND THE ABOVE SUMMARY TO @YOUNG" (owner picked "The Send Screen", 20 Oct
   2026): what Jambo said last becomes the note, and the ONE send screen opens
   as "a colleague" with the person and the note filled in. Nothing is sent
   here; the screen's Send by email is the press (POST …/pass, caPassSend). */
const CA_SUMMARY_RE = /\b(?:summary|summari[sz]e|recap|the above|above|this answer|that answer|your answer|what you (?:said|wrote|found)|sammanfattning(?:en)?|ovan)\b/i;
function caSummaryText(before){
  let H = []; try { H = intel.history || []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caSummaryText', _); H = []; }
  const end = Number.isInteger(before) ? before : H.length;
  for (let k = end - 1; k >= 0; k--){
    const m = H[k];
    if (!m || m.role !== 'assistant' || m.err || m.act || !m.text) continue;
    if (typeof document === 'undefined') return String(m.text);
    const d = document.createElement('div'); d.innerHTML = String(m.text);
    d.querySelectorAll('li').forEach(li => { li.insertBefore(document.createTextNode('- '), li.firstChild); li.appendChild(document.createTextNode('\n')); });
    d.querySelectorAll('p, div, ul, ol, br').forEach(el => el.appendChild(document.createTextNode('\n')));
    const t = String(d.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (t) return t;
  }
  return '';
}
/* "WRITE AN EMAIL TO YOUNG SUMMARISING THE ABOVE" is the same ask in other words (21 Oct 2026: the model
   answered it "Email drafted above…" with no email anywhere): it opens the ONE send screen, never the model */
const CA_WRITE_MAIL_RE = /^\s*(?:please\s+)?(?:(?:write|draft|compose|prepare)\s+(?:an?\s+|the\s+)?(?:e-?mail|mail|message|note)|e-?mail)\b/i;
/* "@<your own name>": you are never in your own list, so it is said, not taken for nobody */
function caNamesMe(q){
  const me = (typeof currentUser === 'function') ? currentUser() : null;
  const m = String(q).match(/@([A-Za-zÀ-ÿ'’.\- ]{2,40})/);
  return !!(me && me.name && m && m[1].trim().toLowerCase().startsWith(String(me.name).toLowerCase()));
}
function caFindPersonNamed(q){
  const m = String(q).match(/\bto\s+([A-Za-zÀ-ÿ'’.\-]{2,40})/i); if (!m) return null;
  const w = m[1].toLowerCase();
  const hits = caPeople(caOpenContract()).filter(p => p.name.toLowerCase() === w || p.name.toLowerCase().split(/\s+/)[0] === w);
  return hits.length === 1 ? { kind: hits[0].kind, id: hits[0].id, name: hits[0].name } : null;
}
function caReadSend(q){
  const mail = CA_WRITE_MAIL_RE.test(q) && CA_SUMMARY_RE.test(q);
  if (!mail && (!CA_SEND_RE.test(q) || !/@/.test(q))) return null;
  const person = caFindPerson(q) || (mail ? caFindPersonNamed(q) : null);
  const c = caFindContract(q);
  const a = { kind: 'send', person, cid: c ? c.id : null, note: caNoteOf(q), review: /\breview\b/i.test(q), state: 'ready' };
  if (!person) a.self = caNamesMe(q);
  if (CA_SUMMARY_RE.test(q) && !a.note){
    a.screen = true; a.note = caSummaryText();
    if (person && person.kind === 'colleague' && c && a.note && !caSendBlock(a)) caActLater(a, () => caSummaryOpen(a));
  } else if (person && person.kind === 'colleague' && c && caChosenForScreen(q, c) && !caSendBlock(a)){
    /* SHARE INSIDE THE COMPANY ends on the send screen, as the other side's send does: the colleague
       in To, "a colleague" as Sent as, the typed note (if any) as the note */
    a.screen = true; a.share = true;
    /* the words are read more than once in one ask; only the last reading (the one kept) opens it */
    _caShareRead = a;
    caActLater(a, () => { if (_caShareRead !== a) return; _caShareRead = null; _caShareIn = null; caSummaryOpen(a); });
  }
  return a;
}
/* A READING OPENS NOTHING UNTIL IT IS KEPT (22 Nov 2026, bug log): a reader only READS; what its act opens (the send
   screen, the draft) is held on the act, out of sight of any copy, and runs once caActOf has decided to keep it. A
   reading caActOf drops (a question answered by Jambo, another contract named) and a check that only asks whether the
   words are taken (caTakesWords) open nothing. */
function caActLater(a, fn){ try { Object.defineProperty(a, '_open', { value: fn, enumerable: false, configurable: true, writable: true }); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caActLater', _); /* kept bare */ } return a; }
function caActGo(r){
  if (r && typeof r._open === 'function'){ const fn = r._open; r._open = null; setTimeout(fn, 0); }
  return r;
}
/* the contract the share card's "Share inside the company" put in the box (kept apart from
   _caChosen, which the box clears as it sends); let go once the screen opens */
let _caShareIn = null, _caShareRead = null;
function caChosenForScreen(q, c){
  return !!_caShareIn && _caShareIn === c.id;
}
/* the screen, opened on "a colleague" with Jambo's words as the note; the
   turn that asked is told what the press did (caScreenSent) */
function caSummaryOpen(a){
  const c = a && a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  if (!c || typeof openShareModal !== 'function') return false;
  Promise.resolve(openShareModal(c, { purpose: 'colleague', colleagues: [{ id: a.person.id, name: a.person.name }], note: a.note, fromJambo: !a.share, review: !!a.review,
    onColleagueSent: r => caScreenSent(a, r) })).catch(err => globalThis.hatiQuiet?.('copilotacts:caSummaryOpen (1)', err));
  /* AS DRAWN: beside the screen, Jambo's conversation stays in front (his
     line saying the screen is open); "Before you send" is one tab away */
  if (typeof pdTalkReopen === 'function') try { pdTalkReopen(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caSummaryOpen (2)', _);}
  return true;
}
function caScreenSent(a, r){
  if (!a || !r) return;
  a.state = r.state; a.why = r.why || ''; a.sentTo = r.names || (a.person ? a.person.name : '');
  try { a.at = new Date().toLocaleTimeString((typeof langLocale === 'function') ? langLocale() : undefined, { hour: '2-digit', minute: '2-digit' }); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caScreenSent (1)', _); a.at = ''; }
  /* AS DRAWN: the screen gone, his conversation is in front with what went */
  if (typeof pdTalkReopen === 'function') try { pdTalkReopen(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caScreenSent (2)', _);}
  if (typeof renderIntelDock === 'function') renderIntelDock();
}
/* ONE PRESS, BOTH DOORS: Jambo's send card and the send screen's "a colleague"
   send through here — the pass route, the server's ask and History line taken
   onto the copy on screen, the outcome said in one word (sent · outbox ·
   asked · mailfail · failed) and one sentence. o = { review, fromJambo, door } */
async function caPassSend(c, person, note, o){
  const x = o || {};
  let r = null;
  try { r = await api('contracts/' + encodeURIComponent(c.id) + '/pass', 'POST', { memberId: person.id, note: note || '', review: !!x.review, fromJambo: !!x.fromJambo, door: x.door || 'jambo', what: x.what || undefined }); }
  catch (e){ const why = (e && e.message) || String(e); return { state: 'failed', why, said: why }; }
  let state, why = '';
  if (!r || !r.asked){ state = 'failed'; why = _caT('ca_failed', { who: person.name }); }
  else if (r.emailSent) state = 'sent';
  else if (!r.told) state = 'asked';
  else if (!r.emailConfigured) state = 'outbox';
  else { state = 'mailfail'; why = r.emailError || ''; }
  const live = (typeof getContract === 'function' && getContract(c.id)) || c;
  if (r && Array.isArray(r.asks)) live.asks = (typeof asksTakeServer === 'function') ? asksTakeServer(live.asks, r.asks) : r.asks;
  if (r && r.audit && Array.isArray(live.audit)) live.audit = live.audit.concat([r.audit]);
  const said = state === 'sent' ? _caT('ca_sent', { who: person.name })
    : state === 'asked' ? _caT('ca_no_address', { who: person.name })
    : state === 'outbox' ? _caT('ca_outbox', { who: person.name })
    : state === 'mailfail' ? _caT('ca_mail_failed', { who: person.name, why })
    : why;
  return { state, why, said };
}
/* THE ONE ENTRY intelAsk calls before anything else: an act Copilot can
   prepare from the words alone, or null (and the question goes on as before). */
function caActOf(q){
  const t = caRefFix(String(q || '').trim()); if (!t) return null;
  const r = caActRead(t);
  /* "the drafts in distribution" are contracts at the draft stage, never a new one to write */
  if (r && r.kind === 'go' && r.place === 'draft' && /\b(drafts|utkasten)\b/i.test(t)) return null;
  if (!r || !caAiFirst()) return caActGo(r);
  /* "the big one", "the draft": too little to act on — Jambo asks which (stage 3c) */
  if (CA_VAGUE_RE.test(t)) return null;
  /* AI FIRST (stage 3b): a question ("which…", "how many…", "vilka…") is answered, not met with a door or a
     card read off one of its words; sending and drafting stay the readers' own */
  /* "how do I get them to sign?" asks for the way to do a thing: the task's own card answers it, free */
  /* …and a named door that is itself a question ("what is still open on MK-J2": the deal's open points) is that door,
     never a guess (stage 3d; copilot-jobs 2a) */
  /* …and a question that IS one of a place's own phrases, read word for word ("what's next", "what can you do",
     "vad nu"), is that card: nothing in it is guessed (next-step-chips 2) */
  const ownPhrase = () => { try { const p = caPlaceOf(t); return !!(p && r.kind === 'go' && p.place === r.place); } catch (_){ globalThis.hatiQuiet?.('copilotacts:ownPhrase', _); return false; } };
  if (CA_WH_Q.test(t) && !/^\s*(how (do|can|should) (i|we)|hur (gör|kan) (jag|vi))\b/i.test(t) && !['send', 'draft', 'door'].includes(r.kind) && !(r.kind === 'go' && !r.cid && CA_WH_WORKLISTS.includes(r.place)) && !ownPhrase()) return null;
  /* …and an act read for the contract open beside the reader is not done when the words name ANOTHER one
     ("make an amendment to the Westlands lease" with the courier contract open) */
  /* (a colleague picked with @ is a person, never another contract's name: "@Unrestricted Legal" holds "legal") */
  if (r.cid && typeof igAsksOtherThan === 'function'){ let other = false;
    const pn = (r.person && r.person.name) ? String(r.person.name) : '';
    const tw = pn ? t.replace(new RegExp('@?' + pn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), ' ') : t;
    try { other = igAsksOtherThan(tw, r.cid); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caActOf', _); other = false; } if (other) return null; }
  return caActGo(r);
}
/* a question whose answer IS a worklist ("what is waiting for my approval") still opens it: answered where the list is */
const CA_VAGUE_RE = /^\s*(?:the|that|this)\s+(?:(?:big|biggest|small|new|old|latest|last|first|other|main|usual)\s+)?(?:one|draft|thing|deal|contract|agreement)\s*$/i;
const CA_WH_WORKLISTS = ['approvals', 'needs', 'requests', 'oblig', 'expiring', 'contracts', 'negotiations', 'calendar'];
const CA_WH_Q = /^\s*(which|what|whats|who|whos|whom|whose|when|why|how (many|much|long|often|do|does|can)|does|do|did|is|are|can|could|should|vilk\w*|vad|vem|när|varför|hur)\b/i;
function caActRead(t){
  const send = caReadSend(t); if (send) return send;
  const job = caReadJob(t); if (job) return job;
  const door = caReadDoor(t); if (door) return door;
  /* a place word reads only what no older reading takes ("show obligations"
     stays the list card; "obligations" alone goes there) */
  const go = caReadPlace(t); if (go) return go;
  /* THE MAP OVERRULES ONE WORD (owner, 22 Oct 2026): a Menu row read off a
     single word gives way where the map is sure of another task */
  const menu = caReadMenu(t); if (menu) return (CA_MENU_LOOSE.includes(menu.menu) && typeof jmOverrules === 'function' && jmOverrules(t, menu)) || menu;
  if (typeof caReadDraft === 'function'){ const d = caReadDraft(t); if (d) return caActLater(d, () => { Promise.resolve(caDraftRun(d)).catch(err => globalThis.hatiQuiet?.('copilotacts:caActRead', err)); }); }
  /* JAMBO'S MAP (18 Oct 2026, js/jambomap.js): last of all, a sentence in
     everyday words ("where are the contracts ending soon?") reaches the same
     doors as the exact words; what it does not know goes on to the model */
  /* a bare word or two ("approval") keeps its "which did you mean?" card; a sentence's close match is Jambo's */
  /* …and a close match that STARTS WORK ("upload a contract") keeps its card, where it can be pressed (JM_STARTS_WORK) */
  if (typeof jmRead === 'function'){ const m = jmRead(t); if (m) return (m.kind === 'map' && caAiFirst() && t.trim().split(/\s+/).length >= 3
    && !((m.picks || []).some(k => typeof JM_STARTS_WORK !== 'undefined' && JM_STARTS_WORK.has(k)))) ? null : m; }
  return null;
}
/* A COUNT SAYS WHICH (stage 3b): a short list a free reading counted ("with Navira Supermarkets: 2") shows
   those contracts under the line, as their source; a long one is its page's */
const CA_ANSWER_IDS_MAX = 6;
function caAnswerIds(a){
  const ids = (a && a.nav && a.nav.k === 'contracts' && Array.isArray(a.nav.ids)) ? a.nav.ids
    : (a && a.narrow && Array.isArray(a.narrow.ids)) ? a.narrow.ids : null;
  return (ids && ids.length && ids.length <= CA_ANSWER_IDS_MAX) ? { cardIds: ids.slice() } : {};
}
/* AI FIRST (Jambo works like Copilot, stage 3, 22 Oct 2026): a free reading that is only a guess ("which of
   these did you mean", the map's close matches) gives way to Jambo wherever he can answer; with no engine
   the free reading stays, so nothing is ever left with no answer at all */
function caAiFirst(){ try { return typeof copilotAvailable === 'function' && !!copilotAvailable(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caAiFirst', _); return false; } }

/* ---- THE SEND CARD ---- */
function caSendBlock(a){
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  if (!a.person) return { why: _caT(a.self ? 'ca_send_self' : 'ca_send_who'), fix: '' };
  if (!c) return { why: _caT('ca_send_which'), fix: '' };
  if (a.person.kind === 'theirs') return { why: _caT('ca_send_theirs', { who: a.person.name }), fix: 'sendscreen' };
  if (typeof canEdit === 'function' && !canEdit()) return { why: _caT('ca_send_viewer'), fix: '' };
  /* …and a colleague named in full who is a Viewer (Deep Check R1-6): said before the press, never the server's 400 */
  if (a.person.kind === 'colleague' && typeof mayActOn === 'function' && typeof getUsers === 'function'){
    let v = null; try { v = (getUsers() || []).find(x => x && String(x.id) === String(a.person.id)) || null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caSendBlock', _); v = null; }
    if (v && !mayActOn(null, v)) return { why: _caT('ca_send_to_viewer', { who: a.person.name || v.name || '' }), fix: '' };
  }
  return null;
}
function caCardHtml(a, i){
  if (!a || !Number.isInteger(i)) return '';
  if (a.kind === 'draft' && typeof caDraftCardHtml === 'function') return caDraftCardHtml(a, i);
  if (CA_JOBS.includes(a.kind)) return caJobCardHtml(a, i);
  if (a.kind === 'door') return caDoorCardHtml(a, i);
  if (a.kind === 'menu') return caMenuCardHtml(a, i);
  if (a.kind === 'go') return caGoCardHtml(a, i);
  if (a.kind === 'map') return (typeof jmCardHtml === 'function') ? jmCardHtml(a, i) : '';
  if (a.kind === 'here') return caHereCardHtml(a, i);
  if (a.kind === 'cpick') return caPickCardHtml(a, i);
  if (a.kind !== 'send') return '';
  if (a.screen) return caScreenCardHtml(a, i);
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  const B = (act, label, cls) => `<button type="button" class="ui-btn ui-btn-sm${cls === 'lead' ? ' ui-btn-primary' : ''}" data-ca-act="${act}" data-ca-turn="${i}">${_caE(label)}</button>`;
  const blocked = caSendBlock(a);
  const rows = [
    c ? [_caT('ca_l_contract'), `${caRef(c)} · ${c.name || ''}`] : null,
    a.person ? [_caT('ca_l_to'), a.person.name] : null,
    [_caT('ca_l_note'), a.note ? `“${a.note}”` : _caT('ca_no_note')],
    (!blocked && a.person && a.person.kind === 'colleague') ? [_caT('ca_l_gets'), _caT('ca_gets')] : null,
  ].filter(Boolean);
  const dl = `<dl class="ca-dl">${rows.map(([k, v]) => `<dt>${_caE(k)}</dt><dd>${_caE(v)}</dd>`).join('')}</dl>`;
  const title = _caT(a.review ? 'ca_send_title_review' : 'ca_send_title');
  let foot = '', acts = '';
  if (a.state === 'sent') foot = `<p class="ca-said is-ok">${_caE(_caT('ca_sent', { who: a.person.name }))}</p>`;
  else if (a.state === 'outbox') foot = `<p class="ca-said is-warn">${_caE(_caT('ca_outbox', { who: a.person.name }))}</p>`;
  else if (a.state === 'asked') foot = `<p class="ca-said is-warn">${_caE(_caT('ca_no_address', { who: a.person.name }))}</p>`;
  else if (a.state === 'mailfail') foot = `<p class="ca-said is-warn">${_caE(_caT('ca_mail_failed', { who: a.person.name, why: a.why || '' }))}</p>`;
  else if (a.state === 'failed') foot = `<p class="ca-said is-bad">${_caE(a.why || _caT('ca_failed'))}</p>`;
  else if (a.state === 'sending') acts = `<button type="button" class="ui-btn ui-btn-sm ui-btn-primary" disabled aria-disabled="true">${window.busyHtml?busyHtml(_caT('ca_sending')):_caE(_caT('ca_sending'))}</button>`;
  else if (blocked){
    foot = `<p class="ca-why">${_caE(blocked.why)}</p>`;
    acts = blocked.fix === 'sendscreen' ? B('sendscreen', _caT('ca_a_sendscreen'), 'lead') : '';
  } else acts = B('send', _caT('ca_a_send'), 'lead') + B('note', _caT(a.note ? 'ca_a_note_change' : 'ca_a_note_add'), '')
    + (c ? B('sendscreen', _caT('ca_a_sendscreen'), '') : '');
  return `<div class="ca-card" data-ca-card="${i}"><div class="ca-ct">${_caE(title)}${blocked && a.state === 'ready' ? ` <span class="hb-chip is-warn">${_caE(_caT('ca_cannot_yet'))}</span>` : ''}</div>
    ${dl}${acts ? `<div class="ca-acts">${acts}</div>` : ''}${foot}
    ${a.state === 'ready' && !blocked ? `<p class="ca-foot">${_caE(_caT('ca_send_foot'))}</p>` : ''}</div>`;
}
/* "SEND THE ABOVE SUMMARY TO @…": Jambo says the screen is open (or why it
   is not), and after the press what went — "Sent to Young Mbagaya at 14:02.
   Recorded in MK-451's history." with Show what was sent (the History page) */
function caScreenCardHtml(a, i){
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  const B = (act, label, cls) => `<button type="button" class="ui-btn ui-btn-sm${cls === 'lead' ? ' ui-btn-primary' : ''}" data-ca-act="${act}" data-ca-turn="${i}">${_caE(label)}</button>`;
  const blocked = a.person && a.person.kind === 'theirs' ? caSendBlock(a) : (!a.note && !a.share ? { why: _caT('ca_summary_none'), fix: '' } : caSendBlock(a));
  if (blocked) return `<div class="ca-card is-said" data-ca-card="${i}"><p class="ca-why">${_caE(blocked.why)}</p>${blocked.fix === 'sendscreen' ? `<div class="ca-acts">${B('sendscreen', _caT('ca_a_sendscreen'), 'lead')}</div>` : ''}</div>`;
  const ref = c ? caRef(c) : '';
  const who = a.sentTo || (a.person ? a.person.name : '');
  if (a.state === 'sent' || a.state === 'outbox' || a.state === 'asked' || a.state === 'mailfail'){
    const k = a.state === 'sent' ? 'ca_scr_sent' : a.state === 'outbox' ? 'ca_scr_outbox' : a.state === 'asked' ? 'ca_scr_asked' : 'ca_scr_mailfail';
    return `<div class="ca-done${a.state === 'sent' ? '' : ' is-warn'}" data-ca-card="${i}"><span class="ca-tick" aria-hidden="true">${a.state === 'sent' ? '✓' : '!'}</span><span>${_caE(_caT(k, { who, at: a.at || '', ref, why: a.why || '' }))} <button type="button" class="ui-link" data-ca-act="history" data-ca-turn="${i}">${_caE(_caT('ca_scr_show'))}</button></span></div>`;
  }
  if (a.state === 'failed') return `<div class="ca-card is-said" data-ca-card="${i}"><p class="ca-said is-bad">${_caE(a.why || _caT('ca_failed', { who }))}</p><div class="ca-acts">${B('reopen', _caT('ca_scr_reopen'), 'lead')}</div></div>`;
  return `<div class="ca-card is-said" data-ca-card="${i}"><p>${_caE(_caT(a.share ? 'ca_scr_open_share' : 'ca_scr_open', { who }))}</p><div class="ca-acts">${B('reopen', _caT('ca_scr_reopen'), '')}</div></div>`;
}
function caTurn(i){ try { return intel.history[i] || null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caTurn', _); return null; } }
async function caCardPress(i, act, btn){
  const m = caTurn(i); const a = m && m.act; if (!a) return;
  if (a.kind === 'draft' && typeof caDraftPress === 'function') return caDraftPress(i, act, btn);
  if (CA_JOBS.includes(a.kind)) return caJobPress(i, act, btn);
  if (a.kind === 'door') return caDoorPress(i, act);
  if (a.kind === 'menu') return caMenuPress(i, act);
  if (a.kind === 'go') return caGoPress(a, act);
  if (a.kind === 'map') return (typeof jmCardPress === 'function') ? jmCardPress(i, act) : undefined;
  if (a.kind === 'here') return caHerePress(a, act);
  if (a.kind === 'cpick') return caPickPress(i, act);
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  if (a.screen && act === 'reopen'){ caSummaryOpen(a); return; }
  if (a.screen && act === 'history'){ if (c && typeof hbStripBring === 'function') hbStripBring(c.id, 'hist'); return; }
  if (act === 'sendscreen'){ if (c && typeof openShareModal === 'function') Promise.resolve(openShareModal(c)).catch(err => globalThis.hatiQuiet?.('copilotacts:caCardPress', err)); return; }
  if (act === 'note'){
    if (typeof promptDialog !== 'function') return;
    const v = await promptDialog({ title: _caT('ca_note_title'), message: _caT('ca_note_msg', { who: a.person ? a.person.name : '' }), value: a.note || '', multiline: true });
    if (v == null) return;
    a.note = String(v).trim().slice(0, CA_NOTE_MAX);
    if (typeof renderIntelDock === 'function') renderIntelDock();
    return;
  }
  if (act !== 'send' || a.state !== 'ready' || caSendBlock(a) || !c) return;
  a.state = 'sending'; if (typeof renderIntelDock === 'function') renderIntelDock();
  const out = await caPassSend(c, a.person, a.note, { review: a.review });
  a.state = out.state; a.why = out.why;
  /* A PASS IS A HAND-OFF, AND THE SERVER KEEPS ITS RECORD (8 Oct 2026, the
     nine flow rules 3 and 8): the route opened a `look` question for the
     colleague and wrote the History line itself, whether or not the email
     went (caPassSend takes both onto the copy on screen). */
  const said = out.said;
  if (typeof toast === 'function') toast(said, a.state === 'sent' ? 'ok' : a.state === 'failed' ? 'err' : 'warn');
  if (typeof renderIntelDock === 'function') renderIntelDock();
}

/* ============================================================
   DRAFT FROM THE ASK BOX (Young, 7 Oct 2026: "You should be able to draft a
   contract from here as well. Just say what you want and the suitable
   options appear")
   ============================================================
   THE ONE DRAFT DOOR, ASKED FROM HERE: draftCandidates (company standards
   first, then saved, then HaTi's own — DRAFT_BUCKETS), POST /api/ai/draft for
   the best fit and the boxes the sentence answers, and draftHandOff, which
   opens the existing creation form pre-filled. NOTHING IS MINTED HERE: Create
   is still the person's press on the product's own form (f270's rule).
   THE OTHER OPTIONS are the next-closest of our own paper by the words they
   share with the sentence — a reading, not a guess — and "None of these" sends
   the sentence to Requests as its own record. No key: the options are matched
   by name alone and the card says so. */
/* BOTH BOOKS (the overnight fix round, 15 Oct 2026): the Draft card's own
   example is a sentence Jambo reads, in English and in Svenska — "skriv ett
   NDA med Velta" was read as a question. The verb ends at a space or the
   sentence's end (an ASCII \b does not end "gör"). */
const CA_DRAFT_RE = /^\s*(?:please\s+|snälla\s+|vänligen\s+)?(?:draft|create|write|prepare|make|build|start|set up|draw up|skriv|bygg|skapa|upprätta|förbered|gör|ta fram|starta|utforma|sätt upp)(?=[\s.,!?:]|$)/i;
const CA_DRAFT_NOUN = /\b(agreement|contract|nda|non-?disclosure|lease|licen[cs]e|mou|memorandum|terms|deed|order|sow|statement of work|addendum|amendment)\b|avtal|kontrakt|överenskommelse|tillägg|beställning|licens/i;
const CA_DRAFT_OPTS = 3;
/* A SENTENCE WITHOUT A VERB STARTS A DRAFT TOO (owner's yes on round 4, 17
   Oct 2026: "NDA with Velta Cars for a pilot"): it opens on one agreement's
   name — a or an, new, mutual, one-way … allowed before it, never "the" (that
   is a question about one already here) — and names who it is with; a
   question (a "?" or a question word first) is never a draft. Up to FOUR words may describe it (3 Dec 2026, found by
   one-door-verify: "Two-year raw material supply agreement with Nandi Dairy, …" — the drafting sentence the one-press
   form is built on — has four, and the old two made it no draft at all). */
const CA_DRAFT_BARE = /^\s*(?!(?:the|this|that|these|those|our|their|my|its|den|det|dessa|vårt|vår|våra|deras|mitt|min)\s)(?:(?:an?|new|ett|en|nytt?)\s+)?(?:[\p{L}-]+\s+){0,4}?(?:agreement|contract|nda|non-?disclosure agreement|lease|licen[cs]e|mou|sow|statement of work|addendum|amendment|avtal|kontrakt|sekretessavtal|hyresavtal|licensavtal|tillägg)(?=[\s.,!:]|$)/iu;
const CA_DRAFT_ASKING = /\?|^\s*(?:what|which|who|whom|whose|how|when|where|why|show|list|find|open|are|is|do|does|can|vad|vilka|vilket|vilken|vem|hur|när|var|varför|visa|lista|hitta|öppna|finns)(?=[\s.,!:]|$)/i;
/* "start negotiating the milk contract", "start signing MK-B2": an act on a contract that exists, never new paper */
/* …and an amendment is made TO a contract that exists (its own Amend door), never new paper (stage 3d) */
const CA_DRAFT_NOT = /\b(negotiat\w*|redlin\w*|förhandl\w*|signing|signera\w*|reviewing|granska\w*|amend\w*|ändring\w*)\b/i;
/* "create a table for juno llc payment terms" (owner, 24 Oct 2026) is an ask of the brain, never new paper: the verb
   followed by a thing that is drawn or written ABOUT contracts */
const CA_DRAFT_ANALYSIS = /^\s*(?:please\s+|snälla\s+|vänligen\s+)?(?:draft|create|write|prepare|make|build|start|set up|draw up|draw|skriv|skapa|upprätta|förbered|gör|ta fram|bygg|rita)\s+(?:me\s+|us\s+|mig\s+|oss\s+)?(?:an?\s+|the\s+|en\s+|ett\s+)?(?:quick\s+|short\s+|simple\s+|snabb\s+|kort\s+|enkel\s+)?(?:table|chart|graph|plot|list|report|summary|overview|column|comparison|dashboard|breakdown|timeline|tabell|diagram|graf|lista|rapport|sammanfattning|översikt|jämförelse|tidslinje)\b/i;
/* A CONTRACT WORD THAT ONLY SAYS WHAT A PIECE OF WORK IS ABOUT ("build our quarterly contract review", "make the
   contracts report") is no ask for a new paper: the thing asked for is the review, the report, the summary — read by
   the Board, never New agreement ("build" joined the draft verbs on 3 Dec 2026, f1421). Read like CA_DRAFT_ANALYSIS:
   the verb, then that piece of work as the THING asked for, at the end or before "for/of/on" — an agreement asked
   for something about a review ("an NDA with Deloitte for the contracts audit") stays a draft */
const CA_DRAFT_ABOUT = /^\s*(?:please\s+|snälla\s+|vänligen\s+)?(?:draft|create|write|prepare|make|build|start|set up|draw up|skriv|skapa|upprätta|förbered|gör|ta fram|bygg)\s+(?:me\s+|us\s+|mig\s+|oss\s+)?(?:an?\s+|the\s+|our\s+|my\s+|en\s+|ett\s+|vår\s+|min\s+)?(?:[\p{L}-]+\s+){0,2}?(?:(?:agreements?|contracts?|ndas?|leases?|portfolio)\s+(?:review|report|summary|overview|dashboard|analysis|breakdown|audit|health[\s-]*check|story)s?|avtals(?:genomgång|rapport|översikt|sammanfattning|analys)\p{L}*)(?=\s*(?:[.!?]|$)|\s+(?:for|of|on|this|next|för|om|denna|nästa)\b(?!.*\b(?:with|med)\b))/iu;
function caIsDraftAsk(q){
  const t = String(q || '');
  if (CA_DRAFT_ANALYSIS.test(t)) return false;
  if (CA_DRAFT_ABOUT.test(t)) return false;
  if (CA_DRAFT_NOT.test(t)) return false;
  if (CA_DRAFT_RE.test(t) && CA_DRAFT_NOUN.test(t)) return true;
  return !CA_DRAFT_ASKING.test(t) && CA_DRAFT_BARE.test(t) && (!!caDraftWith(t) || caDraftTheirs(t));
}
/* THEIR PAPER, READ FROM THE WORDS (one door, owner picked "The Legora way", 24 Oct
   2026; the work order: "'they sent' or a dropped file means their paper, anything
   else ours"): the sheet opens on its Their paper tab. A reading of words, never a guess. */
const CA_DRAFT_THEIRS = /\b(?:sent (?:us|over|it|me)|(?:they|they've|they have|has|have) sent|their (?:own )?(?:paper|contract|template|draft|agreement|nda)|skickade (?:oss|över|till oss)|har skickat|deras (?:eget? )?(?:avtal|papper|mall|utkast))\b/i;
function caDraftTheirs(sentence){ return CA_DRAFT_THEIRS.test(String(sentence || '')); }
/* who sent it: the words between the agreement's name and "sent" ("Distribution agreement Nordkap sent us" → Nordkap) */
function caDraftSender(sentence){
  const t = String(sentence || '').trim(), SENT = '\\s+(?:has\\s+|have\\s+|just\\s+)?(?:sent|skickade|har skickat)\\b';
  /* after the agreement's own word first; else from the start ("Nordkap sent us an NDA") */
  const m = new RegExp('\\b(?:agreement|contract|nda|paper|draft|avtal|avtalet|kontrakt|that|which|som)\\s+(.+?)' + SENT, 'i').exec(t) || new RegExp('^(.+?)' + SENT, 'i').exec(t);
  if (!m) return '';
  let who = m[1].replace(/^["“'‘]+|["”'’.,!?]+$/g, '').replace(/\s+/g, ' ').trim().slice(0, CA_DRAFT_WITH_MAX);
  if (!who || /^(?:they|they've|we|i|he|she|it|dem|de|vi|jag|han|hon)$/i.test(who) || CA_DRAFT_NOT_PARTY.test(who.split(' ')[0]) || CA_DRAFT_TERM_WORD.test(who)) return '';
  if (who === who.toLowerCase()) who = who.replace(/(^|[\s-])(\p{L})/gu, (_, p, ch) => p + ch.toUpperCase());
  return who;
}
/* the kind as they sent it: the words before who sent it ("Distribution agreement Nordkap sent us" → Distribution agreement) */
function caDraftTheirKind(sentence){
  const t = String(sentence || '').trim(), who = caDraftSender(t); if (!who) return '';
  const at = t.toLowerCase().indexOf(who.toLowerCase()); if (at <= 0) return '';
  const k = t.slice(0, at).replace(CA_DRAFT_RE, '').replace(/^\s*(?:please|snälla|vänligen)\s+/i, '').replace(/[\s,:;-]+$/, '').trim();
  return k && CA_DRAFT_NOUN.test(k) && k.split(/\s+/).length <= CA_DRAFT_WHAT_MAX ? k : '';
}
function caReadDraft(q){
  if (!caIsDraftAsk(q)) return null;
  if (typeof draftCandidates !== 'function') return null;
  return { kind: 'draft', sentence: String(q).slice(0, (typeof DRAFT_SENTENCE_MAX === 'number') ? DRAFT_SENTENCE_MAX : 2000), state: 'reading', options: null, prefill: {}, why: '', ai: false, paper: caDraftTheirs(q) ? 'theirs' : '' };
}
/* ---- A WORD AND ITS FAMILY (round 2 of the first-timer rounds, owner picked
   "One question", 22 Oct 2026) ----
   "warehouse" never matched "Warehousing", and "haulage" or "trucks" matched no
   paper at all, so a first-timer's sentence found three unrelated papers. A word
   is read by its STEM (the ending taken off once: -ing, -es, -ed, -s, -e), and a
   short list of everyday words stands for the paper's own word (CA_DRAFT_SAME).
   Still a reading of words, never a guess and never a model. */
/* the words that count, each as its stem or its family's word; `raw` true gives them as
   typed, 'stem' their stems alone (what a person can be quoted as saying — a family word never is).
   ONE function, everything inside it, so the readers that lift it whole keep working. */
function caDraftWords(s, raw){
  /* WORDS THAT SAY NOTHING ABOUT WHICH PAPER (user testing, 2 Dec 2026: "I asked for a raw material supply agreement. It
     chose Pallet Pool Rental, which only matched the words year and our"): how people speak about any deal — who, when,
     how long, wanting — is never a reason to pick a paper; only what the deal IS is. Numbers too. */
  const STOP = ['the', 'and', 'for', 'with', 'from', 'agreement', 'agreements', 'contract', 'contracts', 'och', 'med', 'för', 'från', 'avtal', 'avtalet', 'kontrakt',
    'our', 'ours', 'your', 'yours', 'you', 'they', 'them', 'their', 'theirs', 'this', 'that', 'these', 'those', 'who', 'which', 'what', 'when', 'where', 'how',
    'need', 'needs', 'needed', 'want', 'wants', 'would', 'like', 'please', 'can', 'could', 'will', 'shall', 'should', 'must', 'have', 'has', 'had', 'are', 'was', 'were', 'been',
    'not', 'but', 'also', 'any', 'all', 'some', 'each', 'every', 'more', 'most', 'other', 'such', 'than', 'then', 'into', 'out', 'about', 'per', 'via', 'its', 'one', 'two', 'three',
    'new', 'year', 'years', 'yearly', 'annual', 'annually', 'month', 'months', 'monthly', 'week', 'weeks', 'day', 'days', 'daily', 'date', 'start', 'starting', 'from', 'until',
    'term', 'value', 'worth', 'about', 'around', 'approx', 'approximately', 'company', 'companies', 'ltd', 'limited', 'inc', 'plc', 'llc',
    'kes', 'sek', 'usd', 'eur', 'gbp', 'million', 'thousand', 'mln',
    'vår', 'våra', 'vårt', 'vi', 'oss', 'ni', 'dem', 'som', 'att', 'det', 'den', 'ett', 'till', 'per', 'behöver', 'vill', 'ska', 'kan', 'har', 'år', 'året', 'månad', 'månader',
    'vecka', 'veckor', 'dag', 'dagar', 'ny', 'nya', 'nytt', 'företag', 'miljoner', 'tusen'];
  const words = String(s || '').toLowerCase().split(/[^a-z0-9à-ÿ]+/).filter(w => w.length > 2 && !/^\d+$/.test(w) && !STOP.includes(w));
  if (raw) return words;
  const stem = w => { for (const end of ['ing', 'es', 'ed', 's', 'e']) if (w.length - end.length >= 4 && w.endsWith(end)) return w.slice(0, -end.length); return w; };
  /* everyday words → the paper's own word, both languages */
  const SAME = {
    warehouse: ['warehousing', 'storage', 'store', 'stores', 'storing', 'godown', 'lager', 'lagring', 'lagerhållning'],
    logistics: ['haulage', 'haulier', 'transport', 'transporter', 'trucks', 'truck', 'trucking', 'lorry', 'lorries', 'freight', 'delivery', 'deliveries', 'carriage', 'shipping', 'courier', 'frakt', 'åkeri', 'leverans'],
    equipment: ['forklift', 'forklifts', 'machine', 'machines', 'machinery', 'racking', 'utrustning', 'maskin', 'maskiner', 'truckar'],
    packaging: ['bottles', 'cartons', 'labels', 'förpackning', 'förpackningar'],
    disclosure: ['nda', 'confidential', 'confidentiality', 'secret', 'secrets', 'sekretess'],
    premises: ['office', 'offices', 'depot', 'rent', 'lokal', 'lokaler', 'hyra'],
    /* what a plant buys by the tonne is raw material (user testing, 2 Dec 2026: "silica sand" and "quicklime" found no paper) */
    material: ['sand', 'silica', 'quicklime', 'lime', 'limestone', 'soda', 'ash', 'ore', 'clinker', 'gypsum', 'cullet', 'resin', 'commodity', 'commodities', 'ingredient', 'ingredients', 'råvara', 'råvaror', 'råmaterial'],
  };
  const map = {};
  if (raw === 'stem') return words.map(stem);
  for (const to of Object.keys(SAME)) for (const w of SAME[to]) map[stem(w)] = stem(to);
  return words.map(w => map[stem(w)] || stem(w));
}
/* How many of the sentence's words a candidate's name and purpose share. */
/* Each word once: a word in the paper's NAME counts double — what a paper is called is what it is for; one in its
   description counts once; a word said twice in the description is not two reasons */
function caDraftScore(sentence, cand){
  const said = new Set(caDraftWords(sentence));
  const inName = new Set(caDraftWords((cand && cand.name) || '').filter(w => said.has(w)));
  const inBlurb = new Set(caDraftWords((cand && cand.blurb) || '').filter(w => said.has(w) && !inName.has(w)));
  return inName.size * 2 + inBlurb.size;
}
/* WHICH OF THE READER'S OWN WORDS a paper answers to, in their spelling ("warehouse", "haulage") — what its card says it shares */
function caDraftMatched(sentence, cand){
  const has = new Set(caDraftWords(((cand && cand.name) || '') + ' ' + ((cand && cand.blurb) || '')));
  const out = [], seen = new Set();
  for (const w of caDraftWords(sentence, true)){ const k = caDraftWords(w)[0]; if (k && has.has(k) && !seen.has(k)){ seen.add(k); out.push(w); } }
  return out;
}
/* ---- TWO PAPERS EASILY CONFUSED, AND THE ONE QUESTION THAT DECIDES ----
   When both stand among the closest, the sheet asks the question and moves the
   answer's paper first, marked the closest. Nothing is picked: the reader still
   presses the card. One pair today (store or move); a new pair is a line here
   and its words in both books. */
const CA_DRAFT_PAIRS = [
  { key: 'store_move', ids: ['WH', 'FF'], q: 'na_dq_store_move', a: [['store', 'WH'], ['move', 'FF'], ['both', 'WH']] },
];
function caDraftPairOf(rows){
  const ids = new Set((rows || []).filter(r => r && (r.kind === 'tid' || r.kind === 'builtin')).map(r => String(r.id)));
  return CA_DRAFT_PAIRS.find(p => p.ids.every(id => ids.has(id))) || null;
}
/* WHICH WORDS THEY SHARE — the same reading as the score, said once each in
   the candidate's own spelling ("NDA", not "nda"): what a request's panel
   names when it says why a paper fits (round 20, Requests as drawn) */
function caDraftShared(sentence, cand){
  /* QUOTED AS THE ASKER'S OWN WORD, so matched by stem alone: a word only its family shares is never said to be asked for */
  const said = new Set(caDraftWords(sentence, 'stem'));
  const out = [], seen = new Set();
  for (const raw of String((cand && cand.name) || '' ).concat(' ', (cand && cand.blurb) || '').split(/[^A-Za-z0-9À-ÿ]+/)){
    const k = caDraftWords(raw, 'stem')[0], w = raw.toLowerCase();
    if (!k || seen.has(w) || !said.has(k)) continue;
    seen.add(w); out.push(raw);
  }
  return out;
}
/* ---- A STRONG MATCH (owner, 3 Dec 2026, part B: "title or type + usage, filler words ignored") ----
   The KIND of deal the words ask for — the words before "with" or the first comma, less the verb, the agreement word
   and the words any deal has (CA_DRAFT_FILLER: services, standard, general…) — read with caDraftWords' stems and
   families. A paper is a strong match when its TITLE (its name, or its HaTi title) or its TYPE shares one of those
   words; its use only orders the strong ones (caDraftRank). No kind words read (an "NDA with Velta") = every paper may
   be offered, as before. */
const CA_DRAFT_FILLER = ['service', 'servic', 'services', 'standard', 'master', 'general', 'framework', 'simple', 'basic', 'mutual', 'one-way', 'short', 'long',
  'scratch', 'nothing', 'brand', 'paper', 'draft', 'build', 'write', 'tjänst', 'tjänster', 'ramavtal', 'allmän', 'grunden', 'noll', 'helt', 'nytt', 'papper', 'bygg'];
function caDraftKindWords(sentence){
  let t = String(sentence || '').split(/[,;.\n](?:\s|$)/)[0];
  if (typeof SCRATCH_SAID_RE !== 'undefined') t = t.replace(SCRATCH_SAID_RE, ' ');
  t = t.replace(CA_DRAFT_RE, ' ').split(/\s+(?:with|med|between|mellan)\s+/i)[0];
  const fill = new Set(caDraftWords(CA_DRAFT_FILLER.join(' ')));
  return [...new Set(caDraftWords(t))].filter(w => !fill.has(w));
}
function caDraftStrong(sentence, cand){
  const kind = caDraftKindWords(sentence); if (!kind.length || !cand) return false;
  const title = (cand.kind === 'builtin' && typeof TEMPLATES === 'object' && TEMPLATES && TEMPLATES[cand.id]) ? String(TEMPLATES[cand.id].name || '') : '';
  const has = new Set(caDraftWords([cand.name, title, cand.type, cand.category && cand.category !== 'other' ? cand.category : ''].filter(Boolean).join(' ')));
  return kind.some(w => has.has(w));
}
/* THE THREE CLOSEST, ALWAYS (the gaps, round 4 "One sheet", 18 Oct 2026: "the
   three closest on our paper · nothing is picked for you"): the papers that
   share the most words with the sentence first; where fewer than three share
   one, the next by shelf — company standards, then saved, then HaTi's own
   (draftCandidates' order). A reading, never a pick: the reader still chooses. */
function caDraftRank(sentence, cands, bestId){
  const scored = cands.map((c, i) => ({ c, i, n: caDraftScore(sentence, c) }));
  /* alike in words, the paper the company has used most leads (Raw Material Supply, used 20 times) */
  scored.sort((a, b) => (b.c.id === bestId) - (a.c.id === bestId) || b.n - a.n || (Number(b.c.uses) || 0) - (Number(a.c.uses) || 0) || a.i - b.i);
  return scored.slice(0, CA_DRAFT_OPTS).map(x => x.c);
}
async function caDraftRun(a){
  const paint = () => { if (typeof renderIntelDock === 'function') renderIntelDock(); };
  try { if (typeof tplLibReady === 'function') await tplLibReady(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caDraftRun (1)', _);}
  let cands = [];
  try { cands = draftCandidates() || []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caDraftRun (2)', _); cands = []; }
  if (!cands.length){ a.state = 'none'; a.why = _caT('wz_no_templates_role'); paint(); return; }
  a.all = cands;
  /* ---- USE OUR PAPER, OR BUILD IT NEW (owner, 3 Dec 2026: "Ask Jambo first → contract from nothing", part B) ----
     Asked from nothing in clear words ("from scratch", scratchAsked) → Create a template › From nothing, the words in it. Otherwise only
     a paper that STRONGLY matches is offered — its title shares a word of the kind of deal asked for, filler ignored
     (caDraftStrong); where the words name a kind of deal and none of ours is that kind, "No paper of ours fits" and From
     nothing, never an unrelated template (the fault: "snow clearing … from scratch" picked Pallet Pool Rental). */
  /* ONCE A TEMPLATE IS CHOSEN, "from scratch / from nothing" in the words is not read again (MK-527 fix 6): the chosen
     paper leads, and the form opens on it */
  const held = a.pick && cands.find(c => String(c.id) === String(a.pick.id));
  if (held){
    a.options = [held].concat(caDraftRank(a.sentence, cands.filter(c => c !== held), null)).slice(0, CA_DRAFT_OPTS);
    a.bestId = held.id; a.fillNow = true;
    if (caDraftForm(a)){ a.state = 'opened'; caDraftOneExchange(a); } else a.state = 'ready';
    a.fillNow = false; paint(); return;
  }
  if (a.paper !== 'theirs' && typeof scratchSheetOpen === 'function'){
    const kind = caDraftKindWords(a.sentence);
    const strong = kind.length ? cands.filter(c => caDraftStrong(a.sentence, c)) : cands;
    const why = (typeof scratchAsked === 'function' && scratchAsked(a.sentence)) ? 'asked' : (kind.length && !strong.length) ? 'nofit' : '';
    if (why){
      a.scratch = why; a.options = [];
      a.state = scratchSheetOpen({ asked: a.sentence, why, prefill: a.prefill || {} }) ? 'opened' : 'none';
      if (a.state === 'opened') caDraftOneExchange(a);
      paint(); return;
    }
    /* A CONFUSABLE PAIR STAYS WHOLE: where one of an easily confused pair is the strong match and the words also name
       its partner ("a warehouse partnership with Kilifi Haulage" — store or move?), the partner stays beside it, so the
       one question that decides it (CA_DRAFT_PAIRS) is still asked and nothing is picked */
    if (kind.length){
      const keep = strong.slice();
      CA_DRAFT_PAIRS.forEach(p => {
        if (!strong.some(c => p.ids.includes(String(c.id)))) return;
        p.ids.forEach(id => { const x = cands.find(c => String(c.id) === id && (c.kind === 'builtin' || c.kind === 'tid'));
          if (x && !keep.includes(x) && caDraftScore(a.sentence, x) > 0) keep.push(x); });
      });
      cands = keep;
    }
  }
  /* READ WITHOUT AI FIRST (owner picked "One sheet" by name, round 4, 17 Oct 2026): the sentence is matched against
     our paper's names and its "with …" read from the words; then, in the SAME press, Jambo fills what is still empty
     (owner's pick "The Legora + Stripe way", 28 Nov 2026: the green "Let Jambo fill the form" left — fillNow) */
  a.options = caDraftRank(a.sentence, cands, null);
  a.bestId = null;
  /* ASKING BRINGS THE PAGE: the one form comes straight to the desk; the
     panel says what was read, in a line, with the way back to the form */
  a.fillNow = true;
  if (a.options.length && caDraftForm(a)){ a.state = 'opened'; caDraftOneExchange(a); }
  else a.state = a.options.length ? 'ready' : 'none';
  a.fillNow = false;
  paint();
}
/* ONE SHEET, ONE EXCHANGE (the gaps, round 4, 18 Oct 2026: the panel shows
   only the exchange of the sheet on the desk): a sheet opened from a new
   sentence puts away the exchanges of the sheets before it — their sheet is
   gone, and "Nothing is created until you press Create" would speak of a form
   nobody can press any more. What is not a draft is left exactly as it was. */
function caDraftOneExchange(a){
  const h = (typeof intel === 'object' && intel && Array.isArray(intel.history)) ? intel.history : null; if (!h) return 0;
  const at = h.findIndex(m => m && m.act === a); if (at < 0) return 0;
  let n = 0;
  for (let i = at - 1; i >= 0; i--){
    const m = h[i];
    if (!(m && m.role === 'assistant' && m.act && m.act.kind === 'draft' && m.act !== a)) continue;
    const ask = (i > 0 && h[i - 1] && h[i - 1].role === 'user') ? 1 : 0;
    h.splice(i - ask, 1 + ask); n++; i -= ask;
  }
  return n;
}
/* ---- THE NEW AGREEMENT CARD (the overnight work order, step 3; the owner's
   "Go" on the demo, 14 Oct 2026) ----
   A sentence is answered with ONE card, as the demo draws it: What · From ·
   With · Stream, "Not created yet", Open the form and Change the ask. It
   replaces the three option cards and their Use this (the form beside it has
   its own search of Our paper, so a second list in the panel was a second way
   to one choice). WHAT and FROM are the closest of our own paper — the
   model's pick where Jambo is connected, else the one whose name shares the
   most words with the sentence, and none when nothing shares a word (never a
   guess dressed as a match). WITH is the counterparty the sentence names
   (caDraftWith, a reading of the words, no model), else the model's; none is
   said in amber, because the form will ask it. The STREAM is always the
   form's to ask. NOTHING IS MINTED HERE: Open the form opens the ONE form
   (openNewAgreement, never the two-door menu) with these already in it, and
   Create is still the person's press there (f270's rule). */
/* "with Velta", "med Velta": the words after it, up to a mark or a word that
   starts the next thought ("for", "to", "about", "starting" …), or the
   sentence's end. A READING, NEVER A GUESS (the fix round, 15 Oct 2026):
   "with a two-year term", "with mutual confidentiality" and "with payment
   terms of 30 days" name no party, so a reading that opens on an article or
   a number, or carries a word of the deal's terms, is refused — the card
   then says "Not said yet" in amber and the form asks. */
const CA_DRAFT_WITH = /(?:^|\s)(?:with|med)\s+(.+?)(?:\s+(?:for|about|on|regarding|covering|starting|from|by|under|to|that|which|who|including|in|at|until|so|om|för|angående|från|gällande|som|till|i|på|under|tills|inklusive)(?=[\s.,!?]|$).*)?[\s.!?]*$/i;
const CA_DRAFT_WITH_MAX = 120;
const CA_DRAFT_NOT_PARTY = /^(?:a|an|some|any|our|their|its|no|mutual|one|two|three|en|ett|några|vår|vårt|våra|deras|ömsesidig|ömsesidigt|\d.*)$/i;
const CA_DRAFT_TERM_WORD = /(?:^|\s)(?:terms?|clauses?|confidentiality|payments?|days?|weeks?|months?|years?|liability|notice|renewal|exclusivity|warrant(?:y|ies)|indemnit(?:y|ies)|price|pricing|fees?|rates?|cap|deposit|discount|penalt(?:y|ies)|obligations?|conditions?|options?|provisions?|interest|vat|tax|villkor|klausul(?:er)?|sekretess|betalning(?:ar)?|dagar|veckor|månader|år|ansvar|uppsägning|förnyelse|pris|avgift(?:er)?|ränta|moms|skatt)(?=[\s.,!?]|$)/i;
function caDraftWith(sentence){
  const m = CA_DRAFT_WITH.exec(String(sentence || '').trim()); if (!m) return '';
  /* a mark ends the name: "with velta, for a promotion" names Velta */
  /* a sentence's end ends the name too (user testing, 2 Dec 2026: a request's title and words read together gave
     "Kalahari Lime AB. Kalahari Lime AB") — never the stop of a short form like "Co." or "Inc." */
  let who = m[1].split(/(?<!(?:^|\s)(?:Co|Inc|Corp|Bros|St|Mr|Mrs|Ms|Dr|No|Nr))[.!?]\s+/i)[0].split(/[,;:()\[\]]/)[0].replace(/^["“'‘]+|["”'’.!?]+$/g, '').replace(/\s+/g, ' ').trim().slice(0, CA_DRAFT_WITH_MAX);
  /* a name said twice running is one name ("Kalahari Lime AB Kalahari Lime AB": a title and its words joined without a stop) */
  who = who.replace(/^(.{3,}?)\s+\1$/i, '$1');
  /* "with us", "with them" names nobody */
  if (!who || /^(?:us|them|me|you|oss|dem|mig|er)$/i.test(who)) return '';
  /* not a party: an article or a number first, or a word of the terms */
  if (CA_DRAFT_NOT_PARTY.test(who.split(' ')[0])) return '';
  /* "with the Kenya Revenue Authority": the sentence's article is grammar, a name's own "The" is kept */
  who = who.replace(/^the\s+(?=\S)/, '');
  if (CA_DRAFT_TERM_WORD.test(who)) return '';
  /* typed all in small letters, a name is given its capitals; typed with its own ("VIKA", "de Beers") it keeps them */
  if (who === who.toLowerCase()) who = who.replace(/(^|[\s-])(\p{L})/gu, (_, p, ch) => p + ch.toUpperCase());
  return who;
}
/* WHAT THE SENTENCE ASKS FOR, IN ITS OWN WORDS (the gaps, round 4: "with what
   I read: an NDA, with Velta Cars"): the words before "with", the verb and a
   "please" left off — read, never guessed; too long to be a name of an
   agreement, nothing. English gives it its article ("an NDA", "a supply
   agreement"); the other book takes the words as they were typed. */
const CA_DRAFT_WHAT_MAX = 6;
/* the words themselves, before any article is given them ('' where none name an agreement) */
function caDraftWhatRaw(sentence){
  let t = String(sentence || '').trim();
  const m = /^(.*?)\s+(?:with|med)\s+\S/i.exec(t); if (!m) return '';
  t = m[1].replace(CA_DRAFT_RE, '').replace(/^\s*(?:please|snälla|vänligen)\s+/i, '').trim();
  if (!t || t.split(/\s+/).length > CA_DRAFT_WHAT_MAX || !CA_DRAFT_NOUN.test(t)) return '';
  return t;
}
function caDraftWhatOf(sentence){
  const t = caDraftWhatRaw(sentence); if (!t) return '';
  let lang = 'en'; try { lang = (typeof langId === 'function') ? (langId() || 'en') : 'en'; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caDraftWhatOf', _); lang = 'en'; }
  if (lang !== 'en' || /^(?:a|an|the)\s/i.test(t)) return t;
  const first = t.split(/\s+/)[0];
  const acronym = first.length > 1 && first === first.toUpperCase() && /^[A-Z]/.test(first);
  const an = acronym ? /^[AEFHILMNORSX]/.test(first) : /^[aeiou]/i.test(first);
  return (an ? 'an ' : 'a ') + t;
}
/* THE KIND OF AGREEMENT THE WORDS ASK FOR, for the sheet's "What" (the gaps,
   round 4, 18 Oct 2026: "What · A non-disclosure agreement" — the kind asked
   for, never the closest paper's title, which is step 1's to offer): a short
   name the house knows is written out in the reader's language (CA_DRAFT_KINDS,
   both books); any other is the words as asked, its first letter raised. */
const CA_DRAFT_KINDS = { nda: 'ca_kind_nda', 'non-disclosure agreement': 'ca_kind_nda', 'non disclosure agreement': 'ca_kind_nda', 'nondisclosure agreement': 'ca_kind_nda',
  sla: 'ca_kind_sla', msa: 'ca_kind_msa', dpa: 'ca_kind_dpa', sow: 'ca_kind_sow', 'statement of work': 'ca_kind_sow', mou: 'ca_kind_mou', loi: 'ca_kind_loi' };
function caDraftKindOf(sentence){
  const raw = caDraftWhatRaw(sentence); if (!raw) return '';
  const bare = raw.replace(/^(?:a|an|the|en|ett)\s+/i, '').trim();
  const k = CA_DRAFT_KINDS[bare.toLowerCase()];
  if (k) return _caT(k);
  const t = caDraftWhatOf(sentence) || raw;
  return t.charAt(0).toUpperCase() + t.slice(1);
}
/* WHAT IT IS FOR, READ FROM THE WORDS (the gaps, round 4): "… with Velta Cars
   for a pilot" — the words after the party's "for", read as "with" is read,
   never guessed: a term ("for two years", "for 30 days") is no purpose, and a
   sentence that does not say is "Not read yet" */
/* "… they pay for damage", "liable for loss": what a party answers for is never the paper's purpose (5 Dec 2026, the
   same rule as draftWordsRead's product) */
const CA_DRAFT_FOR = /(?:^|\s)(?:with|med)\s+.+?(?<!\b(?:pay|pays|paid|paying|liable|responsible|accountable|compensate|compensates|charge|charges|account))\s(?:for|för)\s+(.+?)[\s.!?]*$/i;
const CA_DRAFT_FOR_MAX = 8;
function caDraftForOf(sentence){
  const m = CA_DRAFT_FOR.exec(String(sentence || '').trim()); if (!m) return '';
  const t = m[1].split(/[,;:()\[\]]/)[0].replace(/^["“'‘]+|["”'’.!?]+$/g, '').replace(/\s+/g, ' ').trim();
  if (!t || t.split(/\s+/).length > CA_DRAFT_FOR_MAX || /\d/.test(t) || CA_DRAFT_TERM_WORD.test(' ' + t)) return '';
  return t;
}
/* the paper the card names: the model's pick, else a name that shares a word with the sentence, else none */
function caDraftBest(a){
  const opts = (a && a.options) || [];
  if (a && a.bestId) return opts.find(o => o.id === a.bestId) || null;
  const o = opts[0];
  return (o && caDraftScore(a.sentence, o) > 0) ? o : null;
}
/* THE MODEL'S READING FIRST where Jambo answered one (it read the whole
   sentence); the words after "with" only where it did not */
/* a HaTi template's document title (TEMPLATES[id].name); our own paper's name is its title */
function caDraftTitleOf(o){
  if (!o) return '';
  if (o.kind === 'builtin' && typeof TEMPLATES === 'object' && TEMPLATES && TEMPLATES[o.id]) return String(TEMPLATES[o.id].name || '');
  return String(o.name || '');
}
function caDraftWho(a){ return String((a && a.prefill && a.prefill.counterparty) || '').trim() || caDraftWith(a && a.sentence) || caDraftSender(a && a.sentence); }
/* THE ONE FORM, with what the card read already in it. The values reach only
   the boxes the chosen paper declares (draftApplyPrefill's wall); the
   counterparty is a box every one of the three forms declares, so it waits in
   the form until a template is picked when none was named. */
function caDraftForm(a){
  if (typeof openNewAgreement !== 'function') return false;
  /* THE STREAM IS ASKED, NOT TAKEN (the fix round, 15 Oct 2026; the work
     order and its demo: "Create greyed with its reason until a template and
     a stream are chosen"): opened from Jambo's cards the form's stream box
     starts on none (streamAsk), and the person's choice is the stream */
  if (!a){ openNewAgreement({ streamAsk: true }); return true; }
  const best = caDraftBest(a);
  /* THE DETAILS IN THE WORDS, READ WITHOUT AI (owner, 24 Oct 2026: "Free reader"): every value
     the sentence states goes in the prefill under every name the forms use; each form keeps
     only the boxes it declares (draftApplyPrefill's wall), so whichever paper is picked takes them */
  const facts = (typeof draftWordsRead === 'function') ? draftWordsRead(a.sentence) : [];
  const prefill = Object.assign({}, (best && typeof draftPrefillFor === 'function') ? draftPrefillFor(best.fields, a.prefill || {}) : {},
    (typeof draftWordsPrefill === 'function') ? draftWordsPrefill(facts) : {});
  const who = caDraftWho(a); if (who) prefill.counterparty = who;
  /* the same words read again keep what the sheet held that this reading leaves empty, with the words each came from */
  if (a.keep && a.keep.prefill) Object.keys(a.keep.prefill).forEach(k => { if (prefill[k] == null || prefill[k] === '') prefill[k] = a.keep.prefill[k]; });
  if (a.keep && Array.isArray(a.keep.facts)) a.keep.facts.forEach(f => { if (f && f.k && !facts.some(x => x.k === f.k)) facts.push(f); });
  /* what it is for, read from the words: it reaches a paper's own purpose box, where one is declared */
  const purpose = caDraftForOf(a.sentence); if (purpose && !prefill.purpose) prefill.purpose = purpose;
  /* ONE SHEET (round 4): NOTHING IS PICKED FOR THE READER — the closest of
     our paper are offered at the top of the form, the best marked; what was
     read from the words is the form's first section */
  const key = o => ({ kind: o.kind === 'builtin' ? 'tid' : o.kind, id: o.id });
  const norm = x => String(x || '').trim().toLowerCase();
  const known = !!who && ((typeof state === 'object' && state && Array.isArray(state.contracts)) ? state.contracts : []).some(c => c && norm(c.counterparty) === norm(who));
  /* PICKED WHEN CLEAR (owner, 24 Oct 2026: "Pick it when clear"; replaces "nothing is picked for
     you" of 18 Oct): the closest paper is chosen only when it shares more of the words than any
     other and no pair of easily confused papers needs its one question; a close call picks nothing */
  const opts = a.options || [];
  const sc = o => caDraftScore(a.sentence, o);
  /* their paper is a file to drop, so none of ours is picked for it */
  const clear = (!!a.pick && !!best && String(best.id) === String(a.pick.id)) || a.paper !== 'theirs' && !!best && !caDraftPairOf(opts.map(key)) && sc(best) > 0 && opts.every(o => o === best || sc(o) < sc(best));
  a.picked = clear;
  /* Jambo fills the gaps only on the press that asked (caDraftRun), never on a sheet opened again from the card */
  openNewAgreement({ pick: clear ? key(best) : null, prefill, asked: a.sentence, streamAsk: true, paper: a.paper || '', jamboFill: a.fillNow === true,
    closest: opts.map(key), best: best ? key(best) : null,
    words: { what: caDraftKindOf(a.sentence) || (a.paper === 'theirs' ? caDraftTheirKind(a.sentence) : '') || (best ? (caDraftTitleOf(best) || best.name) : ''), who, known, purpose, facts } });
  return true;
}
/* READ MY WORDS AGAIN (the sheet's arrow, the Legora way): the same reading as a sentence to Jambo, no model */
function caDraftAgain(sentence, o){
  const t = String(sentence || '').trim(); if (!t) return null;
  /* words that say they sent it move the sheet to Their paper; otherwise the tab stays as chosen */
  const a = { kind: 'draft', sentence: t.slice(0, (typeof DRAFT_SENTENCE_MAX === 'number') ? DRAFT_SENTENCE_MAX : 2000), state: 'reading', options: null, prefill: {}, why: '', ai: false, paper: caDraftTheirs(t) ? 'theirs' : ((o && o.paper) || ''),
    ...(o && o.pick && o.pick.id != null ? { pick: o.pick } : {}), ...(o && o.keep ? { keep: o.keep } : {}) };
  Promise.resolve(caDraftRun(a)).catch(err => globalThis.hatiQuiet?.('copilotacts:caDraftAgain', err));
  return a;
}
/* ---- A "NO" THAT HELPS (owner picked "On the card", 22 Oct 2026) ----
   A read-only account may not start a contract. Every door that refuses says so
   in plain words, names the admin, and carries the ONE way forward: the existing
   Ask an admin record about the person's role (stAskDirect, panel 'me:role' —
   the admin's Needs you and bell, reminded, the answer back on the asker's bell;
   one open ask per person, the server answering `again` for a second press).
   ONE reading (draftWallSay), ONE act (draftWallSend), ONE toast for the doors
   that have no card (draftWallToast). The server still refuses on its own. */
const DRAFT_WALL_PANEL = 'me:role';
function draftWallAdmins(){
  try { return ((typeof getUsers === 'function' && getUsers()) || []).filter(u => u && u.role === 'admin' && (u.name || u.email)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:draftWallAdmins', _); return []; }
}
/* the reader's own ask still waiting, or null */
function draftWallAsked(){
  try { return (typeof window.stAskOpenOn === 'function') ? window.stAskOpenOn(DRAFT_WALL_PANEL) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:draftWallAsked', _); return null; }
}
function draftWallSay(){
  const A = draftWallAdmins();
  const one = A.length === 1 ? String(A[0].name || A[0].email) : '';
  const first = one ? one.split(/\s+/)[0] : '';
  return { head: _caT('ca_wall_head'), body: one ? _caT('ca_wall_body', { who: one }) : _caT('ca_wall_body_any'),
    ask: first ? _caT('ca_wall_ask', { name: first }) : _caT('ca_wall_ask_any'), who: one || _caT('ca_wall_an_admin') };
}
function draftWallWhen(iso){
  const t = Date.parse(iso || ''); if (!t) return '';
  const d = new Date(t), loc = (typeof langLocale === 'function') ? langLocale() : undefined;
  const same = (typeof todayISO === 'function') && String(iso).slice(0, 10) === todayISO();
  try { return same ? d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString(loc, { day: 'numeric', month: 'short' }); } catch (_){ globalThis.hatiQuiet?.('copilotacts:draftWallWhen', _); return ''; }
}
/* the card's reason: what is true, in plain words */
function draftWallWhyHtml(){
  const W = draftWallSay();
  return `<p class="ca-why ca-wall"><b>${_caE(W.head)}</b>${_caE(W.body)}</p>`;
}
/* the card's one way forward: the ask, or that it was asked and where it waits */
function draftWallActHtml(){
  const W = draftWallSay(), a = draftWallAsked();
  if (a) return `<span class="ca-wall-asked" data-ca-wall-act>${_caE(_caT('ca_wall_asked', { who: W.who, when: draftWallWhen(a.createdAt) }))}</span>`;
  return `<button type="button" class="ui-btn ui-btn-sm ui-btn-primary" data-ca-wall-act data-ca-wall-ask>${_caE(W.ask)}</button>`;
}
let _draftWallBusy = false;
async function draftWallSend(){
  if (_draftWallBusy || typeof window.stAskDirect !== 'function') return null;
  _draftWallBusy = true;
  try {
    const r = await window.stAskDirect(DRAFT_WALL_PANEL, _caT('ca_wall_what'), '');
    if (typeof document !== 'undefined') document.querySelectorAll('[data-ca-wall-act]').forEach(el => { el.outerHTML = draftWallActHtml(); });
    return r;
  } finally { _draftWallBusy = false; }
}
/* a door with no card of its own (the Guide's row, the form, an upload): the same words and the same press */
function draftWallToast(){
  if (typeof toast !== 'function') return;
  const W = draftWallSay(), a = draftWallAsked();
  if (a) { toast(_caT('ca_wall_asked', { who: W.who, when: draftWallWhen(a.createdAt) }), 'warn'); return; }
  toast(W.head + ' ' + W.body, 'warn', { action: { label: W.ask, onClick(){ draftWallSend(); } } });
}
if (typeof document !== 'undefined' && document.addEventListener && !document._caWallWired){
  document._caWallWired = true;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-ca-wall-ask]') : null; if (!b) return;
    e.preventDefault(); e.stopPropagation(); b.disabled = true; Promise.resolve(draftWallSend()).catch(err => globalThis.hatiQuiet?.('copilotacts:load (2)', err));
  }, true);
}
function caDraftCardHtml(a, i){
  const B = (act, label, lead, extra) => `<button type="button" class="ui-btn ui-btn-sm${lead ? ' ui-btn-primary' : ''}" data-ca-act="${act}" data-ca-turn="${i}"${extra || ''}>${_caE(label)}</button>`;
  if (a.state === 'reading') return `<div class="ca-card"><p class="ca-foot" style="margin:0">${(typeof busyHtml === 'function') ? busyHtml(_caT('ca_draft_reading')) : _caE(_caT('ca_draft_reading'))}</p></div>`;
  /* no paper on any shelf this person may draft from: said, with the request as the way forward */
  if (a.state === 'none' && !(a.options || []).length){
    const req = (typeof openIntakeForm === 'function') ? `<div class="ca-acts">${B('request', _caT('ca_draft_request'), true)}</div>` : '';
    return `<div class="ca-card" data-ca-card="${i}"><div class="ca-ct">${_caE(_caT('ca_draft_nothing'))}</div>${a.why ? `<p class="ca-why">${_caE(a.why)}</p>` : ''}${req}</div>`;
  }
  const best = caDraftBest(a), who = caDraftWho(a);
  /* THE FORM IS ON THE DESK (round 4, "One sheet"): no card — what was read,
     in his own words, and the form one press away should it have been closed */
  /* BUILT NEW (owner, 3 Dec 2026): the card says what is true — Create a template › From nothing is open with the words,
     nothing is made until Propose there (the facts pop-up first) — and its one button opens that page again */
  if (a.state === 'opened' && a.scratch){
    /* WITHOUT THE RIGHT TO WRITE NEW PAPER, JAMBO SAYS THE RULE AND ITS WAY (7b): New agreement opened on Our paper with
       the words, and the request is the proper step; never "propose", which they cannot */
    const mayBuild = typeof window.naNewPaperOk === 'function' ? window.naNewPaperOk() : true;
    if (!mayBuild) return `<div class="ca-card ca-dr-said" data-ca-card="${i}"><p class="ca-say">${_caE(_caT(a.scratch === 'nofit' ? 'ca_dr_scratch_nofit_wall' : 'ca_dr_scratch_asked_wall'))}</p><div class="ca-acts">${B('request', _caT('sx_send_request'), true)}${B('form', _caT('ca_dr_scratch_again'), false)}</div></div>`;
    return `<div class="ca-card ca-dr-said" data-ca-card="${i}"><p class="ca-say">${_caE(_caT(a.scratch === 'nofit' ? 'ca_dr_scratch_nofit' : 'ca_dr_scratch_asked'))}</p><div class="ca-acts">${B('form', _caT('ca_dr_scratch_again'), false)}${B('ask', _caT('ca_dr_change'), false)}</div></div>`;
  }
  if (a.state === 'opened'){
    /* as drawn: what was read — the agreement the words name, and with whom */
    const what = caDraftWhatOf(a.sentence);
    /* AS DRAWN, THE PARTY AND THE PAPER IN BOLD ("with **Velta Cars** … our
       **Mutual NDA**"): marked before the line is escaped, made bold after */
    const bo = t => '\u0001' + t + '\u0002';
    const read = what && who ? _caT('ca_dr_opened_what_with', { what, who: bo(who) }) : what ? _caT('ca_dr_opened_what', { what })
      : who ? _caT('ca_dr_opened_with', { who: bo(who) }) : _caT('ca_dr_opened');
    /* picked when clear (24 Oct 2026): said as picked, with its way back on the sheet (Change paper) */
    /* their paper (24 Oct 2026, as drawn): said as the tab he opened, and what is left to do */
    const said = a.paper === 'theirs' ? _caT('ca_dr_opened_theirs')
      : [read, best ? _caT(a.picked ? 'ca_dr_opened_picked' : 'ca_dr_opened_best', { name: bo(best.name) }) : '', _caT('ca_dr_opened_tail')].filter(Boolean).join(' ');
    const html = _caE(said).replace(/\u0001/g, '<b>').replace(/\u0002/g, '</b>');
    return `<div class="ca-card ca-dr-said" data-ca-card="${i}"><p class="ca-say">${html}</p><div class="ca-acts">${B('form', _caT('ca_dr_open_again'), false)}${B('ask', _caT('ca_dr_change'), false)}</div></div>`;
  }
  const may = (typeof canEdit !== 'function') || canEdit();
  /* AS THE DEMO DRAWS IT: WHAT is the agreement the paper makes (a HaTi
     template's own title, "Mutual Non-Disclosure Agreement"), FROM is the
     paper it starts from — its name where that is not the title already,
     then its shelf */
  const what = best ? (caDraftTitleOf(best) || best.name) : _caT('ca_dr_what_none');
  const shelf = best ? ((typeof draftBucketLabel === 'function' && draftBucketLabel(best.kind)) || '') : '';
  const from = best ? [best.name !== what ? best.name : '', shelf].filter(Boolean).join(' · ') : _caT('ca_dr_from_none');
  const rows = [
    [_caT('ca_dr_what'), _caE(what)],
    [_caT('ca_dr_from'), _caE(from)],
    [_caT('ca_dr_with'), who ? _caE(who) : `<span class="ca-dr-owed">${_caE(_caT('ca_dr_with_none'))}</span>`],
    [_caT('ca_dr_stream'), `<span class="ca-dr-quiet">${_caE(_caT('ca_dr_stream_form'))}</span>`],
  ];
  const dl = `<dl class="ca-dl">${rows.map(([k, v]) => `<dt>${_caE(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  /* A DEAD BUTTON SAYS WHY: a viewer may not create, and the card says so where HaTi knows it */
  const no = _caT('ca_wall_head');
  const open = may ? B('form', _caT('ca_dr_open'), true)
    : `${draftWallActHtml()}<button type="button" class="ui-btn ui-btn-sm" disabled aria-disabled="true" title="${_caE(no)}">${_caE(_caT('ca_dr_open'))}</button>`;
  /* NO SILENT FAILURE: with no model, or a model that failed, the card says how it matched */
  const note = a.aiError ? `<p class="ca-foot">${_caE(a.aiError)}</p>` : !a.ai ? `<p class="ca-foot">${_caE(_caT('ca_dr_no_ai'))}</p>` : '';
  return `<div class="ca-card ca-dr" data-ca-card="${i}"><div class="ca-ct">${_caE(_caT('ca_dr_new'))}<span class="ca-dr-sp"></span><span class="pd-pill is-quiet"><i></i>${_caE(_caT('ca_dr_not_yet'))}</span></div>
    ${dl}${may ? '' : draftWallWhyHtml()}<div class="ca-acts">${open}${B('ask', _caT('ca_dr_change'), false)}</div>${note}</div>`;
}
function caDraftPress(i, act, btn){
  const m = caTurn(i); const a = m && m.act; if (!a) return;
  if (act === 'request'){ if (typeof openIntakeForm === 'function') openIntakeForm({ need: a.sentence, title: (typeof intakeTitleFrom === 'function') ? intakeTitleFrom(a.sentence) : '' }); return; }
  if (act === 'form'){ if (a.scratch && typeof scratchSheetOpen === 'function'){ scratchSheetOpen({ asked: a.sentence, why: a.scratch, prefill: a.prefill || {} }); return; } caDraftForm(a); return; }
  /* CHANGE THE ASK: the sentence goes back into the box, to be said again */
  if (act === 'ask'){
    const inp = (typeof document !== 'undefined') ? document.getElementById('igd-input') : null; if (!inp) return;
    inp.value = a.sentence || '';
    try { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caDraftPress', _);}
    if (typeof chatFieldGrow === 'function') chatFieldGrow(inp);
  }
}

/* ============================================================
   THE PAPER'S JOBS (Young, 7 Oct 2026 — the "one-stop shop" proposals)
   ============================================================
   Three jobs a person can ASK for on a contract — typed, or one press on the
   Paper's prepared asks — each answered with a CARD that names what it will do
   and carries the product's OWN act. Read here, no model call:
   - READY: "get it ready to sign" — signBlockers(c), the ONE list the Sign
     button reads, one row per gap with a door to where it is settled. Read
     LIVE at every paint, so a gap settled elsewhere leaves the card.
   - OBLIG: "find its obligations" — runFindObligations(c): a reading already
     made is offered, not paid for again; nothing is filed for the reader.
   - STD: "draft redlines from our standards" — rlPrepareRedlines(c) on the
     negotiation page, which asks first and sends nothing.
   The contract is a chosen #, a typed reference, or the paper that is up. */
const CA_JOBS = ['ready', 'oblig', 'std', 'obls', 'risks'];
const CA_JOB_RE = {
  ready: /\b(?:ready to sign|ready for signing|ready for signature|what(?:'s| is)? (?:left|stopping|blocking)\b.*\bsign)/i,
  oblig: /\b(?:find|read|pull out|extract)\s+(?:its|the|all|this contract'?s)?\s*obligations\b/i,
  std: /\b(?:draft|prepare|propose|make)\b.*\b(?:redlines?|changes)\b.*\b(?:standards?|playbook)\b|\bdraft from our standards\b/i,
  /* THE PAPER'S OWN LISTS, each row a door onto its words (Young, 8 Oct 2026) */
  obls: /^\s*(?:what|which|show|list|any)\b[^?]*\b(?:obligations?|duties)\b/i,
  risks: /^\s*(?:what|which|show|list|any|are there)\b[^?]*\b(?:risks?|watch[- ]?outs?|red flags?)\b/i,
};
/* A contract named in the ask (# or a reference), or the paper that is UP —
   not one left behind on the map (the lists answer about the paper in view). */
function caNamedOrUp(q){
  for (const [label, v] of _caChosen) if (v.kind === 'contract' && q.includes(label)) return caFindContract(q);
  if (/\b[A-Z]{2,4}-[A-Z0-9]+\b/.test(String(q))) return caFindContract(q);
  return (typeof igPaperUp === 'function' && igPaperUp()) ? caOpenContract() : null;
}
function caReadJob(q){
  const kind = CA_JOBS.find(k => CA_JOB_RE[k].test(q)); if (!kind) return null;
  if (kind === 'obls' || kind === 'risks'){
    const c = caNamedOrUp(q); if (!c) return null;
    return kind === 'risks' ? caRiskList(c) : caObligList(c);
  }
  /* NO CONTRACT, NO CARD: "find obligations due next week" on the Board is
     a question for the board, not a job — it goes on as before. */
  const c = caFindContract(q); if (!c) return null;
  return { kind, cid: c.id, state: 'ready' };
}
/* The rows of a list card and the passages they open: a row with words on
   the paper carries its passage's place in `quotes` (one per distinct passage). */
function caRowsWithQuotes(rows){
  const quotes = [], at = new Map();
  rows.forEach(r => { const t = String(r.quote || '').trim(); if (t.length < 6) { r.qk = -1; return; }
    if (!at.has(t)){ at.set(t, quotes.length); quotes.push({ text: t, ob: !!r.ob }); }
    r.qk = at.get(t); });
  return quotes;
}
/* RISKS: the ONE list (riskItemsOf), open ones first. Nothing recorded yet →
   null, and the question goes to Copilot, whose answer quotes the paper. */
function caRiskList(c){
  const all = (typeof riskItemsOf === 'function') ? riskItemsOf(c) : [];
  if (!all.length) return null;
  const open = all.filter(it => !it.dismissed && !it.drafted && !it.covered);
  const rows = (open.length ? open : all).map(it => ({
    title: (typeof riskTitleOf === 'function') ? riskTitleOf(it) : (it.title || ''),
    why: (typeof riskWhyOf === 'function') ? riskWhyOf(it) : (it.why || ''),
    sev: it.sev || 'med', quote: it.quote || '' }));
  return { kind: 'risks', cid: c.id, state: 'ready', rows, open: open.length, total: all.length, quotes: caRowsWithQuotes(rows) };
}
/* OBLIGATIONS: what is recorded on the contract. Nothing recorded → the find
   card (the existing reading, offered not paid for twice). */
function caObligList(c){
  const obs = Array.isArray(c.obligations) ? c.obligations.filter(Boolean) : [];
  if (!obs.length) return { kind: 'oblig', cid: c.id, state: 'ready' };
  const rows = obs.map(o => ({
    title: String(o.desc || o.title || ''),
    due: (() => { try { const d = (typeof obligationDueSay === 'function') ? obligationDueSay(o, c) : null;
      return d && typeof d === 'object' ? [d.day, d.sub].filter(Boolean).join(' · ') : String(o.due || ''); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caObligList', _); return String(o.due || ''); } })(),
    theirs: o.party === 'theirs', done: (typeof obState === 'function' ? obState(o) : o.status) === 'done',
    quote: o.quote || '', ob: true }));
  return { kind: 'obls', cid: c.id, state: 'ready', rows, quotes: caRowsWithQuotes(rows) };
}
/* Where each gap is settled — the room's own tabs and pages, nothing new. */
function caReadyDoor(key){
  if (key === 'negotiation') return 'nego';
  if (key === 'form-fill' || key === 'ho-blanks') return 'contract';
  if (key === 'hold' || key === 'fields' || (typeof READINESS_FIELD_KEYS !== 'undefined' && READINESS_FIELD_KEYS.includes(key))) return 'terms';
  return 'sign';
}
function caJobCardHtml(a, i){
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  const B = (act, label, lead) => `<button type="button" class="ui-btn ui-btn-sm${lead ? ' ui-btn-primary' : ''}" data-ca-act="${act}" data-ca-turn="${i}">${_caE(label)}</button>`;
  if (!c) return `<div class="ca-card" data-ca-card="${i}"><div class="ca-ct">${_caE(_caT('ca_job_' + a.kind))}</div><p class="ca-why">${_caE(_caT('ca_send_which'))}</p></div>`;
  const head = `<dl class="ca-dl"><dt>${_caE(_caT('ca_l_contract'))}</dt><dd>${_caE(caRef(c) + ' · ' + (c.name || ''))}</dd></dl>`;
  if (a.kind === 'risks' || a.kind === 'obls') return caListCardHtml(a, i, c, head);
  if (a.kind === 'ready'){
    const done = /^(Signed|Executed|Active|Expired|Terminated)$/.test(String(c.status || ''));
    const bl = done ? [] : ((typeof signBlockers === 'function') ? signBlockers(c) : []);
    const rows = bl.map((b, k) => `<li class="ca-gap"><span>${_caE(b.label)}</span>${B('gap:' + k, _caT('ca_ready_go_' + caReadyDoor(b.key)), false)}</li>`).join('');
    const title = done ? _caT('ca_ready_signed') : bl.length ? _caT(bl.length === 1 ? 'ca_ready_n_one' : 'ca_ready_n_other', { n: bl.length }) : _caT('ca_ready_none');
    return `<div class="ca-card" data-ca-card="${i}"><div class="ca-ct">${_caE(title)}</div>${head}
      ${rows ? `<ul class="ca-gaps">${rows}</ul>` : ''}
      ${done ? '' : `<div class="ca-acts">${B('gap:sign', _caT('ca_ready_open_sign'), !bl.length)}</div>`}
      <p class="ca-foot">${_caE(_caT('ca_ready_foot'))}</p></div>`;
  }
  const lead = a.kind === 'oblig' ? 'ca_oblig_go' : 'ca_std_go';
  const frozen = a.kind === 'std' && typeof negoExecuted === 'function' && negoExecuted(c);
  return `<div class="ca-card" data-ca-card="${i}"><div class="ca-ct">${_caE(_caT('ca_job_' + a.kind))}</div>${head}
    <p class="ca-foot" style="margin-top:0">${_caE(_caT(frozen ? 'ca_std_frozen' : 'ca_' + a.kind + '_says'))}</p>
    ${frozen || a.state === 'done' ? '' : `<div class="ca-acts">${B('run', _caT(lead), true)}</div>`}
    ${a.state === 'done' ? `<p class="ca-said is-ok">${_caE(_caT('ca_job_opened'))}</p>` : ''}</div>`;
}
/* A list whose rows are doors: a row with its words on the paper takes the
   reader there (data-ig-cite, the answer chips' own door); a row without says
   so on its hover. */
function caListCardHtml(a, i, c, head){
  const risks = a.kind === 'risks';
  const rows = (a.rows || []).map(r => {
    const door = r.qk >= 0 ? ` data-ig-cite="${i}:${r.qk}" tabindex="0" role="button" title="${_caE(_caT('ca_row_go'))}"` : ` title="${_caE(_caT('ca_row_no_words'))}"`;
    const tag = risks ? `<span class="ca-sev is-${_caE(r.sev)}">${_caE(_caT('ca_sev_' + (r.sev === 'high' ? 'high' : r.sev === 'low' ? 'low' : 'med')))}</span>`
      : `<span class="ca-sev ${r.theirs ? 'is-low' : 'is-med'}">${_caE(_caT(r.theirs ? 'ca_ob_theirs' : 'ca_ob_ours'))}</span>`;
    const sub = risks ? r.why : r.due;
    return `<li class="ca-row${r.qk >= 0 ? ' is-door' : ''}"${door}>${tag}<span class="ca-row-b"><b>${_caE(r.title)}</b>${sub ? `<small>${_caE(sub)}</small>` : ''}</span>${r.qk >= 0 ? '<span class="ca-row-go" aria-hidden="true">›</span>' : ''}</li>`;
  }).join('');
  const n = (a.rows || []).length;
  const title = risks ? _caT(n === 1 ? 'ca_risks_n_one' : 'ca_risks_n_other', { n }) : _caT(n === 1 ? 'ca_obls_n_one' : 'ca_obls_n_other', { n });
  const foot = risks && a.open === 0 ? _caT('ca_risks_all_handled') : _caT('ca_list_foot');
  return `<div class="ca-card" data-ca-card="${i}"><div class="ca-ct">${_caE(title)}</div>${head}<ul class="ca-rows">${rows}</ul><p class="ca-foot">${_caE(foot)}</p></div>`;
}
async function caJobPress(i, act, btn){
  const m = caTurn(i); const a = m && m.act; if (!a) return;
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null; if (!c) return;
  if (a.kind === 'ready' && String(act).startsWith('gap:')){
    const k = act.slice(4);
    const bl = (typeof signBlockers === 'function') ? signBlockers(c) : [];
    const b = k === 'sign' ? null : bl[Number(k)];
    const door = b ? caReadyDoor(b.key) : 'sign';
    if (b && door === 'terms' && typeof openWorkspace === 'function' && typeof focusKeyTerms === 'function'){
      openWorkspace(c.id); try { focusKeyTerms(getContract(c.id), (b.fields && b.fields[0]) || b.key); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caJobPress (1)', _);}
      return;
    }
    if (typeof agGo === 'function') agGo(door, c.id);
    return;
  }
  if (act !== 'run') return;
  if (a.kind === 'oblig'){
    if (typeof runFindObligations !== 'function') return;
    await runFindObligations(c);
  } else if (a.kind === 'std'){
    if (typeof openRedlineWorkbench === 'function') openRedlineWorkbench(c.id);
    if (typeof rlPrepareRedlines === 'function'){ const cc = getContract(c.id); setTimeout(() => { try { Promise.resolve(rlPrepareRedlines(cc)).catch(err => globalThis.hatiQuiet?.('copilotacts:caJobPress (2)', err)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caJobPress (3)', _);} }, 0); }
  }
  a.state = 'done';
  if (typeof renderIntelDock === 'function') renderIntelDock();
}
/* ============================================================
   MORE JOBS, EACH ENDING IN ITS OWN DOOR (step 5 of the Home-first build,
   Young 8 Oct 2026: "build all the steps")
   ============================================================
   Read from the words alone (no model, nothing spent). Each card names the
   contract and what ONE press will open; the press opens HaTi's own screen for
   that act — the send screen, the Signing tab's approval card, the hold
   question, the filing rows, the amendment dialog, the negotiation memo, the
   Paper's own tabs, the Negotiate page — and the person decides there (rule
   7). Copilot sends, holds, files and signs nothing by itself, and no second
   form is built for any of it (rule 2). A job that changes the wording or a
   lock opens the Negotiate page (Home first: wording stays there). */
const CA_DOORS = [
  ['sendback', /\b(?:send|hand)\b[^.?!]*\b(?:round|it|this|them|changes)\b[^.?!]*\bback\b|\bsend (?:what is|what's) waiting\b/i],
  ['signlink', /\b(?:send|share|issue)\b[^.?!]*\bfor sign(?:ing|ature)\b|\bsigning link\b/i],
  ['resend', /\b(?:re-?send|send again)\b[^.?!]*\blink\b|\bfresh link\b|\blink\b[^.?!]*\bexpired\b/i],
  ['adviser', /\b(?:share|send|show)\b[^.?!]*\b(?:lawyer|adviser|advisor|counsel)\b/i],
  /* "with tracked changes" sends a Word copy; "show the tracked changes" is the Redlines (22 Oct 2026) */
  ['word', /\bword (?:version|file|copy|document)\b|\bwith tracked changes\b/i],
  ['approval', /\b(?:ask|request|get)\b[^.?!]*\bapproval\b|\bremind\b[^.?!]*\bapprov/i],
  ['chase', /^\s*(?:please\s+)?chase\b/i],
  ['done', /\bmark\b[^.?!]*\b(?:done|paid|complete|completed|delivered)\b/i],
  ['hold', /\b(?:put|place)\b[^.?!]*\bon hold\b/i],
  ['refile', /\b(?:move|re-?file)\b[^.?!]*\b(?:stream|folder)\b|^\s*(?:please\s+)?re-?file\b/i],
  ['amend', /\b(?:make|create|start|draft)\b[^.?!]*\bamendment\b|\bamend (?:it|this|the)\b|^\s*(?:please\s+)?(?:amend|an? amendment|amendments?|ändra avtalet|tillägg)\s*[.!?]?\s*$/i],
  ['memo', /\bstatus (?:note|update|memo|report)\b|\bnegotiation memo\b/i],
  ['open', /\bwhat(?:'s| is)? (?:still )?open\b|\bwhere (?:does|do) (?:the deal|we|it) stand\b/i],
  ['minor', /\baccept\b[^.?!]*\b(?:small|minor|wording)\b/i],
  ['counter', /^\s*(?:please\s+)?counter\b/i],
  ['lock', /\b(?:hand|give|pass)\b[^.?!]*\block\b/i],
];
/* THE WORD DOOR SENDS A WORD COPY OUT (owner, 18 Oct 2026: "Fix the Word
   file door misread next"): "add a word file", "upload a word file", "we got
   a word copy", "import the word file" bring one in, and "download a word
   copy" keeps one here — none of them is a copy for the other side, unless
   the words also send it ("send them the word file"). */
const CA_DOOR_NOT = {
  word: t => !CA_FILE_OUT.test(t) && (CA_MENU_INBOUND.test(t) || CA_FILE_KEEP.test(t)),
};
function caReadDoor(q){
  const hit = CA_DOORS.find(([k, re]) => re.test(q) && !(CA_DOOR_NOT[k] && CA_DOOR_NOT[k](q))); if (!hit) return null;
  /* "where does the deal stand?" IS its door; any other question of where is not a press */
  if (hit[0] !== 'open' && (CA_WHERE_RE.test(q) || /^\s*where\b/i.test(q))) return null;
  const c = caFindContract(q); if (!c) return null;
  /* a Viewer is offered no door that acts; "what is still open" is a reading. Jambo answers in words instead, and his
     instructions tell him to say a Viewer reads only (whoAsksSays) */
  if (hit[0] !== 'open' && typeof window.mayActOn === 'function' && !window.mayActOn(c)) return null;
  return { kind: 'door', door: hit[0], cid: c.id, state: 'ready' };
}
/* the Signing tab's own approval card (#sa-card): asked and reminded there */
/* since stage 5 of the one-page Home plan, Jambo's Before you sign face on
   Home (pdSignOpen); the phone keeps the room's own */
function caRoomSign(c){
  if (typeof pdSignOpen === 'function' && !(typeof window !== 'undefined' && window.innerWidth && window.innerWidth < 768) && pdSignOpen(c.id)) return;
  if (typeof openWorkspace === 'function') openWorkspace(c.id); if (typeof roomGoTab === 'function') try { roomGoTab(getContract(c.id) || c, 'sign'); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caRoomSign', _);} }
const CA_DOOR_GO = {
  sendback: c => (typeof pdSendWaiting === 'function') ? pdSendWaiting(c) : (typeof openRedlineWorkbench === 'function' && openRedlineWorkbench(c.id)),
  signlink: c => openShareModal(c, { purpose: 'sign' }),
  resend: c => openShareModal(c, { purpose: 'negotiate' }),
  adviser: c => openShareModal(c, { purpose: 'advise' }),
  word: c => openShareModal(c, { purpose: 'negotiate' }),
  approval: c => caRoomSign(c),
  chase: c => pdOpenOnHome(c.id, 'oblig'),
  done: c => pdOpenOnHome(c.id, 'oblig'),
  /* the one end-or-pause door, its hold answer chosen (owner picked "One question", 15 Oct 2026) */
  hold: c => (typeof endOrPauseOpen === 'function') ? endOrPauseOpen(getContract(c.id) || c, { pick: 'hold' }) : false,
  refile: c => { if (typeof openWorkspace === 'function') openWorkspace(c.id); if (typeof ovOpenFiling === 'function') ovOpenFiling(getContract(c.id) || c); },
  /* the Amend face beside the signed paper (owner, 15 Oct 2026); the dialog where Home has no paper */
  amend: c => ((typeof pdAmendOpen === 'function' && pdAmendOpen(c.id)) ? true : openCreateAmendmentModal(getContract(c.id) || c)),
  memo: c => openNegoMemo(getContract(c.id) || c),
  /* the Board's deal board view went (owner, 15 Oct 2026): a point opens on Jambo's Redlines face */
  open: c => (typeof pdRedOpen === 'function') ? pdRedOpen(c.id) : openRedlineWorkbench(c.id),
  minor: c => (typeof pdRedOpen === 'function') ? pdRedOpen(c.id) : openRedlineWorkbench(c.id),
  counter: c => openRedlineWorkbench(c.id),
  lock: c => openRedlineWorkbench(c.id),
};
/* the function each door needs, so a stage that does not load it greys the card in words */
/* A DOOR THIS CONTRACT HAS SHUT SAYS WHY, AND OFFERS NO BUTTON (owner, 15 Oct
   2026: "a button that will not take you anywhere is a waste — simply give a
   reason"): the door's own answer, never a second rule */
const CA_DOOR_SHUT = { amend: c => (typeof amendmentShutWhy === 'function') ? amendmentShutWhy(c) : '' };
const CA_DOOR_NEEDS = { sendback: 'openRedlineWorkbench', signlink: 'openShareModal', resend: 'openShareModal', adviser: 'openShareModal', word: 'openShareModal',
  approval: 'openWorkspace', chase: 'pdOpenOnHome', done: 'pdOpenOnHome', hold: 'contractSetHold', refile: 'ovOpenFiling', amend: 'openCreateAmendmentModal',
  memo: 'openNegoMemo', open: 'openRedlineWorkbench', minor: 'openRedlineWorkbench', counter: 'openRedlineWorkbench', lock: 'openRedlineWorkbench' };
function caDoorCardHtml(a, i){
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  const B = (act, label, lead) => `<button type="button" class="ui-btn ui-btn-sm${lead ? ' ui-btn-primary' : ''}" data-ca-act="${act}" data-ca-turn="${i}">${_caE(label)}</button>`;
  const head = c ? `<dl class="ca-dl"><dt>${_caE(_caT('ca_l_contract'))}</dt><dd>${_caE(caRef(c) + ' · ' + (c.name || ''))}</dd></dl>` : '';
  const may = !!(c && typeof window[CA_DOOR_NEEDS[a.door]] === 'function');
  const shut = c && CA_DOOR_SHUT[a.door] ? CA_DOOR_SHUT[a.door](c) : '';
  return `<div class="ca-card" data-ca-card="${i}"><div class="ca-ct">${_caE(_caT('ca_door_' + a.door))}</div>${head}
    <p class="ca-foot" style="margin-top:0">${_caE(_caT('ca_door_' + a.door + '_says'))}</p>
    ${a.state === 'done' ? `<p class="ca-said is-ok">${_caE(_caT('ca_job_opened'))}</p>`
      : shut ? `<p class="ca-why">${_caE(shut)}</p>`
      : may ? `<div class="ca-acts">${B('door', _caT('ca_door_' + a.door + '_go'), true)}</div>`
      : `<p class="ca-why">${_caE(_caT('ca_door_cannot'))}</p>`}</div>`;
}
async function caDoorPress(i, act){
  const m = caTurn(i); const a = m && m.act; if (!a || act !== 'door') return;
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null; if (!c) return;
  if (CA_DOOR_SHUT[a.door] && CA_DOOR_SHUT[a.door](c)) return;
  const go = CA_DOOR_GO[a.door]; if (typeof go !== 'function') return;
  let r = null;
  try { r = await go(c); } catch (e){ if (typeof toast === 'function') toast((e && e.message) || String(e), 'err'); return; }
  if (r === false) return;
  a.state = 'done';
  if (typeof renderIntelDock === 'function') try { renderIntelDock(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caDoorPress', _);}
}

/* ---- ASK JAMBO FOR ANY MENU ROW (owner, 15 Oct 2026: "You can ask jambo for
   share or, negotiate or export, add a signed document or ask adviser etc. You
   can ask in short or in full and the button comes up on hati in an instant") ----
   Read from the words alone (no model, nothing spent). The card's button IS the
   Menu tab's own row (pdMenuGroups, the ⋯ menu's builder), with its own label
   and, where it is grey, its own reason; a press opens the Menu tab on that
   contract and presses that row (pdMenuPress), so the card and the row are one
   act (rule 2) and nothing happens until the person presses (rule 7). Older
   readings keep their words: share, negotiate, sign and fill are places, the
   adviser link, the memo and an amendment are doors. */
const CA_MENU = [
  ['export', /^\s*(?:please\s+)?(?:export|download|print|exportera|ladda ner|skriv ut)\b(?![^.?!]*\b(?:pdf|word)\b)/i, ['#ws-pdf', '#ws-word', '#ws-pdf-record']],
  ['pdf', /\bpdf\b|\bclean copy\b|\bren kopia\b/i, ['#ws-pdf']],
  ['wordx', /\b(?:export|download|save|exportera|ladda ner|spara)\b[^.?!]*\bword\b|\b(?:as|in|to|till|som) (?:an? |en )?word\b/i, ['#ws-word']],
  /* the sealed record as a FILE; "show me the audit trail" is History (22 Oct 2026) */
  ['record', /\b(?:sealed|audit)\s+(?:record|copy)\b|\bsealed\s+trail\b|\b(?:download|export|print|pdf|save)\b[^.?!]*\baudit\s+trail\b|\baudit\s+trail\b[^.?!]*\b(?:pdf|download|export|file)\b/i, ['#ws-pdf-record']],
  ['signed', /\b(?:add|attach|link|upload|lägg till|bifoga)\b[^.?!]*\b(?:signed|undertecknat)\b|\bsigned (?:document|copy|agreement)\b/i, ['#ws-m-link']],
  ['adviser', /\b(?:ask|consult|get|fråga)\b[^.?!]*\b(?:adviser|advisor|lawyer|counsel|rådgivare|jurist)\b|^\s*(?:an? )?(?:adviser|advisor|rådgivare)\s*$|\b(?:adviser|advisor|rådgivar)(?:e|en)?\s*(?:link|länk)|\b(?:send|share|skicka|dela)\b[^.?!]*\bto (?:our|an?|the) (?:adviser|advisor|lawyer|counsel|outside counsel)\b/i, ['#ws-advice']],
  ['import', /\bimport\b|\bimportera\b|\btheir (?:word )?(?:file|response|markup)\b/i, ['#ws-import']],
  ['compare', /\bcompare\b|\bjämför\b/i, ['#ws-compare']],
  ['filing', /\bfiling\b|\barkivering\b|\bstream\b/i, ['#ws-filing']],
  ['mynote', /\bmy notes?\b|\bprivate note\b|\bmina anteckningar\b/i, ['#ws-mynote']],
  /* the way back keeps its own rows; ending or pausing is the one door (End or pause, 15 Oct 2026) */
  ['restore', /\bunarchive\b|\brestore\b|\båterställ\b/i, ['#ws-archive']],
  ['release', /\brelease\b|\bsläpp\b|\bunfreeze\b/i, ['#ws-hold']],
  ['end', /\barchive\b|\barkivera\b|\bhold\b|\bpausa\b|\bfreeze\b|\bfrys\b|\bdecline\b|\bavböj\b|\bend or pause\b|\bclose (?:this|it|the deal|the contract)\b|\bstäng (?:det|avtalet|affären)\b/i, ['#ws-end']],
  ['reopen', /\bre-?open\b|\böppna igen\b/i, ['#ws-reopen']],
  ['delete', /\bdelete\b|\bradera\b|\bta bort utkastet\b/i, ['#ws-delete']],
  ['review', /\b(?:ask for|internal|request a?)\s*(?:a\s+)?review\b|\breview by (?:a |our )?(?:colleague|legal|someone)\b|\b(?:ask|get) (?:a colleague|someone|legal) to review\b|\bgranskning\b/i, ['[data-ig-review]']],
  ['playbook', /\bplaybook\b|\bcheck\b[^.?!]*\bstandards\b/i, ['[data-ig-pbreview]']],
  ['prepare', /\bdraft from (?:our )?standards\b|\bprepare (?:the )?redlines\b/i, ['[data-rl-prepare]']],
  ['addclause', /\badd (?:a |new |another )?clause\b|\blägg till (?:en )?klausul\b/i, ['[data-rl-add-clause]']],
  ['editclause', /\bedit (?:a |the |this )?clause\b|\bredigera (?:en )?klausul\b/i, ['[data-rl-edit-clause]']],
];
const CA_MENU_MAX = 140;
/* THE ROWS READ OFF ONE LOOSE WORD ("stream", "check", "hold", "compare"…):
   where the map is sure the sentence means something else, it is not a
   press (jmOverrules, 22 Oct 2026). The file rows read what the file is. */
const CA_MENU_LOOSE = ['filing', 'playbook', 'compare', 'restore', 'release', 'end', 'reopen', 'delete', 'mynote'];
/* a question about the thing ("who are the signers?") is for Jambo to answer, not a press */
const CA_MENU_ASKS = /^\s*(?:what|who|whom|why|how|when|which|where|vad|vem|varför|hur|när|vilken|vilka)\b/i;   // a longer question is a question for the model, not a press
/* A QUESTION OF WHERE IS NEVER A PRESS (owner, 22 Oct 2026: "show me where i
   can edit our standards for the procurement stream" pressed the open
   contract's Filing row): asking to be shown, taken or told where goes on to
   the map and the model, whatever row word it carries */
const CA_WHERE_RE = /^\s*(?:please\s+)?(?:(?:can|could) you\s+)?(?:(?:show|tell)\s+(?:me|us)\s+(?:where|how to (?:get|find))\b|(?:take|bring|point|guide|walk)\s+(?:me|us)\b|how (?:do|can) (?:i|we) (?:get|go) to\b|visa mig var\b|ta mig\b|var (?:kan|hittar|ändrar|finns)\b|hur hittar jag\b)/i;
/* TWO ROWS THAT MISREAD A FILE COMING IN (owner, 18 Oct 2026: "Fix the Menu
   reader's pdf and import misreads"). The PDF row is a copy going OUT: "I want
   to upload a pdf", "add a signed pdf", "we got a pdf" bring a file in, so the
   row is not read and the words go on to the doors that bring one in (the
   signed-document row, the upload). The import row brings in THEIR file — the
   other side's Word response — so it is read only where the words say whose:
   "import from excel" and "import our old contracts" are the Import page's. */
const CA_MENU_INBOUND = /(?<!\p{L})(?:upload\p{L}*|attach\p{L}*|scan\p{L}*|drop\p{L}*|add(?:s|ed|ing)?|receiv\p{L}*|got|bring(?:ing)? in|import\p{L}*|ladda(?:r|de)? upp|bifoga\p{L}*|lägg(?:a|er)? (?:in|till)|skanna\p{L}*|fått|fick)(?!\p{L})/iu;
const CA_MENU_THEIR_FILE = /(?<!\p{L})(?:their|them|the other side|counterparty|response|reply|markup|mark-up|redlines?|changes|word|deras|motparten|svar(?:et)?|ändringar(?:na)?)(?!\p{L})/iu;
/* words that send a copy OUT to someone, and words that keep one HERE (the Word door, above) */
const CA_FILE_OUT = /(?<!\p{L})(?:send|sending|share|sharing|e-?mail|mail|forward|skicka|dela|mejla|maila)(?!\p{L})/iu;
const CA_FILE_KEEP = /(?<!\p{L})(?:download\p{L}*|export\p{L}*|save|print|exportera|ladda ner|spara|skriv ut)(?!\p{L})/iu;
const CA_MENU_NOT = {
  pdf: t => CA_MENU_INBOUND.test(t),
  import: t => !CA_MENU_THEIR_FILE.test(t),
  /* the Word download is a copy going out too: "upload it as word" is not it (18 Oct 2026) */
  wordx: t => CA_MENU_INBOUND.test(t) && !CA_FILE_OUT.test(t),
  /* changing a signed agreement is an amendment, not linking its signed copy (22 Oct 2026) */
  signed: t => /(?<!\p{L})(?:change|changing|amend|amending|modify|alter|update|updating|ändra|ändring)(?!\p{L})/iu.test(t),
};
function caReadMenu(q){
  const t = String(q || ''); if (t.length > CA_MENU_MAX || CA_MENU_ASKS.test(t) || CA_WHERE_RE.test(t)) return null;
  const hit = CA_MENU.find(([k, re]) => re.test(t) && !(CA_MENU_NOT[k] && CA_MENU_NOT[k](t))); if (!hit) return null;
  const c = caFindContract(t); if (!c) return null;
  return { kind: 'menu', menu: hit[0], sels: hit[2], cid: c.id, state: 'ready' };
}
/* the Menu tab's rows as drawn for this contract, by selector (a row the
   contract does not offer is absent; a grey one keeps its reason) */
function caMenuRows(c, sels){
  if (typeof document === 'undefined' || typeof pdMenuGroups !== 'function') return [];
  const box = document.createElement('div');
  try { box.innerHTML = pdMenuGroups(c).map(g => g.rows.join('')).join(''); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caMenuRows', _); return []; }
  return sels.map(sel => {
    const b = box.querySelector(sel); if (!b) return null;
    const x = b.cloneNode(true); x.querySelectorAll('[aria-hidden="true"], svg, .mnote').forEach(n => n.remove());
    return { sel, word: x.textContent.replace(/\s+/g, ' ').trim(), off: !!b.disabled, why: b.disabled ? (b.getAttribute('title') || '') : '' };
  }).filter(Boolean);
}
function caMenuCardHtml(a, i){
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  const rows = c ? caMenuRows(c, a.sels || []) : [];
  const head = c ? `<dl class="ca-dl"><dt>${_caE(_caT('ca_l_contract'))}</dt><dd>${_caE(caRef(c) + ' · ' + (c.name || ''))}</dd></dl>` : '';
  const live = rows.filter(r => !r.off);
  const btns = rows.map((r, k) => `<button type="button" class="ui-btn ui-btn-sm${!r.off && r === live[0] ? ' ui-btn-primary' : ''}" data-ca-act="menu:${k}" data-ca-turn="${i}"${r.off ? ` disabled aria-disabled="true" title="${_caE(r.why)}"` : ''}>${_caE(r.word)}</button>`).join('');
  const why = rows.length && !live.length ? rows.map(r => r.why).filter(Boolean)[0] || '' : '';
  return `<div class="ca-card" data-ca-card="${i}" data-ca-menu="${_caE(a.menu)}"><div class="ca-ct">${_caE(_caT('ca_menu_title'))}</div>${head}
    ${a.state === 'done' ? `<p class="ca-said is-ok">${_caE(_caT('ca_job_opened'))}</p>`
      : rows.length ? `<div class="ca-acts">${btns}</div>${why ? `<p class="ca-why">${_caE(why)}</p>` : `<p class="ca-foot">${_caE(_caT('ca_menu_foot'))}</p>`}`
      : `<p class="ca-why">${_caE(_caT('ca_menu_none'))}</p>`}</div>`;
}
function caMenuPress(i, act){
  const m = caTurn(i); const a = m && m.act; if (!a || !String(act).startsWith('menu:')) return;
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null; if (!c) return;
  const r = caMenuRows(c, a.sels || [])[Number(String(act).slice(5))];
  if (!r || r.off || typeof pdMenuPress !== 'function') return;
  if (pdMenuPress(c.id, r.sel) === false) return;
  a.state = 'done';
  if (typeof renderIntelDock === 'function') try { renderIntelDock(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caMenuPress', _);}
}

/* THE CHIPS ARE JAMBO'S WORDS (the one-page Home plan, stage 1; the owner
   picked "Chips" by name, 14 Oct 2026): on Home's Document they stand above
   the box at every turn, not only on an empty conversation, and say the next
   words for where THIS contract stands. The lead comes from the side panel's
   own checklist (needsYouOf), so the chip and the checklist cannot disagree:
   details owed → "fill in", their side waiting on us → "redline", your
   signature → "sign". The lead is amber because it is work owed. With
   nothing chosen (the wall of paper) they are the ways in. A press asks the
   word, so a chip and a typed word are one path (caReadPlace). */
const CA_CHIPS = ['redline', 'sign', 'history'];
/* the Contracts wall's ways in (owner, 28 Oct 2026: "remove board and add reads") */
const CA_CHIPS_WALL = ['upload', 'draft', 'reads', 'calendar'];
/* ON THE WALL THE TWO WAYS IN ARE SAID IN FULL (the overnight work order,
   steps 3 and 4): "upload a document" first, "draft a new agreement" — words
   Jambo reads (CA_PLACES), so the chip and the typed word are one path */
const CA_CHIP_WALL_WORD = { upload: 'ca_wall_upload', draft: 'ca_wall_draft' };
function caChipLead(c){
  let need = [];
  try { need = ((typeof needsYouOf === 'function') ? needsYouOf(c) : []).map(x => x && x.kind); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caChipLead', _); need = []; }
  if (need.includes('details')) return 'fill';
  if (need.includes('quiet') || need.includes('refused') || need.includes('suggest')) return 'redline';
  if (need.includes('sign')) return 'sign';
  return null;
}
/* A CHIP IS A DOOR THAT OPENS (the one-page Home plan, stage 6, 14 Oct 2026):
   a word whose door is shut for THIS contract — the redlines of a signed, held,
   handed-over or archived one, negoMayStart's own answer — is not offered (the
   owner's rule for a choice that cannot give a result, 10 Oct 2026), and the
   next useful word takes its place. Typed, the word still meets the door's
   own reason. */
const CA_CHIPS_MORE = ['oblig', 'share'];
/* THE CHIPS THAT ACT (Round A, owner 20 Nov 2026: Jambo offers a Viewer no work): reading chips (history, duties,
   notes, the ladder, their view) stay */
const CA_ACT_CHIPS = ['redline', 'answer', 'sign', 'amend', 'edit', 'fill', 'share', 'signer'];
function caChipShut(c, k){
  if (CA_ACT_CHIPS.includes(k) && typeof window.mayActOn === 'function' && !window.mayActOn(c)) return true;
  /* a new agreement not read yet: every chip that acts steps aside until the read is done (owner, 1 Dec 2026, "never skip
     a process") — the Dossier's one black button is the read */
  /* …except Fill in and Who signs, which come BEFORE the read (owner, 2 Dec 2026: Arrive → Fill → Read) */
  if (CA_ACT_CHIPS.includes(k) && k !== 'fill' && k !== 'signer' && typeof window.contractReadOwed === 'function' && window.contractReadOwed(c)) return true;
  if (k === 'redline' || k === 'answer') return typeof negoMayStart === 'function' && !negoMayStart(c).ok;
  /* NO BUTTON THAT TAKES YOU NOWHERE (owner, 15 Oct 2026): nothing is left to
     sign on an executed or expired agreement; an amendment asks its own one
     answer (amendmentShutWhy); "edit a clause" only where the Edit a clause
     row itself is live */
  if (k === 'sign') return !!((typeof negoExecuted === 'function' && negoExecuted(c)) || (typeof contractExpired === 'function' && contractExpired(c)));
  if (k === 'amend') return !(typeof pdAmendMay === 'function' && pdAmendMay(c));
  if (k === 'edit') return !caEditChipBtn(c);
  if (k === 'fill') return caChipLead(c) !== 'fill';
  return false;
}
/* THE EDIT A CLAUSE ROW, AS ITS OWN BUILDER DRAWS IT (rlEditClauseBtnHtml): the
   chip is offered only on Jambo's Redlines face, where the row opens the
   clause editor, and only when that row is live (not frozen, a wide enough
   window, someone who may edit) */
function caEditChipBtn(c){
  if (!c || typeof document === 'undefined' || typeof rlEditClauseBtnHtml !== 'function' || typeof rlEditClausePress !== 'function') return null;
  if (!(typeof pdRedShows === 'function' && pdRedShows())) return null;
  if (typeof canEdit === 'function' && !canEdit()) return null;
  /* the empty column already shows its own Edit a clause: no second button for it */
  if (document.querySelector && document.querySelector('#pd-redface [data-rl-edit-first]')) return null;
  const box = document.createElement('div');
  try { box.innerHTML = rlEditClauseBtnHtml(c, { side: 'owner', cpPanel: false }, 'owner', ''); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caEditChipBtn', _); return null; }
  const b = box.querySelector('[data-rl-edit-clause="editor"]');
  return b && !b.disabled ? b : null;
}
/* ---- WHAT COMES NEXT (owner, 15 Oct 2026: "there is no point of having the
   redline button ... because you are already looking at it, so it should
   transition to ... the next natural step") ----
   The ONE reading the chips and Jambo's "what's next?" card both draw, so they
   cannot disagree:
   - work owed leads (caChipLead, the side panel's own checklist);
   - then the next stage of the contract's journey: on Redlines, editing a
     clause and then Before you sign; before signing, redlines → share → sign;
     once signed, obligations → amend → history;
   - never the face that is open now (fill · redlines · before you sign ·
     amend), and never a door this contract has shut (caChipShut).
   Read live, spends nothing, writes nothing. */
const CA_NEXT_FACE = { fill: 'fill', red: 'redline', signing: 'sign', amend: 'amend' };
/* FOUR, AS ROUND 3 DRAWS THEM ("answer the redlines · name a signer · share ·
   history"; the owner's "build all the gaps", 18 Oct 2026) */
const CA_NEXT_MAX = 4;
/* ---- WHAT IS OWED HERE, FIRST (round 3 as drawn) ----
   The checklist's lead (caChipLead) and the two owed facts the glance says
   beside the paper: their asks waiting on us (negoNeedsYouIds, RAW) — the
   redline chip then says "answer the redlines" and opens them — and nobody
   named to sign while signing is ahead (signBlockers' own 'signers') — "name
   a signer", the route editor's own door. Read live; writes nothing. */
function caOwedSteps(c){
  const out = []; if (!c) return out;
  const lead = caChipLead(c);
  let asks = 0; try { asks = (typeof negoNeedsYouIds === 'function') ? negoNeedsYouIds(c).length : 0; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caOwedSteps (1)', _); asks = 0; }
  /* a Viewer or a desk Reader answers nothing (negoMayAnswer, 22 Nov 2026): no "Answer the redlines" chip */
  try { if (asks && typeof negoMayAnswer === 'function' && !negoMayAnswer(c)) asks = 0; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caOwedSteps (2)', _); /* kept */ }
  if (lead && !(lead === 'redline' && asks)) out.push(lead);
  if (asks) out.push('answer');
  return out;
}
/* NOBODY NAMED TO SIGN. The "name a signer" chip at the foot of the panel WENT
   (the owner, 21 Oct 2026: "adding signer should be next to the signers area not
   at the bottom") — Still owed's own Signer row asks it now, and that row carries
   the one door left to the route editor. What stays is the rule the chip carried:
   signing is not offered while nobody is named. */
function caSignerOwed(c){
  if (!c) return false;
  try { return (typeof pdSignAhead !== 'function' || pdSignAhead(c)) && typeof signBlockers === 'function' && signBlockers(c).some(b => b && b.key === 'signers'); }
  catch (_){ globalThis.hatiQuiet?.('copilotacts:caSignerOwed', _); return false; }
}
/* the owed step that stands for a ladder step: answering is redlining, naming a signer is the way to signing */
const CA_OWED_FOR = { answer: 'redline', signer: 'sign' };
/* the steps that change the wording: never offered once it is frozen (a signature stands) */
const CA_EDIT_STEPS = new Set(['redline', 'edit', 'fill']);
function caNextSteps(c){
  if (!c) return [];
  const face = (typeof pdFaceNow === 'function') ? pdFaceNow() : '';
  const here = CA_NEXT_FACE[face] || '';
  const executed = !!(typeof negoExecuted === 'function' && negoExecuted(c));
  const frozen = executed || !!(typeof negoWordingFrozen === 'function' && negoWordingFrozen(c));
  /* THE NEW LOOK'S REDLINES FACE, AS DRAWN: its own four links — each presses a door the face already has */
  if (face === 'red' && !executed && typeof pd2On === 'function' && pd2On()) return CA_RED_LINKS.slice();
  /* DOSSIER L+S (22 Nov 2026): on the new look Amend is the Dossier card's own button on a signed agreement, so it leaves
     the links above Jambo's box (one door, where the eye lands) */
  const amendHere = !(typeof window.newLookOn === 'function' && newLookOn() && !face);
  /* ONE DOOR TO DUTIES (owner, 23 Nov 2026, "Duties, end to end"): a contract's duties open from the Dossier's Duties card
     alone, so "obligations" leaves the links above Jambo's box */
  const ladder = executed ? (amendHere ? ['amend', 'history'] : ['history'])
    : face === 'red' ? ['edit', 'sign', 'share']
    : ['redline', 'share', 'sign'];
  const owed = executed ? [] : caOwedSteps(c);
  const covered = new Set(owed.map(k => CA_OWED_FOR[k]).filter(Boolean));
  if (!executed && caSignerOwed(c)) covered.add('sign');
  return owed.concat(ladder, ['history', 'share'])
    .filter((k, i, all) => all.indexOf(k) === i && k !== here && CA_OWED_FOR[k] !== here && !covered.has(k) && !caChipShut(c, k)
      /* signed by one side, not yet executed: no Redline or Edit chip either (owner, 2 Dec 2026) */
      && !(frozen && CA_EDIT_STEPS.has(k)))
    .slice(0, CA_NEXT_MAX);
}
/* a step's words: a place word Jambo reads (ca_w_*), or the ones that press
   their own row (edit a clause, amend) or door (answer the redlines → the
   Redlines face; name a signer → the route editor) */
const CA_RED_LINKS = ['rl_ladder', 'rl_notes', 'rl_theirs', 'history'];
/* their view is the paper's own switch (kept out of sight on the new look's Redlines): pressed again, back to the redline */
const CA_RED_PRESS = { rl_ladder: () => '#ig-dock [data-rl-ladder]',
  rl_theirs: () => (document.querySelector('[data-ig-red="theirs"][aria-pressed="true"]') ? '[data-ig-red="1"]' : '[data-ig-red="theirs"]') };
const CA_NEXT_GO = ['edit', 'amend', 'answer', 'signer', 'rl_ladder', 'rl_notes', 'rl_theirs'];
function caNextLabel(k){ return CA_NEXT_GO.includes(k) ? _caT('ca_next_' + k) : _caT('ca_w_' + k); }
/* a step pressed: a place is asked as its word (one path with typing,
   caReadPlace); edit and amend press the act their row presses */
function caNextRun(c, k){
  if (!c) return false;
  if (k === 'edit'){ const b = caEditChipBtn(c); return b ? rlEditClausePress(getContract(c.id) || c, b) : false; }
  if (k === 'amend') return (typeof pdAmendOpen === 'function') ? pdAmendOpen(c.id) : false;
  if (k === 'answer') return CA_GO.redline(c);
  /* notes: Redlines' notes are the bar's notes (f1087), and the switch's Notes left the tab (owner, 24 Nov 2026, f1207) —
     the link opens the bar's Notes panel, pressed again it closes */
  if (k === 'rl_notes' && typeof openPanel === 'function'){
    openPanel('notes'); return true; }
  if (CA_RED_PRESS[k]){ const b = document.querySelector(CA_RED_PRESS[k]()); if (b && !b.disabled){ b.click(); return true; } return false; }
  if (k === 'signer') return (typeof openSignerPlanEditor === 'function') ? (openSignerPlanEditor(getContract(c.id) || c), true) : CA_GO.sign(c);
  if (typeof intelAsk === 'function') return intelAsk(_caT('ca_w_' + k));
  return false;
}
/* who may bring a contract in: an editor (a viewer's upload is refused at the creator too) */
function caMayAdd(){ return (typeof canEdit !== 'function') || !!canEdit(); }
function caPaperChips(){
  if (typeof igHomePaperFace !== 'function' || igHomePaperFace() !== true) return null;
  const c = caOpenContract();
  /* a viewer adds nothing: the upload chip steps aside, as a shut door's chip does on a paper (caChipShut) */
  if (!c) return CA_CHIPS_WALL.filter(k => k !== 'upload' || caMayAdd()).map(k => ({ ask: _caT(CA_CHIP_WALL_WORD[k] || ('ca_w_' + k)), k }));
  /* work owed leads, in the accent's outline (the first owed step; round 3 as drawn) */
  const lead = (caOwedSteps(c)[0]) || caChipLead(c);
  return caNextSteps(c).map(k => CA_NEXT_GO.includes(k) ? { go: k, label: caNextLabel(k), k, owed: k === lead } : { ask: _caT('ca_w_' + k), k, owed: k === lead });
}
function caChipsHtml(){
  /* the person turned Jambo's suggestions off (You · How you like to work) */
  if (typeof jamboChipsOn === 'function' && !jamboChipsOn()) return '';
  const L = caPaperChips(); if (!L) return '';
  return L.map(x => x.go
    ? (x.owed ? `<button type="button" data-ca-next="${_caE(x.go)}" data-ca-chip="${_caE(x.k)}" class="jb-chip ca-chip-owed">${_caE(x.label)}</button>`
      : `<button type="button" data-ca-next="${_caE(x.go)}" data-ca-chip="${_caE(x.k)}" class="jb-chip">${_caE(x.label)}</button>`)
    : x.owed
    ? `<button type="button" data-igsug="${_caE(x.ask)}" data-ca-chip="${_caE(x.k)}" class="jb-chip ca-chip-owed">${_caE(x.ask)}</button>`
    : x.fill
    ? `<button type="button" data-ca-fill="${_caE(x.fill)}" class="jb-chip">${_caE(x.label)}</button>`
    : `<button type="button" data-igsug="${_caE(x.ask)}"${x.k ? ` data-ca-chip="${_caE(x.k)}"` : ''} class="jb-chip">${_caE(x.ask)}</button>`).join('');
}
if (typeof document !== 'undefined') document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const r = e.target && e.target.closest ? e.target.closest('.ca-row[data-ig-cite]') : null; if (!r) return;
  e.preventDefault(); r.click();
});
if (typeof document !== 'undefined') document.addEventListener('click', e => {
  const b = e.target && e.target.closest ? e.target.closest('#ig-dock [data-ca-next]') : null; if (!b) return;
  caNextRun(caOpenContract(), b.getAttribute('data-ca-next'));
});
if (typeof document !== 'undefined') document.addEventListener('click', e => {
  const b = e.target && e.target.closest ? e.target.closest('[data-ca-fill]') : null; if (!b) return;
  const inp = document.getElementById('igd-input'); if (!inp) return;
  inp.value = b.getAttribute('data-ca-fill');
  try { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_){ globalThis.hatiQuiet?.('copilotacts:load (3)', _);}
  if (typeof chatFieldGrow === 'function') chatFieldGrow(inp);
  caPopRead(inp);
});

/* ============================================================
   A HIGHLIGHT ON THE PAPER (Home's Paper side)
   ============================================================
   The negotiation page's own menu (rlSelMenu, its markup, anchoring and
   one-at-a-time rule) with the Paper's four verbs:
   - Ask Copilot — the words go into the ask box, quoted; the reader asks.
   - Make it an obligation — the product's own obligation form, the words as
     its description and quote; Add is the reader's press (openObligationForm).
   - Mark a risk — a risk the READER names, kept in c.risks.marked (never
     travels, like the rest of c.risks) and counted by riskItemsOf like any other.
   - Comment — opens the Chat panel with the words pinned and Internal chosen
     (rlNoteFromSelection, the Negotiate page's own door); the note is written
     there (negoPostComment, the one writer). ca_note_on_* and ca_note_done
     are inert in both books.
   Never on an executed contract's wording? Reading and noting still are. */
const CA_SEL_ACTIONS = () => [
  { id: 'ask', label: _caT('ca_sel_ask') },
  { id: 'oblig', label: _caT('ca_sel_oblig') },
  { id: 'risk', label: _caT('ca_sel_risk') },
  { id: 'note', label: _caT('ca_sel_note') },
  /* MY NOTES (Young, 10 Oct 2026): the words into the person's private ledger */
  { id: 'mine', label: _caT('mn_add_to') },
/* a Viewer may ask Jambo and keep a private note; the three that change the contract are not offered (Round C) */
].filter(a => !CA_SEL_WRITES.includes(a.id) || !(typeof window.mayActOn === 'function' && !window.mayActOn(null)));
const CA_SEL_WRITES = ['oblig', 'risk', 'note'];
function caSelKill(){ document.querySelectorAll('.nego-selmenu').forEach(n => n.remove()); }
function caSelClauseId(node){
  const el = node && (node.nodeType === 1 ? node : node.parentElement);
  const at = el && el.closest ? el.closest('[data-anchor]') : null;
  const id = at ? String(at.getAttribute('data-anchor') || '') : '';
  /* only a clause the record holds (read RAW, never initialised) */
  const p = (typeof intel === 'object' && intel) ? intel.paper : null;
  const c = p && typeof getContract === 'function' ? getContract(p.id) : null;
  /* NOT NEGOTIATED YET (owner, 15 Oct 2026: a highlight's Comment lost its
     words): with no baseline on the record the paper as drawn is the only
     reading of which clause the words sit in, so its own clause id carries the
     note — read RAW, nothing initialised. Once negotiated, only a clause the
     baseline holds. */
  if (id && !(c && c.negotiation && c.negotiation.baselineBody)) return id;
  let known = [];
  try { known = (c && c.negotiation && c.negotiation.baselineBody && typeof clauseSegment === 'function') ? clauseSegment(c.negotiation.baselineBody) : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caSelClauseId', _); known = []; }
  return id && known.some(x => x && String(x.id) === id) ? id : '';
}
function caSelOpen(){
  const sel = window.getSelection && window.getSelection();
  if (!sel || sel.isCollapsed){ caSelKill(); return; }
  const within = n => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return !!(el && el.closest && el.closest('#ig-canvas')); };
  if (!within(sel.anchorNode) || !within(sel.focusNode)){ return; }
  const text = String(sel.toString()).replace(/\s+/g, ' ').trim();
  if (text.length < 3){ caSelKill(); return; }
  let rect; try { rect = sel.getRangeAt(0).getBoundingClientRect(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caSelOpen', _); return; }
  if (!rect || (!rect.width && !rect.height)) return;
  const p = (typeof intel === 'object' && intel) ? intel.paper : null;
  const c = p && typeof getContract === 'function' ? getContract(p.id) : null; if (!c) return;
  const clauseId = caSelClauseId(sel.anchorNode);
  if (typeof negoEnsureStyle === 'function') negoEnsureStyle();
  if (typeof rlSelMenu !== 'function') return;
  /* LIVE NOTES A (owner, 25 Nov 2026): the highlight's note is "Add a note" with its rooms, one small dark bubble that
     leads the bar (negoSelBarHtml); the other verbs stay beside it */
  const rooms = (typeof window.rlNoteRoomActs === 'function') ? window.rlNoteRoomActs(c, { side: 'owner' }) : [];
  const acts = CA_SEL_ACTIONS().flatMap(a => (a.id === 'note' && rooms.length) ? rooms : [a]);
  rlSelMenu({ text, rect, actions: acts, onPick: act => caSelPick(c, act, text, clauseId) });
}
async function caSelPick(c, act, text, clauseId){
  caSelKill();
  const quote = text.slice(0, 600);
  if (act.id === 'ask'){
    /* THE PANEL FOLDED TO ITS STRIP (owner, 11 Nov 2026: "nothing happens"): its own opener is pressed first, then
       the words go in the box as they do when it stands open */
    if (typeof intel === 'object' && intel && !intel.dockOpen){ const door = document.getElementById('igd-expand'); if (door) door.click(); }
    const inp = (typeof igAskBox === 'function') ? igAskBox() : document.getElementById('igd-input'); if (!inp) return;
    inp.value = _caT('ca_sel_ask_fill', { q: quote.length > 240 ? quote.slice(0, 240) + '…' : quote });
    try { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caSelPick', _);}
    if (typeof chatFieldGrow === 'function') chatFieldGrow(inp);
    return;
  }
  if (act.id === 'oblig'){
    if (typeof canEdit === 'function' && !canEdit()){ if (typeof toast === 'function') toast(_caT('ca_send_viewer'), 'err'); return; }
    /* the selected words become a duty of your own, in the one sheet over the contract's Duties page (owner, 23 Nov 2026) */
    if (typeof window.dutiesOpen === 'function') window.dutiesOpen(c, { own: { desc: quote, quote } });
    else if (typeof openObligationForm === 'function') openObligationForm(c, { desc: quote, due: '', recurring: 'none', assignee: '', quote, amount: '' });
    return;
  }
  /* a private note is anybody's to write, a viewer's too */
  if (act.id === 'mine'){ if (typeof myNotesNew === 'function') myNotesNew({ contractId: c.id, quote, clauseId }); return; }
  if (typeof canEdit === 'function' && !canEdit()){ if (typeof toast === 'function') toast(_caT('ca_send_viewer'), 'err'); return; }
  if (act.id === 'risk'){
    if (typeof promptDialog !== 'function') return;
    const v = await promptDialog({ title: _caT('ca_risk_title'), message: _caT('ca_risk_msg'), value: '' });
    if (v == null || !String(v).trim()) return;
    caRiskMark(c, String(v).trim(), quote);
    if (typeof toast === 'function') toast(_caT('ca_risk_done'), 'ok');
    return;
  }
  if (act.id === 'note' || act.room){
    /* THE NOTE IS WRITTEN IN CHAT (Young, 10 Oct 2026, the "HaTi Proposals"
       artifact, Part 2): no pop-up of its own. The Notes panel opens with the
       words pinned whole under their clause and Internal chosen — the same one
       door the Negotiate page's Comment uses (rlNoteFromSelection), so the
       note anchors to its clause and wears its mark on the paper. Where the
       Paper cannot say which clause the words sit in, the words are pinned to
       the contract instead, never glued onto the note's text. */
    if (clauseId && typeof rlNoteFromSelection === 'function' && rlNoteFromSelection(c, { clauseId, quote }, { room: act.room || undefined })) return;
    if (typeof rlNotesPin === 'function' && typeof openNotesPanel === 'function'){
      rlNotesPin({ contractId: c.id, room: act.room || 'internal', quote });
      openNotesPanel(c.id, null, { force: true });
      return;
    }
    if (typeof toast === 'function') toast(_caT('ca_failed'), 'err');
  }
}
/* THE ONE WRITER of a risk a person marks by hand. */
const CA_RISK_MAX = 120;
function caRiskMark(c, title, quote){
  if (!c) return null;
  if (!c.risks || typeof c.risks !== 'object') c.risks = {};
  if (!Array.isArray(c.risks.marked)) c.risks.marked = [];
  const me = (typeof currentUser === 'function' && currentUser()) || null;
  const row = { title: String(title).slice(0, CA_RISK_MAX), quote: String(quote || '').slice(0, 600), by: me ? me.name : '', at: (typeof nowISO === 'function') ? nowISO() : new Date().toISOString() };
  c.risks.marked.push(row);
  if (typeof logAudit === 'function') try { logAudit(c, 'Risk marked', row.title); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caRiskMark (1)', _);}
  if (typeof persist === 'function') try { persist(c); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caRiskMark (2)', _);}
  return row;
}
if (typeof document !== 'undefined' && !document._caSelArmed){
  document._caSelArmed = true;
  document.addEventListener('mouseup', e => {
    const t = e.target; if (!t || !t.closest || !t.closest('#ig-canvas')) return;
    if (t.closest('button, a, input, textarea, select, .nego-selmenu')) return;
    setTimeout(caSelOpen, 0);
  });
  document.addEventListener('mousedown', e => { if (!e.target.closest || !e.target.closest('.nego-selmenu')) { if (document.querySelector('#ig-canvas') ) caSelKill(); } }, true);
  /* Esc closes it too (11 Oct 2026): the Document tab's highlight menu did, and
     with that tab gone Home's paper is where a reader highlights. */
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('#ig-canvas')) caSelKill(); });
}

/* A DRAFTED REPLY (step 6, 8 Oct 2026): the one Copilot call behind "Draft a
   reply" on a dropped thread. It writes words to show, files and sends
   nothing; a non-answer (the route's unfinished/empty marks) is never a draft.
   Returns { text } or { why: 'nokey' | 'empty' | 'failed', msg }. */
async function caDraftReply(prompt, cid){
  if (typeof copilotAsk !== 'function') return { why: 'failed' };
  try {
    const res = await copilotAsk([{ role: 'user', content: prompt }], { view: 'intel', activeContractId: cid }, null, { quiet: true });
    const text = String((res && (res.answer || res.reply || res.text)) || '').replace(/^\s*["“]|["”]\s*$/g, '').trim();
    if (!text || (res && (res.unfinished || res.empty))) return { why: 'empty' };
    return { text };
  } catch (e){
    return (e && e.needsKey) ? { why: 'nokey' } : { why: 'failed', msg: (e && e.message) || '' };
  }
}
Object.assign(window, { caGoWhere, caGoOnlyPopped, CA_VAGUE_RE, caDraftReply, caAiFirst, caActRead, CA_WH_Q, CA_WH_WORKLISTS, caAnswerIds, CA_ANSWER_IDS_MAX, DRAFT_WALL_PANEL, draftWallAdmins, draftWallAsked, draftWallSay, draftWallWhen, draftWallWhyHtml, draftWallActHtml, draftWallSend, draftWallToast });
Object.assign(window, { caRefFix, CA_REF_RE, caRefLinkPaint, caRefOpen, CA_MENU, CA_MENU_INBOUND, CA_MENU_THEIR_FILE, CA_FILE_OUT, CA_FILE_KEEP, CA_MENU_NOT, caReadMenu, caMenuRows, caMenuCardHtml, caMenuPress, CA_DOORS, CA_DOOR_NOT, caReadDoor, caRoomSign, CA_DOOR_GO, CA_DOOR_SHUT, CA_DOOR_NEEDS, caDoorCardHtml, caDoorPress });
Object.assign(window, { CA_SUMMARY_RE, CA_WRITE_MAIL_RE, caFindPersonNamed, caSummaryText, caSummaryOpen, caScreenSent, caPassSend, caPeopleFor, caPersonRowHtml, caScreenCardHtml });
Object.assign(window, { CA_PICK_MAX, CA_NOTE_MAX, CA_SEND_RE, caPeople, caContracts, caOpenContract, caTokenAt, caMatches, caPopHtml, caPopClose, caPopRead, caChoose,
  caFindContract, caFindPerson, caNoteOf, caReadSend, caActOf, caSendBlock, caCardHtml, caCardPress,
  CA_DRAFT_RE, CA_DRAFT_NOUN, CA_DRAFT_ABOUT, CA_DRAFT_OPTS, CA_DRAFT_BARE, CA_DRAFT_ASKING, caIsDraftAsk, CA_DRAFT_THEIRS, caDraftTheirs, caDraftSender, caDraftTheirKind, caReadDraft, caDraftWords, caDraftScore, caDraftMatched, CA_DRAFT_PAIRS, caDraftPairOf, caDraftShared, caDraftRank, CA_DRAFT_FILLER, caDraftKindWords, caDraftStrong, caDraftRun, caDraftCardHtml, caDraftPress, CA_DRAFT_WITH, CA_DRAFT_WITH_MAX, caDraftWith, CA_DRAFT_NOT_PARTY, CA_DRAFT_TERM_WORD, caDraftBest, caDraftTitleOf, caDraftWho, caDraftForm, caDraftAgain, CA_DRAFT_WHAT_MAX, caDraftWhatRaw, caDraftWhatOf, CA_DRAFT_KINDS, caDraftKindOf, CA_DRAFT_FOR, CA_DRAFT_FOR_MAX, caDraftForOf, caDraftOneExchange,
  CA_JOBS, CA_JOB_RE, caReadJob, caNamedOrUp, caRowsWithQuotes, caRiskList, caObligList, caListCardHtml, caReadyDoor, caJobCardHtml, caJobPress, caMayAdd, caPaperChips, caChipsHtml, caNextSteps, caNextRun, caChipShut, caNextLabel, caEditChipBtn, CA_NEXT_FACE, CA_NEXT_MAX, CA_NEXT_GO, caOwedSteps, caSignerOwed, CA_OWED_FOR,
  CA_SEL_ACTIONS, caSelKill, caSelClauseId, caSelOpen, caSelPick, CA_RISK_MAX, caRiskMark });

/* ============================================================
   JAMBO'S WORDS — A PLACE TAKES YOU THERE, WORK OPENS ITS DOOR
   (the one-page Home plan, stage 1: docs/PLAN-one-page-home.md; the owner
   agreed the plan on 14 Oct 2026 and picked "Chips" by name)
   ============================================================
   A WHOLE ask that is one known word — "redline", "sign", "board",
   "/history", "deal board MK-458", "gå till kalendern" — is read here with
   no model and opens TODAY's door for it. Anything longer is a question and
   goes on exactly as before: a word is matched whole, never found inside a
   sentence ("what does the board say about liability?" is a question).
   TYPING NEVER SIGNS, SENDS OR FILES: a word opens a page or a card, and the
   act is still a press there (the Sign button, the send screen's Send).
   THE WORDS ARE DATA IN BOTH LANGUAGES, never read back from the books and
   never a regex built from them (CLAUDE.md, two languages); the chips' and
   the "/" list's labels come from the books, and f672 pins that every label
   in both books is a word read here. */
const CA_PLACES = [
  { k: 'redline', need: 'one', w: ['redline', 'redlines', 'redlining', 'negotiate', 'negotiation', 'changes', 'förhandla', 'förhandlingen', 'ändringar', 'rödlinjer'] },
  { k: 'sign', need: 'one', w: ['sign', 'signing', 'before you sign', 'signera', 'signering', 'underteckna', 'innan du signerar'] },
  { k: 'share', need: 'one', w: ['share', 'send', 'dela', 'skicka'] },
  { k: 'fill', need: 'one', w: ['fill', 'fill in', 'fill in the details', 'details', 'fyll i', 'fyll i uppgifterna', 'uppgifter', 'detaljer'] },
  { k: 'oblig', need: 'any', w: ['obligations', 'duties', 'åtaganden', 'skyldigheter'] },
  { k: 'history', need: 'any', w: ['history', 'trail', 'historik', 'historiken'] },
  /* A CONTRACT'S BRIEF (owner, 19 Oct 2026: "briefing for contracts mk 345"):
     the paper's own "Read the brief" door (caBriefOpen → openCheckPanel), a
     kept brief free, none kept says Write the brief and its cost */
  /* "summarise this contract", "what is it about" (owner, 22 Oct 2026: "sometimes hati writes a brief instead of
     bringing the brief from the side panel"): the paper's kept brief, never one the chat writes again */
  { k: 'brief', need: 'one', w: ['brief', 'briefing', 'the brief', 'its brief', 'read the brief', 'summary', 'summarise', 'summarize', 'sammanfattning', 'sammanfattningen', 'sammanfatta', 'briefen', 'läs sammanfattningen',
    'a summary', 'its summary', 'the summary', 'give me a summary', 'give me the summary', 'give me the brief', 'give me its brief',
    'summarise it', 'summarize it', 'summarise this', 'summarize this', 'summarise this contract', 'summarize this contract', 'summarise this agreement', 'summarize this agreement',
    'summary of this contract', 'summary of this agreement', 'brief of this contract', 'the brief of this contract',
    'what is it about', "what's it about", 'what is this about', "what's this about", 'what is this contract about', "what's this contract about", 'what is this agreement about', "what's this agreement about",
    'sammanfatta det', 'sammanfatta avtalet', 'sammanfatta detta avtal', 'vad handlar det om', 'vad handlar avtalet om', 'vad handlar detta avtal om'] },
  /* the Board is where you land, so "home" and "start" are its words too (owner, 10 Nov 2026: Home was deleted) */
  { k: 'board', w: ['board', 'tavla', 'tavlan', 'home', 'start', 'start page', 'hem', 'startsidan'] },
  /* "needs me" (Jambo's note, 15 Oct 2026): the Board's Needs you card, every item */
  { k: 'needs', w: ['needs me', 'what needs me', 'needs you', 'what needs you', 'waiting on me', 'what is waiting on me', "what's waiting on me", 'väntar på mig', 'vad väntar på mig', 'behöver mig', 'vad behöver mig'] },
  /* the tab is called Workspace since 15 Oct 2026 (owner): its name opens it, and the old words still do */
  { k: 'document', w: ['workspace', 'the workspace', 'arbetsyta', 'arbetsytan', 'document', 'paper', 'dokument', 'dokumentet', 'papperet', 'pappret'] },
  { k: 'calendar', w: ['calendar', 'kalender', 'kalendern'] },
  { k: 'explorer', w: ['explorer', 'utforskaren'] },
  /* THE CONTRACTS PLACE (the overnight work order, step 7): "contracts" opens
     the place as it was last looked at; "wall" and "list" switch its view */
  { k: 'contracts', w: ['contracts', 'all contracts', 'every contract', 'another contract', 'my contracts', 'avtal', 'alla avtal', 'avtalen', 'ett annat avtal', 'mina avtal'] },
  { k: 'wall', w: ['wall', 'the wall', 'wall of paper', 'wall of papers', 'vägg', 'väggen', 'som vägg'] },
  { k: 'list', w: ['list', 'the list', 'as a list', 'lista', 'listan', 'som lista', 'som en lista'] },
  /* the wall's chips say them in full (ca_wall_upload, ca_wall_draft; step 3 and 4 of the overnight work order) */
  { k: 'upload', w: ['upload', 'upload a document', 'upload a file', 'ladda upp', 'ladda upp ett dokument', 'ladda upp en fil'] },
  { k: 'draft', w: ['draft', 'new agreement', 'draft a new agreement', 'a new agreement', 'nytt avtal', 'utkast', 'skriv ett nytt avtal', 'ett nytt avtal'] },
  { k: 'back', w: ['back', 'go back', 'tillbaka'] },
  { k: 'help', w: ['help', 'what can you do', 'hjälp'] },
  /* "what's next?" answers with the chips' own steps on a card (caNextSteps) */
  /* THE LEFT MENU'S PAGES (the owner picked "Desk tabs", 17 Oct 2026): on a
     computer the menu is gone, so every page it held is a place Jambo opens,
     and "/" lists them; the page lands on the desk as a tab (js/views/counter.js) */
  { k: 'work', w: ["jambo's work", 'his work', 'prepared', 'prepared work', 'jambos arbete', 'förberett'] },
  { k: 'negotiations', w: ['negotiations', 'all negotiations', 'förhandlingar', 'alla förhandlingar'] },
  { k: 'approvals', w: ['approvals', 'approvals and signing', 'approvals & signing', 'godkännanden', 'godkännanden och signering', 'godkännanden & signering'] },
  { k: 'requests', w: ['requests', 'request', 'my requests', 'förfrågningar', 'förfrågan', 'mina förfrågningar'] },
  { k: 'parties', w: ['parties', 'party', 'counterparties', 'customers', 'suppliers', 'parter', 'motparter', 'kunder', 'leverantörer'] },
  { k: 'people', w: ['people', 'directory', 'colleagues', 'contacts', 'personer', 'katalog', 'katalogen', 'kollegor', 'kontakter'] },
  { k: 'ourpaper', w: ['our paper', 'templates', 'template', 'vårt papper', 'mallar', 'mall'] },
  /* STANDARDS, A PAGE OF ITS OWN (the Ladder, 17 Nov 2026): its words left Our paper with it */
  { k: 'standards', w: ['standards', 'our standards', 'standard', 'playbook', 'our playbook', 'positions', 'the ladder', 'standarder', 'våra standarder', 'spelbok', 'vår spelbok', 'stegen'] },
  { k: 'import', w: ['import', 'imports', 'import contracts', 'importera', 'importera avtal'] },
  { k: 'mynotes', w: ['my notes', 'notes', 'mina anteckningar', 'anteckningar'] },
  /* THE NOTEBOOK (owner's pick, 23 Nov 2026): laws, policies and research Jambo may quote */
  { k: 'notebook', w: ['notebook', 'the notebook', 'my notebook', 'our notebook', 'anteckningsbok', 'anteckningsboken'] },
  /* READS (The thread, 28 Oct 2026): every read of the wording, and the next batch */
  { k: 'reads', w: ['reads', 'every read', 'all reads', 'past reads', 'previous reads', 'earlier reads', 'read history', 'läsningar', 'läsningarna', 'alla läsningar', 'tidigare läsningar', 'varje läsning', 'discover', 'the discover page', 'discover page', 'upptäck'] },
  /* ALERT ME WHEN (owner's pick, 23 Nov 2026): every alert on a question, Discover's Alerts tab ('my alerts' stays the bell's) */
  { k: 'alertme', w: ['alertme', 'alerting', 'alert me when', 'all alerts', 'question alerts', 'my question alerts', 'discover alerts', 'answer alerts', 'alerts on answers', 'larma mig när', 'alla larm', 'frågelarm', 'mina frågelarm', 'larm på svar'] },
  /* THE HANDBOOK (owner, 26 Oct 2026): the instruction book, one chapter per thing; "how do I …" lands on its chapter (navReadHandbook) */
  { k: 'handbook', w: ['handbook', 'the handbook', 'instructions', 'the instructions', 'user guide', 'manual', 'instruction book', 'handbok', 'handboken', 'instruktioner', 'instruktionerna', 'manualen', 'bruksanvisning'] },
  /* THE FLOW MAP (owner, 31 Oct 2026): every page on the contract's life and how each reaches the next (js/flowmap.js) */
  { k: 'flowmap', w: ['flowmap', 'flow map', 'the flow map', 'page map', 'map of pages', 'how pages connect', 'flödeskarta', 'flödeskartan', 'sidkarta', 'sidkartan'] },
  { k: 'house', w: ["jambo's agents", 'agents', "jambo's house", 'house', 'jambos agenter', 'agenter', 'jambos hus'] },
  { k: 'settings', w: ['settings', 'settings and rules', 'setup', 'inställningar'] },
  { k: 'brain', w: ['brain', 'hjärnan', 'hjärna'] },
  /* THE RIGHT-HAND PANEL'S TABS (owner, 20 Oct 2026: "when i ask jambo to show
     me the guide or activitiy and so on, it should do so"): Guide, Alerts and
     Activity open the panel on that tab (caPanelShow); "notes" stays My notes */
  { k: 'guide', w: ['guide', 'the guide', 'user guide', 'guiden', 'vägledning', 'vägledningen'] },
  { k: 'alerts', w: ['alerts', 'alert', 'my alerts', 'notifications', 'my notifications', 'the bell', 'aviseringar', 'mina aviseringar', 'notiser', 'notifieringar', 'varningar'] },
  { k: 'activity', w: ['activity', 'recent activity', 'activity feed', 'aktivitet', 'aktiviteter', 'senaste aktivitet'] },
  { k: 'next', need: 'one', w: ['next', 'next step', 'next steps', "what's next", 'whats next', 'what is next', 'what next', 'what now', 'nästa', 'nästa steg', 'vad är nästa steg', 'vad händer nu', 'vad nu'] },
];
/* "go to", "open", "show me", "take me back to", "gå till", "öppna", "visa" */
const CA_PLACE_LEAD = /^(?:please\s+)?(?:(?:go|take me|bring me|jump|switch)\s+(?:back\s+)?to\s+|(?:take|bring) me\s+(?:back\s+)?(?=home\b)|open\s+|show\s+(?:me\s+)?|gå\s+(?:tillbaka\s+)?till\s+|ta mig\s+(?:tillbaka\s+)?till\s+|öppna\s+|visa\s+(?:mig\s+)?)/i;
const CA_PLACE_MAX = 60;          // longer than this is a sentence, never a word
const CA_PLACE_MIN_TYPED = 3;     // letters the top bar's search waits for before a place leads
function caPlaceOf(q){
  /* "the people page", "kalendern sidan": the page's own word, not the place's (22 Oct 2026) */
  const CA_PLACE_TAIL = /\s+(?:page|tab|view|screen|sidan|fliken|vyn)$/;
  let t = String(q || '').trim(); if (!t || t.length > CA_PLACE_MAX) return null;
  const slash = t[0] === '/'; if (slash) t = t.slice(1);
  /* THE ONE NORMALISER FIRST (19 Oct 2026): "open mk 345", "mk345" and
     "contract 345" name MK-345 here as on Home's box (caRefFix) */
  if (typeof caRefFix === 'function'){ try { t = caRefFix(t); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caPlaceOf (1)', _); /* the words as typed */ } }
  let cid = null;
  for (const [label, v] of _caChosen) if (v.kind === 'contract' && t.includes(label)){ cid = cid || v.id; t = t.split(label).join(' '); }
  /* a reference names the contract only when it IS one: "deal-board" is a word */
  t = t.replace(/#?\b([A-Za-z]{2,4}-[A-Za-z0-9]+)\b/g, (m0, ref) => {
    const c = caContracts().find(x => String(caRef(x)).toUpperCase() === ref.toUpperCase() || String(x.id).toUpperCase() === ref.toUpperCase());
    if (!c) return m0;
    cid = cid || c.id; return ' ';
  });
  t = t.toLowerCase().replace(/[’‘]/g, "'").replace(/[?.!]+\s*$/, '').replace(/\s+/g, ' ').trim();
  /* …unless the words AS TYPED are a place's own ("what now", "vad nu": the next steps; bug log) */
  const asTyped = t;
  /* "please", "now", "for me" at the end ask for nothing (19 Oct 2026: "go to explorer please") */
  t = t.replace(/(?:[\s,]+(?:please|now|for me|thanks|thank you|tack|snälla|nu))+\s*$/, '').trim();
  /* a place whose own name starts "our" or "the" ("our paper") is read before those are let go */
  const whole = (t + ' ').replace(CA_PLACE_LEAD, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim().replace(CA_PLACE_TAIL, '');
  t = (t + ' ').replace(CA_PLACE_LEAD, '').replace(/^(?:the|my|our)\s+/, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim().replace(CA_PLACE_TAIL, '');
  /* ON THE BOARD ITS OWN READER KEEPS ITS WORDS: "obligations" is its
     obligations panel, "MK-458" the contract's card, a saved view its name.
     Only a move between faces ("board", "explorer") is the same either way. */
  /* …a page asked by name ("obligations page", "the people tab") is that page from the Board too (24 Oct 2026) */
  const tailed = CA_PLACE_TAIL.test(String(q || '').trim().toLowerCase().replace(/[?.!]+\s*$/, ''));
  if (!tailed && caOnBoard() && typeof hbParse === 'function'){ let r = null; try { r = hbParse(q); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caPlaceOf (2)', _); r = null; } if (r && r.act !== 'face') return null; }
  /* a reference on its own ("MK-458", "open #MK-458") is that contract's paper */
  if (!t && cid) return { kind: 'go', place: 'document', cid, slash, state: 'ready' };
  const p = CA_PLACES.find(x => x.w.includes(asTyped)) || CA_PLACES.find(x => x.w.includes(whole)) || CA_PLACES.find(x => x.w.includes(t)); if (!p) return null;
  return { kind: 'go', place: p.k, cid, slash, state: 'ready' };
}
function caOnBoard(){ try { return typeof state !== 'undefined' && !!state && state.view === 'dashboard' && typeof hbFace === 'function' && hbFace() === 'board'; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caOnBoard', _); return false; } }
/* The contract a word is about: the one it names, else the paper that is up.
   A word that needs one and has none is answered "which contract?" and the
   wall of paper is opened to choose from — never a guess. */
/* the words that mean Our paper's standards tab, not its templates */
const CA_STD_WORD = /(?<!\p{L})(?:standards?|playbook|standarder(?:na)?)(?!\p{L})/iu;
function caOpenStandards(book){
  /* THE LADDER (17 Nov 2026): Standards is one page; a contract type named in the words narrows its list to the
     standards that apply to that type (ldBookSet); none named shows them all */
  setView('playbook');
  if (typeof window.ldBookSet === 'function') window.ldBookSet(book || null);
}
/* ONE READING FOR EVERY PLACE READER (caReadPlace, caReadGoPlace,
   caReadPlaceAnd): Our paper asked as standards is the standards tab, on the
   book the words name (jmStdBook) */
function caPlaceStd(a, q){
  if (a && a.kind === 'go' && (a.place === 'ourpaper' || a.place === 'standards') && CA_STD_WORD.test(String(q || '')) && typeof jmStdGo === 'function'){
    for (const k of ['narrow', 'narrowOff', 'all']) delete a[k];
    Object.assign(a, jmStdGo(typeof jmStdBook === 'function' ? jmStdBook(q) : null));
    a.place = 'standards';
  }
  return a;
}
function caReadPlace(q){
  const a0 = caPlaceOf(q); const a = (typeof caPlaceStd === 'function') ? caPlaceStd(a0, q) : a0; if (!a) return null;
  const p = CA_PLACES.find(x => x.k === a.place);
  if (!a.cid && p.need){ const c = caOpenContract(); if (c) a.cid = c.id; }
  if (p.need === 'one' && !a.cid) a.missing = true;
  return a;
}

/* ---- ONE WORD THAT NAMES A PAGE MOVES YOU, FREE (owner, 28 Oct 2026, "Door above the box": "if you type one word
   describing a page let's say settings, you are moved to settings immediately"; "Only real page names move you";
   "I can also use long form to move me but that goes to the brain") ----
   Asked FIRST by every Jambo box for words TYPED in it: a PAGE's own name in CA_PLACES, one word or several (a
   leading "/", a closing ?.! and a closing "page" let go; 9 Nov 2026: "our paper" moves) — never an act, a card or a contract's part ("sign", "draft",
   "history"). It moves through the one door (caGo), no AI. Anything else — another single word, a sentence, "take me
   to settings" — is the brain's. */
const JB_PAGE_PLACES = ['board', 'document', 'calendar', 'explorer', 'contracts', 'oblig', 'work', 'negotiations', 'approvals',
  'requests', 'parties', 'people', 'ourpaper', 'standards', 'import', 'mynotes', 'notebook', 'reads', 'alertme', 'handbook', 'flowmap', 'house', 'settings', 'brain', 'guide', 'alerts', 'activity',
  /* THE ONE ACT WORD (owner, 28 Oct 2026: "You simply type upload … and it shows up as a pop up card"): "upload"
     typed in any box opens the drop card's pop-up free, like a page's name (caGo → pdDropDoor) */
  'upload'];
function jamboPageWordOf(q){
  /* "?" alone opens the Guide (round 7: the map teaches the box) */
  if (String(q || '').trim() === '?') return { kind: 'go', place: 'guide', cid: null, slash: false, state: 'ready', page: true };
  const t = String(q || '').trim().toLowerCase().replace(/[’‘]/g, "'").replace(/^\//, '').replace(/[?.!]+$/, '').trim();
  if (!t) return null;
  /* A PAGE'S NAME, IN ONE WORD OR SEVERAL (owner, 9 Nov 2026: "when I type our paper or templates in the jambo, it
     does not take me to the page"): any of a page's own names in CA_PLACES ("our paper", "my notes", "flow map"),
     with a closing "page" or "tab" let go ("the people page"); every other phrase stays the brain's */
  const hit = w => CA_PLACES.find(x => JB_PAGE_PLACES.includes(x.k) && x.w.includes(w));
  const p = hit(t) || hit(t.replace(/^the\s+/, '').replace(/\s+(?:page|tab|sidan|fliken)$/, '')); if (!p) return null;
  const a = { kind: 'go', place: p.k, cid: null, slash: false, state: 'ready', page: true };
  return (typeof caPlaceStd === 'function') ? caPlaceStd(a, t) : a;
}
/* ---- A DRAFTING SENTENCE OPENS THE FORM, IN EVERY BOX (owner, 1 Dec 2026: "should be able to type, draft a contract
   with juno limited for 4 years worth 5M sek for transport management. It would then move me directly to" the New
   agreement form; "the request sentence … from the jambo side panel and also the new agreement entry field on the
   main page all acting the same") ----
   Every box that hands typed words to the brain first (the Board's, a page's Jambo tab, the List inspector's, the
   Calendar's, Settings', the ✦ window) asks this FIRST, through jamboPageGo: a sentence caIsDraftAsk reads as new
   paper is read by the ONE reader the form's own box uses (caDraftAgain → caDraftRun → caDraftForm), never the brain,
   which has no way to open the form and answered in words. A Viewer gets the one refusal with its way forward. */
const JB_DRAFT_NOT = /^\s*(?:please\s+)?(?:make|gör)\s+(?:sure|certain|säker)\b/i;
function jamboDraftAsk(q){
  const t = String(q || '').trim();
  if (!t || JB_DRAFT_NOT.test(t)) return false;
  try { return typeof caIsDraftAsk === 'function' && caIsDraftAsk(t); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboDraftAsk', _); return false; }
}
/* "BUILD IT FROM NOTHING" SAID AFTER A DRAFT ASK (owner, 3 Dec 2026, problem 3: it reset New agreement and saved
   nothing): the agreement asked for just before — the sheet's own words, else Jambo's last draft ask — opens on Create
   a template › From nothing with those words. Nothing is made until Propose there. */
function caLastDraftSentence(){
  try { const b = typeof document !== 'undefined' ? document.getElementById('dr-say') : null; const v = String((b && b.value) || '').trim(); if (v) return v; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caLastDraftSentence (1)', _);}
  try { const b = typeof document !== 'undefined' ? document.getElementById('nss-say') : null; const v = String((b && b.value) || '').trim(); if (v) return v; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caLastDraftSentence (2)', _);}
  const h = (typeof intel === 'object' && intel && Array.isArray(intel.history)) ? intel.history : [];
  for (let i = h.length - 1; i >= 0; i--){ const m = h[i]; if (m && m.act && m.act.kind === 'draft' && m.act.sentence) return String(m.act.sentence); }
  return '';
}
function jamboScratchGo(q){
  const t = String(q || '').trim();
  if (!t || t.length > 120 || typeof scratchAsked !== 'function' || !scratchAsked(t) || CA_DRAFT_NOUN.test(t) || typeof scratchSheetOpen !== 'function') return false;
  const prev = caLastDraftSentence(); if (!prev) return false;
  if (typeof canEdit === 'function' && !canEdit()){ if (typeof draftWallToast === 'function') draftWallToast(); return true; }
  try { if (typeof closeModalAll === 'function' && document.getElementById('na-root')) closeModalAll(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboScratchGo', _);}
  return !!scratchSheetOpen({ asked: prev, why: 'chose' });
}
function jamboDraftGo(q){
  if (jamboScratchGo(q)) return true;
  if (!jamboDraftAsk(q)) return false;
  if (typeof canEdit === 'function' && !canEdit()){ if (typeof draftWallToast === 'function') draftWallToast(); return true; }
  let a = null; try { a = caDraftAgain(q); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboDraftGo', _); a = null; }
  return !!a;
}
/* "SEND IT TO ERIK" OPENS THE SEND SCREEN (beta test, 2 Dec 2026: "Send the Milk Supply Agreement to Erik…" went to the
   brain, which talked about the open change): a sentence that starts with send / share and says to whom is the Send
   door of the contract it names, else of the paper on screen — read without AI, the screen filled from the address
   book; nothing goes until Send is pressed there. A colleague named with @ stays caReadSend's (the pass). */
const JB_SEND_TO_RE = /^\s*(?:please\s+)?(?:send|share|forward|skicka|dela)\b[\s\S]*?\s(?:to|till)\s+\S/i;
/* the person after "to": only a name this reader knows on that contract — its party, a contact in its address book, a
   colleague — makes it a send; "send me a list…", "share your view on…" and "to renew" never do (reviewer, 2 Dec 2026) */
function jamboSendWho(raw, c){
  const m = String(raw).match(/\s(?:to|till)\s+([^,.;:?!]{2,60})/i); if (!m) return false;
  const who = m[1].trim().toLowerCase();
  if (/^(?:me|myself|us|mig|oss|renew|handle|sign|review|be|do|make|see|check)\b/.test(who)) return false;
  const names = [];
  if (c){ [c.counterparty, c.counterpartyName, c.counterpartyContact].forEach(x => { if (x) names.push(String(x)); });
    (Array.isArray(c.participants) ? c.participants : []).forEach(p => { if (p && p.name) names.push(String(p.name)); });
    (Array.isArray(c.contacts) ? c.contacts : []).forEach(p => { if (p && p.name) names.push(String(p.name)); }); }
  try { (typeof caPeople === 'function' ? caPeople(c) : []).forEach(p => { if (p && p.name) names.push(String(p.name)); }); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboSendWho', _);}
  return names.some(n => { const l = n.toLowerCase().trim(); if (!l) return false; const first = l.split(/\s+/)[0]; return who.startsWith(l) || (first.length > 2 && new RegExp('^' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(who)); });
}
function jamboSendGo(q){
  const raw = String(q || '').trim(); if (!raw || raw.length > 240 || !JB_SEND_TO_RE.test(raw) || /@/.test(raw)) return false;
  if (/^\s*(?:please\s+)?(?:send|share|forward|skicka|dela)\s+(?:me|us|mig|oss|your|med dig)\b/i.test(raw)) return false;
  let a = null;
  try { const u = typeof navRead === 'function' ? navRead(raw, { box: 'jambo' }) : null; if (u && u.kind === 'go' && u.nav && u.nav.k === 'cact' && u.nav.act === 'send') a = u; } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboSendGo (1)', _); a = null; }
  if (!a){
    let c = null; try { c = typeof caOpenContract === 'function' ? caOpenContract() : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboSendGo (2)', _); c = null; }
    if (!c) return false;
    a = { kind: 'go', place: 'nav', cid: c.id, nav: { k: 'cact', cid: c.id, act: 'send' }, say: 'nav_go_act_send' };
  }
  let tc = null; try { tc = typeof getContract === 'function' ? getContract(a.cid) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboSendGo (3)', _); tc = null; }
  if (!jamboSendWho(raw, tc)) return false;
  let ok = false; try { ok = !!caGo(a); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboSendGo (4)', _); ok = false; }
  return ok;
}
/* "SHOW ME THE PAYMENT CLAUSE" GOES THERE (beta test, 2 Dec 2026: Jambo answered "clause 3" and left the reader to find
   it): a sentence that asks to show, find or open a clause — by number or by its topic — lands on that clause and lights
   it, by the free reader's own clause door (navRead → nav 'clause'), of the contract it names or else the paper on
   screen. Presses nothing; a question about the clause ("what does the payment clause say?") stays the brain's. */
const JB_CLAUSE_GO_RE = /^\s*(?:please\s+)?(?:(?:can|could|would)\s+you\s+)?(?:show(?:\s+me)?|find(?:\s+me)?|open|go\s+to|take\s+me\s+to|jump\s+to|where(?:'s|\s+is)|visa(?:\s+mig)?|hitta|öppna|gå\s+till|var\s+är)\b/i;
function jamboClauseGo(q){
  const raw = String(q || '').trim(); if (!raw || raw.length > 240 || !JB_CLAUSE_GO_RE.test(raw) || !/\b(clause|section|article|§|klausul|avsnitt|paragraf)/i.test(raw)) return false;
  /* one clause of one contract only: a question about many contracts, or a second question after the clause, stays the
     brain's (reviewer, 2 Dec 2026) */
  if (/\b(contracts|agreements|all|every|each|which|any|avtal(?:en)?|alla|vilka)\b/i.test(raw.replace(/^\s*(?:please\s+)?(?:open|show(?:\s+me)?|find)\s+the\s+[^,]*?\s+(?:agreement|contract)\b/i, ''))) return false;
  if (/\b(clause|section|article|klausul|avsnitt)\b[^?]*?(?:\s(?:and|och)\s+(?:is|are|does|what|how|why|can|should|är|vad|hur)\b|\?\s*\S)/i.test(raw)) return false;
  let a = null;
  const read = t => { try { const u = typeof navRead === 'function' ? navRead(t, { box: 'jambo' }) : null; return (u && u.kind === 'go' && u.nav && u.nav.k === 'clause' && u.nav.cid) ? u : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:read', _); return null; } };
  a = read(raw);
  if (!a){
    let c = null; try { c = typeof caOpenContract === 'function' ? caOpenContract() : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboClauseGo (1)', _); c = null; }
    if (c) a = read(raw + ' in ' + (typeof contractRef === 'function' ? contractRef(c) : c.id));
  }
  if (!a) return false;
  let ok = false; try { ok = !!caGo(a); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboClauseGo (2)', _); ok = false; }
  return ok;
}
/* ---- SAY THE CHANGE, IN EVERY BOX (owner picked the Legora + Stripe way, 2 Dec 2026: "simply typing on jambo field that
   you want to change clause #3 to do xxx then the prompt and the page take you directly to editor where the editor has
   already begun running the prompt") ----
   ONE reader, no AI: a sentence that asks to change a clause — by its number ("change clause 3 to …", "§ 4.2", "section
   7"), by its name ("change the termination clause so …"), or across the contract ("… everywhere", "clauses 3 and 5") —
   with the contract named in it ("in MK-12") or the one in front. The editor opens on that clause through its one door
   (openRedlineWorkbench, every wall there) with the sentence already sent to Jambo (land.say → ceSayRun); several
   clauses open the editor's Whole contract cards. Nothing is filed until Apply, nothing goes out until Send. */
const SAY_VERB = '(?:change|rewrite|re-?word|edit|amend|update|revise|redline|shorten|tighten|soften|simplify|make|ändra|skriv\\s+om|uppdatera|förkorta)';
const SAY_LEAD = '^\\s*(?:(?:please|ok|okay|jambo|hey)[\\s,]+)*(?:(?:can|could|would|will)\\s+you\\s+)?(?:please\\s+)?(?:kan\\s+du\\s+)?';
const SAY_NUM_RE = new RegExp(SAY_LEAD + SAY_VERB + '\\s+(?:the\\s+)?(?:(clauses|sections|klausulerna|punkterna)|clause|section|para(?:graph)?|klausul(?:en)?|punkt(?:en)?|§)\\s*(?:no\\.?|number|nr\\.?|#)?\\s*§?\\s*(\\d+(?:\\.\\d+)*)((?:\\s*(?:,|and|&|och)\\s*§?\\s*\\d+(?:\\.\\d+)*)*)\\b(.*)$', 'iu');
const SAY_NAME_RE = new RegExp(SAY_LEAD + SAY_VERB + '\\s+(?:the|our|their|this)\\s+([\\p{L}][\\p{L}\\s&-]{1,40}?)\\s+(?:clause|section|klausul(?:en)?)\\b(.*)$', 'iu');
const SAY_ALL_RE = new RegExp(SAY_LEAD + SAY_VERB + '\\s+.+\\b(?:everywhere|throughout(?:\\s+the\\s+(?:contract|agreement))?|in\\s+(?:all|every)\\s+(?:the\\s+)?(?:clauses?|sections?)|överallt|i\\s+alla\\s+klausuler)\\b', 'iu');
function sayEditOf(q){
  const raw = String(q || '').trim(); if (!raw || raw.length > 600) return null;
  /* the contract named in the words ("in MK-12", "on MK-12"), taken out so the rest reads as the change */
  let c = null, miss = null, t = raw;
  try { const r = typeof caContractOf === 'function' ? caContractOf(raw, { names: false }) : null;
    if (r && r.c){ c = r.c; const hit = String(r.hit).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      t = raw.replace(new RegExp('(?:(?:^|\\s)(?:in|on|of|for|i|på)\\s+)?' + hit + '\\s*[,:]?', 'iu'), ' ').replace(/\s+/g, ' ').trim(); }
    else if (r && r.miss) miss = r.miss; } catch (_){ globalThis.hatiQuiet?.('copilotacts:sayEditOf', _);}
  const n = SAY_NUM_RE.exec(t);
  if (n){
    const more = (n[3] || '').match(/\d+(?:\.\d+)*/g) || [];
    return { c, miss, refs: [n[2]].concat(more), many: !!n[1] || more.length > 0, name: '', q: raw };
  }
  if (SAY_ALL_RE.test(t)) return { c, miss, refs: [], many: true, name: '', q: raw };
  const m = SAY_NAME_RE.exec(t);
  if (m) return { c, miss, refs: [], many: false, name: m[1].trim().toLowerCase(), q: raw };
  return null;
}
/* a clause by its name: the heading that holds every word said ("termination" → "12. Termination"); one, or none */
function sayClauseByName(c, name){
  if (!c || !name) return null;
  let L = []; try { L = typeof negoClauseList === 'function' ? negoClauseList(c) : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:sayClauseByName', _); L = []; }
  const words = name.split(/[^\p{L}]+/u).filter(w => w.length > 2 && !/^(?:and|och|the|för|for)$/i.test(w));
  if (!words.length) return null;
  const head = x => String((x && (x.headingText || (typeof clauseLabel === 'function' ? clauseLabel(x) : ''))) || '').toLowerCase();
  const hits = L.filter(x => x && x.clauseId && words.every(w => head(x).includes(w)));
  return hits.length === 1 ? hits[0] : (hits.find(x => head(x).replace(/^[\s\d.()]+/, '').trim() === name) || null);
}
/* A NUMBER ON A LINE OF ITS OWN ("3.2 Maintenance and Repairs.") is a title; the change is to the wording under it — the
   next clause, when that one carries no number of its own */
function sayWordingOf(c, cl){
  if (!cl || !cl.num || String(cl.text || '').replace(/\s+/g, ' ').trim().length > 90) return cl;
  let L = []; try { L = typeof negoClauseList === 'function' ? negoClauseList(c) : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:sayWordingOf', _); L = []; }
  const i = L.findIndex(x => x && String(x.clauseId) === String(cl.clauseId)), nx = i >= 0 ? L[i + 1] : null;
  return (nx && nx.clauseId && !nx.num && !nx.headingText) ? nx : cl;
}
function sayContractHere(){
  /* the contract on Home's paper (as the links line reads it, components.js jamboWayCid), else the one held open */
  try { const pc = (typeof window.pdOnPaper === 'function' && window.pdOnPaper() && typeof window.pdContract === 'function') ? window.pdContract() : null;
    if (pc) return pc;
    const id = typeof window.igHeldAskId === 'function' ? window.igHeldAskId() : null; return id && typeof getContract === 'function' ? getContract(id) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:sayContractHere', _); return null; }
}
function jamboSayGo(q){
  const s = sayEditOf(q); if (!s) return false;
  const say = (k, v, kind) => { if (typeof toast === 'function') toast(_caT(k, v), kind || 'warn'); return true; };
  if (s.miss && !s.c) return say('say_no_contract', { ref: s.miss });
  const c = s.c || sayContractHere();
  if (!c) return say('say_which');
  /* WHO MUST NOT: a Viewer reads only (the one wall, with its Ask an admin); a signed contract is changed by an
     amendment; every other wall (read first, held, handed over, a colleague's clause, the desk, a review) is the
     editor's own door's, said there */
  if (typeof mayActOn === 'function' && !mayActOn(c)){
    const W = typeof draftWallSay === 'function' ? draftWallSay() : null;
    if (typeof toast === 'function') toast(_caT('say_viewer') + (W ? ' ' + W.body : ''), 'warn', W ? { action: { label: W.ask, onClick(){ Promise.resolve(draftWallSend()).catch(err => globalThis.hatiQuiet?.('copilotacts:onClick (1)', err)); } } } : undefined);
    return true;
  }
  /* signed by everyone: an amendment; signed by one side (or handed over) only: an admin starts the signing again — the
     Amend door is shut until it is executed, so it is not offered then (fresh-eyes check, 3 Dec 2026) */
  if (typeof negoWordingFrozen === 'function' && negoWordingFrozen(c)) return say(typeof negoExecuted === 'function' && !negoExecuted(c) ? 'say_signed_part' : 'say_signed', { ref: typeof caRef === 'function' ? caRef(c) : c.id });
  if (typeof negoMayStart === 'function' && !negoMayStart(c).ok){ if (typeof toast === 'function') toast(negoMayStartLine(c), 'warn'); return true; }
  if (typeof openRedlineWorkbench !== 'function') return false;
  if (s.many){ openRedlineWorkbench(c.id, { from: 'say', land: { say: s.q, whole: true } }); return true; }
  let cl = null;
  try { cl = s.refs.length ? negoClauseByRef(c, s.refs[0], { init: true }) : sayClauseByName(c, s.name); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboSayGo', _); cl = null; }
  if (!cl || !cl.clauseId) return say(s.refs.length ? 'say_no_clause' : 'say_no_name', { ref: s.refs[0] || '', name: s.name });
  cl = sayWordingOf(c, cl);
  openRedlineWorkbench(c.id, { from: 'say', land: { clauseId: String(cl.clauseId), say: s.q } });
  return true;
}
function jamboPageGo(q){
  /* a drafting sentence opens the one form first (jamboDraftGo) */
  if (jamboDraftGo(q)) return true;
  /* a sentence that changes a clause opens the editor on it, the change already asked (jamboSayGo) */
  if (jamboSayGo(q)) return true;
  /* a sending sentence opens the Send screen (jamboSendGo); a clause asked to be shown is landed on (jamboClauseGo) */
  if (jamboSendGo(q)) return true;
  if (jamboClauseGo(q)) return true;
  /* a phrase an admin taught moves like a page's name, free (round 8) */
  const a = jamboPageWordOf(q) || jamboLessonOf(q);
  if (!a){ const r = jamboRefGo(q); if (!r) jamboUnplacedNote(q); return r; }
  let ok = false; try { ok = !!caGo(a); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboPageGo', _); ok = false; }
  return ok;
}
/* ---- A CONTRACT NUMBER OPENS THE CONTRACT, FREE (owner, 28 Oct 2026, round 17: "Contract numbers should not go
   to AI brain. They should be rule and take you to contracts workspace for the contract in question") ----
   Asked with the page's name by every Jambo box, for words TYPED in it (jamboPageGo). A number ON ITS OWN ("MK-469",
   "mk 469", "#mk469", "open MK-469") lands on that contract's paper with its Dossier (roomHomeLand; the room on the
   phone), no AI. A number INSIDE A QUESTION ("MK-469 when does notice fall due?") opens it the same way and hands the
   question to Home's Jambo there, with the contract in front of him (jamboRefAskThere). A number nobody here can open
   is said so ("No contract MK-469 that you can open"), never a hint that it exists; the wall on what a person may
   open is the server's (folderScopeFor), which is why a number not in this reader's book is not found. */
const JB_REF_OPEN_RE = /^\s*(?:(?:please|ok|okay|now|jambo)[\s,]+)*(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?(?:(?:go|take me|bring me|jump|switch|navigate|head|move)\s+(?:back\s+|over\s+|straight\s+)?to|open(?:\s+up)?|show(?:\s+me)?|gå\s+(?:tillbaka\s+)?till|ta\s+mig\s+till|öppna|visa(?:\s+mig)?)\s+/iu;
function jamboRefOf(q){
  const raw = String(q || '').trim(); if (!raw || typeof caContractOf !== 'function') return null;
  let r = null; try { r = caContractOf(raw, { names: false }); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboRefOf (1)', _); r = null; }
  if (!r || (!r.c && !r.miss)) return null;
  /* what is left once the number and an "open" are taken away: nothing = the number alone */
  let fixed = raw; try { fixed = caRefFix(raw); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboRefOf (2)', _); fixed = raw; }
  const hit = r.c ? String(r.hit || '') : '';
  let rest = fixed.replace(JB_REF_OPEN_RE, '');
  if (hit) rest = rest.split(hit).join(' ');
  else rest = rest.replace(/(?<![\p{L}\p{N}])#?[A-Za-z]{2,4}[- ]?\d+(?![\p{L}\p{N}])/giu, ' ');
  rest = rest.replace(/^[\s:,.!?–—-]+|[\s:,.!?–—-]+$/g, '').replace(/^(?:the\s+)?(?:contract|avtal(?:et)?)$/i, '').trim();
  return { c: r.c || null, miss: r.miss || null, question: rest ? raw : '' };
}
/* the map is the page in front: Home's Explorer face with no paper over it */
function jamboOnExplorer(){
  try {
    return state.view === 'dashboard' && typeof window.hbFace === 'function' && hbFace() === 'explorer'
      && !(typeof window.igPaperUp === 'function' && igPaperUp());
  } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboOnExplorer', _); return false; }
}
function jamboRefGo(q){
  const R = jamboRefOf(q); if (!R) return false;
  if (!R.c){
    if (R.question) return false;
    if (typeof toast === 'function') toast(i18t('jb_ref_none', { ref: R.miss }), 'warn');
    return true;
  }
  /* ON EXPLORER A NUMBER INSIDE A QUESTION STAYS ON THE MAP (Explorer's Jambo audit, 9 Nov 2026, the owner's yes;
     narrows round 17 there): "what depends on MK-12" opened MK-12's paper and every later map command went to a chat
     that could not change the map. The number alone still opens it, as everywhere. */
  if (R.question && jamboOnExplorer()) return false;
  /* already in front of the reader: a question about it is the brain's, here */
  let here = false; try { here = !!(typeof aiOnScreenContract === 'function' && aiOnScreenContract() && aiOnScreenContract().id === R.c.id); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboRefGo (1)', _); here = false; }
  if (R.question && here) return false;
  /* where the words were typed, for round 4's "Not this, go back" when the question then moves on from here */
  if (R.question) jamboRefGo._from = { q: R.question, p: caPlaceNow(), at: Date.now() };
  let landed = false;
  /* THE NUMBER ALONE OPENS THE CONTRACT ON PURPOSE (owner, 20 Nov 2026: the Cover is deleted, "open the Dossier
     instead"): its paper with the Dossier; a number inside a question goes to the paper, asked beside it */
  try { landed = !!(typeof roomHomeLand === 'function' && roomHomeLand(R.c.id, R.question ? undefined : { open: true })); } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboRefGo (2)', _); landed = false; }
  if (!landed){ try { if (typeof openWorkspace === 'function'){ openWorkspace(R.c.id); landed = true; } } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboRefGo (3)', _); landed = false; } }
  if (!landed) return false;
  if (R.question) jamboRefAskThere(R.c.id, R.question);
  return true;
}
/* the question asked beside the contract it named, once its paper is in front (bounded) */
function jamboRefAskThere(id, q){
  let tries = 0;
  const ask = () => {
    let ready = false;
    try { ready = typeof aiOnScreenContract === 'function' && !!aiOnScreenContract() && aiOnScreenContract().id === id && !!document.getElementById('ig-dock'); } catch (_){ globalThis.hatiQuiet?.('copilotacts:ask (1)', _); ready = false; }
    if (ready && typeof window.intelAsk === 'function'){ try { Promise.resolve(window.intelAsk(q)).catch(err => globalThis.hatiQuiet?.('copilotacts:ask (2)', err)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:ask (3)', _);} return; }
    if (++tries < 40) setTimeout(ask, 100);
  };
  setTimeout(ask, 0);
}
/* ---- THE PLACES YOU USE MOST, per person, in this browser ----
   Its own key, not LS.ui: LS.ui is written whole by the page store
   (app.js), which would drop a count kept beside it. */
const CA_USES_KEY = 'hati.v1.jamboUses';
function caUsesAll(){ try { return JSON.parse(localStorage.getItem(CA_USES_KEY) || '{}') || {}; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caUsesAll', _); return {}; } }
function caUsesWho(){ const me = (typeof currentUser === 'function') ? currentUser() : null; return String((me && me.id) || 'me'); }
function caUses(){ const u = caUsesAll()[caUsesWho()]; return (u && typeof u === 'object') ? u : {}; }
function caUseBump(k){
  try { const all = caUsesAll(); const w = caUsesWho(); const u = (all[w] && typeof all[w] === 'object') ? all[w] : (all[w] = {});
    u[k] = (Number(u[k]) || 0) + 1; localStorage.setItem(CA_USES_KEY, JSON.stringify(all)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caUseBump', _);}
}
/* ---- "/" — THE PLACES, MOST USED FIRST ----
   Drawn by the Board's own list (hbAskPopRows), so there is one "/" list:
   these rows first, and on the Board its chart moves after them. Ties keep
   this order, which is the plan's order of a working day. */
const CA_SLASH = ['redline', 'needs', 'sign', 'board', 'document', 'share', 'oblig', 'history', 'fill', 'calendar', 'explorer', 'draft', 'upload',
  'work', 'negotiations', 'approvals', 'requests', 'parties', 'people', 'ourpaper', 'standards', 'mynotes', 'notebook', 'reads', 'alertme', 'import', 'house', 'settings', 'brain', 'flowmap', 'guide', 'handbook', 'alerts', 'activity'];
const CA_SLASH_MAX = 8;
function caSlashWord(k){ return String(_caT('ca_w_' + k)).trim().replace(/\s+/g, '-'); }
function caSlashRows(w, opts = {}){
  const u = caUses(); const q = String(w || '').toLowerCase();
  return CA_SLASH.map((k, i) => ({ k, i, word: caSlashWord(k), n: Number(u[k]) || 0 }))
    .filter(r => !q || r.word.toLowerCase().startsWith(q) || r.word.toLowerCase().split('-').some(x => x.startsWith(q)))
    .sort((a, b) => (b.n - a.n) || (a.i - b.i))
    .slice(0, opts.max || CA_SLASH_MAX)
    .map(r => ({ kind: 'place', k: r.k, word: '/' + r.word, sub: _caT('ca_sl_' + r.k), n: r.n }));
}

/* ---- JAMBO'S COMMANDS IN EVERY "/" LIST (owner, 27 Nov 2026: "think of the effective or value add commands", drawn
   "managed inside the panel", "/" to show them; round 1 by the owner's pick "Menu + easy four first") ----
   Four commands stand first in every "/" list (the boxes' caSlRead, the list panel's jlPopRead, the Board's
   hbAskPopRows): Prepare my call, Check against a Notebook document, Handover pack, What's changed. A choice WRITES
   Jambo's question into the box the reader is typing in and waits for Enter, as the Board's "/" rows always have
   ("never ask Copilot by itself"): the box's own door asks it, spending only on that press. A command about one
   contract is offered only with a contract in front; Check lists the Notebook documents the reader may see
   (window.nbFilters.docs, behind nbSees), one row each. "Since you were last here" is this browser's own mark
   (CA_SINCE_KEY), a convenience; none kept = the last seven days. Nothing is written, sent or filed. */
/* ROUND 2 (owner, 27 Nov 2026: "build them all"): four more. Two ACT at once and answer in the conversation of the box
   they were chosen in, as rows each carrying its existing door (`act`): Chase everyone (obligationChase — the Send
   screen as a reminder, one press a duty, nothing sent in bulk) and Approve the ones that meet our standards (the
   approval's own asker, approvalDecideAsk, one press a contract; only a contract whose stored standards check met every
   position AND asked every one, deviationSummary's ok + complete, offers Approve). Two LEAD: they write their opening
   words ("Amend many:", "Email request:") and the person finishes the sentence; Enter is read by caCmdTyped in every box
   before anything else, and the rows answer: Amend ›  opens that agreement's own Amend question with the change already
   said (pd2AmAskOpen), Create request › opens the Send screen with nothing of the paper going (purpose 'status') and the
   request as the note. A Viewer is offered none of the four (`write`). */
/* `write`: an act the server refuses a Viewer (Deep Check R1-5: Check against and Handover pack's Send are editor-only
   too, so a Viewer is not offered them; the owner ruled 29 Nov 2026 that Check against stays an editor's) */
const CA_CMDS = [{ k: 'prepare', one: true }, { k: 'check', one: true, nb: true, write: true }, { k: 'handover', one: true, write: true }, { k: 'request', one: true, lead: true, write: true },
  { k: 'changed', act: true }, { k: 'chase', act: true, write: true }, { k: 'amend', lead: true, write: true }, { k: 'approve', act: true, write: true }];
const CA_CMD_ROWS_MAX = 8;
const CA_CMD_NB_MAX = 6;
const CA_SINCE_KEY = 'hati.v1.jamboSince';
/* ---- WHAT'S CHANGED, AS DRAWN (owner, 28 Nov 2026: "why would you tell me you built something and not give me what you
   stated?"; the drawing: "8 things since yesterday, 16:40." · Replies · Mentions · Decisions · Dates moved · Stage, each
   counted with Open, and Mark all seen) ----
   NO JAMBO CALL: read off HaTi's own records. The mark is this browser's, per person (CA_SINCE_KEY): the moment of the
   last Mark all seen and what each agreement's stage and end day were then. Opening the "/" list moves nothing; only
   Mark all seen does. Replies, Mentions and Decisions are the trail's entries since the mark written by someone else
   (actSayOf reads each); Dates moved and Stage compare today's book with the mark's snapshot, so they are only said once
   a mark is kept (none kept: the trail's last CA_CHANGED_DAYS days, and those two say they start from the first mark). */
const CA_CHANGED_DAYS = 7;
const CA_CHANGED_GROUPS = ['replies', 'mentions', 'notes', 'decisions', 'sent', 'added', 'edited', 'dates', 'stage', 'byyou'];
const CA_CHANGED_READ = 200;
function caCmdMarkAll(){ let all = {}; try { all = JSON.parse(localStorage.getItem(CA_SINCE_KEY) || '{}') || {}; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdMarkAll', _); all = {}; } return (all && typeof all === 'object') ? all : {}; }
function caCmdMark(){
  const m = caCmdMarkAll()[caUsesWho()];
  return (m && typeof m === 'object' && typeof m.at === 'string' && isFinite(Date.parse(m.at))) ? m : null;
}
function caCmdEndOf(c){ let e = null; try { e = (typeof window.effectiveExpiry === 'function') ? window.effectiveExpiry(c) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdEndOf', _); e = null; } return String(e || c.expiry || '').slice(0, 10); }
function caCmdMarkSeen(now){
  const snap = {};
  for (const c of _caCmdBook()) snap[c.id] = [String(c.status || ''), caCmdEndOf(c)];
  const all = caCmdMarkAll(); all[caUsesWho()] = { at: now || new Date().toISOString(), snap };
  try { localStorage.setItem(CA_SINCE_KEY, JSON.stringify(all)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdMarkSeen', _); return false; }
  return true;
}
/* the trail since a moment, said in one short line each (actSayOf). MORE KINDS, AND YOURS TOO (owner, 28 Nov 2026: "go" to
   "count more kinds", "By you", "the starting point recorded on first use"): others' entries in their kind's group —
   replies, mentions, other notes, decisions, sent, added, edited — and the reader's own in one group "By you", last */
const CA_CHG_KIND = { round: ['replies', 'round'], proposed: ['replies', 'proposed'], signed: ['replies', 'signed'], opened: ['replies', 'opened'],
  approved: ['decisions', 'approved'], declined: ['decisions', 'declined'], decided: ['decisions', 'decided'], asked_changes: ['decisions', 'asked_changes'],
  asked_yes: ['decisions', 'asked_yes'], sent: ['sent', 'sent'], filed: ['added', 'filed'], edited: ['edited', 'edited'], redlines: ['edited', 'redlines'] };
function caCmdTrailSince(feed, sinceMs){
  const me = (typeof currentUser === 'function') ? currentUser() : null;
  const mine = [me && me.name, me && me.email].filter(Boolean).map(x => String(x).trim().toLowerCase());
  const first = me && me.name ? String(me.name).trim().split(/\s+/)[0].toLowerCase() : '';
  const named = d => first && (d.includes('@' + first) || new RegExp('\\b' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(d));
  const by = new Map();
  for (const a of (Array.isArray(feed) ? feed : [])){
    const t = Date.parse(a && a.at || ''); if (!isFinite(t) || t <= sinceMs) continue;
    const who = String(a.user || '').trim(), own = !!(who && mine.includes(who.toLowerCase()));
    const S = (typeof window.actSayOf === 'function') ? window.actSayOf(a) : { say: '' };
    const d = String(a.detail || '').toLowerCase();
    let gk = CA_CHG_KIND[S.say] || null;
    if (S.say === 'note') gk = (!own && named(d)) ? ['mentions', 'mention'] : ['notes', 'note'];
    if (S.say === 'duty') gk = /^completed\b/.test(d) ? ['decisions', 'duty_done'] : /^(added|updated)\b/.test(d) ? ['added', 'duty_added'] : null;
    if (!gk) continue;
    if (own) gk = ['byyou', gk[1]];
    const ref = String(a.ref || a.id || ''), name = own ? _caT('ca_chg_you') : (who && !/^(system|hati)$/i.test(who) ? who.split(/\s+/)[0] : 'HaTi'), key = gk.join('|') + '|' + name + '|' + ref;
    const hit = by.get(key);
    if (hit){ hit.n++; continue; }
    by.set(key, { g: gk[0], k: gk[1], id: a.id, ref, who: name, n: 1, t });
  }
  return Array.from(by.values()).map(x => Object.assign(x, { line: _caT('ca_chg_s_' + x.k + (x.n > 1 ? '_n' : ''), { who: x.who, ref: x.ref, n: x.n }) }))
    .sort((x, y) => y.t - x.t);
}
/* stage and end day against the mark's snapshot */
function caCmdBookMoves(mark){
  const out = []; if (!mark || !mark.snap) return out;
  for (const c of _caCmdBook()){
    const was = mark.snap[c.id]; if (!Array.isArray(was)) continue;
    const st = String(c.status || ''), end = caCmdEndOf(c), ref = caRef(c);
    if (was[1] !== end && (was[1] || end)) out.push({ g: 'dates', id: c.id, ref, line: _caT(end ? (was[1] ? 'ca_chg_end_moved' : 'ca_chg_end_set') : 'ca_chg_end_gone', { ref, to: caCmdDaySaid(end), from: caCmdDaySaid(was[1]) }) });
    if (was[0] !== st && st) out.push({ g: 'stage', id: c.id, ref, line: _caT('ca_chg_stage_moved', { ref, to: st }) });
  }
  return out;
}
function caCmdDaySaid(day){
  const t = Date.parse(String(day || '').slice(0, 10) + 'T12:00:00Z'); if (!isFinite(t)) return String(day || '');
  return new Date(t).toLocaleDateString((typeof langLocale === 'function') ? langLocale() : undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}
function caCmdWhenSaid(iso){
  const d = new Date(iso); if (isNaN(d)) return '';
  const loc = (typeof langLocale === 'function') ? langLocale() : undefined;
  const hm = d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
  const k = x => x.getFullYear() + '-' + x.getMonth() + '-' + x.getDate(), t = new Date(), y = new Date(t); y.setDate(t.getDate() - 1);
  if (k(d) === k(t)) return _caT('ca_chg_today_at', { hm });
  if (k(d) === k(y)) return _caT('ca_chg_yesterday_at', { hm });
  return d.toLocaleDateString(loc, { day: 'numeric', month: 'short' }) + ', ' + hm;
}
/* the card: the lead, one row a group that has something (count, its newest lines, Open), Mark all seen, the source */
function caCmdChangedHtml(items, mark, sinceIso, capped, chips, ownLead, movesNote){
  const cnt = L => L.reduce((t, x) => t + (x.n || 1), 0), n = cnt(items);
  const lead = ownLead || (mark ? _caT(n === 1 ? 'ca_chg_lead_1' : 'ca_chg_lead', { n, since: caCmdWhenSaid(sinceIso) })
    : _caT(n === 1 ? 'ca_chg_lead_week_1' : 'ca_chg_lead_week', { n, d: CA_CHANGED_DAYS }));
  const rows = CA_CHANGED_GROUPS.map(g => {
    const G = items.filter(x => x.g === g); if (!G.length) return '';
    const ids = Array.from(new Set(G.map(x => x.id)));
    const sub = G.slice(0, 2).map(x => x.line).join(' · ') + (G.length > 2 ? ' · ' + _caT('ca_chg_and_more', { n: G.length - 2 }) : '');
    /* A GROUP OVER SEVERAL CONTRACTS OPENS ALL OF THEM (Deep Check R25-7): the Contracts list narrowed to exactly those
       (regShowOnly, the door every answer uses — "N of M shown ×"); one contract opens it, as before */
    const many = ids.filter(Boolean).length > 1;
    return `<div class="ca-cmd-row"><span class="ca-cmd-g"><b>${_caE(_caT('ca_chg_g_' + g))} <span class="ca-cmd-n">${cnt(G)}</span></b><small>${_caE(sub)}</small></span>`
      + (many ? `<button type="button" class="ca-cmd-go" data-ca-cmd-go="show" data-ids="${_caE(ids.filter(Boolean).join(','))}" data-label="${_caE(_caT('ca_chg_g_' + g))}">${_caE(_caT('ca_cmd_go_open'))}</button></div>`
        : `<button type="button" class="ca-cmd-go" data-ca-cmd-go="open" data-cid="${_caE(ids[0])}">${_caE(_caT('ca_cmd_go_open'))}</button></div>`);
  }).join('');
  const start = (mark ? '' : `<p class="ca-cmd-more">${_caE(_caT('ca_chg_first_mark'))}</p>`)
    + (movesNote ? `<p class="ca-cmd-more">${_caE(movesNote)}</p>` : '')
    + (capped ? `<p class="ca-cmd-more">${_caE(_caT('ca_chg_capped', { n: CA_CHANGED_READ }))}</p>` : '');
  return `<div class="ca-cmd-turn is-changed"><p><b>${_caE(ownLead || (n ? lead : (mark ? _caT('ca_chg_none', { since: caCmdWhenSaid(sinceIso) }) : _caT('ca_chg_none_week', { d: CA_CHANGED_DAYS }))))}</b></p>`
    + (chips || '') + (rows ? `<div class="ca-cmd-rows">${rows}</div>` : '') + start
    + `<div class="ca-cmd-bar"><button type="button" class="ca-cmd-seen" data-ca-cmd-seen>${_caE(_caT('ca_chg_mark_seen'))}</button></div>`
    + `<p class="ca-cmd-from">${_caE(_caT('ca_chg_from'))}</p></div>`;
}
/* HOW FAR BACK, THE LEGORA + STRIPE WAY (owner's pick, 28 Nov 2026): a row of chips under the lead — Since last seen ·
   7 days · 30 days · 90 days · Pick a date — each with its count off the ONE trail read; a press redraws the same card
   (caCmdChgRepaint), the head beside Jambo's name says the period; a period typed in any box ("what's changed since
   Monday", "in the last 30 days") is read by caCmdChgPeriodOf. Choosing a period never moves the mark: only Mark all
   seen does. Dates moved and Stage are compared with the mark's snapshot, so they are counted on Since last seen only;
   another period says so in one line (History does not record them). A count over the read cap is said "N+". */
const CA_CHG_PERIODS = ['seen', 7, 30, 90];
/* THE READER'S OWN DAY (Deep Check R24-3; todayISO's rule): a day said from a moment is the local one, never
   toISOString's UTC day — after midnight in Nairobi that was still yesterday, in New York's evening already tomorrow */
function caCmdLocalDay(d){
  const x = d || new Date();
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
function caCmdChgStart(S, p){
  if (p === 'seen') return Date.parse(S.mark ? S.mark.at : new Date(Date.now() - CA_CHANGED_DAYS * 864e5).toISOString());
  if (typeof p === 'number') return Date.now() - p * 864e5;
  const t = Date.parse(String(p) + 'T00:00:00'); return isFinite(t) ? t : Date.now() - CA_CHANGED_DAYS * 864e5;
}
function caCmdChgRead(S, p){
  const start = caCmdChgStart(S, p), F = S.feed || [];
  const items = caCmdTrailSince(F, start).concat(p === 'seen' ? caCmdBookMoves(S.mark) : []);
  const oldest = F.length ? Math.min(...F.map(a => Date.parse(a && a.at || '') || Infinity)) : Infinity;
  return { items, start, sinceIso: new Date(start).toISOString(), capped: F.length >= CA_CHANGED_READ && oldest > start };
}
function caCmdChgCount(L){ return L.reduce((t, x) => t + (x.n || 1), 0); }
/* a day on a chip or the head: no year when it is this year's */
function caCmdChgDay(day){
  const t = Date.parse(String(day || '').slice(0, 10) + 'T12:00:00Z'); if (!isFinite(t)) return String(day || '');
  const same = new Date(t).getUTCFullYear() === new Date().getFullYear();
  return new Date(t).toLocaleDateString((typeof langLocale === 'function') ? langLocale() : undefined, Object.assign({ day: 'numeric', month: 'short', timeZone: 'UTC' }, same ? {} : { year: 'numeric' }));
}
function caCmdChgCtx(S, p){
  if (p === 'seen') return S.mark ? _caT('ca_chg_ctx', { since: caCmdWhenSaid(S.mark.at).replace(/,\s*/, ' ') }) : _caT('ca_chg_ctx_week', { d: CA_CHANGED_DAYS });
  if (typeof p === 'number') return _caT('ca_chg_ctx_week', { d: p });
  return _caT('ca_chg_ctx', { since: caCmdChgDay(p) });
}
function caCmdChgChipsHtml(S){
  const on = S.period;
  const chip = (p, label) => {
    const R = caCmdChgRead(S, p), n = caCmdChgCount(R.items);
    return `<button type="button" class="ca-chg-chip${String(on) === String(p) ? ' is-on' : ''}" data-ca-chg-p="${_caE(String(p))}" aria-pressed="${String(on) === String(p)}">${_caE(label)} <span class="ca-cmd-n">${n}${R.capped ? '+' : ''}</span></button>`;
  };
  const list = (S.mark ? ['seen'] : []).concat([7, 30, 90]);
  const day = typeof on === 'string' && on !== 'seen' ? on : '';
  return `<div class="ca-chg-chips" role="group" aria-label="${_caE(_caT('ca_chg_range'))}">`
    + list.map(p => chip(p, p === 'seen' ? _caT('ca_chg_p_seen') : _caT('ca_chg_p_days', { d: p }))).join('')
    + (day ? chip(day, _caT('ca_chg_p_since', { day: caCmdChgDay(day) })) : '')
    + (S.picking ? `<input type="date" class="ca-chg-day" data-ca-chg-day max="${_caE(caCmdLocalDay())}" aria-label="${_caE(_caT('ca_chg_p_pick'))}">`
      : `<button type="button" class="ca-chg-chip" data-ca-chg-pick>${_caE(_caT('ca_chg_p_pick'))}</button>`)
    + `</div>`;
}
/* the card for one period: the lead, the chips, the rows */
function caCmdChgHtml(S){
  const p = S.period, R = caCmdChgRead(S, p), n = caCmdChgCount(R.items);
  let lead;
  if (p === 'seen') return caCmdChangedHtml(R.items, S.mark, R.sinceIso, R.capped, caCmdChgChipsHtml(S), '');
  if (typeof p === 'number') lead = n ? _caT(n === 1 ? 'ca_chg_lead_week_1' : 'ca_chg_lead_week', { n, d: p }) : _caT('ca_chg_none_week', { d: p });
  else lead = n ? _caT(n === 1 ? 'ca_chg_lead_1' : 'ca_chg_lead', { n, since: caCmdChgDay(p) }) : _caT('ca_chg_none', { since: caCmdChgDay(p) });
  return caCmdChangedHtml(R.items, S.mark, R.sinceIso, R.capped, caCmdChgChipsHtml(S), lead, S.mark ? _caT('ca_chg_moves_seen_only') : '');
}
/* a period in words, both books: "since Monday", "in the last 30 days", "since 3 Nov", "this week", "today", "yesterday" */
function caCmdChgPeriodOf(text){
  const t = String(text || '').toLowerCase().replace(/[’']/g, '\'').trim();
  if (!/\b(what'?s|what has|what have|vad har)\s.*(changed|happened|ändrats|hänt)|^\/(changed|ändrat)(\s|$)/.test(t)) return null;   /* no \b round å, ä, ö: JS's \b is ASCII */
  if (/\b[a-zåäö]{1,5}-\d+\b|\bversion\b|\bv\d+\b/.test(t)) return null;   /* one contract's changes, or a version: not the book's */
  let m;
  if ((m = /\b(?:last|past|senaste)\s+(\d{1,3})\s*(day|days|dagar|dagarna|week|weeks|veckor|veckorna|month|months|månader|månaderna)\b/.exec(t))){
    const k = m[2][0] === 'd' ? 1 : (m[2][0] === 'w' || m[2][0] === 'v') ? 7 : 30; return Math.max(1, Math.min(366, Number(m[1]) * k)); }
  if ((m = /^\/(?:changed|ändrat)\s+(\d{1,3})\b/.exec(t))) return Math.max(1, Math.min(366, Number(m[1])));
  if (/\b(today|idag|i dag)\b/.test(t)) return caCmdLocalDay();
  if (/\b(yesterday|igår|i går)\b/.test(t)){ const d = new Date(); d.setDate(d.getDate() - 1); return caCmdLocalDay(d); }
  if (/\b(this week|denna vecka|den här veckan)\b/.test(t)){ const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return caCmdLocalDay(d); }
  const WD = [['monday', 'måndag'], ['tuesday', 'tisdag'], ['wednesday', 'onsdag'], ['thursday', 'torsdag'], ['friday', 'fredag'], ['saturday', 'lördag'], ['sunday', 'söndag']];
  for (let i = 0; i < 7; i++) if (new RegExp('\\b(?:since|sedan|sen)\\s+(?:last\\s+|i\\s+)?(' + WD[i].join('|') + ')s?\\b').test(t)){
    const d = new Date(), back = ((d.getDay() + 6) % 7 - i + 7) % 7 || 7; d.setDate(d.getDate() - back); return caCmdLocalDay(d); }
  const MO = ['jan', 'feb', 'mar', 'apr', 'ma[jy]', 'jun', 'jul', 'aug', 'sep', 'o[ck]t', 'nov', 'dec'];
  const mo = s => MO.findIndex(x => new RegExp('^' + x).test(s));
  const day = (dd, mi) => { if (mi < 0 || !(dd >= 1 && dd <= 31)) return null; const n = new Date(); let y = n.getFullYear(); if (new Date(y, mi, dd) > n) y--; return new Date(Date.UTC(y, mi, dd)).toISOString().slice(0, 10); };
  if ((m = /\b(?:since|sedan|sen)\s+(\d{4}-\d{2}-\d{2})\b/.exec(t))) return m[1];
  if ((m = /\b(?:since|sedan|sen)\s+(\d{1,2})(?:st|nd|rd|th|:e|:a)?\s+([a-zåäö]{3,})/.exec(t))) return day(Number(m[1]), mo(m[2]));
  if ((m = /\b(?:since|sedan|sen)\s+([a-zåäö]{3,})\s+(\d{1,2})\b/.exec(t))) return day(Number(m[2]), mo(m[1]));
  return null;
}
async function caCmdChanged(host, period, asked){
  const mark = caCmdMark();
  let feed = null;
  if (typeof API_MODE === 'function' && API_MODE() && typeof api === 'function'){
    try { const r = await api('activity?limit=' + CA_CHANGED_READ); feed = (r && Array.isArray(r.events) ? r.events : []).map(e => (typeof window.activityRow === 'function')
      ? window.activityRow(e.id, e.action, e.detail, e.at, e.contractNo, e.user, e.name) : Object.assign({ ref: e.contractNo || e.id }, e)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdChanged (1)', _); feed = null; }
  }
  if (!feed && typeof window.buildActivityFeed === 'function') try { feed = window.buildActivityFeed(CA_CHANGED_READ); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdChanged (2)', _); feed = []; }
  const p = period != null ? period : (mark ? 'seen' : CA_CHANGED_DAYS);
  const S = { feed: feed || [], mark, period: p, picking: false };
  /* THE STARTING POINT ON FIRST USE: with no mark kept, the book as it stands now is kept, so Dates moved and Stage
     count from here next time (Mark all seen moves it on later) */
  if (!mark) caCmdMarkSeen();
  /* the person's own words stand as their question when they typed one */
  const said = caCmdSay(host, asked ? String(asked) : period != null ? _caT('ca_chg_asked_p', { p: caCmdChgCtx(S, p) }) : _caT('ca_chg_asked'), caCmdChgHtml(S), caCmdChgCtx(S, p));
  const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
  const m = H.length ? H[H.length - 1] : null; if (m){ m._chg = S; S.host = host; }
  return said;
}
/* a chip pressed or a day picked: the same card redrawn in place, the head's period with it */
function caCmdChgRepaint(m){
  const S = m._chg; m.text = caCmdChgHtml(S); m.ctx = caCmdChgCtx(S, S.period);
  if (S.host === 'ig' && typeof window.renderIntelDock === 'function') window.renderIntelDock();
  else if (typeof window.renderAIFeed === 'function') window.renderAIFeed();
  if (typeof window.jamboHeadCtxSync === 'function') try { window.jamboHeadCtxSync(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdChgRepaint (1)', _);}
  if (S.picking && typeof document !== 'undefined'){ const d = document.querySelector('[data-ca-chg-day]'); if (d){ if (typeof window.datePickDress === 'function') try { window.datePickDress(d.parentNode); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdChgRepaint (2)', _);} } }
}
function caCmdChgTurn(){ const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : []; return H.slice().reverse().find(x => x && x._chg) || null; }
function caCmdWord(k){ return '/' + String(_caT('ca_cmd_w_' + k)).trim().replace(/\s+/g, '-'); }
function caCmdNbDocs(){
  const N = (typeof window !== 'undefined' && window.nbFilters) || null;
  if (N && !Array.isArray(N.docs) && typeof window.nbLoad === 'function' && !caCmdNbDocs._asked){ caCmdNbDocs._asked = true; try { Promise.resolve(window.nbLoad()).catch(err => globalThis.hatiQuiet?.('copilotacts:caCmdNbDocs (1)', err)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdNbDocs (2)', _);} }
  return (N && Array.isArray(N.docs) ? N.docs : []).filter(d => d && d.id && !d.deletedAt);
}
/* ---- "/" IS JAMBO'S EIGHT COMMANDS AND NOTHING ELSE (owner, 28 Nov 2026: "The only list that should be there including
   in the board page are the 8 panel commands … they should be not specific to a particular contract … you should have
   the option at the end to enter the contract number"; reverses "/" listing the places used most) ----
   Every Jambo box draws ONE list (caSlRead), read by caSlashList: the eight commands; a command about one agreement
   (CA_CMD_CT: Prepare my call · Check against · Handover pack · Email request) turns the list into the contracts the
   reader may see, narrowed by what is typed after the command, the one open on screen offered first (never assumed);
   Check then lists the Notebook documents. A choice writes the next step into the box ("/check MK-401 "), the last one
   writes the question; Email request ends in the reader's own words and Enter (caCmdTyped). Pages still open by their
   name and from the jump window; nothing here asks, sends or writes. */
const CA_CMD_CT = new Set(['prepare', 'check', 'handover', 'request']);
/* EVERY CONTRACT IS REACHABLE (owner, 28 Nov 2026: "How am i supposed to choose a different contract that is not on this
   list?"): the list scrolls inside its card through up to CA_CMD_CT_MAX, the head says how many and that typing narrows
   them, and anything past the cap is COUNTED in a closing line, never silently cut */
const CA_CMD_CT_MAX = 100;
function caCmdRows(w){
  const q = String(w || '').toLowerCase(), out = [];
  const mayWrite = !(typeof canEdit === 'function' && !canEdit());
  for (const m of CA_CMDS){
    if (m.write && !mayWrite) continue;
    const word = caCmdWord(m.k), bare = word.slice(1).toLowerCase();
    if (q && !bare.startsWith(q)) continue;
    const r = { kind: 'cmd', k: m.k, word, sub: _caT('ca_cmd_g_' + m.k), ct: CA_CMD_CT.has(m.k), act: !!m.act };
    if (m.lead && !r.ct) r.q = _caT('ca_cmd_lead_' + m.k) + ' ';
    out.push(r);
  }
  return out;
}
/* the contract a typed word names exactly (its printed number, or its key) */
function caCmdRefOf(tok){
  const t = String(tok || '').trim().toLowerCase(); if (!t) return null;
  return _caCmdBook().find(c => String(caRef(c)).toLowerCase() === t || String(c.id).toLowerCase() === t) || null;
}
function caCmdCtRows(k, rest, c0){
  const q = String(rest || '').trim().toLowerCase();
  const all = _caCmdBook().filter(c => !q || String(caRef(c)).toLowerCase().includes(q) || String(c.id).toLowerCase().includes(q)
    || String(c.name || '').toLowerCase().includes(q) || String(c.counterparty || '').toLowerCase().includes(q));
  if (c0){ const i = all.indexOf(c0); if (i > 0){ all.splice(i, 1); all.unshift(c0); } }
  const head = _caT(q ? 'ca_cmd_which_ct_n_q' : 'ca_cmd_which_ct_n', { cmd: _caT('ca_cmd_t_' + k), n: all.length, q: String(rest || '').trim() });
  const rows = all.slice(0, CA_CMD_CT_MAX).map(c => ({ kind: 'ct', k, c, word: `${caRef(c)} · ${String(c.name || '')}`, sub: String(c.counterparty || ''),
    badge: c === c0 ? _caT('ca_cmd_open_now') : '', head }));
  if (all.length > CA_CMD_CT_MAX) rows.push({ kind: 'none', word: _caT('ca_cmd_ct_more', { n: all.length - CA_CMD_CT_MAX }), head });
  return rows;
}
function caCmdDocRows(c, rest){
  const q = String(rest || '').trim().toLowerCase();
  return caCmdNbDocs().filter(d => !q || String(d.name || '').toLowerCase().includes(q)).slice(0, CA_CMD_NB_MAX)
    .map(d => ({ kind: 'doc', k: 'check', c, d, word: String(d.name || ''), sub: _caT(d.shelf === 'mine' ? 'ca_cmd_doc_mine' : 'ca_cmd_doc_company'),
      head: _caT('ca_cmd_which_doc', { ref: caRef(c) }) }));
}
/* THE ONE "/" LIST: what the box holds → its rows (empty = the list closes, Enter is the box's own) */
function caSlashList(text, c0){
  const m = /^\s*\/([^\s]*)(?:\s+([\s\S]*))?$/.exec(String(text || ''));
  if (!m) return [];
  const w = m[1].toLowerCase(), rest = m[2];
  if (rest == null) return caCmdRows(w);
  const cmd = CA_CMDS.find(x => caCmdWord(x.k).slice(1).toLowerCase() === w);
  if (!cmd || !CA_CMD_CT.has(cmd.k)) return [];
  if (typeof canEdit === 'function' && !canEdit() && cmd.write) return [];
  const sp = /^(\S+)\s+([\s\S]*)$/.exec(rest);
  const named = sp ? caCmdRefOf(sp[1]) : null;
  /* nothing found is SAID, never closed: a closed list would let Enter send the half-made line to Jambo */
  if (named && cmd.k === 'check'){ const D = caCmdDocRows(named, sp[2]); return D.length ? D : [{ kind: 'none', word: _caT('ca_cmd_no_doc'), head: _caT('ca_cmd_which_doc', { ref: caRef(named) }) }]; }
  if (named && cmd.k === 'request') return [];
  const C = caCmdCtRows(cmd.k, rest, c0);
  return C.length ? C : [{ kind: 'none', word: _caT('ca_cmd_no_ct'), head: _caT('ca_cmd_which_ct', { cmd: _caT('ca_cmd_t_' + cmd.k) }) }];
}
/* a row taken: the next step written into the box (the list follows the box), or the question */
function caSlashTake(inp, r){
  if (!inp || !r) return false;
  const put = v => { inp.value = v; try { inp.focus({ preventScroll: true }); inp.setSelectionRange(v.length, v.length); } catch (_){ globalThis.hatiQuiet?.('copilotacts:put (1)', _);}
    if (typeof chatFieldGrow === 'function') try { chatFieldGrow(inp); } catch (_){ globalThis.hatiQuiet?.('copilotacts:put (2)', _);}
    try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (_){ globalThis.hatiQuiet?.('copilotacts:put (3)', _);} return true; };
  if (r.kind === 'cmd'){
    if (r.ct) return put(r.word + ' ');
    return caCmdFill(inp, r);
  }
  if (r.kind === 'ct'){
    const ref = caRef(r.c);
    if (r.k === 'prepare' || r.k === 'handover'){ put(''); caCmdAct(r.k, caCmdHostOf(inp), '', r.c); return true; }
    if (r.k === 'check' || r.k === 'request') return put(`${caCmdWord(r.k)} ${ref} `);
    return put(_caT('ca_cmd_q_' + r.k, { ref }));
  }
  if (r.kind === 'doc'){ put(''); caCmdAct('check', caCmdHostOf(inp), r.d, r.c); return true; }
  return false;
}
/* a command chosen: its question written into the box, the caret at its end; Enter asks it */
function caCmdFill(inp, r){
  if (r && r.act){ if (inp){ inp.value = ''; try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdFill (1)', _);} } Promise.resolve(caCmdAct(r.k, caCmdHostOf(inp))).catch(err => globalThis.hatiQuiet?.('copilotacts:caCmdFill (2)', err)); return true; }
  if (!inp || !r || !r.q) return false;
  inp.value = r.q;
  try { inp.focus({ preventScroll: true }); inp.setSelectionRange(r.q.length, r.q.length); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdFill (3)', _);}
  if (typeof chatFieldGrow === 'function') try { chatFieldGrow(inp); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdFill (4)', _);}
  try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdFill (5)', _);}
  return true;
}
/* ---- WHERE A COMMAND'S ROWS ARE SAID: the conversation of the box it came from ---- */
function caCmdHostOf(inp){
  const id = inp && inp.id;
  if (id === 'igd-input') return 'ig';
  if (id === 'jl-q') return 'jl';
  if (id) return 'ai';
  if (typeof document !== 'undefined' && document.getElementById('igd-input') && typeof state !== 'undefined' && state && state.view === 'dashboard') return 'ig';
  if (typeof document !== 'undefined' && document.getElementById('jl-q')) return 'jl';
  return 'ai';
}
/* a command's card says its own source inside it (what it read), so the turn carries no "Read from <contract>" line:
   the contract on screen is not what a command over the book read (`read` with no words draws none) */
const CA_CMD_READ = { cid: null, text: '' };
/* `ctx`: what the answer is about, said beside Jambo's name while it is the newest turn (jamboHeadCtxHtml) */
function caCmdSay(host, q, html, ctx){
  const more = ctx ? { ctx: String(ctx) } : {};
  const sync = () => { if (typeof window.jamboHeadCtxSync === 'function') try { window.jamboHeadCtxSync(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:sync', _);} };
  if (host === 'ig' && typeof window !== 'undefined' && window.intel && typeof window.renderIntelDock === 'function'){
    window.intel.history.push({ role: 'user', text: q }, Object.assign({ role: 'assistant', host: 'ai', text: html, read: CA_CMD_READ }, more));   /* the dock escapes a person's words itself (intelAsk pushes them raw) */
    window.renderIntelDock(); sync(); return true;
  }
  if (host === 'jl' && typeof window.jlTalkOpen === 'function') try { window.jlTalkOpen(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdSay', _);}
  if (typeof window.aiPush === 'function' && typeof window.renderAIFeed === 'function'){
    window.aiPush('user', { text: _caE(q), raw: q }); window.aiPush('assistant', Object.assign({ text: html, free: true, read: CA_CMD_READ }, more)); window.renderAIFeed(); sync(); return true;
  }
  return false;
}
/* one row: what, its line, a soft badge, its door */
function caCmdRowHtml(o){
  const at = Object.entries(o.data || {}).map(([k, v]) => ` data-${k}="${_caE(v)}"`).join('');
  return `<div class="ca-cmd-row"><span class="ca-cmd-g"><b>${_caE(o.title)}</b>${o.sub ? `<small>${_caE(o.sub)}</small>` : ''}</span>${
    o.badge ? `<span class="ca-cmd-bd is-${o.tone || 'grey'}">${_caE(o.badge)}</span>` : ''}${
    o.go ? `<button type="button" class="ca-cmd-go" data-ca-cmd-go="${_caE(o.go)}"${at}>${_caE(o.label)} ›</button>` : ''}</div>`;
}
function caCmdTurnHtml(lead, rows, more){
  return `<div class="ca-cmd-turn"><p>${_caE(lead)}</p>${rows.length ? `<div class="ca-cmd-rows">${rows.map(caCmdRowHtml).join('')}</div>` : ''}${more ? `<p class="ca-cmd-more">${_caE(more)}</p>` : ''}</div>`;
}
const _caCmdBook = () => ((typeof state !== 'undefined' && state && Array.isArray(state.contracts)) ? state.contracts : []).filter(c => c && !c.archived);
/* CHASE EVERYONE: their duties late or due within CA_CHASE_DAYS, not held behind an earlier step, the open agreement's
   alone when one is in front; each a Chase › (obligationChase: the Send screen as a reminder) */
const CA_CHASE_DAYS = 14;
function caCmdChaseRows(only, wide){
  const dU = d => (typeof window.daysUntil === 'function') ? window.daysUntil(d) : NaN;
  const out = []; let later = 0;
  for (const c of (only ? [only] : _caCmdBook())){
    /* a deal declined, archived or on hold chases nobody — the chase route's own refusal, asked before it is offered
       (fresh eyes on round 17, FE17-5: every such row was refused on its press) */
    if (typeof window.obChaseShutKey === 'function' && window.obChaseShutKey(c)) continue;
    for (const o of (Array.isArray(c.obligations) ? c.obligations : [])){
      if (!o || o.status === 'done' || !o.id) continue;
      if (typeof window.obligationIsTheirs === 'function' && !window.obligationIsTheirs(o)) continue;
      if (typeof window.obligationBlocked === 'function' && window.obligationBlocked(o, c)) continue;
      const due = (typeof window.dateOnly === 'function') ? window.dateOnly(o.due) : (o.due || null);
      const d = due ? dU(due) : NaN;
      /* wide (Chase everyone): a duty with no due day is listed too, unticked; one due later is COUNTED and said */
      if (wide && !due){ out.push({ c, o, d: null }); continue; }
      if (!(d <= CA_CHASE_DAYS)){ if (wide && d > CA_CHASE_DAYS) later++; continue; }
      out.push({ c, o, d });
    }
  }
  out.sort((a, b) => (a.d == null) - (b.d == null) || a.d - b.d);
  if (wide) out.later = later;
  return out;
}
/* APPROVE THE ONES THAT MEET OUR STANDARDS: every agreement whose yes is the reader's to give now */
function caCmdApproveRows(){
  return _caCmdBook().filter(c => { try { return typeof window.approvalDecidableNow === 'function' && !!window.approvalDecidableNow(c); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdApproveRows', _); return false; } });
}
function caCmdStdOf(c){
  let s = null; try { s = typeof window.deviationSummary === 'function' ? window.deviationSummary(c) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdStdOf', _); s = null; }
  if (!s) return { k: 'none' };
  if (s.ok && s.complete) return { k: 'meets' };
  return { k: 'departs', n: (s.dev || 0) + (s.miss || 0) };
}
/* AMEND MANY: signed agreements the Amend door is open on (amendmentShutWhy), the open one's party first */
function caCmdAmendRows(c0){
  const all = _caCmdBook().filter(c => { try { return typeof window.amendmentShutWhy === 'function' && !window.amendmentShutWhy(c); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdAmendRows', _); return false; } });
  const p = c0 ? String(c0.counterparty || '').trim().toLowerCase() : '';
  const same = p ? all.filter(c => String(c.counterparty || '').trim().toLowerCase() === p) : [];
  return same.concat(all.filter(c => !same.includes(c)));   /* the whole book; the open one's party first */
}
async function caCmdAct(k, host, said, chosen){
  const c0 = chosen || caOpenContract();
  if (k === 'changed') return caCmdChanged(host, said && (typeof said === 'number' || /^\d{4}-\d{2}-\d{2}$/.test(said)) ? said : undefined);
  if (k === 'prepare') return caCmdPrepare(host, chosen || null);
  if (k === 'handover') return caCmdHandover(host, chosen || null);
  if (k === 'check') return caCmdCheck(host, chosen || null, said && typeof said === 'object' ? said : null);
  if (k === 'chase') return caCmdChase(host);
  if (k === 'approve') return caCmdApprove(host);
  if (k === 'amend') return caCmdAmendMany(host, said);
  if (k === 'request') return caCmdRequest(host, said, c0);
  return false;
}
/* ---- PREPARE MY CALL, AS DRAWN (owner, 28 Nov 2026: "go with your recommendations on both") ----
   The brief is drawn at once from HaTi's own records, with no Jambo call: Still open = their asks on the table, each
   judged against the Playbook by the one judge (redlinePlan → rlpJudge: escalate = Hold, push back = Room, accept =
   Can give, nothing to measure = Read it) and said in words by the one reader (pdAskSay); Given so far = their asks we
   accepted, in any round (read RAW off the rounds and the changes, never negoInit); the call's day and time only from
   the reader's own calendar event on that contract, else left out. Trades to offer are Jambo's judgement, so they are
   asked only on a press (Suggest trades), through the box's own door. Share with a colleague = the Send screen to a
   colleague with the brief as the note; Print brief prints the card. A press on a point takes the paper to it. */
const CA_PREP_BADGE = { escalate: ['ca_prep_hold', 'red'], push: ['ca_prep_room', 'amber'], accept: ['ca_prep_give', 'green'], review: ['ca_prep_read', 'grey'] };
const CA_PREP_ORDER = { escalate: 0, push: 1, review: 2, accept: 3 };
const CA_PREP_GLUE = new Set(['of', 'the', 'a', 'an', 'and', 'or', 'to', 'in', 'on', 'at', 'by', 'for', 'with', 'from', 'av', 'och', 'i', 'på', 'till', 'för', 'med', 'från']);
function caCmdPrepAsk(c, ch){
  const clause = (typeof window.pdAskClause === 'function') ? window.pdAskClause(c, ch) : String(ch.clauseLabel || '');
  let say = ''; try { say = (typeof window.pdAskSay === 'function') ? String(window.pdAskSay(c, ch) || '') : ''; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdPrepAsk', _); say = ''; }
  if (clause && say.startsWith(clause + ': ')) say = say.slice(clause.length + 2);
  say = say.replace(/\.$/, '');
  if (!say) say = String(ch.summary || '').trim();
  return { clause, say: say ? say.charAt(0).toUpperCase() + say.slice(1) : '' };
}
/* our ask in our voice, off its own stored ops (the one cut reader, pdAskParts) */
function caCmdPrepOurs(ch){
  if (ch.changeType === 'insertClause') return _caT('ca_prep_our_new');
  if (ch.changeType === 'deleteClause') return _caT('ca_prep_our_del');
  let P = null; try { P = (typeof window.pdAskParts === 'function') ? window.pdAskParts(ch) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdPrepOurs', _); P = null; }
  const flat = t => String(t || '').replace(/\s+/g, ' ').trim();
  const cut = t => { const x = flat(t); return x.length > 80 ? x.slice(0, 79) + '…' : x; };
  const b = P ? flat(P.b) : '', a = P ? flat(P.a) : '';
  if (b && a) return _caT('ca_prep_our_swap', { a: cut(a), b: cut(b) });
  if (a) return _caT('ca_prep_our_add', { a: cut(a) });
  if (b) return _caT('ca_prep_our_cut', { b: cut(b) });
  return String(ch.summary || '').trim() || _caT('ca_prep_our_words');
}
function caCmdPrepRead(c){
  const changes = Array.isArray(c && c.changes) ? c.changes : [];
  let plan = []; try { plan = (typeof window.redlinePlan === 'function') ? window.redlinePlan(c) || [] : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdPrepRead (1)', _); plan = []; }
  const open = plan.map(p => {
    const ch = changes.find(x => x && String(x.id) === String(p.id)); if (!ch) return null;
    const A = caCmdPrepAsk(c, ch);
    let reason = ''; try { reason = (typeof window.negoReasonOf === 'function') ? String(window.negoReasonOf(ch) || '').trim() : ''; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdPrepRead (2)', _); reason = ''; }
    return { id: ch.id, clauseId: ch.clauseId || '', clause: A.clause, say: A.say, reason, why: String((p.why || [])[0] || ''), verdict: CA_PREP_BADGE[p.verdict] ? p.verdict : 'review' };
  }).filter(Boolean).sort((a, b) => CA_PREP_ORDER[a.verdict] - CA_PREP_ORDER[b.verdict]);
  /* WHAT YOU ASK OF THEM (owner, 28 Nov 2026: "needs to also show what you are asking of them not just them of you"):
     our own asks on the table, read RAW (never negoInit), each said in our voice off its own ops, sent or not yet sent
     by the same reading negoUnsentAsks makes (held back or kept = not sent; after the last hand-over = not sent) */
  const neg0 = c && c.negotiation, turnAt = (neg0 && neg0.turnAt) || null;
  const held = new Set([].concat((neg0 && neg0.holdIds) || [], (neg0 && neg0.keptIds) || []).map(String));
  const ours = changes.filter(x => x && x.authorSide === 'owner' && x.status === 'pending' && !x.withdrawn).map(ch => {
    const clause = (typeof window.pdAskClause === 'function') ? window.pdAskClause(c, ch) : String(ch.clauseLabel || '');
    const sent = !held.has(String(ch.id)) && (turnAt ? String(ch.createdAt || '') <= String(turnAt) : false);
    return { id: ch.id, clauseId: ch.clauseId || '', clause, say: caCmdPrepOurs(ch), sent };
  });
  const given = [], seen = new Set();
  const neg = c && c.negotiation;
  const take = (ch, n) => {
    if (!ch || seen.has(String(ch.id)) || ch.authorSide !== 'counterparty' || ch.status !== 'accepted') return;
    seen.add(String(ch.id));
    let P = null; try { P = (typeof window.pdAskParts === 'function') ? window.pdAskParts(ch) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:take', _); P = null; }
    const flat = t => String(t || '').replace(/\s+/g, ' ').trim();
    const A = caCmdPrepAsk(c, ch);
    /* "Notice 90 → 60 days": the change, then what it is of — the words after it on the paper, a few, to a stop */
    const ofW = P ? flat(String(P.post || '').split(/[.;:,()\n]/)[0]).split(' ').filter(Boolean).slice(0, 2) : [];
    while (ofW.length && CA_PREP_GLUE.has(ofW[ofW.length - 1].toLowerCase())) ofW.pop();   /* never a dangling "of" */
    const of = ofW.join(' ');
    const line = (P && flat(P.b) && flat(P.a)) ? `${flat(P.b)} → ${flat(P.a)}${of ? ' ' + of : ''}` : A.say;
    given.push({ clauseId: ch.clauseId || '', clause: A.clause, line, round: n || null });
  };
  for (const r of ((neg && Array.isArray(neg.rounds)) ? neg.rounds : [])) for (const ch of (r.changes || [])) take(ch, r.n);
  for (const ch of changes) take(ch, (neg && typeof neg.round === 'number') ? neg.round : 1);
  const rounds = (neg && Array.isArray(neg.rounds) ? neg.rounds.length : 0) + (changes.length ? 1 : 0);
  return { open, ours, given, rounds, call: caCmdPrepCall(c) };
}
/* the reader's own next event on this contract, today or later (js/mine.js); none = none said */
function caCmdPrepCall(c){
  const ev = (typeof window.mineList === 'function') ? window.mineList('event') : [];
  const today = (typeof todayISO === 'function') ? todayISO() : new Date().toISOString().slice(0, 10);
  return ev.filter(e => e && String(e.contractId || '') === String(c.id) && String(e.date || '') >= today)
    .sort((a, b) => (String(a.date) + String(a.start || '')).localeCompare(String(b.date) + String(b.start || '')))[0] || null;
}
function caCmdPrepWhen(ev){
  const t = Date.parse(String(ev.date || '') + 'T12:00:00Z'); if (!isFinite(t)) return '';
  const day = new Date(t).toLocaleDateString((typeof langLocale === 'function') ? langLocale() : undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  return ev.start ? `${day}, ${ev.start}` : day;
}
function caCmdPrepHtml(c, R, host){
  const who = String(c.counterparty || '').trim() || _caT('ca_cmd_them'), ref = caRef(c);
  const head = R.call ? _caT('ca_prep_head_call', { who, when: caCmdPrepWhen(R.call) }) : _caT('ca_prep_head', { who, ref });
  const sum = _caT(R.open.length === 1 ? 'ca_prep_sum_1' : 'ca_prep_sum', { n: R.open.length, m: (R.ours || []).length })
    + ' ' + (R.given.length ? _caT(R.given.length === 1 ? 'ca_prep_given_1' : R.given.length === 2 ? 'ca_prep_given_2' : 'ca_prep_given_n', { n: R.given.length }) : _caT('ca_prep_given_0'));
  const point = o => { const [w, tone] = CA_PREP_BADGE[o.verdict];
    const sub = [o.say, o.reason ? `“${o.reason}”` : '', o.why].filter(Boolean).join(' · ');
    return `<button type="button" class="ca-cmd-row is-press" data-ca-cmd-go="clause" data-cid="${_caE(c.id)}" data-clause="${_caE(o.clauseId)}" title="${_caE(sub)}">`
      + `<span class="ca-cmd-g"><b>${_caE(o.clause)}</b><small>${_caE(sub)}</small></span><span class="ca-cmd-bd is-${tone}">${_caE(_caT(w))}</span></button>`; };
  const gave = g => `<button type="button" class="ca-cmd-row is-press" data-ca-cmd-go="clause" data-cid="${_caE(c.id)}" data-clause="${_caE(g.clauseId)}">`
    + `<span class="ca-cmd-g"><b>${_caE(g.line)}</b><small>${_caE([g.clause, g.round ? _caT('ca_prep_round', { n: g.round }) : ''].filter(Boolean).join(' · '))}</small></span></button>`;
  const ours = R.ours || [];
  /* A DEAD BUTTON NEVER WEARS A LIVE ONE'S CLOTHES (Deep Check R24-4): sharing is the Send screen, which a Viewer may not
     use (openShareModal asks mayActOn), so for them it is drawn grey with the reason */
  const shareShut = typeof window.mayActOn === 'function' && !window.mayActOn(c);
  const mine = o => `<button type="button" class="ca-cmd-row is-press" data-ca-cmd-go="clause" data-cid="${_caE(c.id)}" data-clause="${_caE(o.clauseId)}" title="${_caE(o.say)}">`
    + `<span class="ca-cmd-g"><b>${_caE(o.clause)}</b><small>${_caE(o.say)}</small></span><span class="ca-cmd-bd is-${o.sent ? 'grey' : 'amber'}">${_caE(_caT(o.sent ? 'ca_prep_our_sent' : 'ca_prep_our_unsent'))}</span></button>`;
  return `<div class="ca-cmd-turn is-prep"><p><b>${_caE(head)}</b> ${_caE(sum)}</p>`
    + `<h4 class="ca-cmd-h">${_caE(_caT('ca_prep_open', { who }))}</h4>`
    + (R.open.length ? `<div class="ca-cmd-rows">${R.open.map(point).join('')}</div>` : `<p class="ca-cmd-more">${_caE(_caT('ca_prep_open_none'))}</p>`)
    + `<h4 class="ca-cmd-h">${_caE(_caT('ca_prep_ours', { who }))}</h4>`
    + (ours.length ? `<div class="ca-cmd-rows">${ours.map(mine).join('')}</div>` : `<p class="ca-cmd-more">${_caE(_caT('ca_prep_ours_none'))}</p>`)
    + `<div class="ca-cmd-two"><div><h4 class="ca-cmd-h">${_caE(_caT('ca_prep_gave'))}</h4>`
    + (R.given.length ? `<div class="ca-cmd-rows">${R.given.map(gave).join('')}</div>` : `<p class="ca-cmd-more">${_caE(_caT('ca_prep_gave_none'))}</p>`)
    + `</div><div><h4 class="ca-cmd-h">${_caE(_caT('ca_prep_trades'))}</h4><p class="ca-cmd-more">${_caE(_caT('ca_prep_trades_say'))}</p>`
    + `<button type="button" class="ca-cmd-seen" data-ca-cmd-go="trades" data-cid="${_caE(c.id)}" data-host="${_caE(host)}"${R.open.length ? '' : ` disabled title="${_caE(_caT('ca_prep_open_none'))}"`}>${_caE(_caT('ca_prep_trades_go'))}</button></div></div>`
    + `<div class="ca-cmd-bar"><button type="button" class="ca-cmd-seen" data-ca-cmd-go="prep-share" data-cid="${_caE(c.id)}"${shareShut ? ` disabled title="${_caE(_caT('viewer_reads_only'))}"` : ''}>${_caE(_caT('ca_prep_share'))}</button>`
    + `<button type="button" class="ca-cmd-seen is-ink" data-ca-cmd-go="prep-print" data-cid="${_caE(c.id)}">${_caE(_caT('ca_prep_print'))}</button></div>`
    + `<p class="ca-cmd-from">${_caE(_caT('ca_prep_from', { ref, n: R.rounds, who }))}</p></div>`;
}
/* the brief in plain words: the note a colleague receives */
function caCmdPrepText(c, R){
  const L = [caRef(c) + ' · ' + String(c.name || '') + ' · ' + String(c.counterparty || ''), '', _caT('ca_prep_open', { who: String(c.counterparty || '').trim() || _caT('ca_cmd_them') }) + ':'];
  R.open.forEach(o => L.push(`- ${o.clause}: ${o.say} [${_caT(CA_PREP_BADGE[o.verdict][0])}]${o.why ? ' ' + o.why : ''}`));
  if (!R.open.length) L.push('- ' + _caT('ca_prep_open_none'));
  L.push('', _caT('ca_prep_ours', { who: String(c.counterparty || '').trim() || _caT('ca_cmd_them') }) + ':');
  (R.ours || []).forEach(o => L.push(`- ${o.clause}: ${o.say} [${_caT(o.sent ? 'ca_prep_our_sent' : 'ca_prep_our_unsent')}]`));
  if (!(R.ours || []).length) L.push('- ' + _caT('ca_prep_ours_none'));
  L.push('', _caT('ca_prep_gave') + ':');
  R.given.forEach(g => L.push(`- ${g.line} (${[g.clause, g.round ? _caT('ca_prep_round', { n: g.round }) : ''].filter(Boolean).join(', ')})`));
  if (!R.given.length) L.push('- ' + _caT('ca_prep_gave_none'));
  return L.join('\n');
}
async function caCmdPrepare(host, c){
  if (!c) return false;
  if (c._light && typeof window.ensureFull === 'function') try { await window.ensureFull(c); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdPrepare (1)', _);}
  if (typeof window.mineLoad === 'function') try { await window.mineLoad(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdPrepare (2)', _);}
  const R = caCmdPrepRead(c);
  return caCmdSay(host, _caT('ca_prep_asked', { ref: caRef(c), who: String(c.counterparty || '').trim() || _caT('ca_cmd_them') }), caCmdPrepHtml(c, R, host),
    `${caRef(c)} · ${String(c.counterparty || '').trim()}`.replace(/ · $/, ''));
}
/* ---- APPROVE THE ONES THAT MEET OUR STANDARDS, AS DRAWN (owner, 28 Nov 2026: "go"; bulk sending allowed: "yes, allow
   bulk sending") ----
   Every agreement whose yes is the reader's to give now (approvalDecidableNow) is read whole and sorted in two: it MEETS
   when its stored Playbook check met every position AND asked every one (deviationSummary ok + complete) and no risk
   stands open on it (riskOpenOf); every other one "needs your own look", with the reason and Open. A yes the reader
   gives in an admin's stead asks a reason, so it is never in the bulk. "Approve these N" (the ticked ones) gives each
   its own yes through the one writer of that kind (approveContract / signApprovalDecide), each recorded separately;
   then Undo takes back the rule steps (approvalUndo, within its own window) and says what it could not. */
function caCmdApproveSort(R){
  const meets = [], look = [];
  for (const c of R){
    const d = (typeof window.approvalDecidableNow === 'function') ? window.approvalDecidableNow(c) : null; if (!d) continue;
    const s = (typeof window.deviationSummary === 'function') ? window.deviationSummary(c) : null;
    let risks = []; try { risks = (typeof window.riskOpenOf === 'function') ? window.riskOpenOf(c) || [] : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdApproveSort', _); risks = []; }
    const V = (c.playbook && Array.isArray(c.playbook.verdicts)) ? c.playbook.verdicts : [];
    const of = V.filter(v => v && v.status !== 'na').length, met = V.filter(v => v && v.status === 'aligned').length;
    let why = '';
    if (!s) why = _caT('ca_ap_why_unchecked');
    else if (!s.complete && s.ok) why = _caT('ca_ap_why_part');
    else if (!s.ok){ const v = V.find(x => x && (x.status === 'deviation' || x.status === 'missing'));
      why = _caT(v && v.status === 'missing' ? 'ca_ap_why_missing' : 'ca_ap_why_departs', { what: String((v && v.category) || '') }) + (s.dev + s.miss > 1 ? ' · ' + _caT('ca_ap_why_more', { n: s.dev + s.miss - 1 }) : ''); }
    else if (risks.length) why = _caT('ca_ap_why_risk', { what: String(risks[0].title || risks[0].say || '') });
    else if (d.kind === 'sa' && d.row && d.row.as === 'admin') why = _caT('ca_ap_why_admin', { who: String((d.row.req && d.row.req.approverName) || '') });
    (why ? look : meets).push({ c, d, why, met, of });
  }
  return { meets, look };
}
function caCmdApproveHtml(S, total){
  const ref = c => caRef(c), max = CA_CMD_ROWS_MAX;
  const M = S.meets.slice(0, max), L = S.look.slice(0, max);
  const lead = !total ? `<p><b>${_caE(_caT('ca_cmd_approve_none'))}</b></p>`
    : S.meets.length ? `<p><b>${_caE(_caT(total === 1 ? 'ca_ap_lead_1' : 'ca_ap_lead', { n: S.meets.length, m: total }))}</b> ${_caE(_caT('ca_ap_lead_tail'))}</p>`
    : `<p><b>${_caE(_caT('ca_ap_lead_none', { m: total }))}</b></p>`;
  const meet = x => `<label class="ca-cmd-row is-tick"><input type="checkbox" class="ca-cmd-tick" data-ca-ap-cid="${_caE(x.c.id)}" checked>`
    + `<span class="ca-cmd-g"><b>${_caE(ref(x.c) + ' · ' + String(x.c.counterparty || ''))}</b><small>${_caE([String(x.c.name || ''), _caT('ca_ap_met', { n: x.met, of: x.of }), _caT('ca_ap_nothing_flagged')].filter(Boolean).join(' · '))}</small></span>`
    + `<span class="ca-cmd-bd is-green">${_caE(_caT('ca_ap_meets'))}</span></label>`;
  /* a row that needs your own look opens WHERE ITS APPROVAL STANDS, as every approval door does (Deep Check R25-8:
     needsYouGo 'approval' → Before you sign, the approval card lit) */
  const look = x => caCmdRowHtml({ title: ref(x.c) + ' · ' + String(x.c.counterparty || ''), sub: x.why, go: 'approval', label: _caT('ca_ap_open'), data: { cid: x.c.id } }).replace(/ ›<\/button>/, '</button>');
  return `<div class="ca-cmd-turn is-approve">${lead}`
    + (M.length ? `<div class="ca-cmd-rows">${M.map(meet).join('')}</div>` : '')
    + (S.meets.length > max ? `<p class="ca-cmd-more">${_caE(_caT('ca_cmd_more', { n: S.meets.length - max }))}</p>` : '')
    + (L.length ? `<h4 class="ca-cmd-h">${_caE(_caT(S.look.length === 1 ? 'ca_ap_look_1' : 'ca_ap_look', { n: S.look.length }))}</h4><div class="ca-cmd-rows">${L.map(look).join('')}</div>` : '')
    + (S.look.length > max ? `<p class="ca-cmd-more">${_caE(_caT('ca_cmd_more', { n: S.look.length - max }))}</p>` : '')
    + (M.length ? `<div class="ca-cmd-bar" data-ca-ap-bar><button type="button" class="ca-cmd-seen is-ink" data-ca-ap-go>${_caE(_caT('ca_ap_go', { n: M.length }))}</button></div>` : '')
    + `<p class="ca-cmd-from">${_caE(_caT('ca_ap_from'))}</p></div>`;
}
async function caCmdApprove(host){
  const R = caCmdApproveRows();
  for (const c of R){ if (c._light && typeof window.ensureFull === 'function') try { await window.ensureFull(c); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdApprove', _);} }
  return caCmdSay(host, _caT('ca_cmd_t_approve'), caCmdApproveHtml(caCmdApproveSort(R), R.length), _caT('ca_ap_ctx', { n: R.length }));
}
/* each its own yes, by the one writer of its kind; what came back recorded for Undo */
async function caCmdApproveMany(ids){
  const done = [], failed = [];
  for (const id of ids){
    const c = (typeof getContract === 'function') ? getContract(id) : null; if (!c){ failed.push(id); continue; }
    try { if (typeof window.ensureFull === 'function') await window.ensureFull(c); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdApproveMany (1)', _);}
    const d = (typeof window.approvalDecidableNow === 'function') ? window.approvalDecidableNow(c) : null;
    let ok = false;
    try {
      if (d && d.kind === 'rule' && typeof window.approveContract === 'function') ok = !!(await window.approveContract(c));
      else if (d && d.kind === 'sa' && d.row && d.row.as !== 'admin' && typeof window.signApprovalDecide === 'function') ok = !!(await window.signApprovalDecide(c, d.row.req.id, 'approved', ''));
    } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdApproveMany (2)', _); ok = false; }
    (ok ? done : failed).push(ok ? { id, kind: d.kind, ruleId: d.kind === 'rule' && d.step ? d.step.ruleId : null } : id);
  }
  return { done, failed };
}
async function caCmdApproveUndo(done){
  let back = 0, kept = 0;
  for (const x of done){
    const c = (typeof getContract === 'function') ? getContract(x.id) : null;
    if (c && x.kind === 'rule' && x.ruleId != null && typeof window.approvalUndo === 'function'){ let ok = false; try { ok = !!(await window.approvalUndo(c, x.ruleId)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdApproveUndo', _); ok = false; } if (ok){ back++; x.undone = true; } else kept++; }
    else kept++;
  }
  return { back, kept };
}
/* ---- EMAIL REQUEST, AS DRAWN (owner, 28 Nov 2026: "go with your recommendations": Jambo writes it on Enter, no by-date
   unless typed, Make it shorter kept) ----
   What the agreement still waits for is HaTi's own reading — its open blanks (contractBlanksOpen) and the duties the
   other side has not done — sent as words to POST /api/ai/request with the person's own words; Jambo writes the email on
   that press, and says which of those it asks for. The card: To (their contact on it), Subject and the email, both
   editable in place, What it asks for (each with its clause and Owed), Make it shorter (Jambo again, on its press) and
   Create request (the Send screen, purpose status, the email as its note). Nothing is sent from here. */
const CA_REQ_ITEMS_MAX = 12;
function caCmdReqOwed(c){
  const out = [];
  let B = []; try { B = (typeof window.contractBlanksOpen === 'function') ? window.contractBlanksOpen(c) || [] : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdReqOwed', _); B = []; }
  for (const b of B){ const what = String(b.label || b.ph || b.key || '').trim(); if (what) out.push({ k: 'blank', what, where: String(b.section || '').trim(), why: _caT('ca_req_why_blank') }); }
  for (const o of (Array.isArray(c && c.obligations) ? c.obligations : [])){
    if (!o || o.status === 'done') continue;
    if (typeof window.obligationIsTheirs === 'function' && !window.obligationIsTheirs(o)) continue;
    const what = String(o.desc || o.title || '').trim(); if (!what) continue;
    out.push({ k: 'duty', what, where: String(o.clauseLabel || o.clause || o.ref || '').trim(), why: o.due ? _caT('ca_req_why_duty_due', { due: String(o.due).slice(0, 10) }) : _caT('ca_req_why_duty') });
  }
  return out;
}
function caCmdReqContact(c){
  const p = (Array.isArray(c && c.participants) ? c.participants : []).find(x => x && x.side === 'counterparty' && x.name);
  return String((p && p.name) || (c && c.counterpartyName) || '').trim();
}
function caCmdReqHtml(c, R, owed){
  const who = String(c.counterparty || '').trim() || _caT('ca_cmd_them'), ref = caRef(c);
  const to = R.to || caCmdReqContact(c);
  const used = (R.used || []).map(i => owed[i]).filter(Boolean);
  const row = x => caCmdRowHtml({ title: x.what, sub: [x.where, x.why].filter(Boolean).join(' · '), badge: _caT('ca_req_owed'), tone: 'amber' });
  return `<div class="ca-cmd-turn is-req" data-cid="${_caE(c.id)}"><p><b>${_caE(_caT('ca_req_lead', { who }))}</b> ${_caE(_caT('ca_req_lead_tail'))}</p>`
    + `<div class="ca-req-fld"><span class="ca-req-l">${_caE(_caT('ca_req_to'))}</span><span class="ca-req-v">${to ? `${_caE(to)}, ${_caE(who)} <small>${_caE(_caT('ca_req_to_from', { ref }))}</small>`
      : `${_caE(who)} <small>${_caE(_caT('ca_req_to_none'))}</small>`}</span></div>`
    + `<label class="ca-req-fld"><span class="ca-req-l">${_caE(_caT('ca_req_subject'))}</span><input type="text" class="ca-req-subj" value="${_caE(R.subject || '')}" aria-label="${_caE(_caT('ca_req_subject'))}"></label>`
    + `<textarea class="ca-req-body" rows="9" aria-label="${_caE(_caT('ca_req_email'))}">${_caE(R.body || '')}</textarea>`
    + `<h4 class="ca-cmd-h">${_caE(_caT('ca_req_asks'))}</h4>`
    + (used.length ? `<div class="ca-cmd-rows">${used.map(row).join('')}</div>` : `<p class="ca-cmd-more">${_caE(_caT(owed.length ? 'ca_req_asks_typed' : 'ca_req_asks_none'))}</p>`)
    + `<div class="ca-cmd-bar"><button type="button" class="ca-cmd-seen" data-ca-req-short>${_caE(_caT('ca_req_shorter'))}</button>`
    + `<button type="button" class="ca-cmd-seen is-ink" data-ca-req-go>${_caE(_caT('ca_req_create'))}</button></div>`
    + `<p class="ca-cmd-from">${_caE(_caT('ca_req_from', { ref, who }))}</p></div>`;
}
async function caCmdReqDraft(c, said, owed, shorter){
  if (typeof api !== 'function') return { error: _caT('ca_req_failed') };
  try {
    return await api('ai/request', 'POST', { contractId: c.id, said, items: owed.slice(0, CA_REQ_ITEMS_MAX).map(x => ({ what: x.what, where: x.where })), ...(shorter ? { shorter } : {}) });
  } catch (e){ return { error: String((e && e.message) || _caT('ca_req_failed')) }; }
}
async function caCmdRequest(host, said, c){
  const q = _caT('ca_cmd_lead_request') + ' ' + (said || '');
  if (!c) return caCmdSay(host, q, caCmdTurnHtml(_caT('ca_cmd_request_none'), []));
  if (c._light && typeof window.ensureFull === 'function') try { await window.ensureFull(c); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdRequest', _);}
  const owed = caCmdReqOwed(c);
  const busy = `<div class="ca-cmd-turn is-req is-busy"><p class="ca-cmd-more">${typeof window.busyHtml === 'function' ? window.busyHtml(_caT('ca_req_writing')) : _caE(_caT('ca_req_writing'))}</p></div>`;
  caCmdSay(host, q, busy, `${caRef(c)} · ${String(c.counterparty || '').trim()}`.replace(/ · $/, ''));
  const H = (typeof window.ai !== 'undefined' && window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
  const turn = H.length ? H[H.length - 1] : null;
  const R = await caCmdReqDraft(c, said, owed, null);
  const html = (R && R.body) ? caCmdReqHtml(c, R, owed)
    : `<div class="ca-cmd-turn is-req"><p>${_caE(_caT(R && R.needsKey ? 'ca_req_nokey' : 'ca_req_failed'))}</p>${R && R.error && !R.needsKey ? `<p class="ca-cmd-more">${_caE(R.error)}</p>` : ''}</div>`;
  if (turn){ turn.text = html; turn._req = { said, owed, to: (R && R.to) || '', subject: (R && R.subject) || '', body: (R && R.body) || '', used: (R && R.used) || [] }; }
  if (host === 'ig' && typeof window.renderIntelDock === 'function') window.renderIntelDock();
  else if (typeof window.renderAIFeed === 'function') window.renderAIFeed();
  return true;
}
/* ---- CHASE EVERYONE, AS DRAWN (owner, 28 Nov 2026: "go with your recommendations"; bulk allowed) ----
   Everyone who owes the reader something, four kinds, each read off HaTi's own record: the other side's answer to a
   round we handed them (negWhoseMove 'them', since the hand-over), their signature (out with them for signing), a
   colleague's approval the reader is waiting on (a rule step someone else decides, since it was asked), a duty they
   owe late or due soon (caCmdChaseRows). A reminder for each, HaTi's own words from a short pattern; a duty's words go
   with it (POST …/chase note) and are edited in place; the others travel as HaTi's own reminder (the link sent again,
   reshareToLastRecipient; the approver reminded, POST …/rule-remind), said so on the row. Late ones start ticked.
   "Send N reminders" sends the ticked, each by its own door and recorded on its contract, and says per row what went. */
const CA_CHASE_LATE = 7;
function caCmdChaseAll(){
  const out = [];
  const may = !(typeof canEdit === 'function' && !canEdit());
  if (!may) return out;
  const days = iso => { const t = Date.parse(String(iso || '')); return isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 864e5)) : null; };
  const first = n => String(n || '').trim().split(/\s+/)[0] || '';
  const contact = c => { const p = (Array.isArray(c.participants) ? c.participants : []).find(x => x && x.side === 'counterparty' && x.name); return String((p && p.name) || c.counterpartyName || '').trim(); };
  for (const c of _caCmdBook()){
    if (!c || c.status === 'Signed' || c.status === 'Declined' || c.status === 'Executed') continue;
    if (typeof window.obChaseShutKey === 'function' && window.obChaseShutKey(c)) continue;   /* on hold: nobody is chased (FE17-5) */
    let move = null; try { move = (typeof window.negWhoseMove === 'function') ? window.negWhoseMove(c) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdChaseAll (1)', _); move = null; }
    if (move && move.k === 'them'){
      const sign = move.why === 'handover';
      const d = days(c.negotiation && c.negotiation.turnAt);
      out.push({ c, kind: sign ? 'sign' : 'round', who: String(c.counterparty || '').trim(), d, late: d != null && d >= CA_CHASE_LATE,
        what: sign ? _caT('ca_ch_w_sign') : _caT('ca_ch_w_round'), words: '', fixed: true });
    }
    let ap = null; try { ap = (typeof window.approvalState === 'function') ? window.approvalState(c) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdChaseAll (2)', _); ap = null; }
    const next = ap && ap.required && !ap.ok ? ap.next : null;
    /* THE STEP IS THE NAMED APPROVER'S (owner, 28 Nov 2026: "go"): an admin may stand in on any step, but the step is
       still its approver's to answer, so an admin is shown it to chase unless the step names the admin themself */
    const me = (typeof currentUser === 'function') ? currentUser() : null;
    const named = a => !!(a && me) && (a.kind === 'member' ? (a.id != null && a.id !== '' ? String(a.id) === String(me.id) || (typeof window.awayCovers === 'function' && window.awayCovers(me, a.id)) : a.name === me.name) : a.role === me.role);
    const mine = !!(next && !next.sa && named(next.approver));
    if (next && !next.sa && !mine){
      let ask = null; try { ask = (typeof window.askOpenFor === 'function') ? window.askOpenFor(c, 'rule', next.ruleId) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdChaseAll (3)', _); ask = null; }
      const d = days(ask && ask.at);
      const who = (typeof window.approverLabelOf === 'function') ? String(window.approverLabelOf(next.approver) || '') : '';
      out.push({ c, kind: 'approval', who, d, late: d != null && d >= CA_CHASE_LATE, what: _caT('ca_ch_w_approval'),
        words: '', fixed: true });
    }
    /* A NAMED PERSON'S YES BEFORE SIGNING, asked and waiting on someone else: reminded by the request's own notice
       (signApprovalNotify 'remind'; the route lets its asker or an admin send it, once a day) */
    let sa = null; try { sa = (typeof window.signApprovalStateOf === 'function') ? window.signApprovalStateOf(c) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdChaseAll (4)', _); sa = null; }
    for (const r of ((sa && !sa.started && sa.rows) || [])){
      if (!r || r.status !== 'pending' || !r.req) continue;
      if (me && r.req.approverId != null && String(r.req.approverId) === String(me.id)) continue;   /* it is the reader's own yes */
      if (!(me && (me.role === 'admin' || (r.req.askedBy && String(r.req.askedBy.id) === String(me.id))))) continue;
      const d = days(r.req.askedAt);
      out.push({ c, kind: 'sa', req: r.req, who: String(r.need.approverName || r.req.approverName || '').trim() || _caT('sa_admins'), d, late: d != null && d >= CA_CHASE_LATE,
        what: _caT('ca_ch_w_sa'), words: '', fixed: true });
    }
    /* THEIR SIGNATURE INSIDE HaTi: signing has begun and the route waits on their signer (not a hand-over, said above) */
    if (!(move && move.why === 'handover')){
      let open = []; try { open = (typeof window.signingLocked === 'function' && window.signingLocked(c) && typeof window.signOpenRows === 'function') ? window.signOpenRows(c) : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdChaseAll (5)', _); open = []; }
      if (open.some(x => x && x.party === 'counterparty')){
        const plan = (typeof window.signerPlan === 'function') ? window.signerPlan(c) : [];
        const at = plan.map(x => x && x.signed && (x.signedAt || x.at)).filter(Boolean).sort().pop();
        const d = days(at);
        out.push({ c, kind: 'sign', who: String(c.counterparty || '').trim(), d, late: d != null && d >= CA_CHASE_LATE, what: _caT('ca_ch_w_sign'), words: '', fixed: true });
      }
    }
  }
  const duties = caCmdChaseRows(null, true);
  out.later = duties.later || 0;
  for (const { c, o, d } of duties){
    const where = String(o.clauseLabel || o.clause || '').trim(), desc = String(o.desc || o.title || '').trim();
    if (d == null){
      out.push({ c, o, kind: 'duty', who: String(c.counterparty || '').trim(), d: null, nodue: true, late: false, what: [desc, where].filter(Boolean).join(', '),
        words: _caT('ca_ch_say_duty_nodue', { name: first(contact(c)) || _caT('ca_ch_there'), what: desc ? desc.charAt(0).toLowerCase() + desc.slice(1) : '', where: where ? ' (' + where + ')' : '' }) });
      continue;
    }
    out.push({ c, o, kind: 'duty', who: String(c.counterparty || '').trim(), d: d < 0 ? -d : d, overdue: d < 0, late: d < 0,
      what: [desc, where].filter(Boolean).join(', '),
      words: _caT(d < 0 ? 'ca_ch_say_duty_late' : 'ca_ch_say_duty', { name: first(contact(c)) || _caT('ca_ch_there'), what: desc ? desc.charAt(0).toLowerCase() + desc.slice(1) : '',
        where: where ? ' (' + where + ')' : '', due: caCmdDaySaid(String(o.due || '').slice(0, 10)) }) });
  }
  const later = out.later;
  const sorted = out.sort((a, b) => (b.late - a.late) || ((b.d || 0) - (a.d || 0)));
  sorted.later = later;
  return sorted;
}
function caCmdChaseWhen(r){
  if (r.nodue) return _caT('ca_ch_nodue');
  if (r.d == null) return '';
  if (r.kind === 'duty') return r.overdue ? _caT('ca_ch_late', { n: r.d }) : _caT('ca_ch_due', { n: r.d });
  return _caT(r.d === 1 ? 'ca_ch_waits_1' : 'ca_ch_waits', { n: r.d });
}
function caCmdChaseHtml(R){
  const max = CA_CMD_ROWS_MAX * 2, shown = R.slice(0, max), late = R.filter(r => r.late).length;
  const lead = R.length ? `<p><b>${_caE(_caT(R.length === 1 ? (late ? 'ca_ch_lead_1_late' : 'ca_ch_lead_1') : late === 1 ? 'ca_ch_lead_l1' : late ? 'ca_ch_lead' : 'ca_ch_lead_l0', { n: R.length, l: late }))}</b> ${_caE(_caT('ca_ch_lead_tail'))}</p>`
    : `<p><b>${_caE(_caT('ca_ch_none'))}</b></p>`;
  const row = (r, i) => `<label class="ca-cmd-row is-tick is-chase"><input type="checkbox" class="ca-cmd-tick" data-ca-ch="${i}"${r.late ? ' checked' : ''}>`
    + `<span class="ca-cmd-g"><b>${_caE([r.who, caRef(r.c)].filter(Boolean).join(' · '))}</b><small>${_caE(r.what)}</small>`
    + (r.fixed ? `<small class="ca-ch-how">${_caE(_caT('ca_ch_fixed_' + r.kind, { who: r.who || _caT('ca_cmd_them') }))}</small>`
      : `<textarea class="ca-ch-say" rows="4" data-ca-ch-say="${i}" aria-label="${_caE(_caT('ca_ch_words'))}">${_caE(r.words)}</textarea>`)
    + `</span>${caCmdChaseWhen(r) ? `<span class="ca-cmd-bd is-${r.late ? 'amber' : 'grey'}" data-ca-ch-bd="${i}">${_caE(caCmdChaseWhen(r))}</span>` : `<span data-ca-ch-bd="${i}" hidden></span>`}</label>`;
  return `<div class="ca-cmd-turn is-chase">${lead}`
    + (shown.length ? `<div class="ca-cmd-rows">${shown.map(row).join('')}</div>` : '')
    + (R.length > max ? `<p class="ca-cmd-more">${_caE(_caT('ca_cmd_more', { n: R.length - max }))}</p>` : '')
    + (R.later ? `<p class="ca-cmd-more">${_caE(_caT(R.later === 1 ? 'ca_ch_later_1' : 'ca_ch_later', { n: R.later, days: CA_CHASE_DAYS }))}</p>` : '')
    + (shown.length ? `<div class="ca-cmd-bar" data-ca-ch-bar><button type="button" class="ca-cmd-seen is-ink" data-ca-ch-go${late ? '' : ' disabled'}>${_caE(_caT(late === 1 ? 'ca_ch_go_1' : 'ca_ch_go', { n: late }))}</button></div>` : '')
    + `<p class="ca-cmd-from">${_caE(_caT('ca_ch_from'))}</p></div>`;
}
async function caCmdChase(host){
  const R = caCmdChaseAll();
  const said = caCmdSay(host, _caT('ca_cmd_t_chase'), caCmdChaseHtml(R), _caT('ca_ch_ctx'));
  const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
  const m = H.length ? H[H.length - 1] : null; if (m) m._chase = R;
  return said;
}
/* one reminder, by its own door; what came back, in words */
async function caCmdChaseOne(r, words){
  const c = r.c;
  try {
    if (r.kind === 'duty'){
      if (typeof api !== 'function') return { ok: false, why: _caT('ca_ch_no_server') };
      const out = await api('contracts/' + encodeURIComponent(c.id) + '/chase', 'POST', { obligationId: r.o.id, note: String(words || '').trim() });
      if (out && out.ok === false && out.reason === 'no-address') return { ok: false, why: _caT('ca_ch_no_address') };
      /* the route stamped the duty and wrote History once it went (R9-15): the page's copy takes the very same */
      if (out && out.emailSent && (out.stamp || out.trailLine)){
        if (out.stamp) Object.assign(r.o, out.stamp);
        if (out.trailLine && typeof logAudit === 'function') logAudit(c, out.trailLine.action || 'Obligation', out.trailLine.detail);
        if (typeof persist === 'function') persist(c);
      }
      return (out && (out.emailSent || out.outbox)) ? { ok: true } : { ok: false, why: _caT('ca_ch_not_sent') };
    }
    if (r.kind === 'sa'){
      /* the request's own reminder door (signApprovalRemind: the server's notice, recorded on the request, said) */
      if (typeof window.signApprovalRemind !== 'function') return { ok: false, why: _caT('ca_ch_not_sent') };
      const live = (Array.isArray(c.signApprovals) ? c.signApprovals : []).find(x => x && x.id === r.req.id);
      const before = (live && Array.isArray(live.reminded)) ? live.reminded.length : 0;
      await window.signApprovalRemind(c, r.req.id);
      const after = (live && Array.isArray(live.reminded)) ? live.reminded.length : 0;
      return after > before ? { ok: true } : { ok: false, why: _caT('ca_ch_not_sent') };
    }
    if (r.kind === 'approval'){
      if (typeof api !== 'function') return { ok: false, why: _caT('ca_ch_no_server') };
      await api('contracts/' + encodeURIComponent(c.id) + '/rule-remind', 'POST', {});
      return { ok: true };
    }
    if (typeof window.reshareToLastRecipient !== 'function') return { ok: false, why: _caT('ca_ch_not_sent') };
    if (c._light && typeof window.ensureFull === 'function') await window.ensureFull(c);
    const out = await window.reshareToLastRecipient(c);
    return (out && (out.delivered || out.quiet)) ? { ok: true } : { ok: false, why: _caT('ca_ch_not_sent') };
  } catch (e){ return { ok: false, why: String((e && e.message) || _caT('ca_ch_not_sent')) }; }
}
/* ---- HANDOVER PACK, AS DRAWN (owner, 28 Nov 2026: "go with your recommendations": no team name, the browser's print
   for the PDF, the duties already on the contract) ----
   For the team that will run an agreement: Who does what (the contract's own duties, We or They, when, its clause;
   none recorded = said, with a door to its Duties page), Key dates (start, end, the notice day off the end and its
   notice days), Contacts (theirs on the agreement, ours = its owner), To (colleagues the reader chooses, each greyed
   with the reason if they cannot open it), Print or save as PDF, Send to N colleagues — each through the one hand-off
   (caPassSend: their bell, tracked until answered, recorded on the contract). No AI call. */
function caCmdHandRead(c){
  const theirs = o => (typeof window.obligationIsTheirs === 'function') ? !!window.obligationIsTheirs(o) : String(o.party) === 'theirs';
  const duties = (Array.isArray(c.obligations) ? c.obligations : []).filter(o => o && o.status !== 'done' && String(o.desc || o.title || '').trim())
    .map(o => ({ we: !theirs(o), what: String(o.desc || o.title || '').trim(), due: String(o.due || '').slice(0, 10), every: String(o.recurrence || o.every || '').trim(), where: String(o.clauseLabel || o.clause || '').trim() }))
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const F = c.fields || {};
  let end = ''; try { end = String(((typeof window.effectiveExpiry === 'function') ? window.effectiveExpiry(c) : '') || c.expiry || '').slice(0, 10); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdHandRead', _); end = String(c.expiry || '').slice(0, 10); }
  const start = String(c.effectiveDate || F.effDate || '').slice(0, 10);
  const nd = Number(F.noticeDays) || 0;
  let notice = '';
  if (end && nd > 0){ const t = Date.parse(end + 'T12:00:00Z'); if (isFinite(t)) notice = new Date(t - nd * 864e5).toISOString().slice(0, 10); }
  const P = Array.isArray(c.participants) ? c.participants : [];
  const theirC = P.filter(p => p && p.side === 'counterparty' && p.name).map(p => String(p.name));
  if (!theirC.length && c.counterpartyName) theirC.push(String(c.counterpartyName));
  const ours = [c.owner && c.owner.name].concat(P.filter(p => p && p.side !== 'counterparty' && p.name).map(p => String(p.name))).filter(Boolean);
  return { duties, start, end, notice, nd, theirC, ours: Array.from(new Set(ours)) };
}
function caCmdHandHtml(c, H, to){
  const who = String(c.counterparty || '').trim() || _caT('ca_cmd_them'), ref = caRef(c);
  const signed = c.status === 'Signed' || c.status === 'Executed';
  const head = _caT('ca_ho_head', { ref }) + (signed && c.signedAt ? ' · ' + _caT('ca_ho_signed', { when: String(c.signedAt) }) : ' · ' + String(c.status || ''));
  const duty = d => `<div class="ca-cmd-row"><span class="ca-cmd-bd is-${d.we ? 'steel' : 'violet'} ca-ho-side">${_caE(_caT(d.we ? 'ca_ho_we' : 'ca_ho_they'))}</span>`
    + `<span class="ca-cmd-g"><b>${_caE(d.what)}</b><small>${_caE([d.every, d.due ? _caT('ca_ho_by', { when: caCmdDaySaid(d.due) }) : '', d.where].filter(Boolean).join(' · '))}</small></span></div>`;
  const dates = [H.start ? _caT('ca_ho_starts', { when: caCmdDaySaid(H.start) }) : '', H.end ? _caT('ca_ho_ends', { when: caCmdDaySaid(H.end) }) : '',
    H.notice ? _caT('ca_ho_notice', { when: caCmdDaySaid(H.notice), n: H.nd }) : ''].filter(Boolean);
  const chosen = (to || []).map((p, i) => `<span class="ca-ho-to">${_caE(p.name)}<button type="button" class="ca-ho-x" data-ca-ho-drop="${i}" aria-label="${_caE(_caT('ca_ho_drop', { who: p.name }))}">${typeof icon === 'function' ? icon('x', 'w-3 h-3') : ''}</button></span>`).join('');
  return `<div class="ca-cmd-turn is-hand" data-cid="${_caE(c.id)}"><p><b>${_caE(head)}</b> · ${_caE(who)}</p>`
    + `<h4 class="ca-cmd-h">${_caE(_caT('ca_ho_duties'))}</h4>`
    + (H.duties.length ? `<div class="ca-cmd-rows">${H.duties.map(duty).join('')}</div>`
      : `<p class="ca-cmd-more">${_caE(_caT('ca_ho_duties_none'))} <button type="button" class="ca-cmd-go" data-ca-cmd-go="duties" data-cid="${_caE(c.id)}">${_caE(_caT('ca_ho_duties_go'))}</button></p>`)
    + `<div class="ca-cmd-two"><div><h4 class="ca-cmd-h">${_caE(_caT('ca_ho_dates'))}</h4><p class="ca-cmd-more">${_caE(dates.length ? dates.join(' · ') : _caT('ca_ho_dates_none'))}</p></div>`
    + `<div><h4 class="ca-cmd-h">${_caE(_caT('ca_ho_contacts'))}</h4><p class="ca-cmd-more">${_caE([H.theirC.length ? who + ': ' + H.theirC.join(', ') : '', H.ours.length ? _caT('ca_ho_ours') + ': ' + H.ours.join(', ') : ''].filter(Boolean).join(' · ') || _caT('ca_ho_contacts_none'))}</p></div></div>`
    + `<h4 class="ca-cmd-h">${_caE(_caT('ca_ho_to'))}</h4><div class="ca-ho-tos">${chosen}<button type="button" class="ca-cmd-go" data-ca-ho-add>${_caE(_caT('ca_ho_add'))}</button></div>`
    + `<div class="ca-ho-pick" data-ca-ho-pick hidden></div>`
    + `<div class="ca-cmd-bar" data-ca-ho-bar><button type="button" class="ca-cmd-seen" data-ca-cmd-go="ho-print" data-cid="${_caE(c.id)}">${_caE(_caT('ca_ho_print'))}</button>`
    + `<button type="button" class="ca-cmd-seen is-ink" data-ca-ho-go${(to || []).length ? '' : ` disabled title="${_caE(_caT('ca_ho_to_first'))}"`}>${_caE(_caT((to || []).length === 1 ? 'ca_ho_send_1' : 'ca_ho_send', { n: (to || []).length }))}</button></div>`
    + `<p class="ca-cmd-from">${_caE(_caT('ca_ho_from', { ref }))}</p></div>`;
}
/* the pack in plain words: what each colleague receives with the hand-off */
function caCmdHandText(c, H){
  const L = [_caT('ca_ho_head', { ref: caRef(c) }) + ' · ' + String(c.name || '') + ' · ' + String(c.counterparty || ''), '', _caT('ca_ho_duties') + ':'];
  H.duties.forEach(d => L.push(`- ${_caT(d.we ? 'ca_ho_we' : 'ca_ho_they')}: ${d.what}${d.due ? ' (' + _caT('ca_ho_by', { when: caCmdDaySaid(d.due) }) + ')' : ''}${d.where ? ' · ' + d.where : ''}`));
  if (!H.duties.length) L.push('- ' + _caT('ca_ho_duties_none'));
  const dates = [H.start ? _caT('ca_ho_starts', { when: caCmdDaySaid(H.start) }) : '', H.end ? _caT('ca_ho_ends', { when: caCmdDaySaid(H.end) }) : '', H.notice ? _caT('ca_ho_notice', { when: caCmdDaySaid(H.notice), n: H.nd }) : ''].filter(Boolean);
  L.push('', _caT('ca_ho_dates') + ': ' + (dates.join(' · ') || _caT('ca_ho_dates_none')));
  if (H.theirC.length || H.ours.length) L.push(_caT('ca_ho_contacts') + ': ' + [H.theirC.join(', '), H.ours.join(', ')].filter(Boolean).join(' · '));
  return L.join('\n').slice(0, 1800);
}
function caCmdHandTurn(cid){
  const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
  return H.slice().reverse().find(x => x && x._hand && String(x._hand.cid) === String(cid)) || null;
}
async function caCmdHandover(host, c){
  if (!c) return false;
  if (c._light && typeof window.ensureFull === 'function') try { await window.ensureFull(c); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdHandover', _);}
  const H = caCmdHandRead(c);
  const said = caCmdSay(host, _caT('ca_ho_asked', { ref: caRef(c) }), caCmdHandHtml(c, H, []), `${caRef(c)} · ${String(c.counterparty || '').trim()}`.replace(/ · $/, ''));
  const A = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
  const m = A.length ? A[A.length - 1] : null; if (m) m._hand = { cid: c.id, to: [] };
  return said;
}
/* the floated colleague list closes on a press outside it or Esc (a list is never left standing over the page) */
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  const caHoPickShut = () => document.querySelectorAll('[data-ca-ho-pick]:not([hidden])').forEach(x => { x.hidden = true; });
  document.addEventListener('pointerdown', e => { if (!(e.target && e.target.closest && e.target.closest('[data-ca-ho-pick], [data-ca-ho-add]'))) caHoPickShut(); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') caHoPickShut(); });
}
/* ---- CHECK AGAINST, AS DRAWN (owner, 28 Nov 2026: "go with your recommendations") ----
   Choosing the Notebook document asks Jambo ONCE (POST /api/ai/check: the stored contract against the document, behind
   their walls); the answer is kept in this browser for that contract and document (CA_CHECK_KEY) and drawn again for
   free until the contract or the document changes, with Check again. The card: a ring "7 of 12 … met", the table
   (what the document asks · what the contract says · Met / Partly / Missing), a Redline on a row that falls short (the
   clause editor on that clause with the wording carried, Apply · Discard, nothing filed until File: ceOfferCarried),
   Draft the N redlines (each filed through the one funnel as the reader's own UNSENT redline, nothing sent), Show on
   the paper, the source line. */
const CA_CHECK_KEY = 'hati.v1.jamboChecks';
const CA_CHECK_TONE = { met: 'green', partly: 'amber', missing: 'red' };
function caCmdCheckStampOf(c, d){ return [String((c && (c.version || c.updatedAt || c.lastAction)) || ''), String((d && (d.updatedAt || d.checkedAt || d.version)) || '')].join('|'); }
function caCmdCheckKept(c, d){
  let all = {}; try { all = JSON.parse(localStorage.getItem(CA_CHECK_KEY) || '{}') || {}; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdCheckKept', _); all = {}; }
  const k = String(c.id) + '|' + String(d.id), hit = all[k];
  return (hit && hit.stamp === caCmdCheckStampOf(c, d) && hit.res) ? hit : null;
}
function caCmdCheckKeep(c, d, res){
  let all = {}; try { all = JSON.parse(localStorage.getItem(CA_CHECK_KEY) || '{}') || {}; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdCheckKeep (1)', _); all = {}; }
  all[String(c.id) + '|' + String(d.id)] = { stamp: caCmdCheckStampOf(c, d), at: new Date().toISOString(), res };
  const keys = Object.keys(all); if (keys.length > 40) keys.sort((a, b) => String(all[a].at).localeCompare(String(all[b].at))).slice(0, keys.length - 40).forEach(x => delete all[x]);
  try { localStorage.setItem(CA_CHECK_KEY, JSON.stringify(all)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdCheckKeep (2)', _);}
}
function caCmdCheckRing(met, of){
  const r = 15, C = 2 * Math.PI * r, f = of ? met / of : 0;
  return `<svg class="ca-ck-ring" width="44" height="44" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="${r}" fill="none" stroke="var(--color-divider)" stroke-width="5"/>`
    + `<circle cx="18" cy="18" r="${r}" fill="none" stroke="var(--st-green-fg)" stroke-width="5" stroke-dasharray="${(f * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 18 18)"/></svg>`;
}
function caCmdCheckHtml(c, d, K){
  const R = (K && K.res) || {}, rows = Array.isArray(R.rows) ? R.rows : [];
  const met = rows.filter(r => r.status === 'met').length, partly = rows.filter(r => r.status === 'partly').length, missing = rows.filter(r => r.status === 'missing').length;
  const gaps = rows.filter(r => r.status !== 'met' && r.fix);
  /* a signed contract draws no Redline press (owner, 2 Dec 2026); the reading stands */
  const frozen = !!(c && typeof negoWordingFrozen === 'function' && negoWordingFrozen(c));
  const row = (r, i) => `<tr><td><b>${_caE(r.asks)}</b>${r.ref ? `<small>${_caE(r.ref)}</small>` : ''}</td>`
    + `<td>${r.says ? `<q>${_caE(r.says)}</q>` : `<span class="ca-ck-none">${_caE(_caT('ca_ck_says_none'))}</span>`}${r.clause ? `<small>${_caE(_caT('ca_ck_clause', { n: r.clause }))}</small>` : ''}</td>`
    + `<td><span class="ca-cmd-bd is-${CA_CHECK_TONE[r.status] || 'grey'}">${_caE(_caT('ca_ck_st_' + r.status))}</span></td>`
    + `<td>${r.status !== 'met' && r.fix && !frozen ? `<button type="button" class="ca-cmd-go" data-ca-ck-red="${i}"${r.clause ? '' : ` disabled title="${_caE(_caT('ca_ck_no_clause'))}"`}>${_caE(_caT('ca_ck_redline'))}</button>` : ''}</td></tr>`;
  const cut = [R.contractCut ? _caT('ca_ck_cut_contract') : '', R.docCut ? _caT('ca_ck_cut_doc') : ''].filter(Boolean).join(' ');
  return `<div class="ca-cmd-turn is-check" data-cid="${_caE(c.id)}" data-doc="${_caE(d.id)}">`
    + `<div class="ca-ck-head">${caCmdCheckRing(met, rows.length)}<div><b>${_caE(_caT('ca_ck_lead', { n: met, of: rows.length, kind: R.kind || _caT('ca_ck_kind') }))}</b>`
    + `<small>${_caE([String(d.name || ''), partly ? _caT('ca_ck_partly_n', { n: partly }) : '', missing ? _caT('ca_ck_missing_n', { n: missing }) : ''].filter(Boolean).join(' · '))}</small></div></div>`
    + `<div class="ca-ck-scroll"><table class="ca-ck-t"><thead><tr><th>${_caE(_caT('ca_ck_h_asks'))}</th><th>${_caE(_caT('ca_ck_h_says'))}</th><th>${_caE(_caT('ca_ck_h_status'))}</th><th></th></tr></thead>`
    + `<tbody>${rows.map(row).join('')}</tbody></table></div>`
    + (cut ? `<p class="ca-cmd-more">${_caE(cut)}</p>` : '')
    + `<div class="ca-cmd-bar" data-ca-ck-bar><button type="button" class="ca-cmd-seen" data-ca-ck-show>${_caE(_caT('ca_ck_show'))}</button>`
    + (gaps.length && !frozen ? `<button type="button" class="ca-cmd-seen is-ink" data-ca-ck-draft>${_caE(_caT(gaps.length === 1 ? 'ca_ck_draft_1' : 'ca_ck_draft', { n: gaps.length }))}</button>` : '') + `</div>`
    + `<p class="ca-cmd-from">${_caE(_caT('ca_ck_from', { ref: caRef(c), doc: String(d.name || ''), when: K && K.at ? caCmdWhenSaid(K.at) : '' }))} <button type="button" class="ca-cmd-go" data-ca-ck-again>${_caE(_caT('ca_ck_again'))}</button></p></div>`;
}
async function caCmdCheck(host, c, d, again){
  if (!c || !d) return false;
  const q = _caT('ca_cmd_q_check', { ref: caRef(c), doc: String(d.name || '') });
  const kept = again ? null : caCmdCheckKept(c, d);
  if (kept) return caCmdSay(host, q, caCmdCheckHtml(c, d, kept), `${caRef(c)} · ${String(d.name || '')}`);
  caCmdSay(host, q, `<div class="ca-cmd-turn is-check is-busy"><p class="ca-cmd-more">${typeof window.busyHtml === 'function' ? window.busyHtml(_caT('ca_ck_reading', { doc: String(d.name || '') })) : _caE(_caT('ca_ck_reading', { doc: String(d.name || '') }))}</p></div>`, `${caRef(c)} · ${String(d.name || '')}`);
  const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
  const turn = H.length ? H[H.length - 1] : null;
  let res = null, err = '';
  try { res = (typeof api === 'function') ? await api('ai/check', 'POST', { contractId: c.id, docId: d.id }) : null; } catch (e){ err = String((e && e.message) || ''); }
  let html;
  if (res && Array.isArray(res.rows)){ caCmdCheckKeep(c, d, res); html = caCmdCheckHtml(c, d, { res, at: new Date().toISOString() }); if (turn) turn._check = { cid: c.id, doc: d.id, res }; }
  else html = `<div class="ca-cmd-turn is-check"><p>${_caE(_caT(/key|configured/i.test(err) ? 'ca_req_nokey' : 'ca_ck_failed'))}</p>${err ? `<p class="ca-cmd-more">${_caE(err)}</p>` : ''}</div>`;
  if (turn) turn.text = html;
  if (host === 'ig' && typeof window.renderIntelDock === 'function') window.renderIntelDock();
  else if (typeof window.renderAIFeed === 'function') window.renderAIFeed();
  return true;
}
/* one gap as the reader's own unsent redline, through the one funnel; a clause the paper has not got is added */
async function caCmdCheckFile(c, d, r){
  const author = (typeof currentUser === 'function' && currentUser() && currentUser().name) || 'This workspace';
  const note = _caT('ca_ck_note', { doc: String(d.name || ''), ref: r.ref || r.asks });
  let cl = null; try { cl = (r.clause && typeof window.negoClauseByRef === 'function') ? window.negoClauseByRef(c, r.clause, { init: true }) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdCheckFile (1)', _); cl = null; }
  if (cl && typeof window.negoEditClause === 'function'){
    let f = null; try { f = (typeof window.pbPlaceAt === 'function') ? window.pbPlaceAt(String(cl.bodyHtml || ''), r.clause, r.fix, r.add !== false) || window.pbPlaceAt(String(cl.bodyHtml || ''), r.clause, r.fix, true) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdCheckFile (2)', _); f = null; }
    if (!f || !f.html) return null;
    return await window.negoEditClause(c, cl.clauseId, f.html, { side: 'owner', author, note, refusalQuiet: true });
  }
  if (typeof window.negoAddNamedClause !== 'function') return null;
  const list = (typeof window.negoClauseList === 'function') ? window.negoClauseList(c) : [];
  const boiler = x => /\b(signed for|in witness|witnesseth)\b|signature:\s/i.test(String((x && (x.text || x.headingText)) || ''));
  let after = null; for (const x of list){ if (boiler(x)) break; after = x.clauseId; }
  const body = (typeof window.textToRich === 'function') ? window.textToRich(r.fix) : `<p>${_caE(r.fix)}</p>`;
  const bag = { side: 'owner', author, note, summary: note, refusalQuiet: true };
  return await window.negoAddNamedClause(c, { headingText: String(r.asks || '').slice(0, 80), bodyHtml: body, afterClauseId: after }, bag);
}
/* ---- AMEND MANY, AS DRAWN (owner, 28 Nov 2026: "go with your recommendations") ----
   The sentence becomes, in one Jambo call (POST /api/ai/amend-plan), the yes-or-no question and the ONE wording; the
   signed agreements the Amend door is open on (caCmdAmendRows) are read with Discover's own engine (POST /api/ai/column,
   answers kept, so asking again is free), in batches with Stop, at most CA_AMN_MAX — the rest COUNTED and said. A
   contract whose answer says it needs the change is Drafted; one Jambo marks a concern on, or whose wording could not
   tell, needs the reader's own look (its own Amend question, pd2AmAskOpen). Change the wording edits the one wording;
   Create N amendments makes each ticked one an ordinary draft amendment (createAmendment, the wording as an added
   clause), each with its own approval and signing, nothing sent. */
const CA_AMN_MAX = 100, CA_AMN_BATCH = 10;
function caCmdAmnTurn(){ const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : []; return H.slice().reverse().find(x => x && x._amn) || null; }
function caCmdAmnHtml(A){
  const P = A.plan || {}, rows = A.rows || [], max = CA_CMD_ROWS_MAX;
  if (A.state === 'plan') return `<div class="ca-cmd-turn is-amn"><p class="ca-cmd-more">${typeof window.busyHtml === 'function' ? window.busyHtml(_caT('ca_amn_planning')) : _caE(_caT('ca_amn_planning'))}</p></div>`;
  if (A.state === 'fail') return `<div class="ca-cmd-turn is-amn"><p>${_caE(A.err || _caT('ca_amn_failed'))}</p></div>`;
  if (A.state === 'read') return `<div class="ca-cmd-turn is-amn"><p><b>${_caE(_caT('ca_amn_reading', { n: A.done || 0, of: A.of || 0 }))}</b></p><p class="ca-cmd-more">${_caE(P.question || '')}</p>`
    + `<div class="ca-cmd-bar"><button type="button" class="ca-cmd-seen" data-ca-amn-stop>${_caE(_caT('ca_amn_stop'))}</button></div></div>`;
  const drafted = rows.filter(r => r.kind === 'draft'), look = rows.filter(r => r.kind === 'look');
  const lead = rows.length ? _caT(look.length ? 'ca_amn_lead' : 'ca_amn_lead_l0', { n: rows.length, found: P.found || '', read: A.read || 0, d: drafted.length, l: look.length })
    : _caT('ca_amn_none', { found: P.found || '', read: A.read || 0 });
  const row = (r, i) => {
    const made = r.made ? `<button type="button" class="ca-cmd-go" data-ca-cmd-go="open" data-cid="${_caE(r.made)}">${_caE(_caT('ca_amn_open_new'))}</button>` : '';
    const badge = r.made ? `<span class="ca-cmd-bd is-green">${_caE(_caT('ca_amn_created'))}</span>` : r.kind === 'draft' ? `<span class="ca-cmd-bd is-green">${_caE(_caT('ca_amn_drafted'))}</span>` : `<span class="ca-cmd-bd is-amber">${_caE(_caT('ca_amn_look'))}</span>`;
    const sub = [String(r.c.name || ''), r.why || ''].filter(Boolean).join(' · ');
    return `<label class="ca-cmd-row is-tick"><input type="checkbox" class="ca-cmd-tick" data-ca-amn="${i}"${r.kind === 'draft' && !r.made ? ' checked' : ''}${r.made ? ' disabled' : ''}>`
      + `<span class="ca-cmd-g"><b>${_caE(caRef(r.c) + ' · ' + String(r.c.counterparty || ''))}</b><small>${_caE(sub)}</small></span>${badge}${made}`
      + (r.kind === 'look' && !r.made ? `<button type="button" class="ca-cmd-go" data-ca-cmd-go="amend" data-cid="${_caE(r.c.id)}" data-say="${_caE(A.said || '')}">${_caE(_caT('ca_ap_open'))}</button>` : '') + `</label>`;
  };
  const ticked = drafted.filter(r => !r.made).length;
  return `<div class="ca-cmd-turn is-amn"><p><b>${_caE(lead)}</b></p>`
    + (rows.length ? `<h4 class="ca-cmd-h">${_caE(_caT('ca_amn_wording'))}${(A.prop || A.changed) ? ` <span class="ca-cmd-bd is-violet">${_caE(_caT('ca_amn_rw_badge'))}</span>` : ''}</h4>`
      + (A.editing ? `<textarea class="ca-amn-words" rows="5" data-ca-amn-words aria-label="${_caE(_caT('ca_amn_wording'))}">${_caE(P.wording || '')}</textarea>`
        : A.prop ? `<p class="ca-amn-q is-diff">${typeof window.diffHtml === 'function' ? window.diffHtml(A.prop.was, A.prop.now) : _caE(A.prop.now)}</p>`
          + `<div class="ca-cmd-bar ca-amn-rw"><button type="button" class="ca-amn-undo" data-ca-amn-rw-undo>${_caE(_caT('ca_amn_rw_undo'))}</button><button type="button" class="ca-cmd-seen" data-ca-amn-rw-keep>${_caE(_caT('ca_amn_rw_keep'))}</button></div>`
        : `<p class="ca-amn-q">“${_caE(P.wording || '')}”</p>`)
      + (A.busy ? `<p class="ca-cmd-more">${typeof window.busyHtml === 'function' ? window.busyHtml(_caT('ca_amn_rw_busy')) : _caE(_caT('ca_amn_rw_busy'))}</p>` : '')
      + (A.say ? `<p class="ca-cmd-said">${_caE(A.say)}</p>` : '')
      + `<h4 class="ca-cmd-h">${_caE(_caT('ca_amn_list'))}</h4><div class="ca-cmd-rows">${rows.slice(0, max * 2).map(row).join('')}</div>`
      + (rows.length > max * 2 ? `<p class="ca-cmd-more">${_caE(_caT('ca_cmd_more', { n: rows.length - max * 2 }))}</p>` : '') : '')
    + (A.capped ? `<p class="ca-cmd-more">${_caE(_caT('ca_amn_capped', { n: A.capped, max: CA_AMN_MAX }))}</p>` : '')
    + (A.stopped ? `<p class="ca-cmd-more">${_caE(_caT('ca_amn_stopped', { n: A.read || 0, of: A.of || 0 }))}</p>` : '')
    + (A.said2 ? `<p class="ca-cmd-said">${_caE(A.said2)}</p>` : '')
    + (rows.length ? `<div class="ca-cmd-bar" data-ca-amn-bar><button type="button" class="ca-cmd-seen" data-ca-amn-edit>${_caE(_caT(A.editing ? 'ca_amn_edit_done' : 'ca_amn_edit'))}</button>`
      + `<button type="button" class="ca-cmd-seen is-ink" data-ca-amn-go${ticked && !A.prop && !A.busy ? '' : ' disabled'}${A.prop ? ` title="${_caE(_caT('ca_amn_rw_first'))}"` : ''}>${_caE(_caT(ticked === 1 ? 'ca_amn_go_1' : 'ca_amn_go', { n: ticked }))}</button></div>` : '')
    + `<p class="ca-cmd-from">${_caE(_caT('ca_amn_from', { n: A.read || 0 }))}</p></div>`;
}
function caCmdAmnPaint(m, host){
  m.text = caCmdAmnHtml(m._amn);
  if (host === 'ig' && typeof window.renderIntelDock === 'function') window.renderIntelDock();
  else if (typeof window.renderAIFeed === 'function') window.renderAIFeed();
  caCmdAmnPhSync();
}
/* TOLD HOW TO CHANGE THE WORDING (owner's pick, 28 Nov 2026, "the Legora + Stripe way", as drawn): no new box. While
   the Amend many card is the newest answer (and something on it is still to make), Jambo's own box says "Tell Jambo how
   to change the wording…" (caCmdAmnPhSync) and what is typed there (caCmdTyped, every box) goes to ONE Jambo call
   (POST /api/ai/amend-plan {reword}) — the wording only, the agreements not read again. The answer comes back into the
   card as marked changes (diffHtml) with a soft badge, Keep and Undo; nothing is used until Keep, so Create waits
   (grey, its reason on it). An ask about WHICH agreements is said back: start the command again. */
function caCmdAmnAskable(){
  const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
  for (let i = H.length - 1; i >= 0; i--){
    const m = H[i]; if (!m) continue;
    if (m.role === 'user' && m._amnAsk) continue;
    const A = m._amn;
    if (!A || A.state !== 'done' || A.busy || A.editing || !Array.isArray(A.rows) || !A.rows.some(r => !r.made)) return null;
    return m;
  }
  return null;
}
const CA_AMN_PH_IDS = ['igd-input', 'jl-q', 'ai-input', 'st-jb-q'];
function caCmdAmnPhSync(){
  if (typeof document === 'undefined') return;
  const on = !!caCmdAmnAskable(), ph = _caT('ca_amn_ph');
  for (const id of CA_AMN_PH_IDS){
    const el = document.getElementById(id); if (!el) continue;
    if (on){ if (el.placeholder !== ph){ if (el.dataset.amnPh == null) el.dataset.amnPh = el.placeholder || ''; el.placeholder = ph; } }
    else if (el.dataset.amnPh != null){ if (el.placeholder === ph) el.placeholder = el.dataset.amnPh; delete el.dataset.amnPh; }
  }
}
async function caCmdAmnReword(m, ask, host){
  const A = m._amn, h = A.host || host || caCmdHostOf(null);
  if (h === 'ig' && window.intel && Array.isArray(window.intel.history)) window.intel.history.push({ role: 'user', text: ask, _amnAsk: true });
  else if (typeof window.aiPush === 'function'){ window.aiPush('user', { text: _caE(ask), raw: ask }); const H = window.ai.history; H[H.length - 1]._amnAsk = true; }
  A.busy = true; A.say = ''; A.prop = null;
  caCmdAmnPaint(m, h);
  let r = null, err = '';
  try { r = await api('ai/amend-plan', 'POST', { reword: { wording: (A.plan && A.plan.wording) || '', ask, heading: (A.plan && A.plan.heading) || '', said: A.said || '' } }); }
  catch (e){ err = String((e && e.message) || ''); }
  A.busy = false;
  if (r && r.scope) A.say = _caT('ca_amn_rw_scope');
  else if (r && r.wording && r.wording !== (A.plan && A.plan.wording)) A.prop = { was: A.plan.wording, now: r.wording, ask };
  else if (r && r.wording) A.say = _caT('ca_amn_rw_same');
  else A.say = /key|configured/i.test(err) ? _caT('ca_req_nokey') : (err || _caT('ca_amn_rw_fail'));
  caCmdAmnPaint(m, h);
  return true;
}
async function caCmdAmendMany(host, said){
  const q = _caT('ca_cmd_lead_amend') + ' ' + (said || '');
  caCmdSay(host, q, caCmdAmnHtml({ state: 'plan' }), _caT('ca_ch_ctx'));
  const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
  const m = H.length ? H[H.length - 1] : null; if (!m) return false;
  m._amn = { state: 'plan', said: String(said || ''), host };
  let P = null, err = '';
  try { P = (typeof api === 'function') ? await api('ai/amend-plan', 'POST', { said }) : null; } catch (e){ err = String((e && e.message) || ''); }
  if (!P || !P.question){ Object.assign(m._amn, { state: 'fail', err: /key|configured/i.test(err) ? _caT('ca_req_nokey') : (err || _caT('ca_amn_failed')) }); caCmdAmnPaint(m, host); return true; }
  const all = caCmdAmendRows(null), books = all.slice(0, CA_AMN_MAX);
  Object.assign(m._amn, { state: 'read', plan: P, of: books.length, done: 0, read: 0, rows: [], capped: all.length > books.length ? all.length - books.length : 0 });
  caCmdAmnPaint(m, host);
  const needYes = P.needs === 'yes';
  for (let i = 0; i < books.length && !m._amn.stop; i += CA_AMN_BATCH){
    const batch = books.slice(i, i + CA_AMN_BATCH);
    let r = null; try { r = await api('ai/column', 'POST', { question: P.question, ids: batch.map(c => c.id) }); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdAmendMany', _); r = null; }
    const ans = (r && r.answers) || {};
    for (const c of batch){
      const a = ans[c.id];
      m._amn.read++;
      if (!a || a.noWording || typeof a.yes !== 'boolean'){ m._amn.rows.push({ c, kind: 'look', why: _caT('ca_amn_why_unread') }); continue; }
      if (a.yes !== needYes) continue;
      if (a.tone === 'concern') m._amn.rows.push({ c, kind: 'look', why: String(a.why || a.detail || '').slice(0, 140) || _caT('ca_amn_why_concern') });
      else m._amn.rows.push({ c, kind: 'draft', why: '' });
    }
    m._amn.done = Math.min(books.length, i + batch.length);
    if (!m._amn.stop) caCmdAmnPaint(m, host);
  }
  m._amn.stopped = !!m._amn.stop && m._amn.read < books.length;
  m._amn.state = 'done';
  caCmdAmnPaint(m, host);
  return true;
}
/* each ticked agreement its own draft amendment, the one wording as an added clause */
function caCmdAmnCreate(A, idxs){
  let made = 0, held = 0;
  for (const i of idxs){
    const r = A.rows[i]; if (!r || r.made) continue;
    let out = null;
    try { out = (typeof window.createAmendment === 'function') ? window.createAmendment(r.c, { relation: 'amendment', skeleton: true, kind: 'terms', note: A.said || '',
      items: [{ op: 'insert', clauseLabel: (A.plan && A.plan.heading) || '', clauseNumber: '', signed: '', amended: (A.plan && A.plan.wording) || '' }] }) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caCmdAmnCreate', _); out = null; }
    if (out && out.contract){ r.made = out.contract.id; made++; } else held++;
  }
  return { made, held };
}
/* the two LEAD commands, finished in words: read before anything else in every box (caAskAnywhere, jlAsk, intelAsk) */
function caCmdTyped(text, host){
  const t = String(text || '').trim();
  /* A VIEWER TYPES NO ACT (Deep Check R1-5): the commands typed in words skip the "/" list, so the same wall is asked
     here — one plain line and Ask an admin, never Jambo's busy turn ending in the server's refusal */
  if (typeof canEdit === 'function' && !canEdit() && caCmdTypedWrite(t)){ caCmdViewerWall(); return true; }
  /* "what's changed since Monday" / "in the last 30 days" / "/changed 30": What's changed for that period, in any box */
  { const p = caCmdChgPeriodOf(t); if (p != null){ caCmdChanged(host || caCmdHostOf(null), p, t); return true; } }
  /* while the Amend many card is the newest answer, the box tells Jambo how to change its wording ("/" stays a command) */
  if (t && t[0] !== '/'){ const m = caCmdAmnAskable(); if (m){ caCmdAmnReword(m, t, host); return true; } }
  /* "/prepare MK-402" typed whole and Enter: the brief, as chosen from the list */
  { const m = /^\/(\S+)\s+(\S+)\s*$/.exec(t);
    for (const k of ['prepare', 'handover']) if (m && m[1].toLowerCase() === caCmdWord(k).slice(1).toLowerCase()){
      const c = caCmdRefOf(m[2]); if (c){ Promise.resolve(caCmdAct(k, host || caCmdHostOf(null), '', c)).catch(err => globalThis.hatiQuiet?.('copilotacts:caCmdTyped (1)', err)); return true; } } }
  /* "/request MK-402 what we need" (the one "/" list's Email request, finished in words) */
  { const m = /^\/(\S+)\s+(\S+)\s+([\s\S]+)$/.exec(t);
    if (m && m[1].toLowerCase() === caCmdWord('request').slice(1).toLowerCase()){
      const c = caCmdRefOf(m[2]); if (c){ Promise.resolve(caCmdAct('request', host || caCmdHostOf(null), m[3].trim(), c)).catch(err => globalThis.hatiQuiet?.('copilotacts:caCmdTyped (2)', err)); return true; } } }
  for (const k of ['amend', 'request']){
    const leads = [_caT('ca_cmd_lead_' + k), k === 'amend' ? 'Amend many:' : 'Email request:'];
    for (const L of leads){
      if (L && t.toLowerCase().startsWith(String(L).toLowerCase())){
        const said = t.slice(String(L).length).trim(); if (!said) return false;
        Promise.resolve(caCmdAct(k, host || caCmdHostOf(null), said)).catch(err => globalThis.hatiQuiet?.('copilotacts:caCmdTyped (3)', err)); return true;
      }
    }
  }
  return false;
}
/* the typed command a Viewer may not run: a write command named by its "/" word, or Amend many / Email request led in words */
function caCmdTypedWrite(t){
  const low = String(t || '').trim().toLowerCase(); if (!low) return false;
  const m = /^\/(\S+)/.exec(low);
  if (m) return CA_CMDS.some(x => x.write && caCmdWord(x.k).slice(1).toLowerCase() === m[1]);
  return ['amend', 'request'].some(k => [_caT('ca_cmd_lead_' + k), k === 'amend' ? 'Amend many:' : 'Email request:']
    .some(L => L && low.startsWith(String(L).toLowerCase())));
}
function caCmdViewerWall(){
  if (typeof toast !== 'function') return;
  const W = draftWallSay();
  toast(_caT('viewer_reads_only'), 'warn', { action: { label: W.ask, onClick(){ Promise.resolve(draftWallSend()).catch(err => globalThis.hatiQuiet?.('copilotacts:onClick (2)', err)); } } });
}
/* each row's door, delegated once (the rows are drawn in moved turns) */
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !document._caCmdWired){
  document._caCmdWired = true;
  /* A REDRAW KEEPS YOUR WORDS: the email edited in place is kept on its turn, so a repaint draws it as typed */
  document.addEventListener('input', e => {
    const t = e.target;
    if (t && t.classList && t.classList.contains('ca-ch-say')){
      const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
      const m = H.slice().reverse().find(x => x && Array.isArray(x._chase)); const r = m && m._chase[Number(t.getAttribute('data-ca-ch-say'))];
      if (r){ r.words = t.value; m.text = caCmdChaseHtml(m._chase); }
      return;
    }
    if (!t || !t.classList || !(t.classList.contains('ca-req-subj') || t.classList.contains('ca-req-body'))) return;
    const turn = t.closest('.ca-cmd-turn'), cid = turn && turn.getAttribute('data-cid');
    const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
    const m = H.slice().reverse().find(x => x && x._req && String(x.text || '').includes(`data-cid="${cid}"`));
    const c = cid && typeof getContract === 'function' ? getContract(cid) : null; if (!m || !c) return;
    m._req[t.classList.contains('ca-req-subj') ? 'subject' : 'body'] = t.value;
    m.text = caCmdReqHtml(c, m._req, m._req.owed || []);
  });
  /* the button's number follows the ticks; none ticked, nothing to approve */
  document.addEventListener('change', e => {
    const t = e.target;
    if (t && t.hasAttribute && t.hasAttribute('data-ca-chg-day')){
      const v = String(t.value || ''); const m = caCmdChgTurn(); if (!m || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
      m._chg.period = v; m._chg.picking = false; caCmdChgRepaint(m); return; } if (!t || !t.classList || !t.classList.contains('ca-cmd-tick')) return;
    const turn = t.closest('.ca-cmd-turn');
    const ch = turn && turn.querySelector('[data-ca-ch-go]');
    if (ch){ const n = turn.querySelectorAll('[data-ca-ch]:checked:not(:disabled)').length; ch.textContent = _caT(n === 1 ? 'ca_ch_go_1' : 'ca_ch_go', { n }); ch.disabled = !n; return; }
    const amg = turn && turn.querySelector('[data-ca-amn-go]');
    if (amg){ const n = turn.querySelectorAll('[data-ca-amn]:checked:not(:disabled)').length; amg.textContent = _caT(n === 1 ? 'ca_amn_go_1' : 'ca_amn_go', { n }); amg.disabled = !n; return; }
    const go = turn && turn.querySelector('[data-ca-ap-go]'); if (!go) return;
    const n = turn.querySelectorAll('.ca-cmd-tick:checked').length;
    go.textContent = _caT('ca_ap_go', { n }); go.disabled = !n;
  });
  document.addEventListener('click', async e => {
    /* Amend many: Stop, Change the wording, Create N amendments */
    const am = e.target && e.target.closest ? e.target.closest('[data-ca-amn-stop], [data-ca-amn-edit], [data-ca-amn-go], [data-ca-amn-rw-keep], [data-ca-amn-rw-undo]') : null;
    if (am){ e.preventDefault(); if (am.disabled) return;
      const m = caCmdAmnTurn(); if (!m) return; const A = m._amn;
      if (am.hasAttribute('data-ca-amn-rw-keep')){ if (A.prop){ A.plan.wording = A.prop.now; A.changed = true; A.prop = null; } caCmdAmnPaint(m, A.host); return; }
      if (am.hasAttribute('data-ca-amn-rw-undo')){ A.prop = null; caCmdAmnPaint(m, A.host); return; }
      if (am.hasAttribute('data-ca-amn-stop')){ A.stop = true; am.disabled = true; return; }
      if (am.hasAttribute('data-ca-amn-edit')){
        A.prop = null; A.say = '';
        if (A.editing){ const t = am.closest('.ca-cmd-turn').querySelector('[data-ca-amn-words]'); if (t && t.value.trim()) A.plan.wording = t.value.trim(); }
        A.editing = !A.editing; caCmdAmnPaint(m, A.host); return; }
      const turn = am.closest('.ca-cmd-turn');
      if (A.editing){ const t = turn.querySelector('[data-ca-amn-words]'); if (t && t.value.trim()) A.plan.wording = t.value.trim(); A.editing = false; }
      const idxs = [...turn.querySelectorAll('[data-ca-amn]:checked:not(:disabled)')].map(n => Number(n.getAttribute('data-ca-amn')));
      if (!idxs.length) return;
      if (typeof window.mayActOn === 'function' && !window.mayActOn(A.rows[idxs[0]].c)){ if (typeof toast === 'function') toast(_caT('ca_amn_viewer'), 'warn'); return; }
      const r = caCmdAmnCreate(A, idxs);
      A.said2 = _caT(r.held ? 'ca_amn_made_some' : 'ca_amn_made', { n: r.made, h: r.held });
      caCmdAmnPaint(m, A.host); return; }
    /* Check against: a row's Redline (the editor, wording carried), Draft the N redlines (unsent, each through the
       funnel), Show on the paper, Check again */
    const ck = e.target && e.target.closest ? e.target.closest('[data-ca-ck-red], [data-ca-ck-draft], [data-ca-ck-show], [data-ca-ck-again]') : null;
    if (ck){ e.preventDefault(); if (ck.disabled) return;
      const turn = ck.closest('.ca-cmd-turn'), cid = turn && turn.getAttribute('data-cid'), did = turn && turn.getAttribute('data-doc');
      const c = cid && typeof getContract === 'function' ? getContract(cid) : null;
      const d = caCmdNbDocs().find(x => String(x.id) === String(did)) || { id: did, name: '' };
      if (!c) return;
      const K = caCmdCheckKept(c, d) || (() => { const H = (window.ai && window.ai.history) || []; const m = H.slice().reverse().find(x => x && x._check && x._check.cid === cid && x._check.doc === did); return m ? { res: m._check.res } : null; })();
      const rows = (K && K.res && K.res.rows) || [];
      if (ck.hasAttribute('data-ca-ck-again')){ Promise.resolve(caCmdCheck(caCmdHostOf(null), c, d, true)).catch(err => globalThis.hatiQuiet?.('copilotacts:load (4)', err)); return; }
      if (ck.hasAttribute('data-ca-ck-show')){
        const first = rows.find(r => r.status !== 'met' && r.clause);
        const on = typeof window.pdContract === 'function' ? window.pdContract() : null;
        if (!(on && String(on.id) === String(c.id)) && typeof window.roomHomeLand === 'function'){ window.roomHomeLand(c.id, { open: true }); await new Promise(r => setTimeout(r, 400)); }
        if (first && typeof window.negoClauseByRef === 'function' && typeof window.pdGlGoTo === 'function'){ const cl = window.negoClauseByRef(c, first.clause); if (cl) try { window.pdGlGoTo(cl.clauseId); } catch (_){ globalThis.hatiQuiet?.('copilotacts:load (5)', _);} }
        return;
      }
      if (ck.hasAttribute('data-ca-ck-red')){
        const r = rows[Number(ck.getAttribute('data-ca-ck-red'))]; if (!r || !r.clause) return;
        if (c._light && typeof window.ensureFull === 'function') await window.ensureFull(c);
        const cl = typeof window.negoClauseByRef === 'function' ? window.negoClauseByRef(c, r.clause, { init: true }) : null;
        if (!cl){ if (typeof toast === 'function') toast(_caT('ca_ck_no_clause'), 'warn'); return; }
        if (typeof window.rlWithEditorDoor === 'function') window.rlWithEditorDoor(c, door => door.open(cl.clauseId, { carry: { ref: r.clause, words: r.fix, add: r.add !== false, from: String(d.name || '') + (r.ref ? ' ' + r.ref : '') } }));
        return;
      }
      const bar = ck.closest('[data-ca-ck-bar]'), gaps = rows.filter(r => r.status !== 'met' && r.fix);
      if (c._light && typeof window.ensureFull === 'function') await window.ensureFull(c);
      ck.disabled = true; ck.innerHTML = typeof window.busyHtml === 'function' ? window.busyHtml(_caT('ca_ck_drafting', { n: gaps.length })) : _caE(_caT('ca_ck_drafting', { n: gaps.length }));
      /* one gap, one filing, and a rule's refusal (the desk, a signature) said ONCE on this line — never a red box
         per gap (Deep Check R13-2, 30 Nov 2026); caCmdCheckFile hushes each */
      let made = 0, held = 0, whyNot = '';
      for (const r of gaps){ let ch = null; try { ch = await caCmdCheckFile(c, d, r); } catch (_){ globalThis.hatiQuiet?.('copilotacts:load (6)', _); ch = null; }
        if (ch) made++; else { held++; if (!whyNot && window.negoLastRefusal) whyNot = String(window.negoLastRefusal); } }
      if (made && typeof window.persist === 'function') try { await window.persist(c); } catch (_){ globalThis.hatiQuiet?.('copilotacts:load (7)', _);}
      bar.innerHTML = `<span class="ca-cmd-said">${_caE(_caT(held ? 'ca_ck_drafted_some' : 'ca_ck_drafted', { n: made, h: held }) + (held && whyNot ? ' — ' + whyNot : ''))}</span>`
        + (made ? `<button type="button" class="ca-cmd-go" data-ca-cmd-go="open" data-cid="${_caE(c.id)}">${_caE(_caT('ca_ck_see_redlines'))}</button>` : '');
      return; }
    /* Handover pack: + add (colleagues who may open it), × drops one, Send to N colleagues (the one hand-off each) */
    const ho = e.target && e.target.closest ? e.target.closest('[data-ca-ho-add], [data-ca-ho-pick-id], [data-ca-ho-drop], [data-ca-ho-go]') : null;
    if (ho){ e.preventDefault(); if (ho.disabled) return;
      const turn = ho.closest('.ca-cmd-turn'), cid = turn && turn.getAttribute('data-cid');
      const c = cid && typeof getContract === 'function' ? getContract(cid) : null; const m = caCmdHandTurn(cid); if (!c || !m) return;
      const redraw = () => { m.text = caCmdHandHtml(c, caCmdHandRead(c), m._hand.to); turn.outerHTML = m.text; };
      if (ho.hasAttribute('data-ca-ho-add')){
        const pick = turn.querySelector('[data-ca-ho-pick]'); if (!pick) return;
        if (!pick.hidden){ pick.hidden = true; return; }
        const P = (typeof window.caPeopleFor === 'function' ? window.caPeopleFor(c) : []).filter(p => p.kind === 'colleague' && !m._hand.to.some(t => t.id === p.id));
        pick.innerHTML = P.length ? P.map(p => `<button type="button" class="ca-cmd-row is-press" data-ca-ho-pick-id="${_caE(p.id)}"${p.why ? ` disabled title="${_caE(p.why)}"` : ''}><span class="ca-cmd-g"><b>${_caE(p.name)}</b><small>${_caE(p.why || p.sub || '')}</small></span></button>`).join('')
          : `<p class="ca-cmd-more">${_caE(_caT('ca_ho_nobody'))}</p>`;
        pick.hidden = false;
        /* THE LIST STANDS OVER EVERYTHING (owner, 28 Nov 2026: "the drop down of contacts scrolls behind the main
           message"): floated at the To row's width by the one helper, never cut by the card or the panel's scroller */
        if (typeof window.popListFloat === 'function') window.popListFloat(pick, turn.querySelector('.ca-ho-tos') || ho);
        return;
      }
      if (ho.hasAttribute('data-ca-ho-pick-id')){
        const p = (typeof window.caPeopleFor === 'function' ? window.caPeopleFor(c) : []).find(x => x.id === ho.getAttribute('data-ca-ho-pick-id'));
        if (p && !p.why) m._hand.to.push({ id: p.id, name: p.name }); redraw(); return;
      }
      if (ho.hasAttribute('data-ca-ho-drop')){ m._hand.to.splice(Number(ho.getAttribute('data-ca-ho-drop')), 1); redraw(); return; }
      const bar = ho.closest('[data-ca-ho-bar]'), to = m._hand.to.slice(); if (!to.length) return;
      ho.disabled = true; ho.innerHTML = typeof window.busyHtml === 'function' ? window.busyHtml(_caT('ca_ho_sending', { n: to.length })) : _caE(_caT('ca_ho_sending', { n: to.length }));
      const note = caCmdHandText(c, caCmdHandRead(c)), lines = [];
      for (const p of to){ const r = await caPassSend(c, p, note, { door: 'jambo', fromJambo: true, what: 'handover' }); lines.push(r.said || ''); }
      bar.innerHTML = `<span class="ca-cmd-said">${_caE(lines.filter(Boolean).join(' '))}</span>`;
      return; }
    /* Send N reminders: the ticked, each by its own door; each row then says what went */
    const chGo = e.target && e.target.closest ? e.target.closest('[data-ca-ch-go]') : null;
    if (chGo){ e.preventDefault(); if (chGo.disabled) return;
      const turn = chGo.closest('.ca-cmd-turn'), bar = chGo.closest('[data-ca-ch-bar]');
      const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
      const m = H.slice().reverse().find(x => x && Array.isArray(x._chase)); const R = (m && m._chase) || [];
      const picks = turn ? [...turn.querySelectorAll('[data-ca-ch]:checked:not(:disabled)')].map(n => Number(n.getAttribute('data-ca-ch'))) : [];
      if (!picks.length) return;
      chGo.disabled = true; chGo.innerHTML = typeof window.busyHtml === 'function' ? window.busyHtml(_caT('ca_ch_sending', { n: picks.length })) : _caE(_caT('ca_ch_sending', { n: picks.length }));
      let sent = 0, failed = 0;
      for (const i of picks){
        const r = R[i]; if (!r) continue;
        const box = turn.querySelector(`[data-ca-ch-say="${i}"]`);
        const res = await caCmdChaseOne(r, box ? box.value : r.words);
        const bd = turn.querySelector(`[data-ca-ch-bd="${i}"]`), tick = turn.querySelector(`[data-ca-ch="${i}"]`);
        if (bd){ bd.textContent = res.ok ? _caT('ca_ch_sent') : _caT('ca_ch_failed'); bd.className = 'ca-cmd-bd is-' + (res.ok ? 'green' : 'red'); bd.hidden = false; if (!res.ok) bd.title = res.why || ''; }
        if (tick) tick.disabled = true; if (box) box.readOnly = true;
        res.ok ? sent++ : failed++;
      }
      bar.innerHTML = `<span class="ca-cmd-said">${_caE(_caT(failed ? 'ca_ch_done_some' : 'ca_ch_done', { n: sent, f: failed }))}</span>`;
      return; }
    /* Approve these N: the ticked ones, each its own yes; then the bar says what was done, with Undo */
    const apGo = e.target && e.target.closest ? e.target.closest('[data-ca-ap-go]') : null;
    if (apGo){ e.preventDefault(); if (apGo.disabled) return;
      const turn = apGo.closest('.ca-cmd-turn'), bar = apGo.closest('[data-ca-ap-bar]');
      const ids = turn ? [...turn.querySelectorAll('.ca-cmd-tick:checked:not(:disabled)')].map(n => n.getAttribute('data-ca-ap-cid')) : [];
      if (!ids.length) return;
      apGo.disabled = true; turn.querySelectorAll('.ca-cmd-tick').forEach(n => { n.disabled = true; });
      const busy = typeof window.busyHtml === 'function' ? window.busyHtml(_caT('ca_ap_going', { n: ids.length })) : _caE(_caT('ca_ap_going', { n: ids.length }));
      apGo.innerHTML = busy;
      const r = await caCmdApproveMany(ids);
      turn._apDone = r.done;
      r.done.forEach(x => { const row = turn.querySelector(`[data-ca-ap-cid="${CSS.escape(String(x.id))}"]`); const bd = row && row.closest('.ca-cmd-row') && row.closest('.ca-cmd-row').querySelector('.ca-cmd-bd'); if (bd) bd.textContent = _caT('ca_ap_approved'); });
      bar.innerHTML = `<span class="ca-cmd-said">${_caE(_caT(r.failed.length ? 'ca_ap_done_some' : 'ca_ap_done', { n: r.done.length, f: r.failed.length }))}</span>`
        + (r.done.some(x => x.kind === 'rule') ? `<button type="button" class="ca-cmd-seen" data-ca-ap-undo>${_caE(_caT('ca_ap_undo'))}</button>` : '');
      return; }
    const apUndo = e.target && e.target.closest ? e.target.closest('[data-ca-ap-undo]') : null;
    if (apUndo){ e.preventDefault(); if (apUndo.disabled) return;
      const turn = apUndo.closest('.ca-cmd-turn'), bar = apUndo.closest('[data-ca-ap-bar]');
      apUndo.disabled = true;
      const u = await caCmdApproveUndo((turn && turn._apDone) || []);
      ((turn && turn._apDone) || []).filter(x => x.undone).forEach(x => { const t = turn.querySelector(`[data-ca-ap-cid="${CSS.escape(String(x.id))}"]`), row = t && t.closest('.ca-cmd-row');
        const bd = row && row.querySelector('.ca-cmd-bd'); if (bd) bd.textContent = _caT('ca_ap_meets'); if (t){ t.disabled = false; } });
      /* what was taken back may be approved again from the same card */
      const again = turn ? turn.querySelectorAll('.ca-cmd-tick:not(:disabled):checked').length : 0;
      bar.innerHTML = `<span class="ca-cmd-said">${_caE(_caT(u.kept ? 'ca_ap_undone_some' : 'ca_ap_undone', { n: u.back, k: u.kept }))}</span>`
        + (again ? `<button type="button" class="ca-cmd-seen is-ink" data-ca-ap-go>${_caE(_caT('ca_ap_go', { n: again }))}</button>` : '');
      return; }
    /* Email request: Make it shorter (Jambo again, on its press) and Create request (the Send screen with the email) */
    const rq = e.target && e.target.closest ? e.target.closest('[data-ca-req-short], [data-ca-req-go]') : null;
    if (rq){ e.preventDefault(); if (rq.disabled) return;
      const turn = rq.closest('.ca-cmd-turn'), cid = turn && turn.getAttribute('data-cid');
      const c = cid && typeof getContract === 'function' ? getContract(cid) : null; if (!c) return;
      const subj = turn.querySelector('.ca-req-subj'), body = turn.querySelector('.ca-req-body');
      if (rq.hasAttribute('data-ca-req-go')){
        if (typeof window.openShareModal !== 'function') return;
        const note = String((body && body.value) || '').trim(), sub = String((subj && subj.value) || '').trim();
        await window.openShareModal(c, { purpose: 'status' });
        for (let i = 0; i < 40; i++){ const n = document.getElementById('sh-summary'); if (n){ n.value = note; try { n.dispatchEvent(new Event('input', { bubbles: true })); } catch (_){ globalThis.hatiQuiet?.('copilotacts:load (8)', _);} break; } await new Promise(r => setTimeout(r, 50)); }
        /* the subject goes into the letter's own subject box, where the sender may change it (shareSubjectTyped) */
        for (let i = 0; sub && i < 40; i++){ const n = document.getElementById('sh-lt-subject'); if (n && !n.readOnly){ n.value = sub; try { n.dispatchEvent(new Event('input', { bubbles: true })); } catch (_){ globalThis.hatiQuiet?.('copilotacts:load (9)', _);} break; } await new Promise(r => setTimeout(r, 50)); }
        return;
      }
      const H = (window.ai && Array.isArray(window.ai.history)) ? window.ai.history : [];
      const m = H.slice().reverse().find(x => x && x._req && String(x.text || '').includes(`data-cid="${cid}"`));
      const owed = (m && m._req && m._req.owed) || caCmdReqOwed(c), said = (m && m._req && m._req.said) || '';
      const was = rq.textContent; rq.disabled = true; rq.innerHTML = typeof window.busyHtml === 'function' ? window.busyHtml(_caT('ca_req_shortening')) : _caE(_caT('ca_req_shortening'));
      const R = await caCmdReqDraft(c, said, owed, { subject: (subj && subj.value) || '', body: (body && body.value) || '' });
      rq.disabled = false; rq.textContent = was;
      if (!(R && R.body)){ if (typeof toast === 'function') toast(R && R.error ? R.error : _caT('ca_req_failed'), 'err'); return; }
      if (subj) subj.value = R.subject || subj.value; if (body) body.value = R.body;
      if (m){ Object.assign(m._req, { subject: R.subject || m._req.subject, body: R.body, used: R.used || [] }); m.text = caCmdReqHtml(c, m._req, owed); }
      return; }
    const cp = e.target && e.target.closest ? e.target.closest('[data-ca-chg-p], [data-ca-chg-pick]') : null;
    if (cp){ e.preventDefault();
      const m = caCmdChgTurn(); if (!m) return; const S = m._chg;
      if (cp.hasAttribute('data-ca-chg-pick')){ S.picking = true; caCmdChgRepaint(m); const d = document.querySelector('[data-ca-chg-day]'); if (d){ try { d.focus(); if (typeof d.showPicker === 'function') d.showPicker(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:load (10)', _);} } return; }
      const v = cp.getAttribute('data-ca-chg-p'); S.period = /^\d+$/.test(v) ? Number(v) : v; S.picking = false; caCmdChgRepaint(m); return; }
    const seen = e.target && e.target.closest ? e.target.closest('[data-ca-cmd-seen]') : null;
    if (seen){ e.preventDefault(); if (seen.disabled) return;
      if (caCmdMarkSeen()){ seen.disabled = true; seen.textContent = _caT('ca_chg_marked'); }
      else if (typeof toast === 'function') toast(_caT('ca_chg_mark_failed'), 'err');
      return; }
    const b = e.target && e.target.closest ? e.target.closest('[data-ca-cmd-go]') : null; if (!b) return;
    e.preventDefault();
    const go = b.getAttribute('data-ca-cmd-go'), cid = b.getAttribute('data-cid');
    const c = cid && typeof getContract === 'function' ? getContract(cid) : null;
    if (go === 'clause' && c){
      const k = b.getAttribute('data-clause') || '';
      const on = typeof window.pdContract === 'function' ? window.pdContract() : null;
      if (!(on && String(on.id) === String(c.id)) && typeof window.roomHomeLand === 'function'){ window.roomHomeLand(c.id, { open: true }); await new Promise(r => setTimeout(r, 400)); }
      if (k && typeof window.pdGlGoTo === 'function') try { window.pdGlGoTo(k); } catch (_){ globalThis.hatiQuiet?.('copilotacts:load (11)', _);}
      return;
    }
    if (go === 'trades' && c){
      const q = _caT('ca_prep_trades_q', { ref: caRef(c) }), h = b.getAttribute('data-host') || 'ai';
      b.disabled = true;
      if (h === 'ig' && typeof window.intelAsk === 'function') window.intelAsk(q);
      else if (h === 'jl' && typeof window.jlAsk === 'function') window.jlAsk(q);
      else if (typeof window.aiSubmit === 'function') window.aiSubmit(q);
      return;
    }
    if (go === 'prep-share' && c && typeof window.openShareModal === 'function'){
      if (c._light && typeof window.ensureFull === 'function') try { await window.ensureFull(c); } catch (_){ globalThis.hatiQuiet?.('copilotacts:load (12)', _);}
      Promise.resolve(window.openShareModal(c, { purpose: 'colleague', note: caCmdPrepText(c, caCmdPrepRead(c)) })).catch(err => globalThis.hatiQuiet?.('copilotacts:load (13)', err)); return;
    }
    if (go === 'duties' && c){ if (typeof window.dutiesGo === 'function') window.dutiesGo(c.id); else if (typeof window.roomHomeLand === 'function') window.roomHomeLand(c.id, { open: true }); return; }
    if (go === 'ho-print' && c){
      const turn = b.closest('.ca-cmd-turn'), root = document.getElementById('print-root');
      if (!turn || !root) return;
      const copy = turn.cloneNode(true); copy.querySelectorAll('.ca-cmd-bar, [data-ca-ho-add], [data-ca-ho-pick], .ca-ho-x, [data-ca-cmd-go]').forEach(n => n.remove());
      root.innerHTML = `<div class="ca-prep-print"><h1>${_caE(caRef(c) + ' · ' + String(c.name || ''))}</h1>${copy.innerHTML}</div>`;
      const done = () => { window.removeEventListener('afterprint', done); if (typeof window.clearPrintRoot === 'function') window.clearPrintRoot(); else root.innerHTML = ''; };
      window.addEventListener('afterprint', done); window.print(); return;
    }
    if (go === 'prep-print' && c){
      const turn = b.closest('.ca-cmd-turn'), root = document.getElementById('print-root');
      if (!turn || !root) return;
      const copy = turn.cloneNode(true); copy.querySelectorAll('button[data-ca-cmd-go="trades"], .ca-cmd-bar').forEach(n => n.remove());
      root.innerHTML = `<div class="ca-prep-print"><h1>${_caE(caRef(c) + ' · ' + String(c.name || ''))}</h1>${copy.innerHTML}</div>`;
      const done = () => { window.removeEventListener('afterprint', done); if (typeof window.clearPrintRoot === 'function') window.clearPrintRoot(); else root.innerHTML = ''; };
      window.addEventListener('afterprint', done); window.print(); return;
    }
    if (go === 'open' && c && typeof window.roomHomeLand === 'function'){ window.roomHomeLand(c.id, { open: true }); return; }
    if (go === 'approval' && c && typeof window.needsYouGo === 'function'){ window.needsYouGo('approval', c.id); return; }
    if (go === 'show'){
      const ids = String(b.getAttribute('data-ids') || '').split(',').filter(id => id && typeof getContract === 'function' && getContract(id));
      if (ids.length > 1 && typeof window.regShowOnly === 'function'){ window.regShowOnly(ids, b.getAttribute('data-label') || '');
        if (typeof window.landOn === 'function') window.landOn('#reg-only-chip', { block: 'nearest', focus: false }); return; }
      if (ids.length && typeof window.roomHomeLand === 'function'){ window.roomHomeLand(ids[0], { open: true }); return; }
    }
    if (go === 'amend' && c && typeof window.pd2AmAskOpen === 'function'){ window.pd2AmAskOpen(c.id, b.getAttribute('data-say') || ''); return; }
  });
}
/* the group's head, drawn once before the first row of its kind (every "/" list) */
function caSlHeadOf(rows, i){
  const r = rows[i], p = rows[i - 1];
  if (p && p.kind === r.kind) return '';
  return `<h5>${_caE(r.head || _caT(r.kind === 'cmd' ? 'ca_cmd_head' : 'hb_pop_places'))}</h5>`;
}

/* ---- THE WAY BACK (the plan: "the panel always offers ‹ Back to …") ----
   Every move a word makes leaves the place it left on a short trail; the
   panel's back row returns there. A place the reader has since gone back to
   by hand is dropped rather than offered as a door that goes nowhere. */
const CA_TRAIL_MAX = 12;
const _caTrail = [];
function caPlaceNow(){
  const view = (typeof state !== 'undefined' && state) ? state.view : '';
  const face = (view === 'dashboard' && typeof hbFace === 'function') ? hbFace() : null;
  const c = caOpenContract();
  /* off Home, a contract's page remembers its contract (Negotiate, the room) */
  const act = (typeof state !== 'undefined' && state) ? state.activeId : null;
  return { view, face, id: (face === 'paper' && c) ? c.id : (view === 'redline' || view === 'workspace') ? (act || null) : null };
}
const caSamePlace = (a, b) => !!(a && b && a.view === b.view && a.face === b.face && a.id === b.id);
function caTrailPush(){
  const n = caPlaceNow(); if (caSamePlace(_caTrail[_caTrail.length - 1], n)) return;
  _caTrail.push(n); if (_caTrail.length > CA_TRAIL_MAX) _caTrail.shift();
}
/* EVERY MOVE IS ON THE TRAIL, NOT ONLY A TYPED ONE (owner, 9 Nov 2026: "fix the History panel showing the wrong
   contract" — after MK-A2's paper, Approvals, then MK-HB4's History from Approvals' panel, the way back said "Back to
   MK-A2 on the paper"): only Jambo's words pushed the trail, so a move by a button left a stale place on top. The place
   last seen is noted whenever a page is drawn (renderPageHeader) and whenever the way back is asked; when it differs
   from where the reader stands now, it goes on the trail. A step back by the trail itself is not noted again */
let _caLastSeen = null, _caBackStep = false;
function caTrailSeen(){
  let now = null; try { now = caPlaceNow(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caTrailSeen', _); return; }
  if (_caLastSeen && !caSamePlace(_caLastSeen, now)){
    if (!_caBackStep && !caSamePlace(_caTrail[_caTrail.length - 1], _caLastSeen)){ _caTrail.push(_caLastSeen); if (_caTrail.length > CA_TRAIL_MAX) _caTrail.shift(); }
    _caBackStep = false;
  }
  _caLastSeen = now;
}
function caTrailTop(){
  caTrailSeen();
  const now = caPlaceNow();
  while (_caTrail.length && caSamePlace(_caTrail[_caTrail.length - 1], now)) _caTrail.pop();
  return _caTrail[_caTrail.length - 1] || null;
}
/* the name of a place on the trail: "the Board", "MK-458 on the paper" */
function caTrailLabel(p){
  if (!p) return '';
  if (p.view !== 'dashboard'){
    const pc = p.id && typeof getContract === 'function' ? getContract(p.id) : null;
    if (pc && (p.view === 'redline' || p.view === 'workspace')) return _caT(p.view === 'redline' ? 'ca_place_nego' : 'ca_place_room', { ref: caRef(pc) });
    return _caT('ca_place_page');
  }
  if (p.face === 'paper'){ const c = p.id && typeof getContract === 'function' ? getContract(p.id) : null;
    return c ? _caT('ca_place_paper', { ref: caRef(c) }) : _caT('ca_place_wall'); }
  return _caT('ca_place_' + (p.face || 'board'));
}
function caTrailBack(){
  const p = caTrailTop(); if (!p) return false;
  _caTrail.pop(); _caBackStep = true;
  return caPlaceGo(p);
}
/* a remembered place, opened again (the trail's step back; round 4's "Not this, go back") */
function caPlaceGo(p){
  if (!p) return false;
  if (p.view !== 'dashboard'){
    const pc = p.id && typeof getContract === 'function' ? getContract(p.id) : null;
    if (pc && p.view === 'redline' && typeof openRedlineWorkbench === 'function') openRedlineWorkbench(pc.id);
    else if (pc && p.view === 'workspace' && typeof openWorkspace === 'function') openWorkspace(pc.id);
    else if (typeof setView === 'function') setView(p.view || 'dashboard');
    return true;
  }
  if (p.face === 'paper'){
    if (p.id && typeof getContract === 'function' && getContract(p.id) && typeof pdOpenOnHome === 'function') pdOpenOnHome(p.id, 'copilot');
    else caHomeWall();
    return true;
  }
  caHomeFace(p.face || 'board'); return true;
}
function caBackRowHtml(){
  const p = caTrailTop(); if (!p) return '';
  return `<button type="button" class="ca-back" data-ca-back>${_caE('‹ ' + _caT('ca_back', { where: caTrailLabel(p) }))}</button>`;
}

/* ---- WHERE EACH WORD GOES TODAY (stage 1 opens today's doors; later
   stages bring the work into the panel, docs/PLAN-one-page-home.md §7) ---- */
function caHomeFace(f){
  if (typeof hbS !== 'function') return false;
  /* THE SHEET ASKS FIRST (BUGLOG 1 Nov 2026, fixed 6 Nov): with words typed in the New agreement sheet, Board (the same
     view) put it away unasked — every page change asks through its own guarded close (app.js); so does a face change */
  if (typeof window !== 'undefined' && typeof window.naSheetUp === 'function' && window.naSheetUp() && typeof window.closeModalGuarded === 'function' && !window._caFaceLeaving){
    Promise.resolve(window.closeModalGuarded()).then(ok => { if (ok === false || window.naSheetUp()) return; window._caFaceLeaving = true; try { caHomeFace(f); } finally { window._caFaceLeaving = false; } }).catch((err) => { globalThis.hatiQuiet?.('copilotacts:caHomeFace', err);});
    return true;
  }
  /* THE BOARD ASKED FOR IS THE BOARD (the glitch audit, 24 Oct 2026); the contract's card on it is gone (9 Nov 2026) */
  if (typeof state !== 'undefined' && state && state.view === 'dashboard' && typeof hbSetFace === 'function'){
    hbSetFace(f);
    return true; }
  const s = hbS(); s.face = f; if (typeof hbSave === 'function') hbSave();
  if (typeof setView === 'function') setView('dashboard');
  return true;
}
function caHomeWall(){
  /* THE WALL, DRAWN ONCE (the glitch audit, 24 Oct 2026: Home set up on the
     paper side drew the last paper, then the Contracts place again): the
     paper is put down first, so the face's own paint is the wall */
  const up = typeof state !== 'undefined' && state && state.view === 'dashboard' && typeof hbFace === 'function' && hbFace() === 'paper';
  if (typeof igPaperDown === 'function') igPaperDown();
  caHomeFace('paper');
  if (up && typeof igPickAgain === 'function') igPickAgain();
  else if (typeof igPaintIds === 'function') try { igPaintIds(null); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caHomeWall', _);}
  return true; }
function caRoomTab(c, k){ if (typeof openWorkspace === 'function') openWorkspace(c.id); if (typeof roomGoTab === 'function') try { roomGoTab(getContract(c.id) || c, k); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caRoomTab', _);} return true; }
const CA_GO = {
  /* a contract named with it: its strip on the Board, on its Overview (the strip's one door) */
  board: c => (c && typeof hbStripBring === 'function') ? (hbStripBring(c.id, 'ov') !== false || caHomeFace('board')) : caHomeFace('board'),
  needs: () => (typeof hbNeedsOpen === 'function') ? hbNeedsOpen() : caHomeFace('board'),
  document: c => (c && typeof pdOpenOnHome === 'function') ? pdOpenOnHome(c.id, 'copilot', { leaveMid: true }) : caHomeFace('paper'),
  calendar: () => typeof hbOpenCalendar === 'function' && hbOpenCalendar(),
  explorer: () => typeof hbOpenExplorer === 'function' && hbOpenExplorer(),
  /* "contracts", "all contracts": the Contracts place, EVERY contract, as he
     says ("Every contract is here") — a set another screen sent it (Parties'
     Open party, a number on the Board) is let go (step 2, 14 Oct 2026), and
     so are the tab, the filters and the search, as any door lands on fresh
     filters (regGoFiltered's rule; the checkers of step 7 caught him saying
     "every" over a remembered Executed tab); Wall or List stays */
  /* ONE DOOR, FOLDERS FIRST (owner, 23 Nov 2026: the green Contracts link skipped the folders): the named door always
     lands on the Folders; a folder, a tab or List is the reader's next press there */
  contracts: () => {
    if (typeof regFoldersSet === 'function') regFoldersSet(true);
    if (typeof regPlaceSet === 'function'){ const R = regPlaceSet({ only: null });
      if (typeof regFiltersAtRest === 'function') regFiltersAtRest(R);
      if (typeof regSearchBoxClear === 'function') regSearchBoxClear(); }
    return caHomeWall(); },
  /* "wall", "list": the same place, drawn the other way (step 7) */
  wall: () => { if (typeof regPlaceSet === 'function') regPlaceSet({ show: 'wall' }); return caHomeWall(); },
  list: () => { if (typeof regPlaceSet === 'function') regPlaceSet({ show: 'list' }); if (typeof regFoldersShut === 'function') regFoldersShut(); return caHomeWall(); },
  /* beside the paper: Jambo's own Redlines face (stage 3), through the page's walls */
  redline: c => c ? ((typeof pdRedOpen === 'function') ? pdRedOpen(c.id) : openRedlineWorkbench(c.id)) : false,
  sign: c => caRoomSign(c),
  /* FILL IN IS FILL IN THE CONTRACT (owner, 13 Nov 2026: only that door fills): the Dossier's own door, pdFillGo */
  fill: c => c ? ((typeof pdFillGo === 'function') ? pdFillGo(c.id) : (typeof pdFillOpen === 'function') ? pdFillOpen(c.id) : caRoomTab(c, 'details')) : false,
  oblig: c => c ? pdOpenOnHome(c.id, 'oblig') : (typeof setView === 'function' && setView('obligations')),
  history: c => c ? ((typeof hbOpenView === 'function') ? hbOpenView(c.id, 'hist') : caRoomTab(c, 'history')) : (typeof openPanel === 'function' && openPanel('activity')),
  /* the contract on Home, then its brief through the paper's own door */
  brief: c => caBriefOpen(c),
  /* LAND ON IT (owner, 18 Oct 2026: "upload document … should take you to
     contracts page" with the place to go lit): on a computer the word lands
     on Jambo's drop area, lit, Choose files ready — it presses nothing, so
     the picker no longer opens by itself; the phone keeps the picker */
  upload: () => !caMayAdd() ? false : (typeof pdDropDoor === 'function' && pdDropDoor()) ? true
    : (typeof pdDropPick === 'function') ? pdDropPick() : (typeof openUploadModal === 'function' && openUploadModal()),
  /* THE ONE FORM, never the two-door menu (step 3) — a word answers with the
     Draft card (caGoCardHtml); this is for a caller that moves straight on */
  draft: () => caDraftForm(null),
  /* the left menu's pages, each through the door the menu pressed (Round 2) */
  work: () => typeof hbOpenAgent === 'function' && hbOpenAgent(),
  /* THE NUMBER ON THE DOOR IS THE LIST BEHIND IT (Part 8: Negotiations'
     typed words narrow its list on a computer now): the Guide's row, "/" and
     his word land on fresh filters — the words, the chips and the whose-move
     tab at rest — the way "contracts" does (regGoFiltered's rule) */
  negotiations: () => (typeof regGoFiltered === 'function') ? regGoFiltered({ band: null }, { scope: 'negotiations' })
    : (typeof openNegotiations === 'function') ? openNegotiations({ list: true }) : setView('redline'),
  approvals: () => setView('approvals'),
  guide: () => caPanelShow('guide'),
  alerts: () => caPanelShow('alerts'),
  activity: () => caPanelShow('activity'),
  requests: () => setView('intake'),
  parties: () => setView('customers'),
  people: () => setView('directory'),
  /* our standards (a.std) open the standards tab, on the book named (owner, 22 Oct 2026) */
  ourpaper: (c, a) => { if (!(a && a.std)){ setView('templates'); return; } caOpenStandards(a.book); },
  /* Standards, its own page (the Ladder, 17 Nov 2026) */
  standards: (c, a) => caOpenStandards(a && a.book),
  import: () => !caMayAdd() ? false : setView('migration'),
  mynotes: () => setView('mynotes'),
  /* the Notebook (owner's pick, 23 Nov 2026) */
  notebook: () => setView('notebook'),
  /* Reads, on a question where one was named (The thread, 28 Oct 2026) */
  reads: (c, a) => (typeof readsOpen === 'function') ? (readsOpen(a && a.ask), true) : setView('reads'),
  /* Alert me when: Discover's Alerts tab, every alert this person runs */
  alertme: () => (typeof amwListOpen === 'function') ? (amwListOpen(), true) : setView('reads'),
  /* the Handbook, on a chapter when a "how do I …" read one (26 Oct 2026) */
  handbook: (c, a) => (typeof hbkOpen === 'function') ? hbkOpen(a && a.chapter, { part: a && a.part }) : setView('handbook'),
  /* the flow map (31 Oct 2026) */
  flowmap: () => setView('flowmap'),
  house: () => setView('jambo'),
  settings: () => setView('team'),
  brain: () => setView('brain'),
};
/* what Jambo says as he goes — one line, no card (share and help are cards) */
function caGoSay(a){
  if (!a) return '';
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  if (a.missing) return _caT('ca_go_need', { word: _caT('ca_w_' + a.place) });
  /* a task of Jambo's map that lands on a narrowed list or a Settings section says where (js/jambomap.js) */
  if (a.say) return _caT(a.say, a.sayVars);
  /* a place and a narrowing, a party's contracts (caUnderstand): what was read, counted as the place applies it */
  if (a.narrow) return caNarrowSay(a);
  /* a brief kept is shown free; none kept, its Write the brief says the cost */
  if (a.place === 'brief' && c) return _caT(caBriefKept(c) ? 'ca_go_brief' : 'ca_go_brief_none', { ref: caRef(c) });
  if (a.place === 'back'){ const p = caTrailTop(); return p ? _caT('ca_go_back', { where: caTrailLabel(p) }) : _caT('ca_go_back_none'); }
  /* a viewer's "upload" is answered with the refusal, once, where they look — not a toast beside it */
  if ((a.place === 'upload' || a.place === 'import') && !caMayAdd()){ const W = draftWallSay(); return W.head + ' ' + W.body; }
  if (a.place === 'draft' && typeof canEdit === 'function' && !canEdit()) return draftWallSay().head;
  if (a.place === 'board' && c) return _caT('ca_go_board_for', { ref: caRef(c) });
  const p = CA_PLACES.find(x => x.k === a.place) || {};
  return _caT('ca_go_' + a.place + (p.need === 'any' && !c ? '_all' : ''), { ref: c ? caRef(c) : '' });
}
/* THE ONE PLACE A WORD MOVES THE READER: intelAsk calls it after the line is
   said; the top bar's search calls it with no conversation. */
function caGo(a){
  jamboMovedNow();
  /* one press, one panel (igDockBatch, js/views/intelligence.js) */
  if (typeof window !== 'undefined' && typeof window.igDockBatch === 'function' && !caGo._in){
    caGo._in = true; try { return window.igDockBatch(() => caGo(a)); } finally { caGo._in = false; } }
  if (!a || a.kind !== 'go') return false;
  if (a.place === 'back'){ const ok = caTrailBack(); caGoRepaint(); return ok; }
  if (a.place === 'help') return true;
  /* A CONTRACT'S DOOR OPENS ON ITS WHOLE RECORD (navReadFirst, js/navmap.js): a contract not read whole yet this sitting
     is read first, a landing said to be on its way meanwhile, then this same go runs — so a typed door from the Board
     lands, never stands still on a slow read (BUGLOG 22 Nov 2026) */
  if (!a.narrow && !a.reg && !a.st && !a.missing && !a.narrowOff && !caIsCardWord(a.place) && typeof window !== 'undefined' && typeof window.navReadFirst === 'function'){
    const cid = a.cid || (a.nav && a.nav.cid);
    const c0 = cid && typeof getContract === 'function' ? getContract(cid) : null;
    if (c0 && window.navReadFirst(c0, () => caGo(a))) return true;
  }
  caUseBump(a.place);
  /* "paper" asked while a page stands in the middle: the paper comes back (the middle, 21 Oct 2026) */
  if (a.place === 'document' && typeof pdMidClose === 'function') pdMidClose();
  /* share answers with a card in the panel (caGoCardHtml) and moves nothing; "new agreement"
     opens the one sheet beside Jambo (owner, 24 Oct 2026: one door, the Legora way) */
  if (a.place !== 'help' && caIsCardWord(a.place)) return true;
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  /* A CODE-NAMED DEAL STAYS SHUT for somebody outside its list: the door
     asks first and says why (codeNameStop), whoever's words reached it */
  if (c && typeof codeNameStop === 'function' && codeNameStop(c)) return false;
  /* a page that cannot narrow as asked answers with its card (caGoCardHtml) */
  if (a.narrowOff) return true;
  caTrailPush();
  if (a.missing){ caHomeWall(); caGoRepaint(); return true; }
  /* A THING INSIDE A PLACE (js/navmap.js): its own door, through the doors that already exist */
  if (a.place === 'nav'){ let ok = false; try { ok = typeof navGo === 'function' && navGo(a); } catch (e){ if (typeof toast === 'function') toast((e && e.message) || String(e), 'err'); return false; } caGoRepaint(); return ok; }
  /* A PLACE AND A NARROWING (19 Oct 2026): the place, then its own applier */
  if (a.narrow){ let ok = false; try { ok = caGoNarrowed(a); } catch (e){ if (typeof toast === 'function') toast((e && e.message) || String(e), 'err'); return false; } caGoRepaint(); return ok; }
  /* JAMBO'S MAP (js/jambomap.js) reaches two doors no single word had: the
     Contracts place narrowed, as Home's tiles open it (regGoFiltered), and a
     Settings section, as the Settings finder opens it (stFindGo) */
  const door = a.reg ? (typeof regGoFiltered === 'function' ? () => regGoFiltered(a.reg) : null)
    : a.st ? (typeof stFindGo === 'function' ? () => stFindGo(a.st) : null) : undefined;
  if (door !== undefined){
    if (!door) return false;
    try { door(); } catch (e){ if (typeof toast === 'function') toast((e && e.message) || String(e), 'err'); return false; }
    caGoRepaint(); return true;
  }
  const go = CA_GO[a.place]; if (typeof go !== 'function') return false;
  const was = caGoWhere();
  try { go(c, a); } catch (e){ if (typeof toast === 'function') toast((e && e.message) || String(e), 'err'); return false; }
  /* A POP-UP OVER THE PAGE IS NO MOVE (user testing, 3 Dec 2026, #21: "Opening Upload still closes the Jambo chat"): a
     door that only opened a pop-up where you are (the upload card, a sheet) keeps his conversation open behind it */
  if (caGoOnlyPopped(was)) return true;
  caGoRepaint();
  return true;
}
/* where the reader stands before a door runs: the page, and whether a pop-up is already up */
function caGoWhere(){
  const v = (typeof state !== 'undefined' && state) ? String(state.view || '') : '';
  const root = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('modal-root') : null;
  return { view: v, pop: !!(root && root.querySelector('.modal-in:not([data-dlg-page])')) };
}
/* the door stayed on the same page and opened a pop-up (never a page: a [data-dlg-page] is a move) */
function caGoOnlyPopped(was){
  if (!was || was.pop) return false;
  const now = caGoWhere();
  return now.view === was.view && now.pop;
}
/* the right-hand panel on one tab: opened there, never closed by the ask
   (openPanel closes a panel pressed open on the same tab) */
function caPanelShow(face){
  if (typeof openPanel !== 'function') return false;
  const shown = typeof state !== 'undefined' && state && state.panelOpen && typeof panelFace === 'function' && panelFace() === face;
  if (!shown) openPanel(face);
  return true;
}
/* a move that stays on Home repaints the panel so its back row is current.
   A "GO TO" ASK TAKES YOU THERE (owner, 19 Oct 2026): the place lands on its
   own panel — the conversation view Home's panel had turned to closes */
function caGoRepaint(){ try {
    /* the go's own words were said on the page left behind (the view may
       already be another, so pdTalkShows reads false there): Home's panel
       counts them as heard, and the destination lands fresh (19 Oct 2026) */
    const k = (typeof jamboTalkKey === 'function') ? String(jamboTalkKey() || '') : '';
    if (((typeof pdTalkShows === 'function' && pdTalkShows()) || k.indexOf('dock:') === 0) && typeof pdTalkClose === 'function') pdTalkClose(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caGoRepaint (1)', _);}
  /* …and only if the move itself did not draw the panel already (one press, one panel) */
  const n0 = (typeof window !== 'undefined' && typeof window.igDockPaintCount === 'function') ? window.igDockPaintCount() : -1;
  setTimeout(() => { try { if (n0 >= 0 && window.igDockPaintCount() !== n0) return;
    if (typeof state !== 'undefined' && state && state.view === 'dashboard' && typeof renderIntelDock === 'function') renderIntelDock(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caGoRepaint (2)', _);} }, 0); }
/* the top bar's search: the same words, and the same move */
function caPlaceRows(q){
  const t = String(q || '').trim().toLowerCase().replace(/^\//, '');
  /* three letters before a place leads the search, so a name search ("Sa…")
     is not pushed down by "sign" and "share" */
  if (t.length < CA_PLACE_MIN_TYPED) return [];
  return CA_SLASH.filter(k => CA_PLACES.find(p => p.k === k).w.some(w => w.startsWith(t)) || caSlashWord(k).toLowerCase().startsWith(t))
    .slice(0, 3).map(k => ({ k, word: _caT('ca_w_' + k), sub: _caT('ca_sl_' + k) }));
}
function caPlaceRun(k){
  const word = _caT('ca_w_' + k);
  /* a pressed row names the page: it goes there, even where the screen in
     front could show the same contracts ("negotiations" on Explorer) */
  /* A PAGE NAME CHOSEN IN A SEARCH GOES TO THE PAGE, NEVER INTO JAMBO'S CHAT (user testing, 3 Dec 2026, #18: "a page
     name typed in page search is sometimes sent to Jambo as a chat message"): on the Board this row was handed to
     Home's Jambo as "/word", which wrote a turn into his conversation; it now moves through the one mover anywhere */
  const a = caReadPlace(word); if (!a) return false;
  if (caIsCardWord(a.place)){ caUseBump(a.place); return caHandHome(word, a); }
  return caGo(a);
}

/* ---- JAMBO, THE SAME ON EVERY PAGE (owner, 18 Oct 2026: "In the calendar I
   can't use jambo to move to another page as it is only there to support the
   calendar … Jambo should work with the same powers as the jambo in the home
   page") ----
   EVERY Jambo box reads what was typed through the ONE reader Home's box uses
   first, before its own page's job: a place word, a page's name or a contract
   number moves the reader there (caGo, the one mover); a word Home's Jambo
   answers with a card (CA_CARD_WORDS) or an act he prepares from the words
   alone (send, a job, a door, a Menu row, a draft sentence) is asked of Home's
   Jambo, beside the Board — the Counter's own way. Answers whether it took the
   words; only then does a page's own job run (the Calendar plans time,
   Settings finds a setting, the window answers a question). Spends nothing:
   no reader here calls a model. */
const CA_CARD_WORDS = ['share', 'help', 'next'];
/* THE ONE READING of "this word answers with a card": the card words, and a read-only
   account's "new agreement" (its card is the refusal with Ask an admin, owner picked
   "On the card", 22 Oct 2026); everyone else's "new agreement" opens the one sheet */
function caIsCardWord(place){
  return CA_CARD_WORDS.includes(place) || (place === 'draft' && typeof canEdit === 'function' && !canEdit());
}
function caTakesWords(t){
  try { if (caReadSend(t) || caReadJob(t) || caReadDoor(t) || caReadMenu(t)) return true; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caTakesWords (1)', _);}
  try { if (typeof caIsDraftAsk === 'function' && caIsDraftAsk(t)) return true; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caTakesWords (2)', _);}
  return false;
}
/* hand the words to Home's Jambo: drafting is the wall's, the rest the Board's */
function caHandHome(t, a){
  if (typeof hbS !== 'function' || typeof setView !== 'function') return false;
  const toWall = !!(a && a.place === 'draft') || (typeof caIsDraftAsk === 'function' && caIsDraftAsk(t));
  if (toWall && typeof hbOpenContracts === 'function') hbOpenContracts();
  else { const s = hbS(); s.face = 'board'; if (typeof hbSave === 'function') hbSave(); setView('dashboard'); }
  let tries = 0;
  const ask = () => {
    if (document.getElementById('igd-input') && typeof intelAsk === 'function'){ try { Promise.resolve(intelAsk(t)).catch(err => globalThis.hatiQuiet?.('copilotacts:ask (4)', err)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:ask (5)', _);} return; }
    if (++tries < 30) setTimeout(ask, 100);
  };
  setTimeout(ask, 0);
  return true;
}
/* ---- ANSWER WHERE YOU STAND — ONE RULE, EVERY SCREEN (owner, 18 Oct 2026:
   the imports trial; then "why do you have to code such a rule in
   isolation? It should be a simple rule or code to show in your page unless
   it is not possible or you are instructed to go to another page"; "Yes") ----
   A request to SEE a group of contracts is tried on the screen in front
   FIRST, with that screen's own reader — Explorer's map and the Contracts
   place's list both read words through igConditions. When the reader
   understands ALL of the words (every condition read, nothing left but
   everyday words, igLeftover), or the words ask for every contract, it is
   answered there, and the page that also holds them is a door under the
   answer, never pressed. Jambo moves only when the page is named outright
   ("open the import page", "go to contracts", a "/" row), when the words ask
   for an act another page does ("import old contracts"), or when the
   screen cannot read them all (a contract's number, "draft…", a fact the
   reader does not know) — then everything goes on as before. Spends nothing.
   A screen that shows contracts joins with a line in caHereScreen and its
   reader; a fact the reader learns is learned once, for every screen.
   CA_HERE_FACTS is the ONE list of the page that also holds a fact (the
   door); `imported` keeps its words here too, and the reader reads them
   from here (igConditions → caHereFact), as the AI's map filter carries the
   same fact (GRAPH_WHERE_KEYS `imported`, both hosts). */
const CA_HERE_FACTS = [
  /* brought in through Import: c.migration, written by the Import page alone */
  { k: 'imported', page: 'import', also: 'ca_here_also_imported', none: 'ca_here_none_imported', of: c => !!(c && c.migration),
    re: /(?<!\p{L})(?:imports|imported|migrated|(?:did|have|had)\s+(?:we|i)\s+import|importerade|migrerade|importer|importerna|importerat)(?!\p{L})/iu },
  /* a live negotiation, whose move it is, stalled: the Negotiations list holds them by whose move */
  { k: 'nego', page: 'negotiations', also: 'ca_here_also_negotiations' },
  { k: 'move', page: 'negotiations', also: 'ca_here_also_negotiations' },
  { k: 'stalled', page: 'negotiations', also: 'ca_here_also_negotiations' },
  /* suppliers or customers: Parties holds one row per party */
  { k: 'side', page: 'parties', also: 'ca_here_also_parties' },
  /* late obligations: the Obligations page holds each one, who owes it, when */
  { k: 'overdue', page: 'oblig', also: 'ca_here_also_oblig' },
];
/* on the map, any other set is also the Contracts place's list, narrowed the same (and every contract, the list at rest) */
const CA_HERE_LIST = { k: '', page: 'contracts', also: 'ca_here_also_contracts' };
/* the page itself is asked for: its name with "page", "go to", "open", or a "/" row */
const CA_HERE_PAGE_RE = /^\s*\/|(?<!\p{L})(?:page|screen|sidan|sida|vyn)(?!\p{L})|^\s*(?:please\s+)?(?:(?:go|take me|bring me|jump|switch)\s+(?:back\s+)?to|open|gå\s+(?:tillbaka\s+)?till|öppna|ta mig till)(?!\p{L})/iu;
/* an act another page does: a verb first ("draft a contract", "review all",
   "import old contracts"), even where the verb is also a stage's word */
const CA_HERE_ACT_RE = /^\s*(?:please\s+)?(?:(?:can|could|would)\s+you\s+)?(?:import|importera|bulk|upload|migrate|bring in|load|ladda upp|flytta in|ta in|draft|write|create|make|prepare|start|sign|review|send|share|redline|negotiate|amend|renew|book|schedule|fill|edit|change|delete|archive|export|download|print|skriv|skapa|upprätta|signera|granska|skicka|dela|förhandla|ändra|förnya|boka|fyll|radera|arkivera|exportera|ladda ner)(?!\p{L})|(?<!\p{L})(?:how (?:do|can|should) (?:i|we)|i want to|we want to|we need to|help me|let me|jag vill|vi vill|hur (?:gör|kan) (?:jag|vi))\s+(?:import|upload|migrate|bring in|importera|ladda upp|flytta in)(?!\p{L})/iu;
/* the words that ask to see, read away before the reader's leftover is measured */
const CA_HERE_SEE_RE = /^\s*(?:please\s+)?(?:(?:can|could|would)\s+you\s+)?(?:show|see|list|which|what|find|filter|highlight|display|only|just|give me|get me|bring up|how many|where|visa|vilka|vilket|vilken|vad|hitta|lista|filtrera|markera|hur många|var|ge mig)(?!\p{L})/iu;
/* every contract: "show me all contracts", "every contract", "contracts", "alla avtal" */
const CA_HERE_ALL_RE = /^\s*(?:please\s+)?(?:(?:can|could|would)\s+you\s+)?(?:(?:show|list|see|display|give|get|bring up)(?:\s+(?:me|us))?\s+|(?:visa|lista)(?:\s+(?:mig|oss))?\s+)?(?:(?:all|every)(?:\s+(?:of\s+)?(?:the\s+|our\s+)?(?:contracts?|agreements?))?|everything|(?:the\s+)?(?:contracts|agreements)|all of them|the whole (?:book|map)|alla(?:\s+(?:våra\s+)?avtal(?:en)?)?|allt|avtal(?:en)?|hela (?:boken|kartan))(?:\s+(?:again|here|igen|här))?\s*[.!?]*\s*$/iu;
/* a word for a page that is not a group of contracts ("draft", "list", "sign")
   is that page's; the pages that ARE a group of contracts the screen in front
   may answer instead ("contracts", "negotiations", "suppliers", "imports") */
const CA_HERE_GROUP_PLACES = ['contracts', 'negotiations', 'parties', 'import'];
/* other things than contracts, asked for without a contract word: the page that holds them ("overdue obligations") */
const CA_HERE_OTHER_RE = /(?<!\p{L})(?:obligations?|duties|duty|åtaganden?|skyldigheter|approvals?|godkännanden?|requests?|förfrågningar|förfrågan|notes?|anteckningar|templates?|mallar|people|personer|clauses?|klausuler|risks?|risker)(?!\p{L})/iu;
const CA_HERE_CONTRACT_RE = /(?<!\p{L})(?:contracts?|agreements?|deals?|avtal(?:en|et)?)(?!\p{L})/iu;
/* everyday words the map's own leftover keeps that ask for nothing ("where are the …", "de importerade";
   its filler misses the Swedish ones with å, ä or ö: "hur många", "är") */
const CA_HERE_EXTRA_RE = /(?<!\p{L})(?:where|ones?|de|den|det|dem|en|ett|var|är|många|för|värde|värda|åtaganden?)(?!\p{L})/giu;
const CA_HERE_MAX = 160;
/* which screen in front can show a group of contracts: Explorer's map, or the Contracts place's list */
function caHereScreen(){
  try {
    if (typeof state === 'undefined' || !state || state.view !== 'dashboard' || typeof hbFace !== 'function') return '';
    const f = hbFace();
    if (f === 'explorer') return 'explorer';
    if (f === 'paper' && typeof document !== 'undefined' && document.getElementById('ct-place') && !(typeof igPaperUp === 'function' && igPaperUp())) return 'contracts';
  } catch (_){ globalThis.hatiQuiet?.('copilotacts:caHereScreen', _);}
  return '';
}
function caHereFact(k){ return CA_HERE_FACTS.find(f => f.k === k) || null; }
/* THE RULE: { kind:'here', screen, all, fact, page, also, what } when the
   screen in front answers the words, else null and they go on as before */
function caHereRead(q){
  const t = String(q || '').trim(); if (!t || t.length > CA_HERE_MAX) return null;
  const screen = caHereScreen(); if (!screen) return null;
  if (CA_HERE_PAGE_RE.test(t) || CA_HERE_ACT_RE.test(t)) return null;
  if (CA_HERE_OTHER_RE.test(t) && !CA_HERE_CONTRACT_RE.test(t)) return null;
  let pl = null; try { pl = caReadPlace(t); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caHereRead (1)', _); pl = null; }
  if (pl && !CA_HERE_GROUP_PLACES.includes(pl.place)) return null;
  const door = d => ({ fact: d ? d.k : '', page: d ? d.page : '', also: d ? d.also : '' });
  if (CA_HERE_ALL_RE.test(t)) return Object.assign({ kind: 'here', screen, all: true, what: '' }, door(screen === 'explorer' ? CA_HERE_LIST : null));
  if (typeof igConditions !== 'function' || typeof igLeftover !== 'function') return null;
  let conds = []; try { conds = igConditions(t) || []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caHereRead (2)', _); conds = []; }
  if (!conds.length) return null;
  let left = 'x'; try { left = String(igLeftover(t.replace(CA_HERE_SEE_RE, ' '), conds) || ''); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caHereRead (3)', _); left = 'x'; }
  if (left.replace(CA_HERE_EXTRA_RE, ' ').trim()) return null;
  /* on Explorer the map's own recipe answers, so it must read them as a set
     to show (a narrowing), not a question back ("suppliers": arrange by what?) */
  if (screen === 'explorer' && typeof igRecipeParse === 'function'){
    let p = null; try { p = igRecipeParse(t); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caHereRead (4)', _); p = null; }
    const acts = (p && p.acts) || [];
    if (!acts.some(x => x.narrow) || acts.some(x => x.ask || x.unknownFact)) return null;
  }
  const d = conds.map(c => caHereFact(c.field)).find(Boolean) || (screen === 'explorer' ? CA_HERE_LIST : null);
  return Object.assign({ kind: 'here', screen, all: false, what: conds.map(c => c.label).join(' · ') }, door(d));
}
/* THE CONTRACTS PLACE: its list narrowed by the reader's own reading of the
   same words (igConditions → igIdsWhere), so "imported contracts expiring
   this year" keeps both; none found is said, the list left whole */
function caHereOnList(here, q){
  let conds = []; try { conds = (typeof igConditions === 'function') ? igConditions(q) : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caHereOnList (1)', _); conds = []; }
  if (!conds.length) return null;
  let ids = []; try { ids = (typeof igIdsWhere === 'function') ? igIdsWhere(conds, caContracts()) : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caHereOnList (2)', _); ids = []; }
  const what = conds.map(c => c.label).join(' · ');
  if (ids.length && typeof regShowOnly === 'function') regShowOnly(ids, what);
  const f = here.fact ? caHereFact(here.fact) : null;
  const none = !ids.length && !!(f && f.none && f.of) && !caContracts().some(c => f.of(c));
  return Object.assign({}, here, { n: ids.length, what, say: ids.length ? _caT('ca_here_list', { n: ids.length, what })
    : none ? _caT(f.none) : _caT('ca_here_none_match', { what }) });
}
function caHereCardHtml(a, i){
  if (!a || !a.page) return '';
  const B = (act, label) => `<button type="button" class="ui-btn ui-btn-sm" data-ca-act="${act}" data-ca-turn="${i}">${_caE(label)}</button>`;
  return `<div class="ca-card ca-here" data-ca-card="${i}"><p class="ca-foot" style="margin-top:0">${_caE(_caT(a.also))}</p>
    <div class="ca-acts">${B('herepage', _caT('ca_here_open_' + a.page))}</div></div>`;
}
/* the door: the page, through the one mover — the Contracts place narrowed to
   the set the map shows (caGo's `reg`, the doors' own regGoFiltered) */
function caHerePress(a, act){
  if (act !== 'herepage') return;
  if (a.page === 'contracts' && Array.isArray(a.ids) && a.ids.length) return caGo({ kind: 'go', place: 'contracts', reg: { only: { ids: a.ids.slice(), label: String(a.what || '') } }, state: 'ready' });
  return caGo({ kind: 'go', place: a.page, state: 'ready' });
}
/* ============================================================
   ONE READER FOR EVERY JAMBO BOX (owner, 19 Oct 2026: "I want hati to do
   what the user asks in plain language supported by Minisearch without any
   constraints apart from the limitations set by the settings")
   ============================================================
   caUnderstand(q, {box}) is the ONE reading every Jambo box asks FIRST —
   Home's own box (intelAsk) and every other box (caAskAnywhere: the Home
   page, Settings, the Calendar, the panel beside the lists and Import, the
   window, the builder and the clause editor) — before its own job. It spends
   nothing and writes nothing, and answers only when it is SURE:
   - A PLACE AND A NARROWING: "go to explorer and show me the drafts", "draft
     contracts on the map", "gå till utforskaren och visa utkasten" — the
     place a lead verb or in / on / at names, the rest read WHOLE by the map's
     own word reader (igConditions, igLeftover); caGo moves there and the
     place's own applier narrows it (caGoNarrowed);
   - A CONTRACT NAMED (caContractOf: its number in any form, its title, its
     party) and what is asked of it — open, its brief, history, redlines,
     signing, obligations, details, share, amend — through the doors that
     already exist; a question about its wording is asked OF it (kind 'ask');
   - CONTRACTS NARROWED with no place named ("nordfrakt contracts", "the
     signed ones"): the screen in front answers them where it can read them
     whole (the Board, Explorer, the Contracts place — `here`), else the
     Contracts place, narrowed;
   - A PLACE NAMED with a lead verb ("go to negotiations", "go to explorer
     please") — on the Board too, where the Board's own panel kept it.
   What it does not read whole goes on to the box's own job exactly as
   before. WHAT ONLY SETTINGS MAY STOP is checked at the door, never here:
   the book it reads is the reader's own (state.contracts, already cut by the
   server's folderScopeFor and code-name masked), a code-named deal stays
   shut (caGo → codeNameStop), an admin's task is offered to an admin only
   (jmRead), a viewer may not add (CA_GO.upload / import). */
const CA_GO_LEAD = /^\s*(?:(?:please|ok|okay|now|jambo)[\s,]+)*(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?(?:(?:go|take me|bring me|jump|switch|navigate|head|move)\s+(?:back\s+|over\s+|straight\s+)?to|open(?:\s+up)?|gå\s+(?:tillbaka\s+)?till|ta\s+mig\s+till|öppna)\s+/iu;
/* the words that join a place to what to show there ("and", "with", "och") */
const CA_AND_JOIN = /^(?:,\s*)?(?:and(?:\s+then|\s+only)?|then|with|where|showing|to\s+see|so\s+(?:that\s+)?(?:i|we)\s+can\s+see|och(?:\s+sedan)?|sedan|med|där)(?=\s|$)\s*/iu;
/* a place named after "in", "on", "at" at the end ("drafts on the map") */
const CA_AND_TAIL = /\s(?:in|on|at|inside|within|i|på)\s+/giu;
/* the places that hold contracts and may be named with a narrowing, and the other words for them */
const CA_AND_PLACES = ['explorer', 'contracts', 'list', 'wall', 'board', 'negotiations', 'oblig', 'parties', 'approvals', 'requests', 'import', 'calendar', 'people', 'mynotes', 'ourpaper', 'standards', 'counter', 'work', 'needs', 'house', 'settings', 'brain'];
const CA_AND_WORDS = [['map', 'explorer'], ['the map', 'explorer'], ['contract map', 'explorer'], ['kartan', 'explorer'], ['karta', 'explorer'], ['avtalskartan', 'explorer'],
  ['contracts page', 'contracts'], ['contracts list', 'contracts'], ['contract list', 'contracts'], ['the contracts', 'contracts'], ['workspace', 'contracts'], ['the workspace', 'contracts'], ['arbetsytan', 'contracts'], ['avtalen', 'contracts'],
  ['dashboard', 'board'], ['the board', 'board'], ['obligations page', 'oblig'], ['negotiations page', 'negotiations']];
/* the places whose own applier narrows; any other says so and offers the Contracts place narrowed */
const CA_AND_NARROWS = ['explorer', 'contracts', 'list', 'wall', 'board', 'negotiations', 'oblig'];
const CA_AND_SAY_MAX = 60;   // a narrowing named longer than this is cut, and the cut is shown (…)
let _caAndList = null;
function caAndList(){
  if (_caAndList) return _caAndList;
  const out = [];
  CA_PLACES.filter(p => CA_AND_PLACES.includes(p.k)).forEach(p => p.w.forEach(w => out.push([w, p.k])));
  CA_AND_WORDS.forEach(x => out.push(x));
  _caAndList = out.sort((a, b) => b[0].length - a[0].length);
  return _caAndList;
}
const caAndNorm = s => String(s || '').toLowerCase().replace(/[’‘]/g, "'").replace(/[?!.]+\s*$/, '').replace(/\s+/g, ' ').trim();
/* the place a stretch of words names, whole or at its start: { k, len } */
function caAndPlaceAt(s, whole){
  const t = s.replace(/^(?:the|my|our|den|det|mina|våra)\s+/, ''), cut = s.length - t.length;
  for (const [w, k] of caAndList()){
    if (whole ? (t === w || new RegExp('^' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+(?:page|tab|view|screen|sidan|fliken|vyn)$').test(t))
      : (t === w || t.startsWith(w + ' ') || t.startsWith(w + ','))) return { k, len: cut + w.length };
  }
  return null;
}
/* THE REST, READ WHOLE: the conditions the map's own reader finds, with
   nothing left but everyday words — or every contract — or null */
function caNarrowOf(rest, place){
  const r = String(rest || '').trim(); if (!r) return null;
  const seeRe = (typeof CA_HERE_SEE_RE !== 'undefined') ? CA_HERE_SEE_RE : /^$/;
  if (typeof CA_HERE_ALL_RE !== 'undefined' && CA_HERE_ALL_RE.test(r)) return { rest: r, all: true, what: '', ids: null, n: null };
  if (typeof igConditions !== 'function' || typeof igLeftover !== 'function') return null;
  let conds = []; try { conds = igConditions(r) || []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caNarrowOf (1)', _); conds = []; }
  let left = 'x';
  if (conds.length){ try { left = String(igLeftover(r.replace(seeRe, ' '), conds) || ''); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caNarrowOf (2)', _); left = 'x'; }
    if (typeof CA_HERE_EXTRA_RE !== 'undefined') left = left.replace(CA_HERE_EXTRA_RE, ' '); left = left.trim(); }
  if (conds.length && !left){
    const book = ((typeof state !== 'undefined' && state && state.contracts) || []).filter(c => c && !c.archived);
    let ids = []; try { ids = (typeof igIdsWhere === 'function') ? igIdsWhere(conds, book) : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caNarrowOf (3)', _); ids = []; }
    return { rest: r, what: conds.map(c => c.label).join(' · '), ids, n: ids.length };
  }
  /* on the map its own recipe reads more than a narrowing ("group by stream", "top 10 by value") */
  if (place === 'explorer' && typeof igRecipeParse === 'function'){
    let p = null; try { p = igRecipeParse(r); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caNarrowOf (4)', _); p = null; }
    const acts = (p && p.acts) || [];
    if (acts.length && !p.rest && !acts.some(x => x.ask || x.unknownFact || x.undo || x.save != null || x.open)) return { rest: r, recipe: true, what: caSayCut(r), ids: null, n: null };
  }
  /* on the Board its own reader reads what lands on the Board (a figure, a chart) */
  if (place === 'board' && typeof hbParse === 'function'){
    let b = null; try { b = hbParse(r); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caNarrowOf (5)', _); b = null; }
    if (b && ['dig', 'lens', 'panel'].includes(b.act)) return { rest: r, board: true, what: caSayCut(r), ids: null, n: null };
  }
  return null;
}
function caSayCut(s){ const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > CA_AND_SAY_MAX ? t.slice(0, CA_AND_SAY_MAX - 1).trimEnd() + '…' : t; }
/* A PLACE AND A NARROWING, anywhere in the sentence: "go to <place> and
   <narrowing>", "take me to <place> with <narrowing>", "<narrowing> in / on
   <place>"; no length limit for this form (it is a sentence by nature) */
function caReadPlaceAnd(q){
  const s = caAndNorm(q); if (!s) return null;
  let place = null, rest = '';
  const lead = s.match(CA_GO_LEAD);
  if (lead){
    const after = s.slice(lead[0].length);
    const hit = caAndPlaceAt(after, false);
    if (hit){
      let tail = after.slice(hit.len).trim().replace(/^(?:page|tab|view|screen|sidan|fliken|vyn)(?=\s|,|$)\s*/, '');
      const j = tail.match(CA_AND_JOIN);
      if (j && tail.slice(j[0].length).trim()){ place = hit.k; rest = tail.slice(j[0].length).trim(); }
    }
  }
  if (!place){
    const cuts = []; let m; CA_AND_TAIL.lastIndex = 0;
    while ((m = CA_AND_TAIL.exec(s))) cuts.push([m.index, m.index + m[0].length]);
    for (const [a0, a1] of cuts.reverse()){
      const hit = caAndPlaceAt(s.slice(a1), true);
      if (hit){ place = hit.k; rest = s.slice(0, a0).trim(); break; }
    }
    /* "take me to <narrowing> in explorer" carries its lead too */
    if (place && lead && rest.startsWith(lead[0].trim())) rest = rest.slice(lead[0].trim().length).trim();
  }
  if (!place || !rest) return null;
  if ((place === 'ourpaper' || place === 'standards') && typeof caPlaceStd === 'function' && CA_STD_WORD.test(s)) return caPlaceStd({ kind: 'go', place, state: 'ready' }, q);
  const N = caNarrowOf(rest, place); if (!N) return null;
  /* every contract asked for at a place is that place at rest */
  if (N.all) return { kind: 'go', place, state: 'ready', all: true };
  const off = !CA_AND_NARROWS.includes(place) || ((N.recipe && place !== 'explorer') || (N.board && place !== 'board'));
  return Object.assign({ kind: 'go', place, narrow: N, state: 'ready' }, off ? { narrowOff: true } : {});
}
/* A PLACE NAMED WITH A LEAD VERB, whole ("go to explorer please"): read
   before the Board's own reader, which kept "go to negotiations" as its panel */
function caReadGoPlace(q){
  const s = caAndNorm(q); const lead = s.match(CA_GO_LEAD); if (!lead) return null;
  const after = s.slice(lead[0].length).replace(/(?:[\s,]+(?:please|now|for me|thanks|thank you|tack|snälla|nu))+\s*$/, '').trim();
  const hit = caAndPlaceAt(after, true); if (hit){ const a = { kind: 'go', place: hit.k, state: 'ready' }; return (typeof caPlaceStd === 'function') ? caPlaceStd(a, q) : a; }
  return null;
}

/* ---- THE ONE CONTRACT FINDER (caContractOf) ----
   A contract named in any words: its number in any form (caRefFix: "MK-345",
   "mk 345", "mk345", "#MK-345", "contract 345", "345" alone, "mk 377" for
   MK-0377), else its title or its party in a free sentence ("open the
   warehousing agreement", "take me to the nordfrakt contract"), matched by
   MiniSearch (jmLib, js/jambomap.js) over the contracts THIS READER can see —
   state.contracts as the server sent it: cut by folderScopeFor, private
   streams included only where granted, a code-named deal carrying its code
   name alone. Answers { c, hit }, { miss: ref } for a number nobody here can
   see, { party, ids } for one party's several contracts, { picks } for two
   or three close ones, or null. Never a guess, never the paper that is up. */
const CA_FIND_PICKS = 3;          // a "which contract?" card offers at most this many
const CA_FIND_TERMS_MAX = 3;      // a title is a few words; more than this is a sentence for its reader
const CA_FIND_NOUN = /(?<!\p{L})(?:contracts?|agreements?|deals?|leases?|ndas?|avtal(?:et|en)?|kontrakt(?:et|en)?)(?!\p{L})/iu;
const CA_FIND_MANY = /(?<!\p{L})(?:contracts|agreements|deals|ndas|avtalen|kontrakten|all|every|alla)(?!\p{L})/iu;
const CA_FIND_LEAD = /^\s*(?:(?:can|could|would)\s+you\s+)?(?:please\s+)?(?:show(?:\s+me)?|find|bring\s+up|pull\s+up|look\s+at|visa(?:\s+mig)?|hitta|ta\s+fram)\s+/iu;
/* the words a title is never matched on: the ask's frame, the places, the acts, the stages */
const CA_FIND_SKIP = new Set(('open show see view find bring pull look take go read get give let want need like would could can please brief briefing summary summarise summarize '
  + 'history trail redline redlines redlining changes change negotiate negotiation sign signing signature obligations obligation duties details detail fill share send amend amendment '
  + 'draft drafts drafting signed executed active review reviewing declined closed live overdue expired expiring renewing renewal '
  + 'say says said about mean means what which who whom whose why when where how does did done has have had is are was were there tell explain question questions '
  + 'map explorer board page tab screen list wall workspace document paper copy version '
  + 'sammanfattning sammanfattningen sammanfatta briefen historik signera underteckna åtaganden uppgifter dela skicka visa öppna hitta utkast signerade '
  + 'vad vilken vilka vem varför när var hur säger står finns').split(/\s+/).filter(Boolean));
let _caBookIx = null, _caBookSig = '';
function caBookRows(){ return caContracts(); }
function caBookIndex(){
  const MS = (typeof jmLibNow === 'function') ? jmLibNow() : null; if (!MS) return null;
  const cs = caBookRows();
  const sig = cs.length + '|' + cs.map(c => c.id + '\u0001' + (c.name || '') + '\u0001' + (c.counterparty || '') + '\u0001' + (c.codeName || '')).join('\u0002');
  if (_caBookIx && sig === _caBookSig) return _caBookIx;
  const tok = s => String(s || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 2);
  const ix = new MS({ fields: ['name', 'party', 'code'], storeFields: ['id'], tokenize: tok, processTerm: t => (t.length >= 2 ? t : null),
    searchOptions: { tokenize: tok, combineWith: 'AND', prefix: t => t.length >= 4, fuzzy: t => (t.length >= 6 ? 0.2 : false) } });
  ix.addAll(cs.map(c => ({ id: c.id, name: String(c.name || ''),
    /* every party on it: the outside party's name and any other on the record (contractParties) */
    party: [c.counterparty].concat((() => { try { return (typeof contractParties === 'function' ? (contractParties(c) || []) : []).map(p => p && (p.name || p.label)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caBookIndex', _); return []; } })()).filter(Boolean).join(' '),
    /* an insider's record may carry the deal's code name beside the real one; a stub carries the code name as its name */
    code: String(c.codeName || '') })));
  _caBookIx = ix; _caBookSig = sig;
  return ix;
}
/* the words a title or a party could be: what is left of the sentence once
   its frame, its acts, its places, its stages and its read conditions are gone */
/* the one-word names of HaTi's places (CA_PLACES), built once */
let _caPlaceWords = null;
function caPlaceWordSet(){
  if (!_caPlaceWords) _caPlaceWords = new Set(CA_PLACES.flatMap(p => p.w || []).map(w => String(w).toLowerCase()).filter(w => !/\s/.test(w)));
  return _caPlaceWords;
}
function caFindTerms(t){
  let s = ' ' + String(t || '').toLowerCase().replace(/[’‘]/g, "'") + ' ';
  /* a condition the map's reader reads (a stage, a side, a window) is not a name — its party is */
  try { (typeof igConditions === 'function' ? igConditions(t) : []).forEach(x => { if (x.field !== 'counterparty' && x.hit) s = s.split(' ' + String(x.hit).toLowerCase() + ' ').join(' '); }); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caFindTerms', _);}
  /* a page's own word ("contacts", "approvals") names that page, never a contract: the forgiving name search read
     "take me to contacts" as a contract whose title says "contract" (owner, 27 Oct 2026) */
  const stop = w => CA_FIND_SKIP.has(w) || caPlaceWordSet().has(w) || (typeof JM_STOP !== 'undefined' && JM_STOP.has(w)) || (typeof JM_SOFT !== 'undefined' && JM_SOFT.has(w))
    || CA_FIND_NOUN.test(w) || /^\d+$/.test(w) || w.length < 3;
  return [...new Set(s.split(/[^\p{L}\p{N}'-]+/u).map(w => w.replace(/^'+|'+$/g, '')).filter(w => w && !stop(w)))];
}
function caContractOf(q, opts = {}){
  const raw = String(q || '').trim(); if (!raw) return null;
  let t = raw; try { t = caRefFix(raw); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caContractOf (1)', _); t = raw; }
  /* a contract chosen from the # list */
  for (const [label, v] of _caChosen) if (v.kind === 'contract' && t.includes(label)){ const c = (typeof getContract === 'function') ? getContract(v.id) : null; if (c) return { c, hit: label, how: 'chosen' }; }
  const book = ((typeof state !== 'undefined' && state && Array.isArray(state.contracts)) ? state.contracts : []).filter(c => c && !c.archived);
  /* its number, anywhere in the words */
  const refRe = /#?\b([A-Za-z]{2,4}-[A-Za-z0-9]*\d[A-Za-z0-9]*)\b/g; let m;
  while ((m = refRe.exec(t))){
    const want = caRefCanon(m[1]);
    const c = book.find(x => caRefCanon(caRef(x)) === want || caRefCanon(x.id) === want);
    if (c) return { c, hit: m[0], how: 'ref', said: t };
  }
  /* a number in the book's own letters that nobody here can see is said so, never guessed */
  const prefixes = [...new Set(book.map(c => (String(caRef(c)).match(/^([A-Za-z]{2,4})-/) || [])[1]).filter(Boolean).map(p => p.toUpperCase()).concat(['MK', 'RL']))];
  const miss = new RegExp('(?<![\\p{L}\\p{N}])#?(' + prefixes.join('|') + ')[- ]?(\\d+)(?![\\p{L}\\p{N}])', 'iu').exec(t);
  if (miss) return { miss: miss[1].toUpperCase() + '-' + miss[2] };
  if (opts.names === false) return null;
  /* a title or a party, said in a sentence that asks for a contract */
  const asks = CA_GO_LEAD.test(t) || CA_FIND_LEAD.test(t) || CA_FIND_NOUN.test(t) || !!caContractActOf(t);
  if (!asks) return null;
  let terms = caFindTerms(t);
  /* THE OTHER SIDE DESCRIBED, NOT NAMED ("the contract with the retailer", stage 3d): a word after "with the" that
     is no party's name says who they are, not what the contract is called — Jambo reads it, never a name guessed
     off it ("retailer" found "Retail Supply"); with no engine the free reading stays */
  if (caAiFirst()){
    const described = [...t.toLowerCase().matchAll(/(?<!\p{L})(?:with|med)\s+(?:the|our|a|an|that|this|vår|vårt|den|det)\s+(\p{L}+)/gu)].map(x => x[1]);
    if (described.length){
      const partyWords = new Set(book.flatMap(c => String(c.counterparty || '').toLowerCase().split(/[^\p{L}\p{N}]+/u)));
      terms = terms.filter(w => !(described.includes(w) && !partyWords.has(w)));
    }
  }
  if (!terms.length || terms.length > CA_FIND_TERMS_MAX) return null;
  const ix = caBookIndex(); if (!ix) return null;
  let hits = []; try { hits = ix.search(terms.join(' ')); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caContractOf (2)', _); hits = []; }
  const cs = hits.map(h => (typeof getContract === 'function') ? getContract(h.id) : null).filter(Boolean);
  if (!cs.length) return null;
  if (cs.length === 1) return { c: cs[0], hit: terms, how: 'name', said: t };
  const parties = [...new Set(cs.map(c => String(c.counterparty || '').trim()))];
  const many = CA_FIND_MANY.test(t);
  if (parties.length === 1 && parties[0] && (many || cs.length > CA_FIND_PICKS)) return { party: parties[0], ids: cs.map(c => c.id), hit: terms };
  /* several parties asked for in the plural ("all Juno contracts") is a
     narrowing for the box's own reader (the Board, the map), never a pick */
  if (many) return null;
  if (cs.length <= CA_FIND_PICKS) return { picks: cs.map(c => c.id), hit: terms, said: t };
  return null;
}
/* WHAT IS ASKED OF A NAMED CONTRACT, in the words left once it is named:
   each the door HaTi already has for it (a CA_PLACES word, or the amend door) */
const CA_CONTRACT_ACTS = [
  ['brief', /(?<!\p{L})(?:brief(?:ing|en)?|summar(?:y|ies|i[sz]e)|sammanfatt\p{L}*|what(?:'s| is) it about|vad handlar det om)(?!\p{L})/iu],
  ['history', /(?<!\p{L})(?:history|trail|audit trail|activity log|historik(?:en)?)(?!\p{L})/iu],
  ['redline', /(?<!\p{L})(?:redlines?|redlining|changes|negotiat\p{L}*|mark-?up|förhandl\p{L}*|ändringar(?:na)?|rödlinjer(?:na)?)(?!\p{L})/iu],
  ['sign', /(?<!\p{L})(?:sign|signing|signature|signera|signering|underteckna)(?!\p{L})/iu],
  ['oblig', /(?<!\p{L})(?:obligations?|duties|duty|åtaganden(?:a)?|skyldigheter(?:na)?)(?!\p{L})/iu],
  ['fill', /(?<!\p{L})(?:details|fill(?:\s+in)?|uppgifter(?:na)?|fyll\s+i)(?!\p{L})/iu],
  ['share', /(?<!\p{L})(?:share|send|dela|skicka)(?!\p{L})/iu],
  ['amend', /(?<!\p{L})(?:amend|amendment|ändra avtalet|tillägg)(?!\p{L})/iu],
  /* "take me to the board and show me the overview of MK-382" (owner, 23 Oct 2026, from Settings' box):
     a contract named with the board lands on its paper with its Dossier (hbStripBring, the one door; the strip
     is gone, 9 Nov 2026); read last, so a named page ("its history on the board") keeps its own */
  ['board', /(?<!\p{L})(?:overview|översikt(?:en)?|board|tavlan?|lifeline)(?!\p{L})/iu],
];
function caContractActOf(s){ const hit = CA_CONTRACT_ACTS.find(([, re]) => re.test(String(s || ''))); return hit ? hit[0] : null; }
/* the words that only frame an ask about a named contract ("show me", "for", "the") */
const CA_CONTRACT_FRAME = /(?<!\p{L})(?:please|can|could|would|will|you|i|we|me|my|our|us|the|a|an|and|this|that|its|it|of|for|on|in|about|to|from|with|show|see|view|open|bring|take|go|get|give|read|let|want|need|like|just|look|at|up|contract|contracts|agreement|agreements|deal|no|number|nr|för|på|i|om|till|av|med|och|visa|öppna|se|läs|ta|mig|gå|avtal|avtalet|avtalen|kontrakt|kontraktet|den|det|dess|vill|jag|kan|du|tack|snälla|now|thanks)(?!\p{L})/giu;
/* a question about what a contract SAYS: asked of that contract, never dropped */
const CA_CONTRACT_ASKS = /^\s*(?:what|which|who|whom|whose|why|when|where|how|is|are|was|were|does|do|did|has|have|can|could|should|would|will|tell me|explain|vad|vilken|vilka|vem|varför|när|var|hur|är|finns|har|kan|ska|förklara)(?!\p{L})/iu;
/* "bring up MK-…" brings the contract up on its paper (hbBringOf → hbStripBring), its own door */
const CA_CONTRACT_BRING = /^\s*(?:(?:can|could|would)\s+you\s+|please\s+)*(?:bring\s+up|pull\s+up|ta\s+fram)(?!\p{L})/iu;
/* A FOLLOW-UP CARRIES THE LAST ACT (owner, 22 Oct 2026: after "show me the brief
   for MK-382", "what about for mk 380" was written as a brief by the chat
   instead of opening MK-380's kept one). "what about X", "and X?", "same for
   X" with nothing else asked repeats what the conversation last did for a
   contract — read off the ONE conversation (intel.history: an act Jambo
   carried out, else the words of the last ask), never stored apart. Only the
   acts that open something to read; nothing is pressed or sent. */
const CA_FOLLOW_LEAD = /^\s*(?:(?:and|so|ok(?:ay)?|och|okej)[\s,]+)?(?:(?:what|how)\s+about|and|same(?:\s+thing)?|now|then|also|vad\s+sägs\s+om|hur\s+är\s+det\s+med|och|samma|nu|sen)(?:\s+(?:for|with|on|för|med|på))?(?!\p{L})/iu;
const CA_FOLLOW_ACTS = ['brief', 'history', 'oblig', 'redline', 'sign', 'fill'];
function caFollowAct(q){
  let H = []; try { H = (typeof intel !== 'undefined' && intel && Array.isArray(intel.history)) ? intel.history : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caFollowAct', _); H = []; }
  const cur = String(q || '').trim(); let skipped = false;
  for (let i = H.length - 1, n = 0; i >= 0 && n < 6; i--, n++){
    const m = H[i]; if (!m) continue;
    if (m.role === 'assistant'){
      const a = m.act;
      if (a && a.kind === 'go' && a.cid && CA_FOLLOW_ACTS.includes(a.place)) return a.place;
      if (a) return null;          // the conversation last did something else
      continue;                    // the chat's answer: the ask before it says what was wanted
    }
    if (m.role === 'user'){
      const t = String(m.text || '').trim();
      if (!skipped && t === cur){ skipped = true; continue; }   // the ask being read, where already written down
      const k = caContractActOf(t);
      return k && CA_FOLLOW_ACTS.includes(k) ? k : null;
    }
  }
  return null;
}
function caReadContract(q, opts = {}){
  const f = caContractOf(q); if (!f) return null;
  if (f.miss) return { kind: 'noref', ref: f.miss, state: 'ready' };
  const act0 = caContractActOf(q);
  if (f.picks) return { kind: 'cpick', picks: f.picks, then: act0 || 'document', state: 'ready' };
  if (f.party){
    const book = (f.ids || []).slice();
    return { kind: 'go', place: 'contracts', narrow: { rest: String(q), what: f.party, ids: book, n: book.length, party: true }, here: true, state: 'ready' };
  }
  const c = f.c;
  /* what is left of the words once the contract is named */
  let left = ' ' + String(f.said || q) + ' ';
  if (f.how === 'name') (f.hit || []).forEach(w => { left = left.replace(new RegExp('(?<![\\p{L}\\p{N}])' + String(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\p{L}*(?![\\p{L}\\p{N}])', 'giu'), ' '); });
  /* "contact MK-382" is a slip for "contract MK-382": the word right before the number is read as the noun it meant */
  else left = left.replace(new RegExp('(?<!\\p{L})contacts?\\s+(?=' + String(f.hit).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'giu'), ' ').split(f.hit).join(' ');
  left = left.replace(/\s+/g, ' ').trim();
  if (CA_CONTRACT_BRING.test(left)) return { kind: 'hand', cid: c.id, state: 'ready' };
  const act = caContractActOf(left);
  if (!act && CA_FOLLOW_LEAD.test(left) && !left.replace(CA_FOLLOW_LEAD, ' ').replace(CA_CONTRACT_FRAME, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()){
    const k = caFollowAct(q); if (k) return { kind: 'go', place: k, cid: c.id, follow: true, state: 'ready' };
  }
  const actRe = act ? (CA_CONTRACT_ACTS.find(x => x[0] === act) || [])[1] : null;
  /* "…on the board" beside a named page ("its history on the board") is where that page already opens: framing */
  const boardRe = act && act !== 'board' ? new RegExp((CA_CONTRACT_ACTS.find(x => x[0] === 'board') || [])[1].source, 'giu') : /$^/;
  const bare = left.replace(actRe ? new RegExp(actRe.source, 'giu') : /$^/, ' ').replace(boardRe, ' ').replace(new RegExp(CA_FIND_NOUN.source, 'giu'), ' ').replace(CA_CONTRACT_FRAME, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const asks = CA_CONTRACT_ASKS.test(left);
  /* a question with words of its own is asked of the contract ("what does it say about termination") */
  const words = bare.replace(CA_CONTRACT_ASKS, ' ').replace(/(?<!\p{L})(?:what|which|who|why|when|where|how|is|are|does|do|did|there|vad|vilka|vem|hur|är|finns|about|om)(?!\p{L})/giu, ' ').trim();
  if (asks && words) return { kind: 'ask', cid: c.id, q: String(q), state: 'ready' };
  if (bare) return null;              // words HaTi does not read: the box's own job
  if (asks && !act) return null;      // "what about mk-4?" names it and asks nothing: the Board's card
  if (act === 'amend') return { kind: 'door', door: 'amend', cid: c.id, state: 'ready' };
  return { kind: 'go', place: act || 'document', cid: c.id, state: 'ready' };
}
/* CONTRACTS NARROWED, NO PLACE NAMED ("the signed ones", "nordfrakt
   contracts"): read whole by the map's own reader; the screen in front keeps
   them where it can read them (`here`), else the Contracts place */
/* a fact whose own page holds it (CA_HERE_FACTS: imported, a negotiation's
   move, a side, a late duty) is that page's: the map's tasks and the box keep it */
function caReadNarrowOnly(q){
  const N = caNarrowOf(q, 'contracts'); if (!N || N.all || !N.ids) return null;
  let conds = []; try { conds = (typeof igConditions === 'function') ? (igConditions(q) || []) : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caReadNarrowOnly', _); conds = []; }
  if (!conds.length || conds.some(c => !!caHereFact(c.field))) return null;
  return { kind: 'go', place: 'contracts', narrow: N, here: true, state: 'ready' };
}
/* THE ONE READING. opts.box names the box: 'home' (Home's own box, which
   keeps "bring up" for the Board's strip), 'cal' (the Calendar keeps its
   booking words), 'settings', 'list', 'window', 'counter', 'editor',
   'builder', 'bar'. */
function caUnderstand(q, opts = {}){
  const t0 = String(q || '').trim(); if (!t0) return null;
  /* WALK ME THROUGH IT (js/walkplan.js): a lesson about one's data moves nowhere; Jambo answers it */
  if (typeof walkAsked === 'function' && walkAsked(t0)) return null;
  let t = t0; try { t = caRefFix(t0); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caUnderstand (1)', _); t = t0; }
  /* booking or finding time is the Calendar's Jambo's (igBookAsk → calHandOff) */
  try { if (typeof igBookAsk === 'function' && igBookAsk(t)) return null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caUnderstand (2)', _);}
  const box = opts.box || '';
  /* THE THINGS INSIDE THE PLACES (navigable by typing, 22 Oct 2026; js/navmap.js): a clause of a
     contract, a party's folder, Contracts narrowed by stream, stage, party and end — read first, as
     the most exact reading the words have; what it does not read falls through to the readers below */
  /* "show them on the board": the last answer's set, before any reader that has no "them" (24 Oct 2026) */
  { let th = null; try { th = caReadThese(t); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caUnderstand (3)', _); th = null; } if (th) return th; }
  { let nv = null; try { nv = (typeof navRead === 'function') ? navRead(t, { box }) : null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caUnderstand (4)', _); nv = null; } if (nv) return nv; }
  /* SAID ANOTHER WAY (AI first, stage 3c): a place's name misspelt ("aprovals", "teh board") is put right to the
     one place word a slip away, and an act said as a wish ("start negotiating the milk contract", "let's get
     MK-B2 signed") as the act itself — read once more; only a move found that way is taken */
  if (!opts.typo){
    const fixed = caPhraseFix(caTypoFix(t));
    if (fixed !== t){ let u = null; try { u = caUnderstand(fixed, Object.assign({}, opts, { typo: true })) || caReadPlace(fixed); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caUnderstand (5)', _); u = null; } if (u && u.kind === 'go') return u; }
  }
  /* a place named with what to show there is read first: it is the most the words can say */
  const and = caReadPlaceAnd(t); if (and) return and;
  /* a send, a job, a door, a Menu row, a draft are read as they always were (caActOf's readers) */
  try { if (caTakesWords(t)) return null; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caUnderstand (6)', _);}
  /* ON THE BOARD, A CONTRACT BROUGHT UP IS ITS STRIP CARD (f447 (3),
     board-says-it-plain 2a/2b): "show me MK-1", "bring up <name>" stay the
     Board's own reading; a named act (brief, history, redlines…) still moves */
  let boardCard = false;
  try { boardCard = box === 'home' && typeof caOnBoard === 'function' && caOnBoard() && typeof hbParse === 'function' && (hbParse(t) || {}).act === 'card'; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caUnderstand (7)', _); boardCard = false; }
  const ct = caReadContract(t, opts);
  if (boardCard && (!ct || ct.kind !== 'go' || ct.place === 'document' || ct.narrow)) return null;
  if (ct){
    if (ct.kind === 'hand' && box === 'home') return null;
    /* a question the map's tasks read ("how do I get them to sign MK-B2" is
       the sign-link task) is the map's: the earlier reader wins its own words */
    if (ct.kind === 'ask' && typeof jmRead === 'function'){ let m = null; try { m = jmRead(t); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caUnderstand (8)', _); m = null; } if (m) return null; }
    return ct;
  }
  const go = caReadGoPlace(t); if (go) return go;
  /* A PLACE'S NAME MISSPELT ("aprovals", "setings", "teh board"): a short ask nothing above read is read once
     more with each word put right to the one place word a slip away (AI first, stage 3c) */
  /* A NARROWING THAT NAMES NO PLACE ("which contracts end this year", "draft",
     a party's name) is not the reader's: the box's own reader answers it as
     before (the Board, the map, the draft door, the chat). caReadNarrowOnly
     stays for a caller that asks for it by name. */
  return null;
}
const CA_TYPO_GLUE = ['the', 'my', 'our', 'open', 'show', 'take', 'me', 'to', 'go', 'öppna', 'visa', 'gå', 'till'];
function caTypoFix(t){
  const words = String(t || '').trim().split(/\s+/);
  if (!words.length || words.length > 3 || typeof window.hsEdit !== 'function') return t;
  const vocab = new Set(CA_TYPO_GLUE);
  for (const p of CA_PLACES) for (const w of p.w || []) if (!/\s/.test(w) && w.length >= 4) vocab.add(w.toLowerCase());
  let moved = false;
  const out = words.map(w0 => {
    const w = w0.toLowerCase();
    if (vocab.has(w) || w.length < 3 || /\d/.test(w)) return w0;
    const max = w.length >= 8 ? 2 : 1;
    let best = null, bestD = max + 1, tie = false;
    /* a word and its plural are two words, not a slip ("approval" is the map's own word) */
    if ([...vocab].some(v => v === w + 's' || w === v + 's' || v === w + 'es')) return w0;
    for (const v of vocab){ const d = window.hsEdit(w, v, max); if (d < bestD){ best = v; bestD = d; tie = false; } else if (d === bestD) tie = true; }
    if (!best || bestD > max || tie) return w0;
    moved = true; return best;
  });
  return moved ? out.join(' ') : t;
}
function caPhraseFix(t){
  let x = String(t || '').trim();
  x = x.replace(/^(?:let'?s|lets|start|begin|time to|we need to|i want to|i'd like to)\s+/i, '');
  x = x.replace(/^(negotiat|redlin)ing\b/i, (m, a) => a.toLowerCase() === 'negotiat' ? 'negotiate' : 'redline');
  x = x.replace(/^get\s+(.+?)\s+signed\s*$/i, 'sign $1');
  return x;
}
Object.assign(window, { jamboSendWho, jamboClauseGo, JB_CLAUSE_GO_RE, jamboSendGo, JB_SEND_TO_RE, caTypoFix, CA_TYPO_GLUE, caPhraseFix });
/* A PAGE THAT KEEPS WORK (the clause editor, the builder) is left only for a
   SURE place or contract: one named with "go to", "open", "take me to", or a
   contract's number — never a bare narrowing or a title alone, which are as
   likely to be words for the work itself ("NDA for a supplier") */
function caLeavesFor(q, box){
  let u = null; try { u = caUnderstand(q, { box: box || 'editor' }); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caLeavesFor (1)', _); u = null; }
  if (!u || u.kind !== 'go' || u.missing || u.narrowOff || u.here || caIsCardWord(u.place)) return null;
  let t = String(q || ''); try { t = caRefFix(t); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caLeavesFor (2)', _);}
  /* A DUTY NAMED BY ITS WORDS IS A SURE PLACE too (beta test, 1 Dec 2026: "mark the deposit payment to
     Kalimo done", asked in the clause editor, was read as about the clause on screen). The nav reader found the one
     duty; the trip lands on its row, its Done ready, and presses nothing. */
  /* …but only when the words ask to ACT on it or go to it ("mark … done", "open the deposit duty"): "change the deposit
     payment to Kalimo to 30 days" is an edit of the clause, and stays (reviewer, 1 Dec 2026) */
  if (u.place === 'nav' && u.nav && u.nav.k === 'duty' && (CA_GO_LEAD.test(t) || /\b(mark|tick|close|complete|finish)\b[\s\S]*\b(done|paid|complete|completed|finished|met)\b|\b(markera|bocka)\b[\s\S]*\b(klar|klart|betald|gjord)\b/i.test(t))) return u;
  return (CA_GO_LEAD.test(t) || /#?\b[A-Za-z]{2,4}-[A-Za-z0-9]*\d/.test(t)) ? u : null;
}
/* the line Jambo says for what he read (caGoSay for a move; the rest here) */
function caUnderstandSay(a){
  if (!a) return '';
  if (a.kind === 'go') return caGoSay(a);
  if (a.kind === 'noref') return _caT('hb_no_ref', { ref: a.ref });
  if (a.kind === 'cpick') return _caT('ca_cpick_title');
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  if (a.kind === 'ask') return c ? _caT('ca_ask_of', { ref: caRef(c) }) : '';
  if (a.kind === 'door') return _caT('ca_intro_job');
  return '';
}
/* THE PLACE, THEN ITS OWN APPLIER (caGo with a.narrow) */
/* THE BOARD'S OWN LINE for a move the Board carried out (caGoNarrowed): taken once by the host that asked */
let _caBoardSaid = '';
function caBoardSaidTake(){ const h = _caBoardSaid; _caBoardSaid = ''; return h; }
/* ---- "SHOW THEM ON THE BOARD" — THE LAST ANSWER'S SET (owner, 24 Oct 2026) ----
   A sentence that says "them", "these" or "those" (dem, dessa, de där) and names a place that draws a set — the
   Board, the map, Contracts — means the contracts the conversation last found: the newest assistant turn carrying
   a set (the chat's cardIds, a list it drew, a narrowing's ids, a card's set). Read before every other reader,
   because every other reader has no "them". The one conversation is read (intel.history = ai.history). */
const CA_THESE_RE = /(?<![\p{L}])(?:them|these|those|these ones|those ones|dem|dessa|de där|de)(?![\p{L}])/iu;
const CA_THESE_PLACE = [
  ['board', /(?<![\p{L}])(?:board|dashboard|tavlan)(?![\p{L}])/iu],
  ['explorer', /(?<![\p{L}])(?:map|explorer|kartan|utforskaren)(?![\p{L}])/iu],
  ['contracts', /(?<![\p{L}])(?:contracts page|contracts list|the list|as a list|avtalslistan|listan)(?![\p{L}])/iu],
];
function caLastSet(){
  let H = []; try { H = (typeof intel !== 'undefined' && intel && Array.isArray(intel.history)) ? intel.history : []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caLastSet', _); H = []; }
  for (let i = H.length - 1, n = 0; i >= 0 && n < 8; i--, n++){
    const m = H[i]; if (!m || m.role !== 'assistant') continue;
    const ids = Array.isArray(m.listIds) && m.listIds.length ? m.listIds
      : Array.isArray(m.cardIds) && m.cardIds.length ? m.cardIds
      : (m.act && m.act.narrow && Array.isArray(m.act.narrow.ids) && m.act.narrow.ids.length) ? m.act.narrow.ids
      : (m.nav && Array.isArray(m.nav.ids) && m.nav.ids.length) ? m.nav.ids : null;
    if (ids) return { ids: ids.filter(id => typeof getContract === 'function' && getContract(id)), what: String(m.listTitle || (m.act && m.act.narrow && m.act.narrow.what) || '').trim() };
  }
  return null;
}
function caReadThese(q){
  const t = ' ' + String(q || '').trim() + ' ';
  if (!CA_THESE_RE.test(t)) return null;
  const hit = CA_THESE_PLACE.find(([, re]) => re.test(t)); if (!hit) return null;
  const last = caLastSet(); if (!last || !last.ids.length) return null;
  return { kind: 'go', place: hit[0], narrow: { rest: '', what: last.what || _caT('ca_these_what', { n: last.ids.length }), ids: last.ids.slice(), n: last.ids.length, these: true }, state: 'ready' };
}
function caGoNarrowed(a){
  const N = a.narrow || {}, rest = String(N.rest || '');
  const ids = Array.isArray(N.ids) ? N.ids.slice() : null;
  const onHome = typeof state !== 'undefined' && state && state.view === 'dashboard';
  if (a.place === 'explorer'){
    if (onHome && typeof hbSetFace === 'function'){ if (typeof hbFace !== 'function' || hbFace() !== 'explorer') hbSetFace('explorer'); }
    else if (typeof hbOpenExplorer === 'function') hbOpenExplorer();
    else return false;
    caMapNarrow(a);
    return true;
  }
  if (a.place === 'contracts' || a.place === 'list' || a.place === 'wall'){
    if (a.place !== 'contracts' && typeof regPlaceSet === 'function') regPlaceSet({ show: a.place });
    if (ids && ids.length && typeof regShowOnly === 'function'){ regShowOnly(ids, N.what || '', N.party ? { party: true } : undefined); return true; }
    return CA_GO.contracts();
  }
  if (a.place === 'board'){
    const onHomeNow = typeof state !== 'undefined' && state && state.view === 'dashboard';
    caHomeFace('board');
    /* "SHOW THEM ON THE BOARD" (owner, 24 Oct 2026): a set the last answer found is drawn as the Board's found
       card (hbShowFound), the Board's own door for a named set */
    if (!rest && ids && ids.length && typeof hbShowFound === 'function'){
      const draw = () => { try { hbShowFound(ids, N.what || ''); if (typeof hbPaintBoard === 'function') hbPaintBoard(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:draw', _);} };
      if (onHomeNow) draw(); else setTimeout(draw, 0);
      return true;
    }
    /* the Board's own reader does the rest and SAYS what it drew: kept for the host that asked (caBoardSaidTake),
       so a box says "Juno LLC · 5 contracts" rather than a folder's or a place's line */
    if (rest && typeof hbAsk === 'function'){
      const ask = () => { try { _caBoardSaid = hbAsk(rest) || ''; } catch (_){ globalThis.hatiQuiet?.('copilotacts:ask (6)', _); _caBoardSaid = ''; } };
      if (onHomeNow) ask(); else setTimeout(ask, 0);
    }
    return true;
  }
  if (a.place === 'negotiations'){
    /* the Negotiations seat's own named set, through the register's one door */
    if (ids && ids.length && typeof regGoFiltered === 'function'){ regGoFiltered({ only: { ids, label: String(N.what || '') } }, { scope: 'negotiations' }); return true; }
    return CA_GO.negotiations();
  }
  if (a.place === 'oblig'){
    /* the Obligations page's own `only` chip, keyed its own way (obKeyOf) */
    if (ids && ids.length && typeof obwGoFiltered === 'function' && typeof obKeyOf === 'function'){
      const keys = [];
      ids.forEach(id => { const c = typeof getContract === 'function' ? getContract(id) : null; ((c && c.obligations) || []).forEach((o, i) => { if (o) keys.push(obKeyOf(c.id, o, i)); }); });
      obwGoFiltered({ only: { keys, label: String(N.what || '') } }); return true;
    }
    return typeof setView === 'function' && (setView('obligations'), true);
  }
  return false;
}
/* the map's own narrowing (its recipe), said in the one line Jambo already said */
function caMapNarrow(a){
  const N = a.narrow || {};
  if (typeof igRecipeRun !== 'function') return false;
  let parsed = null;
  if (N.recipe && typeof igRecipeParse === 'function'){ try { parsed = igRecipeParse(N.rest); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caMapNarrow (1)', _); parsed = null; } }
  else if (typeof igConditions === 'function'){
    let conds = []; try { conds = igConditions(N.rest) || []; } catch (_){ globalThis.hatiQuiet?.('copilotacts:caMapNarrow (2)', _); conds = []; }
    /* none of them on the map: the map stays whole, as the line says */
    if (conds.length && !(N.ids && !N.ids.length)) parsed = { acts: [{ narrow: { conds, mode: 'only' } }], rest: '' };
  }
  if (!parsed) return false;
  try { igRecipeRun(parsed, { report: true, quiet: true }); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caMapNarrow (3)', _); return false; }
  return true;
}
/* WHAT JAMBO SAYS FOR A NARROWING — counted off the same reading the place applies */
function caNarrowSay(a){
  const N = a.narrow || {};
  const page = _caT('ca_w_' + a.place);
  if (a.narrowOff) return _caT('ca_and_off', { page: page.charAt(0).toUpperCase() + page.slice(1), what: N.what || '' });
  if (N.these) return _caT('ca_and_these', { n: N.n, page });
  if (N.party) return _caT('ca_and_party', { who: N.what, n: N.n });
  if (N.ids && !N.ids.length) return _caT('ca_and_none', { what: N.what, page });
  if (a.place === 'explorer') return N.n != null ? _caT('ca_and_explorer', { what: N.what, n: N.n }) : _caT('ca_and_explorer_recipe', { what: N.what });
  if (a.place === 'contracts' || a.place === 'list' || a.place === 'wall') return _caT('ca_and_contracts', { what: N.what, n: N.n });
  if (a.place === 'board') return _caT('ca_and_board', { what: N.what });
  if (a.place === 'negotiations') return _caT('ca_and_negotiations', { what: N.what });
  if (a.place === 'oblig') return _caT('ca_and_oblig', { what: N.what });
  return caGoSay(Object.assign({}, a, { narrow: null }));
}
/* IS THE BRIEF KEPT? The light list carries the fact (_hasBrief); the whole record the brief */
function caBriefKept(c){ return !!(c && (c._brief || c._hasBrief || (c.brief && typeof c.brief === 'object'))); }
/* THE BRIEF'S ONE DOOR, ASKED FROM WORDS: the contract on Home, then the
   paper's own "Read the brief" (openCheckPanel, after ensureFull, as the
   paper's button does). A kept brief is shown free; none kept, the panel
   offers Write the brief with its cost — the words never spend */
function caBriefOpen(c){
  if (!c) return false;
  if (typeof pdOpenOnHome === 'function') pdOpenOnHome(c.id, 'copilot');
  else if (typeof openWorkspace === 'function') openWorkspace(c.id);
  let tries = 0;
  const show = async () => {
    const on = typeof intel !== 'undefined' && intel && intel.paper && String(intel.paper.id) === String(c.id);
    if (!on && ++tries < 40){ setTimeout(show, 100); return; }
    const cc = (typeof getContract === 'function' && getContract(c.id)) || c;
    try { if (cc._light && !cc._loaded && typeof ensureFull === 'function') await ensureFull(cc); } catch (_){ globalThis.hatiQuiet?.('copilotacts:show', _);}
    if (typeof openCheckPanel === 'function') openCheckPanel((typeof getContract === 'function' && getContract(c.id)) || cc, 'brief');
  };
  setTimeout(show, 0);
  return true;
}
function caAskAnywhere(text, opts = {}){
  const t = String(text || '').trim(); if (!t) return false;
  /* "Amend many: …" / "Email request: …" (Jambo's commands, caCmdTyped): their rows, in this box's conversation */
  if (caCmdTyped(t, opts.win ? 'ai' : null)) return true;
  /* A REQUEST TO BOOK OR FIND TIME, OR A QUESTION ABOUT ONE'S OWN CALENDAR
     (owner, 18 Oct 2026: "fix all four"), is the Calendar's Jambo's from every
     box — the one Jambo who reads a person's events and plans time (igBookAsk
     → calHandOff). Answers 'cal' so a box can say so in its own words; the
     Calendar's own box (opts.cal) plans it itself. */
  if (!opts.cal && typeof igBookAsk === 'function' && typeof calHandOff === 'function'){
    let b = false; try { b = igBookAsk(t); } catch (_){ b = false; }
    if (b && calHandOff(t)) return 'cal';
  }
  /* THE ✦'S WINDOW (opts.win, ai.js aiWinToggle; owner, 21 Oct 2026) answers in
     itself: no question or card is handed to another Jambo; a place or a
     contract still opens, and a booking still goes to the Calendar (above) */
  const win = !!opts.win;
  /* WALK ME THROUGH IT (js/walkplan.js): a lesson is the conversation's — Home's box on Home, the box's own elsewhere */
  /* SHOW ME FROM ANY BOX ENDS ON THE BOARD (owner, 27 Nov 2026; js/walkplan.js chartAsked): a chart or KPI question
     turns to Home's Board and is drawn there; the phone has no Board and answers in words */
  if (!opts.cal && typeof chartAsked === 'function' && chartAsked(t) && typeof boardShowGo === 'function'
    && !(typeof mPhone === 'function' && mPhone())
    && !(typeof state !== 'undefined' && state && state.view === 'dashboard' && ((typeof hbFace === 'function' && (hbFace() === 'explorer' || (hbFace() === 'board' && !(typeof chartVague === 'function' && chartVague(t))))) || (typeof igPaperInFront === 'function' && igPaperInFront()) || (typeof igHeldAskId === 'function' && igHeldAskId())))){
    boardShowGo(t); return true;
  }
  if (!opts.cal && typeof walkAsked === 'function' && walkAsked(t)){
    if (!win && typeof document !== 'undefined' && document.getElementById('igd-input') && typeof intelAsk === 'function'
      && typeof state !== 'undefined' && state && state.view === 'dashboard'){ intelAsk(t); return true; }
    return false;
  }
  /* "ADD GRACE WAMBUI, HEAD OF BUYING, … AS THE CONTACT FOR NAVIRA" (owner, 19 Nov 2026): the one contact sheet opens
     filled in from the words (cuContactAsk, js/views/customers.js); nothing is saved until the person presses Add */
  if (typeof cuContactAsk === 'function'){ let pc = false; try { pc = cuContactAsk(t, opts.say); } catch (_){ pc = false; } if (pc) return pc; }
  /* "I'M NEW" (owner, 23 Nov 2026; js/teach.js) is the conversation's, ahead of every reader below that could
     take "new" for a new agreement: Home's box answers it on Home, every other box in the one conversation */
  /* (the window and a list's panel fall through to their own conversation, aiAskWords, which reads it first) */
  if (typeof teachTakes === 'function' && teachTakes(t)){
    if (!win && typeof document !== 'undefined' && document.getElementById('igd-input') && typeof intelAsk === 'function'
      && typeof state !== 'undefined' && state && state.view === 'dashboard'){ intelAsk(t); return true; }
    if (opts.box === 'settings' && typeof stJbAskJambo === 'function'){ stJbAskJambo(t); return true; }
    return false;
  }
  /* the Calendar's own box keeps its booking and planning words (opts.cal) */
  if (opts.cal){ let b = false; try { b = typeof igBookAsk === 'function' && !!igBookAsk(t); } catch (_){ b = false; } if (b) return false; }
  /* THE ONE READER (owner, 19 Oct 2026: "do what the user asks in plain
     language"), the same reading whatever the box (caUnderstand) */
  const box = opts.box || (opts.cal ? 'cal' : opts.all ? 'counter' : 'page');
  let u = null; try { u = caUnderstand(t, { box }); } catch (_){ u = null; }
  /* a question asked OF a contract is Home's box's (the held ask); in a box
     that chats (the window, a list's panel, Settings, the Calendar) the box's
     own Jambo answers it, as it always did */
  if (u && u.kind === 'ask' && box !== 'counter') u = null;
  /* on Home his own box is the reader already */
  if (!win && typeof document !== 'undefined' && document.getElementById('igd-input') && typeof intelAsk === 'function'
    && typeof state !== 'undefined' && state && state.view === 'dashboard'){
    /* …and a request to see what the screen in front shows is answered there (caHereRead) */
    if (!opts.all && !u && !caReadPlace(t) && !caTakesWords(t) && !caHereRead(t)) return false; intelAsk(t); return true; }
  if (u){
    /* a number nobody here can see is said where it was asked, when the box can say it */
    if (u.kind === 'noref' && typeof opts.say === 'function'){ opts.say(caUnderstandSay(u)); return 'said'; }
    /* a plain "it is not there" is said where it was asked; "which did you mean?" goes to Home's Jambo, where its choices are presses */
    if (u.kind === 'navsay' && !u.choices && typeof opts.say === 'function'){ opts.say(u.text); return 'said'; }
    if (u.kind === 'go' && !u.missing && !u.narrowOff && !caIsCardWord(u.place) && caGo(u)) return true;
    /* a card, a question asked of a contract, "which contract?": Jambo's, beside the Board */
    return win ? false : caHandHome(t, u);
  }
  let a = null; try { a = caReadPlace(t); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caAskAnywhere (9)', _); a = null; }
  if (a && a.kind === 'go' && !caIsCardWord(a.place) && caGo(a)) return true;
  /* JAMBO'S MAP (js/jambomap.js) IN EVERY BOX (19 Oct 2026; was Home's box
     only): everyday words for a page open it as a place word does. What a box
     is FOR stays its own: a Settings section asked in Settings is the
     Settings finder's answer, the Calendar asked in the Calendar its own. */
  if (!a && typeof jmRead === 'function'){ let m = null; try { m = jmRead(t); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caAskAnywhere (10)', _); m = null; }
    const own = !!m && ((box === 'settings' && (!!m.st || m.place === 'settings')) || (box === 'cal' && m.place === 'calendar')
      /* the Portfolio Health Report asked by name is the chat's own document (aiWantsHealthReport → openHealthReport) */
      || (box !== 'counter' && typeof aiWantsHealthReport === 'function' && aiWantsHealthReport(t)));
    if (m && !own && m.kind === 'go' && !m.missing && !caIsCardWord(m.place) && caGo(m)) return true;
    /* "WHICH DID YOU MEAN" FOR WORK (21 Oct 2026: "upload a contract" asked in Settings found a mail-in setting):
       a close match that starts work (JM_STARTS_WORK) is Home's Jambo's card, where it can be drawn and pressed */
    if (m && !own && !win && m.kind === 'map' && Array.isArray(m.picks) && typeof JM_STARTS_WORK !== 'undefined'
      && m.picks.some(k => JM_STARTS_WORK.has(k))) return caHandHome(t, m);
    /* …and a sure one that is a CARD word ("new contract" → the draft form) is Home's too, as a place word's is */
    if (m && !own && !win && m.kind === 'go' && !m.missing && caIsCardWord(m.place)) return caHandHome(t, m); }
  if (win) return false;
  if ((a && a.kind === 'go') || caTakesWords(t) || opts.all) return caHandHome(t, a);
  return false;
}

/* ---- "/" IN EVERY JAMBO BOX ----
   A box marked data-ca-slash lists the places, most used first, the moment it
   starts with "/" — the same rows Home's and the Counter's lists draw
   (caSlashRows), less the words that need a contract where none is open. A
   row is the place's own run (caPlaceRun). Painted fixed above the box, so a
   panel's own scroller never clips it. */
const CA_SL_MAX = 40;
/* A PLACE ROW SAYS WHAT A PRESS DOES (owner, 25 Oct 2026: the "/" rows opened a place with nothing on them saying so):
   every "/" list ends each place row in "Open ›", as the chart rows end in "Draw ›" — one builder, four lists */
function caCmdGoHtml(k){ return `<span class="hb-pop-go ca-go" aria-hidden="true">${_caE(_caT(k || 'ca_cmd_go'))} ›</span>`; }
function caSlashGoHtml(){ return `<span class="hb-pop-go ca-go" aria-hidden="true">${_caE(_caT('ca_sl_open'))} ›</span>`; }
const CA_SL_TALL = 600;   // the eight commands stand whole on the owner's screens (28 Nov 2026); the rest scrolls inside it
let _caSl = null;   // { inp, rows, on }
function caSlRead(inp){
  if (!/^\s*\//.test(String(inp.value || ''))){ caSlClose(); return; }
  const rows = caSlashList(inp.value, caOpenContract());
  if (!rows.length){ caSlClose(); return; }
  /* a new stage (commands → contracts → documents) starts at its first row */
  const same = _caSl && _caSl.rows[0] && _caSl.rows[0].kind === rows[0].kind;
  _caSl = { inp, rows, on: same ? Math.min(_caSl.on || 0, rows.length - 1) : 0 };
  caSlPaint();
}
function caSlPaint(){
  if (!_caSl) return;
  let el = document.getElementById('ca-slash');
  if (!el){ el = document.createElement('div'); el.id = 'ca-slash'; el.className = 'ca-pop ca-slash'; document.body.appendChild(el); }
  el.innerHTML = `<div role="listbox">${_caSl.rows.map((r, i) => caSlHeadOf(_caSl.rows, i) +
    `<div class="ca-opt${i === _caSl.on ? ' on' : ''}" role="option" aria-selected="${i === _caSl.on}" data-ca-sl="${i}"><span class="who"><b>${_caE(r.word)}</b>${r.sub ? `<small>${_caE(r.sub)}</small>` : ''}</span>${r.badge ? `<span class="ca-cmd-bd is-green">${_caE(r.badge)}</span>` : ''}${r.kind === 'none' ? '' : caCmdGoHtml(r.kind === 'cmd' ? 'ca_cmd_go' : 'ca_cmd_go_choose')}</div>`).join('')}</div><p class="ca-hint">${_caE(_caT('hb_pop_keys'))}</p>`;
  /* AS WIDE AS JAMBO'S WHOLE BOX (owner, 28 Nov 2026: "The list card is wide and more what i want"): measured off the box's
     card (.jb-card, the green-edged box with its + and send), never the narrower text area inside it */
  const r = ((_caSl.inp.closest && _caSl.inp.closest('.jb-card')) || _caSl.inp).getBoundingClientRect();
  el.style.left = Math.max(8, r.left) + 'px';
  el.style.width = Math.max(260, r.width) + 'px';
  /* a box near the top of the window (the ✦ ask bar under the top bar,
     21 Oct 2026) has its list BELOW it, where there is room */
  if (r.top < 200 && innerHeight - r.bottom > r.top){
    el.style.bottom = 'auto'; el.style.top = Math.round(r.bottom + 6) + 'px';
    el.style.maxHeight = Math.max(160, Math.min(CA_SL_TALL, innerHeight - r.bottom - 16)) + 'px';
  } else {
    el.style.top = 'auto';
    el.style.bottom = Math.max(8, innerHeight - r.top + 6) + 'px';
    el.style.maxHeight = Math.max(160, Math.min(CA_SL_TALL, r.top - 16)) + 'px';
  }
  const on = el.querySelector('.ca-opt.on'); if (on && on.scrollIntoView) try { on.scrollIntoView({ block: 'nearest' }); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caSlPaint', _);}
}
function caSlClose(){ _caSl = null; const el = document.getElementById('ca-slash'); if (el) el.remove(); }
function caSlTake(i){
  const P = _caSl; const r = P && P.rows[i]; if (!r || r.kind === 'none') return;
  if (r.kind === 'cmd' || r.kind === 'ct' || r.kind === 'doc'){ caSlClose(); caSlashTake(P.inp, r); return; }
  P.inp.value = ''; caSlClose();
  /* A PAGE THAT KEEPS WORK leaves through its own way out (the template
     builder's tbLeave keeps what was typed): the box names it, `_caLeave` */
  const leave = P.inp && typeof P.inp._caLeave === 'function' ? P.inp._caLeave : null;
  if (leave) leave(() => caPlaceRun(r.k)); else caPlaceRun(r.k);
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function' && !document._caSlWired){
  document._caSlWired = true;
  document.addEventListener('input', e => { const t = e.target; if (t && t.matches && t.matches('[data-ca-slash]')) caSlRead(t); });
  document.addEventListener('keydown', e => {
    const t = e.target; if (!_caSl || !t || t !== _caSl.inp) return;
    const n = _caSl.rows.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); e.stopPropagation(); _caSl.on = (_caSl.on + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; caSlPaint(); return; }
    if (e.key === 'Enter' || e.key === 'Tab'){ e.preventDefault(); e.stopPropagation(); caSlTake(_caSl.on); return; }
    if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); caSlClose(); }
  }, true);
  document.addEventListener('mousedown', e => {
    const o = e.target && e.target.closest ? e.target.closest('[data-ca-sl]') : null;
    if (o){ e.preventDefault(); caSlTake(Number(o.getAttribute('data-ca-sl'))); return; }
    if (_caSl && !(e.target && e.target.closest && e.target.closest('#ca-slash, [data-ca-slash]'))) caSlClose();
  });
}

/* ---- THE TWO WORDS THAT ANSWER WITH A CARD ----
   SHARE: two choices, each the existing door (the send screen; a colleague
   through the pass Jambo already prepares). HELP: the words, said once. */
function caGoCardHtml(a, i){
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null;
  /* A PAGE THAT CANNOT NARROW AS ASKED says so in the line above, and offers
     both ways on: the Contracts place narrowed (when any match), or the page */
  if (a.narrowOff && a.narrow){
    const N = a.narrow, any = Array.isArray(N.ids) && N.ids.length > 0, page = String(_caT('ca_w_' + a.place));
    const B = (act, label, lead) => `<button type="button" class="ui-btn ui-btn-sm${lead ? ' ui-btn-primary' : ''}" data-ca-act="${act}" data-ca-turn="${i}">${_caE(label)}</button>`;
    return `<div class="ca-card" data-ca-card="${i}" data-ca-and><div class="ca-acts">${any ? B('andlist', _caT('ca_and_on_contracts', { n: N.n }), true) : ''}${B('andpage', _caT('ca_and_open_page', { page: page.charAt(0).toUpperCase() + page.slice(1) }), !any)}</div></div>`;
  }
  if (a.place === 'share' && c && !a.missing){
    const them = String(c.counterparty || '').trim();
    const B = (act, label, lead) => `<button type="button" class="ui-btn ui-btn-sm${lead ? ' ui-btn-primary' : ''}" data-ca-act="${act}" data-ca-turn="${i}">${_caE(label)}</button>`;
    return `<div class="ca-card" data-ca-card="${i}"><div class="ca-ct">${_caE(_caT('ca_share_title', { ref: caRef(c) }))}</div>
      <p class="ca-foot" style="margin-top:0">${_caE(_caT('ca_share_says'))}</p>
      <div class="ca-acts">${B('shareout', them ? _caT('ca_share_out', { who: them }) : _caT('ca_share_out_none'), true)}${B('sharein', _caT('ca_share_in'))}</div></div>`;
  }
  /* DRAFT A NEW AGREEMENT (step 3, as the demo draws it): one sentence, and
     the one form. OUR PAPER OR THEIRS (owner, 15 Oct 2026: "you do not have
     an option to choose between that and an uploaded paper"): the card asks
     which, and each answer is the existing door — the form (caDraftForm) or
     the file picker the wall's "upload" uses (CA_GO.upload) */
  /* A READ-ONLY ACCOUNT'S "new agreement" keeps its card: the refusal, who lifts it and Ask an
     admin (owner picked "On the card", 22 Oct 2026); everyone else gets the one sheet (caGo) */
  if (a.place === 'draft' && !((typeof canEdit !== 'function') || canEdit())){
    const may = false, no = _caT('ca_wall_head');
    /* A "NO" THAT HELPS: greyed, the reason under the words and the ask as the one filled button (draftWallActHtml) */
    const B = (act, label, lead) => may ? `<button type="button" class="ui-btn ui-btn-sm${lead ? ' ui-btn-primary' : ''}" data-ca-act="${act}" data-ca-turn="${i}">${_caE(label)}</button>`
      : `<button type="button" class="ui-btn ui-btn-sm" disabled aria-disabled="true" title="${_caE(no)}">${_caE(label)}</button>`;
    return `<div class="ca-card ca-dr" data-ca-card="${i}"><div class="ca-ct">${_caE(_caT('ca_dr_title'))}</div>
      <p class="ca-foot" style="margin-top:0">${_caE(_caT('ca_dr_says'))}</p>${may ? '' : draftWallWhyHtml()}
      <div class="ca-acts">${may ? '' : draftWallActHtml()}${B('draftform', _caT('ca_dr_ours'), true)}${B('draftupload', _caT('ca_dr_theirs'), false)}</div></div>`;
  }
  /* WHAT COMES NEXT: the chips' own steps, each the chip's own press; with none, said */
  if (a.place === 'next' && c && !a.missing){
    const L = caNextSteps(c);
    const btns = L.map((k, n) => `<button type="button" class="ui-btn ui-btn-sm${n === 0 ? ' ui-btn-primary' : ''}" data-ca-act="next:${_caE(k)}" data-ca-turn="${i}">${_caE(caNextLabel(k))}</button>`).join('');
    return `<div class="ca-card" data-ca-card="${i}"><div class="ca-ct">${_caE(_caT('ca_next_title', { ref: caRef(c) }))}</div>
      ${L.length ? `<div class="ca-acts">${btns}</div>` : `<p class="ca-why">${_caE(_caT('ca_next_none'))}</p>`}</div>`;
  }
  if (a.place === 'help'){
    return `<div class="ca-card" data-ca-card="${i}"><div class="ca-ct">${_caE(_caT('ca_help_title'))}</div>
      <p class="ca-foot" style="margin-top:0">${_caE(_caT('ca_help_places'))}</p>
      <p class="ca-foot" style="margin-top:0">${_caE(_caT('ca_help_work'))}</p>
      <p class="ca-foot" style="margin-top:0">${_caE(_caT('ca_help_rest'))}</p>
      <p class="ca-foot" style="margin-top:0">${_caE(_caT('ca_help_book'))}</p></div>`;
  }
  /* JAMBO SAYS WHAT HE DID (round 4, "The Legora way", owner's overnight build of 28 Oct 2026): under his line on
     the newest turn that moved the reader, the way back and the way to say it again — in his conversation, no band */
  if (a.said && !a.missing && typeof intel !== 'undefined' && intel && Array.isArray(intel.history) && i === intel.history.length - 1){
    return `<div class="ca-echo" data-ca-card="${i}"><button type="button" class="ui-btn ui-btn-sm" data-ca-act="goback" data-ca-turn="${i}">${_caE(_caT('ca_echo_back'))}</button>`
      + `<button type="button" class="ui-link" data-ca-act="reword" data-ca-turn="${i}">${_caE(_caT('ca_echo_reword'))}</button></div>`;
  }
  return '';
}
/* THE SAME, AT THE TOP OF THE FACE HE LANDED ON (round 4 as drawn): while the newest turn is the move and the
   conversation itself is not on screen, his card stands under the panel's trail — what you said, what he did, and
   the two presses; the next word asked, or Not this, puts it away */
function caEchoHtml(){
  if (typeof intel === 'undefined' || !intel || !Array.isArray(intel.history) || !intel.history.length) return '';
  const i = intel.history.length - 1, m = intel.history[i], a = m && m.act;
  if (!a || a.kind !== 'go' || !a.said || a.missing) return '';
  if (typeof jamboSayCardHtml !== 'function') return '';
  const line = _caT('ca_echo_said', { words: a.said }) + ' ' + caGoSay(a);
  const foot = `<button type="button" class="ui-btn ui-btn-sm" data-ca-act="goback" data-ca-turn="${i}">${_caE(_caT('ca_echo_back'))}</button>`
    + `<button type="button" class="ui-link" data-ca-act="reword" data-ca-turn="${i}">${_caE(_caT('ca_echo_reword'))}</button>`;
  return `<div class="ca-echo-top">${jamboSayCardHtml({ text: line, foot, attrs: ' data-ca-echo', close: `data-ca-act="echoshut" data-ca-turn="${i}"` })}</div>`;
}
function caGoPress(a, act){
  /* round 4: "Not this, go back" returns to where the words were typed; "Change what I said" puts the words back in
     the box, ready to edit, and sends nothing */
  /* THE × (owner, 11 Nov 2026): the card goes, the reader stays where they are; nothing else is pressed */
  if (act === 'echoshut'){ a.said = ''; document.querySelectorAll('.ca-echo-top').forEach(n => n.remove()); return true; }
  if (act === 'goback'){ a.said = '';
    /* back to where the words were typed (a.from, read as they were sent) */
    const ok = a.from ? caPlaceGo(a.from) : caGo({ kind: 'go', place: 'back', state: 'ready' });
    if (typeof caGoRepaint === 'function') caGoRepaint(); return ok; }
  if (act === 'reword'){
    const inp = document.getElementById('igd-input'); const w = String(a.said || '');
    if (inp){ inp.value = w; try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caGoPress (1)', _);}
      if (typeof fieldFocus === 'function') fieldFocus(inp); else inp.focus(); try { inp.setSelectionRange(w.length, w.length); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caGoPress (2)', _);} }
    return !!inp;
  }
  /* "Upload their paper" is the reader's own press: the picker itself */
  if (a.place === 'draft'){ if (act === 'draftform') caDraftForm(null); else if (act === 'draftupload'){ if (!caMayAdd()) return; if (typeof pdDropPick === 'function') pdDropPick(); else CA_GO.upload(); } return; }
  /* a page that cannot narrow as asked: the Contracts place narrowed, or the page itself */
  if (a.narrowOff && a.narrow){
    if (act === 'andlist') return caGo({ kind: 'go', place: 'contracts', narrow: Object.assign({}, a.narrow), state: 'ready' });
    if (act === 'andpage') return caGo({ kind: 'go', place: a.place, state: 'ready' });
    return;
  }
  const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null; if (!c) return;
  if (String(act).startsWith('next:')){ caNextRun(c, String(act).slice(5)); return; }
  if (act === 'shareout'){ if (typeof openShareModal === 'function') Promise.resolve(openShareModal(c)).catch(err => globalThis.hatiQuiet?.('copilotacts:caGoPress (3)', err)); return; }
  if (act === 'sharein'){
    const inp = document.getElementById('igd-input'); if (!inp) return;
    inp.value = `${_caT('ca_chip_send_word')} #${caRef(c)} ${_caT('ca_chip_send_to')} @`;
    _caChosen.set('#' + caRef(c), { kind: 'contract', id: c.id, name: c.name || '' });
    _caShareIn = c.id;
    try { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caGoPress (4)', _);}
    caPopRead(inp);
  }
}
if (typeof document !== 'undefined' && !document._caBackWired){
  document._caBackWired = true;
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest ? e.target.closest('[data-ca-back]') : null; if (!b) return;
    e.preventDefault(); caTrailBack(); caGoRepaint();
  });
}

/* ---- "WHICH CONTRACT DID YOU MEAN?" — two or three named alike ----
   Drawn as Jambo's other cards (.ca-card, .ca-acts), one press each, each
   button the contract's number and name; the press is what was asked of it
   (its paper, its brief, its history…), moved by caGo. Never a guess. */
function caPickCardHtml(a, i){
  if (!a || a.kind !== 'cpick') return '';
  const title = `<div class="ca-ct">${_caE(_caT('ca_cpick_title'))}</div>`;
  if (a.state === 'done'){
    const c = a.chose && typeof getContract === 'function' ? getContract(a.chose) : null;
    return `<div class="ca-card" data-ca-card="${i}" data-ca-cpick>${title}<p class="ca-said is-ok">${_caE(_caT('ca_cpick_done', { ref: c ? caRef(c) : '' }))}</p></div>`;
  }
  const btns = (a.picks || []).map((id, n) => { const c = typeof getContract === 'function' ? getContract(id) : null; if (!c) return '';
    return `<button type="button" class="ui-btn ui-btn-sm${n === 0 ? ' ui-btn-primary' : ''}" data-ca-act="cpick:${_caE(id)}" data-ca-turn="${i}">${_caE(caRef(c) + ' · ' + (c.name || ''))}</button>`; }).join('');
  return `<div class="ca-card" data-ca-card="${i}" data-ca-cpick>${title}<div class="ca-acts">${btns}</div></div>`;
}
function caPickPress(i, act){
  const m = caTurn(i); const a = m && m.act; if (!a || a.kind !== 'cpick' || a.state !== 'ready' || !String(act).startsWith('cpick:')) return;
  const id = String(act).slice(6); if (!(a.picks || []).includes(id)) return;
  const then = a.then === 'amend' ? 'document' : (CA_PLACES.some(p => p.k === a.then) ? a.then : 'document');
  const go = { kind: 'go', place: then, cid: id, state: 'ready' };
  a.state = 'done'; a.chose = id;
  try { intel.history.push({ role: 'assistant', text: _caE(caGoSay(go)), act: go }); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caPickPress (1)', _);}
  if (typeof renderIntelDock === 'function') try { renderIntelDock(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caPickPress (2)', _);}
  caGo(go);
}
/* ---- ON HOME, WHAT THE ONE READER READ IS DONE IN JAMBO'S PANEL ----
   intelAsk asks this first, before the screen in front's own reader: a move
   is said in one line and made (caGo); a card waits for its press; a number
   nobody here can see is said so; a question about a named contract is
   asked OF that contract — its paper opened on Home and the question put to
   Jambo with its wording (igPaperAsk, the held ask's own path), the box's
   Ask press being the press and its cost the box's own line. Answers whether
   it took the words; "bring up" is the Board's (it answers false). */
function caHomeRun(q, a){
  if (!a || typeof intel === 'undefined' || !intel || !Array.isArray(intel.history)) return false;
  const paint = () => { if (typeof renderIntelDock === 'function') try { renderIntelDock(); } catch (_){ globalThis.hatiQuiet?.('copilotacts:paint', _);} };
  const land = at => { if (typeof landOn === 'function') try { landOn(() => document.querySelector(`#ig-dock [data-ca-card="${at}"]`)); } catch (_){ globalThis.hatiQuiet?.('copilotacts:land', _);} };
  if (a.kind === 'hand') return false;
  if (a.kind === 'noref'){ intel.history.push({ role: 'user', text: q }, { role: 'assistant', text: _caE(caUnderstandSay(a)) }); paint(); return true; }
  /* WHAT CANNOT BE MOVED TO IS SAID (js/navmap.js): a clause not there, which of two was meant (with the choices) */
  if (a.kind === 'navsay'){ intel.history.push({ role: 'user', text: q }, Object.assign({ role: 'assistant', text: _caE(a.text) }, a.choices ? { choices: a.choices } : {})); paint(); return true; }
  if (a.kind === 'cpick' || a.kind === 'door'){
    intel.history.push({ role: 'user', text: q }, { role: 'assistant', text: a.kind === 'door' ? _caE(_caT('ca_intro_job')) : '', act: a });
    paint(); land(intel.history.length - 1); return true;
  }
  if (a.kind === 'ask'){
    const c = a.cid && typeof getContract === 'function' ? getContract(a.cid) : null; if (!c) return false;
    if (typeof codeNameStop === 'function' && codeNameStop(c)) return true;
    /* the paper up IS this contract: the box's own path asks it (igPaperAsk) */
    if (typeof igPaperUp === 'function' && igPaperUp() && intel.paper && String(intel.paper.id) === String(c.id)) return false;
    if (typeof igPaperAsk !== 'function') return false;
    if (typeof pdOpenOnHome === 'function') try { pdOpenOnHome(c.id, 'copilot'); } catch (_){ globalThis.hatiQuiet?.('copilotacts:caHomeRun', _);}
    intel.history.push({ role: 'user', text: q });
    intel.busy = true; paint();
    Promise.resolve().then(() => igPaperAsk(q, c.id))
      .catch(e => { intel.history.push({ role: 'assistant', err: true, text: _caE((e && e.message) || String(e)) }); })
      .then(() => { intel.busy = false; paint(); }).catch(err => globalThis.hatiQuiet?.('copilotacts:caHomeRun (chain)', err));
    return true;
  }
  if (a.kind !== 'go') return false;
  const card = (caIsCardWord(a.place) || !!a.narrowOff) && !a.missing;
  /* JAMBO SAYS WHAT HE DID (round 4): the words that moved the reader ride on the act, for "Change what I said" */
  if (!card && !a.missing){ a.said = String(q || '');
    /* a contract's number in the words first opened it (jamboRefGo): the place before that is where they were typed */
    const f = jamboRefGo._from; a.from = (f && f.q === q && Date.now() - f.at < 15000) ? f.p : caPlaceNow(); jamboRefGo._from = null; }
  intel.history.push({ role: 'user', text: q }, Object.assign({ role: 'assistant', text: _caE(caGoSay(a)), act: a }, caAnswerIds(a)));
  paint();
  caGo(a);
  /* the Board drew it and said what (caGoNarrowed → hbAsk): its own line stands, as the Board's box would say it */
  { const said = caBoardSaidTake(); if (said){ const m = intel.history[intel.history.length - 1]; if (m && m.act === a){ m.text = said; Object.assign(m, typeof hbTakeMeta === 'function' ? hbTakeMeta() : {}, typeof hbBoardReplyMeta === 'function' ? hbBoardReplyMeta() : {}); paint(); } } }
  if (card) land(intel.history.length - 1);
  return true;
}
Object.assign(window, { CA_GO_LEAD, CA_AND_JOIN, CA_AND_TAIL, CA_AND_PLACES, CA_AND_WORDS, CA_AND_NARROWS, CA_AND_SAY_MAX, caAndPlaceAt, caNarrowOf, caSayCut, caReadPlaceAnd, caReadGoPlace,
  caRefCanon, caRefNum, CA_FIND_PICKS, CA_FIND_TERMS_MAX, CA_FIND_NOUN, CA_FIND_MANY, CA_FIND_LEAD, CA_FIND_SKIP, caBookIndex, caFindTerms, caContractOf, CA_CONTRACT_ACTS, caContractActOf, CA_CONTRACT_FRAME, CA_CONTRACT_ASKS, CA_CONTRACT_BRING,
  caReadContract, caReadNarrowOnly, caUnderstand, caLeavesFor, caUnderstandSay, caGoNarrowed, caMapNarrow, caNarrowSay, caBriefKept, caBriefOpen, caPickCardHtml, caPickPress, caHomeRun });
Object.assign(window, { JB_PAGE_PLACES, JB_DRAFT_NOT, jamboDraftAsk, caLastDraftSentence, jamboScratchGo, jamboDraftGo, SAY_NUM_RE, SAY_NAME_RE, SAY_ALL_RE, sayEditOf, sayClauseByName, sayWordingOf, jamboSayGo, jamboPageWordOf, jamboPageGo, JB_REF_OPEN_RE, jamboRefOf, jamboRefGo, jamboOnExplorer, jamboRefAskThere, CA_PLACES, CA_PLACE_LEAD, CA_PLACE_MAX, CA_PLACE_MIN_TYPED, caPlaceOf, caOnBoard, caReadPlace, CA_USES_KEY, caUses, caUseBump, CA_SLASH, CA_SLASH_MAX, caSlashWord, caSlashRows, caSlashGoHtml,
  caEchoHtml, caPlaceGo, CA_TRAIL_MAX, caPlaceNow, caTrailPush, caTrailSeen, caTrailTop, caTrailLabel, caTrailBack, caBackRowHtml, caHomeFace, caHomeWall, caRoomTab, CA_GO, caGoSay, caGo, caGoRepaint,
  caPlaceRows, caPlaceRun, CA_CARD_WORDS, caIsCardWord, caTakesWords, caHandHome, caAskAnywhere, CA_SL_MAX, CA_SL_TALL, caSlRead, caSlPaint, caSlClose, caSlTake, caGoCardHtml, caGoPress, CA_CHIPS, CA_CHIPS_WALL, CA_CHIP_WALL_WORD, caChipLead });
/* ANSWER WHERE YOU STAND (the imports trial): published after its definitions */
Object.assign(window, { CA_HERE_FACTS, CA_HERE_LIST, CA_HERE_PAGE_RE, CA_HERE_ACT_RE, CA_HERE_SEE_RE, CA_HERE_ALL_RE, CA_HERE_EXTRA_RE, CA_HERE_GROUP_PLACES, CA_HERE_OTHER_RE, CA_HERE_CONTRACT_RE, CA_HERE_MAX, caHereScreen, caHereFact, caHereRead, caHereOnList, caHereCardHtml, caHerePress });

/* Jambo finds the way (22 Oct 2026) */
Object.assign(window, { CA_WHERE_RE, CA_STD_WORD, caOpenStandards, CA_MENU_LOOSE, caPlaceStd });
Object.assign(window, { CA_CMD_CT, CA_CMD_CT_MAX, caCmdRefOf, caCmdCtRows, caCmdDocRows, caSlashList, caSlashTake, CA_CMD_ROWS_MAX, CA_CHASE_DAYS, caCmdHostOf, caCmdSay, caCmdRowHtml, caCmdTurnHtml, caCmdChaseRows, caCmdApproveRows, caCmdStdOf, caCmdAmendRows, caCmdAct, caCmdTyped, CA_CMDS, CA_CMD_NB_MAX, CA_SINCE_KEY, CA_AMN_MAX, CA_AMN_BATCH, caCmdAmnTurn, caCmdAmnHtml, caCmdAmnPaint, caCmdAmnAskable, CA_AMN_PH_IDS, caCmdAmnPhSync, caCmdAmnReword, caCmdAmendMany, caCmdAmnCreate, CA_CHECK_KEY, CA_CHECK_TONE, caCmdCheckStampOf, caCmdCheckKept, caCmdCheckKeep, caCmdCheckRing, caCmdCheckHtml, caCmdCheck, caCmdCheckFile, caCmdHandRead, caCmdHandHtml, caCmdHandText, caCmdHandTurn, caCmdHandover, CA_CHASE_LATE, caCmdChaseAll, caCmdChaseWhen, caCmdChaseHtml, caCmdChase, caCmdChaseOne, CA_REQ_ITEMS_MAX, caCmdReqOwed, caCmdReqContact, caCmdReqHtml, caCmdReqDraft, caCmdRequest, caCmdApproveSort, caCmdApproveHtml, caCmdApprove, caCmdApproveMany, caCmdApproveUndo, CA_PREP_BADGE, CA_PREP_ORDER, CA_PREP_GLUE, caCmdPrepAsk, caCmdPrepOurs, caCmdPrepRead, caCmdPrepCall, caCmdPrepWhen, caCmdPrepHtml, caCmdPrepText, caCmdPrepare, CA_CHANGED_DAYS, CA_CHANGED_GROUPS, CA_CHANGED_READ, CA_CHG_KIND, caCmdMark, caCmdMarkSeen, caCmdEndOf, CA_CHG_PERIODS, caCmdChgStart, caCmdChgDay, caCmdChgRead, caCmdChgCount, caCmdChgCtx, caCmdChgChipsHtml, caCmdChgHtml, caCmdChgPeriodOf, caCmdChgRepaint, caCmdChgTurn, caCmdTrailSince, caCmdBookMoves, caCmdDaySaid, caCmdWhenSaid, caCmdChangedHtml, caCmdChanged, caCmdWord, caCmdNbDocs, caCmdRows, caCmdFill, caSlHeadOf, caCmdGoHtml });

/* the last answer's set, and the Board's own line (24 Oct 2026) */
Object.assign(window, { CA_DRAFT_ANALYSIS, CA_THESE_RE, caLastSet, caReadThese, caBoardSaidTake });
/* ---- WHAT JAMBO COULD NOT PLACE BECOMES A LESSON (round 8 "The SAP way", owner's yes 29 Oct 2026: no names,
   kept 90 days) ----
   Words TYPED in a Jambo box that no free reader moved (not a page's name, not a contract's number, not a taught
   phrase) go to his brain as before; they are only HELD here, in this tab, for a minute. If in that minute the
   person moves to another page THEMSELVES (not by Jambo's own move: caGo, navGo and his goto stamp jamboMovedNow),
   the words were not placed where they meant — the sentence, the page it was typed on, the contract on the paper
   (its reference, never a name) and where they went next are sent (POST /api/jambo/unplaced). Nothing names who
   typed it: the server keeps no person on the row, and drops it after 90 days. An admin teaches a sentence from
   Settings › Jambo ("means Approvals"); the taught phrase then moves like a page's name, free (jamboLessonOf). */
const JB_UNPLACED_NEXT_MS = 60000;   // how long held words wait for the person's next move
const JB_OWN_MOVE_MS = 4000;         // a page change this soon after Jambo's own move is his, not the person's
let _jbUnplaced = null, _jbMovedAt = 0, _jbLessons = null;
function jamboMovedNow(){ _jbMovedAt = Date.now(); }
function jamboLessonKey(q){ return String(q || '').trim().toLowerCase().replace(/[’‘]/g, "'").replace(/^\//, '').replace(/[?.!]+$/, '').replace(/\s+/g, ' ').trim().slice(0, 200); }
function jamboLessonOf(q){
  const k = jamboLessonKey(q); if (!k || !_jbLessons) return null;
  const place = _jbLessons[k]; if (!place || !JB_PAGE_PLACES.includes(place) || !CA_PLACES.some(x => x.k === place)) return null;
  return { kind: 'go', place, cid: null, slash: false, state: 'ready', page: true, taught: true };
}
async function jamboLessonsLoad(){
  if (typeof api !== 'function' || !(typeof API_MODE === 'function' && API_MODE())) return _jbLessons;
  try { const r = await api('jambo/lessons'); _jbLessons = (r && r.lessons) || {}; } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboLessonsLoad', _); _jbLessons = _jbLessons || {}; }
  return _jbLessons;
}
function jamboLessonsSet(map){ _jbLessons = map || {}; }
function jamboUnplacedNote(q){
  const text = String(q || '').trim(); if (!text || text.length > 200) return;
  const v = (typeof state === 'object' && state) ? state.view : '';
  let ref = ''; try { const c = (typeof pdContract === 'function') ? pdContract() : null; ref = c ? String((typeof contractRef === 'function') ? contractRef(c) : c.id) : ''; } catch (_){ globalThis.hatiQuiet?.('copilotacts:jamboUnplacedNote', _); ref = ''; }
  _jbUnplaced = { text, page: v, ref, at: Date.now() };
}
function jamboUnplacedNext(view){
  const u = _jbUnplaced; if (!u) return false;
  if (Date.now() - u.at > JB_UNPLACED_NEXT_MS){ _jbUnplaced = null; return false; }
  if (!view || view === u.page) return false;
  _jbUnplaced = null;
  if (Date.now() - _jbMovedAt < JB_OWN_MOVE_MS) return false;
  if (typeof api !== 'function' || !(typeof API_MODE === 'function' && API_MODE())) return false;
  api('jambo/unplaced', 'POST', { text: u.text, page: u.page, ref: u.ref, next: view }, { quiet: true }).catch((err) => { globalThis.hatiQuiet?.('copilotacts:jamboUnplacedNext', err);});
  return true;
}
Object.assign(window, { JB_UNPLACED_NEXT_MS, JB_OWN_MOVE_MS, jamboMovedNow, jamboLessonKey, jamboLessonOf, jamboLessonsLoad, jamboLessonsSet, jamboUnplacedNote, jamboUnplacedNext });
