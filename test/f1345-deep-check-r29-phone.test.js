/* DEEP CHECK ROUND 29 — THE PHONE (30 Nov 2026). Run: node --test test/f1345-deep-check-r29-phone.test.js
   THE PROMISES: the phone draws the same readings as the computer, files nothing the computer would not, offers no box
   or button the save would refuse, says each refusal's true reason, and speaks the reader's language.
   R29-1 THE FAULT: after the first signature the paper's printed terms (who we are, the other party, the start day on a
     paper drawn from the record) and the value (every paper) are fixed — the computer's Details draws them as read-outs
     (paperTermFrozen) and the server refuses a change (PAPER_TERMS_FROZEN, SIGNED_VALUE_FROZEN) — but the phone's
     Details page and the old "complete the details" page drew them as live boxes, and their one writer (wireKeyTerms)
     wrote whatever was typed: the answer showed, the save was refused.
   R29-2 THE FAULT: Renumber asked only "executed?" (negoNumberingLocked), so after one party signed, or while the agreed
     words are out with them, the phone's More and Document notice (and the computer's notice door) offered it, and the
     press rewrote the signed wording — refused by the server (SIGNED_WORDING_FROZEN) under "recorded in History".
   R29-3 THE FAULT: the phone printed a contract's stored value on its Contracts rows, Approvals card and Terms tab, while
     every computer list and the Overview print the deal as amended (effectiveValueView) — one deal, two figures.
   R29-4 THE FAULT: the phone said several things in English only (the integrity verdict and its toasts, the renumber
     sheet and its toasts, "No counterparty yet", the empty Contracts list, "Non-monetary", "today"/"in 5d"). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const fnBody = (src, name) => { const i = src.search(new RegExp('(async )?function ' + name + '\\(')); if (i < 0) return ''; return src.slice(i, src.indexOf('\n}', i) + 2); };
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const MC = R('js/mobile-contract.js'), MS = R('js/mobile-screens.js'), MO = R('js/mobile.js'), NG = R('js/negotiation.js'), CT = R('js/views/contract.js');

/* one signature given, status still in signing: the paper's printed terms and the value are fixed */
const signedOnce = () => ({ id: 'MK-1', status: 'Approved', party: 'Bredo Ltd', counterparty: 'Nandi Ltd', value: 48000000,
  fields: { effDate: '2026-12-01' }, signatures: [{ party: 'counterparty', name: 'Amina', at: '2026-11-29T10:00:00Z' }] });

test('R29-1 the phone and the details page draw a fixed term as its answer, never a live box', () => {
  const frozen = c => !!(c && Array.isArray(c.signatures) && c.signatures.length);
  const ctx = { mEsc: s => String(s == null ? '' : s), esc: s => String(s == null ? '' : s), i18t: k => k,
    contractParty: c => c.party || 'Us', jxLocale: () => 'en', fxIsPay: () => false,
    paperTermFrozen: (c, k) => ['party', 'counterparty', 'value', 'effDate'].includes(k) && frozen(c),
    paperTermFrozenRead: (c, k, read) => `<span title="frozen">${read}</span>` };
  vm.createContext(ctx); ctx.window = ctx;
  vm.runInContext(fnBody(MC, 'mDetBoxHtml'), ctx);
  vm.runInContext(fnBody(CT, 'cdBoxHtml'), ctx);
  const c = signedOnce();
  for (const key of ['party', 'counterparty', 'value', 'effDate']){
    const x = { kind: 'kt', key, open: false };
    const a = ctx.mDetBoxHtml(c, x, new Map()), b = ctx.cdBoxHtml(c, x, new Map());
    assert.ok(!/data-kt=/.test(a), `the phone draws a live box for the fixed "${key}": ${a}`);
    assert.ok(!/data-kt=/.test(b), `the details page draws a live box for the fixed "${key}": ${b}`);
  }
  assert.match(ctx.mDetBoxHtml(c, { kind: 'kt', key: 'counterparty' }, new Map()), /Nandi Ltd/, 'the fixed answer is shown in words');
  const open = { ...signedOnce(), signatures: [] };
  assert.match(ctx.mDetBoxHtml(open, { kind: 'kt', key: 'counterparty' }, new Map()), /data-kt="counterparty"/, 'unsigned, the box still takes the answer');
});

test('R29-1 the one writer refuses a fixed term whatever box it came from', () => {
  let handler = null;
  const inp = { dataset: {}, type: 'text', value: '99', getAttribute: () => 'value', addEventListener: (e, fn) => { handler = fn; } };
  const toasts = [];
  const ctx = { ktWireSplit: () => {}, wireKtFolder: () => {}, syncKeyTermsUI: () => {}, keyTermsProgress: () => {}, todayStr: () => 'today',
    logAudit: () => {}, persist: () => { ctx.saved = true; }, renderAuditSection: () => {}, roomHeadRefresh: () => {}, detailsChanged: () => {},
    i18t: k => k, toast: (m, k) => toasts.push([m, k]),
    paperTermFrozen: (c, k) => k === 'value' && !!(c.signatures && c.signatures.length),
    document: { querySelectorAll: sel => sel === '[data-kt]' ? [inp] : [], getElementById: () => null, querySelector: () => null } };
  vm.createContext(ctx); ctx.window = ctx;
  vm.runInContext(fnBody(CT, 'wireKeyTerms'), ctx);
  const c = signedOnce();
  ctx.wireKeyTerms(c);
  assert.ok(handler, 'the box was wired');
  handler();
  assert.equal(c.value, 48000000, 'a fixed value is not written by any box');
  assert.ok(!ctx.saved, 'and nothing is saved');
  assert.ok(toasts.some(([, k]) => k === 'warn'), 'the reader is told why');
});

/* the renumber readings, on their own: negoRenumberBlocked and negoRenumberPlan with the real predicates */
function renumCtx(){
  const ctx = { window: null, negoInit: () => ({ baselineBody: '' }), negoChanges: () => [], clauseRenumberPlan: () => ({ changed: true, headings: [], refs: [], moves: [{ from: '3', to: '2' }] }),
    negoClauseList: () => [] };
  vm.createContext(ctx); ctx.window = ctx;
  vm.runInContext(fnBody(NG, 'negoExecuted') + fnBody(NG, 'negoAnySignature')
    + 'const negoHandedOver = c => !!(c && c.handedOver);'
    + 'const negoWordingFrozen = c => negoExecuted(c) || negoAnySignature(c) || negoHandedOver(c);'
    + 'const negoNumberingLocked = c => negoExecuted(c);'
    + fnBody(NG, 'negoRenumberBlocked') + fnBody(NG, 'negoRenumberPlan')
    + ';this.negoWordingFrozen=negoWordingFrozen;this.negoNumberingLocked=negoNumberingLocked;', ctx);
  return ctx;
}
test('R29-2 nothing renumbers wording one party has signed or that is out with them', () => {
  const ctx = renumCtx();
  const draft = { id: 'MK-2', status: 'Draft' };
  assert.equal(ctx.negoRenumberBlocked(draft), null, 'an unsigned draft still renumbers');
  assert.ok(ctx.negoRenumberBlocked(signedOnce()), 'one signature fixes the wording, numbers included');
  assert.equal(ctx.negoRenumberPlan(signedOnce()), null, 'and no plan is computed past it');
  assert.ok(ctx.negoRenumberBlocked({ id: 'MK-3', status: 'Under Review', handedOver: true }), 'nor while the agreed words are out with them');
});

test('R29-2 the phone offers no Renumber on signed wording, and says the true reason', () => {
  const ctx = renumCtx();
  const toasts = [];
  Object.assign(ctx, { state: { activeId: 'MK-1' }, mEsc: s => String(s == null ? '' : s), i18t: k => k,
    currentUser: () => ({ id: 'u1', role: 'editor' }), mayActOn: () => true, toast: (m, k) => toasts.push([m, k]),
    mCloseSheet: () => {}, mS: () => ({}), mRender: () => {} });
  const c = signedOnce();
  ctx.getContract = () => c;
  vm.runInContext(fnBody(MC, 'mContract') + fnBody(MC, 'mLocked')
    + "const M_ROW_WRITES = ['look-done', 'edit', 'edit-locked', 'share', 'renumber', 'renumber-locked', 'template'];"
    + fnBody(MC, 'mOverflowSheetHtml') + fnBody(MC, 'mContractAct'), ctx);
  const html = ctx.mOverflowSheetHtml();
  assert.ok(!/data-m-act="renumber"/.test(html), 'Renumber is not offered live on signed wording: ' + html.replace(/\s+/g, ' ').slice(0, 400));
  ctx.mContractAct('renumber-locked');
  assert.ok(toasts.length && toasts[toasts.length - 1][0] === 'ne_signed_frozen', 'the grey row says the wording is signed, not "executed": ' + JSON.stringify(toasts));
});

test('R29-3 the phone prints the deal as amended, as every computer list does', () => {
  const ctx = { i18t: k => k, isMonetary: c => !c.nonMoney, canViewValues: () => true,
    fmtMoneyShortOf: c => 'KES ' + c.value, fmtMoneyShort: v => 'KES ' + v,
    effectiveValueView: c => (c.id === 'MK-A1' ? { ...c, value: 60 } : c) };
  vm.createContext(ctx); ctx.window = ctx;
  vm.runInContext(fnBody(MO, 'mMoney'), ctx);
  assert.equal(ctx.mMoney({ id: 'MK-A1', value: 48 }), 'KES 60', 'a signed amendment\'s value is the one printed');
  assert.equal(ctx.mMoney({ id: 'MK-A2', nonMoney: true, value: 0 }), 'ct_non_monetary', 'and "Non-monetary" in the reader\'s language');
  const terms = strip(fnBody(MC, 'mTermsHtml'));
  assert.ok(!/c\.value\?mMoney\(c\)/.test(terms), 'the Terms tab asks the stored value whether there is a figure, not the deal as amended');
});

test('R29-4 the phone says nothing in English only', () => {
  const src = [MC, MS, MO].map(strip).join('\n');
  const LITERALS = ['No counterparty yet', 'Record verified', 'Integrity check failed', 'Every fingerprint recomputed',
    'Integrity check FAILED', 'Renumbering was refused', 'renumbered — recorded in History', 'is repointed in the same plan',
    'are repointed in the same plan', 'No contracts match these filters', "'No contracts yet'", 'Widen the filters',
    'Start one from a company standard', "'Non-monetary'", ">Renumber ${moves.length} heading", "x.d===0?'today':'in '"];
  const left = LITERALS.filter(l => src.includes(l));
  assert.deepEqual(left, [], 'English-only words on the phone');
});
