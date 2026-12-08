/* CONTRACT VALUE, OPTION 1 (owner, 8 Dec 2026): three clear states — not given yet (blank), "No payment involved" (a tick
   on purpose), and an amount. Blank and the amount already worked (a blank value on a money contract is owed and holds
   the signing link: srvValueOwed). What was missing: the tick and a figure could both be saved, which let a big deal
   say "no payment" and slip past the signing cap and approval-by-value. Proved against a real throwaway server. */
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const H = require('../test/helpers');

describe('value: blank, no payment, or an amount — never two at once', () => {
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { await h.stop(); });
  const rec = (id, o) => Object.assign(H.fixtureContract(id, 'Supply Agreement', 'Nordkust Industri AB', H.FOLDER_A, 0, 'Draft', 'ARTICLE 1\nPay.'), o);
  const put = (c, v) => W.admin.raw('/api/contracts/' + c.id, { method: 'PUT', body: { contract: c, baseVersion: v || 0 } });

  test('"No payment involved" with an amount is refused', async () => {
    const r = await put(rec('MK-V1', { valueType: 'none', value: 5000000 }));
    assert.equal(r.status, 400);
    assert.equal(r.json.kind, 'value_none_conflict');
  });
  test('"No payment involved" with no amount is saved; an amount with a money type is saved; blank is saved (and still owed)', async () => {
    assert.equal((await put(rec('MK-V2', { valueType: 'none', value: 0 }))).status, 200);
    assert.equal((await put(rec('MK-V3', { valueType: 'estimated', value: 250000 }))).status, 200);
    assert.equal((await put(rec('MK-V4', { valueType: 'estimated', value: 0 }))).status, 200);
  });
  test('ticking it on a saved deal that has an amount is refused too (the stored amount cannot ride along)', async () => {
    const c = rec('MK-V5', { valueType: 'estimated', value: 900000 });
    assert.equal((await put(c)).status, 200);
    const got = await W.admin.json('/api/contracts/MK-V5');
    const again = Object.assign({}, got.contract || got, { valueType: 'none' });
    const r = await put(again, (got.version != null ? got.version : 1));
    assert.equal(r.status, 400, 'tick + amount refused: ' + r.text.slice(0, 120));
    assert.equal(r.json.kind, 'value_none_conflict', 'for this reason, not another');
  });
  test('unticking (back to a money type, no amount yet) is saved — the amount is then owed again, not guessed', async () => {
    const c = rec('MK-V6', { valueType: 'none', value: 0 });
    assert.equal((await put(c)).status, 200);
    const got = await W.admin.json('/api/contracts/MK-V6');
    const back = Object.assign({}, got.contract || got, { valueType: 'estimated', value: 0 });
    assert.equal((await put(back, got.version != null ? got.version : 1)).status, 200);
  });
});
