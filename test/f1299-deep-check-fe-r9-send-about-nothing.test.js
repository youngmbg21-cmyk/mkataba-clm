/* DEEP CHECK ROUND 9, FRESH EYES (found 29 Nov 2026, not fixed). Run: node --test test/f1299-deep-check-fe-r9-send-about-nothing.test.js
   THE PROMISE: the server is the wall — a send is asked the same checks the page asks, off the STORED contract, and
   leaves a History line the server writes. The page only ever sends a contract that exists.
   THE FAULT: POST /api/shares asks every wall only `if (shareId)` / `if (rvStored)`. A body whose payload names no
   contract — or names a contract id that is not on the server — skips the scope check, the hold, the desk, the
   review gate and "their link goes to them", stores whatever wording the body carried, and mails HaTi's letter
   under our company's name ("… has sent you <any name>") to any address, with no line on any record. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const S = require('./f1299-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail()); });
after(async () => { await h.stop(); });

const send = contract => W.unrestricted.raw('/api/shares', { method: 'POST', body: {
  payload: { kind: 'hati-share', purpose: 'negotiate', purposeChosen: 'negotiate', ...(contract ? { contract } : {}) },
  recipient: { name: 'Someone', email: 'someone@elsewhere.example' }, channel: 'email', purpose: 'negotiate', durable: true } });

test('FE-R9 a send that names no contract is refused, and nothing is mailed', async () => {
  h.mail.sent.length = 0;
  const r = await send(null);
  const m = h.mail.sent.filter(x => /someone@elsewhere/.test(x.to));
  assert.ok(r.status >= 400 && m.length === 0, `a send about no contract was accepted (${r.status}) and mailed: "${m[0] && m[0].subject}"`);
});

test('FE-R9 a send naming a contract the server does not hold is refused, and nothing is mailed', async () => {
  h.mail.sent.length = 0;
  const r = await send({ id: 'MK-NOWHERE', name: 'Urgent: confirm your bank details', docText: 'Anything at all.' });
  const m = h.mail.sent.filter(x => /someone@elsewhere/.test(x.to));
  assert.ok(r.status >= 400 && m.length === 0, `a send about a contract that does not exist was accepted (${r.status}) and mailed: "${m[0] && m[0].subject}"`);
});
