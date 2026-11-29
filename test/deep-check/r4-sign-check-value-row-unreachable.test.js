/* DEEP CHECK ROUND 4 (found 29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/deep-check/r4-sign-check-value-row-unreachable.test.js
   THE PROMISES: a refusal says why AND carries its way forward on the same screen; "Money only with canViewValues —
   the row is not drawn at all" (the check before signing, js/signcheck.js).
   THE FAULT: with the check before signing on "require", the SERVER refuses a signature while the record's value and
   the value read off the wording disagree ("the record and the wording disagree about value … Settle or accept each
   one in Before you sign first"). For a signer without money rights the browser draws no value row (signCheckRecord
   skips it; their copy has no metadata.value either), so there is nothing to settle or accept: they press Sign and
   are refused with a way forward that does not exist for them. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('../helpers');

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
});
