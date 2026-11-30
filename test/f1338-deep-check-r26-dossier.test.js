'use strict';
/* f1338 — DEEP CHECK ROUND 26 — The Dossier (found 30 Nov 2026; each check red on origin/main 1a44375f6).
   Run: node --test --test-reporter=spec test/f1338-deep-check-r26-dossier.test.js

   R26-1 A company standard's paper that has been on the table (negotiated) is filled in on the paper, as the owner's
         order asks (negotiate, then fill in right before signing): the answer is kept on c.fills and written into the
         wording — but the form it came from stays empty, because the one write into the form (pd2NegoFile →
         tplFormCommit) is refused by the form's negotiation lock. Every reading of "what is still owed" reads the form:
         signing is held for ever by "1 field needs attention first: Buyer name" (signBlockers 'fields'), the Details
         tab still asks for it, and the other side's page refuses their signature the same way — while the paper reads
         the answer and the form is read-only. Fix: one reading of the form's answers that counts what the paper's
         Fill in answered (templateFormAnswered), and the form's write lets a negotiated, unsigned paper keep it.
   R26-2 Fill in starts on a paper one party has already signed: pd2FillHeldWhy knows only "their paper" and "a change
         is open", the Clauses tab's "Fill it in" greys only once sealed. On a company standard's paper the Save then
         counts every answer as kept although the form refused each one (R21-2's freeze): "1 answer saved" in green,
         nothing kept. Fix: the wording frozen is a reason Fill in waits, said with its way forward, on every door; the
         Save counts only what was written.
   R26-3 The other side's page refuses a signature over an empty form box in English only ("Not signed yet — 1 field
         needs filling first"), whatever the reader's language. Fix: the same sentence the owner's list reads, both
         books. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld } = require('./world');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const PD = R('js/paperdesk.js'), PT = R('js/views/portal.js'), BD = R('js/views/breakdown.js'), CMP = R('js/components.js');

function fnSrc(src, name){
  const m = new RegExp('(?:async\\s+)?function\\s+' + name + '\\s*\\(').exec(src);
  if (!m) throw new Error('no function ' + name);
  let i = src.indexOf('{', src.indexOf(')', m.index)), depth = 0;
  for (let j = i; j < src.length; j++){ const ch = src[j]; if (ch === '{') depth++; else if (ch === '}'){ depth--; if (!depth) return src.slice(m.index, j + 1); } }
  throw new Error('unbalanced ' + name);
}

/* the contract view, the negotiation and a company standard's form, in one world */
function stage(){
  const win = buildWorld({ contractView: true }).win;
  for (const f of ['js/fieldlib.js', 'js/templateform.js', 'js/views/templatelib.js']) win.eval(R(f));
  win.toasts = [];
  win.toast = (m, k) => { win.toasts.push({ m: String(m), k }); };
  return win;
}
/* a company standard's paper with one required box, the buyer's name */
function standard(win){
  const form = { templateId: 'tpl_1', templateVersionId: 'tv_1', templateName: 'Supply standard', versionNumber: 1,
    blocks: [{ orderIndex: 0, blockType: 'fixed_text', content: 'The Buyer is {{buyer_name}}.' }],
    fields: [{ fieldKey: 'buyer_name', label: 'Buyer name', fieldType: 'short_text', control: 'free', options: [], required: true }],
    values: {} };
  const c = { id: 'MK-26', name: 'Supply', status: 'Under Review', format: 'rich', templateForm: form, audit: [], counterparty: 'Juno Ltd', value: 0,
    redlineText: '<h2>1. Parties</h2><p>The Buyer is <span class="hati-field" data-field-key="buyer_name">Buyer name</span>.</p><h2>2. Price</h2><p>The price is fixed.</p>' };
  win.state = win.state || {}; win.state.contracts = [c];
  win.getContract = id => win.state.contracts.find(x => String(x.id) === String(id));
  return c;
}

test('R26-1 a negotiated company standard filled in on the paper is not held for an empty form box', () => {
  const win = stage(), c = standard(win);
  win.negoInit(c);
  const first = win.negoClauseList(c)[0].clauseId;
  c.negotiation.round = 2;                                   // the wording has been on the table: a round went
  assert.equal(win.tplFormNegotiated(c), true, 'control: the paper is negotiated');
  assert.ok(win.signBlockers(c).some(b => b.key === 'fields'), 'control: before Fill in, the empty box holds signing');
  /* Fill in's Save on a negotiated paper: the answer kept on the paper (pd2NegoFile → negoFillsSet) … */
  assert.equal(win.negoFillsSet(c, first, { 'f:buyer_name~0': 'Kabras Sugar Ltd' }), true, 'control: the answer is kept');
  assert.match(c.redlineText, /Kabras Sugar Ltd/, 'control: the wording carries it');
  /* … and its form's too, through pd2NegoFile's own write */
  const nf = fnSrc(PD, 'pd2NegoFile');
  assert.match(strip(nf), /tplFormCommit\(c, i, x\.v[^)]*\)/, 'control: pd2NegoFile writes the answer into the form');
  win.tplFormCommit(c, 0, 'Kabras Sugar Ltd', { onPaper: true });
  const held = win.signBlockers(c).filter(b => b.key === 'fields');
  assert.deepEqual([...held.map(b => b.label)], [], 'signing is held by a box the paper has answered');
  const owed = win.detailsOf(c).items.filter(x => x.open).map(x => x.key);
  assert.ok(!owed.includes('buyer_name'), 'the Details tab still asks for an answer the paper carries');
  /* a record already stuck (answered on the paper, form empty) is read the same way */
  const old = standard(win); win.negoInit(old); old.negotiation.round = 2;
  win.negoFillsSet(old, win.negoClauseList(old)[0].clauseId, { 'f:buyer_name~0': 'Kabras Sugar Ltd' });
  assert.ok(!win.signBlockers(old).some(b => b.key === 'fields'), 'an answer kept on the paper alone still holds signing');
  /* the other side's page asks the same reading of what the link carries (the form and the paper's answers) */
  const gate = PT.slice(PT.indexOf("if(action==='sign' && portalTemplateForm(p)"), PT.indexOf("if(action==='changes' && !comment)"));
  assert.match(strip(gate), /templateFormAnswered\(/, 'their page refuses a signature over a box the paper answered');
});

test('R26-1b a negotiated, unsigned paper\'s form keeps the answer; a signed one still keeps none', () => {
  const win = stage(), c = standard(win);
  win.negoInit(c); c.negotiation.round = 2;
  win.tplFormCommit(c, 0, 'Kabras Sugar Ltd', { onPaper: true });
  assert.equal(c.templateForm.values.buyer_name, 'Kabras Sugar Ltd', 'the answer filed on the paper is its form\'s too');
  const s = standard(win); win.negoInit(s); s.negotiation.round = 2;
  s.signerPlan = [{ id: 's1', party: 'counterparty', name: 'Wanjiru', signed: true }];
  win.tplFormCommit(s, 0, 'Someone Else', { onPaper: true });
  assert.equal(s.templateForm.values.buyer_name, undefined, 'signed: the form takes nothing (R21-2 stands)');
  const plain = standard(win); win.negoInit(plain); plain.negotiation.round = 2;
  win.tplFormCommit(plain, 0, 'Someone Else');
  assert.equal(plain.templateForm.values.buyer_name, undefined, 'the form itself stays shut on a negotiated paper ("Fill the document" never rebuilds it)');
});

test('R26-2 Fill in waits on a paper one party has signed, said with its way forward, on every door', () => {
  const win = stage(), c = standard(win);
  c.signerPlan = [{ id: 's1', party: 'counterparty', name: 'Wanjiru', signed: true }];
  win.eval(fnSrc(PD, 'pd2RoadPaper'));
  win.eval(fnSrc(PD, 'pd2Sealed'));
  for (const f of ['pd2FillFrozen', 'pd2FillFrozenSay']) { try { win.eval(fnSrc(PD, f)); } catch (_){ /* not on origin/main: the reason is missing */ } }
  win.eval(fnSrc(PD, 'pd2FillHeldWhy'));
  win.eval('var _pdT = (k, v) => i18t(k, v), _pdTn = (k, n, v) => i18tn(k, n, v), pdRedOpen = () => {};');
  win.eval(fnSrc(PD, 'pd2FillHeldSay'));
  assert.equal(win.tplFormSigned(c), true, 'control: one party has signed');
  const why = win.pd2FillHeldWhy(c);
  assert.equal(why, 'signed', 'Fill in starts on signed wording');
  win.pd2FillHeldSay(c, why);
  assert.ok(win.toasts.some(t => t.m === win.i18t('ne_signed_frozen') && t.k === 'warn'), 'the refusal says the wording is fixed and how to change it');
  assert.equal(win.pd2FillHeldWhy(standard(win)), '', 'control: an unsigned paper of ours is filled in');
  /* the Clauses tab's "Fill it in" and Jambo's "Fill in" link grey with the reason, not only once sealed */
  const fillBtn = BD.slice(BD.indexOf('data-stk-fill="${i}"'), BD.indexOf('data-stk-fill="${i}"') + 700);
  assert.match(fillBtn, /pd2FillHeldWhy\(c\) === 'signed'/, 'the Clauses tab\'s Fill it in stays live on signed wording');
  assert.match(strip(fnSrc(CMP, 'jamboWayShutWhy')), /'signed'/, 'Jambo\'s Fill in link stays live on signed wording');
});

test('R26-2b Fill in\'s Save on a company standard counts only what the form kept', () => {
  const win = stage(), c = standard(win);
  c.signerPlan = [{ id: 's1', party: 'counterparty', name: 'Wanjiru', signed: true }];
  win.eval('var _pd2Fill = null, _pdT = (k, v) => i18t(k, v), _pdTn = (k, n, v) => i18tn(k, n, v);');
  win.eval('var pd2FillBlanks = () => [{ key: "buyer_name", kind: "f" }], pd2FillTermOwed = () => "", pd2FillSigTyped = () => [], pd2FillStop = () => { _pd2Fill = null; }, pdGlanceRepaint = () => {};');
  win.eval(fnSrc(PD, 'pd2FillSave'));
  win.eval('_pd2Fill = { id: "MK-26", vals: { buyer_name: "Kabras Sugar Ltd" }, was: { buyer_name: "" }, walk: [], cur: "", sig: {}, q: {}, sec: {} };');
  const n = win.pd2FillSave();
  assert.equal(c.templateForm.values.buyer_name, undefined, 'control: the signed form kept nothing');
  assert.equal(n, 0, 'the Save counts an answer the form refused');
  assert.ok(!win.toasts.some(t => t.k === 'ok'), 'and says it was saved, in green');
});

test('R26-3 their page refuses a signature over an empty box in the reader\'s language', () => {
  const gate = PT.slice(PT.indexOf("if(action==='sign' && portalTemplateForm(p)"), PT.indexOf("if(action==='changes' && !comment)"));
  assert.ok(gate.length > 50, 'control: the gate is found');
  assert.doesNotMatch(gate, /Not signed yet/, 'the refusal is English only');
  assert.match(gate, /i18tn\('sgx_fields'/, 'the refusal reads the owner\'s own sentence, both books');
});

/* R26-4 Before you sign's approval stops — a company rule's ("the rule asks: the deal now and KES 2,400,000") and a
         named person's yes ("what it covers: round 2, KES 2,400,000 …") — print the contract's value to every reader the
         stop is drawn for, a reader without money rights too (the open stop is framed for anybody), while the approval
         card under it (apWhatParts) and every other panel leave money out. Fix: the value said only with canViewValues. */
test('R26-4 Before you sign\'s approval stops say no money to a reader without money rights', () => {
  const win = stage();
  win.eval('var _pdT = (k, v) => i18t(k, v), _pdE = s => String(s == null ? "" : s), _pdRdId = false, _pdRdMoved = "";');
  win.eval('var pdFirstName = s => String(s || "").split(" ")[0], pdAwayOf = () => null, pdDayWord = d => String(d || ""), pdRoadMovedHtml = () => "", apWhatHtml = () => "", approvalPrivateNobody = () => false, briefMoved = () => null;');
  try { win.eval(fnSrc(PD, 'pdSeesMoney')); } catch (_){ /* not on origin/main */ }
  win.eval(fnSrc(PD, 'pdRoadRuleHtml'));
  win.eval(fnSrc(PD, 'pdRoadYesFacts'));
  const c = { id: 'MK-9', name: 'Supply', status: 'Under Review', value: 2400000, currency: 'KES', counterparty: 'Juno Ltd' };
  const money = win.fmtMoneyShortIn(2400000, win.contractCurrency(c));
  assert.ok(money && /\d/.test(money), 'control: the figure is drawn as ' + money);
  const rule = { status: 'pending', step: { name: 'Over 1M', status: 'pending' }, mine: false, who: 'Joseph' };
  const yes = { req: { askedBy: { name: 'Amina' }, shows: { round: 2, value: 2400000, currency: 'KES' } } };
  win.canViewValues = () => true;
  assert.ok(win.pdRoadRuleHtml(c, rule).includes(money), 'control: a reader with money rights reads the figure');
  win.canViewValues = () => false;
  assert.ok(!win.pdRoadRuleHtml(c, rule).includes(money), 'the rule\'s stop prints the value to a reader without money rights');
  assert.ok(!win.pdRoadYesFacts(c, yes).includes(money), 'a named person\'s yes prints the value to a reader without money rights');
});

test('R26-2c the form beside a negotiated or signed paper draws no box it would refuse, and reads the paper\'s answer', () => {
  const win = stage();
  win.canEdit = () => true;
  const host = win.document.createElement('div'); host.id = 'tplform-section'; win.document.body.appendChild(host);
  const open = standard(win);
  win.renderTemplateFormSection(open);
  assert.ok(host.querySelector('[data-tplf]'), 'control: an unsigned, un-negotiated form is typed in');
  const c = standard(win); win.negoInit(c); c.negotiation.round = 2;
  win.negoFillsSet(c, win.negoClauseList(c)[0].clauseId, { 'f:buyer_name~0': 'Kabras Sugar Ltd' });
  win.renderTemplateFormSection(c);
  assert.equal(host.querySelector('[data-tplf]'), null, 'a box drawn typable where tplFormCommit keeps nothing');
  assert.match(host.textContent, /Kabras Sugar Ltd/, 'the form reads the answer the paper carries');
});
