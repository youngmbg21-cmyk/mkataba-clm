/* DEEP CHECK ROUND 1 — R1-7 (found 29 Nov 2026, FIXED 29 Nov 2026 on the owner's ruling; red at the parent).
   Run: node --test test/f1286-deep-check-r1-save-as-template-new-paper.test.js

   THE PROMISE: only someone with "May create new paper" makes a new company template; the page refuses
   "From one of our contracts" without it (newPaperBlock, js/views/newstandard.js) and the SERVER is the wall.
   THE FAULT: POST /api/contracts/:id/save-as-template carries templateManager, not paperMaker, so an Editor
   WITHOUT the grant still makes a new draft template by calling it (f331 pinned this on purpose in Sep 2026,
   before the page began refusing). The page and the server disagree. FAILS on today's code. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startHati, seedWorkspace } = require('./helpers');

let h, W;
before(async () => { h = await startHati(); W = await seedWorkspace(h, { approvalRules: [] }); });
after(async () => { await h.stop(); });

test('R1-7 control: without the grant, a new template is refused', async () => {
  const r = await W.unrestricted.raw('/api/templates', { method: 'POST', body: { name: 'Mine', category: 'Supply' } });
  assert.equal(r.status, 403);
});

test('R1-7 …and saving a contract as a template is refused the same way (red before the fix)', async () => {
  const r = await W.unrestricted.raw('/api/contracts/MK-A1/save-as-template', { method: 'POST', body: {} });
  assert.equal(r.status, 403, 'an Editor without "May create new paper" made a new template (status ' + r.status + ', ' + JSON.stringify(r.json).slice(0, 120) + ')');
});
