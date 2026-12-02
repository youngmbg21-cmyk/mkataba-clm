/* f49 — the link IS the negotiation, until it is the signature
   ============================================================
   Reported with two screenshots.

   The first: the counterparty's link opened on a card containing a preview of
   the negotiation squeezed into a third of the width, behind a button marked
   "Open the negotiation room". They had been sent a lobby, not a document. It
   should look and feel exactly like the negotiation page the owner reads —
   same panes, same spacing, same navigation — apart from the things that are
   ours and not theirs.

   The second: when everything is agreed, or nothing was ever proposed, three
   panes of a resolved change index is a diff of nothing. Then the link should
   be the clean document and the signing panel.

   So the contract decides which screen the link is, not a button:

     changes outstanding  → the negotiation room, opened as the page
     nothing outstanding  → ready to sign, with the history still reachable

   REVISED, and three tests below are rewritten rather than worked around.
   "Nothing outstanding → ready to sign" was an INFERENCE, and it made a
   decision that is not arithmetic's to make: resolve the last change — even by
   refusing it — and the room the counterparty had been negotiating in silently
   became a request for their signature, with nobody having said the deal was
   done. Worse, the same reading turned a first-draft contract sent out clean
   into a signing request, so a counterparty invited to negotiate one had
   nowhere to propose anything.

   The rule now:

     the link carries its PURPOSE, set by the sender
     purpose 'negotiate' → the room, every time, however much is outstanding
     purpose 'sign'      → the clean document and the respond panel
     readiness is SIGNALLED by a person, never inferred from a count
     the owner answers that signal by issuing a NEW link, which supersedes
       the old one through the mechanism already in place

   A link created before purposes existed still opens on exactly the screen it
   opened on yesterday — the old reading is the fallback, and the tests for it
   are kept below under that name.

   WHAT THEY DELIBERATELY DO NOT GET, and why each one:
     Ask Copilot    — reads our whole portfolio and our playbook
     Save Draft     — our draft state, meaningless outside the workspace
     Share Link     — a counterparty who can re-share has published our contract
     Insert clause  — our clause library IS our negotiating position
     the workspace breadcrumb, template code and folder — our filing structure
     "Email: Not Configured" — our server's setup
     "Last seen"    — us watching THEM; none of their business
   Everything needed to read, judge, propose and answer stays. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { buildWorld } = require('./world');
const { buildPortal, sharePayloadFor } = require('./portalworld');
const F = require('./clausefixtures.js');

const own = xs => Array.from(xs);

function contract(over = {}){
  return { id: 'MK-191', name: 'Warehousing and Logistics Services Agreement',
    counterparty: 'Nordfrakt Logistik AB', template: 'WH', status: 'Under Review',
    folder: 'dist', fields: {}, metadata: {}, audit: [], rounds: [], versions: [],
    signatures: [], comments: [], redlineText: F.protoRich(), format: 'rich', ...over };
}
/* The owner's contract with asks on the table, built through the real model. */
async function negotiated(nums = ['4', '6']){
  const { win } = buildWorld({ negotiationView: true });
  const c = contract();
  win.negoInit(c);
  const filed = [];
  for (const n of nums){
    const cl = win.negoClauseList(c).find(x => x.num === n);
    filed.push(await win.negoEditClause(c, cl.clauseId, `<p>${F.PROTO_ASKS[n].text}</p>`,
      { side: 'owner', author: 'Wanjiru Kamau', summary: F.PROTO_ASKS[n].summary }));
  }
  return { win, c, filed };
}
/* Their page, built from a payload the product really produced. */
function theirPage(c, o = {}){
  const p = buildPortal();
  const payload = sharePayloadFor(p, c, o.who || {}, o.purpose ? { purpose: o.purpose } : undefined);
  p.open(payload, o.opts || {});
  return { p, win: p.win, payload,
    $: sel => p.win.document.querySelector(sel),
    $$: sel => Array.from(p.win.document.querySelectorAll(sel)),
    text: () => p.win.document.body.textContent.replace(/\s+/g, ' ') };
}

describe('while there is something to negotiate, the link is the room', () => {
  test('the phase is read from the changes, not from a button', async () => {
    const { win, c } = await negotiated();
    const v = theirPage(c);
    const phase = v.win.portalNegoPhase(v.payload);
    assert.equal(phase.phase, 'negotiate');
    assert.equal(phase.pending, 2);
  });

  test('the workbench opens as the page, without anyone pressing anything', async () => {
    const { c } = await negotiated();
    const v = theirPage(c);
    assert.equal(v.$('#nego-room'), null, 'the room is retired');
    assert.ok(v.$('#pt-nego .rl-embed'), 'the workbench embed is what they land on');
    assert.ok(v.$('#pt-nego [id="rl-doc"]'), 'the document, with the marks on it');
    assert.ok(v.$('#pt-nego [id="rl-changes-col"]'), 'the tracked changes beside it');
    /* The Discussion column is gone from both seats (10 Aug 2026); the
       conversation reads on the change's own card. */
    assert.ok(v.$('#pt-nego .rl-cnotes'), 'and the conversation, on the change it is about');
  });

  test('it is the same component the owner reads', async () => {
    const { c } = await negotiated();
    const v = theirPage(c);
    const css = v.win.document.getElementById('redline-layout-css').textContent;
    /* The number moved 22 Aug 2026 — a ratio became the width the cards are
       drawn to; see f84, where the reasoning is written. The CLAIM here is
       unchanged and is the one that matters on this seat: their page is drawn
       from the owner's own stylesheet, so whatever that split is, it is the
       same one on both sides of the glass. */
    assert.match(css, /\.redline-page \.rl-grid\{[^}]*grid-template-columns:minmax\(0,1fr\) 460px/,
      'the same two-pane design the owner\'s page is measured against (f84)');
    assert.ok(v.$('#pt-nego .rl-embed').classList.contains('redline-page'),
      'drawn with the same stylesheet, not a lesser copy');
  });

  test('every fingerprint and its wording is on their screen', async () => {
    const { c, filed } = await negotiated();
    const v = theirPage(c);
    for (const ch of filed)
      assert.ok(v.$(`#pt-nego [data-nego-card="${ch.id}"]`), `${ch.id} must be on their page`);
    const doc = v.$('#pt-nego [id="rl-doc"]');
    assert.match(doc.textContent, /forty-five \(45\)/, 'the proposed wording, marked');
    assert.match(doc.textContent, /thirty \(30\)/,
      'and the wording it would replace, struck through beside it — one document, both readings');
  });

  test('they can decide our asks, and discuss them', async () => {
    const { c, filed } = await negotiated();
    const v = theirPage(c);
    assert.ok(v.$(`#pt-nego [data-nego-accept="${filed[0].id}"]`), 'Accept is theirs to press');
    assert.ok(v.$(`#pt-nego [data-nego-reject="${filed[0].id}"]`));
    assert.ok(v.$(`#pt-nego [id="nego-ti-${filed[0].id}"]`),
      'and the discussion column offers the change its composer');
  });

  test('and propose their own — the way into writing is on their side too', async () => {
    /* RE-POINTED 16 Aug 2026: this read the clause's Direct Edit, which
       retired with the tool row (no edits on the paper — all writing through
       the clause panel). The door that must exist on their seat is the Edit
       pill and the panel's ＋ — the same panes serve both sides, which is the
       claim this test has always carried. */
    const { c } = await negotiated();
    const v = theirPage(c);
    /* RE-POINTED 28 Sep 2026 (Young picked Mirror): at this width their pencil
       opens the clause EDITOR, as ours does — data-rl-cp-editor — and the
       panel's door is the narrow window's. Either is the way into writing. */
    /* RE-POINTED AGAIN 28 Sep 2026 (Young: "the landing page should come with
       a button at the top that says edit but you can not edit on the landing
       page until you click edit"): no pencil on their paper; Edit is the door. */
    assert.ok(v.$('#pt-edit') && !v.$$('#pt-nego [id="rl-doc"] [data-rl-cp-open], #pt-nego [id="rl-doc"] [data-rl-cp-editor]').length,
      'proposing wording is the whole point of sending them the link');
    assert.ok(v.$$('#pt-nego [data-rl-cp-edit]').length,
      'and the panel behind the pill offers the draft');
    assert.equal(v.$$('#pt-nego [data-nego-del]').length, 0,
      'proposing a deletion is gone from their seat too — the same panes serve both');
  });

  /* REWRITTEN, and it reverses what this file asserted a round ago: "leaving
     the room lands on their page and does not snap shut again".

     That was true while the room was a mode entered from a portal page. It
     stopped being true the moment the room became the LANDING — there is no
     page underneath, no workspace, no Doc to go back to. "← Doc" left them
     staring at an empty shell, and Esc did the same thing by accident. The room
     is not a mode they entered; it is the page they were sent. */
  test('the workbench is page content — no exit needed, nothing to fall out of', async () => {
    const { c } = await negotiated();
    const v = theirPage(c, { purpose: 'negotiate' });
    assert.ok(v.$('#pt-nego .rl-embed'), 'the workbench is in the page, not over it');
    assert.equal(v.$('#nego-exit'), null, 'no breadcrumb to a workspace they do not have');
    assert.equal(v.$('.nego-crumbs'), null, 'no crumbs at all — their page has its own header');
  });

  test('Escape does not disturb the page', async () => {
    const { c } = await negotiated();
    const v = theirPage(c, { purpose: 'negotiate' });
    const ev = new v.win.Event('keydown');
    ev.key = 'Escape';
    v.win.document.dispatchEvent(ev);
    assert.ok(v.$('#pt-nego .rl-embed'), 'still there — there is no overlay to dismiss');
  });

  test('the OWNER keeps both, because the owner has a workspace behind the room', async () => {
    const { win, c } = await negotiated();
    win.openNegotiationRoom(c, { side: 'owner', by: 'Wanjiru Kamau', persist: false });
    assert.ok(win.document.getElementById('nego-exit'), 'the breadcrumb out');
    win.closeNegotiationRoom();
    assert.equal(win.document.getElementById('nego-room'), null);
  });
});

describe('what is ours stays ours', () => {
  test('none of the owner-only controls reach their screen', async () => {
    const { c } = await negotiated();
    const v = theirPage(c);
    for (const [id, why] of [
      ['nego-copilot', 'Copilot reads our whole portfolio and our playbook'],
      ['nego-save-draft', 'our draft state means nothing to them'],
      ['nego-share-link', 'a counterparty who can re-share has published our contract'],
      ['nego-insert-lib', 'our clause library is our negotiating position'],
    ]) assert.equal(v.$('#nego-room #' + id), null, `${id} must not be on their page — ${why}`);
  });

  /* NEARLY REMOVED, KEPT, AND THEN REMOVED ANYWAY — worth the three lines,
     because the two arguments are about different things and both are right.

     The argument for KEEPING was about their time: "I agree to all of it" is a
     real answer, and withholding the button withholds nothing but the six
     presses it takes to say the same thing. That held while the question was
     whether their seat may answer in bulk at all.

     The argument for REMOVING (10 Aug 2026, with the head restyled as a rule)
     is about what the press MEANS: it disposes of every ask we filed, from a
     header, with no clause in front of the reader while they press it. Their
     time is worth less than their attention on wording they are agreeing to.
     Nothing became unreachable — the per-card verbs are unchanged and the
     count in the head says how many are left. */
  test('and not the bulk verbs either — a decision is a press per clause', async () => {
    const { c } = await negotiated();
    const v = theirPage(c);
    assert.equal(v.$('#pt-nego [id="nego-bulk-acc"]'), null, 'no bulk Accept');
    assert.equal(v.$('#pt-nego [id="nego-bulk-rej"]'), null, 'no bulk Reject');
    assert.ok(v.$('#pt-nego [data-nego-accept]'),
      'but their per-card Accept is untouched — the answer is still theirs to give');
  });

  /* ---- A CONTROL THAT SETS ITS STATE AND REPAINTS NOTHING IS A DEAD CONTROL ----
     Reported by Young, 10 Aug 2026: on the counterparty's LINK the All / Mine /
     Theirs tabs did nothing. They were drawn, they were pressable, and the
     filter really was being set — what never happened was the repaint, so the
     column kept every card and the press looked ignored.

     THE CAUSE IS WORTH THE TEST. The tabs are wired by a DELEGATED listener on
     the document (they get painted into the mount after the page has wired
     itself, so an element-bound listener would be dropped by the first
     repaint). A document-level listener has no mount in scope, so it worked out
     which surface to repaint — and it only knew the owner's two: #view-redline,
     else the contract tab. Their page is neither.

     SO THE ASSERTION IS ABOUT THE COLUMN, NOT THE BUTTON. Checking that the
     tab gained its `on` class, or that rlCardFilter() returned 'mine', would
     have PASSED throughout the fault — both were already true. Only the number
     of cards on screen tells the truth, which is why it is what is counted. */
  test('the whose-asks tabs really narrow their column, not just their own state', async () => {
    const { win, c } = await negotiated();
    /* One ask from each side, so 'mine' and 'theirs' are different answers on
       their seat — a filter cannot be shown to work on a column where every
       setting gives the same column back. */
    const cl = win.negoClauseList(c).find(x => x.num === '5');
    await win.negoEditClause(c, cl.clauseId, '<p>Prices may be revised each quarter.</p>',
      { side: 'counterparty', author: 'Erik Lindqvist' });
    const v = theirPage(c);
    const cards = () => v.$$('#pt-nego [data-nego-card]').length;
    /* ---- REVERSED IN PLACE 26 Aug 2026 (owner-asked: "delete the whose ask
       feature") ---- The control is retired on BOTH seats, which is the right
       answer for a page whose column has always been drawn by the same builder
       as ours: a filter kept on one seat and not the other is exactly the
       drift this file exists to catch. What the question it asked is answered
       by instead — whose ask is this — is the coloured front edge of every
       row, and their seat gets it by construction. */
    assert.equal(v.$('#pt-nego #rl-cardfilter'), null,
      'the retired control is gone from their page too');
    assert.equal(cards(), 3, 'and all three asks are on the table, none hidden');
    /* AND THE MACHINERY BEHIND IT CANNOT NARROW EITHER, asked of the predicate
       both the column and its count go through — on THIS seat, which is the
       half this file is for. */
    const ours = v.win.negoChanges(c).find(x => x.authorSide === 'owner');
    const theirs = v.win.negoChanges(c).find(x => x.authorSide === 'counterparty');
    for (const cut of ['mine', 'theirs']){
      v.win.rlSetCardFilter(cut);
      assert.ok(v.win.rlCardFilterPass(ours, 'counterparty'), 'ours still passes on ' + cut);
      assert.ok(v.win.rlCardFilterPass(theirs, 'counterparty'), 'theirs still passes on ' + cut);
    }
    v.win.rlSetCardFilter('all');
  });

  test('our filing structure is nowhere on their page', async () => {
    const { c } = await negotiated();
    const v = theirPage(c);
    const page = v.win.document.body.textContent.replace(/\s+/g, ' ');
    assert.ok(!/Contract Workspace/.test(page), 'they are not in our workspace');
    assert.match(page, /Warehousing and Logistics Services Agreement/,
      'what they see is the contract they were sent');
  });

  test('the negotiation facts reach them without our ops config or our watching of them', async () => {
    const { c } = await negotiated();
    const v = theirPage(c);
    const page = v.win.document.body.textContent.replace(/\s+/g, ' ');
    assert.ok(!/Email:/.test(page), 'our mail configuration is ours');
    assert.ok(!/Last seen/.test(page), 'a reader should not be shown a log of their own visits');
    /* the shared sheet's facts row (4 Oct 2026) */
    /* RE-POINTED 22 Nov 2026 (P-44 review, as drawn): no figures row — the round heads the side panel, the counts ride
       the Still open · Settled chips */
    const side = v.$('#pol-side').textContent.replace(/\s+/g, ' ');
    assert.match(side, /Round\s*1/, 'the negotiation facts stay on both sides');
    v.win.portalSetTab('where');   /* their link now lands on the contract (owner, 1 Dec 2026): Where we are is one press away */
    assert.match(v.$('#pt-where-pane .pol-w-chips').textContent.replace(/\s+/g, ' '), /Still open\s*\d+\s*Settled\s*\d+/);
  });

  test('the owner still has every one of those', async () => {
    const { win, c } = await negotiated();
    win.openNegotiationRoom(c, { side: 'owner', by: 'Wanjiru Kamau', persist: false });
    const d = win.document;
    for (const id of ['nego-copilot', 'nego-save-draft', 'nego-insert-lib'])
      assert.ok(d.getElementById(id), `${id} must still be on the owner's bar`);
    /* Share Link left the bar in f70 — for both sides, and for a different
       reason than the one this suite is about: it was a second way to do
       what "Send to <them>" already does. Distribution is still ours. */
    assert.equal(d.getElementById('nego-share-link'), null);
    assert.match(d.getElementById('nego-status').textContent, /Email:/);
    assert.match(d.querySelector('.nego-crumbs').textContent, /Contract Workspace/);
  });
});

describe('a SIGNING link is the signature — and it is a different link', () => {
  test('a signing link opens on the document and the respond panel', () => {
    const v = theirPage(contract(), { purpose: 'sign' });
    assert.equal(v.win.portalNegoPhase(v.payload).phase, 'sign');
    assert.equal(v.$('#nego-room'), null, 'no negotiation room — this link is not a negotiation');
    assert.ok(v.$('#pt-doc'), 'the clean document');
    assert.ok(v.$('#pt-sign') || v.$('#pt-name'), 'and the respond/sign panel');
  });

  /* REWRITTEN. This used to read "every change resolved also opens on the
     signing view" — the inference. Resolving the last change is not the same
     act as saying the deal is done, and a link that changed character
     underneath its reader told them it was, on their behalf. */
  test('every change resolved does NOT turn the negotiation link into a signature request', async () => {
    const { win, c, filed } = await negotiated();
    for (const ch of filed)
      win.negoResolve(c, ch.id, 'accepted', { side: 'counterparty', by: 'Erik Lindqvist' });
    const v = theirPage(c, { purpose: 'negotiate' });
    assert.equal(v.win.portalNegoPhase(v.payload).phase, 'negotiate',
      'a negotiation link is the workbench, resolved or not');
    assert.ok(v.$('#pt-nego .rl-embed'), 'and the workbench is still what they land on');
    assert.equal(v.$('#pt-agreed'), null, 'nothing tells them to sign — nobody has said so');
  });

  /* REWRITTEN for the same reason: a contract with nothing on the table is not
     evidence that anyone wants a signature. It is the ordinary shape of a first
     draft sent out for negotiation, and the reader needs somewhere to propose. */
  test('a negotiation link with nothing on the table is still the workbench', () => {
    const v = theirPage(contract(), { purpose: 'negotiate' });
    assert.equal(v.win.portalNegoPhase(v.payload).phase, 'negotiate');
    assert.ok(v.$('#pt-nego .rl-embed'), 'they were invited to negotiate; give them the workbench');
    /* The Edit pill, since 16 Aug 2026 — the clause tool row is retired and
       the panel is where writing happens. */
    assert.ok(v.$('#pt-edit'),
      'with the way into writing, so there is something to do here (the Edit button since 28 Sep 2026)');
  });

  test('a signing link accounts for what was settled rather than asking them to sign on trust', async () => {
    const { win, c, filed } = await negotiated(['4', '5', '6']);
    win.negoResolve(c, filed[0].id, 'accepted', { side: 'counterparty', by: 'Erik' });
    win.negoResolve(c, filed[1].id, 'accepted', { side: 'counterparty', by: 'Erik' });
    win.negoResolve(c, filed[2].id, 'rejected', { side: 'counterparty', by: 'Erik' });
    const v = theirPage(c, { purpose: 'sign' });
    /* RE-POINTED 28 Sep 2026 (Signing copy): the green band is retired and
       its sentence, word for word, is the first stage of the list beside the
       signing copy. */
    const t = v.$('.ps-stages .ps-stage').textContent.replace(/\s+/g, ' ');
    assert.match(t, /All 3 changes .* resolved/);
    assert.match(t, /2 adopted into the wording/);
    assert.match(t, /1 not taken/);
  });

  test('a contract nobody proposed anything on says exactly that', () => {
    const v = theirPage(contract(), { purpose: 'sign' });
    const box = v.$('.ps-stages .ps-stage');   // the retired band's sentence, as stage 1 (28 Sep 2026)
    assert.ok(box);
    assert.match(box.textContent, /No changes were proposed/);
    assert.equal(v.$('#pt-nego-open'), null, 'and offers no history, because there is none');
  });

  test('the history stays reachable when there IS one', async () => {
    const { win, c, filed } = await negotiated();
    for (const ch of filed)
      win.negoResolve(c, ch.id, 'accepted', { side: 'counterparty', by: 'Erik' });
    const v = theirPage(c, { purpose: 'sign' });
    assert.ok(v.$('#pt-nego-open'), 'signing must not be a corridor with no way to look back');
    assert.match(v.$('#pt-nego-open').textContent, /Review what changed/);
  });

  /* WHAT THAT DOOR OPENS (owner-asked, 12 Aug 2026). It used to reveal a
     read-only mount of the negotiation workbench, hidden in the page under the
     wording being signed. It opens the Negotiation history instead — the record
     of what happened, which is what "review what changed" actually means on a
     screen whose job is to be read and signed. The claim that this page is
     never a corridor with no way to look back is unchanged; what it opens onto
     is a dialog over the page rather than a second working surface in it. */
  test('the review reached from a signing link opens the history', async () => {
    const { win, c, filed } = await negotiated();
    for (const ch of filed)
      win.negoResolve(c, ch.id, 'accepted', { side: 'counterparty', by: 'Erik' });
    const v = theirPage(c, { purpose: 'sign' });
    v.$('#pt-nego-open').dispatchEvent(new v.win.Event('click', { bubbles: true }));
    assert.ok(v.$('#history-timeline'),
      '"Review what changed" opens the Negotiation history dialog');
    assert.equal(v.$('#nego-room'), null, 'no room opens — the surface is one and the same');
    assert.equal(v.$('#pt-nego'), null,
      'and no read-only workbench is mounted on the signing screen at all');
  });

  /* Both doors, one function. "Negotiation history" in the reading bar and
     "Review what changed" in the green banner are worded from where they stand
     and go to the same screen — never two paths onto one act. */
  test('both reading doors open the same one screen', async () => {
    const { win, c, filed } = await negotiated();
    for (const ch of filed)
      win.negoResolve(c, ch.id, 'accepted', { side: 'counterparty', by: 'Erik' });
    const v = theirPage(c, { purpose: 'sign' });
    v.$('#pt-hist').dispatchEvent(new v.win.Event('click', { bubbles: true }));
    const viaBar = !!v.$('#history-timeline');
    v.win.document.querySelectorAll('#modal-root').forEach(m => { m.innerHTML = ''; });
    v.$('#pt-nego-open').dispatchEvent(new v.win.Event('click', { bubbles: true }));
    assert.ok(viaBar && v.$('#history-timeline'),
      'one screen, reached from either door');
  });


  test('the signing verbs are on the page — one act, the rest behind a door', async () => {
    /* There were five, rendered as equals: Approve & sign, Accept the wording
       (without signing), Propose edits (redline), Request changes, Decline.
       Three of them are the same sentence in a first-time reader's head, and
       every one was named after what the system does rather than what the
       person does. The link already knows it is for signing, so that is the
       button; the other four keep their ids and their behaviour behind one
       line of plain English, each relabelled as an act. */
    const v = theirPage(contract(), { purpose: 'sign' });
    const t = v.text();
    assert.ok(t.includes('Sign this contract'), 'the one act the link is for');
    assert.ok(t.includes('Not ready to sign?'), 'and a way to the alternatives');
    const others = v.$('#pt-other');
    assert.ok(others, 'the alternatives are on the page');
    assert.ok(others.className.includes('hidden'), 'but not competing with the signature');
    for (const id of ['pt-accept', 'pt-changes', 'pt-decline'])
      assert.ok(v.$('#' + id), `${id} must still exist and still work`);
    for (const label of ['Tell them what you want changed', 'Decline this contract'])
      assert.ok(others.textContent.includes(label), `"${label}" names the act, not the mechanism`);
    /* ---- AND NOT "CHANGE THE WORDING YOURSELF" ----
       This list used to carry it, and this test used to require it. It stopped
       being true when W6 removed #portal-redline from a link ISSUED for
       signature (f113 pins that a signing link carries no redline surface), and
       nothing removed the button that opens it — so it threw on a null element
       and did nothing at all, on the one control a reader presses when they
       want changes. Reported by Young, 09 Aug 2026.

       A verb that cannot work must not be drawn, and the route that IS open has
       to say what happens next — which is the owner's own process: they tell us,
       we send a negotiation link, they redline on that. */
    assert.equal(v.$('#pt-redline'), null,
      'a button whose panel this link deliberately does not build must not be drawn');
    assert.ok(!others.textContent.includes('Change the wording yourself'));
    assert.match(others.textContent, /cannot be edited on it/,
      'and the reader is told why, and what to do instead');
  });

  /* The redline route is not gone from the product — it is gone from the link
     that closed the negotiation. A link nobody issued for signature keeps it. */
  test('a link that was NOT issued for signature keeps the redline route', async () => {
    const v = theirPage(contract());
    assert.ok(v.$('#pt-redline'), 'the verb');
    assert.ok(v.$('#portal-redline'), 'and the editor it opens');
  });

  /* The fallback, kept because links created before purposes existed are still
     in people's inboxes. They open on exactly the screen they opened on
     yesterday, inferred from the change set — and that is the ONLY place the
     inference survives. */
  test('a link with no purpose at all still opens the way it used to', async () => {
    const clean = theirPage(contract());
    assert.equal(clean.win.portalNegoPhase(clean.payload).phase, 'sign',
      'no changes, no purpose — the old reading said sign, and still does');
    const { c } = await negotiated();
    const live = theirPage(c);
    assert.equal(live.win.portalNegoPhase(live.payload).phase, 'negotiate',
      'changes outstanding, no purpose — the room, as before');
  });
});


describe('a spent link is history, and history is not signable', () => {
  test('a superseded copy opens on neither the room nor a sign prompt', async () => {
    const { c } = await negotiated();
    const p = buildPortal();
    const payload = sharePayloadFor(p, c);
    p.open(payload, { superseded: true });
    assert.equal(p.win.portalNegoPhase(payload).phase, 'read',
      'an outdated copy is for reading — it can neither negotiate nor sign');
    assert.equal(p.win.document.getElementById('nego-room'), null);
  });
});
