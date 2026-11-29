/* DEEP CHECK ROUND 9 — R9-8 (found 29 Nov 2026, not fixed). Run: node --test test/f1298-deep-check-r9-8-extra-people-said-sent.test.js
   THE PROMISE: "sent" must mean sent — the History and the toast say sent only when something left (D1, 9 Oct 2026).
   THE FAULT: the Send screen's extra people (shareSendExtras: "+ more people" ticked beside the first) are counted
   "sent" and written "Sent to X via email" whenever the route answers, whatever the email did: queued in the outbox,
   refused by the provider, or — on the Word channel — no file at all ("No file was supplied, so nothing was sent").
   Driven here: the page's own function, run with the route's real answer for a queued email. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const CORE = fs.readFileSync(path.join(__dirname, '..', 'js', 'core.js'), 'utf8');
const fnText = name => { const i = CORE.indexOf('async function ' + name + '('); assert.ok(i >= 0, name);
  const j = CORE.indexOf('\n}\n', i); return CORE.slice(i, j + 2); };

test('R9-8 an extra person whose email did not go is not written or counted as sent', async () => {
  const audit = [], toasts = [];
  const ctx = { audit, toasts, console,
    shareMoreChosen: () => [{ name: 'Peter Mwangi', email: 'peter@client.co.ke' }],
    signLinkRefusal: () => null, reachTake: () => {}, persist: () => {},
    api: async () => ({ ok: true, token: 't', emailSent: false, emailConfigured: false, emailError: 'Email is not configured on this server — the message is in the outbox.' }),
    logAudit: (c, a, d) => audit.push(a + ': ' + d), toast: (m, k) => toasts.push(k + ': ' + m),
    i18tn: (k, n) => k + ':' + n, i18t: k => k };
  vm.createContext(ctx);
  vm.runInContext(fnText('shareSendExtras') + '\nthis.run = shareSendExtras;', ctx);
  const out = await ctx.run({ id: 'MK-R98' }, { ch: 'email', msg: '', payloadObj: { purpose: 'negotiate' }, purposeSel: 'negotiate', expiryDays: 14, durable: true });
  assert.ok(!audit.some(l => /^Shared: Sent to/.test(l)) && !out.sent,
    `queued in the outbox, yet History says ${JSON.stringify(audit)} and the toast says ${JSON.stringify(toasts)} (counted sent: ${out.sent})`);
});
