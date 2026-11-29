/* DEEP CHECK ROUND 2 — R2-4 — found on the way (29 Nov 2026; red on today's code).
   Run: node --test --test-reporter=spec test/deep-check/r2-outbox-subject-unescaped.test.js

   THE PROMISE: text a person typed (a contract's name) is never run as page code on someone else's screen.
   THE FAULT: Settings' email panel (stLoadOutbox, js/views/settings.js) prints each outbox row's subject, address
   and dev hint into innerHTML WITHOUT esc(). A subject carries the contract's name as typed ("… sent you <name>"),
   and the server keeps the name's angle brackets, so an editor who names a contract
   <img src=x onerror=…> and passes it on plants code that runs in the admin's browser when they open the panel.
   FAILS today on both halves. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startHatiWithMail, seedWorkspace, fixtureContract, FOLDER_A } = require('../helpers');

const EVIL = 'Fuel <img src=x onerror=alert(1)>';
let h, W;
before(async () => {
  h = await startHatiWithMail(); W = await seedWorkspace(h, { approvalRules: [] });
  const c = fixtureContract('MK-X1', EVIL, 'Vivo Energy Kenya', FOLDER_A, 1000, 'Draft', 'Words.');
  assert.equal((await W.unrestricted.raw('/api/contracts/MK-X1', { method: 'PUT', body: { contract: c, baseVersion: 0 } })).status, 200);
  const r = await W.unrestricted.raw('/api/contracts/MK-X1/pass', { method: 'POST', body: { memberId: String(W.users.novalues.id), note: 'look' } });
  assert.equal(r.status, 200, r.text);
});
after(async () => { await h.stop(); });

test('the server half: the outbox subject carries the typed tag', async () => {
  const items = (await W.admin.json('/api/outbox')).items || [];
  assert.ok(items.some(m => /<img src=x onerror=/.test(m.subject || '')), 'the subject keeps the tag (the screen must escape it)');
});

test('the screen half: the outbox list escapes subject, address and hint (red before the fix)', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'views', 'settings.js'), 'utf8');
  const at = src.indexOf('function stLoadOutbox(');
  assert.ok(at >= 0, 'stLoadOutbox exists');
  const region = src.slice(at, src.indexOf('\n}\n', at)).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const f of ['it.subject', 'it.to_addr', 'it.dev_hint'])
    assert.ok(!new RegExp('\\$\\{' + f.replace('.', '\\.') + '\\}').test(region), f + ' is printed into innerHTML without esc()');
});
