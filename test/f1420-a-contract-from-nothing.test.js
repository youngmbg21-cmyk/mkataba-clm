/* f1420 — A TEMPLATE FROM NOTHING, THE FACTS POP-UP (owner, 3 Dec 2026: "When you ask jambo, it takes you to this
   window with the prompt written … you link the respective documents then propose … it gives you a fact sheet pop up
   in which you can change things … then you push it through the same process as today"; "a bigger pop up that looks
   like a work document … all facts on one page"; "build it").
   Run: node --test --test-reporter=spec test/f1420-a-contract-from-nothing.test.js

   THE TEST SENTENCE: "Snow clearing services agreement with Nordic Snow AB, Gothenburg and Norrköping plants,
   1 Nov–31 Mar, 2-hour call-out over 5 cm, SEK 600,000 per season, 30-day payment, 3 seasons, they carry insurance
   and pay for damage." No template is offered; From nothing opens with the words; the pop-up shows every fact, "per
   season" too; the facts go with the sections Jambo writes; the price is checked for its period before publishing.

   WHO MUST NOT (each refusal FAILS here without it):
   · a Viewer never reaches From nothing (the editor wall, said), nor has the facts read on the server (403);
   · an editor without the "may write new paper" right is sent to Our paper with their words, never From nothing,
     and the server refuses them the facts read (403) — no Jambo call is made;
   · a quote that is not the person's own words is never shown as theirs; an amount not in its words is dropped;
   · Propose waits while the value's period is not said;
   · a chat chip that offers to create or save something is dropped (J). */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');
const S = require('../js/scratch.js');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

const SNOW = 'Snow clearing services agreement with Nordic Snow AB, Gothenburg and Norrköping plants, 1 Nov–31 Mar, 2-hour call-out over 5 cm, SEK 600,000 per season, 30-day payment, 3 seasons, they carry insurance and pay for damage.';

describe('f1420 (1) the readings both hosts share (js/scratch.js)', () => {
  test('B: only clear phrases ask for new paper ("from scratch"), never a word inside another', () => {
    assert.equal(S.scratchAsked('build it from scratch'), true);
    assert.equal(S.scratchAsked('skriv det från grunden'), true);
    assert.equal(S.scratchAsked(SNOW), false);
    assert.equal(S.scratchAsked('a scratch-resistant coating supply agreement'), false);
  });
  test('C: the snow sentence, every fact read from its own words', () => {
    const r = S.scratchWordsRead(SNOW);
    assert.equal(r.sites.v, 'Gothenburg and Norrköping plants');
    assert.equal(r.window.q, '1 Nov–31 Mar');
    assert.equal(r.seasons.n, 3);
    assert.equal(r.service.v, '2-hour call-out over 5 cm');
    assert.equal(r.period.v, 'season', 'the value is per season');
    for (const k of ['sites', 'window', 'seasons', 'service', 'insurance', 'liability', 'period'])
      assert.ok(SNOW.toLowerCase().includes(String(r[k].q).toLowerCase()), k + ': its quote is the person\'s own words');
  });
  test('J: a chip that offers to create or save is not a question', () => {
    assert.equal(S.scratchOfferChip('Create this as a draft in HaTi'), true);
    assert.equal(S.scratchOfferChip('Save it as a new draft'), true);
    assert.equal(S.scratchOfferChip('What should the liability cap be?'), false);
  });
});

describe('f1420 (2) B: a strong match only — the snow sentence is offered no template', () => {
  const CA = R('js/copilotacts.js');
  const W = { window: null }; W.window = W; vm.createContext(W);
  vm.runInContext(CA.slice(CA.indexOf('const CA_DRAFT_RE ='), CA.indexOf('\n', CA.indexOf('const CA_DRAFT_RE ='))) + '\n'
    + CA.slice(CA.indexOf('function caDraftWords('), CA.indexOf('/* WHICH OF THE READER'))
    + CA.slice(CA.indexOf('const CA_DRAFT_FILLER ='), CA.indexOf('/* THE THREE CLOSEST, ALWAYS'))
    + '\nthis.F={caDraftStrong,caDraftKindWords};', W);
  const PP = { id: 'PP', name: 'Pallet Pool Rental', kind: 'custom' };
  const SC = { id: 'SC', name: 'Service Contract', kind: 'custom' };
  const SN = { id: 'SN', name: 'Snow Clearing Agreement', kind: 'custom' };
  test('the snow sentence names a kind of deal none of these papers is', () => {
    assert.ok(W.F.caDraftKindWords(SNOW).length, 'it names a kind');
    assert.equal(W.F.caDraftStrong(SNOW, PP), false);
    assert.equal(W.F.caDraftStrong(SNOW, SC), false, '"services" alone is a filler word, never a fit');
  });
  test('control: a paper of that kind is a strong fit', () => { assert.equal(W.F.caDraftStrong(SNOW, SN), true); });
  test('the draft reader offers only strong fits, and nothing fits → From nothing, why "nofit"', () => {
    const run = strip(CA.slice(CA.indexOf('async function caDraftRun('), CA.indexOf('\n}\n', CA.indexOf('async function caDraftRun('))));
    assert.match(run, /cands\.filter\(c => caDraftStrong\(a\.sentence, c\)\)/);
    assert.match(run, /scratchAsked/);
    assert.match(run, /'nofit'/);
    assert.match(run, /scratchSheetOpen\(/);
  });
  test('a confusable pair stays whole: the strong one keeps its partner the words also name, so the one question is asked', () => {
    const run = strip(CA.slice(CA.indexOf('async function caDraftRun('), CA.indexOf('\n}\n', CA.indexOf('async function caDraftRun('))));
    assert.match(run, /CA_DRAFT_PAIRS\.forEach\(p => \{/);
    assert.match(run, /if \(!strong\.some\(c => p\.ids\.includes\(String\(c\.id\)\)\)\) return;/);
    assert.match(run, /caDraftScore\(a\.sentence, x\) > 0\) keep\.push\(x\)/);
    assert.match(run, /cands = keep;/);
  });
});

/* the pop-up's own readings, run as the browser runs them (window = the context) */
function factsWorld(over = {}) {
  const calls = { na: [], toast: [], wall: 0 };
  const W = Object.assign({ console, JSON, Number, String, Math, Array, Object, Set, RegExp, Promise,
    i18t: (k, v) => k + (v ? JSON.stringify(v) : ''),
    canEdit: () => true, naNewPaperOk: () => true, draftWallToast: () => { calls.wall++; },
    toast: (m, k) => calls.toast.push([m, k]), openNewAgreement: o => calls.na.push(o),
    amountPeriodsOf: S.amountPeriodsOf, SCRATCH_TOTAL_RE: S.SCRATCH_TOTAL_RE, scratchNum: S.scratchNum }, over);
  W.window = W; vm.createContext(W);
  vm.runInContext(R('js/views/factsheet.js'), W);
  return { W, calls };
}

describe('f1420 (3) the way in, and who must not', () => {
  test('a person who may write new paper lands on Create a template › From nothing with their words', () => {
    const { W, calls } = factsWorld();
    assert.equal(W.scratchSheetOpen({ asked: SNOW, why: 'nofit', fromRequest: 'IK-1' }), true);
    assert.equal(calls.na.length, 1);
    assert.equal(calls.na[0].newPaper, true); assert.equal(calls.na[0].start, 'scratch');
    assert.equal(calls.na[0].said, SNOW); assert.equal(calls.na[0].fromRequest, 'IK-1');
  });
  test('without the right to write new paper: Our paper with the words, and told — never From nothing', () => {
    const { W, calls } = factsWorld({ naNewPaperOk: () => false });
    W.scratchSheetOpen({ asked: SNOW, why: 'nofit' });
    assert.equal(calls.na.length, 1);
    assert.notEqual(calls.na[0].newPaper, true, 'the refusal: no From nothing without the right');
    assert.equal(calls.na[0].asked, SNOW);
    assert.equal(calls.toast[0][0], 'sx_no_grant'); assert.equal(calls.toast[0][1], 'warn');
  });
  test('words longer than the box holds are cut at its size, and that is said', () => {
    const { W, calls } = factsWorld({ NS_SAY_MAX: 600 });
    W.scratchSheetOpen({ asked: 'a'.repeat(700) });
    assert.equal(calls.na[0].said.length, 600); assert.match(calls.toast[0][0], /^sx_said_cut/);
  });
  test('a Viewer meets the editor wall: nothing opens', () => {
    const { W, calls } = factsWorld({ canEdit: () => false });
    assert.equal(W.scratchSheetOpen({ asked: SNOW }), false);
    assert.equal(calls.na.length, 0); assert.equal(calls.wall, 1);
  });
});

describe('f1420 (4) the facts carried through today\'s process', () => {
  const { W } = factsWorld();
  const F = { title: 'Snow Clearing Services Agreement', counterparty: 'Nordic Snow AB', sites: 'Gothenburg and Norrköping plants',
    term: { n: 3, unit: 'season' }, value: { amount: 600000, cur: 'SEK', period: 'season' }, payDays: 30 };
  test('Propose waits while the value\'s period is not said, and only then', () => {
    assert.deepEqual([...W.factsOwed({ F: { value: { amount: 600000, cur: 'SEK', period: '' } } })], ['value']);
    assert.deepEqual([...W.factsOwed({ F })], []);
    assert.deepEqual([...W.factsOwed({ F: {} })], [], 'no value said is not owed: the template writes a blank');
  });
  test('the writer is told every fact, the price per season, and that the deal\'s own facts are blanks', () => {
    const s = W.factsSentence({ F });
    assert.match(s, /The other company: Nordic Snow AB/);
    assert.match(s, /Value: SEK 600000 per season/);
    assert.match(s, /Runs for: 3 seasons/);
    assert.match(s, /\[blanks\]/);
    assert.equal(W.factsSentence({ F: {} }), '', 'no facts, nothing added');
  });
  test('the Publish check: a price written per year when the facts say per season is said; per season passes', () => {
    const bad = W.factsPriceClash({ F }, [{ head: 'Price and Payment', text: 'The Customer shall pay [price] per year.', k: 4 }]);
    assert.ok(bad); assert.equal(bad.want, 'season'); assert.equal(bad.found, 'year'); assert.equal(bad.k, 4);
    assert.equal(W.factsPriceClash({ F }, [{ head: 'Price and Payment', text: 'The Customer shall pay [price per season].', k: 4 }]), null);
    const unsaid = W.factsPriceClash({ F }, [{ head: 'Fees', text: 'The fee is set out in Schedule 1.', k: 2 }]);
    assert.equal(unsaid.found, '', 'a price that does not say its period is said too');
    assert.equal(W.factsPriceClash({ F: {} }, [{ head: 'Fees', text: 'x per year', k: 1 }]), null, 'no facts, no check');
  });
  test('Draft a contract from it: the form\'s boxes filled from the facts their names read as', () => {
    const p = W.factsPrefillFor([{ key: 'other_party', label: 'Other party' }, { key: 'price_per_season', label: 'Price per season' }, { key: 'sites', label: 'Sites' }, { key: 'notice', label: 'Notice' }], { F });
    assert.equal(p.other_party, 'Nordic Snow AB');
    assert.equal(p.price_per_season, '600000');
    assert.equal(p.sites, 'Gothenburg and Norrköping plants');
    assert.equal(p.notice, undefined, 'a box no fact names is left to the form');
  });
  test('who must not be filled: a per-season figure never goes in a "Contract value" box, nor the other company in a role box', () => {
    const p = W.factsPrefillFor([{ key: 'contract_value', label: 'Contract value' }, { key: 'total_fee', label: 'Total fee' }, { key: 'supplier_name', label: 'Supplier' },
      { key: 'customer_name', label: 'Customer' }, { key: 'counterparty', label: 'The other party' }], { F });
    assert.equal(p.contract_value, undefined, 'a box that names no period gets no per-season figure');
    assert.equal(p.total_fee, undefined, 'a total box gets no per-season figure');
    assert.equal(p.supplier_name, undefined); assert.equal(p.customer_name, undefined, 'a role word is not "the other company"');
    assert.equal(p.counterparty, 'Nordic Snow AB');
    const t = W.factsPrefillFor([{ key: 'total_fee', label: 'Total fee' }], { F: { value: { amount: 1800000, cur: 'SEK', period: 'total' } } });
    assert.equal(t.total_fee, '1800000', 'control: a total fills a total box');
  });
  test('the facts said to the writer are capped per fact, so the person\'s own words are never cut for them', () => {
    const long = 'x'.repeat(300);
    const s = W.factsSentence({ F: { title: long, sites: long, service: long, insurance: long, liability: long, season: long, counterparty: long } });
    assert.ok(s.length < 1400, 'twelve facts fit beside the words: ' + s.length);
  });
  test('a "Payment" section about invoicing is not read as the price when a price section stands', () => {
    assert.equal(W.factsPriceClash({ F }, [{ head: 'Price', text: 'SEK [price per season].', k: 3 }, { head: 'Payment', text: 'Invoices are sent monthly.', k: 4 }]), null);
  });
  test('the pop-up is wired as drawn: Propose opens it first, its facts go with the outline, the stream files the template', () => {
    const NS = strip(R('js/views/newstandard.js'));
    const at = NS.indexOf('const propose = async btn =>'), prop = NS.slice(at, NS.indexOf('const host = nsLgHost();', at));
    assert.match(prop, /await factsSheetOpen\(/);
    assert.ok(prop.indexOf('factsSheetOpen(') < prop.indexOf("api('ai/outline'"), 'the facts come before the sections');
    assert.match(prop, /factsSentence\(st\.facts\)/);
    assert.match(NS, /folder: st\.facts\.folder/);
    assert.match(NS, /facts: st\.facts \|\| null/);
    const TB = strip(R('js/views/templatebuilder.js'));
    assert.match(TB, /_tb\.facts = st\.facts \|\| null/);
    assert.match(TB, /kind: 'price'/);
    assert.match(TB, /factsPrefillFor\(/);
    for (const call of ["api('ai/outline'", "ask: true, sentence: (said + tbFactsSay())", 'tbPartyNamesSay() + tbFactsSay()).slice(0, 2000)', 'instruction: said + tbPartyNamesSay() + tbFactsSay()'])
      assert.ok(TB.includes(call), 'the facts go with ' + call);
  });
});

describe('f1420 (5) the server is the wall', () => {
  let ai, h, W, viewer;
  before(async () => {
    ai = await startScriptedAi();
    h = await startHati({ ANTHROPIC_BASE_URL: ai.base });
    W = await seedWorkspace(h, { approvalRules: [] });
    await W.admin.json('/api/users', { method: 'POST', body: { name: 'Read Only', email: 'viewer-f1420@example.co.ke', role: 'viewer', password: 'temporary-pass-1' } });
    viewer = h.client('viewer-f1420');
    await viewer.json('/api/login', { method: 'POST', body: { email: 'viewer-f1420@example.co.ke', password: 'temporary-pass-1' } });
    await viewer.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
  });
  after(async () => { await h.stop(); await ai.stop(); });
  test('a Viewer may not have the facts read (403), and no Jambo call is made', async () => {
    ai.reset();
    const r = await viewer.raw('/api/ai/scratch', { method: 'POST', body: { do: 'facts', sentence: SNOW } });
    assert.equal(r.status, 403, r.text); assert.equal(ai.calls.length, 0);
  });
  test('an editor WITHOUT the right to write new paper may not have the facts read (403) — red without the wall', async () => {
    ai.reset();
    const r = await W.unrestricted.raw('/api/ai/scratch', { method: 'POST', body: { do: 'facts', sentence: SNOW } });
    assert.equal(r.status, 403, r.text); assert.equal(ai.calls.length, 0);
  });
  test('the old build and rewrite are gone: only the facts are read', async () => {
    const r = await W.admin.raw('/api/ai/scratch', { method: 'POST', body: { do: 'build', sentence: SNOW } });
    assert.equal(r.status, 400, r.text);
  });
  test('the facts: a quote that is not their words is dropped; an amount not in its words is dropped', async () => {
    ai.reset();
    ai.script([{ type: 'tool_use', id: 'tu_f', name: 'read_deal_facts', input: {
      counterparty: { value: 'Nordic Snow AB', quote: 'Nordic Snow AB' },
      sites: { value: 'Malmö depot', quote: 'the Malmö depot' },
      value: { amount: 600000, currency: 'SEK', period: 'season', quote: 'SEK 600,000 per season' } } }]);
    const f = await W.admin.json('/api/ai/scratch', { method: 'POST', body: { do: 'facts', sentence: SNOW } });
    assert.equal(f.facts.counterparty.v, 'Nordic Snow AB');
    assert.equal(f.facts.sites, undefined, 'words they never typed are not shown as theirs');
    assert.deepEqual({ ...f.facts.value, q: undefined }, { amount: 600000, cur: 'SEK', period: 'season', q: undefined });
    ai.reset();
    ai.script([{ type: 'tool_use', id: 'tu_f2', name: 'read_deal_facts', input: { value: { amount: 1800000, currency: 'SEK', period: 'total', quote: 'SEK 600,000 per season' } } }]);
    const g = await W.admin.json('/api/ai/scratch', { method: 'POST', body: { do: 'facts', sentence: SNOW } });
    assert.equal(g.facts.value, undefined, 'a figure the words do not carry is not read as the value');
  });
  test('an editor WITH the right has the facts read (control)', async () => {
    const r = await W.admin.raw('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { newPaper: true } });
    assert.equal(r.status, 200, r.text);
    ai.reset(); ai.script([{ type: 'tool_use', id: 'tu_f3', name: 'read_deal_facts', input: { counterparty: { value: 'Nordic Snow AB', quote: 'Nordic Snow AB' } } }]);
    const b = await W.unrestricted.raw('/api/ai/scratch', { method: 'POST', body: { do: 'facts', sentence: SNOW } });
    assert.equal(b.status, 200, b.text);
  });
});

describe('f1420 (6) the rest of the browser', () => {
  const AI = strip(R('js/ai.js'));
  test('J: an offer chip is dropped in the browser too, and the door in its place opens From nothing', () => {
    assert.match(AI, /scratchOfferChip/);
    assert.match(AI, /jb_create_draft/);
    assert.match(AI, /naNewPaperOk\(\)/, 'only for a person who may write new paper');
  });
  test('the presses rule is word for word the same on both hosts', () => {
    const grab = s => { const m = s.match(/const AI_PRESSES_RULE\s*=\s*('(?:[^'\\]|\\.)*');/); return m && m[1]; };
    const a = grab(R('js/ai.js')), b = grab(R('server/server.js'));
    assert.ok(a && b); assert.equal(a, b);
    assert.match(a, /never an offer to create, file or save something/);
  });
  test('the old card, build and Draft tab are gone', () => {
    assert.equal(fs.existsSync(path.join(__dirname, '..', 'js/views/scratchdraft.js')), false);
    for (const f of ['js/copilotacts.js', 'js/ai.js', 'js/views/intake.js', 'js/paperdesk.js'])
      assert.doesNotMatch(strip(R(f)), /scratchMayBuild|scratchDraftTab|autoBuild/, f);
  });
  test('the words are in both books', () => {
    const I = R('js/i18n.js');
    for (const k of ['sx_facts_h', 'sx_facts_sub', 'sx_key_words', 'sx_key_jambo', 'sx_key_owed', 'sx_key_hati', 'sx_owed_value', 'sx_pq_period', 'sx_no_grant', 'jb_create_draft'])
      assert.equal((I.match(new RegExp('^    ' + k + ':', 'gm')) || []).length, 2, k);
    for (const k of ['sx_build', 'pd_tab_draft', 'sx_wall', 'lib_tpl_saved_blanks'])
      assert.equal((I.match(new RegExp('^    ' + k + ':', 'gm')) || []).length, 0, k + ' is retired');
  });
});
