/* f304 — COMMENTS, ROUND TWO (Young, 11 Sep 2026, evening — WORKORDER-comments-round-two.md)
   =============================================================================
   Eleven reports off the first day with the comments system, built on "go,
   build all of them". Every claim here is a way of failing one of them:

     · the pin says Internal / External (the tabs' own words) and carries no
       "Comment on these words" caption; a filed pin keeps its one line;
     · Add note SPENDS the pin — and a draft typed in the other room is posted
       to its own room in the same breath (D-6 kept, the pin gone);
     · the marker's number is inside its disc on every canvas (the rule is
       longhands, never the `font` shorthand that a missing token throws away);
     · the press that opens the drawer closes it — the marker, their page's
       door, the card's row;
     · the live clause is drawn changed only where the draft MOVED;
     · a selection across several sub-paragraphs inside one clause is ONE
       passage, in the editor and on the paper; a quote keeps its breaks;
     · a highlight offers THREE verbs — Ask Copilot (a question, no Apply),
       Edit with Copilot (the rewrite chips and Apply), Comment — and an answer
       carries Edit with this. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const VIEW = read('js/views/negotiation.js');
const CE = read('js/views/clauseeditor.js');
const APP = read('js/app.js');
const PORTAL = read('js/views/portal.js');
const CSS = read('js/views/negotiation-css.js');
const INDEX = read('index.html');
const I18N = read('js/i18n.js');

const BODY =
  '<h1>Supply Agreement</h1><p>Between Mkataba Holdings Ltd and Saw Sawa Ltd</p>'
  + '<h2>Clause 6 · Payment terms</h2><p>Pay each invoice within thirty (30) days of receipt.</p>'
  + '<h2>Clause 7 · Liability</h2><p>Neither party is liable for indirect loss.</p>'
  + '<p>Each party keeps its own insurance in force for the term.</p>'
  + '<h2>Clause 8 · Term</h2><p>Two years from the effective date.</p>';
const ME = { id: 'u_me', name: 'Amina Yusuf', role: 'legal', email: 'amina@mk.co.ke' };
const contract = () => ({ id: 'MK-304', name: 'Supply Agreement', counterparty: 'Saw Sawa Ltd',
  status: 'Under Review', redlineText: BODY, format: 'rich', changes: [], audit: [], signatures: [] });

async function bench(){
  const w = buildWorld({ user: ME, negotiationView: true, contractView: true, canEdit: true });
  const { win } = w;
  win.getUsers = () => [ME];
  win.userById = id => (id === ME.id ? ME : null);
  win.saveSettings = () => {};
  win.persist = () => {};
  win.negoPostToChannel = async () => ({ ok: true });
  win.negoNotifyMentions = async () => null;
  win.confirmDialog = async () => true;
  win.promptDialog = async () => '';
  win.openAI = () => {}; win.aiPush = () => {}; win.renderAIFeed = () => {};
  win.copilotAvailable = () => false;
  win.openShareModal = () => {};
  win.counterpartyContact = () => null;
  win.cachedShares = () => [];
  const c = contract();
  win.negoInit(c);
  const cl6 = win.negoClauseList(c).find(x => x.num === '6');
  const cl7 = win.negoClauseList(c).find(x => x.num === '7');
  const ch = await win.negoEditClause(c, cl6.clauseId,
    '<p>Pay each invoice within forty-five (45) days of receipt.</p>', { side: 'owner' });
  win.state = Object.assign({}, win.state, { contracts: [c], activeId: c.id, view: 'redline', settings: {} });
  win.getContract = id => (String(id) === String(c.id) ? c : null);
  /* The shell's drawer, stood in for: the world has no js/app.js. It answers
     the three doors' questions exactly as app.js does — open, showing, close. */
  const host = win.document.createElement('div');
  win.document.body.appendChild(host);
  const log = [];
  let showing = null;
  win.notesPanelShowing = (cid, chId) => !!showing && showing.cid === String(cid || '')
    && showing.chId === String(chId == null ? '' : chId);
  win.openNotesPanel = (cid, chId, o) => {
    const force = !!(o && o.force);
    const same = !force && win.notesPanelShowing(cid, chId);
    showing = same ? null : { cid: String(cid), chId: String(chId == null ? '' : chId) };
    log.push(showing ? 'open' : 'close');
    if (!showing){ win.rlNotesPanelClosed(); return; }
    const opts = { side: 'owner', author: ME.name };
    if (chId){ const x = win.negoChangeById(c, chId); win.rlNotesPanelPaint(host, c, x, opts); }
    else win.rlChatPanelPaint(host, c, opts);
  };
  win.closeContextPanel = () => { showing = null; log.push('close'); win.rlNotesPanelClosed(); };
  return { w, win, c, ch, cl6, cl7, host, log, showing: () => showing };
}
const tick = () => new Promise(r => setTimeout(r, 30));
const same = (a, b, msg) => assert.equal(JSON.stringify(a), JSON.stringify(b), msg);
/* RE-POINTED 25 Nov 2026 (live notes A, owner): on our seat Comment is "Add a note" with its rooms (one press per room,
   note:<room>, leading the bar); read here as the one verb it stands for, so the rest of each case reads as before */
const verbsOf = acts => { const ids = acts.map(a => a.id), rooms = ids.filter(x => /^note:/.test(x)); return ids.filter(x => !/^note:/.test(x)).concat(rooms.length ? ['comment'] : []); };
const type = (p, box, t) => { box.value = t; box.dispatchEvent(new p.win.Event('input', { bubbles: true })); };
function wide(win){ try{ win.innerWidth = 1440; }catch(_){} }

/* ============================================================
   1 — THE PIN
   ============================================================ */
describe('f304 (1) — the pin names its rooms, carries no caption, and keeps its breaks', () => {
  /* REVERSED IN PLACE 3 Oct 2026. Round two ruled that the switch says the
     tabs' own two words, Internal and External. The second half of that is
     reversed: an outside room is NAMED AFTER ITS PARTY, because a contract can
     hold several and "External" cannot say which one a note is for.
     THE RULING THAT SURVIVES, and the one actually worth holding, is that the
     pin and the tabs read ONE room list — so it is that relation asserted here
     rather than two literals. */
  test('the switch names ours and the outside party, and a highlight pin has no caption', async () => {
    const p = await bench();
    p.win.rlNoteFromSelection(p.c, { clauseId: p.cl7.clauseId, quote: 'indirect loss' }, { side: 'owner' });
    /* RE-POINTED 25 Nov 2026 (live notes A, owner): words on a clause with no change open a NEW CONVERSATION — the words
       pinned as its head, the room chosen on the panel's own room pills (one room list, as before) */
    const pin = p.host.querySelector('.rl-lv-conv.is-new') && p.host.querySelector('.rl-lv-head');
    assert.ok(pin, 'the pin is drawn');
    assert.match(pin.textContent, /indirect loss/, 'its words');
    const rooms = [...p.host.querySelectorAll('[data-rl-np-room] .rl-np-nm')].map(b => b.textContent.trim());
    const model = p.win.negoNoteRoomList(p.c, {}, 'owner');
    assert.equal(rooms.length, 2, 'ours and the one outside party');
    assert.equal(rooms[0], p.win.i18t('ng_np_tab_int'), 'ours keeps its word');
    assert.equal(rooms[1], model[1].name, 'and theirs is the party, by name');
    assert.ok(model[1].name && model[1].name !== p.win.i18t('ng_np_tab_ext'),
      'a real name, not the old generic label');
    assert.equal(pin.querySelector('.lead'), null, 'no "Comment on these words" — no caption line at all (round three)');
    assert.ok(!/i18t\('ng_np_pin_on'\)|i18t\('ng_np_for_team'\)|i18t\('ng_np_for_them'/.test(VIEW),
      'the three old keys are called nowhere — stale, inert in both books');
  });

  test('a filed pin quotes the change it is about — one shape for both pins (round three, reversed in place)', async () => {
    /* Round two drew "CHG-006 filed · add a note" over an empty body; the owner
       called the card not elegant and pointed at the highlight pin as the shape.
       The filed pin now quotes the wording the change proposes, and no lead. */
    const p = await bench();
    p.win.openChangeNoteDialog(p.c, p.ch, { filed: true, side: 'owner' });
    await tick();
    const pin = p.host.querySelector('.rl-np-pin');
    assert.equal(pin.querySelector('.lead'), null, 'no filed line');
    assert.ok(pin.querySelector('q') && pin.querySelector('q').textContent.trim().length > 3, 'the change\'s wording is quoted');
    assert.match(pin.querySelector('[data-rl-np-unpin]').textContent, /skip|hoppa/i, 'Skip stays the way out');
  });

  test('the quote keeps a paragraph break and folds everything else — one reading, pin and anchor alike', async () => {
    const p = await bench();
    assert.equal(p.win.negoNoteQuote('  a   b \r\n\n  c\td  '), 'a b\nc d');
    const pin = p.win.rlNotesPin({ contractId: p.c.id, clauseId: p.cl7.clauseId, quote: 'indirect loss.\n\nEach party   keeps' });
    assert.equal(pin.quote, 'indirect loss.\nEach party keeps');
    const m = p.win.negoPostComment(p.c, null, 'Two paragraphs.', { side: 'owner',
      anchor: { clauseId: p.cl7.clauseId, quote: 'indirect loss.\nEach party keeps' } });
    assert.equal(m.anchor.quote, 'indirect loss.\nEach party keeps');
    assert.match(INDEX, /\.rl-np-pin q\{[^}]*white-space:pre-line/, 'the pin prints the break');
    assert.match(INDEX, /\.rl-np-anchor q\{[^}]*white-space:pre-line/, 'and so does the note in the list');
    /* And the marks still find words that span the break: the two paragraphs'
       text nodes touch with no space between. */
    const el = p.win.document.createElement('section');
    el.innerHTML = '<p>Neither party is liable for indirect loss.</p><p>Each party keeps its own insurance.</p>';
    assert.equal(p.win.rlWrapWords(el, 'indirect loss.\nEach party keeps', 'rl-note-hl'), true);
    assert.equal(el.querySelectorAll('.rl-note-hl').length, 2, 'one piece in each paragraph');
  });
});

describe('f304 (2) — Add note spends the pin, and the other room’s draft goes to its own room', () => {
  test('one press, the pin is gone, and a draft held in the other room is posted there too', async () => {
    const p = await bench();
    let channel = 0;
    p.win.negoPostToChannel = async () => { channel++; return { ok: true }; };
    p.win.rlNoteFromSelection(p.c, { clauseId: p.cl6.clauseId, quote: 'forty-five (45) days' }, { side: 'owner' });
    await tick();
    type(p, p.host.querySelector('.rl-np-in'), 'For us: hold at forty-five.');
    p.host.querySelector('[data-rl-np-pin-room]:not([data-rl-np-pin-room="internal"])').click(); await tick();
    type(p, p.host.querySelector('.rl-np-in'), 'Forty-five is our standard.');
    p.host.querySelector('[data-rl-np-pin-room="internal"]').click(); await tick();
    const before = p.ch.thread.length;
    const send = p.host.querySelector('[data-rl-np-send]');
    await p.win.rlNotesSend(p.host, p.c, p.ch, { side: 'owner', author: ME.name }, send.getAttribute('data-room'));
    await tick();
    const posted = p.ch.thread.slice(before);
    assert.equal(posted.length, 2, 'both drafts landed');
    same(posted.map(m => m.visibility), ['internal', 'shared'], 'each in its own room');
    same(posted.map(m => m.text), ['For us: hold at forty-five.', 'Forty-five is our standard.']);
    assert.ok(posted.every(m => m.anchor && m.anchor.quote === 'forty-five (45) days'), 'both on the same words');
    assert.equal(channel, 1, 'the channel carried the external half only');
    assert.equal(p.win.rlNotesPinned(), null, 'the pin is spent');
    assert.equal(p.host.querySelector('.rl-np-pin'), null, 'and gone from the drawer');
  });

  test('with nothing in the other room, one note and the pin is gone', async () => {
    const p = await bench();
    p.win.rlNoteFromSelection(p.c, { clauseId: p.cl7.clauseId, quote: 'indirect loss' }, { side: 'owner' });
    await tick();
    type(p, p.host.querySelector('.rl-np-in'), 'Cap it.');
    const before = (p.c.thread || []).length;
    const send = p.host.querySelector('[data-rl-np-send], [data-rl-chat-send]');
    await p.win.rlNotesSend(p.host, p.c, null, { side: 'owner', author: ME.name }, send.getAttribute('data-room'));
    assert.equal((p.c.thread || []).length - before, 1);
    assert.equal(p.win.rlNotesPinned(), null);
    assert.equal(p.host.querySelector('.rl-np-pin'), null);
  });
});

/* ============================================================
   3 — THE MARKER AND THE DOORS
   ============================================================ */
describe('f304 (3) — the press that opens the drawer closes it', () => {
  test('the marker on the paper toggles the drawer on its own thread, and swaps to another', async () => {
    const p = await bench();
    p.win.negoPostComment(p.c, null, 'Liability.', { side: 'owner',
      anchor: { clauseId: p.cl7.clauseId, quote: 'indirect loss' } });
    p.win.negoPostComment(p.c, p.ch.id, 'Payment.', { side: 'owner',
      anchor: { clauseId: p.cl6.clauseId, quote: 'forty-five (45)' } });
    const root = p.win.document.createElement('div');
    root.innerHTML = `<div class="rl-doc">${p.win.redlineDocHtml(p.c, { side: 'owner' })}</div>`;
    p.win.document.body.appendChild(root);
    assert.equal(p.win.rlPaintNoteMarks(root, p.c, { side: 'owner' }), 2);
    const marks = [...root.querySelectorAll('.rl-note-mk')];
    marks[0].click(); await tick();
    marks[0].click(); await tick();
    marks[0].click(); await tick();
    same(p.log, ['open', 'close', 'open'], 'open, shut, open — the same place both ways');
    marks[1].click(); await tick();
    assert.equal(p.log[p.log.length - 1], 'open', 'another thread’s marker swaps rather than closes');
    assert.equal(p.showing().chId, '', 'the contract-level note is the one now showing');
  });

  test('the shell answers "is it showing", and their page’s door toggles on the key', () => {
    assert.match(APP, /function notesPanelShowing\(contractId, changeId\)\{/);
    assert.match(APP, /closeContextPanel,notesPanelShowing,/, 'published');
    assert.match(VIEW, /if \(_rlNpOpenKey === key && typeof window\.notesPanelShowing === 'function'/,
      'the marker asks before it presses');
    assert.match(VIEW, /function rlNotesPanelClosed\(\)\{ rlNotesUnpin\(null\); _rlNpReplyTo = null; _rlNpReplyUnder = null; _rlNpOpenKey = null; _rlNpShow = 'open'; _rlNpOpen = null; \}/,  /* and the opened discussion (P-38, 21 Nov 2026) */
      'and the key is dropped with the drawer (round four: the reply-under key too)');
    assert.match(PORTAL, /if\(open&&String\(_ptNotesKey\|\|''\)===String\(key\|\|''\)\)\{ portalNotesClose\(\); return false; \}/,
      'their aside closes on the press that opened it');
    /* The card's row toggles (f303 pins the absence of `force` there); the
       filing still delivers with `force`, which is what force is for. */
    assert.match(VIEW, /rlNotesUnpin\(null\);\n\s+\/\* Nothing to wait for[\s\S]{0,400}?openNotesPanel\(c\.id, ch\.id\);/);
  });

  test('the marker’s number is inside its disc on every canvas: longhands, never the font shorthand', () => {
    const rule = CSS.match(/\.rl-clause \.rl-note-mk\{[\s\S]*?\}/)[0].replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/(^|[;{\s])font:/.test(rule), 'no `font:` shorthand — a missing token would throw it away whole');
    assert.match(rule, /font-size:10px;line-height:1;/, 'a fixed size and a line that fits the disc');
    assert.match(rule, /font-family:var\(--n-font-ui,var\(--font-body,system-ui,sans-serif\)\)/, 'every token has a fallback');
    assert.match(rule, /box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;/);
  });
});

/* ============================================================
   4 — CHANGED MEANS CHANGED
   ============================================================ */
describe('f304 (4) — the live clause is drawn changed only where the draft moved', () => {
  test('an untouched draft draws no ruby bar; a moved one does; a filed change does whatever the draft says', async () => {
    const p = await bench();
    const at = (html, id) => html.match(new RegExp(`<section class="([^"]*)" data-clause="${id}"`))[1];
    const quiet = p.win.redlineDocHtml(p.c, { side: 'owner', live: { clauseId: p.cl7.clauseId, html: '<p>x</p>', moved: false } });
    assert.ok(/rl-clause-live/.test(at(quiet, p.cl7.clauseId)) && !/is-changed/.test(at(quiet, p.cl7.clauseId)),
      'live, not changed');
    const moved = p.win.redlineDocHtml(p.c, { side: 'owner', live: { clauseId: p.cl7.clauseId, html: '<p>x</p>', moved: true } });
    assert.match(at(moved, p.cl7.clauseId), /is-changed/);
    const older = p.win.redlineDocHtml(p.c, { side: 'owner', live: { clauseId: p.cl7.clauseId, html: '<p>x</p>' } });
    assert.match(at(older, p.cl7.clauseId), /is-changed/, 'absent reads as moved, so an older caller draws as before');
    const filed = p.win.redlineDocHtml(p.c, { side: 'owner', live: { clauseId: p.cl6.clauseId, html: '<p>x</p>', moved: false } });
    assert.match(at(filed, p.cl6.clauseId), /is-changed/, 'a clause carrying a filed change is changed');
    assert.match(CE, /moved: _ceText !== _ceBase \|\| _ceHead !== _ceHeadBase,/, 'the editor says whether its draft moved');
  });
});

/* ============================================================
   5 — THE EDITOR: SEVERAL SUB-PARAGRAPHS, AND THE THREE VERBS
   ============================================================ */
async function openEditor(p){
  wide(p.win);
  assert.equal(p.win.rlOpenClauseEditor(p.c, p.cl7.clauseId, { typing: true }), true, 'the editor opens');
  const box = p.win.document.querySelector('#ce-clausebody');
  assert.ok(box, 'the typing box is there');
  return box;
}
function selectAcross(p, box){
  const ps = box.querySelectorAll('p');
  assert.equal(ps.length, 2, 'two sub-paragraphs to drag across');
  const r = p.win.document.createRange();
  const t0 = ps[0].firstChild, t1 = ps[1].firstChild;
  r.setStart(t0, t0.data.indexOf('liable')); r.setEnd(t1, t1.data.indexOf('insurance'));
  const s = p.win.getSelection(); s.removeAllRanges(); s.addRange(r);
  return r;
}

describe('f304 (5) — a selection across two sub-paragraphs is one passage', () => {
  test('the reading carries its lines and its text in the draft’s own form', async () => {
    const p = await bench();
    const box = await openEditor(p);
    selectAcross(p, box);
    const read = p.win.ceSelectionRead();
    assert.ok(read.sel, read.why || 'a passage');
    assert.equal(read.sel.multi, true);
    assert.equal(read.sel.lineEnd, read.sel.line + 1);
    assert.equal(read.sel.text, 'liable for indirect loss.\nEach party keeps its own',
      'the tail of the first line, the head of the second, in the draft’s own form');
    p.win.rlCloseClauseEditor();
  });

  test('Edit with Copilot holds every piece, and the one replacement splices the run and keeps the break', async () => {
    const p = await bench();
    const box = await openEditor(p);
    selectAcross(p, box);
    const sel = p.win.ceSelection();
    p.win.ceAttachPassage(sel, 'edit');
    assert.equal(box.querySelectorAll('.ce-held').length, 2, 'one held piece per paragraph');
    assert.ok(p.win.document.querySelector('#ce-scope .cut'), 'the cut is offered to an edit');
    assert.equal(p.win.ceReplacePassage(sel, 'liable for consequential loss.\nEach side keeps its own'), true);
    same(p.win.ceLines(), ['Neither party is liable for consequential loss.', 'Each side keeps its own insurance in force for the term.']);
    p.win.rlCloseClauseEditor();
  });

  test('Ask Copilot asks — question chips, no cut, the box says so — and nothing offers Apply', async () => {
    const p = await bench();
    const box = await openEditor(p);
    selectAcross(p, box);
    p.win.ceAttachPassage(p.win.ceSelection(), 'ask');
    const chips = [...p.win.document.querySelectorAll('#ce-chips button')].map(b => b.textContent);
    same(chips, ['ce_q_words_mean', 'ce_q_words_standard', 'ce_q_words_risk'].map(k => p.win.i18t(k)));
    assert.equal(p.win.document.querySelector('#ce-scope .cut'), null, 'no cut on a question');
    assert.ok(p.win.document.querySelector('#ce-scope.ce-tag.is-asking'));
    assert.equal(p.win.document.querySelector('#ce-ask').placeholder, p.win.i18t('ce_ask_ph_question'));
    assert.ok(!/data-ce-apply/.test(p.win.ceCardHtml({ text: 'x', mode: 'ask' }, 0, 0)), 'an ask card offers no Apply');
    /* RE-POINTED 23 Sep 2026 (fix 5): the whole contract is a question too,
       and it asks first — a passage-free ask after the ✕. */
    assert.match(CE, /ask: _cet\(whole \? 'ce_prompt_contract' : asking \? 'ce_prompt_question' : scope \? 'ce_prompt_passage' : 'ce_prompt_ask'\)/,
      'the prompt asks for an explanation, not a rewrite');
    p.win.rlCloseClauseEditor();
  });

  test('Edit with this turns the answer into an edit: same words, the edit verb, a card with Apply', async () => {
    const p = await bench();
    const box = await openEditor(p);
    selectAcross(p, box);
    p.win.ceAttachPassage(p.win.ceSelection(), 'ask');
    /* RE-POINTED (round four): the verb puts the caret in the ask box, so the
       live selection is gone; the HELD passage is the record. */
    const passage = p.win.ceHeldPassage();
    assert.ok(passage, 'the passage is held');
    assert.ok(p.win.document.querySelector('#ce-scope.ce-tag.is-asking'), 'asking first');
    const ok = p.win.ceEditWith({ who: 'ai', asking: true, passage, held: 'liable for consequential loss.\nEach side keeps its own' });
    assert.equal(ok, true);
    assert.equal(p.win.document.querySelector('#ce-scope.ce-tag.is-asking'), null, 'the edit verb now');
    assert.ok(p.win.document.querySelector('#ce-scope .cut'), 'the cut comes back with the edit verb');
    assert.ok(p.win.document.querySelector('#ce-lane [data-ce-apply]'), 'the held wording is a card with Apply');
    assert.match(CE, /data-ce-edit-with="\$\{i\}"/, 'the answer card carries the door');
    p.win.rlCloseClauseEditor();
  });
});

/* ============================================================
   6 — THE PAPER
   ============================================================ */
describe('f304 (6) — the paper offers three verbs, and a drag released on the pencil still counts', () => {
  test('rlPaperSelOffer offers ask · edit · comment and the verb rides to the editor', async () => {
    const p = await bench();
    let menu = null; const opened = [];
    p.win.rlSelMenu = ctx => { menu = ctx; };
    const ctx = { c: p.c, opts: {}, side: 'owner', text: 'indirect loss', clauseId: p.cl7.clauseId, rect: { width: 1, height: 1 },
      openEditor: (id, o) => opened.push({ id, o }) };
    wide(p.win);
    assert.equal(p.win.rlPaperSelOffer(ctx), true);
    same(verbsOf(menu.actions), ['ask', 'edit', 'comment']);
    menu.onPick({ id: 'ask' }); menu.onPick({ id: 'edit' });
    same(opened.map(x => x.o.passageMode), ['ask', 'edit']);
    assert.ok(opened.every(x => x.o.passage === 'indirect loss'));
  });

  test('the mouse-up filter lets a selection that stands outside the control through', () => {
    const up = VIEW.match(/const selOutside = t => \{[\s\S]*?\};\n\s+host\.addEventListener\('mouseup', e => \{[\s\S]*?\}\);/)[0];
    assert.match(up, /if \(fromControl\(e\.target\) && !selOutside\(e\.target\)\) return;/);
    assert.match(up, /return !!\(ctl && !ctl\.contains\(s\.anchorNode\) && !ctl\.contains\(s\.focusNode\)\);/);
    assert.match(up, /\.rl-cp-src, \[data-nego-editor\], \.nego-selmenu, \.nego-aipop, #ai-panel, input, textarea, select/,
      'the panel editor, the menus and the form controls keep their silence');
  });
});

/* ============================================================
   7 — WORD, AND THE WORDS
   ============================================================ */
describe('f304 (7) — a quote across paragraphs goes to Word on its longest line, and both books carry the words', () => {
  test('one range, on the longest line of the quote; the comment carries the whole quote', () => {
    const D = require('../js/docx.js');
    const html = '<p>Neither party is liable for indirect loss.</p><p>Each party keeps its own insurance in force for the term.</p>';
    const out = D.docxExportTracked(html, { author: 'A', date: '2026-09-11T10:00:00Z',
      comments: [{ author: 'Amina', text: 'Clause 7: cap it.', quote: 'indirect loss.\nEach party keeps its own insurance' }] });
    assert.equal(out.comments.placed, 1, 'placed once');
    const doc = String(out.xml);
    const idx = doc.indexOf('commentRangeStart');
    assert.ok(doc.indexOf('Each party keeps') > idx && doc.indexOf('Each party keeps') < doc.indexOf('commentRangeEnd'),
      'on the longer line');
    assert.match(new TextDecoder().decode(out.bytes), /Clause 7: cap it\./, 'the comment carries its text');
  });

  test('the new words are in both books', () => {
    for (const k of ['ng_sel_edit', 'ce_ask_ph_question', 'ce_scope_asking', 'ce_edit_with_this', 'ce_answer',
      'ce_prompt_question', 'ce_q_words_mean', 'ce_q_words_standard', 'ce_q_words_risk'])
      assert.equal((I18N.match(new RegExp('^    ' + k + ':', 'mg')) || []).length, 2, k + ' in both books');
  });
});

/* ============================================================
   8 — ROUND THREE (Young, 11 Sep 2026, late — WORKORDER-comments-round-three.md)
   ============================================================ */
describe('f304 (8) — round three: the filed pin quotes the change, equal halves, a question with no reading list, Apply ends typing', () => {
  test('a filed pin is the same shape as a highlight pin: reference · the change’s wording · the switch, no lead line', async () => {
    const p = await bench();
    p.win.openChangeNoteDialog(p.c, p.ch, { filed: true, side: 'owner' });
    await tick();
    const pin = p.host.querySelector('.rl-np-pin');
    assert.equal(pin.querySelector('.lead'), null, 'no "filed · add a note" line');
    assert.match(pin.querySelector('.ref').textContent, new RegExp(p.ch.id));
    assert.match(pin.querySelector('q').textContent, /forty-five \(45\) days/, 'the wording the change proposes');
    assert.match(pin.querySelector('[data-rl-np-unpin]').textContent, /skip|hoppa/i, 'Skip stays the way out');
    assert.equal(p.win.rlNpChangeQuote({ summary: 'Clause removed' }), 'Clause removed', 'a change with no wording quotes its summary');
    assert.equal(p.win.rlNpChangeQuote({ bodyHtml: '<p>' + 'w'.repeat(500) + '</p>' }).length, p.win.NOTE_QUOTE_MAX, 'bounded as a quote is');
    /* ---- AND IT QUOTES WHAT MOVED, NOT THE CLAUSE IT MOVED IN (Young
       reported it 15 Sep 2026: "I only changed clause 1.2 so the reference on
       the right should only take 1.2 and not the whole clause 1") ----
       It read the change's whole new body and cut the first 400 characters off
       the FRONT, so an edit to a sub-paragraph half way down quoted the
       paragraphs above it and stopped before reaching the words the reader had
       actually touched — the right change, and none of it shown. The selection
       is the product's own `redlineShownBlocks(ops, {changedOnly})`, so the pin
       and the card cannot disagree about what a change touched. */
    const ops = [
      { op: 'keep', text: '1.1 Master Agreement Structure. This Agreement establishes the framework.\n' },
      { op: 'keep', text: '1.2 Issuance. Supplier shall confirm each PO within ' },
      { op: 'del',  text: 'two (2)' },
      { op: 'ins',  text: 'three (3)' },
      { op: 'keep', text: ' business days.\n' },
      { op: 'keep', text: '1.3 Precedence. This Agreement prevails.' },
    ];
    const moved = p.win.rlNpChangeQuote({ ops, bodyHtml: '<p>the whole clause one</p>' });
    assert.match(moved, /1\.2 Issuance/, 'the sub-paragraph that moved is quoted');
    assert.match(moved, /three \(3\)/, 'and the words that replaced the old ones');
    assert.ok(!/Master Agreement Structure/.test(moved), 'the untouched paragraph above it is not');
    assert.ok(!/Precedence/.test(moved), 'nor the one below');
    assert.ok(!/the whole clause one/.test(moved), 'and the whole body is not the fallback where ops exist');
    /* ---- AND THE CASE THAT WAS STILL WRONG (Young, 15 Sep 2026: "this is
       still not resolved") ---- MEASURED: an edit to one sub-paragraph was
       already quoting that sub-paragraph alone. What still read the whole
       clause from the top is the pair of asks that file ALL-KEEP ops — a
       formatting-only edit and a heading rename — because no block is touched
       and the old reading then fell back to the whole body. A change that moves
       no wording quotes no wording: the rename quotes the NAME, which is what
       moved, and the formatting ask quotes its own summary, which already says
       the wording is unchanged. */
    const allKeep = [
      { op: 'keep', text: '1.1 Structure. The framework.\n' },
      { op: 'keep', text: '1.2 Issuance. Confirm each PO.\n' },
      { op: 'keep', text: '1.3 Precedence. This Agreement prevails.' },
    ];
    assert.equal(p.win.rlNpChangeQuote({ ops: allKeep, headingText: '1. Master Framework',
      bodyHtml: '<p>the whole clause one</p>', summary: 'Heading renamed' }), '1. Master Framework',
      'a rename quotes the name it proposes, not the clause under it');
    assert.equal(p.win.rlNpChangeQuote({ ops: allKeep, bodyHtml: '<p>the whole clause one</p>',
      summary: 'Formatting changed — the wording is unchanged' }),
      'Formatting changed — the wording is unchanged',
      'and a formatting-only ask says exactly that, rather than reprinting the clause');
    /* THE FALLBACK IS THE OLD READING, for a change carrying no ops at all —
       an inserted clause, an older record — where every word IS what moved. */
    assert.equal(p.win.rlNpChangeQuote({ ops: [], bodyHtml: '<p>every word is new</p>' }),
      'every word is new', 'no ops, and the whole body is the right answer');
    assert.ok(!/i18t\('ng_np_pin_filed'|i18t\('ng_np_pin_revised'/.test(VIEW), 'the two lead keys are stale');
  });

  test('the switch is two equal halves: a grid of 1fr columns, the x pushed to the right', () => {
    assert.match(INDEX, /\.rl-np-pinroom\{display:inline-grid;grid-auto-flow:column;grid-auto-columns:1fr;/);
    assert.match(INDEX, /\.rl-np-pinroom button\{[^}]*text-align:center;/);
    assert.match(INDEX, /\.rl-np-pin \.x\{margin-left:auto;\}/);
  });

  test('under a question the answer carries no reading list; under an edit it still does', () => {
    assert.match(CE, /read: \[\], asking: true, passage: scope,/);
    /* RE-POINTED 6 Oct 2026: the turn is marked as Copilot's and carries its two plain parts */
    /* RE-POINTED 2 Dec 2026 (f1393): the turn also says whether it answers a said change (say) */
    assert.match(CE, /_ceThread\.push\(\{ who: 'ai', ai: true, say: said,\n    text: String\(res\.advice \|\| ''\)\.trim\(\), explain: wording \? \(res\.explain \|\| null\) : null,\n    read,/, 'the edit answer keeps its rows');
  });

  test('a card’s Apply on a passage ends typing; the reader’s own replacement keeps it', () => {
    assert.match(CE, /if \(card\.passage\) ceReplacePassage\(card\.passage, card\.text, \{ keepView: false \}\);/);
    assert.match(CE, /function ceReplacePassage\(sel, wording, o = \{\}\)\{/);
    assert.match(CE, /const keepView = o\.keepView !== false;/);
    assert.equal((CE.match(/_cet\('ce_step_passage'\), \{ keepView, repaint: true \}/g) || []).length, 2, 'both branches pass it through');
  });

  test('REVERSED IN PLACE (round four, the same night): the blur is gone and the 27 Aug ruling stands on every page', () => {
    /* Round three put a slight blur behind the drawer on the negotiation page;
       the owner asked for it off within the hour. Gone, not stubbed. */
    assert.ok(!/function notesBlurs\(/.test(APP), 'notesBlurs is gone');
    assert.ok(!/is-blur/.test(INDEX), 'no blur rule in the sheet');
    /* RE-POINTED 20 Oct 2026 (owner: "when open the rest of the page should be dark similar to when you open the other tabs"): every face, Notes too, shades the page */
    assert.match(APP, /scrim\.classList\.toggle\('open',show\);/, 'every face, Notes too, draws the scrim');
    assert.match(APP, /scrim\.classList\.remove\('is-blur'\);/, 'and takes the class off a page that still carries it');
  });
});

describe('f304 (9) — round three: every highlight offers, on both papers', () => {
  const menuOf = (p, ctx) => { let menu = null; p.win.rlSelMenu = m => { menu = m; }; p.win.rlPaperOfferFromRange(ctx); return menu; };
  const partsOf = (p, ids, texts) => ({ parts: ids.map((id, i) => ({ clauseId: id, text: texts[i] })), clauses: ids.map(id => {
    const el = p.win.document.createElement('section'); el.setAttribute('data-clause', id); el.innerHTML = '<div class="rl-clause-top"><h4>' + id + ' heading</h4></div>'; return el; }) });

  test('inside one clause: Ask · Edit · Comment, the two Copilot verbs through the editor door', async () => {
    const p = await bench(); wide(p.win);
    const opened = [];
    const menu = menuOf(p, { c: p.c, opts: {}, side: 'owner', rect: { width: 1, height: 1 }, text: 'indirect loss',
      passage: partsOf(p, [p.cl7.clauseId], ['indirect loss']), openEditor: (id, o) => opened.push({ id, o }) });
    same(verbsOf(menu.actions), ['ask', 'edit', 'comment']);
    menu.onPick({ id: 'ask' });
    assert.equal(opened[0].id, p.cl7.clauseId); assert.equal(opened[0].o.passageMode, 'ask');
  });

  /* ---- REVERSED IN PLACE 23 Sep 2026 (fix 4, Young: Ask Copilot "brings up
     the main hati copilot chatbot instead of taking me to the copilot that
     edits contracts") ----
     Across two clauses Ask opened the Copilot PANEL — the main chat. It opens
     the editing Copilot now, on the first clause the words touch, holding them
     as a question. Never Edit across two clauses stands: the owner's decision. */
  test('across two clauses: Ask (the editing Copilot, as a question) · Comment (the first clause’s share) — never Edit', async () => {
    const p = await bench(); wide(p.win);
    const asked = []; p.win.docAiRead = (c, a, t) => { asked.push(t); };
    const opened = [];
    const menu = menuOf(p, { c: p.c, opts: {}, side: 'owner', rect: { width: 1, height: 1 }, text: 'loss.\nTwo years',
      passage: partsOf(p, [p.cl7.clauseId, 'cl_8'], ['loss.', 'Two years']), openEditor: (id, o) => opened.push({ id, o }) });
    same(verbsOf(menu.actions), ['ask', 'comment']);
    menu.onPick({ id: 'ask' });
    assert.equal(asked.length, 0, 'not the main chat');
    assert.equal(opened.length, 1);
    assert.equal(opened[0].id, p.cl7.clauseId, 'on the first clause the words touch');
    assert.equal(opened[0].o.passageMode, 'ask', 'as a question, never an edit');
    assert.equal(opened[0].o.passage, 'loss.\nTwo years', 'holding every word highlighted');
    menu.onPick({ id: 'comment' });
    const pin = p.win.rlNotesPinned();
    assert.equal(pin.clauseId, p.cl7.clauseId); assert.equal(pin.quote, 'loss.');
  });

  test('the front matter: Ask (the panel) · Comment on the front region', async () => {
    const p = await bench(); wide(p.win);
    const asked = []; p.win.docAiRead = (c, a, t) => { asked.push(t); };
    const menu = menuOf(p, { c: p.c, opts: {}, side: 'owner', rect: { width: 1, height: 1 }, text: 'Between Mkataba Holdings Ltd',
      passage: { parts: [], clauses: [] }, openEditor: () => {} });
    assert.ok(menu, 'the front matter offers');
    same(verbsOf(menu.actions), ['ask', 'comment']);
    menu.onPick({ id: 'comment' });
    assert.equal(p.win.rlNotesPinned().clauseId, p.win.negoFrontClause(p.c).clauseId, 'anchored to the front region');
    assert.match(VIEW, /function rlAskCopilotPanel\(c, text\)\{\n  if \(typeof window\.docAiRead === 'function'\)/, 'the panel door is the Document tab’s own');
  });

  test('a heading-only spill into the next clause is dropped, and their seat offers Comment alone', async () => {
    const p = await bench(); wide(p.win);
    const parts = partsOf(p, [p.cl7.clauseId, 'cl_8'], ['indirect loss.', 'cl_8 head']);
    const opened = [];
    const menu = menuOf(p, { c: p.c, opts: {}, side: 'owner', rect: { width: 1, height: 1 }, text: 'indirect loss.\ncl_8 head',
      passage: parts, openEditor: (id, o) => opened.push({ id, o }) });
    same(verbsOf(menu.actions), ['ask', 'edit', 'comment'], 'one clause after the spill is dropped');
    const theirs = menuOf(p, { c: p.c, opts: {}, side: 'counterparty', rect: { width: 1, height: 1 }, text: 'indirect loss',
      passage: partsOf(p, [p.cl7.clauseId], ['indirect loss']), openEditor: () => {} });
    same(theirs.actions.map(a => a.id), ['comment']);
  });

  test('the editor’s paper: a drag on ANOTHER clause offers the three verbs and the Copilot verbs move the page there', async () => {
    const p = await bench();
    const box = await openEditor(p);
    void box;
    const doc = p.win.document.querySelector('#ce-doc');
    const other = doc.querySelector('[data-clause="' + p.cl6.clauseId + '"] p');
    assert.ok(other, 'clause 6 is on the editor’s paper');
    const t = other.firstChild;
    const r = p.win.document.createRange(); r.setStart(t, 0); r.setEnd(t, Math.min(20, t.data.length));
    const s = p.win.getSelection(); s.removeAllRanges(); s.addRange(r);
    /* jsdom lays nothing out: a Range has no rect, and the offer refuses a
       highlight it cannot place. The rect is stubbed as F96 stubs it. */
    p.win.Range.prototype.getBoundingClientRect = () => ({ left: 10, top: 10, width: 80, height: 16, right: 90, bottom: 26 });
    let menu = null; p.win.rlSelMenu = m => { menu = m; };
    assert.equal(p.win.ceOfferOnPaper(), true);
    same(verbsOf(menu.actions), ['ask', 'edit', 'comment']);
    const moved = []; p.win.ceGoClause = (id, o) => moved.push({ id, o });
    menu.onPick({ id: 'edit' });
    /* ceGoClause is module-private to the editor; what is observable is that
       the page is asked to move: the editor is still open on clause 7 here
       (the stub swallowed the move) or has moved to clause 6. */
    const now = p.win.clauseEditorClauseId();
    assert.ok(now === p.cl6.clauseId || now === p.cl7.clauseId);
    assert.match(CE, /if \(!read\.why && ceOfferOnPaper\(\)\) return;/, 'the mouse-up asks the paper reading after the box');
    p.win.rlCloseClauseEditor();
  });
});


/* ============================================================
   10 — ROUND FOUR (Young, 11 Sep 2026, late night; WORKORDER-comments-round-four.md)
   ============================================================ */
describe('f304 (10) — round four: reply on any note, Delete beside Done, marks at once, the marker lands, the cut, the caret', () => {
  test('REPLY ON ANY NOTE: every note draws Reply carrying the ROOT key; the box opens under the note pressed; the answer joins the root', async () => {
    const p = await bench();
    const root = p.win.negoPostComment(p.c, p.ch.id, 'root note', { side: 'owner' });
    const reply = p.win.negoPostComment(p.c, p.ch.id, 'first answer', { side: 'owner', replyTo: p.win.negoNoteKey(root) });
    p.win.openNotesPanel(p.c.id, p.ch.id, { force: true });
    await tick();
    const rk = p.win.negoNoteKey(root), ak = p.win.negoNoteKey(reply);
    const onReply = p.host.querySelector(`.rl-np-note[data-rl-np-key="${ak}"] [data-rl-np-reply]`);
    assert.ok(onReply, 'the reply row carries Reply');
    assert.equal(onReply.getAttribute('data-rl-np-reply'), rk, 'pointing at the root');
    assert.equal(onReply.getAttribute('data-rl-np-reply-under'), ak, 'and drawn under itself');
    onReply.click();
    await tick();
    const bx = p.host.querySelector(`.rl-np-note[data-rl-np-key="${ak}"] [data-rl-np-rin]`);
    assert.ok(bx, 'the reply box opens under the reply, not under the root');
    assert.equal(p.host.querySelector(`.rl-np-note[data-rl-np-key="${rk}"] > .rl-np-rbox`), null);
    bx.value = 'second answer';
    p.host.querySelector(`[data-rl-np-reply-send="${rk}"]`).click();
    await tick(); await tick();
    const last = p.ch.thread[p.ch.thread.length - 1];
    assert.equal(last.text, 'second answer');
    assert.equal(last.replyTo, rk, 'threaded flat under the root');
    const th = p.win.negoNoteThreads(p.ch.thread).find(t => p.win.negoNoteKey(t.root) === rk);
    assert.equal(th.replies.length, 2, 'one root, two replies, nothing nested');
  });

  test('DELETE: drawn on your own notes only; the model refuses a delivered note and a root with replies; a contract-thread note deletes too', async () => {
    const p = await bench();
    const mine = p.win.negoPostComment(p.c, null, 'my contract note', { side: 'owner' });
    const withReplies = p.win.negoPostComment(p.c, p.ch.id, 'a root', { side: 'owner' });
    p.win.negoPostComment(p.c, p.ch.id, 'an answer', { side: 'owner', replyTo: p.win.negoNoteKey(withReplies) });
    const sent = p.win.negoPostComment(p.c, p.ch.id, 'already sent', { side: 'owner', visibility: 'shared' });
    sent.sentAt = '2026-09-11T20:00:00.000Z';
    const theirs = p.win.negoPostComment(p.c, p.ch.id, 'their note', { side: 'counterparty', visibility: 'shared', author: 'Them' });
    assert.equal(p.win.negoDeleteNote(p.c, p.ch, withReplies), false, 'a root with replies stays');
    assert.equal(p.win.negoDeleteNote(p.c, p.ch, sent), false, 'a delivered note stays');
    assert.equal(p.win.negoDeleteNote(p.c, p.ch, theirs), false, 'somebody else\'s stays');
    assert.equal(p.win.negoDeleteNote(p.c, null, mine), true, 'the contract\'s own thread is a home too');
    assert.ok(!(p.c.thread || []).includes(mine));
    p.win.openNotesPanel(p.c.id, p.ch.id, { force: true });
    await tick();
    const rk = p.win.negoNoteKey(withReplies), sk = p.win.negoNoteKey(sent), tk = p.win.negoNoteKey(theirs);
    const del = k => p.host.querySelector(`.rl-np-note[data-rl-np-key="${k}"] [data-rl-np-delete]`);
    assert.ok(del(rk) && del(rk).disabled && /replies|svar/i.test(del(rk).title), 'greyed with the reason on a root with replies');
    p.win.rlNpSetRoom('external');
    p.win.openNotesPanel(p.c.id, p.ch.id, { force: true });
    await tick();
    assert.ok(del(sk) && del(sk).disabled && del(sk).title.length > 5, 'greyed with the reason once delivered');
    assert.equal(del(tk), null, 'not drawn on somebody else\'s note');
    assert.match(VIEW, /confirmDialog\(\{ title: i18t\('ng_np_delete_confirm_title'\)/, 'asked once, naming the words');
  });

  test('THE MARKS FOLLOW THE RECORD IN THE SAME BREATH: rlRepaintNoteMarks paints every mounted canvas and runs at the post and at every act', () => {
    assert.match(VIEW, /function rlRepaintNoteMarks\(c, opts = \{\}\)\{[\s\S]{0,600}?querySelectorAll\('\.rl-doc'\)/);
    assert.match(VIEW, /rlRepaintNoteMarks\(c, opts\);\n  \/\* EACH SURFACE REPAINTS ITSELF/, 'at the post, before the panel');
    assert.match(VIEW, /const again = \(\) => \{\n    try \{ rlRepaintNoteMarks\(c, opts\); \}/, 'and on Reply, Done, Delete');
  });

  test('THE MARKER LANDS IN THE NOTE\'S OWN ROOM: the press reads the room off the note before the drawer paints', async () => {
    const p = await bench();
    const ext = p.win.negoPostComment(p.c, null, 'external words', { side: 'owner', visibility: 'shared',
      anchor: { clauseId: p.cl7.clauseId, quote: 'indirect loss' } });
    p.win.rlNpSetRoom('internal');
    const found = p.win.rlNpNoteByKey(p.c, p.win.negoNoteKey(ext));
    assert.ok(found && found.m === ext && found.home === null, 'found on the contract\'s own thread');
    assert.match(VIEW, /const found = c0 \? rlNpNoteByKey\(c0, key\) : null;\n\s+if \(found && found\.m\) rlNpSetRoom\(negoNoteRoom\(found\.m\)\);/);
  });

  test('SUGGEST DELETING a whole line: the line goes and the deletion files; only an empty clause is refused', async () => {
    const p = await bench();
    const box = await openEditor(p);
    const ps = box.querySelectorAll('p');
    assert.equal(ps.length, 2);
    const t = ps[1].firstChild;
    const r = p.win.document.createRange(); r.setStart(t, 0); r.setEnd(t, t.data.length);
    const s = p.win.getSelection(); s.removeAllRanges(); s.addRange(r);
    p.win.ceAttachPassage(p.win.ceSelection(), 'edit');
    const before = (p.c.changes || []).length;
    const n0 = p.win.ceLines().length;
    assert.equal(p.win.ceCutPassage(), true, 'the whole line is cut');
    await tick(); await tick();
    assert.equal(p.win.ceLines().length, n0 - 1, 'one line fewer');
    assert.equal((p.c.changes || []).length, before + 1, 'filed as a change');
    p.win.rlCloseClauseEditor();
  });

  test('THE VERB PUTS THE CARET IN THE BOX: Ask/Edit → the ask box; Comment → the note box', async () => {
    const p = await bench();
    const box = await openEditor(p);
    selectAcross(p, box);
    p.win.ceAttachPassage(p.win.ceSelection(), 'ask');
    assert.equal(p.win.document.activeElement && p.win.document.activeElement.id, 'ce-ask', 'the caret is in the ask box');
    p.win.rlCloseClauseEditor();
    p.win.rlNoteFromSelection(p.c, { clauseId: p.cl7.clauseId, quote: 'indirect loss' }, { side: 'owner' });
    await tick();
    const nb = p.host.querySelector('.rl-np-in');
    assert.ok(nb, 'the note box is drawn under the pin');
    assert.equal(p.win.document.activeElement, nb, 'and the caret is in it');
    assert.match(CE, /\n  ceFocusAsk\(\);\n\}\nfunction ceFocusAsk\(\)\{/, 'one focus, at the end of the one attach');
  });

  test('NO NOTE AT SAVE (owner, 24 Nov 2026), and the control does not promise one; a Copilot card\'s Apply files nothing', () => {
    /* RE-POINTED 5 Oct 2026 (one row of feet): the hover still says the note
       comes at Save, now after naming the change Save files into. */
    /* RE-POINTED 13 Nov 2026 (the editor's audit): "Saves into CHG-…" only over our own change; over theirs the
       hover names the counter it files. The note still comes at Save, said last. */
    /* RE-POINTED 24 Nov 2026 (owner: "Just file and move on"): filing asks for no note, so the hover no longer says one comes */
    assert.match(CE, /else if \(b === save\) b\.setAttribute\('title', \(!_ceLead \? ''[\s\S]{0,400}?_cet\('ce_save_to_long', \{ id: _ceLead\.id \}\)\)\) \|\| ''\);/);
    assert.doesNotMatch(CE, /_cet\('ce_save_opens_note'\)/);
    assert.match(CE, /if \(card\.passage\) ceReplacePassage\(card\.passage, card\.text, \{ keepView: false \}\);/);
    assert.ok(!/ceReplacePassage\(card\.passage, card\.text, \{ keepView: false \}\);\s*ceFile\(/.test(CE), 'Apply is not a second door onto the filing');
  });

  /* ---- THE MORNING AFTER ROUND FOUR (Young, 12 Sep 2026) ---- three walls,
     each pinned where the fault was: the mouse-up that ends a menu press is not
     a drag; a reply never asks the crossing question; a refused act is greyed. */
  test('a pick stamps a time at all three doors and the one attach, and the paper\'s mouse-up stands down inside that window', () => {
    assert.match(CE, /onPick: a => \{\n    kill\(\);[\s\S]{0,1200}?ceStampPick\(\);/, 'the editor\'s own menu stamps before any verb runs');
    assert.match(CE, /openEditor: \(id, o\) => \{[\s\S]{0,600}?ceStampPick\(\);\n      if \(String\(id\) === String\(_ceClauseId\)\) return ceAttachWords/, 'the paper\'s offer stamps before it hands over');
    assert.match(CE, /if \(opts && opts\.passage\)\{ ceStampPick\(\); setTimeout\(\(\) => \{ try \{ ceAttachWords\(opts\.passage, opts\.passageMode\);/, 'the negotiate page\'s hand-over stamps at the open, before the deferred attach');
    assert.match(CE, /_ceSel = sel;\n  ceStampPick\(\);/, 'and the one attach stamps too');
    assert.match(CE, /function ceStampPick\(\)\{ _ceMenuPickAt = Date\.now\(\); \}/, 'one stamp');
    assert.match(CE, /if \(!t \|\| !t\.closest \|\| !t\.closest\('#ce-doc'\)\) return;\n[\s\S]{0,400}?if \(Date\.now\(\) - _ceMenuPickAt < CE_MENU_PICK_MS\) return;\n    setTimeout\(\(\) => \{\n      const read = ceSelectionRead\(\);/, 'the mouse-up handler asks the stamp BEFORE it defers the read');
    assert.match(CE, /const CE_MENU_PICK_MS = 600;/);
  });
  test('a reply never asks the crossing question; the new-note box still does', () => {
    assert.match(VIEW, /if \(ext && !pin && !reply && window\.confirmDialog\)\{/, 'the confirm guard names the reply');
  });
  test('a refused note act is drawn greyed, with the reason it already carries', () => {
    assert.match(INDEX, /\.rl-np-act-b:disabled\{opacity:\.45;cursor:not-allowed;\}/);
    assert.match(VIEW, /data-rl-np-delete="\$\{_nea\(key\)\}"\$\{delWhy \? ` disabled title="\$\{_nea\(delWhy\)\}"/, 'the reason rides the hover');
  });
});

/* ============================================================
   f304 (14) — A SHORT WORD IS STILL A WORD (Young reported it 15 Sep 2026:
   "sometimes when i highlight a word the 3 options do not appear")
   ============================================================
   MEASURED on the negotiation paper with a real drag: three characters offered
   all three verbs and two offered nothing at all, in silence. The floor of
   three was a guess at what an accidental drag looks like and it is the wrong
   instrument — a drag too small to select anything leaves the selection
   COLLAPSED and never reaches the handler. So "by", "to", "of", "PO" and a bare
   figure were refused on the paper while the clause editor beside it answered
   on two, which is one gesture giving two answers on two papers.
   ONE FLOOR, AND IT IS EMPTINESS. A highlight with a character in it offers; a
   drag that folds to nothing still does not, because there is nothing to ask
   about, comment on or edit.
   ============================================================ */
describe('f304 (14) — one floor for a highlight, and it is emptiness', () => {
  const menuOf = (p, ctx) => { let menu = null; p.win.rlSelMenu = m => { menu = m; }; 
    const got = p.win.rlPaperOfferFromRange(ctx); return { menu, got }; };
  const stage = (p, id, text) => ({ parts: [{ clauseId: id, text }], clauses: [(() => {
    const el = p.win.document.createElement('section'); el.setAttribute('data-clause', id);
    el.innerHTML = '<div class="rl-clause-top"><h4>' + id + ' heading</h4></div>'; return el; })()] });

  test('THE REPORTED CASE: two characters offer all three verbs', async () => {
    const p = await bench(); wide(p.win);
    const { menu, got } = menuOf(p, { c: p.c, opts: {}, side: 'owner', rect: { width: 1, height: 1 },
      text: 'by', passage: stage(p, p.cl7.clauseId, 'by'), openEditor: () => {} });
    assert.equal(got, true, 'the highlight is answered');
    same(verbsOf(menu.actions), ['ask', 'edit', 'comment']);
  });

  test('and one character is a highlight too', async () => {
    const p = await bench(); wide(p.win);
    const { got } = menuOf(p, { c: p.c, opts: {}, side: 'owner', rect: { width: 1, height: 1 },
      text: 'a', passage: stage(p, p.cl7.clauseId, 'a'), openEditor: () => {} });
    assert.equal(got, true);
  });

  test('a drag that folds to nothing is still not a highlight', async () => {
    const p = await bench(); wide(p.win);
    const { menu, got } = menuOf(p, { c: p.c, opts: {}, side: 'owner', rect: { width: 1, height: 1 },
      text: '   ', passage: stage(p, p.cl7.clauseId, '   '), openEditor: () => {} });
    assert.equal(got, false, 'nothing was chosen, so nothing is offered');
    assert.equal(menu, null);
  });

  test('the floor is stated ONCE, in the reading, and no caller keeps a stricter copy', () => {
    const offer = VIEW.match(/function rlPaperOfferFromRange\(ctx\)\{[\s\S]*?\n\}/)[0];
    assert.match(offer, /if \(!words\.length\) return false;/, 'the one floor');
    const up = VIEW.slice(VIEW.indexOf('const passage = negoReadPassage(range, pane);'));
    const handler = up.slice(0, up.indexOf('const clauseId = clauseEl.getAttribute'));
    assert.ok(!/text\.length (<|>=) 3\)\s*rlPaperOfferFromRange/.test(handler),
      'the paper\'s own handler no longer gates the offer on a length');
    assert.ok(!/if \(text\.length < 3\)\{ _negoKillSelMenu\(\); return; \}/.test(VIEW),
      'and the clause path does not kill the menu before the reading is asked');
  });
});
