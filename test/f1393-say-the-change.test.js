/* f1393 — SAY THE CHANGE (owner picked the Legora + Stripe way, 2 Dec 2026: "simply typing on jambo field that you want to
   change clause #3 to do xxx then the prompt and the page take you directly to editor where the editor has already
   begun running the prompt").
     1 · ONE reader, no AI (sayEditOf): a clause by number, §, name; "in MK-12"; several clauses or "everywhere"
     2 · every Jambo box asks it right after the drafting sentence (jamboPageGo → jamboSayGo); the editor's own box too
     3 · WHO MUST NOT: a Viewer (Ask an admin), a signed contract (amendment), the other walls (negoMayStart) — said
     4 · the editor opens on the clause with the sentence already asked (land.say → ceSayRun); several → Whole contract
     5 · the L+S panel: status line, the change faint on the clause, before → after rows, Apply FILES through the one
         Save, Try again, Edit it myself; filed → Undo (our own unsent change), Send (the paper's own door), another clause
     6 · the words in both books
   AT THE PARENT every check fails. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const CA = R('js/copilotacts.js'), CE = R('js/views/clauseeditor.js'), NG = R('js/views/negotiation.js'), I18 = R('js/i18n.js');
const fnOf = (src, name) => { const i = src.search(new RegExp('(?:async )?function ' + name + '\\(')); assert.ok(i >= 0, name); return strip(src.slice(i, src.indexOf('\n}\n', i) + 2)); };
const constOf = (src, name) => { const i = src.indexOf('const ' + name + ' = '); assert.ok(i >= 0, name); return src.slice(i, src.indexOf(';\n', i) + 2); };

/* the reader, run as written: the four constants and the function, a book of one contract */
const reader = (() => {
  const book = [{ id: 'MK-12' }];
  const caContractOf = q => { const m = /\bMK-\d+\b/.exec(q); if (!m) return null; const c = book.find(x => x.id === m[0]); return c ? { c, hit: m[0] } : { miss: m[0] }; };
  const src = ['SAY_VERB', 'SAY_LEAD', 'SAY_NUM_RE', 'SAY_NAME_RE', 'SAY_ALL_RE'].map(n => constOf(CA, n)).join('') + fnOf(CA, 'sayEditOf');
  return new Function('caContractOf', src + '; return sayEditOf;')(caContractOf);
})();

test('1 the reader: a clause by number, §, name; a contract named; several or everywhere', () => {
  const a = reader('change clause 3 to make the term two years');
  assert.deepEqual([a.refs, a.many, a.c], [['3'], false, null]);
  assert.deepEqual(reader('Please rewrite § 4.2 so notice is 60 days').refs, ['4.2']);
  assert.deepEqual(reader('can you amend section 7: cap liability at fees paid').refs, ['7']);
  assert.deepEqual(reader('change clause #3 to say thirty days').refs, ['3']);
  const named = reader('in MK-12 change clause 5 to thirty days');
  assert.equal(named.c && named.c.id, 'MK-12'); assert.deepEqual(named.refs, ['5']);
  assert.equal(reader('change clause 5 in MK-12 to thirty days').c.id, 'MK-12');
  assert.equal(reader('change clause 5 in MK-99 to thirty days').miss, 'MK-99');
  const nm = reader('change the termination clause so either side may end on 30 days');
  assert.equal(nm.name, 'termination'); assert.deepEqual(nm.refs, []);
  assert.equal(reader('change clauses 3 and 5 to use Vendor').many, true);
  assert.deepEqual(reader('change clause 3 and 5 to use Vendor').refs, ['3', '5']);
  assert.equal(reader('replace Supplier with Vendor everywhere') === null || reader('change Supplier to Vendor everywhere').many, true);
  assert.equal(reader('ändra klausul 3 till två år').refs[0], '3');
  /* not a change: a question, a page, a draft */
  for (const q of ['what does clause 3 say?', 'show me clause 3', 'draft a contract with Juno for 4 years', 'open MK-12', 'contracts'])
    assert.equal(reader(q), null, q);
});

test('2 every Jambo box asks it after the drafting sentence; the editor\'s box too', () => {
  const pg = fnOf(CA, 'jamboPageGo');
  assert.ok(pg.indexOf('jamboDraftGo(q)') < pg.indexOf('jamboSayGo(q)') && pg.indexOf('jamboSayGo(q)') < pg.indexOf('jamboPageWordOf(q)'));
  const ask = fnOf(CE, 'ceAsk');
  assert.match(ask, /window\.sayEditOf\(q\)/);
  assert.match(ask, /if \(String\(to\.clauseId\) === String\(_ceClauseId\)\) return void ceSayRun\(q\);\s*ceGoClause\(String\(to\.clauseId\), \{ say: q \}\);/);
  assert.match(fnOf(CE, 'rlOpenClauseEditor'), /if \(sayQ\) setTimeout\(\(\) => \{ try \{ if \(clauseEditorOpen\(\)\) ceSayRun\(sayQ\);/);
});

test('3 who must not: a Viewer, a signed contract, every other wall — each said where they look', () => {
  const g = fnOf(CA, 'jamboSayGo');
  const v = g.indexOf('mayActOn(c)'), f = g.indexOf('negoWordingFrozen(c)'), w = g.indexOf('negoMayStart(c)'), o = g.indexOf('openRedlineWorkbench(c.id');
  assert.ok(v > 0 && v < f && f < w && w < o, 'every wall before the door');
  assert.match(g, /toast\(_caT\('say_viewer'\)[\s\S]{0,120}draftWallSend\(\)/, 'a Viewer gets Ask an admin');
  assert.match(g, /say\(typeof negoExecuted === 'function' && !negoExecuted\(c\) \? 'say_signed_part' : 'say_signed'/, 'signed by one side is told the signing starts again; signed by all, Amend');
  assert.match(g, /say\('say_which'\)/, 'no contract in front: asked which');
  assert.match(g, /say\(s\.refs\.length \? 'say_no_clause' : 'say_no_name'/, 'no such clause: said');
  /* the editor's door keeps its own walls: a colleague's clause (rlOpenClauseEditor), the desk and review (ceSide, the funnel) */
  assert.match(fnOf(NG, 'openRedlineWorkbench'), /negoMayStart\(held\)\.ok/);
});

test('4 the editor opens on the clause with the sentence already asked; several → the Whole contract cards', () => {
  const g = fnOf(CA, 'jamboSayGo');
  assert.match(g, /openRedlineWorkbench\(c\.id, \{ from: 'say', land: \{ clauseId: String\(cl\.clauseId\), say: s\.q \} \}\)/);
  assert.match(g, /openRedlineWorkbench\(c\.id, \{ from: 'say', land: \{ say: s\.q, whole: true \} \}\)/);
  const land = fnOf(NG, 'rlLandOn');
  assert.match(land, /if \(land\.say && window\.ceSayRun\) setTimeout\(\(\) => \{ try \{ ceSayRun\(land\.say, \{ whole: !!land\.whole \}\);/);
  assert.match(land, /if \(!cl && land\.whole\) cl = list\.find/);
  assert.match(land, /if \(land\.say && window\.toast\) toast\(i18t\('say_narrow'\), 'warn'\);/, 'too narrow: said, never dropped');
  const run = fnOf(CE, 'ceSayRun');
  assert.match(run, /if \(opts\.whole\) ceSetWhole\(true\);/);
  assert.match(run, /ceAsk\(_ceSay\.q, \{ say: true \}\);/);
});

test('5 the L+S panel: faint on the clause, before → after, Apply files through the one Save; filed → Undo · Send · another', () => {
  assert.match(fnOf(CE, 'ceRenderLane'), /_ceSay && _ceSay\.state === 'drafting' \? ceSayStatusHtml\(\)/);
  const arrive = fnOf(CE, 'ceSayArrive');
  assert.match(arrive, /ceApply\(card\.text, _cet\('ce_step_copilot'\), \{ quiet: true \}\);/, 'into the box, which is never the record');
  assert.match(arrive, /ceSayGhost\(true\);/);
  const html = fnOf(CE, 'ceSayHtml');
  for (const k of ['data-ce-say="apply"', 'data-ce-say="again"', 'data-ce-say="mine"', 'data-ce-say="undo"', 'data-ce-say="send"', 'data-ce-say="other"'])
    assert.ok(html.includes(k), k);
  assert.match(html, /ui-btn ui-btn-primary" data-ce-say="apply"/, 'one black Apply');
  const press = fnOf(CE, 'ceSayPress');
  assert.match(press, /const ch = await ceSaveChecked\(\);/, 'Apply files through the editor\'s one Save');
  assert.match(press, /negoRetractDraft\(c, _ceSay\.chId, \{ side: 'owner' \}\)/, 'Undo takes back our own unsent change');
  assert.match(press, /pdHasUnsent\(k\) && window\.pdSendWaiting\)\{ pdSendWaiting\(k\); return; \}\s*if \(window\.openShareModal\) openShareModal\(k\);/, 'the paper line\'s own Send');
  /* the rows read the clause's own words against Jambo's */
  const hunks = new Function('ceOps', fnOf(CE, 'ceSayHunks') + '; return ceSayHunks;')((a, b) => [
    { op: 'keep', text: 'The term is ' }, { op: 'del', text: 'three (3)' }, { op: 'ins', text: 'two (2)' }, { op: 'keep', text: ' years from the date, renewing unless ' },
    { op: 'del', text: 'ninety (90)' }, { op: 'ins', text: 'sixty (60)' }, { op: 'keep', text: ' days notice.' }]);
  assert.deepEqual(hunks('', ''), [{ was: 'three (3)', now: 'two (2)' }, { was: 'ninety (90)', now: 'sixty (60)' }]);
  assert.match(R('index.html'), /#ce-clausebody\.is-say ins,[^{]*\{opacity:\.55\}/, 'faint until decided');
});

test('6 the words, in both books', () => {
  for (const k of ['ce_say_status', 'ce_say_tag', 'ce_say_n_one', 'ce_say_n_other', 'ce_say_filed', 'ce_say_filed_w', 'ce_say_send', 'ce_say_another', 'ce_say_mine',
    'ce_say_undone', 'say_which', 'say_no_contract', 'say_viewer', 'say_signed', 'say_no_clause', 'say_no_name', 'say_narrow'])
    assert.equal((I18.match(new RegExp('\\n\\s+' + k + ':', 'g')) || []).length, 2, k + ' in both books');
});

/* 7 · FOUND ON THE OWNER'S LEASE (2 Dec 2026: "change clause 3.2" said "This contract has no clause 3.2"): the Articles were
   the headings ("ARTICLE III: …", no digit), so the shared lookup read no number, and 3.2 lived inside Article III's
   words. negoClauseByRef now reads "Article/Section N" (Roman too) and a paragraph that opens with the number — the
   lookup every door shares (the Clauses tab's Start redlining, "Open 8.3", the Playbook's "Amend Section N", say it). */
test('7 a lease numbered by Articles: 3.2 is found, 3.1 never takes 3.12, a title line opens its wording', () => {
  const { buildWorld, supplyContract } = require('./world');
  const w = buildWorld({ playbook: true, negotiationView: true, contractView: true }).win;
  const mk = h => `${h('ARTICLE II: RENT')}<p>2.1 Base Rent.</p><p>Tenant pays rent.</p>${h('ARTICLE III: USE OF PREMISES AND MAINTENANCE')}<p>3.12 Signs.</p><p>No signs.</p><p>3.1 Permitted Use.</p><p>Retail only.</p><p>3.2 Maintenance and Repairs.</p><p>Tenant keeps the interior clean.</p>${h('ARTICLE IV: INSURANCE')}<p>4.1 Tenant Insurance.</p><p>Insure.</p>`;
  const heads = supplyContract({ id: 'MK-469', redlineText: mk(t => `<h2>${t}</h2>`) });
  const g = (c, r) => { const x = w.negoClauseByRef(c, r, { init: true }); return x ? String(x.headingText || x.text).slice(0, 18) : null; };
  assert.equal(g(heads, '3.2'), 'ARTICLE III: USE O'); assert.equal(g(heads, '3'), 'ARTICLE III: USE O');
  assert.equal(g(heads, '4'), 'ARTICLE IV: INSURA'); assert.equal(g(heads, '5'), null);
  const paras = supplyContract({ id: 'MK-470', redlineText: mk(t => `<p>${t}</p>`) });
  assert.equal(g(paras, '3.1'), '3.1 Permitted Use.'); assert.equal(g(paras, '3.12'), '3.12 Signs.');
  assert.equal(g(paras, '3'), 'ARTICLE III: USE O');
  assert.equal(w.negoRomanNum('III'), 3); assert.equal(w.negoRomanNum('IX'), 9); assert.equal(w.negoRomanNum('abc'), 0);
  /* the title line "3.2 Maintenance and Repairs." opens the wording under it */
  const cl = w.negoClauseByRef(paras, '3.2', { init: true });
  const wordingOf = new Function('negoClauseList', fnOf(CA, 'sayWordingOf') + '; return sayWordingOf;')(c => w.negoClauseList(c));
  assert.equal(wordingOf(paras, cl).text, 'Tenant keeps the interior clean.');
  assert.match(fnOf(CA, 'jamboSayGo'), /cl = sayWordingOf\(c, cl\);/);
});

/* the fresh-eyes check of 3 Dec 2026: a change asked over several clauses in the verbs Jambo's box knows is drafted,
   never answered as a question; and the clause finder reads "Section 5.2" whole and no word as a Roman number */
test('fe-1 every verb that opens the editor as a change is one the editor drafts', () => {
  const CE = R('js/views/clauseeditor.js');
  assert.match(CE, /if \(whole && !opts\.asking && \(opts\.say \|\| ceWholeIsChange\(q\)\) && ceWholeMayChange\(\)\)\{/);
  const a = CE.slice(CE.indexOf('const CE_WHOLE_VERBS ='), CE.indexOf('function ceWholeIsChange(q){'));
  const i = CE.indexOf('function ceWholeIsChange(q){'); const f = new Function(a + CE.slice(i, CE.indexOf('\n}\n', i) + 2) + ';return ceWholeIsChange;')();
  for (const q of ['tighten clauses 3 and 5', 'Hey Jambo, change the notice period to 60 days everywhere', 'revise sections 4 and 7', 'okay change clause 3 and 4', 'Can you edit clause 4'])
    assert.equal(f(q), true, q);
  for (const q of ['what does clause 3 mean?', 'What is the notice period']) assert.equal(f(q), false, 'CONTROL: ' + q);
});
test('fe-2 "Section 5.2" is 5.2; "Article Civil matters" and "Part C" carry no number; "3 months" is no paragraph 3', () => {
  const NG = R('js/views/negotiation.js');
  const fn = n => { const i = NG.indexOf('function ' + n + '('); return NG.slice(i, NG.indexOf('\n}\n', i) + 2); };
  const list = [{ id: 'a', headingText: 'Section 5 Payment' }, { id: 'b', headingText: 'Section 5.2 Late payment' }, { id: 'c', headingText: 'Article Civil matters' },
    { id: 'd', headingText: 'Part C' }, { id: 'e', headingText: 'ARTICLE III Lease' }, { id: 'f', headingText: '1. Term', text: '3 months after signing the term starts.' }];
  const by = new Function('window', 'negoClauseList', fn('negoClauseByRef') + fn('negoRomanNum') + ';return negoClauseByRef;')({}, () => list);
  const id = r => (by({ negotiation: {} }, r) || {}).id;
  assert.equal(id('5.2'), 'b'); assert.equal(id('5'), 'a'); assert.equal(id('3'), 'e', 'CONTROL: ARTICLE III is still 3');
  assert.equal(id('153'), undefined); assert.equal(id('100'), undefined);
  list.splice(4, 1); assert.equal(id('3'), undefined, '"3 months" opening a sentence is not paragraph 3');
});
