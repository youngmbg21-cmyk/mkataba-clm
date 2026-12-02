/* ============================================================
   f1390 — our own staff's problems from the beta test (1 Dec 2026)
   ============================================================
   Claude played a first-day lawyer and the contract manager. Pinned here, each failing on the code before the fix:
     M1 the Send button said "Sent ✓" when no email went out;
     G1 Enter did nothing on the choose-your-password screen; G2 its "you're all set" line was a silent toast;
     G3 the upload walkthrough sent people to Contracts, which had no Upload button;
     J1 "mark the deposit payment to Kabras done", asked in the clause editor, stayed on the clause;
     J2 the server dropped the "go to this clause" link from a plain question;
     G6 Jambo is told to name a contract before its number, on both hosts alike. */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildPortal } = require('./portalworld');
const { buildWorld } = require('./world.js');
const ROOT = path.join(__dirname, '..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('f1390 — our own staff', () => {
  test('M1: the Send button says what happened, never "Sent ✓" for a send that was not emailed', () => {
    const w = buildPortal().win;
    assert.equal(w.shareSentLabel({ ch: 'email', mailed: true }), 'Sent ✓');
    assert.equal(w.shareSentLabel({ ch: 'link', mailed: false }), 'Link copied ✓');
    assert.equal(w.shareSentLabel({ ch: 'whatsapp', mailed: false }), 'Opened in WhatsApp ✓');
    assert.equal(w.shareSentLabel({ ch: 'email', mailed: false, held: true }), 'Updated on their link · not emailed');
    assert.match(strip(R('js/core.js')), /held:!!\(held\|\|r\.heldForTurn\)/, 'a sign link waiting for their turn is not "Sent" either');
    const body = strip(R('js/core.js'));
    assert.doesNotMatch(body, /lbl\.textContent='Sent ✓'/, 'no button writes the bare words any more');
  });
  test('G1 + G2: Enter sets the new password; the "all set" line is said', async () => {
    const p = buildPortal();
    const w = p.win, d = w.document;
    if (!d.getElementById('auth-root')){ const r = d.createElement('div'); r.id = 'auth-root'; d.body.appendChild(r); }
    const calls = [], toasts = [];
    w.api = (route, method, body) => { calls.push([route, body]); return Promise.resolve({}); };
    w.toast = (m, k) => toasts.push([m, k]);
    w.startApp = () => {};
    w.renderMustChangePassword();
    d.getElementById('cp-current').value = 'temporary-pass-1';
    d.getElementById('cp-new').value = 'graces-own-pass-7';
    d.getElementById('cp-again').value = 'graces-own-pass-7';
    d.getElementById('cp-again').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await new Promise(r => setTimeout(r, 10));
    assert.ok(calls.some(c => c[0] === 'password/change'), 'Enter set the password');
    assert.ok(toasts.some(t => t[1] === 'ok' && /all set/.test(t[0])), 'and "you\'re all set" is shown, with its kind');
    /* one change at a time: a second Enter while it is under way sends nothing more */
    const before = calls.length;
    w.api = () => new Promise(() => {});
    w.renderMustChangePassword();
    for (const id of ['cp-current', 'cp-new', 'cp-again']) d.getElementById(id).value = 'graces-own-pass-7';
    const ev = () => d.getElementById('cp-again').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    let n = 0; w.api = () => { n++; return new Promise(() => {}); };
    ev(); ev();
    assert.equal(n, 1, 'Enter twice sends one change');
    assert.ok(calls.length >= before);
  });
  test('G3: Contracts carries Upload beside New agreement, for who may edit; the walkthrough points at it', () => {
    const REG = strip(R('js/views/register.js'));
    const folders = REG.slice(REG.indexOf('function regFoldersHeadHtml'), REG.indexOf('function regFoldersHeadHtml') + 2500);
    assert.match(folders, /may \? `<button[^`]*data-ctf-upload/, 'the Folders head: Upload, only where the reader may edit');
    const list = REG.slice(REG.indexOf('function regHomeHeadHtml'), REG.indexOf('function regHomeHeadHtml') + 3000);
    assert.match(list, /canEdit\(\)\)\?`<button[^`]*data-ctf-upload/, 'the list head too');
    assert.match(REG, /closest\('\[data-ctf-upload\]'\)[\s\S]{0,120}pdDropDoor\(\)/, 'one door: the drop card');
    assert.match(strip(R('js/teach.js')), /pdDropDoor: \['\[data-hb-upload\]', '\[data-ctf-upload\]'/, 'the walk outlines the Board\'s, then Contracts\'');
  });
  test('J1: a duty named by its words, asked in the clause editor, leaves the clause for the duty', () => {
    const user = { id: 'u_test', name: 'Test User', role: 'admin', email: 't@x.co' };
    const w = buildWorld({ intelView: true, registerView: true, user }).win;
    w.state = { contracts: [
      { id: 'MK-A1', contractNo: 'MK-A1', name: 'Refined Sugar Supply', counterparty: 'Kabras Sugar', status: 'Signed', folder: 'proc', audit: [], metadata: {},
        obligations: [{ id: 'ob-dep', desc: 'Deposit payment to Kabras', due: '2099-01-01', party: 'ours', status: 'open' }] },
      { id: 'MK-A2', contractNo: 'MK-A2', name: 'Raw Milk Collection', counterparty: 'Nandi Dairy', status: 'Draft', folder: 'proc', audit: [], metadata: {} },
    ], settings: {}, view: 'register' };   /* the editor stands over a contract, never the Board's own face */
    w.FOLDERS = { proc: { id: 'proc', name: 'Procurement' } };
    w.getContract = id => w.state.contracts.find(c => c.id === id) || null;
    w.contractRef = c => c.contractNo || c.id;
    w.currentUser = () => user; w.isAdmin = () => true;
    for (const f of ['vendor/minisearch-7.2.0.umd.js', 'js/views/homeboard.js', 'js/copilotacts.js', 'js/jambomap.js', 'js/draft.js', 'js/navmap.js']) w.eval(R(f));
    w.eval('intel.lenses=[]; intel.groups=null; intel.groupBy="folder"; intel.history=[];');
    const u = w.caLeavesFor('mark the deposit payment to Kabras done', 'editor');
    assert.ok(u, 'the editor lets go of the clause');
    assert.equal(u.nav && u.nav.k, 'duty');
    assert.equal(u.nav.oid, 'ob-dep');
    assert.equal(w.caLeavesFor('make this clause mutual', 'editor'), null, 'an ask about the clause still stays');
    assert.equal(w.caLeavesFor('change the deposit payment to Kabras to 30 days', 'editor'), null, 'an edit that names the duty\'s words stays');
    assert.equal(w.caLeavesFor('add that either party may request an audit', 'editor'), null, 'the word request alone stays');
  });
  test('J2: a clause named in an answer keeps its link; a door onto the whole contract is still the citation\'s', () => {
    const S = strip(R('server/server.js'));
    const fn = S.slice(S.indexOf('function copilotQuestionStays'), S.indexOf('const COPILOT_LIST_ASK_RE'));
    assert.ok(fn.length > 100, 'the rule is found');
    assert.doesNotMatch(fn, /d\.kind === 'clause'/, 'a clause door is never dropped');
    assert.match(fn, /d\.kind === 'contract'/, 'a contract door still is');
  });
  test('G6: Jambo names a contract before its number, the same words on both hosts', () => {
    const grab = s => (s.match(/const AI_GOVERNANCE_RULE ?= ?"([^"\\]|\\.)*"/) || [''])[0].replace(/^const AI_GOVERNANCE_RULE ?= ?/, '');
    const a = grab(R('js/ai.js')), b = grab(R('server/server.js'));
    assert.ok(a && a === b, 'one text, both hosts');
    assert.match(a, /name first and its number after/);
  });
});
