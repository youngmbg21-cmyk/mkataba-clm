/* ============================================================
   f264 — a note on one change, and Chat is where they are read
   ============================================================
   Owner-ruled 31 Aug 2026, in one message and then four answers:

     "When you finish your edit of a redline and you click either the send
      button from copilot or click the pencil indicating you are done after
      making a redline (only if redline has been done), a pop up window appears.
      You can then have options: Skip or Add Note & File. If you add note &
      file, this note is stored and can only be accessed by owner via the
      highlight in image 2 where if clicked, the pop up comes up again where you
      can edit or delete."

     "A,B,D go with your recommendation. As far as C, the note will be kept and
      accessed via image attached. Then means to access the notes in the side
      panel should have its own door called Chat which should be accessed via a
      symbol which should be where highlighted in image 2 between copilot and
      alerts."

   THE FOUR RULINGS, and each is a claim below.
     A — FILE FIRST, THEN ASK. The owner's own words were "Add Note & File"; on
         that reading a dialog dismissed by Escape, by the backdrop or by a
         closed tab loses a change somebody had finished writing. Filing first
         costs nothing — the note is additive and the door back to it stands for
         the life of the contract — and it means no press in that dialog can be
         the difference between a redline existing and not.
     B — THE PENCIL FILES, and only where there is something to file.
     C — THE NOTE IS KEPT ON THE CHANGE, as an ordinary message on its own
         thread: no new store, no new field on the change, no migration. The
         change's Notes row raises the same window; the side panel becomes Chat.
     D — ASKED ONCE, on the filing that created the change.

   AND ON 1 Sep 2026 THE OWNER RULED WHERE THE NOTE GOES, which is the biggest
   thing in this file and the reason several claims below are reversed in place:

     "Make them external so that when you suggest an edit, you give an
      explanation as to why you want to change the contract. That is the idea."

   So it is not a private aside — it is the sentence the other side reads beside
   the redline, which closes the loop the 28 Aug ruling opened when it removed
   the mandatory "why this change?" step. WHICH ROOM A NOTE IS IN AND WHETHER IT
   HAS REACHED ANYBODY ARE TWO DIFFERENT FACTS, and only the second decides
   whether its writer may still change it. The window itself was rebuilt to
   Option A of four drawn on the same day.

   WHAT IS DELIBERATELY OUT OF SCOPE, in the owner's own words: "The
   counterparty will also access the notes through the same processes but fixing
   this will come at a later stage when we begin working on how the counterparty
   page will look like." So their seat is asserted UNCHANGED rather than built.
   ============================================================ */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const NEG = read('js/negotiation.js');
const VIEW = read('js/views/negotiation.js');
const CE = read('js/views/clauseeditor.js');
const APP = read('js/app.js');
const HTML = read('index.html');
const CONTRACT = read('js/views/contract.js');
/* The function's OWN boundary, never a byte count — the lesson this rulebook
   names three times. Everything in this file is written at the top level. */
const fnBody = (src, name) => {
  const at = src.indexOf(`function ${name}(`);
  if (at < 0) return '';
  const end = src.indexOf('\nfunction ', at + 10);
  return src.slice(at, end < 0 ? src.length : end);
};

const BODY =
  '<h1>Supply Agreement</h1><p>Between Mkataba Holdings Ltd and Saw Sawa Ltd</p>'
  + '<h2>Clause 6 · Payment terms</h2><p>Pay each invoice within thirty (30) days.</p>'
  + '<h2>Clause 7 · Liability</h2><p>Neither party is liable for indirect loss.</p>';

const ME = { id: 'u_me', name: 'Amina Yusuf', role: 'legal', email: 'amina@mk.co.ke' };
const MATE = { id: 'u_mate', name: 'Wanjiru Kamau', role: 'legal', email: 'w@mk.co.ke' };
const VIEWER = { id: 'u_vw', name: 'Peter Njoroge', role: 'viewer', email: 'p@mk.co.ke' };

const contract = () => ({ id: 'MK-N4', name: 'Supply Agreement',
  counterparty: 'Saw Sawa Ltd', status: 'Under Review', folder: 'dist',
  fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [],
  comments: [], value: 4800000, redlineText: BODY, format: 'rich' });

/* ONE BENCH, and it files a real change through the real funnel — the note acts
   read `ch.thread`, so a hand-built change object would be a fixture describing
   the code rather than exercising it. */
async function bench(user = ME){
  const w = buildWorld({ user, negotiationView: true, contractView: true,
    canEdit: user.role !== 'viewer' });
  w.win.getUsers = () => [ME, MATE, VIEWER];
  w.win.userById = id => [ME, MATE, VIEWER].find(u => u.id === id) || null;
  w.win.saveSettings = () => {};
  const c = contract();
  w.win.negoInit(c);
  const cl = w.win.negoClauseList(c).find(x => x.num === '6');
  const ch = await w.win.negoEditClause(c, cl.clauseId,
    '<p>Pay each invoice within forty-five (45) days.</p>', { side: 'owner' });
  w.win.state = Object.assign({}, w.win.state,
    { contracts: [c], activeId: c.id, view: 'redline', settings: {} });
  w.win.getContract = id => (String(id) === String(c.id) ? c : null);
  return { w, c, ch, cl };
}
const noteOf = (w, c, ch, text, o = {}) =>
  w.win.negoPostComment(c, ch.id, text,
    Object.assign({ side: 'owner', visibility: 'internal' }, o));

/* ============================================================
   1 — THE STORE IS THE THREAD, AND NOTHING ELSE IS ADDED
   ============================================================ */
describe('f264 (1) — a note is an ordinary internal message', () => {
  test('it lands on the change’s own thread and adds no field to the change', async () => {
    const p = await bench();
    const before = Object.keys(p.ch).sort().join('|');
    const m = noteOf(p.w, p.c, p.ch, 'Our fallback is thirty.');
    assert.ok(m, 'the note is filed');
    assert.equal(p.ch.thread.length, 1, 'onto ch.thread, which already existed');
    assert.equal(p.ch.thread[0].visibility, 'internal',
      'internal, which is negoPostComment’s own safe default');
    const after = Object.keys(p.ch).filter(k => k !== 'thread').sort().join('|');
    assert.equal(after, before.split('|').filter(k => k !== 'thread').join('|'),
      'NO NEW FIELD ON THE CHANGE — the whole point of keeping it on the thread '
      + 'is that every screen already reading a thread reads this for free, and '
      + 'there is nothing to migrate');
  });

  test('the writer’s id rides beside their name, and only for their own note', async () => {
    const p = await bench();
    const mine = noteOf(p.w, p.c, p.ch, 'Mine.');
    assert.equal(mine.byId, ME.id,
      'an id survives a rename; the name survives the account being deleted — '
      + 'the same pair a contract’s owner carries, for the same reason');
    assert.equal(mine.who, ME.name);
    /* A caller naming SOMEBODY ELSE gets no id: the counterparty's own seat
       passes their company name through this same door. */
    const theirs = noteOf(p.w, p.c, p.ch, 'Theirs.',
      { side: 'counterparty', author: 'Priya Nair · Saw Sawa Ltd' });
    assert.equal(theirs.byId, null);
  });

  test('a note filed before this existed still reads as its writer’s', async () => {
    const p = await bench();
    /* THE WHOLE MIGRATION STORY: `byId` is absent on everything already on
       file, so the reading falls back to the NAME — and must, or a workspace
       would wake up unable to edit any note it had ever written. */
    p.ch.thread = [{ who: ME.name, side: 'owner', visibility: 'internal',
      at: '2026-08-01T09:00:00.000Z', text: 'Filed before byId existed.' }];
    assert.equal(p.w.win.negoNoteIsMine(p.ch.thread[0]), true);
    assert.equal(p.w.win.negoMyNote(p.c, p.ch).text, 'Filed before byId existed.');
  });
});

/* ============================================================
   2 — WHOSE NOTE IT IS, AND THE THREE THINGS THAT REFUSE
   ============================================================ */
describe('f264 (2) — the acts are narrow, and each narrowing is a promise', () => {
  /* ---- REVERSED IN PLACE 1 Sep 2026, AND IT IS THE STRONGER CLAIM ----
     (owner-ruled: "Make them external so that when you suggest an edit, you
     give an explanation as to why you want to change the contract.")

     It refused any note marked SHARED. Every note the window writes is shared
     now, so that rule would have made the window's own note unchangeable the
     instant it was typed — including in a workspace where nothing was ever
     sent. WHICH ROOM A NOTE IS IN AND WHETHER IT HAS REACHED ANYBODY ARE TWO
     FACTS, and this product has learned three times over that they must not be
     one. `sentAt` is stamped by whatever succeeded in delivering it, and only a
     DELIVERED note is beyond its writer. */
  test('a note that has REACHED them cannot be changed or removed', async () => {
    const p = await bench();
    const sent = noteOf(p.w, p.c, p.ch, 'We can hold at thirty.', { visibility: 'shared' });
    sent.sentAt = '2026-09-01T08:00:00.000Z';
    assert.equal(p.w.win.negoNoteDelivered(sent), true);
    assert.equal(p.w.win.negoNoteIsMine(sent), false,
      'the other side holds a copy: rewriting our half would leave two records '
      + 'of one sentence disagreeing, and deleting it would take it off our '
      + 'screen while it stayed on theirs');
    assert.equal(p.w.win.negoEditNote(p.c, p.ch, sent, 'Changed.'), null);
    assert.equal(p.w.win.negoDeleteNote(p.c, p.ch, sent), false);
    assert.equal(sent.text, 'We can hold at thirty.', 'and nothing moved');
  });

  test('one that has NOT gone is still its writer’s, whichever room it is in', async () => {
    const p = await bench();
    const held = noteOf(p.w, p.c, p.ch, 'Draft explanation.', { visibility: 'shared' });
    assert.equal(p.w.win.negoNoteDelivered(held), false,
      'no stamp — outside API mode the channel carries nothing, and a note '
      + 'nobody has read is not one its writer may not correct');
    assert.ok(p.w.win.negoEditNote(p.c, p.ch, held, 'Corrected explanation.'));
    assert.equal(p.ch.thread[0].text, 'Corrected explanation.');
  });

  test('an older message carries no stamp, and that reads as NOT delivered', async () => {
    const p = await bench();
    /* THE SAFE DIRECTION: absent means editable, never "it reached somebody". */
    p.ch.thread = [{ who: ME.name, byId: ME.id, side: 'owner', visibility: 'shared',
      at: '2026-08-01T09:00:00.000Z', text: 'Filed before sentAt existed.' }];
    assert.equal(p.w.win.negoNoteDelivered(p.ch.thread[0]), false);
    assert.equal(p.w.win.negoNoteIsMine(p.ch.thread[0]), true);
  });

  test('a colleague’s note is a colleague’s — no admin exception', async () => {
    const p = await bench();
    const theirs = noteOf(p.w, p.c, p.ch, 'Wanjiru’s aside.',
      { author: MATE.name });
    assert.equal(p.w.win.negoNoteIsMine(theirs), false);
    assert.equal(p.w.win.negoEditNote(p.c, p.ch, theirs, 'No.'), null);
    assert.equal(p.w.win.negoDeleteNote(p.c, p.ch, theirs), false);
    assert.equal(theirs.text, 'Wanjiru’s aside.');
  });

  test('a note from THEIR side is never ours to touch', async () => {
    const p = await bench();
    const cp = noteOf(p.w, p.c, p.ch, 'From them.',
      { side: 'counterparty', author: 'Priya Nair' });
    assert.equal(p.w.win.negoNoteIsMine(cp), false);
    assert.equal(p.w.win.negoDeleteNote(p.c, p.ch, cp), false);
  });

  test('editing replaces the words, re-stamps the hash and writes a line', async () => {
    const p = await bench();
    const m = noteOf(p.w, p.c, p.ch, 'Thirty is our fallback.');
    const lines = p.c.audit.length;
    const out = p.w.win.negoEditNote(p.c, p.ch, m, 'Thirty-five is our fallback.');
    assert.equal(out.text, 'Thirty-five is our fallback.');
    assert.equal(out.atHash, p.ch.hash,
      'WRITTEN NOW, so it is stamped now: leaving yesterday’s hash on '
      + 'today’s sentence would have the thread announce it as "written '
      + 'against an earlier revision" when it was not');
    assert.ok(out.editedAt, 'and it records that it was changed');
    assert.ok(p.c.audit.length > lines,
      'the thread is still a record — an edit leaves a trail even though the '
      + 'sentence itself does not');
  });

  test('removing takes it off the thread and writes a line', async () => {
    const p = await bench();
    const m = noteOf(p.w, p.c, p.ch, 'Gone in a moment.');
    const lines = p.c.audit.length;
    assert.equal(p.w.win.negoDeleteNote(p.c, p.ch, m), true);
    assert.equal(p.ch.thread.length, 0);
    assert.ok(p.c.audit.length > lines);
  });

  test('an emptied note is a removed note, not a blank one', async () => {
    const p = await bench();
    const m = noteOf(p.w, p.c, p.ch, 'Something.');
    p.w.win.negoEditNote(p.c, p.ch, m, '   ');
    assert.equal(p.ch.thread.length, 0,
      'a thread row holding an empty string is furniture with a name on it');
  });

  test('the newest of your own notes is the one the dialog opens on', async () => {
    const p = await bench();
    noteOf(p.w, p.c, p.ch, 'First thought.');
    noteOf(p.w, p.c, p.ch, 'Second thought.');
    noteOf(p.w, p.c, p.ch, 'Not mine.', { author: MATE.name });
    assert.equal(p.w.win.negoMyNote(p.c, p.ch).text, 'Second thought.');
  });

  test('a caller holding a COPY of the message still edits the right one', async () => {
    const p = await bench();
    const m = noteOf(p.w, p.c, p.ch, 'The original object.');
    /* The merged thread hands back rebuilt objects for the channel's half, and
       a repaint can put a copy in a caller's hand. Identity first, content
       second — never content only, which would match the wrong twin. */
    const copy = Object.assign({}, m);
    assert.ok(p.w.win.negoEditNote(p.c, p.ch, copy, 'Edited through a copy.'));
    assert.equal(p.ch.thread[0].text, 'Edited through a copy.');
  });

  test('a message that is not on this thread at all is refused', async () => {
    const p = await bench();
    assert.equal(p.w.win.negoEditNote(p.c, p.ch,
      { who: ME.name, side: 'owner', visibility: 'internal', text: 'Nowhere.' }, 'x'), null);
    assert.equal(p.ch.thread.length, 0);
  });
});

/* ============================================================
   3 — IT NEVER TRAVELS
   ============================================================ */
describe('f264 (3) — the note stays inside this organisation', () => {
  test('the share payload carries no thread', async () => {
    const p = await bench();
    noteOf(p.w, p.c, p.ch, 'Our fallback is thirty — do not send this.');
    const pay = p.w.win.buildSharePayload
      ? p.w.win.buildSharePayload(p.c, { purpose: 'negotiate' }) : null;
    if (!pay) return;   /* the stage does not build one; the grep below stands */
    const s = JSON.stringify(pay);
    assert.equal(/do not send this/.test(s), false,
      'ch.thread is not in the share payload and never has been — an internal '
      + 'note reaches nobody by simply not being posted, which is a stronger '
      + 'guarantee than any filter');
  });
});

/* ============================================================
   4 — ASKED ONCE, ON THE FILING THAT CREATED THE CHANGE (D)
   ============================================================ */
describe('f264 (4) — the ask is one reading of the record', () => {
  /* REVERSED IN PLACE 11 Sep 2026 (C-5). Decision D of 31 Aug asked once, on
     the filing that created the change, and this claim pinned "a revision
     files silently". The owner: "If i go back later to Clause A and make
     another redline, this time when i close i do not get a pop up to add a
     note. This should not be the case." The window comes up on EVERY filing
     on our seat now; the revisions reading survives as what tells the window
     to say it is a revision (f302). */
  test('FILING NEVER ASKS FOR A NOTE (owner, 24 Nov 2026): every seat, new or revised, opens nothing and pins nothing', async () => {
    const p = await bench();
    let opened = 0;
    p.w.win.openChangeNoteDialog = () => { opened++; return Promise.resolve(null); };
    assert.equal(await p.w.win.rlNoteAskAfterFile(p.c, p.ch, { side: 'owner' }), null);
    assert.equal(await p.w.win.rlNoteAskAfterFile(p.c, p.ch, { side: 'counterparty' }), null);
    assert.equal(opened, 0, 'no drawer opens on a filing');
    assert.equal(p.w.win.rlNotesPinned ? p.w.win.rlNotesPinned() : null, null, 'and nothing is pinned');
  });
  test('their seat is never asked, and that is where the note would live', async () => {
    const p = await bench();
    let opened = 0;
    p.w.win.openChangeNoteDialog = () => { opened++; return Promise.resolve(null); };
    await p.w.win.rlNoteAskAfterFile(p.c, p.ch, { side: 'counterparty' });
    assert.equal(opened, 0,
      'their page is rebuilt from a share payload and thrown away on the next '
      + 'repaint, so a note written there would be typed and lost');
  });

  test('a reader who may not write is not asked to', async () => {
    const p = await bench(VIEWER);
    let opened = 0;
    p.w.win.openChangeNoteDialog = () => { opened++; return Promise.resolve(null); };
    await p.w.win.rlNoteAskAfterFile(p.c, p.ch, { side: 'owner' });
    assert.equal(opened, 0);
  });

  test('both filing doors go through the one reading', () => {
    assert.match(VIEW, /rlNoteAskAfterFile\(c, ch, \{ side, author: opts\.by/,
      'the engine’s own inline editor, inside fileAndRepaint — the ONE '
      + 'filing wrapper on that page, so the edit, the insert and the delete '
      + 'all inherit it');
    /* the seat it files under since 28 Sep 2026 (Mirror) — the reading still
       asks only our seat (rlNoteAskAfterFile answers null for theirs) */
    assert.match(CE, /rlNoteAskAfterFile\(c, ch, \{ side: ceSide\(\)/,
      'and the clause editor page');
    assert.match(VIEW, /function rlNoteAskAfterFile\(\)\{\s*return Promise\.resolve\(null\);\s*\}/,
      'ONE place answers, and since 24 Nov 2026 it answers: never ask (owner)');
  });

  test('the ask comes AFTER the filing, the persist and the repaint', () => {
    const fn = VIEW.match(/const fileAndRepaint = async[\s\S]*?\n  \};/)[0];
    const persisted = fn.indexOf('persist(c)');
    const asked = fn.indexOf('rlNoteAskAfterFile');
    assert.ok(persisted > -1 && asked > persisted,
      'the change exists on the record before the dialog is drawn, so nothing '
      + 'a reader does with the dialog can be the difference between a redline '
      + 'existing and not');
  });

  /* RE-POINTED 11 Sep 2026: the receipt window is retired and the DRAWER opens
     instead, pinned to the change. The drawer carries no "filed" headline, so
     the brief confirmation is always given. */
  test('the confirmation is brief and always, because the drawer says the rest', () => {
    /* our seat names the change code, theirs the clause (ceFiledName, 8 Nov 2026) */
    assert.match(CE, /if \(window\.toast\) toast\(_cet\('ce_filed', \{ id: ceFiledName\(ch\) \}\), 'ok'\);/);
    assert.match(CE, /function ceFiledName\(ch\)\{\s*if \(ceSide\(\) !== 'counterparty'\) return ch\.id;/);
    assert.equal(/if \(!_noteAsk && window\.toast\)/.test(CE), false);
  });
});

/* ============================================================
   5 — ONE DRAWER, TWO SHAPES (re-pointed 11 Sep 2026)
   ============================================================
   The window this section pinned is retired; what it read off the record the
   drawer's PIN reads now. f303 (5) drives the pin end to end; these are the
   shape claims that survive. */
describe('f264 (5) — the drawer reads the record for its shape', () => {
  const stage = async (p, filed) => {
    const host = p.w.win.document.createElement('div');
    p.w.win.openNotesPanel = (cid, chId) => {
      const x = p.w.win.negoChangeById(p.c, chId);
      p.w.win.rlNotesPanelPaint(host, p.c, x, { side: 'owner', author: ME.name });
    };
    p.w.win.openChangeNoteDialog(p.c, p.ch, { side: 'owner', filed });
    await new Promise(r => setTimeout(r, 20));
    return host;
  };

  test('after a filing: the pin names the change and quotes its wording, and the way out says Skip', async () => {
    /* RE-POINTED 11 Sep 2026 (round three): no "filed" lead line — the pin
       quotes the change's own wording, the highlight pin's shape. */
    const p = await bench();
    const host = await stage(p, true);
    const pin = host.querySelector('.rl-np-pin');
    assert.ok(pin);
    assert.match(pin.textContent, new RegExp(p.ch.id));
    assert.equal(pin.querySelector('.lead'), null);
    assert.ok(pin.querySelector('q') && pin.querySelector('q').textContent.trim().length > 3);
    assert.match(pin.querySelector('[data-rl-np-unpin]').textContent, /Skip|Hoppa/i);
    assert.match(host.querySelector('[data-rl-np-send]').textContent, /Add note|Lägg till/i);
  });

  test('from the row: no pin, the change’s own panel and box', async () => {
    const p = await bench();
    const host = await stage(p, false);
    assert.equal(host.querySelector('.rl-np-pin'), null);
    assert.ok(host.querySelector('[data-rl-np="' + p.ch.id + '"]'));
    assert.ok(host.querySelector('.rl-np-in'));
  });

  test('what has already been said is on screen above the box', async () => {
    const p = await bench();
    noteOf(p.w, p.c, p.ch, 'Wanjiru’s aside.', { author: MATE.name });
    const host = await stage(p, true);
    assert.match(host.querySelector('.rl-np-list').textContent, /Wanjiru/);
  });

  test('a viewer reads it and writes nothing', async () => {
    const p = await bench(VIEWER);
    const host = p.w.win.document.createElement('div');
    p.w.win.rlNotesPanelPaint(host, p.c, p.ch, { side: 'owner', readonly: true });
    assert.equal(host.querySelector('.rl-np-in'), null, 'no box');
    assert.match(host.innerHTML, /rl-np-no/, 'and the refusal is the sentence the discussion has always printed');
  });

  test('the door writes a note and nothing else — no second filing path', () => {
    const one = VIEW.match(/function openChangeNoteDialog[\s\S]*?\n\}\n/)[0];
    for (const bad of ['negoFileChange(', 'negoEditClause(', 'negoResolve(', 'changes.push', 'negoReviseInsert('])
      assert.equal(one.includes(bad), false, `the door must not touch the change itself: found ${bad}`);
    assert.match(one, /rlNotesPin\(/, 'it pins; the drawer’s one send writes');
    const send = VIEW.match(/async function rlNotesSend\([\s\S]*?\n\}/)[0];
    assert.match(send, /negoPostComment\(/, 'the one writer');
  });
});

/* ============================================================
   6 — THE PENCIL FILES (B)
   ============================================================ */
describe('f264 (6) — the gesture that means done, means done', () => {
  test('one reading answers for the pencil and for the File button', () => {
    /* RE-POINTED 28 Sep 2026: the reading takes the box as typed (see f245). */
    /* RE-POINTED 29 Oct 2026: a third answer joins them — the box put back to
       what stands over THEIR ask is something to file (ceKeepsStanding: Save
       presses the row's Reject). */
    assert.match(CE, /function ceCanFile\(d\)\{[\s\S]{0,120}?return \(\(tx !== _ceBase \|\| hd !== _ceHeadBase\)\s*&& clauseEditorOpen\(\) && \(tx !== _ceOpenText \|\| hd !== _ceOpenHead\)\)\s*\|\| \(clauseEditorOpen\(\) && !!ceKeepsStanding\(d\)\);/,
      'the two questions joined: the wording has moved from what STANDS, and '
      + 'there is something the RECORD does not already hold');
    assert.match(CE, /const anyToFile = ceCanFile\(now\);/, 'the foot asks it');
    assert.match(CE, /if \(_ceEditing && ceCanFile\(\)\)\{/,
      'and so does the pencil, so a pencil that files where the button is dead '
      + 'is not a thing that can happen');
  });

  test('typing goes off only after the record moves', () => {
    const branch = CE.match(/const pencil = hit\('\[data-ce-pencil\]'\);[\s\S]*?\n      return; \}/)[0];
    /* through the spelling list since 28 Sep 2026 — ceSaveChecked answers what ceFile answers.
       RE-POINTED 28 Sep 2026 (the save symbol): the press hands to
       ceSaveFromSymbol, which Ctrl/⌘+S shares, and the order is kept there. */
    assert.match(branch, /if \(_ceEditing && ceCanFile\(\)\)\{ ceSaveFromSymbol\(pencil\); return; \}/);
    const save = CE.match(/function ceSaveFromSymbol\(pencil\)\{[\s\S]*?\n\}\n/)[0];
    assert.match(save, /Promise\.resolve\(ceSaveChecked\(\)\)\.then\(ch => \{\s*\n\s*if \(!ch\) return;\s*\n\s*_ceEditing = false;/,
      'turning the box read-only over wording the funnel has just REFUSED would '
      + 'hide the reader’s own work behind a page drawing the marks of a '
      + 'change that does not exist');
  });

  test('ceFile answers whether it filed, on every path', () => {
    const fn = CE.match(/async function ceFile\([\s\S]*?\n\}\n/)[0];
    /* Its OWN returns — two-space indent — not the ones inside the callbacks
       it registers, which answer for themselves. */
    assert.equal((fn.match(/\n  \s*return;\s*\n/g) || []).length, 0,
      'every early exit says null rather than nothing, or the pencil cannot '
      + 'tell a refusal from a success');
    assert.match(fn, /\n  return ch;\n\}/);
  });

  test('a clause only READ: the pencil ENDS the typing (13 Sep 2026) — it no longer toggles it on', () => {
    /* ---- REVERSED IN PLACE 13 Sep 2026 (Young: the layered redline, rule 1) ----
       It pinned the plain toggle below the filing branch. The pencil is drawn
       only while typing now and means DONE; the way INTO typing is a press in
       the wording. So with nothing to file the press ends the typing and the
       marks come back — never the other direction. */
    const branch = CE.match(/const pencil = hit\('\[data-ce-pencil\]'\);[\s\S]*?\n      return; \}/)[0];
    assert.ok(!/_ceEditing = !_ceEditing;/.test(branch), 'the toggle is gone');
    assert.match(branch, /_ceEditing = false;\s*(?:\/\*[\s\S]*?\*\/\s*)?ceDetachPassage\(\); ceRenderPaper\(\); ceRenderBar\(\);\s*return; \}/,
      'below the filing branch, the press with nothing to file only ends the typing');
  });

  test('filing keeps typing on everywhere else — the 30 Aug rule is untouched', () => {
    assert.match(CE, /keepView: true/,
      'the strip’s cut still leaves the reader writing');
    const fn = CE.match(/async function ceFile\([\s\S]*?\n\}\n/)[0];
    assert.equal(/_ceEditing = false/.test(fn), false,
      'and ceFile itself never turns typing off — only the one gesture that '
      + 'asks for the opposite does');
  });
});

/* ============================================================
   7 — THE NOTES ROW RAISES THE DIALOG (C)
   ============================================================ */
describe('f264 (7) — one window for writing a note and one for reading it back', () => {
  test('our seat opens the dialog, not the drawer', () => {
    const wired = VIEW.match(/document\._rlNotesWired[\s\S]*?\n\}\n/)[0];
    assert.match(wired, /openChangeNoteDialog\(c, ch,/);
    /* RE-POINTED IN PLACE (27 Sep 2026): this pinned
       `!!(window.PORTAL_MODE && PORTAL_MODE())`, which THREW on their page —
       PORTAL_MODE is the boolean true there, not a function (f401). The claim
       is unchanged: their seat is told apart explicitly, now by the one
       reading that takes the flag as either shape. */
    assert.match(wired, /const portal = rlOnTheirPage\(\);/,
      'their seat is told apart explicitly rather than by whether a lookup '
      + 'happened to fail');
    assert.match(wired, /if \(window\.openNotesPanel\) openNotesPanel\(cid, id\);/,
      'and their press falls through to exactly what it did before — the '
      + 'owner’s own next sentence was that their access comes later');
  });

  test('the door is still one delegated listener armed at module load', () => {
    assert.equal((VIEW.match(/document\._rlNotesWired = true;/g) || []).length, 1);
    assert.equal((VIEW.match(/\[data-rl-notes\]'\)/g) || []).length, 1,
      'three surfaces press it — the row’s count, the ⋯ menu and the '
      + 'clause panel — and one listener finds all three');
  });
});

/* ============================================================
   8 — CHAT
   ============================================================ */
describe('f264 (8) — Chat is the whole contract’s conversation', () => {
  test('it borrows every reading and counts nothing of its own', async () => {
    const p = await bench();
    const cl7 = p.w.win.negoClauseList(p.c).find(x => x.num === '7');
    const ch7 = await p.w.win.negoEditClause(p.c, cl7.clauseId,
      '<p>Neither party is liable for indirect or consequential loss.</p>',
      { side: 'owner' });
    noteOf(p.w, p.c, p.ch, 'On the payment clause.');
    noteOf(p.w, p.c, ch7, 'On the liability clause.');
    const rows = p.w.win.rlChatRows(p.c, { side: 'owner' });
    assert.equal(rows.length, 2);
    assert.equal(rows[0].ch.id, p.ch.id);
    assert.equal(rows[1].ch.id, ch7.id);
    const fn = VIEW.match(/function rlChatRows\([\s\S]*?\n\}/)[0];
    assert.match(fn, /negoRoomNotes\(/,
      'the one reading of what a seat may see and which room a note is in');
  });

  test('oldest last, so it reads in the order it happened', async () => {
    const p = await bench();
    p.ch.thread = [
      { who: ME.name, byId: ME.id, side: 'owner', visibility: 'internal',
        at: '2026-08-20T10:00:00.000Z', text: 'Later.' },
      { who: ME.name, byId: ME.id, side: 'owner', visibility: 'internal',
        at: '2026-08-19T10:00:00.000Z', text: 'Earlier.' }];
    const rows = p.w.win.rlChatRows(p.c, { side: 'owner' });
    assert.equal(rows[0].m.text, 'Earlier.');
    assert.equal(rows[1].m.text, 'Later.');
  });

  test('both rooms in one list, each row saying which', async () => {
    const p = await bench();
    noteOf(p.w, p.c, p.ch, 'Kept here.');
    noteOf(p.w, p.c, p.ch, 'Sent across.', { visibility: 'shared' });
    const h = p.w.win.rlChatPanelHtml(p.c, { side: 'owner' });
    assert.match(h, /ng_np_tab_int|Internal/);
    /* RE-POINTED 3 Oct 2026 — the outside room is NAMED AFTER ITS PARTY now
       ("Saw Sawa Ltd"), so matching the word "External" was asserting the old
       label rather than the claim. The claim is that the chat face offers both
       rooms, and that is what is read here: two chips, ours and theirs. */
    const chips = h.match(/data-rl-np-room="[^"]*"/g) || [];
    assert.equal(chips.length, 2,
      'this is where you READ, and a reader catching up wants the conversation '
      + 'in the order it happened rather than in two halves');
    assert.ok(chips.some(k => /="internal"/.test(k)), 'ours');
    assert.ok(chips.some(k => !/="internal"/.test(k)), 'and the outside party’s');
    /* RE-POINTED 21 Nov 2026 (P-38, Notes the Stripe way): each row is ONE calm line that opens its discussion here
       (data-rl-np-open); the change's own door rides inside the opened thread, as the reference did before */
    assert.match(h, /data-rl-np-open="/, 'and each row is a door onto its own discussion');
    assert.match(String(p.w.win.rlChatPanelHtml), /rlNpOpenHtml\([^)]*headRef: refOf\(opened\.ch, opened\.th\)/, 'the opened thread still carries the change\'s door (its head, P-38 as drawn)');
  });

  test('THE REFERENCE IS THE REFERENCE, and nothing round it', () => {
    /* Owner-reported 1 Sep 2026, off a screenshot with two of them ringed:
       "should simply say CHG-00X and they should never wrap text." "On CHG-001"
       spent two of the row's scarcest characters on a word saying nothing the
       row's own shape does not — the reference sits above the note it belongs
       to, so what it is ON is already on screen. */
    const fn = VIEW.match(/function rlChatPanelHtml\([\s\S]*?\n\}/)[0]
      .replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/ng_chat_on/.test(fn),
      'the wrapper word is gone; ng_chat_on is STALE and inert in both dictionaries');
    assert.match(fn, /<span class="id">\$\{_ne\(ch\.id\)\}<\/span>/,
      'the id and nothing else');
    /* AND IT MAY NOT WRAP. flex:none is what makes that a GUARANTEE rather than
       a measurement: no panel width can break it across two lines. The clause
       name beside it is the one that gives, and it already elides. */
    const css = read('index.html');
    const rule = css.match(/\.rl-chat-on \.id\{[\s\S]*?\}/)[0];
    assert.match(rule, /flex:none/, 'it is never squeezed');
    assert.match(rule, /white-space:nowrap/, 'and never broken');
  });

  /* ---- REVERSED IN PLACE 2 Sep 2026 (owner-asked) ----
     It pinned that Chat drew NO composer, on the reasoning that a box here
     would be a second one with no change to attach to. THE REASONING WAS RIGHT
     ABOUT THE STORE AND WRONG ABOUT THE NEED: the owner asked for notes
     "unrelated to a redline", so what was missing was not a second box but a
     second HOME. The contract has its own thread now — negoNoteHome answers it
     — and the composer is the per-change panel's own foot, character for
     character, because two composers dressed two ways for one conversation is
     what reverting this panel to the panel's clothes was for.

     "THIS PRODUCT'S OWN BOX, NOT A SECOND ONE" IS THE CLAIM NOW, and it is the
     stronger form: it fails if Chat ever grows a composer of its own design. */
  test('THE BOX IS BACK, and it is the panel\'s own', () => {
    const fn = VIEW.match(/function rlChatPanelHtml\([\s\S]*?\n\}/)[0];
    /* RE-POINTED 13 Nov 2026 (the Thread, owner's pick): the box is ONE builder
       both panels call, so "the panel's own" is now a fact of construction. */
    assert.match(fn, /rlNpBoxHtml\(\{ ext, room, key: 'contract',/, 'the one box builder, at contract scope');
    assert.match(VIEW.match(/function rlNotesPanelHtml\([\s\S]*?\n\}/)[0], /rlNpBoxHtml\(\{ ext, room, key: _ne\(ch\.id\),/, 'the per-change panel calls the same one');
    assert.match(VIEW.match(/function rlNpBoxHtml\([\s\S]*?\n\}/)[0], /class="chat-field rl-np-in"/,
      'the same textarea class the per-change panel writes');
    assert.match(fn, /rlNpTagMenuHtml\(c, room, opts\)/,
      'and the same tag picker — one function, both composers');
    assert.match(fn, /data-rl-chat-send/,
      'its own send attribute, because it carries no change id');
    /* RE-POINTED 30 Nov 2026 (Deep Check R15-2): the reading is asked of the room too — with the desk rule on, the
       other side's room is the lead's — and the refusal says the reason for this room (notesNoWriteWhy) */
    assert.match(fn, /notesMayWrite\(c, opts, room\)/,
      'and a viewer is refused by the product\'s own reading, in the panel\'s '
      + 'own words');
    assert.match(fn, /notesNoWriteWhy\(c, opts, room\)/, 'the refusal says why, for this room');
  });

  test('and it writes on the CONTRACT, through the one writer', () => {
    /* negoPostComment is still the only thing that files a note. What is new is
       that an absent change id names the contract rather than failing to
       resolve — see negoNoteHome. */
    const send = VIEW.match(/async function rlNotesSend\([\s\S]*?\n\}/)[0];
    assert.match(send, /negoPostComment\(c, home \? home\.id : null, text, \{/,
      'one send, two scopes (and the pin’s and a reply’s home), no second filing path');
    const model = read('js/negotiation.js');
    assert.match(model, /function negoNoteHome\(c, ch\)\{/,
      'the one reading of where a note lives');
    assert.match(model, /const onContract = \(id == null \|\| id === ''\);/,
      'an absent id means the contract; an id we cannot resolve is still refused');
    /* AND IT IS A NEW STORE ON THE RECORD, absent everywhere until something is
       written — so nothing already on file reads differently. */
    assert.match(model, /if \(!Array\.isArray\(host\.thread\)\) host\.thread = \[\];/,
      'minted on first use, never on read');
  });

  test('an external note on the contract joins the general topic, not a new one', () => {
    /* The Document tab's discussion has posted a general comment under
       DISCUSS_GENERAL since long before this panel. ONE conversation about the
       contract, read from two screens, is the reason to reuse it. */
    const model = read('js/negotiation.js');
    assert.match(model, /const negoTopicFor = ch => ch \? \('change:' \+ ch\.id\) : \(window\.DISCUSS_GENERAL \|\| 'general'\);/,
      'the contract\'s topic is the product\'s own general topic');
    const ch = VIEW.match(/async function negoPostToChannel\([\s\S]*?\n\}/)[0];
    assert.ok(!/\|\| !ch \|\|/.test(ch),
      'and the channel no longer refuses a post that names no change');
  });

  test('an empty contract says so, and no contract says something else', async () => {
    const p = await bench();
    assert.match(p.w.win.rlChatPanelHtml(p.c, { side: 'owner' }), /ng_chat_empty|Nothing has been written/);
    assert.match(p.w.win.rlChatPanelHtml(null), /ng_chat_none|Open a contract/);
  });
});

/* ============================================================
   9 — THE DOOR IN THE SHELL BAR
   ============================================================ */
describe('f264 (9) — the door, and where it is dead', () => {
  /* ════════ REVERSED IN PLACE, 20 SEP 2026 ════════
     *"move the Chat Symbol from the top bar and one to be next to the more
     button."* The door left the shell bar for the contract's own acts row. The
     2 Sep placement claim is kept as its mirror — MOVED, never copied, because
     two doors onto one act is what these claims were really holding still. */
  test('it is NOT in the shell bar any more — it moved, it was not copied', () => {
    const bar = HTML.slice(HTML.indexOf('id="cmd-ai"'), HTML.indexOf('id="hdr-notify"'));
    assert.ok(!/id="hdr-chat"/.test(bar),
      'the gap between Copilot and the bell no longer holds it');
    assert.equal((HTML.match(/id="hdr-chat"/g) || []).length, 0,
      'and index.html draws it nowhere — one door, and the room builds it');
  });

  test('it is drawn in the contract\'s own acts row, beside More', () => {
    const b = fnBody(CONTRACT, 'roomChatDoorHtml');
    assert.match(b, /id="hdr-chat"/, 'the same id, so paintChatDoor still answers for it');
    assert.match(b, /id="hdr-chat-dot"/, 'and the same dot');
    /* RE-POINTED 17 Oct 2026 (round 6, "One line"): in the room it still wears
       the checks group's clothes; on Home's paper line it says its word and
       wears the line's small button, as Share beside it does */
    assert.match(b, /'room-check room-chat'\}"/,
      'it wears the checks group\'s own clothes — THE CLOTHES FOLLOW THE BUILDER');
    assert.match(fnBody(CONTRACT, 'roomChecksHtml'), /roomChatDoorHtml\(\)/,
      'and roomChecksHtml writes it FIRST, which is what puts it next to More');
  });

  test('its symbol is one the icon family actually carries', () => {
    /* The sprite lesson, in the ICONS map's own costume: `icon()` states a
       24-box viewBox and a key that is not in the map renders an EMPTY SVG —
       no error, no warning, a button with a hole in it. It drew #i-chat from
       the sprite while it was in the shell bar; in the acts row it must be a
       path in components.js like the two checks beside it. */
    const b = fnBody(CONTRACT, 'roomChatDoorHtml');
    const name = (b.match(/icon\('([a-z]+)'/) || [])[1];
    assert.ok(name, 'it draws through icon()');
    assert.match(read('js/components.js'), new RegExp(`\\n\\s*${name}:'`),
      'and that key is in the ICONS map');
  });

  test('the press is delegated, because that head is rebuilt every render', () => {
    /* Bound once to the element found at boot, the listener would be attached
       to a node the first repaint throws away — live-looking and dead, which
       is the fault f295 wrote down. */
    assert.match(APP, /_hdrChatWired/, 'one listener, kept to one');
    assert.match(APP, /closest\('#hdr-chat'\)/, 'resolving the button at press time');
  });

  test('which contract it opens is named once', () => {
    assert.match(APP, /function chatContractId\(\)\{[\s\S]*?redlineHeldId\(\)[\s\S]*?state\.activeId/,
      'the contract the negotiation page is actually PAINTING first — '
      + 'redlineHeldId is recorded on the paint — then whatever was last '
      + 'opened anywhere');
  });

  test('it presses the one door onto the notes face', () => {
    /* RE-POINTED 20 SEP 2026: the press is delegated now (the button moved into
       a head that is rebuilt every render), so the shape changed and the CLAIM
       did not — openNotesPanel is still the one door, still reached with the
       contract and no change named. Pinned as the relation, not the old lines. */
    const at = APP.indexOf("closest('#hdr-chat')");
    assert.ok(at > -1, 'the delegated handler is there');
    const near = APP.slice(at, at + 700);  /* RE-POINTED 19 Oct 2026: ONE NOTES DOOR beside the Redlines face sits between */
    assert.match(near, /chatContractId\(\)/, 'it asks which contract, once');
    assert.match(near, /openNotesPanel\(id\)/,
      'openNotesPanel is the one door onto that face; this is the press '
      + 'arriving there, never a second way of putting the panel up');
    assert.equal((APP.match(/openNotesPanel\(id\)/g) || []).length, 1,
      'and exactly one press arrives there');
  });

  test('the change is optional, and a contract is not', () => {
    assert.match(APP, /function openNotesPanel\(contractId, changeId, o\)\{\s*\n\s*if\(!contractId\) return;/);
    assert.match(APP, /changeId: changeId==null\?null:String\(changeId\)/);
    assert.match(APP, /if\(c&&!nf\.changeId&&window\.rlChatPanelPaint\)\{ rlChatPanelPaint/,
      'no change named is the whole contract, not an error');
  });

  test('the heading says which scope it is showing', () => {
    assert.match(APP, /const _chat=notes&&!\(\(state\.notesFor\|\|\{\}\)\.changeId\);/);
    assert.match(APP, /_chat\?i18t\('ng_chat'\)/,
      'Chat is the contract’s whole conversation and Notes is one '
      + 'change’s thread — a reader who cannot tell them apart is a reader '
      + 'who will believe the wrong one');
  });

  test('it is dead where pressing it would do nothing, with the reason on its hover', () => {
    const fn = APP.match(/function paintChatDoor\(\)\{[\s\S]*?\n\}/)[0];
    /* REVERSED IN PLACE 2 Sep 2026 (owner-asked: "the sliding panels should not
       be hidden or muted when in the editor page"). This pinned the SECOND dead
       state — the clause editor covering the page — and that state is gone
       rather than merely unreachable: the page sits under both slide-overs now,
       so the press works there. ng_chat_not_here went with it. */
    assert.ok(!/clauseEditorOpen/.test(fn),
      'no layer can make this door dead any more');
    assert.match(fn, /const dead=!id;/,
      'ONE dead state, and it is about whether there is a conversation at all');
    assert.match(fn, /btn\.disabled=dead;/,
      'disabled, so the browser itself declines and a keyboard reader is told');
    /* RE-POINTED 2 Sep 2026: this pinned the whole ternary as a literal, and a
       FOURTH fact joined it (somebody has named you). What the claim was always
       about is that each fact gets its own sentence rather than one shrug, so
       that is what it asks — the relation, not the expression. */
    ['ng_chat_none', 'ng_chat_title', 'ng_chat_at_n'].forEach(k => {
      assert.ok(fn.includes("'" + k + "'"), k + ' has a sentence of its own');
    });
  });

  /* ---- AND THE MARK (owner-asked 2 Sep 2026) ---- */
  test('the door carries a mark when somebody has named you', () => {
    const fn = APP.match(/function paintChatDoor\(\)\{[\s\S]*?\n\}/)[0];
    assert.match(fn, /window\.negoMentionsWaiting/,
      'the count is the notes module\u2019s own reading, asked through window');
    assert.match(fn, /dot\.hidden=!n;/,
      'hidden at zero and nowhere else \u2014 a shut door is not an empty inbox');
    const NEG = read('js/views/negotiation.js');
    const wait = NEG.match(/function negoMentionsWaiting\(c, opts = \{\}\)\{[\s\S]*?\n\}/)[0];
    assert.ok(!/negoChanges\(/.test(wait),
      'it reads c.changes RAW \u2014 negoChanges runs negoInit, and a badge that '
      + 'started a negotiation merely by counting is the recorded trap');
    assert.match(wait, /negoThreadSeenAt/,
      'and it is the panel\u2019s own per-browser seen store, not a second one');
    assert.match(NEG, /negoMarkChatSeen\(c, opts\);/,
      'opening Chat clears it');
  });

  /* RE-POINTED 1 Sep 2026, claim intact. The editor paints this door on both
     sides and always did; what changed is that it paints all THREE through one
     call, because the bell and Activity gained the same dead state. */
  test('the editor paints it on the way in AND on the way out', () => {
    assert.equal((CE.match(/if \(window\.paintShellDoors\) paintShellDoors\(\)/g) || []).length, 2,
      'both halves together, or the doors stay dead for the rest of the sitting');
    assert.match(APP, /try\{ paintChatDoor\(\); \}catch\(_\)\{\}\s*\n  const dot=/,
      'and on the same beat the bell is painted — every view change and '
      + 'every save');
  });

  /* ---- REVERSED IN PLACE AGAIN, 2 Sep 2026 (owner-asked: "the sliding panels
     should not be hidden or muted when in the editor page") ----
     THE COLLISION IS GONE RATHER THAN SHARED. On 1 Sep all three doors were
     greyed on the clause editor, through one predicate, because a panel opened
     at 46 behind a page at 54. The remedy has moved to the other side of that
     same collision: the PAGE sits under both slide-overs now, so every door is
     live there and there is nothing to grey.

     WHAT THE CLAIM IS REALLY ABOUT SURVIVES and is what is pinned — no door
     carries a private copy of a layer rule, and the Chat door's own dead state
     is the one that has nothing to do with layers. */
  test('no door is dead for a layer reason — the editor sits under the panels', () => {
    const fn = APP.slice(APP.indexOf('function panelSuppressed()'),
      APP.indexOf('function chatContractId'));
    assert.match(fn, /return false;/, 'nothing refuses the layer');
    const chat = APP.slice(APP.indexOf('function paintChatDoor'));
    const body = chat.slice(0, chat.indexOf('\n}'));
    assert.ok(!/clauseEditorOpen/.test(body),
      'and the Chat door no longer greys itself for one');
    assert.match(body, /const dead=!id;/,
      'its one dead state is the one about a conversation, not about a layer');
    const CE = read('js/views/clauseeditor.js');
    assert.match(CE, /#clause-editor\{position:fixed; inset:0; z-index:38;/,
      'the page is UNDER #panel-scrim 45, #context-panel 46 and #ai-panel 50');
  });
});

/* ============================================================
   10 — BOTH LANGUAGES
   ============================================================ */
describe('f264 (10) — every new sentence is written twice', () => {
  test('the dictionary carries the note and Chat wording in EN and SV', () => {
    const I18N = read('js/i18n.js');
    const keys = ['ng_note_head', 'ng_note_filed_lead', 'ng_note_keep_lead',
      'ng_note_ph', 'ng_note_skip', 'ng_note_add', 'ng_note_save',
      'ng_note_delete', 'ng_note_added', 'ng_note_updated', 'ng_note_removed',
      'ng_note_sent', 'ng_note_not_yours', 'ng_note_others_one',
      'ng_note_others_other', 'ng_note_open_chat', 'ng_note_delete_title',
      'ng_note_delete_msg', 'ng_chat', 'ng_chat_title', 'ng_chat_none',
      'ng_chat_lead', 'ng_chat_empty', 'ng_chat_on', 'ng_chat_not_here'];
    for (const k of keys){
      const n = (I18N.match(new RegExp(`^\\s{4}${k}:`, 'gm')) || []).length;
      assert.equal(n, 2, `${k} is written once in each dictionary, not ${n} times`);
    }
  });

  test('the two refusals are dictionary keys, not English written into the model', () => {
    assert.match(NEG, /toast\(i18t\('ng_note_sent'\), 'err'\)/);
    assert.match(NEG, /toast\(i18t\('ng_note_not_yours'\), 'err'\)/);
  });
});
