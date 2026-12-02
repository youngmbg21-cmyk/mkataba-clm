/* ============================================================
   f1394 — the beta fix plan, round two (owner's picks and suggestions, 2 Dec 2026)
   ============================================================
   12 · the other side types on the paper, clause by clause: Edit, Propose a change, Counter and a press in the
        wording open the clause in place; Save or Discard before another clause; Send back waits too.
   10 · a Counter opens on our proposed words, plain — never our struck "thirty" beside our "forty-five". */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildPortal, sharePayloadFor } = require('./portalworld');
const { buildWorld } = require('./world');
const ROOT = path.join(__dirname, '..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const BODY = ['1. Definitions', 'Words have their ordinary meaning.', '', '2. Payment', 'Payable within thirty (30) days.', '',
  '3. Liability', 'Liability is capped at twelve months of fees.'].join('\n');
function contract(over = {}){
  return { id: 'MK-BT1', name: 'Milk Supply Agreement', counterparty: 'Nandi Dairy', template: 'RM', status: 'Under Review',
    folder: 'proc', fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [],
    format: 'text', redlineText: BODY, changes: [], ...over };
}
function theirPage(over = {}){
  const p = buildPortal();
  const payload = sharePayloadFor(p, contract(over));
  payload.purpose = 'negotiate'; payload.purposeChosen = 'negotiate';
  p.win.renderSharePortal(payload, { token: 't', share: { recipientName: 'Erik Kiprop' } });
  const d = p.win.document;
  return { p, win: p.win, d, payload, $: s => d.querySelector(s), $$: s => [...d.querySelectorAll(s)] };
}
const clauseIds = v => v.$$('#pt-nego .rl-paper [data-nego-working]').map(s => s.getAttribute('data-nego-working')).filter(id => id !== 'front');

describe('f1394 — 12 · the other side types on the paper', () => {
  test('a door onto a clause opens it in place, on their page; the clause page is not opened', () => {
    const v = theirPage();
    let page = 0; const real = v.win.rlOpenClauseEditor; v.win.rlOpenClauseEditor = () => { page++; return true; };
    const ids = clauseIds(v);
    assert.ok(ids.length >= 3, 'the paper has its clauses');
    const last = ids[ids.length - 1];
    const ok = v.$('#pt-nego')._rlOpenEditor(last);
    assert.equal(ok, true);
    const box = v.$(`#pt-nego .rl-paper [data-nego-working="${last}"] .rl-inline-box[contenteditable="true"]`);
    assert.ok(box, 'the clause itself is the typing box');
    assert.match(box.textContent, /twelve months/);
    assert.equal(page, 0, 'no separate editing page');
    v.win.rlOpenClauseEditor = real;
  });
  test('a clause typed in must be saved or discarded before another opens, and before Send back', () => {
    const v = theirPage();
    const toasts = []; v.win.toast = (m, k) => toasts.push([m, k]);
    const ids = clauseIds(v);
    const host = v.$('#pt-nego');
    host._rlOpenEditor(ids[ids.length - 1]);
    const box = v.$('.rl-inline-box');
    box.textContent = 'Liability is capped at twenty-four months of fees.';
    box.dispatchEvent(new v.win.Event('input', { bubbles: true }));
    assert.equal(v.win.rlInlineDirty(), true, 'it holds unsaved words');
    host._rlOpenEditor(ids[1]);
    assert.ok(v.$(`[data-nego-working="${ids[ids.length - 1]}"] .rl-inline-box`), 'the first clause is still open');
    assert.ok(!v.$(`[data-nego-working="${ids[1]}"] .rl-inline-box`), 'the second did not open');
    assert.ok(toasts.some(t => /Save or discard/.test(t[0])), 'and it says why');
    toasts.length = 0;
    v.d.body.insertAdjacentHTML('beforeend', '<button id="pol-send" type="button">Send back</button>');
    v.$('#pol-send').dispatchEvent(new v.win.Event('click', { bubbles: true }));
    assert.ok(toasts.some(t => /Save or discard/.test(t[0])), 'Send back waits too');
  });
  test('our own seat keeps the edit room: typing on the paper is their page\'s only', () => {
    const NG = strip(R('js/views/negotiation.js'));
    assert.match(NG, /opts\.inlineEdit && side === 'counterparty' && rlInlineOpenClause\(host, clauseId, extra && extra\.changeId\)/);
    assert.match(strip(R('js/views/portal.js')), /inlineEdit:true/);
  });
});

describe('f1394 — 10 · a counter starts from our proposed words, plain', () => {
  test('Counter on our proposal opens the clause on the proposed words, without our struck words in the box', async () => {
    /* our proposal filed for real on our seat (the one funnel), then carried to their page by the real payload */
    const W = buildWorld({ negotiationView: true }).win;
    W.promptDialog = async () => '';
    const c = contract();
    W.negoInit(c);
    const filed = await W.negoFileProposal(c, BODY.replace('thirty (30) days', 'forty-five (45) days'), { side: 'owner', author: 'Amina Otieno' });
    assert.ok(filed, 'our change is filed');
    const p = buildPortal();
    const payload = sharePayloadFor(p, c);
    payload.purpose = 'negotiate'; payload.purposeChosen = 'negotiate';
    p.win.renderSharePortal(payload, { token: 't', share: { recipientName: 'Erik Kiprop' } });
    const d = p.win.document, host = d.getElementById('pt-nego');
    const ch = (c.changes || []).find(x => x && x.authorSide === 'owner');
    assert.ok(ch, 'the change travelled');
    host._rlOpenEditor(ch.clauseId);
    const box = d.querySelector(`[data-nego-working="${ch.clauseId}"] .rl-inline-box`);
    assert.ok(box, 'the payment clause opened in place');
    assert.match(box.textContent, /forty-five \(45\)/, 'our proposed words');
    assert.doesNotMatch(box.textContent, /thirty/, 'never our struck words beside them');
    assert.equal(p.win.rlInlineOn(), true, 'and it is open for typing');
  });
});

describe('f1394 — Jambo, first day and the notes', () => {
  const world = () => {
    const user = { id: 'u', name: 'Amina', role: 'admin', email: 'a@x.co' };
    const w = buildWorld({ intelView: true, registerView: true, user }).win;
    w.state = { contracts: [{ id: 'MK-BT1', contractNo: 'MK-BT1', name: 'Milk Supply Agreement', counterparty: 'Nandi Dairy', counterpartyContact: 'Erik Kiprop', status: 'Under Review', folder: 'proc', audit: [], metadata: {} }], settings: {}, view: 'register' };
    w.FOLDERS = { proc: { id: 'proc', name: 'Procurement' } };
    w.getContract = id => w.state.contracts.find(c => c.id === id) || null; w.contractRef = c => c.contractNo || c.id;
    w.currentUser = () => user; w.isAdmin = () => true;
    for (const f of ['vendor/minisearch-7.2.0.umd.js', 'js/views/homeboard.js', 'js/copilotacts.js', 'js/jambomap.js', 'js/draft.js', 'js/navmap.js']) w.eval(R(f));
    w.eval('intel.lenses=[]; intel.groups=null; intel.groupBy="folder"; intel.history=[];');
    const went = []; w.caGo = a => { went.push(a); return true; };
    return { w, went };
  };
  test('9 · "send … to Erik" opens the Send door of the contract named, or of the paper on screen; a question does not', () => {
    const { w, went } = world();
    assert.equal(w.jamboSendGo('Send the Milk Supply Agreement to Erik Kiprop at Nandi Dairy so they can review it'), true);
    assert.equal(went[0].nav.act, 'send'); assert.equal(went[0].cid, 'MK-BT1');
    w.intel.paper = { id: 'MK-BT1' }; went.length = 0;
    assert.equal(w.jamboSendGo('send it to Erik'), true, 'the paper on screen');
    assert.equal(went[0].cid, 'MK-BT1');
    assert.equal(w.jamboSendGo('should I send it to Erik?'), false, 'a question stays the brain\'s');
    assert.equal(w.jamboSendGo('share this with @Grace'), false, 'a colleague by @ stays the pass');
    /* the reviewer's cases: not a send */
    for (const q of ['send me a list of contracts due to renew', 'share your view on how to handle clause 5', 'forward the summary to my boss', 'send it to someone at the bank'])
      assert.equal(w.jamboSendGo(q), false, q);
    assert.match(strip(R('js/copilotacts.js')), /if \(jamboSendGo\(q\)\) return true;\s*if \(jamboClauseGo\(q\)\) return true;/, 'both run before the brain, in jamboPageGo');
  });
  test('8 · "show me the payment clause" lands on that clause; "what does it say" stays a question', () => {
    const { w, went } = world();
    w.intel.paper = { id: 'MK-BT1' };
    assert.equal(w.jamboClauseGo('Show me the payment clause'), true);
    assert.equal(went[0].nav.k, 'clause'); assert.equal(went[0].nav.topic, 'payment');
    assert.equal(w.jamboClauseGo('what does the payment clause say?'), false);
    for (const q of ['show me contracts with a liability clause over 1M', 'find all contracts with a section on GDPR', 'where is the termination clause and is it fair?'])
      assert.equal(w.jamboClauseGo(q), false, q);
  });
  test('2 · "I\'m new. What should I do first today?" is the instructor\'s first steps, never the brain', () => {
    const w = buildWorld({ user: { id: 'u', name: 'Grace', role: 'legal', email: 'g@x.co' } }).win;
    assert.equal(w.teachRead("I'm new. What should I do first today?"), 'on');
    assert.equal(w.teachRead('Jag är ny, vad ska jag göra först idag?'), 'on');
    assert.equal(w.teachRead('new clause for payment'), null);
  });
  test('5 + 2 · how-to and where-do-I questions open the right chapter: the act named first wins', () => {
    const H = require('../js/handbook.js'), T = require('../js/teach.js'), W = require('../js/walkplan.js');
    const put = { hbkFind: H.hbkFind, hbkChapterOf: H.hbkChapterOf, hbkPlainOf: H.hbkPlainOf, walkAsked: W.walkAsked, askRouteOf: W.askRouteOf,
      navNorm: q => ' ' + String(q).toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim() + ' ', navReadHandbook: () => null };
    const was = {}; for (const k of Object.keys(put)){ was[k] = global[k]; global[k] = put[k]; }
    assert.equal(T.teachGuideOf('How do I upload a new contract from my computer?'), '2.2');
    assert.ok(T.teachGuideOf('Where do I find my duties?'), 'a where-do-I question is a how-to too');
    assert.equal(T.teachGuideOf('Where do I see the renewal date of the Milk Supply agreement?'), null, 'a fact of one contract is the brain\'s');
    /* the reviewer's cases: the chapter finder keeps longest-word-wins */
    assert.equal(T.teachGuideOf('how can I send a contract for signing'), '4.3');
    for (const k of Object.keys(put)) global[k] = was[k];
  });
  test('1 · after signing in with the temporary password, the choose-your-password screen does not ask for it again', () => {
    const C = strip(R('js/core.js'));
    assert.match(C, /_liTempPass=pass;/, 'held from the sign-in, in memory');
    assert.match(C, /const held=_liTempPass; _liTempPass='';/, 'read once and dropped');
    assert.match(C, /const cur=held \|\| /, 'the change uses it');
  });
  test('3 · the next-step button says where it goes', () => {
    const P = strip(R('js/paperdesk.js'));
    assert.match(P, /dos_go_redlines/); assert.match(P, /dos_go_before_sign/); assert.match(P, /s\.n === 1 \? 'dos_go_duty' : 'dos_go_duties'/);
  });
  test('4 · Upload agreement on the Board, for who may add a contract, through the one drop door', () => {
    const H = strip(R('js/views/homeboard.js'));
    const f = H.slice(H.indexOf('function hbUploadBtnHtml'), H.indexOf('function hbDraftBtnHtml'));
    assert.match(f, /canEdit\(\)\) return ''/); assert.match(f, /data-hb-upload/);
    assert.match(H, /on\('\[data-hb-upload\]'\)\)\{ if \(typeof window\.pdDropDoor === 'function'\) pdDropDoor\(\)/);
  });
  test('11 · the notes\' icons have one size on every page', () => {
    assert.match(strip(R('js/views/negotiation-css.js')), /\n\s*\.rl-np-i\{width:12px;height:12px;flex:none\}/);
  });
});

describe('f1394 — beta run 4 · Edit opens the clause in front of them, and its menu closes', () => {
  test('the clause most in view wins over one whose last line shows at the top', () => {
    const v = theirPage();
    const host = v.$('#pt-nego');
    const ids = clauseIds(v);
    const at = { [ids[1]]: [-200, 30], [ids[2]]: [30, 400] };   /* Payment's tail at the top, Liability filling the view */
    for (const id of ids){
      const el = host.querySelector(`#rl-doc [data-clause="${id}"]`);
      if (!el) continue;
      const [t, b] = at[id] || [-900, -800];
      el.getBoundingClientRect = () => ({ top: t, bottom: b, height: b - t, left: 0, right: 600, width: 600 });
    }
    const sc = host.querySelector('#nego-scroll-work') || host;
    sc.getBoundingClientRect = () => ({ top: 0, bottom: 700, height: 700, left: 0, right: 800, width: 800 });
    assert.equal(v.win.portalReaderClause(host), ids[2], 'Liability, not Payment');
  });
  test('Edit pressed inside More closes More', () => {
    const v = theirPage();
    const pop = v.$('#pol-pop');
    assert.ok(pop, 'More\'s menu is drawn');
    pop.hidden = false;
    v.$('#pt-nego')._rlOpenEditor = () => true;
    v.win.portalOpenEditor();
    assert.equal(pop.hidden, true);
  });
});

describe('f1394 — beta run 4 · the "I\'m new" welcome is never folded', () => {
  test('the welcome carries its mark on every path, and a long turn without it still folds', () => {
    const w = buildWorld({ intelView: true }).win;
    const long = 'x'.repeat(2000);
    const v = { win: w };
    assert.equal(typeof w.jamboTurnLong, 'function', 'the fold rule is published');
    assert.equal(v.win.jamboTurnLong({ role: 'assistant', text: long }), true, 'a long answer still folds');
    assert.equal(v.win.jamboTurnLong({ role: 'assistant', text: long, teachHello: true }), false, 'the welcome does not');
    assert.match(strip(R('js/views/intelligence.js')), /tt\.ask\?\{ teachHello:true \}/, 'Home\'s conversation marks it');
    assert.match(strip(R('js/ai.js')), /tt\.ask\?\{ teachHello:true \}/, 'the window\'s too');
    assert.match(strip(R('js/teach.js')), /turn\.ask \? \{ teachHello: true \}/, 'and the instructor\'s own push');
  });
});

describe('f1394 — "where do I …" names a place: the place answers, lit, before a chapter', () => {
  test('where do I change my language? is the Language row, not a Handbook chapter; a where with no place stays the chapter\'s', () => {
    const user = { id: 'u_test', name: 'Test User', role: 'admin', email: 't@x.co' };
    const w = buildWorld({ intelView: true, registerView: true, user }).win;
    w.state = { contracts: [], settings: {}, view: 'dashboard' };
    w.currentUser = () => user; w.isAdmin = () => true;
    for (const f of ['vendor/minisearch-7.2.0.umd.js', 'js/views/homeboard.js', 'js/copilotacts.js', 'js/jambomap.js', 'js/draft.js', 'js/navmap.js', 'js/handbook.js']) w.eval(R(f));
    assert.equal(w.teachGuideOf('where do I change my language?'), null, 'the instructor lets go');
    assert.deepEqual(JSON.parse(JSON.stringify(w.navRead('where do I change my language?').nav)), { k: 'you', key: 'lang' }, 'and the reader lands on the row');
    assert.ok(w.teachGuideOf('where do I find the approvals?'), 'a where with no place of its own still opens its chapter');
  });
});

describe('f1394 — their save on the paper names the clause, never our change code', () => {
  test('the filed message says the clause\'s name on their seat', async () => {
    const v = theirPage();
    const toasts = []; v.win.toast = (m, k) => toasts.push([m, k]);
    const real = v.win.negoEditClause;
    v.win.negoEditClause = async () => ({ id: 'CHG-9', clauseLabel: '3. Liability' });
    const ids = clauseIds(v);
    v.$('#pt-nego')._rlOpenEditor(ids[ids.length - 1]);
    const box = v.$('.rl-inline-box');
    box.textContent = 'Liability is capped at twenty-four months of fees.';
    box.dispatchEvent(new v.win.Event('input', { bubbles: true }));
    await v.win.rlInlineSave();
    const said = toasts.map(t => t[0]).join(' | ');
    assert.match(said, /Liability/, 'the clause is named');
    assert.doesNotMatch(said, /CHG-\d/, 'our code never shows');
    v.win.negoEditClause = real;
  });
});

describe('f1394 — the spell check at Save, on the paper too', () => {
  test('a first Save lists the misspelt new words and files nothing; a suggestion goes in; Save as written files', async () => {
    const v = theirPage();
    v.win.spellLoadFrom(R('vendor/en-words-1.txt'));
    const filed = []; const real = v.win.negoEditClause;
    v.win.negoEditClause = async (...a) => { filed.push(a); return { id: 'CHG-9' }; };
    const ids = clauseIds(v);
    v.$('#pt-nego')._rlOpenEditor(ids[ids.length - 1]);
    const box = v.$('.rl-inline-box');
    box.textContent = 'Liability is capped at twelve months of fees. Any disputte goes to arbitraton.';
    box.dispatchEvent(new v.win.Event('input', { bubbles: true }));
    await v.win.rlInlineSave();
    assert.equal(filed.length, 0, 'nothing filed on the first press');
    const words = v.$$('.rl-inline-spell .sp-w').map(x => x.textContent);
    assert.deepEqual(words, ['disputte', 'arbitraton'], 'both slips, and only those');
    assert.equal(v.$('[data-rl-inline="save"]').textContent, 'Save as written');
    v.$('.rl-inline-spell [data-sp-fix="disputte"]').dispatchEvent(new v.win.Event('click', { bubbles: true }));
    assert.match(box.textContent, /Any dispute goes/, 'the suggestion went into the wording');
    assert.equal(v.$$('.rl-inline-spell .sp-w').length, 1, 'and left the list');
    await v.win.rlInlineSave();
    assert.equal(filed.length, 1, 'Save as written files');
    v.win.negoEditClause = real;
  });
});
