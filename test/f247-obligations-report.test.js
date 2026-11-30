/* f247 — WHERE OBLIGATIONS GO QUIET (26 Aug 2026)
   ========================================================================
   A fourth surface under Insights, between Negotiation friction and Contract
   graph. The friction tab asks where deals get STUCK; this one asks where
   promises get FORGOTTEN — the quieter failure, because a stalled negotiation
   has somebody waiting on it and a dropped obligation has nobody at all.

   THE CLAIM THE WHOLE PAGE RESTS ON is "no email will be sent about this",
   and that is not an opinion this page may hold on its own: the sweep in
   server/server.js is what actually sends. So the milestones are mirrored and
   this file asserts they still AGREE — a page confidently contradicting the
   thing that sends the mail is worse than no page.

   AND THE GUARD THAT ATE THE FIRST BUILD is pinned here by name. renderIntel
   carried a bare ['frame','map','friction'] whitelist written out separately
   from the tab row: the new button drew, the press registered, the page redrew
   the OVERVIEW, and nothing anywhere said why. It is one list now and both
   read it. That fault is invisible in the source of either half, which is
   exactly why it is a test rather than a comment.

   THE COMPUTED HALF IS IN obligations-report-verify, deliberately: whether a
   bar is on screen, whether the ours/theirs pair is tellable apart in both
   themes, and whether the page scrolls sideways on a laptop are questions
   jsdom cannot answer at all. The SHAPE and the RULES are here; what DRAWS is
   there, and the two name each other. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const IG = read('js/views/intelligence.js');
const SRV = read('server/server.js');
const I18N = read('js/i18n.js');
/* Comments carry the arguments in this codebase and would answer half of
   these assertions by accident. Every claim that reads source strips them. */
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const IG_CODE = strip(IG);

/* The body of one top-level function, by brace matching from its signature. */
function bodyOf(src, name){
  const i = src.indexOf('function ' + name + '(');
  assert.ok(i >= 0, name + ' is not declared in this file');
  let j = src.indexOf('{', i), d = 0;
  for (let k = j; k < src.length; k++){
    if (src[k] === '{') d++;
    else if (src[k] === '}' && --d === 0) return src.slice(j, k + 1);
  }
  throw new Error('unbalanced braces in ' + name);
}

const day = off => { const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+off);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };

/* A book with one of every reason an obligation goes quiet, and one of every
   reason it does not. Staged through the record's own shape — the report is a
   reading of stored contracts and nothing else writes to it. */
function stage(){
  const w = buildWorld({ intelView: true });
  const win = w.win;
  win.getUsers = () => ([
    { id: 'u1', name: 'Amina Otieno', email: 'amina@example.co.ke' },
    { id: 'u2', name: 'No Address',   email: '' },
  ]);
  const ob = o => Object.assign({ id: 'ob_' + Math.random().toString(36).slice(2,8),
    desc: 'A duty', due: '', recurring: 'none', assignee: '', status: 'open' }, o);
  const c = (id, o) => Object.assign({ id, name: id, counterparty: 'Nordkust',
    status: 'Signed', obligations: [] }, o);
  win.state = { contracts: [
    c('MK-1', { obligations: [
      /* REACHABLE — a date the product can read and somebody it can write to. */
      ob({ desc: 'Quarterly report', due: day(12), assignee: 'Amina Otieno', recurring: 'quarterly' }),
      /* Overdue but still inside the sweep's last milestone: a mail is still to
         come. Day 1, since Our promises (27 Sep 2026) ends our side there. */
      ob({ desc: 'Pay the invoice',  due: day(-1), assignee: 'Amina Otieno' }),
      /* SILENT · every milestone spent. */
      ob({ desc: 'Rebate recon',     due: day(-12), assignee: 'Amina Otieno' }),
      /* SILENT · no date at all. */
      ob({ desc: 'Serve notice',     due: '',       assignee: 'Amina Otieno' }),
      /* SILENT · a date nothing can parse. */
      ob({ desc: 'On completion',    due: 'on completion', assignee: 'Amina Otieno' }),
      /* SILENT · nobody named. */
      ob({ desc: 'Insurance cert',   due: day(30),  party: 'theirs' }),
      /* SILENT · named, but not a member of this workspace. */
      ob({ desc: 'Send forecast',    due: day(45),  assignee: 'Someone Who Left' }),
      /* Done, and a standing commitment nothing replaced. */
      ob({ desc: 'Old monthly',      due: day(-200), recurring: 'monthly',
           assignee: 'Amina Otieno', status: 'done' }),
      /* Done, but the same commitment is still open beside it — NOT stopped. */
      ob({ desc: 'Live annual',      due: day(-300), recurring: 'annual',
           assignee: 'Amina Otieno', status: 'done' }),
      ob({ desc: 'Live annual',      due: day(60),   recurring: 'annual',
           assignee: 'Amina Otieno' }),
    ] }),
    c('MK-2', { status: 'Signed' }),
    c('MK-3', { status: 'Under Review' }),
    c('MK-4', { status: 'Draft' }),
    /* Neither of these is in the live book. */
    c('MK-5', { status: 'Declined', obligations: [ob({ desc: 'Ignore me', due: day(5) })] }),
    c('MK-6', { status: 'Signed', archived: { at: day(-1) },
      obligations: [ob({ desc: 'Ignore me too', due: day(5) })] }),
  ] };
  return { win, d: win.intelObligationsData() };
}

describe('f247 · the tab is one list, read by the row AND the guard', () => {
  test('obligations sits after friction, and every tab is labelled', () => {
    /* REVERSED IN PLACE 2 Sep 2026, when payment terms became the fifth tab.
       This pinned the whole list as a LITERAL, and what it was ever about is
       this tab's own PLACE and the fact that one list feeds the row and the
       guard -- so a literal made every later tab a test edit rather than a
       decision. Pin the relation, not the membership; f267 owns where payment
       terms sits, because that is its own ruling. */
    const w = buildWorld({ intelView: true });
    const tabs = [...w.win.IG_TABS];
    assert.ok(tabs.includes('obligations'), 'the tab is still on the row');
    assert.equal(tabs.indexOf('obligations'), tabs.indexOf('friction') + 1,
      'it reads after negotiation friction');
    /* REVERSED IN PLACE 3 Oct 2026 (Young: Home is the board and the map;
       "keep Insights for the detailed tabs"): the contract graph left this
       row for Home's Board | Explorer switch, so it no longer reads last
       here — it does not read here at all (f447 owns that ruling). */
    assert.ok(!tabs.includes('map'), 'the contract graph lives on Home now');
    tabs.forEach(k => assert.ok(w.win.IG_TAB_LABEL[k],
      k + ' carries a label key, or the row draws a blank tab'));
  });

  test('the guard reads the list rather than writing its own out', () => {
    /* The exact shape of the fault: a bare array literal of tab names beside
       an intel.tab test. Whatever the row draws, that guard decides what the
       page may show, and the two drifted the moment a fourth tab arrived. */
    assert.ok(/IG_TABS\.indexOf\(intel\.tab\)\s*<\s*0/.test(IG_CODE),
      'renderIntel must test intel.tab against IG_TABS');
    assert.ok(!/\[\s*'frame'\s*,[^\]]*\]\s*\.indexOf\(intel\.tab\)/.test(IG_CODE),
      'a bare array of tab names is what silently sent every new tab back to the frame');
  });

  test('the row is built from the list, and its labels are KEYS not resolved strings', () => {
    assert.ok(/IG_TABS\.map\(k=>tabBtn\(k,\s*i18t\(IG_TAB_LABEL\[k\]\)\)\)/.test(IG_CODE),
      'the tab row must be built from IG_TABS');
    const w = buildWorld({ intelView: true });
    /* An object literal holding i18t(...) freezes whatever language was current
       at load — the getter trap this codebase has recorded four times over. */
    w.win.IG_TABS.forEach(k => assert.match(String(w.win.IG_TAB_LABEL[k]), /^[a-z_0-9]+$/,
      k + ' must map to a dictionary KEY, not a translated label'));
  });

  test('the tab has a home in renderIntel and its own scrolling body', () => {
    /* the Insights page draws it; Home, which borrows this page for its map, does not (3 Oct 2026) */
    assert.ok(/if\((?:!onHome&&)?intel\.tab==='obligations'\)\{/.test(IG_CODE));
    assert.ok(/id="ig-oblig"/.test(IG_CODE));
    assert.ok(/intelObligationsHtml\(\)/.test(IG_CODE));
  });
});

describe('f247 · counting is not drawing', () => {
  const data = bodyOf(IG_CODE, 'intelObligationsData');
  const html = bodyOf(IG_CODE, 'intelObligationsHtml');

  test('the counter draws nothing', () => {
    assert.ok(!/<div|<span|<section|style="/.test(data), 'intelObligationsData emits markup');
    assert.ok(!/i18t\(/.test(data), 'intelObligationsData resolves a label');
  });

  test('the renderer counts nothing', () => {
    assert.ok(!/state\.contracts/.test(html),
      'intelObligationsHtml reads the book — every figure must come from the data object');
    assert.ok(/intelObligationsData\(\)/.test(html));
  });

  test('neither half reaches a route', () => {
    /* This is a reading of the caller's own already-scoped bootstrap, exactly
       as the precedent model is. There must never be a route: the numbers are
       this workspace's and never travel. */
    [['data', data], ['html', html]].forEach(([n, src]) => {
      assert.ok(!/\bapi\(/.test(src), n + ' calls api()');
      assert.ok(!/\bfetch\(/.test(src), n + ' calls fetch()');
      assert.ok(!/['"]ai\//.test(src), n + ' reaches an AI route');
    });
  });

  test('it borrows every reading and re-derives none', () => {
    /* RE-POINTED 28 Sep 2026 (the Reminder Line): the per-obligation reading
       moved into obReminderOf, the ONE predicate the count and the line both
       ask, so "the counter" is that function and the data function together. */
    const pred = bodyOf(IG_CODE, 'obReminderOf');
    assert.ok(/obReminderOf\(o,\s*c\)/.test(data), 'the counter asks the one predicate');
    ['obligationDue', 'obState', 'obligationIsTheirs', 'daysUntil']
      .forEach(f => assert.ok(new RegExp('\\b' + f + '\\b').test(data + pred), 'must ask ' + f));
    /* A second copy of "is this a date" or "is this overdue" is how two screens
       come to disagree about the same commitment. */
    assert.ok(!/Date\.parse\(/.test(data + pred), 'the counter parses a date itself');
    assert.ok(!/new Date\([^)]*T00:00:00/.test(data + pred), 'the counter does its own day arithmetic');
  });
});

describe('f247 · the silence test mirrors the sweep that actually sends', () => {
  test('the thresholds are named, and they are the ones the server fires on', () => {
    assert.ok(/const OB_LAST_OWNED = -4, OB_LAST_UNOWNED = -1, OB_BRIEF_FLOOR = -30;/.test(IG_CODE));
    /* OUR side is runOurPromises (27 Sep 2026): 7 before, the day, the day after. */
    assert.ok(/const OB_LAST_OURS = -1;/.test(IG_CODE));
    assert.ok(/const MILESTONE = \{ 7: 'soon', 0: 'today', \[-1\]: 'overdue' \};/.test(SRV), 'Our promises moved its milestones');
    assert.ok(/if \(String\(o\.party\) !== 'theirs'\) return;/.test(SRV), 'the sweep keeps only their side');
    /* Read off server/server.js, so a change to the sweep fails HERE rather
       than leaving the page quietly claiming the wrong thing. */
    /* RE-POINTED 30 Nov 2026 (Deep Check R19-1): fireTo counts once the mail went, so the caller no longer does
       `od === N && fireTo(...)) queued++` — the same days, read as `if (od === N) fireTo(` */
    assert.ok(/od === -4(?: &&|\)) fireTo\(/.test(SRV), 'the escalation no longer fires on day 4');
    assert.ok(/od === -1(?: &&|\)) fireTo\(/.test(SRV), 'the owner overdue mail no longer fires on day 1');
    assert.ok(/\} else if \(od === -1 && fire\(/.test(SRV),
      'the unowned admin note no longer fires once on day 1');
    assert.ok(/od <= 7 && od >= -30/.test(SRV), 'the daily brief window has moved off 30 days');
  });

  test('an obligation with no readable date can never be reminded about', () => {
    const { d } = stage();
    assert.equal(d.why.nodate, 1);
    assert.equal(d.why.unreadable, 1);
  });

  test('nobody named, and a name that is not a member, are told apart', () => {
    const { d } = stage();
    assert.equal(d.why.noowner, 1, 'the "theirs" obligation with no chaser');
    assert.equal(d.why.gone, 1, 'Someone Who Left');
  });

  test('past the last milestone counts as spent — and one still inside it does not', () => {
    const { d } = stage();
    assert.equal(d.why.spent, 1, 'only the one 12 days overdue');
  });

  test('the headline counts each obligation once and says so when rows overlap', () => {
    const { d } = stage();
    /* Five silent: spent, nodate, unreadable, noowner, gone. */
    assert.equal(d.silent, 5);
    assert.equal(d.reasonSum, Object.values(d.why).reduce((a, b) => a + b, 0));
    assert.equal(d.silentOverlap, Math.max(0, d.reasonSum - d.silent));
  });

  test('a reachable obligation is not counted silent', () => {
    const { d } = stage();
    /* Ten open on MK-1; five of them are reachable — the quarterly report, the
       invoice two days overdue, the live annual, and the two above. */
    assert.equal(d.open, 8);
    assert.ok(d.silent < d.open, 'everything cannot be silent');
  });

  /* OUR PROMISES (27 Sep 2026): our side with nobody reachable named goes to
     the contract's OWNER, so it is not silent where the owner is a member —
     and their side, which keeps the assignee alone, is unchanged. */
  test('our promise with no reachable assignee reaches the contract owner', () => {
    const { win, d } = stage();
    assert.equal(d.why.gone, 1);
    win.state.contracts[0].owner = { id: 'u1', name: 'Amina Otieno' };
    const d2 = win.intelObligationsData();
    assert.equal(d2.why.gone, 0, 'Send forecast now reaches the owner');
    assert.equal(d2.why.noowner, 1, 'the "theirs" one with nobody named is still nobody’s');
    assert.equal(d2.silent, d.silent - 1);
  });

  test('a member with no address to write to resolves to nobody', () => {
    const { win } = stage();
    win.state.contracts[0].obligations = [{ id: 'x', desc: 'd', due: day(9),
      assignee: 'No Address', status: 'open', recurring: 'none' }];
    const d = win.intelObligationsData();
    assert.equal(d.why.gone, 1, 'an account carrying no email is nowhere to send to');
  });
});

describe('f247 · the live book, and only the live book', () => {
  test('declined and archived contracts are out, and so is anything done', () => {
    const { d } = stage();
    assert.equal(d.contracts, 4, 'MK-1..MK-4 — never the declined or archived one');
    assert.equal(d.total, 10);
    assert.equal(d.done, 2);
    assert.equal(d.open, 8);
  });

  test('a contract with nothing recorded is split by where it stands', () => {
    const { d } = stage();
    assert.equal(d.cover.withOb, 1);
    assert.equal(d.cover.none, 3);
    assert.equal(d.cover.noneSigned, 1);
    assert.equal(d.cover.noneReview, 1);
    assert.equal(d.cover.noneDraft, 1);
  });

  test('what it cannot see is reported as unknown rather than guessed', () => {
    const { d } = stage();
    /* REVERSED IN PLACE 29 Aug 2026 (J-2.2), and this is the reversal the
       original claim asked for in its own words: "the day either field exists
       these flip and the panels become real". `obligationsReadAt` is stamped
       by the scan and `completedAt` by the one verb, so both are real now.

       WHAT THE CLAIM IS STILL ABOUT is that this page never guesses. The two
       readings under it are what make that checkable: a contract with no read
       stamp is reported as "no record of a reading" rather than as "never
       read", and an obligation completed before the field existed is UNKNOWN
       and is counted neither on time nor late. */
    assert.equal(d.canSeeScan, true);
    assert.equal(d.canSeeCompletedOn, true);
    /* Nothing in this book has been scanned or dated, so every one of them
       lands in the honest column rather than being assumed either way. */
    assert.equal(d.cover.noneClear, 0);
    assert.equal(d.cover.noneUnknown, d.cover.none);
    assert.equal(d.ontime.on + d.ontime.late, 0);
    assert.equal(d.ontime.unknown, d.done, 'no completion date is inferred for any of them');
  });
});

describe('f247 · the readings the panels rest on', () => {
  test('overdue ages fall in the sweep\'s own buckets', () => {
    const { d } = stage();
    assert.equal(d.overdue, 2, 'two days and twelve days overdue');
    assert.deepEqual([...d.ages], [1, 1, 0, 0]);
    assert.equal(d.pastBoth, d.ages[2] + d.ages[3]);
  });

  test('the forward window splits ours from theirs', () => {
    const { d } = stage();
    assert.equal(d.ahead, 4, 'day 12, 30, 45 and 60 — inside 90');
    assert.equal(d.aheadTheirs, 1);
    assert.equal(d.aheadOurs, 3);
    assert.equal(d.aheadOurs + d.aheadTheirs, d.ahead);
  });

  /* RE-POINTED 28 Sep 2026: the chase list went with the owner's pick of the
     Reminder Line. What it answered -- what THEY owe us, and whether anybody on
     our side watches it -- is the "They owe us" lanes now. */
  test('their side is its own lanes, by the colleague watching it, and names the counterparty on the dot', () => {
    const { d } = stage();
    assert.equal(d.lanes.theirs.length, 1, 'one lane: nobody on our side is named to chase');
    const L = d.lanes.theirs[0];
    assert.equal(L.named, false);
    assert.equal(L.n, 1);
    assert.equal(L.dots[0].cp, 'Nordkust', 'the dot says who owes it');
    assert.equal(L.dots[0].told, false, 'and nobody is told');
  });

  /* RE-POINTED 28 Sep 2026: "who is carrying what" is the Reminder Line's
     lanes for OUR side. "Unassigned first" was that panel's ruling; the
     owner's approved drawing orders lanes the mail reaches, then nobody, then
     names it cannot reach (f431 pins the order). */
  test('who is carrying what is OUR side only, a lane per person', () => {
    const { d } = stage();
    /* There is no owner to group "theirs" by — this product holds no staff
       list for the counterparty and is not going to keep one. */
    const names = [...d.lanes.ours].map(L => L.name);
    assert.ok(!names.includes('Nordkust'));
    assert.ok(names.includes('Amina Otieno') && names.includes('Someone Who Left'));
    const lost = d.lanes.ours.find(L => L.name === 'Someone Who Left');
    assert.equal(lost.owned, false, 'a name that is not a member keeps its own mark');
  });

  test('a repeating commitment counts as stopped only where nothing replaced it', () => {
    const { d } = stage();
    assert.equal(d.repeat.monthly, 1, 'the monthly return has no successor');
    assert.equal(d.repeat.annual, 0, 'the annual one is still open beside it');
    assert.equal(d.repeatTotal, 1);
  });

  test('lanes cap, and the overflow is counted rather than dropped', () => {
    /* RE-POINTED 28 Sep 2026: the row lists became lanes. Past OB_ROWS+1 the
       rest share ONE lane that says how many people it holds -- and every one
       of their obligations is still drawn on it. */
    assert.ok(/const OB_ROWS = 5;/.test(IG_CODE));
    const { win } = stage();
    win.state.contracts[0].obligations = Array.from({ length: 9 }, (_, i) => ({ id: 'p' + i, desc: 'd' + i,
      due: day(10 + i), assignee: 'Person ' + i, status: 'open', recurring: 'none' }));
    const d = win.intelObligationsData();
    assert.equal(d.lanes.ours.length, 6);
    const more = d.lanes.ours[5];
    assert.equal(more.key, 'more');
    assert.equal(more.more, 4, 'the shared lane says how many people it holds');
    assert.equal([...d.lanes.ours].reduce((s, L) => s + L.n, 0), 9, 'nothing is dropped');
  });

  test('an empty book draws the empty state rather than six empty panels', () => {
    const w = buildWorld({ intelView: true });
    w.win.getUsers = () => [];
    w.win.state = { contracts: [] };
    const d = w.win.intelObligationsData();
    assert.equal(d.total, 0);
    assert.ok(/if\(!d\.total\) return/.test(bodyOf(IG_CODE, 'intelObligationsHtml')));
  });
});

describe('f247 · it reads like the two tabs beside it', () => {
  test('the card chrome resolves the same tokens as the portfolio card', () => {
    const PF = strip(read('js/views/portfolio.js'));
    const pf = /const PF_CARD='([^']+)'/.exec(PF);
    const ob = /const OB_CARD='([^']+)'/.exec(IG_CODE);
    assert.ok(pf && ob, 'both card shells must be named');
    const pad = s => (/padding:([^;]+)/.exec(s) || [])[1];
    assert.equal(pad(ob[1]), pad(pf[1]),
      'the Insights cards must sit at one padding — pin the RELATION, never the number');
    ['var(--color-surface)', 'var(--color-divider)', 'var(--radius)'].forEach(t =>
      assert.ok(ob[1].includes(t), 'the card must read ' + t + ' rather than a literal'));
  });

  test('a month is a word, so it follows the READER and carries its year', () => {
    const m = bodyOf(IG_CODE, 'obMonthLabel');
    assert.ok(/langLocale\(\)/.test(m), 'a month name follows the language, not the market');
    assert.ok(!/jxLocale\(\)/.test(m));
    assert.ok(/year:'numeric'/.test(m), 'a month is named with its whole year');
    const w = buildWorld({ intelView: true });
    assert.equal(w.win.obMonthLabel('nonsense'), 'nonsense', 'an unreadable key is handed back');
    assert.match(w.win.obMonthLabel('2026-09'), /2026/);
  });

  test('colour never carries a reading on its own', () => {
    const html = bodyOf(IG_CODE, 'intelObligationsHtml');
    /* RE-POINTED 28 Sep 2026 (the Reminder Line): the one colour question is
       "will anybody be told", and the SHAPE answers it too -- filled or hollow --
       with the legend spelling both out and every dot carrying its sentence
       for a reader who cannot see it. */
    assert.ok(/role="group" aria-label=/.test(html), 'the line must name itself for a reader who cannot see it');
    assert.ok(/aria-label="\$\{E\(say/.test(html), 'every dot says its own sentence');
    assert.ok(/ob_rl_key_told/.test(html) && /ob_rl_key_silent/.test(html));
  });
});

describe('f247 · one language per screen', () => {
  /* RE-POINTED 28 Sep 2026: the Reminder Line's own words are ob_rl_; the
     empty state keeps int_ob_. */
  const keys = [...new Set([...IG.matchAll(/i18t(?:n)?\('((?:int_ob|ob_rl)[a-z_0-9]*)'/g)].map(m => m[1]))];

  test('every key the page uses exists in BOTH languages', () => {
    assert.ok(keys.length > 40, 'expected the report to carry its own wording, got ' + keys.length);
    const twice = k => (I18N.match(new RegExp('^    ' + k + ':', 'gm')) || []).length === 2;
    /* i18tn takes a BASE key; the dictionary carries its _one and _other. */
    const missing = keys.filter(k => !twice(k) && !(twice(k + '_one') && twice(k + '_other')));
    assert.deepEqual(missing, [], 'keys not present exactly twice (English and Swedish)');
  });

  test('the tab itself is named in both', () => {
    assert.equal((I18N.match(/^    int_obligations:/gm) || []).length, 2);
  });
});
