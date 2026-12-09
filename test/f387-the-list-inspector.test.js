/* ============================================================
   F387 — THE LIST INSPECTOR (Young picked it by name, 26 Sep 2026, off the
   "Contract List Options" page, option 3, and asked for it on the Approvals &
   signing page as well)
   ============================================================
   A press on a row SELECTS it and a panel beside the list says what that
   contract is; opening takes a second press — the panel's button, Enter, a
   double-click — and the arrows move the selection. Built with the floor the
   drawing listed for all three options: names print "&", "29 live" above and
   "All 30" below, "Non-monetary", days left only inside 90 days, plain column
   names with one sort arrow, a quiet reference, quiet empty views, no empty
   groups, no Contracts views on Negotiations, one filled button per page.

   RED AT THE PARENT (486b7b0): 32 of 34, MEASURED in a worktree at that
   commit (2k and 3d were added after the first build and are also red at
   3cc28b1, their own parent). The two that pass are named: 5c is a [wall] (the Approvals page
   decides nothing, on both sides by design) and 5d a [control] (below the
   width line the old table and its row buttons are still there). 1b and 2i
   are the panel's own "reading must not write" and fail at the parent only
   because there was no panel to read — they are claims, not walls.

   A node stage has no layout, so its width reading answers "too narrow" and
   the register draws its full table exactly as every older test asserts. The
   panel's claims force the shape with insForce(true), which is the stage's
   own door onto it.
   ============================================================ */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');

const ROOT = path.join(__dirname, '..');
const read = rel => { try { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch (_) { return ''; } };
/* Code only — a claim that a name is (or is not) CALLED must not be satisfied
   by the prose in a comment. */
const code = s => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const INS = read('js/views/inspector.js');
const REG = read('js/views/register.js');
const AP = read('js/views/approvalsview.js');
const APP = read('js/app.js');
const I18N = read('js/i18n.js');
const DESK = read('js/desk.js');
const CT = read('js/views/contract.js');

const TODAY = new Date();
/* THE READER'S OWN CALENDAR DAY (re-pointed 27 Sep 2026, T1): this took the
   UTC day of a local date, so for part of every day the fixture sat one day
   off the product's own todayISO and "in 45 days" read "in 44". A local date
   is written from its local parts — the rulebook's "never toISOString() for
   today". */
const isoIn = d => { const x = new Date(TODAY.getTime()); x.setDate(x.getDate() + d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

function fixture(id, over = {}){
  return { id, name: `Agreement ${id}`, counterparty: 'Kalimo Sugar', template: 'RM',
    status: 'Under Review', folder: 'proc', fields: {}, metadata: {}, audit: [],
    rounds: [], versions: [], signatures: [], comments: [], value: 1200000,
    lastAction: '01 Jul 2026', ...over };
}
/* A world with the register (and the inspector it brings), Contracts seat. */
function world(list, opts = {}){
  const w = buildWorld({ negotiationView: !!opts.nego, contractView: !!opts.nego, registerView: true });
  const { win } = w;
  win.promptDialog = async () => '';
  const calls = [];
  if (opts.nego) list.forEach(c => win.negoInit(c));
  win.state = Object.assign({}, win.state, { contracts: list, activeId: null, view: opts.nego ? 'redline' : 'register' });
  win.getContract = id => list.find(c => c.id === id) || null;
  /* The owner's name is the product's own reading; the register's stage
     stands in only what it cannot load. */
  if (typeof win.contractOwnerName !== 'function') win.contractOwnerName = c => (c && c.owner && c.owner.name) || '';
  if (opts.nego) win.setView = v => { win.state.view = v; if (v === 'redline') win.renderRedline(); };
  win.selectContract = id => calls.push(['open', id]);
  win.openWorkspace = id => calls.push(['open', id]);
  win.openRedlineWorkbench = id => calls.push(['nego', id]);
  if (opts.money === false) win.canViewValues = () => false;
  if (opts.monetary) win.isMonetary = opts.monetary;
  if (typeof win.insForce === 'function') win.insForce(opts.ins === undefined ? null : opts.ins);
  return { w, win, list, calls, byId: id => list.find(c => c.id === id),
    $: sel => win.document.querySelector(sel),
    $$: sel => [...win.document.querySelectorAll(sel)] };
}
const evt = (win, type, init) => new win.Event(type, Object.assign({ bubbles: true, cancelable: true }, init || {}));
const key = (win, k) => new win.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });

/* ============================================================ */
describe('f387 (1) the panel file, and what it may and may not do', () => {
  test('1a the inspector is its own file and publishes its names', () => {
    assert.ok(INS.length > 1000, 'js/views/inspector.js is there');
    for (const n of ['insFits', 'insForce', 'insPick', 'insPaintPanel', 'insListWire', 'insMarkRow',
      'insPanelHtml', 'insFacts', 'insTable', 'insLatest', 'insMoveCellHtml', 'insWatchWidth'])
      assert.match(INS, new RegExp('Object\\.assign\\(window, \\{[\\s\\S]*\\b' + n + '\\b'), n + ' is published');
  });
  test('1b READING MUST NOT WRITE — no call that starts a negotiation, saves or spends', () => {
    const c = code(INS);
    assert.ok(c.length > 1000, 'the file is there to read');
    for (const bad of ['negoTimeline(', 'negoInit(', 'negoChanges(', 'negoPending(', 'negoClauseList(',
      'persist(', 'flushSaves(', 'api(', 'fetch(', 'logAudit('])
      assert.ok(!c.includes(bad), bad + ' is never called by the panel');
  });
  test('1c every section borrows a reading the product already makes', () => {
    const c = code(INS);
    for (const r of ['ktReadingsRows(', 'regEndsSay(', 'negoMoveSay(', 'deskWorkingDaysBetween(',
      'fmtMoneyShortOf(', 'regStreamName(', 'contractOwnerName(', 'negoUnsentAsks('])
      assert.ok(c.includes(r), r + ' is borrowed rather than re-counted');
    assert.ok(!/fmtMoneyShort\(c\.value\)/.test(c), 'one contract is never printed in the workspace currency');
  });
  test('1d the Overview and the panel read the five readings from ONE place', () => {
    assert.match(CT, /function ktReadingsRows\(c\)\{/, 'the counting is its own function');
    assert.match(CT, /function ktReadingsRowsHtml\(c\)\{[\s\S]{0,400}const rows=ktReadingsRows\(c\);/, 'and the Overview draws from it');
    assert.match(CT, /docFillable,ktDayDot,ktReadingsRows,/, 'published, so the panel reaches it across the module line');
  });
  test('1e the desk publishes its own working-day walk (the "past your standard" line asks it)', () => {
    assert.match(DESK, /deskWorkingDaysBetween: _dkWorkingDaysBetween,/);
  });
  test('1f the width line is measured, forced only by a stage', () => {
    const c = code(INS);
    assert.match(c, /const INS_MIN_W = 1040;/);
    assert.match(c, /return w >= INS_MIN_W;/);
    assert.match(c, /if \(_insForce !== null\) return _insForce;/);
    /* RE-POINTED 21 Oct 2026 (Part 8): the list head (js/views/listhead.js) is
       imported straight after the inspector, still before every page that draws it */
    assert.match(APP, /import '\.\/views\/inspector\.js';\s*\n\s*import '\.\/views\/listhead\.js';[^\n]*\n\s*import '\.\/views\/approvalsview\.js';/,
      'loaded before the pages that draw it');
  });
});

/* ============================================================ */
describe('f387 (2) the Contracts list in the inspector’s shape', () => {
  const list = () => [
    fixture('MK-1', { name: 'Digital & Influencer Campaign', counterparty: 'Alef Group', owner: { id: 'u1', name: 'Amina Otieno' },
      expiry: isoIn(45), audit: [
        { at: '2026-09-01T09:00:00.000Z', action: 'Created', detail: 'from a template', user: 'Amina' },
        { at: '2026-09-20T09:00:00.000Z', action: 'Edited', detail: 'the value', user: 'Amina' },
        { at: '2026-09-22T09:00:00.000Z', action: 'Shared', detail: 'with Aleph', user: 'Amina' },
        { at: '2026-09-24T09:00:00.000Z', action: 'Playbook', detail: 'checked', user: 'Amina' }] }),
    fixture('MK-2', { counterparty: 'Wamoko', expiry: isoIn(400) }),
    fixture('MK-3', { counterparty: 'Namvik', expiry: isoIn(-10), status: 'Signed' }),
  ];

  test('2a four columns — the reference, the counterparty over the agreement, the stage, the value', () => {
    const b = world(list(), { ins: true });
    b.win.renderRegister();
    const heads = b.$$('.reg-table thead th').map(t => t.textContent.replace(/[▲▼]/g, '').trim());
    assert.deepEqual(heads, ['Ref', 'Counterparty and agreement', 'Stage', 'Value']);
    assert.ok(b.$('.reg-body.is-ins #ins-panel'), 'the panel sits beside the list');
    assert.equal(b.$('[data-ins-page="register"]').getAttribute('data-ins'), '1', 'the page records its shape');
    assert.equal(b.$$('#reg-tbody [data-menu]').length, 0, 'the row menu moved to the panel');
  });

  test('2b the first row is chosen, marked, and named by the panel', () => {
    const b = world(list(), { ins: true });
    b.win.renderRegister();
    const sel = b.$('#reg-tbody tr.is-sel');
    assert.ok(sel, 'a row is selected on arrival');
    assert.equal(sel.getAttribute('data-row'), 'MK-1');
    assert.equal(sel.getAttribute('aria-current'), 'true');
    assert.equal(b.$('#ins-panel').getAttribute('data-ins-id'), 'MK-1');
    assert.match(b.$('#ins-panel .ins-cp').textContent, /Alef Group/);
    /* RE-POINTED 18 Oct 2026 (Jambo's panel, round 14 as drawn: "MK-0382 ·
       Master services agreement"): the agreement's name is the eyebrow's, beside
       the reference, no longer a sub line under the party */
    assert.match(b.$('#ins-panel .ins-eb').textContent, /· Digital & Influencer Campaign$/, 'an ampersand prints as one');
  });

  test('2c a press SELECTS and opens nothing; a double-click, Enter and the panel’s button open', () => {
    const b = world(list(), { ins: true });
    b.win.renderRegister();
    const row = id => b.$(`#reg-tbody tr[data-row="${id}"]`);
    row('MK-2').dispatchEvent(evt(b.win, 'click'));
    assert.equal(b.$('#ins-panel').getAttribute('data-ins-id'), 'MK-2', 'the panel follows the press');
    assert.ok(row('MK-2').classList.contains('is-sel'));
    assert.ok(!row('MK-1').classList.contains('is-sel'), 'one row is selected at a time');
    assert.deepEqual(b.calls, [], 'a press opens nothing');
    row('MK-2').dispatchEvent(evt(b.win, 'dblclick'));
    assert.deepEqual(b.calls.pop(), ['open', 'MK-2'], 'a double-click opens the contract');
    row('MK-2').dispatchEvent(key(b.win, 'Enter'));
    assert.deepEqual(b.calls.pop(), ['open', 'MK-2'], 'Enter opens it');
    /* RE-POINTED 12 Oct 2026 (owner): the panel's own button is the Document door;
       15 Oct 2026 (owner): the Document door went, the Workspace door is it */
    b.$('#ins-panel [data-ins-act="door-ws"]').dispatchEvent(evt(b.win, 'click'));
    assert.deepEqual(b.calls.pop(), ['open', 'MK-2'], 'and so does the panel’s own button');
  });

  test('2d the arrows move the selection, and the panel with it', () => {
    const b = world(list(), { ins: true });
    b.win.renderRegister();
    b.$('#reg-tbody tr[data-row="MK-1"]').dispatchEvent(key(b.win, 'ArrowDown'));
    assert.equal(b.$('#ins-panel').getAttribute('data-ins-id'), 'MK-2');
    b.$('#reg-tbody tr[data-row="MK-2"]').dispatchEvent(key(b.win, 'End'));
    assert.equal(b.$('#ins-panel').getAttribute('data-ins-id'), 'MK-3');
    assert.deepEqual(b.calls, [], 'moving opens nothing');
  });

  test('2e the facts: value, owner, and the end of the term in words', () => {
    const b = world(list(), { ins: true });
    b.win.renderRegister();
    const fact = k => b.$(`#ins-panel [data-ins-fact="${k}"] dd`);
    assert.ok(fact('value'), 'the value is a fact');
    assert.match(fact('owner').textContent, /Amina Otieno/);
    assert.match(fact('ends').textContent, /in 45 days/, 'a near end says how near, in words');
    b.$('#reg-tbody tr[data-row="MK-2"]').dispatchEvent(evt(b.win, 'click'));
    assert.match(fact('ends').textContent, /months away/, 'a far one says months');
    b.$('#reg-tbody tr[data-row="MK-3"]').dispatchEvent(evt(b.win, 'click'));
    assert.match(fact('ends').textContent, /ended/, 'a passed one says so');
  });

  test('2f money only where the reader may see it — the fact is not drawn at all', () => {
    const b = world(list(), { ins: true, money: false });
    b.win.renderRegister();
    assert.equal(b.$('#ins-panel [data-ins-fact="value"]'), null);
  });

  /* RE-POINTED 9 Oct 2026 (SAP benchmark; the owner: "hati has more
     information which makes it seem to have clutter"): the list's panel draws
     the drawing's four facts and What Copilot read — the trail is the History
     tab's. The builder still reads the trail newest first where it is asked. */
  test('2g the panel draws the drawing\'s four facts and no Latest; the trail is still read newest first', () => {
    const b = world(list(), { ins: true });
    b.win.renderRegister();
    const facts = b.$$('#ins-panel .ins-facts [data-ins-fact]').map(x => x.getAttribute('data-ins-fact'));
    assert.deepEqual(facts, ['value', 'owner', 'stream', 'ends']);
    assert.equal(b.$('#ins-panel .ins-latest'), null, 'no Latest on the list\'s panel');
    const lines = b.win.insLatest(b.win.getContract('MK-1')) || [];
    assert.match(String((lines[0] || {}).t || (lines[0] || {}).text || lines[0] || ''), /Playbook/, 'newest first');
  });

  test('2h the panel’s ⋯ is the row menu, and a verb in it runs the row’s own act', () => {
    const b = world(list(), { ins: true });
    const done = [];
    /* End or pause is the one door since 15 Oct 2026 (owner picked "One question") */
    b.win.endOrPauseOpen = async (c) => { done.push([c.id, 'end']); return false; };
    b.win.endOrPauseOffered = () => true;   // this stage loads no js/core.js
    b.win.contractOnHold = () => false;
    b.win.renderRegister();
    const acts = b.$$('#ins-panel [data-ins-menu] [data-act]').map(x => x.getAttribute('data-act'));
    for (const k of ['share', 'end']) assert.ok(acts.includes(k), k + ' is in the panel’s menu');
    for (const k of ['archive', 'decline', 'hold']) assert.ok(!acts.includes(k), k + ' is an answer in End or pause, not its own row');
    /* 12 Oct 2026 (owner): Workspace is a door in the panel's own row now, so
       its ⋯ does not carry it twice (the row's menu still does) */
    assert.ok(!acts.includes('open'), 'Workspace is not repeated under ⋯');
    b.$('#ins-panel [data-ins-menu] [data-act="end"]').dispatchEvent(evt(b.win, 'click'));
    assert.deepEqual(done, [['MK-1', 'end']], 'the row menu’s own act, on the chosen contract');
  });

  test('2i looking at a contract never starts a negotiation on it', () => {
    const b = world(list(), { ins: true });
    b.win.renderRegister();
    for (const id of ['MK-2', 'MK-3']) b.$(`#reg-tbody tr[data-row="${id}"]`).dispatchEvent(evt(b.win, 'click'));
    assert.ok(b.list.every(c => !c.negotiation), 'no record gained a negotiation by being looked at');
  });

  test('2k Open negotiation is offered where the Document tab says Open Negotiate — a change is on it', () => {
    /* Opening a contract can leave an EMPTY negotiation on the record, and the
       Document tab calls that "Start negotiating" (wsTabRowEndHtml reads
       c.changes.length). The panel may not call it an open negotiation: two
       doors onto one question, one answer. Red at 3cc28b1, where the panel
       asked only whether a negotiation object existed. */
    const opened = fixture('MK-4', { counterparty: 'Opened Only', negotiation: { round: 1, turn: 'owner' }, changes: [] });
    const argued = fixture('MK-5', { counterparty: 'Argued', negotiation: { round: 1, turn: 'owner' },
      changes: [{ id: 'CHG-9', status: 'pending', authorSide: 'counterparty', clauseId: 'c1', clauseLabel: '1. Term',
        summary: 'One year', seq: 1, createdAt: new Date().toISOString() }] });
    const b = world([opened, argued], { ins: true });
    b.win.renderRegister();
    const acts = id => { b.$(`#reg-tbody tr[data-row="${id}"]`).dispatchEvent(evt(b.win, 'click'));
      return b.$$('#ins-panel [data-ins-act]').map(x => x.getAttribute('data-ins-act')); };
    /* RE-POINTED 12 Oct 2026 (owner: the three doors always drawn): the
       Negotiation door is always there, greyed with its reason where no
       change is on it — never a dead button in live clothes */
    const nego = () => b.$('#ins-panel [data-ins-act="door-nego"]');
    /* 15 Oct 2026 (owner): the Document door went — two doors, always */
    assert.deepEqual(acts('MK-4'), ['door-ws', 'door-nego'], 'the doors, always (the Contracts seat leads with Workspace)');
    assert.ok(nego().disabled && /No negotiation/.test(nego().getAttribute('title') || ''), 'an empty negotiation is not an open one: greyed, with the reason');
    assert.deepEqual(acts('MK-5'), ['door-ws', 'door-nego']);
    assert.ok(!nego().disabled, 'one with a change on it is, second to the contract');
    assert.match(code(CT), /const started=!!\(c\.negotiation&&Array\.isArray\(c\.changes\)&&c\.changes\.length\);/,
      '[control] the Document tab still reads it this way — the relation this claim holds the panel to');
  });

  test('2j below the line the page keeps its full table, and a press opens as it always did', () => {
    const b = world(list(), { ins: false });
    b.win.renderRegister();
    assert.equal(b.$('#ins-panel'), null, 'no panel');
    assert.equal(b.$$('.reg-table thead th').length, b.win.REG_COL_KEYS.length, 'the seat’s own columns');
    b.$('#reg-tbody tr[data-row="MK-2"]').dispatchEvent(evt(b.win, 'click'));
    assert.deepEqual(b.calls.pop(), ['open', 'MK-2'], 'one press opens, as before');
  });
});

/* ============================================================ */
describe('f387 (3) the Negotiations list in the inspector’s shape', () => {
  const pend = (c, id, side, created) => { c.changes.push({ id, status: 'pending', authorSide: side, clauseId: 'c1',
    clauseLabel: '2. Payment terms', summary: 'Sixty days, not thirty', kind: 'edit', author: side === 'owner' ? 'Us' : 'Them',
    seq: c.changes.length + 1, createdAt: created }); };
  const nw = () => {
    const a = fixture('MK-7', { counterparty: 'Alef Group', changes: [], negotiation: { round: 2, turn: 'owner' } });
    pend(a, 'CHG-1', 'counterparty', new Date(Date.now() - 20 * 864e5).toISOString());
    const b = fixture('MK-8', { counterparty: 'Wamoko', changes: [], negotiation: { round: 1, turn: 'owner' } });
    pend(b, 'CHG-2', 'counterparty', new Date(Date.now() - 1 * 864e5).toISOString());
    return [a, b];
  };

  test('3a whose move with the fact behind it, and only the groups that have rows', () => {
    const b = world(nw(), { ins: true, nego: true });
    b.win.openNegotiations({ list: true });
    const heads = b.$$('.reg-table thead th').map(t => t.textContent.replace(/[▲▼]/g, '').trim());
    /* RE-POINTED 9 Oct 2026 (SAP benchmark, owner-approved): the drawing's
       columns, and whose move as tabs over the bands. */
    /* RE-POINTED 17 Oct 2026 (round 14, "Whose move"): what the changes ask is
       "What is open", and who leads each deal is its own column (owner's yes). */
    /* RE-POINTED 27 Oct 2026 (THE LIST LANGUAGE, owner: "keep" the Clauses in play): the reference, round
       and lead ride the grey line under the counterparty; Round and Lead are one press away under Columns */
    assert.deepEqual(heads, ['Counterparty and agreement', 'Clauses in play', 'What is open', 'Waiting', 'Value']);
    /* RE-POINTED 28 Oct 2026 (THE LIST LANGUAGE): the reading's words; where the asks are rides its grey line */
    const moves = b.$$('#reg-tbody tr[data-row] .reg-ch').map(x => ((x.querySelector('.ls-word-v') || x).textContent.trim()));
    /* RE-POINTED 18 Oct 2026 (round 14 as drawn, owner's "build all the
       gaps"): "What is open" says what is open — "1 redline to answer" */
    assert.ok(moves.length === 2 && moves.every(m => /^1 redline to answer$/.test(m)), moves.join('|'));
    /* RE-POINTED 21 Oct 2026 (Part 8, the owner's pick "The Legora way", Q2
       "A — tabs only"): no group headings between the rows; the whose-move
       tabs in the list head say the groups, a tab with no rows not drawn. */
    assert.equal(b.$$('#reg-tbody tr.ngl-band').length, 0, 'no group heading between the rows');
    assert.equal(b.$('[data-reg-view]'), null, 'the Contracts views are not drawn on this page');
    assert.ok(b.$('[data-lh-seat="negotiations"] .reg-views [data-reg-band="you"]'), 'whose move is the list head\'s tab row');
    assert.equal(b.$('[data-reg-band="them"]'), null, 'a whose-move tab with no rows is left out');
  });

  /* RE-POINTED 9 Oct 2026 (SAP benchmark, owner-approved): the Negotiations
     panel draws the drawing's four facts — Value, Lead, their changes, last
     sent — and the round's detail stays on Negotiate itself. */
  test('3b the panel draws the drawing\'s four facts: value, lead, their changes, last sent', () => {
    const b = world(nw(), { ins: true, nego: true });
    b.win.openNegotiations({ list: true });
    assert.equal(b.$('#ins-panel .ins-table'), null, 'no table section on the list\'s panel');
    const facts = b.$$('#ins-panel .ins-facts [data-ins-fact]').map(x => x.getAttribute('data-ins-fact'));
    assert.deepEqual(facts.filter(k => k !== 'value'), ['lead', 'theirs', 'sent']);
    assert.match(b.$('#ins-panel [data-ins-fact="theirs"] dd').textContent, /^1 open · 0 agreed$/);
  });

  /* RE-POINTED 7 Oct 2026 (Young, the HaTi Platform mockup's panel): "Open
     contract" leads, FILLED, on both seats, with "Open negotiation" beside it;
     the row still opens the negotiation. */
  /* RE-POINTED 9 Oct 2026 (SAP benchmark, owner-approved): on this seat the
     negotiation leads, filled; the contract is a link under the name. */
  test('3c the negotiation is the lead act (filled), the contract a link; the row opens the negotiation', () => {
    const b = world(nw(), { ins: true, nego: true });
    b.win.openNegotiations({ list: true });
    const acts = b.$$('#ins-panel [data-ins-act]').map(x => x.getAttribute('data-ins-act'));
    /* RE-POINTED 12 Oct 2026 (owner): Negotiation · Document · Workspace, the
       negotiation filled and first; Document a door beside it, not a link */
    /* 15 Oct 2026 (owner): the Document door went — Negotiation · Workspace */
    assert.deepEqual(acts, ['door-nego', 'door-ws']);
    assert.ok(b.$('#ins-panel [data-ins-act="door-nego"]').classList.contains('ui-btn-primary'), 'the lead act is the filled one');
    /* RE-POINTED 18 Oct 2026: the panel's ask box (its foot, round 14 as
       drawn) carries its own filled Ask — one filled button per AREA, so the
       count is the panel's body, where the doors are */
    assert.equal(b.$$('#ins-panel .jl-body .ui-btn-primary').length, 1, 'one filled button');
    b.$('#reg-tbody tr[data-row="MK-7"]').dispatchEvent(evt(b.win, 'dblclick'));
    assert.deepEqual(b.calls.pop(), ['nego', 'MK-7']);
  });

  test('3d the columns the two seats share are cut identically — the third column is one width on both', () => {
    /* The full tables' own relation since 21 Sep ("balance is key"): a reader
       moving between Contracts and Negotiations sees the same edges. In the
       inspector's shape three columns are fixed and the counterparty takes
       the rest, so the counterparty is identical on both seats only if the
       third column is. Red at 3cc28b1 (stage 216, move 184). */
    const b = world([fixture('MK-9')], { ins: true });
    const px = b.win.REG_INS_COL_PX;
    assert.ok(px && px.stage > 0, 'the widths are published');
    assert.equal(px.move, px.stage, 'whose move takes the stage column\'s width');
    const keys = [...b.win.REG_COL_KEYS_INS, ...b.win.REG_COL_KEYS_NEGO_INS];
    for (const k of keys) if (k !== 'counterparty') assert.ok(px[k] > 0, k + ' holds a pixel width; only the counterparty gives');
  });
});

/* ============================================================ */
describe('f387 (4) the floor under all three options, on the full table', () => {
  const book = () => [
    fixture('MK-1', { name: 'Media Buying — TV & Radio', expiry: isoIn(30) }),
    fixture('MK-2', { counterparty: 'Datavia East Africa', expiry: isoIn(200) }),
  ];
  test('4a a name prints "&", never "&amp;amp;"', () => {
    const b = world(book(), { ins: false });
    b.win.renderRegister();
    const sub = b.$('#reg-tbody tr[data-row="MK-1"] .reg-sub');
    assert.equal(sub.textContent, 'Media Buying — TV & Radio');
    assert.ok(!/&amp;amp;/.test(b.$('#reg-tbody').innerHTML), 'escaped once, on the line and on the hover');
  });
  test('4b "Non-monetary", never "n/m"', () => {
    const b = world(book(), { ins: false, monetary: c => c.id !== 'MK-2' });
    b.win.renderRegister();
    const cell = b.$$('#reg-tbody tr[data-row="MK-2"] td').map(t => t.textContent.trim()).find(t => /monetary|n\/m/i.test(t));
    assert.equal(cell, 'Non-monetary');
  });
  test('4c the end of the term: days only inside 90, in words', () => {
    const b = world(book(), { ins: false });
    b.win.renderRegister();
    const row = id => b.$(`#reg-tbody tr[data-row="${id}"]`).textContent.replace(/\s+/g, ' ');
    assert.match(row('MK-1'), /in 30 days/);
    assert.ok(!/\bin \d+ days\b|· \d+ d\b/.test(row('MK-2')), 'a far date carries no count');
  });
  test('4d plain column names, and ONE sort arrow', () => {
    const b = world(book(), { ins: false });
    b.win.renderRegister();
    let heads = b.$$('.reg-table thead th').map(t => t.textContent.trim());
    for (const h of ['Ref', 'Counterparty and agreement', 'Stage', 'Whose move', 'Value', 'Signed', 'Ends', 'Owner'])
      assert.ok(heads.some(x => x.replace(/[▲▼]/g, '').trim() === h), h + ' is a head');
    assert.ok(!heads.some(h => /↕/.test(h)), 'no idle arrows');
    assert.equal(heads.filter(h => /[▲▼]/.test(h)).length, 0, 'sorted by a column not on the table: no arrow at all');
    b.win.regState().sort = 'value'; b.win.renderRegister();
    heads = b.$$('.reg-table thead th').map(t => t.textContent.trim());
    assert.deepEqual(heads.filter(h => /[▲▼]/.test(h)).map(h => h.replace(/[▲▼]/g, '').trim()), ['Value'],
      'the sorted column carries the one arrow');
    const th = REG.match(/\.reg-table th\{[^}]*\}/)[0];
    assert.match(th, /text-transform:none/, 'sentence case');
  });
  test('4e the reference is not a link', () => {
    const mk = REG.match(/\.reg-mk\{[^}]*\}/)[0];
    assert.ok(!/accent/.test(mk), 'the resting reference wears no accent');
  });
  test('4f a view with nothing in it is quiet; the head says "N live"', () => {
    const b = world(book(), { ins: false });
    b.win.renderRegister();
    const zero = b.$$('.reg-vtab.is-zero');
    assert.ok(zero.length >= 1, 'an empty view is marked quiet');
    assert.ok(zero.every(z => !z.querySelector('.n')), 'and prints no count');
    assert.match(code(REG), /i18tn\('ngl_n_live',n,/, 'the head counts the live book in the word "live"');
  });
  test('4g Display holds Table · Board, the density and the amendment fold', () => {
    const b = world(book(), { ins: false });
    b.win.renderRegister();
    const pop = b.$('#reg-display-pop');
    assert.ok(b.$('#reg-display') && pop, 'one Display control on the bar');
    assert.ok(pop.hidden, 'shut at rest');
    for (const sel of ['button[data-reg-mode="board"]', 'button[data-reg-density="comfortable"]', '#reg-flat'])
      assert.ok(pop.querySelector(sel), sel + ' is inside it');
    assert.equal(b.$('#reg-showing #reg-flat'), null, 'the foot is the count');
    b.$('#reg-display').dispatchEvent(evt(b.win, 'click'));
    assert.equal(b.$('#reg-display-pop').hidden, false, 'the button opens it');
  });
  /* RE-POINTED 9 Oct 2026 (SAP benchmark, owner-approved; reverses 26 Sep):
     the filters sit in the page's white band with its name and its views;
     the list's own head (name, count, Sort, Display) is the card's first row. */
  test('4h the filters sit in the white band; the list\'s head is the card\'s first row', () => {
    const b = world(book(), { ins: false });
    b.win.renderRegister();
    assert.ok(b.$('.reg-card > .reg-cardhead'), 'the list\'s head is the card\'s first row');
    assert.ok(b.$('.reg-band.sap-band .reg-fb'), 'the filters are in the band');
    assert.ok(b.$('.sap-page'), 'and the page is drawn in the SAP shape');
    assert.match(I18N, /\n    reg_adapt: 'Adapt filters',/);
    assert.match(I18N, /\n    reg_adapt: 'Anpassa filter',/);
  });
});

/* ============================================================ */
describe('f387 (5) the Approvals & signing page', () => {
  test('5a the page draws the list and the panel in the inspector’s shape', () => {
    const c = code(AP);
    assert.match(c, /const INS=\(typeof insFits==='function'\)&&insFits\(\)/);
    assert.match(c, /<aside id="ins-panel" class="ins-panel"/);
    /* RE-POINTED 17 Oct 2026 (round 15, "One worklist"): one list, both kinds */
    assert.match(c, /apInsPaint\(W\.rows\)/);
    assert.match(c, /data-ins-page="approvals" data-ins="\$\{INS\?'1':'0'\}"/);
  });
  test('5b the lead act is the page’s own verb, and the row opens it on a second press', () => {
    const c = code(AP);
    assert.match(c, /run:c=>apOpenSigning\(c\.id\)/, 'the Signing tab, where the gate and the Sign button are');
    /* RE-POINTED 17 Nov 2026 (the three piles): a pile row (dep:/std:) opens its own door, every other row the Signing tab */
    /* RE-POINTED 23 Nov 2026 (f1182, the owner: a departure's second press opens the paper peek, as "See it in the
       paper ›" does): dep: → apnPeekOpen, std: → its own door, every other row the Signing tab */
    assert.match(c, /onOpen:pid=>\(\/\^dep:\/\.test\(String\(pid\)\)\?apnPeekOpen\(pid\):\/\^std:\/\.test\(String\(pid\)\)\?apnPileOpen\(pid\):apOpenSigning\(pid\)\)/);
    /* Re-pointed 9 Oct 2026 (SAP benchmark, owner-approved): "Open contract"
       is a link on the head's sub line — the same act, the same open. */
    /* RE-POINTED 11 Oct 2026 (owner): Open contract lands on Home's Document, the room as the fallback */
    /* RE-POINTED 12 Oct 2026 (owner): the three doors every list draws,
       none filled — this page's filled button is its own verb */
    /* RE-POINTED 18 Oct 2026 (round 15 as drawn, owner's "build all the
       gaps"): the Approval's panel draws no doors — straight into Why it
       waits, "Open Before you sign" its way to the paper; a signature's panel
       keeps the two */
    assert.match(c, /const open=tab==='approvals'\?\[\]:insDoorActs\(r\.c\);/);
  });
  test('5c [wall] the page still decides nothing', () => {
    const c = code(AP);
    for (const bad of ['approveContract(', 'rejectApprovalStep(', 'signDocument('])
      assert.ok(!c.includes(bad), bad + ' is never called from this page');
  });
  test('5d [control] below the line the old table stays, per-row buttons and all', () => {
    const c = code(AP);
    assert.match(c, /document\.querySelectorAll\('\[data-ap-open\]'\)\.forEach/, 'the row buttons are still wired where the table draws');
  });
});

/* ============================================================ */
describe('f387 (6) every new sentence in both books', () => {
  const book = lang => I18N.slice(I18N.indexOf(lang === 'en' ? '\n  en: {' : '\n  sv: {'),
    lang === 'en' ? I18N.indexOf('\n  sv: {') : I18N.indexOf('\nconst SRV_MSG'));
  test('6a the panel’s, the list’s and the Approvals page’s words', () => {
    const singles = ['ins_panel_label', 'ins_none', 'ins_none_rows', 'ins_open_contract', 'ins_open_nego', 'ins_more',
      'ins_your_move', 'ins_their_move', 'ins_f_value', 'ins_f_owner', 'ins_f_stream', 'ins_f_type', 'ins_f_signed',
      'ins_f_ends', 'ins_table', 'ins_table_n', 'ins_from', 'ins_over', 'ins_yours_unsent_row', 'ins_sent_to',
      'ins_days_today', 'ins_yours_unsent', 'ins_yours_nocopy', 'ins_theirs_today', 'ins_read', 'ins_latest',
      'ins_latest_loading', 'ins_latest_none', 'ins_latest_failed', 'ins_ap_sec', 'ins_ap_waits', 'ins_sg_sec',
      'ins_col_approval', 'reg_col_ref', 'reg_col_party', 'reg_col_stage', 'reg_col_ends', 'reg_col_owner_word',
      'reg_non_monetary_word', 'reg_ended', 'reg_ends_today', 'reg_display', 'reg_display_title',
      'reg_display_show_as', 'reg_nest_amendments'];
    const plurals = ['ins_more_asks', 'ins_days', 'ins_yours_n', 'ins_theirs_days', 'reg_ends_in', 'reg_ends_months'];
    for (const lang of ['en', 'sv']){
      const b = book(lang);
      for (const k of singles) assert.ok(b.includes('\n    ' + k + ':'), `${k} missing in ${lang}`);
      for (const k of plurals) assert.ok(b.includes('\n    ' + k + '_one:') && b.includes('\n    ' + k + '_other:'), `${k} plural missing in ${lang}`);
    }
  });
});
