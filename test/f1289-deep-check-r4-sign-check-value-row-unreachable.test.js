/* DEEP CHECK ROUND 4 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 4"); red at the parent: test/*.test.js did not reach test/deep-check).
   Run: node --test test/f1289-deep-check-r4-sign-check-value-row-unreachable.test.js
   THE PROMISES: a refusal says why AND carries its way forward on the same screen; "Money only with canViewValues —
   the row is not drawn at all" (the check before signing, js/signcheck.js).
   THE FAULT: with the check before signing on "require", the SERVER refuses a signature while the record's value and
   the value read off the wording disagree ("the record and the wording disagree about value … Settle or accept each
   one in Before you sign first"). For a signer without money rights the browser draws no value row (signCheckRecord
   skips it; their copy has no metadata.value either), so there is nothing to settle or accept: they press Sign and
   are refused with a way forward that does not exist for them. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => {
  h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] });
  await W.admin.json('/api/settings', { method: 'PUT', body: { signCheckGate: 'require', approvalRules: [] } });
  const c = await W.admin.json('/api/contracts/MK-B2');
  c.metadata = { ...c.metadata, value: 70000000 };            // what the reader found on the paper
  const r = await W.admin.raw('/api/contracts/MK-B2', { method: 'PUT', body: { contract: c, baseVersion: c._v } });
  assert.equal(r.status, 200, r.text.slice(0, 200));
});
after(async () => { await h.stop(); });

test('the refusal a signer without money rights gets is one they can act on', async () => {
  const full = await W.novalues.json('/api/contracts/MK-B2');
  assert.equal(full.metadata.value, undefined, 'control: their copy carries no paper value, so their screen draws no value row');
  const v = full._v; delete full._v;
  full.signatures = [{ party: 'internal-planned', name: 'No Values Legal', email: 'novalues@example.co.ke', at: new Date().toISOString(), method: 'session-authenticated', form: 'typed' }];
  const r = await W.novalues.raw('/api/contracts/MK-B2', { method: 'PUT', body: { contract: full, baseVersion: v } });
  assert.ok(!(r.status === 403 && /disagree about value/.test(r.text)),
    'refused over a value row their screen never draws: ' + r.text.slice(0, 220));
  /* the owner's ruling (29 Nov 2026): the row still holds — a wrong price is not signed — and is said with who settles it */
  assert.equal(r.status, 403, 'the value row still holds');
  assert.match(r.json.error, /someone who can see amounts must settle it/);
  assert.ok(!/7[08][,. ]?000[,. ]?000/.test(r.text), 'no figure in the refusal');
  assert.equal(full._ruleState && full._ruleState.valueRow, true, 'their screen is told the row is open, so it draws it');
});
test('their screen draws the row with who settles it and the one door, Ask an admin', () => {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'signcheck.js'), 'utf8');
  const fn = name => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i);
    for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return src.slice(i, k + 1); } };
  const rows = src.match(/const SIGN_RECORD_ROWS = \[[\s\S]*?\];/)[0].replace('const ', 'var ');
  const ctx = vm.createContext({ _scCall: n => n === 'canViewValues' ? false : undefined, _scStr: v => String(v == null ? '' : v).trim() });
  vm.runInContext(rows + '\n' + fn('signCheckRecordValue') + '\n' + fn('signCheckRecord'), ctx);
  const out = ctx.signCheckRecord({ id: 'MK-B2', metadata: {}, _valuesHidden: true, _ruleState: { valueRow: true } });
  assert.equal(out.open, 1, 'the row counts as open on their screen');
  assert.equal(out.rows.find(x => x.field === 'value').hidden, true);
  const view = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'contract.js'), 'utf8');
  assert.match(view, /if\(r\.hidden\)\{ why=i18t\('sc_rec_hidden_w'\);[\s\S]{0,200}data-ai-rule-door="ask_admin" data-ai-rule="signcheck"/);
});
