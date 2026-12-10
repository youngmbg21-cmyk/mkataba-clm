/* DEEP CHECK ROUND 8 (second fresh eyes) — found 29 Nov 2026, not fixed.
   THE PROMISE (R8-3, the same fault elsewhere): a link carrying a live token points at THIS deployment (srvAppUrl:
   APP_URL first), never at a host the request named.
   THE FAULT: the password-reset mail builds its link from the request's own Host header and never reads APP_URL. Anyone
   who knows a colleague's address asks for a reset with Host: evil.example — the colleague is mailed a working reset
   token pointing at evil.example; one press hands the token over (account takeover). The route needs no sign-in. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { startHati, seedWorkspace } = require('./f1292-deep-check-r6-steps');
const S = require('./f1294-deep-check-r8-steps');
let h, W;
before(async () => { h = await startHati({ APP_URL: 'https://hati.example.co.ke' }); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('FE2-R8 a reset link points at this deployment, never at the Host the request named', async () => {
  const u = new URL(h.base);
  const body = JSON.stringify({ email: 'everything@example.co.ke' });
  const status = await new Promise((ok, no) => {
    const rq = http.request({ hostname: u.hostname, port: u.port, path: '/api/password/reset-request', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), Host: 'evil.example', Origin: 'http://evil.example' } },  /* E16 B3: a non-browser caller names the forged host as its origin too, so the reset route itself is reached */
      r => { r.resume(); r.on('end', () => ok(r.statusCode)); });
    rq.on('error', no); rq.end(body);
  });
  assert.equal(status, 200);
  const mail = S.outbox(h).filter(m => /#reset=/.test(m.body || ''));
  assert.ok(mail.length, 'the reset mail is in the outbox');
  const link = (String(mail[mail.length - 1].body).match(/https?:\/\/[^\s"'<]*#reset=[^\s"'<]*/) || [''])[0];
  assert.ok(!/evil\.example/.test(link), `the reset token was mailed on a link to the request's host: ${link}`);
});
