/* f1414 — USER TESTING, 2 DEC 2026 (requests). AT THE PARENT every check below fails.
     1 a request filed in no stream is not every editor's: a member kept to one stream does not see it, nor its words,
       its files, its search hit or its mail; the asker and whoever sees the whole workspace do
     2 the other company's name stops where the sentence stops ("Kalahari Lime AB. Kalahari Lime AB")
     3 an email address in the request's words fills its email box
     4 the company's own templates are on the shelf before a request is matched to its paper and its stream */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const H = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

describe('f1414 1 an unfiled request is not every editor\'s', () => {
  let h, W, mine, theirs;
  before(async () => {
    h = await H.startHati();
    W = await H.seedWorkspace(h, { approvalRules: [] });
    mine = (await W.admin.json('/api/intake', { method: 'POST', body: { title: 'Lease contracts', need: 'Office lease for the Mombasa depot, rent KES 400,000 a month.' } })).request;
    theirs = (await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'Her own ask', need: 'Please draft this.' } })).request;
  });
  after(async () => { await h.stop(); });

  test('a member kept to one stream does not list it', async () => {
    const L = (await W.restricted.json('/api/intake')).requests.map(r => r.id);
    assert.ok(!L.includes(mine.id), 'the admin\'s unfiled request is not hers');
    assert.ok(L.includes(theirs.id), 'her own always is');
  });
  test('nor open, move, ask about or send it', async () => {
    assert.equal((await W.restricted.raw('/api/intake/' + mine.id, { method: 'PATCH', body: { status: 'accepted' } })).status, 404);
    assert.equal((await W.restricted.raw('/api/intake/' + mine.id + '/ask', { method: 'POST', body: { question: 'Which depot?' } })).status, 404);
  });
  /* RE-POINTED 2 Dec 2026 (owner's ruling "Asker, handler, admins"; f1415): an editor who sees every stream no longer
     reads a colleague's request; an admin does and shares it out */
  test('an admin sees it and shares it out; an editor seeing every stream does not', async () => {
    const A = (await W.admin.json('/api/intake')).requests.map(r => r.id);
    assert.ok(A.includes(mine.id) && A.includes(theirs.id));
    const L = (await W.unrestricted.json('/api/intake')).requests.map(r => r.id);
    assert.ok(!L.includes(mine.id) && !L.includes(theirs.id));
  });
  test('one rule, every route', () => {
    const S = R('server/server.js');
    assert.match(S, /function intakeMaySee\(r, u, scope\) \{/);
    assert.doesNotMatch(S, /!r\.folder \|\| inScope|!x\.folder \|\| inScope|!row\.folder \|\| inScope/, 'no "unfiled is everyone\'s" left');
  });
});

describe('f1414 2 the name stops where the sentence stops', () => {
  const CA = R('js/copilotacts.js');
  const W = {}; vm.createContext(W);
  vm.runInContext(CA.slice(CA.indexOf('const CA_DRAFT_WITH ='), CA.indexOf('/* WHAT THE SENTENCE ASKS FOR')) + '\nthis.f=caDraftWith;', W);
  test('title and words read together', () => {
    assert.equal(W.f('Raw material supply agreement with Kalahari Lime AB. Raw material supply agreement with Kalahari Lime AB'), 'Kalahari Lime AB');
    assert.equal(W.f('Supply with Kalahari Lime AB. We need silica sand monthly'), 'Kalahari Lime AB');
  });
  test('a short form\'s stop is part of the name', () => { assert.equal(W.f('an NDA with Acme Co. Ltd for a pilot'), 'Acme Co. Ltd'); });
});

describe('f1414 3 the email in the words', () => {
  test('fills the email box', () => { assert.match(R('js/views/intake.js'), /n\+=put\(ikFieldId\('cpemail'\), P\.cpemail\);/); });
});

describe('f1414 4 our templates are on the shelf first', () => {
  const I = R('js/views/intake.js');
  test('the list waits for the library', () => {
    assert.match(I, /const lib=\(typeof tplLibReady==='function'\)\?tplLibReady\(\)\.catch\(\(\)=>false\):null;/);
    assert.match(I, /if\(lib\) await lib;\n\}/);
  });
  test('the form reads the paper and its stream only with the library in', () => {
    assert.match(I, /if\(ikAt\(\)===1\)\{ await libReady; intakeWordsFill\(\); \}/);
    assert.match(I, /try\{\n\s*await libReady;\n\s*const files=/);
  });
});

describe('f1414 5 the tracking link asks for a seat (owner\'s pick "Sign in first")', () => {
  let h, W, rq;
  before(async () => {
    h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] });
    rq = (await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'Waste Management', need: 'Collection at the Thika plant, KES 90,000 a month.' } })).request;
  });
  after(async () => { await h.stop(); });
  test('without a seat it shows nothing and sends the reader into HaTi', async () => {
    const r = await fetch(h.base + '/track/' + rq.trackToken, { redirect: 'manual' });
    assert.equal(r.status, 302);
    assert.equal(r.headers.get('location'), '/#request=' + encodeURIComponent(rq.id));
    assert.doesNotMatch(await r.text(), /Waste|Thika|Restricted Legal/);
  });
  test('a bad token is the same answer as none', async () => {
    assert.equal((await fetch(h.base + '/track/' + 'a'.repeat(48), { redirect: 'manual' })).status, 404);
  });
  test('the app opens it on the Requests page, only where the server listed it', () => {
    assert.match(R('js/core.js'), /const rq=String\(location\.hash\|\|''\)\.match\(\/\^#request=/);
    const I = R('js/views/intake.js');
    assert.match(I, /async function intakeLinkGo\(id\)\{\n\s*try\{ await loadIntake\(\); \}catch\(_\)\{\}\n\s*if\(!\(_intake\.list\|\|\[\]\)\.some\(r=>String\(r\.id\)===String\(id\)\)\)\{ toast\(i18t\('ik_link_not_yours'\),'warn'\); return false; \}/);
  });
});
