/* FRESH EYES, ROUND 1 — R1-5 (typed half; also r1-viewer-slash-commands) — Viewers and who may act (found 29 Nov 2026, FIXED 29 Nov 2026; red at the parent).
   Run: node --test --test-reporter=spec test/f1286-deep-check-fe-r1-viewer-typed-commands.test.js

   THE PROMISE (CLAUDE.md, "/" IS JAMBO'S EIGHT COMMANDS: "none for a Viewer"): the commands that write — Email
   request, Amend many, Chase everyone, Approve — are not a Viewer's. The "/" list already hides them (caCmdRows,
   caSlashList ask canEdit()).
   THE FAULT: the TYPED ways in, read first in every box by caCmdTyped — "Amend many: …", "Email request: …" and
   "/request MK-n …" — go straight to caCmdAct with no such question. A Viewer gets a card that starts working,
   then the server's bare refusal ("Viewers have read-only access") with no Ask an admin. FAILS on today's code. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const CA = fs.readFileSync(path.join(__dirname, '..', 'js/copilotacts.js'), 'utf8');
const fnBody = (src, name) => { const i = src.search(new RegExp('function ' + name + '\\(')); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n}', i) + 2); };

function load(canEdit){
  const acted = [];
  const words = { ca_cmd_lead_amend: 'Amend many:', ca_cmd_lead_request: 'Email request:', ca_cmd_w_request: 'request', ca_cmd_w_amend: 'amend',
    ca_cmd_w_prepare: 'prepare', ca_cmd_w_handover: 'handover' };
  const ctx = { canEdit: () => canEdit, _caT: k => words[k] || k, caCmdChgPeriodOf: () => null, caCmdAmnAskable: () => null,
    caCmdHostOf: () => 'ig', caCmdRefOf: t => (/^MK-/i.test(t) ? { id: t } : null), caCmdChanged: () => true,
    caCmdAct: (k, host, said) => { acted.push(k); return true; } };
  vm.createContext(ctx);
  vm.runInContext([fnBody(CA, 'caCmdWord'), fnBody(CA, 'caCmdRows'), 'const CA_CMDS = ' + /const CA_CMDS = (\[[\s\S]*?\]);/.exec(CA)[1] + ';',
    'const CA_CMD_CT = new Set();', 'function draftWallSay(){ return { ask: "Ask an admin" }; } function draftWallSend(){} function toast(){ globalThis.__walled = true; }', fnBody(CA, 'caCmdTypedWrite'), fnBody(CA, 'caCmdViewerWall'), fnBody(CA, 'caCmdTyped')].join('\n'), ctx);
  return { ctx, acted };
}

test('control: the "/" list hides the writing commands from a Viewer', () => {
  const { ctx } = load(false);
  const ks = ctx.caCmdRows('').map(r => r.k);
  assert.ok(!ks.includes('amend') && !ks.includes('request'), JSON.stringify(ks));
});

test('a Viewer typing "Amend many: …" is not taken into the act (red before the fix)', () => {
  const { ctx, acted } = load(false);
  ctx.caCmdTyped('Amend many: add a data protection clause', 'ig');
  assert.deepEqual(acted, [], 'caCmdAct ran ' + JSON.stringify(acted) + ' for a Viewer');
});

test('a Viewer typing "/request MK-1 …" is not taken into the act (red before the fix)', () => {
  const { ctx, acted } = load(false);
  ctx.caCmdTyped('/request MK-1 their signed annex', 'ig');
  assert.deepEqual(acted, [], 'caCmdAct ran ' + JSON.stringify(acted) + ' for a Viewer');
});
