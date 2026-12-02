'use strict';
/* f1365 — ONE PERSON, ONE SIDE (the in-house counsel test, 1 Dec 2026: "the signature block shows 'Young Mbagaya, CEO,
   for Delta LLC', so you would be signing for the other side" — owner: "Block same person both sides").
   (1) the one reading, sidesClashOf: a name on both sides of the route, one of our people named to sign for them, or
       our company and theirs the same name; nothing else
   (2) every send door asks it (linkRefusal's 'sides' row on the negotiate, view and sign links; both books)
   (3) the server refuses the same, off the stored record (srvSidesClashOf in srvLinkRefusal)
   AT THE PARENT every test here fails. */
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const H = require('./helpers');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function clash(users, us){
  const core = read('js/core.js');
  const m = core.match(/const SIDES_PLACEHOLDER=[^\n]*\nfunction sidesClashOf\(c\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'sidesClashOf is there');
  return new Function('getUsers', 'contractParty', 'FIRST_PARTY', m[0] + '; return sidesClashOf;')(() => users, () => us, us);
}

describe('f1365 one person, one side', () => {
  test('(1) the one reading', () => {
    const f = clash([{ name: 'Young Mbagaya', email: 'young@hati.test' }], 'Highland Corporate Ltd');
    const c = over => Object.assign({ counterparty: 'Delta LLC', signerPlan: [] }, over);
    assert.equal(f(c({ signerPlan: [{ name: 'Amina Otieno', party: 'internal' }, { name: 'Lars Berg', party: 'counterparty' }] })), null, 'a clean route');
    assert.deepEqual(JSON.parse(JSON.stringify(f(c({ signerPlan: [{ name: 'Amina Otieno', party: 'internal' }, { name: 'amina  otieno', party: 'counterparty' }] })))), { kind: 'person', who: 'amina  otieno' }, 'one name on both sides');
    assert.equal(f(c({ signerPlan: [{ name: 'Young Mbagaya', party: 'counterparty' }] })).kind, 'member', 'one of ours named for them');
    assert.equal(f(c({ signerPlan: [{ name: 'X', email: 'YOUNG@hati.test', party: 'counterparty' }] })).kind, 'member', 'by address too');
    assert.equal(f(c({ counterparty: 'highland corporate ltd' })).kind, 'entity', 'the same company on both sides');
    /* review, 1 Dec 2026: an address decides where both carry one; a placeholder name never does */
    assert.equal(f(c({ signerPlan: [{ name: 'John Mwangi', email: 'john@us.test', party: 'internal' }, { name: 'John Mwangi', email: 'john@them.test', party: 'counterparty' }] })), null, 'two people of one name are two people');
    assert.equal(f(c({ signerPlan: [{ name: 'Authorised Signatory', party: 'internal' }, { name: 'Authorised signatory', party: 'counterparty' }] })), null, 'a placeholder is nobody yet');
    assert.equal(f(c({ signerPlan: [{ name: 'Young Mbagaya', email: 'young@delta.test', party: 'counterparty' }] })), null, 'a namesake at their company, by address');
  });
  test('(1b) the route says it at Save, not only at Send', () => {
    assert.match(read('js/approvals.js'), /function signerPlanRefusal\(c, rows\)\{[\s\S]*?const x=sidesClashOf\(Object\.assign\(\{\}, c, \{ signerPlan:rows\|\|\[\] \}\)\);/);
    assert.match(read('server/server.js'), /if \(srvSidesClashOf\(srvStoredContract\(contractId\)\)\) \{\s*try \{ db\.prepare\('UPDATE shares SET send_error=\? WHERE token=\?'\)/, 'a link made earlier is not mailed over a clash, and says so');
  });

  test('(2) every send door asks it, said in both books', () => {
    const core = read('js/core.js');
    assert.match(core, /negotiate: \['hold','desk','reviewer','reviewgate','ours','sides'\]/);
    assert.match(core, /sign:      \[[^\]]*'ours','sides'\]/);
    assert.match(core, /if\(asks\.has\('sides'\)\)\{\s*const x=ask\(\(\)=>sidesClashOf\(c\)\);\s*if\(x\) return \{ kind:'sides'/);
    const i18n = read('js/i18n.js');
    for (const k of ['sl_sides_person', 'sl_sides_member', 'sl_sides_entity'])
      assert.equal((i18n.match(new RegExp('\\n    ' + k + ': ', 'g')) || []).length, 2, k + ' in both books');
  });
});

describe('f1365 (3) the server is the wall', () => {
  let h, W;
  before(async () => { h = await H.startHati(); W = await H.seedWorkspace(h, { approvalRules: [] }); });
  after(async () => { if (h) await h.stop(); });
  const send = () => W.admin.raw('/api/shares', { method: 'POST', body: {
    payload: { kind: 'hati-share', contract: { id: 'MK-A2', name: 'Raw Milk Collection' } }, channel: 'link', recipient: { name: 'Someone' } } });
  test('one of ours named to sign for them: the link is refused, said', async () => {
    const cur = await W.admin.json('/api/contracts/MK-A2');
    await H.plantRecord(h, Object.assign({}, cur, { signerPlan: [{ id: 's1', name: 'Unrestricted Legal', party: 'counterparty', step: 1 }] }));
    const r = await send();
    assert.equal(r.status, 409, r.text.slice(0, 200));
    assert.match(r.text, /one of ours, but is named to sign for/);
  });
  test('a clean route: the same send goes', async () => {
    const cur = await W.admin.json('/api/contracts/MK-A2');
    await H.plantRecord(h, Object.assign({}, cur, { signerPlan: [{ id: 's1', name: 'Lars Berg', party: 'counterparty', step: 1 }] }));
    const r = await send();
    assert.ok(r.status < 300, r.status + ' ' + r.text.slice(0, 200));
  });
});
