/* f1409 — REQUEST TO CONTRACT, STEP 2 ROUND F (brief of 2 Dec 2026: bugs 13, 14, 17; Part C 3). AT THE PARENT every check
   below fails.
     14 the Builder's check says, BEFORE publishing, a missing title (Add the title) and a missing signature block (Add
        signature block), fixed in the check itself; no signature block BLOCKS (owner, "Block it"): Publish anyway grey
        with its reason, and the server refuses it
     17 a party word the paper never defined, with one defined name on the same side of the money: "Use “Customer”
        everywhere", one press
     13 Make it a blank never puts the raw marker in a heading: a heading takes the word Counterparty
     C3 an annex the wording names but the paper lacks is said (Builder check and the Send screen's checks alike)
   WHO MUST NOT: nobody publishes a template without a place to sign, straight to the server either. */
'use strict';
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const { startHati, seedWorkspace } = require('./helpers');
const TB = R('js/views/templatebuilder.js');

describe('f1409 14 a title and a place to sign, before publishing', () => {
  test('the check names both, with their fixes; no signature block blocks', () => {
    assert.match(TB, /out\.unshift\(\{ kind: 'sig', tone: 'red', blocks: true \}\);/);
    assert.match(TB, /if \(!tbHasTitle\(\)\) out\.unshift\(\{ kind: 'title', tone: 'amb' \}\);/);
    /* RE-POINTED 3 Dec 2026 (MK-527 fix 3): a plain [gap] blocks too, and the grey button says which */
    assert.match(TB, /attr: st\.items\.some\(x => x\.blocks\) \? `id="tb-pq-go" disabled aria-disabled="true" title="\$\{esc\(i18t\(st\.items\.find\(x => x\.blocks\)\.kind === 'gaps' \? 'tb_pq_gaps_blocks' : 'tb_pq_sig_blocks'\)\)\}"`/);
    assert.match(TB, /if \(it\.kind === 'sig'\) tbFixSig\(\); else if \(it\.kind === 'gaps'\) \{ tbGapsAllToFields\(\); tbPaint\(\); \} else tbFixTitle\(\);\n\s*lgpRepaint\(tbPubOpts\(1,/);
  });
  test('a title reads as one; a clause heading is not one', () => {
    const re = new RegExp(/const TB_TITLE_RE = (\/.*\/i);/.exec(TB)[1].slice(1, -2), 'i');
    assert.ok(re.test('WAREHOUSING AGREEMENT')); assert.ok(re.test('Pallet Pooling Agreement')); assert.ok(!re.test('Parties'));
  });
  describe('the server refuses it too', () => {
    let h, W;
    before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
    after(async () => { await h.stop(); });
    test('no signature block: 400, said; with one: published', async () => {
      const t = await W.admin.json('/api/templates', { method: 'POST', body: { name: 'Pooling Agreement', category: 'procurement' } });
      const tid = t.template.id, v = (await W.admin.json('/api/templates/' + tid)).versions[0].id;
      const put = blocks => W.admin.json(`/api/templates/${tid}/versions/${v}`, { method: 'PUT', body: { blocks, fields: [] } });
      await put([{ orderIndex: 0, blockType: 'heading', content: 'POOLING AGREEMENT' }, { orderIndex: 1, blockType: 'fixed_text', content: 'Pallets are pooled.' }]);
      const no = await W.admin.raw(`/api/templates/${tid}/versions/${v}/publish`, { method: 'POST', body: {} });
      assert.equal(no.status, 400); assert.match(no.json.error, /No signature block/);
      await put([{ orderIndex: 0, blockType: 'heading', content: 'POOLING AGREEMENT' }, { orderIndex: 1, blockType: 'fixed_text', content: 'Pallets are pooled.' }, { orderIndex: 2, blockType: 'signature_block', content: 'Company' }]);
      const ok = await W.admin.raw(`/api/templates/${tid}/versions/${v}/publish`, { method: 'POST', body: {} });
      assert.equal(ok.status, 200, ok.text.slice(0, 200));
    });
  });
});

describe('f1409 17 use the defined name everywhere', () => {
  const T = require('../js/templateform.js');
  const vm = require('node:vm');
  const W = { window: null, TPL_PAYER_RE: T.TPL_PAYER_RE, TPL_PAYEE_RE: T.TPL_PAYEE_RE }; W.window = W; vm.createContext(W);
  const a = TB.indexOf('function tbNamesMap('), b = TB.indexOf('/* the fix\'s words when');
  vm.runInContext(`var _tb = { blocks: [] }; function tbTouch(){}\n${TB.slice(a, b)}\nthis.F = { tbNamesMap, tbNamesUseDefined };`, W);
  test('Buyer becomes Customer; Supplier becomes the one defined payee; nothing is guessed when two could', () => {
    assert.deepEqual({ ...W.F.tbNamesMap({ defined: ['Customer', 'Pool Operator'], used: ['Buyer', 'Supplier'] }) }, { Buyer: 'Customer', Supplier: 'Pool Operator' });
    assert.deepEqual({ ...W.F.tbNamesMap({ defined: ['Customer', 'Client'], used: ['Buyer'] }) }, {});
  });
  test('one press rewrites the wording', () => {
    vm.runInContext("_tb.blocks = [{ blockType: 'fixed_text', content: 'The Buyer pays the Supplier.' }];", W);
    assert.equal(W.F.tbNamesUseDefined({ defined: ['Customer', 'Pool Operator'], used: ['Buyer', 'Supplier'] }), 2);
    assert.equal(vm.runInContext('_tb.blocks[0].content', W), 'The Customer pays the Pool Operator.');
  });
});

describe('f1409 13 and C3', () => {
  test('a heading takes the word, never the marker', () => {
    assert.match(TB, /return b\.blockType === 'heading' \? i18t\('tb_cp_word'\) : '\{\{counterparty\}\}';/);
  });
  test('an annex named but not there', () => {
    const W = {}; W.window = W; require('node:vm').createContext(W); require('node:vm').runInContext(R('js/clashcheck.js'), W);
    const F = W.wordingClashes([{ head: 'Fees', text: 'Prices are in Annexure A and Schedule 2.' }, { head: 'Schedule 2 Prices', text: 'x' }]).filter(f => f.kind === 'annex');
    assert.deepEqual([...F.map(f => f.label)], ['Annexure A']);
  });
});
