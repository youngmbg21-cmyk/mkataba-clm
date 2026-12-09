/* ============================================================
   F274 — The overnight desk (idea 19, three kinds)
   ============================================================
   Owner-ruled 9 Sep 2026, off the ideas artifact and one question that turned
   out to matter: *"what is the difference between the 3 or 5 things compared to
   the 'needs your decision' on home page?"* — which found a real overlap. A
   renewal inside 90 days is ALREADY a row in that list, so the one-door rule is
   asserted here as hard as the reading itself.

   THE CONTROL COMES FIRST. Every qualifying test below is one of the product's
   own predicates — renewalWindow, obState, obligationIsTheirs, triageOf — and a
   stage that could not answer them would make every claim in this file a
   description of a fallback. Section 1 proves the stage really reaches them
   before anything else is asserted. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
/* THE SWEEPS READ CODE, NOT PROSE. This file's own comments name the things it
   must never do ("there must never be a route"), so a grep over raw source
   would find the warning and report it as the fault. */
const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');
const DESK = read('js/desknight.js');
const DESK_CODE = strip(DESK);
const HOME = read('js/views/home.js');
const HOME_CODE = strip(HOME);
const I18N = read('js/i18n.js');
const APP = read('js/app.js');
const CSS = read('index.html');

const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

/* The three contracts the desk is built to notice, one per kind. Each carries
   the SHAPE the product really stores rather than a flag invented here: a
   counterparty obligation past its date, an upload whose standards pass found
   something and that nobody has opened, and an agreement in force inside its
   renewal window. */
function stage(over){
  const { win, log } = buildWorld({ desk: true });
  const cs = [
    { id: 'MK-1', name: 'Supply', status: 'Signed', counterparty: 'Nordkust',
      counterpartyEmail: 'ops@nordkust.example', audit: [],
      obligations: [{ id: 'o1', desc: 'Quarterly volume report', due: day(-4),
        party: 'theirs', status: 'open' }] },
    { id: 'MK-2', name: 'Lease', status: 'Under Review', counterparty: 'Kibo Traders',
      source: 'upload', audit: [],
      triage: { at: day(-1), seenAt: null,
        steps: { playbook: { ok: true, dev: 2, miss: 1, cats: ['Payment terms', 'Liability'] } } } },
    { id: 'MK-3', name: 'Services', status: 'Signed', counterparty: 'Juno Logistics',
      expiry: day(40), audit: [],
      metadata: { noticePeriodDays: 30, expiryDate: day(40) } },
  ];
  win.state.contracts = cs;
  Object.assign(win, over || {});
  return { win, log, cs, byId: id => cs.find(c => c.id === id) };
}

describe('F274 — the overnight desk', () => {

  /* --------------------------------------------------------------- */
  describe('1 — the control: the stage really reaches the product’s readings', () => {
    test('all three qualifying predicates answer, so nothing below is a fallback', () => {
      const { win, byId } = stage();
      assert.equal(typeof win.renewalWindow, 'function', 'renewalWindow is on the stage');
      assert.equal(typeof win.obState, 'function', 'obState is on the stage');
      assert.equal(typeof win.triageOf, 'function', 'triageOf is on the stage');
      const w = win.renewalWindow(byId('MK-3'));
      assert.ok(w && w.inWindow, 'the renewal reading really answers for a contract in force');
      assert.equal(win.obState(byId('MK-1').obligations[0]), 'overdue',
        'the obligation reading really answers overdue');
      assert.ok(win.triageOf(byId('MK-2')), 'the triage reading really answers');
    });
  });

  /* --------------------------------------------------------------- */
  describe('2 — four kinds, and one row of each', () => {
    /* A FOURTH KIND, 16 Sep 2026 (S6): a notice drafted and ready to serve.
       It LEADS, because it is the only one of the four where doing nothing
       renews an agreement for another year. The ceiling of three is
       unchanged — it competes for a place rather than adding one, which is
       what the cap claims below still measure. */
    test('the kinds read in the order they matter, the letter first', () => {
      const { win } = stage();
      assert.deepEqual([...win.DESK_KINDS], ['notice', 'chase', 'deviations', 'renewal'],
        'what cannot be undone first, what a date did by itself last');
    });

    test('each kind finds its own contract and nothing else', () => {
      const { win } = stage();
      const got = [...win.deskItems()].map(x => [x.kind, x.cid]);
      assert.deepEqual(got, [['chase', 'MK-1'], ['deviations', 'MK-2'], ['renewal', 'MK-3']]);
    });

    /* THE CLAIM THE WHOLE CAP RESTS ON. Ranked as one flat list of the best
       three, a quiet kind loses every morning and never draws at all. */
    test('a book full of one kind cannot take every place on the desk', () => {
      const { win, cs } = stage();
      for (let i = 0; i < 6; i++)
        cs.push({ id: 'MK-R' + i, name: 'R' + i, status: 'Signed', counterparty: 'X',
          audit: [], expiry: day(10 + i), metadata: { expiryDate: day(10 + i) } });
      const all = win.deskItems();
      assert.ok(all.filter(x => x.kind === 'renewal').length >= 7, 'seven renewals qualify');
      const shown = [...win.deskShown(all)].map(x => x.kind);
      assert.ok(shown.length <= 3, 'the ceiling of three is unchanged');
      assert.equal(new Set(shown).size, shown.length, 'at most one of each, so no kind can be crowded out');
      assert.ok(shown.includes('chase') && shown.includes('deviations'),
        'a quiet kind is not crowded out by seven renewals');
    });

    /* THE ORDER IS DESK_KINDS' OWN, not a second table beside it. */
    test('the row order is read off DESK_KINDS, never restated', () => {
      assert.match(DESK_CODE, /DESK_KINDS\.indexOf\(k\)/);
      assert.ok(!/\{\s*chase:\s*0,\s*deviations:\s*1/.test(DESK_CODE),
        'a second table would drift the day a kind moves');
    });

    test('within a kind the one that matters most leads', () => {
      const { win, cs } = stage();
      cs[0].obligations.push({ id: 'o2', desc: 'Insurance certificate', due: day(-40),
        party: 'theirs', status: 'open' });
      const chases = win.deskItems().filter(x => x.kind === 'chase');
      assert.equal(chases[0].ob.id, 'o2', 'the latest promise leads');
      assert.ok(chases[0].days > chases[1].days);
    });

    test('a kind with nothing to say draws no row', () => {
      const { win, cs } = stage();
      cs.length = 0;
      assert.deepEqual([...win.deskItems()], []);
    });
  });

  /* --------------------------------------------------------------- */
  describe('3 — what qualifies, and what deliberately does not', () => {
    test('an obligation of OURS is never chased — the route’s own refusal', () => {
      const { win, byId } = stage();
      byId('MK-1').obligations[0].party = 'ours';
      assert.equal(win.deskItems().filter(x => x.kind === 'chase').length, 0);
    });

    test('one already chased is not chased again the next morning', () => {
      const { win, byId } = stage();
      /* the route stamps both once the letter left (Deep Check R17-2: the desk asks the route's own question) */
      Object.assign(byId('MK-1').obligations[0], { chasedAt: day(-1), chaseMailedAt: day(-1) });
      assert.equal(win.deskItems().filter(x => x.kind === 'chase').length, 0);
    });

    /* DUE TODAY IS NOT LATE. Offering to chase somebody on the morning of
       their own deadline is the product being rude on the customer's behalf. */
    test('due today is not late enough to chase', () => {
      const { win, byId } = stage();
      byId('MK-1').obligations[0].due = day(0);
      assert.equal(win.deskItems().filter(x => x.kind === 'chase').length, 0);
      byId('MK-1').obligations[0].due = day(-1);
      assert.equal(win.deskItems().filter(x => x.kind === 'chase').length, 1);
    });

    test('a completed obligation is nobody’s to chase', () => {
      const { win, byId } = stage();
      byId('MK-1').obligations[0].status = 'done';
      assert.equal(win.deskItems().filter(x => x.kind === 'chase').length, 0);
    });

    test('no address on file is a FACT the row carries, not a refusal after the press', () => {
      const { win, byId } = stage();
      byId('MK-1').counterpartyEmail = '';
      const it = win.deskItems().find(x => x.kind === 'chase');
      assert.ok(it, 'the row is still drawn — the chase is still worth recording');
      assert.equal(it.noAddress, true, 'and it says so before anybody presses Send');
    });

    test('paper somebody has already opened leaves the desk', () => {
      const { win, byId } = stage();
      byId('MK-2').triage.seenAt = day(0);
      assert.equal(win.deskItems().filter(x => x.kind === 'deviations').length, 0,
        'acknowledging the strip on the contract clears this too — one fact, two ways to say yes');
    });

    test('paper that came back clean is not a row', () => {
      const { win, byId } = stage();
      byId('MK-2').triage.steps.playbook = { ok: true, dev: 0, miss: 0, cats: [] };
      assert.equal(win.deskItems().filter(x => x.kind === 'deviations').length, 0);
    });

    test('a contract still being negotiated is not up for renewal', () => {
      const { win, byId } = stage();
      byId('MK-3').status = 'Under Review';
      assert.equal(win.deskItems().filter(x => x.kind === 'renewal').length, 0,
        'renewalWindow’s own in-force rule, not a second copy of it');
    });

    test('a renewal past the 90-day window is not on the desk', () => {
      const { win, byId } = stage();
      byId('MK-3').expiry = day(400);
      byId('MK-3').metadata = { expiryDate: day(400) };
      assert.equal(win.deskItems().filter(x => x.kind === 'renewal').length, 0);
    });

    test('the shelf is quiet: archived and declined are off it', () => {
      const { win, cs } = stage();
      cs[0].archived = { at: day(-2) }; cs[1].status = 'Declined';
      const kinds = [...win.deskItems()].map(x => x.kind);
      assert.deepEqual(kinds, ['renewal']);
    });
  });

  /* --------------------------------------------------------------- */
  describe('4 — putting a row away', () => {
    test('a dismissed row does not come back', () => {
      const { win, byId } = stage();
      const it = win.deskItems().find(x => x.kind === 'renewal');
      assert.equal(win.deskDismiss(byId('MK-3'), it.key), true);
      assert.equal(win.deskItems().filter(x => x.kind === 'renewal').length, 0);
    });

    test('dismissing one kind leaves the others alone', () => {
      const { win, byId } = stage();
      win.deskDismiss(byId('MK-1'), 'chase:o1');
      assert.deepEqual([...win.deskItems()].map(x => x.kind), ['deviations', 'renewal']);
    });

    /* A CONTRACT CAN CARRY SEVERAL OF ONE KIND, so the key names the
       obligation as well: putting one late promise away must not put away
       the other. */
    test('the key names the obligation, so two on one contract are two rows', () => {
      const { win, byId } = stage();
      byId('MK-1').obligations.push({ id: 'o2', desc: 'Insurance', due: day(-9),
        party: 'theirs', status: 'open' });
      assert.equal(win.deskItems().filter(x => x.kind === 'chase').length, 2);
      win.deskDismiss(byId('MK-1'), 'chase:o2');
      const left = win.deskItems().filter(x => x.kind === 'chase');
      assert.equal(left.length, 1);
      assert.equal(left[0].ob.id, 'o1');
    });

    /* ABSENT ON EVERY RECORD ALREADY ON FILE — the whole migration story. */
    test('a record carrying no desk field reads exactly as it always did', () => {
      const { win, cs } = stage();
      for (const c of cs) assert.equal(c.desk, undefined, 'nothing is stamped by reading');
      assert.equal(win.deskItems().length, 3);
    });

    test('a viewer cannot dismiss', () => {
      const { win, byId } = stage({ canEdit: () => false });
      assert.equal(win.deskDismiss(byId('MK-3'), 'renewal'), false);
      assert.equal(byId('MK-3').desk, undefined);
    });
  });

  /* --------------------------------------------------------------- */
  describe('5 — ONE DOOR: a contract is not listed twice on one page', () => {
    /* The owner's own question, and it found the overlap: a renewal inside 90
       days is already a row in "Needs your decision", at exactly this window. */
    test('deskCids names the renewals, and only the renewals', () => {
      const { win } = stage();
      const ids = [...win.deskCids(win.deskItems())];
      assert.deepEqual(ids, ['MK-3'],
        'the chase and the deviations rows are different subjects and do not evict anything');
    });

    /* REVERSED IN PLACE (Young reported it 9 Sep 2026, off the sub-line: "it
       says 2 of 9 … where is the rest of the 9?"). This asserted the OPPOSITE —
       that a renewal held back by the cap still left the decisions list,
       because "the desk is going to offer it". IT IS NOT: the desk shows at
       most one renewal, so on a book with several due, one was on the desk and
       the rest were struck out of the list below and appeared NOWHERE. Home
       showed LESS than before the feature existed. Only what is ON SCREEN may
       evict anything. */
    test('a renewal the cap held back stays in the decisions list', () => {
      const { win, cs } = stage();
      cs.push({ id: 'MK-9', name: 'Second', status: 'Signed', counterparty: 'Y',
        audit: [], expiry: day(20), metadata: { expiryDate: day(20) } });
      const all = win.deskItems();
      const shown = win.deskShown(all);
      assert.equal(shown.filter(x => x.kind === 'renewal').length, 1,
        'only one renewal is on screen');
      assert.equal(all.filter(x => x.kind === 'renewal').length, 2, 'though two qualify');
      assert.deepEqual([...win.deskCids(shown)].sort(), ['MK-3'],
        'and only the one being drawn evicts anything — the other is still owed a row below');
    });

    /* REVERSED IN PLACE 24 Sep 2026 (Young: "instead of needs your decision,
       delete it and replace with prepared for you") — the list left and there
       was nothing on Home to evict from — AND REVERSED BACK 25 Sep 2026
       (Young: "below prepared for you card, add bring back the needs your
       attention card but only have 2 lines"). The list is back, so the two
       claims as they stood before the 24th are back too: the desk evicts the
       renewal SOURCE only, built from the rows it DRAWS, and it leads the
       reader's own list. The eviction lives in hmDecisionItems now (the list
       lifted into one reading), which the page hands its own desk rows. */
    test('Home filters the renewal source by the desk, and only that source', () => {
      /* RE-POINTED IN PLACE 27 Sep 2026: the same filter also asks whether the
         reader owns the contract now (the card lists the side panel's
         checklist's five kinds, and the checklist offers a renewal only to its
         owner). The desk half is unchanged and is still the first question. */
      assert.match(HOME_CODE, /\.\.\.\(decisions\|\|\[\]\)\.filter\(x=>!deskIds\.has\(x\.c\.id\)&&owns\(x\.c\)\)\.map\(/,
        'the renewal rows are the ones that move');
      /* AND IT IS BUILT FROM THE ROWS ON SCREEN. Handed deskAll it evicted
         every qualifying renewal while drawing one, so the rest were on
         neither list — the fault this whole section exists to prevent, running
         the other way. */
      assert.match(HOME_CODE, /deskCids\(shown\)/, 'only what is drawn may evict anything');
      /* RE-POINTED 28 Sep 2026 (Young: "lets add just this part to the home page and discard the current 2 cards"): Home no longer draws the decisions card, so it no longer hands the list anything. */
      assert.ok(!/hmDecisionItems\(SL, deskRows\)/.test(HOME_CODE), 'Home no longer draws the decisions card');
      assert.ok(!/deskCids\(deskAll\)/.test(HOME_CODE), 'never the whole list');
      /* waitingLongest left this list on 27 Sep 2026 — the review queue is no
         longer a source on the card, so "never evicted" would be true of
         nothing. The phone still reads that slice; the card does not. */
      for (const other of ['myReviews', 'myStaleDesks', 'myJoinAsks'])
        assert.ok(!new RegExp(other + '(\\|\\|\\[\\])?\\)?\\.filter\\(x=>!deskIds').test(HOME_CODE),
          other + ' is a different subject and is never evicted by the desk');
    });

    /* RE-POINTED 28 Sep 2026 (Young: "lets add just this part to the home page and discard the current 2 cards"): the desk and the decisions card are off Home; "Prepared by Copilot" draws under the Map instead, and the desk's rows live on Copilot's work. */
    test('Home draws Prepared by Copilot under the Map, and neither the desk nor the decisions card', () => {
      const m = HOME.indexOf('id="hm-map"');
      const i = HOME.indexOf('${agentsSection}');
      assert.ok(m > 0 && i > m, 'the Map leads, Copilot\u2019s work follows');
      assert.ok(!HOME.includes('${deskSection}') && !HOME.includes('${ddSection}'), 'the two old cards are gone');
      assert.ok(!HOME.includes("hmSec(i18t('home_needs_decision')"), 'the decisions card is not drawn');
    });
  });

  /* --------------------------------------------------------------- */
  describe('6 — it decides nothing, sends nothing and files nothing', () => {
    /* THERE MUST NEVER BE A ROUTE. How far behind a company is on its own
       promises is that workspace's business. */
    for (const bad of ['api(', 'fetch(', "ai/"])
      test('the reading never reaches the network — ' + bad, () => {
        assert.ok(!DESK_CODE.includes(bad), bad + ' has no business in this reading');
      });

    /* IT COUNTS, IT DOES NOT DRAW — the Insights panels' rule. */
    for (const bad of ['innerHTML', '<div', '<button', 'document.'])
      test('the reading draws nothing — ' + bad, () => {
        assert.ok(!DESK_CODE.includes(bad), bad + ' belongs in the view, not the reading');
      });

    /* THE ONLY THING IT WRITES IS THE DISMISSAL STAMP. */
    test('nothing here files, sends, decides or audits', () => {
      for (const bad of ['logAudit', 'negoFileChange', 'contracts.unshift', 'toggleObligation',
        'obligationChase', 'sendEmail', 'runContractBrief', 'runPlaybookReview', 'extractObligations'])
        assert.ok(!DESK_CODE.includes(bad), bad + ' is not this reading’s to call');
    });

    test('the one write is the stamp, and it goes through the ordinary save', () => {
      const persists = DESK_CODE.match(/persist\(/g) || [];
      assert.equal(persists.length, 1, 'exactly one write, in deskDismiss');
      assert.match(DESK_CODE, /function deskDismiss[\s\S]*?persist\(c\)/);
    });

    test('reading the desk changes no record', () => {
      const { win, cs } = stage();
      const before = JSON.stringify(cs);
      win.deskShown(win.deskItems());
      assert.equal(JSON.stringify(cs), before, 'a reading that writes is not a reading');
    });
  });

  /* --------------------------------------------------------------- */
  describe('7 — it is loaded, published, and reachable', () => {
    test('js/app.js loads it, after the readings it asks', () => {
      const d = APP.indexOf("import './desknight.js'");
      const o = APP.indexOf("import './triage.js'");
      assert.ok(d > 0 && o > 0 && d > o, 'triage first, the desk after it');
    });

    /* A NAME ANOTHER MODULE REACHES THROUGH window IS UNREACHABLE UNLESS IT IS
       PUBLISHED — the rlPaperFootHtml fault, which fails in silence with a
       plausible fallback. Home reads all four through window. */
    test('every name Home reaches for is published', () => {
      for (const n of ['deskItems', 'deskShown', 'deskCids', 'deskDismiss'])
        assert.match(DESK, new RegExp('Object\\.assign\\(window,[\\s\\S]*\\b' + n + '\\b'),
          n + ' must leave js/desknight.js by name');
    });

    /* REVERSED IN HALF, 21 Sep 2026 (Young ringed the verb column on Home):
       the desk row's verbs moved to a COLUMN AT THE RIGHT, which is how the
       reference draws every desk row and how the decisions list twelve pixels
       below already reads. So the two rows no longer share their LAYOUT — the
       auto-triage row keeps the stack it was designed with, and `.is-desk` has
       a scoped rule of its own. What they still share, and what this claim is
       really about, is the BUTTON: one `.hm-tri-b` dressing, two wearers. */
    test('the verbs are one dressing, and the desk row puts them at the right', () => {
      assert.match(CSS, /\.hm-tri-acts,\.hm-desk-acts\{/, 'one act-row rule, two wearers');
      assert.match(CSS, /\.hm-row\.is-desk\{[^}]*display:flex/, 'the desk row is a row');
      assert.match(CSS, /\.hm-row\.is-desk \.hm-desk-acts\{[^}]*margin-left:auto/,
        'and its verbs sit at the right wall');
      assert.match(CSS, /\.hm-row\.is-tri\{[^}]*display:block/,
        'while the auto-triage row keeps its stack');
    });
  });

  /* --------------------------------------------------------------- */
  describe('9 — the row Home draws', () => {
    /* THE DRIVEN CLAIMS ARE IN home-page-verify: whether the section is
       VISIBLE PIXELS above the reader's own list, whether a press really
       dismisses, and whether a contract is listed once. What is asked here is
       only what a source can honestly answer. */
    test('it is a div, because a button may not contain buttons', () => {
      const i = HOME.indexOf('function deskRowHtml');
      const body = HOME.slice(i, HOME.indexOf('\nfunction ', i + 10));
      assert.match(body, /<div class="hm-row is-desk/);
      assert.ok(!/<button type="button" class="hm-row/.test(body));
    });

    /* A VERB THAT CANNOT WORK IS NOT DRAWN. */
    test('Send is withheld where no message could go', () => {
      const i = HOME.indexOf('function deskRowHtml');
      const body = HOME.slice(i, HOME.indexOf('\nfunction ', i + 10));
      assert.match(body, /\(it\.noAddress\?'':B\('send'/,
        'no address on file means the row offers the contract instead');
      assert.match(body, /desk_chase_noaddr/, 'and says why');
    });

    test('every row carries a way to put it away', () => {
      const i = HOME.indexOf('function deskRowHtml');
      const body = HOME.slice(i, HOME.indexOf('\nfunction ', i + 10));
      const kinds = (DESK_CODE.match(/const DESK_KINDS = \[([^\]]*)\]/) || ['',''])[1]
        .split(',').filter(x => x.trim()).length;
      assert.equal(kinds, 4, 'the source is the authority on how many kinds there are');
      assert.equal((body.match(/B\('discard'/g) || []).length, kinds,
        'one per kind — counted off DESK_KINDS, never a typed number');
    });

    /* AN EMPTY SECTION THAT SAYS SO EVERY MORNING IS FURNITURE. */
    /* RE-POINTED IN PLACE 21 Sep 2026 (Young: the four pages must look exactly
       like the artifact) ---- the claim is that an empty desk draws NOTHING —
       no heading, no empty state — and it was pinned by the character that
       happened to follow the ternary's `?`. The section is a card now, built
       by hmCard(...) rather than by a template literal opening right there, so
       a backtick stopped being the right thing to look for. The two halves of
       the claim are the CONDITION and the EMPTY ELSE. */
    /* RE-POINTED 28 Sep 2026 (Young: "lets add just this part to the home page and discard the current 2 cards"): the claim moves to the card that replaced the desk. */
    test('nothing prepared draws no heading and no empty state', () => {
      const i = HOME_CODE.indexOf('function hmAgentsCardHtml(');
      assert.ok(i >= 0, 'the card is built in one place');
      const body = HOME_CODE.slice(i, HOME_CODE.indexOf('\n}\n', i));
      assert.match(body, /if\(!D\|\|!D\.ready\) return '';/, 'where nothing is ready, the card is the empty string');
    });

    /* NOT ONE OF THE ACTS IS A SECOND WAY OF DOING ANYTHING. */
    /* RE-POINTED 28 Sep 2026 (Young: "lets add just this part to the home page and discard the current 2 cards"): Home has no Send of its own now; the chase is pressed on Copilot's work. */
    test('Home never sends a chase itself', () => {
      assert.ok(!/obligationChase\(/.test(HOME_CODE), 'no chase is pressed from Home');
      assert.ok(!/api\(`contracts\/\$\{[^}]*\}\/chase/.test(HOME_CODE),
        'Home never posts a chase itself');
    });

    /* NEVER THE DOCUMENT'S FORMATTER. fmtDocDate writes English months from a
       fixed list whatever language the reader has chosen — right on a contract
       and wrong on a screen — and the decisions list below reads its dates
       through fmtDDay, so one page would otherwise print one date two ways. */
    test('the date follows the reader, and it is the list’s own formatter', () => {
      const i = HOME.indexOf('function deskRowHtml');
      const body = HOME.slice(i, HOME.indexOf('\nfunction ', i + 10));
      assert.ok(!/fmtDocDate/.test(body), 'the document’s formatter has no business on a screen');
      assert.match(body, /fmtDDay\(when\)/);
      assert.equal((HOME_CODE.match(/const fmtDDay=/g) || []).length, 1,
        'one definition, two readers');
    });

    /* RE-POINTED 28 Sep 2026 (Young: "lets add just this part to the home page and discard the current 2 cards"): a row's press is Review, and it lands on Copilot's work on that agent. */
    test('Review lands on Copilot’s work, on the row’s own agent', () => {
      assert.match(HOME_CODE, /if\(k&&window\.agSetSel\) agSetSel\(k\);\s*setView\('agents'\);/);
    });
  });

  /* --------------------------------------------------------------- */
  describe('8 — the words, in both languages', () => {
    const KEYS = ['desk_sec', 'desk_sub_one', 'desk_sub_other', 'desk_showing', 'desk_discard',
      'desk_discard_all', 'desk_discard_q', 'desk_discard_msg', 'desk_discard_go',
      'desk_chase_t', 'desk_late_one', 'desk_late_other', 'desk_days_one',
      'desk_days_other', 'desk_chase_send', 'desk_chase_open', 'desk_chase_noaddr',
      'desk_dev_t_one', 'desk_dev_t_other', 'desk_dev_m', 'desk_dev_m_plain', 'desk_dev_tag',
      'desk_dev_open', 'desk_ren_t', 'desk_ren_by', 'desk_ren_late', 'desk_ren_notice', 'desk_ren_memo', 'desk_ren_flags_one',
      'desk_ren_flags_other', 'desk_ren_review'];
    for (const k of KEYS)
      test(k + ' is written in both books', () => {
        const hits = (I18N.match(new RegExp('^\\s*' + k + ':', 'gm')) || []).length;
        assert.equal(hits, 2, k + ' wants an English and a Swedish answer');
      });

    /* THE HEADER CLAIMS NO CLOCK TIME, and that is the truthfulness rule rather
       than a wording preference: HaTi does not yet do anything while nobody is
       watching, so "finished 05:40" would be the page inventing a night shift.
       What it DOES promise is the half the whole desk rests on. */
    test('the section promises what is true, and nothing more', () => {
      assert.match(I18N, /desk_sub_other: '\{n\} things · nothing was sent or filed'/);
      /* ---- AND THE COUNT IS THE ROWS ON SCREEN (Young ruled 9 Sep 2026) ----
         It was deskAll's, with "showing 2 of 9" beside it — and there is no
         door onto the other seven, so both halves named a population the reader
         cannot reach. The desk is a stack rather than a queue: what is held
         back is still on Needs your decision, the Obligations worklist and the
         contract itself, and discarding a row lets the next step into the slot.
         `desk_showing` is retired and left inert in both books. */
      /* RE-POINTED 28 Sep 2026 (Young: "lets add just this part to the home page and discard the current 2 cards"): the card that replaced the desk counts what Copilot's work counts. */
      assert.match(HOME_CODE, /i18tn\('hm_ag_sub',D\.ready,\{n:D\.ready\}\)/,
        'the sub-line counts what the agents hold');
      assert.ok(!/desk_showing/.test(HOME_CODE), 'and never says "showing N of M"');
      assert.ok(!/desk_discard_msg',\{n:/.test(HOME_CODE),
        'nor does the confirm introduce a count the page has stopped mentioning');
      assert.ok(!/desk_sec: '[^']*05:40/.test(I18N), 'no clock time is claimed');
      assert.ok(!/desk_sec: '[^']*[Oo]vernight/.test(I18N),
        'nor a night shift the product does not yet run');
    });
  });
  /* --------------------------------------------------------------- */
  /* ---- 10 — TWO FAULTS FOUND BUILDING THE COPILOT'S WORK PAGE ----
     Young, 27 Sep 2026: "fix the two problems you found". Both surfaces that
     read this desk — Home's Prepared for you and the Copilot's work page —
     inherited them. Every claim here is RED at the parent (a0f7cae) except
     the ones named CONTROL, which pass on both sides and prove the stage
     reaches the reading the fix relies on, so an absence below is the fix and
     never a stage that could not answer. */
  describe('10 — a held-back step is not chased, and a letter put away stays away', () => {
    /* A PAYMENT CHAIN: our deposit first, their delivery after it. Their step
       is past its date, but nobody could have done it yet. */
    const chained = () => {
      const s = stage();
      s.byId('MK-1').obligations = [
        { id: 'o0', desc: 'Pay the stock deposit', due: day(-10), party: 'ours', status: 'open' },
        { id: 'o1', desc: 'Deliver the stock', due: day(-4), party: 'theirs', status: 'open', after: 'o0' }];
      return s;
    };
    test('10a CONTROL — the chain reading answers "held", and the step is overdue', () => {
      const { win, byId } = chained();
      const c = byId('MK-1'), o1 = c.obligations[1];
      assert.equal(typeof win.obligationBlocked, 'function', 'the payment chain is on the stage');
      assert.equal(win.obligationBlocked(o1, c), true, 'the step before it is not done');
      assert.equal(win.obState(o1), 'overdue', 'so the only thing between it and a chase is the held-step guard');
    });
    test('10b a late step held back by an earlier one is NOT offered for chasing', () => {
      const { win } = chained();
      const chase = win.deskItems().filter(x => x.kind === 'chase');
      assert.equal(chase.length, 0,
        'nobody could have delivered yet — offering to chase them is the product accusing them of our own delay');
    });
    test('10c CONTROL — once the earlier step is done, the same step IS chased', () => {
      const { win, byId } = chained();
      byId('MK-1').obligations[0].status = 'done';
      const chase = win.deskItems().filter(x => x.kind === 'chase');
      assert.equal(chase.map(x => x.ob.id).join(','), 'o1', 'the guard is about the chain, never about the obligation');
    });
    test('10d the guard names the obligation first, as every other caller does', () => {
      assert.match(DESK_CODE, /obligationBlocked\(o, c\)/);
      assert.ok(!/obligationBlocked\(c, o\)/.test(DESK_CODE),
        '(c, o) looked for the chain pointer ON THE CONTRACT, found none, and answered "not held" every time');
    });

    /* A NOTICE READY TO SERVE — f323's own fixture: in force, ending in 40
       days, 30 days' notice, so the letter can be written and is not late. */
    const withNotice = o => {
      const { win } = buildWorld({ notice: true, desk: true });
      const c = Object.assign({
        id: 'MK-N', name: 'Modern Trade Listing', counterparty: 'Navira Supermarkets', status: 'Signed',
        audit: [{ at: '2024-01-01T00:00:00.000Z', user: 'x', action: 'Created' }],
        expiry: day(40), metadata: { expiryDate: day(40), noticePeriodDays: 30, renewalType: 'auto-renew',
          effectiveDate: '2025-07-24', currency: 'KES' } }, o || {});
      win.state.contracts = [c];
      return { win, c };
    };
    const rowsOf = (win, id) => [...win.deskItems()].filter(x => x.cid === id).map(x => x.kind).join(',');
    test('10e CONTROL — the letter is ready, so the renewal row stands down (the 16 Sep rule)', () => {
      const { win } = withNotice();
      assert.equal(typeof win.noticeDraft, 'function', 'the notice desk is on the stage');
      assert.equal(rowsOf(win, 'MK-N'), 'notice', 'one contract, one row about its renewal decision');
    });
    test('10f putting the letter away does not bring the renewal row back in its place', () => {
      const { win, c } = withNotice();
      assert.equal(win.deskDismiss(c, 'notice'), true);
      assert.equal(rowsOf(win, 'MK-N'), '',
        'the reader just cleared this contract off the desk — the same subject may not walk back in under another name');
    });
    test('10g CONTROL — past the decision date the letter stops leading and the renewal row takes over', () => {
      /* Ending in 20 days with 30 days' notice: the decision date passed ten
         days ago, so the letter is LATE and off the desk, and the decision
         row is the designed hand-over. This proves the renewal row really
         qualifies on this contract, so 10h's absence is the fix. */
      const { win } = withNotice({ expiry: day(20), metadata: { expiryDate: day(20), noticePeriodDays: 30,
        renewalType: 'auto-renew', effectiveDate: '2025-07-24', currency: 'KES' } });
      assert.equal(rowsOf(win, 'MK-N'), 'renewal');
    });
    test('10h a letter put away keeps the renewal row away even once its date has passed', () => {
      const { win, c } = withNotice({ expiry: day(20), metadata: { expiryDate: day(20), noticePeriodDays: 30,
        renewalType: 'auto-renew', effectiveDate: '2025-07-24', currency: 'KES' } });
      c.desk = { notice: new Date().toISOString() };
      assert.equal(rowsOf(win, 'MK-N'), '', 'DISMISSED IS DISMISSED — the desk is a stack prepared once, not a queue that nags');
    });
    test('10i the renewal row asks whether the letter was READY, never whether its row was drawn', () => {
      assert.ok(!/out\.some\(x => x\.kind === 'notice'/.test(DESK_CODE),
        'a row put away is never in `out`, so asking `out` is what let the renewal row back in');
      assert.match(DESK_CODE, /deskDismissed\(c, deskKeyOf\(\{ kind:'notice' \}\)\)/,
        'and the put-away question uses deskKeyOf’s own key, never a second spelling of it');
    });
    test('10j CONTROL — reading still writes nothing: the only stamp is the one the reader pressed', () => {
      const { win, c } = withNotice();
      win.deskDismiss(c, 'notice');
      const before = JSON.stringify(c);
      win.deskItems(); win.deskShown(win.deskItems());
      assert.equal(JSON.stringify(c), before, 'standing the renewal row down stamps nothing of its own');
    });
  });

  /* --------------------------------------------------------------- */
  /* ---- 11 — A PUT-AWAY BELONGS TO THE SUBJECT IT PUT AWAY ----
     Young, 27 Sep 2026: "Once you put an item away on 'Prepared for you', it
     never comes back, even for the same contract's renewal next year." The
     stamp was a bare moment under the row's KEY, and the key names the KIND
     ('renewal'), never WHICH renewal — so a renewal put away once was put
     away for the life of the contract. Both surfaces that read this desk,
     Home's Prepared for you and the Copilot's work page, inherited it.

     THE CLOCK CANNOT BE MOVED HERE (faking node's clock does not move
     jsdom's), so "next year" is staged the way it really arrives: the record
     changes under the stamp — the term is renewed and ends a year later, the
     paper is read again, the deadline is moved — or the stamp on file is
     dated before this year's window opened.

     Every claim is RED at the parent (8f330c7) except those named CONTROL or
     WALL, which pass on both sides: they prove the stage reaches the readings
     the subject is read through, and that a row put away THIS time round
     still stays away — dismissed is dismissed, for that subject. */
  describe('11 — a put-away belongs to the subject it put away', () => {
    const moment = n => new Date(Date.now() + n * 86400000).toISOString();
    const kinds = (win, id) => [...win.deskItems()].filter(x => x.cid === id).map(x => x.kind).join(',');
    /* Section 10's letter fixture, on a contract of its own. */
    const letter = o => {
      const { win } = buildWorld({ notice: true, desk: true });
      const c = Object.assign({
        id: 'MK-N', name: 'Modern Trade Listing', counterparty: 'Navira Supermarkets', status: 'Signed',
        audit: [{ at: '2024-01-01T00:00:00.000Z', user: 'x', action: 'Created' }],
        expiry: day(40), metadata: { expiryDate: day(40), noticePeriodDays: 30, renewalType: 'auto-renew',
          effectiveDate: '2025-07-24', currency: 'KES' } }, o || {});
      win.state.contracts = [c];
      return { win, c };
    };
    const lateLetter = { expiry: day(20), metadata: { expiryDate: day(20), noticePeriodDays: 30,
      renewalType: 'auto-renew', effectiveDate: '2025-07-24', currency: 'KES' } };

    test('11a CONTROL — the stage reaches every reading a subject is read through', () => {
      const { win } = stage();
      for (const n of ['renewalQuestionOf', 'renewalDecisionDate', 'triageOf', 'obligationDue'])
        assert.equal(typeof win[n], 'function', n + ' is on the stage');
      assert.equal(kinds(win, 'MK-3'), 'renewal', 'the renewal really qualifies, so an absence below is the put-away');
      assert.equal(kinds(win, 'MK-2'), 'deviations', 'and so does the paper');
      assert.equal(kinds(win, 'MK-1'), 'chase', 'and so does the late promise');
    });

    /* THE OWNER'S CASE, through the product's own act. */
    test('11b put away last year, the same contract’s renewal is back on the desk this year', () => {
      const { win, byId } = stage();
      const c = byId('MK-3');
      /* LAST YEAR: the term ended a year ago, and nobody decided. */
      c.expiry = day(40 - 365); c.metadata = { noticePeriodDays: 30, expiryDate: day(40 - 365) };
      assert.equal(kinds(win, 'MK-3'), 'renewal', 'the stage: last year’s renewal was on the desk');
      assert.equal(win.deskDismiss(c, 'renewal'), true, 'and the reader put it away');
      assert.equal(kinds(win, 'MK-3'), '', 'and it stayed away');
      /* THE CONTRACT RAN ON: its term now ends inside this year’s window. */
      c.expiry = day(40); c.metadata = { noticePeriodDays: 30, expiryDate: day(40) };
      assert.equal(kinds(win, 'MK-3'), 'renewal',
        'this year’s renewal is a different decision, and it is prepared again');
    });

    test('11c CONTROL — within one renewal, a row put away stays away however often it is asked', () => {
      const { win, byId } = stage();
      const c = byId('MK-3');
      assert.equal(win.deskDismiss(c, 'renewal'), true);
      for (let i = 0; i < 3; i++)
        assert.equal(kinds(win, 'MK-3'), '', 'dismissed is dismissed — for that subject');
      assert.equal(win.deskDismiss(c, 'renewal'), false, 'and a second press refuses: it is already away');
    });

    /* THE SAME RULE A RECORDED DECISION FOLLOWS: correct the notice period
       and the deadline is a different one, so the answer lapses. Putting a
       row away is the weaker act and may not outlive the stronger one. */
    test('11d a corrected notice period is a different deadline, as it is for a recorded decision', () => {
      const { win, byId } = stage();
      const c = byId('MK-3');
      win.deskDismiss(c, 'renewal');
      c.metadata = { noticePeriodDays: 60, expiryDate: day(40) };
      assert.equal(kinds(win, 'MK-3'), 'renewal', 'the decision now falls thirty days earlier');
    });

    test('11e the stamp says what it was about, as well as when', () => {
      const { win, byId } = stage();
      const c = byId('MK-3');
      win.deskDismiss(c, 'renewal');
      const v = c.desk.renewal;
      assert.equal(typeof v, 'object', 'a moment AND a subject, never a bare moment');
      assert.equal(v.on, win.deskSubjectOf(c, 'renewal'), 'the subject is the one reading’s answer');
      assert.equal(v.on, day(40) + '|30', 'the renewal question: the expiry and the notice period');
      assert.ok(!Number.isNaN(Date.parse(v.at)), 'and the moment it was put away');
    });

    /* A STAMP ALREADY ON FILE is a bare moment, read by its date: this
       year's renewal (decision in ten days) has been on the desk since its
       window opened eighty days ago. */
    test('11f a stamp on file from last year no longer holds this year', () => {
      const { win, byId } = stage();
      byId('MK-3').desk = { renewal: moment(-300) };
      assert.equal(kinds(win, 'MK-3'), 'renewal',
        'it was put away before this renewal could have been on the desk at all');
    });
    test('11g CONTROL — a stamp on file from inside this year’s window is honoured', () => {
      const { win, byId } = stage();
      byId('MK-3').desk = { renewal: moment(-10) };
      assert.equal(kinds(win, 'MK-3'), '', 'the reader cleared it this time round');
    });

    /* THE LETTER IS ON THE SAME RENEWAL QUESTION. */
    test('11h a letter put away for last year’s renewal does not hold this year’s letter back', () => {
      const { win, c } = letter();
      c.desk = { notice: { at: moment(-330), on: day(40 - 365) + '|30' } };
      assert.equal(kinds(win, 'MK-N'), 'notice', 'this year’s letter is written and on the desk');
    });
    test('11i nor does it stand this year’s renewal row down once this year’s letter is late', () => {
      const { win, c } = letter(lateLetter);
      c.desk = { notice: moment(-330) };
      assert.equal(kinds(win, 'MK-N'), 'renewal', 'a bare moment from last year’s window stands nothing down');
    });
    test('11j CONTROL — a letter put away THIS year still keeps its renewal row away (section 10)', () => {
      const { win, c } = letter(lateLetter);
      c.desk = { notice: moment(-20) };
      assert.equal(kinds(win, 'MK-N'), '', 'inside this window: dismissed is dismissed');
      const d = letter(lateLetter);
      d.c.desk = { notice: { at: moment(-20), on: day(20) + '|30' } };
      assert.equal(kinds(d.win, 'MK-N'), '', 'and a stamp that names this renewal holds whatever its date');
    });

    /* PAPER THEY SENT: a fresh reading of new wording is new work. */
    test('11k a fresh reading of new paper is a new row', () => {
      const { win, byId } = stage();
      const c = byId('MK-2');
      assert.equal(win.deskDismiss(c, 'deviations'), true);
      assert.equal(kinds(win, 'MK-2'), '', 'put away, it stays away while the reading is the same');
      c.triage = { at: new Date().toISOString(), seenAt: null,
        steps: { playbook: { ok: true, dev: 1, miss: 0, cats: ['Liability'] } } };
      assert.equal(kinds(win, 'MK-2'), 'deviations', 'the wording moved and HaTi read it again');
    });
    test('11l a stamp on file from before this reading was made is an earlier reading’s', () => {
      const { win, byId } = stage();
      byId('MK-2').desk = { deviations: moment(-5) };
      assert.equal(kinds(win, 'MK-2'), 'deviations');
    });
    test('11m CONTROL — one made after it is honoured', () => {
      const { win, byId } = stage();
      byId('MK-2').desk = { deviations: moment(0) };
      assert.equal(kinds(win, 'MK-2'), '');
    });

    /* A LATE PROMISE: the obligation is in the key already; the date is
       what tells a moved deadline from the one put away. */
    test('11n a promise given more time, and late on that too, is a new row', () => {
      const { win, byId } = stage();
      const o = byId('MK-1').obligations[0];
      o.due = day(-20);
      assert.equal(win.deskDismiss(byId('MK-1'), 'chase:o1'), true);
      assert.equal(kinds(win, 'MK-1'), '', 'put away, it stays away while the date is the same');
      o.due = day(-3);
      assert.equal(kinds(win, 'MK-1'), 'chase', 'they were given until three days ago, and are late on that too');
    });
    test('11o a stamp on file from before the promise fell due is about an earlier date', () => {
      const { win, byId } = stage();
      byId('MK-1').desk = { 'chase:o1': moment(-30) };
      assert.equal(kinds(win, 'MK-1'), 'chase', 'the row could not have been on the desk thirty days ago');
    });
    test('11p CONTROL — one made since it fell late is honoured', () => {
      const { win, byId } = stage();
      byId('MK-1').desk = { 'chase:o1': moment(-1) };
      assert.equal(kinds(win, 'MK-1'), '');
    });

    test('11q a put-away left over from an earlier subject does not refuse the next press', () => {
      const { win, byId } = stage();
      const c = byId('MK-3');
      c.desk = { renewal: moment(-300) };
      assert.equal(win.deskDismiss(c, 'renewal'), true, 'last year’s stamp is not this year’s');
      assert.equal(c.desk.renewal.on, day(40) + '|30', 'the stamp now names this year’s renewal');
      assert.equal(kinds(win, 'MK-3'), '');
    });

    test('11r WALL — reading writes nothing, even over a stamp that no longer holds', () => {
      const { win, byId, cs } = stage();
      byId('MK-3').desk = { renewal: moment(-300) };
      const before = JSON.stringify(cs);
      win.deskShown(win.deskItems());
      assert.equal(JSON.stringify(cs), before, 'a stale stamp stays where it is until a person presses Put away');
    });

    test('11s the subject is read through the product’s own readings, and the one writer stamps it', () => {
      const i = DESK_CODE.indexOf('function deskSubjectOf');
      assert.ok(i > 0, 'one reading of what a put-away is about');
      const body = DESK_CODE.slice(i, DESK_CODE.indexOf('\nfunction ', i + 10));
      for (const n of ['renewalQuestionOf(c)', 'triageOf(c)', 'obligationDue(o)'])
        assert.ok(body.includes(n), n + ' — never a second copy of the rule');
      assert.match(DESK_CODE, /function deskDismiss[\s\S]*?on: deskSubjectOf\(c, key\)/, 'the one writer stamps it');
      assert.match(DESK, /Object\.assign\(window,[\s\S]*\bdeskSubjectOf\b/, 'and it is published');
    });

    test('11t CONTROL — every door still presses the one writer with a contract and a key', () => {
      /* RE-POINTED 28 Sep 2026 (Young: "lets add just this part to the home page and discard the current 2 cards"): Home's Put away and Put away all are gone with the desk card; Copilot's work is the one place. */
      assert.ok(!/deskDismiss\(/.test(HOME_CODE), 'Home puts nothing away itself');
      assert.match(strip(read('js/views/agents.js')), /deskDismiss\(c, it\.deskKey\)/, 'the Copilot’s work page');
    });
  });
});

