'use strict';
/* f1418 — THE FRESH-EYES CHECK OF 3 DEC 2026: a template's fields and the record, the read gate, the wording checks,
   the clause-number gaps, the phone's Details and share sheet, and the Builder's marker keys. Each test fails on the
   code before the fix. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const T = require('../js/templateform.js');

describe('f1418 1 a template field states only the fact its words say', () => {
  const F = (label, fieldType = 'number') => T.tplFieldFact({ label, fieldType });
  test('payment days before the term; never a sum, a rate, a fee, a price or an instalment', () => {
    assert.equal(F('Payment Term (days)'), 'payDays');
    for (const l of ['Initial Payment Amount', 'Pay Rate', 'Number of instalments for payment', 'Payment fee', 'Price per pallet']) assert.equal(F(l), null, l);
    assert.equal(F('Contract term (months)'), null, 'months are not years');
    assert.equal(F('Term (days)'), null, 'days are not years');
    assert.equal(F('Initial Term (years)'), 'termYears'); assert.equal(F('Term'), 'termYears');
    assert.equal(F('Payment Terms (days)'), 'payDays'); assert.equal(F('Notice period (days)'), 'noticeDays');
  });
  test('the record fills, and is filled, only where the words say it', () => {
    const c = { fields: { termYears: '2', payDays: '30' }, templateForm: { fields: [
      { fieldKey: 'pt', label: 'Payment Term (days)', fieldType: 'number' }, { fieldKey: 'amt', label: 'Initial Payment Amount', fieldType: 'number' },
      { fieldKey: 'rate', label: 'Pay Rate', fieldType: 'number' }, { fieldKey: 'inst', label: 'Number of instalments for payment', fieldType: 'number' },
      { fieldKey: 'mo', label: 'Contract term (months)', fieldType: 'number' }], values: {} } };
    assert.deepEqual([...T.tplFormFromRecord(c)], ['pt']);
    assert.equal(c.templateForm.values.pt, '30');
    const d = { fields: {}, templateForm: { fields: [{ fieldKey: 'amt', label: 'Initial Payment Amount', fieldType: 'number' }], values: { amt: '50000' } } };
    assert.deepEqual([...T.tplRecordFromForm(d)], []); assert.equal(d.fields.payDays, undefined);
  });
});

/* the read gate in a little world: the server's read state, Jambo's one read, the sheet */
const gateWorld = (o = {}) => {
  const W = { said: [], reads: [], sheets: [], els: {}, posted: [] };
  W.window = W; W.state = { readGate: o.ruleOff ? false : true }; W.API_MODE = () => true;
  if (o.owed) W.contractReadOwed = () => true;
  W.i18t = k => k; W.toast = (m, k) => W.said.push([m, k]);
  let st = o.states ? o.states.slice() : [];
  W.api = async (url, method) => {
    if (/read-state(\?any=1)?$/.test(url)) return st.length > 1 ? st.shift() : st[0];
    if (/read-skip$/.test(url)) { W.posted.push(url); if (o.skipFails) throw new Error('refused'); return { ok: true }; }
    return {};
  };
  W.readOnce = async (c, opts) => { W.reads.push(opts || {}); };
  W.bdText = () => o.text != null ? o.text : 'x'.repeat(400);
  W.getContract = () => null;
  W.lgpOpen = sheet => { W.sheets.push(sheet); };
  W.closeModal = () => {};
  W.document = { getElementById: id => (W.els[id] = W.els[id] || { id, disabled: false, value: o.why || '', on: {}, addEventListener(k, fn){ this.on[k] = fn; } }) };
  vm.createContext(W); vm.runInContext(R('js/readgate.js'), W);
  return W;
};

describe('f1418 2 3 the read gate never ends on a read that cannot happen', () => {
  test('a contract read before the gate (no stamp) is read again whole', async () => {
    const W = gateWorld({ states: [{ state: 'none', gate: true }, { state: 'read', gate: true }] });
    assert.equal(await W.readGateRead({ id: 'MK-1' }), true);
    assert.equal(W.reads.length, 1); assert.equal(W.reads[0].again, true);
  });
  test('a paper too short to read says so and offers Allow sending, with a reason, in Read now\'s place', async () => {
    const W = gateWorld({ states: [{ state: 'none', gate: true, canSkip: false }], text: 'Short.' });
    assert.equal(await W.readGateAsk({ id: 'MK-2' }), false);
    const s = W.sheets[0];
    assert.equal(s.title, 'rg_short'); assert.equal(s.sub, 'rg_short_s');
    assert.match(s.primary.attr, /id="rg-skip"/); assert.equal(s.alt, undefined); assert.match(s.html, /id="rg-why"/);
    assert.equal(await W.readGateRead({ id: 'MK-2' }), false); assert.equal(W.reads.length, 0, 'no read that cannot start');
  });
  test('a refused skip gives the button back and says why (the button held before the wait)', async () => {
    const W = gateWorld({ states: [{ state: 'none', gate: true, canSkip: true }], why: 'Jambo is down', skipFails: true });
    W.readGateSheet({ id: 'MK-3' }, { state: 'none', gate: true, canSkip: true });
    const b = W.els['rg-skip'], ev = { currentTarget: b };
    const run = b.on.click(ev); ev.currentTarget = null;   // as the browser does once the handler has awaited
    await run;
    assert.equal(b.disabled, false); assert.deepEqual(W.said.at(-1), ['refused', 'err']);
  });
});

describe('f1418 2b the first read owed where Jambo cannot read never shuts the door for good', () => {
  /* the company's read rule off, the contract's own first read owed (readFirst), no Jambo key: the sheet held Share and
     the handover with Read now alone, a read that never comes (found by signed-copy-differs-verify, 3 Dec 2026) */
  test('Jambo cannot read: the sheet offers Send anyway, with a reason', async () => {
    const W = gateWorld({ ruleOff: true, owed: true, states: [{ state: 'none', gate: true, canSkip: true }] });
    assert.equal(await W.readGateAsk({ id: 'MK-4' }), false);
    const s = W.sheets[0];
    assert.match(s.primary.attr, /id="rg-read"/); assert.match(s.alt.attr, /id="rg-skip"/); assert.match(s.html, /id="rg-why"/);
  });
  test('a reason already given opens the door', async () => {
    const W = gateWorld({ ruleOff: true, owed: true, states: [{ state: 'skipped', gate: true }] });
    assert.equal(await W.readGateAsk({ id: 'MK-5' }), true);
    assert.equal(W.sheets.length, 0);
    assert.equal(await W.readGateRead({ id: 'MK-5' }), true); assert.equal(W.reads.length, 0, 'no read asked of Jambo');
  });
  test('Jambo can read: no way round, Read now only', async () => {
    const W = gateWorld({ ruleOff: true, owed: true, states: [{ state: 'none', gate: true, canSkip: false }] });
    assert.equal(await W.readGateAsk({ id: 'MK-6' }), false);
    assert.equal(W.sheets[0].alt, undefined); assert.equal(W.sheets[0].html, '');
  });
});

describe('f1418 4 the wording checks read a contract as it is', () => {
  const W = {}; W.window = W; vm.createContext(W);
  vm.runInContext(R('js/clausemodel.js'), W); vm.runInContext(R('js/clashcheck.js'), W);
  const sec = h => ({ head: h, text: 'Words written for ' + h + ' only.' });
  test('the usual pairs are not one topic twice', () => {
    const F = W.wordingClashes(['Price', 'Payment', 'Limitation of Liability', 'Indemnification', 'Governing Law', 'Dispute Resolution'].map(sec));
    assert.equal(F.filter(f => f.kind === 'dup').length, 0);
  });
  test('two sections of one heading are', () => {
    const d = W.wordingClashes(['Termination', 'Payment', 'Termination'].map(sec)).filter(f => f.kind === 'dup');
    assert.equal(d.length, 1); assert.equal(d[0].topic, 'Termination');
  });
  test('a contract\'s skipped clause numbers are found (the number rides beside the heading)', () => {
    const t = '1. Parties\nA and B.\n2. Term\nTwo years.\n3. Fees\nThe fees.\n5. Law\nSweden.\nARTICLE V DISPUTES\nCourts.';
    const S = W.clashSectionsOfText(t);
    assert.deepEqual([...S.map(x => x.head)], ['Parties', 'Term', 'Fees', 'Law', 'DISPUTES']);
    assert.equal(S[0].num, '1.');
    const g = W.wordingClashes(S.slice(0, 4)).find(f => f.kind === 'gap');
    assert.ok(g); assert.deepEqual([...g.missing], ['4']);
  });
});

describe('f1418 5 a list inside a clause is not the clauses', () => {
  const { precheckGaps } = require('../js/precheck.js');
  const paper = '1. Scope\n2. Fees\n3. Term\n4. Law\n5. Services\nThe supplier shall:\n1. deliver the goods;\n2. install them.\n6. Liability\n7. Notices\n8. Force majeure\n9. Assignment\n10. General';
  test('clauses 6 to 10 continue 1 to 5', () => { assert.deepEqual(precheckGaps(paper), []); });
  test('a real gap after the list is still found', () => {
    assert.deepEqual(precheckGaps(paper.replace('8. Force majeure\n', '')).map(x => [x.n, ...x.between]), [['8', '7', '9']]);
    assert.deepEqual(precheckGaps(paper.replace('6. Liability\n', '')).map(x => [x.n, ...x.between]), [['6', '5', '7']]);
  });
});

describe('f1418 6 the phone says what the computer says', () => {
  const MC = R('js/mobile-contract.js');
  const phone = (d, o = {}) => {
    const W = { window: null }; W.window = W; vm.createContext(W);
    Object.assign(W, { detailsOf: () => d, pd2FillHeldWhy: () => 'open', mEsc: s => String(s), i18t: k => k, i18tn: (k, n) => k + ':' + n,
      canEdit: () => true, mLocked: () => false, mayActOn: () => !o.viewer });
    vm.runInContext(MC.slice(MC.indexOf('const mDetOnPaper='), MC.indexOf('function mDetCountHtml(')) + MC.slice(MC.indexOf('/* the paper\'s blanks that wait'), MC.indexOf('function mDetWire(')), W);
    return W;
  };
  const d = { live: true, items: [{ kind: 'blank', key: 'a', open: true }, { kind: 'blank', key: 'b', open: true }], all: 2, left: 2 };
  test('only the paper\'s blanks owed while a change is open: the wait line, never "nothing to suggest"', () => {
    for (const viewer of [false, true]) {
      const h = phone(d, { viewer }).mDetHtml({ id: 'MK-5' });
      assert.match(h, /pd2_dx_after:2/); assert.doesNotMatch(h, /det_jambo_none|viewer_reads_only/);
    }
  });
  test('the phone\'s share sheet asks the read gate before it posts', () => {
    const fn = MC.slice(MC.indexOf('async function mShareCreate('), MC.indexOf("api('shares','POST'"));
    assert.match(fn, /window\.readGateAsk\(c\)/);
    assert.match(fn, /if\(!ok\)\{ s\.shareErr=''; mCloseSheet\(\); return; \}/);
  });
});

describe('f1418 7 a marker takes the key the server stores, and a field is never made twice', () => {
  const TB = R('js/views/templatebuilder.js');
  const load = tb => {
    const W = { window: null, toast: () => {}, i18t: k => k, i18tn: (k, n) => k + ':' + n }; W.window = W; vm.createContext(W);
    vm.runInContext('var _tb = window._tb; function tbTouch(){ window.touched=(window.touched||0)+1; } function tbPaint(){}\n'
      + TB.slice(TB.indexOf('const TB_MARK_RE'), TB.indexOf('function tbKeepBlank(')) + '\nwindow.F={tbMarkersAdopt,tbMarkersUnfielded,tbFieldKeyOf};', Object.assign(W, { _tb: tb }));
    return W;
  };
  test('{{customer.name}} and {{Customer}} become the stored keys, in the wording and the fields', () => {
    const t = { fields: [{ fieldKey: 'customer' }], proposed: [], blocks: [{ content: 'Between {{customer.name}} and {{ Customer }}, from {{Start.Date}}.' }] };
    const W = load(t);
    assert.equal(W.F.tbMarkersAdopt(), 2);
    assert.equal(t.blocks[0].content, 'Between {{customer_name}} and {{customer}}, from {{start_date}}.');
    assert.deepEqual(t.fields.map(f => f.fieldKey), ['customer', 'customer_name', 'start_date']);
    assert.equal(W.F.tbMarkersAdopt(), 0, 'the next adopt pushes nothing');
    assert.deepEqual(t.fields.map(f => f.fieldKey), ['customer', 'customer_name', 'start_date']);
  });
  test('a draft already holding a field the server would rewrite heals, never twice', () => {
    const t = { fields: [{ fieldKey: 'customer' }, { fieldKey: 'Customer' }, { fieldKey: 'customer.name' }], proposed: [], blocks: [{ content: '{{customer_name}}' }] };
    load(t).F.tbMarkersAdopt();
    assert.deepEqual(t.fields.map(f => f.fieldKey), ['customer', 'customer_name']);
  });
  test('the cleaning is the server\'s own, word for word', () => {
    const SV = R('server/server.js');
    const line = SV.slice(SV.indexOf('const TPL_KEY_RE = '), SV.indexOf('\n', SV.indexOf('const tplSlugKey = ')));
    const S = {}; vm.createContext(S); vm.runInContext(line + '\nthis.key = k => TPL_KEY_RE.test(String(k || "")) ? k : tplSlugKey(k);', S);
    const W = load({ fields: [], proposed: [], blocks: [] });
    for (const k of ['customer.name', 'Customer', '1st_party', 'a__b', 'ok_key', 'X', '..', 'Pris.Per.Pall']) assert.equal(W.F.tbFieldKeyOf(k), S.key(k), k);
  });
});

describe('f1418 2c an upload with no read box drawn is read on arrival', () => {
  /* found by auto-triage-verify, 3 Dec 2026: the box was hidden when "nothing is read on arrival" (27 Nov) and the owner
     reversed that on 2 Dec, but a box not drawn still said read:false, so contractArrived read no upload at all */
  const fnBody = (src, name) => { const i = src.indexOf('function ' + name + '('); const j = src.indexOf('\nfunction ', i + 10); return src.slice(i, j); };
  const up = fnBody(R('js/views/contract.js'), 'submitUpload').replace(/\/\*[\s\S]*?\*\//g, '');
  const readAsk = new Function('triageBox', 'A', (up.match(/const readAsk=[^;]+;/) || ['const readAsk=false;'])[0] + ' return readAsk;');
  test('no box drawn: read is left unsaid, so the arrival rule reads it', () => {
    assert.equal(readAsk(null, null), undefined);
  });
  test('a drawn box is the answer: unticked never reads, ticked reads; the drop reads by design', () => {
    assert.equal(readAsk({ checked: false }, null), false);
    assert.equal(readAsk({ checked: true }, null), true);
    assert.equal(readAsk(null, { read: true }), true);
  });
  test('the arrival is told that answer', () => assert.match(up, /contractArrived\(c,\{ read:readAsk \}\)/));
});

describe('f1418 2d the Dossier says "read" by the one meaning: the arrival reading that answered, or the clause read', () => {
  /* found by read-once-verify, 3 Dec 2026: the card asked only the arrival reading, so a read whose arrival steps came
     back empty but whose clause read landed said "not read", with no Read again (contractReadDone counts both) */
  const PD = R('js/paperdesk.js');
  const i = PD.indexOf('function dossierRead('), j = PD.indexOf('\nfunction ', i + 10);
  const make = () => new Function('triageReadAnything', 'dossierBlanks', 'deviationSummary', PD.slice(i, j) + '\nreturn dossierRead;')(
    c => !!(c.triage && c.triage.steps && c.triage.steps.brief && c.triage.steps.brief.ok), () => [], () => null);
  const dossierRead = make();
  test('arrival steps empty, clause read landed: read, dated by the clause read', () => {
    const r = dossierRead({ triage: { at: '2026-12-03T09:00:00Z', steps: {} }, breakdown: { ok: true, at: '2026-12-03T09:01:00Z', points: [] } });
    assert.equal(r.read, true); assert.equal(r.at, '2026-12-03T09:00:00Z');
    assert.equal(dossierRead({ breakdown: { ok: true, at: '2026-12-03T09:01:00Z', points: [] } }).at, '2026-12-03T09:01:00Z');
  });
  test('nothing came back and no clause read: not read', () => {
    assert.equal(dossierRead({ triage: { at: '2026-12-03T09:00:00Z', steps: {} } }).read, false);
    assert.equal(dossierRead({ breakdown: { ok: false } }).read, false);
  });
  test('an arrival reading that answered is read, as before', () => {
    assert.equal(dossierRead({ triage: { at: '2026-12-03T09:00:00Z', steps: { brief: { ok: true } } } }).read, true);
  });
});

describe('f1418 2e the road face keeps its read line once read, with Read again', () => {
  /* found by read-once-verify 1d, 3 Dec 2026: a paper read clean wears the road face ("how it goes out"), whose foot was
     drawn only while unread — once read, no Read again nor "with a plan" anywhere on the card */
  const PD = R('js/paperdesk.js');
  const i = PD.indexOf('function pd2RoadReadHtml('), j = PD.indexOf('\nfunction ', i + 10);
  const make = again => new Function('_pdE', '_pdT', 'pd2ReadAgainHtml', 'pd2ReadSayKey', PD.slice(i, j) + '\nreturn pd2RoadReadHtml;')(
    s => String(s), k => k, () => again, () => 'pd2_read_once');
  test('read: the read line, Watch the read and Read again are drawn', () => {
    const h = make('<button data-pd2-read-again="X">again</button>')({ id: 'X' }, { read: { read: true } });
    assert.match(h, /class="pd2-read">pd2_read_once</);
    assert.match(h, /data-pd2-wk-open/);
    assert.match(h, /data-pd2-read-again="X"/);
  });
  test('read, but no Read again for this reader: the line stands without it', () => {
    const h = make('')({ id: 'X' }, { read: { read: true } });
    assert.match(h, /pd2_read_once/); assert.doesNotMatch(h, /data-pd2-read-again/);
  });
  test('not read: Read it, as before', () => assert.match(make('')({ id: 'X' }, { read: {} }), /data-pd-ds-read/));
});
