/* DEEP CHECK ROUND 8 (fresh eyes) — found 29 Nov 2026, not fixed. Run: node --test test/f1294-deep-check-fe-r8-verify-without-money.test.js
   THE PROMISE: "Verify seal" agrees for every kind of sealed record — an untouched record is never called tampered.
   THE FAULT: the seal binds the value (sealString: { …, value, valueType, … }), and a reader without money rights is
   sent the contract with `value` and `valueType` taken off (maskContractValues). The Verify seal button is drawn for
   every reader of a Signed contract (renderSignButton), and verifySeal recomputes the seal string from the record it
   holds — so for that reader every untouched sealed contract with a value answers "MISMATCH — the record"
   (co_seal_mismatch_record), the one thing the button must never say about an untouched record. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), crypto = require('node:crypto');
const S = require('./f1294-deep-check-r8-steps');
const CORE = fs.readFileSync(path.join(__dirname, '../js/core.js'), 'utf8');
const fnSrc = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name + ' exists'); const j = src.indexOf('\n}', i); return src.slice(i, j + 2); };
/* the browser's own seal string (js/core.js), run as the page runs it */
const ctx = { isUpload: c => c && c.source === 'upload', FIRST_PARTY: 'Highland Corporate Ltd' }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fnSrc(CORE, 'sealString'), ctx);
const recompute = c => crypto.createHash('sha256').update(ctx.sealString(c), 'utf8').digest('hex');
let h, W;
before(async () => { ({ h, W } = await S.world()); });
after(async () => { await h.stop(); });

test('FE-R8 Verify seal agrees for a reader who may not see the money', async () => {
  const id = 'MK-FEV';
  await S.make(W, id, [S.ours(W, { order: 1 }), S.grace({ order: 2 })]);
  assert.equal((await S.signOurs(W, id)).status, 200);
  await S.theySign(h, W, id);
  const [full] = await S.get(W.admin, id);
  assert.equal(full.status, 'Signed');
  /* (Rule 8 D11, 8 Dec 2026: a new seal is keyed — the page cannot remake it, so its record half is the server's answer
     for every reader; was: the page recomputed it for a reader with the money) */
  assert.equal(full.sealVersion, 4);
  assert.equal(full._sealRecordOk, true, '[control] the server\'s Verify agrees for a reader with money rights');
  const [seen] = await S.get(W.novalues, id);
  assert.equal(seen.hash, full.hash, '[control] the same seal is sent');
  /* FIXED (R8-14): the reader is never sent the value the seal binds, so the record half of Verify is the server's answer
     (_sealRecordOk, transport) and verifySeal reads it for a reader whose values are hidden */
  assert.equal(seen._valuesHidden, true, '[control] this reader is sent the record without its money');
  assert.equal(seen._sealRecordOk, true,
    `Verify recomputes the seal from the record it was sent (value ${JSON.stringify(seen.value)}, valueType ${JSON.stringify(seen.valueType)}) and calls the untouched contract tampered`);
  const v = fnSrc(CORE, 'verifySeal');
  assert.match(v, /\(c\._valuesHidden\|\|keyed\) && typeof c\._sealRecordOk==='boolean'\) \? c\._sealRecordOk/, 'verifySeal takes the server\'s answer for such a reader, and for every keyed seal');
  /* an OLD (v2) seal is still checked in the page by a reader with the money, as before */
  assert.match(v, /\(await sha256\(sealString\(c\)\)\)===c\.hash/, 'an old seal is still recomputed in the page');
});
