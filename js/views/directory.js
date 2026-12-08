/* ============================================================
   THE DIRECTORY — FACES (owner picked it 13 Oct 2026, off the "Directory
   Three Ways" artifact: "Go with faces, build it and merge")
   ============================================================
   Everyone HaTi deals with, inside and outside, as a wall of contact cards
   with an A to Z edge, under the band every list page wears (the tabs, the
   filters beside them), with the inspector's panel showing the chosen
   person's contracts and the doors onto them.

   A READING, NOTHING FILED. Three places HaTi already keeps are read and
   joined by email address, at paint time, in the browser:
     · the roster the browser already holds (getUsers() — the staff
       directory this page was from 14 Aug to 13 Oct 2026; the phone still
       draws that list, off dirPeople below, so the two shells cannot
       disagree about who works here);
     · every contract's own people list — the one address book for the
       other side (contactsOf), our own rows on it (participantsOf), the
       owner stamp, and the people who worked on it (participantsAuto);
     · the admin's imported list (orgDirectory): a person it names whom no
       contract names yet is "Not on a contract".
   ONE PERSON IS ONE ADDRESS across contracts: the same signer on four
   contracts is one card with four contracts behind it. Nothing here writes.
   A name or an address is corrected on the contract, through the one
   writer, and this page follows. Being listed here grants nothing.

   THE STREAM WALL STANDS because the list is state.contracts, which the
   server has already filtered to the streams this reader may open; the
   counts are of the contracts loaded and the card's foot says so when the
   book is longer (the Parties page's own rule). HaTi has no person record of
   its own and this page adds none — one fact, one home.

   WHAT IS NOT ON IT, STILL. The admin-only facts about a colleague are not
   in a non-admin's browser and this page asks for none of them (f202 pins
   the absence against the renderer's source and against a real restricted
   member's bootstrap). Adding people stays where it is: a colleague in
   Settings → People, an outside person on a contract, a list in Settings →
   Signer directory.
   ============================================================ */

/* Per sitting: the tab, the find box and the three filters. A refresh puts
   them back through PLACE_PARTS (dirPlace / dirPlacePut). */
/* PEOPLE AS A TABLE (round 19, "The SAP way", the People scene; the owner's
   "build all the gaps", 18 Oct 2026, reverses the 13 Oct face cards): the
   side is a labelled box now, not tabs (`tab` keeps its name and values);
   `hati` is the Role in HaTi box; `shown` how many rows the table draws
   (DIR_PAGE at a time, "12 of 46 shown · Show more"). */
const _dir = { tab: 'all', q: '', party: 'all', hati: 'all', stream: 'all', shown: 0 };
const DIR_TABS = ['all', 'ours', 'theirs', 'none'];
const DIR_PAGE = 12;
const DIR_SEAT = 'directory';
/* A colleague's panel lists this many of their contracts; the rest are one
   press away on the Contracts page. */
const DIR_NAMED_MAX = 6;
/* The roles in the order a card says them: ours first, then theirs. */
const DIR_ROLE_ORDER = ['owner', 'sign', 'approve', 'review', 'contribute', 'read', 'cpsign', 'negotiate', 'advise', 'cpread'];

const _dE = s => (typeof esc === 'function') ? esc(s)
  : String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const _dStr = v => String(v == null ? '' : v).trim();
const _dFold = v => _dStr(v).toLowerCase();
function _dCall(n, ...a){
  try { const f = (typeof window !== 'undefined') ? window[n] : undefined; return typeof f === 'function' ? f(...a) : null; }
  catch (_) { globalThis.hatiQuiet?.('views/directory:_dCall', _); return null; }
}
function _dLoc(){ return (typeof langLocale === 'function') ? langLocale() : undefined; }

/* ---- THE ROSTER, IN THE ORDER THE PHONE AND THE "OUR PEOPLE" TAB SHARE ----
   Admins first (knowing who to ask is the main reason to look), then
   everybody else by name. NOT by role generally — 'Editor' above 'Viewer'
   would be a hierarchy this product does not otherwise draw. */
function dirPeople(){
  const users=((typeof getUsers==='function'?getUsers():[])||[]).slice();
  const key=u=>String(u.name||u.email||'').toLocaleLowerCase();
  return users.sort((a,b)=>{
    const aa=a.role==='admin'?0:1, bb=b.role==='admin'?0:1;
    if(aa!==bb) return aa-bb;
    return key(a)<key(b)?-1:key(a)>key(b)?1:0;
  });
}

/* ---- SMALL READINGS ---- */
function dirRoleName(role){ return (typeof roleName === 'function') ? (roleName(role) || '') : _dStr(role); }
function dirRoleWord(k){ return (typeof participantRoleLabel === 'function') ? participantRoleLabel(k) : _dStr(k); }
/* a colleague's role said short, as the person's Named on list draws it
   ("approver", "owner"); a role without a short word keeps its long one */
const DIR_ROLE_NOUN = { owner: 'jl_role_owner', sign: 'jl_role_sign', approve: 'jl_role_approve', review: 'jl_role_review', contribute: 'jl_role_contribute', read: 'jl_role_read' };
function dirRoleNoun(k){ return DIR_ROLE_NOUN[k] ? i18t(DIR_ROLE_NOUN[k]) : dirRoleWord(k); }
function dirRoleWords(p){
  const roles = Array.isArray(p && p.roles) ? p.roles : [];
  return DIR_ROLE_ORDER.filter(k => roles.includes(k)).concat(roles.filter(k => !DIR_ROLE_ORDER.includes(k))).map(dirRoleWord).join(' · ');
}
function dirContracts(){
  const all = (typeof state !== 'undefined' && state && Array.isArray(state.contracts)) ? state.contracts : [];
  return all.filter(c => c && !c.archived);
}
/* One party per name, whatever its case or spacing — the Parties page's own
   key, so "Open party" from here lands on the same shelf. */
function dirPartyKey(name){ return (typeof cuKeyOf === 'function') ? cuKeyOf(name) : _dFold(name).replace(/\s+/g, ' '); }
function dirExpired(c){
  if (typeof cuBucket === 'function') return cuBucket(c) === 'expired';
  return (typeof contractExpired === 'function') ? !!contractExpired(c) : false;
}
function dirStreamName(id){
  const F = (typeof window !== 'undefined' && window.FOLDERS && typeof window.FOLDERS === 'object') ? window.FOLDERS : null;
  return (F && F[id] && F[id].name) || '';
}
function dirInitials(name){
  return nameInitials(_dStr(name), '—');
}
function dirAvHtml(p){
  const who = (p && (p.name || p.email)) || '—';
  return (typeof window !== 'undefined' && typeof window.regAvatarHtml === 'function') ? window.regAvatarHtml(who)
    : `<span class="reg-av av-4" aria-hidden="true">${_dE(dirInitials(who))}</span>`;
}
/* The party an outside row belongs to: its own party where the record names
   several, else the counterparty — the first outside party, always. */
function dirPartyNameOf(c, partyId){
  const theirs = _dCall('partiesTheirs', c);
  const list = Array.isArray(theirs) ? theirs : [];
  const hit = partyId ? list.find(p => p && String(p.id) === String(partyId)) : null;
  if (hit && _dStr(hit.name)) return _dStr(hit.name);
  if (_dStr(c && c.counterparty)) return _dStr(c.counterparty);
  return list.length && _dStr(list[0].name) ? _dStr(list[0].name) : '';
}

/* The colleagues a contract names by the rules and the route, RAW: rule
   steps naming a member (approvalState's chain — a member, never a role),
   open questions to a person by name (asksOf: an approval → approve, a
   review or a look → review), and our own rows on the signing route
   (signerPlan). Reads only; nothing is initialised or written. */
function dirNamedRoles(c){
  const out = [];
  if (!c) return out;
  const live = c.status !== 'Signed' && c.status !== 'Declined' && !c._codeNamed;
  if (live){
    let st = null; try { st = (typeof approvalState === 'function') ? approvalState(c) : null; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirNamedRoles (1)', _); st = null; }
    ((st && st.chain) || []).forEach(x => { const a = x && x.approver;
      if (x && x.status !== 'approved' && a && a.kind === 'member' && a.id != null) out.push({ memberId: _dStr(a.id), name: _dStr(a.name), role: 'approve', asked: x.status === 'pending' }); });
    let asks = []; try { asks = (typeof asksOf === 'function') ? (asksOf(c) || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirNamedRoles (2)', _); asks = []; }
    asks.forEach(a => { if (a && a.state === 'open' && a.to && !a.to.role && (a.to.id || a.to.name))
      out.push({ memberId: _dStr(a.to.id), name: _dStr(a.to.name), role: a.kind === 'review' || a.kind === 'look' ? 'review' : 'approve', asked: true }); });
  }
  let plan = []; try { plan = (typeof signerPlan === 'function') ? (signerPlan(c) || []) : (Array.isArray(c.signerPlan) ? c.signerPlan : []); } catch (_){ globalThis.hatiQuiet?.('views/directory:dirNamedRoles (3)', _); plan = []; }
  plan.forEach(r => { if (r && r.party !== 'counterparty' && (r.memberId != null || r.email || r.name))
    out.push({ memberId: _dStr(r.memberId), email: _dStr(r.email), name: _dStr(r.name), role: 'sign' }); });
  return out;
}

/* ---- THE BOOK: every person once, with their party, roles and contracts ----
   Read RAW off the loaded list — no reading here creates a negotiation or
   touches a record. Fresh objects every time; nothing is cached across
   paints because the list under it changes. */
function dirBook(){
  const users = ((typeof getUsers === 'function' ? getUsers() : []) || []).filter(Boolean);
  const me = _dCall('currentUser') || {};
  const book = new Map(), byMail = new Map();
  const person = (key, seed) => {
    let p = book.get(key);
    if (!p){
      p = Object.assign({ key, side: 'none', id: '', name: '', email: '', title: '', role: '', hati: '', you: false,
        partyName: '', partyKey: '', roles: new Set(), on: new Map(), asked: new Map() }, seed || {});
      book.set(key, p);
    }
    return p;
  };
  const named = (p, c, role) => {
    if (!p || !c || !c.id) return;
    let set = p.on.get(c.id);
    if (!set){ set = new Set(); p.on.set(c.id, set); }
    const r = _dStr(role);
    if (r){ set.add(r); p.roles.add(r); }
  };
  /* 1. THE ROSTER. A colleague's key is their id, so a row can be found by
     the person rather than by whatever they typed as a name. */
  users.forEach(u => {
    const key = _dStr(u.id) || ('e:' + _dFold(u.email));
    const p = person(key, { side: 'ours', id: _dStr(u.id), name: _dStr(u.name), email: _dStr(u.email), title: _dStr(u.title),
      role: _dStr(u.role), hati: dirRoleName(u.role), you: !!(u.id != null && me && String(u.id) === String(me.id)) });
    if (p.email) byMail.set(_dFold(p.email), p);
  });
  const colleague = (email, memberId, name) => {
    const k = _dFold(email);
    if (k && byMail.has(k)) return byMail.get(k);
    const mid = _dStr(memberId);
    if (mid){ const u = users.find(x => String(x.id) === mid); if (u) return book.get(_dStr(u.id)) || null; }
    const nm = _dFold(name);
    if (nm){ const u = users.find(x => _dFold(x.name) === nm); if (u) return book.get(_dStr(u.id)) || null; }
    return null;
  };
  /* 2. THE CONTRACTS: the other side through the one address book, our side
     through the rows on the contract, its owner and who worked on it. */
  dirContracts().forEach(c => {
    const theirs = _dCall('contactsOf', c);
    (Array.isArray(theirs) ? theirs : []).forEach(r => {
      if (!r) return;
      const email = _dStr(r.email), name = _dStr(r.name);
      if (!email && !name) return;
      /* a colleague's own address on the other side is a slip on that
         contract, not a second person */
      if (email && byMail.has(_dFold(email))) return;
      const pName = dirPartyNameOf(c, r.partyId), pKey = dirPartyKey(pName);
      const key = email ? 'e:' + _dFold(email) : 'n:' + _dFold(name) + '@' + pKey;
      const p = person(key, { side: 'theirs', name, email });
      p.side = 'theirs';   /* an imported contact a contract now names */
      if (!p.name && name) p.name = name;
      if (!p.email && email) p.email = email;
      if (!p.partyName && pName){ p.partyName = pName; p.partyKey = pKey; }
      /* A CONTACT'S JOB TITLE AND PHONE (owner, 19 Nov 2026): kept on the contact's row, the first one found speaks */
      if (!p.title && _dStr(r.title)) p.title = _dStr(r.title);
      if (!p.phone && _dStr(r.phone)) p.phone = _dStr(r.phone);
      named(p, c, _dStr(r.role) || 'cpread');
    });
    const rows = _dCall('participantsOf', c);
    (Array.isArray(rows) ? rows : []).forEach(r => {
      if (!r) return;
      const side = (typeof participantSideOf === 'function') ? participantSideOf(r.role) : 'ours';
      if (side !== 'ours') return;
      named(colleague(r.email, r.memberId, r.name), c, _dStr(r.role) || 'read');
    });
    const auto = _dCall('participantsAuto', c);
    (Array.isArray(auto) ? auto : []).forEach(r => {
      if (!r) return;
      const p = colleague(r.email, r.memberId, r.name);
      if (!p) return;
      (Array.isArray(r.roles) && r.roles.length ? r.roles : ['contribute']).forEach(role => named(p, c, role));
    });
    const owner = _dCall('contractOwnerName', c);
    if (owner) named(colleague('', c.owner && c.owner.id, owner), c, 'owner');
    /* NAMED ON IT IN ANY ROLE, THE APPROVER AND THE SIGNER TOO (round 19's
       People scene as drawn: "Named on 12 contracts · 7 live", "MK-0391 ·
       Helio Energy AB · approver"): the rule steps that name a colleague, the
       questions put to them by name (the one ask list), and our signers on
       the route — the same readings "Waiting on" reads (dirWaitingOn), so a
       person waited on is never "named on" nothing. Live work only for the
       chain; a yes already given is participantsAuto's 'approve'. */
    dirNamedRoles(c).forEach(x => { const p = colleague(x.email, x.memberId, x.name); named(p, c, x.role);
      /* what is ASKED of them on it now (round 19: "Approval asked" on the row) */
      if (p && x.asked && !p.asked.has(c.id)) p.asked.set(c.id, x.role === 'review' ? 'review' : 'approval'); });
  });
  /* 3. THE IMPORTED LIST: a title for somebody already here, or a person
     nobody has named on a contract yet. */
  const imported = _dCall('orgDirectory');
  (Array.isArray(imported) ? imported : []).forEach(d => {
    if (!d) return;
    const k = _dFold(d.email);
    if (!k) return;
    const hit = byMail.get(k) || book.get('e:' + k);
    if (hit){
      if (!hit.title && _dStr(d.title)) hit.title = _dStr(d.title);
      if (!hit.name && _dStr(d.name)) hit.name = _dStr(d.name);
      return;
    }
    person('e:' + k, { side: 'none', name: _dStr(d.name), email: _dStr(d.email), title: _dStr(d.title) });
  });
  /* FINISH: the counts a card and a panel say. */
  const byId = new Map(dirContracts().map(c => [c.id, c]));
  return [...book.values()].map(p => {
    const ids = [...p.on.keys()].filter(id => byId.has(id));
    const cts = ids.map(id => byId.get(id));
    const on = p.on;
    return Object.assign(p, {
      roles: [...p.roles],
      contracts: ids,
      active: cts.filter(c => !dirExpired(c)).length,
      streams: [...new Set(cts.map(c => c.folder).filter(Boolean))],
      partyNames: [...new Set(cts.map(c => _dStr(c.counterparty)).filter(Boolean))],
      roleOn: id => [...(on.get(id) || [])],
      askedOn: id => (p.asked && p.asked.get(id)) || null,
    });
  });
}

/* ---- WHAT THE TABS AND FILTERS LEAVE ---- */
function dirMatches(p, o){
  const f = o || _dir;
  if (f.party && f.party !== 'all' && p.partyKey !== f.party) return false;
  if (f.role && f.role !== 'all' && !(p.roles || []).includes(f.role)) return false;
  /* Role in HaTi: a colleague's own role here (Admin · Editor · Viewer) */
  if (f.hati && f.hati !== 'all' && !(p.side === 'ours' && p.role === f.hati)) return false;
  if (f.stream && f.stream !== 'all' && !(p.streams || []).includes(f.stream)) return false;
  const q = _dFold(f.q);
  if (q){
    const hay = [p.name, p.email, p.partyName, p.title, p.side === 'ours' ? i18t('dir_our_side') : ''];
    if (!hay.some(s => _dFold(s).includes(q))) return false;
  }
  return true;
}
function dirOnTab(p, tab){ return tab === 'all' || !tab || p.side === tab; }
/* "OURS FIRST, THEN THEIRS, BY NAME" (round 19's list head): our people —
   the reader first — then the other side's, then anyone not on a contract;
   each by name */
const DIR_SIDE_RANK = { ours: 0, theirs: 1, none: 2 };
function dirSort(list, tab){
  const loc = _dLoc();
  const key = p => _dFold(p.name || p.email);
  const cmp = (a, b) => key(a).localeCompare(key(b), loc, { sensitivity: 'base' });
  const side = p => (p.side in DIR_SIDE_RANK) ? DIR_SIDE_RANK[p.side] : 3;
  return list.slice().sort((a, b) => (side(a) - side(b)) || ((a.you ? 0 : 1) - (b.you ? 0 : 1)) || cmp(a, b));
}
function dirRows(book, tab, o){
  const t = tab || _dir.tab;
  return dirSort((book || []).filter(p => dirOnTab(p, t) && dirMatches(p, o || _dir)), t);
}
/* The number on a tab is the rows behind it, with the other filters on. */
function dirTabCount(book, tab, o){ return (book || []).filter(p => dirOnTab(p, tab) && dirMatches(p, o || _dir)).length; }
function dirPeopleOfParty(key){ return dirBook().filter(p => p.partyKey === key); }

/* ---- THE PLACE A REFRESH PUTS BACK ---- */
/* the new look's own tab (_dirn) rides the place too, so a refresh lands on it (#762) */
function dirPlace(){ return { tab: _dir.tab, q: _dir.q, party: _dir.party, hati: _dir.hati, stream: _dir.stream, nl: _dirn }; }
function dirPlacePut(p){
  if (!p || typeof p !== 'object') return;
  if (typeof p.nl === 'string' && p.nl) _dirn = p.nl;
  _dir.tab = DIR_TABS.includes(p.tab) ? p.tab : 'all';
  _dir.q = p.q ? String(p.q) : '';
  _dir.party = p.party ? String(p.party) : 'all';
  _dir.hati = ['admin', 'legal', 'viewer'].includes(p.hati) ? p.hati : 'all';
  _dir.shown = 0;
  _dir.stream = p.stream ? String(p.stream) : 'all';
}

/* ---- THE DOORS ---- */
/* From the Parties panel: this party's people, already narrowed to it. The
   number on that door is the rows this lands on (dirPeopleOfParty). */
function dirOpenParty(key){
  _dir.tab = 'all'; _dir.q = ''; _dir.hati = 'all'; _dir.stream = 'all'; _dir.shown = 0;
  _dir.party = key ? String(key) : 'all';
  if (typeof setView === 'function') setView('directory'); else renderDirectory();
  /* the list head's box shows the words this door cleared (a question left in it goes) */
  _dCall('lhBoxSet', DIR_SEAT);
  _dCall('placeSave');
}
/* ONE PERSON FROM ELSEWHERE (the Parties panel's "People at …"): the table
   with nothing narrowing it away, that person chosen, and LAND ON IT — their
   row, scrolled into view and lit */
function dirOpenPerson(key){
  if (!key) return;
  _dir.tab = 'all'; _dir.q = ''; _dir.party = 'all'; _dir.hati = 'all'; _dir.stream = 'all';
  const rows = dirRows(dirBook(), 'all');
  const at = rows.findIndex(p => p.key === key);
  _dir.shown = at >= 0 ? Math.max(DIR_PAGE, at + 1) : 0;
  if (typeof insSelect === 'function') insSelect(DIR_SEAT, key);
  if (typeof state !== 'undefined' && state.view !== 'directory' && typeof setView === 'function') setView('directory'); else renderDirectory();
  _dCall('lhBoxSet', DIR_SEAT);
  _dCall('placeSave');
  const q = (typeof CSS !== 'undefined' && CSS.escape) ? CSS.escape(String(key)) : String(key).replace(/"/g, '\\"');
  if (typeof landOn === 'function') landOn(`#dir-tbody [data-dir-row="${q}"]`, { focus: false });
}
/* A colleague's contracts = the Contracts page narrowed to them, through
   its own "only" chip; amendments ride with their agreement (cuIdsOf). */
function dirShowContracts(p){
  if (!p || !p.contracts.length || typeof regShowOnly !== 'function') return;
  const ids = (typeof cuIdsOf === 'function') ? cuIdsOf({ items: p.contracts.map(id => ({ id })) }) : p.contracts.slice();
  regShowOnly(ids, `${p.name || p.email} · ${p.contracts.length}`);
  if (typeof jlLand === 'function') jlLand('list');
}
function dirPartyLoaded(p){
  const v = (p && p.partyKey && typeof cuCustomerOf === 'function') ? cuCustomerOf(p.partyKey) : null;
  return !!(v && Array.isArray(v.items) && v.items.length);
}
/* A contract in the panel opens Home's Document on it, as every list panel's
   Document door does. */
function dirOpenContract(id){
  if (!id) return;
  if (!(typeof pdOpenOnHome === 'function' && pdOpenOnHome(id, 'open'))) { _dCall('openWorkspace', id); return; }
  if (typeof jlLand === 'function') jlLand('paper');
}
/* The second press (Enter, a double-click, the narrow window's one press). */
function dirOpenLead(p){
  if (!p) return;
  if (p.side === 'theirs'){ if (dirPartyLoaded(p) && typeof cuOpenCustomer === 'function') cuOpenCustomer(p.partyKey); return; }
  if (p.side === 'ours') dirShowContracts(p);
}

/* ---- PIECES ---- */
function dirLetterOf(p){
  const ch = _dStr(p && (p.name || p.email)).charAt(0);
  return ch ? ch.toLocaleUpperCase() : '#';
}
/* the name cell as drawn: round initials, the name, "(you)" in grey, and an
   away colleague's amber "Away until Fri" (their own rule, jlAwayOf) */
function dirAwayPillHtml(p){
  if (!p || p.side !== 'ours' || !p.id || typeof jlAwayOf !== 'function') return '';
  const aw = jlAwayOf(p.id);
  const today = (typeof todayISO === 'function') ? todayISO() : '';
  if (!(aw && aw.to && (!today || aw.to >= today))) return '';
  const ic = (typeof icon === 'function') ? icon('clock', 'ap-for-ic') : '';
  return ` <span class="dir-away">${ic}${_dE(i18t('jl_away_until', { day: (typeof jlDayWord === 'function') ? jlDayWord(aw.to, true) : aw.to }))}</span>`;
}
/* the table's columns after the name, as drawn (Part 8, the owner's pick of
   "The Legora way", 21 Oct 2026): Name · Party · Contracts. The side is the
   tabs, the job title and the role here stand under the name, and the
   address is the person's panel's (its Email row and Email button) — round
   19's Side, Job title, In HaTi and Email columns went with the band. */
function dirColDefs(){
  return [
    /* THE JOB TITLE IS A COLUMN (owner, 28 Oct 2026: "take the title from
       below the name and add it to cover the empty space"): a column of its
       own, 220px; the name takes the rest, up to its ceiling (listCols) */
    { k: 'title', label: i18t('dir_col_title'), w: 220 },
    { k: 'party', label: i18t('dir_col_party'), w: 220 },
    /* THE SIDE IS A COLUMN AGAIN (owner, 27 Oct 2026: "for people the sap way"): an icon and a word in its tone */
    { k: 'side', label: i18t('dir_col_side'), w: 130 },
    { k: 'contracts', label: i18t('dir_col_contracts'), r: 1, w: 92 },
  ];
}
function dirOurParty(){
  const f = (typeof window !== 'undefined') ? (window.FIRST_PARTY || '') : '';
  return _dStr(typeof f === 'function' ? f() : f);
}
/* an absence is a grey dash as drawn, and still SAYS what is missing — on the
   hover and to a screen reader (f202: "a missing job title and a missing
   address each say so") */
function dirNone(word){ return word ? `<span class="dir-none" title="${_dE(word)}" aria-label="${_dE(word)}">—</span>` : `<span class="dir-none">—</span>`; }
function dirCellHtml(k, p){
  if (k === 'title') return `<td class="dir-td-cut dir-td-wrap"${p.title ? ` title="${_dE(p.title)}"` : ''}>${p.title ? `<span class="dir-clamp dir-title">${_dE(p.title)}</span>` : dirNone(i18t('dir_no_title'))}</td>`;
  if (k === 'party'){ const v = p.side === 'ours' ? dirOurParty() : p.side === 'theirs' ? p.partyName : ''; return `<td class="dir-td-cut dir-td-wrap"${v ? ` title="${_dE(v)}"` : ''}>${v ? `<span class="dir-clamp">${_dE(v)}</span>` : dirNone(p.side === 'none' ? i18t('dir_imported') : '')}</td>`; }
  if (k === 'side'){
    if (p.side !== 'ours' && p.side !== 'theirs') return `<td>${dirNone()}</td>`;
    const ours = p.side === 'ours', tone = ours ? 'green' : 'steel';
    const mark = (typeof listMarkHtml === 'function') ? listMarkHtml(tone, ours ? 'done' : 'part') : '';
    return `<td><span class="dir-side" style="color:var(--st-${tone}-fg)">${mark}${_dE(i18t(ours ? 'dir_side_ours_row' : 'dir_side_theirs_row'))}</span></td>`;
  }
  if (k === 'contracts') return `<td class="n dir-n">${p.contracts.length ? p.contracts.length : dirNone(i18t('dir_no_contracts'))}</td>`;
  return '<td></td>';
}
/* THE LINE UNDER THE NAME: a colleague's role here (D-2: who is an admin is
   stated). The job title left it for its own column (owner, 28 Oct 2026);
   where a reader hides that column it comes back here, a missing one said
   in the one grey (f202: an absence describes one person alike on both
   shells), and the role still follows it. */
function dirSubHtml(p, keys){
  const inCol = Array.isArray(keys) && keys.includes('title');
  const title = inCol ? '' : p.title ? `<span class="dir-title">${_dE(p.title)}</span>` : `<span class="dir-none dir-title">${_dE(i18t('dir_no_title'))}</span>`;
  const role = p.side === 'ours' && p.hati ? `<span class="dir-role">${_dE(p.hati)}</span>` : '';
  if (!title && !role) return '';
  return `<span class="dir-sub">${title}${title && role ? ' · ' : ''}${role}</span>`;
}
/* ONE PERSON, ONE ROW. The hooks the phone and the tests share are kept:
   [data-dir-row] is the person, .dir-name the name, .dir-you the reader's own
   mark, .dir-role their role here, .dir-none an absence. The address is no
   longer a column (the person's panel carries it, a link there); it rides
   the name's hover, so the row still says whose it is. A space parts the
   initials, the name and the line under it (flex draws none), so the row's
   words read "AO Amina Okafor Head of Legal", never "AOAmina". */
/* THE INITIALS IN THEIR OWN TONE (owner, 27 Oct 2026, the SAP way): a square tinted per name,
   kept off amber and ruby (listAvatarTone) — a person is never a warning */
function dirTavTone(p){
  if (typeof listAvatarTone !== 'function') return '';
  const t = listAvatarTone(p.name || p.email || '');
  return ` style="background:var(--st-${t}-bg);color:var(--st-${t}-fg);border-color:transparent"`;
}
function dirRowHtml(p, keys){
  const ini = _dE(dirInitials(p.name || p.email));
  const you = p.you ? ` <span class="dir-you">${_dE(i18t('dir_you_paren'))}</span>` : '';
  const hover = [p.name, p.email].filter(Boolean).join(' · ');
  return `<tr data-dir-row="${_dE(p.key)}" data-dir-letter="${_dE(dirLetterOf(p))}" tabindex="-1">
    <td><span class="dir-nm"><span class="dir-tav" aria-hidden="true"${dirTavTone(p)}>${ini}</span> <span class="dir-nm-w" title="${_dE(hover)}"><span class="dir-nm-l"><span class="dir-name">${_dE(p.name || p.email || '—')}</span>${you}${dirAwayPillHtml(p)}</span> ${dirSubHtml(p, keys)}</span></span></td>
    ${keys.map(k => dirCellHtml(k, p)).join('')}
  </tr>`;
}
function dirPartNote(){
  const api = (typeof API_MODE === 'function') && API_MODE();
  if (!api || typeof state === 'undefined' || !state.serverStats || state.serverStats.total == null) return '';
  const total = Number(state.serverStats.total), have = state.contracts.length;
  return total <= have ? '' : i18t('cu_part_book', { have, total });
}
/* THE LIST HEAD'S FILTERS (Part 8, the Legora way): Party, Role in HaTi and
   Stream, each a chip once a reader adds it ("+ Filter"), each choice counted
   with the rows it leaves behind the tab that is lit and every other chip
   held (dirTabCount, the tabs' own reading) — a choice that leaves nobody is
   not offered, so Party never is on Ours and Role in HaTi never on Theirs.
   The side is the tabs, the find box the head's one box. */
function dirHeadFilters(book){
  const loc = _dLoc();
  const n = (k, v) => dirTabCount(book, _dir.tab, Object.assign({}, _dir, { [k]: v }));
  const byName = (a, b) => a[1].localeCompare(b[1], loc, { sensitivity: 'base' });
  const partyOpts = [...new Map(book.filter(p => p.partyKey).map(p => [p.partyKey, p.partyName])).entries()].sort(byName);
  const hatiOpts = ['admin', 'legal', 'viewer'].filter(k => k === _dir.hati || book.some(p => p.side === 'ours' && p.role === k)).map(k => [k, dirRoleName(k)]);
  const streamOpts = [...new Set(book.flatMap(p => p.streams))].map(f => [f, dirStreamName(f)]).filter(x => x[1]).sort(byName);
  return [
    { k: 'party', label: i18t('dir_f_party'), cur: _dir.party, def: 'all', opts: partyOpts.map(([v, l]) => [v, l, n('party', v)]) },
    { k: 'hati', label: i18t('dir_f_hati'), cur: _dir.hati, def: 'all', opts: hatiOpts.map(([v, l]) => [v, l, n('hati', v)]) },
    { k: 'stream', label: i18t('reg_chip_stream'), title: i18t('reg_value_stream'), cur: _dir.stream, def: 'all', opts: streamOpts.map(([v, l]) => [v, l, n('stream', v)]) },
  ];
}
/* THE HEAD, THE LEGORA WAY (Part 8, the owner's pick, 21 Oct 2026): the page's
   name and its count, "9 of ours · 37 at 31 parties", "Manage in Settings ›"
   at its right for an admin; then the list head's one box, the sides as tabs
   (Everyone · Ours · Theirs, and Not on a contract where somebody is) and the
   filters a reader added as chips. Round 19's labelled band (each word above
   its box: Name, email or party · Side · Party · Role in HaTi · Stream) and
   the card's own head went with it. */
function dirHeadHtml(book){
  const admin = _dCall('isAdmin') === true;
  const ic = n => (typeof icon === 'function') ? icon(n, 'w-3.5 h-3.5') : '';
  const ours = book.filter(p => p.side === 'ours').length, theirs = book.filter(p => p.side === 'theirs').length;
  const parties = new Set(book.map(p => p.partyKey).filter(Boolean)).size;
  const loc = (typeof jxLocale === 'function') ? jxLocale() : undefined;
  const sub = [i18t('dir_n_ours', { n: ours }), theirs ? i18tn('dir_head_theirs', parties, { n: theirs, p: parties }) : ''].filter(Boolean).join(' · ');
  const top = `<div class="cu-head dir-head ph-top"><div class="cu-hl"><h1 class="cu-t dir-t">${_dE(i18t('nav_directory'))}<span class="cu-tn">${_dE(Number(book.length).toLocaleString(loc))}</span></h1><span class="cu-hs page-facts">${_dE(sub)}</span></div>${
    admin ? `<div class="cu-acts"><button type="button" id="dir-manage" class="ui-link">${_dE(i18t('dir_manage_settings'))}${ic('chevR')}</button></div>` : ''}</div>`;
  return (typeof lhHtml === 'function') ? lhHtml(DIR_SEAT, { frame: 'card', top }) : `<div class="sap-band ph-card">${top}</div>`;
}
function dirCardHtml(rows, book){
  /* "There is nothing here" wears the product's one shape (emptyStateHtml,
     f902); nobody matching a search is the same shape with the search's
     own sentence. */
  const emptyWords = book.length ? i18t('dir_none_match') : i18t('dir_empty');
  const empty = (typeof window !== 'undefined' && typeof window.emptyStateHtml === 'function')
    ? `<div class="dir-empty">${window.emptyStateHtml({ icon: 'users', title: emptyWords })}</div>`
    : `<div class="ap-empty dir-empty">${_dE(emptyWords)}</div>`;
  /* ONE PAGE AT A TIME, the cap said ("12 of 46 shown · Show more"); the
     person in the panel is always among the rows drawn */
  const sel = (typeof insSelected === 'function') ? insSelected(DIR_SEAT) : null;
  const at = sel ? rows.findIndex(p => p.key === sel) : -1;
  const shown = Math.min(rows.length, Math.max(_dir.shown || DIR_PAGE, at + 1));
  const cols = dirColDefs(), byK = Object.fromEntries(cols.map(c => [c.k, c]));
  const keys = (typeof lcShown === 'function') ? lcShown(DIR_SEAT, cols.map(c => c.k)) : cols.map(c => c.k);
  /* how the list is sorted rides the Name column's head (round 19 said it on
     the card's own head, which the list head the Legora way replaced) */
  /* THE LIST'S COLUMNS (owner, 28 Oct 2026, listCols): Name and Party or company always stand; where the room
     is short Contracts steps aside first, then Job title (back under the name), then Side */
  const DIR_RANK = { contracts: 1, title: 2, side: 3 };
  const FIT = typeof listCols === 'function'
    ? listCols(DIR_SEAT, [{ k: 'name' }, ...keys.map(k => Object.assign({}, byK[k], { rank: DIR_RANK[k] }))], () => dirRepaint())
    : { cols: [{ k: 'name' }, ...keys.map(k => byK[k])] };
  keys.splice(0, keys.length, ...FIT.cols.slice(1).map(c => c.k));
  const head = [Object.assign({ t: i18t('dir_col_name'), title: i18t('dir_list_sort') }, FIT.cols[0], { k: 'name' }), ...FIT.cols.slice(1).map(c => Object.assign({ t: byK[c.k].label }, c))];
  const table = rows.length
    ? `<table class="ap-table ap-ins dir-table" data-list-seat="${_dE(DIR_SEAT)}"><colgroup>${head.map(h => typeof listColTag === 'function' ? listColTag(h) : `<col${h.w ? ` style="width:${h.w}px"` : ''}>`).join('')}</colgroup><thead><tr>${
      head.map(h => `<th${h.r ? ' class="n"' : ''}${h.k && h.k !== 'name' ? ` data-dir-col="${_dE(h.k)}"` : ''}${h.title ? ` title="${_dE(h.title)}"` : ''}>${_dE(h.t)}${typeof listGripHtml === 'function' ? listGripHtml(DIR_SEAT, h.k) : ''}</th>`).join('')}</tr></thead><tbody id="dir-tbody">${rows.slice(0, shown).map(p => dirRowHtml(p, keys)).join('')}</tbody></table>`
    : empty;
  const foot = [rows.length && typeof lhFootHtml === 'function' ? lhFootHtml(DIR_SEAT, shown, rows.length, DIR_PAGE) : '', dirPartNote() ? `<span>${_dE(dirPartNote())}</span>` : ''].filter(Boolean).join(' ');
  /* THE LIST'S CARD, THE LEGORA WAY: the table and its foot alone — the
     count is the lit tab's, Columns stands in the head's chip row */
  return `<section class="ap-card cu-card dir-card">
    <div class="cu-scroll dir-scroll" id="dir-scroll" data-lc-scroll="${DIR_SEAT}">${table}</div>
    ${foot ? `<div class="ap-foot cu-foot dir-cardfoot">${foot}</div>` : ''}
  </section>`;
}
/* Columns, Show more and the head, the list head's own registries
   (js/views/listhead.js, LC_PAGES and lhRegister): the page says, at its own
   render, what it draws, what it counts and how it draws again — every press
   ends in this page's own state (_dir), its own repaint and its own place
   store */
function dirLcReg(){
  const L = (typeof window !== 'undefined') ? window.LC_PAGES : null;
  if (L && !L[DIR_SEAT]) L[DIR_SEAT] = { cols: () => dirColDefs().map(c => ({ k: c.k, label: c.label })), repaint: () => dirRepaint() };
  if (typeof lhRegister !== 'function') return;
  const save = () => _dCall('placeSave');
  lhRegister(DIR_SEAT, {
    noun: 'people',
    total: () => dirBook().length,
    q: () => _dir.q,
    setQuery: w => { _dir.q = String(w == null ? '' : w); _dir.shown = 0; dirRowsRepaint(); },
    boxId: 'dir-q',
    /* THE SIDES ARE THE TABS (as drawn: Everyone · Ours · Theirs), each
       counted with the rows its press shows, the words and chips held */
    tabAttr: 'data-dir-tab', tabsLabel: i18t('dir_tabs_label'),
    tabs: () => { const book = dirBook();
      return DIR_TABS.map(k => ({ k, label: i18t('dir_tab_' + k), n: dirTabCount(book, k, _dir), keep: k === 'all' })); },
    tabNow: () => _dir.tab,
    tab: k => { _dir.tab = DIR_TABS.includes(k) ? k : 'all'; _dir.shown = 0; dirRepaint(); save(); },
    filters: () => dirHeadFilters(dirBook()),
    apply: patch => {
      Object.keys(patch || {}).forEach(k => {
        const v = String(patch[k] == null ? '' : patch[k]);
        if (k === 'hati') _dir.hati = ['admin', 'legal', 'viewer'].includes(v) ? v : 'all';
        else if (k === 'party' || k === 'stream') _dir[k] = v || 'all';
      });
      _dir.shown = 0; dirRepaint(); save();
    },
    more: () => { _dir.shown = Math.max(_dir.shown || DIR_PAGE, DIR_PAGE) + DIR_PAGE; dirRepaint(); },
  });
}
/* the rows alone, drawn again under the head as the words are typed (the
   list head's setQuery): the box, its caret and the tabs are not touched */
function dirRowsRepaint(){
  if (typeof document === 'undefined') return;
  const page = document.getElementById('dir-page');
  const old = page && page.querySelector('.dir-card');
  if (!old || (typeof state !== 'undefined' && state.view !== 'directory')){ dirRepaint(); return; }
  const book = dirBook(), rows = dirRows(book, _dir.tab);
  const tmp = document.createElement('div');
  tmp.innerHTML = dirCardHtml(rows, book);
  const card = tmp.firstElementChild;
  if (!card){ dirRepaint(); return; }
  old.replaceWith(card);
  dirWireList(document.getElementById('content') || page, page.getAttribute('data-ins') === '1', book);
}

/* ---- WHAT WAITS ON A PERSON (round 19, the People scene as drawn: "Waiting
   on Jonas · Power purchase agreement · Approval · Helio Energy AB · SEK 8.1 M
   · you may answer for him · Open approval") ----
   A colleague: the questions on the one ask list put to them by name (a rule
   step that names them, a named approval, an internal review), the chain's
   next step where it names them and no question was recorded, and their own
   turn to sign. Someone on the other side: the negotiations whose move is
   theirs. Read RAW off the loaded list; nothing is written. */
const DIR_WAIT_MAX = 4;
function dirWaitingOn(p){
  if (!p) return [];
  const out = [], seen = new Set();
  const add = (c, kind) => { const k = c.id + ':' + kind; if (seen.has(k)) return; seen.add(k); out.push({ c, kind }); };
  const live = dirContracts().filter(c => c && !c.archived && !c._codeNamed && c.status !== 'Signed' && c.status !== 'Declined');
  if (p.side === 'ours' && p.id){
    const u = { id: p.id, name: p.name };
    live.forEach(c => {
      let asks = []; try { asks = (typeof asksOf === 'function') ? asksOf(c) : []; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirWaitingOn (1)', _); asks = []; }
      asks.filter(a => a && a.state === 'open' && a.to && !a.to.role && typeof askSamePerson === 'function' && askSamePerson(a.to, u))
        .forEach(a => add(c, a.kind === 'review' ? 'review' : a.kind === 'look' ? 'look' : 'approval'));
      let st = null; try { st = (typeof approvalState === 'function') ? approvalState(c) : null; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirWaitingOn (2)', _); st = null; }
      const nx = st && st.next;
      if (nx && !nx.sa && nx.approver && nx.approver.kind === 'member' && String(nx.approver.id) === String(p.id)) add(c, 'approval');
      let ns = null; try { ns = (typeof nextSigner === 'function') ? nextSigner(c) : null; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirWaitingOn (3)', _); ns = null; }
      if (ns && ns.party !== 'counterparty' && !ns.signed && ns.memberId != null && String(ns.memberId) === String(p.id)) add(c, 'sign');
    });
  } else if (p.side === 'theirs'){
    live.filter(c => p.contracts.includes(c.id)).forEach(c => {
      let m = null; try { m = (typeof negWhoseMove === 'function') ? negWhoseMove(c) : null; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirWaitingOn (4)', _); m = null; }
      if (m && m.k === 'them') add(c, 'move');
    });
  }
  return out;
}
const DIR_WAIT_KIND = { approval: 'ap_wl_kind_appr', review: 'jl_kind_review', look: 'jl_kind_look', sign: 'ap_wl_kind_sig', move: 'jl_kind_move' };
const DIR_WAIT_OPEN = { approval: 'jl_open_approval', review: 'jl_open_review', look: 'jl_open_review', sign: 'jl_open_signing', move: 'jl_open_negotiation' };
function dirWaitGo(kind, id){
  const c = (typeof getContract === 'function') ? getContract(id) : null; if (!c) return;
  /* LAND ON IT: each door arrives on its one thing, lit (jlLand) */
  const land = (k, a) => { if (typeof jlLand === 'function') jlLand(k, a); };
  if (kind === 'approval'){ if (typeof apShowRow === 'function') apShowRow(c.id); if (typeof insSelect === 'function') insSelect('approvals', c.id); if (typeof setView === 'function') setView('approvals'); land('row', c.id); return; }
  if (kind === 'sign'){ if (typeof apOpenSigning === 'function') apOpenSigning(c.id, 'road'); return; }
  if (typeof openRedlineWorkbench === 'function'){ openRedlineWorkbench(c.id, { face: true }); land('redlines'); } else dirOpenContract(c.id);
}
/* THE PAGE IN JAMBO'S WORDS (nothing chosen): the directory's own counts,
   who the reader stands in for; chips are its own tabs */
function dirSay(){
  const book = dirBook();
  const ours = book.filter(p => p.side === 'ours').length, theirs = book.filter(p => p.side === 'theirs').length;
  const n = book.length;
  if (!n) return { lines: [_dE(i18t('dir_empty'))] };
  const lines = [`<b>${_dE(i18tn('jl_dir_say', n, { n }))}</b>${_dE(': ' + i18t('jl_dir_split', { ours, theirs }))}.`];
  const cov = (typeof state !== 'undefined' && state && state.away && Array.isArray(state.away.covering)) ? state.away.covering : [];
  cov.forEach(x => { if (x && x.userName) lines.push(_dE(i18t('jl_dir_cover', { who: String(x.userName).split(/\s+/)[0], day: (typeof jlDayWord === 'function') ? jlDayWord(x.to) : x.to }))); });
  const chips = [];
  if (ours && _dir.tab !== 'ours') chips.push({ label: i18t('jl_dir_chip_ours'), run: () => { _dir.tab = 'ours'; renderDirectory(); _dCall('placeSave'); } });
  if (theirs && _dir.tab !== 'theirs') chips.push({ label: i18t('jl_dir_chip_theirs'), run: () => { _dir.tab = 'theirs'; renderDirectory(); _dCall('placeSave'); } });
  return { lines, chips };
}
/* ---- THE PANEL: the chosen person, their contracts and the doors ---- */
const DIR_JL = { jlHome: () => i18t('nav_directory'), jlPh: () => i18t('jl_ph_any') };
function dirPaintPanel(p, book){
  if (typeof insPaintPanel !== 'function') return;
  if (!p){ insPaintPanel({ seat: DIR_SEAT, c: null, item: null, empty: i18t('dir_panel_none'), jlHome: DIR_JL.jlHome(), jlPh: DIR_JL.jlPh(), jlSay: dirSay }); return; }
  const kv = facts => (typeof insKvHtml === 'function') ? insKvHtml(facts) : '';
  const sec = (t, n, body) => (typeof insSecHtml === 'function') ? insSecHtml(t, n, body) : '';
  const ic = nm => (typeof icon === 'function') ? icon(nm, 'w-3.5 h-3.5') : '';
  const byId = new Map(dirContracts().map(c => [c.id, c]));
  const n = p.contracts.length;
  const streams = _dE(p.streams.map(dirStreamName).filter(Boolean).join(' · '));
  const mail = p.email ? `<a href="mailto:${_dE(p.email)}">${_dE(p.email)}</a>` : `<span class="dir-none">${_dE(i18t('dir_no_email'))}</span>`;
  let head, body;
  /* JAMBO'S PANEL, THE PERSON AS DRAWN (round 19, the People scene): their
     initials, name and "Commercial lead · our side"; Show their contracts ·
     Email; the facts as rows — Email · In HaTi · Streams · Named on · Away;
     what waits on them, each with its own door; the contracts they are named
     on with their stage, and "All N on Contracts ›" */
  /* the new look (round 6, as drawn): the person in one sentence, RIGHT NOW, DOORS */
  if (typeof window.newLookOn === 'function' && newLookOn() && (p.side === 'ours' || p.side === 'theirs')){
    insPaintPanel({ seat: DIR_SEAT, item: { id: p.key }, head: false, body: dirnPanelHtml(p),
      jlWord: i18t('jl_w_person'), jlHome: DIR_JL.jlHome(), jlPh: DIR_JL.jlPh(), jlSay: dirSay });
    dirPanelWire();
    if (p.side === 'theirs') dirPhoneAsk(p);
    return;
  }
  const rowsOf = list => (typeof insRowsHtml === 'function') ? insRowsHtml(list) : kv(list);
  const first = String(p.name || p.email || '').split(/\s+/)[0];
  const av = `<span class="jl-av" aria-hidden="true">${_dE(dirInitials(p.name || p.email))}</span>`;
  const mailBtn = p.email ? [{ k: 'email', label: i18t('jl_email'), title: p.email, run: () => { try { window.location.href = 'mailto:' + p.email; } catch (_){ globalThis.hatiQuiet?.('views/directory:run', _);} } }] : [];
  const waits = dirWaitingOn(p);
  const me = _dCall('currentUser') || {};
  const covers = p.side === 'ours' && p.id && typeof awayCovers === 'function' && awayCovers(me, p.id);
  const waitSec = (p.side === 'ours' || p.side === 'theirs') && waits.length ? sec(i18t('jl_waiting_on', { who: first }), waits.length,
    `<div class="jl-need is-wait">${waits.slice(0, DIR_WAIT_MAX).map(w => {
      const money = !(typeof canViewValues === 'function' && !canViewValues()) && w.c.value && !(typeof isMonetary === 'function' && !isMonetary(w.c));
      const sub = [i18t(DIR_WAIT_KIND[w.kind] || 'ap_wl_kind_appr'), _dStr(w.c.counterparty), money && typeof fmtMoneyShortOf === 'function' ? fmtMoneyShortOf(w.c) : '',
        covers && (w.kind === 'approval' || w.kind === 'review') ? i18t('jl_may_answer') : ''].filter(Boolean).join(' \u00b7 ');
      return `<div class="jl-need-r is-amber"><div class="jl-need-b"><div class="jl-need-t" title="${_dE(w.c.name || '')}">${_dE(w.c.name || w.c.id)}</div><div class="jl-need-s" title="${_dE(sub)}">${_dE(sub)}</div></div><button type="button" class="ui-btn ui-btn-sm jl-need-go" data-dir-wait="${_dE(w.kind)}" data-dir-wait-id="${_dE(w.c.id)}">${_dE(i18t(DIR_WAIT_OPEN[w.kind] || 'jl_open_approval'))}</button></div>`;
    }).join('')}</div>${waits.length > DIR_WAIT_MAX ? `<p class="ins-note">${_dE(i18tn('ins_more_asks', waits.length - DIR_WAIT_MAX, { n: waits.length - DIR_WAIT_MAX }))}</p>` : ''}`) : '';
  const namedJl = max => {
    /* what is asked of them now comes first (round 19 draws it at the top) */
    const askOf = id => (typeof p.askedOn === 'function' && p.askedOn(id)) ? 1 : 0;
    const ids = p.contracts.slice().sort((a, b) => askOf(b) - askOf(a)).slice(0, max);
    return `<div class="jl-ct-list">${ids.map(id => {
      const c = byId.get(id); if (!c) return '';
      const ref = (typeof contractRef === 'function') ? contractRef(c) : c.id;
      /* what is asked of them on it now wears its own amber pill ("Approval
         asked", round 19); otherwise the stage, as everywhere */
      const ask = p.side === 'ours' && typeof p.askedOn === 'function' ? p.askedOn(id) : null;
      const st = ask ? `<span class="reg-stg jl-asked" style="color:var(--st-amber-fg)"><i style="background:var(--st-amber-dot)"></i>${_dE(i18t(ask === 'review' ? 'jl_review_asked' : 'jl_approval_asked'))}</span>`
        : (typeof contractStatusDotHtml === 'function') ? contractStatusDotHtml(c) : _dE(c.status || '');
      const roles = p.roleOn(id).map(p.side === 'ours' ? dirRoleNoun : dirRoleWord).join(' · ');
      const sub = [ref, p.side === 'ours' ? _dStr(c.counterparty) : '', roles].filter(Boolean).join(' · ');
      return `<button type="button" class="dir-ct jl-ct" data-dir-ct="${_dE(c.id)}" title="${_dE(i18t('ins_door_doc'))}"><span class="dir-ct-n">${_dE(c.name || c.counterparty || '')}</span><span class="dir-ct-st">${st}</span>${sub ? `<span class="dir-ct-sub">${_dE(sub)}</span>` : ''}</button>`;
    }).join('')}</div>${p.contracts.length > ids.length || p.contracts.length ? `<button type="button" class="ui-link jl-all" data-dir-all>${_dE(i18t('jl_all_on_contracts', { n: p.contracts.length }))}${ic('chevR')}</button>` : ''}`;
  };
  if (p.side === 'ours'){
    const aw = (typeof jlAwayOf === 'function') ? jlAwayOf(p.id) : null;
    const today = (typeof todayISO === 'function') ? todayISO() : '';
    const away = aw && aw.to && (!today || aw.to >= today) ? `<span class="ap-for jl-away">${ic('clock')}${_dE(i18t('jl_away_until', { day: (typeof jlDayWord === 'function') ? jlDayWord(aw.to, true) : aw.to }))}</span><span class="sub">${_dE(i18t('jl_away_line', {
      span: (typeof jlDayRange === 'function') ? jlDayRange(aw.from, aw.to) : `${aw.from}–${aw.to}`, who: aw.deputyName || me.name || '' }))}</span>` : '';
    head = { av, title: p.name || p.email, sub: _dE([p.title, i18t('jl_side_ours')].filter(Boolean).join(' · ')),
      acts: [{ k: 'contracts', kind: 'accent', label: i18t('dir_show_contracts'), disabled: !n,
        title: n ? '' : i18t('dir_show_contracts_none'), run: () => dirShowContracts(p) }].concat(mailBtn) };
    /* ONLY THE DOORS (round 19's People scene as drawn, owner's "build all
       the gaps", 18 Oct 2026): Show his contracts · Email, no ⋯ — a person's
       rights are changed on Settings → People, the one place they live */
    body = rowsOf([{ k: 'email', label: i18t('jl_f_email'), v: mail }, { k: 'hati', label: i18t('dir_f_in_hati'), v: _dE(p.hati) },
      { k: 'streams', label: i18t('cu_panel_streams'), v: streams }, { k: 'contracts', label: i18t('dir_named_on'), v: n ? _dE(i18tn('jl_named_n', n, { n, live: p.active })) : '' },
      ...(away ? [{ k: 'away', label: i18t('jl_f_away'), v: away }] : [])])
      + waitSec
      + sec(i18t('dir_named_on'), n, n ? namedJl(3) : `<p class="ins-note">${_dE(i18t('dir_no_contracts'))}</p>`);
  } else if (p.side === 'none'){
    /* SOMEBODY ON NO CONTRACT YET: the same shape as every person (round 19)
       — initials, name, "title · not on a contract"; Email; the rows; where
       they would be named, a sentence saying they are not yet */
    head = { av, title: p.name || p.email, sub: _dE([p.title, i18t('dir_tab_none')].filter(Boolean).join(' · ')), acts: mailBtn };
    body = rowsOf([{ k: 'email', label: i18t('jl_f_email'), v: mail }, { k: 'phone', label: i18t('dir_f_phone'), v: dirNone(i18t('dir_no_phone')) },
      { k: 'party', label: i18t('dir_f_party'), v: dirNone(i18t('dir_imported')) }, { k: 'contracts', label: i18t('dir_named_on'), v: dirNone(i18t('dir_no_contracts')) }])
      + sec(i18t('dir_on_these'), 0, `<p class="ins-note">${_dE(i18t('dir_not_named_long'))}</p>`);
  } else {
    /* SOMEONE ON THEIR SIDE, AS DRAWN (round 19's People scene, Henrik Dahl):
       "Head of procurement · Nordvik Logistik AB"; Show their contracts ·
       Email; Email · Phone · Party (a door onto the party, chosen on Parties)
       · Named on; then "On these contracts" — each row what they do for their
       party on it ("negotiates for Nordvik", "signed for Nordvik") */
    const loaded = dirPartyLoaded(p);
    const short = (typeof cuShortName === 'function') ? cuShortName(p.partyName) : p.partyName;
    head = { av, title: p.name || p.email, sub: _dE([p.title, p.partyName].filter(Boolean).join(' · ')),
      acts: [{ k: 'contracts', kind: 'accent', label: i18t('dir_show_contracts'), disabled: !n,
        title: n ? '' : i18t('dir_show_contracts_none'), run: () => dirShowContracts(p) }].concat(mailBtn) };
    const ph = dirPhoneOf(p);
    const phone = ph ? `<a href="tel:${_dE(ph.replace(/[^+\d]/g, ''))}">${_dE(ph)}</a>` : dirNone(i18t('dir_no_phone'));
    const party = !p.partyName ? dirNone('') : loaded
      ? `<button type="button" class="ui-link dir-party-go" data-dir-party="${_dE(p.partyKey)}">${_dE(p.partyName)}${ic('chevR')}</button>` : _dE(p.partyName);
    const theirsList = () => {
      const ids = p.contracts.slice(0, DIR_NAMED_MAX);
      return `<div class="jl-ct-list">${ids.map(id => {
        const c = byId.get(id); if (!c) return '';
        const ref = (typeof contractRef === 'function') ? contractRef(c) : c.id;
        const st = (typeof contractStatusDotHtml === 'function') ? contractStatusDotHtml(c) : _dE(c.status || '');
        const sub = [ref, dirDoesFor(p.roleOn(id), c, short)].filter(Boolean).join(' · ');
        return `<button type="button" class="dir-ct jl-ct" data-dir-ct="${_dE(c.id)}" title="${_dE(i18t('ins_door_doc'))}"><span class="dir-ct-n">${_dE(c.name || c.counterparty || '')}</span><span class="dir-ct-st">${st}</span><span class="dir-ct-sub">${_dE(sub)}</span></button>`;
      }).join('')}</div>`;
    };
    body = rowsOf([{ k: 'email', label: i18t('jl_f_email'), v: mail }, { k: 'phone', label: i18t('dir_f_phone'), v: phone },
      { k: 'party', label: i18t('dir_f_party'), v: party }, { k: 'contracts', label: i18t('dir_named_on'), v: n ? _dE(i18tn('dir_n_contracts', n, { n })) : '' }])
      + waitSec
      + sec(i18t('dir_on_these'), n, n ? theirsList() : `<p class="ins-note">${_dE(i18t('dir_no_contracts'))}</p>`);
    dirPhoneAsk(p);
  }
  insPaintPanel({ seat: DIR_SEAT, item: { id: p.key }, head, body,
    jlWord: i18t('jl_w_person'), jlHome: DIR_JL.jlHome(), jlPh: DIR_JL.jlPh(), jlSay: dirSay });
  dirPanelWire();
}
/* WHAT SOMEONE ON THEIR SIDE DOES FOR THEIR PARTY ON A CONTRACT (round 19:
   "negotiates for Nordvik", "signed for Nordvik") — the strongest role named */
const DIR_DOES = { cpsign: ['dir_does_signs', 'dir_does_signed'], negotiate: ['dir_does_negotiates', 'dir_does_negotiated'],
  advise: ['dir_does_advises', 'dir_does_advised'], cpread: ['dir_does_reads', 'dir_does_read'] };
function dirDoesFor(roles, c, party){
  const k = ['cpsign', 'negotiate', 'advise', 'cpread'].find(x => (roles || []).includes(x));
  if (!k) return '';
  const done = !!(c && c.status === 'Signed');
  return i18t(DIR_DOES[k][done ? 1 : 0], { party: party || '' });
}
/* A PHONE NUMBER IS READ, NEVER GUESSED: the newest link this workspace sent
   to them (by their address, or by their name on a link with no address)
   that carried a number — the send screen's own record (shares, one cache,
   cachedShares). Nothing is stored; null where no link carried one. */
function dirPhoneOf(p){
  /* the phone typed on the contact itself comes first (owner, 19 Nov 2026); else the newest link's */
  if (p && _dStr(p.phone)) return _dStr(p.phone);
  if (!p || typeof cachedShares !== 'function') return null;
  const mail = _dFold(p.email), nm = _dFold(p.name);
  const all = [];
  (p.contracts || []).forEach(id => { const c = (typeof getContract === 'function') ? getContract(id) : { id };
    (cachedShares(c) || []).forEach(sh => { if (sh && _dStr(sh.recipientPhone)) all.push(sh); }); });
  const hit = all.filter(sh => mail ? _dFold(sh.recipientEmail) === mail : (!_dStr(sh.recipientEmail) && nm && _dFold(sh.recipientName) === nm))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0];
  return hit ? _dStr(hit.recipientPhone) : null;
}
/* the links on their contracts, asked once each; the panel is drawn again
   when an answer lands and they are still the one chosen. ASKED ONCE A SITTING, ANSWERED OR NOT (P-26 review, 22 Nov
   2026): a contract whose links are refused (a reader the wall keeps out) stays unknown, and the redraw on its answer
   used to ask again — a fetch, a redraw, a fetch, without end, so the page's network never went quiet */
const _dirPhoneAsked = new Set();
function dirPhoneAsk(p){
  if (!p || typeof ensureSharesCached !== 'function' || typeof sharesKnown !== 'function') return;
  const want = (p.contracts || []).slice(0, DIR_NAMED_MAX).map(id => (typeof getContract === 'function') ? getContract(id) : null)
    .filter(c => c && !sharesKnown(c) && !_dirPhoneAsked.has(c.id));
  if (!want.length) return;
  want.forEach(c => _dirPhoneAsked.add(c.id));
  Promise.all(want.map(c => ensureSharesCached(c))).then(() => {
    const sel = (typeof insSelected === 'function') ? insSelected(DIR_SEAT) : null;
    /* the new look's panel reads the links for more than the phone (the day they opened our link, Remind on their move) */
    const more = !!(typeof window.newLookOn === 'function' && newLookOn());
    if (sel !== p.key || typeof state === 'undefined' || state.view !== 'directory' || (!more && !dirPhoneOf(p))) return;
    const q = dirBook().find(x => x.key === p.key); if (q) dirPaintPanel(q, dirBook());
  }).catch((err) => { globalThis.hatiQuiet?.('views/directory:dirPhoneAsk', err);});
}
/* The panel's own rows: a contract opens, a person is chosen. Bound once per
   panel element; it reads the live wall at press time. */
function dirPanelWire(){
  const host = (typeof document !== 'undefined') ? document.getElementById('ins-panel') : null;
  if (!host || host.dataset.dirBound) return;
  host.dataset.dirBound = '1';
  host.addEventListener('click', e => {
    const wt = e.target.closest && e.target.closest('[data-dir-wait]');
    if (wt){ dirWaitGo(wt.getAttribute('data-dir-wait'), wt.getAttribute('data-dir-wait-id')); return; }
    const all = e.target.closest && e.target.closest('[data-dir-all]');
    if (all){ const cur = host._ins || {}; const key = cur.item && cur.item.id; const p = key ? dirBook().find(x => x.key === key) : null; if (p) dirShowContracts(p); return; }
    const ct = e.target.closest && e.target.closest('[data-dir-ct]');
    if (ct){ dirOpenContract(ct.getAttribute('data-dir-ct')); return; }
    const pg = e.target.closest && e.target.closest('[data-dir-party]');
    if (pg){ if (typeof cuSelectParty === 'function') cuSelectParty(pg.getAttribute('data-dir-party')); return; }
    const pk = e.target.closest && e.target.closest('[data-dir-pick]');
    if (pk) dirSelect(pk.getAttribute('data-dir-pick'));
  });
}
/* Choose a person from the panel (somebody else at the same party): the
   wall's own selection, and the card scrolled into view. */
function dirSelect(key){
  let tb = document.getElementById('dir-tbody');
  let row = tb && [...tb.querySelectorAll('[data-dir-row]')].find(f => f.getAttribute('data-dir-row') === key);
  /* a person past the rows drawn: draw down to them first */
  if (tb && !row){
    if (typeof insSelect === 'function') insSelect(DIR_SEAT, key);
    renderDirectory();
    tb = document.getElementById('dir-tbody');
    row = tb && [...tb.querySelectorAll('[data-dir-row]')].find(f => f.getAttribute('data-dir-row') === key);
  }
  const L = tb && tb._insList;
  if (!tb || !L || !row) return;
  L.onSelect(key, row);
  try { row.scrollIntoView({ block: 'nearest' }); } catch (_) { globalThis.hatiQuiet?.('views/directory:dirSelect', _);}
}

/* ---- THE PAGE ---- */
/* ---- PEOPLE, AS DRAWN (the new look, round 6) ----
   One list: the person (their title and side under the name), their role, what they do for you on the book, what
   waits on them, and how to reach them (Email, the phone their newest link carried); yours first, then the outside
   people under their own line. Tabs All · Yours · Outside · Waiting on them. Every reading is the page's own
   (dirBook, dirDoesFor, dirWaitingOn, dirPhoneOf); a row's press is the list's (dirWireList). Reads only. */
let _dirn = 'all';
/* a question, not a name: a question word or mark, or four words or more */
/* A PERSON'S PANEL, AS DRAWN (round 6): "{name}, {role}." and what they do for you; RIGHT NOW (what waits on them,
   whether they are away); DOORS (Show their contracts, Email, each with its cost). Readings the row already makes. */
/* THE FIVE PARTS (owner, 15 Nov 2026, round 2): the person's initials and name as the headline, what they are under
   it; agreements · waiting on them · away as tiles; the agreements they are named on, newest first; what waits on
   them; Email them and Show their contracts as rows (the page's own data-dirn-mail / data-dirn-contracts presses).
   Read from the record, no AI. The new look only. */
/* P-26, A PERSON'S PANEL THE LEGORA + STRIPE WAY (owner's pick 20 Nov 2026): NO TILES. Large initials and the name, the
   role as a soft badge (green ours, steel theirs) and, for one of ours, Away / Not away beside it; Agreements and
   Waiting on them as two plain numbers; Show their contracts (black, data-dirn-contracts) with Email them beside it
   (data-dirn-mail); what waits on them, each with its kind and — where the approval has its own Remind door
   (signApprovalRemind, Approvals' data-apn-act="remind") — Remind; a timeline of the signatures the record holds for
   them; the agreements they are named on; their party for the other side (data-dir-party). Read from the record, no AI. */
/* P-26, REBUILT AS DRAWN (21 Nov 2026; the owner's pick "The Legora + Stripe way", every part of the drawing): the role
   badge is the person's role HERE (Admin · Editor · Viewer) for our team, their part in the deal for the other side; a job
   title rides under the name, never in the badge */
function dirnRoleOf(p){
  const ours = p.side === 'ours', roles = [...(p.roles || [])];
  const hati = p.hati ? String(p.hati).charAt(0).toUpperCase() + String(p.hati).slice(1) : '';
  return ours ? hati
    : (roles.includes('negotiate') ? i18t('dirn_their_lead') : roles.includes('cpsign') ? i18t('dirn_their_signer') : i18t('dirn_their_side'));
}
function dirnInitials(p){ return nameInitials(p.name || p.email || '', '?'); }
/* a day said short, as the drawing says it ("12 Nov"); the year only where it is not this one */
function dirnDay(iso){
  const s = String(iso || '').slice(0, 10), d = new Date(s + 'T00:00:00');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(d.getTime())) return s;
  const t = (typeof todayISO === 'function' ? String(todayISO()) : new Date().toISOString()).slice(0, 10), y = t.slice(0, 4);
  /* today is said "today", as Approvals' timeline says it (apnShortDay): "Reminded Joseph · today" */
  if (s === t) return i18t('home_today');
  return d.toLocaleDateString(_dLoc() || 'en-GB', s.slice(0, 4) === y ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
}
/* the signatures the record holds for this person (by email, else by name), newest last */
function dirnSignedOf(p){
  const out = [], em = String(p.email || '').toLowerCase(), nm = String(p.name || '').trim().toLowerCase();
  (p.contracts || []).forEach(id => { const c = (typeof getContract === 'function') ? getContract(id) : null; if (!c) return;
    (Array.isArray(c.signatures) ? c.signatures : []).forEach(sg => { if (!sg || !sg.at) return;
      const hit = (em && String(sg.email || '').toLowerCase() === em) || (!em && nm && String(sg.name || '').trim().toLowerCase() === nm);
      if (hit) out.push({ c, at: String(sg.at).slice(0, 10) }); }); });
  return out.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.at)).sort((x, y) => x.at.localeCompare(y.at));
}
/* WHAT THEY DO FOR YOU, IN ONE LINE (as drawn: "Approves Fuel Supply", "Negotiated Warehouse Services", "Named on 12
   agreements"): on one agreement, the strongest part they play on it with its name — past once it is signed; on more, how
   many; on none, nothing (the cell's quiet dash) */
const DIRN_DO = [['cpsign', 'dirn_do_signs', 'dirn_do_signed'], ['sign', 'dirn_do_signs', 'dirn_do_signed'], ['negotiate', 'dirn_do_negotiates', 'dirn_do_negotiated'],
  ['approve', 'dirn_do_approves', 'dirn_do_approved'], ['owner', 'dirn_do_owns', 'dirn_do_owns'], ['review', 'dirn_do_reviews', 'dirn_do_reviewed'],
  ['advise', 'dirn_do_advises', 'dirn_do_advised'], ['contribute', 'dirn_do_works', 'dirn_do_worked'], ['read', 'dirn_do_reads', 'dirn_do_read'], ['cpread', 'dirn_do_reads', 'dirn_do_read']];
function dirnDoesOf(p){
  const ids = (p && p.contracts) || [];
  if (!ids.length) return '';
  if (ids.length > 1) return i18tn('dirn_named', ids.length, { n: ids.length });
  const c = (typeof getContract === 'function') ? getContract(ids[0]) : null;
  const on = typeof p.roleOn === 'function' ? p.roleOn(ids[0]) : (p.roles || []);
  const hit = c && DIRN_DO.find(x => on.includes(x[0]));
  return hit ? i18t(hit[c.status === 'Signed' ? 2 : 1], { name: c.name || c.id }) : i18tn('dirn_named', 1, { n: 1 });
}
/* WHERE THE PAPER NAMES THEM (P-26: "for a signer, the words on the signature page that name them"): the line of the
   paper's own words that carries their name beside a signing word ("Signed for and on behalf of Juno Limited by James
   Mwangi"), or the signing line right above the line that names them; only on an agreement they sign, read from the paper
   the record holds (docPlainText, read once per paper) — a person no paper names that way shows none, never a line made up */
const _dirnPaper = (typeof WeakMap === 'function') ? new WeakMap() : null;
function dirnPaperLines(c){
  if (_dirnPaper && _dirnPaper.has(c)) return _dirnPaper.get(c);
  let t = ''; try { t = (typeof docPlainText === 'function') ? String(docPlainText(c) || '') : ''; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirnPaperLines', _); t = ''; }
  const lines = t.split(/\n+/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (_dirnPaper) _dirnPaper.set(c, lines);
  return lines;
}
const DIRN_SIGN_CUE = /\b(?:signed|executed|signature|signatory|for\s+and\s+on\s+behalf\s+of|on\s+behalf\s+of)\b|\bby\s*:|\bname\s*:/i;
const DIRN_QUOTE_MAX = 220;
function dirnSignQuoteOf(p){
  const nm = String((p && p.name) || '').trim(); if (nm.length < 3) return null;
  const rx = new RegExp('(^|[^\\p{L}])' + nm.split(/\s+/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+') + '($|[^\\p{L}])', 'iu');
  for (const id of (p.contracts || [])){
    const on = typeof p.roleOn === 'function' ? p.roleOn(id) : [];
    if (!on.includes('cpsign') && !on.includes('sign')) continue;
    const c = (typeof getContract === 'function') ? getContract(id) : null; if (!c) continue;
    const lines = dirnPaperLines(c);
    for (let i = 0; i < lines.length; i++){
      if (!rx.test(lines[i])) continue;
      const q = DIRN_SIGN_CUE.test(lines[i]) ? lines[i] : (i > 0 && DIRN_SIGN_CUE.test(lines[i - 1]) ? lines[i - 1] + ' ' + lines[i] : '');
      if (q && q.length <= DIRN_QUOTE_MAX) return { text: q, c };
    }
  }
  return null;
}
/* WHAT THEY DID, FROM THE RECORD (P-26: "a timeline of what they did"): their signatures; the questions they put and
   were put on the one ask list (sent for approval, asked to approve, approved or declined; a review the same); the
   changes they proposed and answered on the negotiation's own timeline (negoTimeline, read RAW); the day the other side
   first opened our link to them (the links already loaded, cachedShares). One line per act per agreement, the newest
   day kept; nothing guessed. A question still open on them is amber. */
const DIRN_ASK_TL = { named: ['dirn_tl_sent_appr', 'dirn_tl_asked_appr', 'dirn_tl_approved', 'dirn_tl_declined'], rule: ['dirn_tl_sent_appr', 'dirn_tl_asked_appr', 'dirn_tl_approved', 'dirn_tl_declined'],
  review: ['dirn_tl_sent_rev', 'dirn_tl_asked_rev', 'dirn_tl_reviewed', 'dirn_tl_reviewed'], look: ['dirn_tl_sent_rev', 'dirn_tl_asked_rev', 'dirn_tl_reviewed', 'dirn_tl_reviewed'] };
function dirnActsOf(p){
  const out = dirnSignedOf(p).map(x => ({ c: x.c, at: x.at, k: 'dirn_tl_signed', tone: 'green' }));
  const nm = _dFold(p.name), em = _dFold(p.email), pid = _dStr(p.id);
  const isMe = w => !!w && typeof w === 'object' && ((pid && w.id != null && String(w.id) === pid) || (em && _dFold(w.email) === em) || (!!nm && !w.role && _dFold(w.name) === nm));
  const day = v => String(v || '').slice(0, 10);
  (p.contracts || []).forEach(id => {
    const c = (typeof getContract === 'function') ? getContract(id) : null; if (!c) return;
    if (p.side === 'ours'){
      let asks = []; try { asks = (typeof asksOf === 'function') ? (asksOf(c) || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirnActsOf (1)', _); asks = []; }
      asks.forEach(a => { const K = a && DIRN_ASK_TL[a.kind]; if (!K) return;
        if (isMe(a.by)) out.push({ c, at: day(a.at), k: K[0], tone: 'green' });
        if (isMe(a.to)) out.push({ c, at: day(a.at), k: K[1], tone: a.state === 'open' ? 'amber' : 'green' });
        if ((a.state === 'yes' || a.state === 'no') && a.answeredAt && isMe(a.answeredBy)) out.push({ c, at: day(a.answeredAt), k: a.state === 'yes' ? K[2] : K[3], tone: 'green' }); });
    }
    if (nm){
      let ev = []; try { ev = (typeof negoTimeline === 'function') ? (negoTimeline(c) || []) : []; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirnActsOf (2)', _); ev = []; }
      ev.forEach(x => { if (!x || _dFold(x.actor) !== nm) return;
        if (x.kind === 'proposed') out.push({ c, at: day(x.at), k: 'dirn_tl_proposed', tone: 'green' });
        else if (x.kind === 'decided') out.push({ c, at: day(x.at), k: 'dirn_tl_answered', tone: 'green' }); });
    }
    if (p.side === 'theirs' && em && typeof cachedShares === 'function'){
      (cachedShares(c) || []).forEach(sh => { if (sh && sh.firstOpenedAt && _dFold(sh.recipientEmail) === em) out.push({ c, at: day(sh.firstOpenedAt), k: 'dirn_tl_opened', tone: 'green' }); });
    }
  });
  /* a hand reminder on a rule's step that names them (c.ruleReminds, written by the server): "Reminded <name> · today" */
  if (p.side === 'ours' && nm) (p.contracts || []).forEach(id => { const c = (typeof getContract === 'function') ? getContract(id) : null; if (!c) return;
    (Array.isArray(c.ruleReminds) ? c.ruleReminds : []).forEach(rm => { if (rm && Array.isArray(rm.to) && rm.to.some(n => _dFold(n) === nm))
      out.push({ c, at: day(rm.at), k: 'apn_tl_reminded', v: { who: String(p.name || '').split(/\s+/)[0] }, tone: 'green' }); }); });
  /* one line per act per agreement, its newest day */
  const best = new Map();
  out.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.at)).forEach(x => { const k = x.k + '|' + x.c.id; const h = best.get(k); if (!h || x.at > h.at || (x.at === h.at && x.tone === 'amber')) best.set(k, x); });
  return [...best.values()].sort((x, y) => x.at.localeCompare(y.at) || (x.tone === 'amber' ? 1 : 0) - (y.tone === 'amber' ? 1 : 0));
}
/* AWAY, ONLY WHERE IT IS KNOWN (an absence is stated, never guessed): HaTi knows the reader's own rule, the rules of
   those the reader stands in for, and — for an admin — everyone's (the server's awayBoot). Anyone else's badge is not
   drawn. Returns null (unknown), or { away: rule|null, line }. */
function dirnAwayOf(p){
  if (!p || p.side !== 'ours' || p.id == null || p.id === '') return null;
  const A = (typeof state !== 'undefined' && state) ? state.away : null; if (!A) return null;
  const me = (typeof currentUser === 'function' && currentUser()) || {};
  const today = (typeof todayISO === 'function') ? String(todayISO()) : '';
  const mine = me.id != null && String(me.id) === String(p.id);
  const list = mine ? [A.mine].filter(Boolean) : [].concat(Array.isArray(A.covering) ? A.covering : [], Array.isArray(A.everyone) ? A.everyone : []).filter(r => r && String(r.userId) === String(p.id));
  const known = mine || Array.isArray(A.everyone) || list.length > 0;
  if (!known) return null;
  const now = list.find(r => r && r.to && (!today || (r.to >= today && (!r.from || r.from <= today))));
  return now ? { away: now, line: i18t('dirn_p_away_until', { day: (typeof jlDayWord === 'function') ? jlDayWord(now.to, true) : now.to, who: now.deputyName || i18t('dirn_p_none_set') }) }
    : { away: null, line: i18t('dirn_p_not_away') };
}
/* WHAT WAITS ON THEM, AS DRAWN: the kind as a soft badge ("Approval"), what to do in words ("Approve Fuel Supply") and
   Remind at the right where HaTi has a door that reminds them — a named approval (signApprovalRemind, Approvals' own
   data-apn-act="remind"), or their move on a negotiation sent to them (the one send-again door, shareSendAgainRun);
   under it the agreement, its other side and how long it has waited. The words are the row's own door (dirWaitGo). */
const DIRN_W_DO = { approval: 'dirn_w_approval', review: 'dirn_w_review', look: 'dirn_w_look', sign: 'dirn_w_sign', move: 'dirn_w_move' };
const DIRN_W_TONE = { approval: 'amber', review: 'violet', look: 'violet', sign: 'green', move: 'steel' };
function dirnWaitLineHtml(p, x){
  const c = x.c, E = _dE, may = !(typeof mayActOn === 'function' && !mayActOn(c));
  let remind = '';
  if (may && x.kind === 'approval' && typeof window.signApprovalRows === 'function'){
    try { const r = window.signApprovalRows(c).find(y => y && y.status === 'pending' && y.req); if (r) remind = `data-apn-act="remind" data-id="${E(c.id)}" data-req="${E(r.req.id)}"`; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirnWaitLineHtml (1)', _); remind = ''; }
  }
  /* A RULE'S STEP THAT WAITS ON THEM (P-26 review, 22 Nov 2026; Approvals' own door, PR #871): Remind sends ONE email a
     day through the room's one writer (ruleStepRemind → POST /api/contracts/:id/rule-remind; its refusals are the
     server's), offered only to a reader who may act and is not an approver of that step */
  if (!remind && may && x.kind === 'approval' && !p.you) remind = dirnRuleRemindAttr(p, c);
  if (may && x.kind === 'move' && p.email && typeof cachedShares === 'function'){
    const last = (cachedShares(c) || []).filter(s => s && !s.revokedAt).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))[0];
    if (last && _dFold(last.recipientEmail) === _dFold(p.email)) remind = `data-dirn-remind="${E(c.id)}"`;
  }
  /* since when: the open question's own day on the one ask list, else nothing said */
  let since = '';
  try { const a = (typeof asksOf === 'function' ? (asksOf(c) || []) : []).filter(q => q && q.state === 'open' && q.to && (String(q.to.id || '') === String(p.id || '_') || _dFold(q.to.email) === _dFold(p.email))).pop();
    const t = a ? Date.parse(a.at || '') : NaN;
    if (Number.isFinite(t)){ const n = Math.max(0, Math.floor((Date.now() - t) / 864e5)); since = i18t('dirn_w_asked', { when: n ? i18tn('jl_days_ago', n, { n }) : i18t('home_today') }); } } catch (_){ globalThis.hatiQuiet?.('views/directory:dirnWaitLineHtml (2)', _); since = ''; }
  const sub = [c.name || c.id, c.counterparty || '', since].filter(Boolean).join(' · ');
  return `<div class="dirn-w"><div class="dirn-w-top"><span class="cun-badge is-${DIRN_W_TONE[x.kind] || 'amber'}">${E(i18t(DIR_WAIT_KIND[x.kind] || 'ap_wl_kind_appr'))}</span>`
    + `<button type="button" class="dirn-w-t" data-dir-wait="${E(x.kind)}" data-dir-wait-id="${E(c.id)}" title="${E(i18t(DIR_WAIT_OPEN[x.kind] || 'jl_open_approval'))}">${E(i18t(DIRN_W_DO[x.kind] || 'dirn_w_approval', { name: c.name || c.id }))}</button>`
    + `${remind ? `<button type="button" class="dirn-lnk" ${remind}>${E(i18t('dirn_p_remind'))}</button>` : ''}</div><div class="dirn-w-s">${E(sub)}</div></div>`;
}
function dirnRuleRemindAttr(p, c){
  try {
    if (typeof window.ruleStepRemind !== 'function') return '';
    const st = (typeof window.approvalState === 'function') ? window.approvalState(c) : null, nx = st && st.next;
    if (!nx || nx.sa || !nx.ruleId || !nx.approver) return '';
    const u = { id: p.id, name: p.name, email: p.email };
    const theirs = (nx.approver.kind === 'member' && String(nx.approver.id) === String(p.id))
      || (typeof asksOf === 'function' ? (asksOf(c) || []) : []).some(a => a && a.state === 'open' && a.kind === 'rule' && a.to && !a.to.role && typeof askSamePerson === 'function' && askSamePerson(a.to, u));
    if (!theirs) return '';
    const me = (typeof currentUser === 'function' && currentUser()) || null;
    if (!me || (typeof userCanApprove === 'function' && userCanApprove(nx.approver, me))) return '';
    return `data-dirn-ruleremind="${_dE(c.id)}" data-who="${_dE(String(p.name || '').split(/\s+/)[0])}"`;
  } catch (_){ globalThis.hatiQuiet?.('views/directory:dirnRuleRemindAttr', _); return ''; }
}
/* THE PANEL, AS DRAWN (P-26), through the one Overview builder: large initials (green ours, steel theirs), the name and
   under it the role badge and — for one of ours, where it is known — Away or Not away; Agreements and Waiting on them as
   two plain numbers; Show their contracts (black) with Email them beside it (and Phone them where a phone is kept); then,
   each under its own quiet label and a hairline, NO CARDS: what waits on them, where the paper names them (a signer),
   the timeline of what they did, and for the other side their party with Open party (Edit contact beside the label).
   No money anywhere; Jambo's box stays at the panel's foot. Read from the record, no AI. */
function dirnPanelFive(p, sub, w, away){
  const ours = p.side === 'ours', n = p.contracts.length, E = _dE;
  void sub;
  const groups = [];
  if (w.length) groups.push({ key: 'wait', label: i18t('dirn_p_waiting'),
    html: w.slice(0, DIR_WAIT_MAX).map(x => dirnWaitLineHtml(p, x)).join('') + (w.length > DIR_WAIT_MAX ? `<p class="dirn-quiet">${E(i18tn('ins_more_asks', w.length - DIR_WAIT_MAX, { n: w.length - DIR_WAIT_MAX }))}</p>` : '') });
  const sq = dirnSignQuoteOf(p);
  if (sq) groups.push({ key: 'named', label: i18t('dirn_p_named'),
    html: `<button type="button" class="dirn-pq" data-dir-ct="${E(sq.c.id)}" title="${E(i18t('ins_door_doc'))}"><span class="dirn-pq-t">“${E(sq.text)}”</span><span class="dirn-pq-s">${E(i18t('dirn_p_named_s', { name: sq.c.name || sq.c.id }))}</span></button>` });
  const acts = dirnActsOf(p).slice(-5);
  groups.push({ key: 'tl', label: i18t('apn5_timeline'),
    html: acts.length ? `<ol class="dirn-tl">${acts.map(x => `<li class="is-${E(x.tone)}"><i aria-hidden="true"></i><button type="button" data-dir-ct="${E(x.c.id)}">${E(i18t(x.k, Object.assign({ name: x.c.name || x.c.id }, x.v || {})))}</button><span>· ${E(dirnDay(x.at))}</span></li>`).join('')}</ol>`
      : `<p class="dirn-quiet">${E(i18t('dirn_tl_none'))}</p>` });
  let ph = null; try { ph = dirPhoneOf(p); } catch (_){ globalThis.hatiQuiet?.('views/directory:dirnPanelFive', _); ph = null; }
  /* an outside person's party is a door onto that party (MAP: Party → cuSelectParty); EDIT CONTACT (owner, 19 Nov 2026):
     an outside person is changed in the party's one contacts pop-up, their row open — the label's own link */
  if (!ours && p.partyName){
    const door = !!(p.partyKey && typeof cuCustomerOf === 'function' && cuCustomerOf(p.partyKey));
    const mayEdit = !!(p.partyKey && typeof partyContactsMay === 'function' && partyContactsMay() && door);
    groups.push({ key: 'party', label: i18t('dirn_p_party'), more: mayEdit ? { label: i18t('dirn_p_edit'), attr: `data-dirn-edit="${E(p.key)}" data-dirn-edit-party="${E(p.partyKey)}"` } : null,
      html: `<p class="dirn-pty-n">${E(p.partyName)}</p>${door ? `<button type="button" class="dirn-lnk" data-dir-party="${E(p.partyKey)}">${E(i18t('cun_open'))}</button>` : ''}` });
  }
  const role = dirnRoleOf(p);
  const aw = away && typeof away === 'object' ? away : null;
  const subHtml = `<span class="dirn-badges">${role ? `<span class="cun-badge is-${ours ? 'green' : 'steel'}">${E(role)}</span>` : ''}${ours && aw ? `<span class="cun-badge${aw.away ? ' is-amber' : ' is-gray'}" title="${E(aw.line)}">${E(aw.away ? i18t('dirn_p_away') : i18t('dirn_p_not_away'))}</span>` : ''}</span>`;
  const mid = `<div class="ngn-pfacts dirn-pfacts"><span><small>${E(i18t('dirn_c_ags'))}</small><b>${n}</b></span><span${w.length ? ' class="is-amber"' : ''}><small>${E(i18t('dirn_c_wait'))}</small><b>${w.length}</b></span></div>`;
  const mail = p.email ? { label: i18t('dirn_p_email'), attr:`data-dirn-mail="${E(p.key)}"` } : null;
  const call = ph ? { label: i18t('dirn_p_call'), title: String(ph), attr: `data-dirn-call="${E(String(ph))}"` } : null;
  const links = [mail, call].filter(Boolean);
  const act = n ? { label: i18t('jov5_dir_show'), attr:`data-dirn-contracts="${E(p.key)}"`, links }
    : links.length ? { label: links[0].label, attr: links[0].attr, links: links.slice(1) } : null;
  return { avatar: dirnInitials(p), avaTone: ours ? 'green' : 'steel', title: p.name || p.email || '', subHtml, mid, act, actFirst: true, groups };
}
function dirnPanelHtml(p){
  const ours = p.side === 'ours';
  let w = []; try { w = dirWaitingOn(p) || []; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirnPanelHtml', _); w = []; }
  const away = ours ? dirnAwayOf(p) : null;
  if (typeof newLookOn === 'function' && newLookOn() && typeof jamboOverviewHtml === 'function'){
    const sub = '';
    return `<div class="jl-words is-ov">${jamboOverviewHtml(dirnPanelFive(p, sub, w, away), 'dirn')}</div>`;
  }
  /* the old look (kept, not deleted: the owner's "do not delete yet"): the person in a sentence, what waits, the doors */
  const E = _dE, roles = [...(p.roles || [])], role = dirnRoleOf(p);
  const does = dirnDoesOf(p);
  const head = i18t('dirn_p_head', { name: p.name || p.email || '', role: role || (ours ? i18t('jl_side_ours') : p.partyName || '') }) + (does ? ' ' + does + '.' : '');
  void roles;
  const waitV = w.length ? w.slice(0, 2).map(x => `${i18t(DIR_WAIT_KIND[x.kind] || 'ap_wl_kind_appr')} · ${x.c.name || x.c.id}`).join('; ') : i18t('dirn_nothing');
  const row = (l, v) => `<div class="pd2-ch-r"><span>${E(l)}</span><b>${E(v)}</b><i></i></div>`;
  const rows = row(i18t('dirn_p_waiting'), waitV) + (away ? row(i18t('dirn_p_away'), away.line) : '');
  const n = p.contracts.length;
  const door = (attr, w2, cost) => `<div class="pd2-ch-door"><button type="button" class="rfp-a" ${attr}>${E(w2)}</button><span>${E(cost)}</span></div>`;
  const doors = (n ? door(`data-dirn-contracts="${E(p.key)}"`, i18tn('dirn_p_show', n, { n }), i18t('pd2_ch_free')) : '')
    + (p.email ? door(`data-dirn-mail="${E(p.key)}"`, i18t('dirn_p_email'), i18t('dirn_p_mail_cost')) : '');
  return `<div class="pd2-chosen cun-panel"><p class="pd2-ch-head">${E(head)}</p><div class="pd2-ch-cap">${E(i18t('dirn_p_now'))}</div><div class="pd2-ch-tbl">${rows}</div>${doors ? `<div class="pd2-ch-cap">${E(i18t('pd2_ch_doors'))}</div>${doors}` : ''}</div>`;
}
if (typeof document !== 'undefined' && !document._dirnPanelWired){ document._dirnPanelWired = true;
  document.addEventListener('click', e => { const b = e.target && e.target.closest ? e.target.closest('[data-dirn-contracts]') : null; if (!b) return; e.preventDefault();
    const p = dirBook().find(x => x.key === b.getAttribute('data-dirn-contracts')); if (p) dirShowContracts(p); });
  /* Remind on their move: the one send-again door (the last link, sent again to them) */
  document.addEventListener('click', e => { const b = e.target && e.target.closest ? e.target.closest('[data-dirn-remind]') : null; if (!b) return; e.preventDefault(); e.stopPropagation();
    const c = (typeof getContract === 'function') ? getContract(b.getAttribute('data-dirn-remind')) : null;
    if (c && typeof shareSendAgainRun === 'function') Promise.resolve(shareSendAgainRun(c, b)).catch(err => globalThis.hatiQuiet?.('views/directory:load (1)', err)); });
  /* Remind on a rule's step: the room's one writer sends it and says what happened (a toast: sent, waiting in the outbox,
     or the server's refusal); the panel is drawn again so its timeline says "Reminded <name> · today" */
  document.addEventListener('click', async e => { const b = e.target && e.target.closest ? e.target.closest('[data-dirn-ruleremind]') : null; if (!b) return; e.preventDefault(); e.stopPropagation();
    const c = (typeof getContract === 'function') ? getContract(b.getAttribute('data-dirn-ruleremind')) : null;
    if (!c || typeof window.ruleStepRemind !== 'function' || b.disabled) return;
    b.disabled = true;
    try { await window.ruleStepRemind(c, b.getAttribute('data-who') || ''); } finally { b.disabled = false; }
    const sel = (typeof insSelected === 'function') ? insSelected(DIR_SEAT) : null;
    if (state.view === 'directory' && sel){ const q = dirBook().find(x => x.key === sel); if (q) dirPaintPanel(q, dirBook()); } });
}
/* P-26, PEOPLE THE LEGORA + STRIPE WAY, AS DRAWN: one calm table — Name (initials, green for our team, steel for the
   other side; the name; "you", a job title or their party under) · Role (a soft badge) · Does for you (one line, "…";
   for a signer the paper's own signature-page words that name them under it, one line, in the paper's type) · Agreements
   (right-aligned, a quiet dash for none) · Waiting on them (an amber badge only where something waits, else empty). */
function dirnRowHtml(p, keys){
  const ours = p.side === 'ours';
  const role = dirnRoleOf(p);
  /* under the name: "you" on your own row — with the job title an admin set, where there is one (P-26 review) — a
     colleague's job title, the other side's party */
  const sub = p.you ? [i18t('dirn_you'), p.title || ''].filter(Boolean).join(' \u00b7 ') : ours ? (p.title || '') : (p.partyName || '');
  const does = dirnDoesOf(p);
  let w = []; try { w = dirWaitingOn(p) || []; } catch (_){ globalThis.hatiQuiet?.('views/directory:dirnRowHtml', _); w = []; }
  const tone = ours ? 'green' : 'steel';
  /* the columns drawn (listCols): a column that stepped aside draws no cell */
  const cell = {
    role: () => `<td>${role ? `<span class="cun-badge is-${tone}" title="${_dE(role)}">${_dE(role)}</span>` : ''}</td>`,
    does: () => { const sq = dirnSignQuoteOf(p);
      return `<td class="dirn-does"><span title="${_dE(does)}">${does ? _dE(does) : '<span class="apn-none-c">—</span>'}</span>${sq ? `<span class="dirn-sq" title="${_dE(sq.text)}">“${_dE(sq.text)}”</span>` : ''}</td>`; },
    ags: () => `<td class="dirn-n">${p.contracts.length || '<span class="apn-none-c">—</span>'}</td>`,
    wait: () => `<td class="cun-wait">${w.length ? `<span class="cun-badge is-amber">${_dE(i18tn('dirn_things', w.length, { n: w.length }))}</span>` : ''}</td>`,
  };
  return `<tr data-dir-row="${_dE(p.key)}" tabindex="-1"><td><div class="dirn-who"><span class="cun-av is-${tone}" aria-hidden="true">${_dE(dirnInitials(p))}</span><div class="dirn-who-t"><div class="cun-name">${_dE(p.name || p.email || '')}</div>${sub ? `<div class="cun-sub">${_dE(sub)}</div>` : ''}</div></div></td>
    ${(keys || DIRN_KEYS).map(k => cell[k] ? cell[k]() : '<td></td>').join('')}</tr>`;
}
/* THE COLUMNS UNDER THE ONE COLUMN RULE (listCols): the old list's seat, so a reader's dragged widths carry over; Name
   and Does for you always stand, where the room is short Agreements steps aside first, then Role */
const DIRN_KEYS = ['role', 'does', 'ags', 'wait'];
function dirnCols(){
  const W = { role: 112, does: 250, ags: 96, wait: 124 }, R = { ags: 1, role: 2 };
  const T = { name: 'dirn_c_name', role: 'dirn_c_role', does: 'dirn_c_does', ags: 'dirn_c_ags', wait: 'dirn_c_wait' };
  const DEFS = [{ k: 'name' }, ...DIRN_KEYS.map(k => ({ k, w: W[k], rank: R[k] }))];
  const FIT = typeof listCols === 'function' ? listCols(DIR_SEAT, DEFS, () => dirRepaint()) : { cols: DEFS };
  const cols = FIT.cols;
  return { keys: cols.slice(1).map(c => c.k), n: cols.length,
    colg: `<colgroup>${cols.map(c => typeof listColTag === 'function' ? listColTag(c, true) : `<col${c.w ? ` style="width:${Math.round(c.w)}px"` : ''}>`).join('')}</colgroup>`,
    th: `<thead><tr>${cols.map(c => `<th${c.k === 'ags' ? ' class="dirn-n"' : ''}>${_dE(i18t(T[c.k]))}${typeof listGripHtml === 'function' ? listGripHtml(DIR_SEAT, c.k) : ''}</th>`).join('')}</tr></thead>` };
}
/* PEOPLE'S TABS ALL DRAW THE ONE TABLE (All · Yours · Outside · Waiting on them only pick WHICH people), so a tab press
   and a typed letter redraw only the rows (listRowsSwapHtml); a tab that comes or goes draws the whole page, with the
   caret put back. P-26: the title alone (its count line goes: the chips say it), the ask box under it, the chips with a
   dot on Waiting on them, + Party a small menu of the parties with people (chosen, it is a chip with its ×). */
function dirnRender(host, INS, book, o){
  const q = String(_dir.q || '').trim().toLowerCase();
  const all = book.filter(p => p && (p.side === 'ours' || p.side === 'theirs'));
  const waitOf = p => { try { return (dirWaitingOn(p) || []).length; } catch (_){ globalThis.hatiQuiet?.('views/directory:waitOf', _); return 0; } };
  const yours = all.filter(p => p.side === 'ours'), outside = all.filter(p => p.side === 'theirs'), waiting = all.filter(p => waitOf(p) > 0);
  /* PEOPLE AT ONE PARTY (owner, 19 Nov 2026: the Parties panel's contacts land here): only their people, the party a
     chip with its ×; the tabs step aside, + Add a contact opens the party's one contacts pop-up */
  const pty = _dir.party && _dir.party !== 'all' ? _dir.party : '';
  const ptyName = pty ? ((typeof cuCustomerOf === 'function' && cuCustomerOf(pty)) || {}).name || (outside.find(p => p.partyKey === pty) || {}).partyName || '' : '';
  const atParty = pty ? outside.filter(p => p.partyKey === pty) : null;
  const pick = atParty ? atParty : _dirn === 'yours' ? yours : _dirn === 'outside' ? outside : _dirn === 'wait' ? waiting : all;
  const list = pick.filter(p => !q || [p.name, p.email, p.partyName, p.title].some(v => String(v || '').toLowerCase().includes(q)));
  const ours = list.filter(p => p.side === 'ours').sort((a, b) => (b.you ? 1 : 0) - (a.you ? 1 : 0) || String(a.name).localeCompare(String(b.name)));
  const theirs = list.filter(p => p.side === 'theirs').sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const tabs = atParty ? [['all', i18t('ctf_tab_all'), atParty.length]] : [['all', i18t('ctf_tab_all'), all.length], ['yours', i18t('dirn_tab_yours'), yours.length], ['outside', i18t('dirn_tab_outside'), outside.length], ['wait', i18t('dirn_tab_wait'), waiting.length]].filter(t => t[2] || t[0] === 'all' || t[0] === _dirn);
  const C = dirnCols();
  const body = ours.map(p => dirnRowHtml(p, C.keys)).join('') + (theirs.length && ours.length ? `<tr class="apn-group dirn-group"><td colspan="${C.n}">${_dE(i18t('dirn_outside'))} \u00b7 ${theirs.length}</td></tr>` : '') + theirs.map(p => dirnRowHtml(p, C.keys)).join('');
  const parties = [...new Map(outside.filter(p => p.partyKey && p.partyName).map(p => [p.partyKey, p.partyName])).entries()].sort((x, y) => String(x[1]).localeCompare(String(y[1])));
  const ptyChip = atParty ? `<button type="button" class="apn-chip is-set" data-dirn-party-clear title="${_dE(i18t('dirn_party_clear'))}">${_dE(ptyName)} <span aria-hidden="true">×</span></button>`
    : parties.length ? `<span class="apn-rule-w"><button type="button" class="apn-chip is-add" data-dirn-party-open aria-expanded="false">+ ${_dE(i18t('dirn_chip_party'))}</button><span class="apn-rule-menu" hidden>${parties.map(([k, nm]) => `<button type="button" data-dirn-party="${_dE(k)}">${_dE(nm)}</button>`).join('')}</span></span>` : '';
  const chips = tabs.map(t => `<button type="button" class="apn-tab is-chip${(atParty ? 'all' : _dirn) === t[0] ? ' is-on' : ''}${(atParty ? 'all' : _dirn) === t[0] && t[0] !== 'all' ? ' is-narrow' : ''}" data-dirn-tab="${t[0]}">${t[0] === 'wait' ? '<i class="apn-cd is-amber" aria-hidden="true"></i>' : ''}${_dE(t[1])} <span>${t[2]}</span></button>`).join('') + ptyChip;
  /* AN HONEST FILTER (owner, 22 Nov 2026): the box narrows the list and says only that; questions are Jambo's, in his box */
  const askPh = i18t('lh_filter_ph');
  const PAGE = `<style>${(typeof window !== 'undefined' && window.CU_WHO_CSS) || ''}${DIR_CSS}</style>
  <div id="dir-page" class="view-enter sap-page ap-page is-ins apn-page dir-page dirn-page" data-ins-page="directory" data-ins="${INS ? '1' : '0'}">
    <div class="ap-body is-ins dir-body"><section class="ap-card apn-card">
      <div class="cun-head"><h2 class="ctf-h">${_dE(i18t('nav_directory'))}</h2>${atParty && typeof partyContactsMay === 'function' && partyContactsMay() ? `<span class="ctf-sp"></span><button type="button" class="ui-btn ui-btn-primary ctf-new" data-dirn-add="${_dE(pty)}">${typeof icon === 'function' ? icon('plus', 'w-3.5 h-3.5') : '+'}${_dE(i18t('dirn_add_contact'))}</button>`
        /* P-26, as drawn: "+ Add a person" a grey pill at the head's right — the one door to adding a colleague (Settings ›
           People's Add member, openSettingsAt), drawn only for an admin, who alone may add one (NO BUTTON YOU CANNOT USE) */
        : (typeof isAdmin === 'function' && isAdmin() && typeof openSettingsAt === 'function') ? `<span class="ctf-sp"></span><button type="button" class="ui-btn dirn-addp" data-dirn-addp>${typeof icon === 'function' ? icon('plus', 'w-3.5 h-3.5') : '+'}${_dE(i18t('dirn_add_person'))}</button>` : ''}</div>
      <label class="apn-ask dirn-ask is-filter">${typeof icon === 'function' ? icon('search', 'w-3.5 h-3.5') : ''}<input id="dirn-q" type="search" autocomplete="off" placeholder="${_dE(askPh)}" aria-label="${_dE(askPh)}" value="${_dE(_dir.q || '')}"></label>
      <div class="apn-bar" data-lh-seat="directory-nl">${chips}</div>
      <div class="cu-scroll" id="dir-scroll"><table class="apn-table cun-table dirn-table" data-list-seat="${_dE(DIR_SEAT)}">${C.colg}
        ${C.th}
        <tbody id="dir-tbody">${body || `<tr><td colspan="${C.n}" class="apn-none">${_dE(i18t('ap_wl_none_match'))}</td></tr>`}</tbody></table></div>
    </section><aside id="ins-panel" class="ins-panel" aria-label="${_dE(i18t('dir_panel_label'))}"></aside></div></div>`;
  if (o && o.rows && typeof listRowsSwapHtml === 'function'
    && listRowsSwapHtml({ page: '#dir-page', html: PAGE, table: '.apn-table.cun-table', tabSel: '[data-dirn-tab]', tabKey: 'data-dirn-tab' })){
    dirWireList(host, INS, book, { rows: true });
    return;
  }
  const at = typeof listCaretAt === 'function' ? listCaretAt('#dirn-q') : null;
  host.innerHTML = PAGE;
  if (typeof listCaretPut === 'function') listCaretPut('#dirn-q', at);
  dirWire(host, INS, book);
  if (INS && typeof insWatchWidth === 'function') insWatchWidth();
  if (typeof setActiveNav === 'function') setActiveNav('directory');
}
if (typeof document !== 'undefined' && !document._dirnWired){ document._dirnWired = true;
  document.addEventListener('click', e => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const tab = t.closest('[data-dirn-tab]'); if (tab){ e.preventDefault(); _dirn = tab.getAttribute('data-dirn-tab'); renderDirectory({ rows: true }); return; }
    if (t.closest('[data-dirn-party-clear]')){ e.preventDefault(); _dir.party = 'all'; renderDirectory(); _dCall('placeSave'); return; }
    /* + Party: a press opens its small menu, a choice shows only that party's people (the Parties panel's own landing) */
    const po = t.closest('.dirn-page [data-dirn-party-open]'); if (po){ e.preventDefault(); const m = po.parentNode.querySelector('.apn-rule-menu'); if (m){ const show = m.hidden; m.hidden = !show; po.setAttribute('aria-expanded', String(show)); } return; }
    const pp = t.closest('.dirn-page [data-dirn-party]'); if (pp){ e.preventDefault(); _dir.party = pp.getAttribute('data-dirn-party') || 'all'; renderDirectory(); _dCall('placeSave'); return; }
    { const open = document.querySelector('.dirn-page .apn-rule-menu:not([hidden])'); if (open && !t.closest('.apn-rule-w')) open.hidden = true; }
    const ad = t.closest('[data-dirn-add]'); if (ad){ e.preventDefault(); if (typeof partyContactsOpen === 'function') partyContactsOpen(ad.getAttribute('data-dirn-add'), { add: true }); return; }
    const ed = t.closest('[data-dirn-edit]'); if (ed){ e.preventDefault(); if (typeof partyContactsOpen === 'function') partyContactsOpen(ed.getAttribute('data-dirn-edit-party'), { edit: ed.getAttribute('data-dirn-edit') }); return; }
    if (t.closest('.dirn-page [data-dirn-addp]')){ e.preventDefault(); if (typeof openSettingsAt === 'function') openSettingsAt('people', 'person:new'); return; }
    const call = t.closest('[data-dirn-call]'); if (call){ e.preventDefault(); try { window.location.href = 'tel:' + String(call.getAttribute('data-dirn-call')).replace(/[^\d+]/g, ''); } catch (_){ globalThis.hatiQuiet?.('views/directory:load (2)', _);} return; }
    const pty = t.closest('.dirn-page [data-dir-party], #ins-panel [data-dir-party]'); if (pty && document.querySelector('.dirn-page')){ e.preventDefault(); if (typeof cuSelectParty === 'function') cuSelectParty(pty.getAttribute('data-dir-party')); return; }
    const m = t.closest('[data-dirn-mail]'); if (m){ e.preventDefault(); e.stopPropagation(); const p = dirBook().find(x => x.key === m.getAttribute('data-dirn-mail')); if (p && p.email){ try { window.location.href = 'mailto:' + p.email; } catch (_){ globalThis.hatiQuiet?.('views/directory:load (3)', _);} } }
  }, true);
  /* the box is not redrawn under the caret: every letter moves the rows and leaves the box alone */
  document.addEventListener('input', e => { if (e.target && e.target.id === 'dirn-q'){ _dir.q = e.target.value; renderDirectory({ rows: true }); } });
  /* AN HONEST FILTER (owner, 22 Nov 2026): every word typed narrows the list; a question is Jambo's, in his box at the
     panel's foot — the box no longer hands Enter to him */
}
function renderDirectory(o){
  const host = document.getElementById('content'); if (!host) return;
  const INS = (typeof insFits === 'function') && insFits() && typeof insPaintPanel === 'function';
  const keep = (() => { const sc = document.getElementById('dir-scroll'); return sc ? sc.scrollTop : 0; })();
  /* the list head's box keeps its id (dir-q), so a repaint while it is typed in puts the caret back */
  const typing = document.activeElement && document.activeElement.id === 'dir-q';
  const book = dirBook();
  const rows = dirRows(book, _dir.tab);
  dirLcReg();
  /* the new look draws People as drawn (round 6); the old look is unchanged */
  if (INS && typeof window.newLookOn === 'function' && newLookOn()){ void rows; dirnRender(host, INS, book, o); return; }
  const card = dirCardHtml(rows, book);
  host.innerHTML = `<style>${(typeof window !== 'undefined' && window.CU_WHO_CSS) || ''}${DIR_CSS}</style>
  <div id="dir-page" class="view-enter sap-page ap-page dir-page${INS ? ' is-ins' : ''}" data-ins-page="directory" data-ins="${INS ? '1' : '0'}">
    ${dirHeadHtml(book)}
    ${INS ? `<div class="ap-body is-ins dir-body">${card}<aside id="ins-panel" class="ins-panel" aria-label="${_dE(i18t('dir_panel_label'))}"></aside></div>`
      : `<div class="dir-body">${card}</div>`}
  </div>`;
  const sc = document.getElementById('dir-scroll'); if (sc && keep) sc.scrollTop = keep;
  dirWire(host, INS, book);
  if (typing){ const q = document.getElementById('dir-q'); if (q){ q.focus(); const len = q.value.length; try { q.setSelectionRange(len, len); } catch (_) { globalThis.hatiQuiet?.('views/directory:renderDirectory', _);} } }
  if (typeof lcPlace === 'function') lcPlace(DIR_SEAT);
  if (INS && typeof insWatchWidth === 'function') insWatchWidth();
  if (typeof setActiveNav === 'function') setActiveNav('directory');
}
function dirRepaint(){ if (typeof state !== 'undefined' && state.view === 'directory') renderDirectory(); }
/* the head's own presses (the box, the tabs, the chips, "+ Filter", Show
   more) are the list head's, delegated once (js/views/listhead.js); the page
   binds only what it draws itself */
function dirWire(host, INS, book){
  const manage = host.querySelector('#dir-manage');
  if (manage) manage.addEventListener('click', () => { if (typeof openSettingsAt === 'function') openSettingsAt('people'); });
  dirWireList(host, INS, book);
}
/* the list's own hands: the next page at the scroller's end, the rows and the panel */
let _dirPanelKey = null;
function dirWireList(host, INS, book, o){
  const rowsOnly = !!(o && o.rows);
  if (typeof lcScrollWire === 'function') lcScrollWire(host, DIR_SEAT);
  const tb = host.querySelector('#dir-tbody');
  if (!tb){ if (INS) dirPaintPanel(null, book); return; }
  const idOf = el => el.getAttribute('data-dir-row');
  const find = key => book.find(p => p.key === key) || null;
  if (INS && typeof insListWire === 'function'){
    const keys = [...tb.querySelectorAll('[data-dir-row]')].map(idOf);
    const sel = (typeof insPick === 'function') ? insPick(DIR_SEAT, keys) : keys[0];
    if (typeof insMarkRow === 'function') insMarkRow(tb, '[data-dir-row]', idOf, sel);
    /* a rows-only paint leaves the panel as it stands unless the person it is about has gone */
    if (!rowsOnly || sel !== _dirPanelKey) dirPaintPanel(find(sel), book);
    _dirPanelKey = sel;
    insListWire(tb, { rowSel: '[data-dir-row]', idOf,
      onSelect: key => { if (typeof insSelect === 'function') insSelect(DIR_SEAT, key); if (typeof insMarkRow === 'function') insMarkRow(tb, '[data-dir-row]', idOf, key); _dirPanelKey = key; dirPaintPanel(find(key), book); },
      onOpen: key => dirOpenLead(find(key)) });
    return;
  }
  /* Narrow window: no panel, so a press opens. */
  tb.addEventListener('click', e => {
    const row = e.target.closest && e.target.closest('[data-dir-row]');
    if (!row || (e.target.closest && e.target.closest('a'))) return;
    dirOpenLead(find(idOf(row)));
  });
}

/* ---- THE STYLE: the Parties page's band and card, plus the wall's own ----
   Tokens only; the one grey an absence wears is .dir-none, defined once in
   index.html for both shells. */
const DIR_CSS = `
  .dir-page{height:var(--view-h);box-sizing:border-box;}
  .dir-page .sap-band{padding-top:var(--page-pad-t);display:flex;flex-direction:column;gap:0;}
  .dir-body{flex:1;min-height:0;}
  .dir-card{display:flex;flex-direction:column;min-height:0;}
  .dir-page.is-ins .dir-card{overflow:hidden;}
  .dir-page:not(.is-ins) .dir-card{max-height:100%;}
  /* the table as drawn: round initials, the name, "(you)" in grey, an
     away colleague's amber pill; long cells end in an ellipsis, whole on hover */
  .dir-table tbody tr[data-dir-row]{cursor:pointer;}
  .dir-table tbody tr[data-dir-row]:focus{outline:none;}
  .dir-table tbody tr.is-sel td{background:color-mix(in srgb,var(--color-accent) 8%,transparent);}
  .dir-table tbody tr.is-sel td:first-child{box-shadow:inset 2px 0 0 var(--accent-solid);}
  .dir-table td.n,.dir-table th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;}
  .dir-table td.dir-td-cut{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:0;}
  /* a party's or a job's name is read whole: a long one takes a second line
     rather than being cut (round 19 draws them whole) */
  .dir-table td.dir-td-cut.dir-td-wrap{white-space:normal;text-overflow:clip;}
  .dir-clamp{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.3;overflow-wrap:break-word;}
  .ap-table.dir-table :is(td,th){padding-left:12px;padding-right:12px;}
  /* THE NAME CELL AS DRAWN (Part 8, the Legora way): the initials in the outlined square every list draws
     (Contracts' and Parties' .reg-av), the name — "(you)", an away pill beside it — over the job title and
     the role here */
  .dir-nm{display:flex;align-items:center;gap:10px;min-width:0;flex-wrap:nowrap;}
  .dir-nm-w{display:flex;flex-direction:column;min-width:0;flex:1 1 auto;}
  .dir-nm-l{display:flex;align-items:center;flex-wrap:wrap;gap:2px 6px;min-width:0;}
  .dir-side{display:inline-flex;align-items:center;gap:4px;font-weight:var(--w-label);font-size:13px;white-space:nowrap}
  td.dir-n{font-weight:var(--w-label)}
  .dir-tav{flex:none;width:28px;height:28px;border-radius:var(--radius);display:grid;place-items:center;font-size:11px;font-weight:var(--w-label);letter-spacing:.02em;line-height:1;background:transparent;color:var(--color-quiet);border:1px solid var(--rule-strong);}  /* outlined (Chambers, 20 Oct 2026) */
  .dir-table .dir-name{font-weight:var(--w-label);color:var(--color-text);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .dir-table .dir-sub{display:block;margin-top:1px;font-size:var(--t-micro);color:var(--color-quiet);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.3;}
  .dir-you{font-size:var(--t-body);color:var(--color-neutral-500);margin-left:2px;font-weight:var(--w-body);}
  .dir-away{flex:none;display:inline-flex;align-items:center;gap:3px;margin-left:2px;padding:1px 7px;border-radius:999px;background:var(--st-amber-bg);color:var(--st-amber-fg);
    font-size:var(--t-micro);font-weight:var(--w-label);vertical-align:1px;white-space:nowrap;}
  .dir-away .ap-for-ic{width:11px;height:11px;flex:none;}
  .dir-empty{padding:28px 14px;}
  .ins-panel .dir-ct{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;width:100%;padding:7px 0;border:0;border-top:1px solid var(--surface-2);
    background:none;font:inherit;font-size:var(--t-body);color:var(--color-text);text-align:left;cursor:pointer;}
  .ins-panel .dir-ct:first-child{border-top:0;padding-top:0;}
  .ins-panel .dir-ct:hover .dir-ct-n{color:var(--accent-ink);}
  .dir-ct-n{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .dir-ct-ref{font-size:var(--t-meta);color:var(--color-neutral-600);margin-right:6px;}
  .dir-ct-st{white-space:nowrap;}
  .dir-ct-sub{grid-column:1 / -1;font-size:var(--t-meta);color:var(--color-neutral-600);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  /* NAMED ON, AS DRAWN (round 19's People scene): the rows sit in a bordered
     white card, the name bold over its line, the stage on the right across
     both lines */
  .ins-panel .jl-ct-list{border:1px solid var(--color-divider);border-radius:var(--radius-lg);background:var(--color-surface);overflow:hidden;}
  .ins-panel .jl-ct-list .dir-ct{padding:9px 12px;border-top:1px solid var(--color-divider);}
  .ins-panel .jl-ct-list .dir-ct:first-child{border-top:0;padding-top:9px;}
  .ins-panel .jl-ct-list .dir-ct-n{font-weight:var(--w-strong);}
  .ins-panel .jl-ct-list .dir-ct-st{grid-column:2;grid-row:1 / span 2;align-self:center;}
  .ins-panel .jl-ct-list .dir-ct-sub{grid-column:1;}
  .ins-panel .jl-ct-list + .jl-all{margin-top:8px;}
  /* WAITING ON <NAME>, AS DRAWN: the work in a card without dots, its line on
     one line (the whole of it on the hover) */
  .ins-panel .jl-need.is-wait .jl-need-r{grid-template-columns:minmax(0,1fr) auto;}
  .ins-panel .jl-need.is-wait .jl-need-s{display:block;white-space:nowrap;text-overflow:ellipsis;}
  .ins-panel .dir-pp{display:flex;align-items:center;gap:var(--s-2);width:100%;padding:6px 0;border:0;border-top:1px solid var(--surface-2);
    background:none;font:inherit;font-size:var(--t-body);color:var(--color-text);text-align:left;cursor:pointer;}
  .ins-panel .dir-pp:first-child{border-top:0;padding-top:0;}
  .ins-panel .dir-pp:hover .dir-pp-n{color:var(--accent-ink);}
  .dir-pp .reg-av{width:24px;height:24px;font-size:10px;}
  .dir-pp-n{font-weight:var(--w-label);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .dir-pp-r{margin-left:auto;font-size:var(--t-meta);color:var(--color-neutral-600);white-space:nowrap;}
  .dir-chips{display:flex;flex-wrap:wrap;gap:6px;}
  .dir-chips span{font-size:var(--t-meta);padding:2px 8px;border:1px solid var(--color-divider);border-radius:999px;}
  .dir-more{padding-top:8px;font-size:var(--t-meta);color:var(--color-neutral-600);}
`;

Object.assign(window, { dirnPanelFive, dirnRowHtml, dirnRoleOf, dirnInitials, dirnSignedOf, dirnDoesOf, DIRN_DO, dirnSignQuoteOf, dirnPaperLines, DIRN_SIGN_CUE, dirnActsOf, DIRN_ASK_TL, dirnAwayOf, dirnWaitLineHtml, DIRN_W_DO, DIRN_W_TONE, dirnDay, dirnPanelHtml, renderDirectory, dirRepaint, dirPeople, dirBook, dirRows, dirMatches, dirTabCount, dirPeopleOfParty, dirRoleWords,
  dirRowHtml, dirColDefs, dirCellHtml, dirAwayPillHtml, DIR_PAGE, dirOpenPerson, dirPlace, dirPlacePut, dirOpenParty, dirShowContracts, dirOpenContract, dirPaintPanel, dirSelect, DIR_TABS,
  dirWaitingOn, dirPhoneOf, dirDoesFor, DIR_DOES, DIR_WAIT_MAX, DIR_WAIT_KIND, DIR_WAIT_OPEN, dirWaitGo, dirSay, dirNamedRoles, DIR_ROLE_NOUN, dirRoleNoun });
