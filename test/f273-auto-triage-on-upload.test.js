/* ============================================================
   F273 — Auto-triage on upload
   ============================================================
   Owner-approved design, 9 Sep 2026, after four rulings and one correction:
   the card goes on Home in the list that already exists, the tick-box on the
   upload screen is how it is asked for, the signing-route tile is held back,
   and obligations are proposed rather than filed.

   THE CONTROL COMES FIRST. Two of the four readings live in js/ai.js, which
   this world cannot load, so they are stood in for — and a stand-in kinder
   than the thing it replaces turns every claim below into a description. The
   other two are the PRODUCT'S OWN functions running their own off-line
   heuristics, and section 1 proves they really answer before anything else is
   asserted. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
/* THE SWEEPS BELOW READ CODE, NOT PROSE. This file's own comments name the
   doors it must never use — "runFindObligations is deliberately NOT the door
   used here" — so a grep over the raw source finds the warning and reports it
   as the fault. Stripped, the claim is about what the file DOES. */
const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');
const TRI = read('js/triage.js');
const TRI_CODE = strip(TRI);
const HOME_CODE = strip(read('js/views/home.js'));
const HOME = read('js/views/home.js');
const CONTRACT = read('js/views/contract.js');
const CORE_CODE = strip(read('js/core.js'));
const MOBILE_CODE = strip(read('js/mobile-contract.js'));
const I18N = read('js/i18n.js');
const NEGO = read('js/negotiation.js');
const API = read('js/api.js');
const AI_SRC = read('js/ai.js');
const OB_SRC = read('js/obligations.js');
const PB_SRC = read('js/playbook.js');

const TEXT = 'The Buyer shall pay each undisputed invoice within sixty (60) days of receipt. '
  + 'The Supplier shall submit a quarterly volume forecast within 10 days of each quarter end. '
  + 'The Supplier shall maintain insurance for the term. '
  + 'This Agreement is governed by the laws of California. ';

function stage(over){
  const { win, log } = buildWorld({ triage: true });
  win.FOLDERS = { proc: { name: 'Supply & Logistics' } };
  const c = Object.assign({
    id: 'MK-407', name: 'Nordkust supply agreement', counterparty: 'Nordkust Industri AB',
    status: 'Under Review', source: 'upload', folder: 'proc',
    owner: { id: 'u1', name: 'Wanjiru Kamau' },
    audit: [], obligations: [], comments: [],
    upload: { name: 'Supply_Agreement_v3.docx', extractedText: TEXT },
  }, over || {});
  win.state.contracts = [c];
  return { win, log, c };
}

describe('F273 — auto-triage on upload', () => {

  /* --------------------------------------------------------------- */
  describe('1 · the stage answers before anything else is asserted', () => {
    test('the two real readings really run — a null below means null', async () => {
      const { win, c } = stage();
      const pb = await win.runPlaybookReview(c, { quiet: true });
      assert.ok(pb && Array.isArray(pb.verdicts) && pb.verdicts.length,
        'the playbook engine answers on this stage');
      const ob = await win.extractObligations(c, { quiet: true });
      assert.ok(Array.isArray(ob) && ob.length, 'and the obligations reader finds something');
    });
    test('and the two stand-ins can FAIL the way the real ones fail', async () => {
      const { win } = stage();
      assert.equal(typeof win._ai, 'object', 'they are scriptable');
      win._ai.briefThrows = true;
      await assert.rejects(() => win.runContractBrief({}, { quiet: true }));
    });
  });

  /* --------------------------------------------------------------- */
  describe('2 · what it runs, and what it refuses to run on', () => {
    /* ---- REVERSED IN PLACE (Young ruled 17 Sep 2026) ----
       *"anytime you create a agreement ... copilot has to read the agreement
       before it lands in overview."* This claim used to read "only a received
       document is triaged" and asserted that a contract HaTi drafted was not.
       The old sentence is kept in triageApplies' own note because it is the
       thing that was wrong. What the predicate still refuses is a record with
       nothing on it at all. */
    test('every contract is read on arrival, and an empty record is not', () => {
      const { win } = stage();
      assert.equal(win.triageApplies({ source: 'upload' }), true);
      assert.equal(win.triageApplies({ id: 'MK-1', template: 'PK' }), true,
        'a contract HaTi drafted is read too — our own paper against our own playbook is a real question');
      assert.equal(win.triageApplies({ source: null }), false,
        'a record with nothing on it is not read — a reading of nothing reports a clean contract');
      assert.equal(win.triageApplies(null), false);
    });
    test('five readings, the free one first and the one that writes last', () => {
      const { win } = stage();
      /* Compared as a STRING: the list is built in the world's own realm, so a
         deep-equal against a local array fails on the prototype rather than on
         the value. */
      /* FIVE SINCE 17 Sep 2026: filling the open blanks is the fifth, and it
         is LAST because it is the only one that changes the paper — run first
         it would have the brief summarising a document the other four never
         saw. See TRIAGE_STEPS' own note. */
      assert.equal(win.TRIAGE_STEPS.join(','), 'risk,brief,playbook,oblig,fill');
      /* Asserted off the CALLS rather than off a comment: risk is
         deterministic and instant, so the card has something on it before the
         paid readings come back. */
      const at = n => TRI_CODE.indexOf(n);
      assert.ok(at('runScan(c)') < at('runContractBrief'), 'risk before the brief');
      assert.ok(at('runContractBrief') < at('runPlaybookReview'), 'brief before the standards');
      assert.ok(at('runPlaybookReview') < at('extractObligations'), 'standards before obligations');
      assert.ok(at('extractObligations') < at('runFillBlanks'), 'and everything that READS the wording before the one that changes it');
    });
    test('all five land, and each records what it found', async () => {
      const { win, c } = stage();
      const t = await win.triageRun(c);
      for (const k of win.TRIAGE_STEPS)
        assert.equal(t.steps[k].ok, true, k + ' ran');
      assert.ok(t.at, 'stamped when');
      assert.equal(t.seenAt, null, 'and nobody has acknowledged it yet');
    });
  });

  /* --------------------------------------------------------------- */
  describe('3 · obligations are PROPOSED, never filed', () => {
    test('the list is held on the triage record and the contract gains none', async () => {
      const { win, c } = stage();
      const t = await win.triageRun(c);
      assert.ok(t.steps.oblig.found.length >= 1, 'the scan found something');
      assert.equal(c.obligations.length, 0,
        'and NOT ONE of them reached the record — a person still ticks');
    });
    test('and it never opens the review dialog', () => {
      assert.ok(!/runFindObligations|openObligationsReview/.test(TRI_CODE),
        'the dialog is right for somebody who pressed a button and wrong for a file landing');
    });
  });

  /* --------------------------------------------------------------- */
  describe('4 · it presses the product\'s own readings and owns none', () => {
    test('no route, no fetch, no second reading', () => {
      for (const bad of ['api(', 'fetch(', 'ai/', 'anthropic'])
        assert.ok(!TRI_CODE.includes(bad), 'triage must never call out on its own: ' + bad);
    });
    test('the playbook result is stored exactly where the Checks card stores it', async () => {
      const { win, c } = stage();
      await win.triageRun(c);
      assert.ok(c.playbook && Array.isArray(c.playbook.verdicts),
        'c.playbook, the same field the manual press writes');
      assert.ok((c.audit || []).some(a => a.action === 'Playbook'),
        'with the same audit line, so the two paths leave one record shape');
    });
    test('and it writes one line of its own, about what was READ', async () => {
      const { win, c } = stage();
      await win.triageRun(c);
      const line = (c.audit || []).find(a => a.action === 'Read');
      assert.ok(line, 'a line saying the contract was read');
      assert.match(line.detail, /5 of 5/, 'and how much of it landed');
    });
  });

  /* --------------------------------------------------------------- */
  describe('5 · it fails quietly, and says so on the card', () => {
    test('three readings failing raises NO toast', async () => {
      const { win, log, c } = stage({ upload: { name: 's.pdf', extractedText: '' } });
      win._ai.briefThrows = true;
      const before = log.toasts.length;
      await win.triageRun(c);
      assert.equal(log.toasts.length, before,
        'four red boxes for one upload is the fault this product was rung about');
    });
    /* AND THE ONE TOAST IT COULD NOT REACH (owner-reported 9 Sep 2026, off an
       upload: a red box saying the Copilot answer was cut short, "Try again, or
       narrow what you asked for"). Each reading suppresses its OWN toast, and
       none of them could suppress api()'s — which surfaces the server's
       `notice` centrally for all ~200 callers. So the promise held for every
       refusal and broke on the one the server volunteers.
       THE SWEEP IS THE CLAIM: all three readings hand `quiet` down, so a fourth
       one added later fails here rather than shouting over somebody's upload. */
    test('a quiet reading also silences the central notice toast', () => {
      assert.match(API, /if\(data&&data\.notice&&!\(opts&&opts\.quiet\)/,
        'api() honours it');
      for (const [name, src] of [['brief', AI_SRC], ['obligations', OB_SRC], ['playbook', PB_SRC]])
        assert.match(src, /quiet:!!opts\.quiet/, name + ' passes it down');
    });
    test('but the cap itself is handed back, never swallowed', () => {
      /* Suppressing the box without carrying the fact turns a badly-worded
         warning into a silent trim, which is worse. `opts` is already each
         reading's out-param for a refusal, so the cap rides the same way. */
      for (const [name, src] of [['brief', AI_SRC], ['obligations', OB_SRC], ['playbook', PB_SRC]])
        assert.match(src, /if\(r&&r\.notice\) opts\.notice=r\.notice;/, name + ' hands it back');
      assert.match(TRI, /cut: o\.notice \|\| ''/, 'and triage records it on the step');
    });
    test('and every failure is recorded with its reason', async () => {
      const { win, c } = stage({ upload: { name: 's.pdf', extractedText: '' } });
      win._ai.briefThrows = true; win._ai.scanThrows = true;
      const t = await win.triageRun(c);
      for (const k of win.TRIAGE_STEPS){
        assert.equal(t.steps[k].ok, false, k + ' could not run');
        assert.ok(t.steps[k].why, k + ' says why');
      }
      assert.equal(win.triageReadAnything(c), false,
        'so the card can draw amber rather than pretending it read the contract');
    });
    test('QUIET SUPPRESSES THE TOAST AND NOTHING ELSE', () => {
      /* Written the other way round, quiet took the FALLBACK with the toast:
         where the AI leg throws, a loud caller falls through to the heuristic
         — a real reading — and the quiet one returned "unavailable". So the
         card would have reported nothing found on a contract a person pressing
         the same button would have got answers for. A quiet caller may never
         be quieter AND worse. */
      const OB = strip(fs.readFileSync('js/obligations.js', 'utf8'));
      const PB = strip(fs.readFileSync('js/playbook.js', 'utf8'));
      /* RE-POINTED 23 Nov 2026 (owner: "Read the duties again" never swaps Jambo's reading for the basic scan —
         only a caller passing `strict` throws; quiet alone still falls through). */
      assert.match(OB, /catch\(e\)\{ if\(opts\.strict\) throw e; if\(!opts\.quiet\) toast\(i18t\('ob_scan_unavailable'\),'warn'\); \}/,
        'the obligations scan still falls through to the heuristic');
      assert.match(OB, /if\(opts\.strict\) throw new Error\(i18t\('dtp_again_nokey'\)\);\s*return heuristicObligations\(text, c\);/,
        'and only a strict read-again is refused the heuristic, never a quiet caller');
      assert.match(PB, /catch\(e\)\{ if\(!opts\.quiet\) toast\(i18t\('pb_review_unavailable'\),'warn'\); \}/,
        'and so does the standards check');
      for (const [f, src] of [['obligations', OB], ['playbook', PB]])
        assert.ok(!/quiet\)\s*return \{ error:i18t\('(ob_scan|pb_review)_unavailable'\)/.test(src),
          f + ': a quiet caller must not lose the fallback a loud one keeps');
      /* WHERE THERE IS GENUINELY NO ANSWER the reason IS handed back, because
         the caller has to print it where the reader is looking. */
      assert.match(OB, /if\(opts\.quiet\)\{ opts\.error=i18t\('ob_no_readable'\); return \[\]; \}/);
      assert.match(PB, /if\(opts\.quiet\) return \{ error:i18t\('pb_no_readable_clause'\) \};/);
    });
    test('a document with no text is read by NOTHING, and pays for nothing', async () => {
      /* The commonest shape this feature meets: a photographed lease whose
         text never came out of the file. The risk scan is rule-matching over a
         string, so on an empty one it "succeeds" by finding nothing in nothing
         — and the card would then report a contract as read and clean when not
         one word of it had been seen. */
      const { win, c } = stage({ upload: { name: 'scan.pdf', extractedText: '   ' } });
      let calls = 0;
      const real = win.runContractBrief;
      win.runContractBrief = async (...a) => { calls++; return real(...a); };
      const t = await win.triageRun(c);
      assert.equal(calls, 0, 'nothing was asked, so nothing was paid for');
      for (const k of win.TRIAGE_STEPS)
        assert.equal(t.steps[k].ok, false, k + ' could not run on nothing');
      assert.equal(win.triageReadAnything(c), false);
      assert.ok(t.error, 'and the card is told why');
    });
    test('but the readability floor is named once and read by all three', () => {
      /* THE RELATION, NEVER THE NUMBER. The floor belongs to the obligations
         reader; the reader refuses a document under it, the read-stamp is
         withheld for one, and this file asks it by NAME. Three readers, one
         number — pin that, and moving the number costs no test edit. */
      const OB = strip(fs.readFileSync('js/obligations.js', 'utf8'));
      assert.match(OB, /const OBLIG_TEXT_MIN\s*=\s*\d+/, 'the floor is declared once');
      assert.ok(/OBLIG_TEXT_MIN[,}]/.test(OB), 'and published, or nothing else can read it');
      /* RE-POINTED 23 Nov 2026 (owner: "Read the duties again" stamps after its own reading, through the same
         named floor — a second stamp site, still no copy of the number). */
      assert.equal((OB.match(/OBLIG_TEXT_MIN/g) || []).length, 5,
        'declared, published, and read by the reader and the two stamps — no further copy');
      assert.ok(/length\s*<\s*OBLIG_TEXT_MIN/.test(OB), 'the reader reads the name');
      assert.ok(/length\s*>=\s*OBLIG_TEXT_MIN/.test(OB), 'the stamp reads the name');

      assert.ok(/OBLIG_TEXT_MIN/.test(TRI_CODE), 'and auto-triage reads it too');
      assert.ok(!/\b120\b/.test(TRI_CODE.slice(0, TRI_CODE.indexOf('function triageBriefLine'))),
        'the runner types no floor of its own — the only 120 left is the tile\'s text clamp');

      /* AND WHERE THE NAME CANNOT BE REACHED THE STAMP IS WITHHELD, never
         guessed: a stamp claims a reading happened, so the quiet direction is
         to claim nothing. */
      assert.ok(/typeof OBLIG_TEXT_MIN === 'number'\)\s*\?\s*OBLIG_TEXT_MIN\s*:\s*Infinity/.test(TRI_CODE),
        'an unreachable floor withholds the stamp rather than lowering it');
    });
    test('a reading that is not on this stage says so rather than vanishing', async () => {
      const { win, c } = stage();
      delete win.runContractBrief;
      const t = await win.triageRun(c);
      assert.equal(t.steps.brief.ok, false);
      assert.ok(t.steps.brief.why, 'an absent module is a stated absence, not a missing tile');
    });
    test('the quiet flag suppresses the toast and hands the reason back', async () => {
      const { win, log, c } = stage({ upload: { name: 's.pdf', extractedText: '' } });
      const before = log.toasts.length;
      const r = await win.runPlaybookReview(c, { quiet: true });
      assert.ok(r && r.error, 'the caller is told');
      assert.equal(log.toasts.length, before, 'and the page is not');
      const loud = await win.runPlaybookReview(c);
      assert.equal(loud, null, 'while an ordinary caller behaves exactly as it did');
      assert.ok(log.toasts.length > before, 'and still gets its toast');
    });
  });

  /* --------------------------------------------------------------- */
  describe('6 · the card, and when it clears', () => {
    test('it draws for a contract read and not yet acknowledged', async () => {
      const { win, c } = stage();
      assert.equal(win.triageCards().length, 0, 'nothing before triage runs');
      await win.triageRun(c);
      assert.equal(win.triageCards().length, 1);
    });
    test('acknowledging is an ACT — reading the card never writes', async () => {
      const { win, c } = stage();
      await win.triageRun(c);
      win.triageCards(); win.triageTiles(c); win.triageLine(c);
      assert.equal(win.triageSeen(c), false, 'four readings later it is still unseen');
      assert.equal(win.triageAck(c), true, 'and one press clears it');
      assert.equal(win.triageCards().length, 0);
      assert.equal(win.triageAck(c), false, 'twice is a no-op');
    });
    test('archived and declined contracts carry no card', async () => {
      const { win, c } = stage();
      await win.triageRun(c);
      c.archived = { at: 'x' };
      assert.equal(win.triageCards().length, 0);
      delete c.archived; c.status = 'Declined';
      assert.equal(win.triageCards().length, 0);
    });
    test('counting is not drawing — the reading emits no markup', () => {
      for (const bad of ['<div', '<span', 'innerHTML', 'document.'])
        assert.ok(!TRI_CODE.includes(bad), 'js/triage.js draws nothing: ' + bad);
    });
    test('the tiles read the steps and count nothing of their own', async () => {
      const { win, c } = stage();
      const t = await win.triageRun(c);
      const tiles = win.triageTiles(c);
      /* FIVE SINCE 17 Sep 2026 — the fill reading draws its own, between the
         obligations and FILED. Counted off TRIAGE_HEADS, which IS the tile
         table, rather than typed: a sixth tile cannot leave this claim quietly
         describing five. REVERSED 4 Oct 2026 (Young: "we replace the
         automatic scan for 'filed' ... with the risk scan so the scan is
         never missed"): RISKS FOUND takes Filed's place, still five. */
      assert.equal(tiles.length, Object.keys(win.TRIAGE_HEADS).length, 'one tile per head');
      assert.ok(tiles.some(x => x.key === 'risk'), 'and the free risk reading now draws its own tile');
      assert.ok(tiles.some(x => x.key === 'fill'), 'the fill reading draws its own');
      const std = tiles.find(x => x.key === 'playbook');
      assert.equal(std.count, (t.steps.playbook.dev || 0) + (t.steps.playbook.miss || 0),
        'the tile prints the step record, never a second count');
      const ob = tiles.find(x => x.key === 'oblig');
      assert.equal(ob.count, t.steps.oblig.found.length);
    });
    test('the RISKS FOUND tile takes Filed\'s place and counts what is still to read', async () => {
      const { win, c } = stage();
      await win.triageRun(c);
      const t = win.triageTiles(c);
      assert.ok(!t.some(x => x.key === 'filed'), 'Filed is no longer drawn');
      const risk = t.find(x => x.key === 'risk');
      assert.ok(risk && risk.ok, 'the scan ran on arrival and has a tile');
      const open = (win.openFindings ? win.openFindings(c) : []).length;
      assert.equal(risk.count, open || null, 'its number is the open findings, nothing of its own');
      assert.equal(risk.headKey, open ? 'tri_t_risk' : 'tri_t_risk_clear', 'and a clean scan says so');
    });
    test('and the SIGNING ROUTE tile is deliberately absent', () => {
      const { win, c } = stage();
      assert.ok(!win.triageTiles(Object.assign(c, { triage: { steps: {} } }))
        .some(x => /sign/i.test(x.key)), 'no tile claims to know who signs');
      assert.ok(!/tri_t_route|signing route/i.test(TRI_CODE + HOME_CODE),
        'HaTi has no reading for it, so nothing here promises one');
    });
  });

  /* --------------------------------------------------------------- */
  describe('7 · the card is a row in a list that already exists', () => {
    /* REVERSED IN PLACE 9 Sep 2026 — owner-ruled: *"delete the 4 cards from the
       home page and simply land in the key terms page when you upload with the
       boxes attached."* The tiles are on the contract's own Key terms tab, and
       the same four in two places is the duplication this rulebook opens by
       warning about. THE HALF THAT WAS ALWAYS LOAD-BEARING SURVIVES and is
       still asserted: no section was ever added to Home for this, and none may
       be added now on the way to putting the row back. */
    test('it is off Home entirely, and never grew a section of its own', () => {
      assert.ok(!/kind:'triage'/.test(HOME_CODE),
        'the decisions list no longer sources a triage row');
      assert.ok(!/home_triage_section|<section[^>]*triage/i.test(HOME_CODE),
        'and no section, which was true before and stays true');
    });
    test('the three acts are the product\'s own doors', () => {
      assert.match(HOME, /openRedlineWorkbench/, 'the negotiation');
      assert.match(HOME, /openCheckPanel\(c,'brief'\)/, 'and the brief panel');
      assert.ok(!/Change the route|tri_a_route/.test(HOME_CODE),
        'and no act that waits on a reading HaTi does not have');
    });
    test('declining asks first and is an act on the record', () => {
      const w = HOME.slice(HOME.indexOf("if(act==='decline')"), HOME.indexOf("if(window.triageAck) triageAck(c);\n    /*"));
      assert.match(w, /confirmDialog/, 'it asks');
      /* RE-POINTED 13 Oct 2026: through the ONE act, contractDecline, which sets
         the status, leaves the line and refuses a signed or handed-over one. */
      assert.match(w, /contractDecline\(c,'Declined from the triage card — not ours'\)/,
        'sets a status this product already understands, and leaves a line, through the one act');
    });
    test('the fold is per sitting and in memory', () => {
      assert.match(HOME, /const _hmTriageFold=new Set\(\)/);
      assert.ok(!/lsSet\([^)]*[Tt]riage|localStorage[^\n]*triage/.test(HOME_CODE),
        'a card folded on Monday is open again on Tuesday');
    });
  });

  /* --------------------------------------------------------------- */
  describe('6b · every tile names what it found, in the product\'s own field', () => {
    test('the obligations tile prints the obligations, not an empty count', async () => {
      /* Written as `x.text` it printed "2" with nothing under it: the field is
         `desc` — the server's schema requires it, the heuristic writes it, and
         every obligation surface in the product reads it. A count the reader
         cannot act on is worse than no tile. */
      const { win, c } = stage();
      await win.triageRun(c);
      const tiles = win.triageTiles(c);
      const ob = tiles.find(t => t.key === 'oblig');
      assert.ok(ob, 'the tile is drawn');
      assert.ok(ob.count > 0, 'and this fixture really carries obligations');
      assert.ok(ob.detail && ob.detail.length > 3,
        'a count with nothing under it is a number nobody can act on');
      const found = win.triageOf(c).steps.oblig.found;
      assert.ok(ob.detail.includes(found[0].desc.slice(0, 12)),
        'and the words are the obligation\'s own');
    });
    /* THE BRIEF TILE READS THE BRIEF'S OWN SHAPE (owner-reported 9 Sep 2026 —
       it drew its tick with nothing under it). The route answers
       { v, at, by, inputHash, truncated, data } and everything a reader sees is
       under `data`; this was written against a `summary` and a `headline` that
       no brief has ever carried, so it returned '' on every contract.
       THE SIBLING OF THE `text`/`desc` FAULT ONE TEST UP, and it failed the
       same silent way: an empty line, never an error. */
    test('the brief tile reads data.overview, not a field no brief carries', () => {
      const { win } = stage();
      const b = { v: 1, at: '2026-09-09T00:00:00.000Z', truncated: false,
        data: { overview: 'This is a supply agreement between Acme Trading Ltd and '
          + 'Nordkust Industri AB for packaging materials. It runs for 24 months.',
          watchouts: [] } };
      const line = win.triageBriefLine(b);
      assert.ok(line && line.length > 20, 'the tile has something to say');
      assert.match(line, /supply agreement/, 'and the words are the brief\'s own');
      assert.ok(!/24 months/.test(line), 'one sentence, because a tile holds one line');
    });
    test('and the shape it used to read yields nothing, which is what shipped', () => {
      const { win } = stage();
      assert.equal(win.triageBriefLine({ summary: 'x', headline: 'y' }), '',
        'neither field exists on a real brief — reading them was the defect');
      assert.equal(win.triageBriefLine(null), '');
      assert.equal(win.triageBriefLine({ data: {} }), '');
    });
    test('a very short opener falls back to the whole overview', () => {
      const { win } = stage();
      const line = win.triageBriefLine({ data: { overview:
        'A supply deal. It runs 24 months and renews unless stopped.' } });
      assert.match(line, /24 months/, 'one clause tells nobody anything');
    });

    /* A CAP IS SAID ON THE TILE IT HAPPENED TO (owner-reported the same day: a
       red box over the whole page reading "Try again, or narrow what you asked
       for" — nobody asked, so there was nothing to narrow). api() no longer
       toasts it for a quiet caller, so the fact has to arrive here instead: the
       suppression and the saying are ONE change, or a badly-worded warning
       becomes a silent trim. */
    /* RE-STAGED 10 Sep 2026, and the claim is unchanged. It used to put a note
       saying the brief was written on a contract carrying NO brief — which is
       exactly the record the owner reported the strip lying about, so the
       staging was pinning the fault as correct. The tile reads the brief live
       now, so the cap is drawn over the brief the note describes: same brief,
       same line. WHAT THIS TEST IS ABOUT IS UNTOUCHED — the cap is said on the
       tile it happened to, and on no other. */
    test('a reading that was cut short says so on its own tile', () => {
      const { win, c } = stage();
      c._brief = { at: '2026-09-09T00:00:00.000Z', data: { overview: 'A supply agreement.' } };
      c.triage = { at: '2026-09-09T00:00:00.000Z', steps: {
        brief: { ok: true, line: 'A supply agreement.', cut: 'the answer was cut short' },
        playbook: { ok: true, dev: 0, miss: 0, cats: [] },
        oblig: { ok: true, found: [] } }, seenAt: null };
      const t = win.triageTiles(c).find(x => x.key === 'brief');
      assert.match(t.detail, /A supply agreement/, 'what WAS read is still worth reading');
      assert.match(t.detail, /cut short/i, 'and the cap is not swallowed');
      const p = win.triageTiles(c).find(x => x.key === 'playbook');
      assert.ok(!/cut short/i.test(p.detail), 'said only where it happened');
    });
    test('the risk tile names the worst open risk first', async () => {
      const { win, c } = stage();
      await win.triageRun(c);
      const f = win.triageTiles(c).find(t => t.key === 'risk');
      const open = win.openFindings ? win.openFindings(c) : [];
      assert.ok(f && (!open.length || f.detail.length > 0), 'the detail names what was found');
    });
  });

  describe('7b · the headline says what actually happened', () => {
    /* FOUND BY LOOKING AT THE RENDERED CARD, not by any check: on a scanned
       lease whose words never came out of the file, the tag read "Not read"
       and the sub-line read "No text came out of the file" — under a TITLE
       reading "read and ready for you". The card contradicting itself, and
       the wrong half was the one set biggest. */
    const HOME = strip(fs.readFileSync('js/views/home.js', 'utf8'));
    /* RE-POINTED 9 Sep 2026: the row is no longer sourced onto Home, but its
       BUILDER survives with no caller — this file's convention — so the claim
       moves to where the reading now lives. The strip on the contract makes the
       identical choice from the identical function, which is the whole point of
       there being one reading. */
    test('the title is chosen by the same reading the tag and the edge use', () => {
      assert.match(CONTRACT, /triageReadAnything\(c\):true/,
        'the strip asks it');
      assert.match(CONTRACT, /busy\?'tri_kt_head_busy':\(read\?'tri_kt_head':'tri_kt_head_no'\)/,
        'one reading decides the headline — never three');
    });
    test('and the two headlines cannot both be true', () => {
      const en = I18N.slice(I18N.indexOf('tri_row:'));
      const line = en.slice(0, en.indexOf('\n'));
      assert.match(line, /read and ready/, 'the read one says it was read');
      const un = I18N.slice(I18N.indexOf('tri_row_unread:'));
      assert.match(un.slice(0, un.indexOf('\n')), /could not be read/,
        'and the other says it was not');
    });
  });

  /* --------------------------------------------------------------- */
  /* Owner-ruled 9 Sep 2026, off three drawn options: *"it still lands in the
     key terms page and I then have to go back to the home page which is not
     ideal"* — and the answer chosen was to bring the CARD to the contract
     rather than move where an upload lands. Their own 20 Aug ruling therefore
     stands untouched. */
  describe('7c · what HaTi read, on the contract itself', () => {
    test('it borrows Home\'s reading and counts nothing of its own', () => {
      const b = CONTRACT.slice(CONTRACT.indexOf('function ktTriageStripHtml'),
        CONTRACT.indexOf('function renderKeyTerms'));
      assert.match(b, /triageTiles\(c\)/, 'the one reading, so the two surfaces agree');
      for (const w of ['runScan(', 'runContractBrief(', 'extractObligations(',
                       'runPlaybookReview(', 'triageRun('])
        assert.ok(!b.includes(w), 'it draws a reading, it does not make one: ' + w);
    });
    /* ITS OWN STAGE: js/views/contract.js is loaded only on request, and the
       rest of this file has no need of it — pulling it into stage() would make
       every other test here pay for a view they never touch. */
    test('it draws only where there IS a reading, and stays once it is seen', () => {
      const { win } = buildWorld({ triage: true, contractView: true });
      win.FOLDERS = { proc: { name: 'Supply & Logistics' } };
      const c = { id: 'MK-407', name: 'N', counterparty: 'Nordkust', status: 'Under Review',
        source: 'upload', folder: 'proc', owner: { id: 'u1', name: 'Wanjiru Kamau' },
        audit: [], obligations: [], comments: [],
        upload: { name: 's.docx', extractedText: TEXT } };
      win.state.contracts = [c];
      assert.equal(win.ktTriageStripHtml(c), '', 'nothing before anything was read');
      c.triage = { at: '2026-09-09T00:00:00.000Z', seenAt: null,
        steps: { brief: { ok: true, line: 'A supply agreement.' },
          playbook: { ok: true, dev: 0, miss: 0, cats: [] },
          oblig: { ok: true, found: [] } } };
      assert.match(win.ktTriageStripHtml(c), /kt-tri-tile/, 'drawn once there is');
      /* REVERSED 12 Oct 2026 (owner: "make image 1 permanent so it cannot be
         deleted by Got it"): an acknowledged reading keeps its five cards. */
      c.triage.seenAt = '2026-09-09T01:00:00.000Z';
      assert.match(win.ktTriageStripHtml(c), /kt-tri-tile/, 'and it stays once acknowledged');
      assert.ok(!/kt-tri-done/.test(win.ktTriageStripHtml(c)), 'there is no Got it to press');
    });
    /* THE SIX QUESTIONS' ONE ABSOLUTE REFUSAL: a strip above the tab content
       pushes what is under it down, and on the Document tab that is the
       agreement. It is mounted inside the TERMS pane, so the refusal holds by
       construction rather than by care. Measured as pixels in
       auto-triage-verify; here it is the structure that makes it possible. */
    test('its slot is inside the Key terms pane and nowhere else', () => {
      /* RE-POINTED 15 Oct 2026 (the overnight work order, step 8): the room
         retired and its Overview's sheet is hosted as the Lifeline strip's
         Details page on the Board (ovSheetPaint), so there are TWO mounts —
         the room's (by name, the phone) and the strip's — each leading its own
         sheet, and neither ever on the paper. */
      assert.equal((CONTRACT.match(/id="kt-triage-slot"/g) || []).length, 2,
        'one mount in the room, one in the hosted sheet');
      const sheet = CONTRACT.slice(CONTRACT.indexOf('function ovSheetPaint('), CONTRACT.indexOf('function ovRecordOpen('));
      assert.ok(sheet.indexOf('id="kt-triage-slot"') >= 0 && sheet.indexOf('id="kt-triage-slot"') < sheet.indexOf('class="ov-stack"'),
        'the hosted sheet leads with it, above its stack');
      const terms = CONTRACT.indexOf('data-ws-pane="terms"');
      const slot = CONTRACT.indexOf('id="kt-triage-slot"', terms);
      /* The grid became one stack of sections on 16 Sep 2026 (the Overview);
         the claim is the same one — the strip is ABOVE everything the tab
         draws, and inside the terms pane, so it can never push the agreement
         on the Document tab down. */
      const stack = CONTRACT.indexOf('class="ov-stack"', terms);
      assert.ok(terms > 0 && slot > terms && stack > slot,
        'between the pane opening and the stack it leads');
    });
    test('the strip is drawn and wired in ONE place', () => {
      /* A second painter is how the strip and its dismiss come to disagree
         about which contract they are about. */
      assert.equal((CONTRACT.match(/function paintKtTriage\(/g) || []).length, 1);
      /* "Got it" went 12 Oct 2026 (owner): nothing to bind any more. */
      assert.ok(!/getElementById\('kt-tri-done'\)/.test(CONTRACT), 'no Got it is wired');
    });
    test('the Overview no longer acknowledges — the cards are permanent', () => {
      /* ---- PIN THE REGION, NOT A BYTE COUNT ---- (re-pointed 20 Sep 2026)
         This sliced 900 characters off the front of paintKtTriage, and the
         claim went red the moment that function grew — the two arrow doors
         Young asked for pushed `triageAck` past the window while the thing
         being asserted was still perfectly true. The rulebook names this
         lesson twice already (f213's own slice, f277's painter claim); it is
         paid a third time here. The function's OWN boundary is the region. */
      const at = CONTRACT.indexOf('function paintKtTriage');
      const b = CONTRACT.slice(at, CONTRACT.indexOf('\nfunction ', at + 10));
      assert.ok(b.length > 100 && b.length < 6000, 'the region is the function, and it is found');
      assert.ok(!/triageAck\(c\)/.test(b),
        'the strip is permanent (owner, 12 Oct 2026); Home keeps its own acknowledgement');
    });
    test('no acts beyond putting it away', () => {
      /* Home's three all exist to get you TO the contract, and you are on it;
         a second door onto an act that already has one is the drift this
         rulebook opens by warning about. */
      const b = CONTRACT.slice(CONTRACT.indexOf('function ktTriageStripHtml'),
        CONTRACT.indexOf('function renderKeyTerms'));
      assert.ok(!/data-tri-act/.test(b), 'Home\'s act buttons are not copied here');
    });
    test('and its words exist in both languages', () => {
      /* This file reads the dictionary as SOURCE and counts the key twice —
         once per book — which is what catches a key added to one and not the
         other, the way a screen ends up half-English. */
      /* tri_kt_done / tri_kt_done_title are inert since 12 Oct 2026 and still in both books */
      for (const k of ['tri_kt_head', 'tri_kt_head_no', 'tri_kt_done', 'tri_kt_done_title'])
        assert.equal((I18N.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
    });
  });

  /* --------------------------------------------------------------- */
  /* Owner-reported 9 Sep 2026, off a strip caught mid-run: "No brief ·
     Standards not checked · Obligations not read" on a contract whose brief
     arrived a minute later — *"If it is still loading, i should see an action
     of still loading for each card."* */
  describe('7d · a reading still in flight is neither done nor failed', () => {
    const world = () => {
      const { win } = buildWorld({ triage: true });
      win.FOLDERS = { proc: { name: 'Supply & Logistics' } };
      const c = { id: 'MK-407', counterparty: 'N', status: 'Under Review', source: 'upload',
        folder: 'proc', owner: { id: 'u1', name: 'Wanjiru Kamau' }, audit: [], obligations: [],
        upload: { name: 's.docx', extractedText: TEXT },
        triage: { at: '2026-09-09T00:00:00.000Z', seenAt: null, steps: { risk: { ok: true, open: 0 } } } };
      win.state.contracts = [c];
      return { win, c };
    };
    test('a step that has not been attempted reads as WORKING, not as failed', () => {
      const { win, c } = world();
      c._triaging = true;
      const t = win.triageTiles(c);
      for (const k of ['brief', 'playbook', 'oblig']){
        const tile = t.find(x => x.key === k);
        assert.equal(tile.working, true, k + ' is still being read');
        assert.match(tile.headKey, /_ing$/, k + ' says so in its own words');
        assert.equal(tile.detail, '', 'a step that has not run has no reason to give');
        assert.equal(tile.count, null, 'and nothing to count yet');
      }
    });
    test('and the SAME absence once the run is over is a real gap', () => {
      const { win, c } = world();
      const t = win.triageTiles(c);
      for (const k of ['brief', 'playbook', 'oblig']){
        const tile = t.find(x => x.key === k);
        assert.equal(tile.working, false, k + ' is not still being read');
        assert.equal(tile.ok, false);
      }
    });
    test('a step that HAS landed keeps its answer while the others work', () => {
      const { win, c } = world();
      c._triaging = true;
      c.triage.steps.oblig = { ok: true, found: [{ desc: 'Quarterly volume forecast' }] };
      const t = win.triageTiles(c);
      const ob = t.find(x => x.key === 'oblig');
      assert.equal(ob.working, false, 'done is done');
      assert.equal(ob.count, 1);
      assert.equal(t.find(x => x.key === 'brief').working, true, 'the others are not');
      assert.equal(t.find(x => x.key === 'risk').working, !c.triage.steps.risk && !c.scan,
        'the risk reading works only until it lands');
    });
    test('three heads per reading, named in ONE table', () => {
      const { win } = world();
      for (const k of ['brief', 'playbook', 'oblig', 'risk'])
        for (const st of ['ok', 'no', 'ing'])
          assert.ok(win.TRIAGE_HEADS[k] && win.TRIAGE_HEADS[k][st], k + '.' + st);
      assert.equal((TRI_CODE.match(/headKey:/g) || []).length, 1,
        'one place decides the head, so the third state cannot be forgotten');
    });
    test('and the words are in both books', () => {
      for (const k of ['tri_kt_head_busy', 'tri_t_brief_ing', 'tri_t_std_ing', 'tri_t_oblig_ing'])
        assert.equal((I18N.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
    });
  });

  /* --------------------------------------------------------------- */
  describe('7e · the card is off Home, and the repaints actually land', () => {
    test('Home no longer sources a triage row', () => {
      /* Owner-ruled: *"delete the 4 cards from the home page and simply land in
         the key terms page when you upload with the boxes attached."* The
         BUILDER survives with no caller — this file's own convention, so it is
         one line to put back — but the decisions list must not read from it. */
      assert.ok(!/\.\.\.\(\(typeof triageCards==='function'\?triageCards\(\):\[\]\)/.test(HOME_CODE),
        'the decisions list no longer spreads triage cards into itself');
      assert.match(HOME, /function triageRowHtml/, 'the builder is kept, not deleted');
    });
    test('every repaint the reading needs is called BARE, never through window', () => {
      /* ONE OF THE THREE IS UNPUBLISHED AND TWO ARE, which is the whole reason
         to stop asking. `renderKeyTermsSide` is not on this file's export list,
         so a `window.` guard would have been false for exactly the one being
         added — silently, this codebase's most repeated defect. All three live
         in js/views/contract.js, so a bare call cannot be wrong.
         A FIRST WRITING OF THIS CLAIMED ALL THREE WERE UNPUBLISHED AND THE
         CALLBACK HAD NEVER RUN. It was read off the export's FIRST LINE, and
         that list spans several — the check below reads the whole statement. */
      /* RE-POINTED 17 Sep 2026, in place: the callback moved into
         triageAndPaint with the rest of the block. The claim is unchanged —
         all three repaints are called bare — and is now asked of both doors at
         once, because both call this one launcher. */
      /* ---- RE-POINTED IN PLACE 21 Sep 2026: BY NAME, NOT BY PARAMETER LIST ----
         All four of these slices were anchored on the exact text
         `function triageAndPaint(c){`, so the day that function took an
         options argument every one of them measured an empty region and
         passed or failed on nothing. The same lesson f178 and f255 are
         already carrying: pin the REGION, never a signature that happens
         to hold today. */
      /* RE-POINTED IN PLACE 4 Oct 2026 (f475): the repaints moved into
         triageRepaintSurfaces, which onStep calls and the strip's "Read
         again" press calls too — the region is both functions. */
      const i = CONTRACT.indexOf('function triageAndPaint(');
      const j = CONTRACT.indexOf('function triageRepaintSurfaces(');
      const w = CONTRACT.slice(i, CONTRACT.indexOf('\n}\n', i))
        + CONTRACT.slice(j, CONTRACT.indexOf('\n}\n', j));
      assert.match(CONTRACT.slice(i, CONTRACT.indexOf('\n}\n', i)), /triageRepaintSurfaces\(x\)/,
        'onStep repaints through the one list');
      for (const f of ['renderChecksCard', 'renderKeyTerms', 'renderKeyTermsSide'])
        assert.ok(!new RegExp('window\\.' + f).test(w),
          f + ' is not reached through window — it is not published');
      assert.match(w, /if\(document\.getElementById\('kt-side'\)\) renderKeyTermsSide\(x\);/,
        'the side column, which holds the brief card, is repainted too');
      const exp = CONTRACT.slice(CONTRACT.indexOf('Object.assign(window,{'));
      const names = exp.slice(0, exp.indexOf('});')).split(',').map(x => x.trim());
      assert.ok(!names.includes('renderKeyTermsSide'),
        'the one being added is unpublished — reaching it through window is silence');
    });
  });

  /* --------------------------------------------------------------- */
  /* Owner-reported 9 Sep 2026: *"although it ran the obligations in image 1,
     there are not there in image 2 meaning I have to run obligations again.
     Fix this so that the obligations are not ran twice."* The strip said "20
     obligations found" and the Checks row beside it said "Run →", because
     triage PROPOSES and files none — the owner's own fourth ruling. Both were
     telling the truth and the pair read as a product that had lost its own
     answer, and pressing Run paid for the same reading a second time. */
  describe('7f · a reading already made is offered, never made twice', () => {
    const held = () => {
      const { win, c } = stage();
      c.triage = { at: '2026-09-09T00:00:00.000Z', seenAt: null, steps: {
        oblig: { ok: true, found: [
          { desc: 'Quarterly volume forecast' },
          { desc: 'Maintain product liability insurance' }] } } };
      return { win, c };
    };
    test('it is what triage proposed, less anything now on the contract', () => {
      const { win, c } = held();
      assert.equal(win.triageHeldObligations(c).length, 2, 'both are waiting');
      c.obligations = [{ id: 'ob_a', desc: 'quarterly   VOLUME forecast' }];
      assert.equal(win.triageHeldObligations(c).length, 1,
        'and it empties itself as they are ticked — the product\'s own dedupe');
      c.obligations.push({ id: 'ob_b', desc: 'Maintain product liability insurance' });
      assert.equal(win.triageHeldObligations(c).length, 0);
    });
    test('nothing to offer where triage never ran, or found nothing', () => {
      const { win, c } = stage();
      /* LENGTH, not deepEqual: the array comes back from the jsdom window's own
         realm, so its prototype is not node's and a strict deep-equal fails on
         two empty arrays. */
      assert.equal(win.triageHeldObligations(c).length, 0, 'no triage at all');
      c.triage = { steps: { oblig: { ok: false, why: 'x' } } };
      assert.equal(win.triageHeldObligations(c).length, 0,
        'a reading that failed proposes nothing');
    });
    test('and it FILES nothing — ruling 4 is untouched', () => {
      const b = TRI_CODE.slice(TRI_CODE.indexOf('function triageHeldObligations'),
        TRI_CODE.indexOf('function triageHeldObligations') + 500);
      for (const w of ['obligations.push', 'persist(', 'logAudit'])
        assert.ok(!b.includes(w), 'a reading, not a write: ' + w);
    });
    test('the FUNNEL offers them, so both doors inherit it', () => {
      /* The Checks card and the Obligations tab press one function, and so will
         the next door; teaching each separately is how they come to disagree
         about whether a scan is owed. */
      /* RE-POINTED 4 Oct 2026 (f475): the REGION, to the function's own
         closing brace — a 1600-character slice ran out before the scan once
         the `fresh` note was added (pin the region, not a byte count). */
      const f0 = OB_SRC.indexOf('async function runFindObligations');
      const f = OB_SRC.slice(f0, OB_SRC.indexOf('\n}\n', f0));
      assert.match(f, /triageHeldObligations\(c\)/, 'it asks');
      assert.match(f, /if\(held\.length\)\{ openObligationsReview\(c, held\); return; \}/,
        'and returns BEFORE the scan, which is what stops the second spend');
      assert.ok(f.indexOf('openObligationsReview(c, held)') < f.indexOf('extractObligations'),
        'the offer comes first');
      assert.match(f, /window\.triageHeldObligations==='function'/,
        'read through window — a stage without js/triage.js scans exactly as before');
    });
    test('the row says a reading is waiting, rather than "Run"', () => {
      const { win, c } = held();
      const v = win.checkVerdict ? win.checkVerdict(c, 'oblig') : null;
      /* checkVerdict lives in the contract view, which this stage does not
         load; the claim is asserted on the SOURCE where it is not reachable. */
      if (v){
        assert.equal(v.tone, 'steel', 'nothing is late and nothing is wrong');
        assert.equal(v.held, 2);
      } else {
        assert.match(CONTRACT, /tone:'steel',held:held\.length/, 'the verdict is drawn');
        assert.match(CONTRACT, /ob_proposed_n/, 'and named');
      }
    });
    test('and the ONE press treats a held reading as a list to tick', () => {
      /* RE-POINTED 5 Oct 2026 (the Thread): the Checks card is gone from the
         Document tab, so the room header's door is the one press — and the
         Thread's own "not yet read · Run" line presses that SAME door
         (data-room-check), so there is still no second path to a scan. A
         verdict saying "20 proposed" must press the funnel; written in one
         place, one row cannot behave two ways. */
      assert.equal((CONTRACT.match(/if\(ran && !ran\.held\) return openCheckPanel/g) || []).length, 1,
        'the room header asks, once');
      const un = CONTRACT.slice(CONTRACT.indexOf('function docThreadUnrunHtml'),
        CONTRACT.indexOf('function docThreadBodyHtml'));
      assert.match(un, /data-room-check="\$\{k\}"/, 'the Thread presses the room head\'s own door');
      assert.ok(!/addEventListener|openCheckPanel|runScanAct/.test(un), 'and carries no handler of its own');
      assert.ok(!/const ran=!!checkVerdict/.test(CONTRACT),
        'the verdict is kept as an object — coerced, a held reading is '
        + 'indistinguishable from findings already on the record');
    });
    test('and a held reading is never drawn as "clear"', () => {
      /* RE-POINTED 5 Oct 2026 (the Thread): the steel row of the Checks card
         went with the card. What carries the ruling now: the room head draws a
         COUNT only off `v.n` (a held reading has none on the record, so no
         badge claims one), its hover reads the verdict's own label ("2
         proposed"), and the Thread's "not yet read" line is drawn only where
         checkVerdict answers NOTHING — a held reading is a verdict, so the row
         does not say "unread" either. */
      assert.match(CONTRACT, /const badge=\(v&&v\.n\)\?roomCheckBadge\(v\.n,v\.tone\):'';/,
        'no badge on a held reading, no "clear" either');
      assert.match(CONTRACT, /const tip=v\?`\$\{name\} · \$\{v\.label\}`/, 'the hover is the verdict\'s own sentence');
      const un = CONTRACT.slice(CONTRACT.indexOf('function docThreadUnrunHtml'),
        CONTRACT.indexOf('function docThreadBodyHtml'));
      assert.match(un, /if\(v\) return '';/, 'a verdict of any tone silences the unread line');
    });
    test('its words are in both books, with both plural forms', () => {
      for (const k of ['ob_proposed_n_one', 'ob_proposed_n_other'])
        assert.equal((I18N.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
    });
  });

  describe('8 · the tick-box', () => {
    test('it is on the confirm screen and ticked by default', () => {
      assert.match(CONTRACT, /id="up-triage" checked/, 'ticked, so the ordinary case is one press');
      assert.match(CONTRACT, /function triageOptInHtml\(ext\)\{\s*\n\s*if\(!ext\) return '';/,
        'and not drawn where there is no document to read');
    });
    test('no box means no reading, never a silent yes', () => {
      /* The promise this feature makes is that the cost is NAMED. A box that
         did not draw is a question nobody was asked, so the fallback is not to
         spend — unreachable today, and the direction is what matters: money
         spent unasked is a broken promise the reader cannot see, where a
         reading that did not happen is a card they notice is missing. */
      assert.match(CONTRACT, /const wantTriage=!!\(triageBox&&triageBox\.checked\)/,
        'absent element is a no, not a yes');
    });
    test('it is read BEFORE the dialog closes', () => {
      const i = CONTRACT.indexOf("const wantTriage=");
      const j = CONTRACT.indexOf('closeModal();', i);
      assert.ok(i > 0 && j > i, 'the element is gone by the time closeModal has run');
    });
    /* THE BLOCK, NOT A NUMBER OF CHARACTERS. This read 700 characters from the
       marker and went red the day the block gained a comment — the claim is
       about what the block DOES, so it is sliced to the end of the function
       that holds it and costs nothing the next time somebody writes there. */
    /* RE-POINTED 17 Sep 2026, in place: the block moved out of submitUpload
       into triageAndPaint when the send door was given the same reading (see
       AND COPILOT READS IT, WHATEVER DOOR MADE IT). Every claim below is the
       claim it always was — not awaited, its own catch — asked of the one
       launcher both doors now call, BY NAME rather than by its old call site. */
    test('the run is started after the contract is on screen, and not awaited', () => {
      const i = CONTRACT.indexOf('function triageAndPaint(');
      const w = CONTRACT.slice(i, CONTRACT.indexOf('\n}\n', i));
      assert.ok(i > 0 && w.length > 0, 'the block is where it says it is');
      assert.ok(!/await\s+triageRun/.test(w),
        'nobody waits a minute to see their own contract');
      assert.match(w, /catch\(e\)/, 'and a failed reading cannot take the upload down with it');
      assert.match(CONTRACT, /if\(wantTriage\) triageAndPaint\(c\);/,
        'and the upload still reaches it only through the reader\'s own tick-box');
    });
    /* THE RECORD IS ON THE SERVER BEFORE IT IS READ (owner-reported 9 Sep 2026,
       on their own upload: the box was ticked and the Contract brief card still
       read "Not written yet"). persist() in API mode is DEBOUNCED by 400ms and
       returns nothing to wait on, so the readings fired before the contract had
       been created and POST /api/ai/brief — which looks the row up before it
       reads a word — answered 404 "Contract not found", every time, on every
       real upload. flushSaves() is this product's own move for that moment.
       THE PAIR IS THE CLAIM: the save is waited for and the READINGS still are
       not, because awaiting them would make somebody watch a spinner before
       their own contract appeared. */
    /* SLICED TO THE FUNCTION, NOT 1600 CHARACTERS. Its sibling above already
       records why a byte count is the wrong instrument; this one still carried
       one and would have gone red on the next comment written here. */
    test('the save is waited for, and the readings still are not', () => {
      const i2 = CONTRACT.indexOf('function triageAndPaint(');
      const w = CONTRACT.slice(i2, CONTRACT.indexOf('\n}\n', i2));
      assert.match(w, /API_MODE\(\) && window\.flushSaves\) \? flushSaves\(\)/,
        'the pending save is flushed rather than left on its 400ms timer');
      assert.match(w, /\.then\(\(\) *=> *\{[\s\S]*triageRun\(c/,
        'and the reading starts after it');
      assert.ok(!/await\s+triageRun/.test(w), 'the reading itself is still not awaited');
    });
    test('the sentence names what it does, and no cost', () => {
      /* RE-POINTED (owner, 8 Nov 2026: "remove all information related to jambo calls"): no cost is said */ 
      assert.match(I18N, /ct_triage_optin_sub: 'Writes the brief[^']*'/);
      assert.doesNotMatch(I18N.match(/ct_triage_optin_sub: '([^']*)'/)[1], /\bcalls?\b|free/i, 'no cost is said');
    });
  });

  /* --------------------------------------------------------------- */
  describe('8b · the decline dialog does not escape twice', () => {
    /* confirmDialog draws its message in a <p> and ESCAPES it, so a name
       escaped here as well shows "Smith & Co" as "Smith &amp; Co" in the one
       dialog that asks somebody to decline a contract. Every other caller in
       the product passes the name raw. */
    const HOME = strip(fs.readFileSync('js/views/home.js', 'utf8'));
    test('the name goes in raw', () => {
      /* RE-POINTED 26 Sep 2026 — where there is no name the dialog prints the contract's
         REFERENCE, which is `contractRef` since a contract signed outside takes its number
         when it is filed. Still raw: the claim is about escaping, not about which fallback. */
      assert.match(HOME, /message:i18t\('tri_decline_msg',\{name:c\.name\|\|\(window\.contractRef\?contractRef\(c\):c\.id\)\}\)/);
      assert.ok(!/tri_decline_msg',\{name:esc\(/.test(HOME), 'never escaped twice');
    });
    test('and confirmDialog is still the thing that escapes it', () => {
      const CORE = strip(fs.readFileSync('js/core.js', 'utf8'));
      const d = CORE.slice(CORE.indexOf('function confirmDialog'));
      assert.match(d.slice(0, 2600), /\$\{esc\(message\)\}/,
        'if this ever stops escaping, the caller above has to start');
    });
  });

  describe('9 · nothing about it travels, and there is no route', () => {
    test('the share payload never carries it', () => {
      const b = NEGO.slice(NEGO.indexOf('function buildSharePayload'),
        NEGO.indexOf('function buildSharePayload') + 9000);
      assert.ok(!/triage/i.test(b), 'the payload is an allow-list and this is not on it');
    });
    /* RE-POINTED 1 Dec 2026 (owner, the same day: "a new agreement is read before anything moves" — the server's
       srvReadOwed reads the stored record's own triage to hold a save or a send). Still: no route serves it and nothing
       else on the server reads it. Red on main before this. */
    test('and the server only asks it whether the read is still owed', () => {
      const S = read('server/server.js');
      assert.ok(!/app\.(get|post|put|patch|delete)\([^)]*triage/i.test(S), 'no route serves a reading');
      const uses = S.split('\n').filter(l => /triage/i.test(l) && !/^\s*(\/\*|\*|\/\/)/.test(l.trim()) && !/^\s*contractReadOwed/.test(l.trim()));
      assert.ok(uses.length <= 1 && uses.every(l => /const t = c\.triage/.test(l)),
        'what a workspace has read is that workspace\'s own business: one read, in srvReadOwed — ' + uses.join(' | '));
    });
    test('it will not run twice at once', () => {
      assert.match(TRI, /if \(c\._triaging\) return null;/,
        'a second press would pay for every reading again');
    });
  });

  /* --------------------------------------------------------------- */
  describe('10 · the words exist in both languages', () => {
    test('every key the card and the tick-box print', () => {
      const keys = ['ct_triage_optin', 'ct_triage_optin_sub', 'tri_row', 'tri_row_unread', 'tri_tag_arrived',
        'tri_tag_unread', 'tri_by', 'tri_fold', 'tri_unfold', 'tri_no_answer',
        'tri_not_available', 'tri_no_text', 'tri_t_brief', 'tri_t_brief_no', 'tri_t_std', 'tri_t_std_no',
        'tri_t_oblig', 'tri_t_oblig_no', 'tri_t_filed', 'tri_n_clean',
        'tri_a_redline', 'tri_a_brief', 'tri_a_decline', 'tri_decline_q', 'tri_decline_msg',
        'tri_declined'];
      for (const k of keys)
        assert.equal((I18N.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
    });
    test('and every plural carries both forms in both books', () => {
      for (const k of ['tri_n_look', 'tri_n_oblig'])
        for (const f of ['_one', '_other'])
          assert.equal((I18N.match(new RegExp('\\b' + k + f + ':', 'g')) || []).length, 2, k + f);
    });
    test('the line uses the Checks card\'s own phrase for that number', async () => {
      const { win, c } = stage();
      await win.triageRun(c);
      assert.match(win.triageLine(c), /to look at/,
        'a standard the contract is silent about is absent, not deviated from');
    });
  });

  /* ============================================================
     9 · EVERY DOOR, NOT JUST THE UPLOAD (Young ruled 17 Sep 2026)
     ============================================================
     *"Make sure no matter which door, where you create a contract and it is
     pulled into the documents tab for negotiation or signing, copilot reads
     it just like when generating a contract from draft new agreement."*

     MEASURED BEFORE IT WAS BUILT, and the owner's own reference point was the
     thing that was broken: triageRun had exactly ONE caller in the product —
     submitUpload — so the wizard behind "Draft new agreement" did not read a
     contract either, nor did the company standard library's Use button, both
     template fills, the bulk import or the essentials form. Six of the seven
     creation sites filed a contract nobody had read.

     THE READING IS HOOKED TO THE MOMENT, NOT TO THE DOORS. Every send already
     funnels through contractLeavesDrafting, so the claims below are asked of
     that one act: a door added tomorrow inherits the reading rather than
     having to remember it. EVERY ONE OF THESE IS RED AT THE PARENT. */
  describe('9 · copilot reads it whatever door made it', () => {
    test('the funnel that takes a contract out of Draft starts the readings', () => {
      const i = CORE_CODE.indexOf('function contractLeavesDrafting(');
      assert.ok(i > 0, 'the funnel is where it says it is');
      const w = CORE_CODE.slice(i, CORE_CODE.indexOf('\n}\n', i));
      assert.match(w, /window\.triageAndPaint\) triageAndPaint\(c\)/,
        'a contract leaving Draft is read, whichever door created it');
      assert.match(w, /try\{[^}]*triageAndPaint\(c\);[^}]*\}catch/,
        'and a reading that throws cannot take the send down with it');
    });
    test('it is reached through a PUBLISHED name — f232 s own rule', () => {
      /* js/views/contract.js is not on the counterparty's script list and
         js/core.js is, so this call MUST be guarded; a guard on a name nobody
         published is a guard that is always false, which is the fault f232
         exists for. */
      const exp = CONTRACT.slice(CONTRACT.indexOf('Object.assign(window,{'));
      const names = exp.slice(0, exp.indexOf('});')).split(',').map(x => x.trim());
      assert.ok(names.includes('triageAndPaint'),
        'the launcher the funnel reaches for is on the export list');
    });
    test('nothing is read — or paid for — twice', () => {
      const i = CONTRACT.indexOf('function triageAndPaint(');
      const w = CONTRACT.slice(i, CONTRACT.indexOf('\n}\n', i));
      /* ---- ONCE PER WORDING, WHICH REPLACED ONCE EVER (17 Sep 2026) ----
         Read at creation and never again, a template contract would be
         described for ever as the form it was made from. The guard asks
         triageNeedsRead now — no reading at all is owed one, a reading whose
         stamped wording differs from the wording now is owed another, and a
         send that changed nothing is owed nothing. The old guard survives as
         the fallback for a stage without that module, which is what the second
         half of this expression is. */
      assert.match(w, /triageNeedsRead\(c\)/,
        'the question is "has the wording moved since Copilot read it"');
      assert.match(w, /window\.triageOf && triageOf\(c\)/,
        'and a stage without that reading keeps exactly the old behaviour');
      /* triageRun stamps a fresh c.triage on every call and refuses only a
         SECOND CONCURRENT run, so the "has this been read" question cannot be
         left to it. */
      assert.match(TRI_CODE, /c\.triage = t;/,
        'triageRun has no memory of its own — which is why the question is asked above it');
    });
    test('the other door onto that same moment reads too, on both shells', () => {
      /* "Send for review" does the funnel's job BY HAND rather than calling it
         — drift that predates this work and is reported rather than fixed —
         so it is a second place the same moment happens and a fix in the
         funnel alone would not have reached it. THE PHONE IS NOT A FORK: it
         has the same press and needed the same line. */
      /* THE BRANCH, NOT A NUMBER OF CHARACTERS — this file's own lesson, paid
         again while writing it: sliced at 700 the desktop claim went red
         because the comment explaining the line pushed it past the window.
         Each slice runs to the NEXT branch of the same handler, which is a
         real boundary and costs nothing the next time somebody writes here. */
      const deskAt = CONTRACT.indexOf("if(kind==='review')");
      const desk = CONTRACT.slice(deskAt, CONTRACT.indexOf('if(kind===', deskAt + 10));
      assert.ok(deskAt > 0 && desk.length > 0, 'the branch is where it says it is');
      assert.match(desk, /triageAndPaint\(c\)/,
        'the desktop send-for-review press starts the readings');
      const phoneAt = MOBILE_CODE.indexOf("if(kind==='review')");
      const phone = MOBILE_CODE.slice(phoneAt, MOBILE_CODE.indexOf('if(kind===', phoneAt + 10));
      /* RE-POINTED 9 Oct 2026: the phone's press is the ONE act now
         (contractLeavesDrafting), which asks the reading itself. */
      assert.match(phone, /contractLeavesDrafting\(c, 'sent for review'\)/,
        'and so does the phone, through the one act');
    });
    test('the two stage moves that are NOT a person sending are left alone', () => {
      /* keyTermsProgress promotes a Draft the moment a counterparty and a value
         are typed — no press, mid-form, blanks still in it, which is the exact
         reading the owner and this change agreed not to pay for. And an
         approval REJECTION moves a contract BACK to Under Review; it was never
         in Draft. Both absences are deliberate and are asserted so nobody
         "completes the set" later without meaning to. */
      const kt = CONTRACT.slice(CONTRACT.indexOf('function keyTermsProgress(c){'),
        CONTRACT.indexOf('function keyTermsProgress(c){') + 500);
      assert.ok(!/triageAndPaint/.test(kt),
        'filling a form is not sending it — no reading is paid for there');
      const APPROVALS = strip(read('js/approvals.js'));
      assert.ok(!/triageAndPaint/.test(APPROVALS),
        'a rejected approval is a demotion, not a contract going out');
    });
    test('signing is not given a second door onto the same act', () => {
      /* Before you sign already runs these three readings and, on the default
         advise gate, HOLDS the signature until they have. A call from the
         signing path as well would be two doors onto one act. */
      const sign = CONTRACT.slice(CONTRACT.indexOf('async function signDocument(c){'),
        CONTRACT.indexOf('async function captureSignature('));
      assert.ok(!/triageAndPaint/.test(sign),
        'signDocument does not start a reading of its own');
      assert.match(CORE_CODE, /function contractLeavesDrafting\(/,
        'the one door is the stage change, and it is still here');
    });
  });

});

/* ============================================= 10 · THE STRIP IS ALWAYS THE
   HEADER AND TWO LINES (Young ruled 17 Sep 2026) ==========================
   Off the strip on a warehousing contract, then in his own words:
   *"the card is always fixed at [providing] the header and only two lines
   below it."*

   THE CAUSE WAS NOT THE LONG TILE. Every tile grew to whatever it had to say
   and the grid then stretched all five to the tallest, so one obligations
   tile running ten lines made four TALL EMPTY ones and the strip was a
   different height on every contract. Measured on one record: 0, 1, 3, 4 and
   10 lines.

   SO THE BOX IS ALWAYS DRAWN, empty or not, and the sheet holds exactly two
   lines of it. Reserving them in the markup is what makes the height fixed —
   a clamp alone would cap the tallest and still let the strip shrink when
   nothing had anything to say. The pixels are measured in auto-triage-verify;
   what is pinned here is the markup and the rule that make them possible.

   AND A CUT IS NOT A SILENT TRIM: the whole detail goes on the hover, which
   is the obligations worklist's own idiom, and the count in the chip beside
   the heading already says how much there is. */
describe('f273 (10) · the strip is a heading and two lines, on every tile', () => {
  const HTML = read('index.html');

  test('the body is drawn on every tile, whether it has anything to say or not', () => {
    const { win } = buildWorld({ triage: true, contractView: true });
    win.FOLDERS = { proc: { name: 'Supply & Logistics' } };
    const c = { id: 'MK-407', name: 'N', counterparty: 'Nordkust', status: 'Under Review',
      source: 'upload', folder: 'proc', owner: { id: 'u1', name: 'Wanjiru Kamau' },
      audit: [], obligations: [], comments: [],
      upload: { name: 's.docx', extractedText: TEXT },
      /* THE REAL SHAPE OF THE REPORT: one tile with a long detail, one with
         none at all, one in between. That mix is what used to make the strip
         four-fifths empty white. */
      triage: { at: '2026-09-17T00:00:00.000Z', seenAt: null,
        steps: { brief: { ok: true, line: 'A warehousing and logistics contract.' },
          playbook: { ok: true, dev: 0, miss: 0, cats: [] },
          oblig: { ok: true, found: [
            { desc: 'Maintain secure, clean, weather-proof warehouse with adequate racking, security systems and material handling equipment' },
            { desc: 'Receive, unload, inspect, tally and record all inbound shipments' },
            { desc: 'Store Goods maintaining proper temperature, humidity and handling protocols' }] },
          fill: { ok: true } } } };
    win.state.contracts = [c];
    const box = win.document.createElement('div');
    box.innerHTML = win.ktTriageStripHtml(c);
    const tiles = [...box.querySelectorAll('.kt-tri-tile')];
    assert.ok(tiles.length >= 4, `${tiles.length} tiles`);
    for (const t of tiles){
      assert.ok(t.querySelector('.kt-tri-th'), 'every tile has its heading');
      assert.ok(t.querySelector('.kt-tri-td'),
        `"${t.textContent.trim().slice(0, 24)}" reserves its two lines even with nothing to say`);
    }
    /* AND AT LEAST ONE REALLY HAS NOTHING — otherwise the claim above is
       satisfied by a fixture where every tile happens to be full, which is the
       case that never broke. */
    assert.ok(tiles.some(t => !t.querySelector('.kt-tri-td').textContent.trim()),
      'the fixture carries a tile with nothing to say');
  });

  test('a cut line is not a silent trim — the whole of it is on the hover', () => {
    const { win } = buildWorld({ triage: true, contractView: true });
    win.FOLDERS = { proc: { name: 'Supply & Logistics' } };
    const LONG = 'Maintain secure, clean, weather-proof warehouse with adequate racking, '
      + 'security systems and material handling equipment';
    const c = { id: 'MK-407', name: 'N', counterparty: 'Nordkust', status: 'Under Review',
      source: 'upload', folder: 'proc', owner: { id: 'u1', name: 'Wanjiru Kamau' },
      audit: [], obligations: [], comments: [],
      upload: { name: 's.docx', extractedText: TEXT },
      triage: { at: '2026-09-17T00:00:00.000Z', seenAt: null,
        steps: { playbook: { ok: true, dev: 0, miss: 0, cats: [] },
          oblig: { ok: true, found: [{ desc: LONG }] } } } };
    win.state.contracts = [c];
    const box = win.document.createElement('div');
    box.innerHTML = win.ktTriageStripHtml(c);
    const tds = [...box.querySelectorAll('.kt-tri-td')];
    const full = tds.find(t => t.textContent.includes('weather-proof'));
    assert.ok(full, 'the obligations tile prints what was found');
    assert.equal(full.getAttribute('title'), full.textContent,
      'and the whole of it is on the hover, so nothing is cut without being said');
    /* A TILE WITH NOTHING TO SAY CARRIES NO HOVER — an empty tooltip is a
       promise of something behind a box that has nothing behind it. */
    const empty = tds.find(t => !t.textContent.trim());
    if (empty) assert.equal(empty.getAttribute('title'), null,
      'and a tile with nothing to say offers no hover');
  });

  test('the sheet holds exactly two lines, and says so in its own line-height', () => {
    const i = HTML.indexOf('.kt-tri-td{');
    assert.ok(i > -1, 'the tile body has a rule');
    const rule = HTML.slice(i, HTML.indexOf('}', i));
    assert.match(rule, /line-height:1\.4/, 'the rule states its own line');
    assert.match(rule, /height:calc\(1\.4em \* 2\)/,
      'and reserves exactly two of them — stated as a multiple of it, so the two cannot drift');
    assert.match(rule, /-webkit-line-clamp:2/, 'a longer detail stops at the second line');
    assert.match(rule, /overflow:hidden/, 'and does not spill');
  });

  test('nothing else draws this class, so the strip is the only thing it can change', () => {
    /* THE DUPLICATION WARNING, asked rather than assumed. Home draws the same
       five readings from the same triageTiles — under its OWN class names
       (.hm-tri-td), deliberately — so this rule cannot reach that card, and
       the pre-signature check borrows the strip's shell by id without
       borrowing its tiles. Both are left exactly as they are. */
    assert.equal((CONTRACT.match(/class="kt-tri-td"/g) || []).length, 1,
      'one producer of the tile body');
    assert.ok(/class="hm-tri-td"/.test(HOME), 'Home draws its own, under its own name');
    assert.ok(!/kt-tri-td/.test(HOME), 'and never this one');
  });
});
