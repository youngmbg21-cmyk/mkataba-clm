/* f1402 — REQUEST TO CONTRACT, ROUND 3, AND THE TARGET PROCESS (user testing, 2 Dec 2026). AT THE PARENT every check
   below fails. The owner's picks: item 18 "No new role"; before sending "Hold, with send anyway"; targets "2 · 5 · 3
   days"; alerts to "Owner of the stage" (bell and Needs you, no email).
     #16 leaving step 1 of the request form fills the empty other-company, value and date boxes from the words
     #17 a request with no stream takes the stream of the paper its words name
     #18 nobody takes their own request — not on the page, not on the server
     #19 a fresh draft goes to review whole
     #20 Keep all, the proposals grouped by section
     the target process: the send holds until the asker says Looks right; each stage has a target and is late on its
     owner's desk; one question to the asker, answered on their request; the details known; the timeline to Signed;
     From a request on New agreement
   WHO MUST NOT: the asker takes their own request; anyone but the asker answers the question; a Viewer asks it; the
   asker asks themselves; a second question while one waits. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { startHati, seedWorkspace, FOLDER_A } = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const IK = R('js/views/intake.js');
const fnOf = (src, name) => { const a = src.indexOf(name); return src.slice(a, src.indexOf('\n}\n', a) + 2); };

describe('f1402 the server: own request, the one question', () => {
  let h, W, me, rq;
  before(async () => {
    h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
    me = (await W.restricted.json('/api/bootstrap')).me;
    rq = (await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'Packaging supply agreement', need: 'Cartons', folder: FOLDER_A } })).request;
  });
  after(async () => { await h.stop(); });
  test('#18 the asker cannot take their own request; a colleague can', async () => {
    const r = await W.restricted.raw('/api/intake/' + rq.id, { method: 'PATCH', body: { status: 'open', assignee: me.id } });
    assert.equal(r.status, 400); assert.equal(r.json.ownAsk, true);
    const adminMe = (await W.admin.json('/api/bootstrap')).me;
    assert.equal((await W.admin.raw('/api/intake/' + rq.id, { method: 'PATCH', body: { status: 'open', assignee: adminMe.id } })).status, 200);
  });
  test('one question: asked by an editor, never by the asker; one at a time; answered by the asker alone', async () => {
    assert.equal((await W.restricted.raw('/api/intake/' + rq.id + '/ask', { method: 'POST', body: { question: 'x' } })).status, 400, 'not one\'s own');
    assert.equal((await W.admin.raw('/api/intake/' + rq.id + '/ask', { method: 'POST', body: { question: '' } })).status, 400, 'a question has words');
    const a = await W.admin.raw('/api/intake/' + rq.id + '/ask', { method: 'POST', body: { question: 'How many cartons a month?' } });
    assert.equal(a.status, 200); assert.equal(a.json.request.question.q, 'How many cartons a month?');
    assert.equal((await W.admin.raw('/api/intake/' + rq.id + '/ask', { method: 'POST', body: { question: 'And another?' } })).status, 409, 'one at a time');
    assert.equal((await W.unrestricted.raw('/api/intake/' + rq.id + '/ask/answer', { method: 'POST', body: { answer: 'x' } })).status, 404, 'only the asker answers');
    const ans = await W.restricted.raw('/api/intake/' + rq.id + '/ask/answer', { method: 'POST', body: { answer: '40,000' } });
    assert.equal(ans.status, 200); assert.equal(ans.json.request.question.answer, '40,000'); assert.ok(ans.json.request.question.answeredAt);
    assert.equal((await W.restricted.raw('/api/intake/' + rq.id + '/ask/answer', { method: 'POST', body: { answer: 'again' } })).status, 409, 'answered once');
  });
  test('the targets an admin saves are whole days, 0 to 60', async () => {
    const cur = (await W.admin.json('/api/bootstrap')).settings || {};
    await W.admin.json('/api/settings', { method: 'PUT', body: { ...cur, intakeTargets: { take: 3, draft: 'x', check: 99 } } });
    assert.deepEqual((await W.admin.json('/api/bootstrap')).settings.intakeTargets, { take: 3 });
  });
});

describe('f1402 the page: who takes, targets, the hold, readiness', () => {
  const ctx = (me, list, settings) => {
    const W = { window: null, currentUser: () => me, state: { settings: settings || {} }, i18t: (k, o) => k + (o ? JSON.stringify(o) : ''), _intake: { list: list || [] } };
    W.window = W; vm.createContext(W);
    vm.runInContext(`const IK_LIVE=['open','accepted']; var _intake=window._intake; const _ikMe=()=>currentUser();
      const ikIsMine=r=>{ const m=_ikMe(); return !!(m&&r&&r.by&&r.by.id===m.id); }; const ikFirst=n=>String(n||'').split(/\\s+/)[0]||'';
      ${fnOf(IK, 'function intakeMayTake(')}${IK.slice(IK.indexOf('const IK_TARGET_DEFAULT'), IK.indexOf('/* THE REQUEST A CONTRACT WAS DRAFTED FOR'))
        .replace(/const IK_READY_KEYS[\s\S]*?\n\}\n/, '')}${fnOf(IK, 'function intakeOfContract(')}${fnOf(IK, 'function intakeSendHold(')}
      window.F={intakeMayTake,intakeTargets,intakeStageOf,intakeLateHeldRows,intakeSendHold};`, W);
    W.canEdit = () => true;
    return W;
  };
  const day = n => new Date(Date.now() - n * 864e5).toISOString();
  test('#18 never one\'s own; a Viewer never', () => {
    const F = ctx({ id: 'u1' }).F;
    assert.equal(F.intakeMayTake({ by: { id: 'u1' } }, true), false);
    assert.equal(F.intakeMayTake({ by: { id: 'u2' } }, true), true);
    assert.equal(F.intakeMayTake({ by: { id: 'u2' } }, false), false);
  });
  test('targets 2 · 5 · 3 by default; an admin\'s own days read', () => {
    assert.deepEqual({ ...ctx({ id: 'u1' }).F.intakeTargets() }, { take: 2, draft: 5, check: 3 });
    assert.deepEqual({ ...ctx({ id: 'u1' }, [], { intakeTargets: { take: 1, draft: 0 } }).F.intakeTargets() }, { take: 1, draft: 0, check: 3 });
  });
  test('each stage, its owner, late only past its target', () => {
    const F = ctx({ id: 'u1' }).F;
    assert.deepEqual([F.intakeStageOf({ status: 'open', createdAt: day(3) }).stage, F.intakeStageOf({ status: 'open', createdAt: day(3) }).late], ['take', true]);
    assert.equal(F.intakeStageOf({ status: 'open', createdAt: day(1) }).late, false);
    const held = { status: 'open', createdAt: day(9), takenAt: day(6), assignee: { id: 'u1' } };
    assert.deepEqual([F.intakeStageOf(held).stage, F.intakeStageOf(held).late, F.intakeStageOf(held).owner], ['draft', true, 'u1']);
    const chk = { status: 'drafted', contractId: 'MK-1', by: { id: 'u9' }, check: { state: 'sent', at: day(4) } };
    assert.deepEqual([F.intakeStageOf(chk).stage, F.intakeStageOf(chk).late, F.intakeStageOf(chk).owner], ['check', true, 'u9']);
    assert.equal(ctx({ id: 'u1' }, [], { intakeTargets: { draft: 0 } }).F.intakeStageOf(held).late, false, '0 is no target');
  });
  test('a request held past its drafting target is late on its holder\'s desk only', () => {
    const late = { id: 'IR-1', status: 'open', createdAt: day(9), takenAt: day(6), assignee: { id: 'u1' } };
    assert.equal(ctx({ id: 'u1' }, [late]).F.intakeLateHeldRows().length, 1);
    assert.equal(ctx({ id: 'u2' }, [late]).F.intakeLateHeldRows().length, 0);
  });
  test('the send holds until the asker says Looks right; never for the asker\'s own send', () => {
    const list = [{ id: 'IR-2', contractId: 'MK-9', by: { id: 'u9', name: 'Wanjiru Kamau' }, check: null }];
    const F = ctx({ id: 'u1' }, list).F;
    assert.match(F.intakeSendHold({ id: 'MK-9' }), /^ik_hold_unsent/);
    list[0].check = { state: 'sent' }; assert.match(F.intakeSendHold({ id: 'MK-9' }), /^ik_hold_waiting/);
    list[0].check = { state: 'change' }; assert.match(F.intakeSendHold({ id: 'MK-9' }), /^ik_hold_change/);
    list[0].check = { state: 'ok' }; assert.equal(F.intakeSendHold({ id: 'MK-9' }), '');
    list[0].check = null; assert.equal(ctx({ id: 'u9' }, list).F.intakeSendHold({ id: 'MK-9' }), '', 'their own send');
    assert.equal(F.intakeSendHold({ id: 'MK-77' }), '', 'no request, no hold');
    assert.match(R('js/core.js'), /const h=\(typeof intakeSendHold==='function'\)\?intakeSendHold\(c\):''; if\(h\) add\('block','requester',h\);/);
  });
  test('late rows and questions reach Needs you and the bell', () => {
    const CN = R('js/views/counter.js'), AP = R('js/app.js');
    assert.match(CN, /reqs\.forEach\(r => out\.push\(\{ k: 'req', kind: 'request', urgent: ikLate\(r\), r \}\)\);/);
    assert.match(CN, /held\.forEach\(r => out\.push\(\{ k: 'req', kind: 'request', urgent: true, r \}\)\);/);
    assert.match(AP, /intakeLateHeldRows\(\)\.forEach/);
    assert.match(IK, /\.filter\(r => r && r\.question && !r\.question\.answeredAt && r\.by && String\(r\.by\.id\) === String\(me\.id\)\)/);
  });
});

describe('f1402 #16 #17 #19 #20 and the pieces on the page', () => {
  test('#16 step 1 fills the empty boxes from the words', () => {
    const f = fnOf(IK, 'function intakeWordsFill(');
    assert.match(f, /draftWordsRead\(words\)/); assert.match(f, /window\.caDraftWith\(words\)/);
    assert.match(f, /if\(!el\|\|!v\|\|String\(el\.value\|\|''\)\.trim\(\)\) return 0;/, 'only an empty box');
    assert.match(IK, /if\(ikAt\(\)===1\)\{ await libReady; intakeWordsFill\(\); \}/);
  });
  test('#17 filed in its paper\'s stream, a stream the asker may file in', () => {
    const f = fnOf(IK, 'function intakeFitFolder(');
    assert.match(f, /if\(!fit\|\|!fit\.strong\) return '';/); assert.match(f, /canAccessFolder\(f\)/);
    assert.match(IK, /folder:g\('ik-folder'\)\|\|intakeFitFolder\(/);
  });
  test('#19 a fresh draft goes to review whole', () => {
    const RV = R('js/review.js');
    assert.match(RV, /const whole = !scope\.all\.length && !!o\.whole && reviewWholeOk\(c\);/);
    assert.match(fnOf(RV, 'function reviewWholeOk('), /String\(c\.status \|\| 'Draft'\) !== 'Draft'/);
    assert.match(RV, /ids: chosen\(\), whole: !reviewScope\(c\)\.all\.length \}/);
  });
  test('#20 Keep all, by section', () => {
    const TB = R('js/views/templatebuilder.js');
    assert.match(TB, /data-tb-keep-all>/); assert.match(TB, /data-tb-cand-keepall>/);
    assert.match(fnOf(TB, 'function tbKeepAllBlanks('), /for \(let i = n - 1; i >= 0; i--\) tbKeepBlank\(i\);/);
  });
  test('the details known, the question, the timeline to Signed, From a request', () => {
    assert.match(fnOf(IK, 'function intakeReadiness('), /IK_READY_KEYS\.filter\(has\)/);
    assert.match(IK, /row\(i18t\('ikn_rd_known'\)/); assert.match(IK, /data-ikn-ask=/); assert.match(IK, /data-ikn-answer=/);
    assert.match(IK, /add\(i18t\('ikn_tl_signed'\)/);
    /* re-pointed 2 Dec 2026: the tracking link opens the request in HaTi, where the timeline above says Signed */
    assert.match(R('server/server.js'), /res\.redirect\(302, '\/#request=' \+ encodeURIComponent\(r\.id\)\);/);
    assert.match(R('js/wizard.js'), /intakeDraftable\(\); if\(!L\.length\) return '';/);
    assert.match(R('js/views/settings.js'), /id="st-ikt-\$\{k\}"/);
  });
});
