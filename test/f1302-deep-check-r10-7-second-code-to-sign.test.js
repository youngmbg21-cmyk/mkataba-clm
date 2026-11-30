/* DEEP CHECK ROUND 10 — R10-7 (found 30 Nov 2026). Run: node --test test/f1302-deep-check-r10-7-second-code-to-sign.test.js
   THE PROMISE: "ONE CODE, ONE PROOF, TWO GATES. A guest who proved their inbox to open the link does not prove it again
   to sign" (the server's own words, 4 Oct 2026). The ticket the code earned is the proof the signature asks.
   THE FAULT: their page asks for a SECOND code to sign whatever it already holds (portalStartOtp, always). Asking for
   it mails a second code and clears the proof the guest opened with, so once they have signed the page's next look
   is refused ("check it is you") and the code screen comes back. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('./f1302-deep-check-r10-steps');
const P = fs.readFileSync(path.join(__dirname, '..', 'js', 'views', 'portal.js'), 'utf8');
const bare = s => String(s).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
let h, W, token;
before(async () => { ({ h, W, token } = await S.codeWorld('MK-R107')); await S.codeOn(W); });
after(async () => { await h.stop(); });

const codeFrom = m => ((m.text || '') + ' ' + (m.subject || '')).match(/\b(\d{6})\b/)[1];
async function prove() {
  h.mail.sent.length = 0;
  const a = await S.stranger(h, token, '/otp', { method: 'POST', body: { for: 'open' } });
  assert.equal(a.status, 200, a.text);
  const v = await S.stranger(h, token, '/verify-otp', { method: 'POST', body: { code: codeFrom(h.mail.sent[h.mail.sent.length - 1]) } });
  assert.equal(v.status, 200, v.text);
  return v.json.verify;
}
test('R10-7 [server] a second code clears the proof the guest opened with (why a second code costs them)', async () => {
  const t1 = await prove();
  assert.equal((await S.stranger(h, token, '?t=' + t1)).status, 200, 'the proof opens the link');
  await prove();
  assert.equal((await S.stranger(h, token, '?t=' + t1)).status, 401, 'the first proof is gone');
});
test('R10-7 [page] a guest who proved the code to open signs with that proof, and is not mailed a second code', () => {
  const at = P.indexOf("if(action==='sign' && PORTAL_OPTS.token){");
  assert.ok(at > 0, 'the sign branch is found');
  const branch = bare(P.slice(at, P.indexOf('return portalStartOtp(p, {name,title,email,comment,sig});', at) + 60));
  assert.match(branch, /portalTicket\(/, 'the sign branch never asks whether the guest already proved the code — a second code is always mailed');
});
test('R10-7 [page] a code proved to sign keeps the guest in (the page keeps the new proof)', () => {
  const fn = bare(P.slice(P.indexOf('async function portalVerifyAndSign('), P.indexOf('const submitSigned=async()=>{')));
  assert.match(fn, /portalTicketPut\(/, 'the new proof is thrown away, so the page\'s next look asks for a code again');
});
/* FRESH EYES ON THE FIXES (30 Nov 2026): only the code's own refusal means the proof went stale — a 403 ("not ready to
   sign", "review only") is said as it is, never answered by mailing a fresh code; and a stale proof on any write puts
   the code screen up (the refusal's way forward), from the page's one api(). */
test('R10-7 [page] a refusal that is not about the proof does not mail a fresh code', () => {
  const fn = P.slice(P.indexOf('async function portalVerifyAndSign('), P.indexOf('/* ---------- PDF export'));
  const line = fn.split('\n').find(l => /if\(held && /.test(l)) || '';
  assert.ok(line, 'the fallback line is found');
  assert.doesNotMatch(line, /403/);
  assert.match(line, /needsCode/);
});
test('R10-7 [page] a stale proof on any call to the link brings the code screen back', () => {
  const A = fs.readFileSync(path.join(__dirname, '..', 'js', 'api.js'), 'utf8');
  const fn = A.slice(A.indexOf('async function api('), A.indexOf('return data;'));
  assert.match(fn, /res\.status===401&&data&&data\.needsCode[\s\S]{0,400}portalCodeScreen/);
});
