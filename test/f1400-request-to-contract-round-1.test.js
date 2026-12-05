/* f1400 — REQUEST TO CONTRACT, ROUND 1 (user testing, 2 Dec 2026). AT THE PARENT every check below fails.
     #1 a draft made from Start the draft is linked to its request: the hold is kept while ANY New agreement sheet
        stands (never tied to the first #na-root drawn), and a drafted request opens its draft, never a second one
     #2 Send to requester: an editor sends the draft back to the person who asked, with a note; they answer Looks right
        or Change this; whoever sent it is told; tracked on Needs you and the bell until answered; the tracking page
        says it waits on them (and never shows the draft)
     #3 Start the draft reads the request's own words as a sentence to Jambo is: payment days, term, value, delivery
        term (DAP Stockholm) and what is supplied
     #6 nothing fits, nothing is picked: three ways to new paper, the request's words carried in
   WHO MUST NOT: a Viewer sends nothing; the asker cannot send their own; nobody but the asker answers; the asker is
   never sent a draft in a stream they cannot open; an answer is refused when nothing waits; the tracking page shows no
   wording. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { startHati, seedWorkspace, FIXTURES, FOLDER_A, FOLDER_B } = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const IK = R('js/views/intake.js'), DR = R('js/draft.js');

describe('f1400 #2 the draft goes back to the person who asked', () => {
  let h, W, reqA, reqB;
  const plant = async (id, folder) => {
    const k = JSON.parse(JSON.stringify(FIXTURES[0]));
    Object.assign(k, { id, name: 'Packaging Supply — Nairobi Box', status: 'Draft', folder, hash: null, signatures: [], signedAt: null });
    const r = await W.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: k, baseVersion: 0 } });
    assert.equal(r.status, 200, r.text.slice(0, 200));
  };
  before(async () => {
    h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
    await plant('MK-R1A', FOLDER_A); await plant('MK-R1B', FOLDER_B);
    reqA = (await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'Packaging supply agreement', need: 'Nairobi Box Packaging Ltd, SEK 1.2m a year, 45-day payment, DAP Stockholm, 2 years', counterparty: 'Nairobi Box Packaging Ltd', folder: FOLDER_A } })).request;
    reqB = (await W.restricted.json('/api/intake', { method: 'POST', body: { title: 'Pallet pooling agreement', need: 'Pallets', folder: FOLDER_A } })).request;
    for (const [rq, cid] of [[reqA, 'MK-R1A'], [reqB, 'MK-R1B']]) {
      const r = await W.admin.raw('/api/intake/' + rq.id, { method: 'PATCH', body: { status: 'drafted', contractId: cid } });
      assert.equal(r.status, 200, r.text.slice(0, 200));
    }
  });
  after(async () => { await h.stop(); });

  test('the asker cannot send their own request back to themselves', async () => {
    assert.equal((await W.restricted.raw('/api/intake/' + reqA.id + '/check', { method: 'POST', body: { note: 'x' } })).status, 400);
  });
  test('a draft in a stream the asker cannot open is not sent; the way forward is said', async () => {
    const r = await W.admin.raw('/api/intake/' + reqB.id + '/check', { method: 'POST', body: {} });
    assert.equal(r.status, 409); assert.equal(r.json.askerWalled, true); assert.match(r.json.error, /cannot open the stream/);
  });
  test('nothing to answer before it is sent', async () => {
    assert.equal((await W.restricted.raw('/api/intake/' + reqA.id + '/check/answer', { method: 'POST', body: { ok: true } })).status, 409);
  });
  test('an editor sends it with a note; the asker sees it waiting on them', async () => {
    const r = await W.admin.raw('/api/intake/' + reqA.id + '/check', { method: 'POST', body: { note: 'Please check the volumes.' } });
    assert.equal(r.status, 200, r.text.slice(0, 200));
    assert.equal(r.json.request.check.state, 'sent'); assert.equal(r.json.request.check.note, 'Please check the volumes.');
    assert.ok(r.json.request.check.by && r.json.request.check.by.name);
    const mine = ((await W.restricted.json('/api/intake')).requests || []).find(x => x.id === reqA.id);
    assert.equal(mine.check.state, 'sent');
  });
  /* RE-POINTED 2 Dec 2026 (user testing; owner's pick "Sign in first"): the tracking link is no page of its own any
     more — it opens the request in HaTi, behind sign-in, so it shows nothing to whoever it is forwarded to */
  test('the tracking link shows nothing without a seat: it opens the request in HaTi', async () => {
    const tok = ((await W.restricted.json('/api/intake')).requests || []).find(x => x.id === reqA.id).trackToken;
    const p = await fetch(h.base + '/track/' + tok, { redirect: 'manual' });
    assert.equal(p.status, 302); assert.equal(p.headers.get('location'), '/#request=' + encodeURIComponent(reqA.id));
    const body = await p.text();
    assert.doesNotMatch(body, /Packaging supply|Nairobi Box|check the volumes/);
  });
  test('nobody but the asker answers; Change this needs words', async () => {
    assert.equal((await W.unrestricted.raw('/api/intake/' + reqA.id + '/check/answer', { method: 'POST', body: { ok: true } })).status, 404);
    assert.equal((await W.admin.raw('/api/intake/' + reqA.id + '/check/answer', { method: 'POST', body: { ok: true } })).status, 404);
    assert.equal((await W.restricted.raw('/api/intake/' + reqA.id + '/check/answer', { method: 'POST', body: { ok: false } })).status, 400);
  });
  test('the asker asks for a change; it waits on the sender, who sends again; then Looks right', async () => {
    const c = await W.restricted.raw('/api/intake/' + reqA.id + '/check/answer', { method: 'POST', body: { ok: false, note: 'The volume is 40,000 a month.' } });
    assert.equal(c.status, 200); assert.equal(c.json.request.check.state, 'change'); assert.equal(c.json.request.check.answer, 'The volume is 40,000 a month.');
    assert.equal((await W.restricted.raw('/api/intake/' + reqA.id + '/check/answer', { method: 'POST', body: { ok: true } })).status, 409, 'answered once');
    assert.equal((await W.admin.raw('/api/intake/' + reqA.id + '/check', { method: 'POST', body: { note: 'Fixed.' } })).status, 200);
    const ok = await W.restricted.raw('/api/intake/' + reqA.id + '/check/answer', { method: 'POST', body: { ok: true } });
    assert.equal(ok.status, 200); assert.equal(ok.json.request.check.state, 'ok');
  });
  test('Hand back stays a decline; the request is still drafted (its own status untouched by the check)', async () => {
    const r = ((await W.admin.json('/api/intake')).requests || []).find(x => x.id === reqA.id);
    assert.equal(r.status, 'drafted');
  });
});

describe('f1400 #2 the page: who sees which button; Needs you and the bell', () => {
  const ctx = me => {
    const W = { window: null, currentUser: () => me, _intake: { list: [] } }; W.window = W; vm.createContext(W);
    const a = IK.indexOf('const intakeCheckAsk'), b = IK.indexOf('function intakeCheckSend(');
    vm.runInContext(`const iknByMe = r => !!(r && r.by && currentUser() && String(r.by.id) === String(currentUser().id));
      const _ikMe = () => currentUser(); var _intake = window._intake;\n` + IK.slice(a, b) + '\nwindow.F={intakeCheckAsk,intakeCheckMaySend,intakeCheckRows};', W);
    return W;
  };
  const asker = { id: 'u-w' }, legal = { id: 'u-l' };
  const req = check => ({ id: 'IR-1', title: 'Packaging supply', by: { id: 'u-w', name: 'Wanjiru Kamau' }, status: 'drafted', contractId: 'MK-519', check });
  test('the asker answers what waits on them; an editor sends; neither does the other\'s act', () => {
    const A = ctx(asker).F, L = ctx(legal).F;
    assert.equal(A.intakeCheckAsk(req({ state: 'sent' })), true);
    assert.equal(L.intakeCheckAsk(req({ state: 'sent' })), false, 'not the asker');
    assert.equal(L.intakeCheckMaySend(req(null), true), true);
    assert.equal(L.intakeCheckMaySend(req(null), false), false, 'a Viewer (may false) sends nothing');
    assert.equal(A.intakeCheckMaySend(req(null), true), false, 'never one\'s own request');
    assert.equal(L.intakeCheckMaySend(req({ state: 'sent' }), true), false, 'not while it waits on them');
    assert.equal(L.intakeCheckMaySend(req({ state: 'change' }), true), true, 'again after a change');
    assert.equal(L.intakeCheckMaySend({ ...req(null), contractId: null, status: 'open' }, true), false, 'nothing drafted yet');
  });
  test('tracked until answered: the asker\'s row while it waits; the sender\'s while a change waits', () => {
    const W1 = ctx(asker); W1._intake.list.push(req({ state: 'sent', by: { id: 'u-l' } }));
    assert.deepEqual(W1.F.intakeCheckRows().map(r => r._check), ['ask']);
    const W2 = ctx(legal); W2._intake.list.push(req({ state: 'change', by: { id: 'u-l' } }));
    assert.deepEqual(W2.F.intakeCheckRows().map(r => r._check), ['change']);
    const W3 = ctx(legal); W3._intake.list.push(req({ state: 'ok', by: { id: 'u-l' } }));
    assert.deepEqual(W3.F.intakeCheckRows(), [], 'answered: nothing waits');
  });
  test('the rows join the one desk and the bell', () => {
    /* RE-POINTED 2 Dec 2026 (f1402: a row past its target is late on its owner's desk) */
    assert.match(R('js/views/counter.js'), /checks\.forEach\(r => out\.push\(\{ k: 'req', kind: 'request', urgent: r\._check === 'ask' && ikLate\(r\), r \}\)\);/);
    assert.match(R('js/app.js'), /if\(typeof window\.intakeCheckRows==='function'\) intakeCheckRows\(\)\.forEach/);
  });
});

describe('f1400 #1 #3 #6 Start the draft', () => {
  const a = IK.indexOf('async function intakeDraft(id, over){') /* RE-POINTED 2 Dec 2026 (f1405): a template built for it can be named */, body = IK.slice(a, IK.indexOf('\n}\n', a));
  test('a drafted request opens its draft, never a second one', () => {
    assert.match(body, /if\(r\.contractId\)\{ if\(typeof openWorkspace==='function'\) openWorkspace\(r\.contractId\); return; \}/);
  });
  test('the hold is kept while any New agreement sheet stands, not the first one drawn', () => {
    const o = IK.slice(IK.indexOf('function intakeOpenHeld('), IK.indexOf('function intakeOpenHeld(') + 1400);
    assert.match(o, /if\(document\.getElementById\('na-root'\)\) return;/);
    assert.doesNotMatch(o, /===root\) return/);
    assert.match(o, /closest\('#na-root #na-create, #na-root #na-skip'\)/);
    assert.match(o, /ob\.observe\(document\.body,/);
  });
  test('nothing fits, nothing is picked: three ways, the words carried in', () => {
    /* RE-POINTED 3 Dec 2026 (A contract from nothing, owner's A2 + B): nothing fits → the facts card, the request linked;
       the three ways stay where the facts card is not on the stage */
    assert.match(body, /if\(!fit\|\|!fit\.strong\)\{\s*if\(typeof window\.scratchSheetOpen==='function'\) return window\.scratchSheetOpen\(\{ asked, why:'nofit', fromRequest:r\.id, req:r, prefill \}\);\s*return intakeNoFitAsk\(r, asked, \{ facts, prefill \}\);/);
    /* f1415: "Start from one of our papers" is the sheet's own Our paper tab, the request linked (user testing, 2 Dec 2026) */
    assert.match(IK, /const IK_NOFIT_WAYS=\[ \{ k:'scratch', start:'scratch' \}, \{ k:'template', ours:true \}, \{ k:'upload', start:'template', tab:'upload' \} \];/);
    assert.match(IK, /openNewAgreement\(Object\.assign\(base, \{ newPaper:true, start:w\.start, tab:w\.tab\|\|null, said:asked \}\)\)/);
    assert.match(IK, /const base=\{ asked, fromRequest:r\.id, backLabel:i18t\('nav_intake'\)/);
  });
  test('the request\'s words are read as a sentence to Jambo is, its own answers winning', () => {
    assert.match(body, /const facts=\(typeof draftWordsRead==='function'\)\?draftWordsRead\(asked\):\[\];/);
    /* RE-POINTED 3 Dec 2026: the facts checked in the From nothing pop-up (over.prefill) stand between the free reading and the request's own answers */
    assert.match(body, /Object\.assign\(\{\}, \(typeof draftWordsPrefill==='function'\)\?draftWordsPrefill\(facts\):\{\}, \(over&&over\.prefill\)\|\|\{\},\n    \(typeof window\.intakePrefillOf==='function'\)\?window\.intakePrefillOf\(r\):\{\}\)/);
  });
  test('Wanjiru\'s own words: 45 days, 2 years, SEK 1.2m, DAP Stockholm, corrugated cartons', () => {
    const W = { i18t: (k, o) => k + (o ? JSON.stringify(o) : ''), i18tn: (k, n) => k + ':' + n, jxCurrency: () => 'SEK' }; W.window = W; vm.createContext(W);
    vm.runInContext(DR, W);
    const P = W.draftWordsPrefill(W.draftWordsRead('Packaging supply agreement. Nairobi Box Packaging Ltd for the supply of corrugated cartons, SEK 1.2m a year, 45-day payment, DAP Stockholm, 2 years, sign by 15 Jan.'));
    assert.equal(P.payDays, '45'); assert.equal(P.value, '1200000'); assert.equal(P.deliveryTerm, 'DAP Stockholm'); assert.equal(P.incoterm, 'DAP');
    assert.equal(P.packType, 'corrugated cartons');
    assert.equal(W.draftWordsRead('FCA Mombasa, net 30').find(f => f.k === 'delivery').say, 'FCA Mombasa');
    assert.equal(W.draftWordsRead('a two-year lease of the warehouse').find(f => f.k === 'delivery'), undefined);
  });
});

describe('f1400 #4 #5 every blank Jambo writes has its field; Not a blank leaves words', () => {
  const TB = R('js/views/templatebuilder.js');
  const load = tb => {
    const W = { window: null, toasts: [], toast: (m) => W.toasts.push(m), i18t: k => k, i18tn: (k, n) => k + ':' + n }; W.window = W; vm.createContext(W);
    const a = TB.indexOf('const TB_MARK_RE'), b = TB.indexOf('function tbKeepBlank(');
    const d = TB.indexOf('function tbDropBlank(i) {'), e = TB.indexOf('\n}\n', d) + 3;
    vm.runInContext('var _tb = window._tb; function tbTouch(){ window.touched=(window.touched||0)+1; } function tbPaint(){}\n' + TB.slice(a, b) + TB.slice(d, e)
      + '\nwindow.F={tbMarkersAdopt,tbMarkersUnfielded,tbMarkerToWords,tbDropBlank,tbFixAllBlanks,tbMarkerField};', Object.assign(W, { _tb: tb }));
    return W;
  };
  const tb = () => ({ fields: [{ fieldKey: 'customer' }], proposed: [{ k: 1, key: 'pool_operator', label: 'Pool Operator', type: 'short_text', opts: [], find: '{{pool_operator}}' }],
    blocks: [{ content: 'Between {{customer}} and {{pool_operator}}, from {{start_date}}, at {{price_per_pallet}} each.' }, { content: 'Again {{start_date}}.' }] });
  test('the markers no field answers are found once each, in paper order', () => {
    assert.deepEqual([...load(tb()).F.tbMarkersUnfielded()], ['pool_operator', 'start_date', 'price_per_pallet']);
  });
  test('each becomes a field, its kind read off its name or his proposal; the proposal is put away', () => {
    const t = tb(), W = load(t);
    assert.equal(W.F.tbMarkersAdopt(), 3);
    const by = Object.fromEntries(t.fields.map(f => [f.fieldKey, f]));
    assert.equal(by.pool_operator.label, 'Pool Operator'); assert.equal(by.start_date.fieldType, 'date'); assert.equal(by.price_per_pallet.fieldType, 'number');
    assert.equal(by.start_date.label, 'Start date');
    assert.equal(t.proposed.length, 0); assert.deepEqual([...W.F.tbMarkersUnfielded()], []);
  });
  test('Not a blank: the marker becomes plain words everywhere, no field is made', () => {
    const t = tb(), W = load(t);
    W.F.tbDropBlank(0);
    assert.match(t.blocks[0].content, /Between \{\{customer\}\} and Pool Operator,/);
    assert.equal(t.fields.length, 1);
    assert.equal(W.F.tbMarkerToWords('start_date'), 2);
    assert.doesNotMatch(t.blocks.map(b => b.content).join(' '), /start_date/);
  });
  test('Apply, an added section and Publish each give the markers their fields; the Blanks tab carries Fix all and Not a blank', () => {
    const acc = TB.slice(TB.indexOf('async function tbAccept('), TB.indexOf('async function tbAccept(') + 2000);
    assert.match(acc, /tbMarkersAdopt\(\);\n  tbPaintPaper\(\); tbPatchDirty\(\);/);
    assert.match(TB, /_tb\.blocks\.push\(b\);\n  if \(b\.content\) tbMarkersAdopt\(\);/);
    /* RE-POINTED 3 Dec 2026 (MK-527 fix 3): a blocking check is asked again first, then the markers get their fields */
    assert.match(TB, /async function tbPublishGo\(\) \{\n(?:[^\n]*\n){1,4}  tbMarkersAdopt\(\);\n  if \(!await tbSave\(true\)\) return;/);
    assert.match(TB, /data-tb-fix-all>/); assert.match(TB, /data-tb-bl-not="\$\{esc\(x\.key\)\}"/);
  });
});

describe('f1400 #7 the Builder saves to the server by itself, and says once when it cannot', () => {
  const TB = R('js/views/templatebuilder.js');
  const load = (api) => {
    const W = { window: null, toasts: [], timers: [], toast: (m, k) => W.toasts.push([m, k]), i18t: k => k, API_MODE: () => true, api,
      setTimeout: (fn, ms) => { W.timers.push([fn, ms]); return W.timers.length; }, clearTimeout: () => {} };
    W.window = W; vm.createContext(W);
    const a = TB.indexOf('async function tbSave(quiet'), b = TB.indexOf('\n}\n', TB.indexOf('async function tbAutoSave()')) + 3;
    vm.runInContext(`var _tb = { tid: 't1', vid: 'v1', dirty: true, blocks: [{ blockType: 'clause', content: 'x' }], fields: [] };
      const tbBlockOut = (b, i) => ({ orderIndex: i, blockType: b.blockType, content: b.content });
      const tbDraftBase = (b, f) => JSON.stringify([b, f]); function tbDraftSettled(){ _tb.dirty = false; window.settled = (window.settled || 0) + 1; }
      function tbPatchDirty(){}\n` + TB.slice(a, b).replace('const TB_AUTOSAVE_MS', 'var TB_AUTOSAVE_MS') + '\nwindow.F = { tbAutoSave, tbAutoSoon }; window.tb = () => _tb;', W);
    return W;
  };
  test('a change is saved quietly through the one save; nothing said when it lands', async () => {
    const calls = []; const W = load(async (path, m, body, o) => { calls.push([path, m, o]); return { ok: true }; });
    assert.equal(await W.F.tbAutoSave(), true);
    assert.deepEqual(calls.map(c => [c[0], c[1], !!(c[2] && c[2].quiet)]), [['templates/t1/versions/v1', 'PUT', true]]);
    assert.equal(W.settled, 1); assert.equal(W.toasts.length, 0);
    assert.equal(await W.F.tbAutoSave(), false, 'nothing dirty, nothing sent');
  });
  test('the server out of reach: said once, tried again, the draft still kept', async () => {
    const W = load(async () => { throw new Error('HaTi could not be reached'); });
    assert.equal(await W.F.tbAutoSave(), false);
    assert.equal(await W.F.tbAutoSave(), false);
    assert.equal(W.toasts.length, 1); assert.equal(W.toasts[0][1], 'warn');
    assert.ok(W.timers.some(t => t[1] === 15000), 'tried again');
    assert.equal(W.tb().dirty, true);
  });
  test('every change asks for the save, and it goes through the one save', () => {
    assert.match(TB, /_tb\.restoredAt = null;[^\n]*\n  tbAutoSoon\(\);/);
    assert.match(TB, /try \{ return await tbSave\(true, \{ auto: true \}\); \}/);
  });
});
