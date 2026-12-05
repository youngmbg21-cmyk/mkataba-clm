/* f1421 — THE TWELVE FIXES TO A CONTRACT FROM NOTHING (owner, 3 Dec 2026, MK-527: "Who pays is reversed … Clauses that
   don't fit the contract type"). Each fix is checked where it acts, and fails without it.
    1 WHO PAYS: ONE stored meaning — the category names the OTHER company's kind ('supplier' = they supply us = WE PAY
      THEM); "we pay / we buy / our supplier" read off the words; words and the paper's own side disagreeing is ASKED.
    2 NO OTHER CONTRACT'S WORDS: no example role word ("Pool Operator") in any instruction to the writer.
    3 [BRACKETS] ARE FIELDS: read by one reader (both hosts); Apply and Make them fields turn them into fields; the
      Builder's check blocks Publish while any is left, and the SERVER refuses them too.
    4 THE FACTS FILL THEIR FIELDS: every fact finds its matching field, and a missing one is made.
    5 A CHANGE THAT NAMES ITS SECTIONS CHANGES ONLY THOSE: "Fix Fees and Service Levels, use Customer not Buyer" — the
      swap through the paper, only those two sections written, no "keep or rewrite" asked.
    6 A CHOSEN TEMPLATE STAYS CHOSEN: "from scratch" in the words never loops back to Create a template.
    7 LIBRARY CLAUSES TAKE THIS PAPER'S PARTY NAMES; the check flags mixed names (never "Season Fee").
    8 ONE NAMER: "Snow Clearing Services Agreement", never "Contract :" nor the instruction.
    9 THE TITLE: a title owes no wording.
   10 NO ANSWER PICKED FOR YOU: an answer only chooses; Next waits for one; a press as a question is drawn is not read.
   11 THE DROPDOWN: placed where it fits whole, never over its own box.
   12 THE PLAYBOOK BY THE KIND OF DEAL: a services agreement gets no Quality & rejection.
   WHO MUST NOT: a Viewer and anyone without the new-paper right still never reach From nothing (f1420 (3)); nobody
   publishes a [bracketed] gap, straight to the server either (below). */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');
const { runFileInContext } = require('./vmcache');
const { startHati, seedWorkspace } = require('./helpers');
const S = require('../js/scratch.js');

const ROOT = path.join(__dirname, '..');
const R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const SNOW = 'Snow clearing services agreement with Nordic Snow AB, Gothenburg and Norrköping plants, 1 Nov–31 Mar, 2-hour call-out over 5 cm, SEK 600,000 per season, 30-day payment, 3 seasons, we pay them, they carry insurance and pay for damage.';
const settle = async (n = 30) => { for (let i = 0; i < n; i++) await new Promise(r => setImmediate(r)); };

/* the Builder on a page of its own, as f1202 stages it */
function builder({ blocks, sectionAi, name }) {
  const dom = new JSDOM('<!doctype html><html><body><div id="content-scroll"><div id="content"></div></div><div id="modal-root"></div></body></html>',
    { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://hati.test/' });
  const win = dom.window; const log = { api: [], toasts: [] };
  win.setTimeout = fn => { Promise.resolve().then(() => { try { fn(); } catch (_) {} }); return 1; };
  win.clearTimeout = () => {}; win.setInterval = () => 0; win.clearInterval = () => {};
  const t = { id: 'tpl_1', name: name || 'Snow Clearing Services Agreement', category: 'procurement', folder: null };
  Object.assign(win, {
    esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])),
    icon: n => `<svg data-i="${n}"></svg>`, toast: (m, k) => log.toasts.push([String(m), k]),
    openModal: () => {}, closeModal: () => {}, confirmDialog: async () => true,
    state: { contracts: [], settings: {}, aiConfigured: true, view: 'templates' },
    API_MODE: () => true, canEdit: () => true, isAdmin: () => true, currentUser: () => ({ id: 'u1', name: 'Amina Otieno', role: 'admin' }),
    copilotAvailable: () => true, setView: () => {},
    api: async (p, method, body) => {
      log.api.push([p, method || 'GET', body]);
      if (p === 'templates/tpl_1') return { template: { ...t } };
      if (p === 'templates/tpl_1/versions/tv_1' && method === 'PUT') return { ok: true };
      if (p === 'templates/tpl_1/versions/tv_1') return { version: { versionNumber: 1, status: 'draft' }, blocks: blocks.map((b, i) => ({ orderIndex: i, blockType: b[0], content: b[1] })), fields: [] };
      if (p === 'org/branding') return { branding: { logoUrl: null, companyName: 'Highland Corporate Ltd' } };
      if (p === 'ai/section') return sectionAi ? sectionAi(body) : { text: 'Wording.', note: '' };
      if (p === 'ai/blanks') return { items: [] };
      throw new Error('unexpected api call: ' + p);
    },
  });
  const ctx = dom.getInternalVMContext();
  for (const f of ['js/i18n.js', 'js/jurisdiction.js', 'js/section.js', 'js/components.js', 'js/fieldlib.js', 'js/clausemodel.js', 'js/playbook.js', 'js/uploadblanks.js', 'js/templateform.js', 'js/scratch.js', 'js/clashcheck.js', 'js/views/templatebuilder.js'])
    runFileInContext(path.join(ROOT, f), ctx, f);
  win.__log = log; win.__run = code => vm.runInContext(code, ctx);
  return win;
}
const SNOW_PAPER = [['heading', 'Snow Clearing Services Agreement'], ['heading', 'Services'], ['fixed_text', 'The Supplier clears snow at the Buyer\'s sites.'],
  ['heading', 'Fees'], ['fixed_text', 'The Buyer pays [price per season] per season.'], ['heading', 'Service Levels'], ['fixed_text', 'Call-out within [response time].'],
  ['heading', 'Liability'], ['fixed_text', 'Each party is liable for its own acts.'], ['signature_block', 'Company']];

describe('f1421 (1) who pays: one stored meaning, read off the words, asked when they disagree', () => {
  test('the words: "we pay them" makes us the customer (they are our supplier); "they pay us" the other way', () => {
    assert.equal(S.payWhoOfWords(SNOW).side, 'supplier');
    assert.equal(S.payWhoOfWords('Consulting for Bo AB, they pay us SEK 10,000 a month').side, 'customer');
    assert.equal(S.payWhoOfWords('A pallet pool').side, '', 'nothing said, nothing guessed');
  });
  test('the buttons store that meaning, and every reading of it agrees', () => {
    const TF = R('js/templatefields.js');
    assert.match(TF, /const SIDE_WE_PAY = 'supplier', SIDE_THEY_PAY = 'customer';/);
    assert.match(TF, /\[SIDE_WE_PAY, 'tf_pw_we_pay'\], \[SIDE_THEY_PAY, 'tf_pw_they_pay'\]/);
    const SRV = R('server/server.js'), a = SRV.indexOf('const READ_ROLE_PAYS'), b = SRV.indexOf('\n}\n', SRV.indexOf('function readRoleSays')) + 3;
    const f = new Function(SRV.slice(a, b) + '; return { readRoleSays };')();
    assert.match(f.readRoleSays({ pays: 'supplier' }), /we are the CUSTOMER/);
    assert.match(f.readRoleSays({ pays: 'customer' }), /we are the SUPPLIER/);
    assert.match(R('js/templateform.js'), /TPL_CAT_SIDE = \{ procurement: 'supplier', sales: 'customer' \}/, 'buying from them = they are our supplier');
  });
  test('the words and the paper disagreeing: nothing chosen, the question asked in amber', () => {
    const TF = R('js/templatefields.js'), a = TF.indexOf('const SIDE_WE_PAY'), b = TF.indexOf('\n}\n', TF.indexOf('function payWhoHtml(')) + 3;
    const ctx = { window: {}, esc: s => String(s), i18t: (k, v) => k + (v ? JSON.stringify(v) : '') }; vm.createContext(ctx);
    vm.runInContext(TF.slice(a, b) + ';this.H = payWhoHtml;', ctx);
    const h = ctx.H('tf-side', '', { words: 'supplier', paper: 'customer' });
    assert.match(h, /pw-say is-ask/);
    assert.ok(!/aria-checked="true"/.test(h), 'no side chosen for the person');
    const same = ctx.H('tf-side', '', { words: 'supplier', paper: 'supplier' });
    assert.ok(!/is-ask/.test(same), 'agreeing words ask nothing');
  });
});

describe('f1421 (2) no other contract\'s words in an instruction', () => {
  test('no "Pool Operator" example; the writer is told to use only this description\'s role words', () => {
    assert.ok(!/Pool Operator/.test(strip(R('js/ai.js'))));
    const SRV = R('server/server.js'), i = SRV.indexOf("app.post('/api/ai/section'"), sec = SRV.slice(i, SRV.indexOf('\napp.', i + 10));
    assert.ok(!/Pool Operator/.test(sec));
    assert.match(sec, /never a role word from any other contract/);
  });
});

describe('f1421 (3) [brackets] are fields, and nothing publishes one', () => {
  test('one reader: a word in brackets is a gap; a number, a letter or a numeral is not', () => {
    assert.deepEqual(S.bracketGapsOf('Pay [price per season] by [date]; see clause [3], item [a], part [iv].').map(g => g.words), ['price per season', 'date']);
  });
  test('Make them fields: every gap becomes a field the Fill in form asks', async () => {
    const win = builder({ blocks: SNOW_PAPER });
    await win.openTemplateBuilder('tpl_1', 'tv_1'); await settle();
    assert.equal(win.__run('tbPlainGaps()'), 2);
    const items = JSON.parse(win.__run('JSON.stringify(tbOpenItems().map(x => [x.kind, !!x.blocks]))'));
    assert.ok(items.some(([k, b]) => k === 'gaps' && b), 'the check blocks Publish');
    assert.equal(win.__run('tbGapsAllToFields()'), 2);
    assert.equal(win.__run('tbPlainGaps()'), 0);
    const text = win.__run('_tb.blocks.map(b => b.content).join(" ")');
    assert.match(text, /\{\{price_per_season\}\}/); assert.match(text, /\{\{response_time\}\}/);
    const keys = JSON.parse(win.__run('JSON.stringify(_tb.fields.map(f => f.fieldKey))'));
    assert.ok(keys.includes('price_per_season') && keys.includes('response_time'), 'each has its field');
  });
  describe('the server refuses a [gap] too (who must not: straight to the server)', () => {
    let h, W;
    before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
    after(async () => { await h.stop(); });
    test('a [bracketed] gap: 400, said; made a field: published', async () => {
      const t = await W.admin.json('/api/templates', { method: 'POST', body: { name: 'Snow Clearing Services Agreement', category: 'procurement' } });
      const tid = t.template.id, v = (await W.admin.json('/api/templates/' + tid)).versions[0].id;
      const put = (blocks, fields) => W.admin.json(`/api/templates/${tid}/versions/${v}`, { method: 'PUT', body: { blocks, fields: fields || [] } });
      const sig = { orderIndex: 2, blockType: 'signature_block', content: 'Company' };
      await put([{ orderIndex: 0, blockType: 'heading', content: 'SNOW CLEARING SERVICES AGREEMENT' }, { orderIndex: 1, blockType: 'fixed_text', content: 'The Customer pays [price per season].' }, sig]);
      const no = await W.admin.raw(`/api/templates/${tid}/versions/${v}/publish`, { method: 'POST', body: {} });
      assert.equal(no.status, 400); assert.match(no.json.error, /plain \[bracket\] text/);
      await put([{ orderIndex: 0, blockType: 'heading', content: 'SNOW CLEARING SERVICES AGREEMENT' }, { orderIndex: 1, blockType: 'fixed_text', content: 'The Customer pays {{price_per_season}}.' }, sig],
        [{ fieldKey: 'price_per_season', label: 'Price per season', fieldType: 'currency', required: false, orderIndex: 0 }]);
      const ok = await W.admin.raw(`/api/templates/${tid}/versions/${v}/publish`, { method: 'POST', body: {} });
      assert.equal(ok.status, 200, ok.text.slice(0, 300));
    });
  });
});

describe('f1421 (4) every fact fills its field; a missing field is made', () => {
  test('the snow facts: the price per season and the term each find a field, made where the paper has none', () => {
    const W = { console, JSON, Number, String, Math, Array, Object, Set, RegExp, Promise, i18t: (k, v) => k + (v ? JSON.stringify(v) : ''),
      amountPeriodsOf: S.amountPeriodsOf, SCRATCH_TOTAL_RE: S.SCRATCH_TOTAL_RE, scratchNum: S.scratchNum };
    W.window = W; vm.createContext(W); vm.runInContext(R('js/views/factsheet.js'), W);
    const F = { counterparty: 'Nordic Snow AB', value: { amount: 600000, cur: 'SEK', period: 'season' }, term: { n: 3, unit: 'season' }, payDays: 30 };
    const made = W.factsMissingFields([{ key: 'counterparty', label: 'Counterparty' }], { F, Q: {} });
    const keys = made.map(f => f.key);
    assert.ok(keys.some(k => /price_per_season/.test(k)), 'the price per season gets its field: ' + keys.join(','));
    assert.ok(!keys.includes('counterparty'), 'a fact that has its field gets no second one');
  });
});

describe('f1421 (5) a change that names its sections changes only those', () => {
  test('"Fix Fees and Service Levels, use Customer not Buyer": the swap everywhere, only those two written, nothing asked', async () => {
    const asked = [];
    const win = builder({ blocks: SNOW_PAPER, sectionAi: b => { asked.push(b); return b.ask ? { questions: [{ question: 'Keep?', options: ['Yes'], usual: 0 }] } : { text: `New ${b.heading} wording.`, note: '' }; } });
    await win.openTemplateBuilder('tpl_1', 'tv_1'); await settle();
    win.__run('tbScopeToggle()'); await settle();
    win.__run("tbWholeStart('Fix Fees and Service Levels, use Customer not Buyer')"); await settle(80);
    assert.ok(!asked.some(b => b.ask), 'no question asked first');
    assert.deepEqual(asked.map(b => b.heading).sort(), ['Fees', 'Service Levels'], 'only the sections named');
    assert.match(asked[0].sentence, /Change ONLY this section/);
    const text = win.__run('_tb.blocks.map(b => b.content).join(" | ")');
    assert.ok(!/\bBuyer\b/.test(text), 'Buyer swapped through the whole paper: ' + text);
    assert.match(text, /the Customer's sites/);
    assert.ok(!win.document.querySelector('.tb-wq-q'), 'no keep-or-rewrite question drawn');
  });
  test('a word swap alone writes nothing else and calls no model', async () => {
    const asked = [];
    const win = builder({ blocks: SNOW_PAPER, sectionAi: b => { asked.push(b); return { text: 'x', note: '' }; } });
    await win.openTemplateBuilder('tpl_1', 'tv_1'); await settle();
    win.__run("tbWholeStart('Use Customer instead of Buyer')"); await settle(40);
    assert.equal(asked.length, 0);
    assert.ok(win.__log.toasts.some(([m, k]) => /Changed 2 places/.test(m) && k === 'ok'), JSON.stringify(win.__log.toasts));
  });
  test('"the whole contract" is the whole paper, whatever heading words it says', async () => {
    const win = builder({ blocks: SNOW_PAPER });
    await win.openTemplateBuilder('tpl_1', 'tv_1'); await settle();
    assert.deepEqual(JSON.parse(win.__run("JSON.stringify(tbWholeTargetOf('Rewrite the whole contract, friendlier fees').only)")), []);
    assert.equal(JSON.parse(win.__run("JSON.stringify(tbWholeTargetOf('Change Service Levels').only.length)")), 1, '"Service Levels" names one section, never "Services" too');
  });
});

describe('f1421 (6) a chosen template stays chosen', () => {
  test('re-reading carries the chosen paper; the reader skips the from-nothing route when one is chosen', () => {
    const CA = R('js/copilotacts.js'), WZ = R('js/wizard.js');
    assert.match(WZ, /caDraftAgain\(t, \{ paper, pick:held, keep \}\)/);
    const run = CA.slice(CA.indexOf('async function caDraftRun('), CA.indexOf('\n}\n', CA.indexOf('async function caDraftRun(')));
    assert.ok(run.indexOf('const held = a.pick') > 0 && run.indexOf('const held = a.pick') < run.indexOf('scratchSheetOpen('), 'asked before the from-nothing route');
  });
  test('the words carried onto the chosen paper lose "from scratch"', () => {
    assert.equal(S.scratchWordsOff('Build a contract from scratch: ' + SNOW).startsWith('Snow clearing services agreement'), true);
    assert.equal(S.scratchAsked(S.scratchWordsOff('Snow clearing agreement from nothing')), false);
  });
});

describe('f1421 (7) library clauses take this paper\'s party names; the check flags mixed names', () => {
  test('a library clause\'s Buyer becomes this paper\'s Customer', async () => {
    const win = builder({ blocks: SNOW_PAPER.map(b => [b[0], String(b[1]).replace(/Buyer/g, 'Customer')]) });
    await win.openTemplateBuilder('tpl_1', 'tv_1'); await settle();
    assert.equal(win.__run("tbLibWords('The Buyer shall inspect the goods. The Seller warrants them.')"), 'The Customer shall inspect the goods. The Supplier warrants them.');
  });
  test('Customer and Buyer on one paper is flagged; "Season Fee" is never a party', () => {
    const C = require('../js/clashcheck.js');
    const hits = C.wordingClashes([{ head: 'Fees', text: 'The Customer pays the Season Fee.' }, { head: 'Services', text: 'The Buyer may inspect.' }]);
    assert.ok(hits.some(f => f.kind === 'mixed'), JSON.stringify(hits));
    const clean = C.wordingClashes([{ head: 'Fees', text: 'The Customer pays the Season Fee to the Supplier.' }]);
    assert.ok(!clean.some(f => f.kind === 'mixed' || f.kind === 'names'), JSON.stringify(clean));
  });
});

describe('f1421 (8) one namer', () => {
  test('the type of contract, never the instruction nor "Contract :"', () => {
    const fs2 = R('js/views/factsheet.js'), a = fs2.indexOf('const SX_NOUN_RE'), b = fs2.indexOf('/* ---- WHAT THE WORDS SAY');
    const f = new Function('SCRATCH_SAID_RE', fs2.slice(a, b) + ';return scratchTitleOf;')(S.SCRATCH_SAID_RE);
    assert.equal(f('Build a contract from scratch: ' + SNOW), 'Snow Clearing Services Agreement');
    assert.equal(f('Contract: ' + SNOW), 'Snow Clearing Services Agreement');
    assert.equal(f('Build a contract from scratch'), '');
    assert.match(R('js/views/newstandard.js'), /const named = typeof window\.scratchTitleOf === 'function' \? window\.scratchTitleOf\(said\) : '';\n  if \(named\) return named;/);
  });
});

describe('f1421 (9) the title owes no wording', () => {
  test('a title standing alone is no section to write; the paper has a title', async () => {
    const win = builder({ blocks: SNOW_PAPER });
    await win.openTemplateBuilder('tpl_1', 'tv_1'); await settle();
    assert.equal(win.__run('tbHasTitle()'), true);
    assert.equal(win.__run('tbSectionOwes(tbSections()[0])'), false);
  });
});

describe('f1421 (10) no answer picked without a click', () => {
  test('his usual is marked, never chosen; an answer only chooses; Next waits; a press as it is drawn is not read', async () => {
    const win = builder({ blocks: [['heading', 'Snow Clearing Services Agreement'], ['heading', 'Fees'], ['field_group', ''], ['heading', 'Scope'], ['field_group', ''], ['signature_block', 'Company']],
      sectionAi: b => b.ask ? { questions: [{ question: 'How is it paid?', options: ['Per season', 'Per call-out'], usual: 0 }, { question: 'Who insures?', options: ['They do', 'We do'], usual: 0 }] } : { text: 'W.', note: '' } });
    await win.openTemplateBuilder('tpl_1', 'tv_1'); await settle();
    win.__run('tbScopeToggle()'); await settle();
    win.__run("tbWholeStart('Write it all')"); await settle(60);
    assert.equal(win.document.querySelector('.tb-wq-q').textContent, 'How is it paid?');
    assert.ok(win.document.querySelector('[data-tb-wnext]').disabled, 'Next waits for an answer');
    win.document.querySelector('[data-tb-wopt="1"]').click(); await settle();
    assert.equal(win.__run('_tb.whole.ans[0]'), undefined, 'a press in the first moments after drawing is not read');
    win.__run('_tb.whole.drawnAt = 0');
    win.document.querySelector('[data-tb-wopt="1"]').click(); await settle();
    assert.equal(win.document.querySelector('.tb-wq-q').textContent, 'How is it paid?', 'an answer chooses, it does not move on');
    assert.equal(win.__run('_tb.whole.ans[0].text'), 'Per call-out');
    win.__run('_tb.whole.drawnAt = 0');
    win.document.querySelector('[data-tb-wnext]').click(); await settle();
    assert.equal(win.document.querySelector('.tb-wq-q').textContent, 'Who insures?');
    assert.equal(win.__run('_tb.whole.ans[1]'), undefined, 'the next answer is not chosen for you');
  });
});

describe('f1421 (11) a dropdown is seen whole, never over its own box', () => {
  const place = ({ ctrl, foot, vh, listH }) => {
    const dom = new JSDOM('<!doctype html><html><body><div role="dialog"><label><select id="s"><option>A</option><option>B</option></select></label><footer></footer></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true });
    const win = dom.window; Object.defineProperty(win, 'innerHeight', { value: vh }); Object.defineProperty(win, 'innerWidth', { value: 1440 });
    const rect = r => () => ({ top: r[0], bottom: r[1], left: 100, right: 400, width: 300, height: r[1] - r[0] });
    win.HTMLElement.prototype.scrollIntoView = () => {};
    Object.defineProperty(win.HTMLElement.prototype, 'offsetHeight', { get() { return this.classList.contains('hati-selmenu') ? listH : 0; } });
    Object.defineProperty(win.HTMLElement.prototype, 'offsetWidth', { get() { return 300; } });
    const src = R('js/core.js'), a = src.indexOf('function selectMenuOpen('), b = src.indexOf('\n}\n', a) + 2;
    const ctx = dom.getInternalVMContext();
    vm.runInContext(`var _selMenuFor = null, _selMenuEl = null, _selMenuWas = -1; function selectMenuClose(){ if (_selMenuEl) _selMenuEl.remove(); _selMenuEl = null; _selMenuFor = null; }
      function _selMenuAnchor(sel){ return sel.getBoundingClientRect(); } ${src.slice(a, b)}`, ctx);
    const sel = win.document.getElementById('s'); sel.getBoundingClientRect = rect(ctrl);
    win.document.querySelector('footer').getBoundingClientRect = rect(foot);
    win.document.querySelector('[role="dialog"]').getBoundingClientRect = rect([40, vh - 40]);
    vm.runInContext('selectMenuOpen(document.getElementById("s"))', ctx);
    const box = win.document.querySelector('.hati-selmenu');
    return { top: parseFloat(box.style.top), h: box.style.maxHeight ? parseFloat(box.style.maxHeight) : listH };
  };
  test('room below, clear of the buttons: below, whole', () => {
    const r = place({ ctrl: [200, 232], foot: [600, 650], vh: 780, listH: 200 });
    assert.equal(r.top, 236); assert.equal(r.h, 200);
  });
  test('no room below the buttons but room above: above, whole, its foot at the box\'s top', () => {
    const r = place({ ctrl: [500, 532], foot: [560, 610], vh: 780, listH: 200 });
    assert.equal(r.top + r.h, 496); assert.equal(r.h, 200);
  });
  test('room nowhere inside the pop-up: the whole window, the buttons may be covered, the box never', () => {
    const r = place({ ctrl: [150, 182], foot: [230, 280], vh: 780, listH: 300 });
    assert.ok(r.top >= 182, 'never over its own box'); assert.equal(r.h, 300, 'seen whole');
  });
});

describe('f1421 (12) the playbook by the kind of deal', () => {
  test('a services agreement is weighed as services, never supply: no Quality & rejection', async () => {
    const win = builder({ blocks: SNOW_PAPER });
    await win.openTemplateBuilder('tpl_1', 'tv_1'); await settle();
    assert.equal(win.__run("tbPbKey('procurement', 'Snow Clearing Services Agreement')"), 'services');
    assert.equal(win.__run("tbPbKey('procurement', 'Packaging Supply Agreement')"), 'supply');
    const cats = JSON.parse(win.__run("JSON.stringify(resolvePlaybook('services').positions.map(p => p.category))"));
    assert.ok(!cats.includes('Quality & rejection'), cats.join(', '));
  });
});

describe('f1421 the words in both books', () => {
  const I = R('js/i18n.js');
  for (const k of ['tf_pw_ask', 'na_rd_we_pay', 'na_rd_they_pay', 'na_rd_pays_both', 'sx_k_pays', 'sx_pays_we', 'sx_pays_they', 'sx_pays_pick', 'sx_owed_pays', 'sx_why_pays',
    'clash_mixed', 'tb_pq_gaps_one', 'tb_pq_gaps_other', 'tb_pq_make_fields', 'tb_pq_gaps_blocks', 'tb_w_pick_first', 'tb_w_swapped_one', 'tb_w_swapped_other'])
    test(k, () => { assert.equal((I.match(new RegExp('^\\s*' + k + ':', 'mg')) || []).length, 2, k + ' in both books'); });
});

/* DEEP CHECK, 5 Dec 2026: the fresh reviewer's proved findings, each red before its fix */
describe('f1421 Deep Check findings', () => {
  const PAPER = SNOW_PAPER.slice(0, -1).concat([['heading', 'Term'], ['fixed_text', 'Three seasons.'], ['signature_block', 'Company']]);
  test('R1 the sentence that made the paper never narrows its first draft; the title is never a section to change', async () => {
    const win = builder({ blocks: PAPER });
    await win.openTemplateBuilder('tpl_1', 'tv_1'); await settle();
    assert.deepEqual(JSON.parse(win.__run(`JSON.stringify(tbWholeTargetOf(${JSON.stringify(SNOW)}).only)`)), [], 'a description names no section');
    assert.deepEqual(JSON.parse(win.__run("JSON.stringify(tbWholeTargetOf('Fix the Snow Clearing Services Agreement').only)")), [], 'never the title');
    assert.match(R('js/views/templatebuilder.js'), /tbWholeStart\(_tb\.said, \{ first: true \}\)/);
    assert.match(R('js/views/templatebuilder.js'), /const aim = o\.first \? \{ only: \[\], swaps: \[\] \} : tbWholeTargetOf\(said\);/);
  });
  test('R2 "the payment terms" is no Term section; "change only Fees" and "fix the Term" are', async () => {
    const win = builder({ blocks: PAPER });
    await win.openTemplateBuilder('tpl_1', 'tv_1'); await settle();
    const heads = q => JSON.parse(win.__run(`JSON.stringify(tbWholeTargetOf(${JSON.stringify(q)}).only.map(k => tbSectionAt(k).head))`));
    assert.deepEqual(heads('Make the payment terms 30 days instead of 45'), []);
    assert.deepEqual(heads('change only Fees'), ['Fees']);
    assert.deepEqual(heads('fix the Term and Fees'), ['Fees', 'Term']);
  });
  test('R3/R4/R10 [X] and [N] are gaps, each its own field; a cross-reference or a quoted term is not; &amp; never in a key', () => {
    assert.deepEqual(S.bracketGapsOf('[X] days and [N] sites').map(g => g.words), ['X', 'N']);
    for (const t of ['see [Section 2]', '[Clause 4]', '[the "Agreement"]', '[Schedule 1]', '[1]', '[a]', '[iv]']) assert.equal(S.bracketGapsOf(t).length, 0, t);
    assert.equal(S.bracketKeyOf(S.bracketGapsOf('[Smith &amp; Co]')[0].words), 'smith_co');
    assert.match(R('js/views/templatebuilder.js'), /if \(g\.bare \|\| \/\^\[a-z\]\$\/i\.test\(g\.words\)\)\{ let i = 1;/);
  });
  test('R5 names: a need, a bare kind word, a one-word kind before a colon', () => {
    const fs2 = R('js/views/factsheet.js'), a = fs2.indexOf('const SX_NOUN_RE'), b = fs2.indexOf('/* ---- WHAT THE WORDS SAY');
    const f = new Function('SCRATCH_SAID_RE', fs2.slice(a, b) + ';return scratchTitleOf;')(S.SCRATCH_SAID_RE);
    assert.equal(f('We need a cleaning contract: for 3 sites'), 'Cleaning Contract');
    assert.equal(f('Contract : Snow Clearing for Acme'), 'Snow Clearing');
    assert.equal(f('Lease: warehouse in Malmö'), 'Warehouse Lease');
    assert.match(R('js/views/newstandard.js'), /!instr && nsNameOk\(first\)\) return/);
  });
  test('R6 who pays: a named party, "paid by", invoicing — and a "won\'t" never reads as paying', () => {
    for (const t of ['Acme pays us 100', 'Acme will pay us', 'we are paid by them', 'we invoice them']) assert.equal(S.payWhoOfWords(t).side, 'customer', t);
    assert.equal(S.payWhoOfWords('Nordic Snow invoices us monthly').side, 'supplier');
    for (const t of ["they won't pay us", "we don't pay them anything", 'we buy nothing', 'who pays us?']) assert.equal(S.payWhoOfWords(t).side, '', t);
  });
});

describe('f1421 seen on the real page, 5 Dec 2026', () => {
  const TB = R('js/views/templatebuilder.js');
  test('handed straight to .some/.every, the index is never read as the paper (the whole draft never started with library clauses in)', async () => {
    const win = builder({ blocks: SNOW_PAPER.concat([['heading', 'Term']]) });
    await win.openTemplateBuilder('tpl_1', 'tv_1'); await settle();
    assert.equal(win.__run('tbSections().some(tbSectionOwes)'), true, 'the empty Term owes');
    assert.match(TB, /if \(!Array\.isArray\(blocks\)\) blocks = undefined;/);
    assert.match(TB, /tbSections\(\)\.some\(tbSectionOwes\)\) \{\n\s*_tb\.scope = 'all'; tbWholeStart\(_tb\.said, \{ first: true \}\);/);
  });
  test('a library clause takes the deal\'s currency; the check measures against the deal\'s', () => {
    assert.match(TB, /if \(\/\^\[A-Z\]\{3\}\$\/\.test\(cur\)\) out = out\.replace\(TB_CUR_CODES_RE, m => \(m === cur \? m : cur\)\);/);
    assert.match(TB, /currency: dealCur \|\| \(typeof jxCurrency/);
  });
  test('a paper with its own title heading is not given the name again above it', () => {
    assert.match(TB, /let titled = richDoc \|\| tbHasTitle\(\);/);
  });
});

describe('f1421 the sentence reader, seen on the real page 5 Dec 2026', () => {
  const vm2 = require('node:vm');
  const W = { i18t: (k, o) => k + (o ? JSON.stringify(o) : ''), i18tn: (k, n) => k + ':' + n, jxCurrency: () => 'SEK' }; W.window = W; vm2.createContext(W);
  vm2.runInContext(R('js/draft.js'), W);
  test('a price per season fills no Contract value box (a year still does, as settled 2 Dec)', () => {
    const v = W.draftWordsRead(SNOW).find(f => f.k === 'value');
    assert.ok(v && !('value' in v.put) && v.put.currency === 'SEK', JSON.stringify(v));
    assert.equal(W.draftWordsRead('SEK 2,000,000 per year').find(f => f.k === 'value').put.value, '2000000');
  });
  test('"they pay for damage" is no product', () => {
    assert.ok(!W.draftWordsRead(SNOW).some(f => f.k === 'product'), JSON.stringify(W.draftWordsRead(SNOW).filter(f => f.k === 'product')));
  });
  test('the published paper\'s form is handed its own deal boxes too', () => {
    assert.match(R('js/views/templatebuilder.js'), /\{ key: 'counterparty', label: 'Counterparty' \}, \{ key: 'value', label: 'Contract value total', type: 'number' \},\n\s*\{ key: 'effDate', label: 'Start date', type: 'date' \}, \{ key: 'expiry', label: 'End date', type: 'date' \}/);
  });
});

describe('f1421 the facts keep a per-season price the form\'s value box refuses', () => {
  test('SEK 600,000 per season: the facts hold it with its period', () => {
    const vm2 = require('node:vm');
    const W = { console, i18t: k => k, i18tn: k => k, jxCurrency: () => 'KES', todayISO: () => '2026-12-05' };
    Object.assign(W, S); W.window = W; vm2.createContext(W);
    vm2.runInContext(R('js/draft.js'), W); vm2.runInContext(R('js/views/factsheet.js'), W);
    const F = W.scratchFreeFacts(SNOW).F;
    assert.deepEqual({ ...F.value }, { amount: 600000, cur: 'SEK', period: 'season' });
  });
});

describe('f1421 each box of the draft form says where it came from', () => {
  test('who pays and the dates quote the words, never "the paper\'s own" for what the person said', () => {
    assert.match(R('js/wizard.js'), /purpose:'for', cpemail:'email', side:'side' \};/);
    assert.match(R('js/views/templatebuilder.js'), /\[\['effDate', 'start', 'start'\], \['expiry', 'term', 'end'\]\]\.forEach/);
  });
});

describe('f1421 re-reading the same words keeps what the sheet held; "pay for damage" is no purpose', () => {
  test('the same sentence carries the sheet\'s values and their words; new words are read afresh', () => {
    assert.match(R('js/wizard.js'), /const same=t===String\(o\.asked\|\|''\)\.trim\(\);/);
    assert.match(R('js/copilotacts.js'), /if \(a\.keep && a\.keep\.prefill\) Object\.keys\(a\.keep\.prefill\)\.forEach/);
  });
  test('"…with Nordic Snow AB, they pay for damage" names no purpose; "with Acme for the merger talks" still does', () => {
    const CA = R('js/copilotacts.js'), re = new RegExp(/const CA_DRAFT_FOR = \/(.*)\/i;/.exec(CA)[1], 'i');
    assert.equal(re.exec(SNOW), null);
    assert.equal(re.exec('An NDA with Acme for the merger talks')[1], 'the merger talks');
  });
});
