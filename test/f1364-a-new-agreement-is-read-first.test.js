'use strict';
/* f1364 — A NEW AGREEMENT IS READ BEFORE ANYTHING MOVES (owner, 1 Dec 2026: "when I am drafting a new agreement, I
   should never get to negotiate or the negotiate ball should never be black before the read is completed. I land, the
   main black button should immediately ask me to read then follow the reading process. Never skip a process" — then
   "both, wait, new ones only" and "go").
   (1) ONE reading, contractReadOwed: a contract marked readFirst owes its read until a read brings something back; a run
       that read nothing is not a read; never on their page, a signed or archived paper; an old contract owes nothing
   (2) every negotiate door is shut by negoMayStart with the reason, and the funnel files no change
   (3) the Dossier stands at Read: nothing after it lit, a press never steps past it, the black button opens the
       reading's first step (Plan), says when Jambo is reading, and says Try again when the read brought nothing
   (4) the Send screen and the server: nothing goes out, no change is saved, while the stored record owes its read
   AT THE PARENT every test here fails. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildWorld, supplyContract } = require('./world');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function world(){
  const w = buildWorld({ negotiationView: true, contractView: true, triage: true });
  const W = w.win;
  W.currentUser = () => ({ id: 'u1', name: 'Amina Otieno', role: 'admin' }); W.canEdit = () => true; W.isAdmin = () => true;
  W.newLookOn = () => true;
  if (typeof W.dossierOf !== 'function') try { W.eval(read('js/paperdesk.js')); } catch (e){ W._pdErr = String(e && e.message || e); }
  return W;
}
const fresh = (W, over) => { const c = supplyContract(Object.assign({ id: 'MK-NEW', status: 'Draft', readFirst: true }, over || {}));
  W.state = Object.assign({}, W.state, { contracts: [c], activeId: c.id }); W.getContract = id => (String(id) === c.id ? c : null); return c; };
const readOk = c => { c.triage = { at: '2026-12-01T10:00:00Z', steps: { brief: { ok: true } } }; };

describe('f1364 a new agreement is read first', () => {
  test('(1) one reading: owed until a read brings something back; never on their page, signed or old', () => {
    const W = world();
    assert.equal(typeof W.contractReadOwed, 'function', 'published');
    const c = fresh(W);
    assert.equal(W.contractReadOwed(c), true, 'a new agreement owes its read');
    c.triage = { at: '2026-12-01T10:00:00Z', steps: { brief: { ok: false } } };
    assert.equal(W.contractReadOwed(c), true, 'a run that read nothing is not a read: it waits');
    c._triaging = true; c.triage.steps.brief.ok = true;
    assert.equal(W.contractReadOwed(c), true, 'still reading is not read');
    delete c._triaging;
    assert.equal(W.contractReadOwed(c), false, 'a read that answered');
    const d = fresh(W); d.breakdown = { ok: true, points: [] };
    assert.equal(W.contractReadOwed(d), false, 'or the clause read');
    assert.equal(W.contractReadOwed(fresh(W, { readFirst: false })), false, 'an old contract owes nothing (new ones only)');
    assert.equal(W.contractReadOwed(fresh(W, { status: 'Signed' })), false, 'a signed paper is never held');
    assert.equal(W.contractReadOwed(fresh(W, { archived: true })), false);
    W.PORTAL_MODE = true; assert.equal(W.contractReadOwed(fresh(W)), false, 'never on their page'); W.PORTAL_MODE = false;
  });

  test('(2) every negotiate door is shut with the reason, and the funnel files nothing', async () => {
    const W = world();
    const c = fresh(W);
    const r = W.negoMayStart(c);
    assert.equal(r.ok, false); assert.equal(r.why, 'unread');
    assert.match(W.negoMayStartLine(c), /Jambo reads a new agreement first/);
    assert.equal(W.openRedlineWorkbench(c.id), false, 'the one funnel onto the page refuses');
    const cl = W.negoClauseList(c)[0];
    const before = (c.changes || []).length;
    const ch = await W.negoEditClause(c, cl.clauseId, '<p>Changed words for the test.</p>', { side: 'owner', quiet: true });
    assert.equal(ch, null, 'no change filed');
    assert.equal((c.changes || []).length, before);
    readOk(c);
    assert.equal(W.negoMayStart(c).ok, true, 'once read, the doors open');
  });

  test('(3) the Dossier stands at Read: nothing after it lit; the black button reads first', () => {
    const W = world();
    assert.equal(typeof W.dossierOf, 'function', 'the Dossier is on this stage ' + (W._pdErr || ''));
    const c = fresh(W);
    /* RE-POINTED 2 Dec 2026 (f1403, owner: "Arrive → Fill → Read → Negotiate → Sign → Live"): a new paper with details
       owed stands at Fill first, Read after it; once nothing is owed it stands at Read, nothing after it lit */
    const D0 = W.dossierOf(c);
    if (D0.now === 'fill') assert.equal(D0.stages.find(s => s.k === 'read').state, 'later', 'Read waits for Fill');
    const realDetails = W.detailsOf; W.detailsOf = () => ({ items: [] });
    const D = W.dossierOf(c);
    assert.equal(D.now, 'read', 'the stage we are in is Read');
    const st = k => D.stages.find(s => s.k === k);
    for (const k of ['nego', 'sign', 'live']) assert.equal(st(k).state, 'later', k + ' is not lit');
    assert.equal(st('read').state, 'now');
    W.dossierFocusOf && assert.equal(W.dossierFocusOf(D), 'read', 'a press never steps past it');
    const N = W.dossierNextOf(c, D, 'nego');
    assert.equal(N.btns.length, 1, 'one button');
    assert.match(N.btns[0].attr, /data-pd-glance-tab="plan"|data-pd-ds-read/, 'it opens the reading');
    c._triaging = true;
    const busy = W.dossierNextOf(c, W.dossierOf(c), 'read');
    assert.equal(busy.btns.length, 0, 'while Jambo reads, nothing to press');
    delete c._triaging; c.triage = { at: '2026-12-01T10:00:00Z', steps: {} };
    const failed = W.dossierNextOf(c, W.dossierOf(c), 'read');
    assert.match(failed.head, /could not read it yet/, 'a read that brought nothing says so');
    assert.equal(failed.btns[0].word, W.i18t('dos_go_read_again'));
    readOk(c);
    assert.notEqual(W.dossierOf(c).now, 'read', 'once read, the contract moves on');
    W.detailsOf = realDetails;
  });

  test('(4) the Send screen waits, and the server refuses a change or a send while the stored record owes its read', () => {
    const core = read('js/core.js');
    assert.match(core, /if\(opts\.purpose!=='colleague' && typeof window\.contractReadOwed==='function' && window\.contractReadOwed\(c\)\)\{\s*toast\(i18t\('sh_unread'\)/, 'every send door opens here, and waits');
    const srv = read('server/server.js');
    assert.match(srv, /if \(prev && srvReadOwed\(prev\) && !c\.readFirst\) c\.readFirst = true;\s*if \(prev && srvReadOwed\(prev\) && srvReadOwed\(c\)\) \{[\s\S]{0,400}if \(added\.length\) return res\.status\(409\)/, 'no new change saved (unless the same save carries the read); the stored mark is never dropped by a save (fresh-eyes check, 3 Dec 2026)');
    assert.match(srv, /if \(srvReadOwed\(srvStoredContract\(shareId\)\)\) return res\.status\(409\)/, 'nothing sent');
    /* and the other doors that would step past the read: the paper line's Share (grey, with why — never the black one),
       the links under Jambo's panel (Fill in, Redline, Share), the one Fill in door, and Jambo's first words on a draft */
    const ig = read('js/views/intelligence.js');
    assert.match(ig, /const unreadNow=!!\(window\.contractReadOwed&&contractReadOwed\(c\)\);[\s\S]{0,300}\?`<button type="button" id="ws-share" class="ui-btn ui-btn-sm" aria-disabled="true" data-rg-held title="\$\{igEsc\(i18t\('sh_unread'\)\)\}"/, 'Share grey on the paper line');
    assert.match(read('js/views/contract.js'), /contractReadOwed\(c\)\)\s*\?`<button id="ws-share" class="ui-btn" aria-disabled="true" data-rg-held/, 'and on the older page (re-pointed 3 Dec 2026: grey and pressable, its press says why with Read now)');
    assert.match(read('js/copilotacts.js'), /function caChipShut\(c, k\)\{[\s\S]{0,900}CA_ACT_CHIPS\.includes\(k\) && k !== 'fill' && k !== 'signer' && typeof window\.contractReadOwed === 'function' && window\.contractReadOwed\(c\)\) return true;/, 'the contract\'s chips that act step aside — but Fill in and Who signs come BEFORE the read (owner, 2 Dec 2026)');
    assert.match(read('js/components.js'), /if \(d === 'redline' \|\| d === 'share'\) try \{[\s\S]{0,260}contractReadOwed\(c\)\) return _jbT/, 'the links line greys Redline and Share, with why; Fill in comes first');
    assert.doesNotMatch(read('js/paperdesk.js'), /pd2_fill_unread/, 'Fill in opens while Jambo reads: Arrive → Fill → Read (owner, 2 Dec 2026; fresh-eyes check, 3 Dec 2026)');
    assert.match(read('js/triage.js'), /if \(contractReadOwed\(c\)\) return \[[\s\S]{0,300}choices: \[\{ label: _frT\('dos_go_read'\), fr: 'read', cid, lead: true \}\]/, 'Jambo\'s first words offer the read alone');
    for (const k of ['ng_start_unread', 'dos_nx_reading', 'dos_nx_reading_sub', 'dos_nx_read_failed', 'dos_nx_read_failed_sub', 'dos_go_read_again', 'sh_unread', 'fr_draft_read_first'])
      assert.equal((read('js/i18n.js').match(new RegExp('\\n    ' + k + ': ', 'g')) || []).length, 2, k + ' in both books');
  });
});

describe('f1364 (5) the server is the wall', () => {
  const H = require('./helpers');
  let h, Wk;
  before(async () => { h = await H.startHati(); Wk = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { if (h) await h.stop(); });
  test('a change saved on a new agreement not read yet is refused; once read it saves; a send is refused', async () => {
    const id = 'MK-A2';
    const put = async c => Wk.admin.raw('/api/contracts/' + id, { method: 'PUT', body: { contract: c, baseVersion: c._v } });
    let cur = await Wk.admin.json('/api/contracts/' + id);
    const marked = Object.assign({}, cur, { readFirst: true, status: 'Draft' }); delete marked.triage; delete marked.breakdown;
    let r = await put(marked); assert.ok(r.status < 300, 'marked readFirst: ' + r.status + ' ' + r.text.slice(0, 200));
    cur = await Wk.admin.json('/api/contracts/' + id);
    const ch = { id: 'chg-test-1', clauseId: 'x', changeType: 'modify', status: 'pending', side: 'owner', round: 1 };
    r = await put(Object.assign({}, cur, { changes: (cur.changes || []).concat([ch]) }));
    assert.equal(r.status, 409, 'refused: ' + r.text.slice(0, 200));
    assert.match(r.text, /has not read yet/);
    const send = await Wk.admin.raw('/api/shares', { method: 'POST', body: { payload: { kind: 'hati-share', contract: { id } }, recipient: 'them@example.com', channel: 'email' } });
    assert.equal(send.status, 409, 'nothing goes out: ' + send.text.slice(0, 200));
    /* THE READ AND THE FIRST CHANGE IN ONE SAVE (2 Dec 2026, measured in every-door-lands-on-home-verify: the browser
       gathers its saves, so they arrive together): accepted, and the read is kept */
    r = await put(Object.assign({}, cur, { changes: (cur.changes || []).concat([ch]), triage: { at: '2026-12-01T10:00:00Z', steps: { risk: { ok: true, open: 0 } } }, scan: { findings: [] } }));
    assert.ok(r.status < 300, 'the read and the change saved together: ' + r.text.slice(0, 200));
    cur = await Wk.admin.json('/api/contracts/' + id);
    assert.ok(cur.triage && cur.scan && (cur.changes || []).some(x => x.id === ch.id), 'both kept');
    cur.changes = (cur.changes || []).filter(x => x.id !== ch.id); r = await put(cur); assert.ok(r.status < 300, 'back to no change: ' + r.text.slice(0, 200));
    cur = await Wk.admin.json('/api/contracts/' + id);
    r = await put(Object.assign({}, cur, { triage: { at: '2026-12-01T10:00:00Z', steps: { brief: { ok: true } } } }));
    assert.ok(r.status < 300, 'the read saved');
    cur = await Wk.admin.json('/api/contracts/' + id);
    r = await put(Object.assign({}, cur, { changes: (cur.changes || []).concat([ch]) }));
    assert.notEqual(r.status, 409, 'once read, the wall stands aside: ' + r.text.slice(0, 200));
  });
});
