/* DEEP CHECK ROUND 7 — R7-7 (found and FIXED 29 Nov 2026, "Deep Check: fix round 7"). Run: node --test test/f1293-deep-check-r7-7-signs-nth-reads-the-list.test.js
   THE PROMISE: who signs is printed under each line with "signs 1st" from the signing route's order; people in one step
   "sign in any order" (the route window, the Signing order card).
   THE FAULT: pagesSignNames numbers the badge by the row's place in the stored list (plan.findIndex), never its step:
   two signers sharing step 1 read "signs 1st" and "signs 2nd". The same reading in Fill in's signer line
   (paperdesk.js, plan.indexOf) and on their page (rlSignNamesPaint drops `step` before painting). */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const R = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const FOOT = '<div id="cv"><div class="rl-paper-foot"><div class="rl-sigline"><span class="rl-sigrule"></span><span class="rl-sigfor">For Highland Ltd</span></div>'
  + '<div class="rl-sigline"><span class="rl-sigrule"></span><span class="rl-sigfor">For Naivas</span></div></div></div>';
function world(){
  const dom = new JSDOM('<!doctype html><body>' + FOOT + '</body>', { runScripts: 'outside-only' });
  const W = dom.window;
  W.eval(`var FIRST_PARTY = 'Highland Ltd';
    function i18t(k, v){ v = v || {}; return ({ pd2_ps_signs: 'signs ' + v.nth, pg_sn_signed: 'signed', pg_sn_title_for: v.title + ', for ' + v.who, pg_sn_owed: 'name · title' })[k] || k; }
    function i18ord(n){ return n === 1 ? '1st' : n === 2 ? '2nd' : n + 'th'; }`);
  W.eval(R('js/pages.js'));
  return W;
}
const said = W => [...W.document.querySelectorAll('.rl-sigline')].map(el => el.textContent.replace(/\s+/g, ' ').trim());

test('R7-7 two signers in one step are not told "signs 1st" and "signs 2nd"', () => {
  const W = world();
  W.pagesSignNames(W.document.getElementById('cv'), { id: 'MK-1', counterparty: 'Naivas', signatures: [], signerPlan: [
    { party: 'internal', name: 'Amina Otieno', role: 'CEO', order: 1, step: 1 },
    { party: 'counterparty', name: 'Peter Kamau', role: 'Commercial Director', order: 2, step: 1 }] });
  const lines = said(W);
  assert.ok(!(/signs 1st/.test(lines[0]) && /signs 2nd/.test(lines[1])), 'both sign at step 1, in any order, but the paper says: ' + lines.join(' | '));
});
