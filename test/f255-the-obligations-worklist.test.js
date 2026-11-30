/* f255 — THE OBLIGATIONS WORKLIST, AND CHASING (owner-asked 29 Aug 2026, J-2.3)
   ========================================================================
   The Obligations tab answers "what does THIS contract commit us to". The
   question underneath it — what is waiting on me this week, across everything
   — had no screen at all: the Calendar answers "what falls in October", which
   is a different question and a worse one to work from.

   WHAT IS PINNED HERE:
     1  it is a table of OBLIGATIONS, not of contracts, and it counts nothing
        of its own — one population, one band list, one verb
     2  every filter narrows that one population, and a dateless obligation is
        in no due window
     3  a row opens its contract on the Obligations tab
     4  CHASING records the fact whether or not the mail goes
     5  …and the address is the server's to decide, never the body's
     6  obligations still never travel to the counterparty
     7  both languages
   ======================================================================== */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld, supplyContract } = require('./world');
const { startHatiWithMail, seedWorkspace, plantContract } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const OB_CODE = strip(read('js/obligations.js'));
const APP = strip(read('js/app.js'));
const CORE = strip(read('js/core.js'));
const HOME = strip(read('js/views/home.js'));
const SRV = read('server/server.js');
const HTML = read('index.html');
const I18N = read('js/i18n.js');

const isoDay = off => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+off);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };

/* A book spanning three contracts, because a worklist that cannot be shown to
   cross one is not a worklist. */
function book(){
  const w = buildWorld({ intelView: true, contractView: true });
  const win = w.win;
  const roster = [{ id: 'u1', name: 'Wanjiku Kamau', email: 'wanjiku@hati.test', role: 'admin' }];
  const c1 = supplyContract({ id: 'MK-1', name: 'Supply', folder: 'proc', obligations: [
    { id: 'a1', desc: 'Quarterly report', due: isoDay(-9), status: 'open', assignee: 'Wanjiku Kamau' },
    { id: 'a2', desc: 'Insurance on file', due: isoDay(200), status: 'open', assignee: 'Wanjiku Kamau' },
  ]});
  const c2 = supplyContract({ id: 'MK-2', name: 'Lease', folder: 'ops',
    counterparty: 'Nordkust', counterpartyEmail: 'ops@nordkust.test', obligations: [
    { id: 'b1', desc: 'Deliver the audited accounts', due: isoDay(-3), status: 'open', party: 'theirs' },
    { id: 'b2', desc: 'Undated duty', due: '', status: 'open', assignee: 'Nobody At All' },
    { id: 'b3', desc: 'Already filed', due: isoDay(-40), status: 'done', completedAt: isoDay(-41) },
  ]});
  const c3 = supplyContract({ id: 'MK-3', name: 'Declined one', status: 'Declined', obligations: [
    { id: 'c1', desc: 'Never counted', due: isoDay(-1), status: 'open' },
  ]});
  win.state = Object.assign(win.state || {}, { contracts: [c1, c2, c3], activeId: 'MK-1', view: 'obligations' });
  win.getUsers = () => roster;
  win.currentUser = () => roster[0];
  win.getContract = id => (win.state.contracts.find(x => x.id === id) || null);
  win._obwF = null;
  return { w, win, c1, c2, c3 };
}
const rowsWith = (win, f) => { const cur = win.obwFilters();
  Object.assign(cur, { whose:'all', state:'open', side:'all', folder:'all', due:'all' }, f || {});
  return win.obwRows(cur); };

/* ================================================ 1 — ONE POPULATION */
describe('f255 (1) — a table of obligations, counting nothing of its own', () => {
  test('it lists obligations from more than one contract', () => {
    const { win } = book();
    const r = rowsWith(win, {});
    assert.ok(new Set(r.map(x => x.cid)).size >= 2, 'more than one contract');
    assert.ok(r.every(x => x.cid && x.cname), 'and each row names the contract it is on');
  });

  test('the live book only — a declined contract has no deliverables', () => {
    const { win } = book();
    assert.ok(!rowsWith(win, { state: 'all' }).some(x => x.cid === 'MK-3'));
  });

  test('IT BORROWS EVERY READING', () => {
    /* allObligations for the book, obState for overdue, obligationBand for the
       pile, toggleObligation for the act. A new copy of any of them is how two
       screens come to disagree about one commitment. */
    /* ---- RE-POINTED IN PLACE 26 Sep 2026 (the Inspector on this page) ----
       The population moved out of obwRows into obwBook, and the filters into
       obwPass, so the list, each view's count and the head line ask ONE
       population once per paint rather than walking the book once per view.
       The claim is unchanged: the three functions together are "the page's
       reading", and every name below must still be asked there. */
    const fn = ['obwBook()', 'obwPass(o, f)', 'obwRows(f)']
      .map(sig => OB_CODE.match(new RegExp('function ' + sig.replace(/[()]/g, '\\$&') + '\\{[\\s\\S]*?\\n\\}'))[0]).join('\n');
    /* ---- RE-POINTED IN PLACE 31 Aug 2026 (L-3) ---- The claim is unchanged and
       is STRONGER: obligationBand takes the CONTRACT now, so this page reads the
       payment chain through the same function the contract's own tab does. It
       was `obligationBand(o)`; a bare-arity match would pass on a page that had
       quietly stopped passing the contract and so stopped seeing chains at all. */
    for (const r of ['allObligations()', 'obState(o)', 'obligationBand(o,', 'obligationDue(o)'])
      assert.ok(fn.includes(r), `${r} is the one reading and this page asks it`);
    assert.ok(!/status\s*=\s*['"]/.test(fn), 'and it writes nothing');
  });

  test('the bands are the tab’s own, so the two screens agree', () => {
    const { win } = book();
    const list = OB_CODE.match(/function renderObligationsList\(\)\{[\s\S]*?\n\}/)[0];
    const tab  = OB_CODE.match(/function roomObligationsHtml\(c\)\{[\s\S]*?\n\}/)[0];
    /* ---- REVERSED IN PLACE 31 Aug 2026 (L-3), AND STRONGER FOR IT ----
       It pinned the LITERAL four and went red the day a fifth arrived — but
       what it was ever about is that BOTH screens read ONE list, which is why
       "due this month" cannot come to mean two things. Pinned as that relation
       now, so the next band costs no test edit: the rulebook's own "pin the
       relation, not the number", paid for four times in the J-5 build. */
    assert.match(list, /OBLIG_BANDS\.map/);
    assert.match(tab,  /OBLIG_BANDS\.map/, 'and the contract tab maps the same list');
    const keys = Array.from(win.OBLIG_BANDS).map(b => b[0]);
    assert.ok(keys.length >= 4 && keys[0] === 'overdue' && keys[keys.length - 1] === 'done',
      'urgent first, finished last: ' + keys.join(','));
    assert.equal(new Set(keys).size, keys.length, 'every band is named once');
    /* AND THE WAITING BAND SITS AFTER 'later', NOT SECOND — a step waiting on
       an earlier one needs nobody, and these bands are ordered by what needs
       you first. This is the one place that decision is written down as a
       check rather than as prose. */
    assert.ok(keys.indexOf('waiting') > keys.indexOf('later'),
      'waiting is not work you can do, so it does not sit above work you can');
  });

  test('and the door’s count is what is LATE, borrowed not derived', () => {
    const { win } = book();
    assert.equal(win.obligationsDoorCount(), 2, 'two overdue across the live book');
    assert.match(APP, /obligations: \(typeof obligationsDoorCount==='function'\)\?obligationsDoorCount\(\):0/);
    assert.match(APP, /obligations:'amber'/, 'amber, like every count that means work owed');
  });
});

/* ================================================ 2 — THE FILTERS */
describe('f255 (2) — every filter narrows the one population', () => {
  test('state, side and whose', () => {
    const { win } = book();
    assert.equal(rowsWith(win, { state: 'overdue' }).length, 2);
    assert.equal(rowsWith(win, { state: 'done' }).length, 1);
    assert.equal(rowsWith(win, { state: 'all' }).length, 5);
    assert.equal(rowsWith(win, { side: 'theirs' }).length, 1);
    assert.equal(rowsWith(win, { whose: 'mine' }).length, 2, 'both of Wanjiku’s');
    /* ---- REVERSED IN PLACE 26 Sep 2026 (the Inspector's own chip, "Nobody
       owns it") ---- It counted the theirs one too, because nothing on our side
       is reminded about it. But the chip names OWNERSHIP, and an obligation of
       theirs has an owner — the other side, named in the row's own Whose
       cell — so counting it under "Nobody owns it" filled the cut with rows
       nobody here could give an owner to. What it is for is the ONE named
       after nobody, and that is still here. */
    assert.equal(rowsWith(win, { whose: 'none' }).length, 1,
      'the one named after nobody — the theirs one has an owner, the other side');
    assert.ok(rowsWith(win, { whose: 'none' }).every(x => x.id === 'b2'), 'and it is that one');
  });

  test('the value stream narrows it too', () => {
    const { win } = book();
    assert.equal(rowsWith(win, { folder: 'ops', state: 'all' }).length, 3);
    assert.equal(rowsWith(win, { folder: 'proc', state: 'all' }).length, 2);
  });

  test('A DATELESS OBLIGATION IS IN NO DUE WINDOW', () => {
    /* Nothing is ever sent about one and no window can contain it. Dropping it
       here is what makes "due in 7 days" mean the same thing on this page as
       it does in the bell. */
    const { win } = book();
    const r = rowsWith(win, { due: '7' });
    assert.ok(!r.some(x => x.id === 'b2'), 'the undated one is not in the window');
    assert.equal(r.length, 2, 'the two overdue ones are');
    assert.ok(rowsWith(win, { due: 'all' }).some(x => x.id === 'b2'), 'and it is not lost');
  });

  test('the filters are per sitting, not stored', () => {
    /* A stored filter lands a reader on a narrowed page a week later with
       nothing on screen saying why — the register's own lesson, and this page
       has no saved-view machinery to say it with. */
    assert.ok(!/localStorage/.test(OB_CODE.match(/function obwFilters\(\)\{[\s\S]*?\n\}/)[0]));
    assert.ok(!/lsSet\(OBW_KEY/.test(OB_CODE));
  });

  test('a stream the reader cannot see is not on the list', () => {
    const { win } = book();
    win.canAccessFolder = f => f !== 'ops';
    assert.ok(!rowsWith(win, { state: 'all' }).some(x => x.cid === 'MK-2'));
  });
});

/* ================================================ 3 — THE DOOR AND THE LANDING */
describe('f255 (3) — the door, and where a row lands', () => {
  test('it is a door in the EVERYDAY group with a count', () => {
    assert.match(HTML, /data-view="obligations" class="nav-item"/);
    assert.match(HTML, /data-count="obligations"/);
    /* ABOVE THE ADMINISTRATION FOLD, which starts shut — the wrong shelf for a
       door every role presses, and the exact mistake the Requests door made
       and had corrected. Anchored on the section's own markup rather than on
       the word, which appears in half a dozen comments above it. */
    /* Since 20 Sep 2026 (DECIDE 4 of the redesign order) the everyday group
       is WORK — Home · Contracts · Negotiations · Approvals · Obligations ·
       Calendar — and the toggled fold is the Company group. Same claim: the
       door sits in the everyday group, before the fold. */
    const i = HTML.indexOf('data-view="obligations"');
    const work = HTML.indexOf('data-section="work"');
    const admin = HTML.indexOf('data-section-toggle="settings"');
    assert.ok(i > 0 && work > 0 && admin > 0 && work < i && i < admin, 'in the everyday group');
  });

  test('the view is registered everywhere a view has to be', () => {
    assert.match(APP, /view==='obligations'\) renderObligationsList\(\)/, 'it draws');
    assert.match(APP, /case 'obligations': return \[i18t\('nav_obligations'\)/, 'it is named');
    /* the allowlist gained 'approvals' beside it on 20 Sep 2026; the claim is
       membership, so it is asked of the list rather than of its neighbours */
    assert.match(CORE, /setView\(\[[^\]]*'obligations'[^\]]*\]\.includes\(state\.view\)/,
      'and a reader who was on it when they closed the tab comes back to it');
  });

  test('a row opens its contract ON THE OBLIGATIONS TAB', () => {
    const list = OB_CODE.match(/function renderObligationsList\(\)\{[\s\S]*?\n\}/)[0];
    /* RE-POINTED 14 Oct 2026 (the overnight work order, step 2): the row goes
       through obOpenContract carrying its own key, which lands on the Board's
       Obligations view for that contract with the row chosen (was Home's
       Document, the panel's Obligations tab, 11 Oct) */
    assert.match(list, /const go = \(cid, key\) => obOpenContract\(cid, key\);/,
      'a row that opened the Document tab would make the reader hunt for what '
      + 'they pressed');
    assert.match(list, /go\(tr\.getAttribute\('data-obw-cid'\), tr\.getAttribute\('data-obw-key'\)\)/, 'the row hands over its key');
    const open = OB_CODE.match(/function obOpenContract\([\s\S]*?\n\}/)[0].replace(/\/\*[\s\S]*?\*\//g, '');
    assert.match(open, /roomOpenAt\(cid, 'oblig'\)/, 'the Board\'s Obligations view');
    assert.doesNotMatch(open, /pdOpenOnHome/, 'never the paper\'s panel tab any more');
  });

  /* REVERSED IN PLACE 30 Aug 2026. This pinned `go:{nav:'obligations'}`, which
     is a bare setView — and a bare setView lands on the page's DEFAULT
     narrowing (every open obligation at any horizon) while the card counts
     the dated ones due inside thirty days. A card reading 2 opened a list of
     4. The claim it was making — this card lands on the worklist and not on
     the Calendar — is unchanged and is asserted below; what is added is the
     half that makes it honest, that the list narrows with the reading the card
     counted. */
  test('and the Home card lands on this list, narrowed to what it counted', () => {
    assert.match(HOME, /go:\{obligations:\{state:'open', due:'30'\}\}/,
      'the destination is this page, and it names the cut');
    assert.match(HOME, /openObligations\(30\)[\s\S]{0,80}days!=null/,
      'which is the same reading the number itself is counted from');
    /* RE-POINTED IN PLACE 24 Sep 2026: the desktop press that applied this cut
       left with the tiles (the Map took their place); the Map's own
       obligations door applies ITS cut through the same one door. */
    assert.match(HOME, /obwGoFiltered\(\{state:'open', side:'theirs'\}\)/, 'and one door applies it');
  });

  test('the sidebar door narrows to its own count too, and only while it has one', () => {
    /* Its badge counts what is LATE. At zero the door carries no number, so
       there is nothing for the list to match and narrowing to an empty cut
       would be a door onto a blank page. */
    assert.match(APP, /v==='obligations'&&window\.obwGoFiltered/);
    assert.match(APP, /obligationsDoorCount\(\)\)\?\{state:'overdue'\}:\{\}/);
  });

  test('and a named door states the WHOLE filter set, so nothing stale is inherited', () => {
    const fn = OB_CODE.match(/function obwGoFiltered\(patch\)\{[\s\S]*?\n\}/)[0];
    assert.match(fn, /_obwF = \{ whose:'all', state:'open', side:'all', folder:'all', due:'all', \.\.\./,
      'the filters are per sitting and were never cleared on arrival');
  });
});

/* ================================================ 4 — THE CHASE */
describe('f255 (4) — chasing is recorded when the email left (owner, 30 Nov 2026)', () => {
  test('it is offered on a THEIRS obligation and nowhere else', () => {
    const list = OB_CODE.match(/function renderObligationsList\(\)\{[\s\S]*?\n\}/)[0];
    assert.match(list, /theirs && o\.st !== 'done'/,
      'on ours there is nobody to chase, and on a finished one nothing to '
      + 'chase about — a verb that cannot work is not drawn');
  });

  /* ---- PIN THE FUNCTION, NOT ITS SIGNATURE (re-pointed 16 Sep 2026) ----
     These four claims matched on `obligationChase(cid, obId)` written out in
     full, so the day the chase grew an additive third argument — `opts`, for
     the cohort act, which cannot ask fourteen questions or print fourteen
     toasts — all four threw on a null match rather than reporting anything.
     A net that a parameter list can silence is a net that says nothing about
     the behaviour it was written for. The name is the anchor now. */
  const chaseSrc = () => {
    const m = OB_CODE.match(/async function obligationChase\([^)]*\)\{[\s\S]*?\n\}/);
    assert.ok(m, 'obligationChase is not where this file expects it');
    return m[0];
  };

  /* REVERSED (owner, 30 Nov 2026, Deep Check round 9's open question: "use your recommendations"): a duty is marked
     Chased only when the chase email really leaves — "sent means sent". The route stamps it on delivery; the page takes
     the route's stamp and line; with no server (no mail at all) the stamp is still the person's own record. */
  test('CHASED ONLY WHEN THE EMAIL LEFT — the route\'s stamp, taken by the page', () => {
    const fn = chaseSrc();
    const send = fn.indexOf("api(`contracts/");
    const local = fn.indexOf("if(!window.API_MODE || !API_MODE()){");
    assert.ok(local > 0 && send > local, 'the local stamp is in the no-server branch, before the route');
    assert.doesNotMatch(fn.slice(0, local), /o\.chasedAt = isoDay/, 'nothing stamped before it is known whether the mail goes');
    assert.match(fn.slice(local, send), /o\.chasedAt = isoDay\(new Date\(\)\)/, 'no server: the person\'s own record');
    assert.match(fn.slice(send), /if\(r && r\.emailSent && r\.stamp\) Object\.assign\(o, r\.stamp\);/, 'on a server: only the route\'s stamp, only when sent');
    assert.match(fn, /logAudit\(c, r\.trailLine\.action \|\| 'Obligation', r\.trailLine\.detail\)/, 'History says what happened, either way');
  });

  test('it asks first, because this is the one act here that leaves the building', () => {
    const fn = chaseSrc();
    assert.match(fn, /await confirmDialog\(/);
    assert.match(fn, /if\(!ok\) return _no\(/, 'and a refusal writes nothing');
  });

  test('it refuses one of ours, and refuses a viewer', () => {
    const fn = chaseSrc();
    assert.match(fn, /if\(!obligationIsTheirs\(o\)\)\{ if\(!_quiet\) toast\(i18t\('ob_chase_ours'\)/);
    assert.match(fn, /if\(typeof canEdit === 'function' && !canEdit\(\)\)/);
  });

  test('THREE HONEST ANSWERS, the shape every other mail here reports', () => {
    const fn = chaseSrc();
    assert.match(fn, /r\.emailSent/); assert.match(fn, /r\.outbox/); assert.match(fn, /r\.emailError/);
  });
});

/* ================================================ 5 — THE SERVER */
describe('f255 (5) — the address is the server’s to decide', () => {
  let h, W, mail;
  /* planted: the server no longer lets a save say this (Deep Check round 5) */
  const put = (id, over) => plantContract(h, W.admin, Object.assign({
    id, name: 'Chase — ' + id, counterparty: 'Nordkust Industri AB',
    counterpartyEmail: 'ops@nordkust.test', status: 'Signed', fields: {}, metadata: {},
    obligations: [
      { id: 'th', desc: 'Deliver the audited accounts', due: '2026-01-01', status: 'open', party: 'theirs' },
      { id: 'us', desc: 'Pay the invoice', due: '2026-01-01', status: 'open', party: 'ours' },
      { id: 'fin', desc: 'Already filed', due: '2026-01-01', status: 'done', party: 'theirs' }],
    audit: [], rounds: [], versions: [], signatures: [], comments: [] }, over || {}));
  const chase = body => W.admin.raw('/api/contracts/MK-CHASE/chase', { method: 'POST', body });
  const pause = ms => new Promise(r => setTimeout(r, ms));

  before(async () => { h = await startHatiWithMail(); W = await seedWorkspace(h); mail = h.mail; });
  after(async () => { await h.stop(); });

  test('a body-supplied address is REFUSED — the open-relay rule', async () => {
    await put('MK-CHASE');
    const r = await chase({ obligationId: 'th', email: 'somebody@elsewhere.test' });
    assert.equal(r.status, 400);
    assert.match(r.json.error, /resolves the counterparty’s address/);
  });

  test('it mails the address on the CONTRACT, and says so', async () => {
    mail.reset();
    const r = await chase({ obligationId: 'th' });
    assert.equal(r.status, 200);
    assert.equal(r.json.to, 'ops@nordkust.test');
    assert.equal(r.json.emailSent, true);
    await pause(200);
    const got = mail.sent.filter(m => (m.subject + ' ' + m.text).includes('Deliver the audited accounts'));
    assert.equal(got.length, 1);
    assert.equal(got[0].to, 'ops@nordkust.test');
  });

  /* ---- WHAT LEAVES THE BUILDING HAS TO BE READABLE BY THE PERSON IT IS SENT
     TO. The recipient is the COUNTERPARTY: no account here, no session, no
     scope. A `#contract=<id>` link is resolved by openFromHash against the
     signed-in reader's own bootstrap, on the far side of the sign-in wall, so
     it handed an outside reader a sign-in page — the exact class the launch
     audit closed once already. */
  test('the chase carries a link the counterparty can actually open, or none', async () => {
    mail.reset();
    await chase({ obligationId: 'th' });
    await pause(200);
    const m = mail.sent.find(x => (x.subject + ' ' + x.text).includes('Deliver the audited accounts'));
    assert.ok(m, 'the message went');
    assert.ok(!/#contract=/.test(m.text),
      'never the app deep link — its reader has no account to sign in with');
    const share = await W.admin.json('/api/shares', { method: 'POST', body: {
      payload: { kind: 'hati-share', org: 'Highland Corporate Ltd',
        contract: { id: 'MK-CHASE', name: 'Chase — MK-CHASE', counterparty: 'Nordkust Industri AB' } },
      channel: 'copy', durable: true, purpose: 'view',
      recipient: { name: 'Nordkust', email: 'ops@nordkust.test' } } });
    mail.reset();
    await chase({ obligationId: 'th' });
    await pause(200);
    const m2 = mail.sent.find(x => (x.subject + ' ' + x.text).includes('Deliver the audited accounts'));
    assert.ok(m2 && /#share=/.test(m2.text),
      'once they hold a standing link, that is what the message points at');
    assert.ok(share && (share.link || share.token), 'and it is a real link');
  });

  test('an obligation with no date is chased without "due on ."', async () => {
    /* planted: the server no longer lets a save say this (Deep Check round 5) */
    await plantContract(h, W.admin, {
      id: 'MK-NODATE', name: 'Supply agreement', counterparty: 'Nordkust',
      counterpartyEmail: 'ops@nordkust.test', status: 'Signed', fields: {}, metadata: {},
      obligations: [{ id: 'th', desc: 'Deliver the audited accounts', status: 'open', party: 'theirs' }],
      audit: [], rounds: [], versions: [], signatures: [], comments: [] });
    mail.reset();
    const r = await W.admin.raw('/api/contracts/MK-NODATE/chase', { method: 'POST', body: { obligationId: 'th' } });
    assert.equal(r.status, 200);
    await pause(200);
    const m = mail.sent.find(x => (x.subject + ' ' + x.text).includes('Deliver the audited accounts'));
    assert.ok(m, 'it still goes — an undated duty is a legitimate thing to ask about');
    assert.ok(!/due on \./.test(m.text), 'and it does not say "due on ."');
    assert.ok(!/\{due\}/.test(m.text), 'nor leave the placeholder in');
  });

  test('it refuses one of OURS and one already done', async () => {
    const a = await chase({ obligationId: 'us' });
    assert.equal(a.status, 409);
    assert.equal(a.json.reason, 'ours');
    const b = await chase({ obligationId: 'fin' });
    assert.equal(b.status, 409);
    assert.equal(b.json.reason, 'done');
  });

  test('NOWHERE TO WRITE IS A FACT, NOT A FAILURE', async () => {
    /* The browser has already recorded the chase; this says plainly that no
       message went and where to put an address. */
    /* planted: the server no longer lets a save say this (Deep Check round 5) */
    await plantContract(h, W.admin, {
      id: 'MK-CHASE2', name: 'No address', counterparty: 'Nordkust', status: 'Signed',
      fields: {}, metadata: {}, obligations: [
        { id: 'th', desc: 'Something they owe', due: '2026-01-01', status: 'open', party: 'theirs' }],
      audit: [], rounds: [], versions: [], signatures: [], comments: [] });
    const r = await W.admin.raw('/api/contracts/MK-CHASE2/chase', { method: 'POST', body: { obligationId: 'th' } });
    assert.equal(r.status, 200);
    assert.equal(r.json.reason, 'no-address');
    assert.equal(r.json.emailSent, false);
    assert.match(r.json.emailError, /no email address on file/);
  });

  /* REWRITTEN 30 Aug 2026. This POSTed to MK-NOPE — a contract nothing ever
     creates — as the UNRESTRICTED member, so the 404 meant "no such contract"
     and said nothing about scope: delete the inScope guard from the route and
     it still passed, and it passed at the parent too, where the route does not
     exist and Express 404s the path. It now uses a contract that REALLY EXISTS
     in a stream the caller cannot see, and proves the same request works for
     somebody who can. */
  test('a contract out of the caller’s scope is invisible here too', async () => {
    /* planted: the server no longer lets a save say this (Deep Check round 5) */
    await plantContract(h, W.admin, {
      id: 'MK-SCOPE', name: 'Out of reach', counterparty: 'Nordkust',
      counterpartyEmail: 'ops@nordkust.test', status: 'Signed', folder: 'sales',
      fields: {}, metadata: {}, obligations: [
        { id: 'th', desc: 'Something they owe', due: '2026-01-01', status: 'open', party: 'theirs' }],
      audit: [], rounds: [], versions: [], signatures: [], comments: [] });
    const mine = await W.admin.raw('/api/contracts/MK-SCOPE/chase', { method: 'POST', body: { obligationId: 'th' } });
    assert.equal(mine.status, 200, 'the admin can see it, so the request itself is good');
    const r = await W.restricted.raw('/api/contracts/MK-SCOPE/chase', { method: 'POST', body: { obligationId: 'th' } });
    assert.equal(r.status, 404, 'and a member scoped to another stream cannot');
  });
});

/* ================================================ 6 — AND THEY STILL DO NOT TRAVEL */
describe('f255 (6) — obligations never reach the counterparty', () => {
  test('the share payload never touches them', () => {
    const src = strip(read('js/negotiation.js')) + strip(read('js/core.js'));
    const fn = src.match(/function buildSharePayload\([\s\S]*?\n\}/);
    assert.ok(fn, 'the builder is there to read');
    assert.ok(!/obligations/.test(fn[0]));
  });
  test('and the chase route is the only new way one reaches them — as prose, not as data', () => {
    const r = SRV.match(/app\.post\('\/api\/contracts\/:id\/chase'[\s\S]*?\n\}\);/)[0];
    assert.ok(!/obligations:/.test(r), 'it sends a sentence, never the record');
    assert.match(r, /auth, editor/, 'and a viewer cannot press it');
  });
});

/* ================================================ 7 — BOTH LANGUAGES */
describe('f255 (7) — both languages', () => {
  const KEYS = ['nav_obligations', 'nav_obligations_title', 'ob_f_whose', 'ob_f_state',
    'ob_f_side', 'ob_f_folder', 'ob_f_due', 'ob_none_match', 'ob_open_contract',
    'ob_chase', 'ob_chase_title', 'ob_chase_body', 'ob_chase_go', 'ob_chase_ours',
    'ob_chase_sent', 'ob_chase_outbox', 'ob_chase_failed', 'ob_chased', 'ob_chased_on',
    'ob_gone'];
  test('every key is written twice and the two are not the same words', () => {
    for (const k of KEYS){
      const hits = [...I18N.matchAll(new RegExp('^    ' + k + ": '([^']*)'", 'gm'))].map(m => m[1]);
      assert.equal(hits.length, 2, `${k} is missing from one dictionary`);
      assert.notEqual(hits[0], hits[1], `${k} is untranslated`);
    }
  });
  test('and the mail that leaves the building is written twice too', () => {
    for (const k of ['mail_ob_chase_subject', 'mail_ob_chase_line',
      'mail_ob_chase_line_nodate', 'mail_ob_chase_open'])
      assert.equal((I18N.match(new RegExp('^    ' + k + ':', 'gm')) || []).length, 2, k);
  });
});
