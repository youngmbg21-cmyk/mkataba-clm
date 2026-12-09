/* f1396 — THE FIX BRIEF FROM USER TESTING (1–2 Dec 2026): the owner's list of faults, each with the test that would have
   caught it. AT THE PARENT every check below fails.
     #1  an amount is read with every digit: "SEK 2,000,000" is two million, in every common way of writing it, SEK and KES
         alike (draftAmountNum, the one amount rule; the sentence reader, Jambo's answer and the upload's guess all ask it)
     #2  a template's example number is a hint, never a term: drafting with no volume leaves the volume box empty, its
         example only "e.g. 5000", and the blank reader lists it to fill; a paper that has left drafting keeps its figure
     #7  an email in the sentence fills the sheet's Their email box: the free reader reads it, the draft route offers every
         paper the box and never says an address "Not applied", Jambo's answer lands in it, every form's box takes it
     #8  the Send screen's How it goes ticks "Reviewed" only when a colleague's review came back; out with one = "In review
         with a colleague", never asked = "Not reviewed internally", neither ticked
     #9  the stage is read off what happened and never steps back: Negotiate stands (amber) until the wording is agreed,
         before AND after Send; Fill after it, ticked only once nothing is owed; the deal page reads the same order
     #10 one status on every page and in Jambo: a record executed by any store (status, seal, execution stamp) is Signed
         (contractStatusOf, the server's srvStatusOf) — the labels and what Jambo is told read it
     #12 a colleague picker (reviewer, desk, our signer) shows name, title and role; the address only to an admin
         (colleagueEmailShown); a pick is held by id so two people of one name never mix
     #16 a send is addressed to their contact by name, else the company's WHOLE name ("Send to Mbagaya Minerals Ltd"),
         never one word cut off a company — on the Send screen's head and steps, Write it for me, the editor's rows,
         Approvals, the template shelf and the renewal rows
     #18 a stream name nearly another's ("Leasing 6 Rental" beside "Leasing & Rental", one letter off) is refused, said
         where it was typed (new stream, rename, the stream page) and on the server for a name the save brings
     #13 two-step sign-in is required of every admin, and of everyone once an admin ticks Require it for everyone: such an
         account reads but makes no change (the server's passwordCurrent asks srvTwoStepOwed), is shown the set-up screen
         first (renderTwoStepRequired), and cannot turn it off; a non-admin cannot flip the company rule
   WHO MUST NOT (#12): a non-admin sees no colleague's address in any picker, nor finds one by part of an address.
   WHO MUST NOT (#13): an admin without two-step makes no change; a non-admin never sets the company rule; a required
   person never turns it off.
   WHO MUST NOT: nobody — a reading of the person's own words. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const DR = R('js/draft.js'), WZ = R('js/wizard.js'), MD = R('js/metadata.js'), CT = R('js/views/contract.js');
const { buildWorld } = require('./world');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');

function reader(home){
  const W = { i18t: (k, o) => k + (o ? JSON.stringify(o) : ''), i18tn: (k, n) => k + ':' + n, jxCurrency: () => home };
  W.window = W; vm.createContext(W);
  vm.runInContext(DR, W);
  return W;
}

describe('f1396 #1 an amount keeps every digit', () => {
  const AMOUNTS = [
    ['{C} 2,000,000', 2000000], ['{C} 2 000 000', 2000000], ['{C} 2.000.000', 2000000], ['2m {C}', 2000000],
    ['{C} 2 million', 2000000], ['{C} 2M', 2000000], ['{C} 2,000,000 per year, 30-day payment', 2000000],
    ['{C} 1.5M', 1500000], ['{C} 2,500', 2500], ['{C} 750k', 750000], ['2,000,000 {C}', 2000000],
  ];
  for (const cur of ['SEK', 'KES']){
    const W = reader(cur);
    for (const [say, want] of AMOUNTS){
      const s = say.replace('{C}', cur);
      test(`${cur}: "${s}" is ${want}`, () => {
        const v = W.draftWordsRead(s).find(f => f.k === 'value');
        assert.ok(v, 'a value is read');
        assert.equal(v.put.value, String(want));
      });
    }
  }
  test('the owner\'s own sentence: SEK 2,000,000 is two million, quoted whole', () => {
    const v = reader('SEK').draftWordsRead('One-year raw material supply agreement with Mbagaya Minerals Ltd (Kenya) as our supplier of silica sand, SEK 2,000,000 per year, 30-day payment').find(f => f.k === 'value');
    assert.equal(v.put.value, '2000000'); assert.equal(v.quote, 'SEK 2,000,000');
  });
  test('the one rule: thousands marks, decimals, multipliers', () => {
    const N = reader('SEK').draftAmountNum;
    assert.equal(N('1,250.50'), 1250.5); assert.equal(N('1.250,50'), 1250.5); assert.equal(N('2 000 000'), 2000000);
    assert.equal(N('1,5', 'miljoner'), 1500000); assert.equal(N('abc'), 0); assert.equal(N('2,00,0'), 0);
  });
  test('Jambo\'s answer "2,000,000" for a number box is read by the same rule, never refused or cut', () => {
    assert.match(strip(WZ), /if\(b\.type==='number'&&!\/\^-\?\\d\+\(\?:\\\.\\d\+\)\?\$\/\.test\(f\.val\)&&typeof draftAmountNum==='function'\)\{ const n=draftAmountNum\(f\.val\); if\(n>0\) f\.val=String\(n\); \}/);
  });
  test('an upload\'s value guess asks the same rule', () => {
    assert.match(strip(MD), /window\.draftAmountNum\(val\[1\]\)/);
  });
});

/* contract.js's own field helpers, run for real over a contract (the view itself wires a page at load and cannot run here) */
function helpers(c){
  const a = CT.indexOf('  const dis=locked?'), b = CT.indexOf('  const CP=`<input', a);
  const m = CT.indexOf('  const f=c.fields||{};'), e = CT.indexOf('// an amount in shillings', m);
  assert.ok(a > 0 && b > a && m > b && e > m, 'the helpers are where they were');
  const body = CT.slice(a, b) + CT.slice(m, e) + '\n  return { N, M };';
  return new Function('c', 'locked', 'opts', 'i18t', body)(c, false, {}, (k, o) => k === 'ct_eg_num' ? 'e.g. ' + o.v : k);
}
const RM_C1 = () => { const i = CT.indexOf("{key:'c1', title:'Supply & Specification', body:`"); assert.ok(i > 0); return CT.slice(i, CT.indexOf('`}', i) + 2); };

describe('f1396 #2 a template\'s example is a hint, never a term', () => {
  test('the Raw Material paper still asks the volume through N, with 5000 as its example', () => {
    assert.match(RM_C1(), /\$\{N\('volume',5000\)\} metric tonnes/);
  });
  test('a draft with no volume: the box is empty, "e.g. 5000" its hint', () => {
    const { N, M } = helpers({ status: 'Draft', fields: {} });
    const box = N('volume', 5000);
    assert.match(box, /value=""/); assert.match(box, /placeholder="e\.g\. 5000"/);
    assert.match(M('deposit', 0, 'deposit SEK'), /value=""/);
  });
  test('a volume the person gave is drawn as given', () => {
    assert.match(helpers({ status: 'Draft', fields: { volume: '1200' } }).N('volume', 5000), /value="1200"/);
  });
  test('a paper that has left drafting keeps the figure it went out with', () => {
    assert.match(helpers({ status: 'Under Review', fields: {} }).N('volume', 5000), /value="5000"/);
  });
  test('the blank reader lists the volume as still to fill, never as filled', () => {
    const { N } = helpers({ status: 'Draft', fields: {} });
    const PAPER = `<div data-anchor="c1"><h4>1. Supply &amp; Specification</h4><p>The Supplier shall supply an estimated ${N('volume', 5000)} metric tonnes per annum.</p></div>`;
    const { win } = buildWorld({ blanks: true, templates: true });
    const c = { id: 'MK-515', name: 'Raw Material Supply', template: 'RM', status: 'Draft', counterparty: 'Mbagaya Minerals Ltd', value: 2000000, fields: {}, audit: [], metadata: {} };
    win.state = win.state || { contracts: [], settings: {} }; win.state.contracts = [c];
    win.docBody = () => PAPER; win.canEdit = () => true;
    const open = win.contractBlanksOpen(c).map(b => b.key);
    assert.ok(open.includes('volume'), 'volume is open: ' + JSON.stringify(open));
  });
  test('both books carry the hint\'s words', () => {
    const I = R('js/i18n.js');
    assert.match(I, /ct_eg_num: 'e\.g\. \{v\}'/); assert.match(I, /ct_eg_num: 't\.ex\. \{v\}'/);
  });
});

describe('f1396 #7 an email in the sentence fills Their email', () => {
  const SAID = 'One-year raw material supply agreement with Mbagaya Minerals Ltd (Kenya), SEK 2,000,000 per year, 30-day payment, email young.mbagaya@example.org';
  test('the free reader reads the address for the Their email box', () => {
    const f = reader('SEK').draftWordsRead(SAID).find(x => x.k === 'email');
    assert.ok(f, 'an email fact'); assert.deepEqual({ ...f.put }, { cpemail: 'young.mbagaya@example.org' });
  });
  test('the sheet names the fact and every form\'s box takes the address', () => {
    assert.match(WZ, /purpose:'for', cpemail:'email'(?:, side:'side')? \};/);
    assert.match(WZ, /const keys=new Set\(\(c\.fields\|\|\[\]\)\.map\(f=>f\.key\)\.concat\(\['cpemail'\]\)\);/);
    assert.match(WZ, /wzEmailHtml\(prefill&&prefill\.cpemail\)/);
    const LB = R('js/views/library.js');
    assert.equal((LB.match(/id="tf-cpemail"[^>]*value="\$\{[^}]*prefill&&prefill\.cpemail/g) || []).length, 2, 'both library forms');
    const I = R('js/i18n.js'); assert.match(I, /na_rd_k_email: 'Their email'/); assert.match(I, /na_rd_k_email: 'Deras e-post'/);
  });
  describe('the draft route', () => {
    let ai, h, W;
    before(async () => { ai = await startScriptedAi(); h = await startHati({ ANTHROPIC_BASE_URL: ai.base }); W = await seedWorkspace(h); });
    after(async () => { await h.stop(); await ai.stop(); });
    const CANDS = [{ id: 'RM', name: 'Raw Material Supply', blurb: 'supply', fields: [{ key: 'counterparty', label: 'Counterparty', type: 'party' }] }];
    const tool = input => [{ type: 'tool_use', id: 'tu_1', name: 'draft_from_sentence', input }];
    test('every paper is offered Their email; an address answers it and is never "Not applied"', async () => {
      ai.reset();
      ai.script(tool({ templateId: 'RM', why: 'fits', fields: [{ key: 'cpemail', value: 'young.mbagaya@example.org', quote: 'young.mbagaya@example.org' }],
        not_applied: ['email young.mbagaya@example.org', '30-day payment'] }));
      const r = await W.admin.json('/api/ai/draft', { method: 'POST', body: { sentence: SAID, candidates: CANDS } });
      const sent = JSON.stringify(ai.calls[ai.calls.length - 1].body);
      assert.match(sent, /cpemail/, 'the model is asked the box');
      assert.deepEqual(r.fields, [{ key: 'cpemail', value: 'young.mbagaya@example.org', quote: 'young.mbagaya@example.org' }]);
      assert.deepEqual(r.notApplied, ['30-day payment']);
    });
    test('an address not in their words is never put in the box', async () => {
      ai.reset();
      ai.script(tool({ templateId: 'RM', why: 'fits', fields: [{ key: 'cpemail', value: 'someone@else.com' }] }));
      const r = await W.admin.json('/api/ai/draft', { method: 'POST', body: { sentence: SAID, candidates: CANDS } });
      assert.deepEqual(r.fields, []);
    });
  });
});

describe('f1396 #8 Reviewed only where someone reviewed', () => {
  const CORE = R('js/core.js');
  const region = () => { const a = CORE.indexOf('    let rvOpen=0, rvBack=false;'), b = CORE.indexOf("i18t('sh_sp_t_notreviewed')", a);
    assert.ok(a > 0 && b > a, 'the step is read off the review record'); return CORE.slice(a, CORE.indexOf(';', b) + 1); };
  const step = (reqs, held) => new Function('c', 'held', 'reviewOpenList', 'reviewRequests', 'li', 'i18t', 'i18tn',
    region() + '\n return rvStep;')({}, held || 0, () => reqs.filter(r => r.status === 'open'), () => reqs,
    (cls, a, b) => cls + '|' + a + '|' + (b || ''), k => k, (k, n) => k + ':' + n);
  test('nobody asked: not reviewed internally, not ticked', () => assert.equal(step([]), '|sh_sp_t_notreviewed|'));
  test('a cancelled ask is no review', () => assert.equal(step([{ status: 'cancelled' }]), '|sh_sp_t_notreviewed|'));
  test('out with a colleague: in review, not ticked', () => assert.equal(step([{ status: 'open' }], 1), '|sh_sp_t_inreview|sh_sp_held_n:1'));
  test('a review that came back: ticked', () => assert.equal(step([{ status: 'returned' }]), 'is-done|sh_sp_t_reviewed|sh_sp_held_none'));
  test('the old always-ticked line is gone, the words are in both books', () => {
    assert.doesNotMatch(strip(CORE), /li\('is-done', i18t\('sh_sp_t_reviewed'\), held \? i18tn\('sh_sp_held_n', held, \{ n:held \}\) : i18t\('sh_sp_held_none'\)\)\}\$\{/);
    const I = R('js/i18n.js');
    for (const k of ['sh_sp_t_inreview', 'sh_sp_t_notreviewed']) assert.equal((I.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
  });
});

describe('f1396 #9 the stage never steps back', () => {
  const PD = R('js/paperdesk.js');
  const fn = name => { const i = PD.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return PD.slice(i, PD.indexOf('\n}\n', i) + 2); };
  /* RE-POINTED 2 Dec 2026 (owner: "Arrive → Fill → Read → Negotiate → Sign → Live", f1403): the stages in the new order,
     still read off what happened and never stepping back */
  const stageOf = (c, w) => new Function('window', 'negoExecuted', 'negoAnySignature', 'negoFillOpenCount', 'dealStands', 'cpReadyToSign', 'cpAcceptedWording', 'detailsOf',
    fn('dossierNowStage') + fn('dossierNegoStarted') + fn('dossierWordingAgreed') + fn('dossierFillOwed') + '\nreturn dossierNowStage;')(
    { contractReadOwed: () => !!w.unread }, x => x.status === 'Signed', () => !!w.signing, () => w.open || 0,
    () => ({ agreed: !!w.agreed }), () => !!w.ready, () => null, () => ({ items: [{ open: !!w.owed }] }))(c);
  test('MK-515, our paper with details owed: Fill before it is sent; Negotiate once it is — never back', () => {
    assert.equal(stageOf({ status: 'Draft' }, { owed: true }), 'fill');
    assert.equal(stageOf({ status: 'Under Review' }, { owed: true }), 'nego');
  });
  test('filled: Read until Jambo has read it, then Negotiate', () => {
    assert.equal(stageOf({ status: 'Draft' }, { unread: true }), 'read');
    assert.equal(stageOf({ status: 'Draft' }, {}), 'nego');
  });
  test('agreed: Sign (a detail still owed is said under Sign); signing started is Sign; signed is Live', () => {
    assert.equal(stageOf({ status: 'Under Review' }, { agreed: true, owed: true }), 'sign');
    assert.equal(stageOf({ status: 'Under Review' }, { agreed: true }), 'sign');
    assert.equal(stageOf({ status: 'Under Review' }, { ready: true }), 'sign', 'the other side ready to sign');
    assert.equal(stageOf({ status: 'Under Review' }, { signing: true, owed: true }), 'sign');
    assert.equal(stageOf({ status: 'Signed' }, {}), 'live');
  });
  test('a change still open is negotiating even when the rest was agreed', () => {
    assert.equal(stageOf({ status: 'Draft' }, { agreed: true, open: 1 }), 'nego');
  });
  test('the stage reading never reads the status word itself', () => {
    assert.doesNotMatch(strip(fn('dossierNowStage')), /c\.status === 'Under Review'/);
  });
  test('the deal page: one order, Fill before Read and Negotiate', () => {
    const { dpStages, DP_STAGES } = require('../js/dealstands.js');
    assert.deepEqual([...DP_STAGES], ['arrive', 'fill', 'read', 'nego', 'sign', 'live']);
    const st = (c, D) => Object.fromEntries(dpStages(c, D).map(x => [x.k, x.state]));
    const blank = st({ status: 'Draft', redlineText: 'Starts on [DATE].' }, { agreed: false, round: 1 });
    assert.deepEqual([blank.fill, blank.nego], ['now', 'later']);
    const full = st({ status: 'Draft', redlineText: 'Starts on 1 March 2027.' }, { agreed: false, round: 1 });
    assert.deepEqual([full.fill, full.nego], ['done', 'now']);
    const a = st({ status: 'Under Review', redlineText: 'x' }, { agreed: true });
    assert.deepEqual([a.nego, a.fill, a.sign], ['done', 'done', 'now']);
  });
});

describe('f1396 #10 one status on every page and in Jambo', () => {
  const CORE = R('js/core.js'), SRV = R('server/server.js');
  const line = (src, start) => { const i = src.indexOf(start); assert.ok(i >= 0, start); return src.slice(i, src.indexOf(';\n', i) + 1); };
  test('executed by any store is Signed; Declined stays; else the stored word', () => {
    const of = new Function(line(CORE, 'const contractStatusOf =') + '\nreturn contractStatusOf;')();
    assert.equal(of({ status: 'Draft', hash: 'abc' }), 'Signed');
    assert.equal(of({ status: 'Under Review', execution: { at: '2026-11-01' } }), 'Signed');
    assert.equal(of({ status: 'Draft' }), 'Draft');
    assert.equal(of({ status: 'Declined', hash: 'abc' }), 'Declined');
    const srv = new Function(line(SRV, 'const isExecutedRow =') + line(SRV, 'const srvStatusOf =') + '\nreturn srvStatusOf;')();
    for (const c of [{ status: 'Draft', hash: 'abc' }, { status: 'Draft' }, { status: 'Declined', hash: 'x' }]) assert.equal(srv(c), of(c), 'the twins agree');
  });
  test('every label reads it', () => {
    assert.match(line(CORE, 'const contractStage ='), /: contractStatusOf\(c\);$/);
    assert.match(CORE, /: statusChip\(contractStatusOf\(c\)\);/);
    assert.match(CORE, /: \(STATUS_META\[contractStatusOf\(c\)\] \|\| STATUS_META\.Draft\);/);
  });
  test('what Jambo is told reads it (no contract status straight off the record)', () => {
    assert.equal((SRV.match(/status: srvStatusOf\(c\)/g) || []).length, 5);
    for (const f of ['copilotCard']) assert.doesNotMatch(SRV.slice(SRV.indexOf('function ' + f + '('), SRV.indexOf('\n}\n', SRV.indexOf('function ' + f + '('))), /status: c\.status/);
  });
});

describe('f1396 #12 a colleague\'s address in a picker is an admin\'s to see', () => {
  const ME = { id: 'u_me', name: 'Young Mbagaya', role: 'legal', email: 'young@hati.test', title: 'Legal' };
  const ADM = { id: 'u_adm', name: 'Grace Wanjiru', role: 'admin', email: 'grace@hati.test', title: 'CEO' };
  const TWIN1 = { id: 'u_t1', name: 'John Mwangi', role: 'legal', email: 'john.m@hati.test', title: 'Counsel' };
  const TWIN2 = { id: 'u_t2', name: 'John Mwangi', role: 'legal', email: 'jm2@hati.test', title: 'Buyer' };
  const world = me => { const w = buildWorld({ user: me }); w.win.state = { settings: {}, contracts: [] };
    w.win.getUsers = () => [ME, ADM, TWIN1, TWIN2]; w.win.colleagueEmailShown = () => me.role === 'admin'; return w.win; };
  test('the one rule: an admin', () => {
    const CORE = R('js/core.js'); const i = CORE.indexOf('const colleagueEmailShown =');
    assert.ok(i > 0); assert.match(CORE.slice(i, CORE.indexOf('\n', i)), /isAdmin\(\)/);
  });
  test('a non-admin\'s row: name, title, role — no address', () => {
    const row = world(ME).reviewPersonRowHtml(ADM, false);
    assert.doesNotMatch(row, /grace@hati\.test/); assert.match(row, /Grace Wanjiru/); assert.match(row, /CEO/);
  });
  test('an admin\'s row carries the address', () => {
    assert.match(world(ADM).reviewPersonRowHtml(TWIN1, false), /john\.m@hati\.test/);
  });
  test('a pick by name holds the person chosen, never their namesake', () => {
    const W = world(ME);
    assert.equal(W.reviewResolvePerson('John Mwangi', null, 'u_t2').user.id, 'u_t2');
    assert.equal(W.deskResolvePerson('John Mwangi', null, 'u_t2').user.id, 'u_t2');
  });
  test('the signing route\'s team list and the said line ask the same rule', () => {
    assert.match(R('js/approvals.js'), /const mailShown=typeof colleagueEmailShown==='function'&&colleagueEmailShown\(\);/);
    assert.match(R('js/review.js'), /i18t\('rv_who_ok_name', \{ who: r\.user\.name \}\)/);
    const I = R('js/i18n.js'); assert.equal((I.match(/rv_who_ok_name:/g) || []).length, 2);
  });
});

describe('f1396 #16 never the first word of a company as a person', () => {
  const CORE = R('js/core.js');
  const fnOf = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n}\n', i) + 2); };
  const nameOf = (c, main) => new Function('contactMain', fnOf(CORE, 'theirSendName') + '\nreturn theirSendName;')(() => main || null)(c);
  test('no contact: the company\'s whole name', () => assert.equal(nameOf({ counterparty: 'Mbagaya Minerals Ltd' }), 'Mbagaya Minerals Ltd'));
  test('their contact, by name', () => assert.equal(nameOf({ counterparty: 'Mbagaya Minerals Ltd' }, { name: 'Erik Lund' }), 'Erik Lund'));
  test('a contact named as the company is the company', () => assert.equal(nameOf({ counterparty: 'Delta LLC' }, { name: 'delta llc' }), 'Delta LLC'));
  test('no screen cuts a company to its first word', () => {
    for (const f of ['js/core.js', 'js/views/library.js', 'js/paperdesk.js', 'js/views/clauseeditor.js', 'js/views/approvalsview.js'])
      assert.doesNotMatch(strip(R(f)), /counterparty[^;\n]*split\(\/\\s\+\/\)\[0\]/, f);
    assert.match(CORE, /const short=theirSendName\(c\) \|\| String\(who\|\|''\);/);
    assert.match(CORE, /const short=theirSendName\(c\)\|\|who;/);
  });
});

describe('f1396 #18 no near-duplicate stream names', () => {
  const TP = R('js/templates.js'), SRV = R('server/server.js');
  const slice = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, a); return src.slice(i, src.indexOf(b, i)); };
  const near = new Function(slice(TP, 'const folderNameKey =', 'function folderNearName') + '\nreturn folderNamesNear;')();
  const srvNear = new Function(slice(SRV, 'const srvFolderKey =', 'const FILING_MAX') + '\nreturn srvFolderNear;')();
  const CASES = [['Leasing 6 Rental', 'Leasing & Rental', true], ['Leasing and Rental', 'Leasing & Rental', true], ['Logistic', 'Logistics', true],
    ['Procurment', 'Procurement', true], ['Test', 'test', true], ['Sales', 'Legal', false], ['Hotel', 'Hostel', false], ['Transport', 'Treasury', false]];
  for (const [a, b, want] of CASES) test(`"${a}" ~ "${b}": ${want}`, () => { assert.equal(near(a, b), want); assert.equal(srvNear(a, b), want, 'the twins agree'); });
  test('every door asks it: the writer, rename, new stream, the stream page', () => {
    assert.match(TP, /if\(folderNearName\(name\)\) return null;/);
    /* RE-POINTED 2 Dec 2026 (f1399): the rename answers after the server, so its refusal is a promise of false */
    assert.match(TP, /if\(folderNearName\(name, id\)\) return Promise\.resolve\(false\);/);
    assert.match(TP, /const near=o\.near\?o\.near\(name\):null;/);
    const ST = R('js/views/settings.js');
    /* 2 Dec 2026 (f1399): a fourth door, the Name line on the stream's own sheet */
    assert.equal((ST.match(/i18t\('st_sw_new_near'/g) || []).length, 4);
    assert.equal((R('js/i18n.js').match(/st_sw_new_near:/g) || []).length, 2);
  });
  describe('the server', () => {
    let h, W;
    before(async () => { h = await startHati(); W = await seedWorkspace(h); });
    after(async () => { await h.stop(); });
    const put = streams => W.admin.raw('/api/settings/filing', { method: 'PUT', body: { valueStreams: streams, templateCategories: [] } });
    test('a new near twin is refused with the stream it is near', async () => {
      assert.equal((await put([{ id: 'lr', name: 'Leasing & Rental' }])).status, 200);
      const r = await put([{ id: 'lr', name: 'Leasing & Rental' }, { id: 'lr6', name: 'Leasing 6 Rental' }]);
      assert.equal(r.status, 400); assert.match(r.json.error, /Leasing & Rental/);
    });
    test('a clearly different name is kept', async () => {
      assert.equal((await put([{ id: 'lr', name: 'Leasing & Rental' }, { id: 'tr', name: 'Transport' }])).status, 200);
    });
  });
});

describe('f1396 #13 two-step sign-in, required', () => {
  const crypto = require('node:crypto');
  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const dec = s0 => { let bits = 0, val = 0; const out = []; for (const ch of String(s0).toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    val = (val << 5) | B32.indexOf(ch); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } } return Buffer.from(out); };
  const codeOf = secret => { const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
    const hh = crypto.createHmac('sha1', dec(secret)).update(msg).digest(); const o = hh[hh.length - 1] & 0xf;
    return String((((hh[o] & 0x7f) << 24) | (hh[o + 1] << 16) | (hh[o + 2] << 8) | hh[o + 3]) % 1e6).padStart(6, '0'); };
  let h, admin, legal;
  before(async () => {
    h = await startHati({ HATI_TWO_STEP_REQUIRED: 'on' });
    admin = h.client('admin');
    await admin.json('/api/setup', { method: 'POST', body: { org: 'Young', name: 'Young Mbagaya', email: 'admin@example.co.ke', password: 'adminpassword1', data: { contracts: [], settings: {} } } });
  });
  after(async () => { await h.stop(); });
  test('an admin without it: owed, reads, but makes no change', async () => {
    const b = await admin.raw('/api/bootstrap'); assert.equal(b.status, 200); assert.equal(b.json.me.twoStepOwed, true);
    const r = await admin.raw('/api/users', { method: 'POST', body: { name: 'Grace Legal', email: 'grace@example.co.ke', role: 'legal', password: 'temporary-pass-1' } });
    assert.equal(r.status, 403); assert.equal(r.json.twoStepRequired, true);
  });
  test('turning it on is never shut, and then the admin acts', async () => {
    const st = await admin.raw('/api/me/totp/start', { method: 'POST', body: {} }); assert.equal(st.status, 200);
    const v = await admin.raw('/api/me/totp/verify', { method: 'POST', body: { code: codeOf(st.json.secret) } }); assert.equal(v.status, 200);
    admin._secret = st.json.secret;
    assert.equal((await admin.raw('/api/bootstrap')).json.me.twoStepOwed, false);
    const r = await admin.raw('/api/users', { method: 'POST', body: { name: 'Grace Legal', email: 'grace@example.co.ke', role: 'legal', password: 'temporary-pass-1' } });
    assert.equal(r.status, 200, r.text);
    legal = h.client('grace');
    await legal.json('/api/login', { method: 'POST', body: { email: 'grace@example.co.ke', password: 'temporary-pass-1' } });
    await legal.json('/api/password/change', { method: 'POST', body: { current: 'temporary-pass-1', password: 'their-own-pass-9' } });
  });
  test('a required admin cannot turn it off', async () => {
    const r = await admin.raw('/api/me/totp/disable', { method: 'POST', body: { code: codeOf(admin._secret) } });
    assert.equal(r.status, 403); assert.equal(r.json.twoStepRequired, true);
  });
  test('a member is not owed it until the company asks; a member cannot ask it', async () => {
    assert.equal((await legal.raw('/api/bootstrap')).json.me.twoStepOwed, false);
    assert.equal((await legal.raw('/api/settings', { method: 'PUT', body: { twoStepAll: true } })).status, 403);
  });
  test('Require it for everyone: the member is owed it and makes no change; an older blob never takes it off', async () => {
    assert.equal((await admin.raw('/api/settings', { method: 'PUT', body: { twoStepAll: true } })).status, 200);
    assert.equal((await legal.raw('/api/bootstrap')).json.me.twoStepOwed, true);
    const w = await legal.raw('/api/settings/filing', { method: 'PUT', body: { valueStreams: [], templateCategories: [] } });
    assert.equal(w.status, 403); assert.equal(w.json.twoStepRequired, true);
    assert.equal((await admin.raw('/api/settings', { method: 'PUT', body: { aiNavigate: true } })).status, 200);
    assert.equal((await legal.raw('/api/bootstrap')).json.me.twoStepOwed, true, 'still on after a save without the key');
  });
  test('off for now (owner, 2 Dec 2026): unless the server is started with the rule on, nobody is asked', async () => {
    const h2 = await startHati({ HATI_TWO_STEP_REQUIRED: '' });
    try {
      const a = h2.client('admin');
      await a.json('/api/setup', { method: 'POST', body: { org: 'Young', name: 'Young Mbagaya', email: 'admin@example.co.ke', password: 'adminpassword1', data: { contracts: [], settings: {} } } });
      const b = await a.raw('/api/bootstrap');
      assert.equal(b.json.me.twoStepOwed, false); assert.equal(b.json.me.twoStepRule, false);
      assert.equal((await a.raw('/api/users', { method: 'POST', body: { name: 'G', email: 'g@example.co.ke', role: 'legal', password: 'temporary-pass-1' } })).status, 200);
      assert.match(R('js/views/settings.js'), /const rule=!tsRule\?'':/, 'no line and no switch while it is off');
    } finally { await h2.stop(); }
  });
  test('a colleague\'s copy never carries whether they owe it', () => {
    assert.match(R('server/server.js'), /const ADMIN_ONLY_USER_FIELDS = \[[^\]]*'twoStepOwed'/);
  });
  test('the browser meets it first: startApp shows the set-up screen, and the wording is in both books', () => {
    const CORE = R('js/core.js');
    assert.match(CORE, /if\(REMOTE && REMOTE\.me && REMOTE\.me\.twoStepOwed\)\{ renderTwoStepRequired\(\); return; \}/);
    const I = R('js/i18n.js');
    for (const k of ['tsr_title', 'tsr_why_admin', 'tsr_why_all', 'tsr_start', 'tsr_sign_out', 'st_ls_two_all']) assert.equal((I.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
  });
});

/* ============================================================
   #5 THE BOOK'S NUMBERS — ONE DEFINITION EACH, EVERY PAGE AND JAMBO (owner, 2 Dec 2026: "lets fix this issue once and
   for all"; picks: Needs you = things, Drafting and In review apart, Ended = past end date only, the bar Drafting · In
   review · Live · Ended). One fixed book is counted by the Board, Home, the Contracts page, the lessons, Jambo in the
   browser and Jambo on the server: every count must be the same.
   ============================================================ */
const { loadViews } = require('./dom');
const dayN = n => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/* 12 contracts: 2 drafting (one with a planned end), 2 in review (one with a planned end), 3 live (one ending in 40 days),
   1 ended, and four outside the book: declined, archived, an amendment, a working file */
const BOOK12 = () => [
  { id: 'MK-1', name: 'Draft one', counterparty: 'A', folder: 'proc', status: 'Draft', value: 1, metadata: {}, audit: [] },
  { id: 'MK-2', name: 'Draft dated', counterparty: 'A', folder: 'proc', status: 'Draft', value: 1, expiry: dayN(20), metadata: {}, audit: [] },
  { id: 'MK-3', name: 'Review one', counterparty: 'B', folder: 'proc', status: 'Under Review', value: 1, metadata: {}, audit: [] },
  { id: 'MK-4', name: 'Review dated', counterparty: 'B', folder: 'proc', status: 'Under Review', value: 1, expiry: dayN(30), metadata: {}, audit: [] },
  { id: 'MK-5', name: 'Live ending', counterparty: 'C', folder: 'proc', status: 'Signed', value: 1, expiry: dayN(40), metadata: {}, audit: [] },
  { id: 'MK-6', name: 'Live far', counterparty: 'C', folder: 'proc', status: 'Signed', value: 1, expiry: dayN(200), metadata: {}, audit: [] },
  { id: 'MK-7', name: 'Live open-ended', counterparty: 'C', folder: 'proc', status: 'Signed', value: 1, metadata: {}, audit: [] },
  { id: 'MK-8', name: 'Ended', counterparty: 'D', folder: 'proc', status: 'Signed', value: 1, expiry: dayN(-30), metadata: { expiryDate: dayN(-30) }, audit: [] },
  { id: 'MK-9', name: 'Declined', counterparty: 'E', folder: 'proc', status: 'Declined', value: 1, metadata: {}, audit: [] },
  { id: 'MK-10', name: 'Archived', counterparty: 'E', folder: 'proc', status: 'Signed', value: 1, expiry: dayN(50), archived: { at: dayN(-1) }, metadata: {}, audit: [] },
  { id: 'MK-11', name: 'Amendment', counterparty: 'C', folder: 'proc', status: 'Signed', value: 1, parentId: 'MK-7', metadata: {}, audit: [] },
  { id: 'RL-001', name: 'Their paper', counterparty: 'F', folder: 'proc', status: 'Under Review', value: 1, metadata: {}, audit: [] },
];
const WANT = { total: 8, drafting: 2, review: 2, live: 3, ended: 1, ending: 1 };
/* the browser's live, the same rule the server's srvContractIsLive keeps for these rows */
const liveStub = c => !!c && !c.archived && !c.parentId && c.status === 'Signed' && !(c.expiry && c.expiry < dayN(0));

describe('f1396 #5 one count of the book, every page and Jambo', () => {
  test('the definitions themselves', () => {
    const BK = require('../js/bookcount.js');
    const o = { live: liveStub, endOf: c => c.expiry || null, daysTo: iso => Math.round((Date.parse(iso + 'T00:00:00Z') - Date.parse(dayN(0) + 'T00:00:00Z')) / 864e5) };
    const B = BK.bookFigures(BOOK12(), o);
    assert.deepEqual({ total: B.total, drafting: B.drafting, review: B.review, live: B.live, ended: B.ended, ending: B.ending }, WANT);
    assert.equal(B.drafting + B.review + B.live + B.ended, B.total, 'the four parts add up to the book');
    assert.deepEqual(B.ids.ending, ['MK-5'], 'a draft or a paper in review with a date is never "ending"');
  });
  test('the Board, Home and the lessons say the book\'s numbers', () => {
    const sb = loadViews(['js/obligations.js', 'js/desknight.js', 'js/views/home.js', 'js/payterms.js', 'js/views/homeboard.js', 'js/lesson.js'], {
      contractOwnedBy: () => false, addEventListener() {}, removeEventListener() {}, contractIsLive: liveStub,
      contractExpired: c => c.status === 'Signed' && !!c.expiry && c.expiry < dayN(0), todayISO: () => dayN(0),
      state: { contracts: BOOK12(), settings: {}, view: 'dashboard', serverStats: { total: 12 } } });
    const d = sb.hbBookData('all');
    assert.deepEqual({ live: d.figs.live.n, ending: d.figs.ending.n, ended: d.figs.past.n }, { live: WANT.live, ending: WANT.ending, ended: WANT.ended }, 'the Board\'s figures');
    assert.deepEqual(d.stages.map(s => s.k + ':' + s.n).join(' '), `drafting:${WANT.drafting} review:${WANT.review} live:${WANT.live} ended:${WANT.ended}`, 'the Board\'s bar');
    assert.equal(d.stages.reduce((a, s) => a + s.n, 0), WANT.total, '"Where all N stand"');
    const S = sb.hmDashSlices();
    assert.deepEqual({ live: S.live.length, ending: S.exp90.length, ended: S.lapsed.length }, { live: WANT.live, ending: WANT.ending, ended: WANT.ended }, 'Home\'s slices');
    const F = sb.LS_READ.book_figures({ cs: sb.hbBook('all'), live: [] });
    const v = k => (F.rows.find(r => r.k === k) || {}).cells[1].v;
    assert.deepEqual({ live: v('live'), ending: v('ending'), ended: v('past') }, { live: WANT.live, ending: WANT.ending, ended: WANT.ended }, 'the lessons');
  });
  test('the Contracts page says the same: All, "Where all N stand", its bar, the 90-day view and In review', () => {
    const win = buildWorld({ registerView: true, family: true }).win;
    win.state = { contracts: BOOK12(), settings: {}, view: 'register' };
    win.getContract = id => win.state.contracts.find(x => x.id === id);
    win.todayISO = () => dayN(0); win.newLookOn = () => true; win.contractIsLive = liveStub;
    win.FOLDERS = { proc: { id: 'proc', name: 'Procurement' } }; win.canAccessFolder = () => true;
    win.daysUntil = iso => Math.round((Date.parse(String(iso).slice(0, 10) + 'T00:00:00Z') - Date.parse(dayN(0) + 'T00:00:00Z')) / 864e5);
    win.counterNeedsCount = () => 27;
    win.counterNeedsByContract = () => ({ n: 27, byCid: new Map([['MK-3', 2], ['MK-5', 1]]) });
    win.eval('_regOpts = { home: true, hostId: "ct-place" };');
    if (typeof win.familyIndexDirty === 'function') win.familyIndexDirty();
    const head = win.regFoldersHeadHtml(), html = win.regFoldersHtml();
    const chip = k => { const m = new RegExp('data-ctf-tab="' + k + '"[\\s\\S]*?<span>(\\d+)</span>').exec(head); return m ? Number(m[1]) : null; };
    assert.equal(chip('all'), WANT.total, 'the All chip');
    assert.equal(chip('needs'), 27, 'Needs you is the Board\'s things, never 0 beside a Board that says 27');
    const fig = k => { const m = new RegExp('data-ctf-fig="' + k + '"[^>]*><span>[^<]*</span><b>(\\d+)</b>').exec(html); return m ? Number(m[1]) : null; };
    assert.equal(fig('all'), WANT.total, 'the landing\'s Contracts');
    assert.equal(fig('need'), 27, 'the landing\'s Need you');
    assert.equal(fig('review'), WANT.review, 'In review is sent or negotiated, never a draft');
    assert.equal(fig('end'), WANT.ending, 'Ends within 90 days is live and ending');
    assert.match(html, new RegExp(`Where all ${WANT.total} stand`), '"Where all N stand"');
    assert.match(html, new RegExp(`${WANT.drafting} drafting[\\s\\S]*${WANT.review} in review[\\s\\S]*${WANT.live} live[\\s\\S]*${WANT.ended} ended`), 'its legend, the four parts');
    const R = win.regState(); R.type = 'all'; R.view = null; R.only = null; R.query = '';
    assert.equal(win.regRowsCount(win.regFiltered(), R), WANT.total, 'the All list the chip opens');
    R.view = 'expiring90'; assert.deepEqual(win.regFiltered().map(c => c.id).join(','), 'MK-5', 'the list\'s 90-day view');
    R.view = 'expired'; assert.deepEqual(win.regFiltered().map(c => c.id).join(','), 'MK-8', 'the list\'s Ended view');
    R.view = null;
    assert.equal(win.regNeedsThings(R), 27, 'the list\'s Needs you tab');
  });
  test('Jambo in the browser quotes the book\'s numbers', () => {
    const win = loadViews(['js/obligations.js', 'js/family.js', 'js/aichart.js', 'js/views/reports.js', 'js/views/healthreport.js', 'js/ai.js'],
      { state: { contracts: BOOK12(), settings: {}, view: 'dashboard', serverStats: null, shareOverview: {}, shareByContract: {}, aiFeed: [] },
        cKind: () => 'Agreement', riskBand: () => 'green', openFindings: () => [], canViewValues: () => false, contractIsLive: liveStub,
        jxCurrency: () => 'KES', jxName: () => 'Kenya', getContract: () => null });
    const P = JSON.parse(JSON.stringify(win.aiPortfolioFigures().parts));
    assert.deepEqual(P, WANT);
    assert.match(win.aiPortfolioSays(win.aiPortfolioFigures()), new RegExp(`${WANT.total} contracts — ${WANT.drafting} drafting, ${WANT.review} in review \\(sent or being negotiated\\), ${WANT.live} live \\(signed and in force\\), ${WANT.ended} ended`));
  });
  describe('Jambo on the server quotes the same numbers', () => {
    let ai, h, W;
    before(async () => { ai = await startScriptedAi(); h = await startHati({ ANTHROPIC_BASE_URL: ai.base }); W = await seedWorkspace(h, { contracts: BOOK12(), approvalRules: [] }); });
    after(async () => { await h.stop(); await ai.stop(); });
    test('the system block names the book\'s four parts and its ending, as the pages count them', async () => {
      ai.reset();
      await W.admin.json('/api/ai/chat', { method: 'POST', body: { messages: [{ role: 'user', content: 'how many contracts do we have?' }] } });
      const sent = JSON.stringify(ai.calls[0] && ai.calls[0].body);
      const m = /THE BOOK, as every page counts it \(quote these, never your own count\): (\d+) contracts? — (\d+) drafting, (\d+) in review \(sent or being negotiated\), (\d+) live \(signed and in force\), (\d+) ended \([^)]*\); (\d+) live ones? ends? within 90 days/.exec(sent);
      assert.ok(m, 'the sentence is in the server\'s system block');
      const [total, drafting, review, live, ended, ending] = m.slice(1).map(Number);
      assert.deepEqual({ total, drafting, review, live, ended, ending }, WANT);
    });
  });
  test('the browser and the server say the sentence word for word, and the 90 days are the file\'s', () => {
    const AI = R('js/ai.js'), SRV = R('server/server.js');
    const said = src => { const i = src.indexOf("if (P) t += ` THE BOOK"); return src.slice(i, src.indexOf('\n', i)); };
    assert.ok(said(AI).length > 40); assert.equal(said(AI), said(SRV));
    assert.equal(require('../js/bookcount.js').BOOK_ENDING_DAYS, 90);
    assert.match(AI, /const BOOK_ENDING_DAYS_SAID = 90;/); assert.match(SRV, /const BOOK_ENDING_DAYS_SAID = 90;/);
  });
  test('the Live tooltip says what Live counts', () => {
    const I = R('js/i18n.js');
    assert.doesNotMatch(I, /hb_f_live_tip: "Every contract that is not archived or closed/);
    assert.match(I, /hb_f_live_tip: "Signed contracts still in force/);
  });
});
