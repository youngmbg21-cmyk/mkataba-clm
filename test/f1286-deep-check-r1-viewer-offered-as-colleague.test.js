/* DEEP CHECK ROUND 1 — R1-6 (found 29 Nov 2026, FIXED 29 Nov 2026 ("Deep Check: fix round 1"); red at the parent).
   Run: node --test test/f1286-deep-check-r1-viewer-offered-as-colleague.test.js

   THE PROMISE: work goes only to who can do it, and a choice that cannot work is greyed with its reason
   (CLAUDE.md: "A DEAD BUTTON WEARING A LIVE ONE'S CLOTHES is a fault: grey with the reason").
   THE FAULT: the ONE colleague list (caPeopleFor — Jambo's @ list, the Send screen's "a colleague",
   the Handover pack's To) greys only a colleague who cannot open the stream. A Viewer is offered live;
   the press then goes to POST /api/contracts/:id/pass, which refuses: "… is a Viewer and cannot answer a
   pass. Choose a member who edits." (server/server.js, the pass route). FAILS on today's code. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const CA = fs.readFileSync(path.join(__dirname, '..', 'js/copilotacts.js'), 'utf8');
const SRV = fs.readFileSync(path.join(__dirname, '..', 'server/server.js'), 'utf8');
const fnBody = (src, name) => { const i = src.search(new RegExp('function ' + name + '\\(')); return src.slice(i, src.indexOf('\n}', i) + 2); };

test('R1-6 control: the pass route refuses a Viewer', () => {
  assert.match(SRV, /is a Viewer and cannot answer a pass\. Choose a member who edits\./);
});

test('R1-6 the colleague list greys a Viewer with the reason (red before the fix)', () => {
  const users = [{ id: 'me', name: 'Amina Admin', role: 'admin' }, { id: 'v1', name: 'Vera Viewer', role: 'viewer', email: 'v@x' },
    { id: 'e1', name: 'Eli Editor', role: 'legal', email: 'e@x' }];
  const ctx = { currentUser: () => users[0], getUsers: () => users, canAccessFolder: () => true, i18t: k => k, roleName: r => r, mayActOn: (c, u) => !u || u.role !== 'viewer' };
  vm.createContext(ctx);
  vm.runInContext(['const _caT = (k, v) => k;', fnBody(CA, 'caRef'), fnBody(CA, 'caPeople'), fnBody(CA, 'caPeopleFor')].join('\n'), ctx);
  const rows = ctx.caPeopleFor({ id: 'MK-1', folder: 'F1' });
  const eli = rows.find(p => p.id === 'e1'), vera = rows.find(p => p.id === 'v1');
  assert.ok(eli && !eli.why, 'an Editor is offered live');
  assert.ok(vera, 'the Viewer is listed');
  assert.ok(vera.why, 'a Viewer is offered as a live choice although the pass will be refused');
});
