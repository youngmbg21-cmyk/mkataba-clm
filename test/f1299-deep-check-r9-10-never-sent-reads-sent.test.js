/* DEEP CHECK ROUND 9 — R9-10 (found 29 Nov 2026, not fixed). Run: node --test test/f1299-deep-check-r9-10-never-sent-reads-sent.test.js
   THE PROMISE: "sent" must mean sent — a link whose email never left (waiting in the outbox, refused by the provider,
   held for its signer's turn) is never called sent.
   THE FAULT: the server's own reading of a link (shareState) calls every link nobody has opened 'sent', sent_at or not,
   and the page reads "sent" off it: the Shares row ("Sent", "sent <made-time>"), the Dossier's waiting card ("Sent to
   Grace for mark-up today · Not opened yet · Remind" — counterpartySeenState's latest link, at sentAt||createdAt),
   the journey strip's "Sent" light. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const S = require('./f1299-deep-check-r9-steps');
let h, W;
before(async () => { ({ h, W } = await S.worldMail({ mode: 'refuse' })); });
after(async () => { await h.stop(); });

test('R9-10a a link the provider refused is not listed as sent', async () => {
  const id = 'MK-R910';
  await S.make(W, id, []);
  const m = await S.sendTo(W, id, { name: 'Grace Njeri', email: 'grace@client.co.ke' });
  assert.equal(m.status, 200, m.text); assert.equal(m.json.emailSent, false, 'the provider refused it');
  const list = await W.unrestricted.json('/api/contracts/' + id + '/shares');
  const row = list.shares.find(s => s.token === m.json.token);
  assert.notEqual(row.state, 'sent', `the Shares list calls a refused email "${row.state}" (sentAt ${row.sentAt}, sendError "${row.sendError}")`);
});

test('R9-10b the Dossier\'s waiting card does not read a link that never went as sent', () => {
  const CORE = fs.readFileSync(path.join(__dirname, '..', 'js', 'core.js'), 'utf8');
  const fn = name => { const i = CORE.indexOf('function ' + name + '('); assert.ok(i >= 0, name); return CORE.slice(i, CORE.indexOf('\n}\n', i) + 2); };
  const ctx = {}; vm.createContext(ctx); vm.runInContext(fn('shareWent') + fn('counterpartySeenState') + '\nthis.run = counterpartySeenState;', ctx);
  const st = ctx.run({ status: 'Under Review' }, [{ token: 't', state: 'sent', channel: 'email', recipientName: 'Grace Njeri',
    recipientEmail: 'grace@client.co.ke', createdAt: '2026-11-29T09:00:00Z', sentAt: null,
    sendError: 'Resend rejected this message (422).' }]);
  assert.ok(!st || st.kind === 'unsent', `a link that never went reads ${JSON.stringify(st && { kind: st.kind, at: st.at })} — "Sent to Grace … · Not opened yet · Remind"`);
});
