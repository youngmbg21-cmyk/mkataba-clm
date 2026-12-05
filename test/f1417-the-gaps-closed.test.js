/* f1417 — THE GAPS CLOSED (owner, 3 Dec 2026: "What else did I ask you to build that you cut corners on" → "Fix the
   rest and merge to main"). AT THE PARENT every check below fails.
     1 copying an existing link to pass on asks Jambo's read first, like every other sending door
     2 Jambo's quiet re-read after a save runs whether or not the read-before-send switch is on: the server answers the
       read's own state when asked for it (?any=1); the gate itself still says nothing while switched off
   WHO MUST NOT: a contract changed since its read is copied out unread; with the switch off, no door is shut. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHati, seedWorkspace, FIXTURES } = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('1 copying a link asks the read first', () => {
  const C = R('js/core.js'), at = C.indexOf("host.querySelectorAll('[data-sh-copy]')");
  assert.ok(at > 0);
  const reg = C.slice(at, C.indexOf("navigator.clipboard.writeText(link)", at));
  assert.match(reg, /if\(typeof readGateOn==='function' && readGateOn\(c\) && !\(await readGateAsk\(c\)\)\) return;/);
});

describe('2 the re-read after a save, the switch off', () => {
  let h, W;
  before(async () => {
    h = await startHati({ HATI_READ_GATE: 'off' }); W = await seedWorkspace(h, { approvalRules: [] });
    const k = JSON.parse(JSON.stringify(FIXTURES[0]));
    Object.assign(k, { id: 'MK-RG9', status: 'Draft', redlineText: '<p>1. Supply. The Supplier supplies cartons every month.</p>', format: 'rich', hash: null, signatures: [], signedAt: null, execution: null });
    const r = await W.admin.raw('/api/contracts/MK-RG9', { method: 'PUT', body: { contract: k, baseVersion: 0 } });
    assert.equal(r.status, 200, r.text.slice(0, 200));
  });
  after(async () => { await h.stop(); });
  test('the gate says nothing while off', async () => {
    assert.equal((await W.admin.json('/api/contracts/MK-RG9/read-state')).state, 'ok');
  });
  test('the read\'s own state is still known, so Jambo can keep up', async () => {
    assert.equal((await W.admin.json('/api/contracts/MK-RG9/read-state?any=1')).state, 'none');
  });
  test('the browser asks it that way after a save', () => {
    const G = R('js/readgate.js'), at = G.indexOf('async function readAutoRun');
    assert.match(G.slice(at, at + 1400), /readGateState\(c, \{ fresh: true, any: true \}\)/);
    assert.match(G, /'\/read-state' \+ \(any \? '\?any=1' : ''\)/);
  });
});

describe('f1417 3 the other company and our own details fill without Who pays whom', () => {
  const T = require('../js/templateform.js');
  const form = extra => Object.assign({ fields: [
    { fieldKey: 'op', label: 'Warehouse Operator Legal Name' }, { fieldKey: 'dep', label: 'Depositor Legal Name' },
    { fieldKey: 'depaddr', label: 'Depositor Address' }, { fieldKey: 'depreg', label: 'Depositor Registration Number' },
    { fieldKey: 'opaddr', label: 'Warehouse Operator Address' }, { fieldKey: 'opsig', label: 'Warehouse Operator Signatory' }] }, extra || {});
  const opts = { ours: 'Young AB', ourAddress: 'Sveavägen 1, Stockholm', ourReg: '556000-0001', from: 'form' };
  test('a purchasing template says we pay: the operator is them, the depositor is us, our address and number fill', () => {
    const c = { counterparty: 'Nordic Storage AB', metadata: {}, fields: {}, templateForm: form() };
    assert.deepEqual([...T.tplFormFromRecord(c, Object.assign({ category: 'procurement' }, opts))].sort(), ['dep', 'depaddr', 'depreg', 'op']);
    const v = c.templateForm.values;
    assert.equal(v.op, 'Nordic Storage AB'); assert.equal(v.dep, 'Young AB'); assert.equal(v.depaddr, 'Sveavägen 1, Stockholm'); assert.equal(v.depreg, '556000-0001');
    assert.equal(v.opaddr, undefined, 'their address is never ours'); assert.equal(v.opsig, undefined);
  });
  test('the kind may ride on the form itself; a sales template turns it round; another kind fills no role', () => {
    const a = { counterparty: 'Nordic Storage AB', metadata: {}, fields: {}, templateForm: form({ category: 'procurement' }) };
    assert.ok(T.tplFormFromRecord(a, opts).includes('op'));
    const b = { counterparty: 'Acme Foods', metadata: {}, fields: {}, templateForm: form() };
    T.tplFormFromRecord(b, Object.assign({ category: 'sales' }, opts));
    assert.equal(b.templateForm.values.dep, 'Acme Foods'); assert.equal(b.templateForm.values.op, 'Young AB');
    const n = { counterparty: 'X', metadata: {}, fields: {}, templateForm: form() };
    assert.deepEqual(T.tplFormFromRecord(n, Object.assign({ category: 'other' }, opts)), []);
  });
  test('the record\'s own answer wins over the template\'s kind', () => {
    /* RE-POINTED 3 Dec 2026 (MK-527 fix 1): 'customer' = they buy from us, against a procurement template */
    const c = { counterparty: 'Acme Foods', metadata: { category: 'customer' }, fields: {}, templateForm: form() };
    T.tplFormFromRecord(c, Object.assign({ category: 'procurement' }, opts));
    assert.equal(c.templateForm.values.dep, 'Acme Foods');
  });
  test('our address and number are never written back as record facts', () => {
    const c = { counterparty: '', metadata: { category: 'customer' }, fields: {}, templateForm: form({ values: { depaddr: 'Somewhere 2', depreg: '1' } }) };
    assert.deepEqual(T.tplRecordFromForm(c), []);
  });
  test('the template\'s kind travels on its form, and both hosts pass it', () => {
    const S = R('server/server.js');
    assert.match(S, /\.\.\.\(TPL_CATEGORIES\.includes\(String\(t\.category \|\| ''\)\) \? \{ category: String\(t\.category\) \} : \{\}\),/);
    assert.match(S, /'blocks', 'fields', 'values', 'category'\]/);
    assert.match(R('js/paperdesk.js'), /tplLibPublished\(\)\.find\(x => x && String\(x\.id\) === String\(c\.templateForm\.templateId/);
  });
});

describe('f1417 4 "which party is us" records who pays whom the right way round', () => {
  const PT = R('js/payterms.js');
  const K = new Function('window', 'state', PT.slice(PT.indexOf('const PAPER_ROLE_SUPPLIER'), PT.indexOf('Object.assign(window, {\n  PAY_STD_FALLBACK')) + '; return { sideOfTheirRole };')({}, {});
  /* RE-POINTED 3 Dec 2026 (MK-527 fix 1, ONE stored meaning: the category is the OTHER company's kind) */
  test('they are the Supplier: we pay them (supplier); they are the Buyer: they pay us (customer)', () => {
    assert.equal(K.sideOfTheirRole('Supplier'), 'supplier'); assert.equal(K.sideOfTheirRole('Buyer'), 'customer');
  });
});

describe('f1417 5 our signer is never whoever is looking (#15)', () => {
  const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
  test('the route editor starts our row as the contract\'s owner, a member who may act, else empty', () => {
    const A = strip(R('js/approvals.js'));
    const i = A.indexOf('if(wasEmpty){'), seg = A.slice(i, A.indexOf('signerRouteWindow(c, plan, back);', i));
    assert.doesNotMatch(seg, /currentUser\(\)/, 'the viewer is never the default');
    assert.match(seg, /c\.owner&&c\.owner\.id!=null/); assert.match(seg, /own\.role!=='viewer'/);
  });
  test('the Fill-in signer row picks the route\'s member, else the owner — never the viewer, never the first member', () => {
    const P = strip(R('js/paperdesk.js'));
    assert.match(P, /const pick = \(ours && ours\.memberId\) \|\| \(c\.owner && c\.owner\.id != null \? c\.owner\.id : ''\) \|\| '';/);
    assert.match(P, /const u0 = \(pick !== '' && members\.find\(u => String\(u\.id\) === String\(pick\)\)\) \|\| null;/);
    assert.doesNotMatch(P, /\(me && me\.id\) \|\| ''/);
  });
});

describe('f1417 6 one person, one row under "Who else is on this agreement" (#17)', () => {
  const { buildWorld } = require('./world.js');
  test('their main contact who is also their signer is listed once, with both parts', () => {
    const w = buildWorld({ participants: true });
    w.win.currentUser = () => ({ id: 'u-me', name: 'Ingrid' }); w.win.getUsers = () => [];
    const c = { id: 'MK-437', counterparty: 'Acme', counterpartyName: 'Ann Berg', counterpartyEmail: 'ann@acme.test',
      signerPlan: [{ party: 'counterparty', name: 'Ann Berg', email: 'Ann@Acme.test' }], participants: [] };
    const items = w.win.participantsDirItems(c, { book: true });
    const ann = items.filter(it => String(it.email).toLowerCase() === 'ann@acme.test');
    assert.equal(ann.length, 1, 'listed once');
    assert.ok(ann[0].words.split(' · ').length >= 2, 'with both parts in its words: ' + ann[0].words);
  });
});

describe('f1417 7 a page name chosen in a search goes there; a pop-up keeps Jambo\'s chat (#18, #21)', () => {
  const CA = R('js/copilotacts.js');
  const fnOf = (src, head) => { const i = src.indexOf(head); return src.slice(i, src.indexOf('\n}\n', i) + 2); };
  test('a chosen page row moves through the one mover, never into the conversation', () => {
    const run = fnOf(CA, 'function caPlaceRun(').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(run, /intelAsk\(/);
  });
  test('a door that only opened a pop-up where you stand leaves the conversation open; a page or a move closes it', () => {
    const src = fnOf(CA, 'function caGoWhere(') + fnOf(CA, 'function caGoOnlyPopped(');
    const make = (st, doc) => new Function('state', 'document', src + '\nreturn { caGoWhere, caGoOnlyPopped };')(st, doc);
    let pop = null; const st = { view: 'dashboard' };
    const doc = { getElementById: () => ({ querySelector: () => pop }) };
    const K = make(st, doc);
    const was = K.caGoWhere();
    pop = {}; assert.equal(K.caGoOnlyPopped(was), true, 'the upload card over the Board');
    st.view = 'register'; assert.equal(K.caGoOnlyPopped(was), false, 'a move to another page');
    st.view = 'dashboard'; pop = null; assert.equal(K.caGoOnlyPopped(was), false, 'nothing opened');
    assert.match(fnOf(CA, 'function caGo('), /if \(caGoOnlyPopped\(was\)\) return true;\s*caGoRepaint\(\);/);
  });
});

describe('f1417 8 both Share doors give the same answer, and the grey one says why', () => {
  const RG = R('js/readgate.js');
  test('a door holds when the company rule is on OR this contract\'s first read is owed', () => {
    assert.match(RG, /const readGateOn = c => !!\(typeof state !== 'undefined' && state && state\.readGate\) \|\| \(c \? readGateOwed\(c\) : false\);/);
    for (const f of ['js/core.js', 'js/views/contract.js', 'js/views/portal.js', 'js/views/handover.js', 'js/review.js', 'js/views/intake.js'])
      assert.doesNotMatch(R(f), /readGateOn\(\)/, f + ' asks about its own contract');
  });
  test('the grey Share button is pressable and its press opens the read ask, on both pages', () => {
    const IG = R('js/views/intelligence.js'), CT = R('js/views/contract.js');
    assert.doesNotMatch(IG, /id="ws-share" class="ui-btn ui-btn-sm" disabled aria-disabled="true"/);
    assert.doesNotMatch(CT, /id="ws-share" class="ui-btn" disabled aria-disabled="true"/);
    /* RE-POINTED 3 Dec 2026: a pass (a reason given where Jambo cannot read) goes on to Share, never a second press */
    assert.match(IG, /if\(ev\.currentTarget\.hasAttribute\('data-rg-held'\)\)\{ if\(window\.readGateAsk\) readGateAsk\(k\)\.then\(ok=>\{ if\(ok\) go\(\); \}\); return; \}/);
    assert.match(CT, /if\(ev\.currentTarget\.hasAttribute\('data-rg-held'\)&&window\.readGateAsk\)\{ readGateAsk\(c\)\.then\(ok=>\{ if\(ok\) openShareModal\(c\); \}\); return; \}/);
  });
});

describe('f1417 9 no stray ** in Jambo\'s answers', () => {
  const { mdParse } = require('../js/aimd.js');
  test('bold holding a starred word, bold over a line break, and an unpaired ** all read clean', () => {
    assert.equal(mdParse('**Net 60 *is* long** here'), '<p class="ai-p"><strong>Net 60 <em>is</em> long</strong> here</p>');
    assert.doesNotMatch(mdParse('A **cut short'), /\*\*/);
    assert.match(mdParse('**Price rise\nwithin 30 days**'), /<strong>Price rise<br\/>within 30 days<\/strong>/);
    assert.match(mdParse('`x**y`'), /<code>x\*\*y<\/code>/, 'code keeps its stars');
  });
});
