/* f1397 — USER TESTING, TESTS 2–4 (2 Dec 2026): the faults the owner asked fixed, and their four picks (#3 "Invite link
   only", #10 "Hide it", #13 "Jambo asks on upload"; #1 parked as P-55). AT THE PARENT every check below fails.
     #2  every password box tells the browser which password it holds (new-password / current-password)
     #3  Add member sends no password; the welcome carries a one-use link (7 days) where they set their own; where the
         mail did not go the ADMIN gets the link once; Resend makes a fresh one and the old one stops working
     #4  a password easy to guess is refused everywhere one is set ("12345678", "password", own name or email)
     #6  the new member's name and email boxes are not filled by the browser
     #7  the signing sentence follows the role picked, never the role the sheet opened with
     #9  an address nobody serves is a calm "Page not found", never Express's "Cannot GET"
     #10 the workspace's name is not given out before sign-in
     #11 an upload's dates are read beside their own words (never the earliest/latest date anywhere in the paper)
     #12 an end date with no start is kept only where it was read surely
     #13 the paper's parties are offered — "Which one is you?" — and the press sets our company and who pays whom
     #16 the paper's own checks read "Article IV … Article X" and stand on every Plan tab
     #19 a price rise at one side's word on N days' notice is read, and handed to Jambo's read as a fact
     #23 Jambo never says a contract out of sight "does not exist" (both hosts, one sentence)
   WHO MUST NOT: someone outside a workspace learns its name (#10); anyone but an admin is handed an invite link (#3,
   admin-only route); a Viewer answers "Which one is you?" (#13, mayActOn). */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { startHati, startScriptedAi, seedWorkspace } = require('./helpers');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const CORE = R('js/core.js'), ST = R('js/views/settings.js'), SRV = R('server/server.js'), MD = R('js/metadata.js'), PD = R('js/paperdesk.js'), AI = R('js/ai.js');

describe('f1397 #2 #6 #7 the Add member and password boxes', () => {
  test('#2 every password box says which password it holds', () => {
    for (const id of ['cp-current', 'cp-new', 'cp-again']) assert.match(CORE, new RegExp(`<input id="${id}" type="password" autocomplete="(?:new|current)-password"`), id);
    assert.match(CORE, /const AUTO=\{ 'li-pass':'current-password', 'li-email':'username', 'su-pass':'new-password', 'su-email':'username', 'rs-pass':'new-password' \};/);
    assert.match(ST, /<input id="tm-pass" type="password" autocomplete="new-password"/);
  });
  test('#6 the new member\'s name, title and email are never filled by the browser', () => {
    assert.match(ST, /\(id==='tm-email'\|\|id==='tm-name'\|\|id==='tm-title'\)\?' autocomplete="off" data-lpignore="true" data-1p-ignore="true"'/);
  });
  test('#7 the signing sentence reads the role picked', () => {
    const i = ST.indexOf("const picked=(document.querySelector('input[name=\"tm-role-r\"]:checked')||{}).value;");
    assert.ok(i > 0, 'the picked role is read');
    assert.match(ST.slice(i, i + 300), /const shown=\{ \.\.\.u, role: picked\|\|u\.role,/);
    assert.match(ST, /document\.querySelectorAll\('input\[name="tm-role-r"\]'\)\.forEach\(r=>r\.addEventListener\('change',paint\)\);/);
  });
});

describe('f1397 #4 a password easy to guess is refused', () => {
  const rule = new Function(SRV.slice(SRV.indexOf('const PW_MIN = 8;'), SRV.indexOf("app.post('/api/setup'")) + '\nreturn srvPasswordProblem;')();
  const who = { email: 'young.mbagaya@example.org', name: 'Young Mbagaya' };
  for (const p of ['12345678', 'password', 'Password1!', 'qwerty12', 'abcdefgh', 'aaaaaaaa', '87654321', 'young.mbagaya', 'short'])
    test(`"${p}" is refused`, () => assert.ok(rule(p, who)));
  for (const p of ['temporary-pass-1', 'correct horse battery', 'Tusker-Kiwi-2026'])
    test(`"${p}" is taken`, () => assert.equal(rule(p, who), null));
  test('every place a password is set asks the one rule', () => {
    assert.equal((SRV.match(/srvPasswordProblem\(/g) || []).length >= 6, true, 'setup, add, change, reset by link, an admin\'s temporary one');
    const I = R('js/i18n.js'); for (const k of ['srv_pw_easy', 'srv_pw_own', 'srv_pw_long']) assert.equal((I.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
  });
});

describe('f1397 #3 #9 #10 on a real server', () => {
  let h, W;
  before(async () => { h = await startHati(); W = await seedWorkspace(h); });
  after(async () => { await h.stop(); });
  test('#3 Add member with no password: the admin, mail not set up, is handed the link once; it sets their own password', async () => {
    const r = await W.admin.raw('/api/users', { method: 'POST', body: { name: 'Wanjiru Kamau', email: 'wanjiru@example.co.ke', role: 'legal' } });
    assert.equal(r.status, 200, r.text);
    assert.match(String(r.json.inviteLink || ''), /#reset=r_[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/, 'the link, where the mail did not go');
    const c = h.client('wanjiru');
    assert.notEqual((await c.raw('/api/login', { method: 'POST', body: { email: 'wanjiru@example.co.ke', password: 'temporary-pass-1' } })).status, 200, 'no password anybody knows');
    const token = r.json.inviteLink.split('#reset=')[1];
    assert.equal((await c.raw('/api/password/reset', { method: 'POST', body: { token, password: '12345678' } })).status, 400, 'the link refuses a weak password (#4)');
    assert.equal((await c.raw('/api/password/reset', { method: 'POST', body: { token, password: 'wanjiru-own-pass-9' } })).status, 200);
    assert.equal((await c.raw('/api/login', { method: 'POST', body: { email: 'wanjiru@example.co.ke', password: 'wanjiru-own-pass-9' } })).status, 200, 'she signs in with her own');
    assert.equal((await c.raw('/api/password/reset', { method: 'POST', body: { token, password: 'another-pass-77' } })).status, 400, 'one use');
  });
  test('#3 Resend makes a fresh link; the earlier one stops working', async () => {
    const r = await W.admin.json('/api/users', { method: 'POST', body: { name: 'Erik Lund', email: 'erik@example.co.ke', role: 'viewer' } });
    const first = r.inviteLink.split('#reset=')[1];
    const again = await W.admin.json('/api/users/' + r.user.id + '/invite', { method: 'POST', body: {} });
    assert.ok(again.inviteLink && again.inviteLink !== r.inviteLink);
    const c = h.client('erik');
    assert.equal((await c.raw('/api/password/reset', { method: 'POST', body: { token: first, password: 'erik-own-pass-9' } })).status, 400, 'the old link');
    assert.equal((await c.raw('/api/password/reset', { method: 'POST', body: { token: again.inviteLink.split('#reset=')[1], password: 'erik-own-pass-9' } })).status, 200);
  });
  test('#3 only an admin adds anyone (and so is handed a link)', async () => {
    assert.equal((await W.unrestricted.raw('/api/users', { method: 'POST', body: { name: 'X', email: 'x@example.co.ke', role: 'legal' } })).status, 403);
  });
  test('#4 your own change refuses an easy password', async () => {
    const r = await W.unrestricted.raw('/api/password/change', { method: 'POST', body: { current: 'their-own-pass-9', password: 'password1' } });
    assert.equal(r.status, 400); assert.match(r.json.error, /too easy to guess/);
  });
  test('#9 an address nobody serves: "Page not found", HaTi\'s words; an unknown /api path answers JSON', async () => {
    const r = await h.client('anon').raw('/signup');
    assert.equal(r.status, 404); assert.match(r.text, /Page not found/); assert.doesNotMatch(r.text, /Cannot GET/);
    const a = await h.client('anon').raw('/api/no-such-route');
    assert.equal(a.status, 404); assert.ok(a.json && a.json.error);
  });
  test('#10 the workspace\'s name is not said before sign-in, and is after', async () => {
    assert.equal((await h.client('anon2').raw('/api/status')).json.orgName, null);
    assert.ok((await W.admin.raw('/api/status')).json.orgName);
  });
});

describe('f1397 #11 #12 an upload\'s dates are read beside their own words', () => {
  const W = { window: {} }; W.window = W; vm.createContext(W);
  const a = MD.indexOf('const DATE_ANY'), b = MD.indexOf('// value: KES');
  const H = vm.runInContext(MD.slice(a, b).replace('function heuristicExtract(text){', 'function H(text){') + ' return m; }\nH;', W);
  test('#11 a paper with a later date that is no end: no end date is invented', () => {
    const m = H('This Agreement is entered into on 1 March 2025 between A and B. Notices: send by 15/06/2026. Schedule dated 31 December 2028.');
    assert.equal(m.effectiveDate, '2025-03-01'); assert.equal(m.expiryDate, undefined);
  });
  test('#11 an end the paper names is read', () => {
    const m = H('Effective from 2026-01-01 until 31st December, 2027.');
    assert.equal(m.effectiveDate, '2026-01-01'); assert.equal(m.expiryDate, '2027-12-31');
  });
  test('#11 a paper that names no start and no end gives neither', () => assert.deepEqual({ ...H('Signed at Nairobi, 4 April 2024.') }, {}));
  test('#12 an unsure end with no start is dropped by the one extractor', () => {
    assert.match(MD, /if\(meta && meta\.expiryDate && !meta\.effectiveDate && \(meta\.confidence\|\|\{\}\)\.expiryDate!=='high'\)\{\s*delete meta\.expiryDate;/);
  });
});

describe('f1397 #16 the paper\'s own checks', () => {
  const P = require('../js/precheck.js');
  test('Article IV to Article X is said, every missing one', () => {
    const t = ['ARTICLE I - DEFINITIONS', 'ARTICLE II: SCOPE', 'ARTICLE III TERM', 'ARTICLE IV PRICE', 'ARTICLE X GOVERNING LAW', 'ARTICLE XI NOTICES'].join('\n');
    assert.deepEqual(P.precheckGaps(t).map(g => g.n).join(','), 'V,VI,VII,VIII,IX');
  });
  test('a digit gap is still said; an address is still no clause', () => {
    assert.deepEqual(P.precheckGaps('1. A\n2. B\n3. C\n5. E').map(g => g.n).join(','), '4');
    assert.equal(P.precheckGaps('1. A\n2. B\n3. C\n12 Main Street').length, 0);
  });
  test('the checks stand on every Plan tab, not only before the first read', () => {
    assert.match(PD, /\$\{E\(T\('pd2_plan_none_s'\)\)\}<\/p>\$\{pd2PreChecksHtml\(c\)\}/);
    assert.match(PD, /T\('pd2_plan_you_asked', \{ ask \}\)\)\}<\/p>` : ''\}\$\{pd2PreChecksHtml\(c\)\}/);
  });
});

describe('f1397 #19 a price rise on notice', () => {
  const PR = require('../js/pricerise.js');
  const read = t => PR.priceRiseRead({ text: t, fields: {}, metadata: {} });
  test('"may increase its prices on thirty (30) days\' notice" is read, its notice kept, no dated duty made', () => {
    const r = read("7.2 AIT may increase its prices on thirty (30) days' written notice to the Customer.");
    assert.equal(r.kind, 'notice'); assert.equal(r.noticeDays, 30); assert.equal(r.sec, '7.2'); assert.equal(r.effective, null);
    assert.deepEqual(PR.priceRiseProposals({ text: "AIT may increase its prices on 30 days' notice.", fields: {}, metadata: {}, obligations: [] }).length, 0);
  });
  test('"by giving the Customer 30 days notice" too; a delivery address on notice is no price', () => {
    assert.equal(read('The Supplier may revise the Charges by giving the Customer 30 days notice.').kind, 'notice');
    assert.equal(read('The Customer may change the delivery address on 5 days notice.'), null);
  });
  describe('Jambo\'s read is handed it as a fact', () => {
    let ai, h, W;
    before(async () => { ai = await startScriptedAi(); h = await startHati({ ANTHROPIC_BASE_URL: ai.base }); W = await seedWorkspace(h); });
    after(async () => { await h.stop(); await ai.stop(); });
    test('the read\'s prompt names the clause before the contract text', async () => {
      ai.reset(); ai.script([{ type: 'tool_use', id: 'tu', name: 'break_down', input: { head: 'h', sub: 's', regions: [], points: [] } }]);
      await W.admin.raw('/api/ai/breakdown', { method: 'POST', body: { text: "1. Supply\n7.2 AIT may increase its prices on thirty (30) days' written notice to the Customer.\n8. Law" } });
      const sent = JSON.stringify(ai.calls[0] && ai.calls[0].body);
      assert.match(sent, /HaTi READ THIS OFF THE PAPER[\s\S]{0,200}§7\.2[\s\S]{0,300}a price rise one side may make on 30 days' notice/);
      assert.ok(sent.indexOf('HaTi READ THIS OFF THE PAPER') < sent.indexOf('CONTRACT:'), 'said before the contract text');
    });
  });
});

describe('f1397 #13 which party is us', () => {
  const PT = R('js/payterms.js');
  const W = new Function('window', 'state', PT.slice(PT.indexOf('const PAPER_ROLE_SUPPLIER'), PT.indexOf('Object.assign(window, {\n  PAY_STD_FALLBACK')) + '; return { paperPartiesOf, sideOfTheirRole, ourNamesKnown };');
  test('the paper\'s opening names the parties and their roles', () => {
    const K = W({}, {});
    const P = K.paperPartiesOf({ text: 'RAW MATERIAL SUPPLY AGREEMENT\nThis Agreement is made on 1 March 2025 between GULIZ LLC, a company incorporated in Turkey (the "Buyer") and SAINT-GOBAIN BYGGEVARER AS, of Oslo (the "Supplier"). WHEREAS' });
    assert.deepEqual(P.map(p => p.name + ':' + p.role).join('|'), 'GULIZ LLC:Buyer|SAINT-GOBAIN BYGGEVARER AS:Supplier');
    const Q = K.paperPartiesOf({ text: 'FRAMEWORK AGREEMENT\nBETWEEN:\n1. Maersk A/S, a company registered in Denmark ("Customer")\n2. nShift AB, Stockholm ("Provider")\nWHEREAS the parties' });
    assert.deepEqual(Q.map(p => p.name).join('|'), 'Maersk A/S|nShift AB');
  });
  test('their role says who pays whom', () => {
    const K = W({}, {});
    /* RE-POINTED 3 Dec 2026 (MK-527 fix 1, ONE stored meaning: the category is the OTHER company's kind) */
    assert.equal(K.sideOfTheirRole('Supplier'), 'supplier', 'they supply us: we pay them'); assert.equal(K.sideOfTheirRole('Buyer'), 'customer', 'they buy from us: they pay us'); assert.equal(K.sideOfTheirRole('Party'), '');
  });
  test('a name already ours on another contract is remembered', () => {
    const K = W({ FIRST_PARTY: 'Young' }, { contracts: [{ party: 'GULIZ LLC' }, { party: '' }] });
    const st = { contracts: [{ party: 'GULIZ LLC' }] };
    const K2 = new Function('window', 'state', PT.slice(PT.indexOf('const PAPER_ROLE_SUPPLIER'), PT.indexOf('Object.assign(window, {\n  PAY_STD_FALLBACK')) + '; return { ourNamesKnown };')({ state: st, FIRST_PARTY: 'Young' }, st);
    assert.ok(K2.ourNamesKnown().has('guliz llc')); assert.ok(K2.ourNamesKnown().has('young')); void K;
  });
  test('the press writes our company, the other side and who pays whom; a Viewer is refused; nothing writes on drawing', () => {
    const fn = name => { const i = PD.indexOf('function ' + name + '('); return PD.slice(i, PD.indexOf('\n}\n', i) + 2); };
    const c = { id: 'MK-514', counterparty: '', metadata: {} }, said = [];
    /* the record is written by ONE writer beside the form's record writer (js/templateform.js whoIsUsSet, fresh-eyes check 3 Dec 2026; not on the
       payment-terms reading, which writes nothing, f267):
       the desk's press asks the seat, then hands the write to it */
    const TFS = R('js/templateform.js'), wi = TFS.indexOf('function whoIsUsSet('), writerSrc = TFS.slice(wi, TFS.indexOf('\n}\n', wi) + 2);
    const writer = (parties, side, log, save) => new Function('paperPartiesOf', 'sideOfTheirRole', 'todayStr', 'logAudit', 'persist', writerSrc + '\nreturn whoIsUsSet;')(parties, side, () => 'today', log, save);
    const set = new Function('window', 'getContract', 'mayActOn', 'toast', '_pdT', 'pdGlanceRepaint', 'renderIntelDock',
      fn('pd2WhoIsUsSet') + '\nreturn pd2WhoIsUsSet;')({ whoIsUsSet: writer(() => [{ name: 'GULIZ LLC', role: 'Buyer' }, { name: 'SAINT-GOBAIN AS', role: 'Supplier' }],
      r => /supplier/i.test(r) ? 'supplier' : /buyer/i.test(r) ? 'customer' : '', (x, a, d) => said.push(d), () => said.push('saved')) }, () => c, () => true, () => {}, k => k, () => {}, () => {});
    assert.equal(set('MK-514', 0), true);
    assert.deepEqual({ party: c.party, cp: c.counterparty, cat: c.metadata.category }, { party: 'GULIZ LLC', cp: 'SAINT-GOBAIN AS', cat: 'supplier' });
    assert.ok(said.includes('saved') && said.some(x => /GULIZ LLC/.test(String(x))), 'saved, with a trail line');
    const v = { id: 'MK-9', metadata: {} };
    const viewer = new Function('window', 'getContract', 'mayActOn', 'toast', '_pdT', 'pdGlanceRepaint', 'renderIntelDock',
      fn('pd2WhoIsUsSet') + '\nreturn pd2WhoIsUsSet;')({ whoIsUsSet: writer(() => [{ name: 'A', role: '' }, { name: 'B', role: '' }], () => '', () => {}, () => {}) }, () => v, () => false, () => {}, k => k, () => {}, () => {});
    assert.equal(viewer('MK-9', 0), false); assert.equal(v.party, undefined);
    assert.doesNotMatch(fn('pd2WhoIsUsHtml'), /persist\(|logAudit\(/, 'drawing writes nothing');
    assert.doesNotMatch(fn('pd2WhoIsUsSet'), /persist\(|logAudit\(/, 'the desk hands the write to its writer');
  });
  test('asked before the first read and where the read had no side', () => {
    assert.match(PD, /\$\{E\(T\('pd2_ro_before_s'\)\)\}<\/p>\$\{pd2WhoIsUsHtml\(c\)\}/);
    assert.match(PD, /E\(_pdT\('pd2_fd_side_moved'\)\) : door\}<\/p>\$\{pd2WhoIsUsHtml\(c\)\}`;/);
    const I = R('js/i18n.js'); for (const k of ['pd2_us_q', 'pd2_us_known', 'pd2_us_done', 'pd2_us_done_side']) assert.equal((I.match(new RegExp('\\b' + k + ':', 'g')) || []).length, 2, k);
  });
});

describe('f1397 #23 a contract out of sight is not said to be missing', () => {
  test('one sentence, both hosts, on every not-found contract answer', () => {
    const say = s => (s.match(/(?:COPILOT_NOT_SEEN|AI_NOT_SEEN) ?= ?'([^']+)'/) || [])[1];
    assert.ok(say(SRV)); assert.equal(say(SRV), say(AI));
    assert.match(say(SRV), /in the folders this person can see/);
    assert.equal((SRV.match(/found: false, note: COPILOT_NOT_SEEN/g) || []).length, 4);
    assert.ok((AI.match(/found:false,? ?note:AI_NOT_SEEN/g) || []).length >= 4);
  });
});
