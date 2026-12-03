/* f1420 — A CONTRACT FROM NOTHING (owner, 3 Dec 2026: "Ask Jambo first → contract from nothing", parts A–J).
   Run: node --test --test-reporter=spec test/f1420-a-contract-from-nothing.test.js

   THE TEST SENTENCE (the owner's "done when"): "Snow clearing services agreement with Nordic Snow AB, Gothenburg and
   Norrköping plants, 1 Nov–31 Mar, 2-hour call-out over 5 cm, SEK 600,000 per season, 30-day payment, 3 seasons, they
   carry insurance and pay for damage." No template is offered; every fact shows, "per season" too; one press saves a
   full draft; the price clause says SEK 600,000 per season.

   WHO MUST NOT (each refusal FAILS here without it):
   · an editor without the "may write new paper" grant may not have Jambo build or rewrite (403, kind 'grant');
   · nor save a record written from nothing by going straight to the server (PUT, 403);
   · a Viewer may not even have the facts read (the editor wall);
   · a quote that is not the person's own words is never shown as theirs; an amount not in its words is dropped;
   · a value whose period is not said is never written (409, kind 'period');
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
    assert.equal(r.insurance.who, 'theirs'); assert.equal(r.liability.who, 'theirs');
    assert.equal(r.period.v, 'season', 'the value is per season');
    for (const k of ['sites', 'window', 'seasons', 'service', 'insurance', 'liability', 'period'])
      assert.ok(SNOW.toLowerCase().includes(String(r[k].q).toLowerCase()), k + ': its quote is the person\'s own words');
  });
  test('G: the price must say the value for the same period', () => {
    const v = { amount: 600000, period: 'season' };
    assert.equal(S.scratchPriceCheck('The Customer shall pay SEK 600,000 per season.', v).ok, true);
    const y = S.scratchPriceCheck('The Customer shall pay SEK 600,000 per year.', v);
    assert.equal(y.ok, false); assert.equal(y.why, 'period'); assert.equal(y.found, 'year');
    assert.equal(S.scratchPriceCheck('The Customer shall pay SEK 50,000 per month.', v).ok, false, 'a divided figure is not the value');
    assert.equal(S.scratchPriceCheck('The fee is set out in Schedule 1.', v).ok, false, 'a price that does not say the value is not passed');
  });
  test('D: the eight sections every contract must have; one name a party', () => {
    assert.deepEqual(S.SCRATCH_MUST_KEYS, ['parties', 'scope', 'term', 'price', 'liability', 'termination', 'law', 'signature']);
    assert.deepEqual(S.scratchMustMissing([{ heading: 'Parties' }, { heading: 'Price and Payment' }]), ['scope', 'term', 'liability', 'termination', 'law', 'signature']);
    assert.deepEqual(S.scratchRoleStrays('The Supplier shall do it for the Customer.', ['the Customer', 'the Contractor']), ['Supplier']);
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
  test('the draft reader offers only strong fits, and nothing fits → the facts card, why "nofit"', () => {
    const run = strip(CA.slice(CA.indexOf('async function caDraftRun('), CA.indexOf('\n}\n', CA.indexOf('async function caDraftRun('))));
    assert.match(run, /cands\.filter\(c => caDraftStrong\(a\.sentence, c\)\)/);
    assert.match(run, /scratchAsked/);
    assert.match(run, /'nofit'/);
  });
});

describe('f1420 (3) the server is the wall', () => {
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
  const FACTS = { title: 'Snow Clearing Services Agreement', counterparty: 'Nordic Snow AB', value: { amount: 600000, cur: 'SEK', period: 'season' } };
  const sec = (heading, covers, p) => ({ heading, covers, source: 'jambo', paragraphs: [p] });
  const EIGHT = (price) => [
    sec('Parties', ['parties'], 'This agreement is between Highland Corporate Ltd ("the Customer") and Nordic Snow AB ("the Contractor").'),
    sec('Scope of Services', ['scope'], 'The Contractor shall clear snow at the Gothenburg and Norrköping plants.'),
    sec('Term', ['term'], 'The agreement runs for three seasons.'),
    sec('Price and Payment', ['price'], price),
    sec('Liability and Insurance', ['liability'], 'The Contractor carries insurance and pays for damage it causes.'),
    sec('Termination', ['termination'], 'Either party may end it on material breach.'),
    sec('Governing Law', ['law'], 'Swedish law governs this agreement.'),
    sec('Signatures', ['signature'], 'Signed for and on behalf of the Customer and the Contractor.'),
  ];
  const write = (price) => [{ type: 'tool_use', id: 'tu_w', name: 'write_contract', input: { title: 'Snow Clearing Services Agreement',
    roles: { ours: 'the Customer', theirs: 'the Contractor' }, sections: EIGHT(price), open_points: ['[Contractor\'s organisation number]'] } }];

  test('an editor WITHOUT the grant may not have Jambo build (403, grant) — red without the wall', async () => {
    ai.reset(); ai.script(write('The Customer shall pay SEK 600,000 per season.'));
    const r = await W.unrestricted.raw('/api/ai/scratch', { method: 'POST', body: { do: 'build', sentence: SNOW, facts: FACTS } });
    assert.equal(r.status, 403, r.text); assert.equal(JSON.parse(r.text).kind, 'grant');
    assert.equal(ai.calls.length, 0, 'no Jambo call was made for them');
  });
  test('nor rewrite a section (403, grant)', async () => {
    ai.reset();
    const r = await W.unrestricted.raw('/api/ai/scratch', { method: 'POST', body: { do: 'steer', how: 'firmer', facts: FACTS, section: { heading: 'Term', text: 'Three seasons.' } } });
    assert.equal(r.status, 403, r.text);
  });
  test('a Viewer may not have the facts read', async () => {
    ai.reset();
    const r = await viewer.raw('/api/ai/scratch', { method: 'POST', body: { do: 'facts', sentence: SNOW } });
    assert.equal(r.status, 403, r.text); assert.equal(ai.calls.length, 0);
  });
  test('an editor without the grant may not save a record written from nothing straight to the server (PUT 403)', async () => {
    const c = { id: 'MK-F1420-A', name: 'Snow Clearing Services Agreement', counterparty: 'Nordic Snow AB', folder: 'proc', status: 'Draft', source: 'scratch', value: 0 };
    const r = await W.unrestricted.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
    assert.equal(r.status, 403, r.text);
    const ok = await W.unrestricted.raw('/api/contracts/MK-F1420-B', { method: 'PUT', body: { contract: { ...c, id: 'MK-F1420-B', source: 'template' }, baseVersion: 0 } });
    assert.equal(ok.status, 200, 'control: an ordinary draft from our paper is theirs to save — ' + ok.text);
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
  test('a value with no period is asked, never written (409, period)', async () => {
    ai.reset();
    const r = await W.admin.raw('/api/ai/scratch', { method: 'POST', body: { do: 'build', sentence: SNOW, facts: { ...FACTS, value: { amount: 600000, cur: 'SEK' } } } });
    assert.equal(r.status, 409, r.text); assert.equal(JSON.parse(r.text).kind, 'period'); assert.equal(ai.calls.length, 0);
  });
  test('D: an admin builds the whole contract at once; the price says SEK 600,000 per season', async () => {
    ai.reset(); ai.script(write('The Customer shall pay SEK 600,000 per season, within 30 days of invoice.'));
    const d = await W.admin.json('/api/ai/scratch', { method: 'POST', body: { do: 'build', sentence: SNOW, facts: FACTS } });
    assert.equal(d.sections.length, 8); assert.deepEqual(S.scratchMustMissing(d.sections), []);
    assert.match(d.sections[3].paras[0], /SEK 600,000 per season/);
    assert.deepEqual(d.problems, []);
    assert.equal(ai.calls.length, 1, 'right the first time, asked once');
  });
  test('G: a price for the wrong period is asked of Jambo once more, then said as a problem — never passed', async () => {
    ai.reset(); ai.script(write('The Customer shall pay SEK 600,000 per year.'), write('The Customer shall pay SEK 600,000 per year.'));
    const d = await W.admin.json('/api/ai/scratch', { method: 'POST', body: { do: 'build', sentence: SNOW, facts: FACTS } });
    assert.equal(ai.calls.length, 2, 'asked once more');
    assert.match(JSON.stringify(ai.calls[1].body), /must state the value exactly as SEK 600000 per season/);
    const p = d.problems.find(x => x.k === 'price'); assert.ok(p, 'the mismatch comes back as a problem'); assert.equal(p.found, 'year');
  });
  test('an editor WITH the grant builds (control)', async () => {
    const r = await W.admin.raw('/api/users/' + W.users.unrestricted.id, { method: 'PATCH', body: { newPaper: true } });
    assert.equal(r.status, 200, r.text);
    ai.reset(); ai.script(write('The Customer shall pay SEK 600,000 per season.'));
    const b = await W.unrestricted.raw('/api/ai/scratch', { method: 'POST', body: { do: 'build', sentence: SNOW, facts: FACTS } });
    assert.equal(b.status, 200, b.text);
    const c = { id: 'MK-F1420-C', name: 'Snow Clearing Services Agreement', counterparty: 'Nordic Snow AB', folder: 'proc', status: 'Draft', source: 'scratch', value: 0 };
    const p = await W.unrestricted.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: 0 } });
    assert.equal(p.status, 200, p.text);
  });
});

describe('f1420 (4) the browser keeps the same rules', () => {
  const SD = strip(R('js/views/scratchdraft.js'));
  const AI = strip(R('js/ai.js'));
  test('E: a failed save is taken off the list again, its text kept, Retry offered', () => {
    assert.match(SD, /state\.contracts = state\.contracts\.filter\(x => x !== c\);/);
    assert.match(SD, /data-sx-act="retry-save"/);
    assert.match(SD, /class="sx-kept"/);
  });
  test('F: each section rewritten goes through the one funnel, with Undo', () => {
    assert.match(SD, /negoEditClause\(/);
    assert.match(SD, /negoRetractDraft\(/);
  });
  test('J: an offer chip is dropped in the browser too, and the door that does it is a real button', () => {
    assert.match(AI, /scratchOfferChip/);
    assert.match(AI, /jb_create_draft/);
  });
  test('the presses rule is word for word the same on both hosts', () => {
    const grab = s => { const m = s.match(/const AI_PRESSES_RULE\s*=\s*('(?:[^'\\]|\\.)*');/); return m && m[1]; };
    const a = grab(R('js/ai.js')), b = grab(R('server/server.js'));
    assert.ok(a && b); assert.equal(a, b);
    assert.match(a, /never an offer to create, file or save something/);
  });
  test('the words are in both books', () => {
    const I = R('js/i18n.js');
    for (const k of ['sx_build', 'sx_period_clash_h', 'sx_lead_nofit', 'pd_tab_draft', 'jb_create_draft', 'sx_wall'])
      assert.equal((I.match(new RegExp('^    ' + k + ':', 'gm')) || []).length, 2, k);
  });
});
