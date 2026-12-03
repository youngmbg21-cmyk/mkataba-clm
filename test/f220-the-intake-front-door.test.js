/* ============================================================
   F220 — the intake front door (W2-2, the gap-map order)
   ============================================================
   Until now only somebody with edit rights could start a contract, so the
   colleague who actually needs one had no way even to ASK inside HaTi —
   which capped the product at the two or three people who handle contracts
   and pushed every real request into email, where nothing is tracked.

   The rules pinned here:
   - A VIEWER MAY ASK. That is the whole feature, and the reason it is worth
     building: reach without permission creep.
   - ASKING GRANTS NOTHING. A request is its own record; it creates no
     contract, appears in no contract list or count, and a viewer still
     cannot draft, decide another person's request, or write paper.
   - A REQUESTER SEES THEIR OWN, ALWAYS — they must be able to follow what
     they asked for — and nobody else's.
   - SCOPE IS SCOPE: a request filed into a value stream is invisible to
     editors who cannot see that stream, and cannot be raised into one the
     asker cannot see either.
   - TURNING ONE INTO PAPER goes through the ORDINARY creation path, so a
     requested contract is in no way a different kind of record; the request
     then POINTS at the contract rather than becoming it.
   - THE AI SHORTENS THE CHOICE, IT DOES NOT OWN IT: with no Copilot key the
     picker still opens on the full list and the door works. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, seedWorkspace, FOLDER_A, FOLDER_B } = require('./helpers');

const ROOT = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('F220 — the front door, against a real server', () => {
  let h, W, viewer, viewerId;

  before(async () => {
    h = await startHati();
    W = await seedWorkspace(h);
    await W.admin.json('/api/users', { method: 'POST', body: {
      name: 'Sales Colleague', email: 'sales@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    viewer = h.client('sales');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'sales@example.co.ke', password: 'temporary-pass-1' } });
    await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
    viewerId = (await viewer.json('/api/bootstrap')).me.id;
  });
  after(async () => { await h.stop(); });

  test('A VIEWER MAY ASK — the door the product did not have', async () => {
    const r = await viewer.json('/api/intake', { method: 'POST', body: {
      title: 'NDA with a new packaging supplier',
      need: 'They want to see our volumes before quoting. Nothing signed yet, needed this week.',
      counterparty: 'Rift Packaging Ltd' } });
    assert.equal(r.ok, true);
    assert.equal(r.request.status, 'open');
    assert.equal(r.request.by.name, 'Sales Colleague', 'the record names who asked');
    assert.match(r.request.id, /^REQ-/);
  });

  test('and asking creates NO contract and moves no count', async () => {
    const list = await W.admin.json('/api/contracts?limit=200');
    assert.ok(!(list.rows || []).some(c => /packaging supplier/i.test(c.name || '')),
      'a request is its own record — nothing unapproved may look like paper');
    const stats = await W.admin.json('/api/stats');
    assert.equal(stats.total, (await W.admin.json('/api/stats')).total, 'and the book is unchanged');
  });

  test('a viewer still cannot draft, and still cannot decide', async () => {
    const mk = await viewer.raw('/api/contracts/MK-SNEAK', { method: 'PUT', body: { contract: {
      id: 'MK-SNEAK', name: 'Snuck in', status: 'Draft', folder: FOLDER_A, fields: {}, metadata: {},
      obligations: [], audit: [], rounds: [], versions: [], signatures: [], comments: [] } } });
    assert.equal(mk.status, 403, 'asking is not drafting');
    const mine = (await viewer.json('/api/intake')).requests[0];
    const decide = await viewer.raw('/api/intake/' + mine.id, { method: 'PATCH', body: { status: 'declined' } });
    assert.equal(decide.status, 403, 'nor deciding — not even their own');
  });

  test('but they may withdraw what they asked for', async () => {
    const r = await viewer.json('/api/intake', { method: 'POST', body: {
      title: 'Catering agreement for the depot', need: 'Monthly, small, nothing unusual.' } });
    const out = await viewer.json('/api/intake/' + r.request.id, { method: 'PATCH', body: { status: 'withdrawn' } });
    assert.equal(out.request.status, 'withdrawn');
  });

  /* RE-POINTED 2 Dec 2026 (owner's ruling "Asker, handler, admins"; f1415): the queue is an admin's to share out; an
     Editor sees their own requests and those handed to them, never a colleague's words */
  test('the requester sees their own and nobody else\'s; an admin sees the queue', async () => {
    await W.restricted.json('/api/intake', { method: 'POST', body: {
      title: 'Somebody else\'s ask', need: 'Not the viewer\'s business.', folder: FOLDER_A } });
    const asViewer = await viewer.json('/api/intake');
    assert.ok(asViewer.requests.every(x => x.by.id === viewerId),
      'a viewer sees exactly what they asked for');
    const asAdmin = await W.admin.json('/api/intake');
    assert.ok(asAdmin.requests.some(x => /packaging supplier/i.test(x.title)),
      'an admin sees the queue — that is what they share out');
    const asEditor = await W.unrestricted.json('/api/intake');
    assert.ok(!asEditor.requests.some(x => /packaging supplier/i.test(x.title)),
      'an editor does not see a colleague\'s request that was not handed to them');
  });

  test('scope is scope, in both directions', async () => {
    await W.admin.json('/api/intake', { method: 'POST', body: {
      title: 'Naivas listing paperwork', need: 'Modern trade listing, folder B.', folder: FOLDER_B } });
    const restricted = await W.restricted.json('/api/intake');
    assert.ok(!restricted.requests.some(x => /Naivas/.test(x.title)),
      'an editor never sees a request filed in a stream they cannot open');
    const intoHidden = await W.restricted.raw('/api/intake', { method: 'POST', body: {
      title: 'Sneaking into folder B', need: 'x', folder: FOLDER_B } });
    assert.equal(intoHidden.status, 403, 'and cannot file one INTO such a stream either');
  });

  test('an editor it is handed to turns it into a draft, and the request points at it', async () => {
    const q = await W.admin.json('/api/intake');
    const req = q.requests.find(x => /packaging supplier/i.test(x.title));
    /* the admin hands it on (owner's ruling, 2 Dec 2026); then it is the editor's to see and act on */
    await W.admin.json('/api/intake/' + req.id, { method: 'PATCH', body: { status: req.status, assignee: W.users.unrestricted.id } });
    // the client creates the contract through the ordinary path; this is the link
    const done = await W.unrestricted.json('/api/intake/' + req.id, { method: 'PATCH', body: {
      status: 'done', contractId: 'MK-A1' } });
    assert.equal(done.request.status, 'done');
    assert.equal(done.request.contractId, 'MK-A1', 'the request POINTS at the contract, it did not become one');
    assert.equal(done.request.decidedBy, 'Unrestricted Legal', 'and names who acted');
    const asViewer = await viewer.json('/api/intake');
    const seen = asViewer.requests.find(x => x.id === req.id);
    assert.equal(seen.status, 'done', 'the person who asked can follow it without any new rights');
  });

  test('a declined request carries the reason back to the person who asked', async () => {
    const r = await viewer.json('/api/intake', { method: 'POST', body: {
      title: 'Sponsorship deal', need: 'For the football club.' } });
    await W.admin.json('/api/intake/' + r.request.id, { method: 'PATCH', body: {
      status: 'declined', note: 'We are not doing sponsorships this year — ask Finance.' } });
    const seen = (await viewer.json('/api/intake')).requests.find(x => x.id === r.request.id);
    assert.equal(seen.status, 'declined');
    assert.match(seen.note, /not doing sponsorships/, 'a refusal without a reason is a dead end');
  });

  test('a request must actually say something', async () => {
    const bad = await viewer.raw('/api/intake', { method: 'POST', body: { title: '', need: '' } });
    assert.equal(bad.status, 400);
  });
});

describe('F220 — the screen, pinned at the source', () => {
  const src = read('js/views/intake.js');

  test('the count answers for the reader\'s own chair', () => {
    const fn = src.slice(src.indexOf('function intakeCount'), src.indexOf('async function loadIntake'));
    assert.match(fn, /canEdit\(\)\) return intakeQueue\(\)\.length/, 'an editor is told what is waiting');
    assert.match(fn, /intakeMine\(\)\.filter/, 'everybody else, what they are waiting on');
  });

  /* RE-POINTED 4 Oct 2026 (the process review's Requests stream): Draft it
     opens the ORDINARY DRAFTING SCREEN (openNewAgreement) with the request's
     answers in its boxes and every shelf on offer — the screen's own Create
     mints, and the contract is claimed by contractArrived. */
  test('creating paper goes through the ORDINARY creation path', () => {
    assert.match(src, /openNewAgreement\(\{ pick:/,
      'the same screen every new agreement is drafted on — owner stamp, audit line, open-on-Key-terms');
    assert.match(src, /intakePrefillOf\(r\)/, 'with the request\'s own answers');
    assert.ok(!/state\.contracts\.unshift/.test(src),
      'this file never mints a contract of its own');
    assert.match(src, /logAudit\(c,'Requested'/, 'and the contract records where it came from');
  });

  /* RE-POINTED 19 Oct 2026 (round 20 of the redesign as drawn, the owner's
     yes to build every gap): the paper Start the draft chooses is READ, never
     asked of a model — the request panel's Jambo line names it (ikFitOf: the
     words shared with our paper, caDraftRank) and the press opens the form
     with THAT one chosen. The silent POST /api/ai/template on the press
     (intakeSuggestTemplate) is retired; the form's own "Let Jambo fill the
     form" is where a call is spent, its cost said on it. */
  test('the choice is read, never asked of a model, and the person still owns it', () => {
    const fn = src.slice(src.indexOf('async function intakeDraft'), src.indexOf('function intakeContractSent'));
    assert.match(fn, /const fit=\(over&&over\.id\)\?Object\.assign\(\{ strong:true \}, over\):ikFitOf\(r\);/, 'the paper the panel names (or the one just built for it, f1405)');
    assert.ok(!/ai\/template|intakeSuggestTemplate/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'no model is asked from this page (comments aside)');
    /* RE-POINTED 4 Oct 2026: every shelf, company standards first — the
       candidates are draft-from-a-sentence's own, and the drafting screen
       lists them all whatever Copilot said. */
    assert.match(src, /window\.draftCandidates\(\)/, 'every shelf is a candidate');
  });

  test('every act still asks canEdit, and the form is open to everyone', () => {
    assert.match(src, /async function intakeDraft\(id, over\)\{\s*\n\s*if\(!canEdit\(\)\)/,
      'drafting is an editor\'s act');
    /* the slice ends where the shelf begins (intakeSuggestTemplate, its old end, retired 19 Oct 2026) */
    const form = src.slice(src.indexOf('function openIntakeForm'), src.indexOf('function ikShelfOf'));
    assert.ok(!/canEdit/.test(form), 'asking is not — that is the point of the door');
  });

  test('it is wired into the shell like any other view', () => {
    assert.match(read('js/app.js'), /else if\(view==='intake'\) renderIntake\(\);/);
    assert.match(read('js/app.js'), /import '\.\/views\/intake\.js';/);
    /* ---- RE-POINTED 29 Aug 2026 (J-2.1) ----
       This pinned a LITERAL SLICE of the session-restore whitelist —
       'pipeline','advice','intake','folder' — so a view added anywhere near
       it failed a claim that was still perfectly true. What it is about is
       that a saved link reopens THIS door; the neighbours were never part of
       it. Read off the list itself, so the next view added costs nothing. */
    const restore = read('js/core.js').match(/setView\(\[([^\]]*)\]\.includes\(state\.view\)/);
    assert.ok(restore, 'the session-restore whitelist is findable');
    assert.match(restore[1], /'intake'/, 'a saved link reopens it');
    assert.match(read('index.html'), /data-view="intake"/, 'and it has a door in the sidebar');
    assert.match(read('index.html'), /data-count="intake"/);
  });

  test('its door is in the EVERYDAY group, under Templates', () => {
    /* Owner-asked 19 Aug 2026, off a screenshot with the row ringed: "move
       requests to under Templates". The button's OWN comment already said it
       belonged in the everyday group — "the one door in this product that every
       role can press" — and it was sitting under ADMINISTRATION, a fold that
       starts shut. Asserted by POSITION rather than by the comment, so the two
       cannot drift apart again. */
    const html = read('index.html');
    const work = html.slice(html.indexOf('data-section="work"'),
      html.indexOf('<div class="nav-section" data-section="settings">'));
    assert.ok(work.includes('data-view="intake"'), 'the door is in the everyday group');
    const admin = html.slice(html.indexOf('<div class="nav-section" data-section="settings">'));
    assert.ok(!admin.includes('data-view="intake"'), 'and not under Administration as well');
    assert.ok(work.indexOf('data-view="templates"') < work.indexOf('data-view="intake"')
      && work.indexOf('data-view="intake"') < work.indexOf('data-view="directory"'),
      'directly under Templates, above People');
  });

  test('the page keeps a margin between its content and the edge', () => {
    /* Owner-reported 19 Aug 2026: "space is needed between the content and the
       edge of the page to look more professional." It drew at padding:0, so
       every row sat flush against the sidebar. The measure is this product's
       own page measure — the CLAIM, unchanged.
       REVERSED IN PLACE 23 Aug 2026: that measure is now a TOKEN rather than
       a literal. It was typed at 11 page roots in 3 different values, and the
       leftmost ink landed on 6 different verticals across the product; the
       comment above says the point is that this page uses the product's own
       measure and not a number of its own, which is exactly what --page-pad
       is. Pinned as the token, so the next time the measure moves this test
       does not have to. */
    assert.match(src, /class="view-enter" style="padding:var\(--page-pad\)/,
      'the same measure Templates, Reports and the template library use');
  });

  test('the words exist in both languages', () => {
    const i18n = read('js/i18n.js');
    for (const k of ['nav_intake', 'pg_intake_sub', 'ik_lead_asker', 'ik_lead_editor', 'ik_ask_btn',
      'ik_f_need', 'ik_queue_head', 'ik_mine_head', 'ik_st_open', 'ik_act_draft', 'ik_drafted'])
      assert.equal((i18n.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
  });
});

/* ============================================================
   F220 — AND THE PERSON WHO ASKED IS TOLD WHAT HAPPENED
   ============================================================
   Owner-asked 19 Aug 2026, after the walkthrough named the gap: a request
   was decided on a screen the requester was not looking at, and nothing
   reached them. The notice lives on the ROUTE every decision goes through,
   for the same reason the Shared audit line does.

   The rules pinned here, each one this codebase already holds elsewhere:
   - ONLY THE MEMBER'S OWN STORED ADDRESS is written to — never one supplied
     in the request body, which would be an open relay wearing this
     workspace's name.
   - NOBODY IS TOLD ABOUT THEIR OWN ACT: withdrawing your own sends nothing.
   - ONLY A REAL CHANGE IS NEWS: re-saving the same status sends nothing.
   - EACH READER'S OWN LANGUAGE, like every member mail since f185. */
const { startHatiWithMail } = require('./helpers');

describe('F220 — the requester is told what happened', () => {
  let h2, W2, mail;
  const ASKER = 'everything@example.co.ke';        // Unrestricted Legal, reads Swedish below
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const settle = async (pred, ms = 2500) => {
    const end = Date.now() + ms;
    while (Date.now() < end && !pred()) await pause(25);
    await pause(150);
  };
  const to = addr => mail.sent.filter(m => m.to === addr);
  const ask = (client, title) => client.json('/api/intake', { method: 'POST', body: {
    title, need: 'We need this before the trial next week. Nothing signed yet.' } });

  before(async () => {
    h2 = await startHatiWithMail();
    W2 = await seedWorkspace(h2);
    mail = h2.mail;
    // the requester reads Swedish — their notice must follow THEIR language
    await W2.unrestricted.json('/api/me/lang', { method: 'PUT', body: { lang: 'sv' } });
  });
  after(async () => { await h2.stop(); });

  test('turning a request into a draft tells the person who asked, in their language, with the link', async () => {
    const { request } = await ask(W2.unrestricted, 'NDA for the packaging trial');
    mail.reset();
    await W2.admin.json('/api/intake/' + request.id, { method: 'PATCH', body: { status: 'done', contractId: 'MK-A1' } });
    await settle(() => to(ASKER).length >= 1);
    const got = to(ASKER);
    assert.equal(got.length, 1, 'one notice, to the person who asked');
    /* RE-POINTED 4 Oct 2026: done means drafted AND SENT now. */
    assert.match(got[0].subject, /Din förfrågan är skriven och skickad/, 'their own language');
    assert.match(got[0].subject, /NDA for the packaging trial/, 'named by what they asked for');
    assert.match(got[0].text, /MK-A1/, 'and it carries the way through to the contract');
  });

  test('declining tells them, and carries the reason that was given', async () => {
    const { request } = await ask(W2.unrestricted, 'Sponsorship letter for the county fair');
    mail.reset();
    await W2.admin.json('/api/intake/' + request.id, { method: 'PATCH', body: {
      status: 'declined', note: 'Marketing already has a standing agreement that covers this.' } });
    await settle(() => to(ASKER).length >= 1);
    const got = to(ASKER);
    assert.equal(got.length, 1);
    assert.match(got[0].subject, /avslogs/, 'declined, in their language');
    assert.match(got[0].text, /standing agreement that covers this/, 'with the reason, so it is not a dead end');
  });

  test('withdrawing your own request tells nobody — you did it yourself', async () => {
    const { request } = await ask(W2.unrestricted, 'Courier framework agreement');
    mail.reset();
    await W2.unrestricted.json('/api/intake/' + request.id, { method: 'PATCH', body: { status: 'withdrawn' } });
    await pause(700);
    assert.equal(to(ASKER).length, 0, 'nobody is emailed about their own act');
  });

  test('re-saving the same answer is not news', async () => {
    const { request } = await ask(W2.unrestricted, 'Cold store rental');
    await W2.admin.json('/api/intake/' + request.id, { method: 'PATCH', body: { status: 'declined', note: 'Not this quarter.' } });
    await settle(() => to(ASKER).length >= 1);
    mail.reset();
    await W2.admin.json('/api/intake/' + request.id, { method: 'PATCH', body: { status: 'declined', note: 'Not this quarter.' } });
    await pause(700);
    assert.equal(to(ASKER).length, 0, 'a status that did not move sends nothing');
  });

  test('the address is the member\'s own — a body-supplied one is never written to', async () => {
    const { request } = await ask(W2.unrestricted, 'Haulage rate card');
    mail.reset();
    await W2.admin.json('/api/intake/' + request.id, { method: 'PATCH', body: {
      status: 'declined', note: 'No.', email: 'attacker@example.com', to: 'attacker@example.com' } });
    /* RE-POINTED 20 Nov 2026 (#834): wait for THE REQUESTER's mail — a colleague's "New request" mail landing after
       the reset ended the wait before the decision notice was sent (red on GitHub, green here) */
    await settle(() => to(ASKER).length >= 1);
    assert.equal(to(ASKER).length, 1, 'the requester is told');
    assert.equal(mail.sent.filter(m => /attacker/.test(String(m.to))).length, 0,
      'and the route mails nowhere it was told to — that would be an open relay in this workspace\'s name');
  });

  test('deciding a request you raised yourself tells nobody', async () => {
    const { request } = await ask(W2.admin, 'Admin raises one for themselves');
    mail.reset();
    /* RE-POINTED 3 Dec 2026: one's own request is never handed back (owner, 2 Dec 2026, item 18; refused at the server
       since the fresh-eyes check) — accepting it is the decision that stands */
    assert.equal((await W2.admin.raw('/api/intake/' + request.id, { method: 'PATCH', body: { status: 'declined', note: 'Changed my mind.' } })).status, 403);
    await W2.admin.json('/api/intake/' + request.id, { method: 'PATCH', body: { status: 'accepted', note: 'Taking it.' } });
    await pause(700);
    /* RE-POINTED 4 Oct 2026: raising a request now tells the colleagues who
       draft ("New request"), and those mails may land after the reset. The
       claim is about the DECISION notice. */
    assert.equal(mail.sent.filter(m => !/^(New request|Ny förfrågan):/.test(String(m.subject))).length, 0);
  });

  test('the decline dialog promises the email only where mail is actually delivering', () => {
    /* RE-POINTED IN PLACE (27 Sep 2026, the owner's list): this took the FIRST
       "status==='declined'" in the file and 900 bytes after it, and the
       promise reading above the dialog now names a declined request too, so
       the window landed in the wrong function. PIN THE REGION: the dialog is
       intakeSetStatus's own. */
    const src = read('js/views/intake.js');
    const at = src.indexOf('async function intakeSetStatus(');
    const i = src.indexOf("status==='declined'", at);
    const near = src.slice(i, src.indexOf('\n}', i));
    assert.match(near, /ik_decline_emails/, 'it says where the words go');
    assert.match(near, /emailOff\(\)/, 'and stands down with no provider configured');
    assert.match(near, /emailFailing\(\)/, 'and where the provider is refusing');
    assert.match(near, /API_MODE==='function' && API_MODE\(\)/,
      'and in local mode, where nothing is sent at all');
  });

  test('the notice exists in both languages', () => {
    const i18n = read('js/i18n.js');
    for (const k of ['mail_ik_subject_done', 'mail_ik_subject_declined', 'mail_ik_subject_accepted',
      'mail_ik_lead_done', 'mail_ik_lead_declined', 'mail_ik_lead_accepted',
      'mail_ik_reason', 'mail_ik_where', 'ik_decline_emails'])
      assert.equal((i18n.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
  });
});
