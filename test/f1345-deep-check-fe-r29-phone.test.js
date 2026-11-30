/* f1345 (fresh eyes) — DEEP CHECK ROUND 29, THE PHONE, a separate reviewer (30 Nov 2026).
 *
 * Reviewed on origin/main 0ca858907 (after PR #1147) with the promises and not the round's findings. Each test below
 * is red on that commit:
 *   FE29-1 the phone's Home dropped every row of the one desk that names its contract any way but the checklist's own
 *          (a bell signal of its own, a piece Jambo prepared that carries only the contract's id, an alert that fired
 *          on a contract) — what waits on the computer was not on the phone
 *   FE29-2 the Document's numbering-gap notice said its count in English on a Swedish screen
 *   FE29-3 Jambo's panel and the pop-ups open outside the phone's root, so the 14px floor never reached their labels
 *   FE29-4 with changes on the table the More sheet offered Renumber and a sheet of moves whose button only said
 *          "refused — the record says why"
 * Driven on a bare jsdom stage carrying the three phone files (f630's way) and stubs for the desktop's readings.
 */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function stage(over = {}){
  const dom = new JSDOM('<!doctype html><html><body><div id="m-root"></div></body></html>',
    { runScripts: 'outside-only', url: 'https://hati.test/' });
  const w = dom.window;
  const log = { toasts: [] };
  const C = over.contract || { id: 'MK-1', name: 'Supply', counterparty: 'Naivas', status: 'Under Review', obligations: [], audit: [] };
  Object.assign(w, {
    state: { activeId: C.id, contracts: [C] },
    i18t: (k, p) => k + (p ? ' ' + JSON.stringify(p) : ''),
    i18tn: (k, n, p) => k + ' ' + JSON.stringify(p || { n }),
    langLocale: () => 'en-GB', jxLocale: () => 'en-GB',
    getContract: id => (id === C.id ? C : null),
    currentUser: () => ({ id: 'u1', name: 'Wanjiru', role: 'editor' }),
    canEdit: () => true,
    toast: (msg, kind) => log.toasts.push({ msg: String(msg), kind }),
    matchMedia: () => ({ matches: true }),
  }, over.win || {});
  for (const f of ['js/mobile.js', 'js/mobile-contract.js', 'js/mobile-screens.js']) w.eval(read(f));
  w.mRender = () => {};
  w.mCloseSheet = () => {};
  return { w, C, log };
}

describe('FE29-1 every row of the one desk about one contract is on the phone\'s Home', () => {
  const rows = [
    { g: 'you', key: 'al:cp-ready:MK-1:x', kind: 'sign', al: { kind: 'cp-ready', id: 'MK-1', text: 'Naivas is ready to sign' }, n: 1, late: 0 },
    { g: 'jambo', key: 'p:ours:MK-1', kind: 'jambo', it: { kind: 'ours', key: 'ours:MK-1', cid: 'MK-1' }, agent: 'ours', n: 1, late: 0 },
    { g: 'you', key: 'watch:w1:MK-1', kind: 'ask', y: { k: 'watch', w: { id: 'w1' }, hit: { cid: 'MK-1' } }, n: 1, late: 0 },
  ];
  const home = r => stage({ win: {
    newLookOn: () => true,
    ndRead: () => ({ jambo: [], you: [r] }),
    cn2Rows: D => D.jambo.concat(D.you).map((x, i) => ({ r: x, i, k: 'you' })),
    cn2Say: L => 'say ' + L.length, cn2Greet: () => 'Hello',
    ndParts: () => ({ title: 'They are ready to sign', name: 'Supply', party: 'Naivas', deal: 'Supply · Naivas', when: '', btn: 'open' }),
  } }).w.mHomeNlHtml();
  for (const r of rows){
    test(`a row of kind ${r.al ? 'bell signal' : r.it ? 'Jambo piece by id' : 'alert fired'} is drawn and opens its contract`, () => {
      const html = home(r);
      assert.match(html, /data-m-open="MK-1"/);
      assert.match(html, /say 1/, 'the sentence counts the row it draws');
    });
  }
});

describe('FE29-2 the numbering-gap notice is in the reader\'s language', () => {
  test('its count line comes from the books', () => {
    const { w } = stage({ win: {
      negoRenumberBlocked: () => null,
      negoRenumberPlan: () => ({ moves: [{ from: '3', to: '2' }, { from: '4', to: '3' }], refs: [{}] }),
    } });
    const html = w.mDocNoticesHtml(w.mContract());
    assert.match(html, /mc_numbering_gap/);
    assert.match(html, /mc_gap_old \{"n":2\}/);
    assert.match(html, /mc_gap_refs \{"n":1\}/);
    assert.ok(!/still read at their old number|cross-reference/.test(html), 'no English sentence of its own');
  });
  test('both books carry the four words', () => {
    const src = read('js/i18n.js');
    for (const k of ['mc_gap_old_one', 'mc_gap_old_other', 'mc_gap_refs_one', 'mc_gap_refs_other'])
      assert.equal(src.split('\n    ' + k + ':').length - 1, 2, k + ' in English and Swedish');
  });
});

describe('FE29-3 labels at least 14px in Jambo\'s panel and the pop-ups on the phone', () => {
  test('the floor that makes the small steps the card\'s size reaches #ai-panel and #modal-root', () => {
    const src = read('js/mobile.js');
    const rule = src.match(/([^{}]*)\{\s*--t-meta:var\(--t-card\);/);
    assert.ok(rule, 'the floor rule stands');
    for (const sel of ['body.m-on #m-root', 'body.m-on #ai-panel', 'body.m-on #modal-root'])
      assert.ok(rule[1].includes(sel), sel + ' carries the floor');
    const html = read('index.html');
    const mRoot = html.indexOf('<div id="m-root" hidden></div>');
    assert.ok(mRoot > 0 && html.indexOf('id="ai-panel"') > mRoot && html.indexOf('id="modal-root"') > mRoot,
      'the two open outside the phone\'s (empty) root');
  });
});

describe('FE29-4 Renumber with changes on the table says to settle them first', () => {
  const st = () => stage({ win: {
    negoRenumberBlocked: () => 'table',
    negoRenumberPlan: () => ({ moves: [{ from: '3', to: '2' }], refs: [] }),
  } });
  test('the More row is grey and its press says the true reason', () => {
    const { w, log } = st();
    assert.match(w.mOverflowSheetHtml(), /data-m-act="renumber-locked"/);
    assert.ok(!/data-m-act="renumber"/.test(w.mOverflowSheetHtml()));
    w.mContractAct('renumber-locked');
    assert.equal(log.toasts.at(-1).msg, 'ng_settle_changes_first');
  });
  test('the sheet offers no Renumber button, and says why', () => {
    const { w } = st();
    const html = w.mRenumberSheetHtml();
    assert.ok(!/renumber-apply/.test(html));
    assert.match(html, /ng_settle_changes_first/);
  });
});
