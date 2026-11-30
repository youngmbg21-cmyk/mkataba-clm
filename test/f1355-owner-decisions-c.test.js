/* f1355 — THE OWNER'S DECISIONS, 30 Nov 2026, BATCH C (survey answers, built on auto pilot)
 *
 *   (3) THE DETAILS FORM QUOTES THE PERSON'S OWN WORDS: under each box Jambo filled from the sentence, his quote of
 *       what they said (POST /api/ai/fill keeps it since PR #1127, Deep Check R21-F2) as a short grey quote, in place
 *       of "✓ Jambo: from your note"; a quote that is not a piece of what they said is never shown as theirs.
 *   (6) THE DESK'S "READING" NOTICE ONLY WHILE THE DESK RULE IS ON — on the computer (deskNoticeHtml) and the phone
 *       (mDeskNoticeHtml); the phone asks the SEAT as the computer does (a named reviewer is not told to ask to join).
 *       f166 re-pointed to the rule.
 *   (7) THE PHONE'S HOME SHOWS NEEDS-YOU WORK ABOUT NO ONE CONTRACT TOO (a note falling due, a request, the company's
 *       row, a look change to approve, the week ahead), read-only: no button, no door, "Open on the computer". The
 *       walls are the one desk's (ndRead): a Viewer is shown only their own note, never the company's row, a piece
 *       Jambo prepared or a look change.
 * Every test below is red on origin/main 4f0c531a0.
 */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const { buildWorld } = require('./world');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const I18N = read('js/i18n.js');
const twice = k => I18N.split('\n    ' + k + ':').length - 1;

/* ---------------------------------------------------------------- (3) */
function formStage(){
  const dom = new JSDOM(`<!doctype html><html><body><div data-pd-mid="form:MK-1"><table id="pd-og" class="is-form"><tbody>
      <tr class="pd-fm-row" data-pd-og-row="effDate" data-pd2-owed="1"><td class="pd-og-f"><b>Start day</b></td><td class="pd-og-v"><input type="date" hidden><span class="dp-face">the dressed date</span></td></tr>
      <tr class="pd-fm-row" data-pd-og-row="goods" data-pd2-owed="1"><td class="pd-og-f"><b>Goods</b></td><td class="pd-og-v"><input type="text"></td></tr>
      <tr class="pd-fm-row" data-pd-og-kind="signer" data-pd2-owed="1"><td class="pd-og-f"><b>Their signer</b></td><td class="pd-og-v"><span class="pd-og-ml">Name</span><div class="pd-og-sb"><input type="text" data-pd-og-sg="tname"></div><span class="pd-og-ml">Email</span><input type="email" data-pd-og-sg="temail"></td></tr>
    </tbody></table></div></body></html>`, { runScripts: 'outside-only', url: 'https://hati.test/' });
  const w = dom.window;
  if (!w.CSS) w.CSS = { escape: x => String(x) };
  const src = read('js/paperdesk.js');
  const fn = name => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' stands'); return src.slice(i, src.indexOf('\n}\n', i) + 3); };
  const has = src.indexOf('function pd2FormQuoteOf(') >= 0;
  w.eval(`const _pdT = (k, p) => k + (p ? ' ' + JSON.stringify(p) : '');\n`
    + (has ? 'const PD2_FM_QUOTE_MAX = 80;\n' + fn('pd2FormQuoteOf') : '') + (src.indexOf('function pd2FormBySlot(') >= 0 ? fn('pd2FormBySlot') : '') + fn('pd2FormPut')
    + '\nwindow.pd2FormPut = pd2FormPut;' + (has ? ' window.pd2FormQuoteOf = pd2FormQuoteOf;' : ''));
  return w;
}
describe('f1355 (3) the Details form quotes the words Jambo read each answer from', () => {
  const SAID = 'Starts 1 Dec 2026, it is refined sugar from the Mumias mill';
  test('3a pd2FormAsk keeps the route\'s quote on each answer, checked against what was said', () => {
    const src = read('js/paperdesk.js');
    const ask = src.slice(src.indexOf('async function pd2FormAsk('), src.indexOf('\n}\n', src.indexOf('async function pd2FormAsk(')));
    assert.match(ask, /quote: pd2FormQuoteOf\(f\.quote, text\)/);
  });
  test('3b a quote of theirs is drawn grey under the box, not "from your note"', () => {
    const w = formStage();
    assert.equal(typeof w.pd2FormQuoteOf, 'function', 'the one reading of a quote');
    w.pd2FormPut({ key: 'goods', value: 'refined sugar', quote: w.pd2FormQuoteOf('refined sugar', SAID) });
    const by = w.document.querySelector('tr[data-pd-og-row="goods"] .pd2-fm-by');
    assert.ok(by, 'something is said under the box');
    assert.ok(by.classList.contains('is-quote'));
    assert.equal(by.textContent, 'pd2_fmj_quote {"q":"refined sugar"}');
    assert.ok(!/pd2_fmj_by/.test(by.textContent));
  });
  test('3c words that are not theirs are never shown as theirs; no quote keeps "✓ Jambo: from your note"', () => {
    const w = formStage();
    assert.equal(w.pd2FormQuoteOf('cane sugar from Kisumu', SAID), '', 'not a piece of what was said');
    assert.equal(w.pd2FormQuoteOf('', SAID), '');
    assert.equal(w.pd2FormQuoteOf('REFINED   sugar', SAID), 'REFINED sugar', 'case and spacing are not a difference');
    w.pd2FormPut({ key: 'effDate', value: '2026-12-01', quote: '' });
    const by = w.document.querySelector('tr[data-pd-og-row="effDate"] .pd2-fm-by');
    assert.ok(by && !by.classList.contains('is-quote'));
    assert.match(by.textContent, /^✓ pd2_fmj_by$/);
    assert.ok(by.previousElementSibling.classList.contains('dp-face'), 'under the box as it is drawn (a dressed date), never above it');
  });
  test('3f a signer\'s row holds two boxes: each says its own words, right under it', () => {
    const said = 'Their signer is Lars Berg, lars@nordfrakt.se';
    const w = formStage();
    w.pd2FormPut({ key: 'signer:name', value: 'Lars Berg', quote: w.pd2FormQuoteOf('Lars Berg', said) });
    w.pd2FormPut({ key: 'signer:email', value: 'lars@nordfrakt.se', quote: w.pd2FormQuoteOf('lars@nordfrakt.se', said) });
    const bys = [...w.document.querySelectorAll('tr[data-pd-og-kind="signer"] .pd2-fm-by')];
    assert.equal(bys.length, 2, 'one line under each box');
    assert.ok(bys[0].previousElementSibling.classList.contains('pd-og-sb'), 'the name\'s words under the name box');
    assert.match(bys[0].textContent, /Lars Berg/);
    assert.equal(bys[1].previousElementSibling.getAttribute('data-pd-og-sg'), 'temail', 'the email\'s under the email box');
    assert.match(bys[1].textContent, /lars@nordfrakt\.se/);
  });
  test('3d a long quote is cut short with …', () => {
    const w = formStage();
    const long = 'the goods are refined white sugar in fifty kilogram bags delivered weekly to the Nairobi depot on pallets';
    const q = w.pd2FormQuoteOf(long, 'so ' + long + '.');
    assert.ok(q.length <= 80 && q.endsWith('…'), q);
  });
  test('3e both books carry the quote, and its grey is a token', () => {
    assert.equal(twice('pd2_fmj_quote'), 2, 'English and Swedish');
    assert.match(read('index.html'), /\.pd2-fm-by\.is-quote\{color:var\(--color-neutral-400\)/);
  });
});

/* ---------------------------------------------------------------- (6) */
const BODY = '<h1>Cane Supply Agreement</h1><h2>Clause 4 · Payment Terms</h2><p>Undisputed invoices are payable within thirty (30) days.</p>'
  + '<h2>Clause 6 · Liability</h2><p>Liability is capped at the fees paid.</p>';
const ME  = { id: 'u_wanjiru', name: 'Wanjiru Kamau', role: 'legal', email: 'wanjiru@x.co.ke' };
const DAN = { id: 'u_dan', name: 'Daniel Kiptoo', role: 'legal', email: 'daniel@x.co.ke' };
const ALL = [ME, DAN];
function deskWorld(user, on){
  const w = buildWorld({ user });
  w.win.state = { settings: on == null ? {} : { deskRule: { on } }, contracts: [], activeId: 'MK-D9' };
  w.win.getUsers = () => ALL; w.win.userById = id => ALL.find(u => u.id === id) || null;
  w.win.saveSettings = () => {}; w.win.canAccessFolder = () => true;
  return w;
}
async function deskContract(){
  const { win } = deskWorld(ME, false);
  const c = { id: 'MK-D9', name: 'Cane Supply', counterparty: 'Nordfrakt AB', template: 'WH', status: 'Under Review', folder: 'dist',
    fields: {}, metadata: {}, audit: [], rounds: [], versions: [], signatures: [], comments: [], value: 1, redlineText: BODY, format: 'rich' };
  const cl = win.negoClauseList(c).find(x => String(x.num) === '4');
  await win.negoEditClause(c, cl.clauseId, '<p>Undisputed invoices are payable within forty-five (45) days.</p>', { side: 'owner', summary: 'ours' });
  assert.ok(win.deskIsOpen(c), 'a desk is claimed');
  return c;
}
describe('f1355 (6) the desk\'s Reading notice speaks only while the desk rule is on', () => {
  test('6a the computer: rule off (and unset) no band for a reader; on, the band with Ask to join', async () => {
    const c = await deskContract();
    assert.equal(deskWorld(DAN, false).win.deskNoticeHtml(c, {}), '', 'rule off');
    assert.equal(deskWorld(DAN, null).win.deskNoticeHtml(c, {}), '', 'rule never set (off by default)');
    assert.match(deskWorld(DAN, true).win.deskNoticeHtml(c, {}), /data-dk-join/, 'rule on');
  });
  test('6b the phone: the same — no amber Reading notice while the rule is off', async () => {
    const c = await deskContract();
    const phone = on => { const w = deskWorld(DAN, on).win;
      if (!w.matchMedia) w.matchMedia = () => ({ matches: true });
      w.eval(read('js/mobile.js')); w.eval(read('js/mobile-contract.js')); return w.mDeskNoticeHtml(c); };
    assert.equal(phone(false), '', 'rule off');
    assert.match(phone(true), /data-dk-join/, 'rule on');
  });
  test('6c the phone asks the seat, as the computer does: a named reviewer is not told to ask to join', () => {
    const src = read('js/mobile-contract.js');
    const fn = src.slice(src.indexOf('function mDeskNoticeHtml('), src.indexOf('\n}\n', src.indexOf('function mDeskNoticeHtml(')));
    assert.match(fn, /deskEnforced\(\)/);
    assert.match(fn, /deskHasSeat\(c\)/);
    assert.ok(!/deskIsMember\(c\)\) return/.test(fn));
  });
});

/* ---------------------------------------------------------------- (7) */
function phoneHome(me, feed){
  const dom = new JSDOM('<!doctype html><html><body><div id="m-root"></div></body></html>', { runScripts: 'outside-only', url: 'https://hati.test/' });
  const w = dom.window;
  Object.assign(w, {
    state: { contracts: [], settings: {} },
    i18t: (k, p) => k + (p ? ' ' + JSON.stringify(p) : ''), i18tn: (k, n, p) => k + ' ' + JSON.stringify(p || { n }),
    langLocale: () => 'en-GB', jxLocale: () => 'en-GB', todayISO: () => '2026-11-30',
    getContract: () => null, currentUser: () => me, canEdit: () => me.role !== 'viewer',
    matchMedia: () => ({ matches: true }), newLookOn: () => true,
  });
  for (const f of ['js/views/counter.js', 'js/mobile.js', 'js/mobile-contract.js', 'js/mobile-screens.js']) w.eval(read(f));
  Object.assign(w, {
    cnNeeds: () => [], watchesFired: () => [], watchHitsUnseen: () => [], hbSetupLeft: () => 0,
    mineNotesDue: () => [{ id: 'n1', title: 'Call Naivas about the price list', reviewBy: '2026-11-30' }],
    /* the walls under test are ndRead's own (ndPieces, ndAlerts) and each source's (intake, Settings): these stand in
       for those sources as each answers a person of this role */
    intakeAlertRows: () => me.role === 'viewer' ? [] : [{ id: 'rq1', title: 'NDA for Kettle & Co', by: { id: 'u9', name: 'Sara Ali' }, createdAt: '2026-11-29T08:00:00Z' }],
    stNeedsAll: () => me.role === 'admin' ? [{ key: 'ask:1', text: 'Grace asks for the Export stream', plain: 'Grace asks for the Export stream' }] : [],
    buildAlerts: () => [{ kind: 'look-wait', text: 'A contract-look change waits for your yes' }],
    AG_KEYS: ['week'], agentsData: () => ({ agents: { week: { ready: [{ key: 'week:2026-48', kind: 'week', agent: 'week', days: 0 }] } } }),
    agPieceTitle: () => 'The week ahead', agPieceLine: () => '3 dates · 2 duties', agCardParts: () => ({ sum: '3 dates · 2 duties' }),
    ...(feed || {}),
  });
  return { w, html: w.mHomeNlHtml() };
}
describe('f1355 (7) the phone\'s Home shows Needs-you work about no one contract, read-only', () => {
  const ADMIN = { id: 'u1', name: 'Amina Otieno', role: 'admin' };
  const VIEWER = { id: 'u2', name: 'Peter Njoroge', role: 'viewer' };
  test('7a an admin is shown the note, the request, the company row, the look change and the week ahead', () => {
    const { html } = phoneHome(ADMIN);
    for (const [what, re] of [['note due', /cn_need_note/], ['request', /cn_need_request/], ['company row', /cn_company_where/],
      ['look change', /A contract-look change waits for your yes/], ['week ahead', /The week ahead/]])
      assert.match(html, re, what + ' is drawn');
    const ro = (html.match(/data-m-nl-ro=/g) || []).length;
    assert.equal(ro, 5, 'five read-only rows');
    assert.match(html, /m-nl-say">Cn2_s_you \{"n":5\}/, 'the sentence counts the five rows drawn');
  });
  test('7b a row the phone cannot act on is no button and has no door; it says Open on the computer', () => {
    const { w, html } = phoneHome(ADMIN);
    const doc = new w.DOMParser().parseFromString(html, 'text/html');
    const rows = [...doc.querySelectorAll('[data-m-nl-ro]')];
    assert.ok(rows.length >= 1);
    for (const r of rows){
      assert.equal(r.tagName, 'DIV', 'not a button');
      assert.equal(r.querySelector('button, a, [data-m-open], [data-m-act]'), null, 'nothing to press');
      assert.equal(r.querySelector('.m-nl-act').textContent, 'm_nl_on_computer');
    }
    assert.equal(twice('m_nl_on_computer'), 2, 'both books');
  });
  test('7c a Viewer is shown only their own note — no request, company row, piece or look change', () => {
    const { html } = phoneHome(VIEWER);
    assert.match(html, /cn_need_note/, 'their own note, theirs to act on');
    for (const re of [/cn_need_request/, /cn_company_where/, /contract-look change/, /The week ahead/]) assert.ok(!re.test(html), String(re));
    assert.equal((html.match(/data-m-nl-ro=/g) || []).length, 1);
  });
  test('7d a member who is not an admin is not shown the company row', () => {
    const { html } = phoneHome({ id: 'u3', name: 'Grace', role: 'legal' });
    assert.ok(!/cn_company_where/.test(html));
  });
  test('7e the 14px floor: the read-only act word is the row act\'s size, grey, no link', () => {
    const css = read('index.html');
    assert.match(css, /#m-root \.m-nl-act\{[^}]*font-size:15px/);
    assert.match(css, /#m-root \.m-nl-act\.is-ro\{color:var\(--color-neutral-400\);text-decoration:none;/);
  });
});
